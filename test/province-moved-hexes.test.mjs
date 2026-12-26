// Hexes moved by hand between provinces stay moved (bug VIT-QYVKI, 25 December 2026: "Trying to adjust my borders but
// they revert back"). The record keeps at most PRV_MAXX of them. Moving a hex did not look at that limit, and the next
// load cut the record down to it without a word, lowest hex numbers first, so the moves furthest south were always the
// ones lost. Now an edit that would not fit is refused, whatever tool makes it, and what is accepted is kept.
// The province code runs here as written, on a made-up nation of 2,320 hexes and an island of six.
//   node --test test/province-moved-hexes.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, 'found ' + a); return src.slice(i, j); };
const COLS = 80, ROWS = 44, N = COLS * ROWS, at = (c, r) => r * COLS + c, plain = o => JSON.parse(JSON.stringify(o));
const LAND = []; for (let r = 2; r < 42; r++) for (let c = 1; c <= 58; c++) LAND.push(at(c, r));
/* an island too far out for a strait (12 sea hexes) */
const ISLE = []; for (let r = 20; r < 22; r++) for (let c = 73; c < 76; c++) ISLE.push(at(c, r));
const WEST = at(4, 21), EAST = at(55, 21);

function game() {
  const nbr = new Int32Array(N * 6).fill(-1), cx = new Float32Array(N), cy = new Float32Array(N), T = new Uint8Array(N), owner = new Int16Array(N).fill(-1);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(c, r), odd = r & 1;
    (odd ? [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]] : [[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]])
      .forEach(([dc, dr], k) => { const x = c + dc, y = r + dr; if (x >= 0 && x < COLS && y >= 0 && y < ROWS) nbr[i * 6 + k] = at(x, y); });
    cx[i] = c * 17.3 + (odd ? 8.66 : 0); cy[i] = r * 15;
  }
  for (const c of LAND.concat(ISLE)) { T[c] = 2; owner[c] = 0; }
  const n = { name: 'Wildach', seed: 's', reg: 'r', cities: [], infra: [], log: [], prov: { on: 1, term: 'p', l: [{ id: 1, nm: 'Alpha', s: WEST }, { id: 2, nm: 'Beta', s: EAST }], x: {}, q: 2, r: 'r' } };
  const terr = { owner, byId: { me: 0 }, list: [{ id: 'me', n, cap: WEST, me: true }] };
  const ctx = vm.createContext({
    MAP: { N, COLS, ROWS, nbr, T, cx, cy }, DAY: 864e5, RECL: { sig: 'x' }, REG: { id: 'r' }, NORM_HOOKS: [], COMMIT_HOOKS: [], myId: () => 'me', cityList: n => n.cities || [],
    S: { nation: n }, territory: () => terr, clone: plain, render: () => {}, toast: () => {},
    commit: m => { ctx.S.nation = m; terr.list[0].n = m; }, cityState: () => ({ byCell: new Map() }), czText: (s, k) => String(s || '').slice(0, k),
    prvNameIdea: () => 'Gamma', prvLtOf: () => 'Governor', prvNew: (n, P, s, nm) => ({ id: ++P.q, nm, s, g: { nm: 'Gov', tr: [] } }),
    PRV_CREDITS: 3, prvPeak: n => n.prov.l.length, prvCredits: () => 0, HEX_R: 10, HCX: [1, .5, -.5, -1, -.5, .5], HCY: [0, .8, .8, 0, -.8, -.8],
  });
  vm.runInContext([src.match(/const clamp = \(v,a,b\) => [^\n]*/)[0], src.match(/function hexDist\(a,b\)\{[^\n]*/)[0],
    cut('function landPatches(', 'function releaseClaims('), cut('const PRV_TERMS=', '/* ── names in the flavour of the nation'),
    cut('/* ── checks ── */', 'function prvRename('), 'globalThis.G={PRV,PRV_MAXX,prvNorm,prvEdit,prvMerge,prvMoveHex,prvMoveIsle,prvSeat,prvNatWith};'].join('\n'), ctx);
  const G = ctx.G, nat = () => ctx.S.nation, div = id => G.prvNatWith(terr, 0, nat().prov).byId.get(id);
  const moved = () => Object.keys(nat().prov.x).length;
  /* the hexes on Alpha's side of its border with Beta, south to north */
  const edge = () => { const b = new Set(div(2).cells); return div(1).cells.filter(c => c !== WEST && [0, 1, 2, 3, 4, 5].some(d => b.has(nbr[c * 6 + d]))).sort((x, y) => y - x); };
  /* give Beta the k hexes of Alpha's nearest their border, as an earlier plan or a long evening of clicks would */
  const start = k => {
    const m = plain(nat()), a = new Set(div(1).cells), q = div(2).cells.slice(), seen = new Set(q);
    for (let h = 0, left = k; h < q.length && left; h++) for (let d = 0; d < 6 && left; d++) { const v = nbr[q[h] * 6 + d]; if (v < 0 || seen.has(v) || !a.has(v) || v === WEST) continue; seen.add(v); q.push(v); m.prov.x[v] = 2; left--; }
    ctx.commit(m); assert.equal(moved(), k, 'the nation starts with that many moved');
  };
  /* what the next load makes of the record in hand */
  const load = () => plain(G.prvNorm(plain(nat().prov), nat()));
  return { G, nat, div, moved, edge, start, load, ctx, msg: () => G.PRV.ui.msg };
}

