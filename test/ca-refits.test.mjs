// Refits at the base (#821; docs/ca-refits.md; functions/ca-refit-core.js, functions/ca-refit.js; the Cities page's
// game/parts/js/2026-12-23-ca-refits.js and game/lazy/carefits.js). These tests check:
//   - the price: 1% of a unit's tier price for each mark behind, rounded so that many small refits of a battalion cost
//     what one big one costs, and none is free;
//   - the time: 10 minutes and what each mark adds, never more than 2 hours, however far behind; on the region's clock;
//   - the bays: as many as the factory's lines, apart from the orders; one battalion a bay; when one is called off or
//     a line is built those waiting move up, and none is ever later than it was (against a simulation);
//   - the preview is the charge: what the page's own copy works out is what the server takes and keeps;
//   - the ops, on a fake Firestore: paid once however often it is sent, from the saved record; every refusal; refused while
//     ca1 is off in a real region; called off, the price back of the units still there, listed until the game has it;
//   - the resolver: done when its time is up, sealed in the ledger mark by mark; units lost in battle meanwhile are not
//     raised; a battle, a batch and a refit in one run keep one ledger and one army;
//   - what a battalion in refit cannot do: march, disband, take or give units; and that it defends at −20%, while in a bay
//     alone;
//   - Keep current: the next battalion behind when a bay is free and the stock pays, one at a time;
//   - the game: the page's copy current, the texts, the payment set aside first and given back once;
//   - the gate's registry, the config's entries, the docs.
// In a browser: test/ca-refits-e2e.mjs (npm run test:ca-refits), in the Forbidden Reach.
//   node --test test/ca-refits.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-refit-core.js';
import * as Rf from '../functions/ca-refit.js';
import * as O from '../functions/ca-order.js';
import { ordCost, ordLines, ordPrice, ordUnit, ORD_FAC } from '../functions/ca-order-core.js';
import * as R from '../functions/ca-resolver.js';
import * as D from '../functions/ca-div-core.js';
import * as Dv from '../functions/ca-divisions.js';
import * as De from '../functions/ca-designs.js';
import * as F from '../functions/ca-forces.js';
import * as L from '../functions/ca-ledger.js';
import * as Mo from '../functions/ca-models.js';
import * as St from '../functions/ca-strength.js';
import { battle, cfgFrom } from '../functions/ca-battle.js';
import { marchDepart, MARCH_START_WHY } from '../functions/ca-march.js';
import { regionMs } from '../functions/forbidden.js';
import { caPartsOf, caPartOf, caFieldPart, CA_OPS, CA_FIELDS } from '../functions/ca-gate.js';
import { valueError } from '../functions/ca-config-core.js';
import CFG from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-refit-lazy.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const J = x => JSON.parse(JSON.stringify(x)); /* the page's objects are of its own realm */
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', REAL = 'meridian';
const MIN = 60000, T0 = 1_700_000_000_000;
/* the config as it ships, with a value for the one number that has no default */
const VALS = { ...Object.fromEntries(Object.entries(CFG.entries).map(([k, e]) => [k, e.def])), 'refit.perMark': 5 };
const conf = (more = {}) => ({ v: 7, vals: { ...VALS, ...more } });
const realMs = ms => regionMs(REAL, ms), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const TANK = ordUnit(VALS, 'tanks', 1), RIFLE = ordUnit(VALS, 'arms', 1);

/* ── the rules ── */
test('the price: 1% of a unit’s tier price for each mark it is behind, a battalion’s rounded together', () => {
  assert.deepEqual(TANK, { iron: 6, oil: 2, goods: 1.5 });
  /* 40 tanks a mark behind: 40 × 6 × 0.01 = 2.4 iron, 0.8 oil, 0.6 goods */
  assert.deepEqual(C.rfPrice(VALS, { 1: 40 }, 2, TANK), { iron: 3, oil: 1, goods: 1 });
  /* ten marks: ten times that, 24 iron and not a rounding a mark (30) */
  assert.deepEqual(C.rfPrice(VALS, { 1: 40 }, 11, TANK), { iron: 24, oil: 8, goods: 6 });
  /* two marks in one battalion: 60 marks above Mk 1 before, 120 after: iron 7.2 up to 8 less 3.6 up to 4, oil 3 less 2,
     goods 2 less 1 */
  assert.deepEqual(C.rfPrice(VALS, { 1: 10, 3: 30 }, 4, TANK), { iron: 4, oil: 1, goods: 1 });
  /* the units that are new already count on both sides, and none behind is no refit */
  assert.deepEqual(C.rfPrice(VALS, { 1: 10, 4: 30 }, 4, TANK), { iron: 2, oil: 1 }); assert.deepEqual(C.rfPrice(VALS, { 4: 30, 9: 2 }, 4, TANK), {});
  /* gold bars from tier III; every tier and mark, against the formula */
  for (const ws of ['tanks', 'arms']) for (const tier of [1, 2, 3, 5]) for (const to of [2, 6, 31]) for (const c of [1, 7, 18, 60]) {
    const u = ordUnit(VALS, ws, tier), p = C.rfPrice(VALS, { 1: c }, to, u);
    for (const r of Object.keys(u)) { const x = c * u[r] * 0.01 * (to - 1); assert.ok(p[r] >= x - 1e-6 && p[r] < x + 1 && Number.isInteger(p[r]), `${ws} ${tier} ${to} ${r}`); }
    assert.equal('gold' in p, tier >= 3);
  }
  /* the portal's two numbers: refits that cost the unit's whole price besides; free ones; none without a value */
  assert.deepEqual(C.rfPrice({ ...VALS, 'refit.share': 1 }, { 1: 40 }, 11, TANK), { iron: 264, oil: 88, goods: 66 });
  assert.deepEqual(C.rfPrice({ ...VALS, 'refit.step': 0 }, { 1: 40 }, 11, TANK), {});
  for (const k of ['refit.share', 'refit.step']) assert.equal(C.rfPrice({ ...VALS, [k]: null }, { 1: 1 }, 2, TANK), null, k);
  assert.equal(C.rfPrice(VALS, { 1: 1 }, 2, null), null);
});

/* a battalion refitted at every one of these marks in turn: what it pays in all. Each refit leaves all its units at its mark */
const inSteps = (u, marks, unit) => { const paid = []; let at = { ...u }; for (const to of marks) { paid.push(C.rfPrice(VALS, at, to, unit)); const next = {}; for (const [mk, c] of Object.entries(at)) { const k = Math.max(Number(mk), to); next[k] = (next[k] || 0) + c; } at = next; } return paid; };
const upTo = n => Array.from({ length: n - 1 }, (_, i) => i + 2);
const TIERS = Object.fromEntries(['tanks', 'arms'].map(ws => [ws, [...new Set(Object.values(Mo.MODELS).filter(m => m.workshop === ws).map(m => m.tier))].sort((a, b) => a - b)]));

test('many small refits cost what one big one costs: a mark at a time from Mk 1 to Mk 31, a full battalion of the lowest and the highest tier', () => {
  assert.deepEqual([TIERS.tanks[0], TIERS.arms[0]], [1, 1]); assert.ok(TIERS.tanks.at(-1) >= 3 && TIERS.arms.at(-1) >= 3);
  for (const [ws, c] of [['tanks', 40], ['arms', 60]]) for (const tier of [TIERS[ws][0], TIERS[ws].at(-1)]) {
    const u = ordUnit(VALS, ws, tier), one = C.rfPrice(VALS, { 1: c }, 31, u), many = inSteps({ 1: c }, upTo(31), u);
    assert.equal(many.length, 30); assert.deepEqual(C.rfSum(many), one, `${ws} ${tier}`);
    assert.deepEqual(one, Object.fromEntries(Object.entries(u).map(([r, x]) => [r, Math.ceil(c * x * 0.3 - 1e-6)])), 'and that is 30% of its units’ price, rounded up once');
  }
  /* gold bars: 9 for 40 tanks of the highest tier and 7 for 60 squads, however often */
  assert.deepEqual([['tanks', 40], ['arms', 60]].map(([ws, c]) => C.rfSum(inSteps({ 1: c }, upTo(31), ordUnit(VALS, ws, TIERS[ws].at(-1)))).gold), [9, 7]);
});

test('the same for any battalion, by chance: units of several marks, any steps, wherever the least of the main material does not come in', () => {
  const R0 = rnd(31); let small = 0, exact = 0;
  for (let i = 0; i < 1500; i++) {
    const ws = ['tanks', 'arms'][i % 2], unit = ordUnit(VALS, ws, TIERS[ws][Math.floor(R0() * TIERS[ws].length)]), u = {}, n = 1 + Math.floor(R0() * 3);
    for (let k = 0; k < n; k++) { const mk = 1 + Math.floor(R0() * 20); u[mk] = (u[mk] || 0) + 1 + Math.floor(R0() * 20); }
    const low = Math.min(...Object.keys(u).map(Number)), marks = upTo(31).filter(m => m > low && (m === 31 || R0() < 0.5)), one = C.rfPrice(VALS, u, 31, unit), many = inSteps(u, marks, unit), all = C.rfSum(many);
    /* no refit is free: it takes iron, which a unit of either office takes most of */
    for (const p of [one, ...many]) assert.ok(p.iron >= 1 && Object.values(p).every(x => Number.isInteger(x) && x > 0));
    for (const r of Object.keys(unit)) if (r !== 'iron') assert.equal(all[r] || 0, one[r] || 0, `${r} of ${JSON.stringify([ws, u, marks])}`);
    /* iron: the least of 1 may add up to 1 a refit, only when a refit's own iron comes to less than 1 */
    const extra = all.iron - one.iron; assert.ok(extra >= 0 && extra <= many.filter(p => p.iron === 1).length, JSON.stringify([ws, u, marks]));
    if (extra) { small++; assert.ok(unit.iron * 0.01 * Math.min(...Object.values(u)) < 1, JSON.stringify([ws, u])); } else exact++;
  }
  assert.ok(small > 20 && exact > 1000, `${small} ${exact}`);
});

