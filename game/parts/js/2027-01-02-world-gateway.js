/*@eager: links with other regions count in every economy, city and Tourism from the first page on*/
/* ───────── the World Gateway: links with nations of other regions (30 December 2026; docs/world-gateway.md) ─────────
   The owner picked all twenty ideas for an Airport of tier IV. A nation reaches other regions by a World Gateway of its own
   (BTIER.airport[4]), by its region's (which its Assembly votes for and every nation pays into), or as a guest at the Gateway
   of a nation of its region, which then earns a tenth of what the flight brings home (a layover).
   A link stands in regionLinks, written by the server alone (functions/gateway.js; gateway-rules.js says what each field is).
   This part keeps the region's links, works out from them what each nation of the region gains, pays for what this nation asks
   for, and puts right what came of it. The page (game/lazy/gateway.js), the menu and the notices are apart
   (2027-01-02-gateway-words.js).
     n.gwq  what is paid for and not settled: [{id, k, to, rg, p (the price), t, …}], k also fund, a gift to the region's own
     n.gwt  the aid flights unloaded · n.gwno 1: no guests at this nation's Gateway · n.gwtr the Tourism its links bring now
     n.psp  stamps, one for each region a link stood with: {region: when} · n.gwx their exports, for the Museum
     n.gwr  the region the links were made in: they end when the nation moves (wgMoved)
   What each does is the owner's pick; the numbers are mine: tune them freely. Those the server checks stand in
   gateway-rules.js too, and test/gateway-rules.test.mjs holds the two to each other. */
const WG_RULES={tier:4,near:2,offer:5*DAY,max:{twin:1,fly:3,deal:2,cons:5,fleet:1},trade:3,one:1,land:6,units:[25,500],fair:1.25,worth:{food:1,timber:1,iron:1.5,oil:2,goods:2},bridge:10,lane:14*DAY,
  fleet:{min:3,max:6,nm:[3,24]},aid:{units:500,each:7*DAY,per:3,crisis:3*DAY,ask:3*DAY},book:90,fund:{food:6000,goods:4000,oil:2500,iron:2000},
  /* the game's own: what each costs, and what each gives. fly.x a flight's visitors against a passenger route's; lay the tenth a
     host takes; cargo a trade's oil against the same units within the region; other goods and Tourism a fleet's member has for
     every other member; hours an aid flight takes; stamp how long a link stands before its region's export comes home; tour the
     most Tourism links bring */
  fee:{twin:{goods:200,food:200},fly:{goods:120,oil:60},deal:{goods:120,oil:60},cons:{goods:150},fleet:{goods:300,oil:120},aid:{oil:40}},
  fly:{x:2,host:.5,tour:3,in:1},twin:{mood:3,tour:2},cons:{tour:1,cut:.5},fleetFx:{goods:2,tour:1},lay:.1,cargo:2,half:.5,fairX:2,hours:2,stamp:2*DAY,quiet:14*DAY,tour:15,gifts:[100,250,500,1000]};
const WG={docs:new Map(),st:null,fund:null,reg:'',un:[],ready:false,rev:0,busy:'',msg:'',memo:new WeakMap(),share:{},ask:{},tries:{},synced:0,told:'',own:''};
const WG_K=['twin','fly','deal','cons','fleet','aid'],WG_ID=/^[a-z0-9]{6,16}$/,WG_DOC=/^[\w-]{1,128}_[a-z0-9]{6,16}$/;
const wgPair=(a,b)=>a<b?a+'|'+b:b+'|'+a,wgWeek=now=>Math.floor((now-4*DAY)/(7*DAY)),wgObj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
/* the region is on the Great Map: the only ones that link up */
const wgOn=()=>!!WORLD_AT[REG.id],wgReg=id=>(REG_BY_ID[id]||{}).name||'another region';

/* ── the state of the world (gatewayState/world): lanes, bridges, the best connected regions and the World Fair ── */
function wgTable(n){const m={};for(const [k,v] of Object.entries(wgObj(n)))if(v>0)for(const r of k.split('|'))if(WORLD_AT[r])m[r]=(m[r]||0)+v;return Object.entries(m).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));}
/* the region that holds the World Fair this week. The server turns the week with the first thing done in it; until then the
   table as it stands says who comes next, as the server will */
