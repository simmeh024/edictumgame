// The Map Room's tiers II and III (14 December 2026, game/parts/js/2026-12-14-map-room-tiers.js): the Royal Chart House
// and the Imperial Atlas Office as priced (one or two gold bars a step, as the owner asked), the tier II line kept at
// tier III (l2), the Cartographers' Office's roll, the Survey Bureau's surveys, the Expedition Office's standing orders,
// Terra Incognita's kinds, gold and curios, and the records' cleaning. The page itself: test/map-room-tiers-page.mjs.
// Run with: node --test test/map-room-tiers.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const line=start=>{const a=source.indexOf(start);assert.ok(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a));};
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert.ok(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const vars=s=>s.replace(/^(const|let) /gm,'var ');
const J=v=>JSON.parse(JSON.stringify(v));
const UGG=[1,1,1,2,2];
const FILE=fs.readFileSync(new URL('../game/parts/js/2026-12-14-map-room-tiers.js',import.meta.url),'utf8');

/* the tiers and the quotes, on the Map Room as the game prices it */
function tiers(over={}){
  const ctx={Math,Object,Number,Array,JSON,BUILDINGS:{maproom:{n:'Map Room',cost:{timber:15,goods:25}},farm:{n:'Farm',cost:{timber:10,goods:8}}},
    bCost:(n,k)=>({...ctx.BUILDINGS[k].cost}),bHours:()=>5,cxBuildK:()=>1,cabFx:()=>({cost:1,build:1}),rareNow:(n,r)=>r==='gold'?(n&&n.au)||0:0,...over};
  vm.createContext(ctx);
  vm.runInContext(vars([line('function bMaterialCost('),cut('const CX_UG=[','\nconst CX_WALL='),cut('const BTIER={','\nconst TIER_ROMAN='),line('const TIER_ROMAN='),
    cut('function bTier(k,t){','/* what a building does at its tier'),line('function cxUpList('),line('function cxUpQuote('),line('function tierQuote('),
    cut('Object.assign(BTIER,{maproom:','/* ── the nation\'s Map Room')].join('\n')),ctx);
  return ctx;
}
/* Terra Incognita's kinds, as 0110 seeds them */
const TIK=(()=>{const c={};vm.createContext(c);vm.runInContext(vars(cut('const TI_KINDS={','\nfunction tribePp(')),c);return c;})();
/* the whole file, its hooks caught, with the Map Room (mrRoom) and the expeditions stubbed */
function load(over={}){
  const H={exp:[],norm:[],help:[],clicks:0};
  const ctx={Math,Object,Number,Array,JSON,Set,Map,String,Date,console,BTIER:{},EXP_MODS:H.exp,NORM_HOOKS:H.norm,HELP_EXT:H.help,XP_IC:{},UNLOCKS:{},
    COL_SETS:[],COL_SET_BY_ID:{},COL_ITEMS:[],COL_BY_ID:{},colF:f=>f,document:{addEventListener(){H.clicks++;}},xpExpCard:()=>'<section class="xp-exp">card</section>',
    tierHelp:()=>'Tiers.',SITES:[],SITE_KINDS:{},TI_KINDS:TIK.TI_KINDS,TI_ORDER:TIK.TI_ORDER,
    mrRoom:()=>null,bTierLineKey:(k,t,ln)=>ln,xpTeamOpen:n=>!!(n&&n.t2),xpTeam3Open:n=>!!(n&&n.t3),
    discoveries:()=>new Map(),myId:()=>'me',xpSeen:()=>true,stockNow:n=>({...(n.stock||{})}),roundStock:s=>s,
    hash:s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h;},rareAdd:(n,r,v)=>{n.au=(n.au||0)+v;},
    xpThe:si=>'site '+si,fmtTime:t=>'t'+t,fmtDur:ms=>ms+' ms',cap1:s=>s,esc:s=>String(s),xpPill:(t,c)=>`<pill ${c||''}>${t}</pill>`,...over};
  vm.createContext(ctx);vm.runInContext(vars(FILE),ctx);
  return {G:ctx,H};
}
const room=(t,ln,ug,l2='')=>()=>({t,ln,ug,l2});

