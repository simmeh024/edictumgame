// The daily desk, the presence streak and the quick first building, as the game's save hooks run them.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
function fn(name){
  const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);
  let i=source.indexOf('{',start),depth=0;
  for(;i<source.length;i++){if(source[i]==='{')depth++;else if(source[i]==='}'&&--depth===0)break;}
  return source.slice(start,i+1);
}
const NOW=new Date(2026,9,30,12,0,0).getTime(),DAY=864e5,BASE=10;
/* objects made inside the sandbox have its prototypes: compare what they hold */
const plain=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),eq=(a,b,m)=>assert.deepEqual(plain(a),plain(b),m);
function desk(over={}){
  const start=source.indexOf('const DD_GIFT='),end=source.indexOf('/* ── the desk on the edicts page ── */',start);
  assert.ok(start>0&&end>start);
  const ctx=vm.createContext({window:{},NORM_HOOKS:[],COMMIT_HOOKS:[],UNLOCK_SOURCES:[],NOTIF_SOURCES:[],MP_NET_MAX:120,FREQ_DEF:30,
    allNations:()=>[{me:true},{me:false}],cellOf:v=>Number.isInteger(v)?v:-1,asmState:()=>null,asmMemberAt:()=>true,pgAvailable:()=>false,
    cityList:n=>n.cities||[],landCredits:()=>0,landEarned:()=>BASE,earnedAt:()=>BASE,stockNow:n=>({...n.stock}),stockLimit:(n,r,v)=>Math.min(400,v),
    num0:v=>Number.isFinite(v)?v:0,roundStock:s=>({...s}),resName:r=>r,czHas:(o,k)=>Object.hasOwn(o,k),
    BUILDINGS:{farm:{n:'Farm Estates'},sawmill:{n:'Sawmill'},market:{n:'Market Hall'}},RES:['food','timber','iron','oil','goods'],UNLOCKS:{},
    weekStart:t=>{const d=new Date(t),w=(d.getUTCDay()+6)%7,s=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-w,8);return s>t?s-7*864e5:s;},...over});
  vm.runInContext(fn('hash')+'\n'+fn('rng')+'\n'+fn('tallyOf')+'\n'+source.slice(start,end)+
    '\nthis.T={ddRoll,ddRare,ddDay,ddFresh,ddxReady,ddDelta,ddQueueNote,ddWeekOf,ddLegAt,ddLegRoll,ddLegOn,DD_LEG,DD_TASKS,DD_RARE,STK_UNLOCKS,ddSwapPick,ddSwapOk,ddAmt,wkKey,wkOf,wkGoal,wkMax,WK_PER,WK_REG,DDJ,DD_EVER,ddNewRoll,earned:n=>landEarned(n),src:UNLOCK_SOURCES,notes:(n,t)=>NOTIF_SOURCES.flatMap(h=>h(n,t))};',ctx);
  return {...ctx.T,
    save(n,old,now=NOW){const out=[];for(const h of ctx.COMMIT_HOOKS){const m=h(n,old,now);if(m)out.push(...m);}return out;},
    reload(n){const d=JSON.parse(JSON.stringify(n)),o={...d};for(const k of ['dd','ddc','ddr','stk','ffb'])delete o[k];for(const h of ctx.NORM_HOOKS)h(o,d);return o;}};
}
const nation=over=>({name:'Deskland',seed:'s1',loc:5,freq:30,stock:{food:20,timber:20,oil:20,iron:20,goods:20},tly:{iss:5,claim:2},cities:[{id:'cap',c:5,b:[]}],...over});
const fixedDesk=(D,day)=>({d:D.ddDay(day||NOW),q:[['iss',2,'timber','iron'],['dm',1,'oil','goods'],['visit',1,'timber','goods']],c:[0,0,0],p:[0,0,0]});
const next=(n,f)=>{const old=structuredClone(n),m=structuredClone(n);f(m);return [m,old];};

test('three tasks a day, fixed by seed and date, each paying two different resources',()=>{
  const D=desk(),n=nation(),a=D.ddRoll(n,'2026-10-30');
  eq(a,D.ddRoll(n,'2026-10-30'));assert.equal(a.length,3);
  assert.equal(new Set(a.map(q=>q[0])).size,3);
  for(const [k,v,r1,r2] of a){assert.ok(D.DD_TASKS[k]);assert.ok(v>=1&&v<=5);assert.notEqual(r1,r2);}
  const days=new Set(Array.from({length:10},(x,i)=>JSON.stringify(D.ddRoll(n,'2026-11-'+String(i+1).padStart(2,'0')))));
  assert.ok(days.size>5,'the draw changes from day to day');
  for(let i=0;i<40;i++)assert.ok(!D.ddRoll(n,'2027-01-'+String(i%28+1).padStart(2,'0')).some(q=>q[0]==='vote'),'no Assembly task without an open vote');
});

test('an edict target never asks for more than the edict pace allows',()=>{
  const D=desk(),n=nation({freq:1440});
  for(let i=1;i<=28;i++){const q=D.ddRoll(n,'2026-02-'+String(i).padStart(2,'0')).find(q=>q[0]==='iss');if(q)assert.equal(q[1],1);}
});

test('tasks count from the tallies a save adds, and each pays once',()=>{
  const D=desk();let n=nation();n.dd=fixedDesk(D);n.stk={n:1,d:D.ddDay(NOW)}; // today's presence is already counted
  let [m,old]=next(n,x=>{x.tly.iss=6;});eq(D.save(m,old),[]);eq(m.dd.c,[1,0,0]);
  [m,old]=next(m,x=>{x.tly.iss=7;});const notes=D.save(m,old);
  assert.equal(notes.length,1);assert.match(notes[0],/Desk task done: Answer 2 edicts\. \+3 timber and \+5 iron/); // iron and goods pay 2 more (goods balance)
  assert.equal(m.stock.timber,23);assert.equal(m.stock.iron,25);eq(m.dd.p,[1,0,0]);
  [m,old]=next(m,x=>{x.tly.iss=9;});eq(D.save(m,old),[]);assert.equal(m.stock.timber,23,'a done task never pays again');
});

test('a visit marks itself once, and clearing all three pays one land credit',()=>{
  const D=desk();let n=nation();n.dd=fixedDesk(D);n.stk={n:1,d:D.ddDay(NOW)}; // today's presence is already counted
  let [m,old]=next(n,x=>{x._ddm='visit';x.tly.dm=1;x.tly.iss=7;});const notes=D.save(m,old);
  assert.equal(m._ddm,undefined);eq(m.dd.p,[1,1,1]);assert.equal(m.ddc,1);
  assert.match(notes.at(-1),/Today’s desk is clear: \+1 land credit/);assert.equal(D.earned(m),BASE+1);
  [m,old]=next(m,x=>{x._ddm='visit';x.tly.iss=12;});eq(D.save(m,old),[]);assert.equal(m.ddc,1);
  m=D.reload(m);assert.equal(m.ddc,1);assert.equal(m.dd.w,1);
});

test('in a nation’s first week a cleared desk pays two land credits, and after it one',()=>{
  const D=desk();let n=nation({founded:NOW-2*DAY});n.dd=fixedDesk(D);n.stk={n:1,d:D.ddDay(NOW)};
  let [m,old]=next(n,x=>{x._ddm='visit';x.tly.dm=1;x.tly.iss=7;});let notes=D.save(m,old);
  assert.equal(m.ddc,1);assert.equal(m.ddw,1);assert.match(notes.at(-1),/Today’s desk is clear: \+2 land credits in your first week/);
  assert.equal(D.earned(m),BASE+2);
  [m,old]=next(m,x=>{x.tly.iss=12;});eq(D.save(m,old),[]);assert.equal(D.earned(m),BASE+2,'paid once');
  m=D.reload(m);assert.equal(m.ddw,1);assert.equal(D.earned(m),BASE+2,'kept on reload');
  /* a week and a day after founding the desk pays its ordinary credit */
  const late=NOW+6*DAY;m.dd=fixedDesk(D,late);m.stk={n:2,d:D.ddDay(late)};
  [m,old]=next(m,x=>{x._ddm='visit';x.tly.dm=2;x.tly.iss=20;});notes=D.save(m,old,late);
  assert.equal(m.ddc,2);assert.equal(m.ddw,1);assert.match(notes.at(-1),/Today’s desk is clear: \+1 land credit to spend/);
  assert.equal(D.earned(m),BASE+3);
  for(const bad of [0,-1,1.5,9,'2'])assert.equal(D.reload({ddw:bad}).ddw,undefined,String(bad));
  assert.equal(D.reload({ddw:8}).ddw,8);
});

test('a new day draws new tasks and keeps the credits already earned',()=>{
  const D=desk();let n=nation({ddc:4});n.dd={...fixedDesk(D,NOW-DAY),p:[1,1,1],c:[2,1,1],w:1};
  const [m,old]=next(n,()=>{});D.save(m,old);
  assert.equal(m.dd.d,D.ddDay(NOW));eq(m.dd.c,[0,0,0]);assert.equal(m.dd.w,undefined);assert.equal(m.ddc,4);
});

test('two devices in different time zones share one desk: the day only moves on',()=>{
  /* a phone already in tomorrow (a time zone further east) clears the desk; a laptop still in today then saves */
  const D=desk();let n=nation();n.dd=fixedDesk(D,NOW+DAY);n.stk={n:1,d:D.ddDay(NOW+DAY)};
  let [m,old]=next(n,x=>{x._ddm='visit';x.tly.dm=1;x.tly.iss=7;});D.save(m,old,NOW+DAY);
  assert.equal(m.ddc,1);eq(m.dd.p,[1,1,1]);
  [m,old]=next(m,x=>{x._ddm='visit';x.tly.dm=2;x.tly.iss=9;});const notes=D.save(m,old,NOW);
  assert.equal(m.dd.d,D.ddDay(NOW+DAY),'the later day’s desk is kept');eq(m.dd.p,[1,1,1]);
  assert.equal(m.ddc,1,'and its land credit is not paid again: '+notes.join(' | '));
  assert.equal(m.stk.n,1,'nor does the earlier date count as another day of presence');
  /* the next desk comes once the laptop's date passes the desk's */
  [m,old]=next(m,x=>{x.tly.iss=10;});D.save(m,old,NOW+2*DAY);assert.equal(m.dd.d,D.ddDay(NOW+2*DAY));assert.equal(m.dd.w,undefined,'a fresh desk');assert.equal(m.ddc,1);
});

test('nothing counts against another nation or a record without tallies',()=>{
  const D=desk();let n=nation();n.dd=fixedDesk(D);
  let [m]=next(n,x=>{x.tly.iss=20;});D.save(m,{...structuredClone(n),name:'Otherland'});eq(m.dd.c,[0,0,0]);
  [m]=next(n,x=>{x.tly.iss=20;});D.save(m,null);eq(m.dd.c,[0,0,0]);assert.equal(m.stk,undefined);
});

test('presence counts once a day, pauses over a missed day, and unlocks three rewards',()=>{
  const D=desk();let n=nation();
  let [m,old]=next(n,x=>{x.tly.iss=6;});assert.ok(D.save(m,old).some(t=>/^Day 1 of your presence: the Enacted stamp in indigo ink/.test(t)));eq(m.stk,{n:1,d:D.ddDay(NOW)});
  [m,old]=next(m,x=>{x.tly.iss=7;});D.save(m,old);assert.equal(m.stk.n,1,'once a day');
  [m,old]=next(m,()=>{});D.save(m,old,NOW+DAY);assert.equal(m.stk.n,1,'opening the game alone does not count');
  [m,old]=next(m,x=>{x.tly.claim=3;});assert.ok(D.save(m,old,NOW+DAY).some(t=>/^Day 2 .*cartouche/.test(t)));
  [m,old]=next(m,x=>{x.tly.iss=8;});assert.ok(D.save(m,old,NOW+3*DAY).some(t=>/^Day 3 .*pennant/.test(t)));assert.equal(m.stk.n,3,'a missed day only paused it');
  eq([...D.src[0].earned(m)],[...D.STK_UNLOCKS]);
  [m,old]=next(m,x=>{x.tly.iss=9;});assert.ok(!D.save(m,old,NOW+4*DAY).some(t=>/presence/.test(t)));assert.equal(m.stk.n,4);
  assert.match(D.src[0].how('pn-pennant'),/3 different days/);
});

