/* ───────── deep links (DL): what needs the player opens on the thing itself ─────────
   A notice, a task or a requirement about one thing lands on it, instead of at the top of its page: in view, lit for a
   moment (ca-flash) and focused, with the button to press pulsing (TUT.coach).
   - A building: the city that has it, on its Buildings tab, at the building's row (#bld-<city>-<kind>). With several of
     a kind (or of the kinds a requirement accepts), the one with the highest tier and upgrade, so the one nearest the
     requirement; with none, its plan in the Build tab of the first city that lists it (which says what unlocks it).
   - Upgrade a building: the one whose next upgrade can start now, the highest of those first; take one to gold: the
     highest of all, wherever it is.
   - Start a building, fill a city: a city with idle builders and an empty block, on its Build tab (fill: the fullest).
   - Found a city: the form for it. Link two cities: the capital's roads. Land credits: the map's land office. An offer
     of trade or of peace, explorers back: the place that answers it.
   A link names its landing in data-dl, worked out only when it is clicked (dlPlan). The page's own click then opens the
   view as before (go, nt-go, dd-go: data-v is set to the landing's view first), and UXP.pending carries the rest:
   uxPrepare runs its setup before the page is drawn and uxAfter jumps to its target (uxJump: open folds, scroll, focus).
   Where the thing cannot be found any more, the link opens its page as it always did. */
const DL_DD={build:'blk:any',ugb:'ug:any',xpb:'xpb',city:'cxnew',claim:'land',deal:'sel:trade:#deal-form'};
const DL_TUT={trade:'sel:trade:#deal-form',city2:'cxnew',ug1:'ug:any',ug5:'ug:gold',blk:'blk:full',sprt:'bldk:spaceport',road:'roads',bwsl:'sel:issues:#ws-h'};
const dlId=id=>'#'+(window.CSS&&CSS.escape?CSS.escape(id):String(id).replace(/[^\w-]/g,'\\$&'));
/* the player's own cities that can build now, the capital first, then as founded */
function dlCities(){const T=territory();return cityState(T).all.filter(c=>c.fid===myId()&&cxOk(c,T)).sort((a,b)=>(b.cap?1:0)-(a.cap?1:0));}
/* how far a city's building of kind k has come: -1 none, 0 going up, then 1 + its tier's and upgrades' worth */
function dlRank(ct,k,now){const b=ct.rec&&(ct.rec.b||[]).find(x=>x&&x.k===k);if(!b)return -1;if(!(b.d<=now))return 0;return 1+(cxTier(b,now).t-1)*(CX_UG_MAX+1)+cxUps(b,now);}
/* the best of the player's buildings of these kinds: [city, kind] */
function dlBest(ks){const now=Date.now();let best=null,br=-1;for(const ct of dlCities())for(const k of ks){const r=dlRank(ct,k,now);if(r>br){br=r;best=[ct,k];}}return best;}
function dlAtBld(ct,k,up){const row=dlId('bld-'+ct.id+'-'+k);
  return {view:'cities',setup:()=>{S.cxSel=ct.id;S.cityOpen=null;S.cxTab='b';S.cityMsg='';S.confirmDemo=null;},target:row,coach:up?row+' [data-act="cx-up"]':'',ct,k};}
/* a building's plan in a city's Build tab (as the search's building results open it) */
function dlBuildAt(k){
  const n=S.nation,ct=dlCities().find(c=>BLD_CATS.some(([cat])=>bldCatKeys(cat,n,c).includes(k)));if(!ct)return null;
  return {view:'cities',setup:()=>{S.cxSel=ct.id;S.cityOpen=ct.id;S.cxTab='b';S.cxCat='all';S.cxAfford=false;S.cityMsg='';},target:'#bk-'+k,ct,k,plan:1};
}
function dlBld(ks,up){const b=dlBest(ks);if(b)return dlAtBld(b[0],b[1],up);for(const k of ks){const p=dlBuildAt(k);if(p)return p;}return null;}
/* the building to upgrade next: one that can start now, the highest first (gold: the highest of all, tier I only) */
function dlUgPick(gold){
  const n=S.nation,now=Date.now(),st=stockNow(n,now),c=[];
  for(const ct of dlCities())for(const b of (ct.rec&&ct.rec.b)||[]){
    if(!b||!cxUpgradable(b.k)||!(b.d<=now))continue;const e=cxBldExtras(b),g=cxUps(b,now);
    if(g>=CX_UG_MAX||e.uu&&e.uu.d>now||e.tu&&e.tu.d>now||gold&&cxTier(b,now).t>=2)continue;
    c.push({ct,k:b.k,g,ok:cxUpProblem(n,ct,b.k,st,now)?0:1});}
  c.sort((a,b)=>gold?(b.g-a.g)||(b.ok-a.ok):(b.ok-a.ok)||(b.g-a.g));
  return c[0]||null;
}
/* a city with idle builders and an empty block (full: the one with the fewest empty) */
function dlBlkPick(full){
  const T=territory(),c=[];for(const ct of dlCities()){if(ct.prog.length)continue;const free=blkOf(ct,T).n-blkUsed(ct);if(free>0)c.push({ct,free});}
  if(full)c.sort((a,b)=>a.free-b.free);return c[0]||null;
}
function dlBuildTab(ct){return {view:'cities',setup:()=>{S.cxSel=ct.id;S.cityOpen=ct.id;S.cxTab='b';S.cityMsg='';S.confirmDemo=null;},target:dlId('city-'+ct.id)+' .cat-wrap',ct};}
/* a landing: {view, setup, target, coach}, or null to open the page as before */
function dlPlan(spec){
  const n=S.nation;if(!n||n.npc||OBS||typeof spec!=='string')return null;
  const i=spec.indexOf(':'),kind=i<0?spec:spec.slice(0,i),arg=i<0?'':spec.slice(i+1);
  if(kind==='sel'){const j=arg.indexOf(':');if(j<1)return null;const v=arg.slice(0,j),t=arg.slice(j+1);return t?{view:v,target:t}:null;}
  if(cellOf(n.loc)<0)return null;
  if(kind==='bld'){const j=arg.lastIndexOf(':'),cid=arg.slice(0,j),k=arg.slice(j+1);if(!BUILDINGS[k])return null;
    const ct=dlCities().find(c=>c.id===cid);return ct&&dlRank(ct,k,Date.now())>=0?dlAtBld(ct,k,false):dlBld([k],false);}
  if(kind==='bldk'){const k=arg.split(':')[0];return BUILDINGS[k]?dlBld([k],arg.endsWith(':up')):null;}
  if(kind==='req'){const [ks,ug,wl]=arg.split(':'),K=ks.split(',').filter(k=>BUILDINGS[k]);return K.length?dlBld(K,+ug>0):null;}
  if(kind==='ug'){const p=dlUgPick(arg==='gold');return p?dlAtBld(p.ct,p.k,true):null;}
  if(kind==='blk'){const p=dlBlkPick(arg==='full');return p?dlBuildTab(p.ct):null;}
  if(kind==='xpb'){let ks=[];try{ks=xuNeeds(n);}catch(e){}return ks.length?dlBld(ks,true):null;}
  if(kind==='cxnew')return {view:'cities',setup:()=>{S.cxSel='new';S.cityOpen=null;S.cxTab='b';S.cityMsg='';},target:'#cx-new'};
  if(kind==='roads'){const ct=dlCities()[0];return ct?{view:'cities',setup:()=>{S.cxSel=ct.id;S.cityOpen=null;S.cxTab='def';S.cityMsg='';},target:'#cx-roads',ct}:null;}
  if(kind==='land')return {view:'map',target:'#lc-coach'};
  if(kind==='bldup'){const j=arg.lastIndexOf(':'),cid=arg.slice(0,j),k=arg.slice(j+1);if(!BUILDINGS[k])return null;const ct=dlCities().find(c=>c.id===cid);if(!ct||dlRank(ct,k,Date.now())<1)return dlBld([k],true);
    const P=dlAtBld(ct,k,true),row=P.target;P.coach=['cx-up','el-up','wh-upgrade','tier-pick'].map(a=>row+' [data-act="'+a+'"]').join(',');return P;}
  if(kind==='walls'){const ct=dlCities().find(c=>c.id===arg);if(!ct)return null;const sel=dlId('city-'+ct.id)+' .cx-def';return {view:'cities',setup:()=>{S.cxSel=ct.id;S.cityOpen=null;S.cxTab='def';S.cityMsg='';},target:sel,coach:sel+' [data-act="cx-wall"]',ct};}
  if(kind==='hex'){const c=+arg;if(!Number.isInteger(c)||c<0||c>=MAP.N)return null;return {view:'map',setup:()=>{centerMain(c,NEAR_Z);S.mapCell=c;S.mapSel=null;},target:'[data-map="main"]'};}
  if(kind==='peace'){if(!findNation(arg))return null;const sel=`#dp-p-wars [data-act="peace"][data-id="${arg.replace(/["\\]/g,'')}"]`;return {view:'diplomacy',setup:()=>{AL.tab='wars';},target:sel,coach:sel};}
  return null;
}
/* the landing lit when it is drawn (it may come a moment after the page), for up to three seconds */
function dlLight(P){
  const sel=P.target,v=P.view,t0=Date.now();let k=0;
  const f=()=>{if(S.view!==v||Date.now()-t0>3000)return;let el=null;try{el=document.querySelector(sel);}catch(e){return;}
    if(!el||!el.getClientRects().length){if(++k<25)setTimeout(f,120);return;}el.classList.remove('ca-flash');void el.offsetWidth;el.classList.add('ca-flash');};
  setTimeout(f,60);
  /* the button to press pulses; a pulse left from the link before goes */
  if(P.coach)TUT.coach={c:P.coach,t:Date.now(),dl:1};else if(TUT.coach&&TUT.coach.dl)TUT.coach=null;
}
/* the landing taken over by the page's own navigation */
function dlPend(P){UXP.pending={view:P.view,setup:P.setup,target:P.target};dlLight(P);}
/* the same, for a link of its own (search results, unlock requirements) */
function dlOpen(P){uxOpen(P.view,P.setup,P.target);dlLight(P);}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-dl],[data-act="dd-go"]');if(!el||el.disabled)return;const a=el.dataset.act;
  const spec=el.dataset.dl||(a==='dd-go'?DL_DD[el.dataset.k]||'':'');if(!spec)return;
  let P=null;try{P=dlPlan(spec);}catch(err){P=null;}if(!P)return;
  if(a==='dd-go'){const T=DD_TASKS[el.dataset.k];if(!T||!T.go||T.go[0]!==P.view)return;}
  else if(a==='go'||a==='nt-go')el.dataset.v=P.view;
  else return;
  dlPend(P);
},true);
/* the outfitters' and the bureau's "Needs a University upgraded to green": a button to that University */
function dlReqBtn(n,q){
  let l='Cities';
  try{const b=dlBest(q.k);
    if(b)l=`${q.ug||q.wl?'Upgrade':'Go to'} the ${BUILDINGS[b[1]].n} in ${b[0].nm}`;
    else{const p=q.k.map(k=>dlBuildAt(k)).find(Boolean);if(p)l=`Build ${xuArt(BUILDINGS[p.k].n)}`;}}catch(e){}
  return `<button type="button" class="linkish small" data-act="go" data-v="cities" data-dl="req:${esc(q.k.join(','))}:${q.ug|0}:${q.wl|0}">${esc(l)}</button>`;
}
/* the bell: notices about one place say where it is */
const DL_PIN={land:'land',trade:'sel:trade:.tr-in-h',exp:'sel:explore:#xp-exp-h'};
const DL_EV={mile:'sel:nation:.section > ol.miles',mile0:'sel:nation:.section > ol.miles'};
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{
  for(const x of r.pin)if(!x.dl&&!x.cx&&DL_PIN[x.k])x.dl=DL_PIN[x.k];
  for(const x of r.ev)if(!x.dl&&DL_EV[x.k])x.dl=DL_EV[x.k];}catch(e){}return r;})(notifItems);
/* the land office's card on the Nation page, too */
nationNotes=(f=>function(){const h=f.apply(this,arguments);if(typeof h!=='string')return h;const i=h.indexOf('<section class="nx-card"'),j=i<0?-1:h.indexOf('</section>',i);if(j<0)return h;
  return h.slice(0,i)+h.slice(i,j).replace('data-act="go" data-v="map"','data-act="go" data-v="map" data-dl="land"')+h.slice(j);})(nationNotes);
