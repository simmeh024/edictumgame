/* ───────── Round 11 (U): the navigation, grouped ─────────
   NAV keeps its order and labels; navGroups() files every page of NAV and EXT_PAGES (and SOC_PAGE.id) under
   NAV_GROUPS at render time. A page the table does not know lands in “Other”, so a later module never
   vanishes; NAV_LABELS {id: 'Label'} names an EXT_PAGES page that is not in NAV.
   Wide screens (960 px and up): the side bar lists the groups; each folds, remembered on this device
   (localStorage statehood.navShut), and a folded group still shows the current page and a dot for its badges.
   Narrow screens: a tab bar (Nation, Issues, Map, Region, More), a More sheet (a dialog with every page) and
   the same .nav list as an index at the foot of each page, so every page is one or two taps away and every
   .nav button stays in the DOM, visible and clickable.
   Everywhere: / or Ctrl+K (Cmd+K) opens “Go to page”, a filtered list; a skip link leads past the side bar;
   the document title follows the page (“Issues · Edictum”). */
const NAV_GROUPS=[
  {k:'nation',l:'Your nation',v:['nation','issues','government','cities','provinces','stats','census']},
  {k:'land',l:'Land and space',v:['map','space']},
  {k:'abroad',l:'Abroad',v:['region','diplomacy','trade','intel','assembly','games','world']},
  {k:'news',l:'News and people',v:['dispatch','messages','flock']},
  {k:'coll',l:'Collection',v:['museum','achievements','passport']},
  {k:'other',l:'Other pages',v:[]},
  {k:'opts',l:'Options',v:['customise','settings','help']}];
const NAV_LABELS={},NAV_PARENT={visit:'region',explore:'map',atlas:'map',war:'diplomacy'},NAV_TABS=['nation','issues','map','region'];
const NAV_WORDS={nation:'overview home flag factbook',issues:'issues decisions desk cabinet office',government:'cabinet ministers budget laws policies treasury parliament seats parties senate mandate decree briefing approval',
  cities:'buildings towns blocks works',stats:'statistics figures economy bureau',census:'rankings scales prestige honours ranks borders',map:'land territory claims credits expeditions atlas',
  space:'moon mars asteroid belt colony starport',region:'nations neighbours visit',diplomacy:'alliances allies wars peace',trade:'resources deals goods food timber iron oil',
  intel:'spies covert operations missions',assembly:'votes resolutions delegate',games:'sport events medals',world:'regions move',
  dispatch:'newspaper news daily paper',messages:'letters mail',museum:'artefacts halls',achievements:'honours records',passport:'stamps visas travel cover collect',
  customise:'arms flag banner colours epithet charge stamp currency banknote',settings:'theme dark light accent text size density motion pace dissolve holiday topics email letters notifications recruit tutorial leader motto capital language religion anthem map colour menu navigation side bar icons tab bar',help:'how to play tutorial guide rules'};
