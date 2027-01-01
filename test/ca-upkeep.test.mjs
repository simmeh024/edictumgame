// Upkeep, the reserve and base morale (#804; docs/ca-upkeep.md; functions/ca-upkeep-core.js, functions/ca-upkeep.js, the shared
// readiness in functions/ca-divisions.js; on the page game/parts/js/2027-01-07-ca-upkeep.js and game/lazy/caupkeep.js). These tests check:
//   - the bill: food by the soldiers, oil by the tanks, iron by every unit; a quarter for units in reserve; more a unit past a size;
//     little of what a nation of each size makes, for the army Muster Day gives it;
//   - charged on the region's clock: four times a real day in the Forbidden Reach, once elsewhere, never below nothing;
//   - morale: what each part gives, its bounds whatever the numbers, one step a day, a battle felt at once;
//   - the server's day, on a fake Firestore: worked out, written, begun again a day later; at war, hungry, unpaid;
//   - desertion: only under the threshold, only a nation played in the last 48 hours, never under siege, never the last unit, out of the
//     ledger, and no loss of the caps';
//   - when the days begin: with the first base, on Muster Day, with a division's change; never for a computer nation;
//   - units from the reserve bring no readiness, whichever way round they go;
//   - what the player reads: the section Upkeep, a base's morale on its card, what a move leaves of a division's readiness;
//   - dark: nothing in a real region while ca1 is off; the bill is the player's own half of the save;
//   - the copies current, the config, the ledger, the docs.
// In a browser: test/ca-upkeep-e2e.mjs (npm run test:ca-upkeep), in the Forbidden Reach.
//   node --test test/ca-upkeep.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-upkeep-core.js';
import * as U from '../functions/ca-upkeep.js';
import * as Dv from '../functions/ca-divisions.js';
import * as D from '../functions/ca-div-core.js';
import * as R from '../functions/ca-resolver.js';
import * as L from '../functions/ca-ledger.js';
import * as W from '../functions/ca-crew-core.js';
import * as Q from '../functions/ca-ready-core.js';
import { moraleOf } from '../functions/ca-strength.js';
import { regionMs } from '../functions/forbidden.js';
import { caPartsOf } from '../functions/ca-gate.js';
import { valueError } from '../functions/ca-config-core.js';
import CFG from '../functions/ca-config.json' with { type: 'json' };
import { current as lazyNow, OUT as LAZY } from '../tools/ca-upkeep-lazy.mjs';

const ROOT = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, ROOT), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', REAL = 'meridian';
const H = 36e5, DAY = 24 * H, T0 = 1_700_000_000_000, LAND = 'landship', RIF = 'boltRifle';
const VALS = Object.fromEntries(Object.entries(CFG.entries).map(([k, e]) => [k, e.def])), conf = (more = {}) => ({ v: 7, vals: { ...VALS, ...more } });
const bat = (m, c, x = 0, more = {}) => ({ m, x, pk: c, u: { 1: c }, wc: 0, ...more }), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const crew = (V = VALS) => M => W.crewOf(V, M), lay = (divs, rs = {}, loose = {}) => ({ divs, rs, loose, bases: ['b1'], home: 'b1' });
const bill = (L, V = VALS) => C.upBill(V, Dv.DIV_CAT, crew(V), L);
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 0.011, `${m || ''} ${a} is not ${b}`);

/* ── the bill ── */
test('soldiers eat, tanks burn oil, everything wears out a little iron', () => {
  const [ri] = VALS['crew.infantry'], [ta] = VALS['crew.tanks'], one = { D1: { b: 'b1', s: [bat(RIF, 60), bat(LAND, 40)] } }, b = bill(lay(one));
  close(b.food, (60 * ri + 40 * ta) / 1000 * VALS['upkeep.food']); close(b.oil, 40 * VALS['upkeep.oil'][0]); close(b.iron, 100 * VALS['upkeep.iron'][0]);
  assert.deepEqual([b.units, b.rest, b.size, b.k], [100, 0, 100, 1]); assert.equal(bill(lay({ D1: { b: 'b1', s: [bat(RIF, 60)] } })).oil, 0, 'riflemen burn none');
  const t3 = Object.entries(Dv.DIV_CAT).find(([, M]) => M.branch === 'tanks' && M.tier === 3)[0], t9 = { a: { branch: 'tanks', tier: 9 } };
  close(bill(lay({ D1: { b: 'b1', s: [bat(t3, 10)] } })).oil, 10 * VALS['upkeep.oil'][2], 'a tank’s own tier'); close(C.upBill(VALS, t9, () => 100, lay({ D: { s: [bat('a', 10)] } })).oil, 10 * VALS['upkeep.oil'].at(-1), 'the last value for any tier after the list');
  assert.deepEqual(J(bill(lay({}))), { food: 0, oil: 0, iron: 0, units: 0, rest: 0, size: 0, k: 1 }); assert.equal(bill(lay(one), { ...VALS, 'upkeep.oil': null }), null, 'not charged while a number is not set');
  assert.equal(bill(null).units, 0); assert.equal(bill(lay({ D1: { s: [{ m: '__proto__', u: { 1: 5 } }, { m: RIF, u: { x: 5, 1: -3 } }] } })).food, 0);
});

test('the reserve costs a quarter: battalions in no division, and units no base holds yet', () => {
  const s = [bat(RIF, 60), bat(LAND, 40)], all = bill(lay({ D1: { b: 'b1', s } })), rest = bill(lay({}, { b1: s })), loose = bill(lay({}, {}, { [RIF]: { 1: 60 }, [LAND]: { 1: 40 } }));
  assert.equal(VALS['upkeep.reserve'], 0.25); for (const r of C.UP_RES) { close(rest[r], all[r] / 4, r); close(loose[r], all[r] / 4, r); }
  assert.deepEqual([rest.units, rest.rest, rest.size], [100, 100, 25]); const half = bill(lay({ D1: { b: 'b1', s: [s[0]] } }, { b1: [s[1]] })); assert.deepEqual([half.units, half.rest, half.size], [100, 40, 70]);
});

