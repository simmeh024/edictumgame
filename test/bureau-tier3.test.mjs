// The bureau's tier III (2026-12-16): each department at gold II refits, once and for good, as one of two lines, and five
// more blocks follow, every price in gold bars as well as materials; purple III and gold III are a land credit each; the
// Station Chief's office once all six are refitted; and what the twelve lines do. The Bureau's section of the game and
// the tier III part run in a vm with the region's records stubbed, as in bureau.test and bureau-tier2.test; so do the
// covert operations' hooks it wraps, and the Assembly server's swayBureau.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import {assemblyEngine} from '../functions/assembly-engine.js';

const source=gameSource();
const section=(a,b)=>{const s=source.indexOf(a),e=source.indexOf(b,s);assert.ok(s>0&&e>s,'section '+a);return source.slice(s,e);};
const BLOCK=section('/* ───────── The Bureau:','\n/* ───────── round 9 (b): the Daily Dispatch');
const AGENTS=section('function agentsMax(','function spyParts(');
const ROLL=section('function cvRoll(','function cvAn(');
const KINDS=section('const CV_KINDS={','\n/* n.cvIn');
const COST=source.match(/function cvOpCost\(k,rv\)[^\n]+/)[0];
const LAST=section('function cvLastOp(','function cvRetal(');
const BP=section('function cvBpMs(','\n/* saved fields: n.cov');
const ODDS=section('function cvOdds(','function cvCabOf(');
const CRED=section('/* the bureau (2026-11-23), likewise: every purple and gold block','/* population marks');
const T3=section('/* ───────── the bureau, tier III (16 December 2026)','/* the test probe (test/bureau-tier3-page.mjs) */');
const HASH=source.match(/function hash\(str\)[^\n]+/)[0]+'\n'+source.match(/function rng\(seed\)[^\n]+/)[0];
const CIVIC=readFileSync(new URL('../functions/civic.js',import.meta.url),'utf8');
const DAY=864e5,H=3600e3,NOW=1_800_000_000_000,J=v=>JSON.parse(JSON.stringify(v));
const RES=['food','timber','iron','oil','goods'];

