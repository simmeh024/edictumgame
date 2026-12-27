/* ───────── the income forecast (2026-11-11) ─────────
   Statistics › Income forecast, free: what the works under way in the player's own cities (new buildings, building
   upgrades, warehouse tiers, walls, roads and railways) add to the stockpile's day once they are done, one by one in
   the order they finish, and in all. The stockpile breakdown links here, and says so when nothing is under way.
   It runs the game's own sums again with each work finished in turn: the records are changed in place and put back
   straight after, inside one synchronous call, with the economy's and the cities' memos set aside and restored, so the
   figures match the stockpile breakdown to the decimal and nothing is saved. */
const IFC_MAX=15;
let ifcMemo={k:'',n:null,v:null};
function ifcWorks(n,now){
  const out=[];if(!n||n.npc)return out;
  for(const c of cityList(n)){const nm=cityLabel(n,c);
    for(const b of c.b||[]){if(!b||!BUILDINGS[b.k])continue;
      if(b.d>now){out.push({t:'build',d:b.d,q:b.s>now,c,b,nm,k:b.k});continue;}
      const e=cxBldExtras(b);if(e.uu&&e.uu.d>now)out.push({t:'up',d:e.uu.d,c,b,nm,k:b.k,u:e.uu.u});
      if(e.tu&&e.tu.d>now)out.push({t:'tier',d:e.tu.d,c,b,nm,k:b.k,l:e.tu.l,ln:e.tu.ln});
      const w=whExtras(b);if(w.wu&&w.wu.d>now)out.push({t:'wh',d:w.wu.d,c,b,nm,k:b.k,l:w.wu.l});}
    const ce=cxCityExtras(c);if(ce.wu&&ce.wu.d>now)out.push({t:'wall',d:ce.wu.d,c,nm,l:ce.wu.l});}
  for(const r of Array.isArray(n.infra)?n.infra:[]){const q=mpRouteShape(r);if(q&&q.reg===REG.id&&q.d>now)out.push({t:'road',d:q.d,r,k:q.k,a:q.a,b2:q.b});}
  return out.sort((a,b)=>a.d-b.d);
}
/* finish one work on the record itself; gives back the way to put it as it was (every key, in its old order) */
function ifcFinish(w,now){
  const o=w.t==='wall'?w.c:w.t==='road'?w.r:w.b,was=Object.entries(o),undo=()=>{for(const k of Object.keys(o))delete o[k];for(const [k,v] of was)o[k]=v;};
  const at=now-1;
  if(w.t==='build'){const sh=at-o.d;o.d=at;if(Number.isFinite(o.s))o.s+=sh;}
  else if(w.t==='up')cxUgPut(o,{ug:w.u});
  else if(w.t==='tier'){o.tr=w.l;o.ln=w.ln;delete o.tu;delete o.ug;delete o.uu;}
  else if(w.t==='wh'||w.t==='wall'){o.wl=w.l;delete o.wu;}
  else if(w.t==='road'){const sh=at-o.d;o.d=at;o.t+=sh;}
  return undo;
}
/* the Canneries' part of the day (2026-11-27, the owner: add the Cannery's input and output to the forecast): food they
   take (f), goods they make of it (g) and the most food they could take (r, their reach). The resources' rows already
   count them; these say how much of food and goods is the Canneries' doing. */
function ifcCan(n){
  try{const E=economy(),i=E.byDoc.get(n);if(i===undefined)return {f:0,g:0,r:0};const a=cityState(E.T).agg[i],f=(E.can&&E.can[i])||0;
    return {f,g:f*CAN_RATE,r:(a&&a.can)||0};}catch(e){return {f:0,g:0,r:0};}
}
/* what a step (or all the works) changes in the Canneries, in words; a Cannery that will have nothing to can says why */
function ifcCanNote(cn,works){
  const mine=(works||[]).some(w=>w.k==='cannery'),df=cn.f;
  if(Math.abs(df)<0.05)return mine&&cn.r>=0.05?`Your Canneries could take in up to ${fmtAmt(cn.r)} more food a day, but none is spare: your people, growth at its best and the state’s share come first. More food sets them working.`:'';
  return (df>0?`Your Canneries take in ${fmtAmt(df)} more food a day and put out ${fmtAmt(cn.g)} more goods`:`Your Canneries take in ${fmtAmt(-df)} less food a day and put out ${fmtAmt(-cn.g)} fewer goods`)
    +(mine&&cn.r-df>=0.05?`; they could take up to ${fmtAmt(cn.r)} more, but only spare food is canned`:'')+'.';
}
/* the Canneries' rows under the resources' (food in, goods out), for a nation that has a Cannery or is building one; both:
   the now / when done / change table, else the day now */
function ifcCanRows(P,both){
  const a=P.base.cn,b=P.after.cn;if(!a||!(a.r>=0.05||(both&&b&&b.r>=0.05)))return '';
  const sgn=v=>Math.abs(v)<0.05?'0':(v>0?'+':'−')+fmtAmt(Math.abs(v));
  const row=(l,k)=>`<tr class="ifc-sub"><th scope="row">${esc(l)}</th><td>${fmtAmt(a[k])}</td>${both?`<td>${fmtAmt(b[k])}</td><td>${sgn(b[k]-a[k])}</td>`:''}</tr>`;
  return row('Canneries: food in','f')+row('Canneries: goods out','g');
}
const ifcCanHint=P=>{const a=P.base.cn,b=P.after.cn,r=Math.max(a?a.r:0,b?b.r:0),moves=P.total.cn&&Math.abs(P.total.cn.f)>=0.05;
  return r>=0.05?`<p class="hint ifc-can-h">Food and goods above already count your Canneries. They take in only food that nothing else needs, up to ${fmtAmt(r)} a day, and put out a crate of goods for every four tins.${moves?' The food and goods rows need not move by as much as the Canneries do: some of that food would have spoiled on the way anyway, and their goods can stand in for part of the state’s top-up.':''}</p>`:'';};
/* quick: only now and when all are done (two runs of the sums, for the breakdown's line), not each work in turn */
function ifcPlan(n,quick){
  if(!n||n.npc||OBS||n!==S.nation||cellOf(n.loc)<0)return null;
  const now=Date.now(),works=ifcWorks(n,now),k=Math.floor(now/60000)+'|'+REG.id+'|'+works.map(w=>w.t+(w.k||'')+w.d).join(',');
  if(ifcMemo.n===n&&ifcMemo.k===k&&(quick||!ifcMemo.q))return ifcMemo.v;
  const groups=quick?(works.length?[works]:[]):works.length>IFC_MAX?works.slice(0,IFC_MAX-1).map(w=>[w]).concat([works.slice(IFC_MAX-1)]):works.map(w=>[w]);
  const saved={e:econMemo,c:cityMemo},undo=[],steps=[];let base=null,prev=null,ok=true;
  /* the works are finished on the record itself, so every memo is worked out afresh: the pass's answers too (see passRun),
     or a forecast drawn with a page would read the record as it was before each work */
  const fresh=()=>{econMemo={T:null,k:'',at:0,v:null};cityMemo={T:null,k:'',v:null};passForget();return {rt:{...stockRates(n)},cap:stockCap(n),cn:ifcCan(n)};};
  const diff=(a,b)=>Object.fromEntries(RES.map(r=>[r,a[r]-b[r]])),dcn=(a,b)=>({f:a.f-b.f,g:a.g-b.g,r:a.r-b.r});
  try{
    base=prev=fresh();
    for(const g of groups){for(const w of g)undo.push(ifcFinish(w,now));const m=fresh();steps.push({works:g,d:g[g.length-1].d,rt:diff(m.rt,prev.rt),cap:m.cap-prev.cap,cn:dcn(m.cn,prev.cn)});prev=m;}
  }catch(e){ok=false;}
  finally{for(let j=undo.length-1;j>=0;j--)undo[j]();econMemo=saved.e;cityMemo=saved.c;passForget();try{territory();}catch(e){}}
  const v=ok&&base?{works,steps,base,after:prev,total:{rt:diff(prev.rt,base.rt),cap:prev.cap-base.cap,cn:dcn(prev.cn,base.cn)},last:works.length?works[works.length-1].d:0}:null;
  ifcMemo={k,n,q:!!quick,v};return v;
}
/* what is under way, in words: "2 building upgrades and a new building" */
const IFC_KIND={up:['building upgrade','building upgrades'],tier:['retool','retools'],build:['new building','new buildings'],wh:['warehouse upgrade','warehouse upgrades'],wall:['wall upgrade','wall upgrades'],road:['transport link','transport links']};
function ifcWhat(works){
  const by={};for(const w of works)by[w.t]=(by[w.t]||0)+1;
  return list(Object.keys(IFC_KIND).filter(t=>by[t]).map(t=>`${by[t]===1?(/^[aeiou]/.test(IFC_KIND[t][0])?'an':'a'):by[t]} ${IFC_KIND[t][by[t]===1?0:1]}`));
}
function ifcLabel(w,n){
  const B=BUILDINGS[w.k],place=c=>{const ct=cityList(n).find(x=>x.c===c);return ct?cityLabel(n,ct):landName(c);};
  if(w.t==='up')return [`${B.n}, ${w.nm}`,`${cap1(CX_UG[w.u-1].c)} upgrade, ${w.u} of ${CX_UG_MAX}`];
  if(w.t==='tier'){const L=bTierLine(w.k,w.l,w.ln);return [`${B.n}, ${w.nm}`,`Retooling to tier ${TIER_ROMAN[w.l]}${L?': '+L.n:''}`];}
  if(w.t==='build')return [`${B.n}, ${w.nm}`,w.q?'New building, waiting its turn in the queue':'New building'];
  if(w.t==='wh')return [`Warehouse, ${w.nm}`,`Tier ${w.l+1}`];
  if(w.t==='wall')return [`Walls, ${w.nm}`,`Level ${w.l}`];
  return [`${MP_TYPES[w.k]?MP_TYPES[w.k].n:'Connection'}, ${place(w.a)} to ${place(w.b2)}`,'Transport'];
}
/* a step's change to the day, as small coloured amounts; and why there is none */
function ifcFx(rt,cap){
  const bits=RES.filter(r=>Math.abs(rt[r])>=0.05).map(r=>`<span class="ifc-a ${rt[r]>0?'ifc-up':'ifc-dn'}">${resIco(r,'s')}${rt[r]>0?'+':'−'}${fmtAmt(Math.abs(rt[r]))} ${esc(resName(r))}</span>`);
  if(cap>=0.5)bits.push(`<span class="ifc-a ifc-wrap ifc-up">+${fmt0(cap)} storage for each resource</span>`);
  return bits.join(' ');
}
function ifcWhyNone(g){
  const w=g[0];if(g.length>1)return 'No change to the stockpile’s day.';
  if(w.t==='wall')return 'Defence only: no change to the stockpile’s day.';
  const B=BUILDINGS[w.k]||{},on=[B.prosper&&'prosperity',B.army&&'the army',B.growth&&'growth'].filter(Boolean);
  return on.length?`It works on ${list(on)}, not on the stockpile.`:'No change to the stockpile’s day.';
}
function ifcWhen(t,now){return `<time datetime="${new Date(t).toISOString()}">${esc(fmtTime(t)+dayTail(t,now))}</time><span class="hint">in ${esc(fmtDur(t-now))}</span>`;}
/* the line in the stockpile breakdown */
function ifcLine(n,r){
  let P=null;try{P=ifcPlan(n,true);}catch(e){P=null;}if(!P)return '';
  const go=`<button type="button" class="linkish small" data-act="ifc-go">See the income forecast</button>`;
  if(!P.works.length)return `<p class="rbd-fc">No upgrades are under way, so nothing new is coming in from your cities. ${go}</p>`;
  const v=P.total.rt[r]||0,now=Date.now(),what=ifcWhat(P.works),one=P.works.length===1;
  /* food and goods: what the Canneries will take and make differently, or why a Cannery under way will have nothing to can */
  const cn=(r==='food'||r==='goods')&&P.total.cn?ifcCanNote(P.total.cn,P.works):'';
  return `<p class="rbd-fc">Under way: ${esc(what)}. ${Math.abs(v)>=0.05?`When ${one?'it is':'all are'} done, at ${esc(fmtTime(P.last)+dayTail(P.last,now))}, ${resName(r)} gains <b class="${v>0?'ifc-up':'ifc-dn'}">${v>0?'+':''}${fmtAmt(Math.abs(v))}</b> a day ${v>0?'more':'less'}.`:`${one?'It does not change':'None of them changes'} ${esc(resName(r))}.`}${cn?' '+esc(cn):''} ${go}</p>`;
}
/* the Statistics tab */
function ifcTab(x){
  if(!x||!x.me||OBS)return `<div class="empty"><p class="empty-h">The forecast covers your own nation</p><p>Switch the nation above back to ${esc(S.nation?S.nation.name:'your nation')} to see what your works under way will add.</p></div>`;
  const n=x.n,now=Date.now();let P=null;try{P=ifcPlan(n);}catch(e){P=null;}
  if(!P)return `<div class="empty"><p class="empty-h">Nothing to forecast yet</p><p>Settle on the map first: your stockpile fills from the land you hold, and your cities build on it.</p></div>`;
  const links=`<div class="row ifc-go"><button type="button" class="btn ghost" data-act="go" data-v="cities">Open Cities</button><button type="button" class="linkish small" data-act="gb-flows">See Budget &amp; flows</button></div>`;
  const sgn=v=>Math.abs(v)<0.05?'0':(v>0?'+':'−')+fmtAmt(Math.abs(v));
  if(!P.works.length)return `<div class="empty ifc-none"><p class="empty-h">No upgrades under way</p><p>Nothing is being built or upgraded in your cities right now, so your stockpile keeps gaining what it gains today. Start a building or an upgrade on the Cities page, and this page shows what it will add, and when.</p>${links}</div>
    ${stCard('Your stockpile’s day now',`<table class="st-table st-cols ifc-t"><thead><tr><th scope="col">Resource</th><th scope="col">A day</th></tr></thead><tbody>${RES.map(r=>`<tr><th scope="row">${resIco(r,'s')}${esc(RES_INFO[r][0])}</th><td>${sgn(P.base.rt[r])}</td></tr>`).join('')}${ifcCanRows(P,false)}</tbody></table>${ifcCanHint(P)}`)}`;
  const T=P.total,one=P.works.length===1;
  /* what the stockpile gains more, then less (a Cannery trades food for goods): "+3.6 goods a day more than now and 18 food a day less" */
  const ups=RES.filter(r=>T.rt[r]>=0.05).map(r=>`+${fmtAmt(T.rt[r])} ${resName(r)}`),dns=RES.filter(r=>T.rt[r]<=-0.05).map(r=>`${fmtAmt(-T.rt[r])} ${resName(r)}`);
  const gains=ups.length||dns.length?`your stockpile gains ${[ups.length?`${list(ups)} a day more than now`:'',dns.length?`${list(dns)} a day less${ups.length?'':' than now'}`:''].filter(Boolean).join(' and ')}`:'what your stockpile gains each day stays as it is';
  const cnLede=T.cn?ifcCanNote(T.cn,P.works):'';
  const lede=`${cap1(ifcWhat(P.works))} ${one?'is':'are'} under way. When ${one?'it is':'the last is'} done, at ${fmtTime(P.last)+dayTail(P.last,now)}, ${gains}${T.cap>=0.5?`, and each resource has ${fmt0(T.cap)} more storage`:''}.${cnLede?' '+cnLede:''}`;
  const tab=`<div class="sb-flow-w"><table class="st-table st-cols ifc-t"><thead><tr><th scope="col">A day</th><th scope="col">Now</th><th scope="col">When done</th><th scope="col">Change</th></tr></thead><tbody>${RES.map(r=>{const d=T.rt[r];return `<tr><th scope="row">${resIco(r,'s')}${esc(RES_INFO[r][0])}</th><td>${sgn(P.base.rt[r])}</td><td>${sgn(P.after.rt[r])}</td><td class="${d>=0.05?'ifc-up':d<=-0.05?'ifc-dn':''}">${sgn(d)}</td></tr>`;}).join('')}${ifcCanRows(P,true)}${T.cap>=0.5?`<tr><th scope="row">Storage, each</th><td>${fmt0(P.base.cap)}</td><td>${fmt0(P.after.cap)}</td><td class="ifc-up">+${fmt0(T.cap)}</td></tr>`:''}</tbody></table></div>${ifcCanHint(P)}`;
  const items=P.steps.map(s=>{const g=s.works,w=g[0],fx=ifcFx(s.rt,s.cap),cn=s.cn?ifcCanNote(s.cn,g):'',[a,b]=g.length>1?[`${g.length} more works`,cap1(ifcWhat(g))]:ifcLabel(w,n);
    return `<li><span class="ifc-when">${ifcWhen(s.d,now)}</span><span class="ifc-what"><b>${esc(a)}</b><span class="hint">${esc(b)}</span></span><span class="ifc-fx">${fx?fx+(cn?`<span class="hint ifc-can">${esc(cn)}</span>`:''):`<span class="hint">${esc(cn||ifcWhyNone(g))}</span>`}</span></li>`;}).join('');
  return `<p class="sb-lede">${esc(lede)}</p><p class="hint">Worked out with today’s land, people, trade deals and policies. New land, edicts, deals or a change in a city’s mood before then will move these figures.</p>
    <div class="st-grid">${stCard('Your stockpile’s day, now and when the works are done',tab)}
    ${stCard('In the order they finish',`<ol class="ifc-l">${items}</ol><p class="hint">Each line is what that work adds on top of the ones that finish before it.</p>`)}</div>${links}`;
}
{const i=STAT_TABS.findIndex(t=>t[0]==='budget');STAT_TABS.splice(i<0?STAT_TABS.length:i+1,0,['forecast','Income forecast']);}
fpStats=(f=>function(tab,body,x,A){if(tab==='forecast')return ifcTab(x);return f.apply(this,arguments);})(fpStats);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="ifc-go"]');if(!el||!S.nation)return;S.statsFor=null;S.statsTab='forecast';S.statsKeep=true;go('stats');});