test('the Royal Chart House and the Imperial Atlas Office: as priced, one or two gold bars a step, two lines each',()=>{
  const G=tiers(),T2=G.BTIER.maproom[2],T3=G.BTIER.maproom[3];
  assert.equal(T2.n,'Royal Chart House');assert.deepEqual(J(T2.cost),{food:416,timber:60,goods:120,iron:20},'500 food in the game, with the 20% on top');assert.equal(T2.h,16);assert.equal(T2.ug,2);assert.equal(T2.uh,1.5);
  assert.equal(T2.gold,undefined,'no gold at tier II');assert.deepEqual(Object.keys(T2.lines),['carto','survey']);
  assert.equal(T3.n,'Imperial Atlas Office');assert.deepEqual(J(T3.cost),{food:2500,goods:600,timber:300,iron:150,oil:150});assert.equal(T3.fix,1);assert.equal(T3.h,32);assert.equal(T3.ug,3);assert.equal(T3.uh,2);
  assert.equal(T3.gold,2);assert.deepEqual(J(T3.ugg),UGG);
  for(const g of [T3.gold,...T3.ugg])assert.ok(g>=1&&g<=2,'one or two gold bars a step, as the owner asked');
  assert.equal(T3.gold+T3.ugg.reduce((a,b)=>a+b,0),9,'nine bars for the whole climb');
  assert.deepEqual(Object.keys(T3.lines),['orders','terra']);
  for(const L of Object.values(T2.lines)){assert.deepEqual(J(L.res),{goods:[0,2]});assert.deepEqual(J(L.once),{sci:1});assert.ok(L.n&&L.s&&L.d&&L.ow);}
  for(const L of Object.values(T3.lines)){assert.deepEqual(J(L.res),{goods:[0,4]});assert.deepEqual(J(L.once),{sci:2});assert.ok(L.n&&L.s&&L.d&&L.ow);}
  assert.equal(G.bTierNext('maproom',1),2);assert.equal(G.bTierNext('maproom',2),3);assert.equal(G.bTierNext('maproom',3),0,'no tier IV');
  assert.equal(G.bTierGold('maproom',3),2);assert.equal(G.bTierGold('maproom',2),0);
});

test('the quotes: the cabinet\'s discount on the materials, never on the gold; the blocks\' gold 1, 1, 1, 2, 2',()=>{
  const G=tiers({cabFx:()=>({cost:0.9,build:1})}),ct={};
  const q3=G.tierQuote({},ct,'maproom',3);
  assert.deepEqual(J(q3.cost),{food:2250,goods:540,timber:270,iron:135,oil:135});assert.equal(q3.gold,2);assert.equal(q3.hours,32);
  assert.equal(G.tierQuote({},ct,'maproom',2).gold,undefined);
  assert.deepEqual([1,2,3,4,5].map(u=>G.cxUpGoldList('maproom',u,3)),UGG);
  assert.deepEqual([1,2,3,4,5].map(u=>G.cxUpQuote({},ct,'maproom',u,3).gold),UGG);
  assert.equal(G.cxUpGoldList('maproom',5,2),0,'tier II blocks take no gold');
});

