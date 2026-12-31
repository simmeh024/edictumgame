/* ───────── Round 10 (F): new buildings, leadership buildings and milestones to a trillion ───────── */
/* Twelve buildings belong to a kind of government. A nation's leadership groups come from its type of
   state (n.pretitle) and its freedoms; a group's buildings work only while the holder of the city belongs
   to it, and otherwise lie dormant (never deleted). Eleven general buildings run from the mid game to the
   far future; the late ones add room (population capacity) so that a trillion people is reachable after
   months of building. Milestones carry on from a billion to a trillion, land credits slow to a logarithm
   above a billion, and population figures read in billions and trillions.
   New building fields, each handled end to end:
     lead  the leadership group that may build it and keeps it working
     one   one per nation (a second, captured one adds nothing more)
     room  population capacity in millions (scaled by science and health like the rest of capacity)
     fx    {aff, build, cost, games, def}: added to the cabinet effects (cabFx); counted once per kind
     xp    economy, on top of the usual limit on buildings (PROS_LIM)
     att   your assaults stronger (BATTLE_MODS)
     exp   expedition rolls (EXP_MODS)
     spy   [success, exposure] points on covert operations against the holder (cvOdds)
     late  far-future: stolen plans cannot unlock it
     q     a one-line quip for the catalogue
     icon  the glyph agent D draws on the map
   No saved fields: buildings already live in each city's list, and S.ldrAll is a view setting. */
const LDR=[
  {k:'crown',n:'Crown',who:'kingdoms, empires, sultanates and other crowned states'},
  {k:'faith',n:'Faith',who:'theocracies and holy empires, and nations with Religiousness of 70 or more'},
  {k:'rep',n:'Republic',who:'republics, federations and other elected states with Political Freedom of 50 or more'},
  {k:'peop',n:'People’s',who:'people’s republics, and nations with Economic Freedom under 36 and Income Equality of 60 or more'},
  {k:'iron',n:'Iron fist',who:'nations with Civil Rights or Political Freedom under 30'},
  {k:'free',n:'Free market',who:'nations with Economic Freedom of 70 or more'}
],LDR_BY=Object.fromEntries(LDR.map(g=>[g.k,g]));
const LDR_CROWN=/\b(king|queen|empire|imperial|crown|royal|realm|duchy|principality|sultanate|tsardom|emirate|monarchy|khanate|shogunate)/i,
  LDR_FAITH=/\b(theocra|holy|sacred|divine|caliphate|papal)/i,LDR_REP=/\b(republic|federa|commonwealth|confedera|united|union|free)/i;
/* the leadership groups a nation belongs to now */
const LDR_MEMO=new WeakMap();
function ldrOf(n){
  if(!n||!n.s)return [];
  const s=n.s,m=LDR_MEMO.get(n);
  if(m&&m.pt===n.pretitle&&m.pb===n.ptb&&m.s===s&&m.c===s.civil&&m.e===s.econ&&m.p===s.pol&&m.r===s.relig&&m.q===s.equal)return m.g;
  const g=ldrCalc(n);LDR_MEMO.set(n,{pt:n.pretitle,pb:n.ptb,s,c:s.civil,e:s.econ,p:s.pol,r:s.relig,q:s.equal,g,mask:g.reduce((a,k)=>a|1<<LDR.findIndex(q=>q.k===k),0)});return g;
}
function ldrCrown(n){const pt=String((n&&n.pretitle)||'');return MONARCH_PRE.includes(stateBase(n))||LDR_CROWN.test(pt);}
function ldrCalc(n){
  /* the words of a type its player named still count, and the base chosen for it (stateBase) adds its own group */
  const pt=String(n.pretitle||''),pb=stateBase(n),s=n.s,v=(k,d)=>typeof s[k]==='number'?s[k]:d,o=[];
  const crown=ldrCrown(n),peop=/people/i.test(pt)||/people/i.test(pb);
  if(crown)o.push('crown');
  if(LDR_FAITH.test(pt)||LDR_FAITH.test(pb)||v('relig',0)>=70)o.push('faith');
  if(!crown&&!peop&&(REPUBLIC_PRE.includes(pb)||LDR_REP.test(pt))&&v('pol',0)>=50)o.push('rep');
  if(peop||(v('econ',50)<36&&v('equal',0)>=60))o.push('peop');
  if(v('civil',50)<30||v('pol',50)<30)o.push('iron');
  if(v('econ',50)>=70)o.push('free');
  return o;
}
const ldrNames=g=>g.map(k=>LDR_BY[k].n),ldrLow=t=>/^Games/.test(t)?t:t.charAt(0).toLowerCase()+t.slice(1);
/* ── the leadership grace: a nation that leaves a group while one of its buildings stands keeps that building working
   for LDR_GRACE. The record keeps when each such group was lost (n.ldg {group: time}, in the shared half, so every
   viewer counts the same economy); holding the group again clears it, and the commit hook dates a fresh loss. Only the
   working is graced: building a new one still needs the group itself (ldrOf). A dip of a point or two, from an edict,
   no longer switches a building off at once (Zatra's Free Port, 19 Nov 2026). ── */
const LDR_GRACE=3*DAY,LDR_WORK=new WeakMap();
/* {group: when its grace ends}, for the groups in grace now */
function ldrGrace(n,now){
  const o={},L=n&&n.ldg;if(!L||typeof L!=='object')return o;const held=ldrOf(n);
  for(const g of Object.keys(L)){const t=L[g];if(LDR_BY[g]&&!held.includes(g)&&typeof t==='number'&&isFinite(t)&&t<=now+60000&&now<t+LDR_GRACE)o[g]=t+LDR_GRACE;}
  return o;
}
/* the groups whose buildings work: those held, and those in grace */
function ldrWork(n,now){
  if(!n||!n.s)return [];const g=ldrOf(n);if(!n.ldg)return g;
  now=now||Date.now();const m=LDR_WORK.get(n);
  if(m&&m.g===g&&m.l===n.ldg&&now>=m.a&&now<m.u)return m.w;
  const gr=ldrGrace(n,now),ks=Object.keys(gr),w=ks.length?g.concat(ks):g;
  LDR_WORK.set(n,{g,l:n.ldg,a:now,u:ks.length?Math.min(...ks.map(k=>gr[k])):Infinity,w});return w;
}
/* a figure as the reader sees it, never rounded across a line (69.96 is 69.9, not 70.0) */
const ldrFig=v=>(Math.floor((+v||0)*10)/10).toFixed(1);
/* why a nation is outside group g, in words: is ('Economic Freedom is 69.5'), was (… 'fell to' …), the line it needs,
   and the fix */
function ldrGap(n,g){
  const s=(n&&n.s)||{},pt=String((n&&n.pretitle)||''),pb=stateBase(n),f=k=>ldrFig(s[k]),title=`your type of state is “${pt||'nation'}”`;
  const st=(fig,k,dir,need,fix)=>({is:`${fig} is ${f(k)}`,was:`${fig} ${dir} to ${f(k)}`,need,fix});
  if(g==='free')return st('Economic Freedom','econ','fell','the Free market group needs 70 or more','bring Economic Freedom back to 70');
  if(g==='faith')return st('Religiousness','relig','fell','the Faith group needs 70 or more, or a holy type of state','bring Religiousness back to 70');
  if(g==='rep'){const ok=!ldrCrown(n)&&!/people/i.test(pt+' '+pb)&&(REPUBLIC_PRE.includes(pb)||LDR_REP.test(pt));
    return ok?st('Political Freedom','pol','fell','the Republic group needs 50 or more','bring Political Freedom back to 50')
      :{is:title,was:`${title} now`,need:'the Republic group needs a republic, federation or other elected state',fix:'choose an elected type of state in Settings'};}
  if(g==='peop')return (typeof s.econ==='number'?s.econ:50)>=36?st('Economic Freedom','econ','rose','the People’s group needs it under 36, with Income Equality of 60 or more','bring Economic Freedom back under 36')
    :st('Income Equality','equal','fell','the People’s group needs 60 or more, with Economic Freedom under 36','bring Income Equality back to 60');
  if(g==='iron')return {is:`Civil Rights is ${f('civil')} and Political Freedom ${f('pol')}`,was:`Civil Rights and Political Freedom are both 30 or more now (${f('civil')} and ${f('pol')})`,need:'the Iron fist group needs one of them under 30',fix:'bring one of them back under 30'};
  return {is:title,was:`${title} now`,need:'the Crown group needs a crowned state, such as a kingdom or an empire',fix:'choose a crowned type of state in Settings'};
}
/* the buildings of the given groups that stand in the nation's cities, by name: finished or going up, or with now
   only those finished by then */
function ldrBldNames(n,gs,now){return [...new Set((Array.isArray(n&&n.cities)?n.cities:[]).flatMap(c=>(c.b||[]).filter(x=>BUILDINGS[x.k]&&gs.includes(BUILDINGS[x.k].lead)&&!(now&&x.d>now)).map(x=>BUILDINGS[x.k].n)))];}
NORM_HOOKS.push((n,d)=>{
  delete n.ldg;const L=d&&d.ldg;if(!L||typeof L!=='object')return;const o={},lim=Date.now()+60000;
  for(const g of Object.keys(L).slice(0,LDR.length)){const t=L[g];if(LDR_BY[g]&&typeof t==='number'&&isFinite(t)&&t>0&&t<=lim)o[g]=t;}
  if(Object.keys(o).length)n.ldg=o;
});
/* mixed into the cityState memo key, so a change of government, or the end of a grace, shows at once */
function ldrMix(h,x){if(!x.n||!x.n.s)return h;let m=0;for(const k of ldrWork(x.n,Date.now()))m|=1<<LDR.findIndex(q=>q.k===k);return m?Math.imul(h^(m*7919+1),16777619):Math.imul(h^1,16777619);}

Object.assign(BUILDINGS,{
  /* general, mid game: none of them adds room or growth, so the road to a billion is unchanged */
  rail:{n:'Railway Station',c:'prod',d:'Timber, iron and oil from the land around the city +40%, and goods +1 a day.',q:'The 8.15 is always late. The freight, mysteriously, never is.',cost:{timber:25,iron:20,goods:5},h:5,res:{timber:[0.4,0],iron:[0.4,0],oil:[0.4,0],goods:[0,1]},icon:'rail'},
  stadium:{n:'Stadium',c:'soc',d:'Happiness +3 and Tourism +2 when completed, and Games scores +3 (more stadiums add no more).',q:'Seats eighty thousand, roofs forty thousand, and sells pies to all of them.',cost:{timber:30,iron:15,goods:20},h:6,once:{happy:3,tour:2},fx:{games:3},icon:'stadium'},
  power:{n:'Power Station',c:'prod',d:'Goods +7 a day. Uses 1 oil and 1 iron a day.',q:'Keeps the lights on, and the neighbours awake.',cost:{timber:20,iron:40,oil:10},h:6,res:{goods:[0,7]},up:{oil:1,iron:1},icon:'chimney'},
  airport:{n:'Airport',c:'soc',needB:['rail','highways'],d:'Tourism +4 and Culture +1 when completed, then goods +10 a day. Uses 1 oil a day. Needs a Railway Station and a Highways Office.',q:'Four runways, twelve gates and one sandwich that costs as much as the flight.',cost:{iron:100,oil:50,goods:80},h:8,res:{goods:[0,10]},up:{oil:1},once:{tour:4,culture:1},icon:'plane'},
  /* general, far future: room for billions */
  vfarm:{n:'Vertical Farms',c:'prod',d:'Food +8 a day, and room for 300 million more people.',q:'Lettuce on the fortieth floor, tomatoes on the forty-first, and a lift that smells of basil.',cost:{food:41,timber:183,iron:150,oil:20,goods:70},h:8,res:{food:[0,8]},room:300,late:1,icon:'greenhouse'},
  fusion:{n:'Fusion Plant',c:'prod',d:'Goods +12 a day.',q:'Thirty years away for a century, then suddenly ready on a Tuesday.',cost:{iron:300,oil:200,goods:150},h:24,res:{goods:[0,12]},need:'sci',late:1,icon:'reactor'},
  arcology:{n:'Arcology',c:'soc',d:'Room for 2.5 billion more people.',q:'A whole city in one building. Residents need never go outside, and increasingly they don’t.',cost:{timber:350,iron:350,goods:250},h:36,room:2500,late:1,icon:'arcology'},
  hyperloop:{n:'Hyperloop Terminal',c:'soc',d:'Population growth +10%, and goods +2 a day.',q:'Across the continent in twenty minutes, then forty more at the ticket barrier.',cost:{iron:300,oil:150,goods:200},h:24,growth:0.1,res:{goods:[0,2]},late:1,icon:'rail'},
  orbital:{n:'Orbital Habitats',c:'soc',d:'Room for 60 billion more people.',q:'Spinning cylinders with weather, parks and a view straight down onto the old country.',cost:{iron:400,oil:300,goods:400},h:72,room:60000,need:'sci',late:1,icon:'ring'},
  elevator:{n:'Orbital Elevator',c:'won',w:1,d:'Room for 20 billion more people, and goods +8 a day. Science +5 when completed.',q:'Thirty-six thousand kilometres to the top, and the lift music lasts the whole way.',cost:{timber:400,iron:400,oil:400,goods:400},h:72,room:20000,res:{goods:[0,8]},once:{sci:5},need:'sci',late:1,icon:'tower'},
  lunar:{n:'Lunar Colony',c:'won',w:1,d:'Opens the Moon to your settlers. Science +6 and Weirdness +4 when completed.',q:'Low gravity, high rents, and an excellent view of home.',cost:{food:2000,iron:2000,oil:2000,goods:2000},h:96,once:{sci:6,weird:4},need:'sci',late:1,icon:'rocket'},
  /* leadership: each works only while the city's holder belongs to its group */
  palace:{n:'Royal Palace',c:'lead',lead:'crown',one:1,d:'Computer nations’ affinity with you +8.',q:'Seven hundred rooms, one working radiator and a balcony built for waving.',cost:{timber:30,goods:30,iron:10},h:8,fx:{aff:8},icon:'palace'},
  mint:{n:'Royal Mint',c:'wealth',lead:'crown',one:1,d:'Every building costs 10% less.',q:'Makes money the old-fashioned way: by making money.',cost:{iron:25,goods:30},h:6,fx:{cost:-0.1},icon:'coin'},
  monastery:{n:'Grand Monastery',c:'lead',lead:'faith',d:'Population growth +6%, and food +2 a day.',q:'The brothers brew, bake, pray and keep bees, in an order that varies with the season.',cost:{timber:20,food:15,goods:10},h:4,growth:0.06,res:{food:[0,2]},icon:'spire'},
  oracle:{n:'Oracle',c:'lead',lead:'faith',one:1,d:'Your expeditions +3 on the roll.',q:'Answers every question with a riddle, and every riddle with an invoice.',cost:{timber:20,goods:25,oil:5},h:6,exp:3,icon:'temple'},
  parliament:{n:'Parliament House',c:'lead',lead:'rep',one:1,d:'Every building goes up 12% faster.',q:'Debates each plan for weeks, which somehow makes the builders hurry.',cost:{timber:25,goods:25},h:6,fx:{build:-0.12},icon:'dome'},
  press:{n:'Free Press Tower',c:'lead',lead:'rep',one:1,d:'Covert operations against you are 15 points more likely to be exposed.',q:'Sooner or later, every foreign spy becomes a front-page exclusive.',cost:{timber:15,iron:10,goods:25},h:5,spy:[0,15],icon:'press'},
  collfarm:{n:'Collective Farm',c:'lead',lead:'peop',d:'Food from the land around the city doubles, and 3 more a day.',q:'The five-year plan calls for a record harvest, and the tractors have been told.',cost:{timber:15,goods:8},h:3,res:{food:[1,3]},icon:'field'},
  culture:{n:'Palace of Culture',c:'lead',lead:'peop',one:1,d:'Games scores +6.',q:'Ballet, chess and gymnastics: all compulsory, all excellent.',cost:{timber:25,iron:15,goods:30},h:6,fx:{games:6},icon:'column'},
  secpol:{n:'Secret Police Headquarters',c:'lead',lead:'iron',one:1,d:'Covert operations against you are 12 points less likely to succeed.',q:'A grey building with no sign, no windows and a remarkably full diary.',cost:{iron:30,goods:20},h:6,spy:[-12,0],icon:'obelisk'},
  parade:{n:'Parade Square',c:'lead',lead:'iron',one:1,d:'Your attacks are 10% stronger.',q:'The tanks roll past every Sunday, slowly, so the cameras can keep up.',cost:{iron:25,timber:15},h:4,att:0.1,icon:'flag'},
  exchange:{n:'Stock Exchange',c:'wealth',lead:'free',one:1,d:'Your economy +6%, on top of the usual limit on buildings.',q:'Up on rumours, down on facts, and closed for lunch.',cost:{timber:20,iron:15,goods:45},h:8,xp:0.06,icon:'skyscraper'},
  freeport:{n:'Free Port',c:'lead',lead:'free',d:'Goods +3 and oil +2 a day from tax-free shipping.',q:'No duties, no questions, and a warehouse of watches nobody admits to ordering.',cost:{timber:25,iron:10},h:4,res:{goods:[0,3],oil:[0,2]},need:'coast',icon:'crane'}
});
BLD_CATS.splice(3,0,['lead','Leadership']);