const NAV_SVG=(p,w)=>`<svg viewBox="0 0 24 24" width="${w||22}" height="${w||22}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
/* one icon for every page: a 24 grid, 1.7 stroke, round ends. Nation, Edicts, Map, Region and More are the tab bar's own */
const NAV_ICONS={
  nation:NAV_SVG('<path d="M5.5 21V3.5"/><path d="M5.5 4.5h12l-2.6 4 2.6 4h-12"/>'),
  issues:NAV_SVG('<path d="M14.5 3.5H7.2a.7.7 0 0 0-.7.7v15.6c0 .4.3.7.7.7h10.6c.4 0 .7-.3.7-.7V7.5Z"/><path d="M14.5 3.5v4h4M9.5 12h6M9.5 15.5h4"/>'),
  government:NAV_SVG('<path d="M3.5 8.8 12 4.2l8.5 4.6Z"/><path d="M6.4 11.5v6M10.1 11.5v6M13.9 11.5v6M17.6 11.5v6M3.5 20.5h17M4.8 17.5h14.4"/>'),
  cities:NAV_SVG('<path d="M3.5 20.5h17"/><path d="M5 20.5V11h5"/><path d="M10 20.5V4.5h5.5v16"/><path d="M15.5 9H19v11.5"/><path d="M12.2 8.2h1.2M12.2 11.6h1.2M12.2 15h1.2M7 14.2h.8M7 17.2h.8M17 12.5h.4M17 16h.4"/>'),
  provinces:NAV_SVG('<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 11.5H11V3.5M11 11.5l2 9M11 11.5h9.5"/>'),
  stats:NAV_SVG('<path d="M3.5 20.5h17"/><rect x="5" y="13" width="3" height="7.5" rx=".5"/><rect x="10.5" y="5.5" width="3" height="15" rx=".5"/><rect x="16" y="9.5" width="3" height="11" rx=".5"/>'),
  census:NAV_SVG('<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.5-3.4 2.9-5.5 6-5.5s5.5 2.1 6 5.5"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8"/><path d="M17.5 14.3c1.9.6 3.1 2.4 3.5 5.2"/>'),
  map:NAV_SVG('<path d="M3.5 6.6 9 4.5l6 2.1 5.5-2.1v12.9L15 19.5l-6-2.1-5.5 2.1Z"/><path d="M9 4.5v12.9M15 6.6v12.9"/>'),
  space:NAV_SVG('<path d="M12 3c3 2.2 4.5 5.4 4.5 9.2V16h-9v-3.8C7.5 8.4 9 5.2 12 3Z"/><circle cx="12" cy="10" r="1.8"/><path d="M7.5 12.5 4.8 15.6v3l2.7-1.6M16.5 12.5l2.7 3.1v3l-2.7-1.6M10.3 19l1.7 2.4 1.7-2.4"/>'),
  region:NAV_SVG('<path d="M12 3.3 19.5 7.6v8.8L12 20.7l-7.5-4.3V7.6Z"/><path d="M12 12V3.3M12 12l7.5 4.4M12 12l-7.5 4.4"/>'),
  diplomacy:NAV_SVG('<circle cx="8.8" cy="12" r="5.6"/><circle cx="15.2" cy="12" r="5.6"/>'),
  trade:NAV_SVG('<path d="M4 8h15M15.5 4.5 19 8l-3.5 3.5M20 16H5M8.5 12.5 5 16l3.5 3.5"/>'),
  exchange:NAV_SVG('<rect x="2.5" y="6" width="19" height="12" rx="1.5"/><circle cx="12" cy="12" r="2.8"/><path d="M5.8 9.5v5M18.2 9.5v5"/>'),
  intel:NAV_SVG('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
  assembly:NAV_SVG('<path d="M3.5 11h17v8.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1Z"/><path d="M8.5 11V3.5h7V11"/><path d="m10.4 7.2 1.2 1.2 2-2.4M9.5 15.5h5"/>'),
  games:NAV_SVG('<circle cx="12" cy="15.3" r="5.2"/><path d="M8.6 11.4 6 3.5h3.8L12 8.5l2.2-5H18l-2.6 7.9"/><circle cx="12" cy="15.3" r="2"/>'),
  world:NAV_SVG('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.4-2.5-3.6-5.3-3.6-8.5S9.6 6 12 3.5Z"/>'),
  wonder:NAV_SVG('<circle cx="11.6" cy="5.4" r="1.6"/><path d="M9.6 14.5 10.4 8.6h2.6l.9 5.9Z"/><path d="M13 9.4 15.8 5.4"/><path d="M15.2 4.2 16.6 2.9"/><path d="M8.3 14.5h7v3h-7ZM6.3 17.5h11v3h-11Z"/>'),
  dispatch:NAV_SVG('<path d="M4.5 5h12v13.5A1.5 1.5 0 0 0 18 20H6a1.5 1.5 0 0 1-1.5-1.5Z"/><path d="M16.5 9h3v9.5a1.5 1.5 0 0 1-3 0"/><path d="M7.5 8.5h6M7.5 12h6M7.5 15.5h4"/>'),
  messages:NAV_SVG('<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="m3.6 6.6 8.4 6.4 8.4-6.4"/>'),
  flock:NAV_SVG('<path d="M2.5 10.5q4.75-5.5 9.5 1.5 4.75-7 9.5-1.5"/><path d="M10 18q1.6-2.2 3.2 0 1.6-2.2 3.2 0"/>'),
  museum:NAV_SVG('<path d="M9.5 3.5h5M10.5 3.5v2.7C7.7 7.5 6 10 6 13.1c0 3.2 1.9 5.9 4.1 7.4h3.8c2.2-1.5 4.1-4.2 4.1-7.4 0-3.1-1.7-5.6-4.5-6.9V3.5"/><path d="M6.3 11.3h11.4M6.6 15.2h10.8"/>'),
  achievements:NAV_SVG('<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0Z"/><path d="M7.5 6H4.5v1.2a3.3 3.3 0 0 0 3.3 3.3M16.5 6h3v1.2a3.3 3.3 0 0 1-3.3 3.3"/><path d="M12 13.5V17M8.5 20.5h7M9.5 20.5c0-2.1 1-3.5 2.5-3.5s2.5 1.4 2.5 3.5"/>'),
  passport:NAV_SVG('<rect x="5" y="3" width="14" height="18" rx="1.5"/><circle cx="12" cy="10.5" r="3.4"/><path d="M8.6 10.5h6.8M12 7.1c.9 1 1.4 2.1 1.4 3.4s-.5 2.4-1.4 3.4c-.9-1-1.4-2.1-1.4-3.4s.5-2.4 1.4-3.4ZM9 17.3h6"/>'),
  devnews:NAV_SVG('<path d="M3.5 10v4a1 1 0 0 0 1 1h2l8 4.5v-15l-8 4.5h-2a1 1 0 0 0-1 1Z"/><path d="M6.8 15.2 8 19.5h2.3l-1-4"/><path d="M18 9.3a3.8 3.8 0 0 1 0 5.4M20 7.2a6.7 6.7 0 0 1 0 9.6"/>'),
  community:NAV_SVG('<rect x="3.5" y="4" width="17" height="13" rx="1"/><path d="M7.5 17 6 20.5M16.5 17l1.5 3.5"/><path d="M7 7.5h4.5V12H7ZM14 8h3M14 11h3M7 14.3h10"/>'),
  bugs:NAV_SVG('<rect x="7.5" y="8" width="9" height="12.5" rx="4.5"/><path d="M12 12.5v8M9.3 8.3a2.7 2.7 0 0 1 5.4 0M7.5 13.3H4M20 13.3h-3.5M7.8 17.2 5 19M16.2 17.2 19 19M8 10.2 5.2 8.2M16 10.2l2.8-2"/>'),
  shop:NAV_SVG('<path d="M5.3 8h13.4l-1 12.5H6.3Z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>'),
  chronicle:NAV_SVG('<path d="M12 6.5C10 5 7.2 4.5 3.5 5v13c3.7-.5 6.5 0 8.5 1.5 2-1.5 4.8-2 8.5-1.5V5c-3.7-.5-6.5 0-8.5 1.5Z"/><path d="M12 6.5v13"/>'),
  customise:NAV_SVG('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.9-.8 1.9-1.8 0-1.2-1.1-1.6-1.1-2.8 0-1 .8-1.7 1.8-1.7h2.2c2.1 0 3.7-1.6 3.7-3.7 0-3.9-3.8-7-8.5-7Z"/><circle cx="7.6" cy="11.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="9.6" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="14" cy="7" r="1.1" fill="currentColor" stroke="none"/><circle cx="17.1" cy="9.8" r="1.1" fill="currentColor" stroke="none"/>'),
  settings:NAV_SVG('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
  help:NAV_SVG('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7"/><circle cx="12" cy="16.9" r=".9" fill="currentColor" stroke="none"/>'),
  more:NAV_SVG('<rect x="4" y="4" width="6.5" height="6.5" rx="1.3"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.3"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.3"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.3"/>')};
/* a page a later module adds without an icon of its own */
const NAV_IC_DEF=NAV_SVG('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>');
const navIcon=v=>NAV_ICONS[v]||NAV_IC_DEF;
const NAV_CHEV='<svg class="nav-chev" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 4.5 6 7.5 9 4.5"/></svg>';
const NAVU={shut:null,ret:null,qj:null,qa:0,cur:null};
function navSoc(){try{return typeof SOC_PAGE==='object'&&SOC_PAGE&&typeof SOC_PAGE.id==='string'?SOC_PAGE:null;}catch(e){return null;}}
function navNarrow(){try{return window.matchMedia('(max-width:959px)').matches;}catch(e){return (window.innerWidth||1280)<960;}}
function navCur(){return NAV_PARENT[S.view]||S.view;}
function navShut(){
  if(!NAVU.shut){let a=[];try{a=JSON.parse(localStorage.getItem('statehood.navShut')||'[]');}catch(e){}NAVU.shut=new Set(Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.length<20):[]);}
  return NAVU.shut;
}
function navShutSave(){try{const a=[...navShut()];if(a.length)localStorage.setItem('statehood.navShut',JSON.stringify(a));else localStorage.removeItem('statehood.navShut');}catch(e){}}
/* every page once, in its group: the table's order first, then anything it does not know, in NAV order. Worked out
   once a pass (passGet): the menu, the tab bar and the page's own links each ask while a page is drawn (28 Nov 2026: a
   tenth of a page change on a large nation). Each asker gets its own copy of the groups, as the wrappers below and
   their callers filter them. */
function navGroups(){return passGet('navGroups','',navGroupsMade).map(g=>({...g,items:g.items.slice()}));}
function navGroupsMade(){
  const lab=Object.create(null),order=[],soc=navSoc();
  for(const [k,l] of NAV)if(!(k in lab)){lab[k]=l;order.push(k);}
  for(const k of EXT_PAGES)if(typeof k==='string'&&k&&!(k in lab)){lab[k]=NAV_LABELS[k]||(soc&&soc.id===k&&soc.name)||k.charAt(0).toUpperCase()+k.slice(1);order.push(k);}
  const gOf=Object.create(null);for(const g of NAV_GROUPS)for(const v of g.v)gOf[v]=g.k;
  if(soc&&!gOf[soc.id])gOf[soc.id]='news';
  const out=NAV_GROUPS.map(g=>({k:g.k,l:g.l,items:[]})),by={},put=new Set();for(const g of out)by[g.k]=g;
  for(const g of NAV_GROUPS)for(const v of g.v)if(v in lab&&!put.has(v)){by[g.k].items.push([v,lab[v]]);put.add(v);}
  for(const v of order)if(!put.has(v)){by[gOf[v]||'other'].items.push([v,lab[v]]);put.add(v);}
  return navLayout(out).filter(g=>g.items.length);
}
/* How long a page change takes on players' devices (Firebase Performance, page_switch; src/shim.js, pageTrace): from
   the click on a page in the menu to the first frame drawn after it, by page and by the nation's size (its claimed
   land). On a large nation a page change took 0.3-1.1 s of drawing on a laptop (28 Nov 2026). Not while the tab is
   hidden, whose frames wait; the shim keeps at most 30 a visit. */
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-act="go"][data-v]'):null,E=window.__edictum;
  if(!b||document.hidden||!E||typeof E.pageTrace!=='function')return;
  const v=String(b.dataset.v||''),t0=performance.now();
  if(v===S.view)return;
  requestAnimationFrame(()=>setTimeout(()=>{
    if(document.hidden)return;
    const n=S.nation,c=n&&Array.isArray(n.claims)?n.claims.length:0;
    try{E.pageTrace(v,t0,performance.now()-t0,c<300?'small':c<1500?'medium':'large');}catch(err){}
  },0));
},true);
/* How smooth a scroll is on players' devices (Firebase Performance, page_scroll; src/shim.js, scrollTrace): from the
   first turn of the wheel or move of a finger (scqHand) to the pause after it, the frames the page drew, how many came
   late (more than 50 ms after the one before), the longest gap, and the long frames the browser counted (Long Animation
   Frames, where it has them), by page and by the nation's size. Only scrolls of half a second and ten frames or more,
   not while the tab is hidden; the shim keeps at most 20 a visit (scroll speed, 4 Dec 2026). The session ends just
   before the work held for the pause runs (scrollQuiet), which is not the scroll's. */
const SCT={on:false,t0:0,last:0,n:0,slow:0,worst:0,lf:0,po:null,view:''};
function sctFrame(t){if(!SCT.on)return;if(SCT.last){const d=t-SCT.last;SCT.n++;if(d>50)SCT.slow++;if(d>SCT.worst)SCT.worst=d;}SCT.last=t;
  if(performance.now()-SCQ.at>SCROLL_QUIET*.75){sctEnd();return;}requestAnimationFrame(sctFrame);}
function sctStart(){
  if(SCT.on||document.hidden||!S.nation)return;const E=window.__edictum;if(!E||typeof E.scrollTrace!=='function')return;
  SCT.on=true;SCT.t0=performance.now();SCT.last=0;SCT.n=SCT.slow=SCT.worst=SCT.lf=0;SCT.view=S.view;
  try{if(!SCT.po&&window.PerformanceObserver&&(PerformanceObserver.supportedEntryTypes||[]).includes('long-animation-frame')){SCT.po=new PerformanceObserver(l=>{if(SCT.on)for(const e of l.getEntries())if(e.startTime>=SCT.t0)SCT.lf++;});SCT.po.observe({type:'long-animation-frame'});}}catch(e){}
  requestAnimationFrame(sctFrame);
}
function sctEnd(){
  SCT.on=false;const E=window.__edictum,ms=SCQ.at-SCT.t0;
  if(document.hidden||!E||typeof E.scrollTrace!=='function'||SCT.view!==S.view||ms<500||SCT.n<10)return;
  const n=S.nation,c=n&&Array.isArray(n.claims)?n.claims.length:0;
  try{E.scrollTrace(SCT.view,SCT.t0,ms,{frames:SCT.n,slow:SCT.slow,worst:SCT.worst,long:SCT.lf},c<300?'small':c<1500?'medium':'large');}catch(e){}
}
/* ───────── the player's own menu (Settings › Navigation) ─────────
   n.nav is saved with the nation and kept through normalize (navNorm). Every part is optional:
     s  'l' labels only, or 'i' icons only (a narrow rail on wide screens); absent: icons and labels
     h  0: no group headings, one plain list; absent: headings
     o  the layout as a JSON string, [[group key, own name or '', [page, …]], …]. It is a string so that a save
        replayed after a conflict (rebaseActs) sets the order whole instead of merging two orders as sets
     x  pages hidden from the menu, never Nation or Settings. They stay in Go to page, in links and in the tutorial
     t  the phone tab bar's four pages, 'nation,issues,map,region'
   navGroups() lays the pages out as o says. A page o does not name (added by a later update, or unlocked since)
   joins its usual group, or Other, or the last group, and the Navigation tab marks it New. navShown() is what the
   menu draws: navGroups() without the hidden pages, but always with the page that is open. NAVP.raw asks for the
   usual layout (navDefault), and an observer (OBS) always sees it. */
const NAV_LOCK=['nation','settings'],NAV_KEY=/^[a-z][a-z0-9]{0,11}$/,NAV_PG=/^[a-z][a-z0-9_-]{0,23}$/,NAV_GMAX=16;
const NAVP={raw:0,memo:new WeakMap()};
function navNorm(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;const p={};
  if(d.s==='l'||d.s==='i')p.s=d.s;
  if(d.h===0)p.h=0;
  if(typeof d.o==='string'&&d.o.length<=4000){let a=null;try{a=JSON.parse(d.o);}catch(e){}
    if(Array.isArray(a)){const seen=new Set(),ks=new Set(),out=[];
      for(const g of a.slice(0,NAV_GMAX)){if(!Array.isArray(g)||typeof g[0]!=='string'||!NAV_KEY.test(g[0])||ks.has(g[0]))continue;ks.add(g[0]);
        const l=typeof g[1]==='string'?g[1].replace(/\s+/g,' ').trim().slice(0,24):'';
        const v=(Array.isArray(g[2])?g[2]:[]).filter(x=>typeof x==='string'&&NAV_PG.test(x)&&!seen.has(x)&&seen.add(x)).slice(0,80);
        out.push([g[0],l,v]);}
      if(out.length)p.o=JSON.stringify(out);}}
  if(Array.isArray(d.x)){const x=[...new Set(d.x.filter(v=>typeof v==='string'&&NAV_PG.test(v)&&!NAV_LOCK.includes(v)))].slice(0,80);if(x.length)p.x=x;}
  if(typeof d.t==='string'&&d.t.length<=200){const t=[...new Set(d.t.split(',').filter(v=>NAV_PG.test(v)))].slice(0,4);if(t.length)p.t=t.join(',');}
  return Object.keys(p).length?p:null;
}
NORM_HOOKS.push((n,d)=>{const p=navNorm(d&&d.nav);if(p)n.nav=p;});
function navPrefs(n){
  if(n===undefined)n=S.nation;if(NAVP.raw||!n||!n.nav||typeof n.nav!=='object')return null;
  let obs=false;try{obs=!!OBS;}catch(e){}if(obs)return null;
  let p=NAVP.memo.get(n.nav);if(p)return p;const c=navNorm(n.nav)||{};
  p={s:c.s||'b',h:c.h!==0,o:c.o?JSON.parse(c.o):null,x:new Set(c.x||[]),t:c.t?c.t.split(','):null};
  NAVP.memo.set(n.nav,p);return p;
}
function navLayout(def){
  const P=navPrefs();if(!P||!P.o)return def;
  const home=Object.create(null),lab=Object.create(null),dl=Object.create(null),by=Object.create(null),out=[],put=new Set();
  for(const g of def){dl[g.k]=g.l;for(const it of g.items){home[it[0]]=g.k;lab[it[0]]=it[1];}}
  for(const [k,l,v] of P.o){const g={k,l:l||dl[k]||'My pages',items:[]};by[k]=g;out.push(g);
    for(const x of v)if(x in lab&&!put.has(x)){g.items.push([x,lab[x]]);put.add(x);}}
  for(const g of def)for(const it of g.items)if(!put.has(it[0])){(by[g.k]||by.other||out[out.length-1]).items.push(it);put.add(it[0]);}
  return out;
}
function navDefault(){NAVP.raw++;try{return navGroups();}finally{NAVP.raw--;}}
function navShown(){
  const P=navPrefs(),g=navGroups();if(!P||!P.x.size)return g;const cur=navCur();
  return g.map(x=>({...x,items:x.items.filter(([v])=>v===cur||!P.x.has(v))})).filter(x=>x.items.length);
}
/* the phone tab bar: the player's four, or the usual four; a hidden or locked-away page gives way to the next */
function navTabsOf(want,x,vis){const out=[];for(const v of [...want,...NAV_TABS,...Object.keys(vis)])if(out.length<4&&vis[v]&&!x.has(v)&&!out.includes(v))out.push(v);return out;}
function navTabList(vis){const P=navPrefs();return P?navTabsOf(P.t||[],P.x,vis):NAV_TABS.filter(v=>vis[v]);}
function navCls(){const P=navPrefs();return P?(P.s==='i'?' nav-rail':P.s==='l'?' nav-noic':'')+(P.h?'':' nav-flat'):'';}
function navLabel(v){for(const g of navGroups())for(const [k,l] of g.items)if(k===v)return l;return '';}
/* badges: {page: [{h: visible HTML, t: words for screen readers}]} */
function navBadges(cnt,lcr,dmu){
  const b={},add=(v,h,t)=>{(b[v]=b[v]||[]).push({h,t});};
  if(cnt)add('issues',`<span class="badge" aria-hidden="true">${cnt}</span>`,cnt+' waiting');
  if(lcr)add('map',`<span class="badge land" aria-hidden="true">+${lcr}</span>`,lcr+(lcr===1?' land credit':' land credits')+' to spend');
  if(expBack(S.nation))add('map','<span class="badge" aria-hidden="true">!</span>','an expedition is back');
  if(dmu)add('messages',`<span class="badge" aria-hidden="true">${dmu}</span>`,dmu+' unread');
  return b;
}
/* what the nav shows besides the edicts waiting: tick() draws the nav again when it changes. The page sets it as it
   draws the nav, so a page just drawn is not drawn again by the next tick */
function navSigOf(n,now,lcr=landCredits(n),dmu=dmUnread(now)){return (expBack(n,now)?'x':'')+lcr+':'+dmu+':'+((n.dm||[]).filter(m=>m.i&&m.t<=now).length);}
/* a timer's change to what the nav counts (an edict, land to claim, a letter, an expedition back) draws the nav, the
   bell and the Nation page's notices again, not the whole page, which takes a slow phone half a second. Other pages
   show these figures in their own places, so they are still drawn again whole */
function navSoft(v,now){
  if(S.view!=='nation'||S.notifOpen||S.moreOpen)return false;
  const notes=document.querySelector('.nv-notes'),tb=document.querySelector('.tabbar'),navs=document.querySelectorAll('nav.nav');
  if(!notes||!navs.length||navNarrow()!==!!tb)return false;
  const n=S.nation,cnt=v.inbox.length,lcr=landCredits(n),dmu=dmUnread(now),nb=navBadges(cnt,lcr,dmu),nav=navHTML(nb);
  S.lastCount=cnt;S.navSig=navSigOf(n,now,lcr,dmu);
  const ae=document.activeElement,fid=ae&&ae.id&&ae.closest&&ae.closest('nav.nav,.tabbar,.nv-notes')?ae.id:null,k=navBefore();
  navs.forEach(el=>{el.innerHTML=nav;});if(tb)tb.outerHTML=navTabs(nb);notes.innerHTML=nationNotes(n,cnt,now);
  navAfter(k);refreshBell(now);
  if(fid){const el=document.getElementById(fid);if(el)try{el.focus({preventScroll:true});}catch(e){}}
  try{tutAfter();}catch(e){}
  return true;
}
const navSr=t=>`<span class="u-sr">, ${esc(t)}</span>`;
const navBadgeWords=(b,items)=>items.filter(([v])=>b[v]).map(([v,l])=>l+': '+b[v].map(x=>x.t).join(', '));
function navBtn(v,l,b,cur,cls,idp){const on=cur===v;return `<button class="${cls}${on?' on':''}" data-act="go" data-v="${v}" id="${idp}${v}"${on?' aria-current="page"':''}><span class="nav-ic" aria-hidden="true">${navIcon(v)}</span><span class="nav-l">${esc(l)}</span>${b[v]?b[v].map(x=>x.h+navSr(x.t)).join(''):''}</button>`;}
function navHTML(b){
  /* a badge on a hidden page (an edict waiting, a letter) shows as the group's dot, open or folded */
  const cur=navCur(),shut=navShut(),all=Object.create(null);for(const g of navGroups())all[g.k]=g.items;
  return navShown().map(g=>{const sh=shut.has(g.k),w=navBadgeWords(b,g.items),on=new Set(g.items.map(x=>x[0])),hw=navBadgeWords(b,(all[g.k]||[]).filter(([v])=>!on.has(v)));
    return `<div class="nav-grp${sh?' shut':''}" data-g="${g.k}"><button type="button" class="nav-gh" data-act="nav-grp" data-g="${g.k}" id="ngh-${g.k}" aria-expanded="${!sh}" aria-controls="ng-${g.k}"><span class="nav-gl">${esc(g.l)}</span>${w.length||hw.length?`<span class="nav-dot${hw.length?' nav-hb':''}" aria-hidden="true"></span>`:''}${w.length?`<span class="u-sr nav-dsr">, ${esc(w.join('; '))}</span>`:''}${hw.length?`<span class="u-sr">, ${esc(hw.join('; '))}</span>`:''}${NAV_CHEV}</button><div class="nav-g" id="ng-${g.k}" role="group" aria-labelledby="ngh-${g.k}">${g.items.map(([v,l])=>navBtn(v,l,b,cur,'nav-btn','nav-')).join('')}</div></div>`;}).join('');
}
function navTabs(b){
  const cur=navCur(),lab={},vis={};for(const g of navGroups())for(const [v,l] of g.items)lab[v]=l;for(const g of navShown())for(const [v] of g.items)vis[v]=1;
  const tabs=navTabList(vis),inTabs=tabs.includes(cur),rest=navBadgeWords(b,Object.keys(lab).filter(v=>!tabs.includes(v)).map(v=>[v,lab[v]]));
  return `<nav class="tabbar" aria-label="Main pages">${tabs.map(v=>{const on=cur===v;
    return `<button class="tab${on?' on':''}" data-act="go" data-v="${v}" id="tab-${v}"${on?' aria-current="page"':''}><span class="tab-ic">${navIcon(v)}${b[v]?b[v][0].h:''}</span><span class="tab-l">${esc(lab[v])}</span>${b[v]?navSr(b[v].map(x=>x.t).join(', ')):''}</button>`;}).join('')
  }<button type="button" class="tab tab-more${inTabs?'':' on'}" data-act="nav-more" id="tab-more" aria-haspopup="dialog" aria-expanded="${!!S.moreOpen}" aria-controls="more-sheet"><span class="tab-ic">${NAV_ICONS.more}${rest.length?'<span class="tab-dot" aria-hidden="true"></span>':''}</span><span class="tab-l">More</span>${!inTabs&&lab[cur]?navSr('now on '+lab[cur]):''}${rest.length?navSr(rest.join('; ')):''}</button></nav>`;
}
function navSheet(b){
  const cur=navCur();
  return `<div class="more-modal" id="more-sheet" role="dialog" aria-modal="true" aria-labelledby="more-h"><button type="button" class="more-scrim" data-act="nav-more-x" aria-label="Close" tabindex="-1"></button><div class="more-sheet"><div class="more-hd"><h2 class="more-t" id="more-h">All pages</h2><button type="button" class="more-x" data-act="nav-more-x" id="more-x" aria-label="Close">${NAV_SVG('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',20)}</button></div>${navSheetTop(b,cur)}${
    navShown().map(g=>`<section class="more-grp" aria-labelledby="mh-${g.k}"><h3 class="more-gh" id="mh-${g.k}">${esc(g.l)}</h3><div class="more-g">${g.items.map(([v,l])=>navBtn(v,l,b,cur,'more-b','mb-')).join('')}</div></section>`).join('')}</div></div>`;
}
/* the shell's pieces: the side bar's own list (wide), the tab bar (narrow), the page foot (narrow) */
function navSide(nar,nav){return nar?'':`<nav class="nav" aria-label="Pages">${nav}</nav>
    <div class="side-foot">${frSwap('seg')}${modeChip()}${langChip()}<p class="side-kbd">Press <kbd>/</kbd> to search, <kbd>?</kbd> for every key</p><p class="side-legal"><a href="/privacy" target="_blank" rel="noopener">Privacy</a> · <a href="/terms" target="_blank" rel="noopener">Terms</a> · <a href="/refunds" target="_blank" rel="noopener">Refunds</a> · <a href="#staff" data-act="go" data-v="staff">Staff</a></p></div>`;}
function navFoot(nar,nav,b){
  if(!nar)return '';
  return `<footer class="side-index"><p class="side-index-h" id="side-index-h">All pages</p><nav class="nav" aria-labelledby="side-index-h">${nav}</nav><div class="side-foot">${frSwap('seg')}${modeChip()}${langChip()}<p class="side-legal"><a href="/privacy" target="_blank" rel="noopener">Privacy</a> · <a href="/terms" target="_blank" rel="noopener">Terms</a> · <a href="/refunds" target="_blank" rel="noopener">Refunds</a> · <a href="#staff" data-act="go" data-v="staff">Staff</a></p></div></footer>${S.moreOpen&&S.moreFor===S.view?navSheet(b):''}`;
}
/* render(): keep the side bar's scroll, keep the current page in view, settle focus, title and page classes */
function navBefore(){
  const sd=document.querySelector('.side'),ae=document.activeElement;
  const ms=document.querySelector('#more-sheet .more-sheet');
  return {y:sd?sd.scrollTop:0,my:ms?ms.scrollTop:0,sheet:!!(ae&&ae.closest&&ae.closest('#more-sheet'))};
}
function navAfter(k){
  const R=document.documentElement,sd=document.querySelector('.side'),sheet=document.getElementById('more-sheet');
  if(S.moreOpen&&!sheet)S.moreOpen=false;
  if(sheet&&k.my){const ms=sheet.querySelector('.more-sheet');if(ms)ms.scrollTop=k.my;}
  R.classList.toggle('u-tabs',!!document.querySelector('.tabbar'));R.classList.toggle('u-lock',!!sheet);
  const cur=navCur(),moved=cur!==NAVU.cur;NAVU.cur=cur;
  if(sd&&sd.scrollHeight>sd.clientHeight+1){
    sd.scrollTop=k.y;
    const on=moved&&sd.querySelector('.nav-btn.on');
    if(on){const r=on.getBoundingClientRect(),s=sd.getBoundingClientRect();
      if(r.top<s.top+8||r.bottom>s.bottom-8)sd.scrollTop+=Math.round(r.top-s.top-(s.height-r.height)/2);}
  }
  if(k.sheet&&!sheet){const t=document.getElementById('tab-more');if(t)try{t.focus({preventScroll:true});}catch(e){}}
  const l=S.nation&&document.querySelector('.nav')?navLabel(cur):'';
  try{document.title=l?l+' · Edictum':S.nation?'Edictum':HOME_TITLE;}catch(e){}
}
function navMore(open){
  const ae=document.activeElement;
  S.moreOpen=!!open;S.moreFor=S.view;render();
  if(open){const m=document.getElementById('more-sheet');if(!m){S.moreOpen=false;return;}m.classList.add('in');
    const f=m.querySelector('.more-b.on')||m.querySelector('.more-b');if(f)try{f.focus({preventScroll:true});}catch(e){}}
  else if(!ae||!ae.isConnected||ae===document.body||ae.closest('#more-sheet')){const t=document.getElementById('tab-more');if(t)try{t.focus({preventScroll:true});}catch(e){}}
}
function navFocusMain(){const m=document.getElementById('main');if(!m)return;m.setAttribute('tabindex','-1');try{m.focus({preventScroll:true});}catch(e){}}
function navTrap(e,box){
  const f=[...box.querySelectorAll('button:not([tabindex="-1"]):not([disabled]),input,[href]')].filter(x=>x.offsetParent!==null);
  if(!f.length)return;const i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus();}
}
/* “Go to page”: / or Ctrl+K. A combobox over a listbox, typed to filter, arrows to choose, Enter to go */
function navTyping(t){
  if(!t||!t.tagName)return false;if(t.isContentEditable)return true;
  if(t.tagName==='TEXTAREA'||t.tagName==='SELECT')return true;
  return t.tagName==='INPUT'&&!/^(checkbox|radio|range|button|submit|reset|color|file)$/i.test(t.type||'');
}
function navQjItems(q){
  q=q.trim().toLowerCase().replace(/\s+/g,' ');const soc=navSoc(),out=[];let i=0;
  for(const g of navGroups())for(const [v,l] of g.items){
    const L=l.toLowerCase(),W=(NAV_WORDS[v]||(soc&&soc.id===v?'social feed posts trending':''))+' '+g.l.toLowerCase();i++;
    let s=-1;if(!q)s=0;else if(L.startsWith(q))s=1;else if(L.split(/\s+/).some(w=>w.startsWith(q)))s=2;else if(L.includes(q))s=3;else if((' '+W).includes(' '+q))s=4;
    if(s>=0)out.push({v,l,g:g.l,s,i});}
  return out.sort((a,b)=>a.s-b.s||a.i-b.i);
}
function navQjList(){
  const box=NAVU.qj;if(!box)return;const inp=box.querySelector('#qj-in'),ul=box.querySelector('#qj-list'),it=navQjItems(inp.value),cur=navCur();
  NAVU.qa=Math.max(0,Math.min(NAVU.qa,it.length-1));
  ul.innerHTML=it.length?it.map((x,j)=>`<li role="option" class="qj-o${j===NAVU.qa?' on':''}${x.v===cur?' cur':''}" id="qj-o-${x.v}" data-v="${x.v}" aria-selected="${j===NAVU.qa}"><span class="qj-l">${esc(x.l)}</span>${x.v===cur?'<span class="qj-here">You are here</span>':''}<span class="qj-g">${esc(x.g)}</span></li>`).join('')
    :`<li class="qj-none" role="presentation">No result matches “${esc(inp.value.trim())}”.</li>`;
  if(it.length){inp.setAttribute('aria-activedescendant','qj-o-'+it[NAVU.qa].v);const a=ul.children[NAVU.qa];if(a&&a.scrollIntoView)a.scrollIntoView({block:'nearest'});}else inp.removeAttribute('aria-activedescendant');
  const st=box.querySelector('#qj-st');if(st)st.textContent=it.length?it.length+(it.length===1?' result':' results'):'No results';
}
function navQjOpen(){
  if(NAVU.qj||!S.nation||!document.querySelector('.nav')||document.querySelector('[aria-modal="true"]'))return false;
  NAVU.ret=document.activeElement;NAVU.qa=0;
  const m=document.createElement('div');m.className='qj-modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','qj-h');
  m.innerHTML=`<button type="button" class="qj-scrim" data-act="nav-qj-x" aria-label="Close" tabindex="-1"></button><div class="qj-box"><label class="qj-h" id="qj-h" for="qj-in">Search game</label><input class="qj-in" id="qj-in" type="text" role="combobox" aria-expanded="true" aria-controls="qj-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pages, cities, nations, buildings, help…"><ul class="qj-list" id="qj-list" role="listbox" aria-label="Search results"></ul><p class="qj-foot"><span id="qj-st" role="status" aria-live="polite"></span><span aria-hidden="true">↑ ↓ to choose · Enter to open · Esc to close</span></p></div>`;
  document.body.appendChild(m);NAVU.qj=m;navQjList();
  const inp=m.querySelector('#qj-in');try{inp.focus();}catch(e){}
  return true;
}
function navQjClose(back){
  const m=NAVU.qj;if(!m)return;NAVU.qj=null;m.remove();
  /* the page may have been drawn again while the search was open (a snapshot, a server's answer): the field the player
     came from is then a new element with the same id, holding the same draft */
  let r=NAVU.ret;NAVU.ret=null;if(r&&!r.isConnected&&r.id)r=document.getElementById(r.id);
  if(back&&r&&r.isConnected&&r!==document.body)try{r.focus({preventScroll:true});}catch(e){}
}
function navQjGo(v){navQjClose(false);if(!v)return;if(v===S.view&&!S.openIssue&&!S.result){navFocusMain();return;}go(v);navFocusMain();}
document.addEventListener('keydown',e=>{
  if(NAVU.qj){const m=NAVU.qj,inp=m.querySelector('#qj-in'),n=m.querySelectorAll('.qj-o').length;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();navQjClose(true);return;}
    if(e.key==='Tab'){e.preventDefault();if(inp)inp.focus();return;}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(n){NAVU.qa=(NAVU.qa+(e.key==='ArrowDown'?1:-1)+n)%n;navQjList();}return;}
    if(e.key==='Enter'&&e.target===inp){e.preventDefault();const o=m.querySelectorAll('.qj-o')[NAVU.qa];if(o)navQjGo(o.dataset.v);return;}
    return;}
  const sh=document.getElementById('more-sheet');
  if(sh&&!sh.closest('[inert]')){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();navMore(false);return;}if(e.key==='Tab')navTrap(e,sh);return;}
  if(e.defaultPrevented||e.altKey||e.isComposing)return;
  const k=e.key==='/'&&!e.ctrlKey&&!e.metaKey,ck=(e.ctrlKey||e.metaKey)&&(e.key==='k'||e.key==='K')&&!e.shiftKey;
  if((k||ck)&&(!navTyping(e.target)||ck)&&navQjOpen())e.preventDefault();
},true);
document.addEventListener('input',e=>{if(e.target&&e.target.id==='qj-in'){NAVU.qa=0;navQjList();}});
document.addEventListener('click',e=>{
  const o=e.target&&e.target.closest?e.target.closest('.qj-o'):null;if(o&&NAVU.qj){navQjGo(o.dataset.v);return;}
  const el=e.target&&e.target.closest?e.target.closest('[data-act]'):null;if(!el)return;const a=el.dataset.act;
  if(a==='nav-qj-x'){navQjClose(true);return;}
  if(a==='nav-grp'){const g=el.dataset.g,w=el.closest('.nav-grp'),sh=navShut();if(!g||!w)return;const shut=!w.classList.contains('shut');
    if(shut)sh.add(g);else sh.delete(g);navShutSave();
    for(const x of document.querySelectorAll(`.nav-grp[data-g="${g}"]`)){x.classList.toggle('shut',shut);const h=x.querySelector('.nav-gh');if(h)h.setAttribute('aria-expanded',String(!shut));}
    return;}
  if(a==='nav-more'){navMore(!S.moreOpen);return;}
  if(a==='nav-more-x'){navMore(false);return;}
  if(a==='nav-skip'){navFocusMain();return;}
  if(a==='go'&&S.moreOpen)S.moreOpen=false;
});
try{const mq=window.matchMedia('(max-width:959px)'),f=()=>{try{if(S.nation)render();}catch(e){}};if(mq.addEventListener)mq.addEventListener('change',f);else if(mq.addListener)mq.addListener(f);}catch(e){}

/* ───────── Round 11 V: page polish ───────── */
/* the milestone list on the Nation page: a large nation folds the older milestones it has passed, keeping the last three and those ahead */
function mileList(pop,li){
  const L=mileShown(pop),d=L.filter(m=>pop>=m.p-1e-9).length,k=d>6?d-3:0;
  return (k?`<details class="miles-past"><summary>${k} earlier milestones reached</summary><ol class="miles">${L.slice(0,k).map(li).join('')}</ol></details>`:'')+`<ol class="miles">${L.slice(k).map(li).join('')}</ol>`;
}

/* ───────── Round 11, B1: bug fixes (helpers) ───────── */
/* The player's own record, including the copy the issue draw works on (syncInbox clones the nation). */
function b1Mine(n){return !!(n&&!n.npc&&S.nation&&(n===S.nation||(n.seed!=null&&n.seed===S.nation.seed&&n.founded===S.nation.founded)));}
/* Issue conditions on resources and trade. Eleven issues ask for these (eight of them since Version 19), but they
   were never defined, so those issues could never arrive. makes: at least 1 unit a day of food, timber, iron,
   oil or goods; trades: at least one active trade deal. Safe for any nation (false when unknown). */
function b1Econ(n){const E=economy();let i=E.byDoc.get(n);if(i===undefined&&b1Mine(n))i=E.T.byId[myId()];return {E,i};}
function makes(n,r){try{if(!n||!RES.includes(r))return false;const {E,i}=b1Econ(n);return i!==undefined&&E.prod[r][i]>=1;}catch(e){return false;}}
function trades(n){try{if(!n)return false;const {E,i}=b1Econ(n);if(i===undefined)return false;const id=E.T.list[i].id;return E.active.some(d=>d.a===id||d.b===id);}catch(e){return false;}}
/* “the Reach”, the issues’ short name for the region, follows the player’s region as “the Meridian Reach” already does
   (“every capital in the Reach” reads “every capital in the Frostmarch”). */
function b1Reach(m,t,a){if(REG_MER)return m;const r=REG.the.replace(/^the /,'');return a?t+'he '+a+r:(t==='T'?cap1(REG.the):REG.the);}
/* The clock an issue draw is judged at: the inbox slot's own time, or a computer nation's law time. Round 9 made the
   same record always draw the same issues, whoever looks and whenever; the condition helpers that read the clock
   (the season, the population, the Assembly, the leader's age, the Games) read the viewer's clock instead, so an
   issue on the desk changed when the season turned before it was answered, and computer nations' laws differed
   between viewers. var, not let: draws can run before this line during start-up. */
var B1_AT=null;
function b1Now(){return B1_AT!=null?B1_AT:Date.now();}
function b1Draw(m){const k=B1_AT;B1_AT=m.issueClock;try{return nextEntry(m);}finally{B1_AT=k;}}
function b1NpcReq(c,x,d){const k=B1_AT;B1_AT=npcLawAt(x.id,d);try{return safeReq(c,x);}finally{B1_AT=k;}}

/* ───────── Round 11 polish (B2): bug fixes for the map, space and the newer systems ───────── */
/* Claims count only where territory() accepts them: not within 2 hexes of another nation's capital, and no more
   than 45 hexes from your own (see the claims loop in territory). The claim frontier, block plans, automatic
   spending and the tile inspector used to offer such hexes: the claim was written, ignored, and offered again,
   and automatic spending wrote the same claims every tick. claimOk(T,c) says whether a claim on c would count. */
function claimBan(T){
  const me=myId();if(T._ban&&T._banMe===me)return T._ban;
  const mi=T.byId[me],B=new Uint8Array(MAP.N);
  T.list.forEach((y,j)=>{if(j===mi)return;for(const [c] of ringCells(y.cap,2))B[c]=1;});
  T._ban=B;T._banMe=me;T._banCap=mi===undefined?-1:T.list[mi].cap;return B;
}
/* Claim reach (2026-11-09): a claim counts within CAP_REACH of the capital or within the reach of any of the
   nation's own cities: 10 hexes plus one per building, at most 20, all raised by half (15 to 30). Cities made
   after the shown moment (atlas, TERR_AT) do not lend reach. */
/* 2026-11-09: on top, the average upgrade tier of the city's buildings (ug 0–5: none, grey, green, blue,
   purple, gold) adds REACH_TIER hexes, read between steps, so upgrading every building to gold gives +15 */
const CAP_REACH=68,REACH_TIER=[0,0,3,6,10,15];
function reachTierBonus(c){const bs=Array.isArray(c&&c.b)?c.b:[];if(!bs.length)return 0;
  const avg=bs.reduce((a,b)=>a+Math.max(0,Math.min(5,b&&b.tr>=2?5:+(b&&b.ug)||0)),0)/bs.length,lo=Math.floor(avg),f=avg-lo;
  return Math.round(REACH_TIER[lo]+(lo<5?(REACH_TIER[lo+1]-REACH_TIER[lo])*f:0));}
const cityReach=c=>Math.round(Math.min(20,10+(Array.isArray(c.b)?c.b.length:0))*1.5)+reachTierBonus(c);
function inReach(x,cell){
  if(hexDist(cell,x.cap)<=CAP_REACH)return true;
  const cs=x&&x.n&&Array.isArray(x.n.cities)?x.n.cities:[];
  for(const c of cs){if(!(c&&c.c>=0))continue;if(TERR_AT!=null&&(c.t||0)>TERR_AT)continue;if(hexDist(cell,c.c)<=cityReach(c))return true;}
  return false;
}
function claimOk(T,c){if(claimBan(T)[c])return false;const mi=T.byId[myId()];return mi===undefined||inReach(T.list[mi],c);}
function claimBanNote(T,cell,n){
  if(claimOk(T,cell))return '';const mi=T.byId[myId()];
  if(claimBan(T)[cell]){const y=T.list.find((y,j)=>j!==mi&&hexDist(cell,y.cap)<=2);return `<p class="hint">Too close to ${y?esc(y.n.name)+'’s capital':'another capital'}. Land within 2 hexes of another nation’s capital can’t be claimed.</p>`;}
  return `<p class="hint">Too far from ${esc(n.capital||'your capital')}. Claims must lie within ${CAP_REACH} hexes of your capital, or within reach of one of your cities (15 hexes, plus a hex and a half per building up to 30, and up to 15 more as its buildings' average upgrade colour rises from grey to gold).</p>`;
}
/* “one day”, “3 days”, and “less than a day” rather than “0 days” */
const b2Days=k=>k<1?'less than a day':k===1?'one day':k+' days';
/* a change of theme (the system's, in automatic mode) redraws the Space page's canvases and the World page's region
   maps at once: only the hex maps were redrawn, so the Moon, Mars and the belt kept the old colours for ten seconds,
   and the region maps until the page was drawn again */
{const b2Theme=()=>{try{spRedraw();}catch(e){}try{btRedraw();}catch(e){}try{const w=document.querySelectorAll('canvas.wr-map[data-done]');if(w.length){w.forEach(c=>c.removeAttribute('data-done'));wrDrawSoon();}}catch(e){}};
  try{new MutationObserver(b2Theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});}catch(e){}
  try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',b2Theme);}catch(e){}}
