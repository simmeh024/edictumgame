/*@eager: the building joins BUILDINGS and BTIER, and the room it makes is asked for by the desk, the map and the cities*/
/* ───────── the Hall of Keys: room for captured cities (24 December 2026; docs/captured-cities.md) ─────────
   A player took an eleventh city in war and only then heard of a limit of ten. The owner: "increase the cap to 50, put
   this clearly into the help list, add a new building ... that can increase the cap per 10 per level, also a retool to
   II with 2 options to increase the cap further or some other benefit", and "there can only be one building of this in
   the nation".
   - Every nation may hold CQ_MAX (50) captured cities (0070, 0990: cqCap, cqHeld, cqFull).
   - Hall of Keys (keyhall, one per nation): room for CQ_LV (10) more, and 10 more with each of its five upgrades, so 60
     more at gold. Tier II, the Governorate, in one of two lines: the Viceroy’s Court goes on (70 more, 120 at gold II);
     the House of Concord keeps the 60 and settles the cities instead: a captured city is unsettled for CK_DAYS days
     instead of 14, one day fewer an upgrade, and every captured city's loyalty is CK_LOY higher, CK_LOY_UG more an
     upgrade.
   - It works while the nation holds the city it stands in (wlOf). Lost, the limit falls and nothing else does: a nation
     over its limit keeps every city it has, and takes over no more until it is below it. A captured city that brings a
     second Hall comes without it (cqKeeps).
   - At the limit an answer that would keep a city is turned back before anything is decided (answer), and the edict
     waits. Before today it was decided all the same and the city stayed under occupation for good; such a city comes
     back to the desk, once, when there is room (ckAgain).
   The unlock, the price, the hours, the upkeep and the House of Concord's numbers were proposed with it and approved
   on 24 December 2026 (docs/captured-cities.md). */
const CK_K='keyhall',CK_POP=50,CK_DAYS=7,CK_LOY=10,CK_LOY_UG=2;
/* the room it makes at its tier, line and upgrades (w: wlOf's {l, ln, u}, or null) */
function ckRoom(w){if(!w)return 0;const u=clamp(w.u|0,0,CX_UG_MAX);return CQ_LV*(w.l>=2?CX_UG_MAX+1+(w.ln==='viceroy'?1+u:0):1+u);}
const ckDays=u=>CK_DAYS-clamp(u|0,0,CX_UG_MAX),ckLoy=u=>CK_LOY+CK_LOY_UG*clamp(u|0,0,CX_UG_MAX);
const ckAt=(l,ln,u)=>CQ_MAX+ckRoom({l,ln,u});
Object.assign(BUILDINGS,{
  keyhall:{n:'Hall of Keys',c:'def',one:1,ugx:1,icon:'keyhall',
    d:`Room for ${CQ_LV} more captured cities than the ${CQ_MAX} every nation may hold, and ${CQ_LV} more with each of its five upgrades: ${ckAt(1,'',5)} in all at gold. Uses 2 goods a day. One per nation. Retooled to the Governorate: a Viceroy’s Court (room for up to ${ckAt(2,'viceroy',5)} captured cities) or a House of Concord (captured cities settle in half the time and are more loyal).`,
    q:'Every city that opens its gates hands over a key. They hang here in rows, polished and labelled, and nobody has yet admitted that three of them fit nothing.',cost:{timber:60,iron:40,goods:60},h:8,up:{goods:2}}
});
BTIER.keyhall={2:{n:'Governorate',cost:{food:416,timber:150,iron:80,goods:150},h:24,ug:2,uh:1.5,lines:{
  viceroy:{n:'Viceroy’s Court',s:`room for ${ckAt(2,'viceroy',0)} captured cities in all, rising by ${CQ_LV} with each upgrade to ${ckAt(2,'viceroy',5)} at gold II`,d:`Room for ${ckAt(2,'viceroy',0)} captured cities in all, and ${CQ_LV} more with each upgrade. A viceroy for every province, and a chamberlain to remember their names. Uses 4 goods a day.`,up:{goods:4}},
  concord:{n:'House of Concord',s:`room stays at ${ckAt(2,'concord',0)}; captured cities settle in ${ckDays(0)} days instead of 14, ${ckDays(5)} at gold II, and their loyalty is ${ckLoy(0)} higher, ${ckLoy(5)} at gold II`,d:`Room for ${ckAt(2,'concord',0)} captured cities in all. A captured city settles in ${ckDays(0)} days instead of 14, a day sooner with each upgrade, and the loyalty of every captured city is ${ckLoy(0)} higher, ${CK_LOY_UG} more with each upgrade. Uses 4 goods a day.`,up:{goods:4}}}}};
{const m=MILESTONES.find(m=>m.p===CK_POP);if(m)m.b=(m.b||[]).concat(CK_K);}

