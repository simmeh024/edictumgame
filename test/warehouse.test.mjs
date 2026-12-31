import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parse} from 'acorn';
import { gameSource } from '../game/source.mjs';
const source=gameSource(),code=source.slice(source.indexOf('<script>')+8,source.lastIndexOf('</script>'));
const tree=parse(code,{ecmaVersion:'latest'}),functions=new Map();let issues;
function walk(node){if(!node||typeof node!=='object')return;if(node.type==='FunctionDeclaration')functions.set(node.id.name,code.slice(node.start,node.end));if(node.type==='VariableDeclarator'&&node.id?.name==='ISSUES')issues=node.init;for(const [k,v] of Object.entries(node))if(k!=='start'&&k!=='end'){if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);}}
walk(tree);
const edictNodes=issues.elements.filter(n=>n?.properties?.some(p=>p.key?.name==='id'&&['warehouse-racking','warehouse-archives'].includes(p.value?.value)));
const NOW=1800000000000,DAY=864e5,RES=['food','timber','iron','oil','goods'];
const json=v=>JSON.parse(JSON.stringify(v));
function fixture(){
 const n={name:'Storeland',seed:'one',founded:1,loc:0,stock:Object.fromEntries(RES.map(r=>[r,0])),stockAt:NOW-DAY,cities:[],policies:{},s:{econ:50,safety:50,culture:50,sci:50,tax:50,weird:50},log:[],lcb:0},other={name:'Otherland',seed:'two',founded:2,cities:[],policies:{}};
 const world={list:[{id:'me',n},{id:'other',n:other}],byId:{me:0,other:1},owner:new Int16Array(30).fill(0),occ:new Uint8Array(30)};
 class FixedDate extends Date{static now(){return NOW;}}
 const c=vm.createContext({Date:FixedDate,DAY,RES,MAX_CITIES:14,STOCK_CAP:400,regMs:ms=>ms,START_STOCK:n.stock,BUILDINGS:{},POLICIES:{},NORM_HOOKS:[],COMMIT_HOOKS:[],HELP_EXT:[],document:{addEventListener(){}},
  num0:v=>typeof v==='number'&&Number.isFinite(v)?v:0,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),cityList:n=>n.cities||[],territory:()=>world,b1Mine:x=>x.seed===n.seed,myId:()=> 'me',b1Now:()=>NOW,
  bCost:()=>({timber:30,iron:20,goods:15}),bGold:()=>0,bShort:()=>[],bCostText:()=>'30 timber, 20 iron, 15 goods',cabFx:()=>({build:1}),upCut:()=>1,cityLabel:(n,c)=>c.nm||'Capital',conflictsOf:()=>[],setMonarchy(){},gcAdvance(){},wbOf:()=>0,pdAdd(){},pdBoost(){},STATS:{},PD_OVER:0,stockRates:()=>Object.fromEntries(RES.map(r=>[r,400]))});
 const start=source.indexOf('const WH_BONUS='),end=source.indexOf('/* ── navigation memory,',start);assert(start>0&&end>start);
 vm.runInContext(functions.get('bMaterialCost')+'\n'+source.slice(start,end)+'\nthis.bonuses=WH_BONUS;',c);
 vm.runInContext(functions.get('stockNow')+'\n'+functions.get('applyEffects')+'\nthis.edicts=['+edictNodes.map(n=>code.slice(n.start,n.end)).join(',')+'];',c);
 const warehouse=(cell,more={})=>{const b={k:'warehouse',s:NOW-3*DAY,d:NOW-2*DAY,a:1,...more};n.cities.push({id:'c'+cell,c:cell,nm:'City '+cell,b:[b]});return b;};
 return {n,other,world,c,warehouse};
}
test('a nation without a warehouse retains 400 capacity',()=>{const {n,c}=fixture();assert.equal(c.stockCap(n,NOW),400);assert.equal(c.whHasOwn(n),false);});
test('construction grants no storage before completion',()=>{const {n,c,warehouse}=fixture();warehouse(0,{d:NOW+1000});assert.equal(c.stockCap(n,NOW),400);assert.equal(c.whHasOwn(n),false);});
test('warehouse tiers add 400, 1200, 2400, 4400 and 7400 per resource',()=>{const {n,c,warehouse}=fixture(),b=warehouse(0);for(let i=0;i<5;i++){b.wl=i;assert.equal(c.stockCap(n,NOW),400+[400,1200,2400,4400,7400][i]);}});
test('different city warehouses add together without double counting duplicate cities',()=>{const {n,c,warehouse}=fixture();warehouse(0,{wl:2});warehouse(5,{wl:1});n.cities.push({...n.cities[0]});assert.equal(c.stockCap(n,NOW),400+2400+1200);});
test('lost warehouses stop contributing and captured warehouses work for their holder',()=>{const {n,other,world,c,warehouse}=fixture();warehouse(0,{wl:1});world.owner[0]=1;world.occ[0]=1;assert.equal(c.stockCap(n,NOW),400);assert.equal(c.stockCap(other,NOW),1600);});
test('unfinished upgrade retains the previous tier until its timer ends',()=>{const {n,c,warehouse}=fixture();warehouse(0,{wl:0,wu:{l:1,s:NOW-3600000,d:NOW+3600000,c:{timber:60}}});assert.equal(c.stockCap(n,NOW),800);assert.equal(c.stockCap(n,NOW+3600000),1600);});
test('upgrade material prices double at each tier (and 20% more since 2026-11-16), with increasing times',()=>{const {n,c}=fixture();let hours=0;for(let i=1;i<=4;i++){const q=c.whQuote(n,i);assert.deepEqual(json(q.cost),{timber:Math.ceil(36*2**i*1.2-1e-9),iron:24*2**i,goods:18*2**i,...(i>1?{food:i*100}:{})});assert(q.hours>hours);hours=q.hours;}});
test('offline production cannot use a warehouse before it completes',()=>{const {n,c,warehouse}=fixture();warehouse(0,{d:NOW-DAY/2});const stock=c.stockNow(n,NOW);assert.equal(stock.food,400);n.stock.food=350;assert.equal(c.stockNow(n,NOW).food,600);});
test('offline accrual splits an upgrade at its actual completion time',()=>{const {n,c,warehouse}=fixture();n.stock.food=700;warehouse(0,{wl:0,wu:{l:1,s:NOW-2*DAY,d:NOW-DAY/2,c:{timber:60}}});assert.equal(c.stockNow(n,NOW).food,1000);});
test('final upgrade awards two credits once, including after serializing and reloading',()=>{const {n,c,warehouse}=fixture();const b=warehouse(0,{wl:3,wu:{l:4,s:NOW-DAY,d:NOW-1000,c:{timber:480}}});c.whSync(n,NOW);assert.equal(n.lcb,2);assert.equal(b.wl,4);assert.equal(b.wr,1);assert(!b.wu);c.whSync(n,NOW);assert.equal(n.lcb,2);const loaded=json(n);c.whSync(loaded,NOW);assert.equal(loaded.lcb,2);});
test('each separate warehouse can award its own final-tier credits',()=>{const {n,c,warehouse}=fixture();warehouse(0,{wl:4});warehouse(5,{wl:4});c.whSync(n,NOW);assert.equal(n.lcb,4);c.whSync(n,NOW);assert.equal(n.lcb,4);});
test('stored resources survive capacity loss without generating more over the cap',()=>{const {n,c,warehouse}=fixture();warehouse(0,{wl:4});n.stock.food=7000;n.whPeak=7800;n.cities=[];assert.equal(c.stockCap(n,NOW),400);assert.equal(c.stockNow(n,NOW).food,7000);assert.equal(c.whLoadCap(n),7800);assert.equal(c.stockLimit(n,'food',7100),7000);});
test('refunds and gifts can fill the expanded capacity',()=>{const {n,c,warehouse}=fixture();warehouse(0);n.stock.iron=450;assert.equal(c.stockLimit(n,'iron',600),600);assert.equal(c.stockLimit(n,'iron',999),800);});
test('malformed upgrades and tier jumps cannot survive normalization',()=>{const {c}=fixture();for(const wu of [{l:4,s:NOW,d:NOW+DAY,c:{iron:5}},{l:1,s:NOW,d:NOW,c:{iron:5}},{l:1,s:NaN,d:NOW+DAY,c:{iron:5}}])assert(!c.whExtras({k:'warehouse',wl:0,d:NOW-DAY,wu}).wu);assert.equal(c.whExtras({k:'warehouse',wl:999}).wl,4);assert.deepEqual(json(c.whExtras({k:'farm',wl:4})),{});});
test('valid pending upgrades and final reward markers round-trip',()=>{const {c}=fixture(),b={k:'warehouse',d:NOW-DAY,wl:2,wr:1,wu:{l:3,s:NOW,d:NOW+DAY,c:{timber:240,iron:160}}};assert.deepEqual(json(c.whExtras(b)),{wl:2,wr:1,wu:b.wu});});
test('two real warehouse edicts are gated by a completed, held warehouse',()=>{const {n,c,warehouse,world}=fixture();assert.equal(c.edicts.length,2);assert(c.edicts.every(e=>!e.req(n)));const b=warehouse(0,{d:NOW+1000});assert(c.edicts.every(e=>!e.req(n)));b.d=NOW-1000;assert(c.edicts.every(e=>e.req(n)));world.owner[0]=1;assert(c.edicts.every(e=>!e.req(n)));});
test('edict choices add or remove exactly 200 capacity and do not multiply per warehouse',()=>{const {n,c,warehouse}=fixture();warehouse(0);warehouse(5);const cap=c.stockCap(n,NOW);c.applyEffects(n,c.edicts[0].o[0].e);assert.equal(c.stockCap(n,NOW),cap+200);c.applyEffects(n,c.edicts[1].o[0].e);assert.equal(c.stockCap(n,NOW),cap);c.applyEffects(n,c.edicts[0].o[1].e);assert.equal(c.stockCap(n,NOW),cap-200);});

