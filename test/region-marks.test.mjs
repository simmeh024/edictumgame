// Region marks (docs/region-marks.md): what a nation's steps put on its region's map. The rules
// (functions/region-marks-core.js), and how a page reads, draws and tells of a region's marks
// (game/parts/js/2026-12-27-region-marks.js).   node --test test/region-marks.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as K from '../functions/region-marks-core.js';
import * as C from '../functions/server-steps-core.js';
import { MARKS, MARK_NEAR } from './lib-server-pages.mjs';

const plain = v => JSON.parse(JSON.stringify(v)), who = { uid: 'uA', reg: 'meridian', name: 'Wholeland' };
const placed = (o = {}) => { const st = C.stClean(null, 5); Object.assign(st.d, { a1: 5, a2: 5, a3: 5 }); st.c.testMark = { c: 40, r: 'meridian', t: 7, ...o }; return st; };

test('a step with a mark needs a place for it', () => {
  assert.equal(C.stRulesErr(MARKS), '');
  for (const f of [r => { r.steps.a3.use.kind = 'track'; }, r => { delete r.steps.a3.use; }, r => { r.steps.a3.mark = 2; }, r => { r.steps.a3.mark = 'move'; }]) { const r = plain(MARKS); f(r); assert.match(C.stRulesErr(r), /has a mark but no place/); }
});
test('a hex it may stand on, as far as the server knows the map', () => {
  const land = new Uint8Array(100).fill(1, 20), why = (c, o = {}) => K.mkSpotWhy({ c, land, id: 'me', ...o });
  assert.deepEqual([why(40), why(5), why(100), why(-1), why('4'), why(40, { land: null })], ['', 'map', 'map', 'map', 'map', 'map']);
  assert.equal(why(5, { made: new Set([5]) }), '', 'land a nation made is land'); assert.equal(why(40, { cities: new Set([40]) }), 'city');
  assert.equal(why(40, { marks: { other: { c: 40 } } }), 'mark'); assert.equal(why(40, { marks: { me: { c: 40 }, x: null } }), '', 'its own mark is not in its way');
});
test('what stands is what the nation finished and placed, with the pack’s words for it', () => {
  const st = placed(), id = K.mkId('uA', 5, 'testMark'), w = K.mkWant(MARKS, MARK_NEAR, st, who);
  assert.deepEqual(Object.keys(w), [id]); assert.deepEqual({ ...w[id].m, w: null }, { k: 'testMark', u: 'uA', f: 5, nm: 'Wholeland', c: 40, t: 7, w: null }); assert.equal(w[id].m.w.n, 'The Test Mark');
  assert.deepEqual(K.mkWant(MARKS, {}, st, who)[id].m.w, undefined, 'a pack without words for it says nothing');
  assert.deepEqual(K.mkWant(MARKS, MARK_NEAR, st, { ...who, reg: 'frostmarch' }), {}, 'nothing in a region it does not stand in');
  st.c.testStay = { c: 41, r: 'meridian', t: 9, s: 'ring', nm: 'Tall Thing' }; st.k.a4 = 2;
  const m = K.mkWant(MARKS, MARK_NEAR, st, who)[K.mkId('uA', 5, 'testStay')].m; assert.deepEqual([m.st, m.v], [1, { n: 2, s: 'ring', nm: 'Tall Thing' }]);
  assert.deepEqual(m.w.a.d.map(x => x[0]), ['M0 0h1', 'M0 1h1', 'M9 9h9'], 'its first two parts, and its own shape'); assert.ok(!('by' in m.w.a)); assert.ok(m.w.a.d.every(x => x.length === 2));
});
test('a region’s document: brought up to date, and written only when it changed', () => {
  const st = placed(), want = K.mkWant(MARKS, MARK_NEAR, st, who), id = Object.keys(want)[0], other = { k: 'testMark', u: 'uB', f: 1, c: 50 };
  let r = K.mkPut({ b: other }, want, 'uA'); assert.equal(r.changed, true); assert.deepEqual(Object.keys(r.m), ['b', id]);
  assert.equal(K.mkPut(r.m, want, 'uA').changed, false); r.m[id].x = 12; const again = K.mkPut(r.m, K.mkWant(MARKS, MARK_NEAR, st, { ...who, name: 'Newname' }), 'uA'); assert.deepEqual([again.changed, again.m[id].nm, again.m[id].x], [true, 'Newname', 12], 'what others left there stays');
  assert.deepEqual(K.mkPut(r.m, {}, 'uA').m, { b: other }, 'a mark goes with its nation');
  const stays = { s: { k: 'testStay', u: 'uA', f: 5, c: 41, st: 1, nm: 'Wholeland' }, b: other }; assert.equal(K.mkPut(stays, {}, 'uA').changed, false, 'one that stays does not');
  const g = K.mkGone({ ...stays, t: { k: 'testMark', u: 'uA', c: 3 } }, 'uA', 'k1'); assert.deepEqual(g, { b: other, 'gone-k1-0': { ...stays.s, u: '' } }); assert.equal(K.mkGone({ b: other }, 'uA', 'k'), null);
  const full = Object.fromEntries(Array.from({ length: K.MK_MAX }, (_, i) => ['m' + i, other])); assert.equal(K.mkPut(full, want, 'uA').changed, false, 'a region has room for so many');
  const land = new Uint8Array(9).fill(1); assert.equal(K.mkSpotWhy({ c: 5, land, marks: full, id: 'new' }), 'full'); assert.equal(K.mkSpotWhy({ c: 5, land, marks: full, id: 'm3' }), '', 'one that is there may move');
});

