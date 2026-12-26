// Land cut off from your capital (1 December 2026). The owner asked for "a small resource cost to places not
// connected by land hexes, the further away the costlier" and picked ideas 2 and 3, 4, 6, 13, 19, 20, 21 and 24, with
// food beside goods and oil. Checked with the game's own mpCut* code, cut from its source and run on a small map: a
// mainland strip with islands off its east coast, so the capital can be walked to some of the nation's land and not
// to the rest.
// Run with: node --test test/cut-off-land.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const line = start => { const a = source.indexOf(start); assert.ok(a > 0, `the game still has ${start}`); return source.slice(a, source.indexOf('\n', a)); };
const cut = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from} … ${to}`); return source.slice(a, b); };
const vars = s => s.replace(/^(const|let) /gm, 'var ');
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;
const DAY = 864e5;

const CODE = [
  line('const MP_CITY_GROW=2,'), line('const MP_TYPES={road:'), line('const MP_BRIDGE=3,'), line('const MP_TUNNEL=6,'),
  line('const mpCell=c=>'), line('const mpAdjacent=(a,b)=>'), line('function pol(n){'),
  cut('function mpRouteShape(r){', 'function mpRouteStatus(r,T,hi,byCell,now=Date.now()){'),
  cut('function mpRouteStatus(r,T,hi,byCell,now=Date.now()){', '/* the hexes of a road or railway'),
  cut('function mpLiveCells(r,T,hi){', '/* how much of its own yield'),
  cut('const MP_CUT={', '/* the charge, hung on the city aggregate'),
].join('\n');

/* An odd-r map COLS×ROWS of deep water with land where land(r,c) says, laid out as test/war-cut-off.test.mjs does. */
function makeMap(COLS, ROWS, land) {
  const N = COLS * ROWS, T = new Uint8Array(N), nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c; T[i] = land(r, c) ? 3 : 0; cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const odd = r & 1, ds = odd ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = rr * COLS + cc; });
  }
  return { N, T, nbr, cx, cy, COLS, ROWS };
}

const COLS = 24, ROWS = 9, at = (r, c) => r * COLS + c;
/* the mainland (rows 3 to 5, cols 2 to 7), an islet one hex off its coast, a three-hex island further out, a
   two-hex island to the south, and a lone hex far to the east */
const MAINLAND = [], ISLET = [at(4, 9)], ISLE = [at(4, 11), at(4, 12), at(4, 13)], SOUTH = [at(7, 11), at(7, 12)], FAR = [at(4, 20)];
for (let r = 3; r <= 5; r++) for (let c = 2; c <= 7; c++) MAINLAND.push(at(r, c));
const ALL_LAND = new Set([...MAINLAND, ...ISLET, ...ISLE, ...SOUTH, ...FAR]);
const MAP = makeMap(COLS, ROWS, (r, c) => ALL_LAND.has(at(r, c)));
const CAP = at(4, 4);
const nbrsOf = c => { const out = []; for (let d = 0; d < 6; d++) { const v = MAP.nbr[c * 6 + d]; if (v >= 0) out.push(v); } return out; };
/* the shortest path from a to b whose every hex in between is water, for a shipping lane or a bridge */
function wetPath(a, b) {
  const prev = new Map([[a, -1]]), q = [a];
  for (let i = 0; i < q.length; i++) for (const v of nbrsOf(q[i])) {
    if (prev.has(v)) continue; prev.set(v, q[i]);
    if (v === b) { const p = [v]; while (p[0] !== a) p.unshift(prev.get(p[0])); return p; }
    if (MAP.T[v] < 2) q.push(v);
  }
  assert.fail(`no water path from ${a} to ${b}`);
}
/* a route record the game's own mpRouteShape accepts, finished long ago */
function route(k, path) {
  const mins = { road: 15, rail: 30, sea: 20, bridge: 180, tunnel: 360 }[k];
  return { id: k + '-' + path[0], k, a: path[0], b: path[path.length - 1], path, t: 1, d: 1 + (path.length - 1) * mins * 60000, reg: 'meridian' };
}

/* a world holding the given land hexes, with the given cities, routes and policies */
function world({ own = [...ALL_LAND], cities = [], infra = [], policies = {}, npc = false, water = [] } = {}) {
  const owner = new Int32Array(MAP.N).fill(-1);
  for (const c of own.concat(water)) owner[c] = 0;
  const n = { name: 'Testland', reg: 'meridian', policies, infra };
  const T = { list: [{ id: 'me', n, cap: CAP, npc }], owner, byId: { me: 0 }, occ: new Int8Array(MAP.N), isCap: new Int8Array(MAP.N) };
  T.isCap[CAP] = 1;
  const all = cities.map(q => ({ c: q.c, hi: 0, active: true, done: q.done || [], nm: q.nm || 'A city' }));
  const CS = { all, byCell: new Map(all.map(ct => [ct.c, ct])) };
  const ctx = { Math, Map, Set, Object, Array, Number, Date, MAP, DAY, REG: { id: 'meridian' }, REG_BY_ID: { meridian: { id: 'meridian' } }, rsFxN: () => new Proxy({}, { get: () => 0 }) };
  vm.createContext(ctx);
  vm.runInContext(vars(CODE), ctx);
  return { ctx, T, CS, n, places: ctx.mpCutPlaces(T, 0, CS, ctx.mpCutLand(T)[0], null) };
}
const byCells = (places, cells) => places.find(p => p.cells.length === cells.length && cells.every(c => p.own.has(c)));
const K = () => world({ own: MAINLAND }).ctx.MP_CUT;

test('the rule: food the largest of three rates a hex a day, half for a harbour of its own, less for shipping and the navy law', () => {
  const C = K();
  assert.deepEqual({ ...C.rate }, { food: 0.06, goods: 0.04, oil: 0.03 });
  assert.ok(C.rate.food > C.rate.goods && C.rate.goods > C.rate.oil, 'food is the sink the economy wants most');
  assert.equal(C.cityFood, 0.4);
  assert.equal(C.harbour, 0.5);
  assert.equal(C.ship, 0.7);
  assert.equal(C.navy, 0.8);
  assert.equal(C.min, 0.05);
  assert.equal(C.gapMax, 36);
  assert.ok(near(C.harbour * C.ship * C.navy, 0.28), 'all three together leave a little over a quarter');
});

test('land the capital can be walked to pays nothing', () => {
  assert.equal(world({ own: MAINLAND }).places.length, 0);
});

test('each piece the capital cannot reach is a place of its own, and open water of yours is not land', () => {
  const { places } = world({ water: [at(4, 15), at(4, 16)] });
  assert.equal(places.length, 4, 'the islet, the island, the southern island and the far hex');
  assert.equal(places.map(p => p.cells.length).sort((a, b) => a - b).join(','), '1,1,2,3');
  for (const p of places) for (const c of p.cells) assert.ok(MAP.T[c] >= 2, 'only land is billed');
  assert.ok(!places.some(p => p.own.has(at(4, 15))), 'a water hex you hold is never cut-off land');
  for (const c of MAINLAND) assert.ok(!places.some(p => p.own.has(c)), 'the mainland is not in a place');
});

test('the gap is the hexes of water or foreign land in the way, and the bill goes up with its square root', () => {
  const { places } = world();
  const islet = byCells(places, ISLET), isle = byCells(places, ISLE), far = byCells(places, FAR);
  assert.equal(islet.gap, 1, 'one hex of water between the islet and the coast');
  assert.equal(isle.gap, 3);
  assert.equal(far.gap, 12);
  const C = K();
  assert.ok(near(isle.bill.food, C.rate.food * 3 * Math.sqrt(3)), 'three hexes, times the root of three');
  assert.ok(near(isle.bill.goods, C.rate.goods * 3 * Math.sqrt(3)));
  assert.ok(near(isle.bill.oil, C.rate.oil * 3 * Math.sqrt(3)));
  assert.ok(near(far.bill.food / islet.bill.food, Math.sqrt(12)), 'twelve hexes away costs the root of twelve');
  assert.ok(far.bill.food < C.rate.food * 12, 'far less than a straight multiple of the gap');
});

test('every hex of one island is priced off the island’s own gap, and the places are listed dearest first', () => {
  const { places } = world(), isle = byCells(places, ISLE);
  assert.ok(near(isle.bill.food / isle.cells.length, K().rate.food * Math.sqrt(isle.gap)));
  for (let i = 1; i < places.length; i++) assert.ok(places[i - 1].tot >= places[i].tot, 'dearest first');
});

test('a place too small to matter is free, and what serves it is why', () => {
  const { ctx } = world({ own: MAINLAND });
  const q = ctx.mpCutBill({ cells: [0], gap: 1, cities: [], harbour: true, ship: true }, true);
  assert.equal(q.free, true);
  assert.equal(q.tot, 0);
  assert.deepEqual({ ...q.bill }, { food: 0, goods: 0, oil: 0 });
  assert.ok(near(q.k, 0.28));
  const bare = ctx.mpCutBill({ cells: [0], gap: 1, cities: [], harbour: false, ship: false }, false);
  assert.equal(bare.free, false, 'the same hex with nothing to serve it does pay');
  assert.ok(near(bare.tot, 0.13));
});

test('a city out on a place has people to feed, and its Harbour halves the whole bill', () => {
  const plain = byCells(world().places, ISLE);
  const withCity = byCells(world({ cities: [{ c: at(4, 12) }] }).places, ISLE);
  const C = K();
  assert.equal(withCity.cities.length, 1);
  assert.equal(withCity.harbour, false);
  assert.ok(near(withCity.bill.food - plain.bill.food, C.cityFood * Math.sqrt(3)), 'its people cost food, not goods or oil');
  assert.ok(near(withCity.bill.goods, plain.bill.goods));
  assert.ok(near(withCity.bill.oil, plain.bill.oil));
  const withHarbour = byCells(world({ cities: [{ c: at(4, 12), done: ['harbour'] }] }).places, ISLE);
  assert.equal(withHarbour.harbour, true);
  assert.ok(near(withHarbour.tot, withCity.tot * C.harbour), 'a Harbour of its own halves it');
});

test('the Blue-Water Navy law takes a fifth off every place', () => {
  const plain = world(), navy = world({ policies: { navalFleet: 1 } }), C = K();
  assert.equal(plain.places.length, navy.places.length);
  for (const p of plain.places) {
    const q = byCells(navy.places, p.cells);
    assert.ok(near(q.tot, p.tot * C.navy), `${p.cells.length} hexes at a gap of ${p.gap}`);
  }
});

test('a working shipping connection lightens a place but does not join it', () => {
  const lane = wetPath(at(4, 7), ISLE[0]);
  assert.ok(lane.length > 2 && lane.slice(1, -1).every(c => MAP.T[c] < 2), 'a lane of open water between two shores');
  const city = [{ c: at(4, 7), done: ['harbour'], nm: 'Portmouth' }];
  const w = world({ cities: city, infra: [route('sea', lane)] });
  const isle = byCells(w.places, ISLE);
  assert.ok(isle, 'the island is still cut off: a lane is not a land link');
  assert.equal(isle.ship, true);
  const plain = byCells(world({ cities: city }).places, ISLE);
  assert.equal(plain.ship, false);
  assert.ok(near(isle.tot, plain.tot * K().ship), 'and pays three tenths less');
});

test('a bridge or a sea tunnel joins the place, so nothing is cut off there at all', () => {
  const span = wetPath(ISLET[0], at(4, 7));
  assert.equal(span.length, 3, 'one hex of water to bridge');
  for (const k of ['bridge', 'tunnel']) {
    const w = world({ infra: [route(k, span)] });
    assert.ok(!byCells(w.places, ISLET), `an Active ${k} counts as land for the fill`);
    assert.ok(byCells(w.places, ISLE), 'the island further out is untouched');
    assert.equal(w.places.length, 3);
  }
  const unfinished = { ...route('bridge', span), t: Date.now(), d: Date.now() + 2 * 180 * 60000 };
  assert.ok(byCells(world({ infra: [unfinished] }).places, ISLET), 'a bridge still going up joins nothing yet');
});

test('computer nations pay nothing', () => {
  assert.equal(world({ npc: true }).places.length, 0);
});

test('it is wired into the economy, the breakdown, the map and the help', () => {
  assert.match(source, /dem\[r\]\[i\]\+=a\.up\[r\]\+\(\(a\.upX&&a\.upX\[r\]\)\|\|0\);/, 'economy counts a.upX as demand beside building upkeep');
  assert.ok(source.includes('a.upX=up;a.cutUp=up;'), 'the city aggregate carries it');
  assert.ok(source.includes('Land cut off from your capital ('), 'the stockpile breakdown gives it a line of its own');
  assert.ok(source.includes('data-mp-opt="cut"'), 'the map key can turn the shading off');
  assert.ok(source.includes('mp-cut-plan'), 'the expansion planner says what a plan would cost');
  assert.ok(source.includes("achDef('land','land-cut1'") && source.includes("achDef('land','land-cut2'"), 'two achievements');
  assert.match(source, /Land cut off from your capital\.<\/b> Land you hold but cannot walk to/, 'Help explains it');
});

/* The shape of the cut-off land (what the capital reaches, the places, their gaps) is kept with the territory, and the gap
   is measured on one list for the whole map (24 December 2026: the cities and the economy are worked out again at every save
   in the region, and the gaps took most of that). Checked against the plain way of working it out, as it was before. */
const WORN = { gap(M, max, cells, reach) {
  const seen = new Set(cells); let front = cells.slice();
  for (let step = 1; step <= max + 1 && front.length; step++) { const next = [];
    for (const c of front) for (let d = 0; d < 6; d++) { const v = M.nbr[c * 6 + d]; if (v < 0 || seen.has(v)) continue; seen.add(v); if (reach.has(v)) return Math.max(1, step - 1); next.push(v); }
    front = next; }
  return max;
} };
const flood = (M, from, ok) => { const seen = new Set([from]), q = [from]; for (let i = 0; i < q.length; i++) for (let d = 0; d < 6; d++) { const v = M.nbr[q[i] * 6 + d]; if (v >= 0 && !seen.has(v) && ok(v)) { seen.add(v); q.push(v); } } return seen; };

test('on 80 random maps the places and their gaps are the ones the plain way finds, and asking again gives the same', () => {
  const W = world({ own: MAINLAND }); let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; let seen = 0;
  for (let k = 0; k < 80; k++) {
    const R = 8 + Math.floor(rnd() * 20), C = 10 + Math.floor(rnd() * 34), wet = 0.2 + rnd() * 0.6, land = Array.from({ length: R * C }, () => rnd() > wet), M = makeMap(C, R, (r, c) => land[r * C + c]);
    const cap = land.indexOf(true), own = land.flatMap((x, c) => x && (c === cap || rnd() > 0.25) ? [c] : []), owner = new Int32Array(M.N).fill(-1); for (const c of own) owner[c] = 0;
    W.ctx.MAP = M; const T = { ...W.T, owner, list: [{ ...W.T.list[0], cap }] }, cells = W.ctx.mpCutLand(T)[0], ask = () => [...W.ctx.mpCutPlaces(T, 0, W.CS, cells, null)].map(p => [[...p.cells].sort((a, b) => a - b).join(), p.gap]).sort();
    const mine = v => land[v] && owner[v] === 0, reach = flood(M, cap, mine), want = [], done = new Set();
    for (const c of own) if (!reach.has(c) && !done.has(c)) { const g = [...flood(M, c, mine)].sort((a, b) => a - b); g.forEach(x => done.add(x)); want.push([g.join(), WORN.gap(M, 36, g, reach)]); }
    want.sort(); for (const again of ['', ', asked again']) assert.equal(JSON.stringify(ask()), JSON.stringify(want), 'map ' + k + again); seen += want.length;
  }
  assert.ok(seen > 500, seen + ' places compared');
});
test('the kept shape follows the land and the bridges: a bridge that opens or goes, and a new territory, are seen at once', () => {
  const W = world(), { ctx, T, CS, n } = W, cells = ctx.mpCutLand(T)[0], ask = (t = T, land = cells) => ctx.mpCutPlaces(t, 0, CS, land, null).length;
  assert.equal(ask(), 4); n.infra = [route('bridge', wetPath(at(4, 7), ISLET[0]))]; assert.equal(ask(), 3, 'the bridge joins the islet');
  n.infra = []; assert.equal(ask(), 4, 'and without it the islet is cut off again');
  const T2 = { ...T, owner: T.owner.slice() }; T2.owner[FAR[0]] = -1; assert.equal(ask(T2, ctx.mpCutLand(T2)[0]), 3, 'the far hex given up'); assert.equal(ask(), 4);
  const a = ctx.mpCutPlaces(T, 0, CS, cells, null)[0]; CS.all.push({ c: a.cells[0], hi: 0, active: true, done: ['harbour'], nm: 'New' });
  assert.equal(ctx.mpCutPlaces(T, 0, CS, cells, null).find(p => p.own.has(a.cells[0])).harbour, true, 'its cities and its bill are worked out each time');
});
test('a new land map keeps the shape of a nation whose land, capital and crossings stayed the same, and works out any other again', () => {
  const W = world(), { ctx, T, CS, n } = W, f = ctx.mpCutShape; let k = 0; ctx.mpCutShape = (...a) => { k++; return f(...a); };
  const again = (x = {}) => { const t = { ...T, owner: T.owner.slice(), ...x }, at = k, p = ctx.mpCutPlaces(t, 0, CS, ctx.mpCutLand(t)[0], null); return [k - at, JSON.stringify(p.map(q => [q.cells.length, q.gap, q.tot]))]; };
  const first = again()[1]; assert.deepEqual(again(), [0, first], 'the same land'); assert.deepEqual(again({ list: [{ ...T.list[0] }] }), [0, first], 'a new record, the same land');
  const o = T.owner.slice(); o[FAR[0]] = -1; o[MAP.T.indexOf(0)] = 1; assert.equal(again({ owner: o })[0], 1, 'a hex less'); assert.deepEqual(again(), [1, first], 'and back');
  const swap = T.owner.slice(); swap[SOUTH[0]] = -1; const a = again({ owner: swap }); const other = T.owner.slice(); other[ISLE[0]] = -1; const b = again({ owner: other }); assert.equal(b[0], 1, 'as many hexes, but others'); assert.notEqual(a[1], b[1]);
  again(); assert.equal(again({ list: [{ ...T.list[0], cap: ISLE[1] }] })[0], 1, 'another capital');
  again(); n.infra = [route('bridge', wetPath(at(4, 7), ISLET[0]))]; const c = again(); assert.equal(c[0], 1, 'a bridge opened'); assert.notEqual(c[1], first);
});
