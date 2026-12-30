// The map on the canvas where the globe comes round (docs/map-webgl.md, "The seam on the canvas map"; part 0400): the
// ground of every turn first, each between its own ends, with the hexes of the turn beside it in the half hex of room.
// Run with: node --test test/map-seam.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), cut = (a, b) => { const i = game.indexOf(a), j = game.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return game.slice(i, j); };
const code = cut('function seamCols(', '/* the zoomed-out terrain picture') + cut('function mapGround(', '/* ── the land, ready drawn');

/* a globe of 4 columns and 6 rows, a hex 10 wide: a turn is 40 long. The canvas notes what it is told, in device pixels */
function page({ tiles = true } = {}) {
  const log = [], rows = 6, cols = 4, N = rows * cols, cx = [], cy = [];
  for (let i = 0; i < N; i++) { const r = i / cols | 0; cx.push((i % cols) * 10 + 5 + (r & 1) * 5); cy.push(r * 9 + 6); }
  let m = [1, 0, 0, 1, 0, 0]; const st = [];
  const g = { save: () => st.push(m.slice()), restore: () => { m = st.pop(); log.push(['restore']); }, setTransform: (...a) => { m = a; }, translate: (x, y) => { m[4] += m[0] * x; m[5] += m[3] * y; }, beginPath() {}, fill: () => log.push(['fill', g.fillStyle]), rect: (...a) => log.push(['rect', ...a]), clip: () => log.push(['clip']), drawImage: (c, x) => log.push(['picture', c, x]) };
  const c = vm.createContext({ MAP: { COLS: cols, ROWS: rows, N, cx, cy, W: 45, H: 60 }, MAP_PW: 40, HEX_W: 10, HEX_R: 6, TT_MAX: 1.1, PAINT_COL: [null, 'sea2', 'land'], terrainBitmap: () => 'terrain', terrainTiles: (g2, col, s, ox) => { log.push(['tiles', ox]); return tiles; }, sfUnder: () => log.push(['bands']), sfOver: () => log.push(['lines']), hexFill: (g2, i) => log.push(['hex', i, m[0] * cx[i] + m[4]]), rlfFacets: (g2, L) => log.push(['peaks', L.length]) });
  vm.runInContext(code + '\nthis.X={seamCols,seamCells,mapGround};', c); return { ...c.X, g, log, at: () => m };
}
const f = o => ({ col: { sea2: 'shallow', land: 'green' }, s: 1, ox: 0, oy: 0, dpr: 1, w: 100, h: 54, useBmp: false, paintAt: i => (i % 4 === 3 ? 2 : 1), many: true, peaks: false, ...o });

test('the hexes across the seam: the last column before the first, the first after the last', () => {
  const P = page(), plain = x => JSON.parse(JSON.stringify(x));
  assert.deepEqual(plain(P.seamCols(0, 40)), [[-40, 3], [40, 0]]); assert.deepEqual(plain(P.seamCols(12, 25)), []); assert.deepEqual(plain(P.seamCols(-5, 20)), [[-40, 3]]);
  const seen = []; P.seamCells(P.g, 0, 40, 1, 2, L => seen.push([P.at()[4], ...L])); assert.deepEqual(seen, [[-40, 7, 11], [40, 4, 8]]); assert.deepEqual(P.at(), [1, 0, 0, 1, 0, 0], 'and the canvas is left as it was');
});

test('each turn is shown between its own ends, and they meet at one pixel', () => {
  for (const [ox, dpr, s] of [[10, 1, 1], [10.4, 1.25, 0.8], [-3.7, 1.25, 0.7], [7.99, 2, 0.5], [0.1 * 3, 1.25, 0.1 * 8]]) {
    const ends = [-1, 0, 1].map(k => { const P = page(); assert.equal(P.mapGround(P.g, f({ ox: ox + k * 40 * s, dpr, s }), null), true, 'the tiles were used'); assert.equal(P.log.at(-1)[0], 'restore'); const i = P.log.findIndex(x => x[0] === 'clip'); assert.ok(i >= 0 && i < P.log.findIndex(x => x[0] === 'tiles'), 'before the tiles'); const [, a, , b] = P.log.find(x => x[0] === 'rect'); assert.ok(Number.isInteger(a) && Number.isInteger(b)); return [a, a + b]; });
    assert.equal(ends[0][1], ends[1][0]); assert.equal(ends[1][1], ends[2][0]);
  }
  const P = page(); P.mapGround(P.g, f({ many: false }), null); assert.ok(!P.log.some(x => x[0] === 'clip'), 'a single turn needs none');
});

test('close up, the room of half a hex at the seam has the hexes of the turn beside it', () => {
  const P = page({ tiles: false }); assert.equal(P.mapGround(P.g, f({ s: 2, w: 80, h: 100 }), null), false, 'no tiles: its hexes one by one');
  const land = P.log.slice(P.log.findIndex(x => x[0] === 'lines')).filter(x => x[0] === 'hex'), left = land.filter(x => x[2] < 5); assert.ok(left.length >= 3, 'the last column, one turn back'); assert.ok(left.every(x => x[1] % 4 === 3 && [-10, 0].includes(x[2])), JSON.stringify(left));
  assert.ok(P.log.findIndex(x => x[0] === 'bands') < P.log.findIndex(x => x[0] === 'hex')); assert.deepEqual(P.log.filter(x => x[0] === 'fill').map(x => x[1]), ['shallow', 'green']);
  const Q = page(); assert.equal(Q.mapGround(Q.g, f({ useBmp: true, ox: 7 }), null), false); assert.deepEqual(Q.log.find(x => x[0] === 'picture'), ['picture', 'terrain', 7]);
});

test('the ground of every turn comes before anything on it', () => {
  const d = cut('function drawMap(cv,P){', 'const pendingDraw='), i = d.indexOf('turns.map(ox=>mapGround('), j = d.indexOf('for(const ox of turns){'); assert.ok(i > 0 && j > i);
  assert.doesNotMatch(d.slice(j), /terrainBitmap\(|terrainTiles\(|sfUnder\(|sfOver\(/, 'and none is drawn after');
});
