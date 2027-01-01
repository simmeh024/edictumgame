/* ───────── trade ───────── */
/* Resources are daily flows. Land yields food, timber, iron and oil; industry makes goods. Each
   nation needs an amount set by its natural size (the hexes its population supports), so land
   taken in war is pure gain. A deal swaps two flows for as long as both sides keep it: the
   proposer's document holds the offer, the partner's holds a mirrored acceptance. */
const RES=['food','timber','iron','oil','goods'];
const RES_INFO={food:['Food','Feeds your people. Shortages slow population growth.'],timber:['Timber','Builds homes, ships and bridges. Shortages drag on the economy.'],iron:['Iron','Makes weapons and tools. Shortages weaken your army.'],oil:['Oil','Fuels tanks and factories. Shortages weaken your army and economy.'],goods:['Goods','Factory output, from your economy and science. Shortages drag on prosperity.']};
/* rare goods (6 December 2026, the owner: "gold should be able to be traded, add a small square next to the other
   materials, eventually more rare goods will be added"). Goods apart from the five materials: no storage limit, no part
   in the economy's flows, and kept out of the Bureau's market. A nation holds each as n[f] {v, t}; a COMMIT hook of the
   good's own banks what it earns and lays on what rareAdd asks of it (the gold section has gold's, and fills RARE_FN with
   how to count it). The nation market trades them beside the five, and every stockpile bar gives each a small square.
   A new one: add it here, give it an icon in STK_ICON and a line in RES_INFO, and a hook and a RARE_FN entry of its own. */
const RARE=['gold'];
const RARE_INFO={gold:{f:'au',one:'bar',many:'bars'}};
const RARE_FN={};
const isRare=r=>RARE.includes(r);
RES_INFO.gold=['Gold','Dug from gold deposits by a Gold Mine. It has no storage limit, can be traded at the nation market, and pays for the grandest buildings: tiers III and IV, the Materials Laboratory and more.'];
/* an amount in words: "20 goods", "1 gold bar", "5 gold bars" */
const qtyName=(q,r)=>isRare(r)?`${q} ${resName(r)} ${q===1?RARE_INFO[r].one:RARE_INFO[r].many}`:`${q} ${resName(r)}`;
const DEMAND={food:2.3,timber:0.8,iron:0.45,oil:0.45,goods:1};
/* a share of the food spoils on its way to the stockpile (2026-11-12: food piled up faster than anything spends it). It is
   taken after the state's share (below, in "goods and iron, balanced") and before the top-up while food is low. Only the
   stockpile feels it: growth and trade deals still count every unit the land makes. */
const FOOD_SPOIL=0.1;
/* a Granary (one per nation, section "the Granary" below) leaves this share of the spoilage: built, then with each of its
   five upgrades (grey to gold), so a gold Granary stops it */
const GRANARY_LEFT=[0.6,0.5,0.4,0.3,0.2,0];
/* the share of food that spoils for the nation at index i of territory T: the best Granary it holds sets it */
function foodSpoilAt(T,i){let g=-1,cut=0;try{const a=cityState(T).agg[i];if(a&&a.gran>=0)g=a.gran;cut=Math.min(0.1,a&&a.tsFoodCut||0);}catch(e){}return FOOD_SPOIL*(g>=0?GRANARY_LEFT[Math.min(GRANARY_LEFT.length-1,g)]:1)*(1-cut);}
const spoilPct=f=>Math.round(f*1000)/10;
/* people eat the land they live on (2026-11-15, the owner: "people eat but 1.4 per hex"). On top of what a nation's
   natural size eats (DEMAND.food for every hex of econSize), every hex of land it holds beyond that size eats FOOD_EAT a
   day. Land credits let nations hold 5–16 times their natural size, so food never ran short and the stockpile filled in
   hours. An average hex grows about 2.1, so a nation on average land keeps about a third of its food spare, and
   mostly-mountain land runs short. Growth never gets faster for it: see foodGrowth. */
/* bigger nations eat more (2026-11-17, the owner picked "eating grows with population"): every hex beyond the core eats
   FOOD_TIER_K more for each of FOOD_TIERS (millions of people) the nation has reached, so 1.54 a hex at 10M, 1.68 at 25M,
   1.82 at 50M. Small nations are untouched; on the 16 Nov snapshot it took 9% off all food banked, most from the largest. */
const FOOD_EAT=1.4,FOOD_TIERS=[10,25,50,100,200],FOOD_TIER_K=0.1;const foodTier=pop=>1+FOOD_TIER_K*FOOD_TIERS.filter(t=>(pop||0)>=t).length;
const foodEaten=(held,z,pop)=>FOOD_EAT*foodTier(pop)*Math.max(0,held-z);
/* population growth from food. q0: supply against what the natural size alone eats, as before (×1.25 at one and a half
   times that); q1: supply against everything eaten, including the people on the land (×1.25 once they are all fed, ×0.5
   with nothing). The lower of the two, so a fed nation keeps the pace it had and only a hungry one slows down. */
const foodGrowth=(q0,q1)=>Math.min(clamp(0.5+0.5*q0,0.5,1.25),clamp(0.5+0.75*Math.min(q1,1),0.5,1.25));
/* firewood (2026-11-15, the owner: nerf timber "a tiny bit", first 0.1 and then "make it 0.2"): the same people out on
   the land burn TIMBER_BURN timber a hex a day beyond the core. Land grows at least 0.3 timber a hex (about 0.7 on
   average), so nations still bank most of it, about 29% less than before; a nation that holds no land beyond its core
   burns nothing. */
const TIMBER_BURN=0.2;
const timberBurnt=(held,z)=>TIMBER_BURN*Math.max(0,held-z);
/* big cities eat (2026-11-22, the owner picked "big cities eat" from the food, timber and iron sinks): a city past its
   first million residents takes CITY_EAT food a day for every million more, on top of what the nation eats. It counts
   as eating, so a nation whose cities go hungry grows more slowly (foodGrowth's q1), never faster. Computer nations'
   cities are left alone. */
const CITY_EAT=1.5;
const cityEaten=popM=>CITY_EAT*Math.max(0,(popM||0)-1);
/* canneries (same day): each Cannery cans up to CAN_FOOD food a day (more with its upgrades) into goods at CAN_RATE, but
   only food that nothing else needs: what the people eat, what keeps growth at its best and the state's share all come
   first, so a Cannery slows and stops by itself as food runs short */
const CAN_FOOD=20,CAN_RATE=0.25;
const MAX_DEALS=12;
/* the partner of an open offer, made to no one in particular (trading from the Community Board, trOpenTaker) */
const TR_OPEN='*';
/* land grows less food (2026-11-17, the owner: nerf food income, land ×0.85 like iron): every food yield of the land,
   river valleys and reclaimed land included, is FOOD_LAND of what it was (lowland 2.04, hills 0.85, mountains 0.17,
   coast +0.85). With the eating steps above it took 29% off the food banked on the 16 Nov snapshot. The map tools copy
   CELL_RES on its own, so the factor is written into it and FOOD_LAND below must stay the same number. */
const CELL_RES=(()=>{
  const N=MAP.N,o={food:new Float32Array(N),timber:new Float32Array(N),iron:new Float32Array(N),oil:new Float32Array(N)},Y=[null,null,[2.4,0.6,0.17],[1,1.4,0.68],[0.2,0.3,1.87]];
  for(let i=0;i<N;i++){
    const t=MAP.T[i];if(t<2)continue;
    o.food[i]=Y[t][0];o.timber[i]=Y[t][1];o.iron[i]=Y[t][2];
    for(let d=0;d<6;d++){const nb=MAP.nbr[i*6+d];if(nb<0||MAP.T[nb]<2){o.food[i]+=1;break;}}
    if(t<4&&hash('oil:'+cellKey(i))%1000<40)o.oil[i]=4.5;
    o.food[i]*=0.85;
  }
  return o;
})();
const FOOD_LAND=0.85;
/* large iron deposits, scattered over the map (the same for every player): mountains most often, then hills, now and then
   lowland, never where there is oil. Each adds IRON_DEP_YIELD iron a day to the land, which an Iron Mine raises by 75%.
   On 2026-11-17 the owner made iron harder to get and oil a little harder: land iron ×0.85 (lowland 0.2, hills 0.8,
   mountains 2.2 and deposits 4 before), oil deposits 5 → 4.5, the Iron Mine [1,1.5] → [0.75,1.1] and Ore Pits
   [0.5,1] → [0.375,0.75] each burning 1 timber a day, Oil Wells +150% → +125%, and 30% of an upgrade's timber
   is paid in iron instead (ugIron). */
const IRON_DEP_YIELD=3.5;
/* every map gets its share: one deposit for every IRON_DEP_PER land hexes (at least IRON_DEP_MIN, at most IRON_DEP_MAX),
   the hexes ranked by a hash weighted towards mountains (25) and hills (8) over lowland (1), so a flat map still has some */
