/* ───────── joint ventures: a border road, a border railway or a toll bridge built with a neighbour (16 November 2026) ─────────
   Ventures are the server's (ventures/{uid}_{id}, functions/ventures.js; JV_RULES beside TY_RULES is its rules' copy). A
   nation proposes one to a nation it shares a border with, from the Diplomacy page's Ventures tab (also from
   that nation's row in Relations, its page, or one of its hexes on the map). The route is found here (jvSite): the
   shortest road or railway between a city of each through the two lands, crossing the border once, or the bridge over a
   river that is their border nearest the capital. Each side pays its half (JV_RULES.cost): its commit takes it and lists
   it in n.jvp (the shared half, where the server reads it, as it reads Supply Caches): {id, w:'a', k, to, ca, cb, path,
   t, f?, pl?} for the proposer (f once filed), {v (the venture's document id), w:'b', k, t, pl} for the side that
   accepts. jvTick files what is still to file and settles the rest: an entry whose venture was accepted is spent (and
   counted for the achievements: jvj, jvk:<kind>, jvpl with a player); one whose venture was declined, withdrawn,
   lapsed or vanished is given back, once the server itself says so (jvServer). A venture gives its two sides (jvCityFx,
   jvFlow) only while it is built, the two are at peace, and its route still runs between them (jvWhole): a share more
   output in each end city and deals between the two flowing a little more, or a bridge's tolls a day. Ending one takes
   notice and costs goodwill with the other. The helpers the cities and the economy call are function declarations, as
   those run before this part of the script. */
/* the sea tunnel (29 November 2026, the owner's): bored under at most JV_RULES.tunnel hexes of water from a shore of the
   proposer to one of the other's, so the two need not share a border (jvPartners: those that do, and those whose land lies
   that close across the water). It is dearer than any tunnel a nation bores alone (MP_TYPES.tunnel, MP_TUNNEL), and gives
   both sides tolls a day, a share more output in a city at either end, and deals between them flowing a share more. Only
   the land at its two ends has to stay theirs (jvWhole). */
const JV_K={road:['Border road','Road'],rail:['Border railway','Railway'],bridge:['Toll bridge','Toll bridge'],tunnel:['Sea tunnel','Sea tunnel'],air:['Joint air route','Air Route']};
/* each kind's three levels, and a regional line's kind and name (17 Dec 2026) */
const JV_LV_K={road:['Border road','Paved highway','Grand trunk road'],rail:['Border railway','Double track','Express line'],bridge:['Toll bridge','Stone bridge','Grand bridge'],tunnel:['Sea tunnel','Twin bore','Great tunnel'],air:['Joint air route','Air shuttle','Air bridge']},JV_LINE_K={road:['Regional road','Way'],rail:['Regional railway','Line'],air:['Shared airline','Airline']};
/* a shared airline (29 Dec 2026, docs/air-routes.md) is kept as a regional line is: its members (m) and an Airport of each
   (c), but m[0] is the hub every other station flies to, it has no land between, and it has a name (nm) */
function jvLineWord(V){return V.k==='air'?'airline':'line';}
const JV_ID=/^[a-z0-9]{6,16}$/,JV_DOC=/^[\w-]{1,128}_[a-z0-9]{6,16}$/,JV_GRACE=10*60e3;
/* the server's refusals that are final: the half paid comes back */
const JV_BACK=new Set(['registration_required','moderated','banned','jv_old','jv_bad','jv_target','jv_war','jv_max','jv_max_them','jv_exists','jv_npc','jv_gone','jv_air','jv_name']);
/* what a kind gives, at a level (lv, 1 when absent) and, for a regional line, with its number of stations (stops) */
function jvGives(k,lv,stops){const F=JV_RULES.fx[k]||{},L=[],x=(JV_RULES.lv&&JV_RULES.lv.fx[lv||1])||1,pc=v=>String(Math.round(v*x*1000)/10),q=v=>String(Math.round(v*x*10)/10);
  if(F.toll){const t=list(Object.entries(F.toll).map(([r,v])=>`+${q(v)} ${resName(r)}`));L.push(F.city||F.flow?`${t} a day for each side in tolls`:`${t} a day for each side, from the tolls`);}
  if(stops>2){L.push(`+${pc(F.city+JV_RULES.line.stop*(stops-2))}% output in every station city`);L.push(`deals between any two members flow ${pc(F.flow)}% more`);}
  else{if(F.city)L.push(F.toll?`+${pc(F.city)}% output in a city at either end`:`+${pc(F.city)}% output in the city at each end`);
  if(F.flow)L.push(`deals between the two nations flow ${pc(F.flow)}% more`);}
  return L.length>1?L.slice(0,-1).join(', ')+', and '+L[L.length-1]:L.join('');}
function jvCostHTML(k,lv){const c=lv>1?jvCostAt(k,lv):JV_RULES.cost[k];return RES.filter(r=>c[r]).map(r=>`<span class="sc-it">${resIco(r)}<b>${fmt0(c[r])}</b> ${esc(resName(r))}</span>`).join('');}
function jvNorm(id,d){
  const n=v=>typeof v==='number'&&isFinite(v)?v:0,s=v=>typeof v==='string'?v.slice(0,128):'',c=v=>Number.isInteger(v)&&v>=0&&v<1e7;
  const k=JV_RULES.kinds.includes(d.k)?d.k:'',p=Array.isArray(d.p)?d.p.filter(x=>typeof x==='string').slice(0,6):[];
  if(!k||p.length<2||!c(d.ca)||!c(d.cb)||!Array.isArray(d.path))return null;
  /* a regional line (17 Dec 2026): its members in order and a station of each */
  const ids=a=>Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,6):[],m=ids(d.m),st=Array.isArray(d.c)?d.c.filter(c).slice(0,6):[],line=m.length>=2&&st.length===m.length;
  let path=d.path.filter(c).slice(0,(line?m.length-1:1)*JV_RULES.path+1);if(path.length<2)return null;
  /* The route is kept by number on the server, which knows nothing of maps, so one filed before the frontier was found
     on the charted map. Read against the wider rows, every step north or south became a leap across most of a row, the
     venture was "cut", and its red dashes striped the region (19 Nov 2026). It moves with frontCell, as a border
     agreement does: when it was filed before the frontier reached the live game (t), or when a tab still on the charted
     map filed it later, which shows as a route that is no chain of neighbours as read but is one moved. */
  const chain=P=>P.every((x,i)=>!i||jvAdj(P[i-1],x)),moved=path.map(frontCell);
  const old=MAP_COLS!==CHART_COLS&&(n(d.t)<FRONT_AT||!chain(path)&&chain(moved));
  if(old)path=moved;
  const f={};if(d.f&&typeof d.f==='object')for(const [u,v] of Object.entries(d.f))if(typeof v==='number'&&isFinite(v))f[u]=v;
  const tm=o=>{const r={};if(o&&typeof o==='object')for(const [u,v] of Object.entries(o))if(typeof v==='number'&&isFinite(v))r[u]=v;return r;};
  const U=d.up&&typeof d.up==='object'&&[2,3].includes(d.up.lv)&&typeof d.up.id==='string'?{id:s(d.up.id),lv:d.up.lv,by:s(d.up.by),t:n(d.up.t),x:n(d.up.x),ok:ids(d.up.ok),st:['offered','active','declined'].includes(d.up.st)?d.up.st:'declined',at:n(d.up.at),d:n(d.up.d),dby:s(d.up.dby)}:null;
  return {id,k,p,a:s(d.a),b:s(d.b),ca:old?frontCell(d.ca):d.ca,cb:old?frontCell(d.cb):d.cb,path,st:['offered','active','ending','declined'].includes(d.st)?d.st:'',t:n(d.t),x:n(d.x),at:n(d.at),d:n(d.d),end:n(d.end),by:s(d.by),f,npc:!!d.npc,
    ...(line?{m,c:old?st.map(frontCell):st}:{}),...(line&&k==='air'&&typeof d.nm==='string'&&d.nm?{nm:d.nm.slice(0,JV_RULES.line.nm[1])}:{}),...(Array.isArray(d.ok)?{ok:ids(d.ok)}:{}),...(Array.isArray(d.w)?{w:ids(d.w).slice(0,2),wg:ids(d.wg),wo:tm(d.wo)}:{}),out:tm(d.out),
    lv:[2,3].includes(d.lv)?d.lv:1,lvd:n(d.lvd),up:U,rd:n(d.rd)};
}
function jvLive(V,now){return !!V&&(V.st==='active'||(V.st==='ending'&&now<V.end));}
function jvWaiting(V,now){return !!V&&V.st==='offered'&&now<V.x;}
/* one with a computer nation that fell is over (functions/npc-sweep.js ends it); a nation founded again since it joined is
   not bound (the server's jvVoid) */
function jvVoid(V){if(jvNowLine(V,Date.now()).m.some(id=>npcFell(id,null)))return true;for(const id of Object.keys(V.f||{})){const f=V.f[id],d=f?docOf(id):null,b=d?Number(d.founded):0;if(b>0&&b!==f)return true;}return false;}
/* ── wider ventures (17 December 2026, docs/region-ventures.md part 2): the server's helpers (functions/venture-rules.js),
   the same here. A line's members in order and their stations, its line as it stands now (a station at either end whose
   notice ran out has left), the level and since when, an upgrade waiting, the nations crossed that grant right of way ── */
function jvIsLine(V){return Array.isArray(V&&V.m)&&V.m.length>=2;}
function jvMembers(V){return jvIsLine(V)?V.m:[V.a,V.b];}
function jvStops(V){return Array.isArray(V&&V.c)&&V.c.length>=2?V.c:[V.ca,V.cb];}
function jvNowLine(V,now){const m=jvMembers(V).slice(),c=jvStops(V).slice(),out=V.out||{},gone=id=>out[id]>0&&now>=out[id];
  /* a shared airline: any station but the hub may have left */
  if(V.k==='air'){for(let i=m.length-1;i>0&&m.length>2;i--)if(gone(m[i])){m.splice(i,1);c.splice(i,1);}return {m,c,path:c.slice()};}
  for(let mv=true;mv&&m.length>2;){mv=false;if(gone(m[0])){m.shift();c.shift();mv=true;}else if(m.length>2&&gone(m[m.length-1])){m.pop();c.pop();mv=true;}}const P=V.path||[],i=P.indexOf(c[0]),j=P.lastIndexOf(c[c.length-1]);return {m,c,path:i>=0&&j>=i?P.slice(i,j+1):P.slice()};}
function jvLevel(V,now){const u=V&&V.up;return u&&u.st==='active'&&u.at>0&&now>=u.d?u.lv:Math.max(1,(V&&V.lv)||1);}
function jvLevelSince(V,now){const u=V&&V.up;return u&&u.st==='active'&&u.at>0&&now>=u.d?u.d:(V&&(V.lvd||V.d))||0;}
function jvUpWaiting(V,now){return !!(V&&V.up&&V.up.st==='offered'&&now<V.up.x);}
function jvWays(V,now){const wo=V.wo||{};return (V.wg||[]).filter(id=>!(wo[id]>0&&now>=wo[id]));}
function jvComplete(V){const ok=new Set(V.ok||[]),wg=new Set(V.wg||[]);return jvMembers(V).every(id=>ok.has(id))&&(V.w||[]).every(id=>wg.has(id));}
function jvCostAt(k,lv){const c=JV_RULES.cost[k]||{},x=JV_RULES.lv.cost[lv]||1,o={};for(const r in c)o[r]=Math.round(c[r]*x);return Object.assign(o,(JV_RULES.lv.add[k]||{})[lv]);}
/* what an upgrade's part gives back: a part paid before 26 December 2026 was paid without the food (fd marks the others) */
function jvPartBack(e){const c=jvCostAt(e.k,e.lv);if(e.fd!==1)for(const r in (JV_RULES.lv.add[e.k]||{})[e.lv])delete c[r];return c;}
function jvBuildHours(k,legs,lv){return (JV_RULES.hours[k]||0)*Math.max(1,legs)*(JV_RULES.lv.hours[lv]||1);}
/* a member now: one whose notice to leave ran out is not */
function jvIn(V,id,now){return V.st==='offered'||V.st==='declined'?jvMembers(V).includes(id):jvNowLine(V,now).m.includes(id);}
/* at war: any two members, or a member and a nation that grants it right of way */
function jvWar(V,now){const m=jvNowLine(V,now).m,w=jvWays(V,now);for(let i=0;i<m.length;i++){for(let j=i+1;j<m.length;j++)if(atWar(m[i],m[j]))return true;for(const x of w)if(atWar(m[i],x))return true;}return false;}
/* the ventures a nation takes part in (since 17 Dec 2026 as a member now: one that left a line no longer does) */
function jvList(id){const out=[],now=Date.now();for(const V of JV.docs.values())if(jvMembers(V).includes(id)&&jvIn(V,id,now)&&!jvVoid(V))out.push(V);return out;}
function jvOther(V,me){return V.p[0]===me?V.p[1]:V.p[0];}
/* what counts against the limit; joint air routes have one of their own (28 Dec 2026: JV_RULES.airMax) */
function jvHeld(id,now,k){return jvList(id).filter(V=>(V.k==='air')===(k==='air')&&(jvLive(V,now)||jvWaiting(V,now))).length;}
function jvFullWhy(id,k,now,own){const air=k==='air',max=air?JV_RULES.airMax:JV_RULES.max;return jvHeld(id,now,k)-(own||0)>=max?`You already take part in ${max} joint ${air?'air routes and shared airlines':'ventures'}, the most a nation may.`:'';}
function jvAdj(a,b){for(let d=0;d<6;d++)if(MAP.nbr[a*6+d]===b)return true;return false;}
/* the route still runs between the two: every hex one of theirs, each next to the last, from a's end to b's, and for a
   road or railway a city of each at its ends (all: the cities as cityState is working them out, when it asks; false:
   the route alone, for jvOpenAt, which looks at the cities without cityState) */
function jvWhole(V,T,all,now){
  /* since 17 Dec 2026: a line's members, each station its member's, and the hexes between theirs or a nation's that
     grants right of way */
  now=now||Date.now();const L=jvNowLine(V,now),ix=L.m.map(id=>T.byId[id]);if(ix.some(i=>i===undefined))return false;
  const P=L.path;if(P.length<2||L.c.some((c,s)=>T.owner[c]!==ix[s]))return false;
  /* an air route needs no land between: an Airport at each end, one of them within reach of the other (28 Dec 2026) */
  if(V.k==='air')return L.c.every((c,s)=>!s||airPairOk(T,L.c[0],ix[0],c,ix[s],now));
  /* a sea tunnel runs under the water: only the land at its two ends has to be theirs */
  const under=V.k==='tunnel',ok=new Set(ix);for(const id of jvWays(V,now)){const j=T.byId[id];if(j!==undefined)ok.add(j);}
  for(let i=0;i<P.length;i++){if(i&&!jvAdj(P[i-1],P[i]))return false;if(under&&i&&i<P.length-1)continue;if(!ok.has(T.owner[P[i]]))return false;}
  if(V.k==='bridge'||under||all===false)return true;
  const A=all||cityState(T).all;
  return L.c.every((c,s)=>A.some(ct=>ct.c===c&&ct.active&&ct.hi===ix[s]));
}
/* offered, lapsed, declined, building, open, paused (at war), cut (its route broken), ended, void */
function jvState(V,T,now,all){
  if(jvVoid(V))return 'void';
  if(V.st==='declined')return 'declined';
  if(V.st==='offered')return now<V.x?'offered':'lapsed';
  if(V.st==='ending'&&now>=V.end)return 'ended';
  if(V.st!=='active'&&V.st!=='ending')return 'void';
  if(now<V.d||now<(V.rd||0))return 'building';
  try{if(jvWar(V,now))return 'paused';}catch(e){}
  return jvWhole(V,T,all,now)?'open':'cut';
}
/* open, as jvState says, read without cityState: city mood asks while cityState is still working the cities out, so a
   road's or railway's end city is the nation's own record (or a computer nation's city) on a hex it still holds */
function jvCityAt(T,c,hi){
  if(hi===undefined||T.owner[c]!==hi)return false;const x=T.list[hi];if(!x)return false;
  if(x.npc)return npcCities(x.id).some(o=>o.c===c&&!(typeof npcGone==='function'&&npcGone(x.id,o)));
  return cityList(x.n).some(o=>o&&o.c===c);
}
function jvOpenAt(V,T,now){
  if(jvVoid(V)||!jvLive(V,now)||now<V.d||now<(V.rd||0))return false;
  try{if(jvWar(V,now))return false;}catch(e){}
  if(!jvWhole(V,T,false,now))return false;
  if(V.k==='bridge'||V.k==='tunnel'||V.k==='air')return true;const L=jvNowLine(V,now);
  return L.c.every((c,s)=>jvCityAt(T,c,T.byId[L.m[s]]));
}
/* the region's network (17 December 2026): the nations open ventures join, each group of them a network. The largest is
   the one with the most player nations (two at the least); pct is its share of the region's player nations. Worked out
   once a minute for each territory, and again when the ventures change (JV.rev). */
function jvNet(T,now=Date.now()){
  const key=JV.rev+':'+REG.id+':'+Math.floor(now/60000),hit=JV_NET_MEMO.get(T);if(hit&&hit.k===key)return hit.v;
  const par=new Map(),find=c=>{let r=c;while(par.get(r)!==r)r=par.get(r);while(c!==r){const n=par.get(c);par.set(c,r);c=n;}return r;};
  const put=c=>{if(!par.has(c))par.set(c,c);},part=new Map(),open=[];
  for(const V of JV.docs.values()){let ok=false;try{ok=jvOpenAt(V,T,now);}catch(e){ok=false;}
    const m=jvNowLine(V,now).m;if(!ok||m.some(id=>T.byId[id]===undefined)||new Set(m).size<2)continue;open.push(V);
    for(const x of m){put(x);const p=find(x),q=find(m[0]);if(p!==q)par.set(p,q);if(!part.has(x))part.set(x,new Set());for(const y of m)if(y!==x)part.get(x).add(y);}}
  const pl=x=>!!x&&!x.npc&&!x.hid,players=T.list.filter(pl).length,by=new Map();
  for(const id of [...par.keys()].sort()){const r=find(id);if(!by.has(r))by.set(r,{ids:[],pl:0});const g=by.get(r);g.ids.push(id);if(pl(T.list[T.byId[id]]))g.pl++;}
  const nets=[...by.values()].sort((a,b)=>b.pl-a.pl||b.ids.length-a.ids.length||(a.ids[0]<b.ids[0]?-1:1));
  const big=nets[0]&&nets[0].pl>=2?nets[0]:null,on=big?big.pl:0,netOf=id=>par.has(id)?by.get(find(id)):null;
  const v={open,part,nets,big,players,on,pct:players?Math.floor(on*100/players):0,whole:!!big&&on===players,netOf,
    same:(a,b)=>a!==b&&par.has(a)&&par.has(b)&&find(a)===find(b),reach:id=>{const g=netOf(id);return g?g.ids.length-1:0;},onBig:id=>!!big&&netOf(id)===big};
  JV_NET_MEMO.set(T,{k:key,v});return v;
}
/* a crossroads: the level a city reaches with n open ventures ending at it ([n, goods share, mood, name]), or null */
function jvCross(n){return JV_NET.cross.find(x=>n>=x[0])||null;}
/* the open ventures ending at the city on hex c of nation hi (jvOpenAt, so city mood may ask) */
function jvEndsAt(T,c,hi,now){const x=T.list[hi];if(!x)return 0;let k=0;for(const V of jvNet(T,now).open){const L=jvNowLine(V,now);if(L.c.some((q,s)=>q===c&&L.m[s]===x.id))k++;}return k;}
/* deals between a and b flow more while a road, railway or sea tunnel between them is open (the best one counts); with
   none of their own, a little more while the two are on one network (jvNet) */
function jvFlow(a,b,T){
  if(!JV.docs.size||a===b)return 1;const now=Date.now();let f=0;
  for(const V of JV.docs.values()){if(!(JV_RULES.fx[V.k]||{}).flow||!V.p.includes(a)||!V.p.includes(b))continue;try{const m=jvNowLine(V,now).m;if(m.includes(a)&&m.includes(b)&&jvState(V,T,now)==='open')f=Math.max(f,JV_RULES.fx[V.k].flow*(JV_RULES.lv.fx[jvLevel(V,now)]||1));}catch(e){}}
  if(!f)try{if(jvNet(T,now).same(a,b))f=JV_NET.flow;}catch(e){}
  let t=0;try{t=jvTrunkFlow(a,b,T,now);}catch(e){t=0;}
  return 1+f+t;
}
/* the region's trunk line (part 3, game/parts/js/2026-12-17-trunk-line.js fills these in): what it adds to a deal
   between two nations of the region while it runs from end to end, and its station cities then ([cell, nation index]) */
function jvTrunkFlow(a,b,T,now){return 0;}
function jvTrunkCities(T,now){return null;}
/* each open venture's share more output in its two end cities, and a bridge's tolls, for the players' nations. Since 17
   December 2026 a city where JV_NET.cross ventures end is a crossroads, with a share more goods, and all a city gains
   from ventures stops at JV_NET.cityMax. On the city: jv the share of each resource, jvg the goods' share when the
   crossroads adds to it, jvn the ventures ending there, jvx its crossroads, jvcap when the limit held it back. */
function jvCityFx(T,all,agg,now){
  for(const ct of all){delete ct.jv;delete ct.jvg;delete ct.jvn;delete ct.jvx;delete ct.jvcap;delete ct.jvtl;}
  if(!JV.docs.size)return;
  const at=new Map();
  for(const V of JV.docs.values()){
    if(jvState(V,T,now,all)!=='open')continue;
    /* at its level, and a line's stations each a share more for every station beyond two (17 Dec 2026); a nation that
       grants right of way takes its toll */
    const L=jvNowLine(V,now),x0=JV_RULES.lv.fx[jvLevel(V,now)]||1,F=JV_RULES.fx[V.k]||{},city=((F.city||0)+(jvIsLine(V)?JV_RULES.line.stop*Math.max(0,L.m.length-2):0))*x0
      /* what its members' edicts did to its share for some days (joint enterprises, 18 Dec 2026) */
      *(typeof jveVb==='function'?jveVb(V,now):1);
    for(const id of jvWays(V,now)){const hi=T.byId[id],x=T.list[hi],a=agg[hi],W=JV_RULES.wayToll[V.k];if(!x||x.npc||!a||!W)continue;for(const [r,v] of Object.entries(W))a.add[r]=(a.add[r]||0)+v*x0;}
    for(let s=0;s<L.m.length;s++){const hi=T.byId[L.m[s]],cell=L.c[s];
      const x=T.list[hi],a=agg[hi];if(!x||x.npc||!a)continue;
      if(F.toll)for(const [r,v] of Object.entries(F.toll))a.add[r]=(a.add[r]||0)+v*x0;
      const ct=all.find(c=>c.c===cell&&c.active&&c.hi===hi);if(!ct)continue;
      const e=at.get(ct)||{k:0,n:0};e.k+=city;e.n++;at.set(ct,e);}
  }
  /* a station city of the trunk line while it runs: its share more (part 3), inside the same limit */
  let tl=null;try{tl=jvTrunkCities(T,now);}catch(e){tl=null;}
  for(const [cell,hi] of tl||[]){const x=T.list[hi];if(!x||x.npc||!agg[hi])continue;const ct=all.find(c=>c.c===cell&&c.active&&c.hi===hi);if(!ct)continue;
    const e=at.get(ct)||{k:0,n:0};e.k+=JV_TRUNK.city;at.set(ct,e);ct.jvtl=1;}
  const max=JV_NET.cityMax;
  for(const [ct,e] of at){
    const x=T.list[ct.hi],a=agg[ct.hi],X=jvCross(e.n),g=X?X[1]:0,k=Math.min(max,e.k),kg=Math.min(max,e.k+g);
    ct.jvn=e.n;if(X)ct.jvx=X;if(e.k+g>max+1e-9)ct.jvcap=1;if(k)ct.jv=k;if(kg!==k)ct.jvg=kg;
    if(!kg)continue;
    for(const res of RES){const m=res==='goods'?kg:k;if(!m)continue;const Y=CELL_RES[res];let v=Y?ct.dist.reduce((s,c)=>s+Y[c],0):0;
      for(const p in RES_POL)if(x.n.policies?.[p]&&RES_POL[p][res])v*=lawRes(x.n,p,res);
      v=Math.max(0,v+(ct.buildOutput?.[res]||0));if(v)a.add[res]=(a.add[res]||0)+v*m;}
  }
}
mpNetworkBonuses=(f=>function(T,all,agg,now){f.apply(this,arguments);try{jvCityFx(T,all,agg,now);}catch(e){}})(mpNetworkBonuses);

/* the venture's name: the two cities it joins, the river a bridge crosses, or the two shores (a city, or its land) a sea
   tunnel joins */
