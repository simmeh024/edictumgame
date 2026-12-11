// City titles, the longer ladder (game/edictum.html, 11 December 2026). The owner: "A, all 5": Village, Small Town,
// City, Megalopolis and World City join Town, Great City and Metropolis; "sort on village size"; "give each city a border
// color, white for village, grey for small town, green for city, blue for megalopolis and purple for World city"; and
// achievements for World Cities: one (5 land credits), three (10), five (a unique customization), ten (20, a unique
// customization, Platinum) and fifty (Obsidian, three unique customizations).
// The ladder itself, the record fields and the blocks are in test/city-blocks.test.mjs; the deeds in deed-credits.
//   node --test test/city-titles.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const fn = name => { const i = html.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = html.indexOf('{', i);
  for (; k < html.length; k++) { if (html[k] === '{') d++; else if (html[k] === '}' && !--d) break; } return html.slice(i, k + 1); };
const line = s => { const i = html.indexOf(s); assert.ok(i >= 0, s); return html.slice(i, html.indexOf('\n', i)); };
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return html.slice(i, j); };

/* the new achievements, as written, with the round-five helpers they share and the ladder */
function honours() {
  const A = {};
  const ctx = vm.createContext({ A });
  vm.runInContext(`
    ${line('const BLK_TI=[')}
    ${line('const blkTi=rec=>')}
    ${line('const OBS_HINT=')}
    const achYes=v=>v?1:0;
    function achDef(c,id,t,n,d,g,f,o){A[id]=Object.assign({c,id,t,n,d,g,f,o:o||{}},o||{});} /* as the game's: the options on the achievement */
    ${line('const aTitles=x=>')}
    ${cut('const tiStep=nm=>', "achDef('land','land-ti1'")}
    ${cut('/* ───────── achievements: the new city titles and World Cities', '/* ───────── city sieges')}
    ${line('const ACH_TIER_LC=')}
    this.achLc=achLc;`, ctx);
  return { A, achLc: ctx.achLc };
}
const { A, achLc } = honours();
const nation = (...tl) => ({ cities: tl.map(t => ({ tl: t })) });
const val = (id, n) => +A[id].f({ n, now: 0, m: {} }) || 0;
const earned = (id, n) => val(id, n) >= A[id].g;

test('one achievement for each new step, and five for World Cities, with the tiers and land credits asked for', () => {
  assert.deepEqual(Object.values(A).map(a => [a.id, a.t, a.g, achLc(a)]), [
    ['land-tivil', 'b', 1, 0], ['land-tismall', 'b', 1, 0], ['land-ticity', 's', 1, 0], ['land-timega', 'g', 1, 0],
    ['land-wc1', 'g', 1, 5], ['land-wc3', 'g', 3, 10], ['land-wc5', 'g', 5, 0], ['land-wc10', 'p', 10, 20], ['land-wc50', 'o', 50, 20]]);
  for (const a of Object.values(A)) {
    assert.equal(a.c, 'land');
    assert.ok(a.d.length > 15 && /\.$/.test(a.d) && a.n.length > 3, a.id);
    assert.equal(html.split(`'${a.id}','`).length - 1, 1, a.id + ' is defined once');
    assert.equal([...html.matchAll(new RegExp(`'[a-z]+-[a-z0-9-]+','[bsgpxo]','${a.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`, 'g'))].length, 1, a.n + ' is a name of its own');
  }
  assert.match(A['land-tivil'].d, /Village: a finished building on every block, and at least 4 blocks\.$/);
  assert.match(A['land-wc1'].d, /World City: a finished building on every block, and at least 25 blocks\.$/);
  /* the unique things to wear: five World Cities one, ten one, fifty three (the skyline is a charge and its flag emblem) */
  assert.deepEqual(JSON.parse(JSON.stringify([A['land-wc5'].o.u, A['land-wc10'].o.u, A['land-wc50'].o.u, A['land-wc50'].o.us])), ['t-cosmo', 'a-platinum', 'c-skyline', ['t-spires', 'a-citylights']]);
  assert.equal(A['land-wc50'].o.sec, line('const OBS_HINT=').match(/'([^']+)'/)[1], 'a secret until earned, as every Obsidian is');
  for (const id of ['land-wc1', 'land-wc3', 'land-wc5', 'land-wc10']) assert.equal(A[id].o.sec, undefined, id);
});

