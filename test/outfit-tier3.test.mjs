// The outfitters' tier III (2026-12-07): a track at gold II refits, once and for good, as one of two lines; five more
// blocks follow, and every price carries gold bars (the owner's cheaper option: 4 for the refit, then 1, 1, 2, 2 and 3);
// an Explorers' Club is needed; purple III and gold III are a land credit each (42 in all); the fourteen lines' boosts;
// and a third team once every other track is at tier III.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const section=(a,b)=>{const s=source.indexOf(a),e=source.indexOf(b,s);assert.ok(s>0&&e>s,'section '+a);return source.slice(s,e);};
const line=a=>{const s=source.indexOf(a);assert.ok(s>0,a);return source.slice(s,source.indexOf('\n',s));};
const XUB=section('/* ── the outfitters: upgrades to the explorers\' kit','/* the blocks in words');
const WORDS=section('/* the blocks in words','function siteDefault(');
const LOSTK=section('const LOST_KINDS={','\n{\n');
const SEC2=section('/* ───────── the outfitters, tier II (23 November 2026)','/* ───────── the outfitters, tier III');
const SEC3=section('/* ───────── the outfitters, tier III (7 December 2026)','/* ───────── Round 11, K');
const CRED=section('/* the outfitters (2026-11-23): every purple and gold block','/* population marks');
const OUTCOME=section('const EXP_TABLE=','function resolveExp(');
const ODDS=section('function expOdds(','function xpOddsHTML(');
const TEAMS=section('/* the team that is home with a report','/* distance from a nation');
const NORMX=section('NORM_HOOKS.push((n,d)=>{\n  if(d&&d.xu&&','\n/* why the next block of a track');
const PAID=line('function paidClean(p,max){');
const HASH=line('function hash(str){');

const DAY=864e5,NOW=Date.now(),J=v=>JSON.parse(JSON.stringify(v));
function game(over={}){
  const NORM_HOOKS=[],COMMIT_HOOKS=[],EXP_MODS=[],HELP_EXT=[{k:'outfitters',body:()=>'<p>tier I</p>'}],COL_SETS=[],COL_ITEMS=[],ACH=[],MAP_LAYERS=[],MAP_TIP=[];
  const ctx=vm.createContext({NORM_HOOKS,COMMIT_HOOKS,EXP_MODS,HELP_EXT,COL_SETS,COL_ITEMS,COL_SET_BY_ID:{},COL_BY_ID:{},UNLOCKS:{},XP_IC:{},MAP_LAYERS,MAP_TIP,
    DAY,Math,Number,Object,String,Array,Set,Map,JSON,Date,Int16Array,Int32Array,RES:['food','timber','iron','oil','goods'],SITE_KINDS:{},SITES:[],
    BUILDINGS:{xclub:{n:'Explorers’ Club'},caravan:{n:'Caravanserai'}},
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),list:a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1],cap1:s=>s?s[0].toUpperCase()+s.slice(1):s,
    esc:v=>String(v),fmtDur:ms=>Math.round(ms/60000)+' min',colF:f=>f,xuDeskOk:()=>false,rsFxN:()=>new Proxy({},{get:()=>0}),myId:()=>'me',alliancesOf:()=>[],
    costText:o=>Object.entries(o).map(([r,v])=>v+' '+r).join(', '),resName:r=>r,
    lacking:(c,st)=>{const o=[];for(const r of ['food','timber','iron','oil','goods'])if(c[r]&&st[r]+1e-6<c[r])o.push(Math.ceil(c[r]-st[r])+' '+r);return o;},
    stockNow:n=>({food:0,timber:0,iron:0,oil:0,goods:0,...(n.stock||{})}),cityList:n=>n.cities||[],cxUps:()=>0,whLevel:()=>0,
    rareNow:(n,r)=>(n.au&&n.au.v||0)+(n._rare&&n._rare[r]||0),rareAdd:(n,r,by)=>{n._rare=n._rare||{};n._rare[r]=(n._rare[r]||0)+by;},
    flDist:()=>null,inspectFacts:()=>'',goldBd:()=>'',flPartyCard:()=>({html:'',line:''}),xuFlDist:null,xuDist:null,
    achDef:(...a)=>ACH.push(a),achYes:v=>v?1:0,document:{addEventListener(){}},window:{},S:{},...over});
  vm.runInContext([HASH,PAID,LOSTK,'Object.assign(SITE_KINDS,LOST_KINDS,LOST2_KINDS);',XUB,WORDS,CRED,OUTCOME,ODDS,TEAMS,SEC2,SEC3,NORMX,
    'this.X={XU,XU_KEYS,XU_COL,XU_MUL,XU_H,xuCost,xuHours,xuLv,XU2,XU2_KEYS,XU_CR_MAX,xuLine,xu2Lv,xb,xu2Cost,xuJobCost,xuJobName,xuSettle,xuDoneText,xuCredits,xuTimeK,xuReach,xuCostK,xuResK,xuCurio,xuParty,expOutcome,expOdds,expRuns,expFree,expBackTeam,xpTeam3Open,XP_TEAM_F,',
    'XU3,XU3_KEYS,XU3_GOLD,XU3_REFIT_GOLD,XU3_UG,XU3_UH,XU3_REFIT_MUL,XU3_REFIT_H,XU3_TEAM,XU3_REQ,xu3Line,xu3Lv,x3,xu3All,xu3Cost,xu3Gold,xu3Hours,xu3JobGold,xu3PaidGold,xu3JobName,xu3LvText,xu3NowText,xu3DoneText,xu3Why,xu3GoldShort,xuAlpine,xu3Field,xu3GoldSoon,xu3Camps};'].join('\n'),ctx);
  return {...ctx.X,NORM_HOOKS,COMMIT_HOOKS,EXP_MODS,HELP_EXT,ACH,MAP_LAYERS,ctx};
}
const G=game();
const TL=Object.fromEntries(G.XU3_KEYS.map(k=>[k,Object.keys(G.XU2[k].lines)[0]]));
/* a nation at gold II on every track (tier II lines as TL), refitted at tier III as lines3 with b blocks each */
const at=(lines3={},b=0,extra={})=>{const xu={},x2={};for(const k of G.XU3_KEYS){xu[k]=5;x2[k]=5;}const x3={};for(const k of Object.keys(lines3))if(b)x3[k]=b;
  return {xu,xl:{...TL},x2,xl3:{...lines3},x3,...extra};};
