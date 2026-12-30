// The Harbour's tier III (13 December 2026, game/parts/js/2026-12-13-harbour-tier-three.js): the Sovereign Port's
// price as the owner asked (1,000 goods, 2,500 food, 500 timber, 500 oil and 5 gold), its blocks' gold (4, 8, 15, 25,
// 38), gold on the quotes and in the construction queue, the trench's lanes kept apart from the deep sea's, and a
// voyage's record keeping an Abyssal Yard's level, haul, ship and curio. The Admiralty's landings are in
// landing-parties.test.mjs, the Abyssal Yard's haul and reach in deep-sea.test.mjs.
// Run with: node --test test/harbour-tier3.test.mjs
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const line=start=>{const a=source.indexOf(start);assert.ok(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a));};
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert.ok(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const J=v=>JSON.parse(JSON.stringify(v));
const UGG=[4,8,15,25,38];

/* the tiers, the quotes and the new tier, on the Harbour as the game prices it */
function load(over={}){
  const ctx={Math,Object,Number,Array,JSON,BUILDINGS:{harbour:{n:'Harbour',cost:{timber:25,iron:5}},farm:{n:'Farm',cost:{timber:10,goods:8}}},
    bCost:(n,k)=>({...ctx.BUILDINGS[k].cost}),bHours:()=>4,cxBuildK:()=>1,cabFx:()=>({cost:1,build:1}),
    LND_RULES:{max:70,adm:{cap:2,h:2,hHex:3,beach:4,fast:0.8,def:1.25,near:6,bat:8}},DS_BLOCK_R:4,DS_TR:[13,15],
    rareNow:(n,r)=>r==='gold'?(n&&n.au)||0:0,...over};
  vm.createContext(ctx);
  vm.runInContext([line('function bMaterialCost('),cut('const CX_UG=[','\nconst CX_WALL='),cut('const BTIER={','\nconst TIER_ROMAN='),line('const TIER_ROMAN='),
    cut('function bTier(k,t){','/* what a building does at its tier'),line('function cxUpList('),line('function cxUpQuote('),line('function tierQuote('),
    cut('Object.assign(BTIER.harbour,{3:','\n\n/* ── the Museum')].join('\n').replace(/^(const|let) /gm,'var '),ctx);
  return ctx;
}

test('the Sovereign Port: two lines, the price as asked, 32 hours, and five blocks dearer and slower than tier II\'s',()=>{
  const G=load(),T=G.BTIER.harbour[3];
  assert.equal(T.n,'Sovereign Port');
  assert.deepEqual(J(T.cost),{goods:1000,food:2500,timber:500,oil:500});assert.equal(T.fix,1,'no material surcharge on it');
  assert.equal(T.gold,5);assert.equal(T.h,32);assert.equal(T.ug,3);assert.equal(T.uh,2);
  assert.deepEqual(J(T.ugg),UGG);assert.equal(T.ugg.reduce((a,b)=>a+b,0),90);assert.equal(T.ugg.reduce((a,b)=>a+b,0)+T.gold,95,'95 bars for the whole climb: 5 for the retool and 90 for the blocks');
  assert.deepEqual(Object.keys(T.lines),['admiralty','abyssal']);
  for(const L of Object.values(T.lines)){assert.deepEqual(J(L.res),{food:[0,8],goods:[0,8]},L.n+' makes food +8 and goods +8');assert.ok(L.n&&L.s&&L.d);}
  assert.match(T.lines.admiralty.d,/2 hexes past the 70-hex limit for each block/);assert.match(T.lines.abyssal.d,/trench, 13 to 15 hexes from land/);
  assert.equal(G.bTierNext('harbour',2),3,'a Grand Port retools on to tier III');assert.equal(G.bTierNext('harbour',3),0,'and no further');
  assert.equal(G.bTierNext('farm',2),0,'no other building has a tier III');
  assert.deepEqual(J(G.bTierList('harbour',3)),{goods:1000,food:2500,timber:500,oil:500},'the list price is the price asked');
  assert.equal(G.bTierGold('harbour',3),5);assert.equal(G.bTierGold('harbour',2),0,'the Grand Port takes no gold');
});

test('gold on the quotes: 5 for the retool, then 4, 8, 15, 25 and 38 a block; never discounted; nothing below tier III',()=>{
  const G=load({cabFx:()=>({cost:0.9,build:1})}),ct={};
  const q=G.tierQuote({},ct,'harbour',3);
  assert.deepEqual(J(q.cost),{goods:900,food:2250,timber:450,oil:450},'the cabinet\'s discount on the materials');assert.equal(q.gold,5,'but never on the gold');assert.equal(q.hours,32);
  assert.equal(G.tierQuote({},ct,'harbour',2).gold,undefined,'a quote without gold keeps its old shape');
  assert.deepEqual([1,2,3,4,5].map(u=>G.cxUpGoldList('harbour',u,3)),UGG);
  assert.deepEqual([1,2,3,4,5].map(u=>G.cxUpQuote({},ct,'harbour',u,3).gold),UGG);
  assert.equal(G.cxUpQuote({},ct,'harbour',5,2).gold,undefined);assert.equal(G.cxUpGoldList('harbour',5,2),0);
  /* a tier III block: three times a tier I block's materials and twice its time (two and one and a half at tier II) */
  for(const u of [1,3,5]){const one=G.cxUpQuote({},ct,'harbour',u,0),three=G.cxUpQuote({},ct,'harbour',u,3),U=G.CX_UG[u-1];
    assert.equal(three.hours,Math.round(4*U.h*2*10)/10);assert.ok(Object.keys(three.cost).every(r=>three.cost[r]>=2.5*one.cost[r]),'dearer by three: '+JSON.stringify([one.cost,three.cost]));}
});

test('how many gold bars a nation is short',()=>{
  const G=load();
  assert.equal(G.tierGoldShort({au:3},5,0),2);assert.equal(G.tierGoldShort({au:5},5,0),0);assert.equal(G.tierGoldShort({au:9.5},38,0),29);
  assert.equal(G.tierGoldShort({},0,0),0,'no gold asked, none short');
});

test('the construction queue: a gold block is ordered alone and only when the crew is free; short of gold says so',()=>{
  const now=1e6;let end=now;
  const ctx={Math,cxUpgradable:()=>true,cxBldExtras:b=>b.e||{},CX_UG_MAX:5,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),cxTier:b=>({t:b.t}),bqUpEnd:()=>end,regMs:x=>x,
    cxUpGoldList:(k,u,tr)=>tr>=3?UGG[u-1]:0,cxUpQuote:(n,ct,k,u,tr)=>({cost:{goods:10*u},hours:1,...(tr>=3?{gold:UGG[u-1]}:{})}),
    bqCostAdd:(a,c)=>{for(const r in c)a[r]=(a[r]||0)+c[r];},TIER_ROMAN:['','I','II','III'],fmtDur:ms=>ms+' ms',bqRoomWhy:()=>'',lacking:()=>[],stockNow:()=>({}),
    tierGoldShort:(n,g)=>Math.max(0,g-(n.au||0)),list:a=>a.join(' and '),BUILDINGS:{harbour:{n:'Harbour'}}};
  vm.createContext(ctx);vm.runInContext(cut('function bqUpPlan(','\nfunction bqUpQueue('),ctx);
  const rec=t=>({b:[{k:'harbour',d:0,t,e:{ug:0}}]});
  let P=ctx.bqUpPlan({au:50},{},rec(3),'harbour',now,3);
  assert.equal(P.why,'');assert.equal(P.blocks.length,1,'one gold block at a time');assert.equal(P.gold,4);assert.equal(P.blocks[0].g,4);
  P=ctx.bqUpPlan({au:2},{},rec(3),'harbour',now,1);assert.equal(P.why,'You need 2 gold more.');assert.equal(P.short,1);
  end=now+5000;P=ctx.bqUpPlan({au:50},{},rec(3),'harbour',now,1);
  assert.equal(P.later,1);assert.match(P.why,/^Tier III upgrades take gold bars, so they do not wait in the construction queue/);
  /* many plans at one moment (cxUpRows) bring the stockpile and the works waiting with them: neither is worked out again */
  {const ask=ctx.stockNow;ctx.stockNow=()=>{throw new Error('asked again');};ctx.bqRoomWhy=(n,t,add,held)=>held?'':'asked again';assert.equal(ctx.bqUpPlan({au:50},{},rec(2),'harbour',now,1,{st:{},w:0}).why,'');ctx.stockNow=ask;ctx.bqRoomWhy=()=>'';}
  P=ctx.bqUpPlan({au:0},{},rec(2),'harbour',now,3);assert.equal(P.blocks.length,3,'tier II blocks queue as before');assert.equal(P.gold,0);assert.equal(P.why,'');
});