function jvName(V,now){
  now=now||Date.now();const lv=jvLevel(V,now),LV=lv>1?JV_LV_K[V.k][lv-1].toLowerCase():'';
  if(jvIsLine(V)&&V.nm)return V.nm;
  if(jvIsLine(V)){let all=[];try{all=cityState(territory()).all;}catch(e){}const L=jvNowLine(V,now),nm=c=>{const o=all.find(x=>x.c===c);return o?o.nm:cap1(terrName(c)||'station');};
    return `the ${nm(L.c[0])}–${nm(L.c[L.c.length-1])} ${JV_LINE_K[V.k][1]}`;}
  if(V.k==='tunnel'){let all=[];try{all=cityState(territory()).all;}catch(e){}
    const nm=c=>{const o=all.find(x=>x.c===c);if(o)return o.nm;const k=MAP.comp[c],L=k>=0?MAP.comps[k]:null;return L&&L.name?L.name:'';},A=nm(V.ca),B=nm(V.cb);
    const W=LV||'sea tunnel';return A&&B&&A!==B?`the ${A}–${B} ${W}`:A||B?`the ${W} off ${A||B}`:'the '+W;}
  if(V.k==='bridge'){let r='';try{if(rvData())for(let d=0;d<6;d++)if(MAP.nbr[V.ca*6+d]===V.cb){const id=RV.E6[V.ca*6+d]-1;if(id>=0)r=rvLabelAt(RV.list[id],V.ca);}}catch(e){}const W=LV||'toll bridge';return r?`the ${W} over ${r}`:'the '+W;}
  let all=[];try{all=cityState(territory()).all;}catch(e){}
  const nm=c=>{const o=all.find(x=>x.c===c);return o?o.nm:cap1(terrName(c)||'border');};
  return LV?`the ${LV} from ${nm(V.ca)} to ${nm(V.cb)}`:`the ${nm(V.ca)}–${nm(V.cb)} ${JV_K[V.k][1]}`;
}
/* the best route for a kind between this nation (index i) and j: {ca, cb, path} or {why} */
function jvSite(T,k,i,j){
  const me=T.list[i],them=T.list[j];if(!me||!them)return {why:'Choose a neighbour.'};
  if(k==='tunnel')return jvTunnelSite(T,i,j);
  if(k==='air')return airJvSite(T,i,j);
  if(k==='bridge'){
    if(!rvData())return {why:'The rivers are still being drawn. Try again in a moment.'};
    let best=null,bd=1e9;
    for(let c=0;c<MAP.N;c++){if(T.owner[c]!==i||MAP.T[c]<2)continue;
      for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb<0||T.owner[nb]!==j||MAP.T[nb]<2)continue;const id=RV.E6[c*6+d]-1;if(id<0||RV.list[id].cls<2)continue;
        const dd=hexDist(c,me.cap);if(dd<bd){bd=dd;best={ca:c,cb:nb,path:[c,nb]};}}}
    return best||{why:`No river runs along your border with ${them.n.name}.`};
  }
  const all=cityState(T).all,mine=all.filter(c=>c.active&&c.hi===i&&!c.npc&&(k!=='rail'||c.done.includes('rail')));
  const theirs=new Set(all.filter(c=>c.active&&c.hi===j&&(k!=='rail'||c.npc||c.done.includes('rail'))).map(c=>c.c));
  if(!mine.length)return {why:k==='rail'?'A border railway starts at one of your cities with a completed Railway Station.':'A border road starts at one of your cities.'};
  if(!theirs.size)return {why:k==='rail'?`${them.n.name} has no city with a completed Railway Station.`:`${them.n.name} has no city on the map.`};
  /* through the two lands, or else (17 Dec 2026) across up to JV_RULES.way nations that may grant right of way */
  const from=mine.map(c=>c.c);
  return jvLeg(T,k,i,j,from)||jvLeg(T,k,i,j,from,jvCrossable(T,[me.id,them.id]))||{why:`No city of ${them.n.name}${k==='rail'?' with a Railway Station':''} is within ${JV_RULES.path} hexes of one of yours${k==='rail'?' with a Railway Station':''}, through your two lands or across ${JV_RULES.way===2?'one or two':JV_RULES.way} other player nations.`};
}
/* the shortest road or railway from one of the cells `from` (nation i's) to a city of nation j (or to a cell of goal):
   through the two lands, crossing the border once, or with cross (a set of nations' indexes) also through those, by right
   of way, never back into a land it left and across at most JV_RULES.way of them; at most JV_RULES.path steps and not
   through block. {ca, cb, path, cr: the ids of the nations crossed} or null */
function jvLeg(T,k,i,j,from,cross,block,goal){
  const to=goal||new Set(cityState(T).all.filter(c=>c.active&&c.hi===j&&(k!=='rail'||c.npc||c.done.includes('rail'))).map(c=>c.c));
  if(!to.size)return null;
  const prev=new Map(),dist=new Map(),q=[];for(const c of from)if(!prev.has(c)){prev.set(c,-1);dist.set(c,0);q.push(c);}
  for(let h=0;h<q.length;h++){const c=q[h],d=dist.get(c);
    if(d>0&&to.has(c)){const path=[];for(let x=c;x!==-1;x=prev.get(x))path.unshift(x);
      const runs=[];for(const x of path){const o=T.owner[x];if(runs[runs.length-1]!==o)runs.push(o);}
      const mid=runs.slice(1,-1);if(runs[0]===i&&runs[runs.length-1]===j&&new Set(runs).size===runs.length&&mid.length<=JV_RULES.way)return {ca:path[0],cb:c,path,cr:mid.map(o=>T.list[o].id)};
      continue;}
    if(d>=JV_RULES.path)continue;const oc=T.owner[c];
    for(let e=0;e<6;e++){const nb=MAP.nbr[c*6+e];if(nb<0||prev.has(nb)||MAP.T[nb]<2||(block&&block.has(nb)))continue;const o=T.owner[nb];
      if(!(o===i||o===j||(cross&&cross.has(o)))||(o===i&&oc!==i)||(oc===j&&o!==j))continue;prev.set(nb,c);dist.set(nb,d+1);q.push(nb);}}
  return null;
}
/* the nations a road or railway of these members (ids) may cross by right of way: player nations, not hidden, at peace
   with every one of them; computer nations are never crossed */
function jvCrossable(T,ids){const out=new Set();for(let j=0;j<T.list.length;j++){const x=T.list[j];if(!x||x.npc||x.hid||ids.includes(x.id))continue;let w=false;try{w=ids.some(id=>atWar(id,x.id));}catch(e){}if(!w)out.add(j);}return out;}
/* the nations this one shares a border with, not at war with it */
function jvNeighbours(T){
  const i=T.byId[myId()];if(i===undefined)return [];const out=[];
  for(const j of bordersOf(T,i)){const x=T.list[j];if(!x||x.id===myId())continue;let w=false;try{w=warWith(x.id).war;}catch(e){}if(!w)out.push(x);}
  return out.sort((a,b)=>a.n.name.localeCompare(b.n.name));
}
const JV_SEA=new WeakMap();
/* how far under water a joint sea tunnel may run between i and j (indexes): JV_RULES.tunnel, and JV_RULES.bore more when
   either holds a finished Tunnelling Works in its saved record (21 Dec 2026; functions/venture-rules.js jvBores agrees) */
function jvTunnelReach(T,i,j){const b=x=>!!(x&&!x.npc&&x.n&&typeof nationBuilt==='function'&&nationBuilt(x.n,'tunnelwk'));return JV_RULES.tunnel+(b(T.list[i])||(j!==undefined&&b(T.list[j]))?JV_RULES.bore:0);}
/* the nations (indexes) whose land lies within JV_RULES.tunnel hexes of water of this one's (i), for a sea tunnel */
function jvSeaReach(T,i){
  let m=JV_SEA.get(T);if(!m)JV_SEA.set(T,m=new Map());if(m.has(i))return m.get(i);
  const out=new Set(),seen=new Set(),R=jvTunnelReach(T,i);let fr=[];
  for(let c=0;c<MAP.N;c++){if(T.owner[c]!==i||MAP.T[c]<2)continue;for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&MAP.T[v]<2&&!seen.has(v)){seen.add(v);fr.push(v);}}}
  for(let w=1;w<=R&&fr.length;w++){const nx=[];
    for(const c of fr)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0)continue;
      if(MAP.T[v]>=2){const o=T.owner[v];if(o>=0&&o!==i)out.add(o);continue;}
      if(w<R&&!seen.has(v)){seen.add(v);nx.push(v);}}
    fr=nx;}
  m.set(i,out);return out;
}
/* the nations two borders away (17 Dec 2026): a neighbour's neighbours, across a player nation at peace with this one
   that may grant right of way; {id: the nation between}. Kept by territory */
const JV_ACROSS=new WeakMap();
function jvAcross(T){
  let m=JV_ACROSS.get(T);if(m&&m.me===myId())return m.v;const i=T.byId[myId()],out=new Map();
  if(i!==undefined){const direct=new Set(bordersOf(T,i)),peace=id=>{try{return !atWar(myId(),id);}catch(e){return true;}};
    for(const j of direct){const y=T.list[j];if(!y||y.npc||y.hid||!peace(y.id))continue;
      for(const q of bordersOf(T,j)){const x=T.list[q];if(!x||q===i||direct.has(q)||out.has(x.id)||!peace(x.id))continue;out.set(x.id,y);}}}
  JV_ACROSS.set(T,{me:myId(),v:out});return out;
}
/* the nations a joint venture can be proposed to: those it shares a border with, those a sea tunnel reaches, and those
   across one other nation, at peace */
function jvPartners(T){
  const i=T.byId[myId()];if(i===undefined)return [];const by=new Map(jvNeighbours(T).map(x=>[x.id,x]));
  for(const j of jvSeaReach(T,i)){const x=T.list[j];if(!x||x.id===myId()||by.has(x.id))continue;let w=false;try{w=warWith(x.id).war;}catch(e){}if(!w)by.set(x.id,x);}
  for(const id of jvAcross(T).keys()){const x=T.list[T.byId[id]];if(x&&!by.has(id))by.set(id,x);}
  return [...by.values()].sort((a,b)=>a.n.name.localeCompare(b.n.name));
}
/* a sea tunnel's route from this nation (i) to j: the shortest crossing under water, 1 to JV_RULES.tunnel hexes of it, from
   a shore of i's to land of j's; of the shortest, one with a city at an end first, then the one nearest i's capital */
const JV_TS=new WeakMap();
function jvTunnelSite(T,i,j){
  let m=JV_TS.get(T);if(!m)JV_TS.set(T,m=new Map());const key=i+'|'+j;if(m.has(key))return m.get(key);
  const me=T.list[i],them=T.list[j],R=jvTunnelReach(T,i,j);let all=[],out=null;try{all=cityState(T).all;}catch(e){}
  const city=new Set(all.filter(c=>c.active&&(c.hi===i||c.hi===j)).map(c=>c.c)),cap=Number.isInteger(me.cap)?me.cap:-1,far=c=>cap>=0?hexDist(c,cap):0;
  const src=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&MAP.T[c]>=2&&mpWetBy(c))src.push(c);
  src.sort((a,b)=>(city.has(b)-city.has(a))||(far(a)-far(b))||a-b);
  const prev=new Map();let fr=[];
  for(const c of src)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&MAP.T[v]<2&&!prev.has(v)){prev.set(v,c);fr.push(v);}}
  for(let w=1;w<=R&&fr.length&&!out;w++){const nx=[],hits=[];
    for(const c of fr)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0)continue;
      if(MAP.T[v]>=2){if(T.owner[v]===j)hits.push([c,v]);continue;}
      if(w<R&&!prev.has(v)){prev.set(v,c);nx.push(v);}}
    if(hits.length){const route=([c,v])=>{const p=[v];for(let x=c;;x=prev.get(x)){p.unshift(x);if(MAP.T[x]>=2)break;}return p;};
      const score=p=>(city.has(p[0])?1:0)+(city.has(p[p.length-1])?1:0);
      const ps=hits.map(route).sort((a,b)=>score(b)-score(a)||far(a[0])-far(b[0])||a[0]-b[0]||a[a.length-1]-b[b.length-1]);
      out={ca:ps[0][0],cb:ps[0][ps[0].length-1],path:ps[0]};}
    fr=nx;}
  if(!out)out={why:src.length?`No shore of ${them.n.name} lies within ${R} hexes of water of yours.`:'A sea tunnel starts on a shore of yours, and you hold no coast.'};
  m.set(key,out);return out;
}
/* the kind proposed to `to`: the one chosen, but always a sea tunnel to a nation only across the water, and a road or
   railway to one across another nation's land; a regional line's kind without its l */
function jvKindFor(T,to){
  if(JV.k==='air')return 'air';
  if(JV.k==='lroad'||JV.k==='lrail'||JV.k==='lair')return JV.k.slice(1);
  if(to&&!jvNeighbours(T).some(x=>x.id===to)){const land=jvAcross(T).has(to),sea=(()=>{const i=T.byId[myId()],j=T.byId[to];return i!==undefined&&j!==undefined&&jvSeaReach(T,i).has(j);})();
    if(!land)return 'tunnel';if(!sea||JV.k==='road'||JV.k==='rail')return JV.k==='rail'?'rail':'road';return 'tunnel';}
  return JV_RULES.kinds.includes(JV.k)?JV.k:'road';}
function jvEntries(n){return Array.isArray(n&&n.jvp)?n.jvp:[];}
/* an entry's venture (its document's id), and the entry itself among the record's (an upgrade's part names the upgrade) */
const jvKey=e=>e.w==='a'?myId()+'_'+e.id:e.v;
function jvEKey(e){return e.w==='a'?'a:'+e.id:e.w==='u'?'u:'+e.v+':'+e.id:'b:'+e.v;}
/* why this nation cannot propose a k to id now, or '' (site: the route found) */
function jvWhyNot(id,k,T,now,site){
  const n=S.nation,x=id?findNation(id):null;
  if(OBS)return obsWord()+': nothing can be changed.';
  if(S.mode!=='world')return 'Joint ventures need the online game.';
  if(PV||tabPassive)return 'Nothing can be proposed from this tab.';
  if(!n||!x||x.me)return 'Choose a neighbour.';
  {const w=jvFullWhy(myId(),k,now);if(w)return w+' End one, or withdraw an offer, first.';}
  if(jvList(myId()).some(V=>!jvIsLine(V)&&V.k===k&&V.p.includes(id)&&(jvLive(V,now)||jvWaiting(V,now))))return `You already have a ${JV_K[k][0].toLowerCase()} with ${x.n.name}, built or offered.`;
  if(jvEntries(n).some(e=>e.w==='a'&&e.to===id&&e.k===k&&!e.f&&!e.m))return 'That proposal is on its way: it goes as soon as your nation is saved.';
  if(site&&site.why)return site.why;
  const miss=lacking(JV_RULES.cost[k],stockNow(n,now));if(miss.length)return 'Your half needs '+list(miss)+' more.';
  if(x.npc){const af=affinity(x.n,n);if(af<JV_RULES.npcMin)return `${x.n.name} would decline: its affinity with you is ${af}, and a joint venture needs ${JV_RULES.npcMin}.`;}
  return '';
}

/* commit() keeps only the stock it can account for, so halves are paid and given back inside a commit hook: m._jv an entry
   to pack (its half taken), m._jvf ids filed, m._jvs keys spent (the venture was accepted), m._jvb a key to give back,
   m._jvg the nation whose goodwill an ended venture costs (since 17 Dec 2026 also a list of them, and m._jvt tallies to
   count: a right of way granted), m._jvm tallies to raise to what they should be (jvShort). An upgrade's part is an entry
   {v, w:'u', id (the upgrade's), k, lv, t, o (1: proposed it)}, its cost the level's share of the half (jvCostAt); a
   line's half is marked ln, and a proposal lists its members (m), stations (c) and the nations it crosses (cr) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];now=now||Date.now();
  const p=n._jv,fl=n._jvf,sp=n._jvs,b=n._jvb,g=n._jvg,tl=n._jvt,mt=n._jvm;delete n._jv;delete n._jvf;delete n._jvs;delete n._jvb;delete n._jvg;delete n._jvt;delete n._jvm;
  const L=()=>jvEntries(n),key=jvEKey,same=k=>e=>key(e)===k||(e.w==='a'?e.id===k:e.w==='b'&&e.v===k),costOf=e=>e.w==='u'?jvCostAt(e.k,e.lv):JV_RULES.cost[e.k],backOf=e=>e.w==='u'?jvPartBack(e):costOf(e);
  if(p&&typeof p==='object'&&JV_RULES.kinds.includes(p.k)&&(p.w==='a'||p.w==='b'||p.w==='u'&&[2,3].includes(p.lv))&&!L().some(e=>key(e)===key(p))){
    const cost=costOf(p),st=stockNow(n,now);
    if(RES.every(r=>!cost[r]||num0(st[r])+1e-6>=cost[r])){for(const r of RES)if(cost[r])st[r]=num0(st[r])-cost[r];n.stock=roundStock(st);n.stockAt=now;n.jvp=L().concat({...p,t:now,...(p.w==='u'&&(JV_RULES.lv.add[p.k]||{})[p.lv]?{fd:1}:{})});}
  }
  if(Array.isArray(fl))n.jvp=L().map(e=>(e.w==='a'&&fl.includes(e.id))||fl.includes(key(e))?{...e,f:1}:e);
  if(Array.isArray(sp))for(const k of sp){const e=L().find(same(k));if(!e)continue;n.jvp=L().filter(x=>x!==e);
    if(e.w==='u'){gbBump(n,'jvlv'+e.lv,1,now);continue;}gbBump(n,'jvj',1,now);gbBump(n,'jvk:'+e.k,1,now);if(e.pl)gbBump(n,'jvpl',1,now);if(e.ln)gbBump(n,'jvline',1,now);}
  if(typeof b==='string'){const e=L().find(same(b));
    if(e){const cost=backOf(e)||{},st=stockNow(n,now);for(const [r,v] of Object.entries(cost))st[r]=stockLimit(n,r,num0(st[r])+v,st[r]);n.stock=roundStock(st);n.stockAt=now;n.jvp=L().filter(x=>x!==e);}}
  for(const x of typeof g==='string'?[g]:Array.isArray(g)?g.slice(0,6):[])if(typeof x==='string'&&x){const gw={...(n.gw||{})};gw[x]=clamp((gw[x]||0)-JV_RULES.leaveGw,-GW_MAX,GW_MAX);n.gw=gw;}
  if(Array.isArray(tl))for(const k of tl)if(k==='jvway')gbBump(n,k,1,now);
  if(mt&&typeof mt==='object')for(const [k,v] of Object.entries(mt))if(/^jv(j|pl|line|k:(road|rail|bridge|tunnel|air))$/.test(k)&&Number.isInteger(v)&&v<=60){const d=v-tallyOf(n,k);if(d>0)gbBump(n,k,d,now);}
  if(Array.isArray(n.jvp)){n.jvp=n.jvp.filter(e=>now-e.t<JV_RULES.keep+JV_RULES.answer).slice(-12);if(!n.jvp.length)delete n.jvp;}
  return [];
});
NORM_HOOKS.push((n,d)=>{
  const cell=v=>Number.isInteger(v)&&v>=0&&v<1e7,uid=v=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v),tm=v=>typeof v==='number'&&isFinite(v)&&v>0;
  /* a line's proposal lists its members (m, this nation first) and stations (c); one that crosses nations, cr (17 Dec 2026) */
  const LN=JV_RULES.line,line=e=>Array.isArray(e.m)&&e.m.length>=LN.min&&e.m.length<=LN.max&&e.m.every(uid)&&Array.isArray(e.c)&&e.c.length===e.m.length&&e.c.every(cell);
  const crs=e=>e.cr===undefined||Array.isArray(e.cr)&&e.cr.length<=JV_RULES.way&&e.cr.every(uid);
  const ok=e=>e&&JV_RULES.kinds.includes(e.k)&&tm(e.t)&&(e.w==='a'?typeof e.id==='string'&&JV_ID.test(e.id)&&uid(e.to)&&cell(e.ca)&&cell(e.cb)&&Array.isArray(e.path)&&e.path.length>=2&&e.path.length<=(line(e)?e.m.length-1:1)*JV_RULES.path+1&&e.path.every(cell)&&(e.m===undefined||line(e))&&crs(e)
    :e.w==='b'?typeof e.v==='string'&&JV_DOC.test(e.v):e.w==='u'&&typeof e.v==='string'&&JV_DOC.test(e.v)&&typeof e.id==='string'&&JV_ID.test(e.id)&&[2,3].includes(e.lv));
  const fl=e=>({...(e.f===1?{f:1}:{}),...(e.pl===1?{pl:1}:{}),...(e.ln===1?{ln:1}:{}),...(e.o===1?{o:1}:{}),...(e.cl===1?{cl:1}:{}),...(e.fd===1?{fd:1}:{})});
  if(d&&Array.isArray(d.jvp)){const a=d.jvp.filter(ok).slice(-12).map(e=>e.w==='a'?{id:e.id,w:'a',k:e.k,to:e.to,ca:e.ca,cb:e.cb,path:e.path.slice(),t:e.t,...(line(e)?{m:e.m.slice(),c:e.c.slice(),...(e.k==='air'&&typeof e.nm==='string'?{nm:e.nm.slice(0,LN.nm[1])}:{})}:{}),...(e.cr&&e.cr.length?{cr:e.cr.slice()}:{}),...fl(e)}
      :e.w==='u'?{v:e.v,w:'u',id:e.id,k:e.k,lv:e.lv,t:e.t,...fl(e)}:{v:e.v,w:'b',k:e.k,t:e.t,...fl(e)});
    if(a.length)n.jvp=a;else delete n.jvp;}else delete n.jvp;
});
/* the achievements read the tallies at the next commit (their hook runs before this section's): one at once */
function jvRecount(){setTimeout(()=>{try{if(S.nation&&!OBS)commit(clone(S.nation));}catch(e){}},60);}

/* the region's ventures, as the server keeps them */
function jvConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(JV.reg===reg&&JV.unsub)return;
  if(JV.unsub)try{JV.unsub();}catch(e){}
  JV.reg=reg;JV.ready=false;
  try{JV.unsub=S.db.collection('ventures').where('reg','==',reg).as('frontier.ventures').onSnapshot(qs=>{
    const m=new Map();for(const d of qs.docs){try{const V=jvNorm(d.id,d.data()||{});if(V)m.set(d.id,V);}catch(e){}}
    JV.docs=m;JV.rev++;JV.ready=true;JV.err='';polMemo.k='';cityMemo={T:null,k:'',v:null};NVX.ver++;
    if(['diplomacy','visit','airroutes'].includes(S.view)&&!alTyping())quietRender();else if(S.view==='map')redrawMaps();
    try{jvTick();}catch(e){}
  },e=>{JV.err=(e&&e.message)||'unavailable';JV.ready=true;});}catch(e){JV.ready=true;}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{jvConnect();}catch(e){}return r;})(connect);
async function jvAct(op,d,done){
  if(OBS){toast(obsWord()+': nothing can be changed.');return null;}
  if(S.mode!=='world'){toast('Joint ventures need the online game.');return null;}
  if(JV.busy)return null;JV.busy=op;JV.msg='';render();
  try{const r=(await alReq(Object.assign({op},d)))||{};if(done)done(r);return r;}
  catch(e){JV.msg=alErrText(e);toast(JV.msg);return null;}
  finally{JV.busy='';render();}
}
/* filing a packed half: the proposal (jvOffer) or the acceptance (jvAnswer), once the save that took it is in. 'offered',
   'active', 'paid' (this side has paid, the others not yet), 'wait' (ask again later) or 'back:<why>' (refused for good,
   the half given back). An upgrade's part is filed as its proposal (jvUp) or a payment (jvUpAnswer) */
