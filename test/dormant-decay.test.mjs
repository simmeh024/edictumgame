// Dormant decay (2026-11-29, game/edictum.html "dormant decay" and the dormant section's FADE; functions/fade-rules.js):
// the clock and its stages, the soft start, the game's numbers equal to the server's, the order a fading nation's land
// lapses in and when, the neighbours' first pick, no man's land at half price, taking over a hex without a war, when cities
// break away, what a founder's first save after coming back drops, the referee's checks and the warning letters.
// Run with: npm run test:fx
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FADE as SFADE, DAY, fadeClock as sClock, fadeStage as sStage, revoltShift, revoltsDue, dormSince as sSince, warnDue, revoltTitle, revoltFlag} from '../functions/fade-rules.js';
import {fadeLetter} from '../functions/mail-core.js';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const code=source.slice(source.indexOf('<script>')+8,source.lastIndexOf('</script>'));
const cut=(a,b)=>{const i=code.indexOf(a);assert.ok(i>=0,'found '+a.slice(0,40));const j=code.indexOf(b,i+a.length);assert.ok(j>i,'found the end of '+a.slice(0,40));return code.slice(i,j);};
const CORE=cut('/* Dormant decay (29 November 2026): a nation now fades','function dormSift(');
/* to its own probe, its last line: later sections (party names) come after it */
const SEC=cut('/* ───────── dormant decay (29 November 2026)',"if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.FADE=");
const AWAY=cut('function awayOf(n){','/* the moment d of edict time after t');
const EPOCH=SFADE.epoch,J=v=>JSON.parse(JSON.stringify(v));

/* the core block and the section on a small grid (W×H, axial), with the rest of the game stubbed */
function load(now,over={}){
  const W=40,H=24,N=W*H,nbr=new Int32Array(N*6).fill(-1),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
  for(let r=0;r<H;r++)for(let q=0;q<W;q++)dirs.forEach(([dq,dr],d)=>{const x=q+dq,y=r+dr;if(x>=0&&x<W&&y>=0&&y<H)nbr[(r*W+q)*6+d]=y*W+x;});
  const ax=c=>[c%W,Math.floor(c/W)],hexDist=(a,b)=>{const [q1,r1]=ax(a),[q2,r2]=ax(b),dq=q1-q2,dr=r1-r2;return (Math.abs(dq)+Math.abs(dr)+Math.abs(dq+dr))/2;};
  const stub=()=>{},id=f=>f;
  const ctx={Math,Object,Number,String,Array,Set,Map,WeakMap,JSON,Promise,isFinite,console,setTimeout:stub,
    Date:class extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}static UTC(...a){return Date.UTC(...a);}},
    DAY,MAP:{N,nbr,T:new Uint8Array(N).fill(2),cx:new Float64Array(N),cy:new Float64Array(N)},hexDist,cellOf:l=>l&&Number.isInteger(l.r)?l.r*W+l.c:-1,
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),num0:v=>Number(v)||0,esc:s=>String(s),hash:s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h;},
    clone:v=>JSON.parse(JSON.stringify(v)),CORE_HEXES:16,ppN:v=>Math.round(v*1e4)/1e4,
    ppLose:(n,p)=>{const cut=Math.min(p,0.2*n.pop);n.pop-=cut;return cut;},ppRampAdd:(n,p,t,k,c,f)=>{(n.ppr=n.ppr||[]).push({p,k,c,f});return {p};},popNow:n=>n.pop,cpFmt:v=>v+'M',
    S:{nation:null,uid:'me',mode:'world',world:{}},OBS:false,PV:false,myId:()=>'me',REG:{id:'meridian'},
    DORM:{w:{},waking:false},FC:{docs:new Map(),ready:true,busy:''},fcFreeAt:()=>false,fcAsk:async()=>null,fcNear:()=>0,PP_NEAR:6,
    territory:()=>null,cityState:()=>({all:[],byCell:new Map()}),landCredits:()=>3,gsCapAt:()=>28,findNation:()=>null,docOf:id=>ctx.S.world[id]||null,hidDoc:()=>null,
    nameOf:id=>'N:'+id,awayWhen:t=>'@'+t,fmtDate:t=>'#'+t,fullName:n=>'The '+n.name,list:a=>a.join(', '),toast:stub,render:stub,go:stub,updateMapPanel:stub,redrawMaps:stub,passForget:stub,
    passGet:(q,k,make)=>make(),flagNorm:f=>f,landName:()=>'Land',placePhrase:()=>'here',refSig:()=>null,refK:()=>'',REF:{ok:new Map()},dedupeConq:a=>a,
    claimOk:()=>true,claimsUsed:(n,T,i)=>T.claimUsed[i],mpClaimSequence:(T,cells)=>({cells:cells.slice(),blocked:[],cost:cells.length}),
    COMMIT_HOOKS:[],NORM_HOOKS:[],fcNorm:(id,d)=>({id,...d}),connect:async()=>{},tick:stub,commit:n=>{ctx.saved=n;},dormWake:()=>true,wakeFence:()=>0,
    VIEWS_EXT:{},mainView:()=>'',extView:()=>'',document:{addEventListener:stub},logLine:()=>'',ST_LOG:{},pairWar:()=>({war:false}),declareWar:stub,
    MAP_TERR_COL:[],MAP_LAYERS:[],MAP_TIP:[],MAP_PANEL:[],rgnOverview:()=>'',hnLine:()=>'',NATION_SECTIONS:[],nvTag:(t,f)=>f,NOTIF_SOURCES:[],HAP_SOURCES:[],DISPATCH_SOURCES:[],HELP_EXT:[],
    ADM_ICONS:{},NAV_SVG:()=>'',ADM_VIEWS:[],shell:()=>'',window:{},allNations:()=>[],nationLink:()=>'',ppOrigin:()=>({}),dormList:()=>[],dozeAt:()=>Infinity,
    NPC_SET:new Set(),MAP_FONT:'x',HEX_W:17,HEX_R:10,...over};
  ctx.globalThis=ctx;vm.createContext(ctx);
  vm.runInContext((AWAY+CORE+SEC).replace(/^const /gm,'var ').replace(/^let /gm,'var ')+'\nthis.X={FADE,FH,FADE_ID,fadeClock,fadeStage,isDormant,dozeAt:dozeAt,dormSince,fadeSumAsleep,fadeOrder,fadePlan,fadeDibs,fadeNbrs,fadeNmlFor,fadeLpOk,fadeHalfOf,fadeTakeOf,fadeTakeWhy,fadeShift,fadeRevoltsDue,fadeNextCity,fadeBack,fadeReclaim,claimsUsed,mpClaimSequence,COMMIT_HOOKS,NORM_HOOKS,pairWar};',ctx);
  return {ctx,X:ctx.X,W,N,cell:(q,r)=>r*W+q,hexDist};
}
const at=days=>EPOCH+days*DAY;