test('a large army costs more a unit: four times the size is eight times the cost; units in reserve make it smaller', () => {
  const n = VALS['upkeep.large'], of = c => bill(lay({ D1: { b: 'b1', s: [bat(RIF, c)] } }));
  assert.equal(of(n).k, 1); assert.equal(of(n - 1).k, 1); close(of(4 * n).k, 2); close(of(4 * n).food / of(n).food, 8);
  for (let c = 50, was = 0; c < 6 * n; c += 50) { const f = of(c).food / c; assert.ok(f >= was - 0.001, 'never cheaper a unit'); was = f; }
  assert.equal(bill(lay({}, { b1: [bat(RIF, 4 * n)] })).k, 1, 'all of it in reserve counts for a quarter');
});

test('low in peacetime: what Muster Day gives a nation of each size takes little of what it makes', () => {
  /* what each banks a day (docs/ca-economy.md, section 2) and its brigades today (docs/citadel-ares-spec.md › 7) */
  const day = read('docs/ca-economy.md').split('## 2.')[1].split('## 3.')[0], brigades = { Young: 48, Growing: 67, Established: 97, Large: 135, Leading: 226 };
  for (const [nm, units] of Object.entries(brigades)) {
    const row = day.split('\n').find(l => l.startsWith(`| **${nm}** `)); assert.ok(row, nm + ' is on the sheet'); const [food, , iron, oil] = row.split('|').slice(2, 7).map(x => Number(x.replace(/,/g, '')));
    assert.ok([food, iron, oil].every(v => v > 50), row);
    const t = Math.round(units / 3), b = bill(lay({ D1: { b: 'b1', s: [bat(RIF, units - t), bat(LAND, t)] } }));
    assert.ok(b.food < 0.03 * food && b.iron < 0.03 * iron && b.oil < 0.03 * oil, `${nm}: ${JSON.stringify(b)}`);
    /* and a full division of rifles more is felt, not ruinous */
    const more = bill(lay({ D1: { b: 'b1', s: [bat(RIF, units - t), bat(LAND, t)] }, D2: { b: 'b1', s: [60, 60, 60, 60].map(c => bat(RIF, c)) } })); assert.ok(more.food > 0.03 * food && more.food < 0.2 * food, `${nm}: ${more.food}`);
  }
});