function bureau({nation={},world={},now=NOW}={}){
  const me='me',S={nation:{name:'Home',seed:'7',founded:now-30*DAY,...nation},mode:'multi',ibAg:''},out={toast:'',commits:0};
  const hooks={COMMIT_HOOKS:[],NORM_HOOKS:[],NOTIF_SOURCES:[]},HELP_EXT=[];
  const rareNow=(n,r)=>Math.max(0,((n&&n.au&&n.au.v)||0)+((n&&n._rare&&+n._rare[r])||0));
  const ctx=vm.createContext({...hooks,HELP_EXT,UNLOCKS:{},achDef(){},document:{addEventListener(){}},window:{},
    S,REG:{id:'meridian'},DAY,AGENT_MS:30*60e3,Date:{now:()=>now},Math,Object,Number,String,Array,Set,Map,JSON,
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),myId:()=>me,NPC_SET:new Set(),
    findNation:id=>id===me?{id,n:S.nation,me:true}:world[id]?{id,n:world[id]}:null,
    allNations:()=>[{id:me,n:S.nation,me:true},...Object.entries(world).map(([id,n])=>({id,n}))],cvIndex:()=>({all:[]}),cvDocs:()=>[[me,S.nation]],cvAgainst:()=>[],
    pol:n=>(n&&n.policies)||{},XU_MUL:[0.4,0.6,0.9,1.3,1.8],XU_H:[1,2,3,5,8],XU_COL:['grey','green','blue','purple','gold'],
    RES,GW_MAX:50,num0:v=>Number.isFinite(v)?v:0,stockLimit:(n,r,v)=>Math.min(v,400),
    applyEffects(){},cvBump(){},resName:r=>r,cvNameOfK:()=>'Covert operation',list:a=>a.join(', '),esc:v=>String(v),
    cap1:s=>s?s[0].toUpperCase()+s.slice(1):s,fmtDur:ms=>Math.round(ms/60000)+' min',fmtDate:t=>'day '+Math.floor(t/DAY),fmtTime:t=>'t'+t,dayTail:()=>'',rel:()=>'just now',
    BUILDINGS:{housing:{n:'Housing Estates'},diplo:{n:'Diplomata'},secpol:{n:'Secret Police Headquarters'},factory:{n:'Factory'}},PF:{fin:[0,0,'Finance Minister']},PF_KEYS:['fin'],
    paidClean:(p,max)=>{if(!p||!max)return null;const o={};for(const r in p)if(max[r])o[r]=Math.min(max[r],p[r]);return Object.keys(o).length?o:null;},
    bldSpy:()=>0,xpPill:t=>`<span class="xp-pill">${t}</span>`,cityList:n=>(n&&n.cities)||[],costText:c=>RES.filter(r=>c[r]).map(r=>c[r]+' '+r).join(', '),
    xuHave:(n,q)=>{for(const c of (n&&n.cities)||[])for(const b of c.b||[])if(q.k.includes(b.k))return {c,b};return null;},
    xuReqText:q=>'a '+q.k.join(' or '),cityLabel:()=>'Capital',dlReqBtn:()=>'',dlShortHTML:()=>'',
    stockNow:n=>Object.assign({food:0,timber:0,iron:0,oil:0,goods:0},(n&&n.stock)||{}),stockCap:n=>(n&&n.cap)||400,roundStock:s=>s,
    lacking:(c,st)=>RES.filter(r=>(c[r]||0)>(st[r]||0)).map(r=>`${(c[r]||0)-(st[r]||0)} ${r}`),
    rareNow,rareAdd(n,r,by){if(!n||!by)return;const o=n._rare||(n._rare={});o[r]=(+o[r]||0)+by;},
    xu3GoldShort(n,g){const h=rareNow(n,'gold');return g>0&&h+1e-9<g?Math.ceil(g-h):0;},xu3GoldTag:g=>`[${g} gold]`,xu3GoldShortHTML:()=>'',
    regMs:ms=>ms,clone:v=>JSON.parse(JSON.stringify(v)),commit(n){S.nation=n;out.commits++;},render(){},toast(t){out.toast=t;},
    economy:()=>({T:{byId:{}}}),dossierOf:()=>({b:1,rd:1,mx:6,dp:2,al:'',w:0}),dealsOf:()=>[],nameOf:id=>id,cvCabOf:()=>({}),asmState:()=>null,
    clsMax:()=>3});
  vm.runInContext(HASH+'\n'+ROLL+'\n'+KINDS+'\n'+COST+'\n'+LAST+'\n'+BP+'\n'+ODDS+'\n'+AGENTS+'\n'+BLOCK+'\n'+CRED+'\n'+T3+
    '\nthis.B={hash,BU,BU_KEYS,BU2,BU3,BU3_KEYS,BU3_GOLD,BU3_CHIEF,BU_CR_MAX,AG_XP,buLv,buCost,bu2Lv,bu3Line,bu3Lv,bb3,bu3All,bu3Cost,bu3Gold,bu3Hours,bu3Why,bu3Start,bu3LvText,bu3NowText,bu3DoneText,bu3JobName,bu3PaidGold,bu3Chief,bu3Appoint,buCancel,'+
    'buJobCost,buJobName,buSettle,buDoneText,buCredits,buGap,buGapWords,buRecruits,agentsMax,agRoster,agLv,agTopLv,agGain,agNameAt,agHeldUntil,cvNextAt,cvOpCost,cvOpExtra,cvOdds,cvSwayOdds,cvBpMs,cvBpUses,cvBlueOk,clsMax,'+
    'ibTurnChance,ibTurnExtra,ibUnturnable,ibFileDetail,ibBureauHTML,ibRosterHTML,buT3Def,cvFreeWords};',ctx);
  return {...ctx.B,S,hooks,HELP_EXT,out,world};
}
const G=bureau();
/* gold II in every department (each refitted as its first tier II line), then the tier III lines given with b blocks */
const L2=k=>Object.keys(G.BU2[k].lines)[0];
const at=(lines={},b=0,extra={})=>{const bu={},bln={},bu2={};for(const k of G.BU_KEYS){bu[k]=5;bln[k]=L2(k);bu2[k]=5;}const bu3={};for(const k of Object.keys(lines))if(b)bu3[k]=b;return {bu,bln,bu2,bl3:{...lines},bu3,...extra};};
const one=(k,ln,b,extra)=>at({[k]:ln},b,extra);
const city=(...ks)=>[{c:1,b:ks.map(k=>({k,s:0,d:1}))}];
const all3=b=>at(Object.fromEntries(G.BU3_KEYS.map(k=>[k,Object.keys(G.BU3[k].lines)[0]])),b);