test('the game keeps the server’s numbers, and the rules the owner asked for: 50 days (8 December 2026, was 100), land from 25, cities from 35',()=>{
  const {X}=load(at(10));
  assert.deepEqual(J(X.FADE),J(SFADE),'game/edictum.html FADE equals functions/fade-rules.js FADE');
  assert.equal(SFADE.dormant,50);assert.equal(SFADE.neglect,25);assert.equal(SFADE.unrest,35);assert.equal(SFADE.quiet,14);assert.equal(SFADE.driveBy,30);assert.equal(SFADE.played,3);
  assert.deepEqual(SFADE.warn,[21,30,45]);assert.equal(SFADE.dibs,2);assert.equal(SFADE.reclaim,7);assert.equal(SFADE.gw,30);assert.equal(SFADE.revoltGap,5);assert.equal(SFADE.shift,7);
  assert.equal(SFADE.old,250);assert.equal(SFADE.epoch,Date.UTC(2026,10,30));
  /* the stages in order, and the first revolt, however happy or harsh the nation, after Neglected and before Dormant */
  assert.ok(SFADE.quiet<SFADE.neglect&&SFADE.neglect<SFADE.unrest&&SFADE.unrest<SFADE.dormant&&SFADE.dormant<SFADE.old);
  assert.ok(SFADE.unrest-SFADE.shift>SFADE.neglect&&SFADE.unrest+SFADE.shift<SFADE.dormant);
  /* each letter before the stage it warns of: the land, the cities, the long sleep */
  assert.ok(SFADE.warn[0]<SFADE.neglect&&SFADE.warn[1]<SFADE.unrest&&SFADE.warn[2]<SFADE.dormant&&SFADE.warn[1]>SFADE.neglect&&SFADE.warn[2]>SFADE.unrest);
  /* the first of each stage, counted from the epoch: Neglected on Christmas Day, Unrest on 4 January, Dormant on 19 January */
  const iso=d=>new Date(Date.UTC(2026,10,30)+d*DAY).toISOString().slice(0,10);
  assert.deepEqual([SFADE.neglect,SFADE.unrest,SFADE.dormant].map(iso),['2026-12-25','2027-01-04','2027-01-19']);
});

