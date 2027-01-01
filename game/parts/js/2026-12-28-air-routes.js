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
       far   (part 3) a long-haul flight to computer nation `to` of another region rg, from a tier III Airport. It has no
             hex b, as this page knows no map but its own region's; how long it is comes from the two regions' names.
     A route takes a gate of the Airport it starts from, and burns oil by its distance, paid by the nation that flies it.
     A joint air route is a joint venture (JV_RULES, kind air): it takes no gate, and the two share its oil.
   - airList says which routes fly: one whose Airports are gone, too far apart or short of a gate, or whose nations are at
     war or under an embargo, is grounded. It keeps its gate, burns nothing, gives nothing, and flies again by itself
     when what grounded it is over. A storm at either end only delays it (airStorm, airLate).
   - since 29 December 2026 (part 3) tier III has two specialisations, a joint venture may be a shared airline of three to
     six nations (a hub, V.m[0], and a station of each of the others: 0860), and a nation names its airline and paints its
     aircraft (n.aln: {n, c, b, p}, airlineOf).
   Everything is worked out from the nations' shared records, so both sides and every visitor agree; as with trade, the
   server checks nothing of it but the joint routes (functions/ventures.js). The page is a lazy file (game/lazy/
   airroutes.js); the menu, the notices and the words on the Cities and Trade pages are in 2026-12-28-air-words.js.
   What each does is the owner's pick; the numbers are mine: tune them freely. */
Object.assign(BTIER,{airport:{
  /* each line starts at about what gold tier I gives (20 goods a day for 2 oil) and doubles again by gold II */
  2:{n:'International Airport',cost:{goods:250,iron:200,oil:200,timber:120},h:24,ug:2,uh:1.5,lines:{
    freight:{n:'Freight Terminal',s:`goods +24 a day, one more trade deal slot, and ${Math.round(AIR_RULES.cargo*100)}% more of every deal it flies, for half the oil`,
      d:`Goods +24 a day and one more trade deal slot. A trade deal sent by air from here delivers ${Math.round(AIR_RULES.cargo*100)}% more, and its cargo burns half the oil. Uses 2 oil a day, however many upgrades it has.`,res:{goods:[0,24]},up:{oil:2},once:{tour:2},ow:'Tourism +2'},
    passenger:{n:'Passenger Terminal',s:`goods +18 a day, city mood +2, Tourism +5 on opening, and half as much again from its passenger routes`,
      d:`Goods +18 a day and city mood +2; Tourism +5 on opening. Passenger routes at this Airport earn ${Math.round((AIR_RULES.term-1)*100)}% more, and each brings Tourism +${AIR_RULES.tour.top} instead of +${AIR_RULES.tour.out}. Uses 2 oil a day, however many upgrades it has.`,res:{goods:[0,18]},up:{oil:2},mood:2,once:{tour:5},ow:'Tourism +5'},
    eng:{n:'Engineering Base',s:`goods +18 a day, flights that reach ${AIR_RULES.eng} hexes further, and routes that burn half the oil`,
      d:`Goods +18 a day. Flights from here reach ${AIR_RULES.eng} hexes further and burn half the oil, for the distance and for the cargo. Uses 2 oil a day, however many upgrades it has.`,res:{goods:[0,18]},up:{oil:2},once:{sci:1},ow:'science +1'}}},
  /* two specialisations, each of which does what all three tier II lines do, so that no Airport loses what it was. Until 29
     December 2026 there was one line, `world`; an Airport built then is an Air Freight Hub now, as the first line is read
     where a key is unknown (bTierLineKey). */
  3:{n:'Intercontinental Airport',cost:{food:2500,goods:1000,oil:800,iron:500},fix:1,gold:5,h:32,ug:3,uh:2,ugg:[4,8,15,25,38],lines:{
    hub:{n:'Air Freight Hub',s:`goods +36 a day, ${AIR_RULES.hubs} more trade deal slots, and ${Math.round(AIR_RULES.hub*100)}% more of every deal it flies`,
      d:`Goods +36 a day, ${AIR_RULES.hubs} more trade deal slots and city mood +2. Best for trade: a deal sent by air from here delivers ${Math.round(AIR_RULES.hub*100)}% more. Passenger and long-haul routes earn half as much again. Its flights reach the whole region, and other regions, and burn half the oil. Uses 3 oil a day, however many upgrades it has.`,res:{goods:[0,36]},up:{oil:3},mood:2,once:{tour:2},ow:'Tourism +2'},
    grand:{n:'Grand Terminal',s:`goods +32 a day, city mood +4, Tourism +5 on opening, and ${AIR_RULES.grand===2?'twice':AIR_RULES.grand+' times'} as much from its passenger routes`,
      d:`Goods +32 a day, one more trade deal slot and city mood +4; Tourism +5 on opening. Best for visitors: passenger and long-haul routes from here earn ${AIR_RULES.grand===2?'double':AIR_RULES.grand+' times as much'}, and a deal sent by air delivers ${Math.round(AIR_RULES.cargo*100)}% more. Its flights reach the whole region, and other regions, and burn half the oil. Uses 3 oil a day, however many upgrades it has.`,res:{goods:[0,32]},up:{oil:3},mood:4,once:{tour:5},ow:'Tourism +5'}}},
  /* the World Gateway (30 December 2026, docs/world-gateway.md): one per nation, open to an Airport of tier III with two of its
     upgrades. Its lines keep the keys of tier III, as each goes on doing what that one does (airTop); what it adds is links
     with nations of other regions (2027-01-02-world-gateway.js) */
  4:{n:'World Gateway',one:1,from:2,cost:{food:2500,goods:2000,oil:1200,iron:800},fix:1,gold:20,h:48,ug:4,uh:2.5,ugg:[6,12,20,32,48],lines:{
    hub:{n:'Trade Gateway',s:'goods +72 a day, and three trades with nations of other regions, for half the oil',
      d:'Goods +72 a day and city mood +2. Best for trade: three trades with nations of other regions instead of two, and their cargo burns half the oil. It does everything an Air Freight Hub does. One World Gateway per nation. Uses 4 oil a day, however many upgrades it has.',res:{goods:[0,72]},up:{oil:4},mood:2,once:{tour:3},ow:'Tourism +3'},
    grand:{n:'Grand Gateway',s:'goods +64 a day, city mood +5, Tourism +6 on opening, and flights to other regions that earn double',
      d:'Goods +64 a day and city mood +5; Tourism +6 on opening. Best for visitors: flights to nations of other regions earn double. It does everything a Grand Terminal does. One World Gateway per nation. Uses 4 oil a day, however many upgrades it has.',res:{goods:[0,64]},up:{oil:4},mood:5,once:{tour:6},ow:'Tourism +6'}}}
}});