test('an achievement pays its own land credits where it names them, and its tier’s otherwise', () => {
  assert.equal(achLc({ t: 'p' }), 10); assert.equal(achLc({ t: 'o' }), 20); assert.equal(achLc({ t: 'g' }), 0);
  assert.equal(achLc({ t: 'g', lc: 5 }), 5); assert.equal(achLc({ t: 'p', lc: 20 }), 20); assert.equal(achLc({ t: 'p', lc: 0 }), 0);
  assert.equal(achLc({ t: 'p', lc: '5' }), 10, 'only a whole number counts'); assert.equal(achLc(undefined), 0);
  /* every place that paid by tier pays through achLc now; the tiers' table on the Honours page still shows the tiers */
  assert.equal(html.split('ACH_TIER_LC[').length - 1, 3);
  for (const s of ['k+=achLc(ACH_BY_ID[id])', 'const lc=got.reduce((s,a)=>s+achLc(a),0)', 'const lc=achLc(q.a);', 'payLand=q=>!!achLc(q.a)']) assert.ok(html.includes(s), s);
});

test('the steps count cities at that title or above; World Cities count up to fifty', () => {
  assert.ok(!earned('land-tivil', nation(0, 0))); assert.ok(earned('land-tivil', nation(0, 1))); assert.ok(earned('land-tivil', { cities: [{ ti: 1 }] }), 'a Town of before is a Village');
  assert.ok(!earned('land-tismall', nation(1))); assert.ok(earned('land-tismall', nation(2)));
  assert.ok(!earned('land-ticity', nation(3))); assert.ok(earned('land-ticity', nation(4))); assert.ok(earned('land-ticity', { cities: [{ ti: 2 }] }));
  assert.ok(!earned('land-timega', nation(6))); assert.ok(earned('land-timega', nation(7)));
  assert.ok(!earned('land-wc1', nation(7, 7))); assert.ok(earned('land-wc1', nation(7, 8)));
  assert.ok(!earned('land-wc1', { cities: [{ ti: 3 }] }), 'an old record never reads as more than Metropolis');
  const wc = k => nation(...Array(k).fill(8), 7, 5);
  assert.ok(!earned('land-wc3', wc(2))); assert.ok(earned('land-wc3', wc(3)));
  assert.ok(!earned('land-wc5', wc(4))); assert.ok(earned('land-wc5', wc(5)));
  assert.ok(!earned('land-wc10', wc(9))); assert.ok(earned('land-wc10', wc(10)));
  assert.ok(!earned('land-wc50', wc(49))); assert.ok(earned('land-wc50', wc(50)));
});

test('the rewards are in the Customise tables: two epithets, two accents and the skyline, a charge and a flag emblem', () => {
  const U = Function(`return {${['t-cosmo', 'a-platinum', 'c-skyline', 'e-skyline', 't-spires', 'a-citylights'].map(id => {
    const m = new RegExp(`'${id}':(\\{[^}]*\\})`).exec(html); assert.ok(m, id + ' is in UNLOCKS'); return `'${id}':${m[1]}`; }).join(',')}}`)();
  assert.deepEqual(Object.entries(U).map(([id, u]) => [id, u.k, u.n, u.src]), [['t-cosmo', 'title', 'the Cosmopolitan', 'ach'], ['a-platinum', 'accent', 'Platinum', 'ach'],
    ['c-skyline', 'charge', 'Skyline', 'ach'], ['e-skyline', 'emblem', 'Skyline', 'ach'], ['t-spires', 'title', 'the Thousand-Spired', 'ach'], ['a-citylights', 'accent', 'City Lights', 'ach']]);
  assert.equal(U['c-skyline'].tw, 'e-skyline', 'one achievement gives the charge and the same icon as a flag emblem');
  /* each accent has its colours, light and dark, and its swatch */
  for (const a of ['platinum', 'citylights']) {
    assert.match(html, new RegExp(`:root\\[data-accent="${a}"\\]\\{--accent:#[0-9a-f]{6};--accent-hi:#[0-9a-f]{6};--accent-ink:#[0-9a-f]{6};--accent-soft:#[0-9a-f]{6};--guill:#[0-9a-f]{6}\\}`), a);
    assert.match(html, new RegExp(`:root\\[data-accent="${a}"\\]\\[data-theme="dark"\\]\\{--accent:`), a + ' in the dark');
    assert.match(html, new RegExp(`\\.cz-asw\\[data-a="${a}"\\]\\{background:#`), a + ' swatch');
  }
  assert.match(html, /'e-skyline':'skyline','e-motorbike':'motorbike'/, 'the flag emblem draws the charge');
  assert.match(html, /skyline:'a city skyline',motorbike:'a motorbike'/, 'the blazon names it');
  const draw = new Function(['czEll', 'czCirc', 'czStarPts', 'czSil', 'czCharge'].map(fn).join('\n') + '\nreturn czCharge;')();
  for (const flat of [0, 1]) {
    const svg = draw('skyline', '#F2C230', '#000', flat);
    assert.ok((svg.match(/<path /g) || []).length >= 3 && !/NaN|undefined/.test(svg), 'the skyline is drawn');
    const nums = [...svg.matchAll(/ d="([^"]*)"/g)].flatMap(m => m[1].match(/-?\d+(\.\d+)?/g) || []).map(Number);
    assert.ok(nums.every(v => v >= -1 && v <= 101), 'and stays inside its 100 × 100 box');
  }
});