/* ───────── the map, easier: the map first, a sheet for details on a phone, and more ways to move ─────────
   The World map page leads with the map: one line of introduction (the rest folds away), the map as tall as the
   screen allows, and the tools once (above the map, not again in the panel). On a phone the panel is a sheet over
   the bottom of the screen, opened by a tap on the map and folded by its handle, so a tap is answered where the
   player is looking. Double-click (double-tap) zooms in there, with Shift out; arrows pan and + − 0 zoom when the
   map has focus; a home button glides back to the capital; the wheel without Ctrl says how to zoom. */
const MAPX={sheet:false,hintAt:0,tap:null};
const mapxNarrow=()=>window.innerWidth<=1100;
/* the sheet stays open while it holds the page's task: choosing where to begin, or the planning and transport tools */
const mapxTitle=o=>o?'Hide details':cwnGrab()||pkmGrab()||'Details · tap the map';
const mapxOpen=()=>MAPX.sheet||!!(S.nation&&(cellOf(S.nation.loc)<0||S.mpMode||S.lsw));
worldMapView=(f=>function(){
  let h=f.apply(this,arguments);const n=S.nation,placed=n&&cellOf(n.loc)>=0;
  h=h.replace(/(<header class="vh"><p class="eyebrow">Cartographer’s office<\/p><h1>World map<\/h1>)<p>([\s\S]*?)<\/p>/,(m,a,p)=>`${a}<p>${placed?'Spend land credits on the highlighted land next to your borders, and watch the region move.':'Choose where your nation begins.'}</p><details class="map-how" id="map-how"><summary>How land works</summary><p>${p}</p></details>`);
  /* on a wide screen the tools sit at the end of the tabs' row, not on a row of their own */
  const tb=placed&&!mapxNarrow()?mpMapToolbar():'';
  if(tb&&h.includes(tb)){const i=h.indexOf('<div class="stabs map-tabs"'),j=i<0?-1:h.indexOf('</div>',i);if(j>0){h=h.replace(tb,'');const k=h.indexOf('</div>',h.indexOf('<div class="stabs map-tabs"'));h=h.slice(0,k)+tb.replace('mp-map-toolbar row','mp-map-toolbar mp-in-tabs')+h.slice(k);}}
return h.replace('<aside class="map-panel" id="map-panel"',`<aside class="map-panel${mapxOpen()?' sheet-open':''}" id="map-panel"`);
})(worldMapView);
/* the panel's tools live above the map; the panel no longer repeats them */
{const i=MAP_PANEL_TOP.findIndex(f=>/mp-tools/.test(String(f)));if(i>=0){const f=MAP_PANEL_TOP[i];
  /* the panel keeps the tool that is open (the plan, the transport network) and its Finish link, without the two buttons again */
  MAP_PANEL_TOP[i]=ctx=>{if(!S.mpMode&&!S.mpMsg)return '';return String(f(ctx)||'').replace(/<p class="eyebrow">Cartographer's tools<\/p><div class="row">[\s\S]*?(<button class="linkish" data-act="mp-mode" data-v="">Finish planning<\/button>)?<\/div>/,(m,fin)=>fin?`<div class="row mp-finish">${fin}</div>`:'');};}}
/* a handle for the sheet, and a title for it while it is folded */
mapPanel=(f=>function(){const h=f.apply(this,arguments);const o=mapxOpen();return `<button type="button" class="mp-grab" data-act="mp-sheet" aria-expanded="${o}"><span class="mp-grab-bar" aria-hidden="true"></span><span class="mp-grab-t">${mapxTitle(o)}</span></button>`+h;})(mapPanel);
function mapxSheet(open){MAPX.sheet=!!open;if(!open&&S.mpMode)S.mpMode='';if(!open&&S.lsw){S.lsw=null;redrawMaps();}const p=document.getElementById('map-panel');if(!p)return;const o=mapxOpen();p.classList.toggle('sheet-open',o);const g=p.querySelector('.mp-grab');if(g){g.setAttribute('aria-expanded',o);const t=g.querySelector('.mp-grab-t');if(t)t.textContent=mapxTitle(o);}if(o)p.scrollTop=0;}
/* a tap on the main map opens the sheet first, so the panel is already in view (no page scroll) */
mapClick=(f=>function(cv,cell,ev){
  /* the second tap of a double tap (the document's pointerup below, which runs after this) zooms in on the first one:
     it does not choose the hex it landed on first, often a neighbour of the one chosen (a hex is a few pixels wide) */
  const t=MAPX.tap;if(ev&&ev.pointerType&&ev.pointerType!=='mouse'&&cv&&cv.dataset.map!=='mini'&&!S.mpMode&&!pkmOn()&&t&&t.cv===cv&&performance.now()-t.at<320&&Math.hypot(t.x-ev.clientX,t.y-ev.clientY)<28)return;
  if(!(cv&&cv.dataset.map==='main'&&mapxNarrow()&&!cv.parentElement.classList.contains('is-full')))return f.apply(this,arguments);
  /* the sheet opens a moment later, so a second tap of a double tap still lands on the map; and the old scroll
     towards the panel is not wanted while the sheet is there (it measured the sheet mid-slide and moved the page) */
  clearTimeout(MAPX.st);if(pkmClaim()&&mpCell(cell));else if(cell>=0)MAPX.st=setTimeout(()=>{if(performance.now()-(MAPX.tz||0)>400)mapxSheet(true);},280);else mapxSheet(false);
  const sb=window.scrollBy;window.scrollBy=()=>{};try{return f.apply(this,arguments);}finally{window.scrollBy=sb;}
})(mapClick);
/* the home button, and focus for the keyboard */
mapBox=(f=>function(kind,cls,id){let h=f.apply(this,arguments);if(kind!=='main')return h;
  h=h.replace('aria-label="Show the whole map">Fit</button>','aria-label="Show the whole map">Fit</button><button type="button" class="mc-b mc-home" data-act="map-home" aria-label="Back to your nation" title="Back to your nation"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M2.5 7.5 8 3l5.5 4.5V13H9.5V9.5h-3V13h-4Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></button>');
  return h.replace('<canvas class="map-cv" data-map="main"','<canvas class="map-cv" data-map="main" tabindex="0" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight + - 0"')+'';})(mapBox);
/* zoom by k about a point of the canvas (CSS pixels), gliding */
function mapxZoomAt(cv,sx,sy,k){
  const v=viewOf(cv.dataset.map,cv),s=mapScale(cv,v),wx=v.cx+(sx-cv.clientWidth/2)/s,wy=v.cy+(sy-cv.clientHeight/2)/s,z=clamp(v.z*k,1,MAX_Z),s2=mapScale(cv,{...v,z});
  mapGlide(cv,{z,cx:wx-(sx-cv.clientWidth/2)/s2,cy:wy-(sy-cv.clientHeight/2)/s2});
}
document.addEventListener('dblclick',e=>{const cv=e.target.closest&&e.target.closest('canvas.map-cv');if(!cv||cv.dataset.map==='mini'||S.mpMode||pkmOn()||performance.now()-(MAPX.tz||0)<500)return;e.preventDefault();const [sx,sy]=mapPos(cv,e);mapxZoomAt(cv,sx,sy,e.shiftKey?1/2:2);});
/* a double tap on a touch screen (a dblclick does not always come) */
document.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')return;const cv=e.target.closest&&e.target.closest('canvas.map-cv');if(!cv||cv.dataset.map==='mini'||S.mpMode||pkmOn())return;const now=performance.now(),t=MAPX.tap;
  if(t&&t.cv===cv&&now-t.at<320&&Math.hypot(t.x-e.clientX,t.y-e.clientY)<28){MAPX.tap=null;MAPX.tz=now;clearTimeout(MAPX.st);const [sx,sy]=mapPos(cv,e);mapxZoomAt(cv,sx,sy,2);return;}MAPX.tap={cv,at:now,x:e.clientX,y:e.clientY};});
document.addEventListener('keydown',e=>{
  const cv=e.target;if(!cv||!cv.classList||!cv.classList.contains('map-cv')||e.altKey||e.ctrlKey||e.metaKey)return;
  const v=viewOf(cv.dataset.map,cv),s=mapScale(cv,v),dx=cv.clientWidth*0.18/s,dy=cv.clientHeight*0.18/s,go=to=>{e.preventDefault();mapGlide(cv,{z:v.z,cx:v.cx,cy:v.cy,...to},160);};
  if(e.key==='ArrowLeft')go({cx:v.cx-dx});else if(e.key==='ArrowRight')go({cx:v.cx+dx});else if(e.key==='ArrowUp')go({cy:v.cy-dy});else if(e.key==='ArrowDown')go({cy:v.cy+dy});
  else if(e.key==='+'||e.key==='=')go({z:clamp(v.z*1.6,1,MAX_Z)});else if(e.key==='-'||e.key==='_')go({z:clamp(v.z/1.6,1,MAX_Z)});else if(e.key==='0')go({z:1,cx:MAP.W/2,cy:MAP.H/2});
});
/* the wheel without Ctrl scrolls the page, as it should; say once in a while how to zoom instead */
document.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)return;const cv=e.target.closest&&e.target.closest('canvas.map-cv');if(!cv||cv.dataset.map==='mini'||cv.parentElement.classList.contains('is-full'))return;
  const now=Date.now();if(now-MAPX.hintAt<6000)return;MAPX.hintAt=now;const w=cv.parentElement;let h=w.querySelector('.mapx-hint');if(!h){h=document.createElement('div');h.className='mapx-hint';h.setAttribute('role','status');w.appendChild(h);}
  h.textContent=`Hold ${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} and scroll to zoom, or double-click`;h.classList.add('on');setTimeout(()=>h.classList.remove('on'),1800);},{passive:true});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="map-home"],[data-act="mp-sheet"]');if(!el||!S.nation)return;
  if(el.dataset.act==='mp-sheet'){const o=mapxOpen();mapxSheet(!o);if(o&&cellOf(S.nation.loc)<0)toast('Choose where your nation begins first: tap the map.');return;}
  const cv=document.querySelector('canvas.map-cv[data-map="main"]'),T=territory(),i=T.byId[S.uid||'me'];if(!cv||i===undefined){toast('Settle on the map first.');return;}const c=T.list[i].cap;mapGlide(cv,{z:Math.max(viewOf('main',cv).z,NEAR_Z),cx:MAP.cx[c],cy:MAP.cy[c]},320);});