tradeNotice=(f=>function(){const h=f.apply(this,arguments);return h?h.replace('data-act="go" data-v="trade"','data-act="go" data-v="trade" data-dl="sel:trade:.tr-in-h"'):h;})(tradeNotice);
/* What's next: the tasks about one building, one city or one form land on it */
tutBtn=(f=>function(n,s){const h=f.apply(this,arguments);const d=s&&!s.act&&DL_TUT[s.k];return d?h.replace(/ data-act="(?:go|tut-go)"/,` data-act="go" data-dl="${d}"`):h;})(tutBtn);
/* the search's building results: the one with the highest upgrade, if there is one, else the plan to build it */
qjBuilding=(f=>function(k){let P=null;try{P=dlBld([k],false);}catch(e){}if(P){dlOpen(P);return;}return f.apply(this,arguments);})(qjBuilding);
/* View required building (the Diplomata's designs): that Diplomata, or its plan */
uxUnlockInfo=(f=>function(id){const r=f.apply(this,arguments);if(UNLOCKS[id]?.src!=='bld')return r;let P=null;try{P=dlBld(['diplo'],false);}catch(e){}return P?{...r,view:P.view,setup:P.setup,target:P.target}:r;})(uxUnlockInfo);
/* the tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.dl={dlPlan,dlBest,dlUgPick,dlBlkPick,dlCities,dlRank,DL_DD,DL_TUT,free:()=>{const T=territory();return dlCities().map(c=>[c.id,blkOf(c,T).n-blkUsed(c),c.prog.length]);}};}catch(e){}

/* ───────── war, round three (21 November 2026) ─────────
   The second list of war ideas, picked 1, 2, 3, 4, 19 and 20: the war on the map (a layer of sieges, ruins, fortified
   hexes, hexes fought over in the last day, raided hexes and memorials, its own toggle); a battle report after each
   attack (every factor, the odds the referee used and its dice, S.wrBattle); a war report when a war ends (n.wst counts
   a war while it lasts: battles, raids, the materials its upkeep took and the people it cost; wr3Close writes the report
   into n.wrp), and a Wars section on the nation page with every report and older war (n.wh); war industry (n.wind:
   factories make munitions at war: less goods, a stronger army); and veterans and memorials: after a war with battles
   fought, the Coming Home edict (pensions, a reserve or civilian life) and, after a costly one, the memorial edict. */

/* ── the record ── */
NORM_HOOKS.push((n,d)=>{
  const ok=v=>typeof v==='number'&&isFinite(v)&&v>=0,s=(v,k)=>String(v||'').slice(0,k),mat=m=>{const o={};if(m&&typeof m==='object')for(const r of RES)if(ok(m[r])&&m[r]>0)o[r]=Math.round(Math.min(m[r],1e7)*10)/10;return o;};
  if(d.wst&&typeof d.wst==='object'){const o={};for(const k of Object.keys(d.wst).slice(0,40)){const w=d.wst[k];if(!w||k.length>128||!ok(w.t))continue;o[k]={t:w.t,a:Math.round(+w.a||0),w:Math.round(+w.w||0),r:Math.round(+w.r||0),m:mat(w.m),p:ok(w.p)?Math.round(w.p*1e4)/1e4:0};}if(Object.keys(o).length)n.wst=o;}
  if(Array.isArray(d.wrp)){const L=d.wrp.filter(x=>x&&typeof x.id==='string'&&x.id.length<=128&&ok(x.t0)&&ok(x.t1)).slice(-WR3_KEEP).map(x=>({id:x.id,nm:s(x.nm,40),t0:x.t0,t1:x.t1,how:s(x.how,12),g:s(x.g,1),a:Math.round(+x.a||0),w:Math.round(+x.w||0),r:Math.round(+x.r||0),tk:Math.round(+x.tk||0),ls:Math.round(+x.ls||0),m:mat(x.m),p:ok(x.p)?Math.round(x.p*1e4)/1e4:0,res:s(x.res,8),...(ok(x.bl)&&x.bl>0?{bl:Math.round(x.bl*1e4)/1e4}:{})}));if(L.length)n.wrp=L;}
  if(d.vet&&ok(d.vet.t)&&ok(d.vet.u)&&['pen','res'].includes(d.vet.k)&&d.vet.u-d.vet.t<=VET_MS+60000)n.vet={k:d.vet.k,t:d.vet.t,u:d.vet.u};
  if(Array.isArray(d.mem)){const L=d.mem.filter(x=>x&&ok(x.t)).slice(-12).map(x=>({t:x.t,nm:s(x.nm,40)}));if(L.length)n.mem=L;}
  if(d.wind===true)n.wind=true;if(ok(d.windAt))n.windAt=d.windAt;if(ok(d.vck))n.vck=d.vck;
});

/* ── war industry: factories make munitions while the nation is at war ── */
/* switched on (n.wind) and retooled (WIND_MS after the switch), at war: each working Factory gives MUN_GOODS fewer goods
   a day and adds MUN_ARMY to the army, MUN_MAX at most */
function wr3MunOn(n,now){return !!n&&n.wind===true&&now-(+n.windAt||0)>=WIND_MS;}
function wr3Econ(T,CSt,prod,dem,L){
  const now=Date.now(),army=new Float64Array(L),fac=new Int32Array(L),gl=new Float64Array(L),pen=Object.fromEntries(RES.map(r=>[r,new Float64Array(L)]));
  for(const ct of CSt.all){if(!ct.active||ct.npc||ct.hi<0||ct.strike)continue;if(ct.done.includes('factory'))fac[ct.hi]++;}
  T.list.forEach((x,i)=>{
    if(x.npc||x.hid)return;
    if(fac[i]&&wr3MunOn(x.n,now)&&wrWarsOf(x.id).length){army[i]=Math.min(MUN_MAX,MUN_ARMY*fac[i]);gl[i]=Math.min(prod.goods[i],MUN_GOODS*fac[i]);prod.goods[i]-=gl[i];}
    /* a veterans' reserve: the army 3% the stronger */
    if(wr3Reserve(x.n))army[i]+=0.03;
    /* veterans' pensions: a share of the nation's peacetime food and goods, for VET_MS */
    const v=x.n.vet;if(v&&v.k==='pen'&&v.u>now&&v.t<=now){const z=econSize(x);for(const r in VET_UP){const q=z*DEMAND[r]*VET_UP[r];dem[r][i]+=q;pen[r][i]+=q;}}
  });
  return {army,fac,gl,pen};
}
/* a veterans' reserve: one more point of readiness, and a stronger army, for VET_MS */
function wr3Reserve(n){const v=n&&n.vet;return !!v&&v.k==='res'&&v.u>Date.now()&&v.t<=Date.now();}
maxReady=(f=>function(n){return f.apply(this,arguments)+(wr3Reserve(n)?1:0);})(maxReady);
function wr3WindToggle(){
  if(!S.nation||OBS)return;const now=Date.now(),n=clone(S.nation);
  if(n.windAt&&now-n.windAt<DAY&&n.windAt<=now){toast(`Factories were retooled less than a day ago. They can switch again from ${fmtTime(n.windAt+DAY)}${dayTail(n.windAt+DAY,now)}.`);return;}
  if(n.wind){delete n.wind;n.windAt=now;toast('Your factories go back to making goods.');}
  else{n.wind=true;n.windAt=now;toast(`Your factories retool for munitions. In ${WIND_MS/3600000} hours, while you are at war, each one makes ${MUN_GOODS} fewer goods a day and strengthens your army.`);}
  commit(n);wrRefresh();
}

/* ── counting a war while it lasts, and the report when it ends ── */
function wr3Stat(n,id,since){n.wst={...(n.wst||{})};const w=n.wst[id]&&n.wst[id].t>=since-1000?{...n.wst[id]}:{t:since,a:0,w:0,r:0,m:{},p:0};n.wst[id]=w;return w;}
/* an attack: counted in the war with the nation attacked (a war of an ally's counts with that nation too) */
/* the assault that takes the last capital ends the war before it is counted (attack: wrPut, then here), so warWith has no
   start for it any more: it goes into the count already open, not a fresh one from now that put the war's other battles
   aside (bug report, 3 Dec 2026: Balbosa's 75 battles with Calenland became a report of 1) */
function wr3Count(n,en,win,raid){try{const w=warWith(en.id),o=n.wst&&n.wst[en.id],since=w.since||(o&&o.t)||Date.now(),s=wr3Stat(n,en.id,since);s.a++;if(win){s.w++;if(raid)s.r++;}}catch(e){}}
/* hexes taken from id and lost to it between t0 and t1 */
function wr3Hexes(n,me,id,t0,t1){
  const inW=t=>t>=t0-1000&&t<=t1+1000;let tk=0,ls=0;
  for(const e of (n&&n.conq)||[]){if(!e||!inW(e.t))continue;if(e.n){if(e.n===id)ls++;}else if(e.d===id)tk++;}
  const D=NPC_SET.has(id)?null:docOf(id);for(const e of (D&&D.conq)||[])if(e&&!e.n&&e.d===me&&inW(e.t))ls++;
  return {tk,ls};
}
const WR3_RES={won:'Victory',lost:'Defeat',gain:'Gained ground',loss:'Lost ground',draw:'Stalemate'};
const WR3_HOW={peace:'Peace was made',auto:'A peace offer took effect',forced:'War weariness forced a peace','surr-me':'You surrendered','surr-them':'They surrendered','fell-them':'Their capital fell',gone:'They left the region'};
/* the report of the war with id, ended at t1 */
function wr3Close(n,id,s,how,t1){
  const me=myId(),{tk,ls}=wr3Hexes(n,me,id,s.t,t1),net=tk-ls;
  const res=how==='fell-them'||how==='surr-them'?'won':how==='surr-me'?'lost':net>0?'gain':net<0?'loss':'draw';
  const g=(()=>{const D=docOf(id),mine=n.wars&&n.wars[id];return mine&&mine.g?mine.g:D&&D.wars&&D.wars[me]&&D.wars[me].g?D.wars[me].g:'';})();
  const r={id,nm:nameOf(id),t0:s.t,t1,how,g,a:s.a,w:s.w,r:s.r,tk,ls,m:{...s.m},p:s.p,res};
  n.wrp=(Array.isArray(n.wrp)?n.wrp:[]).concat(r).slice(-WR3_KEEP);
  n.log.unshift({t:t1,k:'wrep',a:id,b:r.nm,fx:res});n.log=n.log.slice(0,60);
  return r;
}
/* one report for each war: the same nation's, begun at the same moment or ended within a day of it (a truce lasts three
   days, so two wars with one nation never end that close). Bug report, 3 Dec 2026: Balbosa's war with Calenland, whose
   capital it took, was reported seven times, once more in each new browser */
function wr3Same(a,b){return !!a&&!!b&&a.id===b.id&&(Math.abs(a.t0-b.t0)<1000||Math.abs(a.t1-b.t1)<DAY);}
/* the reports with each war once: the first written, from the earliest start that is not after its end (the report of 1
   battle began after its war's end), with the most battles, raids and hexes any copy counted */
function wr3Dedupe(L){
  const out=[];
  for(const r of L){const i=out.findIndex(x=>wr3Same(x,r));if(i<0){out.push(r);continue;}
    const x=out[i],end=Math.max(x.t1,r.t1),t0=[x.t0,r.t0].filter(t=>t<=end);
    out[i]={...x,t0:t0.length?Math.min(...t0):x.t0,a:Math.max(x.a,r.a),w:Math.max(x.w,r.w),r:Math.max(x.r,r.r),tk:Math.max(x.tk,r.tk),ls:Math.max(x.ls,r.ls),p:Math.max(x.p||0,r.p||0)};}
  return out;
}
/* the copies already saved go as a record is read (every nation's, so another's Wars section shows each war once too);
   the player's own next save keeps the list without them */
