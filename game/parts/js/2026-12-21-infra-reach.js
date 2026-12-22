/*@eager: its buildings, reach and route bonuses count in every city from the first page on*/
/* ───────── infrastructure: reach and route buildings (21 December 2026; docs/infra-reach.md) ─────────
   The owner asked for new transport technologies and buffs to the existing modes, with a building that stretches the
   reach of bridges, one for sea tunnels and one for shipping lanes, and picked ideas 1 to 14 of the list, "only one
   building per nation":
   - five buildings, one per nation (one:1), each working for the whole nation while a city it holds has it (nbCity keeps
     the best one held as a.ifx[k], its upgrade blocks + 1):
       Highways Office (highways, 14): the hexes a road, railway or canal runs through yield IFX.hexK of their own produce
         instead of MP_HEX_K;
       Bridgewrights’ Hall (bridgewk, 1): bridges reach MP_BRIDGE + 1, + 2 from its blue upgrade, + 3 at gold;
       Hydrographic Office (hydro, 3, coastal): shipping connections reach MP_SHIP_REACH + 2, one more a block;
       Lock-keepers’ Lodge (lockwk, 7): canals run MP_CNL.len + IFX.canalLen, and their land is watered IFX.canalIrr;
       Tunnelling Works (tunnelwk, 2, 8): sea tunnels run under MP_TUNNEL + 1 hexes of water, + 2 from green, + 3 from
         purple, + 4 at gold; a joint sea tunnel either nation takes part in may run JV_RULES.bore further
         (functions/venture-rules.js jvBores reads the saved records the same way);
     at gold (9) the Hall, the Works and the Office also add IFX.gold to every city on a route of their kind.
   - the reach (4, 5, 6): mpReachAdd (0540) gives what they add; a route planned past the base carries rx, so every viewer
     keeps it and it keeps working when the building is lost. The Transport panel says how far each kind reaches and
     why, the map rings the reach around the chosen origin, and a Ministry of Works notice tells of a new reach and
     what it brings within reach.
   - city bonuses (mpCityBonus, mpComboOf, mpTrackK: 10, 11, 12): a city on routes of two kinds or more adds IFX.combo of
     its second best; a city with its own Railway Station gains IFX.rail more from a railway, and a railway between two
     stations takes IFX.trackK of its iron; a city with a Harbour gains IFX.sea[0] more from a shipping connection,
     IFX.sea[1] with a Grand Port or better. Computer nations: none of this.
   - the Public Works Act (13, the law publicWorks, from the edict "The Public Works Act" below): every route goes up
     MP_PW_FAST sooner (the route carries pw), and a bridge or sea tunnel costs MP_PW_CHEAP less (mpRoutePreview).
   The numbers beyond the owner's picks are mine: tune them freely. */
