// Marches (functions/ca-march-core.js, ca-march.js and ca-march-due.js; docs/ca-marches.md; #825):
//   - speeds by branch and tier, on a straight line between tiers I, V and X, and a division at its slowest unit's pace;
//   - the ground: own land's roads and rail, friendly land and sea tunnels as roads, enemy land, held hexes and shallow sea
//     as they are; the time of each hex on the region's clock (the Forbidden Reach four times as fast);
//   - the game's own grid (MAP.nbr), and routes checked: a line of neighbours from the base, on the map, no deep sea, a few
//     hexes of shallow sea in a row, tunnels, ending on land;
//   - the fastest route by time, the same every time, and one the server takes;
//   - the time left worked out again when the ground changes: behind kept, the share of the leg under way kept, the rest
//     on the new ground (and a property test);
//   - in the resolver: a march arrives; the ground's event times again the marches through its hexes, moves their
//     arrivals, leaves alone one arriving in the same run, counts two changes in one run, and drops a bad one;
//   - set out through the forces and the resolver, refused while ca1 is off in a real region;
//   - the config's entries, the game's copy current and lent, the index, and the build's shallow sea.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as K from '../functions/ca-march-core.js';
import * as MD from '../functions/ca-march-due.js';
import * as MS from '../functions/ca-march.js';
import * as R from '../functions/ca-resolver.js';
import { caPartsOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import { regionGrid, regionLand, landRuns } from '../functions/ca-bases.js';
import { current as lazyNow, catOf } from '../tools/ca-march-lazy.mjs';
import IDX from '../firestore.indexes.json' with { type: 'json' };
import CFG from '../functions/ca-config.json' with { type: 'json' };

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } });
const H = K.HOUR_MS, CFG0 = K.marchCfg(() => undefined);
const reach = ms => regionMs('forbidden', ms);
/* a seeded random number, so a failure can be told again */
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const tank1 = { m: 'landship', u: { 1: 3 } }, rifle1 = { m: 'boltRifle', u: { 1: 4 } };

test('speeds: hexes an hour by branch at tiers I, V and X, on a straight line between them', () => {
  assert.deepEqual(CFG0.speed, { infantry: [2, 4, 8], artillery: [2, 5, 10], tanks: [3, 6, 12] });
  assert.deepEqual([CFG0.road, CFG0.rail, CFG0.sea, CFG0.max], [1.5, 2, 3, 120]);
  const s = [2, 4, 8];
  assert.deepEqual([1, 2, 3, 4, 5].map(t => K.tierSpeed(s, t)), [2, 2.5, 3, 3.5, 4]);
  assert.deepEqual([6, 7, 8, 9, 10].map(t => +K.tierSpeed(s, t).toFixed(6)), [4.8, 5.6, 6.4, 7.2, 8]);
  assert.equal(K.tierSpeed(s, 0), 2, 'below tier I counts as tier I');
  assert.equal(K.tierSpeed(s, 14), 8, 'beyond tier X as tier X');
  /* the config's values, and the defaults where one is missing or wrong */
  const c = K.marchCfg(k => ({ 'march.speed.tanks': [4, 8, 16], 'march.road': 1.25, 'march.sea': 0, 'march.speed.infantry': [1, 2], 'march.max': 0 })[k]);
  assert.deepEqual(c.speed.tanks, [4, 8, 16]);
  assert.deepEqual(c.speed.infantry, [2, 4, 8], 'a list of the wrong length is not taken');
  assert.equal(c.road, 1.25); assert.equal(c.sea, 0, 'no sea crossing at all is a value'); assert.equal(c.max, 120);
});

test('a division marches at the pace of its slowest unit; empty battalions and unknown models do not count', () => {
  const CAT = MS.MARCH_CAT;
  const p = K.marchPace([tank1, rifle1], CAT, CFG0, false);
  assert.deepEqual({ sp: p.sp, m: p.m, branch: p.branch, tier: p.tier }, { sp: 2, m: 'boltRifle', branch: 'infantry', tier: 1 });
  assert.equal(K.marchPace([tank1], CAT, CFG0).sp, 3);
  assert.equal(K.marchPace([tank1, { m: 'boltRifle', u: { 1: 0 } }, { m: 'nope', u: { 1: 9 } }, null], CAT, CFG0).sp, 3);
  /* a tier III assault rifle (infantry 3.0 h⁻¹) against a tier I landship (3.0): a tie goes to the lower model id */
  assert.equal(K.marchPace([{ m: 'assaultRifle', u: { 2: 1 } }, tank1], CAT, CFG0).m, 'assaultRifle');
  const none = K.marchPace([], CAT, CFG0);
  assert.equal(none.sp, 0); assert.equal(none.m, '');
  /* the rail is never slower than the road */
  const q = K.marchPace([tank1], CAT, { ...CFG0, road: 1.5, rail: 1.2 }, true);
  assert.equal(q.rail, 1.5); assert.equal(q.rapid, true);
  assert.deepEqual(MS.MARCH_CAT, catOf(JSON.parse(read('functions/ca-models.json'))), 'the server and the game read the same catalogue');
});

