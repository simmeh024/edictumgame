/*@lazy staff*/
/* ───────── the portal, round two ─────────
   One queue of everything waiting on the staff, keys to work it, what an action would take with it before it is
   confirmed, reasons worth reusing, bans with a term, an address that says which player a page is looking at, and the
   balance page. The pages above stay as they are: this wraps them. ───────── */
const ADMR={why:'',days:0,for:'',imp:{},impPend:{},pick:0};
const ADMF={at:{}};
/* how old a page's figures are, and a refresh that means the same thing on every page */
const admAt=v=>v==='admin-triage'?TRI.at:v==='admin-balance'?BAL.at:ADM_PAGES.includes(v)?ADM.at:(ADMF.at[v]||0);
const admBusyOn=v=>v==='admin-triage'?TRI.busy:v==='admin-balance'?BAL.busy:ADM_PAGES.includes(v)?ADM.busy:ADMX.busy;
/* the pages whose figures are counted when they open: the rest (the edict catalogue, the banknote guide) have none */
const ADM_TIMED=ADM_PAGES.concat(ADM_EXTRA,'admin-triage','admin-balance');
/* One refresh on every page (owner, 25 Dec 2026: the Overview and the Regions had two, and the words differed from page to
   page: Count again, Load again, Fetch again, Read again). The pages that load their own figures, each with the action its
   own handler takes (a), whether it is at it (b), and when it last loaded (t), or what it loaded (d) where nothing keeps
   the time: admSeenAt keeps when a load first showed. A page's own "Try again" beside an error stays where the error is.
   Not here: a page that loads nothing (the edict catalogue), one that listens (the Colloquium), and Deployment
   Operations, whose line says when GitHub was last read. */
const ADM_LOADS={
  'admin-stats':()=>({a:stAdmin()?'st-refresh':'',b:ADMST.busy,t:(ADMST.d[ADMST.reg]||{}).at}),
  'admin-shop':()=>({a:'sh-refresh',b:ADSH.busy,t:(ADSH.d||{}).at}),
  'admin-feed':()=>({a:'af-refresh',b:AF.busy,t:(AF.d||{}).at}),
  'admin-watch':()=>({a:'aw-refresh',b:AW.busy,d:AW.d}),
  'admin-efo':()=>({a:'efo-refresh',b:EFO.busy,d:EFO.d}),
  'admin-roleplay':()=>rppTab()==='in'?{a:'rpp-load',b:RPP.busy,t:(RPP.d||{}).at}:{a:'rpa-load',b:RPA.busy,t:(RPA.d||{}).at},
  'admin-help':()=>({a:'admh-refresh',b:ADMH.busy,d:ADMH.d}),
  'admin-inbox':()=>portalRole()==='admin'?{a:'admi-refresh',b:ADMH.busy,d:ADMH.d}:null,
  'admin-board':()=>({a:'cba-reload',b:CBA.lbusy,d:CBA.list}),
  'admin-bugs':()=>({a:'bga-refresh',b:BGA.busy,t:BGA.at,off:!!DESK.open}),
  'admin-certamen':()=>({a:'cta-refresh',b:CTA.busy,d:CTA.d}),
  'admin-chat':()=>({a:'acx-reload',b:ACX.lbusy,d:ACX.last}),
  'admin-gone':()=>({a:'agn-reload',b:AGN.busy,t:(AGN.d||{}).at}),
  'admin-letters':()=>({a:'als-reload',b:ALS.busy,t:(ALS.d[ALS.days]||{}).at}),
  'admin-survey':()=>({a:'asv-reload',b:ASV.busy,d:ASV.d}),
  'admin-council':()=>({a:'adm-refresh-now',b:WCA.busy,t:WCA.at}),
  'admin-ambnotes':()=>({a:'adm-refresh-now',b:ABN.busy,t:ABN.at}),
  'admin-flagup':()=>({a:'fua-refresh',b:FUA.busy,t:FUA.at}),
  'admin-fading':()=>({a:'fadm-reload',b:FADE_UI.admBusy,t:(FADE_UI.adm||{}).at}),
  'admin-forbidden':()=>({a:'fbra-reload',b:FBR.busy,t:(FBR.adm||{}).at}),
  'admin-diplomacy':()=>({a:'faa-refresh',b:FAA.busy,d:FAA.d}),
  'admin-mentors':()=>({a:'adm-refresh-now',b:MTR.adm.busy,t:MTR.adm.at}),
  'admin-parpari':()=>({a:'pphe-reload',b:PPHA.busy,t:(PPHA.d||{}).now}),
  'admin-cacfg':()=>({a:'cfga-reload',b:CFGA.busy,d:CFGA.d}),
  'admin-srvpages':()=>({a:'spg-reload',b:SPGA.busy,t:(SPGA.d||{}).at})
};
const ADM_SEEN=new WeakMap();
function admSeenAt(d){if(!d||typeof d!=='object')return 0;if(!ADM_SEEN.has(d))ADM_SEEN.set(d,Date.now());return ADM_SEEN.get(d);}
/* a status label: ok (fine), warn (waiting, or worth a look), bad (trouble), on (news, or under way), or none */
function admLab(tone,words){return `<span class="chip${tone?' '+tone:''}">${esc(words)}</span>`;}
const ADM_RF_SVG='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 11a8 8 0 1 0-2.3 6.2"/><path d="M20 5v6h-6"/></svg>';
/* the line itself: when, and the button. off: a window is open over the page (the bug desk's ticket) */
function admFreshHTML(o){
  const t=+o.t||0,busy=!!o.b,stale=!t||Date.now()-t>12e4;
  return `<p class="adm-fresh adm-rfl${stale?' stale':''}"${o.off?' inert':''}><span class="adm-dot" aria-hidden="true"></span><span class="adm-rfl-t">${busy?t?'Refreshing…':'Loading…':t?`Updated ${esc(rel(t))}`:'Not loaded yet'}${o.x?` · ${esc(o.x)}`:''}</span>
    ${o.a?`<button type="button" class="adm-rf${busy?' busy':''}" data-act="${o.a}"${busy?' disabled':''}>${ADM_RF_SVG}Refresh</button>`:''}</p>`;
}
function admFresh(v){
  if(AMB_VIEWS.includes(v)){const w=AMB.busy||(!AMB.d&&!AMB.err&&ambOk());/* the first drawing comes before the load has begun */return AMB.at||w?admFreshHTML({a:'amb-refresh',b:w,t:AMB.at,x:AMB.d?ambRegName(AMB.d.reg):''}):'';}
  const L=ADM_LOADS[v];if(L){const o=L();return o?admFreshHTML({...o,t:o.t||admSeenAt(o.d)}):'';}
  if(!ADM_TIMED.includes(v)||(v==='admin-players'&&(!S.isOwner||ADMX.player)))return '';
  return admFreshHTML({a:ADM_PAGES.includes(v)?'admin-refresh':ADM_EXTRA.includes(v)?'admin-extra-refresh':'adm-refresh-now',b:admBusyOn(v),t:admAt(v)});
}
/* rows that stand in for a table while it loads, so the page does not jump when the figures land */
const admSkel=(n=6)=>`<div class="adm-skel" aria-hidden="true">${'<i></i>'.repeat(n)}</div>`;
function admRefreshNow(v){
  if(v==='admin-triage')return triLoad(true);
  if(v==='admin-balance')return balLoad(true);
  if(ADM_PAGES.includes(v)){admLoad(true);render();return;}
  if(ADM_EXTRA.includes(v))return adminExtraLoad(v,false,true);
  if(v==='admin-council')wcaLoad(true);else if(v==='admin-ambnotes')abnLoad(true);else if(v==='admin-mentors')mtaLoad(true);else return;
  render();
}
/* every page keeps when it last loaded, for the line above */
adminExtraLoad=(f=>async function(v){const r=await f.apply(this,arguments);ADMF.at[v]=Date.now();if(ADM_EXTRA.includes(S.view))render();return r;})(adminExtraLoad);
/* coming back to the portal after a while, the figures are counted again rather than left as they were */
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||!ADM_VIEWS.includes(S.view)||!portalOk(S.view))return;
  const t=admAt(S.view);if(t&&Date.now()-t>12e4)admRefreshNow(S.view);
});

/* ── what an action would take with it ── */
const ADM_IMPACT_FOR=['remove','ban','adm-remove','adm-ban'];
function admImpactBox(uid,action){
  if(!uid||!ADM_IMPACT_FOR.includes(action)||!S.isOwner)return '';
  const d=ADMR.imp[uid];
  if(!d){admImpactLoad(uid);return `<div class="adm-imp" aria-live="polite"><span>Counting what this would take…</span></div>`;}
  if(d.err)return `<p class="hint">What this would take could not be counted (${esc(d.err)}). The action itself still works.</p>`;
  const n=v=>v==null?'?':Number(v).toLocaleString('en-GB'),bits=[];
  if(d.exists)bits.push(`<span>the nation, <b>${esc(fmtPop(Number(d.pop)||0))}</b> people, <b>${n(d.claims)}</b> ${d.claims===1?'hex':'hexes'}</span>`);
  bits.push(`<span><b>${n(d.posts)}</b> ${d.posts===1?'post':'posts'}</span>`,`<span><b>${n(d.chat)}</b> chat ${d.chat===1?'line':'lines'}</span>`,`<span><b>${n(d.reports)}</b> ${d.reports===1?'ticket':'tickets'}</span>`);
  if(d.space)bits.push('<span>its Moon and Mars record</span>');
  return `<div class="adm-imp" aria-live="polite">${bits.join('')}</div><p class="hint">All of it is deleted for everyone, and it cannot be undone.</p>`;
}
async function admImpactLoad(uid){
  if(ADMR.impPend[uid]||ADMR.imp[uid])return;ADMR.impPend[uid]=true;
  try{ADMR.imp[uid]=await adminRequest({op:'impact',uid});}
  catch(e){ADMR.imp[uid]={err:e.message||e.code||'unknown error'};}
  delete ADMR.impPend[uid];if(ADM_VIEWS.includes(S.view))render();
}

/* ── the words the player is told: the reasons that come up again and again, written once and well ── */
const ADM_WHY=[['','Write my own'],['name','Offensive name, motto or flag'],['content','Offensive content'],['harassment','Harassment or bullying'],
  ['spam','Spam or advertising'],['cheating','Cheating'],['evasion','More than one nation, or dodging a ban'],['impersonation','Pretending to be staff']];
const ADM_WHY_TEXT={name:'Your nation’s name, motto or flag breaks the rules.',content:'Something you posted breaks the rules.',
  harassment:'Harassing another player breaks the rules.',spam:'Advertising or spam breaks the rules.',
  cheating:'Your nation’s records were changed to gain an advantage.',evasion:'One player may keep one nation, and a banned account may not come back.',
  impersonation:'Pretending to be Edictum staff or another player breaks the rules.'};
