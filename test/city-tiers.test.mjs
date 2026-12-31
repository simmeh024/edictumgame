// Tiers III and IV of the Production and Society buildings (31 December 2026, game/parts/js/
// 2026-12-31-city-tiers-three-four.js, docs/city-tiers.md): which buildings have them, that every step takes gold and costs
// more than the one before, that a line keeps its key and never makes less after a retool, that the lines' own effects
// rise a step a tier, and that the words on a card are the figures the game uses. The game's own code, piece by piece.
// Run with: node --test test/city-tiers.test.mjs
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const line=start=>{const a=source.indexOf(start);assert.ok(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a));};
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert.ok(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const DAY=864e5,NOW=1_800_000_000_000,sum=a=>a.reduce((x,y)=>x+y,0);

function load(){
  const ctx={Math,Object,Number,Array,JSON,DAY,YEAR_MS:2*DAY,RES:['food','timber','iron','oil','goods'],COMMIT_HOOKS:[],NORM_HOOKS:[],UNLOCKS:{},CZ_CHB:{},ACH:[],ACH_BY_ID:{},ACH_BY_U:{},EXP_MODS:[],window:{},
    clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),cap1:s=>s?s[0].toUpperCase()+s.slice(1):s,esc:String,cellOf:l=>l,myId:()=>'me',cityLabel:(n,c)=>c.nm,hexDist:(a,b)=>Math.abs(a-b),
    list:a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1],cabFx:()=>({cost:ctx.cut||1,build:1}),rsFxN:()=>({cost:0}),cxBuildK:()=>1,elQuote:()=>({cost:{}}),elList:()=>({}),
    LND_RULES:{max:70,adm:{cap:2,h:2,hHex:3,beach:4,fast:0.8,def:1.25,near:6,bat:8}},DS_BLOCK_R:4,DS_TR:[13,15],rareNow:(n,r)=>r==='gold'?(n&&n.au)||0:0,
    CX_MOOD_B:{theatre:10,hospital:6,market:4,housing:4,factory:-5},applyEffects:()=>{},c3CleanName:s=>s,CX_TRAITS:{},cityList:n=>(n&&n.cities)||[],mrRoom:n=>n.room||null,
    wrPopFx:()=>({l:0.01}),cxMood:()=>({v:60,parts:[]}),nbUgLine:()=>'',czCharge:k=>k,czPatSVG:p=>p,tierHelp:()=>'Help.'};
  vm.createContext(ctx);
  const own=source.slice(source.indexOf('/* ───────── tiers III and IV for Production and Society'),source.indexOf("if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.T34="));
  vm.runInContext([cut('const MILESTONES=[','\n];')+'\n];',line('function bldUnlockAt('),line('function hash('),line('function bMaterialCost('),line('function bCost('),line('function bHours('),line('function paidClean('),
    cut('const BUILDINGS={','/* ── building tiers (2026-11-16)'),
    /* the Map Room joins the buildings in another part */
    "Object.assign(BUILDINGS,{maproom:{n:'Map Room',c:'soc',h:5,cost:{timber:20,iron:5,goods:25},res:{goods:[0,1]}}});",cut('/* ── building tiers (2026-11-16)','const NEED_TXT='),
    cut('/* the five upgrade blocks','const CX_WALL='),cut('/* ug: upgrade blocks filled','function cxWallLv('),line('function cxUpgradable('),
    line('function achDef('),line('function achUs('),line('function achTwin('),cut('function czSil(','function czCharge('),
    cut('/* ── tier II for Farm Estates','/* ── gold (2026-12-06'),line('function cxUpList('),line('function cxUpQuote('),line('function tierQuote('),
    cut('Object.assign(BTIER.harbour,{3:','\n\n/* ── the Museum'),cut('Object.assign(BTIER,{maproom:{',"\n\n/* ── the nation's Map Room"),
    cut('const UP_PRICE={',"/* the retool's words"),own].join('\n').replace(/^(const|let) /gm,'var '),ctx);
  vm.runInContext('Date.now=()=>'+NOW,ctx);return ctx;
}
const G=load(),BOTH=['farm','sawmill','factory','market','hospital','housing','theatre','tslodge','tsoasis','tsbeacon','tsobserv','tsmason','tsgrain'],FOUR=[...BOTH,'harbour','maproom'];
const mats=c=>sum(Object.values(c));
const built=(k,t,ln,ug)=>({k,s:NOW-2*DAY,d:NOW-DAY,tr:t,ln,...(ug?{ug}:{})}),nation=(...b)=>({cities:b.map((x,i)=>({id:'c'+i,c:i*10,nm:'City '+i,b:[x]}))});