test('the quick first building brings its first cart once, if it still stands',()=>{
  const D=desk(),s=NOW-4*60000,d=NOW-60000;
  let n=nation({ffb:{k:'farm',c:'cap',s,d},cities:[{id:'cap',c:5,b:[{k:'farm',s,d}]}]});
  let [m,old]=next(n,()=>{});const notes=D.save(m,old);
  assert.equal(m.stock.food,32);assert.equal(m.ffb.p,1);assert.ok(notes.some(t=>/The Farm Estates are working: the first cart brings 12 food/.test(t)));
  [m,old]=next(m,()=>{});D.save(m,old);assert.equal(m.stock.food,32);
  n=nation({ffb:{k:'sawmill',c:'cap',s,d},cities:[{id:'cap',c:5,b:[]}]});[m,old]=next(n,()=>{});D.save(m,old);
  assert.equal(m.ffb.p,1);assert.equal(m.stock.timber,20,'a cancelled build brings nothing');
  n=nation({ffb:{k:'market',c:'cap',s:NOW,d:NOW+FFB()},cities:[{id:'cap',c:5,b:[{k:'market',s:NOW,d:NOW+FFB()}]}]});[m,old]=next(n,()=>{});D.save(m,old);
  assert.equal(m.ffb.p,undefined);assert.equal(m.stock.goods,20);
  function FFB(){return 3*60000;}
});

test('the browser tests can turn the desk off, leaving presence and the first building',()=>{
  const D=desk({window:{EDICTUM_NO_DESK:true}});let n=nation();
  const [m,old]=next(n,x=>{x.tly.iss=9;x.tly.dm=4;});const notes=D.save(m,old);
  eq(m.dd,undefined);assert.equal(m.stock.timber,20);assert.equal(m.stk.n,1);assert.ok(notes.every(t=>!/Desk task/.test(t)));
  // nor is a task new to the nation drawn or paid: drawn by the seed, it threw out a suite's counts (fx-e2e, 2026-11-23)
  eq(m.ddn,undefined);eq(m.ddnc,undefined);assert.ok(notes.every(t=>!/Something new/.test(t)));
});

test('saved records keep only well-formed desks, counts and builds',()=>{
  const D=desk(),ok=D.reload({dd:{d:'2026-10-30',q:[['iss',3,'oil','iron']],c:[2],p:[0]},ddc:3,stk:{n:2,d:'2026-10-29'},ffb:{k:'farm',c:'cap',s:1,d:2,p:1}});
  eq(ok.dd,{d:'2026-10-30',q:[['iss',3,'oil','iron']],c:[2],p:[0]});assert.equal(ok.ddc,3);eq(ok.stk,{n:2,d:'2026-10-29'});eq(ok.ffb,{k:'farm',c:'cap',s:1,d:2,p:1});
  for(const bad of [{dd:{d:'30/10/2026',q:[['iss',3,'oil','iron']]}},{dd:{d:'2026-10-30',q:[['nap',1,'oil','iron']]}},{dd:{d:'2026-10-30',q:[['iss',3,'oil','oil']]}},{dd:{d:'2026-10-30',q:[['iss',99,'oil','iron']]}},
    {ddc:-1},{ddc:1.5},{stk:{n:0,d:'2026-10-30'}},{stk:{n:2,d:'yesterday'}},{ffb:{k:'wonder',c:'cap',s:1,d:2}},{ffb:{k:'farm',c:'cap',s:5,d:2}}]){
    const o=D.reload(bad);for(const k of ['dd','ddc','stk','ffb'])assert.equal(o[k],undefined,JSON.stringify(bad));}
});

test('a rare task every day, harder than the three and not one of them where it can be, paying resources and 3 land credits',()=>{
  const D=desk(),n=nation();
  for(let i=1;i<=28;i++){const day='2026-11-'+String(i).padStart(2,'0'),q=D.ddRoll(n,day),r=D.ddRare(n,day,q);
    assert.ok(r&&D.DD_RARE[r.k],'there is always a rare task');eq(r,D.ddRare(n,day,q),'fixed by seed and date');
    assert.ok(!q.some(x=>x[0]===r.k),'not one of the three');assert.ok(r.g>=D.DD_RARE[r.k][0]&&r.g<=D.DD_RARE[r.k][1]);}
  let m=nation();m.dd={...fixedDesk(D),r:{k:'iss',g:3,c:0,p:0}};m.stk={n:1,d:D.ddDay(NOW)};
  let [a,old]=next(m,x=>{x.tly.iss=7;});D.save(a,old);assert.equal(a.dd.r.c,2);assert.equal(a.dd.r.p,0);
  [a,old]=next(a,x=>{x.tly.iss=8;});const notes=D.save(a,old);
  assert.ok(notes.some(s=>/Rare task done: Answer 3 edicts\. \+30 food, \+20 timber, \+5 iron, \+10 oil, \+15 goods and \+3 land credits/.test(s)),notes.join(' | '));
  assert.equal(a.dd.r.p,1);assert.equal(a.ddr,1);assert.equal(D.earned(a),BASE+3,'three land credits');
  assert.equal(a.stock.goods,35,'15 goods with the rare task');
  [a,old]=next(a,x=>{x.tly.iss=12;});D.save(a,old);assert.equal(a.ddr,1,'paid once');
  eq(D.reload(a).dd.r,{k:'iss',g:3,c:3,p:1,a:[30,20,5,10,15]},'with the reward it was drawn with');assert.equal(D.reload(a).ddr,1);
});
test('a desk drawn before the rare task existed gains one at its next save',()=>{
  const D=desk(),n=nation();n.dd=fixedDesk(D);n.stk={n:1,d:D.ddDay(NOW)};const [a,old]=next(n,()=>{});D.save(a,old);assert.ok(a.dd.r&&D.DD_RARE[a.dd.r.k]);
});

test('the weekly reset: a fresh desk on the same day pays another land credit, then waits seven days',()=>{
  const D=desk();let n=nation();n.dd=fixedDesk(D);n.dd.p=[1,1,1];n.dd.c=[2,1,1];n.dd.w=1;n.ddc=1;n.stk={n:1,d:D.ddDay(NOW)};
  assert.ok(D.ddxReady(n,NOW));
  const day=D.ddDay(NOW),f=D.ddFresh(n,day,':x'+NOW);assert.equal(f.d,day);eq(f.p,[0,0,0]);assert.ok(!f.w);
  n.dd={...fixedDesk(D),d:day};n.ddx=NOW;
  let [m,old]=next(n,x=>{x.tly.iss=7;x.tly.dm=1;});D.save(m,old);
  [m,old]=next(m,x=>{x._ddm='visit';});D.save(m,old);
  assert.equal(m.dd.w,1);assert.equal(m.ddc,2,'the reset desk earns its own credit');
  assert.ok(!D.ddxReady(m,NOW+6*864e5));assert.ok(D.ddxReady(m,NOW+7*864e5));
  assert.equal(D.reload(m).ddx,NOW,'the reset time survives a reload');
});

// ── the outfitters on the desk: an upgrade, a building that helps explorers, and (rare only) a lost place ──
const outfit=(ok=true)=>({xuDeskOk:()=>ok,xuNeeds:()=>ok?['outfit']:[],xuLostOk:()=>ok,xuByB:()=>({outfit:[],farm:[],warehouse:[]}),
  cxBldExtras:b=>({uu:b.uu}),whExtras:b=>({wu:b.wu}),SITES:[{c:1,k:'falls'},{c:2,k:'cove',lost:1}]});
const days=k=>Array.from({length:k},(x,i)=>new Date(2026,10,1+i).getFullYear()+'-'+String(new Date(2026,10,1+i).getMonth()+1).padStart(2,'0')+'-'+String(new Date(2026,10,1+i).getDate()).padStart(2,'0'));

test('the outfitters’ tasks join the draw when the nation can do them, and a lost place only as the rare task',()=>{
  const D=desk(outfit(true)),n=nation(),drawn=new Set(),rare=new Set();
  for(const day of days(90)){const q=D.ddRoll(n,day);for(const x of q)drawn.add(x[0]);const r=D.ddRare(n,day,q);if(r)rare.add(r.k);}
  assert.ok(drawn.has('xu')&&drawn.has('xpb'),'an upgrade and a building for explorers are among the three');
  assert.ok(!drawn.has('lost'),'a lost place is never one of the three');
  assert.ok(rare.has('lost')&&rare.has('xu')&&rare.has('xpb'),'all three can be the rare task');
  assert.equal(D.DD_TASKS.xu.t(1),'Start an upgrade at the outfitters');assert.equal(D.DD_TASKS.xu.t(2),'Start 2 upgrades at the outfitters');
  assert.equal(D.DD_TASKS.xpb.t(1),'Start a building or upgrade that helps your explorers');
  assert.equal(D.DD_TASKS.lost.t(1),'Send an expedition to a lost place');
});

test('nobody is asked for what they cannot do: no upgrade open, nothing to build, no lost place in reach',()=>{
  const D=desk(outfit(false)),n=nation();
  for(const day of days(60)){const q=D.ddRoll(n,day),r=D.ddRare(n,day,q);
    assert.ok(!q.some(x=>['xu','xpb','lost'].includes(x[0])),day);assert.ok(!r||!['xu','xpb','lost'].includes(r.k),day);}
});

test('an upgrade counts when one goes into the workshop',()=>{
  const D=desk(outfit()),old=nation(),n=structuredClone(old);
  assert.equal(D.ddDelta(n,old,'xu'),0);
  n.xuw={k:'gear',u:1,s:NOW,d:NOW+3600e3};assert.equal(D.ddDelta(n,old,'xu'),1);
  assert.equal(D.ddDelta(structuredClone(n),n,'xu'),0,'the same one does not count twice');
});

test('a building that helps explorers counts when it is started, or upgraded, or a Warehouse raised a level',()=>{
  const D=desk(outfit()),old=nation({cities:[{id:'cap',c:5,b:[{k:'farm',d:NOW-1},{k:'warehouse',d:NOW-1}]}]});
  let n=structuredClone(old);n.cities[0].b.push({k:'outfit',s:NOW,d:NOW+3600e3});assert.equal(D.ddDelta(n,old,'xpb'),1,'an Outfitters’ Guild');
  n=structuredClone(old);n.cities[0].b.push({k:'theatre',s:NOW,d:NOW+3600e3});assert.equal(D.ddDelta(n,old,'xpb'),0,'a theatre opens nothing');
  n=structuredClone(old);n.cities[0].b[0].uu={u:2,s:NOW,d:NOW+3600e3};assert.equal(D.ddDelta(n,old,'xpb'),1,'Farm Estates upgraded');
  n=structuredClone(old);n.cities[0].b[1].wu={l:1,s:NOW,d:NOW+3600e3};assert.equal(D.ddDelta(n,old,'xpb'),1,'a Warehouse raised a level');
  assert.equal(D.ddDelta(structuredClone(n),n,'xpb'),0,'and only once');
});