const AIR_KINDS=['own','pax','deal','far'],AIR_ID=/^air-[a-z0-9]{4,24}$/;
/* the routes a record keeps, cleaned: those of the region it lives in. The hexes are checked against no map here (a
   nation of another region is read too); airList does that */
function airClean(v,reg){
  const out=[],ids=new Set(),far=new Set(),cell=c=>Number.isInteger(c)&&c>=0&&c<1e7,uid=x=>typeof x==='string'&&x.length>0&&x.length<=128;
  for(const e of Array.isArray(v)?v.slice(0,AIR_RULES.max*2):[]){
    if(!e||typeof e!=='object'||typeof e.id!=='string'||!AIR_ID.test(e.id)||ids.has(e.id)||!AIR_KINDS.includes(e.k)||!cell(e.a)||!Number.isFinite(e.t)||e.reg!==reg)continue;
    /* a long-haul flight: a region each, AIR_RULES.far.max at most */
    if(e.k==='far'){if(typeof e.rg!=='string'||!/^[a-z][a-z-]{1,30}$/.test(e.rg)||e.rg===reg||!uid(e.to)||far.has(e.rg)||far.size>=AIR_RULES.far.max)continue;
      far.add(e.rg);ids.add(e.id);out.push({id:e.id,k:e.k,a:e.a,t:e.t,reg:e.reg,rg:e.rg,to:e.to});if(out.length>=AIR_RULES.max)break;continue;}
    if(!cell(e.b)||e.a===e.b)continue;
    if(e.k!=='own'&&!uid(e.to)||e.k==='deal'&&!uid(e.d))continue;
    ids.add(e.id);out.push({id:e.id,k:e.k,a:e.a,b:e.b,t:e.t,reg:e.reg,...(e.k==='own'?{}:{to:e.to}),...(e.k==='deal'?{d:e.d,...(e.w?{w:1,...(e.h?{h:1}:{})}:{})}:{})});
    if(out.length>=AIR_RULES.max)break;}
  return out;
}
/* the airline's name, livery and logo as a record keeps them, {n, c, b, p, lg?}, or null: a name of AIR_RULES.nm characters,
   two of the AIR_PAINT colours and one of the AIR_LIV patterns. lg, the logo of the Airline Studio, is small numbers and the
   name of an emblem, never a drawing: g the badge, k what is behind the emblem, m the emblem (c-… a charge of the arms), f, a and l the colours of the
   badge, the emblem and the second one, t how the emblem is turned, x mirrored, z its size, w the lettering of the name and o
   how it is put on the tail. AIR_LOGO says how many there are of each; airlogo.js draws them */