test('the trench\'s lanes come after every deep lane there can be, and carry the trench\'s kinds only',()=>{
  const G0={L:3,TL:2,lanes:[[[1],[2],[3]],[[4],[5],[6]],[[7],[8],[9]]],tl:[[50,51],[60]]};
  const ctx={Math,FL_LANES:8,DS_MAXL:48,SOUTH:false,dsGrid:()=>G0,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
    FL_KINDS:{pearls:{ds:1,bd:0},strongroom:{ds:1,bd:2},armada:{ds:1,bd:3,w:0,tw:1},circus:{}}};
  vm.createContext(ctx);
  vm.runInContext([cut('const DS_TR=[','\nconst DS_KEYS='),cut('function dsLanes(e){','/* the stretches of a deep lane k')].join('\n').replace(/^(const|let) /gm,'var '),ctx);
  assert.equal(ctx.DS_TR_K0,56);assert.deepEqual(J(ctx.DS_TR),[13,15]);
  assert.deepEqual(J(ctx.dsLaneKs()),[8,9,10,56,57]);
  assert.ok(ctx.dsLaneOk(10,0)&&!ctx.dsLaneOk(11,0)&&!ctx.dsLaneOk(55,0)&&ctx.dsLaneOk(57,0)&&!ctx.dsLaneOk(58,0)&&!ctx.dsLaneOk(7,0));
  assert.deepEqual(J(ctx.dsCands(8,'pearls',0)),[1]);assert.deepEqual(J(ctx.dsCands(10,'strongroom',0)),[9]);
  assert.deepEqual(J(ctx.dsCands(56,'armada',0)),[50,51]);assert.deepEqual(J(ctx.dsCands(57,'armada',0)),[60]);
  assert.deepEqual(J(ctx.dsCands(56,'pearls',0)),[],'no shelf kind in the trench');assert.deepEqual(J(ctx.dsCands(8,'armada',0)),[],'no trench kind in a deep lane');
  /* a key names a lane up to 99 */
  const re=new RegExp(line('  FL_CD=30*60000').match(/FL_KEY_RE=(\/.*?\/),/)[1].slice(1,-1));assert.ok(re.test('greywater:63:1234:5'));
});