test('no refit is free: one unit by one mark, from any mark, of every tier; and of a full battalion the least never comes in', () => {
  for (const ws of ['tanks', 'arms']) for (const tier of [1, 2, 3, 4, 5, 6, 7, 8]) for (let mk = 1; mk <= 30; mk++) for (const c of [1, 2, 7]) {
    const p = C.rfPrice(VALS, { [mk]: c }, mk + 1, ordUnit(VALS, ws, tier)); assert.ok(p.iron >= 1, `${c} ${ws} ${tier} from Mk ${mk}`);
  }
  /* a full battalion's refit by one mark takes at least 1 iron by itself: 40 × 6 and 60 × 2.5, 1% of it */
  assert.ok(TANK.iron * 40 * 0.01 >= 1 && RIFLE.iron * 60 * 0.01 >= 1);
  /* ten squads of the lowest tier: 8 iron at once, 30 a mark at a time. That is the one place where steps cost more */
  assert.deepEqual([C.rfPrice(VALS, { 1: 10 }, 31, RIFLE), C.rfSum(inSteps({ 1: 10 }, upTo(31), RIFLE))], [{ iron: 8, goods: 3 }, { iron: 30, goods: 3 }]);
});

test('the time: ten minutes and a little for each mark its oldest unit is behind, never more than two hours', () => {
  const at = b => C.rfMinutes(VALS, b);
  assert.deepEqual([1, 2, 5, 21].map(at), [15, 20, 35, 115]);
  assert.deepEqual([22, 23, 30, 500].map(at), [120, 120, 120, 120], 'the 2 h limit, however far behind');
  for (const per of [0, 1, 3, 7, 120]) for (let b = 1; b <= 30; b++) { const m = C.rfMinutes({ ...VALS, 'refit.perMark': per }, b); assert.ok(m >= 10 && m <= 120 && m === Math.min(120, 10 + per * b)); }
  for (const none of [null, undefined]) assert.equal(C.rfMinutes({ ...VALS, 'refit.perMark': none }, 9), 10, 'nothing for the marks while that number is not set');
  for (const k of ['refit.minutes', 'refit.most']) assert.equal(C.rfMinutes({ ...VALS, [k]: null }, 1), null, k);
  assert.equal(C.rfMinutes({ ...VALS, 'refit.most': 5 }, 1), 5, 'the limit holds the ten minutes too');
  /* the oldest unit counts, and only the units behind */
  assert.equal(C.rfBehind({ u: { 2: 5, 6: 30 } }, 7), 5); assert.equal(C.rfBehind({ u: { 7: 5, 9: 1 } }, 7), 0);
  assert.deepEqual(C.rfOld({ u: { 2: 5, 6: 30, 7: 5, 9: 1 } }, 7), { 2: 5, 6: 30 });
});

test('the bays: one battalion each, those waiting take the first that is free, and none is ever later', () => {
  const r = (id, n, s, ms, at = 0) => ({ id, n, s, ms, at });
  const deal = (l, bays, now) => C.rfDeal(l, bays, now);
  assert.deepEqual(deal([], 2, 100), { free: [100, 100], moved: [] });
  /* a on bay 0 until 50, b on bay 1 until 80; c waits for bay 0 */
  const a = r('a', 0, 0, 50), b = r('b', 1, 0, 80), c = r('c', 0, 50, 30), d = r('d', 0, 80, 10);
  assert.deepEqual(deal([a, b, c, d], 2, 10), { free: [90, 80], moved: [] });
  /* b called off: c moves to its bay at once, d after a */
  assert.deepEqual(deal([a, c, d], 2, 10), { free: [50, 50], moved: [[c, 1, 10], [d, 1, 40]] });
  /* one more bay */
  assert.deepEqual(deal([a, b, c, d], 3, 10).moved, [[c, 2, 10], [d, 2, 40]]);
  /* fewer lines than bays in use: the ones in a bay stay */
  assert.deepEqual(deal([a, b], 1, 10).free, [50, 80]);
  /* against chance: placed, called off and lines built at any moment, no battalion is ever later than it was, no two share
     a bay at one time, and none waits while a bay is empty */
  for (let seed = 1; seed <= 60; seed++) {
    const R0 = rnd(seed); let now = 0, bays = 1, list = [], k = 0;
    const redo = () => { for (const [x, n, s] of deal(list, bays, now).moved) { assert.ok(s <= x.s, `seed ${seed}: ${x.id} later`); list[list.findIndex(y => y.id === x.id)] = { ...x, n, s }; } list.sort((x, y) => x.s - y.s || x.at - y.at || (x.id < y.id ? -1 : 1)); };
    for (let i = 0; i < 40; i++) {
      now += Math.floor(R0() * 30); list = list.filter(x => C.rfEnd(x) > now); redo();
      const p = R0();
      if (p < 0.55) { const { free } = deal(list, bays, now), n = C.rfFirst(free); list.push(r('r' + String(k++).padStart(3, '0'), n, free[n], 5 + Math.floor(R0() * 60), now)); }
      else if (p < 0.85 && list.length) { list.splice(Math.floor(R0() * list.length), 1); redo(); }
      else if (bays < 3) { bays++; redo(); }
      for (const x of list) for (const y of list) if (x !== y && x.n === y.n) assert.ok(C.rfEnd(x) <= y.s || C.rfEnd(y) <= x.s, `seed ${seed}: two in bay ${x.n}`);
      if (list.some(x => x.s > now)) assert.equal(new Set(list.filter(x => x.s <= now).map(x => x.n)).size, bays, `seed ${seed}: a bay empty while one waits`);
    }
  }
});

/* ── a nation as the server holds it ── */
const LAND = 'landship', RIF = 'boltRifle';
/* a design `k` upgrades up: mark k + 1 */
const design = (m, k) => { let r = De.blueprintOf(m); for (let i = 0; i < k; i++) r = De.designNext(r, i % 5, { sb: 0.01 * (i + 1) }); return r; };
const nationDoc = (reg, more = {}) => ({ reg, j: JSON.stringify({ name: 'Ownerland', ...more }) });
const LV = (n, more = {}) => ({ bb: { motor: { lv: n }, armoury: { lv: n } }, ...more });
const baseDoc = (reg, more = {}) => ({ reg, c: 5, at: 1, lv: 1, nm: 'Fort Ardent', ...LV(1), ...more });
const bat = (m, u, more = {}) => ({ m, x: 0, pk: sum(u), u, wc: 0, ...more });
/* three battalions: two of Landships (Mk 1; Mk 1 and Mk 3), one of rifles (Mk 1); the reserve holds 5 Landships of Mk 1.
   The Landship is at Mk 6 now, the rifle at Mk 2 */
const S0 = [bat(LAND, { 1: 40 }), bat(LAND, { 1: 10, 3: 30 }), bat(RIF, { 1: 60 })];
function world({ reg = REG, base = {}, more = {}, slots = S0, rs = { b1: [bat(LAND, { 1: 5 })] }, div = {}, army = {}, saved = {} } = {}) {
  const units = {};
  for (const sl of [...slots, ...Object.values(rs).flat()]) for (const [mk, c] of Object.entries(sl.u)) units[sl.m + ' ' + mk] = (units[sl.m + ' ' + mk] || 0) + c;
  const head = L.ledgerNext(L.ledgerEmpty(), Object.entries(units).map(([k, c]) => ({ k: 'build', m: k.split(' ')[0], mk: Number(k.split(' ')[1]), c })), { now: 1, o: 'test' }).head;
  return fakeDb({
    'nations/nA': nationDoc(reg, saved), 'caForces/nA/bas/b1': baseDoc(reg, base), 'caLedger/nA': head,
    'caForces/nA': { v: 1, t: 1, reg, rv: 3, bm: { b1: 70 }, div: { D1: { b: 'b1', n: 1, at: 1, rd: { gr: 1, p: 3, t: 1 }, s: J(slots), ...div } }, rs: J(rs), ...army },
    'caForces/nA/des/landship': { ...design(LAND, 5), reg }, 'caForces/nA/des/boltRifle': { ...design(RIF, 1), reg }, ...more,
  });
}
const save = (db, more) => { const d = db.store.get('nations/nA'); db.store.set('nations/nA', { ...d, j: JSON.stringify({ ...JSON.parse(d.j), ...more }) }); };
let made = 0;
const newId = () => 'cf' + String(++made).padStart(10, '0');
const army = db => db.store.get('caForces/nA'), head = db => db.store.get('caLedger/nA');
const slot = (db, i, d = 'D1') => army(db).div[d].s[i];
const count = (db, m, mk) => L.ledgerCount(L.ledgerHead(head(db)), m, mk);
const dues = db => [...db.store.entries()].filter(([p]) => p.startsWith('caDue/')).map(([p, d]) => ({ id: p.slice(6), ...d })).sort((a, b) => a.at - b.at || (a.x < b.x ? -1 : 1));
const entries = db => [...db.store.entries()].filter(([k]) => k.startsWith('caLedger/nA/p/')).flatMap(([, d]) => J(d.e)).sort((a, b) => a.n - b.n);
const refused = (p, c) => assert.rejects(p, e => code(e) === c || assert.fail(`${c} expected, ${code(e)}: ${e && e.message}`));
const tools = { dueAdd: R.dueAdd, dueDrop: R.dueDrop };
/* the plan as the game works it out, from the same documents */
function planned(db, at, { now = T0, cfg = conf(), reg = REG, K = C } = {}) {
  const b1 = { ...db.store.get('caForces/nA/bas/b1'), id: 'b1' }, lim = Dv.divLimits(cfg.vals, [b1]);
  const lay = D.divFit(D.layoutOf(L.ledgerCounts(L.ledgerHead(head(db))), army(db), [b1]), lim);
  return K.rfPlan({ vals: cfg.vals, L: lay, bases: { b1 }, lines: (b, f) => ordLines(cfg.vals, b, f), ms: ms => regionMs(reg, ms),
    of: m => { const X = Mo.modelOf(m), g = db.store.get('caForces/nA/des/' + m); return X && ORD_FAC[X.workshop] ? { ws: X.workshop, to: g ? g.mark : 1, u: ordUnit(cfg.vals, X.workshop, X.tier) } : null; } }, at, now);
}
async function place(db, at, { id = newId(), now = T0, reg = REG, parts = OFF, cfg = conf(), pay, rv } = {}) {
  const p = pay === undefined ? planned(db, at, { now, cfg, reg }).p : pay;
  if (p) save(db, { cfe: { id, r: p, t: now } });
  return db.runTransaction(tx => Rf.refitPlace(tx, db, { uid: 'nA', reg, parts, cfg, q: { id, rv: rv ?? army(db).rv, at }, now, ...tools }));
}
const callOff = (db, at, now, { reg = REG, parts = OFF, cfg = conf(), rv } = {}) => db.runTransaction(tx => Rf.refitCall(tx, db, { uid: 'nA', reg, parts, cfg, q: { rv: rv ?? army(db).rv, at }, now, ...tools }));
const keep = (db, d, on, now = T0) => db.runTransaction(tx => Rf.refitKeep(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(), q: { rv: army(db).rv, d, on }, now }));
const run = (db, now, more = {}) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: conf(), ...more });
const Q = 4; /* the Forbidden Reach's clock */

