// Orders for units (#819; docs/ca-orders.md; functions/ca-order-core.js, functions/ca-order.js; the Cities page's
// game/parts/js/2026-12-22-ca-orders.js and game/lazy/caorders.js). These tests check:
//   - the price: the units' at their price, each material rounded up once, every tier; the time: whole batches, one order
//     after another at a factory, on the region's clock;
//   - the preview is the charge: for any order, the price and the time the page's own copy works out are the ones the
//     server takes and keeps, to the unit and the millisecond;
//   - calling off gives back exactly the price of the units not built, at every moment of an order's life; the orders
//     behind it move up;
//   - the ops, on a fake Firestore: placed once however often it is sent, paid from the saved record, sealed in the ledger;
//     every refusal; refused while ca1 is off in a real region;
//   - the resolver: each batch comes in when it is done, at the mark of that moment, into the division's battalions and
//     free slots or the base's reserve, sealed as built; late runs bring several batches at once; a battle and a batch of
//     one nation in one run keep one ledger;
//   - the game: the page's copy of the rules current, the form, the queue, the payment set aside first, the materials of
//     an order called off back in the stock exactly once;
//   - the gate's registry, the config's entries, the docs.
// In a browser: test/ca-orders-e2e.mjs (npm run test:ca-orders), in the Forbidden Reach.
//   node --test test/ca-orders.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-order-core.js';
import * as O from '../functions/ca-order.js';
import * as R from '../functions/ca-resolver.js';
import * as D from '../functions/ca-div-core.js';
import * as Dv from '../functions/ca-divisions.js';
import * as De from '../functions/ca-designs.js';
import * as F from '../functions/ca-forces.js';
import * as L from '../functions/ca-ledger.js';
import * as Mo from '../functions/ca-models.js';
import { SEC_RES } from '../functions/ca-section-core.js';
import { BLD } from '../functions/ca-bld-core.js';
import { regionMs } from '../functions/forbidden.js';
import { caPartsOf, caPartOf, caFieldPart, CA_OPS, CA_FIELDS } from '../functions/ca-gate.js';
import { valueError } from '../functions/ca-config-core.js';
import CFG from '../functions/ca-config.json' with { type: 'json' };
import { current as lazyNow, OUT as LAZY } from '../tools/ca-order-lazy.mjs';
import { current as divNow } from '../tools/ca-div-lazy.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const J = x => JSON.parse(JSON.stringify(x)); /* the page's objects are of its own realm */
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', REAL = 'meridian';
const MIN = 60000, T0 = 1_700_000_000_000;
/* the config as it ships: every number this part reads has a default */
const VALS = Object.fromEntries(Object.entries(CFG.entries).map(([k, e]) => [k, e.def]));
const conf = (more = {}) => ({ v: 7, vals: { ...VALS, ...more } });
const frMs = ms => regionMs(REG, ms), realMs = ms => regionMs(REAL, ms);
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const plus = (...ps) => { const out = {}; for (const p of ps) for (const [k, v] of Object.entries(p)) out[k] = (out[k] || 0) + v; return out; };
/* a small generator of its own, so a failure can be run again */
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

/* ── the rules ── */
test('the price: the units at their price, each material rounded up once for the whole order, gold from tier III', () => {
  assert.deepEqual(C.ORD_RES, SEC_RES, 'the units’ own materials');
  assert.deepEqual(C.ordCost(C.ordUnit(VALS, 'tanks', 1), 10), { iron: 60, oil: 20, goods: 15 });
  assert.deepEqual(C.ordCost(C.ordUnit(VALS, 'tanks', 1), 1), { iron: 6, oil: 2, goods: 2 }, 'one and a half goods, rounded up');
  assert.deepEqual(C.ordCost(C.ordUnit(VALS, 'arms', 3), 20), { iron: 1750, oil: 140, goods: 700, gold: 7 }, 'to the unit: 20 at 0.35 bars are 7, not 8');
  assert.equal('gold' in C.ordUnit(VALS, 'tanks', 2), false);
  assert.deepEqual(C.ordUnit(VALS, 'tanks', 9), C.ordUnit(VALS, 'tanks', 3), 'a later tier: the last value');
  for (const ws of ['tanks', 'arms']) for (const tier of [1, 2, 3, 6]) for (let c = 1; c <= C.ORD_MAX; c += 7) {
    const u = C.ordUnit(VALS, ws, tier), p = C.ordCost(u, c);
    for (const r of C.ORD_RES) { const x = (u[r] || 0) * c; assert.ok((p[r] || 0) >= x - 1e-6 && (p[r] || 0) < x + 1, `${c} ${ws} ${tier} ${r}`); assert.ok(Number.isInteger(p[r] || 0)); }
  }
  for (const r of C.ORD_RES) assert.equal(C.ordUnit({ ...VALS, [C.ordUnitKey('tanks', r)]: null }, 'tanks', 1), null, 'no price of ' + r);
  assert.deepEqual([0, 1, 500, 501, 1.5, '3', null].map(C.ordCountOk), [false, true, true, false, false, false, false], '1 to 500');
});

test('the time: whole batches, one order after another at a factory, on the region’s clock', () => {
  const q = { ws: 'tanks', tier: 1 };
  const P = (c, line = [], ms = realMs, vals = VALS) => C.ordPlan(vals, { ...q, c }, line, T0, ms);
  assert.deepEqual(P(10), { c: 10, u: { iron: 6, oil: 2, goods: 1.5 }, p: { iron: 60, oil: 20, goods: 15 }, bt: 10, bm: 15 * MIN, s: T0 });
  assert.equal(C.ordEnd(P(10)) - T0, 15 * MIN); assert.equal(C.ordEnd(P(1)) - T0, 15 * MIN, 'a batch that is not full takes as long');
  assert.equal(C.ordEnd(P(11)) - T0, 30 * MIN); assert.equal(C.ordEnd(P(500)) - T0, 50 * 15 * MIN);
  assert.equal(C.ordEnd(P(500, [], frMs)) - T0, 50 * 15 * MIN / 4, 'four times as fast in the Forbidden Reach');
  assert.equal(C.ordPlan(VALS, { ws: 'arms', tier: 2, c: 10 }, [], T0, realMs).bm, 20 * MIN, 'small arms’ own minutes');
  const o = { ...P(25), id: 'a', b: 'b1', f: 'motor', st: 'on', at: T0 };
  /* what is built, batch by batch */
  assert.deepEqual([-1, 0, 15 * MIN - 1, 15 * MIN, 30 * MIN, 45 * MIN - 1, 45 * MIN, 99 * MIN].map(t => C.ordDue(o, T0 + t)), [0, 0, 0, 10, 20, 20, 25, 25]);
  assert.deepEqual([0, 10, 20, 25].map(n => { const t = C.ordNext(o, n); return t === null ? null : (t - T0) / MIN; }), [15, 30, 45, null]);
  /* the next order starts when the last one ahead is done; another factory's, base's or finished ones do not hold it up */
  const two = { ...P(10, [o]), id: 'b', b: 'b1', f: 'motor', st: 'on', at: T0 + 1 };
  assert.equal(two.s, C.ordEnd(o));
  const all = [two, { ...o, id: 'c', b: 'b2' }, { ...o, id: 'd', f: 'armoury' }, { ...o, id: 'e', st: 'done' }, { ...o, id: 'f', st: 'off' }, o];
  assert.deepEqual(C.ordLine(all, 'b1', 'motor', T0).map(x => x.id), ['a', 'b']);
  assert.deepEqual(C.ordLine(all, 'b1', 'motor', C.ordEnd(o)).map(x => x.id), ['b'], 'done by the clock: off the line, whether its last batch is in yet or not');
  /* no numbers, no plan */
  for (const k of ['order.tanks.minutes', 'order.batch', 'price.tanks.iron']) assert.equal(P(10, [], realMs, { ...VALS, [k]: null }), null, k);
  assert.equal(P(0), null); assert.equal(P(501), null);
});

