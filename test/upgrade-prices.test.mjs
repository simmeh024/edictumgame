// The owner's price workbooks of 22 and 26 December 2026: fifteen buildings whose every upgrade step has a price of its own
// (UP_PRICE, game/parts/js/2026-12-22-upgrade-prices.js), and the new build, retool and hour figures of the others.
// Since 31 December 2026 the buildings that unlock from 50 million people pay twice the rule's price (UP_DEAR, the same part).
// Prices here are the ones the game shows (food, timber and oil with their 20%). The real tables and price functions,
// the wrapped ones included, evaluated together. Run with: node --test test/upgrade-prices.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource(),read=f=>readFileSync(new URL('../game/parts/js/'+f,import.meta.url),'utf8');
const PART=read('2026-12-22-upgrade-prices.js');
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert.ok(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const line=start=>{const a=source.indexOf('\n'+start);assert.ok(a>0,`the game still has ${start}`);return source.slice(a+1,source.indexOf('\n',a+1));};
const plain=v=>JSON.parse(JSON.stringify(v)),eq=(a,b,m)=>assert.deepEqual(plain(a),b,m);
/* a building's or a tier's own literals, wherever they stand */
const lit=re=>{const m=source.match(re);assert.ok(m,String(re));return {cost:vm.runInNewContext('('+m[1]+')'),h:+m[2]};};
const bld=k=>lit(new RegExp(`[\\n{,] *${k}:\\{n:'(?:(?!\\{n:')[\\s\\S])*?cost:(\\{[^}]*\\}),h:([\\d.]+)`));
const tier=n=>lit(new RegExp(`\\d:\\{n:'${n}',cost:(\\{[^}]*\\}),(?:fix:1,gold:\\d+,)?h:([\\d.]+)`));

const KEYS=['farm','sawmill','factory','harbour','tslodge','tsmason','rail','granary','mine','tsbeacon','maproom','diplo','aqueduct','dockyard','milhosp'],RES=['food','timber','iron','oil','goods'];
/* the population, in millions, some buildings unlock at (the game's own is bldUnlockAt); any other: from the start */
const AT={observ:49.9,keyhall:50,exchange:50,power:75,customs:75,vfarm:500};
function load({cost=1,research=0}={}){
  const c=vm.createContext({Math,Object,RES,cxBuildK:()=>1,bHours:()=>4,cabFx:n=>({cost:n?cost:1,build:1}),rsFxN:()=>({cost:research}),
    LND_RULES:{max:70,adm:{cap:2,h:2,hHex:3,beach:4,fast:0.8,def:1.25,near:6,bat:8}},DS_BLOCK_R:4,DS_TR:[13,15],BUILDINGS:{},bldUnlockAt:k=>AT[k]||5,upCut:n=>(n?cost:1)*(1-research)});
  for(const k of [...KEYS,'market',...Object.keys(AT)])c.BUILDINGS[k]={n:k,...bld(k)};
  vm.runInContext([line('function bMaterialCost('),line('function bCost('),cut('const CX_UG=[','\nconst CX_WALL='),cut('const BTIER={','\nconst TIER_ROMAN='),
    cut('function bTier(k,t){','/* what a building does at its tier'),line('function cxUpList('),line('function cxUpQuote('),line('const tierUgWords='),
    cut('const EL_FX=','\nfunction elLv('),
    cut('Object.assign(BTIER,{\n  farm:{2:','\n/* ').replace(/\n(?:function|const)[\s\S]*$/,''),cut('Object.assign(BTIER.harbour,{3:','\n\n/* ── the Museum'),
    cut('Object.assign(BTIER,{maproom:','/* ── the nation\'s Map Room'),PART,
    'this.UP_PRICE=UP_PRICE;this.BTIER=BTIER;this.tierUgWords=tierUgWords;'].join('\n'),c);
  return c;
}

test('fifteen buildings, every tier they have, five steps of five whole numbers, no step asking less than the one before',()=>{
  const c=load();
  assert.deepEqual(Object.keys(c.UP_PRICE),KEYS);
  for(const k of KEYS){
    const T=c.UP_PRICE[k];
    assert.deepEqual(Object.keys(T),['1',...Object.keys(c.BTIER[k]||{})],k+' has a price at every tier it can reach');
    for(const t in T){
      assert.equal(T[t].length,5);
      T[t].forEach((s,i)=>{assert.equal(s.length,5);assert.ok(s.every(v=>Number.isInteger(v)&&v>=0),`${k} ${t}.${i+1}`);
        if(i)assert.ok(s.every((v,r)=>v>=T[t][i-1][r]),`${k} ${t}.${i+1} asks no less than the step before`);});
    }
  }
});

test('the steps cost what the owner typed',()=>{
  const c=load(),q=(k,to,t)=>c.cxUpQuote({},{},k,to,t).cost;
  eq(q('farm',1,1),{timber:8,iron:4,goods:3});eq(q('farm',5,2),{food:25,timber:110,iron:65,oil:10,goods:40});
  eq(q('sawmill',5,1),{food:120,timber:25,oil:5,goods:18});eq(q('sawmill',5,2),{food:700,timber:50,oil:10,goods:50});
  eq(q('factory',1),{food:50,timber:22,iron:10},'no tier given is tier I');eq(q('factory',5,2),{food:350,timber:400,iron:188,oil:50,goods:40});
  eq(q('harbour',5,1),{food:150,timber:46,iron:27});eq(q('harbour',5,2),{food:500,timber:92,iron:54,oil:120});
  eq([1,2,3,4,5].map(u=>q('harbour',u,3).food),[800,1200,1500,2000,2705]);eq([1,2,3,4,5].map(u=>q('harbour',u,3).oil),[150,300,400,700,950]);
  eq(q('tslodge',5,2),{food:600,timber:74,iron:459,goods:52});eq(q('tsmason',5,2),{timber:74,iron:176,goods:52});
  eq(q('rail',3,1),{food:88,timber:23,iron:30,goods:12});eq(q('granary',5,1),{food:120,timber:190,iron:90,oil:250,goods:22});
});

test('the second workbook: food for the steps, and totals typed for a building spread over its five steps',()=>{
  const c=load(),q=(k,to,t)=>c.cxUpQuote({},{},k,to,t).cost,all=(k,r,t=1)=>[1,2,3,4,5].map(u=>q(k,u,t)[r]||0),sum=(...a)=>all(...a).reduce((x,y)=>x+y,0);
  eq(all('sawmill','food'),[33,44,55,89,120]);eq(all('sawmill','food',2),[200,250,300,350,700]);
  eq(all('tslodge','food'),[50,88,170,300,600]);eq(all('tslodge','food',2),[90,120,200,300,600]);
  eq(all('aqueduct','food'),[4,8,12,33,80]);eq(all('aqueduct','timber'),[9,12,23,55,88]);
  eq(q('mine',1,1),{food:15,timber:9},'the Iron Mine’s first step takes no iron');
  /* building, tier, resource, the total typed */
  for(const [k,t,r,v] of [['tsbeacon',1,'food',250],['tsbeacon',2,'food',750],['rail',1,'goods',64],['maproom',1,'food',400],['maproom',2,'food',1200],['maproom',3,'food',2700],
    ['diplo',1,'timber',590],['diplo',1,'oil',120],['dockyard',1,'food',340],['milhosp',1,'food',650]])assert.equal(sum(k,r,t),v,`${k} ${t} ${r}`);
  eq([1,2,3,4,5].map(u=>c.cxUpQuote({},{},'maproom',u,3).gold),[1,1,1,2,2],'the gold bars stay');
});

test('hours and gold bars stay as they were, and other buildings keep the rule',()=>{
  const c=load();
  eq([1,2,3,4,5].map(u=>c.cxUpQuote({},{},'harbour',u,3).gold),[4,8,15,25,38]);assert.equal(c.cxUpQuote({},{},'harbour',5,2).gold,undefined);
  eq([1,5].map(u=>c.cxUpQuote({},{},'factory',u,1).hours),[2,9.6]);assert.equal(c.cxUpQuote({},{},'factory',5,2).hours,14.4);
  eq(c.cxUpQuote({},{},'market',5,1).cost,{timber:22,iron:8,goods:26});eq(c.cxUpList('market',5,0,1),{timber:22,iron:8,goods:26});
});

test('the most a kept price can be is the list price; a raise to an old level keeps its old rule',()=>{
  const c=load();
  for(const k of KEYS)for(const t in c.UP_PRICE[k])for(let u=1;u<=5;u++)eq(c.cxUpList(k,u,0,+t),plain(c.cxUpQuote({},{},k,u,+t).cost),`${k} ${t}.${u}`);
  eq(c.cxUpList('farm',0,1.5),{timber:16,iron:5,goods:9});
});

test('the cabinet and research still change what a nation pays, rounded up',()=>{
  eq(load({cost:0.9}).cxUpQuote({},{},'factory',5,2).cost,{food:315,timber:360,iron:170,oil:45,goods:36});
  eq(load({cost:0.9,research:0.1}).cxUpQuote({},{},'factory',5,2).cost,{food:284,timber:324,iron:153,oil:41,goods:33});
  eq(load({cost:0.9,research:0.1}).cxUpList('factory',5,0,2),{food:350,timber:400,iron:188,oil:50,goods:40},'the list price has no discount');
});

test('upgrades of a building that unlocks from 50 million people cost twice the rule’s price, at every tier',()=>{
  const c=load(),q=(k,to,t)=>plain(c.cxUpQuote({},{},k,to,t).cost),x2=o=>Object.fromEntries(Object.entries(o).map(([r,v])=>[r,v*2]));
  assert.deepEqual(vm.runInContext('[UP_DEAR_AT,UP_DEAR]',c).join(),'50,2');
  eq(q('keyhall',1,1),{timber:48,iron:58,goods:58});eq(q('keyhall',5,1),{timber:220,iron:252,goods:260});eq(q('customs',5,1),{timber:148,iron:96,goods:130});
  eq(q('power',5,1),{timber:76,iron:200,oil:54});eq(q('vfarm',5,1),{food:214,timber:666,iron:886,oil:106,goods:304});
  /* the same building, unlocked just below 50 million: half of it, and the same hours */
  const at=AT.keyhall,dear=[1,2,3,4,5].map(u=>c.cxUpQuote({},{},'keyhall',u,2));
  try{AT.keyhall=49.9;[1,2,3,4,5].forEach(u=>{const o=c.cxUpQuote({},{},'keyhall',u,2);eq(dear[u-1].cost,x2(plain(o.cost)));assert.equal(dear[u-1].hours,o.hours);});}finally{AT.keyhall=at;}
  eq(q('market',5,1),{timber:22,iron:8,goods:26},'a building from the start pays what it did');
  /* the refund's limit follows, and a raise to an old level keeps its old rule */
  for(const k of ['keyhall','power','customs','vfarm'])for(let u=1;u<=5;u++)eq(c.cxUpList(k,u,0,1),q(k,u,1),k+' '+u);
  eq(c.cxUpList('keyhall',0,1.5),{timber:76,iron:87,goods:90});
  /* a step with a price of its own is asked as typed, whenever its building unlocks */
  try{AT.farm=50;eq(q('farm',1,1),{timber:8,iron:4,goods:3});eq(c.cxUpList('farm',1,0,1),{timber:8,iron:4,goods:3});}finally{delete AT.farm;}
});

test('the Stock Exchange’s economy levels cost twice as much; the Market Hall’s do not',()=>{
  const c=load(),q=(k,l)=>c.elQuote({},{},k,l);
  eq(q('exchange',1).cost,{timber:88,iron:54,goods:162});eq(q('exchange',2).cost,{timber:114,iron:72,goods:212});
  eq(q('market',1).cost,{food:30,timber:27,goods:22});
  for(const k of ['exchange','market'])for(let l=1;l<=12;l++)eq(c.elList(k,l),plain(q(k,l).cost),k+' '+l);
});

test('the retool’s words: dearer than before, where the steps are not simply twice the first ones',()=>{
  const c=load();
  assert.match(c.tierUgWords(c.BTIER.factory[2]),/^each dearer than at the tier before and taking half as long again$/);
  assert.match(c.tierUgWords(c.BTIER.harbour[3]),/^each dearer than at the tier before and taking twice as long, with gold bars/);
  assert.match(c.tierUgWords(c.BTIER.market[2]),/^each costing twice as much and taking half as long again$/);
});

test('the build prices, retools and hours the owner changed, as the game shows them',()=>{
  const c=load(),show=({cost,h})=>[c.bMaterialCost(plain(cost)),h];
  const B={farm:[{timber:15,goods:6},2],sawmill:[{food:24,goods:8},2],mine:[{food:30,timber:24},2],oilwell:[{food:5,timber:12,iron:15},6],
    vfarm:[{food:50,timber:220,iron:150,oil:24,goods:70},8],cannery:[{food:10,timber:20,iron:15,goods:4},4],diplo:[{timber:56,iron:25,goods:30},6],
    armoury:[{timber:18,iron:78,oil:50,goods:10},6],dockyard:[{timber:36,iron:66,oil:75,goods:5},5],milhosp:[{timber:18,iron:50,oil:95,goods:20},5],staffhq:[{timber:72,iron:120,oil:120,goods:40},12]};
  for(const k in B)eq(show(bld(k)),B[k],k);
  const T={'Grand Port':[{timber:192,iron:60,oil:174,goods:80},24],'Model Farms':[{timber:400,iron:120,goods:60},12],'Grand Bazaar':[{timber:180,iron:90,goods:150},24],'General Hospital':[{food:350,timber:144,iron:40,goods:140},24],
    'New Town':[{food:100,timber:216,iron:60,oil:120,goods:60},16],'Theatre District':[{timber:388,iron:261,goods:160},24],'Royal Chart House':[{food:500,timber:72,iron:20,goods:120},16],
    'Exchequer':[{food:500,timber:144,iron:30,goods:120},24],'Board of Customs':[{food:500,timber:144,iron:30,goods:120},24],'Accountancy':[{food:500,timber:144,iron:30,goods:120},24],
    'Bullion Exchange':[{food:500,timber:120,iron:100,goods:80},24],'People’s Bank':[{food:500,timber:144,iron:30,goods:120},24],'High Command':[{food:1000,timber:540,iron:150,oil:96,goods:100},24]};
  for(const n in T)eq(show(tier(n)),T[n],n);
  assert.equal(tier('Sovereign Port').h,32);eq(tier('Imperial Atlas Office'),{cost:{food:2500,timber:300,iron:150,oil:150,goods:600},h:32},'as it stands, no 20% on it');
});
