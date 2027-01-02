/* ───────── cities ───────── */
/* Players found cities on land they hold and put up buildings in them, paid for from a stockpile of
   surplus resources. A city's production area is held land within two hexes, or three at two million city residents. Buildings work for
   whoever holds the city hex: its founder, or whoever took it in battle. Computer nations have fixed
   cities generated from the map, so the world starts developed and conquest has prizes. */
/* City thresholds are in millions. Keep the early game; later cities have their own schedule so saved
   growth milestone indices, ranks, building unlocks and land credits keep their existing meaning. After 900 million the
   steps go on in billions, from 1 billion to 1,000 (a trillion). They stood in trillions until 31 December 2026, so a
   nation of 1.17 billion was told its next city came at 1 trillion people (VIT-52A0C). */
const CITY_POP_AT=[
  7,8.5,12.5,25,50,75,
  100,110,115,125,150,200,225,250,275,300,325,350,400,450,500,550,600,650,700,800,900,
  ...[1,1.25,1.5,2,2.5,3,4,5,6,7,8,9,10,12,14,16,18,20,25,30,40,50,100,200,300,500,1000].map(b=>b*1e3)
];
/* Nineteen land unlocks and the first-building and gold-upgrade bonuses remain available, and one more for each colony
   a nation holds across the sea, up to COL_CITIES (lndCityCols, 6 December 2026; as many as LND_RULES.slots). */
/* captured cities: CQ_MAX for every nation, CQ_LV more a level of its Hall of Keys (cqCap; 2026-12-24-hall-of-keys.js),
   CQ_HARD the most any nation may ever hold, which a saved record is cut at */
const CITY_DISTRICT=2,CITY_MIN_DIST=4,MILE_CITIES=1+CITY_POP_AT.length,COL_CITIES=6,MAX_CITIES=MILE_CITIES+21+COL_CITIES,CQ_MAX=50,CQ_LV=10,CQ_HARD=CQ_MAX+12*CQ_LV,STOCK_CAP=400,CITY_SLOTS=4,CAP_SLOTS=6;
const START_STOCK={food:60,timber:45,iron:25,oil:10,goods:60};
/* Guaranteed daily stockpile income per active city, independent of buildings, consumption and spoilage. */
const CITY_BASE_INCOME={food:2,timber:1,goods:1};
const CITY_COST={food:30,timber:35,goods:20};
const BLD_CATS=[['prod','Production'],['soc','Society'],['def','Defence'],['won','Wonders']];
const BUILDINGS={
  farm:{n:'Farm Estates',c:'prod',d:'Food from the land around the city +60%, and 2 more a day.',cost:{timber:12,goods:6},h:2,res:{food:[0.6,2]}},
  sawmill:{n:'Sawmill',c:'prod',d:'Timber from the land around the city doubles, and 2 more a day.',cost:{food:20,goods:8},h:2,res:{timber:[1,2]}},
  mine:{n:'Iron Mine',c:'prod',d:'Iron from the land around the city +75%, and 1.1 more a day. Burns 1 timber a day smelting the ore.',cost:{timber:20,food:25},h:2,res:{iron:[0.75,1.1]},need:'hills',up:{timber:1}},
  oilwell:{n:'Oil Wells',c:'prod',d:'Oil from deposits around the city +125%.',cost:{food:4,timber:10,iron:15},h:6,res:{oil:[1.25,0]},need:'oil'},
  orepit:{n:'Ore Pits',c:'prod',d:'Iron from the land around the city +38%, and 0.75 more a day. Burns 1 timber a day smelting the ore. For cities with no hills nearby.',cost:{timber:15,food:10},h:4,res:{iron:[0.375,0.75]},need:'flat',up:{timber:1}},
  factory:{n:'Factory',c:'prod',d:'Goods +6 a day. Uses 1 oil a day, except your first Factory, which runs without.',cost:{timber:15,iron:6},h:4,res:{goods:[0,6]},up:{oil:1}},
  harbour:{n:'Harbour',c:'prod',d:'Food +3 and goods +3 a day from fishing and shipping, food +5 more for each fishing ground within 3 hexes, and Tourism +2 once for whales within 4. Its purple upgrade ships 3 more goods a day, gold 4. Its salvage ship sails to the deep-sea finds, and every upgrade makes the hauls richer and the voyages longer.',cost:{timber:25,iron:5},h:4,res:{food:[0,3],goods:[0,3]},need:'coast',once:{tour:1}},
  market:{n:'Market Hall',c:'soc',d:'Your economy +3% and one more trade deal slot.',cost:{timber:12,goods:12},h:3,prosper:0.03},
  university:{n:'University',c:'soc',d:'Education +4 and Science +3 when completed, then goods +1 a day.',cost:{timber:15,goods:20},h:6,res:{goods:[0,1]},once:{edu:4,sci:3}},
  hospital:{n:'Hospital',c:'soc',d:'Public Health +4 when completed. Population growth +5%.',cost:{timber:12,goods:15},h:4,growth:0.05,once:{health:4}},
  housing:{n:'Housing Estates',c:'soc',d:'Population growth +8%. Uses 1 food a day. Upgraded to gold, its high-rise flats give the city one more building block.',cost:{timber:20,goods:5},h:3,growth:0.08,up:{food:1}},
  theatre:{n:'Theatre',c:'soc',ugx:1,d:'Culture +4, Happiness +2 and Tourism +1 when completed. Each of its five upgrades lifts the city’s mood by 1 more, and each new one is Tourism +1.',cost:{timber:10,goods:15},h:3,once:{culture:4,happy:2,tour:1}},
  barracks:{n:'Barracks',c:'def',d:'Army strength +6%. Uses 1 food and 0.5 iron a day.',cost:{timber:15,iron:10},h:4,army:0.06,up:{food:1,iron:0.5}},
  fortress:{n:'Fortress',c:'def',d:'Your hexes within 3 of the city are 30% harder to take. Uses 0.5 iron a day.',cost:{timber:10,iron:20},h:6,fort:0.3,up:{iron:0.5}},
  cathedral:{n:'Grand Cathedral',c:'won',w:1,d:'Religiousness +6, Happiness +3 and Tourism +3 when completed. Pilgrims add 4% to your economy, on top of the usual limit on buildings.',cost:{timber:60,goods:50,iron:20},h:24,prosper:0.04,once:{relig:6,happy:3,tour:3}},
  library:{n:'Great Library',c:'won',w:1,d:'Education +6 and Science +6 when completed, then goods +3 a day.',cost:{timber:50,goods:70},h:24,res:{goods:[0,3]},once:{edu:6,sci:6}},
  colossus:{n:'Colossus',c:'won',w:1,d:'Tourism +8 and Culture +3 when completed. Your economy +5%, on top of the usual limit on buildings.',cost:{iron:50,timber:30,goods:40},h:24,need:'coast',prosper:0.05,once:{tour:8,culture:3}},
  wall:{n:'Great Wall',c:'won',w:1,d:'Every hex you hold is 12% harder to take.',cost:{timber:40,iron:60,food:30},h:24,wall:0.12},
  spaceport:{n:'Space Port',c:'won',w:1,d:'Science +8 and Weirdness +3 when completed, then goods +4 a day. Needs an Airport.',cost:{iron:300,oil:150,goods:300},h:24,res:{goods:[0,4]},need:'sci',needB:['airport'],once:{sci:8,weird:3}},
  tslodge:{n:'Forester’s Lodge',c:'prod',late:1,d:'Timber +3 a day. Only available in Forest cities. One terrain specialty per city.',cost:{timber:20,goods:12},h:4,res:{timber:[0,3]},icon:'sawmill'},
  tsoasis:{n:'Oasis Gardens',c:'prod',late:1,d:'Food +2 a day and city mood +1. Only available in Desert cities. One terrain specialty per city.',cost:{timber:20,goods:12},h:4,res:{food:[0,2]},icon:'farm'},
  tsbeacon:{n:'Lighthouse',c:'prod',late:1,d:'Goods +2 a day. Only available in Coastal cities. One terrain specialty per city.',cost:{timber:20,iron:12},h:4,res:{goods:[0,2]},icon:'tower'},
  tsobserv:{n:'Mountain Observatory',c:'prod',late:1,d:'Science +2 when completed. Only available in Mountain cities. One terrain specialty per city.',cost:{timber:20,goods:15},h:4,ugx:1,once:{sci:2},icon:'observatory'},
  tsmason:{n:'Stoneworkers’ Guild',c:'prod',late:1,d:'Iron +2 a day and building construction 5% faster here. Only available in Hills cities. One terrain specialty per city.',cost:{timber:20,goods:12},h:4,res:{iron:[0,2]},icon:'mine'},
  tsgrain:{n:'Grain Exchange',c:'prod',late:1,d:'Food +3 a day. Only available in Plains cities. One terrain specialty per city.',cost:{timber:20,goods:12},h:4,res:{food:[0,3]},icon:'farm'}
};
/* ── building tiers (2026-11-16): a building with all five upgrades can be retooled to its next tier, after which its five
   upgrade blocks start again. The Factory has one (tier II, Industrial Works, in one of three lines chosen when it is
   retooled), and since 2026-11-23 the Market Hall (the Grand Bazaar, two lines) and the Sawmill (Timber Works, three). A line stands in for the building's own output and upkeep: res as in BUILDINGS (times its blocks,
   CX_LV), up a flat amount however many blocks it has (upFlat), army and prosper times its blocks, mood in place of
   CX_MOOD_B, slots the trade deal slots a Market Hall gives (mktSlots, 1 at tier I). A
   tier's blocks cost ug times a tier I block and take uh times as long; the retool itself costs cost and takes h hours
   (the cabinet's bonuses and the city's builders apply), and the building keeps working meanwhile. Record fields on the
   building: tr (its tier, 2 or more; none is tier I), ln (its line) and tu {l,ln,s,d,p}, a retool under way, kept by
   cxBldExtras. Tier II starts at what gold tier I makes (12 goods for an Assembly Plant) and counts as gold everywhere
   gold counts (city bonuses, achievements, gates). ── */
