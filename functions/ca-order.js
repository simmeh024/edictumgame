/* Orders for units, the server's half (#819; docs/ca-orders.md; ideas 71, 81, 83 and 85 in the private design document).
   The rules are functions/ca-order-core.js, which the game runs too.

     civic({op: 'caOrder', id, b, m, c, to}) → {ok, order, dup?}
       c units of model m ordered at base b, for division to ('' for the base's reserve), paid with the payment set aside
       in the saved record under the order's own id (n.coe {id, r, t}). In one transaction the server reads the nation
       (its region and the payment), the base, the model's design, the nation's open orders and its ledger's head, checks
       the order by the rules the page showed it with (ordWhy, ordPlan) and that the payment covers the price, and writes
       the order (caForces/{uid}/ord/{id}) with its price, its start and its batch's time. The order is sealed in the army
       ledger (kind order), and a due event of kind orderUp falls due when its first batch is done. A request sent again
       with the same id is answered with the order that stands (dup): it is never placed or paid twice.

     civic({op: 'caOrderOff', id}) → {ok, order, dup?}
       An order called off. The units built by now stay (any batch done that the resolver has not brought in yet still
       comes in); the price of the others is kept on the order (rf), and taken off its ledger record. The orders behind it
       move up. The game puts rf back in the stock, once, and lists the order in the saved record (n.cor); the next op on
       orders that sees it there closes the order (open false).

     ORDER_UP_DUE, the due event's handler: {u: the nation, x: the order}
       Every batch done by now comes in: the units are sealed in the ledger as built (kind build, r the order), at the mark
       the model has then, and go into the order's division or its base's reserve (functions/ca-div-core.js divDeliver),
       the army record's revision one up. The order waits for its next batch, or is done.

   Both ops are ca1 ops (functions/ca-gate.js CA_OPS), so the callable refuses them (ca_off) outside the Forbidden Reach
   while Citadel Ares 1 is off; the writes are gated again (forcesSet, ledgerSeal, dueAdd). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerCounts, ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { CA_FORCES, forceRef, forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { designsLoad, markNow } from './ca-designs.js';
import { BASE_UP_DUE } from './ca-base-levels.js';
import { armyKey, armyLoad, forcesKey } from './ca-march-due.js';
import { divLimits } from './ca-divisions.js';
import { divDeliver, divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { phModel, savedOf } from './ca-phase.js';
import { phPaid } from './ca-phase-core.js';
import { regionMs } from './forbidden.js';
import { ORD_FAC, ORD_ID, ORD_READ_MAX, ORD_WHY, ordBuilt, ordDivWhy, ordDue, ordEntry, ordGoal, ordInput, ordKeys, ordLine, ordNext, ordOff,
  ordOffInput, ordPlan, ordShift, ordWhy } from './ca-order-core.js';

export const ORDER_OP = 'caOrder', ORDER_OFF_OP = 'caOrderOff';
export const ORDER_OPS = Object.freeze([ORDER_OP, ORDER_OFF_OP]);
export const isOrderOp = op => ORDER_OPS.includes(op);
/* the orders' collection (functions/ca-forces.js FORCE_KINDS), the due event's kind, and the saved record's fields: the
   payment set aside, and the orders called off whose materials are back in the stock */
export const ORDER_KIND = 'ord', ORDER_UP_KIND = 'orderUp';
export const ORDER_ESC = 'coe', ORDER_BACK = 'cor';
const NATION_FIELDS = ['reg', 'j', 'z'];

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const refuse = (code, extra = {}) => new HttpsError(['ca_ord_bad', 'ca_ord_count'].includes(code) ? 'invalid-argument' : 'failed-precondition', ORD_WHY[code] || 'That cannot be done.', { code, ...extra });
/* an order as kept, without the writer's own fields and its id */
const bare = o => { const { v: _v, t: _t, reg: _r, id: _i, ...x } = o; return x; };
const openOrders = (db, uid) => db.collection(`${CA_FORCES}/${uid}/${ORDER_KIND}`).where('open', '==', true).limit(ORD_READ_MAX);
const listed = (snap, reg) => snap.docs.map(s => ({ ...s.data(), id: s.id })).filter(o => o.reg === reg);

/* the orders called off whose materials the saved record says are back: nothing is left to do with them. Written with the
   caller's other writes */
function closeBack(tx, db, uid, { reg, parts, orders, nation, now, but = '' }) {
  const back = Array.isArray(nation[ORDER_BACK]) ? nation[ORDER_BACK] : [];
  for (const o of orders) if (o.id !== but && o.st === 'off' && o.n >= ordGoal(o) && back.includes(o.id))
    forcesSet(tx, db, uid, { reg, parts, kind: ORDER_KIND, id: o.id, data: { ...bare(o), open: false }, now });
}

