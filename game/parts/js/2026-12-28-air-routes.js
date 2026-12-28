/*@eager: the Airport's tiers and its routes' output, oil and trade count in every city and economy from the first page on*/
/* ───────── air routes (28 December 2026; docs/air-routes.md) ─────────
   The owner asked for an Airport with tiers and specialisations, trade routes and joint ventures by air, a range that
   grows as the Airport is upgraded, and a page of its own that shows the routes, and picked parts 1 and 2 of the list:
   - three tiers (BTIER.airport): the Airport, the International Airport in one of three lines (Freight Terminal,
     Passenger Terminal, Engineering Base) and the Intercontinental Airport, which does the work of all three. How far
     each reaches, and how many routes may start from it (its gates), is AIR_RULES (0050). The longer reach of the two
     Airports counts, so a large nation can open a route to a newcomer. A computer nation's capital always has an
     Airport, of tier I.
   - n.air, the routes a nation keeps, at most AIR_RULES.max: [{id, k, a, b, t, reg, to?, d?}], from its Airport on hex a
     to the Airport on hex b, opened at t in region reg. k is
       own   between two of its own cities: AIR_RULES.own more output in both, and a city linked by air to the capital
             is as content as one linked by road (mpLinkedLine). Land cut off from the capital stays cut off: that is a
             matter of roads, bridges and tunnels (mpNets), and it goes on costing what it did.
       pax   passengers to an Airport of nation `to`: goods a day by the other's Tourism, for both.
       deal  the trade deal d with nation `to`: no navy can blockade it, and a Freight Terminal delivers more of it.
     A route takes a gate of the Airport it starts from, and burns oil by its distance, paid by the nation that flies it.
     A joint air route is a joint venture (JV_RULES, kind air): it takes no gate, and the two share its oil.
   - airList says which routes fly: one whose Airports are gone, too far apart or short of a gate, or whose nations are at
     war or under an embargo, is grounded. It keeps its gate, burns nothing, gives nothing, and flies again by itself
     when what grounded it is over.
   Everything is worked out from the nations' shared records, so both sides and every visitor agree; as with trade, the
   server checks nothing of it but the joint routes (functions/ventures.js). The page is a lazy file (game/lazy/
   airroutes.js); the menu, the notices and the words on the Cities and Trade pages are in 2026-12-28-air-words.js.
   What each does is the owner's pick; the numbers are mine: tune them freely. */
Object.assign(BTIER,{airport:{
  /* each line starts at about what gold tier I gives (20 goods a day for 2 oil) and doubles again by gold II */
  2:{n:'International Airport',cost:{goods:250,iron:200,oil:200,timber:120},h:24,ug:2,uh:1.5,lines:{
    freight:{n:'Freight Terminal',s:`goods +24 a day, one more trade deal slot, and ${Math.round(AIR_RULES.cargo*100)}% more of every deal it flies`,
      d:`Goods +24 a day and one more trade deal slot. A trade deal sent by air from here delivers ${Math.round(AIR_RULES.cargo*100)}% more. Uses 2 oil a day, however many upgrades it has.`,res:{goods:[0,24]},up:{oil:2},once:{tour:2},ow:'Tourism +2'},
    passenger:{n:'Passenger Terminal',s:`goods +18 a day, city mood +2, Tourism +5 on opening, and half as much again from its passenger routes`,
      d:`Goods +18 a day and city mood +2; Tourism +5 on opening. Passenger routes at this Airport earn ${Math.round((AIR_RULES.term-1)*100)}% more. Uses 2 oil a day, however many upgrades it has.`,res:{goods:[0,18]},up:{oil:2},mood:2,once:{tour:5},ow:'Tourism +5'},
    eng:{n:'Engineering Base',s:`goods +18 a day, flights that reach ${AIR_RULES.eng} hexes further, and routes that burn half the oil`,
      d:`Goods +18 a day. Flights from here reach ${AIR_RULES.eng} hexes further and burn half the oil. Uses 2 oil a day, however many upgrades it has.`,res:{goods:[0,18]},up:{oil:2},once:{sci:1},ow:'science +1'}}},
  /* one line for now: tier III's own specialisations are part 3 of the list, which the owner has not picked. It does what
     all three tier II lines do, so that no Airport loses what it was. */
  3:{n:'Intercontinental Airport',cost:{food:2500,goods:1000,oil:800,iron:500},fix:1,gold:5,h:32,ug:3,uh:2,ugg:[4,8,15,25,38],lines:{
    world:{n:'Intercontinental Airport',s:'goods +32 a day, flights to every nation of the region, and the work of all three terminals',
      d:`Goods +32 a day, one more trade deal slot and city mood +2. Its flights reach the whole region and burn half the oil, its passenger routes earn ${Math.round((AIR_RULES.term-1)*100)}% more, and a trade deal sent by air from here delivers ${Math.round(AIR_RULES.cargo*100)}% more. Uses 3 oil a day, however many upgrades it has.`,res:{goods:[0,32]},up:{oil:3},mood:2}}}
}});

