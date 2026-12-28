// The World map's land by WebGL, a trial behind a switch (docs/map-webgl.md; game/lazy/mapgl.js and
// game/parts/js/2026-12-28-map-webgl.js): off for everyone and seen by admins only, the 2D map whenever it cannot draw,
// and the tables the program reads. test/map-webgl.mjs drives it in the page.
// Run with: node --test test/map-webgl.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), part = readFileSync(new URL('../game/parts/js/2026-12-28-map-webgl.js', import.meta.url), 'utf8'), lazy = readFileSync(new URL('../game/lazy/mapgl.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = game.indexOf(a); assert.ok(i >= 0, a); const j = game.indexOf(b, i); assert.ok(j > i, b); return game.slice(i, j); };

/* the part, with a stand-in page and drawing */
function page({ role = '', gl, m = {} } = {}) {
  const asked = [], calls = [], on = {}, controls = [], timers = [];
  const mod = { ok: true, bad: '', start: any => calls.push('start ' + any), ready: () => mod.ok, why: () => mod.bad, draw: (...a) => { calls.push('draw'); if (mod.throws) throw new Error('boom'); return mod.can !== false; }, hide: () => calls.push('hide'), ...m };
  const c = vm.createContext({ LZ: { mods: { mapgl: mod }, bad: {}, ld: {} }, LZ_API: {}, MAPOPT_MEM: gl === undefined ? {} : { gl }, mapOpt: (k, d) => (k in c.MAPOPT_MEM ? c.MAPOPT_MEM[k] : d), setMapOpt: (k, v) => { c.MAPOPT_MEM[k] = v; }, lzMod: n => { asked.push(n); return c.LZ.mods[n] || null; },
    mapPlateOk: cv => !cv.tilted, portalRole: () => role, MAP_CONTROLS: controls, mfxTilt: false, esc: x => x, viewOf: () => ({}), mapScale: () => 1, setTimeout: f => timers.push(f), window: {}, document: { addEventListener: (t, f) => { on[t] = f; }, querySelectorAll: () => [] } });
  vm.runInContext(part + '\nthis.X={mglPick,mglOn,mglLand,mglMove,mglCover,mglState,MGL_KEEP,MGL_ERR};', c);
  return { ...c.X, c, mod, asked, calls, on, timers, html: () => controls.map(f => f()).join(''), cv: { dataset: { map: 'main' }, _mmcol: {} } };
}

test('off for everyone: nothing is asked for, and only an admin sees the switch', () => {
  for (const role of ['', 'amb', 'mod']) { const P = page({ role }); assert.equal(P.html(), '', role || 'a player'); assert.equal(P.mglOn(P.cv), false); assert.equal(P.mglLand(P.cv, {}, {}, 1, {}, 0.5), false); assert.deepEqual(P.asked, []); assert.equal(P.timers.length, 0); }
  const A = page({ role: 'admin' }); assert.match(A.html(), /data-mgl="1">/); assert.match(A.html(), /Faster map \(trial\)/); assert.deepEqual(A.asked, [], 'seeing it fetches nothing');
  A.on.change({ target: { dataset: { mgl: '1' }, checked: true } }); assert.equal(A.mglPick(), 1); assert.match(A.html(), /data-mgl="1" checked>[\s\S]*<span class="hint">on<\/span>/); assert.equal(A.mglOn(A.cv), true);
  assert.match(page({ gl: 1 }).html(), /checked/, 'a player who has it on can put it off');
  assert.equal(page({ gl: 1 }).timers.length, 1, 'asked for as the page settles');
});

test('the 2D map draws whenever the land cannot be: other maps, a tilted one, not ready, no chip, taken away, errors', () => {
  const P = page({ gl: 1 }), draw = () => P.mglLand(P.cv, {}, {}, 1, {}, 0.5);
  assert.equal(draw(), true); assert.ok(P.cv._mgl);
  P.mod.can = false; assert.equal(draw(), false); assert.equal(P.cv._mgl, null); assert.equal(P.calls.at(-1), 'hide'); P.mod.can = true;
  for (const map of ['mini', 'visit', 'found', 'prov', 'atlas']) assert.equal(P.mglOn({ dataset: { map } }), false, map);
  assert.equal(P.mglOn({ dataset: { map: 'main' }, tilted: true }), false);
  P.mod.ok = false; assert.equal(draw(), false); assert.ok(P.calls.includes('start false'), 'and it is started'); assert.equal(P.mglState(), 'getting ready');
  P.mod.bad = 'none'; assert.equal(draw(), false); assert.equal(P.mglState(), 'not possible in this browser'); P.mod.bad = ''; P.mod.ok = true;
  P.mod.throws = true; for (let k = 0; k < 3; k++) { assert.equal(P.mglPick(), 1); assert.equal(draw(), false); } assert.equal(P.mglPick(), 0, 'three errors: off until the page is loaded again');
  assert.equal(page({ gl: 2 }).mglPick(), 2);
});