test('every department has a tier III of two lines, each named once, with words for every block',()=>{
  assert.deepEqual(J(G.BU3_KEYS),J(G.BU_KEYS));
  const names=new Set(Object.values(G.BU2).flatMap(T=>[T.n,...Object.values(T.lines).map(l=>l.n)]));let n=0;
  for(const k of G.BU3_KEYS){const T=G.BU3[k];assert.ok(T.n&&!names.has(T.n),T.n);names.add(T.n);assert.equal(Object.keys(T.lines).length,2,k+' has two lines');
    for(const [ln,L] of Object.entries(T.lines)){n++;assert.match(ln,/^[a-z]{2,8}$/);assert.ok(!names.has(L.n),L.n);names.add(L.n);assert.match(L.s,/\.$/);assert.doesNotMatch(L.s,/[—–]/,'no dashes');
      for(let i=0;i<5;i++)assert.ok(G.bu3LvText(k,ln,i).length>5,`${L.n} ${i}`);for(let b=1;b<=5;b++)assert.match(G.bu3NowText(k,ln,b),/\.$/);}}
  assert.equal(n,12);
});

test('the prices: gold bars on everything, the refit ten times the base, each block six times its tier I block',()=>{
  let gold=0;
  for(const k of G.BU_KEYS){
    const base=G.BU[k].base,rf=G.bu3Cost(k,-1);for(const r in base)assert.equal(rf[r],base[r]*10,`${k} refit ${r}`);
    assert.equal(G.bu3Gold(k,-1),4);assert.equal(G.bu3Hours(k,-1),18);gold+=4;
    for(let i=0;i<5;i++){const a=G.buCost(k,i),c=G.bu3Cost(k,i);for(const r in a)assert.equal(c[r],6*a[r],`${k} ${i} ${r}`);assert.equal(G.bu3Hours(k,i),[2,4,6,10,16][i]);gold+=G.bu3Gold(k,i);}
  }
  assert.deepEqual(J(G.BU3_GOLD),[1,1,2,2,3]);assert.equal(gold,78,'13 a department, 78 in all');
  assert.deepEqual(J(G.bu3Cost('safe',-1)),{timber:400,goods:200});assert.deepEqual(J(G.bu3Cost('safe',4)),{timber:432,goods:216});
  assert.deepEqual(J(G.bu3Cost('chief',0)),{goods:300,food:150});assert.equal(G.bu3Gold('chief',0),30);assert.equal(G.bu3Hours('chief',0),24);
  assert.deepEqual(J(G.buJobCost({k:'safe',u:0,x:3,ln:'sleep'})),J(G.bu3Cost('safe',-1)));assert.deepEqual(J(G.buJobCost({k:'safe',u:3,x:3})),J(G.bu3Cost('safe',2)));
  assert.equal(G.bu3PaidGold({k:'safe',u:5,x:3,g:99}),3,'never more than the price');assert.equal(G.bu3PaidGold({k:'chief',u:1,x:3,g:30}),30);
});

test('a land credit for purple III and gold III: 36 in all',()=>{
  assert.equal(G.BU_CR_MAX,36);
  assert.equal(G.buCredits(all3(0)),24);assert.equal(G.buCredits(one('safe','sleep',3)),24);assert.equal(G.buCredits(one('safe','sleep',4)),25);
  assert.equal(G.buCredits(all3(5)),36);
  assert.equal(G.buCredits({...at(),bu3:{safe:5}}),24,'tier III blocks without a line count nothing');
  assert.equal(G.buCredits(one('safe','sleep',3,{buw:{k:'safe',u:4,x:3,s:NOW-2,d:Date.now()-1}})),25,'a block whose time is up counts');
});