/* where the new buildings unlock: leadership and mid-game ones join existing milestones */
{const add=(p,...k)=>{const m=MILESTONES.find(m=>m.p===p);m.b=(m.b||[]).concat(k);};
  add(8.5,'palace','parliament','collfarm','monastery');add(12.5,'parade','freeport');add(15,'rail');add(20,'oracle','secpol');
  add(25,'mint','press','culture');add(35,'stadium','airport');add(50,'exchange');add(75,'power');add(500,'vfarm');
  MILESTONES.find(m=>m.p===1000).x='the World Power Medallion';}
/* milestones from a billion to a trillion (indices 16 to 28: never insert before them, tallies count by index) */
MILESTONES.push(
  {p:1500,c:3,city:1,b:['fusion']},
  {p:2000,c:3,b:['arcology']},
  {p:3500,c:3,city:1},
  {p:5000,t:'Continental Power',c:4,b:['hyperloop'],x:'the Continental Power Medallion'},
  {p:10000,c:4,city:1,b:['elevator']},
  {p:20000,c:4,b:['orbital']},
  {p:35000,c:4,city:1},
  {p:50000,t:'Planetary Power',c:4,x:'the Planetary Power Medallion'},
  {p:100000,c:4,city:1},
  {p:200000,t:'Spacefaring Power',c:4,city:1,x:'the Spacefaring Power Medallion'},
  {p:350000,c:4},
  {p:500000,c:4},
  {p:1000000,t:'Stellar Power',c:5,x:['the Stellar Power Medallion','the epithet “the Boundless”']}
);
while(MILE_NEW.length<MILESTONES.length)MILE_NEW.push(MILESTONES[MILE_NEW.length].c);
const mileIx=p=>MILESTONES.findIndex(m=>m.p===p);
/* Merge city-only steps for display without inserting into the indexed reward/history schedule. */
function growthMilestones(){const known=new Set(MILESTONES.map(m=>m.p));return MILESTONES.concat(CITY_POP_AT.filter(p=>!known.has(p)).map(p=>({p}))).sort((a,b)=>a.p-b.p);}
function mileShown(pop){return growthMilestones().slice(1).filter(m=>m.p<=1000||m.p<=pop*20);}
function mileMore(pop){const L=growthMilestones(),k=L.length-1-mileShown(pop).length;return k?`<p class="hint mile-more">${k===1?'One more milestone lies':k+' more milestones lie'} beyond, up to ${fmtPopShort(L.at(-1).p)} people.</p>`:'';}

/* ── the city aggregate: dormant buildings and the new fields ── */
function bldAgg(a,B,key,x){
  if(B.lead&&!ldrWork(x&&x.n).includes(B.lead)){(a.dorm||(a.dorm=[])).push(key);return true;}
  const h=a.has||(a.has=new Set()),first=!h.has(key);h.add(key);
  if(B.room)a.room=(a.room||0)+B.room;
  if(!first)return false;
  if(B.fx){const f=a.fx||(a.fx={});for(const k in B.fx)f[k]=(f[k]||0)+B.fx[k];}
  if(B.xp)a.xp=(a.xp||0)+B.xp;
  if(B.att)a.att=(a.att||0)+B.att;
  if(B.exp)a.exp=(a.exp||0)+B.exp;
  if(B.mig)a.mig=(a.mig||0)+B.mig;
  if(B.spy){const s=a.spy||(a.spy=[0,0]);s[0]+=B.spy[0];s[1]+=B.spy[1];}
  return false;
}
/* extra capacity units from a city: room from working buildings, and dormant ones stop counting */
function bldRoom(ct,T){const x=T.list[ct.hi],g=x?ldrWork(x.n):[];let r=0;for(const k of ct.done){const tq=ct.tr&&ct.tr[k],B=tq?bEff(k,tq.t,tq.ln):BUILDINGS[k];if(!B)continue;if(B.lead&&!g.includes(B.lead))r-=1;else if(B.room)r+=B.room*(B.xl&&B.xl.room?tq.t>=3&&typeof tierSp==='function'?tierSp(tq.t,ct.ug&&ct.ug[k]):ct.ug&&ct.ug[k]?CX_LV[ct.ug[k]]:1:1);}return r;}
let bfxBusy=false,BFX_HAND=null;const BFX_MEMO=new WeakMap();
/* a nation's city aggregate, reused while cityState has not been recomputed (and for a second at most);
   economy() hands over the ones it has (BFX_HAND, with the cityState they came from) */
function bldAggOf(n){
  if(!n||n.npc||bfxBusy)return null;
  const now=performance.now();
  if(BFX_HAND&&BFX_HAND.m.has(n)){const a=BFX_HAND.m.get(n);BFX_MEMO.set(n,{v:BFX_HAND.v,t:now,a});return a;}
  const m=BFX_MEMO.get(n);if(m&&cityMemo.v&&m.v===cityMemo.v&&now-m.t<1000)return m.a;
  bfxBusy=true;
  try{const T=territory();let i=T.list.findIndex(x=>x.n===n);if(i<0&&S.nation&&n.seed===S.nation.seed&&n.founded===S.nation.founded)i=T.byId[myId()];const a=i===undefined||i<0?null:cityState(T).agg[i]||null;BFX_MEMO.set(n,{v:cityMemo.v,t:now,a});return a;}
  catch(e){return null;}finally{bfxBusy=false;}
}
/* building effects that work like the cabinet's: affinity, build time and cost, Games, defence */
let bfxOff=false;
function cabFxOnly(n){bfxOff=true;try{return cabFx(n);}finally{bfxOff=false;}}
function bldCabFx(n,z){if(bfxOff)return;const a=bldAggOf(n);if(!a||!a.fx)return;const f=a.fx;z.aff+=f.aff||0;z.def+=f.def||0;z.build+=f.build||0;z.cost+=f.cost||0;z.games+=f.games||0;}
function bldAggId(id){try{const T=territory(),i=T.byId[id];return i===undefined?null:cityState(T).agg[i]||null;}catch(e){return null;}}
function bldSpy(id,j){const a=bldAggId(id);return a&&a.spy?a.spy[j]:0;}
BATTLE_MODS.push((T,cell,ai,bi)=>{const a=cityState(T).agg[ai];if(!a||!a.att)return null;const pc=Math.round(a.att*100);return {att:1+a.att,note:T.list[ai].me?`Your Parade Square adds ${pc}% to the attack.`:`Their Parade Square adds ${pc}% to the attack.`};});
EXP_MODS.push((n,si,T)=>{const i=T.byId[myId()],a=i===undefined?null:cityState(T).agg[i];return a&&a.exp?[['the Oracle',a.exp]]:[];});
function bldEffectsX(a){
  const b=[];if(!a)return b;
  if(a.room)b.push('room for '+popAmt(a.room)+' more people');
  if(a.xp)b.push('economy +'+Math.round(a.xp*100)+'% beyond the limit');
  if(a.fx){const f=a.fx;b.push(...fxWords({prosper:0,army:0,growth:0,aff:f.aff||0,def:f.def||0,build:1+(f.build||0),cost:1+(f.cost||0),games:f.games||0},true));}
  if(a.att)b.push('attacks +'+Math.round(a.att*100)+'%');
  if(a.mig)b.push('immigration +'+Math.round(a.mig*100)+'%');
  if(a.exp)b.push('expeditions +'+a.exp);
  if(a.spy){if(a.spy[0])b.push('enemy agents '+Math.abs(a.spy[0])+' points less likely to succeed');if(a.spy[1])b.push('enemy agents '+a.spy[1]+' points more likely to be exposed');}
  if(a.dorm&&a.dorm.length)b.push(a.dorm.length===1?'one building dormant':a.dorm.length+' buildings dormant');
  return b;
}

/* ── building rules: leadership, one per nation, far-future plans ── */
function ldrShow(n,k){const B=BUILDINGS[k];return !B||!B.lead||!!(n&&ldrOf(n).includes(B.lead));}
function ldrWhy(n,g){return `Only ${LDR_BY[g].who} may build it.${n&&n.name?` ${n.name} is a ${n.pretitle||'nation'}.`:''}`;}
function bldProblemX(n,ct,key){
  const B=BUILDINGS[key];if(!B)return null;
  if(ct.done.includes(key)||ct.prog.some(b=>b.k===key)){if(!B.lead||!ct.done.includes(key)||ldrWork(n).includes(B.lead))return null;const q=ldrGap(n,B.lead);return {k:'have',t:`Built here, and dormant: ${q.is}, and ${q.need}.`};}
  if(B.late&&popNow(n)<bldUnlockAt(key)-1e-9)return {k:'lock',t:'Unlocks at '+fmtPopShort(bldUnlockAt(key))+' people. Stolen plans are no help: it needs the people to fill it.'};
  if(B.lead&&!ldrOf(n).includes(B.lead))return {k:'lead',t:ldrWhy(n,B.lead)};
  if(B.one&&nationHas(n,key))return {k:'have',t:'A nation needs only one, and you already have it.'};
  if(B.needB){const miss=B.needB.filter(k=>!nationBuilt(n,k));if(miss.length)return {k:'need',b:miss,t:`Needs ${list(miss.map(k=>xuArt(BUILDINGS[k].n)))} first, in any of your cities.`};}
  return null;
}
/* stolen plans never pick a leadership or far-future building */
const bldStealable=k=>!BUILDINGS[k].lead&&!BUILDINGS[k].late;

/* ── the catalogue ── */
function bldCatKeys(cat,n,ct){
  const near=k=>!BUILDINGS[k].late||popNow(n)*10>=bldUnlockAt(k)||ct.done.includes(k)||ct.prog.some(b=>b.k===k);
  const ks=Object.keys(BUILDINGS).filter(k=>BUILDINGS[k].c===cat&&near(k)&&(k!=='warehouse'||pgAvailable(n,'warehouse')));if(cat!=='lead')return ks;
  const g=ldrOf(n),own=k=>g.includes(BUILDINGS[k].lead)||ct.done.includes(k)||ct.prog.some(b=>b.k===k);
  return ks.filter(own).concat(S.ldrAll?ks.filter(k=>!own(k)):[]);
}
function bldTop(k,n){
  const B=BUILDINGS[k];let h='';
  if(B.lead){const ok=ldrOf(n).includes(B.lead);h+=`<p class="ldr-tags"><span class="chip ldr-chip${ok?' on':''}">${esc(LDR_BY[B.lead].n)} only</span>${B.one?'<span class="chip">One per nation</span>':''}</p>`;}
  if(B.q)h+=`<p class="opt-q">${esc(B.q)}</p>`;
  return h+limNote(k,n);
}
/* past the usual limit (softLim): what one more of this building counts for now */
function limPct(v){const x=v*100;return x<0.05?'less than 0.1%':'about +'+(x<10?Math.round(x*10)/10:Math.round(x))+'%';}
function limNote(k,n){
  const B=BUILDINGS[k];if(!B||B.w||!(B.growth||B.prosper))return '';let a=null;try{a=bldAggOf(n);}catch(e){}if(!a)return '';
  const one=(raw,add,lim,dbl,w)=>add&&raw>=lim-1e-9?[`${limPct(softLim(raw+add,lim,dbl)-softLim(raw,lim,dbl))} ${w}`]:[];
  const p=[...one(a.gr0||0,B.growth,GROW_LIM,GROW_DBL,'population growth'),...one(a.pr0||0,B.prosper,PROS_LIM,PROS_DBL,'economy')];
  return p.length?`<p class="hint lim-note">Your buildings are past the usual limit: one more counts as ${list(p)}.</p>`:'';
}
function bldLeadHead(n){const g=ldrOf(n);return `<p class="hint ldr-cat-p">${g.length?`Your government counts as ${list(ldrNames(g).map(x=>'<b>'+esc(x)+'</b>'))}.`:'Your government belongs to no leadership group at present.'} These buildings work only while it does, and for three days after. <button class="linkish small" data-act="go" data-v="government">See the Government page</button></p>`;}
function bldLeadMore(n,ct){
  const g=ldrOf(n),other=Object.keys(BUILDINGS).filter(k=>BUILDINGS[k].lead&&!g.includes(BUILDINGS[k].lead)&&!ct.done.includes(k)&&!ct.prog.some(b=>b.k===k));
  if(!other.length)return '';
  return `<p class="hint ldr-more"><button class="linkish small" data-act="ldr-all" aria-expanded="${!!S.ldrAll}">${S.ldrAll?'Hide':'Show'} the ${other.length} buildings of other kinds of government</button></p>`;
}
function bldRowNote(ct,k){
  const B=BUILDINGS[k];if(!B||!B.lead)return '';
  const T=territory(),x=T.list[ct.hi];if(!x)return '';
  const tag=`<span class="chip ldr-chip">${esc(LDR_BY[B.lead].n)}</span> `;
  if(ldrOf(x.n).includes(B.lead))return tag;
  const now=Date.now(),u=ldrGrace(x.n,now)[B.lead],q=ldrGap(x.n,B.lead);
  if(u)return tag+`<b class="ldr-grace">${x.me?`Working until ${esc(awayWhen(u))}, then dormant: ${esc(q.is)}, and ${esc(q.need)}.`:`Working on grace until ${esc(awayWhen(u))}.`}</b> `;
  return tag+`<b class="ldr-dorm">${x.me?`Dormant: ${esc(q.is)}, and ${esc(q.need)}.`:'Dormant under '+esc(poss(x.n.name))+' government.'}</b> `;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="ldr-all"],[data-act="ldr-help"]');if(!el)return;
  if(el.dataset.act==='ldr-all'){S.ldrAll=!S.ldrAll;render();return;}
  tutGo('help','','help-leadbld');});

/* ── the Government page ── */
function ldrGovSection(n){
  const now=Date.now(),g=ldrOf(n),T=territory(),i=T.byId[myId()],a=i===undefined?null:cityState(T).agg[i];
  const ok=Object.keys(BUILDINGS).filter(k=>g.includes(BUILDINGS[k].lead)).map(k=>BUILDINGS[k].n);
  /* in grace: until when, which figure, the line and the fix; dormant: the same, by group */
  const gr=ldrGrace(n,now),grace=Object.keys(gr).sort((p,q)=>gr[p]-gr[q]).map(k=>{const nm=ldrBldNames(n,[k],now);if(!nm.length)return '';const q=ldrGap(n,k),one=nm.length===1;
    return `<p class="ldr-gov-p"><b class="ldr-grace">Working until ${esc(awayWhen(gr[k]))}:</b> the ${esc(list(nm))}. ${esc(cap1(q.is))}, and ${esc(q.need)}. ${esc(cap1(q.fix))} by then and ${one?'it keeps':'they keep'} working; otherwise ${one?'it falls':'they fall'} dormant until you do.</p>`;}).join('');
  const byG={};for(const k of a&&a.dorm?[...new Set(a.dorm)]:[]){const G=BUILDINGS[k].lead;(byG[G]=byG[G]||[]).push(BUILDINGS[k].n);}
  const dorm=Object.keys(byG).map(G=>{const q=ldrGap(n,G),one=byG[G].length===1;return `<p class="ldr-gov-p"><b class="ldr-dorm">Dormant:</b> the ${esc(list(byG[G]))}. ${esc(cap1(q.is))}, and ${esc(q.need)}. ${esc(cap1(q.fix))} and ${one?'it works':'they work'} again.</p>`;}).join('');
  return `<section class="section ldr-gov"><h2 class="h2">Leadership</h2>
    <p class="ldr-gov-p">${g.length?`As ${esc(theName(n))}, your nation counts as ${list(ldrNames(g).map(x=>'<b>'+esc(x)+'</b>'))}, so it may build the ${esc(list(ok))}.`:`${esc(cap1(theName(n)))} belongs to no leadership group at present, so it may build none of the ${Object.keys(BUILDINGS).filter(k=>BUILDINGS[k].lead).length} leadership buildings.`}</p>
    ${grace}${dorm}
    <p class="hint">The groups follow your type of state, which Settings and some edicts change, and your freedoms. A building whose group you leave keeps working for three more days. <button class="linkish small" data-act="ldr-help">How leadership buildings work</button></p></section>`;
}
/* the edict that has just been decided, if this save carries one: ' after “Title”' */
function ldrCause(n,old,now){
  const A=Array.isArray(n&&n.answered)?n.answered:[],e=A[A.length-1],P=Array.isArray(old&&old.answered)?old.answered:[],p=P[P.length-1];
  if(!e||!(e.o>=0)||!(e.t>=now-60000||e.c===1)||p&&p.t===e.t&&p.id===e.id)return '';
  const is=ISSUE_BY_ID[e.id];if(!is)return '';let t='';try{t=fill(is.t,n,{});}catch(err){t=String(is.t||'');}
  return t&&!/[{}]/.test(t)?` after “${t}”`:'';
}
/* a group left or joined: the grace record (n.ldg) is kept here, and the player is told what moved, the line, and until when */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!old||!old.s||!Array.isArray(n.cities))return [];
  const a=ldrOf(old),b=ldrOf(n),gr0=ldrGrace(old,now),L0=n.ldg&&typeof n.ldg==='object'?n.ldg:{},L={};
  /* groups held again leave the record, and graces that have run out drop off it */
  for(const g of Object.keys(L0))if(LDR_BY[g]&&!b.includes(g)&&typeof L0[g]==='number'&&now<L0[g]+LDR_GRACE)L[g]=L0[g];
  const out=[],by=a.join()===b.join()?'':ldrCause(n,old,now);
  for(const g of a.filter(g=>!b.includes(g))){
    if(!ldrBldNames(n,[g]).length)continue;L[g]=now;
    const nm=ldrBldNames(n,[g],now);if(!nm.length)continue;const q=ldrGap(n,g),one=nm.length===1;
    out.push(`${cap1(q.was)}${by}, and ${q.need}. Your ${list(nm)} ${one?'keeps':'keep'} working for three more days, until ${awayWhen(now+LDR_GRACE)}. ${cap1(q.fix)} by then and nothing stops; otherwise ${one?'it falls':'they fall'} dormant until you do.`);
  }
  for(const g of b.filter(g=>!a.includes(g))){
    const nm=ldrBldNames(n,[g],now);if(!nm.length)continue;const one=nm.length===1;
    out.push(gr0[g]?`${LDR_BY[g].n} again: your ${list(nm)} ${one?'keeps':'keep'} working, with no deadline.`:`The ${list(nm)} ${one?'wakes and works':'wake and work'} again under your government.`);
  }
  if(Object.keys(L).length)n.ldg=L;else delete n.ldg;
  return out;
});
/* the Nation page: a building on grace, with the day it stops and what would save it */
function ldrNotice(n,now){
  if(!n||n.npc||!n.ldg)return '';
  const gr=ldrGrace(n,now),ks=Object.keys(gr).filter(k=>ldrBldNames(n,[k],now).length).sort((p,q)=>gr[p]-gr[q]);if(!ks.length)return '';
  const k=ks[0],nm=ldrBldNames(n,[k],now),q=ldrGap(n,k),one=nm.length===1;
  return `<button class="notice ldr-notice" data-act="ux-government"><span class="notice-k">Leadership</span><span>Your ${esc(list(nm))} ${one?'stops':'stop'} working on ${esc(awayWhen(gr[k]))} unless you ${esc(q.fix)}. ${esc(cap1(q.is))}.</span><span class="notice-go">Government →</span></button>`;
}