NORM_HOOKS.push(n=>{if(Array.isArray(n.wrp)&&n.wrp.length>1){const L=wr3Dedupe(n.wrp);if(L.length<n.wrp.length)n.wrp=L;}});
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||OBS||S.mode==='readonly'||cellOf(n.loc)<0)return out;
  if(S.mode==='world'&&!worldHeardAt)return out;
  /* nor before the region's sieges are in (WR, wrConnect): until then a war whose enemy's last capital fell reads as still
     on (pairWar learns the fall from them), so a page just opened counted it again and, at its next save with the sieges
     in, wrote its report again and said once more that the war was over */
  if(S.mode==='world'&&!WR.ready)return out;
  const me=myId(),wars=wrWarsOf(me),at=+(old&&old.popAt)||now,dt=Math.max(0,Math.min(30,(now-at)/DAY));
  /* the wars on: their cost since the last save, shared between them */
  if(wars.length){
    let up=null,P=0;try{const E=economy(),i=E.T.byId[me];if(i!==undefined&&E.wup)up=Object.fromEntries(RES.map(r=>[r,E.wup.war[r][i]]));P=popNow(n,now)*(+n.pwl||0);}catch(e){}
    for(const w of wars){const p=pairWar(me,w.id);if(!p.war)continue;const s=wr3Stat(n,w.id,p.since||now);
      if(dt>0&&up)for(const r of RES){const v=up[r]*dt/wars.length;if(v>0)s.m={...s.m,[r]:Math.round(((s.m[r]||0)+v)*10)/10};}
      if(dt>0&&P>0)s.p=Math.round(((s.p||0)+P*dt/wars.length)*1e4)/1e4;}
  }
  /* the wars that have ended: their reports */
  for(const id of Object.keys(n.wst||{})){
    /* nor a war of an ally's with it that goes on (wr3Count counts those battles too): before, the save each such attack
       made closed the count again, a report for every battle */
    if(wars.some(w=>w.id===id)||warWith(id).war)continue;const s=n.wst[id];
    const D=docOf(id),F=wrEndsAt(null).filter(f=>f.d===id&&f.a===me&&f.ft<=now+60000&&(!D||!f.df||(D.founded||0)===f.df)).pop();
    let how='',t1=now;
    if(F){how='fell-them';t1=F.ft;}
    else if(D||NPC_SET.has(id)){const p=pairWar(me,id);if(p.war)continue;t1=p.peaceAt||now;how=p.surr?(p.surr===me?'surr-me':'surr-them'):p.auto?'auto':(n.log||[]).some(l=>l.k==='wwpeace'&&Math.abs(l.t-t1)<DAY)?'forced':'peace';}
    else if(now-s.t>30*DAY){how='gone';}
    else continue;
    n.wst={...n.wst};delete n.wst[id];
    /* reported already (by another browser, or a page from before this check): the count goes, with no second report and
       no second notice */
    if((n.wrp||[]).some(x=>wr3Same(x,{id,t0:s.t,t1})))continue;
    const r=wr3Close(n,id,s,how,t1);
    out.push({m:`The war with ${r.nm} is over: ${WR3_RES[r.res].toLowerCase()}. ${r.a?`Your army fought ${r.a} ${r.a===1?'battle':'battles'} and won ${r.w}. `:''}The war report is on your Nation page, under Wars.`});
  }
  if(n.wst&&!Object.keys(n.wst).length)delete n.wst;
  return out;
});

/* ── the battle report ── */
function wr3Factors(T,cell,od,reach,ai,bi){
  const out=[],x=T.list[bi],A=T.list[ai];
  out.push(`${A.me?'Your':'Their'} army, ${brig(A.n)}, at ${hexDist(A.cap,cell)} ${hexDist(A.cap,cell)===1?'hex':'hexes'} from ${A.me?'your':'its'} capital; ${x.n.name}’s, ${brig(x.n)}, at ${hexDist(x.cap,cell)}.`);
  if(od.terr>1)out.push(`${MAP.T[cell]===4?'Mountains':'Hills'}: +${Math.round((od.terr-1)*100)}% to the defender.`);
  out.push(`Borders: ${od.kA} of the hexes around it held by you or your allies, ${od.kB} by them.`);
  if(reach&&reach.gap)out.push(`${reach.gap} ${reach.gap===1?'hex':'hexes'} of open ground or sea crossed: −${15*reach.gap}%.`);
  if(reach&&reach.amph&&!pol(A.n).navalFleet){if(milNavy(T,ai))out.push(`By sea, with ${A.me?'your':'their'} naval dockyard: no strength lost.`);else out.push('By sea: −25%.');}
  try{out.push(...cityDefNotes(T,bi,cell));}catch(e){}
  if(od.attHelp.length)out.push(`Allies in the assault: ${list(od.attHelp.map(h=>h.name))}.`);
  if(od.defHelp.length)out.push(`Allies in the defence: ${list(od.defHelp.map(h=>h.name))}.`);
  for(const t of od.intel||[])if(t)out.push(String(t));
  return out;
}
/* the die tumbles while the referee answers, as the spy's does, and stops when the answer is in */
function wr3DieSpin(){
  let k=0;const tick=setInterval(()=>{
    const el=document.getElementById('wr3-die-n');
    if(!S.attacking||!el||++k>600){clearInterval(tick);return;}
    el.textContent=String(1+Math.floor(Math.random()*99));},70);
}
function wr3BattleCard(){
  const B=S.wrBattle;if(!B||Date.now()-B.t>30*60000)return '';
  const pc=Math.round(B.p*100),pg=Math.round(B.pc*100),roll=B.roll==null?null:clamp(Math.round(B.roll*100),0,100);
  /* the die as it came to rest, and the scale it was read against */
  const die=roll==null?'':`<div class="die-wrap">${warDieHTML(roll,B.win?'won':'lost')}<p class="die-say"><b class="${B.win?'won':'lost'}">${roll} against ${pc}.</b><br>${B.win?'Under the threshold.':'Over the threshold.'}</p></div>${thrHTML(B.p,B.roll)}`;
  return `<section class="wr3-br${B.win?' won':''}" aria-labelledby="wr3-br-h"><p class="eyebrow">Battle report</p><h2 class="mp-h" id="wr3-br-h">${B.win?(B.fell?'The capital has fallen':B.raid?'A successful raid':'Victory'):'Repelled'} ${esc(B.where)}</h2>${die}
    <p class="mp-note">Against ${esc(B.fn)}. ${roll==null?`The chance was <b>${pc}%</b>.`:''}${pc<pg?`The referee held the odds to ${pc}%, not the ${pg}% your page worked out: it goes by both armies as last saved.`:''}</p>
    <dl class="mp-dl"><div><dt>Your attacking force</dt><dd>${Math.round(B.att*10)}</dd></div><div><dt>Their defence</dt><dd>${Math.round(B.def*10)}</dd></div><div><dt>Chance</dt><dd>${pc}%</dd></div></dl>
    <details class="wr3-br-f" open><summary>What counted</summary><ul>${B.f.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>
    <div class="row"><button type="button" class="btn ghost sm" data-act="wr3-br-close">Close the report</button></div></section>`;
}
MAP_PANEL_TOP.push(()=>{try{return wr3BattleCard();}catch(e){return '';}});

/* ── the war on the map ── */
function wr3On(){return mapOpt('war',true)!==false;}
MAP_CONTROLS.push(()=>`<label class="mig-tog mfx-tog wr3-tog" title="Sieges, fortified hexes, the last day's battles, raided hexes and war memorials${caHere('ca1')?', and your own marches and divisions':''}"><input type="checkbox" data-wr3map${wr3On()?' checked':''}> War</label>`);
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!('wr3map' in el.dataset))return;setMapOpt('war',!!el.checked);});
MAP_LEGEND.push(()=>wr3On()?`<span class="lg"><i class="lg-wr3 lg-wr3-siege"></i>Siege</span><span class="lg"><i class="lg-wr3 lg-wr3-fort"></i>Fortified hex</span><span class="lg"><i class="lg-wr3 lg-wr3-bt"></i>Fought over today</span><span class="lg"><i class="lg-wr3 lg-wr3-raid"></i>Raided</span><span class="lg"><i class="lg-wr3 lg-wr3-mem"></i>War memorial</span>`:'');
let wr3ColMemo={k:'',v:null};
function wr3Cols(){const k=document.documentElement.dataset.theme||'';if(wr3ColMemo.k===k+'|'&&wr3ColMemo.v)return wr3ColMemo.v;const C=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();wr3ColMemo={k:k+'|',v:{down:C('--down')||'#b3261e',ink:C('--ink')||'#222',sheet:C('--sheet')||'#fff',accent:C('--accent')||'#1d6b5f',gold:'#b8892b'}};return wr3ColMemo.v;}
/* what the layer shows, worked out once a minute (or when the records change) */
let wr3MapMemo={k:'',v:null};
function wr3MapData(T){
  const now=Date.now(),k=(T&&T.list.length)+'|'+WR.rev+'|'+(polMemo&&polMemo.k)+'|'+Math.floor(now/60000);
  if(wr3MapMemo.k===k&&wr3MapMemo.v&&wr3MapMemo.T===T)return wr3MapMemo.v;
  const sieges=[],forts=[],fought=[],raided=[],ruins=[],mems=[];
  if(S.mode==='world')for(const x of WR.docs.values()){if(x.st!=='on')continue;const s=wrSiege(x.a,x.d,now);if(s===x){const i=T.byId[x.d];if(i!==undefined)sieges.push({c:T.list[i].cap,at:wrSiegeReady(s),end:s.t+SIEGE_MAX,a:s.an});}}
  for(const F of wrEndsAt(null))ruins.push({c:F.c,nm:F.cn||F.dn});
  T.list.forEach(x=>{if(x.npc)return;for(const c of Object.keys(wrForts(x.n,now)))forts.push(+c);if(Array.isArray(x.n.mem)&&x.n.mem.length)mems.push({c:x.cap,k:x.n.mem.length});});
  if(T.tk)for(let c=0;c<MAP.N;c++)if(T.occ[c]&&now-T.tk[c]<DAY)fought.push(c);
  try{for(const c of wrRaided(T,now))raided.push(c);}catch(e){}
  const v={sieges,forts,fought,raided,ruins,mems};wr3MapMemo={k,v,T};return v;
}
/* raided hexes greyed, in map units, beneath the borders' marks */
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  if(!wr3On()||!M.T)return;const D=wr3MapData(M.T);if(!D.raided.length)return;const g=M.g;
  g.fillStyle='rgba(60,60,60,0.35)';for(const c of D.raided){g.beginPath();for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3,x=MAP.cx[c]+Math.cos(a)*HEX_R,y=MAP.cy[c]+Math.sin(a)*HEX_R;if(k)g.lineTo(x,y);else g.moveTo(x,y);}g.closePath();g.fill();}
}});
function wr3Shield(g,x,y,r,c){g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*0.85,y-r*0.55);g.quadraticCurveTo(x+r*0.8,y+r*0.6,x,y+r);g.quadraticCurveTo(x-r*0.8,y+r*0.6,x-r*0.85,y-r*0.55);g.closePath();g.fillStyle=c.sheet;g.fill();g.lineWidth=1.4;g.strokeStyle=c.accent;g.stroke();g.beginPath();g.moveTo(x,y-r*0.55);g.lineTo(x,y+r*0.6);g.stroke();}
function wr3Swords(g,x,y,r,c){g.save();g.translate(x,y);g.strokeStyle=c.down;g.lineWidth=1.6;g.lineCap='round';for(const s of [1,-1]){g.beginPath();g.moveTo(-r*s,-r);g.lineTo(r*s,r);g.stroke();g.beginPath();g.moveTo(-r*s*0.35+r*s*0.25,r*0.35+r*0.25);g.lineTo(r*s*0.35+r*s*0.25,-r*0.35+r*0.25);g.stroke();}g.restore();}
function wr3Obelisk(g,x,y,r,c){g.save();g.translate(x,y);g.beginPath();g.moveTo(0,-r*1.2);g.lineTo(r*0.4,-r*0.8);g.lineTo(r*0.45,r*0.8);g.lineTo(-r*0.45,r*0.8);g.lineTo(-r*0.4,-r*0.8);g.closePath();g.fillStyle=c.gold;g.fill();g.lineWidth=1;g.strokeStyle=c.ink;g.stroke();g.fillStyle=c.ink;g.fillRect(-r*0.75,r*0.8,r*1.5,r*0.3);g.restore();}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!wr3On()||!M.T)return;const D=wr3MapData(M.T),g=M.g,c=wr3Cols(),z=Math.max(5,Math.min(11,M.s*HEX_R*0.45)),now=Date.now();
  for(const f of D.forts){const [x,y]=M.scr(f);if(M.off(x,y))continue;wr3Shield(g,x+z*0.6,y-z*0.4,z*0.75,c);}
  for(const f of D.fought){const [x,y]=M.scr(f);if(M.off(x,y))continue;wr3Swords(g,x,y,z*0.6,c);}
  for(const m of D.mems){const [x,y]=M.scr(m.c);if(M.off(x,y))continue;wr3Obelisk(g,x-z*1.3,y+z*0.2,z*0.7,c);}
  for(const s of D.sieges){const [x,y]=M.scr(s.c);if(M.off(x,y))continue;const R=Math.max(18,M.s*HEX_R*1.6);
    g.save();g.setLineDash([5,4]);g.lineWidth=2.2;g.strokeStyle=c.down;g.beginPath();g.arc(x,y,R,0,Math.PI*2);g.stroke();g.restore();
    const left=s.at-now,txt=left>0?`Siege · assault in ${fmtDur(left)}`:'Siege · assault now';g.font='600 11.5px '+MAP_FONT;const tw=g.measureText(txt).width;
    g.fillStyle=c.sheet;g.globalAlpha=0.92;g.fillRect(x-tw/2-5,y+R+4,tw+10,16);g.globalAlpha=1;g.fillStyle=c.down;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,x,y+R+12);g.textBaseline='alphabetic';}
}});