const BTIER={
  factory:{2:{n:'Industrial Works',cost:{timber:180,iron:80,oil:40,goods:30},h:24,ug:2,uh:1.5,lines:{
    asm:{n:'Assembly Plant',s:'12 goods a day for a flat 2 oil',d:'Goods +12 a day. Uses 2 oil a day, however many upgrades it has.',res:{goods:[0,12]},up:{oil:2}},
    steel:{n:'Steelworks',s:'9 goods a day and army strength +2%, burning a flat 2 iron instead of oil',d:'Goods +9 a day and army strength +2%. Burns 2 iron a day instead of oil, however many upgrades it has.',res:{goods:[0,9]},up:{iron:2},army:0.02},
    clean:{n:'Clean Works',s:'8 goods a day, burning nothing and leaving the city’s mood alone',d:'Goods +8 a day. Burns no oil, and does not weigh on the city’s mood.',res:{goods:[0,8]},mood:0}}}},
  /* 2026-11-23: each starts at what gold tier I gives (a Market Hall's economy +6%, a Sawmill's +200% of its land's timber
     and 4 a day) and doubles again by gold II */
  market:{2:{n:'Grand Bazaar',cost:{timber:150,goods:150,iron:90},h:24,ug:2,uh:1.5,lines:{
    covered:{n:'Covered Market',s:'economy +6%, rising to +12% at gold II, and its one trade deal slot',d:'Your economy +6% and one more trade deal slot.',prosper:0.06},
    trading:{n:'Trading House',s:'economy +4%, rising to +8% at gold II, and two trade deal slots instead of one',d:'Your economy +4% and two more trade deal slots.',prosper:0.04,slots:2}}}},
  sawmill:{2:{n:'Timber Works',cost:{food:120,goods:100,iron:40},h:24,ug:2,uh:1.5,lines:{
    lumber:{n:'Lumber Yard',s:'timber from its land +200% and 4 more a day, doubling again by gold II',d:'Timber from the land around the city +200%, and 4 more a day.',res:{timber:[2,4]}},
    paper:{n:'Paper Mill',s:'timber from its land +150% and 3 more a day, and 3 goods a day',d:'Timber from the land around the city +150% and 3 more a day, and goods +3 a day.',res:{timber:[1.5,3],goods:[0,3]}},
    charcoal:{n:'Charcoal Kiln',s:'timber from its land +150% and 3 more a day, and 2 iron a day, but the smoke costs the city 2 mood',d:'Timber from the land around the city +150% and 3 more a day, and iron +2 a day. The smoke costs the city 2 mood.',res:{timber:[1.5,3],iron:[0,2]},mood:-2}}}},
  /* 2026-11-26: the Harbour (deep-sea finds). Each line starts at what gold tier I gives (food and goods +6 a day) and
     doubles again by gold II; every Grand Port sails as far and as deep as a gold Harbour and hauls ×2, and the Salvage
     Port gives up some of the catch for its ships (dsHbInfo: ×2.5 rising to ×3, 3 hexes more a block, a second ship,
     and its lookouts see deep finds half an hour early) */
  harbour:{2:{n:'Grand Port',cost:{timber:160,iron:60,oil:145,goods:80},h:24,ug:2,uh:1.5,lines:{
    fleet:{n:'Fishing Fleet',s:'food +9 and goods +3 a day, doubling again by gold II',d:'Food +9 and goods +3 a day from the fleet. Its salvage ship hauls ×2.',res:{food:[0,9],goods:[0,3]}},
    merchant:{n:'Merchant Port',s:'food +3 and goods +9 a day, doubling again by gold II',d:'Food +3 and goods +9 a day from shipping. Its salvage ship hauls ×2.',res:{food:[0,3],goods:[0,9]}},
    salvage:{n:'Salvage Port',s:'food +4 and goods +4 a day, and salvage ships that haul ×2.5 rising to ×3, sail further, come two at a time and see deep finds half an hour early',d:'Food +4 and goods +4 a day. Its salvage ships haul ×2.5, rising to ×3 at gold II, sail 3 hexes further for each block, and two can be at sea at once; its lookouts see deep-sea finds half an hour before they appear.',res:{food:[0,4],goods:[0,4]}}}}}
};
/* Terrain specialties: one per city, each with two permanent Tier II paths. */
Object.assign(BTIER,{
 tslodge:{2:{n:'Forest Lodge',cost:{timber:80,goods:40,iron:20},h:12,ug:2,uh:1.5,lines:{managed:{n:'Managed Forest',s:'timber +6 a day and city upgrades 5% faster',d:'Timber +6 a day; building upgrades in this city are 5% faster.',res:{timber:[0,6]}},sanctuary:{n:'Forest Sanctuary',s:'timber +3 a day, city mood +2 and eco-friendliness +2 on opening',d:'Timber +3 a day; city mood +2 and eco-friendliness +2 on opening.',res:{timber:[0,3]},once:{env:2},ow:'eco-friendliness +2'}}}},
 tsoasis:{2:{n:'Oasis',cost:{timber:80,goods:40,iron:20},h:12,ug:2,uh:1.5,lines:{garden:{n:'Oasis Conservatory',s:'food +5 a day and city mood +2',d:'Food +5 a day and city mood +2.',res:{food:[0,5]}},solar:{n:'Solar Caravanserai',s:'goods +3 a day and national oil upkeep 2% lower',d:'Goods +3 a day; national oil upkeep 2% lower, up to 10% in all.',res:{goods:[0,3]}}}}},
 tsbeacon:{2:{n:'Coastal Beacon',cost:{timber:80,goods:40,iron:20},h:12,ug:2,uh:1.5,lines:{harbour:{n:'Harbour Beacon',s:'goods +4 a day and salvage voyages from here 5% faster',d:'Goods +4 a day; salvage voyages from this city are 5% faster.',res:{goods:[0,4]}},fishery:{n:'Coastal Fishery',s:'food +5 a day and one more per nearby fishing ground',d:'Food +5 a day and one more per fishing ground within three hexes.',res:{food:[0,5]}}}}},
 tsobserv:{2:{n:'Mountain Observatory',cost:{timber:80,goods:40,iron:20},h:12,ug:2,uh:1.5,lines:{institute:{n:'Highland Institute',s:'science +1 on opening (three with the observatory) and city mood +1',d:'Science +1 on opening, three with the observatory, and city mood +1.',once:{sci:1},ow:'science +1'},redoubt:{n:'Mountain Redoubt',s:'iron +2 a day and city defence +5%',d:'Iron +2 a day and this city’s defence +5%.',res:{iron:[0,2]}}}}},
 tsmason:{2:{n:'Stoneworkers’ Guild',cost:{timber:80,goods:40,iron:20},h:12,ug:2,uh:1.5,lines:{masons:{n:'Master Masons’ Guild',s:'iron +3 a day and city construction 10% faster',d:'Iron +3 a day; building construction in this city is 10% faster.',res:{iron:[0,3]}},workshops:{n:'Hillside Workshops',s:'goods +3 a day and city upgrades 5% faster',d:'Goods +3 a day; building upgrades in this city are 5% faster.',res:{goods:[0,3]}}}}},
 tsgrain:{2:{n:'Grain Exchange',cost:{timber:80,goods:40,iron:20},h:12,ug:2,uh:1.5,lines:{harvest:{n:'Harvest Exchange',s:'food +6 a day and food spoilage 2% lower',d:'Food +6 a day; food spoilage 2% lower, up to 10% in all.',res:{food:[0,6]}},market:{n:'Plains Market',s:'goods +4 a day and city mood +1',d:'Goods +4 a day and city mood +1.',res:{goods:[0,4]}}}}}
});
const TS_TYPES={tslodge:'Forest',tsoasis:'Desert',tsbeacon:'Coastal',tsobserv:'Mountain',tsmason:'Hills',tsgrain:'Plains'};
function tsLine(ct,k){const t=ct&&ct.tr&&ct.tr[k];return ct&&ct.done&&ct.done.includes(k)&&t&&t.t>=2?bTierLineKey(k,t.t,t.ln):'';}
/* what a specialty's line does beside its output counts once at tier II, twice at tier III and three times at tier IV */
function tsStep(ct,k){const t=ct&&ct.tr&&ct.tr[k];return t&&t.t>=2?t.t-1:0;}
const TIER_ROMAN=['','I','II','III','IV','V'];
function bTier(k,t){const T=Object.hasOwn(BTIER,k)?BTIER[k]:null;return T&&Object.hasOwn(T,t)?T[t]:null;}
/* a tier's line: the one named, or else the tier's first */
function bTierLineKey(k,t,ln){const T=bTier(k,t);if(!T)return '';return Object.hasOwn(T.lines,ln)?ln:Object.keys(T.lines)[0];}
function bTierLine(k,t,ln){const T=bTier(k,t);return T?T.lines[bTierLineKey(k,t,ln)]:null;}
/* the tier a building can be retooled to next, or 0 */
function bTierNext(k,t){const to=Math.max(2,(t|0)+1);return bTier(k,to)?to:0;}
/* how many of the five upgrades the tier below must have before a retool to tier l: all of them, or the tier's own `from`
   (the World Gateway asks for two, as the last ones cost gold bars by the dozen) */
function bTierFrom(k,l){try{const T=bTier(k,l);return T&&T.from||5;}catch(e){return 5;}}
/* the list price of a retool (no cabinet bonus): the most a kept price can be */
function bTierList(k,l){const T=bTier(k,l);if(!T)return null;const c={};for(const r in T.cost)c[r]=Math.max(1,Math.round(T.cost[r]));return T.fix?c:bMaterialCost(c);}
/* gold on a tier's price (13 December 2026, the Harbour's tier III first): gold, the bars a retool to tier l takes, and
   ugg, the bars each of that tier's five blocks takes (u 1-5, at tier tr). No cabinet bonus touches gold. A building may
   ask for gold from the start (31 December 2026, the Materials Laboratory first): gold and ugg on the building itself. */
function bTierGold(k,l){const T=bTier(k,l);return T&&T.gold>0?T.gold|0:0;}
function cxUpGoldList(k,u,tr){const T=tr>=2?bTier(k,tr):BUILDINGS[k];return T&&Array.isArray(T.ugg)&&T.ugg[u-1]>0?T.ugg[u-1]|0:0;}
/* how many gold bars short of g the nation is (0 when it has them) */
function tierGoldShort(n,g,now){if(!(g>0))return 0;let h=0;try{h=rareNow(n,'gold',now);}catch(e){h=0;}return h+1e-9<g?Math.ceil(g-h):0;}
/* the bars a new building takes, what it is short of (materials and gold), and its price in words */
function bGold(k){const B=BUILDINGS[k];return B&&B.gold>0?B.gold|0:0;}
function bShort(n,k,st){const m=lacking(bCost(n,k),st),g=tierGoldShort(n,bGold(k));if(g)m.push(g+' gold');return m;}
function bCostText(n,k){const g=bGold(k);return costText(bCost(n,k))+(g?`, ${g} gold ${g===1?'bar':'bars'}`:'');}
/* what a building does at its tier: the building itself at tier I, its line laid over it above that (kept: cityState
   asks for every building in every city) */
const bEffMemo=new Map();
function bEff(k,t,ln){
  const B=BUILDINGS[k];if(!B||!(t>=2))return B;const L=bTierLine(k,t,ln);if(!L)return B;
  const key=k+'|'+t+'|'+ln;let v=bEffMemo.get(key);
  if(!v){v=Object.assign({},B,{n:L.full||L.n,d:L.d,res:L.res||null,up:L.up||null,army:L.army||0,prosper:L.prosper||0,slots:L.slots||0,mood:L.mood,growth:L.growth!=null?L.growth:(B.growth||0),room:L.room!=null?L.room:(B.room||0),xl:L,upFlat:1,tier:t,line:bTierLineKey(k,t,ln),base:B.n});bEffMemo.set(key,v);}
  return v;
}
const NEED_TXT={flat:'For cities with no hills nearby: where there are hills, build an Iron Mine.',hills:'Needs hills, mountains or an iron deposit near the city.',oil:'Needs an oil deposit near the city.',coast:'Coastal cities only.',sci:'Needs Science & Technology of 60 or more.'};
const NPC_CITY_DEF={
  'npc-vellmark':{names:['Hartwald','Eisenfurt'],cap:['barracks','fortress','mine','factory'],extra:[['fortress','sawmill'],['mine','barracks']]},
  'npc-karvesk':{names:['Novo Plant','Ironfield'],cap:['factory','barracks','university','hospital','mine'],extra:[['mine','factory'],['fortress','sawmill']]},
  'npc-oskaloo':{names:['Driftwood','Bonfire Bay'],cap:['theatre','market','farm'],extra:[['harbour']]},
  'npc-brennoch':{names:['Saint Odo','Vesper'],cap:['cathedral','farm','hospital'],extra:[['farm','theatre']]},
  'npc-lucanto':{names:['Ostia Nuova','Verdemar'],cap:['library','university','hospital','theatre','market'],extra:[['harbour','market']]},
  'npc-tarrow':{names:['Port Dividend','Silverton'],cap:['market','factory','university','spaceport'],extra:[['harbour','factory'],['market','mine']]},
  'npc-marrowmere':{names:['Kingsbridge','Little Marrow'],cap:['farm','theatre','fortress','market'],extra:[['farm','sawmill']]},
  'npc-ilsund':{names:['Skerrvik','Lundhavn'],cap:['harbour','farm','colossus'],extra:[['harbour']]}
};
const CITY_ROOTS=['Ash','Bram','Cald','Dun','Elm','Fen','Gale','Holt','Ivy','Kel','Lark','Mor','Oak','Pell','Quill','Rook','Sel','Thorn','Wil','Yar','Brack','Cress','Dray','Hask','Lind','Marl','Ost','Skel','Tarn','Wend'];
const CITY_ENDS=['ford','haven','bury','field','wick','mouth','stead','holm','gate','mere','bridge','ton','dale','combe','minster','well'];

/* the hexes within R of hex c, each with its distance, kept: a key of its own for every hex and every R (c*8+R until
   2 January 2027: a colony's claim reach of 9 or 10 round its landing and the 1 or 2 round the hex east of it shared one) */