/* ── How to play ── */
HELP_EXT.push({k:'leadbld',t:'Leadership buildings',body:n=>{
  const g=n?ldrOf(n):[];
  return `<p>Twelve buildings belong to a kind of government. A nation’s leadership groups follow its type of state, set in Settings and changed by some edicts, and its freedoms. A nation can belong to several groups, or to none.${n?` Right now ${esc(n.name)} counts as ${g.length?list(ldrNames(g).map(esc)):'none of them'}.`:''}</p>
    <ul>${LDR.map(G=>`<li><b>${esc(G.n)}</b>: ${esc(G.who)}. ${esc(cap1(list(Object.keys(BUILDINGS).filter(k=>BUILDINGS[k].lead===G.k).map(k=>BUILDINGS[k].n+' ('+ldrLow(BUILDINGS[k].d.replace(/\.$/,''))+')'))))}.</li>`).join('')}</ul>
    <p>The catalogue tags each one, such as “Crown only”. Most are one per nation. If you leave a group, its buildings are never lost. They keep working for three more days, so a dip of a point or two can be put right in time; after that they fall dormant, keep their block, give nothing, and work again the moment you return. The Government page says which figure moved, the line it must reach, and until when. A captured one works only if its new holder belongs to the group. Stolen plans cannot unlock them.</p>`;}});
HELP_EXT.push({k:'giants',t:'Half a billion and beyond',body:n=>`<p>From half a billion people, land alone cannot hold a nation. Vertical Farms (from 500 million), Arcologies, Orbital Habitats and the Orbital Elevator add room for billions more, counted with your science and health like the rest of your capacity. Fusion Plants and Hyperloop Terminals keep them supplied, and from a hundred million people, once Mission Control has tested a habitat, the Lunar Colony opens the Moon.</p>
  <p>Milestones carry on to a trillion people, through ${list(MILESTONES.filter(m=>m.p>1000&&m.t).map(m=>esc(m.t)))}, with more cities (up to ${MAX_CITIES}) and bonus land credits. Land credits from population slow down above a billion: about ${budgetOf(1e6)-budgetOf(1000)} more between a billion and a trillion.</p>
  <p>It is a long road. The late buildings are dear, take days to finish and each needs a free building block, which only a big city has to spare. Expect months, not days. Stolen plans cannot bring them early.</p>`});

/* ── the museum and achievements ── */
UNLOCKS['t-boundless']={k:'title',n:'the Boundless',src:'ach'};
UNLOCKS['t-starborn']={k:'title',n:'the Starborn',src:'set'};
{const s={id:'giants',n:'Medallions of the Multitude',d:'Struck by the national mint as the nation outgrew its continent, then its planet, then its sky.',u:['t-starborn'],fx:{sci:1},items:[
  ['gi-world','The World Power Medallion','medallion','#3A8FD1','r','One billion people. The mint ran out of bronze and finished the run in commemorative foil.','Reach a billion people.',colMile(mileIx(1000))],
  ['gi-continent','The Continental Power Medallion','medallion','#2E8B6A','r','Five billion citizens: enough to fill a continent and argue about its name.','Reach five billion people.',colMile(mileIx(5000))],
  ['gi-planet','The Planetary Power Medallion','medallion','#1C4D9E','l','Fifty billion people. Struck in orbit, where it floated off before anyone could polish it.','Reach fifty billion people.',colMile(mileIx(50000))],
  ['gi-space','The Spacefaring Power Medallion','medallion','#5A2D82','l','Two hundred billion people, a good many of them somewhere above the clouds.','Reach two hundred billion people.',colMile(mileIx(200000))],
  ['gi-star','The Stellar Power Medallion','medallion','#E4B83C','l','A trillion people. The medallion is the size of a small moon, and is in fact a small moon.','Reach a trillion people.',colMile(mileIx(1000000))],
  ['gi-lift','A Lift Ticket to Orbit','ticket','#C27C2C','r','Single, standard class, thirty-six thousand kilometres. The return half was never used.','Complete the Orbital Elevator.',colT('build:elevator',1)],
  ['gi-pebble','A Lunar Pebble','rock','#9AA3AA','r','Brought home from the Lunar Colony in a jam jar. It is the only thing in the museum older than the curator.','Complete the Lunar Colony.',colT('build:lunar',1)]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,n,g,c,r,l,h,q])=>{const a={id,set:s.id,n,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}
[['pop-1e3','p','World Power',1000,'Reach a billion people. The census office has asked for a bigger room.'],
 ['pop-1e4','p','Ten Billion Strong',1e4,'Reach 10 billion people.'],
 ['pop-1e5','p','Planet-Sized',1e5,'Reach 100 billion people.'],
 ['pop-1e6','p','A Trillion Souls',1e6,'Reach a trillion people. The census now takes longer than a generation.','t-boundless']]
  .forEach(([id,t,nm,g,d,u])=>achDef('found',id,t,nm,d,g,aPeak,{fm:'pop',u}));
achDef('bld','bld-lead','s','By Appointment','Complete a building that only your kind of government may build.',1,x=>achYes(Object.keys(BUILDINGS).some(k=>BUILDINGS[k].lead&&aBuilt(x,k)>0)),{fm:'bool'});
achDef('bld','bld-w-elevator','g','Going Up','Complete the Orbital Elevator.',1,x=>achYes(aBuilt(x,'elevator')>0),{fm:'bool'});
achDef('bld','bld-w-lunar','g','Over the Moon','Complete the Lunar Colony.',1,x=>achYes(aBuilt(x,'lunar')>0),{fm:'bool'});

/* ───────── Round 10, D: capitals, cities and wonders that grow on the map ─────────
   A capital is a small engraved skyline that grows with its nation's population through seven tiers
   (CAP_TIERS), from a hamlet to an orbital megalopolis. Its look follows the nation's character, worked
   out from stats and policies: domes and spires for the devout, chimneys for industry, observatories for
   science, roof gardens for green nations, battlements for militarists. Every building in a city adds a
   small feature: most stand in a row before the skyline, while fields, mines, oil derricks and harbour
   cranes sit where they work (a flat hex, the hills, the oil deposit, the coast). Work in progress rises
   inside scaffolding. Wonders are landmarks on a hex next to their city; the Colossus straddles the
   harbour and the Great Wall runs round the whole border.
   Drawing is data-driven: a building is drawn by BUILDINGS[k].icon when it has one (a shared glyph list,
   DC_GLYPH), by DC_KEY_ICON otherwise, and by a plain generic glyph when neither is known. Every wonder
   (w:1) is a landmark, with a generic monument for wonders without a drawing of their own.
   Level of detail follows the hex size on screen: markers when zoomed out, silhouettes at mid zoom, full
   skylines with windows close up. Labels win: a skyline that would cover a national label shrinks, drops
   to a silhouette or falls back to the marker. Each design is drawn once into a cached sprite per size
   band, detail and theme, so a redraw is a few drawImage calls. At night the overlay lights the windows,
   factory chimneys smoke, and a Space Port launches a rocket now and then, never with reduced motion. */
const CAP_TIERS=[{n:'hamlet',p:0},{n:'town',p:1},{n:'city',p:4},{n:'metropolis',p:15},{n:'megacity',p:60},{n:'continental megalopolis',p:3000},{n:'orbital megalopolis',p:25000}];
function capTier(pop){let t=0;for(let k=1;k<CAP_TIERS.length;k++)if(pop>=CAP_TIERS[k].p-1e-9)t=k;return t;}
function tierPhrase(t,pop){const n=CAP_TIERS[t].n;return (/^[aeiou]/.test(n)?'an ':'a ')+n+(pop!=null&&isFinite(pop)?' of '+cpFmt(pop):'');}
/* Round 11, K: the capital's own population, not its nation's */
function dcPop(x){const v=x?cpCapPop(x):NaN;return isFinite(v)?v:2;}
/* Round 11, K: every city's skyline follows its own population (the capital is always the largest) */
function cityTier(ct,T){
  return capTier(cpPop(ct,T));
}
const DC_STYLE_N={relig:'domes and spires',indus:'chimneys',sci:'observatories',green:'roof gardens',martial:'battlements'};
function dcStyle(n){
  if(!n||!n.s)return '';const s=n.s,p=pol(n),v=k=>typeof s[k]==='number'?s[k]:50;
  const sc={relig:v('relig')-62+(p.stateReligion?20:0)-(p.secularism?15:0),indus:44-v('env')+(p.sevenDay?6:0)-(p.emissions?25:0),
    sci:v('sci')-62+(p.space?20:0),green:v('env')-62+(p.emissions?12:0)+(p.wildlife?6:0),martial:v('mil')-70+(p.conscription?8:0)};
  let best='',bv=0;for(const k in sc)if(sc[k]>bv){bv=sc[k];best=k;}return best;
}

/* ── the shape collector: glyphs describe shapes in units (ground at y=0, up is negative); the same
   description renders as a full engraving (hi), a silhouette (lo) or lit windows only (lit) ── */
function dcQ(){
  const q={sh:[],sm:[],x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,k:1,ox:0,oy:0,clip:null,
    P(x,y){const X=q.ox+x*q.k,Y=q.oy+y*q.k;if(X<q.x0)q.x0=X;if(X>q.x1)q.x1=X;if(Y<q.y0)q.y0=Y;if(Y>q.y1)q.y1=Y;return [X,Y];},
    push(o){if(q.clip)o.clip=q.clip;q.sh.push(o);return o;},
    rect(f,x,y,w,h,o){const p=new Path2D(),[a,b]=q.P(x,y),[c,d]=q.P(x+w,y+h);p.rect(a,b,c-a,d-b);return q.push({f,p,ol:o&&o.ol,r:[a,b,c-a,d-b]});},
    box(f,x,w,h,o){const s=q.rect(f,x,-h,w,h,{ol:1});if(o&&o.win&&h>1.5&&w>0.9)s.win=q.win(x+0.32,-h+0.42,w-0.64,h-1.0);if(!(o&&o.flat))s.shade=1;return s;},
    win(x,y,w,h){const [a,b]=q.P(x,y),[c,d]=q.P(x+w,y+h);return [a,b,c-a,d-b,q.k];},
    poly(f,pts,o){const p=new Path2D();pts.forEach(([x,y],i)=>{const [a,b]=q.P(x,y);i?p.lineTo(a,b):p.moveTo(a,b);});p.closePath();return q.push({f,p,ol:o&&o.ol});},
    ell(f,cx,cy,rx,ry,o){const p=new Path2D(),[a,b]=q.P(cx,cy);q.P(cx-rx,cy-ry);q.P(cx+rx,cy+ry);p.ellipse(a,b,rx*q.k,ry*q.k,(o&&o.rot)||0,(o&&o.a0)||0,(o&&o.a1!=null)?o.a1:Math.PI*2,!!(o&&o.ccw));if(o&&o.a1!=null)p.closePath();return q.push({f,p,ol:o&&o.ol});},
    dome(f,cx,y,rx,ry,o){const p=new Path2D(),[a,b]=q.P(cx,y);q.P(cx-rx,y-ry);q.P(cx+rx,y);p.ellipse(a,b,rx*q.k,ry*q.k,0,Math.PI,Math.PI*2);p.closePath();return q.push({f,p,ol:o&&o.ol});},
    path(f,fn,o){const p=new Path2D(),M=(x,y)=>q.P(x,y);fn(p,M);return q.push({f,p,ol:o&&o.ol});},
    ln(f,lw,...seg){const p=new Path2D();for(const pts of seg)pts.forEach(([x,y],i)=>{const [a,b]=q.P(x,y);i?p.lineTo(a,b):p.moveTo(a,b);});return q.push({f,p,line:1,lw:(lw>0?lw*q.k:0),lp:lw<0?-lw:0});},
    smoke(x,y,big){const [a,b]=q.P(x,y);q.sm.push([a,b,big?1.6*q.k:q.k]);},
    scaf(x,w,h,p){/* poles, ledgers and braces over the part still to build */
      const top=-h,yc=-h*p,cl=q.clip;q.clip=null;const v=[],hz=[],n=Math.max(2,Math.round(w/(w>8?1.7:1.1)));
      for(let i=0;i<=n;i++){const X=x+w*i/n;v.push([[X,0.05],[X,top-0.25]]);}
      for(let Y=-0.9;Y>top-0.2;Y-=1.15)hz.push([[x-0.15,Y],[x+w+0.15,Y]]);
      const br=[];for(let i=0;i<n;i+=2){const X=x+w*i/n,X2=x+w*Math.min(n,i+1)/n;br.push([[X,Math.min(0,yc+0.4)],[X2,top]]);}
      q.ln('ink',-0.7,...v,...hz);q.ln('ink',-0.55,...br);q.clip=cl;}
  };return q;
}
/* roofs on a box at x, width w, top at y=-h */
function dcRoof(q,b){
  const {x,w}=b,t=-b.h;
  switch(b.roof){
    case 'gable':q.poly('roof',[[x-0.15,t],[x+w/2,t-w*0.46],[x+w+0.15,t]],{ol:1});break;
    case 'hip':q.poly('roof',[[x-0.12,t],[x+w*0.26,t-w*0.32],[x+w*0.74,t-w*0.32],[x+w+0.12,t]],{ol:1});break;
    case 'mansard':q.poly('roof',[[x-0.12,t],[x+w*0.16,t-w*0.4],[x+w*0.84,t-w*0.4],[x+w+0.12,t]],{ol:1});break;
    case 'pyr':q.poly('roof',[[x-0.12,t],[x+w/2,t-w*0.75],[x+w+0.12,t]],{ol:1});break;
    case 'spire':q.rect('face',x+w*0.18,t-w*0.55,w*0.64,w*0.55,{ol:1});q.rect('cut',x+w*0.4,t-w*0.45,w*0.2,w*0.3);q.poly('roof',[[x+w*0.12,t-w*0.55],[x+w/2,t-w*0.55-w*2.1],[x+w*0.88,t-w*0.55]],{ol:1});break;
    case 'needle':q.rect('face',x+w*0.15,t-1.3,w*0.7,1.3,{ol:1});q.rect('face',x+w*0.32,t-2.4,w*0.36,1.1,{ol:1});q.ln('roof',-1.1,[[x+w/2,t-2.4],[x+w/2,t-4.8]]);break;
    case 'step':{const a=Math.max(0.7,b.h*0.12);q.rect('face',x+w*0.17,t-a,w*0.66,a,{ol:1});q.rect('face',x+w*0.34,t-a-0.8,w*0.32,0.8,{ol:1});q.ln('roof',-0.9,[[x+w/2,t-a-0.8],[x+w/2,t-a-2]]);break;}
    case 'arc':q.poly('face',[[x,t],[x+w*0.28,t-w*1.25],[x+w*0.72,t-w*1.25],[x+w,t]],{ol:1});q.ln('roof',-1,[[x+w/2,t-w*1.25],[x+w/2,t-w*1.25-2.4]]);break;
    case 'dome':q.dome('roof',x+w/2,t,w*0.46,w*0.44,{ol:1});q.rect('face',x+w/2-0.16,t-w*0.44-0.42,0.32,0.42,{ol:1});break;
    case 'onion':q.path('roof',(p,M)=>{const c=x+w/2,a=M(c-w*0.32,t),b1=M(c-w*0.5,t-w*0.5),b2=M(c-w*0.1,t-w*0.7),e=M(c,t-w*1.15),f1=M(c+w*0.1,t-w*0.7),f2=M(c+w*0.5,t-w*0.5),g=M(c+w*0.32,t);p.moveTo(...a);p.bezierCurveTo(...b1,...b2,...e);p.bezierCurveTo(...f1,...f2,...g);p.closePath();},{ol:1});q.ln('roof',-1,[[x+w/2,t-w*1.15],[x+w/2,t-w*1.15-0.7]]);break;
    case 'obs':q.dome('face',x+w/2,t,w*0.44,w*0.42,{ol:1});q.rect('cut',x+w/2-0.14,t-w*0.4,0.28,w*0.4);break;
    case 'crenel':{const n=Math.max(2,Math.round(w/0.7)),st=w/n;for(let i=0;i<n;i+=2)q.rect('roof',x+i*st,t-0.55,st,0.55);q.rect('roof',x+(n-1)*st,t-0.55,st,0.55);break;}
    case 'saw':q.poly('roof',[[x,t],[x,t-0.75],[x+w/3,t],[x+w/3,t-0.75],[x+w*2/3,t],[x+w*2/3,t-0.75],[x+w,t]],{ol:1});break;
    case 'chim':q.rect('roof',x-0.1,t-0.28,w+0.2,0.28);q.smoke(x+w/2,t-0.4);break;
    case 'garden':q.rect('roof',x-0.08,t-0.22,w+0.16,0.22);q.ell('tree',x+w*0.3,t-0.55,0.5,0.45);q.ell('tree',x+w*0.7,t-0.62,0.56,0.52);break;
    case 'mast':q.rect('roof',x-0.08,t-0.22,w+0.16,0.22);q.ln('ink',-0.9,[[x+w/2,t],[x+w/2,t-3]]);q.ell('face',x+w/2+0.5,t-1.9,0.75,0.32,{rot:-0.6,ol:1});break;
    default:q.rect('roof',x-0.08,t-0.22,w+0.16,0.22);
  }
}
const DC_TIER_DEF=[
  {n:3,h:[1.9,2.6],w:[2.3,2.9],roofs:['gable','gable','hip'],tw:[[4.4,1.4,'spire']]},
  {n:4,h:[2.3,3.4],w:[2.1,2.8],roofs:['gable','hip','mansard','gable'],tw:[[6.2,1.8,'pyr']]},
  {n:6,h:[3,5.6],w:[2,2.8],roofs:['flat','mansard','gable','hip','flat'],tw:[[9.4,2.2,'step'],[7.8,2,'mansard']]},
  {n:7,h:[3.8,7.6],w:[2,2.7],roofs:['flat','flat','mansard','step','hip'],tw:[[14.5,2.2,'spire'],[12.5,2.4,'step'],[10.8,2.1,'flat'],[9.6,2.5,'flat']]},
  {n:8,h:[4.6,9.5],w:[1.9,2.7],roofs:['flat','flat','step','mansard'],tw:[[20,2.1,'needle'],[17.5,2.6,'step'],[15.5,2.3,'flat'],[13.8,2.5,'step'],[12.4,2.2,'flat']]},
  {n:9,h:[5.5,11],w:[1.9,2.7],roofs:['flat','step','flat','mansard'],tw:[[25,2.3,'needle'],[21,3,'arc'],[20,2.4,'step'],[18,2.6,'flat'],[16,2.3,'step'],[14.5,2.4,'flat']]}
];
/* the skyline: tallest at the centre, shorter buildings stepping outwards, styled by character */
function dcCore(q,tier,style,seed){
  const D=DC_TIER_DEF[Math.min(tier,5)],r=rng(seed^Math.imul(tier+1,2654435761)),R=(a,b)=>a+(b-a)*r(),hm=D.h[1];
  const bs=D.tw.map(([h,w,roof])=>({h:h*R(0.93,1.05),w,roof,tw:1}));
  for(let k=0;k<D.n;k++)bs.push({h:R(D.h[0],D.h[1]),w:R(D.w[0],D.w[1]),roof:D.roofs[Math.floor(r()*D.roofs.length)]});
  if(style==='relig'){if(tier<4)bs[0].roof='spire';else bs[1].roof='spire';bs.push({h:hm*0.72,w:3,roof:'dome'});if(tier>=2)bs.push({h:hm*0.85,w:2.2,roof:'onion'});}
  else if(style==='indus'){bs.forEach((b,k)=>{if(!b.tw&&k%3===1)b.roof='saw';});}
  else if(style==='sci'){bs.push({h:hm*0.7,w:2.8,roof:'obs'});if(tier>=3)bs[1].roof='mast';}
  else if(style==='green'){bs.forEach(b=>{if(!b.tw&&(b.roof==='flat'||b.roof==='hip'||b.roof==='step'))b.roof='garden';});}
  else if(style==='martial'){bs.forEach(b=>{if(b.tw&&b.roof!=='needle')b.roof='crenel';});bs.push({h:hm*1.05,w:2.6,roof:'crenel'});}
  bs.sort((a,b)=>b.h-a.h);
  for(let k=1;k+1<bs.length;k++)if(r()<0.3){const t=bs[k];bs[k]=bs[k+1];bs[k+1]=t;}
  let L=0,Rx=0;
  bs.forEach((b,k)=>{if(!k){b.x=-b.w/2;L=b.x;Rx=b.x+b.w;}else if(k%2){b.x=Rx-b.w*0.2;Rx=b.x+b.w;}else{b.x=L-b.w*0.8;L=b.x;}});
  const mid=(L+Rx)/2;bs.forEach(b=>{b.x-=mid;});L-=mid;Rx-=mid;
  if(style==='indus'){const n=tier<2?1:tier<4?2:3,W=Rx-L;for(let k=0;k<n;k++){const side=k%2?1:-1,f=0.18+0.12*Math.floor(k/2),x=side<0?L+W*f:Rx-W*f-0.62;bs.splice(bs.length,0,{x,h:hm*1.15+2.4+k*0.9,w:0.66,roof:'chim',chim:1,back:1});}}
  if(tier>=6){const top=bs[0].h,rx=(Rx-L)*0.62,cy=-top*0.62;q.ln('roof',0.38,dcArc(cx0(bs),cy,rx,rx*0.2,Math.PI,Math.PI*2));}
  for(const b of bs.filter(b=>b.back).concat(bs.filter(b=>!b.back))){q.box(b.chim?'back':'face',b.x,b.w,b.h,{win:!b.chim,flat:b.chim});dcRoof(q,b);}
  if(style==='green'){dcTree(q,L-0.9,1.6);dcTree(q,Rx+0.9,1.9);}
  if(tier>=6){const top=bs[0].h,rx=(Rx-L)*0.62,cy=-top*0.62,c=cx0(bs);q.ln('roof',0.38,dcArc(c,cy,rx,rx*0.2,0,Math.PI));q.ln('ink',-0.8,[[c,-top-4.8],[c,-top-13]]);q.ell('roof',c,-top-13.4,0.7,0.45,{ol:1});}
  /* the flag on the tallest roof that can carry one */
  const fb=bs.find(b=>['flat','step','crenel','mansard','hip','pyr','garden','mast','gable'].includes(b.roof))||bs[0];
  const ft=-fb.h-(fb.roof==='step'?Math.max(0.7,fb.h*0.12)+0.8:fb.roof==='pyr'?fb.w*0.75:fb.roof==='gable'?fb.w*0.46:fb.roof==='mansard'||fb.roof==='hip'?fb.w*0.35:0.2),fx=fb.x+fb.w/2+(fb.roof==='step'||fb.roof==='mast'?-fb.w*0.2:0);
  return {L,R:Rx,top:-bs[0].h,flag:[fx,ft]};
}
function cx0(bs){return bs[0].x+bs[0].w/2;}
function dcArc(cx,cy,rx,ry,a0,a1){const pts=[];for(let i=0;i<=16;i++){const a=a0+(a1-a0)*i/16;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]);}return pts;}
function dcTree(q,x,h){q.ln('ink',-0.9,[[x,0],[x,-h*0.5]]);q.ell('tree',x,-h*0.62,h*0.34,h*0.38,{ol:1});}
function dcFlag(q,x,y,big){const h=big?2.3:1.9;q.ln('ink',-0.9,[[x,y],[x,y-h]]);q.rect('flag',x,y-h,big?1.6:1.3,big?0.95:0.8,{ol:1});}