test('the clock: soft start from the epoch, the old 250 days where sooner, a holiday stops it, a hold counts as seen',()=>{
  const founded=at(-300),rec={founded};
  /* idle 120 days before the rules came in: dormant 50 days after the epoch, not at once */
  let c=sClock(rec,at(-120),0,at(10));assert.equal(Math.round(c.real),130);assert.equal(Math.round(c.d),10);assert.equal(sStage(c,at(10)),'quiet');
  assert.equal(c.dz,at(50),'the soft start: fifty days from the epoch');
  /* idle 220 days before: the old 250 days come first */
  c=sClock(rec,at(-220),0,at(10));assert.equal(c.dz,at(30));assert.equal(sStage(sClock(rec,at(-220),0,at(29)),at(29)),'neglect');assert.equal(sStage(sClock(rec,at(-220),0,at(31)),at(31)),'dormant');
  /* after the epoch: Quiet 14, Neglected 25, Unrest 35, Dormant 50 */
  const t0=at(5);for(const [d,st] of [[13,'active'],[15,'quiet'],[24,'quiet'],[26,'neglect'],[34,'neglect'],[36,'unrest'],[49,'unrest'],[50,'dormant']])assert.equal(sStage(sClock(rec,t0,0,t0+d*DAY),t0+d*DAY),st,d+' days');
  /* a holiday of 20 days pushes everything by 20 days */
  c=sClock({founded,away:{a:t0,b:t0+20*DAY}},t0,0,t0+40*DAY);assert.equal(Math.round(c.d),20);assert.equal(sStage(c,t0+40*DAY),'quiet');assert.equal(c.dz,t0+70*DAY);
  /* a hold: seen until it ends, then the clock starts again */
  c=sClock(rec,t0,t0+60*DAY,t0+50*DAY);assert.ok(c.held);assert.equal(sStage(c,t0+50*DAY),'active');
  c=sClock(rec,t0,t0+60*DAY,t0+90*DAY);assert.ok(!c.held);assert.equal(Math.round(c.d),30);assert.equal(sStage(c,t0+90*DAY),'neglect');
  /* played on fewer than 3 days: dormant after 30 */
  c=sClock({founded:t0-DAY},t0,0,t0+31*DAY);assert.ok(c.drive);assert.equal(sStage(c,t0+31*DAY),'dormant');
  c=sClock({founded:t0-DAY,dorm:[{a:1,b:2}]},t0,0,t0+31*DAY);assert.ok(!c.drive,'a nation that slept and woke is no drive-by');
  /* before the epoch nothing happens */
  c=sClock(rec,at(-40),0,at(-1));assert.equal(c.d,0);assert.equal(sStage(c,at(-1)),'quiet');
});

test('the game’s clock and stages agree with the server’s, holds and summaries included',()=>{
  const t0=at(3),cases=[[{founded:t0-40*DAY},t0,0,[1,15,26,36,51]],[{founded:t0-DAY},t0,0,[10,29,31]],[{founded:at(-400)},at(-170),0,[0,20,40,80,90]],[{founded:t0-90*DAY,away:{a:t0,b:t0+25*DAY}},t0,0,[20,40,60,126]],[{founded:t0-9*DAY},t0,t0+40*DAY,[30,60,75,141]]];
  for(const [rec,last,hold,days] of cases)for(const d of days){
    const now=t0+d*DAY,{X}=load(now),n={...rec,updatedAt:last,name:'X'};X.FADE_ID.set(n,'x');if(hold)X.FH.u.x=hold;
    const a=X.fadeClock(n,now),b=sClock(rec,last,hold,now);
    assert.equal(a.dz,b.dz,'sleeps at the same time');assert.ok(Math.abs(a.d-b.d)<1e-9);assert.equal(a.drive,b.drive);
    assert.equal(X.fadeStage(n,now),sStage(b,now),JSON.stringify(rec)+' at '+d);assert.equal(X.isDormant(n,now),sStage(b,now)==='dormant');
  }
  const {X}=load(at(120));assert.equal(X.dormSince(at(120)),at(70));assert.equal(sSince(at(120)),at(70));assert.equal(sSince(at(40)),at(40)-250*DAY,'before fifty days have passed the old rule counts');
  assert.ok(X.fadeSumAsleep({t:at(69)},'a',at(120)),'a summary from 51 days ago sleeps');assert.ok(!X.fadeSumAsleep({t:at(69),e:at(80)},'a',at(120)),'a holiday keeps it');
  assert.ok(X.fadeSumAsleep({t:at(80),f:at(79)},'a',at(111)),'a drive-by summary sleeps after 30 days');X.FH.u.a=at(200);assert.ok(!X.fadeSumAsleep({t:at(15)},'a',at(120)),'a hold keeps it');
});

