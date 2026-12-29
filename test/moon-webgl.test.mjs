// The Moon and Mars by WebGL (docs/map-webgl.md, The Moon and Mars; game/lazy/moongl.js and spGl in
// game/parts/js/2026-12-28-map-webgl.js): when it draws and when the canvas does, the tables it reads, and the ground that
// comes in piece by piece. Full screen's wiring too. test/moon-map.mjs drives both in the page.
// Run with: node --test test/moon-webgl.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), read = f => readFileSync(new URL('../game/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), part = read('parts/js/2026-12-28-map-webgl.js'), lazy = read('lazy/moongl.js');
const cut = (a, b) => { const i = game.indexOf(a); assert.ok(i >= 0, a); const j = game.indexOf(b, i); assert.ok(j > i, b); return game.slice(i, j); };

/* the part, with a stand-in for the page and the drawing */
function page({ gl, map = '' } = {}) {
  const asked = [], calls = [], timers = [], drew = [], mod = { ok: true, bad: '', in: null, ret: 1, start: any => calls.push('start ' + any), ready: () => mod.ok && !mod.bad, why: () => mod.bad, at: () => mod.in, picture: () => 'picture', draw: (cv, B, W, v, s, q) => { mod.q = q; if (mod.throws) throw new Error('boom'); if (mod.ret && !q.copy) mod.in = cv.parentElement; return mod.ret; }, again: () => calls.push('again'), hide: () => { calls.push('hide'); mod.in = null; }, time: () => mod.ms || 1, stop: w => { mod.bad = w; mod.in = null; } };
  const c = vm.createContext({ LZ: { mods: { moongl: mod, mapgl: { why: () => map, ready: () => !map, start() {} } }, bad: {}, ld: {} }, LZ_API: {}, MAPOPT_MEM: gl === undefined ? {} : { gl }, mapOpt: (k, d) => (k in c.MAPOPT_MEM ? c.MAPOPT_MEM[k] : d), setMapOpt() {}, lzMod: n => { asked.push(n); return c.LZ.mods[n] || null; }, spSched: cv => drew.push(cv), spRedraw: () => drew.push('all'), spFaint: P => (P.dk ? 0.55 : 0.5), SP_FAINT: 0.8, MAP_CONTROLS: [], esc: x => x, performance: { now: () => 0 }, clearTimeout: k => { timers[k - 1] = null; }, setTimeout: f => timers.push(f), window: {}, document: { addEventListener() {}, querySelector: () => c.left || null, querySelectorAll: () => [] } });
  vm.runInContext(part + '\nthis.X={spGl,spGlCopy,spGlTidy,SPGL,MGL_SLOW,mglSoft};', c); timers.length = 0;
  const map2 = () => ({ parentElement: { isConnected: true }, isConnected: true, width: 900, height: 500 });
  return { ...c.X, c, mod, asked, calls, timers, drew, map: map2, draw: (cv, teaser) => c.X.spGl(cv, {}, {}, {}, 1, 1, { dk: 0 }, teaser) };
}

test('the ground lies under the map, is copied onto a second one, or is left to the canvas', () => {
  const P = page(), a = P.map(), b = P.map(); assert.equal(P.draw(a), 1); assert.equal(P.mod.q.copy, false); assert.deepEqual([P.mod.q.ground, P.mod.q.held], [1, 1]);
  assert.equal(P.draw(b, true), 2, 'another map of the page has it'); assert.deepEqual([P.mod.q.ground, P.mod.q.held], [0.5, 0.8], 'a teaser is faint'); const put = []; P.spGlCopy({ drawImage: (...x) => put.push(x) }, 30, 20); assert.deepEqual(put, [['picture', 0, 0, 30, 20]]); assert.equal(P.calls.at(-1), 'again');
  a.parentElement.isConnected = false; assert.equal(P.draw(b), 1, 'which has left the page');
  P.mod.ret = 2; P.drew.length = 0; assert.equal(P.draw(b), 1); assert.deepEqual(P.drew, [b], 'ground still to come: it is drawn again');
  P.mod.ret = 0; assert.equal(P.draw(b), 0); assert.equal(P.mod.in, null, 'nothing is left under a map the canvas draws'); P.mod.ret = 1; P.draw(b); P.c.left = {}; P.spGlTidy(); assert.ok(P.mod.in); P.c.left = null; P.spGlTidy(); assert.equal(P.mod.in, null, 'nor on a page without such a map');
});