/* the shared glyph list (Agent F names one of these as BUILDINGS[k].icon), plus three of D's own */
const DC_GLYPH={
  field:{w:3.8,h:3.6,f:(q,x)=>{q.box('back',x+2.7,1,2.9,{flat:1});q.dome('roof',x+3.2,-2.9,0.5,0.45,{ol:1});q.box('face',x,2.5,1.9);q.poly('roof',[[x-0.15,-1.9],[x+1.25,-3.1],[x+2.65,-1.9]],{ol:1});q.rect('cut',x+0.85,-1.15,0.8,1.15);}},
  logs:{w:3.9,h:2.5,f:(q,x)=>{q.ln('ink',0.18,[[x+0.2,0],[x+0.2,-1.5]],[[x+1.8,0],[x+1.8,-1.5]]);q.poly('roof',[[x-0.2,-1.4],[x+1,-2.3],[x+2.2,-1.4]],{ol:1});for(const [cx,cy] of [[2.55,-0.38],[3.3,-0.38],[2.92,-1.08],[3.68,-1.08],[3.3,-1.78]]){q.ell('back',x+cx,cy,0.38,0.38,{ol:1});q.ell('cut',x+cx,cy,0.1,0.1);}q.ell('back',x+1.05,-0.32,0.95,0.3,{ol:1});}},
  headframe:{w:3.2,h:5,f:(q,x)=>{q.poly('back',[[x-0.2,0],[x+0.5,-1],[x+1.1,0]],{ol:1});q.box('face',x+2.1,1.1,1.1,{flat:1});q.ln('ink',0.24,[[x+0.4,0],[x+1.55,-4.3],[x+2.7,0]],[[x+2.95,0],[x+1.75,-3.5]],[[x+0.95,-2],[x+2.15,-2]]);q.ell('face',x+1.55,-4.35,0.62,0.62,{ol:1});q.ln('ink',-0.8,[[x+1.55,-4.97],[x+1.55,-3.73]],[[x+0.93,-4.35],[x+2.17,-4.35]]);}},
  derrick:{w:3.5,h:5.5,f:(q,x)=>{q.ln('ink',0.2,[[x+0.15,0],[x+1,-5]],[[x+2.05,0],[x+1.2,-5]]);q.ln('ink',-0.75,[[x+0.4,-1.4],[x+1.85,-2.9]],[[x+1.8,-1.4],[x+0.45,-2.9]],[[x+0.6,-3.2],[x+1.6,-4.3]],[[x+1.6,-3.2],[x+0.6,-4.3]],[[x+0.15,-0.02],[x+2.05,-0.02]]);q.rect('roof',x+0.8,-5.4,0.6,0.42,{ol:1});q.box('back',x+2.45,1,1,{flat:1});q.dome('back',x+2.95,-1,0.5,0.3,{ol:1});}},
  chimney:{w:4.1,h:5.2,f:(q,x)=>{q.box('back',x+0.55,0.5,3.9,{flat:1});q.rect('roof',x+0.47,-4.15,0.66,0.25);q.smoke(x+0.8,-4.3);q.box('face',x,3.3,2,{win:1});dcRoof(q,{x,w:3.3,h:2,roof:'saw'});q.box('back',x+3.45,0.6,5,{flat:1});q.rect('roof',x+3.37,-5.25,0.76,0.25);q.smoke(x+3.75,-5.4,1);}},
  crane:{w:3.8,h:5,f:(q,x)=>{q.rect('back',x-0.2,-0.35,4,0.35,{ol:1});q.box('back',x+2.4,1,0.85,{flat:1});q.ln('ink',0.3,[[x+0.9,-0.35],[x+0.9,-4.6]]);q.ln('ink',0.22,[[x,-4.6],[x+3.6,-4.6]],[[x+0.9,-3.6],[x+2.2,-4.6]]);q.rect('roof',x-0.1,-4.95,0.7,0.6);q.ln('ink',-0.7,[[x+3.1,-4.6],[x+3.1,-1.4]]);q.rect('flag',x+2.75,-1.4,0.7,0.5,{ol:1});}},
  dome:{w:4,h:4,f:(q,x)=>{q.box('face',x,4,2.2,{win:1});q.dome('roof',x+2,-2.2,1.3,1.25,{ol:1});q.rect('face',x+1.83,-3.85,0.34,0.4,{ol:1});q.poly('roof',[[x+0.9,-2.2],[x+2,-2.85],[x+3.1,-2.2]],{ol:1});for(let i=0;i<4;i++)q.rect('cut',x+1.08+i*0.56,-2.1,0.14,1.5);}},
  spire:{w:3.2,h:7.6,f:(q,x)=>{q.box('face',x,3.2,2.6,{win:1});q.poly('roof',[[x-0.15,-2.6],[x+1.6,-3.8],[x+3.35,-2.6]],{ol:1});q.box('face',x+1.1,1,4.6);q.ell('sheet',x+1.6,-3.9,0.3,0.3,{ol:1});q.poly('roof',[[x+1,-4.6],[x+1.6,-7.6],[x+2.2,-4.6]],{ol:1});}},
  cross:{w:3.4,h:3.4,f:(q,x)=>{q.box('face',x,3.4,3.1);q.rect('roof',x-0.1,-3.32,3.6,0.22);q.rect('red',x+1.52,-2.85,0.36,1.3);q.rect('red',x+1.05,-2.38,1.3,0.36);const s=q.sh[q.sh.length-4];s.win=q.win(x+0.3,-1.25,2.8,0.95);}},
  tower:{w:1.8,h:6.4,f:(q,x)=>{q.box('face',x,1.8,5.1,{win:1});q.rect('cut',x+0.6,-4.7,0.6,0.7);dcRoof(q,{x,w:1.8,h:5.1,roof:'pyr'});}},
  walls:{w:5,h:2.9,f:(q,x)=>{q.rect('back',x+0.6,-1.5,3.8,1.5,{ol:1});dcRoof(q,{x:x+0.6,w:3.8,h:1.5,roof:'crenel'});q.box('face',x-0.1,1.3,2.4);dcRoof(q,{x:x-0.1,w:1.3,h:2.4,roof:'crenel'});q.box('face',x+3.8,1.3,2.4);dcRoof(q,{x:x+3.8,w:1.3,h:2.4,roof:'crenel'});q.path('cut',(p,M)=>{p.moveTo(...M(x+2.1,0));p.lineTo(...M(x+2.1,-0.7));p.quadraticCurveTo(...M(x+2.5,-1.15),...M(x+2.9,-0.7));p.lineTo(...M(x+2.9,0));});}},
  flag:{w:5,h:4.4,f:(q,x)=>{q.box('face',x,3.9,1.7,{win:1});dcRoof(q,{x,w:3.9,h:1.7,roof:'hip'});dcFlag(q,x+4.4,0,1);q.ln('ink',-0.9,[[x+4.4,0],[x+4.4,-2.2]]);}},
  palace:{w:5.6,h:5,f:(q,x)=>{q.box('face',x,1.8,2.3,{win:1});q.box('face',x+3.8,1.8,2.3,{win:1});q.dome('roof',x+2.8,-3.3,0.95,0.95,{ol:1});q.box('face',x+1.6,2.4,3.3,{win:1});q.poly('roof',[[x+1.45,-3.3],[x+2.8,-4.05],[x+4.15,-3.3]],{ol:1});dcFlag(q,x+2.8,-4.2,0);}},
  temple:{w:4.2,h:4.4,f:(q,x)=>{q.rect('back',x+0.3,-2.9,3.6,2.5);q.rect('back',x,-0.42,4.2,0.42,{ol:1});for(let i=0;i<4;i++)q.rect('face',x+0.35+i*1.05,-2.9,0.45,2.48,{ol:1});q.rect('face',x+0.12,-3.32,3.96,0.42,{ol:1});q.poly('roof',[[x+0.04,-3.32],[x+2.1,-4.35],[x+4.16,-3.32]],{ol:1});}},
  obelisk:{w:1.6,h:6.1,f:(q,x)=>{q.rect('back',x,-0.6,1.6,0.6,{ol:1});q.poly('face',[[x+0.42,-0.6],[x+0.6,-5.4],[x+1,-5.4],[x+1.18,-0.6]],{ol:1});q.poly('roof',[[x+0.6,-5.4],[x+0.8,-6.1],[x+1,-5.4]],{ol:1});}},
  column:{w:1.6,h:6.9,f:(q,x)=>{q.rect('back',x,-0.8,1.6,0.8,{ol:1});q.rect('face',x+0.55,-5.4,0.5,4.6,{ol:1});q.rect('face',x+0.38,-5.72,0.84,0.32,{ol:1});q.poly('roof',[[x+0.55,-5.72],[x+0.68,-6.4],[x+0.92,-6.4],[x+1.05,-5.72]]);q.ell('roof',x+0.8,-6.6,0.24,0.24);}},
  dish:{w:3.2,h:4.1,f:(q,x)=>{q.box('face',x,1.1,0.9,{flat:1});q.box('back',x+1.45,0.7,1.7,{flat:1});q.ell('face',x+1.9,-2.6,1.45,0.62,{rot:-0.55,ol:1});q.ln('ink',-0.8,[[x+1.9,-2.6],[x+2.5,-3.7]]);}},
  rocket:{w:2.6,h:6,f:(q,x)=>{q.rect('back',x,-0.4,2.6,0.4,{ol:1});q.rect('face',x+0.9,-4.6,0.8,4.2,{ol:1});q.poly('roof',[[x+0.9,-4.6],[x+1.3,-6],[x+1.7,-4.6]],{ol:1});q.poly('roof',[[x+0.9,-1.7],[x+0.45,-0.4],[x+0.9,-0.4]]);q.poly('roof',[[x+1.7,-1.7],[x+2.15,-0.4],[x+1.7,-0.4]]);q.rect('flag',x+0.9,-3.4,0.8,0.36);}},
  reactor:{w:4.7,h:4,f:(q,x)=>{q.path('back',(p,M)=>{p.moveTo(...M(x,0));p.quadraticCurveTo(...M(x+0.85,-1.9),...M(x+0.4,-3.8));p.lineTo(...M(x+2.4,-3.8));p.quadraticCurveTo(...M(x+1.95,-1.9),...M(x+2.8,0));p.closePath();},{ol:1});q.smoke(x+1.4,-4,1);q.box('face',x+3,1.7,1.5,{flat:1});q.dome('roof',x+3.85,-1.5,0.85,0.8,{ol:1});}},
  greenhouse:{w:4.4,h:2.8,f:(q,x)=>{q.path('glass',(p,M)=>{p.moveTo(...M(x,0));p.lineTo(...M(x,-1.4));p.quadraticCurveTo(...M(x+2.2,-3),...M(x+4.4,-1.4));p.lineTo(...M(x+4.4,0));p.closePath();},{ol:1});q.ln('ink',-0.6,[[x+1.1,0],[x+1.1,-2.05]],[[x+2.2,0],[x+2.2,-2.25]],[[x+3.3,0],[x+3.3,-2.05]]);for(const c of [0.55,1.65,2.75,3.85])q.ell('tree',x+c,-0.5,0.38,0.42);}},
  skyscraper:{w:2,h:9.3,f:(q,x)=>{q.box('face',x+0.2,1.6,7.6,{win:1});q.rect('face',x+0.5,-8.6,1,1,{ol:1});q.ln('roof',-1,[[x+1,-8.6],[x+1,-9.3]]);}},
  arcology:{w:5.6,h:6.8,f:(q,x)=>{const s=q.poly('face',[[x,0],[x+1.2,-3],[x+1.9,-3],[x+2.4,-5.4],[x+3.2,-5.4],[x+3.7,-3],[x+4.4,-3],[x+5.6,0]],{ol:1});s.win=q.win(x+1.1,-2.6,3.4,2.1);q.ell('tree',x+1.55,-3.25,0.35,0.3);q.ell('tree',x+4.05,-3.25,0.35,0.3);q.ln('roof',-1,[[x+2.8,-5.4],[x+2.8,-6.8]]);}},
  ring:{w:4,h:4.8,f:(q,x)=>{q.rect('back',x+0.5,-0.6,3,0.6,{ol:1});q.ln('roof',0.5,dcArc(x+2,-2.75,1.9,1.9,0,Math.PI*2));q.ln('sheet',0.14,dcArc(x+2,-2.75,1.9,1.9,0,Math.PI*2));}},
  stadium:{w:5.2,h:3,f:(q,x)=>{q.ln('ink',-0.9,[[x+0.2,0],[x+0.2,-3]],[[x+5,0],[x+5,-3]]);q.rect('roof',x-0.05,-3.2,0.5,0.25);q.rect('roof',x+4.75,-3.2,0.5,0.25);q.poly('face',[[x+0.3,0],[x+0.7,-1.9],[x+4.5,-1.9],[x+4.9,0]],{ol:1});q.ell('back',x+2.6,-1.9,1.95,0.45,{ol:1});q.ell('tree',x+2.6,-1.9,1.3,0.25);}},
  rail:{w:5.4,h:3.3,f:(q,x)=>{q.path('back',(p,M)=>{p.moveTo(...M(x+0.4,0));p.lineTo(...M(x+0.4,-1.5));p.quadraticCurveTo(...M(x+2.6,-3.3),...M(x+4.8,-1.5));p.lineTo(...M(x+4.8,0));p.closePath();},{ol:1});q.ln('ink',-0.6,[[x+1.5,-0.1],[x+1.5,-2.2]],[[x+2.6,-0.1],[x+2.6,-2.45]],[[x+3.7,-0.1],[x+3.7,-2.2]]);q.rect('roof',x+2.9,-0.95,2.4,0.8,{ol:1});q.ln('ink',-1,[[x-0.3,0.15],[x+5.7,0.15]]);}},
  plane:{w:5,h:4.4,f:(q,x)=>{q.box('face',x+1.3,3.6,1.4,{win:1});q.box('face',x+0.3,0.6,3.4,{flat:1});q.rect('glass',x,-4.1,1.2,0.7,{ol:1});q.rect('roof',x-0.1,-4.35,1.4,0.25);q.path('roof',(p,M)=>{p.moveTo(...M(x+2.6,-3.3));p.lineTo(...M(x+5,-3.6));p.lineTo(...M(x+5.1,-3.3));p.lineTo(...M(x+2.6,-3.05));p.closePath();p.moveTo(...M(x+3.6,-3.35));p.lineTo(...M(x+4.4,-4.3));p.lineTo(...M(x+4.6,-4.2));p.lineTo(...M(x+4.3,-3.35));p.closePath();p.moveTo(...M(x+2.8,-3.25));p.lineTo(...M(x+2.6,-3.9));p.lineTo(...M(x+2.9,-3.9));p.lineTo(...M(x+3.2,-3.3));p.closePath();});}},
  coin:{w:3.6,h:3.6,f:(q,x)=>{q.box('face',x,3.6,2.8);q.poly('roof',[[x-0.1,-2.8],[x+1.8,-3.6],[x+3.7,-2.8]],{ol:1});q.ell('fire',x+1.8,-1.55,0.78,0.78,{ol:1});q.ell('cut',x+1.8,-1.55,0.42,0.42);q.ell('fire',x+1.8,-1.55,0.3,0.3);}},
  press:{w:3.4,h:5.7,f:(q,x)=>{q.box('face',x+0.9,2.3,4.2,{win:1});q.rect('roof',x+0.82,-4.42,2.46,0.22);q.ln('ink',-0.9,[[x+2.05,-4.4],[x+2.05,-5.7]]);q.poly('sheet',[[x+0.1,-0.75],[x+1.6,-1.6],[x+1.9,-1.1],[x+0.4,-0.25]],{ol:1});q.ell('back',x+0.7,-0.7,0.7,0.7,{ol:1});q.ell('cut',x+0.7,-0.7,0.2,0.2);}},
  market:{w:4.4,h:2.8,f:(q,x)=>{q.box('face',x,4.4,1.7);q.dome('roof',x+2.2,-1.7,2.3,0.95,{ol:1});for(let i=0;i<3;i++){const a=x+0.55+i*1.25;q.path('cut',(p,M)=>{p.moveTo(...M(a,0));p.lineTo(...M(a,-0.8));p.quadraticCurveTo(...M(a+0.42,-1.3),...M(a+0.84,-0.8));p.lineTo(...M(a+0.84,0));p.closePath();});}}},
  housing:{w:4.2,h:2.9,f:(q,x)=>{for(let i=0;i<3;i++){const h=2.5+(i%2)*0.4;q.box('face',x+i*1.42,1.32,h,{win:1});q.rect('roof',x+i*1.42-0.06,-h-0.2,1.44,0.2);}}},
  generic:{w:3,h:3.4,f:(q,x)=>{q.box('face',x,3,2,{win:1});dcRoof(q,{x,w:3,h:2,roof:'gable'});q.rect('cut',x+1.2,-0.9,0.6,0.9);}}
};
const DC_KEY_ICON={farm:'field',sawmill:'logs',mine:'headframe',oilwell:'derrick',factory:'chimney',harbour:'crane',market:'market',university:'spire',hospital:'cross',housing:'housing',theatre:'dome',barracks:'flag',fortress:'walls'};
/* icons that belong where the work is: a flat hex, the hills, the oil, the coast */
const DC_GEO={field:'flat',headframe:'hill',derrick:'oil',crane:'coast'};
function dcIcon(k){const B=BUILDINGS[k],ic=B&&B.icon;return ic&&DC_GLYPH[ic]?ic:DC_KEY_ICON[k]||'generic';}
const DC_WONDER_OWN=new Set(['library','cathedral','colossus','spaceport','wall']);