const IFX={keys:['highways','bridgewk','hydro','lockwk','tunnelwk'],combo:0.25,rail:0.03,sea:[0.02,0.04],gold:{bridge:0.02,tunnel:0.03,sea:0.03},hexK:0.15,canalLen:5,canalIrr:0.3,trackK:0.5};
/* the building that stretches each kind of crossing */
const IFX_REACH_BLD={bridge:'bridgewk',tunnel:'tunnelwk',sea:'hydro',canal:'lockwk'};
/* what it adds to its kind's reach at u upgrade blocks (0 to 5) */
function ifxReachAt(k,u){u=clamp(u|0,0,CX_UG_MAX);return k==='bridge'?1+(u>=3?1:0)+(u>=5?1:0):k==='tunnel'?1+(u>=2?1:0)+(u>=4?1:0)+(u>=5?1:0):k==='sea'?2+u:k==='canal'?IFX.canalLen:0;}
const ifxPc=v=>Math.round(v*1000)/10;
Object.assign(BUILDINGS,{
  highways:{n:'Highways Office',c:'prod',one:1,icon:'signs',d:`The hexes your roads, railways and canals run through, outside a city’s worked land, yield ${ifxPc(IFX.hexK)}% more of their own produce instead of ${ifxPc(MP_HEX_K)}%. One per nation.`,
    q:'It counts every pothole in the nation, names the worst after retired ministers, and fills them in alphabetical order.',cost:{timber:20,goods:20,iron:10},h:5},
  bridgewk:{n:'Bridgewrights’ Hall',c:'prod',one:1,ugx:1,icon:'bridgew',d:`Your bridges reach ${MP_BRIDGE+1} hexes instead of ${MP_BRIDGE}, ${MP_BRIDGE+2} from its blue upgrade and ${MP_BRIDGE+3} at gold, where every bridge also adds +${ifxPc(MP_TYPES.bridge.bonus+IFX.gold.bridge)}% to its cities instead of +${ifxPc(MP_TYPES.bridge.bonus)}%. One per nation.`,
    q:'Forty engineers, one enormous slide rule, and a rivet in a glass case that held up the first bridge for a century.',cost:{timber:35,iron:30,goods:15},h:6},
  hydro:{n:'Hydrographic Office',c:'prod',need:'coast',one:1,ugx:1,icon:'chart',d:`Your shipping connections reach ${MP_SHIP_REACH+2} hexes instead of ${MP_SHIP_REACH}, one more with each upgrade (${MP_SHIP_REACH+7} at gold), where every shipping connection also adds ${ifxPc(IFX.gold.sea)}% more to its cities. Only in coastal cities. One per nation.`,
    q:'Every rock, wreck and sandbank charted, and one sea serpent the cartographers refuse to take off the map.',cost:{timber:25,goods:30,oil:10},h:6},
  lockwk:{n:'Lock-keepers’ Lodge',c:'prod',one:1,icon:'lockk',d:`Your canals may run ${MP_CNL.len+IFX.canalLen} hexes instead of ${MP_CNL.len}, and the land along them is watered ${ifxPc(IFX.canalIrr)}% instead of ${ifxPc(MP_CNL.irr)}%. One per nation.`,
    q:'The keepers open the gates at dawn, close them at dusk, and know every barge on the water by its whistle.',cost:{timber:30,food:40,iron:10,goods:15},h:6},
  tunnelwk:{n:'Tunnelling Works',c:'prod',one:1,ugx:1,icon:'tunnelw',d:`Your sea tunnels run under ${MP_TUNNEL+1} hexes of water instead of ${MP_TUNNEL}, ${MP_TUNNEL+2} from its green upgrade, ${MP_TUNNEL+3} from purple and ${MP_TUNNEL+4} at gold, where every sea tunnel also adds +${ifxPc(MP_TYPES.tunnel.bonus+IFX.gold.tunnel)}% to its cities instead of +${ifxPc(MP_TYPES.tunnel.bonus)}%. A sea tunnel built with another nation may run ${JV_RULES.bore} hexes further. One per nation.`,
    q:'Two crews dig from opposite shores, and the whole nation holds its breath to hear whether they meet in the middle.',cost:{iron:80,goods:40,oil:30,timber:20},h:12}
});
{const add=(p,...k)=>{const m=MILESTONES.find(m=>m.p===p);if(m)m.b=(m.b||[]).concat(k);};add(20,'highways');add(25,'bridgewk');add(35,'hydro');add(50,'lockwk');add(75,'tunnelwk');}
Object.assign(DC_GLYPH,{
  signs:{w:5.3,h:3.4,f:(q,x)=>{q.ln('ink',0.18,[[x+0.6,0],[x+0.6,-3.4]]);q.poly('sheet',[[x+0.6,-3.3],[x+2.2,-3.3],[x+2.6,-2.95],[x+2.2,-2.6],[x+0.6,-2.6]],{ol:1});
    q.box('face',x+2.9,2.4,2);dcRoof(q,{x:x+2.9,w:2.4,h:2,roof:'hip'});q.rect('cut',x+3.8,-0.9,0.6,0.9);}},
  bridgew:{w:6,h:3.4,f:(q,x)=>{q.box('face',x,2.4,2.2);dcRoof(q,{x,w:2.4,h:2.2,roof:'gable'});q.rect('cut',x+0.9,-1,0.6,1);
    q.path('back',(p,M)=>{p.moveTo(...M(x+2.7,0));p.lineTo(...M(x+2.7,-1.7));p.lineTo(...M(x+6,-1.7));p.lineTo(...M(x+6,0));p.quadraticCurveTo(...M(x+4.35,-1.5),...M(x+2.7,0));p.closePath();},{ol:1});
    q.ln('ink',-0.5,[[x+2.7,-2],[x+6,-2]],[[x+3.5,-1.7],[x+3.5,-2]],[[x+4.35,-1.7],[x+4.35,-2]],[[x+5.2,-1.7],[x+5.2,-2]]);}},
  chart:{w:4.4,h:4.2,f:(q,x)=>{q.box('face',x,2.6,2.4);q.rect('roof',x-0.1,-2.55,2.8,0.2);q.rect('sheet',x+0.5,-1.9,1.6,0.9,{ol:1});q.ln('ink',-0.5,[[x+0.7,-1.45],[x+1.9,-1.45]]);
    q.ln('ink',0.18,[[x+3.4,0],[x+3.4,-4.2]]);dcFlag(q,x+3.4,-2.3,0);}},
  lockk:{w:4.9,h:2.9,f:(q,x)=>{q.box('face',x,2,1.8);dcRoof(q,{x,w:2,h:1.8,roof:'gable'});q.rect('cut',x+0.7,-0.9,0.6,0.9);
    q.rect('back',x+2.3,-2,0.4,2,{ol:1});q.rect('back',x+4.3,-2,0.4,2,{ol:1});q.ln('ink',-0.6,[[x+2.7,-1.8],[x+3.5,-1.1],[x+4.3,-1.8]]);q.rect('sheet',x+2.7,-0.5,1.6,0.5);}},
  tunnelw:{w:6.6,h:3,f:(q,x)=>{q.poly('back',[[x,0],[x+2.5,-3],[x+5,0]],{ol:1});
    q.path('cut',(p,M)=>{p.moveTo(...M(x+1.6,0));p.lineTo(...M(x+1.6,-0.9));p.quadraticCurveTo(...M(x+2.5,-2),...M(x+3.4,-0.9));p.lineTo(...M(x+3.4,0));p.closePath();});
    q.rect('roof',x+1.3,-1.25,2.4,0.22);q.ln('ink',-0.6,[[x+1.4,0],[x+1.4,-1.05]],[[x+3.6,0],[x+3.6,-1.05]]);q.box('face',x+5.2,1.4,1.6,{flat:1});}}
});
if(typeof DC_GEO==='object'&&DC_GEO)DC_GEO.chart='coast';
/* their icons on the Cities page: a signpost, an arch bridge, a compass rose, lock gates on the water, a tunnel portal */
Object.assign(BLD_ICO,{
  highways:'<path d="M12 21V3"/><path d="M12 5h7l2 2-2 2h-7M12 11H5l-2 2 2 2h7"/><path d="M8 21h8"/>',
  bridgewk:'<path d="M2.5 9.5h19"/><path d="M4 9.5v11M20 9.5v11"/><path d="M4 20.5a8 8 0 0 1 16 0"/><path d="M8 9.5v4M12 9.5v3M16 9.5v4"/>',
  hydro:'<circle cx="12" cy="12" r="8.5"/><path d="M12 5.5l2 6.5-2 6.5-2-6.5Z"/><path d="M3.5 12h2M18.5 12h2"/>',
  lockwk:'<path d="M3 20.5h18"/><path d="M5 20.5V7M19 20.5V7"/><path d="M5 9l7 4 7-4"/><path d="M3 16c2 0 2-1 4.5-1s2.5 1 4.5 1 2.5-1 4.5-1 2.5 1 4.5 1"/>',
  tunnelwk:'<path d="M3 20.5h18"/><path d="M5 20.5v-8a7 7 0 0 1 14 0v8"/><path d="M9 20.5v-7a3 3 0 0 1 6 0v7"/>'
});

