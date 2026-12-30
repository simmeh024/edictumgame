// The Great Renovation, the region's ninth wonder (game/parts/js/2027-01-03-renovation-rules.js, docs/great-renovation.md):
// three teams that are chosen for good, four days of sign-up and inspection, a statue that leans further on a day without a
// gift, phases that open to everybody, the big pull, and Bartholomew the snail.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const raw = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = f => raw('game/parts/js/' + f);
const rules = read('2027-01-03-renovation-rules.js'), edicts = read('2027-01-03-renovation-edicts.js'), page = read('2027-01-03-renovation-page.js'), lazy = raw('game/lazy/renovation.js');
const parade = read('1180-order-a-parade.js');
const fn = (src, name) => { const m = src.match(new RegExp(`^(const ${name}=|function ${name}\\().*$`, 'm')); assert.ok(m, name + ' is found'); return m[0]; };
const DAY = 864e5, AT = Date.UTC(2027, 1, 1), START = AT + 4 * DAY, J = x => JSON.parse(JSON.stringify(x));

/* the rules with what they stand on, for a region whose records are L; the mountain was unveiled at AT */
function load() {
  const now = { t: START };
  const ctx = vm.createContext({ console, ISSUES: [], ISSUE_BY_ID: {}, now });
  vm.runInContext(`
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num0=v=>Number(v)||0,fmt0=String,esc=String,clone=o=>JSON.parse(JSON.stringify(o)),list=a=>a.join(', ');
const REG={id:'meridian',the:'the Meridian Reach'},S={mode:'world',nation:null,world:{}},OBS=false,WND_HAP_JOIN=36e5,MOF_N=30,UNLOCKS={},UNLOCK_SOURCES=[],FG_PAT={},PATTERNS={},FG_UNDER={},FG_PU={},FG_PFB={},FG_OWN={},GWS_IDS=['arena','mint','exch'],COMMIT_HOOKS=[],NORM_HOOKS=[],COMMITS=[];
const Date=Object.assign(function(){},{now:()=>now.t,UTC:globalThis.Date.UTC});
const said=[],toast=m=>said.push(m),render=()=>{},resName=r=>r,fmtDate=t=>'D'+(t-${AT})/864e5,fmtTime=()=>'12:00',window={},setTimeout=()=>{};
const stockNow=n=>({...n.stock}),roundStock=s=>s;let SEEN=new Map();const issLast=()=>SEEN;
let HEARD=true,MTN=true,WORLD=[];const mofHeard=()=>HEARD,mofActive=()=>MTN,MS={T:{done:30,at:${AT}}},mofState=()=>MS,allNations=()=>WORLD.map(x=>x.id===S.me?{...x,n:S.nation,me:true}:x);
let landEarned=n=>0,earnedAt=n=>0,gwsDue=n=>[],uxUnlockInfo=()=>null,pkBacks=()=>[],chWonders=()=>0,UNLOCK_AT={'pb-mountain':{view:'games',target:'x'}},cxUpQuote=(n,ct,k,to)=>({cost:{iron:100,timber:33,goods:1},hours:4,gold:k==='x'?2:0});
const achM=()=>0,achDef=()=>{},achYes=()=>({}),aGifts=()=>0,aLth=aGifts,aDam=aGifts,aHal=aGifts,aGws=aGifts,aMof=aGifts;
function commit(n){for(const f of COMMIT_HOOKS)f(n,S.nation,now.t);n.updatedAt=now.t;COMMITS.push(n);S.nation=n;}
${fn(parade, 'gwsAmt')}
${edicts}
${rules}
Object.assign(globalThis,{RNO_ISSUES,RNO_PH,RNO_SPOT,RNO_TEAMP,rnoCost,rnoTot,rnoTotal,rnoCapOf,rnoShareOf,rnoTally,rnoState,rnoJoin,rnoLook,rnoGive,rnoHeave,rnoBar,rnoRaise,rnoLand,rnoTop,rnoDue,rnoHandsAt,rnoTeamPrize,rnoRewarded,rnoLandOf,rnoCut,rnoHasSpot,
  landEarned:n=>landEarned(n),quote:(...a)=>cxUpQuote(...a),backs:()=>pkBacks(),said,S,NORM_HOOKS,UNLOCKS,UNLOCK_SOURCES,UNLOCK_AT,FG_PAT,PATTERNS,world:L=>{WORLD=L;rnoMemo.v=null;},heard:v=>{HEARD=v;},mountain:v=>{MTN=v;rnoMemo.v=null;},
  as:id=>{S.me=id;S.nation=WORLD.find(x=>x.id===id).n;rnoMemo.v=null;},keep:()=>{WORLD=WORLD.map(x=>x.id===S.me?{...x,n:S.nation}:x);rnoMemo.v=null;},fresh:()=>{rnoMemo.v=null;},seen:m=>{SEEN=m;}});`, ctx);
  return ctx;
}
const G = load();
const T = (L, now, at) => G.rnoTally(L, at === undefined ? AT : at, now);
const nat = (id, rno, more) => ({ id, n: { name: 'N' + id, founded: 1, inbox: [], answered: [], log: [], updatedAt: 9e15, stock: { food: 9e4, timber: 9e4, iron: 9e4, oil: 9e4, goods: 9e4 }, ...(rno ? { rno: { r: 'meridian', a: AT, t: START, p: {}, ph: [0, 0, 0, 0], ...rno } } : {}), ...more } });
const every = to => Array.from({ length: to }, (_, i) => i), ALL = 2 ** 12 - 1;
/* nine nations, three in each team, that gave the first d[k] phases of each team, one phase of every team a day, and `last` of
   the four together; every day has its gift, and every spot was settled */