const ADM_BAN_DAYS=[[0,'Until I lift it'],[1,'A day'],[3,'Three days'],[7,'A week'],[30,'30 days'],[90,'90 days']];
const admDaysWord=d=>!d?'':' for '+(({1:'a day',3:'three days',7:'a week'})[d]||d+' days');
const admReportWhy=r=>r?(REPORT_WHY[r.reason]||'Reported')+(r.note?': '+r.note:'')+'.':'';
function admReasonPick(id,a){
  return `<label class="admh-lbl" for="${id}">Reason</label><select class="input" id="${id}" data-adm-why="${esc(a||'')}">${ADM_WHY.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('')}</select>`;
}
function admBanDays(id){
  return `<label class="admh-lbl" for="${id}">How long</label><select class="input" id="${id}" data-adm-days="1">${ADM_BAN_DAYS.map(([d,l])=>`<option value="${d}"${ADMR.days===d?' selected':''}>${esc(l)}</option>`).join('')}</select>
    <span class="hint">A ban with a term lifts itself when it runs out; the player is told when it ends.</span>`;
}
/* the report queue's box: the ticket's own words to begin with, a reason to pick instead, and a ban's term */
function admWhyBox(a,def){
  const k=a+'\u0000'+(def||'');
  if(ADMR.for!==k){ADMR.for=k;ADMR.why=def||'';ADMR.days=0;}
  return `<div class="adm-why">${admReasonPick('adm-why-pick',a)}<label class="admh-lbl" for="adm-why">What the player is told (kept in the audit log)</label>
    <input class="input" id="adm-why" maxlength="300" value="${esc(ADMR.why)}">${/ban/.test(a)?admBanDays('adm-ban-days'):''}</div>`;
}
document.addEventListener('input',e=>{if(e.target.id==='adm-why')ADMR.why=e.target.value;});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.admDays!=null&&/days$/.test(t.id)){ADMR.days=Number(t.value)||0;render();return;}
  if(t.id==='adm-why-pick'){const x=ADM_WHY_TEXT[t.value];if(x!=null){ADMR.why=x;render();}return;}
  if(t.id==='admin-mod-why-pick'){const x=ADM_WHY_TEXT[t.value];if(x!=null){ADMX.modReason=x;render();}return;}
});
/* a whole case closed at once (the tickets of one nation) */
async function admCloseAll(target){
  const rows=((ADM.d&&ADM.d.reports)||[]).filter(r=>(r.target||r.id)===target);
  ADM.ask=null;ADM.act='';
  try{for(const r of rows)await adminRequest({op:'moderate',action:'close_report',target:r.id,reason:'Closed moderation report'});
    ADM.act=`${rows.length} ${rows.length===1?'ticket was':'tickets were'} closed.`;}
  catch(e){ADM.act='That did not work: '+((e&&e.code)||'unknown error')+'.';}
  admLoad(true);render();
}

/* ── keys: the report queue and the queue of what needs attention are worked without the mouse ── */
const admKeysHint=(mode='reports')=>mode==='triage'
  ?`<p class="adm-keys"><kbd>J</kbd><kbd>K</kbd> move · <kbd>Enter</kbd> open it where it belongs.</p>`
  :`<p class="adm-keys"><kbd>J</kbd><kbd>K</kbd> move · <kbd>D</kbd> remove the post · <kbd>H</kbd> hide · <kbd>R</kbd> remove · <kbd>B</kbd> ban · <kbd>C</kbd> close the ticket · <kbd>Esc</kbd> cancel. All but closing ask first.</p>`;
const admTyping=()=>{const a=document.activeElement;return !!a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable);};
function admCases(){
  const list=(ADM.d&&ADM.d.reports)||[],by=new Map(),out=[];
  for(const r of list){const k=r.target||r.id;if(!by.has(k)){by.set(k,{target:k,rows:[]});out.push(by.get(k));}by.get(k).rows.push(r);}
  return out;
}
function admKeyMove(d){
  const cases=S.view==='admin-triage'?triRows():admCases();
  if(!cases.length)return;
  ADMR.pick=Math.max(0,Math.min(cases.length-1,ADMR.pick+d));render();
  setTimeout(()=>{const el=document.querySelector('.adm-rep.cur,.adm-tri li.cur');if(el)el.scrollIntoView({block:'nearest'});},0);
}
document.addEventListener('keydown',e=>{
  if(!ADM_VIEWS.includes(S.view)||!portalOk(S.view)||admTyping()||e.ctrlKey||e.metaKey||e.altKey)return;
  const onReports=S.view==='admin'||S.view==='admin-reports';
  if(e.key==='Escape'&&ADM.ask){ADM.ask=null;render();e.preventDefault();return;}
  if(e.key==='j'||e.key==='ArrowDown'){if(onReports||S.view==='admin-triage'){admKeyMove(1);e.preventDefault();}return;}
  if(e.key==='k'||e.key==='ArrowUp'){if(onReports||S.view==='admin-triage'){admKeyMove(-1);e.preventDefault();}return;}
  if(S.view==='admin-triage'&&(e.key==='Enter'||e.key===' ')){const r=triRows()[ADMR.pick];if(r){triOpen(r);e.preventDefault();}return;}
  if(!onReports)return;
  const g=admCases()[ADMR.pick];if(!g||!g.rows.length)return;
  const act={h:'adm-hide',r:'adm-remove',b:'adm-ban',c:'adm-close',d:'adm-delpost'}[e.key];
  if(!act)return;
  if(!S.isOwner&&act!=='adm-close'&&act!=='adm-delpost')return;
  e.preventDefault();admAct(act,g.rows[0].id);
});

