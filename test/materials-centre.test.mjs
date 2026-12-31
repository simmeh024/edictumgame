// The Materials Laboratory (game/parts/js/2026-12-31-materials-centre.js; docs/materials-centre.md): materials turned into
// Research Credits, in three tiers, with gold on its price from the start, a daily limit, a standing order, a switch that
// takes three days to start again, and the Grand Experiment. The part runs here in a sandbox, over stand-ins for what it
// wraps; the server's half (functions/research-rules.js) runs as it is; its wiring into the game is read from the source.
//   node --test test/materials-centre.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import * as R from '../functions/research-rules.js';

const read = f => fs.readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8');
const PART = '2026-12-31-materials-centre.js', SRC = read(PART), GAME = gameSource();
const NOW = Date.now(), DAY = 864e5, RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const copy = v => JSON.parse(JSON.stringify(v)), near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const each = v => Object.fromEntries(RES.map(r => [r, v]));

/* the part in a sandbox. W is the nation's world: income a day, the storage limit, gold bars dug a day, the laboratory */
function load(W = {}) {
  W = Object.assign({ rates: each(0), cap: 1e6, dig: 0, lab: true, held: true }, W);
  const num0 = v => typeof v === 'number' && isFinite(v) ? v : 0;
  const c = {
    window: { EDICTUM_PROBE() {} }, document: { addEventListener() {} }, requestAnimationFrame() {}, console, W,
    DAY, RES, START_STOCK: each(0), CX_UG_MAX: 5, OBS: null, PV: null, S: { nation: null }, RSU: {},
    BUILDINGS: {}, BTIER: {}, MILESTONES: [{ p: 75, b: [] }, { p: 100, b: ['lunar'] }], DC_GLYPH: {}, BLD_ICO: {}, RARE_FN: { gold: {} }, RS_REC_K: { b: ['b'] },
    COMMIT_HOOKS: [], NORM_HOOKS: [], num0, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), clone: copy,
    bldProblemX: () => null, bldRowNote: () => '', nbUgLine: () => '', tierHelp: () => '', rsRecWords: () => null,
    cxBldExtras: b => ({ uu: b.uu, tu: b.tu, uq: b.uq }),
    cxTier: (b, t) => b.tu && b.tu.d <= t ? { t: b.tu.l, ln: b.tu.ln } : { t: b.tr || 1, ln: b.ln || '' },
    cxUps: (b, t) => b.tu && b.tu.d <= t ? 0 : b.uu && b.uu.d <= t ? b.uu.u : b.ug || 0,
    bTier: (k, t) => (c.BTIER[k] || {})[t] || null,
    bTierLineKey(k, t, ln) { const L = c.BTIER[k][t].lines; return Object.hasOwn(L, ln) ? ln : Object.keys(L)[0]; },
    gdTerr: () => ({ T: { owner: { 7: W.held ? 0 : 1 } }, mi: 0 }),
    goldNow: (n, t) => n.au ? n.au.v + W.dig * Math.max(0, t - n.au.t) / DAY : 0, goldRate: () => W.dig,
    stockRates: () => ({ ...W.rates }), stockCap: () => W.cap,
    stockNow(n, t) { t = t || Date.now(); const o = {}; for (const r of RES) { const s = n.stock[r] || 0; o[r] = s < W.cap ? Math.min(W.cap, s + W.rates[r] * (t - n.stockAt) / DAY) : s; } return o; },
    rsActive: () => W.lab, rsOf: n => n.nrp || null, rsNow: () => Date.now(), rsIdleWhy: () => 'idle',
    rsBal: n => n.nrp.re - n.nrp.rs, rsAccrue: () => 0, rsLog() {}, regMs: ms => ms, fmtDur: ms => Math.round(ms / 36e5) + ' h',
    rareAdd(n, r, v) { n._rare = n._rare || {}; n._rare[r] = (n._rare[r] || 0) + v; },
    tierGoldShort: (n, g, t) => { const h = c.goldNow(n, t || Date.now()); return h + 1e-9 < g ? Math.ceil(g - h) : 0; },
    lacking: (cost, st) => RES.filter(r => cost[r] && st[r] + 1e-6 < cost[r]).map(r => Math.ceil(cost[r] - st[r]) + ' ' + r),
    costText: q => RES.filter(r => q[r]).map(r => q[r] + ' ' + r).join(', '), list: a => a.join(' and '), tierA: s => 'a ' + s,
    cxPay(n, st, cost, now) { for (const r of RES) st[r] -= cost[r] || 0; n.stock = st; n.stockAt = now; n._stockSet = true; },
    wrFzAt: (n, t) => W.fell ? Math.min(W.fell, t) : t, bGold: k => c.BUILDINGS[k].gold || 0, buildProblem() {}, startBuild() {}, cancelBuild() {}, territory() {}, myId: () => 'me',
    toast(s) { c.said = s; }, render() {}, go() {}, said: '',
    NOTIF_K: {}, NOTIF_SOURCES: [], notifItems: () => ({ pin: [], ev: [] }), ALM: { fired: [] }, ALM_KINDS: [], ALM_SOURCES: [], almE: (k, at, sc, go, t, l, o) => Object.assign({ k, at, sc, go, t, l: l || '' }, o || {}),
    fmt0: v => String(Math.round(v)), resName: r => r, fmtDate: t => new Date(t).toISOString().slice(0, 10), fmtTime: t => new Date(t).toISOString().slice(11, 16)
  };
  /* a save, as commit() makes one: the stockpile as it is now, then the hooks (this part's comes first), then the gold's */
  c.commit = (n, now = Date.now()) => {
    const old = c.S.nation;
    if (n._stockSet) delete n._stockSet; else { n.stock = c.stockNow(old, now); n.stockAt = now; }
    c.notes = c.COMMIT_HOOKS.flatMap(h => h(n, old, now) || []);
    n.au = { v: Math.max(0, old.au.v + W.dig * (now - old.au.t) / DAY + ((n._rare || {}).gold || 0)), t: now }; delete n._rare;
    c.S.nation = n; return n;
  };
  vm.createContext(c);
  vm.runInContext(SRC, c, { filename: PART });
  /* the part's constants, which a script's const keeps off the context; what it wraps is on the context already */
  const P = c.window.EDICTUM_PROBE.MTC(); for (const k of ['MTC', 'MTC_K', 'mtcCap', 'mtcPrice', 'almEvents']) c[k] = P[k];
  return c;
}
/* a nation with one, built long ago, last saved `ago` days before NOW */
const lab = (o = {}) => Object.assign({ k: 'matlab', s: NOW - 90 * DAY, d: NOW - 89 * DAY }, o);
const nation = (b, mtc, o = {}) => Object.assign({ name: 'Ledgermark', stock: each(10000), stockAt: NOW - 2 * DAY, au: { v: 100, t: NOW - 2 * DAY }, nrp: { i: NOW - 200 * DAY, re: 50, rs: 0 }, cities: [{ id: 'a', c: 7, b: [b] }], mtc }, o);