async function jvFile(e){
  if(remoteDirty||remoteBusy||saveFailed)return 'wait';
  const k=jvKey(e),u=e.w==='u';
  let r;try{r=e.w==='a'?await alReq({op:'jvOffer',id:e.id}):u?await alReq(e.o?{op:'jvUp',vid:e.v,id:e.id}:{op:'jvUpAnswer',vid:e.v,id:e.id,yes:true}):await alReq({op:'jvAnswer',vid:e.v,yes:true});}
  catch(err){const c=err&&err.details&&err.details.code||'';if(JV_BACK.has(c)){jvGiveBack(u?jvEKey(e):k);return 'back:'+((err&&err.message)||'');}return 'wait';}
  if(!r||r.ok===false){jvGiveBack(u?jvEKey(e):k);return 'back:That offer is no longer there.';}
  const n=clone(S.nation);if(r.st==='active')n._jvs=[u?jvEKey(e):e.w==='a'?e.id:e.v];else n._jvf=[e.w==='a'?e.id:jvEKey(e)];commit(n);jvRecount();
  return r.st==='active'?'active':e.w==='a'?'offered':'paid';
}
function jvGiveBack(k){const id=k.startsWith(myId()+'_')&&jvEntries(S.nation).some(e=>e.w==='a'&&myId()+'_'+e.id===k)?k.slice(myId().length+1):k;const n=clone(S.nation);n._jvb=id;commit(n);}
function jvToast(e,r){
  const V=JV.docs.get(jvKey(e)),line=e.w==='a'?Array.isArray(e.m):!!V&&jvIsLine(V),nm=nameOf(e.w==='a'?e.to:e.w==='u'?(V&&V.up&&V.up.by)||'':(V||{}).a);
  const K=line?JV_LINE_K[e.k][0].toLowerCase():e.w==='u'?JV_LV_K[e.k][e.lv-1].toLowerCase():JV_K[e.k][0].toLowerCase(),legs=line?(e.m||(V&&V.m)||[0,0]).length-1:1;
  const ready=fmtDur(jvBuildHours(e.k,legs,e.w==='u'?e.lv:1)*3600e3),wide=line||(e.cr&&e.cr.length);
  if(e.w==='u'){if(r==='active')toast(`Work on the ${K} has begun: it will be ready in ${ready}. The venture stays open meanwhile.`);
    else if(r==='paid')toast(e.o?`The ${K} is proposed. The others have ${JV_RULES.answerWide/DAY} days to pay their parts.`:`You paid your part of the ${K}. Work begins once every member has paid.`);
    else if(r.startsWith('back:'))toast(`The ${K} could not go ahead: ${r.slice(5)} Your part is back in your stockpile.`);return;}
  if(r==='active')toast(e.w==='a'?`${line?'Every station':nm} agreed. Work on the ${K} has begun: it will be ready in ${ready}.`:`You accepted. Work on the ${K} with ${nm} has begun: it will be ready in ${ready}.`);
  else if(r==='offered')toast(line?`A ${K} is proposed to ${e.m.length-1} nations. They have ${JV_RULES.answerWide/DAY} days to answer.`:`A ${K} is proposed to ${nm}. ${wide?`They, and every nation it crosses, have ${JV_RULES.answerWide/DAY}`:`They have ${JV_RULES.answer/DAY}`} days to answer.`);
  else if(r==='paid')toast(`You paid your half of the ${K}. Work begins once every member has paid${V&&V.w&&V.w.length?' and every nation it crosses has agreed':''}.`);
  else if(r.startsWith('back:'))toast(`The ${K}${line?'':` with ${nm}`} could not go ahead: ${r.slice(5)} Your half is back in your stockpile.`);
}
/* proposing: the half is packed, saved, then filed */
async function jvPropose(){
  const n=S.nation;if(!n||JV.busy||JV.tick)return;
  /* a regional line (17 Dec 2026): its stations in order, this nation first */
  const T=territory(),now=Date.now(),fleet=JV.k==='lair'?airLineSite(T,(JV.al||{}).hub,(JV.al||{}).st||[]):null;
  const line=JV.k==='lroad'||JV.k==='lrail'||!!fleet,ids=fleet?fleet.m||[myId()]:line?[myId(),...(JV.st||[]).filter(Boolean)]:null;
  const to=line?ids[1]:JV.to,k=jvKindFor(T,to),i=T.byId[myId()],j=T.byId[to];
  const site=fleet||(line?jvLineSite(T,k,ids):i!==undefined&&j!==undefined?jvSite(T,k,i,j):{why:'Choose a neighbour.'}),why=line?jvLineWhyNot(ids,k,T,now,site):jvWhyNot(to,k,T,now,site);
  if(why){JV.msg=why;render();return;}
  const id=(Date.now().toString(36)+Math.random().toString(36).slice(2,8)).slice(-12),x=T.list[j],cr=Object.assign(site.cr&&site.cr.length?{cr:site.cr}:{},JV.call?{cl:1}:{});
  const m=clone(n);m._jv=line?{id,w:'a',k,to,ca:site.c[0],cb:site.c[site.c.length-1],path:site.path,m:ids,c:site.c,...cr,...(fleet?{nm:String(JV.al.nm||'').trim().slice(0,JV_RULES.line.nm[1])}:{}),ln:1,...(ids.slice(1).some(y=>!(findNation(y)||{}).npc)?{pl:1}:{})}
    :{id,w:'a',k,to,ca:site.ca,cb:site.cb,path:site.path,...cr,...(x.npc?{}:{pl:1})};commit(m);JV.call=false;
  const e=jvEntries(S.nation).find(q=>q.w==='a'&&q.id===id);if(!e){JV.msg='Your half could not be taken from your stockpile.';render();return;}
  JV.busy='jvOffer';JV.msg='';render();
  try{try{saveSoon();await flushNow();}catch(err){}
    const r=await jvFile(e);if(r==='wait')toast('Your proposal goes as soon as your nation is saved.');else jvToast(e,r);}
  finally{JV.busy='';render();}
}
/* accepting: this side's half is packed, saved, then the answer is filed */
async function jvAccept(vid){
  const n=S.nation,V=JV.docs.get(vid),now=Date.now();if(!n||!V||JV.busy||JV.tick)return;
  if(!jvWaiting(V,now)){JV.msg='That offer is no longer there.';render();return;}
  {const w=jvFullWhy(myId(),V.k,now,1);if(w){JV.msg=w;render();return;}}
  const miss=lacking(JV_RULES.cost[V.k],stockNow(n,now));if(miss.length){JV.msg='Your half needs '+list(miss)+' more.';render();return;}
  if(!jvEntries(n).some(e=>e.w==='b'&&e.v===vid)){const m=clone(n);m._jv={v:vid,w:'b',k:V.k,pl:1,...(jvIsLine(V)?{ln:1}:{})};commit(m);}
  const e=jvEntries(S.nation).find(q=>q.w==='b'&&q.v===vid);if(!e){JV.msg='Your half could not be taken from your stockpile.';render();return;}
  JV.busy='jvAnswer';JV.msg='';render();
  try{try{saveSoon();await flushNow();}catch(err){}
    const r=await jvFile(e);if(r==='wait')toast('Your answer goes as soon as your nation is saved.');else jvToast(e,r);}
  finally{JV.busy='';render();}
}
/* The region's list may be behind what stands. The database keeps a copy on each device, and on opening the page the list
   is first what this browser saw on its last visit: a phone that was away when the offer was made on a computer lacks it,
   and one opened days later still holds it unanswered. A half was given back on that word alone, so a proposal waiting for
   its answer lost its entry, and when the neighbour then accepted, nothing was left to count: no Common Ground, and Build
   a joint venture stayed open (VIT-KYJNY, 22 Dec 2026). So before a half goes back because its venture is gone or its
   time ran out, the server is asked for that venture (jvServer), and only its own answer counts. The list's fromCache is
   no help: after a reload the SDK may call that old copy confirmed (src/shim.js, serverDoc). */
const JV_SRV={by:new Map(),keep:60e3,pace:5*60e3,retry:30e3};
/* does giving this entry back need the server's word? (V: its venture in the list) */
function jvDoubt(e,V,now){
  if(now-e.t<=60e3)return false;
  if(e.w==='u'){const U=V&&V.up&&V.up.id===e.id?V.up:null;return U?U.st==='offered'&&now>U.x+JV_GRACE:!!(e.f||!e.o);}
  return V?V.st==='offered'&&now>V.x+JV_GRACE:!!(e.f||e.w==='b');
}
/* a venture (its document's id) as the server answered within the last minute, {V}, or null: it is asked for, and jvTick
   runs again with the answer. V is null when it is gone; one that cannot be read is there all the same (st ''), so its
   half waits */
function jvServer(k,now){
  let o=JV_SRV.by.get(k);if(!o)JV_SRV.by.set(k,o={V:null,at:0,next:0,busy:false});
  if(o.at&&now-o.at<JV_SRV.keep)return o;if(o.busy||now<o.next)return null;o.busy=true;o.next=now+JV_SRV.pace;
  Promise.resolve().then(()=>S.db.doc('ventures/'+k).server()).then(d=>{
    let V=null;if(d.exists){try{V=jvNorm(k,d.data()||{});}catch(e){}V=V||{id:k,st:'',at:0,up:null,ok:[]};}
    o.V=V;o.at=Date.now();return true;
  }).catch(()=>{o.next=Date.now()+JV_SRV.retry;return false;}).then(ok=>{o.busy=false;if(ok)try{jvTick();}catch(e){}});
  return null;
}
/* the ventures this nation takes part in that its tally is short of, {key: what it should be}, or null: those whose
   entry was given back while they waited (above) are counted after all. A venture just accepted, or whose entry is still
   listed, is left to jvTick */
function jvShort(n,now){
  const me=myId(),wait=new Set(jvEntries(n).filter(e=>e.w!=='u').map(jvKey)),want={},add=k=>{want[k]=(want[k]||0)+1;};
  for(const V of jvList(me)){if(!(V.at>0)||now-V.at<JV_GRACE||V.at<(+n.founded||0)||wait.has(V.id))continue;
    add('jvj');add('jvk:'+V.k);if(jvMembers(V).some(x=>x!==me&&!String(x).startsWith('npc-')))add('jvpl');if(jvIsLine(V))add('jvline');}
  for(const k of Object.keys(want))if(tallyOf(n,k)>=want[k])delete want[k];
  return Object.keys(want).length?want:null;
}
let jvMended='';
/* every ten seconds: file what is still to file, mark what was accepted, give back what never went ahead, and announce
   ventures that open */
function jvTick(){
  const n=S.nation;if(!n||OBS||PV||tabPassive||S.mode!=='world'||!S.db||!JV.ready||JV.tick||JV.busy)return;
  const now=Date.now(),me=myId();
  for(const e of jvEntries(n)){const k=jvKey(e);let V=JV.docs.get(k);
    if(jvDoubt(e,V,now)){const o=jvServer(k,now);if(!o)continue;V=o.V;if(V&&!V.st)continue;}
    /* an upgrade's part (17 Dec 2026): spent once every member has paid, back when it was declined or lapsed, or when the
       upgrade it was for is gone */
    if(e.w==='u'){const U=V&&V.up&&V.up.id===e.id?V.up:null,ek=jvEKey(e);
      if(U&&U.st==='active'){const m=clone(S.nation);m._jvs=[ek];commit(m);jvRecount();return;}
      if(U&&(U.st==='declined'||(U.st==='offered'&&now>U.x+JV_GRACE))){jvGiveBack(ek);toast(`${cap1(JV_LV_K[e.k][e.lv-1])} will not be built: ${U.st==='declined'?(U.dby===me?'you withdrew it.':`${nameOf(U.dby)} declined.`):'the time to pay ran out.'} Your part is back in your stockpile.`);return;}
      if(!U&&(e.f||!e.o)){if(now-e.t>60e3){jvGiveBack(ek);toast('An upgrade you paid for is gone. Your part is back in your stockpile.');return;}continue;}
      if(U&&(U.ok||[]).includes(me)){if(!e.f){const m=clone(S.nation);m._jvf=[ek];commit(m);return;}continue;}
      if(now<(JV.ask[ek]||0))continue;const t=(JV.tries[ek]||0)+1;JV.tries[ek]=t;JV.ask[ek]=now+Math.min(30*60e3,20000*t);
      JV.tick=ek;jvFile(e).then(r=>{if(r!=='wait')jvToast(e,r);}).catch(()=>{}).finally(()=>{JV.tick='';});return;}
    if(V&&V.at>0){const m=clone(S.nation);m._jvs=[e.w==='a'?e.id:e.v];commit(m);jvRecount();return;}
    if(V&&(V.st==='declined'||(V.st==='offered'&&now>V.x+JV_GRACE))){
      const why=V.st==='declined'?(V.by===me?'you withdrew it.':`${nameOf(jvOther(V,me))} declined.`):'the offer lapsed.';
      jvGiveBack(k);toast(`${cap1(jvName(V))} will not be built: ${why} Your half is back in your stockpile.`);return;}
    if(!V&&(e.f||e.w==='b')){if(now-e.t>60e3){jvGiveBack(k);toast(`A joint venture you paid for is gone. Your half is back in your stockpile.`);return;}continue;}
    if(V&&V.st==='offered'&&e.w==='a'&&!e.f){const m=clone(S.nation);m._jvf=[e.id];commit(m);return;}
    if((!V&&e.w==='a')||(V&&V.st==='offered'&&e.w==='b'&&!(V.ok||[]).includes(me))){
      if(now<(JV.ask[k]||0))continue;const t=(JV.tries[k]||0)+1;JV.tries[k]=t;JV.ask[k]=now+Math.min(30*60e3,20000*t);
      JV.tick=k;jvFile(e).then(r=>{if(r!=='wait')jvToast(e,r);}).catch(()=>{}).finally(()=>{JV.tick='';});return;}
  }
  /* a venture never counted is counted now; tried once for the same shortfall, as a full tally takes no more */
  if(!remoteDirty&&!remoteBusy&&!saveFailed){const short=jvShort(n,now),key=short?JSON.stringify(short):'';
    if(short&&key!==jvMended){jvMended=key;const m=clone(S.nation);m._jvm=short;commit(m);jvRecount();}}
  /* a venture of this nation's that opened since it last looked, once per device */
  let seen=[];try{seen=JSON.parse(localStorage.getItem('edictum.jv.open.'+me)||'[]');if(!Array.isArray(seen))seen=[];}catch(e){}
  /* and, since 17 Dec 2026, one whose new level is built (its id and the upgrade's) */
  const T=territory(),sid=V=>V.up&&V.up.st==='active'&&V.up.d<=now?V.id+'#'+V.up.id:V.id,since=V=>V.up&&V.up.st==='active'&&V.up.d<=now?V.up.d:V.d;
  const fresh=jvList(me).filter(V=>V.d&&V.d<=now&&now-since(V)<7*DAY&&!seen.includes(sid(V))&&jvState(V,T,now)==='open');
  if(fresh.length){const V=fresh[0];seen=seen.concat(sid(V)).slice(-40);try{localStorage.setItem('edictum.jv.open.'+me,JSON.stringify(seen));}catch(e){}
    const m=jvNowLine(V,now).m,with_=jvIsLine(V)?`with ${list(m.filter(x=>x!==me).map(nameOf))}`:`with ${nameOf(jvOther(V,me))}`;
    toast(`${cap1(jvName(V,now))}, built ${with_}, is open: ${jvGivesV(V,now)}.`);}
}
setInterval(()=>{try{jvTick();}catch(e){}},10000);

/* the Ventures tab: offers either way, those of this nation, a new one to propose, and how they work. Since 17 Dec 2026
   also a regional line's stations, a right of way asked of this nation or granted by it, and each venture's next level */
const JV_ST={offered:['Offered',''],building:['Being built',''],open:['Open','ok'],paused:['Closed by war','war'],cut:['Cut','war'],ending:['Ending','']};
function jvStatusLine(V,T,now){
  const st=jvState(V,T,now),wide=jvIsLine(V)||(V.w&&V.w.length);
  if(st==='building'){const d=Math.max(V.d,V.rd||0);return `${now<(V.rd||0)?'Being built round':'Being built'}: ready ${fmtTime(d)}${new Date(d).toDateString()!==new Date(now).toDateString()?' on '+fmtDate(d):''}.`;}
  if(st==='paused')return wide?'Closed while two of its nations are at war. It opens again at peace.':'Closed while the two nations are at war. It opens again at peace.';
  if(st==='cut'&&V.k==='air')return jvIsLine(V)?'Grounded: a station’s Airport is gone, or out of reach of the hub.':'Grounded: the Airport at one end is gone, or the two no longer reach each other.';
  if(st==='cut')return V.k==='bridge'?'Cut: a bank of the bridge has changed hands.':V.k==='tunnel'?'Cut: the land at one end of the tunnel has changed hands.':jvIsLine(V)?'Cut: a hex on its route, or a station city, has changed hands, or a right of way was withdrawn.':V.w&&V.w.length?'Cut: a hex on its route, or a city at one end, has changed hands, or a right of way was withdrawn.':'Cut: a hex on its route, or a city at one end, has changed hands.';
  if(st==='open'){const g=jvGivesV(V,now);return V.st==='ending'?`Open until ${fmtDate(V.end)}: ${g}.`:`Open: ${g}.`;}
  return '';
}
/* the kind's name at its level, and three pips for the level */
function jvKindName(V,now){return jvIsLine(V)?JV_LINE_K[V.k][0]:JV_LV_K[V.k][jvLevel(V,now)-1];}
function jvPips(V,now){const lv=jvLevel(V,now);return `<span class="jv-pips" aria-label="Level ${lv} of ${JV_RULES.lv.max}">${[1,2,3].map(q=>`<i${q<=lv?' class="on"':''}></i>`).join('')}</span>`;}
function jvTab(now){
  if(S.mode!=='world')return '<p class="muted">Joint ventures belong to the online game.</p>';
  const me=myId(),T=territory(),L=jvList(me),msg=JV.msg?`<p class="war-msg">${esc(JV.msg)}</p>`:'',busy=JV.busy||JV.tick?' disabled':'';
  const who=id=>{const x=findNation(id);return x?`${alFlag(x)}${nationLink(id,x.n.name,false)}${x.npc?'<span class="chip">Computer</span>':''}`:esc(nameOf(id));};
  const wait=L.filter(V=>jvWaiting(V,now)),inc=wait.filter(V=>V.a!==me&&!(V.ok||[]).includes(me)),paidW=wait.filter(V=>V.a!==me&&(V.ok||[]).includes(me)),out=wait.filter(V=>V.a===me);
  const live=L.filter(V=>jvLive(V,now)),asks=jvWayAsks(now),ways=jvWayList(now),upIn=live.filter(V=>jvUpWaiting(V,now)&&!(V.up.ok||[]).includes(me)),upOut=live.filter(V=>jvUpWaiting(V,now)&&(V.up.ok||[]).includes(me));
  const pend=jvEntries(S.nation).filter(e=>e.w==='a'&&!JV.docs.has(me+'_'+e.id)&&!e.f);
  const row=(id,h,acts,extra)=>`<li class="dpt-i jv-i"><span class="dpt-n">${who(id)}</span><span class="dpt-k">${h}${extra?`<span class="hint jv-x">${extra}</span>`:''}</span><span class="dpt-a">${acts}</span></li>`;
  const kind=V=>`<b>${esc(cap1(jvName(V,now)))}</b> <span class="chip">${esc(jvKindName(V,now))}</span>`;
  const st=stockNow(S.nation,now),btn=(act,id,t,cls,dis)=>`<button type="button" class="btn ${cls||''} sm" data-act="${act}" data-id="${esc(id)}"${busy}${dis?' disabled':''}>${t}</button>`;
  const offers=inc.length||out.length||pend.length||asks.length||paidW.length||upIn.length||upOut.length?`<section class="section"><h2 class="h2">Offers</h2><ul class="dpt-l">${inc.map(V=>{const miss=lacking(JV_RULES.cost[V.k],st);
      return row(V.a,kind(V),btn('jv-yes',V.id,`Accept and pay my ${V.k==='air'&&jvIsLine(V)?'part':'half'}`,'',miss.length)+btn('jv-no',V.id,'Decline','ghost'),
        `${jvIsLine(V)||(V.w&&V.w.length)?esc(jvWideLine(V,now))+' ':'They have paid their half. '}Yours: <span class="jv-cost">${jvCostHTML(V.k)}</span>${miss.length?` <span class="jv-miss">You need ${esc(list(miss))} more.</span>`:''} Gives ${jvIsLine(V)?'every member':'both'}: ${esc(jvGivesV(V,now))}. Answer by ${esc(fmtDate(V.x))}.`);}).join('')}
    ${asks.map(V=>row(V.a,`<b>${esc(jvAskTitle(V,now))}</b> <span class="chip">Right of way</span>`,btn('jv-way-yes',V.id,'Grant right of way')+btn('jv-way-no',V.id,'Refuse','ghost'),esc(jvAskLine(V,T,now)))).join('')}
    ${upIn.map(V=>{const nx=V.up.lv,miss=lacking(jvCostAt(V.k,nx),st);return row(V.up.by,`<b>${esc(cap1(jvName(V,now)))}</b>: ${esc(nameOf(V.up.by))} proposes ${esc(jvLvName(V,nx))}`,btn('jv-up-pay',V.id,'Pay my part','',miss.length)+btn('jv-up-no',V.id,'Decline','ghost'),
      `Level ${['','I','II','III'][nx]}: ${esc(jvGives(V.k,nx,jvIsLine(V)?jvNowLine(V,now).m.length:0))}. Your part: <span class="jv-cost">${jvCostHTML(V.k,nx)}</span>${miss.length?` <span class="jv-miss">You need ${esc(list(miss))} more.</span>`:''} Pay by ${esc(fmtDate(V.up.x))}; it is built once every member has paid.`);}).join('')}
    ${out.map(V=>row(jvIsLine(V)?V.m[1]:V.b,kind(V),btn('jv-cancel',V.id,'Withdraw','ghost'),jvIsLine(V)||(V.w&&V.w.length)?`${esc(jvWaitLine(V,now))} until ${esc(fmtDate(V.x))} ${esc(fmtTime(V.x))}. Your half is held; it comes back if any of them declines.`:`Waiting for their answer until ${esc(fmtDate(V.x))} ${esc(fmtTime(V.x))}. Your half is held; it comes back if they decline.`)).join('')}
    ${paidW.map(V=>row(V.a,kind(V),'',`You paid your half. ${esc(jvWaitLine(V,now))} until ${esc(fmtDate(V.x))}. It comes back if any of them declines.`)).join('')}
    ${upOut.map(V=>row(V.up.by,`<b>${esc(cap1(jvName(V,now)))}</b>: ${esc(jvLvName(V,V.up.lv))}`,V.up.by===me?btn('jv-up-no',V.id,'Withdraw','ghost'):'',`You paid your part. Waiting for ${esc(list(jvNowLine(V,now).m.filter(x=>!(V.up.ok||[]).includes(x)).map(nameOf)))} to pay theirs until ${esc(fmtDate(V.up.x))}. Yours comes back if any of them declines.`)).join('')}
    ${pend.map(e=>row(e.to,`<b>${esc(Array.isArray(e.m)?JV_LINE_K[e.k][0]:JV_K[e.k][0])}</b>`,'','On its way: it is proposed as soon as your nation is saved.')).join('')}</ul></section>`:'';
  const mine=`<section class="section"><h2 class="h2">Your joint ventures</h2>${live.length||ways.length?`<ul class="dpt-l">${live.map(V=>{const o=jvIsLine(V)?(jvNowLine(V,now).m.find(x=>x!==me)||me):jvOther(V,me),s=jvState(V,T,now),c=JV_ST[V.st==='ending'&&s==='open'?'ending':s]||['',''];
      const role=jvRole(V,me,now),others=jvNowLine(V,now).m.filter(x=>x!==me);
      if(JV.end===V.id)return `<li class="dpt-i dpt-brk"><p><b>${role==='leave'?`Leave ${esc(jvName(V,now))}?`:`End ${esc(jvName(V,now))} with ${esc(list(others.map(nameOf)))}?`}</b> ${role==='leave'?`Your station closes in ${JV_RULES.notice/DAY} days and the ${jvLineWord(V)} goes on without you.`:`It stays open for ${JV_RULES.notice/DAY} more days, then closes for good.`} Neither half comes back, and you lose ${JV_RULES.leaveGw} goodwill with ${esc(list(others.map(nameOf)))}.</p><button type="button" class="btn danger sm" data-act="jv-end" data-id="${esc(V.id)}"${busy}>${role==='leave'?'Leave it':'End it'}</button><button type="button" class="btn ghost sm" data-act="jv-end-no">Keep it</button></li>`;
      const left=V.out&&V.out[me]>now,ends=role==='leave'?`Leave with ${JV_RULES.notice/DAY} days’ notice…`:jvIsLine(V)?`End the ${jvLineWord(V)} with ${JV_RULES.notice/DAY} days’ notice…`:`End with ${JV_RULES.notice/DAY} days’ notice…`;
      return row(o,kind(V)+jvPips(V,now)+(c[0]?` <span class="chip ${c[1]}">${esc(c[0])}</span>`:'')+(left?` <span class="chip">Leaving</span>`:''),V.st==='ending'||left?'':`<button type="button" class="btn ghost sm" data-act="jv-end-ask" data-id="${esc(V.id)}">${ends}</button>`,
        esc(jvStatusLine(V,T,now))+(V.st==='ending'?` ${esc(nameOf(V.by))} ended it: it closes on ${esc(fmtDate(V.end))}.`:'')+jvMoreHTML(V,T,now));}).join('')}
    ${ways.map(V=>{const toll=jvWayToll(V,now),going=V.wo&&V.wo[me]>now;
      if(JV.end===V.id+'#way')return `<li class="dpt-i dpt-brk"><p><b>Withdraw the right of way for ${esc(jvName(V,now))}?</b> It closes across your land in ${JV_RULES.notice/DAY} days, and is cut until its builders take it round your land. You lose ${JV_RULES.leaveGw} goodwill with ${esc(list(jvNowLine(V,now).m.map(nameOf)))}.</p><button type="button" class="btn danger sm" data-act="jv-end" data-id="${esc(V.id)}"${busy}>Withdraw it</button><button type="button" class="btn ghost sm" data-act="jv-end-no">Keep it</button></li>`;
      return row(V.a,`<b>${esc(cap1(jvName(V,now)))}</b> <span class="chip st">Right of way</span>${going?' <span class="chip">Ending</span>':''}`,going?'':`<button type="button" class="btn ghost sm" data-act="jv-way-end-ask" data-id="${esc(V.id)}">Withdraw with ${JV_RULES.notice/DAY} days’ notice…</button>`,
        esc(going?`Crosses your land until ${fmtDate(V.wo[me])}.`:jvState(V,T,now)==='open'?`Crosses your land. Earns you ${toll} a day.`:`Crosses your land. Earns you ${toll} a day while it is open.`));}).join('')}</ul>`:'<p class="muted">You have no joint venture yet.</p>'}</section>`;
  const how=`<section class="section"><h3 class="lbl-h">How joint ventures work</h3><ul class="dpt-how">${JV_RULES.kinds.map(q=>`<li><b>${esc(JV_K[q][0])}.</b> ${esc(cap1(jvGives(q)))}.</li>`).join('')}${JV_RULES.line.kinds.map(q=>`<li><b>${esc(JV_LINE_K[q][0])}.</b> ${JV_RULES.line.min} to ${JV_RULES.line.max} nations, ${q==='air'?'an Airport of each, one of them the hub':'a station in each'}: ${esc(jvGives(q,1,4))} (with four stations).</li>`).join('')}</ul>
    <p class="hint">Both nations pay the same half. A player has ${JV_RULES.answer/DAY} days to accept; a computer nation answers at once, by its affinity with you (it needs ${JV_RULES.npcMin}). A venture closes while the two are at war and opens again at peace, and gives nothing while a hex on its route (for a sea tunnel, the land at either end) has changed hands. Either side may end one with ${JV_RULES.notice/DAY} days’ notice, at a cost of ${JV_RULES.leaveGw} goodwill. A nation takes part in at most ${JV_RULES.max}, and in ${JV_RULES.airMax} joint air routes and shared airlines beside them, which start from the Air routes page.</p>
    <p class="hint">A regional line joins ${JV_RULES.line.min} to ${JV_RULES.line.max} nations; every member pays one half and has ${JV_RULES.answerWide/DAY} days to accept, and it counts as one of each member’s ${JV_RULES.max}. A road or railway may cross up to ${JV_RULES.way} other player nations by right of way, if they agree: they pay nothing and earn a toll a day. After ${JV_RULES.lv.age[2]/DAY} days open, any member may propose the next level (and after ${JV_RULES.lv.age[3]/DAY} more at level II, the last): every member pays ${JV_RULES.lv.cost[2]} times its half (then ${JV_RULES.lv.cost[3]} times) and it gives ${JV_RULES.lv.fx[2]} times as much (then twice). It stays open while it is built.</p></section>`;
  return `${msg}${offers}${mine}${jvFormHTML(T,now,busy)}${how}`;
}
/* everything waiting for this nation's answer: an offer to it, a right of way asked of it, an upgrade waiting for its part */
function jvIncoming(now){now=now||Date.now();const me=myId();return jvList(me).filter(V=>jvWaiting(V,now)&&V.a!==me&&!(V.ok||[]).includes(me)||jvLive(V,now)&&jvUpWaiting(V,now)&&!(V.up.ok||[]).includes(me)).concat(jvWayAsks(now));}