test('warehouse credit rewards extend the bonus limit and survive normalization',()=>{const {n,c,warehouse}=fixture();n.lcb=30;warehouse(0,{wl:4});c.whSync(n,NOW);assert.equal(n.lcb,32);assert.equal(c.whCreditCap(n),32);const loaded={cities:[]};for(const hook of c.NORM_HOOKS)hook(loaded,json(n));assert.equal(loaded.whLc,2);assert.equal(c.whCreditCap(loaded),32);assert.equal(c.whCreditCap({whLc:Infinity}),30);});

test('withdrawing a Games bid refunds into expanded Warehouse storage',()=>{const {n,c,warehouse}=fixture();warehouse(0);n.stock.iron=600;n.stockAt=NOW;n.games={bids:[{e:2}]};Object.assign(c,{S:{nation:n},edOf:()=>1,c3MyBid:()=>n.games.bids[0],c3Back:()=>({iron:50}),clone:json,roundStock:json,edName:()=> 'Games',commit:v=>{c.saved=v;},render(){},costText:()=> '50 iron',toast(){}});vm.runInContext(functions.get('c3Withdraw'),c);c.c3Withdraw();assert.equal(c.saved.stock.iron,650);assert.equal(c.saved.games.bids.length,0);});


test('builders and Warehouse upgrades can work at the same time, in either order',()=>{
  const {n,c,warehouse}=fixture();
  const b=warehouse(0,{wl:0,wu:{l:1,s:NOW-1000,d:NOW+3600000,c:{timber:60}}});
  const rec=n.cities[0],ct={id:rec.id,c:rec.c,fn:n,fid:'me',hi:0,active:true,rec,done:['warehouse','factory'],prog:[],dist:[]};
  rec.b.push({k:'factory',d:NOW-DAY,tu:{d:NOW+7200000}});
  Object.assign(c,{S:{nation:n},pgAvailable:()=>true,bldUnlocked:()=>true,bldProblemX:()=>null,nationHas:()=>false,blkProblem:()=>null,lacking:()=>[],depOf:()=>({}),isCoastal:()=>true});
  c.BUILDINGS.farm={};
  vm.runInContext(functions.get('buildProblem'),c);
  assert.equal(c.buildProblem(n,ct,'farm',{}),null,'a Warehouse upgrade does not block idle builders');
  delete b.wu;ct.prog.push({k:'farm',s:NOW,d:NOW+3600000});
  assert.equal(c.whUpgradeProblem(n,ct,{},NOW),'','an ongoing building does not block a Warehouse upgrade');
});


