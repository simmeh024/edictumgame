// Region marks, part two (docs/region-marks.md): others add to a mark, a look and a name asked first, a time for the whole
// region, and the list of what stays. The rules (functions/region-marks-core.js, server-steps-core.js) and the page
// (game/parts/js/2026-12-27-region-times.js).   node --test test/region-times.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as K from '../functions/region-marks-core.js';
import * as C from '../functions/server-steps-core.js';
import { TIMES, TIME_NEAR } from './lib-server-pages.mjs';

const plain = v => JSON.parse(JSON.stringify(v)), DAY = 864e5;

test('the pack’s rules for them are looked at', () => {
  assert.equal(C.stRulesErr(TIMES), '');
  for (const f of [r => { r.a3.adds.at = [[3, 1], [2, 2]]; }, r => { r.a3.adds.to = 'not a hook'; }, r => { delete r.a3.adds.days; }, r => { r.a4.adds = r.a3.adds; }, r => { r.a4.use.sh = []; }, r => { r.a4.use.sh = ['Ring']; }, r => { r.a4.use.nm = [5, 3]; }, r => { delete r.a4.use.early; },
    r => { delete r.b2.use.over; }, r => { r.a3.use.over = 5; }, r => { delete r.b2.fx; }, r => { r.b2.use.sh = ['ring']; }, r => { r.b2.use.over = 31 * DAY; }]) { const r = plain(TIMES); f(r.steps); assert.notEqual(C.stRulesErr(r), '', String(f)); }
});
test('what others added gives its figure, step by step', () => {
  const st = C.stClean({ f: 5, d: { a1: 1, a2: 1, a3: 1 }, x: { a3: 2, zz: 4 }, c: { testMark: { c: 1, r: 'meridian' } } }, 5); assert.deepEqual(st.x, { a3: 2 });
  assert.equal(C.stMark(TIMES, st).f.cheer, 1); st.x.a3 = 7; assert.equal(C.stMark(TIMES, st).f.cheer, 2); st.x.a3 = 1; assert.ok(!('cheer' in C.stMark(TIMES, st).f)); assert.deepEqual([0, 1, 2, 3, 99].map(n => C.stAdds(TIMES.steps.a3, n)), [0, 0, 1, 2, 2]);
  assert.equal(C.stView(TIMES, st, 9).x.a3, 1, 'and its page is told how many');
});
test('one that asks its place first does not begin without it', () => {
  const st = C.stClean(null, 5); for (const id of ['a1', 'a2', 'a3']) st.d[id] = 1; st.m.a4 = [5, 5, 5];
  assert.equal(C.stStart(TIMES, st, 'a4', 1e6, 9), 'place'); st.c.testStay = { c: 3, r: 'meridian', t: 1 }; assert.equal(C.stStart(TIMES, st, 'a4', 1e6, 9), '');
});
test('a look and a name', () => {
  const u = TIMES.steps.a4.use, w = (c, bad) => K.mkWhole(u, c, bad);
  assert.deepEqual(w({ s: 'ring', nm: '  The  <Tall> One ' }), { s: 'ring', nm: 'The Tall One' }); assert.deepEqual(w({ nm: 'The Tall One' }), { why: 'look' }); assert.deepEqual(w({ s: 'cube', nm: 'The Tall One' }), { why: 'look' });
  for (const nm of ['ab', '', undefined, 5, 'x'.repeat(21)]) assert.deepEqual(w({ s: 'star', nm }), { why: 'name' }); assert.deepEqual(w({ s: 'star', nm: 'Not Nice' }, x => x === 'Not Nice'), { why: 'words' }); assert.deepEqual(K.mkWhole({}, { s: 'ring' }), {}, 'nothing is asked, nothing is kept');
});
test('a time for the whole region: one at a time, and the last few are kept', () => {
  const o = { k: 'testSky', uid: 'uA', f: 5, name: 'Wholeland', reg: 'meridian', over: DAY, v: 2, w: TIME_NEAR.testSky.m }; let r = K.mkSpan(undefined, o, 1000);
  assert.deepEqual(r.p, { a: 1000, b: 1000 + DAY, r: 'meridian' }); assert.deepEqual({ ...r.l[0], w: 0 }, { k: 'testSky', u: 'uA', f: 5, nm: 'Wholeland', a: 1000, b: 1000 + DAY, v: 2, w: 0 });
  assert.deepEqual(K.mkSpan(r.l, { ...o, uid: 'uB' }, 1000 + DAY / 2), { why: 'over', until: 1000 + DAY }); let l = r.l; for (let i = 1; i < 7; i++) l = K.mkSpan(l, o, 1000 + i * DAY).l; assert.equal(l.length, K.SPAN_KEEP); assert.ok(l[0].a > l[1].a);
});
test('the list of what stays has it once something stands, without the drawing', () => {
  const st = C.stClean(null, 5); for (const id of ['a1', 'a2', 'a3']) st.d[id] = 1; st.c.testMark = { c: 40, r: 'meridian', t: 7 }; st.c.testStay = { c: 41, r: 'meridian', t: 9, s: 'ring', nm: 'Tall Thing' };
  const want = () => K.mkWant(TIMES, TIME_NEAR, st, { uid: 'uA', reg: 'meridian', name: 'Wholeland' }); assert.deepEqual(K.mkListed(want(), 'meridian'), {}, 'not before its first part');
  st.k.a4 = 1; const l = K.mkListed(want(), 'meridian'), [m] = Object.values(l); assert.equal(Object.keys(l).length, 1); assert.deepEqual([m.m.r, m.m.v, m.m.w.l.h, m.m.w.a], ['meridian', { n: 1, s: 'ring', nm: 'Tall Thing' }, 'What stands', undefined]);
});
test('a line of a book', () => {
  const l = JSON.parse(K.mkLine({ name: 'Far <b>', flag: { p: 'x' } }, 'frostmarch', 9)); assert.deepEqual(l, { nm: 'Far b', r: 'frostmarch', t: 9, f: { p: 'x' } }); assert.ok(!('f' in JSON.parse(K.mkLine({ name: 'F', flag: { p: 'x'.repeat(3000) } }, 'r', 9))));
});

