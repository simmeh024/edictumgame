// The maps' names, cities and sites, kept from picture to picture and painted from ready pictures while they move, where the
// land is drawn by WebGL (docs/map-webgl.md; game/lazy/mapnames.js and
// game/parts/js/2026-12-28-map-webgl.js). The recorder plays back what it was told, a tape is used only for a view it
// holds and only after a movement, and whatever fails leaves the names to the 2D map. test/map-webgl.mjs drives it in the page.
// Run with: node --test test/map-names.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), read = f => readFileSync(new URL('../game/' + f, import.meta.url), 'utf8'), part = read('parts/js/2026-12-28-map-webgl.js'), lazy = read('lazy/mapnames.js');
const cut = (a, b) => { const i = game.indexOf(a); assert.ok(i >= 0, a); const j = game.indexOf(b, i); assert.ok(j > i, b); return game.slice(i, j); };

/* a 2D canvas that writes down what is painted, with the pen and the transform it is painted with */
const PEN = { fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', globalAlpha: 1, lineJoin: 'miter', lineCap: 'butt', miterLimit: 10, shadowColor: 'rgba(0, 0, 0, 0)', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, letterSpacing: '0px', globalCompositeOperation: 'source-over', imageSmoothingEnabled: true };
function paper() {
  const log = [], stack = [], pen = g => Object.fromEntries(Object.keys(PEN).map(k => [k, g[k]])), r = v => (typeof v === 'number' ? +v.toFixed(6) : v); let m = [1, 0, 0, 1, 0, 0], dash = [], path = [];
  const at = (x, y) => [r(m[0] * x + m[2] * y + m[4]), r(m[1] * x + m[3] * y + m[5])], mul = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
  const g = { ...PEN, canvas: { dataset: { map: 'main' } }, log, save() { stack.push([pen(g), m, dash]); }, restore() { const o = stack.pop(); if (o) { Object.assign(g, o[0]); m = o[1]; dash = o[2]; } }, translate: (x, y) => mul(1, 0, 0, 1, x, y), scale: (x, y) => mul(x, 0, 0, y, 0, 0), rotate: a => mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0), transform: mul,
    setLineDash: a => { dash = [...a]; }, getLineDash: () => dash, beginPath: () => { path = []; }, measureText: t => ({ width: t.length * 6, actualBoundingBoxLeft: t.length * 3, actualBoundingBoxRight: t.length * 3, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 3 }) };
  for (const k of ['moveTo', 'lineTo']) g[k] = (x, y) => path.push([k, ...at(x, y)]); g.arc = (x, y, q, ...o) => path.push(['arc', ...at(x, y), r(q * m[0]), ...o.map(r)]); g.closePath = () => path.push(['closePath']);
  for (const op of ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage']) g[op] = (...a) => log.push(JSON.stringify([op, a.map(v => (v && v.id) || r(v)), m.map(r), pen(g), dash, /^(fill|stroke)$/.test(op) && !a.length ? path : 0])); return g;
}
/* a few marks as the game makes them: a label with its halo, a city (a picture), a diamond turned and scaled, a dashed line */
const CITY = { id: 'city', width: 20, height: 12 }, ICON = { id: 'icon' };
const label = (g, t, x, y) => { g.font = '600 14px serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.strokeText(t, x, y); g.fillStyle = '#111111'; g.fillText(t, x, y); };
const site = (g, x, y) => { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, -9); g.lineTo(9, 0); g.lineTo(0, 9); g.lineTo(-9, 0); g.closePath(); g.fillStyle = '#eeeeee'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#a87a10'; g.stroke(); g.scale(0.5, 0.5); g.translate(-12, -12); g.lineCap = 'round'; g.stroke(ICON); g.restore(); };
const PLACES = [[100, 100, 'Alder'], [400, 120, 'Birk'], [900, 300, 'Cedar']];
function world(g, T, kind, s, w, h, scr, off, col, boxes) {
  world.n = (world.n || 0) + 1; g.lineJoin = 'round';
  PLACES.forEach(([, , t], i) => { const [x, y] = scr(i); if (off(x, y)) return; g.drawImage(CITY, x - 10, y - 12, 20, 12); label(g, t, x, y - 16); boxes.push({ x: x - 20, y: y - 30, w: 40, h: 16 }); site(g, x + 30, y); });
  g.setLineDash([3, 2]); g.beginPath(); g.arc(50, 50, 4, 0, 7); g.stroke(); g.setLineDash([]); g.lineJoin = 'bevel'; g.canvas._dc = { lit: PLACES.map((p, i) => ({ x: scr(i)[0], y: scr(i)[1] })), smoke: [], launch: [], glow: [], items: [] }; g.canvas._cp = { lines: [{ t: 'Alder', x: scr(0)[0], y: scr(0)[1] }] };
}
/* the module, on a map 1,000 wide and 600 high at scale 1 */
function mod(names = world, { dpr = 1 } = {}) {
  const ev = {}, sheets = [], canvas = () => { const c = { width: 0, height: 0, getContext: () => c.g || (c.g = Object.assign(paper(), { setTransform() {} })) }; sheets.push(c); return c; };
  const window = {}, clock = { t: 1e6 }; vm.runInNewContext(lazy, { window, document: { createElement: canvas, fonts: { addEventListener: (t, f) => { ev[t] = f; } } }, Date: { now: () => clock.t } });
  const PW = 1000, m = window.EdictumLazy.mapnames({ MAP: { cx: PLACES.map(p => p[0]), cy: PLACES.map(p => p[1]), H: 600 }, MAP_PW: PW, HEX_W: 17, mapTurns: (ox, s, w) => { const P = PW * s, out = []; for (let x = ox - Math.ceil((ox + P) / P) * P; x < w; x += P) if (x + P > 0) out.push(x); return out; }, mapNames: names, mfxDpr: () => dpr });
  const T = {}, col = { ink: '#111' }, cv = { clientWidth: 300, clientHeight: 200, width: 300 * dpr, height: 200 * dpr }; m.pen({ ...PEN });
  /* a picture of 300 by 200 with the view's middle at (cx, cy) */
  const q = (cx = 150, cy = 100, more = {}) => ({ T, s: 1, ox: 150 - cx, oy: 100 - cy, w: 300, h: 200, dpr, col, ...more });
  /* a frame of a movement on a canvas of its own: what is put where, or false */
  const move = (cx = 150, cy = 100, k = 1) => { const g = Object.assign(paper(), { setTransform() {}, drawImage: (c, ...a) => g.put.push(a), put: [] }); return m.move(cv, g, { cx, cy }, k) && g.put; };
  return { m, q, T, cv, ev, sheets, clock, move };
}

test('what is recorded is played back stroke for stroke, with the same pen, and moved as a whole', () => {
  const P = mod(), q = P.q(), a = paper(), b = paper(), scr = d => i => [PLACES[i][0] + q.ox + d, PLACES[i][1] + q.oy], off = (x, y) => x < -30 || y < -30 || x > 330 || y > 230;
  world(a, q.T, 'main', 1, 300, 200, scr(0), off, q.col, []); const L = P.m.layout(q, true); L.play(b); assert.deepEqual(b.log, a.log); assert.ok(a.log.length >= 7);
  assert.equal(b.lineJoin, 'miter', 'playing leaves the pen as it was'); L.after(b); for (const k of Object.keys(PEN)) assert.equal(b[k], a[k], 'and after() as the names leave it: ' + k);
  assert.deepEqual(plain(L.boxes[0]), { x: 80, y: 70, w: 40, h: 16 }); assert.deepEqual(plain(L.dc.lit[0]), { x: 100, y: 100 });
  assert.equal(P.m.layout(P.q(140, 90)), null, 'a tape of this view alone does not reach the next'); P.m.ahead(P.q(), 128);
  const n = world.n, M = P.m.layout(P.q(140, 90)), c = paper(), d = paper(); assert.ok(M, 'one that goes on round about does'); M.play(c); assert.equal(world.n, n, 'is not worked out again');
  world(d, q.T, 'main', 1, 300, 200, i => [PLACES[i][0] + 10, PLACES[i][1] + 10], off, q.col, []); assert.deepEqual(where(c.log).slice(0, 6), where(d.log).slice(0, 6)); assert.deepEqual(plain(M.boxes[0]), { x: 90, y: 80, w: 40, h: 16 });
});
const plain = o => JSON.parse(JSON.stringify(o));
/* what is painted, where it ends up and in which colours: a tape is played moved as a whole, so its numbers are others */
const where = log => log.map(l => { const [op, a, m, p, dash, path] = JSON.parse(l), k = a.findIndex(v => typeof v === 'number'), at = k < 0 ? [m[4], m[5]] : [m[0] * a[k] + m[4], m[3] * a[k + 1] + m[5]]; return [op, k > 0 || typeof a[0] === 'string' ? a[0] : '', at, m[0], path, dash, p.lineJoin, p.globalAlpha, ...(op === 'drawImage' ? [] : /^fill/.test(op) ? [p.fillStyle] : [p.strokeStyle, p.lineWidth, p.lineCap]), /Text/.test(op) ? [p.font, p.textAlign] : 0]; });

test('what the recorder does not know stops it, so that the names are drawn as before', () => {
  for (const f of [g => g.clip(), g => g.setTransform(1, 0, 0, 1, 0, 0), g => { g.beginPath(); g.moveTo(0, 0); g.translate(4, 4); g.lineTo(5, 5); g.stroke(); }]) { const P = mod(f); assert.throws(() => P.m.layout(P.q(), true)); }
});

test('a tape is used only for a view it holds, at its scale, colours, world and age', () => {
  const P = mod(), { m, q } = P; assert.equal(m.layout(q()), null, 'nothing is kept at first'); assert.equal(m.ahead(q(), 128), true, 'made in an idle moment'); assert.equal(m.info().stat.ahead, 1);
  const holds = x => { const s = m.info().tape, r = !!m.layout(x); assert.equal(m.info().tape, s); return r; };
  assert.ok(holds(q())); assert.ok(holds(q(300, 150)), 'half a view on'); assert.ok(holds(q(150 + 1000, 100)), 'the same place, once round the globe'); assert.equal(holds(q(700, 100)), false, 'too far');
  assert.equal(holds(q(150, 100, { s: 1.1 })), false); assert.equal(holds(q(150, 100, { dpr: 2 })), false); assert.equal(holds(q(150, 100, { col: { ink: '#eee' } })), false); assert.equal(holds(q(150, 100, { T: {} })), false);
  /* in the middle of a movement, a plate of 100 round the view: the tape reaches 0.85 of a view beyond the first one */
  const plate = cx => q(cx, 100, { ox: 250 - cx, oy: 0, w: 500, h: 400, view: [100, 100, 300, 200] }), some = cx => !!m.layout(plate(cx), false, 0.35); assert.equal(holds(plate(150 + 300)), false, 'it does not hold all of the plate'); assert.equal(some(150 + 300), true, 'but enough of the view'); assert.equal(some(150 + 420), true); assert.equal(some(150 + 480), false, 'and then too little');
  P.clock.t += 6 * 60e3; assert.equal(holds(q()), false, 'after five minutes'); P.clock.t -= 6 * 60e3; assert.ok(holds(q())); m.drop(); assert.equal(m.layout(q()), null, 'dropped when something changed');
  assert.equal(m.ahead(q(), 128), true); assert.equal(m.ahead(q(), 128), true); assert.equal(m.ahead(q(), 128), false, 'and made once'); assert.equal(m.info().stat.ahead, 2);
  for (const [cx, cy, s] of [[0, 0, 1], [999, 600, 1], [150, 100, 0.2], [500, 300, 0.31], [20, 590, 7]]) { let n = 0; const x = q(150, 100, { s, ox: 150 - cx * s, oy: 100 - cy * s }); while (m.ahead(x, 128)) assert.ok(++n < 3, 'it comes to an end: ' + [cx, cy, s]); assert.ok(m.layout(x), 'and holds the view'); }
});

test('the pictures: a label with its halo is one, the same city twice is one on the sheet, and every mark has its box', () => {
  const P = mod(), g = P.m.groups(P.m.layout(P.q(500, 200, { ox: 0, oy: 0, w: 1000, h: 600 }), true).tape), key = g.map(P.m.keyOf), of = (k, n) => g.map((x, i) => [x, key[i]]).filter(([x]) => x.kind === k)[n];
  assert.equal(g.filter(x => x.kind === 'i').length >= 3, true); assert.equal(of('i', 0)[1], of('i', 1)[1], 'the same city'); assert.equal(of('i', 0)[0].grow, 1, 'cities grow with the map'); assert.equal(of('t', 0)[0].grow, 0, 'names keep their size');
  assert.equal(of('t', 0)[0].p.length, 2, 'halo and letters'); assert.notEqual(of('t', 0)[1], of('t', 1)[1]); assert.equal(of('p', 0)[1], of('p', 1)[1], 'the same mark, wherever it is'); assert.equal(of('p', 0)[0].p.length, 3, 'its sheet, its edge and its sign');
  const b = of('p', 0)[0].b; assert.ok(b[0] < 121 && b[2] > 139 && b[1] < 91 && b[3] > 109, 'round the whole of it'); assert.ok(b[2] - b[0] < 40);
});

test('while the map moves each name and city is put at its place from the sheet, names at their own size', () => {
  const P = mod(), { m, q, move } = P; assert.equal(move(), false, 'not without names'); m.ahead(q(), 128); assert.equal(m.info().stat.loads, 0, 'the sheet in a moment of its own'); assert.equal(move(), false);
  assert.equal(m.ahead(q(), 128), true); assert.equal(m.info().stat.loads, 1); assert.equal(m.ahead(q(), 128), false);
  /* on the picture at rest: a city from (90, 88) of 20 by 12 at Alder, and its label's middle at 100 */
  const city = p => p.find(a => a[2] >= 20 && a[2] <= 23 && a[3] <= 15 && a[4] < 120), at = p => { const a = city(p); return a && [a[4], a[5], a[6] / a[2]]; }, wide = p => p.reduce((b, a) => (a[2] > b[2] ? a : b));
  assert.ok(move().length >= 3); assert.deepEqual(at(move()), [90, 88, 1]); assert.deepEqual(at(move(170, 100)), [70, 88, 1]); assert.deepEqual(at(move(150, 100, 2)), [30, 76, 2], 'twice as near, a city grows'); assert.deepEqual(at(move(1150, 100)), [90, 88, 1], 'once round the globe');
  const name = move(150, 100, 2).filter(a => a[2] > 25), far = move(150, 100, 0.5).filter(a => a[2] > 25); assert.ok(name.length && name.every(a => a[6] === a[2] && a.every(Number.isInteger)), 'a name does not, and stays on whole pixels'); assert.ok(far.length && far.every(a => a[6] === a[2] / 2), 'and shrinks with the map');
  assert.ok(move(150, 100).length < m.info().set.L.length, 'only what is in view'); assert.deepEqual(move(500, 560).filter(a => a[4] > 300 || a[5] > 200), []);
  P.ev.loadingdone(); assert.equal(move(), false, 'a typeface came in: what was painted with another is not shown'); assert.equal(m.layout(q()), null); m.ahead(q(), 128); m.ahead(q(), 128); assert.ok(move());
  const c = m.info().sheet.c; assert.equal(c.width, 2048); m.hide(); assert.equal(c.width, 1, 'the sheet is let go with the page'); assert.equal(move(), false); assert.equal(m.layout(q()), null);
  const D = mod(); D.m.ahead(D.q(), 128); D.m.ahead(D.q(), 128); assert.ok(D.move()); D.m.info().set.dpr = 2; assert.equal(D.move(), false, 'nor for a screen of another density');
});

test('names that do not fit get a larger sheet, and what lies furthest out goes first when none is large enough', () => {
  const many = n => (g, T, k, s, w, h, scr, off, col, boxes) => { for (let i = 0; i < n; i++) label(g, 'x'.repeat(60) + i, 10 + (i % 7) * 40, 10 + i); }, load = n => { const P = mod(many(n)); P.m.layout(P.q(500, 300, { ox: 0, oy: 0, w: 1000, h: 600 }), true); P.m.load(P.m.info().tape); return { h: P.m.info().sheet.h, ...P.m.info().stat }; };
  const a = load(40), b = load(600), c = load(2500); assert.deepEqual([a.h, a.short], [1024, 0]); assert.ok(b.h > 1024 && !b.short, JSON.stringify(b)); assert.deepEqual([c.h, c.short], [4096, 1]); assert.ok(c.drawn > 500 && c.drawn < 2500);
});

/* the part, with a stand-in page and module */
function page({ gl, m = {} } = {}) {
  const asked = [], calls = [], timers = [], L = { boxes: [], dc: { s: 1 }, lines: [], tape: {}, play() {}, after() {} };
  const nm = { pen: () => calls.push('pen'), drop: () => calls.push('drop'), layout: (q, make, part) => { calls.push('layout ' + make + (part ? ' ' + part : '')); if (nm.throws) throw new Error('boom'); return nm.has === false && !make ? null : L; }, load: () => calls.push('load'), room: () => null, late: () => { calls.push('late'); return nm.tape || null; }, ahead: () => { calls.push('ahead'); return true; }, move: () => { if (nm.throws) throw new Error('boom'); return true; }, hide: () => calls.push('hide'), ...m };
  const S = { world: {}, view: 'map' }, HIDN = { w: 1 }, c = vm.createContext({ S, HIDN, LZ: { mods: { mapnames: nm, mapgl: { ready: () => true, why: () => '', hide() {}, draw: () => true } }, bad: {}, ld: {} }, LZ_API: {}, MAPOPT_MEM: gl === undefined ? {} : { gl }, mapOpt: (k, d) => (k in c.MAPOPT_MEM ? c.MAPOPT_MEM[k] : d), setMapOpt() {}, lzMod: n => { asked.push(n); return c.LZ.mods[n] || null; }, mapDraftOn: false, mapAsDrawn: (v, f) => f(), mapMoving: v => !!v.on, mapTerr: () => ({}), mfxDpr: () => 1, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    mapPlateOk: () => true, portalRole: () => '', MAP_CONTROLS: [], mfxTilt: false, esc: x => x, viewOf: () => ({}), mapScale: () => 1, setTimeout: f => timers.push(f), window: {}, document: { addEventListener() {}, querySelectorAll: () => [] } });
  vm.runInContext(part + '\nthis.X={mglNames,mglNmLate,mglNmOn,mglNmAhead,mglNmMove,mglHide,MGL_NM};', c); const cv = { dataset: { map: 'main' }, parentElement: { isConnected: true, classList: { contains: k => k === 'map-wrap' } }, _wd: [S.world, 1], _mmf: { gl: 1, cx: 0, cy: 0, s: 1 }, _mmcol: {}, clientWidth: 300, clientHeight: 200 };
  return { ...c.X, c, nm, asked, calls, timers, cv, S, HIDN, L, full: () => { calls.length = 0; return c.X.mglNames(cv, null, { g: {} }); }, plate: (P = { gl: true, nm: true, m: 40 }) => { calls.length = 0; c.mapDraftOn = true; try { return c.X.mglNames(cv, P, { g: {} }); } finally { c.mapDraftOn = false; } } };
}

test('names are used again only by the picture a movement ends with; any other reason to draw works them out', () => {
  const P = page({ gl: 1 }), { cv } = P, moved = () => { cv._set = 1; }; assert.equal(P.full(), null); assert.deepEqual(P.calls, ['pen', 'drop'], 'and what was kept is forgotten');
  moved(); assert.equal(P.full(), P.L); assert.equal(cv._dc, P.L.dc, 'the overlay has its lights'); assert.equal(cv._set, 0); assert.equal(P.full(), null, 'once for each movement');
  moved(); cv._chg = 1; assert.equal(P.full(), null, 'something else asked for it too'); moved(); P.S.world = {}; assert.equal(P.full(), null, 'the world changed'); cv._wd = [P.S.world, 1]; moved(); P.HIDN.w = 2; assert.equal(P.full(), null, 'a holder hidden or shown'); cv._wd[1] = 2; moved(); assert.equal(P.full(), P.L);
  P.nm.has = false; moved(); assert.equal(P.full(), null, 'nor when none are kept for this place'); assert.deepEqual(P.calls, ['pen', 'layout false']);
  assert.equal(P.plate(), P.L, 'a plate that goes without has them made'); assert.deepEqual(P.calls, ['layout true', 'load']); assert.equal(P.plate({ gl: true, nm: false, m: 40 }), null, 'one with names has them drawn as before when none are kept');
  cv.on = true; cv._mm = {}; P.plate(); assert.deepEqual(P.calls, ['layout false 0.35', 'layout true 0.35', 'load'], 'in the middle of a movement a part will do'); P.plate({ gl: true, nm: false, m: 40 }); assert.deepEqual(P.calls, ['layout false'], 'but not for names painted on the plate');
});

test('a plate at a new scale in the middle of a zoom has its names after it, a step a frame', () => {
  const P = page({ gl: 1 }), { cv, nm } = P, R = { boxes: [1], play() {}, after() {} }; cv.on = true; cv._mm = {}; nm.has = false; nm.room = () => R; nm.tape = { new: 1 };
  assert.equal(P.plate(), R, 'the room of the names that are still up'); assert.deepEqual(P.calls, ['layout false 0.35'], 'and nothing is worked out in this frame'); assert.equal(cv._mm.nmq.q.g, null);
  P.calls.length = 0; P.mglNmLate(cv); assert.deepEqual(P.calls, ['late']); P.mglNmLate(cv); assert.deepEqual(P.calls, ['late', 'load']); P.mglNmLate(cv); assert.deepEqual(P.calls, ['late', 'load'], 'and done');
  P.plate(); nm.has = true; assert.equal(P.plate(), P.L); assert.equal(cv._mm.nmq, null, 'a later plate that has its names owes none'); nm.has = false; P.plate(); nm.throws = true; P.mglNmLate(cv); nm.throws = false; nm.tape = null; P.plate(); P.mglNmLate(cv); assert.equal(cv._mm.nmq, null);
  cv.on = false; nm.has = false; P.plate(); assert.deepEqual(P.calls, ['layout true', 'load'], 'at rest there is time'); assert.ok(cut('function mapMoveEnd(cv){', '\n').includes('mm.nmq=null;')); assert.match(cut('function mapMotionFrame(cv){', '\n}\n'), /if\(mapCompose\(cv\)\)\{mglNmLate\(cv\);return;\}/);
});

test('the names in motion hold their room at another scale, and the plate’s own come after', () => {
  const P = mod(), { m, q } = P, at = (s, cx = 150, cy = 100, more = {}) => q(cx, cy, { s, ox: 150 - cx * s, oy: 100 - cy * s, view: [0, 0, 300, 200], ...more }); assert.equal(m.room(at(2), 0.35), null, 'none are up'); m.layout(q(), true); m.load(m.info().tape);
  const near = at(2), R = m.room(near, 0.35), n = world.n; assert.deepEqual(plain(R.boxes[0]), { x: 100 * 2 + near.ox - 20, y: 78 * 2 + near.oy - 8, w: 40, h: 16 }, 'zoomed in a name keeps its size, round its place'); const g = paper(); R.play(g); assert.equal(g.log.length, 0); R.after(g); assert.equal(g.lineJoin, 'bevel');
  const far = m.room(at(0.7), 0.35); assert.ok(Math.abs(far.boxes[0].w - 28) < 1e-9, 'zoomed out it is smaller, as it is drawn'); assert.equal(m.room(at(0.7, 900), 0.35), null, 'too little of the view'); assert.equal(m.room(at(2, 150, 100, { T: {} }), 0.35), null); assert.equal(m.room(at(2, 150, 100, { dpr: 2 }), 0.35), null); assert.equal(world.n, n);
  const t = m.late(near); assert.ok(t); assert.equal(m.info().set === t, false, 'worked out, and not up yet'); assert.ok(P.move(150, 100, 2)); m.load(t); assert.equal(m.info().set, t); assert.ok(m.layout(near, false, 0.35), 'and there for the next plate');
});

test('a plate is drawn again in idle time after a change, not after the minute’s redraw', () => {
  const P = page({ gl: 1 }), { cv } = P; P.full(); assert.equal(cv._pold, 1); cv._pold = 0; cv._clk = 1; cv._chg = 1; P.full(); assert.equal(cv._pold, 0); cv._set = 1; P.full(); assert.equal(cv._pold, 0, 'nor after a movement'); cv._clk = 1; cv._chg = 2; P.full(); assert.equal(cv._pold, 1);
  const pw = cut('function mapPrewarm(cv){', '\n}\n'); assert.ok(pw.indexOf('if(mglNmAhead(cv)){mapPrewarm(cv);return;}') < pw.indexOf('const P=mm.plate;'), 'the names round about before the plate'); assert.ok(pw.includes('!(P.nm&&cv._pold)){if(!P.nm)mapPlatePaste(cv,P);return;}'));
  assert.match(game, /if\(cv\._min!==mk\)\{cv\._clk=1;schedule\(cv\);\}/);
  assert.equal(P.mglNmAhead(cv), true); P.S.world = {}; assert.equal(P.mglNmAhead(cv), false, 'nothing is made of a world the picture does not show');
});

test('off, not in yet or failing: the map draws its names as before', () => {
  const O = page({ gl: 0 }); assert.equal(O.full(), null); assert.equal(O.mglNmOn(), false); assert.equal(O.mglNmAhead(O.cv), false); assert.deepEqual(O.asked, [], 'nothing is asked for'); assert.equal(O.timers.length, 0);
  for (const none of [() => ({ ready: () => false, why: () => 'none' }), () => undefined]) { const N = page(); N.c.LZ.mods.mapgl = none(); assert.equal(N.mglNmOn(), false); assert.deepEqual(N.asked, [], 'nor where the land cannot be drawn, or not yet'); }
  const A = page(); delete A.c.LZ.mods.mapnames; assert.equal(A.mglNmOn(), false); assert.equal(A.full(), null); assert.ok(A.asked.includes('mapnames')); assert.equal(A.mglNmMove(A.cv, {}, {}, 1), false); A.mglHide();
  const E = page({ gl: 1 }); E.nm.throws = true; for (let k = 0; k < 3; k++) { assert.equal(E.mglNmOn(), true); assert.equal(k ? E.plate() : E.mglNmMove(E.cv, {}, {}, 1), k ? null : false); } assert.equal(E.mglNmOn(), false, 'three errors: off until the page is loaded again'); assert.equal(E.MGL_NM.last, 'boom'); assert.ok(E.calls.includes('hide'));
});

test('drawMap, the plate and the page know of them', () => {
  const dm = cut('function drawMap(cv,P){', '\nconst pendingDraw='); assert.ok(dm.includes('nm=gl===1?mglNames(cv,P,') && dm.includes('else mapNames(g,T,kind,s,w,h,scr,off,col,boxes,P&&P.sheet);'), 'only with the land by WebGL, and else as ever');
  assert.ok(dm.includes("if(kind==='main'&&(!P||P.nm))svcDraw("), 'a plate the full picture is not laid on has the survey caches of its own');
  const mc = cut('function mapCompose(cv){', '\nfunction mapPlateOk('); assert.ok(mc.includes('(P.nm&&!mglNmOn())') && mc.includes('if(P.nm||cv._pl!==P){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,PW,PH);if(P.nm&&!mglNmMove(cv,g,v,s))return false;fixedOn();cv._pl=P;}'), 'on the canvas over the plate, for each frame');
  assert.ok(cut('function mapPlate(cv,out){', '\n}\n').includes('if(!P.nm)mapPlatePaste(cv,P);'), 'the names of the full picture are not laid on a plate that goes without');
  /* a movement says so; whoever else asks for a picture is counted */
  const c = vm.createContext({ pendingDraw: new Set(), MAP_AFTER: {}, requestAnimationFrame() {} }), cv = {}; vm.runInContext(cut('function schedule(cv){', '\n/* The page drawn at founding'), c); cv._mv = 1; c.schedule(cv); assert.equal(cv._chg || 0, 0); c.schedule(cv); assert.equal(cv._chg, 1, 'also while a picture is already asked for');
  assert.ok(cut('function mapMoveStart(cv){', '\n}\n').includes('cv._mv=1;')); assert.ok(cut('function mapMoveEnd(cv){', '\n').includes('cv._set=cv._mv=1;'));
});