const ringMemo=new Map();
function ringCells(c,R){
  const key=R*MAP.N+c;let v=ringMemo.get(key);if(v)return v;
  v=[[c,0]];const seen=new Set([c]);let front=[c];
  for(let d=1;d<=R;d++){const nx=[];for(const a of front)for(let e=0;e<6;e++){const nb=MAP.nbr[a*6+e];if(nb<0||seen.has(nb))continue;seen.add(nb);nx.push(nb);v.push([nb,d]);}front=nx;}
  ringMemo.set(key,v);return v;
}
function cityList(n){
  const cs=(n&&Array.isArray(n.cities))?n.cities:[],cap=cellOf(n&&n.loc);
  if(cap<0)return [];
  return cs.some(c=>c.c===cap)?cs:[{id:'cap',c:cap,nm:'',t:n.founded||0,b:[]}].concat(cs);
}
function ensureCities(n){
  const cap=cellOf(n.loc);
  if(cap<0){n.cities=[];return n;}
  n.cities=cityList(n).map(c=>Object.assign({id:c.id,c:c.c,nm:c.nm||'',t:c.t||0,b:(c.b||[]).map(b=>Object.assign({},b))},cxCityExtras(c,true),c.cq?{cq:c.cq,...ccFrom(c)}:{}));
  return n;
}
function cityLabel(n,c){return c.nm||(n&&c.c===cellOf(n.loc)?n.capital:'Unnamed city');}
let npcCityCache=null,npcCityLand=null;
function npcCities(id){
  if(!npcCityCache){
    npcCityCache={};
    /* place them inside the land the computer nations would hold with no players around, so the result is the same for everyone */
    const nl=NPC_NATIONS.map(x=>({id:x.id,n:x,cap:MAP.npcLoc[x.id],budget:npcLandOf(x,x.pop),w:npcWeight(x.pop)})).filter(x=>x.cap!=null).sort((a,b)=>a.id<b.id?-1:1);
    const own=grow(nl,null).owner;
    /* that land, for the roads a computer nation lays between its cities (frNpcRoutes) */
    npcCityLand={own,at:Object.fromEntries(nl.map((e,ei)=>[e.id,ei]))};
    nl.forEach((e,ei)=>{
      const x=e.n,cap=e.cap,def=NPC_CITY_DEF[x.id];if(!def)return;
      /* as many cities as before the land was halved; with less room they may stand 3 hexes apart. A nation with more
         than two city names (the Forbidden Reach's larger ones) has one for every 16 hexes it holds, as far as its names
         go, spread over its land: CITY_MIN_DIST apart and up to 13 hexes from the capital */
      const many=def.names.length>2,extra=many?Math.min(def.names.length,Math.floor(e.budget/16)):e.budget>=48?2:e.budget>=23?1:0,gap=many?CITY_MIN_DIST:CITY_MIN_DIST-1,far=many?13:9;
      const out=[{id:'cap',c:cap,nm:x.capital,b:def.cap,cap:true}];
      const cand=[];for(let cell=0;cell<MAP.N;cell++)if(own[cell]===ei&&hexDist(cell,cap)>=gap&&hexDist(cell,cap)<=far)cand.push(cell);
      for(let k=0;k<extra&&cand.length;k++){
        let best=-1,bs=-1;
        for(const cell of cand){if(out.some(o=>hexDist(o.c,cell)<gap))continue;let inside=0;for(const [c2] of ringCells(cell,1))if(own[c2]===ei)inside++;const sc=Math.min(...out.map(o=>hexDist(o.c,cell)))*10+inside*2+(MAP.T[cell]===2?3:0)+(hash(x.id+':'+(MAP.chart&&MAP.chart[cell]>=0?MAP.chart[cell]:cell))%7)/7;if(sc>bs){bs=sc;best=cell;}}
        if(best<0)break;
        out.push({id:'n'+k,c:best,nm:def.names[k]||('City '+(k+1)),b:def.extra[k]||[]});
      }
      npcCityCache[x.id]=out;
    });
  }
  return npcCityCache[id]||[];
}
function cityEpochKey(now){
  let h=0;
  for(const x of allNations()){h=ldrMix(h,x);if(!x.npc&&Array.isArray(x.n.czr))h=Math.imul(h^(x.n.czr.length+7919),16777619);if(x.npc||!Array.isArray(x.n.cities))continue;for(const c of x.n.cities){h=Math.imul(h^hash(x.id+':'+c.c+':'+cityLabel(x.n,c)),16777619);for(const b of c.b){const t=typeof cxTier==='function'?cxTier(b,now):null,u=typeof cxUps==='function'?cxUps(b,now):0;h=Math.imul(h^hash(b.k+(b.d<=now?'+':'-')+':'+u+':'+(t?t.t+':'+t.ln:'')),16777619);}}}
  h=Math.imul(h^Math.floor(now/60000),16777619);
  /* each nation's people as at the start of the minute (Nation page speed, 30 Nov 2026): counted to the thousand at
     this very moment, a growing nation changed the key on every 10-second clock, and the region's whole economy and
     every city were worked out again each time (most of the clock's pause). The cities count their people by the
     minute already (mpCityPopulations), and the minute is in the key above. */
  const m0=Math.floor(now/60000)*60000;
  for(const x of allNations()){h=Math.imul(h^hash(String(x.n.updatedAt||0)+':'+Math.floor(popNow(x.n,m0)*1000)+':'+(x.n.infra||[]).map(r=>r.id+(r.d<=now?'+':'-')).join(',')),16777619);}
  return String(h>>>0);
}
/* ── the usual limits on what buildings add to growth and the economy (28 December 2026, docs/building-limits.md) ──
   They used to stop dead at +40% and +20%, so in a large nation one more Housing Estate or Market Hall did nothing at
   all. Now the sum counts in full up to the limit, and past it every doubling adds GROW_DBL or PROS_DBL more: always
   something, always less than the one before. growTop: the most growth may be multiplied by in all, which rises by
   what counts past the limit; the rate itself stays under RATE_TOP, which the server holds every save to. GM_MAX: the
   most a record's kept multiplier (n.gm) may say. */
const GROW_LIM=0.4,GROW_DBL=0.1,PROS_LIM=0.2,PROS_DBL=0.05,GM_MAX=2.6;
function softLim(v,lim,dbl){return v>lim?lim+dbl*Math.log2(v/lim):v;}
function growTop(g){return 1.6+Math.max(0,g-GROW_LIM);}
/* the military buildings that have moved to a base (#808; 2027-01-01-ca-bld-move.js fills this in): of(id) the kinds gone from
   nation id's cities, or null, and add(all,agg,now) what they still do for it. They stay in the saved record: ct.mv */
const CT_MOVED={of:()=>null,add:null};
let cityMemo={T:null,k:'',v:null};
/* Who holds each city, which land belongs to which city, and what each nation gets from the cities it holds. */
function cityState(T){
  const now=Date.now(),k=cityEpochKey(now);
  if(cityMemo.v&&cityMemo.T===T&&cityMemo.k===k)return cityMemo.v;
  const all=[];
  for(const x of T.list){
    if(x.npc){for(const c of npcCities(x.id)){if(typeof npcGone==='function'&&npcGone(x.id,c))continue;all.push({id:c.id,c:c.c,nm:c.nm,cap:!!c.cap,fid:x.id,fn:x.n,npc:true,done:c.b.slice(),prog:[],ntr:c.cap&&typeof npcTr==='function'?npcTr(x.id,c.b):null});}continue;}
    const gone=CT_MOVED.of(x.id);
    for(const c of cityList(x.n)){
      const done=[],prog=[],mv=[];for(const b of c.b||[]){if(!BUILDINGS[b.k])continue;if(gone&&gone[b.k]){mv.push(b);continue;}if(b.d<=now)done.push(b.k);else prog.push(b);}
      const ct={id:c.id,c:c.c,nm:cityLabel(x.n,c),cap:c.c===x.cap,fid:x.id,fn:x.n,npc:false,done,prog,rec:c,ug:cxUpMap(c,now),tr:cxTrMap(c,now),el:elMap(c,now)};if(mv.length)ct.mv=mv;Object.defineProperty(ct,'tT',{value:T});cxMoodOn(ct,now);all.push(ct);
    }
  }
  for(const ct of all){const o=T.owner[ct.c],fi=T.byId[ct.fid];ct.hi=o;ct.fi=fi;ct.active=o>=0&&(o===fi||T.occ[ct.c]===1);ct.dist=[];}
  mpAssignDistricts(all,T,()=>CITY_DISTRICT);
  for(const ct of all)ct.popDist=ct.dist.slice();
  const m0=Math.floor(now/60000)*60000,populations=mpCityPopulations(T,all,m0),people=mpReachPeople(T,all,m0,populations);
  for(const ct of all){ct.population=populations.get(ct)||0;ct.radius=mpRadius(people.get(ct)||0);}
  mpAssignDistricts(all,T,ct=>ct.radius);
  const z=()=>({food:0,timber:0,iron:0,oil:0,goods:0});
  const agg=T.list.map(()=>({add:z(),up:z(),prosper:0,army:0,growth:0,forts:[],wall:false,dev:0,cities:0,wonders:[]}));
  for(const ct of all){
    if(!ct.active)continue;const a=agg[ct.hi],beforeOutput={...a.add};a.cities++;
    const yieldOf=r=>{const Y=CELL_RES[r];return Y?ct.dist.reduce((s,c)=>s+Y[c],0):0;};
    for(const key of ct.done){
      const tq=ct.tr&&ct.tr[key],B=tq?bEff(key,tq.t,tq.ln):BUILDINGS[key];a.dev++;if(B.w)a.wonders.push(B.n);if(bldAgg(a,B,key,T.list[ct.hi]))continue;
      const lm=ct.ug&&ct.ug[key]?CX_LV[ct.ug[key]]:1,om=lm*(ct.mk||1);
      /* tier II lines (2026-12-05): a Garden Suburb's room grows with its blocks; a Newcomers’ Quarter's immigration, the best one */
      if(B.xl){const sm=tq.t>=3&&typeof tierSp==='function'?tierSp(tq.t,ct.ug&&ct.ug[key]):lm;if(B.xl.room&&sm>1)a.room=(a.room||0)+B.xl.room*(sm-1);if(B.xl.mig){const v=B.xl.mig*sm;if(v>(a.t2mig||0)){a.mig=(a.mig||0)+v-(a.t2mig||0);a.t2mig=v;}}}
      if(B.res)for(const r in B.res){const [m,f]=B.res[r];a.add[r]+=(m*yieldOf(r)+f)*om;}
      /* a Harbour's fishing grounds and its purple or gold goods (fsHarbour), flat */
      if(key==='harbour'){const x=fsHarbour(ct);a.add.food+=x.food;a.add.goods+=x.goods;}
      /* the nation's first Factory runs without oil (goods balance), at any tier and in any line; a tier's upkeep is
         flat however many blocks it has (upFlat) */
      const free=key==='factory'&&!a.facFree;if(key==='factory')a.facFree=1;
      if(B.up)for(const r in B.up){if(free&&r==='oil')continue;a.up[r]+=B.up[r]*(B.upFlat?1:lm);}
      if(B.prosper){if(B.w)a.xp=(a.xp||0)+B.prosper;else a.prosper+=B.prosper*lm;}if(B.army)a.army+=B.army*lm;if(B.growth)a.growth+=B.growth*lm;
      if(B.fort)a.forts.push(ct.c);if(B.wall)a.wall=true;
      if(key==='tsoasis'&&tsLine(ct,key)==='solar')a.tsOilCut=(a.tsOilCut||0)+0.02*tsStep(ct,key);
      if(key==='tsgrain'&&tsLine(ct,key)==='harvest')a.tsFoodCut=(a.tsFoodCut||0)+0.02*tsStep(ct,key);
      if(key==='tsbeacon'&&tsLine(ct,key)==='fishery')a.add.food+=fsNear(ct.c).f.length*tsStep(ct,key);

    }
    nbCity(a,ct,T.list[ct.hi],yieldOf);cxCityAgg(a,ct);a.el=(a.el||0)+elCityAdd(ct,T.list[ct.hi]);
    ct.buildOutput=Object.fromEntries(RES.map(r=>[r,a.add[r]-beforeOutput[r]]));
  }
  if(CT_MOVED.add)CT_MOVED.add(all,agg,now);
  mpNetworkBonuses(T,all,agg,now);
  /* 2026-12-03: the ceiling on army strength from buildings is gone. Every working defence building, its upgrade
     blocks and its tier lines now count in full, so a Barracks in a tenth city is worth as much as the one in the
     capital. The economy and population growth count in full up to their usual limit and less and less past it
     (softLim); wonders (a.xp) and economy levels (a.el) come on top. pr0 and gr0 keep the plain sums. */
  for(const a of agg){a.pr0=a.prosper;a.prosper=softLim(a.prosper,PROS_LIM,PROS_DBL)+(a.xp||0)+(a.el||0);a.gr0=a.growth;a.growth=softLim(a.growth,GROW_LIM,GROW_DBL);}
  const v={all,agg,byCell:new Map(all.filter(c=>c.active).map(c=>[c.c,c]))};
  cityMemo={T,k,v};
  return v;
}
function cityDefMult(T,bi,cell){
  const CS=cityState(T),a=CS.agg[bi];if(!a)return 1;
  let m=1;const ct=CS.byCell.get(cell);
  if(ct&&ct.hi===bi)m*=1.2;
  if(a.forts.some(f=>hexDist(f,cell)<=3))m*=1.3;
  if(a.wall)m*=1.12;
  return m;
}
function cityDefNotes(T,bi,cell){
  const CS=cityState(T),a=CS.agg[bi],ct=CS.byCell.get(cell),out=[];if(!a)return out;
  if(ct&&ct.hi===bi)out.push(`This is the city of ${ct.nm}, which adds 20% to its defence.${ct.done.length?` Take it and its ${ct.done.length===1?'building works':ct.done.length+' buildings work'} for you.`:''}`);
  const f=a.forts.find(q=>hexDist(q,cell)<=3);if(f!==undefined){const fc=CS.byCell.get(f);out.push(`A fortress in ${fc?fc.nm:'a nearby city'} makes it 30% harder to take.`);}
  if(a.wall)out.push('Their Great Wall adds another 12%.');
  return out;
}