/* the form: a pair's partner (a neighbour, a nation across the water, or since 17 Dec 2026 one across another nation's
   land) and kind, or a regional line's stations in order, this nation first */
function jvFormHTML(T,now,busy){
  if(JV.k==='air'||JV.k==='lair')JV.k='road';
  const me=myId(),i=T.byId[me],line=JV.k==='lroad'||JV.k==='lrail',nbs=jvPartners(T),bord=new Set(jvNeighbours(T).map(x=>x.id)),acr=jvAcross(T);
  const to=!line&&nbs.some(x=>x.id===JV.to)?JV.to:'',k=jvKindFor(T,to),sea=id=>{const j=T.byId[id];return i!==undefined&&j!==undefined&&jvSeaReach(T,i).has(j);};
  const off=q=>!!to&&!bord.has(to)&&(q==='bridge'||(q==='tunnel'?!sea(to):!acr.has(to)));
  const all=cityState(T).all,nm=c=>{const o=all.find(x=>x.c===c);return o?o.nm:terrName(c);},crossed=cr=>cr&&cr.length?` It crosses ${esc(list(cr.map(nameOf)))} by right of way: ${cr.length>1?'each':'it'} must agree too, and earns ${esc(jvTollText(k,1))} a day while it is open.`:'';
  let where='',why='',site=null,note='',pick='';
  if(line){const ids=[me,...(JV.st||[]).filter(Boolean)];site=ids.length>=JV_RULES.line.min?jvLineSite(T,k,ids):null;why=jvLineWhyNot(ids,k,T,now,site);
    if(site&&!site.why){const n=site.legs.length;where=`${esc(cap1(numWord(n)))} legs, of ${esc(list(site.legs.map(String)))} hexes, from ${esc(nm(site.c[0]))} to ${esc(nm(site.c[n]))}. Built in ${jvBuildHours(k,n,1)} hours once all ${esc(numWord(ids.length))} have paid. Gives every station city +${Math.round((JV_RULES.fx[k].city+JV_RULES.line.stop*(ids.length-2))*100)}% output, and deals between any two members flow ${Math.round(JV_RULES.fx[k].flow*100)}% more.${crossed(site.cr)}`;}
    const st=JV.st&&JV.st.length?JV.st:['',''],prevOf=s=>s?T.byId[st[s-1]]:i;
    pick=`<p class="cz-flab">Stations, in order</p><ol class="jv-stations"><li><b>${esc(site&&!site.why?nm(site.c[0]):'One of your cities')}</b> <span class="hint">${esc(S.nation.name)} · you</span></li>${st.map((id,s)=>{const pv=prevOf(s);
      const opts=pv===undefined?[]:jvNextStations(T,pv,[me,...st.filter((x,q)=>q!==s&&x)]);
      return `<li><select class="input jv-st" data-s="${s}" aria-label="Station ${s+2}"><option value="">Choose station ${s+2}…</option>${opts.map(o=>`<option value="${esc(o.x.id)}"${o.x.id===id?' selected':''}>${esc(o.x.n.name)}${o.x.npc?' (computer)':''}${o.via?' · across '+esc(o.via):''}</option>`).join('')}</select>${id&&site&&!site.why?` <span class="hint">${esc(nm(site.c[s+1]))}</span>`:''}${s===st.length-1&&st.length>2?` <button type="button" class="btn ghost sm" data-act="jv-st-del">Remove</button>`:''}</li>`;}).join('')}</ol>
      <p><button type="button" class="btn ghost sm" data-act="jv-st-add"${st.length+1>=JV_RULES.line.max||st.some(x=>!x)?' disabled':''}>Add a station</button></p>`;
    if(!why&&site&&!site.why)note=`Every other station has ${JV_RULES.answerWide/DAY} days to accept and pay its half${site.cr.length?', and every nation crossed to agree':''}. Yours is held until then, and comes back if any of them declines.`;}
  else{const j=to?T.byId[to]:undefined;site=to&&i!==undefined&&j!==undefined?jvSite(T,k,i,j):null;why=to?jvWhyNot(to,k,T,now,site):'';
    if(site&&!site.why){const shore=c=>all.some(x=>x.c===c)?nm(c):'the shore '+placePhrase(c);
      where=k==='tunnel'?`Under ${site.path.length-2} ${site.path.length===3?'hex':'hexes'} of water, from ${esc(shore(site.ca))} to ${esc(shore(site.cb))} in ${esc(nameOf(to))}.`:k==='bridge'?`Over the river ${esc(placePhrase(site.ca))}, between your bank and theirs.`:`From ${esc(nm(site.ca))} to ${esc(nm(site.cb))} in ${esc(nameOf(to))}: ${site.path.length-1} ${site.path.length===2?'hex':'hexes'}.${crossed(site.cr)}`;}
    const wide=site&&site.cr&&site.cr.length;
    if(!why&&to&&findNation(to)&&(!findNation(to).npc||wide))note=wide?`${esc(nameOf(to))}, and every nation the road crosses, have ${JV_RULES.answerWide/DAY} days to agree. Your half is held until then, and comes back if any of them declines.`:`${esc(nameOf(to))} has ${JV_RULES.answer/DAY} days to accept. Your half is held until then, and comes back if they decline.`;
    pick=`<label class="field"><span class="cz-flab">With a neighbour</span><select class="input" id="jv-to"><option value="">Choose a neighbour, by land or across the water…</option>${nbs.map(x=>`<option value="${esc(x.id)}"${x.id===to?' selected':''}>${esc(x.n.name)}${x.npc?' (computer)':''}${bord.has(x.id)?'':acr.has(x.id)?' · across '+esc(acr.get(x.id).n.name):' · across the water'}</option>`).join('')}</select></label>
    ${nbs.length?'':`<p class="hint">No nation at peace with you shares a border with you, or lies within ${i!==undefined?jvTunnelReach(T,i):JV_RULES.tunnel} hexes across the water, yet.</p>`}`;}
  /* a joint air route is proposed on the Air routes page, where its two Airports are chosen */
  const kinds=[...JV_RULES.kinds.filter(q=>q!=='air'),...JV_RULES.line.kinds.filter(q=>q!=='air').map(q=>'l'+q)],cur=line?JV.k:k;
  return `<section class="section dpt-new"><h2 class="h2">Propose a joint venture</h2><div class="dpt-form">
    <fieldset class="dpt-kinds"><legend class="cz-flab">What to build</legend>${kinds.map(q=>{const ln=q[0]==='l',b=ln?q.slice(1):q,dis=!ln&&!line&&off(q);
      return `<label class="dpt-kind${q===cur?' on':''}"><input type="radio" name="jv-k" value="${q}"${q===cur?' checked':''}${dis?' disabled':''}><b>${esc(ln?JV_LINE_K[b][0]:JV_K[b][0])}</b><span class="hint">${ln?`${cap1(numWord(JV_RULES.line.min))} to ${numWord(JV_RULES.line.max)} nations, a station in each, from one to the next. Each member pays <span class="jv-cost">${jvCostHTML(b)}</span>. Built in ${JV_RULES.hours[b]} hours a leg. Gives every station city +${Math.round(JV_RULES.fx[b].city*100)}% output and ${Math.round(JV_RULES.line.stop*100)}% more for each station beyond two, and deals between any two members flow ${Math.round(JV_RULES.fx[b].flow*100)}% more.${b==='rail'?' Needs a completed Railway Station in every station city.':''}`
        :`Each side pays <span class="jv-cost">${jvCostHTML(q)}</span>. Built in ${JV_RULES.hours[q]} hours. Gives both: ${esc(jvGives(q))}.${q==='rail'?' Needs a completed Railway Station in the city at each end.':q==='bridge'?' Needs a river along your border.':q==='tunnel'?` Runs under at most ${JV_RULES.tunnel} hexes of water, from a shore of yours to one of theirs: you need not share a border.`:''}${dis?q==='tunnel'?' Needs a shore within reach across the water.':' Needs a shared border.':''}`}</span></label>`;}).join('')}</fieldset>
    ${pick}${where?`<p class="jv-site">${where}</p>`:''}${why?`<p class="hint dpt-note">${esc(why)}</p>`:note?`<p class="hint dpt-note">${note}</p>`:''}
    <div class="row"><button type="button" class="btn" data-act="jv-offer"${(!line&&!to)||why||busy||(line&&!(site&&!site.why))?' disabled':''}>Propose and pay my half</button><span class="hint">You take part in ${jvHeld(me,now)} of ${JV_RULES.max}.</span></div></div></section>`;
}

/* drawn on the map: the road or railway along its hexes with a seal where it crosses the border, or a bridge's deck with
   its toll bar; dashed while it is built, red while it is closed or cut */
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  if(!JV.docs.size||!mapOpt('mp-networks',true))return;const {g,T,s}=M,now=Date.now();
  for(const V of JV.docs.values()){if(V.k==='air')continue;let st;try{st=jvState(V,T,now);}catch(e){continue;}if(!['building','open','paused','cut'].includes(st))continue;
    const P=V.path,col=st==='open'?M.col.ink:st==='building'?M.col.stamp:M.col.down,dash=st==='open'?[]:[4/s,3/s];
    if(V.k==='bridge'){const x0=MAP.cx[P[0]],y0=MAP.cy[P[0]],x1=MAP.cx[P[1]],y1=MAP.cy[P[1]],L=Math.hypot(x1-x0,y1-y0)*0.6,W=1.5;
      g.save();g.translate((x0+x1)/2,(y0+y1)/2);g.rotate(Math.atan2(y1-y0,x1-x0));
      if(st==='open'){g.fillStyle=M.col.sheet;g.fillRect(-L/2,-W,L,2*W);}
      g.strokeStyle=col;g.lineWidth=Math.max(0.6,1.3/s);g.setLineDash(dash);g.strokeRect(-L/2,-W,L,2*W);g.setLineDash([]);
      g.beginPath();g.moveTo(0,-W-1.4);g.lineTo(0,W+1.4);g.strokeStyle=st==='open'?M.col.stamp:col;g.lineWidth=Math.max(0.8,1.8/s);g.stroke();g.restore();continue;}
    if(V.k==='tunnel'){g.save();g.beginPath();P.forEach((c,i)=>i?g.lineTo(MAP.cx[c],MAP.cy[c]):g.moveTo(MAP.cx[c],MAP.cy[c]));
      g.globalAlpha=st==='open'?0.45:1;g.strokeStyle=col;g.lineWidth=4.2/s;g.setLineDash(dash);g.stroke();g.globalAlpha=1;
      if(st==='open'){g.strokeStyle=M.col.accent;g.lineWidth=1.3/s;g.setLineDash([3/s,3/s]);g.stroke();}g.setLineDash([]);
      for(const c of [P[0],P[P.length-1]]){g.beginPath();g.arc(MAP.cx[c],MAP.cy[c],2.6/s,0,Math.PI*2);g.fillStyle=col;g.fill();g.lineWidth=1/s;g.strokeStyle=M.col.sheet;g.stroke();}
      g.restore();continue;}
    /* since 17 Dec 2026: a line as it stands, heavier at each level with its numeral, a diamond at each station, a seal
       at every border between members, and a toll bar where it enters and leaves a right of way */
    const LN=jvNowLine(V,now),Q=LN.path.length>=2?LN.path:P,lv=jvLevel(V,now),wd=1+0.45*(lv-1);
    g.beginPath();Q.forEach((c,i)=>i?g.lineTo(MAP.cx[c],MAP.cy[c]):g.moveTo(MAP.cx[c],MAP.cy[c]));
    g.strokeStyle=col;g.lineWidth=(V.k==='rail'?3.6:2.6)*wd/s;g.setLineDash(dash);g.stroke();
    if(st==='open'){g.strokeStyle=M.col.accent;g.lineWidth=(V.k==='rail'?1.4:1)*wd/s;g.setLineDash(V.k==='rail'?[2/s,2/s]:[]);g.stroke();}
    g.setLineDash([]);
    const mem=new Set(LN.m.map(id=>T.byId[id])),mid=(a,b)=>[(MAP.cx[a]+MAP.cx[b])/2,(MAP.cy[a]+MAP.cy[b])/2];
    for(let i=1;i<Q.length;i++){const o0=T.owner[Q[i-1]],o1=T.owner[Q[i]];if(o0===o1)continue;const [x,y]=mid(Q[i-1],Q[i]);
      if(mem.has(o0)&&mem.has(o1)){g.beginPath();g.arc(x,y,1.9,0,Math.PI*2);g.fillStyle=M.col.stamp;g.fill();g.strokeStyle=M.col.ink;g.lineWidth=0.8/s;g.stroke();}
      else{const a=Math.atan2(MAP.cy[Q[i]]-MAP.cy[Q[i-1]],MAP.cx[Q[i]]-MAP.cx[Q[i-1]]);g.save();g.translate(x,y);g.rotate(a);g.fillStyle=M.col.stamp;g.strokeStyle=M.col.sheet;g.lineWidth=0.6/s;g.fillRect(-0.9,-3.2,1.8,6.4);g.strokeRect(-0.9,-3.2,1.8,6.4);g.restore();}}
    if(jvIsLine(V))for(const c of LN.c){g.save();g.translate(MAP.cx[c],MAP.cy[c]);g.rotate(Math.PI/4);g.fillStyle=M.col.sheet;g.strokeStyle=M.col.ink;g.lineWidth=1.1/s;g.fillRect(-2.3,-2.3,4.6,4.6);g.strokeRect(-2.3,-2.3,4.6,4.6);g.restore();}
    if(lv>1&&st==='open'){const c=Q[Math.floor(Q.length/2)];g.save();g.font='700 '+(6/s).toFixed(2)+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='middle';
      const y=MAP.cy[c]-5/s;g.lineWidth=2.2/s;g.strokeStyle=M.col.sheet;g.strokeText(['','I','II','III'][lv],MAP.cx[c],y);g.fillStyle=M.col.ink;g.fillText(['','I','II','III'][lv],MAP.cx[c],y);g.restore();}
  }
}});
/* the hex panel: the ventures on this hex, and a way to propose one to the nation that holds it */
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||c<0||!S.nation||S.mode!=='world')return '';const T=territory(),now=Date.now(),rows=[];
  for(const V of JV.docs.values()){if(!V.path.includes(c))continue;const st=jvState(V,T,now);if(!['building','open','paused','cut'].includes(st))continue;
    const m=jvNowLine(V,now).m,o=T.owner[c],way=o>=0&&!m.includes(T.list[o].id)&&jvWays(V,now).includes(T.list[o].id);
    rows.push(`<li><b>${esc(cap1(jvName(V,now)))}</b>, built by ${esc(list(m.map(nameOf)))}${way?`, across ${esc(T.list[o].n.name)}’s land by right of way`:''} · <span class="hint">${esc(jvStatusLine(V,T,now))}</span></li>`);}
  let ask='';const o=T.owner[c],x=o>=0?T.list[o]:null;
  if(x&&x.id!==myId()&&!OBS&&jvPartners(T).some(y=>y.id===x.id))ask=`<p><button type="button" class="btn ghost sm" data-act="jv-go" data-id="${esc(x.id)}">Propose a joint venture with ${esc(x.n.name)}</button></p>`;
  return rows.length||ask?`<section class="jv-here">${rows.length?`<h3 class="h2">Joint ventures</h3><ul class="cx-parts">${rows.join('')}</ul>`:''}${ask}</section>`:'';
});

/* waiting for the player, on the menu and in the bell */
NOTIF_SOURCES.push((n,now)=>{if(!S.nation||n!==S.nation)return [];const out=[],me=myId();
  for(const V of jvIncoming(now)){const a=jvAsk(V,now);out.push({t:a.t,k:'venture',kl:'Joint ventures',txt:`${a.txt} Answer on the Ventures tab by ${fmtDate(a.x)}.`,go:'diplomacy'});}
  for(const V of jvList(me))if(V.st==='ending'&&V.by!==me&&now<V.end)out.push({t:V.end-JV_RULES.notice,k:'venture',kl:'Joint ventures',txt:`${nameOf(V.by)} is ending ${jvName(V,now)}. It closes on ${fmtDate(V.end)}.`,go:'diplomacy'});
  /* a station leaving a line of this nation's, and a right of way withdrawn (17 Dec 2026) */
  for(const V of jvList(me)){for(const [id,t] of Object.entries(V.out||{}))if(id!==me&&now<t)out.push({t:t-JV_RULES.notice,k:'venture',kl:'Joint ventures',txt:`${nameOf(id)} is leaving ${jvName(V,now)}. Its station closes on ${fmtDate(t)}.`,go:'diplomacy'});
    for(const [id,t] of Object.entries(V.wo||{}))if(now<t)out.push({t:t-JV_RULES.notice,k:'venture',kl:'Joint ventures',txt:`${nameOf(id)} is withdrawing its right of way for ${jvName(V,now)}. It is cut from ${fmtDate(t)} until it is built round.`,go:'diplomacy'});}
  return out.slice(0,8);});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-v="diplomacy"]');if(!el)return;const k=el.querySelector('.nt-k');if(k&&/^Joint ventures/.test(k.textContent))AL.tab='ventures';},true);

/* in the region's newspaper: a venture that opened that day */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!JV.docs.size)return [];const out=[];
  for(const V of JV.docs.values()){if(!V.d||V.d<ctx.from||V.d>=ctx.to||!(V.st==='active'||V.st==='ending')||jvVoid(V)||jvIsLine(V))continue;
    const A=nameOf(V.a),B=nameOf(V.b),nm=jvName(V,V.d);
    out.push({t:V.d,sec:'business',h:`${A} and ${B} open ${nm}`,b:V.k==='air'?`The first flight landed four minutes early, and the pilot has been asked not to raise expectations. Both sides sent a band to the runway.`:V.k==='tunnel'?`The first train came out of the dark on the far shore to applause from both sides. Each side’s engineers say they dug the longer half.`:V.k==='bridge'?`The first carts paid their tolls at dawn. Both treasuries say the money will go on roads; both say the other side’s carts are slower.`:`Ribbons were cut at both ends, then again at the border, where a seal now marks the spot. ${V.k==='rail'?'The first train was late, in both directions.':'The first traveller asked for directions.'}`,who:[V.a,V.b],w:5,k:'jv:'+V.id});}
  return out;
});

/* clicks: the Ventures tab (jv-…), and the way in from elsewhere (jv-go) */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="jv-"]');if(!el||!S.nation)return;
  const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='jv-go'){JV.to=id;JV.msg='';try{if(jvKindFor(territory(),id)==='tunnel')JV.k='tunnel';}catch(e){}AL.tab='ventures';if(S.view!=='diplomacy')go('diplomacy');else render();return;}
  if(a==='jv-offer'){jvPropose();return;}
  if(a==='jv-yes'){jvAccept(id);return;}
  if(a==='jv-no'){jvAct('jvAnswer',{vid:id,yes:false},()=>toast('You declined the joint venture.'));return;}
  if(a==='jv-cancel'){jvAct('jvCancel',{vid:id},()=>{const n=clone(S.nation);n._jvb=id.startsWith(myId()+'_')?id.slice(myId().length+1):id;commit(n);toast('Withdrawn. Your half is back in your stockpile.');});return;}
  if(a==='jv-end-ask'){JV.end=id;render();return;}
  if(a==='jv-end-no'){JV.end='';render();return;}
  if(a==='jv-end'){JV.end='';jvAct('jvEnd',{vid:id},r=>{const g=r.others||(r.other?[r.other]:[]);if(g.length){const n=clone(S.nation);n._jvg=g;commit(n);}if(r.end)toast(r.way?`Your right of way ends on ${fmtDate(r.end)}.`:r.leave?`Your station closes on ${fmtDate(r.end)}.`:`It closes on ${fmtDate(r.end)}.`);});return;}
  /* wider ventures (17 Dec 2026): a right of way, an upgrade, a line's stations, building round */
  if(a==='jv-way-yes'){jvAct('jvGrant',{vid:id,yes:true},r=>{const n=clone(S.nation);n._jvt=['jvway'];commit(n);jvRecount();toast(r.st==='active'?'Right of way granted. Work has begun.':'Right of way granted. It is built once every member has paid.');});return;}
  if(a==='jv-way-no'){jvAct('jvGrant',{vid:id,yes:false},()=>toast('You refused the right of way.'));return;}
  if(a==='jv-way-end-ask'){JV.end=id+'#way';render();return;}
  if(a==='jv-up'){jvUpPropose(id);return;}
  if(a==='jv-up-pay'){jvUpPay(id);return;}
  if(a==='jv-up-no'){const V=JV.docs.get(id);jvAct('jvUpAnswer',{vid:id,id:V&&V.up?V.up.id:'',yes:false},()=>toast(V&&V.up&&V.up.by===myId()?'Withdrawn. Your part is back in your stockpile.':'You declined the upgrade.'));return;}
  if(a==='jv-round'){jvRoundGo(id);return;}
  if(a==='jv-st-add'){JV.st=(JV.st&&JV.st.length?JV.st:['','']).concat('');JV.msg='';render();return;}
  if(a==='jv-st-del'){JV.st=(JV.st||[]).slice(0,-1);JV.msg='';render();return;}
});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;if(t.id==='jv-to'){JV.to=t.value;JV.msg='';try{if(jvKindFor(territory(),JV.to)==='tunnel')JV.k='tunnel';}catch(e){}render();}else if(t.name==='jv-k'){JV.k=t.value;JV.msg='';if((t.value==='lroad'||t.value==='lrail')&&!(JV.st&&JV.st.length))JV.st=['',''];render();}
  else if(t.classList&&t.classList.contains('jv-st')){const s=+t.dataset.s,st=(JV.st&&JV.st.length?JV.st:['','']).slice();st[s]=t.value;JV.st=st;JV.msg='';render();}});