/* ── the Wars section of a nation's page ── */
function wr3Res(r){return `<span class="pill ${r==='won'||r==='gain'?'up':r==='lost'||r==='loss'?'down':''}">${esc(WR3_RES[r]||'Ended')}</span>`;}
function wr3Mat(m){const L=RES.filter(r=>m&&m[r]>=1).map(r=>`${Math.round(m[r]).toLocaleString('en-US')} ${r}`);return L.length?list(L):'none';}
function wr3ReportHTML(r,mine){
  const days=Math.max(1,Math.round((r.t1-r.t0)/DAY));
  return `<li class="wr3-rep"><div class="wr3-rep-h"><b>${r.g&&WAR_GOALS[r.g]?esc(WAR_GOALS[r.g].n)+' with ':'War with '}${esc(r.nm)}</b> ${wr3Res(r.res)}</div>
    <p class="hint">${esc(fmtDate(r.t0))} to ${esc(fmtDate(r.t1))} (${days} ${days===1?'day':'days'}). ${esc(WR3_HOW[r.how]||'')}.</p>
    <dl class="wr3-dl"><div><dt>Battles</dt><dd>${r.a?`${r.w} won of ${r.a}`:'none fought'}${r.r?` (${r.r} ${r.r===1?'raid':'raids'})`:''}</dd></div><div><dt>Hexes</dt><dd>+${r.tk} / −${r.ls}</dd></div><div><dt>Materials spent</dt><dd>${esc(wr3Mat(r.m))}</dd></div><div><dt>People lost</dt><dd>${r.p>0?esc(fmtPopShort(r.p)):'none counted'}</dd></div></dl></li>`;
}
function wr3WarsSection(x,mine){
  const n=x&&x.n;if(!n||x.npc)return '';const now=Date.now(),me=x.id,on=wrWarsOf(me),rep=(Array.isArray(n.wrp)?n.wrp:[]).slice().reverse(),old=(Array.isArray(n.wh)?n.wh:[]).filter(w=>!rep.some(r=>r.id===w.w&&Math.abs(r.t0-w.a)<DAY)).slice(-8).reverse(),mem=Array.isArray(n.mem)?n.mem:[];
  if(!on.length&&!rep.length&&!old.length&&!mem.length&&!n.vet)return '';
  const cur=on.map(w=>{const s=(n.wst||{})[w.id],p=pairWar(me,w.id);return `<li><b>${esc(nameOf(w.id))}</b> · ${esc((WAR_GOALS[w.g]||WAR_GOALS.c).n)} since ${esc(fmtDate(p.since||now))}${s?` · ${s.a} ${s.a===1?'battle':'battles'}, ${s.w} won`:''}</li>`;}).join('');
  const vet=n.vet&&n.vet.u>now?`<p class="wr3-vet">${n.vet.k==='pen'?'Veterans draw their pensions':'A veterans’ reserve stands ready'} until ${esc(fmtDate(n.vet.u))}.</p>`:'';
  return `<section class="st-card wr3-wars" id="wr3-wars" aria-labelledby="wr3-wars-h"><h3 class="st-h" id="wr3-wars-h">Wars</h3>
    ${cur?`<p class="eyebrow">At war</p><ul class="wr3-cur">${cur}</ul>`:''}${vet}
    ${mem.length?`<p class="eyebrow">Memorials</p><ul class="wr3-mem">${mem.slice().reverse().map(m=>`<li>A memorial to the fallen of the war with ${esc(m.nm)}, raised ${esc(fmtDate(m.t))}.</li>`).join('')}</ul>`:''}
    ${rep.length?`<p class="eyebrow">War reports</p><ul class="wr3-reps">${rep.map(r=>wr3ReportHTML(r,mine)).join('')}</ul>`:''}
    ${old.length?`<p class="eyebrow">Earlier wars</p><ul class="wr3-old">${old.map(w=>`<li>With ${esc(nameOf(w.w))}, ${esc(fmtDate(w.a))} to ${esc(fmtDate(w.b))}</li>`).join('')}</ul>`:''}</section>`;
}
NATION_SECTIONS.push(nvTag('war',(x,now)=>{try{return wr3WarsSection(x,true);}catch(e){return '';}}));
vsAdd('war',(x,now)=>{try{return wr3WarsSection(x,false);}catch(e){return '';}});

/* ── the army block: war industry ── */
armyBlock=(f=>function(T,mi){
  let h=f.apply(this,arguments);
  try{const n=S.nation,now=Date.now(),E=economy(),i=E.T.byId[myId()],w=E.wr3,fac=w&&i!==undefined?w.fac[i]:0,on=n.wind===true,ready=wr3MunOn(n,now),at=wrWarsOf(myId()).length>0;
    if(fac||on){const st=!on?'Factories make goods':!ready?`Retooling until ${fmtTime((+n.windAt||0)+WIND_MS)}`:at?`Munitions: army +${Math.round(Math.min(MUN_MAX,MUN_ARMY*fac)*100)}%, ${fmt1(w&&i!==undefined?w.gl[i]:0)} fewer goods a day`:'Ready for munitions when at war';
      h=h.replace('</dl>',`<div><dt>War industry</dt><dd>${esc(st)} <button type="button" class="linkish small" data-act="wr3-wind">${on?'Back to goods':'Switch to munitions'}</button></dd></div></dl>`);}
    if(wr3Reserve(n))h=h.replace('</dl>',`<div><dt>Veterans’ reserve</dt><dd>One more readiness point until ${esc(fmtDate(n.vet.u))}</dd></div></dl>`);
  }catch(e){}
  return h;
})(armyBlock);

/* ── cities: pensions and memorials lift them ── */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);let add=[];
  try{const T=ct.tT,hi=T?T.owner[ct.c]:-1,x=hi>=0?T.list[hi]:null;now=now||Date.now();
    if(x&&!x.npc){const v=x.n.vet;if(v&&v.k==='pen'&&v.u>now)add.push([PEN_MOOD,'Veterans’ pensions']);const k=Array.isArray(x.n.mem)?x.n.mem.length:0;if(k)add.push([Math.min(MEM_MAX,MEM_MOOD*k),k===1?'A war memorial':'War memorials']);}}catch(e){}
  if(!add.length)return m;let v=55;for(const [d] of m.parts)v+=d;for(const p of add){v+=p[0];m.parts.push(p);}m.v=clamp(Math.round(v),0,100);return m;
})(cxMood);

/* ───────── the war office ─────────
   One page for a nation at war: the state of the army, a card for each front with what the war has cost so far beside
   what it costs a day, every enemy hex within reach ranked by the odds, what the war layer draws in words as well as
   pixels, and the reports of the wars that are over. An attack is still made on the map; this is where it is chosen. */
function woCell(k,v,sub,cls){return `<div class="wo-cell${cls?' '+cls:''}"><span class="eyebrow">${k}</span>${v}${sub?`<p class="wo-sub">${sub}</p>`:''}</div>`;}
/* ── war weariness: where it stands, where it is going, and what it costs on the way ──
   It climbs WW_DAY a day for one war, times the summed weight of the aims being fought for raised to WW_POW
   (so wars together cost more than they do apart), and falls WW_PEACE a day at peace. A hex lost adds a point.
   Everything the strip cell and the card below say is read off this one function. */
const WW_POW=1.3,WW_WARN=75;
/* a war begun without a casus belli climbs faster (cundTimes), and one on a nation others attack too (m, cpsGang): k both, for its share of the weight of all of them: 1 for none */
function wwBare(wars){const s=wars.reduce((a,x)=>a+x.w,0);return s>0?wars.reduce((a,x)=>a+x.w*(x.k||1),0)/s:1;}
function wwState(n,now){
  n=n||S.nation;now=now||Date.now();
  const v=wrWeary(n),wars=[];
  try{for(const w of wrWarsOf(myId())){const G=WAR_GOALS[w.g]||WAR_GOALS.c;const m=typeof cpsGang==='function'?cpsGang(w.id):1;wars.push({id:w.id,gn:G.n,w:G.w,m,k:(typeof cundTimes==='function'?cundTimes(w.id):1)*m});}}catch(e){}
  wars.sort((a,b)=>b.w-a.w);
  const s=wars.reduce((a,x)=>a+x.w,0),at=s>0,mult=at?Math.pow(s,WW_POW)*wwBare(wars):0,slow=at&&typeof ct2Cinema==='function'?ct2Cinema(n,now):0,rate=at?WW_DAY*mult*(1-slow):-WW_PEACE;
  /* while an overrule holds, the ceiling is coming down to meet the number as the number climbs towards it */
  const cl=wwCeil(n,now),or=cl>100,fall=or?WW_OR_EXTRA/WW_OR_DAYS:0;
  const ms=at?(v>=cl?0:(cl-v)/(rate+fall)*DAY):(v>0?v/WW_PEACE*DAY:0);
  /* the mood and the people are only taken while the nation is at war: at peace the number is a scar, not a cost */
  return {v,wars,s,mult,rate,slow,at,ms,cl,or,fall,orAt:+n.wwo||0,max:or?WW_OR_TOP:100,
    lost:Math.round(+n.wwL||0),warn:at&&v>=WW_WARN,mood:at?Math.round(v/5):0,pop:at?v/100:0};
}
/* the meter, with the mark where the mothers march and the mark where the warning begins */
function wwMeter(W,cls){
  const max=W.max||100,p=v=>clamp(v/max*100,0,100),n=Math.round(W.v);
  /* while the ceiling is up, the scale stretches to it, a mark stands at 100, and the ceiling itself is drawn */
  return `<span class="ww-m${W.at?'':' calm'}${cls?' '+cls:''}" role="meter" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}" aria-label="War weariness, ${n} of ${max}"><i style="width:${p(W.v)}%"></i>
    <span class="ww-k" style="left:${p(40)}%"></span><span class="ww-k" style="left:${p(WW_WARN)}%"></span>${W.or?`<span class="ww-k hi" style="left:${p(100)}%"></span><span class="ww-c" style="left:${p(W.cl)}%"></span>`:''}</span>`;
}
/* what would bring it down: ending each war, priced, and the war edicts that carry a reduction */
function wwLevers(W){
  const out=[];
  for(const w of W.wars.slice(0,3)){const s2=W.s-w.w,r2=s2>0?WW_DAY*Math.pow(s2,WW_POW)*wwBare(W.wars.filter(x=>x!==w))*(1-(W.slow||0)):-WW_PEACE;
    out.push([`Peace with ${esc(nameOf(w.id))}`,s2>0?`${fmt1(W.rate)} → ${fmt1(r2)} a day`:`−${WW_PEACE} a day`]);}
  if(W.wars.length>1)out.push(['Peace with every enemy',`−${WW_PEACE} a day`]);
  const ed=[];
  try{for(const is of WAR2_ISSUES){let best=0;for(const o of is.o||[])if(o.e&&o.e.wwy<best)best=o.e.wwy;if(best<0)ed.push([is.t,best]);}}catch(e){}
  ed.sort((a,b)=>a[1]-b[1]);
  for(const [t,v] of ed.slice(0,2))out.push([`${esc(t)}, if the edict comes`,`up to −${Math.abs(v)} at once`]);
  return out;
}
/* ── overruling the call for peace ──
   A government may spend its mandate to tell the people the war goes on. It buys WW_OR_DAYS days in which the
   ceiling stands at WW_OR_TOP and bleeds back to 100, so the room drains away while weariness keeps climbing.
   It costs a decree's worth of mandate and one more for every front, because this is exactly the overreach
   weariness exists to punish. */
/* not enumerable, as the other decrees outside the Government page are: that page lists its own and would have
   nowhere to send a reader for this one */
Object.defineProperty(MD_COST,'wwfight',{value:3,enumerable:false,writable:true,configurable:true});
mdCost=(f=>function(n,k){const v=f.apply(this,arguments);
  if(k!=='wwfight')return v;
  let w=0;try{w=wrWarsOf(myId()).length;}catch(e){}
  return v+w;})(mdCost);