/* wonders, drawn about a hex wide; ground at y=0, centred on x=0 */
function dcWonder(q,key,launching){
  if(key==='library'){
    q.dome('roof',0,-7.3,3,2.5,{ol:1});q.rect('face',-0.3,-10.2,0.6,0.5,{ol:1});
    q.rect('back',-5.2,-6.2,10.4,4.7);
    for(let i=0;i<3;i++)q.rect('back',-6.6+i*0.5,-0.5-i*0.5,13.2-i,0.5,{ol:1});
    for(let i=0;i<6;i++)q.rect('face',-5.05+i*1.86,-6.25,0.72,4.75,{ol:1});
    q.rect('face',-5.7,-7.15,11.4,0.92,{ol:1});q.rect('cut',-4.6,-6.85,9.2,0.3);
    q.poly('roof',[[-5.95,-7.15],[0,-9.3],[5.95,-7.15]],{ol:1});q.ell('sheet',0,-7.95,0.45,0.45,{ol:1});
    return;
  }
  if(key==='cathedral'){
    q.ln('roof',-1,[[0,-8.4],[0,-12.2]]);q.poly('roof',[[-0.5,-8.6],[0,-11],[0.5,-8.6]]);
    const nave=q.box('face',-3.3,6.6,6,{});nave.win=null;q.poly('roof',[[-3.45,-6],[0,-8.7],[3.45,-6]],{ol:1});
    for(const tx of [-5.7,3.3]){const t=q.box('face',tx,2.4,9.2,{});q.poly('roof',[[tx-0.1,-9.2],[tx+1.2,-14],[tx+2.5,-9.2]],{ol:1});
      for(const yy of [-7.6,-4.6])q.path('cut',(p,M)=>{p.moveTo(...M(tx+0.85,yy+1.6));p.lineTo(...M(tx+0.85,yy+0.4));p.quadraticCurveTo(...M(tx+1.2,yy-0.2),...M(tx+1.55,yy+0.4));p.lineTo(...M(tx+1.55,yy+1.6));p.closePath();});}
    q.ell('sheet',0,-4.1,1.15,1.15,{ol:1});q.ell('cut',0,-4.1,0.42,0.42);
    q.path('cut',(p,M)=>{p.moveTo(...M(-0.8,0));p.lineTo(...M(-0.8,-1.6));p.quadraticCurveTo(...M(0,-2.7),...M(0.8,-1.6));p.lineTo(...M(0.8,0));p.closePath();});
    return;
  }
  if(key==='spaceport'){
    q.dome('back',-4.4,-0.7,2.1,1.9,{ol:1});
    q.rect('back',-6.4,-0.7,12.8,0.7,{ol:1});
    q.ln('ink',0.26,[[1.5,-0.7],[1.5,-11]],[[2.9,-0.7],[2.9,-11]]);
    const br=[];for(let y=-0.7;y>-10.6;y-=1.3)br.push([[1.5,y],[2.9,y-1.3]],[[1.5,y-1.3],[2.9,y-1.3]]);q.ln('ink',-0.7,...br);
    q.ln('ink',0.2,[[1.5,-8.6],[0.5,-8.6]]);q.rect('roof',1.3,-11.4,1.8,0.4,{ol:1});
    if(!launching){q.rect('face',-0.9,-8.9,1.6,8.2,{ol:1});q.poly('roof',[[-0.9,-8.9],[-0.1,-11.6],[0.7,-8.9]],{ol:1});q.poly('roof',[[-0.9,-3],[-1.8,-0.7],[-0.9,-0.7]],{ol:1});q.poly('roof',[[0.7,-3],[1.4,-0.7],[0.7,-0.7]],{ol:1});q.rect('flag',-0.9,-6.4,1.6,0.6);}
    else q.rect('cut',-1.3,-1.1,2.4,0.3);
    return;
  }
  if(key==='colossus'){
    q.rect('back',-4.6,-1.3,2.4,1.3,{ol:1});q.rect('back',2.2,-1.3,2.4,1.3,{ol:1});
    q.ln('roof',0.95,[[-3.4,-1.3],[-1.2,-5.6],[0,-6.2]],[[3.4,-1.3],[1.2,-5.6],[0,-6.2]]);
    q.ln('roof',1.55,[[0,-6],[0,-9]]);q.ln('roof',0.6,[[-0.6,-8.6],[-1.6,-6.8],[-1.4,-5.2]],[[0.6,-8.7],[1.9,-10.6],[2.1,-12]]);
    q.ell('roof',0,-9.85,0.62,0.68);for(let i=0;i<5;i++){const a=-Math.PI*0.9+i*Math.PI*0.2;q.ln('roof',0.16,[[Math.cos(a)*0.6,-9.85+Math.sin(a)*0.65],[Math.cos(a)*1.25,-9.85+Math.sin(a)*1.3]]);}
    q.rect('roof',1.8,-12.15,0.6,0.35);q.path('fire',(p,M)=>{p.moveTo(...M(1.75,-12.2));p.quadraticCurveTo(...M(1.8,-13.3),...M(2.1,-13.8));p.quadraticCurveTo(...M(2.5,-13),...M(2.45,-12.2));p.closePath();});
    return;
  }
  /* any other wonder: its icon, large, on a stepped plinth; a monument when it has none */
  const B=BUILDINGS[key],ic=B&&B.icon&&DC_GLYPH[B.icon]?B.icon:'column',G=DC_GLYPH[ic],k=Math.min(2.4,12/G.h,11/G.w);
  for(let i=0;i<3;i++){const w=G.w*k+2.2-i*0.9;q.rect('back',-w/2,-0.45-i*0.45,w,0.45,{ol:1});}
  q.k=k;q.ox=-G.w*k/2;q.oy=-1.35;G.f(q,0);q.k=1;q.ox=0;q.oy=0;
  if(ic==='column'||!B||!B.icon){q.ln('roof',0.18,dcArc(0,-1.35-6.65*k,0.75*k,0.75*k,Math.PI*1.1,Math.PI*1.9));}
}
const DC_WONDER_DIM={library:[13.4,10.3],cathedral:[12,14],spaceport:[12.8,11.6],colossus:[9.2,13.8]};