/* ── charged on the region's clock (the page's own part, on stand-ins for the game) ── */
function charge({ reach = true, on = true, cup = { food: 10, oil: 2, iron: 1, q: 1 }, none = false, rates = { food: 100, timber: 50, iron: 60, oil: 5, goods: 9 }, npc = false } = {}) {
  const src = read('game/parts/js/2027-01-07-ca-upkeep.js'), hooks = { n: [], c: [] };
  const box = { LZ_API: {}, DAY, regMs: ms => (reach ? ms / 4 : ms), caHere: () => on, STOCK_ADDS: [], NORM_HOOKS: hooks.n, COMMIT_HOOKS: hooks.c, num0: v => (Number.isFinite(v) ? v : 0), clamp: (x, a, b) => Math.max(a, Math.min(b, x)), S: { nation: { name: 'O', cup } }, CDV: {}, CAB: { mine: null }, lzMod: () => null,
    OBS: false, PV: false, tabPassive: false, regBlocked: () => false, commit: () => {}, saveSoon: () => {}, clone: J, document: { addEventListener() {} }, window: {}, setTimeout: () => 0, clearTimeout() {}, esc: x => x, cabMine: () => [], cellOf: () => 1, lzWait: () => '', shell: () => '', cabCardHTML: () => '', citiesView: () => '', rbdParts: () => ({ stock: [['What is left over', 100], ['Other effects', -40]] }) };
  box.stockRates = n => { const o = { ...rates }; for (const g of box.STOCK_ADDS) { const d = g(n); if (d) for (const r in d) if (r in o) o[r] = Math.max(0, o[r] + d[r]); } return o; };
  vm.createContext(box); vm.runInContext(src + ';this.api={held:cupHeld,rate:cupRate,parts:(n,r)=>rbdParts(n,r)};', box);
  box.n = { name: 'O', ...(none ? {} : { cup }), ...(npc ? { npc: 1 } : {}) }; return box;
}
test('upkeep is charged on the region’s clock: a day’s bill every six hours in the Forbidden Reach, once a day elsewhere', () => {
  assert.equal(regionMs(REG, DAY), DAY / 4); assert.equal(regionMs(REAL, DAY), DAY);
  const r = charge(), e = charge({ reach: false });
  assert.deepEqual(J(r.stockRates(r.n)), { food: 60, timber: 50, iron: 56, oil: 0, goods: 9 }, 'four days of it, and never below nothing'); assert.deepEqual(J(e.stockRates(e.n)), { food: 90, timber: 50, iron: 59, oil: 3, goods: 9 });
  assert.deepEqual(J(r.api.rate(r.n)), { food: 100, timber: 50, iron: 60, oil: 5, goods: 9 }, 'without the army');
  /* a line of its own in the stockpile's day */
  assert.deepEqual(J(r.api.parts(r.n, 'food').stock), [['What is left over', 100], ['Your army: upkeep', -40]]); assert.deepEqual(J(r.api.parts(r.n, 'timber').stock), [['What is left over', 100], ['Other effects', -40]]);
});
test('nobody else pays, and nothing is charged where the part is off', () => {
  for (const o of [{ on: false }, { npc: true }, { none: true }]) { const b = charge(o); assert.deepEqual(J(b.stockRates(b.n)), { food: 100, timber: 50, iron: 60, oil: 5, goods: 9 }, JSON.stringify(o)); }
  const b = charge(), norm = c => { const n = { cup: 'old' }; for (const h of b.NORM_HOOKS) h(n, { cup: c }); return J(n); };
  assert.deepEqual(norm({ food: 1.239, oil: -4, iron: 'x', q: 7, z: 1 }), { cup: { food: 1.24, oil: 0, iron: 0, q: 1 } }); for (const c of [null, undefined, 'x']) assert.deepEqual(norm(c), {});
  assert.deepEqual(J(C.cupOf({ food: 1.239, oil: -4, iron: 'x', q: 7, z: 1 })), { food: 1.24, oil: 0, iron: 0, q: 1 }); assert.equal(C.cupOf(null), null);
});
test('the bill is the player’s own: in the half of the save nobody else may read', () => {
  const shim = read('src/shim.js'); assert.match(shim, /OWN_KEYS\.cup = 1;/); assert.doesNotMatch(shim, /NX_KEYS\.cup\b|'cup'/);
  assert.match(read('firestore.rules'), /match \/nationp\/\{/);
});

/* ── morale ── */
test('what each part gives, at its ends and between', () => {
  const p = o => C.moParts(VALS, { fed: 1, pay: 8, soldiers: 1000, room: 1000, ...o });
  assert.deepEqual(J(p({})), { food: 5, pay: 0, room: 5, furlough: 5, weary: 0 }); assert.equal(C.moTarget(VALS, p({})), 75);
  assert.deepEqual([0, 0.5, 1].map(fed => p({ fed }).food), [-30, -12.5, 5]); assert.deepEqual([0, 4, 8, 12, 16, 40].map(pay => p({ pay }).pay), [-20, -10, 0, 5, 10, 10]);
  assert.deepEqual([0, 500, 1000, 5000].map(room => p({ room }).room), [-10, -2.5, 5, 5]); assert.equal(p({ soldiers: 0, room: 0 }).room, 5, 'an empty base is not crowded');
  assert.equal(p({ war: true }).furlough, 0, 'no furlough in wartime'); assert.deepEqual([0, 50, 100, 120].map(weary => p({ weary }).weary), [0, -12.5, -25, -25]);
  /* a base on nobody's mind is what strength takes for one with no morale yet */
  assert.equal(moraleOf(VALS['morale.start'], { morale: VALS['strength.morale'] }), moraleOf(undefined, { morale: VALS['strength.morale'] }));
  assert.deepEqual([{ defence: 10, edu: 90 }, { defence: 10, edu: 10 }, { edu: 5 }, null, { defence: 'x' }].map(C.payShare), [10, 50, 0, 0, 0]);
});
test('its bounds: 0 to 100, whatever happens and whatever the numbers', () => {
  let seed = 804; const rnd = (a, b) => { seed = (seed * 1664525 + 1013904223) >>> 0; return a + (b - a) * seed / 2 ** 32; };
  for (let i = 0; i < 3000; i++) {
    const V = { ...VALS, 'morale.start': rnd(0, 100), 'morale.step': rnd(0.1, 100), 'morale.food': [rnd(-100, 0), rnd(0, 100)], 'morale.pay': [rnd(-100, 0), rnd(0, 100)], 'morale.room': [rnd(-100, 0), rnd(0, 100)], 'morale.furlough': rnd(0, 100), 'morale.weary': rnd(-100, 0), 'morale.battle': [rnd(-100, 0), rnd(0, 100)] };
    const g = C.moTarget(V, C.moParts(V, { fed: rnd(-1, 2), pay: rnd(-5, 200), soldiers: rnd(0, 1e6), room: rnd(0, 1e6), war: rnd(0, 1) < 0.5, weary: rnd(-5, 130) })); let m = rnd(-50, 150); m = C.moNow(V, { b1: m }, 'b1');
    assert.ok(Number.isInteger(g) && g >= 0 && g <= 100, String(g)); for (const x of [m, C.moStep(V, m, g), C.moBattle(V, m, true), C.moBattle(V, m, false)]) assert.ok(x >= 0 && x <= 100, String(x));
    assert.ok(Math.abs(C.moStep(V, m, g) - m) <= V['morale.step'] + 0.06, 'one step at most');
  }
  assert.equal(C.moNow(VALS, {}, 'b1'), 60); assert.equal(C.moNow(VALS, { b1: 'x' }, 'b1'), 60); assert.equal(C.moNow(VALS, null, 'constructor'), 60);
  let m = 60; for (let i = 0; i < 40; i++) m = C.moStep(VALS, m, 75); assert.equal(m, 75, 'it gets there and stays');
});
test('how well the army is fed: by the food there is, once the bill is in the nation’s books', () => {
  assert.equal(C.upFed({ food: 10, q: 0.6 }, 10), 0.6); assert.equal(C.upFed({ food: 5, q: 1 }, 10), 1, 'half the army built while nobody was there'); close(C.upFed({ food: 1, q: 1 }, 10), 0.2); assert.equal(C.upFed(undefined, 10), 0, 'no bill at all'); assert.equal(C.upFed(undefined, 0), 1, 'nobody to feed');
  assert.equal(C.upFed({ food: 1e9, q: 99 }, 10), 1);
});
test('a battle is felt at the base of the division that fought it, at once', () => {
  const A = { bm: { b1: 70, b2: 3 }, div: { D1: { b: 'b1' }, D2: { b: 'b2' }, D3: { b: '' }, D4: { b: 'b4' } } }, was = J(A), f = (d, w) => J(C.moFelt(VALS, A, d, w));
  assert.deepEqual(f('D1', true), { bm: { b1: 76, b2: 3 } }); assert.deepEqual(f('D1', false), { bm: { b1: 62, b2: 3 } }); assert.deepEqual(f('D2', false), { bm: { b1: 70, b2: 0 } }); assert.deepEqual(f('D4', true).bm.b4, 66, 'a new base’s start');
  for (const d of ['D3', 'D9', 'constructor']) assert.deepEqual(f(d, true), {}); assert.deepEqual(J(C.moFelt({ ...VALS, 'morale.battle': null }, A, 'D1', true)), {}); assert.deepEqual(A, was);
  const src = read('functions/ca-march-due.js'); assert.match(src, /felt = \(n, d, won\) => \(plays\(n\) \? moFelt\(/); assert.match(src, /felt\(u, div, r\.win\)/); assert.match(src, /felt\(foe, dd, !r\.win\)/);
});

/* ── desertion, the rule ── */
test('who leaves: a share of the base’s units, the least experienced first, never the last', () => {
  assert.deepEqual([25, 24.9, 0].map(m => C.moLeave(VALS, m, 100)), [0, 2, 2]); assert.deepEqual([0, 1, 2, 30].map(n => C.moLeave(VALS, 0, n)), [0, 0, 1, 1]); assert.equal(C.moLeave({ ...VALS, 'morale.loss': 1 }, 0, 50), 49);
  const L0 = lay({ D1: { b: 'b1', s: [bat(RIF, 60, 1.5), bat(LAND, 1, 0, { bt: 1 })] }, D2: { b: 'b1', mr: 'm1', s: [bat(RIF, 60)] }, D3: { b: 'b2', s: [bat(RIF, 60)] } }, { b1: [bat(RIF, 2), bat(LAND, 9, 0, { rf: { id: 'r' } })] }), was = J(L0), V = { ...VALS, 'morale.loss': 0.08 }, r = C.moDesert(V, L0, 'b1', 10);
  assert.deepEqual(r.gone, [{ m: RIF, mk: 1, c: 2 }, { m: LAND, mk: 1, c: 1 }, { m: RIF, mk: 1, c: 2 }].reduce((o, x) => { const y = o.find(z => z.m === x.m); if (y) y.c += x.c; else o.push({ ...x }); return o; }, []), 'the reserve’s Green, a division’s Green, then the next');
  assert.deepEqual(r.L.divs.D1.s.map(s => [s.m, s.u]), [[RIF, { 1: 58 }]]); assert.deepEqual(r.L.rs.b1.map(s => s.m), [LAND], 'in refit: out of reach'); assert.deepEqual([J(r.L.divs.D2), J(r.L.divs.D3)], [was.divs.D2, was.divs.D3]); assert.deepEqual(L0, was);
  assert.deepEqual(C.moDesert(VALS, L0, 'b1', 25).gone, []); assert.deepEqual(C.moDesert(VALS, L0, 'nowhere', 0).gone, []);
});

/* ── the server's day ── */
const S0 = [bat(RIF, 60), bat(LAND, 40)];
const ts = ms => ({ toMillis: () => ms });
function world({ reg = REG, rec = {}, own = { cup: { food: 99, oil: 9, iron: 9, q: 1 } }, last = T0, base = {}, bases = {}, slots = S0, rs = {}, army = {}, more = {}, due = 'd1' } = {}) {
  const units = {}; for (const sl of [...slots, ...Object.values(rs).flat()]) units[sl.m] = (units[sl.m] || 0) + sum(sl.u);
  const db = fakeDb({
    'caLedger/nA': L.ledgerNext(L.ledgerEmpty(), Object.entries(units).filter(([, c]) => c).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: 1, o: 'test' }).head,
    'nationp/nA': { j: JSON.stringify(own), t: 1 }, 'caForces/nA/bas/b1': { reg, c: 5, at: 1, lv: 2, nm: 'Fort Ardent', bb: { barracks: { lv: 5 } }, ...base },
    'caForces/nA': { v: 1, t: 1, reg, rv: 3, bm: { b1: 60 }, div: { D1: { b: 'b1', n: 1, at: 1, s: J(slots) } }, rs: J(rs), mo: { t: 1, nx: T0, due }, kd: { n: 5, t: 1, h: 9 }, ...army },
    'caDue/d1': { reg, k: 'morale', at: T0, dep: 1, t: 1, u: 'nA' }, ...more,
  });
  for (const [id, b] of Object.entries(bases)) db.store.set('caForces/nA/bas/' + id, { reg, c: 9, at: 2, lv: 1, nm: id, ...b });
  /* the last save's time, as Firestore gives it: a stand-in timestamp the fake store hands out whole */
  db.store.set('nations/nA', { reg, j: JSON.stringify({ name: 'O', budget: { defence: 8, edu: 92 }, ...rec }), ts: last });
  const wrap = s => (s && s.id === 'nA' && s.ref.path === 'nations/nA' ? { ...s, get: k => (k === 'ts' ? ts(s.get('ts')) : s.get(k)) } : s), run0 = db.runTransaction.bind(db);
  db.runTransaction = f => run0(tx => f({ ...tx, getAll: async (...a) => (await tx.getAll(...a)).map(wrap) }));
  return db;
}
const army = db => db.store.get('caForces/nA'), dues = db => [...db.store.entries()].filter(([p]) => p.startsWith('caDue/')).map(([p, d]) => ({ id: p.slice(6), ...d }));
const entries = db => [...db.store.entries()].filter(([k]) => k.startsWith('caLedger/nA/p/')).flatMap(([, d]) => J(d.e)), count = (db, m) => L.ledgerCount(L.ledgerHead(db.store.get('caLedger/nA')), m, 1);
const run = (db, now = T0, more = {}) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: conf(), ...more });