/* the best of each held, for whoever holds its city: a.ifx[k] = its upgrade blocks + 1 */
nbCity=(f=>function(a,ct){f.apply(this,arguments);
  for(const k of IFX.keys)if(ct.done.includes(k)){const u=clamp((ct.ug&&ct.ug[k])|0,0,CX_UG_MAX),m=a.ifx||(a.ifx={});if(!((m[k]|0)>u))m[k]=u+1;}
})(nbCity);
/* the upgrade blocks of the best one at work (from a city aggregate, or a nation's), or -1 with none */
const ifxLv=(a,k)=>a&&a.ifx&&a.ifx[k]?a.ifx[k]-1:-1;
const ifxNat=(n,k)=>n&&!n.npc?ifxLv(bldAggOf(n),k):-1;

/* the reach (0540: mpReach) */
mpReachAdd=(f=>function(n,k){const v=f.apply(this,arguments)|0,B=IFX_REACH_BLD[k];if(!B||!n||n.npc)return v;const u=ifxNat(n,B);return v+(u>=0?ifxReachAt(k,u):0);})(mpReachAdd);
/* a city's bonus from a route of kind k: its own Railway Station or Harbour, and the gold buildings */
mpCityBonus=(f=>function(k,ct,a,x){let b=f.apply(this,arguments);if(!x||x.npc||!ct)return b;const done=Array.isArray(ct.done)?ct.done:[];
  if(k==='rail'&&done.includes('rail'))b+=IFX.rail;
  if(k==='sea'&&done.includes('harbour'))b+=ct.tr&&ct.tr.harbour&&ct.tr.harbour.t>=2?IFX.sea[1]:IFX.sea[0];
  if(IFX.gold[k]&&ifxLv(a,IFX_REACH_BLD[k])>=CX_UG_MAX)b+=IFX.gold[k];
  return Math.round(b*1e4)/1e4;})(mpCityBonus);
