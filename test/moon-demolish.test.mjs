// Demolishing on the Moon (1 January 2027, the owner's rule): a building comes down at once, the outpost's too, and up to a
// quarter of its price comes back by its age: all of that quarter the minute it is finished, less by the hour, nothing
// from 48 hours on (game/parts/js/2026-12-20-moon-move.js, spDemolish). Its levels go with it, on the page and on the
// server (functions/space-keep.js). These run the real code against small stand-ins.
// Run with: node --test test/moon-demolish.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { spaceKeep } from '../functions/space-keep.js';

const html = gameSource();
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', html.indexOf(')', at)), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
function cut(a, b) { const i = html.indexOf(a), j = html.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return html.slice(i, j); }
const line = start => { const l = html.split('\n').find(x => x.startsWith(start)); assert.ok(l, start); return l; };
const DAY = 864e5, HOUR = 3600e3, MIN = 60000, J = v => JSON.parse(JSON.stringify(v));
const RES = ['food', 'timber', 'iron', 'oil', 'goods'], FULL = { food: 1000, timber: 1000, iron: 1000, oil: 1000, goods: 1000 };

/* the Moon's engine with the demolishing section whole; time is a region's own (regMs), the store holds `cap` of each */
function engine({ cap = 1e6, speed = 1 } = {}) {
  const calls = { commit: [], toast: [], render: 0 };
  const ctx = vm.createContext({ Math, Object, Date, Map, Set, Int32Array, Float64Array, Array, JSON, String, Number, parseInt, isFinite, performance, Infinity,
    NORM_HOOKS: [], COMMIT_HOOKS: [], HEX_W: 10, HEX_R: 6, DAY, REG: { id: 'r1' }, myId: () => 'me', regMs: ms => ms / speed, regNow: (t = Date.now()) => t * speed,
    nationColor: () => '#123456', safeColor: (c, d) => c || d, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), bMaterialCost: o => o, list: a => a.join(', '), RES,
    fmt1: String, resName: r => r, costText: c => RES.filter(r => c[r]).map(r => c[r] + ' ' + r).join(', '), clone: J, roundStock: s => s, stockNow: n => ({ ...n.stock }),
    stockLimit: (n, r, v, was) => Math.max(was, Math.min(cap, v)), esc: String, fmtPop: v => v + ' million', spPeople: v => v.toFixed(1) + ' million people',
    fmtDur: ms => Math.round(ms / MIN) + ' min', render() { calls.render++; }, toast(x) { calls.toast.push(x); }, commit(n) { calls.commit.push(n); ctx.S.nation = n; },
    S: { mode: 'local', worldAll: {}, nation: null } });
  vm.runInContext([cut('const SP_CH=32', '/* ── terraforming'), line('function logistic('), fn('spShip'), line('const spPrinter='), fn('spCost'), fn('spHours'), fn('spJobs'), fn('spSlotAt'),
    line('const spMinAt='), line('const spMyCol='), fn('spRequeue'), cut('const SP_DM_BACK=', '\n/* ── the site finder'),
    'this.X={SPB,SP,SP_BLDS,SP_UNPACK,SP_DM_BACK,SP_DM_H,spT,spNoLand,spEncB,spDecB,spEncU,spDecU,spEncK,spColony,spNorm,spRun,spState,spLvAt,spJobs,spCost,spOpCol,spDmShare,spDmBack,spDmProblem,spDemolish,spDmBox,spDmCol};'].join('\n'), ctx);
  return { ctx, calls, S: ctx.S, ...ctx.X };
}
const E = engine(), B = E.SPB.moon;
let Z = -1;
for (let q = 100; q < 500 && Z < 0; q++) { const c = 200 * B.COLS + q; if ([...Array(61).keys()].every(d => !E.spNoLand(B, E.spT(B, c + d)))) Z = c; }
const at = (T, ms) => Math.round((ms - T) / MIN);
/* a colony that landed ten days ago with these buildings: {k, c (tiles from Z), d (finished this long ago, ms; negative: to go), dm} */
function colony(X, now, blds, more = {}) {
  const t = now - 10 * DAY, k = X.spEncK(B, Z, [{ m: 1, cells: Array.from({ length: 12 }, (_, i) => Z + 1 + i) }]);
  return { t, c: Z, k, b: X.spEncB(blds.map(b => ({ k: b.k, c: Z + b.c, sm: at(t, now - b.d) - (b.dm || 600), dm: b.dm || 600 }))), p: 5, pa: now - HOUR, e: 20, ...more };
}
const nation = (X, moon, stock = FULL) => { X.S.nation = { name: 'Edenia', reg: 'r1', stock: { ...stock }, sp: { moon } }; return X.S.nation; };
const back = (X, moon, c, now) => { const col = X.spColony(B, moon, 0); return J(X.spDmBack(B, col.blds.find(b => b.c === Z + c), col, now)); };