test('the ground: own land by road (1.5×) or rail (2×), friendly land and tunnels by road, the rest as it is', () => {
  const p = { sp: 3, road: 1.5, rail: 2, rapid: false }, r = { ...p, rapid: true };
  assert.deepEqual('ofteh s'.split('').map(g => K.groundMult(g, p)), [1.5, 1.5, 1.5, 1, 1, 0, 1]);
  assert.deepEqual('ofteh'.split('').map(g => K.groundMult(g, r)), [2, 1.5, 1.5, 1, 1]);
  assert.equal(K.legMs('x', p), Infinity); assert.equal(K.legMs('e', { ...p, sp: 0 }), Infinity);
  /* the design's example: a tier I tank division 12 hexes from its target arrives in 4 hours, a tier X one in 1 hour */
  const tanks = K.marchPace([tank1], MS.MARCH_CAT, CFG0), g = 'o' + 'e'.repeat(12);
  assert.equal(K.marchTimes(g, tanks, 0).at(-1), 4 * H);
  assert.equal(K.marchTimes(g, { ...tanks, sp: K.tierSpeed(CFG0.speed.tanks, 10) }, 0).at(-1), 1 * H);
  /* on its own roads, and by rail */
  assert.equal(K.marchTimes('o'.repeat(13), tanks, 0).at(-1), Math.round(H / 4.5) * 12);
  assert.equal(K.marchTimes('o'.repeat(13), { ...tanks, rapid: true }, 0).at(-1), 2 * H);
  /* the time of each hex, from the start */
  assert.deepEqual(K.marchTimes('oes', tanks, 1000), [1000, 1000 + H / 3, 1000 + 2 * H / 3]);
  assert.equal(K.marchSea('oes'), true); assert.equal(K.marchSea('ote'), false);
});

test('times run on the region clock: the Forbidden Reach four times as fast, the real regions as they are', () => {
  const tanks = K.marchPace([tank1], MS.MARCH_CAT, CFG0), g = 'o' + 'e'.repeat(12);
  assert.equal(K.marchTimes(g, tanks, 0, reach).at(-1), 1 * H);
  assert.equal(K.marchTimes(g, tanks, 0, ms => regionMs('meridian', ms)).at(-1), 4 * H);
  assert.match(read('functions/ca-march.js'), /marchTimes\(g, p, now, ms => regionMs\(reg, ms\)\)/);
  assert.match(read('functions/ca-march-due.js'), /marchAgain\(m, ev\.at, \{ \.\.\.L\.G, \.\.\.own\.change \}, ms => regionMs\(ctx\.reg, ms\)\)/);
});

/* the game's grid, cut from its source with stand-in sizes */
function gameGeom(cols, rows) {
  const src = read('game/parts/js/0020-forbidden-reach.js'), a = src.indexOf('function genGeom(COLS,ROWS){'), b = src.indexOf('return {COLS,ROWS,N,W,H,cx,cy,nbr};', a);
  assert.ok(a >= 0 && b > a, 'the game makes its grid in genGeom');
  return vm.runInNewContext(src.slice(a, b) + 'return {COLS,ROWS,N,W,H,cx,cy,nbr};}\ngenGeom(' + cols + ',' + rows + ');', { HEX_W: 1, HEX_R: 1 });
}

test('the grid is the game’s own: odd rows shifted half a hex, no step over the edge of the map', () => {
  for (const [cols, rows] of [[7, 5], [12, 9], [3, 3]]) {
    const G = gameGeom(cols, rows);
    for (let c = 0; c < cols * rows; c++) {
      const want = [...G.nbr.slice(c * 6, c * 6 + 6)].filter(x => x >= 0);
      assert.deepEqual(K.marchNbrs(c, cols, rows), want, `hex ${c} of ${cols}×${rows}`);
    }
  }
  assert.deepEqual(K.marchNbrs(0, 12, 9).sort((a, b) => a - b), [1, 12], 'a corner: no wrap from west to east');
  assert.deepEqual(K.marchNbrs(-1, 12, 9), []); assert.deepEqual(K.marchNbrs(108, 12, 9), []);
});

/* a small map: 12 × 6 hexes of land, with shallow and deep sea where it is set */
function map({ shallow = [], deep = [] } = {}) {
  const cols = 12, rows = 6, N = cols * rows, land = new Uint8Array(N).fill(1), sh = new Uint8Array(N);
  for (const c of shallow) { land[c] = 0; sh[c] = 1; }
  for (const c of deep) { land[c] = 0; sh[c] = 0; }
  return { cols, rows, land, shallow: sh };
}
const row0 = n => Array.from({ length: n }, (_, i) => i);   /* hexes 0, 1, … along the first row: each east of the one before */