/* ── what needs attention: every queue in the portal as one list, oldest first ── */
const TRI={at:0,busy:false};
const TRI_SRC={actnow:['Act Now','admin-inbox'],report:['Report','admin-reports'],ambnote:['Ambassador’s note','admin-ambnotes'],help:['Help query','admin-help'],mail:['Email','admin-inbox'],privacy:['Privacy request','admin-inbox'],bug:['Bug report','admin-bugs'],alert:['Alert','admin-watch'],sus:['Suspicious','admin-sus']};
function triLoad(force){
  TRI.busy=true;
  admLoad(force);
  if(force||!ABN.d)abnLoad(force);
  if(portalRole()==='admin'){if(force||!ADMH.d)admhLoad();if(force||BGA.list==null)bgaLoad();if(force||!AW.a)awLoad();}
  TRI.busy=false;TRI.at=Date.now();
}
/* every waiting thing as one row: what it is, who it is about, and how long it has waited */
function triRows(){
  const out=[],now=Date.now();
  for(const g of admCases())out.push({k:'report',id:g.target,t:Math.min(...g.rows.map(r=>r.t||now)),
    ti:g.rows[0].name||'A nation',x:`${g.rows.length===1?(REPORT_WHY[g.rows[0].reason]||g.rows[0].reason||''):g.rows.length+' reports'} · ${regName(g.rows[0].reg)}`});
  /* an ambassador saw something they could not act on: a moderator reads it before the ordinary reports */
  for(const nt of ((ABN.d&&ABN.d.waiting)||[]))out.push({k:'ambnote',id:nt.target||nt.id,t:nt.t||now,
    ti:nt.name||(ABN_KIND[nt.kind]||'A note from an ambassador'),x:`${ABN_KIND[nt.kind]||'Note'} · from ${nt.nm||'an ambassador'} · ${String(nt.x||'').slice(0,120)}`});
  if(portalRole()==='admin'){
    for(const t of ((ADMH.d&&ADMH.d.open)||[]).filter(t=>t.w!=='p'))out.push({k:'help',id:t.id,t:t.lt||t.t||now,ti:t.topic||t.tp||'A help query',x:t.nm||t.name||''});
    for(const t of admiWaiting(ADMH.d).filter(t=>!t.act))out.push({k:t.box==='privacy'?'privacy':'mail',id:t.id,t:t.lt||t.t||now,ti:t.subj||'(no subject)',x:(t.name?t.name+' · ':'')+t.email});
    for(const b of (BGA.list||[]).filter(b=>b.st==='new'))out.push({k:'bug',id:b.id,t:b.t||now,ti:b.ti||'A bug report',x:b.nm||b.name||''});
    for(const a of ((AW.a&&AW.a.alerts)||[]).filter(a=>!a.seen))out.push({k:'alert',id:a.id,t:a.t||now,ti:a.ti||'An alert',x:a.x||''});
  }
  out.sort((a,b)=>(a.t||0)-(b.t||0));
  /* Google Cloud's Act Now security notices (2026-12-17-act-now.js) go above everything, for admins and moderators */
  const act=typeof actOpen==='function'?actOpen().map(t=>({k:'actnow',id:t.id,t:t.t||now,ti:t.subj||'(no subject)',x:'A security fix to make, from '+t.email})):[];
  return act.concat(out);
}
function triOpen(r){const to=(TRI_SRC[r.k]||[])[1];if(to)go(to);}
/*@lazy-view*/
function adminTriageView(){
  const rows=triRows(),now=Date.now();
  if(!TRI.at)setTimeout(()=>triLoad(false),0);
  if(ADMR.pick>=rows.length)ADMR.pick=Math.max(0,rows.length-1);
  const waiting=portalRole()==='admin'&&(!ADMH.d||BGA.list==null||!AW.a);
  const row=(r,i)=>`<li class="${i===ADMR.pick?'cur ':''}${r.k==='actnow'?'act-row ':''}${now-r.t>DAY?'old':''}">
    <p class="adm-tri-h">${r.k==='actnow'?'<span class="act-ico" aria-hidden="true">[!]</span> ':''}<span class="chip${r.k==='actnow'?' act-chip':''}">${esc((TRI_SRC[r.k]||['Waiting'])[0])}</span> <b>${esc(String(r.ti).slice(0,120))}</b>
      <span class="adm-tri-age">waiting ${esc(rel(r.t))}</span></p>
    ${r.x?`<p class="hint">${esc(String(r.x).slice(0,200))}</p>`:''}
    <div class="row"><button class="btn small" data-act="adm-tri-open" data-k="${esc(r.k)}">Open ${esc(String((TRI_SRC[r.k]||['it'])[0]).toLowerCase())}</button>${r.k==='report'?`<button class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.id)}">Inspect player</button>`:''}</div></li>`;
  return admShell('admin-triage',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Needs attention</h1>
    <p class="lede">Everything waiting on the staff in one list, the longest-waiting first: reports${portalRole()==='admin'?', help queries, emails to the Inbox, bug reports and alerts':''}. Google Cloud’s Act Now security notices come above everything, in red. A row older than a day is marked.</p>
    ${rows.length?admKeysHint('triage'):''}
    ${!rows.length&&waiting?admSkel(5):''}
    ${rows.length?`<ul class="adm-tri">${rows.map(row).join('')}</ul>`:waiting?'':'<p class="hint" data-none="tray">Nothing is waiting. The queues are empty.</p>'}
    ${waiting&&rows.length?'<p class="hint">Still counting the other queues…</p>':''}`);
}

/* ── balance: the game as it is being played (functions/admin.js, balance) ── */
const BAL={at:0,busy:false,err:'',d:null,reg:'',tab:'ages'};
const BAL_TABS=[['ages','Nations by age'],['edicts','Edicts'],['reach','How far they get'],['built','Buildings'],['laws','Laws in force']];
async function balLoad(force){
  if(BAL.busy)return;BAL.busy=true;BAL.err='';render();
  try{BAL.d=await adminRequest({op:'balance',reg:BAL.reg,...(force?{refresh:true}:{})});BAL.at=Date.now();}
  catch(e){BAL.err=e.message||'The figures could not be counted.';}
  BAL.busy=false;if(S.view==='admin-balance')render();
}
const balName={ach:k=>{try{return (ACH_BY_ID[k]||{}).n||k;}catch(e){return k;}},
  built:k=>{try{return (BUILDINGS[k]||{}).n||k;}catch(e){return k;}},
  laws:k=>{try{return (POLICIES[k]||[])[0]||k;}catch(e){return k;}},
  reach:k=>ST_FEAT[k]||ST_REACH[k]||k};
function balBars(list,label){
  if(!list||!list.length)return '<p class="hint">Nothing counted yet.</p>';
  const top=Math.max(...list.map(x=>x.pct))||1;
  return `<div class="adm-bal">${list.map(x=>`<div class="adm-bal-row"><span>${esc(label(x.k))}</span>
    <span class="adm-bal-bar"><i style="width:${(100*x.pct/top).toFixed(1)}%"></i></span>
    <span class="adm-bal-n">${x.pct}% · ${x.n}</span></div>`).join('')}</div>`;
}
/*@lazy-view*/
function adminBalanceView(){
  if(!BAL.d&&!BAL.busy&&!BAL.err)setTimeout(()=>balLoad(false),0);
  const d=BAL.d,tab=BAL_TABS.some(t=>t[0]===BAL.tab)?BAL.tab:'ages';
  const body=()=>{
    if(tab==='ages')return `<p class="hint">The middle nation of each age, and the quarter above and below it. A nation's first days are where the game is won or lost.</p>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Age</th><th class="num">Nations</th><th class="num">Population</th><th class="num">Quarter either side</th><th class="num">Cities</th><th class="num">Hexes</th><th class="num">Edicts ruled</th></tr></thead><tbody>
      ${d.ages.map(a=>`<tr><td>${esc(a.label)}</td><td class="num">${a.n}</td><td class="num">${a.n?esc(fmtPop(a.pop)):'–'}</td><td class="num">${a.n?esc(fmtPop(a.lo))+' – '+esc(fmtPop(a.hi)):'–'}</td><td class="num">${a.n?a.cities:'–'}</td><td class="num">${a.n?a.claims:'–'}</td><td class="num">${a.n?a.ruled:'–'}</td></tr>`).join('')}
      </tbody></table></div>`;
    if(tab==='edicts')return `<p class="hint">Every edict answered in the last fortnight, the most answered first: how its options were picked, and how often it was let go. An option nobody picks is an option that is not worth picking.</p>
      ${!d.edicts.length?'<p class="hint">No edicts were answered in the fortnight counted.</p>':`<div class="adm-bal">${d.edicts.map(e=>{const tot=e.n||1;
        return `<div class="adm-bal-row" style="grid-template-columns:minmax(160px,1.6fr) minmax(0,3fr) 72px"><span>${esc(admEdict(e.k))}</span>
          <span><span class="adm-bal-bar"><i style="width:${(100*(1-e.skip/tot)).toFixed(1)}%"></i></span>
          <span class="adm-bal-opts">${e.opts.map((v,i)=>`<span>Option ${i+1}: ${Math.round(100*v/tot)}%</span>`).join('')}${e.skip?`<span>let go: ${Math.round(100*e.skip/tot)}%</span>`:''}</span></span>
          <span class="adm-bal-n">${e.n}</span></div>`;}).join('')}</div>`}`;
    if(tab==='reach')return `<p class="hint">The share of nations that have reached each part of the game. What almost nobody reaches is either too far away or not worth the walk.</p>
      ${balBars(d.reach,balName.reach)}<h3 class="help-h3">Achievements</h3>${balBars(d.ach,balName.ach)}`;
    if(tab==='built')return `<p class="hint">The share of nations with each building standing. One nobody builds costs too much, or does too little.</p>${balBars(d.built,balName.built)}`;
    return `<p class="hint">The share of nations with each law in force, from the edicts they ruled on.</p>${balBars(d.laws,balName.laws)}`;
  };
  return admShell('admin-balance',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Balance</h1>
    <p class="lede">How the game is actually played, for tuning it: how big nations are at each age, how far along they get, what they build and how they rule. Counted from the same gather as Statistics.</p>
    <div class="adst-pick"><div class="field"><label for="bal-reg">Region</label><select class="input" id="bal-reg"><option value="">Every region</option>${REGIONS.map(r=>`<option value="${r.id}"${BAL.reg===r.id?' selected':''}>${esc(r.name)}</option>`).join('')}</select></div></div>
    ${BAL.err?`<p class="err" role="alert">${esc(BAL.err)}</p>`:''}
    ${!d?(BAL.busy?admSkel(8):''):`<p class="hint">${d.nations.toLocaleString('en-GB')} nations counted${d.reg?' in '+esc(regName(d.reg)):''}.</p>
      <div class="row" role="tablist">${BAL_TABS.map(([k,l])=>`<button class="btn ${BAL.tab===k?'':'ghost '}small" data-act="bal-tab" data-v="${k}">${esc(l)}</button>`).join('')}</div>
      ${body()}`}`);
}

/* ── the pages, the address that names what they are looking at, and a moderator's way in ── */
shell=(f=>function(){
  if(S.view==='admin-triage'&&portalOk('admin-triage'))return adminTriageView();
  if(S.view==='admin-balance'&&S.isOwner)return adminBalanceView();
  /* the admins' own wrapper above sends only them to the extra pages; a moderator's one page comes through here */
  if(S.view==='admin-players'&&staffBelow())return adminExtraView('admin-players');
  return f.apply(this,arguments);})(shell);
/* a player's page and a stretch of the audit log can be linked to, and Back comes back to them */
VIEW_HASH_FN['admin-players']=()=>ADMX.player?'admin-players/'+encodeURIComponent(ADMX.player.uid)+(admPtab()!=='overview'?'/'+admPtab():''):'admin-players';
VIEW_HASH_FN['admin-audit']=()=>ADMX.target?'admin-audit/'+encodeURIComponent(ADMX.target):'admin-audit';
uxHashView=(f=>function(h){
  const p=/^admin-players\/([\w-]{1,128})(?:\/(\w{1,12}))?$/.exec(h||'');
  if(p){const t=p[2]&&ADM_PTABS.some(x=>x[0]===p[2])?p[2]:'overview';if(!ADMX.player||ADMX.player.uid!==p[1]){ADMX.ptabNext=t;setTimeout(()=>admInspect(p[1]),0);}else ADMX.ptab=t;return 'admin-players';}
  /* Back from a player's page to the list: the list again */
  if(h==='admin-players'&&ADMX.player&&S.isOwner){ADMX.player=null;ADMX.menu=false;}
  const a=/^admin-audit\/([\w-]{1,128})$/.exec(h||'');
  if(a){if(ADMX.target!==a[1]){ADMX.target=a[1];ADMX.audit=null;ADMX.loaded['admin-audit']=false;}return 'admin-audit';}
  return f.apply(this,arguments);})(uxHashView);
/* A player's page opens on its own (5 Dec 2026): it remembers the page it was opened from, and how far down that was
   scrolled, for Back; a different player starts on the Overview. */