test('refit all: the price and the time of every battalion behind, as the page shows them; paid, in bays, sealed when done', async () => {
  const db = world(), P = planned(db, { d: 'D1' });
  /* Landships to Mk 6: the first 5 behind (35 min), the second too (its oldest); rifles to Mk 2 (15 min). One Motor Pool
     line: the second battalion waits; the Armoury's own bay takes the rifles at once */
  assert.deepEqual(P.list.map(x => [x.at.i, x.f, x.to, x.u, x.c, x.behind, x.n, (x.s - T0) / MIN, x.ms / MIN]), [
    [0, 'motor', 6, { 1: 40 }, 40, 5, 0, 0, 35 / Q], [1, 'motor', 6, { 1: 10, 3: 30 }, 40, 5, 0, 35 / Q, 35 / Q], [2, 'armoury', 2, { 1: 60 }, 60, 1, 0, 0, 15 / Q]]);
  const p0 = { iron: 12, oil: 4, goods: 3 }, p1 = { iron: 12 - 4, oil: 4 - 2, goods: 3 - 1 }, p2 = Object.fromEntries(Object.entries(RIFLE).map(([k, v]) => [k, Math.ceil(v * 60 * 0.01 - 1e-6)]));
  assert.deepEqual(P.list.map(x => x.p), [p0, p1, p2]);
  assert.deepEqual([P.p, P.end, P.left, P.why], [C.rfSum([p0, p1, p2]), T0 + 70 / Q * MIN, [], '']);
  const id = newId(), a = await place(db, { d: 'D1' }, { id });
  assert.deepEqual([a.ok, a.rv, a.n, a.p, a.end, a.dup], [true, 4, 3, P.p, P.end, undefined], 'charged and timed as shown');
  const evs = dues(db);
  assert.deepEqual(evs.map(e => [e.k, e.u, e.x, (e.at - T0) / MIN]), [['refitUp', 'nA', id + '_2', 15 / Q], ['refitUp', 'nA', id + '_0', 35 / Q], ['refitUp', 'nA', id + '_1', 70 / Q]]);
  const r0 = slot(db, 0).rf;
  assert.deepEqual(r0, { id: id + '_0', to: 6, u: { 1: 40 }, n: 0, s: T0, ms: 35 / Q * MIN, p: p0, at: T0, cv: 7, due: evs[1].id });
  assert.deepEqual([army(db).rfp, army(db).rfo, army(db).bm, army(db).div.D1.rd], [[id], undefined, { b1: 70 }, { gr: 1, p: 3, t: 1 }], 'the payment is remembered, the rest of the record kept');
  assert.equal(entries(db).length, 0, 'nothing changes in the ledger until a refit is done');
  assert.deepEqual([count(db, LAND, 1), count(db, LAND, 6)], [55, 0]);
  /* not before its time */
  assert.equal((await run(db, T0 + 15 / Q * MIN - 1)).n, 0);
  const r1 = await run(db, T0 + 15 / Q * MIN);
  assert.deepEqual(r1.ev.map(e => [e.ok, e.r]), [[true, { m: RIF, mk: 2, c: 60 }]]);
  assert.deepEqual(r1.pw, ['nA'], 'its Military Power title is worked out again');
  assert.deepEqual(entries(db).map(e => [e.k, e.m, e.mk, e.to, e.c, e.r, e.o]), [['refit', RIF, 1, 2, 60, id + '_2', 'refitUp']]);
  assert.deepEqual([slot(db, 2), count(db, RIF, 1), count(db, RIF, 2)], [bat(RIF, { 2: 60 }), 0, 60]);
  assert.ok(slot(db, 0).rf && slot(db, 1).rf);
  /* the rest in one late run: each mark of a battalion its own entry, and the ledger's seals hold */
  const r2 = await run(db, T0 + 99 * MIN);
  assert.deepEqual(r2.ev.map(e => e.r), [{ m: LAND, mk: 6, c: 40 }, { m: LAND, mk: 6, c: 40 }]);
  assert.deepEqual(entries(db).slice(1).map(e => [e.mk, e.to, e.c, e.r.slice(-2)]), [[1, 6, 40, '_0'], [1, 6, 10, '_1'], [3, 6, 30, '_1']]);
  assert.deepEqual(army(db).div.D1.s, [bat(LAND, { 6: 40 }), bat(LAND, { 6: 40 }), bat(RIF, { 2: 60 })]);
  assert.deepEqual([count(db, LAND, 1), count(db, LAND, 3), count(db, LAND, 6)], [5, 0, 80], 'the reserve’s five stay as they were');
  assert.deepEqual([dues(db).length, army(db).rv, J(army(db).rs)], [0, 7, { b1: [bat(LAND, { 1: 5 })] }]);
});

test('one battalion, one of the reserve, and Refit all when some are in refit or have no factory', async () => {
  const db = world();
  await place(db, { d: 'D1', i: 1 }); assert.deepEqual(army(db).div.D1.s.map(s => !!s.rf), [false, true, false]);
  await place(db, { b: 'b1', i: 0 }); assert.equal(army(db).rs.b1[0].rf.s, slot(db, 1).rf.s + slot(db, 1).rf.ms, 'one bay for tanks: after the division’s');
  const P = planned(db, { d: 'D1' }); assert.deepEqual([P.list.map(x => x.at.i), P.left], [[0, 2], [{ at: { d: 'D1', i: 1 }, m: LAND, why: 'ca_rf_busy' }]]);
  /* no Armoury: the tanks go, and the rifles are said to stay */
  const no = world({ base: { bb: { motor: { lv: 1 } } } }), N = planned(no, { d: 'D1' });
  assert.deepEqual([N.list.map(x => x.at.i), N.left.map(x => [x.at.i, x.why])], [[0, 1], [[2, 'ca_rf_armoury']]]);
  assert.equal((await place(no, { d: 'D1' })).n, 2); await refused(place(no, { d: 'D1', i: 2 }), 'ca_rf_armoury');
});

test('sent again: answered and never paid twice, even once it is done and the record has moved on', async () => {
  const db = world(), id = newId(), a = await place(db, { d: 'D1' }, { id }), before = J([...db.store.entries()]);
  const again = await place(db, { d: 'D1' }, { id, rv: 3, pay: null });
  assert.deepEqual([again.ok, again.dup, again.rv, again.n], [true, true, a.rv, 0]); assert.deepEqual(J([...db.store.entries()]), before, 'nothing written');
  await run(db, T0 + 99 * MIN);
  assert.equal((await place(db, { d: 'D1' }, { id, rv: 3, pay: null })).dup, true);
  /* the record remembers the last forty */
  const full = world({ army: { rfp: Array.from({ length: 40 }, (_, i) => 'cf' + String(i).padStart(10, 'x')) } }); await place(full, { d: 'D1', i: 0 });
  assert.equal(army(full).rfp.length, C.RF_PAID);
});

test('refused: unpaid, short, another’s payment, an old page, no such place, nothing to do, away, no factory', async () => {
  const at = { d: 'D1' }, db = world();
  await refused(place(db, at, { pay: null }), 'ca_rf_unpaid');
  const { p } = planned(db, at); await refused(place(db, at, { pay: { ...p, iron: p.iron - 1 } }), 'ca_rf_unpaid');
  save(db, { cfe: { id: newId(), r: p, t: T0 } }); await refused(place(db, at, { pay: null }), 'ca_rf_unpaid');
  await refused(place(db, at, { rv: 2 }), 'ca_rf_stale'); await refused(callOff(db, at, T0, { rv: 2 }), 'ca_rf_stale');
  for (const [where, c] of [[{ d: 'D9' }, 'ca_rf_div'], [{ d: 'D1', i: 3 }, 'ca_rf_slot'], [{ b: 'b1', i: 4 }, 'ca_rf_slot'], [{ b: 'b9', i: 0 }, 'ca_rf_slot']]) await refused(place(db, where, { pay: null }), c);
  await refused(callOff(db, at, T0), 'ca_rf_none');
  assert.equal(army(db).rv, 3, 'nothing written'); assert.equal(dues(db).length, 0);
  await refused(place(world({ slots: [bat(LAND, { 6: 40 })] }), at, { pay: null }), 'ca_rf_new');
  await refused(place(world({ div: { mr: 'm1' } }), at, { pay: null }), 'ca_rf_away');
  await refused(place(world({ div: { b: 'gone' }, base: {} }), at, { pay: null }), 'ca_rf_base');
  await refused(place(world({ base: { bb: {} } }), at, { pay: null }), 'ca_rf_motor');
  await refused(place(world({ slots: [bat('fieldGun', { 1: 5 })] }), at, { pay: null }), Mo.modelOf('fieldGun') ? 'ca_rf_model' : 'ca_rf_slot');
  await place(db, at); await refused(place(db, at, { pay: null }), 'ca_rf_busy');
  await refused(place(world(), at, { cfg: conf({ 'refit.minutes': null }), pay: null }), 'ca_rf_unset');
  const none = fakeDb({}); await refused(none.runTransaction(tx => Rf.refitPlace(tx, none, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(), q: { id: newId(), rv: 0, at }, now: T0, ...tools })), 'ca_rf_nation');
  assert.deepEqual(Object.keys(C.RF_WHY).filter(k => !/^ca_rf_/.test(k)), []);
});