test('a route is checked: a line of neighbours from the base, on the map, at most march.max legs, ending on land', () => {
  const M = map(), ck = (h, g, more = {}) => K.marchCheck({ h, g, from: 0, ...M, cfg: CFG0, ...more });
  assert.equal(ck(row0(5), 'oeeee'), '');
  assert.equal(ck([0, 12, 25], 'oee'), '', 'south, then south-east: odd rows shifted');
  assert.equal(ck([0, 13], 'oe'), 'ca_mar_route', 'not a neighbour of an even row');
  assert.equal(ck([0], 'o'), 'ca_mar_route');
  assert.equal(ck(row0(3), 'oe'), 'ca_mar_route', 'one letter a hex');
  assert.equal(ck([0, 2, 3], 'oee'), 'ca_mar_route', 'a gap');
  assert.equal(ck([0, 1, 0, 1], 'oeee'), 'ca_mar_route', 'a hex twice');
  assert.equal(ck(row0(5), 'oeeee', { cfg: { ...CFG0, max: 3 } }), 'ca_mar_long');
  assert.equal(ck(row0(4), 'oeeee'.slice(0, 4), { cfg: { ...CFG0, max: 3 } }), '');
  assert.equal(ck([0, 1, 72], 'oee'), 'ca_mar_map');
  assert.equal(ck([0, 1, 1.5], 'oee'), 'ca_mar_map');
  assert.equal(ck([1, 2], 'oe'), 'ca_mar_from', 'from its own base');
  assert.equal(ck(row0(3), 'eee'), 'ca_mar_from', 'which stands on its own land');
  assert.equal(ck(row0(3), 'oez'), 'ca_mar_ground');
  assert.equal(ck(row0(3), 'oes'), 'ca_mar_ground', 'land is not sea');
  assert.equal(ck(row0(3), 'oeo', {}), '');
});

test('water: shallow sea only, at most march.sea hexes in a row; made land and tunnels; never deep sea; never ending at sea', () => {
  const M = map({ shallow: [2, 3, 4, 5], deep: [7, 8] }), ck = (h, g, more = {}) => K.marchCheck({ h, g, from: 0, ...M, cfg: CFG0, ...more });
  assert.equal(ck(row0(5), 'oesss'), 'ca_mar_to');
  assert.equal(ck(row0(7), 'oesssse'), 'ca_mar_sea', 'four hexes of shallow sea in a row');
  assert.equal(ck(row0(7), 'oesssse', { cfg: { ...CFG0, sea: 4 } }), '');
  assert.equal(ck(row0(7), 'oesssee', { cfg: { ...CFG0, sea: 4 } }), '', 'hex 6 is land again');
  assert.equal(ck(row0(5), 'oesse'), '', 'hex 4 made land by someone: a land letter on shallow sea is taken');
  assert.equal(ck(row0(8), 'oessseee', { cfg: { ...CFG0, sea: 4 } }), 'ca_mar_deep');
  assert.equal(ck(row0(8), 'oessseee', { cfg: { ...CFG0, sea: 4 }, made: [7] }), '', 'its own made land on deep sea');
  assert.equal(ck(row0(9), 'oessseeee', { cfg: { ...CFG0, sea: 4 }, made: [7] }), 'ca_mar_deep', 'hex 8 is deep too');
  assert.equal(ck(row0(9), 'oesssoooe', { cfg: { ...CFG0, sea: 4 }, made: new Set([7, 8]) }), '', 'its own made land on deep sea');
  assert.equal(ck(row0(9), 'oesssoese', { cfg: { ...CFG0, sea: 4 } }), 'ca_mar_deep', 'shallow sea is not deep sea');
  /* a sea tunnel: under any water, a tunnel of its own, and no sea crossing */
  assert.equal(ck(row0(10), 'oettttette', { tunnels: [2, 3, 4, 5, 7, 8] }), '');
  assert.equal(ck(row0(10), 'oettttette', { tunnels: [2, 3, 4, 5, 7] }), 'ca_mar_tunnel');
  assert.equal(ck(row0(10), 'oettttttte', { tunnels: [2, 3, 4, 5, 6, 7, 8] }), 'ca_mar_tunnel', 'hex 6 is land: no tunnel there');
  assert.equal(ck(row0(3), 'oet', { tunnels: [2] }), 'ca_mar_to', 'a tunnel of its own, but a march ends on land');
  assert.equal(ck([0, 1, 13], 'oet', { tunnels: [13] }), 'ca_mar_tunnel', 'a tunnel letter on land');
});

/* a map for routes: own land west, enemy land east, a band of the region's shallow sea down the middle; '' is closed */
function routeMap(cols = 14, rows = 9, at = (c, r) => (c < 5 ? 'o' : c === 7 ? 's' : 'e')) {
  const g = new Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) g[r * cols + c] = at(c, r);
  return { cols, rows, groundOf: c => g[c] || '' };
}