test('the lapse order: outermost province first, then the farthest hexes; the capital, its ring and cities stay',()=>{
  const {X,cell,hexDist}=load(at(40)),cap=cell(20,12);
  const claims=[cell(21,12),cell(23,12),cell(30,12),cell(28,12),cell(10,12),cell(12,12),cell(25,12),cell(20,14)].map((c,i)=>({c,t:at(1)+i}));
  const n={name:'F',updatedAt:at(2),founded:at(-50),loc:{r:12,c:20},claims,conq:[{c:cell(26,12),t:at(1),w:'x'},{c:cell(27,12),t:at(1),n:'npc-x'}],cities:[{c:cap},{c:cell(25,12),nm:'Brindle'}]};
  let m=X.fadeOrder(n,cap);
  assert.ok(!m.cells.includes(cap)&&!m.cells.includes(cell(21,12))&&!m.cells.includes(cell(20,14)),'the capital and its two rings never lapse');
  assert.ok(!m.cells.includes(cell(25,12)),'a city does not lapse with the land');assert.ok(!m.cells.includes(cell(27,12)),'a hex a computer nation took is not its own');
  assert.deepEqual(J(m.cells.map(c=>hexDist(c,cap))),[10,10,8,8,6,3],'farthest first, without provinces');
  assert.deepEqual(J(m.cells.slice(0,2)),[cell(10,12),cell(30,12)],'equal distances by hex number');
  /* with provinces: the far western province goes first, whatever the distance of each hex */
  const p={...n,prov:{on:1,l:[{id:1,s:cap},{id:2,s:cell(11,12)},{id:3,s:cell(29,12)}],x:{}}};p.prov.l[1].s=cell(9,12);
  m=X.fadeOrder(p,cap);assert.deepEqual(J(m.cells.slice(0,2)),[cell(10,12),cell(12,12)],'the province whose seat is farthest goes first');
  assert.equal(m.pv.get(cell(30,12)).id,3);
});

test('the lapse schedule: from day 25, 1.5% a day and at least one hex, until the long sleep takes the rest',()=>{
  const {X,cell}=load(at(200)),cap=cell(20,12),claims=[];for(let q=0;q<40;q++)for(let r=0;r<24;r++){const c=cell(q,r);if(Math.abs(q-20)+Math.abs(r-12)>6&&claims.length<300)claims.push({c,t:at(-5)});}
  const n={name:'F',updatedAt:at(1),founded:at(-90),loc:{r:12,c:20},claims,cities:[{c:cap}]};
  const plan=d=>X.fadePlan(n,cap,at(1)+d*DAY);
  assert.equal(plan(24.9),null,'nothing before day 25');
  const p25=plan(25),M=p25.M;assert.equal(p25.pd,Math.ceil(M*0.015));assert.equal(p25.k,p25.pd,'the first day’s share at once');assert.equal(p25.z,at(26));
  assert.equal(plan(26).k,2*p25.pd);assert.equal(p25.at(p25.pd),at(27),'the next batch a day later');assert.equal(p25.next,at(27));
  assert.equal(plan(49.9).k,Math.min(M,25*p25.pd),'twenty-five days’ worth by the long sleep');assert.ok(plan(49.9).k<M,'the rest goes with the sleep');assert.equal(plan(50),null,'asleep: the old rules take over');
  const small={...n,claims:claims.slice(0,10)},q=X.fadePlan(small,cap,at(1)+25*DAY);assert.equal(q.pd,1,'at least a hex a day');
  /* a hold stops it, and a nation played on fewer than three days sleeps at thirty instead */
  X.FADE_ID.set(n,'f');X.FH.u.f=at(200);assert.equal(X.fadePlan(n,cap,at(50)),null);
});

test('first pick: for two days only the fading nation’s neighbours may claim a lapsed hex',()=>{
  const now=at(60),{X,ctx,N,cell}=load(now),owner=new Int16Array(N).fill(-1),a=cell(5,5),lapsed=cell(6,5),mine=cell(30,5);
  owner[a]=0;owner[cell(4,5)]=1;owner[mine]=2;
  const T={owner,list:[{id:'f'},{id:'nb'},{id:'me'}],byId:{f:0,nb:1,me:2},fade:{lap:new Map([[lapsed,{id:'f',t:now-DAY}],[cell(7,5),{id:'f',t:now-3*DAY}]]),plans:new Map()}};
  assert.ok(X.fadeDibs(T,lapsed,now),'a far nation waits');assert.equal(X.fadeDibs(T,cell(7,5),now),null,'after two days anyone');
  T.byId={f:0,me:1,x:2};T.list=[{id:'f'},{id:'me'},{id:'x'}];
  assert.equal(X.fadeDibs({...T},lapsed,now),null,'a neighbour may claim at once');
  owner[cell(8,5)]=2;assert.equal(X.fadeNbrs({...T,owner},'f').size,2,'land touching what lapsed counts too');
});