function wgFair(now=Date.now()){const s=WG.st,w=wgWeek(now);if(!s)return '';if(s.fair&&s.fair.w===w)return s.fair.rg;if(num0(s.w)<w&&num0(s.w)>0){const L=wgTable(s.n);return L.length?L[0][0]:'';}return '';}
const wgLinks=(a,b)=>num0(wgObj(WG.st&&WG.st.n)[wgPair(a,b)]),wgBridge=(a,b)=>wgLinks(a,b)>=WG_RULES.bridge,wgShut=(a,b,now=Date.now())=>num0(wgObj(WG.st&&WG.st.cl)[wgPair(a,b)])>now;
/* the way from this region to another, for a long-haul flight (airLane) */
function wgLane(rg,now){return {shut:wgShut(REG.id,rg,now)?1:0,oil:wgBridge(REG.id,rg)?WG_RULES.half:1,x:wgFair(now)===rg?WG_RULES.fairX:1};}
const wgRegionOpen=()=>num0(wgObj(WG.st&&WG.st.op)[REG.id])>0;

/* ── a nation's way out ── */
/* the finished Airports of a record, the best first: [{c, t, ln, nm}] */
function wgPorts(n,now=Date.now()){
  const out=[];for(const c of (n&&n.cities)||[])for(const b of (c&&c.b)||[]){if(!b||b.k!=='airport'||!(b.d<=now))continue;const q=cxTier(b,now);out.push({c:c.c,t:Math.min(4,q.t),ln:q.t>=2?bTierLineKey('airport',Math.min(4,q.t),q.ln):'',nm:cityLabel(n,c)});}
  return out.sort((a,b)=>b.t-a.t||a.c-b.c);
}
/* {w: own, region or lay, A the Airport its flights start from}, or null. host: the record of the nation it is a guest of */
function wgAccess(n,now,host){
  const A=wgPorts(n,now)[0];if(!A)return null;if(A.t>=WG_RULES.tier)return {w:'own',A};if(A.t<WG_RULES.near)return null;
  if(wgRegionOpen())return {w:'region',A};return host&&!host.gwno&&wgPorts(host,now).some(p=>p.t>=WG_RULES.tier)?{w:'lay',A}:null;
}
/* the nations of the region that let guests through their Gateway: [{id, n}] */
function wgHosts(now=Date.now()){const me=myId();return allNations().filter(x=>!x.npc&&x.id!==me&&!x.n.gwno&&wgPorts(x.n,now).some(p=>p.t>=WG_RULES.tier));}

