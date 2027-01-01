// GENERATED from functions/ca-order-core.js, functions/ca-models.json and functions/ca-designs.js by
// tools/ca-order-lazy.mjs: do not edit. After changing any of them, run
//   node tools/ca-order-lazy.mjs
// The rules of an order for units of Operation Citadel Ares as a lazy page (docs/ca-orders.md): the very module the
// server runs, and the models that can be ordered.
(window.EdictumLazy||(window.EdictumLazy={})).caordercore=function(G){
'use strict';
const {} = G;
const ORD_MODELS = Object.freeze({"boltRifle":{"ws":"arms","tier":1,"name":"Bolt-action rifle","bp":true},"subMachineGun":{"ws":"arms","tier":2,"name":"Submachine gun","bp":false},"lightMachineGun":{"ws":"arms","tier":2,"name":"Light machine gun","bp":false},"assaultRifle":{"ws":"arms","tier":3,"name":"Assault rifle","bp":false},"semiAutoRifle":{"ws":"arms","tier":3,"name":"Semi-automatic rifle","bp":false},"gpMachineGun":{"ws":"arms","tier":3,"name":"General-purpose machine gun","bp":false},"landship":{"ws":"tanks","tier":1,"name":"Landship","bp":true},"cavalryTank":{"ws":"tanks","tier":2,"name":"Cavalry tank","bp":false},"infantryTank":{"ws":"tanks","tier":2,"name":"Infantry tank","bp":false},"assaultGun":{"ws":"tanks","tier":3,"name":"Assault gun","bp":false},"mediumTank":{"ws":"tanks","tier":3,"name":"Medium tank","bp":false},"tankDestroyer":{"ws":"tanks","tier":3,"name":"Tank destroyer","bp":false}});
/* Orders for units, the rules (#819, #820; docs/ca-orders.md; ideas 71, 81 to 83, 85, 482 and 484 in the private design
   document). No import: the server's ops and the resolver (functions/ca-order.js) run this module, and the game runs the
   very same code as a lazy page, game/lazy/caordercore.js, written from it by node tools/ca-order-lazy.mjs (a test fails
   while the copy is not current). So the price and the time a page shows are the ones the server charges and keeps.

   - A nation orders any model it holds, of any tier, 1 to ORD_MAX units at a time, at a base that has the model's
     factory: the Motor Pool builds tanks, the Armoury small arms (ORD_FAC).
   - The price is the units' at their price (price.<office>.iron, .oil, .goods and .gold), less the discount of a large
     order (order.bulk.from units and more: order.bulk.cut), and never below order.floor of the list price whatever is
     taken off it. Each material is rounded up once for the whole order. The unit's price is kept on the order, and with a
     discount its price in each smaller order too, so what a cancelled order gives back never moves with the config.
   - A factory has production lines, by its level (bb.lines). A line builds a batch, order.batch units, in
     order.<office>.minutes of the region's own time, and a last batch that is not full takes as long. The orders stand in
     one queue, order.queue of them at once at most, and a line that is free takes the next batch of the first order that
     has one left: an order alone is built on every line, and the lines its last batches leave free start on the next one.
     An order's batches come out as each is done.
   - An order called off gives back the price paid, less what the units built cost in an order of that many: a discount for
     more goes with the units not built, so a large order called off is no cheaper than a small one. Never more than was
     paid is kept. Without a discount that is exactly the price of the units not built. A batch under way is not built. The
     orders behind it move up. So do all of them when the factory gets another line (ordDeal): no order is ever built
     later than it said.

   An order (caForces/{uid}/ord/{id}), its id also its payment's:
     {b, f, ws, tier, m, c, to, at, u, p, cv    its base and factory; the model with its office and tier; how many; the
                                                division they go to ('' for the base's reserve); when it was placed; the
                                                unit's price as paid, the price paid and the config's version
      dc, us                                    the discount in that price, as a share (0.05), and the unit's price by the
                                                size of an order as it was then: [{n: from this many units, u}], its own
                                                size last; neither without a discount
      q                                         its place in the factory's queue: one above the last order's then
      l, s, bm, bt                              when each of the factory's lines is free for it, by the line's number, and
                                                the first of them, its start; a batch's time (ms, real) and its units:
                                                every other time follows from these (ordEnd, ordNext, ordDue). An order
                                                placed before #820 has no l, and is built on one line, from s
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
const ORD_CFG = Object.freeze({ batch: 'order.batch', queue: 'order.queue', lines: 'bb.lines', from: 'order.bulk.from', cut: 'order.bulk.cut', floor: 'order.floor' });
const ordUnitKey = (ws, r) => 'price.' + ws + '.' + r;
const ordMinKey = ws => 'order.' + ws + '.minutes';
/* the keys an order of an office reads: the op refuses (ca_cfg_unset) while one has no value */
const ordKeys = ws => [...Object.values(ORD_CFG), ordMinKey(ws), ...ORD_RES.map(r => ordUnitKey(ws, r))];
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
/* the share of the list price an order of c units pays: 1 less the discount of the last step of order.bulk.from it
   reaches (order.bulk.cut), and never less than order.floor. The one place a price is lowered: a later part's cut (a
   pricing law, a doctrine) is taken off here too, before the floor. null while the config has none */
function ordShare(vals, c) {
  const from = vals[ORD_CFG.from], cut = vals[ORD_CFG.cut], floor = vals[ORD_CFG.floor];
  if (!Array.isArray(from) || !Array.isArray(cut) || !fin(floor)) return null;
  let off = 0;
  from.forEach((n, i) => { if (fin(n) && c >= n && fin(cut[i])) off = Math.max(off, cut[i]); });
  return Math.min(1, Math.max(floor, 1 - off));
}
/* the price of c units of a model of office ws at a tier: {u: the unit's price as paid, p: the price, and with a discount
   dc: it, as a share, and us: the unit's price from each size of order up to this one, [{n, u}]}; null while the config
   has none */
function ordPrice(vals, { ws, tier, c }) {
  const list = ordUnit(vals, ws, tier), share = ordShare(vals, c);
  if (!list || share === null) return null;
  /* a share's last digits (5.699999999999999) go; what is left out is far below what ordCost lets pass */
  const at = s => (s < 1 ? Object.fromEntries(Object.entries(list).map(([r, x]) => [r, Math.round(x * s * 1e9) / 1e9])) : list), u = at(share);
  if (!(share < 1)) return { u, p: ordCost(u, c) };
  const us = [1, ...vals[ORD_CFG.from].filter(n => pos(n) && n > 1 && n <= c).sort((a, b) => a - b)].map(n => ({ n, u: at(ordShare(vals, n)) }));
  return { u, p: ordCost(u, c), dc: Math.round((1 - share) * 1e6) / 1e6, us };
}
/* what c units cost at a unit's price: each material rounded up once, for them all; {} for none */
function ordCost(u, c) {
  const out = {};
  for (const r of ORD_RES) { const x = fin(u && u[r]) && c > 0 ? Math.ceil(u[r] * c - 1e-6) : 0; if (x > 0) out[r] = x; }
  return out;
}
/* what the `built` units of an order called off cost: as many in an order of their own, at the prices the order was placed
   at (us), and never more than was paid for them all. An order without us has one price for every size */
function ordKept(o, built) {
  const at = (Array.isArray(o.us) ? o.us : []).filter(x => x.n <= built).pop(), cost = ordCost(at ? at.u : o.u, built), out = {};
  for (const r of ORD_RES) { const x = Math.min(cost[r] || 0, own(o.p, r) ? o.p[r] : 0); if (x > 0) out[r] = x; }
  return out;
}
/* what an order gives back once `built` of its units are built: the price paid less what those cost */
function ordBack(o, built) {
  const kept = ordKept(o, built), out = {};
  for (const r of ORD_RES) { const x = (own(o.p, r) ? o.p[r] : 0) - (kept[r] || 0); if (x > 0) out[r] = x; }
  return out;
}

/* ── the time: when the lines are free for an order, its batch's time and its batch's units give every other ── */
/* a factory's production lines at base b, by its level (bb.lines; the last value for any level after it): 1 at least.
   null while the config has none */
function ordLines(vals, b, f) {
  const v = vals[ORD_CFG.lines], x = b && own(b.bb, f) ? b.bb[f] : null, n = tierVal(v, x && pos(x.lv) ? x.lv : 1);
  return Array.isArray(v) ? (pos(n) ? n : 1) : null;
}
/* when each line is free for an order, by the line's number */
const ordFree = o => (Array.isArray(o.l) && o.l.length ? o.l : [o.s]);
const ordBatches = o => Math.ceil(o.c / o.bt);
/* an order's batches dealt to its lines, each to the line that is free first: {e: when each batch is done, the first one
   first, free: when each line is free again} */
function dealt(o) {
  const free = ordFree(o).slice(), e = [];
  for (let k = ordBatches(o); k > 0; k--) {
    let i = 0;
    for (let j = 1; j < free.length; j++) if (free[j] < free[i]) i = j;
    free[i] += o.bm; e.push(free[i]);
  }
  return { e, free };
}
const ordEnd = o => { const { e } = dealt(o); return e.length ? e[e.length - 1] : o.s; };
/* the units an order is to have delivered in all: an order called off, those built by then */
const ordGoal = o => (o.st === 'off' ? (Number.isInteger(o.cut) ? o.cut : 0) : o.c);
/* the units of it built by time t */
const ordDue = (o, t) => (o.st === 'off' ? ordGoal(o) : t < o.s ? 0 : Math.min(o.c, dealt(o).e.filter(x => x <= t).length * o.bt));
/* when its next batch is done, once n of its units are delivered; null when none is left */
const ordNext = (o, n) => (n >= ordGoal(o) ? null : o.st === 'off' ? o.off : dealt(o).e[Math.floor(n / o.bt)]);

/* ── a factory's queue: its orders being built or waiting at time t, in the order it builds them (q; those placed before
   #820 have none, and were built one after another) ── */
const ordLine = (orders, b, f, t) => orders.filter(o => o.st === 'on' && o.b === b && o.f === f && ordEnd(o) > t)
  .sort((x, y) => (x.q || 0) - (y.q || 0) || x.s - y.s || x.at - y.at || (x.id < y.id ? -1 : 1));
/* the place in the queue of the next order there */
const ordPlace = line => line.reduce((q, o) => Math.max(q, o.q || 0), 0) + 1;
/* the queue dealt again from now on, when an order has left it or the factory has another line: every batch begun stays
   on its line, and the others go to the lines as they are free, order by order. → [[order, its lines, its start]], those
   that change. None is ever later for it. An order keeps the lines it has, should the factory have fewer; one with fewer
   than the factory (placed before #820, or before the config gave more) gets the others, before an order behind it does */
function ordDeal(line, lines, now) {
  const F = [], out = [];
  for (const o of line) {
    const was = ordFree(o), l = [];
    for (let i = 0; i < Math.max(lines, was.length); i++) l.push(was[i] <= now ? was[i] : Math.max(now, F[i] || 0));
    const s = Math.min(...l);
    dealt({ ...o, l, s }).free.forEach((t, i) => { F[i] = Math.max(F[i] || 0, t); });
    if (l.length !== was.length || l.some((t, i) => t !== was[i])) out.push([o, l, s]);
  }
  return out;
}
/* when each of a factory's lines is free for a new order: once the orders ahead of it (dealt again, as they are when it is
   placed) leave it, or now */
function ordOpen(line, lines, now) {
  const again = new Map(ordDeal(line, lines, now).map(([o, l, s]) => [o, { ...o, l, s }])), F = line.map(o => dealt(again.get(o) || o).free);
  return Array.from({ length: lines }, (_, i) => F.reduce((t, f) => Math.max(t, f[i] || 0), now));
}

/* the order as it would be placed now: {c, u (the unit's price as paid), p (the price), dc (its discount), bt, bm, l (when
   each line is free for it), s (its start)}; null while the config has no price or time, or for a count that is not one.
   b: the base, whose factory's level gives the lines; line: the factory's queue (ordLine); ms: a span of the region's own
   time in real milliseconds (functions/forbidden.js regionMs, the game's regMs). The page shows it, the server keeps and
   charges it */
function ordPlan(vals, { ws, tier, c, b }, line, now, ms) {
  const P = ordCountOk(c) ? ordPrice(vals, { ws, tier, c }) : null, min = tierVal(vals[ordMinKey(ws)], tier), bt = vals[ORD_CFG.batch], n = ordLines(vals, b, ORD_FAC[ws]);
  if (!P || !fin(min) || min <= 0 || !pos(bt) || !n) return null;
  const l = ordOpen(line, n, now);
  return { c, ...P, bt, bm: Math.max(1, Math.round(ms(min * 60000))), l, s: Math.min(...l) };
}

/* why c units of a model of office ws cannot be ordered at base b now: '' or a code of ORD_WHY. mark: the mark the nation
   builds it at (0: it does not hold the model); line: the factory's queue */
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
/* order o called off at time now: {cut: the units built, left: those not built, rf: what is given back, less: true when the
   units built lose some of the discount, so that less comes back}; null when it is not being built or waiting, or every
   unit is built. done: how many of its units count as built, when not all that are by now (#851: those that came in) */
function ordOff(o, now, done = null) {
  if (!o || o.st !== 'on') return null;
  const cut = done === null ? ordDue(o, now) : done, left = o.c - cut;
  if (left <= 0) return null;
  const kept = ordKept(o, cut), paid = ordCost(o.u, cut);
  return { cut, left, rf: ordBack(o, cut), less: ORD_RES.some(r => (kept[r] || 0) > (paid[r] || 0)) };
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
return Object.freeze({ORD_MODELS, ORD_MAX, ORD_READ_MAX, ORD_RES, ORD_FAC, ORD_CFG, ordUnitKey, ordMinKey, ordKeys, ORD_ID, ORD_WHY, ordCountOk, ordUnit, ordShare, ordPrice, ordCost, ordKept, ordBack, ordLines, ordFree, ordBatches, ordEnd, ordGoal, ordDue, ordNext, ordLine, ordPlace, ordDeal, ordOpen, ordPlan, ordWhy, ordDivWhy, ordOff, ordEntry, ordBuilt, ordInput, ordOffInput});
};