test('training: a refit writes the line, a block its count, the office its flag; loading keeps them',()=>{
  const n=one('safe','',0,{bl3:{},buw:{k:'safe',u:0,x:3,ln:'front',s:NOW-2*H,d:NOW-1,g:4}});
  assert.equal(G.bu3Line(n,'safe',NOW),'front');assert.equal(G.buLv(n,'safe',NOW),5,'a tier III job is no tier I block');
  G.buSettle(n,NOW);assert.equal(n.bl3.safe,'front');assert.equal(n.buw,undefined);assert.deepEqual(J(n.bul),{k:'safe',u:0,t:NOW-1,x:3,ln:'front'});
  n.buw={k:'safe',u:1,x:3,s:NOW-2*H,d:NOW-1};G.buSettle(n,NOW);assert.equal(n.bu3.safe,1);assert.equal(n.bu2.safe,5);assert.equal(G.bb3(n,'safe','front'),1);assert.equal(G.bb3(n,'safe','sleep'),0);
  n.buw={k:'chief',u:1,x:3,s:NOW-2*H,d:NOW-1};G.buSettle(n,NOW);assert.equal(n.bu3.chief,1);assert.equal(G.bu3Lv(n,'chief'),1);
  assert.match(G.buJobName({k:'safe',u:0,x:3,ln:'sleep'},at()),/refit of Bolt-holes as Sleeper Cells/);
  assert.match(G.buJobName({k:'safe',u:4,x:3},n),/Front Companies, purple III/);assert.equal(G.buJobName({k:'chief',u:1,x:3}),'the Station Chief’s office');
  assert.match(G.buDoneText(n,{k:'safe',u:4,x:3}),/Front Companies, purple III.*land credit/);assert.match(G.buDoneText(n,{k:'chief',u:1,x:3}),/Station Chief’s office/);
  const load=d=>{const o={};for(const h of G.hooks.NORM_HOOKS)h(o,d);return o;};
  const m=load({...at(),bl3:{safe:'sleep',forge:'nope'},bu3:{safe:9,school:2,chief:1},bch:{i:2,g:1,t:NOW},buw:{k:'safe',u:2,x:3,s:NOW,d:NOW+3*H,g:7,p:{timber:99999}},bul:{k:'chief',u:1,x:3,t:NOW}});
  assert.deepEqual(J(m.bl3),{safe:'sleep'});assert.deepEqual(J(m.bu3),{safe:5,chief:1});assert.deepEqual(J(m.bch),{i:2,g:1,t:NOW});
  assert.deepEqual(J(m.buw),{k:'safe',u:2,s:NOW,d:NOW+3*H,x:3,p:{timber:G.bu3Cost('safe',1).timber},g:1},'the bars paid, never more than the price');
  assert.deepEqual(J(m.bul),{k:'chief',u:1,t:NOW,x:3});
  assert.deepEqual(J(load({buw:{k:'chief',u:1,x:3,s:NOW,d:NOW+24*H,g:30}}).buw),{k:'chief',u:1,s:NOW,d:NOW+24*H,x:3,g:30});
  assert.equal(load({buw:{k:'safe',u:0,x:3,ln:'bogus',s:NOW,d:NOW+1}}).buw,undefined);assert.equal(load({bch:{i:10,t:NOW}}).bch,undefined,'a defector is never chief');
  const ag=load({agd:[{i:10,g:2,by:'rival',nm:'Heron',sp:'f',x:30,u:NOW+DAY,t:NOW-DAY},{i:10,g:3,by:'x',nm:'Heron',sp:'f',u:NOW+DAY,t:NOW},{i:11,by:'x',nm:'Nobody',sp:'f',u:NOW+DAY,t:NOW},{i:12,by:'x',nm:'Heron',sp:'f',u:NOW+DAY,t:NOW},{i:11,by:'x',nm:'Owl',sp:'s',u:NOW+30*DAY,t:NOW}]}).agd;
  assert.deepEqual(J(ag),[{i:10,g:2,by:'rival',nm:'Heron',sp:'f',x:30,u:NOW+DAY,t:NOW-DAY}],'one a slot, a real codename, at most seven days');
});

