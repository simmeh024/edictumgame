// The region's ventures, part 2 (17 December 2026; docs/region-ventures.md): every joint venture grows through three
// levels, a regional line joins three to six nations with a station in each, and a road or railway may cross up to two
// other player nations by right of way, which earn a toll. The server (functions/ventures.js, venture-rules.js) keeps
// them; the game keeps a copy of the rules and the same helpers, and works out what they give. These checks hold the
// copies in step and run the game's own functions on a small map of four player nations and a computer nation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as J from '../functions/venture-rules.js';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
function block(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const line = name => { const m = html.match(new RegExp('\\nconst ' + name + '=[^\\n]+')); assert.ok(m, name + ' is found'); return m[0]; };
function constOf(name) {
  const at = html.indexOf('const ' + name + '=');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return vm.runInNewContext('(' + html.slice(html.indexOf('{', at), i + 1) + ')');
}
const plain = v => JSON.parse(JSON.stringify(v));
const DAY = 864e5, NOW = Date.UTC(2026, 11, 17, 12);

test('the game and the server share the new rules: three levels, lines of three to six, two nations crossed', () => {
  const G = constOf('JV_RULES');
  assert.equal(G.lv.max, J.JV_LV_MAX);
  assert.deepEqual(plain(G.lv.age), plain(J.JV_LV_AGE)); assert.deepEqual(plain(G.lv.cost), plain(J.JV_LV_COST)); assert.deepEqual(plain(G.lv.add), plain(J.JV_LV_ADD));
  assert.deepEqual(plain(G.lv.hours), plain(J.JV_LV_HOURS)); assert.deepEqual(plain(G.lv.fx), plain(J.JV_LV_FX));
  assert.deepEqual(plain(G.line), plain(J.JV_LINE)); assert.equal(G.way, J.JV_WAY); assert.deepEqual(plain(G.wayToll), plain(J.JV_WAY_TOLL));
  assert.equal(G.answerWide, J.JV_ANSWER_WIDE);
  /* the owner's numbers, from the preview sheet */
  assert.deepEqual(plain(J.JV_LV_AGE), { 2: 7 * DAY, 3: 14 * DAY });
  assert.deepEqual(plain(J.JV_LV_COST), { 2: 1.5, 3: 2.5 }); assert.deepEqual(plain(J.JV_LV_FX), { 1: 1, 2: 1.5, 3: 2 });
  assert.deepEqual(plain(J.JV_LINE), { min: 3, max: 6, kinds: ['road', 'rail', 'air'], stop: 0.01, nm: [3, 24] });
  assert.deepEqual(plain(G.land), J.JV_LAND); assert.deepEqual(J.JV_LAND, ['road', 'rail'], 'a shared airline crosses no land');
  assert.deepEqual(plain(J.JV_WAY_TOLL), { road: { goods: 5 }, rail: { goods: 8, iron: 3 } });
  assert.equal(J.JV_WAY, 2); assert.equal(J.JV_ANSWER_WIDE, 3 * DAY);
  assert.deepEqual(J.jvCostAt('rail', 3), { goods: 125, iron: 200, timber: 1000 }, 'the Express line: 200 iron, 125 goods, 1,000 timber');
  /* 26 Dec 2026: a sea tunnel's levels take food on top of the share of its half, no other venture's do */
  assert.deepEqual([2, 3].map(l => J.jvCostAt('tunnel', l)), [{ iron: 570, goods: 375, oil: 180, timber: 300, food: 700 }, { iron: 950, goods: 625, oil: 300, timber: 500, food: 1500 }]);
  assert.equal(J.jvCostAt('tunnel', 1).food, undefined); assert.deepEqual(Object.keys(J.JV_LV_ADD), ['tunnel']);
  /* each kind's three names */
  const K = vm.runInNewContext('(' + html.match(/const JV_LV_K=(\{[^;]*?\}),JV_LINE_K=/)[1] + ')');
  assert.deepEqual(Object.keys(K), J.JV_KINDS);
  assert.deepEqual(plain(K.rail), ['Border railway', 'Double track', 'Express line']);
  assert.deepEqual(plain(K.road), ['Border road', 'Paved highway', 'Grand trunk road']);
});

test('a shared airline (29 December 2026): its route is its Airports, and any member but the hub may leave', () => {
  const V = { k: 'air', m: ['hub', 'b', 'c', 'd'], c: [5, 90, 12, 300], path: [5, 90, 12, 300], out: {} }, at = out => ({ ...V, out });
  assert.deepEqual(J.jvLineRoute('air', V.c, V.path), V.c, 'however far apart, in whatever order');
  assert.equal(J.jvLineRoute('air', V.c, [5, 6, 90, 12, 300]), null, 'nothing between'); assert.equal(J.jvLineRoute('air', [5, 90], [5, 90]), null, 'two are a joint air route');
  assert.equal(J.jvLineRoute('air', [5, 90, 5], [5, 90, 5]), null, 'an Airport twice');
  /* the game's own jvNowLine and the server's say the same */
  const g = vm.createContext({ jvMembers: V => V.m, jvStops: V => V.c }); vm.runInContext(block('jvNowLine'), g);
  for (const [out, m] of [[{}, ['hub', 'b', 'c', 'd']], [{ c: NOW - 1 }, ['hub', 'b', 'd']], [{ c: NOW + 1 }, ['hub', 'b', 'c', 'd']], [{ hub: NOW - 1 }, ['hub', 'b', 'c', 'd']], [{ b: NOW - 1, c: NOW - 1, d: NOW - 1 }, ['hub', 'b']]]) {
    const s = J.jvNowLine(at(out), NOW); assert.deepEqual(s.m, m, JSON.stringify(out)); assert.deepEqual(s.c, m.map(x => V.c[V.m.indexOf(x)])); assert.deepEqual(plain(g.jvNowLine(at(out), NOW)), plain(s));
  }
  assert.deepEqual(J.jvLeave(V, 'c', NOW), { m: ['hub', 'b', 'd'], c: [5, 90, 300], path: [5, 90, 300] }, 'one in the middle');
  assert.equal(J.jvLeave(V, 'hub', NOW), null, 'without its hub it ends'); assert.equal(J.jvLeave(V, 'x', NOW), null); assert.equal(J.jvLeave({ ...V, m: ['hub', 'b'], c: [5, 90] }, 'b', NOW), null, 'nor with two left');
  /* its name */
  assert.equal(J.jvLineName('  Three   Seas '), 'Three Seas'); for (const bad of ['ab', 'x'.repeat(25), '', null, 7]) assert.equal(J.jvLineName(bad), '', String(bad));
});

test('a line is read as written: three to six stations in order on one path, each leg up to sixteen hexes', () => {
  const P = n => Array.from({ length: n }, (_, i) => i);
  assert.deepEqual(J.jvLineRoute('rail', [0, 5, 9], P(10)), P(10));
  assert.equal(J.jvLineRoute('rail', [0, 9], P(10)), null, 'two stations are a pair');
  assert.equal(J.jvLineRoute('rail', [0, 9, 5], P(10)), null, 'out of order');
  assert.equal(J.jvLineRoute('rail', [0, 5, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9]), null, 'a hex twice');
  assert.equal(J.jvLineRoute('bridge', [0, 5, 9], P(10)), null, 'roads and railways only');
  assert.equal(J.jvLineRoute('road', [0, 17, 20], P(21)), null, 'a leg of seventeen');
  assert.deepEqual(J.jvLineRoute('road', [0, 16, 32], P(33)).length, 33, 'two legs of sixteen');
  assert.equal(J.jvLineRoute('road', [0, 1, 2, 3, 4, 5, 6], P(7)), null, 'seven stations');
  assert.equal(J.jvLineRoute('road', [0, 3, 6], [1, 2, 3, 4, 5, 6]), null, 'not from its first station');
});

test('a station at either end may leave and the rest goes on; the levels, the right of way and the limit read the same on both sides', () => {
  const now = NOW, V = { m: ['a', 'b', 'c', 'd'], c: [1, 5, 9, 12], path: Array.from({ length: 12 }, (_, i) => i + 1), st: 'active', out: { a: now - 1, d: now + DAY } };
  assert.deepEqual(J.jvNowLine(V, now), { m: ['b', 'c', 'd'], c: [5, 9, 12], path: [5, 6, 7, 8, 9, 10, 11, 12] }, 'a left: its notice ran out');
  assert.deepEqual(J.jvNowLine({ ...V, out: { a: now - 1, b: now - 1, c: now - 1 } }, now).m, ['c', 'd'], 'two at the least');
  assert.deepEqual(J.jvNowLine({ ...V, out: { b: now - 1 } }, now).m, ['a', 'b', 'c', 'd'], 'one in the middle cannot leave');
  assert.equal(J.jvLeave(V, 'c', now), null, 'c is in the middle');
  assert.deepEqual(J.jvLeave(V, 'd', now), { m: ['b', 'c'], c: [5, 9], path: [5, 6, 7, 8, 9] });
  assert.equal(J.jvLeave({ m: ['a', 'b'], c: [1, 2], path: [1, 2] }, 'a', now), null, 'a line of two ends instead');
  assert.equal(J.jvHoldsFor(V, 'a', now), false, 'a left, so it no longer counts against a’s five');
  assert.equal(J.jvHoldsFor(V, 'b', now), true);
  /* levels: the upgrade counts from its day, and the next from then */
  const U = { st: 'active', d: now - 30 * DAY, lv: 1, up: { id: 'u1', lv: 2, st: 'active', at: now - 3 * DAY, d: now - DAY } };
  assert.equal(J.jvLevel(U, now), 2); assert.equal(J.jvLevelSince(U, now), now - DAY);
  assert.equal(J.jvLevel(U, now - 2 * DAY), 1, 'still being built: level I');
  assert.equal(J.jvLevel({ ...U, up: { ...U.up, st: 'declined' } }, now), 1);
  assert.equal(J.jvLevel({ lv: 2, lvd: now - 5 * DAY, up: { lv: 3, st: 'offered', x: now + DAY } }, now), 2, 'a built one folded into lv');
  assert.equal(J.jvLevelSince({ lv: 2, lvd: now - 5 * DAY, d: now - 40 * DAY }, now), now - 5 * DAY);
  assert.equal(J.jvUpWaiting({ up: { st: 'offered', x: now + 1 } }, now), true);
  assert.equal(J.jvBuildHours('rail', 3, 1), 36, 'three legs of a railway');
  assert.equal(J.jvBuildHours('rail', 1, 3), 36, 'a railway to level III');
  /* complete: every member paid and every nation crossed granted; a withdrawal counts from its day */
  assert.equal(J.jvComplete({ a: 'a', b: 'b', ok: ['a', 'b'] }), true);
  assert.equal(J.jvComplete({ a: 'a', b: 'b', ok: ['a', 'b'], w: ['x'], wg: [] }), false);
  assert.equal(J.jvComplete({ m: ['a', 'b', 'c'], ok: ['a', 'c'] }), false);
  assert.deepEqual(J.jvWays({ wg: ['x', 'y'], wo: { x: now - 1, y: now + 1 } }, now), ['y']);

  /* the game's own copies agree */
  const ctx = vm.createContext({ JV_RULES: constOf('JV_RULES'), atWar: () => false });
  vm.runInContext(cut('\nfunction jvIsLine(', '\n/* the ventures a nation takes part in'), ctx);
  for (const [w, at] of [[V, now], [{ ...V, out: { a: now - 1, b: now - 1, c: now - 1 } }, now], [{ m: ['a', 'b'], c: [1, 2], path: [0, 1, 2, 3] }, now], [{ a: 'p', b: 'q', ca: 3, cb: 5, path: [3, 4, 5] }, now]])
    assert.deepEqual(plain(ctx.jvNowLine(w, at)), J.jvNowLine(w, at));
  for (const w of [U, { ...U, up: { ...U.up, st: 'declined' } }, { lv: 2, lvd: now - 5 * DAY, d: 1 }, {}])
    for (const at of [now, now - 2 * DAY]) { assert.equal(ctx.jvLevel(w, at), J.jvLevel(w, at)); assert.equal(ctx.jvLevelSince(w, at), J.jvLevelSince(w, at)); }
  for (const k of J.JV_KINDS) for (const lv of [1, 2, 3]) { assert.deepEqual(plain(ctx.jvCostAt(k, lv)), J.jvCostAt(k, lv)); assert.equal(ctx.jvBuildHours(k, 2, lv), J.jvBuildHours(k, 2, lv)); }
  for (const w of [{ a: 'a', b: 'b', ok: ['a', 'b'] }, { a: 'a', b: 'b', ok: ['a', 'b'], w: ['x'], wg: [] }, { m: ['a', 'b', 'c'], ok: ['a', 'b', 'c'] }])
    assert.equal(ctx.jvComplete(w), J.jvComplete(w));
  assert.deepEqual(plain(ctx.jvWays({ wg: ['x', 'y'], wo: { x: now - 1, y: now + 1 } }, now)), ['y']);
});

/* the map: 40 by 7 hexes, four player nations in bands from west to east (a, b, c, then d in the north-east), a
   computer nation e in the south-east corner. a and c share no border: b lies between them */
const W = 40, H = 7, N = W * H, cell = (q, r) => r * W + q;
function world(at = {}) {
  const nbr = new Int32Array(N * 6).fill(-1), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) dirs.forEach(([dq, dr], d) => { const x = q + dq, y = r + dr; if (x >= 0 && x < W && y >= 0 && y < H) nbr[(r * W + q) * 6 + d] = y * W + x; });
  const owner = new Int16Array(N).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) { const c = cell(q, r); cx[c] = q * 17.3 + (r % 2) * 8.66; cy[c] = r * 15; owner[c] = q < 10 ? 0 : q < 20 ? 1 : q < 30 ? 2 : r < 5 ? 3 : 4; }
  const city = { a: cell(5, 3), b: cell(15, 3), c: cell(25, 3), d: cell(35, 2), e: cell(35, 6), ...at };
  const names = { a: 'Avel', b: 'Bel', c: 'Corr', d: 'Dun', e: 'Ember' };
  const list = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, npc: id === 'e', cap: city[id], n: { name: names[id], cities: id === 'e' ? undefined : [{ id: 'cap', c: city[id] }] } }));
  return { T: { owner, byId: { a: 0, b: 1, c: 2, d: 3, e: 4 }, list }, MAP: { N, nbr, cx, cy, T: new Uint8Array(N).fill(2) }, city, names };
}
const route = (from, to) => { const P = [from]; let q = from % W, r = (from - q) / W; const tq = to % W, tr = (to - tq) / W;
  while (q !== tq) { q += Math.sign(tq - q); P.push(cell(q, r)); } while (r !== tr) { r += Math.sign(tr - r); P.push(cell(q, r)); } return P; };