/* leaving the page folds the sheet */
go=(f=>function(v){if(v!=='map')MAPX.sheet=false;return f.apply(this,arguments);})(go);

/* ───────── the museum, expanded: floors, display cases, takings, a curator, restoration, exhibitions, loans ─────────
   n.mw (shared half, so other players' museums can show loans and the region can rank museums):
     fl  floors built (1 to 3)        b   {f, t1} a floor being built       dc  [artefact ids] in the display cases
     tk  ticket price 0 to 3          cu  {k, nm, t} the curator           tc  day the takings were last collected
     rs  {id: t1} restorations         lo  [{id, to, t0, t1}] loans out    ex  [month keys] exhibitions completed
     fh  [flag JSON] flags flown      yr  times this museum led its region
   A floor being built keeps both ends: b.t0 the hour the builders started, b.t1 the hour they are due. The wait is
   read from the start (b.t0 + the floor's hours) and never from b.t1 alone, and is held to the floor's own length:
   a device whose clock was wrong when the work was ordered, or corrected since, once made the wait grow between
   visits instead of falling. Work ordered before the hours were cut (no b.t0) is dated back from b.t1, so the
   quarter comes off it too.
   A floor needs a nation of a certain size (a gate: nobody leaves) and takes materials. */
const MW_FLOORS=[null,null,
  {fl:2,nm:'The first floor',need:8,cost:{timber:120,iron:40,goods:80},h:36},
  {fl:3,nm:'The second floor and the dome',need:40,cost:{timber:300,iron:120,goods:200,oil:40},h:72}];
const MW_FLOOR_NM=['','Ground floor','First floor','Second floor'];
const MW_UP={natural:2,treasury:2,flags:2,gallery:2,exhibit:3,loans:3};
const MW_TK=[['Free',0,0],['A small donation',3,0.15],['A proper ticket',6,0.35],['Premium admission',9,0.6]];   // name, goods per million visitors, happiness lost per collection
const MW_CU={hoarder:{nm:'The Hoarder',d:'Keeps everything. Diggers roll 2 higher.',g:'crate'},scholar:{nm:'The Scholar',d:'Writes the labels. Each case counts a fifth more.',g:'book'},showman:{nm:'The Showman',d:'Puts on a show. A fifth more visitors.',g:'star'}};
const MW_CU_NAMES=['Dr. Edith Marchbank','Professor Tobias Wren','Ms. Halcyon Brayford','Mr. Ignatius Pell','Dr. Rosamund Achterberg','Sir Clement Doyle-Hart'];
const MW_EXHIBITS=[
  {k:'steam',n:'The Age of Steam',d:'Engines, ledgers and the smell of coal.',w:['econ','trade','build','iron','coin','gear']},
  {k:'sea',n:'Treasures of the Sea',d:'Everything the tide has ever given back.',w:['sea','ship','fish','tide','harbour','anchor']},
  {k:'power',n:'Crowns and Ballots',d:'How the nation has been ruled, and by whom.',w:['gov','crown','ballot','law','scroll','seal']},
  {k:'earth',n:'From the Earth',d:'Dug up, polished and labelled.',w:['dg-','fords','stone','pot','bone','fossil']},
  {k:'arts',n:'The Arts and the People',d:'Songs, stamps and things people stood in line for.',w:['stamp','song','art','culture','festival','paint']},
  {k:'world',n:'A Wider World',d:'Maps, letters and gifts from abroad.',w:['map','letter','gift','explore','compass','dm']}];
const MW_RAR_PT={c:1,u:2,r:3,l:5};

function mwOf(n){const m=n&&n.mw&&typeof n.mw==='object'?n.mw:{};return {fl:clamp(Math.floor(num0(m.fl))||1,1,3),b:m.b&&typeof m.b==='object'?m.b:null,dc:Array.isArray(m.dc)?m.dc:[],tk:clamp(Math.floor(num0(m.tk)),0,3),cu:m.cu&&MW_CU[m.cu.k]?m.cu:null,tc:num0(m.tc),rs:m.rs&&typeof m.rs==='object'?m.rs:{},lo:Array.isArray(m.lo)?m.lo:[],ex:Array.isArray(m.ex)?m.ex:[],fh:Array.isArray(m.fh)?m.fh:[],yr:num0(m.yr),yrD:num0(m.yrD)};}
NORM_HOOKS.push((n,d)=>{
  const m=d.mw;if(!m||typeof m!=='object'||Array.isArray(m))return;const own=n.coll||{},o={};
  o.fl=clamp(Math.floor(num0(m.fl))||1,1,3);
  if(m.b&&typeof m.b==='object'&&(m.b.f===2||m.b.f===3)&&isFinite(m.b.t1))o.b={f:m.b.f,...(isFinite(m.b.t0)?{t0:+m.b.t0}:{}),t1:+m.b.t1};
  if(Array.isArray(m.dc))o.dc=[...new Set(m.dc.filter(id=>typeof id==='string'&&COL_BY_ID[id]))].slice(0,12);
  o.tk=clamp(Math.floor(num0(m.tk)),0,3);
  if(m.cu&&typeof m.cu==='object'&&MW_CU[m.cu.k])o.cu={k:m.cu.k,nm:String(m.cu.nm||'').slice(0,60),t:num0(m.cu.t)};
  o.tc=num0(m.tc);
  if(m.rs&&typeof m.rs==='object'){o.rs={};for(const k of Object.keys(m.rs).slice(0,200))if(COL_BY_ID[k]&&isFinite(m.rs[k]))o.rs[k]=+m.rs[k];}
  if(Array.isArray(m.lo))o.lo=m.lo.filter(x=>x&&COL_BY_ID[x.id]&&typeof x.to==='string'&&x.to.length<=128&&isFinite(x.t0)&&isFinite(x.t1)).slice(0,4).map(x=>({id:x.id,to:x.to,t0:+x.t0,t1:+x.t1}));
  if(Array.isArray(m.ex))o.ex=m.ex.filter(x=>typeof x==='string'&&x.length<=20).slice(-24);
  if(Array.isArray(m.fh))o.fh=m.fh.filter(x=>typeof x==='string'&&x.length<=3000).slice(-12);
  o.yr=Math.max(0,Math.floor(num0(m.yr)));o.yrD=Math.max(0,Math.floor(num0(m.yrD)));
  n.mw=o;
});
/* how long a floor being built still has to go: from its start, held to the floor's own length */
function mwFloorMs(f){const F=MW_FLOORS[f];return (F?F.h:0)*3600e3;}
const mwFloorH=f=>Math.round(mwFloorMs(f)/360000)/10;
function mwDue(b){if(!b)return 0;const D=mwFloorMs(b.f);return isFinite(b.t0)?Math.min(+b.t1,+b.t0+D):+b.t1-D/3;}
function mwLeft(b,now){if(!b)return 0;return clamp(mwDue(b)-now,0,mwFloorMs(b.f));}
function mwBuildLine(b,now){const F=MW_FLOORS[b.f],ms=mwLeft(b,now),pc=clamp(Math.round((1-ms/mwFloorMs(b.f))*100),0,99);
  return `<p>${esc(F.nm)} opens in <b>${esc(fmtDur(ms))}</b>.${ms>0?` <span class="hint">The builders are ${pc}% of the way through its ${mwFloorH(b.f)} hours.</span>`:''}</p>`;}
/* a floor whose builders have finished is open: settled on the next save */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return;const m=mwOf(n);let ch=false;
  if(m.b&&mwLeft(m.b,now)<=0){m.fl=Math.max(m.fl,m.b.f);m.b=null;ch=true;try{n.log=[{t:now,k:'mwfl',a:MW_FLOOR_NM[m.fl]}].concat(n.log||[]).slice(0,60);}catch(e){}}
  /* the gallery of flags keeps every design the nation has flown */
  try{const f=JSON.stringify(n.flag||{});if(n.flag&&m.fh[m.fh.length-1]!==f){m.fh=m.fh.concat(f).slice(-12);ch=true;}}catch(e){}
  /* finished loans come home */
  const back=m.lo.filter(x=>x.t1<=now);if(back.length){m.lo=m.lo.filter(x=>x.t1>now);for(const x of back){applyEffects(n,{culture:0.5});cvBump(n,'mw:lent',now);}ch=true;}
  /* museum of the year: leading the region's museums is remembered */
  try{const R=mwRanking();if(R.length>=2&&R[0].me){const day=Math.floor(now/DAY);if(m.yrD!==day){m.yr++;m.yrD=day;ch=true;}}}catch(e){}
  if(ch)n.mw={fl:m.fl,...(m.b?{b:m.b}:{}),dc:m.dc,tk:m.tk,...(m.cu?{cu:m.cu}:{}),tc:m.tc,rs:m.rs,lo:m.lo,ex:m.ex,fh:m.fh,yr:m.yr,yrD:m.yrD};
});

/* artefacts that come from a dig are "worn" until restored: one in three, the same ones every time */
function mwWorn(n,id){const a=COL_BY_ID[id];if(!a||!DIG_SETS.includes(a.set))return false;return hash('worn:'+id)%3===0&&!(mwOf(n).rs[id]&&mwOf(n).rs[id]<=Date.now());}
function mwRestoring(n,id){const t=mwOf(n).rs[id];return !!t&&t>Date.now();}
function mwRestoreCost(id){const r=MW_RAR_PT[COL_BY_ID[id].r]||1;return {cost:{goods:20*r,timber:10*r},h:8*r};}
/* cases: four on each floor */
function mwSlots(n){return 4*mwOf(n).fl;}
function mwLentIds(n){return new Set(mwOf(n).lo.map(x=>x.id));}
function mwOnShow(n){const own=colOwned(n),lent=mwLentIds(n);return mwOf(n).dc.filter(id=>own[id]&&!lent.has(id)).slice(0,mwSlots(n));}
/* borrowed: what other nations of the region have lent to this one, still on loan */
function mwBorrowed(id,now){
  now=now||Date.now();const out=[];
  for(const x of allNations()){if(x.npc||x.id===id)continue;for(const l of mwOf(x.n).lo)if(l.to===id&&l.t0<=now&&l.t1>now&&COL_BY_ID[l.id])out.push({...l,from:x.id,fromN:x.n});}
  return out;
}
function mwPoints(n,id,now){
  const m=mwOf(n),sch=m.cu&&m.cu.k==='scholar'?1.2:1;
  let p=0;for(const a of mwOnShow(n))p+=(MW_RAR_PT[COL_BY_ID[a].r]||1)*(mwWorn(n,a)?0.5:1);
  for(const b of mwBorrowed(id,now))p+=MW_RAR_PT[COL_BY_ID[b.id].r]||1;
  return Math.round(p*sch*10)/10;
}
function mwVisitors(n,id,now){
  const m=mwOf(n),base=MU_VIS_BASE(n,now);
  return Math.round(base*(1+0.35*(m.fl-1))*(1+mwPoints(n,id,now)/40)*(m.cu&&m.cu.k==='showman'?1.2:1)*(1-0.12*m.tk)/100)*100;
}
/* the takings: once a day, goods from tickets and the gift shop's replicas of rare things on show */
function mwTakings(n,id,now){
  const m=mwOf(n),v=mwVisitors(n,id,now)/1e6,shop=mwOnShow(n).filter(a=>['r','l'].includes(COL_BY_ID[a].r)).length;
  return {goods:Math.max(m.tk||shop?1:0,Math.round(v*MW_TK[m.tk][1]+shop*2)),happy:MW_TK[m.tk][2],shop};
}
/* the visitor figures everywhere (Entrance, the Dispatch) count the floors, the cases and the curator */
const MU_VIS_BASE=muVisitors;
muVisitors=function(n,now){try{const x=allNations().find(y=>y.n===n);if(x&&!x.npc)return mwVisitors(n,x.id,now);}catch(e){}return MU_VIS_BASE(n,now);};
function mwCanCollect(n,now){return Math.floor(now/DAY)>Math.floor(mwOf(n).tc/DAY);}