test('no man’s land: marked with where it lapsed from, every second hex free, and some of its people come with it',()=>{
  const now=at(35),{X,ctx,N,cell}=load(now),cap=cell(20,12),cs=[cell(30,12),cell(31,12),cell(32,12),cell(33,12)];
  const F={name:'F',updatedAt:at(1),founded:at(-90),loc:{r:12,c:20},pop:40,claims:cs.map(c=>({c,t:at(0)})),cities:[{c:cap}]};
  ctx.S.world.f=F;ctx.findNation=id=>id==='f'?{id:'f',n:F}:null;
  const p=X.fadePlan(F,cap,now);assert.equal(p.k,4,'all four lapsed by day 34');
  const owner=new Int16Array(N).fill(-1),lap=new Map(p.cells.map((c,j)=>[c,{id:'f',t:p.at(j)}]));
  const T={owner,list:[{id:'f'},{id:'me'}],byId:{f:0,me:1},claimUsed:[0,0],fade:{lap,plans:new Map()},isCap:new Uint8Array(N)};ctx.territory=()=>T;
  ctx.S.nation={name:'Me',claims:[]};
  const seq=X.mpClaimSequence(T,cs.slice(0,3));assert.equal(seq.half,3);assert.equal(seq.cost,2,'three hexes of no man’s land cost two credits');
  const n={name:'Me',claims:cs.slice(0,3).map(c=>({c,t:now})),pop:10},hook=ctx.COMMIT_HOOKS[0],notes=hook(n,{claims:[]},now);
  assert.deepEqual(J(n.claims.map(e=>e.lp)),['f','f','f'],'each new claim says where it lapsed from');
  assert.equal(n.ppr.length,3,'people come with each hex');assert.ok(n.ppr.every(e=>e.k==='nml'&&e.f==='f'&&e.p>0&&e.p<=0.25));assert.equal(notes.length,1);
  for(const c of cs.slice(0,3))owner[c]=1;T.claimUsed[1]=3;
  assert.equal(X.fadeHalfOf(n,T,1),3);assert.equal(X.claimsUsed(n,T,1),2,'every second one is free');
  n.claims[0].lp='zz';ctx.S.world.zz={name:'Z',updatedAt:now,claims:[]};assert.equal(X.fadeHalfOf(n,T,1),2,'a mark the other record does not bear out counts for nothing');
  n.claims[0].lp='gone';assert.equal(X.fadeHalfOf(n,T,1),3,'a record that is gone cannot say otherwise');
  n.conq=[{c:cs[0],t:now,w:'~fade',d:'f'}];assert.equal(X.fadeTakeOf(n,T,1),1);
});

test('taking over a hex: only a neglected nation’s, beside your land, not its heartland or a city, for a credit, within the daily limit',()=>{
  const now=at(60),{X,ctx,N,cell}=load(now),cap=cell(20,12);
  const F={name:'F',capital:'Fort',updatedAt:at(20),founded:at(-90),loc:{r:12,c:20}},owner=new Int16Array(N).fill(-1);
  for(const q of [18,19,20,21,22,23,24])owner[cell(q,12)]=0;owner[cell(25,12)]=1;owner[cell(26,12)]=1;
  const T={owner,list:[{id:'f',n:F,cap},{id:'me',n:{}}],byId:{f:0,me:1},isCap:new Uint8Array(N)};T.isCap[cap]=1;ctx.S.nation={name:'Me',conq:[]};
  F.updatedAt=at(40);assert.match(X.fadeTakeWhy(T,cell(24,12),now),/not been neglected long enough/,'seen 20 days ago');
  T.list[0].n={...F,updatedAt:at(30)};assert.equal(X.fadeTakeWhy(T,cell(24,12),now),'');
  assert.match(X.fadeTakeWhy(T,cell(21,12),now),/heartland/);assert.match(X.fadeTakeWhy(T,cell(23,12),now),/beside your own land/);
  ctx.cityState=()=>({all:[],byCell:new Map([[cell(24,12),{}]])});assert.match(X.fadeTakeWhy(T,cell(24,12),now),/A city/);ctx.cityState=()=>({all:[],byCell:new Map()});
  ctx.landCredits=()=>0;assert.match(X.fadeTakeWhy(T,cell(24,12),now),/land credit/);ctx.landCredits=()=>3;
  ctx.S.nation.conq=Array.from({length:28},(_,i)=>({c:i,t:now-i*1000}));assert.match(X.fadeTakeWhy(T,cell(24,12),now),/taken 28 hexes in the last 21 hours/);
});

