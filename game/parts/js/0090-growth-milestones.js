/* ───────── growth milestones ───────── */
/* Population thresholds unlock buildings, cities, features and bonus land credits. */
const MILESTONES=[
  {p:5,t:'Township',c:0},
  {p:6,t:'Small State',c:2,b:['mine','harbour']},
  {p:7,c:2,b:['hospital','barracks'],city:1},
  {p:8.5,t:'Nation',c:3,b:['university','factory'],city:1},
  {p:10,c:3,b:['oilwell','fortress'],war:1},
  {p:12.5,c:4,city:1},
  {p:15,t:'Regional Power',c:4,host:1},
  {p:20,c:5,b:['cathedral','wall']},
  {p:25,c:5,city:1},
  {p:35,t:'Great Power',c:6,b:['library','colossus']},
  {p:50,c:8,city:1,b:['spaceport']},
  {p:75,c:8,city:1},
  {p:100,t:'Superpower',c:10,city:1,b:['lunar']},
  {p:200,c:12,city:1},
  {p:500,t:'Hegemon',c:15},
  {p:1000,t:'World Power',c:20}
];
/* what unlocks between milestones, apart from them (their places, and so the land credits counted by place, stay as
   they are): founding an alliance at 7.5 million (AL_FOUND_POP in functions/alliance-rules.js). The milestone just
   below each tells of it. */
const FEATURE_AT={alli:7.5},FEATURE_WORDS={alli:'founding alliances'};
const fmtPopShort=p=>p>=1e6?(p/1e6)+' trillion':p>=1000?(p/1000)+' billion':p+' million';
function milesReached(pop){return MILESTONES.filter(m=>pop>=m.p-1e-9);}
function mileOf(n){
  const pop=n?popNow(n):5,r=milesReached(pop),next=MILESTONES.find(m=>pop<m.p-1e-9)||null;
  return {pop,reached:r,next,bonus:r.reduce((s,m,i)=>s+mileCredit(n,i),0),cities:1+CITY_POP_AT.filter(p=>pop>=p-1e-9).length,title:([...r].reverse().find(m=>m.t)||MILESTONES[0]).t};
}
function bldUnlockAt(key){if(typeof TS_TYPES!=='undefined'&&Object.hasOwn(TS_TYPES,key))return 10;const m=MILESTONES.find(m=>(m.b||[]).includes(key));return m?m.p:5;}
function bldUnlocked(n,key){if(key==='warehouse'&&!pgAvailable(n,'warehouse'))return false;return popNow(n)>=bldUnlockAt(key)-1e-9||cvBlueOk(n,key);}
function featureAt(f){if(FEATURE_AT[f])return FEATURE_AT[f];return (MILESTONES.find(m=>m[f])||MILESTONES[0]).p;}
function canFeature(n,f){return !!n&&popNow(n)>=featureAt(f)-1e-9;}
function mileUnlocks(m,n){
  n=n||S.nation;const mc=mileCredit(n,MILESTONES.indexOf(m));
  const u=[];
  if(m.b)u.push(...m.b.filter(k=>ldrShow(n,k)).map(k=>BUILDINGS[k].w?'the '+BUILDINGS[k].n:BUILDINGS[k].n));if(m.x)u.push(...[].concat(m.x));
  if(CITY_POP_AT.includes(m.p))u.push('another city');
  if(m.war)u.push('declaring war');
  if(m.alli)u.push('founding alliances');
  for(const [f,p] of Object.entries(FEATURE_AT))if(MILESTONES.filter(x=>x.p<=p).pop()===m)u.push(FEATURE_WORDS[f]+(p===m.p?'':' at '+fmtPopShort(p)));
  if(m.host)u.push('bidding to host the Games');
  if(mc)u.push(mc===1?'a bonus land credit':mc+' bonus land credits');
  {const pm=popMarkCredits(m.p)-popMarkCredits(m.p-1e-6);if(pm)u.push(pm+' population land credits');}
  return u;
}
function growthSection(n){
  const M=mileOf(n),L=growthMilestones(),reached=L.filter(m=>M.pop>=m.p-1e-9),nx=L.find(m=>M.pop<m.p-1e-9),prev=reached.at(-1)||{p:0},pct=nx?clamp((M.pop-prev.p)/(nx.p-prev.p)*100,0,100):100;
  return `<section class="section"><h2 class="h2">Growth</h2>
    <div class="mile-now"><div><p class="eyebrow">${esc(M.title)}</p><p class="mile-pop"><span data-live="pop">${fmtPop(M.pop)}</span> people</p><p class="hint">${reached.length} of ${L.length} milestones reached · ${esc(growthText(n))}</p>${newNote(n)}${sizeNote(M.pop)}${n.pk?`<p class="hint">Land, cities, buildings and food can support about ${fmtPop(n.pk)}.</p>`:''}</div>
      ${nx?`<div class="mile-next"><p class="lbl">Next milestone: ${fmtPopShort(nx.p)}</p><span class="bar"><i style="width:${pct.toFixed(1)}%"></i></span><p>${esc(cap1(list(mileUnlocks(nx,n))))}${nx.t?`, and the rank of ${esc(nx.t)}`:''}.</p></div>`:`<div class="mile-next"><p>Every milestone reached. ${esc(n.name)} is a ${esc(M.title)}.</p></div>`}</div>
    ${gcLimitsCard(n)}
    ${mileList(M.pop,m=>{const done=M.pop>=m.p-1e-9;return `<li class="${done?'done':''}"><span class="ms-p">${done?'<span class="tick" aria-label="Reached">✓</span>':''}${fmtPopShort(m.p)}</span><span class="ms-u">${esc(cap1(list(mileUnlocks(m,n))))}${m.t?` <span class="chip">${esc(m.t)}</span>`:''}</span></li>`;})}${mileMore(M.pop)}
  </section>`;
}
/* runs inside commit: log milestones the nation has just passed */
function ackMilestones(n,now){
  const r=milesReached(popNow(n)).length;
  if(typeof n.mileAck!=='number'){n.mileAck=r;if(r>1){n.log.unshift({t:now,k:'mile0',a:String(r)});n.log=n.log.slice(0,60);}return [];}
  if(r<=n.mileAck)return [];
  const fresh=MILESTONES.slice(n.mileAck,r);n.mileAck=r;
  for(const m of fresh)n.log.unshift({t:now,k:'mile',a:fmtPopShort(m.p),b:m.t||'',fx:list(mileUnlocks(m,n))});
  n.log=n.log.slice(0,60);
  return fresh;
}

/* ───────── land credits and land blocks ───────── */
/* Players start with a core of 16 hexes round the capital. Every further hex is chosen: population
   growth and milestones earn land credits, and each credit claims one free hex. The map is cut into
   blocks of seven hexes (a centre and its ring) so whole blocks can be claimed at once. Claims live in
   each player's own record and are replayed in time order: the first claim on a free hex wins. */
const CORE_HEXES=16;
const BLOCKS=(()=>{
  const isC=(q,r)=>(((q+3*r)%7)+7)%7===0,DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const keys=new Map(),of=new Int32Array(MAP.N),cells=[];
  for(let i=0;i<MAP.N;i++){
    const row=Math.floor(i/MAP.COLS),col=i%MAP.COLS,q=col-(row-(row&1))/2,r=row;
    let cq=q,cr=r;if(!isC(q,r))for(const [dq,dr] of DIRS)if(isC(q+dq,r+dr)){cq=q+dq;cr=r+dr;break;}
    const k=(cq+500)*2000+(cr+500);let id=keys.get(k);if(id===undefined){id=cells.length;keys.set(k,id);cells.push([]);}
    of[i]=id;cells[id].push(i);
  }
  return {of,cells};
})();
/* every achievement rank above the first is worth ACH_RANK_CREDITS land credits */
const ACH_RANK_CREDITS=10;
function achRankCredits(n){try{return n&&!n.npc&&n.ach?ACH_RANK_CREDITS*achRankOf(n).i:0;}catch(e){return 0;}}
/* and every Platinum, Prismatic or Obsidian achievement pays land credits of its own (ACH_TIER_LC), on top of the ranks':
   counted from the achievements on record, so those earned before this rule are paid at once (the back pay; n.atl marks
   that the nation has been told). An achievement with lc of its own pays that instead (achLc: the World Cities, 11 Dec) */
const ACH_TIER_LC={p:10,x:15,o:20};const achLc=a=>!a?0:Number.isInteger(a.lc)&&a.lc>=0?a.lc:ACH_TIER_LC[a.t]||0;
function achTierCredits(n){try{if(!n||n.npc||!n.ach)return 0;let k=0;for(const id of achEarnedIds(n))k+=achLc(ACH_BY_ID[id]);return k;}catch(e){return 0;}}
/* every province (state, county…) a nation adds beyond its first is worth PRV_CREDITS land credits, counted on the most it has ever held (n.prpk) so merging and re-adding earns nothing more. Beyond PRV_CR_FULL provinces each further one pays PRV_CREDITS_LATE instead (26 November 2026, with the cap raised to 88): the first 40 are worth 3 apiece, the 41st and up 2 */
const PRV_CREDITS=3;
const PRV_CR_FULL=40,PRV_CREDITS_LATE=2;
function prvPeak(n){try{if(!n||n.npc)return 0;const k=n.prov&&n.prov.on&&Array.isArray(n.prov.l)?n.prov.l.length:0;if(k>(n.prpk||0))n.prpk=k;return n.prpk||0;}catch(e){return 0;}}
function prvCredits(n){const k=Math.max(0,prvPeak(n)-1),f=Math.min(k,PRV_CR_FULL-1);return PRV_CREDITS*f+PRV_CREDITS_LATE*(k-f);}
/* the peak is part of the record, so a reload or another device keeps it. Until 2026-11-13 every load dropped it, and
   the next visit after a merge took the merged provinces' credits back (The Wandering Isles lost 54 that way). Never
   more than the most provinces a nation can hold (PRV_MAXL, 88: test/province-credits.test.mjs holds the two equal). */
const PRV_PEAK_MAX=88;
NORM_HOOKS.push((n,d)=>{const k=d&&d.prpk;if(Number.isInteger(k)&&k>0)n.prpk=Math.min(k,PRV_PEAK_MAX);});
/* the outfitters (2026-11-23): every purple and gold block, tier I and tier II, is worth a land credit: 2 a track at tier I
   gold, 4 at gold II, 28 in all. Counted from the blocks on record (and one whose time in the workshop is up), so blocks
   fitted before this rule pay at once. A function declaration with its own numbers (XU_CR_TRACKS, the purple block at
   4), as land credits are counted long before the outfitters' part of the script has run; test/outfit-tier2.test.mjs
   keeps the tracks equal to XU's. Since 2026-12-07 tier III's purple and gold blocks pay too (n.xl3, n.x3): 42 in all */
function xuCredits(n){
  try{if(!n||n.npc)return 0;const K=['gear','mules','depots','rations','nat','maps','swift'],u=n.xu||{},v=n.x2||{},L=n.xl||{},v3=n.x3||{},L3=n.xl3||{},w=n.xuw,now=Date.now();let c=0;
    for(const k of K){let a=u[k]|0,b=typeof L[k]==='string'?v[k]|0:0,b3=typeof L3[k]==='string'?v3[k]|0:0;
      if(w&&w.k===k&&w.d<=now){if(!w.x)a=Math.max(a,w.u|0);else if(w.x===2&&w.u>0&&typeof L[k]==='string')b=Math.max(b,w.u|0);else if(w.x===3&&w.u>0&&typeof L3[k]==='string')b3=Math.max(b3,w.u|0);}
      a=Math.min(a,5);b=Math.min(b,5);b3=Math.min(b3,5);c+=(a>=4)+(a>=5)+(b>=4)+(b>=5)+(b3>=4)+(b3>=5);}
    return c;}catch(e){return 0;}
}
/* the bureau (2026-11-23), likewise: every purple and gold block of its six departments, tier I and tier II, 24 in all;
   its own list of departments (BU_CR_KEYS), as land credits are counted before the Bureau's part of the script has run
   (test/bureau-tier2.test.mjs keeps it equal to BU's). Since 2026-12-16 tier III's purple and gold blocks pay too
   (n.bl3, n.bu3): 36 in all */
function buCredits(n){
  try{if(!n||n.npc)return 0;const K=['safe','school','forge','listen','recruit','cover'],u=n.bu||{},v=n.bu2||{},L=n.bln||{},v3=n.bu3||{},L3=n.bl3||{},w=n.buw,now=Date.now();let c=0;
    for(const k of K){let a=u[k]|0,b=typeof L[k]==='string'?v[k]|0:0,b3=typeof L3[k]==='string'?v3[k]|0:0;
      if(w&&w.k===k&&w.d<=now){if(!w.x)a=Math.max(a,w.u|0);else if(w.x===2&&w.u>0&&typeof L[k]==='string')b=Math.max(b,w.u|0);else if(w.x===3&&w.u>0&&typeof L3[k]==='string')b3=Math.max(b3,w.u|0);}
      a=Math.min(a,5);b=Math.min(b,5);b3=Math.min(b3,5);c+=(a>=4)+(a>=5)+(b>=4)+(b>=5)+(b3>=4)+(b3>=5);}
    return c;}catch(e){return 0;}
}
/* population marks: at 10, 20 … 100 million people a nation earns 2, 4 … 20 land credits (twice the tens), and every
   25 million after 100 million 2 more. Counted from the population now, like the milestones. */
function popMarkCredits(p){if(!(p>=10-1e-9))return 0;let k=0;for(let m=10;m<=100&&p>=m-1e-9;m+=10)k+=m/5;if(p>=125-1e-9)k+=2*Math.floor((p-100+1e-9)/25);return k;}
function popMarkNext(p){if(p<100-1e-9){const m=10*Math.floor(p/10+1e-9)+10;return {p:m,c:m/5};}return {p:100+25*(Math.floor((p-100+1e-9)/25)+1),c:2};}
/* the riddle of the week: 5 land credits (RD_RULES.lc; test/riddle.test.mjs keeps the two equal) for each riddle the
   nation solved, from n.rdo, at most one a week and none from before its founding week. A function declaration with
   its own numbers, as land credits are counted long before the riddle's part of the script has run */
function rdCredits(n){
  const L=n&&!n.npc&&Array.isArray(n.rdo)?n.rdo:null;if(!L)return 0;const f=Number(n.founded)||0,now=Date.now(),wk=new Set();
  for(const id of L){const m=typeof id==='string'&&/^[a-z0-9-]{1,40}_(\d{4})(\d{2})(\d{2})$/.exec(id);if(!m)continue;
    const t=Date.UTC(+m[1],+m[2]-1,+m[3],8);if(t>now||(f&&t+7*864e5<=f))continue;wk.add(m[1]+m[2]+m[3]);}
  return 5*wk.size;
}
/* land credits signed over to the National Research Laboratory (the Research page's land office: RS_RULES.lcPer of
   them for one Research Credit). The running total lives in the shared half, as n.nrp.lx, so the land office and the
   laboratory never disagree and the server can allow the Research Credits it paid for (functions/research-rules.js,
   rsLandMax). Read here without any help from the research section, as land credits are counted long before it runs.
   Those signed over once the nation holds the most land a nation may (HEX_MAX, below) go at the cap's own rate
   (RS_RULES.lzPer) and are counted apart, as n.nrp.lz (rsLandGivenCap), so the server knows which rate each was paid at. */
function rsLandGiven(n){const p=n&&!n.npc&&n.nrp,v=p&&typeof p==='object'?+p.lx:0;return typeof v==='number'&&isFinite(v)&&v>0?Math.floor(v):0;}
function rsLandGivenCap(n){const p=n&&!n.npc&&n.nrp,v=p&&typeof p==='object'?+p.lz:0;return typeof v==='number'&&isFinite(v)&&v>0?Math.floor(v):0;}
function landEarned(n){const p=popNow(n);return Math.max(0,Math.max(0,budgetOf(p)-CORE_HEXES)+mileOf(n).bonus+(n&&n.npc?0:popMarkCredits(p))+(n.lcb||0)+achRankCredits(n)+achTierCredits(n)+prvCredits(n)+rdCredits(n)+xuCredits(n)+buCredits(n)-(n.mvl||0)-rsLandGiven(n)-rsLandGivenCap(n));}
function landCredits(n){
  if(!n||!Array.isArray(n.claims)||cellOf(n.loc)<0)return 0;
  const T=territory(),i=T.byId[myId()];if(i===undefined)return 0;
  return Math.max(0,landEarned(n)-claimsUsed(n,T,i));
}
function nextCreditAt(n){const p=popNow(n),h=popForHexes(budgetOf(p)+1),m=mileOf(n).next,k=n&&n.npc?h:popMarkNext(p).p,a=m&&mileCredit(n,MILESTONES.indexOf(m))&&m.p<h?m.p:h;return Math.min(a,k);}
const freeCell=(T,c)=>claimLand(c)&&T.owner[c]===-1&&!T.isCap[c]&&claimOk(T,c);
let landMemo={T:null,me:'',fr:null,bs:null};
function claimFrontier(T){
  const me=myId(),hk=mpHarbours(T).map(c=>c.c).join(',')+'/'+mpHarbourReach(S.nation);if(landMemo.T===T&&landMemo.me===me&&landMemo.hk===hk&&landMemo.fr)return landMemo.fr;
  const mi=T.byId[me],fr=new Set(),bs=new Set();
  if(mi!==undefined)for(let c=0;c<MAP.N;c++){if(T.owner[c]!==mi)continue;for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb>=0&&freeCell(T,nb)){fr.add(nb);bs.add(BLOCKS.of[nb]);}}}
  for(const c of mpHarbourFrontier(T).keys()){fr.add(c);bs.add(BLOCKS.of[c]);}
  landMemo={T,me,hk,fr,bs};return fr;
}
function claimableBlocks(T){claimFrontier(T);return landMemo.bs;}
/* every free hex the player could claim now, block by block in claim order (blockPlan), as a list and a set: the map
   draws them twice (shaded with a dashed edge, and the overlay's pulse), so a pass works them out once */
function claimCells(T){return passGet('claimCells',T,()=>{const set=new Set(),list=[];for(const b of claimableBlocks(T))for(const c of blockPlan(T,b))if(freeCell(T,c)&&!set.has(c)){set.add(c);list.push(c);}return {set,list};});}
/* the free hexes of a block that join up with your land, nearest first. from, a hex of the block the player chose,
   comes first, after the hexes that lead to it from your land: a claim of fewer hexes than the block holds (fewer
   credits) takes the chosen one, not the block's first hexes by number, which once took other land than the one
   clicked. Each hex in the order still joins your land or one before it. */
function blockPlan(T,b,from){
  const inB=new Set(BLOCKS.cells[b].filter(c=>freeCell(T,c))),par=new Map(),order=[];
  const reachable=claimFrontier(T);let front=[...inB].filter(c=>reachable.has(c));
  if(from!=null&&inB.has(from))front.sort((x,y)=>hexDist(x,from)-hexDist(y,from)||x-y);
  front.forEach(c=>par.set(c,-1));
  while(front.length){order.push(...front);const nx=[];for(const c of front)for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb>=0&&inB.has(nb)&&!par.has(nb)){par.set(nb,c);nx.push(nb);}}front=nx;}
  if(from==null||!par.has(from))return order;
  const path=[];for(let c=from;c>=0;c=par.get(c))path.unshift(c);
  const on=new Set(path);return path.concat(order.filter(c=>!on.has(c)));
}
/* ── land behind another nation's lines (1 January 2027, VIT-IWUVO) ──
   Credits spent for the player went to the free hexes nearest the capital, whoever's land lay round them. So a nation
   whose player was away for days took the free pockets inside its neighbours' borders, and shores on the far side of a
   bay that only its harbours reached. Such land is now left to the player: it can still be claimed by hand. A free hex
   lies behind another nation's lines when that nation stands on more of its six sides than the player's own does
   (landSides), and one of these holds: only a harbour reaches it; the player stands on one side of it at most (the
   way in through a gap); or that nation has a capital or city nearer to it than any of the player's. So a nation that a
   larger one wraps round still grows on its own doorstep; and as claims move no city, a pocket is not taken a hex at a
   time either. */
const LINE_SIGHT=20;
/* who stands on a free hex's six sides: the first nation met in each direction over land and lakes, LINE_SIGHT hexes at
   most. A side open to the sea is nobody's. taken: hexes the plan holds already, which count as the player's */
