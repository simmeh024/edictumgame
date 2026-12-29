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
  assert.ok(mc.includes('if(!V||!P.gl===mglOn(cv)||(P.nm&&!mglNmOn()))return false;'), 'a plate made the other way is not used');
  assert.ok(mc.includes('if((px<-e||py<-e||px+pw>V.w+e||py+ph>V.h+e)&&!(P.gl&&mglCover(V,px,py,pw,ph)>=MGL_KEEP))return false;'), 'without WebGL as before');
  assert.ok(mc.includes('if(P.gl&&!mglMove(cv,v,s))return false;'), 'the land of each frame');
  assert.ok(cut('function mapPlatePaste(cv,P){', '\n}\n').includes('!f.gl===!P.gl'), 'an old picture is not pasted on a plate of the other kind');
});

test('drawMap leaves out what lies in the land, and a poster never does', () => {
  const dm = cut('function drawMap(cv,P){', '\nconst pendingDraw=new Set();');
  assert.ok(dm.includes("gl=P?!!P.gl:mglLand(cv,kind==='main'?mapTerr(kind):null,v,s,col,TA);")); assert.ok(dm.includes('if(gl)g.clearRect(0,0,w,h);else{g.fillStyle=sfDeep(col);g.fillRect(0,0,w,h);}'));
  assert.equal([...game.matchAll(/P\.gl=(?!=)/g)].length, 1, 'only a drag’s plate asks for it');
  for (const s of ['useBmp=!gl&&', 'const useTiles=!gl&&', 'else if(!useTiles&&!gl){sfUnder', 'else if(!gl){g.globalAlpha=TA;', 'if(!axFlat&&!gl)rlfShade(', 'if(s*HEX_W>=13&&!draft&&!gl){needCells();mapSigns(', 'else if(!gl)for(const [o,cells] of byO){g.beginPath();edgeList(', 'baked=gl||useBmp||useTiles;']) assert.ok(dm.includes(s), s);
});