const AIR_KINDS=['own','pax','deal'],AIR_ID=/^air-[a-z0-9]{4,24}$/;
/* the routes a record keeps, cleaned: those of the region it lives in. The hexes are checked against no map here (a
   nation of another region is read too); airList does that */
function airClean(v,reg){
  const out=[],ids=new Set(),cell=c=>Number.isInteger(c)&&c>=0&&c<1e7,uid=x=>typeof x==='string'&&x.length>0&&x.length<=128;
  for(const e of Array.isArray(v)?v.slice(0,AIR_RULES.max*2):[]){
    if(!e||typeof e!=='object'||typeof e.id!=='string'||!AIR_ID.test(e.id)||ids.has(e.id)||!AIR_KINDS.includes(e.k)||!cell(e.a)||!cell(e.b)||e.a===e.b||!Number.isFinite(e.t)||e.reg!==reg)continue;
    if(e.k!=='own'&&!uid(e.to)||e.k==='deal'&&!uid(e.d))continue;
    ids.add(e.id);out.push({id:e.id,k:e.k,a:e.a,b:e.b,t:e.t,reg:e.reg,...(e.k==='own'?{}:{to:e.to}),...(e.k==='deal'?{d:e.d}:{})});
    if(out.length>=AIR_RULES.max)break;}
  return out;
}
NORM_HOOKS.push((n,d)=>{const L=airClean(d&&d.air,n.reg);if(L.length)n.air=L;else delete n.air;});

/* ── the Airports of the region ── */
const airGates=t=>AIR_RULES.gates[clamp(t|0,1,3)];
function airRange(t,ln,u){return t>=3?Infinity:AIR_RULES.range[t]+AIR_RULES.step[t]*clamp(u|0,0,CX_UG_MAX)+(ln==='eng'?AIR_RULES.eng:0);}
/* does this Airport do the work of a line: tier III does all three's */
const airIs=(p,ln)=>!!p&&(p.t>=3||p.t===2&&p.ln===ln);
/* a record's finished Airport in city c: {t, ln, u}, or null */
function airBld(c,now){const b=(c&&Array.isArray(c.b)?c.b:[]).find(b=>b&&b.k==='airport'&&b.d<=now);if(!b)return null;const q=cxTier(b,now);return {t:q.t,ln:q.t===2?bTierLineKey('airport',2,q.ln):'',u:cxUps(b,now)};}
/* every working Airport, from the records and the map alone: a city's mood asks while cityState is still working the
   cities out. at: hex → {c, nm, fi (whose record), hi (who holds it), t, ln, u, range, gates, npc}; of: nation → its
   Airports. Kept for the minute, and until your nation or the others' change. */