const ADM_BACK={'admin':'the overview','admin-triage':'Needs attention','admin-stats':'Statistics','admin-shop':'Shop statistics','admin-online':'Online players','admin-alliances':'Alliances','admin-letters':'Letters','admin-reports':'the reports','admin-chat':'Region chats','admin-sus':'Suspicious','admin-hidden':'Hidden nations','admin-bans':'Banned players','admin-inbox':'the inbox','admin-help':'Help queries','admin-mentors':'Mentors','admin-bugs':'Bug reports','admin-ambnotes':'the ambassadors’ notes','admin-gone':'Recently dissolved','admin-fading':'Fading nations','admin-watch':'the watchlist','admin-health':'Save health','admin-audit':'the audit log','admin-board':'Community boards','admin-council':'the Council','admin-colloquium':'the Colloquium','admin-edicts':'All edicts','admin-balance':'Balance'};
function admShow(p){
  /* opened from another page (a player can stay open behind it), it is a fresh start, and Back goes there */
  const away=S.view!=='admin-players',fresh=away||!ADMX.player||ADMX.player.uid!==p.uid;
  if(away||!ADMX.player){ADMX.from=S.view;ADMX.backY=window.scrollY||0;}
  if(fresh){ADMX.ptab=ADMX.ptabNext||'overview';ADMX.menu=false;ADMX.tlF='all';ADMX.tlMore=false;ADMX.give='club';}
  ADMX.ptabNext='';ADMX.player=p;go('admin-players');
  if(fresh)window.scrollTo(0,0);
}
function admBack(){
  const to=ADMX.from&&ADMX.from!=='admin-players'&&ADM_VIEWS.includes(ADMX.from)?ADMX.from:'admin-players',y=ADMX.backY||0;
  ADMX.player=null;ADMX.menu=false;ADMX.from='';go(to);
  if(to==='admin-players')requestAnimationFrame(()=>window.scrollTo(0,y));
}
/* a tab: its place in the link, the page scrolled back to its top if it was past it, and the focus on the tab */
function admPtabGo(k){
  if(!ADM_PTABS.some(t=>t[0]===k))return;
  ADMX.ptab=k;ADMX.menu=false;
  try{history.replaceState(history.state,'','#'+VIEW_HASH_FN['admin-players']());}catch(e){}
  render();
  const d=document.querySelector('.adm-detail.adp');if(d&&d.getBoundingClientRect().top<0)window.scrollTo(0,d.getBoundingClientRect().top+window.scrollY-8);
  document.getElementById('adp-t-'+k)?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');
  if(ADMX.menu&&!(e.target.closest&&e.target.closest('.adp-mw'))){ADMX.menu=false;if(!el||!/^(adp-|adm-ptab)/.test(el.dataset.act))render();}
  if(!el||!ADMX.player)return;const a=el.dataset.act,p=ADMX.player;
  if(a==='adm-ptab'){admPtabGo(el.dataset.v);return;}
  if(a==='adp-back'){admBack();return;}
  if(a==='adp-info'){const k=el.dataset.k;ADMX.info=Object.assign({},ADMX.info,{[k]:!(ADMX.info&&ADMX.info[k])});render();return;}
  if(a==='adp-menu'){ADMX.menu=!ADMX.menu;render();if(ADMX.menu)document.querySelector('#adp-menu [role="menuitem"]')?.focus();return;}
  if(a==='adp-give'){ADMX.give=el.dataset.v;render();return;}
  if(a==='adp-tl'){ADMX.tlF=el.dataset.v;ADMX.tlMore=false;render();return;}
  if(a==='adp-tl-more'){ADMX.tlMore=true;render();return;}
  if(a==='adp-note'){admPtabGo('staff');document.getElementById('admin-note')?.focus();return;}
  if(a==='adp-copy'){const id=el.dataset.id;try{navigator.clipboard.writeText(id).then(()=>toast('Player ID copied.'),()=>toast(id));}catch(x){toast(id);}return;}
  if(a==='adp-mod'&&portalRole()==='admin'){const m=el.dataset.a;
    if(m==='watch'){admPtabGo('mod');document.getElementById('admin-watch-why')?.focus();return;}
    if(ADM_MOD_ASK[m]){ADMX.mod={a:m,uid:p.uid};ADMX.modMsg='';admPtabGo('mod');document.getElementById('admin-mod-reason')?.focus();}
    else{admPtabGo('mod');adminModerate(m,p.uid);}
    return;}
});
document.addEventListener('keydown',e=>{
  if(!ADMX.player||S.view!=='admin-players')return;
  if(ADMX.menu&&e.key==='Escape'){ADMX.menu=false;render();document.querySelector('[data-act="adp-menu"]')?.focus();return;}
  const m=e.target.closest&&e.target.closest('#adp-menu');
  if(m&&(e.key==='ArrowDown'||e.key==='ArrowUp')){const L=[...m.querySelectorAll('[role="menuitem"]')],i=L.indexOf(e.target);e.preventDefault();L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length]?.focus();return;}
  const t=e.target.closest&&e.target.closest('.adp-tab');if(!t)return;
  const i=ADM_PTABS.findIndex(x=>x[0]===t.dataset.v),k=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?ADM_PTABS.length-1:null;
  if(k==null)return;e.preventDefault();admPtabGo(ADM_PTABS[(k+ADM_PTABS.length)%ADM_PTABS.length][0]);
});
/* opening a player: admins from anywhere in the portal, moderators from a report or a chat line */
async function admInspect(uid){
  if(!portalRole())return;
  ADMX.err='';ADMX.mod=null;ADMX.modReason='';ADMX.modMsg='';ADMX.note='';ADMX.noteFor='';ADMX.noteMsg='';ADMX.noteDrop='';
  try{admShow(await adminRequest({op:'player',uid}));}
  catch(err){ADMX.err=err.message;render();}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='adm-refresh-now'){admRefreshNow(S.view);return;}
  if(a==='adm-tri-open'){const to=(TRI_SRC[el.dataset.k]||[])[1];if(to)go(to);return;}
  if(a==='adm-close-all'&&S.isOwner){admCloseAll(el.dataset.id);return;}
  if(a==='bal-tab'&&S.isOwner){BAL.tab=el.dataset.v;render();return;}
  /* a moderator's Inspect player: the admins' own handler is theirs alone */
  if(a==='admin-inspect'&&staffBelow()){admInspect(el.dataset.id);return;}
});
document.addEventListener('change',e=>{if(e.target.id==='bal-reg'&&S.isOwner){BAL.reg=e.target.value;BAL.d=null;balLoad(false);}});
/* A moderator's player page is the detail panel alone: no directory, no search, nothing of the account behind the
   nation (functions/admin.js, modPlayer answers them a cut-down record). */
adminExtraView=(f=>function(v){
  /* since 18 December 2026 a moderator and an ambassador search too (2026-12-18-staff-roles.js) */
  if(v==='admin-players'&&staffBelow())return staffPlayersView();
  const html=f.apply(this,arguments);
  if(!ADMX.busy)return html;
  /* a table that is still loading stands in for itself, so the page keeps its shape */
  const empty={'admin-players':!ADMX.search&&!ADMX.player,'admin-online':!ADMX.online,'admin-alliances':!ADMX.alls,'admin-health':!ADMX.health,'admin-audit':!ADMX.audit}[v];
  return empty?html.replace('</main>',admSkel(8)+'</main>'):html;})(adminExtraView);
/* a moderator never loads the directory: their page has one player on it, the one they opened */
adminExtraLoad=(f=>function(v){if(v==='admin-players'&&staffBelow())return Promise.resolve();return f.apply(this,arguments);})(adminExtraLoad);
/* the detail panel shows a moderator only what they may act on */
adminPlayerDetail=(f=>function(p){
  if(!p||!p.mod)return f.apply(this,arguments);
  const mod=p.banned?'Banned':p.rename?'Hidden until the player chooses a new name':p.hidden?'Hidden':!p.exists&&p.moving?'Moving into or out of the roleplay region':!p.exists&&p.removed?'Nation deleted by a moderator':'No restrictions';
  return `<section class="adm-detail" aria-label="Player details"><h2 class="h2" style="margin-top:0">${esc(p.name)}</h2>
    <dl><dt>Player ID</dt><dd><code>${esc(p.uid)}</code></dd><dt>Region</dt><dd>${p.reg?esc(regName(p.reg)):'No nation'}</dd>
      <dt>Last confirmed save</dt><dd>${esc(adminTime(p.savedAt))}</dd><dt>Moderation</dt><dd>${mod}${p.note?': '+esc(p.note):''}</dd></dl>
    <h3 class="help-h3">Nation</h3>${adminNation(p)}
    ${p.amb?`<p class="hint">The case file (reports, the staff’s notes, what was decided before) is the moderators’. Something they should see, pass on from your desk.</p>
      <div class="row"><button type="button" class="btn ghost small" data-act="amb-pass-for" data-k="trouble" data-id="${esc(p.uid)}">Pass to a moderator…</button></div>`
    :`<h3 class="help-h3">Reports and tickets</h3>${adminReports(p)}
    <h3 class="help-h3">Timeline</h3>${adminTimeline(p)}
    <h3 class="help-h3">Staff notes</h3>${adminNotes(p)}`}</section>`;})(adminPlayerDetail);

/* ───────── the ambassadors' notes, in the portal ─────────
   What an ambassador saw and could not act on (functions/ambassador.js, ambPass; functions/admin.js, ambNotes).
   They wait here and in Needs attention ahead of the ordinary reports, because somebody who can act has not seen
   them yet. A moderator says what became of each one, and the ambassador reads that on their own desk. Nothing on
   this page acts on a player: hiding, removing and banning are still done where they always were. */
const ABN={d:null,busy:false,err:'',at:0,said:{},acting:''};
const ABN_KIND={threat:'Threat',scam:'Scam',trouble:'Trouble',broken:'Broken',silence:'Silence',upload:'Flag picture',report:'Report',held:'Held line'};
const ABN_STATE={waiting:'Waiting',read:'Read',done:'Dealt with',dropped:'Nothing needed'};
const abnWaiting=()=>{try{return ((ABN.d&&ABN.d.waiting)||[]).length;}catch(e){return 0;}};
function abnLoad(force){
  if(ABN.busy||!(S.isOwner||S.isMod))return;
  if(!force&&ABN.d&&Date.now()-ABN.at<60000)return;
  ABN.busy=true;ABN.err='';
  adminRequest({op:'ambNotes'}).then(d=>{ABN.d=d;ABN.at=Date.now();},
    e=>{ABN.err=e.message||'The ambassadors\u2019 notes could not be read.';})
    .then(()=>{ABN.busy=false;if(['admin-ambnotes','admin-triage'].includes(S.view))render();});
}
function abnAct(id,state){
  if(ABN.acting)return;
  ABN.acting=id+':'+state;render();
  adminRequest({op:'ambNote',id,state,said:String(ABN.said[id]||'').trim().slice(0,300)}).then(()=>{
    delete ABN.said[id];toast(state==='read'?'Marked read.':state==='done'?'Marked dealt with.':'Marked as needing nothing.');abnLoad(true);
  },e=>{ABN.err=e.message||'That could not be saved.';})
    .then(()=>{ABN.acting='';render();});
}
/* a chat line an ambassador held (functions/regionchat.js rcHold): put back for everyone, or deleted (rcRelease), and the
   note is marked dealt with, the word back to the ambassador with it */
function abnHeld(id,held,act){
  if(ABN.acting)return;ABN.acting=id+':'+act;render();
  rgcCivic({op:'rcRelease',held,act,said:String(ABN.said[id]||'').trim().slice(0,300)}).then(()=>{
    delete ABN.said[id];toast(act==='restore'?'The line is back in the chat.':'The line is deleted.');abnLoad(true);
  },e=>{ABN.err=alErrText(e);})
    .then(()=>{ABN.acting='';render();});
}
/*@lazy-view*/
function adminAmbNotesView(){
  if(!ABN.d&&!ABN.busy&&!ABN.err)setTimeout(()=>abnLoad(false),0);
  const d=ABN.d,now=Date.now();
  const note=(n,open)=>`<li class="${open&&now-n.t>DAY?'old':''}">
    <p class="adm-tri-h"><span class="chip">${esc(ABN_KIND[n.kind]||'Note')}</span> <b>${esc(n.name||'Something an ambassador saw')}</b>
      <span class="adm-tri-age">${esc(open?'waiting '+rel(n.t):rel(n.t))}</span></p>
    <p class="adm-quote">${esc(n.x)}</p>
    ${n.held?`<p class="hint">The held line${n.lx?':':' had no words, only a picture.'}</p>${n.lx?`<p class="adm-quote abn-held">${esc(n.lx)}</p>`:''}`:''}
    <p class="hint">From ${esc(n.nm||'an ambassador')}${n.reg?' · '+esc(regName(n.reg)):''}${n.line?' · a chat line is named':''}${n.topic?' · a board topic is named':''}${n.rep?' · a report is named':''}${n.up?' · a flag picture is named':''}
      ${open?'':' · <b>'+esc(ABN_STATE[n.state]||'Handled')+'</b>'+(n.said?': '+esc(n.said):'')}</p>
    ${open?`<div class="adm-why"><input class="input" id="abn-said-${esc(n.id)}" data-abn-said="${esc(n.id)}" value="${esc(ABN.said[n.id]||'')}" placeholder="A word back to the ambassador (they read it on their desk)" maxlength="300"></div>
    <div class="row">${n.target?`<button class="btn small" data-act="admin-inspect" data-id="${esc(n.target)}">Inspect player</button>`:''}
      ${n.held?`<button class="btn small" data-act="abn-held" data-id="${esc(n.id)}" data-held="${esc(n.held)}" data-v="restore"${ABN.acting?' disabled':''}>Put the line back</button>
      <button class="btn danger small" data-act="abn-held" data-id="${esc(n.id)}" data-held="${esc(n.held)}" data-v="delete"${ABN.acting?' disabled':''}>Delete the line</button>`:''}
      ${n.held?'':`<button class="btn ghost small" data-act="abn-act" data-id="${esc(n.id)}" data-v="done"${ABN.acting?' disabled':''}>Dealt with</button>`}
      <button class="btn ghost small" data-act="abn-act" data-id="${esc(n.id)}" data-v="read"${ABN.acting?' disabled':''}>Read, still working on it</button>
      ${n.held?'':`<button class="btn ghost small" data-act="abn-act" data-id="${esc(n.id)}" data-v="dropped"${ABN.acting?' disabled':''}>Nothing was needed</button>`}</div>`:''}</li>`;
  return admShell('admin-ambnotes',`
    <p class="eyebrow">${S.isOwner?'Admin portal':'Moderator'}</p><h1 class="display">Ambassadors&rsquo; notes</h1>
    <p class="lede">What the ambassadors saw and could not act on themselves. They come ahead of the ordinary reports because an ambassador has already looked and decided it needs somebody with more than a silence. Saying what became of one tells the ambassador, and nothing more.</p>
    ${ABN.err?`<p class="err" role="alert">${esc(ABN.err)}</p>`:''}
    ${!d?(ABN.busy?admSkel(6):''):`
      <h2 class="h2">Waiting</h2>
      ${d.waiting.length?`<ul class="adm-tri">${d.waiting.map(n=>note(n,true)).join('')}</ul>`:'<p class="hint" data-none="tray">Nothing is waiting.</p>'}
      <h2 class="h2">Lately</h2>
      ${d.recent.length?`<ul class="adm-tri">${d.recent.map(n=>note(n,false)).join('')}</ul>`:'<p class="hint" data-none="book">Nothing has been handled yet.</p>'}`}`);
}
shell=(f=>function(){
  if(S.view==='admin-ambnotes'&&portalOk('admin-ambnotes'))return adminAmbNotesView();
  return f.apply(this,arguments);})(shell);
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  if(el.dataset.act==='abn-act'&&(S.isOwner||S.isMod)){abnAct(el.dataset.id,el.dataset.v);return;}
  if(el.dataset.act==='abn-held'&&(S.isOwner||S.isMod)){abnHeld(el.dataset.id,el.dataset.held,el.dataset.v);return;}
});
document.addEventListener('input',e=>{
  const id=e.target&&e.target.dataset&&e.target.dataset.abnSaid;
  if(id&&(S.isOwner||S.isMod))ABN.said[id]=e.target.value;
});