const AIR_PAINT=['#1f3a5f','#2f6fb0','#7fb8dc','#1d7a74','#3fb5ad','#2f7d4f','#9dbb35','#f0c530','#c79a1e','#d9752c','#ec8468','#c3322f','#8a1c2f','#e795b5','#8c2f5d','#5b3f8f','#b39ad6','#6b4a2f','#cfb283','#f4efe2','#ffffff','#b9c3c7','#3a3f45','#14181b'],
  AIR_LIV=['Tail fin','Stripe','Nose and tail','Two halves','One colour','Swept tail'],AIR_LOGO={g:10,k:7,f:24,a:24,l:24,t:4,x:2,z:3,w:8,o:3};
function airLogoClean(v){
  if(!v||typeof v!=='object'||typeof v.m!=='string'||!/^(c-)?[a-z0-9]{2,16}$/.test(v.m))return null;const o={m:v.m};
  for(const k in AIR_LOGO){if(!Number.isInteger(v[k])||v[k]<0||v[k]>=AIR_LOGO[k])return null;o[k]=v[k];}
  return o.f===o.a?null:o;
}
function airlineClean(v){
  if(!v||typeof v!=='object')return null;const i=(x,n)=>Number.isInteger(x)&&x>=0&&x<n?x:-1,c=i(v.c,AIR_PAINT.length),b=i(v.b,AIR_PAINT.length),p=i(v.p,AIR_LIV.length);
  const n=typeof v.n==='string'?v.n.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim():'',ok=n.length>=AIR_RULES.nm[0]&&n.length<=AIR_RULES.nm[1];
  if(c<0||b<0||p<0||n&&!ok)return null;const lg=airLogoClean(v.lg);return {n:ok?n:'',c,b,p,...(lg?{lg}:{})};
}
/* the paint nearest a colour, but not one of skip */
function airNear(hex,skip){const V=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),q=V(safeColor(hex,'#1F3A5F'));let b=0,bd=1e9;AIR_PAINT.forEach((p,i)=>{if(skip&&skip.includes(i))return;const w=V(p),d=(w[0]-q[0])**2*2+(w[1]-q[1])**2*4+(w[2]-q[2])**2*3;if(d<bd){bd=d;b=i;}});return b;}
/* the airline of a nation's record: its own name and paint, or the nation's name in the colours of its flag */
function airlineOf(n){
  let v=airlineClean(n&&n.aln);if(!v){const C=n&&n.flag&&Array.isArray(n.flag.c)?n.flag.c:[],h=hash('air:'+String(n&&n.name||'')),c=C[0]?airNear(C[0]):h%19;v={n:'',c,b:airNear(C[1]||'#FFFFFF',[c]),p:(h>>>8)%AIR_LIV.length};}
  return {...v,n:v.n||`${n&&n.name||'National'} Airways`};
}
/* airt: the Tourism its passengers bring now (airTourSync) */
NORM_HOOKS.push((n,d)=>{const L=airClean(d&&d.air,n.reg),a=airlineClean(d&&d.aln),t=d&&d.airt;if(L.length)n.air=L;else delete n.air;if(a)n.aln=a;else delete n.aln;if(typeof t==='number'&&t>0&&t<=AIR_RULES.tour.max)n.airt=t;else delete n.airt;});

/* ── the Airports of the region ── */
/* the gates of an Airport of tier t, with x more from the edicts about gates (b.gx, 2027-01-09-gate-edicts.js) */
const airGates=(t,x)=>AIR_RULES.gates[clamp(t|0,1,4)]+clamp(x|0,0,AIR_RULES.more);
function airRange(t,ln,u){return t>=3?Infinity:AIR_RULES.range[t]+AIR_RULES.step[t]*clamp(u|0,0,CX_UG_MAX)+(ln==='eng'?AIR_RULES.eng:0);}
/* does this Airport do the work of a line: tier III does all three's */
const airIs=(p,ln)=>!!p&&(p.t>=3||p.t===2&&p.ln===ln);
/* and is it this specialisation of tier III */
const airTop=(p,ln)=>!!p&&p.t>=3&&p.ln===ln;
/* a record's finished Airport in city c: {t, ln, u, x (gates beside its tier's)}, or null */
function airBld(c,now){const b=(c&&Array.isArray(c.b)?c.b:[]).find(b=>b&&b.k==='airport'&&b.d<=now);if(!b)return null;const q=cxTier(b,now);return {t:q.t,ln:q.t>=2?bTierLineKey('airport',Math.min(4,q.t),q.ln):'',u:cxUps(b,now),x:clamp(b.gx|0,0,AIR_RULES.more),d:b.d};}
/* every working Airport, from the records and the map alone: a city's mood asks while cityState is still working the
   cities out. at: hex → {c, nm, fi (whose record), hi (who holds it), t, ln, u, range, gates, npc, d (since when it stands)}; of: nation → its
   Airports. Kept for the minute, and until your nation or the others' change. */