test('calling off: what comes back and what the built units cost are the price paid, at every moment of every order', () => {
  for (const ws of ['tanks', 'arms']) for (const tier of [1, 2, 3]) for (const c of [1, 9, 10, 11, 37, 100, 499, 500]) {
    const o = { ...C.ordPlan(VALS, { ws, tier, c }, [], T0, frMs), st: 'on' };
    for (let k = 0; k < C.ordBatches(o); k++) {
      const t = T0 + k * o.bm + 5, x = C.ordOff(o, t);
      assert.equal(x.cut, k * 10); assert.equal(x.left, c - k * 10);
      assert.deepEqual(plus(x.rf, C.ordCost(o.u, x.cut)), o.p, `${c} ${ws} ${tier}, ${k} batches in`);
      assert.ok(Object.values(x.rf).every(v => Number.isInteger(v) && v > 0));
    }
    assert.deepEqual(C.ordOff(o, T0).rf, o.p, 'nothing built: all of it');
    assert.equal(C.ordOff(o, C.ordEnd(o)), null, 'all built: nothing to call off');
  }
  /* the config changed since: the order's own price counts */
  const o = { ...C.ordPlan(VALS, { ws: 'tanks', tier: 1, c: 20 }, [], T0, frMs), st: 'on' };
  assert.deepEqual(C.ordOff(o, T0 + o.bm).rf, { iron: 60, oil: 20, goods: 15 });
  /* waiting behind another: all of it */
  assert.deepEqual(C.ordOff({ ...o, s: T0 + 1e9 }, T0 + 5).rf, o.p);
  for (const st of ['off', 'done']) assert.equal(C.ordOff({ ...o, st }, T0), null);
});

test('calling off: the orders behind it move up, those ahead stay', () => {
  const line = [];
  for (const [id, c] of [['a', 20], ['b', 10], ['c', 30], ['d', 5]]) line.push({ ...C.ordPlan(VALS, { ws: 'tanks', tier: 1, c }, line, T0, realMs), id, b: 'b1', f: 'motor', st: 'on', at: T0 });
  const at = (list, now) => list.map(([x, s]) => [x.id, (s - now) / MIN]);
  assert.deepEqual(line.map(o => (o.s - T0) / MIN), [0, 30, 45, 90]);
  assert.deepEqual(at(C.ordShift(line, line[0], T0 + 15 * MIN), T0 + 15 * MIN), [['b', 0], ['c', 15], ['d', 60]], 'the one being built: the next starts now');
  assert.deepEqual(at(C.ordShift(line, line[1], T0 + 15 * MIN), T0), [['c', 30], ['d', 75]], 'one waiting: those behind it, not the one being built');
  assert.deepEqual(C.ordShift(line, line[3], T0), [], 'the last: nobody');
  assert.deepEqual(C.ordShift(line, { id: 'x' }, T0), []);
});

test('why not: the base, the model, the factory, the count, the queue, the division', () => {
  const b = { bb: { motor: { lv: 1 } } }, q = { b, ws: 'tanks', mark: 1, c: 10, line: [] };
  const why = x => C.ordWhy(VALS, { ...q, ...x });
  assert.equal(why({}), '');
  assert.equal(why({ b: null }), 'ca_ord_base'); assert.equal(why({ mark: 0 }), 'ca_ord_model'); assert.equal(why({ ws: 'artillery' }), 'ca_ord_bad'); assert.equal(why({ ws: 'toString' }), 'ca_ord_bad');
  assert.equal(why({ ws: 'arms' }), 'ca_ord_armoury'); assert.equal(why({ b: { bb: { armoury: { lv: 2 } } } }), 'ca_ord_motor'); assert.equal(why({ b: {} }), 'ca_ord_motor');
  for (const c of [0, 501, 2.5]) assert.equal(why({ c }), 'ca_ord_count');
  assert.equal(why({ line: Array(4).fill({}) }), ''); assert.equal(why({ line: Array(5).fill({}) }), 'ca_ord_queue');
  assert.equal(C.ordDivWhy({ D1: { b: 'b1' } }, '', 'b1'), ''); assert.equal(C.ordDivWhy({ D1: { b: 'b1' } }, 'D1', 'b1'), '');
  for (const [to, base] of [['D1', 'b2'], ['D2', 'b1'], ['toString', 'b1']]) assert.equal(C.ordDivWhy({ D1: { b: 'b1' } }, to, base), 'ca_ord_div');
  /* every code has its line, and the factories are the base buildings' */
  for (const x of ['ca_ord_motor', 'ca_ord_armoury', 'ca_ord_queue', 'ca_ord_div', 'ca_ord_unpaid']) assert.ok(C.ORD_WHY[x]);
  assert.deepEqual(Object.values(C.ORD_FAC).map(k => BLD[k].fac), ['tanks', 'small arms']);
  assert.deepEqual(Object.keys(C.ORD_FAC).sort(), Mo.DRAWN_OFFICES.slice().sort(), 'every office the Design Bureau opens has its factory');
});

test('the requests: only what an order is', () => {
  const d = { op: 'caOrder', id: 'coAbcdefghij', b: 'b1', m: 'landship', c: 10, to: 'D1' };
  assert.deepEqual(C.ordInput(d), { id: 'coAbcdefghij', b: 'b1', m: 'landship', c: 10, to: 'D1' });
  assert.equal(C.ordInput({ ...d, to: undefined }).to, '');
  for (const bad of [{ id: 'cuAbcdefghij' }, { id: 'co' }, { b: '__proto__' }, { b: 'a/b' }, { m: 'Landship' }, { m: 7 }, { c: '10' }, { c: 1.5 }, { to: 'a b' }, { to: 3 }]) assert.equal(C.ordInput({ ...d, ...bad }), null, JSON.stringify(bad));
  assert.equal(C.ordInput(null), null); assert.deepEqual(C.ordOffInput({ id: d.id }), { id: d.id }); assert.equal(C.ordOffInput({ id: 'x' }), null);
});

/* ── units coming in (functions/ca-div-core.js divDeliver) ── */
const CATS = { landship: { branch: 'tanks', tier: 1 }, boltRifle: { branch: 'infantry', tier: 1 } };
const LIM = { cat: CATS, slots: 4, cap: { infantry: 60, tanks: 40, artillery: 18 }, divs: { b1: 2 } };
const bat = (m, u, x = 0, more = {}) => ({ m, x, pk: sum(u), u, wc: 0, ...more });
const lay = (s, rs = [], more = {}) => ({ divs: { D1: { b: 'b1', n: 1, at: 0, s, ...more } }, rs: rs.length ? { b1: rs } : {}, loose: {}, home: 'b1', bases: ['b1', 'b2'] });
const units = l => l.map(s => [s.m, s.x, J(s.u)]);
test('units come in: a division’s battalions with room, then its free slots, the rest to the reserve', () => {
  const go = (l, more = {}) => D.divDeliver(l, { b: 'b1', d: 'D1', m: 'landship', mk: 2, c: 50, ...more }, LIM);
  const l0 = lay([bat('landship', { 1: 30 }, 2), bat('boltRifle', { 1: 60 })]), before = J(l0), a = go(l0);
  assert.deepEqual(J(l0), before, 'the layout handed in is not changed');
  assert.deepEqual(units(a.L.divs.D1.s), [['landship', 1.5, { 1: 30, 2: 10 }], ['boltRifle', 0, { 1: 60 }], ['landship', 0, { 2: 40 }]], 'experience averaged by count, a full battalion, a new one');
  assert.deepEqual([a.div, a.rs, a.loose], [50, 0, 0]);
  const b = go(l0, { c: 200 });
  assert.deepEqual([b.div, b.rs], [90, 110]); assert.deepEqual(units(b.L.rs.b1), [['landship', 0, { 2: 110 }]]); assert.equal(b.L.divs.D1.s.length, 4, 'no slot beyond the division’s');
  /* no division, one that is away, gone or at another base: the reserve, its Green battalion of the model */
  const res = lay([], [bat('landship', { 1: 5 }, 1), bat('landship', { 1: 7 })]);
  for (const [l, more] of [[res, { d: '' }], [{ ...res, divs: { D1: { ...res.divs.D1, mr: 'm1' } } }, {}], [res, { d: 'gone' }], [{ ...res, divs: { D1: { ...res.divs.D1, b: 'b2' } } }, {}]]) {
    const x = go(l, more);
    assert.deepEqual(units(x.L.rs.b1), [['landship', 1, { 1: 5 }], ['landship', 0, { 1: 7, 2: 50 }]]); assert.deepEqual([x.div, x.rs, x.loose], [0, 50, 0]);
  }
  /* a full reserve: any battalion of the model there; none, loose: the ledger holds them */
  const full = Array.from({ length: D.RESERVE_MAX }, (_, i) => bat('boltRifle', { 1: 1 }, 1 + i / 100));
  const f1 = go(lay([], [...full.slice(1), bat('landship', { 1: 50 }, 3)]), { d: '' });
  assert.deepEqual([f1.rs, f1.loose, f1.L.rs.b1.length], [50, 0, D.RESERVE_MAX]); assert.deepEqual(units(f1.L.rs.b1.slice(-1)), [['landship', 1.5, { 1: 50, 2: 50 }]]);
  assert.deepEqual([go(lay([], full), { d: '' }).loose, go(lay([]), { d: '', b: 'b9' }).loose], [50, 50]);
  /* its commander's rank caps its slots, as every change to a division does */
  assert.equal(D.divDeliver(lay([]), { b: 'b1', d: 'D1', m: 'landship', mk: 1, c: 500 }, { ...LIM, slots: 8 }).div, 160, 'a Colonel commands four battalions');
});

