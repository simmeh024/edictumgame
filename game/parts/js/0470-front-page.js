/* ───────── the front page (20 Nov 2026) ─────────
   What a newcomer sees first: the live world (a ticker of what players did lately, three counters, a map of each region
   that has player nations), a quick founding card and the sample edict, then what Edictum is. Customise first opens the
   full charter (S.foundFull: foundView as it always was), with the same draft and region.
   The figures are one public document, home/live, which jobs/stats/home.mjs writes every five minutes from what the server already
   keeps (functions/home.js); each region's map is its terrain from the baked maps (any region's, no game of its own) with
   the land and capitals of home/map-<region>, which jobs/stats/home-maps.mjs works out each night with the game's own territory(). Each is
   read once (a get, never a listener) and kept in this browser for a while, so a visitor costs a read or two however long
   they stay. Nothing here reads the region's nations: that waits until the visitor starts founding (connect, engage).
   The region on show is the region founded in. Choosing another changes nothing else on the page: a founding in a
   region other than this page's (REG) keeps the draft, reloads into that region and carries on there (hmGoRegion). */
const HOME_H1='Every nation begins with a decision.';
const HOME_SUB='Build a country. Shape its laws. Claim your place in a living world.';
/* under the founding card's buttons (HTML), in the page's own form too (build.py, EARLY) */
const HOME_LEGAL='Quick Found starts your nation at once, under a flag of its own, with everything else to change later; Customize first opens the full charter. By founding a nation you agree to the <a href="/terms" target="_blank" rel="noopener">terms</a>; the <a href="/privacy" target="_blank" rel="noopener">privacy notice</a> says what the game keeps.';
const HM_TTL=5*60000,HM_MAP_TTL=3*3600000,HM_EV_MS=8000,HM_EV_IDLE=30000,HM_PEND='edictum.hmPend',HM_LS='edictum.home.v1',HM_MAP_LS='edictum.homeMap.v1.';
const HM={live:null,at:0,busy:false,fail:0,maps:{},mapBusy:{},geo:new Map(),sel:'',ev:0,evAt:0,hold:false,stop:false,idleTo:0,browse:'',qErr:'',wait:'',viewed:false,swipe:null};
/* A visitor who only looks at the front page reads nothing of the region and keeps no live feed open: the region's
   records, its chats, alliances, treaties, the shop and the rest start at the first click or focus outside the front
   page's showcase ([data-hm-free]: the live bar, the maps, the sample edict, the theme) or the visit statistics card,
   and at once for a player with a nation, an admin observing or in player view. hmQuiet() says the feeds still wait;
   each of them returns early while it does (connect, regionControls, scConnect, rgcConnect, ...). */
var hmEngaged=false,engageNow=null;
/* the space feed (connect): spaceFeed starts the live listener while a tab reads the space records only once; the tab
   needs it live once it plays in space or looks at it. Checked at every redraw and at the clock, until it is live. */
let spaceFeed=null;
function spaceNeed(){const n=S.nation;return !!(OBS||S.view==='space'||n&&!n.npc&&(n.sp||n.belt||spOpen(n)));}
function spaceFeedCheck(){if(!spaceFeed)return;try{if(spaceNeed()){const f=spaceFeed;spaceFeed=null;f();}}catch(e){}}
render=(f=>function(){if(spaceFeed)spaceFeedCheck();return f.apply(this,arguments);})(render);
tick=(f=>function(){if(spaceFeed)spaceFeedCheck();return f.apply(this,arguments);})(tick);
function hmQuiet(){try{return !hmEngaged&&!S.nation&&!OBS&&!PV;}catch(e){return false;}}
function hmEngage(){
  if(hmEngaged)return;hmEngaged=true;if(!S.nation)hmVisit('touch');
  try{connectEngaged=true;}catch(e){}
  if(typeof engageNow==='function')engageNow();
  rctrlListen();
  /* every feed that waits (test/front-page-feeds.test.mjs finds them by their hmQuiet), the sieges first: the map waits for
     them. Until 28 December 2026 the sieges, the free cities, the land deals, the Certamen's calendar, the land grants and the
     market were left out, so for a visitor whose first click came after connect had passed they never started: the capital
     waited 20 seconds, and the land office gave 0 credits until the page was loaded again (landCredits, lcSure) */
  for(const f of [()=>wrConnect(),()=>fcConnect(),()=>ldConnect(),()=>lcgConnect(),()=>mkConnect(),()=>ctWatch(),()=>scConnect(),()=>shopConnect(),()=>alConnect(),()=>tyConnect(),()=>bdConnect(),()=>jvConnect(),()=>rdConnect(),()=>rgcConnect(),()=>ltStart(),()=>cbBeat(),()=>wgConnect()])try{f();}catch(e){}
}
for(const t of ['click','focusin'])window.addEventListener(t,e=>{
  if(hmEngaged)return;const el=e.target;
  if(el&&el.closest&&el.closest('[data-hm-free],.ed-stats'))return;
  if(t==='focusin'&&!(el&&el.matches&&el.matches('input,select,textarea,button,a,[tabindex]')))return;
  hmEngage();
},{capture:true,passive:true});
/* a test or a local preview hands the page its figures (window.EDICTUM_HOME: {live, maps}) */
function hmFixture(){const f=window.EDICTUM_HOME;return f&&typeof f==='object'?f:null;}
function hmCacheGet(k,ttl){try{const o=JSON.parse(localStorage.getItem(k)||'null');return o&&o.d&&Date.now()-(+o.t||0)<ttl?o.d:null;}catch(e){return null;}}
function hmCacheSet(k,d){try{localStorage.setItem(k,JSON.stringify({t:Date.now(),d}));}catch(e){}}
/* ── the Frontier Orchestrator's word for each region (home/live.efo; functions/efo.js) ──
   Published only while the orchestrator is choosing where newcomers are recommended (its `allocate` flag), so with it
   off this page says exactly what it said before, counted from the same figures. A player's own choice always wins:
   these labels change which region is suggested, never which one a player may have. */
const EFO_LAB={open:'',frontier:'Recommended frontier',thriving:'Thriving region',limited:'Limited capacity',full:'Fully settled'};
const hmEfo=()=>{const L=HM.live;return L&&L.efo?L.efo:null;};
/* the recommended region, when it is open and has room; '' when the orchestrator says nothing */
function hmFrontier(){const E=hmEfo(),id=E&&E.frontier;return id&&REG_BY_ID[id]&&!regDisabled(id)&&!regFull(id)?id:'';}
function hmLab(id){const E=hmEfo();return (E&&E.lab[id])||'';}
/* the chip beside a region's name: the words the lists do not already carry (Full and Recommended are their own) */
function hmLabChip(id){const k=hmLab(id);return k==='thriving'||k==='limited'?` <span class="chip${k==='limited'?' hi':''}">${EFO_LAB[k]}</span>`:'';}
/* the document as the page uses it: only what it expects, every name and number checked */
function hmLiveNorm(d){
  if(!d||typeof d!=='object')return null;
  const num=v=>typeof v==='number'&&isFinite(v)&&v>=0?Math.floor(v):null,txt=(v,n)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):'';
  const c=d.c&&typeof d.c==='object'?d.c:{},r={};
  for(const [id,x] of Object.entries(d.r&&typeof d.r==='object'?d.r:{}))if(REG_BY_ID[id]&&x&&typeof x==='object')r[id]={n:num(x.n)||0,a:num(x.a)||0,w:num(x.w)||0};
  const ev=(Array.isArray(d.ev)?d.ev:[]).filter(e=>e&&HM_EV[e.k]&&num(e.t)&&txt(e.nm,40)).slice(0,60).map(e=>({k:e.k,t:+e.t,nm:txt(e.nm,40),reg:REG_BY_ID[e.reg]?e.reg:'',x:txt(e.x,60),y:txt(e.y,40)}));
  const E=d.efo&&typeof d.efo==='object'?d.efo:null,lab={};
  if(E&&E.lab&&typeof E.lab==='object')for(const [id,v] of Object.entries(E.lab))if(REG_BY_ID[id]&&typeof v==='string'&&EFO_LAB[v]!==undefined)lab[id]=v;
  return {at:num(d.at)||0,c:{n:num(c.n),a:num(c.a),e:num(c.e)},r,ev,def:REG_BY_ID[d.def]?d.def:'',efo:E?{frontier:REG_BY_ID[E.frontier]?E.frontier:'',lab}:null};
}
function hmLoad(){
  const fx=hmFixture();
  if(fx){if(!HM.live){HM.live=hmLiveNorm(fx.live);HM.at=Date.now();hmLiveApply();}return;}
  if(HM.busy||Date.now()-HM.at<HM_TTL)return;
  if(!HM.live){const c=hmCacheGet(HM_LS,HM_TTL);if(c){HM.live=hmLiveNorm(c);HM.at=Date.now();hmLiveApply();return;}}
  if(!S.db||S.mode==='local')return;
  HM.busy=true;
  Promise.resolve().then(()=>S.db.doc('home/live').get()).then(s=>{
    const d=s&&s.exists?s.data():null;HM.busy=false;HM.at=Date.now();HM.fail=0;
    if(d){HM.live=hmLiveNorm(d);hmCacheSet(HM_LS,d);hmLiveApply();}
    /* no figures yet (the job has not run): the regions are counted as the founding page always counted them, so a full
       region is still seen as full (regFull) */
    else regStatsSoon();
    if(!S.nation)render();
  },()=>{HM.busy=false;HM.fail++;HM.at=Date.now()-HM_TTL+Math.min(HM_TTL,15000*HM.fail);regStatsSoon();if(!S.nation)render();});
}
/* the counts feed the region checks the founding page already makes (regFull; RSTAT), so the front page needs no counts of its own */
function hmLiveApply(){
  const L=HM.live;if(!L)return;
  /* only figures less than half an hour old stand in for the game's own counts (a job that stopped leaves them to it) */
  if(Object.keys(L.r).length&&Date.now()-L.at<6*HM_TTL&&!(RSTAT.at>Date.now()-HM_TTL)){for(const R of REGIONS)RSTAT.n[R.id]=L.r[R.id]?L.r[R.id].n:0;RSTAT.at=Date.now();}
}
/* the visitor (or a recruiting link) chose the region this page opened in */
function hmChosen(){try{if(localStorage.getItem('statehood.region'))return true;const u=new URL(location.href);if(u.searchParams.has('recruit'))return true;
  /* the recruiting link has left the address bar by the time this runs (section "recruiting"); its record names the region */
  const o=JSON.parse(localStorage.getItem('edictum.recruitBy.v1')||'null');if(o&&typeof o.g==='string'&&REG_BY_ID[o.g]&&o.g===REG.id)return true;}catch(e){}return false;}