test('the fastest route, by time: by road where it pays, the same every time, and one the server takes', () => {
  const p = K.marchPace([tank1], MS.MARCH_CAT, CFG0);
  /* along the first row from the west to the east: 13 legs, 4 by road, then the strait, then enemy land */
  const RM = routeMap(), from = 0, to = 13;
  const a = K.marchRoute({ from, to, ...RM, p, cfg: CFG0 });
  assert.ok(a);
  assert.equal(a.h[0], from); assert.equal(a.h.at(-1), to); assert.equal(a.g[0], 'o');
  assert.equal(a.ms, K.marchTimes(a.g, p, 0).at(-1));
  assert.deepEqual(K.marchRoute({ from, to, ...RM, p, cfg: CFG0 }), a, 'the same every time');
  /* the server takes it, on a map that agrees */
  const N = RM.cols * RM.rows, land = new Uint8Array(N), sh = new Uint8Array(N);
  for (let c = 0; c < N; c++) { if (RM.groundOf(c) === 's') sh[c] = 1; else land[c] = 1; }
  assert.equal(K.marchCheck({ h: a.h, g: a.g, from, cols: RM.cols, rows: RM.rows, land, shallow: sh, cfg: CFG0 }), '');
  /* a detour on its own roads beats a straight line through enemy land: a row of its own land just south */
  const D = routeMap(10, 6, (c, r) => (r === 1 || (r === 0 && c === 0) ? 'o' : 'e'));
  const d = K.marchRoute({ from: 0, to: 9, ...D, p, cfg: CFG0 });
  const straight = K.marchTimes('o' + 'e'.repeat(9), p, 0).at(-1);
  assert.ok(d.ms < straight, 'faster than straight across');
  assert.ok(d.g.split('').filter(x => x === 'o').length > 4, 'by its own roads');
  /* a strait wider than march.sea has no route, until the navy (or a higher value) */
  const W = routeMap(12, 3, c => (c < 3 ? 'o' : c < 7 ? 's' : 'e'));
  assert.equal(K.marchRoute({ from: 0, to: 11, ...W, p, cfg: CFG0 }), null);
  assert.ok(K.marchRoute({ from: 0, to: 11, ...W, p, cfg: { ...CFG0, sea: 4 } }));
  /* closed ground, a target at sea, a march of no units, too far for march.max */
  assert.equal(K.marchRoute({ from: 0, to: 13, ...routeMap(14, 9, c => (c === 6 ? '' : 'e')), p, cfg: CFG0 }), null);
  assert.equal(K.marchRoute({ from: 0, to: 7, ...RM, p, cfg: CFG0 }), null);
  assert.equal(K.marchRoute({ from: 0, to: 13, ...RM, p: { ...p, sp: 0 }, cfg: CFG0 }), null);
  assert.equal(K.marchRoute({ from: 0, to: 13, ...RM, p, cfg: { ...CFG0, max: 12 } }), null);
  assert.ok(K.marchRoute({ from: 0, to: 13, ...RM, p, cfg: { ...CFG0, max: 13 } }));
});

test('the ground changes on the way: behind kept, the leg under way keeps its share done, the rest on the new ground', () => {
  const p = { sp: 1, road: 1.5, rail: 2, rapid: false };
  const h = row0(6), g = 'oeeeee', at = K.marchTimes(g, p, 0);
  const m = { h, g, at, sp: 1, rd: 1.5, rl: 2, rp: false };
  assert.deepEqual(at, [0, H, 2 * H, 3 * H, 4 * H, 5 * H]);
  /* at 2½ hours the march is half way into hex 3; hex 3 and hex 5 become its own land */
  const T = 2.5 * H, A = K.marchAgain(m, T, { 3: 'o', 5: 'o' });
  assert.equal(A.g, 'oeeoeo');
  assert.deepEqual(A.at.slice(0, 3), [0, H, 2 * H], 'what is behind stays');
  assert.equal(A.at[3], T + Math.round(0.5 * Math.round(H / 1.5)), 'half the new leg left');
  assert.equal(A.at[4], A.at[3] + H);
  assert.equal(A.at[5], A.at[4] + Math.round(H / 1.5));
  assert.equal(A.end, A.at[5]);
  assert.ok(A.end < at[5]);
  /* nothing changes: behind it, the same letters, unknown letters, after it arrived, or nothing named */
  assert.equal(K.marchAgain(m, T, { 1: 'o', 2: 'o' }), null, 'hexes behind');
  assert.equal(K.marchAgain(m, T, { 4: 'e' }), null, 'the same ground');
  assert.equal(K.marchAgain(m, T, { 4: 'q' }), null);
  assert.equal(K.marchAgain(m, 5 * H, { 5: 'o' }), null, 'arrived');
  assert.equal(K.marchAgain(m, T, null), null);
  /* slower: a hex ahead becomes a hex held in the field from own land */
  const m2 = { ...m, g: 'oooooo', at: K.marchTimes('oooooo', p, 0) }, B = K.marchAgain(m2, 0, { 1: 'h' });
  assert.equal(B.at[1], H, 'the first leg, not begun, on the new ground');
  assert.ok(B.end > m2.at[5]);
  /* the region's clock */
  assert.equal(K.marchAgain({ ...m, at: K.marchTimes(g, p, 0, reach) }, 0, { 5: 'o' }, reach).at[5], 4 * reach(H) + reach(H / 1.5));
});