/* the browser tests' window (EDICTUM_PROBE, JV) */
function jvProbe(){return {cityState,hexDist,bordersOf,findNation,JV,JV_RULES,jvKindFor,jvPartners,jvSeaReach,jvTunnelSite,jvSite,jvWhole,jvState,jvFlow,jvName,jvNeighbours,jvEntries,jvTick,jvWhyNot,jvIncoming,jvList,jvGives,
  jvLevel,jvNowLine,jvWays,jvAcross,jvLeg,jvLineSite,jvLineWhyNot,jvNextStations,jvUpWhyNot,jvRoundSite,jvGivesV,jvCostAt,ask:(op,d)=>alReq(Object.assign({op},d))};}
achDef('dip','dip-jv1','b','Common Ground','Take part in your first joint venture with a neighbour.',1,x=>aT(x,'jvj'),{mp:1});
achDef('dip','dip-jv5','s','Joint Stock','Take part in five joint ventures.',5,x=>aT(x,'jvj'),{mp:1});
achDef('dip','dip-jvall','s','Roads, Rails and Tolls','Build a border road, a border railway and a toll bridge with your neighbours.',3,x=>['road','rail','bridge'].filter(k=>aT(x,'jvk:'+k)>0).length,{mp:1});
achDef('dip','dip-jvpl','g','Neighbourly Works','Take part in three joint ventures with other players.',3,x=>aT(x,'jvpl'),{mp:1});
achDef('dip','dip-jvtun','g','Under the Strait','Build a sea tunnel with another nation.',1,x=>aT(x,'jvk:tunnel'),{mp:1});
/* wider ventures (17 Dec 2026): the levels, a regional line, a right of way granted */
achDef('dip','dip-jvlv2','s','Paved With Good Intentions','Take a joint venture to level II.',1,x=>aT(x,'jvlv2'),{mp:1});
achDef('dip','dip-jvlv3','g','Express Service','Take a joint venture to level III.',1,x=>aT(x,'jvlv3'),{mp:1});
achDef('dip','dip-jvline','s','Many Stations','Take part in a regional line of three or more nations.',1,x=>aT(x,'jvline'),{mp:1});
achDef('dip','dip-jvway','b','Toll Keeper','Grant right of way to a road or railway across your land.',1,x=>aT(x,'jvway'),{mp:1});

HELP_EXT.push({k:'ventures',t:'Joint ventures',body:()=>`<p>A joint venture is something two neighbouring nations build together on their border, or under the sea between them, each paying the same half. On the Diplomacy page’s <b>Ventures</b> tab, choose a nation you share a border with (or, for a sea tunnel, one whose shore lies within ${JV_RULES.tunnel} hexes of water of yours) and what to build; the game finds the route.</p>
  <ul>${JV_RULES.kinds.map(k=>`<li><b>${esc(JV_K[k][0])}</b>: each side pays ${RES.filter(r=>JV_RULES.cost[k][r]).map(r=>fmt0(JV_RULES.cost[k][r])+' '+resName(r)).join(', ')}; built in ${JV_RULES.hours[k]} hours; ${esc(jvGives(k))}.</li>`).join('')}</ul>
  <p>Your half leaves your stockpile when you propose. Another player has ${JV_RULES.answer/DAY} days to accept and pay theirs; if they decline, or do not answer, yours comes back. A computer nation answers at once, by its affinity with you (it needs ${JV_RULES.npcMin}).</p>
  <p>A venture closes while the two nations are at war and opens again at peace. It gives nothing while a hex on its route, or a city at either end, belongs to someone else. Either side may end it with ${JV_RULES.notice/DAY} days’ notice, which costs ${JV_RULES.leaveGw} goodwill with the other; neither half comes back. A nation takes part in at most ${JV_RULES.max} at once, and in ${JV_RULES.airMax} joint air routes beside them, and builds one of each kind with the same neighbour. A joint air route needs an Airport at each end, not a border, and starts from the <b>Air routes</b> page.</p>
  <p><b>Regional lines.</b> A regional road or railway joins ${JV_RULES.line.min} to ${JV_RULES.line.max} nations, a station city in each, from one to the next (each leg at most ${JV_RULES.path} hexes). Every member pays one half and has ${JV_RULES.answerWide/DAY} days to accept; it is built once all have, in the kind’s hours for each leg. Every station city gains the kind’s share and ${Math.round(JV_RULES.line.stop*100)}% more for each station beyond two, and deals between any two members flow more. It counts as one of each member’s ${JV_RULES.max}, and closes while any two members are at war. A station at either end may leave with ${JV_RULES.notice/DAY} days’ notice and the rest goes on; one in the middle can only end the whole line.</p>
  <p><b>Right of way.</b> A road or railway may cross the land of up to ${JV_RULES.way} other player nations, if each agrees. A nation crossed pays nothing and earns ${esc(jvTollText('road',1))} a day for a road, or ${esc(jvTollText('rail',1))} for a railway, while it is open. It may withdraw with ${JV_RULES.notice/DAY} days’ notice; the venture is then cut until a member builds it round. Computer nations are never crossed.</p>
  <p><b>Levels.</b> After ${JV_RULES.lv.age[2]/DAY} days open, any member may propose level II (${esc(list(JV_RULES.kinds.map(k=>JV_LV_K[k][1].toLowerCase())))}), and after ${JV_RULES.lv.age[3]/DAY} days at level II, level III. Every member pays ${JV_RULES.lv.cost[2]} times its half for level II and ${JV_RULES.lv.cost[3]} times for level III (a sea tunnel ${JV_RULES.lv.add.tunnel[2].food} and ${JV_RULES.lv.add.tunnel[3].food} food as well), within ${JV_RULES.answerWide/DAY} days, and it takes ${JV_RULES.lv.hours[2]} and ${JV_RULES.lv.hours[3]} times the hours to build. It stays open meanwhile, and then gives ${JV_RULES.lv.fx[2]} and ${JV_RULES.lv.fx[3]} times as much, tolls for a right of way too.</p>`});

/* ───────── banknotes, round four (29 November 2026) ─────────
   The owner picked eight of the currency ideas: the series sheet and the coin set in the Note Studio, a sign drawn by
   hand, one look for the nation's paper (letter paper, wax seal, decree stamp), the bank's cheques, bonds and lottery
   tickets, a secret only UV light shows, a shimmer that follows the hand or the tilted phone, the museum's Currency
   Gallery and Banknote Album, and Spot the Forgery in the Dispatch.
   Every design choice is a field of the note or the coin the nation already keeps (cuNoteClean, cuCoinClean): ov[den].por
   and .bk, sgn, sct, scs, pcs, pbc, ptk; coin st, lm, hm, tb, ss, cv. So drafts, versions, commemoratives and the Shop's
   try-on carry them with no new path. The record keeps three new things, all in its shared half: n.cuA the album
   ({id: [first collected, how, name]}), n.cuSe the nations whose secret it found, n.cuFh its answers to the forgeries
   (the last 30). docs/currency-showcase.md has the map. */

/* ── the coin set: every value struck in the metal and shape its place gives it (cuCoinAt) ── */
cuCoinSVG=(f=>function(n,c,o){return f.call(this,n,c&&c.coin&&c.coin.st===1?cuCoinAt(c,c.coin.den):c,o);})(cuCoinSVG);
cuCoinBackSVG=(f=>function(n,c,o){return f.call(this,n,c&&c.coin&&c.coin.st===1?cuCoinAt(c,c.coin.den):c,o);})(cuCoinBackSVG);

/* ── a sign of its own (note.sgn), drawn on the 10 × 14 box the Script Studio's letters use ── */
const CU_SGN_W={1:.9,2:1.4,3:2.1},CU_SGN_D={1:.65,2:.95,3:1.35};
const cuSgnH=ch=>parseInt(ch,36)/2,cuSgnHc=v=>Math.round(v*2).toString(36);
function cuSgnParse(code){
  const st=[],dt=[];
  for(const q of String(code||'').split(',').filter(Boolean)){
    if(q[0]===':'){dt.push({z:q[1],p:[cuSgnH(q[2]),cuSgnH(q[3])]});continue;}
    if(q[0]==='@'){const p=[];for(let i=4;i+1<q.length;i+=2)p.push([cuSgnH(q[i]),cuSgnH(q[i+1])]);st.push({c:q[1]==='c'?'c':'s',w:['1','2','3'].includes(q[3])?q[3]:'2',p});}
  }
  return {st,dt};
}
function cuSgnCode(m){return m.st.filter(t=>t.p.length>=2).map(t=>'@'+t.c+'0'+t.w+t.p.map(q=>cuSgnHc(q[0])+cuSgnHc(q[1])).join('')).concat(m.dt.map(t=>':'+t.z+cuSgnHc(t.p[0])+cuSgnHc(t.p[1]))).join(',');}
/* a stroke as a path: straight runs, or a smooth curve through its points; one that ends where it began is closed */
function cuSgnPath(t){
  let P=t.p.slice();const z=P.length>3&&P[0][0]===P[P.length-1][0]&&P[0][1]===P[P.length-1][1];if(z)P=P.slice(0,-1);
  const f=v=>Math.round(v*100)/100;if(!P.length)return '';
  if(t.c!=='c'||P.length<3)return 'M'+P.map(q=>f(q[0])+' '+f(q[1])).join('L')+(z?'Z':'');
  const L=P.length,at=i=>z?P[(i+L)%L]:P[Math.max(0,Math.min(L-1,i))];let d='M'+f(P[0][0])+' '+f(P[0][1]);
  for(let i=0;i<(z?L:L-1);i++){const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);
    d+=`C${f(b[0]+(c[0]-a[0])/6)} ${f(b[1]+(c[1]-a[1])/6)} ${f(c[0]-(e[0]-b[0])/6)} ${f(c[1]-(e[1]-b[1])/6)} ${f(c[0])} ${f(c[1])}`;}
  return d+(z?'Z':'');
}
/* the sign's strokes and dots on its own box, to nest in a note, a seal or a stamp */
function cuSgnInner(code,ink){
  const m=cuSgnParse(code);
  return `<g fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">${m.st.filter(t=>t.p.length>=2).map(t=>`<path d="${cuSgnPath(t)}" stroke-width="${CU_SGN_W[t.w]||1.4}"/>`).join('')}</g>${m.dt.length?`<g fill="${ink}">${m.dt.map(t=>`<circle cx="${t.p[0]}" cy="${t.p[1]}" r="${CU_SGN_D[t.z]||.95}"/>`).join('')}</g>`:''}`;
}
/* the box the sign fills, with room for the pen: [x, y, w, h] */
function cuSgnBox(code){
  const m=cuSgnParse(code);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const q of m.st.flatMap(t=>t.p).concat(m.dt.map(t=>t.p))){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);}
  if(!(x1>=x0)){x0=0;y0=0;x1=10;y1=14;}const p=1.3,w=Math.max(2,x1-x0),h=Math.max(2,y1-y0);
  return [x0-p-(w<h*.5?(h*.5-w)/2:0),y0-p,Math.max(w,h*.5)+2*p,h+2*p].map(v=>Math.round(v*100)/100);
}
function cuSgnSVG(code,o){
  o=o||{};if(!cuSgnOk(code))return '';const b=cuSgnBox(code),h=o.h||16,w=Math.max(6,Math.round(h*b[2]/b[3]*10)/10);
  return `<svg class="cu-sgn${o.cls?' '+o.cls:''}" viewBox="${b.join(' ')}" width="${w}" height="${h}" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'} focusable="false">${cuSgnInner(code,o.ink||'currentColor')}</svg>`;
}
/* the sign placed in a box of height h about (x, y), inside another drawing */
function cuSgnAt(code,x,y,h,ink){const b=cuSgnBox(code),k=h/b[3];return `<g transform="translate(${cuR2(x-(b[0]+b[2]/2)*k)} ${cuR2(y-(b[1]+b[3]/2)*k)}) scale(${cuR2(k)})">${cuSgnInner(code,ink)}</g>`;}
const cuSgnOf=c=>{const g=c&&c.note&&c.note.sgn;return g&&cuSgnOk(g)?g:'';};
/* an amount with the drawn sign where the symbol goes; the typed symbol stays in the words for screen readers */
function cuAmtH(x,c,dec){
  const s=esc(cuAmt(x,c,dec)),g=cuSgnOf(c);if(!g)return s;const sy=esc(c.sy||''),i=sy?s.indexOf(sy):-1;if(i<0)return s;
  return `${s.slice(0,i)}<span class="cu-amt-s"><span class="u-sr">${sy}</span>${cuSgnSVG(g,{h:13})}</span>${s.slice(i+sy.length)}`;
}
/* the drawn sign beside the typed symbol */
function cuSgnBeside(c){const g=cuSgnOf(c);return g?` <span class="cu-sgn-b">${cuSgnSVG(g,{h:18,label:'The '+(c.nm||'currency')+'’s own sign'})}</span>`:'';}
/* the see-through mark: halves of the drawn sign on the front and the back meet against the light */
cuRegArt=(f=>function(n,N,x,y,ink){const h=f.apply(this,arguments);if(h||(N&&N.reg))return h;const g=N&&N.sgn;return g&&cuSgnOk(g)?cuSgnAt(g,x,y,11,ink):h;})(cuRegArt);

/* ── a secret only UV light shows (note.sct, note.scs), and the shimmer that follows the hand ── */
const CU_SCT_SPOT={h:[[62,44],[118,34],[206,118],[284,132],[150,126],[30,84]],v:[[42,62],[118,102],[30,206],[128,252],[84,150],[52,290]]};
function cuSctGlyph(k,x,y,ink){
  const P=(d)=>`<path d="${d}" fill="${ink}"/>`;
  if(k==='key')return `<circle cx="${x-3}" cy="${y}" r="2.3" fill="none" stroke="${ink}" stroke-width="1.2"/><path d="M${x-.7} ${y}H${x+6}M${x+4} ${y}v2.2M${x+6} ${y}v2.6" fill="none" stroke="${ink}" stroke-width="1.2" stroke-linecap="round"/>`;
  if(k==='star')return P(czStarPts(x,y,5,5.6,2.3,-90));
  if(k==='moon')return P(`M${x+2} ${y-5.5}A5.5 5.5 0 1 0 ${x+2} ${y+5.5}A4.4 4.4 0 1 1 ${x+2} ${y-5.5}Z`);
  if(k==='fish')return P(`M${x-6} ${y}Q${x-1} ${y-4.4} ${x+3} ${y}Q${x-1} ${y+4.4} ${x-6} ${y}ZM${x+2.6} ${y}L${x+6.2} ${y-3.2}V${y+3.2}Z`);
  if(k==='crown')return P(`M${x-6} ${y+3.4}V${y-3.2}L${x-3} ${y+.2}L${x} ${y-4.4}L${x+3} ${y+.2}L${x+6} ${y-3.2}V${y+3.4}Z`);
  return `<path d="M${x-6.2} ${y}Q${x} ${y-5.2} ${x+6.2} ${y}Q${x} ${y+5.2} ${x-6.2} ${y}Z" fill="none" stroke="${ink}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="1.9" fill="${ink}"/>`;
}
function cuSctAt(n,W,H){const L=CU_SCT_SPOT[H>W?'v':'h'];return L[hash(String((n&&(n.seed||n.name))||'')+':sct')%L.length];}
function cuSctMark(n,N,W,H){
  if(!N||!N.sct)return '';const [x,y]=cuSctAt(n,W,H);
  return `<g class="cu-uvm cu-sct"><circle cx="${x}" cy="${y}" r="8" fill="#0A2A12" opacity=".18"/>${cuSctGlyph(N.scs||'eye',x,y,'#0A2A12')}</g>`;
}
/* a band of light over a note with a shimmering effect, moved by the pointer or the tilted phone (--cu-tx, --cu-ty) */
const CU_SHEEN_FX=['holo','foil','silver','glitter','bronze','copper'];
function cuSheenOn(N){return !!N&&(N.irs===1||N.prl===1||N.strip===2||N.strip===3||['gold','silver','shift'].includes(N.ink)||Object.values(N.fx||{}).some(v=>CU_SHEEN_FX.includes(v)));}
function cuSheen(N,id,W,H){
  if(!cuSheenOn(N))return '';
  return `<defs><linearGradient id="${id}sh" x1="0" y1="0" x2="1" y2=".5"><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".47" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#ffe6fb" stop-opacity=".75"/><stop offset=".53" stop-color="#dcf5ff" stop-opacity=".6"/><stop offset=".64" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect class="cu-sheen" x="${-W}" y="${-H*.25}" width="${W*3}" height="${H*1.5}" fill="url(#${id}sh)"/>`;
}
cuUvMark=(f=>function(n,N,id,W,H){let h=f.apply(this,arguments);try{h+=cuSctMark(n,N,W,H)+cuSheen(N,id,W,H);}catch(e){}return h;})(cuUvMark);
const CU_TILT={on:false,x:0,y:0,raf:0};
const cuStill=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='reduce';}catch(e){return false;}};
function cuTiltSet(x,y){CU_TILT.x=x;CU_TILT.y=y;if(CU_TILT.raf)return;CU_TILT.raf=requestAnimationFrame(()=>{CU_TILT.raf=0;const r=document.documentElement.style;r.setProperty('--cu-tx',CU_TILT.x.toFixed(3));r.setProperty('--cu-ty',CU_TILT.y.toFixed(3));});}
function cuTiltOn(e){if(e.gamma==null||e.beta==null)return;cuTiltSet(Math.max(-1,Math.min(1,e.gamma/35)),Math.max(-1,Math.min(1,(e.beta-45)/35)));}
/* a phone that needs leave to read its tilt (iOS) asks once, from a button; the others start with the up-close view */
const cuTiltAsk=()=>!CU_TILT.on&&typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function';
function cuTiltStart(ask){
  if(CU_TILT.on||cuStill()||typeof DeviceOrientationEvent==='undefined')return;
  const go=()=>{CU_TILT.on=true;window.addEventListener('deviceorientation',cuTiltOn);document.documentElement.classList.add('cu-tilting');};
  if(typeof DeviceOrientationEvent.requestPermission==='function'){if(ask)DeviceOrientationEvent.requestPermission().then(s=>{if(s==='granted'){go();document.querySelectorAll('[data-cuv-tilt]').forEach(b=>b.remove());}},()=>{});return;}
  try{if(matchMedia('(pointer: coarse)').matches)go();}catch(e){}
}
document.addEventListener('pointermove',e=>{
  if(CU_TILT.on||e.pointerType==='touch'||cuStill())return;let s=e.target&&e.target.closest&&e.target.closest('svg');
  while(s&&!s.querySelector('.cu-sheen'))s=s.parentElement&&s.parentElement.closest('svg');if(!s)return;
  const r=s.getBoundingClientRect();if(r.width>0)cuTiltSet(((e.clientX-r.left)/r.width-.5)*2,((e.clientY-r.top)/r.height-.5)*2);
},{passive:true});
/* the up-close view: a UV lamp, the secret found, and the tilt asked for */
cuViewHTML=(f=>function(n,c){
  const h=f.apply(this,arguments),N=(c&&c.note)||{},mine=n===S.nation;
  const tools=`<div class="cuv-tools"><button type="button" class="btn ghost sm" data-cuv-uv aria-pressed="false">UV lamp</button>${cuTiltAsk()&&cuSheenOn(N)?'<button type="button" class="btn ghost sm" data-cuv-tilt>Tilt to see it shimmer</button>':''}<span class="hint">${N.sct?(mine?'Your note’s secret shows under the UV lamp.':'Collectors say this note hides something only UV light shows.'):'Some notes hide a secret only UV light shows.'}</span></div><p class="cuv-sct-r" id="cuv-sct-r" hidden></p>`;
  return h.replace('<h3 class="cuv-h3">Banknote</h3>',m=>m+tools);
})(cuViewHTML);
cuViewOpen=(f=>function(k){
  f.apply(this,arguments);const d=document.getElementById('cu-view');if(!d)return;
  d.addEventListener('click',ev=>{const t=ev.target;if(!t||!t.closest)return;
    const uv=t.closest('[data-cuv-uv]');if(uv){const on=uv.getAttribute('aria-pressed')!=='true',w=d.querySelector('.cuv-notes');uv.setAttribute('aria-pressed',String(on));if(w){if(on)w.setAttribute('data-see','uv');else w.removeAttribute('data-see');}return;}
    if(t.closest('[data-cuv-tilt]')){cuTiltStart(true);return;}
    if(t.closest('.cu-sct')&&d.querySelector('.cuv-notes[data-see="uv"]'))cuSctFound(k,d);});
  cuTiltStart(false);
})(cuViewOpen);
/* the secret read: its words show; a player's nation that finds another's remembers it (n.cuSe) */
function cuSctFound(k,d){
  const nc=cuFlipNC(k);if(!nc)return;const N=nc[1].note||{},r=d&&d.querySelector('#cuv-sct-r');if(!N.sct)return;
  if(r){r.hidden=false;r.innerHTML=`<b>${esc(CU_SCTS[N.scs||'eye']||'A mark')}, under the lamp:</b> “${esc(N.sct)}”`;}
  const x=k==='me'||k==='prev'?null:findNation(k);if(!x||x.me||x.npc||!S.nation||S.nation.npc||OBS||S.mode==='readonly')return;
  const L=Array.isArray(S.nation.cuSe)?S.nation.cuSe:[];if(L.includes(x.id))return;
  const m=clone(S.nation);m.cuSe=L.concat(x.id).slice(-CU_SE_MAX);gbBump(m,'cuse',1,Date.now());commit(m);
  toast(`You found the secret of the ${cuOf(x.n).nm}.`);
}
const CU_SE_MAX=200;

/* ── the Note Studio: three more tabs for the note (Series, Sign, Paper) and one for the coin (Set) ── */
{const e=Object.entries(CST_TABS),i=e.findIndex(([k])=>k==='back')+1;e.splice(i,0,['series','Series'],['sign','Sign'],['paper','Paper']);for(const k of Object.keys(CST_TABS))delete CST_TABS[k];for(const [k,v] of e)CST_TABS[k]=v;}
{const e=Object.entries(CST_CTABS),i=e.findIndex(([k])=>k==='metal')+1;e.splice(i,0,['set','Set']);for(const k of Object.keys(CST_CTABS))delete CST_CTABS[k];for(const [k,v] of e)CST_CTABS[k]=v;}
/* a row of choices that each send their own action (the Studio's own rows set a field by its name) */
function cstSegA(lab,act,opts,cur){return `<div class="cst-row"><span class="cst-lab">${lab}</span><div class="cst-seg">${opts.map(([v,l,locked,how])=>`<button type="button" class="cst-b${String(cur)===String(v)?' on':''}${locked?' lk':''}" data-cst="${locked?'locked':act}" data-v="${esc(String(v))}" aria-pressed="${String(cur)===String(v)}"${locked?` title="${esc(how||'')}"`:''}>${locked?CZ_LOCK:''}${esc(l)}</button>`).join('')}</div></div>`;}
const cstTabBar=tab=>`<div class="cst-tabs" role="tablist">${Object.entries(CST_TABS).map(([k,l])=>`<button type="button" role="tab" class="cst-tab${k===tab?' on':''}" data-cst="tab" data-v="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div>`;
/* the series sheet: every value with its subject and back; a family check of the whole series */
const CU_SER_PLAN={por:['bird','animal','harbour','lighthouse','mountains','capital','leader','parliament','arms','leader'],bk:['map','harbour','lighthouse','mountains','bird','capital','parliament','arms','animal','map']};
function cstSerCheck(t,c){
  const N=c.note,base=CU_DENOMS.includes(N.den)?N.den:100,T=CU_DENOMS.map(d=>cuTok(t,c,d,base)),out=[],dS=d=>d.toLocaleString('en-US');
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),dist=(a,b)=>{const x=rgb(a),y=rgb(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);};
  const near=[];for(let i=1;i<CU_DENOMS.length;i++)if(dist(T[i-1].c1,T[i].c1)<40)near.push(`${dS(CU_DENOMS[i-1])} and ${dS(CU_DENOMS[i])}`);
  out.push(near.length?{t:`Hard to tell apart by colour: the ${list(near.slice(0,3))}${near.length>3?', and more':''}`}:{ok:1,t:'Each value is easy to tell from the next by its colour'});
  out.push(N.ds==='same'?{t:'Every value is one size: people who cannot see the colours tell notes apart by their length'}:{ok:1,t:'Each value is a little larger than the one before'});
  const por=CU_DENOMS.map(d=>{const x=N.ov&&N.ov[d];return x&&x.por||N.por;}),np=new Set(por).size;
  out.push({ok:1,t:np>1?`${np} subjects through the series, on one frame, one type and one engraving`:'One subject through the series: colour and size tell the values apart'});
  const rep=[];if(np>1)for(let i=1;i<por.length;i++)if(por[i]===por[i-1]&&N.ov&&N.ov[CU_DENOMS[i]]&&N.ov[CU_DENOMS[i]].por)rep.push(dS(CU_DENOMS[i]));
  if(rep.length)out.push({t:`The ${list(rep)} ${rep.length===1?'repeats':'repeat'} the subject of the value before`});
  return out;
}
function cstSerStage(n,t,c){
  const N=c.note,ov=N.ov||{},nm=k=>(CU_BKS[k]||CU_BKS.map).replace(/^(The|A) /,'');
  const cards=CU_DENOMS.map(v=>{const x=ov[v]||{},por=x.por||N.por,bk=x.bk||N.bk||'map';
    return `<button type="button" class="cst-ser-c${v===N.den?' on':''}" data-cst="den" data-v="${v}" aria-pressed="${v===N.den}">${cuNoteSVG(t,c,{den:v,mini:1,cls:'cst-ser-n',hz:1})}<span class="cst-ser-l"><b>${v.toLocaleString('en-US')}</b> ${esc(CU_POR[por]||'')}<span class="hint">Back: ${esc(nm(bk))}${x.por||x.bk?' · its own':''}</span></span></button>`;}).join('');
  const chk=cstSerCheck(t,c);
  return `<div class="cst-cv cst-ser"><p class="cst-ser-h">The series sheet · ${esc(c.pl)}</p><div class="cst-ser-g">${cards}</div>
    <ul class="cst-proof cst-ser-chk" aria-label="Family check">${chk.map(p=>`<li class="${p.ok?'ok':'w'}">${p.ok?'✓':'!'} ${esc(p.t)}</li>`).join('')}</ul></div>${cstHistHTML()}`;
}
function cstSerRight(n,t,c){
  const N=c.note,D=CU.d.note||{},den=N.den,ov=(D.ov||{})[den]||{},dS=den.toLocaleString('en-US');
  return `<p class="hint">Every value of the series at once. Each can have a subject and a back of its own, while the frame, the type, the engraving and the run of colours keep them one family. Pick a value on the sheet.</p>
  <div class="cst-row"><span class="cst-lab">Through the series</span><div class="cst-seg"><button type="button" class="cst-b" data-cst="serplan">A different subject on each value</button><button type="button" class="cst-b cst-out" data-cst="serone">One subject on every value</button></div></div>
  <h3 class="cst-sub">The ${esc(dS)}</h3>
  ${cstSegA('Subject on the front','serpor',[['','As the series: '+(CU_POR[N.por]||'').replace(/^(The|A) /,'')]].concat(cstLockOpts(CU_POR,'por')),ov.por||'')}
  ${cstSegA('Picture on the back','serbk',[['','As the series']].concat(Object.entries(CU_BKS)),ov.bk||'')}
  ${ov.por||ov.bk?`<button type="button" class="cst-b" data-cst="ser0">Give the ${esc(dS)} the series’ subject again</button>`:''}`;
}
/* the sign: a grid to tap, the sign as it prints, and where it goes */
const CST_SG={c:'c',w:'2',dot:false,fine:false,cur:-1,pend:null};
const CU_SGN_TPL=[
  ['A bar through an S',{st:[{c:'c',w:'2',p:[[7.5,3],[5,1.5],[2.5,3.5],[4,6.5],[6.5,7.5],[8,10.5],[5.5,12.5],[2.5,11]]},{c:'s',w:'2',p:[[5,0],[5,14]]}],dt:[]}],
  ['A crossed C',{st:[{c:'c',w:'2',p:[[8.5,3],[5.5,1.5],[2,4.5],[2,9.5],[5.5,12.5],[8.5,11]]},{c:'s',w:'2',p:[[5.5,0],[5.5,14]]}],dt:[]}],
  ['Two bars',{st:[{c:'c',w:'2',p:[[8.5,3],[5.5,1.5],[2,4.5],[2,9.5],[5.5,12.5],[8.5,11]]},{c:'s',w:'2',p:[[0,6],[6.5,6]]},{c:'s',w:'2',p:[[0,8.5],[6.5,8.5]]}],dt:[]}],
  ['A crown',{st:[{c:'s',w:'2',p:[[1,12],[1,4],[3.5,8],[5,2],[6.5,8],[9,4],[9,12],[1,12]]}],dt:[{z:'2',p:[5,0]}]}]];