test('three tiers by the names the owner gave, one per nation, in the Wealth group, from 100 million people', () => {
  const c = load(), B = c.BUILDINGS.matlab, T = c.BTIER.matlab;
  assert.deepEqual([B.n, T[2].n, T[3].n], ['Materials Laboratory', 'Materials Institute', 'National Materials Centre']);
  assert.equal(B.c, 'wealth'); assert.equal(B.one, 1); assert.equal(B.ugx, 1, 'its upgrades do their own thing');
  assert.deepEqual(copy(B.needB), ['university']);
  assert.ok(c.MILESTONES[1].b.includes('matlab') && c.MILESTONES[1].b.includes('lunar'));
  assert.deepEqual(Object.keys(T[2].lines), ['bulk', 'fine']); assert.deepEqual(Object.keys(T[3].lines), ['perpetual', 'grand']);
  assert.ok(c.DC_GLYPH.matlab && c.BLD_ICO.matlab);
  for (const t of [2, 3]) for (const L of Object.values(T[t].lines)) assert.equal(L.full, `${T[t].n}: ${L.n}`, 'the tier\'s name shows on the building');
});

test('the price: gold from tier I on, 297 bars for the whole climb, and the materials the owner saw', () => {
  const c = load(), B = c.BUILDINGS.matlab, T = c.BTIER.matlab, sum = a => a.reduce((x, y) => x + y, 0);
  assert.deepEqual([B.gold, T[2].gold, T[3].gold], [10, 20, 40]);
  assert.deepEqual([sum(B.ugg), sum(T[2].ugg), sum(T[3].ugg)], [30, 61, 136]);
  assert.equal(B.gold + T[2].gold + T[3].gold + sum(B.ugg) + sum(T[2].ugg) + sum(T[3].ugg), 297);
  const paid = vm.runInNewContext(GAME.match(/\nfunction bMaterialCost\(c\)\{.*\}/)[0] + ';bMaterialCost')(B.cost);
  assert.deepEqual(copy(paid), { timber: 1000, iron: 600, oil: 400, goods: 600 });
  assert.equal(T[2].fix, 1); assert.deepEqual(copy(T[2].cost), { food: 2500, iron: 1500, oil: 1000, goods: 1500 });
  assert.equal(T[3].fix, 1); assert.deepEqual(copy(T[3].cost), { food: 4000, iron: 2500, oil: 2000, goods: 3000 });
});

test('a credit\'s price by tier and line, and the daily limit', () => {
  const c = load();
  assert.deepEqual(copy(c.mtcPrice(1)), { food: 300, timber: 400, iron: 200, oil: 100, goods: 150 });
  assert.deepEqual(copy(c.mtcPrice(2, 'bulk')), { food: 180, timber: 240, iron: 160, oil: 80, goods: 120 });
  assert.deepEqual(copy(c.mtcPrice(2, 'fine')), { food: 240, timber: 320, iron: 120, oil: 60, goods: 90 });
  assert.deepEqual(copy(c.mtcPrice(3, 'fine')), { food: 180, timber: 240, iron: 90, oil: 45, goods: 67.5 }, 'tier III keeps its tier II line');
  assert.deepEqual([c.mtcCap(1, 0), c.mtcCap(1, 5), c.mtcCap(2, 0), c.mtcCap(2, 5), c.mtcCap(3, 0), c.mtcCap(3, 5), c.mtcCap(3, 5, 'perpetual'), c.mtcCap(3, 5, 'grand')], [3, 6, 8, 14, 18, 30, 40, 30]);
});

test('the order runs from the last save: credits made, materials and gold used', () => {
  const c = load({ rates: each(1000) }), n = nation(lab(), { o: { timber: 2, oil: 1 } }), r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.c, 6) && near(r.g, 0.3) && near(r.use.timber, 1600) && near(r.use.oil, 200 + 80) && near(r.use.goods, 120) && near(r.use.food, 0), JSON.stringify(r));
  assert.ok(near(r.rate, 3) && near(r.day.timber, 800) && r.why === '');
  assert.ok(near(c.stockNow(n, NOW).timber, 10000 + 2000 - 1600)); assert.ok(near(c.goldNow(n, NOW), 99.7));
  assert.equal(c.stockFlow(n, NOW).timber, 200);
});