/* the default region set in Region control (regionStatus/<id> def, admin portal), if it is open: '' when none is set */
function hmDef(){const d=Object.keys(RCTRL.states).find(id=>RCTRL.states[id]&&RCTRL.states[id].def===true&&REG_BY_ID[id]&&regMode(id)==='enabled');return d||(HM.live&&HM.live.def&&regMode(HM.live.def)==='enabled'?HM.live.def:'');}
/* the region on show and founded in: the chosen one, else the default, else this page's */
function hmSel(){
  /* in the Forbidden Reach there is one region to found in, and it is in no list (part 0, PR 6) */
  if(FR_IN)return REGION_FR.id;
  if(HM.sel&&REG_BY_ID[HM.sel])return HM.sel;
  if(hmChosen())return REG.id;
  /* the orchestrator's recommendation first, then the default an admin set, then this page's own region */
  const d=hmFrontier()||hmDef()||REG.id;
  /* a newcomer who chose nothing and would start in a full region starts in the fullest open region with room, never in the
     roleplay region (RP_RID), which takes a promise */
  if(regFull(d)&&!regDisabled(d)){const open=REGIONS.filter(R=>R.id!==d&&R.id!=='storiedrealms'&&!regDisabled(R.id)&&!regFull(R.id)).sort((a,b)=>(RSTAT.n[b.id]||0)-(RSTAT.n[a.id]||0));if(open.length)return open[0].id;}
  return d;
}
/* a colour made darker (k < 0) or lighter */
function hmShade(c,k){const v=safeColor(c,'#6F8A99'),f=x=>Math.round(Math.max(0,Math.min(255,k<0?x*(1+k):x+(255-x)*k))).toString(16).padStart(2,'0');return '#'+f(parseInt(v.slice(1,3),16))+f(parseInt(v.slice(3,5),16))+f(parseInt(v.slice(5,7),16));}
/* the regions the carousel shows: those with player nations, the default first, then the busiest; and the one on show */
function hmRegions(){
  const L=HM.live,sel=hmSel(),cnt=id=>L&&L.r[id]?L.r[id].n:0;
  let list=regionsForFounding().filter(R=>cnt(R.id)>0);
  const def=hmDef()||FIRST_REG,first=list.filter(R=>R.id===def),rest=list.filter(R=>R.id!==def).sort((a,b)=>cnt(b.id)-cnt(a.id));
  list=first.concat(rest);
  if(!list.some(R=>R.id===sel))list.unshift(REG_BY_ID[sel]);
  return list;
}
function hmCount(id){const L=HM.live;if(L&&L.r[id])return L.r[id];return null;}
/* why the region on show takes no new nation now: '' when it does */
function hmBlocked(id){if(regDisabled(id))return regionMessage(id);if(regFull(id))return `${regName(id)} is full: it has room for ${regCap(id)} active nations.`;return '';}
function hmPick(id,how){
  if(!REG_BY_ID[id]||id===hmSel())return;
  HM.sel=id;HM.qErr='';try{localStorage.setItem('statehood.region',id);}catch(e){}
  const L=HM.live;hmStat('region_select',{populated:L&&L.r[id]&&L.r[id].n>0?1:0,from_list:how==='list'?1:0});
  hmMapLoad(id);render();HM.browse='';
  const say=document.getElementById('hm-rc-say');if(say)say.textContent=`${regName(id)}: founding here now.`;
}
/* ── the live activity bar ── */
/* each event as a line of world news: [the headline, whether it names the region itself] */
const hmIn=e=>e.reg?` in ${esc(regName(e.reg))}`:'';
const HM_EV={
  found:e=>[`<b>${esc(e.nm)}</b> has joined the world${hmIn(e)}.`,1],
  city:e=>[`A new city rises${hmIn(e)}: <b>${esc(e.nm)}</b> founds ${esc(e.x||'a new city')}.`,1],
  alfound:e=>[`A new alliance is born: <b>${esc(e.nm)}</b> forms ${esc(e.x||'an alliance')}.`,0],
  aljoin:e=>[`<b>${esc(e.nm)}</b> joins ${esc(e.x||'an alliance')}, and the alliance grows.`,0],
  war:e=>[`War${hmIn(e)}: <b>${esc(e.nm)}</b> declares war on ${esc(e.x||'a neighbour')}.`,1],
  peace:e=>[`Peace${hmIn(e)}: <b>${esc(e.nm)}</b> and ${esc(e.x||'a neighbour')} lay down their arms.`,1],
  trade:e=>[`A new trade deal: <b>${esc(e.nm)}</b> and ${esc(e.x||'a neighbour')} open their markets.`,0],
  treaty:e=>[`A new diplomatic agreement: <b>${esc(e.nm)}</b> and ${esc(e.x||'a neighbour')} sign ${/^[aeiou]/.test(e.y||'')?'an':'a'} ${esc(e.y||'treaty')}.`,0],
  wonder:e=>[`A wonder stands${hmIn(e)}: <b>${esc(e.nm)}</b> completes the ${esc(e.x||'wonder')}.`,1],
  mile:e=>[`A historic milestone: <b>${esc(e.nm)}</b> passes ${esc(e.x||'a new mark')} people.`,0],
  hostwin:e=>[`<b>${esc(e.nm)}</b> will host ${esc(e.x||'the Games')}.`,0],
};
const HM_EV_IC={found:'found',city:'bld',alfound:'dip',aljoin:'dip',war:'war',peace:'dip',trade:'eco',treaty:'dip',wonder:'mus',mile:'soc',hostwin:'games'};
function hmEvents(){const L=HM.live;return L?L.ev.filter(e=>Date.now()-e.t<8*DAY):[];}
function hmEvHTML(e){
  if(!e)return '<span class="hm-ic hm-live-ic ai-found" aria-hidden="true"></span><span class="hm-live-e">The world is quiet for a moment. Found a nation and be its first news.</span>';
  const [h,named]=HM_EV[e.k](e);
  return `<span class="hm-ic hm-live-ic ai-${HM_EV_IC[e.k]||'all'}" aria-hidden="true"></span><span class="hm-live-e">${h}${!named&&e.reg?` <span class="hm-live-r">· ${esc(regName(e.reg))}</span>`:''}</span><time class="hm-live-w" datetime="${new Date(e.t).toISOString()}">${esc(rel(e.t))}</time>`;
}
function hmLiveBar(){
  const E=hmEvents(),n=E.length,i=n?((HM.ev%n)+n)%n:0,paused=HM.stop;
  return `<section class="hm-live" id="hm-live" aria-label="Live activity" aria-roledescription="carousel" data-hm-free>
    <p class="hm-live-l"><span class="hm-dot" aria-hidden="true"></span>Live activity</p>
    <p class="hm-live-t" id="hm-live-t" aria-live="${paused||HM.hold?'polite':'off'}" aria-atomic="true">${HM.live?hmEvHTML(E[i]):'<span class="hm-live-e hm-dim">Gathering the latest news…</span>'}</p>
    ${n>1?`<span class="hm-live-c"><span class="hm-live-n" aria-hidden="true">${i+1}/${n}</span>
      <button type="button" class="hm-ib" data-act="hm-ev" data-d="-1" aria-label="Previous event"><span aria-hidden="true">‹</span></button>
      <button type="button" class="hm-ib" data-act="hm-ev-stop" aria-pressed="${paused}" aria-label="${paused?'Play the events':'Pause the events'}"><span aria-hidden="true">${paused?'▶':'❚❚'}</span></button>
      <button type="button" class="hm-ib" data-act="hm-ev" data-d="1" aria-label="Next event"><span aria-hidden="true">›</span></button></span>`:''}
  </section>`;
}
function hmEvPaint(){
  const E=hmEvents(),n=E.length,el=document.getElementById('hm-live-t');if(!el||!n)return;
  const i=((HM.ev%n)+n)%n;el.innerHTML=hmEvHTML(E[i]);const c=document.querySelector('.hm-live-n');if(c)c.textContent=`${i+1}/${n}`;
  el.classList.remove('hm-in');void el.offsetWidth;el.classList.add('hm-in');
}
/* every eight seconds the next event, unless the reader holds the bar (a pointer over it, the focus in it), paused it, or
   used its buttons in the last half minute; never in a tab in the background */