/* the Hall a nation has at work: the best one in the cities it holds (null: none) */
function ckOf(n,now,T,i){try{return wlOf(n,CK_K,now||Date.now(),T,i);}catch(e){return null;}}
/* the player's own, in the cities the map says it holds */
function ckMine(n){let T=null,i;try{T=territory();i=T.byId[myId()];}catch(e){T=null;}return ckOf(n,0,i===undefined?null:T,i);}
cqCap=(f=>function(n){return f.apply(this,arguments)+(n&&!n.npc?ckRoom(ckMine(n)):0);})(cqCap);
/* what would make more room, for a nation with none left */
function ckAdvice(n){
  const w=ckMine(n),B=BUILDINGS[CK_K].n;
  const more=!w?`A ${B} (from ${fmtPopShort(CK_POP)} people) makes room for ${CQ_LV} more, and ${CQ_LV} more with each upgrade`
    :w.l<2?w.u<CX_UG_MAX?`The next upgrade of your ${B} makes room for ${CQ_LV} more`:`Retooled to a ${BTIER.keyhall[2].lines.viceroy.n}, your ${B} makes room for ${CQ_LV} more`
    :w.ln==='viceroy'&&w.u<CX_UG_MAX?`The next upgrade of your ${BTIER.keyhall[2].lines.viceroy.n} makes room for ${CQ_LV} more`:'';
  return more?more+'.':`${w.ln==='viceroy'?'No nation can hold more':`A ${BTIER.keyhall[2].lines.concord.n} makes no more room`}. In peacetime you can abandon a captured city on the Cities page.`;
}
cqFull=(f=>function(n){const s=f.apply(this,arguments);return s?s+' '+ckAdvice(n):'';})(cqFull);

/* ── the desk: the edicts about a city or a capital taken say how much room there is, and wait when there is none ── */
const ckKeeps=(id,o)=>{const e=(CC_SET.has(id)||CQ_SET.has(id))&&o&&o.e;return !!e&&!!(e.ccc||e.cqc);};
function ckOptNote(o,n,x){
  if(!x||!n||!ckKeeps(x.id,o))return '';const k=cqHeld(n),m=cqCap(n);
  return k>=m?`No room: you hold ${k} of ${m} captured cities. ${ckAdvice(n)} Until then this edict waits.`:`Your captured cities: ${k} of ${m}, ${k+1} with this one.`;
}
gmbOdds=(f=>function(o,n,x){const h=f.apply(this,arguments);try{const t=ckOptNote(o,n||S.nation,x);if(t)return h+`<p class="hint people-note ck-opt">${esc(t)}</p>`;}catch(e){}return h;})(gmbOdds);
answer=(f=>function(id,o,how){
  const is=S.nation&&!(how&&how.cab)?ISSUE_BY_ID[id]:null;
  if(is&&ckKeeps(id,is.o&&is.o[o])){const full=cqFull(S.nation);if(full){toast(full+' The edict stays on your desk.');return;}}
  return f.apply(this,arguments);
})(answer);

/* ── a city refused for want of room, back on the desk ── */
/* the cities still under occupation whose edict was answered "keep" and yet are no city of this nation: as many of the
   latest as answers went unkept, never one it sacked. since: the last time this was looked at (n.ckr) */
