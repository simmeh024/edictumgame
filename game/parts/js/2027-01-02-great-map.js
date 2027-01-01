/* ───────── the Great Map: every region on one map (30 December 2026; docs/great-map.md) ─────────
   The owner: "generate one giant map that people can scroll through, fill in blank spaces with fake islands that look
   real", every region at the same brightness. This part gives the page its tabs on other pages and hands it what it draws:
   the flights between regions and what a tap on one tells. The map itself, its pictures and its hands are
   game/lazy/greatmap.js; where each region lies is WORLD_AT (2026-12-28-air-routes.js). */
/* v the view {x, y, z}, sel what was tapped {k: reg, isle, npc, nat or fly, id}, air and names the two switches, full the
   whole screen, list the table under it open, want a region to show once the page is there, from the page it was opened
   from (WM_FROM) */
const WMP={v:null,sel:null,air:true,names:true,full:false,list:false,want:'',from:'world'};
HELP_FOR.greatmap='greatmap';HELP_T.greatmap='The Great Map';EXT_PAGES.push('greatmap');NAV_LABELS.greatmap='The Great Map';
NAV_WORDS.greatmap='great map world globe all regions atlas islands ocean sea flights air bridge scroll zoom';
NAV_ICONS.greatmap=NAV_SVG('<path d="M3.5 6.4 9 4l6 2.4L20.5 4v13.6L15 20l-6-2.4L3.5 20Z"/><path d="M9 4v13.6M15 6.4V20"/><path d="M11.2 9.2c1.2-.7 1.9.3 1.5 1.3-.3.8-1.4.9-1.3 2"/>');
/* ── where it is found (the owner, 30 December 2026) ──
   Never in the menu itself. It is the second tab of the World, Trade and Air routes pages, and stands between World map
   and Expeditions in the map page's row (mapTabs). The Great Map draws the row of the page it was opened from, so the way
   back stays where it was, and the menu marks that page (NAV_PARENT). An observer has no Great Map (OBS_VIEWS), and no
   tab to it. */
const WM_ROW={world:'The World',trade:'Trade',airroutes:'Air routes'},WM_FROM={world:'world',trade:'trade',airroutes:'airroutes',map:'map',explore:'map',atlas:'map'};
navGroups=(f=>function(){return f.apply(this,arguments).map(g=>({...g,items:g.items.filter(([v])=>v!=='greatmap')})).filter(g=>g.items.length);})(navGroups);
Object.defineProperty(NAV_PARENT,'greatmap',{enumerable:true,get:()=>WMP.from});
go=(f=>function(v){if(v==='greatmap'&&S.view!=='greatmap')WMP.from=WM_FROM[S.view]||'world';return f.apply(this,arguments);})(go);
/* the search (Ctrl or Cmd + K) finds it by name still */
UX_SETTINGS.push({v:'focus:greatmap',l:NAV_LABELS.greatmap,g:'Abroad',words:NAV_WORDS.greatmap,view:'greatmap',target:'#wmp-cv',when:()=>!OBS});
function wmRow(k,on){
  if(OBS||!WM_ROW[k])return '';
  return `<div class="stabs map-tabs" role="tablist" aria-label="${WM_ROW[k]}">${[[k,WM_ROW[k]],['greatmap',NAV_LABELS.greatmap]].map(([v,l])=>`<button role="tab" class="stab${v===on?' on':''}" aria-selected="${v===on}" data-act="go" data-v="${v}">${l}</button>`).join('')}</div>`;
}
/* a page with its row under its header, as Expeditions and the Atlas have theirs */
const wmWithRow=(h,row)=>{const i=typeof h==='string'&&row?h.indexOf('</header>'):-1;return i<0?h:h.slice(0,i+9)+row+h.slice(i+9);};
for(const k of ['world','airroutes'])VIEWS_EXT[k]=(f=>function(){return wmWithRow(f.apply(this,arguments),wmRow(k,k));})(VIEWS_EXT[k]);
tradeView=(f=>function(){return wmWithRow(f.apply(this,arguments),wmRow('trade','trade'));})(tradeView);

