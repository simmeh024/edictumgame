// An open search follows the region: a nation the page learns of while the search is open is listed without typing again, and
// what the player had chosen stays chosen (navQjAgain, called by the region's feed; 27 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
const src = gameSource();
const part = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert(a > 0 && b > a, `${from} is in the game`); return src.slice(a, b); };
function page(typed) {
  const known = [{ v: 'nation:a', l: 'Otherland', g: 'Nation' }], ul = { innerHTML: '', children: [] }, st = { textContent: '' }, inp = { value: typed, setAttribute() {}, removeAttribute() {} };
  const on = () => { const m = /class="qj-o on[^"]*" id="[^"]*" data-v="([^"]*)"/.exec(ul.innerHTML); return m ? { dataset: { v: m[1] } } : null; };
  const box = { querySelector: q => ({ '#qj-in': inp, '#qj-list': ul, '#qj-st': st, '.qj-o.on': on() })[q] };
  const ctx = vm.createContext({ NAVU: { qj: box, qa: 0 }, navCur: () => 'stats', esc: s => String(s), navQjItems: q => known.filter(x => q && x.l.toLowerCase().startsWith(q.toLowerCase())).sort((a, b) => a.l < b.l ? -1 : 1) });
  vm.runInContext(part('function navQjList(){', 'function navQjOpen(){'), ctx);
  return { ctx, known, ul, st, listed: () => [...ul.innerHTML.matchAll(/data-v="([^"]*)"/g)].map(m => m[1]), chosen: () => on()?.dataset.v || null };
}
test('a nation that arrives while the search is open is listed without typing again', () => {
  const p = page('OtherHarbor'); p.ctx.navQjList();
  assert.deepEqual(p.listed(), []); assert.equal(p.st.textContent, 'No results');
  p.known.push({ v: 'nation:b', l: 'OtherHarbor', g: 'Nation' }); p.ctx.navQjAgain();
  assert.deepEqual(p.listed(), ['nation:b']); assert.equal(p.chosen(), 'nation:b'); assert.equal(p.st.textContent, '1 result');
});
test('what the player had chosen stays chosen when another nation is listed above it', () => {
  const p = page('Other'); p.ctx.navQjList(); assert.equal(p.chosen(), 'nation:a');
  p.known.push({ v: 'nation:b', l: 'OtherHarbor', g: 'Nation' }); p.ctx.navQjAgain();
  assert.deepEqual(p.listed(), ['nation:b', 'nation:a']); assert.equal(p.chosen(), 'nation:a', 'Enter still opens what was marked');
});
test('where the chosen nation is gone, the first result is chosen; a closed search is left alone', () => {
  const p = page('Other'); p.known.push({ v: 'nation:b', l: 'OtherHarbor', g: 'Nation' }); p.ctx.navQjList(); p.ctx.NAVU.qa = 1; p.ctx.navQjList(); assert.equal(p.chosen(), 'nation:a');
  p.known.shift(); p.ctx.navQjAgain(); assert.equal(p.chosen(), 'nation:b');
  p.ctx.NAVU.qj = null; p.ctx.navQjAgain();
});
test('the region’s feed asks for it when a nation came or went, and only then', () => {
  const f = part('const sharedNow=()=>{', 'const sharedTimed=');
  assert.match(f, /const w0=S\.world/); assert.match(f, /if\(NAVU\.qj&&Object\.keys\(w0\|\|\{\}\)\.length!==Object\.keys\(S\.world\)\.length\)setTimeout\(navQjAgain,0\);/);
});