/* ── the ops and the resolver, on a fake Firestore ── */
const LAND = C.ordCost(C.ordUnit(VALS, 'tanks', 1), 10), RIFLES = C.ordCost(C.ordUnit(VALS, 'arms', 1), 10);
const nationDoc = (reg, more = {}) => ({ reg, j: JSON.stringify({ name: 'Ownerland', ...more }) });
const baseDoc = (reg, more = {}) => ({ reg, c: 5, at: 1, lv: 1, nm: 'Fort Ardent', bb: { motor: { lv: 1 }, armoury: { lv: 1 } }, ...more });
const world = ({ reg = REG, more = {}, base = {}, saved = {} } = {}) => fakeDb({ 'nations/nA': nationDoc(reg, saved), 'caForces/nA/bas/b1': baseDoc(reg, base), ...more });
const saved = (db, more, uid = 'nA') => { const d = db.store.get('nations/' + uid); db.store.set('nations/' + uid, { ...d, j: JSON.stringify({ ...JSON.parse(d.j), ...more }) }); };
let made = 0;
const newId = () => 'co' + String(++made).padStart(10, '0');
/* an order as the page places it: the price set aside under its id, then the op */
async function place(db, { m = 'landship', c = 10, b = 'b1', to = '', id = newId(), now = T0, reg = REG, parts = OFF, cfg = conf(), pay, uid = 'nA' } = {}) {
  const X = Mo.modelOf(m), r = pay === undefined ? C.ordCost(C.ordUnit(cfg.vals, X.workshop, X.tier), c) : pay;
  if (r) saved(db, { coe: { id, r, t: now } }, uid);
  return db.runTransaction(tx => O.orderPlace(tx, db, { uid, reg, parts, cfg, q: { id, b, m, c, to }, now, dueAdd: R.dueAdd }));
}
const callOff = (db, id, now, { reg = REG, parts = OFF, uid = 'nA' } = {}) => db.runTransaction(tx => O.orderCall(tx, db, { uid, reg, parts, q: { id }, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const run = (db, now, more = {}) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: conf(), ...more });
const order = (db, id, uid = 'nA') => db.store.get(`caForces/${uid}/ord/${id}`);
const dues = db => [...db.store.entries()].filter(([p]) => p.startsWith('caDue/')).map(([p, d]) => ({ id: p.slice(6), ...d })).sort((a, b) => a.at - b.at);
const head = (db, uid = 'nA') => db.store.get('caLedger/' + uid);
const army = (db, uid = 'nA') => db.store.get('caForces/' + uid);
const count = (db, m, mk = 1, uid = 'nA') => L.ledgerCount(L.ledgerHead(head(db, uid)), m, mk);
const refused = (p, c) => assert.rejects(p, e => code(e) === c || assert.fail(`${c} expected, ${code(e)}: ${e && e.message}`));
/* the entries sealed, oldest first, from the fake's array unions */
const entries = (db, uid = 'nA') => [...db.store.entries()].filter(([k]) => k.startsWith(`caLedger/${uid}/p/`)).flatMap(([, d]) => J(d.e)).sort((a, b) => a.n - b.n);

test('ten tanks ordered: paid, queued, sealed; built a batch’s time later, into the reserve, at the mark of that moment', async () => {
  const db = world(), id = newId(), a = await place(db, { id });
  const bm = 15 * MIN / 4;
  assert.deepEqual({ ...a.order, due: '' }, { b: 'b1', f: 'motor', ws: 'tanks', tier: 1, m: 'landship', c: 10, to: '', at: T0, u: { iron: 6, oil: 2, goods: 1.5 }, p: LAND, cv: 7, s: T0, bm, bt: 10, n: 0, st: 'on', open: true, due: '', id, reg: REG });
  assert.equal(a.dup, undefined);
  assert.deepEqual(dues(db).map(e => [e.k, e.u, e.x, e.at, e.id]), [['orderUp', 'nA', id, T0 + bm, a.order.due]]);
  assert.deepEqual(entries(db).map(e => [e.k, e.x, e.v, e.m, e.o, e.t]), [['order', id, 10, 'landship', 'caOrder', T0]], 'the order is sealed in the ledger');
  assert.equal(count(db, 'landship'), 0, 'and no unit is there yet');
  /* nothing before its time */
  assert.equal((await run(db, T0 + bm - 1)).n, 0);
  /* a section upgraded meanwhile: the batch is built at the new mark */
  const Mk2 = De.designNext(De.blueprintOf('landship'), 0, { sb: 0.01 });
  db.store.set('caForces/nA/des/landship', { ...Mk2, reg: REG });
  const r = await run(db, T0 + bm);
  assert.deepEqual(r.ev.map(e => [e.ok, e.r]), [[true, { m: 'landship', mk: 2, c: 10, div: 0, left: 0 }]]);
  assert.deepEqual(r.pw, ['nA'], 'its Military Power title is worked out again after the run (#839)');
  assert.deepEqual([count(db, 'landship', 1), count(db, 'landship', 2)], [0, 10]);
  assert.deepEqual(entries(db).slice(1).map(e => [e.k, e.m, e.mk, e.c, e.r, e.o]), [['build', 'landship', 2, 10, id, 'orderUp']], 'sealed as built, with its order');
  assert.deepEqual([army(db).rs, army(db).div, army(db).rv], [{ b1: [{ m: 'landship', x: 0, pk: 10, u: { 2: 10 }, wc: 0 }] }, {}, 1]);
  assert.deepEqual([order(db, id).st, order(db, id).open, order(db, id).n, order(db, id).due, order(db, id).dn], ['done', false, 10, '', T0 + bm]);
  assert.equal(dues(db).length, 0);
});

test('a big order comes in batch by batch; a late run brings every batch that is done at once', async () => {
  const db = world(), { order: { id, bm } } = await place(db, { c: 35 });
  await run(db, T0 + bm); assert.deepEqual([order(db, id).n, count(db, 'landship')], [10, 10]);
  assert.equal(dues(db)[0].at, T0 + 2 * bm);
  await run(db, T0 + 3 * bm + 9); assert.deepEqual([order(db, id).n, count(db, 'landship')], [30, 30], 'two batches at once');
  await run(db, T0 + 4 * bm); assert.deepEqual([order(db, id).n, order(db, id).st, count(db, 'landship')], [35, 'done', 35]);
  assert.deepEqual(entries(db).map(e => e.c || e.v), [35, 10, 20, 5]);
  /* an event left over changes nothing */
  db.store.set('caDue/late', { reg: REG, k: 'orderUp', at: T0, dep: 0, t: 0, u: 'nA', x: id });
  assert.deepEqual((await run(db, T0 + 9 * bm)).ev.map(e => [e.ok, e.why]), [[false, 'ca_ord_stale']]); assert.equal(count(db, 'landship'), 35);
});

test('one order after another at a factory, two factories side by side, a queue of five', async () => {
  const db = world(), bm = 15 * MIN / 4, first = await place(db, { c: 20 }), second = await place(db, { c: 10, now: T0 + 1000 });
  assert.equal(second.order.s, T0 + 2 * bm, 'after the one ahead');
  const guns = await place(db, { m: 'boltRifle', c: 10, now: T0 + 1000 });
  assert.equal(guns.order.s, T0 + 1000, 'the Armoury is free'); assert.equal(guns.order.f, 'armoury');
  for (let i = 0; i < 3; i++) await place(db, { c: 1, now: T0 + 2000 });
  await refused(place(db, { c: 1, now: T0 + 3000 }), 'ca_ord_queue');
  await place(db, { m: 'boltRifle', c: 1, now: T0 + 3000 });
  /* the first is done by the clock: there is a place again, whether the resolver has been by or not */
  assert.equal((await place(db, { c: 1, now: T0 + 2 * bm })).ok, true);
  await run(db, T0 + 3 * bm);
  assert.deepEqual([order(db, first.order.id).st, order(db, second.order.id).st, count(db, 'landship'), count(db, 'boltRifle')], ['done', 'done', 30, 11]);
});

test('sent again: the order that stands, placed and paid once', async () => {
  const db = world(), id = newId(), a = await place(db, { id }), n = head(db).n, stored = J(order(db, id));
  const b = await place(db, { id, now: T0 + 5, pay: null });
  assert.deepEqual([b.ok, b.dup, b.order.id, b.order.due], [true, true, id, a.order.due]);
  assert.equal(head(db).n, n); assert.equal(dues(db).length, 1); assert.deepEqual(J(order(db, id)), stored);
  /* after it is done too, though the payment is still set aside in the record */
  await run(db, T0 + 15 * MIN);
  const c = await place(db, { id, c: 500, now: T0 + 16 * MIN, pay: LAND });
  assert.deepEqual([c.dup, c.order.st, c.order.c], [true, 'done', 10], 'an old payment never buys again');
});

test('refused: unpaid, short, another’s payment, no base, no factory, a model not held, too many, no division, no nation', async () => {
  const db = world({ base: { bb: { motor: { lv: 1 } } }, more: { 'caForces/nA': { div: { D1: { b: 'b2', n: 1, at: 0, s: [] } }, rs: {}, rv: 3, reg: REG }, 'caForces/nA/bas/b2': baseDoc(REG, { bb: {} }), 'caForces/nA/bas/far': baseDoc(REAL) } });
  await refused(place(db, { pay: null }), 'ca_ord_unpaid');
  await refused(place(db, { pay: { ...LAND, iron: LAND.iron - 1 } }), 'ca_ord_unpaid');
  await refused(place(db, { pay: { iron: 1e6 } }), 'ca_ord_unpaid');
  const e = await place(db, { pay: { iron: 1 } }).catch(x => x); assert.deepEqual(e.details.price, LAND, 'with the price');
  saved(db, { coe: { id: 'coSomeOther01', r: LAND, t: 1 } });
  await refused(place(db, { pay: null }), 'ca_ord_unpaid');
  await refused(place(db, { b: 'none' }), 'ca_ord_base'); await refused(place(db, { b: 'far' }), 'ca_ord_base'); await refused(place(db, { b: 'b2' }), 'ca_ord_motor');
  await refused(place(db, { m: 'boltRifle' }), 'ca_ord_armoury');
  await refused(place(db, { m: 'mediumTank' }), 'ca_ord_model'); await refused(place(db, { m: 'fieldGun', pay: LAND }), 'ca_ord_bad');
  for (const c of [0, 501]) await refused(place(db, { c, pay: LAND }), 'ca_ord_count');
  await refused(place(db, { to: 'D1' }), 'ca_ord_div'); await refused(place(db, { to: 'D9' }), 'ca_ord_div');
  await refused(place(db, { cfg: conf({ 'order.tanks.minutes': null }) }), 'ca_ord_unset');
  db.store.set('nations/nX', nationDoc(REAL)); await refused(place(db, { uid: 'nX' }), 'ca_ord_nation');
  assert.equal([...db.store.keys()].filter(k => /^caDue|\/ord\/|^caLedger/.test(k)).length, 0, 'nothing written');
});

test('a tier II and a tier III model, once the nation holds them', async () => {
  const held = m => { const M = Mo.modelOf(m); return { ws: M.workshop, br: M.branch, tier: M.tier, m, sec: Array(6).fill(0), mark: 1, mk: { 1: { sb: 0, sec: Array(6).fill(0) } }, reg: REG }; };
  const db = world({ more: { 'caForces/nA/des/cavalryTank': held('cavalryTank'), 'caForces/nA/des/assaultRifle': held('assaultRifle') } });
  const a = await place(db, { m: 'cavalryTank', c: 500 }), b = await place(db, { m: 'assaultRifle', c: 20 });
  assert.deepEqual([a.order.tier, a.order.bm, a.order.p], [2, 30 * MIN / 4, { iron: 22500, oil: 7500, goods: 6000 }]);
  assert.deepEqual([b.order.tier, b.order.bm, b.order.p], [3, 30 * MIN / 4, { iron: 1750, oil: 140, goods: 700, gold: 7 }]);
});

test('into a division: its battalion, its free slots, then the reserve; the other fields of the army record are kept', async () => {
  const db = world({ more: { 'caForces/nA': { div: { D1: { b: 'b1', n: 1, at: 5, rd: { gr: 2, p: 1, t: 4 }, s: [bat('landship', { 1: 25 }, 1)] } }, rs: {}, rv: 6, bm: { b1: 80 }, kd: { n: 5 }, reg: REG },
    'caLedger/nA': L.ledgerNext(L.ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 25 }], { now: 1, o: 'test' }).head } });
  const { order: { id, bm } } = await place(db, { c: 200, to: 'D1' });
  await run(db, T0 + bm);
  assert.deepEqual([army(db).rv, army(db).bm, army(db).kd, army(db).div.D1.rd], [7, { b1: 80 }, { n: 5 }, { gr: 2, p: 1, t: 4 }]);
  assert.deepEqual(units(army(db).div.D1.s), [['landship', 0.714, { 1: 35 }]]);
  await run(db, T0 + 20 * bm);
  assert.deepEqual(units(army(db).div.D1.s).map(x => sum(x[2])), [40, 40, 40, 40]); assert.deepEqual(units(army(db).rs.b1).map(x => sum(x[2])), [65]);
  assert.equal(count(db, 'landship'), 225); assert.equal(order(db, id).st, 'done');
  /* away on a march: the reserve */
  const { order: { id: id2 } } = await place(db, { c: 10, to: 'D1', now: T0 + 30 * bm });
  db.store.set('caForces/nA', { ...army(db), div: { D1: { ...army(db).div.D1, mr: 'm1', s: [] } } });
  await run(db, T0 + 31 * bm);
  assert.deepEqual([army(db).div.D1.s.length, army(db).div.D1.mr, order(db, id2).st], [0, 'm1', 'done']);
});