test('a tier III building keeps the tier II line it came from (l2), and the cleaner keeps it only at tier III',()=>{
  const ctx={Math,Object,Number,Array,JSON,DAY:864e5,CX_UG_MAX:5,paidClean:()=>null,cxUpList:()=>({}),cxUpGoldList:()=>0,bTierList:()=>({}),bTierGold:()=>2,bTierFrom:()=>5,
    regMs:x=>x,BUILDINGS:{maproom:{}},BQ_UQ_MAX:4};
  vm.createContext(ctx);vm.runInContext(vars([cut('function cxBldExtras(','\nfunction cxUps('),line('function tierSettle(')].join('\n')),ctx);
  const b={k:'maproom',ug:5,tr:2,ln:'survey',tu:{l:3,ln:'terra',s:1000,d:2000,g:2}};
  assert.equal(ctx.tierSettle(b,1500),false,'not before its time');
  assert.equal(ctx.tierSettle(b,2500),true);
  assert.equal(b.tr,3);assert.equal(b.ln,'terra');assert.equal(b.l2,'survey','the Survey Bureau kept');
  assert.equal(ctx.cxBldExtras(b).l2,'survey');
  assert.equal(ctx.cxBldExtras({k:'maproom',ug:5,tr:2,ln:'carto',l2:'survey'}).l2,undefined,'no l2 below tier III');
  assert.equal(ctx.cxBldExtras({k:'maproom',ug:1,tr:3,ln:'terra',l2:'Bad Line'}).l2,undefined,'a line name only');
  const h={k:'harbour',ug:5,tr:1,tu:{l:2,ln:'trade',s:1000,d:2000}};delete h.tr;ctx.tierSettle(h,2500);
  assert.equal(h.l2,undefined,'a tier II retool writes no l2');
});

test('the Cartographers\' Office: +1 from grey II, +2 from blue II, +3 at gold II, and the +3 kept at tier III',()=>{
  const {G,H}=load();
  const at=(t,ln,ug,l2)=>{G.mrRoom=room(t,ln,ug,l2);return [G.mrRollBonus({}),...H.exp.map(f=>f({},3,{})).flat().map(p=>p[1])];};
  assert.deepEqual(at(2,'carto',0),[0]);assert.deepEqual(at(2,'carto',1),[1,1]);assert.deepEqual(at(2,'carto',2),[1,1]);
  assert.deepEqual(at(2,'carto',3),[2,2]);assert.deepEqual(at(2,'carto',5),[3,3]);
  assert.deepEqual(at(3,'orders',0,'carto'),[3,3],'at tier III, the whole of it');assert.deepEqual(at(3,'orders',4,'survey'),[0]);
  assert.deepEqual(at(2,'survey',5),[0]);G.mrRoom=()=>null;assert.equal(G.mrRollBonus({}),0);
});

test('the Survey Bureau: how many stand, what one costs and gives, and an expedition there uses it up',()=>{
  const {G,H}=load({SITES:Array.from({length:10},(_,c)=>({c,k:'stones'}))}),now=Date.now();
  const svMax=(t,ln,ug,l2)=>{G.mrRoom=room(t,ln,ug,l2);return G.mrSvMax({});};
  assert.equal(svMax(2,'carto',5),0);assert.equal(svMax(2,'survey',0),1);assert.equal(svMax(2,'survey',1),1);assert.equal(svMax(2,'survey',3),3);assert.equal(svMax(2,'survey',5),5);
  assert.equal(svMax(3,'terra',0,'survey'),5,'kept at tier III in full');
  G.mrRoom=room(2,'survey',2);
  const n={stock:{goods:50}};
  assert.equal(G.mrSurveyOk(n,4,now),'');
  assert.match(G.mrSurveyOk({stock:{goods:9}},4,now),/needs 10 goods/);
  n.xsv=[{s:4,d:now+1000}];assert.match(G.mrSurveyOk(n,4,now),/been there already/);
  n.xsv.push({s:5,d:now-1000});assert.match(G.mrSurveyOk(n,6,now),/all standing \(2\)/);
  G.discoveries=()=>new Map([[7,{id:'me'}]]);assert.match(G.mrSurveyOk({stock:{goods:50}},7,now),/discovered this yourself/);G.discoveries=()=>new Map();
  G.mrRoom=room(2,'carto',5);assert.match(G.mrSurveyOk({stock:{goods:50}},4,now),/Only a Map Room with the Survey Bureau/);
  /* the roll: a ready survey +2, +3 at gold II; one under way nothing */
  const mod=(n,si)=>H.exp.map(f=>f(n,si,{})).flat().filter(p=>/survey/.test(p[0])).map(p=>p[1]);
  G.mrRoom=room(2,'survey',2);
  assert.deepEqual(mod(n,5),[2]);assert.deepEqual(mod(n,4),[],'not ready yet');assert.deepEqual(mod(n,9),[]);
  G.mrRoom=room(2,'survey',5);assert.deepEqual(mod(n,5),[3]);
  G.mrRoom=room(3,'orders',1,'survey');assert.deepEqual(mod(n,5),[3]);
  /* sent: the ready survey of that site goes, others stay */
  G.mrSurveyUse(n,4,now);assert.equal(n.xsv.length,2,'one under way is not used');
  G.mrSurveyUse(n,5,now);assert.deepEqual(J(n.xsv),[{s:4,d:now+1000}]);
  n.xsv[0].d=now-1;G.mrSurveyUse(n,4,now);assert.equal(n.xsv,undefined,'the record goes when empty');
});