/* stockpile */
const num0=v=>typeof v==='number'&&isFinite(v)?v:0;
function stockRates(n){const E=economy(),i=E.byDoc.get(n),o={};for(const r of RES)o[r]=i===undefined?0:Math.max(0,E.sup[r][i]-E.dem[r][i]);return o;}
function stockNow(n,now){
  now=now||Date.now();const st=(n&&n.stock)||START_STOCK,at=(n&&n.stockAt)||now,rt=stockRates(n);
  return whAccrue(n,st,at,now,rt);
}
const roundStock=st=>Object.fromEntries(RES.map(r=>[r,Math.round(num0(st[r])*100)/100]));
const fmtStock=v=>String(Math.floor(v+1e-6));
/* 2026-11-23: buildings and their upgrades ask 20% more food, timber and oil, rounded up once.
   Upgrade calculations use the old base, then raise the final price after the timber-to-iron split. */
function bMaterialCost(c){if(!c)return c;const o={...c};for(const r of ['food','timber','oil'])if(o[r]>0)o[r]=Math.ceil(o[r]*1.2-1e-9);return o;}
function bCost(n,key,raw){const B=BUILDINGS[key],k=cabFx(n).cost,o={};for(const r of RES)if(B.cost[r])o[r]=Math.max(1,Math.round(B.cost[r]*k));return raw?o:bMaterialCost(o);}
/* what was paid, kept on a building (p), a level being raised (lu.p) and walls going up (wu.p), so that a cancel gives
   back that and not today's price: the cabinet's cost bonus may have changed in between. Never more than the list price
   (max); work started before this was kept has none, and gets today's price as before. */
function paidClean(p,max){if(!p||typeof p!=='object'||Array.isArray(p)||!max)return null;const o={};for(const r of RES){const v=p[r];if(max[r]&&Number.isFinite(v)&&v>0)o[r]=Math.min(max[r],Math.round(v));}return Object.keys(o).length?o:null;}
function bPaid(n,b){return paidClean(b&&b.p,bCost(null,b.k))||bCost(n,b.k);}
function bHours(n,key){return Math.round(BUILDINGS[key].h*cabFx(n).build*10)/10;}
function costText(cost){return RES.filter(r=>cost[r]).map(r=>cost[r]+' '+resName(r)).join(', ');}
function lacking(cost,st){const out=[];for(const r of RES)if(cost[r]&&st[r]+1e-6<cost[r])out.push(Math.ceil(cost[r]-st[r])+' '+resName(r));return out;}
function pendingCompletions(n,now){const out=[];for(const c of (n&&n.cities)||[])for(const b of c.b)if(!b.a&&b.d<=now&&BUILDINGS[b.k])out.push({c,b});return out;}
function syncBuildings(n,now){
  for(const {c,b} of pendingCompletions(n,now)){
    const B=BUILDINGS[b.k];b.a=1;
    if(B.once){const key=B.w?'w:'+b.k:c.id+':'+b.k;n.bonce=n.bonce||[];if(!n.bonce.includes(key)&&!c3UseMarker(n,b.k,key)){applyEffects(n,B.once);n.bonce=n.bonce.concat(key).slice(-200);}}
    if(B.w){n.log.unshift({t:b.d,k:'wonder',a:cityLabel(n,c),b:B.n});n.log=n.log.slice(0,60);}
  }
  const wh=fsWhales(n,now);
  if(wh.length){const nm=[...new Set(wh.map(c=>cityLabel(n,c)))];setTimeout(()=>{try{toastNews(`Whales off ${list(nm)}: whale-watching boats now sail from ${nm.length===1?'its':'their'} ${nm.length===1?'Harbour':'Harbours'}. Tourism +${FS_WHALE_TOUR*wh.length}.`);}catch(e){}},0);}
}
function slotsOf(ct){return blkOf(ct).n;}
/* land area also brings cities: one at each million km² up to 9 million, then one at every 10 million up to 100 million */
const AREA_CITY_AT=[1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80,90,100].map(m=>m*1e6);
const areaCities=km2=>AREA_CITY_AT.filter(a=>km2>=a).length;
const nextAreaCity=km2=>AREA_CITY_AT.find(a=>km2<a)||null;
function myArea(T,i){try{return i===undefined||i<0?0:T.count[i]*AREA_PER_HEX;}catch(e){return 0;}}
/* a nation's first building opens one more city, on top of those its people and its land bring (the tutorial's Start a
   building step, paid or done): a second city in the first session, not at 7 million people */
function cityBonusOpen(n){try{return !!n&&!n.npc&&(tutLcOf(n).includes('build')||!!TUT_BY.build.f(n,'',true));}catch(e){return false;}}
const cityBonusHint=n=>cityBonusOpen(n)?'':'Start a building first: your first building opens a second city.';
/* and its first gold upgrade (a building's fifth block) opens another, once it has ever had one: the achievement for
   it, the tally of gold upgrades finished, or a gold building standing now (an old level 3 reads as gold; a gold block
   whose fitting time is up counts before the save that writes it, as the page already shows it gold). cityGoldKept is
   the part that is on record, for the save that finishes the first one to say so */
function cityGoldKept(n){try{return !!n&&!n.npc&&(!!(n.ach&&n.ach['land-cxlv3'])||tallyOf(n,'log:bgold')>0||cityList(n).some(c=>(c.b||[]).some(b=>{const e=cxBldExtras(b);return e.ug>=5||e.tr>=2;})));}catch(e){return false;}}
function cityGoldOpen(n){try{if(cityGoldKept(n))return true;const now=Date.now();return !!n&&!n.npc&&cityList(n).some(c=>(c.b||[]).some(b=>{const u=cxBldExtras(b).uu;return !!u&&u.u>=5&&u.d<=now;}));}catch(e){return false;}}
/* a building upgraded to at least this block: on record, or its fitting time up, or remembered by an achievement */
function bldUgEver(n,min,ach){try{const now=Date.now();return !!n&&!n.npc&&(!!(ach&&n.ach&&n.ach[ach])||cityList(n).some(c=>(c.b||[]).some(b=>{const e=cxBldExtras(b);return e.ug>=min||e.tr>=2||!!(e.uu&&e.uu.u>=min&&e.uu.d<=now);})));}catch(e){return false;}}
const cityGoldHint=n=>cityBonusOpen(n)&&!cityGoldOpen(n)?' Your first gold upgrade, a building’s fifth, opens one more.':'';
/* and each colony it holds (lndCityCols, with the landing parties): named while a Harbour could still send one */
function cityColHint(T,i){try{return lndHarbours(S.nation).length&&lndCityCols(T,i)<COL_CITIES?' Each colony you settle across the sea opens one more.':'';}catch(e){return '';}}
/* the captured cities, named wherever the limit is: it is for the cities a nation founds, and the Cities page lists both */
function cityCqNote(n){const k=cityList(n).filter(c=>c.cq).length;return k?`, besides ${k===1?'its captured city':`its ${k} captured cities`}`:'';}
function maxCities(T,i){return Math.min(MAX_CITIES,mileOf(S.nation).cities+areaCities(myArea(T,i))+(cityBonusOpen(S.nation)?1:0)+(cityGoldOpen(S.nation)?1:0));}
function nationHas(n,key){return cityList(n).some(c=>(c.b||[]).some(b=>b.k===key));}
function buildProblem(n,ct,key,st){
  const B=BUILDINGS[key];if(typeof TS_TYPES!=='undefined'&&Object.hasOwn(TS_TYPES,key)){
    if(!cxTerrain(ct).includes(TS_TYPES[key]))return {k:'need',t:`Only available in ${TS_TYPES[key]} cities.`};
    if((ct.rec?.b||[]).some(b=>Object.hasOwn(TS_TYPES,b.k)&&b.k!==key))return {k:'have',t:'Only one terrain specialty may be built in each city.'};
  }if(key==='warehouse'&&!pgAvailable(n,'warehouse'))return {k:'intro',t:'Warehouse plans appear when any resource reaches 280 storage.'};
  {const T=territory();if(ct.hi>=0&&T.list[ct.hi]&&T.list[ct.hi].id!==myId())return {k:'occ',t:'The city is occupied.'};}
  if(!bldUnlocked(n,key))return {k:'lock',t:'Unlocks at '+fmtPopShort(bldUnlockAt(key))+' people.'};{const q=bldProblemX(n,ct,key);if(q)return q;}
  if(ct.done.includes(key)||ct.prog.some(b=>b.k===key))return {k:'have',t:ct.done.includes(key)?'Already built here.':'Already under way or queued here.'};
  if(B.w&&nationHas(n,key))return {k:'have',t:'You already have this wonder.'};
  if(B.need==='coast'&&!isCoastal(ct.c))return {k:'need',t:NEED_TXT.coast};
  if(B.need==='hills'&&!ct.dist.some(c=>MAP.T[c]>=3||IRON_DEP[c]))return {k:'need',t:NEED_TXT.hills};
  if(B.need==='flat'&&ct.dist.some(c=>MAP.T[c]>=3))return {k:'need',t:NEED_TXT.flat};
  if(B.need==='oil'&&!ct.dist.some(c=>CELL_RES.oil[c]>0)&&!depOf(n,ct).oil)return {k:'need',t:NEED_TXT.oil};
  if(B.need==='sci'&&n.s.sci<60)return {k:'need',t:NEED_TXT.sci};{const q=blkProblem(ct);if(q)return q;}
  if(bGold(key)&&ct.prog.length)return {k:'busy',t:'Its price has gold in it, and gold never waits in the construction queue: start it once nothing else is being built in this city.'};
  const miss=bShort(n,key,st);
  if(miss.length)return {k:'cost',t:'You need '+list(miss)+' more.'};
  return null;
}
/* A city whose hex was peacefully handed away is no longer on its former holder’s desk. Keep the record: the land may
   return, and the map still needs the city’s history. A city taken in war remains visible as occupied. */
function myCityStates(){const T=territory(),CS=cityState(T);return {T,CS,mine:CS.all.filter(c=>c.fid===myId()&&!(c.hi>=0&&c.hi!==c.fi&&T.occ&&T.occ[c.c]===0)),held:CS.all.filter(c=>c.active&&T.list[c.hi]&&T.list[c.hi].me&&c.fid!==myId())};}
/* where a city may stand at all: on land you hold, at least CITY_MIN_DIST from every city (the limit on how many you
   may found comes after, in cityProblem) */
function citySpotProblem(cell,T){
  const mi=T.byId[myId()];if(mi===undefined)return 'Settle your nation on the map first.';
  if(cell<0||MAP.T[cell]<2)return 'Cities must stand on land.';
  if(T.owner[cell]!==mi)return 'You can only found cities on land you hold.';
  const CS=cityState(T);
  for(const ct of CS.all){if(!ct.active&&ct.fid!==myId())continue;if(hexDist(ct.c,cell)<CITY_MIN_DIST)return ct.c===cell?`${ct.nm} already stands here.`:`That is too close to ${ct.nm}. Cities must be at least ${CITY_MIN_DIST} hexes apart.`;}
  return '';
}
function cityLimitProblem(T,mi){
  const lim=maxCities(T,mi),have=cityList(S.nation).filter(c=>!c.cq).length;
  if(have>=lim)return have>=MAX_CITIES?`You have the most cities a nation can found (${MAX_CITIES}).`:cityBonusHint(S.nation)||`At its size, ${S.nation.name} can have ${lim} ${lim===1?'city':'cities'}${cityCqNote(S.nation)}.${nextCityWhen(S.nation,myArea(T,mi))?` The next one unlocks at ${nextCityWhen(S.nation,myArea(T,mi))}.`:''}${cityGoldHint(S.nation)}${cityColHint(T,mi)}`;
  return '';
}
function cityProblem(cell,T){return citySpotProblem(cell,T)||cityLimitProblem(T,T.byId[myId()]);}
/* ── a city that might be founded at a hex (2026-11-27, from a player's request to see the suggested sites on the map
   and what any hex would bring). The hexes it would work are handed out as cityState does: each hex to the nearest
   city, and on a tie to the city earlier in the list, which is every city already standing except a captured one
   listed after yours (siteNear records, for each hex of yours a city works, how far that city is and whether it is
   listed before the new one). Its first residents come from mpCityPopulations with the new city in, so a big nation's
   new city can start with the three-hex reach. The land it works yields to the nation already, city or not: what a
   city adds is what its buildings make of that land (siteGains). Worked out once a cityState. ── */