function region(d, last = 0, ex = () => ({})) {
  return every(9).map(i => { const tm = i % 3, p = {}, g = {}, fx = {}; for (let q = 0; q < d[tm]; q++) { const s = tm * 8 + q; p[s] = Object.fromEntries(Object.entries(J(G.rnoCost(s, ALL, 0))).map(([r, v]) => [r, v / 3])); g[s] = START + (q + .5) * DAY; if (i < 3) fx[s] = g[s]; }
    for (let q = 0; q < last; q++) { const s = 24 + q; p[s] = Object.fromEntries(Object.entries(J(G.rnoCost(s, ALL, 0))).map(([r, v]) => [r, v / 9])); g[s] = START + (8.5 + q) * DAY; if (!i) fx[s] = g[s]; }
    return nat('u' + i, { tm, j: AT + i, t0: START + i, p, g, fx, s: ALL, dy: every(40), ...ex(i, tm) }); });
}

test('twenty-eight phases: 40,000 for each team and 30,000 together', () => {
  assert.equal(G.RNO_PH.length, 28); assert.equal(G.rnoTotal(), 150000);
  for (const k of [0, 1, 2]) assert.equal(every(8).reduce((t, i) => t + G.rnoTot(k * 8 + i), 0), 40000, 'team ' + k);
  for (const k of [0, 1, 2]) assert.deepEqual(every(8).map(i => G.rnoTot(k * 8 + i)), [3800, 4200, 4600, 4800, 5000, 5300, 5800, 6500], 'the teams work through phases of the same size');
  assert.equal([24, 25, 26, 27].reduce((t, s) => t + G.rnoTot(s), 0), 30000);
  for (const [t, s, c] of J(G.RNO_PH)) { assert.ok(t.length < 22, t); assert.ok(s.length > 40 && s.length < 190, t + ' ' + s.length); assert.ok(!/["—]|\w'\w/.test(t + s), t); assert.equal(c.length, 5); }
  assert.equal(new Set(J(G.RNO_PH).map(x => x[0])).size, 28);
});

test('a surprise costs its phase 1,000 more, in what its team works with', () => {
  assert.equal(G.RNO_SPOT.length, 12); assert.equal(G.rnoTotal(0, 0), 162000); assert.equal(G.rnoTotal(ALL, 0), 150000);
  const S = J(G.RNO_SPOT); assert.deepEqual([0, 1, 2].map(k => S.filter(q => Math.floor(q[1] / 8) === k).length), [4, 4, 4]); assert.equal(new Set(S.map(q => q[1])).size, 12);
  for (const [i, q] of S.entries()) { assert.equal(q[2].length, 3); assert.equal(G.rnoTot(q[1], ALL - 2 ** i, 0) - G.rnoTot(q[1], ALL, 0), 1000, q[0]); for (const x of q[2]) assert.ok(!/["—]|\w'\w/.test(x) && x.length < 140, x); }
  assert.equal(G.rnoTot(25, ALL, 3) - G.rnoTot(25, ALL, 0), 1500, 'and every idle day props the statue with 500 iron');
});

test('no nation carries a phase alone, and 5% of the drawn price earns its land credits', () => {
  for (const s of every(28)) { const t = G.rnoTot(s, ALL, 0); assert.equal(G.rnoCapOf(s, ALL, 0), Math.floor(t * (s < 24 ? .4 : .3))); assert.equal(G.rnoShareOf(s), Math.ceil(G.rnoTot(s) * .05)); }
});

test('it is announced with the mountain finished, and the work starts four days later', () => {
  let t = T([], AT + DAY); assert.equal(t.phase, 'sign'); assert.equal(t.start, START); assert.equal(t.lean, 8); assert.equal(t.on, false); assert.ok(t.track.every(x => !x.live)); assert.equal(t.frac, 0);
  t = T([], START); assert.equal(t.phase, 'work'); assert.deepEqual(J(t.track.map(x => x.live)), [true, true, true, false]);
  assert.equal(T([], AT, 0).phase, '', 'no mountain, no renovation');
  assert.equal(T([nat('a', { a: AT + 5 }), nat('b'  , { a: AT })], AT + DAY, AT + 9e5).at, AT, 'the day most records know, the first of them when they differ');
});

test('a team is for good, and full while it has two nations more than the smallest', () => {
  const L = [nat('me'), nat('a', { tm: 0, j: AT + 1 }), nat('b', { tm: 0, j: AT + 2 }), nat('c', { tm: 1, j: AT + 3 })]; G.now.t = AT + DAY; G.world(L); G.as('me'); G.said.length = 0;
  assert.deepEqual(J(G.rnoState().T.room), [false, true, true], '2, 1, 0'); G.rnoJoin(0); assert.equal(G.S.nation.rno, undefined); assert.match(G.said.at(-1), /Team Plinth is full for now/);
  G.rnoJoin(2); assert.equal(G.S.nation.rno.tm, 2); assert.equal(G.S.nation.rno.a, AT); G.keep(); assert.deepEqual(J(G.rnoState().T.room), [true, true, true], '2, 1, 1');
  G.rnoJoin(1); assert.equal(G.S.nation.rno.tm, 2); assert.match(G.said.at(-1), /a team is for good/);
  const old = T([nat('a', { tm: 0 }), nat('b', { tm: 0 }, { updatedAt: AT - DAY }), nat('c', { tm: 1 }), nat('d', { tm: 2 }, { updatedAt: AT - DAY })], AT + 3 * DAY);
  assert.deepEqual(J(old.size), [1, 1, 0], 'nations that have not played for three days are not counted'); assert.deepEqual(J(old.room), [true, true, true]);
});

test('joining and giving stay possible until the end, but not before the nations are in', () => {
  G.now.t = START + DAY; G.world([nat('me'), ...region([2, 2, 2])]); G.as('me'); G.heard(false); G.rnoJoin(1); assert.equal(G.S.nation.rno, undefined); assert.match(G.said.at(-1), /still coming in/); G.heard(true);
  G.rnoGive(1, 'iron', 50); assert.match(G.said.at(-1), /Choose a team first/); G.rnoJoin(1); assert.equal(G.S.nation.rno.s, ALL, 'and takes over what the inspection found'); G.rnoGive(1, 'iron', 50); assert.equal(G.S.nation.rno.p[10].iron, 50); assert.equal(G.S.nation.stock.iron, 89950);
});

test('the inspection: a spot a day, three nations settle one', () => {
  const at = h => AT + h * 36e5; G.world([nat('me'), nat('a', { lk: { 3: at(2) } }), nat('b', { lk: { 3: at(5) } })]); G.now.t = at(6); G.as('me'); G.said.length = 0;
  assert.equal(G.rnoState().T.mask, 0); G.rnoLook(3); assert.match(G.said.at(-1), /^The left sandal: “Behind the strap is a very small door.*That settles it/); assert.equal(G.rnoHasSpot(G.rnoState().T.mask, 3), true);
  G.rnoLook(4); assert.match(G.said.at(-1), /looked at one spot today/); assert.equal(G.S.nation.rno.lk[4], undefined);
  G.now.t = at(25); G.keep(); G.rnoLook(3); assert.match(G.said.at(-1), /already been there/); G.rnoLook(4); assert.match(G.said.at(-1), /2 more nations have to look/); assert.equal(Object.keys(G.S.nation.rno.lk).length, 2);
  G.now.t = START + 1; G.fresh(); G.rnoLook(5); assert.match(G.said.at(-1), /inspection is over/);
  assert.equal(T([nat('a', { lk: { 1: START - 1 } }), nat('b', { lk: { 1: START } }), nat('c', { lk: { 1: AT + 1 } })], START + 9).mask, 0, 'a look after the start does not count');
  assert.equal(T([nat('a', { s: 5 }), nat('b', { s: 5 }), nat('c', { s: 1 })], START + 9).mask, 5, 'after the start what most records kept is what was found');
});

test('a team works through its own eight, side by side with the others', () => {
  const t = T(region([3, 1, 0]), START + 2.6 * DAY); assert.deepEqual(J(t.done), [3, 1, 0, 0]); assert.equal(t.phase, 'work'); assert.equal(t.lag, 2, 'the shadow falls on the team furthest behind'); assert.equal(t.lean, 7); assert.equal(t.idle, 0);
  assert.equal(T(region([1, 1, 1]), START + DAY).lag, -1, 'on nobody while the last are level');
  const e = T(region([8, 8, 8]), START + 8 * DAY); assert.equal(e.phase, 'last'); assert.deepEqual(J(e.track.map(x => x.live)), [false, false, false, true]); assert.equal(e.lean, 2); assert.equal(Math.round(e.frac * 1000) / 1000, .8);
  assert.equal(T(region([8, 8, 7]), START + 8 * DAY).track[3].live, false, 'the last four wait for all three');
});

test('an hour without a gift is nothing, a day opens a phase to everybody, and it stays open', () => {
  const L = region([1, 1, 1]), g = START + .5 * DAY; let t = T(L, g + DAY - 1); assert.equal(t.track[0].open, false); assert.equal(t.track[0].opens, g + DAY); t = T(L, g + DAY); assert.equal(t.track[0].open, true);
  G.now.t = g + DAY + 5; G.world(L); G.as('u0'); const cap = G.rnoCapOf(9, ALL, 0);
  assert.equal(G.rnoBar(G.rnoState().T, G.S.nation, 1), ''); G.rnoGive(1, 'iron', Infinity); assert.equal(G.S.nation.rno.p[9].iron, 2600, 'without a limit'); assert.ok(2600 > cap); assert.ok(G.S.nation.rno.o[9]); G.keep();
  assert.equal(G.rnoState().T.track[1].open, true, 'and it stays open after that gift');
  const M = L.map(x => ({ ...x, n: J(x.n) })); M[1].n.rno.g[9] = g + .2 * DAY; M[1].n.rno.p[9] = { food: 10 }; assert.equal(T(M, g + DAY + 5).track[1].open, false, 'a gift within the day keeps it for its team');
});

test('a nation gives to its own team, up to 40% of a phase; once its team is done it helps, still up to 40%', () => {
  G.now.t = START + 3600e3; G.world(region([0, 0, 0])); G.as('u1'); G.rnoGive(0, 'iron', 50); assert.match(G.said.at(-1), /Team Plinth does its own work/); G.rnoGive(1, 'oil', Infinity); G.rnoGive(1, 'goods', Infinity); const cap = G.rnoCapOf(8, ALL, 0);
  assert.equal(cap, 1520); assert.equal(G.S.nation.rno.p[8].oil + (G.S.nation.rno.p[8].goods || 0), cap); G.rnoGive(1, 'iron', 50); assert.match(G.said.at(-1), /no nation may give more than 40%/);
  const L = region([8, 3, 3], 0, i => ({ g: Object.fromEntries(every(24).map(s => [s, START + 7.6 * DAY])) })); G.now.t = START + 8 * DAY; G.world(L); G.as('u0'); assert.equal(G.rnoBar(G.rnoState().T, G.S.nation, 1), ''); G.rnoGive(1, 'iron', Infinity); assert.equal(G.S.nation.rno.p[11].iron, G.rnoCapOf(11, ALL, 0));
  G.keep(); assert.equal(G.rnoState().T.team[0][0].id, 'u0', 'and it counts for its place in its own team');
});

test('a day on which nobody gives makes it lean, to twelve degrees at most', () => {
  const L = d => region([0, 0, 0], 0, () => ({ dy: d })); assert.equal(T(L([]), START + .9 * DAY).lean, 8, 'the day itself is not over yet'); assert.equal(T(L([]), START + 2.5 * DAY).lean, 9); assert.equal(T(L([0]), START + 2.5 * DAY).lean, 8.5); assert.equal(T(L([]), START + 30 * DAY).lean, 12); assert.equal(T(L([]), START + 30 * DAY).idle, 8);
  const e = region([8, 8, 8], 1, () => ({ dy: every(9) })), t = T(e, START + 20 * DAY); assert.equal(t.done[3], 1); assert.equal(t.idle, 0, 'and it stops when the ropes are tied');
  G.now.t = START + 1.2 * DAY; G.world(region([0, 0, 0], 0, () => ({ dy: [0] }))); G.as('u2'); G.rnoGive(2, 'goods', 10); assert.deepEqual(J(G.S.nation.rno.dy), [0, 1], 'a gift keeps the days its record knows, and adds its own');
});

test('the big pull: five within a day with somebody of every team, one fewer for each day, two at the least', () => {
  const rx = START + 11 * DAY, up = (b, more) => region([8, 8, 8], 2, (i, tm) => ({ rx, ph: [8, 8, 8, 1], b: b[i] || undefined, fx: {}, g: { ...Object.fromEntries(every(24).map(s => [s, START + 7.5 * DAY])), 24: START + 8.5 * DAY, 25: rx }, ...more })), H = [0, 1, 2, 3, 4].map(h => rx + h * 36e5);
  let t = T(up([]), rx + 9e5); assert.equal(t.done[3], 1); assert.equal(t.pull.ready, true); assert.equal(t.track[3].ready, true); assert.equal(G.rnoHandsAt(rx, rx + 1), 5); assert.equal(G.rnoHandsAt(rx, rx + 2.5 * DAY), 3); assert.equal(G.rnoHandsAt(rx, rx + 9 * DAY), 2);
  assert.equal(T(up(H.slice(0, 4)), rx + DAY / 2).done[3], 1, 'four are not enough'); t = T(up(H), rx + DAY / 2); assert.equal(t.done[3], 2); assert.equal(t.ft[25], H[4], 'upright when the fifth pulled'); assert.equal(t.lean, 0);
  const two = up([H[0], H[1], 0, H[2], H[3], 0, H[4]]); assert.equal(T(two, rx + DAY / 2).done[3], 1, 'nobody of Team Gold'); assert.equal(T(two, rx + DAY + 1).done[3], 2, 'from the second day any team will do, and one fewer');
  assert.equal(T(up([H[0], rx + 1.1 * DAY]), rx + 1.2 * DAY).done[3], 1); assert.equal(T(up([rx + 3.1 * DAY, rx + 3.2 * DAY]), rx + 3.3 * DAY).done[3], 2, 'two on the fourth day');
  G.now.t = rx + 5 * 36e5; G.world(up([H[0], H[1], H[2], H[3]])); G.as('u4'); G.S.nation.rno.b = undefined; G.fresh(); G.world(up([H[0], H[1], H[2], H[3], 0])); G.as('u4'); G.said.length = 0; G.rnoHeave(); assert.equal(G.rnoState().T.done[3], 2); assert.match(G.said.join(' '), /phase 2 of 4 is finished: the big pull/); assert.ok(G.S.nation.rno.fx[25]);
});

test('what it pays: every phase, the team’s place, the first of each team', () => {
  const L = region([8, 8, 8], 4, (i, tm) => ({ b: START + 9.5 * DAY + i, rx: START + 9.5 * DAY })).map((x, i) => { const w = x.n.rno; for (const s of Object.keys(w.g)) if (s < 24) w.g[s] -= [3, 6, 0][i % 3] * 36e5; for (const s of Object.keys(w.fx)) if (s < 24) w.fx[s] -= [3, 6, 0][i % 3] * 36e5; if (i === 4) for (const r in w.p[8]) w.p[8][r] += 5; return x; });
  G.now.t = START + 12 * DAY; const t = T(L, G.now.t); assert.equal(t.phase, 'done'); assert.deepEqual(J(t.ord), [1, 0, 2]); assert.equal(t.end, START + 11.5 * DAY); assert.equal(t.snail.won, 1); assert.equal(t.frac, 1);
  G.world(L); G.as('u4'); const n = J(G.S.nation), out = G.rnoRaise(n, G.rnoState().T, G.now.t); assert.equal(n.rno.k, 1); assert.equal(n.rno.w, '102'); assert.equal(n.rno.sn, 1); assert.equal(G.rnoRewarded(n.rno).length, 12); assert.equal(G.rnoTeamPrize(n.rno), 25); assert.equal(G.rnoLandOf(n.rno), 12 * 3 + 25 + 20); assert.equal(G.landEarned(n), 81); assert.ok(out.length >= 14);
  assert.deepEqual(J(G.UNLOCK_SOURCES[0].earned(n)), ['fp-scaffold', 'pb-climb', 't-snailfast']); assert.equal(n.log.filter(l => l.k === 'rnor').length, 12); assert.deepEqual(J(n.log.filter(l => /^rno[tks]$/.test(l.k)).map(l => l.k + l.a).sort()), ['rnok1:1', 'rnos1', 'rnot1:1']);
  const again = J(n); assert.equal(G.rnoRaise(again, G.rnoState().T, G.now.t).length, 0, 'once'); assert.deepEqual(J(again.rno), J(n.rno));
  G.as('u2'); const g = J(G.S.nation); G.rnoRaise(g, G.rnoState().T, G.now.t); assert.equal(G.rnoTeamPrize(g.rno), 10, 'the third team'); assert.equal(g.rno.k, 1);
  const idle = J(G.S.nation); idle.rno.p = {}; const M = L.map(x => x.id === 'u2' ? { ...x, n: idle } : x); G.world(M.map(x => ({ ...x, n: { ...x.n, rno: { ...x.n.rno, ph: [8, 8, 8, 4] } } }))); G.as('u2'); const z = J(G.S.nation); z.rno.ph = [0, 0, 0, 0]; G.rnoRaise(z, G.rnoState().T, G.now.t); assert.equal(G.rnoLandOf(z.rno), 0, 'who gave nothing wins nothing'); assert.equal(z.rno.sn, undefined); assert.equal(z.rno.kn, 1);
});

test('three phases of its own team are needed for the team’s prize', () => {
  const w = s => ({ r: 'meridian', tm: 0, w: '012', ph: [8, 8, 8, 0], p: Object.fromEntries(s.map(x => [x, { iron: 400 }])) });
  assert.equal(G.rnoTeamPrize(w([0, 1])), 0); assert.equal(G.rnoTeamPrize(w([0, 1, 8, 9])), 0, 'help does not count for it'); assert.equal(G.rnoTeamPrize(w([0, 1, 2])), 25); assert.equal(G.rnoTeamPrize({ ...w([0, 1, 2]), w: '' }), 0);
});

test('the snail: eighteen days to the top, and slower than him is a title too', () => {
  const f = d => T(region([1, 1, 1]), START + d * DAY).snail; assert.equal(f(9).f, .5); assert.equal(f(18).f, 1); assert.equal(f(40).f, 1); assert.equal(f(18).top, START + 18 * DAY); assert.equal(f(9).won, 0);
  const late = region([8, 8, 8], 4, i => ({ ph: [8, 8, 8, 4], fx: i ? {} : { 27: START + 18 * DAY + 1 }, g: {} })); assert.equal(T(late, START + 20 * DAY).snail.won, 2);
  assert.deepEqual(J(G.UNLOCK_SOURCES[0].earned({ rno: { sn: 2 } })), ['t-snailslow']); assert.deepEqual(J(G.UNLOCK_SOURCES[0].earned({ rno: { k: 4 }, rnox: { k: 3, sn: 1 } })), ['fp-scaffold', 'pb-climb', 't-snailfast']);
  for (const id of ['fp-scaffold', 'pb-climb', 't-snailfast', 't-snailslow']) { assert.ok(G.UNLOCKS[id], id); assert.ok(G.UNLOCK_SOURCES[0].how(id).length > 40); }
  assert.match(G.UNLOCK_AT['pb-climb'].target, /data-v="climb"/);
});

test('gifts settle through a commit, and a finished phase says what is next', () => {
  const L = region([0, 0, 0]); for (const i of [0, 3, 6]) L[i].n.rno.p[0] = Object.fromEntries(Object.entries(J(G.rnoCost(0, ALL, 0))).map(([r, v]) => [r, r === 'goods' ? (i ? v / 2 : 0) : v / 3])); L[6].n.rno.p[0].goods -= 10; for (const i of [0, 3, 6]) L[i].n.rno.g = { 0: START + 1 };
  G.now.t = START + 36e5; G.world(L); G.as('u0'); G.said.length = 0; G.rnoGive(0, 'goods', 200); assert.equal(G.S.nation.rno.p[0].goods, 10, 'no more than it needs'); assert.equal(G.rnoState().T.done[0], 1); assert.match(G.said.join(' '), /Team Plinth, phase 1 of 8 is finished: digging down\. Next: the jacks\..*3 land credits/); assert.deepEqual(J(G.S.nation.rno.ph), [1, 0, 0, 0]); assert.ok(G.S.nation.rno.fx[0]);
  assert.equal(G.S.nation.rno.h[0].f, 1); assert.equal(G.S.nation.rno.t0, START);
});

test('upgrades take 5% less once it stands, in this region only', () => {
  G.now.t = START + DAY; G.world(region([1, 1, 1])); G.as('u0'); assert.equal(G.quote(G.S.nation, null, 'farm', 1).cost.iron, 100);
  const L = region([8, 8, 8], 4, () => ({ ph: [8, 8, 8, 4] })); G.now.t = START + 13 * DAY; G.world(L); G.as('u0'); assert.deepEqual(J(G.quote(G.S.nation, null, 'x', 1)), { cost: { iron: 95, timber: 32, goods: 1 }, hours: 4, gold: 2 }, 'never below 1, and no gold off');
  assert.equal(G.rnoCut({ reg: 'elsewhere' }), 0); assert.equal(G.rnoCut({ npc: true }), 0); assert.equal(G.rnoCut({ rno: { r: 'meridian', ph: [8, 8, 8, 4] } }), .05, 'also before the others are loaded');
});

test('the record: what is not right is left out, and what it earned elsewhere is kept', () => {
  const norm = d => { const n = {}; for (const f of G.NORM_HOOKS) f(n, d); return J(n); };
  assert.deepEqual(norm({ rno: 'x' }), {}); assert.deepEqual(norm({ rno: { r: 'meridian', tm: 7, s: -1, ph: [99, 'a', 3, 9], p: { 40: { iron: 5 }, 2: { iron: 1e9, gold: 3 }, 3: {} }, w: '999', k: 8, sn: 3, dy: [1, 1, -4, 2.5, 0], lk: { 3: 5, 12: 6, x: 1 }, h: [{ t: 0 }, { t: 5, s: 2, c: { iron: 3 }, f: 1 }] } }),
    { rno: { r: 'meridian', p: { 2: { iron: 50000 } }, ph: [8, 0, 3, 4], t: 0, lk: { 3: 5 }, dy: [0, 1], h: [{ t: 5, s: 2, c: { iron: 3 }, f: 1 }] } });
  const full = J(region([2, 2, 2])[0].n.rno); assert.deepEqual(norm({ rno: { ...full, b: 9, rx: 8, o: { 3: 4 }, kn: 1, k: 2, sn: 1, w: '012' } }).rno.p, full.p);
  G.now.t = START + DAY; G.world([nat('me', { r: 'other', tm: 1, ph: [8, 8, 8, 4], w: '102', k: 2, sn: 2, p: { 8: { iron: 500 }, 9: { iron: 500 }, 10: { iron: 500 } } }), ...region([0, 0, 0])]); G.as('me'); G.rnoJoin(0);
  const n = G.S.nation; assert.equal(n.rno.r, 'meridian'); assert.deepEqual(J(n.rnox), { l: 3 * 3 + 25, c: 3, k: 2, sn: 2 }); assert.equal(G.rnoLand(n), 34); assert.equal(G.rnoTop(n), 2);
});

test('four edicts, as the work goes on, none of which decides anything', () => {
  const E = J(G.RNO_ISSUES); assert.deepEqual(E.map(x => x.at), [3, 10, 18, 28]); assert.ok(E.every(x => x.rno === 1 && !x.mv && x.o.length === 3 && x.fo === 1));
  for (const x of E) { assert.ok(x.q.length < 480, x.id); for (const o of x.o) { assert.ok(!/["—]|\w'\w/.test(x.t + x.q + o.t + o.h + o.fx), x.id); assert.ok(o.t.startsWith('“') && o.h && o.fx, x.id); const v = Object.values(o.e).filter(q => typeof q === 'number'); assert.ok(v.some(q => q > 0) && Math.max(...v.map(Math.abs)) <= 3, x.id); } }
  G.now.t = START + 4 * DAY; G.world(region([1, 1, 1])); G.as('u0'); G.seen(new Map()); assert.deepEqual(J(G.rnoDue(G.S.nation)), [{ id: 'rno-thumb', at: START + .5 * DAY }]); G.seen(new Map([['rno-thumb', 1]])); assert.equal(G.rnoDue(G.S.nation).length, 0); G.seen(new Map());
  G.world(region([4, 3, 3])); G.as('u0'); assert.deepEqual(J(G.rnoDue(G.S.nation)).map(x => x.id), ['rno-thumb', 'rno-teams']);
});

test('the flag design, and the card back in the studio once the renovation is known', () => {
  assert.equal(J(G.PATTERNS.scaffold)[1], 3); const h = G.FG_PAT.scaffold('#111', '#222', '#333', '#444', (x, y, w, q, c) => `<rect fill="${c}"/>`)[0]; for (const c of ['#111', '#222', '#333']) assert.ok(h.includes(c)); assert.ok(!/NaN|undefined/.test(h));
  G.now.t = START; G.world(region([0, 0, 0])); G.as('u0'); assert.deepEqual(J(G.backs()), [{ w: 'climb', p: 'climb', id: 'pb-climb', own: false, pack: 'the Great Renovation' }]); G.world([nat('me')]); G.as('me'); assert.equal(G.backs().length, 1, 'from the day the teams form'); G.mountain(false); assert.equal(G.backs().length, 0); G.mountain(true);
});

test('the page’s file is read before the rules’: what it runs at once uses nothing of theirs', () => {
  /* game/parts/js is joined in the order of the names, so a constant of the rules is not there yet when the page's file runs:
     "Cannot access … before initialization", and the game does not start (30 December 2026, before it was ever merged) */
  const theirs = new Set([...rules.matchAll(/\b(rno\w+|RNO_\w+)=(?![=>])/g)].map(m => m[1])); assert.ok(theirs.has('RNO_DAY') && theirs.size > 40);
  for (const l of page.split('\n')) { const m = /^(?:const|let) (\w+)=(.*)$/.exec(l); if (!m || /^(?:function\b|\(?[\w,=\s]*\)?=>)/.test(m[2])) continue; for (const w of m[2].match(/\brno\w+|\bRNO_\w+/g) || []) assert.ok(!theirs.has(w), `${m[1]} reads ${w}`); }
});

test('the page is lent everything it asks for, and only the page’s own presses are answered there', () => {
  const lent = page.slice(page.indexOf('LZ_API.renovation='), page.indexOf('VIEWS_EXT.wonder=')), asked = lazy.slice(lazy.indexOf('const { S, OBS'), lazy.indexOf('} = G;')).replace(/const \{/, '').split(',').map(x => x.split(':')[0].trim()).filter(Boolean);
  assert.ok(asked.length > 40); for (const k of asked) assert.ok(new RegExp(`[({,\\s]${k}[,:}]`).test(lent), k + ' is lent');
  for (const a of new Set([...lazy.matchAll(/data-act="(rno-\w+)"/g)].map(m => m[1]))) assert.ok(page.includes(`'${a}'`) || lazy.includes(`a==='${a}'`), a + ' does something');
});