function ckRefused(n,now){
  const since=+n.ckr||0,kept=(Array.isArray(n.cities)?n.cities:[]).filter(c=>c&&c.cq).map(c=>+c.t||0);
  const asked=(Array.isArray(n.answered)?n.answered:[]).filter(a=>{
    const is=a&&a.t>since&&CC_SET.has(a.id)?ISSUE_BY_ID[a.id]:null;
    return !!is&&ckKeeps(a.id,is.o&&is.o[a.o])&&!kept.some(t=>Math.abs(t-a.t)<15000);});
  if(!asked.length)return null;
  const done=new Set(n.ccd),last=Math.max(...asked.map(a=>a.t));
  return ccOpen({...n,ccd:[]}).filter(C=>done.has(C.key)&&C.at<=last&&!(n.prt&&n.prt[C.c]&&n.prt[C.c].sk>0)).sort((a,b)=>b.at-a.at).slice(0,asked.length);
}
function ckAgain(n,old,now){
  if(!n||n.npc||S.mode!=='world'||OBS||PV||!Array.isArray(n.ccd)||!n.ccd.length||cqHeld(n)<10||cqFull(n))return [];
  let T;try{T=territory();}catch(e){return [];}if(T.byId[myId()]===undefined)return [];
  const L=ckRefused(n,now);if(!L)return [];
  n.ckr=now||Date.now();if(!L.length)return [];
  const keys=new Set(L.map(C=>C.key));n.ccd=n.ccd.filter(k=>!keys.has(k));
  return [`There is room for ${list(L.map(C=>C.nm||'a captured city'))} now: ${L.length===1?'its fate is':'their fates are'} back on your desk.`];
}
COMMIT_HOOKS.push(ckAgain);
NORM_HOOKS.push((n,d)=>{if(typeof d.ckr==='number'&&isFinite(d.ckr)&&d.ckr>0)n.ckr=d.ckr;});

/* ── a page from before today ── */
/* A tab still on an older build keeps ten captured cities of a record and drops the rest, and the Hall with them. The
   server puts back what such a page leaves out of a save (functions/city-keep.js) and knows it by what it lacks: cqw, the
   count of what this page holds (captured cities, the Hall, the three lists of fates). An older page moves a field it
   does not know to the private half, which the server does not read; but it keeps it in the copy it leaves in this
   browser, so a copy whose count is not its own was cut, and is not signed again until the server has made it whole.
   cqk is the server's own note on the saved record: read, and left out. */
const ckPlaces=n=>(Array.isArray(n.cities)?n.cities:[]).concat(n.mvCap||[]),ckHasHall=n=>ckPlaces(n).some(c=>c&&(c.b||[]).some(b=>b&&b.k===CK_K));
const ckLen=v=>Array.isArray(v)?v.length:0,ckSum=n=>[cqHeld(n),ckHasHall(n)?1:0,ckLen(n.ccd),ckLen(n.cqd),ckLen(n.czr)].join('.');
/* more than a page from before today can hold */
const ckMore=n=>!!n&&(cqHeld(n)>10||ckHasHall(n)||ckLen(n.ccd)>60||ckLen(n.cqd)>20||ckLen(n.czr)>60);
NORM_HOOKS.push((n,d)=>{const w=d.cqw,k=d.cqk;if(typeof w==='string'&&w===ckSum(n))n.cqw=w;});
COMMIT_HOOKS.push((n,old)=>{if(n&&!n.npc&&(n.cqw||ckMore(n)||ckMore(old)))n.cqw=ckSum(n);return [];});
/* what the server put back, taken up here: v {c: cities, h: the Hall ({id, b}), l: the lists} */
function ckTakeBack(v){
  const n0=S.nation;if(!n0||n0.npc||!v||typeof v!=='object')return [];
  const n=clone(n0),cs=n.cities=(Array.isArray(n.cities)?n.cities:[]).slice(),ids=new Set(cs.map(c=>c.id)),back=[];
  let k=0,some=false;
  for(const c of Array.isArray(v.c)?v.c:[]){
    if(!c||typeof c.id!=='string'||ids.has(c.id))continue;const at=cs.findIndex(x=>x.c===c.c);if(at===0)continue;
    if(at>0)cs[at]=c;else cs.push(c);ids.add(c.id);k++;}
  if(k)back.push(k===1?'A captured city':`${k} captured cities`);
  if(v.h&&v.h.b&&v.h.b.k===CK_K&&!ckHasHall(n)){const c=ckPlaces(n).find(c=>c.id===v.h.id);if(c){c.b=(c.b||[]).concat(v.h.b);back.push(`${k?'the':'The'} ${BUILDINGS[CK_K].n}`);}}
  for(const f of ['ccd','cqd','czr'])if(v.l&&Array.isArray(v.l[f])){const key=x=>JSON.stringify(x),L=Array.isArray(n[f])?n[f]:[],have=new Set(L.map(key)),m=v.l[f].filter(x=>!have.has(key(x)));if(m.length){n[f]=m.concat(L).slice(-CQ_KEEP);some=true;}}
  if(!back.length&&!some)return back;
  if(back.length)n.cities=normCities(n);
  n.cqw=ckSum(n);S.nation=n;saveLocal(n);render();
  if(back.length)toast(`${list(back)} ${k===1&&back.length===1||!k?'is':'are'} back. A page still on an older version of Edictum had left ${k===1&&back.length===1||!k?'it':'them'} out of your nation.`);
  return back;
}
window.addEventListener('edictum:saved',e=>{const v=e&&e.detail&&e.detail.cq;if(v)try{ckTakeBack(v);}catch(x){console.error('captured cities',x);}});

