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
    toast(s) { c.said = s; }, render() {}, go() {}, said: ''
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
  const P = c.window.EDICTUM_PROBE.MTC(); for (const k of ['MTC', 'MTC_K', 'mtcCap', 'mtcPrice']) c[k] = P[k];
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
  assert.ok(near(r.c, 6) && near(r.g, 0.3) && near(r.use.timber, 1600) && near(r.use.oil, 200) && near(r.use.food, 0), JSON.stringify(r));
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
  assert.ok(near(c.stockNow(over, NOW).goods, 11100), 'above the limit nothing comes in, and the works draw it down');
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
  const c = load(), n = {}; c.NORM_HOOKS[0](n, { mtc: { o: { timber: 2.34, gold: 4, iron: -1, oil: 'x' }, k: { food: 12.6 }, on: 5, x: 9, f: 0.004, t: 12.345, z: 1 } });
  assert.deepEqual(copy(n.mtc), { o: { timber: 2.3 }, k: { food: 13 }, x: 9, f: 0.004, t: 12.35 });
  for (const bad of [null, [], 'x', {}]) { const m = {}; c.NORM_HOOKS[0](m, { mtc: bad }); assert.ok(!('mtc' in m)); }
});

test('the server keeps the same figures', () => {
  const c = load();
  for (const l of [1, 2, 3]) for (let u = 0; u <= 5; u++) for (const ln of l === 3 ? ['perpetual', 'grand'] : ['bulk']) {
    const rec = nation(lab(l > 1 ? { tr: l, ln, ug: u } : { ug: u })); assert.ok(near(R.mtcLimit(rec, NOW).cap, c.mtcCap(l, u, ln)), `tier ${l}, ${u}, ${ln}`); assert.equal(R.mtcLimit(rec, NOW).grand, ln === 'grand');
  }
  assert.equal(R.mtcLimit(nation(lab({ ug: 5, tu: { l: 2, ln: 'bulk', s: 1, d: NOW } })), NOW).cap, 8); assert.equal(R.mtcLimit(nation(lab({ d: NOW + DAY })), NOW).cap, 0);
  assert.deepEqual([R.MTC_KEY, R.MTC_PERP, R.MTC_XRC, R.MTC_XMS, R.MTC_ON], [c.MTC_K, c.MTC.perp, c.MTC.xrc, c.MTC.xms, c.MTC.on]);
});

/* a saved record and the save after it, a day later: re more credits, and what else changed */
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
  assert.match(GAME, /\$\{mtcHTML\(n,now\)\}/); assert.ok(!/data-act="mtc-[a-z]+"[^>]*onclick/.test(GAME));
});
