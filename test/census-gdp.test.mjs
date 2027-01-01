// GDP on the Census (1 January 2027): a scale in the Economy group that ranks what each nation produces in a year, the same
// figure as the factbook's Economic output. A nation that classifies its economy (CLS 'eco') has that line blacked out, so
// the Census gives its GDP no figure and no rank either, as it does a classified army (VIT-P7R4W).
//   node --test test/census-gdp.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (from, to) => { const a = html.indexOf(from), b = html.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return html.slice(a, b); };
const lineOf = from => { const a = html.indexOf(from); assert.ok(a >= 0, from); return html.slice(a, html.indexOf('\n', a)) + '\n'; };
const SRC = cut('const STATS = {', '\nconst BUDGET = [') + '\n' + cut('const VL_SECS=[', "/* each section's HTML by key") + cut('function armyHid(x,now)', '\n}\n') + '\n}\n'
  + lineOf('function gdp(n,now,id)') + lineOf('function fmtBig(x)') + lineOf('function statVal(k,x,now)') + lineOf('function statFmt(k,x,now)') + cut('function censusView(now){', '\n}\n') + '\n}\n'
  + ['function rankWords(', 'function cenName(', 'function cenHas(k,x)', 'function cenRankOf(', 'function cenRankText(', 'const ordinal='].map(lineOf).join('');

const DAY = 864e5, NOW = Date.UTC(2027, 0, 1, 12);
const nat = (id, pop, inc, o = {}) => ({ id, ...o.x, n: { name: id[0].toUpperCase() + id.slice(1), currency: 'crown', pop, inc, s: {}, ...o.n } });
const ECO = { n: { vl: { c: ['eco'] } } };
/* millions of people, income a head: 2, 6, 1 and 9 trillion */
const me = nat('quorvale', 100, 20000, { x: { me: true }, n: { vl: { c: ['eco'] } } }), ola = nat('ola', 200, 30000), bram = nat('bram', 50, 20000), caed = nat('caed', 300, 30000, ECO);
function census(nations, over = {}, S = {}) {
  const ctx = {
    DAY, OBS: '', S: { nation: { name: 'Quorvale', ifl: {} }, censusKey: 'gdp', censusCmp: null, ...S }, CV_KINDS: {}, REGION: 'Greywater', AREA_PER_HEX: 1000, STAT_KEYS: [],
    esc: String, pol: n => n.policies || {}, buLv: () => 0, obsStaff: () => false, pgAvailable: () => true, ibFile: (n, id) => (n && n.ifl && n.ifl[id]) || {}, ibFileSet: () => {},
    rng: () => () => 0.5, hash: () => 1, fmtDate: String, rel: () => '', fmt0: v => Math.round(v).toLocaleString('en-US'), numFmt: (v, l, a, b) => v.toLocaleString(l, { minimumFractionDigits: a, maximumFractionDigits: b }),
    allNations: () => nations, findNation: id => nations.find(x => x.id === id), brigades: () => 1, brig: () => '1 brigade', armyPower: () => 1, devOf: () => 1, areaOf: () => 1000,
    emHostOf: () => ({ c: 0, l: 0 }), popNow: n => n.pop, avgIncome: (n, id) => { assert.ok(id, 'the income is asked with the nation’s id'); return n.inc; }, curPl: n => n.currency + 's', fmtVal: () => '50',
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), flagSVG: () => '', wrlTile: () => '', cenMove: () => '', cenSpark: () => '', cenTrend: () => '', cenRankHist: () => '', armyCensusMath: () => '',
    idHonoursCensus: () => '', cuCensus: () => '', fpCensus: () => '', potentiaLevel: () => 1, potentiaBadge: () => '', potentiaStanding: () => ({ rank: 1 }),
    potentiaSnapshot: all => ({ scores: new Map(all.map(x => [x.id, 1])) }), ...over
  };
  vm.createContext(ctx); vm.runInContext(SRC + '\n;this.C={censusView,statVal,statFmt,STATS,CENSUS_GROUPS,gdp};', ctx);
  return ctx;
}
const rows = h => [...h.matchAll(/<li class="(br[^"]*)"><span class="br-r">([^<]*)<\/span>[\s\S]*?(?:<b>|data-act="visit"[^>]*>)([^<]+)<[\s\S]*?<span class="br-v">([\s\S]*?)<\/span><\/li>/g)].map(m => [m[2], m[3], m[4], m[1]]);
const row = h => h.match(/<button class="cen-row[^"]*" id="cen-gdp"[\s\S]*?<\/button>/)[0];
const SELF = { ...me, n: { ...me.n, vl: {} } };