/* the best kind, and IFX.combo of the second best */
mpComboOf=(f=>function(kb,x){if(!x||x.npc)return f.apply(this,arguments);const v=Object.values(kb||{}).filter(b=>b>0).sort((p,q)=>q-p);return v.length?Math.round((v[0]+IFX.combo*(v[1]||0))*1e4)/1e4:0;})(mpComboOf);
/* a railway between two cities with their own Railway Station takes IFX.trackK of its iron */
mpTrackK=(f=>function(r,T,hi,byCell,x){const v=f.apply(this,arguments);if(!x||x.npc||!r||r.k!=='rail')return v;const st=c=>{const ct=byCell.get(c);return !!ct&&ct.hi===hi&&Array.isArray(ct.done)&&ct.done.includes('rail');};return st(r.a)&&st(r.b)?v*IFX.trackK:v;})(mpTrackK);
mpHexK=(f=>function(a,x){const v=f.apply(this,arguments);return x&&!x.npc&&ifxLv(a,'highways')>=0?IFX.hexK:v;})(mpHexK);
cnlIrrK=(f=>function(a,x){const v=f.apply(this,arguments);return (!x||!x.npc)&&ifxLv(a,'lockwk')>=0?IFX.canalIrr:v;})(cnlIrrK);

/* what each does at g upgrade blocks, in words: on the Cities page (bldGain) and in the upgrade lines (nbUgLine) */
function ifxLine(k,g){
  g=clamp(g|0,0,CX_UG_MAX);const gold=g>=CX_UG_MAX;
  if(k==='bridgewk')return `bridges reach ${MP_BRIDGE+ifxReachAt('bridge',g)} hexes${gold?`, and every bridge adds +${ifxPc(MP_TYPES.bridge.bonus+IFX.gold.bridge)}% to its cities`:''}`;
  if(k==='tunnelwk')return `sea tunnels run under ${MP_TUNNEL+ifxReachAt('tunnel',g)} hexes of water${gold?`, and every sea tunnel adds +${ifxPc(MP_TYPES.tunnel.bonus+IFX.gold.tunnel)}% to its cities`:''}`;
  if(k==='hydro')return `shipping connections reach ${MP_SHIP_REACH+ifxReachAt('sea',g)} hexes${gold?`, and every shipping connection adds ${ifxPc(IFX.gold.sea)}% more to its cities`:''}`;
  if(k==='lockwk')return `canals run up to ${MP_CNL.len+IFX.canalLen} hexes, and water ${ifxPc(IFX.canalIrr)}% more food along them`;
  if(k==='highways')return `route hexes yield ${ifxPc(IFX.hexK)}% more of their own produce`;
  return '';
}
nbUgLine=(f=>function(k,g,pol){return f.apply(this,arguments)||(IFX.keys.includes(k)?ifxLine(k,g):'');})(nbUgLine);
bldGain=(f=>function(ct,k,T){const g=f.apply(this,arguments);if(!g||g.dorm||!IFX.keys.includes(k))return g;
  try{const built=ct.done.includes(k);g.x.push({t:ifxLine(k,built&&ct.ug?ct.ug[k]|0:0)});}catch(e){}return g;})(bldGain);

