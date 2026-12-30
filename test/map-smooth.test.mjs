// What keeps the maps smooth (30 December 2026; docs/map-webgl.md, Kept smooth): answers kept from one move of the mouse to
// the next, a tooltip that is laid out only when it says something else, the Moon's ground worked out in small portions, and
// names that are ready pictures while the map moves. The real code runs here; test/map-saves.test.mjs has the clocks.
// Run with: node --test test/map-smooth.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), lazy = readFileSync(new URL('../game/lazy/moongl.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = game.indexOf(a); assert.ok(i >= 0, a); const j = game.indexOf(b, i); assert.ok(j > i, b); return game.slice(i, j); };

test('the answers of one tooltip serve the next, until a record changes or a second has gone by', () => {
  const c = vm.createContext({ S: { nation: {}, world: {} }, HIDN: { w: {} }, now: 1000, performance: { now: () => c.now } }); vm.runInContext(cut('const PASS={d:0,', 'const terrCache=new Map();') + '\nthis.K={passRun,passGet,passForget,passKept,PASS_KEEP};', c);
  let n = 0; const { passGet, passKept, passRun, passForget, PASS_KEEP } = c.K, ask = () => passGet('q', 'land', () => ++n), move = () => passKept(ask, null, []);
  assert.equal(move(), 1); assert.equal(move(), 1, 'kept'); assert.equal(ask(), 2, 'outside a pass nothing is'); assert.equal(move(), 1);
  c.S.world = {}; assert.equal(move(), 3, 'another record of the region'); c.S.nation = {}; assert.equal(move(), 4, 'the player’s own'); c.HIDN.w = {}; assert.equal(move(), 5, 'the hidden nations'); passForget(); assert.equal(move(), 6, 'told to forget');
  c.now += PASS_KEEP + 1; assert.equal(move(), 7, 'what follows from the clock is a second old at most'); assert.equal(passRun(() => { const a = ask(); passKept(ask, null, []); return a + ask(); }, null, []), 16, 'inside a pass it is part of that pass'); assert.equal(move(), 7);
  assert.throws(() => passKept(() => { throw new Error('x'); }, null, [])); assert.equal(ask(), 9, 'an error ends the pass');
});

test('the tooltip is written and measured when it says something else, and only moved otherwise', () => {
  const el = t => ({ t, kids: [], get firstChild() { return this.kids[0] || null; }, appendChild(k) { this.kids.push(k); }, set textContent(v) { this.kids = v === '' ? [] : [v]; } }); let made = 0, laid = 0;
  const c = vm.createContext({ document: { createElement: t => { made++; return el(t); }, createTextNode: t => t }, mapRect: () => ({ left: 100, top: 50, width: 400, height: 300 }) }); vm.runInContext(cut('function mapShowTip(', '\n}\n') + '\n}\nthis.f=mapShowTip;', c);
  const tip = Object.assign(el('div'), { hidden: true, style: {} }); Object.defineProperties(tip, { offsetWidth: { get: () => { laid++; return 120; } }, offsetHeight: { get: () => 40 } }); const at = (x, y, h = 'Bramble', s = 'Forest') => { c.f({}, { clientX: x, clientY: y }, tip, h, s); return tip.style.transform; };
  assert.equal(at(150, 100), 'translate(64px,64px)'); assert.equal(tip.hidden, false); assert.equal(at(152, 101), 'translate(66px,65px)'); assert.deepEqual([made, laid], [2, 1]);
  assert.equal(at(480, 340), 'translate(248px,238px)', 'on the other side of the mouse at the edges'); assert.equal(at(90, 40), 'translate(4px,4px)', 'and never outside');
  at(150, 100, 'Bramble', 'Hills'); assert.equal(laid, 2); tip.hidden = true; at(150, 100, 'Bramble', 'Hills'); assert.equal(tip.hidden, false, 'shown again without being written'); assert.equal(laid, 2);
});