function wwFightSay(n,now,W){
  if(W.or)return '';
  const c=mdCost(n,'wwfight');
  return ` The government can overrule the people for ${c} mandate, and fight on for ${WW_OR_DAYS} days against a ceiling of ${WW_OR_TOP} that falls back to 100 as it runs out.`;
}
function wwFightBtn(n,now,W){
  if(W.or||!W.at||W.v<WW_WARN)return '';
  const c=mdCost(n,'wwfight'),ok=mdOk(n,'wwfight',now);
  return `<div class="row" style="margin-top:12px"><button type="button" class="btn danger sm" data-act="ww-fight"${ok?'':' disabled'}>Overrule the peace ${gvCost(c)}</button>${ok?'':`<span class="hint">${esc(mdShort(n,'wwfight',now))}</span>`}</div>`;
}
function wwFight(){
  const now=Date.now(),n0=S.nation;if(!n0)return;
  const W=wwState(n0,now);if(W.or||!W.at||W.v<WW_WARN)return;
  if(!mdOk(n0,'wwfight',now)){toast(mdShort(n0,'wwfight',now));return;}
  const n=clone(n0);mdSpend(n,'wwfight',now);n.wwo=now;
  n.log.unshift({t:now,k:'wwfight',a:String(W.wars.length)});n.log=n.log.slice(0,60);
  commit(n);
  toast(`The ${n.leader} overrules the call for peace. The people will bear ${WW_OR_TOP} until ${fmtDate(now+WW_OR_MS)}.`);
  render();
}
/* the card in the war office: the rate, where the rate comes from, what it costs today, and the way down */
function wwCard(now){
  const n=S.nation;if(!n)return '';
  const W=wwState(n,now);if(!W.at&&W.v<1)return '';
  const pc=Math.round(W.v),k=W.wars.length;
  const when=W.ms>0?`<b class="num" data-mvcd="${Math.round(now+W.ms)}">${esc(fmtWait(W.ms))}</b>`:'<b>now</b>';
  const say=W.at
    ?`At <b>${pc} of ${W.max}</b>, climbing <b class="num">${fmt1(W.rate)}</b> a day. It reaches ${W.or?'the ceiling':'100'} in ${when}${W.ms>0?`, on ${esc(fmtDate(now+W.ms))}`:''}.`
    :`At <b>${pc} of 100</b>, falling <b class="num">${WW_PEACE}</b> a day now the guns are quiet. Nothing is left of it in ${when}.`;
  /* an overrule in force: what it bought, and how fast it is draining away */
  const held=W.or?`<p class="ww-held">The government overruled the call for peace on ${esc(fmtDate(W.orAt))}. The people will bear <b class="num">${fmt1(W.cl).replace(/\.0$/,'')}</b> for now, falling to 100 by ${esc(fmtDate(W.orAt+WW_OR_MS))}: the room you bought is draining at <b class="num">${fmt1(W.fall)}</b> a day while weariness climbs.</p>`:'';
  /* why it climbs: each war with the weight its aim carries, then what they come to together */
  let why='';
  if(W.at){
    const rows=W.wars.map(w=>`<li><span class="n">${esc(w.gn)} with ${esc(nameOf(w.id))}</span><span class="v">${fmt1(w.w)}</span></li>`+(w.k>w.m?`<li><span class="n">Begun without a casus belli</span><span class="v">×${fmt1(w.k/w.m)}</span></li>`:'')+(w.m>1?`<li><span class="n">Others attack it too</span><span class="v">×${w.m.toFixed(2).replace(/0$/,'')}</span></li>`:''));
    if(k>1)rows.push(`<li class="sum"><span class="n">${k} wars at once</span><span class="v">×${fmt1(W.mult)}</span></li>`);
    rows.push(`<li class="sum"><span class="n">What that comes to</span><span class="v">${fmt1(W.rate)} a day</span></li>`);
    if(W.lost)rows.push(`<li><span class="n">Every hex they take adds a point. ${W.lost===1?'One lost':W.lost+' lost'} so far</span><span class="v">+${W.lost}</span></li>`);
    why=`<div class="ww-sec"><p class="eyebrow">Why it climbs</p><ul class="ww-why">${rows.join('')}</ul>
      <p class="hint" style="margin-top:7px">A raid counts half a border war, a conquest half as much again, and wars together count for more than they do apart. While you are away for half a day or more, weariness climbs to ${WW_BACK} at most, unless it stood there already.</p></div>`;
  }
  const cost=W.at
    ?`<div class="ww-sec"><p class="eyebrow">What it is costing today</p>
      <dl class="ww-cost"><div><dt>Mood, every city</dt><dd>−${W.mood}</dd></div><div><dt>People, a day</dt><dd>−${W.pop.toFixed(2)}%</dd></div></dl>
      <p class="hint" style="margin-top:7px">Weariness takes a fifth of itself off the mood of every city you hold, and a city under ${STRIKE_AT} stops work.</p></div>`
    :`<p class="ww-calm">The guns are quiet, so weariness costs you nothing now: it takes mood and people only while a war is on. A new war starts it climbing from where it stands, not from nothing.</p>`;
  /* the ways down are worth listing at peace too: what is left of the number is a scar a new war starts from, and a
     parade can take it off (pdPlan, "Order a parade") */
  const lv=wwLevers(W);
  const levers=lv.length?`<div class="ww-sec"><p class="eyebrow">What would bring it down</p>
    <ul class="ww-lv">${lv.map(([a,b])=>`<li><span class="n">${a}</span><span class="v">${esc(b)}</span></li>`).join('')}</ul>
    ${W.at?'<p class="hint" style="margin-top:7px">Peace is made on each front above, on its own terms.</p>':''}</div>`:'';
  const warn=W.warn?`<p class="ww-warn"><b>At ${W.or?'the ceiling':'100'} the government sues for peace itself.</b> It offers ${k===1?'your enemy':k===2?'both your enemies':'all '+k+' of your enemies'} peace on the lines you hold at that moment, and you keep nothing more. A peace you make yourself can take their land, or trade a withdrawal for goodwill across the region.${wwFightSay(n,now,W)}</p>${wwFightBtn(n,now,W)}`:'';
  const chip=W.at?`<span class="chip war">${W.warn?'Near breaking':'Climbing'}</span>`:'<span class="chip ok">Falling</span>';
  return `<section class="st-card${W.warn?' ww-near':''}" id="ww-card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h3 class="st-h" style="margin:0">War weariness</h3>${chip}</div>
    <div class="ww-big">${wwMeter(W)}<div class="ww-sc"><span>0</span><span style="left:${40/W.max*100}%">40 the mothers march</span>${W.or?`<span style="left:${100/W.max*100}%">100</span>`:`<span style="left:${WW_WARN}%">${WW_WARN}</span>`}<span style="left:100%">${W.max}${W.or?'':' peace'}</span></div></div>
    <p class="ww-say">${say}</p>${held}${warn}${why}${cost}${levers}</section>`;
}
/* the state of the army: the rows the map panel's army block carries, gathered into one strip */
function woStrip(now){
  const n=S.nation,rd=readiness(n,now),b=brigades(n),out=[];
  out.push(woCell('Army',`<span class="wo-v num">${fmt0(b)}</span>`,`${b===1?'brigade':'brigades'} · ${Math.round(bpOf(n,'defence'))}% of the budget`));
  out.push(woCell('Readiness',pips(rd.r,rd.max),rd.r<rd.max?`The next point arrives in <b class="num" data-mvcd="${now+rd.next}">${esc(fmtWait(rd.next))}</b>`:'Every point is ready'));
  /* weariness: the number, the meter with its marks, and the rate it is moving at with the day it arrives */
  {const W=wwState(n,now),w=Math.round(W.v);
   if(W.at||w>=1){const when=`<b class="num" data-mvcd="${Math.round(now+W.ms)}">${esc(fmtWait(W.ms))}</b>`;
     out.push(woCell('War weariness',`<span class="wo-v num">${w}</span>${wwMeter(W)}`,
       W.at?(w>=100?'The government is suing for peace':`<b class="num">+${fmt1(W.rate)}</b> a day · 100 in ${when}`)
           :`<b class="num">−${WW_PEACE}</b> a day · clear in ${when}`,
       W.warn?'ww-warn':W.at?'':'ww-calm'));}}
  try{const E=economy(),i=E.T.byId[myId()];
    if(i!==undefined&&E.wup){const parts=RES.map(r=>[r,E.wup.war[r][i]]).filter(([,v])=>v>=0.05),gar=E.wup.gar[i];
      if(parts.length)out.push(woCell('War upkeep',`<span class="wo-v sm num">${esc(fmt1(parts[0][1])+' '+parts[0][0])}</span>`,`${parts.length>1?esc(parts.slice(1).map(([r,v])=>fmt1(v)+' '+r).join(', '))+' ':''}a day${gar?` · ${gar===1?'a garrison':gar+' garrisons'}`:''}`));}
    const W=E.wr3,fac=W&&i!==undefined?W.fac[i]:0,on=n.wind===true,ready=wr3MunOn(n,now),at=wrWarsOf(myId()).length>0;
    if(fac||on){const st=!on?'Goods':!ready?'Retooling':'Munitions';
      const sub=!on?'The factories make goods':!ready?`Until ${esc(fmtTime((+n.windAt||0)+WIND_MS))}`:at?`Army +${Math.round(Math.min(MUN_MAX,MUN_ARMY*fac)*100)}%, ${fmt1(W&&i!==undefined?W.gl[i]:0)} fewer goods a day`:'Ready for munitions when at war';
      out.push(woCell('War industry',`<span class="wo-v sm">${st}</span>`,`${sub} · <button type="button" class="linkish small" data-act="wr3-wind">${on?'Back to goods':'Switch to munitions'}</button>`));}
  }catch(e){}
  if(wr3Reserve(n))out.push(woCell('Veterans’ reserve','<span class="wo-v sm">One more point</span>',`Until ${esc(fmtDate(n.vet.u))}`));
  return `<div class="wo-strip">${out.join('')}</div>`;
}
/* one card for each front: the figures, the war box the map and the nation page already show, and the running bill. F: as
   one that folds, with its key k, whether it is open, and a line for its head (the War Room, 2027-01-05-ca-war-room.js) */
function woFront(x,T,now,F){
  const me=myId(),ws=warWith(x.id),mi=T.byId[me],ei=T.byId[x.id],chips=[];
  chips.push(`<span class="chip war">${ws.direct?'At war':'Alliance war'}</span>`);
  if(ws.direct&&ws.theyOffered&&!ws.iOffered)chips.push('<span class="chip ok">Offers peace</span>');
  else if(ws.iOffered)chips.push('<span class="chip">You offered peace</span>');
  const G=WAR_GOALS[ws.g];
  const meta=ws.direct?`${G?esc(G.n)+' · ':''}${ws.byMe?'you declared war':'they declared war'} on ${esc(fmtDate(ws.since))}${relDays(ws.since)}${x.npc?' · computer':''}`
    :ws.attacker===me?`You attacked their ally ${esc(nameOf(ws.defending))}`:`${esc(nameOf(ws.attacker))} attacked your ally ${esc(nameOf(ws.defending))}`;
  const s=(S.nation.wst||{})[x.id];
  /* the same four figures the Wars tab puts on its rows */
  const figs=warFigs(x,T,now);
  const bill=[];
  if(s){const mt=RES.filter(r=>s.m&&s.m[r]>=1).map(r=>`<b>${fmt0(s.m[r])} ${r}</b>`);
    if(mt.length)bill.push(`Spent so far: ${list(mt)}`);
    if(s.p>0)bill.push(`People lost: <b>${esc(fmtPopShort(s.p))}</b>`);}
  return `${F?`<details class="front" data-uxk="${esc(F.k)}"${F.open?' open':''}><summary class="front-h">`:'<article class="front"><div class="front-h">'}<span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span>
    <span class="front-nm"><b>${esc(x.n.name)}</b><span class="front-meta">${meta}</span></span><span class="front-chips">${chips.join('')}</span>${F?F.line+'</summary>':'</div>'}
    <div class="front-b"><dl class="wr3-dl">${figs.map(f=>`<div><dt>${esc(f.k)}</dt><dd${f.down?' class="down"':''}>${f.v}</dd></div>`).join('')}</dl>
    ${warControls(x)}
    <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="map-open" data-id="${esc(x.id)}">Open the front on the map</button></div>
    ${bill.length?`<p class="bill">${bill.map(t=>`<span>${t}</span>`).join('')}</p>`:''}</div>${F?'</details>':'</article>'}`;
}
/* an ally's war this nation has not joined: the list, the wording and the control come from the Wars tab's
   own helpers (allyWars), so the two pages cannot drift apart */