test('the share of its price: a quarter the minute it is finished, less by the hour, nothing from 48 hours on', () => {
  const now = Date.now(), f = h => +E.spDmShare(now - h * HOUR, now).toFixed(6);
  assert.deepEqual([E.SP_DM_BACK, E.SP_DM_H], [0.25, 48]);
  assert.deepEqual([0, 12, 24, 36, 47.9, 48, 49, 2000].map(f), [0.25, 0.1875, 0.125, 0.0625, 0.000521, 0, 0, 0]);
  assert.equal(E.spDmShare(now + 5 * HOUR, now), 0.25, 'still being built: never more than a quarter');
  let last = 1; for (let h = -20; h < 60; h++) { const v = E.spDmShare(now - h * HOUR, now); assert.ok(v <= last && v >= 0 && v <= 0.25); last = v; }
  /* a region whose clock runs faster counts its own hours */
  const fast = engine({ speed: 24 }); assert.equal(+fast.spDmShare(now - HOUR, now).toFixed(6), 0.125, 'an hour is a day there');
});

test('what comes back: whole units of everything the building cost, its fuel too', () => {
  const now = Date.now(), cost = J(E.spCost(B, 'sa', { blds: [] }));
  assert.deepEqual(cost, { iron: 800, goods: 200, oil: 200 });
  assert.deepEqual(back(E, colony(E, now, [{ k: 'sa', c: 1, d: 0 }]), 1, now), { iron: 200, oil: 50, goods: 50 });
  assert.deepEqual(back(E, colony(E, now, [{ k: 'sa', c: 1, d: 24 * HOUR }]), 1, now), { iron: 100, oil: 25, goods: 25 });
  assert.deepEqual(back(E, colony(E, now, [{ k: 'sa', c: 1, d: 48 * HOUR }]), 1, now), {});
  assert.deepEqual(back(E, colony(E, now, [{ k: 'sa', c: 1, d: 9 * DAY }]), 1, now), {});
  assert.deepEqual(back(E, colony(E, now, [{ k: 'sa', c: 1, d: -5 * HOUR }]), 1, now), { iron: 200, oil: 50, goods: 50 }, 'half built');
  /* the minute before the two days are over there is next to nothing, and no fractions */
  for (const h of [1, 7.3, 30, 47]) for (const v of Object.values(back(E, colony(E, now, [{ k: 'im', c: 1, d: h * HOUR }]), 1, now))) assert.ok(Number.isInteger(v) && v > 0);
});

test('a building out of a crate brings nothing back: a move cannot make an old building new', () => {
  const now = Date.now(), m = colony(E, now, [{ k: 'hd', c: 1, d: 20 * HOUR, dm: 20 }]);
  assert.deepEqual(back(E, m, 1, now), {});
  m.u = E.spEncU([{ c: Z + 1, sm: at(m.t, now - 20 * HOUR) - 20, dm: 20 }]);assert.deepEqual(back(E, m, 1, now), {}, 'nor do the levels that came with it');
  /* a level raised since the move is new work */
  m.u += ',' + E.spEncU([{ c: Z + 1, sm: at(m.t, now) - 1000, dm: 1000 }]);
  const III = E.spCost(B, 'hd', { blds: [] }, 3);assert.deepEqual(back(E, m, 1, now), { food: III.food / 4, iron: III.iron / 4, oil: III.oil / 4, goods: III.goods / 4 });
});