setInterval(()=>{
  if(S.nation||S.foundFull||S.foundHelp||document.hidden||HM.hold||HM.stop||Date.now()<HM.idleTo||!document.getElementById('hm-live-t'))return;
  if(Date.now()-HM.evAt<HM_EV_MS-200)return;
  HM.evAt=Date.now();HM.ev++;hmEvPaint();
},1000);
for(const [t,v] of [['pointerover',true],['pointerout',false],['focusin',true],['focusout',false]])document.addEventListener(t,e=>{
  const bar=e.target&&e.target.closest&&e.target.closest('#hm-live');if(!bar)return;
  if(!v&&e.relatedTarget&&bar.contains(e.relatedTarget))return;
  HM.hold=v;HM.evAt=Date.now();const t2=document.getElementById('hm-live-t');if(t2)t2.setAttribute('aria-live',v||HM.stop?'polite':'off');
});
/* ── the counters ── */
function hmStats(){
  const c=HM.live&&HM.live.c,v=k=>c&&c[k]!=null?fmt0(c[k]):'—';
  const it=(k,l)=>`<div class="hm-stat"><dt class="hm-stat-l">${l}</dt><dd class="hm-stat-v" data-k="${k}">${v(k)}</dd></div>`;
  return `<dl class="hm-stats" aria-label="The world of Edictum today"${HM.live?'':' aria-busy="true"'}>${it('n','Player nations founded')}${it('a','Nations active in the past 24 hours')}${it('e','Edicts decided in the past 24 hours')}</dl>`;
}
/* ── the region carousel ── */
function hmCarousel(){
  const list=hmRegions(),sel=hmSel(),R=REG_BY_ID[sel],c=hmCount(sel);
  const map=HM.maps[sel],geo=hmGeoOf(sel);
  const stats=c?`<b>${fmt0(c.n)}</b> ${c.n===1?'player nation':'player nations'} · <b>${fmt0(c.a)}</b> active in the past 24 hours`:HM.live?'No player nations yet: yours would be the first.':'Counting the nations…';
  const block=hmBlocked(sel),cnt=id=>{const x=hmCount(id);return x?x.n:0;};
  return `<section class="hm-rc" aria-labelledby="hm-rc-l" data-hm-free>
    <div class="hm-rc-top"><p class="eyebrow" id="hm-rc-l">The regions with player nations</p></div>
    <div class="hm-tabs" role="tablist" aria-labelledby="hm-rc-l">${list.map(x=>{const on=x.id===sel,k=cnt(x.id);
      return `<button type="button" role="tab" class="hm-tab${on?' on':''}" id="hm-tab-${x.id}" aria-selected="${on}" aria-controls="hm-rc-panel" tabindex="${on?0:-1}" data-act="hm-rc-to" data-id="${x.id}"><span class="hm-tab-t">${esc(x.name)}</span>${k?`<span class="hm-tab-n" aria-label="${k} ${k===1?'nation':'nations'}">${fmt0(k)}</span>`:''}</button>`;}).join('')}
      <button type="button" class="hm-tab hm-tab-all" data-act="hm-browse" data-v="map" aria-expanded="${HM.browse==='map'}" aria-controls="hm-browse-map" tabindex="-1">All ${REGIONS.length} regions<span aria-hidden="true"> ▾</span></button></div>
    ${HM.browse==='map'?hmBrowse('map'):''}
    <div class="hm-rc-panel" id="hm-rc-panel" role="tabpanel" aria-labelledby="hm-tab-${sel}">
      <div class="hm-rc-t"><h2 class="hm-rc-h" id="hm-rc-h">${esc(R.name)}</h2><p class="hm-rc-s">${esc(R.short)}</p></div>
      <div class="hm-map" id="hm-map" role="img" aria-label="${esc(hmMapLabel(sel))}">
        <canvas class="hm-cv" data-hm-map="${sel}" data-k="${sel}:${map?map.at:0}:${geo?1:0}" aria-hidden="true"></canvas>
        ${!map&&HM.mapBusy[sel]?'<p class="hm-map-note">Drawing the map…</p>':''}
      </div>
      <p class="hm-rc-st">${stats}</p>
      ${block?`<p class="hm-warn" role="status">${esc(block)}</p>`:''}
    </div>
    <p class="tut-sr" id="hm-rc-say" aria-live="polite"></p>
  </section>`;
}
/* the tabs: the arrow keys, Home and End move along them (the chosen one is the one tab in the page's tab order) */
document.addEventListener('keydown',e=>{
  const t=e.target&&e.target.closest&&e.target.closest('.hm-tabs [role="tab"]');if(!t)return;
  const tabs=[...document.querySelectorAll('.hm-tabs [role="tab"]')],i=tabs.indexOf(t);let j=-1;
  if(e.key==='ArrowRight')j=(i+1)%tabs.length;else if(e.key==='ArrowLeft')j=(i-1+tabs.length)%tabs.length;else if(e.key==='Home')j=0;else if(e.key==='End')j=tabs.length-1;
  if(j<0)return;e.preventDefault();hmPick(tabs[j].dataset.id,'tab');const n=document.getElementById('hm-tab-'+tabs[j].dataset.id);if(n)try{n.focus();}catch(x){}
});
/* the chosen tab in sight when the row scrolls (a phone, or many regions) */
function hmTabSight(){const row=document.querySelector('.hm-tabs'),t=row&&row.querySelector('.hm-tab.on');if(!t||row.scrollWidth<=row.clientWidth)return;const l=t.offsetLeft-row.offsetLeft,r=l+t.offsetWidth;if(l<row.scrollLeft)row.scrollLeft=l-8;else if(r>row.scrollLeft+row.clientWidth)row.scrollLeft=r-row.clientWidth+8;}
function hmMapLabel(id){
  const m=HM.maps[id],ns=m?m.ns.filter(x=>!x.npc).map(x=>x.nm):[];
  return ns.length?`Map of ${regName(id)}, with ${list(ns.slice(0,12))}${ns.length>12?` and ${ns.length-12} more`:''}.`:`Map of ${regName(id)}.`;
}
/* every region, with room or not: chosen from here too */
function hmBrowse(where){
  const sel=hmSel(),L=HM.live;
  return `<div class="hm-br" id="hm-browse-${where}"><ul class="hm-br-l">${regionsForFounding().map(R=>{
    const c=L&&L.r[R.id]?L.r[R.id].n:0,dis=regDisabled(R.id),full=!dis&&regFull(R.id),on=R.id===sel;
    return `<li><button type="button" class="hm-br-b${on?' on':''}" data-act="hm-rc-to" data-id="${R.id}" data-from="list"${on?' aria-current="true"':''}${dis||full?' aria-disabled="true"':''}>
      <b>${esc(R.name)}${on?' <span class="chip ok">Chosen</span>':''}${R.id===(hmFrontier()||hmDef()||FIRST_REG)?` <span class="chip">${hmLab(R.id)==='frontier'?EFO_LAB.frontier:'Recommended'}</span>`:''}${full?' <span class="chip">Full</span>':''}${!full&&!dis?hmLabChip(R.id):''}${dis?` <span class="chip">${regLabel(R.id)}</span>`:''}</b>
      <span>${esc(R.short)}</span><span class="hint">${L?(c?`${fmt0(c)} ${c===1?'player nation':'player nations'}`:'No player nations yet'):''}${L?' · ':''}${regNpcNames(R).length} computer nations</span></button></li>`;}).join('')}</ul></div>`;
}
/* ── the map: the region's terrain from the baked maps, its land and capitals from home/map-<region> ── */
function hmGeoOf(id){
  if(HM.geo.has(id))return HM.geo.get(id);
  let v=null;
  try{const B=window.__edictum&&window.__edictum.maps,b=B&&B.v===1&&B.r&&Object.prototype.hasOwnProperty.call(B.r,id)?B.r[id]:null;
    if(b){const G=genGeom(b.c,b.r),T=mapUnpack(b,G);if(mapSum(T)===b.h)v={G,T,npc:Object.assign({},b.p)};}}catch(e){v=null;}
  if(!v&&id===REG.id)v={G:MAP,T:MAP.T,npc:Object.assign({},MAP.npcLoc)};
  if(v){HM.geo.set(id,v);if(HM.geo.size>3)HM.geo.delete(HM.geo.keys().next().value);}
  else hmGeoFetch(id);
  return v;
}
/* another region's map: since 14 Dec 2026 each region's is a file of its own and a page loads only its own before play
   (build.py, game_loader's '@map', which lists them all in window.__edictum.mapUrls). The region browser fetches one
   the first time it shows that region, and draws it once it is in; until then the panel says it is drawing the map. The
   nations on it (hmMapLoad) wait for it, as they are checked against it. A failed download is tried again a minute later. */