test('starting a job: it needs tier II at gold, the Secret Police, the room and the gold; it takes both, and cancelling gives both back',()=>{
  const B=bureau({nation:{...at(),cities:city('housing'),stock:{timber:400,goods:400,food:400,iron:400},au:{v:10}}});
  assert.match(B.bu3Why(B.S.nation,'safe',NOW),/Secret Police Headquarters|secpol/);
  B.S.nation.cities=city('secpol');assert.equal(B.bu3Why(B.S.nation,'safe',NOW),'');
  assert.equal(B.bu3Why({...B.S.nation,bu2:{...B.S.nation.bu2,safe:4}},'safe',NOW),'Fit all five tier II blocks first.');
  assert.match(B.bu3Why({...B.S.nation,au:{v:3}},'safe',NOW),/You need 1 gold bar more/);
  assert.match(B.bu3Why(B.S.nation,'cover',NOW),/more than your stockpile holds \(400\)\. A Warehouse/,'the Consular Service’s refit takes 450 goods');
  assert.equal(B.bu3Why({...B.S.nation,cap:800,stock:{goods:500,food:500}},'cover',NOW),'');
  assert.match(B.bu3Why(B.S.nation,'chief',NOW),/Refit every department to tier III first: 6 still to go/);
  B.bu3Start('safe','sleep');const w=B.S.nation.buw;
  assert.deepEqual(J(w),{k:'safe',u:0,s:NOW,d:NOW+18*H,p:{timber:400,goods:200},x:3,g:4,ln:'sleep'});
  assert.equal(B.S.nation.stock.timber,0);assert.equal(B.S.nation._rare.gold,-4);assert.match(B.out.toast,/refitting Bolt-holes as Sleeper Cells, tier III\. It took 4 gold bars/);
  B.buCancel();assert.equal(B.S.nation.buw,undefined);assert.equal(B.S.nation.stock.timber,400);assert.equal(B.S.nation._rare.gold,0);assert.match(B.out.toast,/its 4 gold bars are back too/);
});

test('Sleeper Cells: a shorter wait, and at gold III a second operation waits ready',()=>{
  const g0=G.buGap(at());assert.equal(G.buGap(one('safe','sleep',2)),g0-30*60e3);assert.equal(G.buGapWords(one('safe','sleep',1)),'3 hours 55 minutes','5 hours, less Bolt-holes’ 50 minutes and 15');
  const gap=G.buGap(one('safe','sleep',5)),cov=t=>t.map((x,i)=>({id:'o'+i,t:x}));
  assert.equal(G.cvNextAt(one('safe','sleep',4,{cov:cov([NOW-60e3])}),NOW),NOW-60e3+G.buGap(one('safe','sleep',4)),'below gold: one at a time');
  assert.ok(G.cvNextAt(one('safe','sleep',5,{cov:cov([NOW-60e3])}),NOW)<=NOW,'one in hand after an operation');
  const nx=G.cvNextAt(one('safe','sleep',5,{cov:cov([NOW-2*60e3,NOW-60e3])}),NOW);assert.ok(nx>NOW&&nx<=NOW-2*60e3+gap,'two back to back: the next when the first refills');
  assert.ok(G.cvNextAt(one('safe','sleep',5,{cov:cov([NOW-3*gap,NOW-2*gap+1,NOW-60e3])}),NOW)<=NOW,'spaced out: the bank refills');
});

test('Front Companies: cheaper operations, and one a day free at gold III',()=>{
  const B=bureau({nation:one('safe','front',2)});const base=bureau().cvOpCost('s',false);
  for(const r in base)assert.equal(B.cvOpCost('s',false)[r],Math.max(1,Math.round(base[r]*0.84)));
  const C=bureau({nation:one('safe','front',5)});assert.deepEqual(J(C.cvOpCost('s',false)),{});assert.match(C.cvFreeWords(),/front companies pay/);
  const op={id:'abc',k:'s',t:NOW},n={...C.S.nation};C.cvOpExtra(n,C.S.nation,op,{ok:true,ex:false},null,NOW,'Magpie');assert.equal(op.fr,1);
  const D=bureau({nation:one('safe','front',5,{cov:[{id:'x',k:'s',t:NOW-H,fr:1}]})});assert.ok(Object.keys(D.cvOpCost('s',false)).length>0,'the day’s free one is used');
  assert.ok(Object.keys(bureau({nation:one('safe','front',5,{cov:[{id:'x',k:'s',t:NOW-DAY-1,fr:1}]})}).cvOpCost('s',false)).length===0,'a day later, free again');
});

test('Legends: levels 6 and 7, and more experience a mission',()=>{
  assert.deepEqual(J(G.AG_XP),[0,3,8,15,25,40,60]);
  assert.equal(G.agLv(999,at()),5);assert.equal(G.agLv(999,one('school','legend',1)),6);assert.equal(G.agLv(59,one('school','legend',4)),6);assert.equal(G.agLv(60,one('school','legend',4)),7);
  assert.equal(G.agTopLv(7),5,'a number is no record');
  const R=G.agRoster({seed:'7',ag:[{i:0,x:70}],...one('school','legend',5)});assert.equal(R[0].lv,7);
  const a={...R[1]},b={...R[1]};G.agGain(at(),a,true);G.agGain(one('school','legend',5),b,true);assert.equal(b.x-a.x,3,'green, blue and gold III');
});