const IRON_DEP_PER=250,IRON_DEP_MIN=24,IRON_DEP_MAX=400,IRON_DEP_W=[0,0,1,8,25];
function ironDepPick(T,oil,keyOf,h){
  const land=[];for(let i=0;i<T.length;i++)if(T[i]>=2&&!oil[i])land.push(i);
  const K=Math.min(land.length,Math.max(IRON_DEP_MIN,Math.min(IRON_DEP_MAX,Math.round(land.length/IRON_DEP_PER))));
  return land.map(i=>[((h('ore:'+keyOf(i))%1000003)+1)/IRON_DEP_W[T[i]],i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,K).map(x=>x[1]);
}
/* the Southern Reaches: the old map's deposits picked from the old map alone, as they always were, and the new land's
   from the new land alone, its own share by the same count (so new land never takes a deposit away from the old) */
function ironDepAll(T,oil,keyOf,h,n5){
  if(!(n5>0&&n5<T.length))return ironDepPick(T,oil,keyOf,h);
  const TS=T.slice();TS.fill(0,0,n5);return ironDepPick(T.subarray(0,n5),oil.subarray(0,n5),keyOf,h).concat(ironDepPick(TS,oil,keyOf,h));
}
const IRON_DEP=(()=>{const a=new Uint8Array(MAP.N);for(const i of bakedTab('d',MAP)||ironDepAll(MAP.T,CELL_RES.oil,cellKey,hash,FRONT_N)){a[i]=1;CELL_RES.iron[i]+=IRON_DEP_YIELD;}return a;})();
const resName=r=>RES_INFO[r][0].toLowerCase();
/* ── fishing grounds and whales (2026-11-28, the owner: "randomly add fish spots near coasts, which gives +5 food to
   cities with a harbor, also add whale spots that gives +2 tourism to cities with a harbor"). Spots scattered over the
   water, the same for every player, like the iron deposits. A fishing ground lies on water beside the land (sea or lake),
   one for every FS_FISH_PER such hexes (at least FS_FISH_MIN, at most FS_FISH_MAX), at least FS_FISH_GAP hexes from the
   next; it adds FS_FISH_FOOD food a day to every city with a working Harbour within FS_FISH_R hexes, whoever holds it.
   Whales keep to the open sea two or three hexes off the coast (never a lake), one for every FS_WHALE_PER such hexes, at
   least FS_WHALE_GAP apart; they bring Tourism +FS_WHALE_TOUR, once, to a nation for each of its cities with a finished
   Harbour within FS_WHALE_R hexes of them (kept in n.bonce as '<city id>:wh<hex>', see fsWhales). Both are placed on the
   map as it was made (MAP_T0), ranked by a hash of the hex (cellKey), so they never move; a hex since reclaimed has lost
   its spot. Tuned on all 27 regions: about 250 fishing grounds and 90 whale spots a map, so that about 38% of the coast's
   hexes have a fishing ground within 3 and 14% whales within 4. Worked out once, on first use (fsSpots).
   With them the Harbour's purple block ships FS_HB_GOODS[0] more goods a day, and its gold block, or a Grand Port, which
   counts as gold, FS_HB_GOODS[1] (instead of the purple's), both flat like the fishing grounds' food (fsHarbour). ── */
const FS_FISH_PER=20,FS_FISH_MIN=12,FS_FISH_MAX=400,FS_FISH_GAP=5,FS_FISH_R=3,FS_FISH_FOOD=5,
  FS_WHALE_PER=100,FS_WHALE_MIN=6,FS_WHALE_MAX=150,FS_WHALE_GAP=8,FS_WHALE_R=4,FS_WHALE_DL=[2,3],FS_WHALE_TOUR=2,FS_HB_GOODS=[3,4];
/* the hexes within R steps of c through the map's neighbours nb, nearest first, with their distance: [[hex,d]] */
function fsBall(nb,c,R){const out=[[c,0]],seen=new Set([c]);for(let k=0;k<out.length;k++){const [x,dx]=out[k];if(dx>=R)continue;for(let d=0;d<6;d++){const j=nb[x*6+d];if(j>=0&&!seen.has(j)){seen.add(j);out.push([j,dx+1]);}}}return out;}
/* the spots of a map (T its terrain as made, nb its neighbours, lk its lakes; keyOf and h the per-hex key and hash), in
   the order they were placed: {fish:[hex], whale:[hex]} */
function fsPick(T,nb,lk,keyOf,h){
  const N=T.length,dl=new Int8Array(N).fill(-1),q=new Int32Array(N);let a=0,b=0;
  for(let c=0;c<N;c++)if(T[c]>=2){dl[c]=0;q[b++]=c;}
  while(a<b){const c=q[a++];if(dl[c]>=FS_WHALE_DL[1])continue;for(let d=0;d<6;d++){const j=nb[c*6+d];if(j>=0&&dl[j]<0){dl[j]=dl[c]+1;q[b++]=j;}}}
  const fc=[],wc=[];for(let c=0;c<N;c++){if(T[c]>=2)continue;if(dl[c]===1)fc.push(c);if(!lk[c]&&dl[c]>=FS_WHALE_DL[0]&&dl[c]<=FS_WHALE_DL[1])wc.push(c);}
  const pick=(cand,per,min,max,gap,tag,blk)=>{
    const K=Math.min(cand.length,Math.max(min,Math.min(max,Math.round(cand.length/per)))),out=[];
    for(const [,c] of cand.map(c=>[h(tag+':'+keyOf(c)),c]).sort((x,y)=>x[0]-y[0]||x[1]-y[1])){
      if(out.length>=K)break;if(blk[c])continue;out.push(c);for(const [j] of fsBall(nb,c,gap-1))blk[j]=1;}
    return out;};
  return {fish:pick(fc,FS_FISH_PER,FS_FISH_MIN,FS_FISH_MAX,FS_FISH_GAP,'fish',new Uint8Array(N)),whale:pick(wc,FS_WHALE_PER,FS_WHALE_MIN,FS_WHALE_MAX,FS_WHALE_GAP,'whale',new Uint8Array(N))};
}
let FSM=null;
function fsSpots(){
  if(FSM&&FSM.reg===REG.id&&FSM.N===MAP.N)return FSM;
  const lk=LAKE||lakeMap();let P;
  /* the Southern Reaches: the old map's spots as they always were, then the new land's, drawn from it alone */
  if(SOUTH){const F=front5(),A=fsPick(F.T0,F.nbr,lk,cellKey,hash),B=fsPick(southT0(),MAP.nbr,lk,cellKey,hash);P={fish:A.fish.concat(B.fish),whale:A.whale.concat(B.whale)};}
  else P=fsPick(MAP_T0,MAP.nbr,lk,cellKey,hash);
  const at=new Uint8Array(MAP.N);
  for(const c of P.fish)at[c]=1;for(const c of P.whale)at[c]=2;
  return FSM={reg:REG.id,N:MAP.N,fish:P.fish,whale:P.whale,at,near:new Map()};
}
/* what lies on a hex of still water: 1 a fishing ground, 2 whales, 0 neither */
function fsAt(c){if(!(c>=0&&c<MAP.N)||MAP.T[c]>=2)return 0;try{return fsSpots().at[c];}catch(e){return 0;}}
/* the fishing grounds and whales a Harbour in a city on hex c reaches, nearest first: {f:[[hex,d]], w:[[hex,d]]} */
function fsNear(c){
  const F=fsSpots();let v=F.near.get(c);
  if(!v){v={f:[],w:[]};if(c>=0&&c<MAP.N)for(const [j,d] of fsBall(MAP.nbr,c,Math.max(FS_FISH_R,FS_WHALE_R))){const k=F.at[j];if(k===1&&d<=FS_FISH_R)v.f.push([j,d]);else if(k===2&&d<=FS_WHALE_R)v.w.push([j,d]);}F.near.set(c,v);}
  return {f:v.f.filter(([j])=>MAP.T[j]<2),w:v.w.filter(([j])=>MAP.T[j]<2)};
}
/* what a working Harbour in city ct (cityState's) adds to its own output: FS_FISH_FOOD food for each fishing ground in
   reach, and the goods of its purple or gold block (a Grand Port counts as gold). {food, goods, f: the grounds, g: the
   block that ships the goods, 'purple', 'gold' or ''} */
function fsHarbour(ct){
  let f=[];try{f=fsNear(ct.c).f;}catch(e){f=[];}
  const tq=ct.tr&&ct.tr.harbour,u=(ct.ug&&ct.ug.harbour)|0,gold=!!(tq&&tq.t>=2)||u>=5,pur=!gold&&u>=4;
  return {food:FS_FISH_FOOD*f.length,goods:gold?FS_HB_GOODS[1]:pur?FS_HB_GOODS[0]:0,f,g:gold?'gold':pur?'purple':''};
}
/* whale watching: Tourism +FS_WHALE_TOUR, once, for each of the nation's cities with a finished Harbour and each whale
   spot within FS_WHALE_R of it (n.bonce '<city id>:wh<hex>'), Harbours built before the whales came included. The
   cities that brought some, for the toast. */
function fsWhales(n,now){
  const got=[];if(!n||n.npc||!n.s)return got;
  for(const c of (n.cities||[])){
    if(!c||!(c.c>=0)||!(c.b||[]).some(b=>b&&b.k==='harbour'&&b.d<=now))continue;
    let w=[];try{w=fsNear(c.c).w;}catch(e){w=[];}
    for(const [j] of w){const key=c.id+':wh'+j;n.bonce=n.bonce||[];if(n.bonce.includes(key))continue;applyEffects(n,{tour:FS_WHALE_TOUR});n.bonce=n.bonce.concat(key).slice(-200);got.push(c);}
  }
  return got;
}
const fmtAmt=x=>{const v=Math.round(x*10)/10;return Number.isInteger(v)?String(v):v.toFixed(1);};
const roundAmt=(v,max=AIR_RULES.land)=>clamp(Math.round((parseFloat(v)||0)*2)/2,0,max);
/* the most of each side a day: more by air (an order, AIR_RULES.order) than by land and sea */
const trAmtMax=()=>S.trade&&S.trade.air?AIR_RULES.order:AIR_RULES.land;
function tradeDocs(){const docs=[];if(S.nation)docs.push([myId(),S.nation]);if(S.mode!=='local')for(const id of Object.keys(S.world))if(id!==S.uid)docs.push([id,S.world[id]]);return docs;}
const mirrored=(x,y)=>x.g[0]===y.r[0]&&x.g[1]===y.r[1]&&x.r[0]===y.g[0]&&x.r[1]===y.g[1];
function collectDeals(){
  const docs=tradeDocs(),by=new Map(docs),active=[],pending=[],seen=new Set();
  for(const [id,d] of docs)for(const x of d.deals||[]){
    if(x.a||seen.has(x.id)||(x.e&&x.e<=Date.now()))continue;
    if(x.w===TR_OPEN){seen.add(x.id);const tk=trOpenTaker(id,x,docs);if(tk==='closed')continue;
      if(tk)active.push({id:x.id,a:id,b:tk.id,ag:x.g,bg:x.r,t:Math.max(x.t,tk.y.t),e:x.e||0,open:1});
      else if(!(Date.now()-x.t>TR_OFFER_MS))pending.push({id:x.id,from:id,to:TR_OPEN,g:x.g,r:x.r,t:x.t,e:x.e||0,nu:0,declined:false,open:1});
      continue;}
    {const tg=by.get(x.w);if(tg&&x.t<(tg.founded||0))continue;}
    seen.add(x.id);
    if(NPC_SET.has(x.w)){if(!npcFell(x.w,null))active.push({id:x.id,a:id,b:x.w,ag:x.g,bg:x.r,t:x.t,e:x.e||0,npc:true});continue;}
    const pd=by.get(x.w),m=pd&&(pd.deals||[]).find(y=>y.id===x.id&&y.a&&y.w===id&&mirrored(x,y));
    if(m)active.push({id:x.id,a:id,b:x.w,ag:x.g,bg:x.r,t:Math.max(x.t,m.t),e:x.e||0,...(x.o?{open:1}:{})});
    else if(!(Date.now()-x.t>TR_OFFER_MS))pending.push({id:x.id,from:id,to:x.w,g:x.g,r:x.r,t:x.t,e:x.e||0,nu:x.nu||0,declined:!!(pd&&(pd.dealNo||[]).includes(x.id))});
  }
  return {active,pending};
}
let econMemo={T:null,k:'',at:0,v:null};
/* a nation's size for its demand and its goods: its population's land budget, as before claims. A nation with claims is
   held at CORE_HEXES in the territory (its land is what it claimed), and that fixed size once stood for every such nation
   here too, so a large one never ran short of food */
function econSize(x){return x.cm?Math.max(CORE_HEXES,budgetOf(x.pop||0)):x.budget;}
function economy(){
  const now=Date.now();
  if(econMemo.v&&now-econMemo.at<1500&&econMemo.ref===S.nation&&econMemo.w===S.world&&Math.floor(now/60000)===Math.floor(econMemo.at/60000)&&(!econMemo.p||polSame(econMemo.p)))return econMemo.v;
  const T=territory();politics();const k=polMemo.k+'|'+cityEpochKey(now);
  if(econMemo.v&&econMemo.T===T&&econMemo.k===k&&(!econMemo.p||polSame(econMemo.p))){econMemo.v.byDoc=new Map(T.list.map((x,i)=>[x.n,i]));Object.assign(econMemo,{at:now,ref:S.nation,w:S.world,p:typeof polFast==='function'?polFast():null});return econMemo.v;}
  const L=T.list.length,mk=()=>Object.fromEntries(RES.map(r=>[r,new Float64Array(L)]));
  const prod=mk(),dem=mk(),exp=mk(),imp=mk(),sup=mk(),ratio=mk(),req=mk(),impF=mk(),held=new Float64Array(L),eat=new Float64Array(L),burn=new Float64Array(L);
  for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o<0)continue;if(MAP.T[c]>=2)held[o]++;prod.food[o]+=CELL_RES.food[c];prod.timber[o]+=CELL_RES.timber[c];prod.iron[o]+=CELL_RES.iron[c];prod.oil[o]+=CELL_RES.oil[c];}
  T.list.forEach((x,i)=>{const s=x.n.s||{},z=econSize(x);prod.goods[i]=z*(0.7+(s.econ==null?50:s.econ)/150+(s.sci==null?40:s.sci)/150);for(const r of RES)dem[r][i]=z*DEMAND[r];eat[i]=foodEaten(held[i],z,x.pop);dem.food[i]+=eat[i];burn[i]=timberBurnt(held[i],z);dem.timber[i]+=burn[i];const pol=x.n.policies||{};for(const k in RES_POL)if(pol[k])for(const r in RES_POL[k])prod[r][i]*=lawRes(x.n,k,r);});
  /* a hex raided in the last day yields nothing for its holder (war, round two: raids) */
  try{for(const c of wrRaided(T,now)){const o=T.owner[c];if(o>=0)for(const r of ['food','timber','iron','oil'])prod[r][o]=Math.max(0,prod[r][o]-CELL_RES[r][c]);}}catch(e){}
  const CSt=cityState(T);T.list.forEach((x,i)=>{const a=CSt.agg[i];for(const r of RES){prod[r][i]+=a.add[r];dem[r][i]+=a.up[r]+((a.upX&&a.upX[r])||0);}});
  /* national research: what its technologies add to output and save in materials ("the National Research Programme") */
  try{rsEcon(T,prod,dem);}catch(e){}
  /* big cities eat (CITY_EAT, beside FOOD_EAT): the residents a city has past its first million, for whoever holds it */
  const ceat=new Float64Array(L);try{for(const ct of CSt.all||[]){if(!ct.active||!(ct.hi>=0))continue;const x=T.list[ct.hi];if(!x||x.npc)continue;const v=cityEaten(ct.population);if(v>0)ceat[ct.hi]+=v;}for(let i=0;i<L;i++)dem.food[i]+=ceat[i];}catch(e){ceat.fill(0);}
  /* war, round two: what wars cost in materials (each war more than the last) and the garrisons of occupied cities */
  let wup=null;try{wup=wrUpkeep(T,CSt,dem,L);}catch(e){wup=null;}
  /* war, round three: factories making munitions (fewer goods, a stronger army) and veterans' pensions */
  let wr3=null;try{wr3=wr3Econ(T,CSt,prod,dem,L);}catch(e){wr3=null;}
  /* colonies across the sea: what they cost in food and goods (iron and oil for a garrison), and what they give
     ("landing parties and colonies", near the end) */
  let lnd=null;try{lnd=lndEcon(T,CSt,prod,dem,L);}catch(e){lnd=null;}
  /* joint military training at work, and the food and iron it uses ("treaties between nations", near the end) */
  let dr=null,drUp=null;try{dr=drPairs(T,CSt);if(dr.length)drUp=drUpkeep(dr,dem,L);}catch(e){dr=null;}
  for(let i=0;i<L;i++)dem.oil[i]*=1-Math.min(0.1,CSt.agg[i]?.tsOilCut||0);
  /* import tariffs: the nation's own policy, or its trade bloc's common tariff (alliance types: imports from fellow
     members stay free of it, through impF) */
  const tariff=T.list.map(x=>Math.max((x.n.policies||{}).importTariffs?0.2:0,typeof alFx==='function'&&alFx(x.id).ct?(alFx(x.id).ctr||0.2):0)),reserve=T.list.map(x=>!!(x.n.policies||{}).strategicReserves);
  const dl=collectDeals(),active=dl.active.filter(d=>T.byId[d.a]!==undefined&&T.byId[d.b]!==undefined&&RES.includes(d.ag[0])&&RES.includes(d.bg[0]));
  for(const d of active){d.sus=!!atWar(d.a,d.b);if(!d.sus&&c3Frozen(d,T))d.sus=d.frz=true;if(!d.sus&&typeof sxPause==='function'){const w=sxPause(d);if(w){d.sus=true;d.sx=w;}}if(d.sus)continue;/* an order too large for land and sea asks for what they carry while nobody flies it */const sh=airShare(d,T);req[d.ag[0]][T.byId[d.a]]+=d.ag[1]*sh;req[d.bg[0]][T.byId[d.b]]+=d.bg[1]*sh;}
  const fac=(r,i)=>req[r][i]>prod[r][i]?prod[r][i]/req[r][i]:1;
  for(const d of active){
    if(d.sus)continue;
    const ai=T.byId[d.a],bi=T.byId[d.b];d.fa=fac(d.ag[0],ai);d.fb=fac(d.bg[0],bi);
    /* a trade bloc's members: more flow between them (and no tariffs, below); its Bloc Exchange, more with outsiders; a
       research accord's study of logistics, more on every deal */
    const am=alSame(d.a,d.b,'trade'),fx=am?alFx(d.a):null,fA=alFx(d.a),fB=alFx(d.b),ta=!!tyOf(d.a,d.b,'trade');
    const fo=am?0:Math.max(fA.flowOut,fB.flowOut),fl=Math.max(fA.flowAll,fB.flowAll);
    /* sanctions: the Assembly's levy on a sanctioned nation's deals with its members, and a customs union's friction
       with outsiders (half its common tariff; "economic sanctions", near the end) */
    const lv=typeof sxLevyOf==='function'?sxLevyOf(d):null;if(lv)d.sxl=lv;
    const cuF=am?0:Math.max(fA.ct?(fA.ctr||0.2)/2:0,fB.ct?(fB.ctr||0.2)/2:0);if(cuF)d.cuf=cuF;
    const ff=Math.min(d.fa,d.fb)*trFlow(d,T,active)*(am?1+fx.flow:1)*(1+fo)*(1+fl)*(ta?1+TY_RULES.fx.flow:1)*jvFlow(d.a,d.b,T)*(lv?1-sxLevyK(lv):1)*(1-cuF)*(typeof cuSame==='function'&&cuSame(d.a,d.b)?1+CU_UN_FLOW:1),qa=d.ag[1]*ff,qb=d.bg[1]*ff;
    /* a trade bloc's members, and the two sides of a trade agreement, pay no import tariffs on each other's goods (impF:
       imports free of them) */
    if((am&&fx.tariffFree)||ta){impF[d.ag[0]][bi]+=qa;impF[d.bg[0]][ai]+=qb;}
    exp[d.ag[0]][ai]+=qa;imp[d.ag[0]][bi]+=qa;exp[d.bg[0]][bi]+=qb;imp[d.bg[0]][ai]+=qb;
    /* by air: the oil its cargo takes (docs/air-routes.md) */
    if(d.air)airFreight(d,qa+qb,T,dem,CSt);
  }
  const price={};
  for(const r of RES){let P=0,D=0;for(let i=0;i<L;i++){sup[r][i]=prod[r][i]-exp[r][i]+imp[r][i]*(1-tariff[i])+impF[r][i]*tariff[i];ratio[r][i]=dem[r][i]>0?sup[r][i]/dem[r][i]:1;P+=prod[r][i];D+=dem[r][i];}price[r]=clamp(P>0?D/P:3,0.4,3);}
  /* canneries (CAN_FOOD, beside CITY_EAT): food beyond what the people eat, what growth at its best wants (half as much
     again as the natural size eats) and the state's share, canned into goods. It comes out of the food on its way to
     the stockpile, so growth, trade and the state's share never feel it */
  const can=new Float64Array(L);
  try{T.list.forEach((x,i)=>{const cap=(CSt.agg[i]&&CSt.agg[i].can)||0;if(!(cap>0)||x.npc)return;
    const d0=dem.food[i]-eat[i]-ceat[i],fl=GB.SHARE*Math.max(0,prod.food[i]-exp.food[i]);
    const v=Math.min(cap,sup.food[i]-Math.max(1.5*d0,dem.food[i]),sup.food[i]-dem.food[i]-fl);if(!(v>0.05))return;
    can[i]=v;sup.food[i]-=v;ratio.food[i]=dem.food[i]>0?sup.food[i]/dem.food[i]:1;
    const g=v*CAN_RATE;prod.goods[i]+=g;sup.goods[i]+=g;ratio.goods[i]=dem.goods[i]>0?sup.goods[i]/dem.goods[i]:1;});}catch(e){}
  const qv=(v,i)=>{v=Math.min(v,1.5);return reserve[i]&&v<1?v+(1-v)/2:v;},q=(r,i)=>qv(ratio[r][i],i);
  /* food against what the nation ate before the people on its land, and in its big cities, did (foodGrowth's q0) */
  const q0=i=>{const d=dem.food[i]-eat[i]-ceat[i];return qv(d>0?sup.food[i]/d:1,i);};
  /* cabFx asks for each nation's city aggregate (bldAggOf): hand it the ones in hand rather than have it find
     the territory and the nation again for every one */
  BFX_HAND={v:CSt,m:new Map(T.list.map((x,i)=>[x.n,CSt.agg[i]||null]))};let eff;
  try{eff=T.list.map((x,i)=>{const a=CSt.agg[i],cf=cabFx(x.n);return {
    army:(0.8+0.13*q('iron',i)+0.07*q('oil',i))*(1+a.army)*(1+(a.transportArmy||0))*(1+cf.army)*(1+((wr3&&wr3.army[i])||0)),
    prosper:(0.82+0.1*q('goods',i)+0.04*q('timber',i)+0.04*q('oil',i))*(1+a.prosper)*(1+cf.prosper),
    growth:clamp(foodGrowth(q0(i),q('food',i))*(1+a.growth)*(1+cf.growth),0.5,growTop(a.growth)),gt:growTop(a.growth)};});}
  finally{BFX_HAND=null;}
  const v={T,prod,dem,exp,imp,sup,ratio,price,eff,held,eat,burn,ceat,can,active,pending:dl.pending,byDoc:new Map(T.list.map((x,i)=>[x.n,i])),dr,drUp,wup,wr3,lnd};
  econMemo={T,k,at:now,ref:S.nation,w:S.world,p:typeof polFast==='function'?polFast():null,v};
  return v;
}
function econOf(n){if(!n)return null;try{const E=economy();let i=E.byDoc.get(n);if(i===undefined){i=E.T.list.findIndex(x=>x.n===n);if(i<0)return null;E.byDoc.set(n,i);}return E.eff[i];}catch(e){return null;}}
function dealsOf(id){return economy().active.filter(d=>d.a===id||d.b===id);}
function npcVerdict(id,g,r){
  const E=economy(),j=E.T.byId[id],nm=nameOf(id);
  if(j===undefined)return {ok:false,why:`${nm} has no land to trade from.`};
  if(warWith(id).war)return {ok:false,why:`You are at war with ${nm}.`};
  {const sx=typeof sxDealWhy==='function'?sxDealWhy(myId(),id,g,r):'';if(sx)return {ok:false,why:sx};}
  if(gwOf(S.nation,id)<=C3_HOSTILE)return {ok:false,why:`${nm} regards you as hostile and will not trade until relations improve.`};
  const mySpare=spareOf(E,myId(),g[0]);if(mySpare<g[1]-1e-9)return {ok:false,why:mySpare<0.05?`You have no ${resName(g[0])} to spare, so ${nm} would get nothing.`:`You can spare only ${fmtAmt(mySpare)} ${resName(g[0])} a day.`};
  const spare=E.sup[r[0]][j]-E.dem[r[0]][j];
  if(spare<r[1]-1e-9)return {ok:false,why:spare<0.05?`${nm} has no ${resName(r[0])} to spare.`:`${nm} can spare only ${fmtAmt(spare)} ${resName(r[0])} a day.`};
  if(E.ratio[g[0]][j]>1.3)return {ok:false,why:`${nm} already has more ${resName(g[0])} than it needs.`};
  const want=Math.ceil(r[1]*E.price[r[0]]*0.9/E.price[g[0]]*cuTradeQuote(myId(),id).factor*(typeof asmMarkTrade==='function'?asmMarkTrade(myId()):1)*(typeof asmBoonTrade==='function'?asmBoonTrade(myId()):1)*(typeof famDeal==='function'?famDeal(S.nation,id):1)*2)/2;
  if(g[1]<want-1e-9)return {ok:false,why:`${nm} wants at least ${fmtAmt(want)} ${resName(g[0])} a day for that.`};
  return {ok:true,why:`${nm} would accept this deal.`};
}