/* territory() accepts at most 16 conquests a day from one record and ignores the rest, so a seventeenth victory
   reported a hex taken that never changed hands. The army now waits until the oldest of the day's 16 is a day old.
   Since 28 November a General Staff raises the 16 to 21, and High Command to 26 (gsCap; the map: gsCapAt).
   Since 7 December the base is 28 in any 21 hours, 33 and 38 with them (gsBaseAt, gsWin) */
function conqCap(n,now){
  now=now||Date.now();const cap=typeof gsCap==='function'?gsCap(n,now):28,w=typeof gsWin==='function'?gsWin(now):21*3600000,t=((n&&n.conq)||[]).filter(e=>e&&!e.n&&e.t>=FIX_EPOCH&&e.t>=now-w).map(e=>e.t).sort((a,b)=>b-a);
  return t.length<cap?'':`Your army has taken ${cap} hexes in the last ${Math.round(w/3600000)} hours and must hold its gains before it advances again. The next attack is possible in ${fmtDur(t[cap-1]+w-now)}.`;
}
/* clicks and tips go to what is drawn on top: a fleeting find's marker, then a news pin, then a trade route. The
   route's handlers ran first, so a pin or marker beside a capital (where routes begin) opened the route instead.
   b2Above(ctx,1): a fleeting marker is under the pointer; b2Above(ctx,2): a marker or a news pin is. */
function b2Above(ctx,lv){
  try{if(typeof flHit==='function'&&flOn()&&flHit(ctx.cv,ctx.x,ctx.y))return true;}catch(e){}
  if(lv>1)try{if(typeof nwsHit==='function'&&nwsOn()&&nwsHit(ctx.cv,ctx.x,ctx.y))return true;}catch(e){}
  return false;
}

/* ───────── Round 12 (P): provinces, states, cantons and the rest ─────────
   A player may divide the nation into provinces (or states, counties, cantons …), switched on in Customise.
   The record, n.prov (optional, normalised by prvNorm, a few kilobytes at most):
     on    1 while switched on; switching off keeps everything, so switching on again restores it
     term  the word for a division, a key of PRV_TERMS (p Province, s State, c County …)
     l     the divisions, at most PRV_MAXL (88): {id, nm, s, m?, a?, g?, c?, f?, gq?}
             id a small number, never reused; nm the name; s the seat hex; m extra seats taken in by merging
             a autonomy 0..3; g the governor {nm, tr:[2 traits], sk, lo, t, ac?} (ac: acting, after a sacking);
             c the council [Treasurer, Constable, Planner] (0 for an empty seat); f its own flag {k:'f',p,c,e,ec}
             or arms {k:'a',s,d,t,c,ct} (absent: derived from the nation's own); gq candidates seen so far
     x     hexes moved by hand {cell: id}, at most 400
     q     the last id given; r the region the seats belong to (seats are dropped after a move)
     fa    the effects now applied to the census and economy (bookkeeping, so they can be taken back)
   Which hex belongs where is derived, the same for every viewer: every hex the nation holds goes to the
   division whose seat is nearest through the nation's own land (straight hex distance for an exclave), ties
   by id, unless x says otherwise. A lost seat moves to the nearest hex still held, within six hexes; with
   none, the division lies dormant. Computer nations have none. */
const PRV_TERMS={p:['Province','Provinces'],s:['State','States'],c:['County','Counties'],k:['Canton','Cantons'],f:['Prefecture','Prefectures'],d:['Department','Departments'],o:['Oblast','Oblasts'],h:['Shire','Shires'],u:['Duchy','Duchies'],l:['Land','Lands'],e:['Earldom','Earldoms'],m:['March','Marches'],b:['Barony','Baronies'],a:['Palatinate','Palatinates'],v:['Voivodeship','Voivodeships'],i:['Emirate','Emirates'],t:['Satrapy','Satrapies'],n:['Banate','Banates'],r:['Territory','Territories']};
const PRV_MAXL=88,PRV_MAXX=400,PRV_MAXM=11,PRV_LOSTR=6,PRV_MIN=2,PRV_PER=6;
const PRV_AUT=[['Centralised','The capital runs everything.'],['Devolved','Local councils run schools, roads and parks.'],['Autonomous','Its own parliament and police.'],['Home Rule','Everything but defence and the currency.']];
/* governors' traits, at full strength: what each would do if its province held the whole nation.
   Stat keys move the census; pr economy, ar army, bu build time (as fractions); fd food (share of the province's own land yield) */
const PRV_GT={
  builder:['Builder','Builds fast',{bu:-0.08}],
  farmer:['Farmer','Works the land',{fd:0.08}],
  ironfist:['Iron Fist','Hard on crime, and on everyone else',{crime:-3,happy:-1.5}],
  reformer:['Reformer','Opens up the province',{civil:2,corrupt:-1}],
  merchant:['Merchant','Brings in trade',{pr:0.03}],
  scholar:['Scholar','Builds schools and laboratories',{edu:2,sci:1}],
  green:['Green','Guards the countryside',{env:3,pr:-0.01}],
  populist:['Populist','Popular, and loose with money',{happy:2,corrupt:1.5}],
  grafter:['Grafter','Takes a cut of everything',{corrupt:2.5,pr:-0.01}],
  showman:['Showman','Puts on a show',{tour:2,culture:1}],
  soldier:['Old Soldier','Drills the local regiment',{ar:0.04,mil:1}],
  devout:['Devout','Never misses a service',{relig:2,cons:1}],
  loyal:['Loyalist','Loyalty never falls below 40',{}],
  firebrand:['Firebrand','Stirs up local pride: loyalty settles 15 lower',{culture:1.5}]
};
const PRV_CLASH=[['loyal','firebrand'],['reformer','grafter'],['reformer','ironfist'],['populist','ironfist'],['green','farmer']];
const PRV_COUNCIL=[['Treasurer','Raises the province’s revenue'],['Constable','Runs the provincial police'],['Planner','Plans roads and building sites']];
/* Each council profile has a benefit and a drawback at full population share. */
const PRV_CP=[
  [{id:'taxhawk',name:'Tax Hawk',pro:{pr:0.015},con:{happy:-1}}, {id:'watchdog',name:'Watchdog',pro:{corrupt:-1},con:{pr:-0.01}}, {id:'investor',name:'Investor',pro:{pr:0.015},con:{cost:0.02}}],
  [{id:'enforcer',name:'Enforcer',pro:{crime:-1},con:{civil:-1}}, {id:'community',name:'Community Officer',pro:{happy:1},con:{crime:0.5}}, {id:'inspector',name:'Inspector',pro:{corrupt:-1},con:{pr:-0.01}}],
  [{id:'builder',name:'Builder',pro:{bu:-0.03},con:{cost:0.03}}, {id:'conservationist',name:'Conservationist',pro:{env:1},con:{bu:0.02}}, {id:'efficient',name:'Efficient Planner',pro:{cost:-0.03},con:{bu:0.015}}]
];
const prvProfile=(role,id)=>PRV_CP[role]&&PRV_CP[role].find(x=>x.id===id);
const PRV_FA={cost:0.06,crime:2,happy:2,civil:2,corrupt:2,edu:2,sci:2,env:2,tour:2,culture:2,mil:2,relig:2,cons:2,safety:2,pr:0.04,ar:0.05,bu:0.12,fd:40};
const PRV_FAK=Object.keys(PRV_FA);
const PRV_FXN={pr:'economy',ar:'army',bu:'build times',cost:'construction costs',fd:'food'};
const PRV={iss:null,notes:[],fd:null,ui:{sel:null,edit:false,tool:'move',msg:'',cur:-1,open:'',pick:'',ren:'',fix:null,sg:null},sgMemo:null,memo:{T:null,k:'',v:null},side:new Map(),pop:{k:'',v:null},tpl:null,tplN:-1,cz:''};

/* ── the words ── */
function prvTermOf(n){const t=n&&n.prov&&PRV_TERMS[n.prov.term];return t||PRV_TERMS.p;}
const prvT1=n=>prvTermOf(n)[0],prvT2=n=>prvTermOf(n)[1],prvLow=s=>String(s).toLowerCase();
function prvOnRec(n){const p=n&&!n.npc&&n.prov;return !!(p&&p.on&&Array.isArray(p.l)&&p.l.length);}
/* the number of divisions, for issues: 0 when off, for computer nations and for anything that is not a record */
function provinces(n){try{return prvOnRec(n)?n.prov.l.length:0;}catch(e){return 0;}}
const prvMax=held=>clamp(Math.floor(held/PRV_PER),1,PRV_MAXL);

/* ── reading and validating ── */
function prvGovNorm(g){
  if(!g||typeof g!=='object'||Array.isArray(g))return null;const nm=czText(g.nm,40);if(!nm)return null;
  const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d;
  const o={nm,tr:Array.isArray(g.tr)?[...new Set(g.tr.filter(t=>typeof t==='string'&&PRV_GT[t]))].slice(0,2):[],sk:clamp(Math.round(num(g.sk,3)),1,5),lo:clamp(Math.round(num(g.lo,60)),0,100),t:Math.max(0,num(g.t,0))};
  if(g.ac===1)o.ac=1;const seed=czText(g.seed,40);if(seed)o.seed=seed;return o;
}
function prvFlagNorm(f,n){
  if(!f||typeof f!=='object'||Array.isArray(f))return null;
  const ok=id=>prvHolds(n,id);
  if(f.k==='a'){const a=czTnKeep(czCleanArms(f,null),ok);if(!a)return null;if(a.c&&!ok(a.c))a.c='';return {k:'a',s:a.s,d:a.d,t:a.t,c:a.c,ct:a.ct};}
  if(f.k!=='f')return null;
  let o={p:PATTERNS[f.p]?f.p:DEF_FLAG.p,c:[0,1,2].map(i=>safeColor(f.c&&f.c[i],DEF_FLAG.c[i])),e:EMBLEMS[f.e]?f.e:'none',ec:safeColor(f.ec,'#F2C230')};
  /* the flag designer's own normaliser, when it has one, keeps any newer fields; what the nation holds is asked here
     (prvHolds), not there: flagNorm with a nation asks czHolds, which drops a Shop piece from a record being read */
  if(typeof flagNorm==='function'){try{const v=flagNorm(Object.assign({},f,{k:undefined}));if(v&&typeof v==='object'){delete v.k;o=v;}}catch(e){}}
  if(typeof FG_PU==='object'&&FG_PU[o.p]&&!ok(FG_PU[o.p]))o.p=FG_PFB[o.p];
  if(o.e!=='none'&&!ok(o.e))o.e='none';
  if(o.ce&&!ok(o.ce))delete o.ce;
  if(Array.isArray(o.layers)){o.layers=o.layers.filter(l=>l.k!=='emblem'||ok(l.e));if(!o.layers.length)delete o.layers;}
  return Object.assign({k:'f'},o);
}
/* may a division's flag or arms keep this piece? On the player's own nation, what they hold now (czHolds). On a record
   being read, what the record says it holds (n.cz.u, written at every save): it is not on the page yet, so czHolds found
   no owner for a Shop emblem and every one was dropped at each load, a layer or the main emblem, and the next save kept
   the loss. The national flag reads its record the same way (0160 and 0390 NORM_HOOKS; Svoboda's dragons, 18-19 Dec 2026) */
function prvHolds(n,id){
  const u=czU(id);if(!u||u.src==='free')return true;if(!n||n.npc)return false;
  if(n===S.nation)return czHolds(n,id,n.cz);
  return !!(n.cz&&Array.isArray(n.cz.u)&&n.cz.u.includes(id));
}
function prvNorm(d,n){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;
  const reg=(n&&typeof n.reg==='string'&&n.reg)||REG.id,same=typeof d.r!=='string'||d.r===reg;
  const cellOk=c=>Number.isInteger(c)&&c>=0&&c<MAP.N&&MAP.T[c]>=2;
  const o={on:d.on===1||d.on===true?1:0,term:typeof d.term==='string'&&PRV_TERMS[d.term]?d.term:'p',l:[],x:{},q:Number.isInteger(d.q)&&d.q>0&&d.q<1e6?d.q:0,r:reg};
  const ids=new Set();
  for(const p of Array.isArray(d.l)?d.l:[]){
    if(o.l.length>=PRV_MAXL)break;if(!p||typeof p!=='object')continue;
    const id=p.id;if(!Number.isInteger(id)||id<1||id>=1e6||ids.has(id))continue;
    const q={id,nm:czText(p.nm,32)||'Unnamed',s:same&&cellOk(p.s)?p.s:-1};
    if(same&&Array.isArray(p.m)){const m=[],seen=new Set();for(const a of p.m){if(m.length>=PRV_MAXM)break;if(!Array.isArray(a)||!cellOk(a[0])||!Number.isInteger(a[1])||a[1]<1||a[1]>=1e6||seen.has(a[0]))continue;seen.add(a[0]);m.push([a[0],a[1]]);}if(m.length)q.m=m;}
    if(Number.isInteger(p.a)&&p.a>0&&p.a<=3){q.a=p.a;if(typeof p.at==='number'&&isFinite(p.at)&&p.at>1.7e12&&p.at<=Date.now()+DAY)q.at=Math.round(p.at);}
    const g=prvGovNorm(p.g);if(g)q.g=g;
    if(Array.isArray(p.c)){const c=[0,1,2].map(j=>{const v=prvGovNorm(p.c[j]),profile=v&&prvProfile(j,p.c[j].profile);if(profile)v.profile=profile.id;return v;});if(c.some(Boolean))q.c=c.map(v=>v?Object.assign(v,{tr:[]}):0);}
    const f=prvFlagNorm(p.f,n);if(f)q.f=f;
    if(Number.isInteger(p.gq)&&p.gq>0&&p.gq<1e6)q.gq=p.gq;
    ids.add(id);o.l.push(q);if(id>o.q)o.q=id;
  }
  if(same&&d.x&&typeof d.x==='object'&&!Array.isArray(d.x)){let k=0;for(const key of Object.keys(d.x)){if(k>=PRV_MAXX)break;const c=+key,v=d.x[key];if(String(c)!==key||!cellOk(c)||!ids.has(v))continue;o.x[key]=v;k++;}}
  if(d.fa&&typeof d.fa==='object'&&!Array.isArray(d.fa)){const fa={};for(const k of PRV_FAK){const v=d.fa[k];if(typeof v==='number'&&isFinite(v)&&v!==0)fa[k]=clamp(v,k==='fd'?0:-PRV_FA[k],PRV_FA[k]);}if(Object.keys(fa).length)o.fa=fa;}
  return o;
}
NORM_HOOKS.push((n,d)=>{if(n.npc){delete n.prov;return;}const v=prvNorm(d&&d.prov,n);if(v)n.prov=v;else delete n.prov;});
/* a division's flag or arms using something earned or bought records what the nation holds, as the national flag does,
   so the record keeps it at the next load (prvHolds) */
function prvFlagUses(n){
  const out=[];for(const q of (n&&n.prov&&Array.isArray(n.prov.l)?n.prov.l:[])){const f=q&&q.f;if(!f)continue;
    if(f.k==='a'){out.push(f.c,...[f.ct,...(Array.isArray(f.t)?f.t:[])].map(t=>CZ_TN_U[t]));continue;}
    out.push(f.e,f.ce,typeof FG_PU==='object'?FG_PU[f.p]:'');for(const l of Array.isArray(f.layers)?f.layers:[])if(l&&l.k==='emblem')out.push(l.e);}
  return out.filter(id=>id&&czU(id)&&UNLOCKS[id].src!=='free');
}
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.prov||!prvFlagUses(n).length)return;
  if(!n.cz||typeof n.cz!=='object')n.cz={};
  n.cz.u=[...unlocksOf(n)].filter(id=>czU(id)&&UNLOCKS[id].src!=='free').sort();
});

/* ── sea links: a short crossing counts as touching ──
   Two hexes of one nation's land touch across a strait of at most SEA_LINK hexes of water, or by a finished
   shipping connection between two of its cities. Divisions use it: a hex moves across a strait, two divisions
   on either shore merge, and a division over a strait is still one piece. Islands (patches of a nation's land
   joined edge to edge) are kept beside it: a whole island may belong to any division. */
/* 2026-11-09: straits between separate landmasses reach SEA_LINK (12) hexes; along one coast of a single
   landmass the old SEA_NEAR (2) still applies, so a long coast does not touch itself around a bay */
const SEA_LINK=12,SEA_NEAR=2,SEA_MEMO=new WeakMap();
function seaShips(T,i,now){
  const x=T.list[i],out=[];if(!x||x.npc||!Array.isArray(x.n.infra))return out;
  const hb=c=>cityList(x.n).some(ct=>ct.c===c&&(ct.b||[]).some(b=>b.k==='harbour'&&b.d<=now));
  /* a finished sea tunnel joins its two shores as a shipping connection does, harbour or not */
  for(const r of x.n.infra)if(r&&(r.k==='sea'||r.k==='tunnel')&&r.reg===REG.id&&r.d<=now&&T.owner[r.a]===i&&T.owner[r.b]===i&&MAP.T[r.a]>=2&&MAP.T[r.b]>=2&&(r.k==='tunnel'||hb(r.a)))out.push([r.a,r.b]);
  return out;
}
function seaMemo(T,i){let m=SEA_MEMO.get(T);if(!m)SEA_MEMO.set(T,m=new Map());let e=m.get(i);if(!e)m.set(i,e={});return e;}
/* cell → Set of the nation's own land hexes it touches across water */
function seaLinks(T,i){
  const ships=seaShips(T,i,Date.now()),k=RECL.sig+'|'+ships.join(';'),e=seaMemo(T,i);if(e.lk===k&&e.links)return e.links;
  const pid=landPatches(T,i),m=new Map(),add=(a,b)=>{if(a===b)return;let s=m.get(a);if(!s)m.set(a,s=new Set());s.add(b);};
  for(let c=0;c<MAP.N;c++){
    if(T.owner[c]!==i||MAP.T[c]<2)continue;let wet=false;for(let d=0;d<6&&!wet;d++){const v=MAP.nbr[c*6+d];if(v>=0&&MAP.T[v]<2)wet=true;}if(!wet)continue;
    const seen=new Set([c]);let fr=[c];
    for(let step=0;step<SEA_LINK&&fr.length;step++){
      const nx=[];for(const a of fr)for(let d=0;d<6;d++){const v=MAP.nbr[a*6+d];if(v<0||seen.has(v)||MAP.T[v]>=2)continue;seen.add(v);nx.push(v);}fr=nx;
      for(const w of fr)for(let d=0;d<6;d++){const v=MAP.nbr[w*6+d];if(v>=0&&v!==c&&MAP.T[v]>=2&&T.owner[v]===i&&(step<SEA_NEAR||pid.get(c)!==pid.get(v))){add(c,v);add(v,c);}}
    }
  }
  for(const [a,b] of ships){add(a,b);add(b,a);}
  e.lk=k;e.links=m;return m;
}
/* the nation's islands: id (cell → island number), size (island number → hexes) and main (the capital's island) */
function seaIsles(T,i){
  const e=seaMemo(T,i);if(e.isles)return e.isles;
  const id=landPatches(T,i),size=new Map();for(const v of id.values())size.set(v,(size.get(v)||0)+1);
  const cap=T.list[i]?T.list[i].cap:-1;return e.isles={id,size,main:id.has(cap)?id.get(cap):-1};
}
/* does your nation hold land apart from the capital's island? */
function prvHasIsles(T){const i=T.byId[myId()];return i!==undefined&&seaIsles(T,i).size.size>1;}
/* an island of a single hex, which may be a division on its own */
function prvIslet(T,i,c){const I=seaIsles(T,i),k=I.id.get(c);return k!==undefined&&I.size.get(k)===1;}
/* does hex c touch any of these hexes, edge to edge or across a strait? */
function prvTouch(T,i,c,cells){
  const set=new Set(cells);for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&set.has(v))return true;}
  const ls=seaLinks(T,i).get(c);if(ls)for(const v of ls)if(set.has(v))return true;return false;
}
/* can two divisions become one without leaving it in more pieces than either had? */
function prvCanJoin(T,i,a,b){return prvPieces(a.cells.concat(b.cells),T,i)<=Math.max(1,prvPieces(a.cells,T,i),prvPieces(b.cells,T,i));}

