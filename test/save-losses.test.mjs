// What a player could lose while everything seemed to work (28 December 2026): a prize whose request a replay dropped, a
// lost Games bid settled as won, a settlement asked for before the save was in, an answer lost on the way, a study
// hurried and finished between two saves, a payment for a deal that is gone. Each test runs the game's own functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import * as R from '../functions/research-rules.js';
import { freeCity } from '../functions/free-cities.js';

const src = gameSource(), DAY = 864e5, HOUR = 36e5;
const cut = (a, b, from = 0) => { const i = src.indexOf(a, from), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, 'found: ' + a.slice(0, 60)); return src.slice(i, j); };
const J = v => JSON.parse(JSON.stringify(v));
const settled = () => new Promise(r => setImmediate(() => setImmediate(r)));

/* ── a save refused because another device saved first: what an action asked of its commit is asked again ── */
function replayPage(remote) {
  const c = vm.createContext({ console, J, remote, performance: { now: () => 1e6 } });
  vm.runInContext(`
    const RES=['goods','food'],OBS=false,PV=null,LS_SUF='',LS_KEY='nation',REG={id:'meridian'},MAP_VER=6,RCTRL={ready:true};
    const clone=J,num0=v=>Number(v)||0,m0=new Map(),localStorage={getItem:k=>m0.get(k)??null,setItem:(k,v)=>m0.set(k,v),removeItem:k=>m0.delete(k)};
    const roundStock=s=>({...s}),stockNow=n=>({...n.stock}),S={nation:null,mode:'world',uid:'me',db:{doc:()=>({get:async()=>({exists:true,data:()=>clone(remote)})})}};
    let commitNo=0,carried=false,tabPassive=false,ownSyncBusy=false,remoteBusy=false,remoteDirty=false,conflictPending=true,saveChecked=false,saveFailed=false,ownLatest=null,goneFounded=0,conflictCopy=1,copyUsed=0,remoteLast=0;
    const saveRev=n=>n&&n._rev||0,savedAfter=(a,b)=>saveRev(a)>saveRev(b),mapAhead=()=>false,regBlocked=()=>false,replayReady=()=>true,publishSync=()=>{},toast=()=>{},render=()=>{},saveSoon=()=>{},unsavedDrop=()=>{},copyLanded=()=>{},keepUnsaved=()=>1,useSavedNation=n=>{ownActs=[];S.nation=n;};
    const saveWithin=p=>p,window={addEventListener(){},removeEventListener(){}},rlfDB=()=>Promise.reject(new Error('none'));
    /* as the game's own (0190-regions-after-load.js): what starts with _ is not a nation's */
    const normalize=n=>{const o=clone(n);for(const k in o)if(k[0]==='_'&&k!=='_rev')delete o[k];return o;};
    ${cut('const ACT_SKIP=', '/* The account control lives in the Firebase adapter.')}
    ${cut('async function syncOwnNation(', '\n/* A save was refused and the server holds no record')}
    ${cut('function saveLocal(n){', '\n\n')}
    /* a commit that carries out two requests as the game's hooks do: gold moved, and a prize paid */
    function commit(n){const act=actRecord(n);delete n._stockSet;if(n._rare){n.gold=(n.gold||0)+n._rare.gold;delete n._rare;}if(n._ctg){n.stock={...n.stock,goods:n.stock.goods+300};delete n._ctg;}n._dirty=true;S.nation=n;commitNo++;saveLocal(n);return act;}
    this.P={S,sent:no=>{sentLog.push({t:77,c:commitNo,...(no?{no:1}:{})});},left:()=>conflictCopy,commit:n=>commit(n),sync:()=>syncOwnNation(true),acts:()=>ownActs,row:actRow};`, c);
  return c.P;
}
const base = () => ({ name: 'Testland', founded: 1, updatedAt: 1, _rev: 1, stock: { goods: 100, food: 50 }, gold: 5, vault: 40, won: [], motto: 'Old' });
test('a prize and gold out of the vault are paid when their save is replayed onto another device’s', async () => {
  const P = replayPage({ ...base(), _rev: 2, updatedAt: 2, motto: 'Of the other device' });
  P.S.nation = base();
  const play = f => { const n = J(P.S.nation); f(n); P.commit(n); };
  play(n => { n.won = ['3/1']; n._ctg = [[3, 1]]; });
  play(n => { n.vault = 10; n._rare = { gold: 30 }; });
  play(n => { n.vault = 5; n._rare = { gold: 5 }; });
  assert.deepEqual([P.S.nation.stock.goods, P.S.nation.gold, P.S.nation.vault], [400, 40, 5], 'here');
  assert.ok(P.acts().every(a => a.ops.every(op => op.p[0][0] !== '_')), 'a request is no change of the nation');
  await P.sync();
  assert.equal(P.S.nation.motto, 'Of the other device'); assert.deepEqual(J(P.S.nation.won), ['3/1']);
  assert.deepEqual([P.S.nation.stock.goods, P.S.nation.gold, P.S.nation.vault], [400, 40, 5], 'on the other device’s save, each once');
  /* and kept one by one, should this save be refused as well */
  assert.equal(P.acts().filter(a => a.q).length, 3);
});
test('a request alone is asked again when the save that carried it was refused outright, and set aside when that save may be in', async () => {
  for (const [no, gold] of [[true, 35], [false, 5]]) {
    const P = replayPage({ ...base(), _rev: 2, updatedAt: 2 }); P.S.nation = base();
    const n = J(P.S.nation); n._rare = { gold: 30 }; P.commit(n); assert.equal(P.S.nation.gold, 35); P.sent(no); await P.sync(); assert.equal(P.S.nation.gold, gold); }
  /* writeRemote says which: a conflict at the first try, not after one without an answer */
  assert.match(src, /if\(e&&e\.code==='save_conflict'\)logged\.no=1;\n    if\(e&&e\.code==='unavailable'\)\{await sleep/);
});
test('a list kept by an older build has its requests taken from among the changes', () => {
  const P = replayPage(base());
  assert.deepEqual(J(P.row({ c: 4, ops: [{ p: ['vault'], v: 10, o: 40 }, { p: ['_rare'], v: { gold: 30 } }], ds: null }, -1)), { c: -1, ops: [{ p: ['vault'], v: 10, o: 40 }], ds: null, q: { _rare: { gold: 30 } } });
  assert.deepEqual(J(P.row({ c: 4, ops: [], ds: { goods: -5 }, q: { _ld: { rel: ['x'] } } }, -1)), { c: -1, ops: [], ds: { goods: -5 }, q: { _ld: { rel: ['x'] } } });
});

/* ── the Games settle from the region as the server has it ── */
test('a lost bid waits for the region, and is not settled as won from an empty or an older one', () => {
  const t0 = Date.UTC(2026, 11, 28), c = vm.createContext({ clock: { t: t0 + 9 * HOUR }, kicks: { n: 0 } });
  vm.runInContext(`const Date={now:()=>clock.t},S={mode:'world'};let regionHeardAt=0,landKick=()=>{kicks.n++;};const edOf=t=>Math.floor((t-${t0})/(7*${DAY})),edStart=e=>${t0}+e*7*${DAY};
    ${cut('const SINCE_WAIT=', 'async function ownCheck(){')}
    ${cut('function gamesSure(', '\n')}
    this.X={S,sure:ask=>gamesSure(clock.t,ask),hear:t=>{regionHeardAt=t;}};`, c);
  const X = c.X;
  assert.equal(X.sure(), false, 'not in yet'); X.hear(t0 - HOUR); assert.equal(X.sure(), false, 'as it was before the week began');
  X.hear(t0 + 30e3); assert.equal(X.sure(), false, 'a save of its last seconds may still be on its way');
  X.hear(t0 + 9 * HOUR); assert.equal(X.sure(), true); X.S.mode = 'local'; X.hear(0); assert.equal(X.sure(), true, 'a game of one’s own has no region to wait for'); X.S.mode = 'world';
  /* the clock asks for the region again: after ten seconds, then once a minute */
  X.sure(true); assert.equal(c.kicks.n, 0); c.clock.t += 9e3; X.sure(true); assert.equal(c.kicks.n, 0); c.clock.t += 2e3; X.sure(true); X.sure(true); assert.equal(c.kicks.n, 1); c.clock.t += 59e3; X.sure(true); assert.equal(c.kicks.n, 1); c.clock.t += 2e3; X.sure(true); assert.equal(c.kicks.n, 2);
  /* where it is asked: the commit settles nothing without it, and the clock does not redraw for it */
  assert.match(src, /const gn=gamesSure\(now\)\?claimGames\(n,now\):\[\];/); assert.match(src, /if\(gamesPending\(S\.nation,now\)&&gamesSure\(now,true\)\)\{commit/);
});

/* ── settlements and free cities ── */
function cityPage({ doc, lose = () => false }) {
  const db = new Map(), clock = { t: Date.UTC(2026, 11, 29, 12) }, said = [], asked = [], id = 'meridian_777';
  const snap = p => ({ exists: db.has(p), id: p.split('/')[1], data: () => structuredClone(db.get(p)), get: k => (db.get(p) || {})[k] });
  const D = { doc: p => ({ id: p.split('/')[1], p, get: async () => snap(p) }), runTransaction: f => f({ get: async r => snap(r.p), set: (r, v) => db.set(r.p, structuredClone(v)) }) };
  db.set('nations/me', { reg: 'meridian', claims: [] });
  db.set('freeCities/' + id, { reg: 'meridian', c: 777, nm: 'Oldport', n0: 'Oldport', f: 'gone', fn: 'Lost Land', pop: 12.5, at: clock.t, t: clock.t - DAY, k: 'left', st: 'settle', by: '', gw: { me: 100 }, gt: {}, rf: {}, ...doc });
  const c = vm.createContext({ console, said, clock, J, ask: async d => {
    const r = await freeCity(D, 'me', d, { record: x => x.data(), regOf: x => x.get('reg'), now: clock.t, rand: () => 0 });
    asked.push([d.k, r.ok || r.why]); if (lose(d.k)) throw Object.assign(new Error('lost'), { code: 'unavailable' }); return J(r); } });
  vm.runInContext(`const Date={now:()=>clock.t},DAY=${DAY},OBS=false,PV=null,COMMIT_HOOKS=[],timers=[],setInterval=f=>timers.push(f),setTimeout=f=>f();
    const S={nation:{name:'Me',founded:1,claims:[],cities:[{id:'a',c:1}],log:[],stock:{goods:5000,iron:5000}},mode:'world',db:{}};let saveChecked=true,remoteDirty=false,remoteBusy=false,conflictPending=false,tabPassive=false,rest=0;
    const num0=v=>Number(v)||0,clone=J,myId=()=>'me',MAP={N:1e5},T0={byId:{me:0},owner:new Proxy({},{get:(o,k)=>(S.nation.claims.some(e=>e.c===+k)||FC.docs.get('${id}').st==='annexed')&&+k===777?0:-1})},territory=()=>T0,hash=s=>s.length,ppIdOk=v=>typeof v==='string'&&v.length>0;
    const ppN=v=>v,cityList=n=>n.cities,cqFull=()=>'',popNow=()=>1,ppRampLeft=()=>0,ppRampAdd=(n,p)=>{n.people=(n.people||0)+p;},nameOf=x=>x,toast=t=>said.push(t),updateMapPanel=()=>{},redrawMaps=()=>{},passForget=()=>{},cpFmt=v=>v+'M',spendReady=()=>{rest++;};
    const stockNow=n=>({...n.stock}),roundStock=s=>s,window={claude:{use:async()=>({fc:d=>ask(d)})}};
    ${cut('const FC={docs:', 'function fcConnect(){')}
    ${cut('function fcPop(', '/* how near this nation')}
    ${cut('function fcPrice(', '/* the free city')}
    ${cut('function fcPay(', '/* a city joins this nation')}
    ${cut('function fcJoin(', 'async function fcAct(')}
    ${cut('async function fcClaimNow(', '/* a settlement left a week rises')}
    function commit(n){const old=S.nation;delete n._stockSet;n._dirty=true;for(const h of COMMIT_HOOKS)h(n,old,clock.t);S.nation=n;}
    this.X={S,FC,fcPut,fcAsk,commit:n=>commit(n),tick:()=>timers.forEach(f=>f()),rest:()=>rest};`, c);
  const X = c.X; X.fcPut(id, db.get('freeCities/' + id));
  return { X, db, clock, said, asked, id, hear: () => X.fcPut(id, db.get('freeCities/' + id)), claim() { const n = J(X.S.nation); n.claims.push({ c: 777, t: clock.t }); X.commit(n); },
    land() { db.set('nations/me', { reg: 'meridian', claims: J(X.S.nation.claims) }); X.S.nation._dirty = false; }, async tick(ms) { clock.t += ms; X.tick(); await settled(); await settled(); } };
}
test('a claimed settlement is asked for once the claim is saved, however long that takes, and its people come once', async () => {
  const p = cityPage({}); p.claim(); await p.tick(3e3); await p.tick(60e3);
  assert.deepEqual(p.asked, [], 'not before the referee can see the claim');
  p.land(); await p.tick(3e3);
  assert.deepEqual(p.asked, [['claim', true]]); assert.equal(Math.round(p.X.S.nation.people * 10), 125); assert.equal(p.X.S.nation.cities.length, 2); assert.equal(p.db.get('freeCities/' + p.id).st, 'settled');
  p.land(); for (let i = 0; i < 5; i++) await p.tick(61e3); assert.equal(p.asked.length, 1); assert.equal(Math.round(p.X.S.nation.people * 10), 125, 'once');
});
test('a settlement on land claimed long ago is asked for too, and again when the referee did not see the land yet', async () => {
  const p = cityPage({}); p.X.S.nation.claims = [{ c: 777, t: 5 }]; p.X.S.nation._dirty = false;
  await p.tick(3e3); assert.deepEqual(p.asked, [['claim', 'held']]); p.db.set('nations/me', { reg: 'meridian', claims: [{ c: 777 }] });
  await p.tick(30e3); assert.equal(p.asked.length, 1, 'a minute between'); await p.tick(31e3); assert.equal(p.asked.length, 2); assert.equal(p.X.S.nation.cities.length, 2);
});
test('what the referee gave while its answer was lost is taken up from its record: a settlement, and a city bought, at its price', async () => {
  const p = cityPage({ lose: k => k === 'claim' }); p.claim(); p.land(); await p.tick(3e3); assert.equal(p.db.get('freeCities/' + p.id).st, 'settled'); assert.equal(p.X.S.nation.people, undefined);
  p.hear(); await p.tick(60e3); assert.equal(p.X.S.nation.people, undefined, 'an answer still on its way comes first'); await p.tick(121e3);
  assert.ok(p.X.S.nation.people > 12); assert.equal(p.X.S.nation.log[0].k, 'ppsettle'); const was = p.X.S.nation.people; p.land(); await p.tick(61e3); assert.equal(p.X.S.nation.people, was, 'once');
  const b = cityPage({ doc: { st: 'free', k: 'break' }, lose: k => k === 'buy' }); b.X.S.nation._dirty = false; await b.X.fcAsk('buy', { id: b.id }); b.hear(); await b.tick(125e3);
  assert.equal(b.X.S.nation.cities.length, 2); assert.equal(b.X.S.nation.stock.goods, 5000 - Math.min(1500, Math.round(60 + 40 * 12.5))); assert.equal(b.X.S.nation.stock.iron, 5000 - Math.round(20 + 10 * 12.5));
});
test('nothing is taken up twice, for another nation, from before this one, or after a week', async () => {
  const gone = { st: 'settled', by: 'me' }, at = Date.UTC(2026, 11, 29, 12);
  for (const [why, doc, f] of [['another’s', { ...gone, by: 'you', bt: at - HOUR }], ['a week old', { ...gone, bt: at - 8 * DAY }], ['before a move', { ...gone, bt: at - HOUR }, n => { n.mvAt = at - 60e3; }], ['in the nation already', { ...gone, bt: at - HOUR }, n => { n.prt = { 777: { f: 'gone' } }; }], ['land since lost', { ...gone, bt: at - HOUR }, n => { n.claims = []; }]]) {
    const p = cityPage({ doc }); p.X.S.nation.claims = [{ c: 777, t: 5 }]; p.X.S.nation._dirty = false; if (f) f(p.X.S.nation);
    await p.tick(3e3); assert.equal(p.X.S.nation.people, undefined, why); assert.deepEqual(p.asked, [], why); }
});

/* ── the recruit's founding bonus ── */
test('the founding bonus is paid when its first answer was lost, once, and not to a nation founded after it was filed', async () => {
  const run = async (answers, n = {}) => {
    const paid = [], c = vm.createContext({ console, paid, answers });
    vm.runInContext(`const OBS=false,RC={claiming:false,tries:0},S={nation:${JSON.stringify({ name: 'Me', founded: 1e9, ...n })}};let link={r:'friend',t:1e9-1000};const later=[];const setTimeout=(f)=>later.push(f);
      const myId=()=>'me',rcRead=()=>link,rcForget=()=>{link=null;},rcDev=()=>false,rcL=a=>a,rcAnon=()=>true,rcNameOf=x=>x,rcKeep=()=>{},toast=()=>{},render=()=>{},rcPayFounding=by=>{paid.push(by);S.nation.rcb={r:by};};
      const rcApi=async()=>({claimx:async()=>answers.shift()});
      ${cut('function rcClaim(){', '\nfunction rcPayFounding(')}
      this.X={go:async()=>{rcClaim();},again:()=>later.splice(0).forEach(f=>f()),link:()=>link};`, c);
    c.X.go(); for (let i = 0; i < 4; i++) { await settled(); c.X.again(); } await settled(); return [paid.length, c.X.link()];
  };
  assert.deepEqual(await run([{ res: 'ok' }]), [1, null]); assert.deepEqual(await run([{ res: 'retry' }, { res: 'done', t: 1e9 + 5000 }]), [1, null], 'filed, and the answer lost');
  assert.deepEqual(await run([{ res: 'done', t: 1e9 - DAY }]), [0, null], 'filed for the nation before this one'); assert.deepEqual(await run([{ res: 'done' }]), [0, null], 'an older server says no time');
  assert.deepEqual(await run([{ res: 'done', t: 1e9 + 5000 }], { rcb: { r: 'friend' } }), [0, null], 'paid already');
});

/* ── studies ── */
const NOW = Date.UTC(2026, 11, 29);
const has = (n, i) => R.rsHas(R.rsBitsOf(n.nrp), i), pack = b => { const P = {}; R.rsKeep(P, b); return P; };
const b4 = R.rsBits(); for (let t = 1; t <= 4; t++) for (let s = 0; s < 5; s++) R.rsPut(b4, R.rsIdx(0, t, s));
const I = R.rsIdx(0, 5, 1), PAY = R.rsCost(I), FULL = R.rsHours(I) * HOUR;
const record = p => ({ founded: NOW - 40 * DAY, pop: 12, s: { sci: 60 }, cities: [], claims: [], nrp: { v: 1, a: NOW - 30 * DAY, st: 5, i: NOW - 20 * DAY, l: 0, ...pack(b4), q: [], ap: [], re: 1000, rs: 0, ra: NOW, ...p } });
function labPage(n) {
  const c = vm.createContext({ console, J, R, clock: { t: NOW }, heard: [], said: [] });
  const RS = Array.from({ length: R.RS_N }, (_, i) => ({ i, n: 'T' + i, k: R.rsTrack(i), h: R.rsHours(i) }));
  c.RS = RS; c.n0 = n;
  vm.runInContext(`const Date={now:()=>clock.t},RS_N=R.RS_N,rsHas=R.rsHas,rsBitsOf=R.rsBitsOf,rsKeep=R.rsKeep,rsPut=R.rsPut,S={nation:J(n0),mode:'world',db:{}},RSV={sent:-1},OBS=false,PV=null,num0=v=>Number(v)||0,clone=J,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
    const setTimeout=f=>f(),toast=t=>said.push(t),list=a=>a.join(', '),rsOf=n=>n&&n.nrp,rsOnce=()=>{},rsLog=()=>{},window={addEventListener:(k,f)=>heard.push(f)};let commitNo=0,writeRemote=async()=>{};
    ${cut('function rsFinish(', '\n}\n')}\n}
    ${cut("/* The save carrying a study's start and its end", '/* ── mandate: scientific initiatives')}
    function commit(n){rsFinish(n,clock.t);commitNo++;S.nation=n;}
    this.X={S,commit:n=>commit(n),send:()=>{writeRemote();return J(S.nation);},heard:rs=>heard.forEach(f=>f({detail:{rs}})),unsave:rsUnsave};`, c);
  return { X: c.X, clock: c.clock, said: c.said };
}
test('a study hurried and at its end before the next save is finished by the save after, and nothing is lost', () => {
  let saved = record({ q: [[I, NOW - FULL * 0.7, NOW + FULL * 0.3, PAY, 0]], rs: PAY });
  const p = labPage(record({ q: [[I, NOW - FULL * 0.7, NOW + FULL * 0.3, PAY, 0, 1]], rs: PAY })), save = () => { const sent = p.X.send(), k = R.rsSettle(sent, saved, p.clock.t, p.clock.t - 60e3); saved = sent; p.X.heard(J(k)); return k; };
  /* emergency funding, and its new end passes with no save yet */
  const n = J(p.X.S.nation); n.nrp.q[0][2] = NOW + 60e3; n.nrp.q[0][4] = 1; p.X.unsave(n.nrp.q[0]); p.X.commit(n); p.clock.t = NOW + 10 * 60e3; p.X.commit(J(p.X.S.nation));
  assert.equal(has(p.X.S.nation, I), false, 'the server does not have its new end yet'); assert.equal(p.X.S.nation.nrp.q.length, 1);
  assert.equal(save().ok, true); assert.equal(has(p.X.S.nation, I), true, 'in with the save’s answer'); assert.equal(save().ok, true); assert.equal(has(saved, I), true, 'and on the server'); assert.equal(saved.nrp.rs, PAY);
  assert.deepEqual(p.said, []);
});
test('a study the server does not see finished goes on there and here, and one begun meanwhile keeps its credits', () => {
  const q = [[I, NOW - FULL * 0.1, NOW + FULL * 0.9, PAY, 0]], saved = record({ q, rs: PAY }), ahead = record({ ...pack((() => { const b = new Uint8Array(b4); R.rsPut(b, I); return b; })()), rs: PAY });
  const p = labPage(ahead), sent = p.X.send(), k = R.rsSettle(sent, saved, NOW, NOW - 60e3);
  assert.equal(k.ok, false); assert.equal(has(sent, I), false); assert.deepEqual(J(k.q), J(q)); assert.deepEqual(J(sent.nrp.q), J(q), 'the study, in the first tracks as in the later ones');
  /* a study of another track, begun while that save was on its way */
  const other = R.rsIdx(1, 5, 1); p.clock.t = NOW + 5e3; const n = J(p.X.S.nation); n.nrp.q.push([other, NOW + 5e3, NOW + 9e8, 40, 0, 0]); n.nrp.rs += 40; p.X.commit(n);
  p.X.heard(J(k)); assert.equal(has(p.X.S.nation, I), false); assert.deepEqual(J(p.X.S.nation.nrp.q.map(e => e[0])), [I, other]); assert.equal(p.X.S.nation.nrp.rs, PAY + 40); assert.match(p.said[0], /the study goes on/);
});

/* ── a land deal's payment ── */
test('a payment set aside for a deal that never came about goes back for as long as a finished deal would be kept', () => {
  const code = cut('  const J={rel:[],drop:[],col:[],log:[]};\n  for(const e of ldEscOf(S.nation)){', '\n  const got=ldGot(S.nation)'), rules = cut('const LD_RULES={', '\n'), now = NOW;
  const run = age => J(new Function('now', `${rules}\nconst S={nation:0},LD={docs:new Map()},ldEscOf=()=>[{id:'d1',t:now-${age}}];${code}\nreturn J;`)(now));
  assert.deepEqual(run(HOUR).rel, ['d1']); assert.deepEqual(run(10 * DAY).rel, ['d1'], 'after a week away too'); assert.deepEqual([run(31 * DAY).rel, run(31 * DAY).drop], [[], ['d1']]); assert.deepEqual(run(60e3).rel, [], 'the deal may still be on its way');
});