function landSides(T,c,taken){
  const mi=T.byId[myId()],by=new Map();let mine=0;
  for(let d=0;d<6;d++)for(let v=MAP.nbr[c*6+d],s=1;v>=0&&s<=LINE_SIGHT&&(MAP.T[v]>=2||isLake(v));v=MAP.nbr[v*6+d],s++){
    const o=taken&&taken.has(v)?mi:T.owner[v];if(o<0)continue;
    if(o===mi)mine++;else by.set(o,(by.get(o)||0)+1);break;
  }
  return {mine,by};
}
/* the capitals and cities that stand on each nation's land, captured ones with the nation that holds them */
let seatMemo={T:null,v:null};
function landSeats(T){
  if(seatMemo.T===T)return seatMemo.v;
  const v=new Map(),put=c=>{const o=c>=0?T.owner[c]:-1;if(o<0)return;const a=v.get(o);if(a)a.push(c);else v.set(o,[c]);};
  for(const x of T.list){put(x.cap);for(const c of x.npc?npcCities(x.id).filter(c=>!(typeof npcGone==='function'&&npcGone(x.id,c))):cityList(x.n))put(c.c);}
  seatMemo={T,v};return v;
}
function behindLines(T,c,taken){
  const {mine,by}=landSides(T,c,taken),foes=[...by].filter(([,k])=>k>mine);if(!foes.length)return false;
  const mi=T.byId[myId()];let joins=false;
  for(let d=0;!joins&&d<6;d++){const nb=MAP.nbr[c*6+d];joins=nb>=0&&(T.owner[nb]===mi||!!taken&&taken.has(nb));}
  if(!joins||mine<2)return true;
  const S0=landSeats(T),near=i=>Math.min(Infinity,...(S0.get(i)||[]).map(s=>hexDist(s,c))),own=near(mi);
  return foes.some(([i])=>near(i)<own);
}
/* the cheapest free hexes to grow into, as automatic growth used to choose them, on the player's side of the lines */
function autoPlan(T,k){
  const mi=T.byId[myId()];if(mi===undefined||k<=0)return [];
  const cap=T.list[mi].cap,taken=new Set(),out=[],cost=c=>hexDist(cap,c)+STEP[MAP.T[c]];
  /* land only: a lake is claimed by choice, never by the land office spending credits for you */
  let fr=[...claimFrontier(T)].filter(c=>MAP.T[c]>=2);
  while(out.length<k&&fr.length){
    fr.sort((a,b)=>cost(a)-cost(b)||a-b);const c=fr.shift();if(taken.has(c)||behindLines(T,c,taken))continue;
    taken.add(c);out.push(c);
    for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb>=0&&MAP.T[nb]>=2&&freeCell(T,nb)&&!taken.has(nb)&&!fr.includes(nb))fr.push(nb);}
  }
  return out;
}
function writeClaims(cells,msg,auto,plan){
  if(!cells.length)return false;
  /* claims read the other nations' land, so none is written before it is known (landWait) */
  {const w=landWait();if(w){if(!auto){S.mapMsg=landMsg(w);S.mpMsg=S.mapMsg;render();}return false;}}
  const checked=mpClaimSequence(territory(),cells),cr=landCredits(S.nation),room=claimRoom(S.nation);if(checked.blocked.length||checked.cost>cr||checked.cost>room){if(!auto){S.mapMsg=checked.blocked[0]?.why||claimShortWhy(checked.cost,cr,room);S.mpMsg=S.mapMsg;render();}return false;}cells=checked.cells;if(!cells.length)return false;
  const now=Date.now(),n=clone(S.nation);
  n.claims=(n.claims||[]).concat(cells.map((c,k)=>({c,t:now+k})));if(plan)delete n.mapPlan;if(auto)autoLog(n,cells,now);
  commit(n);S.mapClaim=null;render();
  if(msg)toast(msg);return true;
}
/* the land record: the most claims one nation's record keeps (normNation keeps the latest CLAIM_MAX, so a claim past
   it would push out an old one and lose that land). It was 600 until the rank ladder, tier achievements and province
   credits let a nation earn more, then 3,000, and since 11 December 2026 7,000, as many as the hexes a nation may hold
   (HEX_MAX). A claim lost in war stays on record. firestore.rules bounds the headline cl (claims.length) at CLAIM_MAX or
   more, so a full record still saves. */
const CLAIM_MAX=7000;
/* the most land a nation may hold (the owner, 11 December 2026: 7,000 hexes): every hex it holds on the map counts
   (the territory's count: its core, its claims, what it won in war or bought, its colonies). The land office claims
   nothing past it and says why; the land credits left over can go to the laboratory instead, at the cap's own rate
   (game/parts/js/2026-12-11-hex-cap.js: rsLandPer, landCapLine, landCapHTML). War may still take a nation past it. */
const HEX_MAX=7000;
function hexesHeld(){try{const T=territory(),i=T.byId[myId()];return i===undefined||!T.count?0:T.count[i]|0;}catch(e){return 0;}}
/* the room a claim has: in the land record and under HEX_MAX, whichever is less (hex: HEX_MAX is the one that binds) */
function claimLimit(n){const rec=Math.max(0,CLAIM_MAX-((n&&n.claims)||[]).length),held=hexesHeld(),hex=Math.max(0,HEX_MAX-held);return {room:Math.min(rec,hex),hex:hex<=rec,held};}
const claimRoom=n=>claimLimit(n).room;
function claimShortWhy(cost,cr,room){
  if(cost>room){
    const n=S.nation,L=claimLimit(n),nm=n&&n.name||'Your nation',cap=!room&&typeof landCapLine==='function'?landCapLine(n,cr):'';
    if(L.hex)return `A nation may hold at most ${HEX_MAX.toLocaleString('en-US')} hexes, and ${nm} holds ${L.held.toLocaleString('en-US')}: `+(room?`there is room for ${room} more ${room===1?'hex':'hexes'}.`:'it can claim no more land.'+cap);
    return room?`Your land record has room for ${room} more ${room===1?'hex':'hexes'}: a nation keeps at most ${CLAIM_MAX.toLocaleString('en-US')} claims.`:`Your land record is full: a nation keeps at most ${CLAIM_MAX.toLocaleString('en-US')} claims.`+cap;
  }
  return `This claim takes ${cost} land ${cost===1?'credit':'credits'}, and you have ${cr}.`;
}
function claimBlock(one){
  const T=territory(),cl=S.mapClaim;if(!cl)return;
  const cr=landCredits(S.nation);if(cr<1){S.mapClaim=null;updateMapPanel();redrawMaps();return;}
  /* at least one hex is tried, so a full record says so (writeClaims) rather than that the land is gone */
  const cells=one?(claimFrontier(T).has(cl.c)?[cl.c]:[]):blockPlan(T,cl.b,cl.c).slice(0,Math.max(1,Math.min(cr,claimRoom(S.nation))));
  if(!cells.length){S.mapMsg='That land is no longer free.';S.mapClaim=null;updateMapPanel();redrawMaps();return;}
  writeClaims(cells,`${S.nation.name} has claimed ${cells.length===1?'a hex':cells.length+' hexes'} ${placePhrase(cells[0])}.`);
}
/* why the land office finds nothing to spend the credits on, though there are some */
function autoNoneWhy(T){
  return [...claimFrontier(T)].some(c=>MAP.T[c]>=2)?'The free land within reach lies behind another nation’s lines, or past a border you agreed on, so none of it is claimed for you. You can still choose it yourself.'
    :'There is no free land within reach to claim for you.';
}
function claimAuto(quiet){
  /* hexes the game chooses are chosen on the server's own map, never on this browser's older copy of it (landSure) */
  if(!landSure(true)){if(!quiet){S.mapMsg=landMsg('wait');S.mpMsg=S.mapMsg;render();}return false;}
  const T=territory(),cr=landCredits(S.nation);if(cr<1)return false;
  const room=claimRoom(S.nation);if(room<1){if(!quiet){S.mapMsg=claimShortWhy(1,cr,0);S.mpMsg=S.mapMsg;render();}return false;}
  const cells=autoPlan(T,Math.min(cr,room));
  if(!cells.length&&!quiet&&!landWait()){S.mapMsg=autoNoneWhy(T);S.mpMsg=S.mapMsg;render();return false;}
  return writeClaims(cells,quiet?'':`${S.nation.name} spread into ${cells.length===1?'one new hex':cells.length+' new hexes'}.`,!!quiet);
}
/* convert a nation from automatic growth: every hex it holds now becomes a claim */
function legacyClaims(n,now){
  const T=territory(),i=T.byId[myId()];if(i===undefined)return [];
  const cap=T.list[i].cap,cells=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&c!==cap)cells.push(c);
  cells.sort((a,b)=>hexDist(cap,a)-hexDist(cap,b)||a-b);
  return cells.map((c,k)=>({c,t:now-cells.length+k}));
}
function blockFacts(cells){
  const t=[0,0,0,0,0];let oil=0,food=0,timber=0,iron=0;
  for(const c of cells){t[MAP.T[c]]++;if(CELL_RES.oil[c])oil++;food+=CELL_RES.food[c];timber+=CELL_RES.timber[c];iron+=CELL_RES.iron[c];}
  const terr=terrCount(cells);
  const y=[[food,'food'],[timber,'timber'],[iron,'iron']].filter(([v])=>v>0.05).map(([v,w])=>fmtAmt(v)+' '+w);
  if(oil)y.push(oil===1?'an oil deposit':oil+' oil deposits');
  return {terr,y};
}
function claimPanel(T){
  const cl=S.mapClaim,n=S.nation,cr=landCredits(n),plan=blockPlan(T,cl.b,cl.c);
  if(!plan.length||cr<1){S.mapClaim=null;return '';}
  /* what the claim can take: the credits, and no more than the land record and HEX_MAX have room for. At the limit
     the panel says so, and offers the credits to the laboratory (landCapHTML) */
  const room=claimRoom(n),can=Math.min(cr,room);
  if(can<1)return `<p class="eyebrow">Land office</p><h2 class="mp-h">${isLake(cl.c)?`A free lake in ${esc(lakeShore(cl.c))}`:`Free land on ${esc(landName(cl.c))}`}</h2>
    <p class="err" style="margin-top:12px">${esc(claimShortWhy(1,0,0))}</p>${typeof landCapHTML==='function'?landCapHTML(n,cr):''}<div class="row" style="margin-top:16px"><button class="btn ghost" data-act="lc-cancel">Cancel</button></div>`;
  const take=plan.slice(0,can),f=blockFacts(take),adj=claimFrontier(T).has(cl.c),reach=plan.indexOf(cl.c)+1;
  return `<p class="eyebrow">Land office</p><h2 class="mp-h">${isLake(cl.c)?`A free lake in ${esc(lakeShore(cl.c))}`:`Free land on ${esc(landName(cl.c))}`}</h2>
    <dl class="mp-dl"><div><dt>Free hexes in this block</dt><dd>${plan.length}</dd></div><div><dt>Terrain</dt><dd>${esc(list(f.terr))}</dd></div><div><dt>Yields a day</dt><dd>${esc(list(f.y))||'Little'}</dd></div><div><dt>Your land credits</dt><dd><b>${cr}</b></dd></div></dl>
    <div class="row" style="margin-top:16px"><button class="btn" data-act="lc-block">${take.length===plan.length?`Claim the block (${plan.length} ${plan.length===1?'credit':'credits'})`:take.length===1&&take[0]===cl.c?'Claim this hex (1 credit)':`Claim ${take.length} of its hexes (${take.length} ${take.length===1?'credit':'credits'})`}</button>${adj&&plan.length>1&&!(take.length===1&&take[0]===cl.c)?`<button class="btn ghost" data-act="lc-one">Only this hex (1 credit)</button>`:''}<button class="btn ghost" data-act="lc-cancel">Cancel</button></div>
    ${room<cr?`<p class="hint">${esc(claimShortWhy(cr,cr,room))}</p>`:''}${reach>can?`<p class="hint mp-reach">The hex you chose is ${reach} hexes in from your land, so it takes ${reach} credits to reach: ${take.length===1?'this claim is the first step':`these ${take.length} hexes lead towards it`}.</p>`:''}
    <p class="hint" style="margin-top:10px">Claimed land is yours for good, unless it is taken in war. Changed your mind? You can release a claim within 24 hours and get the credit back.</p>`;
}
function landBox(n){
  const cr=landCredits(n);
  if(cr&&claimRoom(n)<1)return `<div class="lc-box has lc-full"><div class="lc-top"><span class="lbl">Land credits</span><span class="lc-v">${cr}</span></div>
    <p class="err">${esc(claimShortWhy(1,0,0))}</p>${typeof landCapHTML==='function'?landCapHTML(n,cr):''}${landExtras(n)}</div>`;
  return `<div class="lc-box${cr?' has':''}"><div class="lc-top"><span class="lbl">Land credits</span><span class="lc-v">${cr}</span></div>
    <p>${cr?`Choose where ${esc(n.name)} grows: select any highlighted block next to your borders, or a dotted shore your harbours reach across the water.`:(()=>{const np=nextCreditPop(n);return (np?`Your next land credit arrives at <b>${fmtPop(np)}</b> people.`:'You have used every land credit your population allows.')+hrLandSoon(n);})()}${landDeficitNote(n)}</p>
    ${cr?`<div class="row"><button class="btn small-btn" data-act="lc-auto">Spend ${cr===1?'it':'them'} for me</button></div>`:''}
    <label class="tog"><input type="checkbox" data-act="lc-autotoggle"${n.autoLand?' checked':''}> Spend new credits automatically</label>${n.autoLand&&cr&&!landWait()&&!autoPlan(territory(),1).length?`<p class="hint">${esc(autoNoneWhy(territory()))}</p>`:''}${landExtras(n)}</div>`;
}
function landNotice(){
  const n=S.nation,cr=landCredits(n);if(!cr)return '';
  if(claimRoom(n)<1){const per=typeof rsLandPer==='function'?rsLandPer(n):25;return `<button class="notice land" data-act="go" data-v="research"><span class="notice-k">Land office</span><span>${esc(n.name)} can claim no more land: a nation may hold at most ${HEX_MAX.toLocaleString('en-US')} hexes. The laboratory takes its <b>${cr}</b> land ${cr===1?'credit':'credits'} instead, ${per} for one Research Credit.</span><span class="notice-go">The land office →</span></button>`;}
  return `<button class="notice land" data-act="go" data-v="map"><span class="notice-k">Land office</span><span>You have <b>${cr}</b> land ${cr===1?'credit':'credits'} to spend. Choose where ${esc(n.name)} grows next.</span><span class="notice-go">Open the map →</span></button>`;
}

/* ───────── messages ───────── */
/* Letters between nations. Each letter is kept in its writer's own record (n.dm), in the half only its player reads
   (src/shim.js, nationp), and a letter to a player also goes to them as a letters/ document, which only the two of
   them read (lettersApi): queued (q) until it is delivered (dmFlush), and heard by the reader's game as it arrives
   (LT, ltStart). Computer nations answer after a short delay, and write first now and then (dmNpcHook); their letters
   are written into your own record (i). Offices of the region write to every nation from what is public (OFFICES,
   DM_SOURCES), each of them switched off in Settings › Letters if the player prefers.
   A conversation (a thread) is keyed by the other nation's id, an office's, or a group's: 'gr:<hash>' for letters to
   several nations at once, 'al:<founder>-<hash>' for an alliance's own conversation. A group letter is one letters/
   document per member, each carrying g {id, m: every member, nm}.
   n.dm entries: {w: the thread, t, x, i?: written to us, q?: not delivered yet, b?: refused (blocked), h?: held
   ('cap': ten unanswered, 'day': 150 today, with hd its day), k?: a formal note, r?: the letter it answers {t, x, m?},
   a?: an attachment, to?/qd?/g?: a group letter's readers, those it reached, and its group}.
   The player's letter settings are in n.dmx (also in the own half): rr: 0 when read receipts are off, nt: 0 when no
   notice should pop up, npc: 0 when computer nations should not write unasked, bl: blocked nations (lblock/ documents enforce it), mu: muted threads, pin, arc: archived
   (until a newer letter), del: deleted up to a time, off: offices switched off, cut: the oldest of our own letters
   still kept in a thread whose older ones were trimmed, nl/nw: the computer nations' last log entry answered and their
   next friendly letter. Which threads have been read is n.seenDm (private too); a read receipt is lseen/.
   Letters a game from before this kept in its shared record still show, until that record is saved again
   (functions/civic.js moves them). */
const DM_PEER_KEEP=30,DM_ALL_KEEP=240,DM_SHOW=40,LT_KEEP=600,DM_GROUP_MAX=12,DM_CAP=10,DM_MAX=2500,DM_CHARS=400000,LT_CHARS=900000,DM_IMAGE_MAX=16000;
function dmImageOK(x){return typeof x==='string'&&x.length<=DM_IMAGE_MAX&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);}
const DM_NOTES={congrats:['Note of Congratulation','On behalf of the people of {ME}, I offer {THEM} our warm congratulations on '],
  protest:['Note of Protest','The government of {ME} protests in the strongest terms against '],
  condol:['Note of Condolence','The people of {ME} have learned with sorrow of '],
  friend:['Note of Friendship','{ME} extends the hand of friendship to {THEM}, and proposes that our two nations '],
  ultim:['Ultimatum','{ME} demands that {THEM} '],
  treaty:['Proposal of Treaty','{ME} proposes a treaty with {THEM} on the following terms: ']};
const DM_ATT={deal:'Trade offer',peace:'Peace',ally:'Alliance invitation',city:'A city',ach:'An achievement',look:'Asks to observe your nation',idea:'A trade idea'};
const DM_FILTERS=[['all','All'],['unread','Unread'],['players','Players'],['computer','Computer'],['offices','Offices'],['groups','Groups'],['archived','Archived']];
/* labels a player puts on conversations (dmx.lb {peer: the labels' letters}), only for themselves; and the filter by
   what the letters carry, where an offer still open counts and one settled does not */
const DM_LABELS=[['t','Trade'],['w','War'],['a','Alliance'],['f','Friends'],['i','Important']];
const DM_AF=[['','Any letters'],['deal','Open trade offers'],['peace','Open peace offers'],['ally','Open alliance invitations'],['city','Cities'],['ach','Achievements']];
const dmIsGroup=id=>typeof id==='string'&&/^(gr|al):/.test(id);
const dmUid=v=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v);
const dmDay=()=>Math.floor(Date.now()/864e5);
function dmx(n){const x=n&&n.dmx;return x&&typeof x==='object'?x:{};}
const dmRR=()=>dmx(S.nation).rr!==0;
const dmBlocked=id=>(dmx(S.nation).bl||[]).includes(id);
const dmMuted=id=>!!(dmx(S.nation).mu||{})[id];
const dmOff=id=>!!(dmx(S.nation).off||{})[id];
/* a player's letter may be formatted, as typed: **bold**, *italic* (or _italic_), a line starting with "- " (or "* ",
   "• ") for a bulleted list and "1. " for a numbered one; a blank line starts a new paragraph. The words are escaped
   first, so nothing typed becomes markup but these. Offices and computer-run nations write plain letters. */
const DM_B=/\*\*(?=\S)([^\n]*?\S)\*\*/g,DM_I=/(^|[^\w*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\w*])/g,DM_U=/(^|[^\w_])_(?=[^\s_])([^_\n]*?[^\s_])_(?![\w_])/g;
const DM_BUL=/^\s*[-*•]\s+(.*)$/,DM_NUM=/^\s*(\d{1,3})[.)]\s+(.*)$/;
/* [[words]] are drawn in the sender's script (scrSeal); the bold and italic marks work around them, never inside */
function dmInline(s){const f=x=>x.replace(DM_B,'<b>$1</b>').replace(DM_I,'$1<i>$2</i>').replace(DM_U,'$1<i>$2</i>');if(!s.includes('[['))return f(s);let out='',i=0;for(const m of s.matchAll(DM_SCR)){out+=f(s.slice(i,m.index))+scrSeal(m[1]);i=m.index+m[0].length;}return out+f(s.slice(i));}
function dmRich(x){
  const out=[];let para=[],list=null;
  const endP=()=>{if(para.length){out.push(`<p>${dmInline(esc(para.join('\n')))}</p>`);para=[];}};
  const endL=()=>{if(list){out.push(`<${list.t}${list.t==='ol'&&list.s!==1?` start="${list.s}"`:''}>${list.i.map(t=>`<li>${dmInline(esc(t))}</li>`).join('')}</${list.t}>`);list=null;}};
  for(const ln of String(x).split('\n')){
    const b=DM_BUL.exec(ln),o=b?null:DM_NUM.exec(ln);
    if(b||o){endP();const t=b?'ul':'ol';if(!list||list.t!==t){endL();list={t,s:o?Math.max(1,+o[1]):1,i:[]};}list.i.push(b?b[1]:o[2]);continue;}
    endL();if(!ln.trim()){endP();continue;}para.push(ln);
  }
  endP();endL();return out.join('')||'<p></p>';
}
/* the same letter without its marks: for the list of conversations, search, and the words an answer quotes */
function dmPlain(x){return String(x).replace(/\[\[(?=\S)([^\n]*?\S)\]\]/g,'$1').replace(DM_B,'$1').replace(DM_I,'$1$2').replace(DM_U,'$1$2').replace(/^\s*[-*•]\s+/gm,'• ');}
/* the writing box's formatting buttons: they put the marks around the selection (or the word being typed) or before
   each chosen line; Ctrl+B and Ctrl+I do the same. Preview shows the letter as it will look */