function woJoins(T,now){
  return allyWars().map(j=>`<article class="front calm"><div class="front-h"><span class="mflag">${flagSVG(j.x.n.flag,'Flag of '+j.x.n.name)}</span>
      <span class="front-nm"><b>${esc(j.x.n.name)}</b><span class="front-meta">${allyWarMeta(j)}</span></span>
      <span class="front-chips"><span class="chip">Ally’s war</span></span></div>
      <div class="front-b"><div class="row">${allyWarCtl(j,now)}<button class="btn ghost" data-act="map-open" data-id="${esc(j.x.id)}">Open on the map</button></div></div></article>`).join('');
}
/* every enemy hex within reach, priced once and ranked, so a target is chosen and not hunted for */
let woTgMemo={T:null,k:'',v:null};
function woTargets(T){
  const mi=T.byId[myId()];if(mi===undefined)return [];
  const fr=frontier(T),k=fr.size+'|'+Math.floor(Date.now()/30000);
  if(woTgMemo.T===T&&woTgMemo.k===k&&woTgMemo.v)return woTgMemo.v;
  const out=[];
  for(const [c,reach] of fr){const bi=T.owner[c];if(!(bi>=0)||!T.list[bi])continue;let od=null;try{od=battle(T,c,mi,bi,reach);}catch(e){}if(od)out.push({c,bi,od,reach});}
  out.sort((a,b)=>b.od.p-a.od.p||a.c-b.c);
  woTgMemo={T,k,v:out};return out;
}
const WO_SHOW=8;
/* which way a hex lies from the capital: hexes of one landmass share its name, so the row says where it is.
   Map coordinates run down the screen, so north is the smaller y. */
const WO_DIRS=['east','south-east','south','south-west','west','north-west','north','north-east'];
function woBearing(from,to){
  const dx=MAP.cx[to]-MAP.cx[from],dy=MAP.cy[to]-MAP.cy[from];
  if(!dx&&!dy)return '';
  return WO_DIRS[Math.round(Math.atan2(dy,dx)/(Math.PI/4)+8)%8];
}
function woTargetCard(T,now){
  const rows=woTargets(T),rd=readiness(S.nation,now);
  if(!rows.length)return `<section class="st-card wo-card"><h3 class="st-h">The front, by the odds</h3><p class="hint">${esc(OUT_OF_REACH)}</p></section>`;
  const shown=rows.slice(0,WO_SHOW),rest=rows.length-shown.length;
  const li=shown.map((r,k)=>{
    const x=T.list[r.bi],p=Math.round(r.od.p*100),cls=r.od.p>=0.6?'':r.od.p>=0.35?' fair':' poor',why=[];
    /* hexes of one landmass share a name, so each row says how far off it is */
    const cap=T.list[T.byId[myId()]].cap,d=hexDist(cap,r.c),bg=woBearing(cap,r.c);
    why.push(`${d} ${d===1?'hex':'hexes'}${bg?' '+bg:''} of ${S.nation.capital}`);
    if(T.isCap[r.c])why.push('their capital');
    if(r.od.terr>1)why.push(`defender +${Math.round((r.od.terr-1)*100)}% for the ${MAP.T[r.c]===4?'mountains':'hills'}`);
    if(r.reach&&r.reach.gap)why.push(`${r.reach.gap} ${r.reach.gap===1?'hex':'hexes'} of open ground`);
    if(r.reach&&r.reach.amph&&!pol(S.nation).navalFleet)why.push('by sea');
    if(r.od.attHelp.length)why.push(`${list(r.od.attHelp.map(h=>h.name))} ${r.od.attHelp.length===1?'joins':'join'} the assault`);
    if(r.od.defHelp.length)why.push(`${list(r.od.defHelp.map(h=>h.name))} ${r.od.defHelp.length===1?'helps':'help'} defend it`);
    return `<li><span class="tg-n"><b>${esc(terrName(r.c))} on ${esc(landName(r.c))}</b><span>${esc([x.n.name].concat(why).join(' · '))}</span></span>
      <span class="tg-o"><span class="tg-bar${cls}"><i style="width:${p}%"></i></span><span class="tg-p">${p}%</span></span>
      <button class="btn ${k?'ghost':'danger solid'} sm" data-act="wo-target" data-c="${r.c}">Target</button></li>`;}).join('');
  return `<section class="st-card wo-card"><h3 class="st-h">The front, by the odds</h3>
    <p class="hint">Every enemy hex your army can reach. Your army reaches 3 hexes past your border or your allies’.</p>
    <ul class="tg">${li}</ul>
    <p class="hint" style="margin-top:12px">${rest?`${rest} more ${rest===1?'hex is':'hexes are'} within reach. `:''}${conqCap(S.nation)?esc(conqCap(S.nation)):rd.r<1?`Your army is not ready. The next readiness point arrives in ${esc(fmtDur(rd.next))}.`:`An attack uses 1 readiness point. You have ${rd.r} of ${rd.max}.`}</p>${gsMeter(S.nation)}<p class="hint">Captured cities: <b>${cqHeld(S.nation)} of ${cqCap(S.nation)}</b>.${cqFull(S.nation)?' There is no room to keep another.':''}</p></section>`;
}
/* what the war layer draws, in words, so it reads with the layer off and by a screen reader */
function woGroundItems(T,now){
  const me=myId(),mi=T.byId[me],n=S.nation,items=[];
  try{for(const s of wrSiegesOn(me,now)){const at=wrSiegeReady(s);items.push(['siege',`<b>Your capital is under siege.</b> ${esc(s.an||nameOf(s.a))}’s final assault can come ${now<at?`from ${esc(peaceWhen(at,now))}`:'at any moment'}.`]);}}catch(e){}
  try{if(S.mode==='world')for(const x of WR.docs.values()){
    if(x.a!==me||x.st!=='on')continue;const s=wrSiege(me,x.d,now);if(!s||s!==x)continue;const at=wrSiegeReady(s);
    items.push(['siege',`<b>Your army besieges ${esc(s.dn||nameOf(s.d))}’s capital.</b> The final assault can go in ${now<at?`from ${esc(peaceWhen(at,now))}`:'now'}.`]);}}catch(e){}
  let fought=0,raided=0;
  try{if(T.tk)for(let c=0;c<MAP.N;c++)if(T.occ[c]&&now-T.tk[c]<DAY&&(T.owner[c]===mi||T.orig[c]===mi))fought++;}catch(e){}
  try{for(const c of wrRaided(T,now))if(T.owner[c]===mi)raided++;}catch(e){}
  let forts=0;try{forts=Object.keys(wrForts(n,now)).length;}catch(e){}
  const mem=Array.isArray(n.mem)?n.mem.length:0;
  if(fought)items.push(['bt',`<b>${fought} ${fought===1?'hex was':'hexes were'}</b> fought over today.`]);
  if(raided)items.push(['raid',`<b>${raided} of your ${raided===1?'hexes was':'hexes were'} raided</b> and ${raided===1?'yields':'yield'} nothing until tomorrow.`]);
  if(forts)items.push(['fort',`<b>${forts} of your hexes ${forts===1?'is':'are'} fortified.</b>`]);
  if(mem)items.push(['mem',`<b>${mem} war ${mem===1?'memorial stands':'memorials stand'}</b> in your capital.`]);
  return items;
}
function woGround(T,now,items=woGroundItems(T,now)){
  if(!items.length)return '';
  return `<section class="st-card wo-card"><h3 class="st-h">On the ground</h3><ul class="wo-g">${items.map(([k,t])=>`<li><i class="lg-wr3 lg-wr3-${k}"></i><span>${t}</span></li>`).join('')}</ul>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="war-front">Open the war map</button></div></section>`;
}
function woCities(){
  let U=null;try{U=wrUnrest();}catch(e){}
  if(!U||!U.at||(!U.complain.length&&!U.strike.length))return '';
  const li=U.strike.map(ct=>`<li><span><b>${esc(ct.nm)}</b> is on strike and produces nothing.</span></li>`)
    .concat(U.complain.map(ct=>`<li><span><b>${esc(ct.nm)}</b> is restless.</span></li>`)).join('');
  return `<section class="st-card wo-card"><h3 class="st-h">Cities at war</h3><ul class="wo-g">${li}</ul>
    <p class="hint" style="margin-top:10px">A city at war whose mood falls under ${STRIKE_AT} stops work. While cities complain, war edicts land on your desk.</p></section>`;
}
function woReports(){
  const n=S.nation,rep=(Array.isArray(n.wrp)?n.wrp:[]).slice().reverse().slice(0,6);
  return `<section class="st-card wo-card"><h3 class="st-h">War reports</h3>${rep.length?`<ul class="wr3-reps">${rep.map(r=>wr3ReportHTML(r,true)).join('')}</ul>`:'<p class="muted">No war of yours has ended yet.</p>'}${warPicker()}</section>`;
}
function warOfficeView(now){
  const n=S.nation;now=now||Date.now();
  const head='<header class="vh"><p class="eyebrow">Ministry of war</p><h1>The war office</h1>';
  if(!n||cellOf(n.loc)<0)return `${head}<p>${esc((n&&n.name)||'Your nation')} is not on the map yet, so it has no army in the field.</p></header>`;
  const T=territory(),mi=T.byId[myId()];
  if(mi===undefined)return `${head}<p>${esc(n.name)} holds no land, so it has no front.</p></header>`;
  const en=enemies(),joins=woJoins(T,now);
  const lede=en.length?`${en.length===1?'One war is':en.length+' wars are'} on. Everything the army can tell you is here; the map is where you strike.`
    :joins?'You are at peace, though an ally of yours is not.':'You are at peace with everyone. The army drills, and the front is quiet.';
  const left=en.length?`<h2 class="h2">Fronts</h2>${en.map(x=>woFront(x,T,now)).join('')}${joins}${woTargetCard(T,now)}`
    :joins?`<h2 class="h2">Fronts</h2>${joins}`:'';
  return `${head}<p>${lede}</p></header>${woStrip(now)}
    <div class="wo-grid"><div>${left}</div><div>${woGround(T,now)}${woCities()}${wwCard(now)}${woReports()}</div></div>`;
}

/* ── veterans and memorials: two edicts after a war ── */
const WAR3_ISSUES=[
{id:'wr-home',c:'world',t:'Coming Home',q:'The war with {WARFOE} is over, and the troop trains are pulling into {CAP}. Thousands of soldiers are stepping onto the platforms with their kitbags and their medals, into the arms of their families, and into a country that has to decide what it owes them.',o:[
 {t:'“A pension for every one of them,” says Welfare Minister {HEA}. “They kept their promise to the nation. Now the nation keeps its promise to them.”',e:{happy:3,mil:1,equal:1,wvet:'pen'},fx:'every veteran of the war draws a pension, paid in food and goods for a month'},
 {t:'“Keep them in uniform for a while,” says Defence Minister {DEF}. “A reserve of men and women who have seen battle is worth ten new recruits. Pay them to drill on weekends.”',e:{mil:3,civil:-1,wvet:'res'},fx:'the veterans of the war stand in a reserve, ready to march at a day’s notice'},
 {t:'“Thank them, and let them go home,” says Finance Minister {FIN}. “The factories need hands. A medal and a train ticket, and back to civilian life.”',e:{econ:2,happy:-2,crime:1},fx:'the veterans of the war went back to their old jobs with a medal and a train ticket'}]},
{id:'wr-memorial',c:'culture',t:'Lest We Forget',q:'The war with {WARFOE} cost {N} dearly. A committee of veterans and widows has asked for a memorial in {CAP}, a place where the names of the fallen can be read, and where the nation can gather every year to remember them.',o:[
 {t:'“Build it in stone, in the heart of the capital,” says Culture Minister {CUL}. “Every name carved, and a flame that never goes out. A nation that forgets its dead deserves to lose its next war.”',e:{culture:3,relig:1,happy:2,wmem:1,dmst:{timber:-60,goods:-40,iron:-20}},fx:'a stone memorial with every name of the fallen stands in the heart of {CAP}'},
 {t:'“A plaque at the railway station,” says Finance Minister {FIN}. “Where they left and where they came home. Modest, dignified, and paid for by public subscription.”',e:{culture:1,happy:1,wmem:1,dmst:{goods:-15}},fx:'a bronze plaque at the station in {CAP} lists the names of the fallen'},
 {t:'“The best memorial is a peace that lasts,” says Foreign Minister {FOR}. “Spend the money on the living, and on making sure we never need another.”',e:{happy:-1,wealth:1,mil:-1},fx:'{N} built no memorial, and spent the money on the living'}]}];