test('each level by its own price and age; one that has not begun gives its whole price back', () => {
  const now = Date.now(), m = colony(E, now, [{ k: 'sa', c: 1, d: 6 * DAY }]), II = E.spCost(B, 'sa', { blds: [] }, 2), III = E.spCost(B, 'sa', { blds: [] }, 3);
  assert.deepEqual(J(II), { iron: 1200, goods: 300, oil: 200 });
  m.u = E.spEncU([{ c: Z + 1, sm: at(m.t, now - 24 * HOUR) - 900, dm: 900 }]);
  assert.deepEqual(back(E, m, 1, now), { iron: 150, oil: 25, goods: 37 }, 'level II a day old, the building itself too old');
  m.u += ',' + E.spEncU([{ c: Z + 1, sm: at(m.t, now + 2 * HOUR), dm: 900 }]);
  assert.deepEqual(back(E, m, 1, now), { iron: 150 + III.iron, oil: 25 + III.oil, goods: 37 + III.goods }, 'and level III is still waiting for a crew');
});

test('the price is today\'s: a Regolith Printer and a Mass Driver count, but not in their own price', () => {
  const now = Date.now(), old = 5 * DAY;
  assert.equal(back(E, colony(E, now, [{ k: 'rp', c: 2, d: old }, { k: 'sa', c: 1, d: 0 }]), 1, now).iron, 150);
  assert.equal(back(E, colony(E, now, [{ k: 'md', c: 2, d: old }, { k: 'sa', c: 1, d: 0 }]), 1, now).oil, 25);
  assert.equal(back(E, colony(E, now, [{ k: 'rp', c: 2, d: 0 }]), 2, now).iron, 200);assert.equal(back(E, colony(E, now, [{ k: 'md', c: 2, d: 0 }]), 2, now).oil, 50);
});

test('it comes down at once: the building and its levels go, the land stays, the stockpile gets its share', () => {
  const X = engine(), now = Date.now(), m = colony(X, now, [{ k: 'sa', c: 1, d: 24 * HOUR }, { k: 'hd', c: 2, d: 5 * DAY }]);
  m.u = X.spEncU([{ c: Z + 1, sm: at(m.t, now - HOUR) - 600, dm: 600 }, { c: Z + 2, sm: at(m.t, now - 3 * DAY) - 600, dm: 600 }]);
  const n0 = nation(X, m), was = J(n0), run = X.spRun(X.spColony(B, m, 0), now, 0), got = back(X, m, 1, now);
  assert.equal(X.spDemolish(Z + 1), true);
  const n = X.calls.commit[0], o = n.sp.moon;assert.deepEqual(J(n0), was, 'the nation it began from is left alone');
  assert.deepEqual(Array.from(X.spDecB(B, o.t, o.b), b => b.c), [Z + 2]);assert.deepEqual(Array.from(X.spDecU(B, o.t, o.u), x => x.c), [Z + 2], 'the dome keeps its level');
  assert.equal(o.k, m.k);assert.equal(X.spColony(B, o, 0).cells.length, 13);
  for (const r of RES) assert.equal(n.stock[r], 1000 + (got[r] || 0), r);assert.ok(got.iron > 250 && n._stockSet && n.stockAt >= now);
  /* the points the array earned until this minute stay earned, and the people are as many as they were */
  assert.ok(Math.abs(o.e - run.E) < 0.01 && o.e > m.e && o.pa >= now, `${o.e} ${run.E}`);assert.ok(Math.abs(o.p - run.P) < 1e-3);
  assert.ok(X.spState(X.spColony(B, o, 0), now).ep < X.spState(X.spColony(B, m, 0), now).ep);
  assert.match(X.calls.toast[0], /^The Solar Array on the Moon has been demolished\. Back in your stockpile: \d+ iron, \d+ oil, \d+ goods\.$/);
  /* what is left is a record the game and the server take */
  assert.deepEqual(J(X.spNorm(n.sp).moon), J(o));
  /* the last level gone: no empty list is left behind */
  X.spDemolish(Z + 2);assert.equal(X.S.nation.sp.moon.b, '');assert.equal('u' in X.S.nation.sp.moon, false);assert.match(X.calls.toast[1], /No materials came back\.$/);
});

test('a full store takes what it can hold, and the player is told', () => {
  const X = engine({ cap: 1100 }), now = Date.now();nation(X, colony(X, now, [{ k: 'sa', c: 1, d: 0 }]));
  X.spDemolish(Z + 1);assert.equal(X.S.nation.stock.iron, 1100);assert.equal(X.S.nation.stock.goods, 1050);assert.match(X.calls.toast[0], /as much as your stores could hold/);
  const over = engine({ cap: 500 });nation(over, colony(over, now, [{ k: 'sa', c: 1, d: 0 }]));over.spDemolish(Z + 1);assert.equal(over.S.nation.stock.iron, 1000, 'nothing is taken from a store that is over its limit');
});

