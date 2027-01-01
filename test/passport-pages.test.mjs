// The second book of a passport and the fifteen designs that came with it (1 January 2027, docs/customise.md,
// game/parts/js/2027-01-01-passport-pages.js): a passport from before keeps every stamp where it was and gets twenty empty
// pages, four hundred stamps fit and stay well within what a record may weigh, the first book pays land and the second
// designs, each once, and every design is drawn within its frame and changes no passport by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { parse } from 'acorn';
import { HALF_CHARS } from '../functions/nationtext.js';

const dir = new URL('../game/parts/js/', import.meta.url), read = f => fs.readFileSync(new URL(f, dir), 'utf8').replace(/\r\n/g, '\n');
const helpers = read('0040-helpers.js'), tabs = read('0450-nation-page-in-tabs.js'), office = read('0530-support-tickets.js');
const all = fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(read).join('\n');
/* the passport's own code run as it stands, with plain stand-ins for what it borrows; a statement that needs the page is left out */
function world() {
  const c = vm.createContext({ console, Date, S: { nation: null, view: '' }, OBS: false, DAY: 864e5, UNLOCKS: {}, BUILDINGS: {}, DC_GLYPH: {}, REG: { id: 'meridian' }, REG_BY_ID: { meridian: {} }, NPC_NATIONS: [], LZ_API: {},
    COMMIT_HOOKS: [], NORM_HOOKS: [], UNLOCK_SOURCES: [], HELP_EXT: [], VIEWS_EXT: {}, NATION_SECTIONS: [], ACH_CATS: [], ACH_CAT: {}, COL_SETS: [], COL_SET_BY_ID: {}, COL_ITEMS: [], COL_BY_ID: {}, ISSUE_BY_ID: {},
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)), clone: x => JSON.parse(JSON.stringify(x)), esc: s => String(s), czArt: () => 'art', tutArt: () => 'art', czCharge: () => '<path/>', cz: () => ({ a: null }), landEarned: () => 7, earnedAt: () => 7,
    hash: s => [...String(s)].reduce((h, q) => (h * 31 + q.charCodeAt(0)) >>> 0, 7), rng: s => { let x = (s % 2147483646) + 1; return () => (x = (x * 48271) % 2147483647) / 2147483647; }, achDef() {}, render() {}, ppTruceRim: () => 'M0,0', geoAfter: () => [], czHolds: () => true, czMine: () => new Set(),
    uxUnlockInfo: () => ({ label: 'other' }), czProg: () => null, achUnlockWords: u => u, safeColor: v => v || '#c0392b', DEF_FLAG: { c: ['#c0392b', '#f1c40f', '#2c3e50'] }, vsAdd() {}, nvTag: (k, f) => f, window: { addEventListener() {} }, document: { addEventListener() {} } });
  for (const [code, want] of [[helpers, /^(list|rng|hash)$/], [tabs, /^roman$/], [all, /^(czU|czText|czEll|czCirc|czStarPts|czHas|cuContrast|cuHex|laurelLeaves)$/]]) for (const st of parse(code, { ecmaVersion: 'latest' }).body) {
    const nm = st.id && st.id.name || st.declarations && st.declarations[0].id.name; if (want.test(nm || '') && !(nm in c)) vm.runInContext(code.slice(st.start, st.end).replace(/^(const|let) /, 'var '), c); }
  const from = office.indexOf('const PP_PAGES='), missed = [];
  const day = read('0540-stamps-that-mean-something-the-reach.js'), noteAt = day.indexOf('ppClean=(f=>'); assert.ok(noteAt > 0);   /* a stamp's note of the day it was collected */
  for (const code of [office.slice(from), day.slice(noteAt, day.indexOf('(ppClean);', noteAt) + 10), read('2026-12-31-passport-layers.js'), read('2027-01-01-passport-pages.js')]) for (const st of parse(code, { ecmaVersion: 'latest' }).body) try { vm.runInContext(code.slice(st.start, st.end), c); } catch (e) { missed.push(e.message + ' :: ' + code.slice(st.start, st.start + 60)); }
  const run = s => vm.runInContext(s, c); return { c, run, missed, J: s => JSON.parse(run('JSON.stringify(' + s + ')') || 'null') };
}
const W = world(), { run, J } = W;
const GIFTS = J('PP_GIFTS'), FREE = ['px-herring', 'po-rope', 'ps-suitcase', 'pb-track', 'pk-loco'], NEW = [...FREE, ...GIFTS];
const stamp = (i, more = []) => ['Land ' + i, 'meridian', 1.79e12 - i * 1e6, 'ps-circle', 'pb-single', 'pi-violet', '', '', 'ADMITTED', '', ...more];
const book = n => ({ v: Object.fromEntries(Array.from({ length: n }, (_, i) => ['x' + i, stamp(i)])) });
/* the save itself: what the passport's own commit hooks do and say */
const save = n => { W.c.__n = n; return J('COMMIT_HOOKS.flatMap(f=>{const r=/PP_STEPS/.test(String(f))?f(__n,null,Date.now()):null;return r||[];})'); };