function cstSgnModel(){return cuSgnParse((CU.d&&CU.d.note||{}).sgn||'');}
function cstSgnPut(m,label){const code=cuSgnCode(m);cstDo(label,()=>{const D=cstNote();if(code&&cuSgnOk(code))D.sgn=code;else delete D.sgn;});}
function cstSgnPad(m){
  const st=CST_SG.fine?.5:1,dots=[];for(let y=0;y<=14;y+=st)for(let x=0;x<=10;x+=st)dots.push(`<circle cx="${x}" cy="${y}" r="${st<1?.07:.11}"/>`);
  const cur=CST_SG.cur>=0?m.st[CST_SG.cur]:null,pend=CST_SG.pend;
  return `<svg class="cst-sgpad" id="cst-sgpad" viewBox="-1 -1 12 16" role="img" aria-label="The drawing grid for the sign: tap its points to draw"><rect x="-1" y="-1" width="12" height="16" class="cst-sgpad-bg"/><path d="M0 0H10V14H0Z" class="cst-sgpad-box"/><g class="cst-sgpad-d">${dots.join('')}</g>
    <g class="cst-sgpad-ink">${cuSgnInner(cuSgnCode(m),'currentColor')}</g>
    ${cur?`<path d="${cuSgnPath(cur)}" class="cst-sgpad-cur" stroke-width="${CU_SGN_W[cur.w]||1.4}"/>${cur.p.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="${i?.3:.45}" class="cst-sgpad-pt${i?'':' first'}"/>`).join('')}`:''}
    ${pend?`<circle cx="${pend[0]}" cy="${pend[1]}" r=".45" class="cst-sgpad-pt first"/>`:''}</svg>`;
}
function cstSgnRight(n,t,c){
  const code=(CU.d.note||{}).sgn||'',m=cuSgnParse(code),ok=cuSgnOk(code);if(CST_SG.cur>=m.st.length)CST_SG.cur=-1;
  const b=(act,l,on,v)=>`<button type="button" class="cst-b${on?' on':''}" data-cst="${act}"${v!=null?` data-v="${v}"`:''}${on!=null?` aria-pressed="${!!on}"`:''}>${l}</button>`,sy=esc(c.sy||'¤');
  const say=CST_SG.dot?'Tap a point to place a dot.':CST_SG.cur>=0?'Tap more points. Tap the first point to close the shape, or the last one again to end the stroke.':CST_SG.pend?'Tap a second point to draw the stroke.':'Tap a point to begin a stroke.';
  return `<p class="hint">Draw your currency’s own sign. It prints in the see-through mark of every note, on the bank’s cheques, bonds, tickets, wax seal and decree stamp, and beside amounts in the converter. The typed ${sy} stays for plain text.</p>
  <div class="cst-sg">${cstSgnPad(m)}<div class="cst-sg-pv">${ok?cuSgnSVG(code,{h:84,cls:'cst-sg-big',label:'Your sign'}):`<span class="cst-sg-none">${sy}</span>`}<p class="cst-sg-amt">${cuAmtH(1234.5,c)}</p></div></div>
  <p class="hint" aria-live="polite">${say} ${m.st.length} of ${CU_SGN_MAX.st} strokes, ${m.dt.length} of ${CU_SGN_MAX.dt} dots.</p>
  <div class="cst-seg">${b('sgc','Curved',CST_SG.c==='c','c')}${b('sgc','Straight',CST_SG.c==='s','s')}${b('sgdot','Dots',CST_SG.dot)}${b('sgfine','Fine grid',CST_SG.fine)}</div>
  <div class="cst-seg">${[['1','Thin'],['2','Normal'],['3','Thick']].map(([k,l])=>b('sgw',l,CST_SG.w===k,k)).join('')}</div>
  <div class="cst-seg">${b('sgend','End the stroke')}${b('sgpop','Take away the last stroke')}${b('sgclr','Clear')}</div>
  <div class="cst-row"><span class="cst-lab">Start from</span><div class="cst-seg">${CU_SGN_TPL.map(([l],i)=>b('sgtpl',esc(l),null,i)).join('')}</div></div>
  <p class="hint">${ok?`Saved with the note. Clear it to go back to the typed ${sy}.`:'Nothing drawn yet: the typed symbol is used.'}</p>`;
}
function cstSgnTap(q){
  const m=cstSgnModel(),same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
  if(CST_SG.dot){if(m.dt.length>=CU_SGN_MAX.dt){toast(`A sign has at most ${CU_SGN_MAX.dt} dots.`);return;}m.dt.push({z:CST_SG.w,p:q});cstSgnPut(m,'Sign: a dot');cstPaint();return;}
  if(CST_SG.cur<0){
    if(!CST_SG.pend){if(m.st.length>=CU_SGN_MAX.st){toast(`A sign has at most ${CU_SGN_MAX.st} strokes.`);return;}CST_SG.pend=q;cstPaint();return;}
    if(same(CST_SG.pend,q)){CST_SG.pend=null;cstPaint();return;}
    m.st.push({c:CST_SG.c,w:CST_SG.w,p:[CST_SG.pend,q]});CST_SG.pend=null;CST_SG.cur=m.st.length-1;cstSgnPut(m,'Sign: a stroke');cstPaint();return;}
  const s=m.st[CST_SG.cur];if(!s){CST_SG.cur=-1;cstPaint();return;}
  if(same(s.p[s.p.length-1],q)){CST_SG.cur=-1;cstPaint();return;}
  if(same(s.p[0],q)&&s.p.length>=3){s.p.push(q);CST_SG.cur=-1;cstSgnPut(m,'Sign: closed a shape');cstPaint();return;}
  if(s.p.length>=21){toast('A stroke has at most 21 points. End it and begin another.');return;}
  s.p.push(q);cstSgnPut(m,'Sign: a stroke');cstPaint();
}
document.addEventListener('click',e=>{
  const sv=e.target&&e.target.closest&&e.target.closest('#cst-sgpad');if(!sv||!CST.on||!S.nation)return;const M=sv.getScreenCTM();if(!M)return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(M.inverse()),st=CST_SG.fine?.5:1;
  cstSgnTap([Math.max(0,Math.min(10,Math.round(p.x/st)*st)),Math.max(0,Math.min(14,Math.round(p.y/st)*st))]);
});
/* the bank's other paper: a specimen of each */
function cstPapStage(n,t,c){
  const now=Date.now();
  return `<div class="cst-cv cst-papst"><div class="cst-pap-g">
    <figure class="cst-fig"><div class="cst-pap">${cuChqSVG(t,c,{to:'The bearer',amt:100,t:now,cls:'cst-chq'})}</div><figcaption>A cheque · ${c.note.pcs==='m'?'Modern':'Classic'}</figcaption></figure>
    <figure class="cst-fig"><div class="cst-pap">${cuTktSVG(t,c,{seed:'specimen',t:now,cls:'cst-tkt',open:true,prize:'+120 iron'})}</div><figcaption>A lottery ticket, scratched</figcaption></figure>
    <figure class="cst-fig cst-fig-bond"><div class="cst-pap">${cuBondSVG(t,c,{q:'50 timber',to:'the alliance treasury',t:now,cls:'cst-bond'})}</div><figcaption>A treasury bond · ${c.note.pbc||6} coupons</figcaption></figure>
  </div></div>${cstHistHTML()}`;
}
function cstPapRight(n,t,c){
  const D=CU.d.note||{};
  return `<p class="hint">The bank prints more than notes. Its cheques, bonds and lottery tickets take the note’s colours, engraving, type and sign. A cheque is one of the gifts you can send; every gift to an alliance’s treasury is printed as a bond, kept in the museum’s Currency Gallery; and a lottery ticket pays the reward for spotting a forgery in the Dispatch.</p>
  ${cstSeg('Cheque','note.pcs',[['','Classic'],['m','Modern']],D.pcs||'')}
  ${cstSegA('Bond coupons','pbc',[[4,'Four'],['','Six'],[8,'Eight']],D.pbc||'')}
  ${cstSeg('Lottery ticket','note.ptk',[['','A panel to scratch'],['n','Six numbers']],D.ptk||'')}`;
}
/* the secret, in the Security tab; one look, in the Style tab */
function cstSctRight(n){
  const D=CU.d.note||{},me=myId(),found=cstRegion().filter(x=>!x.me&&Array.isArray(x.n.cuSe)&&x.n.cuSe.includes(me)).length;
  return `<h3 class="cst-sub">A secret under UV light</h3>
  <div class="cst-row"><label class="cst-lab" for="cst-t-sct">Words only UV light shows</label><input class="input" id="cst-t-sct" data-cst-txt="note.sct" maxlength="40" value="${esc(D.sct||'')}" placeholder="A message for whoever looks closely"></div>
  ${cstSeg('Its mark','note.scs',[['','An eye']].concat(Object.entries(CU_SCTS).filter(([k])=>k!=='eye')),D.scs||'')}
  <p class="hint">${D.sct?`A small mark hides on the front, seen only in See it › Under UV light, or with the UV lamp when a visitor looks at your note up close. Whoever finds it reads your words and earns a mark for a keen eye. ${found?`${found} ${found===1?'nation has':'nations have'} found it so far.`:'Nobody has found it yet.'}`:'Write a few words to hide a secret on the front of your notes.'}</p>`;
}
function cstLookRow(n){
  let z={};try{z=cz(n);}catch(e){}
  const b=(act,l,on)=>`<button type="button" class="cst-b cst-out${on?' on':''}" data-cst="${act}"${on!=null?` aria-pressed="${!!on}"`:''}>${l}</button>`;
  return `<div class="cst-row"><span class="cst-lab">One look</span><div class="cst-seg">${b('look','Passport',null)}${b('olp','Letter paper',z.lp==='lp-cu')}${b('ols','Wax seal',z.ls==='ls-cu')}${b('olst','Decree stamp',z.st==='s-cu')}</div><span class="hint">Your passport, letters, seals and decree stamps can take the note’s colours, type and sign. Each is your choice, and can be changed back in Customise.</span></div>`;
}
cstRight=(f=>function(n,t,c){
  const tab=CST.tab,my={series:cstSerRight,sign:cstSgnRight,paper:cstPapRight}[tab];
  if(!my){const h=f.apply(this,arguments);
    if(tab==='sec')return h.replace(/<\/div>$/,()=>cstSctRight(n)+'</div>');
    if(tab==='style')return h.replace(/<div class="cst-row"><span class="cst-lab">One look<\/span>[\s\S]*?<\/span><\/div>/,()=>cstLookRow(n));
    return h;}
  let b='';try{b=my(n,t,c);}catch(e){b=`<p class="hint">${esc(e.message)}</p>`;}
  return cstTabBar(tab)+`<div class="cst-tp">${b}</div>`;
})(cstRight);
cstStage=(f=>function(n,t,c){if(CST.tab==='series')return cstSerStage(n,t,c);if(CST.tab==='paper')return cstPapStage(n,t,c);return f.apply(this,arguments);})(cstStage);
/* the coin set's own tab */
function cstSetRight(n,t,c){
  const K=c.coin,D=CU.d.coin||{},MT=cstLockOpts(Object.fromEntries(Object.entries(CU_METALS).filter(([k])=>k!=='bi').map(([k,v])=>[k,v[0]])),'met'),on=K.st===1,den=K.den;
  if(!on)return `<p class="hint">Today one design strikes every value in one metal. A coin set strikes each value in the metal its place gives it: the small change in one metal, the larger coins in another, the largest bimetallic, and each a little larger than the last.</p><button type="button" class="cst-b cst-pri" data-cst="cset" data-v="1">Strike a coin set</button>`;
  return `${cstSegA('Coin set','cset',[[1,'Each value its own metal'],['','One metal for all']],1)}
  ${cstSeg('The 1, 2 and 5','coin.lm',MT,D.lm||'copper')}${cstSeg('The 10 and 20','coin.hm',MT,D.hm||'silver')}
  ${cstSegA('The 50','ctb',[['','Bimetallic: ring and core'],[0,'Like the 10 and 20']],D.tb===0?0:'')}
  ${cstSeg('Sizes','coin.ss',[['','A little larger each'],['s','Much larger each']],D.ss||'')}
  <h3 class="cst-sub">The ${den}</h3>${cstSegA('Its shape','cshape',[['','As the set ('+esc(CU_SHAPES[D.shape||K.shape]||CU_SHAPES.round)+')']].concat(cstLockOpts(CU_SHAPES,'shape')),(D.cv||{})[den]||'')}
  <p class="hint">Pick a value along the bottom to give it a shape of its own. The 50’s ring and core are chosen under Metal.</p>`;
}
cstCoinRight=(f=>function(n,t,c){
  if(CST.ctab!=='set')return f.apply(this,arguments);let b='';try{b=cstSetRight(n,t,c);}catch(e){b=`<p class="hint">${esc(e.message)}</p>`;}
  return `<div class="cst-tabs" role="tablist">${Object.entries(CST_CTABS).map(([k,l])=>`<button type="button" role="tab" class="cst-tab${k==='set'?' on':''}" data-cst="ctab" data-v="${k}" aria-selected="${k==='set'}">${l}</button>`).join('')}</div><div class="cst-tp">${b}</div>`;
})(cstCoinRight);
/* the coin's inspector describes the value shown, as the set strikes it */
cstCoinLeft=(f=>function(n,t,c){return f.call(this,n,t,c&&c.coin&&c.coin.st===1?cuCoinAt(c,c.coin.den):c);})(cstCoinLeft);
/* a neighbour's note remixed keeps none of its sign or secret */
cstRemix=(f=>function(id){f.apply(this,arguments);const D=CU.d&&CU.d.note;if(D){delete D.sgn;delete D.sct;delete D.scs;cstPaint();}})(cstRemix);
/* the actions of the new tabs */
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-cst]');if(!el||!S.nation||!CST.on)return;const a=el.dataset.cst,v=el.dataset.v,N0=()=>cstNote(),den=()=>cstCur()[1].note.den,cd=()=>cstCur()[1].coin.den;
  const ovSet=(d,f)=>{const D=N0();D.ov=Object.assign({},D.ov);const x=Object.assign({},D.ov[d]);f(x);if(Object.keys(x).length)D.ov[d]=x;else delete D.ov[d];if(!Object.keys(D.ov).length)delete D.ov;};
  switch(a){
    case 'serpor':case 'serbk':{const k=a==='serpor'?'por':'bk',d=den();cstDo(`${k==='por'?'Subject':'Back'} of the ${d}`,()=>ovSet(d,x=>{if(v)x[k]=v;else delete x[k];}));cstPaint();break;}
    case 'ser0':{const d=den();cstDo(`Series subject for the ${d}`,()=>ovSet(d,x=>{delete x.por;delete x.bk;}));cstPaint();break;}
    case 'serplan':{const mine=czMine();cstDo('A subject for each value',()=>CU_DENOMS.forEach((d,i)=>ovSet(d,x=>{let p=CU_SER_PLAN.por[i];const u=CU_LOCK.por[p];if(u&&!mine.has(u))p='leader';x.por=p;x.bk=CU_SER_PLAN.bk[i];})));cstPaint();break;}
    case 'serone':cstDo('One subject on every value',()=>CU_DENOMS.forEach(d=>ovSet(d,x=>{delete x.por;delete x.bk;})));cstPaint();break;
    case 'sgc':CST_SG.c=v==='s'?'s':'c';CST_SG.dot=false;if(CST_SG.cur>=0){const m=cstSgnModel();if(m.st[CST_SG.cur]){m.st[CST_SG.cur].c=CST_SG.c;cstSgnPut(m,'Sign: '+(v==='s'?'straight':'curved'));}}cstPaint();break;
    case 'sgw':CST_SG.w=['1','2','3'].includes(v)?v:'2';if(CST_SG.cur>=0){const m=cstSgnModel();if(m.st[CST_SG.cur]){m.st[CST_SG.cur].w=CST_SG.w;cstSgnPut(m,'Sign: weight');}}cstPaint();break;
    case 'sgdot':CST_SG.dot=!CST_SG.dot;CST_SG.cur=-1;CST_SG.pend=null;cstPaint();break;
    case 'sgfine':CST_SG.fine=!CST_SG.fine;cstPaint();break;
    case 'sgend':CST_SG.cur=-1;CST_SG.pend=null;cstPaint();break;
    case 'sgpop':{const m=cstSgnModel();if(m.st.length){m.st.pop();CST_SG.cur=-1;cstSgnPut(m,'Sign: took away a stroke');}else if(m.dt.length){m.dt.pop();cstSgnPut(m,'Sign: took away a dot');}cstPaint();break;}
    case 'sgclr':CST_SG.cur=-1;CST_SG.pend=null;cstDo('Sign: cleared',()=>{delete N0().sgn;});cstPaint();break;
    case 'sgtpl':{const T=CU_SGN_TPL[+v];if(T){CST_SG.cur=-1;CST_SG.pend=null;cstSgnPut(clone(T[1]),'Sign: '+T[0]);cstPaint();}break;}
    case 'pbc':cstDo('Bond coupons',()=>{const D=N0();if(v)D.pbc=+v;else delete D.pbc;});cstPaint();break;
    case 'olp':case 'ols':case 'olst':{const f={olp:['lp','lp-cu','lp-plain','letter paper'],ols:['ls','ls-cu','','wax seal'],olst:['st','s-cu','s-senate','decree stamp']}[a];
      let was='';try{was=cz(S.nation)[f[0]];}catch(err){}const on=was!==f[1];czSave(o=>{o[f[0]]=on?f[1]:f[2];},'your '+f[3]);
      toast(on?`Your ${f[3]} now takes the note’s look.`:`Your ${f[3]} is back to the usual one.`);cstPaint();break;}
    case 'cset':cstDo(v==='1'?'Coin set':'One metal for all',()=>{CU.d.coin=CU.d.coin||{};if(v==='1')CU.d.coin.st=1;else delete CU.d.coin.st;});cstPaint();break;
    case 'ctb':cstDo('The 50',()=>{CU.d.coin=CU.d.coin||{};if(v==='0')CU.d.coin.tb=0;else delete CU.d.coin.tb;});cstPaint();break;
    case 'cshape':{const d=cd();cstDo(`Shape of the ${d}`,()=>{const K=CU.d.coin=CU.d.coin||{};K.cv=Object.assign({},K.cv);if(v)K.cv[d]=v;else delete K.cv[d];if(!Object.keys(K.cv).length)delete K.cv;});cstPaint();break;}
  }
});

/* ── the bank's other paper: cheques, bonds and lottery tickets, in the note's colours, engraving, type and sign ── */
function cuPapTok(n,c){const N=c.note,base=CU_DENOMS.includes(N.den)?N.den:100,T=cuTok(n,c,base,base);return Object.assign({},T,{N,paper:cuMix(T.c1,'#FFFFFF',.88),deep:cuMix(T.c2,'#000000',.3),hi:cuLegible(T.c2)});}
function cuPapPat(n,c,id,ink,w,h,op){
  const N=c.note;let p='';try{p=N.pat==='seeded'&&Array.isArray(N.gp)?`<g id="${id}">${cuGuillocheP(String(n.seed||n.name||''),160,80,150,ink,N.gp)}</g>`:cuPattern(N.pat,id,ink,n);}catch(e){p='';}
  if(!p)return {d:'',u:''};return /^<pattern/.test(p)?{d:p,u:`<rect width="${w}" height="${h}" fill="url(#${id})" opacity="${op}"/>`}:{d:p,u:`<use href="#${id}" transform="scale(${cuR2(w/320)} ${cuR2(h/160)})" opacity="${op}"/>`};
}
const cuPapSign=(c,x,y,h,ink,F)=>{const g=cuSgnOf(c);return g?cuSgnAt(g,x,y,h,ink):`<text x="${x}" y="${cuR2(y+h*.36)}" text-anchor="middle" font-family="${F.d}" font-weight="700" font-size="${h}" fill="${ink}">${esc(c.sy||'¤')}</text>`;};
const cuPapDate=t=>new Date(t||Date.now()).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
/* a cheque, 340 × 140: o.to the payee, o.amt a sum, o.t its date */
function cuChqSVG(n,c,o){
  o=o||{};const id='cuq'+(++cuSeq),T=cuPapTok(n,c),N=T.N,F=T.F,mod=N.pcs==='m',W=340,H=140,P=cuPapPat(n,c,id+'p',T.soft,W,H,.22),x0=mod?78:16;
  const bank=('Bank of '+(n.name||'')).toUpperCase(),amt=Number.isFinite(o.amt)?cuAmt(o.amt,c,0):'',lead=String(n.ruler||n.leader||'').slice(0,28);
  const serial=String(hash(String(n.seed||n.name||'')+':chq:'+(o.t||0))%1e6).padStart(6,'0'),acct=String(hash(String(n.seed||n.name||'')+':acct')%1e8).padStart(8,'0');
  const words=Number.isFinite(o.amt)?cuChqWords(o.amt)+' '+(o.amt===1?String(c.nm).split(' ').pop():String(c.pl).split(' ').pop()).toLowerCase():'';
  return `<svg class="cu-chq${o.cls?' '+o.cls:''}" viewBox="0 0 ${W} ${H}" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}><defs>${P.d}<clipPath id="${id}c"><rect width="${W}" height="${H}" rx="5"/></clipPath></defs>
    <g clip-path="url(#${id}c)"><rect width="${W}" height="${H}" fill="${T.paper}"/>${P.u}${mod?`<rect width="64" height="${H}" fill="${T.c1}"/>${cuPapSign(c,32,58,40,T.ink,F)}<text x="32" y="${H-14}" text-anchor="middle" font-family="${F.t}" font-size="7" letter-spacing="1" fill="${T.ink}">${esc(c.cd)}</text>`:`<rect x="0" y="0" width="${W}" height="6" fill="${T.c1}"/>`}</g>
    <rect x=".5" y=".5" width="${W-1}" height="${H-1}" rx="5" fill="none" stroke="${T.rule}"/>
    <text x="${x0}" y="24" font-family="${F.t}" font-weight="700" font-size="11" letter-spacing="1.2" fill="${T.deep}">${esc(bank.slice(0,30))}</text>
    <text x="${x0}" y="35" font-family="${F.t}" font-size="7" fill="${T.deep}" opacity=".8">${esc(String(n.capital||n.name||'').slice(0,28))} branch</text>
    <text x="${W-16}" y="24" text-anchor="end" font-family="${F.t}" font-size="7.5" fill="${T.deep}">${esc(cuPapDate(o.t))}</text>
    <text x="${x0}" y="62" font-family="${F.t}" font-size="7.5" fill="${T.deep}">PAY</text><text x="${x0+26}" y="61" font-family="${F.s}" font-size="14" fill="#1b2422">${esc(String(o.to||'').slice(0,34))}</text><path d="M${x0+24} 64.5H${W-96}" stroke="${T.rule}" stroke-width=".6"/>
    <text x="${x0}" y="84" font-family="${F.t}" font-size="7.5" fill="${T.deep}">THE SUM OF</text><text x="${x0+50}" y="83" font-family="${F.s}" font-size="12" fill="#1b2422">${esc(words.slice(0,40))}</text><path d="M${x0+48} 86.5H${W-96}" stroke="${T.rule}" stroke-width=".6"/>
    <rect x="${W-88}" y="50" width="72" height="24" rx="3" fill="#fff" stroke="${T.rule}"/>${cuPapSign(c,W-76,62,13,T.deep,F)}<text x="${W-22}" y="66" text-anchor="end" font-family="${F.m}" font-size="11" fill="#1b2422">${esc(amt.replace(c.sy||'¤','').trim())}</text>
    <text x="${W-16}" y="108" text-anchor="end" font-family="${F.s}" font-size="14" fill="#23315a">${esc(lead)}</text><path d="M${W-128} 112.5H${W-16}" stroke="${T.rule}" stroke-width=".6"/><text x="${W-16}" y="121" text-anchor="end" font-family="${F.t}" font-size="6" fill="${T.deep}">FOR THE ${esc(bank.slice(0,30))}</text>
    <text x="${x0}" y="${H-10}" font-family="${F.m}" font-size="8" letter-spacing="1.5" fill="#2a2f2e">⑈${serial}⑈ ${acct.slice(0,4)}:${acct.slice(4)}⑆ ${esc(c.cd)}</text></svg>`;
}
/* a sum in words, as a cheque writes it (to a million) */
function cuChqWords(v){
  v=Math.max(0,Math.floor(+v||0));const A=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'],B=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  const h=x=>x<20?A[x]:x<100?B[Math.floor(x/10)]+(x%10?'-'+A[x%10]:''):A[Math.floor(x/100)]+' hundred'+(x%100?' and '+h(x%100):'');
  if(v>=1e6)return v.toLocaleString('en-US');const s=v>=1000?h(Math.floor(v/1000))+' thousand'+(v%1000?(v%1000<100?' and ':' ')+h(v%1000):''):h(v);return s.charAt(0).toUpperCase()+s.slice(1);
}
/* a treasury bond, 240 × 320: o.q what was lent, o.to to whom, o.t when; coupons along its foot (note.pbc) */
function cuBondSVG(n,c,o){
  o=o||{};const id='cuo'+(++cuSeq),T=cuPapTok(n,c),N=T.N,F=T.F,W=240,H=320,P=cuPapPat(n,c,id+'p',T.soft,W,H,.18),k=N.pbc||6,yr=new Date(o.t||Date.now()).getUTCFullYear(),cols=k/2;
  const name=String(n.name||'').toUpperCase(),arms=(()=>{try{const a=cuArmsOf(n);return a?cuNest(czArmsSVG(a),100,64,40,48):'';}catch(e){return '';}})();
  const cw=(W-40)/cols,coupons=Array.from({length:k},(_,i)=>{const r=Math.floor(i/cols),q=i%cols,x=20+q*cw,y=236+r*36;return `<rect x="${cuR2(x+2)}" y="${y}" width="${cuR2(cw-4)}" height="32" rx="2" fill="${T.paper}" stroke="${T.rule}" stroke-dasharray="2 1.6"/><text x="${cuR2(x+cw/2)}" y="${y+13}" text-anchor="middle" font-family="${F.t}" font-size="6" fill="${T.deep}">COUPON ${i+1}</text><text x="${cuR2(x+cw/2)}" y="${y+25}" text-anchor="middle" font-family="${F.m}" font-size="7" fill="${T.deep}">${yr+i+1}</text>`;}).join('');
  return `<svg class="cu-bond${o.cls?' '+o.cls:''}" viewBox="0 0 ${W} ${H}" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}><defs>${P.d}<clipPath id="${id}c"><rect width="${W}" height="${H}" rx="4"/></clipPath></defs>
    <g clip-path="url(#${id}c)"><rect width="${W}" height="${H}" fill="${T.paper}"/>${P.u}<rect width="${W}" height="18" fill="${T.c1}"/></g>
    <rect x="6" y="24" width="${W-12}" height="${H-30}" fill="none" stroke="${T.rule}" stroke-width="1.4"/><rect x="10" y="28" width="${W-20}" height="${H-38}" fill="none" stroke="${T.rule}" stroke-width=".5" stroke-dasharray="1 1.5"/>
    <text x="${W/2}" y="13" text-anchor="middle" font-family="${F.t}" font-size="7" letter-spacing="1.6" fill="${T.ink}">${esc(c.cd)} · ${esc(c.nm.toUpperCase().slice(0,30))}</text>
    <text x="${W/2}" y="48" text-anchor="middle" font-family="${F.t}" font-weight="700" font-size="15" letter-spacing="1.5" fill="${T.deep}">TREASURY BOND</text>
    <text x="${W/2}" y="59" text-anchor="middle" font-family="${F.t}" font-size="6.5" letter-spacing="1" fill="${T.deep}">THE TREASURY OF ${esc(name.slice(0,30))}</text>
    ${arms||cuPapSign(c,W/2,88,30,T.deep,F)}
    <text x="${W/2}" y="134" text-anchor="middle" font-family="${F.d}" font-style="italic" font-size="8" fill="#2a2f2e">acknowledges, with thanks, the sum of</text>
    <text x="${W/2}" y="156" text-anchor="middle" font-family="${F.d}" font-weight="700" font-size="18" fill="${T.deep}">${esc(String(o.q||'').slice(0,24))}</text>
    <text x="${W/2}" y="174" text-anchor="middle" font-family="${F.d}" font-style="italic" font-size="8" fill="#2a2f2e">given to ${esc(String(o.to||'').slice(0,34))}</text>
    <text x="${W/2}" y="188" text-anchor="middle" font-family="${F.t}" font-size="6.5" fill="${T.deep}">${esc(cuPapDate(o.t).toUpperCase())}</text>
    ${cuPapSign(c,34,206,16,T.c2,F)}<text x="${W-24}" y="210" text-anchor="end" font-family="${F.s}" font-size="12" fill="#23315a">${esc(String(n.ruler||n.leader||'').slice(0,24))}</text><path d="M${W-110} 214.5H${W-24}" stroke="${T.rule}" stroke-width=".5"/>
    <path d="M14 230.5H${W-14}" stroke="${T.rule}" stroke-dasharray="3 2"/>${coupons}
    <text x="14" y="${H-3}" font-family="${F.m}" font-size="5.5" fill="${T.deep}">№ ${String(hash(String(n.seed||n.name||'')+':bond:'+(o.no||o.t||0))%1e7).padStart(7,'0')}</text></svg>`;
}
/* a lottery ticket, 240 × 112: a panel to scratch (o.open shows o.prize), or six numbers (note.ptk 'n') */
function cuTktSVG(n,c,o){
  o=o||{};const id='cut'+(++cuSeq),T=cuPapTok(n,c),N=T.N,F=T.F,W=240,H=112,P=cuPapPat(n,c,id+'p',T.soft,W,H,.25),r=rng(hash(String(n.seed||n.name||'')+':tkt:'+(o.seed||''))),nums=N.ptk==='n';
  const balls=[];while(balls.length<6){const v=1+Math.floor(r()*49);if(!balls.includes(v))balls.push(v);}balls.sort((a,b)=>a-b);
  const panel=nums?`${balls.map((v,i)=>`<circle cx="${92+i*23}" cy="56" r="9.5" fill="#fff" stroke="${T.c2}" stroke-width="1.4"/><text x="${92+i*23}" y="59.5" text-anchor="middle" font-family="${F.m}" font-weight="700" font-size="9" fill="${T.deep}">${v}</text>`).join('')}<text x="${149}" y="${o.open?84:82}" text-anchor="middle" font-family="${F.t}" font-size="${o.open?10:7}" font-weight="700" fill="${T.deep}">${o.open?esc(o.prize||''):'CHECK YOUR NUMBERS'}</text>`
    :o.open?`<rect x="80" y="34" width="138" height="52" rx="5" fill="#fffdf4" stroke="${T.rule}"/><text x="149" y="56" text-anchor="middle" font-family="${F.t}" font-size="7" letter-spacing="1" fill="${T.deep}">YOU WIN</text><text x="149" y="74" text-anchor="middle" font-family="${F.d}" font-weight="700" font-size="14" fill="${T.deep}">${esc(o.prize||'')}</text>`
    :`<defs><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dde0"/><stop offset=".5" stop-color="#b3b9bd"/><stop offset="1" stop-color="#e4e7e9"/></linearGradient></defs><rect x="80" y="34" width="138" height="52" rx="5" fill="url(#${id}s)" stroke="#9aa1a5"/><text x="149" y="64" text-anchor="middle" font-family="${F.t}" font-size="8" letter-spacing="2" fill="#5b6266">SCRATCH HERE</text>`;
  return `<svg class="cu-tkt${o.cls?' '+o.cls:''}" viewBox="0 0 ${W} ${H}" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}><defs>${P.d}<clipPath id="${id}c"><path d="M6 0H${W-6}A6 6 0 0 0 ${W} 6V${H/2-5}A5 5 0 0 0 ${W} ${H/2+5}V${H-6}A6 6 0 0 0 ${W-6} ${H}H6A6 6 0 0 0 0 ${H-6}V${H/2+5}A5 5 0 0 0 0 ${H/2-5}V6A6 6 0 0 0 6 0Z"/></clipPath></defs>
    <g clip-path="url(#${id}c)"><rect width="${W}" height="${H}" fill="${T.paper}"/>${P.u}<rect width="${W}" height="22" fill="${T.hi.c1}"/><circle cx="38" cy="62" r="25" fill="${T.c1}"/>${cuPapSign(c,38,62,26,T.ink,F)}</g>
    <text x="${W/2}" y="15" text-anchor="middle" font-family="${F.t}" font-weight="700" font-size="9" letter-spacing="2" fill="${T.hi.ink}">NATIONAL LOTTERY OF ${esc(String(n.name||'').toUpperCase().slice(0,22))}</text>
    ${panel}<text x="12" y="${H-8}" font-family="${F.m}" font-size="6" fill="${T.deep}">DRAWN ${esc(cuPapDate(o.t).toUpperCase())}</text><text x="${W-12}" y="${H-8}" text-anchor="end" font-family="${F.m}" font-size="6" fill="${T.deep}">№ ${String(hash(String(n.seed||n.name||'')+':tk:'+(o.seed||''))%1e8).padStart(8,'0')}</text></svg>`;
}
/* a cheque is one of the gifts a nation can send */
GF_KINDS.chq=['A cheque','a cheque on the Bank of {N}'];
gfArt=(f=>function(k,n){if(k!=='chq')return f.apply(this,arguments);try{return `<span class="gf-art gf-chq">${cuChqSVG(n,cuOf(n),{to:'The bearer',amt:100,t:Date.now()})}</span>`;}catch(e){return f.call(this,'card',n);}})(gfArt);

