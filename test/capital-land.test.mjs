// The land when the capital moves (24 Dec 2026, bug report VIT-71C8R: "when I captured the capital, while other cities
// still remained, the territory simply ceased to exist"). A core grows from the capital, so a government that fled to
// its next city took its core along: the land round the old capital went back to nobody, and with it every hex the
// attacker had taken there. Now a capital's fall moves the capital's hex and no other, and the new capital grows a core
// of its own on free land. Checked with the game's own territory(), grow(), capWrong() and inReach(), cut from its source.
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = k => { const i = src.indexOf('\n' + k) + 1; assert.ok(i > 0, `source has ${k}`); return src.slice(i, src.indexOf('\n', i)); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
const CODE = [line('const STEP='), line('const hlt='), line('function hpush('), line('function hpop('), line('function hexDist('), line('const CORE_HEXES='),
  cut('const CAP_REACH=68', '\nfunction claimOk('), cut('const capClaimsMemo=', '/* The stamp of claim e.'), cut('function grow(list,over,shut){', '\n/* armies and military policies */')].join('\n');

/* an odd-r map of land */
const COLS = 100, ROWS = 30, N = COLS * ROWS, at = (r, c) => r * COLS + c;
const MAP = (() => {
  const nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(r, c); cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const ds = r & 1 ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = at(rr, cc); });
  }
  return { N, T: new Uint8Array(N).fill(3), nbr, nbrFlat: nbr, cx, cy, COLS, ROWS };
})();
const ring = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]);

/* territory() over these nations, land events and falls */
function run(nations, events, falls = []) {
  events = events.slice().sort((a, b) => a.t - b.t);
  const list = nations.map(x => ({ id: x.id, me: x.id === 'me', npc: false, n: { pop: 0, founded: 1, claims: [], cities: [], ...x } }));
  const ctx = vm.createContext({
    MAP, MAP_COLS: COLS, TERR_AT: null, atlasCache: new Map(), S: { db: null, mode: 'world', uid: 'me', world: {} }, HIDN: { w: {} }, RECL: { owner: new Map(), time: new Map() },
    FIX_EPOCH: 1000, SEAL2_AT: 1000, DAY: 864e5, NPC_SET: new Set(), syncReclaims() {}, allNations: () => list, cellOf: v => (Number.isInteger(v) ? v : -1), popNow: n => n.pop,
    budgetOf: p => p, weightOf: () => 1, nationColor: () => '#888', collectConquests: () => ({ list: events, sig: JSON.stringify(events) }), claimLand: () => true, warCovers: () => true,
    raceKnown: (a, b, t) => t, raceOpen: () => false, raceCK: e => 'c' + e.c, wrShielded: () => false, wrFallsAt: () => falls, wrEndsAt: () => falls.filter(F => !F.ni),
    wrFellOf: (id, n, FL) => FL.find(F => F.d === id) || null, wrSpoilOf: (e, FL) => FL.find(F => F.d === e.d && e.t <= F.ft) || null,
  });
  vm.runInContext(vars(CODE), ctx);
  return ctx.territory();
}
const owns = (T, id) => { const i = T.byId[id], out = []; for (let c = 0; c < N; c++) if (T.owner[c] === i) out.push(c); return out; };
const who = (T, c) => (T.owner[c] < 0 ? null : T.list[T.owner[c]].id);
/* every hex whose holder differs: [hex, before, after] */
const moved = (A, B) => { const out = []; for (let c = 0; c < N; c++) if (who(A, c) !== who(B, c)) out.push([c, who(A, c), who(B, c)]); return out; };

const NOW = Date.UTC(2026, 11, 26), OLD = Date.UTC(2026, 11, 20), CAP = at(12, 30), NEXT = at(12, 44), THIRD = at(20, 36);
const city = (id, c, t = 10, x = {}) => ({ id, c, t, nm: id, b: [], ...x });
const claim = (o, c, t) => ({ c, t, o, src: o, claim: true }), took = (c, t, d = 'bol', o = 'me') => ({ c, t, o, src: o, d });
const fall = (c, ft, ni, x = {}) => ({ id: 's' + ft, a: 'me', d: 'bol', c, ft, df: 1, ni, st: 'fell', ...x });
const me = { id: 'me', name: 'Axe', loc: at(27, 3) };
const bol = (loc, cities, x = {}) => ({ id: 'bol', name: 'Bolivia', loc, cities, ...x });
const CITIES = [city('cap', CAP, 1), city('c1', NEXT), city('c2', THIRD)];
/* a war as the report has it: every hex round the capital taken, then the capital */
const siege = t => ring(CAP).map((c, k) => took(c, t - 9000 + k));