/* ── which hex belongs where ── */
/* a short key for the parts of a record that move borders (worked out every time: a record being edited changes in place) */
function prvSigOf(P){
  let v=(P.on?1:0)+':';for(const q of P.l){v+=q.id+'@'+q.s;if(q.m)for(const a of q.m)v+='+'+a[0]+'.'+a[1];v+=',';}
  v+='/';const x=P.x;if(x)for(const k in x)v+=k+'='+x[k]+',';return v;
}
/* split nation i's land among the divisions of P; pv (Int16Array, -1 where unset) gets each hex's index in out.all, offset by base */
function prvSplit(T,i,P,cells,pv,base){
  const held=c=>c>=0&&T.owner[c]===i,cap=T.list[i].cap;
  const prov=P.l.map((q,j)=>({gi:base+j,o:i,id:q.id,q,nm:q.nm,seat:-1,src:[],srcK:[],cells:[],dorm:false,cap:false})).sort((a,b)=>a.id-b.id);
  prov.forEach((p,j)=>{p.gi=base+j;});
  const taken=new Set();
  for(const p of prov)if(held(p.q.s)&&!taken.has(p.q.s)){p.seat=p.q.s;taken.add(p.seat);}
  for(const p of prov){if(p.seat>=0)continue;const s=p.q.s;if(s<0){p.dorm=true;continue;}
    let best=-1,bd=PRV_LOSTR+1;for(const c of cells){if(taken.has(c))continue;const d=hexDist(c,s);if(d<bd||(d===bd&&c<best)){bd=d;best=c;}}
    if(best<0)p.dorm=true;else{p.seat=best;p.moved=1;taken.add(best);}}
  for(const p of prov){if(p.dorm)continue;p.src.push(p.seat);p.srcK.push(p.id);for(const [a,k] of p.q.m||[])if(held(a)&&!taken.has(a)){p.src.push(a);p.srcK.push(k);taken.add(a);}}
  let act=prov.filter(p=>!p.dorm);
  if(!act.length&&prov.length&&cells.length){const p=prov[0];p.dorm=false;p.seat=held(cap)?cap:cells[0];p.src=[p.seat];p.srcK=[p.id];p.moved=1;act=[p];}
  /* through the nation's own land, nearest seat first; ties by id (a seat taken in by a merger keeps its old id, so a merger moves no border) */
  const srcs=[];for(const p of act)p.src.forEach((c,j)=>srcs.push([p.srcK[j],c,p]));srcs.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const q=[];for(const [,c,p] of srcs){pv[c]=p.gi;q.push(c);}
  for(let h=0;h<q.length;h++){const c=q[h],g=pv[c];for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb<0||pv[nb]>=0||!held(nb))continue;pv[nb]=g;q.push(nb);}}
  /* exclaves: by straight hex distance */
  for(const c of cells)if(pv[c]<0&&srcs.length){let best=srcs[0][2],bd=1e9;for(const [,s,p] of srcs){const d=hexDist(c,s);if(d<bd){bd=d;best=p;}}pv[c]=best.gi;}
  /* hexes moved by hand */
  const byId=new Map(prov.map(p=>[p.id,p])),x=P.x||{};
  for(const key in x){const c=+key,p=byId.get(x[key]);if(!p||p.dorm||!held(c)||taken.has(c))continue;pv[c]=p.gi;}
  return {prov,act,byId};
}
/* everything about one nation's divisions: cells, seats, neighbours, labels and the border lines */
function prvBuild(T,i,P,cells,pv,base){
  const S0=prvSplit(T,i,P,cells,pv,base),{prov}=S0,cap=T.list[i].cap;
  for(const c of cells){const p=prov[pv[c]-base];if(p)p.cells.push(c);}
  const seg=[],adj=prov.map(()=>new Set());
  for(const c of cells){const a=pv[c],x=MAP.cx[c],y=MAP.cy[c];for(let d=0;d<3;d++){const nb=MAP.nbr[c*6+d];if(nb<0||T.owner[nb]!==i)continue;const b=pv[nb];if(b===a||b<0)continue;const k=(d+1)%6;
    seg.push(x+HCX[d]*HEX_R,y+HCY[d]*HEX_R,x+HCX[k]*HEX_R,y+HCY[k]*HEX_R);adj[a-base].add(b-base);adj[b-base].add(a-base);}}
  /* divisions facing each other across a strait are neighbours too (no border line, but never the same tint) */
  try{for(const [c,ls] of seaLinks(T,i)){const a=pv[c];if(a<base||a>=base+prov.length)continue;for(const v of ls){const b=pv[v];if(b<base||b>=base+prov.length||b===a)continue;adj[a-base].add(b-base);adj[b-base].add(a-base);}}}catch(e){}
  for(const p of prov){
    p.adj=[...adj[p.gi-base]].sort((a,b)=>a-b);p.cap=p.cells.includes(cap);
    let sx=0,sy=0;for(const c of p.cells){sx+=MAP.cx[c];sy+=MAP.cy[c];}const n=p.cells.length;
    p.label=-1;if(n){let bd=Infinity;sx/=n;sy/=n;for(const c of p.cells){const d=(MAP.cx[c]-sx)**2+(MAP.cy[c]-sy)**2;if(d<bd){bd=d;p.label=c;}}}
  }
  /* tints: neighbours never share one */
  for(const p of prov){const used=new Set(p.adj.map(j=>prov[j].tint).filter(v=>v!=null));let t=0;while(used.has(t)&&t<5)t++;p.tint=t%5;}
  return {i,id:T.list[i].id,P,prov,byId:S0.byId,act:S0.act,seg:new Float32Array(seg),cells,held:cells.length,max:prvMax(cells.length),capP:prov.find(p=>p.cap)||null,pv,base};
}
/* the divisions of every player nation on the map, cached on the territory and the records */
function prvState(T){
  T=T||territory();
  let k='';for(let i=0;i<T.list.length;i++){const x=T.list[i];if(!x.npc&&prvOnRec(x.n))k+=x.id+'#'+prvSigOf(x.n.prov)+'|';}
  const M=PRV.memo;if(M.T===T&&M.k===k&&M.v){for(const [i,N] of M.v.nats)prvBind(N,T.list[i].n.prov);return M.v;}
  const pv=new Int16Array(MAP.N).fill(-1),nats=new Map(),all=[],want=new Map();
  T.list.forEach((x,i)=>{if(!x.npc&&prvOnRec(x.n))want.set(i,[]);});
  if(want.size)for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o>=0){const a=want.get(o);if(a)a.push(c);}}
  for(const [i,cells] of want){const N=prvBuild(T,i,T.list[i].n.prov,cells,pv,all.length);all.push(...N.prov);nats.set(i,N);}
  const v={T,pv,all,nats};PRV.memo={T,k,v};return v;
}
/* the borders are cached by geometry only, so names, governors and flags are read from the record in hand */
function prvBind(N,P){if(!N||!P||N.P===P)return N;const by=new Map(P.l.map(q=>[q.id,q]));for(const p of N.prov){const q=by.get(p.id);if(q){p.q=q;p.nm=q.nm;}}N.P=P;return N;}
/* one nation's divisions under a record not yet on the map (a save in progress, or an edit being checked) */
function prvNatWith(T,i,P){
  const st=prvState(T),N=st.nats.get(i),sg=prvSigOf(P);if(N&&prvSigOf(N.P)===sg)return prvBind(N,P);
  const key=T.list[i].id+'#'+sg,hit=PRV.side.get(key);if(hit&&hit.T===T)return prvBind(hit.N,P);
  const cells=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]===i)cells.push(c);
  const M=prvBuild(T,i,P,cells,new Int16Array(MAP.N).fill(-1),0);
  if(PRV.side.size>12)PRV.side.clear();PRV.side.set(key,{T,N:M});return M;
}
/* the province index (into st.all) of a hex, or -1 */
function prvAt(T,cell){if(!(cell>=0))return null;const st=prvState(T),g=st.pv[cell];return g>=0?st.all[g]:null;}
function prvNatOf(T,i){return prvState(T).nats.get(i)||null;}
/* the nation index of a record in T (by seed, so a clone of the record finds itself too) */
function prvIdx(T,n){if(!n)return undefined;if(S.nation&&n.seed===S.nation.seed)return T.byId[myId()];for(let i=0;i<T.list.length;i++){const x=T.list[i];if(!x.npc&&x.n&&x.n.seed===n.seed)return i;}return undefined;}

/* ── people: each city's own population, and a share of the countryside by hexes and what they yield ── */
const prvCellW=c=>1+0.6*CELL_RES.food[c]+0.3*(CELL_RES.timber[c]+CELL_RES.iron[c])+0.5*CELL_RES.oil[c];
function prvPops(T,N){
  if(!N)return N;const x=T.list[N.i],pop=x&&isFinite(x.pop)?Math.max(0,x.pop):0,CS=cityState(T),cp=cpState(T),b=Math.floor(Date.now()/60000);
  if(N._pk&&N._pk.cp===cp&&N._pk.b===b&&N._pk.pop===pop)return N;
  const pv=N.pv,base=N.base;
  for(const p of N.prov){p.cities=[];p.cpop=0;p.w=0;p.food=0;}
  let csum=0;
  for(const ct of CS.all){if(!ct.active||ct.hi!==N.i)continue;const p=N.prov[pv[ct.c]-base];const v=cpPop(ct,T);csum+=v;if(p){p.cities.push({ct,pop:v});p.cpop+=v;}}
  let W=0;for(const p of N.prov){for(const c of p.cells){const w=prvCellW(c);p.w+=w;p.food+=CELL_RES.food[c];}W+=p.w;}
  const rural=Math.max(0,pop-csum);let acc=0;const live=N.prov.filter(p=>p.cells.length);
  live.forEach((p,j)=>{p.pop=j===live.length-1?Math.max(0,pop-acc):p.cpop+(W>0?rural*p.w/W:0);acc+=p.pop;});
  for(const p of N.prov){if(!p.cells.length)p.pop=0;p.share=pop>0?p.pop/pop:0;p.cities.sort((a,b)=>b.pop-a.pop);
    const on=p.cities.find(c=>c.ct.c===p.seat);p.capCity=on?on.ct:p.cities.length?p.cities[0].ct:null;}
  N.pop=pop;N._pk={cp,b,pop};return N;
}
function prvTown(n,cell){const h=hash(String((n&&n.seed)||'')+':pvt:'+cell);return CITY_ROOTS[h%CITY_ROOTS.length]+CITY_ENDS[(h>>>5)%CITY_ENDS.length];}
function prvCapName(n,p){return p.capCity?p.capCity.nm:prvTown(n,p.seat>=0?p.seat:p.q.s);}

/* ── governors: loyalty drifts towards a level set by autonomy, traits and how the province is doing ── */
function prvLoyAim(n,p,N){
  const g=p.q.g;if(!g||g.ac)return 50;
  const s=(n&&n.s)||{},hap=clamp(((s.happy==null?50:s.happy)-50)/6,-6,6);
  let dens=0;if(N&&N.pop>0&&p.cells.length&&N.held){const r=(p.pop/p.cells.length)/(N.pop/N.held);dens=clamp(5*Math.log2(Math.max(0.05,r)),-5,5);}
  let v=50+7*(p.q.a||0)+hap+dens;if(g.tr.includes('firebrand'))v-=15;if(g.tr.includes('loyal'))v=Math.max(v,45);
  return clamp(v,5,95);
}
function prvLoy(n,p,N,now){
  const g=p.q.g;if(!g)return null;const L=prvLoyAim(n,p,N),dt=Math.max(0,(now||Date.now())-(g.t||0))/DAY;
  let v=L+(g.lo-L)*Math.pow(0.85,dt);if(g.tr.includes('loyal'))v=Math.max(40,v);return clamp(v,0,100);
}
const prvLoyWord=v=>v>=70?'Devoted':v>=45?'Steady':v>=25?'Restless':'Disloyal';
/* when a governor's loyalty fell below 25 (null while it is 25 or more) */
function prvDisloyalAt(n,p,N,now){
  const g=p.q.g;if(!g||g.ac)return null;const v=prvLoy(n,p,N,now);if(v==null||v>=25)return null;
  if(g.lo<25)return g.t||0;const L=prvLoyAim(n,p,N);if(L>=25)return g.t||0;
  return Math.min(now,(g.t||0)+DAY*Math.log((25-L)/(g.lo-L))/Math.log(0.85));
}
/* how many governors of a nation are disloyal now (for issues) */
function provDisloyal(n){
  try{if(!prvOnRec(n))return 0;const T=territory(),i=prvIdx(T,n);if(i===undefined)return 0;const N=prvPops(T,prvNatWith(T,i,n.prov)),now=Date.now();
    return N.prov.filter(p=>p.cells.length&&p.q.g&&!p.q.g.ac&&prvLoy(n,p,N,now)<25).length;}catch(e){return 0;}
}

/* ── what the divisions do: governors' traits, councils and autonomy, weighted by each one's share of the people ── */
function prvFxOf(n,p,N,now){
  const out={},add=(k,v)=>{if(v)out[k]=(out[k]||0)+v;},w=p.share||0,q=p.q,g=q.g;
  if(g&&!g.ac){const lf=prvLoy(n,p,N,now)<25?0.5:1;for(const t of g.tr){const e=PRV_GT[t][2];for(const k in e)add(k,k==='fd'?e[k]*p.food*lf:e[k]*w*lf);}}
  const a=q.a||0;if(a){add('happy',0.8*a*w);add('civil',0.7*a*w);add('pr',-0.01*a*w);add('bu',0.03*a*w);}
  /* a councillor's work by skill; the nation's research adds to the work of the able ones */
  const c=q.c||[],pc=rsFxN(n).pc||0,ck=x=>(x.sk-2)*(x.sk>2?1+pc:1);
  if(c[0])add('pr',0.01*ck(c[0])*w);
  if(c[1]){add('crime',-ck(c[1])*w);add('safety',0.5*ck(c[1])*w);}
  if(c[2])add('bu',-0.03*ck(c[2])*w);
  for(let k=0;k<3;k++){const profile=c[k]&&prvProfile(k,c[k].profile);if(profile)for(const e of [profile.pro,profile.con])for(const key in e)add(key,e[key]*w);}
  return out;
}
function prvTarget(n,N,now){
  const out={};if(!N)return out;
  for(const p of N.prov){if(!p.cells.length)continue;const f=prvFxOf(n,p,N,now);for(const k in f)out[k]=(out[k]||0)+f[k];}
  for(const k of Object.keys(out)){const fr=!STATS[k]&&k!=='fd',r=fr?1e4:100,v=Math.round(clamp(out[k],k==='fd'?0:-PRV_FA[k],PRV_FA[k])*r)/r;if(v)out[k]=v;else delete out[k];}
  return out;
}
/* words for a set of effects: “Crime −1.0, Happiness −0.5, economy +1%” */
function prvFxWords(f){
  const out=[];for(const k of PRV_FAK){const v=f[k];if(!v)continue;
    if(STATS[k]){if(Math.abs(v)>=0.05)out.push(`${STATS[k].n} ${v>0?'+':'−'}${Math.abs(v).toFixed(1)}`);}
    else if(k==='fd'){if(v>=0.05)out.push(`food +${fmtAmt(v)} a day`);}
    else{const pc=Math.abs(v)*100;if(pc>=0.05)out.push(`${PRV_FXN[k]} ${k==='bu'?(v<0?'−':'+'):(v>0?'+':'−')}${pc<1?pc.toFixed(1):Math.round(pc*10)/10}%`);}}
  return out;
}
/* a trait at full strength, in words */
function prvTraitWords(t){const e=PRV_GT[t][2],ks=Object.keys(e);if(!ks.length)return PRV_GT[t][1];
  return ks.map(k=>STATS[k]?`${STATS[k].n} ${e[k]>0?'+':'−'}${Math.abs(e[k])}`:k==='fd'?`food from the province’s land +${Math.round(e[k]*100)}%`:`${PRV_FXN[k]} ${e[k]>0?'+':'−'}${Math.round(Math.abs(e[k])*100)}%`).join(', ');}
/* the stored effects, for the economy (read on every call, so they must be cheap) */
function prvFa(n){const p=n&&!n.npc&&n.prov;return p&&p.fa?p.fa:null;}

/* ── a division's hexes, and how many pieces a set of hexes falls into ── */
function prvOfCell(N,c){if(!N||!(c>=0))return null;const g=N.pv[c]-N.base;return g>=0&&g<N.prov.length?N.prov[g]:null;}
/* hexes join edge to edge or across a strait (sea links). With a nation (T, i), a piece made only of whole islands of
   that nation is not counted: an island can belong to any division, so a division is one piece and any whole islands */
function prvPieces(cells,T,i){
  if(!cells.length)return 0;
  const set=new Set(cells),seen=new Set(),own=T&&i!==undefined,L=own?seaLinks(T,i):null,I=own?seaIsles(T,i):null;let k=0,whole=0;
  for(const c of cells){if(seen.has(c))continue;k++;seen.add(c);const q=[c];
    for(let h=0;h<q.length;h++){const a=q[h];
      for(let d=0;d<6;d++){const nb=MAP.nbr[a*6+d];if(nb>=0&&set.has(nb)&&!seen.has(nb)){seen.add(nb);q.push(nb);}}
      const ls=L&&L.get(a);if(ls)for(const nb of ls)if(set.has(nb)&&!seen.has(nb)){seen.add(nb);q.push(nb);}}
    if(I){const ids=new Set();for(const a of q)ids.add(I.id.get(a));let tot=0;for(const v of ids)tot+=v===undefined?Infinity:I.size.get(v);if(tot===q.length)whole++;}
  }
  return own?Math.max(1,k-whole):k;
}

/* ── names in the flavour of the nation's language (the same families as its citizens' names) ── */
const PRV_NM={en:['%shire','%land','%dale','North %','%wold','Upper %','%mere','%march'],nor:['%land','%mark','%dal','%fjord','%sund','%vik'],sla:['%ovo','%sk','%ava','%ograd','%ia','%insk'],
  cel:['Glen %','%more','Strath%','Kil%','Bally%','%wick'],ger:['%gau','%mark','%berg','%tal','%land','%heim'],ara:['Al-%','%abad','%iya','Wadi %','%stan'],wst:['% County','% Territory','Upper %','% Range','% Valley','% Basin'],
  stp:['%stan','%kol','%tau','%bek','%sai'],ita:['%ia','%ana','Val di %','%ese','Monte %'],por:['%ia','%inas','Alto %','%polis','Vale do %'],pol:['%nui','%iti','Motu %','%oa','%lani'],
  fre:['%ois','%ie','Haute-%','%ac','Val-%'],sea:['%buri','%ang','Ban %','%nam','%pura'],jpn:['%shima','%gawa','%yama','%saki','%hara'],him:['%ling','%kot','%pur','%gang','%tse'],
  gre:['%ia','%os','%ida','Ano %','%polis'],dut:['%land','%dam','%holt','%wijk','%veen']};
const PRV_V=/[aeiou]/i;
/* a root from a place: “Fernwick” gives Fern, “Port Ash” gives Ash */
function prvRoot(s){
  s=String(s||'').replace(/^(Port|Saint|St\.?|New|Old|Upper|Lower|North|South|East|West|Great|Greater|Little|Fort|Mount|Lake)\s+/i,'').split(/[\s-]+/)[0].replace(/[^A-Za-z]/g,'');
  for(const e of CITY_ENDS)if(s.length>=e.length+3&&s.toLowerCase().endsWith(e)){s=s.slice(0,-e.length);break;}
  return s.length>=3&&s.length<=9?s.charAt(0).toUpperCase()+s.slice(1).toLowerCase():'';
}
/* a root from a surname: its first syllable, and the next vowel when one follows a single consonant (Fujita gives Fuji) */
function prvStem(w){const m=/^[^aeiou]*[aeiou]+[^aeiou]?(?:[aeiou](?![aeiou]))?/i.exec(String(w).replace(/[^A-Za-z]/g,''));const r=m?m[0]:'';return r.length>=3?r.charAt(0).toUpperCase()+r.slice(1).toLowerCase():'';}
function prvFillNm(pat,root){
  const k=pat.indexOf('%'),pre=pat.slice(0,k),suf=pat.slice(k+1);let r=root;
  if(/[A-Za-z]$/.test(pre))r=r.toLowerCase();
  if(suf&&PRV_V.test(suf[0])&&PRV_V.test(r[r.length-1]))r=r.slice(0,-1);
  if(suf&&suf[0]===r[r.length-1])r=r.slice(0,-1);
  return pre+r+suf;
}
function prvNameIdea(n,cell,P,from){
  const fam=fkFam(n),pat=PRV_NM[fam]||PRV_NM.en,h=hash(String((n&&n.seed)||'')+':pvn:'+cell),L=FK_NAMES[fam]&&!/^(en|wst)$/.test(fam)?FK_NAMES[fam].l:null;
  const roots=[],r0=prvRoot(from);if(r0)roots.push(r0);
  for(let k=0;k<8;k++){const r=L?prvStem(L[(h>>>(k*3))%L.length]):CITY_ROOTS[(h>>>(k*3))%CITY_ROOTS.length];if(r&&!roots.includes(r))roots.push(r);}
  const used=new Set(((P&&P.l)||[]).map(q=>q.nm.toLowerCase()));
  for(const r of roots)for(let j=0;j<pat.length;j++){const nm=prvFillNm(pat[(h+j)%pat.length],r);if(nm.length<=32&&!used.has(nm.toLowerCase())&&!RV_BAD.test(nm.toLowerCase()))return nm;}
  return prvTown(n,cell);
}
function prvCapIdea(n){const c=czText(n&&n.capital,40);return c&&c.length<=22?'Greater '+c:'Capital Territory';}

/* ── governors and councillors: generated like ministers, named like the nation's citizens ── */
function prvGen(n,pid,key,gov){
  const seed=String((n&&n.seed)||'1'),m=genMinister(seed,'pv'+pid+':'+key,0),r=rng(hash(seed+':pvg:'+pid+':'+key)),pk=a=>a[Math.floor(r()*a.length)];
  const F=FK_NAMES[fkFam(n)],o={nm:F?pk(F.f)+' '+pk(F.l):m.nm,tr:[],sk:m.sk,lo:m.lo,t:0};
  if(gov){const ks=Object.keys(PRV_GT),a=pk(ks);let b=pk(ks);for(let k=0;k<8&&(b===a||prvClash(a,b));k++)b=pk(ks);o.tr=b===a||prvClash(a,b)?[a]:[a,b];}
  return o;
}
const prvClash=(a,b)=>PRV_CLASH.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
/* three candidates for a seat (role 'g' for governor, 0..2 for the council); new ones after every appointment */
function prvCands(n,q,role){
  const k=+role,start=role==='g'?0:hash(String((n&&n.seed)||'1')+':prv-profile:'+q.id+':'+role+':'+(q.gq||0))>>>0;
  return [0,1,2].map(j=>{const m=prvGen(n,q.id,role+':'+((q.gq||0)+j),role==='g');if(role!=='g'&&PRV_CP[k])m.profile=PRV_CP[k][(start+j)%PRV_CP[k].length].id;return m;});
}
/* Show both sides at this province's share, independently of the skill bonus. */
function prvProfileHTML(role,m,share){const x=prvProfile(+role,m.profile);if(!x)return '';const words=e=>prvFxWords(Object.fromEntries(Object.entries(e).map(([k,v])=>[k,v*share]))).join(', ')||'too small to measure';
  return `<div class="prv-profile"><span class="chip trait">${esc(x.name)}</span><p class="hint"><b>Pro:</b> ${esc(words(x.pro))} <span aria-hidden="true">·</span> <b>Con:</b> ${esc(words(x.con))}</p></div>`;
}
function prvNew(n,P,seat,nm,now){const id=++P.q,g=prvGen(n,id,'g0',true);g.t=now;return {id,nm,s:seat,g};}