test('the canvas draws it when it is put off, not ready, not possible, too slow or failing', () => {
  const O = page({ gl: 0 }); assert.equal(O.draw(O.map()), 0); assert.deepEqual(O.asked.filter(n => n === 'moongl'), [], 'and nothing is fetched');
  for (const why of ['none', 'slow']) { const N = page({ map: why }); assert.equal(N.draw(N.map()), 0); assert.deepEqual(N.asked.filter(n => n === 'moongl'), [], 'the maps have found out already: ' + why); }
  const P = page(), a = P.map(); P.mod.ok = false; assert.equal(P.draw(a), 0); assert.deepEqual(P.calls, ['start false']); P.mod.ok = true; P.mod.throws = true; for (let k = 0; k < 3; k++) assert.equal(P.draw(a), 0); P.mod.throws = false; assert.equal(P.draw(a), 0, 'three errors: no more of it'); assert.equal(P.SPGL.last, 'boom');
  const S = page(), b = S.map(); S.mod.ms = S.MGL_SLOW + 1; S.draw(b); S.draw(b); assert.equal(S.timers.filter(Boolean).length, 1, 'timed once the map is at rest'); const tick = Q => { const f = Q.timers.filter(Boolean); Q.timers.length = 0; assert.equal(f.length, 1); f[0](); }; tick(S); assert.equal(S.mod.bad, '', 'the device can be busy: it is timed again'); tick(S); assert.equal(S.mod.bad, 'slow'); assert.ok(S.drew.includes('all')); assert.equal(S.draw(b), 0);
  const U = page(), d = U.map(); U.mod.ms = 900; U.draw(d); U.c.MAPOPT_MEM.gl = 0; tick(U); assert.equal(U.mod.bad, '', 'put off meanwhile: nothing is timed'); assert.equal(U.timers.filter(Boolean).length, 0);
});