let siteMemo={CS:null};
function siteNear(T){
  const CS=cityState(T);if(siteMemo.CS===CS&&siteMemo.T===T)return siteMemo;
  const mi=T.byId[myId()],near=new Map();let at=-1;
  CS.all.forEach((ct,i)=>{if(ct.fid===myId()&&!ct.npc)at=i;});
  CS.all.forEach((ct,i)=>{if(!ct.active||ct.hi!==mi)return;for(const c of ct.dist){const d=hexDist(ct.c,c),o=near.get(c);if(!o||d<o[0])near.set(c,[d,i<=at]);}});
  return siteMemo={CS,T,near,m:new Map(),spots:null};
}
/* the hexes of your land within R of cell that a new city there would work */
function siteRing(cell,T,R,M){
  const mi=T.byId[myId()];M=M||siteNear(T);
  return ringCells(cell,R).filter(([c,d])=>{if(T.owner[c]!==mi||MAP.T[c]<2)return false;const o=M.near.get(c);return !o||d<o[0]||(d===o[0]&&!o[1]);}).map(x=>x[0]);
}
/* its residents on the day it is founded: the nation's other cities give up the hexes it takes, and it starts young */
function siteResidents(cell,T,mi,pd){
  const CS=cityState(T),x=T.list[mi],now=Math.floor(Date.now()/60000)*60000,take=new Set(pd);
  const mine=CS.all.filter(ct=>ct.active&&ct.hi===mi).map(ct=>{const o=Object.create(ct);o.popDist=(ct.popDist||ct.dist).filter(c=>!take.has(c));return o;});
  const nc={id:'~site',c:cell,cap:false,fid:x.id,fn:{cities:[{id:'~site',t:now}]},npc:false,done:[],active:true,hi:mi,popDist:pd,dist:pd};
  const cs=mine.concat([nc]);return mpReachPeople(T,cs,now,mpCityPopulations(T,cs,now)).get(nc)||0;
}
/* {dist: the hexes it would work, r: its reach, more: the hexes of yours a third ring would add later, pop} */
function siteCity(cell,T){
  const mi=T.byId[myId()];if(mi===undefined||!(cell>=0)||MAP.T[cell]<2)return null;
  const M=siteNear(T);let v=M.m.get(cell);if(v)return v;
  const pd=siteRing(cell,T,CITY_DISTRICT,M);let pop=0;try{pop=siteResidents(cell,T,mi,pd);}catch(e){pop=0;}
  const r=mpRadius(pop),dist=r>CITY_DISTRICT?siteRing(cell,T,r,M):pd;
  v={c:cell,dist,r,pop,more:r<MP_CITY_MAX?siteRing(cell,T,MP_CITY_MAX,M).length-pd.length:0};M.m.set(cell,v);return v;
}
/* what the first buildings there would add a day: Farm Estates, a Sawmill, an Iron Mine where there are hills or an
   iron deposit (else Ore Pits) and Oil Wells on oil, each one the nation may build yet; worked out as cityState does
   for a building with no upgrades */
const SITE_BLD=['farm','sawmill','mine','orepit','oilwell'];
function siteGains(dist,n){
  const hills=dist.some(c=>MAP.T[c]>=3||IRON_DEP[c]),flat=!dist.some(c=>MAP.T[c]>=3),oil=dist.some(c=>CELL_RES.oil[c]>0),out=[];
  for(const k of SITE_BLD){
    const B=BUILDINGS[k];if(!B||!B.res||(B.need==='hills'&&!hills)||(B.need==='flat'&&!flat)||(B.need==='oil'&&!oil))continue;
    try{if(n&&!bldUnlocked(n,k))continue;}catch(e){}
    for(const r in B.res){const [m,f]=B.res[r],v=m*dist.reduce((s,c)=>s+(CELL_RES[r]?CELL_RES[r][c]:0),0)+f;if(v<0.05)continue;
      const o=out.find(q=>q.r===r);if(o){if(o.v>=v)continue;out.splice(out.indexOf(o),1);}out.push({k,r,v,n:B.n});}
  }
  return out;
}
const siteGainText=g=>list(g.map(q=>`+${fmtAmt(q.v)} ${resName(q.r)} (${q.n})`));
/* the land's own yield a day, and its hills and oil deposits */
function siteLand(dist){
  const y=['food','timber','iron'].map(r=>[r,dist.reduce((a,c)=>a+CELL_RES[r][c],0)]).filter(([,v])=>v>=0.05).map(([r,v])=>fmtAmt(v)+' '+resName(r));
  return {y,hills:dist.filter(c=>MAP.T[c]>=3).length,oil:dist.filter(c=>CELL_RES.oil[c]>0).length};
}
function siteValue(cell,T){return landWorth(cell,siteRing(cell,T,CITY_DISTRICT));}
/* what a set of hexes round a cell is worth to a city: what they yield, and the coast */
function landWorth(cell,cells){
  let v=0;for(const c of cells)v+=CELL_RES.food[c]*0.4+CELL_RES.timber[c]+CELL_RES.iron[c]*1.6+CELL_RES.oil[c]*2.5;
  if(!isCoastal(cell))return v;let F={f:[],w:[]};try{F=fsNear(cell);}catch(e){}
  return v+3+F.f.length*FS_FISH_FOOD*0.4+F.w.length*1.5;
}
/* what a Harbour on a coastal site would reach: "a fishing ground and whales within reach of a Harbour", or '' */
function siteSea(cell){
  if(!isCoastal(cell))return '';let F={f:[],w:[]};try{F=fsNear(cell);}catch(e){return '';}
  const b=[F.f.length?(F.f.length===1?'a fishing ground':F.f.length+' fishing grounds'):'',F.w.length?'whales':''].filter(Boolean);
  return b.length?list(b)+' within reach of a Harbour':'';
}
/* every hex of yours a city could stand on (the limit aside), best first */
function siteSpots(T){
  const M=siteNear(T);if(M.spots)return M.spots;
  const mi=T.byId[myId()],c=[];
  if(mi!==undefined)for(let i=0;i<MAP.N;i++){if(T.owner[i]!==mi||T.isCap[i]||citySpotProblem(i,T))continue;c.push([i,siteValue(i,T)]);}
  c.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  return M.spots=c.map(x=>x[0]);
}
/* ── every hex of your land, best first, whatever stands on it (2 January 2027, a player's request: the panel only said how
   a hex ranks where a city could stand, so a hex near a city, or under one, had no place at all). Each is weighed as a
   site is (landWorth), but by all your land within a city's first reach, also what a city works already: it says how
   good the land is, where siteSpots says what is left of it for a new city. Lakes are not land, and not ranked. ── */
function landRanks(T){
  const M=siteNear(T);if(M.land)return M.land;
  const mi=T.byId[myId()],mine=c=>T.owner[c]===mi&&MAP.T[c]>=2,v=[];
  if(mi!==undefined)for(let i=0;i<MAP.N;i++){if(!mine(i))continue;const r=[];for(const x of ringCells(i,CITY_DISTRICT))if(mine(x[0]))r.push(x[0]);v.push([i,landWorth(i,r)]);}
  v.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  const list=v.map(x=>x[0]);return M.land={list,at:new Map(list.map((c,k)=>[c,k]))};
}
/* the three best, at least three hexes apart, as [hex, its place from 0] */
function landBest(T){
  const out=[];landRanks(T).list.some((c,k)=>{if(!out.some(o=>hexDist(o[0],c)<3))out.push([c,k]);return out.length>=3;});
  return out;
}
/* the three best, at least three hexes apart, while the nation may found another city */
function citySites(T){
  const mi=T.byId[myId()];if(mi===undefined||cityLimitProblem(T,mi))return [];
  const out=[];for(const i of siteSpots(T)){if(out.some(o=>hexDist(o,i)<3))continue;out.push(i);if(out.length>=3)break;}
  return out;
}
/* a name for a new city on this hex, in the flavour of the region and the type of state: game/lazy/citynames.js draws it
   (2026-12-19-city-names.js). Until that file has arrived the old roots and endings stand in, remembered in S.ctnOld so
   a suggestion the player has not touched is drawn again when it comes (ctnStale). Suggest's draws (S.ctnK) vary both. */
function cityNameIdea(cell){
  try{const m=lzMod('citynames');if(m)return m.idea(ctnArgs(cell));}catch(e){}
  const k=S.ctnK|0,h=hash((S.nation&&S.nation.seed||'')+':city:'+cell+(k?':'+k:'')),root=CITY_ROOTS[h%CITY_ROOTS.length],end=CITY_ENDS[(h>>>5)%CITY_ENDS.length];
  const nm=isCoastal(cell)&&(h>>>9)%3===0?'Port '+root:root+end;S.ctnOld=nm;return nm;
}
function siteFacts(cell,T,mi){
  const ct=cityState(T).byCell.get(cell),cells=ct?ct.dist:ringCells(cell,CITY_DISTRICT).map(x=>x[0]).filter(c=>T.owner[c]===mi&&MAP.T[c]>=2),f=[];
  const hills=cells.filter(c=>MAP.T[c]>=3).length,oil=cells.filter(c=>CELL_RES.oil[c]>0).length;
  f.push(cells.length+' '+(cells.length===1?'hex':'hexes')+' of land');
  if(hills)f.push(hills+' hill'+(hills===1?'':'s')+' or mountain'+(hills===1?'':'s'));
  if(oil)f.push('oil');
  if(isCoastal(cell))f.push('coast');
  return f;
}
function foundCity(cell,name){
  const T=territory(),prob=cityProblem(cell,T);
  const nm=String(name||'').trim().replace(/\s+/g,' ').slice(0,30);
  if(prob){S.cityMsg=prob;render();return;}
  if(nm.length<2){S.cityMsg='Give the city a name of at least two letters.';render();return;}
  if(cityList(S.nation).some(c=>cityLabel(S.nation,c).toLowerCase()===nm.toLowerCase())){S.cityMsg='You already have a city called '+nm+'.';render();return;}
  const now=Date.now(),st=stockNow(S.nation,now),miss=lacking(CITY_COST,st);
  if(miss.length){S.cityMsg='Founding a city costs '+costText(CITY_COST)+'. You need '+list(miss)+' more.';render();return;}
  const n=ensureCities(clone(S.nation));
  for(const r of RES)st[r]-=CITY_COST[r]||0;
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.cities.push({id:'c'+now.toString(36),c:cell,nm,t:now,b:[]});
  n.log.unshift({t:now,k:'city',a:nm,fx:landName(cell)});n.log=n.log.slice(0,60);
  commit(n);S.cityMsg='';S.cityName='';S.citySite=null;S.mapCell=null;S.cityOpen=n.cities[n.cities.length-1].id;
  render();toast(nm+' has been founded '+placePhrase(cell)+'.');
}
function startBuild(cid,key){
  const {T,mine}=myCityStates(),ct=mine.find(c=>c.id===cid),B=BUILDINGS[key];
  if(!ct||!B)return;
  if(!ct.active){S.cityMsg=ct.nm+' is occupied. Take it back before building there.';render();return;}
  if(ct.prog.length){c3Queue(ct,key);return;}
  if(ct.done.length+ct.prog.length>=slotsOf(ct)){S.cityMsg=blkFullText(ct,false);render();return;}
  const now=Date.now(),st=stockNow(S.nation,now),p=buildProblem(S.nation,ct,key,st);
  if(p){S.cityMsg=p.t;render();return;}
  const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  const cost=bCost(S.nation,key),gold=bGold(key),quick=qbMs(S.nation,key),nth=qbNth(S.nation),ms=quick||cxHours(S.nation,ct,key)*3600e3;
  for(const r of RES)st[r]-=cost[r]||0;
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;if(gold)rareAdd(n,'gold',-gold);
  c.b.push({k:key,s:now,d:now+regMs(ms),p:cost,...(gold?{g:gold}:{})});if(quick)n.qb=nth-1;
  commit(n);S.cityMsg='';render();
  toast(`Work has started on ${B.w?'the ':'a '}${B.n} in ${ct.nm}.${gold?` It took ${gold} gold ${gold===1?'bar':'bars'}.`:''} It will be ready in ${fmtDur(ms)}${quick?`, as your ${QB_ORD[nth-2]} building`:''}.`);
}
function cancelBuild(cid,key){
  const now=Date.now(),n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  const b=c.b.find(x=>x.k===key&&x.d>now);if(!b)return;const B=BUILDINGS[key];
  /* upgrades queued for it go with it, all their materials back; a waiting building with some asks first (bqDrop) */
  const deps=typeof bqDepsOf==='function'?bqDepsOf(S.nation,'b',cid,key,now):[];
  if(deps.length&&b.s>now){bqDrop(cid+':'+key,false);return;}
  const q=b.s>now,st=stockNow(S.nation,now),cost=bPaid(S.nation,b);for(const r of RES)st[r]=stockLimit(n,r,st[r]+(q?(cost[r]||0):Math.floor((cost[r]||0)/2)),st[r]);
  const dback={};for(const w of deps)for(const r in w.p||{})dback[r]=(dback[r]||0)+w.p[r];for(const r of RES)if(dback[r])st[r]=stockLimit(n,r,st[r]+dback[r],st[r]);
  const gold=b.g|0;if(gold>0)rareAdd(n,'gold',gold);
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;c.b=c.b.filter(x=>x!==b);c3Chain(c,now);
  if(typeof bqChain==='function'){bqChain(c,now,'u');bqStat(n,'c',(q?1:0)+deps.length);n._bqGone=[cid+':'+key].concat(deps.map(w=>w.id));}
  const dn=deps.length?` The ${deps.length===1?'upgrade':deps.length+' upgrades'} queued for it came out of the queue, with all ${deps.length===1?'its':'their'} materials back.`:'';
  commit(n);S.cityMsg='';render();toast(q?`The ${B.n} has been taken out of the queue in ${cityLabel(n,c)}. All the materials were returned.`:`Work on the ${B.n} has stopped. Half the materials were saved${gold>0?`, and all ${gold} gold ${gold===1?'bar':'bars'}`:''}.${c.b.some(x=>x.d>now)?' The builders move on to the next building in the queue.':''}${dn}`);
}
function demolish(cid,key){
  const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  const B=BUILDINGS[key],now=Date.now(),deps=typeof bqWorks==='function'?bqWorks(S.nation,now).filter(w=>w.w==='u'&&w.wait&&w.cid===cid&&w.k===key):[];c.b=c.b.filter(x=>x.k!==key);
  if(deps.length){bqRefund(n,deps.reduce((a,w)=>bqCostAdd(a,w.p),{}),now);bqChain(c,now,'u');bqStat(n,'c',deps.length);n._bqGone=deps.map(w=>w.id);}
  commit(n);S.confirmDemo=null;S.cityMsg='';render();toast(`The ${B.n} in ${cityLabel(n,c)} has been demolished.${deps.length?` Its ${deps.length===1?'upgrade':deps.length+' upgrades'} in the construction queue came out, with all the materials back.`:''}`);
}