const HM_GEO_GET={};
function hmGeoFetch(id){
  const U=window.__edictum&&window.__edictum.mapUrls,url=U&&Object.prototype.hasOwnProperty.call(U,id)?U[id]:'';
  if(!url||HM_GEO_GET[id])return;
  let ok;const g=HM_GEO_GET[id]={wait:new Promise(r=>{ok=r;})};
  const s=document.createElement('script');s.src=url;s.async=true;
  const end=()=>{g.wait=null;ok();if(!HM.mapBusy[id]&&!S.nation&&hmSel()===id)render();};
  s.onload=end;
  s.onerror=()=>{s.remove();setTimeout(()=>{if(HM_GEO_GET[id]===g)delete HM_GEO_GET[id];},60000);end();};
  document.head.appendChild(s);
}
/* who holds each hex: runs of "owner*length" in base 36 (0 none, k the k-th of ns) */
function hmRle(s,N){const o=new Uint16Array(N);let p=0;for(const run of String(s||'').split(',')){if(!run)continue;const [a,b]=run.split('*'),v=parseInt(a,36),n=b==null?1:parseInt(b,36);if(!(n>0)||!(v>=0))return null;if(p+n>N)return null;if(v)o.fill(v,p,p+n);p+=n;}return o;}
function hmMapNorm(d,id){
  if(!d||typeof d!=='object'||d.v!==1)return null;
  const geo=hmGeoOf(id);if(!geo||d.c!==geo.G.COLS||d.r!==geo.G.ROWS)return null;
  const ns=(Array.isArray(d.ns)?d.ns:[]).slice(0,600).map(x=>({nm:typeof x.nm==='string'?x.nm.replace(/\s+/g,' ').trim().slice(0,40):'',col:safeColor(x.col,'#6F8A99'),cap:Number.isInteger(x.cap)&&x.cap>=0&&x.cap<geo.G.N?x.cap:-1,npc:!!x.npc}));
  const own=hmRle(d.o,geo.G.N);if(!own)return null;
  return {at:+d.at||0,ns,own};
}
function hmMapLoad(id){
  if(!id||HM.maps[id]||HM.mapBusy[id])return;
  const gw=!hmGeoOf(id)&&HM_GEO_GET[id]&&HM_GEO_GET[id].wait;
  if(gw){HM.mapBusy[id]=true;gw.then(()=>{HM.mapBusy[id]=false;hmMapLoad(id);if(!S.nation&&hmSel()===id)render();});return;}
  const fx=hmFixture();
  if(fx){const m=fx.maps&&fx.maps[id];HM.maps[id]=m?hmMapNorm(m,id):null;return;}
  const c=hmCacheGet(HM_MAP_LS+id,HM_MAP_TTL);if(c){const m=hmMapNorm(c,id);if(m){HM.maps[id]=m;return;}}
  if(!S.db||S.mode==='local')return;
  HM.mapBusy[id]=true;
  Promise.resolve().then(()=>S.db.doc('home/map-'+id).get()).then(s=>{
    const d=s&&s.exists?s.data():null;HM.mapBusy[id]=false;
    const m=d?hmMapNorm(d,id):null;HM.maps[id]=m;if(m)hmCacheSet(HM_MAP_LS+id,d);
    if(!S.nation&&hmSel()===id)render();
  },()=>{HM.mapBusy[id]=false;setTimeout(()=>{if(!HM.maps[id])delete HM.maps[id];},60000);});
}
const hmCss=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim();
function hmMapDraw(cv){
  const id=cv.dataset.hmMap,geo=hmGeoOf(id);if(!geo)return;
  const box=cv.parentElement,cw=box.clientWidth,ch=box.clientHeight;if(!cw||!ch)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);
  const g=cv.getContext('2d');if(!g)return;
  const {G,T}=geo,M=HM.maps[id]||null,own=M&&M.own,N=G.N;
  /* the frame: where the player nations are. The smallest view (from a quarter of the map across to all of it) that
     takes in most of their capitals (seven in ten, all of up to three), centred on them; with none, all the land. A
     region's nations are often spread wide, and at the whole map's scale a new nation's land is a speck. */
  const asp=cw/ch,caps=[];
  if(M)for(const x of M.ns)if(!x.npc&&x.cap>=0)caps.push([G.cx[x.cap],G.cy[x.cap]]);
  let vx=0,vy=0,w=G.W,h=G.H;
  const fit=(fw)=>{let ww=Math.min(G.W,fw),hh=ww/asp;if(hh>G.H){hh=G.H;ww=Math.min(G.W,hh*asp);}return [ww,hh];};
  const clampV=(x,y,ww,hh)=>[Math.max(0,Math.min(G.W-ww,x)),Math.max(0,Math.min(G.H-hh,y))];
  if(caps.length){
    const need=caps.length<=3?caps.length:Math.ceil(caps.length*.7);let pick=null;
    for(const f of [.26,.34,.45,.6,.8,1]){
      const [ww,hh]=fit(G.W*f);let best=null;
      for(const [cx,cy] of caps){const [x,y]=clampV(cx-ww/2,cy-hh/2,ww,hh),inn=caps.filter(([a,b])=>a>=x+ww*.06&&a<=x+ww*.94&&b>=y+hh*.08&&b<=y+hh*.92);if(!best||inn.length>best.inn.length)best={inn,ww,hh};}
      if(best.inn.length>=need||f===1){pick=best;break;}
    }
    const mx=pick.inn.reduce((t,c)=>t+c[0],0)/pick.inn.length,my=pick.inn.reduce((t,c)=>t+c[1],0)/pick.inn.length;
    [w,h]=[pick.ww,pick.hh];[vx,vy]=clampV(mx-w/2,my-h/2,w,h);
  }else{
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let i=0;i<N;i++)if(T[i]>=2){const x=G.cx[i],y=G.cy[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    if(x1>x0){[w,h]=fit(Math.max(x1-x0,(y1-y0)*asp)*1.06);[vx,vy]=clampV((x0+x1)/2-w/2,(y0+y1)/2-h/2,w,h);}else [w,h]=fit(G.W);
  }
  const s=cv.width/w,X=x=>(x-vx)*s,Y=y=>(y-vy)*s;
  const C=['--sea','--sea-2','--land','--hill','--mount'].map(hmCss);
  g.fillStyle=C[0]||'#b3cfd8';g.fillRect(0,0,cv.width,cv.height);
  const R=HEX_R*s*1.04,HW=HEX_W*s*0.52;
  const hex=(p,i)=>{const x=X(G.cx[i]),y=Y(G.cy[i]);p.moveTo(x,y-R);p.lineTo(x+HW,y-R/2);p.lineTo(x+HW,y+R/2);p.lineTo(x,y+R);p.lineTo(x-HW,y+R/2);p.lineTo(x-HW,y-R/2);};
  const inView=i=>{const x=G.cx[i],y=G.cy[i];return x>vx-HEX_W&&x<vx+w+HEX_W&&y>vy-HEX_R*2&&y<vy+h+HEX_R*2;};
  const P=[null,new Path2D(),new Path2D(),new Path2D(),new Path2D()];
  for(let i=0;i<N;i++){const t=T[i];if(t>=1&&t<=4&&inView(i))hex(P[t],i);}
  for(let t=1;t<=4;t++){g.fillStyle=C[t]||'#ccc';g.fill(P[t]);}
  {const coast=new Path2D(),half=HEX_R*.5;
    for(let i=0;i<N;i++){if(T[i]<2||!inView(i))continue;for(let d=0;d<6;d++){const j=G.nbr[i*6+d];if(j<0||T[j]>=2)continue;const dx=G.cx[j]-G.cx[i],dy=G.cy[j]-G.cy[i];if(Math.abs(dx)>HEX_W*2)continue;
      const l=Math.hypot(dx,dy)||1,mx=(G.cx[i]+G.cx[j])/2,my=(G.cy[i]+G.cy[j])/2,px=-dy/l*half,py=dx/l*half;coast.moveTo(X(mx+px),Y(my+py));coast.lineTo(X(mx-px),Y(my-py));}}
    g.lineWidth=Math.max(1,s*1.1);g.lineCap='round';g.strokeStyle=hmCss('--coast')||'#86a39d';g.stroke(coast);}
  const labels=[];
  if(own){
    const fills=new Map(),cnt=new Map(),sx=new Map(),sy=new Map();
    for(let i=0;i<N;i++){const o=own[i];if(!o||!M.ns[o-1])continue;cnt.set(o,(cnt.get(o)||0)+1);sx.set(o,(sx.get(o)||0)+G.cx[i]);sy.set(o,(sy.get(o)||0)+G.cy[i]);
      if(!inView(i))continue;let p=fills.get(o);if(!p)fills.set(o,p=new Path2D());hex(p,i);}
    /* a nation's own colour, lifted on the dark theme's map (a navy flag would vanish into its sea) */
    const ta=Number(hmCss('--terr-a'))||.5,dark=fgLum(hmCss('--paper')||'#e8eeeb')<.4,tone=c=>dark?hmShade(c,fgLum(c)<.45?.45:.15):c;
    for(const [o,p] of fills){const x=M.ns[o-1];g.globalAlpha=x.npc?(dark?ta*.7:.5):dark?Math.min(.92,ta+.3):.86;g.fillStyle=x.npc?x.col:tone(x.col);g.fill(p);}
    g.globalAlpha=1;
    /* the borders: every side of a held hex whose neighbour is someone else's (or no one's), a dark line under a light
       one on the light theme (a light one alone on the dark), so two nations side by side are always told apart */
    const half=HEX_R*.5,bw=Math.max(1.4*dpr,Math.min(3.2*dpr,s*1.8));g.lineCap='round';g.lineJoin='round';
    const edges=new Map();
    for(let i=0;i<N;i++){const o=own[i];if(!o||!inView(i))continue;
      for(let d=0;d<6;d++){const j=G.nbr[i*6+d];if(j<0||own[j]===o)continue;const dx=G.cx[j]-G.cx[i],dy=G.cy[j]-G.cy[i];if(Math.abs(dx)>HEX_W*2)continue;
        /* between two holders, each side once, and on the land only (a coast is drawn as a coast) */
        if(own[j]&&own[j]<o)continue;if(T[j]<2&&own[j]===0)continue;
        const l=Math.hypot(dx,dy)||1,mx=(G.cx[i]+G.cx[j])/2,my=(G.cy[i]+G.cy[j])/2,px=-dy/l*half,py=dx/l*half;
        const k=own[j]?0:o;let p=edges.get(k);if(!p)edges.set(k,p=new Path2D());p.moveTo(X(mx+px),Y(my+py));p.lineTo(X(mx-px),Y(my-py));}}
    for(const [o,p] of edges){
      const x=o?M.ns[o-1]:null;
      if(!dark){g.lineWidth=bw;g.strokeStyle=x?(x.npc?'rgba(30,40,40,.45)':hmShade(x.col,-.55)):'rgba(18,41,42,.78)';g.stroke(p);if(!x){g.lineWidth=Math.max(.8,bw*.38);g.strokeStyle='rgba(255,255,255,.75)';g.stroke(p);}}
      else{g.lineWidth=bw;g.strokeStyle=x?(x.npc?'rgba(255,255,255,.22)':hmShade(x.col,.6)):'rgba(235,245,240,.85)';g.stroke(p);}
    }
    for(const [o,n] of cnt){const x=M.ns[o-1];if(!x||!x.nm)continue;let cx=sx.get(o)/n,cy=sy.get(o)/n;if(x.cap>=0&&Math.hypot(cx-G.cx[x.cap],cy-G.cy[x.cap])>HEX_R*9){cx=G.cx[x.cap];cy=G.cy[x.cap];}labels.push({x,n,cx,cy,big:Math.sqrt(n)*HEX_W*s>110*dpr});}
  }
  /* the capitals: a ringed dot for a player's, a small one for a computer nation's */
  const ink=hmCss('--ink')||'#12292a',sheet=hmCss('--sheet')||'#fff',dot=Math.max(2.6,3.4*dpr);
  const marks=M?M.ns.map(x=>({x,c:x.cap})):Object.values(geo.npc).map(c=>({x:{npc:true},c}));
  for(const {x,c} of marks){if(!(c>=0)||!inView(c))continue;const px=X(G.cx[c]),py=Y(G.cy[c]);
    g.beginPath();g.arc(px,py,x.npc?dot*.6:dot,0,Math.PI*2);g.fillStyle=x.npc?ink:sheet;g.fill();if(!x.npc){g.lineWidth=Math.max(1.4,1.6*dpr);g.strokeStyle=ink;g.stroke();}}
  /* the names, biggest first, each where it does not cover another: its land's middle, else beside its capital */
  labels.sort((a,b)=>(a.x.npc?1:0)-(b.x.npc?1:0)||b.n-a.n);
  const boxes=[],fs=Math.round(12.5*dpr),fsN=Math.round(10.5*dpr);
  const fam=hmCss('--f-body')||'sans-serif';
  for(const L of labels){
    const npc=L.x.npc;g.font=`${npc?'italic 500':'650'} ${npc?fsN:fs}px ${fam}`;
    const tw=g.measureText(L.x.nm).width,th=(npc?fsN:fs)*1.15,cap=L.x.cap>=0?[X(G.cx[L.x.cap]),Y(G.cy[L.x.cap])]:null;
    /* a land wide enough carries its name in its middle; a smaller one has it under its capital, else above or beside */
    const tries=L.big||!cap?[[X(L.cx),Y(L.cy)]]:[];if(cap)tries.push([cap[0],cap[1]+th*.95],[cap[0],cap[1]-th*.95],[cap[0]+tw/2+dot*2.2,cap[1]],[cap[0]-tw/2-dot*2.2,cap[1]]);
    let at=null;
    for(const [tx,ty] of tries){const b=[tx-tw/2-3,ty-th/2-2,tx+tw/2+3,ty+th/2+2];if(b[0]<2||b[2]>cv.width-2||b[1]<2||b[3]>cv.height-2)continue;if(boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))continue;at=[tx,ty,b];break;}
    if(!at)continue;boxes.push(at[2]);
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=Math.max(2.5,3*dpr);g.strokeStyle=sheet;g.strokeText(L.x.nm,at[0],at[1]);g.fillStyle=npc?hmCss('--ink-2')||ink:ink;g.fillText(L.x.nm,at[0],at[1]);
  }
  cv.dataset.drawn=cv.dataset.k;
}
/* each picture once: a canvas the page redraws keeps its picture (renderPatch leaves it), and one drawn anew (a region
   chosen, its map arrived, the window resized, the theme changed) is copied from the last drawing of the same key */
const HM_PIC=new Map();
function hmMapsSoon(){requestAnimationFrame(()=>{try{hmTabSight();hmCarSync();}catch(e){}for(const cv of document.querySelectorAll('canvas.hm-cv')){
  const box=cv.parentElement,key=cv.dataset.k+'|'+box.clientWidth+'x'+box.clientHeight+'|'+(hmCss('--paper')||'');if(cv.dataset.pic===key)continue;
  const pic=HM_PIC.get(key);
  try{if(pic){cv.width=pic.width;cv.height=pic.height;cv.getContext('2d').drawImage(pic,0,0);}else{hmMapDraw(cv);const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);HM_PIC.set(key,c);if(HM_PIC.size>6)HM_PIC.delete(HM_PIC.keys().next().value);}}catch(e){}
  cv.dataset.pic=key;}});}
window.addEventListener('resize',()=>{if(!S.nation)hmMapsSoon();},{passive:true});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{hmMapsSoon();});}catch(e){}
/* a swipe across the map turns to the next region (phones); a short drag is a tap and does nothing */
document.addEventListener('pointerdown',e=>{const m=e.target.closest&&e.target.closest('#hm-map');HM.swipe=m?{x:e.clientX,y:e.clientY,t:Date.now()}:null;},{passive:true});
document.addEventListener('pointerup',e=>{const s=HM.swipe;HM.swipe=null;if(!s)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;if(Math.abs(dx)<44||Math.abs(dx)<Math.abs(dy)*1.4||Date.now()-s.t>900)return;hmStep(dx<0?1:-1);},{passive:true});
function hmStep(d){const L=hmRegions(),i=L.findIndex(R=>R.id===hmSel());if(L.length<2)return;hmPick(L[((i<0?0:i)+d+L.length)%L.length].id,'arrow');}
/* ── the quick founding card ── */
function hmQuickCard(){
  const d=S.draft,sel=hmSel(),block=hmBlocked(sel),wait=HM.wait;
  return `<section class="hm-qf" aria-labelledby="hm-qf-h"><form id="hm-form" novalidate>
    <div class="hm-qf-top"><h2 class="hm-qf-h" id="hm-qf-h">Found your nation</h2>
      <p class="hm-qf-reg">Founding in <b>${esc(regName(sel))}</b> <button type="button" class="linkish" data-act="hm-browse" data-v="card" aria-expanded="${HM.browse==='card'}" aria-controls="hm-browse-card">Change region</button></p></div>
    ${HM.browse==='card'?`<div data-hm-free>${hmBrowse('card')}</div>`:''}
    <div class="hm-pv" id="hm-pv" aria-label="Your future nation">${hmPreviewHTML()}</div>
    <div class="hm-qf-f">
      <div class="field"><label for="d-name">Name of your nation</label><div class="name-row"><input class="input" id="d-name" data-bind="d.name" value="${esc(d.name)}" maxlength="40" autocomplete="off" required><button type="button" class="btn ghost" data-act="suggest-name">Suggest</button></div></div>
      <div class="field"><label for="d-pretitle">Type of state</label>${pretitleSelect(d.pretitle,'d')}</div>
    </div>
    ${block?`<div class="hm-warn" role="alert"><p>${esc(block)} Choose another region to found your nation.</p><button type="button" class="btn ghost small" data-act="hm-browse" data-v="card">Choose another region</button></div>`:''}
    ${S.foundErr||HM.qErr?`<p class="err" role="alert">${esc(HM.qErr||S.foundErr)}</p>`:''}
    <button class="btn big hm-go-q" type="submit" id="found-btn"${block||wait?' aria-disabled="true"':''}><span class="hm-go-t">${wait==='quick'?'Founding…':'Quick Found'}</span><span class="hm-go-s" aria-hidden="true">${wait==='quick'?'':'Start playing in seconds →'}</span></button>
    <div class="hm-qf-alt"><button class="btn ghost hm-go-c" type="button" data-act="hm-custom"${block||wait?' aria-disabled="true"':''}>${wait==='custom'?'Opening…':'Customize first'}</button><p class="hm-qf-free">Free to play · No account needed</p></div>
    <p class="hint hm-qf-legal found-legal">${HOME_LEGAL}</p>
  </form></section>`;
}
/* ── the founding again, at the foot of the page, for a visitor who read on: the same draft and the same buttons ── */
function hmCtaInner(){
  const d=S.draft,block=hmBlocked(hmSel());
  return `<div class="flag-frame hm-cta-flag">${flagSVG(d.flag,'Your flag')}</div>
    <div class="hm-cta-t"><h2 class="hm-cta-h" id="hm-cta-h">Your nation is waiting.</h2><p>Found ${esc(foundNm(d))} in ${esc(regName(hmSel()))}, and its first edict is on your desk in a minute.</p></div>
    <div class="hm-cta-go"><button type="button" class="btn big hm-go-q" data-act="hm-quick"${block||HM.wait?' aria-disabled="true"':''}><span class="hm-go-t">Quick Found</span></button><button type="button" class="btn ghost hm-go-c" data-act="hm-custom"${block||HM.wait?' aria-disabled="true"':''}>Customize first</button><p class="hm-qf-free">Free to play · No account needed</p></div>`;
}
/* ── the nation being drafted, as it would be founded ──
   Its flag: one drawn at random for this draft (Surprise me's own generator, from a random seed kept in the draft, d.fs),
   so no two newcomers who leave the flag alone found under the same one. It stays while the name is typed, and goes only
   when the visitor designs a flag of their own in the charter (the draft's flag is then neither the default nor this
   one, d.fa). found() gives one too (the charter opened straight away, Start over without a flag of its own). */