test('an order above the limit is cut to it, every material alike; a lone tier I makes 3 a day at most', () => {
  const c = load(), n = nation(lab(), { o: { timber: 9, oil: 3 } }, { stock: each(1e5) }), r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.c, 6) && near(r.rc.timber, 2.25) && near(r.rc.oil, 0.75));
});

test('the least kept in store is never touched; at it, only what comes in is used', () => {
  let c = load(), n = nation(lab(), { o: { timber: 3 }, k: { timber: 9400 } }), r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.use.timber, 600) && near(r.c, 1.5) && r.rate === 0 && r.why === 'store', JSON.stringify(r));
  c = load({ rates: each(200) }); r = c.mtcRun(n, n.stockAt, NOW);
  /* 600 above the least at 1,000 a day net, then 200 a day as it comes in: 0.6 day at 3, 1.4 at half a credit */
  assert.ok(near(r.c, 0.6 * 3 + 1.4 * 0.5) && near(r.rate, 0.5) && near(c.stockNow(n, NOW).timber, 9400), JSON.stringify(r));
  n = nation(lab(), { o: { timber: 3 }, k: { timber: 10200 } }); r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.c, 0.5), 'under its least, it waits until the store is back up: a day of 200, then a day at half a credit');
});

test('a full store: what would have been lost at the storage limit goes in first', () => {
  const c = load({ rates: each(900), cap: 10000 }), n = nation(lab(), { o: { goods: 3 } }), r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.c, 6) && near(r.use.goods, 0), '450 a day out of 900 that had no room'); assert.ok(near(c.stockNow(n, NOW).goods, 10000));
  const over = nation(lab(), { o: { goods: 3 } }, { stock: each(12000) });
  assert.ok(near(c.stockNow(over, NOW).goods, 12000 - 2 * 510), 'above the limit nothing comes in, and the works draw it down, 450 for the order and 60 to run');
});

test('out of gold it stops, or works as fast as gold comes in', () => {
  let c = load(), n = nation(lab(), { o: { timber: 3 } }, { au: { v: 0.15, t: NOW - 2 * DAY } }), r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.c, 3) && near(r.g, 0.15) && r.why === 'gold' && near(c.goldNow(n, NOW), 0), JSON.stringify(r));
  c = load({ dig: 0.05 }); n = nation(lab(), { o: { timber: 3 } }, { au: { v: 0, t: NOW - 2 * DAY } }); r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.c, 2, 1e-4) && near(r.rate, 1, 1e-4) && r.why === 'slow', JSON.stringify(r));
});

test('an upgrade or a retool finished on the way counts from then', () => {
  const c = load(), at = NOW - DAY;
  let n = nation(lab({ ug: 4, uu: { u: 5, s: at - DAY, d: at } }), { o: { timber: 9 } }, { stock: each(1e5) });
  assert.ok(near(c.mtcRun(n, n.stockAt, NOW).c, 5.4 + 6));
  n = nation(lab({ ug: 5, tu: { l: 2, ln: 'bulk', s: at - DAY, d: at } }), { o: { timber: 20 } }, { stock: each(1e5) });
  const r = c.mtcRun(n, n.stockAt, NOW);
  assert.ok(near(r.c, 6 + 8) && near(r.use.timber, 6 * 400 + 8 * 240), JSON.stringify(r));
});

test('nothing is made while it is built, off, without an order, without a laboratory at work or in other hands', () => {
  const o = { o: { timber: 3 } }, why = (c, n) => { const r = c.mtcRun(n, n.stockAt, NOW); assert.equal(r.c, 0); return r.why; };
  assert.equal(why(load(), nation(lab({ d: NOW + DAY }), o)), 'build'); assert.equal(why(load(), nation(lab(), { ...o, off: NOW - 3 * DAY })), 'off');
  assert.equal(why(load(), nation(lab(), { ...o, off: NOW - 3 * DAY, on: NOW + DAY })), 'wait'); assert.equal(why(load(), nation(lab(), undefined)), 'order');
  assert.equal(why(load({ lab: false }), nation(lab(), o)), 'lab'); assert.equal(why(load({ held: false }), nation(lab(), o)), 'lost');
  const c = load(), n = nation(lab(), { ...o, off: NOW - 5 * DAY, on: NOW - DAY });
  assert.ok(near(c.mtcRun(n, n.stockAt, NOW).c, 3), 'one that starts again on the way makes credits from then');
});

test('a fallen nation stands still: nothing is made after its fall', () => {
  const c = load({ fell: NOW - DAY }), n = nation(lab(), { o: { timber: 3 } }); assert.ok(near(c.mtcRun(n, n.stockAt, NOW).c, 3));
  const old = load({ fell: NOW - 9 * DAY }); assert.equal(old.mtcRun(n, n.stockAt, NOW).c, 0);
});

test('off at once, on again after three days, and the start can be called off', () => {
  const c = load(); c.S.nation = nation(lab(), { o: { timber: 3 } });
  c.mtcTurn('off'); assert.ok(c.S.nation.mtc.off >= NOW && !c.S.nation.mtc.on); assert.ok(near(c.S.nation.nrp.re, 56, 0.011), 'what it made until then is kept');
  c.mtcTurn('on'); const m = c.S.nation.mtc; assert.ok(Math.abs(m.on - Date.now() - 3 * DAY) < 5000); assert.equal(c.mtcSwitch(m, m.on - 1), 'wait'); assert.equal(c.mtcSwitch(m, m.on), 'on');
  c.mtcTurn('stop'); assert.equal(c.mtcSwitch(c.S.nation.mtc, Date.now() + 9 * DAY), 'off');
  c.mtcTurn('on'); const again = c.S.nation, late = again.mtc.on + DAY; c.commit(copy(again), late);
  assert.ok(!c.S.nation.mtc.off && !c.S.nation.mtc.on && /running again/.test(c.notes.join())); assert.ok(near(c.S.nation.nrp.re - again.nrp.re, 3, 0.011));
});