test('work under way comes down too, and the crew it frees takes the next order', () => {
  const X = engine(), now = Date.now(), m = colony(X, now, [{ k: 'hd', c: 1, d: -10 * HOUR, dm: 900 }, { k: 'rs', c: 2, d: -20 * HOUR, dm: 1300 }, { k: 'sa', c: 3, d: -20 * HOUR, dm: 600 }, { k: 'hf', c: 4, d: -34 * HOUR, dm: 840 }]);
  nation(X, m);assert.deepEqual(Array.from(X.spJobs(X.spColony(B, m, 0), now), j => [j.k, j.s > now]), [['hd', false], ['rs', false], ['sa', true], ['hf', true]]);
  assert.equal(X.spDemolish(Z + 1), true);const o = X.S.nation.sp.moon, jobs = X.spJobs(X.spColony(B, o, 0), Date.now() + 1000);
  assert.deepEqual(Array.from(jobs, j => j.k), ['rs', 'sa', 'hf']);
  const sa = jobs.find(j => j.k === 'sa'), hf = jobs.find(j => j.k === 'hf');
  assert.ok(Math.abs(sa.s - now) <= 2 * MIN, 'the Solar Array starts now');assert.ok(Math.abs(hf.s - sa.d) <= 2 * MIN, 'the farm when the array is done');
});

test('what cannot be demolished, and why', () => {
  const X = engine(), now = Date.now(), m = colony(X, now, [{ k: 'sa', c: 1, d: -40 * HOUR, dm: 600 }, { k: 'hd', c: 2, d: DAY }, { k: 'zz', c: 3, d: DAY }]), col = X.spColony(B, m, 0), why = (c, b = B, k = col) => X.spDmProblem(b, Z + c, k, now);
  assert.match(why(1), /not started: call it off/);assert.equal(why(2), '');assert.match(why(3), /newer than this page/);assert.match(why(5), /no building on this tile/);
  assert.match(why(2, X.SPB.mars), /Only buildings on the Moon/);assert.match(why(2, B, null), /Land a colony/);
  nation(X, m);assert.equal(X.spDemolish(Z + 1), false);assert.equal(X.calls.commit.length, 0);assert.match(X.S.spMsg, /call it off/);
  const road = X.spColony(B, { ...m, mv: { t: now - HOUR, a: now + HOUR, f: Z + 40, n: 1, x: 40 } }, 0);assert.match(why(2, B, road), /on the move/);
});

test('the outpost\'s one building comes down as well, and another may go up', () => {
  const X = engine(), now = Date.now(), t = now - 10 * DAY, op = { t, c: Z, b: X.spEncB([{ k: 'he', c: Z, sm: at(t, now) - 1000, dm: 1000 }]) };
  X.S.nation = { name: 'Edenia', reg: 'r1', stock: { ...FULL }, sp: { op } };
  const col = X.spDmCol(X.S.nation);assert.equal(col.op, true);assert.equal(X.spDmProblem(B, Z, col, now), '');
  assert.equal(X.spDemolish(Z), true);const n = X.S.nation;assert.deepEqual(J(n.sp), { op: { t, c: Z, b: '' } });
  const c = X.spCost(B, 'he', { blds: [] });assert.ok(Math.abs(n.stock.iron - 1000 - c.iron / 4) <= 1, 'a quarter, just finished');assert.ok(Math.abs(n.stock.oil - 1000 - c.oil / 4) <= 1);
});