test('a lost place counts when an expedition, either team, sets out for one',()=>{
  const D=desk(outfit()),old=nation();
  let n=structuredClone(old);n.exp={s:0,t0:NOW,t1:NOW+1};assert.equal(D.ddDelta(n,old,'lost'),0,'an ordinary site');
  n=structuredClone(old);n.exp2={s:1,t0:NOW,t1:NOW+1};assert.equal(D.ddDelta(n,old,'lost'),1,'a pirate cove, by the second team');
  assert.equal(D.ddDelta(n,old,'exp'),1,'and it is an expedition too');
});

test('a desk of outfitters’ tasks is cleared by them, and reloads',()=>{
  const D=desk(outfit());let n=nation();n.stk={n:1,d:D.ddDay(NOW)};
  n.dd={d:D.ddDay(NOW),q:[['xu',1,'timber','iron'],['xpb',1,'oil','goods'],['visit',1,'timber','goods']],c:[0,0,0],p:[0,0,0],r:{k:'lost',g:1,c:0,p:0}};
  let [m,old]=next(n,x=>{x.xuw={k:'gear',u:1,s:NOW,d:NOW+3600e3};x.cities[0].b.push({k:'outfit',s:NOW,d:NOW+3600e3});x.exp={s:1,t0:NOW,t1:NOW+1};});
  const notes=D.save(m,old);
  eq(m.dd.p,[1,1,0]);assert.equal(m.dd.r.p,1,'the rare task, a lost place');
  assert.ok(notes.some(t=>/Desk task done: Start an upgrade at the outfitters/.test(t)));assert.ok(notes.some(t=>/Rare task done: Send an expedition to a lost place/.test(t)));
  const back=D.reload(m);eq(back.dd.q.map(q=>q[0]),['xu','xpb','visit']);assert.equal(back.dd.r.k,'lost');
});

// ── more tasks: fleeting parties, building upgrades, survey caches, field digs and (rare only) a new city ──
const more=(ok=true)=>({...outfit(ok),ddFleetOk:()=>ok,ddUpOk:()=>ok,ddSvcLeft:()=>ok?2:0,ddDigOk:()=>ok,ddCityOk:()=>ok,ddRumourOk:()=>ok,svcOpen:()=>ok?[[1],[2]]:[],
  RES:['food','timber','iron','oil','goods'],fmtWait:ms=>Math.round(ms/36e5)+' h',stockCap:()=>400});

test('the new everyday tasks are drawn among the three; a new city only as the rare task, and the legend-only ones never',()=>{
  const D=desk(more(true)),n=nation(),drawn=new Set(),rare=new Set();
  for(const day of days(120)){const q=D.ddRoll(n,day);for(const x of q)drawn.add(x[0]);const r=D.ddRare(n,day,q);if(r)rare.add(r.k);}
  for(const k of ['fleet','ugb','svc','dig'])assert.ok(drawn.has(k),k+' is among the three');
  for(const k of ['city','lost','desk','first'])assert.ok(!drawn.has(k),k+' is never among the three');
  for(const k of ['city','fleet','ugb','svc'])assert.ok(rare.has(k),k+' can be the rare task');
  assert.ok(!rare.has('desk')&&!rare.has('first'),'the legend-only tasks are never the rare one');
});

test('the new tasks count what a save adds',()=>{
  const D=desk(more()),old=nation({fl:[{k:'a',s:1}],dig:[{s:0,t0:1}],svc:{d:5,c:[[1,'food',3,1],[2,'iron',2,0]]},cities:[{id:'cap',c:5,b:[{k:'farm',d:NOW-1}]}],tly:{iss:5,claim:2,cities:1,first:0}});
  let n=structuredClone(old);n.fl.push({k:'b',s:2});assert.equal(D.ddDelta(n,old,'fleet'),1,'a party');
  n=structuredClone(old);n.cities[0].b[0].uu={u:1,s:NOW,d:NOW+1};assert.equal(D.ddDelta(n,old,'ugb'),1,'an upgrade');
  n=structuredClone(old);n.cities[0].b.push({k:'theatre',s:NOW,d:NOW+1});assert.equal(D.ddDelta(n,old,'ugb'),0,'a new building is not an upgrade');
  n=structuredClone(old);n.svc.c[1][3]=1;assert.equal(D.ddDelta(n,old,'svc'),1,'a cache dug today');
  n=structuredClone(old);n.svc={d:6,c:[[3,'food',3,0],[4,'oil',2,0]]};assert.equal(D.ddDelta(n,old,'svc'),0,'a new day’s caches, not yet dug');
  n=structuredClone(old);n.dig.push({s:1,t0:2});assert.equal(D.ddDelta(n,old,'dig'),1,'a field dig');
  n=structuredClone(old);n.tly.cities=2;assert.equal(D.ddDelta(n,old,'city'),1,'a new city');
  n=structuredClone(old);n.ddc=3;assert.equal(D.ddDelta(n,{...old,ddc:2},'desk'),1,'a desk cleared');
  n=structuredClone(old);n.tly.first=2;assert.equal(D.ddDelta(n,old,'first'),2,'two first discoveries');
});

test('the expedition task counts parties sent to fleeting finds as well',()=>{
  const D=desk(more()),old=nation({fl:[{k:'a',s:1}]});
  assert.equal(D.DD_TASKS.exp.t(2),'Send 2 expeditions or fleeting finds');assert.equal(D.DD_TASKS.exp.t(1),'Send an expedition or a fleeting find');
  let n=structuredClone(old);n.fl.push({k:'b',s:2});assert.equal(D.ddDelta(n,old,'exp'),1,'a fleeting find');
  n=structuredClone(old);n.exp={s:1,t0:NOW,t1:NOW+1};assert.equal(D.ddDelta(n,old,'exp'),1,'an expedition');
  n=structuredClone(old);n.exp={s:1,t0:NOW,t1:NOW+1};n.fl.push({k:'b',s:2});assert.equal(D.ddDelta(n,old,'exp'),2,'one of each');
  assert.equal(D.ddDelta(n,old,'fleet'),1,'the fleeting-find task still counts only the parties');
  let m=nation({fl:[]});m.dd={...fixedDesk(D),r:{k:'exp',g:2,c:0,p:0}};m.stk={n:1,d:D.ddDay(NOW)};
  let [a,o]=next(m,x=>{x.exp={s:1,t0:NOW,t1:NOW+1};});D.save(a,o);assert.equal(a.dd.r.c,1);
  [a,o]=next(a,x=>{x.fl.push({k:'c',s:3});});const notes=D.save(a,o);assert.equal(a.dd.r.p,1,'the rare task is done');
  assert.ok(notes.some(t=>/^Rare task done: Send 2 expeditions or fleeting finds\. .*\+15 goods and \+3 land credits/.test(t)),notes.join(' | '));
});

test('on the desks of 23 and 24 Nov 2026 the expedition task catches up with the fleeting-finds task',()=>{
  const D=desk(more()),T23=new Date(2026,10,23,12).getTime(),T25=new Date(2026,10,25,12).getTime();
  const deskOf=(t,q0,c0,p0,r)=>({d:D.ddDay(t),q:[q0,['dm',1,'oil','goods'],['visit',1,'timber','goods']],c:[c0,0,0],p:[p0,0,0],r});
  /* the reported desk: a party sent before the switch moved the rare task on, not the expedition task */
  let n=nation({fl:[{k:'a',s:1}]});n.dd=deskOf(T23,['exp',2,'goods','oil'],0,0,{k:'fleet',g:3,c:1,p:0});
  let [a,o]=next(n,x=>{x.fl.push({k:'b',s:2});});let notes=D.save(a,o,T23);
  assert.equal(a.dd.r.c,2,'the rare task counts the new party');assert.equal(a.dd.c[0],2,'the expedition task counts it and catches up');
  assert.equal(a.dd.p[0],1,'and is done');assert.ok(notes.some(t=>/^Desk task done: Send 2 expeditions or fleeting finds\./.test(t)),notes.join(' | '));
  /* a save with nothing new is enough */
  n=nation({fl:[{k:'a',s:1}]});n.dd=deskOf(T23,['exp',2,'goods','oil'],1,0,{k:'fleet',g:3,c:2,p:0});
  [a,o]=next(n,x=>{});D.save(a,o,T23);assert.equal(a.dd.c[0],2);assert.equal(a.dd.p[0],1);assert.equal(a.dd.r.c,2,'the rare task stays where it was');
  /* a rare expedition task catches up with a fleeting-finds task among the three, done or not */
  n=nation({fl:[{k:'a',s:1}]});n.dd=deskOf(T23,['fleet',1,'goods','oil'],1,1,{k:'exp',g:3,c:0,p:0});
  [a,o]=next(n,x=>{});D.save(a,o,T23);assert.equal(a.dd.r.c,1);assert.equal(a.dd.r.p,0);
  [a,o]=next(a,x=>{x.fl.push({k:'b',s:2});});D.save(a,o,T23);assert.equal(a.dd.r.c,2,'then counts on from there, not twice');
  /* never past what the fleeting-finds task counted, and never down */
  n=nation({fl:[]});n.dd=deskOf(T23,['exp',3,'goods','oil'],2,0,{k:'fleet',g:3,c:1,p:0});
  [a,o]=next(n,x=>{});D.save(a,o,T23);assert.equal(a.dd.c[0],2);assert.equal(a.dd.r.c,1);
  /* later desks count as they always do */
  n=nation({fl:[{k:'a',s:1}]});n.dd=deskOf(T25,['exp',2,'goods','oil'],1,0,{k:'fleet',g:3,c:2,p:0});
  [a,o]=next(n,x=>{});D.save(a,o,T25);assert.equal(a.dd.c[0],1,'a desk of 25 Nov is left alone');
  [a,o]=next(a,x=>{x.fl.push({k:'b',s:2});});D.save(a,o,T25);assert.equal(a.dd.c[0],2);assert.equal(a.dd.r.c,3);
});

test('a task with two survey caches never asks for more caches than the day has',()=>{
  const D=desk({...more(true),ddSvcLeft:()=>1,svcOpen:()=>[[1]]}),n=nation();
  for(const day of days(120)){const q=D.ddRoll(n,day).find(x=>x[0]==='svc');if(q)assert.equal(q[1],1,day);}
});

// ── the legendary task ──
const veteran=over=>nation({founded:NOW-30*DAY,...over});
const DDAY=(D,t)=>D.ddDay(t);

test('the week’s legendary task: one moment a week, fixed by the seed, hidden until then',()=>{
  const D=desk(more()),n=veteran(),W=D.ddWeekOf(NOW);
  assert.equal(W.k,'2026-10-26','the week starts on its Monday');
  const a=D.ddLegAt(n,W);assert.ok(a>=W.t&&a<W.t+7*DAY,'inside the week');assert.equal(a,D.ddLegAt(n,W),'fixed');
  const others=new Set(['s2','s3','s4','s5','s6'].map(seed=>D.ddLegAt(veteran({seed}),W)));assert.ok(others.size>=4,'a moment of its own for each nation');
  const L=D.ddLegRoll(n,W,a);assert.ok(L&&D.DD_LEG[L.k]);assert.equal(L.e,a+7*DAY,'seven days');
  assert.ok(L.g>=D.DD_LEG[L.k][0]&&L.g<=D.DD_LEG[L.k][1]||L.k==='iss');
  const m={...n,ddl:L};assert.equal(D.ddLegOn(m,a-1),null,'not before it appears');assert.ok(D.ddLegOn(m,a+1));assert.equal(D.ddLegOn(m,a+7*DAY+1),null,'and gone after seven days');
});