test('cities break away from day 35, five days apart, later for a happy free nation and sooner for a harsh one; the game agrees with the server',()=>{
  const t0=at(2);
  for(const [s,shift] of [[{happy:50,civil:50},0],[{happy:100,civil:100},7],[{happy:0,civil:0},-7],[{happy:80,civil:40},1],[undefined,0]]){
    const rec={founded:at(-60),s};assert.equal(revoltShift(rec),shift);
    const {X}=load(t0);assert.equal(X.fadeShift(rec),shift);
    for(const d of [25,27,28,33,34,35,39,40,42,46,47,49,50]){const now=t0+d*DAY,c=sClock(rec,t0,0,now);const {X:G}=load(now),n={...rec,updatedAt:t0,name:'F'};
      assert.equal(G.fadeRevoltsDue(n,G.fadeClock(n,now),now),revoltsDue(c,rec,now),`shift ${shift}, day ${d}`);}
  }
  const c=sClock({founded:at(-60)},t0,0,t0+35*DAY);assert.equal(revoltsDue(c,{},t0+35*DAY),1);assert.equal(revoltsDue(sClock({founded:at(-60)},t0,0,t0+41*DAY),{},t0+41*DAY),2);
  /* the harshest nation's first city goes on day 28, after Neglected; the happiest's on day 42, before the long sleep */
  const hr={founded:at(-60),s:{happy:0,civil:0}},hp={founded:at(-60),s:{happy:100,civil:100}},due=(r,d)=>revoltsDue(sClock(r,t0,0,t0+d*DAY),r,t0+d*DAY);
  assert.deepEqual([27,28,49,50].map(d=>due(hr,d)),[0,1,5,0]);assert.deepEqual([41,42,47,49,50].map(d=>due(hp,d)),[0,1,2,2,0]);
  /* the next city: the smallest, then the farthest from the capital; never the capital nor one already free */
  const {X,ctx}=load(t0+60*DAY),T={byId:{f:0},list:[{id:'f'}]};
  ctx.cityState=()=>({all:[{c:5,hi:0,fid:'f',active:true,cap:true,population:0.1},{c:300,hi:0,fid:'f',active:true,population:2},{c:30,hi:0,fid:'f',active:true,population:1},{c:35,hi:0,fid:'f',active:true,population:1},{c:40,hi:0,fid:'f',active:true,population:0.5}],byCell:new Map()});
  ctx.fcFreeAt=c=>c===40;assert.equal(X.fadeNextCity(T,{id:'f',cap:0}).c,35);
});

test('a breakaway city: a title and its old nation’s flag, its colours turned round',()=>{
  assert.equal(revoltTitle('a:1'),revoltTitle('a:1'));assert.ok(/of$/.test(revoltTitle('b:7')));
  assert.deepEqual(revoltFlag({p:'tri-v',c:['#111111','#222222','#333333'],e:'star',ec:'#444444',layers:[1]}),{p:'tri-v',c:['#222222','#333333','#111111'],e:'star',ec:'#111111'});
  assert.equal(revoltFlag(null),null);assert.equal(revoltFlag({p:'x',c:['red']}),null);
});