test('a day of the region: morale moves a step towards what the base’s life adds up to, and the next day is due', async () => {
  const db = world(), r = await run(db), A = army(db), [d] = dues(db);
  assert.deepEqual(r.ev.map(e => [e.k, e.ok, e.r]), [['morale', true, { n: 1 }]]); assert.deepEqual(A.bm, { b1: 65 }); assert.deepEqual(A.mo, { t: T0, nx: T0 + DAY / 4, due: d.id, b: { b1: { g: 75, p: { food: 5, pay: 0, room: 5, furlough: 5, weary: 0 } } } });
  assert.deepEqual([d.k, d.u, d.at, d.reg, dues(db).length], ['morale', 'nA', T0 + DAY / 4, REG, 1]); assert.equal(A.rv, 4); assert.deepEqual([A.kd, A.div.D1.s], [{ n: 5, t: 1, h: 9 }, S0], 'the rest of the record is kept'); assert.equal(entries(db).length, 0);
  for (const m of [70, 75, 75]) { await run(db, army(db).mo.nx); assert.equal(army(db).bm.b1, m); } assert.equal(dues(db).length, 1); assert.deepEqual((await run(db, army(db).mo.nx - 1)).n, 0, 'not before its time');
  /* a day missed is not made up for */
  db.store.set('nations/nA', { ...db.store.get('nations/nA'), ts: T0 + 50 * DAY });
  await run(db, T0 + 50 * DAY); assert.equal(army(db).bm.b1, 75); assert.equal(army(db).mo.nx, T0 + 50 * DAY + DAY / 8);
});
test('hungry, unpaid, crowded, at war and tired of it: each takes its share', async () => {
  const at = async o => { const db = world(o); await run(db, T0, { conf: conf(o.V) }); return army(db).mo.b.b1; };
  assert.equal((await at({ own: {} })).p.food, -30, 'an army in nobody’s books'); assert.equal((await at({ own: { cup: { food: 99, q: 0.5 } } })).p.food, -12.5); assert.equal((await at({ rec: { budget: { edu: 5 } } })).p.pay, -20); assert.equal((await at({ rec: { budget: { defence: 50, edu: 50 } } })).p.pay, 10);
  assert.equal((await at({ base: { bb: {} } })).p.room, -10); assert.equal((await at({ rec: { wwy: 40 } })).p.weary, -10);
  const war = (f, reg = REG, st = 'war') => ({ more: { 'caWars/x': { [f]: 'nA', reg, st } } }); assert.equal((await at(war('a'))).p.furlough, 0); assert.equal((await at(war('d'))).p.furlough, 0); assert.equal((await at(war('d', REG, 'over'))).p.furlough, 5); assert.equal((await at(war('d', REAL))).p.furlough, 5);
  assert.equal((await at({ rec: { wars: { 'npc-x': { t: 5 } } } })).p.furlough, 0, 'a computer nation’s war is one'); assert.equal((await at({ rec: { wars: { 'npc-x': { t: 5 } }, peace: { 'npc-x': 9 } } })).p.furlough, 5); assert.equal((await at({ rec: { wars: { nZ: { t: 5 } } } })).p.furlough, 5, 'a player’s is the server’s to know');
});
test('while nobody plays, the army is fed as its books say it was; one mustered since then is not held against it', async () => {
  const at = async (last, own) => { const db = world({ last, own }); await run(db); return army(db).mo.b.b1.p.food; }, gone = T0 - 49 * H;
  assert.equal(await at(gone, {}), 5, 'no books yet'); assert.equal(await at(T0, {}), -30, 'somebody plays, and there is no bill'); assert.equal(await at(gone, { cup: { food: 0.01, q: 0.5 } }), -12.5, 'hungry when they left'); assert.equal(await at(gone, { cup: { food: 0.01, q: 1 } }), 5, 'an army built since'); assert.ok(await at(T0, { cup: { food: 0.01, q: 1 } }) < 0);
});
test('units desert a base nobody feeds or pays, out of the ledger; more than one base, each its own', async () => {
  const bad = { rec: { budget: { edu: 5 } }, own: {}, base: { bb: {} }, army: { bm: { b1: 20 } } }, db = world(bad); const r = await run(db);
  assert.equal(army(db).bm.b1, 15); assert.deepEqual(r.ev[0].r, { n: 1, left: { b1: 2 } }); assert.deepEqual(entries(db).map(e => [e.k, e.m, e.c, e.o]), [['desert', RIF, 2, 'morale']]); assert.equal(count(db, RIF), 58); assert.equal(count(db, LAND), 40);
  assert.deepEqual(army(db).div.D1.s[0].u, { 1: 58 }); assert.deepEqual(army(db).mo.d, { t: T0, c: { b1: 2 } }); assert.deepEqual(r.pw, ['nA'], 'its Military Power is worked out again');
  assert.ok(![...db.store.keys()].some(k => k.startsWith('caForces/nA/cap/')), 'no loss that counts towards a cap'); assert.deepEqual(L.LEDGER_KINDS.desert.ctr, 'e'); assert.notEqual(L.LEDGER_KINDS.desert.ctr, L.LEDGER_KINDS.lose.ctr);
  await run(db, army(db).mo.nx, {}); assert.equal(army(db).bm.b1, 10); assert.ok(count(db, RIF) < 58);
  /* above the threshold nobody goes, and the last ones to go are remembered */
  const ok = world({ ...bad, army: { bm: { b1: 60 }, mo: { t: 1, nx: T0, due: 'd1', d: { t: 7, c: { b1: 1 } } } } }); await run(ok); assert.equal(entries(ok).length, 0); assert.deepEqual(army(ok).mo.d, { t: 7, c: { b1: 1 } });
});
test('no desertion from a nation nobody played for 48 hours, nor from a base under siege', async () => {
  const bad = { rec: { budget: { edu: 5 } }, own: { cup: { food: 99, q: 0 } }, base: { bb: {} }, army: { bm: { b1: 20 } } }, gone = async o => { const db = world({ ...bad, ...o }); await run(db); assert.equal(army(db).bm.b1, 15, 'its morale falls all the same'); return entries(db).length; };
  assert.equal(await gone({ last: T0 - 48 * H }), 1); assert.equal(await gone({ last: T0 - 48 * H - 1 }), 0, 'real hours, in the Reach as well'); assert.equal(await gone({ base: { bb: {}, sg: { u: 'nB' } } }), 0);
});
test('a day that is nobody’s: a stale event, no base left, no nation, a number not set', async () => {
  const s = world({ due: 'other' }), was = J(army(s)), r = await run(s); assert.deepEqual(r.ev.map(e => [e.ok, e.why]), [[false, 'ca_mo_due']]); assert.deepEqual(army(s), was); assert.equal(dues(s).length, 0);
  const none = world(); none.store.delete('caForces/nA/bas/b1'); assert.deepEqual((await run(none)).ev[0].r, { off: true }); assert.equal(army(none).mo, undefined); assert.equal(dues(none).length, 0);
  const away = world(); away.store.delete('nations/nA'); await run(away); assert.equal(army(away).mo, undefined);
  const unset = world(); await run(unset, T0, { conf: conf({ 'morale.food': null }) }); assert.deepEqual(army(unset).bm, { b1: 60 }); assert.equal(dues(unset).length, 1); assert.equal(army(unset).mo.due, dues(unset)[0].id);
});