const CLUB=[{b:[{k:'xclub',d:0}]}];

test('every track but the second team has a tier III of two lines, each named once, with words for every block',()=>{
  assert.deepEqual([...G.XU3_KEYS].sort(),[...G.XU2_KEYS].sort());
  const names=new Set();for(const k of G.XU2_KEYS){names.add(G.XU2[k].n);for(const L of Object.values(G.XU2[k].lines))names.add(L.n);}
  let n=0;
  for(const k of G.XU3_KEYS){const T=G.XU3[k];assert.ok(T.n&&!names.has(T.n),k+': '+T.n);names.add(T.n);
    assert.equal(Object.keys(T.lines).length,2,k+' has two lines');
    for(const [ln,L] of Object.entries(T.lines)){n++;assert.match(ln,/^[a-z]{2,8}$/);assert.ok(!names.has(L.n),L.n+' is named once');names.add(L.n);assert.match(L.s,/\.$/,L.n);
      assert.ok(!Object.hasOwn(G.XU2[k].lines,ln),ln+' is not a tier II key of its track');
      for(let i=0;i<5;i++)assert.ok(G.xu3LvText(k,ln,i).length>5,`${L.n} block ${i}`);
      for(let b=1;b<=5;b++)assert.match(G.xu3NowText(k,ln,b),/\.$/,`${L.n} with ${b}`);}}
  assert.equal(n,14,'14 lines');
});