/* ───────── the Ambassador's Desk ─────────
   An Edictum Ambassador's own portal (#amb, functions/ambassador.js): the round of a region, the newly founded to
   greet, the rooms gone quiet, the silences they have set, what they have handed to the moderators, the
   commendations they may give and the questions players keep asking. The role's one power is still a chat line's
   menu (functions/regionchat.js, rcMute, and since 18 Dec 2026 rcHold, a line held for a moderator): nothing on this
   desk deletes, the one thing it lifts is a silence the ambassador set themself, and nothing reads the account behind
   a nation. Since 18 December 2026 the desk is a group of pages in the portal (2026-12-12-admin-menu.js), and a
   moderator has every page of it but Passed to staff, with a moderator's powers (functions/ambassador.js deskRole;
   functions/admin.js, setMod: a moderator is no longer an ambassador). */
const AMB_VIEWS=['amb','amb-welcome','amb-rooms','amb-silences','amb-passed','amb-praise','amb-asks'];
/* the desk is in the portal (18 Dec 2026), for an ambassador and for staff; Passed to staff is an ambassador's alone (a
   moderator reads the Ambassadors' notes) */
AMB_PORTAL.push(...AMB_VIEWS);MOD_VIEWS.push(...AMB_VIEWS.filter(v=>v!=='amb-passed'));
const AMB_PASS={threat:'Somebody is being threatened or harassed',scam:'Looks like a scam or an advert',trouble:'A player may be in real trouble',broken:'Something is broken for this nation',silence:'I think I got a silence wrong',
  upload:'A flag picture a moderator should look at',report:'A report a moderator should read first'};
const AMB_WHY={newcomer:'Helped a new nation find its feet',answers:'Answered questions on the board',civil:'Kept a hard conversation civil',made:'Made something the region enjoyed',own:'In my own words'};
const AMB_KIND={threat:'Threat',scam:'Scam',trouble:'Trouble',broken:'Broken',silence:'Silence',upload:'Flag picture',report:'Report',held:'Held line'};
const AMB_STATE={waiting:'Not yet read',read:'A moderator has read it',done:'Dealt with',dropped:'Nothing was needed'};
const AMB={at:0,busy:false,err:'',d:null,led:null,ledAt:0,ledBusy:false,ledErr:'',
  greet:'',draft:'',sending:false,msg:'',
  pk:'threat',px:'',pfor:'',pbusy:false,pmsg:'',prep:'',pup:'',
  cfor:'',cwhy:'newcomer',cx:'',cbusy:false,cmsg:'',
  ax:'',abusy:false,amsg:''};
/* the desk: an ambassador's, and since 18 December 2026 a moderator's and an admin's too (a moderator holds every tool
   an ambassador holds); never on a local save or a visit. An admin's preview of a lower role reads it read-only */
const ambOk=()=>!PV&&S.mode!=='local'&&!!portalRole()&&(!!S.isAmb||!!S.isMod||!!S.isOwner);
async function ambRequest(d){const api=await window.claude.use('civic');if(!api||typeof api.request!=='function')throw new Error('The desk needs a connection to the region.');if(rolePreview()){if(!['ambDesk','ambLedger'].includes(d.op))throw new Error('The ambassador preview is read-only.');d={...d,preview:true,...(d.op==='ambDesk'?{reg:ROLE_PREVIEW.reg}: {})};}return api.request(d);}
function ambLoad(force){
  if(AMB.busy||!ambOk())return;
  AMB.busy=true;AMB.err='';const serial=ROLE_PREVIEW.serial;
  ambRequest({op:'ambDesk',...(force?{refresh:true}:{})}).then(d=>{if(serial!==ROLE_PREVIEW.serial)return;AMB.d=d;AMB.at=Date.now();AMB.err='';},
    e=>{if(serial===ROLE_PREVIEW.serial)AMB.err=e.message||'The round could not be read just now.';})
    .then(()=>{AMB.busy=false;if(serial!==ROLE_PREVIEW.serial&&ambOk())ambLoad(true);if(AMB_VIEWS.includes(S.view))render();});
}
function ambLedgerLoad(force){
  if(AMB.ledBusy||!ambOk())return;
  if(!force&&AMB.led&&Date.now()-AMB.ledAt<60000)return;
  AMB.ledBusy=true;AMB.ledErr='';
  ambRequest({op:'ambLedger'}).then(d=>{AMB.led=d;AMB.ledAt=Date.now();},
    e=>{AMB.ledErr=e.message||'Your ledger could not be read just now.';})
    .then(()=>{AMB.ledBusy=false;if(AMB_VIEWS.includes(S.view))render();});
}
/* how many rows are waiting on the ambassador, for the number beside Your round */
function ambWaiting(){
  const d=AMB.d;if(!d)return 0;
  return (d.newly||[]).filter(r=>!r.greeted).length+(d.rooms||[]).filter(r=>ambQuiet(r)).length+Math.min(5,(d.topics||[]).length);
}
const ambQuiet=r=>r&&r.online>0&&r.last>0&&(AMB.d?AMB.d.at:Date.now())-r.last>(AMB.d?AMB.d.quiet:216e5);
const ambNew=()=>((AMB.d&&AMB.d.newly)||[]).filter(r=>!r.greeted);
const ambRegName=r=>{try{return regName(r);}catch(e){return r;}};
/* a time still to come: rel() only looks backwards */
const ambIn=t=>{const d=t-Date.now();if(d<=0)return 'any moment';if(d<36e5)return 'in '+Math.max(1,Math.round(d/6e4))+' min';if(d<DAY)return 'in '+Math.round(d/36e5)+' h';return 'in '+Math.round(d/DAY)+' days';};
/* how long is left of a silence, as a share */
const ambRun=s=>{const now=AMB.led?AMB.led.at:Date.now();return s.perm?1:Math.max(0,Math.min(1,(now-s.t)/Math.max(1,s.until-s.t)));};

const AMB_ICONS={
  'amb':NAV_SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'),
  'amb-welcome':NAV_SVG('<circle cx="12" cy="12" r="9"/><path d="M8 13.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4"/><circle cx="9.3" cy="9.8" r=".9" fill="currentColor" stroke="none"/><circle cx="14.7" cy="9.8" r=".9" fill="currentColor" stroke="none"/>'),
  'amb-rooms':NAV_SVG('<path d="M4 4.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"/>'),
  'amb-silences':NAV_SVG('<path d="M11 5.5 6.5 9H3.5v6h3L11 18.5Z"/><path d="m15.5 9.5 5 5m0-5-5 5"/>'),
  'amb-passed':NAV_SVG('<path d="M4 12h13"/><path d="m12.5 7 5 5-5 5"/><path d="M20.5 4.5v15"/>'),
  'amb-praise':NAV_SVG('<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>'),
  'amb-asks':NAV_SVG('<circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.7 2.7 0 1 1 3.6 2.6c-.6.2-1 .8-1 1.5v.4"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>')};
/* the desk's pages in the portal's menu (2026-12-12-admin-menu.js, the Ambassador's desk group) */
ADM_ICONS['amb']=AMB_ICONS['amb'];ADM_ICONS['amb-welcome']=AMB_ICONS['amb-welcome'];ADM_ICONS['amb-rooms']=AMB_ICONS['amb-rooms'];ADM_ICONS['amb-silences']=AMB_ICONS['amb-silences'];
ADM_ICONS['amb-passed']=AMB_ICONS['amb-passed'];ADM_ICONS['amb-praise']=AMB_ICONS['amb-praise'];ADM_ICONS['amb-asks']=AMB_ICONS['amb-asks'];

/* the same shell as the admin portal, with the ambassador's nav: the ids are the portal's, so the menu on a phone,
   the Back to the game button and the keyboard all work exactly as they do there. Since 5 Dec 2026 only an admin's
   read-only preview still draws it: an ambassador's desk is tabs of the in-game Mentor Desk (mtrFrame, below) */
/* since 18 December 2026 the desk's pages are the portal's own, in its menu's Ambassador's desk group
   (2026-12-12-admin-menu.js), for an ambassador, a moderator and an admin alike */
function ambShell(v,body){
  /* an admin's ambassador preview picks the region it walks round; every desk page says when the round was counted */
  const pick=S.isOwner&&ROLE_PREVIEW.role==='ambassador'?`<div class="field"><label class="lbl" for="role-preview-region">Preview region</label><select class="input" id="role-preview-region">${REGIONS.map(r=>`<option value="${esc(r.id)}"${r.id===(ROLE_PREVIEW.reg||REG.id)?' selected':''}>${esc(r.name)}</option>`).join('')}</select></div>`:'';
  return admShell(v,pick+body);
}
const ambLimits=`<div class="amb-note"><h3>What an ambassador may do</h3><ul>
  <li><b>Welcome, answer and praise.</b> The whole point of the role, and the desk makes each of them one press.</li>
  <li><b>Silence a nation in a chat, or hold one line for a moderator</b>, from the line&rsquo;s own menu. You lift a silence you set yourself; only a moderator lifts anyone else&rsquo;s.</li>
  <li><b>Pass everything else up.</b> Deleting a line, hiding a nation, lifting another&rsquo;s silence and reading an account are a moderator&rsquo;s, and stay a moderator&rsquo;s.</li>
  <li>You see nations, never the people behind them: no sign-ins, no address, no purchases. Every press is in the audit log under your name.</li></ul></div>`;

