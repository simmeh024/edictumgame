/* The 10-minute drill, the server's half (#805; docs/ca-drills.md; ideas 491, 485 and 9 in the private design document). The
   rules are functions/ca-drill-core.js, which the game runs too.

     civic({op: 'caDrill', rv, d, pay}) → {ok, rv, id, dl: {t, end, xp, cv, due}, price}
       Division d begins a drill at its base. In one transaction the server reads the nation's ledger head, its saved record
       (its region and the price set aside), its army record and its bases; refuses a request drawn from an older revision of
       the record (ca_dr_stale), and one the rules refuse (drWhy); counts the soldiers who take part, held to the ledger, and
       the food they need; checks the payment: set aside in the saved record (n.cbe) under its id, covering the price, and
       never one that paid for something already (basePays, armyPays). Then it writes the drill on the division (dl), its
       revision one up, keeps the payment on the division's base (rdp, with those of its divisions' readiness raises), and
       adds a due event of kind drillUp for when it ends.

     DRILL_UP_DUE, the due event's handler: {u: the nation, x: the division}
       The battalions below Veteran gain the drill's experience, up to Veteran, and the drill is sealed in the army ledger: an
       entry of kind drill {x: the division, v: the experience in thousandths of a band}.

   caDrill is a ca1 op (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the Forbidden Reach while
   Citadel Ares 1 is off; the writes are gated again (forcesSet, ledgerSeal, dueAdd).

   The resolver imports this module for its handler, so it imports neither the resolver nor the bases' ops (which import the
   resolver): dueAdd is fetched when first needed. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerCounts, ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { CA_FORCES, forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { BASE_UP_DUE, LEVEL_CFG, basePays } from './ca-base-levels.js';
import { bldPaid } from './ca-base-bld.js';
import { armyPays } from './ca-siege-core.js';
import { armyKey, armyLoad } from './ca-march-due.js';
import { DIV_CAT, DIV_CFG, divLimits } from './ca-divisions.js';
import { divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { CREW_CFG, slotSoldiers } from './ca-crew-core.js';
import { RD_PAYS_MAX, rdPays } from './ca-ready-core.js';
import { savedOf } from './ca-phase.js';
import { regionMs } from './forbidden.js';
import { DR_KEYS, DR_WHY, drBegin, drDone, drInput, drMs, drOn, drPrice, drRestMs, drTakes, drWhy } from './ca-drill-core.js';

export const DRILL_OP = 'caDrill';
export const isDrillOp = op => op === DRILL_OP;
/* the due event's kind, and the saved record's field with the price set aside (functions/ca-bases.js BASE_ESC) */
export const DRILL_UP_KIND = 'drillUp';
export const DRILL_ESC = 'cbe';
/* the config keys a drill reads and cannot do without */
export const DRILL_KEYS = Object.freeze([...DR_KEYS, CREW_CFG.infantry, CREW_CFG.tanks, CREW_CFG.artillery, DIV_CFG.slots, DIV_CFG.cap, LEVEL_CFG.divisions]);

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_dr_bad' ? 'invalid-argument' : 'failed-precondition', DR_WHY[code] || 'That cannot be done.', { code, ...extra });

/* the soldiers of a division who take part in a drill: those of its battalions below Veteran */
export const drillSoldiers = (vals, d) => drTakes(d).reduce((t, sl) => t + slotSoldiers(vals, DIV_CAT, sl), 0);
/* the army record written whole: the layout's divisions and reserves, every other field kept, its revision one up. → its data */
function armyWrite(tx, db, uid, { reg, parts, army, L, now }) {
  const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv, ...keep } = army, data = { ...keep, ...layoutRecord(L), rv: (Number.isInteger(rv) ? rv : 0) + 1 };
  forcesSet(tx, db, uid, { reg, parts, data, now });
  return data;
}