test('the prices: the cheaper gold (4, then 1, 1, 2, 2, 3), four times the base for the refit, three times tier I for a block',()=>{
  assert.equal(G.XU3_REFIT_GOLD,4);assert.deepEqual(J(G.XU3_GOLD),[1,1,2,2,3]);
  let all=0;
  for(const k of G.XU3_KEYS){const U=G.XU[k];
    assert.deepEqual({...G.xu3Cost(k,-1)},Object.fromEntries(Object.entries(U.base).map(([r,v])=>[r,v*4])),k+' refit');
    assert.equal(G.xu3Hours(k,-1),18);assert.equal(G.xu3Gold(k,-1),4);
    let g=G.xu3Gold(k,-1);
    for(let i=0;i<5;i++){const one=G.xuCost(k,i),three=G.xu3Cost(k,i);for(const r in one)assert.ok(Math.abs(three[r]-3*one[r])<=1,`${k} ${i} ${r}`);
      assert.equal(G.xu3Hours(k,i),G.xuHours(k,i)*2);g+=G.xu3Gold(k,i);}
    assert.equal(g,13,k+': 13 bars a track');all+=g;
    assert.ok(Object.values(G.xu3Cost(k,4)).every(v=>v<=400),'gold III fits a stockpile of 400');}
  assert.equal(all,91,'91 bars for all seven');
  assert.deepEqual({...G.xu3Cost('team',0)},{goods:360,iron:120,food:180});assert.equal(G.xu3Gold('team',0),30);assert.equal(G.xu3Hours('team',0),24);
  assert.deepEqual({...G.xuJobCost({k:'gear',u:0,x:3,ln:'alpine'})},{...G.xu3Cost('gear',-1)});
  assert.deepEqual({...G.xuJobCost({k:'gear',u:3,x:3})},{...G.xu3Cost('gear',2)});
  assert.deepEqual({...G.xuJobCost({k:'team',u:1,x:3})},{...G.xu3Cost('team',0)});
  assert.equal(G.xu3JobGold({k:'gear',u:0,x:3}),4);assert.equal(G.xu3JobGold({k:'gear',u:5,x:3}),3);assert.equal(G.xu3JobGold({k:'team',u:1,x:3}),30);
  assert.equal(G.xu3PaidGold({k:'gear',u:5,x:3,g:99}),3,'never more back than the price');assert.equal(G.xu3PaidGold({k:'gear',u:5,x:3}),0);
});

test('a land credit for every purple and gold block, tiers I to III: 42 in all',()=>{
  const c=n=>G.xuCredits(n);
  assert.equal(G.XU_CR_MAX,42);
  assert.equal(c(at()),28,'gold II everywhere');
  assert.equal(c(at({gear:'alpine'},3)),28,'blue III pays nothing more');
  assert.equal(c(at({gear:'alpine'},4)),29);
  assert.equal(c(at(Object.fromEntries(G.XU3_KEYS.map(k=>[k,Object.keys(G.XU3[k].lines)[0]])),5)),G.XU_CR_MAX);
  const n=at({gear:'alpine'},3,{xuw:{k:'gear',u:4,x:3,s:NOW-2e3,d:NOW-1e3}});assert.equal(c(n),29,'a tier III block whose time is up counts');
  assert.equal(c(at({},0,{x3:{gear:5}})),28,'tier III blocks without a line count nothing');
  assert.equal(c({xu:{gear:3},xuw:{k:'gear',u:5,x:3,s:0,d:1}}),0,'a tier III job is not a tier I block');
  assert.match(CRED,/const K=\['gear','mules','depots','rations','nat','maps','swift'\]/);
});

test('the workshop: a refit writes the line, a block its count, the third team its one block; tier I and II stay',()=>{
  const n=at();n.xuw={k:'gear',u:0,x:3,ln:'prosp',g:4,s:NOW-2e3,d:NOW-1e3};
  assert.equal(G.xu3Line(n,'gear'),'prosp','a refit whose time is up counts before it is written');
  G.xuSettle(n,NOW);assert.equal(n.xl3.gear,'prosp');assert.equal(n.xuw,undefined);assert.deepEqual({...n.xul},{k:'gear',u:0,t:NOW-1e3,x:3,ln:'prosp'});
  n.xuw={k:'gear',u:1,x:3,g:1,s:NOW-2e3,d:NOW-1e3};assert.equal(G.xu3Lv(n,'gear'),1);assert.equal(G.x3(n,'gear','prosp'),1);G.xuSettle(n,NOW);
  assert.equal(n.x3.gear,1);assert.equal(n.xu.gear,5);assert.equal(n.x2.gear,5,'tiers I and II untouched');
  assert.equal(G.x3(n,'gear','alpine'),0,'the other line has nothing');assert.equal(G.x3({xu:{gear:5}},'gear','alpine'),0);
  assert.equal(G.xuLv({xu:{gear:2},xuw:{k:'gear',u:3,x:3,s:0,d:1}},'gear'),2,'a tier III job is not a tier I block');
  assert.equal(G.xu2Lv({xu:{gear:5},xl:{gear:'path'},x2:{gear:2},xuw:{k:'gear',u:3,x:3,s:0,d:1}},'gear'),2,'nor a tier II one');
  n.xuw={k:'team',u:1,x:3,g:30,s:NOW-2e3,d:NOW-1e3};assert.equal(G.xu3Lv(n,'team'),1);G.xuSettle(n,NOW);assert.equal(n.x3.team,1);assert.equal(n.xu.team,undefined,'the second team is not raised by it');
  assert.match(G.xuJobName({k:'gear',u:0,x:3,ln:'alpine'},at()),new RegExp(`refit of ${G.XU2.gear.lines[TL.gear].n} as Alpine Kit`));
  assert.match(G.xuJobName({k:'gear',u:2,x:3},n),/^Prospectors’ Kit, green III$/);
  assert.equal(G.xuJobName({k:'team',u:1,x:3}),'a third team');
  assert.match(G.xuDoneText(n,{k:'gear',u:4,x:3}),/purple III.*land credit/);
  assert.doesNotMatch(G.xuDoneText(n,{k:'gear',u:2,x:3}),/land credit/);
  assert.match(G.xuDoneText(n,{k:'gear',u:0,x:3,ln:'prosp'}),/tier III blocks can begin/);
  assert.match(G.xuDoneText(n,{k:'team',u:1,x:3}),/three expeditions/);
});