/* ── checks ── */
/* every division that holds land keeps at least two hexes (one already smaller, after a war, may stay as it is but not
   shrink), unless it is an island of one hex */
function prvCheck(T,i,P,P0){
  const N=prvNatWith(T,i,P),O=P0?prvNatWith(T,i,P0):null,t1=prvLow(prvT1({prov:P}));
  for(const p of N.prov){if(p.dorm)continue;const k=p.cells.length,o=O&&O.byId.get(p.id),ko=o&&!o.dorm?o.cells.length:Infinity;
    if(k<PRV_MIN&&k<ko&&!(k===1&&prvIslet(T,i,p.cells[0])))return k?`${p.nm} would hold only one hex. Each ${t1} needs at least ${PRV_MIN}, unless it is an island of one hex.`:`${p.nm} would hold no land at all.`;
    /* and none falls into more pieces than it had (hexes moved by hand can cut a new border); a strait does not cut, and whole islands are free */
    const pc=prvPieces(p.cells,T,i),po=o&&!o.dorm?prvPieces(o.cells,T,i):1;if(pc>Math.max(1,po))return `${p.nm} would fall into ${pc} pieces. Each ${t1} stays in one piece, apart from whole islands.`;}
  return '';
}
/* hand-moved hexes that are no longer held, or that would go there anyway, are forgotten */
function prvPrune(T,i,P){
  const ks=Object.keys(P.x||{});if(!ks.length)return;
  const N0=prvNatWith(T,i,Object.assign({},P,{x:{}}));
  for(const k of ks){const c=+k,p=prvOfCell(N0,c);if(T.owner[c]!==i||(p&&p.id===P.x[k]))delete P.x[k];}
}
/* old seats: a division keeps the seats of those merged into it (q.m), so a merger moves no border. They hold their land
   until removed; a refusal they cause names them, and the page offers to remove them (PRV.ui.fix, while its message shows) */
const prvOld=p=>p&&!p.dorm?Math.max(0,p.src.length-1):0;
function prvFix(id,msg){PRV.ui.fix={id,msg};return msg;}
/* prvCheck against the record in hand, but when the change would cut a division between its seat and an old seat, and
   would pass without that division's old seats, say so */
function prvCheckOld(T,i,P,lead){
  const why=prvCheck(T,i,P,S.nation.prov);if(!why)return '';
  const N=prvNatWith(T,i,P),O=prvNatWith(T,i,S.nation.prov),t1=prvLow(prvT1({prov:P}));
  for(const q of P.l){if(!q.m||!q.m.length)continue;
    const p=N.byId.get(q.id),o=O.byId.get(q.id);if(!p||p.dorm||prvPieces(p.cells,T,i)<=Math.max(1,o&&!o.dorm?prvPieces(o.cells,T,i):1))continue;
    const m=q.m;delete q.m;const ok=!prvCheck(T,i,P,S.nation.prov);q.m=m;
    if(ok)return prvFix(q.id,`${lead} would cut ${q.nm} in two, between its seat and an old seat it kept when another ${t1} merged into it (a small dot on the map). Choose another hex, or remove the old seat${prvOld(p)===1?'':'s'}.`);}
  return why;
}

/* ── switching on, and the starting division ── */
function prvStart(n,T,i,now){
  const P={on:1,term:'p',l:[],x:{},q:0,r:n.reg||REG.id},cap=T.list[i].cap;let held=0;for(let c=0;c<MAP.N;c++)if(T.owner[c]===i)held++;
  P.l.push(prvNew(n,P,cap,prvCapIdea(n),now));
  if(prvMax(held)>=2){
    const cs=cityList(n).filter(c=>c.c!==cap&&T.owner[c.c]===i).sort((a,b)=>(a.t||0)-(b.t||0)||a.c-b.c);
    for(const c of cs){P.l.push(prvNew(n,P,c.c,prvNameIdea(n,c.c,P,cityLabel(n,c)),now));if(!prvCheck(T,i,P))break;P.l.pop();P.q--;}
  }
  return P;
}
function prvMine(){const n=S.nation;if(!n||n.npc)return null;const T=territory(),i=T.byId[myId()];return i===undefined?{T,i,N:null}:{T,i,N:n.prov?prvNatWith(T,i,n.prov):null};}
function prvMsg(t){PRV.ui.msg=t||'';render();}
/* change a copy of the record, check it, and save it */
function prvEdit(fn,ok){
  const n0=S.nation;if(!n0||!n0.prov)return false;
  const T=territory(),i=T.byId[myId()];if(i===undefined){prvMsg('Settle your nation on the map first.');return false;}
  const n=clone(n0),why=fn(n,n.prov,T,i);
  if(why){prvMsg(why);return false;}
  prvPrune(T,i,n.prov);commit(n);PRV.ui.msg=ok||'';render();return true;
}
function prvSwitch(on){
  const n0=S.nation;if(!n0||n0.npc)return;const now=Date.now(),n=clone(n0),T=territory(),i=T.byId[myId()];
  if(on&&!n.prov){if(i===undefined){toast('Settle your nation on the map first: the divisions are drawn on its land.');return;}n.prov=prvStart(n,T,i,now);n.log.unshift({t:now,k:'provon',a:String(n.prov.l.length),b:prvT2(n)});n.log=n.log.slice(0,60);}
  else if(n.prov)n.prov.on=on?1:0;else return;
  commit(n);render();
  toast(on?`${n.name} is divided into ${n.prov.l.length===1?'one '+prvLow(prvT1(n)):n.prov.l.length+' '+prvLow(prvT2(n))}. Open ${prvT2(n)} in the menu to draw the borders, appoint ${prvLow(prvLtAll(n))} and design their flags.`:`${prvT2(n)} are switched off. Everything is kept, so switching them on again restores them.`);
}
function prvSetTerm(t){if(!PRV_TERMS[t]||!S.nation||!S.nation.prov)return;const n=clone(S.nation);n.prov.term=t;commit(n);render();}

/* ── the editor ── */
function prvMoveHex(c,toId){
  return prvEdit((n,P,T,i)=>{
    const N=prvNatWith(T,i,P),from=prvOfCell(N,c),to=N.byId.get(toId),t1=prvLow(prvT1(n));
    if(T.owner[c]!==i||!from)return 'That hex is not yours.';
    if(!to||to.dorm)return `Choose the ${t1} to move hexes into.`;
    if(from===to)return `That hex is already in ${to.nm}.`;
    if(from.src.includes(c))return c===from.seat?`That hex is the seat of ${from.nm}. Move the seat first.`:prvFix(from.id,`That hex is an old seat of ${from.nm}, kept when another ${t1} merged into it, so it stays in ${from.nm}.`);
    if(!prvTouch(T,i,c,to.cells)){const I=seaIsles(T,i),k=I.id.get(c);return `That hex does not touch ${to.nm}, by land or across a strait of up to ${SEA_LINK} sea hexes. Each ${t1} stays in one piece, so move hexes across a shared border${k!==I.main?', or use Move islands to move this whole island':''}.`;}
    const rest=from.cells.filter(q=>q!==c);
    if(rest.length<PRV_MIN&&!(rest.length===1&&prvIslet(T,i,rest[0])))return `${from.nm} would be left with one hex. Merge the two instead.`;
    if(prvPieces(rest,T,i)>prvPieces(from.cells,T,i))return `Moving that hex would cut ${from.nm} in two.`;
    P.x[c]=toId;return prvCheck(T,i,P,S.nation.prov);
  },'');
}
/* a whole island (a patch of your land apart from the capital's) into one division, in one go */
function prvMoveIsle(c,toId){
  let k0=0,nm='';
  const ok=prvEdit((n,P,T,i)=>{
    const N=prvNatWith(T,i,P),to=N.byId.get(toId),t1=prvLow(prvT1(n)),I=seaIsles(T,i),k=I.id.get(c);
    if(T.owner[c]!==i||k===undefined)return 'That hex is not yours.';
    if(!to||to.dorm)return `Choose the ${t1} to move the island into.`;
    if(k===I.main)return `That hex is on the same land as your capital, not an island. Move single hexes there instead.`;
    const isle=[];for(const [x,v] of I.id)if(v===k)isle.push(x);
    if(isle.every(x=>prvOfCell(N,x)===to))return `That island is already all in ${to.nm}.`;
    const seat=N.prov.find(p=>p!==to&&!p.dorm&&p.src.some(s=>isle.includes(s)));
    if(seat)return isle.includes(seat.seat)?`The seat of ${seat.nm} stands on that island. Merge ${seat.nm} into ${to.nm} instead, or move its seat first.`:prvFix(seat.id,`An old seat of ${seat.nm} stands on that island, kept when another ${t1} merged into it. Merge ${seat.nm} into ${to.nm} instead, or remove the old seat.`);
    if(Object.keys(P.x||{}).length+isle.length>PRV_MAXX)return `Too many hexes have been moved by hand already. Move a seat or merge two ${prvLow(prvT2(n))} instead.`;
    if(!P.x)P.x={};for(const x of isle)P.x[x]=toId;k0=isle.length;nm=to.nm;
    return prvCheck(T,i,P,S.nation.prov);
  },'');
  if(ok){PRV.ui.msg=`The whole island, ${k0===1?'one hex':k0+' hexes'}, is now part of ${nm}.`;render();}
  return ok;
}
function prvAdd(c){
  let nm='';const pk0=prvPeak(S.nation),cr0=prvCredits(S.nation);
  const ok=prvEdit((n,P,T,i)=>{
    const N=prvNatWith(T,i,P),t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n)),act=N.prov.filter(p=>!p.dorm).length;
    if(T.owner[c]!==i)return `A new ${t1} needs a seat on your own land.`;
    if(MAP.T[c]<2)return `A seat stands on land, not on a lake. Choose a hex of land for the new ${t1}.`;
    if(act>=N.max)return `${n.name} holds ${N.held} hexes, enough for ${N.max===1?'one '+t1:N.max+' '+t2} (one for every ${PRV_PER} hexes). Merge two, or claim more land.`;
    if(P.l.length>=PRV_MAXL)return `No nation may have more than ${PRV_MAXL} ${t2}.`;
    const here=prvOfCell(N,c);if(here&&here.src.includes(c))return c===here.seat?`That hex is already the seat of ${here.nm}.`:prvFix(here.id,`That hex is an old seat of ${here.nm}, kept when another ${t1} merged into it, so it cannot be the seat of a new ${t1} yet.`);
    const ct=cityState(T).byCell.get(c);nm=prvNameIdea(n,c,P,ct?ct.nm:'');
    P.l.push(prvNew(n,P,c,nm,Date.now()));
    return prvCheckOld(T,i,P,`A new ${t1} here`);
  });
  if(ok){const p=S.nation.prov.l[S.nation.prov.l.length-1],gain=prvPeak(S.nation)>pk0&&pk0>0?prvCredits(S.nation)-cr0:0;PRV.ui.sel=p.id;PRV.ui.msg=`${p.nm} is founded, with ${p.g.nm} as ${prvLow(prvLtOf(S.nation,p))}.${gain>0?` ${gain} land credits come with it.`:''} Rename it below.`;render();}
}
function prvSeat(id,c){
  return prvEdit((n,P,T,i)=>{
    const N=prvNatWith(T,i,P),p=N.byId.get(id),q=P.l.find(v=>v.id===id);if(!p||!q)return 'Choose a division first.';
    if(prvOfCell(N,c)!==p)return `The seat must be a hex of ${p.nm}.`;
    if(MAP.T[c]<2)return 'A seat stands on land, not on a lake.';
    if(p.src.includes(c)&&c===p.seat)return `That is already the seat of ${p.nm}.`;
    q.s=c;if(q.m){q.m=q.m.filter(v=>v[0]!==c);if(!q.m.length)delete q.m;}delete P.x[c];return prvCheckOld(T,i,P,'Moving the seat there');
  },'The seat has moved. Its borders follow the hexes now nearest to it.');
}
/* give up a division's old seats: the land they held goes to whichever seat is now nearest */
function prvDropOld(id){
  let k=0,nm='';
  const ok=prvEdit((n,P,T,i)=>{
    const q=P.l.find(v=>v.id===id);if(!q)return 'That division no longer exists.';
    nm=q.nm;if(!q.m)return `${q.nm} has no old seats.`;k=prvOld(prvNatWith(T,i,P).byId.get(id));
    delete q.m;const why=prvCheck(T,i,P,S.nation.prov);return why?`The old seats stay: ${why}`:'';
  },'');
  if(ok){PRV.ui.fix=null;PRV.ui.msg=`${nm} has given up ${k===1?'its old seat':k?`its ${k} old seats`:'its old seats'}. The land ${k===1?'it':'they'} held now belongs to whichever seat is nearest.`;render();}
  return ok;
}
function prvMerge(aId,bId){
  const n0=S.nation;const A0=n0&&n0.prov&&n0.prov.l.find(v=>v.id===aId),B0=n0&&n0.prov&&n0.prov.l.find(v=>v.id===bId);
  prvEdit((n,P,T,i)=>{
    const N=prvNatWith(T,i,P),a=N.byId.get(aId),b=N.byId.get(bId),A=P.l.find(v=>v.id===aId);
    if(!a||!b||a===b||!A)return 'Choose two divisions to merge.';
    if(!b.dorm&&!prvCanJoin(T,i,a,b))return `${a.nm} and ${b.nm} do not touch, by land or across a strait of up to ${SEA_LINK} sea hexes, and a ${prvLow(prvT1(n))} must stay in one piece.`;
    const m=(A.m||[]).concat(b.dorm?[]:b.src.map((c,j)=>[c,b.srcK[j]]));if(m.length>PRV_MAXM)return `${a.nm} has taken in too many others. Move hexes by hand instead.`;
    if(m.length)A.m=m;for(const k of Object.keys(P.x))if(P.x[k]===bId)P.x[k]=aId;
    P.l=P.l.filter(v=>v.id!==bId);n.log.unshift({t:Date.now(),k:'provmrg',a:a.nm,b:b.nm});n.log=n.log.slice(0,60);return '';
  },A0&&B0?`${B0.nm} is now part of ${A0.nm}.${B0.g&&!B0.g.ac?` ${B0.g.nm} has stepped down.`:''}`:'');
  if(S.nation.prov.l.some(v=>v.id===aId))PRV.ui.sel=aId;
}
function prvRename(id,nm){
  nm=czText(nm,32);
  prvEdit((n,P)=>{const q=P.l.find(v=>v.id===id);if(!q)return 'That division no longer exists.';
    if(nm.length<2)return 'Give it a name of at least two letters.';
    if(P.l.some(v=>v.id!==id&&v.nm.toLowerCase()===nm.toLowerCase()))return `You already have a ${prvLow(prvT1(n))} called ${nm}.`;
    q.nm=nm;return '';},`Renamed ${nm}.`);
  PRV.ui.open='';
}
function prvRenamePerson(id,role,nm){
  nm=czText(nm,40);
  const ok=prvEdit((n,P)=>{const q=P.l.find(v=>v.id===id),person=q&&(role==='g'?q.g:(/^[0-2]$/.test(role)&&q.c&&q.c[+role]));
    if(!person)return 'That official no longer holds office.';
    if(nm.length<2)return 'Give the official a name of at least two letters.';
    if(role==='g'&&!person.seed)person.seed=person.nm;
    person.nm=nm;return '';},`Renamed ${nm}.`);
  if(ok){PRV.ui.ren='';render();}
}
function prvSetAut(id,a){
  a=clamp(Math.round(+a),0,3);
  prvEdit((n,P,T,i)=>{const q=P.l.find(v=>v.id===id);if(!q)return 'That division no longer exists.';const was=q.a||0;if(a===was)return '';
    if(q.g&&!q.g.ac){const N=prvPops(T,prvNatWith(T,i,P)),p=N.byId.get(id),now=Date.now(),v=p?prvLoy(n,p,N,now):q.g.lo;q.g.lo=clamp(Math.round(v+(a>was?5:-8)*Math.abs(a-was)),0,100);q.g.t=now;}
    if(a){q.a=a;q.at=Date.now();}else{delete q.a;delete q.at;}return '';},'');
}
/* appoint a governor (role 'g') or a councillor (0..2) from the three candidates; replacing a governor in office costs loyalty */
function prvAppoint(id,role,j){
  let msg='';
  prvEdit((n,P,T,i)=>{
    const q=P.l.find(v=>v.id===id);if(!q)return 'That division no longer exists.';const c=prvCands(n,q,role)[j];if(!c)return '';
    const now=Date.now(),N=prvPops(T,prvNatWith(T,i,P));c.t=now;
    if(role==='g'){
      const old=q.g;if(prvLife(old))return `${old.nm} is ${prvLtOf(n,q,old)} of ${q.nm} for life, and cannot be replaced.`;q.g=c;if(old&&!old.ac)q.pg=old.nm;
      if(old&&!old.ac){for(const p of N.prov){if(p.id===id||!p.q.g||p.q.g.ac)continue;const v=prvLoy(n,p,N,now);const r=P.l.find(v2=>v2.id===p.id);r.g.lo=clamp(Math.round(v-4),0,100);r.g.t=now;}
        if(old.tr.includes('populist'))applyEffects(n,{happy:-1});n.log.unshift({t:now,k:'govsack',a:q.nm,b:old.nm,fx:c.nm});
        msg=`${c.nm} is the new ${prvLtOf(n,q,c)} of ${q.nm}. ${old.nm} has gone, and the other ${prvLow(prvLtAll(n))} took note.`;}
      else{n.log.unshift({t:now,k:'govnew',a:q.nm,b:c.nm});msg=`${c.nm} is the new ${prvLtOf(n,q,c)} of ${q.nm}.`;}
    }else{
      const k=+role;q.c=(q.c||[0,0,0]).slice();const old=q.c[k];c.tr=[];q.c[k]=c;
      if(old&&q.g&&!q.g.ac){const p=N.byId.get(id),v=p?prvLoy(n,p,N,now):q.g.lo;q.g.lo=clamp(Math.round(v-3),0,100);q.g.t=now;}
      msg=`${c.nm} is the new ${prvCouncil(n)[k][0]} of ${q.nm}.`;
    }
    n.log=n.log.slice(0,60);q.gq=(q.gq||0)+3;return '';
  });
  if(msg){PRV.ui.pick='';PRV.ui.ren='';PRV.ui.msg=msg;render();}
}
/* dismiss a governor without a successor: an acting governor keeps the seat warm, and the other governors take note */
function prvDismissG(id){
  let msg='';
  prvEdit((n,P,T,i)=>{const q=P.l.find(v=>v.id===id);if(!q||!q.g||q.g.ac)return '';if(prvLife(q.g))return `${q.g.nm} is ${prvLtOf(n,q)} of ${q.nm} for life, and cannot be dismissed.`;const now=Date.now(),N=prvPops(T,prvNatWith(T,i,P)),old=q.g;
    for(const p of N.prov){if(p.id===id||!p.q.g||p.q.g.ac)continue;const v=prvLoy(n,p,N,now),r=P.l.find(v2=>v2.id===p.id);r.g.lo=clamp(Math.round(v-4),0,100);r.g.t=now;}
    if(old.tr.includes('populist'))applyEffects(n,{happy:-1});
    const a=prvGen(n,q.id,'a'+(q.gq||0),false);a.ac=1;a.lo=50;a.t=now;q.g=a;q.gq=(q.gq||0)+1;q.pg=old.nm;
    n.log.unshift({t:now,k:'govsack',a:q.nm,b:old.nm,fx:''});n.log=n.log.slice(0,60);
    msg=`${old.nm} is dismissed. ${a.nm} is acting ${prvLow(prvLtOf(n,q,a))} of ${q.nm} until you choose one.`;return '';});
  if(msg){PRV.ui.pick='g';PRV.ui.ren='';PRV.ui.msg=msg;render();}
}
function prvDismissC(id,k){
  prvEdit((n,P,T,i)=>{const q=P.l.find(v=>v.id===id);if(!q||!q.c||!q.c[k])return '';const now=Date.now();
    if(q.g&&!q.g.ac){const N=prvPops(T,prvNatWith(T,i,P)),p=N.byId.get(id),v=p?prvLoy(n,p,N,now):q.g.lo;q.g.lo=clamp(Math.round(v-3),0,100);q.g.t=now;}
    q.c=q.c.slice();q.c[k]=0;if(!q.c.some(Boolean))delete q.c;return '';},'');
}
/* the issue effect prov:{gov:'sack'|loy:k|aut:±1}, on the issue's division */
function prvEffect(n,spec,iss){
  if(!spec||typeof spec!=='object'||!prvOnRec(n))return;const p=prvIssueP(n,iss);if(!p)return;
  const q=n.prov.l.find(v=>v.id===p.id);if(!q)return;const now=Date.now(),t1=prvT1(n);
  let cur=null;if(q.g)try{const T=territory(),i=prvIdx(T,n);if(i!==undefined){const N=prvPops(T,prvNatWith(T,i,n.prov));const pp=N.byId.get(q.id);if(pp)cur=prvLoy(n,pp,N,now);}}catch(e){}
  if(cur==null&&q.g)cur=q.g.lo;
  if(spec.gov==='sack'&&q.g&&!q.g.ac&&!q.g.lf){const old=q.g,a=prvGen(n,q.id,'a'+(q.gq||0),false);a.ac=1;a.lo=50;a.t=now;q.g=a;q.gq=(q.gq||0)+1;q.pg=old.nm;
    n.log.unshift({t:now,k:'govsack',a:q.nm,b:old.nm,fx:''});n.log=n.log.slice(0,60);
    PRV.notes.push([t1,`${old.nm} was dismissed as ${prvLtOf(n,q,old)} of ${q.nm}. ${a.nm} is acting ${prvLow(prvLtOf(n,q,a))} until you choose a successor on the ${prvT2(n)} page.`]);}
  const k=typeof spec.loy==='number'&&isFinite(spec.loy)?clamp(Math.round(spec.loy),-30,30):0;
  if(k&&q.g&&!q.g.ac){const v=clamp(Math.round(cur+k),0,100);q.g.lo=v;q.g.t=now;PRV.notes.push([t1,`${prvLtOf(n,q)} ${q.g.nm} of ${q.nm}: loyalty ${Math.round(cur)} → ${v} (${prvLoyWord(v).toLowerCase()}).`]);}
  const a=spec.aut===1||spec.aut===-1?spec.aut:0;
  if(a){const was=q.a||0,v=clamp(was+a,0,3);if(v!==was){if(v){q.a=v;q.at=now;}else{delete q.a;delete q.at;}PRV.notes.push([t1,`${q.nm} is now ${PRV_AUT[v][0].toLowerCase()}${v>was?': more say over its own affairs':': run more closely from the capital'}.`]);}
    else PRV.notes.push([t1,`${q.nm} stays ${PRV_AUT[was][0].toLowerCase()}: it can go no ${a>0?'further':'lower'}.`]);}
}