test('a renderer that is no graphics chip is refused', () => {
  const { mglSoft } = page(), of = (r, un) => mglSoft({ RENDERER: 1, getParameter: k => (k === 1 ? r : un), getExtension: () => (un ? { UNMASKED_RENDERER_WEBGL: 2 } : null) });
  assert.equal(of('WebKit WebGL', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'), true); assert.equal(of('ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)'), true); assert.equal(of('llvmpipe'), true);
  assert.equal(of('WebKit WebGL', 'ANGLE (Intel, Intel(R) UHD Graphics Direct3D11)'), false); assert.equal(of('WebKit WebGL', 'Apple GPU'), false); assert.equal(of('WebKit WebGL'), false, 'one that does not say'); assert.equal(of('Adreno (TM) 640'), false);
});

/* the drawing itself, with a stand-in for WebGL that keeps the tables it is given; a body of 2 by 2 chunks */
function body({ first = 0, soft = false } = {}) {
  const CH = 32, COLS = 64, ROWS = 64, N = COLS * ROWS, HEX_R = 10, HEX_W = Math.sqrt(3) * HEX_R, B = { id: 'moon', seed: 7, COLS, ROWS, N, CX: 2, CY: 2, XM: COLS, YM: ROWS * 0.87, W: COLS * HEX_W, H: ROWS * 15, ch: new Map() }, own = new Int32Array(N).fill(-1), tex = {}, mips = [], subs = [], ev = {}, timers = [], insts = [];
  let unit = 0, isLost = false; const O = { key: 'day', done: new Uint8Array(4).fill(0), cv: { width: 2 * COLS + 1, height: ROWS }, img: { data: new Uint8Array(4) } }, ow = { tv: new Int32Array(4), cv: {}, img: { data: 1 }, W: null, dk: 0 }, made = [];
  const gl = new Proxy({ RENDERER: 'RENDERER', getExtension: () => null, getParameter: k => (k === 'MAX_TEXTURE_SIZE' ? 4096 : soft ? 'SwiftShader' : 'chip'), isContextLost: () => isLost, getProgramParameter: (p, k) => (k === 'ACTIVE_UNIFORMS' ? 0 : true), activeTexture: k => { unit = k; }, TEXTURE0: 0, TEXTURE1: 1, TEXTURE2: 2, TEXTURE3: 3, createShader: () => ({}), createProgram: () => ({}), createTexture: () => ({}), createBuffer: () => ({}), createVertexArray: () => ({}),
    texImage2D: (...a) => { tex[unit] = a; }, texSubImage2D: (...a) => { subs.push([unit, ...a.slice(2, 6)]); }, generateMipmap: () => { mips.push(unit); }, drawArraysInstanced: (m, a, k, n) => { insts.push(n); } }, { get: (o, k) => (k in o ? o[k] : /^[A-Z_0-9]+$/.test(String(k)) ? k : () => {}) });
  const canvas = { width: 0, height: 0, setAttribute() {}, getContext: () => gl, addEventListener: (t, f) => { ev[t] = f; }, remove() { canvas.parentElement = null; } }, drew = { n: 0 }, clock = { t: 0 };
  const spChunk = (b, ci, cj) => { const k = cj * b.CX + ci; if (!b.ch.has(k)) { made.push([ci, cj]); const id = new Int32Array(CH * CH), T = new Uint8Array(CH * CH); for (let o = 0; o < CH * CH; o++) { id[o] = (cj * CH + Math.floor(o / CH)) * COLS + ci * CH + o % CH; T[o] = ci + 2 * cj; } b.ch.set(k, { ci, cj, id, T }); } return b.ch.get(k); };
  const spNb = (b, c, d) => { const r = Math.floor(c / COLS), q = c % COLS, o = r & 1, [x, y] = [[1, 0], [o, 1], [o - 1, 1], [-1, 0], [o - 1, -1], [o, -1]][d], R = r + y, Q = q + x; return R < 0 || R >= ROWS || Q < 0 || Q >= COLS ? -1 : R * COLS + Q; };
  const G = { HEX_W, HEX_R, SP_CH: CH, spOv: () => O, spOw: (b, W) => { ow.W = W; return ow; }, spOvPaint: (b, o, K) => { o.done[K.cj * 2 + K.ci] = 1; clock.t += first; }, spChunk, spNb, spCratersIn: () => [{ X: 10, Y: 5, r: 6 }, { X: 20, Y: 40, r: 1 }, { X: 30, Y: 8, r: 2 }], spMoonBasins: () => [{ rl: [{ w: 2, pts: [[1, 1], [3, 2], [5, 1]] }] }], spMarsGeo: () => ({ vol: [], riv: [] }), spFX: X => X * HEX_W + HEX_W / 2, spFY: Y => Y * HEX_W + HEX_R, mglSoft: g => /swift/i.test(g.getParameter('RENDERER')), redraw: () => { drew.n++; } };
  const window = {}; vm.runInNewContext(lazy, { window, performance: { now: () => clock.t }, document: { createElement: () => canvas }, setTimeout: f => timers.push(f), clearTimeout() {} });
  const m = window.EdictumLazy.moongl(G), wrap = { prepend: c => { c.parentElement = wrap; } }, cv = { parentElement: wrap, clientWidth: 300, clientHeight: 200, width: 300, height: 200 }, W = { own, cols: [], dirty: [] }, hold = (i, cells, rgb) => { W.cols[i] = { i, held: cells, rgb }; for (const c of cells) own[c] = i; ow.tv[0]++; };
  return { m, B, O, W, hold, tex, mips, subs, made, insts, ev, canvas, drew, timers, N, COLS, spNb, lose: v => { isLost = v; }, run: () => { while (timers.length) timers.shift()(); }, draw: (z = 1, q = {}, x = 16, y = 16) => m.draw(cv, B, W, { cx: x * HEX_W, cy: y * 15 }, z, { dpr: 1, pal: { dk: 0, space: '#101418' }, ground: 1, held: 1, copy: false, ...q }) };
}

test('first seen from close by: the colours have their smaller versions all the same', () => {
  const P = body(); assert.equal(P.draw(), 0, 'not started'); P.m.start(false); assert.equal(P.draw(), 0, 'nor before the program is in'); P.run(); assert.equal(P.drew.n, 1); assert.equal(P.draw(2), 1);
  assert.ok(P.mips.includes(2), 'without them a texture counts as unfinished, and every colour is black: Mars was, in a browser that had never shown it whole'); assert.equal(P.mips.includes(3), false, 'the far view of the colonies is not needed yet');
  P.draw(0.05); assert.ok(P.mips.includes(3)); assert.equal(P.canvas.parentElement !== null, true);
});

test('the ground in view is made first, a few pieces a frame, and each is sent as it comes in', () => {
  const P = body({ first: 9 }); P.m.start(false); P.run(); assert.equal(P.draw(0.5, {}, 30, 30), 2, 'more to come'); assert.deepEqual(P.made, [[0, 0]], 'the piece in the middle of the view'); assert.equal(P.draw(0.5, {}, 30, 30), 2); P.draw(0.5, {}, 30, 30); P.draw(0.5, {}, 30, 30); assert.equal(P.draw(0.5, {}, 30, 30), 1, 'all of it'); assert.equal(P.made.length, 4);
  const kind = P.tex[0].at(-1); assert.deepEqual([kind[0], kind[40], kind[40 * P.COLS], kind[40 * P.COLS + 40]], [1, 2, 3, 4], 'the kinds, one up: 0 is ground not made yet');
  assert.ok(P.subs.filter(s => s[0] === 2).length >= 2, 'the colours of the pieces that came later'); const n = P.subs.length, t = Object.keys(P.tex).length; P.draw(0.5, {}, 30, 30); assert.equal(P.subs.length, n, 'and nothing is sent twice'); assert.equal(Object.keys(P.tex).length, t);
  const F = body({ first: 9 }); F.m.start(false); F.run(); assert.equal(F.draw(0.01), 1, 'from afar the ready picture will do'); assert.deepEqual(F.made, []);
});

test('who holds what: the colour, and a border drawn from both sides', () => {
  const P = body(); P.m.start(false); P.run(); const a = 10 * P.COLS + 10, b = P.spNb(P.B, a, 0), c = P.spNb(P.B, b, 0); P.hold(0, [a, b], [200, 40, 20]); P.hold(1, [c], [10, 20, 30]); P.draw(1);
  const at = i => [...P.tex[1].at(-1).slice(i * 4, i * 4 + 4)]; assert.deepEqual(at(a).slice(0, 3), [200, 40, 20]); assert.equal(at(a)[3] & 1, 1, 'held'); assert.equal(at(a)[3] & 2, 0, 'none towards its own tile'); assert.equal(at(b)[3] & 2, 2, 'one towards the neighbour'); assert.equal(at(c)[3] & 16, 16, 'and from there'); assert.equal(at(a)[3] >> 2, 31, 'all round the rest');
  const free = P.spNb(P.B, a, 3); assert.equal(at(free)[3], 2, 'free ground beside it has its half of the line, and no colour'); assert.equal(at(500)[3], 0);
  delete P.tex[1]; P.draw(1); assert.equal(P.tex[1], undefined, 'not written again'); P.hold(1, [c, P.spNb(P.B, c, 0)], [10, 20, 30]); P.draw(1); assert.ok(P.tex[1], 'until a colony grows');
});

test('the small craters are drawn for the rows in view, the large ones always', () => {
  const P = body(); P.m.start(false); P.run(); P.draw(1, {}, 30, 10); assert.deepEqual(P.insts, [1, 1]); P.insts.length = 0; P.draw(0.05, { dpr: 3 }); assert.deepEqual(P.insts, [1], 'from afar, on a sharp screen, only the large'); P.insts.length = 0; P.draw(0.01); assert.deepEqual(P.insts, [], 'and from farther none');
});

test('no chip, a context lost and given back, a copy, and stopped', () => {
  const S = body({ soft: true }); S.m.start(false); assert.equal(S.m.why(), 'none'); const T = body({ soft: true }); T.m.start(true); T.run(); assert.equal(T.m.ready(), true, 'for the tests');
  const P = body(); P.m.start(false); P.run(); P.draw(1, { copy: true }); assert.equal(P.canvas.parentElement, undefined, 'a copy is not put on the page'); P.draw(1); const wrap = P.canvas.parentElement; assert.ok(wrap); assert.equal(P.m.at(), wrap);
  P.lose(true); P.ev.webglcontextlost({ preventDefault() {} }); assert.equal(P.m.ready(), false); assert.equal(P.draw(1), 0); assert.equal(P.canvas.parentElement, null); P.lose(false); P.ev.webglcontextrestored(); P.run(); for (const k of Object.keys(P.tex)) delete P.tex[k]; assert.equal(P.draw(1), 1); assert.ok(P.tex[0] && P.tex[1] && P.tex[2], 'every table again');
  for (let k = 0; k < 3; k++) P.ev.webglcontextlost({ preventDefault() {} }); assert.equal(P.m.why(), 'lost'); const Q = body(); Q.m.start(false); Q.run(); Q.draw(1); Q.m.stop('slow'); assert.equal(Q.m.why(), 'slow'); assert.equal(Q.draw(1), 0);
});

test('the canvas and the program make the same marks', () => {
  /* the dice that place the dots and craterlets on a tile */
  const h = cut('function spH(x,y,s){', '\n'); for (const n of h.match(/0x[0-9a-f]{8}/g)) assert.ok(lazy.includes(n), 'spH: ' + n);
  const tx = cut('function spTexture(', '\n}\n'); for (const s of ["dx=(spH(c,k,11)-0.5)*13,dy=(spH(c,k,12)-0.5)*12", 'r=1.8+2.4*spH(c,3,15)', 'moon?0.16:0.09', 'P.dk?0.16:0.2', 'P.dk?0.12:0.13']) assert.ok(tx.includes(s), 'the canvas: ' + s);
  for (const s of ['(sph(id,k,11u)-.5)*13.,(sph(id,k,12u)-.5)*12.', '1.8+2.4*sph(id,3u,15u)', 'moon?.16:.09', 'uDark>.5?.16:.2', 'uDark>.5?.12:.13']) assert.ok(lazy.includes(s), 'the program: ' + s);
});

test('spDraw leaves the ground to it, and draws the stars beside the body only', () => {
  const d = cut('function spDraw(', '\nfunction spTerminator('); assert.ok(d.includes('const gl=spGl(cv,B,W,v,s,dpr,P,teaser);')); assert.ok(d.includes("g.clearRect(0,0,w,h);if(gl===2)spGlCopy(g,w,h);")); assert.ok(d.includes("g.clip('evenodd');spStars(g,w,h,P);")); assert.match(d, /if\(gl\)\{\}\r?\n {2}else if\(lod===0\)/);
  assert.match(cut('function mtpTidy(){', '\n'), /^function mtpTidy\(\)\{spGlTidy\(\);/); assert.match(part, /const q=LZ\.mods\.moongl;if\(q&&q\.at\(\)\)q\.again\(\);/, 'and a picture of the page has it');
});

test('full screen: the button on every map of a body but a teaser, and every way out', () => {
  const box = cut('function spBox(B,mode){', '\n}\n'); assert.ok(box.includes('data-act="map-fs" data-k="space"')); assert.match(box, /full=mode!=='teaser'&&mapFsOn\('space',id\)/); assert.ok(box.includes("mode==='teaser'?''"));
  const c = vm.createContext({ S: { nation: null, spV: { moon: { z: 1, cx: 1, cy: 2 } } }, SPB: { moon: { W: 11085, H: 6005, COLS: 640 }, mars: { W: 1000, H: 500 } }, SP_MAXZ: 48, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), spMyCol: () => c.col || null, spX: () => 700, spY: () => 800, innerWidth: 390, innerHeight: 844, document: {}, window: {}, mapFsOn: () => c.open, mapFsExit() {}, render: () => 'drawn' });
  const code = cut('let SP_FS=null;', "\ngo=(f=>"); vm.runInContext(code.replace('document.querySelector', '(()=>({}))').replace("document.documentElement.classList.toggle('map-full-open',!!S.mapFs);", '') + '\nthis.fill=spFsFill;this.draw=()=>render();', c);
  c.open = true; c.col = { c: 5 }; c.fill('moon'); const v = c.S.spV.moon; assert.ok(Math.abs(v.z - (844 / 6005) / (390 / 11085)) < 1e-9, 'a tall screen is filled from top to bottom'); assert.deepEqual([v.cx, v.cy], [700, 800], 'on the player’s colony'); c.draw(); assert.ok(v.z > 3); c.open = false; c.draw(); assert.deepEqual([v.z, v.cx, v.cy], [1, 1, 2], 'and whole again after it');
  c.open = true; c.fill('moon'); v.z = 20; c.open = false; c.draw(); assert.equal(v.z, 20, 'unless they zoomed'); c.open = true; c.fill('moon'); assert.equal(v.z, 20, 'a view already close is kept'); c.fill('mars'); assert.ok(c.S.spV.mars.z > 1, 'a body never seen before');
});