test('loading keeps the lines, their blocks, the third team and a tier III job with its gold, and drops what does not fit',()=>{
  const load=d=>{const n={};for(const h of G.NORM_HOOKS)h(n,d);return n;};
  const n=load({xl3:{gear:'alpine',mules:'nope',swift:'twin'},x3:{gear:9,swift:2,depots:3,team:1},
    xuw:{k:'gear',u:2,x:3,g:50,s:NOW,d:NOW+3600e3,p:{goods:99999,iron:10}},xul:{k:'swift',u:0,x:3,ln:'twin',t:NOW}});
  assert.deepEqual({...n.xl3},{gear:'alpine',swift:'twin'});
  assert.deepEqual({...n.x3},{gear:5,swift:2,team:1},'blocks only for a line, never more than five; the team kept');
  assert.deepEqual({...n.xuw,p:{...n.xuw.p}},{k:'gear',u:2,s:NOW,d:NOW+3600e3,x:3,g:1,p:{goods:G.xu3Cost('gear',1).goods,iron:10}},'paid no more than its price, gold too');
  assert.deepEqual({...n.xul},{k:'swift',u:0,t:NOW,x:3,ln:'twin'});
  assert.deepEqual({...load({xuw:{k:'gear',u:0,x:3,ln:'prosp',g:4,s:NOW,d:NOW+18*3600e3}}).xuw},{k:'gear',u:0,s:NOW,d:NOW+18*3600e3,x:3,ln:'prosp',g:4},'a refit');
  assert.deepEqual({...load({xuw:{k:'team',u:1,x:3,g:30,s:NOW,d:NOW+24*3600e3}}).xuw},{k:'team',u:1,s:NOW,d:NOW+24*3600e3,x:3,g:30},'the third team');
  assert.equal(load({xuw:{k:'gear',u:0,x:3,ln:'path',s:NOW,d:NOW+1}}).xuw,undefined,'a tier II line is no tier III one');
  assert.equal(load({xuw:{k:'team',u:2,x:3,s:NOW,d:NOW+1}}).xuw,undefined);
  assert.equal(load({xuw:{k:'gear',u:6,x:3,s:NOW,d:NOW+1}}).xuw,undefined);
  assert.equal(load({x3:{team:true}}).x3,undefined,'the team is 1 or nothing');
});

test('why a tier III job cannot start: gold II first, an Explorers’ Club, the workshop, materials and gold bars',()=>{
  const rich={food:999,timber:999,iron:999,oil:999,goods:999};
  assert.match(G.xu3Why({xu:{gear:5},xl:{gear:'path'},x2:{gear:4}},'gear',NOW),/all five tier II blocks/);
  assert.match(G.xu3Why(at({},0,{stock:rich,au:{v:9}}),'gear',NOW),/needs an Explorers’ Club/);
  assert.equal(G.xu3Why(at({},0,{stock:rich,au:{v:4},cities:CLUB}),'gear',NOW),'','four bars and the club: the refit can start');
  assert.match(G.xu3Why(at({},0,{stock:rich,au:{v:3},cities:CLUB}),'gear',NOW),/^You need 1 gold bar more\.$/);
  assert.match(G.xu3Why(at({},0,{stock:{goods:0},au:{v:0},cities:CLUB}),'gear',NOW),/^You need \d+ iron, \d+ goods and 4 gold bars more\.$/);
  assert.match(G.xu3Why(at({gear:'alpine'},2,{stock:rich,au:{v:9},cities:CLUB,xuw:{k:'mules',u:1,x:3,s:NOW,d:NOW+6e5}}),'gear',NOW),/workshop is busy/);
  assert.match(G.xu3Why(at({gear:'alpine'},5,{stock:rich,au:{v:9},cities:CLUB}),'gear',NOW),/tier III too/);
  assert.equal(G.xu3GoldShort({au:{v:1.5}},3,NOW),2);assert.equal(G.xu3GoldShort({au:{v:3}},3,NOW),0);
  /* the third team: a second team, and every other track at tier III */
  const t=at({gear:'alpine'},1,{stock:rich,au:{v:40},cities:CLUB});
  assert.match(G.xu3Why(t,'team',NOW),/second team first/);
  t.xu.team=1;assert.match(G.xu3Why(t,'team',NOW),/6 still to go/);
  for(const k of G.XU3_KEYS)t.xl3[k]=Object.keys(G.XU3[k].lines)[1];assert.equal(G.xu3Why(t,'team',NOW),'');
  t.au.v=29;assert.match(G.xu3Why(t,'team',NOW),/1 gold bar/);
});

