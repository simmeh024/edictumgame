// The wealth staircase (18 December 2026; game/parts/js/2026-12-18-wealth-staircase.js): a card under the national
// fingerprint on the Statistics overview that draws each fifth of earners as one step of the nation's Lorenz curve.
// Checks the shares and the curve against incBand, the region's middle half, where the card goes on the page, that a
// classified economy hides it, and that its French is complete.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function block(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const part = html.slice(html.indexOf('/* ───────── the wealth staircase'), html.indexOf("for(const [k,v] of Object.entries({'Wealth staircase'"));

function ctx(extra) {
  const c = vm.createContext({
    Math, String, Number, Array, Object, Map, Set, isFinite, Date, console,
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    fmt0: v => Math.round(v).toLocaleString('en-US'), plural: w => w + 's', curPl: n => n.currency + 's', fpRM: () => true,
    clsHide: () => false, allNations: () => [], fpStats: (tab, body) => body, document: { addEventListener() {} },
    ...extra
  });
  vm.runInContext([block('giniOf'), block('nCdf'), block('nInv'), block('incBand')].join('\n'), c);
  vm.runInContext(part.replace(/^const (\w+)=/gm, 'var $1=').replace(/^let (\w+)=/gm, 'var $1='), c);
  return c;
}
const S = equal => ({ equal });

test('the five shares are incBand’s, add up to all income and climb from the poorest to the richest', () => {
  const c = ctx();
  for (const eq of [0, 12.5, 29.3, 50, 77, 100]) {
    const sh = c.stairShares(S(eq));
    assert.equal(sh.length, 5);
    assert.ok(Math.abs(sh.reduce((a, b) => a + b, 0) - 1) < 1e-6, 'shares add up to 1 at equality ' + eq);
    for (let k = 1; k < 5; k++) assert.ok(sh[k] > sh[k - 1], 'each fifth earns more than the one below it');
    sh.forEach((v, k) => assert.ok(Math.abs(v - c.incBand(S(eq), k / 5, (k + 1) / 5) / 5) < 1e-12));
  }
  const lo = c.stairShares(S(90)), hi = c.stairShares(S(10));
  assert.ok(lo[4] / lo[0] < hi[4] / hi[0], 'a more equal nation has a smaller gap between the richest and the poorest');
});

test('the curve runs from 0 to 1 through the top of every step', () => {
  const c = ctx();
  for (const eq of [5, 51, 95]) {
    const s = S(eq), cv = c.stairCurve(c.stairSig(s)), sh = c.stairShares(s);
    assert.equal(cv.length, 61);assert.equal(cv[0], 0);assert.equal(cv[60], 1);
    for (let i = 1; i < 61; i++) assert.ok(cv[i] >= cv[i - 1], 'the curve never falls');
    let cum = 0;
    for (let k = 1; k < 5; k++) { cum += sh[k - 1]; assert.ok(Math.abs(cv[12 * k] - cum) < 2e-3, `the curve meets step ${k} at equality ${eq}`); }
    cv.forEach((v, i) => assert.ok(v <= i / 60 + 1e-9, 'the curve stays under the diagonal'));
  }
});

test('the region’s middle half and the comparison count the other nations only', () => {
  const eqs = [10, 20, 30, 40, 50, 60, 70, 80];
  const nations = eqs.map((e, i) => ({ id: 'n' + i, n: { s: S(e) } })).concat([{ id: 'me', me: true, n: { s: S(45) } }, { id: 'bare', n: {} }]);
  const c = ctx({ allNations: () => nations });
  const g = c.giniOf(S(45)), R = c.stairRegion('me', g);
  assert.equal(R.others, 8, 'the nation itself and records without scores are left out');
  assert.equal(R.lessEqual, 4, 'four nations have a lower Income Equality, so a higher Gini');
  assert.equal(R.moreEqual, 4);
  assert.ok(R.lo < g && g < R.hi, 'the middle half holds a nation in the middle');
  assert.ok(R.lo >= c.giniOf(S(70)) - 1e-9 && R.hi <= c.giniOf(S(20)) + 1e-9);
});