/* ── the links ── */
/* a link's document as the page keeps it, or null */
function wgNorm(id,d){
  if(!d||!WG_K.includes(d.k)||typeof d.a!=='string'||!Array.isArray(d.p)||!WORLD_AT[d.ra]||!['offered','active','declined','over'].includes(d.st))return null;
  const t=v=>num0(v),s=(v,n)=>typeof v==='string'?v.slice(0,n):'',V={id,k:d.k,a:d.a,an:s(d.an,80),ra:d.ra,p:d.p.filter(x=>typeof x==='string').slice(0,8),st:d.st,t:t(d.t),x:t(d.x),at:t(d.at),ob:s(d.ob,128),ot:t(d.ot),v:s(d.v,128),vn:s(d.vn,80),
    ca:Number.isInteger(d.ca)?d.ca:-1,cb:Number.isInteger(d.cb)?d.cb:-1,cn:s(d.cn,40),dn:s(d.dn,40),ln:s(d.ln,12),al:wgObj(d.al),tr:wgObj(d.tr),g:wgObj(d.g),sh:wgObj(d.sh),sy:wgObj(d.sy),gb:wgObj(d.gb),fl:wgObj(d.fl)};
  if(d.k==='fleet'){V.m={};for(const [u,m] of Object.entries(wgObj(d.m)))if(m&&WORLD_AT[m.rg])V.m[u]={nm:s(m.nm,80),rg:m.rg,ok:m.ok?1:0,c:Number.isInteger(m.c)?m.c:-1};V.nm=s(d.nm,24);return V.m[V.a]?V:null;}
  if(typeof d.b!=='string'||!WORLD_AT[d.rb])return null;Object.assign(V,{b:d.b,bn:s(d.bn,80),rb:d.rb});
  if(d.k==='deal'){const q=v=>Array.isArray(v)&&RES.includes(v[0])&&v[1]>0&&v[1]<=WG_RULES.units[1]?[v[0],Math.round(v[1])]:null;V.ag=q(d.ag);V.bg=q(d.bg);if(!V.ag||!V.bg)return null;}
  if(d.k==='aid'){V.cg={};for(const r of RES){const v=wgObj(d.cg)[r];if(v>0)V.cg[r]=Math.min(WG_RULES.aid.units,Math.round(v));}}
  return V;
}
const wgLive=V=>!!V&&V.st==='active',wgWait=(V,now=Date.now())=>!!V&&V.st==='offered'&&now<V.x;
/* the other nation of a link, from id's side: {id, nm, rg, c (its city), al, tr, port} */
function wgOther(V,id){const a=V.a===id;return a?{id:V.b,nm:V.bn,rg:V.rb,cn:V.dn,al:V.al[V.b],fl:V.fl[V.b],tr:num0(V.tr[V.b]),port:V.g[V.b]!==0}:{id:V.a,nm:V.an,rg:V.ra,cn:V.cn,al:V.al[V.a],fl:V.fl[V.a],tr:num0(V.tr[V.a]),port:V.g[V.a]!==0};}
const wgMine=(id=myId())=>[...WG.docs.values()].filter(V=>V.k==='fleet'?!!V.m[id]:V.a===id||V.b===id);
/* why a link carries nothing now, or '': port this side's Airport is gone, way its nation has no way out any more, other the
   other side's Airport, quiet nobody has been there for a fortnight, lane the Council closed the lane. A twin city and a consulate need no Airport; a world airline
   flies from every member that has one */
function wgState(V,id,n,now=Date.now()){
  if(!wgLive(V))return V.st;if(V.k==='twin'||V.k==='cons'||V.k==='aid')return '';
  const P=wgPorts(n,now);if(!P.length)return 'port';if(V.k==='fleet')return '';
  /* a nation that has not been seen for WG_RULES.quiet flies nowhere: gwSync tells the other side it is there */
  if(now-Math.max(num0(V.sy[wgOther(V,id).id]),V.at)>WG_RULES.quiet)return 'quiet';
  if(V.a===id&&!wgAccess(n,now,V.v?(findNation(V.v)||{}).n:null))return 'way';if(!wgOther(V,id).port)return 'other';return wgShut(V.ra,V.rb,now)?'lane':'';
}
/* what a flight's visitors spend a day with the nation that flies it (fly) or with the one it flies to: by the Tourism of
   the other, as within the region, and twice as much */
