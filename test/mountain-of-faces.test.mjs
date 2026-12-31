// The Mountain of Faces, the region's eighth wonder (game/parts/js/2027-01-02-mountain-rules.js, docs/mountain-of-faces.md):
// thirty phases, two votes that change what is left of it, blasts that take hands on a plunger, gold in the rock, the five
// that gave the most carved into it, and what the first ten win.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8');
const rules = read('2027-01-02-mountain-rules.js'), edicts = read('2027-01-02-mountain-edicts.js');
const core = rules.slice(rules.indexOf('/* mof-core */'), rules.indexOf('/* mof-core end */'));
const parade = read('1180-order-a-parade.js');
const fn = (src, name) => { const m = src.match(new RegExp(`^(const ${name}=|function ${name}\\().*$`, 'm')); assert.ok(m, name + ' is found'); return m[0]; };

/* the rules with what they stand on, for a region whose records are L */
function load() {
  const now = { t: Date.UTC(2027, 1, 1) };
  const ctx = vm.createContext({ console, ISSUES: [], ISSUE_BY_ID: {}, now });
  vm.runInContext(`
const RES=['food','timber','iron','oil','goods'],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num0=v=>Number(v)||0,fmt0=String,cap1=s=>s.charAt(0).toUpperCase()+s.slice(1),esc=String,clone=o=>JSON.parse(JSON.stringify(o)),DAY=864e5;
const REG={id:'meridian',the:'the Meridian Reach'},S={mode:'world',nation:null},OBS=false,WND_HAP_JOIN=36e5,MD_CAP=10,RS_FX_CAP={mc:4},LP_X={},UNLOCKS={},UNLOCK_SOURCES=[],FG_PAT={},PATTERNS={},FG_UNDER={},FG_PU={},FG_PFB={},FG_OWN={},GWS_IDS=['arena','mint','exch'],COMMIT_HOOKS=[],NORM_HOOKS=[],COMMITS=[];
const Date=Object.assign(function(){},{now:()=>now.t,UTC:globalThis.Date.UTC});
const said=[],toast=m=>said.push(m),render=()=>{},resName=r=>r,ordinal=k=>k+(['th','st','nd','rd'][k%10]||'th'),document={createElement:()=>({}),head:{appendChild(){}}},window={},setTimeout=f=>f();
const dspClean=(v,m)=>String(v==null?'':v).trim().slice(0,m),ptSnap=n=>({s:'seed:'+n.name,l:n.look||undefined}),ptSnapNorm=p=>p&&typeof p.s==='string'?{s:p.s,...(p.l?{l:p.l}:{})}:null,ptKeep=(n,l)=>l,fkLeaderNm=n=>n.leader||'The Leader of '+n.name;
const rareAdd=(n,r,k)=>{n._gold=(n._gold||0)+k;},stockNow=n=>({...n.stock}),roundStock=s=>s,issLast=()=>new Map();
let worldHeardAt=1,wrHeard=()=>true,WORLD=[],allNations=()=>WORLD.map(x=>x.id===S.me?{...x,n:S.nation,me:true}:x),SEVEN={mode:'done',id:'exch',T:{exch:{at:now.t}}},gwsActive=()=>true,gwsPlan=()=>SEVEN;
let landEarned=n=>0,earnedAt=n=>0,mdCap=n=>MD_CAP,gwsDue=n=>[],gmbOdds=()=>'',uxUnlockInfo=()=>null,pkBacks=()=>[],chWonders=()=>0,UNLOCK_AT={};const PRP={tick:0,match:{},studio:false,boards:true};
const EMBLEMS={none:'',star:'',anchor:'','e-tulip':''},czHas=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k),cz=n=>({a:n.arms||null}),czU=id=>id==='c-lion'?{}:null;
const achM=()=>0,achDef=()=>{},achYes=()=>({}),aGifts=()=>0,aLth=aGifts,aDam=aGifts,aHal=aGifts,aGws=aGifts;
function commit(n){for(const f of COMMIT_HOOKS)f(n,S.nation,now.t);COMMITS.push(n);S.nation=n;}
${fn(parade, 'gwsAmt')}
${fn(parade, 'gwsHash')}
${edicts}
${rules}
Object.assign(globalThis,{MOF_ISSUES,MOF_PH,mofPh,MOF_VOTE,MOF_TOP,mofCost,mofTot,mofTotal,mofIron,mofCapOf,mofShareOf,mofLandAt,mofBlast,mofHandsAt,mofSeams,mofBars,mofTally,mofDecide,mofRaise,mofLand,mofTop,mofPieces,mofState,mofGive,mofPress,mofFace,mofDue,mofMandate,mofFresh,mofWall,mofMark,landEarned,
  said,S,NORM_HOOKS,LP_X,UNLOCKS,UNLOCK_SOURCES,FG_PAT,PATTERNS,world:L=>{WORLD=L;},heard:v=>{worldHeardAt=v?1:0;},seven:v=>{SEVEN=v;},as:(id)=>{S.me=id;S.nation=WORLD.find(x=>x.id===id).n;},keep:()=>{WORLD=WORLD.map(x=>x.id===S.me?{...x,n:S.nation}:x);},cap:n=>mdCap(n),opt:o=>gmbOdds(o),UNLOCK_AT,PRP});`, ctx);
  return ctx;
}
const G = load(), J = x => JSON.parse(JSON.stringify(x)), N = 30, DAY = 864e5, T0 = Date.UTC(2027, 1, 1);
/* what one of `of` equal givers puts in phase d */
const part = (d, W, of) => Object.fromEntries(Object.entries(J(G.mofCost(d, W))).map(([r, v]) => [r, v / of]));
/* a region of `of` nations that have all given phases 0..to-1 alike; W: what they decided; the blasts pressed at once */
function region(to, { of = 5, W = [1, 1], v = [], skew = 0, ex = () => ({}) } = {}) {
  return Array.from({ length: of }, (_, i) => { const p = {}, b = {};
    for (let d = 0; d < to; d++) { p[d] = part(d, W, of); if (G.mofBlast(d, W)) b[d] = T0 + d * DAY + i; }
    if (skew) p[0] = { ...p[0], goods: p[0].goods + (of - i) * skew };
    return { id: 'u' + i, n: { name: 'N' + i, leader: 'Leader ' + i, stock: { food: 9e4, timber: 9e4, iron: 9e4, oil: 9e4, goods: 9e4 }, founded: 1, inbox: [], answered: [], log: [], mof: { r: 'meridian', t: T0 + i, t0: T0 + i, p, ph: 0, b, ...(v[i] != null ? { v: { 1: { o: v[i], t: T0 + i } } } : {}), ...ex(i) } } }; });
}