test('a border moved by hand is still there after a load, however many hexes had been moved before', () => {
  for (const before of [0, 380, 400, 700]) {
    const g = game(); if (before) g.start(before);
    const done = [];
    for (let k = 0; k < 30; k++) { const c = g.edge()[0]; if (g.G.prvMoveHex(c, 2)) done.push(c); }
    assert.equal(done.length, 30, `${before} moved before: thirty more are accepted`);
    const x = g.load().x;
    assert.deepEqual(done.filter(c => x[c] !== 2), [], `${before} moved before: none of the thirty goes back at the next load`);
    assert.deepEqual(x, plain(g.nat().prov.x));
  }
});

test('at the limit a move is refused and says why, instead of being undone later', () => {
  const g = game(), max = g.G.PRV_MAXX; g.start(max - 1);
  assert.ok(g.G.prvMoveHex(g.edge()[0], 2), 'the last one that fits');
  assert.equal(g.moved(), max); assert.equal(Object.keys(g.load().x).length, max);
  const was = plain(g.nat().prov), c = g.edge()[0];
  assert.equal(g.G.prvMoveHex(c, 2), false);
  assert.deepEqual(plain(g.nat().prov), was, 'nothing changed');
  assert.match(g.msg(), new RegExp(`at most ${max.toLocaleString('en-US')} hexes moved by hand`));
  assert.match(g.msg(), /Move a seat|merge two provinces|Suggest borders/);
});

test('at the limit every other edit still works, and one that frees hexes makes room again', () => {
  const g = game(), max = g.G.PRV_MAXX; g.start(max);
  assert.ok(g.G.prvEdit((n, P) => { P.l[0].nm = 'Arden'; return ''; }, ''), 'a rename');
  const back = +Object.keys(g.nat().prov.x).find(c => g.edge().some(a => [0, 1, 2, 3, 4, 5].some(d => g.ctx.MAP.nbr[a * 6 + d] === +c)));
  assert.ok(g.G.prvMoveHex(back, 1), 'a hex given back to the province it is nearest to');
  assert.equal(g.moved(), max - 1, 'which is no longer kept as moved');
  assert.ok(g.G.prvMoveHex(g.edge()[0], 2), 'so another can move');
  g.G.prvMerge(2, 1); assert.equal(g.moved(), 0, 'and a merger clears them all');
});

test('a whole island counts its hexes against the same limit', () => {
  const g = game(), max = g.G.PRV_MAXX; g.start(max - ISLE.length);
  const to = g.div(1).cells.includes(ISLE[0]) ? 2 : 1;
  assert.ok(g.G.prvMoveIsle(ISLE[0], to), g.msg()); assert.equal(g.moved(), max); assert.equal(Object.keys(g.load().x).length, max);
  const h = game(); h.start(max - ISLE.length + 1);
  assert.equal(h.G.prvMoveIsle(ISLE[0], h.div(1).cells.includes(ISLE[0]) ? 2 : 1), false);
  assert.match(h.msg(), /hexes moved by hand/); assert.equal(h.moved(), max - ISLE.length + 1);
});