/* travelling exhibitions: one a month for every region; three matching artefacts (owned, on loan to you, or yours on show) complete it */
function mwExhibit(now){const d=new Date(now||Date.now()),k=d.getUTCFullYear()*12+d.getUTCMonth();return {...MW_EXHIBITS[k%MW_EXHIBITS.length],key:String(k)};}
function mwMatches(E,id){const a=COL_BY_ID[id];if(!a)return false;const t=(a.set+' '+a.id+' '+a.g+' '+a.n).toLowerCase();return E.w.some(w=>t.includes(w));}
function mwExhibitItems(n,id,now){const E=mwExhibit(now),own=Object.keys(colOwned(n)).filter(x=>mwMatches(E,x)),bor=mwBorrowed(id,now).map(b=>b.id).filter(x=>mwMatches(E,x));return {E,own,bor,all:[...new Set(own.concat(bor))]};}

/* museum of the year: the region's player museums by collection, sets, floors, cases and crowds */
function mwScore(x,now){const n=x.n,m=mwOf(n);return Math.round(collCount(n)+10*collSetsDone(n)+15*(m.fl-1)+mwPoints(n,x.id,now)+mwVisitors(n,x.id,now)/2e5+5*m.ex.length);}
let mwRankMemo={k:'',v:null};
function mwRanking(){
  const now=Date.now(),L=allNations().filter(x=>!x.npc),k=Math.floor(now/60000)+'|'+L.map(x=>x.id+':'+(x.n.updatedAt||0)).join(',');
  if(mwRankMemo.k===k)return mwRankMemo.v;
  const v=L.map(x=>({id:x.id,n:x.n,me:!!x.me,s:mwScore(x,now)})).sort((a,b)=>b.s-a.s||(a.id<b.id?-1:1));mwRankMemo={k,v};return v;
}

/* ── actions ── */
function mwSave(fn){const n0=S.nation;if(!n0||n0.npc||OBS)return;const n=clone(n0),m=mwOf(n);const r=fn(n,m,Date.now());if(r===false)return;n.mw={...m};commit(n);render();}
function mwBuild(){
  const n0=S.nation,m0=mwOf(n0),F=MW_FLOORS[m0.fl+1],now=Date.now();if(!F||m0.b){return;}
  if(popNow(n0,now)<F.need){toast(`${F.nm} needs a nation of ${fmtPopShort(F.need)} people.`);return;}
  const st=stockNow(n0,now),miss=lacking(F.cost,st);if(miss.length){toast(`You need ${list(miss)} more.`);return;}
  mwSave((n,m)=>{const st2=stockNow(n,now);for(const r of RES)st2[r]-=F.cost[r]||0;n.stock=roundStock(st2);n.stockAt=now;n._stockSet=true;
    m.b={f:F.fl,t0:now,t1:now+mwFloorMs(F.fl)};cvBump(n,'mw:floor',now);});
  toast(`The builders are on the scaffolding. ${F.nm} opens in ${fmtDur(mwFloorMs(F.fl))}.`);
}
function mwShow(id){mwSave((n,m)=>{const on=m.dc.includes(id);if(on){m.dc=m.dc.filter(x=>x!==id);return;}
  if(mwLentIds(n).has(id)){toast('That artefact is out on loan.');return false;}
  if(mwOnShow(n).length>=mwSlots(n)){toast(`All ${mwSlots(n)} cases are full. Take something off show first${m.fl<3?', or build another floor':''}.`);return false;}
  m.dc=m.dc.concat(id);});}
function mwTicket(k){mwSave((n,m)=>{m.tk=clamp(+k,0,3);});}
function mwCollect(){
  const n0=S.nation,now=Date.now();if(!mwCanCollect(n0,now)){toast('The takings were collected today. The tills fill up again tomorrow.');return;}
  const T=mwTakings(n0,myId(),now);
  mwSave((n,m)=>{const st=stockNow(n,now);st.goods=stockLimit(n,'goods',st.goods+T.goods,st.goods);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
    if(T.happy)applyEffects(n,{happy:-T.happy});applyEffects(n,{tour:0.1*mwOf(n).fl});m.tc=now;cvBump(n,'mw:takings',now);});
  toast(`The tills are in: ${T.goods} goods${T.shop?`, ${T.shop} from the gift shop’s replicas`:''}.${T.happy?' Some visitors grumbled about the price.':''}`);
}
function mwHire(k){
  const n0=S.nation,m0=mwOf(n0),now=Date.now();
  if(m0.cu&&now-m0.cu.t<7*DAY){toast(`${m0.cu.nm} has a contract until ${new Date(m0.cu.t+7*DAY).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}.`);return;}
  const cost={goods:40},st=stockNow(n0,now),miss=lacking(cost,st);if(miss.length){toast(`Hiring a curator costs ${costText(cost)}. You need ${list(miss)} more.`);return;}
  mwSave((n,m)=>{const st2=stockNow(n,now);st2.goods-=40;n.stock=roundStock(st2);n.stockAt=now;n._stockSet=true;
    m.cu={k,nm:MW_CU_NAMES[hash(myId()+':'+k+':'+Math.floor(now/DAY))%MW_CU_NAMES.length],t:now};});
}
function mwRestore(id){
  const n0=S.nation,now=Date.now(),R=mwRestoreCost(id),st=stockNow(n0,now),miss=lacking(R.cost,st);
  if(!mwWorn(n0,id)||mwRestoring(n0,id))return;if(miss.length){toast(`Restoring it costs ${costText(R.cost)}. You need ${list(miss)} more.`);return;}
  mwSave((n,m)=>{const st2=stockNow(n,now);for(const r of RES)st2[r]-=R.cost[r]||0;n.stock=roundStock(st2);n.stockAt=now;n._stockSet=true;m.rs={...m.rs,[id]:now+R.h*3600e3};cvBump(n,'mw:restore',now);});
  toast(`${colName(COL_BY_ID[id],n0)} has gone to the conservators. Back in ${fmtDur(R.h*3600e3)}.`);
}
function mwLend(id,to){
  const n0=S.nation,now=Date.now(),m0=mwOf(n0);if(!to||!findNation(to)){toast('Choose a nation to lend it to.');return;}
  if(m0.lo.length>=2){toast('Two loans at a time: wait for one to come home.');return;}
  mwSave((n,m)=>{m.lo=m.lo.concat({id,to,t0:now,t1:now+7*DAY});m.dc=m.dc.filter(x=>x!==id);cvBump(n,'mw:lend',now);});
  toast(`${colName(COL_BY_ID[id],n0)} is on its way to ${findNation(to).n.name} for a week.`);
}
function mwExhibitClaim(){
  const n0=S.nation,now=Date.now(),X=mwExhibitItems(n0,myId(),now);if(mwOf(n0).ex.includes(X.E.key)||X.all.length<3)return;
  mwSave((n,m)=>{m.ex=m.ex.concat(X.E.key);applyEffects(n,{culture:1,tour:1});cvBump(n,'mw:exhibit',now);});
  toast(`“${X.E.n}” opens in your museum. The critics are, for once, broadly kind.`);
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='mw-build'){mwBuild();return;}if(a==='mw-show'){mwShow(el.dataset.id);return;}if(a==='mw-tk'){mwTicket(el.dataset.k);return;}
  if(a==='mw-collect'){mwCollect();return;}if(a==='mw-hire'){mwHire(el.dataset.k);return;}if(a==='mw-restore'){mwRestore(el.dataset.id);return;}
  if(a==='mw-lend'){const s=document.getElementById('mw-lend-to');mwLend(el.dataset.id,s&&s.value);return;}
  if(a==='mw-exhibit'){mwExhibitClaim();return;}if(a==='mw-floor'){S.mwFloor=+el.dataset.f;render();return;}});

/* keepsakes: the Curated (three exhibitions) and the Patron of the Arts (museum of the year) */
Object.assign(UNLOCKS,{'t-curated':{k:'title',n:'the Curated',src:'mw'},'t-patronarts':{k:'title',n:'the Patron of the Arts',src:'mw'}});
UNLOCK_SOURCES.push({earned:n=>{const m=mwOf(n),o=[];if(m.ex.length>=3)o.push('t-curated');if(m.yr>=1)o.push('t-patronarts');return o;},
  how:id=>id==='t-curated'?'Complete three travelling exhibitions in your Museum.':id==='t-patronarts'?'Have the leading museum of your region (Museum of the Year).':null});
/* the Hoarder's diggers */
digMod=(f=>function(n){return f.apply(this,arguments)+(mwOf(n).cu&&mwOf(n).cu.k==='hoarder'?2:0);})(digMod);
/* a borrowed artefact arrives: the borrower hears of it */
NOTIF_SOURCES.push((n,now)=>mwBorrowed(myId(),now).filter(b=>now-b.t0<7*DAY).map(b=>({t:b.t0,k:'mwloan',kl:'Museum',txt:`${b.fromN.name} has lent your museum ${colIn(COL_BY_ID[b.id],b.fromN)} for a week.`,go:'museum'})));