let seq = 0;
const pair = (k, a, b, ca, cb, o = {}) => ({ id: 'v' + (++seq), k, p: [a, b].sort(), a, b, ca, cb, path: route(ca, cb), st: 'active', t: NOW - 9 * DAY, at: NOW - 9 * DAY, d: NOW - 8 * DAY, end: 0, f: {}, out: {}, lv: 1, ...o });
const lineOf = (k, m, c, o = {}) => { const path = [c[0]]; for (let i = 1; i < c.length; i++) path.push(...route(c[i - 1], c[i]).slice(1));
  return { id: 'v' + (++seq), k, p: [...m].sort(), a: m[0], b: '', m, c, ca: c[0], cb: c[c.length - 1], path, st: 'active', t: NOW - 9 * DAY, at: NOW - 9 * DAY, d: NOW - 8 * DAY, end: 0, f: {}, ok: m, out: {}, lv: 1, ...o }; };

function load(wars = [], at) {
  const { T, MAP, city, names } = world(at);
  const JV = { docs: new Map(), rev: 0, ready: true, k: 'road', st: [] };
  const cities = () => T.list.map((x, hi) => ({ id: 'cap', c: city[x.id], nm: x.n.name + ' City', fid: x.id, hi, active: true, npc: !!x.npc, done: ['rail'], dist: [], buildOutput: { food: 100, timber: 100, iron: 100, oil: 0, goods: 100 } }));
  const war = (a, b) => wars.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const bordersOf = (T, i) => { const s = new Set(); for (let c = 0; c < N; c++) { if (T.owner[c] !== i) continue; for (let d = 0; d < 6; d++) { const nb = MAP.nbr[c * 6 + d]; if (nb >= 0 && T.owner[nb] >= 0 && T.owner[nb] !== i) s.add(T.owner[nb]); } } return [...s]; };
  const ctx = vm.createContext({
    JV, JV_RULES: constOf('JV_RULES'), REG: { id: 'meridian', name: 'Meridian Reach' }, MAP, DAY, bordersOf, myId: () => 'a',
    docOf: () => null, npcFell: () => false, atWar: war, warWith: id => ({ war: war('a', id) }), cityList: n => n.cities || [], npcCities: id => id === 'e' ? [{ id: 'cap', c: city.e }] : [],
    cityState: () => ({ all: cities() }), territory: () => T, RES: ['food', 'timber', 'iron', 'oil', 'goods'], CELL_RES: {}, RES_POL: {},
    nameOf: id => names[id] || id, cap1: s => s.charAt(0).toUpperCase() + s.slice(1), resName: r => r, terrName: () => 'plains',
    list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], numWord: n => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] || String(n),
  });
  vm.runInContext([line('JV_NET').replace(',JV_NET_MEMO=new WeakMap();', ';') + '\nconst JV_NET_MEMO=new WeakMap();', line('JV_K'), line('JV_LV_K'),
    'const JV_ACROSS=new WeakMap(),JV_BORD=new WeakMap();', cut('\nfunction jvIsLine(', '\n/* the ventures a nation takes part in'),
    ...['jvLive', 'jvWaiting', 'jvVoid', 'jvList', 'jvAdj', 'jvWhole', 'jvState', 'jvCityAt', 'jvOpenAt', 'jvNet', 'jvCross', 'jvEndsAt', 'jvFlow', 'jvCityFx',
      'jvGives', 'jvName', 'jvLeg', 'jvCrossable', 'jvAcross', 'jvBorders', 'jvNextStations', 'jvLineSite', 'jvTollText', 'jvGivesV', 'jvRoundSite', 'jvRole', 'jvWayAsks', 'jvWayList'].map(block),
    'this.JV_NET=JV_NET;'].join('\n'), ctx);
  const put = (...L) => { for (const V of L) JV.docs.set(V.id, V); JV.rev++; return L; };
  const fx = () => { const all = cities(), agg = T.list.map(() => ({ add: { food: 0, timber: 0, iron: 0, oil: 0, goods: 0 } })); ctx.jvCityFx(T, all, agg, NOW); return { all, agg, at: id => all.find(c => c.fid === id) }; };
  return { ctx, T, JV, city, put, fx };
}