/* ── Your round ── */
function ambRoundView(){
  const d=AMB.d,now=d?d.at:Date.now();
  const rows=[];
  if(d){
    for(const r of ambNew().slice(0,6))rows.push({k:'new',t:r.f,ti:r.name,
      x:`${r.spoke?'Has written in the chat':'Has not written anywhere'} · ${r.t>r.f+36e5?'came back after founding':'has not been back since founding'}`,
      acts:`<button class="btn small" data-act="amb-open-welcome" data-id="${esc(r.uid)}">Send a welcome</button><button class="btn ghost small" data-act="amb-visit" data-id="${esc(r.uid)}">Open its page</button>`});
    for(const r of (d.rooms||[]).filter(ambQuiet).slice(0,4))rows.push({k:'quiet',t:r.last,ti:`${ambRegName(r.reg)} has had no line in ${esc(rel(r.last)).replace(/ ago$/,'')}`,
      x:`${r.online} nation${r.online===1?'':'s'} online · ${r.lines<0?'lines not counted':r.lines+' line'+(r.lines===1?'':'s')+' in a day'}`,
      acts:d&&r.reg===d.reg?`<button class="btn small" data-act="amb-chat">Open the chat</button>`:`<button class="btn ghost small" data-act="amb-tab" data-v="amb-rooms">See the rooms</button>`});
    for(const r of (d.topics||[]).slice(0,5))rows.push({k:'topic',t:r.t,ti:r.ti,x:`${esc(r.nm)} · ${ambRegName(r.reg)} board · no replies`,
      acts:`<button class="btn small" data-act="amb-topic" data-reg="${esc(r.reg)}" data-id="${esc(r.id)}">Reply on the board</button>`,raw:true});
    for(const s of (d.silences||[]).filter(s=>s.mine))rows.push({k:'mute',t:s.t,ti:`${s.nm}, ${s.perm?'until it is lifted':'set '+esc(rel(s.t))}`,
      x:`You silenced this nation. Lift it on Silences when it has done its work; only a moderator can lift anyone else’s.`,
      acts:`<button class="btn ghost small" data-act="amb-tab" data-v="amb-silences">Open the ledger</button><button class="btn ghost small" data-act="amb-pass-for" data-id="${esc(s.uid)}" data-k="silence">Ask a moderator to look</button>`});
  }
  rows.sort((a,b)=>(a.t||0)-(b.t||0));
  const kind={new:['Newly founded','new'],quiet:['Quiet room','old'],topic:['Unanswered',''],mute:['Your silence','old']};
  const row=r=>`<li class="${kind[r.k][1]}">
    <p class="adm-tri-h"><span class="chip${r.k==='new'?' on':r.k==='quiet'||r.k==='mute'?' warn':''}">${esc(kind[r.k][0])}</span> <b>${esc(String(r.ti).slice(0,140))}</b>
      <span class="adm-tri-age">${esc(r.k==='new'?'founded '+rel(r.t):r.k==='topic'?'waiting '+rel(r.t):rel(r.t))}</span></p>
    <p class="hint">${r.raw?r.x:esc(r.x)}</p><div class="row">${r.acts}</div></li>`;
  return ambShell('amb',`
    <p class="eyebrow">Ambassador&rsquo;s desk</p><h1 class="display">Your round</h1>
    <p class="lede">Everything in ${esc(d?ambRegName(d.reg):'your region')} that could use an ambassador: the newly founded, the rooms gone quiet, the topics nobody has answered, longest waiting first. You are not staff, and nothing on this desk punishes anybody.</p>
    ${AMB.err?`<p class="err" role="alert">${esc(AMB.err)}</p>`:''}
    ${!d?(!AMB.err?admSkel(6):''):`
    <div class="adm-kpis">
      <div class="adm-kpi"><b>${ambNew().length}</b><span>nations founded in three days, not yet greeted</span></div>
      <div class="adm-kpi"><b>${(d.rooms||[]).filter(ambQuiet).length}</b><span>chats with readers and no line in six hours</span></div>
      <div class="adm-kpi"><b>${(d.topics||[]).length}</b><span>board topics nobody has answered</span></div>
      <div class="adm-kpi"><b>${(d.silences||[]).filter(s=>s.mine).length}</b><span>silence${(d.silences||[]).filter(s=>s.mine).length===1?'':'s'} of yours still running</span></div>
    </div>
    <h2 class="h2">What is waiting</h2>
    ${rows.length?`<ul class="adm-tri">${rows.map(row).join('')}</ul>`:'<p class="hint" data-none="seal">Nothing is waiting. Every new nation has been greeted, every room has somebody talking in it, and every topic has an answer.</p>'}`}
    ${ambLimits}`);
}

/* ── Newly founded ── */
function ambWelcomeView(){
  const d=AMB.d,list=(d&&d.newly)||[],pick=AMB.greet&&list.find(r=>r.uid===AMB.greet);
  const step=(on,word)=>`<span class="${on?'yes':'no'}">${esc(word)}</span>`;
  const row=r=>`<li class="${r.greeted?'done':''}">
    <div>
      <p class="amb-nm">${esc(r.name)} <i>· founded ${esc(rel(r.f))}</i></p>
      <p class="hint">${esc(fmtPop(r.pop))} people${r.greeted?` · greeted by ${esc(r.greeted.nm||'another ambassador')} ${esc(rel(r.greeted.t))}${r.greeted.wrote?'':', without a letter'}`:''}</p>
      <div class="amb-steps">${step(r.spoke,'Has written in the chat')}${step(r.t>r.f+36e5,'Came back after founding')}${step(!!r.greeted,'Greeted')}</div>
    </div>
    <div class="amb-act">${r.greeted?`<button class="btn ghost small" data-act="amb-visit" data-id="${esc(r.uid)}">Open its page</button>`
      :`<button class="btn small" data-act="amb-open-welcome" data-id="${esc(r.uid)}">Send a welcome</button><button class="btn ghost small" data-act="amb-visit" data-id="${esc(r.uid)}">Open its page</button>`}</div></li>`;
  return ambShell('amb-welcome',`
    <p class="eyebrow">Ambassador&rsquo;s desk</p><h1 class="display">Newly founded</h1>
    <p class="lede">Every nation founded in ${esc(d?ambRegName(d.reg):'your region')} in the last three days. The chat already announces a founding; this is the part only a person can do. The first ambassador to greet a nation has it, so nobody gets three welcomes in an hour.</p>
    ${AMB.err?`<p class="err" role="alert">${esc(AMB.err)}</p>`:''}
    ${!d?(!AMB.err?admSkel(6):''):list.length?`<ul class="amb-new">${list.map(row).join('')}</ul>`:'<p class="hint" data-none="flag">No nation has been founded here in the last three days.</p>'}
    ${pick?`<div class="adm-detail" id="amb-letter">
      <p class="lbl">A welcome to ${esc(pick.name)}</p><h2 class="h2" style="margin:6px 0 14px">Write the letter</h2>
      <div class="field"><label for="amb-x">It goes as an ordinary letter from your own nation, with your ambassador&rsquo;s mark beside your name. Edit it as you like; the words below are only a start.</label>
        <textarea class="input" id="amb-x" rows="8">${esc(AMB.draft)}</textarea></div>
      ${AMB.msg?`<p class="hint" role="status">${esc(AMB.msg)}</p>`:''}
      <div class="row" style="margin-top:14px">
        <button class="btn" data-act="amb-send-welcome" data-id="${esc(pick.uid)}"${AMB.sending?' disabled':''}>${AMB.sending?'Sending&hellip;':'Send the welcome'}</button>
        <button class="btn ghost" data-act="amb-mark-greeted" data-id="${esc(pick.uid)}"${AMB.sending?' disabled':''}>Mark as greeted without writing</button>
        <button class="btn ghost" data-act="amb-cancel-welcome">Not now</button></div>
    </div>`:''}`);
}
function ambWelcomeText(nm){
  return `Welcome to ${REG.name}, ${nm}.\n\nI am one of Edictum's ambassadors, which mostly means I am the one who notices when a new nation turns up. Two things worth doing first: name your capital on the Government page, and rule on an edict or two. That is where a nation starts to become itself.\n\nIf anything is baffling, say so in the chat. Somebody always answers.`;
}