function airPorts(T,now=Date.now()){
  const k=Math.floor(now/60000)+'|'+npcRev+'|'+num0(S.nation&&S.nation.updatedAt),m=AIR.memo.get(T);
  if(m&&m.k===k&&m.n===S.nation&&m.w===S.world)return m;
  const v={k,n:S.nation,w:S.world,at:new Map(),of:new Map(),fly:new Map(),deals:null,byDeal:null};
  const put=(fi,c,nm,q,npc)=>{const o=T.owner[c];if(!(o>=0&&(o===fi||T.occ[c]===1)))return;const old=v.at.get(c);if(old&&old.fi===old.hi)return;
    v.at.set(c,{c,nm,fi,hi:o,t:q.t,ln:q.ln,u:q.u,range:airRange(q.t,q.ln,q.u),gates:airGates(q.t),npc:!!npc});};
  T.list.forEach((x,fi)=>{
    if(x.npc){for(const c of npcCities(x.id))if((c.cap||(c.b||[]).includes('airport'))&&!(typeof npcGone==='function'&&npcGone(x.id,c)))put(fi,c.c,c.nm,{t:1,ln:'',u:0},true);return;}
    for(const c of cityList(x.n)){const q=airBld(c,now);if(q)put(fi,c.c,cityLabel(x.n,c),q);}
  });
  for(const p of v.at.values()){const L=v.of.get(p.hi);if(L)L.push(p);else v.of.set(p.hi,[p]);}
  AIR.memo.set(T,v);return v;
}
const airReach=(A,B)=>Math.max(A.range,B.range);
/* two Airports, held by nations ia and ib, one within reach of the other (a joint air route's: jvWhole) */
function airPairOk(T,ca,ia,cb,ib,now){const P=airPorts(T,now).at,A=P.get(ca),B=P.get(cb);return !!A&&!!B&&A.hi===ia&&B.hi===ib&&hexDist(ca,cb)<=airReach(A,B);}
/* the best pair of Airports for a joint air route between nations i and j, or the pair chosen on the Air routes page: the
   nearest within reach. Only in cities of their own founding or keeping: the server reads the two saved records. */
function airJvSite(T,i,j){
  const P=airPorts(T),own=x=>(P.of.get(x)||[]).filter(p=>p.fi===p.hi),them=T.list[j],pick=JV.air;let best=null,bd=1e9,near=1e9;
  if(!own(i).length)return {why:'A joint air route starts at a finished Airport of yours.'};
  if(!own(j).length)return {why:`${them.n.name} has no finished Airport.`};
  for(const A of own(i))for(const B of own(j)){const d=hexDist(A.c,B.c);near=Math.min(near,d-airReach(A,B));if(d>airReach(A,B))continue;
    if(pick&&pick.a===A.c&&pick.b===B.c)return {ca:A.c,cb:B.c,path:[A.c,B.c],d};if(d<bd){bd=d;best={ca:A.c,cb:B.c,path:[A.c,B.c],d};}}
  return best||{why:`${them.n.name} is ${fmt0(near)} ${near===1?'hex':'hexes'} out of reach of your Airports and theirs.`};
}

/* ── which routes fly ── */
const airOil=(d,A)=>(AIR_RULES.oil[0]+d/AIR_RULES.oil[1])*(airIs(A,'eng')?AIR_RULES.half:1);
/* nation hi's routes, oldest first: {r, A, B (the two Airports), j (the partner's place in T.list), d, oil, st}. st says
   why a route is grounded, or '' while it flies:
   port the Airport it starts from is gone · gone the other nation is · other the Airport there is · gate more routes
   than gates · far out of reach · war · emb an embargo · deal the trade deal has ended · stop the deal is stopped.
   deals: whether trade deals are looked at (never while cityState is at work, which they may ask for). */