/* ── the Transport panel: how far the chosen kind reaches, and why (5) ── */
const IFX_WORDS={bridge:['Bridges reach','hexes'],tunnel:['Sea tunnels run under','hexes of water'],sea:['Shipping connections reach','hexes'],canal:['Canals may run','hexes']};
/* the name of a city of the nation's own that has building B at work, best first ('' with none) */
function ifxWhere(B){try{const T=territory(),hi=T.byId[myId()],L=cityState(T).all.filter(ct=>ct.active&&ct.hi===hi&&ct.done.includes(B));L.sort((p,q)=>((q.ug&&q.ug[B])|0)-((p.ug&&p.ug[B])|0));return L.length?L[0].nm:'';}catch(e){return '';}}
function ifxReachNote(n,k){
  const B=IFX_REACH_BLD[k],W=IFX_WORDS[k];if(!B||!W||!n)return '';
  const base=mpReachBase(k),R=mpReach(n,k),D=BUILDINGS[B];let t=`${W[0]} ${R} ${W[1]}`;
  if(R>base){const where=ifxWhere(B);t+=`: ${base}, and ${R-base} more from ${where?`the ${D.n} in ${where}`:`your ${D.n}`}.`;}
  else t+=`. ${cap1(xuArt(D.n))} (from ${fmtPopShort(bldUnlockAt(B))} people) stretches them to ${base+ifxReachAt(k,CX_UG_MAX)}${D.ugx?' with all its upgrades':''}.`;
  return t;
}
mpTransportHTML=(f=>function(T){
  const h=f.apply(this,arguments),k=S.mpKind||'road';if(!IFX_REACH_BLD[k]||!S.nation)return h;
  let t='';try{t=ifxReachNote(S.nation,k);}catch(e){t='';}if(!t)return h;
  if(S.mpFrom!=null)t+=' The dashed ring on the map shows how far from the origin you chose.';
  const at=h.indexOf('</h2>');return at<0?h:h.slice(0,at+5)+`<p class="hint ifx-reach">${esc(t)}</p>`+h.slice(at+5);
})(mpTransportHTML);
/* the hexes within R steps of c (ringCells keeps radii under 8 only) */
function ifxDisc(c,R){const out=[c],seen=new Set([c]);let fr=[c];for(let d=1;d<=R&&fr.length;d++){const nx=[];for(const a of fr)for(let e=0;e<6;e++){const v=MAP.nbr[a*6+e];if(v<0||seen.has(v))continue;seen.add(v);nx.push(v);out.push(v);}fr=nx;}return out;}
/* the reach around the chosen origin on the map: a dashed edge round every hex a bridge, sea tunnel or canal could end
   on, and an outline on each shore a shipping connection reaches */
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  if(S.mpMode!=='transport'||S.mpFrom==null||!mpCell(S.mpFrom)||!S.nation)return;const k=S.mpKind||'road';if(!IFX_REACH_BLD[k])return;
  const {g,s}=M,R=mpReach(S.nation,k);g.save();g.globalAlpha=0.7;g.strokeStyle=M.col.accent;g.lineWidth=1.6/s;g.setLineDash([3/s,3/s]);g.beginPath();
  if(k==='sea'){for(const c of mpSeaReach(S.mpFrom,R).keys())hexPath(g,c,HEX_R-1.5);}
  else{const cells=ifxDisc(S.mpFrom,k==='tunnel'?R+1:k==='canal'?R-1:R),set=new Set(cells);edgeList(g,cells,(i,j)=>j<0||!set.has(j));}
  g.stroke();g.setLineDash([]);g.restore();
}});