/* trade actions */
function liveDeals(n){const E=economy(),now=Date.now();return (n.deals||[]).filter(x=>!(x.e&&x.e<=now)&&(x.a?E.active.some(d=>d.id===x.id):(E.active.some(d=>d.id===x.id)||now-x.t<=TR_OFFER_MS)));}
function dealSlots(){const E=economy(),me=myId();return E.active.filter(d=>d.a===me||d.b===me).length+E.pending.filter(p=>p.from===me&&!p.declined).length;}
function proposeDeal(){
  const t=S.trade,x=findNation(t.w),mx=trAmtMax(),g=[t.gr,roundAmt(t.ga,mx)],r=[t.rr,roundAmt(t.ra,mx)];
  const fail=m=>{S.tradeMsg=m;render();};
  if(!x||x.me)return fail('Choose a nation to trade with.');
  if(g[0]===r[0])return fail('Choose two different resources.');
  if(!(g[1]>0&&r[1]>0))return fail('Enter amounts above zero.');
  if(warWith(x.id).war)return fail(`You are at war with ${x.n.name}, so trade is impossible.`);
  {const sx=typeof sxDealWhy==='function'?sxDealWhy(myId(),x.id,g,r):'';if(sx)return fail(sx);}
  if(dealSlots()>=maxDeals())return fail(`You already have ${maxDeals()} deals and offers. End one before proposing another.`);
  if(x.npc){const v=npcVerdict(x.id,g,r);if(!v.ok)return fail(v.why);}
  const fl=t.air?airFor(x.id):null;if(fl&&fl.why)return fail(fl.why);
  const n=clone(S.nation),now=Date.now(),days=TR_ENDS.some(e=>e[0]===+t.end)?+t.end:0,deal={id:Math.random().toString(36).slice(2,10),w:x.id,g,r,t:now};
  if(days)deal.e=now+days*TR_DAY;
  n.deals=liveDeals(n).concat(deal);
  /* by air: the flight is opened with the offer, and waits for the answer */
  if(fl)airOpenDeal(n,fl,deal,!x.npc,now);
  /* a counter-offer declines the offer it answers */
  const ctr=t.counter&&economy().pending.find(p=>p.id===t.counter&&p.from===x.id&&p.to===myId());
  if(ctr)n.dealNo=(n.dealNo||[]).concat(ctr.id).slice(-20);
  t.counter='';t.air='';
  if(x.npc){n.log.unshift({t:now,k:'trade',a:x.id,b:x.n.name,d:[g,r]});n.log=n.log.slice(0,60);}
  commit(n);
  S.tradeMsg=x.npc?`${x.n.name} accepted. The deal starts today.`:ctr?`Counter-offer sent to ${x.n.name}. Their offer was declined.`:`Offer sent to ${x.n.name}. The deal starts when they accept it.`;
  render();toast(x.npc?'Trade deal signed with '+x.n.name+'.':'Offer sent to '+x.n.name+'.');
}
function acceptDeal(id){
  const p=economy().pending.find(d=>d.id===id&&d.to===myId());if(!p)return;
  if(warWith(p.from).war){S.tradeMsg=`You are at war with ${nameOf(p.from)}.`;render();return;}
  {const sx=typeof sxDealWhy==='function'?sxDealWhy(myId(),p.from,p.r,p.g):'';if(sx){S.tradeMsg=sx;render();return;}}
  if(dealSlots()>=maxDeals()){S.tradeMsg=`You already have ${maxDeals()} deals and offers. End one first.`;render();return;}
  const n=clone(S.nation),now=Date.now();
  const acc={id,w:p.from,g:p.r,r:p.g,t:now,a:1,s:p.t};if(p.e)acc.e=p.e;
  n.deals=liveDeals(n).concat(acc);
  n.log.unshift({t:now,k:'trade',a:p.from,b:nameOf(p.from),d:[p.r,p.g]});n.log=n.log.slice(0,60);
  commit(n);S.tradeMsg=`Deal agreed with ${nameOf(p.from)}.`;render();toast('Trade deal signed with '+nameOf(p.from)+'.');
}
function declineDeal(id){const n=clone(S.nation);n.dealNo=(n.dealNo||[]).concat(id).slice(-20);{const p=economy().pending.find(q=>q.id===id);if(p){n.log.unshift({t:Date.now(),k:'tradeno',a:p.from,b:nameOf(p.from)});n.log=n.log.slice(0,60);}}commit(n);S.tradeMsg='Offer declined.';render();}
function cancelDeal(id){
  const n=clone(S.nation);try{trOpenLock(n);}catch(e){}
  const x=(n.deals||[]).find(d=>d.id===id);if(!x)return;
  const act=economy().active.find(d=>d.id===id),now=Date.now();
  n.deals=n.deals.filter(d=>d.id!==id);
  if(x.a)n.dealNo=(n.dealNo||[]).concat(id).slice(-20);
  if(act){n.log.unshift({t:now,k:'tradeend',a:x.w,b:nameOf(x.w),d:[x.g,x.r],s:act.t});n.log=n.log.slice(0,60);}
  commit(n);S.tradeMsg=act?`The deal with ${nameOf(x.w)} has ended.`:x.w===TR_OPEN?'Open offer withdrawn.':'Offer withdrawn.';render();
}
function fillDeal(w,rr,ra,quiet){
  const E=economy(),i=E.T.byId[myId()];
  S.trade.w=w;S.trade.rr=rr;
  if(i!==undefined){
    const opt=RES.filter(r=>r!==rr).map(r=>({r,spare:E.sup[r][i]-E.dem[r][i]})).sort((a,b)=>b.spare-a.spare)[0],pg=E.price[opt.r],pr=E.price[rr];
    const fx=cuTradeQuote(myId(),w).factor;
    let ga=Math.ceil(ra*pr/pg*fx*2)/2;
    if(opt.spare>=0.5&&ga>opt.spare){ga=Math.floor(opt.spare*2)/2;ra=Math.max(0.5,Math.floor(ga*pg/(pr*fx)*2)/2);}
    S.trade.gr=opt.r;S.trade.ga=String(Math.max(0.5,ga));
  }
  S.trade.ra=String(ra);S.trade.touched=true;if(quiet)return;TRV.tab='floor';S.tradeMsg='';render();try{trvHash();}catch(e){}
  const f=document.getElementById('deal-form');if(f)f.scrollIntoView({block:'nearest',behavior:'smooth'});
}