test('a regional line joins its stations: every station city gains more for each station beyond two, and any two members trade more', () => {
  const { ctx, T, city, put, fx } = load();
  const [L] = put(lineOf('rail', ['a', 'b', 'c', 'd'], [city.a, city.b, city.c, city.d]));
  assert.equal(ctx.jvState(L, T, NOW), 'open');
  const F = fx();
  for (const id of ['a', 'b', 'c', 'd']) assert.ok(Math.abs(F.at(id).jv - 0.10) < 1e-9, id + ': 8% and 1% for each of the two stations beyond two');
  assert.ok(Math.abs(ctx.jvFlow('a', 'd', T) - 1.05) < 1e-9, 'the two ends trade 5% more');
  assert.equal(ctx.jvNet(T, NOW).on, 4, 'one network of four');
  assert.equal(ctx.jvEndsAt(T, city.b, 1, NOW), 1, 'a line counts once at each station');
  assert.equal(ctx.jvGives('rail', 1, 4), '+10% output in every station city, and deals between any two members flow 5% more');
  assert.match(ctx.jvName(L, NOW), /^the Avel City–Dun City Line$/);
  /* d leaves (its notice ran out): the line goes on through a, b and c */
  L.out = { d: NOW - 1 }; ctx.JV.rev++;
  const G = fx();
  assert.equal(G.at('d').jv, undefined, 'd gains nothing once it left');
  assert.ok(Math.abs(G.at('c').jv - 0.09) < 1e-9, 'three stations: 9%');
  assert.equal(ctx.jvFlow('a', 'd', T), 1, 'd no longer trades on it');
  assert.equal(ctx.jvList('d').length, 0, 'nor counts it among its ventures');
  assert.equal(ctx.jvRole(L, 'c', NOW), 'leave', 'c is now an end');
  assert.equal(ctx.jvRole(L, 'b', NOW), 'end', 'b in the middle can only end it');
});