/* ── the building, drawn: it grows a floor at a time, a dome on top, banners for an exhibition, a queue for the crowds ── */
function mwBuildingSVG(n,id,now){
  const m=mwOf(n),fl=m.fl,v=mwVisitors(n,id,now),q=Math.min(12,Math.round(Math.log10(Math.max(10,v))*1.6)),ex=m.ex.includes(mwExhibit(now).key);
  const W=320,H=224,G=192,P=G-9,SH=28,X0=58,X1=262,PX0=118,PX1=202,top=P-SH*fl,f=mu1;
  const fc=[0,1,2].map(i=>{try{return safeColor(n.flag&&n.flag.c&&n.flag.c[i],DEF_FLAG.c[i]);}catch(e){return ['#1F5E57','#F4F1EA','#B23A3A'][i];}});
  let s=`<svg class="mw-bld" viewBox="0 0 ${W} ${H}" role="img" aria-label="The museum: ${fl} floor${fl>1?'s':''}${fl===3?' and a dome':''}${m.b?', with scaffolding':''}, about ${fmt0(v)} visitors a year">`;
  /* the sky, the sun (or the moon), the square */
  s+=`<rect width="${W}" height="${G}" fill="var(--mwb-sky)"/><circle cx="38" cy="32" r="13" fill="var(--mwb-sun)"/><rect y="${G}" width="${W}" height="${H-G}" fill="var(--mwb-ground)"/><path d="M0 ${G}H${W}" stroke="var(--mwb-line)" stroke-width=".8" opacity=".4"/>`;
  for(const [x,k] of [[18,1],[302,-1]])s+=`<rect x="${x-2}" y="${G-26}" width="4" height="26" fill="var(--mwb-trunk)"/><circle cx="${x}" cy="${G-34}" r="13" fill="var(--mwb-tree)"/><circle cx="${x+7*k}" cy="${G-25}" r="9" fill="var(--mwb-tree)"/><circle cx="${x-5*k}" cy="${G-45}" r="8" fill="var(--mwb-tree)" opacity=".85"/>`;
  for(const x of [42,278])s+=`<path d="M${x} ${G}V${G-30}" stroke="var(--mwb-line)" stroke-width="1.6"/><circle cx="${x}" cy="${G-32}" r="3.2" fill="var(--mwb-lamp)"/>`;
  /* the dome, behind the portico */
  const dy=top-28;
  if(fl>=3){s+=`<rect x="128" y="${dy}" width="64" height="16" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".7"/>`;for(let x=133;x<190;x+=8)s+=`<rect x="${x}" y="${dy+2}" width="3" height="12" fill="var(--mwb-stone-d)"/>`;
    s+=`<path d="M124 ${dy}a36 32 0 0 1 72 0z" fill="var(--mwb-roof)" stroke="var(--mwb-line)" stroke-width=".8"/><path d="M160 ${dy-32}v32M142 ${dy-26}q6 14 4 26M178 ${dy-26}q-6 14-4 26" stroke="var(--mwb-line)" stroke-width=".5" opacity=".5" fill="none"/><rect x="155" y="${dy-42}" width="10" height="10" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".6"/>`;}
  /* the steps, then the floors: rusticated below, arched windows above, a cornice to each */
  for(let i=0;i<3;i++)s+=`<rect x="${X0-14+i*5}" y="${G-3*(i+1)}" width="${X1-X0+28-i*10}" height="3" fill="var(--mwb-stone-d)" stroke="var(--mwb-line)" stroke-width=".4"/>`;
  for(let i=0;i<fl;i++){const y=P-SH*(i+1);
    s+=`<rect x="${X0}" y="${y}" width="${X1-X0}" height="${SH}" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".8"/>`;
    if(i===0)for(let r=y+6;r<P;r+=6)s+=`<path d="M${X0} ${r}H${PX0}M${PX1} ${r}H${X1}" stroke="var(--mwb-stone-d)" stroke-width=".8"/>`;
    for(const [a,b] of [[X0,PX0],[PX1,X1]]){const step=(b-a-12)/3;for(let w=0;w<3;w++){const wx=a+6+w*step+(step-10)/2;
      s+=i===0?`<rect x="${f(wx-1.5)}" y="${y+5}" width="13" height="2.5" fill="var(--mwb-stone-d)"/><rect x="${f(wx)}" y="${y+8}" width="10" height="16" fill="var(--mwb-win)" stroke="var(--mwb-line)" stroke-width=".6"/>`
        :`<path d="M${f(wx)} ${y+24}V${y+12}a5 5 0 0 1 10 0V${y+24}z" fill="var(--mwb-win)" stroke="var(--mwb-line)" stroke-width=".6"/><path d="M${f(wx+5)} ${y+8}v16" stroke="var(--mwb-line)" stroke-width=".4" opacity=".5"/>`;}}
    s+=`<rect x="${X0-3}" y="${y-3}" width="${X1-X0+6}" height="4" fill="var(--mwb-stone-d)" stroke="var(--mwb-line)" stroke-width=".5"/>`;}
  for(const [a,b] of [[X0,PX0],[PX1,X1]]){s+=`<rect x="${a}" y="${top-10}" width="${b-a}" height="2" fill="var(--mwb-stone-d)"/>`;for(let x=a+3;x<b-2;x+=5)s+=`<rect x="${x}" y="${top-8}" width="2" height="5" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".3"/>`;}
  /* the portico: the door, columns the full height, the inscription, the pediment */
  const ph=SH*fl,py=P-ph;
  s+=`<rect x="${PX0}" y="${py}" width="${PX1-PX0}" height="${ph}" fill="var(--mwb-stone-d)" opacity=".6"/><path d="M152 ${P}V${P-18}a8 8 0 0 1 16 0V${P}z" fill="var(--mwb-door)"/>`;
  for(let c=0;c<5;c++){const x=PX0+6+c*((PX1-PX0-12)/4);s+=`<rect x="${f(x-3.5)}" y="${py+3}" width="7" height="${ph-4}" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".5"/><rect x="${f(x-5)}" y="${py}" width="10" height="3" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".4"/><rect x="${f(x-5)}" y="${P-2}" width="10" height="2" fill="var(--mwb-stone-d)"/>`;}
  if(ex)for(const c of [0,3]){const x=PX0+6+(c+.5)*((PX1-PX0-12)/4);s+=`<path d="M${f(x-4)} ${py+5}h8v${f(ph*.55)}l-4-4l-4 4z" fill="var(--accent)"/><circle cx="${f(x)}" cy="${f(py+12)}" r="2" fill="var(--mwb-gilt)"/>`;}
  s+=`<rect x="${PX0-6}" y="${py-8}" width="${PX1-PX0+12}" height="8" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".7"/><text x="160" y="${py-2}" text-anchor="middle" class="mwb-ins">MUSEUM</text>`;
  s+=`<path d="M${PX0-8} ${py-8}L160 ${py-30}L${PX1+8} ${py-8}z" fill="var(--mwb-stone)" stroke="var(--mwb-line)" stroke-width=".8"/><path d="M${PX0+6} ${py-10}L160 ${py-26}L${PX1-6} ${py-10}z" fill="none" stroke="var(--mwb-line)" stroke-width=".4" opacity=".6"/><circle cx="160" cy="${py-16}" r="3.5" fill="var(--mwb-gilt)"/>`;
  /* the flag, in the nation's colours, over the dome or the pediment */
  const fy=fl>=3?dy-42:py-30;
  s+=`<path d="M160 ${fy}v-22" stroke="var(--mwb-line)" stroke-width="1"/>`+fc.map((c,i)=>`<rect x="${160+i*6}" y="${fy-22}" width="6" height="12" fill="${c}"/>`).join('')+`<rect x="160" y="${fy-22}" width="18" height="12" fill="none" stroke="var(--mwb-line)" stroke-width=".4"/>`;
  /* a floor going up: its outline, scaffolding round the building, a crane */
  if(m.b){const ny=top-SH;s+=`<rect x="${X0}" y="${ny}" width="${X1-X0}" height="${SH}" fill="var(--mwb-stone)" opacity=".45" stroke="var(--mwb-line)" stroke-dasharray="3 2" stroke-width=".8"/><g stroke="var(--mwb-scaf)">`;
    for(let x=X0-6;x<=X1+6;x+=34)s+=`<path d="M${x} ${P}V${ny-6}" stroke-width="1.4"/>`;
    for(let y=P-SH/2;y>ny-8;y-=SH/2)s+=`<path d="M${X0-8} ${f(y)}H${X1+8}" stroke-width="2"/>`;
    for(let x=X0-6;x<X1;x+=68)s+=`<path d="M${x} ${P}L${x+34} ${ny-6}" stroke-width=".8" opacity=".7"/>`;
    const cx=X1+28,ct=ny-30;s+=`</g><g stroke="var(--mwb-crane)" stroke-width="1.3" fill="none"><path d="M${cx-4} ${G}V${ct}M${cx+4} ${G}V${ct}"/>`;
    for(let y=G;y>ct+6;y-=10)s+=`<path d="M${cx-4} ${y}L${cx+4} ${y-10}"/>`;
    s+=`<path d="M${cx-74} ${ct}H${cx+18}M${cx-74} ${ct}L${cx} ${ct-12}L${cx+18} ${ct}"/><path d="M${cx-56} ${ct}V${ny+4}" stroke-width=".8"/></g><rect x="${cx-60}" y="${ny+4}" width="8" height="6" fill="var(--mwb-scaf)"/><rect x="${cx+10}" y="${ct}" width="10" height="7" fill="var(--mwb-crane)"/>`;}
  /* the queue at the door, as long as the crowds */
  const pal=['#9A3F4A','#3E6E8E','#B8862B','#4F7A4A','#6B5B95','#C0703A'];
  for(let i=0;i<q;i++){const x=170+i*10,y=G+16;s+=`<circle cx="${x}" cy="${y-9}" r="2.6" fill="var(--mwb-skin)"/><path d="M${x-3.5} ${y}v-4a3.5 3.5 0 0 1 7 0v4z" fill="${pal[i%pal.length]}"/>`;}
  return s+'</svg>';
}