test('a trench lane deals the trench\'s kinds by tw, never a storm\'s or a season\'s',()=>{
  const FL_KINDS={pearls:{ds:1,bd:0,w:2},whales:{ds:1,bd:0,sea:0},armada:{ds:1,bd:3,w:0,tw:1},smokers:{ds:1,bd:3,w:0,tw:1},leviathan:{ds:1,bd:3,w:0,tw:0.8}};
  const G0={L:1,TL:1,lanes:[[[1,2],[3],[4]]],tl:[[50,51,52]]};
  const ctx={Math,FL_LANES:8,DS_MAXL:48,SOUTH:false,dsGrid:()=>G0,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),FL_KINDS,FL_KEYS:Object.keys(FL_KINDS),flMemo:new Map(),REG:{id:'t'},
    rng:h=>{let a=h>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};},hash:s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7),
    seaPhase:()=>0,flEra:()=>0,dsWxAt:k=>{if(k>=56)throw new Error('no storms in the trench');return null;},wxPhrase:()=>''};
  vm.createContext(ctx);
  vm.runInContext([cut('const DS_TR=[','\nconst DS_LATE='),cut('function dsLanes(e){','/* the stretches of a deep lane k'),cut('function dsSite(seg){','/* the deep-sea finds alive at t')].join('\n').replace(/^(const|let) /gm,'var '),ctx);
  assert.deepEqual(J(ctx.DS_TR_KINDS),['armada','smokers','leviathan']);assert.deepEqual(J(ctx.DS_PLAIN),['pearls'],'the plain kinds as before');
  const seen=new Set();
  for(let j=0;j<60;j++){const s=ctx.dsSite({k:56,f:1,j,b:j*1000,L:1000,sea:j%5===0?0:-1});assert.ok(ctx.DS_TR_KINDS.includes(s.kind),s.kind);assert.ok([50,51,52].includes(s.c));assert.equal(s.bd,3);seen.add(s.kind);}
  assert.equal(seen.size,3,'all three turn up');
  for(let j=0;j<30;j++){const s=ctx.dsSite({k:8,f:1,j,b:j*1000,L:1000,sea:-1});assert.ok(!ctx.DS_TR_KINDS.includes(s.kind));}
});

test('a voyage\'s record keeps an Abyssal Yard\'s level and haul, its ship, and a curio of the trench',()=>{
  const NOW=Date.UTC(2026,11,13,12),ctx={Math,Number,Array,DAY:864e5,DS_HM_MAX:420,FL_KINDS:{armada:{}},flNow:()=>NOW,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),NORM_HOOKS:[]};
  vm.createContext(ctx);
  vm.runInContext([cut('const FL_H=3600e3,','\n/* lanes 0 to 7').replace(/^const /,'var '),line('function flPartyOk(p)'),cut('function flNorm(a){','\nNORM_HOOKS.push')].join('\n'),ctx);
  const e={k:'tt:56:1:2',s:NOW-3600e3,a:NOW-1800e3,r:12,m:3,hb:400,hm:350,hl:9,sh:2,cu:'tt-crown',kd:'armada'};
  const [o]=ctx.flNorm([e]);
  assert.equal(o.hm,350);assert.equal(o.hl,9);assert.equal(o.sh,2);assert.equal(o.cu,'tt-crown');
  const [x]=ctx.flNorm([{...e,hm:999,hl:12,sh:3,cu:'zz-crown'}]);
  assert.equal(x.hm,420,'×4.2 at most (×3.5, and a fifth more with research)');assert.equal(x.hl,9);assert.equal(x.sh,undefined);assert.equal(x.cu,undefined);
});