/* views */
function bldEffects(a){
  const bits=[];
  const add=RES.filter(r=>a.add[r]>0.05).map(r=>'+'+fmtAmt(a.add[r])+' '+resName(r));
  const up=RES.filter(r=>a.up[r]>0.05).map(r=>fmtAmt(a.up[r])+' '+resName(r));
  if(add.length)bits.push('Output '+list(add)+' a day');
  if(up.length)bits.push('upkeep '+list(up)+' a day');
  if(a.army)bits.push('army +'+Math.round(a.army*100)+'%');if(a.transportArmy)bits.push('transport supply +'+Math.round(a.transportArmy*100)+'% army');
  if(a.prosper)bits.push('economy +'+Math.round(a.prosper*100)+'%');
  if(a.growth)bits.push('growth +'+Math.round(a.growth*100)+'%');
  if(a.forts.length)bits.push(a.forts.length===1?'one fortress':a.forts.length+' fortresses');
  if(a.wall)bits.push('a Great Wall');bits.push(...bldEffectsX(a));
  return bits;
}
/* ── what a building gives in one city, in amounts a day rather than percentages (2026-11-11), worked out as cityState
   does: for each resource, its share of what the city's land yields plus a fixed amount, times its upgrades and the
   city's mood; upkeep times its upgrades (the nation's first Factory runs without oil); and the later buildings' own
   effects (nbCity). A building not yet in the city gets the same with no upgrades. Nothing is saved. ── */