test('the requests: only what a refit is', () => {
  const id = 'cfA1b2C3d4E5';
  assert.deepEqual(C.rfInput({ op: 'caRefit', id, rv: 3, at: { d: 'D1' }, x: 1 }), { id, rv: 3, at: { d: 'D1' } });
  assert.deepEqual(C.rfInput({ id, rv: 0, at: { d: 'D1', i: 2, u: 9 } }).at, { d: 'D1', i: 2 }); assert.deepEqual(C.rfInput({ id, rv: 0, at: { b: 'b1', i: 0 } }).at, { b: 'b1', i: 0 });
  for (const q of [null, {}, { id: 'coA1b2C3d4E5', rv: 0, at: { d: 'D' } }, { id, rv: -1, at: { d: 'D' } }, { id, rv: 0 }, { id, rv: 0, at: { b: 'b1' } }, { id, rv: 0, at: { d: 'D', b: 'b' } }, { id, rv: 0, at: { d: 'D/1' } }, { id, rv: 0, at: { d: '__proto__' } }, { id, rv: 0, at: { d: 'D', i: -1 } }, { id, rv: 0, at: { b: 'b', i: 40 } }]) assert.equal(C.rfInput(q), null, JSON.stringify(q));
  assert.deepEqual(C.rfOffInput({ rv: 1, at: { d: 'D' } }), { rv: 1, at: { d: 'D' } }); assert.equal(C.rfOffInput({ at: { d: 'D' } }), null);
  assert.deepEqual(C.rfKeepInput({ rv: 1, d: 'D', on: false }), { rv: 1, d: 'D', on: false }); for (const on of [1, 'yes', undefined]) assert.equal(C.rfKeepInput({ rv: 1, d: 'D', on }), null);
});

test('called off: the whole price back once the record has it, those waiting move up, Keep current goes off', async () => {
  const db = world({ div: { kc: true } }), id = newId(); await place(db, { d: 'D1' }, { id });
  const [p0, p1, p2] = [0, 1, 2].map(i => slot(db, i).rf.p), now = T0 + 4 * MIN; /* the rifles are done; nothing has come in yet */
  await run(db, now);
  const a = await callOff(db, { d: 'D1', i: 0 }, now);
  assert.deepEqual([a.n, a.p, a.rfo], [1, p0, [{ id: id + '_0', r: p0, t: now }]]); assert.deepEqual(army(db).rfo, a.rfo);
  assert.deepEqual([slot(db, 0), army(db).div.D1.kc], [bat(LAND, { 1: 40 }), undefined], 'its units keep their mark; Keep current is off');
  assert.deepEqual([slot(db, 1).rf.s, dues(db).map(e => [e.x, e.at])], [now, [[id + '_1', now + 35 / Q * MIN]]], 'the one behind starts now, and its event with it');
  /* the second too: both wait for the stock */
  const b = await callOff(db, { d: 'D1' }, now + 5); assert.deepEqual([b.n, b.p, b.rfo.map(x => x.id)], [1, p1, [id + '_0', id + '_1']]); assert.equal(dues(db).length, 0);
  await refused(callOff(db, { d: 'D1' }, now + 6), 'ca_rf_none');
  /* the saved record says the first is back: gone from the list with the next op */
  save(db, { cfb: [id + '_0'] }); await keep(db, 'D1', true); assert.deepEqual(army(db).rfo.map(x => x.id), [id + '_1']);
  save(db, { cfb: [id + '_0', id + '_1'] }); await keep(db, 'D1', false); assert.equal(army(db).rfo, undefined); assert.ok(p2.iron);
  /* one done but not brought in yet is not called off, and comes in */
  const late = world(); await place(late, { d: 'D1', i: 0 }); await refused(callOff(late, { d: 'D1' }, T0 + 35 / Q * MIN), 'ca_rf_none');
  await run(late, T0 + 35 / Q * MIN); assert.equal(count(late, LAND, 6), 40);
  /* nothing in the ledger for any of it but the rifles */
  assert.deepEqual(entries(db).map(e => [e.k, e.m]), [['refit', RIF]]);
  /* a stock that never takes them in: no more than so many wait */
  const lots = world({ army: { rfo: Array.from({ length: C.RF_BACK }, (_, i) => ({ id: `cf${String(i).padStart(10, 'y')}_0`, r: { iron: 1 }, t: 1 })) } }); await place(lots, { d: 'D1', i: 0 }); await refused(callOff(lots, { d: 'D1' }, T0 + 1), 'ca_rf_back');
});

test('a factory gets another line: the battalion waiting there starts now, at the other bay', async () => {
  const db = world({ base: { ...LV(2), bu: { k: 'motor', lv: 3, at: T0, end: T0 + 2 * MIN } } }); await place(db, { d: 'D1' });
  assert.equal(slot(db, 1).rf.s, T0 + 35 / Q * MIN);
  db.store.set('caDue/zz', { reg: REG, k: 'bldUp', at: T0 + 2 * MIN, dep: T0, t: T0, u: 'nA', x: 'b1', d: { k: 'motor', lv: 3 } });
  const r = await run(db, T0 + 2 * MIN);
  assert.deepEqual(r.ev.map(e => [e.ok, e.why, e.r]), [[true, undefined, { k: 'motor', lv: 3, refits: 1 }]]);
  assert.deepEqual([slot(db, 1).rf.n, slot(db, 1).rf.s, slot(db, 0).rf.n, slot(db, 0).rf.s], [1, T0 + 2 * MIN, 0, T0]);
  assert.deepEqual(dues(db).filter(e => e.x.endsWith('_1')).map(e => [e.at, e.id]), [[T0 + 37 / Q * MIN + 1.5 * MIN, slot(db, 1).rf.due]], 'one event, at its new end');
});

test('orders and refits hold each other up in nothing: the lines build, the bays refit', async () => {
  const db = world(), alone = world(), id = 'coA1b2C3d4E5', cost = ordPrice(VALS, { ws: 'tanks', tier: 1, c: 10 }).p;
  const order = (x, rv) => { save(x, { coe: { id, r: cost, t: T0 } }); return x.runTransaction(tx => O.orderPlace(tx, x, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(), q: { id, b: 'b1', m: LAND, c: 10, to: '' }, now: T0, ...tools })); };
  await place(db, { d: 'D1' });
  const a = await order(db), b = await order(alone); assert.deepEqual([a.order.s, a.order.l, a.order.bm], [b.order.s, b.order.l, b.order.bm]);
  const other = world(); await order(other); await place(other, { d: 'D1' }); assert.deepEqual(slot(other, 0).rf.s, slot(db, 0).rf.s);
  /* a batch built joins a battalion in refit when it has room, at the new mark, and is left alone by the refit’s end */
  const join = world({ slots: [bat(LAND, { 1: 30 })], rs: {} }); await place(join, { d: 'D1' }); save(join, { coe: { id, r: cost, t: T0 } });
  await join.runTransaction(tx => O.orderPlace(tx, join, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(), q: { id, b: 'b1', m: LAND, c: 10, to: 'D1' }, now: T0, ...tools }));
  await run(join, T0 + 4 * MIN); assert.deepEqual([slot(join, 0).u, slot(join, 0).rf.u], [{ 1: 30, 6: 10 }, { 1: 30 }]);
  await run(join, T0 + 9 * MIN); assert.deepEqual(slot(join, 0), bat(LAND, { 6: 40 })); assert.equal(entries(join).slice(-1)[0].c, 30);
  /* the same run brings both */
  const both = world({ slots: [bat(LAND, { 1: 30 })], rs: {} }); await place(both, { d: 'D1' }); await order(both);
  const r = await run(both, T0 + 99 * MIN); assert.deepEqual(r.ev.map(e => [e.k, e.ok]), [['orderUp', true], ['refitUp', true]]);
  assert.deepEqual([slot(both, 0).u, army(both).rs.b1[0].u, count(both, LAND, 6), count(both, LAND, 1)], [{ 6: 30 }, { 6: 10 }, 40, 0]);
});

test('units lost in battle meanwhile are not raised, and a battalion lost altogether leaves nothing behind', async () => {
  const db = world(); await place(db, { d: 'D1' });
  /* 15 of the first battalion’s 40 lost, and all of the rifles, as a battle seals them */
  await db.runTransaction(async tx => { const Fx = (await St.forcesLoad(tx, db, ['nA'])).get('nA');
    St.lossesSeal(tx, Fx, { reg: REG, parts: OFF, o: 'resolver', r: 'b', lost: [{ div: 'D1', i: 0, m: LAND, mk: 1, c: 15 }, { div: 'D1', i: 2, m: RIF, mk: 1, c: 60 }], now: T0 + 1 }); });
  assert.ok(slot(db, 0).rf, 'still in refit');
  const r = await run(db, T0 + 99 * MIN);
  assert.deepEqual(r.ev.map(e => [e.ok, e.why, e.r && e.r.c]), [[false, 'ca_rf_due', undefined], [true, undefined, 25], [true, undefined, 40]]);
  assert.deepEqual(army(db).div.D1.s.map(s => [s.m, s.u, s.pk, !!s.rf]), [[LAND, { 6: 25 }, 40, false], [LAND, { 6: 40 }, 40, false]]);
  assert.deepEqual([count(db, LAND, 6), count(db, RIF, 1), count(db, RIF, 2)], [65, 0, 0]); assert.equal(L.ledgerVerify(head(db), []).ok, false);
});

test('called off after a battle: only what was paid for the units still there, as at a refit’s end', async () => {
  const db = world(), id = newId(); await place(db, { d: 'D1' }, { id });
  assert.deepEqual(slot(db, 0).rf.p, { iron: 12, oil: 4, goods: 3 });
  await db.runTransaction(async tx => { const Fx = (await St.forcesLoad(tx, db, ['nA'])).get('nA');
    St.lossesSeal(tx, Fx, { reg: REG, parts: OFF, o: 'resolver', r: 'b', lost: [{ div: 'D1', i: 0, m: LAND, mk: 1, c: 15 }, { div: 'D1', i: 2, m: RIF, mk: 1, c: 60 }], now: T0 + 1 }); });
  /* the page says so first, and it is what the server gives */
  const g = game(db), left = { iron: 7, oil: 2, goods: 1 };
  g.CDV.ui = { rfoff: { d: 'D1', i: 0 } }; assert.match(text(g.page()), /The refit stops, and the units keep the mark they have\. 7 iron, 2 oil, 1 goods come back to your stock\. What was paid for 15 units lost in battle does not come back\./);
  const a = await callOff(db, { d: 'D1', i: 0 }, T0 + 2);
  assert.deepEqual([a.n, a.p, a.rfo], [1, left, [{ id: id + '_0', r: left, t: T0 + 2 }]]); assert.deepEqual(slot(db, 0).u, { 1: 25 });
  /* the second battalion lost none: its whole price. The rifles are gone, and their refit with them */
  const p1 = slot(db, 1).rf.p, b = await callOff(db, { d: 'D1' }, T0 + 3); assert.deepEqual([b.n, b.p], [1, p1]);
});

