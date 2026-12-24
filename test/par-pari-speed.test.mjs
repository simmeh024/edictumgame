// Par Pari drawn again without the work (24 December 2026): the rank-up rewards and the crates, five sixths of the page's
// markup, are an empty place in the page as drawn (prpKeep), filled after the drawing and left alone by the next one until
// they change, then patched; and a hand of cards drawn twice is the same page twice, so the game leaves it alone.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const part = read('game/parts/js/2026-12-20-par-pari.js'), page = read('game/lazy/parpari.js'), settings = read('game/parts/js/0480-settings.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j + b.length); };

function keeper() {
  const places = [], patched = []; let inits = 0;
  const el = () => ({ dataset: {}, className: '', innerHTML: '', firstElementChild: null, appendChild(c) { this.firstElementChild = c; c.remove = () => { this.firstElementChild = null; }; }, get content() { return this.innerHTML; } });
  const ctx = vm.createContext({ S: { view: 'parpari' }, gamesLocal: h => h, document: { querySelectorAll: () => places, createElement: () => el() }, rpKids: (b, c) => { if (ctx.bad) throw new Error('midway'); patched.push(c); b.innerHTML = c; }, initMaps: () => { inits++; } });
  vm.runInContext(cut(settings, 'const renderKey=', ";\n") + cut(part, 'const PRP_KEEP={};', '})(initMaps);') + ';globalThis.X={prpKeep,prpKeepFill,draw:()=>initMaps()};', ctx);
  const put = html => { const m = html.match(/^<div class="prp-keep" data-prpk="(\w+)" data-prpn="(\d+)"><\/div>$/); assert.ok(m, html); const e = el(); e.dataset = { prpk: m[1], prpn: m[2] }; places.push(e); return e; };
  return { ...ctx.X, ctx, places, patched, put, inits: () => inits };
}

test('a kept part: the page as drawn holds an empty place, the same one until the part changes', () => {
  const K = keeper(), a = K.prpKeep('road', '<section><svg id="czp12"></svg>one</section>');
  assert.equal(K.prpKeep('road', '<section><svg id="czp12"></svg>one</section>'), a);
  assert.equal(K.prpKeep('road', '<section><svg id="czp77"></svg>one</section>'), a, 'numbers that differ from drawing to drawing are no change');
  assert.notEqual(K.prpKeep('road', '<section><svg id="czp77"></svg>two</section>'), a);
  assert.notEqual(K.prpKeep('crates', 'x'), K.prpKeep('road', 'x'), 'each part its own place');
});

test('and it is filled right after the drawing, once', () => {
  const K = keeper(), e = K.put(K.prpKeep('road', '<b>one</b>'));
  K.draw(); assert.equal(K.inits(), 1, 'before the page’s maps, so before anything is measured or scrolled');
  assert.equal(e.firstElementChild.className, 'prp-kept'); assert.equal(e.firstElementChild.innerHTML, '<b>one</b>');
  const was = e.firstElementChild; K.draw(); assert.equal(e.firstElementChild, was, 'not filled again');
  K.prpKeep('road', '<b>two</b>'); K.draw(); assert.equal(e.firstElementChild, was, 'changed: patched where it stands'); assert.equal(was.innerHTML, '<b>two</b>'); assert.deepEqual(K.patched, ['<b>two</b>']); assert.equal(+e.dataset.prpn, 2);
  K.draw(); assert.equal(K.patched.length, 1, 'once');
  K.ctx.bad = true; K.prpKeep('road', '<b>three</b>'); K.draw(); assert.notEqual(e.firstElementChild, was, 'an error midway: filled afresh'); assert.equal(e.firstElementChild.innerHTML, '<b>three</b>');
  const away = K.put(K.prpKeep('crates', '<b>c</b>')); K.ctx.S.view = 'nation'; K.draw(); assert.equal(away.firstElementChild, null, 'only on the page');
});

test('the redraw leaves it out of the comparison, and render fills it before it measures the page', () => {
  assert.match(settings, /const rpOwn=x=>[^\n]*classList\.contains\('prp-kept'\)/);
  assert.match(settings, /\|\|x\.name==='data-prpn'\)continue;/, 'its number is no difference: the place stays');
  const r = cut(settings, '\nfunction render(){', '\n}\n'), at = s => { const i = r.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('app.innerHTML=html') < at('initMaps();') && at('initMaps();') < at('uxAfter(uxPlan') && at('uxAfter(uxPlan') < at('document.documentElement.scrollHeight'));
  assert.ok(page.includes("far('road', roadHtml(P, st)) + far('crates', cratesHtml(P, st))"));
});

test('a face keeps its number from one drawing of the page to the next, and twice on one page has two', () => {
  assert.equal((page.match(/\+\+artN/g) || []).length, 1, 'only where a face is numbered for the first time');
  const id = vm.runInNewContext(cut(page, 'let artN = 0,', '= ++artN)); };') + ';(w, c, again) => { if (again) artUse = {}; return artId(w, c); }');
  const c = (s, up) => ({ s, up }), draw = () => [id('w', c('econ', true), true), id('w', c('econ', false)), id('m', c('econ', true)), id('w', c('mil', true)), id('w', c('econ', true))], a = draw()[0];
  assert.deepEqual(draw(), draw()); assert.equal(new Set(draw()).size, 5);
  assert.match(page, /\n  function view\(\) \{\n    artUse = \{\};\n/, 'the count begins anew with the page');
  assert.match(a, /^prpA\d+$/);
});

test('the torches’ flames are drawings of their own over the stage, not parts of the big one', () => {
  const bg = cut(page, 'function stageBg(k) {', '\n  }\n');
  assert.match(bg, /fire \+= `<svg class="pru-fl"/); assert.doesNotMatch(bg, /<g class="pru-fl"/);
  const css = read('game/parts/css/2026-12-26-par-pari-rankups.css');
  assert.match(css, /\n\.pru-road \.prc-pic :is\(\.pru-fl,\.pru-pet\)\{animation-play-state:paused\}\n\.pru-road button:is\(:hover,:focus-visible\) \.prc-pic /, 'and in the rewards’ small pictures they rest until pointed at');
  assert.match(bg, /<div class="prs-bg prs-fire" aria-hidden="true">\$\{fire\}<\/div>/, 'in the stage’s own box, so they stand where they stood');
});
