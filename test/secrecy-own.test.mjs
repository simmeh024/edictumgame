// A player saw their own nation page with their income tax rate, economic output and leading industry as black bars (3 Dec
// 2026): the "As others see it" preview blacks out what a nation classifies, nothing on the bars or under them said so,
// and they could not find where secrecy is set. Now the owner sees their own figures in the preview too, marked where
// visitors see bars; every bar says what it is; the overview says who hid them and how agents read them; and their own
// factbook leads to Customise › Nation page. The game's own code runs here, cut from the file.
//   node --test test/secrecy-own.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const FROM = 'const VL_SECS=[', TO = "/* each section's HTML by key";
const a = html.indexOf(FROM), b = html.indexOf(TO, a);
assert.ok(a >= 0 && b > a, 'the classified block');
const SRC = html.slice(a, b);

const DAY = 864e5, NOW = Date.UTC(2026, 11, 3, 23, 47);
function game(over = {}) {
  const ctx = {
    DAY, OBS: '', S: { nation: { name: 'Visitor', ifl: {} } }, CV_KINDS: { g: { n: 'Gather intelligence' }, m: { n: 'Bribe a minister' }, d: { n: 'Sabotage a trade deal' } },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    pol: n => (n && n.policies) || {}, buLv: () => 0, obsStaff: () => false, pgAvailable: () => true,
    ibFile: (n, id) => (n && n.ifl && n.ifl[id]) || {}, ibFileSet: () => {}, rng: () => () => 0.5, hash: () => 1,
    fmtDate: t => new Date(t).toISOString().slice(0, 10), rel: () => 'just now', ...over
  };
  vm.createContext(ctx);
  vm.runInContext(SRC + '\n;this.G={CLS_TIP,CLS_BAR,CLS_BAR_IN,vlOverview,vlFactbook,clsOvNote,clsHide};', ctx);
  return ctx;
}
const PS = ['The moderately sized government prioritises public transport. The average income tax rate is 23%. The strong Strictlians economy, worth 4.2 trillion crowns a year, is led by the fishing industry.'];
const FB = '<aside class="factbook"><dl class="fb-fig"><div><dt>Army</dt><dd>3 brigades</dd></div><div><dt>Trade deals</dt><dd>4</dd></div><div><dt>Average income</dt><dd>41,000 crowns</dd></div><div><dt>Economic output</dt><dd>4.2 trillion crowns</dd></div><div><dt>Income tax</dt><dd>23%</dd></div><div><dt>Largest industry</dt><dd>Fishing</dd></div><div><dt>Growth</dt><dd>1.2% a year</dd></div></dl><button class="btn ghost fb-more" data-act="st-open">All statistics and history</button></aside>';
const owner = { name: 'StrictlysDelight', vl: { c: ['eco', 'mil', 'trd'] }, policies: { counterIntel: true } };
const count = (s, re) => (s.match(re) || []).length;

test('the owner, on their own Nation page, sees every figure and is told where to change what is classified', () => {
  const { G } = game(), x = { id: 'me', n: owner, me: true };
  assert.deepEqual(G.vlOverview(x, PS, NOW), PS);
  const f = G.vlFactbook(x, FB, NOW);
  assert.equal(count(f, /cls-bar/g), 0);
  assert.equal(count(f, /class="cls-tag"/g), 7);
  assert.match(f, /23%/); assert.match(f, /4\.2 trillion crowns/);
  assert.match(f, /data-act="vl-edit">Change what is classified/);
});

test('the owner, in "As others see it", still sees their own figures, marked where visitors see bars, and why', () => {
  const { G } = game(), x = { id: 'me', n: owner, prev: true };
  const o = G.vlOverview(x, PS, NOW);
  assert.equal(o.length, 2);
  assert.equal(count(o[0], /cls-bar/g), 0);
  assert.equal(count(o[0], /class="cls-pv"/g), 3);
  assert.match(o[0], /rate is <span class="cls-pv">23%/); assert.match(o[0], /4\.2 trillion crowns/); assert.match(o[0], /fishing</);
  assert.match(o[1], /Visitors see the marked figures as black bars.*Customise › Nation page/);
  assert.doesNotMatch(o[1], /data-act/, 'the preview is inert: no button in it');
  const f = G.vlFactbook(x, FB, NOW);
  assert.equal(count(f, /cls-row/g), 0); assert.equal(count(f, /class="cls-tag"/g), 7);
  assert.match(f, /Visitors see the lines marked classified/); assert.doesNotMatch(f, /vl-edit/);
});

test('a visitor without a file sees bars that say what they are, who hid them and how agents read them', () => {
  const { G } = game(), x = { id: 'k', n: { name: 'Kesara', vl: { c: ['mil', 'sp', 'eco'] } } };
  const o = G.vlOverview(x, PS, NOW);
  assert.equal(count(o[0], /class="cls-bar in"/g), 3); assert.doesNotMatch(o[0], /23%|trillion|fishing/);
  assert.ok(o[0].includes('title="' + G.CLS_TIP + '"'));
  assert.match(o[1], /Kesara keeps its economy classified\. Your agents read it on a successful operation: Gather intelligence or Bribe a minister/);
  assert.match(o[1], /data-act="vl-edit"/);
  const f = G.vlFactbook(x, FB, NOW);
  assert.deepEqual([...f.matchAll(/<div class="cls-row"><dt>([^<]+)/g)].map(m => m[1]), ['Army', 'Average income', 'Economic output', 'Income tax', 'Largest industry', 'Growth']);
  assert.ok(f.includes('title="' + G.CLS_TIP + '"'));
  assert.match(f, /Kesara keeps the black lines classified\. Gathering intelligence reads them all\.<\/p><button class="btn ghost fb-more"/);
});

test('what agents read stays open to the visitor for 7 days, then closes', () => {
  const g = game(), x = { id: 'k', n: { name: 'Kesara', vl: { c: ['eco'] } } };
  g.S.nation.ifl.k = { r: { eco: NOW - 2 * DAY } };
  assert.deepEqual(g.G.vlOverview(x, PS, NOW), PS);
  g.S.nation.ifl.k = { r: { eco: NOW - 8 * DAY } };
  assert.equal(count(g.G.vlOverview(x, PS, NOW)[0], /cls-bar/g), 3);
});

test('a region visited read-only offers no link to Customise, and a "$" in a name is kept as written', () => {
  const { G } = game({ OBS: 'greywater' }), x = { id: 'k', n: { name: 'Cash$&Carry', vl: { c: ['eco'] } } };
  assert.doesNotMatch(G.vlOverview(x, PS, NOW)[1], /vl-edit/);
  assert.match(G.vlFactbook(x, FB, NOW), /Cash\$&amp;Carry keeps the black lines/);
});