/* On this computer's test hosts (127.0.0.1, localhost) a new nation keeps the charter's fixed defaults, as FIRST_REG keeps
   Meridian there: the browser suites count on them (the crown, the President, the tricolour). A suite that tests the
   drawing sets window.EDICTUM_RANDOM_FACTS. */
const HM_RANDOM=(()=>{try{return !!window.EDICTUM_RANDOM_FACTS||!/^(127\.0\.0\.1|localhost)$/.test(location.hostname);}catch(e){return true;}})();
function hmAutoFlag(){
  const d=S.draft;if(!d||!HM_RANDOM)return;
  hmAutoFacts();
  const cur=JSON.stringify(d.flag);
  if(d.fa&&cur===d.fa)return;
  if(cur!==JSON.stringify(DEF_FLAG))return;
  if(!(d.fs>0))d.fs=1+Math.floor(Math.random()*2147483646);
  try{const f=flagNorm(fgSurprise('d',0,d.fs));d.flag=f;d.fa=JSON.stringify(f);}catch(e){}
}
/* The facts of a new nation left as the charter offers them are drawn at random for the draft too (from the same seed as
   its flag, d.fs, so they hold still while the name is typed): its capital (from the city names' roots and endings),
   motto, leader's title (one that suits its type of state), currency and national animal (one the banknotes can draw).
   A field the visitor writes is theirs; the draft remembers what it drew (d.fx) to tell the two apart. The capital it
   drew goes on the record as capA, so the tutorial's "Name your first city" still waits for a name of the player's own,
   as it did for Port Alder (capHolder). Strength Through Paperwork is still among the mottos, for its achievement. */
const FX_VIRTUE=['Liberty','Order','Unity','Honour','Labour','Progress','Faith','Courage','Prosperity','Justice','Wisdom','Harmony','Industry','Valour','Truth','Patience','Duty','Hope','Reason','Fortune','Freedom','Peace','Diligence','Kinship','Thrift','Vigilance','Mercy','Resolve','Knowledge','Tradition','Plenty','Endurance','Grace','Loyalty','Enterprise','Learning','Concord','Fortitude'];
const FX_MOTTO=[(a,b)=>`${a} and ${b}`,(a,b)=>`${a} and ${b}`,a=>`${a} Above All`,(a,b)=>`Through ${a}, ${b}`,a=>`Strength Through ${a}`,(a,b)=>`${a} Before ${b}`,(a,b)=>`By ${a} and ${b}`,(a,b,c)=>`${a}, ${b}, ${c}`,a=>`In ${a} We Trust`,(a,b)=>`From ${a}, ${b}`,a=>`${a} in All Things`,a=>`For ${a}`,(a,b)=>`Neither ${a} nor ${b} Alone`,a=>`Ever ${a}`];
const FX_MOTTO_ODD=['Strength Through Paperwork','Forms in Triplicate','Onward, Mostly','Measure Twice','Tea Before Treaties','Never Knowingly Hurried','Quietly Magnificent','Rain or Shine','Steady as the Tide','Much Obliged','Mind the Gap Year','Ask Again Tomorrow','Small but Persistent','Better Late than Never','Keep Calm and File On','All Hands, Mostly'];
const FX_CUR=['crown','mark','florin','ducat','thaler','sol','real','dinar','lira','guilder','shilling','franc','krona','peso','leu','lev','escudo','riyal','talent','sovereign','noble','groat','denar','obol','solidus','scudo','tael','dram','forint','pound','dollar','ruble','rand','kuna','penny','zecchino','reis','bezant','sterling','anchor','acorn','lantern'];
const FX_ANIMAL=['owl','eagle','falcon','kestrel','osprey','condor','swan','pelican','lion','lynx','tiger','leopard','jaguar','wolf','fox','bear','panda','horse','camel','whale','dolphin','orca','salmon','pike','sturgeon','otter','badger','beaver','seal','hare','marten','stoat','tortoise','gecko','crocodile','salamander','bull','bison','ibex','yak','ram','stag','elk','moose','reindeer','gazelle','bee','beetle','dragonfly','butterfly'];
const FX_LEAD={crown:['Prime Minister','Chancellor','First Minister','Lord Chancellor','Grand Vizier','Steward','Regent','Lord Treasurer'],rep:['President','Chancellor','Premier','Consul','First Citizen','Chief Minister','Prime Minister','Speaker','First Secretary','Grand Pensionary'],faith:['High Priest','Archbishop','Grand Abbot','Patriarch'],town:['Mayor','Burgomaster','Provost','Alderman'],colony:['Governor','Administrator','Commissioner']};
const FX_DEF={capital:'Port Alder',motto:'Strength Through Paperwork',leader:'President',currency:'crown',animal:'otter'};
function fxLeadKind(pt){const p=String(pt||'');return /Theocracy|Holy/.test(p)?'faith':/Borough/.test(p)?'town':/Colony|Protectorate/.test(p)?'colony':/Kingdom|Queendom|Empire|Duchy|Principality|Sultanate|Dominion/.test(p)?'crown':'rep';}
function fxDraw(seed,pt){
  const r=rng(seed>>>0),pk=a=>a[Math.floor(r()*a.length)];
  const taken=new Set();try{for(const x of allNations())if(x.n&&x.n.capital)taken.add(String(x.n.capital).toLowerCase());}catch(e){}
  let capital='';for(let k=0;k<12&&(!capital||taken.has(capital.toLowerCase()));k++){const root=pk(CITY_ROOTS),end=pk(CITY_ENDS),x=r();capital=(x<.14?'Port ':x<.2?'New ':x<.24?'Fort ':x<.27?'Saint ':'')+root+end;}
  const v=FX_VIRTUE.slice(),a=v.splice(Math.floor(r()*v.length),1)[0],b=v.splice(Math.floor(r()*v.length),1)[0],c=v[Math.floor(r()*v.length)];
  const motto=r()<.22?pk(FX_MOTTO_ODD):pk(FX_MOTTO)(a,b,c);
  const currency=pk(FX_CUR),animal=pk(FX_ANIMAL),lr=rng((seed^0x9e3779b9)>>>0),lp=FX_LEAD[fxLeadKind(pt)];
  return {capital,motto,leader:lp[Math.floor(lr()*lp.length)],currency,animal};
}
function hmAutoFacts(){
  const d=S.draft;if(!d)return;
  if(!(d.fs>0))d.fs=1+Math.floor(Math.random()*2147483646);
  const fx=d.fx&&typeof d.fx==='object'?d.fx:(d.fx={});
  /* drawn once for this seed (Regenerate draws a new one): the region's capitals coming in later never change them */
  if(!d.fxd||d.fxd.s!==d.fs)d.fxd=Object.assign({s:d.fs},fxDraw(d.fs,d.pretitle));
  const drawn=Object.assign({},d.fxd,{leader:fxDraw(d.fs,d.pretitle).leader});
  for(const k of Object.keys(FX_DEF)){const cur=String(d[k]==null?'':d[k]).trim();if(cur===FX_DEF[k]||cur===''&&k!=='motto'||cur===fx[k]){d[k]=drawn[k];fx[k]=drawn[k];}}
}
/* the capital is still the one the game gave the nation (Port Alder, or the one drawn for it): a placeholder to name */
function capHolder(n){return !!n&&(!n.capital||n.capital===TUT_CAP0||!!n.capA&&n.capital===n.capA);}
NORM_HOOKS.push((n,d)=>{const c=d&&d.capA;if(typeof c==='string'&&c&&c.length<=40)n.capA=c;});
/* Regenerate: another nation to found, drawn afresh: a new name (unless locked: a name the visitor typed is locked until
   they unlock it), a new flag (unless locked, or designed in the charter), new facts, and founding principles answered
   at random (the charter shows them). Each press is counted for the visit statistics (nation_regenerate). */