test('every Production and Society building with a tier II climbs to tier IV, by the names of its lines',()=>{
  const late=Object.keys(G.BTIER).filter(k=>G.BUILDINGS[k]&&['prod','soc'].includes(G.BUILDINGS[k].c));
  for(const k of late)for(const t of [3,4])assert.ok(G.bTier(k,t),`${k} has tier ${t}`);
  for(const k of BOTH){assert.equal(G.bTierNext(k,2),3);assert.equal(G.bTierNext(k,3),4);assert.equal(G.bTierNext(k,4),0);
    for(const t of [3,4])assert.deepEqual(Object.keys(G.bTier(k,t).lines),Object.keys(G.bTier(k,2).lines),k+' keeps its lines’ keys');}
  for(const k of ['harbour','maproom']){assert.equal(G.bTierNext(k,3),4);assert.deepEqual(Object.keys(G.bTier(k,4).lines),Object.keys(G.bTier(k,3).lines));}
  const names=FOUR.flatMap(k=>Object.values(G.BTIER[k]).flatMap(T=>Object.values(T.lines).map(L=>L.n)));
  assert.equal(new Set(names).size,names.length,'no two lines share a name');
});

test('gold on every step, and dear: the bars of a climb, and no step cheaper than the one before',()=>{
  const bars={3:{farm:65,sawmill:65,factory:95,market:95,hospital:95,housing:95,theatre:95},4:{farm:105,sawmill:105,factory:138,market:138,hospital:138,housing:138,theatre:138,harbour:138,maproom:67}};
  for(const k of FOUR)for(const t of [3,4]){const T=G.bTier(k,t);if(!T.steps)continue;
    assert.equal(G.t34Bars(k,t),bars[t][k]||(t===3?47:79),`${k} tier ${t}`);
    assert.ok(G.tierQuote({},{},k,t).gold>0,'the retool takes gold');
    let was=0,gold=0;for(let u=1;u<=5;u++){const q=G.cxUpQuote({},{},k,u,t),m=mats(q.cost);assert.ok(q.gold>gold,`${k} ${t}.${u} takes more gold than the step before`);assert.ok(m>was,`${k} ${t}.${u} costs more than the step before`);was=m;gold=q.gold;
      const low=G.cxUpQuote({},{},k,u,t-1);assert.ok(m>mats(low.cost),`${k} ${t}.${u} costs more than the same step a tier lower`);}
    assert.ok(Math.max(...Object.values(T.cost),...T.steps.flat())<=3000,'no step asks for more of one material than good stores hold');}
});

test('the cabinet lowers the materials, never the gold; what was paid is kept up to the list price',()=>{
  const full=G.cxUpQuote({},{},'factory',5,4);G.cut=0.8;const q=G.cxUpQuote({},{},'factory',5,4),r=G.tierQuote({},{},'factory',4);G.cut=1;
  assert.equal(q.gold,48);assert.equal(r.gold,20);assert.ok(mats(q.cost)<mats(full.cost));assert.equal(r.cost.iron,1400);
  assert.deepEqual({...G.cxUpList('factory',5,0,4)},{...full.cost});
});

test('none of these is a building of 50 million people, whose upgrades cost twice the rule; one that were would still ask its own prices',()=>{
  for(const k of FOUR)assert.ok(G.bldUnlockAt(k)<G.UP_DEAR_AT,k+' unlocks at '+G.bldUnlockAt(k));
  const own=G.cxUpQuote({},{},'factory',1,3).cost,at=G.bldUnlockAt;G.bldUnlockAt=()=>75;assert.deepEqual({...G.cxUpQuote({},{},'factory',1,3).cost},{...own});G.bldUnlockAt=at;
});

test('a retool never takes back what gold at the tier below gave, and each tier doubles',()=>{
  const top=G.CX_LV[5];
  for(const k of FOUR)for(const t of [3,4]){const T=G.bTier(k,t);if(!T.steps)continue;for(const ln of Object.keys(T.lines)){const a=G.bEff(k,t-1,ln),b=G.bEff(k,t,ln),w=`${k} ${ln} ${t}`;
    for(const r in a.res||{})for(const i of [0,1])assert.ok(b.res[r][i]>=a.res[r][i]*top-1e-9,w+' '+r);
    for(const f of ['growth','prosper','army'])assert.ok((b[f]||0)>=(a[f]||0)*top-1e-9,w+' '+f);
    if(a.mood>0)assert.ok(b.mood>=a.mood+5,w+' mood');assert.ok((b.slots||0)>=(a.slots||0),w+' slots');
    for(const r in b.up||{})assert.ok(b.up[r]>a.up[r]&&b.up[r]<=a.up[r]*2,w+' upkeep');}}
});