/* ── waiting offers (2026-11-17): how long an offer has waited, when the other side was last about, a one-time reminder
   after a day, and offers nobody answers lapse after TR_OFFER_DAYS (their slot frees itself) ── */
const TR_OFFER_DAYS=7,TR_OFFER_MS=TR_OFFER_DAYS*864e5,TR_NUDGE_MS=864e5;
function trDur(ms){const h=Math.floor(ms/36e5),d=Math.floor(h/24);return d?`${d} d ${h%24} h`:h?`${h} h`:`${Math.max(1,Math.round(ms/6e4))} min`;}
function trAgeCls(ms){return ms>=3*864e5?'old':ms>=864e5?'mid':'new';}
function trWait(p,now){const a=now-p.t,left=Math.max(0,Math.ceil((p.t+TR_OFFER_MS-now)/864e5));
  return `<span class="tr-age ${trAgeCls(a)}" title="Sent ${esc(fmtDate(p.t))}">Waiting ${trDur(a)}</span><span class="deal-end">lapses ${left<=1?'within a day':'in '+left+' days'}</span>`;}
function trSeen(id,now){const x=findNation(id);if(!x||x.npc)return '';const o=onlSeen(x,now);if(o)return 'online now';const t=x.n&&x.n.updatedAt;return t?'last active '+rel(t):'';}
/* how quickly a player usually answers offers: the median wait of the offers they accepted (two or more) */
function trResp(id){const d=id===myId()?S.nation:S.world[id];if(!d)return '';const w=(d.deals||[]).filter(x=>x.a&&x.s&&x.t>=x.s).map(x=>x.t-x.s).sort((a,b)=>a-b);if(w.length<2)return '';return 'usually answers within ~'+trDur(w[w.length>>1]);}
function trMeta(id,now){const b=[trSeen(id,now),trResp(id)].filter(Boolean);return b.length?`<span class="deal-end tr-meta">${esc(nameOf(id))}: ${esc(b.join(' · '))}</span>`:'';}
function trNudge(id){const n=clone(S.nation),x=(n.deals||[]).find(d=>d.id===id&&!d.a);if(!x||x.nu||Date.now()-x.t<TR_NUDGE_MS)return;x.nu=Date.now();commit(n);S.tradeMsg=`Reminder sent to ${nameOf(x.w)}.`;render();}
/* ── the trade market board: every nation in the region against every resource, how much each can spare. Exact for
   allies and trade-agreement partners, in bands for the rest. Click a column to rank suppliers; click a cell with a
   surplus to fill in the deal form. Trend arrows compare with this device's snapshot from an earlier day. ── */
