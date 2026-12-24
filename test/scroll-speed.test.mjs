// "Sometimes the site feels slow with scrolling" (4 Dec 2026). Measured on a local build at a phone's speed: two zoom
// listeners on the whole document that may cancel the wheel made the browser wait for the game before every scroll by
// the wheel; the Nation page's map was drawn the moment it came near (0.2-0.7 s), the place kept for the way back
// measured every section after each pause (0.3 s on Achievements), the 10-second tick and pages drawn again from timers
// landed mid-scroll, 57 medals turned a gradient angle every frame, the Advent snow repainted the whole street, sections
// were laid out as they scrolled in (0.4 s), the gilt of arms shimmered on the Dispatch. Now: the zoom listeners sit on
// the studios' canvases, work that can wait waits for the reader's pause (scrollBusy / scrollQuiet), the sections'
// heights come from a ResizeObserver, the medals and the snow move on the graphics card, endless animations rest out of
// sight, near sections are laid out ahead in idle moments, and players' scrolls are counted (page_scroll). The game's
// own code runs here, cut from the file.
//   node --test test/scroll-speed.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return src.slice(a, b + to.length); };
const SCQ_SRC = cut(html, 'const SCROLL_QUIET=200;', "document.addEventListener('scroll',()=>{const t=performance.now();if(t-SCQ.hand<1200)SCQ.at=t;},{capture:true,passive:true});");
const SCT_SRC = cut(html, "const SCT={on:false,", 'c<300?\'small\':c<1500?\'medium\':\'large\');}catch(e){}\n}');
/* the render hold (outermost of render, at the end) and the tick hold (just inside the tick's one pass, passRun) */
const TICK_HOLD = cut(html, 'tick=(f=>function(){\n  if(scrollBusy())', '  return f.apply(this,arguments);\n})(tick);');
const HOLD_SRC = cut(html, 'function scqByHand(){', '  SCQ.held=false;return f.apply(this,arguments);\n})(render);') + '\n' + TICK_HOLD;
{ /* the tick hold: inside the one pass (passRun, the last tick wrapper), outside every other */
  const at = html.indexOf(TICK_HOLD) + TICK_HOLD.length, pass = html.indexOf('\ntick=(f=>function(){return passRun(f,this,arguments);})(tick);');
  assert.ok(at > 0 && pass > at && !/\ntick=\(f=>/.test(html.slice(at, pass)), 'the tick hold sits just inside the one pass'); }
assert.ok(!/\nrender=\(f=>/.test(html.slice(html.indexOf('function scqByHand(){'))
  .slice(html.slice(html.indexOf('function scqByHand(){')).indexOf('})(render);') + 11)), 'no render wrapper after the hold');

/* a page with a clock we turn by hand: listeners, timers and frames run when told */
function page(over = {}) {
  const L = {}, timers = [], frames = [];
  const target = name => ({ addEventListener: (t, f, o) => { (L[name + ':' + t] ||= []).push({ f, o }); } });
  const ctx = {
    now: 0, timers, frames, L, Math, Array, Object, JSON, Set, WeakMap, String,
    performance: { now: () => ctx.now },
    setTimeout: (f, ms) => { timers.push({ f, at: ctx.now + ms }); return timers.length; }, clearTimeout: () => {},
    requestAnimationFrame: f => { frames.push(f); return frames.length; },
    window: target('window'), document: { ...target('document'), documentElement: { clientWidth: 1000 }, hidden: false },
    S: { view: 'nation', nation: { claims: [] } }, SCT: { on: true },
    ...over
  };
  ctx.window.event = undefined;
  vm.createContext(ctx);
  ctx.fire = (name, type, e = {}) => { for (const { f } of L[name + ':' + type] || []) f(e); };
  ctx.run = ms => { const end = ctx.now + ms; for (;;) { timers.sort((a, b) => a.at - b.at); const t = timers[0]; if (!t || t.at > end) break; timers.shift(); ctx.now = t.at; t.f(); } ctx.now = end; };
  ctx.frame = (dt = 16) => { ctx.now += dt; const q = frames.splice(0); for (const f of q) f(ctx.now); };
  /* the pause: the timer sees it, and it is looked at again after the next frame */
  ctx.pause = (ms = 250) => { ctx.run(ms); ctx.frame(); ctx.run(1); };
  return ctx;
}

test('no listener on the whole document or window may cancel the wheel: the studios zoom on their own dialogs', () => {
  const blocking = [...html.matchAll(/(?:document|window)\.addEventListener\(\s*['"](?:wheel|mousewheel|touchstart|touchmove)['"][^;]*?passive:\s*false/g)];
  assert.deepEqual(blocking.map(m => m[0].slice(0, 80)), []);
  assert.match(html, /ZWHEEL\.push\(\['#cu-st',e=>\{if\(!CST\.on\|\|!\(e\.ctrlKey\|\|e\.metaKey\)\)return;const cv=e\.target\.closest&&e\.target\.closest\('#cst-cv'\);if\(!cv\)return;e\.preventDefault\(\);cstZoom/);
  assert.match(html, /ZWHEEL\.push\(\['#fg-st',e=>\{if\(!FS\.on\|\|!\(e\.ctrlKey\|\|e\.metaKey\)\)return;const cv=e\.target\.closest&&e\.target\.closest\('#fs-cv'\);if\(!cv\|\|FS\.see!=='pole'\)return;e\.preventDefault\(\);fsZoomTo/);
  /* the dialogs are made once and kept (hidden while closed); the canvas inside is drawn anew at each zoom step */
  assert.match(html, /let el=document\.getElementById\('cu-st'\);if\(!el\)\{el=document\.createElement\('div'\);el\.id='cu-st';/);
  assert.match(html, /function cstClose\(\)\{\n  CST\.on=false;const el=document\.getElementById\('cu-st'\);if\(el\)\{el\.hidden=true;el\.innerHTML='';\}/);
  assert.match(html, /function fsClose\(\)\{FS\.on=false;const el=document\.getElementById\('fg-st'\);if\(el\)\{el\.hidden=true;el\.innerHTML='';\}/);
  assert.match(html, /\.cst\[hidden\]\{display:none\}/, 'a closed studio takes no wheel');
  /* armed on the dialog, as the pointer comes over it, on focus and after each drawing; once */
  const ZW = cut(html, 'const ZWHEEL=[];', "render=(f=>function(){const r=f.apply(this,arguments);try{zwArm();}catch(e){}return r;})(render);");
  const added = [], el = { _zw: 0, addEventListener: (t, f, o) => added.push([t, o]) };
  const L = {};
  const ctx = { render: () => {}, document: { querySelector: () => el, addEventListener: (t, f, o) => { L[t] = [f, o]; } } };
  vm.createContext(ctx); vm.runInContext(ZW + ';ZWHEEL.push(["#cu-st",()=>{}]);', ctx);
  assert.equal(L.pointerover[1].passive, true, 'the pointer listener cancels nothing');
  L.pointerover[0]({ target: { closest: () => el } }); ctx.render(); ctx.zwArm();
  assert.deepEqual(JSON.parse(JSON.stringify(added)), [['wheel', { passive: false }]], 'one wheel listener, on the dialog, once');
});

test('scrollBusy: a wheel, a finger, a scroll key or the scroll bar starts a scroll; a fling keeps it going; a scroll from no hand or a zoom does not', () => {
  const c = page(); vm.runInContext(SCQ_SRC, c);
  const busy = () => vm.runInContext('scrollBusy()', c);
  assert.equal(busy(), false);
  c.fire('window', 'wheel', { ctrlKey: true }); assert.equal(busy(), false, 'Ctrl and the wheel zoom');
  c.fire('window', 'wheel', { defaultPrevented: true }); assert.equal(busy(), false, 'a map that took the wheel');
  c.fire('document', 'scroll'); assert.equal(busy(), false, 'a jump or a page put back: no hand');
  c.fire('window', 'wheel', {}); assert.equal(busy(), true, 'a turn of the wheel');
  c.run(150); assert.equal(busy(), true);
  c.run(60); assert.equal(busy(), false, 'still for 200 ms: the pause');
  c.run(500); c.fire('document', 'scroll'); assert.equal(busy(), true, 'the fling after the wheel, within 1.2 s, still scrolls');
  c.run(1500); c.fire('document', 'scroll'); c.run(1); assert.equal(busy(), false, 'long after: a scroll from no hand');
  c.fire('document', 'touchmove'); assert.equal(busy(), true, 'a finger'); c.run(300);
  c.fire('document', 'keydown', { key: 'PageDown', target: { closest: () => null } }); assert.equal(busy(), true, 'a scroll key'); c.run(300);
  c.fire('document', 'keydown', { key: 'ArrowDown', target: { closest: () => ({}) } }); assert.equal(busy(), false, 'an arrow in a field or a tab row moves that, not the page');
  c.fire('document', 'pointerdown', { target: c.document.documentElement, clientX: 1005 }); assert.equal(busy(), true, 'a press on the scroll bar');
  for (const k of ['window:wheel', 'document:touchmove', 'document:keydown', 'document:pointerdown', 'document:scroll']) assert.ok(c.L[k].every(x => x.o && x.o.passive === true), k + ' is passive');
});

test('scrollQuiet: work that can wait runs once the reader pauses, at once when still', () => {
  const c = page(); vm.runInContext(SCQ_SRC, c);
  const done = [];
  vm.runInContext('scrollQuiet(()=>done.push("still"))', Object.assign(c, { done }));
  assert.deepEqual(done, ['still']);
  c.fire('window', 'wheel', {});
  vm.runInContext('scrollQuiet(()=>done.push("a"));scrollQuiet(()=>done.push("b"))', c);
  c.run(100); c.fire('window', 'wheel', {}); c.run(150);
  assert.deepEqual(done, ['still'], 'the reader is still scrolling');
  c.run(60);
  assert.deepEqual(done, ['still'], 'the timer saw a pause: looked at again after the next frame');
  c.frame(); c.run(1);
  assert.deepEqual(done, ['still', 'a', 'b'], 'both, in order, at the pause');
  /* wheel turns made during a long task reach the page with the next frame, after the timer saw a pause: still held */
  c.fire('window', 'wheel', {}); vm.runInContext('scrollQuiet(()=>done.push("c"))', c);
  c.run(210); c.fire('window', 'wheel', {}); c.frame(); c.run(1);
  assert.deepEqual(done, ['still', 'a', 'b'], 'the frame brought a turn of the wheel: not a pause');
  c.pause();
  assert.deepEqual(done, ['still', 'a', 'b', 'c'], 'run at the real pause');
  /* a tab put away has no frames: held work runs from the timer */
  c.fire('window', 'wheel', {}); vm.runInContext('scrollQuiet(()=>done.push("d"))', c);
  c.document.hidden = true; c.run(210); c.document.hidden = false;
  assert.deepEqual(done.slice(-1), ['d'], 'hidden: no frame waited for');
});

test('while the reader scrolls, a page drawn again from a timer waits and is drawn once at the pause; a click draws at once; the tick waits', () => {
  const c = page(); vm.runInContext(SCQ_SRC, c);
  c.drawn = 0; c.ticks = 0;
  vm.runInContext('var render=function(){drawn++;};var tick=function(){ticks++;};' + HOLD_SRC, c);
  c.fire('window', 'wheel', {});
  vm.runInContext('render();render();render();tick();tick();', c);
  assert.equal(c.drawn, 0, 'held'); assert.equal(c.ticks, 0, 'held');
  c.window.event = { type: 'click' }; vm.runInContext('render()', c); c.window.event = undefined;
  assert.equal(c.drawn, 1, 'what the reader does draws at once');
  c.pause();
  assert.equal(c.drawn, 1, 'the click drew the page: the held draw is not drawn again');
  assert.equal(c.ticks, 1, 'the tick runs once at the pause');
  c.fire('window', 'wheel', {}); vm.runInContext('render()', c); c.pause();
  assert.equal(c.drawn, 2, 'a held draw is drawn at the pause');
  vm.runInContext('render()', c); assert.equal(c.drawn, 3, 'still: at once, as before');
});

test('the page\'s shape for the way back comes from the observer, not a layout asked for; kept as the tab is put away', () => {
  const CVM = cut(html, 'function cvHeight(s){', '.height;}');
  const MEASURE = cut(html, 'function cvMeasure(){', 'return out.length?out:null;}');
  assert.ok(!/getBoundingClientRect/.test(MEASURE), 'cvMeasure asks no layout itself');
  let asked = 0;
  const sec = (cls, h) => ({ classList: cls.split(' '), matches: () => cls.startsWith('section'), getBoundingClientRect: () => { asked++; return { height: 999 }; }, h });
  const a = sec('section section', 1234.567), b = sec('section section', 10), x = sec('div', 5);
  const ctx = { CVH: { h: new WeakMap([[a, 1234.567]]) }, Math, document: { querySelector: () => ({ children: [a, x, b] }) } };
  ctx.Array = Array; vm.createContext(ctx); vm.runInContext(CVM + MEASURE, ctx);
  const out = vm.runInContext('cvMeasure()', ctx);
  assert.equal(out[0][1], 1234.57, 'the observed height'); assert.equal(asked, 1, 'only the section the observer has not seen yet is measured');
  assert.match(html, /document\.addEventListener\('visibilitychange',\(\)=>\{if\(document\.hidden\)try\{uxCapture\(\);\}catch\(e\)\{\}\}\);/);
  assert.match(html, /UXP\.saveTimer=setTimeout\(\(\)=>scrollQuiet\(uxCaptureIdle\),120\)/, 'the place is kept at the pause');
  assert.match(html, /function uxCaptureIdle\(\)\{if\(!window\.requestIdleCallback\)\{uxCapture\(\);return;\}requestIdleCallback\(\(\)=>\{if\(!scrollBusy\(\)\)uxCapture\(\);\},\{timeout:1000\}\);\}/, 'in an idle moment after it');
});

test('a map coming near is drawn at the pause, and so is its plate', () => {
  assert.match(html, /if\(e\.isIntersecting\)scrollQuiet\(\(\)=>\{if\(c\._far\)mapNow\(c\);\}\);/);
  assert.match(html, /const go=\(\)=>\{cv\._mmw=0;if\(scrollBusy\(\)\)\{cv\._mmw=-1;scrollQuiet\(\(\)=>\{cv\._mmw=0;mapPrewarm\(cv\);\}\);return;\}/);
});

test('the medals turn on the graphics card: a disc turned, the same colours, the same speeds, still for reduced motion', () => {
  const rules = html.match(/\.ach-medal\.at-[ox][^{]*\{[^}]*\}/g).join('\n');
  assert.ok(!/--bd-a|idBdSpin/.test(rules), rules);
  assert.match(html, /@keyframes achTurn\{to\{transform:rotate\(360deg\)\}\}/);
  assert.match(html, /\.ach-medal\.at-o::before\{background:conic-gradient\(#050508,#2a2633,#6d4cc2,#0b0a10,#34303d,#b57bff,#050508\)\}/);
  assert.match(html, /\.ach-medal\.at-x::before\{background:conic-gradient\(#ff5f6d,#ffc371,#f9f871,#5ef3a5,#4fc3ff,#8e7dff,#ff6bd6,#ff5f6d\);animation-duration:6s\}/);
  assert.match(html, /:root\[data-motion="reduce"\] \.ach-medal\.at-o::before\{animation:none\}/);
  assert.match(html, /:root\[data-motion="reduce"\] \.ach-medal\.at-x::before,/);
  assert.match(html, /\.id-bdsw:not\(\.bdz-sw\)>\.id-bdsw-c\.id-rk\{animation:none\}/, 'the swatch\'s unseen glow');
  assert.match(html, /@keyframes hmPulse\{0%\{transform:scale\(1\);opacity:1\}70%\{transform:scale\(2\.75\);opacity:0\}/, 'the online dot');
});

test('the Advent snow: the same 46 flakes from the same seed, where the circles were, falling on the graphics card', () => {
  const H = cut(html, 'function hash(str){', 'return h>>>0;}'), R = cut(html, 'function rng(seed){', '/4294967296;};}');
  const SNOW = cut(html, 'function xmSnow(n,now){', "return s+'</div>';\n}");
  const ctx = { Math }; vm.createContext(ctx); vm.runInContext(H + R + SNOW, ctx);
  const out = vm.runInContext('xmSnow()', ctx);
  const flakes = [...out.matchAll(/<i style="animation-delay:-([\d.]+)s;left:([\d.-]+)%;top:([\d.-]+)%;width:([\d.]+)%;opacity:([\d.]+)"><\/i>/g)];
  assert.equal(flakes.length, 46);
  vm.runInContext('var rs=rng(hash("xm-snow"));', ctx);
  for (const f of flakes) {
    const d = ctx.rs() * 9, cx = ctx.rs() * 1000, cy = ctx.rs() * 380, r = ctx.rs() * 1.6 + .6, op = ctx.rs() * .5 + .4;
    assert.equal(f[1], d.toFixed(1)); assert.equal(+f[2], +((cx - r) / 10).toFixed(2)); assert.equal(+f[3], +((cy - r) / 4.4).toFixed(2));
    assert.equal(+f[4], +(r / 5).toFixed(2)); assert.equal(f[5], op.toFixed(2));
  }
  assert.ok(/aria-hidden="true"/.test(out) && !/xm-flake/.test(html), 'no flake left in the picture');
  assert.match(html, /@keyframes xm-fall\{from\{transform:translateY\(-3cqw\)\}to\{transform:translateY\(7cqw\);opacity:0\}\}/, '-30 to 70 of a street 1000 wide');
  assert.match(html, /<div class="xm-art">\$\{xmScene\(n,now\)\}\$\{xmSnow\(n,now\)\}<\/div>/);
  /* the window ready to open: a ring over its edge, fading out and back; the edge itself no longer animated in the picture */
  assert.ok(!/xm-pulse/.test(html), 'no stroke animated in the picture');
  assert.match(html, /\.xm-w\.s-open \.xm-g\{stroke-opacity:\.25\}/);
  assert.match(html, /@keyframes xm-ring\{0%,100%\{opacity:1\}50%\{opacity:0\}\}/);
  const ctx2 = { Math, XM_WINXY: { 3: [178, 132] }, xmWin: (n, d) => (d === 3 || d === 25 ? 'open' : 'locked') }; vm.createContext(ctx2); vm.runInContext(H + R + SNOW, ctx2);
  const rings = [...vm.runInContext('xmSnow({},0)', ctx2).matchAll(/<b class="xm-ring( r)?" style="left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%"><\/b>/g)].map(m => m.slice(1).map(v => v === undefined ? '' : v.trim()));
  assert.deepEqual(rings, [['', '17.65', '29.66', '3.30', '9.77'], ['r', '52.65', '18.98', '2.90', '6.59']]);
});

test('endless animations rest out of sight, and only those; an SVG\'s own clock too; the Dispatch prints its arms still', () => {
  assert.ok(!/aos-off/.test(html), 'nothing written on the element: no class for the page patch to see');
  const SRC = cut(html, 'const AOS={io:null,on:new Set(),t:0,mine:new WeakSet()};', "else if(AOS.mine.has(a)){AOS.mine.delete(a);a.play();}\n  }\n}");
  const anim = (target, iterations, playState = 'running', pseudo) => { const a = { effect: { target, pseudoElement: pseudo, getTiming: () => ({ iterations }) }, playState, calls: [] };
    a.pause = () => { a.calls.push('pause'); a.playState = 'paused'; }; a.play = () => { a.calls.push('play'); a.playState = 'running'; }; return a; };
  const el = { localName: 'div', _aosCss: 1, closest: () => null };
  const child = { localName: 'span' };
  const spin = anim(el, Infinity), glow = anim(el, Infinity, 'running', '::before'), fade = anim(el, 1), kid = anim(child, Infinity), held = anim(el, Infinity, 'paused');
  el.getAnimations = () => [spin, glow, fade, kid, held];
  const ctx = { WeakSet }; vm.createContext(ctx); vm.runInContext(SRC, ctx);
  ctx.aosSet(el, true);
  assert.deepEqual([spin.calls, glow.calls, fade.calls, kid.calls, held.calls], [['pause'], ['pause'], [], [], []], 'its own endless ones (::before too); a fade still ends; a child is watched for itself; one paused by the page stays the page\'s');
  ctx.aosSet(el, false);
  assert.deepEqual([spin.calls, glow.calls, held.calls], [['pause', 'play'], ['pause', 'play'], []], 'back in sight: only what it paused goes on');
  /* an SVG: the endless animations of its parts */
  const part = { localName: 'path' }, svg = { localName: 'svg', _aosCss: 1, closest: () => null, contains: x => x === part }, p = anim(part, Infinity);
  svg.getAnimations = () => [p]; ctx.aosSet(svg, true); assert.deepEqual(p.calls, ['pause']);
  /* SMIL: its clock, paused out of sight, and always in the Dispatch */
  const calls = [];
  const sm = dsp => ({ _aosSmil: 1, closest: () => dsp ? {} : null, pauseAnimations: () => calls.push('pause'), unpauseAnimations: () => calls.push('go'), getAnimations: () => [] });
  ctx.aosSet(sm(false), true); ctx.aosSet(sm(false), false); ctx.aosSet(sm(true), false);
  assert.deepEqual(calls, ['pause', 'go', 'pause']);
  assert.match(html, /if\(m\.ownerSVGElement&&\(m\.getAttribute\('repeatCount'\)==='indefinite'\|\|m\.getAttribute\('repeatDur'\)==='indefinite'\)\)add\(aosOuter\(m\),'_aosSmil'\);/, 'only SVGs whose clock runs for ever');
});

test('a section laid out ahead is no difference to the page patch: its mark taken off before the compare, put back on what was kept', () => {
  const RPM = cut(html, 'function rpMarks(app){', "return ()=>{for(const e of cv)if(e.isConnected)e.style.contentVisibility='visible';};\n}");
  const PATCH = cut(html, 'function renderPatch(app,html){', '  return true;\n}');
  assert.match(PATCH, /back=rpMarks\(app\);rpStrip\(app\);rpKids\(app,t\.content\);/, 'off before the compare');
  assert.ok(PATCH.indexOf('RPATCH.check(want,app.innerHTML)') < PATCH.indexOf('back();'), 'the self-check sees the page as drawn');
  /* a section laid out ahead (ours, _cva), one a jump opened for a moment (not ours), and one of ours replaced by the patch */
  const sec = (own) => { const st = { cv: 'visible' }; return { _cva: own, isConnected: true, st, style: { removeProperty: () => { st.cv = ''; }, set contentVisibility(v) { st.cv = v; } }, getAttribute: () => st.cv ? 'content-visibility: ' + st.cv : '', removeAttribute: () => { st.gone = true; } }; };
  const ahead = sec(1), jump = sec(0), gone = sec(1);
  const ctx = { Array }; vm.createContext(ctx); vm.runInContext(RPM, ctx);
  const back = ctx.rpMarks({ querySelectorAll: () => [ahead, jump, gone] });
  assert.equal(ahead.st.cv, '', 'ours off for the compare'); assert.equal(ahead.st.gone, true, 'no empty style left to differ'); assert.equal(jump.st.cv, 'visible', 'not ours: left as it is');
  gone.isConnected = false; back();
  assert.equal(ahead.st.cv, 'visible', 'the section laid out ahead stays so'); assert.equal(gone.st.cv, '', 'a replaced one is left to the next look-ahead');
});

test('sections near the window are laid out ahead, below it, nearest first, only at a pause and never while a page is put back', () => {
  const STEP = cut(html, 'function cvAheadStep(){', '  },{timeout:3000});\n}');
  assert.match(STEP, /if\(scrollBusy\(\)\)\{cvAheadSoon\(300\);return;\}/);
  assert.match(STEP, /cv-\(full\|still\)/);
  assert.match(STEP, /if\(r\.top>=vh&&r\.top<=3\*vh&&r\.top<bt\)\{bt=r\.top;best=el;\}return true;/);
  assert.match(STEP, /if\(!look\(sec\)\)for\(const g of sec\.querySelectorAll\(CVA_IN\)\)look\(g\);/, 'inside a section laid out: its groups; inside one skipped: nothing asked');
  assert.match(STEP, /best\.style\.contentVisibility='visible';best\._cva=1;/);
  assert.match(html, /const CVA=\{t:0\},CVA_IN='\.ach-group,\.pru-road,\.prc-crates';/);
});

test('page_scroll: a scroll\'s frames, late frames, longest gap and long frames, by page and size; short ones not sent', () => {
  const c = page({ SCROLL_QUIET: 200, SCQ: { at: 0 }, SCT: undefined });
  const sent = [];
  c.window.__edictum = { scrollTrace: (...a) => sent.push(a) };
  vm.runInContext(SCT_SRC, c);
  const scroll = (ms, slowAt = -1) => {
    c.SCQ.at = c.now; vm.runInContext('sctStart()', c);
    for (let t = 0; t < ms; t += 16) { c.SCQ.at = c.now; c.frame(t === slowAt ? 120 : 16); }
    for (let i = 0; i < 20 && c.frames.length; i++) c.frame(16);
  };
  scroll(300); assert.equal(sent.length, 0, 'a short scroll is not sent');
  scroll(800, 320);
  assert.equal(sent.length, 1);
  const [view, , ms, m, size] = sent[0];
  assert.equal(view, 'nation'); assert.equal(size, 'small'); assert.ok(ms >= 700 && ms < 1000, String(ms));
  assert.equal(m.slow, 1); assert.equal(Math.round(m.worst), 120); assert.ok(m.frames >= 45, String(m.frames));
  const ST = cut(shim, 'E.scrollTrace = function (page, start, ms, m, size) {', '\n  };');
  const traces = [];
  const sx = { PF: {}, PAGE_SIZES: { small: 1, medium: 1, large: 1 }, E: {}, perfTrace: (...a) => traces.push(a) };
  vm.createContext(sx); vm.runInContext(ST, sx);
  for (let i = 0; i < 25; i++) sx.E.scrollTrace('nation', 10, 900, { frames: 50, slow: 2, worst: 80, long: 1 }, 'huge');
  sx.E.scrollTrace('Not a page', 10, 900, {}, 'small');
  assert.equal(traces.length, 20, 'at most 20 a visit');
  assert.deepEqual(JSON.parse(JSON.stringify(traces[0])), ['page_scroll', 10, 900, { frames: 50, slow: 2, worst: 80, long: 1 }, { page: 'nation', size: 'small' }]);
});