/* ── the page ── */
const src = ['region-marks', 'region-times'].map(f => readFileSync(new URL(`../game/parts/js/2026-12-27-${f}.js`, import.meta.url), 'utf8')).join('\n');
function page(doc, answer = async () => ({})) {
  const box = { console, doc, docs: {}, drawn: [], asked: [], answer, toasts: [], events: {}, later: [], now: 1e12, S: { mode: 'world', view: 'map', uid: 'uA', nation: { founded: 5, sx: { f: {} } }, world: {} }, REG: { id: 'meridian', name: 'Meridian' }, HIDN: { w: {} }, DORM: { w: {} }, terr: { byId: { uA: 0, uB: 1 }, owner: new Array(100).fill(1), list: [{ cap: 5 }, { cap: 6 }] } };
  vm.createContext(box);
  vm.runInContext(`class Path2D{constructor(d){this.d=d;}} class Event{constructor(t){this.type=t;}} const window={addEventListener(){},dispatchEvent(){}},document={hidden:false,addEventListener:(t,f)=>{events[t]=f;},createElement:()=>({getContext:()=>({createLinearGradient:()=>({addColorStop(){}}),fillRect(){},clearRect(){},drawImage:(...d)=>{drawn.push(d.slice(1));}})})},setInterval=()=>0,setTimeout=(f,ms)=>{later.push([f,ms]);return 0;},clearTimeout=()=>{};
    const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),MAP={COLS:10,ROWS:10,T:new Uint8Array(100).fill(2)},SX_HOOK=/^[a-z][A-Za-z0-9]{0,15}$/,HEX_R=1,HEX_W=1.7,MAP_FONT='sans',DAY=864e5,OBS=null,PV=null,SXS={busy:''},cityMemo={k:1};
    const MAP_LAYERS=[],MAP_TIP=[],MAP_PANEL=[],MFX_LAYERS=[],MAP_LEGEND=[],DISPATCH_SOURCES=[],UNLOCK_SOURCES=[],UNLOCKS={},VIEWS_EXT={world:()=>'<header></header><div class="wr-grid"></div>'},esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),fmtDate=t=>'day '+t,fmtDur=t=>t+' ms',fmt0=String;
    const redrawMaps=()=>{},quietRender=()=>{},updateMapPanel=()=>{},myId=()=>'uA',wr3Cols=()=>({}),monDark=()=>false,monLabel=()=>{},cityState=()=>({byCell:new Map()}),rsmMod=()=>null,rsmTry=f=>f(),territory=()=>terr,spsNow=()=>now,flagSVG=()=>'<svg></svg>',REG_BY_ID={meridian:{name:'Meridian'},frostmarch:{name:'Frostmarch'}};
    const sxN=(n,h)=>n&&n.sx&&n.sx.f&&n.sx.f[h]||0,sxC=()=>0,sxW=(n,h)=>n&&n.sx&&n.sx.w&&n.sx.w[h]||{},alErrText=e=>e.message,toast=t=>toasts.push(t),alReq=async d=>{asked.push(JSON.parse(JSON.stringify(d)));return answer(d);},spsDo=async(k,d)=>{asked.push({k,...d});},obsRegionBtn=()=>'',landName=()=>'';
    let citySpotProblem=()=>'',cabSpotWhy=()=>'',rsSiteWhy=()=>'',cxMood=ct=>({v:60,parts:[[5,'Seat']]}),czTitle=n=>'plain';
    S.db={doc:p=>({get:async()=>({exists:true,data:()=>p==='regionMarks/_all'?docs.all:doc})})};
    ${src}\nthis.T={MKS,MKTM,mkBands,mkLoad,mkAll,mkAt,mkTime,mkCard,mkFar,mkHomeward,mkAllLoad,mkTitles,DISPATCH_SOURCES,UNLOCK_SOURCES,UNLOCKS,MFX_LAYERS,VIEWS_EXT,mood:ct=>cxMood(ct),title:n=>czTitle(n),keeps:c=>[cabSpotWhy(c),rsSiteWhy({},0,c),citySpotProblem(c)]};`, box);
  return box;
}
const settle = () => new Promise(ok => setTimeout(ok, 5));
const X = { one: '1 leaf', many: '{N} leaves', none: 'No leaf yet', b: 'Add a leaf', has: 'Yours since {DATE}.', o: 'Open', shut: 'Close', done: 'Added.', at: [[10, 1], [25, 2], [50, 3], [100, 4]] };
const mark = (o = {}, w = { n: 'The Test Mark', x: X }) => ({ k: 'testMark', u: 'uB', f: 1, nm: 'Neighbour', c: 40, t: 7, x: { n: 12 }, ...o, w: JSON.stringify(w) });
const time = (o = {}) => ({ k: 'testSky', u: 'uB', nm: 'Neighbour', a: 1e12 - 5, b: 1e12 + DAY, v: 2, w: JSON.stringify({ n: 'A good day', h: '{NATION} lights {REGION}', b: 'It lasts a day.' }), ...o });
test('a time lifts the mood of every city while it lasts, and the Dispatch has a line', async () => {
  const p = page({ m: {}, s: [time(), { k: 'bad hook', a: 1, b: 2 }, 7] }), T = p.T, ct = { fn: { npc: true } }; assert.equal(T.mood(ct).v, 60); T.mkLoad(); await settle();
  assert.equal(T.MKS.s.length, 1); const m = T.mood(ct); assert.deepEqual([m.v, plain(m.parts.at(-1))], [62, [2, 'A good day']]); assert.ok(T.MFX_LAYERS[0].busy({ kind: 'main' }, false)); assert.ok(!T.MFX_LAYERS[0].busy({ kind: 'main' }, true), 'still for those who want no motion');
  const [d] = T.DISPATCH_SOURCES[0]({ from: 1e12 - 1000, to: 1e12, reg: 'meridian' }); assert.deepEqual([d.h, d.b], ['Neighbour lights Meridian', 'It lasts a day.']); assert.equal(T.DISPATCH_SOURCES[0]({ from: 1e12, to: 2e12 }).length, 0); assert.equal(T.DISPATCH_SOURCES[0]({ from: 0, to: 2e12, reg: 'frostmarch' }).length, 0);
  p.now = 1e12 + DAY; assert.equal(T.mkTime(), null); assert.equal(T.mood(ct).v, 60, 'over'); assert.ok(!T.MFX_LAYERS[0].busy({ kind: 'main' }, false));
});
test('its bands meet where the map goes on past its edge', () => {
  const p = page({}); for (const t of [0, 7, 61]) {
    p.drawn.length = 0; assert.ok(p.T.mkBands({ c: ['#ff0000', '#00ff00'] }, t, true)); assert.equal(p.drawn.length % 2, 0); const n = p.drawn.length / 2; assert.ok(n > 50);
    /* the step from the last strip to the first is no larger than between two that lie side by side */
    for (const L of [p.drawn.slice(0, n), p.drawn.slice(n)]) { const d = (a, b) => Math.max(Math.abs(a[1] - b[1]), Math.abs(a[3] - b[3])), most = Math.max(...L.slice(1).map((x, i) => d(x, L[i]))); assert.ok(d(L[n - 1], L[0]) <= most * 1.001, `${d(L[n - 1], L[0])} at the edge, ${most} elsewhere`); }
  }
});
test('a nation’s own marks lift the mood of its cities alone', () => {
  const T = page({}).T, fn = { sx: { f: { cheer: 4, cheer2: 3 }, w: { cheer: { n: 'The mark' } } } }; const m = T.mood({ fn }); assert.equal(m.v, 67); assert.deepEqual(plain(m.parts.slice(1)), [[4, 'The mark'], [3, 'A mark on the map']]); assert.equal(T.mood({ fn: {} }).v, 60);
});
test('a mark whose hex was taken is shown at its nation’s capital, and its own page says so to the server', async () => {
  const p = page({ m: { a: mark({ u: 'uA', f: 5 }), b: mark({ c: 41 }), s: mark({ u: 'uA', f: 5, c: 42, st: 1 }), z: mark({ u: 'uZ', c: 43 }) } }), T = p.T; T.mkLoad(); await settle();
  assert.deepEqual(plain(T.mkAll().map(x => [x.id, x.c])), [['a', 5], ['b', 41], ['s', 42]], 'one of a nation no longer there is not shown on another’s land'); T.mkHomeward(); T.mkHomeward(); assert.deepEqual(plain(p.asked), [{ k: 'home', h: 'testMark' }], 'once');
});
test('what others added: how many, one’s own once, and the book', async () => {
  const lines = [{ nm: 'Far <b>', r: 'frostmarch', t: 3 }], p = page({ m: { a: mark() } }, async d => d.op === 'mkAdd' ? { n: 13, t: 99 } : { n: 12, p: 0, of: 1, t: 0, l: lines }), T = p.T; T.mkLoad(); await settle();
  assert.deepEqual([0, 5, 10, 12, 25, 100, 900].map(n => T.mkFar(X, n)), [0, 12.5, 25, 28.3, 50, 100, 100]);
  let h = T.mkCard(T.mkAt(40)); assert.match(h, /12 leaves/); assert.match(h, /Add a leaf/); assert.match(h, /disabled/, 'not before it is known whether one was added'); await settle(); h = T.mkCard(T.mkAt(40)); assert.ok(!/disabled/.test(h)); assert.deepEqual(plain(p.asked), [{ op: 'mkBook', r: 'meridian', id: 'a', p: 0 }], 'asked once');
  const click = d => p.events.click({ target: { closest: () => ({ dataset: d }) } }); click({ act: 'mrk-book', id: 'a' }); h = T.mkCard(T.mkAt(40)); assert.match(h, /Far &#60;b&#62;/); assert.match(h, /Frostmarch/);
  click({ act: 'mrk-add', id: 'a' }); await settle(); assert.deepEqual(plain(p.toasts), ['Added.']); h = T.mkCard(T.mkAt(40)); assert.match(h, /13 leaves/); assert.match(h, /Yours since day 99\./); assert.ok(!/Add a leaf/.test(h));
  const own = page({ m: { a: mark({ u: 'uA', f: 5, c: 5 }) } }); own.T.mkLoad(); await settle(); h = own.T.mkCard(own.T.mkAt(5)); assert.ok(!/Add a leaf/.test(h), 'one’s own takes none of one’s own'); assert.equal(own.asked.length, 0);
  const none = page({ m: { a: mark({}, { n: 'Plain' }) } }); none.T.mkLoad(); await settle(); assert.ok(!/mkb/.test(none.T.mkCard(none.T.mkAt(40))));
});
test('the World page lists what stays, once something does', async () => {
  const p = page({}), T = p.T; p.S.view = 'world'; p.docs.all = {}; T.VIEWS_EXT.world(); await settle(); assert.ok(!/mkl/.test(T.VIEWS_EXT.world()));
  const w = JSON.stringify({ n: '{NAME}', l: { h: 'What stands', e: 'Everywhere', of: 12, d: 'Complete', p: 'Part {N} of 12' } }), st = (r, n, nm) => ({ k: 'testStay', st: 1, r, nm: 'Maker', t: 1, v: { n, nm }, w });
  const f = page({}), db = f.S.db; f.S.view = 'world'; f.S.db = { doc: () => ({ get: async () => { throw new Error('no'); } }) }; f.T.VIEWS_EXT.world(); await settle(); f.S.db = db; f.docs.all = { m: { b: st('frostmarch', 12, 'High') } };
  f.T.VIEWS_EXT.world(); await settle(); assert.ok(!/High/.test(f.T.VIEWS_EXT.world()), 'a read that failed is not tried again at once'); f.T.MKTM.allAt -= 60e3; f.T.VIEWS_EXT.world(); await settle(); assert.match(f.T.VIEWS_EXT.world(), /High/, 'but within a minute');
  const g = page({}), gdb = g.S.db; g.S.view = 'world'; g.S.db = { doc: () => ({ get: () => new Promise(() => {}) }) }; g.T.VIEWS_EXT.world(); g.S.db = gdb; g.docs.all = f.docs.all;
  g.T.VIEWS_EXT.world(); await settle(); assert.ok(!/High/.test(g.T.VIEWS_EXT.world())); for (const [fn, ms] of g.later.splice(0)) if (ms === 60e3) fn(); g.T.VIEWS_EXT.world(); await settle(); assert.match(g.T.VIEWS_EXT.world(), /High/, 'nor does one that never comes back hold it up for long');
  const q = page({}); q.docs.all = { m: { a: st('meridian', 4, 'Low <i>'), b: st('frostmarch', 12, 'High'), c: st('nowhere', 12, 'Lost'), d: { r: 'meridian' } } }; q.S.view = 'world'; q.T.VIEWS_EXT.world(); await settle(); const h = q.T.VIEWS_EXT.world();
  assert.ok(h.indexOf('High') < h.indexOf('Low &#60;i&#62;') && h.indexOf('mkl') < h.indexOf('wr-grid')); assert.match(h, /Complete/); assert.match(h, /Part 4 of 12/); assert.ok(!/Lost/.test(h));
});
test('no city, base or laboratory where a mark keeps its place', async () => {
  const p = page({ m: { a: mark({}, { n: 'X', no: 'Leave {NATION} its place.' }), b: mark({ c: 41 }) } }); p.T.mkLoad(); await settle(); assert.deepEqual(plain(p.T.keeps(40)), Array(3).fill('Leave Neighbour its place.')); assert.deepEqual(plain(p.T.keeps(41)), ['', '', '']);
});
test('a title comes with the nation’s own words, and nobody hears of it before', () => {
  const p = page({}), T = p.T, E = T.UNLOCK_SOURCES[0]; assert.deepEqual(plain(E.earned(p.S.nation)), []); assert.ok(!T.UNLOCKS['t-sx-a']);
  const n = { cz: { t: 't-sx-a' }, sx: { w: { a: { title: 'the Testing' } } } }; assert.equal(T.title(n), 'the Testing'); assert.equal(T.title({ cz: { t: 't-sx-a' } }), '', 'not without the step'); assert.equal(T.title({ cz: { t: 't-x' } }), 'plain'); assert.deepEqual(plain(E.earned(n)), [], 'a neighbour’s is not one’s own'); assert.ok(!T.UNLOCKS['t-sx-a']);
  p.S.nation.sx = n.sx; assert.deepEqual(plain(E.earned(p.S.nation)), ['t-sx-a']); assert.equal(T.UNLOCKS['t-sx-a'].n, 'the Testing');
  /* two steps, two titles: each keeps its own name, whichever came first */
  p.S.nation.sx = { w: { b: { title: 'the Other' }, a: { title: 'the Testing' } } }; assert.deepEqual(plain(E.earned(p.S.nation)), ['t-sx-b', 't-sx-a']); assert.equal(T.title({ ...p.S.nation, cz: { t: 't-sx-b' } }), 'the Other');
});