function airPorts(T,now=Date.now()){
  const k=Math.floor(now/60000)+'|'+npcRev+'|'+TY.rev+'|'+num0(S.nation&&S.nation.updatedAt),m=AIR.memo.get(T);
  if(m&&m.k===k&&m.n===S.nation&&m.w===S.world)return m;
  const v={k,n:S.nation,w:S.world,at:new Map(),of:new Map(),fly:new Map(),deals:null,byDeal:null};
  const put=(fi,c,nm,q,npc)=>{const o=T.owner[c];if(!(o>=0&&(o===fi||T.occ[c]===1)))return;const old=v.at.get(c);if(old&&old.fi===old.hi)return;
    v.at.set(c,{c,nm,fi,hi:o,t:q.t,ln:q.ln,u:q.u,range:airRange(q.t,q.ln,q.u),gates:airGates(q.t,q.x),npc:!!npc,d:q.d||0});};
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
   than gates · far out of reach · war · emb an embargo · sky one's airspace is closed to the other · deal the trade deal has ended · stop the deal is stopped · low
   a long-haul flight from an Airport that is not of tier III · shut the region it flies to is closed · wait the offer it
   opened with has not been answered · lane the Council of Regions has closed the way there (airLane). A long-haul flight
   has no B, and its j is the nation itself. rd {n, by}: the hexes it flies round closed airspace, part of its oil, and whose
   (0050, AIR_RULES.shut), or null.
   deals: whether trade deals are looked at (never while cityState is at work, which they may ask for). */
function airList(T,hi,now=Date.now(),deals=true){
  const P=airPorts(T,now),x=T.list[hi];if(!x||x.npc)return [];
  let L=P.fly.get(hi);
  if(!L){L=[];P.fly.set(hi,L);const used=new Map(),shut=airShutters(T,x.id);
    for(const r of (Array.isArray(x.n.air)?x.n.air:[]).slice(0,AIR_RULES.max).sort((p,q)=>p.t-q.t||(p.id<q.id?-1:1))){
      if(!r||r.reg!==REG.id||!(r.a<MAP.N))continue;
      if(r.k==='far'){const A=P.at.get(r.a),g=(used.get(r.a)|0)+1,d=airFarD(r.rg);used.set(r.a,g);
        L.push({r,A,B:null,j:hi,d,st:!A||A.hi!==hi?'port':g>A.gates?'gate':A.t<3?'low':!airFarOpen(r.rg)?'shut':airLane(r.rg,now).shut?'lane':'',oil:A?airOil(d,A)*airLane(r.rg,now).oil:0});continue;}
      if(!(r.b<MAP.N))continue;
      const A=P.at.get(r.a),B=P.at.get(r.b),j=r.k==='own'?hi:T.byId[r.to],g=(used.get(r.a)|0)+1,d=hexDist(r.a,r.b);used.set(r.a,g);
      let st='';
      if(!A||A.hi!==hi)st='port';else if(j===undefined)st='gone';else if(!B||B.hi!==j)st='other';else if(g>A.gates)st='gate';else if(d>airReach(A,B))st='far';
      else if(r.k!=='own'){let w=null;try{w=atWar(x.id,r.to);}catch(e){}st=w?'war':sxEmb(x.id,r.to)||sxEmb(r.to,x.id)?'emb':airShutPair(x.id,r.to)?'sky':'';}
      const v=shut.length&&!st?airCross(T,r.a,r.b,shut):null,rd=v&&v.n?v:null;L.push({r,A,B,j,d,st,rd,oil:A?airOil(d+(rd?rd.n:0),A):0});}
  }
  if(deals&&!L.dl){L.dl=1;for(const q of L)if(q.r.k==='deal'&&!q.st){const D=airDeals(P).get(q.r.d);
    if(!D||!(D.a===x.id&&D.b===q.r.to||D.b===x.id&&D.a===q.r.to))q.st=P.wait.has(q.r.d)?'wait':'deal';else if(c3Frozen(D,T)||sxPause(D))q.st='stop';}}
  return L;
}
/* the deals at work, by id; P.wait: those offered and not answered yet, whose flight waits with them */
function airDeals(P){if(!P.deals){const C=collectDeals();P.deals=new Map(C.active.map(d=>[d.id,d]));P.wait=new Set(C.pending.filter(p=>!p.declined).map(p=>p.id));}return P.deals;}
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
    /* a shared airline: every flight from the hub to a station, its oil shared by all of its members */
    if(jvIsLine(V)){const L=jvNowLine(V,now),H=P.get(L.c[0]);if(!H||!L.m.includes(id))continue;
      for(const c of L.c.slice(1)){const B=P.get(c);if(!B)continue;const d=hexDist(H.c,c);out.push({V,i:H.hi,j:B.hi,A:H,B,d,oil:airOil(d,H)/L.m.length});}continue;}
    const mine=V.a===id,A=P.get(mine?V.ca:V.cb),B=P.get(mine?V.cb:V.ca);if(!A||!B)continue;const d=hexDist(A.c,B.c);out.push({V,i:A.hi,j:B.hi,A,B,d,oil:airOil(d,A)/2});}
  return out;
}