test('idle builders start a paid building while a Warehouse upgrade and Factory retool continue',()=>{
  const {n,c,warehouse}=fixture();
  const wh=warehouse(0,{wl:0,wu:{l:1,s:NOW-1000,d:NOW+3600000,c:{timber:60}}});
  const rec=n.cities[0];rec.b.push({k:'factory',s:NOW-DAY*2,d:NOW-DAY,tu:{l:2,s:NOW-1000,d:NOW+7200000}});
  const ct={id:rec.id,c:rec.c,fn:n,fid:'me',hi:0,active:true,rec,done:['warehouse','factory'],prog:[],dist:[]};
  n.stock={food:100,timber:100,iron:100,oil:100,goods:100};
  Object.assign(c,{S:{nation:n},myCityStates:()=>({T:{},mine:[ct]}),slotsOf:()=>4,stockNow:x=>({...x.stock}),
    pgAvailable:()=>true,bldUnlocked:()=>true,bldProblemX:()=>null,nationHas:()=>false,blkProblem:()=>null,lacking:()=>[],
    ensureCities:x=>x,clone:json,qbMs:()=>0,qbNth:()=>4,cxHours:()=>2,roundStock:json,fmtDur:()=> '2 hours',render(){},toast(){},
    commit:x=>{c.saved=x;}});
  c.BUILDINGS.farm={n:'Farm Estates'};
  vm.runInContext(functions.get('buildProblem')+'\n'+functions.get('startBuild'),c);
  c.startBuild(rec.id,'farm');
  const result=c.saved.cities[0];
  assert.ok(result.b.find(x=>x.k==='farm'&&x.s===NOW&&x.d===NOW+7200000));
  assert.deepEqual(json(result.b.find(x=>x.k==='warehouse').wu),json(wh.wu));
  assert.equal(result.b.find(x=>x.k==='factory').tu.d,NOW+7200000);
  assert.equal(c.saved.stock.timber,70);
});