/* ── one look: the nation's letter paper, wax seal and decree stamp in the note's colours, type and sign ── */
Object.assign(UNLOCKS,{'lp-cu':{k:'paper',n:'Banknote Paper',src:'free'},'ls-cu':{k:'seal',n:'Bank Wax',src:'free'},'s-cu':{k:'stamp',n:'Bank Stamp',src:'free'}});
const CU_LP=new Map();
function cuLpKey(n){
  if(!n)return '';let c,T,F;try{c=cuOf(n);T=cuTok(n,c,c.note.den,c.note.den);F=cuFonts(cuEraOf(n,c.note.era),c.note.tp);}catch(e){return '';}
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
  const v={bg:cuMix(T.c1,'#FFFFFF',.9),ink:'#1d2321',bd:cuMix(T.c2,'#FFFFFF',.3),acc:cuMix(T.c2,'#000000',.15),pat:`repeating-radial-gradient(circle at 0 0,rgba(${rgb(T.c1)},.08) 0 1px,transparent 1px 7px),repeating-radial-gradient(circle at 100% 100%,rgba(${rgb(T.c2)},.07) 0 1px,transparent 1px 9px)`,ff:F.t,g:c.sy||'¤'};
  const key='lp-cu-'+hash(JSON.stringify(v)).toString(36);
  if(!CU_LP.has(key)){CU_LP.set(key,v);try{let st=document.getElementById('cu-lp-css');if(!st){st=document.createElement('style');st.id='cu-lp-css';document.head.appendChild(st);}st.textContent+=`.${key}{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ff:${v.ff}}\n`;}catch(e){}}
  return key;
}
lpClass=(f=>function(id){if(id==='lp-cu')id=cuLpKey(S.nation);return /^lp-cu-/.test(id||'')?id+' lpx':f.apply(this,arguments);})(lpClass);
lpGlyph=(f=>function(id){if(id==='lp-cu')id=cuLpKey(S.nation);const v=CU_LP.get(id);return v?` data-g="${esc(v.g)}"`:f.apply(this,arguments);})(lpGlyph);
dmPaper=(f=>function(id){const P=f.apply(this,arguments);if(P&&P.lp==='lp-cu'){const x=dmFind(id);P.lp=x&&x.n?cuLpKey(x.n):'';}return P;})(dmPaper);
dmWaxN=(f=>function(n,ls){
  if(ls!=='ls-cu'||!n)return f.apply(this,arguments);let c,T;try{c=cuOf(n);T=cuTok(n,c,c.note.den,c.note.den);}catch(e){return f.apply(this,arguments);}const g=cuSgnOf(c);
  return `<span class="dm-wax ls-cu" style="--cuw1:${cuMix(T.c1,'#FFFFFF',.12)};--cuw2:${cuMix(T.c1,'#000000',.45)}" aria-hidden="true">${g?cuSgnSVG(g,{h:18,ink:'#FBF4E2'}):`<i>${esc(c.sy||'¤')}</i>`}</span>`;
})(dmWaxN);
czStampArt=(f=>function(s,n){
  if(s!=='s-cu')return f.apply(this,arguments);n=n||S.nation;if(!n)return f.call(this,'s-senate',n);let c,T,F;try{c=cuOf(n);T=cuTok(n,c,c.note.den,c.note.den);F=cuFonts(cuEraOf(n,c.note.era),c.note.tp);}catch(e){return f.call(this,'s-senate',n);}const g=cuSgnOf(c);
  return `<span class="cz-enx cz-enx-cu" style="--cu1:${T.c1};--cu2:${cuMix(T.c2,'#000000',.2)};font-family:${F.t}">${g?cuSgnSVG(g,{h:22}):`<b>${esc(c.sy||'¤')}</b>`}<span>Enacted</span><small>${esc(('Bank of '+(n.name||'')).toUpperCase().slice(0,28))}</small></span>`;
})(czStampArt);

/* ── the museum: the Currency Gallery (every currency of the region) and the Banknote Album ── */
MU_HALLS.splice(MU_HALLS.length-1,0,['money','Currency gallery'],['album','Banknote album']);
Object.assign(MU_NO,{money:'XVI',album:'XVII'});Object.assign(MU_HALL_NM,{money:'The Currency Gallery',album:'The Banknote Album'});
Object.assign(MU_WALL,{money:'Every currency of the region, as it is printed and struck today.',album:'A banknote from every nation this one has traded with, sent a gift to, visited or opened an embassy with.'});
museumView=(f=>function(now){
  const h=S.muHall;if(h!=='money'&&h!=='album')return f.apply(this,arguments);const x=muTarget();if(!x)return f.apply(this,arguments);
  const html=f.apply(this,arguments),vis=!!(S.museumFor&&S.museumFor!==myId());now=now||Date.now();
  let body;try{body=h==='money'?cuGalHTML(x,now,vis):cuAlbHTML(x,now,vis);}catch(e){body=muEmpty('This hall is closed for cleaning',esc(e.message));}
  return html.replace(/(<div class="mu-hall" data-hall="[a-z]+">(?:<p class="mu-wall">[\s\S]*?<\/p>)?)[\s\S]*?(<\/div>\s*<nav class="mu-walk")/,(m0,a,b)=>a+body+b);
})(museumView);
const CU_GAL_N=12,CU_FAMS={red:'Reds',gold:'Golds and browns',green:'Greens',blue:'Blues',purple:'Purples',grey:'Greys'};
function cuHueFam(hex){
  const h=cuHex(hex)||'#808080',[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2;
  if(d<.1||l<.1||l>.93)return 'grey';let u=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;u*=60;return u<18||u>=330?'red':u<68?'gold':u<165?'green':u<255?'blue':'purple';
}
/* every nation of the region with its currency: players' and computer nations', the hidden left out */
function cuGalRows(){
  let L=[];try{const T=territory();L=T&&T.list?T.list.filter(x=>x&&x.n&&!x.hid&&!x.me):[];}catch(e){L=[];}
  if(S.nation&&!OBS)L=L.concat({id:myId(),n:S.nation,me:true});
  return L.map(x=>{const c=cuOf(x.n);return {x,id:x.me?myId():x.id,c,era:cuEraOf(x.n,c.note.era),fam:cuHueFam(c.note.c1),t:+x.n.cuI||0};});
}
function cuGalHTML(x,now,vis){
  const U=S.cuGal=Object.assign({who:'',era:'',fam:'',sort:'name',k:CU_GAL_N},S.cuGal||{}),all=cuGalRows(),votes={},alb=cuAlbOf(S.nation);
  try{for(const r of cstTally(cstMonth(0)))votes[r.x.id]=r.v;}catch(e){}
  let R=all.slice();if(U.who)R=R.filter(r=>U.who==='npc'?!!r.x.npc:!r.x.npc);if(U.era)R=R.filter(r=>r.era===U.era);if(U.fam)R=R.filter(r=>r.fam===U.fam);
  const nm=r=>String(r.x.n.name||'');R.sort(U.sort==='new'?(a,b)=>b.t-a.t||nm(a).localeCompare(nm(b)):U.sort==='votes'?(a,b)=>(votes[b.id]||0)-(votes[a.id]||0)||nm(a).localeCompare(nm(b)):(a,b)=>nm(a).localeCompare(nm(b)));
  const fams={};for(const r of all)fams[r.fam]=(fams[r.fam]||0)+1;const topF=Object.entries(fams).sort((a,b)=>b[1]-a[1])[0],newest=all.filter(r=>r.t>0).sort((a,b)=>b.t-a.t)[0];
  const sel=(k,l,opts)=>`<label class="cug-f"><span class="lbl">${l}</span><select data-cug="${k}">${opts.map(([v,t])=>`<option value="${v}"${U[k]===v?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const cards=R.slice(0,U.k).map(r=>{const c=r.c,own=!!r.x.me,v=votes[r.id]||0;
    return `<li class="cug-c"><button type="button" class="cug-b" data-act="cu-view" data-k="${esc(own?'me':r.x.id)}" aria-label="The ${esc(c.nm)} of ${esc(r.x.n.name)}, up close">${cuNoteSVG(r.x.n,c,{mini:1,cls:'cug-note',hz:1})}<span class="cug-coin">${cuCoinSVG(r.x.n,c,{mini:1})}</span></button>
      <p class="cug-nm"><b>${esc(c.nm)}</b> <span class="cu-code">${esc(c.cd)}</span>${cuSgnBeside(c)}</p><p class="hint">${own?'Your own':esc(r.x.n.name)} · ${esc(CU_ERAS[r.era]||'')}${v?` · ${v} vote${v===1?'':'s'} this month`:''}${!own&&alb[r.x.id]?' · <span class="cug-in">in your album</span>':''}</p></li>`;}).join('');
  return `${muFigs([['Currencies',String(all.length)],['Eras in use',String(new Set(all.map(r=>r.era)).size)],['Most common colour',topF?esc(CU_FAMS[topF[0]]):'—'],['Newest series',newest?esc(newest.c.nm):'—']])}
  <div class="cug-bar">${sel('who','Whose',[['','Every nation'],['pl','Players’ nations'],['npc','Computer nations']])}${sel('era','Era',[['','Any era']].concat(Object.entries(CU_ERAS)))}${sel('fam','Colour',[['','Any colour']].concat(Object.entries(CU_FAMS)))}${sel('sort','Order',[['name','By name'],['new','Newest series first'],['votes','Most votes this month']])}</div>
  ${R.length?`<ul class="cug-g">${cards}</ul>${R.length>U.k?`<p class="cug-more"><button type="button" class="btn ghost" data-act="cug-more">Show ${Math.min(CU_GAL_N,R.length-U.k)} more of ${R.length-U.k}</button></p>`:''}`:muEmpty('No currency matches','Choose another era or colour.')}
  <p class="hint">Open a note to see it up close, front and back, with its coins. Under the UV lamp some hide a secret.</p>
  ${cuBondsHTML(x.n)}`;
}
/* the museum's nation's gifts to alliance treasuries, printed as its bonds */
function cuBondsHTML(n){
  const L=(Array.isArray(n.alp)?n.alp:[]).slice(-4).reverse();if(!L.length)return '';const c=cuOf(n);
  const alName=id=>{try{const A=politics().al.get(id);return A?(A.name||A.n||'an alliance'):'an alliance';}catch(e){return 'an alliance';}};
  return `<section class="section mu-sec"><h2 class="h2">Treasury bonds</h2><p class="hint">Every gift to an alliance’s treasury is printed as a bond of the ${esc(c.nm)}; the latest ${L.length===1?'one is':L.length+' are'} here.</p>
    <ul class="cug-bonds">${L.map(p=>`<li>${cuBondSVG(n,c,{q:`${p.q} ${resName(p.k)}`,to:alName(p.a),t:p.t,no:p.t,label:`A bond for ${p.q} ${resName(p.k)} given to ${alName(p.a)}`})}</li>`).join('')}</ul></section>`;
}
document.addEventListener('change',e=>{const s=e.target&&e.target.closest&&e.target.closest('[data-cug]');if(!s)return;S.cuGal=Object.assign({},S.cuGal,{[s.dataset.cug]:s.value,k:CU_GAL_N});render();});
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-act="cug-more"]');if(!b)return;S.cuGal=Object.assign({},S.cuGal);S.cuGal.k=(S.cuGal.k||CU_GAL_N)+CU_GAL_N;render();});
/* the album: n.cuA {id: [first collected, how, name]}; filled at every save from the nation's trades, gifts, visits and embassies */
const CU_ALB_HOW={t:'by trade',g:'with a gift',v:'on a visit',e:'through an embassy'},CU_ALB_MAX=300,CU_ALB_ALL=8;
function cuAlbOf(n){const a=n&&n.cuA;return a&&typeof a==='object'&&!Array.isArray(a)?a:{};}
function cuAlbFrom(n){
  const out=[],add=(id,how)=>{if(typeof id==='string'&&id&&id.length<=200)out.push([id,how]);},arr=v=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  for(const d of arr(n.deals))if(d)add(d.w,'t');
  for(const g of arr(n.gft))if(g)add(g.to,'g');
  for(const g of arr(n.gfr))if(g)add(g.f,'g');
  for(const [id,m] of Object.entries(obj(n.ems)))if(m&&typeof m==='object'&&(+m.l||0)>=1)add(id,'e');
  for(const id of Object.keys(obj(n.pp&&n.pp.v)))add(id,'v');
  return out;
}
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc||OBS)return [];now=now||Date.now();const me=myId(),A=Object.assign({},cuAlbOf(n));let k=0,reg=null;
  /* the region's nations looked up once a save (a passport's stamps from other regions are never collected) */
  const find=id=>{if(!reg){reg=new Map();try{for(const x of allNations())if(x&&x.id&&!reg.has(x.id))reg.set(x.id,x);}catch(e){}}return reg.get(id);};
  for(const [id,how] of cuAlbFrom(n)){if(id===me||A[id])continue;const x=find(id);if(!x||x.me||!x.n)continue;A[id]=[now,how,String(x.n.name||'').slice(0,60)];k++;}
  if(k){const ids=Object.keys(A);if(ids.length>CU_ALB_MAX)ids.sort((a,b)=>A[a][0]-A[b][0]).slice(0,ids.length-CU_ALB_MAX).forEach(id=>delete A[id]);n.cuA=A;}
  if(k&&!tallyOf(n,'cuall')){const R=cuGalRows().filter(r=>!r.x.me);if(R.length>=CU_ALB_ALL&&R.every(r=>A[r.id]))gbBump(n,'cuall',1,now);}
  return [];
});
function cuAlbHTML(x,now,vis){
  const n=x.n,A=cuAlbOf(n),owner=vis?x.id:myId(),R=cuGalRows().filter(r=>r.id!==owner),by=new Map(R.map(r=>[r.id,r]));
  const ids=Object.keys(A).sort((a,b)=>A[a][0]-A[b][0]),inReg=ids.filter(id=>by.has(id)).length,last=ids[ids.length-1];
  const pocket=(id,have)=>{const r=by.get(id),e=A[id],name=r?r.x.n.name:(e&&e[2])||'A nation no longer in the region';
    const art=have&&r?`<button type="button" class="cua-b" data-act="cu-view" data-k="${esc(r.x.me?'me':r.x.id)}" aria-label="The ${esc(r.c.nm)} of ${esc(name)}, up close">${cuNoteSVG(r.x.n,r.c,{mini:1,cls:'cua-note',hz:1})}</button>`:`<span class="cua-ghost${have?' gone':''}" aria-hidden="true"></span>`;
    return `<li class="cua-p${have?'':' cua-none'}">${art}<span class="cua-l"><b>${esc(name)}</b><span class="hint">${have?`${esc(CU_ALB_HOW[e[1]]||'')}, ${esc(fmtDate(e[0]))}${r?'':' · withdrawn'}`:'Not collected yet'}</span></span></li>`;};
  const missing=vis?[]:R.filter(r=>!A[r.id]).sort((a,b)=>String(a.x.n.name).localeCompare(String(b.x.n.name)));
  return `${muFigs([['Notes in the album',String(ids.length)],[`From ${esc(REGION)}`,`${inReg} of ${R.length}`],['Latest',last?esc((by.get(last)&&by.get(last).x.n.name)||A[last][2]||'—'):'—']])}
  ${vis?'':`<p class="hint">A note goes into the album the first time ${esc(n.name)} trades with another nation, sends it a gift or answers one, opens its page, or opens an embassy there.${R.length>=CU_ALB_ALL?` The banknote of every nation of the region makes a complete set.`:''}</p>`}
  ${ids.length||missing.length?`<ul class="cua-g">${ids.map(id=>pocket(id,true)).join('')}${missing.map(r=>pocket(r.id,false)).join('')}</ul>`:muEmpty('The album is empty',vis?'This nation has collected no banknotes yet.':'Trade, send a gift, visit a nation or open an embassy to collect its banknote.')}`;
}