const DM_FMT=[['b','Bold','<b>B</b>','Ctrl+B'],['i','Italic','<i>I</i>','Ctrl+I'],['ul','Bulleted list','<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5" cy="7" r="1.6" fill="currentColor"/><circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="5" cy="17" r="1.6" fill="currentColor"/><path d="M9.5 7h10M9.5 12h10M9.5 17h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',''],
  ['ol','Numbered list','<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 5.5h1.5v4M4 9.5h3M3.8 13.6c.4-.6 1-.9 1.6-.9.8 0 1.4.5 1.4 1.2 0 1.2-3 2-3 3.6h3.2M9.5 7h10M9.5 12h10M9.5 17h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',''],
  ['scr','In your script: the chosen words, or the line, between [[ and ]]','<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 3v18M6 7l7 4M6 12l7 4M18 4l3 3-3 3M17.5 14.5a2.6 2.6 0 1 0 .1 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>','']];
function dmFmtBar(){
  return `<div class="dm-fmt" role="toolbar" aria-label="Formatting" aria-controls="dm-text">${DM_FMT.map(([k,l,ic,key])=>`<button type="button" class="dm-fmt-b" data-act="dm-fmt" data-k="${k}" aria-label="${l}" title="${l}${key?' ('+key+')':''}">${ic}</button>`).join('')}<button type="button" class="dm-fmt-b dm-fmt-p" data-act="dm-prev" aria-pressed="${!!S.dmPrev}" title="Show how the letter will look">Preview</button></div>`;
}
function dmFmtApply(ta,k){
  const v=ta.value,a=ta.selectionStart,b=ta.selectionEnd;let out,s0,s1;
  if(k==='scr'){const r=scrFmt(v,a,b);if(!r){toast('Write the words first, then choose them and press the script button.');return;}[out,s0,s1]=r;}
  else if(k==='b'||k==='i'){
    const mk=k==='b'?'**':'*';let st=a,en=b;
    if(st===en){while(st>0&&/\S/.test(v[st-1]))st--;while(en<v.length&&/\S/.test(v[en]))en++;}
    const sel=v.slice(st,en);
    /* marked already: the marks come off */
    if(sel.length>=2*mk.length&&sel.startsWith(mk)&&sel.endsWith(mk)&&!(k==='i'&&sel.startsWith('**'))){out=v.slice(0,st)+sel.slice(mk.length,-mk.length)+v.slice(en);s0=st;s1=en-2*mk.length;}
    else{out=v.slice(0,st)+mk+sel+mk+v.slice(en);s0=st+mk.length;s1=s0+sel.length;}
  }else{
    const ls=v.lastIndexOf('\n',a-1)+1,le0=v.indexOf('\n',Math.max(a,b-1)),le=le0<0?v.length:le0,lines=v.slice(ls,le).split('\n');
    const re=k==='ul'?DM_BUL:DM_NUM,all=lines.every(l=>re.test(l));
    const nl=lines.map((l,i)=>all?l.replace(k==='ul'?/^\s*[-*•]\s+/:/^\s*\d{1,3}[.)]\s+/,''):(k==='ul'?'- ':(i+1)+'. ')+l.replace(/^\s*([-*•]|\d{1,3}[.)])\s+/,'')).join('\n');
    out=v.slice(0,ls)+nl+v.slice(le);s0=ls;s1=ls+nl.length;
  }
  if(out.length>DM_MAX){toast(`A letter holds ${fmt0(DM_MAX)} characters.`);return;}
  ta.value=out;ta.focus();try{ta.setSelectionRange(s0,s1);}catch(e){}
  ta.dispatchEvent(new Event('input',{bubbles:true}));
}
function dmPrevPaint(){const p=document.getElementById('dm-prev');if(!p)return;const x=String(S.msgDraft||'');p.hidden=!S.dmPrev||!x.trim();const d=p.querySelector('.dm-x');if(d&&S.dmPrev)d.innerHTML=scrDmWith(myId(),()=>dmRich(x));}
/* the record's own copy, as normalize keeps it */
function dmNorm(m){
  const o={w:String(m.w).slice(0,90),t:num0(m.t),x:String(m.x).slice(0,DM_MAX+100)};
  if(typeof m.sub==='string'&&m.sub.trim())o.sub=m.sub.slice(0,100);if(dmImageOK(m.img))o.img=m.img;
  if(m.i)o.i=1;else{if(m.q)o.q=1;if(m.b)o.b=1;if(m.h==='cap'||m.h==='day'){o.h=m.h;if(Number.isInteger(m.hd))o.hd=m.hd;}if(m.nd)o.nd=1;}
  if(typeof m.k==='string'&&/^(congrats|protest|condol|friend|ultim|treaty)$/.test(m.k))o.k=m.k;
  if(m.r&&typeof m.r==='object'&&Number.isSafeInteger(m.r.t))o.r={t:m.r.t,x:String(m.r.x||'').slice(0,160),...(m.r.m?{m:1}:{})};
  if(m.a&&typeof m.a==='object'&&/^(deal|peace|ally|city|ach|look|idea)$/.test(m.a.k)){const a={k:m.a.k};if(typeof m.a.id==='string')a.id=m.a.id.slice(0,128);if(Number.isSafeInteger(m.a.c))a.c=m.a.c;if(typeof m.a.nm==='string')a.nm=m.a.nm.slice(0,80);
    if(Array.isArray(m.a.g)&&Array.isArray(m.a.r))a.g=[String(m.a.g[0]).slice(0,12),num0(m.a.g[1])],a.r=[String(m.a.r[0]).slice(0,12),num0(m.a.r[1])];o.a=a;}
  if(Array.isArray(m.to))o.to=m.to.filter(dmUid).slice(0,DM_GROUP_MAX+1);
  if(Array.isArray(m.qd))o.qd=m.qd.filter(dmUid).slice(0,DM_GROUP_MAX+1);
  if(m.g&&typeof m.g==='object'&&typeof m.g.id==='string'&&Array.isArray(m.g.m))o.g={id:m.g.id.slice(0,80),m:m.g.m.filter(dmUid).slice(0,DM_GROUP_MAX+1),...(typeof m.g.nm==='string'&&m.g.nm?{nm:m.g.nm.slice(0,60)}:{})};
  return o;
}
function dmxClean(x){
  if(!x||typeof x!=='object'||Array.isArray(x))return null;
  const o={},ids=v=>Array.isArray(v)?[...new Set(v.filter(dmUid))].slice(0,500):[],map=(v,f)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([k,w])=>k.length<=90&&f(w)).slice(-300)):{};
  if(x.rr===0)o.rr=0;if(x.nt===0)o.nt=0;if(x.npc===0)o.npc=0;if(x.on===0)o.on=0;if(x.np===0)o.np=0;
  const bl=ids(x.bl);if(bl.length)o.bl=bl;
  /* Settings › Numbers and units, kept for all the player's devices (fmuPack) */
  if(typeof x.nu==='string'&&/^[a-z0-9=;]{3,120}$/.test(x.nu))o.nu=x.nu;
  for(const k of ['mu','pin','off','ur']){const m=map(x[k],v=>v===1);if(Object.keys(m).length)o[k]=m;}
  for(const k of ['arc','del','cut']){const m=map(x[k],v=>typeof v==='number'&&isFinite(v));if(Object.keys(m).length)o[k]=m;}
  for(const k of ['nl','nw'])if(typeof x[k]==='number'&&isFinite(x[k]))o[k]=x[k];
  /* the Club's letter desk (2026-12-20-club-comfort.js): own labels (cl), pinned letters (pl), templates (tp) */
  const LK=DM_LABELS.map(l=>l[0]).concat(typeof ccdDmxKeep==='function'?ccdDmxKeep(x,o,map):[]),lb=map(x.lb,v=>typeof v==='string'&&v.length<=Math.max(8,LK.length));for(const k of Object.keys(lb)){const v=LK.filter(c=>lb[k].includes(c)).join('');if(v)lb[k]=v;else delete lb[k];}
  if(Object.keys(lb).length)o.lb=lb;
  return Object.keys(o).length?o:null;
}
NORM_HOOKS.push((n,d)=>{const x=dmxClean(d&&d.dmx);if(x)n.dmx=x;});
/* the own copy kept small: every letter not yet delivered, the last DM_PEER_KEEP of each thread and DM_ALL_KEEP in
   all; a thread that lost older letters of ours notes when (cut), so it hides the other side's older letters too,
   until they are fetched again (lettersApi.older) */
function dmTrim(n){
  const all=n.dm||[],per=new Map(),keep=new Set();
  all.forEach((m,i)=>{if(m.q){keep.add(i);return;}const a=per.get(m.w)||per.set(m.w,[]).get(m.w);a.push(i);});
  for(const a of per.values())a.slice(-DM_PEER_KEEP).forEach(i=>keep.add(i));
  /* then no more than DM_ALL_KEEP in all, and no more than DM_CHARS of text (a letter may be 2,500 characters): the
     oldest delivered letters go first */
  let idx=[...keep].sort((a,b)=>a-b),left=idx.length,chars=idx.reduce((s,i)=>s+(String(all[i].x).length+String(all[i].sub||'').length+String(all[i].img||'').length),0);const drop=new Set();
  for(const i of idx){if(left<=DM_ALL_KEEP&&chars<=DM_CHARS)break;if(all[i].q)continue;drop.add(i);left--;chars-=String(all[i].x).length+String(all[i].sub||'').length+String(all[i].img||'').length;}
  idx=idx.filter(i=>!drop.has(i));
  if(idx.length===all.length)return;
  const kept=new Set(idx),lost=new Set(all.filter((m,i)=>!kept.has(i)).map(m=>m.w));
  n.dm=idx.map(i=>all[i]);
  /* a thread that lost letters of its own copy hides the other side's letters from before its oldest kept one */
  const x=n.dmx||(n.dmx={}),c=x.cut||(x.cut={});
  for(const w of lost){const k=n.dm.find(m=>m.w===w&&!m.q);c[w]=Math.max(c[w]||0,k?k.t:Date.now());}
}

/* ── letters heard from the server: kept in this browser (LT_KEEP of them), so a new session only asks for newer ── */
const LT={list:[],unsub:null,sunsub:null,busy:false,at:0,uid:'',since:0,seen:{},older:{},olderEnd:{},more:{},toastAt:0,blocksAt:0,groups:{},ready:false};
const ltApi=()=>Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('letters'):null);
const ltKey=()=>'edictum.lt.'+(S.uid||'');
function ltValid(l){return l&&typeof l.id==='string'&&dmUid(l.by)&&typeof l.x==='string'&&(l.x||dmImageOK(l.img))&&Number.isFinite(l.t);}
function ltLoad(){try{const o=JSON.parse(localStorage.getItem(ltKey())||'null');if(o&&o.v===1&&Array.isArray(o.l)){LT.list=o.l.filter(ltValid);LT.since=num0(o.ts);}}catch(e){}}
function ltSave(){try{localStorage.setItem(ltKey(),JSON.stringify({v:1,ts:LT.since,l:LT.list.slice(0,LT_KEEP)}));}catch(e){}}
function ltMerge(list){
  const have=new Map(LT.list.map(l=>[l.id,l])),fresh=[];
  for(const l of list){if(!ltValid(l))continue;if(!have.has(l.id))fresh.push(l);have.set(l.id,l);if(l.ts>LT.since)LT.since=l.ts;}
  if(fresh.length){LT.list=ltCap([...have.values()].sort((a,b)=>b.t-a.t));ltSave();}
  return fresh;
}
/* the newest LT_KEEP, and no more than LT_CHARS of text, so a browser's storage is never filled by letters */
function ltCap(list){let c=0;const out=[];for(const l of list){c+=l.x.length+String(l.sub||'').length+String(l.img||'').length;if(out.length>=LT_KEEP||c>LT_CHARS)break;out.push(l);}return out;}
function ltForget(pred){const before=LT.list.length;LT.list=LT.list.filter(l=>!pred(l));if(LT.list.length!==before)ltSave();}
/* not before connect() has finished (LT.ready): the start's own reads go first */
function ltStart(){if(hmQuiet())return;
  if(!LT.ready||OBS||S.mode!=='world'||!S.uid)return;
  if(LT.uid!==S.uid){if(LT.unsub)try{LT.unsub();}catch(e){}if(LT.sunsub)try{LT.sunsub();}catch(e){}
    Object.assign(LT,{list:[],unsub:null,sunsub:null,at:0,uid:S.uid,since:0,seen:{},older:{},olderEnd:{},more:{},blocksAt:0});ltLoad();LT.toastAt=Math.max(LT.since,Date.now()-60000);}
  if(LT.unsub||LT.busy||Date.now()-LT.at<30000)return;
  LT.busy=true;LT.at=Date.now();
  ltApi().then(api=>{
    if(!api||typeof api.listen!=='function')return;
    LT.unsub=api.listen(list=>{const fresh=ltMerge(Array.isArray(list)?list:[]);if(fresh.length)ltArrived(fresh);if(S.view==='messages')render();},()=>{LT.unsub=null;},LT.since?LT.since-120000:0);
    if(dmRR()&&!LT.sunsub&&typeof api.seen==='function')LT.sunsub=api.seen(o=>{LT.seen=o||{};if(S.view==='messages')render();});
    /* the blocks the server enforces, mirrored into the record (another device may have changed them) */
    if(!LT.blocksAt&&typeof api.blocks==='function'){LT.blocksAt=Date.now();api.blocks().then(b=>{if(!Array.isArray(b)||!S.nation)return;const have=dmx(S.nation).bl||[];
      if(b.length===have.length&&b.every(x=>have.includes(x)))return;const n=clone(S.nation),x=n.dmx||(n.dmx={});x.bl=[...new Set(b)];if(!x.bl.length)delete x.bl;commit(n);if(S.view==='messages')render();});}
  },()=>{}).finally(()=>{LT.busy=false;});
}
/* a letter arrived while the game is open: a notice, unless it is from a muted or blocked nation, the notices for
   letters are off, or its conversation is the one on screen */
function ltArrived(fresh){
  const me=myId(),x=dmx(S.nation),top=LT.toastAt;
  for(const l of fresh)if(l.ts>LT.toastAt)LT.toastAt=l.ts;
  if(x.nt===0||!S.nation)return;
  const by=new Map();
  for(const l of fresh){if(l.ts<=top||l.by===me||dmBlocked(l.by))continue;const th=l.g?l.g.id:l.by;if(dmMuted(th)||(S.view==='messages'&&S.msgPeer===th&&!document.hidden))continue;by.set(th,l);}
  /* a writer of another region has a name only once it is read */
  const tell=()=>{for(const [th,l] of by)toast({m:dmIsGroup(th)?`${nameOf(l.by)} wrote to ${dmGroupName(th)}.`:`A letter from ${nameOf(l.by)}.`,links:[{kind:'letter',id:th}]});};
  const far=[...by.values()].flatMap(l=>l.g?l.g.m:[l.by]).filter(id=>id!==me&&!dmFind(id));
  if(far.length)Promise.all(far.map(xnLoad)).then(tell);else tell();
}
/* a letter on screen opens its conversation (toast links: rewardLinksHTML) */
rewardInfo=(f=>function(kind,id){if(kind==='letter')return typeof id==='string'&&id?{kind,id,label:'the letter',page:'messages',href:'#messages'}:null;return f.apply(this,arguments);})(rewardInfo);
rewardPrepare=(f=>function(r){if(r&&r.kind==='letter'){if(!S.nation)return false;dmSetPeer(r.id);S.view='messages';S.openIssue=null;S.result=null;S.notifOpen=false;markThreadRead(r.id);return true;}return f.apply(this,arguments);})(rewardPrepare);

/* ── delivery: letters to players are sent one batch at a time (the rules pace them), each told to its reader ── */
const DMF={busy:false};
const dmKey=m=>m.t+'|'+m.w;
function dmAnswered(m){const th=dmThreads(Date.now()).get(m.w)||[];return th.some(x=>!x.mine&&x.t>m.t);}
/* nations of other regions in letters: any player writes to any player, wherever they live (30 December 2026, the owner:
   "allow players to message anyone anywhere"). Only the name and the region of such a nation are known here (summaries/,
   public), so it shows its initial instead of a flag, and its letters are on plain paper. xnLoad reads one by its id and
   answers once it is known; XNX holds the ones that are no more. The picker finds them by name (xnAsk, further on). */
var XN=new Map(),XNQ=new Set(),XNP=new Map(),XNX=new Set();
function dmFind(id){return findNation(id)||XN.get(id)||null;}
const dmFar=id=>!findNation(id)&&XN.has(id);
function xnKeep(id,d){const x={id,n:{name:String(d.name||'').slice(0,80)},far:true,reg:String(d.reg||'')};if(!findNation(id))XN.set(id,x);return x;}
function xnLoad(id){
  if(!id||typeof id!=='string'||XN.has(id)||!S.db||isOffice(id)||dmIsGroup(id)||/^npc-/.test(id)||NPC_SET.has(id)||findNation(id))return Promise.resolve();
  if(XNP.has(id))return XNP.get(id);
  XNQ.add(id);
  const p=Promise.resolve().then(()=>S.db.doc('summaries/'+id).get()).then(sn=>{const d=sn.exists?(sn.data()||{}):null;
    if(d&&d.name){xnKeep(id,d);quietRender();}else XNX.add(id);},()=>{setTimeout(()=>{XNP.delete(id);XNQ.delete(id);},60000);});
  XNP.set(id,p);return p;
}
/* a conversation opened from a page where only the nation's id is known. From a visit to another region the tab goes home
   first, since a visit writes nothing, and opens it there (dmHomeOpen) */
const DMH_KEY='edictum.dm.to';
function dmOpen(id){
  if(!id||id===myId())return;
  if(OBS){try{sessionStorage.setItem(DMH_KEY,id);}catch(e){toast('This browser keeps no session storage, which going home to write needs.');return;}obsExit();return;}
  xnLoad(id).then(()=>{if(!dmFind(id)){toast('That nation could not be found. It may have been dissolved.');return;}
    dmSetPeer(id);go('messages');if(markThreadRead(id))render();const ta=document.getElementById('dm-text');if(ta)ta.focus();});
}
function dmHomeOpen(){
  if(OBS||S.mode!=='world'||!S.nation||S.nation.onb)return;let id='';try{id=sessionStorage.getItem(DMH_KEY)||'';if(id)sessionStorage.removeItem(DMH_KEY);}catch(e){}
  if(/^[\w-]{1,128}$/.test(id))dmOpen(id);
}
function xnRegName(id){const x=XN.get(id);if(!x||findNation(id))return '';const R=REGIONS.find(R=>R.id===x.reg);return R?R.name:'another region';}
function dmFlush(){
  const n=S.nation;if(!n||OBS||S.mode!=='world'||DMF.busy)return;
  const day=dmDay(),q=(n.dm||[]).filter(m=>m&&m.q&&!m.i&&!m.b&&!(m.h==='cap'&&!dmAnswered(m))&&!(m.h==='day'&&m.hd===day));if(!q.length)return;
  DMF.busy=true;
  ltApi().then(async api=>{
    if(!api||typeof api.send!=='function')return;
    const res=new Map(),told=[],me=myId();let sends=0;
    const once=async f=>{let r=await f();sends++;if((Array.isArray(r)?r.every(v=>v==='later'):r==='later')&&sends<10){await sleep(3200);r=await f();sends++;}return r;};
    for(const m of q){
      if(sends>=10)break;
      const base={x:m.x,t:m.t,...(m.sub?{sub:m.sub}:{}),...(m.img?{img:m.img}:{}),...(m.k?{k:m.k}:{}),...(m.r?{r:{t:m.r.t,x:m.r.x}}:{}),...(m.a&&m.a.k!=='idea'?{a:m.a}:{})};
      if(Array.isArray(m.to)&&m.g){
        const done=new Set(m.qd||[]),left=m.to.filter(id=>!done.has(id));let stop=false;
        for(let i=0;i<left.length&&!stop&&sends<10;i+=4){
          if(i)await sleep(3200);
          const part=left.slice(i,i+4),r=await once(()=>api.sendGroup(part.map(to=>({...base,to,g:m.g}))));
          part.forEach((to,j)=>{const v=r[j];if(v==='ok'){done.add(to);told.push(me+'~'+to+'~'+m.t);}else if(v==='no'||v==='blocked')done.add(to);else stop=true;});
        }
        res.set(dmKey(m),{qd:[...done],all:m.to.every(id=>done.has(id))});if(stop)break;
      }else{
        const r=await once(()=>api.send({...base,to:m.w}));
        if(r==='ok'){res.set(dmKey(m),{st:'ok'});told.push(me+'~'+m.w+'~'+m.t);}
        else if(r==='no'||r==='blocked'||r==='cap'||r==='day')res.set(dmKey(m),{st:r});
        else break;
        await sleep(3200);
      }
    }
    if(res.size&&S.nation){const k=clone(S.nation);k.dm=(k.dm||[]).map(m=>{const v=m&&res.get(dmKey(m));if(!v||m.i)return m;const o=Object.assign({},m);
        if(v.qd){o.qd=v.qd;if(v.all){delete o.q;delete o.qd;}return o;}
        delete o.h;delete o.hd;
        if(v.st==='ok'||v.st==='no')delete o.q;else if(v.st==='blocked'){delete o.q;o.b=1;}else if(v.st==='cap')o.h='cap';else if(v.st==='day'){o.h='day';o.hd=dmDay();}
        return o;});commit(k);if(S.view==='messages')render();}
    if(told.length&&typeof api.notify==='function')for(let i=0;i<told.length;i+=13)api.notify(told.slice(i,i+13));
  }).catch(()=>{}).finally(()=>{DMF.busy=false;});
}
setTimeout(dmFlush,9000);
setInterval(()=>{if(!document.hidden)dmFlush();},20000);

