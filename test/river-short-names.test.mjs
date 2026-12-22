// The name a player gives a short stretch of a river shows on the map (game/parts/js/0250-achievements-for-river-names.js,
// rvNames). A name that cannot follow the water is written level above the middle of its stretch. Until 22 December 2026
// that was the only place tried, so a river named where it leaves its lake never showed the name: the lake was in the
// way at every zoom. The River Skerlorn, which leaves Grey Mere, is one, and test/river-names.mjs failed whenever it
// picked that river. Checked with the game's own rivers and drawing code, over every river of the Meridian Reach.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = re => { const m = src.match(re); assert.ok(m, `source has ${re}`); return m[0]; };
function fn(head) {
  const at = src.indexOf('\n' + head); assert.ok(at >= 0, head + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
/* the region's map and rivers as a page makes them today, and the code that writes the names */
const CODE = [
  cut('const LEG={', '/* a stable key for per-hex randomness'), cut('/* hex geometry for a grid', '/* older Meridian records (map version 2)'), cut('const HEX_R=10,', '\nconst MAP=bakedMap()'),
  line(/^function hash\(str\)\{[^\n]+/m), line(/^const clamp = [^\n]+/m), line(/^function rng\(seed\)\{[^\n]+/m),
  cut('const NPCS_MER = [', '\n];') + '\n];', cut('const NPC_CITY_DEF={', '\n};') + '\n};', cut('/* ───────── Round 10, A: rivers and lakes', '\nlet RV=null'),
  fn('function* rvBuildIt('), fn('function* rvBuild5It('), fn('function* rvFrontIt('), fn('function* rvSouthIt('),
  'const MAP=genMap();const run=it=>{for(;;){const r=it.next();if(r.done)return r.value;}};const RV=run(rvBuildIt({...MAP},REG));',
  fn('function rvCurve('), fn('function rvParts('), line(/^function rvHit\([^\n]+/m), line(/^function rvGlyphW\([^\n]+/m), 'const rvGW=new Map(),rvSync=()=>{},wnSync=()=>{},rvCols=()=>({i:"ink"}),rvGeom=()=>true;',
  line(/^const RV_LVL=[^\n]+/m), cut('function rvNames(M){', '\n/* Bridges.'), 'return {REG,MAP,RV,HEX_W,rvCurve,rvNames};'
].join('\n');
const K = new Function('localStorage', 'window', CODE)({ getItem: () => null }, {});
/* the line each name follows, as rvGeom keeps it */
for (const r of K.RV.list) {
  const { P } = K.rvCurve(r), cum = [0], X = P.map(p => p[0]), Y = P.map(p => p[1]);
  for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(X[k] - X[k - 1], Y[k] - Y[k - 1]));
  r._g = { P, cum, bb: [Math.min(...X) - 6, Math.min(...Y) - 6, Math.max(...X) + 6, Math.max(...Y) + 6] };
}
const NAME = 'the Silverflow', W = 868, H = 668;
/* the names drawn with the view on the first `len` edges of river r, named by a player; hx: the width of a hex on screen
   (37 is as close in as a laptop's map goes), boxes: where other labels stand already */
function drawn(r, len, hx, boxes = []) {
  const s = hx / K.HEX_W, mid = r._g.P[len >> 1], out = []; let font = '', size = 13;
  const g = { get font() { return font; }, set font(f) { font = f; size = +f.match(/([\d.]+)px/)[1]; }, measureText: t => ({ width: t.length * size * 0.53 }), setTransform() {}, translate() {}, rotate() {}, strokeText() {}, fillText(t, x, y) { out.push({ t, x, y }); } };
  const { sn, sb } = r; r.sn = Array.from({ length: r.len }, (_, j) => j < len ? NAME : ''); r.sb = r.sn.map(x => x ? 'me' : null);
  const M = { g, s, ox: W / 2 - mid[0] * s, oy: H / 2 - mid[1] * s, w: W, h: H, boxes, col: {}, dpr: 1, T: null };
  try { K.rvNames(M); } finally { r.sn = sn; r.sb = sb; }
  return { along: out.filter(o => o.t.length === 1).map(o => o.t).join('').includes(NAME), level: out.find(o => o.t === NAME) || null, names: out.filter(o => o.t.length > 1).map(o => o.t), M };
}

test('the River Skerlorn, named where it leaves Grey Mere, shows the name, and the lake keeps its own', () => {
  assert.equal(K.REG.id, 'meridian');
  const r = K.RV.list.find(x => x.name === 'the River Skerlorn'), L = K.RV.lakes.find(x => x.name === 'Grey Mere');
  assert.ok(r && L, 'the river and the lake are on the map');
  const D = drawn(r, 4, 37);
  assert.ok(D.level, 'its name is written level');
  assert.ok(D.names.includes('Grey Mere'), 'the lake\'s name is there too');
  /* clear of the lake, and over the stretch it names */
  const { s, ox, oy } = D.M, half = NAME.length * 13 * 0.53 / 2, X = [], Y = [];
  for (let k = 0; k < L.loop.length; k += 2) { X.push(L.loop[k] * s + ox); Y.push(L.loop[k + 1] * s + oy); }
  assert.ok(D.level.x - half > Math.max(...X) || D.level.y < Math.min(...Y) || D.level.y - 13 > Math.max(...Y), 'the name does not lie on the lake');
  const a = r._g.P[0], b = r._g.P[4];
  assert.ok(D.level.x >= Math.min(a[0], b[0]) * s + ox && D.level.x <= Math.max(a[0], b[0]) * s + ox, 'its middle is over the stretch');
});

test('close in, a name given to any short stretch of any river shows', () => {
  let n = 0; const hidden = [];
  for (const r of K.RV.list) for (const len of new Set([1, 2, 4, r.len >> 2, r.len])) {
    if (len < 1 || len > r.len) continue;
    n++; const D = drawn(r, len, 37); if (!D.along && !D.level) hidden.push(`${r.id}/${len}`);
  }
  assert.ok(n > 2000, 'every river is tried: ' + n);
  assert.deepEqual(hidden, []);
});

test('the middle of the stretch comes first; another label there moves the name aside, then below; with no room it is left out', () => {
  const r = K.RV.list.find(x => x.len === 1 && x._g.P.length === 2 && drawn(x, 1, 37).level && !drawn(x, 1, 37).names.some(t => t !== NAME));
  assert.ok(r, 'a stream of one edge away from lakes');
  const first = drawn(r, 1, 37).level, [A, B] = r._g.P, at = { x: W / 2, y: H / 2 }, s = 37 / K.HEX_W, my = at.y + ((A[1] + B[1]) / 2 - r._g.P[0][1]) * s, mx = at.x + ((A[0] + B[0]) / 2 - r._g.P[0][0]) * s;
  assert.ok(Math.abs(first.x - mx) < 1 && Math.abs(first.y - (my - 13 * 0.75)) < 1, 'level above the middle');
  const below = drawn(r, 1, 37, [{ x: 0, y: 0, w: W, h: Math.max(A[1], B[1]) * s + (at.y - r._g.P[0][1] * s) }]).level;
  assert.ok(below && below.y > my, 'a label over everything above the stream: the name goes below it');
  assert.equal(drawn(r, 1, 37, [{ x: 0, y: 0, w: W, h: H }]).level, null);
});