function bldLandYield(ct,r){const Y=CELL_RES[r];return Y?ct.dist.reduce((s,c)=>s+Y[c],0):0;}
/* the Factory that runs without oil: the holder's first, in cityState's order; one not yet built runs free only if there is none */
function bldFreeFactory(ct,T){const first=cityState(T).all.find(q=>q.active&&q.hi===ct.hi&&q.done.includes('factory'));return ct.done.includes('factory')?first===ct:!first;}
function bldGain(ct,k,T){
  const tq=ct&&ct.tr&&ct.tr[k]&&Array.isArray(ct.done)&&ct.done.includes(k)?ct.tr[k]:null,B=tq?bEff(k,tq.t,tq.ln):BUILDINGS[k];if(!B||!ct||!ct.active||!(ct.hi>=0)||!Array.isArray(ct.dist))return null;
  T=T||territory();const x=T.list[ct.hi],pol=(x&&!x.npc&&x.n&&x.n.policies)||{};
  if(B.lead&&!ldrWork(x&&x.n).includes(B.lead))return {dorm:true,lm:1,mk:1,res:[],up:[],x:[]};
  const built=ct.done.includes(k),lm=built&&ct.ug&&ct.ug[k]?CX_LV[ct.ug[k]]:1,mk=ct.mk||1,om=lm*mk,res=[],up=[],xs=[];
  if(B.res)for(const r in B.res){const [m,f0]=B.res[r],f=f0+(k==='gardens'&&r==='food'&&pol.gardensAqueduct?1:0),land=m?bldLandYield(ct,r):0;res.push({r,m,f,land,v:(m*land+f)*om});}
  if(B.up)for(const r in B.up){
    let v=B.up[r]*(B.upFlat?1:lm),free='';
    if(k==='factory'&&r==='oil'&&bldFreeFactory(ct,T)){v=0;free='your first Factory runs without it';}
    if(k==='court'&&r==='goods'&&pol.courtFees){v=0;free='court fees pay for it';}
    if(k==='baths'&&r==='timber'&&pol.bathsSpring)v-=B.up[r]/2;
    up.push({r,v,free});
  }
  if(k==='recycle'){let oil=0;for(const q of ct.done){const tq=ct.tr&&ct.tr[q],U=tq?bEff(q,tq.t,tq.ln).up:BUILDINGS[q]&&BUILDINGS[q].up;if(q!=='recycle'&&U&&U.oil)oil+=U.oil;}const cut=oil*(pol.recycleSort?0.6:0.5);if(cut)xs.push({t:`saves ${fmtAmt(cut)} oil a day of the city’s upkeep`});}
  if(k==='reserve'){const t=bldLandYield(ct,'timber')*(pol.reserveLogging?0.15:0.25);if(t)xs.push({t:`leaves ${fmtAmt(t)} timber a day standing`});}
  if(k==='granary')xs.push({t:granaryLine(built&&ct.ug&&ct.ug[k]||0)});
  const sx=[];
  if(k==='harbour'){
    const x=fsHarbour(built?ct:{c:ct.c}),add=(r,v,t)=>{if(!v)return;const q=res.find(e=>e.r===r);if(q)q.v+=v;else res.push({r,m:0,f:0,land:0,v});sx.push(t);};
    add('food',x.food,x.f.length===1?`+${FS_FISH_FOOD} food from the fishing ground ${x.f[0][1]} ${x.f[0][1]===1?'hex':'hexes'} out`:`+${x.food} food from ${x.f.length} fishing grounds`);
    add('goods',x.goods,`+${x.goods} goods ${tq?'as a Grand Port':`for its ${x.g} block`}`);
    let w=[];try{w=fsNear(ct.c).w;}catch(e){w=[];}
    if(w.length){const d=w[0][1],v=FS_WHALE_TOUR*w.length,far=`${w.length===1?'the whales':'whales'} ${d} ${d===1?'hex':'hexes'} out`;xs.push({t:built?`whale-watching boats sail out to ${far} (Tourism +${v}, once)`:`${far} would bring Tourism +${v}, once`});}
  }
  if((k==='cbank'||k==='observ'||k==='diplo'||k==='conserv')&&built&&ct.ug&&ct.ug[k])xs.push({t:nbUgLine(k,ct.ug[k],pol)});
  return {lm,mk,res,up,x:xs,sx};
}
/* the same in words, or '' for a building that makes nothing, keeps nothing up and saves nothing here */
function bldGainHtml(ct,k,T,lead){
  const g=bldGain(ct,k,T);if(!g||g.dorm)return '';
  const amt=q=>`${q.v<0?'−':'+'}${fmtAmt(Math.abs(q.v))} ${esc(resName(q.r))}`;
  /* the land's share, one phrase per percentage: "40% of the 9.6 timber, 3.2 iron and 5 oil from its land" */
  const made=g.res.map(amt),why=[],byM=new Map();for(const q of g.res)if(q.m){if(!byM.has(q.m))byM.set(q.m,[]);byM.get(q.m).push(q);}
  for(const [m,qs] of byM)why.push(`${Math.round(m*100)}% of the ${list(qs.map(q=>`${fmtAmt(q.land)} ${esc(resName(q.r))}`))} from its land${qs.length===1&&qs[0].f?`, plus ${fmtAmt(qs[0].f)}`:''}`);
  if(g.lm!==1)why.push(`+${Math.round((g.lm-1)*100)}% for its upgrades`);
  if(g.sx&&g.sx.length)why.push(...g.sx.map(esc));
  {const mo=ct.mxo||0,bm=g.mk/(1+mo);if(Math.abs(bm-1)>1e-9&&g.res.length){const band=ct.mood!=null?cxBand(ct.mood):null;why.push(`${bm>1?'+':'−'}${Math.round(Math.abs(bm-1)*100)}% ${band?`while the city is ${esc(band[1].toLowerCase())}`:'for the city’s mood'}`);}
    if(mo&&g.res.length)why.push(`${mo>0?'+':'−'}${Math.round(Math.abs(mo)*100)}% for how a matter was answered`);}
  const paid=g.up.filter(q=>!q.free).map(q=>`${fmtAmt(q.v)} ${esc(resName(q.r))}`),uses=(paid.length?[`${list(paid)} a day`]:[]).concat(g.up.filter(q=>q.free).map(q=>`no ${esc(resName(q.r))} (${esc(q.free)})`));
  const bits=[];
  if(made.length)bits.push(`<b>${list(made)}</b> a day${why.length?`<span class="bld-gw"> (${why.join('; ')})</span>`:''}`);
  for(const e of g.x)bits.push(esc(e.t));
  if(uses.length&&(made.length||g.lm!==1||g.up.some(q=>q.free)))bits.push(`uses ${list(uses)}`);
  if(!bits.length)return '';
  return `<span class="bld-gain">${esc(lead)}: ${bits.join('; ')}.</span>`;
}
function bldRow(ct,b,mine,now){
  const B=BUILDINGS[b.k||b],k=b.k||b;
  if(b.d&&b.d>now){
    if(b.s>now)return c3QRow(ct,b,mine,now);
    const pct=clamp((now-b.s)/(b.d-b.s)*100,0,100);
    return `<li class="bld prog" id="bld-${esc(ct.id)}-${k}">${bldIco(k)}<div class="bld-m"><p class="bld-h"><span class="bld-n">${esc(B.n)}</span>${bldTag(k,B.w?'Wonder, under way':'Under way')}</p><p class="bld-e"><span data-live="build" data-d="${b.d}">${fmtDur(b.d-now)}</span> left</p><span class="bar bld-bar"><i data-live="buildbar" data-s="${b.s}" data-d="${b.d}" style="width:${pct.toFixed(1)}%"></i></span></div>${mine?`<div class="bld-a"><button class="linkish small" data-act="ct-cancel" data-id="${esc(ct.id)}" data-k="${k}" title="Stop work: half the materials are saved">Cancel</button></div>`:''}</li>`;
  }
  /* the first line says what it brings here; the rest waits under Details; Demolish sits in the ⋯ menu */
  const conf=S.confirmDemo===ct.id+':'+k,L=bldLead(ct,k),gain=bldGainHtml(ct,k,ct.tT,'Here'),xp=xpBldNote(k),tq=ct.tr&&ct.tr[k],BN=tq?bEff(k,tq.t,tq.ln):B;
  const more=(L.d?`<p>${esc(BN.d)}</p>`:'')+(gain?`<p>${gain}</p>`:'')+bldBoostHtml(k,S.nation)+(xp?`<p class="xp-bnote">${esc(xp)}</p>`:'');
  const row=`<li class="bld" id="bld-${esc(ct.id)}-${k}">${bldIco(k)}<div class="bld-m"><p class="bld-h"><span class="bld-n">${esc(BN.n)}</span>${cxLvChip(ct,k)}${bldTag(k)}</p><p class="bld-e bld-lead">${bldRowNote(ct,k)}${L.h}</p>${cxLvBits(ct,k,mine,now)}${more?`<details class="bld-more" id="bd-${esc(ct.id)}-${k}"><summary>Details</summary><div class="bld-mb">${more}</div></details>`:''}</div>${mine?`<div class="bld-a">${conf?`<span class="row bld-conf"><button class="btn danger small-btn" data-act="ct-demolish" data-id="${esc(ct.id)}" data-k="${k}">Demolish</button><button class="linkish small" data-act="ct-demo-no">Keep</button></span>`:bldMenu(ct,k)}</div>`:''}</li>`;
  return k==='warehouse'?whRow(ct,b,mine,now,row):row;
}
function catalog(ct,n,st){
  const busy=ct.prog.length>0,full=ct.done.length+ct.prog.length>=slotsOf(ct),qfull=busy&&typeof bqWaiting==='function'&&bqWaiting(n,Date.now()).length>=bqCap(Date.now());
  const head=(full?blkFullHtml(ct,busy):busy?c3BusyHint(ct,qfull):'')+(qbMs(n)?`<p class="hint cx-sfb">Your ${QB_ORD[qbNth(n)-2]} building goes up in <b>${esc(fmtDur(qbMs(n)))}</b> instead of hours, whichever you choose (a wonder takes its usual time).</p>`:'');
  /* four groups: ready to build, short of materials, coming later (locked: what unlocks them) and built already; a
     building held up only by the city (no free block or a full queue) counts as ready or short */
  const G={ready:[],cost:[],later:[],have:[]};
  for(const [cat] of BLD_CATS.filter(([cat])=>!S.cxCat||S.cxCat==='all'||S.cxCat===cat))for(const k of bldCatKeys(cat,n,ct)){
    const p=buildProblem(n,ct,k,st),city=p&&(p.k==='room'||p.k==='busy'||p.k==='occ'),here=ct.done.includes(k)||ct.prog.some(b=>b.k===k);
    G[here||p&&p.k==='have'?'have':!p||city?(bShort(n,k,st).length?'cost':'ready'):p.k==='cost'?'cost':'later'].push([k,p]);
  }
  if(S.cxPs){const T0=ct.tT||territory(),sc=k=>{if(S.cxPs==='time')return qbMs(n,k)?qbMs(n,k)/36e5:cxHours(n,ct,k);if(S.cxPs==='cost')return Object.values(bCost(n,k)).reduce((a,v)=>a+v,0);let v=0;try{const g=bldGain(ct,k,T0);if(g&&!g.dorm)for(const q of g.res||[])if(q.v>0)v+=q.v;}catch(e){}return -v;};
    for(const L of [G.ready,G.cost])L.sort((x,y)=>sc(x[0])-sc(y[0]));}
  const card=([k,p])=>{
    const B=BUILDINGS[k],blocked=full||qfull||!!p,bc=bCost(n,k);
    const cost=p?.k==='have'?esc(bCostText(n,k)):uxCostRequirements(bc,st,bGold(k),n),art=typeof bldArt==='function'?bldArt(k):'';
    return `<li class="opt${p&&p.k!=='cost'?' off':''}${art?' has-art':''}" id="bk-${k}"><div class="opt-h">${bldIco(k)}<span class="opt-hn"><b>${esc(B.n)}</b>${bldTag(k)}</span><span class="opt-t">${qbMs(n,k)?esc(fmtDur(qbMs(n,k))):cxHours(n,ct,k)+' h'}</span></div>${bldTop(k,n)}<p class="opt-d">${esc(B.d)}</p>${(h=>h?`<p class="opt-d opt-gain">${h}</p>`:'')(bldGainHtml(ct,k,ct.tT,'In '+ct.nm))}${(q=>q?`<p class="opt-d xp-bnote">${esc(q)}</p>`:"")(xpBldNote(k))}${B.need&&!(p&&p.k==='need')?`<p class="opt-need">${esc(NEED_TXT[B.need])}</p>`:''}<div class="opt-c">${cost}</div>${uxBuildRequirements(ct,B,p||(full?{k:'room'}:null),k)}${p&&p.k!=='room'?`<p class="opt-why">${esc(p.t)}${p.to?` <a href="#help/${p.to}">What it takes</a>`:''}</p>`:''}<button class="btn${blocked?' ghost':''}" data-act="ct-build" data-id="${esc(ct.id)}" data-k="${k}"${blocked?' disabled':''}>${p&&p.k==='have'?(ct.done.includes(k)?'Built':'Planned'):p&&(p.k==='lock'||p.k==='lead')?'Locked':busy?'Add to queue':'Build now'}</button>${art}</li>`;
  };
  const line=([k,p])=>{const B=BUILDINGS[k],here=ct.done.includes(k)||ct.prog.some(b=>b.k===k),have=here||p&&p.k==='have';
    return `<li class="opt opt-line${have?' opt-have':' off'}" id="bk-${k}">${bldIco(k,'b-ic-s')}<span class="opt-ln"><b>${esc(B.n)}</b>${bldTag(k)}<span class="opt-d">${esc(B.d)}</span><span class="opt-why">${esc(here?(ct.done.includes(k)?'Built here.':'Under way or queued here.'):p?p.t:'')}</span>${bldBoostHtml(k,n)}</span>${have?'':uxBuildRequirements(ct,B,p,k)}<button class="btn ghost small-btn" data-act="ct-build" data-id="${esc(ct.id)}" data-k="${k}" disabled>${have?(ct.done.includes(k)?'Built':'Planned'):p&&(p.k==='lock'||p.k==='lead')?'Locked':'Not here'}</button></li>`;};
  const sec=(id,t,L)=>L.length?`<h4 class="lbl-h cat-h cat-g" id="${id}">${t} <span class="cat-n">${L.length}</span></h4><ul class="opts">${L.map(card).join('')}</ul>`:'';
  const fold=(id,t,L,h)=>L.length?`<details class="cat-fold" id="${id}"><summary><span class="lbl-h">${t}</span><span class="cat-n">${L.length}</span>${h?`<span class="hint cat-fh">${h}</span>`:''}</summary><ul class="opts opts-l">${L.map(line).join('')}</ul></details>`:'';
  const room=!(full||qfull),ready=sec('cat-ready',room?'Ready to build':'Ready once there is room',S.cxAfford&&!room?[]:G.ready);
  const body=S.cxAfford?ready:ready+sec('cat-cost','Short of materials',G.cost)+fold('cat-later','Coming later',G.later,'and what unlocks them')+fold('cat-have','Built already',G.have,'');
  return `<div class="cat-wrap">${head}${cxCatBar(n,ct)}${S.cxCat==='lead'?bldLeadHead(n):''}${body||`<p class="hint cat-none">${S.cxAfford?'Nothing here can be built right now.':'Nothing in this group.'}</p>`}${!S.cxCat||S.cxCat==='all'||S.cxCat==='lead'?bldLeadMore(n,ct):''}</div>`;
}
function foundCityForm(T,st){
  const mi=T.byId[myId()],lim=maxCities(T,mi),have=cityList(S.nation).filter(c=>!c.cq).length;
  if(have>=lim){
    return `<div class="empty"><p class="empty-h">${have>=MAX_CITIES?'Every city founded':cityBonusHint(S.nation)?'A second city is one building away':nextCityWhen(S.nation,myArea(T,mi))?'No room for another city yet':'No room for another city'}</p><p>${have>=MAX_CITIES?`${esc(S.nation.name)} has ${MAX_CITIES} cities, the most a nation can found.`:cityBonusHint(S.nation)?'Put a farm, a sawmill or a market on one of your capital’s building blocks: your first building opens a second city.':`At ${fmtPop(popNow(S.nation))} people, ${esc(S.nation.name)} can have ${lim} ${lim===1?'city':'cities'}${cityCqNote(S.nation)}.${nextCityWhen(S.nation,myArea(T,mi))?` The next one unlocks at ${nextCityWhen(S.nation,myArea(T,mi))}.`:''}${cityGoldHint(S.nation)}${cityColHint(T,mi)}`}</p></div>`;
  }
  const sites=citySites(T);
  if(S.citySite==null||cityProblem(S.citySite,T))S.citySite=sites.length?sites[0]:null;
  if(S.citySite==null)return `<div class="empty"><p class="empty-h">No site is free</p><p>Every hex you hold is within ${CITY_MIN_DIST-1} hexes of a city. Grow your territory to make room.</p></div>`;
  if(!S.cityName||ctnStale())S.cityName=cityNameIdea(S.citySite);
  const miss=lacking(CITY_COST,st);
  return `<form class="found-city" id="city-form" novalidate>
    <p class="muted">You can found ${lim-have} more ${lim-have===1?'city':'cities'}. Each costs ${costText(CITY_COST)} and earns ${CITY_CREDITS} land credits. Pick one of the best sites below, numbered as on the map, or select any hex of your land on the map. The land a city works yields to your nation already; a city adds what its buildings make of it.</p>
    <div class="sites" role="radiogroup" aria-label="City site">${sites.concat(sites.includes(S.citySite)?[]:[S.citySite]).map(c=>{const k=sites.indexOf(c),sc=siteCard(c,T,mi);return `<div class="site-w"><button type="button" class="site${c===S.citySite?' on':''}" role="radio" aria-checked="${c===S.citySite}" data-act="ct-site" data-c="${c}"><b>${k>=0?`<span class="site-k" aria-label="Site ${k+1}:">${k+1}</span>`:'<span class="site-k site-k-own" aria-label="Chosen on the map:">✓</span>'}${esc(cap1(placePhrase(c).replace(/^in the |^on /,'')))}</b><span>${esc(sc.facts)}</span>${sc.gain?`<span class="site-g">Buildings would add ${esc(sc.gain)}</span>`:''}</button><button type="button" class="linkish small site-map" data-act="ct-site-map" data-c="${c}">Show on the map</button></div>`;}).join('')}</div>
    <div class="field" style="margin-top:14px"><label for="city-name">Name of the new city</label><div class="name-row"><input class="input" id="city-name" data-bind="ctname" value="${esc(S.cityName)}" maxlength="30" autocomplete="off">${ctnSuggestBtn()}<button class="btn" type="submit"${miss.length?' disabled':''}>Found city</button></div>${miss.length?`<p class="hint" style="margin-top:6px">You need ${esc(list(miss))} more. Surplus collects in your stockpile every day.</p>`:''}</div>
  </form>`;
}
function citiesView(){
  const n=S.nation,now=Date.now();
  if(cellOf(n.loc)<0)return cxHead('','')+`<div class="empty"><p class="empty-h">No cities yet</p><p>Settle ${esc(n.name)} on the map. Your capital becomes your first city.</p><div style="margin-top:14px"><button class="btn" data-act="go" data-v="map">Choose a location</button></div></div>`;
  const {T,CS,mine,held}=myCityStates(),mi=T.byId[myId()],a=CS.agg[mi],st=stockNow(n,now);
  const msg=S.cityMsg?`<p class="war-msg">${esc(S.cityMsg)}</p>`:'';
  const page=cxPage(T,CS,mine,held,a,n,st,now),all=cxJoinSorted(mine).concat(cpSorted(held,T)),v=S.cxvNow,cur=v==='city'?all.find(c=>c.id===S.cxSel):null;
  const sub=v==='up'?'Upgrades':v==='city'?(S.cxSel==='new'?'A new city':cur?cur.nm:''):all.length>1?'All cities':'';
  return `${cxHead(sub,`${cxFindHTML(T,all,now)}${cxUpBlock(cxUpRows(n,now))}`)}${msg}${page}`;
}
/* compact list for nation and visit pages */
function citiesSection(id,n){
  const T=territory(),i=T.byId[id];if(i===undefined)return '';
  const CS=cityState(T),cs=cpSorted(CS.all.filter(c=>c.active&&c.hi===i),T);if(!cs.length)return '';
  const me=T.list[i].me;
  return `<section class="section"><h2 class="h2">Cities</h2><ul class="city-list">${cs.map(ct=>`<li><span class="cl-n"><b>${esc(ct.nm)}</b>${ct.cap?' <span class="chip">Capital</span>':''}${ct.rec&&blkTi(ct.rec)?' '+blkTiChip(ct.rec):''}${ct.fid!==id?` <span class="chip">Taken from ${esc(ct.fn.name)}</span>`:''}${cpListPop(ct,T)}</span><span class="cl-b">${ct.done.length?esc(list(ct.done.map(k=>BUILDINGS[k].n))):'No buildings yet'}</span></li>`).join('')}</ul>${me?`<div style="margin-top:14px"><button class="btn ghost" data-act="go" data-v="cities">Manage your cities</button></div>`:''}</section>`;
}
/* map panel for a hex of your own land */
function hexPanel(T,cell){
  const mi=T.byId[myId()],CS=cityState(T),ct=CS.byCell.get(cell),n=S.nation;
  const yields=hexYields(cell);
  const lake=!ct&&isLake(cell),headEl=`<p class="eyebrow">${ct?(ct.cap?'Capital':'City'):lake?'Your lake':'Your land'}</p><h2 class="mp-h">${ct&&ct.rec&&ct.fn?ccSVG(ct,'cc-s cc-mp'):''}${ct?esc(ct.nm):lake?`Lake in ${esc(lakeShore(cell))}`:`${terrName(cell)} on ${esc(landName(cell))}`}</h2>`;
  const back=`<button class="btn ghost" data-act="map-desel">Back to ${esc(n.name)}</button>`;
  if(ct){
    return headEl+c3Strip(n,Date.now(),{compact:true})+cpPanelCity(ct,T)+`<dl class="mp-dl land-dl"><div><dt>Stands on</dt><dd>${esc(terrName(cell))} on ${esc(landName(cell))}</dd></div><div><dt>The hex yields a day</dt><dd>${yields.length?esc(list(yields)):'Little'}</dd></div>${landRows(cell,T)}</dl><p class="muted">${ct.done.length?esc(list(ct.done.map(k=>BUILDINGS[k].n))):'No buildings yet.'}${ct.prog.length?` Building: ${esc(BUILDINGS[ct.prog[0].k].n)}.`:''}</p>
      ${warGiveHex(cell,T)}<div class="row" style="margin-top:16px"><button class="btn" data-act="ct-goto" data-id="${esc(ct.id)}">${ct.fid===myId()?'Open in Cities':'View in Cities'}</button>${back}</div>`;
  }
  const prob=cityProblem(cell,T);
  if(!S.cityName||S.citySite!==cell||ctnStale()){S.citySite=cell;S.cityName=cityNameIdea(cell);}
  const st=stockNow(n,Date.now()),miss=lacking(CITY_COST,st);
  return headEl+svcHexHTML(cell)+c3Strip(n,Date.now(),{compact:true,need:prob?null:CITY_COST})+`<dl class="mp-dl"><div><dt>Yields a day</dt><dd>${yields.length?esc(list(yields)):lake?'Nothing':'Little'}</dd></div>${siteRows(cell,T,mi)}${landRows(cell,T)}${hexFromCap(cell,T)}</dl>${siteMore(cell,T)}${releaseHex(cell,T)}${swapHex(cell,T)}${warGiveHex(cell,T)}
    ${prob?`<p class="hint" style="margin-top:12px">${esc(prob)}</p><div class="row" style="margin-top:12px">${back}</div>`:`<form id="mc-form" novalidate style="margin-top:14px"><label class="lbl" for="mc-name">Found a city here</label><div class="name-row" style="margin-top:6px"><input class="input" id="mc-name" data-bind="ctname" value="${esc(S.cityName)}" maxlength="30" autocomplete="off">${ctnSuggestBtn()}<button class="btn" type="submit"${miss.length?' disabled':''}>Found</button></div><p class="hint" style="margin-top:6px">${miss.length?'You need '+esc(list(miss))+' more.':'Costs '+costText(CITY_COST)+'.'}</p></form><div class="row" style="margin-top:12px">${back}</div>`}`;
}
const hexYields=cell=>RES.filter(r=>r!=='goods'&&CELL_RES[r][cell]>0).map(r=>fmtAmt(CELL_RES[r][cell])+' '+resName(r));
/* what lies in the ground of a hex of yours, and its place among all your land: on every hex, a city's too */
function landRows(cell,T){
  const d=[];if(CELL_RES.oil[cell]>0)d.push('oil');if(IRON_DEP[cell])d.push('a large iron deposit');
  const L=landRanks(T),k=L.at.get(cell),n=L.list.length;
  return (d.length?`<div><dt>Deposits</dt><dd>${esc(cap1(list(d)))}</dd></div>`:'')+(k===undefined?'':`<div><dt>Its land ranks</dt><dd>${k?ordinal(k+1)+' best':'The best'} of ${n===1?'your one hex':`all your ${n.toLocaleString('en-US')} hexes`} of land</dd></div>`);
}
/* a city on this hex, in the panel: the land it would work, what that yields (the nation's already), what its first
   buildings would add, and how the hex ranks among those where a city could stand; a hex too close to a city keeps the
   short "Nearby" line */