/* ── computer nations: their voices, their answers, and the letters they write first ── */
const NPC_VOICE={
  'npc-vellmark':{sign:'Office of the Grand Duke, Kasselburg',open:'Your letter has been received, stamped and filed in triplicate.',lines:['The Grand Duke reminds you that order is the foundation of all friendship.','Our border guards send their regards, and their binoculars.','Please note that unsolicited correspondence is read aloud at the weekly parade.']},
  'npc-karvesk':{sign:'Ministry of Correspondence, Steelgrad',open:'The Chairman acknowledges your communication and has assigned it a queue number.',lines:['Your message will be answered according to the Plan.','The tractor works send fraternal greetings. They send them to everyone.','We have exceeded our quota of diplomatic replies for the month, so this one is a bonus.']},
  'npc-oskaloo':{sign:'Whoever was holding the pen, Whimsy Flats',open:'hey! we found your letter under a frisbee.',lines:['nobody is in charge here, so consider this an official reply from all of us.','we read your message out at the beach and three people clapped.','come visit. bring snacks. the post office is on roller skates today.']},
  'npc-brennoch':{sign:'Chancery of the Most Holy Emperor, Cathedral Hill',open:'Peace be upon your nation. Your letter has been blessed and placed upon the altar of pending matters.',lines:['The Emperor prays daily for your harvests, and occasionally for your taxes.','The bells rang eleven times when your letter arrived, which our scholars say is a good omen.','Please refrain from swearing in further correspondence. Candles are expensive.']},
  'npc-lucanto':{sign:'Office of the Doge, Porta Lume',open:'Thank you for writing. The Doge read your letter on the canal ferry this morning.',lines:['Balance in all things, as we say. Including the length of letters.','Our libraries are open until midnight if your diplomats ever need somewhere quiet.','The Doge apologises for the late reply. The ferry was late. The Doge cycled.']},
  'npc-tarrow':{sign:'Chief Executive’s Office, Exchange City (sponsored)',open:'Thank you for contacting New Tarrow. Your call is important to us.',lines:['Time is money, so we have kept this reply short and billed you for it.','This message was brought to you by a soft drinks company.','Have you considered investing in New Tarrow? Our national park has a toll booth and excellent returns.']},
  'npc-marrowmere':{sign:'By Royal Appointment, Old Marrow',open:'His Majesty has read your letter, with tea.',lines:['The royal corgis have also read it, and chewed the corner.','Afternoon tea is a constitutional right here. We recommend it to all our correspondents.','The King asks that future letters use larger handwriting.']},
  'npc-ilsund':{sign:'The Council Speaker, Havnby',open:'Your letter was discussed by the island councils, in the sauna.',lines:['We are a small people against a large sea, and we value every friend.','The navy (one rowing boat) delivered your letter personally.','Every fishing cooperative voted to reply. This is the reply.']}
};
const npcVoice=id=>NPC_VOICE[id]||{sign:nameOf(id),open:'Thank you for your letter.',lines:['We will consider it.']};
/* what a letter to a computer nation says about trade: the materials it names, and for each whether the writer asks for
   it (get) or offers it (pay). The nearest telling words before a material decide, the longer phrase winning a tie:
   "we need iron", "can you spare iron", "your iron" ask for it; "we have food", "do you need food", "our food" offer it;
   in "X for Y" the two swap sides, and "iron and oil" share one. A number just before the material asked for is the
   daily amount wanted (n) */
const NPC_RES_W={food:'food|grain|wheat|bread|fish|crops?|harvests?|rice|corn|meat',timber:'timber|wood|lumber|logs?|planks?',iron:'iron|steel|ore|metals?',oil:'oil|petrol|fuel',goods:'goods|wares|products|manufactures'};
const NPC_ASK_RX=[
  [/\b(?:we|i)(?: really| badly| urgently| also| still)? (?:need|want|lack|require|seek|buy|import)\b|\b(?:we are|we're|i am|i'm) (?:short of|short on|out of|looking for|in need of)\b|\b(?:we|i) (?:could|would) (?:use|like)\b/g,'get',3],
  [/\b(?:you|your)(?: can| could| would| will| still)? (?:have|has|spare|sell|give|send|offer|supply|export|provide)\b|\b(?:give|send|sell|supply) (?:us|me)\b|\byour\b/g,'get',2],
  [/\b(?:we|i)(?: can| could| will| would| shall| also| still)? (?:have|has|sell|give|send|offer|supply|export|spare|provide|trade)\b|\b(?:do|does|would|could|will) you (?:need|want|lack|require|buy|use|like)\b|\byou (?:need|want|lack|require|are short)\b|\b(?:give|send|sell|supply|provide) you\b|\b(?:our|my)\b/g,'pay',2],
  [/\b(?:need|needs|want|wanted|buy|buying|short of|shortage|lack|lacking|import|importing|looking for|send|give|supply|provide|deliver)\b/g,'get',1],
  [/\b(?:sell|selling|offer|offering|surplus|export|exporting|plenty of|too much|spare|trade|swap)\b/g,'pay',1]];
function npcAsk(text){
  const x=String(text).toLowerCase().replace(/[’‘`]/g,"'"),found=[],hits=[];
  for(const r of RES){const m=new RegExp('(?:(\\d+(?:\\.\\d+)?)\\s*(?:(?:units?|tons?|tonnes?|crates?|barrels?|loads?)\\s+(?:of\\s+)?)?)?\\b(?:'+NPC_RES_W[r]+')\\b').exec(x);
    if(m)found.push({r,at:m.index,end:m.index+m[0].length,n:m[1]?+m[1]:0,k:''});}
  for(const [rx,k,w] of NPC_ASK_RX){rx.lastIndex=0;let m;while((m=rx.exec(x))){hits.push({end:m.index+m[0].length,k,w});if(!m[0].length)rx.lastIndex++;}}
  found.sort((a,b)=>a.at-b.at);
  let prev=null;
  for(const f of found){
    const cl=Math.max(...['.','?','!',';','\n'].map(c=>f.at>0?x.lastIndexOf(c,f.at-1):-1))+1,near=prev&&prev.k&&prev.end>cl?prev:null,lo=near?near.end:cl,mid=near?x.slice(near.end,f.at):'';
    const h=hits.filter(q=>q.end>lo&&q.end<=f.at).sort((a,b)=>b.end-a.end||b.w-a.w)[0],swap=near&&/\bfor\b/.test(mid);
    f.k=h&&!(swap&&h.w<2)?h.k:swap?(near.k==='get'?'pay':'get'):near&&/^[\s,]*(?:and|or|&|plus)?[\s,]*(?:some|any|more|also)?\s*$/.test(mid)?near.k:'';
    prev=f;
  }
  const known=found.find(f=>f.k);
  found.forEach((f,q)=>{if(!f.k)f.k=known?(known.k==='get'?'pay':'get'):found.length>1&&q===0?'pay':'get';});
  const g=found.find(f=>f.k==='get'),p=found.find(f=>f.k==='pay'&&(!g||f.r!==g.r));
  return {get:g?g.r:'',n:g?g.n:0,pay:p?p.r:'',any:found.length>0};
}
/* the best deal a computer nation would sign today, by its Board of Trade's own rules (npcVerdict): a material it can
   spare that the player lacks, or could use more of, for one the player can spare and it is not swimming in, each daily
   amount within both sides' spare and priced as the Board prices it (npcWant). o.get and o.pay fix the materials (what
   the player receives, and gives), o.n the amount asked for. A pair already running between them is not offered twice.
   In npcVerdict's order: g what the player gives, r what it receives; null when there is none */
function npcDealFor(id,o={}){
  let E;try{E=economy();}catch(e){return null;}
  const me=myId(),i=E.T.byId[me],j=E.T.byId[id];
  if(i===undefined||j===undefined||warWith(id).war||gwOf(S.nation,id)<=C3_HOSTILE||(typeof sxEmb==='function'&&sxEmb(me,id)))return null;
  const half=v=>Math.floor(v*2+1e-9)/2,run=new Set(E.active.filter(d=>d.a===me&&d.b===id).map(d=>d.ag[0]+'>'+d.bg[0]));
  let best=null;
  for(const r of RES){
    if(o.get&&r!==o.get)continue;
    const theirs=E.sup[r][j]-E.dem[r][j],need=E.ratio[r][i];if(theirs<0.5||(!o.get&&need>=1.4))continue;
    for(const g of RES){
      if(g===r||(o.pay&&g!==o.pay)||E.ratio[g][j]>1.3||run.has(g+'>'+r))continue;
      const mine=spareOf(E,me,g);if(mine<0.5)continue;
      const gap=E.dem[r][i]*(need<1?1:1.25)-E.sup[r][i];
      let ra=half(Math.min(theirs,8,o.n>0?o.n:Math.max(1,gap)));if(ra<0.5)continue;
      let ga=npcWant(id,[g,0],[r,ra]);
      if(ga>mine+1e-9){ra=half(ra*mine/ga);if(ra<0.5)continue;ga=npcWant(id,[g,0],[r,ra]);if(ga>mine+1e-9)continue;}
      if(!(ga>0)||!npcVerdict(id,[g,ga],[r,ra]).ok)continue;
      const sc=(1.5-Math.min(1.5,need))*3+(1.3-Math.min(1.3,E.ratio[g][j]))+Math.min(ra,4)/8;
      if(!best||sc>best.sc)best={g:[g,ga],r:[r,ra],sc,short:need<1,lack:E.ratio[g][j]<1};
    }
  }
  return best;
}
/* a deal's terms as a letter puts them, and as an attachment (npcIdea's: a.g what they give, a.r what the player gives) */
const npcTerms=d=>`${fmtAmt(d.r[1])} ${resName(d.r[0])} a day for ${fmtAmt(d.g[1])} ${resName(d.g[0])} a day`;
const npcIdeaAtt=(id,d)=>({k:'idea',id,g:[d.r[0],d.r[1]],r:[d.g[0],d.g[1]]});
/* a computer nation's answer about trade (npcAsk's q): what it can and cannot do with the materials named, what it lacks
   and can spare when asked, and terms it would sign today, attached. {lines, a} */
function npcTradeTalk(id,q,ask){
  let E;try{E=economy();}catch(e){return {lines:['Our Board of Trade will hear any fair offer on the Trade page.']};}
  const me=myId(),i=E.T.byId[me],j=E.T.byId[id],nm=resName,lines=[];
  if(i===undefined||j===undefined)return {lines:['Our Board of Trade has nothing to trade with just now.']};
  if(gwOf(S.nation,id)<=C3_HOSTILE)return {lines:['We do not trade with a nation we regard as hostile. Mend relations first, and our Board of Trade will open its doors again.']};
  const sp=r=>E.sup[r][j]-E.dem[r][j],spares=RES.filter(r=>sp(r)>=0.5).sort((a,b)=>sp(b)-sp(a)),needs=RES.filter(r=>E.ratio[r][j]<0.95).sort((a,b)=>E.ratio[a][j]-E.ratio[b][j]);
  if(ask.need||ask.spare)lines.push(`Just now ${needs.length?`we are short of ${list(needs.map(nm))}`:'we lack nothing'}, and ${spares.length?`we can spare ${list(spares.map(nm))}`:'we have nothing to spare'}.`);
  let get=q.get,pay=q.pay;
  if(get){const s=sp(get);
    if(s<0.5){lines.push(`We have no ${nm(get)} to spare${E.ratio[get][j]<1?': we are short of it ourselves':''}.`);get='';}
    else if(q.n>s+1e-9)lines.push(`We can spare only ${fmtAmt(Math.floor(s*2)/2)} ${nm(get)} a day, not ${fmtAmt(q.n)}.`);}
  if(pay){if(E.ratio[pay][j]>1.3){lines.push(`We have all the ${nm(pay)} we need.`);pay='';}
    else if(spareOf(E,me,pay)<0.5){lines.push(`You have no ${nm(pay)} to spare yourselves, so we would receive nothing.`);pay='';}}
  /* the terms asked for, else keeping what was asked for and changing the other side, else anything that works */
  const tries=[[get,pay],[get,''],['',pay],['','']].filter((t,k,A)=>A.findIndex(u=>u[0]===t[0]&&u[1]===t[1])===k);
  let d=null;for(const [tg,tp] of tries){d=npcDealFor(id,{get:tg,pay:tp,n:tg?q.n:0});if(d)break;}
  if(d){
    const other=q.get&&d.r[0]!==q.get,rather=q.pay&&d.g[0]!==q.pay;
    /* what was asked for is spare, but not on any terms the player can meet: say why before offering something else */
    if(other&&get){const run=E.active.find(x=>x.a===me&&x.b===id&&x.bg[0]===get);
      lines.push(run?`Our deal already sends you ${fmtAmt(run.bg[1])} ${nm(get)} a day, and nothing else you can spare would pay for more.`:`We have ${nm(get)} to spare, but nothing you can spare would pay for it just now.`);}
    lines.push(`${other?'Instead, we could send you':'We can send you'} ${npcTerms(d)}${rather?` (${nm(d.g[0])} rather than ${nm(q.pay)})`:''}.`);
    lines.push(dealSlots()>=maxDeals()?`The terms are attached, but every one of your deal slots is taken: end a deal, or rent a slot, before signing.`:'The terms are attached: sign them here, or change them on the Trade page.');
    return {lines,a:npcIdeaAtt(id,d)};
  }
  if(!ask.need&&!ask.spare)lines.push(spares.length?`We can spare ${list(spares.map(nm))}${needs.length?` and are short of ${list(needs.map(nm))}`:''}, but there is no deal between us today that both sides could keep.`:'We have nothing to spare just now. Write again when our harvests and mines have caught up.');
  else if(spares.length)lines.push('But nothing you can spare is anything we need, so there is no deal between us today.');
  return {lines};
}
/* how the deals a computer nation has with the player are going, as it would tell it */
function npcDealNews(id){
  let E;try{E=economy();}catch(e){return [];}const me=myId();
  return E.active.filter(d=>d.npc&&d.a===me&&d.b===id).slice(0,2).map(d=>{const w=`${fmtAmt(d.bg[1])} ${resName(d.bg[0])} a day for ${fmtAmt(d.ag[1])} ${resName(d.ag[0])}`;
    if(d.sus)return `Our deal (${w}) is suspended${d.frz?' while relations are frozen':' while we are at war'}.`;
    if(typeof d.fa==='number'&&d.fa<0.98)return `Our deal (${w}) runs short: you deliver only ${Math.round(d.fa*100)}% of the ${resName(d.ag[0])} you promised, so we send the same share.`;
    if(typeof d.fb==='number'&&d.fb<0.98)return `Our deal (${w}) runs short: we can deliver only ${Math.round(d.fb*100)}% of it just now, and you send the same share. We apologise.`;
    return `Our deal (${w}) runs smoothly.`;});
}
/* a computer nation's answer to a letter: what kind of note it is, its attachment (att: the peace or the invitation sent
   with it, already acted on), whether you are at war, and what the letter asks about (trade, the deals between you,
   peace, an alliance, the Games, who they are). Some answers carry terms they would sign (a trade idea). {x, a} */
function npcReply(id,text,now,kind,att){
  const V=npcVoice(id),me=myId(),ws=warWith(id),h=hash(text+':'+now),pick=a=>a[h%a.length],D=NPC_BY_ID[id]||(findNation(id)||{}).n||{};
  /* the two nations' names (a note's opening names both) say nothing about what is asked: "Iron Coast" is not iron */
  let x=String(text).toLowerCase().replace(/[’‘`]/g,"'");for(const w of [S.nation&&S.nation.name,D.name])if(w&&String(w).length>2)x=x.split(String(w).toLowerCase()).join(' ');
  const body=[],aff=()=>{try{return affinity(NPC_BY_ID[id],S.nation);}catch(e){return 0;}},gw=gwOf(S.nation,id);
  let a=null,said=false;
  if(!ws.war&&gw<=-10)body.push(gw<=C3_HOSTILE?'Relations between us are hostile, and one letter will not change that.':`Relations between us are ${gwWord(gw).toLowerCase()}, but we will answer.`);
  if(kind==='congrats')body.push('We thank you for your kind words, and return them with interest.');
  else if(kind==='condol')body.push('Your sympathy is a comfort to our people, and will not be forgotten.');
  else if(kind==='protest')body.push(ws.war?'A protest from a nation at war with us is a curious thing. We have framed it.':'Your protest has been received, read twice and filed under “noted”.');
  else if(kind==='friend'&&!ws.war){const v=aff();body.push(v>=ALLY_MIN?`We accept your friendship gladly: our values are close (affinity ${v}).`:`Friendship is earned. Our values are still some way apart (affinity ${v} of the ${ALLY_MIN} we would want in an ally).`);}
  else if(kind==='ultim'){let r=1;try{r=armyPower(S.nation)/Math.max(0.01,armyPower(D));}catch(e){}body.push(r>1.2?'We have read your demands. We do not respond to threats, but we have doubled the guard on the border.':r<0.8?'We do not respond to threats, least of all from an army smaller than ours.':'We do not respond to threats. Our armies are evenly matched, and neither of us would enjoy finding out which is better.');}
  if(att&&att.k==='peace'&&!ws.war)body.push('Our envoy has signed the peace you sent. Let the guns stay silent.');
  if(ws.war&&kind!=='protest'){said=true;
    const askPeace=(att&&att.k==='peace')||/peace|truce|cease-?fire|armistice|surrender|stop|end (?:the|this) war/.test(x);
    if(!askPeace)body.push('We do not correspond with nations at war with us, except about peace. Offer it, and we will answer.');
    else if(!ws.direct)body.push('This war is your alliance’s quarrel with us. Peace must come from the nation that began it.');
    else if(ws.theyOffered)body.push('We have already offered peace on current lines. Accept it on the War page and the guns fall silent.');
    else{let held=0;try{const T=territory();held=occupiedFrom(T,T.byId[me],T.byId[id]).length;}catch(e){}
      body.push(held?`We will sign no peace while your troops hold ${hexWord(held)} of our land. Withdraw from it and we sign at once; or fight on, and in time we may offer terms ourselves.`:'Peace is possible. Offer it on current lines, attached to a letter or from the War page, and we sign at once.');}
  }
  else{
    if(sameAlliance(me,id))body.push('As your ally, we are always glad to hear from you. Our troops stand with yours.');
    const q=npcAsk(x),ask={need:/what (?:do|does|would|could|might) (?:you|your \w+) (?:need|want|lack|require|import|buy)|what are you short|what (?:do|does) (?:you|your \w+) lack/.test(x),spare:/what (?:can|could|do|would|will) you (?:spare|offer|sell|give|export|provide|have)|what do you have/.test(x)};
    if(q.any||ask.need||ask.spare||kind==='treaty'||/\b(?:trade|trading|deal|sell|buy|import|export|market|commerce|exchange|resources?|materials?)\b/.test(x)){
      const news=/\b(?:deal|deals|contract|agreement|deliver\w*|shipments?)\b/.test(x)?npcDealNews(id):[];
      body.push(...news);
      if(!news.length||q.any||ask.need||ask.spare){const t=npcTradeTalk(id,q,ask);body.push(...t.lines);a=t.a||null;}
      if(kind==='treaty'&&!a)body.push('A treaty of trade is signed on the Trade page; one of friendship, on the Diplomacy page.');
      said=true;}
    else if(kind==='treaty'){body.push('Treaties are signed, not posted. Send us an offer on the Trade page, or an invitation on the Diplomacy page, and you will have our answer at once.');said=true;}
    if((att&&att.k==='ally')||(/alli|join|pact|bloc|league|coalition/.test(x)&&!sameAlliance(me,id)&&kind!=='friend')){const v=aff(),bloc=NPC_BLOCS.find(b=>b.members.includes(id));
      body.push(bloc?`We are sworn to ${bloc.name} and will join no other alliance.`:v>=ALLY_MIN?(att&&att.k==='ally'?`Our values are close (affinity ${v}), and we take up your invitation gladly.`:`Our values are close (affinity ${v}). Invite us into an alliance and we would consider it.`):`Our values are too far apart for an alliance (affinity ${v} of the ${ALLY_MIN} we need).`);said=true;}
    if(!kind&&/\b(?:attack|invade|invasion|destroy|crush|conquer|annex|declare war)\b/.test(x)){let r=1;try{r=armyPower(S.nation)/Math.max(0.01,armyPower(D));}catch(e){}
      body.push(r>1.2?'Your army is larger than ours, we know. We will make up the difference in courage, and in fortifications.':r<0.8?'Our army is larger than yours, and it is not bored. We advise against it.':'Our armies are evenly matched. Neither of us would enjoy finding out which is better.');said=true;}
  }
  if(/games|medal|olympi|sport|athlet/.test(x)){body.push('We look forward to beating you at the Meridian Games.');said=true;}
  if(/who are you|tell (?:me|us) about (?:you|your)|introduce yourselves|what (?:kind of|sort of) (?:nation|country|place)/.test(x)&&D.name){body.push(`We are the ${D.pretitle||'nation'} of ${D.name}, governed from ${D.capital||'our capital'}${D.leader?` by ${/^[A-Z]/.test(D.leader)&&!/^(Nobody|Whoever)/.test(D.leader)?'the '+D.leader:D.leader.toLowerCase()}`:''}. Our motto: “${D.motto||'Onward'}”.`);said=true;}
  if(/how are (?:you|things)|how is (?:life|your)|how do you do/.test(x)&&!said){body.push('We are well, thank you, and our warehouses are in order.');said=true;}
  if(/\bthank/.test(x)&&!said)body.push('You are most welcome.');
  if(!body.length||!said&&body.length<2&&!kind)body.push(/\?\s*$/.test(x.trim())&&!/\bthank/.test(x)?'We are not sure what you ask. Our Board of Trade answers questions of trade, our Foreign Office questions of peace and alliances.':pick(V.lines));
  return {x:`${V.open} ${body.join(' ')} ${V.sign}`,...(a?{a}:{})};
}
/* what a computer nation writes, unasked, after something happens between you (a log entry naming it) */
const NPC_FIRST={
  war:[0,(V,l,n)=>`${V.lines[0]} We have received your declaration of war with regret, and our generals with rather more enthusiasm. Should you tire of it, you know where to send an offer of peace.`],
  peace:[0,(V,l,n)=>`The guns are silent and the peace is signed. Let us not do that again soon. Our ambassador will call on ${n.capital||'your capital'} when the roads are repaired.`],
  trade:[30,(V,l,n)=>`Our Board of Trade is delighted with the new arrangement, and has already ordered more warehouses. May the goods flow freely between ${l.b||'our nations'} and ${n.name}.`],
  aladmit:[0,(V,l,n)=>`We are honoured to stand with you in ${l.fx||'your alliance'}. Our troops are yours to call upon, within reason and outside the harvest.`],
  alremove:[0,(V,l,n)=>`We note our removal from ${l.fx||'your alliance'}. We had thought better of you, but we will not hold a grudge for longer than is customary.`],
  tradeno:[50,(V,l,n)=>`We see that our offer was declined. A pity. Our Board of Trade remains open, should ${n.name} change its mind.`]
};
/* the opening of a letter they write unasked: their usual opening without the sentences that answer a letter of yours
   ("Your letter has been received", "The Doge read your letter"), then the lead */