test('called off: exactly the units not built, sealed; the orders behind move up; closed once the record has it back', async () => {
  const db = world(), bm = 15 * MIN / 4, a = await place(db, { c: 30 }), b = await place(db, { c: 10, now: T0 + 1 }), c = await place(db, { c: 20, now: T0 + 2 });
  await run(db, T0 + bm);
  const now = T0 + bm + 1000, r = await callOff(db, a.order.id, now);
  assert.deepEqual([r.order.st, r.order.cut, r.order.rf, r.order.open, r.order.due], ['off', 10, plus(LAND, LAND), true, '']);
  assert.deepEqual(plus(r.order.rf, C.ordCost(r.order.u, 10)), a.order.p);
  assert.deepEqual(entries(db).slice(-1).map(e => [e.k, e.x, e.v, e.m, e.o]), [['order', a.order.id, -20, 'landship', 'caOrderOff']]);
  assert.deepEqual([order(db, b.order.id).s, order(db, c.order.id).s], [now, now + bm], 'the next one starts now');
  assert.deepEqual(dues(db).map(e => [e.x, e.at]), [[b.order.id, now + bm], [c.order.id, now + 2 * bm]], 'one event each, at its new time');
  /* again: the same answer, nothing more */
  const n = head(db).n, r2 = await callOff(db, a.order.id, now + 5);
  assert.deepEqual([r2.dup, r2.order.rf, head(db).n], [true, r.order.rf, n]);
  await run(db, now + 3 * bm);
  assert.equal(count(db, 'landship'), 40, 'ten, ten and twenty: none of the units called off');
  await refused(callOff(db, b.order.id, now + 9 * bm), 'ca_ord_done'); await refused(callOff(db, 'coNothing0001', now), 'ca_ord_none');
  /* open until the saved record lists it: the materials are back in the stock */
  assert.equal(order(db, a.order.id).open, true);
  await place(db, { c: 1, now: now + 9 * bm }); assert.equal(order(db, a.order.id).open, true);
  saved(db, { cor: [a.order.id] });
  await place(db, { c: 1, now: now + 9 * bm }); assert.equal(order(db, a.order.id).open, false); assert.deepEqual(order(db, a.order.id).rf, r.order.rf);
});