/* palettes: the player's own city is accented, computer nations neutral, other players in ink */
function dcHex(c){const m=/^#([0-9a-f]{6})$/i.exec(String(c||'').trim());if(!m)return null;const v=parseInt(m[1],16);return [v>>16,(v>>8)&255,v&255];}
function dcMix(a,b,t){const x=dcHex(a),y=dcHex(b);if(!x||!y)return a;return 'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join(',')+')';}
/* look: a colour set of a city's own ({l, d}: light and dark, each {roof, face, back, glass, lo, halo, cut}; DC_LOOK.f), or none.
   DC_LOOK.two: a city drawn as a capital is, though it is not the one. Its walls and roofs take those colours; far away, where a city is one silhouette, lo, with halo round it and cut in it */
const DC_LOOK={f:(x,ct)=>null,two:ct=>false};
function dcPal(col,role,flag,look){
  const p=dcPal0(col,role,flag),q=look&&(p.dk?look.d:look.l);if(!q)return p;
  for(const k of ['roof','face','back','glass','lo','halo','cut'])if(/^#[0-9a-f]{6}$/i.test(q[k]))p[k]=q[k];
  p.key+='|'+[p.roof,p.face,p.back,p.glass,p.lo,p.halo,p.cut].join();return p;
}
function dcPal0(col,role,flag){
  const dk=rlfDark(col),ink=col.ink,sheet=col.sheet;
  return {dk,ink,sheet,roof:role==='me'?col.accent:role==='npc'?dcMix(ink,sheet,dk?0.18:0.22):ink,face:sheet,back:dcMix(sheet,ink,dk?0.2:0.16),flag:flag||col.stamp,
    red:col.down,tree:dk?'#86bf7c':'#4d7c45',fire:dk?'#f2bb55':'#e09a2c',glass:dcMix(sheet,dk?'#7fb7c0':'#6fa9b8',0.35),key:[ink,sheet,col.accent,col.down,flag||'',role].join('|')};
}
function dcFill(D,f,lo){
  switch(f){case 'face':case 'back':case 'glass':return lo?D.lo||D.ink:D[f];case 'cut':return lo?D.cut||D.sheet:D.ink;case 'sheet':return D.sheet;
    case 'roof':return lo&&D.lo||D.roof;case 'ink':return lo&&D.lo||D.ink;case 'flag':return D.flag;case 'red':return D.red;case 'tree':return D.tree;case 'fire':return D.fire;default:return D.ink;}
}
/* windows: a deterministic grid; lit ones glow at night */
function dcWins(g,w,px,lit,si){
  const [x,y,W,H,k]=w,sx=0.95*k,sy=1.2*k,ww=0.4*k,wh=0.52*k,nc=Math.max(1,Math.floor((W+0.2*k)/sx)),nr=Math.max(1,Math.floor((H+0.25*k)/sy)),x0=x+(W-(nc-1)*sx-ww)/2,y0=y+(H-(nr-1)*sy-wh)/2;
  if(ww<0.55*px&&!lit)return;
  g.beginPath();let n=0;
  for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){const h=Math.imul(si*131+r*31+c,2654435761)>>>0;if(lit?(h%100)>58:(h%100)<14)continue;g.rect(x0+c*sx,y0+r*sy,ww,wh);n++;}
  if(n)g.fill();
}
function dcRender(g,sc,D,mode){
  const px=D.px,lo=mode==='lo';g.lineJoin='round';g.lineCap='round';
  if(mode==='lit'){
    sc.sh.forEach((s,si)=>{if(s.clip)return;g.globalCompositeOperation='destination-out';g.fillStyle='#000';if(s.line){g.lineWidth=s.lw+s.lp*px;g.stroke(s.p);}else g.fill(s.p);
      g.globalCompositeOperation='source-over';if(s.win){g.fillStyle='#ffd27a';dcWins(g,s.win,px,true,si);}});
    return;
  }
  g.strokeStyle=lo&&D.halo||D.sheet;g.globalAlpha=0.92;
  for(const s of sc.sh){if(s.f==='tree'&&lo)continue;g.lineWidth=(s.line?s.lw+s.lp*px:0)+(lo?2.6:2.2)*px;g.stroke(s.p);}
  g.globalAlpha=1;
  sc.sh.forEach((s,si)=>{
    if(s.clip){g.save();g.beginPath();g.rect(s.clip[0],s.clip[1],s.clip[2],s.clip[3]);g.clip();}
    if(s.line){g.strokeStyle=dcFill(D,s.f,lo);g.lineWidth=s.lw+s.lp*px;g.stroke(s.p);}
    else{g.fillStyle=dcFill(D,s.f,lo);g.fill(s.p);
      if(!lo){if(s.shade&&s.r){g.globalAlpha=D.dk?0.16:0.1;g.fillStyle=D.ink;g.fillRect(s.r[0]+s.r[2]*0.7,s.r[1],s.r[2]*0.3,s.r[3]);g.globalAlpha=1;}
        if(s.win){g.fillStyle=D.ink;g.globalAlpha=0.55;dcWins(g,s.win,px,false,si);g.globalAlpha=1;}
        if(s.ol){g.strokeStyle=D.ink;g.lineWidth=0.85*px;g.stroke(s.p);}}}
    if(s.clip)g.restore();
  });
}

/* ── scenes: a city (skyline, the row of buildings, walls, flag) or a wonder, built once per design ── */
const DC_SCN=new Map(),DC_ROWY=1.3;
function dcSceneCity(sp){
  const key=sp.key;let sc=DC_SCN.get(key);if(sc)return sc;
  const q=dcQ();
  const core=sp.tier>=0?dcCore(q,sp.tier,sp.style,sp.seed):{L:-0.5,R:0.5,top:0,flag:[0,0]};
  const items=sp.row.filter(it=>it.ic!=='walls'),wall=sp.row.find(it=>it.ic==='walls');
  const rk=[1,1,1.08,1.22,1.36,1.5,1.5][Math.max(0,sp.tier)]||1;
  if(items.length){
    const W=items.reduce((s,it)=>s+DC_GLYPH[it.ic].w*rk,0)+(items.length-1)*0.4;let x=-W/2;
    for(const it of items){const G=DC_GLYPH[it.ic];q.oy=DC_ROWY;q.k=rk;
      if(it.p<1){q.clip=[x-0.5,DC_ROWY-G.h*rk*it.p-0.05,G.w*rk+1,G.h*rk*it.p+0.6];G.f(q,x/rk);q.clip=null;q.scaf(x/rk,G.w,G.h*0.92,it.p);}
      else G.f(q,x/rk);
      q.oy=0;q.k=1;x+=G.w*rk+0.4;}
  }
  if(wall){const L=Math.min(core.L,q.x0)-0.6,R=Math.max(core.R,q.x1)+0.6,gy=DC_ROWY+0.9;q.oy=gy;
    if(wall.p<1)q.clip=[L-1,gy-2.6*wall.p-0.05,R-L+2,2.6*wall.p+0.6];
    q.rect('back',L+1,-1.4,R-L-2,1.4,{ol:1});dcRoof(q,{x:L+1,w:R-L-2,h:1.4,roof:'crenel'});
    for(const tx of [L,R-1.4]){q.box('face',tx,1.4,2.3);dcRoof(q,{x:tx,w:1.4,h:2.3,roof:'crenel'});}
    q.path('cut',(p,M)=>{p.moveTo(...M(-0.45,0));p.lineTo(...M(-0.45,-0.75));p.quadraticCurveTo(...M(0,-1.2),...M(0.45,-0.75));p.lineTo(...M(0.45,0));p.closePath();});
    if(wall.p<1){q.clip=null;q.scaf(L,R-L,2.4,wall.p);}
    q.oy=0;}
  if(sp.tier>=0)dcFlag(q,core.flag[0],core.flag[1],sp.tier>=3);
  const gl=Math.min(core.L,q.x0)-0.4,gr=Math.max(core.R,q.x1)+0.4;
  const gy=items.length?DC_ROWY:0;
  if(sp.me){q.rect('roof',gl,gy-0.05,gr-gl,0.62,{ol:1});q.ln('sheet',-1,[[gl+0.3,gy+0.27],[gr-0.3,gy+0.27]]);}
  else q.ln('roof',-1,[[gl,gy],[gr,gy]]);
  sc={sh:q.sh,sm:q.sm,b:[q.x0-0.3,q.y0-0.3,q.x1+0.3,q.y1+0.3]};
  DC_SCN.set(key,sc);if(DC_SCN.size>400)DC_SCN.delete(DC_SCN.keys().next().value);
  return sc;
}
function dcSceneWonder(key,p,launching){
  const k='w|'+key+'|'+p+'|'+(launching?1:0);let sc=DC_SCN.get(k);if(sc)return sc;
  const q=dcQ();
  if(p<1){const tmp=dcQ();dcWonder(tmp,key,false);const H=-tmp.y0,W=tmp.x1-tmp.x0;q.clip=[tmp.x0-0.6,-H*p-0.05,W+1.2,H*p+0.7];dcWonder(q,key,false);q.clip=null;q.scaf(tmp.x0,W,H*0.85,p);
    q.ln('ink',0.2,[[tmp.x1+0.6,0],[tmp.x1+0.6,-H*0.95],[tmp.x0+W*0.3,-H*0.95]]);q.ln('ink',-0.7,[[tmp.x0+W*0.45,-H*0.95],[tmp.x0+W*0.45,-H*p-0.4]]);}
  else dcWonder(q,key,launching);
  sc={sh:q.sh,sm:q.sm,b:[q.x0-0.3,q.y0-0.3,q.x1+0.3,q.y1+0.3]};
  DC_SCN.set(k,sc);return sc;
}

/* sprites: one canvas per design, size band, detail and theme; drawn at the exact size wanted */
const DC_SPR=new Map(),DC_ST={made:0,ms:0,draw:0,items:0,px:0};
function dcSprite(sc,id,u,dpr,D,mode){
  const key=id+'|'+u.toFixed(3)+'|'+dpr+'|'+mode+'|'+D.key;let sp=DC_SPR.get(key);
  if(sp){DC_SPR.delete(key);DC_SPR.set(key,sp);return sp;}
  const t0=performance.now(),[x0,y0,x1,y1]=sc.b,pad=2,W=Math.ceil((x1-x0)*u+pad*2),H=Math.ceil((y1-y0)*u+pad*2);
  const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(W*dpr));c.height=Math.max(1,Math.ceil(H*dpr));
  const g=c.getContext('2d'),ax=pad-x0*u,ay=pad-y0*u;g.setTransform(dpr*u,0,0,dpr*u,dpr*ax,dpr*ay);
  dcRender(g,sc,Object.assign({},D,{px:1/u}),mode);
  sp={cv:c,ax,ay,w:W,h:H};DC_SPR.set(key,sp);DC_ST.px+=c.width*c.height;
  /* at most about 6 million pixels (24 MB) of sprites, oldest first out */
  while(DC_ST.px>6e6&&DC_SPR.size>1){const k0=DC_SPR.keys().next().value,o=DC_SPR.get(k0);DC_ST.px-=o.cv.width*o.cv.height;DC_SPR.delete(k0);}
  DC_ST.made++;DC_ST.ms+=performance.now()-t0;return sp;
}
/* sizes come in bands 20% apart, drawn scaled by at most 10% to the size wanted */
const dcBand=u=>Math.pow(1.2,Math.round(Math.log(u)/Math.log(1.2)));

/* ── where things stand: wonder hexes, geographic buildings and the Great Wall, per territory ── */
const DC_PREF=[1,2,0,3,5,4];
/* cityState checks its memo by hashing every building; within one redraw the answer cannot change */
let dcCSm={T:null,t:0,v:null};
function dcCS(T){const t=performance.now();if(dcCSm.T!==T||dcCSm.n!==S.nation||dcCSm.w!==S.world||t-dcCSm.t>40)dcCSm={T,t,n:S.nation,w:S.world,v:cityState(T)};return dcCSm.v;}
let dcSpotMemo={v:null,r:null};
function dcProg(b,now){if(!b)return 1;if(b.d<=now)return 1;if(b.s>now)return -1;return Math.max(0.05,Math.min(0.98,(now-b.s)/Math.max(1,b.d-b.s)));}
function dcSpots(T){
  const CS=dcCS(T);if(dcSpotMemo.v===CS)return dcSpotMemo.r;
  const now=Date.now(),used=new Set(),r={feat:[],won:[],walls:[],byCell:new Map(),row:new Map()};
  for(const ct of CS.all){used.add(ct.c);}
  for(const x of T.list)used.add(x.cap);
  const note=(c,e)=>{let a=r.byCell.get(c);if(!a)r.byCell.set(c,a=[]);a.push(e);};
  for(const ct of CS.all){
    if(!ct.active)continue;
    const recs=new Map();if(!ct.npc){const own=findNation(ct.fid);const c=own&&cityList(own.n).find(z=>z.c===ct.c);for(const b of (c&&c.b)||[])if(BUILDINGS[b.k])recs.set(b.k,b);}
    const keys=ct.done.concat(ct.prog.filter(b=>b.s<=now).map(b=>b.k)),row=[],seaD=[];
    for(let d=0;d<6;d++){const j=MAP.nbr[ct.c*6+d];if(j>=0&&MAP.T[j]<2)seaD.push(d);}
    seaD.sort((a,b)=>DC_PREF.indexOf(a)-DC_PREF.indexOf(b));
    const free=pred=>{const out=[];for(const [c,dd] of ringCells(ct.c,ct.radius||CITY_DISTRICT)){if(!dd||used.has(c)||T.owner[c]!==ct.hi||MAP.T[c]<2||!pred(c))continue;out.push([c,dd]);}out.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);return out;};
    let seaUsed=-1;
    for(const k of keys){
      const B=BUILDINGS[k];if(!B)continue;const b=recs.get(k)||null,e={ct,k,b};
      if(B.w){
        if(k==='wall'){r.walls.push({...e,o:ct.hi});continue;}
        if(k==='colossus'&&seaD.length){e.cell=ct.c;e.d=seaD[0];seaUsed=e.d;r.won.push(e);note(ct.c,e);continue;}
        /* a neighbouring hex of the city's land, below or beside it first (labels sit above); the Space Port prefers flat ground */
        let spot=-1,bs=1e9;DC_PREF.forEach((d,rk)=>{const j=MAP.nbr[ct.c*6+d];if(j<0||used.has(j)||MAP.T[j]<2||T.owner[j]!==ct.hi)return;const sc=rk+(k==='spaceport'&&MAP.T[j]!==2?2.5:0);if(sc<bs){bs=sc;spot=j;}});
        if(spot<0){const f=free(()=>true);if(f.length)spot=f[0][0];}
        if(spot<0)spot=ct.c;else used.add(spot);
        e.cell=spot;r.won.push(e);note(spot,e);continue;
      }
      const ic=dcIcon(k),geo=DC_GEO[ic];
      if(geo==='coast'&&seaD.length){const d=seaD.find(z=>z!==seaUsed);if(d!=null){e.cell=ct.c;e.d=d;e.ic=ic;seaUsed=d;r.feat.push(e);continue;}}
      if(geo==='hill'||geo==='oil'||geo==='flat'){
        /* a mine stands on an iron deposit of the district when there is one, so you can see it worked */
        const dep=geo==='hill'?free(c=>IRON_DEP[c]>0):[],f=dep.length?dep:free(c=>geo==='hill'?MAP.T[c]>=3:geo==='oil'?CELL_RES.oil[c]>0:MAP.T[c]===2);
        if(f.length){const n=geo==='flat'?Math.min(2,f.length):1;for(let i=0;i<n;i++){const c=f[i][0];used.add(c);const e2={...e,cell:c,ic};r.feat.push(e2);note(c,e2);}continue;}
      }
      row.push(e);
    }
    r.row.set(ct,row);
  }
  dcSpotMemo={v:CS,r};return r;
}

/* ── the static layer: called from drawCities, with the national labels already in boxes ── */
function dcRowOf(ct,SP,now){
  const rr=SP?SP.row.get(ct):null,row=[];
  const src=rr||ct.done.concat(ct.prog.filter(b=>b.s<=now).map(b=>b.k)).filter(k=>BUILDINGS[k]&&!BUILDINGS[k].w).map(k=>({k}));
  for(const e of src){if(!BUILDINGS[e.k]||BUILDINGS[e.k].w)continue;const pr=ct.done.includes(e.k)?1:dcProg(e.b||ct.prog.find(b=>b.k===e.k),now);if(pr<0)continue;row.push({ic:dcIcon(e.k),p:Math.round(pr*10)/10,k:e.k});}
  return row;
}
function dcCitySpec(ct,x,t,isCap,row){
  const style=isCap?dcStyle(x.n):'',seed=hash(ct.fid+':'+ct.c),spec={tier:t,style,seed,row,me:!!x.me};
  spec.key=[t,style,seed,row.map(r=>r.ic+r.p).join(','),x.me?1:0].join('/');return spec;
}
function dcU(Rp,isCap){let u=Math.max(isCap?0.8:0.72,Rp/(isCap?8.5:9.2));if(Rp<14.5)u=Math.min(u,1.6);return Math.min(u,isCap?3.6:3.2);}
/* a capital's national label stands just above its skyline; a label that would cover the skyline
   from a nearby hex moves onto the capital instead (both called from drawMap's label loop) */