/* ── the halls upstairs ── */
MU_HALLS.splice(MU_HALLS.length-1,0,['gallery','Display cases'],['natural','Natural History'],['treasury','Treasury'],['flags','Flags'],['exhibit','Exhibitions'],['loans','Loans']);
Object.assign(MU_NO,{gallery:'IX',natural:'X',treasury:'XI',flags:'XII',exhibit:'XIII',loans:'XIV'});
Object.assign(MU_HALL_NM,{gallery:'The Display Gallery',natural:'The Hall of Natural History',treasury:'The Treasury',flags:'The Gallery of Flags',exhibit:'The Exhibition Hall',loans:'The Loans Gallery'});
Object.assign(MU_WALL,{gallery:'The cases the curator fills: what is on show draws the crowds.',natural:'Bones, stones and everything the diggers brought home.',treasury:'Money, medals and the things a nation keeps behind glass.',flags:'Every flag the nation has flown, from the first.',exhibit:'This month’s travelling exhibition, on its tour of every region.',loans:'Lent and borrowed: artefacts on their travels.'});
function mwLocked(n,h){const need=MW_UP[h];return need&&mwOf(n).fl<need?need:0;}
function mwLockedHTML(h,need,vis){
  const x=muTarget(),n=x&&x.n,m=n?mwOf(n):{fl:1,b:null},now=Date.now(),busy=!!(m.b&&m.b.f===need);
  const rooms=MU_HALLS.map(([k])=>k).filter(k=>MW_UP[k]===need).map(k=>`<li${k===h?' class="on"':''}><span class="mw-site-no">${MU_NO[k]||''}</span>${esc(MU_HALL_NM[k])}</li>`).join('')+'<li><span class="mw-site-no">+4</span>Four more display cases</li>'+(need===3?'<li><span class="mw-site-no">◠</span>The dome</li>':'');
  let act='';
  if(vis||!n)act='<p class="hint">This museum has not built that floor.</p>';
  else if(m.b)act=busy?mwBuildLine(m.b,now):`<p class="hint">${esc(MW_FLOORS[m.b.f].nm)} is going up first; ${esc(MW_FLOOR_NM[need].toLowerCase())} comes after it.</p>`;
  else if(need===m.fl+1){const F=MW_FLOORS[need],pop=popNow(n,now),short=lacking(F.cost,stockNow(n,now));
    act=`<p class="hint">Needs a nation of ${fmtPopShort(F.need)} people${pop<F.need?` (${esc(n.name)} has ${esc(fmtPop(pop))})`:''}. Costs ${esc(costText(F.cost))} and takes ${mwFloorH(F.fl)} hours.</p><div class="row"><button class="btn" data-act="mw-build"${pop<F.need||short.length?' disabled':''}>Build ${esc(F.nm.replace(/^The /,'the '))}</button><button class="btn ghost" data-act="mu-hall" data-h="entrance">The Entrance Hall</button></div>`;}
  else act=`<p class="hint">${esc(MW_FLOOR_NM[m.fl+1])} comes first.</p><div class="row"><button class="btn ghost" data-act="mu-hall" data-h="entrance">The Entrance Hall</button></div>`;
  return `<section class="mw-site"><div class="mw-site-art">${mwSiteSVG(h,need,busy)}</div><div class="mw-site-b"><p class="eyebrow">${busy?'The builders are at work':'Behind the hoarding'}</p><h2 class="h2">${esc(MW_FLOOR_NM[need])} is not built yet</h2><p>${esc(MU_HALL_NM[h])} opens on the ${esc(MW_FLOOR_NM[need].toLowerCase())}, with:</p><ul class="mw-site-l">${rooms}</ul>${act}</div></section>`;
}
const artTile=(n,id,extra)=>{const a=COL_BY_ID[id];return `<li class="mw-art r-${a.r}"><span class="mw-art-g">${colGlyph(a,false,34)}</span><span class="mw-art-t"><b>${esc(colName(a,n))}</b><span class="hint">${esc(COL_RAR[a.r][0])}${mwWorn(n,id)?' · worn':''}</span></span>${extra||''}</li>`;};
function mwGallery(x,now,vis){
  const n=x.n,m=mwOf(n),own=colOwned(n),show=mwOnShow(n),slots=mwSlots(n),lent=mwLentIds(n);
  const cases=Array.from({length:slots},(_,i)=>show[i]?artTile(n,show[i],vis?'':`<button class="btn ghost small" data-act="mw-show" data-id="${esc(show[i])}">Take off show</button>`):`<li class="mw-art mw-empty"><span class="hint">An empty case</span></li>`).join('');
  const rest=vis?'':Object.keys(own).filter(id=>COL_BY_ID[id]&&!show.includes(id)).sort((a,b)=>MW_RAR_PT[COL_BY_ID[b].r]-MW_RAR_PT[COL_BY_ID[a].r]).slice(0,60);
  return `${muFigs([['Cases filled',`${show.length} of ${slots}`],['Display points',String(mwPoints(n,x.id,now))],['Visitors',`about ${fmt0(mwVisitors(n,x.id,now))} a year`]])}
  <section class="section mu-sec"><h2 class="h2">On show</h2><ul class="mw-arts">${cases}</ul><p class="hint">Each case counts by its artefact’s rarity: common 1, uncommon 2, rare 3, legendary 5; a worn one half. Display points bring visitors.</p></section>
  ${vis?'':`<section class="section mu-sec"><h2 class="h2">In the stores</h2>${rest.length?`<ul class="mw-arts">${rest.map(id=>artTile(n,id,lent.has(id)?'<span class="chip">On loan</span>':`<button class="btn ghost small" data-act="mw-show" data-id="${esc(id)}"${show.length>=slots?' disabled':''}>Put on show</button>`)).join('')}</ul>`:'<p class="hint">The stores are empty. Artefacts come from playing: edicts, milestones, digs and more.</p>'}</section>`}`;
}
function mwNatural(x,now,vis){
  const n=x.n,own=colOwned(n),dug=Object.keys(own).filter(id=>COL_BY_ID[id]&&DIG_SETS.includes(COL_BY_ID[id].set));
  const R=Object.entries(mwOf(n).rs).filter(([,t])=>t>now);
  return `${muFigs([['Finds from digs',String(dug.length)],['Worn',String(dug.filter(id=>mwWorn(n,id)).length)],['At the conservators',String(R.length)]])}
  ${mwSkeletonHTML(n,dug)}
  ${dug.length?`<ul class="mw-arts mw-shelf">${dug.map(id=>{const w=mwWorn(n,id),r=mwRestoring(n,id),R2=mwRestoreCost(id);
    return artTile(n,id,vis?'':r?`<span class="chip">Back in ${esc(fmtDur(mwOf(n).rs[id]-now))}</span>`:w?`<button class="btn ghost small" data-act="mw-restore" data-id="${esc(id)}" title="${esc(costText(R2.cost))} · ${R2.h} hours">Restore (${esc(costText(R2.cost))})</button>`:'<span class="chip up">Restored</span>');}).join('')}</ul>
    <p class="hint">One find in three comes out of the ground worn, and counts half in a display case until the conservators restore it.</p>`:muEmpty('No finds yet',vis?'':'Send diggers out from the Field digs office.',{go:vis?null:[]})}`;
}
function mwTreasury(x,now,vis){
  const n=x.n,med=(n.games&&n.games.med)||{g:0,s:0,b:0},own=colOwned(n),coins=Object.keys(own).filter(id=>COL_BY_ID[id]&&mwTreasuryKind(COL_BY_ID[id]));
  return `${muFigs([['Currency',esc(cap1(n.currency||'crown'))],['Medals',`${med.g} gold, ${med.s} silver, ${med.b} bronze`],['Coins, seals and crowns',String(coins.length)]])}
  <section class="section mu-sec"><h2 class="h2">Medals of the Games</h2>${mwMedalsHTML(med)}</section>
  ${mwTrayHTML(n,own)}
  ${coins.length?`<section class="section mu-sec"><h2 class="h2">In the strongroom</h2><ul class="mw-arts">${coins.map(id=>artTile(n,id)).join('')}</ul></section>`:''}`;
}
function mwFlags(x,now,vis){
  const n=x.n,fh=mwOf(n).fh.slice().reverse();let flags=[];for(const j of fh){try{flags.push(JSON.parse(j));}catch(e){}}
  if(!flags.length&&n.flag)flags=[n.flag];
  return `<ul class="mw-flags">${flags.map((f,i)=>`<li><span class="mw-flag">${flagSVG(f,'')}</span><span class="hint">${i===0?'Flying today':`Flown before`}</span></li>`).join('')}</ul><p class="hint">The gallery hangs a new flag whenever ${esc(n.name)} changes its design, up to twelve.</p>`;
}
function mwExhibitHall(x,now,vis){
  const n=x.n,X=mwExhibitItems(n,x.id,now),done=mwOf(n).ex.includes(X.E.key),endD=new Date(Date.UTC(new Date(now).getUTCFullYear(),new Date(now).getUTCMonth()+1,1));
  return `<section class="mw-ex"><p class="eyebrow">On tour until ${esc(endD.toLocaleDateString('en-GB',{day:'numeric',month:'long'}))}</p><h2 class="h2">${esc(X.E.n)}</h2><p>${esc(X.E.d)}</p>
    <p class="hint">${done?'This museum has staged it.':`Stage it with three matching artefacts, your own or on loan to you: ${X.all.length} of 3 so far.`}</p>
    ${X.all.length?`<ul class="mw-arts">${X.all.slice(0,9).map(id=>artTile(n,id,X.bor.includes(id)&&!X.own.includes(id)?'<span class="chip">On loan</span>':'')).join('')}</ul>`:''}
    ${!vis&&!done?`<div class="row"><button class="btn" data-act="mw-exhibit"${X.all.length<3?' disabled':''}>Stage the exhibition</button></div>`:''}
    <p class="hint">Staging one adds 1 culture and 1 tourism. ${mwOf(n).ex.length} staged so far${!vis?'; three earn the title “the Curated”':''}.</p></section>`;
}
function mwLoans(x,now,vis){
  const n=x.n,m=mwOf(n),bor=mwBorrowed(x.id,now),own=colOwned(n),others=allNations().filter(y=>!y.npc&&y.id!==x.id);
  const out=m.lo.map(l=>`<li>${artTile(n,l.id,`<span class="hint">to ${nationLink(l.to,(findNation(l.to)||{n:{name:'a nation'}}).n.name,false)}, home in ${esc(fmtDur(l.t1-now))}</span>`)}</li>`).join('');
  const lendable=vis?[]:Object.keys(own).filter(id=>COL_BY_ID[id]&&!mwLentIds(n).has(id)).sort((a,b)=>MW_RAR_PT[COL_BY_ID[b].r]-MW_RAR_PT[COL_BY_ID[a].r]).slice(0,24);
  return `${muFigs([['Lent out',`${m.lo.length} of 2`],['Borrowed',String(bor.length)],['Loans made',String(tallyOf(n,'mw:lend'))]])}
  <section class="section mu-sec"><h2 class="h2">Borrowed</h2>${bor.length?`<ul class="mw-arts">${bor.map(b=>artTile(b.fromN,b.id,`<span class="hint">from ${nationLink(b.from,b.fromN.name,false)}, until ${esc(new Date(b.t1).toLocaleDateString('en-GB',{day:'numeric',month:'short'}))}</span>`)).join('')}</ul>`:'<p class="hint">Nothing on loan here. When another museum lends one, it hangs here for a week and counts in the cases.</p>'}</section>
  <section class="section mu-sec"><h2 class="h2">Lent out</h2>${out?`<ul class="mw-arts">${out}</ul>`:'<p class="hint">Nothing out on loan.</p>'}
  ${!vis&&m.lo.length<2&&others.length&&lendable.length?`<div class="field mw-lend"><label for="mw-lend-to">Lend for a week to</label><select class="input" id="mw-lend-to">${others.map(y=>`<option value="${esc(y.id)}">${esc(y.n.name)}</option>`).join('')}</select></div>
    <ul class="mw-arts">${lendable.map(id=>artTile(n,id,`<button class="btn ghost small" data-act="mw-lend" data-id="${esc(id)}">Lend</button>`)).join('')}</ul><p class="hint">A loan adds the artefact to the other museum’s cases for a week; when it comes home your culture rises a little.</p>`:''}</section>`;
}

/* ── the entrance gains the building, the floors, the takings, the curator and the region's museum of the year ── */
function mwEntranceExtra(x,now,vis){
  const n=x.n,m=mwOf(n),F=MW_FLOORS[m.fl+1],R=mwRanking(),pos=R.findIndex(r=>r.id===x.id),T=vis?null:mwTakings(n,x.id,now);
  const floorBox=vis?'':m.b?mwBuildLine(m.b,now):F?`<p>${esc(F.nm)}: ${F.fl===2?'four more display cases and the Display Gallery, Natural History, the Treasury and the Gallery of Flags':'four more cases, a dome, the Exhibition Hall and the Loans Gallery'}.</p>
      <p class="hint">Needs a nation of ${fmtPopShort(F.need)} people${popNow(n,now)<F.need?` (${esc(n.name)} has ${esc(fmtPop(popNow(n,now)))})`:''}. Costs ${esc(costText(F.cost))} and takes ${mwFloorH(F.fl)} hours.</p>
      <div class="row"><button class="btn" data-act="mw-build"${popNow(n,now)<F.need||lacking(F.cost,stockNow(n,now)).length?' disabled':''}>Build ${esc(F.nm.replace(/^The /,'the '))}</button></div>`:'<p>All three floors and the dome are built.</p>';
  const cu=m.cu?`<p><b>${esc(m.cu.nm)}</b>, ${esc(MW_CU[m.cu.k].nm.toLowerCase())}: ${esc(MW_CU[m.cu.k].d)}</p>`:'<p class="hint">No curator yet: the Minister of Culture keeps the keys.</p>';
  const hire=vis?'':`<div class="row mw-cu">${Object.entries(MW_CU).map(([k,c])=>`<button class="btn ghost small${m.cu&&m.cu.k===k?' on':''}" data-act="mw-hire" data-k="${k}" title="${esc(c.d)}"${m.cu&&m.cu.k===k?' aria-pressed="true"':''}>${esc(c.nm)}</button>`).join('')}</div><p class="hint">A curator costs 40 goods and signs on for at least a week.</p>`;
  const tk=vis?'':`<div class="row mw-tk" role="group" aria-label="Admission">${MW_TK.map(([l],i)=>`<button class="btn ghost small${m.tk===i?' on':''}" data-act="mw-tk" data-k="${i}" aria-pressed="${m.tk===i}">${esc(l)}</button>`).join('')}</div>
    <p class="mw-price"><b>${esc(MW_TK[m.tk][0])}</b>: ${MW_TK[m.tk][1]?`${MW_TK[m.tk][1]} goods per million visitors`:'no charge at the door'}. About <b>${T.goods} goods</b> a day from ${fmt0(mwVisitors(n,x.id,now))} visitors a year${T.shop?` (gift shop ${T.shop*2})`:''}${MW_TK[m.tk][2]?`, −${MW_TK[m.tk][2]} happiness`:''}.</p>
    <p class="hint">Dearer tickets bring in more but keep some visitors away, and grumbling costs a little happiness at each collection. The gift shop sells replicas of the rare and legendary things on show.</p>
    <div class="row"><button class="btn" data-act="mw-collect"${mwCanCollect(n,now)?'':' disabled'}>${mwCanCollect(n,now)?`Collect today’s takings (${T.goods} goods)`:'Takings collected today'}</button></div>`;
  const side=`<div class="mw-side">${mwBuildingSVG(n,x.id,now)}${vis?'':c3Strip(n,now,{compact:true,h:'Your stockpile',need:F&&!m.b?F.cost:null})}${muFigs([['Visitors a year',fmt0(mwVisitors(n,x.id,now))],['Display cases',`${mwOnShow(n).length} of ${mwSlots(n)}`],['Ranking',pos<0?'—':`${ordinal(pos+1)} of ${R.length}`]].concat(vis?[]:[['Takings',mwCanCollect(n,now)?`${T.goods} goods waiting`:'Collected today']]))}</div>`;
  return `<div class="mw-top">${side}
    <div class="mw-boxes">
      <section class="wd-box"><h2 class="h2">The building</h2><p>${MW_FLOOR_NM[m.fl]}${m.fl>1?` and ${m.fl-1} floor${m.fl>2?'s':''} above`:' only'}. ${mwSlots(n)} display cases.</p>${floorBox}</section>
      <section class="wd-box"><h2 class="h2">Curator</h2>${cu}${hire}</section>
      ${vis?'':`<section class="wd-box"><h2 class="h2">Admission and the gift shop</h2>${tk}</section>`}
      <section class="wd-box"><h2 class="h2">Museum of the Year</h2>${R.length?`<ol class="mw-rank">${R.slice(0,5).map((r,i)=>`<li${r.id===x.id?' class="me"':''}><span>${nationLink(r.id,r.n.name,r.me)}</span><span class="num">${r.s}</span></li>`).join('')}</ol>${pos>4?`<p class="hint">${esc(n.name)} is ${ordinal(pos+1)} of ${R.length}.</p>`:''}<p class="hint">Collection, sets, floors, cases, crowds and exhibitions count. The leading museum’s nation may style itself “Patron of the Arts”.</p>`:'<p class="hint">No museums ranked yet.</p>'}</section>
    </div></div>`;
}
/* the floor plan is the eye-catcher: it leads, then the wall, the building and the takings */
muEntrance=(f=>function(x,now,vis){const h=f.apply(this,arguments),i=h.indexOf('<section class="section mu-sec">');return i<0?mwEntranceExtra(x,now,vis)+h:h.slice(0,i)+mwEntranceExtra(x,now,vis)+h.slice(i);})(muEntrance);
/* the floor plan: a floor switcher, and the rooms of the floors above */
muPlan=(f=>function(x,now){
  const n=x.n,m=mwOf(n),fl=clamp(S.mwFloor||1,1,3),tabs=`<div class="mw-fltabs" role="group" aria-label="Floors">${[1,2,3].map(i=>`<button class="stab${i===fl?' on':''}" data-act="mw-floor" data-f="${i}"${i>m.fl?' data-locked="1"':''}>${MW_FLOOR_NM[i]}${i>m.fl?' (not built)':''}</button>`).join('')}</div>`;
  if(fl===1)return `<div class="mw-planw">${tabs}${f.apply(this,arguments)}</div>`;
  const rooms=Object.entries(MW_UP).filter(([,v])=>v===fl).map(([h])=>h);
  return `<div class="mw-planw">${tabs}<section class="mu-plan mw-plan" aria-label="${MW_FLOOR_NM[fl]}"><div class="mu-fp mw-fp">${rooms.map((h,i)=>`<button class="mu-rm" data-act="mu-hall" data-h="${h}"${m.fl<fl?' disabled':''}><span class="mu-rm-no">${MU_NO[h]}</span><span class="mu-rm-n">${esc(MU_HALL_NM[h])}</span></button>`).join('')}</div>
    <p class="mu-fp-key"><span>${m.fl<fl?`${MW_FLOOR_NM[fl]} is not built yet.`:'Choose a room to enter it.'}</span></p></section></div>`;
})(muPlan);
/* the new halls in the museum's own switch */
museumView=(f=>function(now){
  const h=S.muHall;
  if(!MW_UP[h])return f.apply(this,arguments);
  const x=muTarget();if(!x)return f.apply(this,arguments);
  const vis=!!(S.museumFor&&S.museumFor!==myId()),need=mwLocked(x.n,h);
  const html=f.apply(this,arguments);
  let body='';try{body=need?mwLockedHTML(h,need,vis):({gallery:mwGallery,natural:mwNatural,treasury:mwTreasury,flags:mwFlags,exhibit:mwExhibitHall,loans:mwLoans})[h](x,now,vis);}catch(e){body=muEmpty('This hall is closed for cleaning',esc(e.message));}
  return html.replace(/(<div class="mu-hall" data-hall="[a-z]+">(?:<p class="mu-wall">[\s\S]*?<\/p>)?)[\s\S]*?(<\/div>\s*<nav class="mu-walk")/,(m0,a,b)=>a+body+b);
})(museumView);