test('lengths of time are told in days', () => {
  const c = load(), f = c.window.EDICTUM_PROBE.MTC().mtcFor, h = 36e5;
  assert.deepEqual([f(3 * DAY), f(3 * DAY - 500), f(2 * DAY + 5 * h), f(7 * DAY - 20 * 60e3), f(30 * h)], ['3 days', '3 days', '2 days 5 h', '7 days', '30 h']);
});

test('every save counts what was made once: many small saves come to the same as one', () => {
  const run = k => { const c = load({ rates: each(500), dig: 0.5 }); c.S.nation = nation(lab({ ug: 3 }), { o: { timber: 2.4, iron: 1.1 } }); for (let j = 1; j <= k; j++) c.commit(copy(c.S.nation), NOW - 2 * DAY + 2 * DAY * j / k); return c.S.nation; };
  const a = run(1), b = run(997);
  assert.ok(near(a.nrp.re, 57, 0.011) && near(b.nrp.re, a.nrp.re, 0.011), `${a.nrp.re} ${b.nrp.re}`);
  assert.ok(near(b.stock.timber, a.stock.timber, 0.5) && near(b.au.v, a.au.v, 0.002)); assert.ok(near(a.mtc.t, 7, 0.011) && near(b.mtc.t, 7, 0.011));
});

test('credits spent between saves: rsBal shows them, rsAccrue puts them in, and the save does not count them again', () => {
  const c = load(), n0 = nation(lab(), { o: { timber: 3 } }); c.S.nation = n0;
  const bal = vm.runInContext('rsBal', c), acc = vm.runInContext('rsAccrue', c); assert.ok(near(bal(n0, NOW), 56, 0.011));
  const n = copy(n0); acc(n, NOW); assert.ok(near(n.nrp.re, 56, 0.011) && near(bal(n, NOW), 56, 0.011)); acc(n, NOW); assert.ok(near(n.nrp.re, 56, 0.011), 'twice adds nothing');
  c.commit(n, NOW); assert.ok(near(c.S.nation.nrp.re, 56, 0.011)); assert.ok(!('_mtc' in c.S.nation)); assert.ok(near(c.S.nation.au.v, 99.7, 0.001));
});

test('the Grand Experiment: 100 credits for 10 bars and the order\'s mix, once a week, never below the least kept', () => {
  const c = load(), b = lab({ tr: 3, ln: 'grand', l2: 'fine' });
  c.S.nation = nation(b, { o: { timber: 15, goods: 5 } }, { stock: each(30000), stockAt: Date.now(), au: { v: 100, t: Date.now() } });
  assert.deepEqual(copy(c.mtcGrandCost(c.S.nation, NOW).c), { timber: 75 * 240, goods: Math.ceil(25 * 67.5) });
  c.mtcGrand(); const n = c.S.nation; assert.match(c.said, /success/); assert.ok(near(n.nrp.re, 150, 0.011) && near(n.stock.timber, 12000, 1) && near(n.au.v, 90, 0.01) && n.mtc.x > 0);
  c.mtcGrand(); assert.match(c.said, /next one can begin in/); assert.ok(near(c.S.nation.nrp.re, 150, 0.011));
  const keep = nation(b, { o: { timber: 15 }, k: { timber: 8000 } }, { stock: each(30000), stockAt: NOW }); assert.match(c.mtcGrandWhy(keep, NOW), /You need 2000 timber more, above the least you keep/);
  assert.match(c.mtcGrandWhy(nation(lab({ tr: 3, ln: 'perpetual' }), { o: { timber: 5 } }), NOW), /Only a National Materials Centre/);
});

test('the record\'s field is cleaned as it loads', () => {
  const c = load(), n = {}; c.NORM_HOOKS[0](n, { mtc: { o: { timber: 2.34, gold: 4, iron: -1, oil: 'x' }, k: { food: 12.6 }, on: 5, au: 1, a: 1, s: 7, w: 8, x: 9, f: 0.004, t: 12.345, z: 1 } });
  assert.deepEqual(copy(n.mtc), { o: { timber: 2.34 }, k: { food: 13 }, a: 1, s: 7, w: 8, x: 9, f: 0.004, t: 12.35 });
  c.NORM_HOOKS[0](n, { mtc: { a: 1, s: 7, off: 9, on: 'x', au: 1, w: 8 } }); assert.deepEqual(copy(n.mtc), { s: 7, off: 9, au: 1 }, 'the whole limit needs an order, and nothing is short while it is off');
  for (const bad of [null, [], 'x', {}]) { const m = {}; c.NORM_HOOKS[0](m, { mtc: bad }); assert.ok(!('mtc' in m)); }
});

