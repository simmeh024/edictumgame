// The border of a nation as lines that go all the way round (proLoops, 2026-12-27-par-pari-olympia.js), for the flame of
// the Torch Race border to run along: closed wherever on the map the land lies. Run on the game's own functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const line = (s, start) => { const i = s.indexOf(start); assert.ok(i >= 0, 'the game has ' + start); return s.slice(i, s.indexOf('\n', i)); };
const helpers = read('game/parts/js/0040-helpers.js'), round13 = read('game/parts/js/0400-round-13-rd.js'), olympia = read('game/parts/js/2026-12-27-par-pari-olympia.js');
const from = olympia.indexOf('const PRO_LOOPS='), upTo = olympia.indexOf('\n}\n', from) + 3;
/* the map as the game lays it out: rows of hexes, their middles kept in 32 bits, and the game's order of neighbours */
const COLS = 467, ROWS = 12, N = COLS * ROWS, R = 10, W = Math.sqrt(3) * R;
const MAP = { cx: new Float32Array(N), cy: new Float32Array(N), nbr: new Int32Array(N * 6).fill(-1) };
const EVEN = [[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]], ODD = [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; MAP.cx[i] = W * (c + 0.5 * (r & 1)) + W / 2; MAP.cy[i] = 1.5 * R * r + R;
  (r & 1 ? ODD : EVEN).forEach(([dc, dr], d) => { const x = c + dc, y = r + dr; if (x >= 0 && x < COLS && y >= 0 && y < ROWS) MAP.nbr[i * 6 + d] = y * COLS + x; }); }
const loops = new Function('MAP', [line(helpers, 'const HEX_R='), line(helpers, 'const HCX='), line(round13, 'function edgeList('), olympia.slice(from, upTo), 'return cells=>{const owner=new Int32Array(MAP.cx.length).fill(-1);for(const i of cells)owner[i]=0;return proLoops({owner},0);};'].join('\n'))(MAP);
const closed = l => Math.hypot(l.pts[0][0] - l.pts.at(-1)[0], l.pts[0][1] - l.pts.at(-1)[1]) < .1;
const block = (c0, r0, w, h) => { const o = []; for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) o.push(r * COLS + c); return o; };

test('a block of land has one closed border in every column of the map', () => {
  const open = [];
  for (let c = 0; c + 4 <= COLS; c++) { const l = loops(block(c, 4, 4, 4)); if (l.length !== 1 || !closed(l[0])) open.push(c + ': ' + l.map(x => Math.round(x.L) + (closed(x) ? '' : ' open')).join(' + ')); }
  assert.deepEqual(open, []);
});
test('land up to the edge of the map, with a hole in it, has a closed line round each', () => {
  for (const c of [0, 318, COLS - 5]) { const l = loops(block(c, 0, 5, 5).filter(i => i !== 2 * COLS + c + 2)); assert.equal(l.length, 2); assert.ok(l.every(closed)); assert.equal(Math.round(Math.min(...l.map(x => x.L))), 6 * R); }
});
