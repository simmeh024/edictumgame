// The admin Shop statistics page's look as a lazy page (18 December 2026; docs/game-source.md › Lazy pages): its cards,
// bar of sections, money mix, Club health and cohorts, the grey shapes while it counts and the word of an empty section
// are game/lazy/shopstats.js, fetched the first time an admin opens the page, so no player downloads them with the game
// (2.8 KB brotli out of game.js, which had brought the start-up total within 2.2 KB of its ceiling,
// scripts/load-budget.json). Here: the game no longer carries the look and asks for the file where the page is drawn,
// showing the loader's line meanwhile; and the file, given a stand-in of what the game lends it, draws each piece.
// The page in a real portal: test/shop-stats-look-e2e.mjs.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const src = gameSource();
const lazy = read('game/lazy/shopstats.js');

test('the game no longer carries the page’s look: it asks for the lazy file where the page is drawn', () => {
  for (const s of ['const SHL_IC=', 'function shlSkeleton(', 'function shlCards(', 'function shlNav(', 'function shlMix(', 'function shlHealth(',
    'function shlCohorts(', 'function shlPick(', '<div class="shl-skel" aria-hidden="true">', 'Where the money comes from</h2>']) {
    assert.ok(!src.includes(s), 'not in the game: ' + s); assert.ok(lazy.includes(s), 'in game/lazy/shopstats.js: ' + s);
  }
  const view = src.slice(src.indexOf('function adminShopView(){'), src.indexOf("document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act=\"sh-refresh\"]')"));
  assert.ok(view.length > 100);
  assert.match(view, /const L=lzMod\('shopstats'\);\n  let body='';\n  if\(!L\)body=lzWait\('shopstats','the Shop statistics'\);\n  else if\(d\)\{/);
  for (const s of ['${L.nav(have)}', '${L.cards(d,two)}', '${L.mix(d,two)}', '${L.health(d)}${L.cohorts(d)}', 'else if(!ADSH.err)body=L.skeleton();']) assert.ok(view.includes(s), s);
  assert.ok(!/\bshl(Nav|Cards|Mix|Health|Cohorts|Skeleton)\(/.test(src), 'nothing in the game calls the look but through the module');
  /* the count starts before the file has come, so the figures and the file arrive side by side */
  assert.ok(view.indexOf('setTimeout(shLoad,0)') < view.indexOf("lzMod('shopstats')"));
  /* the page's own sections drawn in the game (founders' gift, packs given, takings…) still say when they are empty */
  assert.match(src, /const shlEmpty=\(title,line,ic\)=>\{const m=lzMod\('shopstats'\);return m\?m\.empty\(title,line,ic\):'';\};/);
  assert.match(src, /LZ_API\.shopstats=\(\)=>\(\{S,esc,stN,NAV_SVG,AO_GO,shTwo,shSumTwo\}\);/);
});

/* the file in a realm of its own, with a stand-in of what the game lends it */
function shopstats() {
  const on = { win: [], doc: [] }, ticks = [];
  const window = { addEventListener: (t, f) => on.win.push(t), innerHeight: 900, scrollY: 0, matchMedia: () => ({ matches: true }) };
  const document = { addEventListener: (t, f) => on.doc.push(t), querySelector: () => null, getElementById: () => null };
  const ctx = vm.createContext({ window, document, queueMicrotask: f => ticks.push(f), performance: { now: () => 0 }, requestAnimationFrame: () => 1, setTimeout });
  vm.runInContext(lazy, ctx);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const M = window.EdictumLazy.shopstats({ S: { view: 'admin-shop' }, esc, stN: n => String(n), NAV_SVG: (p, s) => `<svg width="${s}">${p}</svg>`, AO_GO: '→',
    shTwo: (v, cur) => `€${(v / 100).toFixed(2)}`, shSumTwo: () => '€9.99' });
  return { M, on, ticks };
}

test('the file draws the page’s pieces from what the game lends it, and listens once for the bar of sections', () => {
  const { M, on, ticks } = shopstats();
  assert.deepEqual(Object.keys(M).sort(), ['cards', 'cohorts', 'empty', 'health', 'mix', 'nav', 'skeleton']);
  assert.deepEqual(on.win, ['scroll']); assert.deepEqual(on.doc, ['click']);
  assert.match(M.empty('No sales yet', 'The first payment shows here.'), /^<div class="shl-empty"><span class="shl-empty-ic"><svg width="18">[\s\S]*<b>No sales yet<\/b><span class="hint">The first payment shows here\.<\/span>/);
  assert.match(M.skeleton(), /^<div class="shl-skel" aria-hidden="true">/);
  const nav = M.nav(['takings', 'mix', 'latest']);
  assert.deepEqual([...nav.matchAll(/data-to="([a-z]+)">([^<]+)</g)].map(m => [m[1], m[2]]), [['takings', 'Takings'], ['mix', 'Money mix'], ['latest', 'Latest']]);
  assert.equal(ticks.length, 1, 'the section in view is marked once the bar is on the page');
  const two = v => `€${(v / 100).toFixed(2)}`;
  const d = { club: { monthlyList: 499, members: 2, canceling: 0 }, checkouts: { opened30: 4, paid30: 2 }, listKept: 1998, kept: 2, list30: 999, sold30: 1, buyers30: 1,
    refunded: 0, pendingRefunds: 0, refundedMoney: {}, fx: null, sold: 2, sold7: 1, sold1: 0, buyers: 2, timing: null, funnel: null,
    mix: [{ k: 'founder', list: 999, n: 1 }, { k: 'club', list: 999, n: 1 }, { k: 'packs', list: 0, n: 0 }, { k: 'gifts', list: 0, n: 0 }],
    clubHealth: { active: 2 }, cohorts: [{ m: '2026-11', n: 2, of: [2, 2], kept: [2, 1] }] };
  const cards = M.cards(d, two);
  assert.equal((cards.match(/<a href="#adsh-/g) || []).length, 8, 'eight cards');
  assert.match(cards, /data-to="latest"[\s\S]*?Buyers/, 'with no timing yet, Buyers goes to the latest purchases');
  assert.match(cards, /<b class="akc-v">50%<\/b><span class="akc-l">of 4 checkouts opened in 30 days were paid/);
  assert.match(M.mix(d, two), /<section class="adst-sec" id="adsh-mix">[\s\S]*Founder’s Package: €9\.99, 50% \(1 purchase\)/);
  assert.match(M.mix({ mix: [] }, two), /Nothing to split yet/);
  assert.match(M.health(d), /Active: 2 of 2 \(100%\)/);
  assert.match(M.cohorts(d), /<td class="shl-cell" style="--p:50"[^>]*>50%<\/td>/);
});