function trExact(id){const me=myId();return alSame(me,id,'trade')||!!tyOf(me,id,'trade');}
function trBand(v){return v>=5?['plenty','Plenty']:v>=1?['some','Some']:v>-1?['even','Even']:['short','Short'];}
function trShow(id,v){return trExact(id)?(v>0?'+':v<0?'−':'')+fmtAmt(Math.abs(v)):trBand(v)[1].toLowerCase();}
function trSnap(E){
  const k='edictum.trb.'+myId(),day=Math.floor(Date.now()/864e5);let h={};
  try{h=JSON.parse(localStorage.getItem(k)||'{}')||{};}catch(e){h={};}
  const cur={d:day,v:{}};E.T.list.forEach((x,j)=>{cur.v[x.id]={};for(const r of RES)cur.v[x.id][r]=Math.round((E.sup[r][j]-E.dem[r][j])*10)/10;});
  if(h.cur&&h.cur.d!==day)h.prev=h.cur;h.cur=cur;
  try{localStorage.setItem(k,JSON.stringify(h));}catch(e){}
  return h.prev&&h.prev.v||null;
}
function trBoard(E,i,me,fav){
  const now=Date.now(),prev=trSnap(E),bs=S.trade.bs||'';
  const lack=RES.filter(r=>E.ratio[r][i]<0.9),extra=RES.filter(r=>E.ratio[r][i]>1.1&&E.sup[r][i]-E.dem[r][i]>=1);
  const rows=[];E.T.list.forEach((x,j)=>{if(x.me||x.id===me)return;const sp={};for(const r of RES)sp[r]=E.sup[r][j]-E.dem[r][j];
    const gets=lack.filter(r=>sp[r]>=1),gives=extra.filter(r=>E.ratio[r][j]<0.9);
    rows.push({x,j,sp,war:!!warWith(x.id).war,fav:fav.includes(x.id),match:gets.length&&gives.length?{gets,gives}:null});});
  rows.sort((a,b)=>(b.fav-a.fav)||(a.war-b.war)||(bs?b.sp[bs]-a.sp[bs]:(!!b.match-!!a.match))||String(a.x.n.name).localeCompare(String(b.x.n.name)));
  const arrow=(id,r,v)=>{const o=prev&&prev[id];if(!o||o[r]==null)return '';const d=v-o[r];return Math.abs(d)<0.5?'':d>0?'<i class="tb-tr up" title="Growing since an earlier day">▲</i>':'<i class="tb-tr down" title="Shrinking since an earlier day">▼</i>';};
  const head=`<tr><th scope="col">Nation</th>${RES.map(r=>`<th scope="col" class="num"><button type="button" class="linkish small${bs===r?' on':''}" data-act="tr-bs" data-v="${bs===r?'':r}" aria-pressed="${bs===r}" title="Rank suppliers of ${resName(r)}">${resIco(r,'s')}${RES_INFO[r][0]}${bs===r?' ▾':''}</button></th>`).join('')}</tr>`;
  const tbN=S.trade.tbN||20,tbQ=(S.trade.tbQ||'').trim().toLowerCase();
  const tbHide=(o,k)=>tbQ?!String(o.x.n.name).toLowerCase().includes(tbQ):k>=tbN;
  const body=rows.map((o,k)=>{const id=o.x.id;
    const cells=RES.map(r=>{const v=o.sp[r],b=trBand(v),txt=trShow(id,v),need=lack.includes(r),can=!o.war&&v>=1;
      const inner=`${esc(txt)}${arrow(id,r,v)}`;
      return `<td class="num tb-c ${b[0]}${need&&v>=1?' want':''}">${can?`<button type="button" class="tb-cell" data-act="tr-fill" data-w="${esc(id)}" data-r="${r}" data-a="${Math.max(0.5,Math.min(8,Math.floor(v*2)/2))}" title="Propose: ${esc(o.x.n.name)} sends you ${resName(r)}">${inner}</button>`:inner}</td>`;}).join('');
    const tags=[o.x.npc?'computer':'',alSame(me,id,'trade')?'your trade bloc':sameAlliance(me,id)?'ally':'',tyOf(me,id,'trade')?'trade agreement':'',o.war?'at war':''].filter(Boolean);
    const mt=o.match?`<span class="pill up tb-match" title="${esc(`They can spare ${list(o.match.gets.map(resName))} and lack ${list(o.match.gives.map(resName))}, which you have spare`)}">Match</span>`:'';
    return `<tr class="${o.war?'tb-war':''}${o.match?' tb-m':''}" data-tbk="${k}" data-tbn="${esc(String(o.x.n.name).toLowerCase())}"${tbHide(o,k)?' hidden':''}><th scope="row"><button type="button" class="tb-star" data-act="tr-fav-id" data-id="${esc(id)}" aria-pressed="${o.fav}" title="${o.fav?'Unpin':'Pin to the top'}">${o.fav?'★':'☆'}</button> ${esc(o.x.n.name)}${mt}${tags.length?`<span class="hint tb-tags">${esc(tags.join(' · '))}</span>`:''}</th>${cells}</tr>`;}).join('');
  const top=bs?rows.filter(o=>!o.war&&o.sp[bs]>=1).slice(0,3).map(o=>o.x.n.name):[];
  return `<section class="tb"><h2 class="h2">Market board</h2><p class="hint">What every nation in your region can spare each day, and what it is short of. Exact figures for allies and trade-agreement partners, bands for the rest. Choose a resource to rank suppliers; select a figure to fill in a deal. Matches have what you lack and lack what you have spare.</p>
  ${bs?`<p class="tb-sup">${top.length?`Best suppliers of ${resName(bs)}: <b>${esc(list(top))}</b>`:`Nobody can spare ${resName(bs)} right now.`} <button type="button" class="linkish small" data-act="tr-bs" data-v="">Clear</button></p>`:''}
  ${rows.length>20?`<p class="tb-find"><input type="search" id="tb-q" aria-label="Find a nation" placeholder="Find a nation…" value="${esc(S.trade.tbQ||'')}" autocomplete="off"></p>`:''}
  <div class="tbl-wrap"><table class="tbl tb-tbl"><thead>${head}</thead><tbody>${body||`<tr><td colspan="${RES.length+1}">No other nations in your region yet.</td></tr>`}</tbody></table></div>
  <p class="tb-more"${tbQ||rows.length<=tbN?' hidden':''}><button type="button" class="linkish" data-act="tr-more">Show ${Math.min(20,rows.length-tbN)} more</button> <span class="hint">${Math.min(tbN,rows.length)} of ${rows.length} nations</span></p>
  <p class="tb-none hint"${tbQ&&!rows.some(o=>!tbHide(o,0))?'':' hidden'}>No nation by that name.</p></section>`;
}
function tradeNotice(){
  if(!S.nation)return '';
  const me=myId(),inc=economy().pending.filter(p=>p.to===me&&!p.declined&&!(S.nation.dealNo||[]).includes(p.id));
  if(!inc.length)return '';
  const nu=[...new Set(inc.filter(p=>p.nu).map(p=>nameOf(p.from)))];
  return `<button class="notice" data-act="go" data-v="trade" data-t="deals"><span class="notice-k">Board of Trade</span><span>${esc(list([...new Set(inc.map(p=>nameOf(p.from)))]))} ${inc.length===1?'offers you a trade deal':'offer you trade deals'}.${nu.length?` ${esc(list(nu))} sent a reminder.`:''}</span><span class="notice-go">Open trade →</span></button>`;
}