test('the file starts the drawing as it comes in, without waiting for the map to be drawn again', async () => {
  const P = page({ gl: 1 }), LZ = P.c.LZ; P.mod.ok = false; delete LZ.mods.mapgl; let come; LZ.ld.mapgl = new Promise(f => { come = f; });
  assert.equal(P.mglLand(P.cv, {}, {}, 1, {}, 0.5), false); assert.equal(P.mglLand(P.cv, {}, {}, 1, {}, 0.5), false); assert.deepEqual(P.calls, []); assert.equal(P.mglState(), 'getting ready');
  LZ.mods.mapgl = P.mod; delete LZ.ld.mapgl; come(P.mod); await null; await null; assert.deepEqual(P.calls, ['start false'], 'once');
  const Q = page({ gl: 1 }); delete Q.c.LZ.mods.mapgl; let no; Q.c.LZ.ld.mapgl = new Promise((f, g) => { no = g; }); Q.mglLand(Q.cv, {}, {}, 1, {}, 0.5); delete Q.c.LZ.ld.mapgl; Q.c.LZ.bad.mapgl = 'failed'; no(new Error('failed')); await null; await null; assert.equal(Q.mglState(), 'could not be loaded');
});

test('a swipe goes on past the plate’s margin until too little of the view has its names', () => {
  const { mglCover, MGL_KEEP } = page(), V = { w: 1000, h: 800 };
  assert.equal(mglCover(V, 100, 100, 500, 400), 1); assert.equal(mglCover(V, 750, 0, 500, 800), 0.5); assert.equal(mglCover(V, -250, 0, 500, 800), 0.5); assert.equal(mglCover(V, 2000, 0, 500, 800), 0); assert.equal(MGL_KEEP, 0.35);
  const mc = cut('function mapCompose(cv){', '\nfunction mapPlateOk(');
  assert.ok(mc.includes('if(!V||!P.gl===mglOn(cv))return false;'), 'a plate made the other way is not used');
  assert.ok(mc.includes('if((px<-e||py<-e||px+pw>V.w+e||py+ph>V.h+e)&&!(P.gl&&mglCover(V,px,py,pw,ph)>=MGL_KEEP))return false;'), 'without WebGL as before');
  assert.ok(mc.includes('if(P.gl&&!mglMove(cv,v,s))return false;'), 'the land of each frame');
  assert.ok(cut('function mapPlatePaste(cv,P){', '\n}\n').includes('!f.gl===!P.gl'), 'an old picture is not pasted on a plate of the other kind');
});

test('drawMap leaves out what lies in the land, and a poster never does', () => {
  const dm = cut('function drawMap(cv,P){', '\nconst pendingDraw=new Set();');
  assert.ok(dm.includes("gl=P?!!P.gl:mglLand(cv,kind==='main'?mapTerr(kind):null,v,s,col,TA);")); assert.ok(dm.includes('if(gl)g.clearRect(0,0,w,h);else{g.fillStyle=sfDeep(col);g.fillRect(0,0,w,h);}'));
  assert.equal([...game.matchAll(/P\.gl=(?!=)/g)].length, 1, 'only a drag’s plate asks for it');
  for (const s of ['useBmp=!gl&&', 'const useTiles=!gl&&', 'else if(!useTiles&&!gl){sfUnder', 'else if(!gl){g.globalAlpha=TA;', 'if(!axFlat&&!gl)rlfShade(', 'else if(!gl)for(const [o,cells] of byO){g.beginPath();edgeList(', 'baked=gl||useBmp||useTiles;']) assert.ok(dm.includes(s), s);
});