test('it appears at the first save after its moment, with a note and a bell, and only once that week',()=>{
  const D=desk(more()),n=veteran(),W=D.ddWeekOf(NOW),a=D.ddLegAt(n,W);
  let [m,old]=next(n,()=>{});const t0=W.t+1;if(t0<a){D.save(m,old,t0);assert.equal(m.ddl,undefined,'nothing to see before its moment');}
  [m,old]=next(m,()=>{});const notes=D.save(m,old,a+1000);
  assert.ok(m.ddl&&m.ddl.w===W.k&&m.ddl.a===a,'it is on the desk');assert.ok(notes.some(t=>/^A legendary task is on your desk: /.test(t)&&/\+15 land credits and 300 of every resource/.test(t)));
  assert.equal(D.notes(m,a+2000).filter(x=>/legendary/.test(x.txt)).length,1,'and in the bell');
  const k=m.ddl.k;[m,old]=next(m,()=>{});assert.ok(!D.save(m,old,a+3000).some(t=>/legendary task is on/.test(t)),'only once');assert.equal(m.ddl.k,k);
});

test('done in time it pays 15 land credits and 300 of every resource, even above the storage limit',()=>{
  const D=desk(more()),W=D.ddWeekOf(NOW),n=veteran({stock:{food:390,timber:20,oil:20,iron:20,goods:20}}),a=D.ddLegAt(n,W);
  n.ddl={w:W.k,k:'iss',g:3,c:0,p:0,a,e:a+7*DAY};
  let [m,old]=next(n,x=>{x.tly.iss+=2;});D.save(m,old,a+1000);assert.equal(m.ddl.c,2);assert.equal(m.ddl.p,0);
  const before=D.earned(m);
  [m,old]=next(m,x=>{x.tly.iss+=1;});const notes=D.save(m,old,a+2000);
  assert.equal(m.ddl.p,1);assert.equal(m.ddlc,1);assert.ok(notes.some(t=>/^Legendary task done: /.test(t)));
  assert.equal(m.stock.food,690,'300 more food, above a limit of 400');assert.equal(m.stock.goods,320);
  assert.equal(D.earned(m)-before,15,'15 land credits');
  assert.ok((m.ddk||[]).includes('iss'),'the kind of task is on record');
  [m,old]=next(m,x=>{x.tly.iss+=5;});D.save(m,old,a+3000);assert.equal(m.ddlc,1,'it pays once');
  assert.equal(D.notes(m,a+4000).filter(x=>/legendary/.test(x.txt)).length,0,'no bell once it is done');
  const back=D.reload(m);assert.equal(back.ddl.p,1);assert.equal(back.ddlc,1);
});

test('too late it pays nothing, and the task is gone',()=>{
  const D=desk(more()),W=D.ddWeekOf(NOW),n=veteran(),a=D.ddLegAt(n,W);n.ddl={w:W.k,k:'iss',g:3,c:2,p:0,a,e:a+7*DAY};
  const [m,old]=next(n,x=>{x.tly.iss+=5;});D.save(m,old,a+7*DAY+1000);
  assert.ok(!m.ddlc,'no credit after the seven days');assert.equal(D.ddLegOn(m,a+7*DAY+1000),null);
});

test('one at a time: a week whose moment falls while the last one is open waits for it',()=>{
  const D=desk(more()),W=D.ddWeekOf(NOW),W2=D.ddWeekOf(W.t+7*DAY+3600e3),n=veteran(),a1=W.t+6*DAY;n.ddl={w:W.k,k:'iss',g:30,c:0,p:0,a:a1,e:a1+7*DAY};
  const a2=D.ddLegAt(n,W2);
  if(a2<a1+7*DAY){let [m,old]=next(n,()=>{});D.save(m,old,Math.max(a2,W2.t)+1000);assert.equal(m.ddl.w,W.k,'the open one stays');
    [m,old]=next(m,()=>{});D.save(m,old,a1+7*DAY+1000);assert.equal(m.ddl.w,W2.k,'the next one comes when it ends');assert.ok(m.ddl.a>=a1+7*DAY-1,'with its seven days in full');}
  else{const [m,old]=next(n,()=>{});D.save(m,old,a2+1000);assert.equal(m.ddl.w,W2.k);}
});

test('none in a nation’s first week',()=>{
  const D=desk(more()),W=D.ddWeekOf(NOW),n=nation({founded:NOW-2*DAY});
  const [m,old]=next(n,()=>{});D.save(m,old,W.t+7*DAY-1);assert.equal(m.ddl,undefined);
});