test('coming back before the long sleep: lapsed land and breakaway cities leave the record, the people with them, and the page is kept',()=>{
  const now=at(28),{X,ctx,cell}=load(now),cap=cell(20,12),far=[cell(35,12),cell(36,12),cell(5,12),cell(4,12)],near=cell(25,12);
  const prev={name:'F',updatedAt:at(2),founded:at(-60),pop:50,loc:{r:12,c:20},claims:far.concat(near).map(c=>({c,t:at(0)})),conq:[{c:cell(37,12),t:at(0),d:'x'}],
    cities:[{c:cap},{c:cell(20,20),nm:'Gone'}],wars:{x:{t:at(1)}},peace:{},deals:[{w:'y'}],allyOf:'z',log:[]};
  ctx.S.nation=prev;ctx.FC.docs=new Map([['r1',{id:'r1',from:'me',k:'revolt',t:at(27),c:cell(20,20),nm:'Gone',pop:3,st:'free'}]]);
  const p=X.fadePlan(prev,cap,now);const n=JSON.parse(JSON.stringify(prev));X.fadeBack(n,prev);
  const lost=p.cells.slice(0,p.k);assert.ok(lost.length>0&&lost.length<6);
  assert.ok(n.claims.every(e=>!lost.includes(e.c)),'the lapsed claims leave');assert.ok(n.claims.some(e=>e.c===near),'what had not lapsed stays');
  assert.ok(!n.cities.some(c=>c.nm==='Gone'),'the city that broke away leaves');assert.deepEqual(J(n.wars),{});assert.equal(n.wh[0].w,'x');assert.deepEqual(J(n.deals),[]);assert.equal(n.allyOf,'');
  const e=n.fade[0];assert.equal(e.a,at(2));assert.equal(e.b,now);assert.deepEqual(J(e.h),J(lost));assert.equal(e.r,1);assert.ok(e.p>0&&n.pop<50,'people left with it');
  assert.equal(n.log[0].k,'fadeback');
  /* the record keeps it; the reclamation week offers it back at half price for seven days */
  const k={};for(const h of ctx.NORM_HOOKS)h(k,{fade:[...n.fade,{a:'x'}],fadeP:{a:at(2),b:now}});assert.equal(k.fade.length,1);assert.deepEqual(J(k.fadeP),{a:at(2),b:now});
  assert.ok(X.fadeReclaim(n,now+6*DAY).set.has(lost[0]));assert.equal(X.fadeReclaim(n,now+8*DAY),null);
  /* a founder who comes back in time but was never neglected loses nothing */
  const fresh={...prev,updatedAt:at(50)},m=JSON.parse(JSON.stringify(fresh));X.fadeBack(m,fresh);assert.equal(m.fade,undefined);
});

test('the warnings by post: 21, 30 and 45 days, the latest only, and a letter for each',()=>{
  const t0=at(1),rec={founded:at(-30)},w=d=>warnDue(sClock(rec,t0,0,t0+d*DAY),t0+d*DAY);
  assert.deepEqual([10,21,29,30,44,45,49,51].map(w),[0,21,21,30,30,45,45,0]);
  const L=SFADE.warn.map(stage=>fadeLetter({site:'https://x'},{to:'a@b.c',nation:'Eternia',days:stage,stage,at:at(40),tok:'t'}));
  for(const x of L){assert.ok(x.subject.includes('Eternia'));assert.ok(x.html.includes('Take your seat again'));assert.ok(x.html.includes('The Herald writes at 21, 30 and 45 days'));}
  /* in order: the land before it lapses, the cities before they go, the long sleep */
  assert.match(L[0].text,/outer land starts to go back to the wild/);assert.match(L[1].text,/cities will start to break away/);assert.match(L[2].text,/goes dormant/);
  /* without a date, the day from FADE */
  assert.match(fadeLetter({site:'x'},{to:'a',nation:'E',days:45,stage:45,tok:'t'}).text,/On day 50 it goes dormant/);
  assert.equal(fadeLetter({site:'x'},{to:'a',stage:7}),null);assert.equal(fadeLetter({site:'x'},{to:'a',stage:90}),null,'the old 90-day letter is gone');
});