test('the odds: Cross-Training, the Station Chief, the target’s Cipher Room and Field Network',()=>{
  const B=bureau({world:{tg:{name:'Rival',...one('listen','cipher',2)},fd:{name:'Fort',seed:'9',ag:[{i:0,h:1},{i:1,h:1}],...one('recruit','field',4)}}});
  const me=one('school','cross',3,{seed:'7',bu3:{school:3,chief:1},bch:{i:1,g:0,t:NOW}}),R=B.agRoster(me),scout=R.find(a=>a.sp==='s'),forger=R.find(a=>a.sp==='f');
  const x={id:'tg',n:B.world.tg},lbl=(r,l)=>(r.ps.find(p=>p[0].includes(l))||[])[1]||0;
  assert.equal(lbl(B.cvOdds(me,x,'s',false,{ag:scout,now:NOW}),'cross-training'),3);assert.equal(lbl(B.cvOdds(me,x,'s',false,{ag:forger,now:NOW}),'cross-training'),0,'a specialist has its +6 already');
  assert.equal(lbl(B.cvOdds(one('school','cross',5,{seed:'7'}),x,'s',false,{ag:scout,now:NOW}),'cross-training'),6);
  const chief=R.find(a=>a.i===1),other=R.find(a=>a.i===0);assert.equal(lbl(B.cvOdds(me,x,'d',false,{ag:chief,now:NOW}),'station chief'),4);assert.equal(lbl(B.cvOdds(me,x,'d',false,{ag:other,now:NOW}),'station chief'),0);
  const g0=B.cvOdds(at({},0,{seed:'7'}),x,'g',false,{now:NOW});assert.equal(lbl(g0,'cipher'),-6);assert.equal(lbl(B.cvOdds(at({},0,{seed:'7'}),x,'s',false,{now:NOW}),'cipher'),0,'only gathering intelligence');
  const p0=B.cvOdds(at({},0,{seed:'7'}),{id:'tg',n:{name:'Plain',...at()}},'g',false,{now:NOW});assert.equal(g0.p,p0.p-6,'the chance worked out again');
  const f=B.cvOdds(at({},0,{seed:'7'}),{id:'fd',n:B.world.fd},'s',false,{now:NOW});assert.equal(lbl(f,'field network'),-6);assert.equal((f.px.find(p=>p[0].includes('field network'))||[])[1],6,'purple III: 3 better each, two on home duty');
  assert.equal(B.clsMax(one('listen','cipher',2)),3);assert.equal(B.clsMax(one('listen','cipher',3)),4);assert.equal(B.clsMax(one('listen','cipher',5)),5);
});

test('Field Network and Defectors’ Desk: more agents, likelier turning, and a defector on the roster',()=>{
  assert.equal(G.buRecruits(one('recruit','field',2))-G.buRecruits(at()),0);assert.equal(G.buRecruits(one('recruit','field',3))-G.buRecruits(at()),1);assert.equal(G.agentsMax(one('recruit','field',5))-G.agentsMax(at()),2);
  assert.equal(G.ibTurnChance(one('recruit','defect',3))-G.ibTurnChance(at()),12);assert.ok(G.ibTurnChance(one('recruit','defect',5,{policies:{counterIntel:1}}))<=90);
  const B=bureau({nation:{seed:'7',...one('recruit','defect',5)},world:{rival:{name:'Rival',seed:'3',ag:[{i:1,x:30}]}}});
  const e={by:'rival',bn:'Rival',op:{ai:1,t:NOW}},n=B.S.nation,s=B.ibTurnExtra(n,e,NOW),nm=B.agNameAt(B.world.rival,1,0);
  assert.match(s,new RegExp(`${nm} also works for you for seven days`));assert.equal(n.agd.length,1);assert.equal(n.agd[0].i,10);assert.equal(n.agd[0].x,30);assert.equal(n.agd[0].u,NOW+7*DAY);
  const R=B.agRoster(n),d=R.find(a=>a.i===10);assert.ok(d&&d.df===1&&d.nm===nm&&d.lv===5,'at its own level');assert.equal(B.agNameAt(n,10,d.g),nm,'its codename wherever its slot is read');
  assert.equal(bureau({nation:{seed:'7',...one('recruit','defect',4)},world:{rival:{name:'Rival',seed:'3'}}}).ibTurnExtra({seed:'7'},e,NOW),'','only at gold III');
  B.ibTurnExtra(n,e,NOW);B.ibTurnExtra(n,e,NOW);assert.deepEqual(J(n.agd.map(a=>a.i).sort()),[10,11],'two slots; a third takes the one leaving soonest');
  assert.equal(B.agRoster({...n,agd:n.agd.map(a=>({...a,u:NOW-1}))}).filter(a=>a.df).length,0,'gone after seven days');
});