test('the parts of the passport ran', () => {
  for (const k of ['ppClean', 'ppRows', 'ppSteps', 'ppCredits', 'ppStampBody', 'ppCoverSVG', 'ppPageSVG', 'ppNextHTML', 'PP_GIFTS']) assert.ok(run(`typeof ${k}!=='undefined'`), k + ': ' + W.missed.join('\n'));
  assert.deepEqual(W.missed.filter(m => /passport-pages|PP_GIFTS|PP_SHX|PPX_/.test(m)), []);
});

test('a passport of twenty pages keeps every stamp where it was and gets twenty empty pages', () => {
  const p = Array.from({ length: 20 }, () => Array(10).fill(0)), l = Array(20).fill(''), v = {}; [[0, 0], [0, 9], [7, 3], [19, 9]].forEach(([k, i], q) => { p[k][i] = 'x' + q; v['x' + q] = stamp(q); }); l[19] = 'The far north';
  W.c.__d = { v, p, l, cr: 10 }; const o = J('ppClean(__d)');
  assert.equal(o.p.length, 40); assert.deepEqual(o.p.slice(0, 20), p); assert.ok(o.p.slice(20).every(r => r.length === 10 && !r.some(Boolean)));
  assert.equal(o.l.length, 40); assert.equal(o.l[19], 'The far north'); assert.equal(o.cr, 10);
  W.c.__x = { id: 'b', n: { name: 'B', pp: { v, p } } }; const b = J('ppBook(__x)'); assert.equal(b.p.length, 40, 'nor does one read before it was cleaned look empty'); assert.equal(b.p[19][9], 'x3');
});

test('four hundred stamps fit, on forty pages, and no more', () => {
  W.c.__d = book(430); const o = J('ppClean(__d)'); assert.equal(Object.keys(o.v).length, 400); assert.ok(o.p.length === 40 && o.p.every(r => r.every(Boolean))); assert.equal(new Set(o.p.flat()).size, 400);
  assert.equal(run('PP_SEQ'), 44); assert.equal(run('ppLabel(41)'), 'Page XL'); assert.equal(run('ppLabel(42)'), 'Observations'); assert.equal(run('ppLabel(43)'), 'Back cover');
  for (let at = 0, k = 0; k < 60; k++) { W.c.__at = at; at = run('ppStep(__at,1,true)'); if (k > 21) assert.equal(at, 43, 'turned to the end, it stays closed'); }
});

test('a full passport of the heaviest stamps takes under half of what a private half may weigh', () => {
  const L = Array(3).fill('t100.5,60.5,12.5,-170,-100,2,ABCDEFGHIJKLMNOPQRSTUVWX').concat(Array(3).fill('e100.5,60.5,12.5,-170,0,2,pk-balloon'), ['n1.5,1.5,9.5,-100,-100,2,', 'w1.5,1.5,9.5,-100,-100,2,', 'd1.5,1.5,9.5,-100,-100,2,1']).join('|');
  const v = {}; for (let i = 0; i < 400; i++) v[('uid' + i).padEnd(28, 'x')] = ['N'.repeat(60), 'meridian', 1.79e12, 'ps-suitcase', 'pb-double', 'pi-magenta', 'pk-balloon', 'T'.repeat(24), 'B'.repeat(20), 'pfn-typewriter', 15, [9999.999, 'L'.repeat(60), 'G'.repeat(40), 'C'.repeat(40)], '#aabbcc~#ddeeff~3~' + L];
  W.c.__d = { v }; const o = run('JSON.stringify((({v,p,l})=>({v,p,l}))(ppClean(__d)))'); assert.equal(Object.keys(JSON.parse(o).v).length, 400); assert.ok(JSON.parse(o).v[Object.keys(v)[0]][12].length > 300, 'with all that is new about them'); assert.equal(JSON.parse(o).v[Object.keys(v)[0]][11].length, 4, 'and the note of the day');
  assert.ok(o.length < HALF_CHARS / 2, o.length + ' of ' + HALF_CHARS);
});