test('a building can join its builders’ queue while a Warehouse upgrade runs',()=>{
  const {n,c,warehouse}=fixture();
  warehouse(0,{wl:0,wu:{l:1,s:NOW-1000,d:NOW+3600000,c:{timber:60}}});
  const rec=n.cities[0],current={k:'market',s:NOW-1000,d:NOW+3600000};rec.b.push(current);
  const ct={id:rec.id,c:rec.c,fn:n,fid:'me',hi:0,active:true,rec,done:['warehouse'],prog:[current],dist:[]};
  n.stock={food:100,timber:100,iron:100,oil:100,goods:100};
  Object.assign(c,{S:{nation:n},slotsOf:()=>4,bqRoomWhy:()=>'',stockNow:x=>({...x.stock}),pgAvailable:()=>true,
    bldUnlocked:()=>true,bldProblemX:()=>null,nationHas:()=>false,blkProblem:()=>null,lacking:()=>[],ensureCities:x=>x,
    clone:json,qbMs:()=>0,qbNth:()=>4,cxHours:()=>2,roundStock:json,fmtDur:()=> '1 hour',render(){},toast(){},
    costText:()=> 'materials',ddQueueNote:()=>'',commit:x=>{c.saved=x;}});
  c.BUILDINGS.farm={n:'Farm Estates'};
  vm.runInContext(functions.get('buildProblem')+'\n'+functions.get('c3Queue'),c);
  c.c3Queue(ct,'farm');
  const building=c.saved.cities[0].b.find(x=>x.k==='farm');
  assert.equal(building.s,current.d);assert.equal(building.d,current.d+7200000);assert.equal(building.q,1);
  assert.equal(c.saved.stock.timber,70);
});


