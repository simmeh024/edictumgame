/* Readiness grades for every division: the server's op (#802; docs/ca-readiness.md; ideas 55, 56 and 466 in the private
   design document). The rules are functions/ca-ready-core.js, which the game runs too.

     civic({op: 'caReadyUp', rv, d, pay}) → {ok: true, rv, id, rd: {gr, p, t}, grade}

   A nation raises one of its divisions a readiness grade. In one transaction the server reads the nation's ledger head,
   its saved record (its region, the price set aside, and what gives every division more: the Army Reserve, Rapid
   Mobilisation, research, the "+3 bonus"), its army record (caForces/{uid}) and its bases; refuses a request drawn from
   an older revision of the record (ca_rd_stale), and one the rules refuse (rdWhy: the top grade; a Drill Ground at the
   division's base for III, a Training Range at a Fort for IV, a Staff HQ for V); checks the payment: set aside in the
   saved record (n.cbe) under its id, covering the price, and never one a base, an upgrade, a building or a raise took
   already (basePays). Then it:
     - counts the points the division has now at the grade it had, at the speed of its base (rdNow), and keeps them at
       the new grade (rdRaise), in the army record, its revision one up;
     - keeps the payment on the division's base (rdp), so it pays for nothing else;
     - banks the training in the division's commander's merit (#801: cmd.train days, functions/ca-cmd-core.js cmdTrain);
     - seals the raise in the army ledger: an entry of kind ready {x: the division, v: the new grade}.
   It is a ca1 op (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the Forbidden Reach while
   Citadel Ares 1 is off; the writes are gated again (forcesSet, ledgerSeal). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { basePays } from './ca-base-levels.js';
import { ruinPays } from './ca-siege-core.js';
import { basePaid, BASE_ESC } from './ca-bases.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import { milReady } from './war-rules.js';
import { rsWar } from './research-rules.js';
import { cmdOf, cmdTrain } from './ca-cmd-core.js';
import { RD_KEYS, RD_PAYS_MAX, RD_ROMAN, RD_WHY, rdFast, rdInput, rdMax, rdMods, rdOf, rdPays, rdPrice, rdRaise, rdStep, rdWhy } from './ca-ready-core.js';

export const RD_OP = 'caReadyUp';
export const RD_OPS = Object.freeze([RD_OP]);
export const isReadyOp = op => RD_OPS.includes(op);
/* the fields of nations/{uid} read: the region, and the saved record (the payment, the policies and research) */
const NATION_FIELDS = ['reg', 'j', 'z'];

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_rd_bad' ? 'invalid-argument' : 'failed-precondition', RD_WHY[code] || 'That cannot be done.', { code, ...extra });
function savedOf(snap) {
  try { const t = snap.exists ? nationText(snap) : null, n = t ? JSON.parse(t) : null; return plain(n) ? n : {}; } catch { return {}; }
}

/* what a nation's saved record gives every division (rdMods): the Army Reserve and Rapid Mobilisation policies, the
   research that brings readiness back sooner (rsWar rcut), and the "+3 bonus": any readiness today's pool holds beyond
   its base and the Army Reserve (milReady extra: an Arsenal, veterans in the reserve, research that holds more). The game
   reads the same from the nation it shows (game/lazy/cadivs.js) */
export function rdModsOf(rec, now = Date.now()) {
  const n = plain(rec) ? rec : {}, pol = plain(n.policies) ? n.policies : {};
  let extra = 0, cut = 0;
  try { extra = milReady(n, now).extra || 0; } catch { extra = 0; }
  try { cut = rsWar(n).rcut || 0; } catch { cut = 0; }
  return rdMods({ reserve: !!pol.reservists, rapid: !!pol.rapidMobilisation, extra: extra > 0, cut });
}

/* civic({op: 'caReadyUp', rv, d, pay}): a division raised a readiness grade (above). auth is the caller's (a test
   account's region is the Reach) */
export async function caReadyOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = rdInput(d);
  if (!q) throw refuse('ca_rd_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_rd_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of RD_KEYS) caCfgGet(cfg, k);
  return db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [uid])).get(uid);
    const [[nat], armySnap, mine] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: NATION_FIELDS }), tx.get(forcesRef(db, uid)), tx.get(db.collection(`caForces/${uid}/bas`))]);
    if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_rd_nation');
    const army = armySnap.exists ? armySnap.data() : {}, rv = Number.isInteger(army.rv) ? army.rv : 0;
    if (q.rv !== rv) throw refuse('ca_rd_stale', { rv });
    const D = plain(army.div) && plain(army.div[q.d]) ? army.div[q.d] : null;
    const bases = mine.docs.map(s => ({ id: s.id, ...s.data() })).filter(b => b.reg === reg);
    const base = D ? bases.find(b => b.id === D.b) || null : null;
    const why = rdWhy(cfg.vals, D, base, bases);
    if (why) throw refuse(why);
    const cur = rdOf(D), to = cur.gr + 1, price = rdPrice(cfg.vals, to);
    /* the price, set aside in the saved record by the page, once */
    const rec = savedOf(nat);
    if (bases.some(b => basePays(b).includes(q.pay)) || ruinPays(army.ru).includes(q.pay)) throw refuse('ca_rd_spent');
    if (!basePaid(rec[BASE_ESC], q.pay, price)) throw refuse('ca_rd_unpaid', { price });
    /* the points it has now, at the grade it had and its base's speed (the region's own time: four times as fast in the
       Forbidden Reach), kept at the new grade */
    const mods = rdModsOf(rec, now), max = rdMax(cfg.vals, cur.gr, mods), step = regionMs(reg, rdStep(cfg.vals, cur.gr, mods, rdFast(cfg.vals, base)));
    const rd = rdRaise(D, max, step, now);
    /* a raise is training: its commander banks merit for a promotion (#801) */
    const c = cmdTrain(cfg.vals, cmdOf(D, q.d));
    /* the army record written whole, its other fields kept; the payment kept on the division's base */
    const { v: _v, t: _t, reg: _r, rv: _rv, ...keep } = army;
    forcesSet(tx, db, uid, { reg, parts, data: { ...keep, div: { ...army.div, [q.d]: { ...D, rd, c } }, rv: rv + 1 }, now });
    const { id: bid, v: _bv, t: _bt, reg: _br, ...bkeep } = base;
    forcesSet(tx, db, uid, { reg, parts, kind: 'bas', id: bid, data: { ...bkeep, rdp: [...rdPays(base), q.pay].slice(-RD_PAYS_MAX) }, now });
    ledgerSeal(tx, L, { reg, parts, o: RD_OP, entries: [{ k: 'ready', x: q.d, v: to }], now });
    return { ok: true, rv: rv + 1, id: q.d, rd, c, grade: RD_ROMAN[to], price, sealed: L.head.n };
  });
}