/* ── the House of Concord ── */
/* its upgrades, or -1 with none at work: nation n (index i of T). Asked for every captured city of the region, so kept
   for as long as the record and the map are the same, half a minute at most */
const CK_MEMO=new WeakMap();
function ckConcord(n,T,i,now){
  if(!n||n.npc||typeof n!=='object')return -1;const at=Math.floor((now||Date.now())/30000);let m=CK_MEMO.get(n);
  if(!m||m.T!==T||m.at!==at){const w=ckOf(n,now,T,i);m={T,at,v:w&&w.l>=2&&w.ln==='concord'?w.u:-1};CK_MEMO.set(n,m);}
  return m.v;
}
cqUnsettled=(f=>function(ct,now){
  const v=f.apply(this,arguments);try{const T=ct.tT,x=T&&ct.hi>=0?T.list[ct.hi]:null,u=x&&!x.npc?ckConcord(x.n,T,ct.hi,now):-1;return u>=0?Math.min(v,ckDays(u)*DAY):v;}catch(e){return v;}
})(cqUnsettled);
ppLoyalty=(f=>function(ct,T,now){
  const L=f.apply(this,arguments);if(!L||!L.R||L.R.home||!L.R.x||L.R.x.npc)return L;
  try{const u=ckConcord(L.R.x.n,T||ct.tT,L.R.o,now);if(u<0)return L;
    const parts=L.parts.concat([[ckLoy(u),'The House of Concord']]);let v=100;for(const p of parts)v+=p[0];
    return {...L,v:clamp(Math.round(v),0,100),parts};}catch(e){return L;}
})(ppLoyalty);