test('called off with a batch done that is not in yet: those units stay and still come in', async () => {
  const db = world(), bm = 15 * MIN / 4, { order: { id } } = await place(db, { c: 40 });
  const r = await callOff(db, id, T0 + 2 * bm + 7);
  assert.deepEqual([r.order.cut, r.order.n, sum(r.order.rf)], [20, 0, sum(LAND) * 2]);
  assert.equal(dues(db).length, 1);
  saved(db, { cor: [id] });
  const other = await place(db, { m: 'boltRifle', now: T0 + 2 * bm + 8 }); assert.equal(order(db, id).open, true, 'not closed before they are in');
  await run(db, T0 + 2 * bm + 9);
  assert.deepEqual([count(db, 'landship'), order(db, id).n, order(db, id).st, order(db, id).due], [20, 20, 'off', '']);
  await callOff(db, other.order.id, T0 + 2 * bm + 10); assert.equal(order(db, id).open, false, 'and closed by the next op');
  /* free units: nothing to give back, nothing left to do */
  const free = conf(Object.fromEntries(C.ORD_RES.map(k => [C.ordUnitKey('tanks', k), [0, 0, 0]]))), f = world(), x = await place(f, { cfg: free, pay: null });
  assert.deepEqual([x.order.p, (await callOff(f, x.order.id, T0 + 1)).order.open], [{}, false]);
});

test('a battle and a batch of one nation in one run keep one ledger and one army', async () => {
  /* the shared head and army record: what forcesLoad reads and what ledgerOfRun reads are one */
  const db = world({ more: { 'caLedger/nA': L.ledgerNext(L.ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 25 }], { now: 1, o: 'test' }).head } });
  const { order: { bm } } = await place(db, { c: 10 });
  const seen = [], kinds = { ...R.RES_KINDS, siege: { n: 'a loss', async load(tx, ev, ctx) {
    const F1 = { L: (await L.ledgerLoad(tx, ctx.db, [ev.u])).get(ev.u) }; L.ledgerShare(ctx, ev.u, F1); return F1; },
  run(tx, ev, F1, ctx) { L.ledgerSeal(tx, F1.L, { reg: ctx.reg, parts: ctx.parts, o: 'test', entries: [{ k: 'lose', m: 'landship', mk: 1, c: 5 }], now: ctx.now }); seen.push(L.ledgerCount(F1.L.head, 'landship', 1)); } } };
  for (const at of [T0 + bm - 5, T0 + bm + 5]) db.store.set('caDue/z' + at, { reg: REG, k: 'siege', at, dep: 0, t: 0, u: 'nA' });
  const r = await run(db, T0 + bm + 10, { kinds });
  assert.deepEqual(r.ev.map(e => [e.k, e.ok]), [['siege', true], ['orderUp', true], ['siege', true]]);
  assert.deepEqual(seen, [20, 25]); assert.equal(count(db, 'landship'), 25, '25 − 5 + 10 − 5: neither seal wrote over the other');
  assert.equal(L.ledgerVerify(head(db), [{ ...entries(db)[0] }]).ok, false);
  assert.match(read('functions/ca-march-due.js'), /ledgerShare\(ctx, u, F\); ctx\.state\.set\(forcesKey\(u\), F\)/, 'the battles share theirs');
});

test('dark: refused in a real region while ca1 is off, open there once it is on; the registry', async () => {
  const db = world({ reg: REAL });
  await refused(place(db, { reg: REAL }), 'ca_off');
  assert.equal([...db.store.keys()].filter(k => /^caDue|\/ord\/|^caLedger/.test(k)).length, 0, 'nothing written');
  const a = await place(db, { reg: REAL, parts: ON });
  assert.equal(a.order.bm, 15 * MIN, 'the real clock');
  await refused(callOff(db, a.order.id, T0 + 1, { reg: REAL }), 'ca_off');
  assert.equal(order(db, a.order.id).st, 'on');
  for (const op of O.ORDER_OPS) { assert.equal(caPartOf(op), 'ca1'); assert.ok(CA_OPS.ca1.includes(op)); assert.ok(O.isOrderOp(op)); }
  for (const f of [O.ORDER_ESC, O.ORDER_BACK]) { assert.equal(caFieldPart(f), 'ca1'); assert.ok(CA_FIELDS.ca1.includes(f)); }
  assert.equal(O.isOrderOp('caMarch'), false);
  assert.ok(F.FORCE_KINDS[O.ORDER_KIND]); assert.equal(R.RES_KINDS[O.ORDER_UP_KIND], O.ORDER_UP_DUE); assert.equal(L.LEDGER_KINDS.order.type, 'record');
  const civic = read('functions/civic.js');
  for (const s of ['!isOrderOp(op)', "['cor:' + uid", 'if (isOrderOp(d.op)) return caOrderAny(db, req.auth, d);']) assert.ok(civic.includes(s), s);
});

test('the config: a queue of five by default, whole and at least one', () => {
  const e = CFG.entries['order.queue'];
  assert.deepEqual([e.part, e.type, e.def, e.issue], ['ca1', 'int', 5, 819]);
  assert.equal(valueError(e, 5), ''); for (const v of [0, 51, 1.5, '5']) assert.notEqual(valueError(e, v), '');
  for (const ws of Object.keys(C.ORD_FAC)) for (const k of C.ordKeys(ws)) assert.ok(CFG.entries[k] && CFG.entries[k].def !== undefined && CFG.entries[k].part === 'ca1', k + ' has a default, and players may see it');
});

/* ── the game ── */
const PART = read('game/parts/js/2026-12-22-ca-orders.js'), PAGE = read('game/lazy/caorders.js'), CORE = read(LAZY);
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '’').replace(/\s+/g, ' ').trim();
const lazyMod = (src, name) => { const box = { window: {} }; vm.createContext(box); vm.runInContext(src, box); return box.window.EdictumLazy[name]({}); };
const K = lazyMod(CORE, 'caordercore'), DCORE = lazyMod(read('game/lazy/cadivcore.js'), 'cadivcore');
const costText = c => ['iron', 'oil', 'goods'].filter(k => c[k]).map(k => c[k] + ' ' + k).concat(c.gold ? [c.gold + ' gold bar' + (c.gold === 1 ? '' : 's')] : []).join(', ');

test('the page’s copy of the rules is the server’s own, with the models that can be ordered', () => {
  assert.equal(CORE, lazyNow(), `${LAZY} is not current: run node tools/ca-order-lazy.mjs`);
  assert.equal(read('game/lazy/cadivcore.js'), divNow(), 'node tools/ca-div-lazy.mjs');
  assert.deepEqual(J(K.ORD_WHY), J(C.ORD_WHY));
  assert.deepEqual(Object.keys(K.ORD_MODELS).sort(), Mo.DRAWN_OFFICES.flatMap(ws => Mo.WORKSHOPS[ws].tiers.flat().map(m => m.id)).sort());
  for (const [m, M] of Object.entries(K.ORD_MODELS)) { const X = Mo.modelOf(m); assert.deepEqual([M.ws, M.tier, M.name, M.bp], [X.workshop, X.tier, X.name, !!De.blueprintOf(m)]); }
});

/* the page with what the game lends it. answer(q) is the server's; held: what a save holds */
function page({ bases = [baseDoc(REG)], all = [], des = {}, stock = { iron: 1e5, oil: 1e5, goods: 1e5 }, gold = 500, cfg = {}, divs = null, coe, answer, doc = false, saves = true, army = null } = {}) {
  const V = { ...VALS, ...cfg }, COR = { all: all && new Map(all.map(o => [o.id, o])), des, off: [], busy: false, msg: '', ui: {}, f: { b: '', m: '', c: '10', to: '' }, kept: '', err: '' };
  const S = { nation: { name: 'Ownerland', ...(coe ? { coe } : {}) }, uid: 'nA', view: 'cities', db: { doc: p => ({ get: async () => { reads.push(p); return { exists: typeof doc === 'function' ? doc() : doc }; } }) } };
  const warns = [], pays = [], asks = [], toasts = [], reads = [], els = {}, L = divs ? { divs, rs: {}, loose: {}, home: 'b1', bases: ['b1', 'b2'] } : null;
  const lim = { ...LIM, divs: { b1: 2, b2: 2 } };
  const box = { window: {}, crypto: webcrypto, document: { getElementById: id => els[id] || null } };
  box.window.claude = { use: async () => ({ request: async q => { asks.push(q); return answer(q); } }) };
  const mine = bases.map((b, i) => ({ ...b, id: 'b' + (i + 1) }));
  const mods = { caordercore: K, cadivcore: DCORE, cadivs: { layout: () => L, limits: () => lim }, cabldcore: null, cacrewcore: army && { CREW_KEYS: [], orderSoldiers: (v, c, u) => Object.values(u)[0] * 5 }, cacrews: army && { army: () => army, roomOf: () => army.room } };
  const G = { S, COR, CAB: {}, CAB_LV: ['', 'Outpost'], esc: escH, list: a => a.join(' and '), render: () => {}, toast: t => toasts.push(t), fmtWait: ms => `${Math.round(ms / 6000) / 10} min`, caCfg: k => V[k], caHere: () => true,
    regMs: ms => ms / 4, cabMine: () => mine, cabActs: () => true, corCost: costText, cabSaved: async () => saves, stockNow: () => ({ ...stock }), rareNow: () => gold, num0: x => Number(x) || 0, lzMod: n => mods[n],
    corEsc: n => (n && n.coe) || null, corTake() { takes.n++; }, corDue() {}, cmpOrderWarn: (u, w) => { warns.push(J([u, w])); return ''; },
    corPay: (k, v) => { pays.push([k, k === 'pk' ? v.id : v]); if (k === 'pk') { S.nation.coe = { id: v.id, r: J(v.r), t: 1 }; for (const r of ['iron', 'oil', 'goods']) stock[r] -= v.r[r] || 0; }
      else if (S.nation.coe && S.nation.coe.id === v) { if (k === 'rel') for (const r of ['iron', 'oil', 'goods']) stock[r] += S.nation.coe.r[r] || 0; delete S.nation.coe; } } };
  const takes = { n: 0 };
  vm.createContext(box); vm.runInContext(PAGE, box);
  return { ui: box.window.EdictumLazy.caorders(G), COR, S, pays, asks, toasts, reads, els, stock, takes, warns };
}
const placed = (q, more = {}) => ({ id: q.id, b: q.b, f: 'motor', ws: 'tanks', tier: 1, m: q.m, c: q.c, to: q.to, at: Date.now(), u: { iron: 6 }, p: {}, s: Date.now(), bm: 1000, bt: 10, n: 0, st: 'on', open: true, due: 'x', reg: REG, ...more });
const tick = () => new Promise(r => setImmediate(r));