/* ── the flights ── */
/* every link of the world that flies: one question for all, at most once in ten minutes, and only while the map is open */
function wmAll(now){
  const o=WGP.all;if(o.busy||!S.db||S.mode!=='world'&&!OBS||now-o.at<6e5)return o.L;o.busy=true;o.at=now;
  S.db.collection('regionLinks').where('st','==','active').limit(150).get().then(qs=>{o.L=qs.docs.map(d=>{try{return wgNorm(d.id,d.data()||{});}catch(e){return null;}}).filter(Boolean);},()=>{o.at=Date.now()-5.4e5;}).then(()=>{o.busy=false;if(S.view==='greatmap')quietRender();});
  return o.L;
}
/* the flights drawn: {id, a, b ({rg, c}), L (the airline), mine, col, stop}. Long-haul flights of this region's nations, and
   the links of the whole world; one's own come first, and 120 of the others at most */
let WM_FL={k:'',L:[],at:null};
function wmFlights(now){
  const all=wmAll(now),k=Math.floor(now/3e4)+'|'+WG.rev+'|'+WGP.all.at+'|'+all.length+'|'+num0(S.nation&&S.nation.updatedAt);if(WM_FL.k===k)return WM_FL.L;
  const me=S.nation&&!OBS?myId():'',out=[],at=new Map(),T=territory(),add=(id,a,b,L,mine,stop,x)=>{const q={id,a,b,L,mine,stop,col:AIR_PAINT[L.c]};out.push(q);at.set(id,x);};
  if(wgOn())T.list.forEach((x,i)=>{if(x.npc||!Array.isArray(x.n.air)||!x.n.air.some(r=>r&&r.k==='far'))return;const L=airlineOf(x.n);for(const q of airList(T,i,now)){if(q.r.k!=='far')continue;if(q.st&&x.id!==me)continue;add('f:'+q.r.id,{rg:REG.id,c:q.r.a},{rg:q.r.rg},L,x.id===me,!!q.st,{far:q,x});}});
  const M=new Map([...all.map(V=>[V.id,V]),...WG.docs]);
  for(const V of M.values()){if(!wgLive(V))continue;
    if(V.k==='fleet'){const H=V.m[V.a];for(const u in V.m)if(u!==V.a&&V.m[u].ok&&H)add('l:'+V.id+':'+u,{rg:H.rg,c:H.c},{rg:V.m[u].rg,c:V.m[u].c},airlineOf({name:H.nm,aln:V.al[V.a],flag:V.fl[V.a]}),!!me&&!!V.m[me],false,{V});continue;}
    const o={name:V.an,aln:V.al[V.a],flag:V.fl[V.a]};add('l:'+V.id,{rg:V.ra,c:V.ca},{rg:V.rb,c:V.cb},airlineOf(o),!!me&&(V.a===me||V.b===me),wgShut(V.ra,V.rb,now),{V});}
  out.sort((p,q)=>(q.mine?1:0)-(p.mine?1:0));const own=out.filter(q=>q.mine).length;WM_FL={k,L:out.slice(0,own+120).reverse(),at};return WM_FL.L;
}
/* what a tap on a flight tells */
function wmLine(id,now){
  wmFlights(now);const x=WM_FL.at&&WM_FL.at.get(id);if(!x)return '';const btn=v=>`<div class="row"><button type="button" class="btn small" data-act="go" data-v="${v}">${v==='gateway'?'Open the World Gateway page':'Open the Air routes page'}</button></div>`;
  if(x.far){const q=x.far,L=airlineOf(x.x.n);return `<h2>${esc(L.n)}</h2><p>A long-haul flight of ${esc(x.x.n.name)}, from ${esc(REG.name)} to ${esc(wgReg(q.r.rg))}: ${fmt0(airFarD(q.r.rg))} hexes.</p>${q.st?'<p>It stands still for now.</p>':''}${x.x.id===myId()?btn('airroutes'):''}`;}
  const V=x.V,mine=S.nation&&!OBS&&(V.k==='fleet'?V.m[myId()]:V.a===myId()||V.b===myId());
  if(V.k==='fleet'){const on=Object.values(V.m).filter(m=>m.ok);return `<h2>${esc(V.nm)}</h2><p>A world airline of ${on.length} nations: ${esc(list(on.map(m=>`${m.nm} (${wgReg(m.rg)})`)))}.</p>${mine?btn('gateway'):''}`;}
  const br=wgBridge(V.ra,V.rb);
  return `<h2>${esc(V.an)} and ${esc(V.bn)}</h2><p>${esc(cap1(wgKind(V)))} between ${esc(wgReg(V.ra))} and ${esc(wgReg(V.rb))}: ${fmt0(airFarD(V.rb,V.ra))} hexes.${V.k==='twin'?` ${esc(V.cn)} and ${esc(V.dn)} are twinned.`:V.k==='deal'?` ${fmt0(V.ag[1])} ${esc(resName(V.ag[0]))} a day for ${fmt0(V.bg[1])} ${esc(resName(V.bg[0]))}.`:V.k==='aid'?` On board: ${esc(costText(V.cg))}.`:''}</p>${br?'<p class="hint">An air bridge joins the two regions.</p>':''}${mine?btn('gateway'):''}`;
}