/* ── in words: the upgrade panel, the Cities page, How to play ── */
function ckLine(w){
  const r=`room for ${CQ_MAX+ckRoom(w)} captured cities in all`;
  return w&&w.l>=2&&w.ln==='concord'?`${r}, captured cities settled in ${ckDays(w.u)} days, loyalty +${ckLoy(w.u)}`:r;
}
nbUgLine=(f=>function(k,g,pol){
  if(k!==CK_K)return f.apply(this,arguments);const w=S.nation?ckOf(S.nation):null;return ckLine({l:w?w.l:1,ln:w?w.ln:'',u:g});
})(nbUgLine);
bldGain=(f=>function(ct,k,T){
  const g=f.apply(this,arguments);if(!g||g.dorm||k!==CK_K)return g;
  try{const w=ct.done.includes(k)?ckOf(ct.fn):null;g.x.push({t:ckLine(w||{l:1,ln:'',u:0})});}catch(e){}return g;
})(bldGain);
/* ── How to play: a topic of its own, after Cities and buildings ── */
function ckHelpHall(n){const w=ckMine(n);return !w?'None yet':w.l>=2?BTIER.keyhall[2].lines[w.ln].n+(w.u?`, upgrade ${w.u} of ${CX_UG_MAX}`:''):`Tier I, ${w.u?`upgrade ${w.u} of ${CX_UG_MAX}`:'no upgrades'}`;}
function ckHelp(){
  const B=BUILDINGS[CK_K],L=BTIER.keyhall[2].lines;
  return `<p>Every nation may hold up to <b>${CQ_MAX} captured cities</b>, on top of the cities it may found. Capitals and cities you took in war and kept count, and so do free cities, settlements and tribes that joined you. A city you only occupy does not count, nor does one of your own that you win back.</p>
      <h3 class="help-h3">Raising the limit: the ${esc(B.n)}</h3>
      <p>The ${esc(B.n)} is a Defence building that unlocks at ${esc(fmtPopShort(CK_POP))} people. A nation can have only one.</p>
      <ul class="help-ul"><li><b>${esc(B.n)}:</b> room for ${CQ_LV} more when it opens and ${CQ_LV} more with each of its five upgrades. That makes ${ckAt(1,'',0)}, ${[1,2,3,4].map(u=>ckAt(1,'',u)).join(', ')}, and ${ckAt(1,'',5)} at gold.</li>
        <li><b>${esc(L.viceroy.n)} (tier II):</b> ${CQ_LV} more with each step again, from ${ckAt(2,'viceroy',0)} to ${ckAt(2,'viceroy',5)} at gold II.</li>
        <li><b>${esc(L.concord.n)} (tier II):</b> the limit stays at ${ckAt(2,'concord',0)}. A captured city settles in ${ckDays(0)} days instead of 14 (${ckDays(5)} at gold II), and every captured city is ${ckLoy(0)} points more loyal (${ckLoy(5)} at gold II).</li></ul>
      <h3 class="help-h3">When there is no room left</h3>
      <p>You can still take a city’s land. The edict about its fate waits on your desk until you make room, or until you raze the city, sack it or give it back. In peacetime you can make room by abandoning a captured city on the Cities page.</p>
      <p>If you lose the ${esc(B.n)}, you keep every captured city you hold, but can take over no more until there is room again.</p>
      <h3 class="help-h3">Where to see it</h3>
      <p>The Cities page, the war office, the attack panel and the edict about each captured city say how many you hold and how many you may.</p>`;
}
HELP_EXT.push({k:'captured',t:'Captured cities',body:n=>ckHelp(n)});
{const c=HELP_CH.find(x=>x[0]==='econ');if(c&&!c[2].includes('captured')){const i=c[2].indexOf('cities');c[2].splice(i<0?c[2].length:i+1,0,'captured');}}
HELP_SUM.captured=()=>`Every nation may hold ${CQ_MAX} captured cities, and up to ${CQ_HARD} with a ${BUILDINGS[CK_K].n}.`;

/* its drawing in the city view: a hall with a tower, and a great key over the door */
Object.assign(DC_GLYPH,{
  keyhall:{w:5.4,h:4.4,f:(q,x)=>{q.box('face',x,3.6,2.3,{flat:1});q.poly('roof',[[x-0.2,-2.3],[x+1.8,-3.4],[x+3.8,-2.3]],{ol:1});
    q.box('face',x+3.7,1.3,3.3,{flat:1});q.poly('roof',[[x+3.5,-3.3],[x+4.35,-4.3],[x+5.2,-3.3]],{ol:1});
    q.rect('back',x+1.45,-1,0.7,1,{ol:1});q.rect('sheet',x+0.75,-1.85,2.1,0.5,{ol:1});q.ln('ink',-0.5,[[x+1.05,-1.6],[x+2.5,-1.6]],[[x+2.2,-1.6],[x+2.2,-1.42]],[[x+2.5,-1.6],[x+2.5,-1.42]]);
    q.rect('cut',x+4.1,-2.6,0.5,0.8);}}
});
/* its icon on the Cities page: a key under a pediment */
BLD_ICO.keyhall='<path d="M3.5 20.5h17"/><path d="M4 9.5 12 4.5l8 5Z"/><path d="M5.5 20.5v-11M18.5 20.5v-11"/><circle cx="9.5" cy="15" r="1.9"/><path d="M11.4 15h5M14.4 15v1.8M16.4 15v1.8"/>';
/* the test probe */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CK=()=>({CK_K,ckRoom,ckAt,ckOf,ckLine,ckHelp,ckAdvice,ckOptNote,ckRefused,ckAgain,ckConcord,ckSum,ckTakeBack,cqCap,cqHeld,cqFull,cqKeeps,cqUnsettled,ppLoyalty,answer,normCities,cityState,territory,myId,CC_ISSUES,CQ_ISSUES,CQ_MAX,CQ_HARD,BUILDINGS,BTIER,S});}catch(e){}