test('thirty phases that cost 146,000, of which 58,400 is iron', () => {
  assert.equal(G.MOF_PH.length, 30); assert.equal(G.mofTotal([1, 1]), 146000); assert.equal(G.mofIron([1, 1]), 58400);
  const tot = J(G.MOF_PH).map((_, d) => G.mofTot(d, [1, 1]));
  for (let d = 1; d < N; d++) assert.ok(tot[d] >= tot[d - 1], `phase ${d + 1} costs at least as much as the one before (${tot[d - 1]}, ${tot[d]})`);
  for (const [t, s] of J(G.MOF_PH)) { assert.ok(t.length < 34, t); assert.ok(s.length > 40 && s.length < 260, t); assert.ok(!/["—]|\w'\w/.test(t + s), t); }
  assert.equal(new Set(J(G.MOF_PH).map(x => x[0])).size, 30);
});

test('no nation can carry a phase alone: 30% is the most, and 5% earns the land credits', () => {
  for (const W of [[0, 0], [1, 1], [2, 2]]) for (let d = 0; d < N; d++) {
    const t = G.mofTot(d, W); assert.ok(3 * G.mofCapOf(d, W) < t && 4 * G.mofCapOf(d, W) >= t, `phase ${d + 1}`); assert.equal(G.mofShareOf(d, W), Math.ceil(t * .05));
  }
});

test('the votes change what is left: iron, land credits, hands on the plunger, the size and what it does for the region', () => {
  const s = (W, a, b, r) => { let t = 0; for (let d = a; d < b; d++) t += r ? G.mofCost(d, W)[r] || 0 : G.mofTot(d, W); return t; };
  assert.ok(Math.abs(s([0, 1], 10, 20, 'iron') / s([1, 1], 10, 20, 'iron') - 1.4) < .01, 'chisels eat iron');
  assert.equal(s([0, 1], 10, 20, 'food'), s([1, 1], 10, 20, 'food'));
  assert.ok(Math.abs(s([2, 1], 10, 20) / s([1, 1], 10, 20) - .8) < .01);
  assert.ok(Math.abs(s([1, 0], 20, 30) / s([1, 1], 20, 30) - 1.3) < .01); assert.ok(Math.abs(s([1, 2], 20, 30) / s([1, 1], 20, 30) - .75) < .01);
  /* nothing else moves */
  for (const W of [[0, 0], [2, 2], [0, 2]]) assert.equal(s(W, 0, 10), s([1, 1], 0, 10));
  assert.equal(s([0, 1], 20, 30), s([1, 1], 20, 30)); assert.equal(s([1, 0], 10, 20), s([1, 1], 10, 20));
  assert.deepEqual([9, 10, 19, 20].map(d => G.mofLandAt(d, [0, 0])), [2, 3, 3, 2]); assert.equal(G.mofLandAt(12, [2, 1]), 2);
  assert.deepEqual([8, 9, 10, 13, 14].map(d => G.mofBlast(d, [1, 1])), [0, 5, 5, 5, 0]);
  assert.deepEqual([9, 10, 13].map(d => G.mofBlast(d, [2, 1])), [5, 7, 7]); assert.deepEqual([9, 10, 13].map(d => G.mofBlast(d, [0, 1])), [5, 0, 0]);
});

test('the two deciding edicts say on the card what each answer does, and the figures there are the rules’ own', () => {
  const V = J(G.MOF_VOTE), I = J(G.MOF_ISSUES);
  assert.equal(I.length, 6); assert.deepEqual(I.map(i => i.at), [5, 10, 15, 20, 25, 30]);
  assert.deepEqual(I.filter(i => i.mv).map(i => [i.id, i.at]), V.map(v => [v.id, v.at]));
  for (const v of V) { assert.equal(v.o.length, 3); assert.equal(v.say.length, 3); assert.equal(v.to, v.at + 5); }
  assert.match(V[0].say[0], /40% more iron.*3 land credits/); assert.match(V[0].say[2], /20% less.*seven/); assert.match(V[1].say[0], /30% more.*3 more mandate/); assert.match(V[1].say[2], /25% less.*1 more mandate/);
  for (const i of I) { assert.equal(i.o.length, 3); for (const o of i.o) assert.ok(!('g' in o) && o.fx.includes('{N}'), i.id); assert.ok(!/["—]/.test(i.q + i.o.map(o => o.t + o.fx + o.h).join(''))); }
  /* the option itself carries its consequence once the mountain is begun */
  G.world(region(5)); G.S.nation = null;
  assert.match(G.opt(G.MOF_ISSUES[0].o[2]), /If most nations choose this \(0 votes so far\):.*seven nations/); assert.equal(G.opt(G.MOF_ISSUES[1].o[0]), '');
});

test('it begins when the seventh wonder is open, and not before', () => {
  G.world([]); G.S.nation = null; G.seven({ mode: 'build', id: 'exch', T: { exch: {} } }); assert.equal(G.mofState().on, false);
  G.seven({ mode: 'done', id: 'exch', T: { exch: { at: T0 } } }); G.world([]); assert.equal(G.mofState().on, true); assert.equal(G.mofState().T.done, 0);
});

test('the majority decides; a tie goes to the answer that got there first; no votes leave the mountain as drawn', () => {
  const W = v => G.mofTally(region(10, { v })).W[0];
  assert.equal(G.mofTally(region(9, { v: [0, 0, 0] })).W[0], null, 'nothing is settled before phase 10 is done');
  assert.equal(W([0, 0, 2]), 0); assert.equal(W([2, 0, 2]), 2); assert.equal(W([]), 1); assert.equal(W([0, 2, 2, 0]), 2, '2 had its second vote first');
  /* a vote after the close does not count */
  const L = region(10, { v: [0, 0, 2, 2, 2] }); const close = G.mofTally(L).ft[9]; for (const i of [2, 3, 4]) L[i].n.mof.v[1].t = close + 1; assert.equal(G.mofTally(L).W[0], 0);
  /* what the nations saw settled stands, even when somebody who voted is gone */
  const K = region(10, { v: [2], ex: i => i > 1 ? { q: { 1: 0 }, ph: 10 } : {} }); assert.equal(G.mofTally(K).W[0], 0);
});

test('a blast takes its materials, and five nations on the plunger within a day', () => {
  const L = region(9); for (const x of L) x.n.mof.p[9] = part(9, [1, 1], 5);
  let T = G.mofTally(L); assert.equal(T.done, 9); assert.equal(T.ready, true); assert.equal(T.frac, 1);
  L.forEach((x, i) => { x.n.mof.rx = { 9: T0 }; if (i < 4) x.n.mof.b = { 9: T0 + (i + 1) * 36e5 }; }); assert.equal(G.mofTally(L, T0 + 23 * 36e5).done, 9);
  T = G.mofTally(L, T0 + 24.1 * 36e5); assert.equal(T.done, 10, 'after a day four hands are enough, and nobody has to press again'); assert.equal(T.ft[9], T0 + DAY);
  L[4].n.mof.b = { 9: T0 + 5 * 36e5 }; T = G.mofTally(L); assert.equal(T.done, 10); assert.equal(T.ft[9], T0 + 5 * 36e5);
  /* a quiet region: one hand fewer for every whole day, two at the least */
  assert.deepEqual([0, .9, 1, 2.5, 3, 9].map(d => G.mofHandsAt(9, [1, 1], T0, T0 + d * DAY)), [5, 5, 4, 3, 2, 2]);
  /* hands more than a day apart are not one push */
  for (const x of L) x.n.mof.b = {}; L[0].n.mof.b = { 9: T0 }; L[1].n.mof.b = { 9: T0 + 1.5 * DAY }; L[2].n.mof.b = { 9: T0 + 1.6 * DAY }; assert.equal(G.mofTally(L).done, 9);
});

test('gold: three phases of every region hold it, never the same for all, never in a first or a blasting phase', () => {
  const seen = new Set();
  for (const r of ['meridian', 'orient', 'sunken', 'north', 'forbidden', 'aa', 'bb', 'cc']) { const s = J(G.mofSeams(r)); seen.add(s.join()); assert.equal(s.length, 3); assert.deepEqual(s, [...s].sort((a, b) => a - b));
    s.forEach((d, i) => assert.ok(d >= [5, 14, 21][i] && d <= [8, 18, 27][i], r)); for (const d of s) assert.equal(G.mofBlast(d, [2, 2]), 0); }
  assert.ok(seen.size > 4);
  const d = 6, t = G.mofTot(d); assert.deepEqual([.04, .05, .2, .3].map(p => G.mofBars(Math.ceil(t * p), d)), [0, 1, 2, 3]);
});

test('one nation gives, presses and wins: the whole way, from its own side', () => {
  const g = load(), now = g.now, L = region(0, { of: 6 }); for (const x of L) delete x.n.mof; g.world(L);
  const each = f => { for (const x of L) { g.as(x.id); f(x); g.keep(); now.t += 1000; } };
  const W = [1, 1]; let gold = 0;
  for (let d = 0; d < N; d++) {
    /* the edicts at 5 and 15 come, and are answered */
    each(x => { const due = J(g.mofDue(g.S.nation)).map(i => i.id); for (const i of g.MOF_ISSUES) assert.equal(due.includes(i.id), d >= i.at && !(i.mv && d >= i.at + 5), `${i.id} at ${d}`); });
    if (d === 7) each(x => { const n = J(g.S.nation); n.answered = [{ id: 'mof-powder', o: x.id === 'u5' ? 1 : 2, t: now.t }]; g.S.nation = n; g.mofFace(x.id === 'u0' ? 3 : 0); assert.equal(g.S.nation.mof.v[1].o, x.id === 'u5' ? 1 : 2); });
    if (d === 10) { assert.equal(g.mofState().T.W[0], 2, 'twice the powder'); W[0] = 2; }
    const c = J(g.mofCost(d, W));
    /* three give most of it, the rest a twentieth and more */
    const cut = [.27, .24, .2, .13, .1, .06];
    each(x => { const i = +x.id.slice(1); for (const [r, v] of Object.entries(c)) if (g.mofState().T.done === d) g.mofGive(r, i === 5 ? 9e4 : Math.ceil(v * cut[i])); });
    for (const x of L) { g.as(x.id); for (const r of Object.keys(c)) if (g.mofState().T.done === d && !g.mofState().T.ready) g.mofGive(r, 9e4); g.keep(); }
    if (g.mofBlast(d, W)) { assert.equal(g.mofState().T.ready, true, 'the powder is laid in phase ' + (d + 1)); each(() => { if (g.mofState().T.ready) g.mofPress(); }); if (g.mofState().T.done === d) { assert.equal(d > 9, true, 'six hands are enough for the first blast'); now.t += DAY - 5e3; g.mofState(); } }
    assert.equal(g.mofState().T.done, d + 1, 'phase ' + (d + 1));
    each(x => g.mofRaise(g.S.nation, g.mofState().T, now.t));
  }
  const T = g.mofState().T; assert.equal(T.who.length, 6); assert.deepEqual(J(T.W), [2, 1]);
  const at = Object.fromEntries(T.who.map((x, i) => [x.id, i + 1]));
  each(x => { const n = g.S.nation, k = at[x.id]; gold += n._gold || 0;
    assert.equal(n.mof.k, k); assert.equal(n.mof.ph, 30); assert.deepEqual(J(n.mof.q), { 1: 2, 2: 1 });
    assert.equal(g.mofLand(n) - (k <= 5 ? [50, 40, 30, 20, 10][k - 1] : 0), 2 * n.log.filter(l => l.k === 'mofr').length);
    assert.equal(g.cap(n), 12, 'room for two more mandate'); const got = J(g.mofPieces(k)); assert.deepEqual(got, [...(k <= 5 ? ['lp-mof-' + k] : []), 'fp-cliff', 'pb-mountain']);
    assert.deepEqual(J(g.UNLOCK_SOURCES[0].earned(n)), got); });
  assert.ok(gold >= 18 && gold <= 36, `three seams of about ten bars (${gold})`);
  /* the faces: five, in the order of the gifts, with the wink that was asked for */
  assert.deepEqual(J(T.cv.f.map(f => f.i)), J(T.who.slice(0, 5).map(x => x.id))); assert.equal(T.cv.f.find(f => f.i === 'u0').x, 3);
  /* a new leader changes nothing on the rock */
  g.as('u0'); g.S.nation.leader = 'Somebody Else'; g.keep(); g.S.nation = J(g.S.nation); assert.equal(g.mofState().T.cv.f.find(f => f.i === 'u0').l, 'Leader 0');
  g.mofGive('iron', 100); assert.match(g.said.at(-1), /finished/);
});

test('the link to the card back opens the Card Studio on it, once the page is drawn', () => {
  const g = load(), t = g.UNLOCK_AT['pb-mountain']; assert.equal(t.view, 'parpari'); assert.equal(t.href, '#parpari'); assert.match(t.target, /data-k="w"\]\[data-v="mountain"/);
  assert.equal(g.PRP.studio, false); t.setup(); assert.deepEqual([g.PRP.studio, g.PRP.match, g.PRP.boards], [true, null, false]); assert.ok(t.late);
  assert.deepEqual(Object.keys(g.UNLOCK_AT), ['pb-mountain'], 'the papers and the flag design have their places in Customise');
});

test('a full desk: the edict by which the region decides lands all the same, an ordinary one waits for room', () => {
  const src = read('1130-economic-sanctions.js'), at = src.indexOf('syncInbox=(f=>function(n,now){\n  const m=f.apply(this,arguments);let due=[];try{due=gwsDue(m);}'), hook = src.slice(at, src.indexOf('})(syncInbox);', at) + 14); assert.ok(at > 0);
  const land = (inbox, due) => J(vm.runInNewContext(`const clone=o=>JSON.parse(JSON.stringify(o)),EDICT_KEEP=10,deskN=L=>L.filter(x=>!x.cr).length;let syncInbox=n=>n,gwsDue=()=>due;${hook};syncInbox(n,0)`, { n: { inbox }, due }).inbox);
  const full = Array.from({ length: 10 }, (_, i) => ({ id: 'x' + i, at: i })), g = load(), L = region(5); g.world(L); g.as('u0');
  const due = J(g.mofDue(g.S.nation)); assert.deepEqual(due.map(x => [x.id, x.mv]), [['mof-powder', 1]]);
  assert.deepEqual(land(full, due).slice(10), [{ id: 'mof-powder', at: due[0].at }], 'and the mark is not kept in the record');
  assert.equal(land(full, [{ id: 'mof-dust', at: 5 }]).length, 10); assert.deepEqual(land(full.slice(0, 9), [{ id: 'mof-dust', at: 5 }, { id: 'arena-1', at: 6 }]).slice(9), [{ id: 'mof-dust', at: 5 }]);
  assert.equal(g.MOF_ISSUES.filter(i => i.mv).length, 2);
});

test('a stone in the wall for every nation that gave, in the order in which they came, with its emblem; it stays when the nation goes', () => {
  const g = load(), looks = [{ flag: { e: 'star' } }, { flag: { e: 'none', layers: [{ k: 'emblem', e: 'anchor' }, { k: 'emblem', e: 'e-tulip' }, { k: 'stripe' }] } }, { flag: { e: 'gone-from-the-list' }, arms: { on: 1, c: 'c-lion' } }, { name: 'The Free City of Øresund', arms: { on: 0, c: 'c-lion' } }, { name: 'ostrava' }, { name: '★' }, {}];
  const L = region(30, { of: 7, skew: 90, ex: i => i === 6 ? { p: {} } : { t0: T0 + [5, 1, 4, 2, 3, 6][i] * 60000 } }); L.forEach((x, i) => Object.assign(x.n, looks[i]));
  assert.deepEqual(L.slice(0, 6).map(x => g.mofMark(x.n)), ['star', 'e-tulip', 'c-lion', ':FC', ':O', ':?']);
  /* six of seven gave; a seventh that gave nothing has no stone. Six are too few for every phase, so the mountain is not finished */
  L[6].n.mof.p = {}; g.world(L); g.as('u6'); const W = J(g.mofWall(g.mofState().T)); assert.deepEqual(W.map(x => x.split('|')[0]), ['u1', 'u3', 'u4', 'u2', 'u0', 'u5']);
  assert.ok(W.every(x => /^u\d\|[1-5]\|/.test(x))); assert.equal(W.find(x => x.startsWith('u0|')).split('|')[1], '5', 'the widest for the one that gave the most');
  /* the opening: kept with the faces, and there after a nation has gone or changed its flag; one more that comes in later is added */
  const h = load(), M = region(30, { of: 5, skew: 50 }); M.forEach((x, i) => Object.assign(x.n, looks[i])); h.world(M); for (const x of M) { h.as(x.id); h.mofRaise(h.S.nation, h.mofState().T, T0); h.keep(); }
  const kept = J(h.S.nation.mof.cv.m); assert.equal(kept.length, 5); const left = M.filter(x => x.id !== 'u2'); left[0].n.flag = { e: 'anchor' }; h.world(left); h.as('u0');
  assert.deepEqual(J(h.mofWall(h.mofState().T)), kept);
});

test('race news: a nation that pushes into the first five or up in them notes whom it passed', () => {
  const g = load(), L = region(2, { of: 6, skew: 40 }); g.world(L); g.as('u5'); assert.equal(g.mofState().T.who.findIndex(x => x.me), 5);
  g.mofGive('timber', 100); const e = J(g.S.nation.mof.e); assert.equal(e.length, 1); assert.equal(e[0].k, 5 - (g.mofState().T.who.findIndex(x => x.me) < 4 ? 5 - e[0].k : 0)); assert.ok(e[0].o && e[0].o !== 'u5' && /^N\d$/.test(e[0].n)); g.keep();
  const was = e[0]; g.mofGive('iron', 150); const f = J(g.S.nation.mof.e); assert.equal(f.length, 1, 'one line for one push within the hour'); assert.ok(f[0].k <= was.k);
});

test('nothing is given, voted or settled before the region’s nations are in', () => {
  const g = load(), L = region(3); g.world(L); g.as('u0'); g.heard(false); const was = J(g.S.nation);
  g.mofGive('iron', 100); g.mofPress(); g.mofFace(2); assert.deepEqual(J(g.S.nation), was); assert.match(g.said.at(-1), /still coming in/);
});

test('the record: read back as it was, and nothing foreign gets in', () => {
  const g = load(), norm = d => { const n = { log: [], mdt: d.mdt && { v: Math.min(d.mdt.v, 14), t: d.mdt.t } }; for (const f of g.NORM_HOOKS) f(n, d); return J(n); };
  const mof = { r: 'meridian', p: { 0: { iron: 40.5 }, 29: { food: 3 } }, ph: 30, t: T0, t0: T0 - 5, h: [{ t: T0, d: 29, c: { food: 3 }, f: 1 }], fx: { 29: T0 }, rx: { 9: T0 }, b: { 9: T0 }, v: { 1: { o: 2, t: T0 } }, q: { 1: 2, 2: 0 }, x: 3, e: [{ t: T0, k: 2, o: 'u1', n: 'N1' }], k: 2, cv: { t: T0, f: [{ i: 'u0', n: 'N0', l: 'Leader', p: { s: 'x', l: { h: 3 } }, x: 1 }], m: ['u0|5|e-tulip', 'Zy12345678|1|:ÉB', 'u3|2|c-lion'] } };
  assert.deepEqual(norm({ mof }).mof, mof); assert.deepEqual(norm({ mof: { ...mof, cv: { ...mof.cv, m: ['u0|5|e-tulip', 'u1|9|star', 'u2|2|<b>', 'u3|1|:<b', 'elevensigns|1|star', 7, null] } } }).mof.cv.m, ['u0|5|e-tulip']); assert.deepEqual(norm({ mof, mdt: { v: 17, t: 5 } }).mdt, { v: 17, t: 5 }); assert.deepEqual(norm({ mofx: { l: 90, c: 20, k: 4 } }).mofx, { l: 90, c: 20, k: 4 });
  const bad = norm({ mof: { r: 'meridian', p: { 30: { iron: 5 }, 2: { gold: 5, iron: -3 }, 3: 'x' }, ph: 99, t: 'x', v: { 1: { o: 5, t: T0 }, 3: { o: 1, t: T0 } }, q: { 1: 7 }, x: 9, e: [{ t: T0, k: 8 }], k: 11, cv: { t: T0, f: [{ i: 'u', p: 5 }] }, b: { 31: 5 }, zz: 1 }, mofx: [] });
  assert.deepEqual(bad.mof, { r: 'meridian', p: {}, ph: 30, t: 0 });
  assert.equal(norm({ mof: 'x' }).mof, undefined); assert.equal(norm({}).mof, undefined);
});

test('a nation that moves away keeps what it earned, and starts again there', () => {
  const g = load(), n = { mof: { r: 'orient', p: { 0: part(0, null, 5), 1: { iron: 1 } }, ph: 30, t: T0, k: 2 } };
  assert.equal(g.mofLand(n), 42); g.mofFresh(n); assert.equal(n.mof.r, 'meridian'); assert.deepEqual(J(n.mofx), { l: 42, c: 1, k: 2 }); assert.equal(g.mofLand(n), 42); assert.equal(g.mofTop(n), 2);
});

test('five letter papers, one for each of the first five, from legendary to common; the design and the back for all ten', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(k => G.UNLOCKS['lp-mof-' + k].n.match(/\((\w+)\)/)[1]), ['Legendary', 'Epic', 'Rare', 'Uncommon', 'Common']);
  assert.deepEqual(J(G.MOF_TOP), [50, 40, 30, 20, 10]); assert.deepEqual(J([5, 6, 10, 11, 0].map(G.mofPieces)).map(a => a.length), [3, 2, 2, 0, 0]);
  assert.deepEqual(J(G.PATTERNS.cliff), ['Cliff Face', 3]); assert.equal(G.UNLOCKS['pb-mountain'].k, 'ppback');
});

const file = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('what the region decided gives the phases their own names and texts', () => {
  const at = (W, d) => J(G.mofPh(d, W)), base = J(G.MOF_PH).map(x => x[0]);
  for (let d = 0; d < N; d++) { assert.equal(at([1, 1], d)[0], base[d]); assert.equal(at([null, null], d)[0], base[d]); }
  for (let d = 10; d < 14; d++) { assert.match(at([0, 1], d)[0], /by hand$/, 'no blast is announced where there is none'); assert.match(at([2, 1], d)[0], /doubled$/); assert.equal(G.mofBlast(d, [0, 1]), 0); }
  assert.equal(at([0, 1], 9)[0], 'The first blast', 'the first comes before the decision');
  assert.match(at([1, 2], 22)[0], /chins/, 'no collars where the faces stop at the chin'); assert.match(at([1, 0], 21)[0], /larger$/);
  const all = new Set(); for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) for (let d = 0; d < N; d++) { const [t, s] = at([a, b], d); all.add(t); assert.ok(t.length < 34 && s.length > 40 && s.length < 260, t); assert.ok(!/["—]|\w'\w/.test(t + s), t); }
  assert.equal(all.size, 30 + 8 + 3);
});

test('the picture still knows a portrait: the lines of a face it carves are the ones the portrait draws', () => {
  const lines = file('game/lazy/mountain.js').match(/const MOF_LINE=\[([^\]]+)\]/)[1].match(/'[^']+'/g).map(s => s.slice(1, -1));
  assert.equal(lines.length, 5); const portrait = read('0920-edict-works-jobs-and-unemployment.js');
  for (const l of lines) assert.ok(portrait.includes(l), `ptBust draws ${l}`);
});

test('the lazy page is lent every name it asks for, and nothing it does not', () => {
  const lazy = file('game/lazy/mountain.js'), page = read('2027-01-02-mountain-page.js');
  const asks = [...lazy.matchAll(/const \{([^}]+)\} = G;/g)].flatMap(m => m[1].split(',').map(s => s.trim()).filter(Boolean));
  const lent = page.match(/LZ_API\.mountain=\(\)=>\(\{([\s\S]*?)\}\);/)[1].replace(/\[[^\]]*\]/g, '0').split(/,(?![^(]*\))/).map(s => s.trim().split(':')[0]);
  assert.deepEqual([...asks].sort(), [...lent].sort()); assert.equal(new Set(asks).size, asks.length);
});

test('the small heads have the stone of the big ones', () => {
  const css = file('game/lazy/mountain.js').match(/const MOF_CSS='([^']+)'/)[1];
  assert.ok(file('game/parts/css/2027-01-02-mountain.css').includes(css.replace(/\.st(?=[ {])/g, '.mof-st')));
});

test('the card back is the ten’s alone: the server reads it from the nation’s record', async () => {
  const { ppDeedBacks, ppCdCheck, ppPackBack, ppPackBackSvg, ppBackName } = await import('../functions/parpari-core.js');
  for (const k of [1, 5, 10]) { assert.deepEqual(ppDeedBacks({ mof: { k } }), ['pb-mountain']); assert.deepEqual(ppDeedBacks({ mofx: { k } }), ['pb-mountain'], 'kept after a move'); }
  for (const n of [null, {}, { mof: {} }, { mof: { k: 0 } }, { mof: { k: 11 } }, { mof: { k: '1' } }, { mof: { k: 1.5 } }, { mofx: { l: 9 } }]) assert.deepEqual(ppDeedBacks(n), []);
  assert.ok(ppPackBack('mountain')); assert.ok(!ppPackBack('constructor')); assert.equal(ppBackName('mountain'), 'Carved in Stone'); assert.ok(ppPackBackSvg('mountain').length > 900);
  assert.equal(ppCdCheck({ w: 'mountain' }, 0, []).code, 'pp_deed'); assert.equal(ppCdCheck({ w: 'mountain' }, 0, ['pb-mountain']).code, '');
});