/* ── the running costs (R1, R2, R3, R6, R9, R11 and R13 of the owner's list) ── */
const T0 = NOW - 2 * DAY;
test('what it costs a day to run, by tier, and a tenth more with each upgrade', () => {
  const c = load(), need = c.window.EDICTUM_PROBE.MTC().mtcNeed;
  assert.deepEqual([need(1, 0), need(2, 0), need(3, 0)].map(copy), [{ goods: 60, oil: 40 }, { goods: 150, oil: 100, food: 150 }, { goods: 400, oil: 300, food: 300 }]);
  assert.deepEqual([need(1, 1), need(1, 5), need(2, 5), need(3, 5)].map(copy), [{ goods: 66, oil: 44 }, { goods: 90, oil: 60 }, { goods: 225, oil: 150, food: 225 }, { goods: 600, oil: 450, food: 450 }]);
  assert.match(c.BUILDINGS.matlab.d, /Running it takes 60 goods and 40 oil a day, 10% more with each upgrade, as long as it is on\./);
  for (const t of [2, 3]) for (const L of Object.values(c.BTIER.matlab[t].lines)) assert.match(L.d, t === 2 ? /Running it takes 150 goods and 100 oil and 150 food a day/ : /Running it takes 400 goods and 300 oil and 300 food a day/);
});

test('they are paid with an empty order too, from the first order on, and not while it is off', () => {
  const c = load(), use = m => { const n = nation(lab(), m), r = c.mtcRun(n, n.stockAt, NOW); return [r.use.goods || 0, r.use.oil || 0, r.c]; };
  assert.deepEqual(use(undefined), [0, 0, 0], 'never given an order: it waits, and costs nothing'); assert.deepEqual(use({ s: T0 }), [120, 80, 0], 'an empty order');
  assert.deepEqual(use({ s: T0, off: T0 }), [0, 0, 0]); assert.deepEqual(use({ s: T0, off: T0 - 2 * DAY, on: NOW - DAY / 2 }), [30, 20, 0], 'from the restart on');
  const n = nation(lab(), { s: T0 }); assert.equal(c.stockNow(n, NOW).goods, 9880); assert.equal(c.stockFlow(n, NOW).goods, -60);
  assert.equal(c.mtcRun(nation(lab({ d: NOW - DAY }), { s: T0 }), T0, NOW).use.goods, 60, 'and only once it stands');
});

test('they come before the order, and out of what is always kept', () => {
  let c = load({ rates: { ...each(0), goods: 100 } }), n = nation(lab(), { o: { goods: 3 }, k: { goods: 10000 }, s: T0 }), r = c.mtcRun(n, T0, NOW);
  assert.ok(near(r.pay.goods, 60) && near(r.day.goods, 100) && near(r.c, 2 * 40 / 150), 'of 100 a day that come in, 60 run it and 40 go into the order: ' + JSON.stringify(r));
  c = load(); n = nation(lab(), { o: { goods: 3 }, k: { goods: 10000 }, s: T0 }); r = c.mtcRun(n, T0, NOW); assert.ok(near(r.c, 0) && near(r.use.goods, 120), 'the least kept holds back the order, not the running costs');
});

test('not enough in store: half speed for two days, then it turns itself off', () => {
  const at = days => { const c = load(), n = nation(lab(), { o: { timber: 3 }, s: T0 }, { stock: { ...each(10000), goods: 30 } }); return c.mtcRun(n, T0, T0 + days * DAY); };
  let r = at(0.4); assert.ok(near(r.c, 1.2) && r.w === 0 && r.why === '');
  r = at(2); assert.ok(near(r.c, 1.5 + 1.5 * 1.5) && near(r.rate, 1.5) && r.why === 'short' && near(r.w, T0 + DAY / 2, 2) && !r.off, JSON.stringify(r)); assert.deepEqual(copy(r.lk), ['goods']); assert.ok(near(r.use.goods, 30) && near(r.use.oil, 80), 'what there is, is still paid');
  r = at(9); assert.ok(near(r.off, T0 + 2.5 * DAY, 2) && r.why === 'off' && r.rate === 0 && near(r.c, 1.5 + 2 * 1.5) && near(r.use.oil, 100, 0.01), JSON.stringify(r));
  const c = load({ rates: { ...each(0), goods: 50 } }), m = nation(lab(), { o: { timber: 3 }, s: T0 }, { stock: { ...each(10000), goods: 5 } }); r = c.mtcRun(m, T0, T0 + 4 * DAY);
  assert.ok(near(r.off, T0 + 2.5 * DAY, 2) && near(r.use.goods, 30 + 100, 0.01) && near(c.stockNow(m, T0 + 4 * DAY).goods, 75, 0.01), 'off, what comes in stays in store again');
});

test('income that covers them never runs it short, however little is in store', () => {
  const c = load({ rates: { ...each(0), goods: 60, oil: 40 } }), n = nation(lab(), { o: { timber: 3 }, s: T0 }, { stock: { ...each(0), timber: 9000 } }), r = c.mtcRun(n, T0, NOW); assert.ok(near(r.c, 6) && !r.w && !r.off);
});

test('a handful does not start the two days over; a day\'s worth does', () => {
  const w = T0 - DAY, run = goods => { const c = load(), n = nation(lab(), { o: { timber: 3 }, s: T0 - 9 * DAY, w }, { stock: { ...each(10000), goods } }); return c.mtcRun(n, T0, T0 + DAY / 2); };
  let r = run(59); assert.ok(r.w === w && near(r.c, 0.75), JSON.stringify(r)); r = run(60); assert.ok(r.w === 0 && near(r.c, 1.5), JSON.stringify(r));
});

