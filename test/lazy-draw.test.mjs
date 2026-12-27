// Files the game fetches when a page needs them (game/parts/js/1250-lazy-pages.js): those that arrive together share one
// redraw of the page (27 Dec 2026: Customise > Banner asked for eight packs' art and was drawn whole for each of them).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { clock, turn } from './frozen-clock.mjs';
const src = gameSource();
const cut = (s, from, to) => { const a = s.indexOf(from), b = s.indexOf(to, a); assert(a >= 0 && b > a, from + ' is there'); return s.slice(a, b); };
/* the files fetched when needed (game/parts/js/1250-lazy-pages.js), with scripts that arrive when the test says so */
function loader(cost = 0) {
  const c = clock(), scripts = {}, draws = []; const win = { EdictumLazy: {} };
  const ctx = vm.createContext({ window: win, esc: String, setTimeout: c.setTimeout, clearTimeout: c.clearTimeout, render() { draws.push(c.now()); c.freeze(cost); },
    document: { addEventListener() {}, head: { appendChild(s) { scripts[s.src.replace(/^.*\/|\.js$/g, '')] = s; } }, createElement: () => ({ remove() {} }) } });
  vm.runInContext(cut(src, 'const LZ_URL=', '\nif(typeof window.EDICTUM_PROBE') + '\nObject.assign(this,{LZ,LZ_API,lzLoad,LZ_GAP});', ctx);
  return { c, draws, ctx, ask: (...l) => l.map(n => { ctx.LZ_API[n] = () => ({}); return ctx.lzLoad(n).catch(() => 'failed'); }), come: n => { win.EdictumLazy[n] = () => ({ n }); scripts[n].onload(); }, fail: n => scripts[n].onerror() };
}
test('ten files that arrive together draw the page once, not ten times', async () => {
  const L = loader(2700), l = [...'abcdefghij']; L.ask(...l); for (const n of l) { L.come(n); await turn(); } await L.c.run(5000);
  assert.equal(L.draws.length, 1); assert.equal(Object.keys(L.ctx.LZ.mods).length, 10);
});
test('one file draws the page at once, and so does one that could not be fetched', async () => {
  const L = loader(); L.ask('help'); L.come('help'); await turn(); assert.equal(L.draws.length, 1);
  L.ask('survey'); L.fail('survey'); await turn(); assert.equal(L.draws.length, 2); assert.equal(L.ctx.LZ.bad.survey, 'failed');
});
test('a slow file holds up nothing: what has come is shown within LZ_GAP, and the slow one when it comes', async () => {
  const L = loader(); L.ask('a', 'b', 'slow'); L.come('a'); await turn(); await L.c.run(100); L.come('b'); await turn(); assert.equal(L.draws.length, 0);
  await L.c.run(400); assert.deepEqual(L.draws, [L.ctx.LZ_GAP]); L.come('slow'); await turn(); assert.equal(L.draws.length, 2); await L.c.run(2000); assert.equal(L.draws.length, 2, 'and no drawing is left over');
});
test('no pack draws the page itself when its art arrives', () => {
  for (const f of ['pkCome', 'sgCome', 'rtCome', 'idcCome', 'mdCome', 'fwCome', 'sqCome', 'vtCome', 'pcCome']) assert.doesNotMatch(cut(src, `function ${f}(`, '\n}'), /\brender\(\)/, f);
});