/* ── Quiet rooms ── */
function ambRoomsView(){
  const d=AMB.d,rooms=(d&&d.rooms)||[],top=Math.max(1,...rooms.map(r=>Math.max(0,r.lines)));
  const room=r=>{const q=ambQuiet(r),w=r.lines<0?0:Math.round(100*r.lines/top);
    return `<div class="amb-room${q?' q':''}">
      <h3>${esc(ambRegName(r.reg))}${d&&r.reg===d.reg?' <span class="chip on">Your region</span>':''}</h3>
      <span class="amb-dots"><em></em> ${r.online} online · ${r.last?'last line '+esc(rel(r.last)):'no lines yet'}</span>
      <span class="hint">${r.lines<0?'lines not counted just now':r.lines+' line'+(r.lines===1?'':'s')+' in 24 hours'}</span>
      <span class="row" style="justify-content:flex-end">${d&&r.reg===d.reg?`<button class="btn ${q?'':'ghost '}small" data-act="amb-chat">Open the chat</button>`:'<span class="hint">Another region&rsquo;s chat is read from a nation there</span>'}</span>
      <span class="bar"><i class="${q?'q':''}" style="width:${w}%"></i></span></div>`;};
  const topics=(d&&d.topics)||[];
  return ambShell('amb-rooms',`
    <p class="eyebrow">Ambassador&rsquo;s desk</p><h1 class="display">Quiet rooms</h1>
    <p class="lede">Every region&rsquo;s chat and board, the deadest first, because that is where an ambassador is worth the most. A room with nations in it and nothing being said is the one to walk into.</p>
    ${AMB.err?`<p class="err" role="alert">${esc(AMB.err)}</p>`:''}
    ${!d?(!AMB.err?admSkel(8):''):`
    <h2 class="h2">The chats</h2>${rooms.map(room).join('')||'<p class="hint">No chat could be counted just now.</p>'}
    <h2 class="h2">Topics nobody has answered</h2>
    ${topics.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Topic</th><th>Board</th><th>Asked by</th><th class="num">Waiting</th><th></th></tr></thead><tbody>
      ${topics.map(t=>`<tr><td>${esc(t.ti)}</td><td>${esc(ambRegName(t.reg))}</td><td>${esc(t.nm)}</td><td class="num">${esc(rel(t.t))}</td>
        <td><button class="btn ghost small" data-act="amb-topic" data-reg="${esc(t.reg)}" data-id="${esc(t.id)}">Reply</button></td></tr>`).join('')}
    </tbody></table></div>
    <p class="hint" style="margin-top:10px">An ambassador&rsquo;s reply is an ordinary reply with the blue mark beside the name. It pins nothing, locks nothing and closes nothing.</p>`
    :'<p class="hint" data-none="seal">Every topic on every board has an answer.</p>'}`}`);
}

/* ── Silences ── */
function ambSilencesView(){
  if(!AMB.led&&!AMB.ledBusy&&!AMB.ledErr)setTimeout(()=>ambLedgerLoad(false),0);
  const led=AMB.led,d=AMB.d,now=led?led.at:Date.now();
  const running=(led?led.silences:[]).filter(s=>s.running),past=(led?led.silences:[]).filter(s=>!s.running);
  const others=((d&&d.silences)||[]).filter(s=>!s.mine),staffDesk=!!(d&&d.staff);
  const mine=s=>`<li class="run">
    <p class="adm-tri-h"><span class="chip warn">Yours</span> <b>${esc(s.nm||'A nation')}</b>
      <span class="adm-tri-age">${s.perm?'until it is lifted':'lifts itself '+esc(ambIn(s.until))}</span></p>
    ${s.why?`<p class="adm-quote">${esc(s.why)}</p>`:''}
    <p class="hint">${esc(ambRegName(s.reg))} · set ${esc(rel(s.t))}</p>
    <span class="amb-clock"><i style="width:${Math.round(100*ambRun(s))}%"></i></span>
    <div class="row" style="margin-top:10px"><button class="btn ghost small" data-act="amb-lift" data-id="${esc(s.uid)}" data-nm="${esc(s.nm||'A nation')}">Lift it</button>${staffDesk?'':`<button class="btn ghost small" data-act="amb-pass-for" data-id="${esc(s.uid)}" data-k="silence">Ask a moderator to look</button>`}</div></li>`;
  /* another's silence: an ambassador only sees it; a moderator lifts any (functions/regionchat.js, rcUnmute) */
  const theirs=s=>`<li class="run mine-no">
    <p class="adm-tri-h"><span class="chip">${s.staff?'Staff':'Another ambassador'}</span> <b>${esc(s.nm||'A nation')}</b><span class="adm-tri-age">${s.perm?'until lifted':'lifts itself '+esc(ambIn(s.until))}</span></p>
    <p class="hint">${s.why?esc(s.why)+' · ':''}${staffDesk?'set by somebody else. As a moderator you may lift it.':'shown so two of you never act on the same nation. You cannot change it.'}</p>
    ${staffDesk?`<div class="row" style="margin-top:10px"><button class="btn ghost small" data-act="amb-lift" data-id="${esc(s.uid)}" data-nm="${esc(s.nm||'A nation')}">Lift it</button></div>`:''}</li>`;
  return ambShell('amb-silences',`
    <p class="eyebrow">Ambassador&rsquo;s desk</p><h1 class="display">Silences</h1>
    <p class="lede">The role&rsquo;s strongest power, with a record of every time you have used it. You set one from a line&rsquo;s own menu in the chat. It stops a nation writing for a while; it removes nothing. You may lift your own; a moderator lifts any.</p>
    ${AMB.ledErr?`<p class="err" role="alert">${esc(AMB.ledErr)}</p>`:''}
    ${!led?(AMB.ledBusy?admSkel(5):''):`
    <h2 class="h2">Running now</h2>
    ${running.length||others.length?`<ul class="amb-ledger">${running.map(mine).join('')}${others.map(theirs).join('')}</ul>`:'<p class="hint" data-none="seal">Nothing is silenced in your region just now.</p>'}
    <h2 class="h2">Your record</h2>
    ${past.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nation</th><th>Why</th><th>Where</th><th class="num">When</th></tr></thead><tbody>
      ${past.map(s=>`<tr><td>${esc(s.nm||'A nation')}</td><td>${esc(s.why||'No reason given')}</td><td>${esc(ambRegName(s.reg))}</td><td class="num">${esc(rel(s.t))}</td></tr>`).join('')}
    </tbody></table></div><p class="hint" style="margin-top:10px">A silence a moderator lifted is no longer here: the ledger holds what is still true.</p>`
    :'<p class="hint">You have not silenced anybody.</p>'}`}
    <div class="amb-note"><h3>The limits, in plain words</h3><ul>
      <li>Up to a day, and you must choose a reason. The nation is told an ambassador did it.</li>
      <li>You cannot silence <b>another ambassador</b>, or any member of Edictum staff.</li>
      <li>You may <b>lift</b> a silence you set yourself, if you got it wrong or it has done its work. Another ambassador&rsquo;s you leave alone; a moderator lifts any.</li>
      <li>A line that should not be read meanwhile you <b>hold</b> from its menu: it waits for a moderator, who puts it back or deletes it.</li>
      <li>Every one of these is in the admin audit log with your name, the words and the reason, and an admin reads them.</li></ul></div>`);
}