/* the capital taken: fifteen edicts, one for each capital this nation takes (cqDue); {FALLCAP} the capital, {FALLEN} its
   nation. cqc takes it over as a city of this nation ('keep' its name, 'new' named after our capital), cqb keeps its
   finished buildings, cqr razes it; gwall moves goodwill with every other player nation of the region. Each offers both
   to take it over and to raze it (30 November 2026: a player looked for the raze the guide promised and found none, as
   only two of the fifteen had one; the others gained it as a fourth answer, so the answers given keep their numbers) */
const CQ_ISSUES=[
{id:'cq-keys',c:'world',t:'The Keys to {FALLCAP}',q:'The last mayor of {FALLCAP} walked out through the broken gates this morning, alone, carrying the keys of the city on a velvet cushion. He has asked to hand them to whoever now speaks for {N}.',o:[
 {t:'“Take the keys, and the city with them,” says Defence Minister {DEF}. “Raise our flag over the town hall. {FALLCAP} is a city of {N} now, buildings and all.”',e:{mil:2,culture:1,cqc:'keep',cqb:1},fx:'{FALLCAP} is a city of {N}, and its town hall flies our flag'},
 {t:'“Give the keys back,” says Foreign Minister {FOR}. “Let them govern themselves under our protection. The whole region is watching how we treat the defeated.”',e:{gwall:5,pol:2,happy:1},fx:'the keys of {FALLCAP} were handed back to its people, and the region took note'},
 {t:'“Keep the keys, empty the treasury, and go home,” says Finance Minister {FIN}. “A city costs money. A treasury pays.”',e:{wealth:2,corrupt:2,gwall:-3,dmst:{goods:80,iron:30}},fx:'the treasury of {FALLCAP} was carried off to {CAP}, and the city left to fend for itself'},
 {t:'“Take the keys, then burn the gates they open,” says the {L}. “{FALLEN} will never have a capital to come home to.”',e:{mil:2,happy:-1,gwall:-5,cqr:1},fx:'{FALLCAP} was razed, and its keys hang in the war museum of {CAP}'}]},
{id:'cq-name',c:'culture',t:'A New Name for {FALLCAP}?',q:'The sign painters of {CAP} want to know what to paint on the road signs. {FALLCAP} was the capital of {FALLEN} for as long as anyone can remember. Now it is ours.',o:[
 {t:'“Leave the old name,” says Culture Minister {CUL}. “People have called it {FALLCAP} for centuries. Changing a name changes nothing that matters.”',e:{culture:2,happy:1,cqc:'keep',cqb:1},fx:'{FALLCAP} kept its old name, and became a city of {N}'},
 {t:'“Name it after our own capital,” says the {L}. “New {CAP}. Every map in the region will know whose city it is.”',e:{mil:1,civil:-2,cqc:'new',cqb:1},fx:'{FALLCAP} is now New {CAP}, a city of {N}'},
 {t:'“No name at all,” says Defence Minister {DEF}. “Leave the ruins standing, nameless. Let them speak for themselves.”',e:{mil:1,culture:-1},fx:'the ruins of {FALLCAP} were left nameless, as a warning'},
 {t:'“Strike it off the maps,” says Defence Minister {DEF}. “Raze it, plough the streets, and let the name go with it.”',e:{mil:2,culture:-2,gwall:-5,cqr:1},fx:'{FALLCAP} was razed and struck off every map of {N}'}]},
{id:'cq-fire',c:'world',t:'{FALLCAP} Is Burning',q:'Fires broke out across {FALLCAP} in the night after the assault. Nobody knows who started them. The fire brigade of {CAP} is ready to go, and so is the army, which has other ideas.',o:[
 {t:'“Put the fires out and save what we can,” says Interior Minister {INT}. “Every building that stands tomorrow is a building we will not have to build.”',e:{happy:1,safety:1,cqc:'keep',cqb:1,dmst:{timber:-40,goods:-20}},fx:'the fire brigade saved {FALLCAP}, which is now a city of {N}'},
 {t:'“Let it burn,” says Defence Minister {DEF}. “It was their capital, not ours. Nothing will ever rise from those ashes to threaten us again.”',e:{mil:2,happy:-1,env:-2,gwall:-5,cqr:1},fx:'{FALLCAP} burned to the ground, and {N} let it'},
 {t:'“Save the archives and let the rest go,” says Science Minister Ottoline Vash. “Buildings can be rebuilt. Three centuries of records cannot.”',e:{culture:3,sci:2},fx:'the archives of {FALLCAP} were saved, and the city left in ruins'}]},
{id:'cq-refugees',c:'society',t:'The Road Out of {FALLCAP}',q:'Thousands of people are leaving {FALLCAP} on foot, with handcarts and prams, heading for the border. The border guards of {N} have telephoned {CAP} to ask what they should do.',o:[
 {t:'“Turn them round, gently, and let them go home,” says Welfare Minister {HEA}. “{FALLCAP} is ours now, and so are they. A city needs its people.”',e:{equal:1,happy:-1,cqc:'keep',cqb:1},fx:'the people of {FALLCAP} went home to a city of {N}'},
 {t:'“Open the border,” says Foreign Minister {FOR}. “They have lost their country. They should not lose their lives as well.”',e:{equal:2,happy:1,gwall:3},fx:'{N} opened its border to the refugees of {FALLCAP}, and left the city empty'},
 {t:'“Close the roads,” says Interior Minister {INT}. “They are not our problem. We did not invite them.”',e:{safety:2,mil:1,equal:-3,gwall:-4},fx:'the roads out of {FALLCAP} were closed, and the city left to the ruins'},
 {t:'“Let them go, and pull the empty city down behind them,” says Defence Minister {DEF}. “Nobody comes back to a heap of stones.”',e:{mil:1,culture:-2,gwall:-5,cqr:1},fx:'{FALLCAP} was pulled down once its people had gone'}]},
{id:'cq-garrison',c:'world',t:'A Garrison for {FALLCAP}',q:'The army is holding {FALLCAP}, but it cannot hold it for ever. General staff want to know how many soldiers to leave behind, and who should be in charge once the shooting has stopped.',o:[
 {t:'“A full garrison and a military governor,” says Defence Minister {DEF}. “The city is ours, and it will stay ours.”',e:{mil:2,civil:-2,cqc:'keep',cqb:1},fx:'{FALLCAP} is a city of {N} under a military governor'},
 {t:'“A token force, and a civilian mayor,” says Interior Minister {INT}. “Soldiers on every corner make enemies. A good mayor makes citizens.”',e:{happy:1,civil:1,cqc:'keep'},fx:'{FALLCAP} became a city of {N} with a civilian mayor, its old buildings torn down and begun again'},
 {t:'“No garrison,” says Finance Minister {FIN}. “We have the land. The ruins can stay ruins.”',e:{mil:-1,gwall:2},fx:'the army withdrew from {FALLCAP}, and left it in ruins'},
 {t:'“No garrison, and no city to garrison,” says the {L}. “Level it, and march the army home over the rubble.”',e:{mil:2,happy:-1,gwall:-5,cqr:1},fx:'the army levelled {FALLCAP} on its way home'}]},
{id:'cq-treasures',c:'culture',t:'The Treasures of {FALLCAP}',q:'In the cellars of the old palace of {FALLEN}, soldiers have found crates of paintings, crowns, tapestries and a stuffed bear wearing a sash. A curator from {CAP} is on the next train.',o:[
 {t:'“Bring everything to our national museum,” says Culture Minister {CUL}. “Our people paid for this war. Let them see what it won.”',e:{culture:4,tour:2,gwall:-3,dmst:{goods:40}},fx:'the treasures of {FALLCAP} hang in the national museum of {N}, the bear included'},
 {t:'“Leave them where they belong,” says the curator, Imogen Thale. “Keep the city, and keep its treasures in it. A museum in {FALLCAP} will bring visitors from all over the region.”',e:{culture:2,tour:1,cqc:'keep',cqb:1},fx:'{FALLCAP} became a city of {N}, its treasures still in its palace'},
 {t:'“Sell them abroad,” says Finance Minister {FIN}. “Paintings do not win wars. Money does.”',e:{wealth:2,econ:1,culture:-2,dmst:{goods:100}},fx:'the treasures of {FALLCAP} were sold at auction abroad'},
 {t:'“Take the treasures, then raze the palace that kept them,” says Defence Minister {DEF}. “A palace is a place to plot a return.”',e:{mil:2,culture:1,gwall:-6,cqr:1,dmst:{goods:20}},fx:'the treasures of {FALLCAP} went to {CAP}, and the city was razed behind them'}]},
{id:'cq-statue',c:'culture',t:'The Statue in the Square',q:'A bronze statue of the founder of {FALLEN} still stands in the main square of {FALLCAP}, one arm raised towards the horizon. Somebody has hung a sign round its neck that says “LOST”.',o:[
 {t:'“Pull it down, and put up one of our own,” says the {L}. “New statue, new city, new name. New {CAP}.”',e:{mil:1,pol:-1,cqc:'new',cqb:1},fx:'the founder of {FALLEN} came down, and New {CAP} put up a statue of its own'},
 {t:'“Leave it standing,” says Culture Minister {CUL}. “Let the city remember who built it. Remembering is not the same as regretting.”',e:{culture:2,gwall:2,cqc:'keep',cqb:1},fx:'the founder of {FALLEN} still stands in the square of {FALLCAP}, now a city of {N}'},
 {t:'“Melt it down,” says Defence Minister {DEF}. “That is two tonnes of good bronze. The foundries need it.”',e:{mil:2,culture:-2,dmst:{iron:40}},fx:'the statue of the founder of {FALLEN} was melted down, and the city left in ruins'},
 {t:'“Pull the statue down, and the city after it,” says the {L}. “Leave {FALLEN} nothing to raise its arm towards.”',e:{mil:2,culture:-2,gwall:-5,cqr:1},fx:'the founder of {FALLEN} came down, and {FALLCAP} after him'}]},
{id:'cq-council',c:'gov',t:'The City Council of {FALLCAP}',q:'The city council of {FALLCAP} met this morning, as it has every Monday for two hundred years, and voted to ask whether it may go on meeting. The motion passed eleven to nil, with one abstention.',o:[
 {t:'“Let the council go on, under our governor,” says Interior Minister {INT}. “They know where the drains are. We do not.”',e:{pol:2,civil:1,cqc:'keep',cqb:1},fx:'the council of {FALLCAP} still meets on Mondays, now as a city of {N}'},
 {t:'“Dissolve it,” says Defence Minister {DEF}. “Our officials will run the city. One government is enough.”',e:{civil:-3,corrupt:1,cqc:'keep',cqb:1},fx:'the council of {FALLCAP} was dissolved, and officials from {CAP} run the city'},
 {t:'“Let them run a free city, if they swear never to arm,” says Foreign Minister {FOR}. “We keep the land around it. They keep their Mondays.”',e:{gwall:5,happy:1},fx:'{FALLCAP} was left to its council, unarmed, and the land around it kept by {N}'},
 {t:'“Dissolve the council, and the city with it,” says Defence Minister {DEF}. “No council, no city, no more Mondays.”',e:{mil:2,civil:-2,gwall:-5,cqr:1},fx:'{FALLCAP} was razed, and its council met for the last time on a heap of stones'}]},
{id:'cq-salt',c:'world',t:'Salt the Earth?',q:'A group of senior officers has written to the newspapers demanding that {FALLCAP} be razed to the ground, so that {FALLEN} can never rise there again. The letter has eighty signatures and one very large signature at the bottom.',o:[
 {t:'“They are right. Raze it,” says Defence Minister {DEF}. “Every stone. And bring home anything worth carrying.”',e:{mil:3,happy:-2,gwall:-8,cqr:1,dmst:{iron:30,timber:30}},fx:'{FALLCAP} was razed to the ground, stone by stone'},
 {t:'“Rebuild it as our own,” says Public Works Minister {WRK}. “Clear the rubble, lay new streets. A city of {N} from the foundations up.”',e:{culture:1,econ:1,cqc:'keep',dmst:{timber:-60}},fx:'{FALLCAP} was cleared and rebuilt from the foundations as a city of {N}'},
 {t:'“Leave it exactly as it stands,” says Interior Minister {INT}. “A broken capital is a better warning than an empty field.”',e:{safety:2,mil:1},fx:'the ruins of {FALLCAP} were left standing, as a warning to the region'}]},
{id:'cq-trade',c:'econ',t:'Merchants at the Gates',q:'The war is barely over and the merchants have already arrived. Traders from all over the region are camped outside {FALLCAP} with wagons of cloth, grain and tinned peaches, waiting to see who will let them in.',o:[
 {t:'“Make it a free port under our flag,” says Finance Minister {FIN}. “Low duties, open gates. In five years {FALLCAP} will pay for the whole war.”',e:{econ:3,wealth:1,cqc:'keep',cqb:1},fx:'{FALLCAP} is a free port of {N}, and the merchants are inside the gates'},
 {t:'“Sell them trading licences,” says a Treasury official, opening a fresh ledger. “One per wagon. Cash only.”',e:{corrupt:2,dmst:{goods:60},cqc:'keep'},fx:'{FALLCAP} became a city of {N}, and every wagon at its gates paid for a licence'},
 {t:'“Keep them out until the wounds have healed,” says Defence Minister {DEF}. “A city full of strangers is a city full of spies.”',e:{mil:1,econ:-1,safety:1},fx:'the gates of {FALLCAP} stayed shut, and the city in ruins'},
 {t:'“Turn the merchants away and raze the walls,” says Defence Minister {DEF}. “No market, no city, no spies.”',e:{mil:2,econ:-1,gwall:-5,cqr:1},fx:'{FALLCAP} was razed, and the merchants went home with their tinned peaches'}]},
{id:'cq-faith',c:'society',t:'The Cathedral of {FALLCAP}',q:'The great cathedral of {FALLCAP} came through the siege with nothing worse than a cracked window. Its bishop has asked to see the {L}, in person, and has made it clear that he will wait as long as it takes.',o:[
 {t:'“Protect it, and keep the city with it,” says Culture Minister {CUL}. “Nothing wins hearts like a conqueror who leaves the bells alone.”',e:{relig:3,happy:1,cqc:'keep',cqb:1},fx:'the cathedral of {FALLCAP} still rings its bells, now in a city of {N}'},
 {t:'“It will be our cathedral now,” says the {L}. “Our clergy, our hymns, our name over the door. New {CAP}.”',e:{relig:2,civil:-3,cqc:'new',cqb:1},fx:'the cathedral of {FALLCAP} sings the hymns of {N}, in a city now called New {CAP}'},
 {t:'“Take it down for its stone,” says Public Works Minister {WRK}. “The finest stone in the region, and we need a new bridge.”',e:{relig:-3,econ:1,dmst:{timber:40,iron:20}},fx:'the cathedral of {FALLCAP} was taken down for its stone'},
 {t:'“Raze it all, cathedral and city,” says the {L}. “Their saints did not save them. Leave nothing standing to pray in.”',e:{mil:2,relig:-3,gwall:-6,cqr:1},fx:'{FALLCAP} was razed, cathedral and all'}]},
{id:'cq-school',c:'welfare',t:'The University of {FALLCAP}',q:'The University of {FALLCAP} is the oldest in the region. Its professors are still in their offices, its students are still in the library, and its rector has sent {N} a very polite letter asking whether term will start on time.',o:[
 {t:'“Keep it open, and the city with it,” says Education Minister Bartholomew Quist. “A university is worth ten fortresses.”',e:{edu:3,sci:2,cqc:'keep',cqb:1},fx:'term started on time at the University of {FALLCAP}, now a city of {N}'},
 {t:'“Bring the professors to {CAP},” says Science Minister Ottoline Vash. “The best minds of {FALLEN} can teach our students now.”',e:{edu:2,sci:3,gwall:-2},fx:'the professors of {FALLCAP} teach in {CAP} now, and the old university stands empty in the ruins'},
 {t:'“Close it,” says Interior Minister {INT}. “Their teaching made them our enemies. Keep the city, and teach it our way.”',e:{civil:-3,edu:-2,mil:1,cqc:'keep'},fx:'the University of {FALLCAP} was closed, and the city rebuilt as one of {N}'},
 {t:'“Raze it, books and all,” says Defence Minister {DEF}. “Their schools taught them to fight us. Let them start again somewhere else.”',e:{mil:2,edu:-1,culture:-2,gwall:-6,cqr:1},fx:'{FALLCAP} was razed, its old university with it'}]},
{id:'cq-prisoners',c:'rights',t:'The Prisoners of {FALLCAP}',q:'Some four thousand soldiers of {FALLEN} laid down their arms when {FALLCAP} fell. They are sitting in a football stadium on the edge of the city, eating rations from {N} and asking what happens next.',o:[
 {t:'“Send them home to rebuild their city, as our citizens,” says Welfare Minister {HEA}. “Soldiers with a city to rebuild have no time to fight.”',e:{happy:1,equal:1,cqc:'keep',cqb:1},fx:'the soldiers of {FALLEN} went home to rebuild {FALLCAP} as a city of {N}'},
 {t:'“Put them to work on our roads,” says Public Works Minister {WRK}. “Two years of honest labour, then they may go.”',e:{econ:2,equal:-2,crime:1,dmst:{goods:30}},fx:'the prisoners of {FALLCAP} are building roads for {N}'},
 {t:'“Exchange them with what is left of their government in exile,” says Foreign Minister {FOR}. “It costs us nothing, and the region will remember it.”',e:{gwall:4,pol:2},fx:'the prisoners of {FALLCAP} were exchanged with the government of {FALLEN} in exile'},
 {t:'“Raze the city before the gates are opened,” says the {L}. “Let them go home, and find no home to go to.”',e:{mil:2,equal:-1,gwall:-6,cqr:1},fx:'the prisoners of {FALLCAP} were set free to find their city razed'}]},
{id:'cq-holiday',c:'culture',t:'The Day {FALLCAP} Fell',q:'A member of parliament has proposed that the day {FALLCAP} fell become a national holiday in {N}, with parades, fireworks and a day off work. The bill has more supporters than the parliament has seats.',o:[
 {t:'“A holiday of victory, and {FALLCAP} a city of ours to celebrate it in,” says the {L}.',e:{happy:2,mil:1,gwall:-2,cqc:'keep',cqb:1},fx:'the day {FALLCAP} fell is a national holiday in {N}, celebrated in the city itself'},
 {t:'“A day of reconciliation instead,” says Foreign Minister {FOR}. “Both peoples in one city, remembering together.”',e:{gwall:4,happy:1,culture:1,cqc:'keep'},fx:'the day {FALLCAP} fell is a day of reconciliation in {N}, and in the city rebuilt together'},
 {t:'“No holiday,” says Interior Minister {INT}. “War is nothing to celebrate, and the ruins are reminder enough.”',e:{pol:1},fx:'{N} declared no holiday, and left the ruins of {FALLCAP} as they stand'},
 {t:'“A holiday of victory, with a bonfire to match,” says Defence Minister {DEF}. “Raze {FALLCAP}, and let the fireworks light the rubble.”',e:{mil:2,happy:1,gwall:-6,cqr:1},fx:'the day {FALLCAP} fell is a national holiday in {N}, and the city was razed for the first one'}]},
{id:'cq-settlers',c:'society',t:'Settlers for {FALLCAP}',q:'Hundreds of families from {N} have written to the government asking for houses in {FALLCAP}. Rents there are low, the views are excellent, and the previous owners are not expected back.',o:[
 {t:'“Send the settlers, and make it our own city from scratch,” says Welfare Minister {HEA}. “New {CAP}, built by our families.”',e:{happy:1,cqc:'new',dmst:{food:-40,goods:-20}},fx:'settlers from {N} moved into {FALLCAP}, rebuilt as New {CAP}'},
 {t:'“Let the old inhabitants keep their homes, under our flag,” says Interior Minister {INT}. “Settlers would only start a second war.”',e:{equal:2,cqc:'keep',cqb:1},fx:'the people of {FALLCAP} kept their homes in what is now a city of {N}'},
 {t:'“Leave it empty,” says Environment Minister Wren Holloway. “Let the forest take it back. The land is enough.”',e:{env:2},fx:'{FALLCAP} was left empty, and the forest is taking it back'},
 {t:'“No settlers and no city,” says Defence Minister {DEF}. “Raze it to the ground, and keep the land for the army.”',e:{mil:2,happy:-1,gwall:-5,cqr:1},fx:'{FALLCAP} was razed to the ground, and the land kept for the army'}]}];