test('what comes back, by chance: the whole price with no unit lost, nothing with none left, and never more than the share of the units still there', () => {
  const R0 = rnd(1330);
  for (let i = 0; i < 400; i++) {
    const vals = { ...VALS, 'refit.share': [1, 0, 0.5][i % 3] }, to = 2 + Math.floor(R0() * 30), u = {}, still = {};
    for (let k = 0; k < 3; k++) u[1 + Math.floor(R0() * (to - 1))] = 1 + Math.floor(R0() * 40);
    for (const [mk, c] of Object.entries(u)) { const k = Math.floor(R0() * (c + 1)); if (k) still[mk] = k; }
    const p = C.rfPrice(vals, u, to, TANK), rf = { to, u, p }, whole = C.rfBack(vals, { u: { ...u, [to]: 3 }, rf }), part = C.rfBack(vals, { u: { ...still, [to]: 3 }, rf });
    assert.deepEqual(whole, { p, lost: 0 }); assert.deepEqual(C.rfBack(vals, { u: { [to]: 9 }, rf }), { p: {}, lost: sum(u) }); assert.equal(part.lost, sum(u) - sum(still));
    const w = o => Object.entries(o).reduce((t, [mk, c]) => t + c * C.rfShare(vals, to - Number(mk)), 0), f = w(still) / w(u);
    for (const r of Object.keys(p)) { const x = part.p[r] || 0; assert.ok(x <= p[r] * f + 1e-6 && x > p[r] * f - 1, `${r}: ${x} of ${p[r]} × ${f}`); }
  }
  /* no price left in the config: by the units alone */
  assert.deepEqual(C.rfBack({}, { u: { 1: 5 }, rf: { to: 6, u: { 1: 10 }, p: { iron: 21 } } }), { p: { iron: 10 }, lost: 5 });
});

/* ── what a battalion in refit cannot do ── */
test('in refit or waiting: no march, no disbanding, no units in or out; free again when it is done or called off', async () => {
  const db = world(); await place(db, { d: 'D1', i: 0 }); await place(db, { b: 'b1', i: 0 });
  const b1 = [{ id: 'b1', at: 1, lv: 1 }], lim = { ...Dv.divLimits(VALS, b1), divs: { b1: 2 } }, lay = D.layoutOf(L.ledgerCounts(L.ledgerHead(head(db))), army(db), b1);
  const no = c => e => e.code === c || assert.fail(e.code + ' ' + e.message);
  assert.throws(() => D.divMove(lay, { from: { d: 'D1', i: 0 }, to: { b: 'b1' }, u: { 1: 5 } }, lim), no('ca_div_refit'));
  assert.throws(() => D.divMove(D.divMove(lay, { from: { d: 'D1', i: 1 }, to: { b: 'b1' }, u: { 1: 10 } }, lim), { from: { b: 'b1', i: 1 }, to: { d: 'D1', i: 0 }, u: { 1: 5 } }, lim), no('ca_div_refit'));
  assert.throws(() => D.divForm(lay, { b: 'b1', take: [{ i: 0, u: { 1: 5 } }], id: 'D2', at: 1 }, lim), no('ca_div_refit'));
  assert.throws(() => D.divDisband(lay, { d: 'D1' }), no('ca_div_refit')); assert.match(D.DIV_WHY.ca_div_refit, /in refit/);
  /* units going back to the reserve, or built into it, do not join a battalion in refit there: they stand beside it */
  assert.deepEqual(D.divMove(lay, { from: { d: 'D1', i: 1 }, to: { b: 'b1' }, u: { 1: 10 } }, lim).rs.b1.map(s => [s.u, !!s.rf]), [[{ 1: 5 }, true], [{ 1: 10 }, false]]);
  assert.deepEqual(D.divDeliver(lay, { b: 'b1', d: '', m: LAND, mk: 6, c: 3 }, lim).L.rs.b1.map(s => s.u), [{ 1: 5 }, { 6: 3 }]);
  /* the other battalions move, and what they do keeps the refits as they are */
  const kept = D.layoutRecord(D.divMove(lay, { from: { d: 'D1', i: 2 }, to: { b: 'b1' }, u: { 1: 60 } }, lim)); assert.deepEqual(kept.div.D1.s[0].rf, slot(db, 0).rf); assert.deepEqual(kept.rs.b1[0].rf, army(db).rs.b1[0].rf);
  /* the march: refused before anything about the way is asked */
  const go = x => x.runTransaction(tx => marchDepart(tx, x, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(), q: { rv: army(x).rv, d: 'D1', h: [5, 6], g: 'oo', e: {} }, now: T0 }));
  await refused(go(db), 'ca_mar_refit'); assert.match(MARCH_START_WHY.ca_mar_refit, /in refit/);
  await callOff(db, { d: 'D1' }, T0 + 1); await assert.rejects(go(db), e => code(e) !== 'ca_mar_refit');
  /* a refit that is not well formed is none */
  for (const rf of [{}, 'x', { ...army(db).rs.b1[0].rf, u: {} }, { ...army(db).rs.b1[0].rf, ms: 0 }, { ...army(db).rs.b1[0].rf, to: 'six' }]) assert.equal(D.slotOf(bat(LAND, { 1: 5 }, { rf })).rf, undefined);
});

test('in a bay a battalion defends at 20% less; waiting for one, or done, at its full strength', () => {
  const rf = { id: 'cfA1b2C3d4E5_0', to: 6, u: { 1: 40 }, n: 0, s: 1000, ms: 500, p: {}, at: 1, cv: 1, due: 'x' };
  assert.deepEqual([999, 1000, 1499, 1500].map(t => C.rfSlow(VALS, rf, t)), [1, 0.8, 0.8, 1]); assert.equal(C.rfSlow(VALS, undefined, 1200), 1); assert.equal(C.rfSlow({ ...VALS, 'refit.weak': 0.5 }, rf, 1200), 0.5);
  const cfg = { tierBase: [1, 3, 6, 8, 10.7, 14.2, 19, 25, 33, 44], sectionsCap: 0.3, forcesCap: 1.5, exp: [1, 1.05, 1.1, 1.2, 1.3], morale: [0.85, 1.1] };
  const H = L.ledgerNext(null, [{ k: 'build', m: LAND, mk: 1, c: 80 }], { now: 1, o: 'test' }).head, A = { div: { D1: { b: 'b1', s: [bat(LAND, { 1: 40 }, { rf }), bat(LAND, { 1: 40 })] } } }, des = { landship: De.blueprintOf(LAND) };
  const at = t => St.armyOf(H, des, A, cfg, r => C.rfSlow(VALS, r, t)).divs.D1;
  assert.deepEqual(at(1200).units.map(u => u.slow), [[0.8], undefined]); assert.deepEqual(at(999).units.map(u => u.slow), [undefined, undefined]);
  assert.equal(at(1200).s, 80, 'the division’s own strength, which the Military Power Index reads, is the whole one'); assert.deepEqual(St.armyOf(H, des, A, cfg).divs.D1.units.map(u => u.slow), [undefined, undefined]);
  /* in the battle formula: 40 at 0.8 and 40 whole */
  const bc = cfgFrom(k => STAND_IN[k] ?? VALS[k]).cfg, foe = { units: [{ branch: 'tanks', tier: 1, count: 80, sections: 0, exp: 1, morale: 1 }], situation: [], support: [], slow: [] };
  const fight = t => battle(foe, { units: at(t).units, situation: [], support: [], ground: [] }, { sea: false, terrain: 'lowland', forest: false }, bc).def;
  assert.ok(Math.abs(fight(1200) / fight(999) - 0.9) < 1e-9, String(fight(1200) / fight(999)));
  /* the battle at arrival hands it over, at the battle's own time */
  assert.match(read('functions/ca-march-due.js'), /weak = r => rfSlow\(F\.conf\.vals, r, ev\.at\), A = armyNow\(FA, C\.str, weak\), D = armyNow\(FD, C\.str, weak\);/);
});