test('the Expedition Office: how many trips wait, one a team and one more a team for each block from green III',()=>{
  const {G}=load();
  const max=(ug,n={})=>{G.mrRoom=room(3,'orders',ug);return G.mrOrderMax(n);};
  assert.equal(max(0),1);assert.equal(max(1),1);assert.equal(max(2),2);assert.equal(max(5),5);
  assert.equal(max(5,{t2:1}),10);assert.equal(max(5,{t2:1,t3:1}),15);assert.equal(max(2,{t2:1,t3:1}),6);
  G.mrRoom=room(3,'terra',5);assert.equal(G.mrOrderMax({}),0);
  G.mrRoom=room(2,'carto',5);assert.equal(G.mrOrderMax({}),0,'not at tier II');
  /* planning: only while every team is out; never twice; a reason that passes may wait, one that does not may not */
  G.mrRoom=room(3,'orders',2);let free=0,why='Your expedition is still out. Only one can travel at a time.';
  G.expFree=()=>free;G.expPlan=()=>({why});
  const n={};assert.equal(G.mrOrderOk(n,3),'');
  why='You need 4 food more.';assert.equal(G.mrOrderOk(n,3),'','short of food: it waits for the stores');
  why='One of your teams is already bound there.';assert.equal(G.mrOrderOk(n,3),'','another team bound there: it waits for it');
  why='Out of reach: your explorers go 9 hexes';assert.match(G.mrOrderOk(n,3),/^Out of reach/);
  why='';n.xso=[{s:3,at:1}];assert.match(G.mrOrderOk(n,3),/planned already/);
  n.xso.push({s:4,at:1});assert.match(G.mrOrderOk(n,5),/full \(2\)/);
  free=1;assert.match(G.mrOrderOk({},3),/send it now/);
});

test('standing orders at a report: the first trip that can go sets out, dated from the team\'s return; the rest wait or are struck out',()=>{
  const {G}=load(),now=10e6,gone=[];
  G.mrRoom=room(3,'orders',3);
  const plans={1:{why:'Out of reach: your explorers go 9 hexes'},2:{why:'You need 4 oil more.'},3:{why:'',mins:60},4:{why:'',mins:30}};
  G.expPlan=(n,si)=>plans[si];G.expFree=n=>n.exp?0:1;
  G.expDepart=(n0,n,team,si,P,t0,at)=>{gone.push({team,si,t0,at});n.exp={s:si,t0,t1:t0+P.mins*60000};};
  G.SITES=[0,1,2,3,4].map(i=>({c:i,k:'x'}));
  const n={xso:[{s:1,at:1e6},{s:2,at:2e6},{s:3,at:3e6},{s:4,at:4e6}]},rep={notes:[]},back={t1:5e6};
  G.mrOrdersGo(n,back,now,rep);
  assert.deepEqual(gone,[{team:1,si:3,t0:5e6,at:now}],'site 3 sets out from the return, not from now');
  assert.deepEqual(J(n.xso),[{s:2,at:2e6},{s:4,at:4e6}],'the one short of oil and the one after wait; the one out of reach is struck out');
  assert.match(rep.notes[0],/^Standing orders: the expedition set out again at once for site 3, counted from t5000000\. It is home already\./);
  assert.match(rep.notes[1],/^Standing orders: the trip to site 1 was struck out\. Out of reach/);
  /* planned after the team got home (a report heard late): from when it was planned; never later than now */
  gone.length=0;const m={xso:[{s:3,at:7e6}]};G.mrOrdersGo(m,{t1:5e6},now,{notes:[]});assert.equal(gone[0].t0,7e6);assert.equal(m.xso,undefined);
  gone.length=0;G.mrOrdersGo({xso:[{s:3,at:12e6}]},{t1:5e6},now,{notes:[]});assert.equal(gone[0].t0,now);
  /* nothing can go: it says why, and keeps the list */
  const w={xso:[{s:2,at:1}]},r2={notes:[]};gone.length=0;G.mrOrdersGo(w,{t1:5e6},now,r2);
  assert.equal(gone.length,0);assert.equal(w.xso.length,1);assert.match(r2.notes[0],/no planned trip could set out\. You need 4 oil more\./);
  /* without the line, nothing happens */
  G.mrRoom=room(3,'terra',3);const x={xso:[{s:3,at:1}]};gone.length=0;G.mrOrdersGo(x,{t1:5e6},now,{notes:[]});assert.equal(gone.length,0);assert.equal(x.xso.length,1);
});