test('the whole line closes while any two members are at war, and a station that changed hands cuts it', () => {
  const w = load([['a', 'c']]), [L] = w.put(lineOf('road', ['a', 'b', 'c'], [w.city.a, w.city.b, w.city.c]));
  assert.equal(w.ctx.jvState(L, w.T, NOW), 'paused');
  const v = load(), [M] = v.put(lineOf('road', ['a', 'b', 'c'], [v.city.a, v.city.b, v.city.c]));
  v.T.owner[v.city.b] = 0;
  assert.equal(v.ctx.jvState(M, v.T, NOW), 'cut');
});

test('levels: a level II road gives one and a half times, a level III railway twice, tolls too', () => {
  const { ctx, T, city, put, fx } = load();
  const up = (lv, d) => ({ id: 'u' + lv, lv, by: 'a', t: NOW - 20 * DAY, ok: ['a', 'b'], st: 'active', at: NOW - 20 * DAY, d });
  const [R] = put(pair('road', 'a', 'b', city.a, city.b, { up: up(2, NOW - DAY) }));
  assert.equal(ctx.jvLevel(R, NOW), 2);
  assert.ok(Math.abs(fx().at('a').jv - 0.06) < 1e-9, '4% times 1.5');
  assert.ok(Math.abs(ctx.jvFlow('a', 'b', T) - 1.075) < 1e-9, 'deals flow 7.5% more');
  assert.equal(ctx.jvName(R, NOW), 'the paved highway from Avel City to Bel City');
  R.up.d = NOW + DAY; ctx.JV.rev++;
  assert.ok(Math.abs(fx().at('a').jv - 0.04) < 1e-9, 'open at level I while it is built');
  const [X] = put(pair('rail', 'c', 'd', city.c, city.d, { lv: 3, lvd: NOW - DAY }));
  assert.ok(Math.abs(fx().at('c').jv - 0.16) < 1e-9, 'the Express line: 8% twice');
  assert.equal(ctx.jvGives('rail', 2), '+12% output in the city at each end, and deals between the two nations flow 7.5% more');
  assert.equal(ctx.jvGives('bridge', 3), '+16 goods and +8 timber a day for each side, from the tolls');
  assert.equal(ctx.jvName(X, NOW), 'the express line from Corr City to Dun City');
});