/* ── Spot the forgery (the Dispatch's features): every reader's own puzzle each day, from their own seed. Customs
   seized three notes of one nation of the region; one of them is forged, and one detail of its design is wrong. One
   guess a day; a right one pays half a day of one material's income (at least CU_FG_BASE), so the drop grows with the
   nation, paid by the commit hook (n._cuFg) and shown on a lottery ticket of the reader's own currency ── */
const CU_FG_BASE={food:30,timber:25,iron:15,oil:15,goods:15},CU_FG_RES=['timber','iron','oil','goods','food'],CU_FG_SHARE=.5,CU_FG_KEEP=30;
const CU_FG_PATS=['guilloche','waves','lattice','laurel','sunburst'],CU_FG_PORS=['leader','capital','animal','mountains','harbour'];
/* how far apart two colours look (CIELAB): an eye sees a difference from about 2 with the two side by side; on two
   small notes it takes more. CU_FG_SEE is the least a forger's colour may be off: the ground of the note (c1), and the
   second colour (c2), which is only a strip and thin lines */
const CU_FG_SEE={c1:16,c2:26};
function cuFgFar(a,b){
  const L=h=>{const [r,g,u]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,
    x=f((.4124*r+.3576*g+.1805*u)/.9505),y=f(.2126*r+.7152*g+.0722*u),z=f((.0193*r+.1192*g+.9505*u)/1.089);return [116*y-16,500*(x-y),200*(y-z)];};
  const p=L(a),q=L(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
}
/* is a layer of the note printed so that a change in it can be seen (the designer may have faded it, or left it to UV
   light); for a colour, also in its own ink and not in foil or metal */
const cuFgOn=(N,y,col)=>{const a=N.lop&&N.lop[y]!=null?+N.lop[y]:1,f=N.fx&&N.fx[y];return a>=.4&&f!=='uv'&&!(col&&['foil','silver','bronze','copper','holo'].includes(f));};
/* where the second colour is printed: on a plain security strip, and as the line round the note and its picture. An Art
   Deco note draws that line in gold; a Futurist one draws it in cyan and turns the strip towards cyan too */
const cuFgC2=(N,n)=>{const e=cuEraOf(n,N.era);return {strip:e!=='future'&&N.strip===1&&cuFgOn(N,'security',1),line:e!=='future'&&e!=='deco'&&cuFgOn(N,'frame',1)};};
/* the forger's ink for a note's main (k 'c1') or second ('c2') colour: the genuine one turned round the colour wheel.
   Black, white, the greys and the colours close to them have next to no hue to turn (cuDenInk keeps a grey grey), so
   where the turned colour would not show on the printed note the forger mixes in a classic banknote ink instead, as
   much as it takes to see it */
function cuFgInk(N,n,c,k,r){
  const own=N.ov&&N.ov[N.den],h=cuHex(own&&own[k])||cuHex(N[k])||(k==='c1'?'#1D6A5C':'#6A3DB3'),P=cuFgC2(N,n);
  const put=v=>{const o={[k]:v};if(own&&own[k])o.ov=Object.assign({},N.ov,{[N.den]:Object.assign({},own,{[k]:v})});return o;};
  const tok=o=>cuTok(n,Object.assign({},c,{note:Object.assign({},N,o)}),N.den,N.den),T=tok({});
  const far=v=>{const t=tok(put(v));return k==='c1'?cuFgFar(T.c1,t.c1):Math.max(P.line?cuFgFar(T.rule,t.rule):0,P.strip?.6*cuFgFar(T.c2,t.c2):0);};
  const see=CU_FG_SEE[k];let best=cuDenInk(h,k==='c1'?20:50,10),d=far(best);const inks=Object.keys(CU_SWATCH),i0=Math.floor(r()*inks.length);
  for(let i=0;d<see&&i<inks.length;i++)for(let t=.1;d<see&&t<=1;t+=.05){const v=cuMix(h,inks[(i0+i)%inks.length],t),e=far(v);if(e>d){best=v;d=e;}}
  return put(cuHex(best));
}
/* what a forger gets wrong: k the detail, l its words, y the layer it is printed in, col a detail that is told by its
   colour alone, line one drawn in the colour of the note's line, ok whether a note has it, fx the forged design */
const CU_FG_DIFF=[
  {k:'c2',l:'the second colour',col:1,ok:(N,n)=>{const P=cuFgC2(N,n);return P.strip||P.line;},fx:(N,r,n,c)=>cuFgInk(N,n,c,'c2',r)},
  {k:'c1',l:'the main colour',y:'paper',col:1,fx:(N,r,n,c)=>cuFgInk(N,n,c,'c1',r)},
  {k:'fl',l:'the side the flag is printed on',ok:N=>N.fl!=='n'&&N.lay!=='minimal',fx:N=>({fl:N.fl==='r'?'l':'r'})},
  {k:'ros',l:'the corner ornaments',y:'frame',line:1,ok:N=>N.lay!=='minimal',fx:N=>({ros:N.ros?CU_ROS[(CU_ROS.indexOf(N.ros)+2)%CU_ROS.length]:'star'})},
  {k:'strip',l:'the security strip',y:'security',fx:N=>({strip:N.strip?0:1})},
  {k:'pat',l:'the engraving behind the picture',y:'paper',ok:N=>N.lay!=='minimal',fx:(N,r)=>{const L=CU_FG_PATS.filter(p=>p!==N.pat);return {pat:L[Math.floor(r()*L.length)]};}},
  {k:'emb',l:'the emblem',y:'emblem',ok:N=>N.emb!=='none',fx:N=>({emb:N.emb==='arms'?'seal':'arms'})},
  {k:'por',l:'the picture on the front',y:'vignette',ok:(N,n)=>!(N.den===50&&n&&n.cuF),fx:(N,r)=>{const cur=N.ov&&N.ov[N.den]&&N.ov[N.den].por||N.por,L=CU_FG_PORS.filter(p=>p!==cur),o={por:L[Math.floor(r()*L.length)]};if(N.ov&&N.ov[N.den]&&N.ov[N.den].por){o.ov=Object.assign({},N.ov,{[N.den]:Object.assign({},N.ov[N.den])});delete o.ov[N.den].por;}return o;}},
  {k:'bd',l:'the border',y:'frame',line:1,ok:N=>N.lay!=='minimal',fx:N=>N.bd?{bd:undefined}:{bd:'rope'}},
  {k:'cs',l:'the capitals of the lettering',y:'text',fx:N=>({cs:N.cs?undefined:'t'})},
  {k:'ink',l:'the ink of the value',y:'text',col:1,fx:N=>({ink:N.ink?undefined:'gold'})}];
const CU_FG_BY=Object.fromEntries(CU_FG_DIFF.map(d=>[d.k,d]));
const cuFgDay=t=>new Date(t).toISOString().slice(0,10);
/* the nations a puzzle may come from: every other nation of the region, in a fixed order */
function cuFgPool(){const me=myId();let L=[];try{L=allNations().filter(x=>x&&x.n&&!x.me&&x.id!==me&&!x.n.hid);}catch(e){}return L.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
/* the details that can be forged on a note: those it has and shows, and none told by colour alone for a reader who set
   Colour blindness (Settings › Accessibility). The note's line is thin: a border or corners in it show by being lighter
   or darker than the ground, or by a colour far from it, for those who see that */
function cuFgDetails(N,n){
  const cb=typeof axCb==='function'&&axCb(),T=cuTok(n,{note:N},N.den,N.den),faint=cuContrast(T.rule,T.c1)<1.4&&(cb||cuFgFar(T.rule,T.c1)<CU_FG_SEE.c2);
  const L=CU_FG_DIFF.filter(d=>(!d.ok||d.ok(N,n))&&(!d.y||cuFgOn(N,d.y,d.col))&&!(cb&&d.col)&&!(faint&&d.line));return L.length?L:[CU_FG_BY.strip];
}
/* dk: the detail of a puzzle already answered, so its notes stay as they were when the setting or the game changes */
function cuFgPuzzle(now,who,dk){
  const day=cuFgDay(now),r=rng(hash(String(who||myId())+':fg:'+day)),L=cuFgPool();if(!L.length)return null;
  const x=L[Math.floor(r()*L.length)],c=cuOf(x.n),N=c.note,ds=cuFgDetails(N,x.n),d0=ds[Math.floor(r()*ds.length)],d=dk&&CU_FG_BY[dk]||d0,k=Math.floor(r()*3),res=CU_FG_RES[Math.floor(r()*CU_FG_RES.length)];
  const q=Object.assign({},N,d.fx(N,r,x.n,c));for(const f of Object.keys(q))if(q[f]===undefined)delete q[f];
  return {day,x,c,fake:Object.assign({},c,{note:q}),d,k,res};
}
const cuFgAmt=(n,r)=>ddAmt(n,r,CU_FG_BASE[r]||15,CU_FG_SHARE);
function cuFgHist(n){return Array.isArray(n&&n.cuFh)?n.cuFh:[];}
/* days in a row with a forgery spotted, to today (or yesterday, before today's guess) */
function cuFgStreak(n,now){const H=cuFgHist(n),ok=new Set(H.filter(e=>e.ok).map(e=>e.d));let t=now,s=0;if(!ok.has(cuFgDay(t)))t-=DAY;while(ok.has(cuFgDay(t))){s++;t-=DAY;}return s;}
function cuFgNotes(P,mark,pick){
  return `<ol class="fg-pick">${[0,1,2].map(i=>`<li class="${mark&&i===P.k?'fg-fake':''}${mark&&i===pick&&i!==P.k?' fg-wrong':''}">${mark?'':`<button type="button" class="fg-zoom" data-act="fg-zoom" data-i="${i}" aria-label="Look closer at note ${'ABC'[i]}, beside a genuine one">`}<div class="fg-n">${cuNoteSVG(P.x.n,i===P.k?P.fake:P.c,{lite:1,cls:'fg-note',hz:1})}</div>${mark?'':'</button>'}${mark?`<p class="fg-tag">${'ABC'[i]}${i===P.k?': forged':''}</p>`:`<button type="button" class="btn sm" data-act="fg-pick" data-i="${i}">${'ABC'[i]}: this one is forged</button>`}</li>`).join('')}</ol>`;
}
function cuFgBox(now){
  const n=S.nation;if(!n||n.npc||OBS||S.mode==='readonly')return '';now=now||Date.now();const H=cuFgHist(n),done=H.find(e=>e.d===cuFgDay(now)),P=cuFgPuzzle(now,'',done&&done.dk);if(!P)return '';
  const nm=P.x.n.name,c=P.c,st=cuFgStreak(n,now),tot=H.filter(e=>e.ok).length;
  const ref=`<figure class="fg-ref"><div class="fg-n">${cuNoteSVG(P.x.n,c,{lite:1,cls:'fg-note',hz:1})}</div><figcaption>Genuine: a ${c.note.den.toLocaleString('en-US')} from the Bank of ${esc(nm)}</figcaption></figure>`;
  const foot=`<p class="dsp-small">${tot?`Spotted so far: ${tot}${st>1?`, ${st} days in a row`:''}. `:''}A new seizure every day, and every reader has a different one.</p>`;
  if(!done){const amt=cuFgAmt(n,P.res);
    return `<div class="fg-now"><p class="dsp-vh">Seized at the border</p><p>Customs stopped a courier carrying ${esc(c.pl)} of ${esc(nm)}. One of the three notes is forged: one detail of its design is wrong. Which is it?</p>
      ${ref}${cuFgNotes(P,false)}<p class="dsp-small">One guess a day. Spotting it pays ${amt} ${esc(resName(P.res))}, on a lottery ticket of the ${esc(cuOf(n).nm)}; the prize grows with ${esc(n.name)}.</p>${foot}</div>`;}
  const same=done.x===P.x.id&&done.f===P.k,D=CU_FG_BY[done.dk],what=D?D.l:'one detail',open=S.cuFgOpen===P.day;
  const tkt=done.ok&&done.a>0?`<button type="button" class="fg-tkt${open?' open':''}" data-act="fg-scratch"${open?' disabled':''} aria-label="${open?`The ticket pays ${done.a} ${esc(resName(done.r))}`:'Scratch the lottery ticket'}">${cuTktSVG(n,cuOf(n),{seed:P.day,t:now,open,prize:`+${done.a} ${resName(done.r)}`})}</button>${open?`<p class="fg-paid">+${done.a} ${esc(resName(done.r))}, paid into your stocks.</p>`:'<p class="hint">Scratch the ticket to see your prize.</p>'}`:'';
  return `<div class="fg-done"><p class="dsp-vh">${done.ok?'Well spotted':'The forger got away'}</p>
    <p>${done.ok?`Note ${'ABC'[done.f]} was forged: the forger got ${esc(what)} wrong.`:`You chose ${'ABC'[done.p]}, but note ${'ABC'[done.f]} was the forgery: its forger got ${esc(what)} wrong.`}</p>
    ${same?cuFgNotes(P,true,done.p):''}${tkt}${foot}</div>`;
}
function cuFgPaint(){try{if(S.view!=='dispatch')return;const el=document.getElementById('dsp-p-forge');let h='';try{h=cuFgBox(Date.now());}catch(e){}if(el&&h){const hd=el.querySelector('.dsp-sh');el.innerHTML=(hd?hd.outerHTML:'')+h;}else quietRender();}catch(e){}}
function cuFgPick(i){
  const n=S.nation,now=Date.now(),P=cuFgPuzzle(now);if(!n||n.npc||!P||OBS||S.mode==='readonly'||!(i>=0&&i<3))return;if(cuFgHist(n).some(e=>e.d===P.day))return;
  const ok=i===P.k?1:0,a=ok?cuFgAmt(n,P.res):0,m=clone(n);m._cuFg={d:P.day,ok,r:P.res,a,x:P.x.id,f:P.k,p:i,dk:P.d.k};commit(m);S.cuFgOpen='';cuFgPaint();
  toast(ok?`Well spotted: note ${'ABC'[i]} is the forgery. Scratch your lottery ticket for the prize.`:`Not that one: note ${'ABC'[P.k]} was the forgery. Another seizure tomorrow.`);
}
/* a seized note beside a genuine one, at full width (the features column can be narrow) */
function cuFgZoom(i){
  const P=cuFgPuzzle(Date.now());if(!P||!(i>=0&&i<3))return;let d=document.getElementById('fg-view');if(d)d.remove();d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  const done=cuFgHist(S.nation).some(e=>e.d===P.day),L='ABC'[i];d.id='fg-view';d.className='dwb fgv';d.setAttribute('aria-labelledby','fgv-h');
  d.innerHTML=`<div class="dwb-in fgv-in"><p class="eyebrow">Spot the forgery</p><h2 id="fgv-h" tabindex="-1">Note ${L}, beside a genuine one</h2><div class="fgv-g"><figure><figcaption>Genuine, from the Bank of ${esc(P.x.n.name)}</figcaption>${cuNoteSVG(P.x.n,P.c,{lite:1,cls:'fgv-note',hz:1})}</figure><figure><figcaption>Seized: note ${L}</figcaption>${cuNoteSVG(P.x.n,i===P.k?P.fake:P.c,{lite:1,cls:'fgv-note',hz:1})}</figure></div>
    <div class="row fgv-foot">${done?'':`<button type="button" class="btn" data-act="fg-pick" data-i="${i}" data-fgv>Note ${L} is forged</button>`}<button type="button" class="btn ghost" data-fgv-close>Back to the paper</button></div></div>`;
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('[data-fgv-close]')||ev.target.closest('[data-fgv]'))d.close();});
  d.showModal();try{d.querySelector('#fgv-h').focus({preventScroll:true});}catch(e){}
}
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act="fg-pick"],[data-act="fg-scratch"],[data-act="fg-zoom"]');if(!b)return;
  if(b.dataset.act==='fg-pick')cuFgPick(+b.dataset.i);else if(b.dataset.act==='fg-zoom')cuFgZoom(+b.dataset.i);else{S.cuFgOpen=cuFgDay(Date.now());cuFgPaint();}
});
/* the answer is kept once a day (n.cuFh) and a right one paid: never more than a quarter above the nation's own share */
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n)return [];const w=n._cuFg;delete n._cuFg;if(!w||n.npc||typeof w!=='object')return [];now=now||Date.now();
  if(w.d!==cuFgDay(now)&&w.d!==cuFgDay(now-DAY))return [];const H=cuFgHist(n);if(H.some(e=>e.d===w.d))return [];
  const ok=w.ok===1?1:0,r=RES.includes(w.r)?w.r:'',cap=r?Math.round(Math.max(CU_FG_BASE[r]||15,cuFgAmt(n,r)*1.25)):0,a=ok&&r?Math.max(0,Math.min(Math.round(+w.a||0),cap)):0;
  const i3=v=>Number.isInteger(v)&&v>=0&&v<3?v:0;
  n.cuFh=H.concat({d:w.d,ok,r,a,x:typeof w.x==='string'?w.x.slice(0,200):'',f:i3(w.f),p:i3(w.p),dk:CU_FG_BY[w.dk]?w.dk:''}).slice(-CU_FG_KEEP);
  if(ok){gbBump(n,'cufg',1,now);if(a>0){const st=stockNow(n,now);st[r]=stockLimit(n,r,num0(st[r])+a,st[r]);n.stock=roundStock(st);n.stockAt=now;}}
  return [];
});
NORM_HOOKS.push((n,d)=>{
  const okId=v=>typeof v==='string'&&v.length>0&&v.length<=200,tm=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(d&&d.cuA&&typeof d.cuA==='object'&&!Array.isArray(d.cuA)){const q={};for(const [id,e] of Object.entries(d.cuA).slice(0,CU_ALB_MAX))if(okId(id)&&Array.isArray(e)&&tm(e[0])&&CU_ALB_HOW[e[1]])q[id]=[e[0],e[1],typeof e[2]==='string'?e[2].slice(0,60):''];if(Object.keys(q).length)n.cuA=q;else delete n.cuA;}else delete n.cuA;
  if(d&&Array.isArray(d.cuSe)){const a=[...new Set(d.cuSe.filter(okId))].slice(-CU_SE_MAX);if(a.length)n.cuSe=a;else delete n.cuSe;}else delete n.cuSe;
  if(d&&Array.isArray(d.cuFh)){const i3=v=>Number.isInteger(v)&&v>=0&&v<3?v:0;const a=d.cuFh.filter(e=>e&&typeof e.d==='string'&&/^\d{4}-\d\d-\d\d$/.test(e.d)&&(e.ok===0||e.ok===1)).slice(-CU_FG_KEEP).map(e=>({d:e.d,ok:e.ok,r:RES.includes(e.r)?e.r:'',a:Number.isFinite(e.a)&&e.a>0?Math.round(e.a):0,x:okId(e.x)?e.x:'',f:i3(e.f),p:i3(e.p),dk:CU_FG_BY[e.dk]?e.dk:''}));if(a.length)n.cuFh=a;else delete n.cuFh;}else delete n.cuFh;
});

/* ── honours ── */
achDef('cur','cu-alb-5','b','Pocket Money','Collect five nations’ banknotes in your album: trade with them, send them a gift, visit them or open an embassy there.',5,x=>Object.keys(cuAlbOf(x.n)).length,{mp:1});
achDef('cur','cu-alb-15','s','Numismatist','Collect fifteen nations’ banknotes in your album.',15,x=>Object.keys(cuAlbOf(x.n)).length,{mp:1});
achDef('cur','cu-alb-all','g','A Complete Set','Have the banknote of every other nation of your region in your album, eight at the least.',1,x=>aT(x,'cuall'),{mp:1});
achDef('cur','cu-se-1','b','Keen Eye','Find the secret hidden under UV light on another nation’s banknote.',1,x=>aT(x,'cuse'),{mp:1});
achDef('cur','cu-se-10','s','Under the Lamp','Find the secrets of ten nations’ banknotes.',10,x=>aT(x,'cuse'),{mp:1});
achDef('cur','cu-fg-1','b','Customs Officer','Spot a forged banknote in the Dispatch.',1,x=>aT(x,'cufg'),{mp:1});
achDef('cur','cu-fg-10','s','Forgery Squad','Spot ten forged banknotes in the Dispatch.',10,x=>aT(x,'cufg'),{mp:1});
achDef('cur','cu-fg-50','g','Chief Inspector','Spot fifty forged banknotes in the Dispatch.',50,x=>aT(x,'cufg'),{mp:1});

/* ── How to play ── */
HELP_EXT.push({k:'banknotes',t:'Banknotes, the bank and forgeries',body:()=>`<p>Design your notes and coins in the Note Studio (Customise › Currency).</p>
  <ul><li><b>Series</b>: every value of the series on one sheet. Give each value a subject and a back of its own; a family check says when two values are hard to tell apart.</li>
  <li><b>Sign</b>: draw your currency’s own sign. It prints in the see-through mark of your notes, on the bank’s paper and seals, and in the converter.</li>
  <li><b>Paper</b>: cheques (a gift you can send), treasury bonds (printed for every gift to an alliance’s treasury) and lottery tickets, all in your note’s design.</li>
  <li><b>Security</b>: hide a few words that only UV light shows. Others find them with the UV lamp when they look at your note up close.</li>
  <li><b>Coin › Set</b>: strike each value in the metal and size its place gives it.</li></ul>
  <p>The museum’s <b>Currency Gallery</b> shows every currency of your region; the <b>Banknote Album</b> collects a note from every nation you trade with, send a gift to, visit or open an embassy with.</p>
  <p><b>Spot the forgery</b>, in the Daily Dispatch: three seized notes, one forged. One guess a day; a right one pays a material, more as your nation grows. With Colour blindness set in Settings › Accessibility, a colour is never what gives a forgery away.</p>`});
function cuShowProbe(){return {cuCoinAt,cuCoinScale,cuBkAt,cuSgnOk,cuSgnParse,cuSgnCode,cuSgnSVG,cuAmtH,cuSctMark,cuSheenOn,cuChqSVG,cuBondSVG,cuTktSVG,cuChqWords,cuHueFam,cuGalRows,cuAlbFrom,cuAlbOf,cuFgPuzzle,cuFgDetails,cuFgAmt,cuFgBox,cuFgStreak,CU_FG_DIFF,cuLpKey,CST,CST_SG,cstSerCheck,cstSgnTap,stockNow};}