/* ── the Ministry of Works: a new reach, and what it brings within reach (6) ── */
/* the cut-off places (bridges, sea tunnels) or the cities across the water (shipping) the nation can reach now and could
   not at the reach before (prev), by name; memoized a city state */
const IFX_NEAR=new WeakMap();
function ifxNewlyNear(k,prev){
  const T=territory(),hi=T.byId[myId()],CS=cityState(T),x=T.list[hi];if(hi===undefined||!x||x.npc)return [];
  let m=IFX_NEAR.get(CS);if(!m)IFX_NEAR.set(CS,m=new Map());const key=k+'|'+prev;if(m.has(key))return m.get(key);
  const out=[];
  try{
    if(k==='sea'){const R=mpReach(x.n,'sea'),mine=CS.all.filter(ct=>ct.active&&ct.hi===hi),seen=new Set(),has=new Set((x.n.infra||[]).filter(r=>r&&r.k==='sea').flatMap(r=>[r.a+'|'+r.b,r.b+'|'+r.a]));
      for(const A of mine){if(!A.done.includes('harbour'))continue;const now=mpSeaReach(A.c,R),was=mpSeaReach(A.c,prev);
        for(const B of mine)if(B!==A&&now.has(B.c)&&!was.has(B.c)&&!has.has(A.c+'|'+B.c)&&!seen.has(B.c)){seen.add(B.c);out.push(B.nm);}}}
    else{const pB=k==='bridge'?prev:mpReach(x.n,'bridge'),pT=k==='tunnel'?prev:mpReach(x.n,'tunnel');
      for(const p of mpCutPlaces(T,hi,CS,mpCutLand(T)[hi]||[])){const X=mpCrossing(T,hi,CS,p.cells);if(!X||X.why)continue;
        if(X.water>pT&&hexDist(X.a,X.b)>pB)out.push(mpCutPlaceName(p));}}
  }catch(e){}
  m.set(key,out);return out;
}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||n!==S.nation||typeof WD_AGE==='undefined')return [];
  const out=[],ev=[],ups=(typeof wdLive==='function'?wdLive(n,now):[]).concat(Array.isArray(n.wd)?n.wd:[]),seen=new Set();
  for(const k of ['bridge','tunnel','sea']){const B=IFX_REACH_BLD[k];
    for(const c of cityList(n))for(const b of c.b||[]){if(!b||b.k!==B||!(b.d<=now))continue;
      if(now-b.d<WD_AGE)ev.push({t:b.d,k,c,l:0,from:mpReachBase(k),to:mpReachBase(k)+ifxReachAt(k,0)});
      for(const x of ups){if(!x||x.w!=='up'||x.k!==B||x.c!==c.id||!(x.t<=now)||now-x.t>=WD_AGE||!(x.l>=1&&x.l<=CX_UG_MAX))continue;const key=c.id+'|'+x.l;if(seen.has(key))continue;seen.add(key);
        const a=ifxReachAt(k,x.l-1),z=ifxReachAt(k,x.l);if(z>a)ev.push({t:x.t,k,c,l:x.l,from:mpReachBase(k)+a,to:mpReachBase(k)+z});}}}
  const newest={};for(const e of ev)if(!newest[e.k]||e.t>newest[e.k].t)newest[e.k]=e;
  for(const e of ev){const D=BUILDINGS[IFX_REACH_BLD[e.k]],W=IFX_WORDS[e.k],city=cityLabel(n,e.c);
    let txt=`${W[0]} ${e.to} ${W[1]} now, not ${e.from}: the ${D.n} in ${city} ${e.l?`has its ${CX_UG[e.l-1].c} upgrade`:'is finished'}.`;
    if(newest[e.k]===e){const L=ifxNewlyNear(e.k,e.from);if(L.length)txt+=` Within reach now: ${list(L.length>3?L.slice(0,3).concat(`${L.length-3} more`):L)}.`;}
    out.push({t:e.t,k:'ifx',kl:'Ministry of Works',txt,go:'map'});}
  return out;
});
{const g=typeof NTF_GROUPS!=='undefined'&&NTF_GROUPS.find(x=>x[0]==='build');if(g&&!g[2].includes('ifx'))g[2].push('ifx');}