test('all a city gains from ventures still stops at +30%', () => {
  const { city, put, fx } = load();
  put(lineOf('rail', ['a', 'b', 'c', 'd', 'e'], [city.a, city.b, city.c, city.d, city.e], { lv: 3 }));
  put(pair('rail', 'b', 'c', city.b, city.c, { path: [city.b, city.b + 1, city.b + 2, city.b + 3, city.b + 4, city.b + 5, city.b + 6, city.b + 7, city.b + 8, city.b + 9, city.c], lv: 2 }));
  const F = fx();
  assert.ok(Math.abs(F.at('a').jv - 0.22) < 1e-9, 'a: (8% + 3%) twice');
  assert.equal(F.at('b').jv, 0.3, 'b: 22% and 12% stop at 30%');
  assert.equal(F.at('b').jvcap, 1);
  assert.equal(F.agg[4].add.goods, 0, 'the computer nation gains nothing');
});

test('right of way: a road from a to c across b, which earns its toll; withdrawn, the road is cut until it is built round', () => {
  /* a's city near its eastern border and c's near its western one: thirteen hexes apart, ten of them b's */
  const near = { a: cell(8, 3), c: cell(21, 3) }, { ctx, T, city, put, fx } = load([], near);
  const site = ctx.jvLeg(T, 'road', 0, 2, [city.a], ctx.jvCrossable(T, ['a', 'c']));
  assert.ok(site && site.path.length === 14, JSON.stringify(site));
  assert.deepEqual(plain(site.cr), ['b'], 'it crosses b');
  assert.equal(ctx.jvLeg(T, 'road', 0, 2, [city.a]), null, 'with no right of way there is no road from a to c');
  assert.deepEqual([...ctx.jvCrossable(T, ['a', 'c'])].map(i => T.list[i].id).sort(), ['b', 'd'], 'player nations only: never the computer nation');
  assert.deepEqual([...ctx.jvAcross(T).entries()].map(([id, y]) => [id, y.id]), [['c', 'b']], 'c is two borders away, across b');
  const [V] = put(pair('road', 'a', 'c', city.a, city.c, { path: site.path, w: ['b'], wg: ['b'], wo: {}, ok: ['a', 'c'] }));
  assert.equal(ctx.jvState(V, T, NOW), 'open');
  const F = fx();
  assert.equal(F.agg[1].add.goods, 5, 'b earns 5 goods a day');
  assert.ok(Math.abs(F.at('a').jv - 0.04) < 1e-9 && Math.abs(F.at('c').jv - 0.04) < 1e-9);
  assert.equal(F.at('b').jv, undefined, 'b has no station on it');
  assert.equal(ctx.jvNet(T, NOW).same('a', 'b'), false, 'a right of way joins no one');
  assert.equal(ctx.jvTollText('rail', 2), '12 goods and 4.5 iron');
  assert.deepEqual(ctx.jvWayList(NOW).length, 0, 'a is not crossed');
  V.wg = []; ctx.JV.rev++;
  assert.equal(ctx.jvState(V, T, NOW), 'cut', 'not granted, its route is not theirs');
  V.wg = ['b']; V.wo = { b: NOW - 1 }; ctx.JV.rev++;
  assert.equal(ctx.jvState(V, T, NOW), 'cut', 'withdrawn');
  assert.ok(ctx.jvRoundSite(V, T, NOW).why, 'no way round: b lies across the whole map');
  /* b gives up a row of land to a and c: now there is a way round, through their own land */
  for (let q = 10; q < 20; q++) T.owner[cell(q, 2)] = q < 15 ? 0 : 2;
  const R = ctx.jvRoundSite(V, T, NOW);
  assert.ok(R.path && R.path[0] === city.a && R.path[R.path.length - 1] === city.c && R.cr.length === 0, JSON.stringify(R));
  /* at war with the nation that grants the right of way, it closes */
  const w = load([['c', 'b']], near), [Z] = w.put(pair('road', 'a', 'c', w.city.a, w.city.c, { path: site.path, w: ['b'], wg: ['b'], wo: {}, ok: ['a', 'c'] }));
  assert.equal(w.ctx.jvState(Z, w.T, NOW), 'paused');
});