test('Terra Incognita: six kinds, harder than any lost place, shown block by block; gold on a first find, two from a remarkable one',()=>{
  const ctx={};vm.createContext(ctx);vm.runInContext(vars(cut('const LOST_KINDS={','\nconst LOST2_ORDER=')+'\n'+cut('const TI_KINDS={','\nfunction tribePp(')),ctx);
  const TI=ctx.TI_KINDS,ks=Object.keys(TI);
  assert.deepEqual(ks,['sky','causeway','camp','gold','edge','maze']);assert.equal(ctx.TI_PER,2);
  const lostMax=Math.max(...[...Object.values(ctx.LOST_KINDS),...Object.values(ctx.LOST2_KINDS)].map(k=>k.dc));
  for(const k of ks){const K=TI[k];assert.ok(K.ti&&K.lost&&K.n&&K.d&&K.dn.includes('{X}')&&K.b.length&&Object.keys(K.e).length,k);assert.ok(K.dc>lostMax&&K.dc<=lostMax+3,`${k}: difficulty ${K.dc}, over ${lostMax}`);}
  assert.deepEqual(ks.map(k=>TI[k].tl),[0,1,2,3,4,5],'the retool shows one kind, each block one more');
  const {G}=load({SITES:[{c:0,k:'sky'},{c:1,k:'stones'}],SITE_KINDS:{sky:TI.sky,stones:{n:'Standing stones'}}});
  /* shown */
  G.mrRoom=room(3,'terra',0);assert.equal(G.mrTiSeen({},TI.sky),true);assert.equal(G.mrTiSeen({},TI.causeway),false);
  G.mrRoom=room(3,'terra',5);assert.ok(ks.every(k=>G.mrTiSeen({},TI[k])));
  G.mrRoom=room(3,'orders',5);assert.equal(G.mrTiSeen({},TI.sky),false,'not by the other line');
  /* the chance */
  assert.deepEqual([0,1,2,3,4,5].map(u=>{G.mrRoom=room(3,'terra',u);return G.mrTiChance({});}),[0.2,0.28,0.36,0.44,0.52,0.6]);
  /* gold: two from a remarkable find; a found one by the seed's chance; once a place */
  G.mrRoom=room(3,'terra',5);
  let n={},rep={notes:[]};G.mrTiGold(n,{s:0,t0:1},'great',rep);assert.equal(n.au,2);assert.deepEqual(J(n.xtg),[0]);assert.match(rep.notes[0],/two gold bars/);
  G.mrTiGold(n,{s:0,t0:2},'great',rep);assert.equal(n.au,2,'not twice at one place');
  n={disc:[{s:0,o:'found'}]};G.mrTiGold(n,{s:0,t0:3},'great',{notes:[]});assert.equal(n.au,undefined,'nor after an earlier find there');
  n={};G.mrTiGold(n,{s:1,t0:1},'great',{notes:[]});assert.equal(n.au,undefined,'an ordinary site brings none');
  n={};G.mrTiGold(n,{s:0,t0:1},'failed',{notes:[]});assert.equal(n.au,undefined);assert.equal(n.xtg,undefined,'a failed trip keeps its chance');
  G.mrRoom=room(3,'orders',5);n={};G.mrTiGold(n,{s:0,t0:1},'great',{notes:[]});assert.equal(n.au,undefined,'only with the line');
  /* over many seeds, a found one brings a bar about as often as the chance says */
  for(const [u,p] of [[0,0.2],[5,0.6]]){G.mrRoom=room(3,'terra',u);let got=0;for(let t=0;t<2000;t++){const m={};G.mrTiGold(m,{s:0,t0:t*7919},'found',{notes:[]});got+=m.au||0;}
    assert.ok(Math.abs(got/2000-p)<0.05,`block ${u}: ${got/2000} near ${p}`);}
});