/* ── Passed to staff ── */
function ambPassedView(){
  if(!AMB.led&&!AMB.ledBusy&&!AMB.ledErr)setTimeout(()=>ambLedgerLoad(false),0);
  const notes=(AMB.led&&AMB.led.notes)||[];
  const note=n=>`<li class="${n.state==='waiting'&&Date.now()-n.t>DAY?'old':''}">
    <p class="adm-tri-h"><span class="chip${n.state==='waiting'?' warn':''}">${esc(AMB_KIND[n.kind]||'Note')}</span> <b>${esc(n.name||'Something you saw')}</b>
      <span class="adm-tri-age">${esc(rel(n.t))}</span></p>
    <p class="adm-quote">${esc(n.x)}</p>
    <p class="hint">${esc(AMB_STATE[n.state]||'Not yet read')}${n.said?': &ldquo;'+esc(n.said)+'&rdquo;':''}</p></li>`;
  return ambShell('amb-passed',`
    <p class="eyebrow">Ambassador&rsquo;s desk</p><h1 class="display">Passed to staff</h1>
    <p class="lede">For everything above your pay grade: a threat, a scam, somebody who needs a real person, a bug ruining a nation. You write what you saw, and it waits for the moderators ahead of the ordinary reports.</p>
    <div class="adm-detail">
      <p class="lbl">New note</p>
      <div class="row" style="gap:16px;align-items:flex-start;margin:12px 0">
        <div class="field" style="flex:1 1 240px"><label for="amb-pk">What kind</label>
          <select class="input" id="amb-pk">${Object.entries(AMB_PASS).map(([k,l])=>`<option value="${k}"${AMB.pk===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
        <div class="field" style="flex:1 1 240px"><label for="amb-pfor">Which nation, if it is about one</label>
          <input class="input" id="amb-pfor" value="${esc(AMB.pfor)}" placeholder="Its name, or its player ID, or leave it empty"></div>
      </div>
      <div class="field"><label for="amb-px">What you saw</label><textarea class="input" id="amb-px" rows="4" placeholder="A sentence or two. Say where it happened, so a moderator can find it.">${esc(AMB.px)}</textarea></div>
      ${AMB.pmsg?`<p class="hint" role="status">${esc(AMB.pmsg)}</p>`:''}
      <div class="row" style="margin-top:14px"><button class="btn" data-act="amb-pass"${AMB.pbusy?' disabled':''}>${AMB.pbusy?'Sending&hellip;':'Pass it to a moderator'}</button></div>
      <p class="hint" style="margin-top:10px">A note is a request, never an action: nothing happens to the nation until a moderator decides it should.</p>
    </div>
    <h2 class="h2">What you have passed up</h2>
    ${AMB.ledErr?`<p class="err" role="alert">${esc(AMB.ledErr)}</p>`:''}
    ${!AMB.led?(AMB.ledBusy?admSkel(4):''):notes.length?`<ul class="adm-tri">${notes.map(note).join('')}</ul>`:'<p class="hint" data-none="tray">You have passed nothing up yet.</p>'}`);
}

/* ── Commendations ── */
function ambPraiseView(){
  const d=AMB.d,cred=(d&&d.cred)||{left:0,of:3};
  return ambShell('amb-praise',`
    <p class="eyebrow">Ambassador&rsquo;s desk</p><h1 class="display">Commendations</h1>
    <p class="lede">The one thing an ambassador can hand out. ${cred.of} a week, no more, so it keeps meaning something: the nation you name gets a line in its region&rsquo;s chat and a mark on its page for a month. It costs them nothing and cannot be taken back.</p>
    ${!d?(!AMB.err?admSkel(5):''):`
    <p class="adm-fresh"><span class="adm-dot"></span> <b>${cred.left} left this week</b> of ${cred.of} · they come back on Monday</p>
    <div class="adm-detail">
      <p class="amb-give"><em>Left this week</em> <span class="amb-stars">${Array.from({length:cred.of},(_,i)=>`<i class="${i<cred.left?'on':''}"></i>`).join('')}</span></p>
      <div class="row" style="gap:16px;align-items:flex-start;margin:12px 0">
        <div class="field" style="flex:1 1 240px"><label for="amb-cfor">Which nation</label><input class="input" id="amb-cfor" value="${esc(AMB.cfor)}" placeholder="Its name, as it is written on its card"></div>
        <div class="field" style="flex:1 1 240px"><label for="amb-cwhy">What for</label>
          <select class="input" id="amb-cwhy">${Object.entries(AMB_WHY).map(([k,l])=>`<option value="${k}"${AMB.cwhy===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label for="amb-cx">The line everyone will read</label><input class="input" id="amb-cx" value="${esc(AMB.cx)}" placeholder="What they did, in a sentence"></div>
      ${AMB.cmsg?`<p class="hint" role="status">${esc(AMB.cmsg)}</p>`:''}
      <div class="row" style="margin-top:14px"><button class="btn" data-act="amb-commend"${AMB.cbusy||!cred.left?' disabled':''}>${AMB.cbusy?'Commending&hellip;':'Give the commendation'}</button></div>
      <p class="hint" style="margin-top:10px">Posted in that nation&rsquo;s own region chat under your name, with your mark beside it. Not your own nation, and not the same nation twice in a season.</p>
    </div>`}`);
}

/* ── What players ask ── */
function ambAsksView(){
  const d=AMB.d,asks=(d&&d.asks)||[];
  return ambShell('amb-asks',`
    <p class="eyebrow">Ambassador&rsquo;s desk</p><h1 class="display">What players ask</h1>
    <p class="lede">You are the one who hears the same question for the ninth time. Press the tally and the developers get a count instead of an anecdote: the questions worth answering inside the game, rather than in the chat, over and over, by you.</p>
    ${!d?(!AMB.err?admSkel(5):''):`
    ${asks.length?`<ul class="amb-tally">${asks.map(a=>`<li><b>${a.n}</b>
      <div><p style="font-weight:600">${esc(a.x)}</p><p class="hint">last heard ${esc(rel(a.la))}</p></div>
      <button class="btn small" data-act="amb-ask-again" data-x="${esc(a.x)}"${AMB.abusy?' disabled':''}>Heard it again</button></li>`).join('')}</ul>`
      :'<p class="hint" data-none="book">Nothing has been tallied yet. Add the first question below.</p>'}
    <div class="adm-detail">
      <div class="field"><label for="amb-ax">A question you keep hearing that is not on the list</label>
        <input class="input" id="amb-ax" value="${esc(AMB.ax)}" placeholder="In the player&rsquo;s own words, if you can remember them"></div>
      ${AMB.amsg?`<p class="hint" role="status">${esc(AMB.amsg)}</p>`:''}
      <div class="row" style="margin-top:14px"><button class="btn" data-act="amb-ask"${AMB.abusy?' disabled':''}>${AMB.abusy?'Adding&hellip;':'Add it'}</button></div>
    </div>
    <p class="hint" style="margin-top:14px">The developers read this beside the bug reports. Nothing here names a player.</p>`}`);
}

/*@lazy-view*/
function ambView(v){
  if(v==='amb-welcome')return ambWelcomeView();
  if(v==='amb-rooms')return ambRoomsView();
  if(v==='amb-silences')return ambSilencesView();
  if(v==='amb-passed')return ambPassedView();
  if(v==='amb-praise')return ambPraiseView();
  if(v==='amb-asks')return ambAsksView();
  return ambRoundView();
}
/* the desk stands in front of the ordinary page, the same way the portal does; anyone who is not an ambassador
   falls through to the game, so its address shows them nothing */
shell=(f=>function(){
  if(AMB_VIEWS.includes(S.view)&&ambOk()&&portalOk(S.view)){if(!AMB.at&&!AMB.busy)setTimeout(()=>ambLoad(false),0);return ambView(S.view);}
  return f.apply(this,arguments);})(shell);
go=(f=>function(v){
  if(AMB_VIEWS.includes(v)&&!AMB_VIEWS.includes(S.view)){admMenuOpen=false;AMB.msg='';AMB.pmsg='';AMB.cmsg='';AMB.amsg='';}
  if(v==='amb-silences'||v==='amb-passed')setTimeout(()=>ambLedgerLoad(false),0);
  return f.apply(this,arguments);})(go);

/* the ambassador's own writing: a welcome letter goes the ordinary way, from their nation, and the desk only records
   that the nation has been greeted */
function ambSendWelcome(uid,write){
  const row=ambNew().find(r=>r.uid===uid)||((AMB.d&&AMB.d.newly)||[]).find(r=>r.uid===uid);
  if(!row||AMB.sending)return;
  const x=String(AMB.draft||'').trim();
  if(write&&!x){AMB.msg='Write the welcome first.';render();return;}
  let wrote=false;
  if(write){
    let known=false;try{known=!!dmFind(uid);}catch(e){known=false;}
    if(!known){AMB.msg=`${row.name} is not in your letters yet. Open its page and write from there, or mark it greeted.`;render();return;}
    S.msgPeer=uid;S.msgDraft=x;S.dmCompose={};S.msgErr='';
    try{sendDm();}catch(e){S.msgErr='The letter could not be sent.';}
    wrote=!S.msgErr;
    if(!wrote){AMB.msg=S.msgErr||'The letter could not be sent.';S.msgErr='';render();return;}
    S.msgPeer=null;
  }
  AMB.sending=true;AMB.msg='';render();
  ambRequest({op:'ambGreet',uid,wrote}).then(r=>{
    if(r&&r.already)AMB.msg=`${r.already.nm||'Another ambassador'} had already greeted ${row.name}.`;
    else{AMB.msg='';AMB.greet='';AMB.draft='';toast(wrote?`Your welcome is on its way to ${row.name}.`:`${row.name} is marked greeted.`);}
    ambLoad(true);
  },e=>{AMB.msg=e.message||'That could not be recorded.';})
    .then(()=>{AMB.sending=false;render();});
}
/* a nation by the name an ambassador would type, or by its player ID if they have one. A name the region does not
   hold is handed to the server as it was typed, so the refusal says so rather than the desk guessing. */
function ambFindId(v){
  const q=String(v||'').trim();if(!q)return '';
  try{if(findNation(q))return q;}catch(e){}
  try{const f=nameFold(q),hit=allNations().find(x=>x&&x.n&&nameFold(x.n.name)===f);if(hit)return hit.id;}catch(e){}
  return q;
}
function ambPassSend(){
  if(AMB.pbusy)return;
  const x=String(AMB.px||'').trim();
  if(x.length<10){AMB.pmsg='Say a sentence or two about what you saw.';render();return;}
  AMB.pbusy=true;AMB.pmsg='';render();
  const uid=ambFindId(AMB.pfor);
  ambRequest({op:'ambPass',kind:AMB.pk,x,...(uid?{uid}:{}),...(AMB.prep?{rep:AMB.prep}:{}),...(AMB.pup?{up:AMB.pup}:{})}).then(()=>{
    AMB.px='';AMB.pfor='';AMB.pmsg='';AMB.prep='';AMB.pup='';toast('Passed to the moderators.');ambLedgerLoad(true);
  },e=>{AMB.pmsg=e.message||'The note could not be sent.';})
    .then(()=>{AMB.pbusy=false;render();});
}
function ambCommendSend(){
  if(AMB.cbusy)return;
  const uid=ambFindId(AMB.cfor),x=String(AMB.cx||'').trim();
  if(!uid){AMB.cmsg='Name the nation you are commending.';render();return;}
  if(x.length<10){AMB.cmsg='Write the line everyone will read.';render();return;}
  AMB.cbusy=true;AMB.cmsg='';render();
  ambRequest({op:'ambCommend',uid,why:AMB.cwhy,x}).then(r=>{
    AMB.cfor='';AMB.cx='';AMB.cmsg='';toast(`${(r&&r.name)||'That nation'} has been commended.`);ambLoad(true);
  },e=>{AMB.cmsg=e.message||'The commendation could not be given.';})
    .then(()=>{AMB.cbusy=false;render();});
}
function ambAskSend(x){
  if(AMB.abusy)return;
  const q=String(x||'').trim();
  if(q.length<8){AMB.amsg='Write the question in a few words.';render();return;}
  AMB.abusy=true;AMB.amsg='';render();
  ambRequest({op:'ambAsk',x:q}).then(r=>{
    AMB.ax='';AMB.amsg=r&&r.already?'You counted that one today already.':'';
    if(!(r&&r.already))toast('Counted. The developers see the tally.');
    ambLoad(true);
  },e=>{AMB.amsg=e.message||'That could not be counted.';})
    .then(()=>{AMB.abusy=false;render();});
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='amb-open'){e.preventDefault();go('amb');return;}
  if(!ambOk())return;
  if(a==='amb-tab'){e.preventDefault();go(el.dataset.v);const m=document.getElementById('adm-main');if(m)m.focus({preventScroll:true});return;}
  if(a==='amb-refresh'){ambLoad(true);ambLedgerLoad(true);render();return;}
  if(a==='amb-visit'){go('nation');uxVisit(el.dataset.id);return;}
  if(a==='amb-chat'){go('nation');setTimeout(()=>{try{rgcOpen(true);}catch(err){}},0);return;}
  if(a==='amb-topic'){location.hash='#community/'+encodeURIComponent(el.dataset.reg)+'/'+encodeURIComponent(el.dataset.id);return;}
  if(a==='amb-open-welcome'){const r=((AMB.d&&AMB.d.newly)||[]).find(x=>x.uid===el.dataset.id);if(!r)return;
    AMB.greet=r.uid;AMB.draft=ambWelcomeText(r.name);AMB.msg='';go('amb-welcome');
    setTimeout(()=>{const t=document.getElementById('amb-x');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);}},60);return;}
  if(a==='amb-cancel-welcome'){AMB.greet='';AMB.draft='';AMB.msg='';render();return;}
  if(a==='amb-send-welcome'){ambSendWelcome(el.dataset.id,true);return;}
  if(a==='amb-mark-greeted'){ambSendWelcome(el.dataset.id,false);return;}
  /* lift a silence: an ambassador their own, staff any (functions/regionchat.js, rcUnmute) */
  if(a==='amb-lift'){if(rolePreview()){toast('A preview changes nothing.');return;}el.disabled=true;
    rgcCivic({op:'rcUnmute',uid:el.dataset.id||''}).then(()=>{toast((el.dataset.nm||'The nation')+' may write in the chat again.');ambLedgerLoad(true);ambLoad(true);},
      err=>{el.disabled=false;toast(alErrText(err));});return;}
  if(a==='amb-pass-for'){AMB.pk=AMB_PASS[el.dataset.k]?el.dataset.k:'silence';AMB.pfor=el.dataset.id||'';AMB.prep=el.dataset.rep||'';AMB.pup=el.dataset.up||'';
    if(el.dataset.x&&!AMB.px)AMB.px=el.dataset.x;go('amb-passed');
    setTimeout(()=>{const t=document.getElementById('amb-px');if(t)t.focus();},60);return;}
  if(a==='amb-pass'){ambPassSend();return;}
  if(a==='amb-commend'){ambCommendSend();return;}
  if(a==='amb-ask'){ambAskSend(AMB.ax);return;}
  if(a==='amb-ask-again'){ambAskSend(el.dataset.x);return;}
});
document.addEventListener('input',e=>{
  if(!ambOk())return;const t=e.target;
  if(t.id==='amb-x')AMB.draft=t.value;
  else if(t.id==='amb-px')AMB.px=t.value;
  else if(t.id==='amb-pfor')AMB.pfor=t.value;
  else if(t.id==='amb-cfor')AMB.cfor=t.value;
  else if(t.id==='amb-cx')AMB.cx=t.value;
  else if(t.id==='amb-ax')AMB.ax=t.value;
});
document.addEventListener('change',e=>{
  if(!ambOk())return;const t=e.target;
  if(t.id==='amb-pk'){AMB.pk=AMB_PASS[t.value]?t.value:'threat';}
  else if(t.id==='amb-cwhy'){AMB.cwhy=AMB_WHY[t.value]?t.value:'newcomer';}
});

/* Mark unavailable actions clearly as well as blocking them in the event handlers. */
function roleDisable(){if(!rolePreview())return;const root=document.querySelector('.adm');if(root)root.querySelectorAll('button,input,textarea,select').forEach(el=>{if(el.id==='role-preview'||el.id==='role-preview-region'||ROLE_READ_ACTIONS.has(el.dataset.act))return;el.disabled=true;el.title='Unavailable in read-only preview';});}
render=(f=>function(){const r=f.apply(this,arguments);roleDisable();return r;})(render);

/*@lazy-end*/