/* ── flags and arms ── */
function prvDefKind(n){const a=cz(n).a;return a&&a.on?'a':'f';}
/* the default: the nation's own flag with one colour changed, or its arms with another charge */
function prvDefFlag(n,q){
  const h=hash(String((n&&n.seed)||'')+':pvf:'+q.id);
  if(prvDefKind(n)==='a'){const a=Object.assign({},cz(n).a||czDefaultArms(n)),ch=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k==='charge'&&UNLOCKS[id].src==='free'&&id!==a.c);a.c=ch.length?ch[h%ch.length]:a.c;return {k:'a',s:a.s,d:a.d,t:a.t.slice(),c:a.c,ct:a.ct};}
  const f=(n&&n.flag)||DEF_FLAG,c=[0,1,2].map(j=>safeColor(f.c&&f.c[j],DEF_FLAG.c[j])),uses=Math.max(1,Math.min(3,(PATTERNS[f.p]||[0,3])[1])),cols=Object.keys(COLORS).filter(x=>!c.includes(x)),k=h%uses;
  c[k]=cols[(h>>>4)%cols.length];
  return Object.assign({},f,{k:'f',c:Array.isArray(f.c)&&f.c.length>3?c.concat(f.c.slice(3)):c});
}
function prvFlagOf(n,q){return q.f||prvDefFlag(n,q);}
function prvArt(n,q,label,cls){
  const f=prvFlagOf(n,q),lab=label||'';
  if(f.k==='a')return `<span class="prv-arms${cls?' '+cls:''}">${czArmsSVG(f,lab?{label:lab}:{})}</span>`;
  const g=Object.assign({},f);delete g.k;return `<span class="prv-fl${cls?' '+cls:''}">${flagSVG(g,lab||'Flag')}</span>`;
}
function prvFlagEdit(id,f,v){
  prvEdit((n,P)=>{const q=P.l.find(x=>x.id===id);if(!q)return '';const cur=clone(prvFlagOf(n,q));
    if(f==='k'){if(v===cur.k)return '';const d=prvDefFlag(n,q);q.f=v==='a'?(d.k==='a'?d:(()=>{const a=czDefaultArms(n);return {k:'a',s:a.s,d:a.d,t:a.t,c:a.c,ct:a.ct};})()):(d.k==='f'?d:Object.assign({},(n.flag||DEF_FLAG),{k:'f'}));return '';}
    if(f==='reset'){delete q.f;return '';}
    /* a flag's parts are designed in the Flag Studio (prvFsSave); only the arms are changed here */
    if(cur.k==='f')return '';
    else{if(f==='s'&&CZ_SHIELDS[v]&&(czShOk(n,v)||cur.s===v))cur.s=v;else if(f==='d'&&CZ_DIVS[v])cur.d=v;else if((f==='t0'||f==='t1')&&CZ_TINCT[v]&&(czTnOk(v)||cur.t[+f[1]]===v))cur.t[+f[1]]=v;else if(f==='ct'&&CZ_TINCT[v]&&(czTnOk(v)||cur.ct===v))cur.ct=v;else if(f==='c'&&(v===''||(czU(v)&&UNLOCKS[v].k==='charge')))cur.c=v;else return '';}
    const fl=prvFlagNorm(cur,n);if(fl)q.f=fl;return '';},'');
}