test('a property: whatever changes, what is behind stays, times only rise, and the same change again changes nothing', () => {
  const r = rng(825), L = 'ofteh';
  for (let n = 0; n < 400; n++) {
    const len = 2 + Math.floor(r() * 30), h = row0(len), g = 'o' + Array.from({ length: len - 1 }, () => L[Math.floor(r() * L.length)]).join('');
    const p = { sp: 0.5 + r() * 8, road: 1 + r(), rail: 1.5 + r(), rapid: r() < 0.5 }, m = { h, g, at: K.marchTimes(g, p, 0), sp: p.sp, rd: p.road, rl: p.rail, rp: p.rapid };
    const T = r() * m.at.at(-1) * 1.1, ch = {};
    for (let i = 0; i < 1 + Math.floor(r() * 5); i++) ch[String(Math.floor(r() * len))] = L[Math.floor(r() * L.length)];
    const A = K.marchAgain(m, T, ch);
    if (!A) continue;
    let k = 1; while (m.at[k] <= T) k++;
    assert.deepEqual(A.at.slice(0, k), m.at.slice(0, k), 'behind');
    assert.ok(A.at[k] >= T, 'not before the change');
    for (let i = 1; i < len; i++) assert.ok(A.at[i] > A.at[i - 1], 'rising');
    assert.equal(A.end, A.at.at(-1));
    assert.equal(K.marchAgain({ ...m, g: A.g, at: A.at }, T, ch), null, 'the same change twice');
    /* every hex ahead faster or the same: no later than before; slower: no earlier */
    const ahead = Object.entries(ch).filter(([c]) => +c >= k), mult = x => K.groundMult(x, p);
    if (ahead.every(([c, x]) => mult(x) >= mult(g[+c]))) assert.ok(A.end <= m.at.at(-1) + 1);
    if (ahead.every(([c, x]) => mult(x) <= mult(g[+c]))) assert.ok(A.end >= m.at.at(-1) - 1);
  }
});

test('a change of the ground, as the resolver takes it: 1 to 30 hexes, known letters only', () => {
  assert.deepEqual(K.groundChange({ 3: 'o', 17: 'e' }), { 3: 'o', 17: 'e' });
  for (const bad of [null, [], {}, { 3: 'q' }, { '-1': 'o' }, { '03': 'o' }, { x: 'o' }, { 3: 1 }, Object.fromEntries(row0(31).map(c => [c, 'e']))]) assert.equal(K.groundChange(bad), null, JSON.stringify(bad));
  assert.ok(K.groundChange(Object.fromEntries(row0(30).map(c => [c, 'e']))));
});

/* a fake Firestore: documents by path, queries on fields (dotted for a nested one) with ==, <=, array-contains and
   array-contains-any, transactions whose reads come before their writes */
function fakeDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  let auto = 0;
  const field = (d, k) => k.split('.').reduce((o, x) => (o == null ? undefined : o[x]), d);
  const snap = path => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path), data: () => (store.has(path) ? structuredClone(store.get(path)) : undefined), get: k => (store.has(path) ? field(store.get(path), k) : undefined) });
  const ref = path => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c) });
  const coll = cp => {
    const q = { f: [], o: [], n: Infinity };
    const api = {
      doc: id => ref(cp + '/' + (id ?? 'auto' + String(++auto).padStart(4, '0'))),
      where: (k, op, v) => (q.f.push([k, op, v]), api), orderBy: k => (q.o.push(k), api), limit: n => (q.n = n, api),
      _run: () => {
        db.queries.push({ cp, f: q.f.map(x => x.slice()) });
        const ok = (s, [k, op, v]) => {
          const x = s.get(k);
          if (op === '==') return x === v;
          if (op === '<=') return x <= v;
          if (op === 'array-contains') return Array.isArray(x) && x.includes(v);
          if (op === 'array-contains-any') { assert.ok(Array.isArray(v) && v.length <= 30, 'array-contains-any takes at most 30 values'); return Array.isArray(x) && v.some(y => x.includes(y)); }
          throw new Error('op ' + op);
        };
        const rows = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).map(snap).filter(s => q.f.every(f => ok(s, f)));
        rows.sort((a, b) => { for (const k of q.o) if (a.get(k) !== b.get(k)) return a.get(k) < b.get(k) ? -1 : 1; return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        const docs = rows.slice(0, q.n);
        return { empty: !docs.length, docs };
      },
    };
    return api;
  };
  const db = {
    store, queries: [], doc: ref, collection: coll,
    async runTransaction(fn) {
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { if (wrote) throw new Error('a read after a write'); return rs.map(r => snap(r.path)); },
        set: (r, d) => { wrote = true; w.push(['set', r.path, d]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        update: (r, d) => { wrote = true; w.push(['update', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p, d] of w) {
        if (op === 'delete') store.delete(p);
        else if (op === 'update') { if (!store.has(p)) throw new Error('no document to update: ' + p); store.set(p, { ...store.get(p), ...structuredClone(d) }); }
        else { if (op === 'create' && store.has(p)) throw new Error('exists: ' + p); store.set(p, structuredClone(d)); }
      }
      return out;
    },
  };
  return db;
}

/* two marches in the Forbidden Reach on a small map: A along the first row, B along the third */
const MAP0 = map(), REG = 'forbidden';
function army(uid, base = 'b1') { return { div: { d1: { b: base, n: 1, at: 0, s: [tank1] }, d2: { b: base, n: 2, at: 0, s: [] } }, rs: {}, rv: 1 }; }
async function start(db, { uid = 'nA', h = row0(9), g = 'o' + 'e'.repeat(8), now = 1000, reg = REG, parts = OFF, div = 'd1', base = { id: 'b1', c: h[0] }, id } = {}) {
  return db.runTransaction(async tx => MS.marchStart(tx, db, { uid, reg, parts, div, army: army(uid), base, h, g, cfg: CFG0, map: MAP0, now, cv: 4, id }));
}
const marchDoc = (db, uid, id) => db.store.get(`caForces/${uid}/mar/${id}`);

test('a march sets out: its record (private, with the time of every hex) and its arrival in the resolver', async () => {
  const db = fakeDb(), r = await start(db, { id: 'mA' });
  const m = marchDoc(db, 'nA', 'mA'), due = db.store.get('caDue/' + r.due);
  assert.equal(r.id, 'mA');
  assert.deepEqual({ div: m.div, b: m.b, h: m.h, g: m.g, dep: m.dep, sp: m.sp, m: m.m, rp: m.rp, rd: m.rd, rl: m.rl, sea: m.sea, st: m.st, cv: m.cv, reg: m.reg, v: m.v },
    { div: 'd1', b: 'b1', h: row0(9), g: 'oeeeeeeee', dep: 1000, sp: 3, m: 'landship', rp: false, rd: 1.5, rl: 2, sea: false, st: 'go', cv: 4, reg: REG, v: 1 });
  assert.deepEqual(m.at, K.marchTimes(m.g, { sp: 3, road: 1.5, rail: 2, rapid: false }, 1000, reach), 'on the Reach’s clock');
  assert.equal(m.end, m.at.at(-1)); assert.equal(m.due, r.due);
  assert.deepEqual(due, { reg: REG, k: 'arrive', at: m.end, dep: 1000, t: 1000, u: 'nA', x: 'mA', d: { h: row0(9) } });
  /* refused: no such division, not from its base, no units, a route the map refuses */
  for (const [o, c] of [[{ div: 'd9' }, 'ca_mar_div'], [{ base: { id: 'b2', c: 0 } }, 'ca_mar_from'], [{ base: { id: 'b1', c: 1 } }, 'ca_mar_from'], [{ div: 'd2' }, 'ca_mar_slow'], [{ h: [0, 2], g: 'oe' }, 'ca_mar_route']])
    await assert.rejects(start(db, o), e => code(e) === c, c);
});

test('dark: a real region refuses a march and a change of the ground while ca1 is off, and takes them once it is on', async () => {
  const db = fakeDb();
  await assert.rejects(start(db, { reg: 'meridian' }), e => code(e) === 'ca_off');
  await assert.rejects(db.runTransaction(async tx => MS.groundAdd(tx, db, { reg: 'meridian', parts: OFF, g: { 3: 'o' } })), e => code(e) === 'ca_off');
  assert.equal(db.store.size, 0, 'nothing written');
  const r = await start(db, { reg: 'meridian', parts: ON, id: 'mM' });
  assert.equal(marchDoc(db, 'nA', 'mM').at.at(-1), 1000 + 8 * Math.round(H / 3), 'a real region’s own clock');
  await db.runTransaction(async tx => MS.groundAdd(tx, db, { reg: 'meridian', parts: ON, g: { 3: 'o' }, now: 2000 }));
  assert.equal([...db.store.values()].filter(d => d.k === 'ground').length, 1);
  assert.ok(r.due);
  await assert.rejects(db.runTransaction(async tx => MS.groundAdd(tx, db, { reg: REG, parts: OFF, g: { 3: 'q' } })), e => code(e) === 'ca_mar_ground');
});

test('the resolver: the ground’s event times again only the marches through its hexes, and the march arrives at the new time', async () => {
  const db = fakeDb();
  const a = await start(db, { id: 'mA' });
  const b = await start(db, { uid: 'nB', id: 'mB', h: row0(12).map(c => c + 24), g: 'o' + 'e'.repeat(11) });
  const A0 = marchDoc(db, 'nA', 'mA'), B0 = marchDoc(db, 'nB', 'mB'), T = A0.at[2] + 1;
  /* hexes 5 to 8, ahead of A, become its own land (its army took them, say) */
  const gid = await db.runTransaction(async tx => MS.groundAdd(tx, db, { reg: REG, parts: OFF, g: { 5: 'o', 6: 'o', 7: 'o', 8: 'o' }, now: T }));
  db.queries.length = 0;
  const run = await R.resolveRun(db, REG, { now: T, by: 'test', parts: OFF });
  assert.deepEqual(run.ev.map(e => [e.id, e.k, e.ok, e.r]), [[gid, 'ground', true, { n: 1 }]]);
  const q = db.queries.find(x => x.cp === 'caDue' && x.f.some(f => f[1] === 'array-contains-any'));
  assert.deepEqual(q.f, [['reg', '==', REG], ['d.h', 'array-contains-any', [5, 6, 7, 8]]], 'one question, by the hexes');
  const A1 = marchDoc(db, 'nA', 'mA');
  assert.equal(A1.g, 'oeeeeoooo'); assert.equal(A1.rt, 1);
  assert.deepEqual(A1.at.slice(0, 5), A0.at.slice(0, 5));
  assert.ok(A1.end < A0.end);
  assert.equal(db.store.get('caDue/' + a.due).at, A1.end, 'its arrival moved');
  assert.deepEqual(marchDoc(db, 'nB', 'mB'), B0, 'the other march is untouched');
  assert.ok(!db.store.has('caDue/' + gid), 'the event is handled');
  /* before the new time nothing arrives; at it, the march does */
  assert.equal((await R.resolveRun(db, REG, { now: A1.end - 1, parts: OFF })).n, 0);
  const arr = await R.resolveRun(db, REG, { now: A1.end, parts: OFF });
  assert.deepEqual(arr.ev.map(e => [e.k, e.ok, e.u]), [['arrive', true, 'nA']]);
  assert.equal(arr.ev[0].r.to, 8);
  assert.deepEqual({ st: marchDoc(db, 'nA', 'mA').st, ar: marchDoc(db, 'nA', 'mA').ar }, { st: 'in', ar: A1.end });
  /* B arrives at its own time; a second arrival of A (an event left over) is refused and logged */
  assert.deepEqual((await R.resolveRun(db, REG, { now: B0.end, parts: OFF })).ev.map(e => [e.k, e.ok]), [['arrive', true]]);
  db.store.set('caDue/late', { reg: REG, k: 'arrive', at: B0.end + 5, dep: 0, t: 0, u: 'nA', x: 'mA', d: { h: [0] } });
  const late = await R.resolveRun(db, REG, { now: B0.end + 5, parts: OFF });
  assert.deepEqual(late.ev.map(e => [e.ok, e.why]), [[false, 'ca_mar_gone']]);
  assert.ok(b.due);
});

test('in one run: an arrival due in it keeps its time, two changes both count, and a bad change is dropped', async () => {
  const db = fakeDb();
  const a = await start(db, { id: 'mA' }), b = await start(db, { uid: 'nB', id: 'mB', h: row0(12).map(c => c + 24), g: 'o' + 'e'.repeat(11) });
  const A0 = marchDoc(db, 'nA', 'mA'), B0 = marchDoc(db, 'nB', 'mB');
  /* a change just before A arrives, on A's last hex and on B's: handled in the run that brings A in */
  const T = A0.end - 10;
  await db.runTransaction(async tx => MS.groundAdd(tx, db, { reg: REG, parts: OFF, g: { 8: 'o', 35: 'o' }, now: T }));
  await db.runTransaction(async tx => MS.groundAdd(tx, db, { reg: REG, parts: OFF, g: { 34: 'o' }, now: T + 1 }));
  db.store.set('caDue/bad', { reg: REG, k: 'ground', at: T + 2, dep: T + 2, t: T, d: { g: { 34: 'zz' } } });
  const run = await R.resolveRun(db, REG, { now: A0.end, parts: OFF });
  assert.deepEqual(run.ev.map(e => [e.k, e.ok, e.why || '']), [['ground', true, ''], ['ground', true, ''], ['ground', false, 'ca_mar_ground'], ['arrive', true, '']]);
  assert.deepEqual(run.ev[0].r, { n: 1 }, 'B alone: A arrives in this very run, as it was timed');
  const A1 = marchDoc(db, 'nA', 'mA'), B1 = marchDoc(db, 'nB', 'mB');
  assert.equal(A1.g, A0.g); assert.equal(A1.ar, A0.end);
  assert.equal(B1.g, 'o' + 'e'.repeat(9) + 'oo'); assert.equal(B1.rt, 2, 'both changes');
  const one = K.marchAgain(B0, T, { 35: 'o' }, reach), two = K.marchAgain({ ...B0, ...one }, T + 1, { 34: 'o' }, reach);
  assert.deepEqual(B1.at, two.at, 'the second change worked out on the first one’s times');
  assert.equal(db.store.get('caDue/' + b.due).at, Math.max(B1.end, A0.end), 'never before the run’s own time');
  assert.ok(a.due);
});

test('a sea tunnel counts for a nation while it stands, and only its water', async () => {
  const db = fakeDb({
    'ventures/x_1': { k: 'tunnel', p: ['nA', 'nZ'], st: 'active', path: [10, 11, 12, 13] },
    'ventures/x_2': { k: 'tunnel', p: ['nA', 'nY'], st: 'offered', path: [20, 21] },
    'ventures/x_3': { k: 'road', p: ['nA', 'nY'], st: 'active', path: [30, 31] },
    'ventures/x_4': { k: 'tunnel', p: ['nQ', 'nY'], st: 'active', path: [40, 41] },
    'ventures/x_5': { k: 'tunnel', p: ['nA', 'nW'], st: 'ending', end: 5000, path: [50, 'x', -1] },
  });
  const t = await db.runTransaction(tx => MS.marchTunnels(tx, db, 'nA', 1000));
  assert.deepEqual([...t].sort((a, b) => a - b), [10, 11, 12, 13, 50]);
  assert.deepEqual([...(await db.runTransaction(tx => MS.marchTunnels(tx, db, 'nA', 6000)))].sort((a, b) => a - b), [10, 11, 12, 13], 'one that has ended');
});

test('the resolver’s kinds: arrive and ground have handlers now; siege and warn wait for theirs', () => {
  assert.deepEqual(Object.keys(R.RES_KINDS), ['arrive', 'siege', 'warn', 'baseUp', 'bldUp', 'ground', 'phaseUp', 'orderUp', 'refitUp', 'casus', 'war']);
  assert.equal(R.RES_KINDS.arrive, MD.MARCH_ARRIVE_DUE); assert.equal(R.RES_KINDS.ground, MD.MARCH_GROUND_DUE);
  const w = { create() {} }, db = { collection: () => ({ doc: () => ({ id: 'z' }) }), doc: p => ({ id: p }) };
  for (const k of ['arrive', 'ground']) assert.equal(R.dueAdd(w, db, { reg: REG, parts: OFF, k, at: 500, now: 200 }), 'z');
  for (const k of ['siege', 'warn']) assert.throws(() => R.dueAdd(w, db, { reg: REG, parts: OFF, k, at: 500, now: 200 }), e => code(e) === 'ca_due_kind');
  /* the handlers' module names the due events' collection itself: the resolver imports it */
  assert.match(read('functions/ca-march-due.js'), new RegExp(`const DUE = '${R.CA_DUE}';`));
  assert.doesNotMatch(read('functions/ca-march-due.js'), /from '\.\/ca-resolver\.js'/);
  assert.match(read('functions/ca-resolver.js'), /run: new Set\(evs\.map\(e => e\.id\)\)/);
  /* the index the ground's question needs, in both databases */
  assert.ok(IDX.indexes.some(x => JSON.stringify(x) === JSON.stringify(MD.MARCH_INDEX)), 'firestore.indexes.json has the march index');
  assert.deepEqual(MD.MARCH_INDEX.fields.map(f => f.fieldPath), ['d.h', 'reg']);
  /* a nation's marches are one of its private kinds */
  assert.equal(MD.MARCH_COL, 'mar');
  assert.match(read('functions/ca-forces.js'), /mar: 'marches'/);
});

test('the config: march.* entries under ca1 for #825 (the ranges #829’s), their defaults the rules’ own', () => {
  const E = CFG.entries, keys = Object.keys(E).filter(k => k.startsWith('march.'));
  assert.deepEqual(keys, ['march.speed.infantry', 'march.speed.artillery', 'march.speed.tanks', 'march.range.infantry', 'march.range.artillery', 'march.range.tanks', 'march.road', 'march.rail', 'march.sea', 'march.max']);
  for (const k of keys) { assert.equal(E[k].part, 'ca1', k); assert.equal(E[k].issue, k.startsWith('march.range.') ? 829 : 825, k); }
  const cfg = K.marchCfg(k => (Object.prototype.hasOwnProperty.call(E, k) ? E[k].def : undefined));
  assert.deepEqual(cfg, CFG0, 'the config’s defaults are the rules’ own');
  for (const b of K.MARCH_BRANCHES) assert.equal(E[K.MARCH_KEYS.speed[b]].rising, true, b + ': a higher tier is never slower');
  for (const b of K.MARCH_BRANCHES) assert.equal(E[K.MARCH_KEYS.range[b]].rising, true, b + ': a higher tier never reaches less far');
});

test('the game has the server’s very rules (game/lazy/camarchcore.js), lent like every lazy page, and asks for nothing more', () => {
  assert.equal(read('game/lazy/camarchcore.js'), lazyNow(), 'run node tools/ca-march-lazy.mjs');
  const window = {};
  vm.runInNewContext(read('game/lazy/camarchcore.js'), { window });
  const G = window.EdictumLazy.camarchcore({});
  const plain = x => JSON.parse(JSON.stringify(x));
  assert.deepEqual(plain(G.CAT), catOf(JSON.parse(read('functions/ca-models.json'))));
  /* the same answers as the server's module */
  const r = rng(7);
  for (let n = 0; n < 50; n++) {
    const len = 2 + Math.floor(r() * 20), g = 'o' + Array.from({ length: len - 1 }, () => 'ofteh s'.replace(' ', '')[Math.floor(r() * 6)]).join(''), p = { sp: 1 + r() * 5, road: 1.5, rail: 2, rapid: r() < 0.5 };
    assert.deepEqual(plain(G.marchTimes(g, p, 0, reach)), K.marchTimes(g, p, 0, reach));
  }
  const part = read('game/parts/js/2026-12-21-ca-marches.js');
  assert.match(part, /^LZ_API\.camarchcore=\(\)=>\(\{\}\);$/m);
  assert.doesNotMatch(read('game/eager-parts.txt'), /2026-12-21-ca-marches/, 'a lazy part, as new parts are');
});

test('the build keeps each region’s shallow sea beside its land: never both, and the Forbidden Reach’s too', () => {
  const sea = JSON.parse(read('functions/ca-march-sea.json')), landFile = JSON.parse(read('functions/ca-base-land.json'));
  assert.equal(sea.v, landFile.v, 'the same map version');
  assert.deepEqual(Object.keys(sea.regions).sort(), Object.keys(landFile.regions).sort());
  for (const reg of Object.keys(sea.regions)) {
    const g = regionGrid(reg), S = landRuns(sea.regions[reg], g.cols * g.rows), L = regionLand(reg);
    assert.ok(S && L, reg);
    let both = 0, sh = 0;
    for (let c = 0; c < S.length; c++) { if (S[c] && L[c]) both++; if (S[c]) sh++; }
    assert.equal(both, 0, reg + ': land is not sea');
    assert.ok(sh > 0, reg + ' has a coast');
  }
  const M = MS.regionMap(REG);
  assert.ok(M && M.land.length === M.cols * M.rows && M.shallow.length === M.cols * M.rows);
  assert.equal(MS.regionMap('nowhere'), null);
  assert.match(read('tools/build-civic.mjs'), /save\('functions\/ca-march-sea\.json',JSON\.stringify\(\{v:mapVer,regions:marchSea\}\)\);/);
});