/* ── the weather: a storm, a blizzard, fog or a dust storm (those that hinder an expedition too) keeps aircraft down ── */
/* the storm over hex c or with its edge within AIR_RULES.wx.near hexes of it, as an aircraft needs a clear way in; L the
   systems about at that time (wxSys). A hex is seldom under one itself: about two hours a month */
function airWxOver(c,L){
  const x=MAP.cx[c],y=MAP.cy[c],near=AIR_RULES.wx.near*HEX_W;
  for(const q of L){if(q.e<0.3||!(WX_TYPES[q.s.type].exp<0))continue;const d=wxDist(q,x,y),e=wxCore(q.e);if(d<e||Math.hypot(x-q.x,y-q.y)*(1-e/d)<=near)return q.s;}
  return null;
}
/* how long until nothing keeps hex c shut, in ms (Infinity beyond twelve hours) */
function airClears(c,now){for(let m=5;m<=720;m+=5)if(!airWxOver(c,wxSys(now+m*60000)))return m*60000;return Infinity;}
/* what delays this route now: {c (the hex), s (the weather)}, or null */
function airStorm(r,now=Date.now()){try{const L=wxSys(now);for(const c of [r.a,r.b]){const s=c===undefined?null:airWxOver(c,L);if(s)return {c,s};}}catch(e){}return null;}
/* the past day over hex c: 1 for every look at which nothing could fly there */
function airWxDay(c,now){
  const W=AIR_RULES.wx,s=Math.floor(now/W.step),k=REG.id+'|'+s,M=AIR.wx;
  if(M.k!==k){M.k=k;M.at.clear();M.L=Array.from({length:W.n},(_,i)=>wxSys((s-i)*W.step));}
  let v=M.at.get(c);if(!v){v=M.L.map(L=>airWxOver(c,L)?1:0);M.at.set(c,v);}return v;
}
/* the share of the past day that this route was delayed, 0 to 1. Its passengers pay for the flights that flew: what the
   weather costs comes and goes over a day, so nobody loses a day's goods for looking in a storm */
function airLate(r,now=Date.now()){try{const A=airWxDay(r.a,now),B=r.b===undefined?A:airWxDay(r.b,now);let n=0;for(let i=0;i<A.length;i++)if(A[i]||B[i])n++;return n/A.length;}catch(e){return 0;}}

/* ── long-haul flights: other regions that are open, and how far each is ── */
/* the way to region rg now: shut by the Council of Regions, the share of its oil a flight burns (an air bridge halves it), and
   how many times it earns (the World Fair). wgLane has the answer (2027-01-02-world-gateway.js) */
const airLane=(rg,now)=>{try{return wgLane(rg,now);}catch(e){return {shut:0,oil:1,x:1};}};
const airFarOpen=rg=>!!REG_BY_ID[rg]&&REGIONS.some(R=>R.id===rg)&&!regDisabled(rg);
/* The Great Map (30 December 2026, docs/great-map.md): where every region lies in the one world they share, [x, y, degrees
   turned], in hexes, on a sheet WORLD.W wide, which goes round, and WORLD.H high. Laid out once and never moved, as flights
   are as long as the map says: near and far are the closest pair and the furthest. The page is game/lazy/greatmap.js; the
   server has the same table (functions/gateway-rules.js), and test/great-map.test.mjs holds the two to each other */