function wgFlyPays(V,id,n,now=Date.now()){
  const o=wgOther(V,id),fly=V.a===id,F=WG_RULES.fly,base=(AIR_RULES.pax[0]+o.tr/AIR_RULES.pax[1])*F.x*(wgFair(now)===(fly?V.rb:REG.id)?WG_RULES.fairX:1);if(!fly)return base*F.host;
  const A=wgPorts(n,now)[0];return base*(A?airTerm(A):1)*(V.v?1-WG_RULES.lay:1);
}
const wgOil=(V,A)=>airOil(airFarD(V.rb,V.ra),A)*(wgBridge(V.ra,V.rb)?WG_RULES.half:1);
/* the oil a trade's cargo burns, u units both ways together */
const wgCargo=(u,A,V)=>airCargo(u,A)*(A.t>=4&&A.ln==='hub'?1:WG_RULES.cargo)*(wgBridge(V.ra,V.rb)?WG_RULES.half:1);
/* what the region's links come to, for each nation of T.list: {oil, goods, tour, out: {}, in: {}, deals: [{V, give, get, A, fly}]} */
function wgFx(T,now=Date.now()){
  const k=Math.floor(now/60000)+'|'+WG.rev+'|'+npcRev+'|'+num0(S.nation&&S.nation.updatedAt),m=WG.memo.get(T);if(m&&m.k===k&&m.n===S.nation&&m.w===S.world)return m.L;
  const L=T.list.map(()=>null),R=WG_RULES,at=i=>L[i]||(L[i]={oil:0,goods:0,tour:0,out:{},in:{},deals:[]}),idx=(id,rg)=>rg===REG.id&&T.byId[id]!==undefined&&!T.list[T.byId[id]].npc?T.byId[id]:-1;
  for(const V of WG.docs.values()){
    if(!wgLive(V)||V.k==='aid')continue;
    if(V.k==='fleet'){const on=Object.keys(V.m).filter(u=>V.m[u].ok);for(const u of on){const i=idx(u,V.m[u].rg);if(i<0||wgState(V,u,T.list[i].n,now))continue;const x=at(i);x.goods+=(on.length-1)*R.fleetFx.goods*(wgFair(now)===REG.id?R.fairX:1);x.tour+=(on.length-1)*R.fleetFx.tour;}continue;}
    for(const [id,rg] of [[V.a,V.ra],[V.b,V.rb]]){
      const i=idx(id,rg);if(i<0)continue;const n=T.list[i].n,fly=V.a===id;if(wgState(V,id,n,now))continue;const x=at(i),A=wgPorts(n,now)[0];
      if(V.k==='twin')x.tour+=R.twin.tour;else if(V.k==='cons')x.tour+=R.cons.tour;
      else if(V.k==='fly'){const g=wgFlyPays(V,id,n,now);x.goods+=g;x.tour+=fly?R.fly.tour:R.fly.in;if(fly){x.oil+=wgOil(V,A);const h=V.v?idx(V.v,REG.id):-1;if(h>=0)at(h).goods+=g/(1-R.lay)*R.lay;}}
      else {if(fly)x.oil+=wgOil(V,A);x.deals.push({V,give:fly?V.ag:V.bg,get:fly?V.bg:V.ag,A,fly});}
    }
  }
  for(const x of L)if(x)x.tour=Math.min(R.tour,x.tour);WG.memo.set(T,{k,n:S.nation,w:S.world,L});return L;
}
/* the oil and the goods, and the trades: of what a side promised goes as much as it makes, and as much as the other says that
   it can send (V.sh); what is left of it is what the region's own deals and people have */