function npcUnasked(V,lead){const keep=(String(V.open).match(/[^.!?]+[.!?]+/g)||[]).map(t=>t.trim()).filter(t=>!/\byour (?:letter|communication|call|message)\b|\bcontacting\b|\bfor writing\b|\bread your\b|\bfor your letter\b/i.test(t));return [...keep,lead].join(' ');}
function npcFirst(id,l,n){const V=npcVoice(id),f=NPC_FIRST[l.k];return `${npcUnasked(V,'A word from us.')} ${f[1](V,l,n)} ${V.sign}`;}
/* a trade idea, about once a week, from one of the three computer nations whose values are closest to yours (taking turns
   by the week, then the others): only terms its Board of Trade would sign today (npcDealFor: within both sides' daily
   spare, priced as it prices them), and none while every deal slot is taken or from a nation you have blocked. Nothing
   to propose: null, and the hook asks again in a day */
function npcIdea(n,now){
  try{if(dealSlots()>=maxDeals())return null;}catch(e){return null;}
  const cand=allNations().filter(x=>x.npc&&!warWith(x.id).war&&!dmBlocked(x.id)).map(x=>{let a=0;try{a=affinity(x.n,n);}catch(e){}return {x,a};}).sort((p,q)=>q.a-p.a||(p.x.id<q.x.id?-1:1));
  if(!cand.length)return null;
  const k=hash(n.seed+':idea:'+Math.floor(now/(7*DAY)))%Math.min(3,cand.length);
  for(const c of [cand[k],...cand.filter((y,q)=>q!==k)]){
    const d=npcDealFor(c.x.id);if(!d)continue;
    const V=npcVoice(c.x.id),r=resName(d.r[0]),g=resName(d.g[0]);
    return {w:c.x.id,t:now+90000,i:1,x:`${npcUnasked(V,'A proposal, unasked.')} Our merchants tell us ${n.name} ${d.short?`is short of ${r}`:`could use more ${r}`}, and we have ${r} to spare. We offer ${fmtAmt(d.r[1])} ${r} a day for ${fmtAmt(d.g[1])} of your ${g} a day${d.lack?`, which we are short of`:''}. The terms are attached: sign them from this letter, or change them on the Trade page. ${V.sign}`,
      a:npcIdeaAtt(c.x.id,d)};
  }
  return null;
}
/* where a computer nation's trade idea stands now (its letter may be days old): a deal for the pair already running
   (run), the terms still good (ok; full: no deal slot free), new terms for the same pair when the old ones no longer work
   (new, with why the old failed), or nothing doing (no, with why) */
function npcIdeaNow(id,a){
  const ok=p=>Array.isArray(p)&&RES.includes(p[0])&&p[1]>0;if(!ok(a.g)||!ok(a.r)||!NPC_SET.has(id))return {st:'no',why:'These terms are no longer a deal.'};
  if(npcFell(id,null))return {st:'no',why:`${nameOf(id)} has fallen.`};
  let E;try{E=economy();}catch(e){return {st:'no',why:'The Board of Trade is closed just now.'};}
  const me=myId();
  if(E.active.some(d=>d.a===me&&d.b===id&&d.ag[0]===a.r[0]&&d.bg[0]===a.g[0]))return {st:'run'};
  const full=dealSlots()>=maxDeals(),v=npcVerdict(id,a.r,a.g);if(v.ok)return {st:'ok',full};
  const d=npcDealFor(id,{get:a.g[0],pay:a.r[0]});if(d){const t=npcIdeaAtt(id,d);return {st:'new',g:t.g,r:t.r,why:v.why,full};}
  return {st:'no',why:v.why};
}
/* run with every commit (COMMIT_HOOKS, from the end of the script: the list is made after this section) */
function dmNpcHook(n,old,now){
  if(!n||n.npc||!Array.isArray(n.log))return [];
  const x=n.dmx||(n.dmx={}),top=(n.log[0]&&n.log[0].t)||0;
  if(x.nl==null||x.npc===0)x.nl=top;
  else if(top>x.nl){
    for(const l of n.log){if(l.t<=x.nl)break;const f=NPC_FIRST[l.k];if(!f||typeof l.a!=='string'||!NPC_SET.has(l.a)||npcFell(l.a,null)||dmBlocked(l.a))continue;
      if(hash(String(n.seed)+':'+l.t+':'+l.k)%100<f[0])continue;
      n.dm=(n.dm||[]).concat({w:l.a,t:Math.max(now,l.t)+60000+hash(l.k+l.t)%120000,x:npcFirst(l.a,l,n),i:1});}
    x.nl=top;
  }
  if((S.mode==='world'||S.mode==='local')&&x.npc!==0){if(!x.nw)x.nw=now+2*DAY;else if(now>=x.nw){const m=npcIdea(n,now);if(m)n.dm=(n.dm||[]).concat(m);x.nw=now+(m?7:1)*DAY;}}
  dmTrim(n);
  return [];
}

/* ── the offices of the region: letters worked out in every game from what is public. OFFICES[id] = {name, seal: an
   SVG for the flag's place, go?: [page, button label], about: one line for Settings, chip?: whose office it is, when not
   the region's, note?: the line under its letters, when not the regional offices' one}; a source in DM_SOURCES gives
   [{peer: an office id, t, x}]. Offices take no replies, and each can be switched off (dmx.off). ── */
const OFFICES={},DM_SOURCES=[];
const isOffice=id=>typeof id==='string'&&Object.hasOwn(OFFICES,id);
const dmSeal=(bg,ink,path)=>`<svg viewBox="0 0 36 24" role="img" aria-hidden="true"><rect width="36" height="24" fill="${bg}"/><g transform="translate(6 0)" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${path}</g></svg>`;
/* the week begins on Monday at 08:00 UTC; between Monday midnight and 08:00 that is still last week's Monday (it was once
   today's 08:00, in the future, and the weekly letters vanished for those eight hours) */
const weekStart=t=>{const d=new Date(t),w=(d.getUTCDay()+6)%7,s=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-w,8);return s>t?s-7*864e5:s;};
/* a weekly letter is dated the Monday of its week, and only written for a week that began after the nation was founded,
   so a new nation does not start with letters waiting (nor its tab's count raised by them) */
const weekFor=(n,now)=>{const wk=weekStart(now);return wk>num0(n&&n.founded)?wk:0;};
OFFICES['office-census']={name:'The Census Office',go:['census','Open the census'],about:'Writes when your population passes a milestone.',
  seal:dmSeal('#e6ecef','#2c4a5c','<path d="M4 20h16M6 20V9M10 20V5M14 20V11M18 20V7"/>')};
DM_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='mile').slice(0,12).map(l=>({peer:'office-census',t:l.t,x:`To the government of ${n.name},

The count is in. ${n.name} now numbers ${l.a} people${l.b?`, and the census-takers have named the moment “${l.b}”`:''}.${l.fx?` With it, ${l.fx} ${/ and |,/.test(l.fx)?'have':'has'} opened to you.`:''}

The figures by city and province are on the Census page, for anyone who enjoys a long table.

The Census Office, ${REG.name}`})));
OFFICES['office-games']={name:'The Games Committee',go:['games','Open the Games'],about:'Writes after each Meridian Games your athletes win medals at.',
  seal:dmSeal('#f3ebd6','#7a5a12','<circle cx="12" cy="9" r="5"/><path d="M9.5 13.5 8 21l4-2 4 2-1.5-7.5"/>')};
DM_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='games').slice(0,8).map(l=>({peer:'office-games',t:l.t,x:`To the people of ${n.name},

At ${l.a||'the Games'}, your athletes brought home ${l.fx||'medals'}. The committee congratulates every one of them, and the coaches, who have asked us to mention the coaches.

The medals have gone to the Museum of Progress. The next Games open on Monday; choose your event on the Games page before the heats.

The Games Committee, ${REG.name}`})));
OFFICES['office-bank']={name:'The Central Bank',go:['currency','Open the Bureau'],about:'A weekly note on your currency’s value and prestige.',
  seal:dmSeal('#e7efe6','#2e5a3a','<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h3.5a1.6 1.6 0 0 1 0 3.2h-2a1.6 1.6 0 0 0 0 3.2H14.5"/>')};
DM_SOURCES.push((n,now)=>{
  const e=typeof cuE==='function'?cuE(myId()):null,wk=weekFor(n,now);if(!wk||!e||!Number.isFinite(e.r))return [];
  let nm='currency';try{nm=cuOf(n).nm||nm;}catch(er){}
  const mv=Number.isFinite(e.d7)?e.d7:0,word=mv>0.5?`rose by ${mv.toFixed(1)}%`:mv<-0.5?`fell by ${Math.abs(mv).toFixed(1)}%`:'held steady';
  return [{peer:'office-bank',t:wk,x:`To the Treasury of ${n.name},

This week the ${nm} ${word}. It ranks ${e.r}${e.r===1?'st':e.r===2?'nd':e.r===3?'rd':'th'} among the currencies of ${REG.the}, with a prestige of ${Math.round(e.p||0)}.

${mv<-0.5?'The markets dislike surprises. Steady budgets and a quiet border would help.':mv>0.5?'The markets like what they see. The bank asks the government not to spoil it.':'A dull week, which is what central banks hope for.'} The full figures are at the Foreign Exchange Bureau.

The Governor of the Central Bank`}];
});
OFFICES['office-gazette']={name:'The Regional Gazette',go:['region','Open the region'],about:'A weekly digest of the region: new nations, alliances, wars and peace.',
  seal:dmSeal('#efe9e0','#3d3427','<path d="M5 5h12v14H5zM8 9h6M8 12h6M8 15h4"/>')};
const GZ={k:'',v:[]};
DM_SOURCES.push((n,now)=>{
  const wk=weekFor(n,now);if(!wk)return [];const k=wk+':'+allNations().length;if(GZ.k===k)return GZ.v;
  const from=wk-7*DAY,nw=[],al=[],war=[],pc=[];
  for(const x of allNations()){if(x.npc)continue;const d=x.n;if(d.founded>=from&&d.founded<wk)nw.push(d.name);
    for(const l of d.log||[]){if(l.t<from)break;if(l.t>=wk)continue;if(l.k==='alfound')al.push(`${d.name} founded ${l.b}`);else if(l.k==='war'&&typeof l.a==='string')war.push(`${d.name} declared war on ${nameOf(l.a)}`);else if(l.k==='peace'&&typeof l.a==='string')pc.push(`${d.name} and ${nameOf(l.a)}`);}}
  const lines=[nw.length?`New nations: ${list(nw.slice(0,12))}${nw.length>12?` and ${nw.length-12} more`:''}.`:'No new nations were founded.',
    al.length?`Alliances: ${list(al.slice(0,6))}.`:'',war.length?`Wars: ${list(war.slice(0,6))}.`:'The region was at peace with itself.',pc.length?`Peace was made between ${list(pc.slice(0,6))}.`:''].filter(Boolean);
  GZ.k=k;GZ.v=[{peer:'office-gazette',t:wk,x:`THE REGIONAL GAZETTE · ${REG.name}
The week to ${fmtDate(wk)}

${lines.join('\n\n')}

Printed for every nation of ${REG.the}. Letters to the editor are not printed, because the editor is not real.`}];
  return GZ.v;
});

/* ── conversations ── */
/* the members and name of a group thread, from its letters (our own copy, and any letter received) */
function dmGroupMeta(id){
  if(LT.groups[id])return LT.groups[id];
  if(/^al:/.test(id)){const A=dmAlliance();if(A&&A.id===id)return {m:A.m,nm:A.nm,al:1};}
  for(const m of (S.nation&&S.nation.dm)||[])if(m.w===id&&m.g)return {m:m.g.m,nm:m.g.nm||''};
  for(const l of LT.list)if(l.g&&l.g.id===id)return {m:l.g.m,nm:l.g.nm||''};
  return {m:[],nm:''};
}
function dmGroupName(id){const g=dmGroupMeta(id),me=myId();if(g.nm)return g.nm;const o=g.m.filter(x=>x!==me).map(x=>nameOf(x));return o.length?list(o.slice(0,3))+(o.length>3?` and ${o.length-3} more`:''):'A group letter';}
nameOf=(f=>function(id){return dmIsGroup(id)?dmGroupName(id):f.apply(this,arguments);})(nameOf);
/* the alliance's own conversation: every player member of the player's alliance */
function dmAlliance(){
  const me=myId(),A=me&&allianceOf(me);if(!A||A.npc)return null;
  const m=A.members.filter(id=>!NPC_SET.has(id)&&findNation(id));if(!m.includes(me)||m.length<2)return null;
  return {id:'al:'+String(A.srv?A.id:A.founder).slice(0,40)+'-'+(hash(String(A.name))%1e8).toString(36),m:m.slice(0,DM_GROUP_MAX+1),nm:String(A.name).slice(0,60)};
}
function dmGroupId(ids){return 'gr:'+(hash([...new Set(ids)].sort().join('|'))>>>0).toString(36)+'-'+ids.length;}
function dmThreads(now){
  const me=myId(),n=S.nation,x=dmx(n),bl=new Set(x.bl||[]),del=x.del||{},th=new Map(),seen=new Set();
  const add=(peer,m)=>{if(bl.has(peer)||bl.has(m.from)||(del[peer]&&m.t<=del[peer])||(isOffice(peer)&&dmOff(peer)))return;const key=peer+'|'+m.from+'|'+m.t;if(seen.has(key))return;seen.add(key);let a=th.get(peer);if(!a)th.set(peer,a=[]);a.push(m);};
  for(const m of (n&&n.dm)||[]){if(m.i){if(m.t<=now)add(m.w,{from:m.w,t:m.t,x:m.x,sub:m.sub,img:m.img,mine:false,k:m.k,a:m.a,npc:1});}
    else add(m.w,{from:me,t:m.t,x:m.x,sub:m.sub,img:m.img,mine:true,q:!!m.q,b:!!m.b,h:m.h||'',k:m.k,r:m.r,a:m.a,to:m.to,qd:m.qd});}
  /* letters to this nation: as letters/ documents, and any still in a sender's shared record (an older game's) */
  const here=new Set();
  for(const y of allNations()){if(y.npc||y.me)continue;here.add(y.id);for(const m of y.n.dm||[])if(m.w===me&&!m.i)add(y.id,{from:y.id,t:m.t,x:m.x,sub:m.sub,img:m.img,mine:false});}
  ltStart();
  const cut=x.cut||{};
  for(const l of LT.list){if(bl.has(l.by))continue;const npc=!l.g&&NPC_SET.has(l.by)&&!!findNation(l.by);if(!here.has(l.by)&&!npc){if(/^npc-/.test(l.by)||S.mod&&S.mod[l.by]&&S.mod[l.by].hidden)continue;xnLoad(l.by);}const peer=l.g?l.g.id:l.by;if(!l.g&&cut[peer]&&l.t<cut[peer])continue;
    if(l.g&&!LT.groups[peer])LT.groups[peer]={m:l.g.m,nm:l.g.nm||''};
    add(peer,{from:l.by,t:l.t,x:l.x,sub:l.sub,img:l.img,mine:false,id:l.id,k:l.k,r:l.r,a:l.a});}
  for(const [peer,a] of Object.entries(LT.older))for(const l of a){const mine=l.by===me;add(peer,{from:l.by,t:l.t,x:l.x,sub:l.sub,img:l.img,mine,id:l.id,k:l.k,r:l.r,a:l.a});}
  if(n)for(const src of DM_SOURCES){let a=[];try{a=src(n,now)||[];}catch(e){}for(const m of a)if(isOffice(m.peer)&&m.t<=now)add(m.peer,{from:m.peer,t:m.t,x:m.x,mine:false,...(m.bug?{bug:m.bug}:{})});}
  for(const a of th.values())a.sort((p,q)=>p.t-q.t);
  return th;
}
function dmUnreadIn(peer,a,seen){return a.filter(m=>!m.mine&&m.t>(seen[peer]||0)).length||((dmx(S.nation).ur||{})[peer]?1:0);}
/* a conversation the list can show: a nation it can find (here, or a far one once loaded), an office or a group */
function dmListed(id){return !!(dmFind(id)||isOffice(id)||dmIsGroup(id));}
/* the letters the badges count (Messages, the tab's title, What's waiting): only those the list shows and opening clears.
   Not a muted conversation; not one archived unread, which comes back with its next letter; and not one with a nation
   the game cannot find (deleted since, or a computer nation of a region left behind), which has no row to open. The
   owner, 6 December 2026: "it shows I have an unread message but I do not, all is read" */
