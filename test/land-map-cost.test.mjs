// What a new land map costs (25 December 2026). A click that met one waited about half a second: every claim in the
// region was measured against every capital, 4 million distances in Meridian. Now only a claim within 2 hexes of a
// capital looks at it (capsNear), the land entries get their number without a text for each (landSig), and a nation whose
// land did not change keeps the shape of its cut-off places (mpCutLast). The land itself must come out the same: compared
// with the version before it on 1,200 random regions when this was written, and here with the plain way of asking.
// Run with: node --test test/land-map-cost.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = k => { const i = src.indexOf('\n' + k) + 1; assert.ok(i > 0, `source has ${k}`); return src.slice(i, src.indexOf('\n', i)); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
let seed = 5; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, ri = n => Math.floor(rnd() * n);

/* a globe of land: the rows close on themselves, as the game's do */
function makeMap(COLS, ROWS) {
  const N = COLS * ROWS, nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const ds = r & 1 ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr; if (rr >= 0 && rr < ROWS) nbr[i * 6 + d] = rr * COLS + (c + dc + COLS) % COLS; }); }
  return { N, T: new Uint8Array(N).fill(3), nbr, nbrFlat: nbr, cx, cy, COLS, ROWS };
}
const LAND = [line('const STEP='), line('const hlt='), line('function hash('), line('function hpush('), line('function hpop('), line('function hexDist('), line('const CORE_HEXES='),
  cut('const CAP_REACH=68', '\nfunction claimOk('), cut('const capClaimsMemo=', '/* The stamp of claim e.'), cut('function landSig(out){', '\n/* Grow every nation'), cut('function grow(list,over,shut){', '\n/* armies and military policies */')].join('\n');
function land(MAP, nations = [], events = []) {
  const list = nations.map(x => ({ id: x.id, me: false, npc: false, n: { pop: 0, founded: 1, claims: [], cities: [], ...x } }));
  const ctx = vm.createContext({ MAP, MAP_COLS: MAP.COLS, TERR_AT: null, atlasCache: new Map(), S: { db: null, mode: 'world', uid: 'me', world: {} }, HIDN: { w: {} }, RECL: { owner: new Map(), time: new Map() },
    FIX_EPOCH: 1000, SEAL2_AT: 1000, DAY: 864e5, NPC_SET: new Set(), syncReclaims() {}, allNations: () => list, cellOf: v => v, popNow: n => n.pop, budgetOf: p => p, weightOf: () => 1, nationColor: () => '#888',
    collectConquests: () => ({ list: events, sig: '1' }), claimLand: () => true, warCovers: () => true, raceKnown: (a, b, t) => t, raceOpen: () => false, raceCK: e => 'c' + e.c, wrShielded: () => false, wrFallsAt: () => [], wrEndsAt: () => [], wrFellOf: () => null, wrSpoilOf: () => null });
  vm.runInContext(vars(LAND), ctx); return ctx;
}

test('the capitals near a hex are the ones within 2 of it, over the seam and at the edges too', () => {
  for (const [C, R] of [[40, 24], [9, 7], [5, 5], [4, 6], [61, 3]]) {
    const M = makeMap(C, R), ctx = land(M), list = Array.from({ length: 14 }, (_, i) => ({ cap: [0, C - 1, M.N - 1, M.N - C][i] ?? ri(M.N) })), m = ctx.capsNear(list);
    for (let c = 0; c < M.N; c++) assert.equal([...(m.get(c) || [])].sort((a, b) => a - b).join(), list.flatMap((x, j) => (ctx.hexDist(c, x.cap) <= 2 ? [j] : [])).join(), `${C}×${R}, hex ${c}`);
    assert.ok([...m.keys()].every(c => c >= 0 && c < M.N));
  }
});

test('a claim within 2 hexes of another capital counts only when it was made before that capital stood', () => {
  const M = makeMap(60, 20), CAP = 10 * 60 + 59, at = n => 10 * 60 + n; /* a capital on the seam: hexes 1 and 0 lie beside it */
  const cl = (c, t) => ({ c, t, o: 'a', src: 'a', claim: true }), ns = [{ id: 'a', name: 'A', loc: at(8) }, { id: 'b', name: 'B', loc: CAP, founded: 500 }];
  const T = land(M, ns, [cl(at(0), 400), cl(at(1), 600), cl(at(2), 600), cl(at(57), 600), cl(at(56), 600)]).territory(), who = c => (T.owner[c] < 0 ? '' : T.list[T.owner[c]].id);
  assert.equal(who(at(0)), 'a', 'claimed before'); assert.notEqual(who(at(1)), 'a', '2 hexes off, over the seam'); assert.equal(who(at(2)), 'a', '3 hexes off');
  assert.notEqual(who(at(57)), 'a'); assert.equal(who(at(56)), 'a'); assert.equal(T.claimUsed[T.byId.a], 3);
});

test('a new land map measures a claim a few times, not once for every capital', () => {
  const M = makeMap(200, 60), ns = [], ev = [], seen = new Set();
  for (let i = 0; i < 60; i++) { let c = ri(M.N); while (seen.has(c)) c = ri(M.N); seen.add(c); ns.push({ id: 'n' + i, name: 'N' + i, loc: c }); }
  for (let k = 0; k < 6000; k++) { const x = ns[k % 60], c = (x.loc + ri(9) - 4 + (ri(9) - 4) * 200 + M.N) % M.N; if (!seen.has(c)) { seen.add(c); ev.push({ c, t: 10 + k, o: x.id, src: x.id, claim: true }); } }
  const ctx = land(M, ns, ev), f = ctx.hexDist; let n = 0; ctx.hexDist = (a, b) => { n++; return f(a, b); };
  const T = ctx.territory(), held = T.claimUsed.reduce((a, b) => a + b, 0);
  assert.ok(held > 1500, held + ' claims hold'); assert.ok(n < ev.length * 2 + 60 * 80, `${n} distances for ${ev.length} claims and 60 capitals`);
});

test('the number of the land entries changes with every hex, time, holder and order', () => {
  const ctx = land(makeMap(5, 5)), T0 = Date.UTC(2026, 11, 1), ev = Array.from({ length: 150 }, (_, i) => ({ c: ri(180000), t: T0 + i * 61000 + ri(60000), o: 'n' + ri(40), claim: rnd() < 0.8 })), was = ctx.landSig(ev), all = new Set([was]);
  assert.equal(ctx.landSig(ev.map(e => ({ ...e }))), was, 'the same entries, the same number'); let k = 1;
  for (let i = 0; i < ev.length; i++) for (const d of [{ c: ev[i].c + 1 }, { t: ev[i].t + 1 }, { t: ev[i].t + 2 ** 32 }, { t: ev[i].t + 864e5 }, { o: 'x' + i }, { claim: !ev[i].claim }]) { all.add(ctx.landSig(ev.map((e, j) => (j === i ? { ...e, ...d } : e)))); k++; }
  for (let i = 1; i < ev.length; i++) { const l = ev.slice(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; all.add(ctx.landSig(l)); k++; }
  for (let i = 0; i < ev.length; i++) { all.add(ctx.landSig(ev.filter((_, j) => j !== i))); k++; }
  assert.ok(all.size >= k - 1, `${k} lists, ${all.size} numbers`);
});