/* the size surcharge on Warehouse upgrades (2026-12-13): a band by hexes held, plus 5% for every working Warehouse after the first, at most 30% */
test('size bands add 0, 5, 10 or 15% to upgrades by hexes held',()=>{
  const {n,c,warehouse}=fixture();warehouse(0);
  for(const [hx,pct,band] of [[0,0,'Small'],[499,0,'Small'],[500,5,'Medium'],[1999,5,'Medium'],[2000,10,'Large'],[4999,10,'Large'],[5000,15,'Huge'],[7000,15,'Huge']]){
    c.hexesHeld=()=>hx;const s=c.whSur(n,NOW);assert.equal(s.pct,pct,`${hx} hexes`);assert.equal(s.band,band,`${hx} hexes`);}
});
test('every working Warehouse after the first adds 5% to upgrades, at most 30%',()=>{
  const {n,c,warehouse}=fixture();
  for(let k=1;k<=9;k++){warehouse(k);const s=c.whSur(n,NOW);assert.equal(s.wp,Math.min(30,5*(k-1)),`${k} warehouses`);assert.equal(s.pct,s.wp);}
});
test('unfinished and lost Warehouses do not raise the price; captured ones you hold do',()=>{
  const {n,other,c,warehouse,world}=fixture();warehouse(0);warehouse(5,{d:NOW+1000});assert.equal(c.whSur(n,NOW).wp,0,'still being built');
  warehouse(6);assert.equal(c.whSur(n,NOW).wp,5);world.owner[6]=1;assert.equal(c.whSur(n,NOW).wp,0,'lost');
  world.owner[6]=0;other.cities.push({id:'x9',c:9,nm:'Taken',b:[{k:'warehouse',s:NOW-3*DAY,d:NOW-2*DAY}]});world.owner[9]=0;world.occ[9]=1;assert.equal(c.whSur(n,NOW).wp,10,'captured and held');
});
test('the surcharge is added on top of each tier price, rounded up per resource',()=>{
  const {n,c,warehouse}=fixture();for(let k=0;k<4;k++)warehouse(k);c.hexesHeld=()=>2400;
  const q=c.whQuote(n,4);assert.equal(q.sur.pct,25);
  assert.deepEqual(json(q.base),{food:400,timber:692,iron:384,goods:288});assert.deepEqual(json(q.extra),{food:100,timber:173,iron:96,goods:72});assert.deepEqual(json(q.cost),{food:500,timber:865,iron:480,goods:360});
  c.hexesHeld=()=>600;assert.deepEqual(json(c.whQuote(n,1).cost),{timber:105,iron:58,goods:44},'5% + 15% of 87/48/36');
  for(let k=4;k<12;k++)warehouse(k+10);c.hexesHeld=()=>7000;const top=c.whQuote(n,4);assert.equal(top.sur.pct,45,'15% + 30% at most');assert.deepEqual(json(top.cost),{food:580,timber:1004,iron:557,goods:418});
});
test('a small nation with one Warehouse pays the plain price and sees no surcharge line',()=>{
  const {n,c,warehouse}=fixture();warehouse(0);c.hexesHeld=()=>320;const q=c.whQuote(n,2);
  assert.deepEqual(json(q.cost),json(q.base));assert.deepEqual(json(q.extra),{food:0,timber:0,iron:0,goods:0});assert.equal(c.whSurText(q),'');
});
test('the upgrade panel names the surcharge and what it costs',()=>{
  const {n,c,warehouse}=fixture();warehouse(0);warehouse(5);warehouse(6);
  Object.assign(c,{hexesHeld:()=>2400,fmt0:v=>Math.round(v).toLocaleString('en-US'),costText:x=>RES.filter(r=>x[r]).map(r=>x[r]+' '+r).join(', ')});
  assert.equal(c.whSurText(c.whQuote(n,4)),'Includes +20%: Large nation (2,400 hexes) +10%, 2 Warehouses after your first +10%. That is 80 food, 139 timber, 77 iron, 58 goods extra.');
  c.hexesHeld=()=>100;assert.equal(c.whSurText(c.whQuote(n,4)),'Includes +10%: 2 Warehouses after your first +10%. That is 40 food, 70 timber, 39 iron, 29 goods extra.');
});
test('an upgrade keeps the surcharged price it started with, and cancelling returns half of it',()=>{
  const {n,c,warehouse}=fixture();warehouse(0);warehouse(5);warehouse(6);
  const rec=n.cities[0],ct={id:rec.id,c:rec.c,fn:n,fid:'me',hi:0,active:true,nm:rec.nm};n.stock={food:0,timber:900,iron:900,oil:0,goods:900};n.stockAt=NOW;
  Object.assign(c,{S:{nation:n},hexesHeld:()=>2400,myCityStates:()=>({mine:[ct]}),stockNow:x=>({...x.stock}),lacking:(cost,st)=>Object.keys(cost).filter(r=>cost[r]>(st[r]||0)),list:a=>a.join(', '),
    ensureCities:x=>x,clone:json,roundStock:json,saveSoon(){},render(){},toast(){},fmtDur:()=>'8 hours',commit:x=>{c.saved=x;c.S.nation=x;ct.fn=x;}});
  c.whUpgrade(rec.id);const b=c.saved.cities[0].b[0];
  assert.deepEqual(json(b.wu.c),{timber:105,iron:58,goods:44});assert.equal(c.saved.stock.timber,795);assert.equal(c.saved.stock.iron,842);
  c.hexesHeld=()=>7000;assert.deepEqual(json(c.whExtras(b).wu.c),{timber:105,iron:58,goods:44},'growing later does not change what was paid');
  c.whCancel(rec.id);assert.equal(c.saved.stock.timber,795+52);assert.equal(c.saved.stock.iron,842+29);
});