function dmUnread(now){const th=dmThreads(now),seen=(S.nation&&S.nation.seenDm)||{};let c=0;for(const [peer,a] of th)if(!dmMuted(peer)&&!dmArchived(peer,a)&&dmListed(peer))c+=dmUnreadIn(peer,a,seen);return c;}
function dmPending(peer,now){return ((S.nation&&S.nation.dm)||[]).some(m=>m.i&&m.w===peer&&m.t>now&&!(m.a&&m.a.k==='idea'));}
function dmArchived(peer,a){const t=(dmx(S.nation).arc||{})[peer];return !!t&&!!a&&a.length>0&&a[a.length-1].t<=t;}
function markThreadRead(peer){
  const now=Date.now(),th=dmThreads(now).get(peer)||[],seen=(S.nation.seenDm||{})[peer]||0;
  if(!th.some(m=>!m.mine&&m.t>seen)&&!(dmx(S.nation).ur||{})[peer])return false;
  const n=clone(S.nation);n.seenDm=Object.assign({},n.seenDm||{},{[peer]:now});if(n.dmx&&n.dmx.ur)delete n.dmx.ur[peer];commit(n);
  /* a read receipt, for a player who writes to us (Settings › Letters) */
  if(dmRR()&&!dmIsGroup(peer)&&!isOffice(peer)&&!NPC_SET.has(peer)&&S.mode==='world'){const last=th.filter(m=>!m.mine).slice(-1)[0];if(last)ltApi().then(api=>{if(api&&typeof api.markSeen==='function')api.markSeen(peer,last.t);}).catch(()=>{});}
  return true;
}
/* the half-written letter of each conversation stays with it (and in this browser) */
const DMD_KEY=()=>'edictum.dm.drafts.'+(S.uid||'local');
function dmDrafts(){if(!S.dmDrafts){try{const o=JSON.parse(localStorage.getItem(DMD_KEY())||'null');S.dmDrafts=o&&typeof o==='object'?o:{};}catch(e){S.dmDrafts={};}}return S.dmDrafts;}
function dmDraftKeep(){const p=S.msgPeer;if(!p)return;const d=dmDrafts(),c=S.dmCompose||{};
  if((S.msgDraft||'').trim()||c.k||c.a||c.r||c.sub||c.img)d[p]={x:S.msgDraft||'',k:c.k||'',a:c.a||null,r:c.r||null,sub:c.sub||'',img:c.img||'',t:Date.now()};else delete d[p];
  try{localStorage.setItem(DMD_KEY(),JSON.stringify(Object.fromEntries(Object.entries(d).sort((a,b)=>b[1].t-a[1].t).slice(0,40))));}catch(e){}}
function dmSetPeer(id){
  if(S.msgPeer===id)return;dmDraftKeep();
  S.msgPeer=id||null;S.msgErr='';S.dmMenu=null;S.dmConfirm=null;S.dmGroupPick=false;
  const d=id?dmDrafts()[id]:null;S.msgDraft=d?d.x:'';S.dmCompose=d?{k:d.k||'',a:d.a||null,r:d.r||null,sub:d.sub||'',img:dmImageOK(d.img)?d.img:''}:{};
}
/* which members a group letter goes to now: the group's latest members, players only, not us */
function dmGroupTo(id){const me=myId(),g=dmGroupMeta(id);return g.m.filter(x=>x!==me&&!NPC_SET.has(x)&&(dmFind(x)||S.mode==='world'&&!XNX.has(x))&&!dmBlocked(x));}
function dmNoteText(k,peer){const n=S.nation,t=DM_NOTES[k];return t?t[1].replace('{ME}',n.name).replace('{THEM}',dmIsGroup(peer)?'its friends':nameOf(peer)):'';}
function sendDm(){
  const peer=S.msgPeer,x=String(S.msgDraft||'').trim().replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').slice(0,DM_MAX),c=S.dmCompose||{};
  const grp=dmIsGroup(peer);
  if(!peer||(!grp&&!dmFind(peer))){S.msgErr='Choose who to write to.';render();return;}
  if(isOffice(peer))return;
  if(!x&&!dmImageOK(c.img)){S.msgErr='Write something or attach an image first.';render();return;}
  if(dmImageOK(c.img)&&(S.nation.dm||[]).filter(m=>m.q).reduce((n,m)=>n+String(m.img||'').length,0)+c.img.length>128000){S.msgErr='Too many images are waiting to be delivered. Try again when your queued letters have been sent.';render();return;}
  if(!grp&&dmBlocked(peer)){S.msgErr=`You have blocked ${nameOf(peer)}. Unblock it to write.`;render();return;}
  const now=Date.now(),npc=NPC_SET.has(peer),player=!npc&&S.mode==='world',me=myId();
  const m={w:peer,t:now,x};if(c.sub&&c.sub.trim())m.sub=c.sub.trim().slice(0,100);if(dmImageOK(c.img))m.img=c.img;if(c.k&&DM_NOTES[c.k])m.k=c.k;if(c.r&&Number.isSafeInteger(c.r.t))m.r={t:c.r.t,x:String(c.r.x||'').slice(0,160),...(c.r.m?{m:1}:{})};if(c.a&&DM_ATT[c.a.k]&&c.a.k!=='idea')m.a=c.a;
  if(grp){const to=dmGroupTo(peer),g=dmGroupMeta(peer);if(!to.length){S.msgErr='Nobody in this conversation can receive letters just now.';render();return;}
    m.to=to;m.g={id:peer,m:[...new Set([me,...g.m.filter(id=>id===me||to.includes(id))])].slice(0,DM_GROUP_MAX+1),...(g.nm?{nm:g.nm}:{})};if(S.mode==='world')m.q=1;}
  else if(player)m.q=1;
  /* what an attachment promises happens with the letter (each commits on its own): the peace offered, the invitation sent */
  if(m.a&&!grp){if(m.a.k==='peace'){const w=warWith(peer);if(w.war&&!w.iOffered)offerPeace(peer,'keep');}else if(m.a.k==='ally'){const A=allianceOf(me);if(A&&!A.npc&&alMay(A,me,'gate')&&!A.members.includes(peer))inviteAllyBase(peer);}}
  const n=clone(S.nation);
  n.dm=(n.dm||[]).concat(m);
  if(npc){const R=npcReply(peer,x,now,m.k,m.a);n.dm.push({w:peer,t:now+30000+hash(x+':'+now)%60000,x:R.x,i:1,...(R.a?{a:R.a}:{})});}
  dmTrim(n);n.seenDm=Object.assign({},n.seenDm||{},{[peer]:now});
  if(n.dmx&&n.dmx.arc&&n.dmx.arc[peer]){delete n.dmx.arc[peer];}
  S.msgDraft='';S.dmCompose={};S.msgErr='';const d=dmDrafts();delete d[peer];dmDraftKeep();
  commit(n);render();if(m.q)setTimeout(dmFlush,0);
  const ta=document.getElementById('dm-text');if(ta)ta.focus();
}
/* settings that apply at once, kept in the record (dmx) */
function dmSet(fn,again){const n=clone(S.nation),x=n.dmx||(n.dmx={});fn(x,n);const c=dmxClean(x);if(c)n.dmx=c;else delete n.dmx;commit(n);if(again!==false)render();}
function dmToggle(k,id,on){dmSet(x=>{const m=x[k]||(x[k]={});if(on)m[id]=k==='arc'||k==='del'?Date.now():1;else delete m[id];});}
function dmBlock(id,on){
  if(!dmUid(id)||id===myId())return;
  dmSet(x=>{const b=new Set(x.bl||[]);if(on)b.add(id);else b.delete(id);x.bl=[...b];});
  if(S.mode==='world'&&!NPC_SET.has(id))ltApi().then(api=>api&&typeof api.block==='function'&&api.block(id,on)).then(r=>{if(r==='no')toast('The block could not be saved on the server just now. Try again in a moment.');}).catch(()=>{});
  toast(on?`${nameOf(id)} is blocked. Its letters and its lines in the region chat no longer reach you.`:`${nameOf(id)} is unblocked.`);
}
/* delete a conversation for us: our copy, the letters to us on the server, and anything older than now */
function dmDelete(peer){
  const me=myId(),ids=LT.list.filter(l=>(l.g?l.g.id:l.by)===peer).map(l=>l.id).concat((LT.older[peer]||[]).filter(l=>l.by!==me).map(l=>l.id));
  dmSet((x,n)=>{const d=x.del||(x.del={});d[peer]=Date.now();n.dm=(n.dm||[]).filter(m=>m.w!==peer||m.q);if(x.pin)delete x.pin[peer];if(x.arc)delete x.arc[peer];if(x.lb)delete x.lb[peer];if(x.pl)delete x.pl[peer];},false);
  ltForget(l=>(l.g?l.g.id:l.by)===peer);delete LT.older[peer];
  if(ids.length&&S.mode==='world')ltApi().then(api=>api&&typeof api.remove==='function'&&api.remove(ids)).catch(()=>{});
  const d=dmDrafts();delete d[peer];S.msgPeer=null;S.msgDraft='';S.dmCompose={};S.dmConfirm=null;dmDraftKeep();render();toast('The conversation is deleted.');
}
/* earlier letters of a conversation with a player, from the server */
function dmOlder(peer){
  const th=dmThreads(Date.now()).get(peer)||[],shown=DM_SHOW*((LT.more[peer]||0)+1);
  LT.more[peer]=(LT.more[peer]||0)+1;
  if(th.length>shown||dmIsGroup(peer)||NPC_SET.has(peer)||isOffice(peer)||S.mode!=='world'){render();return;}
  const before=th.length?th[0].t:Date.now();
  S.dmBusy=true;render();
  ltApi().then(api=>api&&typeof api.older==='function'?api.older(peer,before,30):[]).then(list=>{
    /* both ways between the two of them; a group letter belongs to its group's conversation instead */
    const a=LT.older[peer]||[],have=new Set(a.map(l=>l.id));for(const l of list||[])if(!l.g&&!have.has(l.id))a.push(l);LT.older[peer]=a;if(!(list||[]).length)LT.olderEnd[peer]=true;
  }).catch(()=>{toast('Earlier letters could not be fetched just now.');}).finally(()=>{S.dmBusy=false;if(S.view==='messages')render();});
}

/* ── an attachment, drawn from what is public now: a card, with the buttons of the page it belongs to ── */
function dmAttCard(a,from,mine,peer){
  if(!a||!DM_ATT[a.k])return '';
  const me=myId(),box=(t,body,acts)=>`<div class="dm-att-c"><p class="dm-att-k">${esc(DM_ATT[a.k])}</p><p class="dm-att-t">${t}</p>${body?`<p class="hint">${body}</p>`:''}${acts?`<div class="row">${acts}</div>`:''}</div>`;
  const amt=p=>Array.isArray(p)?`${fmt0(p[1])} ${esc(p[0])}`:'';
  if(a.k==='deal'){const E=economy(),p=E.pending.find(d=>d.id===a.id),act=E.active.find(d=>d.id===a.id);
    if(act)return box('Agreed','This deal is running.',`<button type="button" class="btn ghost small" data-act="go" data-v="trade" data-t="deals">Open Trade</button>`);
    if(!p)return box('No longer open','The offer was withdrawn or has ended.','');
    if(p.to===me)return box(`You give ${amt(p.r)} and receive ${amt(p.g)}`,p.declined?'You declined this offer.':'',p.declined?'':`<button type="button" class="btn small" data-act="tr-accept" data-id="${esc(p.id)}">Accept</button><button type="button" class="btn ghost small" data-act="tr-decline" data-id="${esc(p.id)}">Decline</button>`);
    return box(`${esc(nameOf(p.from))} gives ${amt(p.g)} for ${amt(p.r)}`,p.declined?'Declined.':'Waiting for an answer.','');}
  if(a.k==='idea'){const id=a.id||from,I=npcIdeaNow(id,a),T=(g,r)=>`They give ${fmtAmt(g[1])} ${esc(resName(g[0]))} a day for ${fmtAmt(r[1])} of your ${esc(resName(r[0]))}`,
      B=(g,r,lbl,sign)=>`<button type="button" class="btn${sign?'':' ghost'} small" data-act="${sign?'dm-idea-sign':'dm-idea'}" data-id="${esc(id)}" data-g="${esc(g[0])}" data-ga="${g[1]}" data-r="${esc(r[0])}" data-ra="${r[1]}">${lbl}</button>`,
      full=' Every deal slot of yours is taken: end a deal, or rent a slot, to sign it.';
    if(I.st==='run')return box('Agreed',`A deal with ${esc(nameOf(id))} for these goods is running.`,`<button type="button" class="btn ghost small" data-act="go" data-v="trade" data-t="deals">Open Trade</button>`);
    if(I.st==='ok')return box(T(a.g,a.r),'Their Board of Trade would sign this today.'+(I.full?full:''),(I.full?'':B(a.g,a.r,'Sign the deal',1))+B(a.g,a.r,'Change it on the Trade page'));
    if(I.st==='new')return box(T(I.g,I.r),`The terms in the letter no longer work. ${esc(I.why)} These would.`+(I.full?full:''),(I.full?'':B(I.g,I.r,'Sign the deal',1))+B(I.g,I.r,'Change it on the Trade page'));
    return box(T(a.g,a.r),`No longer possible. ${esc(I.why)}`,B(a.g,a.r,'Open on the Trade page'));}
  if(a.k==='peace'){const other=mine?peer:from,w=warWith(other);
    if(!w.war)return box('Peace holds','There is no war between you now.','');
    const by=w.ends?`It takes effect by itself at ${peaceWhen(w.ends)}.`:'';
    if(!mine&&w.theyOffered&&!w.iOffered)return box(`${esc(nameOf(other))} offers peace on current lines`,by+peaceOpen(other,w),`<button type="button" class="btn small" data-act="peace" data-id="${esc(other)}" data-terms="keep">Accept peace</button>`);
    return box(mine?'You offered peace on current lines':'Peace was offered',w.iOffered&&!w.theyOffered?('Waiting for an answer. '+by).trim():'','');}
  if(a.k==='ally'){const A=politics().al.get(a.id);if(!A)return box('An alliance that no longer exists','','');
    if(A.members.includes(me))return box(`${esc(A.name)}`,mine?'Your alliance.':'You are a member.','');
    if(A.invited.includes(me))return box(`Join ${esc(A.name)}`,`${A.members.length} ${A.members.length===1?'member':'members'}.`,`<button type="button" class="btn small" data-act="al-join" data-id="${esc(a.id)}">Join</button><button type="button" class="btn ghost small" data-act="go" data-v="diplomacy">Diplomacy</button>`);
    return box(`An invitation to ${esc(A.name)}`,mine?'Sent with this letter.':'No longer open.','');}
  if(a.k==='city')return box(esc(a.nm||'A city'),`A city of ${esc(nameOf(from))}.`,Number.isSafeInteger(a.c)&&!dmFar(from)?`<button type="button" class="btn ghost small" data-act="dm-city" data-c="${a.c}">Show on the map</button>`:'');
  if(a.k==='ach'){const A=ACH_BY_ID[a.id];return A?box(esc(A.n),`An achievement of ${esc(nameOf(from))}.`,dmFar(from)?'':`<button type="button" class="btn ghost small" data-act="ach-visit" data-id="${esc(from)}">Their achievements</button>`):'';}
  return '';
}
/* what can be attached in this conversation, now */
function dmAttOptions(peer){
  const me=myId(),n=S.nation,out=[],grp=dmIsGroup(peer),npc=NPC_SET.has(peer);
  /* an offer, a peace and an alliance are between nations of one region */
  if(!grp&&!npc&&!dmFar(peer)){const E=economy();for(const p of E.pending.filter(d=>d.from===me&&d.to===peer&&!d.declined).slice(0,4))out.push([{k:'deal',id:p.id},`Your trade offer: ${fmt0(p.g[1])} ${p.g[0]} for ${fmt0(p.r[1])} ${p.r[0]}`]);}
  if(!grp&&!dmFar(peer)){const w=warWith(peer);if(w.war&&w.direct)out.push([{k:'peace'},'Offer peace on current lines']);
    const A=allianceOf(me);if(A&&!A.npc&&alMay(A,me,'gate')&&!A.members.includes(peer)&&!w.war)out.push([{k:'ally',id:A.srv?A.id:me},`Invite them to ${A.name}`]);}
  for(const c of (n.cities||[]).slice(0,6))if(Number.isSafeInteger(c.c))out.push([{k:'city',c:c.c,nm:String(c.nm||'A city').slice(0,80)},`The city of ${c.nm||'your capital'}`]);
  const ach=achEarnedIds(n).sort((a,b)=>num0(n.ach[b])-num0(n.ach[a])).slice(0,5);for(const id of ach)out.push([{k:'ach',id},`Achievement: ${ACH_BY_ID[id].n}`]);
  return out;
}
/* a conversation's labels, and the marks that show them */
const dmLabels=id=>String((dmx(S.nation).lb||{})[id]||'');
const dmLabelName=k=>(dmAllLabels().find(l=>l[0]===k)||[k,k])[1];
function dmLabel(id,k){dmSet(x=>{const m=x.lb||(x.lb={}),cur=String(m[id]||'');m[id]=cur.includes(k)?cur.replace(k,''):cur+k;if(!m[id])delete m[id];});}
function dmLabelDots(id){const c=dmLabels(id);if(!c)return '';const names=[...c].map(dmLabelName);
  return `<span class="dm-lbds" title="${esc(names.join(', '))}">${[...c].map(k=>`<i class="dm-dot ${dmLbCls(k)}" aria-hidden="true"></i>`).join('')}<span class="sr">Labels: ${esc(names.join(', '))}</span></span>`;}
const dmLabelPills=id=>[...dmLabels(id)].map(k=>`<span class="dm-lbp ${dmLbCls(k)}">${esc(dmLabelName(k))}</span>`).join('');
/* a letter's attachment still waiting on someone: a trade offer not yet answered, a war a peace offer could still end,
   an invitation not yet taken up. A city or an achievement always counts */
function dmAttOpen(a,m,peer,E){
  if(!a)return false;const me=myId();
  if(a.k==='deal'){const p=(E||economy()).pending.find(d=>d.id===a.id);return !!p&&!p.declined;}
  if(a.k==='peace'){try{return !!warWith(m.mine?peer:m.from).war;}catch(e){return false;}}
  if(a.k==='ally'){const A=politics().al.get(a.id);if(!A)return false;return m.mine?!A.members.includes(peer):!A.members.includes(me)&&A.invited.includes(me);}
  return a.k==='city'||a.k==='ach';
}

/* ── the page ── */
const dmDayLabel=t=>{const d=new Date(t),s=new Date();s.setHours(0,0,0,0);const y=new Date(s.getTime()-DAY);return t>=s.getTime()?'Today':t>=y.getTime()?'Yesterday':fmtDate(t);};
const dmClock=t=>{try{return new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}};
/* the founder's brass dot beside a correspondent's name, as on their page (only what the server vouches for) */
function dmFounder(id){try{if(isOffice(id)||dmIsGroup(id))return '';const x=findNation(id);return chatDelegateBadge(id)+(x&&typeof shopBadge==='function'?shopBadge(x.n,1):'');}catch(e){return '';}}
function dmFace(id){if(isOffice(id))return OFFICES[id].seal;if(dmIsGroup(id))return `<span class="dm-grp" aria-hidden="true">${/^al:/.test(id)?'⚑':(dmGroupMeta(id).m.length||'·')}</span>`;const x=dmFind(id);return x?x.far?`<span class="dm-grp" aria-hidden="true">${esc([...x.n.name][0]||'?')}</span>`:flagSVG(x.n.flag,'Flag of '+x.n.name):'';}
const dmKind=id=>isOffice(id)?'offices':dmIsGroup(id)?'groups':NPC_SET.has(id)?'computer':'players';
/* the sender's stationery (Customise › Stationery): paper, a wax seal, a signature; anyone else's only if they hold it */
function dmPaper(id){const x=dmFind(id);if(!x||x.npc||x.far)return {lp:'',ls:'',lg:'',lm:''};try{const c=cz(x.n);return {lp:c.lp&&c.lp!=='lp-plain'?c.lp:'',ls:c.ls||'',lg:c.lg||'',lm:c.lm||''};}catch(e){return {lp:'',ls:'',lg:'',lm:''};}}
function dmSignN(n,lg){if(!n||!lg)return '';const ld=String(n.leader||''),ru=String(n.ruler||'').trim();
  const who=lg==='lg-title'||!ru?`The ${ld} of ${n.name}`:`${ru}, ${ld} of ${n.name}`;return `<span class="dm-sig${lg==='lg-flourish'?' fl':lg==='lg-script'?' sc':''}">${esc(who)}</span>`;}