test('the save writes it down: since when it is short, that it turned itself off, and the restart three days after the press', () => {
  const c = load(); c.S.nation = nation(lab(), { o: { timber: 3 }, s: T0 }, { stock: { ...each(10000), goods: 30 } });
  c.commit(copy(c.S.nation), T0 + DAY); assert.ok(near(c.S.nation.mtc.w, T0 + DAY / 2, 2)); assert.equal(c.S.nation.mtc.off, undefined);
  const short = copy(c.S.nation); c.commit(copy(short), T0 + 6 * DAY); let m = c.S.nation.mtc; assert.ok(near(m.off, T0 + 2.5 * DAY, 2) && m.au === 1 && !m.w && !m.on && /turned itself off/.test(c.notes.join())); assert.equal(c.stockNow(c.S.nation, T0 + 9 * DAY).oil, c.S.nation.stock.oil);
  /* pressed before any save told of it */
  const d = load(); d.S.nation = nation(lab(), { o: { timber: 3 }, s: NOW - 9 * DAY }, { stock: { ...each(10000), goods: 0 }, stockAt: NOW - 5 * DAY });
  assert.equal(vm.runInContext('mtcNow', d)(d.S.nation, NOW), 'off'); d.mtcTurn('on'); m = d.S.nation.mtc; assert.ok(near(m.off, NOW - 3 * DAY, 5000) && near(m.on, Date.now() + 3 * DAY, 5000) && m.au === 1, JSON.stringify(m));
  /* a restart and another stop inside one absence */
  const e = load(); e.S.nation = nation(lab(), { o: { timber: 3 }, s: 1, off: NOW - 20 * DAY, on: NOW - 8 * DAY, au: 1 }, { stock: { ...each(10000), goods: 0 }, stockAt: NOW - 9 * DAY });
  e.commit(copy(e.S.nation), NOW); m = e.S.nation.mtc; assert.ok(m.s === NOW - 8 * DAY && near(m.off, NOW - 6 * DAY, 2) && m.au === 1 && !m.on, JSON.stringify(m)); assert.ok(near(e.S.nation.nrp.re, 53, 0.011), 'two days at half speed'); assert.equal(e.notes.length, 1);
});

test('short or not, many small saves come to the same as one', () => {
  const run = k => { const c = load({ rates: { ...each(20), goods: 10 } }); c.S.nation = nation(lab({ ug: 2 }), { o: { timber: 2.4, iron: 1.1 }, s: T0 }, { stock: { ...each(4000), goods: 40 } }); for (let j = 1; j <= k; j++) c.commit(copy(c.S.nation), T0 + 4 * DAY * j / k); return c.S.nation; };
  const a = run(1), b = run(613); assert.ok(near(a.nrp.re, b.nrp.re, 0.011) && near(a.mtc.off, b.mtc.off, 6e4) && near(a.stock.oil, b.stock.oil, 0.5) && near(a.stock.timber, b.stock.timber, 0.5), JSON.stringify([a.mtc, b.mtc, a.stock, b.stock]));
});

test('out of gold, many saves squeeze nothing more out of it', () => {
  const c = load({ dig: 0.05 }); c.S.nation = nation(lab({ ug: 5 }), { o: { timber: 6 }, s: T0 }, { stock: each(1e5), au: { v: 0.1, t: T0 } }); for (let j = 1; j <= 700; j++) c.commit(copy(c.S.nation), T0 + 2 * DAY * j / 700);
  assert.ok(near(c.S.nation.nrp.re - 50, 20 * (0.1 + 2 * 0.05), 0.02), String(c.S.nation.nrp.re));
});

test('the long run: 2% a full week up to 10%, lost by a stop; an order for the whole limit grows with it', () => {
  const c = load(), P = c.window.EDICTUM_PROBE.MTC(), b = lab({ ug: 5 }), wk = (s, o) => P.mtcWeeks(b, { s, ...o }, NOW), lim = s => P.mtcLim(b, { s }, NOW);
  assert.deepEqual([6.9, 7, 20.9, 35, 80].map(d => wk(NOW - d * DAY)), [0, 1, 2, 5, 5]); assert.deepEqual([0, 7, 35].map(d => lim(NOW - d * DAY)), [6, 6.12, 6.6]);
  assert.equal(wk(NOW - 80 * DAY, { off: NOW - DAY }), 0); assert.equal(wk(NOW - 80 * DAY, { off: NOW - 20 * DAY, on: NOW - 8 * DAY }), 1); assert.equal(P.mtcWeeks(lab({ d: NOW - 8 * DAY }), { s: 1 }, NOW), 1, 'no longer than it has stood');
  /* a week full in the middle of an absence counts from then */
  const s = NOW - 8 * DAY, run = m => { const n = nation(b, { s, ...m }, { stock: each(1e5) }); return c.mtcRun(n, T0, NOW).c; };
  assert.ok(near(run({ o: { timber: 6 }, a: 1 }), 6 + 6.12)); assert.ok(near(run({ o: { timber: 6 } }), 12), 'an order below the limit stays what it is'); assert.ok(near(run({ o: { timber: 4, oil: 1.9 }, a: 1 }), 12.12));
  c.S.nation = nation(b, { s: NOW - 80 * DAY }); P.MTU.o = { timber: '6.6' }; c.mtcSave(); assert.equal(c.S.nation.mtc.a, 1); assert.equal(c.S.nation.mtc.s, NOW - 80 * DAY, 'an order does not start it over');
  P.MTU.o = { timber: '5' }; c.mtcSave(); assert.equal(c.S.nation.mtc.a, undefined); P.MTU.o = { timber: '6.61' }; c.mtcSave(); assert.match(P.MTU.err, /makes 6\.6 at most/);
  c.mtcTurn('off'); c.mtcTurn('on'); const on = c.S.nation.mtc.on; c.commit(copy(c.S.nation), on + DAY); assert.equal(c.S.nation.mtc.s, on, 'after a stop it counts from the restart');
  const d = load(); d.S.nation = nation(b, undefined); d.window.EDICTUM_PROBE.MTC().MTU.o = { oil: '2' }; d.mtcSave(); assert.ok(near(d.S.nation.mtc.s, Date.now(), 5000), 'the first order starts it');
});