test('a line is found leg by leg, each from the last station, never over a hex twice; the next stations are offered', () => {
  const { ctx, T } = load([], { a: cell(8, 3), c: cell(21, 3) });
  const S = ctx.jvLineSite(T, 'rail', ['a', 'b', 'c', 'd']);
  assert.ok(S.c && S.c.length === 4, JSON.stringify(S));
  assert.equal(new Set(S.path).size, S.path.length, 'no hex twice');
  assert.deepEqual(S.legs.length, 3);
  assert.ok(J.jvLineRoute('rail', S.c, S.path), 'the server reads it');
  assert.deepEqual(plain(S.cr), []);
  assert.match(ctx.jvLineSite(T, 'rail', ['a', 'b']).why, /three stations at the least/);
  const X = ctx.jvLineSite(T, 'road', ['a', 'c', 'd']);
  assert.deepEqual(plain(X.cr), ['b'], 'a to c across b');
  const next = plain(ctx.jvNextStations(T, 0, ['a']).map(o => [o.x.id, o.via]));
  assert.deepEqual(next, [['b', ''], ['c', 'Bel']], 'b borders a; c lies across Bel');
});

test('the record: an upgrade’s part costs its level’s share, comes back whole, and counts for the honours', () => {
  const ctx = vm.createContext({
    DAY, JV_RULES: constOf('JV_RULES'), COMMIT_HOOKS: [], NORM_HOOKS: [], RES: ['food', 'timber', 'iron', 'oil', 'goods'], GW_MAX: 100,
    S: { uid: 'a' }, myId: () => 'a', num0: v => typeof v === 'number' && isFinite(v) ? v : 0, clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    stockNow: n => ({ food: 0, timber: 0, iron: 0, oil: 0, goods: 0, ...(n.stock || {}) }), stockLimit: (n, r, v) => v,
    roundStock: st => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v * 100) / 100])),
    gbBump: (n, k, by) => { n.tly = { ...(n.tly || {}), [k]: ((n.tly || {})[k] || 0) + by }; },
  });
  vm.runInContext([line('JV_ID').replace(/^\n/, ''), cut('\nfunction jvIsLine(', '\n/* a member now:'), 'function jvEntries(n){return Array.isArray(n&&n.jvp)?n.jvp:[];}', block('jvEKey'),
    cut('COMMIT_HOOKS.push((n,old,now)=>{\n  if(!n||n.npc||!n.name)return [];now=now||Date.now();\n  const p=n._jv,', '\n/* the achievements read the tallies')].join('\n'), ctx);
  const run = (n, now = NOW) => { for (const h of ctx.COMMIT_HOOKS) h(n, null, now); for (const h of ctx.NORM_HOOKS) h(n, JSON.parse(JSON.stringify(n))); return n; };
  const n = { name: 'Avel', stock: { food: 2000, timber: 2000, iron: 2000, oil: 0, goods: 2000 }, tly: {} };
  n._jv = { v: 'b_x1y2z3', w: 'u', id: 'up0001', k: 'rail', lv: 3, o: 1 }; run(n);
  assert.deepEqual(n.stock, { food: 2000, timber: 1000, iron: 1800, oil: 0, goods: 1875 }, 'level III: 2.5 times the half');
  assert.deepEqual(plain(n.jvp[0]), { v: 'b_x1y2z3', w: 'u', id: 'up0001', k: 'rail', lv: 3, t: NOW, o: 1 });
  n._jvf = ['u:b_x1y2z3:up0001']; run(n);
  assert.equal(n.jvp[0].f, 1, 'filed');
  n._jvb = 'u:b_x1y2z3:up0001'; run(n);
  assert.deepEqual(n.stock, { food: 2000, timber: 2000, iron: 2000, oil: 0, goods: 2000 }, 'given back whole');
  assert.equal(n.jvp, undefined);
  n._jv = { v: 'b_x1y2z3', w: 'u', id: 'up0002', k: 'road', lv: 2 }; run(n);
  n._jvs = ['u:b_x1y2z3:up0002']; run(n);
  assert.equal(n.tly.jvlv2, 1, 'level II counted'); assert.equal(n.tly.jvj, undefined, 'not as a new venture');
  /* a sea tunnel's part takes food and gives it back; one paid before 26 Dec 2026 took none, and gives none */
  const sea = { name: 'Avel', stock: { food: 2000, timber: 2000, iron: 2000, oil: 2000, goods: 2000 }, tly: {} }, full = { ...sea.stock };
  sea._jv = { v: 'b_x1y2z3', w: 'u', id: 'up0003', k: 'tunnel', lv: 2 }; run(sea);
  assert.deepEqual(sea.stock, { food: 1300, timber: 1700, iron: 1430, oil: 1820, goods: 1625 }); assert.equal(sea.jvp[0].fd, 1, 'kept through a load');
  sea._jvb = 'u:b_x1y2z3:up0003'; run(sea);
  assert.deepEqual(sea.stock, full, 'given back whole');
  sea.jvp = [{ v: 'b_x1y2z3', w: 'u', id: 'up0004', k: 'tunnel', lv: 2, t: NOW }]; sea.stock = { food: 1000, timber: 1700, iron: 1430, oil: 1820, goods: 1625 };
  sea._jvb = 'u:b_x1y2z3:up0004'; run(sea);
  assert.deepEqual(sea.stock, { ...full, food: 1000 }, 'no food that was never paid');
  /* a line's proposal keeps its members, stations and the nations it crosses; spent, it counts for Many Stations */
  n._jv = { id: 'line0001', w: 'a', k: 'road', to: 'b', ca: 1, cb: 9, path: [1, 2, 3, 4, 5, 6, 7, 8, 9], m: ['a', 'b', 'c'], c: [1, 5, 9], cr: ['x'], ln: 1, pl: 1 }; run(n);
  const e = n.jvp.find(q => q.id === 'line0001');
  assert.deepEqual([e.m, e.c, e.cr, e.ln], [['a', 'b', 'c'], [1, 5, 9], ['x'], 1]);
  n._jvs = ['line0001']; run(n);
  assert.equal(n.tly.jvline, 1); assert.equal(n.tly.jvj, 1);
  /* leaving a line costs goodwill with every other member; a right of way granted is counted */
  n.gw = { b: 5 }; n._jvg = ['b', 'c']; n._jvt = ['jvway', 'nope']; run(n);
  assert.deepEqual(plain(n.gw), { b: -5, c: -10 }); assert.equal(n.tly.jvway, 1); assert.equal(n.tly.nope, undefined);
  /* a line longer than a pair may be is kept; a pair that long is not */
  const long = Array.from({ length: 40 }, (_, i) => i);
  const d = { jvp: [{ id: 'line0002', w: 'a', k: 'rail', to: 'b', ca: 0, cb: 39, path: long, m: ['a', 'b', 'c', 'd'], c: [0, 13, 26, 39], t: NOW }, { id: 'pair0001', w: 'a', k: 'rail', to: 'b', ca: 0, cb: 39, path: long, t: NOW }] };
  const m = {}; for (const h of ctx.NORM_HOOKS) h(m, d);
  assert.deepEqual(m.jvp.map(q => q.id), ['line0002']);
});