test('every 20 stamps pay once: land on the first book, a design on the second', () => {
  const n = { name: 'Lampwick', pp: { ...book(200), cr: 9 } };
  let say = save(n); assert.equal(n.pp.cr, 10); assert.equal(say.length, 1); assert.match(say[0], /^200 stamps in your passport: a land credit for the map\. The first twenty pages have paid all their land/);
  Object.assign(n.pp, book(219)); assert.deepEqual(save(n), []); assert.equal(n.pp.cr, 10);
  Object.assign(n.pp, book(220)); say = save(n); assert.equal(n.pp.cr, 11); assert.equal(say.length, 1); assert.match(say[0], /^220 stamps in your passport: the Hot-air balloon device for the passport is yours/);
  W.c.__n = n; assert.equal(run('ppCredits(__n)'), 10, 'no land for the second book'); assert.equal(run('landEarned(__n)'), 17); assert.deepEqual(J('UNLOCK_SOURCES.flatMap(s=>/PP_GIFTS/.test(String(s.earned))?s.earned(__n):[])'), ['pk-balloon']);
  Object.assign(n.pp, book(150)); assert.deepEqual(save(n), []); assert.equal(n.pp.cr, 11, 'a stamp taken out takes nothing back');
  const m = { name: 'Quick', pp: { ...book(400), cr: 8 } }; say = save(m); assert.equal(m.pp.cr, 20); assert.equal(say.length, 2, 'both are said when both are due'); assert.match(say[0], /^200 stamps in your passport: 2 land credits/); assert.match(say[1], /^400 stamps .*the Night sky UV mark for the passport are yours.* the book is full\.$/);
  W.c.__n = m; assert.deepEqual(J('UNLOCK_SOURCES.flatMap(s=>/PP_GIFTS/.test(String(s.earned))?s.earned(__n):[])'), GIFTS);
  assert.match(run(`UNLOCK_SOURCES.map(s=>{try{return s.how('pg-metro')}catch(e){return ''}}).find(Boolean)`), /^Collect 380 entry stamps/); assert.deepEqual(J(`czProg('pg-metro',{pp:{v:{a:1,b:1}}})`).txt, '2 of 380 entry stamps');
});

test('fifteen designs: five free, ten earned, and no passport changes by itself', () => {
  assert.equal(new Set(NEW).size, 15); assert.equal(GIFTS.length, (400 - 200) / 20);
  const U = J('UNLOCKS'); for (const id of NEW) { assert.ok(U[id] && U[id].n && U[id].k, id); assert.equal(U[id].src, FREE.includes(id) ? 'free' : 'pages', id); assert.equal((all.match(new RegExp(`'${id}':\\{k:'`, 'g')) || []).length, 1, id + ' is in the catalogue once'); }
  /* what a passport nobody designed is picked from (ppDefault): its lists of free colours, prints and inks are as they were */
  assert.deepEqual(NEW.filter(id => U[id].src === 'free' && /^(ppcol|pppat|ppink)$/.test(U[id].k)), []);
});