function dmWaxN(n,ls){if(!n||!ls)return '';return `<span class="dm-wax ${esc(ls)}" aria-hidden="true">${ls==='ls-arms'?czArmsSVG({...(cz(n).a||czDefaultArms(n)),m:0}):`<i>${esc(String(n.name||'?').charAt(0))}</i>`}</span>`;}
function dmSign(id,lg){const x=dmFind(id);return x?dmSignN(x.n,lg):'';}
/* Embassy Stationery's signatures: under the diplomat's closing line, or beside the nation's initials in a ring */
dmSignN=(f=>function(n,lg){
  if(!n||(lg!=='lg-e-regards'&&lg!=='lg-e-monogram'))return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  if(lg==='lg-e-regards')return `<span class="dm-sig hc"><span class="dm-sig-c">I avail myself of this opportunity to renew the assurances of my highest consideration.</span>${who}</span>`;
  const ini=String(n.name||'?').split(/\s+/).filter(w=>w&&!/^(of|the|and|de|la|el|del|von|van)$/i.test(w)).slice(0,3).map(w=>w.charAt(0).toUpperCase()).join('')||'?';
  return `<span class="dm-sig mono"><b class="dm-mono" aria-hidden="true">${esc(ini)}</b><span>${who}</span></span>`;})(dmSignN);
/* a postage stamp in the letter's corner (Embassy Stationery): the flag on a perforated stamp, or the airmail label, cancelled
   with the capital's name and the day the letter was sent */
const DM_PM_MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function dmStampN(n,lm,t){
  if(!n||(lm!=='lm-flag'&&lm!=='lm-avion'))return '';
  const id='dmpm'+(++czSeq),d=new Date(t||Date.now()),day=d.getUTCDate()+' '+DM_PM_MON[d.getUTCMonth()],yr=String(d.getUTCFullYear());
  const cap=String(n.capital||n.name||'').toUpperCase().replace(/\s+/g,' ').trim().slice(0,22);
  const ring=`<svg class="dm-pm-ring" viewBox="0 0 60 60" aria-hidden="true"><defs><path id="${id}" d="M30,30m-20.5,0a20.5,20.5 0 1,1 41,0a20.5,20.5 0 1,1 -41,0"/></defs><g fill="none" stroke="currentColor"><circle cx="30" cy="30" r="27" stroke-width="1.4"/><circle cx="30" cy="30" r="14.5" stroke-width=".9"/></g><text font-family="'IBM Plex Mono',monospace" font-size="6.4" letter-spacing=".6" fill="currentColor"><textPath href="#${id}">${esc(cap)} · ${esc(cap)}</textPath></text><text x="30" y="29" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="6.6" font-weight="600" fill="currentColor">${day}</text><text x="30" y="37" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="5.6" fill="currentColor">${yr}</text><path d="M56,22q4,-3 8,0t8,0t8,0t8,0t8,0M56,30q4,-3 8,0t8,0t8,0t8,0t8,0M56,38q4,-3 8,0t8,0t8,0t8,0t8,0" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>`;
  const st=lm==='lm-avion'?`<span class="dm-pm-lbl">PAR AVION<small>BY AIR MAIL</small></span>`:`<span class="dm-pm-st"><span class="dm-pm-in">${flagSVG(n.flag,'')}<small>POSTAGE</small></span></span>`;
  return `<span class="dm-pm ${lm}" aria-hidden="true">${st}${ring}</span>`;
}
function dmStamp(id,lm,t){const x=dmFind(id);return x?dmStampN(x.n,lm,t):'';}
function dmWax(id,ls){const x=dmFind(id);return x?dmWaxN(x.n,ls):'';}
function messagesView(){
  const n=S.nation,now=Date.now(),th=dmThreads(now),seen=n.seenDm||{},me=myId(),x=dmx(n);
  if(S.msgPeer&&!dmFind(S.msgPeer)&&!isOffice(S.msgPeer)&&!dmIsGroup(S.msgPeer)&&!XNQ.has(S.msgPeer))S.msgPeer=null;
  if(S.view==='messages'&&typeof cuLoad==='function')try{cuLoad();}catch(e){}
  /* the alliance's own conversation is always listed, even before its first letter */
  const al=dmAlliance();if(al&&!th.has(al.id)&&!(x.del&&x.del[al.id]))th.set(al.id,[]);
  const F=S.dmF||'all',q=String(S.dmS||'').trim().toLowerCase(),pin=x.pin||{},LF=dmLbOk(S.dmL)?S.dmL:'',AF=DM_AF.some(o=>o[0]===S.dmA)?S.dmA:'',E=AF==='deal'?economy():null;
  for(const id of th.keys()){xnLoad(id);if(dmIsGroup(id))for(const m of dmGroupMeta(id).m)if(m!==me)xnLoad(m);}
  const peers=[...th.keys()].filter(dmListed).filter(id=>{
    const a=th.get(id),arc=dmArchived(id,a);
    if(LF&&!dmLabels(id).includes(LF))return false;
    if(S.dmP&&!ccdPins(id).length)return false;
    if(AF&&!a.some(m=>m.a&&m.a.k===AF&&dmAttOpen(m.a,m,id,E)))return false;
    if(F==='archived')return arc;if(arc)return false;
    if(F==='unread')return dmUnreadIn(id,a,seen)>0;if(F!=='all'&&dmKind(id)!==F)return false;
    if(q)return nameOf(id).toLowerCase().includes(q)||a.some(m=>(dmPlain(m.x)+' '+(m.sub||'')).toLowerCase().includes(q));return true;
  }).sort((a,b)=>(pin[b]?1:0)-(pin[a]?1:0)||((th.get(b).slice(-1)[0]||{t:0}).t-(th.get(a).slice(-1)[0]||{t:0}).t));
  const others=allNations().filter(y=>!y.me).sort((a,b)=>(a.npc?1:0)-(b.npc?1:0)||a.n.name.localeCompare(b.n.name));
  const peer=S.msgPeer,po=isOffice(peer)?OFFICES[peer]:null,grp=dmIsGroup(peer),px=peer&&!po&&!grp?dmFind(peer):null,all=peer?(th.get(peer)||[]):[];
  const shown=DM_SHOW*((LT.more[peer]||0)+1),thread=all.slice(-shown),hidden=all.length-thread.length;
  const lastMine=[...thread].reverse().find(m=>m.mine&&!m.q),peerSeen=px&&!px.npc&&!grp&&dmRR()?Math.max(num0(LT.seen[peer]),num0(px.n.seenDm&&px.n.seenDm[me])):0;
  const snip=(a)=>{if(!q)return '';const m=[...a].reverse().find(m=>dmPlain(m.x).toLowerCase().includes(q));if(!m)return '';const x=dmPlain(m.x),i=x.toLowerCase().indexOf(q),s=Math.max(0,i-24);return `<span class="dm-hit">${s?'…':''}${esc(x.slice(s,i))}<mark>${esc(x.slice(i,i+q.length))}</mark>${esc(x.slice(i+q.length,i+q.length+40))}</span>`;};
  const conv=peers.map(id=>{const a=th.get(id),last=a[a.length-1],un=dmUnreadIn(id,a,seen),mu=dmMuted(id);
    return `<li><button class="conv${id===peer?' on':''}${un&&!mu?' un':''}" data-act="dm-peer" data-id="${esc(id)}"><span class="mflag">${dmFace(id)}</span><span class="conv-t"><b>${pin[id]?'<span class="dm-pin" title="Pinned">📌</span>':''}${esc(nameOf(id))}${!dmIsGroup(id)&&isStaff(id)?STAFF_PILL:''}${!dmIsGroup(id)?dmFounder(id):''}${mu?'<span class="dm-mu" title="Muted">🔕</span>':''}${dmLabelDots(id)}</b><span>${last?`${last.mine?'You: ':dmIsGroup(id)?esc(nameOf(last.from))+': ':''}${esc(dmPlain(last.x).replace(/\s+/g,' ').slice(0,60))}`:'No letters yet. Write to every member at once.'}</span>${snip(a)}</span><span class="conv-m">${last?rel(last.t):''}${un?`<span class="badge${mu?' quiet':''}" aria-label="${un} unread">${un}</span>`:''}</span></button></li>`;}).join('');
  const pst=!!px&&!px.npc&&isStaff(px.id);
  /* the letters, with a line for each day, and the tools of each letter */
  let day='';
  const bubbles=thread.map(m=>{
    const dl=dmDayLabel(m.t),sep=dl!==day?`<li class="dm-day"><span>${esc(dl)}</span></li>`:'';day=dl;
    const st=!m.mine&&(pst||isStaff(m.from))&&!m.npc,P=m.mine?dmPaper(me):!m.npc&&!isOffice(m.from)?dmPaper(m.from):{lp:'',ls:'',lg:'',lm:''};
    const status=m.b?' · Not delivered: this nation does not accept your letters':m.h==='cap'?` · Waiting for a reply: you have written ${DM_CAP} letters in a row`:m.h==='day'?' · Waits until tomorrow: 150 letters a day':m.q?(Array.isArray(m.to)?` · Delivered to ${(m.qd||[]).length} of ${m.to.length}`:' · Not sent yet'):m===lastMine&&peerSeen>=m.t?' · Seen':'';
    const note=m.k&&DM_NOTES[m.k]?`<p class="dm-note-h">${esc(DM_NOTES[m.k][0])}</p>`:'';
    const quote=m.r?`<blockquote class="dm-q">${esc(dmPlain(m.r.x))}</blockquote>`:'';
    const who=grp&&!m.mine?`<span class="bub-who">${esc(nameOf(m.from))}${dmFounder(m.from)}</span>`:!m.npc&&!isOffice(m.from)?chatDelegateBadge(m.mine?me:m.from):'';
    const tools=po?'':`<span class="bub-tools">${m.q&&m.mine?`<button type="button" class="linkish small" data-act="dm-withdraw" data-t="${m.t}">Withdraw</button>`:`<button type="button" class="linkish small" data-act="dm-reply" data-t="${m.t}" data-from="${esc(m.from)}">Reply</button>`}${!m.mine&&!m.npc&&!isOffice(m.from)&&S.mode==='world'?`<button type="button" class="linkish small" data-act="dm-report" data-t="${m.t}" data-from="${esc(m.from)}">Report</button>`:''}${ccdPinTool(peer,m)}</span>`;
    return `${sep}<li class="bub${m.mine?' mine':''}${st?' staff':''}${P.lp?' '+lpClass(P.lp):''}${m.k?' note':''}${P.lm?' has-pm':''}${ccdPinned(peer,m)?' ccd-pinned':''}"${lpGlyph(P.lp)} data-t="${m.t}">${dmSealSpan(m,P)}${P.lm?dmStamp(m.mine?me:m.from,P.lm,m.t):''}${st?'<span class="bub-staff">Edictum staff</span>':''}${who}<div class="dm-letter-from"><span class="mflag">${dmFace(m.mine?me:m.from)}</span><span>From the office of ${esc(nameOf(m.mine?me:m.from))}</span></div>${m.sub?`<p class="dm-subject">${esc(m.sub)}</p>`:''}${note}${quote}${m.npc||isOffice(m.from)?`<p>${esc(m.x)}</p>${m.bug?`<p class="dm-bug-re"><button type="button" class="btn ghost small" data-act="bg-letter-reply" data-id="${esc(m.bug)}">Reply about this report</button></p>`:''}`:`<div class="dm-x">${scrDmWith(m.mine?me:m.from,()=>dmRich(m.x))}</div>`}${dmImageOK(m.img)?`<a href="${esc(m.img)}" download="letter-image.jpg"><img class="dm-image" src="${esc(m.img)}" alt="Image attached to letter"></a>`:''}${m.a?dmAttCard(m.a,m.from,m.mine,peer):''}${dmSign(m.mine?me:m.from,m.npc?'':P.lg)}${m.npc?'':scrSig(m.mine?me:m.from)}${dmWax(m.mine?me:m.from,P.ls)}<span class="bub-t" title="${esc(dmClock(m.t))}">${rel(m.t)}${status}</span>${tools}</li>`;
  }).join('');
  const more=hidden>0||(px&&!px.npc&&S.mode==='world'&&!LT.olderEnd[peer]&&all.length>=Math.min(DM_SHOW,8))?`<li class="dm-more"><button type="button" class="linkish small" data-act="dm-older"${S.dmBusy?' disabled':''}>${S.dmBusy?'Fetching earlier letters…':'Show earlier letters'}</button></li>`:'';
  /* the conversation's own menu: pin, mute, archive, delete, block */
  const mOpen=S.dmMenu===peer,mBtn=`<button type="button" class="linkish small dm-menu-b" data-act="dm-menu" aria-expanded="${mOpen}" aria-label="Conversation options">Options</button>`;
  const lbHave=peer?dmLabels(peer):'';
  const menu=peer&&!po?`<div class="dm-menu">${mBtn}${mOpen?`<div class="dm-menu-p">
      <div class="dm-menu-lb" role="group" aria-label="Labels"><span class="hint">Labels, only for you</span><div class="dm-menu-lbs">${dmAllLabels().map(([k,l])=>`<button type="button" class="chip-btn dm-lbc ${dmLbCls(k)}${lbHave.includes(k)?' on':''}" data-act="dm-label" data-id="${esc(peer)}" data-v="${k}" aria-pressed="${lbHave.includes(k)}"><i class="dm-dot ${dmLbCls(k)}" aria-hidden="true"></i>${l}</button>`).join('')}</div></div>
      <button type="button" class="linkish small" data-act="dm-unread" data-id="${esc(peer)}">Mark unread</button>
      <button type="button" class="linkish small" data-act="dm-pin" data-id="${esc(peer)}">${pin[peer]?'Unpin':'Pin to the top'}</button>
      <button type="button" class="linkish small" data-act="dm-mute" data-id="${esc(peer)}">${dmMuted(peer)?'Unmute':'Mute: no notices, no badge'}</button>
      <button type="button" class="linkish small" data-act="dm-arc" data-id="${esc(peer)}">${dmArchived(peer,all)?'Move back to the inbox':'Archive'}</button>
      <button type="button" class="linkish small" data-act="dm-del-ask" data-id="${esc(peer)}">Delete conversation</button>
      ${px&&!px.npc?`<button type="button" class="linkish small dm-danger" data-act="dm-block-ask" data-id="${esc(peer)}">Block ${esc(px.n.name)}</button>`:''}</div>`:''}</div>`:po?`<div class="dm-menu">${mBtn}${mOpen?`<div class="dm-menu-p"><button type="button" class="linkish small" data-act="dm-off" data-id="${esc(peer)}">Stop these letters</button><button type="button" class="linkish small" data-act="dm-del-ask" data-id="${esc(peer)}">Delete conversation</button></div>`:''}</div>`:'';
  const confirm=S.dmConfirm&&S.dmConfirm.id===peer?`<div class="dm-confirm" role="alert"><p>${S.dmConfirm.k==='del'?`Delete this conversation? Your copy and the letters you received go. ${grp||isOffice(peer)?'':'Letters you sent stay with the other side.'}`:`Block ${esc(nameOf(peer))}? Its letters, and letters by post about it, no longer reach you, and it is told its letters cannot be delivered. Its lines in the region chat are hidden too. You can unblock it in Settings › Letters.`}</p><div class="row"><button type="button" class="btn small${S.dmConfirm.k==='block'?' danger solid':''}" data-act="${S.dmConfirm.k==='del'?'dm-del':'dm-block'}" data-id="${esc(peer)}">${S.dmConfirm.k==='del'?'Delete':'Block'}</button><button type="button" class="btn ghost small" data-act="dm-confirm-no">Cancel</button></div></div>`:'';
  /* the composer: a formal note, an attachment, the letter it answers */
  const c=S.dmCompose||{},opts=peer&&!po?dmAttOptions(peer):[];
  const unans=px&&!px.npc?(()=>{let k=0;for(let i=all.length-1;i>=0;i--){if(!all[i].mine)break;k++;}return k;})():0;
  const comp=peer&&!po?`<form id="dm-form" class="dm-form" novalidate>
      ${c.r?`<div class="dm-quoting"><blockquote class="dm-q">${esc(dmPlain(c.r.x))}</blockquote><button type="button" class="linkish small" data-act="dm-unquote" aria-label="Stop answering that letter">×</button></div>`:''}
      <div class="dm-tools"><label class="cz-sr" for="dm-kind">Kind of letter</label><select class="input dm-kind" id="dm-kind" data-bind="dmkind"><option value="">A letter</option>${Object.entries(DM_NOTES).map(([k,v])=>`<option value="${k}"${c.k===k?' selected':''}>${esc(v[0])}</option>`).join('')}</select>
        ${opts.length?`<div class="dm-att"><button type="button" class="btn ghost small dm-att-b" data-act="dm-attmenu" aria-expanded="${!!S.dmAttOpen}">Attach</button>${S.dmAttOpen?`<div class="dm-att-p">${opts.map(([a,l],i)=>`<button type="button" class="linkish small" data-act="dm-attach" data-i="${i}">${esc(l)}</button>`).join('')}</div>`:''}</div>`:''}
        ${ccdTplBtn(peer)}${!grp&&px&&!px.npc&&!px.far?`<button type="button" class="linkish small" data-act="go" data-v="trade" data-t="floor" data-dm-trade="${esc(peer)}">Propose a deal</button>`:''}</div>
      ${c.a?`<div class="dm-att-chip"><span>${esc(DM_ATT[c.a.k]||'Attachment')}: ${esc((opts.find(o=>JSON.stringify(o[0])===JSON.stringify(c.a))||[0,c.a.nm||''])[1])}</span><button type="button" class="linkish small" data-act="dm-unattach" aria-label="Remove the attachment">×</button></div>`:''}
      <label class="lbl" for="dm-subject">Subject (optional)</label><input class="input" id="dm-subject" maxlength="100" value="${esc(c.sub||'')}">
      <div class="dm-lblrow"><label class="lbl" for="dm-text">${grp?`Letter to ${esc(nameOf(peer))}`:`Message to ${esc(px.n.name)}`}</label>${dmFmtBar()}</div><textarea class="input" id="dm-text" data-bind="dm" maxlength="${DM_MAX}" rows="4" placeholder="${grp?'Dear friends…':'Your Excellency…'}" aria-describedby="dm-fmt-h">${esc(S.msgDraft||'')}</textarea>${S.msgErr?`<p class="err">${esc(S.msgErr)}</p>`:''}
      <div class="dm-emojis" aria-label="Insert emoji">${['😀','😊','😎','🤔','👏','🙏','🤝','❤️','🎉','🥂','🏆','🌍','🗺️','🕊️','👑','🏛️','📜','⚖️','💰','🚀'].map(e=>`<button type="button" class="btn ghost" data-act="dm-emoji" data-emoji="${e}" aria-label="Insert ${e}">${e}</button>`).join('')}</div><p class="hint">Paste an image into the letter to attach it. Images are reduced to a thumbnail.</p>${dmImageOK(c.img)?`<div class="dm-image-preview"><img class="dm-image" src="${esc(c.img)}" alt="Attached image preview"><button type="button" class="linkish small" data-act="dm-image-remove">Remove image</button></div>`:''}
      <div class="dm-prev bub"${S.dmPrev&&String(S.msgDraft||'').trim()?'':' hidden'} id="dm-prev" aria-live="polite"><p class="dm-prev-h">Preview</p><div class="dm-x">${S.dmPrev?scrDmWith(myId(),()=>dmRich(S.msgDraft||'')):''}</div></div>
      ${unans>=DM_CAP-2&&!isStaff(me)?`<p class="hint dm-warn">${unans>=DM_CAP?`You have written ${DM_CAP} letters in a row. The next waits until ${esc(px.n.name)} answers.`:`You have written ${unans} letters in a row; after ${DM_CAP}, the next waits for an answer.`}</p>`:''}
      <div class="row"><button class="btn" type="submit">Send</button><span class="hint" id="dm-count">${(S.msgDraft||'').length} / ${fmt0(DM_MAX)}</span><span class="hint dm-keys">Ctrl+Enter sends</span><span class="hint dm-fmt-h" id="dm-fmt-h">**bold**, *italic*, [[in your script]], “- ” or “1. ” starts a list</span></div></form>`:'';
  const office=po?`<div class="thread-h"><button class="linkish small dm-back" data-act="dm-back">← All conversations</button><span class="mflag">${po.seal}</span><b>${esc(po.name)}</b><span class="chip">${esc(po.chip||'Office of '+REG.the)}</span>${po.go?`<button class="linkish small" data-act="go" data-v="${po.go[0]}">${esc(po.go[1])}</button>`:''}${menu}</div>${confirm}
      <ol class="bubs" data-stick="dm:${esc(peer)}">${more}${bubbles}</ol><p class="hint dm-note">${esc(po.note||'Offices write to every nation of the region at once, and do not answer letters. Choose which offices write to you in Settings › Letters.')}</p>`:'';
  const gm=grp?dmGroupMeta(peer):null;
  const head=grp?`<div class="thread-h"><button class="linkish small dm-back" data-act="dm-back">← All conversations</button><span class="mflag">${dmFace(peer)}</span><b>${esc(nameOf(peer))}</b><span class="chip">${/^al:/.test(peer)?'Alliance':'Group'}</span>${dmLabelPills(peer)}<span class="hint dm-members">${esc(list(gm.m.filter(id=>id!==me).map(id=>nameOf(id))))} and you</span>${menu}</div>`
    :px?`<div class="thread-h"><button class="linkish small dm-back" data-act="dm-back">← All conversations</button><span class="mflag">${dmFace(peer)}</span><b>${esc(px.n.name)}</b>${chatDelegateBadge(peer)}${px.far?`<span class="chip">${esc(xnRegName(px.id))}</span>`:''}${px.npc?'<span class="chip">Computer-run</span>':''}${pst?STAFF_PILL:''}${dmLabelPills(peer)}<button class="linkish small" data-act="visit" data-id="${esc(px.id)}">View nation</button>${px.npc?'':lookBtn(peer)}${menu}</div>${px.npc?'':lookStrip(peer,px.n.name,all)}`:'';
  const filters=`<div class="dm-filters" role="group" aria-label="Show">${DM_FILTERS.map(([k,l])=>`<button type="button" class="chip-btn${F===k?' on':''}" data-act="dm-filter" data-v="${k}" aria-pressed="${F===k}">${l}</button>`).join('')}</div>`
    +`<div class="dm-lbf"><div class="dm-filters dm-lbs" role="group" aria-label="Labels">${dmAllLabels().map(([k,l])=>{const c=[...th.keys()].filter(id=>dmLabels(id).includes(k)).length;return `<button type="button" class="chip-btn dm-lbc ${dmLbCls(k)}${LF===k?' on':''}" data-act="dm-lfilter" data-v="${k}" aria-pressed="${LF===k}"><i class="dm-dot ${dmLbCls(k)}" aria-hidden="true"></i>${l}${c?`<span class="dm-lbn">${c}</span>`:''}</button>`;}).join('')}${ccdLbTools(th)}</div>${ccdLbPanel()}`
    +`<label class="dm-af"><span class="hint">With</span><select class="input" id="dm-af" aria-label="Show the conversations whose letters carry">${DM_AF.map(([k,l])=>`<option value="${k}"${AF===k?' selected':''}>${l}</option>`).join('')}</select></label></div>`;
  const pick=S.dmGroupPick?`<div class="dm-gpick"><p class="lbl">A letter to several nations (up to ${DM_GROUP_MAX})</p><input class="input" id="dm-gname" maxlength="60" placeholder="A name for the conversation (optional)" value="${esc(S.dmGName||'')}" data-bind="dmgname"><div class="dm-gl">${others.filter(y=>!y.npc&&!dmBlocked(y.id)).concat(dmFarList()).map(y=>`<label><input type="checkbox" data-act="dm-gsel" value="${esc(y.id)}"${(S.dmGSel||[]).includes(y.id)?' checked':''}> ${esc(y.n.name)}${y.far?` <span class="hint">· ${esc(xnRegName(y.id))}</span>`:''}</label>`).join('')||'<p class="hint">No other player nations in the region yet.</p>'}</div><p class="hint">A nation of another region is here once you have found it under “New letter to”, or it has written to you.</p><div class="row"><button type="button" class="btn small" data-act="dm-gstart"${(S.dmGSel||[]).length<2?' disabled':''}>Start writing</button><button type="button" class="btn ghost small" data-act="dm-gcancel">Cancel</button></div></div>`:'';
  return `<header class="vh dm-head"><div><p class="eyebrow">Diplomatic bag</p><h1>Messages</h1><p>Write to any player, in any region, and to the computer-run nations of ${REGION}. Letters to players arrive at once; computer-run nations answer within a minute or two, and sometimes write first.</p></div>
    <div class="dm-head-b"><button type="button" class="btn ghost small" data-act="go" data-v="settings" data-sg-tab="letters">Settings</button><button type="button" class="btn ghost small" data-act="dm-cz">Customise</button></div></header>
  <div class="msg-layout${peer?' in-thread':''}">
    <aside class="convs">${dmPickHTML()}
      ${S.mode==='world'?`<button type="button" class="linkish small dm-gnew" data-act="dm-gpick">${S.dmGroupPick?'':'Write to several nations at once'}</button>`:''}${pick}
      <input type="search" class="input dm-s" id="dm-s" placeholder="Search letters…" aria-label="Search your letters" autocomplete="off" value="${esc(S.dmS||'')}">${filters}
      ${peers.length?`<ul class="conv-list">${conv}</ul>`:`<p class="hint" style="margin-top:14px">${q?'No letters match.':LF||AF?`No conversation ${LF?`labelled ${esc(dmLabelName(LF))}`:''}${LF&&AF?' and ':''}${AF?`with ${esc(DM_AF.find(o=>o[0]===AF)[1].toLowerCase())}`:''}${F!=='all'?' here':''}.${LF||AF?` <button type="button" class="linkish small" data-act="dm-fclear">Show all</button>`:''}`:F==='all'?'No conversations yet.':F==='archived'?'Nothing archived.':'None here.'}</p>`}</aside>
    <section class="thread">${office||(head?`${head}${confirm}
      ${pst?`<p class="staff-note">${esc(px.n.name)} is played by a member of the Edictum team, so its messages come from the game’s staff.</p>`:''}${ccdPinStrip(peer,all)}<ol class="bubs" data-stick="dm:${esc(peer)}">${more}${bubbles||`<li class="hint">${grp?'No letters yet. What you write here goes to every member.':'No messages yet. Say hello.'}</li>`}${dmPending(peer,now)?`<li class="bub typing"><p>${esc(nameOf(peer))} is drafting a reply…</p></li>`:''}</ol>
      ${dmBlocked(peer)?`<p class="hint">You have blocked ${esc(nameOf(peer))}. <button type="button" class="linkish small" data-act="dm-block" data-id="${esc(peer)}" data-off="1">Unblock</button></p>`:comp}`:`<div class="empty"><p class="empty-h">No conversation open</p><p>Pick a conversation, or choose a nation to write to.</p>${dmSuggestHTML(others)}</div>`)}
      ${po?'':'<p class="hint dm-note">Letters are private: only you, the nations you write to and the game’s team can read them. Letters are kept for a year.</p>'}</section>
  </div>`;
}
/* the page's own controls */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='dm-cz'){czSecSet('l');go('customise');return;}
  if(!/^dm-/.test(a))return;
  if(a==='dm-filter'){S.dmF=el.dataset.v;render();}
  else if(a==='dm-lfilter'){S.dmL=S.dmL===el.dataset.v?'':el.dataset.v;render();const b=document.querySelector(`[data-act="dm-lfilter"][data-v="${CSS.escape(el.dataset.v)}"]`);if(b)b.focus({preventScroll:true});}
  else if(a==='dm-fclear'){S.dmL='';S.dmA='';S.dmP=false;render();}
  else if(a==='dm-label'){const k=el.dataset.v;if(!dmLbOk(k))return;dmLabel(id,k);const b=document.querySelector(`[data-act="dm-label"][data-v="${CSS.escape(k)}"]`);if(b)b.focus({preventScroll:true});}
  else if(a==='dm-fmt'){const ta=document.getElementById('dm-text');if(ta)dmFmtApply(ta,el.dataset.k);}
  else if(a==='dm-prev'){S.dmPrev=!S.dmPrev;el.setAttribute('aria-pressed',String(S.dmPrev));dmPrevPaint();}
  else if(a==='dm-menu'){S.dmMenu=S.dmMenu===S.msgPeer?null:S.msgPeer;S.dmAttOpen=false;render();const b=document.querySelector('.dm-menu-p button');if(b)b.focus();}
  else if(a==='dm-attmenu'){S.dmAttOpen=!S.dmAttOpen;S.dmMenu=null;render();const b=document.querySelector('.dm-att-p button');if(b)b.focus();}
  else if(a==='dm-unread'){S.dmMenu=null;dmToggle('ur',id,true);dmSetPeer(null);render();}
  else if(a==='dm-image-remove'){delete S.dmCompose.img;dmDraftKeep();render();}
  else if(a==='dm-emoji'){const ta=document.getElementById('dm-text');if(ta){const pos=ta.selectionStart,emoji=el.dataset.emoji;ta.setRangeText(emoji,pos,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus();}}
  else if(a==='dm-pin'){S.dmMenu=null;dmToggle('pin',id,!(dmx(S.nation).pin||{})[id]);}
  else if(a==='dm-mute'){S.dmMenu=null;const on=!dmMuted(id);dmToggle('mu',id,on);toast(on?'Muted: no notices or badge for this conversation.':'Unmuted.');}
  else if(a==='dm-arc'){S.dmMenu=null;const arc=dmArchived(id,dmThreads(Date.now()).get(id));dmToggle('arc',id,!arc);if(!arc){S.msgPeer=null;render();}}
  else if(a==='dm-off'){S.dmMenu=null;dmToggle('off',id,true);S.msgPeer=null;render();toast(`${OFFICES[id]?OFFICES[id].name:'This office'} will not write to you any more. Switch it back on in Settings › Letters.`);}
  else if(a==='dm-del-ask'){S.dmConfirm={k:'del',id};S.dmMenu=null;render();}
  else if(a==='dm-block-ask'){S.dmConfirm={k:'block',id};S.dmMenu=null;render();}
  else if(a==='dm-confirm-no'){S.dmConfirm=null;render();}
  else if(a==='dm-del')dmDelete(id);
  else if(a==='dm-block'){S.dmConfirm=null;dmBlock(id,!el.dataset.off);if(!el.dataset.off&&S.msgPeer===id)S.msgPeer=null;render();}
  else if(a==='dm-older')dmOlder(S.msgPeer);
  else if(a==='dm-reply'){const m=(dmThreads(Date.now()).get(S.msgPeer)||[]).find(x=>String(x.t)===el.dataset.t&&x.from===el.dataset.from);if(!m)return;
    S.dmCompose={...(S.dmCompose||{}),r:{t:m.t,x:dmPlain(m.x).slice(0,160),...(m.mine?{m:1}:{})}};dmDraftKeep();render();const ta=document.getElementById('dm-text');if(ta)ta.focus();}
  else if(a==='dm-unquote'){const c={...(S.dmCompose||{})};delete c.r;S.dmCompose=c;dmDraftKeep();render();}
  else if(a==='dm-attach'){const o=dmAttOptions(S.msgPeer)[+el.dataset.i];if(!o)return;S.dmCompose={...(S.dmCompose||{}),a:o[0]};S.dmAttOpen=false;dmDraftKeep();render();}
  else if(a==='dm-unattach'){const c={...(S.dmCompose||{})};delete c.a;S.dmCompose=c;dmDraftKeep();render();}
  else if(a==='dm-withdraw'){const t=+el.dataset.t,n=clone(S.nation);n.dm=(n.dm||[]).filter(m=>!(m.q&&!m.i&&m.t===t&&m.w===S.msgPeer));commit(n);render();toast('The letter is withdrawn.');}
  else if(a==='dm-report'){const m=(dmThreads(Date.now()).get(S.msgPeer)||[]).find(x=>String(x.t)===el.dataset.t&&x.from===el.dataset.from);if(!m)return;
    const api=window.claude&&typeof window.claude.use==='function'?window.claude.use('report'):null;const go2=r=>{if(r&&typeof r.open==='function')r.open({kind:'letter',target:m.from,post:m.from+'~'+myId()+'~'+m.t,reg:REG.id,name:nameOf(m.from),x:m.x});else toast('Reporting needs a connection to the region.');};
    Promise.resolve(api).then(go2).catch(()=>{});}
  else if(a==='dm-city'){const c=+el.dataset.c;if(!Number.isSafeInteger(c))return;centerMain(c,NEAR_Z+1);S.mapSel=null;S.mapCell=c;S.mapTarget=null;go('map');}
  else if(a==='dm-idea'){const R=k=>RES.includes(k)?k:RES[0];S.trade={...(S.trade||{}),w:id,gr:R(el.dataset.r),ga:+el.dataset.ra||1,rr:R(el.dataset.g),ra:+el.dataset.ga||1,counter:'',air:'',touched:true};S.tradeMsg='';TRV.want='floor';go('trade');}
  else if(a==='dm-idea-sign'){const R=k=>RES.includes(k)?k:RES[0],g=[R(el.dataset.r),roundAmt(el.dataset.ra)],r=[R(el.dataset.g),roundAmt(el.dataset.ga)];
    const v=NPC_SET.has(id)?npcVerdict(id,g,r):{ok:false,why:'Only a computer nation’s terms can be signed from a letter.'};
    if(!v.ok){toast(v.why);render();return;}
    if(dealSlots()>=maxDeals()){toast(`You already have ${maxDeals()} deals and offers. End one before signing another.`);return;}
    S.trade={...(S.trade||{}),w:id,gr:g[0],ga:g[1],rr:r[0],ra:r[1],counter:'',air:'',touched:true};proposeDeal();}
  else if(a==='dm-gpick'){S.dmGroupPick=true;S.dmGSel=[];S.dmGName='';render();}
  else if(a==='dm-gcancel'){S.dmGroupPick=false;render();}
  else if(a==='dm-gstart'){const sel=(S.dmGSel||[]).filter(x=>dmFind(x)).slice(0,DM_GROUP_MAX);if(sel.length<2)return;const me=myId(),m=[me,...sel],gid=dmGroupId(m);
    LT.groups[gid]={m,nm:String(S.dmGName||'').trim().slice(0,60)};S.dmGroupPick=false;S.dmF='all';dmSetPeer(gid);render();const ta=document.getElementById('dm-text');if(ta)ta.focus();}
});
document.addEventListener('change',e=>{const t=e.target;if(!t||!S.nation)return;
  if(t.dataset&&t.dataset.act==='dm-gsel'){const s=new Set(S.dmGSel||[]);if(t.checked&&s.size<DM_GROUP_MAX)s.add(t.value);else s.delete(t.value);S.dmGSel=[...s];render();}
  else if(t.id==='dm-af'){S.dmA=DM_AF.some(o=>o[0]===t.value)?t.value:'';render();const f=document.getElementById('dm-af');if(f)f.focus({preventScroll:true});}
  else if(t.id==='dm-kind'){const k=DM_NOTES[t.value]?t.value:'';S.dmCompose={...(S.dmCompose||{}),k};if(k&&!String(S.msgDraft||'').trim())S.msgDraft=dmNoteText(k,S.msgPeer);dmDraftKeep();render();const ta=document.getElementById('dm-text');if(ta){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);}}
});
document.addEventListener('input',e=>{const t=e.target;if(!t)return;
  if(t.id==='dm-s'){S.dmS=t.value.slice(0,60);const p=t.selectionStart;render();const i=document.getElementById('dm-s');if(i){i.focus();try{i.setSelectionRange(p,p);}catch(er){}}}
  else if(t.id==='dm-gname')S.dmGName=t.value.slice(0,60);
  else if(t.id==='dm-subject'){S.dmCompose={...(S.dmCompose||{}),sub:t.value};dmDraftKeep();}
  else if(t.id==='dm-text'){clearTimeout(DMF.dt);DMF.dt=setTimeout(dmDraftKeep,600);S.msgDraft=t.value;if(S.dmPrev)dmPrevPaint();}
});
document.addEventListener('paste',e=>{
  if(!e.target||e.target.id!=='dm-text'||!S.msgPeer)return;const item=[...(e.clipboardData&&e.clipboardData.items||[])].find(i=>i.type.startsWith('image/'));if(!item)return;e.preventDefault();const peer=S.msgPeer,file=item.getAsFile();if(!file)return;const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);if(!img.width||!img.height)return;const cv=document.createElement('canvas'),scale=Math.min(1,360/img.width,360/img.height);cv.width=Math.max(1,Math.round(img.width*scale));cv.height=Math.max(1,Math.round(img.height*scale));const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0,cv.width,cv.height);let data='';for(let q=.75;q>=.15;q-=.1){data=cv.toDataURL('image/jpeg',q);if(dmImageOK(data))break;}if(!dmImageOK(data)){toast('This image could not be reduced enough to attach.');return;}if(S.msgPeer!==peer){toast('The image was not attached because you changed conversations.');return;}S.dmCompose={...(S.dmCompose||{}),img:data};dmDraftKeep();render();};img.onerror=()=>{URL.revokeObjectURL(url);toast('Could not read that image.');};img.src=url;
});
document.addEventListener('keydown',e=>{const t=e.target;if(!t||t.id!=='dm-text'||!(e.ctrlKey||e.metaKey)||e.altKey)return;
  const k=e.key.toLowerCase();if(k==='b'||k==='i'){e.preventDefault();dmFmtApply(t,k);return;}
  if(e.key!=='Enter')return;e.preventDefault();S.msgDraft=t.value;sendDm();});