/* the trade page */
function dealPreview(){
  const t=S.trade,x=findNation(t.w);if(!x)return '';
  const E=economy(),i=E.T.byId[myId()],j=E.T.byId[x.id],mx=trAmtMax(),g=[t.gr,roundAmt(t.ga,mx)],r=[t.rr,roundAmt(t.ra,mx)],bits=[];
  if(g[0]===r[0])return '<p class="err">Choose two different resources.</p>';
  if(i!==undefined){
    bits.push(`You produce ${fmtAmt(E.prod[g[0]][i])} ${resName(g[0])} a day${E.exp[g[0]][i]>0?`, and already send ${fmtAmt(E.exp[g[0]][i])} abroad`:''}.`);
    if(g[1]>E.prod[g[0]][i]-E.exp[g[0]][i]+1e-9)bits.push('That is more than you have free, so your deals for it will only be delivered in part.');
    const after=(E.sup[g[0]][i]-g[1])/E.dem[g[0]][i];if(after<0.9)bits.push(`Sending it leaves you with ${Math.max(0,Math.round(after*100))}% of the ${resName(g[0])} you need.`);
  }
  if(j!==undefined){const sp=Math.max(0,E.sup[r[0]][j]-E.dem[r[0]][j]);bits.push(sp<0.05?`${x.n.name} has no ${resName(r[0])} to spare${!x.npc?', so they may not be able to deliver it':''}.`:`${x.n.name} has ${trExact(x.id)?fmtAmt(sp)+' '+resName(r[0])+' a day':(sp>=5?'plenty of ':'some ')+resName(r[0])} to spare${!x.npc&&sp<r[1]?', so they may only be able to deliver part of it':''}.`);}
  bits.push(cuTradeText(x.id));
  bits.push(`At world prices, ${fmtAmt(r[1])} ${resName(r[0])} is worth about ${fmtAmt(r[1]*E.price[r[0]]/E.price[g[0]])} ${resName(g[0])}.`);
  if(+t.end)bits.push(`The deal ends by itself after ${t.end} days.`);
  if(!t.air&&Math.max(+t.ga||0,+t.ra||0)>AIR_RULES.land)bits.push(`By land and sea a deal carries at most ${AIR_RULES.land} a day of each${airMine()?'; by air it can be more':''}.`);
  const fl=t.air?airFor(x.id):null,fly=fl&&!fl.why?airOrderText(fl,g[1]+r[1],E,i):'';
  let verdict;
  if(warWith(x.id).war)verdict=`<p class="err">You are at war with ${esc(x.n.name)}.</p>`;
  else if(typeof sxDealWhy==='function'&&sxDealWhy(myId(),x.id,g,r))verdict=`<p class="err">${esc(sxDealWhy(myId(),x.id,g,r))}</p>`;
  else if(fl&&fl.why)verdict=`<p class="err">${esc(fl.why)}</p>`;
  else if(x.npc){const v=npcVerdict(x.id,g,r),want=npcWant(x.id,g,r);verdict=`<p class="${v.ok?'ok-line':'err'}">${esc(v.why)}</p>${!v.ok&&g[1]<want-1e-9&&want<=mx?`<p><button type="button" class="linkish small" data-act="tr-fair" data-v="${want}">Offer ${fmtAmt(want)} ${esc(resName(g[0]))} instead</button></p>`:''}`;}
  else verdict=`<p class="muted">${esc(x.n.name)} sees your offer the next time they open Trade. The deal starts when they accept it.</p>`;
  return `${fly}<p class="muted">${esc(bits.join(' '))}</p>${verdict}`;
}
function dealRow(partner,give,get,status,actions,e){
  const x=partner===TR_OPEN?null:findNation(partner);if(e)status+=`<span class="deal-end">${trEndsIn(e)}</span>`;
  return `<li class="deal">${x?`<span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span>`:''}<div class="deal-b"><b>${partner===TR_OPEN?`Open to every nation of ${esc(REG.name)}`:esc(nameOf(partner))}</b><span>You send ${fmtAmt(give[1])} ${resName(give[0])} a day · you receive ${fmtAmt(get[1])} ${resName(get[0])} a day</span></div>${status}<span class="deal-a">${actions}</span></li>`;
}
function cityTradeNote(){
  const T=territory(),i=T.byId[myId()];if(i===undefined)return '';
  const a=cityState(T).agg[i],add=RES.filter(r=>a.add[r]>0.05).map(r=>'+'+fmtAmt(a.add[r])+' '+resName(r)),up=RES.filter(r=>a.up[r]>0.05).map(r=>fmtAmt(a.up[r])+' '+resName(r));
  if(!add.length&&!up.length)return `<p class="hint res-pol">Buildings in your cities can raise this output. <button class="linkish small" data-act="go" data-v="cities">Open Cities</button></p>`;
  return `<p class="hint res-pol">Your buildings add ${esc(list(add))} a day${up.length?`, and use ${esc(list(up))} a day`:''}. These are included above.</p>`;
}
function resPolicyNote(n){
  const pol=n.policies||{},pct=m=>(m>1?'+':'−')+lawPct(m)+'%';
  const act=Object.keys(RES_POL).filter(k=>pol[k]&&POLICIES[k]).map(k=>POLICIES[k][0]+' ('+Object.keys(RES_POL[k]).map(r=>RES_INFO[r][0].toLowerCase()+' '+pct(lawRes(n,k,r))).join(', ')+(k==='importTariffs'?', imports worth 20% less':'')+')');
  if(pol.strategicReserves)act.push('Strategic Reserves (shortages do half as much harm)');
  return `<p class="hint res-pol">${act.length?'Policies in force: '+esc(list(act))+'.':'None of your policies change your output yet. Edicts about farms, forests, mines, oil and industry can.'}</p>`;
}
/* ── trade page helpers ── */
/* deals kept on a nation: more than any nation's slots (12 base, Market Halls, alliance, rented) */
const TR_STORE=48;
function trLogAmts(d){if(!Array.isArray(d)||d.length!==2)return null;const o=d.map(a=>Array.isArray(a)&&RES.includes(a[0])&&Number.isFinite(a[1])?[a[0],clamp(Math.round(a[1]*2)/2,0,100)]:null);return o[0]&&o[1]?o:null;}
const TR_DAY=864e5,TR_ENDS=[[0,'No end date'],[7,'7 days'],[30,'30 days']];
/* a rented slot: goods from the stockpile for a week, at most two at once */
const TR_X_COST=40,TR_X_MAX=2,TR_X_DAYS=7;
function trXSlots(n,now){now=now||Date.now();return ((n&&n.trX)||[]).filter(t=>Number.isFinite(t)&&t>now);}
function trEndsIn(e){const d=Math.max(0,Math.ceil((e-Date.now())/TR_DAY));return d<=1?'ends within a day':`ends in ${d} days`;}
function npcWant(id,g,r){const E=economy();return Math.ceil(r[1]*E.price[r[0]]*0.9/E.price[g[0]]*cuTradeQuote(myId(),id).factor*(typeof asmMarkTrade==='function'?asmMarkTrade(myId()):1)*(typeof asmBoonTrade==='function'?asmBoonTrade(myId()):1)*(typeof famDeal==='function'?famDeal(S.nation,id):1)*2)/2;}
function rentSlot(){
  const n=clone(S.nation),now=Date.now(),st=stockNow(n,now),x=trXSlots(n,now);
  if(x.length>=TR_X_MAX){S.tradeMsg=`You already rent ${TR_X_MAX} extra slots.`;render();return;}
  if(st.goods+1e-6<TR_X_COST){S.tradeMsg=`Renting a slot costs ${TR_X_COST} goods from your stockpile. You have ${fmtStock(st.goods)}.`;render();return;}
  st.goods-=TR_X_COST;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.trX=x.concat(now+TR_X_DAYS*TR_DAY);commit(n);S.tradeMsg=`Extra deal slot rented for ${TR_X_DAYS} days. Deals already signed keep running when it lapses.`;render();
}
function trFavToggle(id){if(!id)return;const n=clone(S.nation),f=(n.trFav||[]).filter(x=>x!==id);if(f.length===((n.trFav||[]).length))f.unshift(id);n.trFav=f.slice(0,8);commit(n);render();}
/* a daily point per device for the trend lines: net trade and world price per resource, 14 days kept */
function trHist(E,i){
  const k='edictum.trh.'+myId(),day=Math.floor(Date.now()/TR_DAY);let h=[];
  try{h=JSON.parse(localStorage.getItem(k)||'[]');if(!Array.isArray(h))h=[];}catch(e){h=[];}
  const pt={d:day,n:{},p:{}};for(const r of RES){pt.n[r]=Math.round((E.imp[r][i]-E.exp[r][i])*10)/10;pt.p[r]=Math.round(E.price[r]*100)/100;}
  h=h.filter(x=>x&&x.d!==day&&x.d>day-14).concat(pt).sort((a,b)=>a.d-b.d);
  try{localStorage.setItem(k,JSON.stringify(h));}catch(e){}
  return h;
}
function spark(vals,label){
  if(vals.length<2)return '';
  const w=72,h=18,lo=Math.min(...vals,0),hi=Math.max(...vals,0),sp=hi-lo||1,X=j=>(j/(vals.length-1)*w).toFixed(1),Y=v=>(h-1-(v-lo)/sp*(h-2)).toFixed(1);
  return `<svg class="tr-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><line x1="0" x2="${w}" y1="${Y(0)}" y2="${Y(0)}" class="z"/><polyline points="${vals.map((v,j)=>X(j)+','+Y(v)).join(' ')}"/></svg>`;
}
/* deliveries missing from your active deals, per resource you receive */
function trHealth(E,me){
  const short={};let bad=0;
  for(const d of E.active){if(d.a!==me&&d.b!==me)continue;const mine=d.a===me,get=mine?d.bg:d.ag;const f=d.sus?0:Math.min(d.fa==null?1:d.fa,d.fb==null?1:d.fb);if(f<0.995){bad++;short[get[0]]=(short[get[0]]||0)+get[1]*(1-f);}}
  const parts=RES.filter(r=>short[r]>0.05).map(r=>fmtAmt(short[r])+' '+resName(r));
  if(!bad)return '';
  return `<p class="deal-warn tr-health">${bad===1?'One deal is':bad+' deals are'} not delivering in full: you are missing ${esc(list(parts))} a day. Suspended and frozen deals deliver nothing; the others are short because a side cannot spare enough.</p>`;
}
function trLog(n){
  const L=(n.log||[]).filter(l=>l.k==='trade'||l.k==='tradeend'||l.k==='tradeno').slice(0,12);
  if(!L.length)return '<p class="hint">Deals you sign, end and decline will be listed here.</p>';
  const amt=a=>Array.isArray(a)&&RES.includes(a[0])?fmtAmt(a[1])+' '+resName(a[0]):'';
  return `<ul class="tr-log">${L.map(l=>{
    let t=l.k==='trade'?`Signed with ${esc(l.b||'')}`:l.k==='tradeend'?`Ended with ${esc(l.b||'')}`:`Declined an offer from ${esc(l.b||'')}`;
    if(l.d&&amt(l.d[0]))t+=` · sent ${amt(l.d[0])}, received ${amt(l.d[1])} a day`;
    if(l.k==='tradeend'&&l.s&&l.d&&amt(l.d[1])){const days=Math.max(1,Math.round((l.t-l.s)/TR_DAY));t+=` · ran ${days} day${days>1?'s':''}, about ${fmtAmt(l.d[1][1]*days)} ${resName(l.d[1][0])} received`;}
    return `<li><span class="muted">${esc(fmtDate(l.t))}</span> ${t}</li>`;}).join('')}</ul>`;
}
/* deal slots: used of available, with where the slots come from */
function trSlotsLine(){
  const used=dealSlots(),max=maxDeals(),al=alFx(myId()).slots||0,mk=mktSlots(),free=Math.max(0,max-used);
  const rx=trXSlots(S.nation);
  const src=[`${MAX_DEALS} base`];if(mk)src.push(`${mk} from Market Hall${mk>1?'s':''}`);if(typeof wlSlots==='function'&&wlSlots())src.push('1 from your Bonded Warehouse');if(typeof airSlots==='function'&&airSlots())src.push(`${airSlots()} from your Airport`);if(al)src.push(`${al} from your alliance`);if(rx.length)src.push(`${rx.length} rented until ${fmtDate(Math.min(...rx))}`);
  const tip=mk?'':' Build a Market Hall for one more.';
  return `<div class="tr-slots${free?'':' full'}"><p><b>${used} of ${max}</b> deal slots used <span class="hint">(${esc(src.join(', '))})</span></p><span class="sbar${free?'':' down'}" role="img" aria-label="${used} of ${max} deal slots used"><i style="width:${max?Math.min(100,used/max*100):0}%"></i></span><p class="hint">${free?`${free} free. Offers you send count until they are answered or withdrawn.`:'All slots in use. End a deal or withdraw an offer to propose another.'}${tip}</p>${rx.length<TR_X_MAX?`<p><button type="button" class="linkish small" data-act="tr-rent">Rent one more slot for ${TR_X_DAYS} days (${TR_X_COST} goods from your stockpile)</button></p>`:''}</div>`;
}
/* ───────── the Board of Trade in four tabs (1 December 2026) ─────────
   The page had grown to carry six jobs at once: the resource dashboard, the deals inbox, the propose form, a chip
   list of partners, the market board and, since the nation market, a second market with a second form. They are
   now four tabs, built the way the Nation page's are (NV_TABS): only the open one is drawn.
   · Floor   what a player comes here to do: the resources at a glance, and the form, the slot meter beside it.
   · Deals   everything waiting on an answer, theirs or yours, with whatever an embargo, an export ban, the
             Assembly's sanctions or a customs union does to each one.
   · Market  who in the region could trade with you (the board) and the nation market's one-time exchanges, ruled
             apart, because a standing deal and a single swap are different things.
   · Ledger  prices, trends and the history, read now and then rather than on every visit.
   The old "World market" chip list is gone. The board says the same thing with exact figures for the partners who
   have earned them, fills the form the same way, and three things called "market" on one page was two too many. */