/* ── the game: its two parts, the lazy pages and the server's own ops together, on one fake Firestore ── */
const ORDERS = read('game/parts/js/2026-12-22-ca-orders.js'), PART = read('game/parts/js/2026-12-23-ca-refits.js');
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '’').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();
const tick = () => new Promise(r => setImmediate(r));
const costText = c => ['iron', 'oil', 'goods'].filter(k => c[k]).map(k => c[k] + ' ' + k).concat(c.gold ? [c.gold + ' gold bar' + (c.gold === 1 ? '' : 's')] : []).join(', ');
function game(db, { stock = { iron: 1e5, oil: 1e5, goods: 1e5 }, gold = 500, over = {}, cfg = {}, answer } = {}) {
  const g = { T: T0, toasts: [], asks: [], resolves: 0, seen: [], saves: true, renders: 0 };
  const date = { now: () => g.T };
  const V = { ...VALS, ...cfg }, mods = {};
  const box = {
    LZ_API: {}, S: { mode: 'world', ownIn: true, view: 'cities', uid: 'nA', nation: { name: 'Ownerland', stock: { ...stock }, au: { v: gold, t: 1 } }, db: null }, OBS: false, PV: false, REG: { id: REG }, Date: date,
    document: { addEventListener: (ev, f) => (g[ev] = f), getElementById: () => null }, window: {}, setTimeout: (f, ms) => (g.seen.push(ms), 1), clearTimeout() {}, console, crypto: webcrypto,
    COMMIT_HOOKS: [], NORM_HOOKS: [], GD_MAX_V: 1e6, WH_RECORD_MAX: 1e7, stockNow: n => ({ ...n.stock }), rareNow: n => n.au.v, num0: x => Number(x) || 0, roundStock: s => s, stockCap: () => 1e6,
    CAB: { busy: false }, CAB_LV: ['', 'Outpost'], CDV: { army: null, head: null, key: 'k', busy: false, msg: '', ui: {} }, esc: escH, list: a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || ''),
    fmtWait: ms => `${Math.round(ms / 6000) / 10} min`, caCfg: k => V[k], caHere: () => true, regMs: ms => ms / Q, cabMine: () => [...db.store.entries()].filter(([p]) => /\/bas\//.test(p)).map(([p, b]) => ({ ...b, id: p.split('/').pop() })), cabActs: () => !box.OBS && !box.PV,
    cabCost: costText, cabSaved: async () => { if (g.saves) save(db, { cfe: box.S.nation.cfe, cfb: box.S.nation.cfb }); return g.saves; }, cmpOrderWarn: () => '', lzMod: n => (n in mods ? mods[n] : null), lzWait: () => '', cellOf: () => 5, clone: o => structuredClone(o), render() { g.renders++; }, ...over,
  };
  box.window.claude = { use: async n => (n === 'referee' ? { caResolve: async () => { g.resolves++; } } : { request: async q => { g.asks.push(J(q)); return (answer || g.serve)(J(q)); } }) };
  g.serve = q => { const f = q.op === 'caRefit' ? [Rf.refitPlace, C.rfInput] : q.op === 'caRefitOff' ? [Rf.refitCall, C.rfOffInput] : [Rf.refitKeep, C.rfKeepInput], x = f[1](q); assert.ok(x, 'a good request'); return db.runTransaction(tx => f[0](tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(cfg), q: x, now: g.T, ...tools })); };
  vm.createContext(box);
  vm.runInContext(`function shell(){} function toast(t){TOAST(t);} function citiesView(){return '';}
    function casTick(){TICKS();} const casHere=()=>CAS.here,CCB=CAS,casUI=()=>CAS.ui; function go(v){S.view=v;WENT.push(v);} function tutGo(v,b,to){S.view=v;WENT.push(v+'#'+to);}
    function commit(n){const old=S.nation;for(const h of COMMIT_HOOKS)h(n,old,Date.now());S.nation=n;}\n` + ORDERS + '\n' + PART + '\n;this.X={COR,CRF,corCost,crfEsc,crfTake,crfDue,crfKeep,crfFollow,crfOld,crfGo,casTick:()=>casTick(),shell:()=>shell()};', Object.assign(box, { CAS: g.cas = { here: true, in: new Map(), ui: null }, WENT: g.went = [], TICKS: () => (g.ticks = (g.ticks || 0) + 1), TOAST: t => g.toasts.push(t) }));
  const lazy = (n, G) => { const b = { window: {}, Date: date, crypto: webcrypto, document: box.document }; b.window.claude = box.window.claude; vm.createContext(b); vm.runInContext(read(`game/lazy/${n}.js`), b); return b.window.EdictumLazy[n](G); };
  for (const n of ['carefitcore', 'caordercore', 'cadivcore']) mods[n] = lazy(n, {});
  const none = {}; for (const k of ['cabPaid', 'cabLack', 'pol', 'maxReady', 'READY_BASE', 'RESERVE_READY', 'rsFxN', 'CMR', 'MAP', 'placePhrase', 'cmrDue']) none[k] = null;
  mods.cadivs = lazy('cadivs', { ...box, ...none, toast: t => g.toasts.push(t) }); mods.carefits = lazy('carefits', box.LZ_API.carefits());
  /* what the listeners bring */
  g.sync = () => { box.CDV.army = J(army(db)); box.CDV.head = J(head(db)); const d = {}; for (const [p, r] of db.store.entries()) if (/\/des\//.test(p)) d[p.split('/').pop()] = J(r); box.X.COR.des = d; };
  g.sync(); Object.assign(g, { box, mods, ui: mods.carefits, X: box.X, S: box.S, CDV: box.CDV, CRF: box.X.CRF, page: () => mods.cadivs.section(), stock: () => ({ ...box.S.nation.stock }) });
  return g;
}

test('the page’s copy of the rules is the server’s own', () => {
  assert.equal(read(LAZY), lazyNow(), `${LAZY} is not current: run node tools/ca-refit-lazy.mjs`);
  const g = game(world()); assert.deepEqual(J(g.mods.carefitcore.RF_WHY), J(C.RF_WHY)); assert.equal(g.mods.carefitcore.RF_BACK, C.RF_BACK);
  for (const [m, M] of Object.entries(g.mods.caordercore.ORD_MODELS)) assert.ok(C.RF_FAC[M.ws] === ORD_FAC[M.ws], m + ': refitted where it is built');
});

test('the preview is the charge: whatever is behind, the card’s price and time are what the server takes and keeps', async () => {
  const R0 = rnd(821), models = Object.keys(game(world()).mods.caordercore.ORD_MODELS).filter(m => m !== LAND && m !== RIF); let gold = 0, waited = 0;
  for (let i = 0; i < 40; i++) {
    const pick = [LAND, RIF, models[Math.floor(R0() * models.length)]], des = {};
    for (const m of pick) des['caForces/nA/des/' + m] = De.blueprintOf(m) ? { ...design(m, Math.floor(R0() * 12)), reg: REG } : (() => { const X = Mo.modelOf(m); let r = { ws: X.workshop, br: X.branch, tier: X.tier, m, sec: Array(6).fill(0), mark: 1, mk: { 1: { sb: 0, sec: Array(6).fill(0) } } }; for (let k = Math.floor(R0() * 31); k; k--) r = De.designNext(r, k % 6, { sb: 0 }); return { ...r, reg: REG }; })();
    const slots = Array.from({ length: 1 + Math.floor(R0() * 4) }, () => { const m = pick[Math.floor(R0() * 3)], top = des['caForces/nA/des/' + m].mark, u = {}; for (let k = 0; k < 2; k++) u[1 + Math.floor(R0() * top)] = 1 + Math.floor(R0() * 20); return bat(m, u); });
    const db = world({ slots, more: des, base: LV(1 + Math.floor(R0() * 5)), army: { div: { D1: { b: 'b1', n: 1, at: 1, c: { r: 9, nm: 'A. Gray', m: 0, t: 1 }, s: J(slots) } } } }), g = game(db);
    const lay = g.mods.cadivs.layout(), P = J(g.mods.carefitcore.rfPlan(g.ui.facts(lay), { d: 'D1' }, T0)), was = { ...g.stock(), gold: g.S.nation.au.v };
    assert.deepEqual(P, J(planned(db, { d: 'D1' })), 'the page and the server read the same');
    if (P.why) { assert.equal(P.why, 'ca_rf_new'); assert.equal(await g.ui.place({ d: 'D1' }), false); assert.equal(g.asks.length, 0); continue; }
    assert.match(text(g.page()), new RegExp('Refit \\d+ battalions? to the current mark: ' + g.X.corCost(P.p)));
    assert.equal(await g.ui.place({ d: 'D1' }), true);
    const now = { ...g.stock(), gold: g.S.nation.au.v }; for (const r of ['iron', 'oil', 'goods', 'gold']) assert.ok(Math.abs(was[r] - now[r] - (P.p[r] || 0)) < 1e-6, r);
    const rfs = army(db).div.D1.s.map(s => s.rf).filter(Boolean); assert.deepEqual(rfs.map(r => [r.to, r.u, r.n, r.s, r.ms, r.p]), P.list.map(x => [x.to, x.u, x.n, x.s, x.ms, x.p]));
    gold += P.p.gold || 0; waited += P.list.filter(x => x.s > T0).length; assert.equal(g.S.nation.cfe, undefined, 'spent');
  }
  assert.ok(gold > 0 && waited > 5, `gold bars asked: ${gold}, battalions that waited: ${waited}`);
});

test('the card: the price and the time first, what is missing, what has no factory, the 5-marks warning', () => {
  const g = game(world()), t = text(g.page()), h = g.page();
  assert.match(t, /Landship tier 1 40 of \d+ tanks Green \(.*?\) · Mk 1 5 marks behind Refit… Move…/);
  assert.match(t, /Weak:.*80 of 80 Landship are 5 marks or more behind|Weak:.*50 of 80 Landship are 5 marks or more behind/);
  assert.match(t, /Refit 3 battalions to the current mark: \d+ iron, \d+ oil, \d+ goods · all done in 17\.5 min 1 battalion waits for a free refit bay first\. Refit all Until it is done, the division cannot march or disband, and a battalion in a refit bay defends at 20% less\. Keep current/);
  assert.match(h, /<span class="chip crf-old">5 marks behind<\/span>/); assert.match(h, /<span class="hint">1 mark behind<\/span>/, 'no warning below five'); assert.match(h, /<div class="crf-sec" data-ca="ca1">/, 'gated');
  assert.match(h, /data-crf="go" data-at="{&quot;d&quot;:&quot;D1&quot;}">Refit all/);
  /* the reserve’s own line and form */
  g.CDV.ui = { rf: { b: 'b1', i: 0 } }; assert.match(text(g.page()), /5 marks behind Refit… 5 units of Landship to Mk 6: 2 iron, 1 oil, 1 goods · done in 8\.8 min Its units cannot be moved until it is done\. Refit Cancel/);
  g.CDV.ui = { rf: { d: 'D1', i: 2 } }; assert.match(text(g.page()), /60 units of Bolt-action rifle to Mk 2: .* · done in 3\.8 min/);
  /* short of iron: said, and no button */
  const s = game(world(), { stock: { iron: 10, oil: 1e4, goods: 1e4 } }); assert.match(text(s.page()), /You need \d+ iron more\. Refit all/); assert.match(s.page(), /data-crf="go" [^>]* disabled>Refit all/);
  /* no Armoury, no factory, nothing behind, away, the config empty */
  assert.match(text(game(world({ base: { bb: { motor: { lv: 1 } } } })).page()), /Refit 2 battalions to the current mark: .* That base has no Armoury: small arms are refitted in one\. Refit all/);
  assert.match(text(game(world({ base: { bb: {} } })).page()), /That base has no (Motor Pool|Armoury): .* Keep current/); assert.doesNotMatch(game(world({ base: { bb: {} } })).page(), /Refit all/);
  assert.match(text(game(world({ slots: [bat(LAND, { 6: 40 })], rs: {} })).page()), /Every unit has the current mark\. Keep current/);
  assert.match(text(game(world({ div: { mr: 'm1' } })).page()), /That division is away on a march: units are refitted at their base alone\./);
  assert.match(text(game(world(), { cfg: { 'refit.minutes': null } }).page()), /Refits are not ready yet\./);
  /* someone else’s eyes: nothing to press */
  const o = game(world(), { over: { OBS: true } }); assert.doesNotMatch(o.page(), /data-crf/); assert.match(text(o.page()), /5 marks behind/);
});

test('in refit: where each battalion stands, what it holds back, and Call off with what comes back once', async () => {
  const db = world({ div: { kc: true } }), g = game(db); assert.equal(await g.ui.place({ d: 'D1' }), true); g.sync();
  assert.match(g.toasts[0], /^3 battalions of the 1st Division in for refit, for \d+ iron, \d+ oil, \d+ goods: all done in 17\.5 min\.$/);
  const t = text(g.page()), h = g.page();
  assert.match(t, /In refit to Mk 6 done in 8\.8 min Call off….*Waiting for a refit bay starts in 8\.8 min, Mk 6 in 17\.5 min Call off….*In refit to Mk 2 done in 3\.8 min Call off….*In refit 3 battalions, all done in 17\.5 min\. Until then the division cannot march or disband\. Call off all 3 refits…/);
  assert.doesNotMatch(h, /data-cdv="dis"/, 'no Disband'); assert.equal((h.match(/data-cdv="mv"/g) || []).length, 1, 'Move for the reserve alone'); assert.doesNotMatch(h, /Refit all/);
  g.CDV.ui = { mv: { b: 'b1', i: 0 } }; assert.doesNotMatch(g.page(), /Join the 1st Division’s Landship/); g.CDV.ui = { form: 'b1', take: {} }; assert.match(g.page(), /data-cdv="take"/);
  /* the ask, then off: the price back in the stock, once, however often the record is read */
  g.CDV.ui = { rfoff: { d: 'D1', i: 0 } }; assert.match(text(g.page()), /The refit stops, and the units keep the mark they have\. 12 iron, 4 oil, 3 goods come back to your stock\. Keep current goes off for this division\. Call it off Keep going/);
  const iron = g.stock().iron; await g.ui.callOff({ d: 'D1', i: 0 }); assert.equal(g.stock().iron, iron + 12); assert.match(g.toasts.at(-1), /^Back in your stock: 12 iron, 4 oil, 3 goods\.$/);
  g.T += 5000; g.sync(); g.X.shell(); g.T += 5000; g.X.shell(); assert.equal(g.stock().iron, iron + 12); assert.equal(g.S.nation.cfb.length, 1); assert.equal(army(db).div.D1.kc, undefined);
  /* all the others together */
  g.CDV.ui = { rfoff: { d: 'D1' } }; assert.match(text(g.page()), /All 2 refits stop, and the units keep/); await g.ui.callOff({ d: 'D1' }); g.sync(); g.T += 5000; g.X.shell(); assert.deepEqual(g.stock(), { iron: 1e5, oil: 1e5, goods: 1e5 }, 'all of it back'); assert.equal(dues(db).length, 0);
  /* an old page: told, and nothing changes */
  await place(db, { d: 'D1', i: 0 }); await g.ui.callOff({ d: 'D1' }); assert.match(text(g.page()), /Your divisions changed meanwhile\. Look again, and try once more\./); assert.equal(g.CDV.busy, false);
});

test('a refit placed: the price set aside and saved first; refused, given back; no answer, looked up; pressed twice, once', async () => {
  /* the save does not go through: nothing asked, the price back */
  const a = game(world()); a.saves = false; assert.equal(await a.ui.place({ d: 'D1' }), false); assert.deepEqual([a.asks.length, a.stock().iron, a.S.nation.cfe], [0, 1e5, undefined]); assert.match(text(a.page()), /The price could not be set aside just now/);
  /* refused */
  const b = game(world()); b.CDV.army.rv = 1; assert.equal(await b.ui.place({ d: 'D1' }), false); assert.deepEqual([b.stock().iron, b.S.nation.cfe, b.CDV.busy], [1e5, undefined, false]); assert.match(text(b.page()), /Your divisions changed meanwhile/);
  /* placed, but the answer went missing: let go once the record lists it */
  const db = world(), c = game(db, { answer: async q => { await c.serve(q); throw new Error('deadline'); } }); c.S.db = { doc: () => ({ get: async () => ({ exists: true, data: () => J(army(db)) }) }) };
  await c.ui.place({ d: 'D1', i: 0 }); await tick(); assert.deepEqual([c.S.nation.cfe, c.stock().iron], [undefined, 1e5 - 12]);
  /* not placed: kept, said, and used by the next one of the same price under the same id */
  let down = true; const d2 = world(), d = game(d2, { answer: q => { if (down) throw new Error('deadline'); return d.serve(q); } }); d.S.db = { doc: () => ({ get: async () => ({ exists: true, data: () => J(army(d2)) }) }) };
  await d.ui.place({ d: 'D1', i: 0 }); await tick(); assert.match(text(d.page()), /12 iron, 4 oil, 3 goods are set aside for a refit that did not go through\. It goes to the next one, or give it back\./);
  down = false; assert.equal(await d.ui.place({ d: 'D1', i: 0 }), true); assert.equal(d.asks[0].id, d.asks[1].id); assert.equal(d.stock().iron, 1e5 - 12, 'paid once');
  down = true; await d.ui.place({ d: 'D1', i: 2 }); await tick(); d.ui.giveBack(); assert.deepEqual([d.stock().iron, d.S.nation.cfe], [1e5 - 12, undefined]);
  /* twice at once */
  const e = game(world()); await Promise.all([e.ui.place({ d: 'D1' }), e.ui.place({ d: 'D1' })]); assert.equal(e.asks.length, 1);
});

test('Keep current: the next battalion behind when a bay is free and the stock pays, one at a time, while the game is open', async () => {
  const db = world({ rs: {} }), g = game(db); g.S.db = { collection: () => ({ limit: () => ({ as: n => (g.followed = n, { onSnapshot: f => { g.des = f; return () => { g.stopped = true; }; } }) }) }) };
  g.X.shell(); assert.equal(g.followed, undefined, 'nothing followed while no division keeps current'); assert.equal(await g.ui.keep(), false);
  g.click({ type: 'click', target: { closest: () => null } });
  await g.ui.setKeep('D1', true); assert.equal(army(db).div.D1.kc, true); assert.match(g.toasts[0], /The 1st Division keeps current now\./); g.sync(); assert.match(g.page(), /data-crf="keep" data-d="D1" checked>/);
  g.X.shell(); assert.equal(g.followed, 'ca.refit-designs');
  const des = () => ({ docs: [...db.store.entries()].filter(([p]) => /\/des\//.test(p)).map(([p, r]) => ({ id: p.split('/').pop(), data: () => J(r) })) }), turn = async () => { for (let i = 0; i < 6; i++) await tick(); };
  g.des(des()); await turn(); /* it looks at once: the first tank battalion, in the Motor Pool’s bay */
  assert.deepEqual(g.asks.slice(1).map(q => q.at), [{ d: 'D1', i: 0 }]); assert.match(g.toasts.at(-1), /^Keep current: 40 × Landship of the 1st Division in for refit, for 12 iron/);
  g.sync(); g.X.shell(); await turn(); assert.equal(g.asks.length, 2, 'not again within five seconds');
  g.T += 6000; g.X.shell(); await turn(); assert.deepEqual(g.asks.at(-1).at, { d: 'D1', i: 2 }, 'the Armoury’s bay is free: the rifles');
  g.sync(); g.T += 6000; g.X.shell(); await turn(); assert.equal(g.asks.length, 3, 'the second tank battalion does not wait in line: its bay is taken');
  /* the bay is free: it goes in, but not while the stock is short */
  g.T = T0 + 9 * MIN; await run(db, g.T); g.sync(); const full = g.S.nation.stock; g.S.nation.stock = { iron: 5, oil: 5, goods: 5 }; g.X.shell(); await turn(); assert.equal(g.asks.length, 3);
  g.S.nation.stock = full; g.T += 6000; g.X.shell(); await turn(); assert.deepEqual(g.asks.at(-1).at, { d: 'D1', i: 1 });
  g.T += 20 * MIN; await run(db, g.T); g.sync(); g.X.shell(); await turn(); assert.equal(g.asks.length, 4, 'all current: nothing to do'); assert.deepEqual(army(db).div.D1.s.map(s => s.u), [{ 6: 40 }, { 6: 40 }, { 2: 60 }]);
  /* a new mark: at once, when the designs say so */
  db.store.set('caForces/nA/des/boltRifle', { ...design(RIF, 2), reg: REG }); g.X.COR.des = null; g.des(des()); await turn(); assert.deepEqual(g.asks.at(-1).at, { d: 'D1', i: 2 }); g.sync(); assert.equal(slot(db, 2).rf.to, 3);
  /* refused: five minutes’ rest */
  await callOff(db, { d: 'D1' }, g.T); await keep(db, 'D1', true); g.sync(); g.CDV.army.rv = 0; g.T += 6000; const n = g.asks.length; g.X.shell(); await turn(); assert.equal(g.asks.length, n + 1); g.sync(); g.T += 4 * MIN; g.X.shell(); await turn(); assert.equal(g.asks.length, n + 1); g.T += MIN + 1000; g.X.shell(); await turn(); assert.equal(g.asks.length, n + 2);
  /* the army record is in before the ledger's head, in which the units still have their old mark: nothing until they agree */
  { const z = world({ rs: {}, div: { kc: true } }), old = J(head(z)); await place(z, { d: 'D1', i: 0 }); await run(z, T0 + 9 * MIN); const y = game(z); y.T = T0 + 9 * MIN; y.CDV.head = old;
    assert.equal(await y.ui.keep(), false); assert.equal(y.asks.length, 0); y.sync(); assert.equal(await y.ui.keep(), true); assert.deepEqual(y.asks[0].at, { d: 'D1', i: 1 }); }
  /* oil for no tank: the rifles behind them go in, and the tanks when there is oil */
  { const z = game(world({ rs: {}, div: { kc: true } }), { stock: { iron: 1e4, oil: 1, goods: 1e4 } }); assert.equal(await z.ui.keep(), true); assert.deepEqual(z.asks[0].at, { d: 'D1', i: 2 }); z.sync(); assert.equal(await z.ui.keep(), false); assert.equal(z.asks.length, 1); }
  /* off: no longer followed */
  g.sync(); await g.ui.setKeep('D1', false); g.sync(); g.X.shell(); assert.equal(g.stopped, true); assert.equal(g.CRF.key, '');
  /* another’s nation, a preview, the save not read yet, ca1 off: nothing goes in, nothing is taken */
  for (const o of [{ OBS: true }, { PV: true }, { caHere: () => false }, 'ownIn']) { const x = game(world({ div: { kc: true }, army: { rfo: [{ id: 'cfAAAAAAAAAA_0', r: { iron: 9 }, t: 1 }] } }), typeof o === 'object' ? { over: o } : {}); if (o === 'ownIn') x.S.ownIn = false; x.S.db = { collection: () => assert.fail('followed') }; x.X.shell(); await turn(); assert.deepEqual([x.asks.length, x.stock().iron], [0, 1e5]); }
});

test('the pop-up of a casus belli: a button for refits when a division at home is behind, the designs followed for it while one stands', async () => {
  const lists = g => (g.S.db = { collection: c => ({ limit: () => ({ as: n => (g.followed = [c, n], { onSnapshot: f => { g.des = f; return () => { g.followed = null; }; } }) }) }) }, g);
  const des = db => ({ docs: [...db.store.entries()].filter(([p]) => /\/des\//.test(p)).map(([p, r]) => ({ id: p.split('/').pop(), data: () => J(r) })) }), sent = (st = 'on', more = {}) => new Map([['c1', { id: 'c1', u: 'foe', d: 'nA', open: true, st, ...more }]]);
  const db = world(), g = lists(game(db)); g.X.COR.des = null;
  g.X.shell(); assert.deepEqual([g.followed, g.X.crfOld()], [undefined, false], 'nobody threatens it: nothing followed, and nothing known');
  /* one comes in, without the page being drawn */
  g.cas.in = sent(); g.X.casTick(); assert.deepEqual([g.ticks, g.followed], [1, ['caForces/nA/des', 'ca.refit-designs']]); assert.equal(g.X.crfOld(), false, 'the designs are not in yet');
  /* its pop-up is up already when the designs come in: drawn again, once */
  const popped = []; let has = false, gone = 0; g.cas.ui = { pop: (c, k) => { popped.push([c.id, k]); has = true; } };
  g.box.document.getElementById = id => (id === 'cas-dlg' ? { dataset: { id: 'c1' }, querySelector: q => (q === '.cas-pop' ? {} : has ? {} : null), remove: () => gone++ } : null);
  g.des(des(db)); assert.deepEqual([g.X.crfOld(), popped, gone], [true, [['c1', '']], 1]); g.des(des(db)); assert.equal(popped.length, 1);
  /* over: no longer followed */
  g.cas.in = new Map(); g.X.casTick(); assert.equal(g.followed, null);
  for (const [m, on] of [[sent('war'), true], [sent('gave'), false], [sent('on', { open: false }), false]]) { g.cas.in = m; g.X.casTick(); assert.equal(!!g.followed, on); }
  g.cas.in = sent(); g.cas.here = false; g.X.casTick(); assert.equal(g.followed, null);
  /* when Refit all would do nothing there is no button: all current, in refit, marching, no factory, the base gone, in the reserve alone, no design read */
  const old = (o, f) => { const d = world(o), x = game(d); if (f) f(x); return x.X.crfOld(); };
  assert.equal(old(), true); assert.equal(old({ slots: [bat(LAND, { 6: 40 }), bat(RIF, { 2: 60 })] }), false); assert.equal(old({ slots: [bat(LAND, { 1: 1, 6: 39 })] }), true);
  assert.equal(old({ div: { mr: 'm1' } }), false); assert.equal(old({ base: { bb: {} } }), false); assert.equal(old({ base: { bb: { armoury: { lv: 1 } } }, slots: [bat(LAND, { 1: 40 })] }), false); assert.equal(old({ div: { b: 'gone' } }), false);
  assert.equal(old({ slots: [bat(LAND, { 6: 40 })] }), false, 'the reserve’s are not a division’s'); assert.equal(old({}, x => { x.X.COR.des = null; }), false);
  const busy = world(); await place(busy, { d: 'D1' }); assert.equal(game(busy).X.crfOld(), false, 'all in refit');
  /* the stub's factories are the rules' own, and a press leads to the divisions */
  const src = PART.match(/const CRF_FAC=(\{[^}]*\})/)[1]; assert.deepEqual(J(vm.runInNewContext('(' + src + ')')), J(C.RF_FAC));
  const w = game(world()); let drawn = false; const wait = []; w.box.setTimeout = f => { wait.push(f); return 1; }; w.box.document.getElementById = id => (drawn && id === 'cdv-sec' ? {} : null);
  w.X.crfGo(); assert.deepEqual(w.went, ['cities']); wait.shift()(); assert.deepEqual(w.went, ['cities']); drawn = true; wait.shift()(); assert.deepEqual(w.went, ['cities', 'cities#cdv-sec']);
});

test('the stub: a refit that is done is asked for at once, once every thirty seconds; the saved record’s purse', async () => {
  const db = world(); await place(db, { d: 'D1', i: 0 }); const g = game(db); g.X.shell(); assert.equal(g.resolves, 0); assert.equal(g.seen.at(-1), 35 / Q * MIN + 1500);
  g.T = T0 + 35 / Q * MIN; g.X.crfDue(); await tick(); g.X.crfDue(); await tick(); assert.equal(g.resolves, 1); g.T += 30000; g.X.crfDue(); await tick(); assert.equal(g.resolves, 2);
  /* the orders’ purse and the refits’ do not touch each other; both are kept through a load */
  const n = { name: 'O', stock: { iron: 100, oil: 100, goods: 100 }, au: { v: 1, t: 1 }, _co: { pk: { id: 'coA1b2C3d4E5', r: { iron: 10 } } }, _cf: { pk: { id: 'cfA1b2C3d4E5', r: { iron: 20 } } } };
  for (const h of g.box.COMMIT_HOOKS) h(n, null, 9); assert.deepEqual([n.stock.iron, n.coe.r, n.cfe.r, n._co, n._cf].map(x => x && J(x)), [70, { iron: 10 }, { iron: 20 }, undefined, undefined]);
  const k = {}; for (const h of g.box.NORM_HOOKS) h(k, { cfe: n.cfe, cfb: ['cfA1b2C3d4E5_3', 'cfA1b2C3d4E5', 'x'], coe: n.cfe }); assert.deepEqual(J(k), { cfe: J(n.cfe), cfb: ['cfA1b2C3d4E5_3'] });
  for (const pk of [{ id: 'coA1b2C3d4E5', r: { iron: 1 } }, { id: 'cfA1b2C3d4E5', r: { iron: 101 } }]) { const x = { name: 'O', stock: { iron: 100 }, _cf: { pk } }; for (const h of g.box.COMMIT_HOOKS) h(x, null, 9); assert.equal(x.cfe, undefined); }
  assert.doesNotMatch(PART, /@eager/, 'lazy by default');
});

/* ── the gate, the config, the docs ── */
test('dark: the ops and fields are ca1’s, and a real region refuses them while the switch is off; open when it is on', async () => {
  for (const op of Rf.REFIT_OPS) { assert.ok(CA_OPS.ca1.includes(op), op); assert.equal(caPartOf(op), 'ca1'); }
  for (const f of [Rf.REFIT_ESC, Rf.REFIT_BACK]) { assert.ok(CA_FIELDS.ca1.includes(f)); assert.equal(caFieldPart(f), 'ca1'); }
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /'caRefit','caRefitOff','caRefitKeep'/); assert.match(read('game/parts/js/0190-regions-after-load.js'), /'cfe','cfb'/);
  const dark = world({ reg: REAL }), before = J([...dark.store.entries()].filter(([p]) => p !== 'nations/nA')); await refused(place(dark, { d: 'D1' }, { reg: REAL, parts: OFF }), 'ca_off'); assert.deepEqual(J([...dark.store.entries()].filter(([p]) => p !== 'nations/nA')), before, 'nothing written');
  const on = world({ reg: REAL }), a = await place(on, { d: 'D1', i: 0 }, { reg: REAL, parts: ON }); assert.equal(a.end - T0, realMs(35 * MIN), 'a real region’s own clock');
  const G = read('functions/civic.js'); assert.match(G, /if \(isRefitOp\(d\.op\)\) return caRefitAny\(db, req\.auth, d\);/); assert.match(G, /\['crf:' \+ uid, 20, 1 \/ 3\]/);
  assert.ok(Rf.isRefitOp('caRefit') && !Rf.isRefitOp('caOrder')); await assert.rejects(Rf.caRefitAny(world(), null, { op: 'caRefit' }), e => e.code === 'unauthenticated');
});

test('the config: the numbers the issue names are the defaults; the minutes per mark wait for the portal', () => {
  const E = CFG.entries; assert.deepEqual(['refit.share', 'refit.step', 'refit.minutes', 'refit.most', 'refit.weak'].map(k => E[k].def), [0, 0.01, 10, 120, 0.2]);
  assert.equal('def' in E['refit.perMark'], false); assert.deepEqual(Object.values(C.RF_CFG).sort(), Object.keys(E).filter(k => k.startsWith('refit.')).sort());
  for (const k of Object.values(C.RF_CFG)) { assert.equal(E[k].part, 'ca1'); assert.equal(E[k].issue, 821); if ('def' in E[k]) assert.equal(valueError(E[k], E[k].def), ''); }
  for (const k of Rf.REFIT_KEYS) assert.ok(k in E, k);
});

test('the docs: the rules, the ops and every refusal, the record, the ledger, the due event, the listener, the lazy pages', () => {
  const doc = read('docs/ca-refits.md');
  for (const s of [...Rf.REFIT_OPS, 'refitUp', 'REFIT_UP_DUE', 'n.cfe', 'n.cfb', 'rfp', 'rfo', 'kc', 'ca_mar_refit', 'ca_div_refit', ...Object.values(C.RF_CFG), ...Object.keys(C.RF_WHY)]) assert.ok(doc.includes(s), 'docs/ca-refits.md names ' + s);
  for (const [f, s] of [['ca-resolver', 'refitUp'], ['ca-ledger', 'ca-refits.md'], ['ca-forces', 'ca-refits.md'], ['ca-divisions', 'ca_div_refit'], ['ca-orders', 'ca-refits.md'], ['ca-sections', 'ca-refits.md'], ['ca-marches', 'ca_mar_refit'], ['ca-strength', 'ca-refits.md'], ['ca-base-buildings', 'ca-refits.md'], ['game-source', 'carefitcore'], ['citadel-ares-spec', 'refit.perMark']]) assert.ok(read(`docs/${f}.md`).includes(s), `docs/${f}.md has ${s}`);
  assert.ok(read('docs/initium-maxima/listeners.md').includes('| ca.refit-designs | ca |'));
});