function wgEcon(T,prod,dem,now=Date.now()){
  if(!WG.docs.size)return;const agg=cityState(T).agg,F=wgFx(T,now),me=T.byId[myId()],lay=[];
  F.forEach((x,i)=>{
    if(agg[i])agg[i].gwy=x;if(!x)return;x.out={};x.in={};x.fuel=x.oil;dem.oil[i]+=x.oil;prod.goods[i]+=x.goods;const req={},had={};for(const d of x.deals){req[d.give[0]]=(req[d.give[0]]||0)+d.give[1];had[d.give[0]]=prod[d.give[0]][i];}
    for(const d of x.deals){
      const r=d.give[0],own=Math.min(1,Math.max(0,had[r])/req[r]),o=d.V.sh[wgOther(d.V,d.fly?d.V.a:d.V.b).id],f=Math.min(own,typeof o==='number'?clamp(o,0,1):1),keep=d.fly&&d.V.v?1-WG_RULES.lay:1,g=d.get[0],q=d.get[1]*f;if(i===me)WG.share[d.V.id]=own;
      d.f=f;prod[r][i]-=d.give[1]*f;x.out[r]=(x.out[r]||0)+d.give[1]*f;prod[g][i]+=q*keep;x.in[g]=(x.in[g]||0)+q*keep;
      if(d.fly){d.oil=wgCargo(d.give[1]*f+q,d.A,d.V);dem.oil[i]+=d.oil;x.fuel+=d.oil;if(keep<1&&T.byId[d.V.v]!==undefined)lay.push([T.byId[d.V.v],g,q*(1-keep)]);}
    }
  });
  for(const [i,r,q] of lay){prod[r][i]+=q;const x=F[i]||(F[i]={oil:0,goods:0,tour:0,out:{},in:{},deals:[],fuel:0});x.in[r]=(x.in[r]||0)+q;if(agg[i])agg[i].gwy=x;}
}
rsEcon=(f=>function(T,prod,dem){const r=f.apply(this,arguments);try{wgEcon(T,prod,dem);}catch(e){console.warn('gateway',e);}return r;})(rsEcon);
/* a twin city is happier, on either side */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);if(!WG.docs.size||!ct||ct.npc)return m;
  for(const V of WG.docs.values())if(V.k==='twin'&&wgLive(V)){const a=V.a===ct.fid&&V.ca===ct.c&&V.ra===REG.id;if(!a&&!(V.b===ct.fid&&V.cb===ct.c&&V.rb===REG.id))continue;
    m.parts.push([WG_RULES.twin.mood,`Twinned with ${a?V.dn:V.cn}, ${wgReg(a?V.rb:V.ra)}`]);m.v=clamp(m.v+WG_RULES.twin.mood,0,100);}
  return m;
})(cxMood);
/* the Tourism links bring a nation comes and goes with them, as that of passenger routes does (airTourSync) */
function wgTourSync(n,want){
  const had=num0(n.gwtr),v=num0(n.s&&n.s.tour),to=clamp(v+want-had,0,100),got=Math.round((to-v)*100)/100;if(!n.s||Math.abs(got)<0.01)return false;
  n.s={...n.s,tour:v+got};const k=Math.round((had+got)*100)/100;if(k>0)n.gwtr=k;else delete n.gwtr;return true;
}
/* has it been all round the world: its own region and its stamps leave no gap of more than a third of the way round */
function wgRound(n){const X=[REG.id,...Object.keys((n&&n.psp)||{})].filter(r=>WORLD_AT[r]).map(r=>WORLD_AT[r][0]).sort((a,b)=>a-b);let gap=X.length?WORLD.W-X[X.length-1]+X[0]:WORLD.W;for(let i=1;i<X.length;i++)gap=Math.max(gap,X[i]-X[i-1]);return gap<=WORLD.W/3;}

/* ── the record ── */
const wgEntries=n=>Array.isArray(n&&n.gwq)?n.gwq:[],wgCost=(k,cut)=>{const o={...(WG_RULES.fee[k]||{})};if(cut)for(const r in o)o[r]=Math.round(o[r]*WG_RULES.cons.cut);return o;};
NORM_HOOKS.push((n,d)=>{
  d=d||{};const uid=v=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v),cell=v=>Number.isInteger(v)&&v>=0&&v<1e7,amt=(v,max)=>{const o={};for(const r of RES){const q=wgObj(v)[r];if(typeof q==='number'&&q>0&&q<=max)o[r]=q;}return o;},pr=v=>Array.isArray(v)&&RES.includes(v[0])&&Number.isInteger(v[1])&&v[1]>0&&v[1]<=WG_RULES.units[1]?[v[0],v[1]]:null;
  const L=(Array.isArray(d.gwq)?d.gwq:[]).filter(e=>e&&typeof e==='object'&&typeof e.id==='string'&&WG_ID.test(e.id)&&(e.k==='fund'||WG_K.includes(e.k))&&num0(e.t)>0).slice(-12).map(e=>{
    const o={id:e.id,k:e.k,t:e.t,p:amt(e.p,20000)};if(uid(e.to))o.to=e.to;if(WORLD_AT[e.rg])o.rg=e.rg;if(uid(e.v))o.v=e.v;for(const c of ['ca','cb'])if(cell(e[c]))o[c]=e[c];for(const c of ['ag','bg']){const q=pr(e[c]);if(q)o[c]=q;}
    if(e.k==='fleet'){o.nm=String(e.nm||'').slice(0,24);o.m=(Array.isArray(e.m)?e.m:[]).filter(uid).slice(0,5);o.rgs={};for(const u of o.m)if(WORLD_AT[wgObj(e.rgs)[u]])o.rgs[u]=e.rgs[u];}
    if(e.k==='aid'||e.k==='fund')o.g=amt(e.g,20000);if(e.f===1)o.f=1;return o;});
  if(L.length)n.gwq=L;else delete n.gwq;
  const T=(Array.isArray(d.gwt)?d.gwt:[]).filter(x=>typeof x==='string'&&WG_DOC.test(x)).slice(0,20);if(T.length)n.gwt=T;else delete n.gwt;
  for(const k of ['psp','gwx']){const o={};for(const [r,t] of Object.entries(wgObj(d[k])))if(WORLD_AT[r]&&num0(t)>0)o[r]=t;if(Object.keys(o).length)n[k]=o;else delete n[k];}
  if(d.gwno===1)n.gwno=1;else delete n.gwno;const q=num0(d.gwtr);if(q>0&&q<=WG_RULES.tour)n.gwtr=q;else delete n.gwtr;if(WORLD_AT[d.gwr])n.gwr=d.gwr;else delete n.gwr;
});
/* prices are paid and given back as the nation is saved, by n._gw: add an entry to pay for, drop an entry's id (back: all of
   its price, or the part of it that is named), take an aid flight's cargo {id, g} */