for (const [when, t] of [['since the fix', NOW], ['before it', OLD]]) test(`the attacker keeps what it took round the capital, the defender the rest of its old core (a fall ${when})`, () => {
  const A = run([bol(CAP, CITIES), me], siege(t)), B = run([bol(NEXT, CITIES.slice(1)), me], [...siege(t), took(CAP, t)], [fall(CAP, t, 'c1')]);
  assert.equal(owns(A, 'bol').length, 16 - 6 + 2, 'the core less the ring, and two cities');
  assert.deepEqual(moved(A, B).filter(x => x[1]), [[CAP, 'bol', 'me']], 'of the land anyone held, only the capital changes hands');
  for (const c of ring(CAP)) assert.ok(B.occ[c] === 1 && who(B, c) === 'me' && B.list[B.orig[c]].id === 'bol', 'still held as land taken in war');
  assert.equal(B.occ[CAP], 1); assert.equal(B.lost[B.byId.bol], 7, 'seven hexes lost, no more');
  const fresh = moved(A, B).filter(x => !x[1]);
  assert.equal(fresh.length, 15, 'the new capital grows a core of 16 with its own hex'); assert.ok(fresh.every(x => x[2] === 'bol'));
  assert.ok(ring(NEXT).every(c => who(B, c) === 'bol'), 'so there is a ring round it to take');
  assert.equal(B.count[B.byId.bol], owns(B, 'bol').length);
});

test('the government flees to a city inside its old core: the core is still there, whole', () => {
  for (const t of [NOW, OLD]) for (const to of [at(12, 28), at(10, 31), MAP.nbr[CAP * 6 + 2]]) {
    const cs = [city('cap', CAP, 1), city('c1', to)], ev = siege(t).filter(e => e.c !== to);
    const A = run([bol(CAP, cs), me], ev), B = run([bol(to, cs.slice(1)), me], [...ev, took(CAP, t)], [fall(CAP, t, 'c1')]);
    assert.deepEqual(moved(A, B).filter(x => x[1]), [[CAP, 'bol', 'me']], `${t === NOW ? 'since' : 'before'} the fix, to hex ${to}`);
    assert.ok(moved(A, B).length < 14, 'and the two cores overlap');
  }
});

test('the save that moves the capital (capAt) changes nothing; a nation that settled again since has no old core', () => {
  const ev = [...siege(NOW), took(CAP, NOW)], F = [fall(CAP, NOW, 'c1')], L = x => owns(run([bol(NEXT, CITIES.slice(1), x), me], ev, F), 'bol');
  assert.deepEqual(L({ capAt: NOW + 5000 }), L({}));
  const core = L({ founded: NOW + 9000 });
  assert.equal(core.length, 17, 'founded again: its core and the other city');
  assert.deepEqual(L({ mvAt: NOW + 9000 }), core, 'moved region and back'); assert.deepEqual(L({ dorm: [{ a: NOW + 1, b: NOW + 9000 }] }), core, 'woken from dormancy');
});

test('neighbours keep every hex: a core that touches the old one, a claim beside the new capital, land far from it', () => {
  const near = { id: 'nb', name: 'Nabo', loc: at(12, 33) }, side = MAP.nbr[NEXT * 6], far = at(12, 2), farCity = at(3, 1);
  const cl = [{ id: 'cl', name: 'Clem', loc: at(25, 60) }], ev = [claim('cl', side, 500), claim('bol', far, 500), ...siege(NOW).filter(e => e.c !== MAP.nbr[CAP * 6])];
  /* a new capital 70 hexes from the claims in the west, out of its reach */
  const NEW = at(12, 71), cs = [city('cap', CAP, 1), city('c1', NEW), city('c2', NEXT), city('w', farCity)];
  for (const [to, id] of [[NEXT, 'c2'], [NEW, 'c1']]) {
    const A = run([bol(CAP, cs), near, me, ...cl], ev), B = run([bol(to, cs.filter(c => c.c !== CAP).sort((a, b) => (b.c === to) - (a.c === to))), near, me, ...cl], [...ev, took(CAP, NOW)], [fall(CAP, NOW, id)]);
    assert.equal(who(A, side), 'cl'); assert.equal(who(A, far), 'bol'); assert.equal(who(A, farCity), 'bol');
    assert.deepEqual(moved(A, B).filter(x => x[1]), [[CAP, 'bol', 'me']], 'government to ' + id);
  }
});