const WORLD={W:4400,H:2760,near:390,far:2995},WORLD_AT={northernpale:[1413,255,-29],frostmarch:[3477,338,-29],stormwrack:[1925,434,20],sunkenkingdoms:[852,312,-30],driftlands:[3183,856,68],ashen:[1503,1138,23],cedarshore:[1073,716,-3],ambershallows:[2490,307,-111],greywater:[409,568,-27],silentmoors:[2968,203,4],inlandseas:[3634,716,-111],thornwood:[2461,1186,-157],ironsteppe:[2664,808,-164],scatteredcrown:[1603,744,20],highcrags:[2080,924,6],meridian:[3387,1336,0],wildwood:[29,868,102],longvalley:[2841,1421,29],gilded:[680,972,-104],mistral:[3849,1599,13],turquoise:[1994,1373,-26],jadeterraces:[960,1811,25],hollow:[1284,1505,29],cypressbayou:[3915,1179,102],cloudspine:[4360,1353,118],lanterncoast:[367,1608,17],rumcays:[2884,1875,-153],saffron:[1992,2109,68],obsidianrim:[3402,2182,-28],jaguarhighlands:[2324,2528,-86],emberisles:[281,2039,12],terra:[4045,2450,-6],coralreach:[1574,2474,-161],verdantbasin:[756,2248,98],acaciaplains:[3900,2048,-37],condorheights:[4252,1791,36],redoutback:[1580,1995,-106],windward:[2667,2199,20],australice:[2369,1746,23],birchlands:[182,214,-9],storiedrealms:[4066,222,7],sardinecoast:[4050,664,98],peacockhills:[3408,1735,-4],vanillacoast:[1094,2462,104],fernlands:[182,2432,12]};
/* how many hexes a flight to region rg takes: AIR_RULES.far.d[0] to the closest neighbour, d[1] to the other end of the world */
function airFarD(rg,from=REG.id){const [a,b]=AIR_RULES.far.d,p=WORLD_AT[from],q=WORLD_AT[rg];if(!p||!q)return (a+b)/2;const x=Math.abs(p[0]-q[0]),dx=Math.min(x,WORLD.W-x),dy=p[1]-q[1];return a+Math.round((b-a)*clamp((Math.sqrt(dx*dx+dy*dy)-WORLD.near)/(WORLD.far-WORLD.near),0,1));}
/* its goods a day: visitors from afar come for the nation's own Tourism */
function airFar(T,q,hi,now){const x=T.list[hi],t=x&&x.n&&x.n.s&&typeof x.n.s.tour==='number'?clamp(x.n.s.tour,0,100):40;
  return (AIR_RULES.pax[0]+t/AIR_RULES.pax[1])*AIR_RULES.far.x*airTerm(q.A)*airLane(q.r.rg,now).x*(1-airLate(q.r,now));}

/* ── what they give ── */
/* what this Airport makes of a passenger route */
const airTerm=p=>airTop(p,'grand')?AIR_RULES.grand:airIs(p,'passenger')?AIR_RULES.term:1;
/* a passenger route's goods a day, of nation hi: for itself, which flies it (fly), or for the one it flies to */
function airPax(T,q,hi,fly,now){return airPaxOf(T,q,hi,now)[fly?'fly':'host'];}
/* the passenger routes others fly to nation hi, the best AIR_RULES.guests of them: [{q, i, g}] */
function airIncoming(T,hi,now=Date.now()){
  const out=[];T.list.forEach((x,i)=>{if(i===hi||x.npc||!Array.isArray(x.n.air))return;for(const q of airList(T,i,now,false))if(q.r.k==='pax'&&!q.st&&q.j===hi)out.push({q,i,g:airPax(T,q,i,false,now)});});
  return out.sort((a,b)=>b.g-a.g||a.i-b.i).slice(0,AIR_RULES.guests);
}
/* the oil every flight burns, and the goods its passengers bring (rsEcon, before trade is shared out). a.air keeps what
   each nation's came to, for the stockpile's breakdown */