test('GDP heads the Economy group, and the page counts it among its scales', () => {
  const { C } = census([SELF, ola, bram]), eco = C.CENSUS_GROUPS.find(g => g[0] === 'Economy')[1];
  assert.equal(eco[0], 'gdp'); assert.equal(C.STATS.gdp.n, 'GDP'); assert.equal(C.STATS.gdp.r, 'Largest Economies');
  const keys = C.CENSUS_GROUPS.flatMap(g => [...g[1]]); assert.equal(new Set(keys).size, keys.length, 'no scale twice');
  assert.ok(C.censusView(NOW).includes(`across ${keys.length} scales`));
});

test('the ranking is by average income times population, in each nation’s own currency', () => {
  const g = census([SELF, ola, bram]), h = g.C.censusView(NOW);
  assert.equal(g.C.statVal('gdp', ola, NOW), g.C.gdp(ola.n, NOW, 'ola')); assert.equal(g.C.statVal('gdp', ola, NOW), 6e12);
  assert.deepEqual(rows(h).map(r => r.slice(0, 3)), [['1', 'Ola', '6.00 trillion crowns'], ['2', 'Quorvale', '2.00 trillion crowns'], ['3', 'Bram', '1.00 trillion crowns']]);
  assert.ok(rows(h).every(r => r[3].includes('br-two')), 'a long figure stands under the name (VIT-SCEGA)');
  assert.match(row(h), /<span class="cen-r">#2 of 3<\/span>/); assert.match(row(h), /width:33\.3%/); assert.match(h, /<h2>Largest Economies<\/h2>/);
});

test('a classified economy has no GDP and no rank, and leaves no gap in the ranks or the bars', () => {
  const h = census([SELF, ola, bram, caed]).C.censusView(NOW), R = rows(h);
  assert.doesNotMatch(h, /9\.00 trillion/, 'Caed’s output appears nowhere on the page');
  assert.deepEqual(R.map(r => [r[0], r[1]]), [['1', 'Ola'], ['2', 'Quorvale'], ['3', 'Bram'], ['—', 'Caed']]);
  assert.match(R[3][2], /^<span class="cls-bar in"/); assert.doesNotMatch(R[3][2], /crowns/);
  assert.match(row(h), /#2 of 3/); assert.match(row(h), /width:33\.3%/, 'measured against the largest economy the reader may see');
  assert.match(h, /One nation keeps its economy classified: it stands at the foot of the list, without a rank\./);
});

test('your own classified GDP, and one your agents read, are shown', () => {
  assert.deepEqual(rows(census([me, ola, bram]).C.censusView(NOW)).map(r => r[1]), ['Ola', 'Quorvale', 'Bram']);
  const h = census([SELF, ola, bram, caed], {}, { nation: { name: 'Quorvale', ifl: { caed: { r: { eco: NOW - 2 * DAY } } } } }).C.censusView(NOW);
  assert.deepEqual(rows(h)[0].slice(0, 3), ['1', 'Caed', '9.00 trillion crowns']); assert.doesNotMatch(h, /economy classified/);
});

test('comparing with a classified economy shows the stamp and no marker; the army scale is not touched by it', () => {
  const h = census([SELF, ola, bram, caed], {}, { censusCmp: 'caed' }).C.censusView(NOW);
  assert.match(row(h), /<small class="cen-cv">Caed: <span class="cls-bar in"/); assert.doesNotMatch(row(h), /cen-mk/);
  assert.match(h.match(/id="cen-army"[\s\S]*?<\/button>/)[0], /#1 of 4/);
});

test('an observer is led by the largest economy they may see', () => {
  const at = L => row(census(L, { OBS: 'greywater' }, { nation: null }).C.censusView(NOW));
  assert.match(at([ola, bram, caed]), /Led by Ola/); assert.match(at([caed]), /Every economy is classified/);
});