test('it asks first, and says what comes back and what goes with the building', () => {
  const X = engine(), now = Date.now(), m = colony(X, now, [{ k: 'sa', c: 1, d: 24 * HOUR }, { k: 'hd', c: 2, d: 5 * DAY }, { k: 'sp', c: 3, d: 5 * DAY }, { k: 'hd', c: 4, d: HOUR, dm: 20 }, { k: 'sa', c: 5, d: -HOUR }, { k: 'sa', c: 6, d: -40 * HOUR, dm: 600 }], { p: 8 });
  nation(X, m);const col = X.spColony(B, m, 0), box = (c, ask = true) => { X.S.spDm = ask ? Z + c : null; return X.spDmBox(B, col.blds.find(b => b.c === Z + c), col, now); };
  assert.match(box(1, false), /^<p class="sp-dmq"><button [^>]*data-act="sp-dm" data-c="\d+">Demolish<\/button><\/p>$/);
  assert.match(box(1), /You get back 100 iron, 25 oil, 25 goods\. That shrinks by the hour, and is nothing in 1440 min\./);assert.match(box(1), /data-act="sp-dm-go"[^>]*>Demolish</);assert.match(box(1), /data-act="sp-dm-no">Keep</);
  assert.match(box(2), /No materials come back: it is more than 48 hours old/);assert.match(box(4), /travelled here in a crate/);assert.match(box(5), /It is not finished, so 25% of its price comes back: 200 iron/);
  assert.equal(box(6), '', 'Call off is there for an order that has not started');
  /* the last dome but one: eight million people, room for fewer */
  assert.match(box(2), /Your colony will have room for [\d.]+ million and has [\d.]+ million people: the rest will leave, slowly/);assert.doesNotMatch(box(1), /will have room for/);
  assert.match(box(3), /Without a Starport, Mars is closed to you again/);X.S.nation.sp.mars = { t: now };assert.doesNotMatch(box(3), /Mars is closed/, 'a nation with a colony on Mars keeps it');
});

test('a level never passes to the next building on that tile: not on the page, not through the server', () => {
  const now = Date.now(), m = colony(E, now, [{ k: 'sa', c: 1, d: 5 * DAY }, { k: 'hd', c: 2, d: 5 * DAY }]), u1 = E.spEncU([{ c: Z + 1, sm: at(m.t, now - 4 * DAY), dm: 600 }]), u2 = E.spEncU([{ c: Z + 2, sm: at(m.t, now - 4 * DAY), dm: 600 }]);
  /* the page: a level from before the building was begun does not count */
  const again = colony(E, now, [{ k: 'hd', c: 1, d: HOUR }], { u: u1 });assert.equal(E.spColony(B, again, 0).blds[0].u, undefined);assert.equal(E.spLvAt(E.spColony(B, again, 0).blds[0], now), 1);
  assert.equal(E.spLvAt(E.spColony(B, { ...m, u: u1 }, 0).blds.find(b => b.c === Z + 1), now), 2, 'its own level still does');
  /* the server: the only raised building demolished (and built anew in the same save), no level is put back */
  const keep = (is, was) => { const n = { founded: 5, sp: { moon: J(is) } }; return [Array.from(spaceKeep(n, { founded: 5, sp: { moon: J(was) } }, now)), n.sp.moon.u]; };
  const bs = m.b.split(','), anew = E.spEncB([{ k: 'sa', c: Z + 1, sm: at(m.t, now), dm: 600 }]);
  assert.deepEqual(keep({ ...m, b: bs[1] }, { ...m, u: u1 }), [[], undefined]);
  assert.deepEqual(keep({ ...m, b: anew + ',' + bs[1] }, { ...m, u: u1 }), [[], undefined]);
  /* a page that knows no levels leaves them all out and the buildings as they were: they come back, as before */
  assert.deepEqual(keep(m, { ...m, u: u1 + ',' + u2 }), [['moon.u'], u1 + ',' + u2]);assert.deepEqual(keep({ ...m, b: bs[1] }, { ...m, u: u1 + ',' + u2 }), [['moon.u'], u2]);
});

test('the game wires it up: under a building on its tile, in Space › Colony, at the outpost, in the help', () => {
  assert.match(html, /if\(b\)return spBldInfo\(B,b,col,now\)\+spDmBox\(B,b,col,now\);/);assert.match(fn('spColTab'), /<tr class="sp-dmr"><td colspan="5">/);assert.match(fn('spOpBody'), /spDmBox\(B,b,spColony\(B,spOpCol\(op\)\),now\)/);
  for (const a of ['sp-dm', 'sp-dm-no', 'sp-dm-go']) assert.match(html, new RegExp(`a==='${a}'`), a);
  assert.match(fn('spClick'), /S\.spDm=null/, 'another tile: the question is gone');assert.match(html, /S\.confirmDemo=null;S\.spDm=null;/, 'another page too');
  assert.match(html, /<p><b>Demolishing\.<\/b> Any building on the Moon can be demolished/);
});