test('the form’s price and time are the ones the server charges and keeps, whatever is ordered', async () => {
  const R0 = rnd(819), held = {};
  for (const [m, M] of Object.entries(K.ORD_MODELS)) if (!M.bp) held[m] = { mark: 1 + Math.floor(R0() * 5), nm: M.name };
  const desDocs = Object.fromEntries(Object.keys(held).map(m => { const X = Mo.modelOf(m); return ['caForces/nA/des/' + m, { ws: X.workshop, br: X.branch, tier: X.tier, m, sec: Array(6).fill(0), mark: 1, mk: { 1: { sb: 0, sec: Array(6).fill(0) } }, reg: REG }]; }));
  const db = world({ more: desDocs }), now0 = Date.now(), models = Object.keys(K.ORD_MODELS);
  for (let i = 0; i < 60; i++) {
    /* the orders open so far, as the page reads them; one called off now and then */
    const all = [...db.store.entries()].filter(([k, o]) => /\/ord\//.test(k) && o.open).map(([k, o]) => ({ ...o, id: k.split('/').pop() })), now = now0 + i * 7 * MIN;
    const P = page({ all, des: Object.fromEntries(Object.entries(held)) }), m = models[Math.floor(R0() * models.length)], c = 1 + Math.floor(R0() * 500);
    Object.assign(P.COR.f, { m, c: String(c) });
    const Q = P.ui.quote(now), id = newId();
    if (Q.why) { assert.equal(Q.why, 'ca_ord_queue'); await refused(place(db, { m, c, id, now, cfg: conf() }), 'ca_ord_queue'); continue; }
    const got = await place(db, { m, c, id, now, pay: J(Q.P.p) });
    assert.deepEqual(J(Q.P.p), got.order.p, `${c} × ${m}: the price`);
    assert.deepEqual([Q.P.s, Q.P.bm, Q.P.bt, K.ordEnd(Q.P)], [got.order.s, got.order.bm, got.order.bt, C.ordEnd(got.order)], `${c} × ${m}: the time`);
    if (i % 9 === 8) await callOff(db, id, now + MIN);
    await run(db, now + 2 * MIN);
  }
});

test('the form: the models held at the base’s factories, the price, the time, what is missing', () => {
  const P = page({ divs: { D1: { b: 'b1', n: 1, at: 0, s: [bat('landship', { 1: 35 })] }, D2: { b: 'b1', n: 2, at: 0, mr: 'm1', s: [] } } }), h = P.ui.section(), t = text(h);
  assert.match(h, /^<section class="section cor-sec" id="cor-sec" data-ca="ca1"/, 'gated');
  assert.match(t, /Unit orders Order any model your nation holds, up to 500 at a time\. A factory builds 10 at a time/);
  assert.match(t, /60 iron, 20 oil, 15 goods · all 10 built in 3\.8 min Order 10 × Landship No units are being built\./);
  assert.match(h, /<optgroup label="Tanks"><option value="landship" selected>Landship · Mk 1<\/option><\/optgroup><optgroup label="Small arms"><option value="boltRifle">Bolt-action rifle · Mk 1<\/option>/);
  assert.doesNotMatch(h, /cavalryTank/, 'not a model it does not hold'); assert.doesNotMatch(h, /id="cor-b"/, 'one base: no choice of base');
  assert.match(h, /<option value="" selected>The base’s reserve<\/option><option value="D1">1st Division<\/option><option value="D2">2nd Division \(away\)<\/option>/);
  assert.match(h, /id="cor-go" data-cor="go">Order 10 × Landship<\/button>/, 'ready');
  /* a big one, into a division with little room */
  P.COR.f.c = '200'; P.COR.f.to = 'D1';
  assert.match(text(P.ui.section()), /1200 iron, 400 oil, 300 goods · all 200 built in 75 min The first 10 are ready in 3\.8 min, then 10 more every 3\.8 min\. The 1st Division has room for 125 of them; the others go to the reserve\./);
  P.COR.f.to = 'D2'; assert.match(text(P.ui.section()), /The 2nd Division is away: units built before it is home go to the reserve\./);
  /* short: what is missing, what it can pay for, no button */
  const S1 = page({ stock: { iron: 30, oil: 1000, goods: 0.5 } });
  assert.match(text(S1.ui.section()), /You need 30 iron and 15 goods more\. Order 10/); assert.match(S1.ui.section(), /id="cor-go" data-cor="go" disabled>/);
  const S2 = page({ stock: { iron: 31, oil: 1000, goods: 100 } }); assert.match(text(S2.ui.section()), /You need 29 iron more\. You can pay for 5\./);
  assert.equal(S2.ui.most({ iron: 6 }, { iron: 31, oil: 0, goods: 0, gold: 0 }), 5);
  /* what is no number of units */
  for (const c of ['', '0', '501', '2.5', '-3', 'x']) { S2.COR.f.c = c; assert.match(text(S2.ui.section()), /An order is for 1 to 500 units\. Order No units/, JSON.stringify(c)); assert.match(S2.ui.section(), /data-cor="go" disabled>/); }
  /* gold from tier III, a design's own name, its mark */
  const T3 = page({ des: { mediumTank: { mark: 4, nm: 'Badger & Co' } } }); T3.COR.f.m = 'mediumTank'; T3.COR.f.c = '20';
  assert.match(T3.ui.section(), /Badger &amp; Co · Mk 4/); assert.match(text(T3.ui.section()), /4200 iron, 1400 oil, 1120 goods, 14 gold bars/);
});

test('the form: no factory, one factory, two bases; not read yet; the warnings', () => {
  const none = page({ bases: [baseDoc(REG, { bb: {} })] }); assert.match(text(none.ui.section()), /none of your bases has one yet\. Build a Motor Pool for tanks or an Armoury for small arms, above: a base’s first factory is free\./);
  assert.doesNotMatch(none.ui.section(), /cor-form/);
  const arms = page({ bases: [baseDoc(REG, { bb: { armoury: { lv: 1 } } })] }); assert.match(text(arms.ui.section()), /Built at Fort Ardent’s Armoury\. Tier I, .* each\. Fort Ardent has no Motor Pool, so it builds no tanks\./); assert.doesNotMatch(arms.ui.section(), /landship/);
  const two = page({ bases: [baseDoc(REG, { bb: {} }), baseDoc(REG, { nm: 'Camp B' }), baseDoc(REG, { nm: 'Camp C' })] });
  assert.match(two.ui.section(), /<option value="b2" selected>Camp B<\/option><option value="b3">Camp C<\/option>/, 'the ones with a factory');
  for (const o of [{ all: null }, { des: null }]) { const p = page(o); assert.match(text(p.ui.section()), /Reading your orders…$/); }
  const men = page({ army: { room: 1000, bases: { b1: { soldiers: 990 } } } }); assert.match(text(men.ui.section()), /Fort Ardent would have 1,040 soldiers, and its Barracks blocks house 1,000\. It is only a warning: the order can still go\./);
  assert.match(men.ui.section(), /data-cor="go">/, 'only a warning');
});

test('the orders: how many are built, the next batch, the last, and Call off with what comes back', () => {
  const now = Date.now(), mk = (id, c, s, more = {}) => ({ ...J(C.ordPlan(VALS, { ws: 'tanks', tier: 1, c }, [], now, frMs)), s, id, b: 'b1', f: 'motor', ws: 'tanks', tier: 1, m: 'landship', to: '', at: s, n: 0, st: 'on', open: true, reg: REG, ...more });
  const bm = 15 * MIN / 4, a = mk('coAAAAAAAAAA', 40, now - bm - 1000), b = mk('coBBBBBBBBBB', 10, C.ordEnd(a)), P = page({ all: [b, a] }), t = text(P.ui.section());
  assert.match(t, /Fort Ardent, Motor Pool 2 of 5 orders 40 × Landship Being built 10 of 40 built · the next 10 in 3\.7 min, all built in 11\.2 min · to the reserve Call off 10 × Landship Waiting starts in 11\.2 min, all built in 15 min · to the reserve Call off/);
  assert.match(t, /It starts in 15 min, after the 2 orders ahead\./, 'the quote waits behind them');
  P.COR.ui = { off: a.id };
  assert.match(text(P.ui.section()), /The 10 built are yours\. 30 will not be built, and 180 iron, 60 oil, 45 goods come back to your stock\. Call it off Keep it/);
  P.COR.ui = { off: b.id };
  assert.match(text(P.ui.section()), /10 will not be built, and 60 iron, 20 oil, 15 goods come back to your stock\. Call it off Keep it/);
});

test('an order placed: the price set aside and saved first, under its own id; refused, given back; no answer, looked up', async () => {
  const P = page({ answer: q => ({ ok: true, order: placed(q) }) });
  await P.ui.place();
  const id = P.asks[0].id;
  assert.match(id, C.ORD_ID); assert.deepEqual(J(P.asks), [{ op: 'caOrder', id, b: 'b1', m: 'landship', c: 10, to: '' }]);
  assert.deepEqual(P.pays, [['pk', id], ['drop', id]]); assert.ok(P.COR.all.has(id)); assert.equal(P.stock.iron, 1e5 - 60); assert.match(P.toasts[0], /^10 × Landship ordered at Fort Ardent/);
  /* refused */
  const no = page({ answer: () => { throw Object.assign(new Error('That factory has as many orders as it can hold.'), { details: { code: 'ca_ord_queue' } }); } });
  await no.ui.place();
  assert.deepEqual(no.pays.map(p => p[0]), ['pk', 'rel']); assert.equal(no.stock.iron, 1e5); assert.match(no.COR.msg, /as many orders/); assert.equal(no.COR.busy, false);
  /* the save does not go through: nothing is asked, the price goes back */
  const uns = page({ saves: false, answer: () => assert.fail('not asked') });
  await uns.ui.place(); assert.deepEqual(uns.pays.map(p => p[0]), ['pk', 'rel']); assert.match(uns.COR.msg, /could not be set aside/);
  /* no answer, and it was placed: the payment is let go once the order is found */
  const lost = page({ doc: true, answer: () => { throw new Error('deadline'); } });
  await lost.ui.place(); await tick(); assert.deepEqual(lost.pays.map(p => p[0]), ['pk', 'drop']); assert.equal(lost.reads.length, 1); assert.equal(lost.stock.iron, 1e5 - 60);
  /* no answer, and it was not: it waits for the next order, which it pays when the price is the same, under the same id */
  let fails = true;
  const wait = page({ doc: false, answer: q => { if (fails) throw new Error('deadline'); return { ok: true, order: placed(q) }; } });
  await wait.ui.place(); await tick(); assert.deepEqual(wait.pays.map(p => p[0]), ['pk']);
  assert.match(text(wait.ui.section()), /60 iron, 20 oil, 15 goods are set aside for an order that did not go through\. It goes to the next one, or give it back ?\./);
  fails = false; await wait.ui.place(); assert.equal(wait.asks[1].id, wait.asks[0].id); assert.deepEqual(wait.pays.map(p => p[0]), ['pk', 'drop']); assert.equal(wait.stock.iron, 1e5 - 60, 'paid once');
  /* another price: given back first, a new id */
  fails = true; await wait.ui.place(); await tick(); fails = false; wait.COR.f.c = '20'; await wait.ui.place();
  assert.deepEqual(wait.pays.slice(2).map(p => p[0]), ['pk', 'rel', 'pk', 'drop']); assert.notEqual(wait.asks[3].id, wait.asks[2].id); assert.equal(wait.stock.iron, 1e5 - 60 - 120);
  /* or given back when the player says so */
  fails = true; await wait.ui.place(); await tick(); await wait.ui.giveBack(); assert.equal(wait.stock.iron, 1e5 - 180); assert.equal(wait.S.nation.coe, undefined);
  /* free units ask no payment */
  const free = page({ cfg: Object.fromEntries(C.ORD_RES.map(k => [C.ordUnitKey('tanks', k), [0, 0, 0]])), answer: q => ({ ok: true, order: placed(q) }) });
  assert.match(text(free.ui.section()), /Free · all 10 built/); await free.ui.place(); assert.deepEqual([free.pays.length, free.asks.length], [0, 1]);
  /* twice pressed: once */
  const dbl = page({ answer: async q => { await tick(); return { ok: true, order: placed(q) }; } }); await Promise.all([dbl.ui.place(), dbl.ui.place()]); assert.equal(dbl.asks.length, 1);
});

test('an order called off on the page: asked once, then its materials are taken in', async () => {
  const o = placed({ id: 'coAAAAAAAAAA', b: 'b1', m: 'landship', c: 30, to: '' }, { bm: 1e6 }), P = page({ all: [o], answer: q => ({ ok: true, order: { ...o, st: 'off', cut: 0, rf: { iron: 180 } } }) });
  await P.ui.callOff(o.id);
  assert.deepEqual(J(P.asks), [{ op: 'caOrderOff', id: o.id }]); assert.equal(P.takes.n, 1); assert.equal(P.COR.all.get(o.id).st, 'off'); assert.doesNotMatch(P.ui.section(), /data-id="coAAAAAAAAAA"/, 'off the list');
});

/* the stub with what the game has where it stands */
function stub(over = {}) {
  const box = {
    LZ_API: {}, S: { mode: 'world', view: 'cities', nation: null, uid: 'nA', db: null }, OBS: false, PV: false, REG: { id: REG }, document: { addEventListener() {} }, window: {}, setTimeout: () => 1, clearTimeout() {}, console,
    COMMIT_HOOKS: [], NORM_HOOKS: [], GD_MAX_V: 1e6, WH_RECORD_MAX: 1e7, stockNow: n => ({ ...n.stock }), rareNow: () => 0, num0: x => Number(x) || 0, roundStock: s => s, stockCap: () => 1000,
    caHere: () => true, cabMine: () => [{ id: 'b1' }], cabActs: () => true, cabCost: costText, lzMod: () => null, lzWait: (n, w) => `<p>Loading ${w}</p>`, cellOf: () => 5, toasts: [], clone: o => structuredClone(o), render() {}, ...over,
  };
  for (const k of ['CAB', 'CAB_LV', 'esc', 'list', 'fmtWait', 'caCfg', 'regMs', 'cabSaved', 'cmpOrderWarn']) if (!(k in box)) box[k] = () => '';
  vm.createContext(box);
  vm.runInContext(`function shell(){} function toast(t){toasts.push(t);} function citiesView(){return CV;} var CV='<section id="cbb-sec"></section><section class="section cdv-sec" id="cdv-sec">D</section><section id="cmp-sec"></section>';
    function commit(n){for(const h of COMMIT_HOOKS)h(n,S.nation,5);S.nation=n;}\n` + PART + '\n;this.X={COR,corEsc,corPay,corTake,corFollow,corCost,view:()=>citiesView()};', box);
  return box;
}
test('the saved record: a price set aside, given back in full, let go; what an order gives back, taken in once', () => {
  const c = stub(), [hook] = c.COMMIT_HOOKS, [norm] = c.NORM_HOOKS, A = 'coA1b2C3d4E5', B = 'coB1b2C3d4E5';
  const n = () => ({ name: 'Ownerland', stock: { iron: 900, oil: 50, goods: 30, food: 9 }, au: { v: 5, t: 1 } });
  const a = { ...n(), _co: { pk: { id: A, r: { iron: 800, oil: 24, gold: 2 } } } }; hook(a, null, 77);
  assert.deepEqual(J(a.coe), { id: A, r: { iron: 800, oil: 24, gold: 2 }, t: 77 }); assert.deepEqual([a.stock.iron, a.stock.oil, a.au.v, a._co], [100, 26, 3, undefined]);
  /* one at a time; never more than there is; only an order's id */
  const b = { ...structuredClone(a), _co: { pk: { id: B, r: { iron: 1 } } } }; hook(b, null, 78); assert.equal(b.coe.id, A);
  for (const pk of [{ id: A, r: { iron: 901 } }, { id: A, r: { gold: 6 } }, { id: 'cbA1b2C3d4E5', r: { iron: 1 } }, { id: A, r: {} }, { id: A, r: { iron: -5 } }]) { const x = { ...n(), _co: { pk } }; hook(x, null, 79); assert.equal(x.coe, undefined, JSON.stringify(pk)); assert.equal(x.stock.iron, 900); }
  /* given back in full: the stock filled up meanwhile, and the warehouses' limit is 1000 */
  const r = { ...structuredClone(a), stock: { ...a.stock, iron: 700 }, _co: { rel: A } }; hook(r, null, 80); assert.deepEqual([r.coe, r.stock.iron, r.stock.oil, r.au.v, r.whPeak], [undefined, 1500, 50, 5, 1500]);
  const d = { ...structuredClone(a), _co: { drop: A } }; hook(d, null, 81); assert.deepEqual([d.coe, d.stock.iron, d.whPeak], [undefined, 100, undefined]);
  const o = { ...structuredClone(a), _co: { rel: B } }; hook(o, null, 82); assert.equal(o.coe.id, A);
  /* what orders give back: once each, listed, an open one never dropped off the list */
  const g = { ...n(), _co: { back: { o: [{ id: A, r: { iron: 60, gold: 1 } }, { id: A, r: { iron: 60 } }, { id: B, r: {} }], open: [A] } } }; hook(g, null, 83);
  assert.deepEqual([g.stock.iron, g.au.v, J(g.cor)], [960, 6, [A]]);
  g._co = { back: { o: [{ id: A, r: { iron: 60 } }], open: [A] } }; hook(g, null, 84); assert.equal(g.stock.iron, 960);
  const many = Array.from({ length: 50 }, (_, i) => 'co' + String(i).padStart(10, '0')); g._co = { back: { o: many.map(id => ({ id, r: { iron: 1 } })), open: [A] } }; hook(g, null, 85);
  assert.deepEqual([g.stock.iron, g.cor.length, g.cor[0]], [1010, 41, A]);
  /* kept through a load when well formed */
  const k = {}; norm(k, { coe: a.coe, cor: [A, A, 'x', 3, B] }); assert.deepEqual([J(k.coe), J(k.cor)], [J(a.coe), [A, B]]);
  for (const coe of [{ ...a.coe, id: 'cd0123456789' }, { ...a.coe, r: {} }, { ...a.coe, t: 0 }, 'x']) { const z = { coe: 1, cor: 1 }; norm(z, { coe, cor: 'no' }); assert.deepEqual([z.coe, z.cor], [undefined, undefined]); }
});

test('the stub: what an order called off gives back reaches the stock exactly once, whatever asks', () => {
  const c = stub(), id = 'coA1b2C3d4E5'; c.S.nation = { name: 'Ownerland', stock: { iron: 0, oil: 0, goods: 0 }, au: { v: 0, t: 1 } };
  const off = { id, st: 'off', rf: { iron: 180, gold: 2 }, open: true };
  assert.equal(c.X.corTake(), null, 'not before the orders are read');
  c.X.COR.all = new Map([[id, off], ['coB1b2C3d4E5', { id: 'coB1b2C3d4E5', st: 'on' }]]);
  assert.deepEqual(J(c.X.corTake()), { iron: 180, gold: 2 }); assert.equal(c.toasts[0], 'Back in your stock: 180 iron, 2 gold bars.');
  c.X.corTake(); c.X.corTake(); assert.deepEqual([c.S.nation.stock.iron, c.S.nation.au.v, J(c.S.nation.cor)], [180, 2, [id]]);
  /* looking at another's page, or where ca1 is off: nothing moves */
  for (const o of [{ OBS: true }, { PV: true }, { caHere: () => false }]) { const x = stub(o); x.S.nation = { name: 'O', stock: { iron: 0 } }; x.X.COR.all = new Map([[id, off]]); assert.equal(x.X.corTake(), null); assert.equal(x.S.nation.cor, undefined); }
});

test('a price in words sets its thousands apart; the manpower warning counts what is on order at every base', () => {
  const c = stub();
  assert.deepEqual([{ iron: 3000, oil: 1000, goods: 750 }, { iron: 2.5, goods: 1 }, { iron: 1234567, gold: 1500 }].map(p => c.X.corCost(p)), ['3,000 iron, 1,000 oil, 750 goods', '2.5 iron, 1 goods', '1,234,567 iron, 1,500 gold bars']);
  const on = (id, b, m, c, n) => placed({ id, b, m, c, to: '' }, { n, bm: 1e6 });
  const P = page({ bases: [baseDoc(REG), baseDoc(REG)], all: [on('coAAAAAAAAAA', 'b1', 'landship', 30, 10), on('coBBBBBBBBBB', 'b2', 'landship', 5, 0), { ...on('coCCCCCCCCCC', 'b2', 'landship', 40, 0), st: 'off' }] });
  P.ui.section(); assert.deepEqual(P.warns[0], [{ landship: 10 }, { landship: 25 }]);
});

test('the docs: the rules, the ops and every refusal, the record, the ledger, the due event, the listeners, the lazy pages', () => {
  const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), doc = read('docs/ca-orders.md');
  for (const s of ['caOrder', 'caOrderOff', 'orderUp', 'ORDER_UP_DUE', 'divDeliver', 'n.coe', 'n.cor', ...Object.values(C.ORD_CFG), ...Object.keys(C.ORD_WHY)]) assert.ok(doc.includes(s), 'docs/ca-orders.md names ' + s);
  for (const [f, s] of [['ca-resolver', 'orderUp'], ['ca-ledger', '| `order` |'], ['ca-forces', '`ord`'], ['ca-manpower', 'ca-orders.md'], ['ca-divisions', 'divDeliver'], ['ca-base-buildings', 'ca-orders.md'], ['game-source', 'caordercore'], ['citadel-ares-spec', 'order.queue']]) assert.ok(read(`docs/${f}.md`).includes(s), `docs/${f}.md has ${s}`);
  for (const s of ['| ca.orders | ca |', '| ca.order-designs | ca |']) assert.ok(read('docs/initium-maxima/listeners.md').includes(s), s);
});