test('taken over as a city, the old capital stays the attacker’s, and the land round it as it was', () => {
  const ev = [...siege(NOW), took(CAP, NOW)], F = [fall(CAP, NOW, 'c1')], b = bol(NEXT, CITIES.slice(1));
  assert.deepEqual(moved(run([b, me], ev, F), run([b, { ...me, cities: [city('q', CAP, NOW + 50, { cq: 'Bolivia' })] }], ev, F)), []);
});

test('a second capital falls the same way: both cores stay, and the third city grows one', () => {
  const T2 = NOW + 9e6, e1 = [...siege(NOW), took(CAP, NOW)], e2 = [...e1, ...ring(NEXT).map((c, k) => took(c, T2 - 9000 + k))];
  const F1 = fall(CAP, NOW, 'c1'), F2 = fall(NEXT, T2, 'c2');
  const A = run([bol(NEXT, CITIES.slice(1)), me], e2, [F1]), B = run([bol(THIRD, CITIES.slice(2)), me], [...e2, took(NEXT, T2)], [F1, F2]);
  assert.deepEqual(moved(A, B).filter(x => x[1]), [[NEXT, 'bol', 'me']]); assert.equal(who(B, CAP), 'me');
  assert.ok(ring(CAP).concat(ring(NEXT)).every(c => who(B, c) === 'me')); assert.equal(B.lost[B.byId.bol], 14);
  /* its last capital: the nation leaves the map, what was taken stays, the rest lies open */
  const T3 = T2 + 9e6, C = run([bol(THIRD, CITIES.slice(2)), me], [...e2, took(NEXT, T2), took(THIRD, T3)], [F1, F2, fall(THIRD, T3)]);
  assert.equal(C.byId.bol, undefined); assert.ok([CAP, NEXT, THIRD, ...ring(CAP), ...ring(NEXT)].every(c => who(C, c) === 'me'));
});

test('a fall from before the fix: whatever others did with the open land since stands', () => {
  const free = at(12, 32), Z = { id: 'zed', name: 'Zed', loc: at(9, 33), founded: OLD + 5000 }, cl = { id: 'cl', name: 'Clem', loc: at(18, 26) };
  const ev = [...siege(OLD), took(CAP, OLD), claim('cl', free, OLD + 6000)], ns = [bol(NEXT, CITIES.slice(1)), me, Z, cl];
  /* the layout it had until now: every core grown from where the capitals stand, no conquest round the old one */
  const was = run(ns, [claim('cl', free, OLD + 6000)]), T = run(ns, ev, [fall(CAP, OLD, 'c1')]);
  assert.ok(moved(was, T).every(x => x[1] === null), 'nobody loses a hex');
  assert.equal(who(T, free), 'cl'); assert.ok(ring(CAP).every(c => who(T, c) === 'me'), 'and the attacker has its conquests back');
});

test('a city it had captured becomes the capital: the older claim under it does not take the nation off the map', () => {
  const cor = { id: 'cor', name: 'Corvia', loc: at(20, 60), claims: [{ c: NEXT, t: 3 }] }, q = city('q1', NEXT, 1600, { cq: 'Corvia', cf: 'cor' });
  const ev = [claim('cor', NEXT, 3), took(NEXT, 1500, 'cor', 'bol'), ...siege(NOW)];
  const B = run([bol(NEXT, [q], { capAt: NOW + 5000 }), cor, me], [...ev, took(CAP, NOW)], [fall(CAP, NOW, 'q1')]);
  assert.equal(B.wrong.size, 0); assert.equal(who(B, NEXT), 'bol'); assert.ok(ring(CAP).every(c => who(B, c) === 'me'));
  /* a capital put on claimed land any other way still does not stand */
  assert.equal(run([bol(NEXT, [], { capAt: NOW + 5000 }), cor, me], ev, []).wrong.size, 1);
});

test('the help says what becomes of the land', () => {
  assert.match(src, /the war goes on: the land stays with whoever holds it, and the attacker must lay siege to the new capital/);
});