const hmLockedN=d=>d.lockN===true||d.lockN!==false&&d.nmAuto===false;
function hmRegen(){
  const d=S.draft;if(!d)return;
  d.fs=1+Math.floor(Math.random()*2147483646);
  if(!hmLockedN(d)){d.name=nameIdea(d.name);d.nmAuto=true;d.lockN=undefined;if(!d.demonymTouched)d.demonym=demonymOf(d.name);}
  if(d.ptAuto!==false)d.pretitle=ptDraw(d.pretitle);
  if(!d.lockF){const cur=JSON.stringify(d.flag);if(!d.fa||cur===d.fa){d.flag=clone(DEF_FLAG);d.fa='';}}
  d.answers=d.answers.map(()=>Math.floor(Math.random()*3));
  HM.regen=(HM.regen||0)+1;HM.spin=Date.now();
  hmAutoFlag();S.foundErr='';hmStat('nation_regenerate',{n:HM.regen});
  render();
  /* a field the visitor typed in keeps its own value through a redraw: set it */
  const f=document.getElementById('d-name');if(f&&f.value!==d.name)f.value=d.name;
}
const HM_LOCK_SVG=on=>`<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="${on?'M5 7V5a3 3 0 0 1 6 0v2':'M5 7V5a3 3 0 0 1 5.8-1'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
function hmPreviewHTML(){
  hmAutoFlag();
  const d=S.draft,{s}=foundStats(d.answers),nm=d.name.trim()||'Unnamed';
  const lN=hmLockedN(d),lF=!!d.lockF,spin=HM.spin&&Date.now()-HM.spin<900?' hm-spin':'';
  return `<div class="hm-pv-fw${spin}"><div class="flag-frame hm-pv-flag">${flagSVG(d.flag,'Your flag')}</div><button type="button" class="hm-lock${lF?' on':''}" data-act="hm-lock" data-k="f" aria-pressed="${lF}" aria-label="${lF?'Unlock the flag':'Lock the flag'}" title="${lF?'Flag locked: Regenerate keeps it':'Lock the flag'}" data-hm-free>${HM_LOCK_SVG(lF)}</button></div>
    <div class="hm-pv-id${spin}"><div class="hm-pv-row"><p class="hm-pv-pre">Your future nation · The ${esc(d.pretitle)} of</p><button type="button" class="hm-regen" data-act="hm-regen" data-hm-free><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 4h3.5l5.5 8H14M2 12h3.5L7.3 9.4M9.2 6.6 11 4h3M12 2l2 2-2 2M12 10l2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Regenerate</button></div>
      <p class="hm-pv-nm"><span>${esc(nm)}</span><button type="button" class="hm-lock${lN?' on':''}" data-act="hm-lock" data-k="n" aria-pressed="${lN}" aria-label="${lN?'Unlock the name':'Lock the name'}" title="${lN?'Name locked: Regenerate keeps it':'Lock the name'}" data-hm-free>${HM_LOCK_SVG(lN)}</button></p>
      <p class="hm-pv-reg"><span class="hm-ic ai-land" aria-hidden="true"></span>${esc(regName(hmSel()))} · capital ${esc(d.capital.trim()||'to be named')}</p>
      <p class="hm-pv-mot">${d.motto.trim()?`“${esc(d.motto.trim())}”`:''}${d.motto.trim()?' · ':''}${esc(d.leader.trim()||'Leader')} · the ${esc(d.currency.trim()||'crown')} · the ${esc(d.animal.trim()||'otter')}</p>
      <dl class="hm-pv-fr"><div><dt>Civil rights</dt><dd>${CR_DESC[descIdx(s.civil)]}</dd></div><div><dt>Economy</dt><dd>${EC_DESC[descIdx(ecoStrength(s))]}</dd></div><div><dt>Political freedom</dt><dd>${PF_DESC[descIdx(s.pol)]}</dd></div></dl></div>`;
}
/* ── what you do in Edictum: a card for each thing, with a picture of it from the game ── */
/* six pictures of the game as players see it (src/home/<name>.webp, served as /home/<name>.webp, each 960 × 600, with a
   <name>-dark.webp where the game was pictured in its dark theme too): [icon, title, words, picture] */
const HOME_SHOW=[
  ['pass','Write your own script','Give your nation an alphabet of its own in the Script Studio: draw every letter, then sign its papers, banknotes and motto in it.','script',0],
  ['exp','Land on the Moon','Run a space agency, send out expeditions and settle a colony on a Moon that every region shares.','space',0],
];
/* the carousel under them: ten more screens, one step every HM_CAR_MS (none while the reader holds it, has paused it, or
   prefers less motion), a slide with a gentle ease, the arrows at either end, a swipe on a phone */
const HOME_CAR=[
  ['law','A funny edict','Rule on over 3,800 edicts, each one written for your nation, from the grave to the absurd.','edict',1],
  ['found','Your nation’s page','Its flag, motto, leader, freedoms and factbook, as every other player sees it.','nation',0],
  ['cab','Run the government','Appoint a cabinet, set taxes and the budget, and keep the approval to stay in office.','government',0],
  ['eco','A national fingerprint','Twenty census scores drawn as petals: what makes your nation unlike any other, at a glance.','stats',0],
  ['cur','Print your own money','Design your banknotes and coins in the Note Studio, from the portrait to the security thread.','notes',0],
  ['mus','Fill a museum','Dig up artefacts, earn them through history, and put the best on show to draw the crowds.','museum',0],
  ['pass','Stamp your passport','Design your passport, and collect an entry stamp from every nation whose page you open.','passport',0],
  ['bld','Build your cities','Found cities on your land, raise their buildings and watch their skylines grow.','city',0],
  ['gov','Vote in the Assembly','Vote on your region’s resolutions, and argue them out on its message board.','assembly',0],
  ['flag','Design your flag','Lay out your flag in the Flag Studio, charge by charge and colour by colour.','flag',0],
];
const HM_CAR_MS=15000;
function hmCardHTML([k,h,t,img,dk],big){
  const alt=`${esc(h)}: a screen from the game`;
  return `<li class="hm-card${big?' hm-card-big':''}">${big?'<span class="hm-card-tag">Only in Edictum</span>':''}<button type="button" class="hm-card-pic" data-act="hm-zoom" data-img="${img}" aria-label="Enlarge: ${esc(h)}" data-hm-free><img class="hm-card-img${dk?' hm-lt':''}" src="/home/${img}.webp" width="960" height="600" alt="${alt}" loading="lazy" decoding="async">${dk?`<img class="hm-card-img hm-dk" src="/home/${img}-dark.webp" width="960" height="600" alt="${alt}" loading="lazy" decoding="async">`:''}<span class="hm-card-zoom" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16"><path d="M10 2h4v4M14 2 9.5 6.5M6 14H2v-4M2 14l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button><div class="hm-card-b"><h3 class="hm-card-h"><span class="hm-ic ai-${k}" aria-hidden="true"></span>${esc(h)}</h3><p>${esc(t)}</p></div></li>`;
}
/* The enlarged view: a dialog over the page with the picture at the size it was taken (/home/zoom/<name>.webp, fetched
   only now), its title and words, the previous and next of all twelve, and Escape, the close button or a click beside
   it to leave. The arrow keys move through them too. */
const hmZoomList=()=>HOME_SHOW.concat(HOME_CAR);
function hmZoomDark(){const t=themePref();return t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches;}
function hmZoom(img){
  const L=hmZoomList(),i=L.findIndex(c=>c[3]===img);if(i<0)return;
  let dlg=document.getElementById('hm-zoom');
  if(!dlg){dlg=document.createElement('dialog');dlg.id='hm-zoom';dlg.className='hm-zoom';dlg.setAttribute('aria-labelledby','hm-zoom-h');document.body.appendChild(dlg);
    dlg.addEventListener('click',e=>{if(e.target===dlg){dlg.close();return;}const b=e.target.closest('[data-zm]');if(!b)return;const k=b.dataset.zm;if(k==='x')dlg.close();else hmZoomStep(+k);});
    dlg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();hmZoomStep(1);}else if(e.key==='ArrowLeft'){e.preventDefault();hmZoomStep(-1);}});
    dlg.addEventListener('close',()=>{const back=document.querySelector(`[data-act="hm-zoom"][data-img="${dlg.dataset.img}"]`);HM.carHold=false;if(back)try{back.focus({preventScroll:true});}catch(e){}});}
  const [k,h,t,pic,dk]=L[i],src=`/home/zoom/${pic}${dk&&hmZoomDark()?'-dark':''}.webp`;
  dlg.dataset.img=pic;
  dlg.innerHTML=`<figure class="hm-zoom-f"><img src="${src}" alt="${esc(h)}: a screen from the game"><figcaption><span class="hm-zoom-n">${i+1} of ${L.length}</span><h2 class="hm-zoom-h" id="hm-zoom-h"><span class="hm-ic ai-${k}" aria-hidden="true"></span>${esc(h)}</h2><p>${esc(t)}</p></figcaption></figure>
    <button type="button" class="hm-zoom-x" data-zm="x" aria-label="Close">×</button>
    <button type="button" class="hm-zoom-a hm-zoom-p" data-zm="-1" aria-label="Previous screen">‹</button><button type="button" class="hm-zoom-a hm-zoom-q" data-zm="1" aria-label="Next screen">›</button>`;
  HM.carHold=true;
  if(!dlg.open){try{dlg.showModal();}catch(e){dlg.setAttribute('open','');}}
  const x=dlg.querySelector('.hm-zoom-x');if(x)try{x.focus({preventScroll:true});}catch(e){}
  hmStat('screenshot_open',{n:i+1});
}
function hmZoomStep(d){const dlg=document.getElementById('hm-zoom');if(!dlg)return;const L=hmZoomList(),i=L.findIndex(c=>c[3]===dlg.dataset.img);hmZoom(L[(i+d+L.length)%L.length][3]);}
/* the ten from the one at HM.car on, so the first on screen is always the first in the list (a redraw keeps the place) */
function hmCarCards(){const n=HOME_CAR.length,i=((HM.car||0)%n+n)%n;return HOME_CAR.slice(i).concat(HOME_CAR.slice(0,i)).map(c=>hmCardHTML(c,false)).join('');}
function hmShowcase(){
  const n=HOME_CAR.length,i=((HM.car||0)%n+n)%n;
  return `<section class="hm-show" aria-labelledby="hm-show-h"><div class="hm-show-head"><p class="eyebrow">The game</p><h2 class="hm-show-h" id="hm-show-h">What you do in Edictum</h2><p class="lede">${esc(HOME_LEDE)}</p></div>
    <ul class="hm-cards">${HOME_SHOW.map(c=>hmCardHTML(c,true)).join('')}</ul>
    <div class="hm-car" id="hm-car" role="region" aria-roledescription="carousel" aria-label="More of the game" data-hm-free>
      <button type="button" class="hm-car-arr hm-car-prev" data-act="hm-car" data-d="-1" aria-label="Previous screen"><span aria-hidden="true">‹</span></button>
      <div class="hm-car-vp"><ul class="hm-car-track" id="hm-car-track" aria-live="${HM.carStop?'polite':'off'}">${hmCarCards()}</ul></div>
      <button type="button" class="hm-car-arr hm-car-next" data-act="hm-car" data-d="1" aria-label="Next screen"><span aria-hidden="true">›</span></button>
      <div class="hm-car-foot"><span class="hm-car-n" id="hm-car-n" aria-live="off">${i+1} of ${n}</span><span class="hm-car-bar${HM.carStop?' off':''}" id="hm-car-bar" aria-hidden="true"><i></i></span>
        <button type="button" class="hm-ib hm-car-stop" data-act="hm-car-stop" aria-pressed="${!!HM.carStop}" aria-label="${HM.carStop?'Play the screens':'Pause the screens'}"><span aria-hidden="true">${HM.carStop?'▶':'❚❚'}</span></button></div>
    </div>
    <p class="hm-free">${esc(HOME_FREE)}</p><p class="found-how">New to Edictum? <button type="button" class="linkish" data-act="found-help">Read how to play</button></p></section>`;
}
/* one step along: the track slides by one card, then is drawn afresh from the next one with no slide, so it never runs out */
function hmCarGo(d){
  const tr=document.getElementById('hm-car-track');if(!tr||HM.carBusy)return;
  const first=tr.firstElementChild;if(!first)return;
  const gap=parseFloat(getComputedStyle(tr).columnGap||getComputedStyle(tr).gap)||18,step=first.getBoundingClientRect().width+gap,n=HOME_CAR.length;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='reduce';
  const done=()=>{hmCarPos();hmCarBar();HM.carAt=Date.now();HM.carBusy=false;};
  HM.carBusy=true;
  if(calm){HM.car=((HM.car||0)+d+n)%n;tr.innerHTML=hmCarCards();done();return;}
  const ease='transform .75s cubic-bezier(.22,.8,.2,1)';
  if(d>0){
    tr.style.transition=ease;tr.style.transform=`translateX(${-step}px)`;tr.classList.add('hm-moving');
    /* the page may have been drawn again meanwhile: the track on screen now is the one to set */
    setTimeout(()=>{HM.car=((HM.car||0)+1)%n;const t=document.getElementById('hm-car-track')||tr;t.style.transition='none';t.innerHTML=hmCarCards();t.style.transform='';void t.offsetWidth;t.style.transition='';t.classList.remove('hm-moving');done();},780);
  }else{
    HM.car=((HM.car||0)-1+n)%n;tr.style.transition='none';tr.innerHTML=hmCarCards();tr.style.transform=`translateX(${-step}px)`;void tr.offsetWidth;
    tr.style.transition=ease;tr.style.transform='';tr.classList.add('hm-moving');
    setTimeout(()=>{const t=document.getElementById('hm-car-track')||tr;if(t!==tr)t.innerHTML=hmCarCards();t.style.transition='';t.style.transform='';t.classList.remove('hm-moving');done();},780);
  }
}
/* the thin line under the screens fills over the fifteen seconds to the next one */
function hmCarBar(){const b=document.getElementById('hm-car-bar');if(!b)return;b.classList.remove('run');b.style.setProperty('--d','0ms');void b.offsetWidth;if(!HM.carStop)b.classList.add('run');}
/* after a redraw (which draws the bar afresh), the bar picks up where the fifteen seconds stand */
function hmCarPos(){
  const c=document.getElementById('hm-car'),el=document.getElementById('hm-car-n');if(!c||!el)return;
  const n=HOME_CAR.length,per=Math.max(1,Math.min(n,parseInt(getComputedStyle(c).getPropertyValue('--per'),10)||1)),a=((HM.car||0)%n+n)%n+1,b=(a+per-2)%n+1;
  const t=per>1?`${a}–${b} of ${n}`:`${a} of ${n}`;if(el.textContent!==t)el.textContent=t;
}
window.addEventListener('resize',()=>{try{hmCarPos();}catch(e){}},{passive:true});
function hmCarSync(){hmCarPos();const b=document.getElementById('hm-car-bar');if(!b)return;b.classList.toggle('held',!!HM.carHold);if(HM.carStop||b.classList.contains('run')||!HM.carAt)return;b.style.setProperty('--d',`-${Math.max(0,Date.now()-HM.carAt)}ms`);b.classList.add('run');}
setInterval(()=>{
  if(S.nation||S.foundFull||S.foundHelp||document.hidden||HM.carStop||HM.carHold)return;
  const car=document.getElementById('hm-car');if(!car)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='reduce')return;
  /* only while it is on screen */
  const r=car.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight){HM.carAt=Date.now();return;}
  if(!HM.carAt){HM.carAt=Date.now();hmCarBar();return;}
  if(Date.now()-HM.carAt>=HM_CAR_MS)hmCarGo(1);
},500);
for(const [t,v] of [['pointerover',true],['pointerout',false],['focusin',true],['focusout',false]])document.addEventListener(t,e=>{
  const c=e.target&&e.target.closest&&e.target.closest('#hm-car');if(!c)return;
  if(!v&&e.relatedTarget&&c.contains(e.relatedTarget))return;
  HM.carHold=v;const b=document.getElementById('hm-car-bar');if(b)b.classList.toggle('held',v);
  if(!v){/* the fifteen seconds start again from where the bar stood */}
});
document.addEventListener('pointerdown',e=>{const v=e.target.closest&&e.target.closest('.hm-car-vp');HM.carSw=v?{x:e.clientX,y:e.clientY,t:Date.now()}:null;},{passive:true});
document.addEventListener('pointerup',e=>{const s0=HM.carSw;HM.carSw=null;if(!s0)return;const dx=e.clientX-s0.x,dy=e.clientY-s0.y;if(Math.abs(dx)<44||Math.abs(dx)<Math.abs(dy)*1.4||Date.now()-s0.t>900)return;HM.carSwiped=Date.now();hmCarGo(dx<0?1:-1);},{passive:true});
/* ── the page ── */
function hmThemeBtn(){
  const t=themePref(),dark=t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches;
  return `<button type="button" class="hm-theme" data-act="hm-theme" aria-label="${dark?'Switch to the light theme':'Switch to the dark theme'}" title="${dark?'Light theme':'Dark theme'}" data-hm-free><span class="hm-theme-i" aria-hidden="true">${dark?'☀':'☾'}</span></button>`;
}
function hmView(){
  hmLoad();const sel=hmSel();hmMapLoad(sel);
  if(!HM.viewed){HM.viewed=true;hmStat('homepage_view',{});}
  setTimeout(hmMapsSoon,0);
  if(!foundWarm.on)setTimeout(foundWarm,0);
  try{if(sessionStorage.getItem(HM_PEND))setTimeout(hmResume,0);}catch(e){}
  return `<div class="found hm">
    <header class="found-head hm-head"><span class="wordmark">Edictum</span><span class="brand-sub">A nation simulator</span>
      <nav class="hm-nav" aria-label="Edictum"><button type="button" class="linkish" data-act="found-help">How to play</button></nav>${hmThemeBtn()}</header>
    ${hmLiveBar()}
    <div class="hm-main">
      <div class="hm-col hm-col-a">
        <div class="hm-hero"><p class="eyebrow">A free multiplayer nation simulator</p><h1 class="display hm-h1">${esc(HOME_H1)}</h1><p class="lede hm-sub">${esc(HOME_SUB)}</p></div>
        ${hmStats()}
        ${hmQuickCard()}
      </div>
      <div class="hm-col hm-col-b">
        ${hmCarousel()}
        <section class="hm-try edict" id="hm-try" aria-labelledby="hm-try-h" data-hm-free>${homeTryHTML()}</section>
      </div>
    </div>
    ${hmShowcase()}
    <section class="hm-cta" id="hm-cta" aria-labelledby="hm-cta-h">${hmCtaInner()}</section>
    <p class="boot-legal hm-legal"><a href="/privacy">Privacy notice</a> · <a href="/terms">Terms of use</a> · <a href="/pricing">Prices</a> · <a href="/refunds">Refund policy</a> · <a href="/privacidad" lang="es">Aviso de privacidad</a> · <a href="/terminos" lang="es">Términos de uso</a></p>
  </div>`;
}
/* a step of the front page for the visit statistics (consent first: src/shim.js, edictumStat, which sends nothing
   without it), numbers only. The page draws before the adapter has loaded: a step taken by then waits for it. */
const HM_STATQ=[];
/* the same steps on a new visitor's first visit, for the game's own count: a day's totals, nothing about the visitor
   (src/shim.js edictumVisit, functions/visits.js). What comes before the adapter has loaded waits in edictumVisitQ. */
const HM_VIS={homepage_view:'look',region_select:'region',quick_found_click:'quick',customize_click:'form'};
function hmVisit(k){try{if(typeof window.edictumVisit==='function')window.edictumVisit(k);else if(!S.nation||k[0]==='f'){const q=window.edictumVisitQ||(window.edictumVisitQ=[]);if(q.length<20)q.push(k);}}catch(e){}}
function hmStat(name,p){
  if(HM_VIS[name]){hmVisit(HM_VIS[name]);if(HM_VIS[name]==='quick'||HM_VIS[name]==='form')hmVisit('go');}
  if(typeof window.edictumStat!=='function'){if(HM_STATQ.length<20)HM_STATQ.push([name,p||{}]);if(HM_STATQ.length===1)hmStatLater(0);return;}
  try{window.edictumStat(name,p||{});}catch(e){}
}
function hmStatLater(k){setTimeout(()=>{if(typeof window.edictumStat==='function'){setTimeout(()=>{for(const [n,p] of HM_STATQ.splice(0))try{window.edictumStat(n,p);}catch(e){}},1500);return;}if(k<30)hmStatLater(k+1);},1000);}
/* ── founding from the front page ──
   Both buttons found with the game's own found() and charter: Quick Found fills in the rest as the charter would (its
   defaults, and a flag from Surprise me rather than everyone's same tricolour), Customize first opens the charter.
   In another region than this page's, the draft is kept and the page reloads there to carry on (hmResume). */
function hmGoRegion(id,act){
  draftKeep(id);
  try{localStorage.setItem('statehood.region',id);sessionStorage.setItem(HM_PEND,JSON.stringify({a:act,reg:id,t:Date.now()}));}catch(e){}
  HM.wait=act;HM.leaving=true;render();location.reload();
}
function hmReady(act){
  const sel=hmSel(),block=hmBlocked(sel);
  if(block){HM.qErr=block+' Choose another region to found your nation.';HM.browse='card';render();return false;}
  if(sel!==REG.id){hmGoRegion(sel,act);return false;}
  return true;
}
function hmQuick(){
  if(HM.wait)return;
  const nm=S.draft.name.trim();
  if(nm.length<2){S.foundErr='Give your nation a name of at least two characters.';render();const el=document.getElementById('d-name');if(el)el.focus();return;}
  if(!hmReady('quick'))return;
  /* a name they never typed gives way to a free one where it is taken: the page's own form suggests without knowing */
  if(S.draft.nmAuto&&nameTaken(nm,REG.id)){S.draft.name=nameIdea(nm);if(!S.draft.demonymTouched)S.draft.demonym=demonymOf(S.draft.name);}
  /* counted on the page that founds (after the reload into another region, not before it, where it could be lost) */
  hmStat('quick_found_click',{});
  hmAutoFlag();
  hmPath('q');found();
}
function hmCustom(){
  if(HM.wait)return;
  if(!hmReady('custom'))return;
  hmStat('customize_click',{});
  hmEngage();hmPath('c');S.foundFull=true;S.foundErr='';render();window.scrollTo(0,0);
  const h=document.querySelector('.found-intro h1');if(h){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true});}catch(e){}}
}
/* which way this browser's next nation was founded (q quick, c the charter), for the founding funnel's statistics */
function hmPath(p){try{sessionStorage.setItem('edictum.fpath',p);}catch(e){}}
function hmPathOf(n){const k='edictum.fpath.'+(+n.founded||0);try{let v=localStorage.getItem(k);if(!v){v=sessionStorage.getItem('edictum.fpath')||'';if(v&&n.founded&&Date.now()-n.founded<60000){localStorage.setItem(k,v);sessionStorage.removeItem('edictum.fpath');}}return v||'';}catch(e){return '';}}
/* after the reload into the chosen region: carry on where the visitor left off */
function hmResume(){
  let p=null;try{p=JSON.parse(sessionStorage.getItem(HM_PEND)||'null');}catch(e){}
  /* the page that asked is still here until its reload goes through: the step waits for the page of its region */
  if(!p||HM.leaving||p.reg!==REG.id&&Date.now()-(+p.t||0)<120000)return;
  if(S.nation||p.reg!==REG.id||!(Date.now()-(+p.t||0)<120000)){try{sessionStorage.removeItem(HM_PEND);}catch(e){}return;}
  /* the region's availability first: wait for it (a closed region says so on the card) */
  if(S.mode==='world'&&!RCTRL.ready)return;
  try{sessionStorage.removeItem(HM_PEND);}catch(e){}
  HM.sel=REG.id;
  if(p.a==='custom')hmCustom();else hmQuick();
}
/* ── the founding form the page came with (28 December 2026; src/early-form.js, build.py's EARLY) ──
   The page has the form from its first paint and the visitor fills it in while the game downloads. As the game starts
   (start, before its first drawing) hmTake() puts what they typed and chose in the draft. A button pressed by then shows
   "Founding…" still, and its step is taken as soon as this page would take it well: a press here can come before the game
   has signed in, when it does not know yet which regions are open and which one it recommends (hmSel), nor who has the name.
   hmEarlyGo waits for those, HM_EARLY_MS at most, or not at all where the game plays offline; the region's own records
   are found()'s to wait for, as with any press. */
const HM_EARLY_MS=15000;
function hmTake(){
  let v=null;try{const F=window.__edictum&&window.__edictum.form;v=F?F.take():null;}catch(e){}
  /* a returning player's draft is not even looked at: reading it makes it (draftLater) */
  if(!v||S.nation||OBS||PV||FR_IN)return;
  const d=S.draft;if(!d)return;
  const nm=String(v.name||'').slice(0,40);
  if(nm!==d.name||v.typed){d.name=nm;d.nmAuto=!v.typed;if(!d.demonymTouched)d.demonym=demonymOf(nm);}
  if(PRETITLES.includes(v.type)&&(v.picked||v.type!==d.pretitle)){d.pretitle=v.type;d.ptAuto=false;}
  /* a name of their own, or a press: the page is not sent to another region under them (foundAutoRegion) */
  if(v.typed||v.want)RSTAT.nm0='';
  /* their first click or key was before the game was here to hear it: it counts as one, and the region's feeds start */
  if(v.touched)setTimeout(()=>{hmEngage();foundWarm(true);},0);
  if(v.want==='region')HM.browse='card';
  else if(v.want==='quick'||v.want==='custom'){HM.wait=v.want;HM.early={a:v.want,t:performance.now()};setTimeout(hmEarlyGo,0);}
}
function hmEarlyGo(){
  const w=HM.early;if(!w)return;
  if(!S.nation&&performance.now()-w.t<HM_EARLY_MS&&!(window.__edictum&&window.__edictum.off)&&S.mode!=='readonly'){
    const sure=hmChosen()||HM.live||HM.at>0&&!HM.busy;
    if(S.mode!=='world'||!RCTRL.ready||!sure){setTimeout(hmEarlyGo,150);return;}
  }
  HM.early=null;HM.wait='';if(S.nation)return;
  if(w.a==='custom')hmCustom();else hmQuick();
}
/* The game's first drawing of the front page, laid round the field the visitor is in: everything on the page is
   replaced but that field and the boxes it stands in, which take the attributes of the game's own. So the field never
   leaves the page: the caret, the letters of a word half composed and a phone's keyboard stay as they are, where a copy
   focused in its place closes the keyboard on an iPhone. The way from #app to the field is the same in both
   (test/early-form.test.mjs); should it differ, or the visitor be anywhere else, the page is drawn whole (false). */
const HM_LAY={'ef-name':'d-name','ef-type':'d-pretitle','ef-go':'found-btn'};
function hmLay(app,html){
  const a0=document.activeElement,to=a0&&HM_LAY[a0.id];if(!to||!app.contains(a0))return false;
  const t=document.createElement('template');t.innerHTML=html;const b0=t.content.getElementById(to);if(!b0)return false;
  const way=(x,top)=>{const L=[];for(;x&&x!==top;x=x.parentNode)L.unshift(x);return L;},A=way(a0,app),B=way(b0,t.content);
  if(A.length!==B.length||A.some((x,i)=>x.localName!==B[i].localName))return false;
  let p=app,q=t.content;
  A.forEach((a,i)=>{const b=B[i];
    for(const x of [...p.childNodes])if(x!==a)x.remove();
    while(q.firstChild!==b)p.insertBefore(q.firstChild,a);
    while(b.nextSibling)p.appendChild(b.nextSibling);
    for(const x of [...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);
    for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
    p=a;q=b;});
  /* the types of state are the same list, marked as the game marks it, so that its next drawing finds no difference; a
     button takes the game's words */
  if(a0.localName==='button')a0.replaceChildren(...b0.childNodes);
  else if(a0.localName==='select')[...a0.options].forEach((o,i)=>o.toggleAttribute('selected',!!b0.options[i]&&b0.options[i].hasAttribute('selected')));
  return true;
}
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='hm-form'){e.preventDefault();hmQuick();}});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='hm-custom'){if(el.getAttribute('aria-disabled')==='true'){hmReady('custom');return;}hmCustom();return;}
  if(a==='hm-quick'){if(el.getAttribute('aria-disabled')==='true'){hmReady('quick');return;}hmQuick();return;}
  if(a==='hm-car'){hmCarGo(+el.dataset.d||1);return;}
  if(a==='hm-zoom'){if(HM.carSwiped&&Date.now()-HM.carSwiped<400)return;hmZoom(el.dataset.img);return;}
  if(a==='hm-car-stop'){HM.carStop=!HM.carStop;HM.carAt=Date.now();const b=el;b.setAttribute('aria-pressed',String(HM.carStop));b.setAttribute('aria-label',HM.carStop?'Play the screens':'Pause the screens');b.firstElementChild.textContent=HM.carStop?'▶':'❚❚';const t=document.getElementById('hm-car-track');if(t)t.setAttribute('aria-live',HM.carStop?'polite':'off');const bar=document.getElementById('hm-car-bar');if(bar)bar.classList.toggle('off',HM.carStop);hmCarBar();return;}
  if(a==='hm-regen'){hmRegen();return;}
  if(a==='hm-lock'){const d=S.draft,k=el.dataset.k;if(k==='n')d.lockN=!hmLockedN(d);else d.lockF=!d.lockF;hmStat('nation_lock',{name:k==='n'?1:0,on:(k==='n'?d.lockN:d.lockF)?1:0});const pv=document.getElementById('hm-pv');if(pv)pv.innerHTML=hmPreviewHTML();const b=document.querySelector(`[data-act="hm-lock"][data-k="${k}"]`);if(b)try{b.focus();}catch(x){}return;}
  if(a==='hm-ev'){HM.ev+=+el.dataset.d||1;HM.evAt=Date.now();HM.idleTo=Date.now()+HM_EV_IDLE;hmEvPaint();const t=document.getElementById('hm-live-t');if(t)t.setAttribute('aria-live','polite');return;}
  if(a==='hm-ev-stop'){HM.stop=!HM.stop;HM.evAt=Date.now();render();return;}
  if(a==='hm-rc'){hmStep(+el.dataset.d||1);return;}
  if(a==='hm-rc-to'){if(el.getAttribute('aria-disabled')==='true'){const id=el.dataset.id;HM.qErr='';const say=document.getElementById('hm-rc-say');if(say)say.textContent=hmBlocked(id)||'';return;}const from=el.dataset.from;hmPick(el.dataset.id,from);if(from==='list'){HM.browse='';render();const f=document.getElementById('d-name');if(f&&HM.browseFrom==='card')try{f.focus({preventScroll:true});}catch(e){}}return;}
  if(a==='hm-browse'){const v=el.dataset.v||'map';HM.browseFrom=v;HM.browse=HM.browse===v?'':v;render();if(HM.browse){const b=document.querySelector(`#hm-browse-${v} .hm-br-b`);if(b)try{b.focus({preventScroll:false});}catch(e){}}return;}
  if(a==='hm-theme'){const t=themePref(),dark=t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches;setTheme(dark?'light':'dark');hmMapsSoon();const b=document.querySelector('.hm-theme');if(b)try{b.focus();}catch(e){}return;}
  if(a==='hm-found-now'){const f=document.getElementById('d-name');if(f){f.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});try{f.focus({preventScroll:true});}catch(e){}}return;}
  if(a==='found-back'){S.foundFull=false;S.foundErr='';render();window.scrollTo(0,0);return;}
});
document.addEventListener('click',e=>{const el=e.target.closest('[data-act="hm-try"]');if(el&&!S.nation)hmStat('sample_edict_answer',{option:+el.dataset.o||0});},true);
/* The front page's map of this page's region (home/map-<region>), for jobs/stats/home-maps.mjs: the page is opened offline
   in that region with no nation of its own and handed the region's records as its players read them (raws: uid ->
   the record with the server's stamps, as src/shim.js gives them; hidden: the uids a moderator has hidden, whose land
   stays but whose name does not). The game's own territory() says who holds each hex, as every player of the region
   sees it; the computer nations come along. Returns {v, c, r, o, ns}: o who holds each hex in runs (hmRle), ns each
   holder's name, colour, capital and whether it is a computer nation. Conquests count unverified here (no server). */