/* a drill begun, in the caller's transaction: reads, then writes. cfg {v, vals} → the answer */
export async function drillBegin(tx, db, { uid, reg, parts, cfg, q, now, dueAdd }) {
  const [[nat, armySnap], mine, heads] = await Promise.all([tx.getAll(db.doc('nations/' + uid), forcesRef(db, uid)), tx.get(db.collection(`${CA_FORCES}/${uid}/bas`)), ledgerLoad(tx, db, [uid])]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_dr_nation');
  const army = armySnap.exists ? armySnap.data() : {}, rv = Number.isInteger(army.rv) ? army.rv : 0;
  if (q.rv !== rv) throw refuse('ca_dr_stale', { rv });
  /* the layout the page drew: every count held to the ledger, the slot rule kept */
  const bases = mine.docs.map(s => ({ ...s.data(), id: s.id })).filter(b => b.reg === reg), L = divFit(layoutOf(ledgerCounts(heads.get(uid).head), army, bases), divLimits(cfg.vals, bases));
  const D = has(L.divs, q.d) ? L.divs[q.d] : null, base = D ? bases.find(b => b.id === D.b) || null : null, rest = regionMs(reg, drRestMs(cfg.vals));
  const why = drWhy(cfg.vals, D, base, now, rest);
  if (why) throw refuse(why, why === 'ca_dr_rest' ? { next: D.dl.t + rest } : {});
  const price = drPrice(cfg.vals, drillSoldiers(cfg.vals, D));
  if (bases.some(b => basePays(b).includes(q.pay)) || armyPays(army).includes(q.pay)) throw refuse('ca_dr_spent');
  if (!bldPaid(savedOf(nat)[DRILL_ESC], q.pay, price)) throw refuse('ca_dr_unpaid', { price });
  const ms = regionMs(reg, drMs(cfg.vals)), due = dueAdd(tx, db, { reg, parts, k: DRILL_UP_KIND, at: now + ms, dep: now, u: uid, x: q.d, now });
  D.dl = drBegin(cfg.vals, base, { now, ms, cv: cfg.v, due });
  const data = armyWrite(tx, db, uid, { reg, parts, army, L, now });
  const { id: bid, v: _bv, t: _bt, reg: _br, ...keep } = base;
  forcesSet(tx, db, uid, { reg, parts, kind: 'bas', id: bid, data: { ...keep, rdp: [...rdPays(base), q.pay].slice(-RD_PAYS_MAX) }, now });
  return { ok: true, rv: data.rv, id: q.d, dl: data.div[q.d].dl, price };
}

/* civic({op: 'caDrill', …}): auth is the caller's (a test account's region is the Reach) */
export async function caDrillOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = drInput(d);
  if (!q) throw refuse('ca_dr_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_dr_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of DRILL_KEYS) caCfgGet(cfg, k);
  const { dueAdd } = await import('./ca-resolver.js');
  return db.runTransaction(tx => drillBegin(tx, db, { uid, reg, parts, cfg, q, now, dueAdd }));
}

/* the due event's handler (functions/ca-resolver.js RES_KINDS.drillUp). It shares the nation's ledger head, bases and army
   record with the run's other handlers (ctx.state), so a battle and a drill in one run follow each other */
export const DRILL_UP_DUE = Object.freeze({
  n: 'a drill is done',
  async load(tx, ev, ctx) {
    if (!uidOk(ev.u) || typeof ev.x !== 'string') throw refuse('ca_dr_bad');
    const S = await BASE_UP_DUE.load(tx, ev, ctx);
    await armyLoad(tx, ctx, ev.u);
    return S;
  },
  run(tx, ev, S, ctx) {
    const { db, reg, parts, now } = ctx, A = ctx.state.get(armyKey(ev.u));
    if (!plain(A)) throw refuse('ca_dr_due');
    const bases = [...S.bases].map(([id, b]) => ({ ...b, id })).filter(b => b.reg === reg), L = divFit(layoutOf(ledgerCounts(S.L.head), A, bases), divLimits(ctx.state.get('cfg').vals, bases));
    const D = has(L.divs, ev.x) ? L.divs[ev.x] : null, on = drOn(D);
    /* broken off (its base fell), or another drill's event */
    if (!on || on.due !== ev.id || on.end > now) throw refuse('ca_dr_due');
    const R = drDone(D);
    L.divs[ev.x] = R.d;
    if (R.n) ledgerSeal(tx, S.L, { reg, parts, o: DRILL_UP_KIND, entries: [{ k: 'drill', x: ev.x, v: Math.round(on.xp * 1000) }], now });
    const data = armyWrite(tx, db, ev.u, { reg, parts, army: A, L, now });
    ctx.state.set(armyKey(ev.u), { ...data, v: 1, t: now, reg });
    return { x: on.xp, n: R.n };
  },
});