test('Consular Service: Honorary Consuls and the chief on a sway; Diplomatic Immunity sends agents home and keeps them from being turned',()=>{
  const a={lv:5,sp:'s'};
  assert.equal(G.cvSwayOdds(at(),a).b,8);assert.equal(G.cvSwayOdds(one('cover','consul',5),a).b,18);assert.equal(G.cvSwayOdds(one('school','cross',5),a).b,14,'Cross-Training stays inside 14');
  assert.equal(G.cvSwayOdds(one('cover','consul',5),{lv:7,sp:'c'}).b,24,'14, and the consuls’ 10 above it');
  const B=bureau({nation:{seed:'7',...one('cover','immune',5)},world:{spy:{name:'Spy',...one('cover','immune',5)},plain:{name:'Plain',...at()}}});
  assert.equal(B.ibUnturnable('spy'),true);assert.equal(B.ibUnturnable('plain'),false);
  assert.equal(B.agHeldUntil({},{t:NOW,k:'s',im:1},'me'),NOW,'straight home');
  let hit=null,miss=null;for(let i=0;i<400&&(!hit||!miss);i++){const id='op'+i;if(B.hash(id+':imm')%100<50)hit=hit||id;else miss=miss||id;}
  const o1={id:hit,k:'s',t:NOW},o2={id:miss,k:'s',t:NOW};B.cvOpExtra({},B.S.nation,o1,{ok:false,ex:true},null,NOW,'Magpie');B.cvOpExtra({},B.S.nation,o2,{ok:false,ex:true},null,NOW,'Magpie');
  assert.equal(o1.im,1);assert.equal(o2.im,undefined);
});

test('Shadow Mint: Gilders skim a gold bar off an unseen counterfeit; the Plan Room keeps plans longer and twice at gold III',()=>{
  const B=bureau({nation:one('forge','gild',5)});let hit=null;for(let i=0;i<400&&!hit;i++){const id='c'+i;if(B.hash(id+':gild')%100<40)hit=id;}
  const n={},op={id:hit,k:'c',t:NOW};const s=B.cvOpExtra(n,B.S.nation,op,{ok:true,ex:false},null,NOW,'Magpie');assert.equal(op.au,1);assert.equal(n._rare.gold,1);assert.match(s,/gold bar/);
  const op2={id:hit,k:'c',t:NOW};B.cvOpExtra({},B.S.nation,op2,{ok:true,ex:true},null,NOW,'Magpie');assert.equal(op2.au,undefined,'not when it was seen');
  assert.equal(G.cvBpMs(at()),7*DAY);assert.equal(G.cvBpMs(one('forge','plan',5)),12*DAY);assert.equal(G.cvBpUses(one('forge','plan',4)),1);assert.equal(G.cvBpUses(one('forge','plan',5)),2);
  assert.match(source,/cvBpBuilt\(n,o\)>=uses/,'a plan is spent once it has built its count');
});

test('the Station Chief: once all six are refitted; one agent, not a defector, the post changing hands once a week',()=>{
  const n={...all3(5),seed:'7',cities:city('secpol'),stock:{goods:400,food:400},au:{v:40}};const B=bureau({nation:n});
  assert.equal(B.bu3Why(B.S.nation,'chief',NOW),'');B.bu3Start('chief');assert.equal(B.S.nation.buw.k,'chief');assert.equal(B.S.nation.buw.g,30);
  B.S.nation.buw.d=NOW-1;B.buSettle(B.S.nation,NOW);assert.equal(B.S.nation.bu3.chief,1);
  B.bu3Appoint(2);assert.equal(B.S.nation.bch.i,2);assert.equal(B.bu3Chief(B.S.nation,NOW).i,2);
  B.bu3Appoint(0);assert.equal(B.S.nation.bch.i,2,'not twice in a week');assert.match(B.out.toast,/once a week/);
  const later=bureau({nation:{...B.S.nation},now:NOW+8*DAY});later.bu3Appoint(0);assert.equal(later.S.nation.bch.i,0);
});