function hmBake(raws,hidden){
  const hid=new Set(Array.isArray(hidden)?hidden:[]),w={},hw={};
  for(const id of Object.keys(raws||{})){const raw=raws[id];if(!raw||typeof raw!=='object'||(raw.reg||'meridian')!==REG.id)continue;
    let n=null;try{n=normalize(raw);}catch(e){n=null;}if(n)FADE_ID.set(n,id);if(!n||isDormant(n))continue;(hid.has(id)?hw:w)[id]=n;}
  S.mode='world';S.uid='';S.nation=null;S.world=w;S.worldAll={};HIDN.w=hw;passForget();
  const T=territory(),N=MAP.N,idx=new Map(),ns=[];
  const keep=new Set();for(let i=0;i<N;i++)if(T.owner[i]>=0)keep.add(T.owner[i]);
  T.list.forEach((x,i)=>{if(!keep.has(i)&&!(x.cap>=0))return;idx.set(i,ns.length+1);
    ns.push({nm:x.hid||hid.has(x.id)?'':String(x.n&&x.n.name||'').slice(0,40),col:safeColor(x.col,'#6F8A99'),cap:x.cap>=0?x.cap:-1,...(x.npc?{npc:1}:{})});});
  const runs=[];let v=-1,len=0;
  for(let i=0;i<N;i++){const o=T.owner[i],k=o>=0?idx.get(o)||0:0;if(k===v){len++;continue;}if(len)runs.push(len>1?v.toString(36)+'*'+len.toString(36):v.toString(36));v=k;len=1;}
  if(len)runs.push(len>1?v.toString(36)+'*'+len.toString(36):v.toString(36));
  return {v:1,c:MAP.COLS,r:MAP.ROWS,o:runs.join(','),ns,players:Object.keys(w).length};
}
/* The World Ranking's count for this page's region (jobs/stats/world-rank.mjs; the ranking itself is wrlView's): the page
   is opened offline in the region with its clock set to the count (Monday 00:00 UTC) and handed the region's records as
   they stood then (raws and hidden as in hmBake; a nation a moderator has hidden, or a banned player's, is not ranked).
   Each record is held to its save's figures as every player's game holds it (auditNation), and each player nation's
   Potentia is the Census's own: potentiaSnapshot over every nation of the region, the computer's included, which are
   not returned. Returns {reg, at, rows: [{id, nm, p, f}]}; the job ranks the regions together and makes no id public. */