test('every layer under the nations’ colours on the World map leaves its drawing to the land (M.gl)', () => {
  let n = 0;
  for (const m of game.matchAll(/MAP_LAYERS\.push\(\{stage:'terrain'(?:,kinds:\[([^\]]*)\])?/g)) {
    if (m[1] !== undefined && !/'main'/.test(m[1])) continue; n++;
    assert.ok(game.slice(m.index, m.index + 900).includes('M.gl'), 'docs/map-webgl.md, When you change how the land looks: ' + game.slice(m.index, m.index + 160));
  }
  assert.equal(n, 2, 'the seasons and the lens');
});

test('the rivers, their ice and the season’s signs are drawn in the land or on the 2D canvas, never on both', () => {
  for (const s of ['if(!M.gl)rvDraw(M);if(', 'draw:M=>{if(!M.gl)seaSigns(M);}', 'draw:M=>{if(!M.gl)seaRivers(M);}']) assert.equal(game.split(s).length, 2, s);
});

/* the number of a hex's sign, from the part itself */
function keys({ T, paint, oil = {}, iron = {}, snow = {}, grp = {}, fish = {}, owner = {}, fells = false }) {
  const N = T.length, all = (o, d) => Array.from({ length: N }, (_, i) => o[i] ?? d), c = vm.createContext({ MAP: { N, T }, CELL_RES: { oil: all(oil, 0) }, IRON_DEP: all(iron, 0), paintOf: i => paint[i], fsSpots: () => ({ at: all(fish, 0) }), mapOpt: (k, d) => d, lensOn: () => false, mpForestGlyphVisible: (n, i) => !n.policies.clearFelling || i % 2 === 0, Uint16Array });
  vm.runInContext(cut('function treeFelled(', '\n') + '\n' + part.slice(part.indexOf('function mglFells('), part.indexOf('function mglSign(')) + '\nthis.K=mglSignKeys;', c);
  return [...c.K({ owner: all(owner, -1), list: [{ n: { policies: { clearFelling: fells } } }] }, { snow: all(snow, 0), B: { grp: all(grp, -1) } })];
}
test('hexes have the same number only where their signs look the same', () => {
  const T = [0, 1, 0, 2, 2, 2, 3, 3, 3, 3, 4, 4, 2, 2, 2], paint = [0, 1, 0, 2, 5, 5, 3, 3, 5, 5, 4, 4, 5, 5, 2];
  const K = keys({ T, paint, fish: { 1: 1, 2: 2 }, oil: { 14: 1 }, iron: { 10: 1 }, snow: { 7: 2, 9: 2, 10: 2, 11: 3, 12: 2 }, grp: { 4: 0, 5: 1, 8: 0, 9: 0, 12: 0, 13: 54 } });
  assert.equal(K[0], 0, 'open sea'); assert.equal(K[3], 0, 'plain land'); assert.equal(K[4], K[8], 'two woods of a kind, one on a hill');
  assert.equal(new Set([K[1], K[2], K[4], K[5], K[6], K[7], K[9], K[10], K[11], K[13], K[14]]).size, 11, 'fish, whales, crowns, hills, snow, ore: all different'); assert.ok(!K.slice(1, 3).includes(K[7]) && Math.max(...K) < 65536);
  assert.notEqual(K[8], K[9], 'a wooded hill with and without snow'); assert.equal(K[9], K[12], 'and with it the same as any snowy wood');
  const plain = { T: [2, 2, 2], paint: [5, 5, 5], grp: { 0: 0, 1: 0, 2: 0 }, owner: { 0: 0, 1: 0 } }, F = keys({ ...plain, fells: true }), G = keys(plain); assert.equal(G[0], G[1]); assert.notEqual(F[0], F[1], 'a felled wood shows no trees'); assert.equal(F[0], F[2], 'one outside that nation does');
  assert.equal(keys({ ...plain, fells: true, snow: { 1: 2 } })[1], F[1], 'nor their snow');
});

/* the season's signs from part 0260, on hexes 100 apart: which hexes the snow of a hill's mark (curves), the snow of trees (half
   circles), the crowns (whole ones) and the caps of the peaks (lines) lie on */
function season({ T, paint, snow, owner = [], fells = false, flat = false, lens = false, kind = 'main' }) {
  const put = { hill: new Set(), trees: new Set(), crowns: new Set(), peaks: new Set() }, hex = x => Math.round(x / 100), n = T.length, by = (k, of) => Array.from({ length: k }, (_, e) => T.map((_, i) => i).filter(i => of[i] === e));
  const path = { moveTo() {}, lineTo: x => put.peaks.add(hex(x)), quadraticCurveTo: (a, b, x) => put.hill.add(hex(x)), arc: (x, y, r, from, to) => put[to - from > 4 ? 'crowns' : 'trees'].add(hex(x)) };
  const st = { nCap: 1, nSnow: 1, snow, B: { grp: paint.map(p => (p === 5 ? 0 : -1)) } }, c = vm.createContext({ HEX_W: 17, performance, seaState: () => st, rlfDark: () => false, seaCrown: () => [1, 2, 3, 1], seaMs: {}, axMapFlat: () => flat, mapOpt: (k, d) => d, lensOn: () => lens, mpForestGlyphVisible: (x, i) => !x.policies.clearFelling || i % 2 === 0, MAP: { cx: T.map((_, i) => i * 100), cy: T.map(() => 0) }, Path2D: function () { return path; } });
  vm.runInContext(cut('function treeFelled(', '\n') + '\n' + cut('function seaSigns(M){', '\n}\n') + '\n}\nthis.draw=seaSigns;', c);
  c.draw({ s: 2, col: {}, kind, T: { owner: T.map((_, i) => owner[i] ?? -1), list: [{ n: { policies: { clearFelling: fells } } }] }, g: { fill() {}, stroke() {} }, byT: by(5, T), byP: by(9, paint) });
  return Object.fromEntries(Object.entries(put).map(([k, v]) => [k, [...v].sort()]));
}
test('the snow of a hill lies on the hill marks, not on a hill that shows its trees or its steppe', () => {
  const r = season({ T: [3, 3, 3, 3, 2], paint: [3, 3, 5, 7, 5], snow: [2, 1, 2, 2, 2] });
  assert.deepEqual(r.hill, [0], 'only the hill that has its own mark, and enough snow'); assert.deepEqual(r.trees, [2, 4], 'and the woods have theirs, on a hill as below it');
});
test('a felled wood has neither snow nor crowns, where its trees are not drawn', () => {
  /* hexes 1 and 3 are felled: 0 and 1 in snow, 2 and 3 in leaf, 4 and 5 beyond the border */
  const w = { T: [2, 2, 2, 2, 2, 2], paint: [5, 5, 5, 5, 5, 5], snow: [2, 2, 0, 0, 2, 0], owner: [0, 0, 0, 0] }, all = { trees: [0, 1, 4], crowns: [2, 3, 5] }, of = o => { const { trees, crowns } = season({ ...w, ...o }); return { trees, crowns }; };
  assert.deepEqual(of({ fells: true }), { trees: [0, 4], crowns: [2, 5] }); assert.deepEqual(of({ fells: true, kind: 'visit' }), { trees: [0, 4], crowns: [2, 5] });
  assert.deepEqual(of({}), all, 'without the law'); assert.deepEqual(of({ fells: true, lens: true }), all, 'a lens draws all the trees'); assert.deepEqual(of({ fells: true, kind: 'found' }), all, 'so does the map for a new nation');
  assert.equal(game.split('treeFelled(').length, 5, 'one rule: what it is, the trees, the season, the number of a sign');
});
test('a flat map has no marks, so no snow or crowns on them, and no caps on its peaks', () => {
  const w = { T: [3, 2, 2, 4], paint: [3, 5, 5, 4], snow: [2, 2, 0, 2] };
  assert.deepEqual(season(w), { hill: [0], trees: [1], crowns: [2], peaks: [3] }); assert.deepEqual(season({ ...w, flat: true }), { hill: [], trees: [], crowns: [], peaks: [] });
  const caps = flat => { const log = [], c = vm.createContext({ axMapFlat: () => flat, MAP: { cx: [0, 100], cy: [0, 0] }, HEX_R: 10, SEA_ICE: { l: [] }, SEA_CAP: { l: [0, 'cap1', 'cap2', 'cap3'] }, seaPal: () => ['wash'], hexFill: () => {}, seaCap: () => {}, Path2D: function () {} }); vm.runInContext(cut('function seaPaint(', '\n}\n') + '\n}\nthis.paint=seaPaint;', c); c.paint({ set fillStyle(v) { log.push(v); }, fill() {} }, { key: [0, -1], nIce: 0, nCap: 1, snow: [0, 2] }, false, [[0]], [1], []); return log; };
  assert.deepEqual(caps(false), ['wash', 'cap2']); assert.deepEqual(caps(true), ['wash'], 'the season’s colours stay');
  assert.match(cut('function seaBitmap(', '\n}\n'), /const key=[^;]*axMapFlat\(\)\?'\|flat':''/, 'zoomed out: another ready-made picture'); assert.match(lazy, /if\(sea>0&&\(uFlat<\.5\|\|sea<=\$\{S_CAP\}\)\)/, 'and the program leaves them out too');
});

/* the drawing itself, on a small map, with a stand-in for WebGL that keeps the tables it is given */
const RIV = vm.runInNewContext([cut('function rvLoopPath(', '\n}\n') + '\n}', cut('function rvCurve(r){', '\n}\n') + '\n}', cut('function rvPieces(r,f){', '\n}\n') + '\n}', cut('function rvLook(s){', '\n'), cut('function rvTier(s){', '\n'), cut('function seaIcePieces(', '\n}\n') + '\n}', cut('const seaLakeIce=', '\n')].join('\n') + '\n({rvPieces,rvLook,rvTier,seaIcePieces,seaLakeIce})', { HEX_W: Math.sqrt(3) * 10, MAP: { COLS: 6 }, cellAt: (x, y) => (y < 45 ? 0 : 1), seaFrozen: (c, st) => c === 0 && !!st.nCold });
function small({ lostFirst } = {}) {
  const COLS = 6, ROWS = 6, N = 36, cx = [], cy = [], nbr = new Int32Array(N * 6), HEX_R = 10, HEX_W = Math.sqrt(3) * HEX_R;
  for (let i = 0; i < N; i++) { const r = Math.floor(i / COLS), c = i % COLS, o = r & 1; cx.push(HEX_W * (c + o / 2) + HEX_W / 2); cy.push(15 * r + 10);
    [[1, 0], [o, 1], [o - 1, 1], [-1, 0], [o - 1, -1], [o, -1]].forEach(([dx, dy], k) => { const y = r + dy; nbr[i * 6 + k] = y < 0 || y >= ROWS ? -1 : y * COLS + (c + dx + COLS) % COLS; }); }
  const T = new Uint8Array(N).fill(1); for (const i of [14, 15, 16, 20, 21, 22]) T[i] = 2; T[15] = 4;
  const owner = new Int32Array(N).fill(-1); owner[14] = 1; owner[20] = 1; owner[15] = 0; owner[21] = 0;
  const land = { owner, list: [{ col: '#112233' }, { col: 'rgba(40, 50, 60, .5)' }] }, tex = {}, u = {}, ev = {}, bufs = [], inst = [], sheet = { drawn: [], width: 0, height: 0, getContext: () => ({ setTransform() {} }) }; let unit = 0, isLost = false, drawn = 0;
  const gl = new Proxy({ getExtension: () => null, getParameter: () => 4096, isContextLost: () => isLost, getProgramParameter: (p, k) => (k === 'ACTIVE_UNIFORMS' ? 0 : true), activeTexture: k => { unit = k; }, TEXTURE0: 0, createShader: () => ({}), createProgram: () => ({}), createTexture: () => ({}), createBuffer: () => ({}),
    texImage2D: (...a) => { tex[unit] = a; }, drawArrays: () => { drawn++; }, bufferData: (t, d) => { bufs.push(d); }, drawArraysInstanced: (m, a, k, n) => { inst.push(n); }, drawBuffers: a => { inst.length = 0; inst.lakes = a[1] !== 'NONE'; } }, { get: (o, k) => (k in o ? o[k] : /^[A-Z_0-9]+$/.test(String(k)) ? k : () => {}) });
  const canvas = { width: 0, height: 0, setAttribute() {}, getContext: () => (lostFirst ? null : gl), addEventListener: (t, f) => { ev[t] = f; }, remove() { canvas.parentElement = null; } }, timers = [], drew = { n: 0 }, asked = { keys: 0 };
  const RR = { list: [{ cls: 3, pts: [[20, 20], [40, 30], [60, 60]], w: [2, 3, 4], tail: null }, { cls: 1, pts: [[30, 70], [50, 72]], w: [1, 1] }], lakes: [{ x: 80, y: 30, cells: [15], loop: [76, 26, 84, 26, 84, 34, 76, 34] }] };
  const st = { nCold: 0, step: 1, key: new Int16Array(N).fill(-1), snow: new Uint8Array(N), ice: new Uint8Array(N) }; st.key[14] = 6; st.snow[15] = 2; st.ice[13] = 1;
  const G = { MAP: { COLS, ROWS, N, W: 110, H: 100, T, nbr, cx, cy }, REG: { id: 'r' }, RECL: { sig: 's' }, HEX_W, HEX_R, MAP_PW: COLS * HEX_W, LAKE_A: 0.42, PAINT_COL: [null, 'sea2', 'land', 'hill', 'mount'], RLF_H: [0, 0, 0.36, 0.7, 0.98], RLF_RS: 0.35, RLF_FC: [0, 1, 2, 3, 4, 5].map(k => Math.cos((60 * k - 225) * Math.PI / 180)), RLF_VEC: 18,
    SF_WL: [2.6, 6.2, 10.8, 16.5], SF_WA: [0.5, 0.36, 0.24, 0.13], SF_DL: [55, 100, 160], SF_LW: [0.9, 1], SF_LWMAX: [1.1, 1.2], SF_SH: [2.6, 3.6, -1, 7.5], SF_RAMP: 8, SEA_ICE: { l: [null, '#010101', '#020202'], d: [] }, SEA_CAP: { l: [null, '#030303', '#040404', '#050505'], d: [] }, SEA_CAPK: [0, 0.4, 0.58, 0.74], SEA_CAPF: [1, 1, 1, 1, 1, 1],
    paintOf: i => T[i], sfField: () => null, sfPal: () => ({ bands: [], sh: [], shA: 0 }), rlfField: () => null, rlfDark: () => false, seaState: () => st, seaPal: () => Array.from({ length: 545 }, (_, k) => (k === 6 ? 'rgba(9,8,7,0.5)' : null)), mtpCells: t => t.list.map((_, o) => [...t.owner.keys()].filter(i => t.owner[i] === o)), mapTerrCol: (t, o) => t.list[o].col, lensEdge: (t, o) => t.list[o].col,
    lensOn: () => false, lensFill: () => null, lensColors() {}, axMapFlat: () => false, axMapB: () => 1, mfxDpr: () => 1, mapMoving: () => true, ...RIV, rvReady: () => RR, rvCols: () => ({ b: '#111111', w: '#222222', f: '#333333', hi: '#444444' }), SEA_RIVICE: { l: '#555555', d: '#666666' }, SEA_RIVICE_W: 0.8, mglFells: () => false, mglSignKeys: () => { asked.keys++; const K = new Uint16Array(N); K[13] = 4096; K[14] = K[16] = 20; K[15] = 16; return K; }, mglSign: (g, i) => { sheet.drawn.push(i); }, redraw: () => { drew.n++; } };
  const window = {}; vm.runInNewContext(lazy, { window, document: { createElement: () => (canvas.used ? sheet : (canvas.used = true, canvas)) }, setTimeout: f => timers.push(f), clearTimeout() {} });
  const m = window.EdictumLazy.mapgl(G), wrap = { prepend: c => { c.parentElement = wrap; } }, cv = { parentElement: wrap, clientWidth: 300, clientHeight: 200 }, col = { sea: '#000001', sea2: '#000002', land: '#000003', hill: '#000004', mount: '#000005', coast: '#000006' };
  return { m, tex, ev, bufs, inst, sheet, asked, canvas, drew, timers, land, st, G, lose: v => { isLost = v; }, drawn: () => drawn, run: () => { while (timers.length) timers.shift()(); }, draw: (s = 2, cy = 50, moving) => m.draw(cv, land, { cx: 50, cy }, s, col, 0.5, moving) };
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

test('the hex signs: one picture for each kind of hex, and its number beside the holder', () => {
  const P = small(); P.m.start(false); P.run(); P.draw(); const cell = P.tex[2].at(-1), at = i => cell[i * 4 + 3];
  assert.deepEqual([at(0), at(13), at(14), at(15), at(16)], [0, 1, 2, 3, 2]); assert.deepEqual(P.sheet.drawn, [13, 14, 15], 'each drawn once, from the first hex that has it'); assert.equal(P.tex[8].at(-1), P.sheet);
  const again = () => { const n = P.sheet.drawn.length; P.sheet.drawn.length = 0; return n; }; again();
  P.draw(); assert.equal(again(), 0, 'the same sheet for the same view'); P.draw(2, 90); assert.equal(again(), 0, 'and for another place');
  P.draw(2.2, 50, true); assert.equal(again(), 0, 'while the map moves, one of nearly this scale will do'); P.draw(2.2); assert.equal(again(), 3, 'drawn for the scale once it is still');
  P.draw(4.4, 50, true); assert.equal(again(), 3, 'twice as near is too far off'); P.draw(0.7); assert.equal(again(), 0, 'from far away no hex shows a sign');
  assert.equal(P.asked.keys, 1); P.st.step = 2; P.draw(); assert.equal(again(), 3, 'another season, other colours');
});

test('the rivers: every piece from the source to the mouth, from north to south, and the lakes’ picture only where a lake shows', () => {
  const P = small(); P.m.start(false); P.run(); P.draw(); const at = d => Array.from({ length: d.length / 8 }, (_, i) => [...d.slice(i * 8, i * 8 + 8)]), riv = at(P.bufs[1]), of = k => riv.filter(p => p[5] === k);
  assert.equal(P.bufs[2].length, 0, 'no ice'); assert.ok(of(3).length > 2 && of(1).length >= 1 && of(4).length >= 4 && of(5).length && of(6).length && of(8).length === of(4).length);
  const main = of(3).sort((a, b) => a[1] - b[1]); assert.deepEqual(main[0].slice(0, 2), [20, 20], 'the source'); assert.deepEqual(main.at(-1).slice(2, 4), [60, 60], 'the mouth'); for (let i = 1; i < main.length; i++) assert.deepEqual(main[i].slice(0, 2), main[i - 1].slice(2, 4), 'without a gap');
  assert.ok(main.every(p => p[4] * 4 === Math.round(p[4] * 4)), 'widths in quarters, as the 2D map has them'); assert.ok(of(8).every(p => p[6] === 80 && p[7] === 30), 'a lake’s water: triangles to its middle');
  assert.equal(P.inst.lakes, true); assert.ok(P.tex[6] && P.tex[7]); const drew = () => P.inst.reduce((a, b) => a + b, 0), round = (n, of) => n > 0 && n % of === 0; /* the globe may go round the screen more than once */
  assert.ok(round(drew(), riv.length), 'near: all of it');
  P.draw(0.4); assert.ok(round(drew(), riv.length - of(1).length) && !round(drew(), riv.length), 'far: no streams');
  P.draw(20, 95); assert.equal(P.inst.lakes, false, 'no lake in view');
  const Q = small(); Q.m.start(false); Q.run(); Q.draw(20, 95); assert.ok(Q.tex[6] && !Q.tex[7], 'and none is made for it'); Q.draw(20, 30, true); assert.ok(Q.tex[7]);
});

test('ice on the rivers and lakes that freeze, and only then', () => {
  const P = small(); P.st.nCold = 1; P.m.start(false); P.run(); P.draw(); const d = P.bufs[2], k = Array.from({ length: d.length / 8 }, (_, i) => [d[i * 8 + 5], d[i * 8 + 1]]);
  assert.ok(k.filter(p => p[0] === 7).length > 1); assert.ok(k.every(p => p[1] < 60), 'the cold half of the river only'); assert.equal(k.some(p => p[0] === 9), false, 'the lake’s hex is not cold');
  assert.equal(RIV.seaLakeIce({ cells: [0, 0, 1] }, { nCold: 1 }), true, 'half of its hexes will do'); assert.equal(RIV.seaLakeIce({ cells: [0, 1, 1] }, { nCold: 1 }), false);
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