function airList(T,hi,now=Date.now(),deals=true){
  const P=airPorts(T,now),x=T.list[hi];if(!x||x.npc)return [];
  let L=P.fly.get(hi);
  if(!L){L=[];P.fly.set(hi,L);const used=new Map();
    for(const r of (Array.isArray(x.n.air)?x.n.air:[]).slice(0,AIR_RULES.max).sort((p,q)=>p.t-q.t||(p.id<q.id?-1:1))){
      if(!r||r.reg!==REG.id||!(r.a<MAP.N)||!(r.b<MAP.N))continue;
      const A=P.at.get(r.a),B=P.at.get(r.b),j=r.k==='own'?hi:T.byId[r.to],g=(used.get(r.a)|0)+1,d=hexDist(r.a,r.b);used.set(r.a,g);
      let st='';
      if(!A||A.hi!==hi)st='port';else if(j===undefined)st='gone';else if(!B||B.hi!==j)st='other';else if(g>A.gates)st='gate';else if(d>airReach(A,B))st='far';
      else if(r.k!=='own'){let w=null;try{w=atWar(x.id,r.to);}catch(e){}st=w?'war':sxEmb(x.id,r.to)||sxEmb(r.to,x.id)?'emb':'';}
      L.push({r,A,B,j,d,st,oil:A?airOil(d,A):0});}
  }
  if(deals&&!L.dl){L.dl=1;for(const q of L)if(q.r.k==='deal'&&!q.st){const D=airDeals(P).get(q.r.d);
    if(!D||!(D.a===x.id&&D.b===q.r.to||D.b===x.id&&D.a===q.r.to))q.st='deal';else if(c3Frozen(D,T)||sxPause(D))q.st='stop';}}
  return L;
}
function airDeals(P){if(!P.deals)P.deals=new Map(collectDeals().active.map(d=>[d.id,d]));return P.deals;}
/* the flying route of each deal sent by air: deal → {q, by (the nation that flies it)} */
function airByDeal(T,now=Date.now()){
  const P=airPorts(T,now);if(P.byDeal)return P.byDeal;const m=P.byDeal=new Map();
  T.list.forEach((x,i)=>{if(x.npc||!Array.isArray(x.n.air))return;for(const q of airList(T,i,now))if(q.r.k==='deal'&&!q.st&&!m.has(q.r.d))m.set(q.r.d,{q,by:x.id});});
  return m;
}
/* the joint air routes nation id takes part in that are open: [{V, i, j, A, B, d, oil}], oil its half (i, A: its own end) */
function airJoint(T,id,now=Date.now()){
  const out=[],P=airPorts(T,now).at;
  for(const V of JV.docs.values()){if(V.k!=='air'||!V.p.includes(id)||jvState(V,T,now)!=='open')continue;
    const mine=V.a===id,A=P.get(mine?V.ca:V.cb),B=P.get(mine?V.cb:V.ca);if(!A||!B)continue;const d=hexDist(A.c,B.c);out.push({V,i:A.hi,j:B.hi,A,B,d,oil:airOil(d,A)/2});}
  return out;
}

/* ── what they give ── */
/* a passenger route's goods a day: for the nation that flies it (fly), or for the one it flies to */
function airPax(T,q,hi,fly){
  const o=T.list[fly?q.j:hi],t=o&&o.n&&o.n.s&&typeof o.n.s.tour==='number'?clamp(o.n.s.tour,0,100):40;
  return (AIR_RULES.pax[0]+t/AIR_RULES.pax[1])*(fly?1:AIR_RULES.host)*(airIs(fly?q.A:q.B,'passenger')?AIR_RULES.term:1);
}
/* the passenger routes others fly to nation hi, the best AIR_RULES.max of them: [{q, i, g}] */
function airIncoming(T,hi,now=Date.now()){
  const out=[];T.list.forEach((x,i)=>{if(i===hi||x.npc||!Array.isArray(x.n.air))return;for(const q of airList(T,i,now,false))if(q.r.k==='pax'&&!q.st&&q.j===hi)out.push({q,i,g:airPax(T,q,i,false)});});
  return out.sort((a,b)=>b.g-a.g||a.i-b.i).slice(0,AIR_RULES.max);
}
/* the oil every flight burns, and the goods its passengers bring (rsEcon, before trade is shared out). a.air keeps what
   each nation's came to, for the stockpile's breakdown */
function airEcon(T,prod,dem,now=Date.now()){
  const agg=cityState(T).agg,inn=T.list.map(()=>[]),A=T.list.map(()=>({oil:0,goods:0}));
  T.list.forEach((x,i)=>{
    if(x.npc||!Array.isArray(x.n.air)||!x.n.air.length)return;
    for(const q of airList(T,i,now)){if(q.st)continue;A[i].oil+=q.oil;if(q.r.k==='pax'){A[i].goods+=airPax(T,q,i,true);inn[q.j].push(airPax(T,q,i,false));}}
  });
  inn.forEach((L,i)=>{for(const g of L.sort((a,b)=>b-a).slice(0,AIR_RULES.max))A[i].goods+=g;});
  if([...JV.docs.values()].some(V=>V.k==='air'))T.list.forEach((x,i)=>{for(const o of airJoint(T,x.id,now))A[i].oil+=o.oil;});
  A.forEach((v,i)=>{prod.goods[i]+=v.goods;dem.oil[i]+=v.oil;if(agg[i])agg[i].air=v.oil||v.goods?v:null;});
}
rsEcon=(f=>function(T,prod,dem){const r=f.apply(this,arguments);try{airEcon(T,prod,dem);}catch(e){}return r;})(rsEcon);
/* a route of one's own: more output in the city at each end, worked out as a road's or railway's (mpNetworkBonuses), once a
   city however many routes it has */