WAR3_ISSUES.splice(WAR3_ISSUES.length,0,...CQ_ISSUES);
for(const is of WAR3_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* the war these edicts are about: the latest report after n.vck, with battles fought ({WARFOE} is its enemy) */
function wr3VetDue(n,now){
  if(OBS||!n||n.npc||!Array.isArray(n.inbox)||S.mode==='readonly')return null;
  if(n.inbox.some(x=>x&&(x.id==='wr-home'||x.id==='wr-memorial')))return null;
  const L=(Array.isArray(n.wrp)?n.wrp:[]).filter(r=>r.t1>(+n.vck||0)&&r.a>=3);if(!L.length)return null;
  const r=L[L.length-1],asked=(n.answered||[]).filter(a=>a.t>r.t1);
  /* each arrives at the moment it became due, the same on every draw of the desk (at now, its card would not open) */
  if(!asked.some(a=>a.id==='wr-home'))return {id:'wr-home',at:Math.min(now,r.t1||now),war:r};
  const home=asked.find(a=>a.id==='wr-home');
  if(!asked.some(a=>a.id==='wr-memorial')&&(r.p>=0.05||r.ls>=1||r.a>=10)&&now-home.t>12*3600000)return {id:'wr-memorial',at:home.t+12*3600000,war:r};
  return null;
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP)due=wr3VetDue(m,now);}catch(e){console.warn('veterans',e);}if(!due)return m;
  const out=m===n?clone(m):m;out.inbox.push({id:due.id,at:due.at});if(due.id==='wr-memorial'||!(due.war.p>=0.05||due.war.ls>=1||due.war.a>=10))out.vck=due.war.t1;return out;
})(syncInbox);
/* {WARFOE}: the enemy of the war the veterans came home from */
function wr3LastFoe(n){const L=Array.isArray(n&&n.wrp)?n.wrp:[];return L.length?L[L.length-1].nm:'the enemy';}
fill=(f=>function(s,n){if(typeof s==='string'&&s.includes('{WARFOE}'))s=s.split('{WARFOE}').join(wr3LastFoe(n||S.nation));return f.apply(this,[s,...[].slice.call(arguments,1)]);})(fill);
applyEffects=(f=>function(n,e){
  if(e&&n&&!n.npc&&(e.wvet||e.wmem)){e=Object.assign({},e);const now=Date.now();
    if(e.wvet==='pen'||e.wvet==='res')n.vet={k:e.wvet,t:now,u:now+VET_MS};
    if(e.wmem)n.mem=(Array.isArray(n.mem)?n.mem:[]).concat({t:now,nm:wr3LastFoe(n)}).slice(-12);
    delete e.wvet;delete e.wmem;}
  return f.call(this,n,e);
})(applyEffects);

/* ── the record of it all: log lines, the bell, the Dispatch, the clicks ── */
logLine=(f=>function(l,n,id){if(l&&l.k==='wrep')return `The war with ${l.b} ended: ${String(WR3_RES[l.fx]||'it is over').toLowerCase()}.`;return f.apply(this,arguments);})(logLine);
Object.assign(ST_LOG,{wrep:['war','The war with {b} ended ({fx})']});
Object.assign(NOTIF_K,{wrep:'War office'});
NOTIF_SOURCES.push((n,now)=>{const out=[];for(const r of (Array.isArray(n&&n.wrp)?n.wrp:[]))if(now-r.t1<7*DAY)out.push({t:r.t1,k:'war',kl:'War office',txt:`The war with ${r.nm} is over: ${WR3_RES[r.res]||'ended'}. Read the war report under Wars on your Nation page.`,go:'nation'});return out;});
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const out=[],seen=new Set();
  for(const x of allNations()){if(x.npc)continue;for(const r of (Array.isArray(x.n.wrp)?x.n.wrp:[])){if(!(r.t1>=ctx.from&&r.t1<ctx.to))continue;const key=[x.id,r.id].sort().join('|')+Math.round(r.t1/DAY);if(seen.has(key))continue;seen.add(key);
    out.push({t:r.t1,sec:'world',h:`${x.n.name} and ${r.nm}: the war is over`,b:`${WR3_HOW[r.how]||'The war has ended'} after ${Math.max(1,Math.round((r.t1-r.t0)/DAY))} days. ${x.n.name} fought ${r.a} ${r.a===1?'battle':'battles'} and won ${r.w}, took ${r.tk} ${r.tk===1?'hex':'hexes'} and lost ${r.ls}. ${r.p>0?`The war cost it ${fmtPopShort(r.p)} people. `:''}Its war office calls it ${String(WR3_RES[r.res]||'a war').toLowerCase()}.`,who:[x.id,r.id],w:6,k:'wrep:'+key});}}
  return out;
});
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b||!S.nation)return;const a=b.dataset.act;
  if(a==='wr3-br-close'){S.wrBattle=null;updateMapPanel();return;}
  if(a==='wr3-wind'){wr3WindToggle();return;}
});

