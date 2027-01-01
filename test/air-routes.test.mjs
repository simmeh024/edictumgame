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
const PART = '2026-12-28-air-routes.js', SRC = read(PART), SKIES = read('2026-12-30-air-skies.js'), MORE = read('2026-12-30-air-more.js'), HONOURS = read('2026-12-30-air-achievements.js'), WAR = read('0050-war-alliances-and-spies.js');
const src = gameSource(), RULES = vm.runInNewContext('(' + WAR.match(/\nconst AIR_RULES=(\{[\s\S]*?\});\n/)[1] + ')');
const TREATIES = vm.runInNewContext('(' + WAR.match(/\nconst TY_RULES=(\{[\s\S]*?\});\n/)[1].replace(/\bDAY\b/g, '864e5') + ')');
const plain = v => JSON.parse(JSON.stringify(v)); // of this realm, for deepEqual
const NOW = Date.UTC(2026, 11, 28, 12), DAY = 864e5, RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const J2 = v => JSON.parse(JSON.stringify(v)), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} is not ${b}`);

/* an Airport as a record keeps it, a city, a nation and a route */
const port = (o = {}) => ({ k: 'airport', s: NOW - 2 * DAY, d: NOW - DAY, ...o });
const city = (id, c, b = [port()]) => ({ id, c, nm: id, b });
const nation = (name, cities, o = {}) => ({ name, reg: 'meridian', loc: cities[0].c, capital: cities[0].nm, s: { tour: 50 }, cities, deals: [], updatedAt: 1, ...o });
const route = (id, k, a, b, o = {}) => ({ id: 'air-' + id, k, a, b, t: NOW - DAY, reg: 'meridian', ...o });

/* the part over a world: nations {id: record}, npcs [ids], war [[a, b]], emb {a: {b: 1}}, active trade deals, ventures,
   skies [[a, b]], the pairs with an open skies treaty. Hexes stand in a row: the way from 0 to 40 crosses 1 to 39 */
function load(w = {}) {
  const c = { console, Object, Array, Map, Set, WeakMap, Math, Number, String, JSON, Infinity };
  vm.createContext(c);
  Object.assign(c, { AIR_RULES: RULES, TY_RULES: TREATIES, W: { nations: {}, npc: {}, war: [], emb: {}, deals: [], owner: {}, occ: {}, skies: [], ...w }, NOW });
  vm.runInContext(`
    const DAY=864e5,RES=${JSON.stringify(RES)},CX_UG_MAX=5,REG={id:'meridian'},MAP={N:100000},BTIER={},AIR={memo:new WeakMap(),wx:{k:'',L:[],at:new Map()}},NORM_HOOKS=[],npcRev=0,RES_POL={},MP_NET={mood:3},CELL_RES={};
    const S={nation:W.nations.me||null,world:W.nations},JV={docs:new Map((W.ventures||[]).map(V=>[V.id,V])),air:null};
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num0=v=>typeof v==='number'&&isFinite(v)?v:0,fmt0=v=>String(Math.round(v)),myId=()=>'me',safeColor=(c,d)=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c.toUpperCase():d;
    const hexDist=(a,b)=>Math.abs(a-b),cityList=n=>n.cities||[],cityLabel=(n,c)=>c.nm,npcCities=id=>W.npc[id]||[],lawRes=()=>1;
    const cxTier=b=>({t:b.tr||1,ln:b.ln||''}),cxUps=b=>b.ug||0,bTierLineKey=(k,t,ln)=>Object.hasOwn(BTIER[k][t].lines,ln)?ln:Object.keys(BTIER[k][t].lines)[0];
    const atWar=(a,b)=>W.war.find(p=>p.includes(a)&&p.includes(b))||null,sxEmb=(a,b)=>!!(W.emb[a]&&W.emb[a][b]),c3Frozen=d=>!!d.frz,sxPause=d=>d.ban?'exb':'';
    const REG_BY_ID={meridian:{id:'meridian'},zephyria:{id:'zephyria'},north:{id:'north'},south:{id:'south'},west:{id:'west'},shut:{id:'shut'},hidden:{id:'hidden'}},REGIONS=Object.values(REG_BY_ID).filter(R=>R.id!=='hidden'),regDisabled=id=>id==='shut';
    const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
    /* the weather: W.wx lists [hex, type, from, until] */
    const HEX_W=12,WX_TYPES={storm:{exp:-2},fog:{exp:-1},rain:{exp:0}},wxSys=t=>(W.wx||[]).filter(q=>t>=q[2]&&t<q[3]).map(q=>({s:{type:q[1]},e:1,x:q[0]*HEX_W,y:0})),wxDist=(q,x,y)=>Math.hypot(x-q.x,y-q.y)/(5*HEX_W),wxCore=()=>0.8; // its edge 4 hexes out
    MAP.cx=new Proxy({},{get:(o,i)=>Number(i)*HEX_W});MAP.cy=new Proxy({},{get:()=>0});
    const jvIsLine=V=>Array.isArray(V.m),jvNowLine=V=>jvIsLine(V)?{m:V.m,c:V.c}:{m:[V.a,V.b],c:[V.ca,V.cb]};
    const collectDeals=()=>({active:W.deals,pending:W.pending||[]}),TR_OFFER_MS=7*DAY,nameOf=id=>(W.nations[id]||{name:id}).name,list=L=>L.join(' and '),stockNow=n=>({...n.stock}),roundStock=v=>({...v}),lacking=(c,st)=>Object.keys(c).filter(r=>!(st[r]>=c[r])).map(r=>c[r]-(st[r]||0)+' '+r),jvState=V=>V.state||'open',mpNets=(T,hi)=>({netOf:c=>W.roads&&W.roads.includes(c)?'road':null});
    const TY={rev:0},tyOf=(a,b,k)=>k==='skies'&&W.skies.some(p=>p.includes(a)&&p.includes(b))?{k}:null,sxRec=id=>id===myId()?S.nation:W.nations[id]||null,wrapDx=d=>d,cellAt=(x,y)=>Math.round(x/HEX_W);
    let ASKED=0;
    var rsEcon=()=>{},mpNetworkBonuses=()=>{},mpLinkedLine=()=>null,trFlow=d=>{d.blk={by:'x'};d.bk=0.5;return 0.5;},maxDeals=()=>5,AGG=null,cityState=()=>{ASKED++;return {agg:AGG};};
  `, c);
  /* the clock the part reads where no time is handed to it */
  vm.runInContext('Date=class extends Date{static now(){return NOW;}};', c);
  vm.runInContext(SRC, c, { filename: PART }); vm.runInContext(SKIES, c, { filename: '2026-12-30-air-skies.js' });
  vm.runInContext('var T;const territory=()=>T;', c);
  const ids = [...Object.keys(c.W.nations), ...Object.keys(c.W.npc)].sort(), list = ids.map(id => c.W.nations[id] ? { id, n: c.W.nations[id], cap: c.W.nations[id].cities[0].c } : { id, npc: true, n: { name: id, s: { tour: 60 } }, cap: c.W.npc[id][0].c });
  const own = new Map(); list.forEach((x, i) => { for (const q of x.npc ? c.W.npc[x.id] : x.n.cities) own.set(q.c, i); });
  for (const [k, id] of Object.entries(c.W.owner)) own.set(+k, ids.indexOf(id));
  const T = { list, byId: Object.fromEntries(ids.map((id, i) => [id, i])), owner: new Proxy({}, { get: (_, k) => own.has(+k) ? own.get(+k) : -1 }), occ: c.W.occ };
  c.T = T; c.AGG = list.map(() => ({ add: {} }));
  const run = s => vm.runInContext(s, c);
  return { c, T, run, i: id => T.byId[id], st: id => J2(run(`airList(T,${T.byId[id]}).map(q=>[q.r.id.slice(4),q.st])`)) };
}

test('four tiers: 40 hexes and one gate, 90 and two in one of three lines, the whole region and three, then the World Gateway and four', () => {
  const { run } = load();
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(u => run(`airRange(1,'',${u})`)), [40, 45, 50, 55, 60, 65]);
  assert.deepEqual([0, 5].map(u => run(`airRange(2,'freight',${u})`)), [90, 140]);
  assert.deepEqual([0, 5].map(u => run(`airRange(2,'eng',${u})`)), [115, 165], 'an Engineering Base reaches 25 further');
  assert.equal(run(`airRange(3,'hub',0)`), Infinity); assert.equal(run(`airRange(4,'grand',0)`), Infinity);
  assert.deepEqual([1, 2, 3, 4].map(t => run(`airGates(${t})`)), [1, 2, 3, 4]);
  const B = J2(run('BTIER.airport'));
  assert.deepEqual(Object.keys(B), ['2', '3', '4']); assert.deepEqual(Object.keys(B[2].lines), ['freight', 'passenger', 'eng']); assert.deepEqual(Object.keys(B[3].lines), ['hub', 'grand']);
  /* each tier II line starts at about what gold tier I gives: 20 goods for 2 oil; no line's upkeep grows with its upgrades */
  for (const L of Object.values(B[2].lines)) { assert.ok(L.res.goods[1] >= 18 && L.res.goods[1] <= 24, L.n); assert.deepEqual(L.up, { oil: 2 }); assert.ok(L.n && L.s && L.d); }
  assert.ok(B[3].gold > 0 && B[3].ugg.length === 5 && B[3].fix, 'tier III takes gold bars, as the Harbour’s does');
  assert.deepEqual(Object.keys(B[4].lines), ['hub', 'grand']); assert.equal(B[4].gold, 20); assert.equal(B[4].from, 2, 'the World Gateway opens after the second upgrade of tier III'); assert.ok(B[4].ugg.length === 5 && B[4].fix); for (const r in B[3].cost) assert.ok(B[4].cost[r] >= B[3].cost[r], r);
  for (const ln of ['freight', 'passenger', 'eng']) assert.equal(run(`airIs({t:3,ln:''},'${ln}')`) && run(`airIs({t:4,ln:'hub'},'${ln}')`), true, 'tiers III and IV do the work of all three');
});

test('tier III has two specialisations: a hub for freight, a terminal for passengers; an Airport of before is a hub', () => {
  const { run } = load(), L = J2(run('BTIER.airport[3].lines'));
  assert.equal(L.hub.n, 'Air Freight Hub'); assert.equal(L.grand.n, 'Grand Terminal');
  /* neither gives less than the one line did until 29 December (32 goods, mood 2), but what it says it gives up */
  assert.ok(L.hub.res.goods[1] > 32 && L.hub.mood >= 2); assert.ok(L.grand.res.goods[1] >= 24 && L.grand.mood > L.hub.mood);
  for (const k of ['hub', 'grand']) { assert.deepEqual(L[k].up, { oil: 3 }); assert.ok(L[k].s && L[k].d.includes('Goods +' + L[k].res.goods[1]) && L[k].ow); }
  const w = ln => { const q = load({ nations: { me: nation('Me', [city('A', 0, [port({ tr: 3, ln })])]) } }); return J2(q.run('airPorts(T).at.get(0)')).ln; };
  assert.deepEqual([w('hub'), w('grand'), w('world'), w('')], ['hub', 'grand', 'hub', 'hub']);
  assert.deepEqual(['hub', 'grand'].map(ln => run(`airTop({t:3,ln:'${ln}'},'grand')`)), [false, true]); assert.equal(run(`airTop({t:2,ln:'grand'},'grand')`), false);
});

test('the routes a record keeps are cleaned: 224 at most, of this region, each whole and once', () => {
  const { c, run } = load(), C = v => { c.V = v; return J2(vm.runInContext(`airClean(V,'meridian')`, c)); };
  assert.deepEqual(C([route('aaaa', 'own', 1, 2, { junk: 1 })]), [{ id: 'air-aaaa', k: 'own', a: 1, b: 2, t: NOW - DAY, reg: 'meridian' }]);
  assert.deepEqual(C([route('aaaa', 'pax', 1, 2, { to: 'x' }), route('aaaa', 'pax', 3, 4, { to: 'y' })]).length, 1, 'an id once');
  for (const bad of [null, 5, {}, route('aaaa', 'fly', 1, 2), route('aaaa', 'own', 1, 1), route('aaaa', 'own', -1, 2), route('aaaa', 'own', 1.5, 2), route('aaaa', 'pax', 1, 2), route('aaaa', 'deal', 1, 2, { to: 'x' }),
    route('aaaa', 'own', 1, 2, { reg: 'zephyria' }), route('aaaa', 'own', 1, 2, { t: '5' }), { ...route('aaaa', 'own', 1, 2), id: 'x"><b>' }]) assert.deepEqual(C([bad]), [], JSON.stringify(bad));
  assert.equal(RULES.max, 224); const many = n => Array.from({ length: n }, (_, i) => route('aaaa' + i, 'own', 1, 2 + i));
  for (const [n, m] of [[13, 13], [224, 224], [300, 224]]) assert.equal(C(many(n)).length, m, `${n} routes`);
  /* long-haul flights: no hex b, a region each, never the nation's own, AIR_RULES.far.max at most */
  const far = (id, rg, o = {}) => ({ id: 'air-' + id, k: 'far', a: 1, t: NOW - DAY, reg: 'meridian', rg, to: 'npc-' + rg, ...o });
  assert.deepEqual(C([far('aaaa', 'north', { b: 5, junk: 1 })]), [{ id: 'air-aaaa', k: 'far', a: 1, t: NOW - DAY, reg: 'meridian', rg: 'north', to: 'npc-north' }]);
  for (const bad of [far('aaaa', 'meridian'), far('aaaa', '<b>'), far('aaaa', undefined), far('aaaa', 'north', { to: 5 }), far('aaaa', 'north', { a: -1 })]) assert.deepEqual(C([bad]), [], JSON.stringify(bad));
  assert.deepEqual(C([far('aaaa', 'north'), far('bbbb', 'north')]).length, 1); assert.equal(C(['north', 'south', 'west', 'east'].map((r, i) => far('aaa' + i, r))).length, RULES.far.max);
  for (const v of [undefined, null, 'x', {}]) assert.deepEqual(C(v), []);
  assert.equal(run('NORM_HOOKS.length'), 2);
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
  assert.deepEqual(J2(RULES.oil), [0.75, 40], 'half as much again as until 31 December 2026');
  const g = load();
  near(g.run('airOil(60,{t:1})'), 2.25); near(g.run('airOil(60,{t:2,ln:"eng"})'), 1.125); near(g.run('airOil(120,{t:3})'), 1.875);
  const world = war => ({ war, nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30)], { s: { tour: 80 } }) } });
  const econ = w => { const q = load(w); q.c.prod = Object.fromEntries(RES.map(r => [r, [0, 0]])); q.c.dem = Object.fromEntries(RES.map(r => [r, [0, 0]])); q.run('rsEcon(T,prod,dem)'); return { p: J2(q.c.prod.goods), o: J2(q.c.dem.oil), i: q.i, a: J2(q.run('AGG.map(a=>a.air)')) }; };
  const on = econ(world([])), me = on.i('me'), you = on.i('you');
  near(on.p[me], 1 + 80 / 20, 'the one who flies earns by the other’s Tourism'); near(on.p[you], (1 + 50 / 20) / 2, 'the host half of that, by its guests’');
  near(on.o[me], RULES.oil[0] + 30 / RULES.oil[1]); assert.equal(on.o[you], 0, 'only the one who flies burns oil'); assert.equal(on.a[me].oil, on.o[me]);
  assert.deepEqual(econ(world([['me', 'you']])).p, [0, 0]); assert.deepEqual(econ(world([['me', 'you']])).o, [0, 0]);
});

test('a Passenger Terminal earns half as much again at its own end, and a host counts its 36 best arrivals', () => {
  const two = (a, b) => load({ nations: { me: nation('Me', [city('A', 0, [port(a)])], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30, [port(b)])]) } });
  const g = (q, fly) => q.run(`(()=>{const L=airList(T,${q.i('me')});return airPax(T,L[0],${q.i('me')},${fly});})()`);
  near(g(two({}, {}), true), 3.5); near(g(two({ tr: 2, ln: 'passenger' }, {}), true), 5.25); near(g(two({ tr: 2, ln: 'passenger' }, {}), false), 1.75); near(g(two({}, { tr: 2, ln: 'passenger' }), false), 2.625); near(g(two({ tr: 2, ln: 'freight' }, {}), true), 3.5);
  const nations = { me: nation('Me', [city('A', 0)]) }; for (let i = 0; i < 40; i++) nations['n' + i] = nation('N' + i, [city('B' + i, i + 1)], { s: { tour: i * 2.5 }, air: [route('r' + i + 'xx', 'pax', i + 1, 0, { to: 'me' })] });
  const q = load({ nations }), L = J2(q.run(`airIncoming(T,${q.i('me')}).map(o=>o.g)`));
  assert.equal(RULES.guests, 36); assert.equal(L.length, 36); assert.deepEqual(L, [...L].sort((a, b) => b - a)); near(L[0], (1 + 97.5 / 20) / 2);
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
  assert.deepEqual(mk({}, { deals: [], pending: [{ id: 'd1' }] }).st('me'), [['r', 'wait']], 'an offer not answered yet'); assert.deepEqual(mk({}, { deals: [], pending: [{ id: 'd1', declined: true }] }).st('me'), [['r', 'deal']]);
  assert.equal(mk({}).run('maxDeals()'), 5); assert.equal(mk({ tr: 2, ln: 'freight' }).run('maxDeals()'), 6); assert.equal(mk({ tr: 2, ln: 'eng' }).run('maxDeals()'), 5); assert.equal(mk({ tr: 3, ln: 'grand' }).run('maxDeals()'), 6); assert.equal(mk({ tr: 3, ln: 'hub' }).run('maxDeals()'), 7);
  /* tier III: a hub delivers 10% more, a Grand Terminal as a Freight Terminal does, and each is named */
  [v, , air] = flow(mk({ tr: 3, ln: 'hub' })); near(v, 1.1); assert.equal(air.ln, 'an Air Freight Hub'); [v, , air] = flow(mk({ tr: 3, ln: 'grand' })); near(v, 1.05); assert.equal(air.ln, 'a Grand Terminal');
  /* two such Airports open no more slots than the best of them */
  assert.equal(load({ nations: { me: nation('Me', [city('A', 0, [port({ tr: 3, ln: 'hub' })]), city('B', 9, [port({ tr: 2, ln: 'freight' })])]) } }).run('maxDeals()'), 7);
});

/* an order: 1,000 of each side a day by air, 100 by land and sea; the owner's words are in docs/air-routes.md */
test('an order of up to 1,000 a side flies; with nobody to fly it, land and sea carry 100 a day of its larger side', () => {
  assert.equal(RULES.order, 1000); assert.equal(RULES.land, 100);
  const deal = { id: 'd1', a: 'me', b: 'you', ag: ['timber', 1000], bg: ['goods', 400] }, mk = (b, o = {}) => load({ deals: [deal], nations: { me: nation('Me', [city('A', 0, [port(b)])], { air: [route('r', 'deal', 0, 30, { to: 'you', d: 'd1' })] }), you: nation('You', [city('B', 30)]) }, ...o });
  const flow = q => { q.c.d = { ...deal }; const v = q.run('trFlow(d,T,[])'); return [v, q.c.d]; };
  let [v, d] = flow(mk({})); assert.equal(v, 1); assert.equal(d.land, 0); assert.equal(mk({}).run('airShare(W.deals[0],T)'), 1);
  [v] = flow(mk({ tr: 2, ln: 'freight' })); near(v, 1.05); [v] = flow(mk({ tr: 3, ln: 'hub' })); near(v, 1.1);
  [v, d] = flow(mk({}, { war: [['me', 'you']] })); near(v, 0.05, 'a tenth, and half of it past the navy'); near(d.land, 0.1); assert.equal(d.air, null);
  const no = mk({}, { war: [['me', 'you']] }); near(no.run('airShare(W.deals[0],T)'), 0.1); assert.equal(no.run(`airShare({id:'x',ag:['food',100],bg:['oil',2]},T)`), 1, 'a deal of 100 needs no aircraft');
  assert.match(src, /const roundAmt=\(v,max=AIR_RULES\.land\)=>/); assert.match(src, /const trAmtMax=\(\)=>S\.trade&&S\.trade\.air\?AIR_RULES\.order:AIR_RULES\.land;/);
  assert.equal(src.match(/clamp\(Math\.round\(num\(x\.[gr]\[1\],1\)\*2\)\/2,0\.5,AIR_RULES\.order\)/g).length, 2, 'a record keeps an order of 1,000 as it was signed');
  assert.match(src, /const sh=airShare\(d,T\);req\[/, 'an order that waits for a flight takes no more of the output than land and sea carry');
});

test('the cargo burns oil by its size, both ways together, for the nation that flies it, and half from a Freight Terminal', () => {
  const { c, T, run } = load({ nations: { me: nation('Me', [city('A', 0)]), you: nation('You', [city('B', 30)]) } });
  const oil = (u, A) => run(`airCargo(${u},${JSON.stringify(A)})`);
  assert.equal(oil(2000, { t: 1, ln: '' }), 80); assert.equal(oil(25, { t: 1, ln: '' }), 1); assert.equal(oil(2000, { t: 2, ln: 'passenger' }), 80);
  for (const A of [{ t: 2, ln: 'freight' }, { t: 2, ln: 'eng' }, { t: 3, ln: 'hub' }, { t: 3, ln: 'grand' }]) assert.equal(oil(2000, A), 40);
  c.d = { air: { by: 'you', A: { t: 1, ln: '' }, cargo: 0 } }; c.dem = { oil: [3, 5] }; c.CS = { agg: [{ add: {} }, { add: {}, air: null }] };
  run('airFreight(d,500,T,dem,CS)'); near(c.d.air.cargo, 20); assert.deepEqual(J2(c.dem.oil), [3, 25]); assert.deepEqual(J2(c.CS.agg[1].air), { oil: 20, goods: 0 }); assert.equal(T.byId.you, 1);
  assert.match(src, /if\(d\.air\)airFreight\(d,qa\+qb,T,dem,CSt\);/, 'what is on board, not what was ordered');
});

test('an order by air finds its own flight, or says why it cannot; the flight opens with the offer', () => {
  const mk = (o = {}, you = 30, stock = { goods: 50 }) => load({ nations: { me: nation('Me', [city('A', 0), city('A2', 20)], { stock, ...o }), you: nation('You', you === null ? [city('B', 30, [])] : [city('B', you)]) } }), f = q => J2(q.run(`(({A,B,d,why})=>({a:A&&A.c,b:B&&B.c,d,why}))(airFor('you'))`));
  assert.deepEqual(f(mk()), { a: 20, b: 30, d: 10 }, 'the nearest pair');
  assert.deepEqual(f(mk({ air: [route('r', 'own', 20, 0)] })), { a: 0, b: 30, d: 30 }, 'the nearest with a gate free');
  assert.match(f(mk({ air: [route('r', 'own', 20, 0), route('q', 'own', 0, 20)] })).why, /^Every gate of your Airports within reach of You is taken/);
  assert.equal(f(mk({}, 95)).why, 'You is 35 hexes out of reach of your Airports and theirs.'); assert.equal(f(mk({}, null)).why, 'You has no finished Airport.'); assert.equal(f(mk({}, 30, { goods: 10 })).why, 'Opening the flight takes 30 goods more.');
  assert.equal(f(load({ nations: { me: nation('Me', [city('A', 0, [])]), you: nation('You', [city('B', 30)]) } })).why, 'You need a finished Airport first.');
  const q = mk(); q.run(`var n={...S.nation};airOpenDeal(n,airFor('you'),{id:'d1',w:'you'},true,NOW)`); const n = J2(q.c.n);
  assert.equal(n.stock.goods, 10); assert.deepEqual({ ...n.air[0], id: 0 }, { id: 0, k: 'deal', a: 20, b: 30, t: NOW, reg: 'meridian', to: 'you', d: 'd1', w: 1 }); assert.equal(q.run(`airClean(n.air,'meridian').length`), 1); assert.equal(q.run(`airClean(n.air,'meridian')[0].w`), 1);
});

test('the flight of a deal that is over is closed; the price of one nobody took is given back', () => {
  const own = { id: 'd1', w: 'you', g: ['timber', 500], r: ['goods', 100], t: NOW - DAY }, live = { id: 'd1', a: 'me', b: 'you' };
  const tidy = (o = {}) => { const q = load({ deals: o.active || [], nations: { me: nation('Me', [city('A', 0)], { deals: o.mine === undefined ? [own] : o.mine, air: [route('r', 'deal', 0, 30, { to: 'you', d: 'd1', ...(o.w ? { w: 1 } : {}) }), route('p', 'own', 0, 9)] }), ...(o.you === null ? {} : { you: nation('You', [city('B', 30)], o.you || {}) }) } }); const v = J2(q.run('airTidy(S.nation)')); return v && { left: v.L.map(r => r.id.slice(4) + (r.w || '')), back: v.back, shut: v.shut.length, on: v.on.length }; };
  assert.equal(tidy({ w: 1 }), null, 'still waiting'); assert.equal(tidy({ active: [live] }), null, 'flying');
  assert.deepEqual(tidy({ w: 1, active: [live] }), { left: ['r', 'p'], back: 0, shut: 0, on: 1 }, 'accepted');
  assert.deepEqual(tidy({ w: 1, you: { dealNo: ['d1'] } }), { left: ['p'], back: 1, shut: 1, on: 0 }, 'refused'); assert.deepEqual(tidy({ w: 1, mine: [] }), { left: ['p'], back: 1, shut: 1, on: 0 }, 'withdrawn');
  assert.deepEqual(tidy({ w: 1, mine: [{ ...own, t: NOW - 8 * DAY }] }), { left: ['p'], back: 1, shut: 1, on: 0 }, 'lapsed');
  assert.deepEqual(tidy({ mine: [] }), { left: ['p'], back: 0, shut: 1, on: 0 }, 'ended: what it cost was flown'); assert.deepEqual(tidy({ mine: [{ ...own, e: NOW - 1 }] }), { left: ['p'], back: 0, shut: 1, on: 0 }, 'its last day has passed');
  assert.equal(tidy({ w: 1, you: null }), null, 'a record that is not here says nothing'); assert.equal(tidy({ mine: [{ ...own, a: 1 }], you: { deals: [{ id: 'd1' }] } }), null);
  assert.deepEqual(tidy({ mine: [{ ...own, a: 1 }], you: { deals: [] } }), { left: ['p'], back: 0, shut: 1, on: 0 }, 'they ended a deal of theirs that you flew');
});

test('passengers bring Tourism while they fly: +2 a route, +3 from a terminal for them, +1 where they land, 15 at most', () => {
  const T0 = RULES.tour; assert.deepEqual(J2(T0), { out: 2, top: 3, in: 1, max: 15 });
  const mk = (b, o = {}) => load({ nations: { me: nation('Me', [city('A', 0, [port(b)])], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30)]) }, ...o }), t = (q, id = 'me') => q.run(`airTourOf(T,T.byId.${id})`);
  assert.equal(t(mk({})), 2); assert.equal(t(mk({}), 'you'), 1); assert.equal(t(mk({ tr: 2, ln: 'passenger' })), 3); assert.equal(t(mk({ tr: 2, ln: 'freight' })), 2); assert.equal(t(mk({ tr: 3, ln: 'hub' })), 3); assert.equal(t(mk({}, { war: [['me', 'you']] })), 0, 'grounded');
  const far = load({ nations: { me: nation('Me', [city('A', 0, [port({ tr: 3, ln: 'grand' })])], { air: [{ ...route('f', 'far', 0), rg: 'north', to: 'x' }] }) } }); assert.equal(t(far), 3, 'long haul too');
  const many = load({ nations: { you: nation('You', [city('B', 30)]), ...Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['n' + i, nation('N' + i, [city('C' + i, 40 + i)], { air: [route('r' + String.fromCharCode(97 + i), 'pax', 40 + i, 30, { to: 'you' })] })])) } });
  assert.equal(t(many, 'you'), 15, 'twenty arrivals: all of them count since 31 December 2026, up to the limit of fifteen');
  /* n.airt keeps what the figure has of it, so that it comes and goes and never twice */
  const q = mk({}), sync = (n, w) => { q.c.n = n; q.c.w = w; const r = q.run('airTourSync(n,w)'); return [r, q.c.n.s.tour, q.c.n.airt]; };
  const n = { s: { tour: 50 } }; assert.deepEqual(sync(n, 5), [true, 55, 5]); assert.deepEqual(sync(n, 5), [false, 55, 5]); assert.deepEqual(sync(n, 2), [true, 52, 2]); assert.deepEqual(sync(n, 0), [true, 50, undefined]);
  const top = { s: { tour: 97 } }; assert.deepEqual(sync(top, 6), [true, 100, 3], 'what 100 cut off is not counted'); assert.deepEqual(sync(top, 6), [false, 100, 3]); top.s.tour = 90; assert.deepEqual(sync(top, 6), [true, 93, 6], 'and comes when there is room'); assert.deepEqual(sync(top, 0), [true, 87, undefined]);
  /* what a record says it has is held to the most there can be */
  const h = v => { q.c.a = { reg: 'meridian' }; q.c.b = { airt: v }; q.run('NORM_HOOKS[0](a,b)'); return q.c.a.airt; }; assert.equal(h(7), 7); for (const v of [16, -1, 0, '5', NaN, null]) assert.equal(h(v), undefined);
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

test('a shared airline: every flight from its hub, the oil shared by all, and only while a member', () => {
  const V = { id: 'me_abcdef', k: 'air', p: ['me', 'you', 'zed'], a: 'me', m: ['me', 'you', 'zed'], c: [0, 30, 40], nm: 'Blue Air' };
  const q = load({ nations: { me: nation('Me', [city('A', 0)]), you: nation('You', [city('B', 30)]), zed: nation('Zed', [city('C', 40)]) }, ventures: [V] }), L = id => [...q.run(`airJoint(T,'${id}',NOW)`)];
  for (const id of ['me', 'you', 'zed']) { assert.deepEqual(L(id).map(o => [o.A.c, o.B.c]), [[0, 30], [0, 40]]); near(L(id).reduce((a, o) => a + o.oil, 0), (2 * RULES.oil[0] + 70 / RULES.oil[1]) / 3, id); }
  assert.equal(L('other').length, 0);
});

test('a long-haul flight needs tier III, a gate and an open region; it earns by the nation’s own Tourism', () => {
  const far = (o = {}) => ({ id: 'air-long', k: 'far', a: 0, t: NOW - DAY, reg: 'meridian', rg: 'north', to: 'npc-n', ...o });
  const mk = (p, r = {}, more = []) => load({ nations: { me: nation('Me', [city('A', 0, [port(p)])], { s: { tour: 60 }, air: [far(r), ...more] }) } });
  assert.deepEqual(mk({ tr: 3, ln: 'hub' }).st('me'), [['long', '']]); assert.deepEqual(mk({ tr: 2, ln: 'eng' }).st('me'), [['long', 'low']]); assert.deepEqual(mk({}).st('me'), [['long', 'low']]);
  for (const rg of ['shut', 'hidden', 'nowhere']) assert.deepEqual(mk({ tr: 3, ln: 'hub' }, { rg }).st('me'), [['long', 'shut']], rg);
  const g = ln => { const q = mk({ tr: 3, ln }); return q.run('airFar(T,airList(T,0)[0],0,NOW)'); };
  near(g('hub'), (1 + 60 / 20) * RULES.far.x * RULES.term); near(g('grand'), (1 + 60 / 20) * RULES.far.x * RULES.grand);
  const d = mk({ tr: 3 }).run(`[airFarD('north'),airFarD('north','meridian'),airFarD('meridian','north'),airFarD('south')]`);
  assert.equal(d[0], d[1]); assert.equal(d[0], d[2], 'as far there as back'); for (const x of d) assert.ok(x >= RULES.far.d[0] && x <= RULES.far.d[1]);
  /* in the economy: goods for the nation, oil at half the rate, and no other nation gains */
  const q = mk({ tr: 3, ln: 'hub' }); q.c.prod = Object.fromEntries(RES.map(r => [r, [0]])); q.c.dem = Object.fromEntries(RES.map(r => [r, [0]])); q.run('rsEcon(T,prod,dem)');
  near(q.c.prod.goods[0], g('hub')); near(q.c.dem.oil[0], (RULES.oil[0] + d[0] / RULES.oil[1]) / 2);
});

test('a storm at either end delays a route; its passengers pay for the share of the past day that flew', () => {
  const HR = 36e5, mk = wx => load({ wx, nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30)]) } });
  const g = (q, fly = true) => q.run(`airPax(T,airList(T,${q.i('me')})[0],${q.i('me')},${fly},NOW)`), storm = q => J2(q.run(`airStorm({a:0,b:30},NOW)`));
  near(g(mk([])), 3.5); assert.equal(storm(mk([])), null);
  /* six hours of storm until an hour ago: nothing is delayed now, and a quarter of the day is lost, at both ends of the route */
  let q = mk([[30, 'storm', NOW - 7 * HR, NOW - HR]]); assert.equal(storm(q), null); near(g(q), 3.5 * 0.75); near(g(q, false), 1.75 * 0.75);
  q = mk([[0, 'storm', NOW - HR, NOW + HR]]); assert.equal(storm(q).c, 0); assert.ok(g(q) > 3.5 * 0.9 && g(q) < 3.5, 'one that has just begun has taken little yet');
  near(g(mk([[0, 'storm', NOW - 6 * HR, NOW - 2 * HR], [30, 'storm', NOW - 4 * HR, NOW]])), 3.5 * 0.75, 'both ends at once count once'); near(g(mk([[0, 'rain', NOW - 9 * HR, NOW + HR]])), 3.5, 'rain delays nothing');
  assert.deepEqual(mk([[0, 'storm', NOW - HR, NOW + HR]]).st('me'), [['r', '']], 'delayed is not grounded: the route keeps flying again by itself');
  /* near is enough: ten hexes from its edge, four from its middle */
  assert.equal(storm(mk([[44, 'fog', NOW - HR, NOW + HR]])).c, 30); assert.equal(storm(mk([[45, 'fog', NOW - HR, NOW + HR]])), null); assert.equal(mk([[44, 'fog', NOW - HR, NOW + HR]]).run('airClears(30,NOW)'), HR);
  /* the same on every page within the same half hour */
  const same = [0, 9e5].map(d => mk([[30, 'storm', NOW - 7 * HR, NOW - HR]]).run(`airLate({a:0,b:30},NOW+${d})`)); assert.equal(same[0], same[1]);
});

test('an airline’s name and paint are cleaned, and a nation without them has some of its own', () => {
  const { c, run } = load(), C = v => { c.V = v; return J2(vm.runInContext('airlineClean(V)', c)); }, O = n => { c.V = n; return J2(vm.runInContext('airlineOf(V)', c)); };
  assert.deepEqual(C({ n: '  Three   Seas ', c: 1, b: 2, p: 3, x: 9 }), { n: 'Three Seas', c: 1, b: 2, p: 3 }); assert.deepEqual(C({ n: '', c: 0, b: 0, p: 0 }), { n: '', c: 0, b: 0, p: 0 });
  for (const v of [null, 'x', {}, { n: 'ab', c: 1, b: 1, p: 1 }, { n: 'x'.repeat(RULES.nm[1] + 1), c: 1, b: 1, p: 1 }, { n: 'Good Air', c: 99, b: 1, p: 1 }, { n: 'Good Air', c: 1, b: 1, p: 1.5 }]) assert.equal(C(v), null, JSON.stringify(v));
  assert.equal(C({ n: '<b>Air</b>', c: 1, b: 1, p: 1 }).n, 'b Air /b');
  assert.equal(O({ name: 'Zed' }).n, 'Zed Airways'); assert.deepEqual(O({ name: 'Zed' }), O({ name: 'Zed' })); assert.equal(O({ name: 'Zed', aln: { n: 'Blue Air', c: 1, b: 2, p: 0 } }).n, 'Blue Air');
  assert.equal(run('AIR_PAINT.length'), 24); assert.equal(run('AIR_LIV.length'), 6); assert.equal(new Set(run('AIR_PAINT')).size, 24);
  /* without a livery of its own: its flag's colours, as near as the paints come, and never one twice */
  const F = O({ name: 'Zed', flag: { c: ['#C8102E', '#FFFFFF'] } }); assert.equal(run('AIR_PAINT')[F.c], '#c3322f'); assert.equal(run('AIR_PAINT')[F.b], '#ffffff'); assert.notEqual(O({ name: 'Zed', flag: { c: ['#FFFFFF', '#FFFFFF'] } }).b, O({ name: 'Zed', flag: { c: ['#FFFFFF', '#FFFFFF'] } }).c);
});

test('a logo is kept as a few numbers and the name of an emblem, never a drawing', () => {
  const { c, run } = load(), good = { m: 'swallow', g: 1, k: 0, f: 0, a: 20, l: 8, t: 0, x: 0, z: 0, w: 0, o: 0 }, C = v => { c.V = v; return J2(vm.runInContext('airLogoClean(V)', c)); };
  assert.deepEqual(C({ ...good, extra: '<svg>' }), good); for (const m of ['flag', 'initials', 'c-owl', 'c-saintpending']) assert.equal(C({ ...good, m }).m, m);
  for (const m of ['', 'x', 'c-', 'C-OWL', '<b>', 'c-al-jet', 'a'.repeat(17), 7, null]) assert.equal(C({ ...good, m }), null, String(m));
  const N = run('AIR_LOGO'); for (const k of Object.keys(N)) { for (const v of [-1, N[k], 1.5, '1', undefined]) assert.equal(C({ ...good, [k]: v }), null, `${k}: ${v}`); }
  assert.equal(C({ ...good, a: 0 }), null, 'an emblem in the badge’s own colour is no logo');
  /* a bad logo leaves the airline its name and paint */
  c.V = { n: 'Blue Air', c: 1, b: 2, p: 5, lg: { ...good, g: 99 } }; assert.deepEqual(J2(vm.runInContext('airlineClean(V)', c)), { n: 'Blue Air', c: 1, b: 2, p: 5 });
});

test('the server asks for a finished Airport in the saved record of each', () => {
  const rec = { cities: [{ c: 5, b: [port()] }, { c: 6, b: [port({ d: NOW + 1 })] }, { c: 7, b: [{ k: 'rail', d: 1 }] }, null, { c: 8 }] };
  assert.equal(J.jvAirport(rec, 5, NOW), true); for (const c of [6, 7, 8, 9]) assert.equal(J.jvAirport(rec, c, NOW), false, 'hex ' + c); for (const r of [null, {}, { cities: 'x' }]) assert.equal(J.jvAirport(r, 5, NOW), false);
});

test('its place in the game: eager rules, beside the venture rules, and every table of the kinds knows the air route', () => {
  assert.match(SRC, /^\/\*@eager: /);
  assert.ok(WAR.indexOf('const AIR_RULES=') < WAR.indexOf('const JV={calls:') && WAR.includes('const AIR={memo:new WeakMap(),wx:'), 'constants the cities read before the dated parts run');
  assert.match(src, /if\(V\.k==='air'\)return L\.c\.every\(\(c,s\)=>!s\|\|airPairOk\(T,L\.c\[0\],ix\[0\],c,ix\[s\],now\)\);/, 'jvWhole: no land between is asked for, and every station is within reach of the first');
  assert.match(src, /if\(d\.sus\|\|d\.air\)continue;const ai=/, 'a deal sent by air is on no sea lane');
  assert.match(src, /JV_RULES\.kinds\.filter\(q=>q!=='air'\)/, 'the Ventures form does not offer it: the Air routes page does');
  assert.match(src, /JV\.docs=m;JV\.rev\+\+;[^\n]*\n    if\(\['diplomacy','visit','airroutes'\]\.includes\(S\.view\)/, 'the page is drawn again when the server files or changes a venture');
  assert.match(src, /JV_RULES\.line\.kinds\.filter\(q=>q!=='air'\)/, 'nor a shared airline');
  assert.ok(J.JV_CALL.kinds.includes('air') && J.JV_CALL.kinds.includes('lair') && J.JV_LINE.kinds.includes('air')); assert.deepEqual(J.JV_LAND, ['road', 'rail']);
});

test('the World map’s layer is off until it is chosen, and its toggle stands with the routes', () => {
  const M = read('2026-12-29-air-map.js'); assert.ok(!/^\/\*@eager/.test(M), 'it loads after the game');
  assert.match(M, /const airOn=\(\)=>mapOpt\('mp-air',false\)===true;/); assert.match(M, /data-mp-opt="air"/);
  assert.match(src, /\['move','Movement',[^\]]*netview\|air\)"/); assert.match(src, /clean:\{[^}]*air:false/); assert.match(src, /economy:\{[^}]*air:true/);
  /* the aircraft: a paint for each pattern */
  assert.equal(M.match(/paint:\[(.*?)\]\};/s)[1].split("','").length, 6);
});

/* ── part 4 (30 December 2026): 2026-12-30-air-skies.js ── */
const zero = q => { q.c.prod = Object.fromEntries(RES.map(r => [r, q.c.T.list.map(() => 0)])); q.c.dem = Object.fromEntries(RES.map(r => [r, q.c.T.list.map(() => 0)])); q.run('rsEcon(T,prod,dem)'); return q; };
const WEEK = Date.UTC(2026, 11, 28), old = (id, c, o = {}) => city(id, c, [port({ s: WEEK - 20 * DAY, d: WEEK - 15 * DAY, ...o })]);

test('closed airspace, a landing fee and the two dates are cleaned as a record is read', () => {
  const { c, run } = load(), C = (f, v) => { c.V = v; return J2(vm.runInContext(`${f}(V)`, c)); };
  assert.deepEqual(C('airShutClean', { a: { t: 5, x: 1 }, b: { t: 'x' }, c: null, d: { t: 6 } }), { a: { t: 5 }, d: { t: 6 } });
  assert.equal(Object.keys(C('airShutClean', Object.fromEntries('abcdefgh'.split('').map(k => [k, { t: 1 }])))).length, RULES.shut.max);
  for (const v of [null, [], 'x', {}, { a: 1 }]) assert.equal(C('airShutClean', v), null, JSON.stringify(v));
  assert.deepEqual(C('airTollClean', { p: 20, t: 7, x: 1 }), { p: 20, t: 7 }); assert.deepEqual(C('airTollClean', { p: 0, t: 7 }), { p: 0, t: 7 }, 'none is kept too: its day of waiting runs');
  for (const v of [null, { p: 15, t: 7 }, { p: 50, t: 7 }, { p: 20 }, { p: '20', t: 7 }]) assert.equal(C('airTollClean', v), null, JSON.stringify(v));
  c.n = { airsh: 1, airs0: 2, airlo: 3 }; run(`NORM_HOOKS.forEach(f=>f(n,{airs0:9,airlo:-1,airtl:{p:10,t:1}}))`); assert.deepEqual(J2(c.n), { airtl: { p: 10, t: 1 }, airs0: 9 });
});

test('open skies: a route costs half, no fee is asked, and a closed airspace opens', () => {
  const mk = (skies, you = {}) => load({ skies, nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30)], you) } });
  assert.deepEqual(J2(mk([]).run(`airPrice('you')`)), plain(RULES.fee)); assert.deepEqual(J2(mk([['me', 'you']]).run(`airPrice('you')`)), { goods: RULES.fee.goods / 2 }); assert.deepEqual(J2(mk([['me', 'you']]).run(`airPrice('')`)), plain(RULES.fee), 'a route of one’s own is no treaty’s');
  const shut = { airsh: { me: { t: 1 } }, airtl: { p: 40, t: 1 } };
  assert.deepEqual(mk([], shut).st('me'), [['r', 'sky']]); assert.deepEqual(mk([['me', 'you']], shut).st('me'), [['r', '']]);
  assert.equal(mk([], shut).run('airToll(T,T.byId.me,T.byId.you)'), 0.4); assert.equal(mk([['me', 'you']], shut).run('airToll(T,T.byId.me,T.byId.you)'), 0);
  assert.deepEqual(load({ nations: { me: nation('Me', [city('A', 0)], { airsh: { you: { t: 1 } }, air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30)]) } }).st('me'), [['r', 'sky']], 'it works both ways');
  /* the offer of an order pays that half, and says so in the record, so that a no gives back what was paid */
  const q = mk([['me', 'you']]); q.c.W.nations.me.air = undefined; q.c.W.nations.me.stock = { goods: 25 }; const f = q.run(`airFor('you',NOW)`); assert.equal(f.why, undefined);
  q.c.n = q.c.W.nations.me; q.c.f = f; q.run(`airOpenDeal(n,f,{id:'d9',w:'you'},true,NOW)`); assert.equal(q.c.n.stock.goods, 5); assert.equal(q.c.n.air[0].h, 1);
  q.c.n.deals = []; q.c.n.updatedAt = 5; assert.equal(q.run('airTidy(n,NOW)').back, 0.5);
  assert.deepEqual(J2(q.run(`airClean([{...n.air[0]}],'meridian')`))[0].h, 1, 'and it is kept');
  assert.match(mk([], shut).run(`airFor('you',NOW)`).why, /You has closed its airspace to you/);
});

test('a flight goes round the land of a nation that shut it out, for more oil and no less reach', () => {
  const land = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [15 + i, 'wall'])), mk = (o, w = {}) => load({ owner: land, nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 40, { to: 'you' })] }), you: nation('You', [city('B', 40)]), wall: nation('Wall', [city('W', 15)], o) }, ...w });
  const q = o => J2(o.run('airList(T,T.byId.me)[0]')), a = q(mk({})), b = q(mk({ airsh: { me: { t: 1 } } }));
  assert.equal(a.rd, null); assert.equal(a.oil, RULES.oil[0] + 40 / RULES.oil[1]); assert.equal(b.st, '', 'it still flies, at the very end of its reach'); assert.equal(b.rd.n, 6); near(b.oil, RULES.oil[0] + 46 / RULES.oil[1]);
  assert.equal(q(mk({ airsh: { you: { t: 1 } } })).rd, null, 'closed to another'); assert.equal(q(mk({ airsh: { me: { t: 1 } } }, { skies: [['me', 'wall']] })).rd, null, 'open skies');
  assert.equal(mk({ airsh: { me: { t: 1 } } }).run('airRound(T,T.byId.you,0,40).n'), 0, 'the other nation of the route is not shut out');
  /* in the economy */
  near(zero(mk({ airsh: { me: { t: 1 } } })).c.dem.oil[0], RULES.oil[0] + 46 / RULES.oil[1]);
});

test('a landing fee moves part of the goods to the host and scares visitors away: the highest fee brings less than the one below', () => {
  const mk = p => load({ nations: { me: nation('Me', [city('A', 0)], { s: { tour: 60 }, air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [city('B', 30)], { s: { tour: 80 }, ...(p ? { airtl: { p, t: 1 } } : {}) }) } });
  const of = p => J2(mk(p).run('airPaxOf(T,airList(T,0)[0],0,NOW)')), none = of(0); near(none.fly, 5); near(none.host, 2); assert.equal(none.toll, 0);
  for (const p of RULES.toll.p.slice(1)) { const f = p / 100, k = 1 - RULES.toll.crowd * f * f, o = of(p); near(o.fly, 5 * k * (1 - f)); near(o.toll, 5 * k * f); near(o.host, 2 * k + 5 * k * f); near(o.all, 5 * k); }
  const host = RULES.toll.p.map(p => of(p).host), fly = RULES.toll.p.map(p => of(p).fly); assert.ok(host[1] > host[0] && host[2] > host[1]); assert.ok(host[4] < host[3], `a fee of 40% brings less than 30%: ${host}`); for (let i = 1; i < 5; i++) assert.ok(fly[i] < fly[i - 1]);
  const q = zero(mk(20)); near(q.c.prod.goods[0], of(20).fly); near(q.c.prod.goods[1], of(20).host);
  assert.equal(load({ nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 30, { to: 'comp' })] }) }, npc: { comp: [{ c: 30, nm: 'Hub', cap: true }] } }).run('airToll(T,T.byId.me,T.byId.comp)'), 0, 'a computer nation asks none');
});

test('the destination of the week: from Monday, the same for all, a computer nation and a player in turn, a nation once', () => {
  const q0 = load(); for (const [d, w] of [[Date.UTC(1970, 0, 5), 1], [Date.UTC(1970, 0, 4, 23), 0]]) assert.equal(q0.run(`airWeekNo(${d})`), w); const w0 = q0.run(`airWeekNo(${NOW})`); assert.equal(q0.run(`airWeekAt(${w0})`), WEEK); assert.equal(new Date(WEEK).getUTCDay(), 1);
  const nations = { me: nation('Me', Array.from({ length: 10 }, (_, i) => old('M' + i, 100 + i))), you: nation('You', [old('B', 30)]), late: nation('Late', [city('L', 60, [port({ d: WEEK - 6 * DAY })])]) }, npc = { comp: [{ c: 40, nm: 'Hub', cap: true }], comp2: [{ c: 50, nm: 'Port', cap: true }] };
  const q = load({ nations, npc }), D = J2(q.run(`Array.from({length:60},(_,i)=>{const p=airDest(T,${w0}+i,NOW);return [p.c,!!T.list[p.hi].npc,T.list[p.hi].id];})`));
  D.forEach(([, npc], i) => assert.equal(npc, (w0 + i) % 2 === 0, 'week ' + i)); assert.deepEqual([...new Set(D.map(d => d[2]))].sort(), ['comp', 'comp2', 'late', 'me', 'you']);
  const L = load({ nations: { late: nations.late } }); assert.equal(L.run(`airDest(T,${w0},NOW)`), null, 'an Airport takes part once it stood a week when the week began'); assert.equal(L.run(`airDest(T,${w0 + 1},NOW).c`), 60);
  const n = id => D.filter(d => d[2] === id).length; assert.ok(n('you') >= 4 && n('me') <= 24, `ten Airports are drawn as one: ${n('you')} against ${n('me')}`);
  const again = load({ nations: { ...nations, me: { ...nations.me, updatedAt: 9 } }, npc }); assert.deepEqual(J2(again.run(`Array.from({length:60},(_,i)=>airDest(T,${w0}+i,NOW).c)`)), D.map(d => d[0]), 'the same on every device');
  /* with players alone, or computer nations alone, every week has one */
  assert.equal(load({ nations: { you: nations.you } }).run(`airDest(T,${w0},NOW).c`), 30); assert.equal(load({ npc: { comp: npc.comp } }).run(`airDest(T,${w0 + 1},NOW).c`), 40); assert.equal(load().run('airDest(T,undefined,NOW)'), null);
  /* what it gives: twice the goods for both, and a point of Tourism for the one who flies */
  const at = you => load({ nations: { me: nation('Me', [city('A', 0)], { air: [route('r', 'pax', 0, 30, { to: 'you' })] }), you: nation('You', [you]) } }), a = at(city('B', 30)), b = at(old('B', 30));
  const g = q => J2(q.run('airPaxOf(T,airList(T,0)[0],0,NOW)')); near(g(b).fly, g(a).fly * RULES.week.x); near(g(b).host, g(a).host * RULES.week.x);
  assert.equal(b.run('airTourOf(T,0,NOW)') - a.run('airTourOf(T,0,NOW)'), RULES.week.tour); assert.equal(b.run('airTourOf(T,1,NOW)'), a.run('airTourOf(T,1,NOW)'));
});

test('the rules stand in the first script, the notices after it, and the words name the numbers', () => {
  assert.match(SKIES, /^\/\*@eager: /); assert.match(HONOURS, /^\/\*@eager: /); assert.ok(!/^\/\*@eager/.test(MORE));
  assert.deepEqual(plain(RULES.toll.p), [0, 10, 20, 30, 40]); assert.ok(1 - RULES.toll.crowd * (RULES.toll.p.at(-1) / 100) ** 2 > 0); assert.equal(TREATIES.fx.skies, 0.5);
  const A = [...HONOURS.matchAll(/^achDef\('air','(air-[a-z0-9]+)','([bsgpx])'/gm)]; assert.equal(A.length, 10); assert.equal(new Set(A.map(a => a[1])).size, 10); assert.ok(A.every(a => a[2] !== 'x'), 'an Obsidian one would have to be secret');
});

/* the achievements' part over the same world: what a commit counts, and what each achievement reads */
function honours(w, me) {
  const L = load(w); vm.runInContext(`var COMMIT_HOOKS=[],ACH_CATS=[['nat','Nation'],['odd','Odd and secret']],ACH_CAT={},A={},gbBump=(n,k,by)=>{n.tly=n.tly||{};n.tly[k]=(n.tly[k]||0)+by;},achDef=(c,id,t,name,d,goal,val)=>{A[id]={c,t,name,d,goal,val};},achYes=v=>v?1:0,aT=(x,k)=>(x.n.tly||{})[k]||0,aKeys=(x,p)=>Object.keys(x.n.tly||{}).filter(k=>k.startsWith(p)).length,aTyK=(x,k)=>W.skies.length,economy=()=>({active:W.econ||[]});`, L.c);
  vm.runInContext(HONOURS, L.c, { filename: '2026-12-30-air-achievements.js' }); L.c.n = me || L.c.W.nations.me;
  return { ...L, save: (now = NOW) => { L.c.t = now; L.run('COMMIT_HOOKS.forEach(f=>f(n,null,t))'); return J2(L.c.n); }, val: (id, now = NOW) => { L.c.t = now; return L.run(`A['${id}'].val({n,now:t})`); }, A: J2(L.run('Object.fromEntries(Object.entries(A).map(([k,a])=>[k,{c:a.c,t:a.t,goal:a.goal,d:a.d}]))')) };
}

test('the airline’s achievements: ten, in a category of their own, none of them secret or obsidian', () => {
  const { A, run } = honours({ nations: { me: nation('Me', [city('A', 0)]) } });
  assert.equal(Object.keys(A).length, 10); for (const [id, a] of Object.entries(A)) { assert.equal(a.c, 'air', id); assert.match(a.t, /^[bsgp]$/, id); assert.ok(a.goal >= 1, id); assert.doesNotMatch(a.d, /undefined|NaN/, id); }
  assert.deepEqual(J2(run('ACH_CATS')).map(c => c[0]), ['nat', 'air', 'odd'], 'before Odd and secret'); assert.equal(A['air-all'].goal, 12); assert.equal(A['air-regions'].goal, 4, 'the four other regions that are open');
});

test('what a commit counts: open routes only, an offer that waits is none yet', () => {
  const wait = route('w', 'deal', 0, 30, { to: 'you', d: 'd1', w: 1 }), mk = air => honours({ nations: { me: nation('Me', [city('A', 0)], { air }), you: nation('You', [city('B', 30)]) } });
  let h = mk([wait]), n = h.save(); assert.equal(n.tly, undefined); assert.equal(n.airs0, undefined); assert.equal(h.val('air-first'), 0); assert.equal(h.val('air-all'), 0);
  h = mk([wait, route('p', 'pax', 0, 30, { to: 'you', t: NOW - 5 * DAY })]); n = h.save(); assert.equal(n.tly['air:open'], 1); assert.equal(n.airs0, NOW - 5 * DAY, 'since the oldest route, for a record from before'); assert.equal(h.val('air-first'), 1); assert.equal(h.val('air-all'), 1);
  assert.equal(h.save().tly['air:open'], 1, 'counted once'); assert.equal(h.val('air-days30'), 5); assert.equal(h.val('air-days30', NOW + 25 * DAY), 30); assert.equal(h.val('air-days100', NOW + 95 * DAY), 100);
  h.c.n.air = []; n = h.save(); assert.equal(n.airs0, undefined, 'nothing flies, nothing is counted'); assert.equal(h.val('air-days30'), 0); assert.equal(h.val('air-first'), 1, 'once is enough');
});

test('regions, the full hold and the destination of the week are counted once each', () => {
  const far = rg => route('f' + rg, 'far', 0, undefined, { rg, to: 'npc-x' });
  let h = honours({ nations: { me: nation('Me', [city('A', 0, [port({ tr: 3, ln: 'hub' })])], { air: [far('north'), far('west')] }) } }), n = h.save(); assert.equal(h.val('air-regions'), 2); assert.equal(h.val('air-far'), 1); h.c.n.air = [far('south')]; h.save(); assert.equal(h.val('air-regions'), 3, 'not all at once');
  const order = u => honours({ econ: [{ id: 'd1', a: 'me', b: 'you', ag: ['oil', u], bg: ['food', 10], air: { by: 'me' } }], nations: { me: nation('Me', [city('A', 0)], { air: [route('d', 'deal', 0, 30, { to: 'you', d: 'd1' })] }), you: nation('You', [city('B', 30)]) } });
  h = order(RULES.order - 1); h.save(); assert.equal(h.val('air-order'), 0); h = order(RULES.order); h.save(); assert.equal(h.val('air-order'), 1);
  const dest = b => { const q = honours({ nations: { me: nation('Me', [city('A', 0)], { air: [route('p', 'pax', 0, b, { to: b === 30 ? 'you' : 'other' })] }), you: nation('You', [old('B', 30)]), other: nation('Other', [old('C', 20)]) } }); q.save(); return q; };
  const at = dest(30).run('airDest(T,undefined,NOW).c'); assert.ok(at === 20 || at === 30, 'one’s own is too young to be drawn'); for (const b of [20, 30]) assert.equal(dest(b).val('air-dest'), b === at ? 1 : 0, `${b}, the destination is ${at}`);
});

/* ── where a route starts (31 December 2026; the owner: "I click one city and it switches automatically over to another
   one, I just want a route from that city") ── the page itself (game/lazy/airroutes.js) over the rules above. o: what is
   chosen on it (AIRP); makes: what the city on a hex makes a day, in goods */
const PAGE = fs.readFileSync(new URL('../game/lazy/airroutes.js', import.meta.url), 'utf8');
function page(w, o = {}, makes = {}) {
  const q = load(w); q.c.window = {}; vm.runInContext(PAGE, q.c, { filename: 'airroutes.js' }); q.c.CT = Object.entries(makes).map(([c, v]) => [+c, { dist: [], buildOutput: { goods: v } }]);
  q.run(`cityState=()=>({agg:AGG,byCell:new Map(CT)});
    var AIRP={v:'reach',fr:null,to:null,tab:'',cam:null,d:'',m:'',al:{hub:null,st:[]},...${JSON.stringify(o)}},JVX=JV,u=window.EdictumLazy.airroutes({S,AIRP,AIR_RULES,JV:JVX,OBS:null,OPP:()=>false,num0,fmt0,fmtAmt:v=>String(Math.round(v*10)/10),esc:s=>s,list,myId,nameOf,hexDist,wrapDx,atWar,sxEmb,stockNow,lacking,cityState,
      airPorts,airReach,airOil,airIs,airRound,airPaxOf,airCityMakes,airShare,airCargo,airByDeal,airDeals,airShutTo,airPrice,airSkies,airList,airIncoming,mpNets});
    var at=c=>airPorts(T).at.get(c),st=W=>W&&{a:W.A.c,d:W.d,free:W.free,in:W.in};`);
  return { ...q, from: c => J2(q.run(`st(u.from(T,at(${c})))`)), auto: c => J2(q.run(`st(u.auto(T,at(${c})))`)), other: () => J2(q.run('u.otherStart(T,u.route(T,NOW),NOW)||null')) };
}
const big = (tr, ln) => [port({ tr, ln })], rich = { stock: { food: 900, timber: 900, iron: 900, oil: 900, goods: 900 } };

test('the city chosen as the start is where the route starts, whatever else could fly it', () => {
  const w = { nations: { me: nation('Me', [city('A', 0), city('B', 10), city('C', 20, big(3, 'grand'))], rich), you: nation('You', [city('D', 22)]) } };
  for (const fr of [0, 10, 20]) for (const to of [0, 10, 20, 22]) if (fr !== to) assert.equal(page(w, { fr }).from(to).a, fr, `${fr} to ${to}`);
  /* also when it cannot: out of reach, or without a gate free. It says so, and does not change */
  const far = { nations: { me: nation('Me', [city('A', 0), city('B', 60)], { ...rich, air: [route('r', 'own', 0, 60)] }), you: nation('You', [city('D', 90)]) } };
  assert.deepEqual(page(far, { fr: 0 }).from(90), { a: 0, d: 90, free: 0, in: false }); assert.equal(page(far).from(90).a, 60);
  /* a start that is gone is no start */
  assert.equal(page(w, { fr: 7 }).from(22).a, page(w).auto(22).a);
});

test('without one, the start is the Airport that leaves the most after oil, not the one with the most reach to spare', () => {
  /* a Freight Terminal 50 hexes off with 40 to spare, and a small Airport next door with 35: until 31 December the first was
     taken, though it earns the same by visitors and burns more */
  const near = { nations: { me: nation('Me', [city('A', 130, big(2, 'freight')), city('B', 175)], rich), you: nation('You', [city('D', 180)]) } };
  assert.equal(page(near).auto(180).a, 175);
  /* a Passenger Terminal earns more by its visitors, and is worth a few hexes; not any number of them */
  const term = d => ({ nations: { me: nation('Me', [city('A', 100 - d, big(2, 'passenger')), city('B', 105)], rich), you: nation('You', [city('D', 100)]) } });
  const left = (q, a) => q.run(`(()=>{const A=at(${a}),B=at(100),d=hexDist(A.c,B.c);return airPaxOf(T,{A,B,j:B.hi,r:{k:'pax'}},T.byId.me).fly-airOil(d,A);})()`);
  for (const d of [8, 85]) { const q = page(term(d)); assert.equal(q.auto(100).a, left(q, 100 - d) > left(q, 105) ? 100 - d : 105, `${d} hexes`); } assert.equal(page(term(8)).auto(100).a, 92);
});

test('it passes over an Airport without a gate free, one out of reach, and a pair that is flown already', () => {
  const me = air => nation('Me', [city('A', 0), city('B', 10), city('C', 25)], { ...rich, air }), w = air => ({ nations: { me: me(air), you: nation('You', [city('D', 30)]) } });
  assert.equal(page(w([])).auto(30).a, 25); assert.equal(page(w([route('r', 'own', 25, 0)])).auto(30).a, 10, 'the gate of C is taken');
  assert.deepEqual(page(w([route('r', 'own', 25, 0), route('s', 'own', 10, 0), route('t', 'own', 0, 25)])).auto(30).free, 0, 'all are taken: one is still named, and the page says that it is full');
  /* between one's own cities: B to A flies already, so A is reached from C */
  assert.equal(page(w([route('r', 'own', 0, 10)]), {}, { 0: 50, 10: 50, 25: 50 }).auto(0).a, 25);
  assert.equal(page({ nations: { me: nation('Me', [city('A', 0)], rich) } }).auto(0), null, 'no other Airport');
});

test('a start that is full is not changed: its other end, or another city, is offered', () => {
  const w = air => ({ nations: { me: nation('Me', [city('A', 0), city('B', 10), city('C', 25)], { ...rich, air }), you: nation('You', [city('D', 30)]) } });
  const full = page(w([route('r', 'own', 0, 25)]), { fr: 0, to: 10 }), o = full.other();
  assert.deepEqual([o.fr, o.to, o.b], [10, 0, 'Start in B']); assert.match(o.t, /^B has 1 of 1 gate free/); assert.deepEqual(J2(full.run('[AIRP.fr,AIRP.to]')), [0, 10], 'only offered');
  const abroad = page(w([route('r', 'own', 0, 25)]), { fr: 0, to: 30 }).other(); assert.deepEqual([abroad.fr, abroad.to], [25, 30]);
  /* the same without a start chosen: every city but the end itself is full */
  assert.deepEqual((o => [o.fr, o.to])(page(w([route('r', 'own', 0, 25), route('s', 'own', 25, 0)]), { to: 10 }).other()), [10, 0]);
  /* the pair is flown already: from a third city it can be reached */
  assert.equal(page(w([route('r', 'own', 0, 10)]), { fr: 0, to: 10 }).other().fr, 25);
  /* nothing to offer: a gate is free as it is, or every city is full */
  assert.equal(page(w([]), { fr: 0, to: 10 }).other(), null); assert.equal(page(w([route('r', 'own', 0, 25), route('s', 'own', 10, 25), route('t', 'own', 25, 10)]), { fr: 0, to: 10 }).other(), null);
});

test('the bar offers passengers, the deal it was opened for, or a deal nobody flies once passengers fly', () => {
  const D = { id: 'd1', a: 'me', b: 'you', ag: ['food', 10], bg: ['timber', 10] }, w = air => ({ nations: { me: nation('Me', [city('A', 0, big(2, 'freight')), city('B', 5)], { ...rich, air }), you: nation('You', [city('D', 30)]) }, deals: [D] });
  const k = (air, o) => J2(page(w(air), { to: 30, ...o }).run('(Q=>[Q.k,Q.D&&Q.D.id,Q.own])(u.route(T,NOW))'));
  assert.deepEqual(k([]), ['pax', null, false]); assert.deepEqual(k([], { d: 'd1' }), ['deal', 'd1', false]); assert.deepEqual(k([route('p', 'pax', 5, 30, { to: 'you' })]), ['deal', 'd1', false]);
  assert.deepEqual(k([], { to: 5 }), ['own', null, true]);
  /* the start of a deal is chosen by what its cargo burns: a Freight Terminal halves that */
  assert.equal(page(w([]), { to: 30, d: 'd1' }).run('u.route(T,NOW).W.A.c'), 0);
});

/* ── what each route really brings (1 January 2027) ── every route of one's own said "+5% output in both cities", though a
   city counts once however many meet in it */
const gains = (air, { roads = [], makes = { 0: 100, 10: 60, 20: 40, 30: 20 } } = {}) => {
  const q = page({ nations: { me: nation('Me', [city('A', 0, big(3, 'hub')), city('B', 10, big(3, 'hub')), city('C', 20, big(3, 'hub')), city('D', 30, big(3, 'hub'))], { ...rich, air }) }, roads }, {}, makes);
  const on = new Set(air.filter(r => !r.off).flatMap(r => [r.a, r.b])); for (const [c, ct] of q.c.CT) if (on.has(c)) ct.airK = RULES.own;
  return Object.fromEntries(J2(q.run('[...u.ownGains(T,NOW)].map(([id,g])=>[id,{sum:g.sum,got:g.got,link:g.link}])')).map(([id, g]) => [id.slice(4), g]));
};
const late = (id, a, b, n) => route(id, 'own', a, b, { t: NOW - DAY + n });

test('a city’s 5% is put down to one route, so the routes together bring what the cities gain, and no more', () => {
  const g = gains([late('ab', 0, 10, 1), late('bc', 10, 20, 2), late('ca', 20, 0, 3)]);
  near(g.ab.sum, 8, 'both A and B'); assert.deepEqual(g.ab.got, ['A', 'B']); near(g.bc.sum, 2, 'C alone'); assert.deepEqual(g.bc.got, ['C']); near(g.ca.sum, 0, 'nothing is left'); assert.deepEqual(g.ca.got, []);
  near(Object.values(g).reduce((a, x) => a + x.sum, 0), 0.05 * (100 + 60 + 40), 'together once for every city');
  /* without the one that adds nothing the rest bring the same */
  const h = gains([late('ab', 0, 10, 1), late('bc', 10, 20, 2)]); near(h.ab.sum + h.bc.sum, g.ab.sum + g.bc.sum);
});

test('a route that joins a city to the capital is told apart from one that adds nothing', () => {
  const air = [late('bc', 10, 20, 1), late('ab', 0, 10, 2), late('ca', 20, 0, 3)], g = gains(air);
  assert.deepEqual(['bc', 'ab', 'ca'].map(k => g[k].link), ['C', 'B', ''], 'A is the capital: B by one flight, C by the next, and the third joins nothing new');
  assert.deepEqual(['bc', 'ab', 'ca'].map(k => gains(air, { roads: [0, 10, 20] })[k].link), ['', '', ''], 'a road joins them already');
  assert.deepEqual(gains([late('cd', 20, 30, 1)]).cd.link, '', 'two cities joined to each other, and not to the capital');
});

test('a route that is grounded brings nothing and takes no city’s part', () => {
  const g = gains([{ ...late('far', 0, 70, 1), off: 1 }, late('ab', 0, 10, 2)]); assert.equal(g.far, undefined); assert.deepEqual(g.ab.got, ['A', 'B']);
});

test('closing several: a city keeps its 5% while another route meets in it, and loses it with the last one', () => {
  const air = [late('ab', 0, 10, 1), late('bc', 10, 20, 2), late('ca', 20, 0, 3)], q = page({ nations: { me: nation('Me', [city('A', 0, big(3, 'hub')), city('B', 10, big(3, 'hub')), city('C', 20, big(3, 'hub'))], { ...rich, air }) } }, {}, { 0: 100, 10: 60, 20: 40 });
  for (const [, ct] of q.c.CT) ct.airK = RULES.own; const lost = L => q.run(`(()=>{const R=airList(T,T.byId.me,NOW).map(o=>({id:o.r.id,k:o.r.k,gain:u.ownGains(T,NOW).get(o.r.id).sum}));return u.closeCosts(T,NOW,R,R.filter(r=>${JSON.stringify(L.map(x => 'air-' + x))}.includes(r.id))).units;})()`);
  near(lost(['ab']), 0, 'A and B are still reached by the other two, though the board puts their 5% down to this one'); near(lost(['ca']), 0); near(lost(['ab', 'bc']), 3, 'only B has no other'); near(lost(['ab', 'bc', 'ca']), 10, 'all');
});
