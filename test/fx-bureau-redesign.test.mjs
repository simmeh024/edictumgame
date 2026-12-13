// The Foreign Exchange Bureau redrawn (13 December 2026): three tabs, a strip under the title, the prestige ladder,
// the factor bars, the policy signals as green and red chips, one table and a side panel
// (game/parts/js/2026-12-13-fx-bureau-redesign.js and the currency part's cuConnections and cuDirectory).
// The small helpers are evaluated on their own with stand-ins; the page's shape is read from the source.
// Run with: node --test test/fx-bureau-redesign.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';

const GAME = gameSource();
const PART = readFileSync(new URL('../game/parts/js/2026-12-13-fx-bureau-redesign.js', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../game/parts/css/2026-12-13-fx-bureau-redesign.css', import.meta.url), 'utf8');
const DAY = 864e5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt1 = v => (Math.round(v * 10) / 10).toFixed(1);

function gameFn(name) {
  const a = GAME.indexOf('function ' + name + '(');
  assert.ok(a >= 0, 'the game has function ' + name);
  let i = GAME.indexOf('{', a), depth = 0;
  for (; i < GAME.length; i++) { const c = GAME[i]; if (c === '{') depth++; else if (c === '}' && --depth === 0) break; }
  return GAME.slice(a, i + 1);
}
function load(names, extra = {}) {
  const ctx = vm.createContext({ clamp, esc, fmt1, DAY, ...extra });
  vm.runInContext(names.map(gameFn).join('\n') + '\nthis.F={' + names.join(',') + '};', ctx);
  return ctx.F;
}
const kind = html => (/class="cu-sg ([a-z]*)"/.exec(html) || [])[1];

test('a policy signal is green when it helps the currency and red when it hurts it', () => {
  const { cuSigChip } = load(['cuSigChip']);
  assert.equal(kind(cuSigChip('Monetary credibility +12.0 points')), 'up');
  assert.equal(kind(cuSigChip('monetary credibility −3.0 points')), 'down');
  assert.equal(kind(cuSigChip('inflation −0.4 percentage points')), 'up');
  assert.equal(kind(cuSigChip('inflation +0.6 percentage points')), 'down');
  assert.equal(kind(cuSigChip('debt/GDP +2.1 percentage points')), 'down');
  assert.equal(kind(cuSigChip('Debt/GDP −15.0 percentage points')), 'up');
  assert.equal(kind(cuSigChip('income per person −0.8%')), 'down');
  assert.equal(kind(cuSigChip('unemployment −0.3 percentage points')), 'up');
  assert.equal(kind(cuSigChip('credit rating A → AA')), 'up');
  assert.equal(kind(cuSigChip('credit rating AA → BBB')), 'down');
  assert.equal(kind(cuSigChip('Price Caps enacted')), '', 'a law enacted is neither: its effect follows in the same signal');
  // the vault's journal line: one sentence, read by its monetary credibility
  assert.equal(kind(cuSigChip('25 gold bars put into the Central Bank’s vault, which now holds 25. Monetary credibility +2 points from the next publication')), 'up');
  assert.match(cuSigChip('<b>'), /&lt;b&gt;/, 'the text is escaped');
});

test('the strip counts down to the next rates, and says so when today’s are late', () => {
  const T = Date.UTC(2026, 11, 13, 5, 21, 30);
  const today = { CU: { pub: { day: '2026-12-13' } } }, late = { CU: { pub: { day: '2026-12-12' } } };
  const A = load(['fxbDur', 'fxbNext'], today), B = load(['fxbDur', 'fxbNext'], late);
  assert.equal(A.fxbNext(T), 'Next rates after midnight UTC, in 18 h 39 min');
  assert.equal(A.fxbNext(Date.UTC(2026, 11, 13, 23, 0)), 'Next rates after midnight UTC, in 1 h');
  assert.equal(A.fxbNext(Date.UTC(2026, 11, 13, 23, 59, 50)), 'Next rates after midnight UTC, in 1 min');
  assert.equal(B.fxbNext(T), 'Today’s rates are on their way');
  assert.equal(A.fxbDur(90 * 60000), '1 h 30 min');
});

test('the ladder shows the five classifications and the way to the next', () => {
  const CU_TIERS = ['Fragile', 'Vulnerable', 'Established', 'Trusted', 'Highly Trusted'], cuTier = p => clamp(Math.floor(clamp(+p || 0, 0, 100) / 20), 0, 4);
  const { fxbLadder } = load(['fxbLadder'], { CU_TIERS, cuTier });
  const a = fxbLadder({ p: 40.1, pt: 39 });
  assert.equal((a.match(/<li/g) || []).length, 5);
  assert.match(a, /<li class="on" aria-current="true">Established<\/li>/);
  assert.match(a, /<b>19\.9 points<\/b> to Trusted · drifting towards 39/);
  assert.match(fxbLadder({ p: 59, pt: 70 }), /<b>1 point<\/b> to Trusted · rising towards 70/);
  assert.match(fxbLadder({ p: 92, pt: 92 }), /The highest classification<\/p>/);
  assert.match(fxbLadder({ p: 92, pt: 92 }), /aria-current="true">Highly Trusted/);
  assert.doesNotMatch(fxbLadder({ p: 30, pt: 30.2 }), /fxb-lt/, 'no target mark when the target is where it stands');
});

test('the page is three tabs, and only the open one is built', () => {
  assert.match(GAME, /return head\+fxbPage\(n,mc,me0,rows,rated,now\);/, 'the Bureau draws the redrawn page once finance is open');
  assert.match(GAME, /if\(!fin\)return head\+pgBasicCurrency\(n,mc,me0\)\+cuConverter\(rows\);/, 'the early page keeps its rate and converter');
  assert.match(PART, /const FXB_TABS=\[\['yours','Your currency'\],\['markets','Markets'\],\['records','Records'\]\];/);
  assert.match(PART, /if\(T==='markets'\)body=fxbPair\(rows\)\+cuDirectory\(rows,mc,me0\);/);
  assert.match(PART, /else if\(T==='records'\)body=cuMiles\(\)\+cuHow\(\);/);
  assert.match(PART, /else body=fxbHero\(n,mc,me0\)\+cuConnections\(n,me0,now\)\+fxbLevers\(n,me0,now\);/);
  assert.ok(!/function cuRanking\(|function cuYours\(/.test(GAME), 'the ranking and the old first card are gone: one table, one first card');
  assert.ok(!/cuConnections=\(f=>/.test(GAME), 'the vault and travel are no longer bolted onto The X at work: they open from their cards');
});

test('the side panel sits outside every card, since a card is a container for what is fixed inside it', () => {
  assert.match(PART, /\+body\+fxbPanel\(rows,mc,me0\);/);
  assert.match(CSS, /\.fxb-card\{[^}]*container-type:inline-size/);
  assert.match(CSS, /\.fxb-pn\{position:fixed/);
  assert.ok(!/fxbPanel\(/.test(gameFn('cuDirectory')), 'the table does not draw the panel inside its card');
});

test('the coin in the title’s corner carries the Bureau’s name and the region’s', () => {
  const { cuSeal } = load(['cuSeal'], { REGION: 'Meridian Reach' });
  const svg = cuSeal();
  assert.match(svg, /^<svg class="cu-seal" viewBox="0 0 120 120" aria-hidden="true"/);
  assert.match(svg, /FOREIGN EXCHANGE BUREAU/);
  assert.match(svg, />MERIDIAN REACH<\/textPath>/);
  assert.match(svg, /class="cus-glint"/);
  assert.match(load(['cuSeal'], { REGION: '<b>' }).cuSeal(), /&lt;B&gt;/, 'the region’s name is escaped');
});

test('the six monetary laws are all listed, with their effect', () => {
  const m = /const CU_LAWS=(\[[\s\S]*?\]\]);/.exec(GAME);
  assert.ok(m, 'the game lists the monetary laws');
  const laws = vm.runInNewContext(m[1]);
  assert.deepEqual(laws.map(l => l[0]).join(','), ['centralBankIndependence', 'peoplesBank', 'oilFund', 'priceCaps', 'cashless', 'importTariffs'].join(','));
  assert.ok(laws.every(l => /\.$/.test(l[1]) && l[1].length > 20));
});
