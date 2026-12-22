// GENERATED from functions/ca-order-core.js, functions/ca-models.json and functions/ca-designs.js by
// tools/ca-order-lazy.mjs: do not edit. After changing any of them, run
//   node tools/ca-order-lazy.mjs
// The rules of an order for units of Operation Citadel Ares as a lazy page (docs/ca-orders.md): the very module the
// server runs, and the models that can be ordered.
(window.EdictumLazy||(window.EdictumLazy={})).caordercore=function(G){
'use strict';
const {} = G;
const ORD_MODELS = Object.freeze({"boltRifle":{"ws":"arms","tier":1,"name":"Bolt-action rifle","bp":true},"subMachineGun":{"ws":"arms","tier":2,"name":"Submachine gun","bp":false},"lightMachineGun":{"ws":"arms","tier":2,"name":"Light machine gun","bp":false},"assaultRifle":{"ws":"arms","tier":3,"name":"Assault rifle","bp":false},"semiAutoRifle":{"ws":"arms","tier":3,"name":"Semi-automatic rifle","bp":false},"gpMachineGun":{"ws":"arms","tier":3,"name":"General-purpose machine gun","bp":false},"landship":{"ws":"tanks","tier":1,"name":"Landship","bp":true},"cavalryTank":{"ws":"tanks","tier":2,"name":"Cavalry tank","bp":false},"infantryTank":{"ws":"tanks","tier":2,"name":"Infantry tank","bp":false},"assaultGun":{"ws":"tanks","tier":3,"name":"Assault gun","bp":false},"mediumTank":{"ws":"tanks","tier":3,"name":"Medium tank","bp":false},"tankDestroyer":{"ws":"tanks","tier":3,"name":"Tank destroyer","bp":false}});
/* Orders for units, the rules (#819; docs/ca-orders.md; ideas 71, 81, 83 and 85 in the private design document). No
   import: the server's ops and the resolver (functions/ca-order.js) run this module, and the game runs the very same code
   as a lazy page, game/lazy/caordercore.js, written from it by node tools/ca-order-lazy.mjs (a test fails while the copy
   is not current). So the price and the time a page shows are the ones the server charges and keeps.

   - A nation orders any model it holds, of any tier, 1 to ORD_MAX units at a time, at a base that has the model's
     factory: the Motor Pool builds tanks, the Armoury small arms (ORD_FAC).
   - The price is the units' at their price (price.<office>.iron, .oil, .goods and .gold), each material rounded up once for
     the whole order. The unit's price is kept on the order, so what a cancelled order gives back never moves with the
     config.
   - A factory builds in batches: order.batch units in order.<office>.minutes of the region's own time, and a last batch
     that is not full takes as long. It builds one order after another, order.queue of them at once at most (the one being
     built is one of them). An order's batches come out as each is done.
   - An order called off gives back exactly the price of the units not built: a batch under way is not built. The orders
     behind it move up.

   An order (caForces/{uid}/ord/{id}), its id also its payment's:
     {b, f, ws, tier, m, c, to, at, u, p, cv    its base and factory; the model with its office and tier; how many; the
                                                division they go to ('' for the base's reserve); when it was placed; the
                                                unit's price, the price paid and the config's version
      s, bm, bt                                 when its first batch starts, a batch's time (ms, real) and its units: every
                                                other time follows from these (ordEnd, ordNext, ordDue)
      n, due                                    the units delivered so far, and the due event of its next batch
      st, open                                  on: queued or being built; done; off: called off. open: true while there is
                                                still something to do with it
      off, cut, rf}                             called off: when, the units built by then, and what is given back */

/* the most units one order may ask for (the issue's 1 to 500) */
const ORD_MAX = 500;
/* the open orders of one nation read at most: more than its bases' queues can hold */
const ORD_READ_MAX = 300;
/* the materials an order is paid in: the units' own (functions/ca-config.json price.*) */
const ORD_RES = Object.freeze(['iron', 'oil', 'goods', 'gold']);
/* the factory that builds a design office's models: the base building (functions/ca-bld-core.js BLD) */
const ORD_FAC = Object.freeze({ tanks: 'motor', arms: 'armoury' });
/* the config's keys */
const ORD_CFG = Object.freeze({ batch: 'order.batch', queue: 'order.queue' });
const ordUnitKey = (ws, r) => 'price.' + ws + '.' + r;
const ordMinKey = ws => 'order.' + ws + '.minutes';
/* the keys an order of an office reads: the op refuses (ca_cfg_unset) while one has no value */
const ordKeys = ws => [ORD_CFG.batch, ORD_CFG.queue, ordMinKey(ws), ...ORD_RES.map(r => ordUnitKey(ws, r))];
/* an order's id, which is also its payment's in the saved record (n.coe): the page makes it, so a request sent twice
   places one order */
const ORD_ID = /^co[A-Za-z0-9]{10}$/;
/* why an order is refused, by its code. The server sends the line; the page says the same before it asks */
const ORD_WHY = Object.freeze({
  ca_ord_bad: 'That is not an order for units.',
  ca_ord_count: 'An order is for 1 to 500 units.',
  ca_ord_nation: 'Found your nation first.',
  ca_ord_base: 'No such base of yours.',
  ca_ord_model: 'Your nation does not hold that model yet.',
  ca_ord_motor: 'That base has no Motor Pool: tanks are built in one.',
  ca_ord_armoury: 'That base has no Armoury: small arms are built in one.',
  ca_ord_queue: 'That factory has as many orders as it can hold. Wait for one to finish, or call one off.',
  ca_ord_div: 'No such division at that base.',
  ca_ord_unpaid: 'The price is not set aside in your saved nation yet. Try again in a moment.',
  ca_ord_unset: 'Orders are not ready yet.',
  ca_ord_none: 'No such order of yours.',
  ca_ord_done: 'Every unit of that order is built already.',
  ca_ord_stale: 'That batch is not due.',
});

const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const own = (o, k) => plain(o) && Object.prototype.hasOwnProperty.call(o, k);
const pos = x => Number.isInteger(x) && x > 0;
/* a list's value for a tier: its own, or the last one for any tier after it ("tier I, II, III and on") */
const tierVal = (v, tier) => (Array.isArray(v) && v.length && pos(tier) ? v[Math.min(tier, v.length) - 1] : undefined);

const ordCountOk = c => pos(c) && c <= ORD_MAX;

/* ── the price ── */
/* one unit's price for a model of office ws at a tier, as the config has it (fractions and all): each material over 0;
   null while the config has none */
function ordUnit(vals, ws, tier) {
  const out = {};
  for (const r of ORD_RES) {
    const v = tierVal(vals[ordUnitKey(ws, r)], tier);
    if (!fin(v) || v < 0) return null;
    if (v > 0) out[r] = v;
  }
  return out;
}
/* what c units cost at a unit's price: each material rounded up once, for them all; {} for none */
function ordCost(u, c) {
  const out = {};
  for (const r of ORD_RES) { const x = fin(u && u[r]) && c > 0 ? Math.ceil(u[r] * c - 1e-6) : 0; if (x > 0) out[r] = x; }
  return out;
}
/* what an order gives back once `built` of its units are built: the price paid less those units' price */
function ordBack(o, built) {
  const kept = ordCost(o.u, built), out = {};
  for (const r of ORD_RES) { const x = (own(o.p, r) ? o.p[r] : 0) - (kept[r] || 0); if (x > 0) out[r] = x; }
  return out;
}

/* ── the time: an order's start, its batch's time and its batch's units give every other ── */
const ordBatches = o => Math.ceil(o.c / o.bt);
const ordSpan = o => ordBatches(o) * o.bm;
const ordEnd = o => o.s + ordSpan(o);
/* the units an order is to have delivered in all: an order called off, those built by then */
const ordGoal = o => (o.st === 'off' ? (Number.isInteger(o.cut) ? o.cut : 0) : o.c);
/* the units of it built by time t */
const ordDue = (o, t) => (o.st === 'off' ? ordGoal(o) : t < o.s ? 0 : Math.min(o.c, Math.floor((t - o.s) / o.bm) * o.bt));
/* when its next batch is done, once n of its units are delivered; null when none is left */
const ordNext = (o, n) => (n >= ordGoal(o) ? null : o.st === 'off' ? o.off : o.s + (Math.floor(n / o.bt) + 1) * o.bm);

/* ── a factory's line: its orders being built or waiting at time t, in the order it builds them ── */
const ordLine = (orders, b, f, t) => orders.filter(o => o.st === 'on' && o.b === b && o.f === f && ordEnd(o) > t).sort((x, y) => x.s - y.s || x.at - y.at || (x.id < y.id ? -1 : 1));
/* when a new order at a factory would start: once the last one ahead of it is done, or now */
const ordStart = (line, now) => line.reduce((t, o) => Math.max(t, ordEnd(o)), now);

/* the order as it would be placed now: {c, u (the unit's price), p (the price), bt, bm, s (its start)}; null while the
   config has no price or time, or for a count that is not one. line: the factory's (ordLine); ms: a span of the region's
   own time in real milliseconds (functions/forbidden.js regionMs, the game's regMs). The page shows it, the server keeps
   and charges it */
function ordPlan(vals, { ws, tier, c }, line, now, ms) {
  const u = ordUnit(vals, ws, tier), min = tierVal(vals[ordMinKey(ws)], tier), bt = vals[ORD_CFG.batch];
  if (!u || !fin(min) || min <= 0 || !pos(bt) || !ordCountOk(c)) return null;
  return { c, u, p: ordCost(u, c), bt, bm: Math.max(1, Math.round(ms(min * 60000))), s: ordStart(line, now) };
}

/* why c units of a model of office ws cannot be ordered at base b now: '' or a code of ORD_WHY. mark: the mark the nation
   builds it at (0: it does not hold the model); line: the factory's */
function ordWhy(vals, { b, ws, mark, c, line }) {
  if (!own(ORD_FAC, ws)) return 'ca_ord_bad';
  if (!b) return 'ca_ord_base';
  if (!pos(mark)) return 'ca_ord_model';
  const x = own(b.bb, ORD_FAC[ws]) ? b.bb[ORD_FAC[ws]] : null;
  if (!x || !pos(x.lv)) return 'ca_ord_' + ORD_FAC[ws];
  if (!ordCountOk(c)) return 'ca_ord_count';
  return line.length >= (pos(vals[ORD_CFG.queue]) ? vals[ORD_CFG.queue] : 0) ? 'ca_ord_queue' : '';
}
/* the division an order's units go to must stand at its base ('' is the reserve). divs: {id: {b}} */
const ordDivWhy = (divs, to, b) => (!to || (own(divs, to) && divs[to] && divs[to].b === b) ? '' : 'ca_ord_div');

/* ── calling one off ── */
/* order o called off at time now: {cut: the units built, left: those not built, rf: what is given back}; null when it is
   not being built or waiting, or every unit is built */
function ordOff(o, now) {
  if (!o || o.st !== 'on') return null;
  const cut = ordDue(o, now), left = o.c - cut;
  return left > 0 ? { cut, left, rf: ordBack(o, cut) } : null;
}
/* the orders behind it, moved up: [[order, its new start]], those whose start changes. line: the factory's, o in it */
function ordShift(line, o, now) {
  const i = line.findIndex(x => x.id === o.id), out = [];
  if (i < 0) return out;
  let t = ordStart(line.slice(0, i), now);
  for (const x of line.slice(i + 1)) { if (x.s !== t) out.push([x, t]); t += ordSpan(x); }
  return out;
}

/* ── the army ledger's entries (functions/ca-ledger.js) ── */
/* an order placed, and called off: a record, {x: the order, v: its units, m}, the units not built taken off again */
const ordEntry = (id, m, c) => ({ k: 'order', x: id, v: c, m });
/* a batch built, at the mark its model has then; r: the order */
const ordBuilt = (id, m, mk, c) => ({ k: 'build', m, mk, c, r: id });

/* ── the requests ── */
const nameOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v) && v !== '__proto__';
/* an order: {id, b: the base, m: the model, c: how many, to: the division, '' for the reserve}, or null */
function ordInput(d) {
  if (!plain(d) || typeof d.id !== 'string' || !ORD_ID.test(d.id) || !nameOk(d.b) || typeof d.m !== 'string' || !/^[a-z][a-zA-Z0-9]{1,39}$/.test(d.m) || !Number.isInteger(d.c)) return null;
  if (d.to !== undefined && d.to !== null && d.to !== '' && !nameOk(d.to)) return null;
  return { id: d.id, b: d.b, m: d.m, c: d.c, to: d.to || '' };
}
/* an order called off: {id}, or null */
const ordOffInput = d => (plain(d) && typeof d.id === 'string' && ORD_ID.test(d.id) ? { id: d.id } : null);
return Object.freeze({ORD_MODELS, ORD_MAX, ORD_READ_MAX, ORD_RES, ORD_FAC, ORD_CFG, ordUnitKey, ordMinKey, ordKeys, ORD_ID, ORD_WHY, ordCountOk, ordUnit, ordCost, ordBack, ordBatches, ordSpan, ordEnd, ordGoal, ordDue, ordNext, ordLine, ordStart, ordPlan, ordWhy, ordDivWhy, ordOff, ordShift, ordEntry, ordBuilt, ordInput, ordOffInput});
};