function siteRows(cell,T,mi){
  const sc=citySpotProblem(cell,T)?null:siteCity(cell,T);
  if(!sc)return `<div><dt>Nearby</dt><dd>${esc(siteFacts(cell,T,mi).join(', '))}</dd></div>`;
  const L=siteLand(sc.dist),g=siteGains(sc.dist,S.nation),sp=siteSpots(T),rk=sp.indexOf(cell),sg=citySites(T).indexOf(cell),k=sc.dist.length;
  const works=[`${k} ${k===1?'hex':'hexes'} of your land`,L.hills?`${L.hills} of them ${L.hills===1?'a hill or mountain':'hills or mountains'}`:'',L.oil?(L.oil===1?'an oil deposit':L.oil+' oil deposits'):'',isCoastal(cell)?'on the coast':'',siteSea(cell)].filter(Boolean).join(', ');
  return `<div><dt>As a city</dt><dd>Works ${esc(works)}${sc.r>CITY_DISTRICT?`, reaching ${sc.r} hexes out from the day it is founded`:''}</dd></div>
    <div><dt>Its land yields</dt><dd>${L.y.length?esc(list(L.y))+' a day, which your nation has already':'Little'}</dd></div>
    <div><dt>Buildings would add</dt><dd>${g.length?esc(siteGainText(g))+' a day':'Little from this land'}</dd></div>
    ${rk>=0?`<div><dt>Ranks</dt><dd>${sg>=0?`Suggested site ${sg+1} · `:''}${rk?ordinal(rk+1)+' best':sg>=0?'the best':'The best'} of the ${sp.length} ${sp.length===1?'hex':'hexes'} where a city could stand</dd></div>`:''}`;
}
/* and, under the figures, the land shaded on the map and the third ring a city gains at two million residents */
function siteMore(cell,T){
  const sc=citySpotProblem(cell,T)?null:siteCity(cell,T);if(!sc)return '';
  return `<p class="hint site-more">The shaded hexes on the map are the land it would work.${sc.more>0?` At two million residents it works a third ring too: ${sc.more} more ${sc.more===1?'hex':'hexes'} of your land.`:''}</p>`;
}
/* on the main map: the hexes a city on the selected hex would work (a free hex of yours where a city could stand), and
   numbered, dashed hexes on the suggested sites (1 to 3, as on the Cities page), drawn under the capitals and city names */
function siteDistDraw(g,T,cell,col,s){
  const mi=T.byId[myId()];if(mi===undefined||T.owner[cell]!==mi||cityState(T).byCell.has(cell)||citySpotProblem(cell,T))return;
  const sc=siteCity(cell,T);if(!sc||!sc.dist.length)return;
  const set=new Set(sc.dist);g.beginPath();for(const i of sc.dist)hexFill(g,i,HEX_R+0.5);g.globalAlpha=0.28;g.fillStyle=col.stamp;g.fill();g.globalAlpha=1;
  g.beginPath();edgeList(g,sc.dist,(i,j)=>j<0||!set.has(j));g.strokeStyle=col.stamp;g.lineWidth=2/s;g.stroke();
}
function sitePinsDraw(g,T,scr,off,col,s){
  let sites=[];try{sites=citySites(T);}catch(e){return;}if(!sites.length)return;
  const R=Math.max(3,HEX_R*s-1.5);g.font='700 11px '+MAP_FONT;g.textAlign='center';g.textBaseline='middle';
  sites.forEach((c,k)=>{
    const [x,y]=scr(c);if(off(x,y))return;const on=S.mapCell===c;
    /* a dashed hexagon on the site, then a filled badge with its number just above it */
    g.beginPath();for(let d=0;d<6;d++){const px=x+HCX[d]*R,py=y+HCY[d]*R;if(d)g.lineTo(px,py);else g.moveTo(px,py);}g.closePath();
    g.setLineDash(on?[]:[4,3]);g.lineWidth=2;g.strokeStyle=col.stamp;g.stroke();g.setLineDash([]);
    const by=y-R-10;g.beginPath();g.arc(x,by,8.5,0,Math.PI*2);g.fillStyle=col.stamp;g.fill();g.lineWidth=1.5;g.strokeStyle=col.sheet;g.stroke();
    g.fillStyle=col.sheet;g.fillText(String(k+1),x,by+0.5);
  });
  g.textBaseline='alphabetic';
}
/* the suggested sites in the panel of your own land, so they can be reached without the map: each selects its hex */
function sitePinsBox(T){
  let sites=[];try{sites=citySites(T);}catch(e){}if(!sites.length)return '';
  return `<section class="site-box"><p class="lbl-h">Sites for a new city</p><p class="hint">The numbered, dashed hexes on your land mark the three best places for your next city.</p><ol class="site-pins">${sites.map(c=>`<li><button type="button" class="linkish" data-act="ct-site-map" data-c="${c}">${esc(cap1(placePhrase(c).replace(/^in the |^on /,'')))}</button></li>`).join('')}</ol></section>`;
}
/* your best land, in the same panel: each place selects its hex, and the line under it says what stands there or what
   keeps a city off it. Shown also when the nation may found no more cities: it is about the land, not the next city */
function bestLandBox(T){
  let b=[];try{b=landBest(T);}catch(e){}if(!b.length)return '';
  const CS=cityState(T),why=c=>{const ct=CS.byCell.get(c);return ct?`${ct.nm} stands here.`:citySpotProblem(c,T)||'A city could stand here.';};
  return `<section class="site-box land-box"><p class="lbl-h">Your best land</p><p class="hint">Every hex you hold is ranked by what your land within ${CITY_DISTRICT} hexes of it yields, and by its coast, whatever stands there. Select a hex on the map to see its place.</p><ul class="site-pins">${b.map(([c,k])=>`<li><button type="button" class="linkish" data-act="ct-site-map" data-c="${c}">${k?cap1(ordinal(k+1))+' best':'The best'}: ${esc(terrName(c))} on ${esc(landName(c))}</button><span class="hint land-why">${esc(why(c))}</span></li>`).join('')}</ul></section>`;
}
/* map markers: drawn after national labels, before capitals */
function drawCities(g,T,scr,off,col,s,boxes){
  if(dcCities(g,T,scr,off,col,s,boxes))return;
  const CS=cityState(T),fs=Math.round(11*(typeof axMapL==='function'?axMapL():1)),axMore=(typeof axMapMore==='function'&&axMapMore());
  g.font='italic 600 '+fs+'px '+MAP_FONT;g.textAlign='center';
  for(const ct of CS.all){
    if(!ct.active||ct.cap)continue;
    const [px,py]=scr(ct.c);if(off(px,py))continue;
    mfxCity(g,px,py,col);
    if(ct.done.some(k=>BUILDINGS[k].w)){g.beginPath();g.arc(px,py,7,0,Math.PI*2);g.lineWidth=1.4;g.strokeStyle=col.ink;g.stroke();}
    if(s*HEX_W<(axMore?6:9))continue;
    const tw=mapTW(g,ct.nm),b={x:px-tw/2-2,y:py+6,w:tw+4,h:fs+3};
    if(boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h))continue;
    boxes.push(b);mfxLabel(g,ct.nm,px,py+fs+5,col,3);
  }
}