/* an order placed, in the caller's transaction: reads, then writes. cfg {v, vals}. → the answer */
export async function orderPlace(tx, db, { uid, reg, parts, cfg, q, now, dueAdd }) {
  const X = phModel(q.m);
  if (!X || !Object.prototype.hasOwnProperty.call(ORD_FAC, X.ws)) throw refuse('ca_ord_bad');
  const [[nat, was, base, army], designs, heads, open] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), forceRef(db, uid, ORDER_KIND, q.id), forceRef(db, uid, 'bas', q.b), forcesRef(db, uid)),
    designsLoad(tx, db, uid, [X.m]),
    ledgerLoad(tx, db, [uid]),
    tx.get(openOrders(db, uid)),
  ]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_ord_nation');
  /* placed already: the answer went missing, or another tab asked too */
  if (was.exists) return { ok: true, dup: true, order: { ...was.data(), id: q.id } };
  const orders = listed(open, reg), line = ordLine(orders, q.b, ORD_FAC[X.ws], now);
  const b = base.exists && base.get('reg') === reg ? base.data() : null, A = army.exists ? army.data() : {};
  const why = ordWhy(cfg.vals, { b, ws: X.ws, mark: markNow(designs, X.m), c: q.c, line }) || ordDivWhy(A.div || {}, q.to, q.b);
  if (why) throw refuse(why);
  const P = ordPlan(cfg.vals, { ws: X.ws, tier: X.tier, c: q.c }, line, now, ms => regionMs(reg, ms));
  if (!P) throw refuse('ca_ord_unset');
  const nation = savedOf(nat);
  if (Object.keys(P.p).length && !phPaid(nation[ORDER_ESC], q.id, P.p)) throw refuse('ca_ord_unpaid', { price: P.p });
  const o = { b: q.b, f: ORD_FAC[X.ws], ws: X.ws, tier: X.tier, m: X.m, c: q.c, to: q.to, at: now, u: P.u, p: P.p, cv: cfg.v, s: P.s, bm: P.bm, bt: P.bt, n: 0, st: 'on', open: true };
  o.due = dueAdd(tx, db, { reg, parts, k: ORDER_UP_KIND, at: ordNext(o, 0), dep: now, u: uid, x: q.id, now });
  forcesSet(tx, db, uid, { reg, parts, kind: ORDER_KIND, id: q.id, data: o, now });
  closeBack(tx, db, uid, { reg, parts, orders, nation, now });
  ledgerSeal(tx, heads.get(uid), { reg, parts, o: ORDER_OP, entries: [ordEntry(q.id, X.m, q.c)], now });
  return { ok: true, order: { ...o, id: q.id, reg } };
}

/* an order called off, in the caller's transaction: reads, then writes. → the answer */
export async function orderCall(tx, db, { uid, reg, parts, q, now, dueAdd, dueDrop }) {
  const [[nat, snap], heads, open] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), forceRef(db, uid, ORDER_KIND, q.id)), ledgerLoad(tx, db, [uid]), tx.get(openOrders(db, uid)),
  ]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_ord_nation');
  if (!snap.exists || snap.get('reg') !== reg) throw refuse('ca_ord_none');
  const o = { ...snap.data(), id: q.id };
  if (o.st === 'off') return { ok: true, dup: true, order: o };
  const R = ordOff(o, now);
  if (!R) throw refuse('ca_ord_done');
  const orders = listed(open, reg), nation = savedOf(nat), up = ordShift(ordLine(orders, o.b, o.f, now), o, now);
  const again = (x, id, at) => { if (x.due) dueDrop(tx, db, x.due); return dueAdd(tx, db, { reg, parts, k: ORDER_UP_KIND, at, dep: x.at, u: uid, x: id, now }); };
  /* what is built but not in yet comes in at the next run; with nothing more to come its event goes */
  const next = { ...bare(o), st: 'off', off: now, cut: R.cut, rf: R.rf, open: Object.keys(R.rf).length > 0 || R.cut > o.n };
  if (R.cut > o.n) next.due = again(o, q.id, now);
  else { if (o.due) dueDrop(tx, db, o.due); next.due = ''; }
  forcesSet(tx, db, uid, { reg, parts, kind: ORDER_KIND, id: q.id, data: next, now });
  for (const [x, s] of up) {
    const y = { ...bare(x), s };
    y.due = again(x, x.id, ordNext(y, y.n));
    forcesSet(tx, db, uid, { reg, parts, kind: ORDER_KIND, id: x.id, data: y, now });
  }
  closeBack(tx, db, uid, { reg, parts, orders, nation, now, but: q.id });
  ledgerSeal(tx, heads.get(uid), { reg, parts, o: ORDER_OFF_OP, entries: [ordEntry(q.id, o.m, -R.left)], now });
  return { ok: true, order: { ...next, id: q.id, reg } };
}