function airCityFx(T,all,agg,now){
  for(const ct of all)delete ct.airK;
  T.list.forEach((x,hi)=>{
    const a=agg[hi];if(x.npc||!a||!Array.isArray(x.n.air)||!x.n.air.length)return;
    const on=new Set();for(const q of airList(T,hi,now,false))if(q.r.k==='own'&&!q.st){on.add(q.r.a);on.add(q.r.b);}
    for(const c of on){const ct=all.find(o=>o.c===c&&o.active&&o.hi===hi);if(!ct)continue;ct.airK=AIR_RULES.own;
      for(const res of RES){const Y=CELL_RES[res];let v=Y?ct.dist.reduce((s,c)=>s+Y[c],0):0;
        for(const p in RES_POL)if(x.n.policies?.[p]&&RES_POL[p][res])v*=lawRes(x.n,p,res);
        v=Math.max(0,v+(ct.buildOutput?.[res]||0));if(v)a.add[res]=(a.add[res]||0)+v*ct.airK;}}
  });
}
mpNetworkBonuses=(f=>function(T,all,agg,now){f.apply(this,arguments);try{airCityFx(T,all,agg,now);}catch(e){}})(mpNetworkBonuses);
/* is hex c joined to the capital by nation hi's flights, and by the roads, railways and crossings they meet */
function airLinked(T,hi,c,now=Date.now()){
  const L=airList(T,hi,now,false).filter(q=>q.r.k==='own'&&!q.st);if(!L.length)return false;
  const N=mpNets(T,hi,now),id=c=>{const r=N.netOf(c);return r===null?'c'+c:'n'+r;},near=new Set([id(T.list[hi].cap)]);
  for(let more=true;more;){more=false;for(const q of L){const a=near.has(id(q.r.a)),b=near.has(id(q.r.b));if(a!==b){near.add(id(a?q.r.b:q.r.a));more=true;}}}
  return near.has(id(c));
}
mpLinkedLine=(f=>function(ct,now=Date.now()){
  const v=f.apply(this,arguments);if(v||!ct||ct.npc||!ct.tT)return v;
  try{const T=ct.tT,hi=T.owner[ct.c],x=hi>=0?T.list[hi]:null;if(x&&!x.npc&&ct.c!==x.cap&&airLinked(T,hi,ct.c,now))return [MP_NET.mood,`Linked to ${x.n.capital||'the capital'} by air`];}catch(e){}
  return v;
})(mpLinkedLine);
/* a deal sent by air: past every navy (the Dhaluun strait's customs, an event's, still stop it at the border), and a
   Freight Terminal at the flyer's end delivers more of it. d.air says who flies it */
trFlow=(f=>function(d,T,active){
  const v=f.apply(this,arguments);d.air=null;
  try{const e=airByDeal(T).get(d.id);if(e){d.air={by:e.by,id:e.q.r.id,k:airIs(e.q.A,'freight')?AIR_RULES.cargo:0,oil:e.q.oil};d.blk=null;d.bk=d.dhCustoms?0.5:1;return d.bk*(1+d.air.k);}}catch(e){}
  return v;
})(trFlow);
/* one more deal slot for a nation with a Freight Terminal (or a tier III Airport) */
function airSlots(n=S.nation,now=Date.now()){try{return n&&!n.npc&&cityList(n).some(c=>{const q=airBld(c,now);return !!q&&airIs(q,'freight');})?1:0;}catch(e){return 0;}}
maxDeals=(f=>function(){return f.apply(this,arguments)+airSlots();})(maxDeals);