/* ── colours: tints of the nation's own colour, neighbours never alike ── */
const PRV_TINT=[0,0.42,-0.34,0.7,-0.58];
function prvMix(hex,f){const m=/^#([0-9a-f]{6})$/i.exec(String(hex||''));if(!m)return hex;const v=parseInt(m[1],16),t=f>0?255:0,k=Math.abs(f),ch=x=>Math.round(x+(t-x)*k);return '#'+((1<<24)|(ch(v>>16)<<16)|(ch((v>>8)&255)<<8)|ch(v&255)).toString(16).slice(1);}
const prvTintOf=(T,p)=>prvMix(T.list[p.o].col,PRV_TINT[p.tint||0]);
const prvPct=v=>{const p=v*100;return p>=9.95?Math.round(p)+'%':p>=0.95?p.toFixed(1).replace(/\.0$/,'')+'%':p>0?'under 1%':'0%';};
const prvHexes=k=>k===1?'one hex':k+' hexes';

/* ── pieces of a card ── */
function prvGovHTML(n,N,p,now,own){
  const g=p.q.g,t1=prvT1(n);
  if(!g)return `<p class="prv-gov-none">No ${esc(prvLow(prvLtAny(n,p.q)))}</p>`;
  const lo=prvLoy(n,p,N,now),fx=prvFxWords(prvGovFx(n,p,N,now));
  return `<div class="prv-gov${!g.ac&&lo<25?' prv-dis':''}">${cvMed({seed:g.seed||g.nm,cls:'cv-med-g',small:1,ink:cvGovInk(N?prvMix(N.col||'#57A6DE',PRV_TINT[p.tint||0]):'#57A6DE')})}
    <div class="prv-gw"><p class="prv-gn"><span class="prv-gt">${esc(prvLtOf(n,p.q,g))}</span> ${esc(g.nm)}${g.ac?' <span class="chip">Acting</span>':''}${prvLife(g)?' <span class="chip">For life</span>':''}</p>
    ${g.tr.length?`<div class="traits">${g.tr.map(t=>`<span class="chip trait" title="${esc(PRV_GT[t][1]+'. At full strength: '+prvTraitWords(t)+'.')}">${esc(PRV_GT[t][0])}</span>`).join('')}</div>`:''}
    ${g.ac?`<p class="hint">Keeps the seat warm until you choose ${esc(prvA(prvLow(prvLtAny(n,p.q))))}.</p>`:`<div class="loy"><span class="lbl">Loyalty</span><span class="bar" role="img" aria-label="Loyalty ${Math.round(lo)} of 100"><i style="width:${Math.round(lo)}%"></i></span><span class="loy-t${lo<25?' low':''}">${prvLoyWord(lo)}</span></div>`}
    <p class="prv-fx">${g.ac?'No effect while acting.':fx.length?'Does: '+esc(fx.join(', '))+'.':'No measurable effect yet.'}${!g.ac&&lo<25?' Disloyal: drags their feet, so their traits count half.':''}</p></div></div>`;
}
/* the governor's own share of the effects (traits only) */
function prvGovFx(n,p,N,now){const g=p.q.g,out={};if(!g||g.ac)return out;const lf=prvLoy(n,p,N,now)<25?0.5:1;for(const t of g.tr){const e=PRV_GT[t][2];for(const k in e)out[k]=(out[k]||0)+(k==='fd'?e[k]*(p.food||0)*lf:e[k]*(p.share||0)*lf);}return out;}
function prvCouncilLine(p,n){const c=p.q.c||[];if(!c.some(Boolean))return 'No council';return prvCouncil(n).map(([r],k)=>c[k]?`${r} ${c[k].nm}`:'').filter(Boolean).join(' · ');}
function prvSeatText(n,p){const nm=prvCapName(n,p),c=p.seat>=0?p.seat:p.q.s;return c>=0?`${nm}, ${terrName(c).toLowerCase()} on ${landName(c)}`:nm;}
function prvCard(n,N,p,now,own,T){
  const t1=prvT1(n),sel=own&&PRV.ui.sel===p.id,id=p.id,cities=p.cities||[];
  return `<article class="prv-card${sel?' on':''}${p.dorm?' dorm':''}" id="prv-c-${id}" style="--pc:${esc(prvTintOf(T,p))}">
    <div class="prv-ch">${prvArt(n,p.q,(p.q.f&&p.q.f.k==='a'?'Arms of ':'Flag of ')+p.nm)}<div class="prv-ct"><p class="eyebrow">${p.cap?'Capital '+esc(prvLow(t1)):esc(t1)}${p.dorm?' · dormant':''}</p><h3 class="prv-n">${esc(p.nm)}</h3></div></div>
    ${p.dorm?`<p class="hint">Its seat was lost, with no land of yours within ${PRV_LOSTR} hexes. It wakes when you hold land there again, or merge it into another.</p>`:`
    <dl class="prv-dl"><div><dt>People</dt><dd>${esc(cpFmt(p.pop))} <span class="muted">(${prvPct(p.share)})</span></dd></div><div><dt>Area</dt><dd>${fmtArea(p.cells.length)} <span class="muted">(${prvHexes(p.cells.length)})</span></dd></div>
      <div><dt>Cities</dt><dd>${cities.length?list(cities.map(c=>prvCityLink(c.ct))):'None'}</dd></div><div><dt>Seat</dt><dd>${esc(prvSeatText(n,p))}${prvOld(p)?` <span class="muted">(and ${prvOld(p)===1?'one old seat':prvOld(p)+' old seats'})</span>`:''}</dd></div>
      <div><dt>Council</dt><dd>${esc(prvCouncilLine(p,n))}</dd></div><div><dt>Autonomy</dt><dd>${PRV_AUT[p.q.a||0][0]}</dd></div></dl>
    ${prvGovHTML(n,N,p,now,own)}`}
    ${own?`<button type="button" class="btn ghost small-btn prv-manage" id="prv-m-${id}" data-act="prv-sel" data-id="${id}" aria-pressed="${sel}">${sel?'Selected':'Manage'}</button>`:''}
  </article>`;
}

/* ── the selected division: everything you can change ── */
function prvSide(n,N,p,now,T){
  const id=p.id,q=p.q,t1=prvT1(n),low1=prvLow(t1),g=q.g,pick=PRV.ui.pick,aut=q.a||0,LA=prvLow(prvLtAny(n,q)),LP=prvLow(prvLtAll(n)),life=prvLife(g),CO=prvCouncil(n);
  const cands=(role)=>`<div class="cands" id="prv-cands-${role}"><p class="hint">${role==='g'?(g&&!g.ac?`Candidates to replace ${esc(g.nm)}. Replacing ${esc(prvA(LA))} in office costs the other ${esc(LP)} 4 loyalty.`:`Candidates for ${esc(LA)}.`):`Candidates for ${CO[+role][0]}. Skill affects their usual work; each profile adds a benefit and a drawback, scaled to ${esc(p.nm)}’s ${prvPct(p.share)} of the people.`}</p>
    ${prvCands(n,q,role).map((m,j)=>`<div class="cand"><div><b>${esc(role==='g'?prvLtOf(n,q,m)+' '+m.nm:m.nm)}</b> ${role==='g'?(m.h?`<span class="chip prv-heir-c">Heir of ${esc(m.h)}</span>`:''):`${cvSkillMeter(m.sk)}`}</div>${role==='g'?`<div class="traits">${m.tr.map(t=>`<span class="chip trait" title="${esc(PRV_GT[t][1])}">${esc(PRV_GT[t][0])}</span>`).join('')}</div><p class="hint">${esc(m.tr.map(t=>PRV_GT[t][0]+': '+prvTraitWords(t)).join('. '))}, in proportion to ${esc(p.nm)}’s ${prvPct(p.share)} of the people.</p>`:prvProfileHTML(role,m,p.share)}<button type="button" class="btn small-btn" id="prv-ap-${role}-${j}" data-act="prv-appoint" data-id="${id}" data-r="${role}" data-j="${j}">Appoint</button></div>`).join('')}</div>`;
  const renameForm=(role,person,label)=>PRV.ui.ren===role?`<form class="name-row prv-ren" data-prv-person="${role}" data-id="${id}"><label class="u-sr" for="prv-person-${role}">Name of the ${label}</label><input class="input" id="prv-person-${role}" maxlength="40" value="${esc(person.nm)}" autocomplete="off" required><button class="btn ghost" type="submit">Save</button><button class="linkish small" type="button" data-act="prv-person-cancel">Cancel</button></form>`:'';
  const council=CO.map(([r,d],k)=>{const m=(q.c||[])[k],open=pick===String(k);
    return `<li><div class="prv-cr"><span><b>${r}</b> <span class="hint">${d}</span></span><span>${m?`${esc(m.nm)} ${cvSkillMeter(m.sk)}`:'<span class="muted">Empty</span>'}</span></div>
      <div class="row prv-crb"><button type="button" class="linkish small" id="prv-pk-${k}" data-act="prv-pick" data-r="${k}" aria-expanded="${open}">${open?'Close':m?'Replace…':'Appoint…'}</button>${m?`<button type="button" class="linkish small" data-act="prv-person-rename" data-r="${k}">Rename</button><button type="button" class="linkish small" id="prv-dc-${k}" data-act="prv-dismiss-c" data-id="${id}" data-r="${k}">Dismiss</button>`:''}</div>${m?prvProfileHTML(k,m,p.share)+renameForm(String(k),m,r):''}${open?cands(String(k)):''}</li>`;}).join('');
  const nbs=N.prov.filter(x=>x!==p&&!x.dorm&&prvCanJoin(T,N.i,p,x)).concat(N.prov.filter(x=>x.dorm&&x!==p)),old=prvOld(p),t2=prvLow(prvT2(n));
  return `<section class="prv-side" id="prv-side" aria-labelledby="prv-side-h" style="--pc:${esc(prvTintOf(T,p))}">
    <div class="prv-sh">${prvArt(n,q,'',' prv-big')}<div><p class="eyebrow">${p.cap?'Capital '+esc(low1):esc(t1)} · ${esc(cpFmt(p.pop))}</p><h2 class="prv-sn" id="prv-side-h" tabindex="-1">${esc(p.nm)}</h2></div></div>
    <form id="prv-ren-form" class="name-row prv-ren" data-id="${id}" novalidate><label class="u-sr" for="prv-ren">Name of the ${esc(low1)}</label><input class="input" id="prv-ren" maxlength="32" value="${esc(q.nm)}" autocomplete="off"><button class="btn ghost" type="submit">Rename</button></form>
    <h3 class="prv-h3">${esc(g&&!g.ac?prvLtOf(n,q,g):prvLtAny(n,q))}</h3>${prvGovHTML(n,N,p,now,true)}${prvLtSideHTML(n,q)}
    <div class="row prv-crb">${life?'':`<button type="button" class="linkish small prv-rep" id="prv-pk-g" data-act="prv-pick" data-r="g" aria-expanded="${pick==='g'}">${pick==='g'?(g&&!g.ac?'Keep '+esc(g.nm.split(' ')[0]):'Close'):g&&!g.ac?'Replace…':`Choose ${esc(prvA(LA))}…`}</button>`}${g?`<button type="button" class="linkish small" data-act="prv-person-rename" data-r="g">Rename</button>`:''}${g&&!g.ac&&!life?`<button type="button" class="linkish small" id="prv-dg" data-act="prv-dismiss-g" data-id="${id}" title="The other ${esc(LP)} lose 4 loyalty">Dismiss</button>`:''}</div>${g?renameForm('g',g,prvLow(prvLtOf(n,q,g))):''}${pick==='g'&&!life?cands('g'):''}
    <h3 class="prv-h3">Provincial council <span class="hint">optional</span></h3><ul class="prv-council">${council}</ul>
    <h3 class="prv-h3" id="prv-aut-l">Autonomy</h3>
    <div class="seg prv-aut" role="group" aria-labelledby="prv-aut-l">${PRV_AUT.map(([l],k)=>`<button type="button" class="seg-b${aut===k?' on':''}" id="prv-a-${k}" data-act="prv-aut" data-id="${id}" data-v="${k}" aria-pressed="${aut===k}">${l}</button>`).join('')}</div>
    <p class="hint prv-auth">${esc(PRV_AUT[aut][1])} ${aut?`Here: ${esc(prvFxWords({happy:0.8*aut*p.share,civil:0.7*aut*p.share,pr:-0.01*aut*p.share,bu:0.03*aut*p.share}).join(', ')||'too small to measure')}, and ${esc(LP)} are ${7*aut} points more loyal.`:'No local say, no extra cost. Each step up adds local happiness and civil rights but costs economy and building speed, in proportion to its share of the people.'}</p>
    ${prvCitiesHTML(n,p)}
    ${nbs.length?`<h3 class="prv-h3"><label for="prv-mrg">Merge</label></h3><div class="prv-mrg"><select class="input" id="prv-mrg">${nbs.map(x=>`<option value="${x.id}">${esc(x.nm)}${x.dorm?' (dormant)':''}</option>`).join('')}</select><button type="button" class="btn ghost" id="prv-mrg-b" data-act="prv-merge" data-id="${id}">Merge into ${esc(p.nm)}</button></div><p class="hint">The other ${esc(low1)} and its hexes join ${esc(p.nm)}; its leader steps down.</p>`:''}
    ${old?`<h3 class="prv-h3">Old seats</h3><p class="hint">${old===1?`When another ${esc(low1)} merged into ${esc(p.nm)}, ${esc(p.nm)} kept its seat`:`When other ${esc(t2)} merged into ${esc(p.nm)}, ${esc(p.nm)} kept their seats`}, so no border moved. ${old===1?'It shows as a small dot':'They show as small dots'} while you edit borders, and a new ${esc(low1)} may not cut ${esc(p.nm)} between two of its seats. Remove ${old===1?'it':'them'} to redraw that land: ${old===1?'its':'their'} hexes go to whichever seat is nearest.</p>
    <div class="row prv-crb"><button type="button" class="btn ghost small-btn" id="prv-old" data-act="prv-old" data-id="${id}">Remove ${old===1?'the old seat':'the '+old+' old seats'}</button></div>`:''}
    ${prvFlagPicker(n,q)}
  </section>`;
}
/* a compact designer for the division's flag or arms: every pattern, emblem, shield, division and charge in the registries, unlocks respected */
function prvFlagPicker(n,q){
  const f=prvFlagOf(n,q),id=q.id,open=PRV.ui.open==='f'+id,mine=czMine(),has=k=>{const u=czU(k);return !u||u.src==='free'||mine.has(k);};
  const B=(fl,v,inner,label,on)=>`<button type="button" class="prv-t${on?' on':''}" id="prv-f-${fl}-${esc(String(v||'none').replace(/[^\w-]/g,'_'))}" data-act="prv-flag" data-id="${id}" data-f="${fl}" data-v="${esc(v)}" aria-pressed="${on}" title="${esc(label)}"><span class="prv-tv" aria-hidden="true">${inner}</span><span class="u-sr">${esc(label)}</span></button>`;
  const SW=(fl,cur,lab)=>`<div class="prv-sw" role="group" aria-label="${esc(lab)}">${Object.keys(COLORS).map(c=>`<button type="button" class="sw${cur===c?' on':''}" style="--sw:${c}" id="prv-f-${fl}-${c.slice(1)}" data-act="prv-flag" data-id="${id}" data-f="${fl}" data-v="${c}" aria-pressed="${cur===c}" aria-label="${esc(lab)}: ${COLORS[c]}" title="${COLORS[c]}"></button>`).join('')}</div>`;
  const TI=(fl,cur,lab)=>`<div class="prv-sw" role="group" aria-label="${esc(lab)}">${Object.keys(CZ_TINCT).filter(t=>t===cur||czTnOk(t)).map(t=>`<button type="button" class="sw${cur===t?' on':''}${t==='gilt'?' gilt':t==='pgreen'?' pgreen':t==='nacre'?' nacre':''}" style="--sw:${czTnBg(t)}" id="prv-f-${fl}-${t}" data-act="prv-flag" data-id="${id}" data-f="${fl}" data-v="${t}" aria-pressed="${cur===t}" aria-label="${esc(lab)}: ${CZ_TINCT[t][0]}" title="${CZ_TINCT[t][0]}"></button>`).join('')}</div>`;
  let body='';
  /* a flag is designed in the Flag Studio (2026-12-19-province-flags.js); arms here */
  if(f.k==='f'){const g=Object.assign({},f);delete g.k;
    body=`<div class="prv-fs"><span class="prv-fl prv-fs-pv">${flagSVG(g,'Flag of '+q.nm)}</span><div class="prv-fs-w"><button type="button" class="btn" id="prv-fs-${id}" data-act="prv-fs" data-id="${id}">Design in the Flag Studio</button>
      <p class="hint">Every part of the Studio: layers, a canton, a border, stripes and words, with your own patterns and emblems.</p></div></div>`;}
  else{const ch=Object.keys(UNLOCKS).filter(k=>UNLOCKS[k].k==='charge'&&(has(k)||f.c===k));
    body=`<p class="sw-l">Shield</p><div class="prv-tiles prv-ta">${Object.keys(CZ_SHIELDS).filter(s=>czShOk(S.nation,s)||f.s===s).map(s=>B('s',s,czArmsSVG(Object.assign({},f,{s,c:''})),CZ_SHIELDS[s],f.s===s)).join('')}</div>
      <p class="sw-l">Division</p><div class="prv-tiles prv-ta">${Object.keys(CZ_DIVS).map(d=>B('d',d,czArmsSVG(Object.assign({},f,{d,c:''})),CZ_DIVS[d],f.d===d)).join('')}</div>
      <p class="sw-l">Field</p>${TI('t0',f.t[0],'Field')}${f.d==='plain'?'':`<p class="sw-l">Second tincture</p>${TI('t1',f.t[1],'Second tincture')}`}
      <p class="sw-l">Charge</p><div class="prv-tiles prv-ta">${B('c','','<span class="cz-none">None</span>','No charge',!f.c)}${ch.map(c=>B('c',c,czArmsSVG(Object.assign({},f,{d:'plain',c})),UNLOCKS[c].n,f.c===c)).join('')}</div>
      ${f.c?`<p class="sw-l">Tincture of the charge</p>${TI('ct',f.ct,'Tincture of the charge')}`:''}`;}
  return `<details class="prv-flag" id="prv-fd-${id}"${open?' open':''}><summary data-act="prv-fopen" data-id="${id}">Flag or arms${q.f?'':' <span class="hint">(derived from your own)</span>'}</summary>
    <div class="seg" role="group" aria-label="Flag or coat of arms">${[['f','Flag'],['a','Arms']].map(([k,l])=>`<button type="button" class="seg-b${f.k===k?' on':''}" id="prv-fk-${k}" data-act="prv-flag" data-id="${id}" data-f="k" data-v="${k}" aria-pressed="${f.k===k}">${l}</button>`).join('')}</div>
    ${body}<div class="row prv-fr">${q.f?`<button type="button" class="btn ghost small-btn" id="prv-f-reset" data-act="prv-flag" data-id="${id}" data-f="reset" data-v="1">Back to the default</button>`:''}${f.k==='a'?'<span class="hint">Locked charges and tinctures are earned in Customise.</span>':''}</div></details>`;
}

/* ── the page ── */
function prvView(now){
  const n=S.nation,T1=prvT1(n),T2=prvT2(n),t1=prvLow(T1),t2=prvLow(T2);
  const head=sub=>`<header class="vh"><p class="eyebrow">Home Office</p><h1>${esc(T2)}</h1><p>${sub}</p></header>`;
  if(!prvOnRec(n))return head(`Divide ${esc(theName(n))} into ${esc(t2)}, each with ${esc(prvA(prvLow(prvLtAny(n))))}, its own flag or arms, and borders on the map.`)+`<div class="empty"><p class="empty-h">${esc(T2)} are switched off</p><p>Switch them on in Customise, where you also choose what to call them: provinces, states, counties, cantons and more.${n&&n.prov?' Your divisions are kept, and come back as they were.':''}</p><div class="empty-act"><button class="btn" data-act="prv-cz">Open Customise</button></div></div>`;
  const M=prvMine();if(!M||!M.N)return head(`Divide your nation into ${esc(t2)}.`)+`<div class="empty"><p class="empty-h">Not yet settled</p><p>Choose where your capital stands on the map first: ${esc(t2)} are drawn on your land.</p><div class="empty-act"><button class="btn" data-act="go" data-v="map">Open the map</button></div></div>`;
  const {T}=M,N=prvPops(T,M.N);N.col=T.list[N.i].col;
  if(PRV.ui.sel==null||!N.byId.get(PRV.ui.sel))PRV.ui.sel=(N.capP||N.prov[0]).id;
  const p=N.byId.get(PRV.ui.sel),live=N.prov.filter(x=>!x.dorm),big=live.slice().sort((a,b)=>b.pop-a.pop)[0],dis=live.filter(x=>x.q.g&&!x.q.g.ac&&prvLoy(n,x,N,now)<25);
  const ed=PRV.ui.edit,tool=PRV.ui.tool,fx=prvFxWords(n.prov.fa||{});
  const toolHint={move:`Click a hex across the border of ${esc(p.nm)}, or across a strait of up to ${SEA_LINK} sea hexes, to move it in. Each ${esc(t1)} must stay in one piece and keep at least ${PRV_MIN} hexes.`,isle:`Click any hex of an island to move the whole island into ${esc(p.nm)}, however far across the sea it lies.`,add:`Click a hex of your land to make it the seat of a new ${esc(t1)}. It takes the hexes nearest to it.`,seat:`Click a hex of ${esc(p.nm)} to move its seat there. Its borders follow.`}[tool];
  const rows=live.slice().sort((a,b)=>b.pop-a.pop),olds=live.some(x=>prvOld(x)>0);
  /* a refusal caused by old seats offers to remove them, for as long as its message shows */
  const fx0=PRV.ui.fix,fixP=fx0&&PRV.ui.msg&&fx0.msg===PRV.ui.msg?N.byId.get(fx0.id):null,fixK=prvOld(fixP);
  return head(`${esc(n.name)} is divided into ${live.length===1?'one '+esc(t1):live.length+' '+esc(t2)}. Each hex you hold belongs to the ${esc(t1)} whose seat is nearest, unless you move it; new land joins one by itself. ${esc(prvLtAll(n))} and councils change the census a little, in proportion to how many people live there.`)+`
  <div class="figs prv-figs"><div class="fig"><span class="lbl">${esc(T2)}</span><span class="fig-v">${live.length} <span class="prv-of">of ${N.max}</span></span><span class="fig-s">one for every ${PRV_PER} hexes you hold (${N.held})</span></div>
    <div class="fig"><span class="lbl">Largest</span><span class="fig-v prv-fv">${esc(big?big.nm:'')}</span><span class="fig-s">${big?esc(cpFmt(big.pop))+' people, '+prvPct(big.share):''}</span></div>
    <div class="fig"><span class="lbl">Together they do</span><span class="fig-v prv-fv prv-fxs">${fx.length?esc(fx.slice(0,2).join(', ')):'Nothing yet'}</span><span class="fig-s">${fx.length>2?esc(fx.slice(2).join(', ')):dis.length?`${dis.length} disloyal ${esc(prvLow(dis.length===1?prvLtAny(n):prvLtAll(n)))}`:'no figure moves more than 2 points'}</span></div></div>
  <section class="prv-lay"><div class="prv-mapc${PRV.ui.sg?' sg':''}">
    <div class="prv-bar"><button type="button" class="btn${ed?'':' ghost'} small-btn" id="prv-edit" data-act="prv-edit" aria-pressed="${ed}">${ed?'Done editing':'Edit borders'}</button><button type="button" class="btn${PRV.ui.sg?'':' ghost'} small-btn" id="prv-sg" data-act="prv-sg" aria-pressed="${!!PRV.ui.sg}">Suggest borders</button>
      ${ed?`<div class="seg" role="group" aria-label="Editing tool">${[['move','Move hexes'],...(prvHasIsles(T)?[['isle','Move islands']]:[]),['add','New '+t1],['seat','Move seat']].map(([k,l])=>`<button type="button" class="seg-b${tool===k?' on':''}" id="prv-tool-${k}" data-act="prv-tool" data-v="${k}" aria-pressed="${tool===k}">${esc(l)}</button>`).join('')}</div>`:''}
      <label class="prv-selw"><span class="u-sr">Selected ${esc(t1)}</span><select class="input" id="prv-selp">${N.prov.map(x=>`<option value="${x.id}"${x.id===p.id?' selected':''}>${esc(x.nm)}${x.dorm?' (dormant)':''}</option>`).join('')}</select></label></div>
    ${mapBox('prov',ed?' pick':'').replace('<canvas class="map-cv" data-map="prov"',`<canvas class="map-cv" id="prv-cv" tabindex="0" data-map="prov" aria-describedby="prv-kbd"`).replace(/aria-label="Map of [^"]*"/,`aria-label="Map of ${esc(n.name)} by ${esc(t1)}"`)}
    <p class="hint prv-kh" id="prv-kbd">${ed?toolHint+(olds?` Small dots are old seats, kept from merged ${esc(t2)}.`:''):PRV.ui.sg?`The map shows the suggested borders, with each seat as a dot (new ones filled). Click a hex to select its ${esc(t1)} as it is now.`:`Click a hex to select its ${esc(t1)}.`} With the map focused, arrow keys move a cursor and Enter acts on its hex.</p>
    <p class="u-sr" id="prv-kbd-live" aria-live="polite"></p><p class="prv-msg" id="prv-msg" role="status" aria-live="polite">${esc(PRV.ui.msg)}${fixK?` <button type="button" class="linkish" id="prv-old-fix" data-act="prv-old" data-id="${fixP.id}">Remove ${esc(fixP.nm)}’s old seat${fixK===1?'':'s'}</button>`:''}</p>${PRV.ui.sg?prvSgHTML(n,N):''}</div>
    ${prvSide(n,N,p,now,T)}</section>
  <section class="section"><h2 class="h2">${esc(T2)}</h2><div class="prv-cards">${N.prov.map(x=>prvCard(n,N,x,now,true,T)).join('')}</div></section>
  <section class="section"><h2 class="h2">By population</h2><div class="tbl-wrap"><table class="tbl prv-tbl"><thead><tr><th>${esc(T1)}</th><th class="c-pop">People</th><th class="c-pop">Share</th><th class="c-pop">Area</th><th>Cities</th><th>${esc(prvLtHead(n))}</th><th>Loyalty</th><th>Autonomy</th></tr></thead>
    <tbody>${rows.map(x=>{const lo=x.q.g&&!x.q.g.ac?Math.round(prvLoy(n,x,N,now)):null;return `<tr${x.id===p.id?' class="me"':''}><td><span class="nm"><button type="button" class="linkish" data-act="prv-sel" data-id="${x.id}">${esc(x.nm)}</button>${x.cap?'<span class="chip">Capital</span>':''}</span></td><td class="c-pop">${esc(cpFmt(x.pop))}</td><td class="c-pop">${prvPct(x.share)}</td><td class="c-pop">${x.cells.length}</td><td>${x.cities.length}</td><td>${esc(prvLtName(n,x.q,x.q.g))}</td><td>${lo==null?'':lo+' · '+prvLoyWord(lo)}</td><td>${PRV_AUT[x.q.a||0][0]}</td></tr>`;}).join('')}</tbody></table></div>
    <p class="hint prv-sum">${live.length} ${esc(live.length===1?t1:t2)}, ${esc(cpFmt(N.pop))} people in all: each ${esc(t1)} counts the people of its cities and its share of the countryside, by hexes and what they yield, so together they add up to the nation.</p></section>
  <section class="section prv-how"><h2 class="h2">How ${esc(t2)} work</h2>
    <p><b>Borders.</b> A ${esc(t1)} holds the hexes nearest its seat through your own land. Move single hexes across a border, found a new ${esc(t1)} on any hex, move a seat, or merge two that touch. A merger moves no border: the ${esc(t1)} that remains keeps the other’s seat as an old seat (a small dot while editing) until you remove it from its panel. You may have one ${esc(t1)} for every ${PRV_PER} hexes, up to ${PRV_MAXL}, and each keeps at least ${PRV_MIN} hexes (an island of one hex may be a ${esc(t1)} on its own). A move that would cut a ${esc(t1)} in two is refused: they stay in one piece. Land you gain joins the nearest one; land you lose leaves. If a seat falls in war, it moves to the nearest hex you still hold.</p>
    <p><b>Suggest borders</b> draws a plan for as many ${esc(t2)} as you choose, and changes nothing until you press Use these. <b>Add to my map</b> keeps every seat and border you have and places only new seats, each in your largest ${esc(t1)}. <b>Redraw everything</b> places every seat again: each ${esc(t1)} you have keeps its name, leader, council, flag and autonomy on the new one it overlaps most, and hexes moved by hand and old seats are cleared. Balance by land or by people evens them out; by cities puts seats on your cities, largest first. A plan’s borders follow hills, mountains, rivers and coasts, and islands of ${PRV_SG_ISLE} hexes or more get a ${esc(t1)} of their own. When your land grows enough for one more, the bell says so.</p>
    <p><b>Across the sea.</b> A strait of up to ${SEA_LINK} sea hexes does not cut a ${esc(t1)}, and neither does a finished shipping connection between two of your cities or a sea tunnel of yours: hexes on either side count as touching, so you can move them across and merge the ${esc(t2)} on both shores. Whole islands are free to belong to any ${esc(t1)}, however far away: use <b>Move islands</b> while editing to move one in a single step.</p>
    <p><b>${esc(prvLtAll(n))}.</b> Each has two traits. A trait works in proportion to its ${esc(t1)}’s share of your people, so ${esc(prvA(prvLow(prvLtAny(n))))} of a third of the nation has a third of the full effect (a Farmer’s food comes from the ${esc(t1)}’s own land). Replacing one in office costs the others 4 loyalty. Loyalty drifts towards a level set by autonomy, their traits, national happiness and whether the ${esc(t1)} is richer than average. Below 25 they are disloyal: their traits count half, and the bell will tell you. What they are called is yours to choose in Customise.</p>
    <p><b>Councils</b> are optional: a ${prvCouncil(n)[0][0]} adds revenue, a ${prvCouncil(n)[1][0]} fights crime, a ${prvCouncil(n)[2][0]} speeds building, each by their skill. Dismissing one costs the ${esc(prvLow(prvLtAny(n)))} 3 loyalty.</p>
    <p><b>Autonomy</b> runs from Centralised to Home Rule. Each step adds local happiness and civil rights and makes the ${esc(prvLow(prvLtAny(n)))} more loyal, but costs economy and building speed. Raising it pleases them; lowering it costs 8 loyalty a step.</p>
    <p><b>Limits.</b> All ${esc(t2)} together never move a census figure by more than 2 points, the economy by more than 4%, the army by more than 5% or building times by more than 12%.</p></section>`;
}

/* ── Customise: the switch and the word ── */
function prvCzSec(){
  const n=S.nation;if(!n||n.npc)return '';const on=prvOnRec(n),term=(n.prov&&n.prov.term)||'p',T2=prvT2(n);
  return `<section class="cz-sec prv-cz" id="cz-sec-v"><h2 class="fs-l"><span class="fs-n">V</span>Provinces</h2>
    <p class="hint fs-hint">Divide ${esc(n.name)} into provinces, states or cantons: each gets a leader (a governor, a duke or duchess, a prefect or a title of your own), a council if you want one, its own flag or arms and borders on the map, and other players see them. Off unless you switch it on; switching off keeps everything.</p>
    <div class="cz-disp">${czSeg('Provinces','prv-cz-on',[['0','Off'],['1','On']],on?'1':'0','prv-on','')}
    <div class="cz-drow"><span class="cz-dl" id="prv-cz-t">Call them</span><div class="seg cz-seg prv-terms" role="group" aria-labelledby="prv-cz-t">${Object.keys(PRV_TERMS).map(k=>`<button type="button" id="prv-cz-t-${k}" class="seg-b${term===k?' on':''}" data-act="prv-term" data-v="${k}" aria-pressed="${term===k}">${PRV_TERMS[k][1]}</button>`).join('')}</div></div>${n.prov?prvLtCzRows(n):''}</div>
    ${on?`<p class="cz-more"><button type="button" class="btn ghost" data-act="go" data-v="provinces">Open ${esc(T2)}</button></p>`:n.prov?`<p class="hint">Your ${n.prov.l.length===1?'division is':n.prov.l.length+' divisions are'} kept and will come back as they were.</p>`:''}
  </section>`;
}
function prvCzInject(h){
  if(!S.nation||S.nation.npc||!pgAvailable(S.nation,'charter'))return h;
  return h+prvCzSec();
}


/* ── provinces on the Cities page, and cities on the provinces page (16 November 2026) ──
   A city's card names the division it stands in (its seat, or just in it) and links there; any city of yours can
   become its division's seat, after a word on how many hexes would change hands. The overview gains a column. */
function cxPrvN(){try{if(!prvOnRec(S.nation))return null;const M=prvMine();return M&&M.N?M:null;}catch(e){return null;}}
function cxPrvOf(ct,M){M=M||cxPrvN();if(!M||!ct||!(ct.c>=0))return null;const p=prvOfCell(M.N,ct.c);return p&&!p.dorm?p:null;}
function cxOvwCols(){return cxPrvN()?[CX_OVW_COLS[0],['prv',prvT1(S.nation)],...CX_OVW_COLS.slice(1)]:CX_OVW_COLS;}
function cxPrvChip(ct){
  const p=cxPrvOf(ct);if(!p)return '';const n=S.nation,seat=p.seat===ct.c;
  return `<button type="button" class="chip cx-prv" data-act="prv-go" data-id="${p.id}" title="Open ${esc(p.nm)} on the ${esc(prvT2(n))} page"><span class="cx-prv-f" aria-hidden="true">${prvArt(n,p.q,'')}</span>${seat?'Seat of '+esc(p.nm):esc(prvT1(n))+': '+esc(p.nm)}</button>`;
}
/* what moving a division's seat onto a city would do: refused (why), or how many hexes change hands */
function cxPrvSeatTrial(ct){
  const M=cxPrvN(),p=cxPrvOf(ct,M);if(!M||!p||p.seat===ct.c)return null;const n=S.nation,P=clone(n.prov),q=P.l.find(v=>v.id===p.id);if(!q||q.s===ct.c)return null;
  q.s=ct.c;if(q.m){q.m=q.m.filter(v=>v[0]!==ct.c);if(!q.m.length)delete q.m;}delete P.x[ct.c];
  const why=prvCheckOld(M.T,M.i,P,'Moving the seat to '+ct.nm);let moved=0;
  if(!why){const N1=prvNatWith(M.T,M.i,P);for(const c of M.N.cells){const a=prvOfCell(M.N,c),b=prvOfCell(N1,c);if((a?a.id:0)!==(b?b.id:0))moved++;}}
  const at=p.seat>=0?cityState(M.T).byCell.get(p.seat):null;
  return {p,why,moved,from:at?'in '+at.nm:'on open country, in no city'};
}
function cxPrvSeatBtn(ct,ok){
  if(!ok)return '';const p=cxPrvOf(ct);if(!p||p.seat===ct.c)return '';const open=!!(S.cxSeat&&S.cxSeat.id===ct.id&&S.cxSeat.ask);
  return `<button type="button" class="btn ghost" id="cx-seat-b" data-act="cx-seat" data-id="${esc(ct.id)}" aria-expanded="${open}" aria-controls="cx-seat">Make it the seat of ${esc(p.nm)}</button>`;
}
function cxPrvSeatPanel(ct,ok){
  const s=S.cxSeat;if(!s||s.id!==ct.id)return '';
  if(!s.ask)return s.msg?`<p class="hint cx-seat-msg" id="cx-seat-msg" role="status">${esc(s.msg)}</p>`:'';
  const t=ok&&cxPrvSeatTrial(ct);if(!t)return '';const n=S.nation,t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n));
  const what=t.why?esc(t.why):t.moved?`Its borders follow the new seat: ${t.moved===1?'one hex changes':t.moved+' hexes change'} ${esc(t1)}. Its leader, council and flag stay as they are.`:`No border moves, and its leader, council and flag stay as they are.`;
  return `<div class="cx-seat" id="cx-seat" role="group" aria-labelledby="cx-seat-h"><p class="cx-seat-h" id="cx-seat-h"><b>Move the seat of ${esc(t.p.nm)} to ${esc(ct.nm)}?</b> Its seat is now ${esc(t.from)}.</p><p class="hint">${what}</p>
    <div class="row">${t.why?`<button type="button" class="btn" data-act="prv-go" data-id="${t.p.id}">Open ${esc(t.p.nm)}</button>`:`<button type="button" class="btn" id="cx-seat-go" data-act="cx-seat-go" data-id="${esc(ct.id)}">Move the seat</button>`}<button type="button" class="btn ghost" data-act="cx-seat-no" data-id="${esc(ct.id)}">${t.why?'Close':'Keep it where it is'}</button></div>
    ${t.why?'':`<p class="hint">You can also move seats, hexes and borders by hand on the ${esc(t2)} page.</p>`}</div>`;
}
function cxCityById(id){try{const {mine,held}=myCityStates();return mine.concat(held).find(c=>c.id===id)||null;}catch(e){return null;}}
function cxSeatGo(id){
  const ct=cxCityById(id),t=ct&&cxPrvSeatTrial(ct);if(!t||t.why){S.cxSeat={id,ask:false,msg:t?t.why:''};render();return;}
  const ok=prvSeat(t.p.id,ct.c),msg=ok?`${ct.nm} is now the seat of ${t.p.nm}.${t.moved?` ${t.moved===1?'One hex':t.moved+' hexes'} changed ${prvLow(prvT1(S.nation))}.`:''}`:PRV.ui.msg;
  PRV.ui.msg='';PRV.ui.fix=null;S.cxSeat={id,ask:false,msg};render();
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,id=el.dataset.id,focus=sel=>requestAnimationFrame(()=>{const b=document.querySelector(sel);if(b)try{b.focus({preventScroll:true});}catch(err){}});
  if(a==='cx-seat'){const open=!!(S.cxSeat&&S.cxSeat.id===id&&S.cxSeat.ask);S.cxSeat=open?null:{id,ask:true,msg:''};render();focus(open?'#cx-seat-b':'#cx-seat-go,#cx-seat .btn');return;}
  if(a==='cx-seat-no'){S.cxSeat=null;render();focus('#cx-seat-b');return;}
  if(a==='cx-seat-go'){cxSeatGo(id);focus('#cx-seat-msg');return;}
  if(a==='cx-sel'||a==='cx-go')S.cxSeat=null;
});
/* the provinces page: a city opens on the Cities page */
function prvCityLink(ct){return `<button type="button" class="linkish" data-act="prv-city" data-c="${esc(ct.id)}">${esc(ct.nm)}</button>`;}
function prvOpenCity(cid){if(!cid)return;uxOpen('cities',()=>{S.cxSel=cid;S.cityOpen=null;S.cxTab='b';S.cityMsg='';S.cxSeat=null;},'#city-'+(window.CSS&&CSS.escape?CSS.escape(cid):cid));}
function prvCitiesHTML(n,p){
  const cs=p.cities||[],T1=prvT1(n);
  if(!cs.length)return `<h3 class="prv-h3">Cities</h3><p class="hint">No city stands in ${esc(p.nm)} yet. A new one founded here joins it.</p>`;
  return `<h3 class="prv-h3">Cities</h3><ul class="prv-cities">${cs.map(({ct,pop})=>`<li><span class="prv-cn">${ct.rec&&ct.fn?ccSVG(ct,'cc-s'):''}${prvCityLink(ct)}<span class="muted">${esc(cpFmt(pop))}</span></span>${ct.c===p.seat?'<span class="chip">Seat</span>':`<button type="button" class="linkish small" data-act="prv-seat-c" data-id="${p.id}" data-c="${ct.c}" title="Its borders follow the hexes nearest the new seat">Make it the seat</button>`}</li>`).join('')}</ul>
    <p class="hint">${cs.some(c=>c.ct.c===p.seat)?'':`The seat of ${esc(p.nm)} is not in a city. `}A seat moved to a city takes the hexes nearest to it, so borders may shift.</p>`;
}