test('every layer under the nations’ colours on the World map leaves its drawing to the land (M.gl)', () => {
  let n = 0;
  for (const m of game.matchAll(/MAP_LAYERS\.push\(\{stage:'terrain'(?:,kinds:\[([^\]]*)\])?/g)) {
    if (m[1] !== undefined && !/'main'/.test(m[1])) continue; n++;
    assert.ok(game.slice(m.index, m.index + 900).includes('M.gl'), 'docs/map-webgl.md, When you change how the land looks: ' + game.slice(m.index, m.index + 160));
  }
  assert.equal(n, 2, 'the seasons and the lens');
});

/* the drawing itself, on a small map, with a stand-in for WebGL that keeps the tables it is given */
function small({ lostFirst } = {}) {
  const COLS = 6, ROWS = 6, N = 36, cx = [], cy = [], nbr = new Int32Array(N * 6), HEX_R = 10, HEX_W = Math.sqrt(3) * HEX_R;
  for (let i = 0; i < N; i++) { const r = Math.floor(i / COLS), c = i % COLS, o = r & 1; cx.push(HEX_W * (c + o / 2) + HEX_W / 2); cy.push(15 * r + 10);
    [[1, 0], [o, 1], [o - 1, 1], [-1, 0], [o - 1, -1], [o, -1]].forEach(([dx, dy], k) => { const y = r + dy; nbr[i * 6 + k] = y < 0 || y >= ROWS ? -1 : y * COLS + (c + dx + COLS) % COLS; }); }
  const T = new Uint8Array(N).fill(1); for (const i of [14, 15, 16, 20, 21, 22]) T[i] = 2; T[15] = 4;
  const owner = new Int32Array(N).fill(-1); owner[14] = 1; owner[20] = 1; owner[15] = 0; owner[21] = 0;
  const land = { owner, list: [{ col: '#112233' }, { col: 'rgba(40, 50, 60, .5)' }] }, tex = {}, u = {}, ev = {}; let unit = 0, isLost = false, drawn = 0;
  const gl = new Proxy({ getExtension: () => null, getParameter: () => 4096, isContextLost: () => isLost, getProgramParameter: (p, k) => (k === 'ACTIVE_UNIFORMS' ? 0 : true), activeTexture: k => { unit = k; }, TEXTURE0: 0, createShader: () => ({}), createProgram: () => ({}), createTexture: () => ({}), createBuffer: () => ({}),
    texImage2D: (...a) => { tex[unit] = a; }, drawArrays: () => { drawn++; } }, { get: (o, k) => (k in o ? o[k] : /^[A-Z_0-9]+$/.test(String(k)) ? k : () => {}) });
  const canvas = { width: 0, height: 0, setAttribute() {}, getContext: () => (lostFirst ? null : gl), addEventListener: (t, f) => { ev[t] = f; }, remove() { canvas.parentElement = null; } }, timers = [], drew = { n: 0 };
  const st = { step: 1, key: new Int16Array(N).fill(-1), snow: new Uint8Array(N), ice: new Uint8Array(N) }; st.key[14] = 6; st.snow[15] = 2; st.ice[13] = 1;
  const G = { MAP: { COLS, ROWS, N, W: 110, H: 100, T, nbr, cx, cy }, REG: { id: 'r' }, RECL: { sig: 's' }, HEX_W, HEX_R, MAP_PW: COLS * HEX_W, LAKE_A: 0.42, PAINT_COL: [null, 'sea2', 'land', 'hill', 'mount'], RLF_H: [0, 0, 0.36, 0.7, 0.98], RLF_RS: 0.35, RLF_FC: [0, 1, 2, 3, 4, 5].map(k => Math.cos((60 * k - 225) * Math.PI / 180)), RLF_VEC: 18,
    SF_WL: [2.6, 6.2, 10.8, 16.5], SF_WA: [0.5, 0.36, 0.24, 0.13], SF_DL: [55, 100, 160], SF_LW: [0.9, 1], SF_LWMAX: [1.1, 1.2], SF_SH: [2.6, 3.6, -1, 7.5], SF_RAMP: 8, SEA_ICE: { l: [null, '#010101', '#020202'], d: [] }, SEA_CAP: { l: [null, '#030303', '#040404', '#050505'], d: [] }, SEA_CAPK: [0, 0.4, 0.58, 0.74], SEA_CAPF: [1, 1, 1, 1, 1, 1],
    paintOf: i => T[i], sfField: () => null, sfPal: () => ({ bands: [], sh: [], shA: 0 }), rlfField: () => null, rlfDark: () => false, seaState: () => st, seaPal: () => Array.from({ length: 545 }, (_, k) => (k === 6 ? 'rgba(9,8,7,0.5)' : null)), mtpCells: t => t.list.map((_, o) => [...t.owner.keys()].filter(i => t.owner[i] === o)), mapTerrCol: (t, o) => t.list[o].col, lensEdge: (t, o) => t.list[o].col,
    lensOn: () => false, lensFill: () => null, lensColors() {}, axMapFlat: () => false, axMapB: () => 1, mfxDpr: () => 1, mapMoving: () => true, redraw: () => { drew.n++; } };
  const window = {}; vm.runInNewContext(lazy, { window, document: { createElement: () => canvas }, setTimeout: f => timers.push(f), clearTimeout() {} });
  const m = window.EdictumLazy.mapgl(G), wrap = { prepend: c => { c.parentElement = wrap; } }, cv = { parentElement: wrap, clientWidth: 300, clientHeight: 200 }, col = { sea: '#000001', sea2: '#000002', land: '#000003', hill: '#000004', mount: '#000005', coast: '#000006' };
  return { m, tex, ev, canvas, drew, timers, land, st, G, lose: v => { isLost = v; }, drawn: () => drawn, run: () => { while (timers.length) timers.shift()(); }, draw: () => m.draw(cv, land, { cx: 50, cy: 50 }, 2, col, 0.5) };
}

test('the tables: holders in the order they are painted, borders on both sides, paint, coast and season', () => {
  const P = small(); P.m.start(false); assert.equal(P.draw(), false, 'not before the program is in'); P.run(); assert.equal(P.m.ready(), true); assert.equal(P.drew.n, 1); assert.equal(P.draw(), true); assert.equal(P.drawn(), 1);
  const cell = P.tex[2].at(-1), at = i => [...cell.slice(i * 4, i * 4 + 3)];
  assert.equal(at(14)[0], 1, 'nation 1 has the first hex on the map, so it is painted first'); assert.equal(at(15)[0], 2);
  assert.ok(at(14)[2] & 1, 'the edge of 14 towards 15'); assert.ok(at(15)[2] & 8, 'and of 15 towards 14'); assert.equal(at(16)[0], 0); assert.ok(at(16)[2] & 8, 'free land beside a nation has its half of the border'); assert.equal(at(0)[2], 0);
  assert.equal(at(14)[2] & 2, P.land.owner[P.G.MAP.nbr[14 * 6 + 1]] === 1 ? 0 : 2, 'none within a nation');
  const g = P.tex[0].at(-1), gr = i => [...g.slice(i * 4, i * 4 + 4)]; assert.equal(gr(15)[0], 4); assert.equal(gr(14)[2], 7, 'its season, one up'); assert.equal(gr(15)[2] + gr(15)[3] * 256, 549, 'a peak’s snow'); assert.equal(gr(13)[2] + gr(13)[3] * 256, 546, 'ice');
  assert.ok(gr(14)[1] & 8, 'coast to the west'); assert.ok(gr(13)[1] & 1, 'and on the water’s side'); assert.equal(gr(15)[1] & 9, 0, 'none between land and land');
  const rim = P.tex[1].at(-1); assert.ok(rim[13] & 16, 'the glow beside land'); assert.ok((rim[15] >>> 0) > 0);
  const pal = P.tex[3].at(-1), px = (x, y) => [...pal.slice((y * 1024 + x) * 4, (y * 1024 + x) * 4 + 4)];
  assert.deepEqual(px(0, 2), [40, 50, 60, 128], 'the first painted: nation 1'); assert.deepEqual(px(1, 2), [17, 34, 51, 255]); assert.deepEqual(px(7, 1), [9, 8, 7, 128]); assert.deepEqual(px(549, 1), [4, 4, 4, 255]); assert.deepEqual(px(4, 0), [0, 0, 5, 255]);
});

test('nothing is written again while nothing changed; new land writes one table', () => {
  const P = small(); P.m.start(false); P.run(); P.draw(); for (const k of Object.keys(P.tex)) delete P.tex[k];
  P.draw(); assert.deepEqual(Object.keys(P.tex), []); assert.equal(P.drawn(), 2);
  P.land.owner = P.land.owner.slice(); const next = { ...P.land, owner: P.land.owner }; next.owner[16] = 0; P.land = next;
  const Q = P.m.draw({ parentElement: P.canvas.parentElement, clientWidth: 300, clientHeight: 200 }, next, { cx: 50, cy: 50 }, 2, { sea: '#000001', sea2: '#000002', land: '#000003', hill: '#000004', mount: '#000005', coast: '#000006' }, 0.5);
  assert.equal(Q, true); assert.deepEqual(Object.keys(P.tex), ['2']);
});

test('no chip, a context lost and given back, and lost once too often', () => {
  const N = small({ lostFirst: true }); N.m.start(false); assert.equal(N.m.why(), 'none'); assert.equal(N.draw(), false);
  const P = small(); P.m.start(false); P.run(); assert.equal(P.draw(), true); let kept = 0;
  P.lose(true); P.ev.webglcontextlost({ preventDefault: () => { kept++; } }); assert.equal(kept, 1); assert.equal(P.m.ready(), false); assert.equal(P.draw(), false); assert.equal(P.canvas.parentElement, null, 'taken off the page'); assert.equal(P.drew.n, 2, 'and the map asked to draw itself');
  P.lose(false); P.ev.webglcontextrestored(); P.run(); assert.equal(P.draw(), true, 'back, with every table written again'); assert.ok(P.tex[0] && P.tex[2]);
  for (let k = 0; k < 3; k++) P.ev.webglcontextlost({ preventDefault() {} }); assert.equal(P.m.why(), 'lost');
});

test('the page patch and the picture of a report know its canvas', () => {
  assert.match(game, /const rpOwn=[^\n]*contains\('map-gl'\)/); assert.match(game, /\.map-gl\{position:absolute;left:0;top:0;width:100%;height:100%;z-index:-2;pointer-events:none\}/);
  assert.match(game, /try\{mglAgain\(\);\}catch\(e\)\{\}\n {2}copies\.forEach\(/, 'drawn again just before the canvases are copied');
});
