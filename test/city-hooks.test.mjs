// The hooks of cities (docs/server-pages.md, Hooks), and how the server makes what a page asks for into a choice
// (functions/step-picks.js). All names here are invented.   node --test test/city-hooks.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../functions/server-steps-core.js';
import { CITY_BLOCKS, cityOf, cityPick, rowPick } from '../functions/step-picks.js';
import { gameSource } from '../game/source.mjs';
import { STEPS } from './lib-server-pages.mjs';

const src = gameSource(), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), part = read('../game/parts/js/2026-12-27-city-hooks.js'), DAY = 864e5, H = 36e5, copy = v => JSON.parse(JSON.stringify(v));

/* ── the server ── */
const RULES = { ...STEPS, steps: { ...STEPS.steps, a1: { ...STEPS.steps.a1, once: { tour: 2 }, fx: { seats: 3 }, use: { every: 180 * DAY, kind: 'city', as: 'seats' } }, a2: { ...STEPS.steps.a2, fx: { busts: 3 }, use: { kind: 'row', as: 'busts', rest: 30 * DAY, gain: { tour: 1 } } }, a3: { ...STEPS.steps.a3, use: { kind: 'flag', as: 'look' }, fx: { look: 1 } } } };
const T0 = Date.UTC(2029, 4, 1), nation = o => ({ founded: T0 - 900 * DAY, reg: 'meridian', cities: [{ id: 'cap', b: [] }, { id: 'two', b: [{}, {}] }, { id: 'three', b: [] }], ...o }), state = d => ({ ...C.stClean(null, 1), f: 1, d });
test('the rules of a pack may ask for these choices, and only well formed', () => {
  assert.equal(C.stRulesErr(RULES), '');
  const bad = (id, o) => C.stRulesErr({ ...RULES, steps: { ...RULES.steps, [id]: { ...RULES.steps[id], ...o } } });
  for (const u of [{ kind: 'row', as: 'busts' }, { kind: 'row', as: 'other', rest: 5 }, { kind: 'row', as: 'busts', rest: 5, gain: { tour: 0 } }, { kind: 'flag', as: 'busts', rest: 5 }, { kind: 'flag', as: 'busts', gain: { tour: 1 } }]) assert.match(bad('a2', { use: u }), /wrong row/, JSON.stringify(u));
  assert.match(bad('a2', { fx: { busts: 13 } }), /wrong row/); for (const once of [{}, { tour: 0 }, { tour: 11 }, { 'x y': 1 }, 5]) assert.match(bad('a1', { once }), /wrong gains/, JSON.stringify(once));
});
test('seats: a city the nation has, and not its first', () => {
  const st = state({ a1: 5 }), n = nation(), pick = (id, m = n) => cityPick(RULES, st, 'a1', { id }, m, 'meridian');
  assert.deepEqual(pick('two'), { p: { id: 'two', r: 'meridian' }, free: true }); assert.equal(pick('cap').why, 'city'); assert.equal(pick('nowhere').why, 'city'); for (const c of [null, 5, {}, { id: 7 }]) assert.equal(cityPick(RULES, st, 'a1', c, n, 'meridian').why, 'choice');
  assert.equal(C.stUse(RULES, st, 'a1', pick('two').p, T0), ''); assert.equal(pick('three').free, false, 'the wait counts while it stands'); assert.equal(C.stUse(RULES, st, 'a1', pick('three').p, T0 + DAY), 'wait');
  assert.equal(pick('three', nation({ cities: [{ id: 'two' }, { id: 'three' }] })).free, true, 'free again once it became the first'); assert.equal(pick('three', nation({ cities: [{ id: 'cap' }, { id: 'three' }] })).free, true, 'or is gone');
  assert.equal(cityPick(RULES, st, 'a1', { id: 'three' }, n, 'frostmarch').free, true, 'or the nation moved to another region');
  assert.equal(pick('three', nation({ cities: [{ id: 'cap' }, { id: 'two', b: Array(CITY_BLOCKS + 1).fill({}) }, { id: 'three' }] })).why, 'full'); assert.equal(pick('three', nation({ cities: [{ id: 'cap' }, { id: 'two', b: Array(CITY_BLOCKS).fill({}) }, { id: 'three' }] })).why, undefined);
  assert.equal(cityOf({ id: 'two', r: 'meridian' }, n, 'meridian').id, 'two'); assert.equal(CITY_BLOCKS, +/const BLK_MAX=(\d+)/.exec(src)[1], 'the game’s own number');
});
test('busts: words that pass the filter, a day of the nation’s own, and a wait for each place', () => {
  const st = state({ a2: 5 }), n = nation(), pick = (c, now = T0) => rowPick(RULES, st, 'a2', { i: 0, t: T0 - 9 * DAY, x: 'We won, somehow.', p: 'lion', ...c }, n, now), put = (c, now) => { const r = pick(c, now); assert.equal(r.why, undefined, r.why); assert.equal(C.stUse(RULES, st, 'a2', r.p, now || T0), ''); return st.c.busts; };
  assert.deepEqual(put({ i: 1, x: '  We   won,\nsomehow. ' }), [null, { t: T0 - 9 * DAY, x: 'We won, somehow.', p: 'lion', at: T0 }, null]);
  assert.equal(pick({ i: 1 }, T0 + 29 * DAY).why, 'wait'); assert.equal(pick({ i: 1 }, T0 + 30 * DAY).why, undefined); assert.equal(pick({ i: 0 }).why, undefined, 'each place waits for itself');
  for (const c of [{ i: 3 }, { i: -1 }, { i: 'a' }, { p: 'No' }, { p: '' }, { x: 5 }, { t: T0 + DAY }, { t: n.founded - 9 * DAY }, { t: 'soon' }]) assert.equal(pick(c).why, 'choice', JSON.stringify(c));
  assert.equal(pick({ x: '   ' }).why, 'text'); assert.equal(pick({ x: 'a'.repeat(81) }).why, 'text'); assert.equal(pick({ x: 'é'.repeat(80) }).why, undefined); assert.equal(pick({ x: 'See www.example.com' }).why, 'words'); assert.equal(pick({ x: '<b>bold</b>' }).p[0].x, 'b bold /b');
  /* what the figures gain: once for each place, and never again for the same one */
  assert.deepEqual(C.stOnce(RULES, st), { tour: 1 }); put({ i: 0 }); assert.deepEqual(C.stMark(RULES, st).o, { tour: 2 }); put({ i: 1, x: 'Another day.' }, T0 + 31 * DAY); assert.deepEqual(C.stOnce(RULES, st), { tour: 2 });
  st.d.a1 = 6; assert.deepEqual(C.stOnce(RULES, st), { tour: 4 }); const v = C.stView(RULES, st, T0, ms => ms / 4); assert.deepEqual([v.next['a2.0'], v.next['a2.1'], v.next['a2.2']], [T0 + 7.5 * DAY, T0 + 38.5 * DAY, undefined]);
});