test('the lines’ boosts: small, and on top of tiers I and II',()=>{
  const one=(k,ln,b)=>at({[k]:ln},b),r2=v=>Math.round(v*100)/100;
  assert.equal(r2(G.xuTimeK(at())),r2(G.xuTimeK({...at(),xl3:{}})),'nothing without a tier III line');
  assert.equal(r2(G.xuTimeK(one('mules','engine',5))-G.xuTimeK(at())),-0.15,'Road Engines: −15% more');
  assert.equal(G.xuReach(one('depots','colony',5))-G.xuReach(at()),5,'Colonial Depots: +5 hexes');
  assert.equal(r2(G.xuResK(one('rations','kitchen',4),'food')-G.xuCostK(at())),-0.12);
  assert.equal(G.xuResK(one('rations','kitchen',4),'oil'),G.xuCostK(at()),'below gold III the oil as before');
  assert.equal(G.xuResK(one('rations','kitchen',5),'oil'),0,'no oil at gold III');
  assert.equal(r2(G.xuCurio(one('nat','cur',5))-G.xuCurio(at())),0.1);
  const P0=G.xuParty(at()),PA=G.xuParty(one('swift','air',5)),PT=G.xuParty(one('swift','twin',5));
  assert.equal(r2(PA.t-P0.t),-0.2,'Airships: 20% faster at gold III');assert.equal(P0.cd-PT.cd,5*60000,'Twin Parties: 5 minutes less rest');
  const deep={...one('swift','twin',5)};deep.xl={...deep.xl,swift:'turn'};assert.equal(G.xuParty(deep).cd,5*60000,'never under 5 minutes');
  assert.deepEqual(J(G.xu3Camps(one('depots','colony',4))),[],'base camps at gold III only');
});

test('the Alpine Kit: a roll just short is a find, on the expedition’s own seed below gold III, and up to 2 short at gold III',()=>{
  const e={r:8,m:0,dc:10,t0:123,s:4};
  assert.equal(G.expOutcome(e),'traces');
  assert.equal(G.expOutcome({...e,al:5}),'found','2 short at gold III');
  assert.equal(G.expOutcome({...e,r:7,al:5}),'traces','3 short is not');
  assert.equal(G.expOutcome({...e,r:1,m:20,al:5}),'lost','a natural 1 is lost all the same');
  const seeds=Array.from({length:400},(_,i)=>({...e,r:9,t0:i,al:2}));const won=seeds.filter(x=>G.expOutcome(x)==='found').length;
  assert.ok(won>40&&won<120,`about 20% of the rolls 1 short at green III are finds: ${won} of 400`);
  for(const x of seeds.slice(0,20))assert.equal(G.expOutcome(x),G.expOutcome({...x}),'the same seed, the same outcome');
  assert.equal(G.expOutcome({...e,r:9,al:2,t0:undefined,s:undefined})!==undefined,true);
  const o0=G.expOdds(0,10,6,0),o5=G.expOdds(0,10,6,5),o2=G.expOdds(0,10,6,2);
  assert.equal(o5.find-o0.find,10,'two more faces at gold III');assert.equal(o2.find-o0.find,1,'a share of one face below it');
  assert.equal(G.expRuns(0,10,6,5).reduce((a,[,f])=>a+f,0),20);
});

