/* The base's own buildings, the server's half (#799; docs/ca-base-buildings.md). The rules are functions/ca-bld-core.js,
   which the game runs too.

   Building, or raising a building a level, is the civic op caBld, paid as a base's upgrade is (functions/ca-bases.js):
     civic({op: 'caBld', id, k, pay}) → {ok: true, base: {id, …, bu: {k, lv, at, end, p, pay?, cv, free?}}, name, level}
   id the base, k the building (BLD), pay the id of the price set aside in the saved record (n.cbe); none for a base's
   first factory, which is free. In one transaction the server reads the nation's saved record (its region and the
   payment) and its bases; checks the base is the caller's and the build may start (bldWhy: nothing under way there, the
   building below V and below its base's level, a slot free for a new one, one Staff HQ a nation); checks the payment
   covers the level's price and paid nothing before; writes the build on the base (bu) and adds a due event of kind
   bldUp at its end, bb.hours of the region's own time from now (four times as fast in the Forbidden Reach).

   At the end the region's resolver finishes it (BLD_UP_DUE, below): the level goes into the base's bb, with the payment
   it took, the build goes, and the level is sealed in the army ledger (kind bld, the subject base_key, o: 'bldUp'). The
   handler shares the base upgrade's load (functions/ca-base-levels.js BASE_UP_DUE): a base raised and a building finished
   in one run both see the other's change. The public summary does not show buildings, so it is not written. A factory
   raised a level may have another production line (bb.lines, #820): the orders in its queue are dealt to every line of it
   from then on (functions/ca-order.js ordersLines).

   It is a ca1 op (functions/ca-bases.js BASE_OPS, functions/ca-gate.js), so the callable refuses it (ca_off) outside
   the Forbidden Reach while Citadel Ares 1 is off; the writes are gated again (forcesSet, dueAdd, ledgerSeal). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerSeal } from './ca-ledger.js';
import { forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { BASE_UP_DUE, basePays } from './ca-base-levels.js';
import { ruinPays } from './ca-siege-core.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import { ordersLoad, ordersLines } from './ca-order.js';
import { armyLoad } from './ca-march-due.js';
import { refitsLines } from './ca-refit.js';
import { BLD, BLD_CFG, BLD_FX, BLD_RES, BLD_ROMAN, BLD_WHY, bldDone, bldInput, bldNext, bldSubject, bldWhy } from './ca-bld-core.js';

export const BLD_OP = 'caBld';
export const BLD_UP_KIND = 'bldUp';
/* every config key the buildings read: the op refuses (ca_cfg_unset) while one has no value */
export const BLD_KEYS_CFG = Object.freeze([...BLD_RES.map(r => BLD_CFG.cost[r]), BLD_CFG.gold, BLD_CFG.hours, BLD_CFG.slots, ...Object.values(BLD_FX)]);
const NATION_FIELDS = ['reg', 'j', 'z'];
const ESC = 'cbe';

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const idOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v) && v !== '__proto__';
const refuse = (code, extra = {}) => new HttpsError('failed-precondition', BLD_WHY[code], { code, ...extra });
function savedOf(snap) {
  try { const t = snap.exists ? nationText(snap) : null, n = t ? JSON.parse(t) : null; return n && typeof n === 'object' && !Array.isArray(n) ? n : {}; } catch { return {}; }
}
/* the payment set aside covers the price: same id, and at least each material's amount (gold bars included) */
export function bldPaid(esc, pay, price) {
  if (!esc || typeof esc !== 'object' || esc.id !== pay || !esc.r || typeof esc.r !== 'object') return false;
  return Object.entries(price).every(([k, v]) => Number(esc.r[k]) >= v);
}