test('the card goes straight under the fingerprint, before Our history and the history charts', () => {
  const body = '<div class="st-tiles"></div><section class="st-card fp-card" aria-labelledby="fp-ov-h"><div><p>x</p></div></section><section class="st-card hx-card"></section><h3 class="st-h">History</h3>';
  const nations = [10, 30, 50, 70].map((e, i) => ({ id: 'n' + i, n: { s: S(e) } }));
  const x = { id: 'me', me: true, n: { name: 'Testmark', currency: 'crown', s: S(40) } };
  const c = ctx({ allNations: () => nations.concat([x]), fpStats: (tab, b) => b });
  const out = c.fpStats('overview', body, x, { income0: 30000 });
  const fp = out.indexOf('fp-card'), ws = out.indexOf('wst-card'), hx = out.indexOf('hx-card'), hi = out.indexOf('>History<');
  assert.ok(fp < ws && ws < hx && hx < hi, 'fingerprint, staircase, Our history, History');
  assert.equal(out.indexOf('</section>', fp) + 10, out.indexOf('<section class="st-card wst-card"'), 'right after the fingerprint card closes');
  assert.match(out, /The richest fifth earns <b>[\d.]+<\/b> times as much as the poorest fifth\./);
  assert.match(out, /More equal than <b>\d+%<\/b>|Less equal than <b>\d+%<\/b>/);
  assert.equal((out.match(/class="wst-b"/g) || []).length, 5, 'five steps');
  assert.equal((out.match(/class="wst-hit"[^>]*data-tip="[^"]+"[^>]*tabindex="0"/g) || []).length, 5, 'each step has a tooltip and takes the focus');
  assert.match(out, /Poorest fifth: [\d.]+% of all income, an average of [\d,]+ crowns/);
  assert.equal(c.fpStats('economy', body, x, {}), body, 'other tabs are left alone');
  // with no fingerprint card the staircase still comes before the history charts
  const plain = '<div class="st-tiles"></div><h3 class="st-h">History</h3>', o2 = c.fpStats('overview', plain, x, { income0: 1 });
  assert.ok(o2.indexOf('wst-card') < o2.indexOf('>History<'));
});

test('another nation’s classified economy hides the staircase; your own never is', () => {
  const body = '<section class="st-card fp-card"></section><h3 class="st-h">History</h3>';
  const c = ctx({ clsHide: (x, k) => k === 'eco' });
  const them = { id: 'n1', n: { name: 'Other', currency: 'mark', s: S(50) } }, me = { id: 'me', me: true, n: { name: 'Mine', currency: 'mark', s: S(50) } };
  assert.equal(c.stairCard(them, { income0: 1 }), '');
  assert.ok(c.stairCard(me, { income0: 1 }).includes('wst-card'));
  assert.equal(c.fpStats('overview', body, them, {}), body);
});

test('every fixed text of the card has its French', () => {
  const fr = html.slice(html.indexOf("for(const [k,v] of Object.entries({'Wealth staircase'"));
  const frKeys = new Set([...fr.slice(0, fr.indexOf('if(!(k in FR_UI))')).matchAll(/'([^']+)':'[^']+'/g)].map(m => m[1]));
  const known = k => frKeys.has(k) || html.includes(`'${k}':'`) || html.includes(`"${k}":"`);
  for (const k of ['Wealth staircase', 'Perfect equality', 'Poorest', 'Richest', 'People, from the poorest to the richest', 'Share of all income',
    'Poorest fifth', 'Second fifth', 'Middle fifth', 'Fourth fifth', 'Richest fifth', 'Gini coefficient', '(0 is perfectly equal)', 'Middle half of the region',
    'The richest fifth earns', 'times as much as the poorest fifth.', 'The richest fifth and the poorest earn about the same.',
    'More equal than', 'Less equal than', 'of the other nations in the region.']) assert.ok(known(k), k + ' has its French');
  assert.ok([...frKeys].some(k => k.startsWith('Each step is a fifth of the people')), 'the note has its French');
});