let dcCapMemo={cs:null,t:0,m:new Map()};
function dcCapScene(T,i,kind){
  const CS=dcCS(T),now=Date.now();if(dcCapMemo.cs!==CS||now-dcCapMemo.t>3000)dcCapMemo={cs:CS,t:now,m:new Map()};
  const k=i+kind;let v=dcCapMemo.m.get(k);if(!v)dcCapMemo.m.set(k,v=dcCapScene0(T,i,kind));return v;
}
function dcCapScene0(T,i,kind){
  const x=T.list[i],ct=dcCS(T).byCell.get(x.cap)||{c:x.cap,fid:x.id,done:[],prog:[],fi:i,hi:i,cap:true},full=kind!=='mini'&&kind!=='found';
  return dcSceneCity(dcCitySpec(ct,x,capTier(dcPop(x)),true,kind==='mini'?[]:dcRowOf(ct,full?dcSpots(T):null,Date.now())));
}
function dcLift(T,i,s,kind){const t0=performance.now();try{return dcLift0(T,i,s,kind);}finally{DC_ST.hook=(DC_ST.hook||0)+performance.now()-t0;}}
function dcLift0(T,i,s,kind){
  const Rp=s*HEX_R;if(Rp<5||kind==='atlas')return 10;
  try{return Math.max(10,7.5-0.5*Rp-dcCapScene(T,i,kind).b[1]*dcU(Rp,true));}catch(e){return 10;}
}
function dcLabelAt(T,i,s,kind,scr){const t0=performance.now();try{return dcLabelAt0(T,i,s,kind,scr);}finally{DC_ST.hook=(DC_ST.hook||0)+performance.now()-t0;}}
function dcLabelAt0(T,i,s,kind,scr){
  const x=T.list[i],lc=T.label[i],Rp=s*HEX_R;
  if(hexDist(lc,x.cap)<=1)return x.cap;if(Rp<5||kind==='atlas'||hexDist(lc,x.cap)>5)return lc;
  try{const sc=dcCapScene(T,i,kind),u=dcU(Rp,true),[cx,cy]=scr(x.cap),[lx,ly]=scr(lc),ay=cy+0.5*Rp;
    const fs=Math.round(clamp(10.5+Math.sqrt(T.count[i])*0.55,11,19)*clamp(0.8+0.3*s,0.9,1.4)*(typeof axMapL==='function'?axMapL():1)),tw=String(x.n.name||'').length*fs*0.6;
    const a={x:cx+sc.b[0]*u-2,y:ay+sc.b[1]*u-2,w:(sc.b[2]-sc.b[0])*u+4,h:(sc.b[3]-sc.b[1])*u+4},b={x:lx-tw/2-3,y:ly-7-fs,w:tw+6,h:fs+5};
    return dcHit(a,[b])?x.cap:lc;}catch(e){return lc;}
}
let dcCur=null;
function dcCapsDone(g){if(dcCur&&dcCur===g.canvas){dcCur=null;return true;}return false;}
const dcHit=(b,boxes)=>boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h);
let dcClk=0;
function dcLaunchT(e){const P=330+hash(e.ct.fid+':'+e.cell)%150,off=hash(e.ct.fid+'|launch')%P;return (((Date.now()+dcClk)/1000+off)%P);}
function dcLaunching(e){return !mfxRM()&&dcLaunchT(e)<17;}
function dcCities(g,T,scr,off,col,s,boxes){
  const cv=g.canvas,kind=(cv&&cv.dataset&&cv.dataset.map)||'main';
  if(kind==='atlas')return false;
  const t0=performance.now(),dpr=g.getTransform().a||1,Rp=s*HEX_R,band=Rp<5?0:Rp<14.5?1:2,mini=kind==='mini',full=!mini&&kind!=='found';
  const CS=dcCS(T),SP=full&&band>0?dcSpots(T):null,now=Date.now(),out={s,lit:[],smoke:[],launch:[],glow:[],items:[]};
  dcCur=cv;cv._dc=out;
  const pals=new Map(),pal=(x,role,ct)=>{const L=ct?DC_LOOK.f(x,ct):null,k=role+x.col+(L?'|'+x.id:'');let p=pals.get(k);if(!p)pals.set(k,p=dcPal(col,role,x.col,L));return p;};
  const roleOf=x=>x.me?'me':x.npc?'npc':'pl';
  /* a capital's population, looked up once a nation: sorting a hundred of them asked for it a thousand times, for each turn
     of the globe on screen */
  const pops=new Map(),popOf=x=>{let v=pops.get(x);if(v===undefined)pops.set(x,v=dcPop(x));return v;};
  cpFrame(g,T);const caps=[],cpQ=[];T.list.forEach((x,i)=>{if(!T.count[i])return;const [px,py]=scr(x.cap);if(off(px,py))return;caps.push([x,i,px,py]);});
  caps.sort((a,b)=>(b[0].me?1:0)-(a[0].me?1:0)||popOf(b[0])-popOf(a[0]));
  const dot=(x,px,py,t,ct)=>{const r=2.7+0.32*Math.min(t,5)+(x.me?0.9:0),L=ct?DC_LOOK.f(x,ct):null,q=L&&dcPal(col,roleOf(x),x.col,L);
    if(q&&q.lo){g.beginPath();g.arc(px,py,r+(x.me?5.4:3.4),0,Math.PI*2);g.lineWidth=2.6;g.strokeStyle=q.halo||col.ink;g.stroke();g.lineWidth=1.5;g.strokeStyle=q.lo;g.stroke();}
    g.save();g.shadowColor='rgba(0,0,0,.38)';g.shadowBlur=3;g.shadowOffsetY=1.2;g.beginPath();g.arc(px,py,r+1.8,0,Math.PI*2);g.fillStyle=col.sheet;g.fill();g.restore();
    g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fillStyle=col.ink;g.fill();
    if(x.me){g.beginPath();g.arc(px,py,r+3.7,0,Math.PI*2);g.lineWidth=1.3;g.strokeStyle=col.ink;g.stroke();}};
  /* one city: a sprite anchored at its ground line in the lower half of the hex */
  const place=(ct,x,px,py,t,isCap)=>{
    const role=roleOf(x),D=pal(x,role,ct),hi=band===2;
    const spec=dcCitySpec(ct,x,t,isCap,mini||band===0?[]:dcRowOf(ct,SP,now)),row=spec.row,sc=dcSceneCity(spec),u0=dcU(Rp,isCap);
    const tries=[[u0,0.5],[u0,0.82],[u0*0.8,0.82],[u0*0.64,0.85],[u0*0.5,0.88]].map(([u,gy])=>[u,gy,hi&&u>=1.2]);
    for(const [u,gy,h] of tries){
      if(u<0.42)break;const ub=dcBand(u),k=u/ub,ax=px,ay=py+gy*Rp;
      const b={x:ax+(sc.b[0]*ub-2)*k,y:ay+(sc.b[1]*ub-2)*k,w:((sc.b[2]-sc.b[0])*ub+4)*k,h:((sc.b[3]-sc.b[1])*ub+4)*k};
      if(dcHit(b,boxes))continue;
      const mode=h?'hi':'lo',sp=dcSprite(sc,spec.key,ub,dpr,D,mode),X=Math.round((ax-sp.ax*k)*dpr)/dpr,Y=Math.round((ay-sp.ay*k)*dpr)/dpr;
      g.drawImage(sp.cv,X,Y,sp.w*k,sp.h*k);DC_ST.draw++;
      boxes.push({x:b.x+2*k,y:b.y+2*k,w:b.w-4*k,h:b.h-4*k});
      out.items.push({c:ct.c,cap:isCap,tier:t,mode,u,row:row.map(r=>r.k+(r.p<1?'@'+r.p:'')),npc:!!x.npc,me:!!x.me,style:spec.style});
      if(h)out.lit.push({sc,id:spec.key,ub,k,x:ax,y:ay,D});
      if(u*1>=0.9&&sc.sm.length)for(const [sx,sy,sz] of sc.sm)out.smoke.push([ax+sx*u,ay+sy*u,u*sz,hash(spec.key)%97]);
      if(isCap&&t>=3)out.glow.push([ax,ay+sc.b[1]*u*0.45,u*(3+t*1.6)]);
      return {x:ax,y:ay,b};
    }
    return null;
  };
  /* capitals first: they claim their space before cities and wonders */
  for(const [x,i,px,py] of caps){
    const t=capTier(popOf(x)),ct=CS.byCell.get(x.cap)||{c:x.cap,fid:x.id,done:[],prog:[],fi:i,hi:i,cap:true};
    if(band===0){dot(x,px,py,t,ct);continue;}
    {const pl=place(ct,x,px,py,t,true);if(!pl)dot(x,px,py,t,ct);else cpQ.push([ct,pl,px]);}
  }
  /* wonders: landmarks on their hexes, named at mid zoom */
  if(SP){
    const fs=Math.round(clamp(8.5+Rp*0.12,9,11.5));
    for(const e of SP.won){
      const [px,py]=e.d!=null?(()=>{const j=MAP.nbr[e.ct.c*6+e.d],[a,b]=scr(e.ct.c),[c,d]=scr(j);return [(a+c)/2,(b+d)/2+Rp*0.25];})():scr(e.cell);
      if(off(px,py))continue;
      const pr=e.ct.done.includes(e.k)?1:dcProg(e.b,now);if(pr<0)continue;const pq=Math.round(pr*10)/10;
      const x=T.list[e.ct.hi],D=pal(x,roleOf(x)),L=e.k==='spaceport'&&pq>=1&&dcLaunching(e),sc=dcSceneWonder(e.k,pq,L);
      const dim=DC_WONDER_DIM[e.k]||[13,13],u0=Math.min(3.6,Math.max(0.55,Math.min(1.3*Rp/dim[0],1.35*Rp/dim[1])));
      for(const [u,h] of [[u0],[u0*0.8],[u0*0.62]].map(([u])=>[u,band===2&&u>=1.2])){
        const ub=dcBand(u),k=u/ub,ax=px,ay=py+Rp*(e.d!=null?0.2:0.5);
        const b={x:ax+(sc.b[0]*ub-2)*k,y:ay+(sc.b[1]*ub-2)*k,w:((sc.b[2]-sc.b[0])*ub+4)*k,h:((sc.b[3]-sc.b[1])*ub+4)*k};
        if(dcHit(b,boxes))continue;
        const id='w|'+e.k+'|'+pq+'|'+(L?1:0),sp=dcSprite(sc,id,ub,dpr,D,h?'hi':'lo'),X=Math.round((ax-sp.ax*k)*dpr)/dpr,Y=Math.round((ay-sp.ay*k)*dpr)/dpr;
        g.drawImage(sp.cv,X,Y,sp.w*k,sp.h*k);DC_ST.draw++;boxes.push({x:b.x+2*k,y:b.y+2*k,w:b.w-4*k,h:b.h-4*k});
        out.items.push({c:e.cell,wonder:e.k,p:pq,u,mode:h?'hi':'lo',launching:L});
        if(e.k==='spaceport'&&pq>=1)out.launch.push({x:ax-0.1*u,y:ay-0.7*u,u,e});
        if(Rp>=7.5){const nm=pr<1?BUILDINGS[e.k].n+' '+Math.round(pr*100)+'%':BUILDINGS[e.k].n;g.font='italic 600 '+fs+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='alphabetic';const tw=g.measureText(nm).width,lb={x:ax-tw/2-2,y:ay+2,w:tw+4,h:fs+3};
          if(!dcHit(lb,boxes)){boxes.push(lb);mfxLabel(g,nm,ax,ay+fs+1,col,2.6);}}
        break;
      }
    }
  }
  /* other cities: a silhouette that grows with their buildings, and their names */
  const fs=Math.round(11*(typeof axMapL==='function'?axMapL():1)),axMore=(typeof axMapMore==='function'&&axMapMore());
  for(const ct of CS.all){
    if(!ct.active||ct.cap)continue;
    const [px,py]=scr(ct.c);if(off(px,py))continue;
    const x=T.list[ct.hi];let pl=null;
    const two=band>0&&!mini&&DC_LOOK.two(ct);if(band>0&&!mini)pl=place(ct,x,px,py,cityTier(ct,T),two);
    if(!pl){mfxCity(g,px,py,col);if(ct.done.some(k=>BUILDINGS[k]&&BUILDINGS[k].w)){g.beginPath();g.arc(px,py,7,0,Math.PI*2);g.lineWidth=1.4;g.strokeStyle=col.ink;g.stroke();}}
    if(s*HEX_W<(axMore?6:9)||mini)continue;
    g.font='italic 600 '+fs+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='alphabetic';
    const ly=pl?pl.b.y+pl.b.h-1:py+6,nm=(two?'★ ':'')+ct.nm,tw=mapTW(g,nm),b={x:px-tw/2-2,y:ly,w:tw+4,h:fs+3};
    if(dcHit(b,boxes))continue;
    boxes.push(b);mfxLabel(g,nm,px,ly+fs-1,col,3);cpLine(g,ct,T,px,ly+fs+3,Rp,boxes,col);
    if(band>0&&ct.rec&&ct.fn&&ccHas(ct.rec)){const im=ccImg(ct),ch=fs+4,cw=ch*106/126,cb={x:b.x-cw-1,y:ly-1,w:cw,h:ch};if(im&&!dcHit(cb,boxes)){g.drawImage(im,cb.x,cb.y,cw,ch);boxes.push(cb);}}
  }
  /* the working buildings out in the district: cranes on the coast, headframes, derricks */
  if(SP&&Rp>=7){
    for(const e of SP.feat){
      if(e.ic==='field')continue;const pr=e.ct.done.includes(e.k)?1:dcProg(e.b,now);if(pr<0)continue;
      let px,py;if(e.d!=null){const j=MAP.nbr[e.ct.c*6+e.d],[a,b]=scr(e.ct.c),[c,d]=scr(j);px=a+(c-a)*0.62;py=b+(d-b)*0.62+Rp*0.32;}else{[px,py]=scr(e.cell);px-=Rp*0.12;py+=Rp*0.42;}
      if(off(px,py))continue;
      const x=T.list[e.ct.hi],D=pal(x,roleOf(x)),pq=Math.round(pr*10)/10,id='f|'+e.ic+'|'+pq,u=Math.min(2.6,Math.max(0.6,Rp/10)),ub=dcBand(u),k=u/ub;
      let sc=DC_SCN.get(id);if(!sc){const q=dcQ(),G=DC_GLYPH[e.ic];if(pq<1){q.clip=[-G.w/2-0.5,-G.h*pq-0.05,G.w+1,G.h*pq+0.6];G.f(q,-G.w/2);q.clip=null;q.scaf(-G.w/2,G.w,G.h*0.9,pq);}else G.f(q,-G.w/2);sc={sh:q.sh,sm:q.sm,b:[q.x0-0.3,q.y0-0.3,q.x1+0.3,q.y1+0.3]};DC_SCN.set(id,sc);}
      const b={x:px+(sc.b[0]*ub-2)*k,y:py+(sc.b[1]*ub-2)*k,w:((sc.b[2]-sc.b[0])*ub+4)*k,h:((sc.b[3]-sc.b[1])*ub+4)*k};
      if(dcHit(b,boxes))continue;
      const sp=dcSprite(sc,id,ub,dpr,D,band===2?'hi':'lo');g.drawImage(sp.cv,Math.round((px-sp.ax*k)*dpr)/dpr,Math.round((py-sp.ay*k)*dpr)/dpr,sp.w*k,sp.h*k);DC_ST.draw++;
      boxes.push({x:b.x+2*k,y:b.y+2*k,w:b.w-4*k,h:b.h-4*k});out.items.push({c:e.cell,feat:e.k,ic:e.ic,p:pq});
    }
  }
  cpCapLines(g,T,cpQ,Rp,boxes,col,mini);DC_ST.items=out.items.length;DC_ST.last=performance.now()-t0;
  return true;
}

/* farm fields: strips on the flat hexes beside the city, under the borders */
function dcFields(M){
  const {g,T,s,x0,x1,y0,y1,col}=M,R=s*HEX_R;if(R<4)return;
  const SP=dcSpots(T),now=Date.now(),dk=rlfDark(col);let any=false;
  for(const e of SP.feat){
    if(e.ic!=='field')continue;const c=e.cell,x=MAP.cx[c],y=MAP.cy[c];if(x<x0||x>x1||y<y0||y>y1)continue;
    const pr=e.ct.done.includes(e.k)?1:dcProg(e.b,now);if(pr<0)continue;any=true;
    const pA=new Path2D(),pB=new Path2D(),h=hash('f'+c),a=((h%6)*30+15)*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),n=Math.max(1,Math.round(7*pr)),rr=HEX_R*0.8;
    for(let i=-3;i<n-3;i++){const o=i*2.3+0.4,P=(u,v)=>[x+ca*u-sa*v,y+sa*u+ca*v],dst=(i&1)?pB:pA,a1=P(-rr,o),a2=P(rr,o),a3=P(rr,o+1.9),a4=P(-rr,o+1.9);dst.moveTo(...a1);dst.lineTo(...a2);dst.lineTo(...a3);dst.lineTo(...a4);dst.closePath();}
    g.save();g.beginPath();hexPath(g,c,HEX_R*0.86);g.clip();
    g.globalAlpha=dk?0.15:0.11;g.fillStyle=col.ink;g.fill(pA);g.globalAlpha=dk?0.22:0.2;g.fillStyle=dk?'#c9b46a':'#b08d2e';g.fill(pB);
    if(R>=9){g.globalAlpha=0.28;g.strokeStyle=col.ink;g.lineWidth=0.6/s;g.stroke(pA);}
    g.restore();g.globalAlpha=1;
  }
  return any;
}
/* the Great Wall: crenellated along every edge of the nation's border, coast and colonies included, in map units
   (its 12% covers every hex held, so the drawing does too). Lines run outward from the border nearest the capital,
   so a wall under construction rises there first and spreads round. */
const dcWallMemo=new WeakMap();
function dcWallGeo(T,o){
  let m=dcWallMemo.get(T);if(!m)dcWallMemo.set(T,m=new Map());if(m.has(o))return m.get(o);
  const cap=T.list[o].cap,E=[];let a0=-1,b0=1e9,s0=-1,t0=1e9;
  for(let c=0;c<MAP.N;c++){if(T.owner[c]!==o)continue;for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0&&T.owner[j]===o)continue;E.push([c,d,0]);
    const h=hexDist(c,cap);if(j>=0&&MAP.T[j]>=2){if(h<b0){b0=h;a0=c;}}else if(h<t0){t0=h;s0=c;}}}
  if(!E.length){m.set(o,null);return null;}
  if(a0<0)a0=s0;for(const e of E)e[2]=hexDist(e[0],a0);
  E.sort((a,b)=>a[2]-b[2]||a[0]-b[0]||a[1]-b[1]);
  const lines=E.map(([c,d])=>{const x=MAP.cx[c],y=MAP.cy[c],k=(d+1)%6;return [x+HCX[d]*HEX_R,y+HCY[d]*HEX_R,x+HCX[k]*HEX_R,y+HCY[k]*HEX_R,x,y];});
  const g={lines,cells:new Set(E.map(e=>e[0]))};m.set(o,g);return g;
}
function dcWalls(M){
  const {g,T,s,col}=M,SP=dcSpots(T),now=Date.now();if(!SP.walls.length)return;
  /* a whole border is long: only the stretches in view are drawn */
  const vw=M.x0!=null&&M.x1!=null&&M.y0!=null&&M.y1!=null,mg=HEX_R*2,inView=(ax,ay,bx,by)=>!vw||!(Math.max(ax,bx)<M.x0-mg||Math.min(ax,bx)>M.x1+mg||Math.max(ay,by)<M.y0-mg||Math.min(ay,by)>M.y1+mg);
  for(const e of SP.walls){
    const pr=e.ct.done.includes('wall')?1:dcProg(e.b,now);if(pr<0)continue;const G=dcWallGeo(T,e.o);if(!G)continue;
    const n=Math.max(1,Math.ceil(G.lines.length*pr)),L=G.lines.slice(0,n),p=new Path2D(),mer=new Path2D(),tw=new Path2D(),hx=s*HEX_W,W=hx<9?1.6/s:Math.max(1.5,Math.min(0.42*HEX_R,(1.2+hx*0.07)/s));
    const pts=new Map();
    for(const [ax,ay,bx,by,cx,cy] of L){if(!inView(ax,ay,bx,by))continue;p.moveTo(ax,ay);p.lineTo(bx,by);
      for(const [x,y] of [[ax,ay],[bx,by]]){const k=Math.round(x*2)+','+Math.round(y*2);pts.set(k,[x,y]);}
      if(hx>=14){const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len,sg=((ax+bx)/2-cx)*nx+((ay+by)/2-cy)*ny>0?1:-1,m=Math.max(3,Math.round(len/(W*1.3)));
        for(let i=1;i<m;i+=2){const t0=i/m,t1=(i+0.75)/m,o0=sg*W*0.5,o1=sg*W*0.95;mer.moveTo(ax+dx*t0+nx*o0,ay+dy*t0+ny*o0);mer.lineTo(ax+dx*t0+nx*o1,ay+dy*t0+ny*o1);mer.lineTo(ax+dx*t1+nx*o1,ay+dy*t1+ny*o1);mer.lineTo(ax+dx*t1+nx*o0,ay+dy*t1+ny*o0);mer.closePath();}}}
    if(hx>=9){let j=0;for(const [x,y] of pts.values()){if(j++%2)continue;const r=W*0.95;tw.moveTo(x+r,y);tw.arc(x,y,r,0,Math.PI*2);}}
    const stone=dcMix(col.sheet,col.ink,rlfDark(col)?0.28:0.22);
    g.lineJoin='round';g.lineCap='butt';
    g.strokeStyle=col.ink;g.lineWidth=W+(hx<9?0:1.8/s);g.stroke(p);
    if(hx>=9){g.strokeStyle=stone;g.lineWidth=W;g.stroke(p);g.fillStyle=stone;g.fill(mer);g.lineWidth=0.9/s;g.strokeStyle=col.ink;g.stroke(mer);g.fillStyle=stone;g.fill(tw);g.lineWidth=1.1/s;g.stroke(tw);}
    if(pr<1&&L.length){const [,,bx,by]=L[L.length-1];g.beginPath();g.arc(bx,by,W*1.4,0,Math.PI*2);g.setLineDash([2/s,1.5/s]);g.lineWidth=1/s;g.strokeStyle=col.ink;g.stroke();g.setLineDash([]);}
  }
}
const dcTimed=f=>(...a)=>{const t0=performance.now();try{return f(...a);}finally{DC_ST.hook=(DC_ST.hook||0)+performance.now()-t0;}};
MAP_LAYERS.push({stage:'land',kinds:['main','visit'],draw:dcTimed(dcFields)});
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:dcTimed(dcWalls)});