test('the desk’s new achievements, with one obsidian',()=>{
  const A=[...source.matchAll(/achDef\('found','((?:desk|obs-desk)[a-z0-9-]*)','([bsgpxo])'/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(A,[['desk-compass','b'],['desk-kinds12','s'],['desk-rare10','s'],['desk-rare50','g'],['desk-leg1','g'],['desk-leg5','p'],['desk-leg25','o'],
    ['desk-swap1','b'],['desk-swap25','s'],['desk-ally1','s'],['desk-ally10','g'],['desk-region1','s'],['desk-region10','g'],['desk-kinds20','g'],['desk-new1','b'],['desk-new10','s'],   // desk round two, 23 November 2026
    ['desk-rare200','p']]);   // the last with the high tiers of 12 November 2026
  /* its own id: 'obs-desk' is Two Years at the Desk, and a shared id marked both as earned */
  assert.match(source,/achDef\('found','desk-leg25','o','Myth and Minutes','Finish 25 legendary desk tasks\.',25,x=>ddlcOf\(x\.n\),\{sec:OBS_HINT\}\);/);
  assert.equal(source.split("achDef('odd','obs-desk','o','Two Years at the Desk'").length,2);
});

// ── over the storage limit: a reward may overflow it; income adds nothing more until there is room ──
test('the legendary reward overflows the storage limit, and the overflow is on record, shrinking as it is used',()=>{
  const D=desk({...more(),stockCap:()=>400}),W=D.ddWeekOf(NOW),n=veteran({stock:{food:390,timber:20,oil:20,iron:20,goods:20}}),a=D.ddLegAt(n,W);
  n.ddl={w:W.k,k:'iss',g:1,c:0,p:0,a,e:a+7*DAY};
  let [m,old]=next(n,x=>{x.tly.iss+=1;});const notes=D.save(m,old,a+1000);
  assert.equal(m.stock.food,690);assert.equal(m.xs,290,'290 over a limit of 400');
  assert.ok(notes.some(t=>/over your storage: those resources earn nothing more until you use some, or a Warehouse makes room/.test(t)));
  [m,old]=next(m,x=>{x.stock.food=500;});D.save(m,old,a+2000);assert.equal(m.xs,100,'it follows the stock down');
  [m,old]=next(m,x=>{x.stock.food=380;});D.save(m,old,a+3000);assert.equal(m.xs,undefined,'and goes when nothing is over');
});

test('a reward that stays under the limit leaves no overflow on record',()=>{
  const D=desk({...more(),stockCap:()=>4000}),W=D.ddWeekOf(NOW),n=veteran(),a=D.ddLegAt(n,W);n.ddl={w:W.k,k:'iss',g:1,c:0,p:0,a,e:a+7*DAY};
  const [m,old]=next(n,x=>{x.tly.iss+=1;});D.save(m,old,a+1000);assert.equal(m.stock.food,320);assert.equal(m.xs,undefined);
});

test('the overflow on record is never more than the rewards could have given',()=>{
  const D=desk({...more(),stockCap:()=>400}),n=veteran({ddlc:1,xs:9999,stock:{food:5000,timber:20,oil:20,iron:20,goods:20}});
  assert.equal(D.reload(n).xs,300,'one legendary task: 300 at most');
  assert.equal(D.reload({...n,ddlc:2}).xs,600);
  assert.equal(D.reload({...n,ddlc:0}).xs,undefined,'none without one');
});

test('the load check allows stock above the limit by the overflow on record',()=>{
  const body=fn('auditNation');
  assert.match(body,/const lim=whLoadCap\(n\)\+xsOf\(n\)/);
  assert.match(body,/if\(num0\(n\.stock\[r\]\)>lim\)\{n\.stock\[r\]=lim;over=true;\}/);
  assert.match(source,/m\.m50=1;xsMark\(m,st,now\);/,'the fiftieth player’s gift is counted too');
});

test('income adds nothing to a resource over the limit, and fills the others up to it',()=>{
  const ctx=vm.createContext({RES:['food','timber','iron','oil','goods'],num0:v=>Number.isFinite(v)?v:0,DAY,whEntries:()=>[],whExtras:()=>({}),whCapFrom:()=>400});
  vm.runInContext(fn('whAccrue')+'\nthis.f=whAccrue;',ctx);
  const out=ctx.f({},{food:700,timber:100,iron:390,oil:0,goods:0},0,DAY,{food:50,timber:50,iron:50,oil:0,goods:0});
  assert.equal(out.food,700,'over the limit: no income, and nothing taken away');
  assert.equal(out.timber,150);assert.equal(out.iron,400,'up to the limit and no further');
});

// ── desk round two: one swap a day, rewards that grow with the nation, the weekly goals ──
test('one swap a day: a task not on the desk, drawn from the seed and the day, keeping the row’s resources',()=>{
  const D=desk(more(true)),n=nation();n.dd=fixedDesk(D);n.dd.r={k:'claim',g:3,c:0,p:0};
  const a=D.ddSwapPick(n,n.dd);assert.ok(a&&D.DD_TASKS[a[0]],'a task');eq(a,D.ddSwapPick(n,n.dd),'fixed by seed and day');
  assert.ok(!['iss','dm','visit','claim'].includes(a[0]),'none of the desk’s own');const T=D.DD_TASKS[a[0]];assert.ok(!T.rare&&!T.legend);
  assert.ok(a[1]>=T.r[0]&&a[1]<=T.r[1]);
  assert.ok(D.ddSwapOk(n.dd,0));n.dd.s=1;assert.ok(!D.ddSwapOk(n.dd,0),'once a day');
  const back=D.reload({...n,dd:{...n.dd,s:1}});assert.equal(back.dd.s,1,'the swap is kept');
  assert.equal(D.reload({...n,dd:{...n.dd,s:7}}).dd.s,undefined,'a row that is not there is dropped');
  const m=nation();m.dd=fixedDesk(D);m.dd.p=[1,0,0];assert.ok(!D.ddSwapOk(m.dd,0),'not a task already done');
  m.dd.p=[1,1,1];m.dd.w=1;assert.ok(!D.ddSwapOk(m.dd,1),'not on a cleared desk');
});

test('rewards grow with the nation: a quarter of a day’s income for a task, never less than before',()=>{
  const rates={timber:400,iron:100,oil:0,food:8,goods:30};
  const D=desk({S:{nation:{name:'Deskland'}},stockRates:()=>rates});
  assert.equal(D.ddAmt({name:'Deskland'},'timber',3,.25),100);assert.equal(D.ddAmt({name:'Deskland'},'oil',3,.25),3,'never less than the old amount');
  assert.equal(D.ddAmt({name:'Deskland'},'food',3,.25),3);
  let [a,old]=next(nation({dd:fixedDesk(D)}),x=>{x.tly.iss=7;});a.stk={n:1,d:D.ddDay(NOW)};const notes=D.save(a,old);
  assert.equal(a.dd.p[0],1);assert.ok(notes.some(t=>/Desk task done: Answer 2 edicts\. \+100 timber and \+25 iron\./.test(t)),notes.join(' | '));
  assert.equal(a.stock.timber,120);assert.equal(a.stock.iron,45);
  assert.ok(D.DDJ.a&&D.DDJ.a.k.includes('q0'),'the desk remembers what it just paid');assert.equal(D.DDJ.a.from.timber,20);assert.equal(D.DDJ.a.to.timber,120);
  const small=desk();[a,old]=next(nation({dd:fixedDesk(small)}),x=>{x.tly.iss=7;});const n2=small.save(a,old);
  assert.ok(n2.some(t=>/\+3 timber and \+5 iron/.test(t)),'with no income known, the old amounts');
});

test('a reward is fixed when the task goes on the desk: what the card shows is what the save pays, in the game’s order of resources',()=>{
  /* the owner, 26 Nov 2026: a rare task showed +481 iron and the store took +495 (income had moved between the two) */
  const S={nation:{name:'Deskland'}};let rates={food:400,timber:400,iron:100,oil:40,goods:60};
  const D=desk({S,stockRates:()=>rates});
  const m=nation({dd:{...fixedDesk(D),q:[['iss',2,'iron','timber'],['dm',1,'oil','goods'],['visit',1,'timber','goods']],r:{k:'iss',g:3,c:0,p:0}}});m.stk={n:1,d:D.ddDay(NOW)};
  let [a,old]=next(m,x=>{x.tly.iss=6;});D.save(a,old);
  eq(a.dd.q[0],['iss',2,'iron','timber',25,100],'a row keeps its two amounts after its resources');eq(a.dd.q[1].slice(4),[10,15]);
  eq(a.dd.r.a,[200,200,50,20,30],'the rare task’s, in DD_RARE_GIFT’s order');
  eq(D.reload(a).dd.q[0],['iss',2,'iron','timber',25,100],'kept on reload');eq(D.reload(a).dd.r.a,[200,200,50,20,30]);
  rates={food:4000,timber:40,iron:1000,oil:400,goods:600};
  [a,old]=next(a,x=>{x.tly.iss=8;});const notes=D.save(a,old);
  assert.ok(notes.some(t=>/^Desk task done: Answer 2 edicts\. \+100 timber and \+25 iron\.$/.test(t)),'pays what it was drawn with, timber before iron: '+notes.join(' | '));
  assert.ok(notes.some(t=>/^Rare task done: Answer 3 edicts\. \+200 food, \+200 timber, \+50 iron, \+20 oil, \+30 goods and \+3 land credits\.$/.test(t)),notes.join(' | '));
  eq(a.dd.q[0].slice(4),[25,100],'and keeps showing it once done');
  const back=D.reload({...a,dd:{...a.dd,q:[['iss',2,'iron','timber',-1,5],['dm',1,'oil','goods',2.5,1],['visit',1,'timber','goods',3]],r:{...a.dd.r,a:[1,2,3]}}});
  eq(back.dd.q.map(q=>q.length),[4,4,4],'amounts that cannot be are dropped');assert.equal(back.dd.r.a,undefined);
  /* a desk from before: its open rows are fixed at the next save, at that moment's income */
  const legacy=nation({dd:{...fixedDesk(D),r:{k:'claim',g:3,c:0,p:0}}});legacy.dd.p=[1,0,0];
  [a,old]=next(legacy,()=>{});D.save(a,old);
  assert.equal(a.dd.q[0].length,4,'a row already paid is not given a figure it was not paid');eq(a.dd.q[1].slice(4),[100,150]);eq(a.dd.r.a,[2000,20,500,200,300]);
});

test('the week’s count: what each save adds, kept in the record and held to what a week can hold',()=>{
  const D=desk(more()),W=D.wkKey(NOW);assert.match(W,/^\d{4}-\d{2}-\d{2}$/);
  let [a,old]=next(nation(),x=>{x.tly.iss+=3;x.fl=[{k:'b',s:2}];});D.save(a,old);
  eq(a.wkc,{w:W,iss:3,exp:1});
  [a,old]=next(a,x=>{x.tly.iss+=2;});D.save(a,old);assert.equal(a.wkc.iss,5);
  assert.equal(D.wkOf(a,'iss',W),5);assert.equal(D.wkOf(a,'iss','2026-01-05'),0,'another week counts nothing');
  assert.equal(D.wkOf({freq:30,wkc:{w:W,iss:99999}},'iss',W),D.wkMax({freq:30},'iss'),'held to what a week can hold');
  eq(D.reload({wkc:{w:W,iss:4,exp:-2,nap:3}}).wkc,{w:W,iss:4});assert.equal(D.reload({wkc:{w:'soon',iss:4}}).wkc,undefined);
});

test('an alliance’s goal: summed over its members, paid once to each member that added to it',()=>{
  const W0=new Date(2026,9,30,12).getTime(),me=nation(),other={name:'Otherland',freq:30},third={name:'Thirdland',freq:30};
  const world={o:other,t:third};
  const D=desk({...more(),myId:()=>'me',S:{world},NPC_SET:new Set(),alMineAll:()=>[{id:'al1',name:'The Pact',members:['me','o','t']}],allNations:()=>[]});
  const W=D.wkKey(W0),G={id:'al1',recs:[me,other,third]},g=D.wkGoal('al',G,W,me);
  assert.ok(D.WK_PER[g.k]);assert.equal(g.g,D.WK_PER[g.k]*3,'the target grows with the members');eq(D.wkGoal('al',G,W,me),g,'fixed for the week');
  const kind=g.k;
  other.wkc={w:W,[kind]:g.g-1};
  const act=x=>{if(kind==='iss'||kind==='claim')x.tly[kind]=(x.tly[kind]||0)+1;else if(kind==='exp')x.fl=[{k:'z',s:9}];else if(kind==='build')x.cities[0].b.push({k:'farm',s:1,d:2});else x.tly.deal=(x.tly.deal||0)+1;};
  let [a,old]=next(me,act);
  const notes=D.save(a,old,W0);
  assert.ok(notes.some(t=>/^The Pact reached its goal for the week: \+20 of every resource and \+2 land credits\./.test(t)),notes.join(' | '));
  assert.equal(a.wga,1);eq(a.wgd,{w:W,a:['al1'],r:0});assert.equal(D.earned(a)-D.earned(me),2,'two land credits');
  [a,old]=next(a,x=>{});D.save(a,old,W0+1000);assert.equal(a.wga,1,'paid once a week');
  const lazy=nation({name:'Lazyland'});[a,old]=next(lazy,x=>{});const n2=D.save(a,old,W0);assert.ok(!n2.some(t=>/reached its goal/.test(t)),'nothing for a member that added nothing');
});

test('presence milestones: land credits that double at 7, 14, 30, 60 and 100 days, each with a design of its own',()=>{
  const D=desk(),at=k=>nation({stk:{n:k,d:'2026-10-29'}});
  const cr=k=>D.earned(at(k))-BASE;
  eq([1,6,7,13,14,29,30,59,60,99,100,400].map(cr),[0,0,1,1,3,3,7,7,15,15,31,31]);
  const src=D.src[1];eq(src.earned(at(30)),['ls-vigil','m-fortnight','s-present']);eq(src.earned(at(6)),[]);
  assert.match(src.how('pn-beacon'),/^Day 100 of presence: .*100 different days\. It brings \+16 land credits too\.$/);assert.equal(src.how('s-indigo'),null);
  let [a,old]=next(at(6),x=>{x.tly.iss+=1;});const notes=D.save(a,old);assert.equal(a.stk.n,7);
  assert.ok(notes.some(t=>/^Day 7 of your presence: \+1 land credit and the Vigil wax seal/.test(t)),notes.join(' | '));
});

test('a new desk is in the bell once, at the moment it was drawn',()=>{
  const D=desk();let [a,old]=next(nation(),x=>{});D.save(a,old);
  assert.equal(a.dd.t,NOW,'the draw time is kept');eq(D.reload(a).dd.t,NOW);
  const b=D.notes(a,NOW+1000).filter(x=>/^A new desk: /.test(x.txt));assert.equal(b.length,1);assert.equal(b[0].t,NOW);assert.equal(b[0].go,'issues');
  a.dd.w=1;assert.equal(D.notes(a,NOW+2000).filter(x=>/^A new desk/.test(x.txt)).length,0,'not once the desk is clear');
});

test('the newer parts of the game on the desk: what each save adds is counted',()=>{
  const D=desk(more()),old=nation({tly:{iss:5,claim:2,cbof:1,'asm:mk':0,alch:2,ldoff:0}});
  let n=structuredClone(old);n.tly.cbof=2;assert.equal(D.ddDelta(n,old,'tb'),1,'a trade offer on the Board');
  n=structuredClone(old);n.tly['asm:mk']=1;assert.equal(D.ddDelta(n,old,'mk'),1,'a motion to commend or condemn');
  n=structuredClone(old);n.tly.alch=4;assert.equal(D.ddDelta(n,old,'alc'),2,'two lines in the alliance’s chat');
  n=structuredClone(old);n.tly.ldoff=1;assert.equal(D.ddDelta(n,old,'ld'),1,'a land deal proposed');
  for(const k of ['rs','gtr','ld','tb','mk','alc','mcl','std'])assert.ok(D.DD_TASKS[k]&&D.DD_TASKS[k].go&&D.DD_TASKS[k].t(1),k);
});

// ── "Save a design in one of the Studios" (VIT-9N5OM): the count had a list of its own, of four Studios, so the Airline Studio
// and the Anthem Studio never moved it. It now asks every Studio in the game's one list (STU_ALL), and the two pages with a card
// beside them, Portraits and Passport (STU_PAGES). Their own lines are cut from the source, so a Studio added without a way to
// tell that it saved something fails here ──
function studios(){
  const line=(from,to='\n')=>{const a=source.indexOf(from);assert.ok(a>=0&&source.indexOf(from,a+1)<0,'once in the source: '+from);return source.slice(a,source.indexOf(to,a)+1);};
  const L=vm.runInNewContext('(()=>{'+["const cz=n=>n.cz||{},fgKey=f=>JSON.stringify(f||null),STU_NAME={},AN_STY=['march'],PF_KEYS=['fin','def'],cabOf=n=>n.cab||{},ppDefault=n=>({c:{col:'pc-'+n.name,word:'PASSPORT',chip:1},g:{tint:'pt-cream'},s:{ic:'c-star',t1:'',t2:'ADMITTED'}});",line('const PT_ROWS=[',';'),fn('ptLookNorm'),fn('tallyOf'),fn('ptDesigned'),fn('ppDesigned'),line('const STU_PAGES='),line('const SDR_FB='),line('const sdrBase='),line('const STU_ALL='),line('let stuSaved='),
    line('const anOf='),line('const anDrafts='),line("{const at=STU_ALL.findIndex(x=>x[0]==='script')"),fn('anSaved'),line('stuSaved=(f=>'),line('sdrBase.airline='),line("STU_ALL.push(['airline'"),line('sdrBase.cards='),line("STU_ALL.push(['cards'")].join('\n')+'\nreturn {STU_ALL,STU_PAGES,stuSaved};})()');
  /* every place in the source that adds a Studio to the list is one of the three above */
  assert.equal(source.split(/STU_ALL\.(?:push|splice|unshift)\(/).length-1,3,'a new Studio: add its lines here');
  /* and every card drawn under Studios is counted: its own six, and those the Anthem, the Airline and the Card Studio put beside them */
  const cards=new Set([...fn('czStudios').matchAll(/\bcard\('(\w+)'/g),...source.matchAll(/class="cz-stc cz-stc-(\w+)/g)].map(m=>m[1]));
  eq([...cards].sort(),[...L.STU_ALL.map(x=>x[0]),...L.STU_PAGES].sort(),'a card under Studios that the desk does not count');
  return L;
}
test('a design saved in any of the Studios counts for the desk, the Airline and the Anthem Studio too (VIT-9N5OM)',()=>{
  const L=studios(),D=desk({...more(),...L}),old=nation({flag:{p:'plain',c:['#fff']}});
  const saves={flag:n=>{n.flag.c=['#000'];},arms:n=>{n.cz={a:{c:'lion'}};},notes:n=>{n.cur={d:1};},script:n=>{n.scr={k:1};},anthem:n=>{n.anth={st:'march',nm:'Song',at:1};},airline:n=>{n.aln={n:'Blue Heron',c:20,b:11,p:5};},cards:n=>{n.tly.ppcd=(n.tly.ppcd||0)+1;},
    portraits:n=>{n.rpt={l:{w:1}};},passport:n=>{n.pp={c:{col:'pc-teal'},g:{},s:{},ds:1};}};
  eq([...L.STU_ALL.map(x=>x[0]),...L.STU_PAGES].sort(),Object.keys(saves).sort(),'every Studio in the list, and both pages, are tried');
  for(const [k,f] of Object.entries(saves)){const n=structuredClone(old);f(n);
    assert.equal(D.ddDelta(n,old,'std'),1,k+' saved');assert.equal(D.ddDelta(structuredClone(n),n,'std'),0,k+': the next save does not count it again');}
  const two=structuredClone(old);saves.flag(two);saves.airline(two);assert.equal(D.ddDelta(two,old,'std'),2,'two Studios in one save');
  const other=structuredClone(old);other.tly.iss=9;other.air=[{k:'r'}];assert.equal(D.ddDelta(other,old,'std'),0,'a route opened is not a design');
  /* and never having used a Studio (the week's something new) knows them too */
  for(const k of ['anthem','airline','cards','portraits','passport']){const n=structuredClone(old);saves[k](n);assert.equal(D.DD_EVER.std(old),false);assert.equal(D.DD_EVER.std(n),true,k);}
});
test('the Anthem Studio: a draft saved or changed and an anthem adopted count; a draft thrown away, an anthem retired and the server’s time do not',()=>{
  const D=desk({...more(),...studios()}),old=nation({anth:{st:'march',nm:'Song',at:5},anthL:'La',anthD:[{st:'march',nm:'One',t:1},{st:'march',nm:'Two',t:2}]}),after=f=>{const n=structuredClone(old);f(n);return D.ddDelta(n,old,'std');};
  assert.equal(after(n=>{n.anthD.push({st:'march',nm:'Three',t:3});}),1,'a new draft');assert.equal(after(n=>{n.anthD[0].k=4;}),1,'a draft changed');
  assert.equal(after(n=>{n.anth.k=4;}),1,'adopted again, changed');assert.equal(after(n=>{n.anthL='La la';}),1,'its lyrics');
  assert.equal(after(n=>{n.anthD.shift();}),0,'thrown away');assert.equal(after(n=>{delete n.anth;delete n.anthL;}),0,'retired');assert.equal(after(n=>{n.anth.at=9;}),0,'the time the server stamps');
});
test('Portraits: a look, an ink, a mayor’s face or the dress code saved counts; a face that came with a new leader, minister or mayor and the court painter’s do not',()=>{
  const D=desk({...more(),...studios()}),old=nation({ruler:'Aurelia Montague',rpt:{l:{h:3},i:'navy',b:'Port'},cpt:{fin:{n:'Ida Voss',l:{w:4}}},cab:{fin:{nm:'Ida Voss'},def:{nm:'Bo Lund'}},
    cities:[{id:'cap',c:5,b:[],my:{nm:'Ana Reyes',tr:'x',t:1,l:{e:2}}},{id:'c2',c:6,b:[]}]}),after=f=>{const n=structuredClone(old);f(n);return D.ddDelta(n,old,'std');};
  assert.equal(after(n=>{n.rpt.l.w=2;}),1,'the leader’s look');assert.equal(after(n=>{delete n.rpt.i;}),1,'back to the gold ink');assert.equal(after(n=>{n.rpt.k='builder';}),1,'a nickname');assert.equal(after(n=>{n.rpt.r=3;}),1,'a ring');
  assert.equal(after(n=>{n.cpt.def={n:'Bo Lund',l:{x:1}};}),1,'a minister’s first look');assert.equal(after(n=>{n.cpt.fin.l.x=1;}),1,'a minister’s look changed');assert.equal(after(n=>{delete n.cpt;}),1,'a minister’s face put back as it was drawn');
  assert.equal(after(n=>{n.cities[0].my.l={e:3};}),1,'a mayor’s look');assert.equal(after(n=>{delete n.cities[0].my.l;}),1,'a mayor’s face put back');assert.equal(after(n=>{n.cdc='toga';}),1,'the dress code');
  assert.equal(after(n=>{n.ruler='Ida Voss';n.rpt={s:'Ida Voss',f:'fin',l:{w:4}};}),0,'a new leader’s own face');assert.equal(after(n=>{n.rpt.s='ruler:Aurelia Montague';n.rpt.b='Capital';}),0,'what is kept beside the look');
  assert.equal(after(n=>{n.cab.fin={nm:'Olu Bright'};delete n.cpt;}),0,'a minister who left took their look along');
  assert.equal(after(n=>{n.cities[0].my={nm:'Max Oduya',tr:'y',t:9};n.cities[1].my={nm:'Lea Holm',tr:'x',t:9,l:{e:1}};}),0,'new mayors');
  assert.equal(after(n=>{n.rpt.l={h:3,w:1,d:7};n.rpt.r=2;n.tly['log:portrait']=1;}),0,'the court painter’s edict');
  assert.equal(after(n=>{n.tly.iss=9;n.cities.pop();}),0,'nothing of the kind');
});
test('Passport: the cover, the pages, the entry stamp and its holder count; stamps collected or moved, a page’s title and the nation’s new name do not',()=>{
  const D=desk({...more(),...studios()}),bare=nation(),old=nation({pp:{c:{col:'pc-teal',word:'',chip:1},g:{},s:{t1:'BORDER'},ds:5,v:{},p:[[0,0]],l:['']}}),after=(f,from=old)=>{const n=structuredClone(from);f(n);return D.ddDelta(n,from,'std');};
  assert.equal(after(n=>{n.pp.c.col='pc-ivory';}),1,'the cover');assert.equal(after(n=>{n.pp.c.chip=0;}),1,'the chip off');assert.equal(after(n=>{n.pp.g.tint='pt-sky';}),1,'the pages');assert.equal(after(n=>{n.pp.s.t1='';}),1,'words taken off the stamp');assert.equal(after(n=>{n.pp.hs=77;}),1,'another holder');
  const stamp=n=>{n.pp=n.pp||{c:{},g:{},s:{},ds:0};n.pp.v={k:['Karvesk']};n.pp.p=[['k',0]];};
  assert.equal(after(stamp),0,'a stamp collected');assert.equal(after(stamp,bare),0,'the first stamp of a nation that never designed a passport');
  assert.equal(after(n=>{n.pp.l=['North'];}),0,'a page’s title');
  /* moving a stamp writes down the whole design as it stood (ppSave) */
  assert.equal(after(n=>{n.pp.p=[[0,'k']];n.pp.c={col:'pc-teal',word:'PASSPORT',chip:1};n.pp.g={tint:'pt-cream'};n.pp.s={ic:'c-star',t1:'BORDER',t2:'ADMITTED'};}),0,'a stamp moved');
  assert.equal(after(n=>{n.name='Newland';},bare),0,'a new name draws another passport, but nobody designed it');
});
test('the airline’s new logo ends the desk’s task and pays it',()=>{
  const D=desk({...more(),...studios(),pgAvailable:()=>true});let n=nation();n.dd={d:D.ddDay(NOW),q:[['std',1,'timber','iron'],['iss',3,'oil','goods'],['visit',1,'timber','goods']],c:[0,0,0],p:[0,0,0]};n.stk={n:1,d:D.ddDay(NOW)};
  const [m,old]=next(n,x=>{x.aln={n:'Blue Heron',c:20,b:11,p:5};}),notes=D.save(m,old);
  eq(m.dd.p,[1,0,0]);assert.ok(notes.some(x=>/^Desk task done: Save a design in one of the Studios\./.test(x)),notes);
});

// ── the Research Lab's task (VIT-MTXRX): "Start a study at the Research Lab" went to nations below Tier V, where nothing
// is called a study, though a technology bought outright counted all along ──
const rsPart=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i,a);return source.slice(i,j);};
/* the game's own research code: the catalogue, the bits of a record, what is locked, and the menu badge's check */
function lab(o={}){
  const ctx=vm.createContext({roman:v=>String(v),list:a=>a.join(', '),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),BUILDINGS:{},nationBuilt:()=>true,cityList:()=>Array(50),rsChSet:()=>({has:()=>true}),RS_INST:Array(9).fill(['']),
    rsActive:()=>o.active!==false,rsBal:n=>n.bal,rsPrice:(n,i)=>ctx.RS[i].cost,stockNow:n=>n.stock,lacking:(c,st)=>Object.keys(c).filter(r=>(st[r]||0)<c[r])});
  vm.runInContext((rsPart('/* ───────── the National Research Programme (22 November 2026) ─────────','/* ── the record ──')+'\n'+rsPart('const rsOn=','\n')+'\n'+['rsOf','rsReqWhy','rsWhy','rsState','nvxRsOpen'].map(fn).join('\n')).replace(/^(const|let) /gm,'var '),ctx);
  return ctx;
}
const labDesk=(L,over={})=>desk({...Object.fromEntries(['rsOf','rsOn','rsBitsOf','rsHas','RS_N','nvxRsOpen'].map(k=>[k,L[k]])),...over});
/* a nation with every technology of Trade up to a tier, and so many Research Credits */
const labNation=(L,tier,bal,over={})=>{const p={i:1,l:0,q:[]},b=L.rsBits('');for(let t=1;t<=tier;t++)for(let s=0;s<5;s++)L.rsPut(b,L.rsIdx(0,t,s));L.rsKeep(p,b);return nation({nrp:p,bal,stock:{food:400,timber:400,oil:400,iron:400,goods:400},...over});};

test('the Research Lab’s task counts a technology bought outright as well as a study begun, and its words say so',()=>{
  const L=lab(),D=labDesk(L),T=D.DD_TASKS.rs;
  assert.equal(T.t(1),'Research a technology or start a study');
  for(const w of [JSON.stringify(T.t(1))+':','['+JSON.stringify(T.t(2).replace('2','{n}'))+','])assert.equal(source.split('\n'+w).length,3,'in French and in Spanish: '+w);
  assert.equal(L.RS[L.rsIdx(0,2,1)].h,0,'a Tier II technology is bought outright');assert.ok(L.RS[L.rsIdx(0,5,1)].h>0,'one of Tier V is studied for hours');
  const n=labNation(L,1,50);n.stk={n:1,d:D.ddDay(NOW)};n.dd={d:D.ddDay(NOW),q:[['rs',1,'timber','iron'],['dm',1,'oil','goods'],['visit',1,'timber','goods']],c:[0,0,0],p:[0,0,0]};
  let [m,old]=next(n,x=>{const b=L.rsBitsOf(x.nrp);L.rsPut(b,L.rsIdx(0,2,1));L.rsKeep(x.nrp,b);});const notes=D.save(m,old);
  eq(m.dd.p,[1,0,0]);assert.ok(notes.some(t=>/^Desk task done: Research a technology or start a study\./.test(t)),notes.join(' | '));
  const i5=L.rsIdx(0,5,1),v=labNation(L,4,50);let s=structuredClone(v);s.nrp.q=[[i5,NOW,NOW+H,9,0,1]];assert.equal(D.ddDelta(s,v,'rs'),1,'a study begun');
  const done=structuredClone(s),b=L.rsBitsOf(done.nrp);L.rsPut(b,i5);L.rsKeep(done.nrp,b);done.nrp.q=[];assert.equal(D.ddDelta(done,s,'rs'),0,'and not again when it ends');
});

test('the Research Lab’s task is offered only while there is a technology the nation can begin or buy now',()=>{
  const L=lab(),ok=(n,l=L)=>labDesk(l).DD_TASKS.rs.ok(n);
  assert.equal(ok(nation()),false,'no programme');assert.equal(ok(labNation(L,1,50,{nrp:{i:0,st:3}})),false,'the laboratory is still being built');
  assert.equal(ok(labNation(L,1,50)),true,'Tier II, with credits for it');assert.equal(ok(labNation(L,1,0)),false,'no credits for anything');
  const S=lab({active:false});assert.equal(ok(labNation(S,1,50),S),false,'the laboratory is not at work');
  /* every track at Tier V, where a technology is studied for hours and asks for materials */
  const all=labNation(L,4,1e6),b=L.rsBitsOf(all.nrp);for(let k=1;k<6;k++)for(let t=1;t<=4;t++)for(let s=0;s<5;s++)L.rsPut(b,L.rsIdx(k,t,s));L.rsKeep(all.nrp,b);
  assert.equal(ok(all),true,'every track at Tier V, none under study');
  assert.equal(ok({...all,stock:{food:0,timber:0,oil:0,iron:0,goods:0}}),false,'credits, but none of the materials');
  all.nrp.q=[0,1,2,3,4,5].map(k=>[L.rsIdx(k,5,1),NOW,NOW+H,9,0,1]);assert.equal(ok(all),false,'a study under way in every track');
  /* and so it is on no desk, no swap and not the week's something new */
  const D=labDesk(L),poor=labNation(L,1,0),rich=labNation(L,1,50),days=Array.from({length:60},(x,i)=>D.ddDay(NOW+i*DAY)),on=n=>days.filter(d=>D.ddRoll(n,d).some(q=>q[0]==='rs')).length;
  assert.equal(on(poor),0);assert.ok(on(rich)>0,'drawn on some days once it can be done');
});

test('something new each week: a kind the nation has never done, drawn by seed and week, paid once',()=>{
  const D=desk({...more(true),ddRsOk:()=>false}),W=D.wkKey(NOW);
  const fresh=nation({tly:{iss:5,claim:0}}),k=D.ddNewRoll(fresh,W);assert.ok(k&&D.DD_EVER[k],'a kind with a check');assert.equal(D.DD_EVER[k](fresh),false,'never done');
  assert.equal(k,D.ddNewRoll(fresh,W),'fixed for the week');
  let [a,old]=next(fresh,x=>{});D.save(a,old);eq(a.ddn,{w:W,k,c:0,p:0},'drawn at the week’s first save');
  const hit={claim:x=>{x.tly.claim=1;},exp:x=>{x.exp={s:1,t0:NOW,t1:NOW+1};},dig:x=>{x.dig=[{s:1,t0:2}];},svc:x=>{x.tly.svc=1;x.svc={d:5,c:[[1,'food',3,1]]};},
    xu:x=>{x.xuw={k:'gear',u:1,s:NOW,d:NOW+1};}}[k];
  if(hit){const before=D.earned(a);[a,old]=next(a,hit);const notes=D.save(a,old);assert.equal(a.ddn.p,1);assert.equal(a.ddnc,1);
    assert.ok(notes.some(t=>/^Something new, done: .*\+25 of every resource and \+2 land credits\./.test(t)),notes.join(' | '));assert.equal(D.earned(a)-before,2);
    [a,old]=next(a,hit);D.save(a,old);assert.equal(a.ddnc,1,'once');}
  eq(D.reload({ddn:{w:W,k:'nap',c:0,p:0}}).ddn,undefined);eq(D.reload({ddn:{w:W,k:'',c:0,p:0}}).ddn,{w:W,k:'',c:0,p:0},'a week with nothing new to offer is kept');
});

// ── the desk's This week section: the region's goal, and two alliances or more folded into one line ──
test('This week: two alliances or more fold into one line, which opens to show each goal, and the shut row says as much',()=>{
  const goals={rg:{k:'iss',g:100,c:20,mine:3,done:false},a1:{k:'iss',g:10,c:10,mine:1,done:true},a2:{k:'exp',g:9,c:3,mine:0,done:false},a3:{k:'claim',g:39,c:0,mine:0,done:false},a4:{k:'claim',g:12,c:2,mine:0,done:false}};
  const mk=(allies,ddAl)=>{const ctx=vm.createContext({S:{ddAl,mode:'world'},esc:x=>String(x),fmtWait:()=>'6 days',clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),WK_GIFT:20,WK_CR:2,
      WK_T:{iss:g=>`answer ${g} edicts`,exp:g=>`send ${g} expeditions`,claim:g=>`claim ${g} hexes`},wkKey:()=>'2026-11-23',weekStart:()=>0,
      wkRegion:()=>({id:'reg',name:'Meridian Reach',recs:[{},{}]}),wkAllies:()=>allies.map(id=>({id,name:'Alliance '+id,recs:[]})),wkGoal:(sc,G)=>goals[sc==='rg'?'rg':G.id]});
    vm.runInContext(fn('wkRow')+'\n'+fn('wkWeek')+'\nthis.f=wkWeek;',ctx);return ctx.f({name:'Deskland',wgd:{w:'2026-11-23',a:[],r:0}},1000,false);};
  const shut=mk(['a1','a2','a3','a4'],false);
  assert.match(shut.html,/Region · this week/);assert.match(shut.html,/dd-wk-sum/);assert.match(shut.html,/4 alliance goals · 1 reached/);
  assert.match(shut.html,/1 share waiting for you/);assert.match(shut.html,/aria-expanded="false"[^>]*>Show</);
  assert.equal((shut.html.match(/Alliance · this week/g)||[]).length,0,'each alliance’s goal waits behind the line');
  assert.equal(shut.left,5,'the region’s goal and four alliances’ still to be paid');
  assert.equal(shut.due,1,'a share waiting behind the line can be collected from the row');
  eq(shut.sum,[{n:'Meridian Reach',t:'answer 100 edicts together',c:20,of:100,done:false},{n:'',t:'4 alliance goals · 1 reached',c:0,of:0,done:false}],'the shut row: the region’s goal and one line for the alliances');
  const open=mk(['a1','a2','a3','a4'],true);
  assert.equal((open.html.match(/Alliance · this week/g)||[]).length,4);assert.match(open.html,/aria-expanded="true"[^>]*>Hide</);
  const one=mk(['a2'],false);
  eq(one.sum[1],{n:'Alliance a2',t:'send 9 expeditions between you',c:3,of:9,done:false},'a single alliance’s goal by name');assert.equal(one.due,0);
  assert.doesNotMatch(one.html,/dd-wk-sum/,'a single alliance has no line of its own');assert.equal((one.html.match(/Alliance · this week/g)||[]).length,1);
});

// ── work called off: a building or an upgrade started and then cancelled counts back off (the owner, 24 Nov 2026) ──
const H=3600e3;
test('a building counts once work on it begins, and counts back off if it is cancelled before it is finished',()=>{
  const D=desk(),old=nation({cities:[{id:'cap',c:5,b:[{k:'market',d:NOW-1}]},{id:'c2',c:6,b:[]}]}),at=now=>({now});
  let n=structuredClone(old);n.cities[0].b.push({k:'farm',s:NOW,d:NOW+H});assert.equal(D.ddDelta(n,old,'build',at(NOW)),1,'started');
  assert.equal(D.ddDelta(structuredClone(n),n,'build',at(NOW)),0,'and only once');
  assert.equal(D.ddDelta(old,n,'build',at(NOW+60e3)),-1,'cancelled while under way');
  assert.equal(D.ddDelta(old,n,'build',{now:NOW+60e3,since:NOW+1}),0,'started before the count began: nothing to take back');
  assert.equal(D.ddDelta(old,n,'build',at(NOW+2*H)),0,'finished, then demolished: not a cancellation');
  const lost=structuredClone(n);lost.cities.splice(0,1);assert.equal(D.ddDelta(lost,n,'build',at(NOW+60e3)),0,'a city lost with its building site is not a cancellation');
});

test('a building waiting in a city’s queue counts when its turn comes, and taken out of the queue counts nothing',()=>{
  const D=desk(),old=nation({updatedAt:NOW,cities:[{id:'cap',c:5,b:[{k:'farm',s:NOW-H,d:NOW+H}]}]});
  const q=structuredClone(old);q.cities[0].b.push({k:'sawmill',s:NOW+H,d:NOW+3*H});
  assert.equal(D.ddDelta(q,old,'build',{now:NOW}),0,'queued: work has not begun');
  const later=structuredClone(q);later.updatedAt=NOW+2*H;
  assert.equal(D.ddDelta(later,q,'build',{now:NOW+2*H}),1,'its turn came since the last save');
  assert.equal(D.ddDelta(structuredClone(later),later,'build',{now:NOW+2*H+1}),0,'and it counts once');
  assert.equal(D.ddDelta(old,q,'build',{now:NOW+60e3}),0,'taken out of the queue before its turn: it never counted');
  const stop=structuredClone(q);stop.cities[0].b=[{k:'sawmill',s:NOW+60e3,d:NOW+60e3+2*H}];
  assert.equal(D.ddDelta(stop,q,'build',{now:NOW+60e3,since:new Date(NOW).setHours(0,0,0,0)}),0,'the one under way stopped and the next one begun: one off, one on');
});

test('upgrades called off count back off: the outfitters, the bureau, a building’s upgrade, a Warehouse’s level',()=>{
  const D=desk(outfit()),old=nation({cities:[{id:'cap',c:5,b:[{k:'farm',d:NOW-1},{k:'warehouse',d:NOW-1}]}]}),at=now=>({now});
  const xu=structuredClone(old);xu.xuw={k:'gear',u:1,s:NOW,d:NOW+H};
  assert.equal(D.ddDelta(old,xu,'xu',at(NOW+60e3)),-1,'off the workbench');
  const done=structuredClone(old);done.xul={k:'gear',u:1,t:NOW+H};assert.equal(D.ddDelta(done,xu,'xu',at(NOW+H+1)),0,'finished: not called off');
  const bu=structuredClone(old);bu.buw={k:'net',u:1,s:NOW,d:NOW+H};assert.equal(D.ddDelta(old,bu,'bu',at(NOW+60e3)),-1,'a bureau job called off');
  const ug=structuredClone(old);ug.cities[0].b[0].uu={u:1,s:NOW,d:NOW+H};
  assert.equal(D.ddDelta(old,ug,'ugb',at(NOW+60e3)),-1,'a building’s upgrade stopped');assert.equal(D.ddDelta(old,ug,'xpb',at(NOW+60e3)),-1,'and it helped explorers');
  const wh=structuredClone(old);wh.cities[0].b[1].wu={l:1,s:NOW,d:NOW+H};assert.equal(D.ddDelta(old,wh,'xpb',at(NOW+60e3)),-1,'a Warehouse level stopped');
  const og=structuredClone(old);og.cities[0].b.push({k:'outfit',s:NOW,d:NOW+H});assert.equal(D.ddDelta(old,og,'xpb',at(NOW+60e3)),-1,'an Outfitters’ Guild cancelled');
  const th=structuredClone(old);th.cities[0].b.push({k:'theatre',s:NOW,d:NOW+H});assert.equal(D.ddDelta(old,th,'xpb',at(NOW+60e3)),0,'a theatre never counted');
});

test('on the desk a cancelled building takes its count back until the task has paid',()=>{
  const D=desk();let n=nation();n.stk={n:1,d:D.ddDay(NOW)};n.dd={...fixedDesk(D),r:{k:'build',g:2,c:0,p:0}};
  const farm={k:'farm',s:NOW,d:NOW+H},saw={k:'sawmill',s:NOW,d:NOW+H};
  let [m,old]=next(n,x=>{x.cities[0].b.push(farm);});D.save(m,old);assert.equal(m.dd.r.c,1,'started');
  [m,old]=next(m,x=>{x.cities[0].b=[];});D.save(m,old,NOW+60e3);assert.equal(m.dd.r.c,0,'cancelled: back to none');
  [m,old]=next(m,x=>{x.cities[0].b=[];});D.save(m,old,NOW+2*60e3);assert.equal(m.dd.r.c,0,'never below none');
  [m,old]=next(m,x=>{x.cities[0].b.push(farm);});D.save(m,old,NOW+3*60e3);assert.equal(m.dd.r.c,1,'started again');
  [m,old]=next(m,x=>{x.cities[0].b.push(saw);});const notes=D.save(m,old,NOW+4*60e3);
  assert.ok(notes.some(t=>/^Rare task done: Start 2 buildings\./.test(t)),notes.join(' | '));
  [m,old]=next(m,x=>{x.cities[0].b=[];});D.save(m,old,NOW+5*60e3);eq([m.dd.r.c,m.dd.r.p],[2,1],'a task that has paid stays paid');
});

test('on the desk a queued building ticks “Start a building” once its turn comes',()=>{
  const D=desk();let n=nation({updatedAt:NOW-60e3,cities:[{id:'cap',c:5,b:[{k:'farm',s:NOW-H,d:NOW+H}]}]});n.stk={n:1,d:D.ddDay(NOW)};
  n.dd={d:D.ddDay(NOW),q:[['build',1,'timber','iron'],['dm',1,'oil','goods'],['visit',1,'timber','goods']],c:[0,0,0],p:[0,0,0]};
  let [m,old]=next(n,x=>{x.cities[0].b.push({k:'sawmill',s:NOW+H,d:NOW+3*H});});eq(D.save(m,old),[]);eq(m.dd.p,[0,0,0],'queued: not yet');m.updatedAt=NOW;
  [m,old]=next(m,x=>{});const notes=D.save(m,old,NOW+H+60e3);
  assert.ok(notes.some(t=>/^Desk task done: Start a building\./.test(t)),notes.join(' | '));eq(m.dd.p,[1,0,0]);
});

test('the week’s count of buildings started takes cancellations back, but only for work started this week',()=>{
  const W0=new Date(2026,9,30,12).getTime(),D=desk({allNations:()=>[]}),W=D.wkKey(W0);
  let [a,old]=next(nation(),x=>{x.cities[0].b.push({k:'farm',s:W0,d:W0+H});});D.save(a,old,W0);eq(a.wkc,{w:W,build:1});
  [a,old]=next(a,x=>{x.cities[0].b=[];});D.save(a,old,W0+60e3);eq(a.wkc,{w:W},'cancelled');
  [a,old]=next(a,x=>{x.cities[0].b=[];});D.save(a,old,W0+2*60e3);eq(a.wkc,{w:W},'nothing below none');
  const lastWeek=nation({wkc:{w:W,iss:2},cities:[{id:'cap',c:5,b:[{k:'farm',s:W0-8*864e5,d:W0+H}]}]});
  [a,old]=next(lastWeek,x=>{x.cities[0].b=[];});D.save(a,old,W0);eq(a.wkc,{w:W,iss:2},'started last week: this week’s count is left alone');
});

test('a building ordered into a queue says when it will count, if the desk is waiting for one',()=>{
  const D=desk(outfit()),n=nation();
  n.dd={d:D.ddDay(NOW),q:[['build',1,'timber','iron'],['dm',1,'oil','goods'],['visit',1,'timber','goods']],c:[0,0,0],p:[0,0,0]};
  assert.match(D.ddQueueNote(n,'farm',NOW),/counts for your daily desk once work on it begins/);
  n.dd.p[0]=1;assert.equal(D.ddQueueNote(n,'farm',NOW),'','already done');
  n.dd.r={k:'xpb',g:1,c:0,p:0};assert.equal(D.ddQueueNote(n,'theatre',NOW),'','a theatre does not help explorers');
  assert.match(D.ddQueueNote(n,'outfit',NOW),/once work on it begins/,'an Outfitters’ Guild does');
  assert.equal(D.ddQueueNote(n,'farm',NOW+864e5),'','yesterday’s desk');
});

// ── the desk on the page: today's row and the week's in one box (the owner, 25 Dec 2026) ──
function card(over={},nation={}){
  const goals={rg:{k:'iss',g:100,c:20,mine:3,done:false},a1:{k:'iss',g:10,c:10,mine:1,done:true},a2:{k:'exp',g:9,c:3,mine:0,done:false}},gifts=[];
  const T=(t,go)=>({t:g=>`${t} ${g}`,go});
  const ctx=vm.createContext({S:{mode:'world',ddFull:false},DDJ:{a:null},RES:['iron'],esc:x=>String(x),cap1:x=>x,resName:r=>r,num0:v=>Number.isFinite(v)?v:0,fmtWait:()=>'6 days',clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
    ddOn:()=>true,ddDay:()=>'2026-12-25',ddLater:(a,b)=>!b||a>b,stkDays:()=>3,stkLine:()=>'Presence: day 3',ddWeek:()=>false,ddRates:()=>({}),ddRowGift:n=>{gifts.push(1);return {iron:5};},ddRareOf:()=>({iron:9}),ddGiftTxt:g=>`+${g.iron} iron`,ddSwapOk:()=>true,
    ddLegOn:n=>n.ddl||null,ddNextAt:now=>now+36e5,ddxReady:n=>!!n.again,ddxAt:()=>0,DDX_GAP:7*864e5,DD_LEG_GIFT:300,DD_LEG_CR:15,DD_RARE_CR:3,DD_NEW_GIFT:25,DD_NEW_CR:2,WK_GIFT:20,WK_CR:2,wkKey:()=>'2026-12-21',weekStart:()=>0,
    DD_TASKS:{iss:T('Answer edicts',['issues','Open edicts']),road:T('Build roads',['map','Open Transport']),spy:T('Send spies',['intel','Open Intelligence']),exp:T('Send expeditions',['explore','Open expeditions']),dm:T('Write letters',['letters','Open Messages'])},
    WK_T:{iss:g=>`answer ${g} edicts`,exp:g=>`send ${g} expeditions`},wkRegion:()=>({id:'reg',name:'Meridian Reach',recs:[{},{}]}),wkAllies:()=>['a1','a2'].map(id=>({id,name:'Alliance '+id,recs:[]})),wkGoal:(sc,G)=>goals[sc==='rg'?'rg':G.id],...over});
  ctx.S.nation={name:'Deskland',dd:{d:'2026-12-25',q:[['iss',3],['road',2],['spy',1]],c:[3,1,0],p:[1,0,0],r:{k:'exp',g:3,c:1,p:0}},ddl:{k:'exp',g:6,c:2,p:0,e:9e9},ddn:{w:'2026-12-21',k:'dm',p:0},wgd:{w:'2026-12-21',a:[],r:0},...nation};
  vm.runInContext(['ddFull','wkRow','wkWeek','ddCard'].map(fn).join('\n')+'\nthis.f=ddCard;',ctx);
  const look=h=>({h,rows:h.split('<div class="dd-r').slice(1),day:/id="dd-p-day"/.test(h),week:/id="dd-p-week"/.test(h),n:(h,w)=>(h.match(new RegExp(w,'g'))||[]).length});
  return {S:ctx.S,DDJ:ctx.DDJ,gifts,draw:()=>look(ctx.f(1000))};
}
test('the desk is one box: today’s row above the week’s, each with its tasks and ticks, and one opens at a time',()=>{
  const C=card(),a=C.draw(),[d,w]=a.rows;
  assert.equal(a.rows.length,2);assert.ok(!a.day&&!a.week,'both shut to begin with');assert.equal(C.gifts.length,0,'a shut row does not work out its rewards');
  assert.match(d,/id="dd-h"><button[^>]*aria-expanded="false">.*Today’s desk/);assert.match(w,/id="dd-wh"><button[^>]*aria-expanded="false">.*This week’s desk/);
  assert.equal(a.n(d,'<li class="dd-s'),4,'the three and the rare one');assert.equal(a.n(d,'dd-s done'),1);assert.match(d,/Build roads 2<\/span> <span class="dd-sc">1\/2/);assert.match(d,/\+1 land credit</);
  assert.equal(a.n(w,'<li class="dd-s'),4,'the legendary task, the new one, the region’s goal and the alliances’');assert.match(w,/Send expeditions 6<\/span> <span class="dd-sc">2\/6/);
  assert.match(w,/Meridian Reach: <span>answer 100 edicts together<\/span> <span class="dd-sc">20\/100/);assert.match(w,/2 alliance goals · 1 reached/);
  assert.match(w,/data-act="wk-collect">Collect/,'a share that waits is collected from the row, though the alliances’ line is folded');
  C.S.ddTab='day';const b=C.draw();assert.ok(b.day&&!b.week);assert.equal(b.n(b.rows[0],'<li class="dd-s'),0,'an open row names each task once');assert.equal(b.n(b.h,'<li class="dd-t'),4);assert.equal(b.n(b.rows[1],'<li class="dd-s'),4,'the week’s stays in sight');assert.match(b.h,/Presence: day 3/);
  C.S.ddTab='week';const c=C.draw();assert.ok(!c.day&&c.week);assert.equal(c.n(c.rows[0],'<li class="dd-s'),4);assert.match(c.h,/dd-leg-tag/);assert.match(c.h,/dd-wk-sum/);
  C.S.ddTab='';const e=C.draw();assert.ok(!e.day&&!e.week,'and shut again');
});
test('a desk left open opens again: today’s while it has something left, else the week’s, else neither',()=>{
  const all={p:[1,1,1],c:[3,2,1],w:1},rare=p=>({r:{k:'exp',g:3,c:3,p}}),dd={d:'2026-12-25',q:[['iss',3],['road',2],['spy',1]]},paid={wgd:{w:'2026-12-21',a:['a1','a2'],r:1},ddl:null,ddn:null};
  const on=n=>{const C=card({},n);C.S.ddFull=true;const a=C.draw();return a.day?'day':a.week?'week':'';};
  assert.equal(on({}),'day');assert.equal(on({dd:{...dd,...all,...rare(0)}}),'day','the rare one is left');assert.equal(on({dd:{...dd,...all,...rare(1)}}),'week');assert.equal(on({dd:{...dd,...all,...rare(1)},...paid}),'','nothing left at all');
  const C=card({},{dd:{...dd,...all,...rare(1)},again:true}),a=C.draw();assert.match(a.rows[0],/All done|data-act="dd-reset">Three new tasks/);assert.match(a.rows[0],/data-act="dd-reset"/,'the weekly reset is offered on the shut row');
  C.S.ddTab='day';assert.equal(C.draw().n(C.draw().h,'data-act="dd-reset"'),1,'and once on an open one');
});
test('what a save just paid is shown under the desk that paid it',()=>{
  const C=card(),J=k=>({k,d:'2026-12-25',from:{iron:10},to:{iron:15},at:900,t:0}),gain=t=>{C.S.ddTab=t;return /class="dd-gain"/.test(C.draw().h);};
  C.DDJ.a=J(['q0']);assert.ok(gain('day'));assert.ok(!gain('week'));C.DDJ.a=J(['l']);assert.ok(!gain('day'));assert.ok(gain('week'));C.DDJ.a=J(['q0','n']);assert.ok(gain('day')&&gain('week'));
});