test('the Cities page: before the divisions, only where Citadel Ares 1 is on and the nation has a base', () => {
  const c = stub(); c.S.nation = { name: 'Ownerland', loc: 1 };
  assert.match(c.X.view(), /<section id="cbb-sec"><\/section><section class="section" data-ca="ca1" aria-label="Unit orders"><p>Loading your orders<\/p><\/section><section class="section cdv-sec"/);
  vm.runInContext('CV="<p>cities</p>"', c); assert.match(c.X.view(), /^<p>cities<\/p><section class="section" data-ca="ca1"/, 'at the end without them');
  for (const o of [{ caHere: () => false }, { cabMine: () => [] }]) { const x = stub(o); x.S.nation = { name: 'O', loc: 1 }; assert.doesNotMatch(x.X.view(), /Unit orders/); }
  /* followed only there */
  const seen = [], q = p => ({ where: (...a) => (seen.push([p, ...a]), q(p)), limit: () => q(p), as: n => (seen.push(n), q(p)), onSnapshot: () => () => seen.push('stop ' + p) }), f = stub({ REG: { id: REG } }); f.S.db = { collection: q }; f.S.nation = { name: 'O', loc: 1 };
  f.X.corFollow(); f.X.corFollow(); assert.deepEqual(J(seen), [['caForces/nA/ord', 'open', '==', true], 'ca.orders', 'ca.order-designs']);
  f.S.view = 'map'; f.X.corFollow(); assert.deepEqual(J(seen.slice(3)), ['stop caForces/nA/ord', 'stop caForces/nA/des']); assert.equal(f.X.COR.all, null);
  assert.doesNotMatch(PART, /@eager/, 'lazy by default');
});