/* ── the game ── */
function game() {
  const ctx = { Math, Object, Array, Number, JSON, String, Set, Map, isFinite, console, Date };
  vm.createContext(ctx);
  vm.runInContext(`
    var clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rlfDark=c=>!!c.dark,esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),fill=(t,n)=>t.replace('{N}',n.name),fmtDate=t=>'day '+t,REG={id:'meridian'},cellOf=l=>l,S={nation:null};
    var sxN=(n,h)=>n&&n.sx&&n.sx.f&&n.sx.f[h]||0,sxC=(n,h)=>n&&n.sx&&n.sx.c?n.sx.c[h]:undefined,sxW=(n,h)=>n&&n.sx&&n.sx.w&&n.sx.w[h]||{};
    var drawn=0,redrawMaps=()=>{drawn++;},cityMemo={k:1},BLK_MAX=25,BUILDINGS={fort:{c:'def'},farm:{c:'prod'}},blkUsed=ct=>ct.used||0,why=null,buildProblem=()=>why,cxMood=ct=>({v:60,parts:[[5,'Seat of government']]}),blkOf=ct=>({n:Math.min(25,ct.blocks||25)});
    var capsList=n=>[n.capital],capsOf=n=>capsList(n).join(' and '),STA_SUB={lion:{},torch:{}},staSVG=(p,f,l)=>'<svg data-p="'+p+'" data-f="'+(f.c||f)+'">'+esc(l)+'</svg>',NATION_SECTIONS=[],VISIT=[],nvTag=(t,f)=>f,vsAdd=(k,f)=>VISIT.push(f);
    var myId=()=>'me',timelineOf=n=>({ev:n.ev||[]}),hxList=n=>n.hxl||[],mineOf=[],myCityStates=()=>({T:null,mine:mineOf}),window={};
    ${cut('function dcHex(c)', '/* windows: a deterministic grid')}
    ${part.replace(/^const /gm, 'var ')}`.replace(/^( *)const DC_LOOK/m, '$1var DC_LOOK'), ctx);
  return ctx;
}
const G = game(), PALE = { n: 'The Pale Look', l: { roof: '#aaaaaa', face: '#fafafa', back: '#dddddd', glass: '#cccccc', lo: '#ffffff', halo: '#333333', cut: '#999999' }, d: { roof: '#bbbbbb', face: '#eeeeee', lo: '#efefef', halo: 'url(x)' } };
const own = (sx, o = {}) => ({ name: 'Ourland', capital: 'Port One', loc: 10, reg: 'meridian', cities: [{ id: 'cap', c: 10 }, { id: 'two', c: 20, nm: 'Port Two' }, { id: 'three', c: 30, nm: 'Port Three' }], sx, ...o });
const city = (n, id, o = {}) => { const r = n.cities.find(c => c.id === id); return { id, c: r.c, rec: r, fn: n, cap: r.c === n.loc, npc: false, hi: 0, fi: 0, nm: r.nm || n.capital, ...o }; };
const ALL = { f: { capLook: 1, capMood: 5, seats: 3, busts: 3 }, c: { seats: { id: 'two', r: 'meridian' } }, w: { capLook: PALE, capMood: { n: 'The Pale Look' } } };
test('capLook: near and far, light and dark, and off', () => {
  const n = own(ALL), look = (id, o) => G.DC_LOOK.f({ n }, city(n, id, o)), light = { ink: '#101010', sheet: '#f0f0f0', accent: '#005500', stamp: '#550000', down: '#990000' }, dark = { ...light, dark: 1 };
  assert.equal(look('cap'), n.sx.w.capLook); assert.equal(look('two'), n.sx.w.capLook, 'both of them'); assert.equal(look('three'), null); assert.equal(look('cap', { hi: 1 }), null, 'not while another nation holds it');
  assert.equal(G.DC_LOOK.f({}, city(own({ ...ALL, c: { ...ALL.c, capLook: 0 } }), 'cap')), null); assert.equal(G.DC_LOOK.f({}, city(own({ f: { capLook: 1 } }), 'cap')), null, 'no colours, no look'); assert.equal(G.DC_LOOK.f({}, city(own(undefined), 'cap')), null); assert.equal(G.DC_LOOK.f({}, { cap: true, npc: true }), null);
  const p0 = G.dcPal(light, 'me', '#123456'), p = G.dcPal(light, 'me', '#123456', PALE), d = G.dcPal(dark, 'me', '#123456', PALE); assert.deepEqual([p.roof, p.face, p.glass, p.lo, p.halo], ['#aaaaaa', '#fafafa', '#cccccc', '#ffffff', '#333333']); assert.notEqual(p.key, p0.key, 'or the old drawing would be used again');
  assert.deepEqual([d.roof, d.face, d.lo, d.halo], ['#bbbbbb', '#eeeeee', '#efefef', undefined], 'only a colour is taken'); assert.equal(p.flag, '#123456'); assert.deepEqual(['face', 'roof', 'ink', 'cut', 'flag'].map(f => G.dcFill(p, f, true)), ['#ffffff', '#ffffff', '#ffffff', '#999999', '#123456']);
  assert.deepEqual(['face', 'roof', 'ink', 'cut'].map(f => G.dcFill(p0, f, true)), ['#101010', '#005500', '#101010', '#f0f0f0'], 'every other city as before'); assert.equal(G.drawn, 1); assert.equal(G.cityMemo.k, null);
});
test('capMood, with seats', () => {
  const n = own(ALL); for (const id of ['cap', 'two']) { const m = G.cxMood(city(n, id)); assert.equal(m.v, 65); assert.deepEqual(copy(m.parts.at(-1)), [5, 'The Pale Look']); }
  assert.equal(G.cxMood(city(n, 'three')).v, 60); assert.equal(G.cxMood(city(n, 'two', { hi: 3 })).v, 60);
});
test('seats only while the nation has it, in this region', () => {
  const two = n => (G.cthTwo(n) || {}).id; assert.equal(two(own(ALL)), 'two'); assert.equal(two(own(ALL, { reg: 'frostmarch' })), undefined); assert.equal(two(own(ALL, { loc: 20 })), undefined, 'it became the first'); assert.equal(two(own({ ...ALL, f: {} })), undefined); assert.equal(two(own(ALL, { cities: [{ id: 'cap', c: 10 }] })), undefined);
  assert.equal(G.capsOf(own(ALL)), 'Port One and Port Two'); assert.equal(G.capsOf(own(null)), 'Port One'); const n = own(ALL); assert.equal(G.DC_LOOK.two(city(n, 'two')), true); assert.equal(G.DC_LOOK.two(city(n, 'cap')), false); assert.equal(G.DC_LOOK.star(city(n, 'cap')), true); assert.equal(G.DC_LOOK.star(city(own({ f: ALL.f }), 'cap')), false);
});
test('three more blocks, none of them for the army', () => {
  const n = own(ALL), at = (id, used, o) => { const ct = city(n, id, { used, ...o }); return [G.blkOf(ct).n, (G.buildProblem(n, ct, 'fort') || {}).k, (G.buildProblem(n, ct, 'farm') || {}).k]; };
  assert.deepEqual(at('cap', 24), [28, undefined, undefined]); assert.deepEqual(at('cap', 25), [28, 'room', undefined]); assert.deepEqual(at('two', 27), [28, 'room', undefined]); assert.deepEqual(at('three', 24), [25, undefined, undefined]); assert.deepEqual(at('cap', 10, { blocks: 12 }), [15, undefined, undefined]);
  G.why = { k: 'cost', t: 'x' }; assert.equal(G.buildProblem(n, city(n, 'cap', { used: 26 }), 'fort').k, 'room'); G.why = { k: 'lock' }; assert.equal(G.buildProblem(n, city(n, 'cap', { used: 26 }), 'fort').k, 'lock'); G.why = null;
  /* a title still asks for the blocks its people give, or it would be harder to earn */
  assert.match(cut('function blkTiDue(', 'COMMIT_HOOKS.push('), /fin>=bl\.n-\(bl\.seat\|\|0\)/);
});
test('the row on the Nation page, for its own player and for a visitor', () => {
  const w = { n: 'Moments of {N}', h: 'Change them elsewhere.', f: { c: '#c0c0c0', l: '#ffffff', d: '#808080', s: '#404040' } }, busts = [{ t: 5, x: 'We <won>', p: 'lion' }, null, { t: 6, x: 'Twice', p: 'dragon' }, { t: 7, x: 'one too many', p: 'lion' }], n = own({ ...ALL, c: { busts }, w: { busts: w } });
  assert.equal(G.NATION_SECTIONS.length, 1); const mine = G.NATION_SECTIONS[0]({ id: 'me', n }), theirs = G.VISIT[0]({ id: 'you', n });
  assert.match(mine, /Moments of Ourland/); assert.match(mine, /“We &lt;won>”/); assert.match(mine, /data-f="#c0c0c0"/); assert.equal(mine.split('<li').length, 2, 'an unknown pose, an empty place and one too many are left out'); assert.match(mine, /Change them elsewhere/); assert.ok(!/Change them/.test(theirs)); assert.match(theirs, /We &lt;won/);
  assert.equal(G.VISIT[0]({ id: 'you', n: own(ALL) }), ''); assert.equal(G.VISIT[0]({ id: 'you', n: { npc: true } }), '');
});
test('what a page may choose from: its moments as plain words, and its cities', () => {
  const n = own(ALL, { ev: [{ t: 3, txt: 'War on <img src=x onerror=alert(1)>Badland.' }, { t: 9, txt: 'Founded.' }, { t: 9, txt: 'Founded.' }, { t: 0, txt: 'never' }], hxl: [{ o: { hx: '{N} came from the sea.' }, t: 5 }] });
  assert.deepEqual(copy(G.cthPast(n)), [{ t: 9, x: 'Founded.' }, { t: 5, x: 'Ourland came from the sea.', h: 1 }, { t: 3, x: 'War on Badland.' }]);
  G.mineOf = [city(n, 'cap', { active: true, used: 4 }), city(n, 'two', { active: true, used: 26 }), city(n, 'three', { active: false, hi: 2 })]; G.mineOf.forEach(c => { c.used = c.used || 0; });
  assert.deepEqual(copy(G.cthCities()).map(c => [c.id, c.cap, c.two, c.held, c.u, c.n]), [['cap', true, false, true, 4, 28], ['two', false, true, true, 26, 28], ['three', false, false, false, 0, 25]]);
});