/* ── what the page asks for ── */
/* a nation's page, as a link to it anywhere else opens it */
function wmVisit(id){if(id===myId()){go('nation');return;}const b=document.createElement('button');b.dataset.act='visit';b.dataset.id=id;b.hidden=true;document.body.appendChild(b);b.click();b.remove();}
/* a region's page, a nation of this one, or a flight to a region: its own Gateway page, with that region chosen */
function wmTo(a,id){
  if(a==='world'){S.wrSel=id;go('world');}
  else if(a==='nat')wmVisit(id);
  else if(a==='fly'){if(wgInMenu()){WGP.tab='links';WGP.rg=id;WGP.to='';go('gateway');}else{if(typeof AIRP!=='undefined'){AIRP.far={rg:id,to:''};AIRP.pg='new';}go('airroutes');}}
}
const wmDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);};
LZ_API.greatmap=()=>({S,WMP,REG,REGIONS,REG_BY_ID,WORLD_AT,WORLD,regGrid,regnOf,regxLoad,regClimate,regDisabled,regLabel,regCount,regStatsSoon,obsRegionBtn,OBS,MAP,esc,fmt0,clamp,hash,flagSVG,natColor:nationColor,territory,myId,render,go,
  flights:wmFlights,airPlaneAt,airlineOf,regDist:airFarD,toRegion:wmTo,dark:wmDark,still:()=>mfxRM()||document.hidden,gwLine:wmLine,laneShut:wgShut,bridgeOn:wgBridge,fair:wgFair});
VIEWS_EXT.greatmap=now=>{const u=lzMod('greatmap');return wmWithRow(u?u.view(now||Date.now()):`<header class="vh"><p class="eyebrow">Every region on one map</p><h1>The Great Map</h1></header>${lzWait('greatmap','the Great Map')}`,WMP.from==='map'?mapTabs('greatmap'):wmRow(WMP.from,'greatmap'));};
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-wm]');if(!el||S.view!=='greatmap')return;const u=lzMod('greatmap');if(u)u.on(el.dataset.wm,el);});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.wmf||S.view!=='greatmap')return;const u=lzMod('greatmap');if(u)u.field(el);});
HELP_EXT.push({k:'greatmap',t:'The Great Map',body:()=>`<p>The Great Map shows every region at once, where it lies in the world. It is the second tab of the World, Trade and Air routes pages, and stands beside World map on the Map page. Drag it to look round, and scroll, pinch or use the buttons to zoom. The world is round: go far enough east and you come back from the west.</p>
  <p>Close by you see each region’s coasts, mountains and rivers, the capitals of its computer nations, and in your own region every nation’s land. Tap a region, a nation, an island or an aircraft to read about it. The table under the map lists the regions, for those who would rather read.</p>
  <p>The islands between the regions are uncharted: nobody can settle there. Regions that are not open yet are on the map too, and say so.</p>
  <p>How far a long-haul flight has to go, and so the oil it burns, follows from where the two regions lie: ${fmt0(AIR_RULES.far.d[0])} hexes to the nearest neighbour, ${fmt0(AIR_RULES.far.d[1])} to the other end of the world.</p>`});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.greatmap=()=>({WMP,wmFlights,wmLine,wmTo,mod:()=>lzMod('greatmap')});}catch(e){}