test('the borders: each title its colour, light and dark, on the city cards, the list beside a city and the chip', () => {
  const css = cut('/* a city\'s title colours its border and its chip', '.cx-card-sky{');
  for (const c of ['white', 'grey', 'bronze', 'green', 'teal', 'cyan', 'blue', 'purple']) {
    assert.match(css, new RegExp(`\\.ti-${c}\\{--ti-c:#[0-9a-f]{6}\\}`), c);
    assert.match(css, new RegExp(`:root\\[data-theme="dark"\\] \\.ti-${c}\\{--ti-c:#[0-9a-f]{6}\\}`), c + ' in the dark');
  }
  assert.match(css, /\.ti-white\{--ti-c:#ffffff\}/, 'white for a Village');
  assert.match(css, /\.cx-card\.ti,\.cx-item\.ti\{border-color:var\(--ti-c\)/);
  assert.match(css, /\.cx-card\.ti-white,.*var\(--rule-2\)/, 'white shows on the light page with a grey edge');
  assert.match(css, /\.cx-card\.ti\.occ\{border-color:var\(--down\)/, 'Occupied still shows over the title');
  assert.ok(fn('cxCardHTML').includes("class=\"cx-card${r.occ?' occ':''}${ct.rec?blkTiCls(ct.rec):''}\""), 'the card');
  assert.ok(fn('cxCardHTML').includes("${ct.rec?blkTiChip(ct.rec):''}"), 'and its chip');
  assert.ok(fn('cxItem').includes("${idle?' idle':''}${ct.rec?blkTiCls(ct.rec):''}"), 'the list beside a city');
  assert.ok(fn('cxItem').includes('<span class="u-sr">, ${esc(BLK_TI[blkTi(ct.rec)-1].n)}</span>'), 'its title said to screen readers');
});

test('the cities sort by title, in the cards’ menu and the table, and the choice is kept', () => {
  const page = fn('cxOverviewPage');
  assert.ok(page.includes("ti:(x,y)=>y.ti-x.ti||y.pop-x.pop,til:(x,y)=>x.ti-y.ti||x.pop-y.pop"));
  assert.ok(page.includes("['ti','Title, biggest first'],['til','Title, smallest first']"));
  assert.ok(fn('cxvInit').includes("['need','pop','mood','blocks','ti','til','name'].includes(p.sort)"), 'a reload keeps it');
  assert.ok(fn('cxOvwRow').includes('ti:ct.rec?blkTi(ct.rec):0'));
  assert.ok(line('const CX_OVW_COLS=').includes("['pop','People'],['ti','Title'],['blk','Blocks']"), 'a Title column after People');
  assert.ok(fn('cxOverview').includes("<td class=\"cx-ov-ti\">${r.ti?blkTiChip(r.ct.rec):'—'}</td>"), 'and its cell, in the same place');
  /* the French */
  for (const k of ["'Small Town':'Petit bourg'", "'Megalopolis':'Mégalopole'", "'World City':'Ville-monde'", "'Title, biggest first':'Titre, le plus grand d’abord'"]) assert.ok(html.includes(k), k);
});