/* ── the overlay: lit windows at night, chimney smoke and the occasional launch ── */
function dcNightAt(f,x){const Wp=2.5*MAP.W,xs=MAP.W*0.5-Wp*mfxPhase(),c=Math.cos(2*Math.PI*((x-f.ox)/f.s-xs)/Wp);return mfxSm(0.2,-0.34,c);}
function dcSmoke(f,g,t,rm){
  const S=f.dc.smoke;if(!S.length)return;if(rm)t=0;const dk=f.dk,ps=[new Path2D(),new Path2D(),new Path2D()];
  for(const [x,y,u,sd] of S){for(let i=0;i<5;i++){const ph=rm?(i+0.5)/5:((t*0.11+i/5+sd*0.013)%1),dy=ph*7*u,dx=ph*ph*4.5*u+Math.sin(t*0.6+i*1.7+sd)*0.35*u,r=(0.45+ph*1.5)*u,a=(1-ph)*Math.min(1,ph*6);
    const P=ps[a>0.62?2:a>0.32?1:0];P.moveTo(x+dx+r,y-dy);P.arc(x+dx,y-dy,r,0,Math.PI*2);}}
  g.fillStyle=dk?'#a9b3b0':'#6d7471';const A=dk?[0.1,0.18,0.26]:[0.1,0.17,0.24];for(let q=0;q<3;q++){g.globalAlpha=A[q];g.fill(ps[q]);}g.globalAlpha=1;
}
function dcLaunchDraw(f,g){
  for(const L of f.dc.launch){
    const tt=dcLaunchT(L.e),on=tt<17,st=L.e.cell+'';f.dcL=f.dcL||{};
    if((f.dcL[st]||false)!==on){f.dcL[st]=on;schedule(f.cv);}
    if(!on)continue;
    const u=L.u,x=L.x,y=L.y,asc=tt<2?0:Math.pow((tt-2)/10,2)*60*u,ry=y-8*u-asc,fade=tt<13?1:Math.max(0,1-(tt-13)/4);
    g.fillStyle=f.dk?'#c9d0ce':'#8a8f8c';
    for(let i=0;i<7;i++){const a=Math.min(tt,6)/6,r=(1.3+i*0.35)*u*(0.6+a),ox=(i-3)*1.4*u*a;g.globalAlpha=0.22*fade*(1-i*0.08);g.beginPath();g.arc(x+ox,y-r*0.4,r,0,Math.PI*2);g.fill();}
    if(tt>=2&&tt<13){g.globalAlpha=0.5*fade;g.strokeStyle=f.dk?'#d6dcda':'#9a9f9c';g.lineWidth=1.6*u;g.beginPath();g.moveTo(x,y-2*u);g.lineTo(x,ry+8*u);g.stroke();
      g.globalAlpha=1;g.fillStyle='#ffcf6a';g.beginPath();g.moveTo(x-0.6*u,ry+8*u);g.lineTo(x,ry+11*u);g.lineTo(x+0.6*u,ry+8*u);g.fill();
      g.fillStyle=f.col.ink;g.beginPath();g.moveTo(x-0.8*u,ry+8*u);g.lineTo(x-0.8*u,ry+1.2*u);g.lineTo(x,ry-1.2*u);g.lineTo(x+0.8*u,ry+1.2*u);g.lineTo(x+0.8*u,ry+8*u);g.fill();}
    g.globalAlpha=1;
  }
}
const DC_LAYER={
  build(f){const d=f.cv._dc;f.dc=d&&Math.abs(d.s-f.s)<1e-9?d:null;},
  busy(f,rm){return !rm&&!!(f.dc&&(f.dc.smoke.length||f.dc.launch.length));},
  draw(f,g,t,rm){
    const d=f.dc;if(!d)return;
    if(mfxNightOn&&(d.lit.length||d.glow.length)){
      if(mfxSprite)for(const [x,y,r] of d.glow){const n=dcNightAt(f,x);if(n<0.15)continue;g.globalAlpha=Math.min(1,(n-0.15)*1.3)*(f.dk?0.34:0.28);g.drawImage(mfxSprite,x-r*1.5,y-r*1.2,r*3,r*2.4);}
      for(const it of d.lit){const n=dcNightAt(f,it.x);if(n<0.1)continue;const sp=dcSprite(it.sc,it.id,it.ub,f.dpr,it.D,'lit');g.globalAlpha=Math.min(1,(n-0.1)*1.5);g.drawImage(sp.cv,it.x-sp.ax*it.k,it.y-sp.ay*it.k,sp.w*it.k,sp.h*it.k);}
      g.globalAlpha=1;
    }
    dcSmoke(f,g,t,rm);
    if(!rm&&d.launch.length)dcLaunchDraw(f,g);
  }
};
MFX_LAYERS.push(DC_LAYER);

/* ── tips, the side panel, the legend and How to play ── */
function dcDate(t){try{const d=new Date(t),y=new Date().getFullYear();return d.toLocaleDateString('en-GB',d.getFullYear()===y?{day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'});}catch(e){return '';}}
function dcWonderLine(e,T,now){
  const B=BUILDINGS[e.k],of=e.k==='wall'?T.list[e.o].n.name:e.ct.nm,pr=e.ct.done.includes(e.k)?1:dcProg(e.b,now);
  if(pr<0)return '';
  const nm=(/^the /i.test(B.n)?'':'The ')+B.n+' of '+of;
  if(pr<1)return nm+', '+Math.round(pr*100)+'% built, ready in '+fmtDur(e.b.d-now);
  return nm+(e.b&&e.b.d?', completed '+dcDate(e.b.d):'');
}
function dcCityLine(ct,T){
  const t=cityTier(ct,T);
  if(ct.cap){const x=T.list[ct.fi>=0?ct.fi:ct.hi];return ct.nm+', '+tierPhrase(t,dcPop(x));}
  const n=ct.done.length;return ct.nm+', '+tierPhrase(t,cpPop(ct,T))+' with '+(n?n+' building'+(n===1?'':'s'):'no buildings yet');
}
MAP_TIP.push(ctx=>{
  if(ctx.cell<0||ctx.kind==='atlas'||ctx.kind==='mini')return null;
  const T=mapTerr(ctx.kind),CS=cityState(T),ct=CS.byCell.get(ctx.cell),now=Date.now(),out=[];
  if(ct){const t=cityTier(ct,T),pop=cpPop(ct,T);out.push(cap1(tierPhrase(t,pop)));
    const pg=ct.prog.find(b=>b.s<=now&&BUILDINGS[b.k]);if(pg)out.push('building '+(BUILDINGS[pg.k].w?'the ':'a ')+BUILDINGS[pg.k].n+', '+Math.round(dcProg(pg,now)*100)+'%');}
  if(ctx.kind==='main'||ctx.kind==='visit'){const SP=dcSpots(T);
    for(const e of SP.byCell.get(ctx.cell)||[]){if(BUILDINGS[e.k].w){const l=dcWonderLine(e,T,now);if(l)out.push(l);}else if(e.cell!==e.ct.c&&!ct)out.push(BUILDINGS[e.k].n+' of '+e.ct.nm);}
    for(const e of SP.walls){const G=dcWallGeo(T,e.o);if(G&&G.cells.has(ctx.cell)){const l=dcWonderLine(e,T,now);if(l)out.push(l);}}}
  return out.join(' · ')||null;
});
function dcPanelFor(T,i,now){
  const x=T.list[i],CS=cityState(T),SP=dcSpots(T),out=[],t=capTier(dcPop(x)),cap=CS.byCell.get(x.cap);
  out.push(`<p class="dc-pl"><img class="dc-ico" src="${dcIconURL('t'+t)}" alt="" width="34" height="22"><span>${esc((cap?cap.nm:x.n.capital)||'The capital')}, ${esc(tierPhrase(t,dcPop(x)))}.${x.me&&t+1<CAP_TIERS.length?` It becomes ${esc(tierPhrase(t+1))} at ${esc(fmtPopShort(CAP_TIERS[t+1].p))}.`:''}${DC_STYLE_N[dcStyle(x.n)]?` Its skyline has ${esc(DC_STYLE_N[dcStyle(x.n)])}.`:''}</span></p>`);
  const ws=SP.won.concat(SP.walls).filter(e=>e.ct.hi===i||e.o===i).map(e=>dcWonderLine(e,T,now)).filter(Boolean);
  if(ws.length)out.push(`<ul class="dc-wl">${ws.map(l=>`<li>${esc(l)}.</li>`).join('')}</ul>`);
  return out.join('');
}
MAP_PANEL.push(ctx=>{
  if(!S.nation||cellOf(S.nation.loc)<0||(S.mapSite!=null&&SITES[S.mapSite]))return '';
  const T=territory(),now=Date.now(),mi=T.byId[myId()];let h='';
  if(ctx.sel!=null&&T.byId[ctx.sel]!==undefined&&S.mapTarget==null)h=dcPanelFor(T,T.byId[ctx.sel],now);
  else if(ctx.cell!=null){const ct=cityState(T).byCell.get(ctx.cell),SP=dcSpots(T);
    if(ct)h+=`<p class="dc-pl"><img class="dc-ico" src="${dcIconURL('t'+cityTier(ct,T))}" alt="" width="34" height="22"><span>${esc(dcCityLine(ct,T))}.</span></p>`;
    const ws=(SP.byCell.get(ctx.cell)||[]).filter(e=>BUILDINGS[e.k].w).concat(SP.walls.filter(e=>{const G=dcWallGeo(T,e.o);return G&&G.cells.has(ctx.cell);})).map(e=>dcWonderLine(e,T,now)).filter(Boolean);
    if(ws.length)h+=`<ul class="dc-wl">${ws.map(l=>`<li>${esc(l)}.</li>`).join('')}</ul>`;}
  else if(mi!==undefined&&S.mapClaim==null&&S.mapTarget==null)h=dcPanelFor(T,mi,now);
  return h?`<div class="dc-panel">${h}</div>`:'';
});
/* legend pictures come from the same drawings, cached per theme. They are read back at once, so they are drawn by the
   processor: from the graphics chip, busy with the map just then, one of them could take 0.4 s (30 December 2026) */
const DC_ICO=new Map();
function dcIconURL(id){
  const cs=getComputedStyle(document.documentElement),C=k=>cs.getPropertyValue(k).trim(),col={ink:C('--ink'),sheet:C('--sheet'),accent:C('--accent'),down:C('--down'),stamp:C('--stamp'),land:C('--land')};
  const key=id+'|'+col.ink+col.sheet+col.accent;let v=DC_ICO.get(key);if(v)return v;
  try{
    const D=Object.assign(dcPal(col,'pl',dcMix(col.stamp,col.sheet,0.1)),{}),c=document.createElement('canvas'),W=68,H=44;c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});
    if(id==='wall'||id==='smoke'){const u=2;g.setTransform(u,0,0,u,0,0);g.lineJoin='round';
      if(id==='wall'){const P=[[2,15],[8,11],[14,15],[20,11],[26,15],[32,11]];g.lineWidth=4.2;g.strokeStyle=D.ink;g.beginPath();P.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.lineWidth=2.6;g.strokeStyle=D.back;g.stroke();
        g.fillStyle=D.back;g.strokeStyle=D.ink;g.lineWidth=0.7;for(const [x,y] of [P[0],P[2],P[4]]){g.beginPath();g.arc(x,y,2.3,0,Math.PI*2);g.fill();g.stroke();}}
      else{const q=dcQ();DC_GLYPH.chimney.f(q,0);g.setTransform(3,0,0,3,9,40);dcRender(g,{sh:q.sh},Object.assign({},D,{px:1/3}),'hi');g.setTransform(2,0,0,2,0,0);g.fillStyle=D.dk?'#a9b3b0':'#6d7471';
        for(const [x,y,r,a] of [[16.3,9.5,1.6,0.5],[18.5,6.5,2.2,0.4],[21.5,4,2.8,0.3],[6.7,12.5,1.3,0.45],[8.5,10,1.9,0.35]]){g.globalAlpha=a;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}g.globalAlpha=1;}
      v=c.toDataURL();DC_ICO.set(key,v);return v;}
    let sc;if(id[0]==='t'){const t=+id.slice(1);sc=dcSceneCity({key:'ico'+id,tier:t,style:'',seed:7,row:[],me:false});}
    else if(id[0]==='w')sc=dcSceneWonder(id.slice(2),1,false);
    else{const q=dcQ(),G=DC_GLYPH[id.slice(2)]||DC_GLYPH.generic;G.f(q,-G.w/2);sc={sh:q.sh,sm:[],b:[q.x0-0.3,q.y0-0.3,q.x1+0.3,q.y1+0.3]};}
    const [x0,y0,x1,y1]=sc.b,u=Math.min((W-4)/(x1-x0),(H-4)/(y1-y0),id[0]==='t'?3.2:99);
    g.setTransform(u,0,0,u,W/2-(x0+x1)/2*u,H-3-y1*u);dcRender(g,sc,Object.assign({},D,{px:1/u}),'hi');v=c.toDataURL();
  }catch(e){v='';}
  DC_ICO.set(key,v);return v;
}
/* the key's pictures are made when the key is seen: some fifty of them, in a fold within a fold, held up every first
   opening of the map (30 December 2026) */
let dcLegOn=false;
const dcLegImg=id=>`<img data-dci="${id}"${dcLegOn?` src="${dcIconURL(id)}"`:''} alt="" width="34" height="22">`;
document.addEventListener('toggle',e=>{
  if(dcLegOn||!e.target||!e.target.open)return;const im=[...document.querySelectorAll('.dc-leg[open] img[data-dci]')].filter(x=>!x.closest('details:not([open])'));
  if(im.length){dcLegOn=true;for(const x of im)x.src=dcIconURL(x.dataset.dci);}},true);
function dcLegend(){
  let open=false;try{open=localStorage.getItem('statehood.mapopt.dcLeg')==='1';}catch(e){}
  const tiers=CAP_TIERS.map((x,t)=>`<span class="dc-lg">${dcLegImg('t'+t)}<span><b>${esc(cap1(x.n))}</b><small>${t?esc(fmtPopShort(x.p))+' and over':'under '+fmtPopShort(CAP_TIERS[1].p)}</small></span></span>`).join('');
  const seen=new Set(),blds=Object.keys(BUILDINGS).filter(k=>!BUILDINGS[k].w).map(k=>{const ic=dcIcon(k);return [ic,BUILDINGS[k].n];}).filter(([ic,n])=>{const k=ic+n;if(seen.has(k))return false;seen.add(k);return true;});
  const won=Object.keys(BUILDINGS).filter(k=>BUILDINGS[k].w);
  return `<details class="dc-leg"${open?' open':''}><summary>Cities, buildings and wonders</summary>
    <p class="dc-lg-note">Every city grows with its own population, and the capital is always the largest. Close up, every building stands by its city, and scaffolding means work in progress.</p>
    <div class="dc-lg-row">${tiers}</div>
    <p class="dc-lg-h">Buildings</p>
    <div class="dc-lg-grid">${blds.map(([ic,n])=>`<span class="dc-lg">${dcLegImg('g:'+ic)}${esc(n)}</span>`).join('')}<span class="dc-lg">${dcLegImg('smoke')}Smoke: industry at work</span></div>
    <p class="dc-lg-h">Wonders</p>
    <div class="dc-lg-grid">${won.map(k=>`<span class="dc-lg">${dcLegImg(k==='wall'?'wall':'w:'+k)}${esc(BUILDINGS[k].n)}</span>`).join('')}</div></details>`;
}
MAP_LEGEND.push(dcLegend);
document.addEventListener('toggle',e=>{const el=e.target;if(el&&el.classList&&el.classList.contains('dc-leg'))try{localStorage.setItem('statehood.mapopt.dcLeg',el.open?'1':'0');}catch(_){}},true);
HELP_EXT.push({k:'skylines',t:'Cities on the map',body:()=>`<p>Zoom in on the map and every capital is drawn as a little skyline that grows with its own population: ${CAP_TIERS.map((x,t)=>`<b>${esc(x.n)}</b> ${t?'from '+esc(fmtPopShort(x.p)):'under '+fmtPopShort(CAP_TIERS[1].p)}`).join(', ')}. Its style follows the nation’s character: domes and spires for a devout people, chimneys for heavy industry, observatories for science, roof gardens for green nations and battlements for militarists.</p>
  <p>Other cities grow the same way, each with its own population. Every building appears beside its city: fields on flat land for farm estates, headframes on the hills, derricks on the oil and cranes on the coast. Scaffolding means work in progress, and the overlay shows chimney smoke and, at night, lit windows. Wonders stand as landmarks on a hex next to their city; the Great Wall runs round your whole border, coast included. Hover over a city or a wonder for its size and story.</p>`});