/* civic: either op (above). auth is the caller's (a test account's region is the Reach) */
export async function caOrderAny(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const off = !!d && d.op === ORDER_OFF_OP, q = off ? ordOffInput(d) : ordInput(d), X = q && !off ? phModel(q.m) : null;
  if (!q || (!off && !X)) throw refuse('ca_ord_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_ord_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  /* the resolver imports this module for its handler (RES_KINDS.orderUp), so its dueAdd is fetched when first needed */
  const { dueAdd, dueDrop } = await import('./ca-resolver.js');
  if (off) return db.runTransaction(tx => orderCall(tx, db, { uid, reg, parts, q, now, dueAdd, dueDrop }));
  const cfg = await caCfgLoad();
  for (const k of ordKeys(X.ws)) caCfgGet(cfg, k);
  return db.runTransaction(tx => orderPlace(tx, db, { uid, reg, parts, cfg, q, now, dueAdd }));
}

/* the due event's handler (functions/ca-resolver.js RES_KINDS.orderUp). It shares the nation's ledger head, bases and army
   record with the run's other handlers (ctx.state): a battle, a base raised and a batch built in one run follow each
   other */
export const ORDER_UP_DUE = Object.freeze({
  n: 'a batch of units is built',
  async load(tx, ev, ctx) {
    if (!uidOk(ev.u) || typeof ev.x !== 'string' || !ORD_ID.test(ev.x)) throw refuse('ca_ord_bad');
    const s = await tx.get(forceRef(ctx.db, ev.u, ORDER_KIND, ev.x)), o = s.exists ? s.data() : null;
    if (!o) throw refuse('ca_ord_none');
    const S = await BASE_UP_DUE.load(tx, ev, ctx);
    await armyLoad(tx, ctx, ev.u);
    return { o, S, designs: await designsLoad(tx, ctx.db, ev.u, [o.m]) };
  },
  run(tx, ev, { o, S, designs }, ctx) {
    const { db, reg, parts, now } = ctx, upto = ordDue(o, now), c = upto - o.n;
    /* called off, moved up or handled already */
    if (o.reg !== reg || o.due !== ev.id || !(c > 0)) throw refuse('ca_ord_stale');
    const vals = ctx.state.get('cfg').vals, A = ctx.state.get(armyKey(ev.u)) || {}, mk = markNow(designs, o.m) || 1;
    const bases = [...S.bases].map(([id, b]) => ({ ...b, id })).filter(b => b.reg === reg), lim = divLimits(vals, bases);
    const D = divDeliver(divFit(layoutOf(ledgerCounts(S.L.head), A, bases), lim), { b: o.b, d: o.to, m: o.m, mk, c }, lim);
    const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv, ...keep } = A, army = { ...keep, ...layoutRecord(D.L), rv: (Number.isInteger(rv) ? rv : 0) + 1 };
    ledgerSeal(tx, S.L, { reg, parts, o: ORDER_UP_KIND, entries: [ordBuilt(ev.x, o.m, mk, c)], now });
    forcesSet(tx, db, ev.u, { reg, parts, data: army, now });
    ctx.state.set(armyKey(ev.u), { ...army, v: 1, t: now, reg });
    /* a battle later in this run may meet the first units of a model its division had none of */
    const F = ctx.state.get(forcesKey(ev.u));
    if (F && F.designs && !F.designs[o.m] && designs[o.m]) F.designs[o.m] = designs[o.m];
    const next = { ...bare(o), n: upto }, at = ordNext(next, upto);
    if (at === null) { next.due = ''; if (o.st === 'on') Object.assign(next, { st: 'done', open: false, dn: now }); else next.open = Object.keys(o.rf || {}).length > 0; }
    else next.due = ctx.add(tx, { k: ORDER_UP_KIND, at, dep: o.at, u: ev.u, x: ev.x });
    forcesSet(tx, db, ev.u, { reg, parts, kind: ORDER_KIND, id: ev.x, data: next, now });
    return { m: o.m, mk, c, div: D.div, left: ordGoal(next) - upto };
  },
});