COMMIT_HOOKS.push((n,old,now)=>{
  const o=n&&n._gw;if(!n||n.npc||!o)return [];delete n._gw;now=now||Date.now();const L=wgEntries(n),st=stockNow(n,now);let ch=false;
  const give=c=>{for(const r in c)if(c[r]>0){st[r]=stockLimit(n,r,num0(st[r])+c[r],st[r]);ch=true;}};
  if(o.add&&!L.some(e=>e.id===o.add.id)&&Object.keys(o.add.p).every(r=>num0(st[r])+1e-6>=o.add.p[r])){for(const r in o.add.p)st[r]=num0(st[r])-o.add.p[r];n.gwq=L.concat({...o.add,t:now});n.gwr=REG.id;ch=true;}
  if(o.drop){const e=L.find(x=>x.id===o.drop);if(e){n.gwq=L.filter(x=>x!==e);if(o.back)give(o.back===1?e.p:o.back);}}
  if(o.take&&!(n.gwt||[]).includes(o.take.id)){n.gwt=[o.take.id].concat(n.gwt||[]).slice(0,20);give(o.take.g);}
  if(ch){n.stock=roundStock(st);n.stockAt=now;}if(n.gwq&&!n.gwq.length)delete n.gwq;return [];
});

/* ── the region's links and the state of the world, as the server keeps them ── */
/* the economy is worked out again with the city figures: the links are in neither one's key, and each city's figures hold what
   the economy made of them (agg[i].gwy) */
function wgChanged(){WG.rev++;polMemo.k='';econMemo.v=null;cityMemo={T:null,k:'',v:null};
  /* a page that shows links is drawn again; any other one when this nation's own links change: the menu and the bell tell of an offer */
  const k=wgMine().map(V=>V.id+V.st+(V.k==='fleet'?Object.values(V.m).filter(m=>m.ok).length:'')).join('|'),own=k!==WG.own;WG.own=k;if((own||['gateway','greatmap','airroutes','world'].includes(S.view))&&!alTyping())quietRender();}
function wgConnect(){
  if(hmQuiet()||!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;const reg=REG.id;if(WG.reg===reg&&WG.un.length)return;
  for(const u of WG.un)try{u();}catch(e){}WG.un=[];WG.reg=reg;WG.ready=false;WG.docs=new Map();WG.st=null;if(!wgOn())return;
  try{
    WG.un.push(S.db.collection('regionLinks').where('r','array-contains',reg).as('gateway.links').onSnapshot(qs=>{
      const m=new Map();for(const d of qs.docs){try{const V=wgNorm(d.id,d.data()||{});if(V)m.set(d.id,V);}catch(e){}}WG.docs=m;WG.ready=true;wgChanged();},()=>{WG.ready=false;}));
    WG.un.push(S.db.doc('gatewayState/world').as('gateway.world').onSnapshot(s=>{WG.st=s&&s.exists?s.data()||{}:{};wgChanged();},()=>{}));
  }catch(e){}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{wgConnect();}catch(e){}return r;})(connect);