test('the warning: three days ahead in the bell, and in the Almanac for a push when the game is closed', () => {
  const c = load(), P = c.window.EDICTUM_PROBE.MTC(), at = goods => nation(lab(), { o: { timber: 3 }, s: T0 }, { stock: { ...each(50000), goods }, stockAt: NOW }), pins = (n, t = NOW) => { c.S.nation = n; return P.notifItems(t).pin.map(x => x.txt); };
  const n = at(600), A = copy(P.mtcAhead(n, NOW)); assert.ok(near(A.low, NOW + 10 * DAY, 5) && near(A.off, NOW + 12 * DAY, 5), JSON.stringify(A)); assert.deepEqual([copy(A.lk), copy(P.mtcAhead(at(50000), NOW))], [['goods'], { low: 0, off: 0, lk: [] }], 'more than a month: nothing to say');
  assert.equal(pins(n).length, 0); assert.match(pins(n, NOW + 7.1 * DAY).join(), /can pay its running costs until .* Put goods in store/); assert.match(pins(n, NOW + 10.5 * DAY).join(), /short of goods .* half speed and turns itself off on/);
  assert.equal(pins(n, NOW + 13 * DAY).length, 0); const told = c.NOTIF_SOURCES[0](n, NOW + 13 * DAY); assert.equal(told.length, 1); assert.ok(near(told[0].t, NOW + 12 * DAY, 5) && /turned itself off/.test(told[0].txt));
  assert.equal(c.NOTIF_SOURCES[0](nation(lab(), { off: NOW - DAY }), NOW).length, 0, 'turned off by the player: no news');
  const ev = copy(c.almEvents(n, NOW)); assert.deepEqual(ev.map(x => [x.k, Math.round((x.at - NOW) / DAY), x.kd, x.go]), [['mtc:warn', 7, 'run', 'research'], ['mtc:low', 10, 'run', 'research'], ['mtc:off', 12, 'run', 'research']]);
  assert.ok(ev.every(x => !x.u) && copy(c.almEvents(n, NOW + 8 * DAY)).filter(x => x.u).length === 2, 'urgent from three days ahead');
  assert.ok(ev.every(x => x.t.length <= 140 && x.l.length <= 160)); assert.deepEqual(copy(c.ALM_KINDS[0]).slice(2), ['nation', 1], 'on unless the player turns it off');
  c.ALM.fired.push({ k: 'mtc:warn', a: ev[0].at }); assert.equal(c.almEvents(at(605), NOW)[0].at, ev[0].at, 'told once: a small change does not ring again'); assert.ok(c.almEvents(at(900), NOW)[0].at > ev[0].at + DAY);
  assert.deepEqual(copy(c.almEvents(nation(lab(), { o: { timber: 3 }, s: 1, off: NOW - DAY, on: NOW + 2 * DAY }), NOW)).map(x => x.k), ['mtc:on']);
});

test('the server keeps the same figures', () => {
  const c = load(), P = c.window.EDICTUM_PROBE.MTC();
  for (const d of [0, 6, 7, 13, 14, 34, 35, 90]) for (const off of [0, 1]) { const b = lab({ tr: 3, ln: 'grand', ug: 3 }), m = { s: NOW - d * DAY, ...(off ? { off: NOW } : {}) }, sv = R.mtcLimit(nation(b, m), NOW).cap; assert.ok(sv >= P.mtcLim(b, m, NOW) - 1e-9 && near(sv, P.mtcLim(b, m, NOW), 0.011), `${d} days, off ${off}: ${sv}`); }
  assert.deepEqual([R.MTC_WK, R.MTC_GAIN, R.MTC_GMAX], [c.MTC.wk, c.MTC.gain, c.MTC.gmax]);
  for (const l of [1, 2, 3]) for (let u = 0; u <= 5; u++) for (const ln of l === 3 ? ['perpetual', 'grand'] : ['bulk']) {
    const rec = nation(lab(l > 1 ? { tr: l, ln, ug: u } : { ug: u })); assert.ok(near(R.mtcLimit(rec, NOW).cap, c.mtcCap(l, u, ln)), `tier ${l}, ${u}, ${ln}`); assert.equal(R.mtcLimit(rec, NOW).grand, ln === 'grand');
  }
  assert.equal(R.mtcLimit(nation(lab({ ug: 5, tu: { l: 2, ln: 'bulk', s: 1, d: NOW } })), NOW).cap, 8); assert.equal(R.mtcLimit(nation(lab({ d: NOW + DAY })), NOW).cap, 0);
  assert.deepEqual([R.MTC_KEY, R.MTC_PERP, R.MTC_XRC, R.MTC_XMS, R.MTC_ON], [c.MTC_K, c.MTC.perp, c.MTC.xrc, c.MTC.xms, c.MTC.on]);
});