test('the referee and the servers use the same rules: take-over, battles, revolts, alliances, admin, front page',()=>{
  const read=p=>readFileSync(new URL('../functions/'+p,import.meta.url),'utf8');
  const idx=read('index.js');
  assert.match(idx,/const fade = data\.k === 'fade', w = fade \? LND_FADE : LND_AB/,'abandon seals ~fade for a neglected nation');
  assert.equal((idx.match(/fadeOff\(/g)||[]).length,5,'battles, sieges, city sieges and hostile landings refuse a neglected nation (and the helper)');
  assert.match(read('free-cities.js'),/if \(k === 'revolt'\) return revoltCity/);
  assert.match(read('alliances.js'),/logged\(A, \{ k: 'leave', a: id, x: 'quiet' \}\)/);
  assert.match(read('admin.js'),/if \(d\.op === 'fading'\) return fadingList\(db\);/);
  assert.match(read('home.js'),/const since = dormSince\(now\);/);
  assert.match(readFileSync(new URL('../firestore.rules',import.meta.url),'utf8'),/match \/fadeHold\/\{uid\} \{ allow read: if true; \}/);
  assert.match(code,/if\(e\.w==='~abandoned'\|\|e\.w==='~fade'\)\{if\(e\.d!==vid\)continue;\}/,'the map takes a ~fade conquest without a war');
  /* what a lapse takes, and from whom, is played out in test/fading-land.test.mjs */
  assert.match(code,/const l=lapDue\(e\.c,e\.t\);if\(l\)\{if\(l\.id===e\.o\)continue;/,'territory: a lapsed claim holds nothing');
  assert.match(code,/if\(fadeTk\.size\)\{const F=fadeTk\.get\(e\.c\);if\(F&&F\.o!==e\.o&&e\.t>F\.t\)continue;\}/,'territory: a claim made after a take-over does not count');
  assert.match(code,/else if\(e\.t>=FIX_EPOCH&&cur<0&&e\.w==='~fade'&&fadeTk\.size/,'territory: a take-over stands after its old holder lets the hex lapse');
});

/* 31 December 2026: a returning founder's page can open on this browser's own old lists (the free cities, the admins'
   holds), and what the nation lost is worked out once: so the server is asked for both first (fadeBackDue) */
async function comeBack({old=[],server={},fail=0}){
  const now=at(42),seen=at(0),cap=20*40+10,lost=20*40+20,kept=20*40+30,asked=[];let fails=fail;
  const doc={reg:'meridian',c:lost,nm:'Gone',pop:1,k:'revolt',st:'free',from:'me',t:at(36),at:at(36)};
  const {ctx,X}=load(now,{fcPut:(id,d)=>{const x=ctx.fcNorm(id,d);if(x)ctx.FC.docs.set(id,x);}});
  const all={['freeCities/meridian_'+lost]:doc,...server};
  ctx.S.db={doc:p=>({server:async()=>{asked.push(p);if(fails>0){fails--;throw new Error('no connection');}const d=all[p];return {exists:!!d,data:()=>d};}})};
  ctx.commit=n=>{ctx.S.nation=n;ctx.commits=(ctx.commits||0)+1;};
  vm.runInContext('commit=globalThis.commit',ctx);
  ctx.FC.docs=new Map(old.map(id=>[id,{id,...doc}]));ctx.FC.ready=true;X.FH.ready=true;
  ctx.S.nation={id:'me',name:'F',pop:50,founded:EPOCH-90*DAY,updatedAt:now,loc:{r:20,c:10},claims:[],conq:[],log:[],s:{happy:50,civil:50},
    cities:[{id:'cap',c:cap,nm:'Seat',t:1},{id:'c1',c:lost,nm:'Gone',t:1},{id:'c2',c:kept,nm:'Stays',t:1}],fadeP:{a:seen,b:now}};
  const turn=async()=>{ctx.fadeBackDue();for(let i=0;i<20;i++)await Promise.resolve();await new Promise(r=>setImmediate(r));};
  return {ctx,X,asked,turn,lost,kept,cap};
}
test('a founder who comes back on an old list of free cities still loses the city that broke away, once',async()=>{
  const W=await comeBack({});await W.turn();
  const n=W.ctx.S.nation;assert.deepEqual(J(n.cities.map(c=>c.nm)),['Seat','Stays']);assert.equal(n.fadeP,undefined);assert.equal(n.fade.length,1);assert.equal(n.fade[0].r,1);
  assert.ok(W.asked.includes('freeCities/meridian_'+W.lost)&&W.asked.includes('freeCities/meridian_'+W.kept)&&W.asked.includes('fadeHold/me'),'each city but the capital, and the hold: '+W.asked);
  assert.ok(!W.asked.includes('freeCities/meridian_'+W.cap),'a capital never breaks away');
  await W.turn();assert.equal(W.ctx.S.nation.fade.length,1);assert.equal(W.ctx.commits,1,'worked out once');
});
test('nothing is decided while the server cannot be asked, and it is asked again later',async()=>{
  const W=await comeBack({fail:1});await W.turn();
  assert.equal(W.ctx.S.nation.fadeP.b,at(42),'it still waits');assert.equal(W.ctx.S.nation.cities.length,3);const k=W.asked.length;
  await W.turn();assert.equal(W.asked.length,k,'not asked again at once');
  W.ctx.FADE_SRV.next=0;await W.turn();assert.deepEqual(J(W.ctx.S.nation.cities.map(c=>c.nm)),['Seat','Stays']);assert.equal(W.ctx.S.nation.fade[0].r,1);
});
test('a hold an admin put on the clock counts, though the page’s own list does not have it yet',async()=>{
  const W=await comeBack({server:{'fadeHold/me':{u:at(60),reg:'meridian'}}});await W.turn();
  assert.equal(W.ctx.S.nation.fadeP,undefined);assert.equal(W.ctx.S.nation.fade,undefined,'it lost nothing');assert.equal(W.ctx.S.nation.cities.length,3);
});