/* ── when the days begin ── */
const begin = (db, o) => { const w = []; const mo = U.moraleBegin({ create: (r, d) => { w.push(d); } }, db, { uid: 'nA', reg: REG, parts: OFF, army: {}, now: T0, dueAdd: R.dueAdd, ...o }); return { mo: mo.mo, w }; };
test('the days begin once: with a first base, on Muster Day, with a division’s change; never for a computer nation', () => {
  const db = fakeDb({}), a = begin(db, {}); assert.equal(a.w.length, 1); assert.ok(a.mo.nx >= T0 + DAY / 8 && a.mo.nx <= T0 + DAY / 4, 'in its first day'); assert.equal(a.w[0].k, 'morale'); assert.equal(a.w[0].at, a.mo.nx);
  assert.deepEqual(begin(db, { army: { mo: a.mo } }), { mo: undefined, w: [] }, 'running already'); assert.equal(begin(db, { army: { mo: a.mo }, now: a.mo.nx + DAY / 4 + 1 }).w.length, 1, 'one that was lost begins again'); assert.deepEqual(begin(db, { uid: 'npc-x' }), { mo: undefined, w: [] });
  assert.deepEqual(begin(db, { army: { mo: { b: { b1: { g: 5 } }, d: { t: 1, c: {} } } } }).mo.b, { b1: { g: 5 } });
  const s = Array.from({ length: 400 }, (_, i) => U.moraleSpread('u' + i)); assert.ok(Math.min(...s) >= 0 && Math.max(...s) < 1); for (let k = 0; k < 4; k++) assert.ok(s.filter(x => Math.floor(x * 4) === k).length > 60, 'spread over the day');
  for (const [f, re] of [['ca-bases', /const mo = moraleBegin\(tx, db, \{ uid, reg, parts, army: A1, now, dueAdd \}\);/], ['ca-muster-day', /home \? \{ \.\.\.data, \.\.\.moraleBegin\(/], ['ca-divisions', /bases\.length \? moraleBegin\(/]]) assert.match(read(`functions/${f}.js`), re);
  assert.doesNotMatch(read('functions/ca-npc.js'), /moraleBegin/);
});

/* ── the reserve in and out: readiness ── */
test('units from the reserve have no readiness: a division shares its points out over them', () => {
  assert.equal(Q.rdShare(8, 60, 0, 20), 6); assert.equal(Q.rdShare(8, 60, 8, 20), 8, 'from one as ready'); assert.equal(Q.rdShare(4, 60, 9, 60), 4, 'never more than it had'); assert.equal(Q.rdShare(5, 0, 0, 10), 0); assert.equal(Q.rdShare(5, 10, 0, 0), 5); assert.equal(Q.rdShare(3, 100, 0, 1), 2, 'rounded down');
  /* the long way round is no better than the short one: by way of a division just formed */
  for (let p = 0; p <= 12; p++) for (const [a, c] of [[60, 20], [100, 60], [10, 50]]) assert.equal(Q.rdShare(p, a, 0, c), Math.floor(p * a / (a + c) + 1e-9));
  const src = read('functions/ca-divisions.js'); assert.match(src, /if \(req\.to\.d !== undefined\) readyShared\(was, next, req,/);
});

/* ── what the player reads: the lazy pages on stand-ins for the game ── */
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();
function page({ army: A = {}, units = {}, rate = { food: 100, oil: 50, iron: 60 }, cfg = {}, budget = { defence: 8, edu: 92 }, now = T0, base = {} } = {}) {
  const V = { ...VALS, ...cfg }, mods = {}, b = { window: {}, Date: { now: () => now }, document: { getElementById: () => null } }; vm.createContext(b);
  const G = { S: { nation: { name: 'O', budget }, view: 'cities' }, CDV: { army: A, head: { u: Object.fromEntries(Object.entries(units).map(([m, c]) => [m, { 1: { b: c } }])) }, ui: {}, msg: '', busy: false }, CAB: { mine: [], busy: false }, CAB_LV: ['', 'Outpost', 'Camp', 'Fort', 'Citadel', 'Command Base'], DAY,
    esc: x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'), caCfg: k => V[k], cabMine: () => [{ id: 'b1', nm: 'Fort Ardent', lv: 5, at: 1, bb: {}, ...base }], cabActs: () => true, cabLack: () => [], cabCost: () => '', cabPaid: async () => null, lzMod: n => mods[n] || null, regMs: ms => ms / 4, fmtAmt: x => String(Math.round(x * 10) / 10), fmtWait: ms => Math.round(ms / 6e4) + ' min', fmtTime: String, pol: () => ({}),
    cupRate: () => rate, cupClock: () => 4, onLeave: () => false, render() {}, toast() {}, maxReady: () => 3, READY_BASE: 3, RESERVE_READY: 1, rsFxN: () => ({}), CMR: {}, CRP: {}, MAP: {}, placePhrase: () => '', nameOf: () => '', cmrDue: () => 0 };
  const load = n => { vm.runInContext(read(`game/lazy/${n}.js`), b); mods[n] = b.window.EdictumLazy[n](G); };
  for (const n of ['cadivcore', 'careadycore', 'cacmdcore', 'cacrewcore', 'caupkeepcore', 'cadivs', 'caupkeep']) load(n);
  return { G, mods, U: mods.caupkeep, D: mods.cadivs, sec: () => text(mods.caupkeep.section()), base: () => text(mods.caupkeep.baseLine('b1')) };
}
const DIV = (s, more = {}) => ({ D1: { b: 'b1', n: 1, at: 1, s, ...more } });
test('the section Upkeep: what the army uses a real day, how many are in reserve, what is short, and nothing when there is no army', () => {
  const units = { [RIF]: 60, [LAND]: 40 }, g = page({ units, army: { div: DIV([bat(RIF, 60)]), rs: { b1: [bat(LAND, 40)] } } }), B = bill(lay(DIV([bat(RIF, 60)]), { b1: [bat(LAND, 40)] })), f = x => String(Math.round(x * 40) / 10);
  assert.deepEqual(J(g.U.bill()), J(B), 'the server’s own sum'); assert.ok(g.sec().includes(`${f(B.food)} food, ${f(B.oil)} oil and ${f(B.iron)} iron a day for 100 units, 40 of them in reserve.`), g.sec()); assert.match(g.sec(), /costs 25% of it and has no readiness/); assert.doesNotMatch(g.sec(), /too little|costs more a unit/);
  const short = page({ units, army: { div: DIV([bat(RIF, 60), bat(LAND, 40)]) }, rate: { food: 1, oil: 0, iron: 90 } }); assert.match(short.sec(), /Your stock gains too little food and oil for your army\. Your soldiers get [\d.]+% of the food they need, and that costs their bases morale\. Make or buy more of it, or put units in reserve\./);
  const big = page({ units: { [RIF]: 1200 }, army: { div: DIV([bat(RIF, 1200)]) }, cfg: { 'battalion.max': [2000, 40, 30, 1, 1] } }); assert.match(big.sec(), /An army of more than 300 units costs more a unit: yours costs 100% more\./);
  assert.match(page({ units: { [RIF]: 3 } }).sec(), /for 3 units, all in reserve\./); assert.match(page().sec(), /You have no units, so nothing to keep up\./); assert.match(page({ units, cfg: { 'upkeep.food': null } }).sec(), /Upkeep is not charged yet\./);
  const wait = page({ units }); wait.G.CDV.army = null; assert.equal(wait.U.bill(), undefined); assert.match(wait.sec(), /Counting what your army uses…/);
});
test('a base’s morale on its card: before its first day, on the way, steady, very low, and units gone', () => {
  const units = { [RIF]: 60 }, div = DIV([bat(RIF, 60)]), P = { food: 5, pay: -10, room: -10, furlough: 5, weary: 0 }, at = (A, o = {}) => page({ units, army: { div, ...A }, ...o }).base();
  assert.match(at({}), /^Morale 60 of 100 It starts to move with the next change to your divisions\.$/); assert.match(at({ mo: { t: T0, nx: T0 + 36e5, due: 'x' } }), /worked out for the first time in 60 min\./);
  const t = at({ bm: { b1: 80 }, mo: { t: T0, nx: T0 + 36e5, due: 'x', b: { b1: { g: 50, p: P } } } }); assert.match(t, /^Morale 80 of 100 · its divisions fight 5% better · falling towards 50 What makes its morale It starts from 60 Food \+5 fully fed Pay −10 defence has 8% of the budget; 8% pays your soldiers in full Room −10 [^+−]*Furlough \+5 soldiers go home in turns while you are at peace War weariness \+0 none It moves by 5 a day at most, next in 60 min\. A battle won adds 6 at once, and one lost takes 8\.$/);
  assert.match(at({ bm: { b1: 50 }, mo: { t: T0, nx: T0 + 1, due: 'x', b: { b1: { g: 50, p: P } } } }), /fight 2\.5% worse · steady|fight 2\.[45]% worse · steady/);
  assert.match(at({ bm: { b1: 20 }, mo: { t: T0, nx: T0 + 1, due: 'x', b: { b1: { g: 5, p: P } } } }), /Morale is very low\. Under 25, 2% of a base’s units desert it a day\./);
  const gone = d => at({ bm: { b1: 20 }, mo: { t: T0, nx: T0 + 1, due: 'x', b: { b1: { g: 5, p: P } }, d } }); assert.match(gone({ t: T0 - 36e5, c: { b1: 1 } }), /1 unit has deserted this base\. Soldiers leave while its morale is under 25\./); assert.doesNotMatch(gone({ t: T0 - DAY, c: { b1: 1 } }), /deserted/, 'not for ever');
  assert.equal(at({}, { cfg: { 'morale.food': null } }), ''); assert.equal(page({ units }).U.baseLine('b9'), '');
});
test('before units are called up, the page says what is left of the division’s readiness: what the server makes of it', () => {
  const units = { [RIF]: 90 }, rd = { gr: 5, p: 8, t: T0 }, g = page({ units, army: { div: DIV([bat(RIF, 60)], { rd }), rs: { b1: [bat(RIF, 30)] } } }), L0 = g.D.layout();
  assert.equal(g.D.joinNote(L0, { b: 'b1', i: 0 }, { d: 'D1' }, 30), 'Units from the reserve have no readiness: the 1st Division goes from 8 points to 5, and gains them back in time.'); assert.equal(Q.rdShare(8, 60, 0, 30), 5);
  assert.equal(g.D.joinNote(L0, { d: 'D1', i: 0 }, { b: 'b1' }, 30), '', 'into the reserve'); const none = page({ units, army: { div: DIV([bat(RIF, 60)], { rd: { gr: 1, p: 0, t: T0 } }), rs: { b1: [bat(RIF, 30)] } } }); assert.equal(none.D.joinNote(none.D.layout(), { b: 'b1', i: 0 }, { d: 'D1' }, 30), '', 'nothing to lose');
  const two = page({ units: { [RIF]: 100 }, army: { div: { ...DIV([bat(RIF, 60)], { rd }), D2: { b: 'b1', n: 2, at: 1, rd: { gr: 1, p: 1, t: T0 }, s: [bat(RIF, 40)] } } } }); assert.match(two.D.joinNote(two.D.layout(), { d: 'D2', i: 0 }, { d: 'D1' }, 40), /^These units are less ready: the 1st Division goes from 8 points to 5,/);
  assert.match(text(g.D.section()), /Reserve 25% of the upkeep, no readiness/); g.G.CDV.ui = { dis: 'D1' }; assert.match(text(g.D.section()), /Its battalions go back to the reserve, with no readiness\./);
});

test('the room of a base’s Barracks blocks in words, once the crews’ page is in', () => {
  const P = { food: 5, pay: 0, room: -10, furlough: 5, weary: 0 }, see = room => { const g = page({ units: { [RIF]: 60 }, army: { div: DIV([bat(RIF, 60)]), bm: { b1: 60 }, mo: { t: T0, nx: T0 + 1, due: 'x', b: { b1: { g: 60, p: P } } } } }); g.mods.cacrews = { army: () => ({ bases: { b1: { soldiers: 48000 } } }), roomOf: () => room }; return g.base(); };
  assert.match(see(0), /Room −10 no Barracks blocks, and 48,000 soldiers here/); assert.match(see(20000), /Barracks blocks for 20,000, and 48,000 soldiers here/);
});

/* ── dark, the registries, the config, the docs ── */
test('dark: in a real region nothing begins and nothing runs while the switch is off; on its own clock when it is on', async () => {
  const db = fakeDb({}); assert.throws(() => begin(db, { reg: REAL }), e => code(e) === 'ca_off'); const on = begin(db, { reg: REAL, parts: ON }); assert.ok(on.mo.nx >= T0 + DAY / 2 && on.mo.nx <= T0 + DAY);
  const w = world({ reg: REAL }), was = J([...w.store.entries()]); await assert.rejects(R.resolveRun(w, REAL, { now: T0, by: 'test', parts: OFF, conf: conf() }), e => code(e) === 'ca_off'); assert.deepEqual(J([...w.store.entries()]), was);
  const live = world({ reg: REAL }); await R.resolveRun(live, REAL, { now: T0, by: 'test', parts: ON, conf: conf() }); assert.equal(army(live).mo.nx, T0 + DAY);
  const part = read('game/parts/js/2027-01-07-ca-upkeep.js'); assert.match(part, /cupHeld=n=>n&&!n\.npc&&n\.cup&&typeof n\.cup==='object'&&caHere\('ca1'\)/); assert.ok((part.match(/caHere\('ca1'\)/g) || []).length >= 4); for (const f of ['game/lazy/caupkeep.js', 'game/parts/js/2027-01-07-ca-upkeep.js']) assert.match(read(f), /data-ca="ca1"/);
});
test('the copies, the kinds and the config', () => {
  assert.equal(read(LAZY), lazyNow(), `${LAZY} is not current: run node tools/ca-upkeep-lazy.mjs`); assert.equal(R.RES_KINDS.morale, U.MORALE_DUE); assert.deepEqual(J(L.LEDGER_KINDS.desert), { type: 'unit', ctr: 'e', n: 'deserted' });
  const E = CFG.entries, keys = [...C.UP_KEYS, ...C.MO_KEYS]; assert.deepEqual(Object.keys(E).filter(k => /^(upkeep|morale)\./.test(k)).sort(), [...keys].sort());
  for (const k of keys) { assert.equal(E[k].part, 'ca1'); assert.equal(E[k].issue, 804); assert.equal(valueError(E[k], E[k].def), '', k); assert.ok(!E[k].secret, k); } assert.ok(C.upReady(VALS) && C.moReady(VALS));
  assert.equal(E['morale.played'].def, 48); for (const k of keys) assert.ok(!(C.upReady({ ...VALS, [k]: null }) && C.moReady({ ...VALS, [k]: null })), k + ' is needed');
});
test('the docs name every number, the record’s fields, the due event and the ledger’s kind', () => {
  const doc = read('docs/ca-upkeep.md'); for (const s of ['bm', 'mo', 'cup', 'nationp', 'moraleBegin', 'MORALE_DUE', 'desert', 'rdShare', ...C.UP_KEYS, ...C.MO_KEYS]) assert.ok(doc.includes(s), 'docs/ca-upkeep.md names ' + s);
  for (const [f, s] of [['ca-resolver', 'MORALE_DUE'], ['ca-ledger', '`desert`'], ['ca-forces', 'ca-upkeep.md'], ['ca-divisions', 'ca-upkeep.md'], ['ca-strength', 'ca-upkeep.md'], ['ca-readiness', 'rdShare'], ['ca-manpower', 'ca-upkeep.md'], ['ca-base-buildings', 'ca-upkeep.md'], ['ca-sieges', 'ca-upkeep.md'], ['ca-caps', 'ca-upkeep.md'], ['game-source', 'caupkeepcore']]) assert.ok(read(`docs/${f}.md`).includes(s), `docs/${f}.md: ${s}`);
});