test('what a line does beside its output rises a step a tier: 1 to 2, 2 to 3, 3 to 4',()=>{
  assert.deepEqual([[2,0],[2,5],[3,0],[3,5],[4,0],[4,5]].map(([t,u])=>G.tierSp(t,u)),[1,2,2,3,3,4]);
  const tax=(t,u)=>G.ct2TaxFree(nation(built('housing',t,'coop',u)),NOW);assert.deepEqual([tax(2,5),tax(3,0),tax(3,5),tax(4,5)],[10,10,15,20]);
  const cin=(t,u,n=1)=>G.ct2Cinema(nation(...Array.from({length:n},()=>built('theatre',t,'cinema',u))),NOW);
  assert.deepEqual([cin(2,5),cin(3,5),cin(4,5),cin(2,5,2),cin(3,5,2),cin(4,5,2)],[0.2,0.3,0.4,0.35,0.425,0.5]);
  assert.deepEqual([2,3,4].map(t=>G.ct2WarCut(nation(built('hospital',t,'military')),NOW)),[0.25,0.25,0.5]);
  const store=t=>{const q={phi:0,stores:0};G.ct2Cap({tr:{farm:{t,ln:'stores'}},ug:{}},q);return q.stores;};assert.deepEqual([2,3,4].map(store),[0.25,0.15,0.05]);
  const phi=(t,u)=>{const q={phi:0,stores:0};G.ct2Cap({tr:{hospital:{t,ln:'institute'}},ug:{hospital:u}},q);return q.phi;};assert.deepEqual([phi(2,5),phi(3,0),phi(3,5),phi(4,5)],[1,1,1.5,2]);
  assert.deepEqual([undefined,2,3,4].map(t=>G.tsStep({tr:t?{tslodge:{t,ln:'managed'}}:{}},'tslodge')),[0,1,2,3]);
  assert.deepEqual([[3,5],[4,0],[4,5]].map(([t,ug])=>G.t34Roll({room:{t,ug}})),[0,1,2]);
});

test('the record: a tier IV and its gold are kept, and a retool from tier III to IV can be under way',()=>{
  const b=built('farm',3,'grain',5);b.tu={l:4,ln:'orchard',s:NOW-1e6,d:NOW+1e6,p:{timber:1000},g:12};
  const e=G.cxBldExtras(b,NOW);assert.equal(e.tr,3);assert.equal(e.tu.l,4);assert.equal(e.tu.g,12);assert.equal(e.tu.p.timber,1000);
  b.tu.d=NOW-1;assert.deepEqual({...G.cxTier(b,NOW)},{t:4,ln:'orchard'});assert.equal(G.tierSettle(b,NOW),true);assert.equal(b.tr,4);assert.equal(b.ug,undefined);
  b.ug=4;b.uu={u:5,s:NOW-1e6,d:NOW+1e6,p:{timber:9e9},g:99};const u=G.cxBldExtras(b,NOW).uu;assert.equal(u.g,37);assert.equal(u.p.timber,G.cxUpList('farm',5,0,4).timber,'no more than the list price');
});

test('the words on a card are the figures the game uses',()=>{
  const d=(k,t,ln)=>G.bTier(k,t).lines[ln].d;
  assert.match(d('factory',4,'asm'),/^Goods \+48 a day, doubling by gold IV\. Uses 4 oil a day/);
  assert.match(d('farm',3,'grain'),/^Food from the land around the city \+400% and 8 more a day, doubling by gold III\.$/);
  assert.match(d('market',4,'trading'),/economy \+16%.*Four more trade deal slots/);
  assert.match(d('housing',4,'coop'),/tax up to 65%.*70% at gold IV/);assert.match(d('theatre',4,'festival'),/within 9 hexes.*\+16/);
  assert.match(d('tsmason',4,'masons'),/20% faster/);assert.match(d('harbour',4,'admiralty'),/10 hexes past the 70-hex limit, 20 at gold IV/);
  for(const k of FOUR)for(const t of [3,4])for(const L of Object.values(G.bTier(k,t).lines)){assert.ok(L.n&&L.s&&L.d.endsWith('.'));assert.doesNotMatch(L.d+L.s,/undefined|NaN|\[object|\.\./);}
  assert.equal(G.bTier('market',4).lines.trading.s,'your economy +16%, doubling by gold IV; four more trade deal slots');
  const h=G.tierHelp();assert.match(h,/95 bars for the Factory/);assert.match(h,/138 bars for the Factory.*Harbour/);assert.match(h,/67 bars for the Map Room/);
});