/* ── the Public Works Act (13): a law, from the edict below ── */
POLICIES.publicWorks=['Public Works Act','A standing works department builds the nation’s routes. Every road, railway, canal, bridge, sea tunnel and shipping connection goes up 25% faster, and bridges and sea tunnels cost 10% less.'];
/* how many of the nation's routes are finished (their d, stamped on the real clock when they were planned, is past) */
function ifxRoutesOpen(n,now=Date.now()){return (Array.isArray(n&&n.infra)?n.infra:[]).filter(r=>r&&r.d<=now).length;}
const IFX_ISSUES=[
{id:'ifx-public-works',c:'econ',t:'The Public Works Act',req:n=>!(n.policies&&n.policies.publicWorks)&&popNow(n)>=15&&ifxRoutesOpen(n)>=3,w:2,
 q:'{N} builds its roads, railways and bridges the old way: a new contract for every one, a new committee for every contract, and a ribbon to cut at the end. The Minister of Public Works has drafted an act for a standing works department, with its own engineers, quarries and steamrollers, ready to start the next job on the day the last one ends.',o:[
 {t:'“Pass it. A department that never stands down builds a quarter faster, and buys its steel by the shipload,” says Minister of Public Works {WRK}.',e:{tax:1,econ:-1,p:{publicWorks:true}},fx:'{N} has a standing Public Works Department, and its steamrollers are already warming up for the next road'},
 {t:'“Leave it to private contractors and let them compete. Competition keeps the prices honest,” says Finance Minister {FIN}.',e:{econ:2,wealth:1,equal:-1},fx:'every route in {N} still goes out to tender, and the contractors have taken to bidding in rhyme'},
 {t:'“Mend the roads we have before we build new ones,” says Interior Minister {INT}.',e:{happy:1,safety:1},fx:'{N} has filled eleven thousand potholes this year, and its drivers have noticed every one of them'}]}
];
/* after every older edict, so no edict's number moves */
for(const is of IFX_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;ISSUES_RANDOM.push(is);}

/* the help page */
{const h=HELP_EXT.find(h=>h.k==='map-development');if(h&&typeof h.body==='function'){const b=h.body;h.body=function(){return b.apply(this,arguments)+`<p><b>Infrastructure buildings.</b> One of each per nation. A <b>Highways Office</b> makes the hexes your roads, railways and canals run through yield ${ifxPc(IFX.hexK)}% more instead of ${ifxPc(MP_HEX_K)}%. A <b>Bridgewrights’ Hall</b> stretches your bridges from ${MP_BRIDGE} hexes to ${MP_BRIDGE+ifxReachAt('bridge',CX_UG_MAX)} with its upgrades, a <b>Tunnelling Works</b> your sea tunnels from ${MP_TUNNEL} hexes of water to ${MP_TUNNEL+ifxReachAt('tunnel',CX_UG_MAX)}, and a <b>Hydrographic Office</b> your shipping connections from ${MP_SHIP_REACH} hexes to ${MP_SHIP_REACH+ifxReachAt('sea',CX_UG_MAX)}; at gold each also adds more to every city on a route of its kind. A <b>Lock-keepers’ Lodge</b> lets a canal run ${MP_CNL.len+IFX.canalLen} hexes and waters ${ifxPc(IFX.canalIrr)}% more food along it. A route planned with the longer reach keeps working if the building is lost. A city on routes of two kinds or more adds a quarter of its second-best bonus; a city with its own Railway Station gains ${ifxPc(IFX.rail)}% more from a railway, and a railway between two Railway Stations needs half the iron; a city with a Harbour gains ${ifxPc(IFX.sea[0])}% more from a shipping connection, ${ifxPc(IFX.sea[1])}% with a Grand Port. The Public Works Act, a law, builds every route 25% faster and bridges and sea tunnels 10% cheaper.</p>`;};}}

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ifx={IFX,IFX_REACH_BLD,ifxReachAt,ifxLine,ifxReachNote,ifxNewlyNear,ifxLv,ifxNat,mpReach:(n,k)=>mpReach(n,k)};}catch(e){}