/* civic({op: 'caBld', id, k, pay}): starts a build at a base (above). It ends when its due event falls due */
export async function caBldOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = bldInput(d);
  if (!q) throw refuse('ca_bld_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw new HttpsError('failed-precondition', 'Found your nation first.', { code: 'ca_base_nation' });
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of BLD_KEYS_CFG) caCfgGet(cfg, k);
  /* the resolver imports this module for its handler (RES_KINDS.bldUp), so its dueAdd is fetched when first needed */
  const { dueAdd } = await import('./ca-resolver.js');
  return db.runTransaction(async tx => {
    const [[nat], mine, army] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: NATION_FIELDS }), tx.get(db.collection(`caForces/${uid}/bas`)), tx.get(forcesRef(db, uid))]);
    if (!nat.exists || nat.get('reg') !== reg) throw new HttpsError('failed-precondition', 'Found your nation first.', { code: 'ca_base_nation' });
    const all = mine.docs.map(s => ({ id: s.id, ...s.data() }));
    const b = all.find(x => x.id === q.id && x.reg === reg);
    if (!b) throw refuse('ca_bld_none');
    const why = bldWhy(cfg.vals, b, q.k, all.filter(x => x.id !== b.id && x.reg === reg));
    if (why) throw refuse(why, why === 'ca_bld_busy' ? { end: b.bu.end } : {});
    const next = bldNext(cfg.vals, b, q.k);
    if (!next) throw refuse('ca_bld_bad');
    /* the price, set aside in the saved record by the page, once; a base's first factory asks none */
    if (!next.free) {
      if (!q.pay) throw refuse('ca_bld_unpaid', { price: next.p });
      if (all.some(x => basePays(x).includes(q.pay)) || ruinPays(army.exists ? army.get('ru') : null).includes(q.pay)) throw refuse('ca_bld_spent');
      if (!bldPaid(savedOf(nat)[ESC], q.pay, next.p)) throw refuse('ca_bld_unpaid', { price: next.p });
    }
    /* hours of the region's own time: four times as fast in the Forbidden Reach. The stamps stay real time */
    const bu = { k: q.k, lv: next.lv, at: now, end: now + regionMs(reg, Math.round(next.h * 3600000)), p: next.p, cv: cfg.v, ...(next.free ? { free: true } : { pay: q.pay }) };
    const { id: _id, v: _v, t: _t, ...keep } = b;
    forcesSet(tx, db, uid, { reg, parts, kind: 'bas', id: b.id, data: { ...keep, bu }, now });
    dueAdd(tx, db, { reg, parts, k: BLD_UP_KIND, at: bu.end, dep: now, u: uid, x: b.id, d: { k: q.k, lv: next.lv }, now });
    return { ok: true, base: { id: b.id, ...keep, bu }, name: BLD[q.k].n, level: BLD_ROMAN[next.lv] };
  });
}

const isFactory = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(BLD, k) && !!BLD[k].fac;
/* the due event's handler (functions/ca-resolver.js RES_KINDS.bldUp): {u: the nation, x: the base, d: {k, lv}} */
export const BLD_UP_DUE = Object.freeze({
  n: 'a base building is done',
  async load(tx, ev, ctx) {
    const S = await BASE_UP_DUE.load(tx, ev, ctx), k = ev.d && ev.d.k;
    if (isFactory(k)) { await ordersLoad(tx, ctx, ev.u); await armyLoad(tx, ctx, ev.u); }
    return S;
  },
  run(tx, ev, S, ctx) {
    const b = S.bases.get(ev.x), k = ev.d && ev.d.k, lv = ev.d && ev.d.lv;
    if (!b || b.reg !== ctx.reg) throw refuse('ca_bld_none');
    if (!idOk(k) || !Object.prototype.hasOwnProperty.call(BLD, k)) throw refuse('ca_bld_bad');
    /* a build finished already, another under way, or not due yet: nothing to finish */
    const next = b.bu && b.bu.end <= ctx.now ? bldDone(b, k, lv, ctx.now) : null;
    if (!next) throw refuse('ca_bld_stale');
    forcesSet(tx, ctx.db, ev.u, { reg: ctx.reg, parts: ctx.parts, kind: 'bas', id: ev.x, data: next, now: ctx.now });
    S.bases.set(ev.x, next);
    ledgerSeal(tx, S.L, { reg: ctx.reg, parts: ctx.parts, o: 'bldUp', entries: [{ k: 'bld', x: bldSubject(ev.x, k), v: lv }], now: ctx.now });
    const moved = isFactory(k) ? ordersLines(tx, ctx, ev.u, { id: ev.x, b: next, f: k }) : 0;
    /* and its refit bays the battalions waiting for one (#821) */
    const refits = isFactory(k) ? refitsLines(tx, ctx, ev.u, S, { id: ev.x, b: next, f: k }) : 0;
    return { k, lv, ...(moved ? { moved } : {}), ...(refits ? { refits } : {}) };
  },
});