const TR_TABS=[['floor','Floor'],['deals','Deals'],['market','Market'],['ledger','Ledger']];
const TRV={tab:'floor',want:''};
const trvTab=()=>TR_TABS.some(([k])=>k===TRV.tab)?TRV.tab:(TRV.tab='floor');
/* what the tabs share. economy() is the heavy part, and a pass keeps it, so each tab may ask for it freely. */
function trvCtx(){
  const n=S.nation,E=economy(),me=myId(),i=E.T.byId[me],now=Date.now();
  const partners=allNations().filter(x=>!x.me);
  if(!partners.some(p=>p.id===S.trade.w))S.trade.w=(partners.find(p=>p.npc&&!warWith(p.id).war)||partners[0]||{}).id||'';
  const fav=(n.trFav||[]).filter(id=>partners.some(p=>p.id===id));
  return {n,E,me,i,now,partners,fav};
}
/* offers waiting on this nation's answer: the Deals tab's count, and its badge */
function trvInPend(C){return C.E.pending.filter(p=>p.to===C.me&&!p.declined&&!(C.n.dealNo||[]).includes(p.id));}
/* nations with a resource to spare that this one could use, its trade bloc first, then by what it most lacks */
function trvOffers(C){
  const {E,i}=C,out=[];
  E.T.list.forEach((x,j)=>{if(x.me||warWith(x.id).war)return;for(const r of RES){const spare=E.sup[r][j]-E.dem[r][j];if(spare>=1&&E.ratio[r][i]<1.1)out.push({x,r,spare,need:E.ratio[r][i]});}});
  const bl=id=>alSame(myId(),id,'trade')?1:0;
  out.sort((a,b)=>bl(b.x.id)-bl(a.x.id)||a.need-b.need||b.spare-a.spare);
  return out;
}
/* the three best pairings: they can spare what you lack, and lack what you have spare (the board's "Match") */
function trvMatches(C){
  const {E,i,me}=C,lack=RES.filter(r=>E.ratio[r][i]<0.9),extra=RES.filter(r=>E.ratio[r][i]>1.1&&E.sup[r][i]-E.dem[r][i]>=1),out=[];
  if(!lack.length||!extra.length)return out;
  E.T.list.forEach((x,j)=>{if(x.me||x.id===me||warWith(x.id).war)return;
    const gets=lack.filter(r=>E.sup[r][j]-E.dem[r][j]>=1),gives=extra.filter(r=>E.ratio[r][j]<0.9);
    if(gets.length&&gives.length)out.push({x,gets,gives,spare:E.sup[gets[0]][j]-E.dem[gets[0]][j]});});
  out.sort((a,b)=>(b.x.npc?1:0)-(a.x.npc?1:0)||b.spare-a.spare);
  return out.slice(0,3);
}
const trvSign=v=>(v>0.05?'+':v<-0.05?'−':'')+fmtAmt(Math.abs(v));
/* ── Floor ── */
function trvFloor(C,probe){
  const {n,E,me,i}=C,offers=trvOffers(C);
  if(!probe&&!S.trade.touched&&offers.length){const o=offers[0];S.trade.touched=true;fillDeal(o.x.id,o.r,clamp(Math.floor(Math.min(o.spare,8)*2)/2,0.5,8),true);}
  /* one cell a resource: the gap it runs at, so the figure agrees with the colour and the word beneath it, and
     what trade brings or sends on the line below, where the old table kept its "Traded" column */
  const strip=RES.map(r=>{
    const sup=E.sup[r][i],dem=E.dem[r][i],q=E.ratio[r][i],net=E.imp[r][i]-E.exp[r][i];
    const st=q>=1.1?['up','Surplus']:q>=0.9?['','Balanced']:['down','Shortage'];
    const tr=Math.abs(net)<0.05?'nothing traded':net>0?`trade brings <span class="num">${fmtAmt(net)}</span>`:`trade sends <span class="num">${fmtAmt(-net)}</span>`;
    return `<div class="trs-c${st[0]?' '+st[0]:''}"><span class="trs-h">${resIco(r)}<span>${RES_INFO[r][0]}</span></span>`+
      `<b class="trs-v num">${trvSign(sup-dem)}</b>`+
      `<span class="sbar ${st[0]}" role="img" aria-label="${RES_INFO[r][0]}: ${fmtAmt(sup)} available against ${fmtAmt(dem)} needed"><i style="width:${(clamp(q,0,1.5)/1.5*100).toFixed(1)}%"></i><b></b></span>`+
      `<span class="trs-s">${st[1]} · <span class="num">${fmtAmt(sup)} of ${fmtAmt(dem)}</span> a day<br><span class="trs-t">${tr}</span></span></div>`;
  }).join('');
  const e=E.eff[i],x1=v=>'<span class="times">×</span>'+v.toFixed(2);
  const effects=`<p class="tr-eff"><span><span class="lbl">Army</span> <b class="num">${x1(e.army)}</b></span>`+
    `<span><span class="lbl">Economy</span> <b class="num">${x1(e.prosper)}</b></span>`+
    `<span><span class="lbl">Growth</span> <b class="num">${x1(e.growth)}</b></span></p>`+
    `<p class="hint">Army strength comes from your iron and oil, the economy from goods, timber and oil, and growth from food.</p>`;
  const shortBtns=RES.filter(r=>E.ratio[r][i]<0.9).map(r=>{
    const o=offers.filter(q=>q.r===r).sort((a,b)=>(b.x.npc?1:0)-(a.x.npc?1:0)||b.spare-a.spare)[0],gap=Math.max(0.5,Math.ceil((E.dem[r][i]-E.sup[r][i])*2)/2);
    return o?`<button class="chip-btn" data-act="tr-fill" data-w="${esc(o.x.id)}" data-r="${r}" data-a="${Math.max(0.5,Math.min(gap,Math.floor(o.spare*2)/2,8))}">Fix ${resName(r)} shortage · ${esc(o.x.n.name)}</button>`
      :`<button type="button" class="chip-btn" data-act="gb-market" data-r="${r}">No one has ${resName(r)} to spare · try the Bureau’s market</button>`;}).join('');
  const matches=trvMatches(C);
  return `<section><h2 class="h2">Your resources</h2><div class="tr-strip">${strip}</div>${effects}
    ${shortBtns?`<div class="market tr-short">${shortBtns}</div>`:''}
    ${resPolicyNote(n)}${cityTradeNote()}</section>
  <div class="trade-grid tr-floor-grid">
    <section><h2 class="h2">Propose a deal</h2>${trvDealForm(C)}
      <p class="hint" style="margin-top:14px">New quotes include currency strength, up to 8% either way. Stronger currencies buy imports with fewer exports; weaker currencies make exports cheaper to foreign buyers. Signed daily quantities stay fixed. <button class="linkish small" data-act="go" data-v="exchange">Open the Exchange Bureau</button></p>
    </section>
    <section><h2 class="h2">At a glance</h2>${trSlotsLine()}
      ${matches.length?`<h3 class="lbl-h" style="margin-top:24px">Best matches</h3><p class="hint" style="margin-bottom:10px">They can spare what you lack and lack what you have spare.</p>
      <ul class="tr-match">${matches.map(o=>`<li><b>${esc(o.x.n.name)}</b><span>Spares ${esc(list(o.gets.map(resName)))} · short of ${esc(list(o.gives.map(resName)))}</span><button type="button" class="btn ghost small" data-act="tr-fill" data-w="${esc(o.x.id)}" data-r="${o.gets[0]}" data-a="${Math.max(0.5,Math.min(8,Math.floor(o.spare*2)/2))}">Fill in</button></li>`).join('')}</ul>`:''}
      <p class="hint" style="margin-top:14px"><button type="button" class="linkish small" data-act="trv-tab" data-v="market">See every nation on the Market tab →</button></p>
    </section>
  </div>`;
}
/* the form, which is the one thing this page is for */
function trvDealForm(C){
  const {fav,partners}=C;
  const resOpts=v=>RES.map(r=>`<option value="${r}"${r===v?' selected':''}>${RES_INFO[r][0]}</option>`).join('');
  const ally=id=>alSame(C.me,id,'trade');
  const pOrder=partners.slice().sort((a,b)=>(fav.includes(b.id)?1:0)-(fav.includes(a.id)?1:0));
  /* at war and under an embargo both bar a deal, but they are not the same thing, so each says which it is */
  const opts=pOrder.map(p=>{
    const war=warWith(p.id).war,emb=!war&&typeof sxEmb==='function'&&(sxEmb(myId(),p.id)||sxEmb(p.id,myId()));
    const why=war?' (at war)':emb?' (embargo)':'';
    return `<option value="${esc(p.id)}"${p.id===S.trade.w?' selected':''}${war||emb?' disabled':''}>${fav.includes(p.id)?'★ ':''}${esc(p.n.name)}${p.npc?' (computer)':''}${ally(p.id)?' (ally)':''}${why}</option>`;}).join('');
  return `<form id="deal-form" class="deal-form" novalidate>
        <div class="field"><label for="tr-w">Trade with</label><div class="name-row"><select class="input" id="tr-w" data-bind="tr.w">${opts}</select><button type="button" class="btn ghost small" data-act="tr-fav" aria-pressed="${fav.includes(S.trade.w)}" title="Pin this partner to the top">${fav.includes(S.trade.w)?'★ Pinned':'☆ Pin'}</button></div>${fav.length?`<div class="market tr-favs">${fav.map(id=>`<button type="button" class="chip-btn${id===S.trade.w?' on':''}" data-act="trade-go" data-id="${esc(id)}">★ ${esc(nameOf(id))}</button>`).join('')}</div>`:''}</div>
        ${S.trade.counter?`<p class="hint">Counter-offer: proposing this declines their offer. <button type="button" class="linkish small" data-act="tr-counter-x">Cancel counter</button></p>`:''}
        ${typeof airDealField==='function'?airDealField(S.trade):''}
        <div class="deal-cols">
          <div class="field"><label for="tr-ga">You send (per day)</label><div class="name-row"><input class="input num-in" id="tr-ga" type="number" inputmode="decimal" min="0.5" max="${trAmtMax()}" step="0.5" value="${esc(S.trade.ga)}" data-bind="tr.ga"><select class="input" id="tr-gr" aria-label="Resource you send" data-bind="tr.gr">${resOpts(S.trade.gr)}</select></div></div>
          <div class="field"><label for="tr-ra">You receive (per day)</label><div class="name-row"><input class="input num-in" id="tr-ra" type="number" inputmode="decimal" min="0.5" max="${trAmtMax()}" step="0.5" value="${esc(S.trade.ra)}" data-bind="tr.ra"><select class="input" id="tr-rr" aria-label="Resource you receive" data-bind="tr.rr">${resOpts(S.trade.rr)}</select></div></div>
        </div>
        <div class="field"><label for="tr-end">Runs for</label><select class="input" id="tr-end" data-bind="tr.end">${TR_ENDS.map(([d,l])=>`<option value="${d}"${String(d)===String(S.trade.end||0)?' selected':''}>${l}</option>`).join('')}</select></div>
        <div id="deal-preview" class="deal-preview">${dealPreview()}</div>
        <div class="row"><button class="btn" type="submit">Propose deal</button></div>
      </form>`;
}
/* ── Deals ── */
function trvDeals(C){
  const {n,E,me,now}=C,stale=!!S.trade.stale;
  const active=E.active.filter(d=>d.a===me||d.b===me).map(d=>{
    const mine=d.a===me,partner=mine?d.b:d.a,give=mine?d.ag:d.bg,get=mine?d.bg:d.ag,f=Math.min(mine?d.fa:d.fb,mine?d.fb:d.fa);
    const st=d.frz?`<span class="pill down">Frozen</span><span class="deal-warn">${esc(nameOf(partner))} regards you as hostile and has frozen this deal. It resumes once relations improve.</span>`:d.sus?(d.sx==='emb'?'<span class="pill down">Stopped by an embargo</span>':d.sx==='exb'?'<span class="pill down">Stopped by an export ban</span>':'<span class="pill down">Suspended by war</span>'):f<0.995?`<span class="pill">${Math.round(f*100)}% delivered</span>`:'<span class="pill up">Active</span>';
    const sxn=d.sxl?`<span class="deal-warn">The Assembly’s sanctions on ${esc(nameOf(d.sxl.tg))}: this deal delivers ${Math.round(sxLevyK(d.sxl)*100)}% less until ${esc(fmtDate(d.sxl.b))}${d.sxl.tg!==me?'. Trading on makes you a sanctions breaker':''}.</span>`:d.cuf?`<span class="deal-warn">A customs union’s common tariff: ${Math.round(d.cuf*100)}% less flow with outsiders.</span>`:'';
    return dealRow(partner,give,get,trDealSt(d,partner,f,st)+sxn+(typeof airDealNote==='function'?airDealNote(d):''),`${typeof airDealBtn==='function'?airDealBtn(d):''}<button class="linkish small" data-act="tr-cancel" data-id="${esc(d.id)}">End deal</button>`,d.e);
  }).join('');
  const incoming=trvInPend(C).sort((a,b)=>a.t-b.t).map(p=>dealRow(p.from,p.r,p.g,'<span class="pill">Offer</span>'+trWait(p,now)+(p.nu?'<span class="pill tr-nu">Reminder sent</span>':'')+(()=>{const a=spareOf(E,p.from,p.g[0]),b=spareOf(E,myId(),p.r[0]),w=[];if(a<p.g[1]-1e-9)w.push(`${nameOf(p.from)} can spare only ${fmtAmt(a)} ${resName(p.g[0])} a day`);if(b<p.r[1]-1e-9)w.push(`you can spare only ${fmtAmt(b)} ${resName(p.r[0])} a day`);return w.length?`<span class="deal-warn">${esc(cap1(list(w)))}, so both sides would deliver only that share.</span>`:'';})()+(typeof airOfferNote==='function'?airOfferNote(p):''),`<button class="btn" data-act="tr-accept" data-id="${esc(p.id)}">Accept</button>${findNation(p.from)&&!findNation(p.from).npc?`<button class="btn ghost" data-act="tr-counter" data-id="${esc(p.id)}">Counter</button>`:''}<button class="btn ghost" data-act="tr-decline" data-id="${esc(p.id)}">Decline</button>`,p.e)).join('');
  const outAll=E.pending.filter(p=>p.from===me).sort((a,b)=>a.t-b.t),nStale=outAll.filter(p=>!p.declined&&now-p.t>=3*864e5).length;
  const outgoing=outAll.filter(p=>!stale||(!p.declined&&now-p.t>=3*864e5)).map(p=>dealRow(p.to,p.g,p.r,p.declined?'<span class="pill down">Declined</span>':(p.open?'<span class="pill">Open</span>':'<span class="pill">Waiting</span>')+trWait(p,now)+(p.open?'':trMeta(p.to,now))+(typeof airOfferNote==='function'?airOfferNote(p):''),`${!p.open&&!p.declined&&!p.nu&&now-p.t>=TR_NUDGE_MS&&!(findNation(p.to)||{}).npc?`<button class="linkish small" data-act="tr-nudge" data-id="${esc(p.id)}">Send a reminder</button> `:p.nu?'<span class="deal-end">Reminded</span> ':''}<button class="linkish small" data-act="tr-cancel" data-id="${esc(p.id)}">Withdraw</button>`,p.e)).join('');
  return `<section>
      ${trSlotsLine()}
      ${incoming?`<h3 class="lbl-h tr-in-h">Offers to you</h3><ul class="deals">${incoming}</ul>`:''}
      ${trOpenList(E,now)}
      ${active?`<h3 class="lbl-h"${incoming?' style="margin-top:20px"':''}>Active deals</h3>${trHealth(E,me)}<ul class="deals">${active}</ul>`:''}
      ${outAll.length?`<h3 class="lbl-h" style="margin-top:20px">Your offers</h3><p class="hint">Oldest first. Unanswered offers lapse after ${TR_OFFER_DAYS} days and free their slot.${nStale||stale?` <button type="button" class="linkish small" data-act="tr-stale" aria-pressed="${stale}">${stale?'Show all offers':`Only those waiting over 3 days (${nStale})`}</button>`:''}</p><ul class="deals">${outgoing||'<li class="hint">None waiting that long.</li>'}</ul>`:''}
      ${!incoming&&!active&&!outAll.length?'<div class="empty"><p class="empty-h">No trade deals yet</p><p>Propose one on the Floor, or take an offer from the Market.</p><div style="margin-top:14px"><button type="button" class="btn" data-act="trv-tab" data-v="floor">Propose a deal</button></div></div>':''}
    </section>`;
}
/* ── Market: the two exchanges that need no standing deal first, then the world prices and the board ── */
function trvMarket(C){
  const {E,i,me,fav}=C,hist=trHist(E,i);
  return `<div class="tr-swaps">${mkView()}${typeof gbMarketHTML==='function'?gbMarketHTML(C.n):''}</div>
  <div class="tr-prices">
  <section>
    <h3 class="lbl-h">World prices</h3>
    <ul class="prices">${RES.map(r=>`<li><span>${resIco(r,'s')}${RES_INFO[r][0]}</span>${spark(hist.map(h=>h.p[r]||0),RES_INFO[r][0]+' world price trend')}<b>${E.price[r].toFixed(2)}</b></li>`).join('')}</ul>
    <p class="hint" style="margin-top:8px">How much the world needs of each resource compared with what it produces. Above 1 is scarce.</p>
  </section>
  ${trBoard(E,i,me,fav)}</div>`;
}
/* ── Ledger ── */
function trvLedger(C){
  const {n,E,i}=C,hist=trHist(E,i);
  const trends=hist.length<2?'<p class="hint">Trend lines fill in as you play, one point a day.</p>':`<div class="tr-trends">${RES.map(r=>`<div>${resIco(r,'s')}<span class="lbl">${RES_INFO[r][0]}</span>${spark(hist.map(h=>h.n[r]||0),RES_INFO[r][0]+' net trade, last '+hist.length+' days')}<span class="hint">net ${fmtAmt(hist[hist.length-1].n[r]||0)}</span></div>`).join('')}</div><p class="hint">Net trade per day over the last ${hist.length} days, kept on this device.</p>`;
  return `<section><h2 class="h2">Trends</h2>${trends}
    <h3 class="lbl-h" style="margin-top:28px">Trade history</h3>${trLog(n)}</section>`;
}
function trvBody(T,C,probe){
  if(T==='deals')return trvDeals(C);
  if(T==='market')return trvMarket(C);
  if(T==='ledger')return trvLedger(C);
  return trvFloor(C,probe);
}
function trvTabBar(C){
  const inc=trvInPend(C).length;
  return `<div class="gv-tabs trv-tabs" id="trv-tabs" role="tablist" aria-label="Board of Trade" data-tab="${TRV.tab}">${TR_TABS.map(([k,l])=>`<button type="button" role="tab" id="trv-tab-${k}" class="gv-tab trv-tab${k===TRV.tab?' on':''}" data-act="trv-tab" data-v="${k}" aria-selected="${k===TRV.tab}" tabindex="${k===TRV.tab?0:-1}">${l}${k==='deals'&&inc?`<span class="badge" aria-label=", ${inc} to answer">${inc}</span>`:''}</button>`).join('')}</div>`;
}
function tradeView(){
  cuLoad();
  const n=S.nation,E=economy(),me=myId(),i=E.T.byId[me];
  const head=`<header class="vh"><p class="eyebrow">Board of Trade</p><h1>Trade</h1><p>Swap what your land has spare for what it lacks. Shortages slow growth, weaken your army and cost your economy.</p></header>`;
  if(i===undefined)return head+`<div class="empty"><p class="empty-h">Nothing to trade yet</p><p>Settle ${esc(n.name)} on the map and its land will start producing resources.</p><div style="margin-top:14px"><button class="btn" data-act="go" data-v="map">Choose a location</button></div></div>`;
  const msg=(S.tradeMsg?`<p class="war-msg">${esc(S.tradeMsg)}</p>`:'')+asmMarkTradeNote(me);
  const T=trvTab(),C=trvCtx();
  return `${head}${msg}${c3Strip(n,Date.now())}${trvTabBar(C)}${trvBody(T,C)}`;
}