test('the ground of the Moon: the middle of the view first, a few milliseconds a frame, less while the map moves', () => {
  const run = moving => {
    const O = { done: new Uint8Array(16), n: 0 }, B = { CX: 4, CY: 4 }, order = [], frames = [], drew = [], cv = { isConnected: true, dataset: { body: 'moon' }, clientWidth: 640, clientHeight: 480, _mvg: moving };
    const c = vm.createContext({ now: 0, performance: { now: () => c.now }, document: { hidden: false }, SPB: { moon: B }, HEX_W: 10, SP_CH: 32, spOv: () => O, spPal: () => ({}), spViewOf: () => ({ cx: 2.5 * 320, cy: 1.5 * 480 }), spScale: () => 1, spChunk: (b, i, j) => [i, j], spOvPaint: (b, o, [i, j]) => { c.now += 2; o.done[j * 4 + i] = 1; o.n++; order.push(i + ',' + j); }, spSched: () => drew.push(O.n), requestAnimationFrame: f => frames.push(f), setTimeout() {} });
    vm.runInContext(cut('const SP_IDLE={', '/* the ownership bitmap') + '\nthis.kick=spIdleKick;', c); c.kick(cv); c.kick(cv); assert.equal(frames.length, 1, 'one worker'); const per = []; while (frames.length) { const n = O.n; frames.shift()(); per.push(O.n - n); c.now += 16; } return { order, per, drew, all: O.n };
  };
  const still = run(0), moves = run(1); assert.equal(still.order[0], '2,1'); assert.equal(still.all, 16); assert.ok(Math.max(...still.per) <= 4, String(still.per)); assert.ok(Math.max(...moves.per) <= 2, String(moves.per)); assert.equal(moves.all, 16);
  assert.equal(still.drew.at(-1), 16, 'drawn once more when all of it is in'); assert.ok(still.drew.length <= 3, 'and not for every piece: ' + still.drew); assert.equal(new Set(still.order).size, 16, 'nothing twice');
});

test('no stars are worked out where the body covers the view, nor drawn over it', () => {
  const c = vm.createContext({ spH: (i, k) => (k === 1 ? i / 70 : k === 2 ? 0.5 : 0.1) }); vm.runInContext(cut('function spStars(', '\n') + '\nthis.f=spStars;', c); let r = []; const g = { fillRect: (...a) => r.push(a) };
  c.f(g, 700, 400, {}, [0, 0, 700, 400]); assert.equal(r.length, 0); c.f(g, 700, 400, {}, [200, 100, 500, 300]); assert.ok(r.length > 30 && r.every(([x, , w]) => x + w <= 200 || x >= 500), 'beside it'); r = []; c.f(g, 700, 400, {}); assert.equal(r.length, 70, 'all of them behind the canvas’s own ground');
});

test('names are ready pictures while the map moves: laid on their sheet in an idle moment, painted as ever until then and at rest', () => {
  const idle = [], fonts = [], sheets = [], window = { requestIdleCallback: f => idle.push(f) }, ctx = () => ({ save() {}, restore() {}, setTransform() {} });
  vm.runInNewContext(lazy, { window, document: { fonts: { addEventListener: (t, f) => fonts.push(f) }, createElement: () => { const c = { width: 0, height: 0, getContext: () => ctx() }; sheets.push(c); return c; } }, setTimeout() {}, clearTimeout() {}, performance: { now: () => 0 } });
  const m = window.EdictumLazy.moongl({ HEX_W: 17, HEX_R: 10, SP_CH: 32 }), put = [], g = { drawImage: (...a) => put.push(a) }; let painted = 0; const name = (k, moving, d = 1.25) => m.put(g, k, 100.3, 50, -30, -10, 60, 20, d, moving, () => { painted++; });
  assert.equal(name('a', true), false, 'the first time it is painted'); assert.equal(name('b', true), false); assert.equal(idle.length, 1, 'one errand for all'); idle.shift()(); assert.equal(painted, 2);
  assert.equal(name('a', true), true); assert.equal(put.length, 1); const [, , , w, h, x, y, W, H] = put[0]; assert.deepEqual([w, h, W, H], [75, 25, 60, 20], 'one dot of the sheet to one of the screen'); assert.ok(Math.abs(x * 1.25 - Math.round(x * 1.25)) < 1e-9 && Math.abs(y * 1.25 - Math.round(y * 1.25)) < 1e-9, 'on whole dots');
  assert.equal(name('a', false), false, 'at rest it is real text'); assert.equal(painted, 2); assert.equal(name('a', true, 2), false, 'another screen'); idle.shift()(); assert.equal(name('a', true, 2), true);
  fonts[0](); assert.equal(name('a', true, 2), false, 'a typeface came in'); m.hide(); assert.ok(sheets.every(s => s.width === 1), 'the sheets are given back');
});

