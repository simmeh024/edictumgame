// The admin Shop statistics page as a lazy page (docs/game-source.md › Lazy pages): its look (cards, bar of sections,
// money mix, Club health and cohorts, the grey shapes while it counts, the word of an empty section) since 18 December
// 2026, and the page itself (its sections, the funnel, the founders' gift, the packs given, the latest purchases) since
// 19 December, are game/lazy/shopstats.js, fetched the first time an admin opens the page, so no player downloads them
// with the game (2.8 + about 3 KB brotli out of game.js; the start-up total had reached its ceiling,
// scripts/load-budget.json). Here: the game no longer carries the page, starts the count and asks for the file, showing
// the loader's line meanwhile; and the file, given a stand-in of what the game lends it, draws each piece and the page.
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

test('the game no longer carries the page: it starts the count and asks for the lazy file where the page is drawn', () => {
  for (const s of ['const SHL_IC=', 'function shlSkeleton(', 'function shlCards(', 'function shlNav(', 'function shlMix(', 'function shlHealth(',
    'function shlCohorts(', 'function shlPick(', '<div class="shl-skel" aria-hidden="true">', 'Where the money comes from</h2>',
    'function shFxNote(', 'function shFunnel(', 'function shFgift(', 'function shGiven(', 'Founders’ thank-you gift', 'Packs given by admins', 'The 30 most recent payments.']) {
    assert.ok(!src.includes(s), 'not in the game: ' + s); assert.ok(lazy.includes(s), 'in game/lazy/shopstats.js: ' + s);
  }
  assert.ok(src.includes(`function adminShopView(){
  if(!ADSH.d&&!ADSH.busy&&!ADSH.err)setTimeout(shLoad,0);
  /* only admins open the page, so it is a lazy page (game/lazy/shopstats.js); the count starts meanwhile */
  const L=lzMod('shopstats');
  return L?L.view():admShell('admin-shop',\`<p class="eyebrow">Admin portal</p><h1 class="display">Shop statistics</h1>\${lzWait('shopstats','the Shop statistics')}\`);
}`), 'the game starts the count, then draws the page with the file, or its title and the loader’s line');
  assert.ok(!/\bshl[A-Z]\w*\(/.test(src), 'nothing in the game calls the look');
  /* what works before the file has come stays: the count, its state, Count again, and the money helpers the file borrows */
  for (const s of ['const ADSH={d:null,busy:false,err:\'\'};', 'async function shLoad(){', "closest('[data-act=\"sh-refresh\"]');if(el&&S.isOwner)shLoad();",
    'function shMoney(v,cur){', 'function shTwo(v,cur,fx,stack){', 'function shSumTwo(o,fx,none,stack){']) assert.ok(src.includes(s), s);
  assert.match(src, /LZ_API\.shopstats=\(\)=>\(\{S,ADSH,esc,rel,cap1,stN,stPc,stBar,stCols,stDay,NAV_SVG,AO_GO,admShell,fdAdminHTML,shMoney,shTo,shTwo,shSumTwo,shAsPaid,shOther\}\);/);
});

/* the file in a realm of its own, with a stand-in of what the game lends it */
function shopstats(ADSH = { d: null, busy: false, err: '' }) {
  const on = { win: [], doc: [] }, ticks = [];
  const window = { addEventListener: (t, f) => on.win.push(t), innerHeight: 900, scrollY: 0, matchMedia: () => ({ matches: true }) };
  const document = { addEventListener: (t, f) => on.doc.push(t), querySelector: () => null, getElementById: () => null };
  const ctx = vm.createContext({ window, document, queueMicrotask: f => ticks.push(f), performance: { now: () => 0 }, requestAnimationFrame: () => 1, setTimeout });
  vm.runInContext(lazy, ctx);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const M = window.EdictumLazy.shopstats({ S: { view: 'admin-shop' }, ADSH, esc, stN: n => String(n), NAV_SVG: (p, s) => `<svg width="${s}">${p}</svg>`, AO_GO: '→',
    shTwo: (v, cur) => `€${(v / 100).toFixed(2)}`, shSumTwo: () => '€9.99', admShell: (v, h) => `<main data-v="${v}">${h}</main>`, rel: () => 'just now' });
  return { M, on, ticks };
}

test('the file draws the page’s pieces from what the game lends it, and listens once for the bar of sections', () => {
  const { M, on, ticks } = shopstats();
  assert.deepEqual(Object.keys(M).sort(), ['cards', 'cohorts', 'empty', 'health', 'mix', 'nav', 'skeleton', 'view']);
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

test('the file draws the page: grey shapes while it is first counted, the reason when the count failed, a word of what is next', () => {
  const A = { d: null, busy: true, err: '' }, { M } = shopstats(A);
  let h = M.view();
  assert.match(h, /^<main data-v="admin-shop"><p class="eyebrow">Admin portal<\/p><h1 class="display">Shop statistics<\/h1>/);
  assert.match(h, /Counting the shop’s records…/); assert.match(h, /<div class="shl-skel" aria-hidden="true">/);
  assert.doesNotMatch(h, /data-act="sh-refresh"/, 'the page has no refresh of its own: the portal’s one line has it (admFresh)');
  Object.assign(A, { busy: false, err: 'GitHub is down' });
  h = M.view();
  assert.match(h, /<p class="err" role="alert">GitHub is down <button type="button" class="linkish" data-act="sh-refresh">Try again<\/button><\/p>/);
  assert.ok(!h.includes('shl-skel'), 'no shapes once the count has failed');
});