test('each is drawn, within its frame', () => {
  const ok = (s, w) => { assert.ok(s && s.length > 40, w); assert.ok(!/NaN|undefined|Infinity/.test(s), w); const o = (s.match(/<(?!\/)[a-zA-Z]+[^>]*[^/]>/g) || []).length, z = (s.match(/<\//g) || []).length; assert.equal(o, z, w + ': every element is closed'); };
  const xy = d => { const o = []; let x = 0, y = 0, c = '', a = []; for (const t of d.match(/[a-zA-Z]|-?[\d.]+/g)) { if (/[a-zA-Z]/.test(t)) { c = t; a = []; if (/[zZ]/.test(t)) continue; } else { a.push(+t); const n = { h: 1, v: 1, m: 2, l: 2, t: 2, q: 4, s: 4, c: 6, a: 7 }[c.toLowerCase()]; if (a.length === n) { const r = c === c.toLowerCase(), k = c.toLowerCase(); x = k === 'v' ? x : (r ? x : 0) + a[k === 'h' ? 0 : n - 2]; y = k === 'h' ? y : (r ? y : 0) + a[n - 1]; o.push([x, y]); a = []; } } } return o; };
  for (const id of ['px-herring', 'px-quilt']) ok(run(`ppTexture('${id}','q').join('')`), id);
  for (const id of ['po-rope', 'po-mapframe']) { const s = run(`ppOrnament('${id}','#fff')`); ok(s, id); for (const [, d] of s.matchAll(/ d="([^"]+)"/g)) assert.ok(xy(d).every(([x, y]) => x >= 8 && x <= 292 && y >= 8 && y <= 412), id + ' is on the cover'); }
  for (const id of ['pg-routes', 'pg-metro']) ok(run(`ppPagePattern('${id}','#888')`), id);
  for (const id of ['pk-loco', 'pk-balloon']) { const s = run(`ppIconSVG('${id}','#888')`); ok(s, id); for (const [, d] of s.matchAll(/ d="([^"]+)"/g)) assert.ok(xy(d).every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100), id); }
  for (const i of [1, 2, 21, 42]) ok(run(`PP_UVART['pu-stars']({name:'A'},${i},rng(${i}))`), 'pu-stars ' + i);
  assert.ok(run(`ppFoil('pf-verdigris','q')[0]`).includes('#4f9c86') && run(`ppFoil('pf-verdigris','q')[1]`) === 'url(#q)'); assert.ok(run(`ppDark({tint:'pt-dusk'})&&ppDark({tint:'pt-night'})&&!ppDark({tint:'pt-cream'})`));
  for (const id of ['ps-suitcase', 'ps-airmail', 'ps-compass']) { const q = J(`PP_SHX['${id}'](61,33)`); assert.ok(xy(q.outline).every(([x, y]) => x >= 2 && x <= 120 && y >= 0 && y <= 66), id + ' stays on its stamp');
    for (const bd of ['pb-track', 'pb-double']) ok(run(`ppStampBody({sh:'${id}',bd:'${bd}',ink:'pi-blue',ic:'pk-loco',t2:'ADMITTED',nm:'The Most Serene Republic',fn:''},1.79e12,'q',false)`), id + ' ' + bd); }
});

test('the longest name is on the stamp from its first letter to its last', () => {
  const nm = 'The Most Serene Republic', draw = (sh, ic, n = nm) => run(`ppStampBody({sh:'${sh}',bd:'pb-single',ink:'pi-blue',ic:'${ic}',t2:'ADMITTED',nm:'${n}',fn:''},1.79e12,'q',false)`);
  /* on a ring: half its length has room for 24 letters of the stamp's own type, each .6 of its size wide */
  for (const sh of ['ps-circle', 'ps-star', 'ps-scallop', 'ps-laurel', 'ps-hoplon', 'ps-tessera', 'ps-truce', 'ps-compass']) { const s = draw(sh, 'pk-loco'), ar = J(`ppStampBody({sh:'${sh}',ask:1,ink:'pi-blue'},0,'q')`).ar, m = /<text font-size="([\d.]+)" font-weight="700" letter-spacing="([\d.]+)"[^>]*><textPath href="#qa"/.exec(s);
    assert.ok(m && 24 * (.6 * m[1] + +m[2]) <= Math.PI * ar + 1, `${sh}: ${m && m[0]} on ${ar}`); assert.ok(+m[1] > 3, sh + ' can still be read'); }
  /* a name of ordinary length is as it was */
  assert.match(draw('ps-circle', '', 'Lampwick'), /font-size="7\.4" font-weight="700" letter-spacing="\.6"|font-size="7\.4" font-weight="700" letter-spacing="0\.6"/);
  /* on a line: right of the device and within the edge */
  for (const sh of ['ps-suitcase', 'ps-airmail']) for (const [ic, l] of [['pk-loco', 38], ['', 11]]) { const m = /<text x="([\d.]+)" y="21"[^>]*font-size="([\d.]+)"/.exec(draw(sh, ic)), w = 24 * (.6 * m[2] + .5) / 2; assert.ok(+m[1] - w >= l - 1 && +m[1] + w <= 112, `${sh} ${ic}: ${m[1]} ± ${w}`); }
});

test('the new pages have ten scenes of their own', () => {
  const V = J('PP_VIG'), V2 = J('PP_VIG2'); assert.equal(V2.length, 10); assert.equal(new Set(V.concat(V2)).size, 20);
  for (const [i, d] of V2.entries()) { assert.ok(/^M[-\d.,MLHVQTACZqamhvz\s]+$/.test(d), 'scene ' + i); for (const m of d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+m[1] >= 0 && +m[1] <= 120 && +m[2] >= 0 && +m[2] <= 60, `scene ${i}: ${m[0]}`); }
  const n = { name: 'Lampwick', flag: { c: ['#c0392b', '#f1c40f', '#2c3e50'] } }; W.c.__n = n; W.c.__d = { c: { emb: 'pe-laurel' }, g: { tint: 'pt-cream', pat: 'pg-metro', wm: 'none', num: 'roman' }, l: [] };
  try { assert.ok(run('ppPageSVG(__n,__d,24,[],{},{})').includes(V2[4])); assert.ok(run('ppPageSVG(__n,__d,4,[],{},{})').includes(V[4])); } catch (e) { if (!/is not defined/.test(e.message)) throw e; assert.fail(e.message); }
});