test('the panel: a department at gold II offers tier III; the count, the office, and How to play',()=>{
  const B=bureau({nation:{...at(),seed:'7',cities:city('secpol'),stock:{timber:400,goods:400},au:{v:10}}});
  const h=B.ibBureauHTML(B.S.nation,NOW);
  assert.match(h,/Tier III: Sleeper Network · 400 timber, 200 goods \+ \[4 gold\] · 18 h · five more blocks follow/);
  assert.match(h,/data-act="ib-refit3" data-k="safe"/);assert.match(h,/go on to tier III, for gold bars/);assert.match(h,/Needs every department refitted to tier III: 0 of 6/);
  const h3=B.ibBureauHTML({...all3(2),seed:'7',cities:city('secpol')},NOW);assert.match(h3,/ · 12 tier III/);assert.match(h3,/Sleeper Cells <span class="tier-b tier-b3"/);assert.match(h3,/Blue III: the next operation 45 minutes sooner/);
  const help=B.HELP_EXT.find(x=>x.k==='bureau').body({});
  assert.match(help,/<b>Tier III\.<\/b>.*<b>Land credits\.<\/b>/s);assert.match(help,/Safe houses becomes the Sleeper Network \(Sleeper Cells or Front Companies\)/);
});

test('the Assembly: Honorary Consuls raise the sway’s cap and reach a third computer nation; the server reads the record',()=>{
  const code=CIVIC.slice(CIVIC.indexOf('export function swayBureau('),CIVIC.indexOf('/* one nation\'s Assembly record.')).replace(/export /g,'');
  const S=vm.runInNewContext(code+';({swayBureau,swayExtra})',{Math,Number});
  assert.deepEqual(J(S.swayBureau({},NOW)),{c:0,chief:false});
  assert.deepEqual(J(S.swayBureau({bl3:{cover:'consul'},bu3:{cover:4,chief:1}},NOW)),{c:4,chief:true});
  assert.deepEqual(J(S.swayBureau({bl3:{cover:'immune'},bu3:{cover:5}},NOW)),{c:0,chief:false},'the other line');
  assert.deepEqual(J(S.swayBureau({bl3:{cover:'consul'},bu3:{cover:4},buw:{k:'cover',u:5,x:3,d:NOW-1}},NOW)),{c:5,chief:false},'a block whose time is up');
  assert.deepEqual(J(S.swayExtra({c:5,chief:true})),{b:14,k:3});assert.deepEqual(J(S.swayExtra({c:2,chief:false})),{b:4,k:2});assert.deepEqual(J(S.swayExtra(undefined)),{b:0,k:2});
  assert.match(CIVIC,/const sx = swayExtra\(mine && mine\.sx\);/);assert.match(CIVIC,/Math\.min\(14 \+ sx\.b, d\.bonus\)/);assert.match(CIVIC,/swayPick\(st\.cur, ctx\.c, now, d\.vote, sx\.k\)/);
  const now=Date.now(),rec={id:'a',n:{name:'a',reg:'meridian',founded:now-3*DAY,civicAt:now-2*DAY,s:{civil:50,econ:50,pol:50},asm:{r:'meridian',e:[],s:[],v:[]}}};
  const E=assemblyEngine('meridian',[rec]),c=E.cycle(now),L={c,k:'res-sway3',ti:'A resolution',cat:'trade',g:0,by:'a',lt:now},T0=E.t0(c);
  for(const v of [1,-1]){const two=E.swayPick(L,c,T0,v),three=E.swayPick(L,c,T0,v,3);assert.ok(two.length<=2&&three.length<=3);assert.deepEqual(three.slice(0,two.length),two,'the nearest first, then a third');}
  assert.match(source,/for\(const id of w\.np\.slice\(0,3\)\)/,'the count takes three');assert.match(source,/np:\(Array\.isArray\(w\.np\)\?w\.np:\[\]\)\.slice\(0,3\)/,'the client keeps three');
});