test('the Museum set, glyphs and help: a curio and a glyph for every kind of Terra Incognita',()=>{
  const ctx={};vm.createContext(ctx);vm.runInContext(vars(cut('const TI_KINDS={','\nfunction tribePp(')),ctx);
  const {G,H}=load({TI_KINDS:ctx.TI_KINDS,TI_ORDER:ctx.TI_ORDER,MR_SV_MS:900000});
  const set=G.COL_SET_BY_ID.terra;assert.ok(set,'the set');assert.equal(set.items.length,6);
  for(const k of ctx.TI_ORDER){assert.ok(G.COL_BY_ID['xc-'+k],'curio '+k);assert.ok(G.XP_IC[k],'glyph '+k);assert.equal(G.COL_BY_ID['xc-'+k].q({xcu:[k]}),true);assert.equal(G.COL_BY_ID['xc-'+k].q({xcu:[]}),false);}
  assert.equal(G.UNLOCKS['t-terra'].k,'title');
  assert.equal(H.clicks,1,'one click handler');assert.equal(H.help.length,1);assert.match(H.help[0].body(),/difficulty 19 to 21/);
  assert.match(G.xpExpCard({},0),/^<section class="xp-exp">card<\/section>$/,'no standing orders, the card as it was');
  G.mrRoom=room(3,'orders',2);G.SITES=[{c:0,k:'a'},{c:1,k:'b'}];
  assert.match(G.xpExpCard({xso:[{s:1,at:1}]},0),/<b>Standing orders<\/b> · 1 of 2.*<li><span>site 1<\/span>.*data-act="mr-odrop" data-i="0".*<\/section>$/s);
});

test('the records: surveys, standing orders and gold chances cleaned on load, private, and gone on a move',()=>{
  const {G,H}=load({SITES:new Array(10).fill({c:0,k:'x'})});
  const clean=d=>{const n={};H.norm.forEach(f=>f(n,d));return J(n);};
  assert.deepEqual(clean({}),{});
  assert.deepEqual(clean({xsv:[{s:1,d:5},{s:1,d:6},{s:10,d:1},{s:2,d:'x'},null,{s:3,d:7,z:1}],xso:[{s:4,at:1},{s:4,at:2},{s:-1,at:1},{s:5,at:3}],xtg:[1,1,2,99,'3']}),
    {xsv:[{s:1,d:5},{s:3,d:7}],xso:[{s:4,at:1},{s:5,at:3}],xtg:[1,2]});
  const many=clean({xsv:Array.from({length:9},(_,i)=>({s:i,d:1})),xso:Array.from({length:10},(_,i)=>({s:i,at:1}))});
  assert.equal(many.xsv.length,5);assert.equal(many.xso.length,10);
  assert.equal(clean({xso:Array.from({length:40},(_,i)=>({s:i%10,at:i}))}).xso.length,10,'one a site');
  const shim=fs.readFileSync(new URL('../src/shim.js',import.meta.url),'utf8');assert.match(shim,/NX_KEYS\.xsv = NX_KEYS\.xso = NX_KEYS\.xtg = 1;/);
  const moves=source.split('n.exp=null;delete n.exp2;delete n.exp3;delete n.xb;delete n.xso;delete n.xsv;delete n.xtg;').length-1;
  assert.equal(moves,2,'both region moves clear them');
});