test('marks that say the same share one text, so a full region fits in its document', () => {
  const big = i => ({ n: 'Mark ' + i, a: { d: [['M0 0h1' + ' '.repeat(5700), {}]] } }), marks = Object.fromEntries(Array.from({ length: K.MK_MAX }, (_, i) => ['u'.repeat(28) + i, { k: 'testMark', u: 'u'.repeat(28), f: 1.7e12, nm: 'N'.repeat(80), c: i, t: 1.7e12, v: { n: 12, s: 'lighthouse', nm: 'n'.repeat(60) }, x: { n: 999 }, w: big(i % 75) }]));
  const d = K.mkPack(marks); assert.equal(Object.keys(d.w).length, 75); assert.ok(K.mkFits(d), 'every text there is'); assert.ok(!K.mkFits(marks), 'each with its own would not'); assert.deepEqual(K.mkOpen(d.m, d.w), marks);
  assert.deepEqual(K.mkOpen({ a: { k: 'x', w: '{"n":1}' }, b: { k: 'x', w: 'gone' }, c: { k: 'x' } }, d.w), { a: { k: 'x', w: { n: 1 } }, b: { k: 'x' }, c: { k: 'x' } }); assert.deepEqual(K.mkOpen(undefined, undefined), {});
});

/* ── the page ── */
const src = readFileSync(new URL('../game/parts/js/2026-12-27-region-marks.js', import.meta.url), 'utf8');
function page(doc) {
  const calls = [], g = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push([k, ...a]); }, set: (t, k, v) => { calls.push(['=' + String(k), v]); return true; } });
  const box = { console, calls, g, gets: [], every: [], clock: { now: 1e12 }, doc, redrawn: 0, S: { mode: 'world', view: 'map', nation: { founded: 5 }, world: {} }, REG: { id: 'meridian' }, HIDN: { w: {} }, DORM: { w: {} } };
  vm.createContext(box);
  vm.runInContext(`class Path2D{constructor(d){this.d=d;}} const window={addEventListener(){}},document={hidden:false},setInterval=(f,ms)=>{every.push([f,ms]);return 0;},setTimeout=()=>0,Date={now:()=>clock.now};
    const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),MAP={COLS:10,ROWS:10,T:new Uint8Array(100).fill(2)},SX_HOOK=/^[a-z][A-Za-z0-9]{0,15}$/,HEX_R=1,MAP_FONT='sans',DAY=864e5;
    const MAP_LAYERS=[],MAP_TIP=[],MAP_PANEL=[],esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),fmtDate=t=>'day '+t,redrawMaps=()=>{redrawn++;},quietRender=()=>{},myId=()=>'uA';
    const wr3Cols=()=>({ink:'#000',sheet:'#fff'}),monDark=()=>false,monLabel=(g,t)=>calls.push(['label',t]),cityState=()=>({byCell:new Map([[12,1]])}),rsmMod=()=>null,rsmTry=f=>f();
    const territory=()=>({byId:{uA:0,uB:1,uG:2},owner:new Array(100).fill(0)});let citySpotProblem=c=>'';
    S.db={doc:p=>({get:async()=>{gets.push(p);if(doc==='fail')throw new Error('no');if(doc==='hang')return new Promise(()=>{});return {exists:!!doc,data:()=>doc};}})};
    ${src}\nthis.T={MKS,mkLoad,mkRead,mkAll,mkAt,mkOf,mkCard,mkSpotProblem,MAP_LAYERS,MAP_TIP,MAP_PANEL,spot:c=>citySpotProblem(c)};`, box);
  return box;
}
const settle = () => new Promise(ok => setTimeout(ok, 5));
/* as the server keeps it: the words and the drawing are one text */
const mark = (o = {}) => { const m = { k: 'testMark', u: 'uB', f: 1, nm: 'Neighbour <b>', c: 40, t: 7, v: { n: 2, nm: 'Tall Thing' }, w: { n: '{NAME} of {NATION}', e: 'Part {N}', t: 'Here since {DATE}.', a: { k: 1, d: [['M0 0h10', { f: ['#111111', '#eeeeee'] }], ['M0 0h5', { s: '#222', w: 3 }]] } }, ...o }; return { ...m, w: JSON.stringify(m.w) }; };
test('a page reads its region’s marks once in a while, and leaves out what it does not know', async () => {
  const p = page({ m: { a: mark(), b: { k: 'bad hook', u: 'x', c: 1 }, c: mark({ c: 1000 }), d: 7, g: { ...mark({ c: 13, u: 'uG' }), w: '{broken' }, e: mark({ u: 5 }) } }), T = p.T;
  T.mkLoad(); T.mkLoad(); await settle(); assert.deepEqual(p.gets, ['regionMarks/meridian'], 'once'); T.mkLoad(); assert.equal(p.gets.length, 1);
  assert.deepEqual(plain(T.mkAll().map(x => [x.id, x.w.n])), [['a', '{NAME} of {NATION}'], ['g', '']]); assert.equal(p.redrawn, 1); assert.equal(T.mkAt(40).id, 'a'); assert.equal(T.mkAt(41), null); assert.equal(T.mkOf('testMark', 'uB').length, 1); assert.equal(T.mkOf('testMark', 'uA').length, 0);
  T.mkLoad(true); await settle(); assert.equal(p.gets.length, 2); assert.equal(p.redrawn, 1, 'the same again draws nothing');
  p.REG.id = 'frostmarch'; assert.equal(T.mkAll().length, 0, 'another region’s are not this one’s'); T.mkLoad(); await settle(); assert.equal(p.gets[2], 'regionMarks/frostmarch');
  const q = page('fail'); q.T.mkLoad(); await settle(); assert.deepEqual(plain(q.T.mkAll()), []); q.T.mkLoad(); assert.equal(q.gets.length, 1, 'a failed read is not asked again at once');
});
test('a slow device still gets them: the page looks again until it knows its region, and soon after a read that failed', async () => {
  const p = page({ m: { a: mark() } }), db = p.S.db, tick = async (q, ms) => { q.clock.now += ms; for (const [f, e] of q.every) if (e <= 5000) f(); await settle(); };
  p.S.db = null; p.T.mkLoad(); await tick(p, 5000); assert.equal(p.gets.length, 0, 'not signed in yet'); p.S.db = db; await tick(p, 5000); assert.equal(p.T.mkAll().length, 1, 'there within seconds');
  await tick(p, 5000); await tick(p, 14 * 60e3); assert.equal(p.gets.length, 1, 'and then left alone'); await tick(p, 60e3); assert.equal(p.gets.length, 2, 'for a quarter of an hour');
  for (const how of ['fail', 'hang']) {
    const q = page(how); q.T.mkLoad(); await settle(); await tick(q, 5000); assert.equal(q.gets.length, 1, how); q.doc = { m: { a: mark() } }; await tick(q, 60e3); assert.equal(q.gets.length, 2, how); assert.equal(q.T.mkAll().length, 1, how);
  }
});
test('marks that share a text are read by its key, and share the drawing', async () => {
  const one = mark(), p = page({ m: { a: { ...one, w: 'k1' }, b: { ...one, c: 41, w: 'k1' }, c: { ...one, c: 42, w: 'none' } }, w: { k1: one.w } }); p.T.mkLoad(); await settle();
  const [a, b, c] = p.T.mkAll(); assert.deepEqual([a.w.n, b.w.n, c.w.n], ['{NAME} of {NATION}', '{NAME} of {NATION}', '']); assert.ok(a.a); assert.equal(a.a, b.a); assert.equal(c.a, null);
});
test('a mark goes with its nation, unless it stays', async () => {
  const p = page({ m: { a: mark(), s: mark({ st: 1, c: 41 }) } }); p.T.mkLoad(); await settle(); assert.equal(p.T.mkAll().length, 2);
  p.S.world.uB = { founded: 1 }; assert.equal(p.T.mkAll().length, 2); p.S.world.uB = { founded: 9 }; assert.deepEqual(plain(p.T.mkAll().map(x => x.id)), ['s']);
});
test('its drawing, its name and its card are the document’s own, made safe', async () => {
  const p = page({ m: { a: mark(), x: mark({ c: 12, w: { n: 'Plain', a: { d: [['M0 0 url(x)', { f: '#111' }], ['M1 1h1', { f: 'red;x' }]] } } }) } }); p.T.mkLoad(); await settle();
  const M = s => ({ T: {}, g: p.g, s, scr: () => [50, 50], off: () => false }); p.T.MAP_LAYERS[0].draw(M(20));
  assert.equal(p.calls.filter(c => c[0] === 'fill').length, 1, 'a colour that is none is not used'); assert.equal(p.calls.filter(c => c[0] === 'stroke').length, 1); assert.ok(p.calls.some(c => c[0] === '=fillStyle' && c[1] === '#111111'), 'the light one'); assert.deepEqual(plain(p.calls.filter(c => c[0] === 'label').map(c => c[1])), ['Tall Thing of Neighbour <b>', 'Plain']);
  p.calls.length = 0; p.T.MAP_LAYERS[0].draw(M(5)); assert.ok(!p.calls.some(c => c[0] === 'label'), 'no name from far away'); assert.ok(!p.calls.some(c => c[0].startsWith('=') && /url/.test(String(c[1]))));
  assert.equal(p.T.MAP_TIP[0]({ kind: 'main', cell: 40 }), 'Tall Thing of Neighbour <b>'); assert.equal(p.T.MAP_TIP[0]({ kind: 'main', cell: 12 }), 'Plain, Neighbour <b>'); assert.equal(p.T.MAP_TIP[0]({ kind: 'mini', cell: 40 }), null);
  const c = p.T.MAP_PANEL[0]({ cell: 40 }); assert.match(c, /Part 2/); assert.match(c, /Here since day 7\./); assert.match(c, /Neighbour &#60;b&#62;/); assert.ok(!c.includes('<b>Neighbour')); assert.equal(p.T.MAP_PANEL[0]({ cell: 41 }), '');
});
test('where a nation may place one, and where nothing else is built', async () => {
  const p = page({ m: { a: mark({ w: { n: 'X', no: 'Leave {NATION} its place.' } }), b: mark({ c: 41 }) } }); p.T.mkLoad(); await settle();
  assert.deepEqual([p.T.mkSpotProblem(50), p.T.mkSpotProblem(-1), p.T.mkSpotProblem(12), p.T.mkSpotProblem(40)], ['', 'It must stand on land.', 'It cannot stand on a city.', 'Something stands on that hex already.']);
  assert.deepEqual([p.T.spot(40), p.T.spot(41), p.T.spot(50)], ['Leave Neighbour <b> its place.', '', '']);
});