/* ───────── the museum, drawn (23 November 2026) ─────────
   Every hall opens under a banner of its own (a skylight, an arcade of arches with four pieces of the hall's kind on
   plinths under spotlights, a doorway on to the next hall) and its wall panel: the room's numeral, its name and its
   words. The building's front grows a floor at a time (a portico, wings, a balustrade, then the dome and the flag in the
   nation's colours), with scaffolding and a crane while a floor goes up. A hall on a floor not yet built is shown
   behind its hoarding, under scaffolding, with what the floor will hold and the way to build it. Natural History mounts
   a great skeleton a bone at a time as the digs bring finds home, its finds on shelves under glass; the Treasury lays
   its coins, seals, medals and crowns in a velvet tray, beside the Games' medals. The Collection can hang salon-style
   on a gallery wall, its frames by rarity (S.colView, kept on this device). Every colour is a theme token, so the
   dark theme gets a museum at night. */
const MU_BAN={founding:[150,['scroll','flag','seal','quill']],growth:[95,['house','wheat','tower','acorn']],laws:[215,['gavel','book','seal','scroll']],
  land:[120,['map','dividers','spade','flower']],explore:[195,['compass','globe','anchor','periscope']],arms:[10,['soldier','letter','medal','wall']],
  games:[45,['medal','kettlebell','goblet','bugle']],leaders:[275,['statuette','crown','sceptre','chair']],digs:[30,['spade','fossil','crystal','jar']],
  gallery:[170,['case','poster','statuette','lamp']],natural:[100,['fossil','specimen','shell','animal']],treasury:[42,['coin','ingot','crown','purse']],
  flags:[0,['flag','sign','badge','flag']],exhibit:[320,['ticket','poster','model','camera']],loans:[230,['case','letter','key','card']],
  xmas:[355,['candle','bell','orb','sock']],collection:[165,['orrery','tiara','clock','goblet']]};
const MU_BAN_C=['#B8862B','#3E6E8E','#9A3F4A','#4F7A4A'];
const muBanOf=h=>MU_BAN[h]||[160,['coin','scroll','medal','book']];
const mu1=v=>(Math.round(v*10)/10).toString();
/* the banner: 960 by 150, cut to the width of the page (the doorway stays in the middle) */
function muBanner(h){
  const B=muBanOf(h),W=960,bw=W/7,sp=84,rx=(bw-16)/2,ry=30;
  let s=`<svg viewBox="0 0 ${W} 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="mubSpot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mub-light)" stop-opacity=".7"/><stop offset="1" stop-color="var(--mub-light)" stop-opacity="0"/></linearGradient><radialGradient id="mubDoor" cx=".5" cy=".8" r=".75"><stop offset="0" stop-color="var(--mub-light)" stop-opacity=".95"/><stop offset="1" stop-color="var(--mub-niche)"/></radialGradient></defs>`;
  s+=`<rect width="${W}" height="150" fill="var(--mub-wall)"/><rect width="${W}" height="26" fill="var(--mub-glass)"/>`;
  for(let x=0;x<=W;x+=40)s+=`<path d="M${x} 0v26" stroke="var(--mub-line)" stroke-width="1.2" opacity=".4"/>`;
  s+=`<path d="M0 13H${W}" stroke="var(--mub-line)" stroke-width="1" opacity=".3"/><rect y="26" width="${W}" height="7" fill="var(--mub-stone-d)"/><rect y="33" width="${W}" height="4" fill="var(--mub-stone)"/>`;
  for(let x=4;x<W;x+=14)s+=`<rect x="${x}" y="37" width="7" height="4" fill="var(--mub-stone-d)"/>`;
  for(let i=0;i<7;i++){const x0=i*bw,cx=x0+bw/2,a=x0+8,b=x0+bw-8;
    s+=`<path d="M${mu1(a)} 128V${sp}A${mu1(rx)} ${ry} 0 0 1 ${mu1(b)} ${sp}V128Z" fill="${i===3?'url(#mubDoor)':'var(--mub-niche)'}"/><path d="M${mu1(cx-6)} ${sp-ry-1}h12l-2 9h-8z" fill="var(--mub-stone)"/>`;
    if(i===0||i===6)s+=`<rect x="${mu1(cx-34)}" y="64" width="68" height="44" fill="var(--mub-paint)" stroke="var(--mub-gilt)" stroke-width="4"/><path d="M${mu1(cx-30)} 104l16-16 10 8 14-14 20 22z" fill="var(--mub-acc)" opacity=".55"/><circle cx="${mu1(cx+16)}" cy="78" r="5" fill="var(--mub-gilt)" opacity=".8"/>`;
    else if(i!==3){const j=i<3?i-1:i-2,g=B[1][j]||'coin';
      s+=`<path d="M${mu1(cx-7)} 41h14l30 87h-74z" fill="url(#mubSpot)"/><rect x="${mu1(cx-26)}" y="110" width="52" height="18" fill="var(--mub-stone)"/><rect x="${mu1(cx-30)}" y="105" width="60" height="5" fill="var(--mub-stone-d)"/>`;
      s+=`<g transform="translate(${mu1(cx-25)} 55)">${colGlyph({id:'_mub-'+g+j,g,c:MU_BAN_C[j]},false,50)}</g>`;}}
  for(let i=0;i<=7;i++){const x=i*bw;
    s+=`<rect x="${mu1(x-11)}" y="44" width="22" height="7" fill="var(--mub-stone)"/><rect x="${mu1(x-7)}" y="51" width="14" height="72" fill="var(--mub-stone)"/><path d="M${mu1(x-3)} 53v68M${mu1(x+3)} 53v68" stroke="var(--mub-stone-d)" stroke-width="1.4"/><rect x="${mu1(x-11)}" y="122" width="22" height="6" fill="var(--mub-stone-d)"/>`;}
  s+=`<rect y="128" width="${W}" height="22" fill="var(--mub-floor)"/><path d="M0 139H${W}" stroke="var(--mub-line)" stroke-width="1" opacity=".2"/>`;
  for(let x=0;x<W+40;x+=40)s+=`<path d="M${x} 128l-14 22" stroke="var(--mub-line)" stroke-width="1" opacity=".22"/>`;
  return s+'</svg>';
}
/* the wall panel (kept a <p class="mu-wall"> with nothing but spans in it: the halls upstairs and the Christmas case
   find it by that) */
function muWallHTML(h){
  const B=muBanOf(h),hue=B[0],no=MU_NO[h],up=typeof MW_UP!=='undefined'&&MW_UP[h]?' · '+MW_FLOOR_NM[MW_UP[h]]:'';
  const num=no?esc(no):colGlyph({id:'_mubi-'+h,g:B[1][0],c:MU_BAN_C[0]},false,40);
  return `<p class="mu-wall"><span class="mu-ban" style="--mub-h:${hue}">${muBanner(h)}</span><span class="mu-wall-pn" style="--mub-h:${hue}"><span class="mu-wall-num" aria-hidden="true">${num}</span><span class="mu-wall-no">${esc(muRoom(h))}${esc(up)}</span><span class="mu-wall-h">${esc(MU_HALL_NM[h]||'')}</span><span class="mu-wall-t">${MU_WALL[h]||''}</span></span></p>`;
}