/* a click anywhere else closes an open menu */
document.addEventListener('click',e=>{if(!S.dmMenu&&!S.dmAttOpen)return;const t=e.target;if(t.closest&&t.closest('.dm-menu,.dm-att'))return;S.dmMenu=null;S.dmAttOpen=false;if(S.view==='messages')render();},true);
/* the Trade page, opened from a letter, has that nation chosen */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-dm-trade]');if(el&&S.nation)S.trade={...(S.trade||{}),w:el.dataset.dmTrade};},true);

/* Unlock notifications carry catalogue references, never saved HTML or arbitrary URLs. */
function rewardRefs(kind,items){return items.map(x=>({kind,id:x.id}));}
function rewardInfo(kind,id){
  if(kind==='achievement'){const a=Object.hasOwn(ACH_BY_ID,id)&&ACH_BY_ID[id];return a?{kind,id,label:a.n,page:'achievements',href:'#achievements/'+id}:null;}
  if(kind==='artefact'){const a=Object.hasOwn(COL_BY_ID,id)&&COL_BY_ID[id];return a?{kind,id,label:colName(a,S.nation||{}),page:'museum',href:'#museum/artefact/'+id}:null;}
  if(kind==='set'){const a=Object.hasOwn(COL_SET_BY_ID,id)&&COL_SET_BY_ID[id];return a?{kind,id,label:a.n,page:'museum',href:'#museum/set/'+id}:null;}
  /* something for Customise, the passport or Settings: the link opens it where it is chosen (unlockTarget) */
  if(kind==='unlock'){const u=typeof czU==='function'&&czU(id),t=u&&unlockTarget(id);return t?{kind,id,label:u.n,page:t.view,href:t.href}:null;}
  return null;
}
function rewardLinksHTML(refs){
  if(!Array.isArray(refs))return '';
  /* each once, in the order given: achievements, then what they unlocked */
  const seen=new Set(),links=refs.map(r=>r&&rewardInfo(r.kind,r.id)).filter(r=>r&&!seen.has(r.kind+':'+r.id)&&seen.add(r.kind+':'+r.id));
  return links.length?`<span class="reward-links" aria-label="View unlocks">${links.map(r=>`<a href="${esc(r.href)}" data-act="reward-open" data-kind="${r.kind}" data-id="${esc(r.id)}">View ${esc(r.label)} →</a>`).join('')}</span>`:'';
}
function rewardRoute(hash){
  const m=/^#?(achievements)\/([a-z0-9-]+)$/.exec(hash);
  if(m)return rewardInfo('achievement',m[2]);
  const c=/^#?museum\/(artefact|set)\/([a-z0-9-]+)$/.exec(hash);
  return c?rewardInfo(c[1],c[2]):null;
}
function rewardPrepare(r){
  const n=S.nation;if(!r||!n)return false;
  if(r.kind==='achievement'){
    if(!n.ach?.[r.id])return false;
    S.achFor=null;S.achCat=ACH_BY_ID[r.id].c;S.achF='earned';
  }else{
    if(r.kind==='artefact'?!colOwned(n)[r.id]:!n.colS?.[r.id]||!colSetDone(n,COL_SET_BY_ID[r.id]))return false;
    S.museumFor=null;S.muHall='collection';S.muRen=false;
    S.colF={own:'all',rar:'',set:r.kind==='set'?r.id:COL_BY_ID[r.id].set};S.colDetail=r.kind==='artefact'?r.id:null;
  }
  S.view=r.page;S.openIssue=null;S.result=null;S.notifOpen=false;return true;
}
function rewardFocus(r){
  const el=r.kind==='achievement'?document.getElementById('ach-'+r.id):r.kind==='set'?document.getElementById('col-'+r.id):document.querySelector('.col-sheet .col-x');
  if(el){if(r.kind!=='artefact')el.setAttribute('tabindex','-1');el.scrollIntoView({block:'center',behavior:'auto'});el.focus({preventScroll:true});}
}
function rewardOpen(kind,id,push=true){
  if(kind==='unlock')return unlockShow(id);
  const r=rewardInfo(kind,id);if(!rewardPrepare(r))return false;
  S.rewardFocus=r;S.noPush=!push;go(r.page);history.replaceState(null,'',r.href);S.rewardHash=r.href;rewardFocus(r);return true;
}