test('a hover outlines a tile without drawing the Moon again, and the maps wait for no one', () => {
  const bind = cut('function spBind(cv){', '\nfunction spTip('), tip = cut('function spTip(', '\n}\n'); assert.match(bind, /cv\.dataset\.hover=String\(c\);spHover\(cv\);/); assert.ok(!/hovGo=\(\)=>\{[^\n]*spSched/.test(bind)); assert.ok(!tip.includes('spSched'));
  assert.ok(bind.includes('hovQ=requestAnimationFrame(hovGo)'), 'once a frame'); assert.match(cut('function mapBusy(', '\n}'), /canvas\.sp-cv/); assert.ok(!game.includes('gl.readPixels(0, 0, 1, 1') && !readFileSync(new URL('../game/lazy/mapgl.js', import.meta.url), 'utf8').includes('readPixels') && !lazy.includes('readPixels'), 'the chip is timed without waiting for it');
});

test('the bell and the news pins do not have the paper made again for every save, whoever reads it does', () => {
  const c = vm.createContext({ S: { nation: { updatedAt: 1 } }, REG: { id: 'r' }, sig: 1, dspXRev: 0, performance: { now: () => 0 }, Math }); let made = 0; c.build = () => ({ n: ++made });
  vm.runInContext('const dspMemo=new Map(),DSP_BACK=3;let dspLast;const dspNoOf=()=>9,dspKey=(no,now)=>no+"#"+sig+"#"+Math.floor(now/6e4),dspBuild=()=>build();' + cut('function dspEdition(no,now){', '/* the press office (the page') + '\nthis.K={dspEdition,dspLate};', c); const { dspEdition, dspLate } = c.K, at = 6e7;
  assert.equal(dspLate(9, at).n, 1); c.sig = 2; assert.equal(dspLate(9, at + 5e3).n, 1, 'another nation saved'); assert.equal(dspEdition(9, at + 5e3).n, 2, 'a reader has the paper as it is now'); assert.equal(dspLate(9, at + 6e3).n, 2, 'and the bell that one');
  c.S.nation = { updatedAt: 2 }; c.sig = 3; assert.equal(dspLate(9, at + 8e3).n, 3, 'the player’s own change is in at once'); c.sig = 4; assert.equal(dspLate(9, at + 7e4).n, 4, 'a minute at most'); c.sig = 5; c.REG = { id: 'q' }; assert.equal(dspLate(9, at + 7e4).n, 5, 'another region');
});

test('the outline of the tile under the mouse: painted once for a scale, moved from tile to tile, stretched during a zoom', () => {
  let made = 0, painted = 0; const el = () => ({ width: 0, height: 0, style: {}, hidden: false, setAttribute() {}, remove() {}, getContext: () => new Proxy({}, { get: (o, k) => (k === 'stroke' ? () => { painted++; } : () => {}), set: () => true }) });
  const c = vm.createContext({ SPB: { moon: { id: 'moon' } }, S: { spSel: null }, mcChartCv: () => false, spPal: () => ({ ink: '#111' }), HEX_R: 10, HEX_W: 17, HCX: [0, 1, 1, 0, -1, -1], HCY: [-1, -0.5, 0.5, 1, 0.5, -0.5], spX: (b, i) => i * 17, spY: () => 0, window: { devicePixelRatio: 1 }, document: { createElement: () => { made++; return el(); } } });
  vm.runInContext(cut('function spHover(cv){', '\n}\n') + '\n}\nthis.f=spHover;', c); const cv = { dataset: { hover: '3', body: 'moon' }, _sp: { s: 2, ox: 0, oy: 50 }, after: q => { q.previousElementSibling = cv; } }, at = () => { c.f(cv); return cv._hv; };
  const q = at(); assert.equal(q.hidden, false); assert.deepEqual([q.width, q.height, painted], [40, 46, 1]); assert.equal(q.style.transform, 'translate(82px,27px)'); cv.dataset.hover = '4'; at(); assert.equal(q.style.transform, 'translate(116px,27px)'); assert.deepEqual([made, painted], [1, 1]);
  cv._mvg = 1; cv._sp = { s: 3, ox: 0, oy: 50 }; at(); assert.equal(painted, 1); assert.match(q.style.transform, /scale\(1\.5\)$/); assert.equal(q.width, 40); cv._mvg = 0; at(); assert.deepEqual([painted, q.width], [2, 57]); assert.ok(!q.style.transform.includes('scale'), 'as sharp as ever at rest');
  c.S.spSel = { b: 'moon', c: 4 }; at(); assert.equal(q.hidden, true, 'the selected tile has its own'); cv.dataset.hover = '-1'; c.S.spSel = null; at(); assert.equal(q.hidden, true);
});

test('going to a tile draws the map, also where the page has nothing new to show', () => {
  let n = 0; const c = vm.createContext({ S: {}, spX: (b, c) => c, spY: () => 7, spRedraw: () => { n++; } }); vm.runInContext(cut('function spGoto(', '\n') + '\nthis.f=spGoto;', c);
  c.f({ id: 'moon' }, 5, 10); assert.deepEqual([c.S.spV.moon.z, c.S.spV.moon.cx, c.S.spV.moon.cy, n], [10, 5, 7, 1]);
});

test('a page put back at its place in a late frame leaves an open guide where it scrolled to', () => {
  const run = g => { const calls = [], c = vm.createContext({ S: { nation: {} }, UXP: { generation: 0 }, TUT: { g }, uxInit() {}, uxSections() {}, uxDetails() {}, uxAddUnlocks() {}, uxResourceNotice() {}, uxKey: () => 'space', uxEntry: () => 1, uxSnapshot: () => ({}), rewardRoute: () => null, location: { hash: '' }, setTimeout() {}, requestAnimationFrame: f => f(), cvFull() {}, cvStill() {}, cvHold() {}, uxCapture: () => calls.push('capture'), tutPlace: k => calls.push('guide ' + k), window: { scrollTo: o => calls.push('to ' + o.top) }, document: {} });
    vm.runInContext(cut('function uxAfter(plan,rewardJump,focus){', '\n}\n') + '\n}\nthis.f=uxAfter;', c); c.f({ y: 0 }); return calls; };
  assert.deepEqual(run(null), ['to 0', 'capture']); assert.deepEqual(run({ el: { isConnected: true } }), ['guide true', 'capture']); assert.deepEqual(run({ el: { isConnected: false } }), ['to 0', 'capture']);
});

test('the land is coarser only while the map goes faster than the eye: not at rest, not in a slow drag, not in a copy', () => {
  const src = readFileSync(new URL('../game/lazy/mapgl.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), i = src.indexOf('  const QUICK = '), j = src.indexOf('\n  }\n', i); assert.ok(i > 0 && j > i);
  const c = vm.createContext({ now: 0, performance: { now: () => c.now }, MAP_PW: 1000 }); vm.runInContext(src.slice(i, j + 4) + '\nthis.f=quick;', c); const go = (view, s = 1, moving = true, dt = 16) => { c.now += dt; return c.f(view, s, 1000, moving); };
  const v = { cx: 500, cy: 300 }; assert.equal(go(v, 1, false), false, 'at rest'); assert.equal(go(v), false);
  const drag = (px, n = 8) => { let on; for (let k = 0; k < n; k++) { v.cx += px; on = go(v); } return on; };
  assert.equal(drag(4), false, '250 pixels a second'); assert.equal(drag(12), true, '750'); assert.equal(drag(6), true, 'and back to it only well below that, or it would come and go'); assert.equal(drag(2), false);
  v.cx += 1000; assert.equal(go(v), false, 'once round the globe is no movement'); let s = 1, on; for (let k = 0; k < 6; k++) on = go(v, s *= 1.03); assert.equal(on, true, 'a zoom moves the sides of the map'); assert.equal(go(v, s, true, 400), false, 'a pause: afresh');
  drag(12); assert.equal(go(v, 1, false), false);
  assert.match(src, /const kSign = k; if \(!copy && quick\(view, s, w, moving\)\) k = 1;/); assert.match(src, /signs\(T, s, q, kSign, /, 'the sheet of signs is not drawn again for it');
});

test('one picture of the map looks a capital’s population up once a nation, and the discoveries once', () => {
  const cities = cut('function dcCities(', '\n}\n'); assert.equal(cities.split('dcPop(').length, 2, 'in popOf only'); assert.match(cities, /caps\.sort\([^\n]*popOf\(b\[0\]\)-popOf\(a\[0\]\)/);
  let n = 0; const c = vm.createContext({ SITES: [{ k: 'cove', lost: 1 }, { k: 'cove', lost: 1 }, { k: 'fall' }], SITE_KINDS: { cove: { lv: 2 } }, S: { nation: {} }, discoveries: () => { n++; return new Map([[1, {}]]); }, xuMapsLv: () => 1 }); vm.runInContext(cut('function xpSeen(', '\n\n') + '\nthis.f=xpSeen;', c);
  const R = new Map([[0, {}]]); assert.equal(c.f(0, null, R), true); assert.equal(c.f(1, null, R), false); assert.equal(n, 0); assert.equal(c.f(1), true, 'and on its own as ever'); assert.equal(n, 1); assert.match(cut('function drawSites(', '\n}\n'), /xpSeen\(si,null,R\)/);
});

test('the pictures of the map’s key are made when the key is seen, not when the map opens', () => {
  const on = [], made = []; let sheet = [];
  const c = vm.createContext({ document: { addEventListener: (k, f, cap) => on.push([k, f, cap]), querySelectorAll: q => (assert.equal(q, '.dc-leg[open] img[data-dci]'), sheet) }, dcIconURL: id => (made.push(id), 'data:' + id) });
  vm.runInContext(cut('let dcLegOn=false;', 'function dcLegend(){') + '\nthis.K={dcLegImg};', c); const img = c.K.dcLegImg, toggle = open => on[0][1]({ target: { open } });
  assert.deepEqual([on.length, on[0][0], on[0][2]], [1, 'toggle', true], 'a fold says so without bubbling: caught on the way down');
  assert.equal(img('t0'), '<img data-dci="t0" alt="" width="34" height="22">', 'its room is kept'); assert.equal(made.length, 0);
  const pic = (id, shut) => ({ dataset: { dci: id }, closest: q => (assert.equal(q, 'details:not([open])'), shut ? {} : null) });
  sheet = [pic('t0', true), pic('smoke', true)]; toggle(true); assert.equal(made.length, 0, 'open, in a fold that is closed');
  sheet = [pic('t0'), pic('smoke')]; toggle(false); assert.equal(made.length, 0); toggle(true); assert.deepEqual(sheet.map(x => x.src), ['data:t0', 'data:smoke']);
  assert.equal(img('t0'), '<img data-dci="t0" src="data:t0" alt="" width="34" height="22">', 'and drawn with the page from then on, as at a change of colours'); made.length = 0; toggle(true); assert.equal(made.length, 0, 'once');
  assert.equal(cut('function dcLegend(){', '\nMAP_LEGEND.push(dcLegend)').includes('dcIconURL('), false, 'every picture of the key goes this way'); assert.match(cut('function dcIconURL(id){', '\n}\n'), /getContext\('2d',\{willReadFrequently:true\}\)/);
});

test('the first World map since the page was loaded shows its land with the page, and the rest a frame later; once only', () => {
  const at = game.indexOf("if(!P&&kind==='main'&&!MAP_AFTER.main)"), l = game.slice(at, game.indexOf('\n', at));
  /* a visit: soon says whether the land by WebGL is still on its way */
  const visit = soon => { const c = { t: 0, soon, ask: [], timers: [], performance: { now: () => c.t }, mglSoon: () => c.soon, mapMoving: cv => !!cv.mv, schedule: cv => c.ask.push(cv), setTimeout: (f, ms) => c.timers.push([c.t + ms, f]), document: { querySelector: () => c.on } }; vm.createContext(c);
    vm.runInContext(cut('const MAP_AFTER={on:false', '/* A map more than a screen away') + `\nthis.f=function(P,kind,gl,draft,cv){${l}return 'whole';};this.A=MAP_AFTER;`, c); c.go = ms => { const to = c.t + ms; for (;;) { const n = c.timers.filter(x => x[0] <= to).sort((a, b) => a[0] - b[0])[0]; if (!n) break; c.timers.splice(c.timers.indexOf(n), 1); c.t = n[0]; n[1](); } c.t = to; return c.ask.splice(0).length; }; return c; };
  const cv = {}; let v = visit(false); assert.equal(v.f(null, 'mini', 1, false, cv), 'whole'); assert.equal(v.f({}, 'main', 1, false, cv), 'whole', 'a plate'); assert.equal(v.f(null, 'main', 1, false, cv), undefined); assert.equal(v.go(0), 1); assert.equal(v.f(null, 'main', 1, false, cv), 'whole'); assert.equal(v.go(5000), 0);
  /* where WebGL does not come, whole at once */
  v = visit(false); assert.equal(v.f(null, 'main', 0, false, cv), 'whole'); assert.equal(v.f(null, 'main', 1, false, cv), 'whole', 'it was the first'); assert.equal(v.go(5000), 0); assert.equal(visit(true).f(null, 'main', 0, false, { mv: 1 }), 'whole', 'a map in movement does not wait');
  /* on its way: the sea until it is in, then the land, then the rest */
  v = visit(true); v.on = cv; assert.equal(v.f(null, 'main', 0, false, cv), undefined); assert.equal(v.f(null, 'main', 0, false, cv), undefined, 'asked for again meanwhile'); assert.equal(v.go(600), 0); assert.equal(v.timers.length, 1, 'one look at a time'); v.soon = false; assert.equal(v.go(60), 1); assert.equal(v.f(null, 'main', 1, false, cv), undefined); assert.equal(v.go(0), 1); assert.equal(v.f(null, 'main', 1, false, cv), 'whole');
  /* or found not to come, or too slow: the canvas draws it, two seconds after the page at the latest */
  v = visit(true); v.on = cv; v.f(null, 'main', 0, false, cv); v.soon = false; assert.equal(v.go(60), 1); assert.equal(v.f(null, 'main', 0, false, cv), 'whole');
  v = visit(true); v.on = cv; v.f(null, 'main', 0, false, cv); assert.equal(v.go(1990), 0); assert.equal(v.go(60), 1); assert.equal(v.f(null, 'main', 0, false, cv), 'whole'); assert.equal(v.go(9000), 0, 'and no more looks');
  assert.ok(at > game.indexOf('if(gl===1)g.clearRect(0,0,w,h);else if(gl)mglCopy(g,w,h);else{g.fillStyle=sfDeep(col);g.fillRect(0,0,w,h);}'), 'after the land was drawn, or the sea');
});

test('a map that has just come in is given its height before it is drawn, and is not drawn again for it', () => {
  const log = [], css = {}, box = { offsetTop: 200, offsetParent: null }, st = { getPropertyValue: k => css[k] || '', setProperty: (k, v) => { css[k] = v; log.push(k + ' ' + v); } };
  const c = vm.createContext({ on: true, mprOn: () => c.on, document: { querySelector: q => (assert.equal(q, '.mpr.map-layout'), { querySelector: () => box }), getElementById: () => null, documentElement: { style: st } }, window: { innerHeight: 740 }, mapxNarrow: () => false, getComputedStyle: () => ({}), MPR: {}, redrawMaps: () => log.push('all again'), mprMiniDraw: () => log.push('small map'), mprFitBar() {}, drawMap: (cv, P) => { log.push('drawn at ' + css['--mpr-h']); if (!P) cv._sz = '1x1'; } });
  vm.runInContext(cut('function mprSize(first){', "window.addEventListener('resize',()=>{MPR.sized=0;"), c); const cv = { dataset: { map: 'main' } }, go = (...a) => { c.drawMap(...a); return log.splice(0); };
  assert.deepEqual(go(cv), ['--mpr-h 524px', 'drawn at 524px']); c.mprAfter(); assert.deepEqual(log.splice(0), ['small map'], 'the look afterwards finds it as it is');
  box.offsetTop = 260; assert.deepEqual(go(cv), ['drawn at 524px'], 'a map that stands is not measured at every drawing'); c.mprAfter(); assert.deepEqual(log.splice(0), ['--mpr-h 464px', 'all again', 'small map'], 'something came in above it');
  box.offsetTop = 200; assert.deepEqual(go({ dataset: { map: 'mini' } }), ['drawn at 464px']); assert.deepEqual(go({ dataset: { map: 'main' } }, {}), ['drawn at 464px'], 'nor for a plate'); c.on = false; assert.deepEqual(go({ dataset: { map: 'main' } }), ['drawn at 464px']); c.mprAfter(); assert.equal(log.length, 0);
});