/* ── the Nation page, visits and the factbook ── */
function prvShow(x){
  const n=x&&x.n;if(!n||x.npc||!prvOnRec(n))return null;const T=territory(),i=T.byId[x.id];if(i===undefined)return null;
  const N=prvNatOf(T,i);if(!N)return null;prvPops(T,N);N.col=T.list[i].col;return {T,N,n};
}
function prvRowHTML(R,go){
  const {T,N,n}=R,live=N.prov.filter(p=>!p.dorm).sort((a,b)=>b.pop-a.pop);
  return `<ul class="prv-row">${live.map(p=>`<li style="--pc:${esc(prvTintOf(T,p))}">${go?`<button type="button" class="prv-rb" data-act="prv-go" data-id="${p.id}">`:'<div class="prv-rb">'}${prvArt(n,p.q,'')}<span class="prv-rn">${esc(p.nm)}</span><span class="prv-rp">${esc(cpFmt(p.pop))}</span>${go?'</button>':'</div>'}</li>`).join('')}</ul>`;
}
function prvNationSec(x,now){
  const R=prvShow(x);if(!R)return '';const {N,n}=R,T2=prvT2(n),live=N.prov.filter(p=>!p.dorm),big=live.slice().sort((a,b)=>b.pop-a.pop)[0];
  return `<section class="section prv-ns"><div class="mu-sc-h"><h2 class="h2">${esc(T2)}</h2><button class="btn ghost" data-act="go" data-v="provinces">Open ${esc(T2)}</button></div>
    ${prvRowHTML(R,true)}<p class="hint">${live.length} ${esc(prvLow(live.length===1?prvT1(n):T2))}. The largest is ${esc(big.nm)}, with ${esc(cpFmt(big.pop))} people (${prvPct(big.share)})${big.q.g?`, led by ${esc(prvLtOf(n,big.q)+' '+big.q.g.nm)}`:''}.</p></section>`;
}
function prvVisitSec(x,now){
  const R=prvShow(x);if(!R)return '';const {N,n}=R,T1=prvT1(n),T2=prvT2(n),live=N.prov.filter(p=>!p.dorm).sort((a,b)=>b.pop-a.pop);
  return `<section class="section prv-vs"><h2 class="h2">${esc(T2)} of ${esc(n.name)}</h2>${prvRowHTML(R,false)}
    <div class="tbl-wrap"><table class="tbl prv-tbl"><thead><tr><th>${esc(T1)}</th><th class="c-pop">People</th><th class="c-pop">Area</th><th>${esc(prvLtHead(n))}</th><th>Autonomy</th></tr></thead><tbody>
    ${live.map(p=>`<tr><td><span class="nm">${esc(p.nm)}${p.cap?'<span class="chip">Capital</span>':''}</span></td><td class="c-pop">${esc(cpFmt(p.pop))}</td><td class="c-pop">${fmtArea(p.cells.length)}</td><td>${esc(prvLtName(n,p.q,p.q.g))}</td><td>${PRV_AUT[p.q.a||0][0]}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function prvFactRow(n){if(n&&!n.npc&&prvOnRec(n))return `<div><dt>${esc(prvT2(n))}</dt><dd>${n.prov.l.length}</dd></div>`;return '';}

/* ── on the map: tints (the Provinces lens, and the page's own map), fine dashed borders from mid zoom, names from closer in ── */
const PRV_ZB=7,PRV_ZL=12;
const prvLensOn=kind=>(kind==='main'||kind==='visit')&&lensKey()==='prov';
MAP_LAYERS.push({stage:'land',kinds:['main','visit','prov'],draw:M=>{
  const st=prvState(M.T);if(!st.nats.size)return;
  const g=M.g,T=M.T,hw=M.s*HEX_W,mine=M.kind==='prov',lens=prvLensOn(M.kind),PL=mine?prvSgDraw(T):null;
  if(lens||mine){
    const by=new Map();
    for(const [o,cells] of M.byO){if(!st.nats.has(o)||(mine&&!T.list[o].me))continue;const pl=PL&&o===PL.i?PL.N:null;for(const c of cells){const p=pl?pl.prov[pl.pv[c]]:st.all[st.pv[c]];if(!p)continue;const col=prvTintOf(T,p);let a=by.get(col);if(!a)by.set(col,a=[]);a.push(c);}}
    g.globalAlpha=mine?0.6:0.78;for(const [col,cells] of by)fillHeld(g,cells,col,HEX_R+0.5);g.globalAlpha=1;
  }
  if(!mine&&hw<PRV_ZB)return;
  const dk=rlfDark(M.col);g.setLineDash([4/M.s,2.6/M.s]);g.lineCap='butt';
  for(const [i,N] of st.nats){
    const pl=PL&&i===PL.i,sg=pl?PL.N.seg:N.seg;if(!sg.length||(mine&&!T.list[i].me&&hw<PRV_ZB))continue;
    if(pl){g.beginPath();for(let k=0;k<sg.length;k+=4){g.moveTo(sg[k],sg[k+1]);g.lineTo(sg[k+2],sg[k+3]);}g.setLineDash([6/M.s,3.4/M.s]);g.strokeStyle=M.col.stamp||M.col.ink;g.lineWidth=2.4/M.s;g.globalAlpha=0.95;g.stroke();g.setLineDash([4/M.s,2.6/M.s]);continue;}
    g.beginPath();let any=false;for(let k=0;k<sg.length;k+=4){const x=sg[k]+sg[k+2],y=sg[k+1]+sg[k+3];if(x<2*M.x0||x>2*M.x1||y<2*M.y0||y>2*M.y1)continue;g.moveTo(sg[k],sg[k+1]);g.lineTo(sg[k+2],sg[k+3]);any=true;}
    if(!any)continue;
    g.strokeStyle=prvMix(T.list[i].col,dk?0.3:-0.52);g.lineWidth=(mine&&T.list[i].me?1.5:1.05)/M.s;g.globalAlpha=mine&&T.list[i].me?0.95:clamp(0.5+(hw-PRV_ZB)*0.05,0.5,0.85);g.stroke();
  }
  g.setLineDash([]);g.globalAlpha=1;
}});
/* the page's own map: the selected division outlined, seats marked while editing, and the keyboard cursor */
MAP_LAYERS.push({stage:'over',kinds:['prov'],draw:M=>{
  const st=prvState(M.T),i=M.T.byId[myId()],N=i===undefined?null:st.nats.get(i);if(!N)return;const g=M.g,p=N.byId.get(PRV.ui.sel),PL=prvSgDraw(M.T);
  if(PL){const nw=new Set(PL.info.added.map(x=>x.id));for(const q of PL.N.prov){if(q.dorm||!(q.seat>=0))continue;const k=nw.has(q.id);g.beginPath();g.arc(MAP.cx[q.seat],MAP.cy[q.seat],k?4.2:3.2,0,Math.PI*2);g.fillStyle=k?(M.col.stamp||M.col.ink):M.col.sheet;g.fill();g.lineWidth=1.3/M.s;g.strokeStyle=M.col.ink;g.stroke();}}
  else if(p&&p.cells.length){g.beginPath();edgeList(g,p.cells,(a,b)=>b<0||st.pv[b]!==p.gi);g.strokeStyle=M.col.ink;g.lineWidth=2.6/M.s;g.stroke();}
  if(PRV.ui.edit&&!PL){for(const q of N.prov){if(q.dorm)continue;q.src.forEach((c,k)=>{g.beginPath();g.arc(MAP.cx[c],MAP.cy[c],k?2.2:3.4,0,Math.PI*2);g.fillStyle=M.col.sheet;g.fill();g.lineWidth=1.3/M.s;g.strokeStyle=M.col.ink;g.stroke();});}}
  const c=PRV.ui.cur;if(c>=0&&document.activeElement===M.cv){g.beginPath();hexPath(g,c,HEX_R-1.2);g.setLineDash([3/M.s,2/M.s]);g.strokeStyle=M.col.stamp;g.lineWidth=2.4/M.s;g.stroke();g.setLineDash([]);}
}});
MAP_LAYERS.push({stage:'top',kinds:['main','visit','prov'],draw:M=>{
  const st=prvState(M.T);if(!st.nats.size)return;const hw=M.s*HEX_W,mine=M.kind==='prov';if(!mine&&hw<PRV_ZL)return;
  const g=M.g,boxes=M.boxes||[],fs=mine?clamp(9+hw*0.08,10,12.5):clamp(8.5+(hw-PRV_ZL)*0.08,9,11.5);
  g.font=`600 ${fs.toFixed(1)}px ${MAP_FONT}`;g.textAlign='center';g.textBaseline='alphabetic';try{g.letterSpacing='0.9px';}catch(e){}
  const PL=mine?prvSgDraw(M.T):null,list=[];for(const [i,N] of st.nats){if(mine&&!M.T.list[i].me)continue;for(const p of (PL&&i===PL.i?PL.N.prov:N.prov))if(!p.dorm&&p.label>=0&&p.cells.length>=(mine?1:3))list.push(p);}
  list.sort((a,b)=>b.cells.length-a.cells.length);
  for(const p of list){
    const [px,py0]=M.scr(p.label);if(M.off(px,py0))continue;const t=p.nm.toUpperCase(),tw=mapTW(g,t);let b=null,py=0;
    for(const dy of [0.36,1.9,-1.3]){py=py0+fs*dy;const c={x:px-tw/2-2,y:py-fs,w:tw+4,h:fs+4};if(c.x<0||c.x+c.w>M.w||c.y<0||c.y+c.h>M.h||boxes.some(q=>q.x<c.x+c.w&&c.x<q.x+q.w&&q.y<c.y+c.h&&c.y<q.y+q.h))continue;b=c;break;}
    if(!b)continue;boxes.push(b);g.globalAlpha=mine&&p.id!==PRV.ui.sel?0.8:0.92;mfxLabel(g,t,px,py,M.col,2.6);g.globalAlpha=1;
  }
  try{g.letterSpacing='0px';}catch(e){}
}});
MAP_LEGEND.push(()=>{try{return lensKey()!=='prov'&&prvState(territory()).nats.size?'<span class="lg"><i class="lg-prv"></i>Province borders, from mid zoom</span>':'';}catch(e){return '';}});
/* the Provinces lens: each player's divisions in tints of their colour, everything else muted */
LENSES.push(['prov','Provinces']);
LENS_INFO.prov={n:'Provinces',lo:'fewest',hi:'most',f:v=>String(v)};
lensFill=(f=>function(T,o,kind){if(lensKey()==='prov'&&lensOn(kind)&&lensPal){const x=T.list[o];return x&&!x.npc&&prvOnRec(x.n)?x.col:lensPal.na;}return f.apply(this,arguments);})(lensFill);
lensLine=(f=>function(T,id){
  if(lensKey()!=='prov')return f.apply(this,arguments);const i=T.byId[id],x=T.list[i];if(!x)return '';
  if(x.npc)return 'Provinces: computer nations have none';const N=prvState(T).nats.get(i);if(!N)return 'Provinces: not divided';
  const k=N.prov.filter(p=>!p.dorm).length;return `${prvT2(x.n)}: ${k}`;})(lensLine);
function prvLensKey(){return `<div class="lens-key"><p class="lens-key-h">Provinces<span>each player’s own divisions, in tints of its colour</span></p><p class="lens-extra"><span class="lg"><i class="prv-lgt" aria-hidden="true"></i>One nation’s provinces</span><span class="lg"><i style="background:var(--lens-na)"></i>Not divided, or a computer nation</span><span class="lg"><i class="lg-prv"></i>Province border, from mid zoom</span></p></div>`;}

/* hover tips and the tile inspector */
function prvHexLine(T,cell){
  const p=prvAt(T,cell);if(!p)return null;const N=prvPops(T,prvState(T).nats.get(p.o)),n=T.list[p.o].n;
  return {p,N,n,txt:`${p.nm} (${prvT1(n).toLowerCase()}), ${cpFmt(p.pop)} people${p.q.g?`, ${prvLtOf(n,p.q)} ${p.q.g.nm}${p.q.g.ac?' (acting)':''}`:''}`};
}
MAP_TIP.push(ctx=>{if(!(ctx.cell>=0)||!(ctx.kind==='main'||ctx.kind==='visit'||ctx.kind==='prov'))return null;const r=prvHexLine(mapTerr(ctx.kind),ctx.cell);return r?r.txt:null;});
inspectFacts=(f=>function(T,cell){
  let h=f.apply(this,arguments);
  try{const r=prvHexLine(T,cell);if(r){const {p,n}=r,row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`,T1=prvT1(n);
    const add=row(esc(T1),esc(p.nm)+(p.cap?` <span class="muted">(the capital ${esc(T1.toLowerCase())})</span>`:''))+row('Its people',`${esc(cpFmt(p.pop))}, ${prvPct(p.share)} of ${esc(n.name)}`)+(p.q.g?row(esc(prvLtOf(n,p.q)),esc(p.q.g.nm)+(p.q.g.ac?' (acting)':'')):'');
    h=h.replace(/(<div><dt>Held by<\/dt><dd>[\s\S]*?<\/dd><\/div>)/,'$1'+add);}}catch(e){}
  return h;})(inspectFacts);

/* the page's map: fitted to the nation, clicks select or edit, and a keyboard cursor */
function prvFitView(cv){
  const n=S.nation;if(!n||!cv||!cv.clientWidth||!cv.clientHeight)return null;const T=territory(),i=T.byId[myId()];if(i===undefined)return null;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(let c=0;c<MAP.N;c++)if(T.owner[c]===i){const x=MAP.cx[c],y=MAP.cy[c];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x0>x1)return null;const w=cv.clientWidth,h=cv.clientHeight,base=Math.min(w/MAP.W,h/MAP.H),fit=Math.min(w/(x1-x0+4*HEX_W),h/(y1-y0+4*HEX_R))/base;
  return {z:clamp(fit,1.5,MAX_Z),cx:(x0+x1)/2,cy:(y0+y1)/2,_fit:1};
}
viewOf=(f=>function(kind,cv){
  if(kind==='prov'){if(!S.mapViews)S.mapViews={};const v=S.mapViews.prov;if(!(v&&v._fit)){const w=prvFitView(cv);if(w)S.mapViews.prov=w;}}
  return f.apply(this,arguments);})(viewOf);
MAP_CLICK.push(ctx=>{if(ctx.kind!=='prov')return false;prvMapAct(ctx.cell);return true;});
function prvMapAct(cell){
  const n=S.nation;if(!n||!prvOnRec(n))return;const T=territory(),i=T.byId[myId()],t1=prvLow(prvT1(n));if(i===undefined)return;
  if(!(cell>=0)||T.owner[cell]!==i){prvMsg(`That hex is not part of ${n.name}.`);return;}
  if(!PRV.ui.edit){const p=prvOfCell(prvNatWith(T,i,n.prov),cell);if(p){PRV.ui.sel=p.id;PRV.ui.pick='';PRV.ui.msg=`${p.nm} selected.`;render();}return;}
  if(PRV.ui.tool==='add')prvAdd(cell);
  else if(PRV.ui.tool==='seat')prvSeat(PRV.ui.sel,cell);
  else if(PRV.ui.tool==='isle')prvMoveIsle(cell,PRV.ui.sel);
  else{const N=prvNatWith(T,i,n.prov),p=prvOfCell(N,cell);if(p&&p.id===PRV.ui.sel){prvMsg(`That hex is already in ${p.nm}. Click a hex across its border to move it in, or choose another ${t1} above.`);return;}prvMoveHex(cell,PRV.ui.sel);}
}
function prvKbdSay(c){
  const el=document.getElementById('prv-kbd-live');if(!el)return;const T=territory(),p=prvAt(T,c),n=S.nation;
  el.textContent=MAP.T[c]<2?(isLake(c)?'Lake'+(p?', '+p.nm:T.owner[c]>=0?', '+T.list[T.owner[c]].n.name:', unclaimed'):'Sea'):`${terrName(c)} on ${landName(c)}${p?', '+p.nm+(p.id===PRV.ui.sel&&p.o===T.byId[myId()]?', selected':''):T.owner[c]>=0?', '+T.list[T.owner[c]].n.name:', unclaimed'}`;
}
document.addEventListener('keydown',e=>{
  const cv=e.target;if(!cv||cv.id!=='prv-cv')return;const k=e.key;
  if(k==='ArrowRight'||k==='ArrowLeft'||k==='ArrowUp'||k==='ArrowDown'){
    e.preventDefault();let c=PRV.ui.cur;
    if(!(c>=0&&c<MAP.N)){const T=territory(),N=prvNatOf(T,T.byId[myId()]),p=N&&N.byId.get(PRV.ui.sel);c=p&&p.seat>=0?p.seat:cellOf(S.nation.loc);}
    else{const odd=Math.floor(c/MAP.COLS)&1,d=k==='ArrowRight'?0:k==='ArrowLeft'?3:k==='ArrowUp'?(odd?4:5):(odd?2:1),nb=MAP.nbr[c*6+d];if(nb>=0)c=nb;}
    PRV.ui.cur=c;prvKbdSay(c);
    const v=viewOf('prov',cv),s=mapScale(cv,v),sx=(MAP.cx[c]-v.cx)*s+cv.clientWidth/2,sy=(MAP.cy[c]-v.cy)*s+cv.clientHeight/2;
    if(sx<20||sy<20||sx>cv.clientWidth-20||sy>cv.clientHeight-20){v.cx=MAP.cx[c];v.cy=MAP.cy[c];}
    schedule(cv);return;}
  if((k==='Enter'||k===' ')&&PRV.ui.cur>=0){e.preventDefault();prvMapAct(PRV.ui.cur);setTimeout(()=>{const c2=document.getElementById('prv-cv');if(c2)c2.focus({preventScroll:true});},0);}
});
document.addEventListener('focusout',e=>{if(e.target&&e.target.id==='prv-cv')schedule(e.target);});

/* ── issues: {PROV} {GOV} {PCAP} {PTERM}, and the prov effect ── */
const PRV_KEYS=/\{(PROV|GOV|PCAP|PTERM|GT|GTL|GTP|GTPL|GTO|GTXPL)\}/;
/* the issue a template belongs to, so a title on the Dispatch or the result screen names the same division as the issue itself */
function prvTplId(t){
  if(!PRV.tpl||PRV.tplN!==ISSUES.length){PRV.tpl=new Map();PRV.tplN=ISSUES.length;for(const is of ISSUES){const add=s=>{if(typeof s==='string'&&PRV_KEYS.test(s))PRV.tpl.set(s,is.id);};add(is.t);add(is.q);for(const o of is.o||[]){add(o.t);add(o.fx);}}}
  return PRV.tpl.get(t)||null;
}
/* A follow-up stays with the division of the edict it continues (VIT-A1F3T, 19 December 2026: “Leave, Probably” called
   a referendum in one province, and its count, “Fifty-Point-Four”, came in from another, because every edict drew its
   own division). Answering an edict that leads on pins its division on the follow-up (pv, on the chain entry and then
   the desk entry); a follow-up without a pin, or whose division has gone, draws as the first edict of its chain did. */
const prvPvOk=v=>Number.isInteger(v)&&v>0&&v<1e6;
/* the first edict of a chain: back along the one edict that leads on to it (one with two ways in keeps its own draw) */
function prvChainRoot(iss){
  if(!PRV.up||PRV.upN!==ISSUES.length){const by=new Map();for(const is of ISSUES)for(const o of is.o||[])if(o&&o.nx&&o.nx!==is.id){const s=by.get(o.nx)||new Set();s.add(is.id);by.set(o.nx,s);}
    PRV.up=new Map();PRV.upN=ISSUES.length;for(const [k,s] of by)if(s.size===1)PRV.up.set(k,s.values().next().value);}
  let id=iss;for(let k=0;k<12&&PRV.up.has(id);k++)id=PRV.up.get(id);
  return id;
}
/* the edicts that name a division or act on one: only their follow-ups carry a pin */
function prvUses(id){
  if(!PRV.uses||PRV.usesN!==ISSUES.length){PRV.uses=new Set();PRV.usesN=ISSUES.length;const k=s=>typeof s==='string'&&PRV_KEYS.test(s),e=x=>!!(x&&(x.prov||typeof x.plt==='string'));
    for(const is of ISSUES)if(k(is.t)||k(is.q)||(is.o||[]).some(o=>o&&(k(o.t)||k(o.fx)||e(o.e)||(o.g&&(k(o.g.fx)||e(o.g.e))))))PRV.uses.add(is.id);}
  return PRV.uses.has(id);
}
/* the issue's division: chosen from the nation's seed and the issue, a non-capital one when there is one; a follow-up's
   is its pin (pv given, or on its desk entry) or its chain's first edict's */
function prvIssueP(n,iss,pv){
  if(!prvOnRec(n))return null;let L=null;
  try{const T=territory(),i=prvIdx(T,n);if(i!==undefined){const N=prvPops(T,prvNatWith(T,i,n.prov));L=N.prov.filter(p=>p.cells.length);}}catch(e){}
  if(!L||!L.length){const cap=cellOf(n.loc);L=n.prov.l.map(q=>({id:q.id,q,nm:q.nm,cap:q.s===cap,seat:q.s,cells:[],cities:[],capCity:null}));}
  if(pv==null&&iss&&Array.isArray(n.inbox)){const e=n.inbox.find(x=>x&&x.id===iss);if(e)pv=e.pv;}
  const pin=prvPvOk(pv)&&L.find(p=>p.id===pv);if(pin)return pin;
  const nc=L.filter(p=>!p.cap),pool=(nc.length?nc:L).slice().sort((a,b)=>a.id-b.id);
  return pool[hash(String(n.seed||n.name||'')+':prov:'+prvChainRoot(iss||''))%pool.length]||null;
}
function prvFill(t,n,x){
  const id=x&&typeof x.id==='string'&&ISSUE_BY_ID[x.id]?x.id:prvTplId(t)||PRV.iss||'',p=n?prvIssueP(n,id,x&&x.id===id?x.pv:undefined):null;
  /* the leader's title (11 December 2026): GT that division's (Duchess), GTP all of them (Dukes and Duchesses), GTO the office, GTXPL an abolished title */
  const q=p&&p.q,gt=q&&q.g?prvLtOf(n,q,q.g):prvLtAny(n,q),lto=n&&n.prov&&n.prov.lto&&PRV_LT[n.prov.lto];
  const v={PROV:p?p.nm:'the '+prvLow(prvT2(n)),GOV:q&&q.g?q.g.nm:'the '+prvLow(gt),PCAP:p?prvCapName(n,p):(n&&n.capital)||'the capital',PTERM:prvLow(prvT1(n)),
    GT:gt,GTL:prvLow(gt),GTP:prvLtAll(n),GTPL:prvLow(prvLtAll(n)),GTO:prvLtDef(n,q).o,GTXPL:lto?prvLow(lto.p.join(' and ')):'old titles'};
  return String(t).replace(/\b([Aa]n?) (?=\{(PROV|GOV|PCAP|PTERM|GT|GTL|GTO)\})/g,(m,a,k)=>(/^[aeiou]/i.test(v[k])?a.charAt(0)+'n':a.charAt(0))+' ').replace(/\{(PROV|GOV|PCAP|PTERM|GTXPL|GTPL|GTP|GTL|GTO|GT)\}/g,(m,k)=>v[k]);
}
fill=(f=>function(t,n,x){if(typeof t==='string'&&PRV_KEYS.test(t))t=prvFill(t,n,x);return f.call(this,t,n,x);})(fill);
applyEffects=(f=>function(n,e){const r=f.apply(this,arguments);if(e&&e.prov&&n&&!n.npc)try{prvEffect(n,e.prov,PRV.iss);}catch(err){}return r;})(applyEffects);
answer=(f=>function(id){const was=PRV.iss;PRV.iss=id;PRV.notes=[];try{return f.apply(this,arguments);}finally{PRV.iss=was;PRV.notes=[];}})(answer);
geoAfter=(f=>function(n,opt,ent){const r=f.apply(this,arguments);if(PRV.notes.length){r.push(...PRV.notes);PRV.notes=[];}
  /* the follow-up this answer sets up keeps this edict's division (VIT-A1F3T) */
  try{if(opt&&opt.nx&&ent&&n&&!n.npc&&prvUses(opt.nx)){const c=(n.chain||[]).find(c=>c&&c.id===opt.nx),p=c&&prvIssueP(n,ent.id,ent.pv);if(p)c.pv=p.id;}}catch(err){}
  return r;})(geoAfter);