/* what a save lets in: a saved record and the save after it, a day later: re more credits, and what else changed */
function settle(b, mtc, add, mtc2 = mtc, days = 1) {
  const T0 = NOW - days * DAY, before = { founded: 1, s: { sci: 0 }, cities: [{ id: 'a', c: 7, b: [b] }], nrp: { i: T0 - 9 * DAY, ra: T0, re: 100, rs: 0, l: 0, k: 'A'.repeat(60), q: [], gr: 'f' }, mtc };
  const n = copy(before); n.nrp.re += add; n.nrp.ra = NOW; n.mtc = mtc2 && copy(mtc2); if (!mtc2) delete n.mtc;
  const k = R.rsSettle(n, before, NOW, T0); return { ok: k.ok, got: Math.round((n.nrp.re - 100) * 100) / 100, m: n.mtc };
}
test('the server lets in the laboratory\'s own credits and the daily limit on top, and no more', () => {
  const own = settle(lab({ d: NOW + DAY }), undefined, 1e6).got, top = lab({ tr: 3, ln: 'perpetual', ug: 5 });
  assert.equal(settle(top, {}, own + 40).ok, true); assert.equal(settle(top, {}, own + 40).got, own + 40);
  const forged = settle(top, {}, 1e6); assert.equal(forged.ok, false); assert.ok(near(forged.got, own + 40, 0.02));
  assert.ok(near(settle(lab(), {}, 1e6).got, own + 3, 0.02)); assert.ok(near(settle(lab(), {}, 1e6, {}, 2).got, 2 * own + 6, 0.02));
});
test('the server gives nothing for a time it was off, and holds the three days', () => {
  const own = settle(lab({ d: NOW + DAY }), undefined, 1e6).got, top = lab({ tr: 3, ln: 'perpetual', ug: 5 }), off = NOW - 5 * DAY;
  assert.ok(near(settle(top, { off }, 1e6).got, own, 0.02)); assert.ok(near(settle(top, { off, on: NOW - DAY / 2 }, 1e6).got, own + 20, 0.02));
  const back = settle(top, { off }, 0, {}); assert.equal(back.m.off, off); assert.ok(near(back.m.on, NOW + 2 * DAY, 2), 'three days after the save that had it off');
  assert.ok(settle(top, { off }, 0, { off, on: NOW }).m.on >= NOW + 2 * DAY - 2); assert.equal(settle(top, { off }, 0, { off, on: NOW + 3 * DAY }).m.on, NOW + 3 * DAY);
  assert.deepEqual(settle(top, { off }, 0, {}, 4).m, {}, 'saved four days ago: it can be running again');
});
test('the server holds the long run: never longer than the saved record, and over again after a stop', () => {
  const own = settle(lab({ d: NOW + DAY }), undefined, 1e6).got, b = lab({ ug: 5 }), long = NOW - 80 * DAY, got = (m, m2) => { const k = settle(b, m, 1e6, m2); return [Math.round((k.got - own) * 100) / 100, k.m.s]; };
  assert.deepEqual(got({ s: long }), [6.6, long]); const first = got({}, { o: { oil: 1 }, s: long }); assert.equal(first[0], 6); assert.ok(near(first[1], NOW - DAY, 130000), 'a first order counts from the save before');
  assert.deepEqual(got({ s: NOW - 3 * DAY }, { s: long }), [6, NOW - 3 * DAY]);
  const on = NOW - DAY / 2, back = got({ s: long, off: NOW - 9 * DAY, on }, { s: long }); assert.equal(back[0], 3); assert.equal(back[1], Math.round(on), 'a restart starts it over');
  assert.equal(settle(b, { s: long }, own + 6.6, { s: long, off: NOW }).ok, true, 'turned off in this save: what it made until then keeps the bonus');
});
test('the server lets in one Grand Experiment a week, and only from that line', () => {
  const own = settle(lab({ d: NOW + DAY }), undefined, 1e6).got, g = lab({ tr: 3, ln: 'grand' }), x = NOW - 1000;
  assert.ok(near(settle(g, {}, 1e6, { x }).got, own + 18 + 100, 0.02)); assert.ok(near(settle(g, { x: NOW - 8 * DAY }, 1e6, { x }).got, own + 118, 0.02));
  const soon = settle(g, { x: NOW - 3 * DAY }, 1e6, { x }); assert.ok(near(soon.got, own + 18, 0.02)); assert.equal(soon.m.x, NOW - 3 * DAY);
  const none = settle(lab({ tr: 3, ln: 'perpetual' }), {}, 1e6, { x }); assert.ok(near(none.got, own + 28, 0.02)); assert.ok(!none.m.x);
});

test('it is wired into the game: gold on a new building, its return, and the figures shown', () => {
  assert.match(GAME, /const T=tr>=2\?bTier\(k,tr\):BUILDINGS\[k\];return T&&Array\.isArray\(T\.ugg\)/, 'gold on tier I upgrades');
  assert.match(GAME, /if\(bGold\(key\)&&ct\.prog\.length\)return \{k:'busy'/, 'gold never waits in the construction queue');
  assert.match(GAME, /const miss=bShort\(n,key,st\);/); assert.match(GAME, /if\(gold\)rareAdd\(n,'gold',-gold\);/); assert.match(GAME, /const gold=b\.g\|0;if\(gold>0\)rareAdd\(n,'gold',gold\);/);
  assert.match(GAME, /if\(P\.gold>0\)rareAdd\(n,'gold',P\.gold\);/, 'and back when its city is given up while it is being built');
  assert.match(GAME, /if\(g&&Number\.isInteger\(b\.g\)&&b\.g>0\)o\.g=Math\.min\(b\.g,g\);/, 'kept on the record while it is built');
  assert.match(GAME, /add\(`\$\{mtcName\(n\)\}: running costs`,-pay\);add\(`\$\{mtcName\(n\)\}: turned into Research Credits`,pay-\(all-tot\)\);/, 'the two uses told apart in the breakdown of a material');
  assert.match(GAME, /\$\{mtcHTML\(n,now\)\}/); assert.ok(!/data-act="mtc-[a-z]+"[^>]*onclick/.test(GAME));
});