test('distances: Sea Depots make water hexes cheaper and Colonial Depots’ base camps count at gold III',()=>{
  /* a strip of ten hexes: own land at 0, water from 1 to 4, land after */
  const N=10,nbr=new Int32Array(N*6).fill(-1);for(let c=0;c<N;c++){if(c>0)nbr[c*6]=c-1;if(c<N-1)nbr[c*6+1]=c+1;}
  G.ctx.MAP={N,nbr,T:[2,0,0,0,0,2,2,2,2,2]};
  const base=Int16Array.from({length:N},(_,c)=>c);
  assert.deepEqual([...G.xu3Field(base,[],0)],[...base],'no discount, no camp: the same');
  const half=G.xu3Field(base,[],5);assert.equal(half[4],2,'four water hexes at half');assert.equal(half[5],3);assert.equal(half[9],7);
  const camp=G.xu3Field(base,[8],0);assert.equal(camp[7],1);assert.equal(camp[9],1);assert.equal(camp[3],3,'nearer home, home counts');
  base[6]=-1;const far=G.xu3Field(base,[],5);assert.equal(far[6],4,'a cell the base did not reach gets its own distance');
});

test('Prospectors’ Charts: the deposits that appear within 6 hours a block, soonest first',()=>{
  const H=3600e3;G.ctx.MAP={T:[2,2,2,0,2]};G.ctx.GD_N=3;
  /* lane 0: a deposit ending in 4 h, the next at hex 1; lane 1: one ending in 20 h; lane 2: starting in 2 h at hex 3 (water) */
  G.ctx.gdLaneAt=(k,t)=>{if(k===0)return t<NOW+4*H?{id:'0.0',c:0,a:NOW-H,e:NOW+4*H}:{id:'0.1',c:1,a:NOW+4*H,e:NOW+99*H};
    if(k===1)return t<NOW+20*H?{id:'1.0',c:2,a:NOW-H,e:NOW+20*H}:{id:'1.1',c:4,a:NOW+20*H,e:NOW+99*H};
    return t<NOW+2*H?null:{id:'2.0',c:3,a:NOW+2*H,e:NOW+99*H};};
  G.ctx.gdStart=k=>k===2?NOW+2*H:NOW-H;
  const ids=n=>J(G.xu3GoldSoon(n,NOW).map(d=>d.id));
  assert.deepEqual(ids(at()),[],'nothing without the line');
  assert.deepEqual(ids(at({maps:'gchart'},1)),['0.1'],'6 hours: the one in 4 hours; the water hex never');
  assert.deepEqual(ids(at({maps:'gchart'},4)),['0.1','1.1'],'24 hours');
});

test('the third team: a team of its own when raised',()=>{
  const n={xu:{team:1},x3:{team:1},exp:{s:1,t0:0,t1:NOW+1e6},exp2:{s:2,t0:0,t1:NOW+1e6}};
  assert.ok(G.xpTeam3Open(n));assert.equal(G.expFree(n),3);
  n.exp3={s:3,t0:0,t1:NOW-1};assert.equal(G.expFree(n),0);assert.equal(G.expBackTeam(n,NOW),3);
  assert.equal(G.expFree({xu:{},x3:{team:1},exp:{s:1}}),0,'no second team, no third');
  assert.equal(G.XP_TEAM_F[3],'exp3');
});

test('achievements, the help and nothing on the map without the line',()=>{
  const ids=G.ACH.map(a=>a[1]);assert.ok(ids.includes('exp-kit3')&&ids.includes('exp-kit3-all'));
  const all=G.ACH.find(a=>a[1]==='exp-kit3-all'),gild=G.ACH.find(a=>a[1]==='exp-kit3');
  assert.equal(all[2],'p');assert.equal(gild[2],'g');
  assert.equal(all[6]({n:at(Object.fromEntries(G.XU3_KEYS.map(k=>[k,Object.keys(G.XU3[k].lines)[0]])),5)}),7);
  assert.equal(gild[6]({n:at({gear:'alpine'},4)}),0);assert.equal(gild[6]({n:at({gear:'alpine'},5)}),1);
  const h=G.HELP_EXT[0].body({});assert.match(h,/Tier III[\s\S]*gold bars[\s\S]*4 for the refit[\s\S]*1, 1, 2, 2 and 3[\s\S]*13 a track[\s\S]*42 from the outfitters[\s\S]*A third team[\s\S]*30 gold bars/);
  assert.equal(G.MAP_LAYERS.length,1);
});
