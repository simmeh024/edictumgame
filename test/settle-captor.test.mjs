// A settlement on land won in war joins the nation that won it (31 December 2026): a nation that falls asleep leaves every
// city its record still names, those taken from it after its last save among them, and nobody can claim a hex that is a
// captor's already. 35 such settlements stood there on the day the first nations slept. Run with the referee's own
// freeCity() and the page's own code, cut from its source. Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { freeCity } from '../functions/free-cities.js';

const src = gameSource(), DAY = 864e5, HOUR = 36e5, NOW = Date.UTC(2026, 11, 31, 12), C = 777, ID = 'meridian_777', J = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const settled = () => new Promise(r => setImmediate(r));
const SET = { reg: 'meridian', c: C, nm: 'Port Elm', n0: 'Port Elm', f: 'fen', fn: 'Old Fen', pop: 20, at: NOW - DAY, t: NOW - DAY, k: 'left', st: 'settle', by: '', bt: 0, gw: {}, gt: {}, rf: {}, from: 'fen', sl: 1 };
const CONQ = { c: C, t: NOW - 10 * DAY, d: 'fen', w: 'fen', pp: 8 };

function store(docs) {
  const db = new Map(Object.entries(docs).map(([k, v]) => [k, J(v)]));
  const snap = p => ({ exists: db.has(p), id: p.split('/')[1], data: () => db.has(p) ? J(db.get(p)) : undefined, get: f => (db.get(p) || {})[f] });
  const D = { doc: p => ({ p, id: p.split('/')[1], get: async () => snap(p) }), runTransaction: async f => f({ get: async r => snap(r.p), set: (r, v) => db.set(r.p, J(v)) }) };
  return { db, D };
}
const claim = (D, uid = 'me', now = NOW) => freeCity(D, uid, { k: 'claim', id: ID }, { record: x => x.data(), regOf: x => x.get('reg'), now });