function wrlBake(raws,hidden){
  const hid=new Set(Array.isArray(hidden)?hidden:[]),w={},hw={},t0=Date.now();
  for(const id of Object.keys(raws||{})){const raw=raws[id];if(!raw||typeof raw!=='object'||(raw.reg||'meridian')!==REG.id)continue;
    let n=null;try{n=normalize(raw);}catch(e){n=null;}if(!n)continue;FADE_ID.set(n,id);try{auditNation(n,raw,id,t0,false);}catch(e){}
    if(isDormant(n))continue;(hid.has(id)?hw:w)[id]=n;}
  S.mode='world';S.uid='';S.nation=null;S.world=w;S.worldAll={};HIDN.w=hw;passForget();terrCache.clear();
  const now=Date.now(),all=allNations(),snap=potentiaSnapshot(all,now),rows=[];
  for(const x of all){if(x.npc||!w[x.id])continue;let f=x.n.flag;try{if(!f||typeof f!=='object'||JSON.stringify(f).length>WRL_FLAG_MAX)f=null;}catch(e){f=null;}
    /* the number after its name, as the server wrote it (2026-12-27-list-hooks.js), with its words */
    const u=raws[x.id]&&raws[x.id].sx,k=u&&u.f&&+u.f.num||0;
    rows.push({id:x.id,nm:String(x.n.name||'').slice(0,40),p:Math.max(1,Math.round(+snap.scores.get(x.id)||1)),...(f?{f}:{}),...(k>0?{u:{n:k,w:u.w&&u.w.num||{}}}:{})});}
  return {reg:REG.id,at:now,rows};
}
