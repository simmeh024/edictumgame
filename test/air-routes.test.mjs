// Air routes (28 December 2026, docs/air-routes.md): the Airport's three tiers and how far each reaches, the routes a nation
// keeps (n.air), which of them fly, and what they give and burn. The part runs here in a sandbox, over stand-ins for what it
// wraps, on a flat map where hex c lies c hexes from hex 0; its wiring into the real game is read from the source. The page
// (game/lazy/airroutes.js) is opened in a browser by test/air-routes-page.mjs, and the server's half of a joint air route is
// checked in test/ventures.test.mjs and test/ventures-e2e.mjs. Run with: node --test test/air-routes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import * as J from '../functions/venture-rules.js';

const read = f => fs.readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8');
const PART = '2026-12-28-air-routes.js', SRC = read(PART), WAR = read('0050-war-alliances-and-spies.js');
const src = gameSource(), RULES = vm.runInNewContext('(' + WAR.match(/\nconst AIR_RULES=(\{.*?\});\n/)[1] + ')');
const NOW = Date.UTC(2026, 11, 28, 12), DAY = 864e5, RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const J2 = v => JSON.parse(JSON.stringify(v)), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} is not ${b}`);

/* an Airport as a record keeps it, a city, a nation and a route */
const port = (o = {}) => ({ k: 'airport', s: NOW - 2 * DAY, d: NOW - DAY, ...o });
const city = (id, c, b = [port()]) => ({ id, c, nm: id, b });
const nation = (name, cities, o = {}) => ({ name, reg: 'meridian', loc: cities[0].c, capital: cities[0].nm, s: { tour: 50 }, cities, deals: [], updatedAt: 1, ...o });
const route = (id, k, a, b, o = {}) => ({ id: 'air-' + id, k, a, b, t: NOW - DAY, reg: 'meridian', ...o });

/* the part over a world: nations {id: record}, npcs [ids], war [[a, b]], emb {a: {b: 1}}, active trade deals, ventures */
function load(w = {}) {
  const c = { console, Object, Array, Map, Set, WeakMap, Math, Number, String, JSON, Infinity };
  vm.createContext(c);
  Object.assign(c, { AIR_RULES: RULES, W: { nations: {}, npc: {}, war: [], emb: {}, deals: [], owner: {}, occ: {}, ...w }, NOW });
  vm.runInContext(`
    const DAY=864e5,RES=${JSON.stringify(RES)},CX_UG_MAX=5,REG={id:'meridian'},MAP={N:100000},BTIER={},AIR={memo:new WeakMap()},NORM_HOOKS=[],npcRev=0,RES_POL={},MP_NET={mood:3},CELL_RES={};
    const S={nation:W.nations.me||null,world:W.nations},JV={docs:new Map((W.ventures||[]).map(V=>[V.id,V])),air:null};
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num0=v=>typeof v==='number'&&isFinite(v)?v:0,fmt0=v=>String(Math.round(v)),myId=()=>'me';
    const hexDist=(a,b)=>Math.abs(a-b),cityList=n=>n.cities||[],cityLabel=(n,c)=>c.nm,npcCities=id=>W.npc[id]||[],lawRes=()=>1;
    const cxTier=b=>({t:b.tr||1,ln:b.ln||''}),cxUps=b=>b.ug||0,bTierLineKey=(k,t,ln)=>Object.hasOwn(BTIER[k][t].lines,ln)?ln:Object.keys(BTIER[k][t].lines)[0];
    const atWar=(a,b)=>W.war.find(p=>p.includes(a)&&p.includes(b))||null,sxEmb=(a,b)=>!!(W.emb[a]&&W.emb[a][b]),c3Frozen=d=>!!d.frz,sxPause=d=>d.ban?'exb':'';
    const collectDeals=()=>({active:W.deals}),jvState=V=>V.state||'open',mpNets=(T,hi)=>({netOf:c=>W.roads&&W.roads.includes(c)?'road':null});
    let ASKED=0;
    var rsEcon=()=>{},mpNetworkBonuses=()=>{},mpLinkedLine=()=>null,trFlow=d=>{d.blk={by:'x'};d.bk=0.5;return 0.5;},maxDeals=()=>5,AGG=null,cityState=()=>{ASKED++;return {agg:AGG};};
  `, c);
  /* the clock the part reads where no time is handed to it */
  vm.runInContext('Date=class extends Date{static now(){return NOW;}};', c);
  vm.runInContext(SRC, c, { filename: PART });
  const ids = [...Object.keys(c.W.nations), ...Object.keys(c.W.npc)].sort(), list = ids.map(id => c.W.nations[id] ? { id, n: c.W.nations[id], cap: c.W.nations[id].cities[0].c } : { id, npc: true, n: { name: id, s: { tour: 60 } }, cap: c.W.npc[id][0].c });
  const own = new Map(); list.forEach((x, i) => { for (const q of x.npc ? c.W.npc[x.id] : x.n.cities) own.set(q.c, i); });
  for (const [k, id] of Object.entries(c.W.owner)) own.set(+k, ids.indexOf(id));
  const T = { list, byId: Object.fromEntries(ids.map((id, i) => [id, i])), owner: new Proxy({}, { get: (_, k) => own.has(+k) ? own.get(+k) : -1 }), occ: c.W.occ };
  c.T = T; c.AGG = list.map(() => ({ add: {} }));
  const run = s => vm.runInContext(s, c);
  return { c, T, run, i: id => T.byId[id], st: id => J2(run(`airList(T,${T.byId[id]}).map(q=>[q.r.id.slice(4),q.st])`)) };
}

test('three tiers: 40 hexes and one gate, 90 and two in one of three lines, then the whole region and three', () => {
  const { run } = load();
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(u => run(`airRange(1,'',${u})`)), [40, 45, 50, 55, 60, 65]);
  assert.deepEqual([0, 5].map(u => run(`airRange(2,'freight',${u})`)), [90, 140]);
  assert.deepEqual([0, 5].map(u => run(`airRange(2,'eng',${u})`)), [115, 165], 'an Engineering Base reaches 25 further');
  assert.equal(run(`airRange(3,'world',0)`), Infinity);
  assert.deepEqual([1, 2, 3].map(t => run(`airGates(${t})`)), [1, 2, 3]);
  const B = J2(run('BTIER.airport'));
  assert.deepEqual(Object.keys(B), ['2', '3']); assert.deepEqual(Object.keys(B[2].lines), ['freight', 'passenger', 'eng']); assert.deepEqual(Object.keys(B[3].lines), ['world']);
  /* each tier II line starts at about what gold tier I gives: 20 goods for 2 oil; no line's upkeep grows with its upgrades */
  for (const L of Object.values(B[2].lines)) { assert.ok(L.res.goods[1] >= 18 && L.res.goods[1] <= 24, L.n); assert.deepEqual(L.up, { oil: 2 }); assert.ok(L.n && L.s && L.d); }
  assert.ok(B[3].gold > 0 && B[3].ugg.length === 5 && B[3].fix, 'tier III takes gold bars, as the Harbour’s does');
  for (const ln of ['freight', 'passenger', 'eng']) assert.equal(run(`airIs({t:3,ln:''},'${ln}')`), true, 'tier III does the work of all three');
});

test('the routes a record keeps are cleaned: twelve at most, of this region, each whole and once', () => {
  const { c, run } = load(), C = v => { c.V = v; return J2(vm.runInContext(`airClean(V,'meridian')`, c)); };
  assert.deepEqual(C([route('aaaa', 'own', 1, 2, { junk: 1 })]), [{ id: 'air-aaaa', k: 'own', a: 1, b: 2, t: NOW - DAY, reg: 'meridian' }]);
  assert.deepEqual(C([route('aaaa', 'pax', 1, 2, { to: 'x' }), route('aaaa', 'pax', 3, 4, { to: 'y' })]).length, 1, 'an id once');
  for (const bad of [null, 5, {}, route('aaaa', 'fly', 1, 2), route('aaaa', 'own', 1, 1), route('aaaa', 'own', -1, 2), route('aaaa', 'own', 1.5, 2), route('aaaa', 'pax', 1, 2), route('aaaa', 'deal', 1, 2, { to: 'x' }),
    route('aaaa', 'own', 1, 2, { reg: 'zephyria' }), route('aaaa', 'own', 1, 2, { t: '5' }), { ...route('aaaa', 'own', 1, 2), id: 'x"><b>' }]) assert.deepEqual(C([bad]), [], JSON.stringify(bad));
  assert.equal(C(Array.from({ length: 30 }, (_, i) => route('aaa' + String.fromCharCode(97 + i % 26) + i, 'own', 1, 2 + i))).length, RULES.max);
  for (const v of [undefined, null, 'x', {}]) assert.deepEqual(C(v), []);
  assert.equal(run('NORM_HOOKS.length'), 1);
});

test('the longer reach of the two Airports counts, and a computer nation has an Airport in its capital', () => {
  const g = load({ nations: { me: nation('Big', [city('Hub', 0, [port({ ug: 5 })])], { air: [route('near', 'pax', 0, 60, { to: 'small' })] }), small: nation('Small', [city('Strip', 60)], { air: [route('back', 'pax', 60, 0, { to: 'me' })] }) }, npc: { karv: [{ id: 'cap', c: 41, nm: 'Karv', b: [], cap: true }, { id: 'n0', c: 45, nm: 'Second', b: [] }] } });
  assert.deepEqual(g.st('me'), [['near', '']], '60 hexes: within the 65 of an Airport with all five upgrades');
  assert.deepEqual(g.st('small'), [['back', '']], 'and the newcomer with 40 flies back over the same way');
  assert.deepEqual(J2(g.run('[...airPorts(T).at.keys()].sort((a,b)=>a-b)')), [0, 41, 60], 'the computer nation’s capital, not its second city');
});

test('a route is grounded, and says why, and flies again when that is over', () => {
  const mk = (o = {}, me = {}) => load({ nations: { me: nation('Me', [city('A', 0), city('C', 30)], { air: [route('r', 'pax', 0, 40, { to: 'you' })], ...me }), you: nation('You', [city('B', 40)]) }, ...o });
  assert.deepEqual(mk().st('me'), [['r', '']]);
  assert.deepEqual(mk({ war: [['me', 'you']] }).st('me'), [['r', 'war']]);
  assert.deepEqual(mk({ emb: { you: { me: 1 } } }).st('me'), [['r', 'emb']], 'an embargo of either');
  assert.deepEqual(mk({}, { cities: [city('A', 0, []), city('C', 30)] }).st('me'), [['r', 'port']], 'its own Airport is gone');
  assert.deepEqual(mk({ owner: { 0: 'you' } }).st('me'), [['r', 'port']], 'or taken');
  assert.deepEqual(mk({ owner: { 40: 'me' } }).st('me'), [['r', 'other']]);
  assert.deepEqual(mk({}, { air: [route('r', 'pax', 0, 40, { to: 'left' })] }).st('me'), [['r', 'gone']]);
  const far = load({ nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 41, { to: 'you' })] }), you: nation('You', [city('B', 41)]) } });
  assert.deepEqual(far.st('me'), [['r', 'far']]);
  /* one gate at tier I: the older route has it */
  assert.deepEqual(mk({}, { air: [route('late', 'own', 0, 30), route('old', 'pax', 0, 40, { to: 'you', t: NOW - 9 * DAY })] }).st('me'), [['old', ''], ['late', 'gate']]);
  assert.deepEqual(mk({}, { cities: [city('A', 0, [port({ tr: 2, ln: 'eng' })]), city('C', 30)], air: [route('late', 'own', 0, 30), route('old', 'pax', 0, 40, { to: 'you', t: NOW - 9 * DAY })] }).st('me'), [['old', ''], ['late', '']], 'two at tier II');
});

test('oil by the distance, half from an Engineering Base; grounded routes burn none', () => {
  const g = load();
  near(g.run('airOil(60,{t:1})'), RULES.oil[0] + 1); near(g.run('airOil(60,{t:2,ln:"eng"})'), (RULES.oil[0] + 1) / 2); near(g.run('airOil(120,{t:3})'), (RULES.oil[0] + 2) / 2);
  const world = war => ({ war, nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30)], { s: { tour: 80 } }) } });
  const econ = w => { const q = load(w); q.c.prod = Object.fromEntries(RES.map(r => [r, [0, 0]])); q.c.dem = Object.fromEntries(RES.map(r => [r, [0, 0]])); q.run('rsEcon(T,prod,dem)'); return { p: J2(q.c.prod.goods), o: J2(q.c.dem.oil), i: q.i, a: J2(q.run('AGG.map(a=>a.air)')) }; };
  const on = econ(world([])), me = on.i('me'), you = on.i('you');
  near(on.p[me], 1 + 80 / 20, 'the one who flies earns by the other’s Tourism'); near(on.p[you], (1 + 50 / 20) / 2, 'the host half of that, by its guests’');
  near(on.o[me], RULES.oil[0] + 30 / RULES.oil[1]); assert.equal(on.o[you], 0, 'only the one who flies burns oil'); assert.equal(on.a[me].oil, on.o[me]);
  assert.deepEqual(econ(world([['me', 'you']])).p, [0, 0]); assert.deepEqual(econ(world([['me', 'you']])).o, [0, 0]);
});

test('a Passenger Terminal earns half as much again at its own end, and a host counts its twelve best arrivals', () => {
  const two = (a, b) => load({ nations: { me: nation('Me', [city('A', 0, [port(a)])], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30, [port(b)])]) } });
  const g = (q, fly) => q.run(`(()=>{const L=airList(T,${q.i('me')});return airPax(T,L[0],${q.i('me')},${fly});})()`);
  near(g(two({}, {}), true), 3.5); near(g(two({ tr: 2, ln: 'passenger' }, {}), true), 5.25); near(g(two({ tr: 2, ln: 'passenger' }, {}), false), 1.75); near(g(two({}, { tr: 2, ln: 'passenger' }), false), 2.625); near(g(two({ tr: 2, ln: 'freight' }, {}), true), 3.5);
  const nations = { me: nation('Me', [city('A', 0)]) }; for (let i = 0; i < 20; i++) nations['n' + i] = nation('N' + i, [city('B' + i, i + 1)], { s: { tour: i * 5 }, air: [route('r' + i + 'xx', 'pax', i + 1, 0, { to: 'me' })] });
  const q = load({ nations }), L = J2(q.run(`airIncoming(T,${q.i('me')}).map(o=>o.g)`));
  assert.equal(L.length, RULES.max); assert.deepEqual(L, [...L].sort((a, b) => b - a)); near(L[0], (1 + 95 / 20) / 2);
});

test('a route of one’s own adds 5% to both cities once, and links them to the capital by air and by road beyond', () => {
  const air = [route('one', 'own', 0, 30), route('two', 'own', 30, 60, { t: NOW - 2 * DAY })], q = load({ nations: { me: nation('Me', [city('Cap', 0), city('B', 30), city('C', 60), city('D', 61, []), city('E', 90)], { air }) }, roads: [60, 61] });
  q.c.all = [0, 30, 60, 61, 90].map(c => ({ c, hi: 0, active: true, dist: [], buildOutput: { goods: 100 } })); q.c.agg = [{ add: { goods: 500 } }];
  q.run('mpNetworkBonuses(T,all,agg,NOW)');
  assert.deepEqual(q.c.all.map(ct => ct.airK || 0), [0.05, 0.05, 0.05, 0, 0]); near(q.c.agg[0].add.goods, 515, 'three cities, 5 goods each, though two routes meet in one');
  const line = c => { q.c.ct = { c, tT: q.T }; const v = q.run('mpLinkedLine(ct,NOW)'); return v && J2(v); };
  assert.deepEqual(line(30), [3, 'Linked to Cap by air']); assert.deepEqual(line(60), [3, 'Linked to Cap by air'], 'over a second flight');
  assert.deepEqual(line(61), [3, 'Linked to Cap by air'], 'and by road from the Airport there'); assert.equal(line(90), null); assert.equal(line(0), null, 'the capital itself');
  assert.equal(q.run('ASKED'), 0, 'a city’s mood asks while the cities are being worked out: nothing here may ask for them');
});

test('a deal sent by air passes every navy; a Freight Terminal delivers 5% more and signs one deal more', () => {
  const deal = { id: 'd1', a: 'me', b: 'you', ag: ['oil', 5], bg: ['food', 5] }, mk = (b, o = {}) => load({ deals: [deal], nations: { me: nation('Me', [city('A', 0, [port(b)])], { air: [route('r', 'deal', 0, 30, { to: 'you', d: 'd1' })] }), you: nation('You', [city('B', 30)]) }, ...o });
  const flow = q => { q.c.d = { ...deal }; const v = q.run('trFlow(d,T,[])'); return [v, q.c.d.blk, J2(q.c.d.air)]; };
  let [v, blk, air] = flow(mk({})); assert.equal(v, 1); assert.equal(blk, null); assert.equal(air.by, 'me'); assert.equal(air.k, 0);
  [v, , air] = flow(mk({ tr: 2, ln: 'freight' })); near(v, 1.05); assert.equal(air.k, 0.05);
  [v, blk, air] = flow(mk({}, { war: [['me', 'you']] })); assert.equal(v, 0.5, 'grounded: by sea again, blockade and all'); assert.ok(blk); assert.equal(air, null);
  assert.deepEqual(mk({}, { deals: [] }).st('me'), [['r', 'deal']]); assert.deepEqual(mk({}, { deals: [{ ...deal, ban: 1 }] }).st('me'), [['r', 'stop']]); assert.deepEqual(mk({}, { deals: [{ ...deal, b: 'other' }] }).st('me'), [['r', 'deal']], 'a deal with another nation');
  assert.equal(mk({}).run('maxDeals()'), 5); assert.equal(mk({ tr: 2, ln: 'freight' }).run('maxDeals()'), 6); assert.equal(mk({ tr: 2, ln: 'eng' }).run('maxDeals()'), 5); assert.equal(mk({ tr: 3 }).run('maxDeals()'), 6);
});

test('a joint air route joins an Airport of each within reach, and the two share its oil', () => {
  const V = { id: 'me_abcdef', k: 'air', p: ['me', 'you'], a: 'me', b: 'you', ca: 0, cb: 30 }, nations = { me: nation('Me', [city('A', 0), city('A2', 12)]), you: nation('You', [city('B', 30), city('Far', 300)]) };
  const q = load({ nations, ventures: [V] }), me = q.i('me'), you = q.i('you');
  assert.equal(q.run(`airPairOk(T,0,${me},30,${you},NOW)`), true); assert.equal(q.run(`airPairOk(T,0,${me},300,${you},NOW)`), false, 'out of reach'); assert.equal(q.run(`airPairOk(T,30,${me},0,${you},NOW)`), false, 'each at its own end');
  assert.deepEqual(J2(q.run(`airJvSite(T,${me},${you}).path`)), [12, 30], 'the nearest pair'); q.run('JV.air={a:0,b:30}'); assert.deepEqual(J2(q.run(`airJvSite(T,${me},${you}).path`)), [0, 30], 'or the pair chosen');
  const [o] = q.run(`airJoint(T,'me',NOW)`), [p] = q.run(`airJoint(T,'you',NOW)`); near(o.oil, (RULES.oil[0] + 30 / RULES.oil[1]) / 2); near(p.oil, o.oil);
  assert.equal(load({ nations, ventures: [{ ...V, state: 'paused' }] }).run(`airJoint(T,'me',NOW).length`), 0);
  assert.match(load({ nations: { me: nation('Me', [city('A', 0, [])]), you: nations.you } }).run('airJvSite(T,0,1).why'), /finished Airport of yours/);
});

test('the server asks for a finished Airport in the saved record of each', () => {
  const rec = { cities: [{ c: 5, b: [port()] }, { c: 6, b: [port({ d: NOW + 1 })] }, { c: 7, b: [{ k: 'rail', d: 1 }] }, null, { c: 8 }] };
  assert.equal(J.jvAirport(rec, 5, NOW), true); for (const c of [6, 7, 8, 9]) assert.equal(J.jvAirport(rec, c, NOW), false, 'hex ' + c); for (const r of [null, {}, { cities: 'x' }]) assert.equal(J.jvAirport(r, 5, NOW), false);
});

test('its place in the game: eager rules, beside the venture rules, and every table of the kinds knows the air route', () => {
  assert.match(SRC, /^\/\*@eager: /);
  assert.ok(WAR.indexOf('const AIR_RULES=') < WAR.indexOf('const JV={calls:') && WAR.includes('const AIR={memo:new WeakMap()};'), 'constants the cities read before the dated parts run');
  assert.match(src, /if\(V\.k==='air'\)return airPairOk\(T,L\.c\[0\],ix\[0\],L\.c\[1\],ix\[1\],now\);/, 'jvWhole: no land between is asked for');
  assert.match(src, /if\(d\.sus\|\|d\.air\)continue;const ai=/, 'a deal sent by air is on no sea lane');
  assert.match(src, /JV_RULES\.kinds\.filter\(q=>q!=='air'\)/, 'the Ventures form does not offer it: the Air routes page does');
  assert.match(src, /JV\.docs=m;JV\.rev\+\+;[^\n]*\n    if\(\['diplomacy','visit','airroutes'\]\.includes\(S\.view\)/, 'the page is drawn again when the server files or changes a venture');
  assert.ok(!J.JV_CALL.kinds.includes('air') && !J.JV_LINE.kinds.includes('air'));
});