/* ── a floor not yet built: the hall behind its hoarding ── */
function mwSiteSVG(h,need,busy){
  const W=640,H=230;
  let s=`<svg class="mw-site-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(MU_HALL_NM[h]||'The hall')} behind a hoarding, under scaffolding${busy?', with the builders at work':''}">`;
  s+=`<rect width="${W}" height="${H}" fill="var(--mws-wall)"/>`;
  for(const [x,y,w,hh] of [[70,40,90,50],[300,22,120,40],[480,96,100,60],[214,124,64,40]])s+=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="var(--mws-plaster)" opacity=".75"/>`;
  s+=`<rect y="196" width="${W}" height="34" fill="var(--mws-floor)"/>`;for(let x=0;x<W;x+=46)s+=`<path d="M${x} 196v34" stroke="var(--mws-line)" stroke-width=".8" opacity=".35"/>`;
  s+='<g stroke="var(--mws-pole)" stroke-width="3" stroke-linecap="round">';for(const x of [36,116,196,444,524,604])s+=`<path d="M${x} 16V196"/>`;s+='</g>';
  s+='<g stroke="var(--mws-pole)" stroke-width="1.5" opacity=".8">';for(const [a,b] of [[36,116],[116,196],[444,524],[524,604]])s+=`<path d="M${a} 196L${b} 108M${a} 108L${b} 30"/>`;s+='</g>';
  for(const [a,b] of [[30,202],[438,610]])for(const y of [30,108])s+=`<rect x="${a}" y="${y-6}" width="${b-a}" height="7" fill="var(--mws-plank)" stroke="var(--mws-line)" stroke-width=".6"/>`;
  s+=`<path d="M214 196L186 104M232 196L204 104" stroke="var(--mws-plank)" stroke-width="3"/>`;
  for(let k=0;k<8;k++){const t=(k+.5)/8,y=196-92*t;s+=`<path d="M${mu1(214-28*t)} ${mu1(y)}H${mu1(232-28*t)}" stroke="var(--mws-plank)" stroke-width="2"/>`;}
  s+=`<path d="M272 0V34M368 0V34" stroke="var(--mws-line)" stroke-width="1.2"/><rect x="250" y="34" width="140" height="74" rx="3" fill="var(--mws-sign)" stroke="var(--mws-line)" stroke-width="1.2"/><rect x="256" y="40" width="128" height="62" rx="2" fill="none" stroke="var(--mws-line)" stroke-width=".6" opacity=".5"/>`;
  s+=`<text x="320" y="58" text-anchor="middle" class="mws-t1">${MU_NO[h]?'HALL '+esc(MU_NO[h]):'COMING SOON'}</text><text x="320" y="81" text-anchor="middle" class="mws-t2">Opening soon</text><text x="320" y="97" text-anchor="middle" class="mws-t3">${esc(String(MW_FLOOR_NM[need]||'').toUpperCase())}</text>`;
  s+=`<path d="M262 196V152q4-14 18-16h80q14 2 18 16v44z" fill="var(--mws-sheet)" stroke="var(--mws-line)" stroke-width="1"/><path d="M284 140q-6 26-2 56M320 136q4 30 0 60M354 140q8 24 4 56" stroke="var(--mws-line)" stroke-width=".8" opacity=".4" fill="none"/>`;
  s+=`<rect x="56" y="156" width="58" height="40" fill="var(--mws-crate)" stroke="var(--mws-line)" stroke-width="1"/><rect x="70" y="124" width="40" height="32" fill="var(--mws-crate)" stroke="var(--mws-line)" stroke-width="1"/><path d="M56 156l58 40M114 156l-58 40M70 124l40 32M110 124l-40 32" stroke="var(--mws-line)" stroke-width=".7" opacity=".4"/><text x="85" y="181" text-anchor="middle" class="mws-t4">FRAGILE</text>`;
  s+=`<path d="M470 196v-22h26v22z" fill="var(--mws-pot)" stroke="var(--mws-line)" stroke-width=".8"/><ellipse cx="483" cy="174" rx="13" ry="3" fill="var(--mws-paint)"/><path d="M502 194l24-28" stroke="var(--mws-plank)" stroke-width="3" stroke-linecap="round"/>`;
  if(busy){for(const [x,y,c] of [[156,102,'#3E6E8E'],[566,102,'#9A3F4A']])s+=`<circle cx="${x}" cy="${y-26}" r="6" fill="var(--mwb-skin)"/><path d="M${x-8} ${y-28}a8 7 0 0 1 16 0z" fill="#E8B923" stroke="var(--mws-line)" stroke-width=".6"/><path d="M${x-8} ${y}v-13a8 8 0 0 1 16 0v13z" fill="${c}"/>`;
    s+=`<path d="M420 0v46" stroke="var(--mws-line)" stroke-width="1"/><path d="M408 46h24l-4 9h-16z" fill="var(--mws-line)"/><ellipse cx="420" cy="62" rx="20" ry="6" fill="var(--mwb-lamp)" opacity=".75"/>`;}
  return s+'</svg>';
}

/* ── Natural History: the great skeleton, a bone for so many finds ── */
const MW_SK=(()=>{
  const parts=[],P=(a,b,t)=>a+(b-a)*t,q=(p0,p1,p2,t)=>[(1-t)*(1-t)*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0],(1-t)*(1-t)*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]];
  const add=(k,el)=>{parts.push({k,el});return parts.length-1;};
  const bone=(a,b,w)=>`<path d="M${mu1(a[0])} ${mu1(a[1])}L${mu1(b[0])} ${mu1(b[1])}" stroke="$E" stroke-width="${w+2}" stroke-linecap="round"$D/><path d="M${mu1(a[0])} ${mu1(a[1])}L${mu1(b[0])} ${mu1(b[1])}" stroke="$S" stroke-width="${w}" stroke-linecap="round"$D/><circle cx="${mu1(b[0])}" cy="${mu1(b[1])}" r="${mu1(w*.62)}" fill="$F" stroke="$E" stroke-width="1"$D/>`;
  const leg=(pts,w)=>pts.slice(1).map((b,i)=>add('leg',i===pts.length-2?`<path d="M${pts[i][0]} ${pts[i][1]}q8 4 22 2l2 4q-14 4-26 0z" fill="$F" stroke="$E" stroke-width="1"$D/>`:bone(pts[i],b,w)));
  /* the spine's curve: tail, back, neck */
  const tailC=[[248,128],[150,134],[44,200]],neckC=[[392,116],[476,104],[546,54]];
  const back=[];for(let i=0;i<6;i++){const t=i/5;back.push([P(256,384,t),124-Math.sin(t*Math.PI)*16]);}
  const hind=leg([[244,134],[232,178],[244,222],[248,230]],11),pelvis=add('hip',`<ellipse cx="246" cy="128" rx="19" ry="12" transform="rotate(-14 246 128)" fill="$F" stroke="$E" stroke-width="1.2"$D/><circle cx="244" cy="132" r="4" fill="$B"/>`);
  const front=leg([[396,128],[388,178],[398,222],[402,230]],9),scap=add('shoulder',`<ellipse cx="394" cy="120" rx="10" ry="17" transform="rotate(18 394 120)" fill="$F" stroke="$E" stroke-width="1.2"$D/>`);
  const tail=[];for(let i=0;i<9;i++){const t=(i+.6)/9.6,[x,y]=q(...tailC,t);tail.push(add('tail',`<ellipse cx="${mu1(x)}" cy="${mu1(y)}" rx="${mu1(P(9,3,t))}" ry="${mu1(P(6,2.4,t))}" fill="$F" stroke="$E" stroke-width="1"$D/>`));}
  const ribs=back.map(([x,y],i)=>{const L=34+Math.sin((i+.5)/6*Math.PI)*22;return add('rib',`<path d="M${mu1(x)} ${mu1(y+5)}q-16 ${mu1(L*.45)} -5 ${mu1(L)}" fill="none" stroke="$E" stroke-width="7" stroke-linecap="round"$D/><path d="M${mu1(x)} ${mu1(y+5)}q-16 ${mu1(L*.45)} -5 ${mu1(L)}" fill="none" stroke="$S" stroke-width="5" stroke-linecap="round"$D/>`);});
  const spine=back.map(([x,y])=>add('back',`<path d="M${mu1(x-2)} ${mu1(y-5)}l3-12h4l-1 12z" fill="$F" stroke="$E" stroke-width="1"$D/><rect x="${mu1(x-11)}" y="${mu1(y-7)}" width="22" height="14" rx="6" fill="$F" stroke="$E" stroke-width="1"$D/>`));
  const neck=[];for(let i=0;i<7;i++){const t=(i+.5)/7,[x,y]=q(...neckC,t);neck.push(add('neck',`<ellipse cx="${mu1(x)}" cy="${mu1(y)}" rx="${mu1(P(9.5,5.5,t))}" ry="${mu1(P(6.5,4.2,t))}" fill="$F" stroke="$E" stroke-width="1"$D/>`));}
  const skull=add('skull',`<path d="M544 56q0-17 19-20q24-3 33 8q3 6-5 9l-20 3q-5 7-16 6z" fill="$F" stroke="$E" stroke-width="1.2"$D/><path d="M552 62q12 5 30-2" fill="none" stroke="$E" stroke-width="2" stroke-linecap="round"$D/><circle cx="566" cy="45" r="3.2" fill="$B"/>`);
  const arm=[...Array.from({length:13},(_,k)=>q(...tailC,1-k/12)),...back,...Array.from({length:13},(_,k)=>q(...neckC,k/12))];
  return {parts,order:[...hind,pelvis,...front,scap,...spine,...ribs,...tail,...neck,skull],arm:'M'+arm.map(([x,y])=>mu1(x)+' '+mu1(y)).join('L')};
})();
function mwSkeletonSVG(k){
  const on=new Set(MW_SK.order.slice(0,k)),N=MW_SK.parts.length;
  let s=`<svg viewBox="0 0 760 252" role="img" aria-label="The great skeleton: ${k} of ${N} bones mounted"><defs><radialGradient id="mwnLight" cx=".5" cy="0" r=".7"><stop offset="0" stop-color="var(--mwn-light)" stop-opacity=".5"/><stop offset="1" stop-color="var(--mwn-light)" stop-opacity="0"/></radialGradient></defs>`;
  s+=`<rect width="760" height="252" fill="var(--mwn-bg)"/><rect y="232" width="760" height="20" fill="var(--mwn-floor)"/><rect width="760" height="232" fill="url(#mwnLight)"/><g transform="translate(60 0)">`;
  s+=`<path d="M276 232V128M366 232V122M496 232V92" stroke="var(--mwn-rod)" stroke-width="2"/><rect x="96" y="230" width="448" height="12" fill="var(--mwn-plinth)"/><rect x="292" y="233" width="56" height="6" fill="var(--mw-brass)"/><path d="${MW_SK.arm}" fill="none" stroke="var(--mwn-rod)" stroke-width="1.6" opacity=".55"/>`;
  MW_SK.parts.forEach((p,i)=>{const m=on.has(i);s+=p.el.replace(/\$S/g,m?'var(--mwn-bone)':'var(--mwn-ghost)').replace(/\$F/g,m?'var(--mwn-bone)':'none').replace(/\$E/g,m?'var(--mwn-bone-d)':'var(--mwn-ghost)').replace(/\$D/g,m?'':' stroke-dasharray="3 4"').replace(/\$B/g,m?'var(--mwn-bg)':'none');});
  return s+'</g></svg>';
}
function mwSkeletonHTML(n,dug){
  const tot=COL_ITEMS.filter(a=>DIG_SETS.includes(a.set)).length,N=MW_SK.parts.length,k=dug.length?Math.max(1,Math.min(N,Math.round(N*dug.length/Math.max(1,tot)))):0;
  return `<section class="section mu-sec mwn"><div class="mwn-art">${mwSkeletonSVG(k)}</div><p class="mwn-cap"><b>The great skeleton</b>: ${k} of ${N} bones mounted. ${k>=N?'It stands complete, the pride of the hall.':`Every find from the digs adds to it (${dug.length} of ${tot} so far); it stands complete when every dig collection is in.`}</p></section>`;
}

/* ── the Treasury: the Games' medals, and a velvet tray with a place for every coin, seal, medal and crown ── */
const mwTreasuryKind=a=>/coin|note|seal|medal|crown/.test((a.g+' '+a.id).toLowerCase());
function mwMedalsHTML(med){
  const M=[['g','gold','var(--mw-gold)','#2E5E9E','#C9A227'],['s','silver','var(--mw-silver)','#9A3F4A','#E9E4D8'],['b','bronze','var(--mw-bronze)','#4F7A4A','#B8862B']];
  return `<div class="mw-medals">${M.map(([k,l,c,r1,r2])=>`<figure class="mw-md${med[k]?'':' none'}"><svg viewBox="0 0 60 92" width="60" height="92" aria-hidden="true" focusable="false"><path d="M14 0h14l8 40h-14z" fill="${r1}"/><path d="M46 0H32l-8 40h14z" fill="${r2}"/><circle cx="30" cy="62" r="20" fill="${c}" stroke="var(--mwm-line)" stroke-width="1.5"/><circle cx="30" cy="62" r="14" fill="none" stroke="var(--mwm-line)" stroke-width="1" opacity=".5"/><text x="30" y="67" text-anchor="middle" class="mw-md-n">${med[k]||0}</text></svg><figcaption>${med[k]||0} ${l}</figcaption></figure>`).join('')}</div>`;
}
function mwTrayHTML(n,own){
  const all=COL_ITEMS.filter(mwTreasuryKind),got=all.filter(a=>own[a.id]).length;
  const cells=all.map(a=>{if(!own[a.id])return '<span class="mw-rec" aria-hidden="true"></span>';const nm=esc(colName(a,n));
    return `<button type="button" class="mw-rec own r-${a.r}" data-act="col-open" data-id="${a.id}" title="${nm}" aria-label="${nm}, ${COL_RAR[a.r][0].toLowerCase()}">${colGlyph(a,false,40)}</button>`;}).join('');
  return `<section class="section mu-sec"><h2 class="h2">The coin tray</h2><div class="mw-tray" role="group" aria-label="The coin tray: ${got} of ${all.length} places filled">${cells}</div><p class="hint">${got} of ${all.length} places filled. Open a piece for its label.</p></section>`;
}

/* ── the Collection on a gallery wall ── */
const COL_VIEW_KEY='edictum.colView';
function colView(){if(S.colView!=='wall'&&S.colView!=='cases'){let v='';try{v=localStorage.getItem(COL_VIEW_KEY)||'';}catch(e){}S.colView=v==='wall'?'wall':'cases';}return S.colView;}
function colWallHTML(n,own,F){
  const items=COL_ITEMS.filter(a=>own[a.id]&&(!F.rar||a.r===F.rar)&&(!F.set||a.set===F.set));
  if(!items.length)return muEmpty('Nothing to hang yet',F.rar||F.set?'Nothing in the collection matches. Try another filter.':'The gallery wall hangs what is in the collection.');
  const order=items.slice().sort((a,b)=>(hash('gw:'+a.id)%997)-(hash('gw:'+b.id)%997));
  const frames=order.map(a=>{const hh=hash('gw2:'+a.id),sh=a.r==='l'?' gw-2x2':a.r==='r'?(hh%2?' gw-2x1':' gw-1x2'):a.r==='u'&&hh%4===0?' gw-1x2':'',nm=esc(colName(a,n));
    return `<button type="button" class="gw-f gw-${a.r}${sh}" data-act="col-open" data-id="${a.id}" aria-label="${nm}, ${COL_RAR[a.r][0].toLowerCase()}" title="${nm}"><span class="gw-mat">${colGlyph(a,false,64)}</span><span class="gw-plq" aria-hidden="true">${nm}</span></button>`;}).join('');
  return `<section class="gw" aria-label="The gallery wall"><div class="gw-wall">${frames}</div><p class="hint">${items.length} ${items.length===1?'piece':'pieces'} hung salon-style, the legendary ones largest, in gilt.${F.own==='miss'?' Only what is in the collection hangs here.':''}</p></section>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="col-view"]');if(!el)return;S.colView=el.dataset.v==='wall'?'wall':'cases';try{localStorage.setItem(COL_VIEW_KEY,S.colView);}catch(err){}render();});
function colViewSeg(){const v=colView(),b=(k,l)=>`<button class="seg-b${v===k?' on':''}" data-act="col-view" data-v="${k}" aria-pressed="${v===k}">${l}</button>`;return `<div class="seg col-seg col-seg-v" role="group" aria-label="View">${b('cases','Cases')}${b('wall','Gallery wall')}</div>`;}
/* the browser tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.mud={MU_BAN,MW_SK,muBanner,muWallHTML,mwSiteSVG,mwSkeletonSVG,mwTreasuryKind,colView,colWallHTML};}catch(e){}