test('the referee takes off the people who came with the conquest, and gives none for a razed city', async () => {
  const of = async (rec, doc = {}) => { const s = store({ ['freeCities/' + ID]: { ...SET, ...doc }, 'nations/me': { reg: 'meridian', ...rec } }), r = await claim(s.D); return r.ok ? r.doc : r.why; };
  const full = 20 * 1.01, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} is not ${b}`);
  let d = await of({ conq: [CONQ] }); assert.equal(d.st, 'settled'); assert.equal(d.by, 'me'); near(d.pop, full - 8); near(d.tp, 8);
  d = await of({ conq: [{ ...CONQ, pp: 90 }] }); assert.equal(d.pop, 0, 'never below nothing');
  d = await of({ conq: [{ ...CONQ, pp: undefined }] }); near(d.pop, full); assert.equal(d.tp, 0, 'a conquest that brought nobody');
  d = await of({ conq: [CONQ, { ...CONQ, t: NOW - 5 * DAY, d: 'oss', pp: 7 }] }); near(d.tp, 8, 'lost and won back: counted once');
  d = await of({ conq: [{ ...CONQ, t: NOW - 60 * DAY }] }); near(d.pop, full); assert.equal(d.tp, 0, 'before the sleeper last saved: it took them off its count itself');
  d = await of({ conq: [{ ...CONQ, t: NOW - 40 * DAY }] }, { sv: NOW - 52 * DAY }); near(d.tp, 8, 'from when it was last seen, on record since');
  d = await of({ conq: [CONQ] }, { sl: undefined }); near(d.pop, full, 'a nation dissolved left only cities it held');
  d = await of({ conq: [CONQ], czr: [{ c: C, d: 'fen', t: NOW - 9 * DAY }] }); assert.equal(d.pop, 0); assert.equal(d.rz, 1);
  d = await of({ claims: [{ c: C, t: NOW }] }); near(d.pop, full); assert.equal(d.tp, undefined, 'claimed, as ever');
  assert.equal(await of({ conq: [{ ...CONQ, n: 'npc-x' }] }), 'held', 'a hex a computer nation took back'); assert.equal(await of({ conq: [{ ...CONQ, c: 5 }] }), 'held');
});

/* the page of the captor, with the referee behind it */
function page({ rec = {}, doc = {}, city = null, full = '', lose = () => false } = {}) {
  const s = store({ ['freeCities/' + ID]: { ...SET, ...doc } }), said = [], asked = [], clock = { t: NOW };
  const c = vm.createContext({ console, J, said, clock, rec: { name: 'Me', founded: 1, claims: [], conq: [CONQ], cities: [{ id: 'a', c: 1 }], log: [], ...rec }, city, full, ask: async d => {
    const r = await freeCity(s.D, 'me', d, { record: x => x.data(), regOf: x => x.get('reg'), now: clock.t }); asked.push(r.ok || r.why); if (lose()) throw new Error('lost'); return J(r); } });
  vm.runInContext(`const Date={now:()=>clock.t},DAY=${DAY},OBS=false,PV=null,COMMIT_HOOKS=[],timers=[],setInterval=f=>timers.push(f);
    const S={nation:rec,mode:'world',db:{}};let saveChecked=true,remoteDirty=false,remoteBusy=false,conflictPending=false,tabPassive=false,lost=false,ramp=0;
    const num0=v=>Number(v)||0,clone=J,myId=()=>'me',MAP={N:1e5},T0={byId:{me:0},list:[{me:true,n:S.nation}],owner:new Proxy({},{get:(o,k)=>+k===${C}&&!lost?0:-1})},territory=()=>T0,hash=s=>s.length,ppIdOk=v=>typeof v==='string'&&v.length>0;
    const ppN=v=>Math.round(v*1e4)/1e4,cityList=n=>n.cities,cqFull=()=>full,popNow=()=>100,ppRampLeft=()=>ramp,ppRampAdd=(n,p,t,k,at)=>{n.people=(n.people||0)+p;ramp+=p;},nameOf=x=>x,toast=t=>said.push(t),updateMapPanel=()=>{},redrawMaps=()=>{},passForget=()=>{},cpFmt=v=>v.toFixed(1)+'M',spendReady=()=>{};
    const cityState=()=>({byCell:new Map(city?[[${C},{hi:0,...city}]]:[])}),cpPop=ct=>ct.p,stockNow=n=>({...n.stock}),roundStock=s=>s,window={claude:{use:async()=>({fc:d=>ask(d)})}};
    ${cut('const FC={docs:', 'function fcConnect(){')}
    ${cut('function fcPop(', '/* how near this nation')}
    ${cut('function fcPrice(', '/* the free city')}
    ${cut('function fcPay(', '/* a city joins this nation')}
    ${cut('const FCJ_KEEP=', 'async function fcAct(')}
    ${cut('async function fcClaimNow(', '/* a settlement left a week rises')}
    ${cut('function fcHeir(', 'MAP_PANEL.push(')}
    function commit(n){n._dirty=true;S.nation=n;}const esc=v=>v;
    this.X={S,FC,T0,fcPut,fcHeir,tick:()=>timers.forEach(f=>f()),lose:v=>{lost=v;}};`, c);
  const X = c.X, hear = () => X.fcPut(ID, s.db.get('freeCities/' + ID)); hear();
  return { X, db: s.db, said, asked, clock, hear, n: () => X.S.nation, save() { const n = J(X.S.nation); delete n._dirty; s.db.set('nations/me', { reg: 'meridian', ...n }); X.S.nation._dirty = false; }, async tick(ms = 3e3) { clock.t += ms; X.tick(); await settled(); await settled(); } };
}
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 0.02, `${why || ''} ${a} is not ${b}`);

test('a settlement on won land joins its captor by itself, once: the city there keeps its name and past, and grows', async () => {
  const mine = { id: 'q1', c: C, nm: 'New Elm', cq: 'Old Fen', cf: 'fen', b: [{ k: 'market', d: 1 }] }, prt = { [C]: { f: 'fen', fn: 'Old Fen', n0: 'Port Elm', fb: 1, ft: NOW - 10 * DAY } };
  const p = page({ rec: { cities: [{ id: 'a', c: 1 }, mine], prt, ppa: { [C]: [8, NOW - 10 * DAY, 90] } }, city: { p: 9 } }); p.save();
  await p.tick(); assert.deepEqual(p.asked, [true]); const n = p.n();
  assert.deepEqual(J(n.cities[1]), mine, 'the city as it was'); assert.equal(n.cities.length, 2); assert.deepEqual(J(n.prt), prt, 'and its roots');
  near(n.people, 12.2); near(n.ppa[C][0], 9 + 12.2, 'its people and those who join'); near(n.ppa[C][2], 112.2);
  assert.equal(n.log[0].k, 'ppheld'); assert.equal(p.said.length, 1); assert.match(p.said[0], /Old Fen is gone, and Port Elm stands on land you won: 12\.2M people/);
  p.save(); p.hear(); for (let i = 0; i < 4; i++) await p.tick(61e3); assert.equal(p.asked.length, 1); near(p.n().people, 12.2, 'once');
});

test('without a city of its own there it gets the settlement as one, with those who came with the conquest living in it', async () => {
  const p = page(); p.save(); await p.tick(); const n = p.n();
  assert.equal(n.cities.length, 2); assert.equal(n.cities[1].nm, 'Port Elm'); assert.equal(n.cities[1].cq, 'a settlement'); near(n.people, 12.2); near(n.ppa[C][0], 20.2); assert.equal(n.prt[C].f, 'fen'); assert.equal(n.prt[C].fb, 1);
  const held = page({ rec: { prt: { [C]: { f: 'fen', fb: 1, ft: 5 } } } }); held.save(); await held.tick(); assert.equal(held.n().prt[C].ft, 5, 'its roots date from the conquest');
  const other = page({ city: { p: 30 } }); other.save(); await other.tick(); assert.equal(other.n().cities.length, 1, 'no second city on one hex'); near(other.n().ppa[C][0], 42.2);
  const f = page({ full: 'full' }); f.save(); await f.tick(); assert.equal(f.n().cities.length, 1); near(f.n().people, 12.2, 'no room for a city: its people come');
});

test('an answer lost on the way is taken up from the referee’s record, once, though the city had roots already', async () => {
  let down = true; const p = page({ rec: { prt: { [C]: { f: 'fen', fb: 1, ft: 5 } } }, lose: () => down }); p.save();
  await p.tick(); assert.equal(p.n().people, undefined); assert.equal(p.db.get('freeCities/' + ID).st, 'settled'); down = false; p.hear();
  await p.tick(60e3); assert.equal(p.n().people, undefined, 'an answer still on its way comes first'); await p.tick(121e3); near(p.n().people, 12.2);
  p.save(); await p.tick(61e3); await p.tick(61e3); near(p.n().people, 12.2, 'once'); assert.deepEqual(J(p.n().fcj), [`${C}|${p.db.get('freeCities/' + ID).bt}`]);
});

test('a city it razed brings nobody and no city; land lost since, or not won, is not asked for', async () => {
  const z = page({ rec: { czr: [{ c: C, d: 'fen', t: NOW - 9 * DAY }] } }); z.save(); await z.tick(); assert.equal(z.db.get('freeCities/' + ID).st, 'settled', 'the settlement is off the map');
  z.hear(); await z.tick(125e3); await z.tick(61e3); assert.equal(z.n().people, undefined); assert.equal(z.n().cities.length, 1); assert.deepEqual(z.said, []);
  const l = page(); l.save(); l.X.lose(true); await l.tick(); assert.deepEqual(l.asked, []);
  for (const conq of [[], [{ ...CONQ, n: 'npc-x' }]]) { const o = page({ rec: { conq } }); o.save(); await o.tick(); assert.deepEqual(o.asked, []); }
});

test('the map says whose the people are, and a record keeps what it took in', () => {
  const p = page(), x = { c: C }, T = n => ({ list: [n], owner: { [C]: 0 } });
  assert.equal(p.X.fcHeir({ list: [], owner: { [C]: -1 } }, x), '', 'free land: claim it'); assert.equal(p.X.fcHeir(null, x), '');
  assert.match(p.X.fcHeir(p.X.T0, x), /^You hold this land/); assert.match(p.X.fcHeir(T({ n: { name: 'Oss', conq: [CONQ] } }), x), /^Oss holds this land/); assert.equal(p.X.fcHeir(T({ n: { name: 'Oss' } }), x), 'It stands on Oss’s land.');
  const L = cut('if(Array.isArray(d.fcj))', '\n'), c = vm.createContext({ FCJ_KEEP: 60, d: { fcj: ['777|5', 'x', 4, '1|'] }, n: {} }); vm.runInContext(L, c); assert.deepEqual(J(c.n.fcj), ['777|5']);
});