function airEcon(T,prod,dem,now=Date.now()){
  const agg=cityState(T).agg,inn=T.list.map(()=>[]),A=T.list.map(()=>({oil:0,goods:0}));
  T.list.forEach((x,i)=>{
    if(x.npc||!Array.isArray(x.n.air)||!x.n.air.length)return;
    for(const q of airList(T,i,now)){if(q.st)continue;A[i].oil+=q.oil;if(q.r.k==='far')A[i].goods+=airFar(T,q,i,now);else if(q.r.k==='pax'){A[i].goods+=airPax(T,q,i,true,now);inn[q.j].push(airPax(T,q,i,false,now));}}
  });
  inn.forEach((L,i)=>{for(const g of L.sort((a,b)=>b-a).slice(0,AIR_RULES.guests))A[i].goods+=g;});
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
      const v=airCityMakes(x,ct);for(const res in v)a.add[res]=(a.add[res]||0)+v[res]*ct.airK;}
  });
}
/* what a city makes a day, by resource, as a route of one's own adds to it */
function airCityMakes(x,ct){
  const out={};for(const res of RES){const Y=CELL_RES[res];let v=Y?ct.dist.reduce((s,c)=>s+Y[c],0):0;
    for(const p in RES_POL)if(x.n.policies?.[p]&&RES_POL[p][res])v*=lawRes(x.n,p,res);
    v=Math.max(0,v+(ct.buildOutput?.[res]||0));if(v)out[res]=v;}
  return out;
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
/* ── freight: trade on another level (29 December 2026) ──
   The owner: "airline trade should be capped at orders of 1000 each and take oil (depending on the size of the cargo),
   normal trade is cheap but needs a lot of it, airline routes should be another level to it". A deal by land and sea
   carries AIR_RULES.land of each side a day and costs nothing to send; by air it carries AIR_RULES.order, and its cargo
   burns oil. A larger deal that nobody flies moves AIR_RULES.land a day of its larger side, and the other in proportion. */
/* the oil a day of u units, both holds together, from Airport A: half of it from an Engineering Base or a Freight Terminal */
const airCargo=(u,A)=>u/AIR_RULES.unit*(airIs(A,'eng')||airIs(A,'freight')?AIR_RULES.half:1);
/* the share of a deal that can be on its way: all of it, or what land and sea carry of an order nobody flies now */
function airShare(d,T){const big=Math.max(d.ag[1],d.bg[1]);if(!(big>AIR_RULES.land))return 1;try{if(airByDeal(T).has(d.id))return 1;}catch(e){}return AIR_RULES.land/big;}
/* the flight that could carry an order to nation id: {A, B, d}, the nearest pair with a gate free, or {why} */
function airFor(id,now=Date.now()){
  const T=territory(),P=airPorts(T,now),i=T.byId[myId()],j=T.byId[id],mine=i===undefined?[]:P.of.get(i)||[],them=j===undefined?[]:P.of.get(j)||[],L=(S.nation&&S.nation.air)||[],nm=nameOf(id);
  if(!mine.length)return {why:'You need a finished Airport first.'};if(!them.length)return {why:`${nm} has no finished Airport.`};
  let best=null,near=1e9;
  for(const A of mine)for(const B of them){const d=hexDist(A.c,B.c),gap=d-airReach(A,B);near=Math.min(near,gap);if(gap>0)continue;const f=A.gates>L.filter(r=>r.a===A.c).length?1:0;if(!best||f>best.f||f===best.f&&d<best.d)best={A,B,d,f};}
  if(!best)return {why:`${nm} is ${fmt0(near)} ${near===1?'hex':'hexes'} out of reach of your Airports and theirs.`};
  const me=myId(),miss=lacking(airPrice(id),stockNow(S.nation,now));best.rd=airRound(T,i,best.A.c,best.B.c).n;
  if(airShutPair(me,id))return {...best,why:airShutTo(id,me)?`${nm} has closed its airspace to you.`:`Your airspace is closed to ${nm}. Open it on the Air routes page first.`};
  return L.length>=AIR_RULES.max?{...best,why:`You keep ${AIR_RULES.max} routes, the most a nation may. Close one first.`}:!best.f?{...best,why:`Every gate of your Airports within reach of ${nm} is taken. Close a route first.`}:miss.length?{...best,why:`Opening the flight takes ${list(miss)} more.`}:best;
}
/* the flight of a deal just offered (proposeDeal), in the same save. w: it waits for the answer; a refusal gives its price
   back (airTidy), of which h says that it was the half of open skies */
function airOpenDeal(n,f,deal,wait,now){
  const st=stockNow(n,now),fee=airPrice(deal.w);for(const r in fee)st[r]-=fee[r];n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.air=(n.air||[]).concat({id:'air-'+now.toString(36)+Math.random().toString(36).slice(2,6),k:'deal',a:f.A.c,b:f.B.c,t:now,reg:REG.id,to:deal.w,d:deal.id,...(wait?{w:1,...(fee===AIR_RULES.fee?{}:{h:1})}:{})});
}
/* the flights of deals that are no more: closed, so that their gates are free, and the price of one whose offer nobody took
   given back. What is gone is read from the nation's own record and a refusal from the other's, never from a record that
   is missing. {L what stays, back how many prices are paid back, shut the closed, on those that took off}, or null */
function airTidy(n,now=Date.now()){
  if(!n||!(n.air||[]).some(r=>r.k==='deal'))return null;
  const A=new Set(),D=new Map((n.deals||[]).map(x=>[x.id,x])),out={L:[],back:0,shut:[],on:[]};for(const d of collectDeals().active)A.add(d.id);
  for(const r of n.air){
    if(r.k!=='deal'||r.reg!==REG.id){out.L.push(r);continue;}
    /* its last day has passed: it is over, whatever the record still says */
    let x=D.get(r.d);if(x&&x.e&&x.e<=now)x=null;
    const live=A.has(r.d),y=x&&!x.a?S.world&&S.world[x.w]:null;
    if(r.w&&live){const q={...r};delete q.w;delete q.h;out.L.push(q);out.on.push(r);continue;}
    if(!x||y&&((y.dealNo||[]).includes(r.d)||r.w&&now-x.t>TR_OFFER_MS)||x.a&&S.world&&S.world[x.w]&&!(S.world[x.w].deals||[]).some(z=>z.id===r.d)){out.shut.push(r);if(r.w)out.back+=r.h?TY_RULES.fx.skies:1;continue;}
    out.L.push(r);
  }
  return out.shut.length||out.on.length?out:null;
}
/* the oil a deal's cargo burns (economy, once it is known that u units go, both ways together): on what the aircraft carry,
   not on what was ordered, so a short harvest at the other end costs the flyer nothing */
function airFreight(d,u,T,dem,CS){
  const i=T.byId[d.air.by],o=airCargo(u,d.air.A);if(i===undefined||!(o>0))return;
  d.air.cargo=o;d.air.u=u;dem.oil[i]+=o;const a=CS&&CS.agg[i];if(a){a.air=a.air||{oil:0,goods:0};a.air.oil+=o;}
}

/* ── visitors: Tourism that comes and goes with the passenger routes that fly ("passengers should bring more tourism") ── */
/* what passengers bring nation hi now: AIR_RULES.tour.out a route it flies (top from a terminal for passengers, or from
   tier III), long haul too, .in one that others fly to it, and one more for a flight to the destination of the week */
function airTourOf(T,hi,now=Date.now()){
  const R=AIR_RULES.tour;let t=0;for(const q of airList(T,hi,now,false))if((q.r.k==='pax'||q.r.k==='far')&&!q.st)t+=(airIs(q.A,'passenger')?R.top:R.out)+(q.r.k==='pax'&&airToDest(T,q,now)?AIR_RULES.week.tour:0);
  return Math.min(R.max,t+airIncoming(T,hi,now).length*R.in);
}
/* n.airt is what the nation's Tourism has of it. The difference is added or taken back, so a route opened and closed again
   leaves nothing behind; what 100 cut off is not counted, and comes when there is room. true if anything changed */
function airTourSync(n,want){
  const had=num0(n.airt),v=num0(n.s&&n.s.tour),to=clamp(v+want-had,0,100),got=Math.round((to-v)*100)/100;if(!n.s||Math.abs(got)<0.01)return false;
  n.s={...n.s,tour:v+got};const k=Math.round((had+got)*100)/100;if(k>0)n.airt=k;else delete n.airt;return true;
}

/* a deal sent by air: past every navy (the Dhaluun strait's customs, an event's, still stop it at the border), and a
   Freight Terminal at the flyer's end delivers more of it, an Air Freight Hub more again. d.air says who flies it, d.land
   the share that goes while nobody flies an order too large for land and sea */
trFlow=(f=>function(d,T,active){
  const v=f.apply(this,arguments),sh=airShare(d,T);d.air=null;d.land=0;
  try{const e=airByDeal(T).get(d.id);if(e){d.air={by:e.by,id:e.q.r.id,A:e.q.A,cargo:0,k:airTop(e.q.A,'hub')?AIR_RULES.hub:airIs(e.q.A,'freight')?AIR_RULES.cargo:0,ln:airTop(e.q.A,'hub')?'an Air Freight Hub':airTop(e.q.A,'grand')?'a Grand Terminal':'a Freight Terminal',oil:e.q.oil};d.blk=null;d.bk=d.dhCustoms?0.5:1;return d.bk*(1+d.air.k);}}catch(e){}
  if(sh<1){d.land=sh;return v*sh;}
  return v;
})(trFlow);
/* one more deal slot for a nation with a Freight Terminal (or a Grand Terminal), AIR_RULES.hubs with an Air Freight Hub */
function airSlots(n=S.nation,now=Date.now()){try{return n&&!n.npc?Math.max(0,...cityList(n).map(c=>{const q=airBld(c,now);return !q?0:airTop(q,'hub')?AIR_RULES.hubs:airIs(q,'freight')?1:0;})):0;}catch(e){return 0;}}
maxDeals=(f=>function(){return f.apply(this,arguments)+airSlots();})(maxDeals);