test('the server answers the new requests, drops a deleted nation from a line, and the game shows all of it', () => {
  const ven = read('functions/ventures.js'), civic = read('functions/civic.js');
  assert.match(ven, /const OPS = \{ airName, jvOffer, jvAnswer, jvCancel, jvEnd, jvGrant, jvUp, jvUpAnswer, jvRound, /, 'part 3 adds the board’s three');
  assert.match(civic, /isVentureOp\(op\) \? \[\['jv:' \+ uid, 30, 1 \/ 3\]\]/, 'paced as the others are');
  assert.match(ven, /where\('w', 'array-contains', uid\)/, 'a deleted nation crossed loses its right of way');
  assert.match(ven, /jvLeave\(V, uid, now\)/, 'a deleted station at an end leaves its line');
  /* the game */
  assert.match(html, /for\(const V of jvIncoming\(now\)\)\{const a=jvAsk\(V,now\),x=findNation\(a\.from\);/, 'the Diplomacy page names who asks');
  assert.match(html, /\$\{jvFormHTML\(T,now,busy\)\}/);
  for (const id of ['dip-jvlv2', 'dip-jvlv3', 'dip-jvline', 'dip-jvway']) assert.match(html, new RegExp(`achDef\\('dip','${id}'`), id);
  assert.match(html, /<p><b>Regional lines\.<\/b>/); assert.match(html, /<p><b>Right of way\.<\/b>/); assert.match(html, /<p><b>Levels\.<\/b>/);
  assert.match(html, /jvLevel,jvNowLine,jvWays,jvAcross,jvLeg,jvLineSite,jvLineWhyNot,jvNextStations,jvUpWhyNot,jvRoundSite,jvGivesV,jvCostAt,ask:/);
  assert.match(html, /if\(jvIsLine\(V\)\)for\(const c of LN\.c\)/, 'the map draws a line’s stations');
  assert.match(html, /DISPATCH_SOURCES\.push\(ctx=>\{\n  if\(!ctx\|\|\(ctx\.reg&&ctx\.reg!==REG\.id\)\|\|!JV\.docs\.size\)return \[\];const out=\[\];\n  for\(const V of JV\.docs\.values\(\)\)\{if\(jvVoid\(V\)\|\|!\(V\.st==='active'\|\|V\.st==='ending'\)\)continue;\n    if\(jvIsLine\(V\)/);
});
