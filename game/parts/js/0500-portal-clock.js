/* ───────── the portal's clock ─────────
   Staff read the portal in a time zone of their own, whatever their device's clock says: the owner in Mexico City on a
   computer set to Dutch time, a team member in the Netherlands. The choice is kept in staffPrefs/<uid> {tz, t}, which only
   staff read (an admin may set another staff member's from their Player page), so it follows them to every device; a copy
   in this browser paints the first page before it arrives. While a portal page shows, every toLocaleString,
   toLocaleDateString and toLocaleTimeString that names no time zone of its own uses it, so all the portal's times follow
   without each page passing the zone along; times pinned to UTC (the statistics' days) keep theirs, and the game's own
   pages keep the device's clock. No choice ('') is the device's own time. */
const ADM_TZS=[['America/Mexico_City','Mexico City'],['Europe/Amsterdam','The Netherlands'],['Europe/London','London'],['America/New_York','New York'],['UTC','UTC']];
const ADM_TZ_LS='edictum.admtz';
function admTzOk(z){if(!z)return true;if(typeof z!=='string'||z.length>64)return false;try{new Intl.DateTimeFormat('en-GB',{timeZone:z});return true;}catch(e){return false;}}
const ADMTZ={z:(()=>{try{const z=localStorage.getItem(ADM_TZ_LS)||'';return admTzOk(z)?z:'';}catch(e){return '';}})(),busy:false,msg:'',other:null};
const admTzOn=()=>!!ADMTZ.z&&!!(S.isOwner||S.isMod)&&typeof S.view==='string'&&S.view.slice(0,5)==='admin';
(()=>{const P=Date.prototype;for(const k of ['toLocaleString','toLocaleDateString','toLocaleTimeString']){const f=P[k];
  P[k]=function(loc,o){return admTzOn()&&!(o&&o.timeZone)?f.call(this,loc,Object.assign({},o,{timeZone:ADMTZ.z})):f.call(this,loc,o);};}})();
const admTzDevice=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){return '';}};
/* "Mexico City (GMT−6)": a zone's name in the list, or its own, with its offset from UTC today */
function admTzName(z){
  const k=ADM_TZS.find(x=>x[0]===z),nm=k?k[1]:String(z||'').replace(/^.*\//,'').replace(/_/g,' ');
  let off='';try{const pt=new Intl.DateTimeFormat('en-GB',{timeZone:z||undefined,timeZoneName:'shortOffset'}).formatToParts(Date.now()).find(x=>x.type==='timeZoneName');off=pt?pt.value.replace('-','−'):'';}catch(e){}
  return off&&off!==nm?`${nm} (${off})`:nm;
}
function admTzOptions(cur){
  const dev=admTzDevice(),list=ADM_TZS.slice();if(cur&&!list.some(x=>x[0]===cur))list.push([cur,cur]);
  return `<option value=""${cur?'':' selected'}>This device’s clock${dev?' · '+esc(admTzName(dev)):''}</option>${list.map(([z])=>`<option value="${esc(z)}"${z===cur?' selected':''}>${esc(admTzName(z))}</option>`).join('')}`;
}
function admTzPicker(){
  return `<div class="adm-tz"><label for="adm-tz">Times shown in</label><select class="input" id="adm-tz"${ADMTZ.busy?' disabled':''}>${admTzOptions(ADMTZ.z)}</select>${ADMTZ.msg?`<p class="hint" aria-live="polite">${esc(ADMTZ.msg)}</p>`:''}</div>`;
}
function admTzUse(z){
  z=admTzOk(z)?String(z||''):'';const o=ADMTZ.other;if(o&&o.uid===S.uid&&!o.busy&&o.z!==null)o.z=z;
  if(z===ADMTZ.z)return false;ADMTZ.z=z;
  try{if(z)localStorage.setItem(ADM_TZ_LS,z);else localStorage.removeItem(ADM_TZ_LS);}catch(e){}
  return true;
}
/* one's own choice, as the server has it: on signing in, and live, so a change made on another device or by an admin lands */
function admTzListen(db,uid){
  quietListen(db.doc('staffPrefs/'+uid).as('portal.prefs'),d=>{const v=d&&d.exists?d.data()||{}:{};if(admTzUse(v.tz)&&typeof S.view==='string'&&S.view.slice(0,5)==='admin')render();},()=>{});
}
/* a staff member's choice, written by themself or by an admin; '' clears it (back to the device's clock) */
async function admTzSave(uid,z){
  if(!admTzOk(z))throw new Error('That time zone is unknown.');
  const ref=S.db.doc('staffPrefs/'+uid);
  if(z)await ref.set({tz:z,t:Date.now()});else await ref.delete();
}
async function admTzPick(z){
  if(ADMTZ.busy)return;const was=ADMTZ.z;admTzUse(z);ADMTZ.busy=true;ADMTZ.msg='';render();
  try{await admTzSave(S.uid,ADMTZ.z);}
  catch(e){admTzUse(was);ADMTZ.msg='Not saved: '+(e.message||e.code||'unknown error');}
  ADMTZ.busy=false;render();
}
/* the Player page of a staff member: their portal's clock, which an admin may set for them */
function adminClock(p){
  const o=ADMTZ.other;
  if(!o||o.uid!==p.uid){ADMTZ.other={uid:p.uid,z:null,busy:true,msg:''};admTzOtherLoad(p.uid);return '<p class="hint">Reading their choice…</p>';}
  if(o.z===null)return `<p class="hint">${o.msg?esc(o.msg):'Reading their choice…'}</p>`;
  return `<div class="row"><select class="input" id="admin-tz" data-id="${esc(p.uid)}" aria-label="Their portal's times"${o.busy?' disabled':''}>${admTzOptions(o.z)}</select></div>${o.msg?`<p class="hint" aria-live="polite">${esc(o.msg)}</p>`:''}`;
}
async function admTzOtherLoad(uid){
  let z=null,msg='';try{const d=await S.db.doc('staffPrefs/'+uid).get();z=d.exists?String((d.data()||{}).tz||''):'';if(!admTzOk(z))z='';}catch(e){msg='Could not read it: '+(e.message||e.code||'unknown error');}
  const o=ADMTZ.other;if(!o||o.uid!==uid)return;Object.assign(o,{z,busy:false,msg});if(S.view==='admin-players')render();
}
async function admTzOtherSet(uid,z){
  const o=ADMTZ.other;if(!o||o.uid!==uid||o.busy)return;const was=o.z;Object.assign(o,{z:admTzOk(z)?z:'',busy:true,msg:''});render();
  try{await admTzSave(uid,o.z);o.msg=`Saved: their portal now shows ${o.z?admTzName(o.z):'their device’s clock'}.`;if(uid===S.uid)admTzUse(o.z);}
  catch(e){o.z=was;o.msg='Not saved: '+(e.message||e.code||'unknown error');}
  o.busy=false;render();
}
document.addEventListener('change',e=>{const t=e.target;if(!t||!(S.isOwner||S.isMod))return;
  if(t.id==='adm-tz'){admTzPick(t.value);return;}
  if(t.id==='admin-tz'&&S.isOwner&&t.dataset.id){admTzOtherSet(t.dataset.id,t.value);}
});
const ADM_MOBILE=window.matchMedia('(max-width:900px)');
let admMenuOpen=false;
function admHideMenu(){
  admMenuOpen=false;const m=document.getElementById('adm-menu');if(m&&m.open)m.close();
  const b=document.getElementById('adm-menu-toggle');if(b)b.focus({preventScroll:true});
}
function admShowMenu(){
  const m=document.getElementById('adm-menu');if(!m||m.open)return;
  m.showModal();
  // Native cancel/close events can straddle a background redraw. Clear state and restore focus
  // synchronously so a redraw cannot reopen a drawer the player just dismissed.
  m.addEventListener('cancel',e=>{e.preventDefault();admHideMenu();},{once:true});
  m.addEventListener('close',()=>{if(m.isConnected&&!m.open&&ADM_MOBILE.matches)admHideMenu();},{once:true});
}
/* one icon per admin page, drawn like the player menu's (NAV_SVG: 24 grid, 1.7 stroke); pages that mirror a player page reuse its icon */
const ADM_ICONS={
  admin:NAV_SVG('<rect x="3.5" y="3.5" width="7" height="9" rx="1"/><rect x="13.5" y="3.5" width="7" height="5" rx="1"/><rect x="13.5" y="11.5" width="7" height="9" rx="1"/><rect x="3.5" y="15.5" width="7" height="5" rx="1"/>'),
  /* the queue of what is waiting: an in-tray */
  'admin-triage':NAV_SVG('<path d="M5.5 4.5h13l3 9v6.5h-19V13.5Z"/><path d="M2.5 13.5h5l1.5 2.5h6l1.5-2.5h5"/>'),
  /* and the balance page: a pair of scales */
  'admin-balance':NAV_SVG('<path d="M12 4.5v15"/><path d="M5 7.5h14"/><path d="M5 7.5 2.5 13.5h5Z"/><path d="M19 7.5 16.5 13.5h5Z"/><path d="M8.5 19.5h7"/>'),
  'admin-stats':NAV_SVG('<path d="M3.5 3.5v17h17"/><path d="m7 15 3.8-4.3 3.2 2.8 5.5-6.5"/>'),
  'admin-shop':NAV_ICONS.shop,
  'admin-feed':NAV_SVG('<path d="M2.5 12h4l2.5-6.5 5 13 2.5-6.5h5"/>'),
  'admin-players':NAV_SVG('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5.2 5.2"/><circle cx="10.5" cy="9" r="2"/><path d="M7.2 14.2c.7-1.5 1.9-2.3 3.3-2.3s2.6.8 3.3 2.3"/>'),
  'admin-alliances':NAV_SVG('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  'admin-online':NAV_SVG('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><circle cx="18" cy="8" r="2.2" fill="currentColor"/>'),
  'admin-watch':NAV_SVG('<path d="M6 15.5V10.5a6 6 0 0 1 12 0v5l1.8 2.5H4.2Z"/><path d="M10 20.5h4"/>'),
  /* the Frontier Orchestrator: a compass rose over new ground */
  'admin-efo':NAV_SVG('<circle cx="12" cy="12" r="8.5"/><path d="m8.5 15.5 2.2-4.8 4.8-2.2-2.2 4.8Z"/>'),
  'admin-regions':NAV_ICONS.world,
  'admin-reports':NAV_SVG('<path d="M4 4.5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-4.5 3.5v-3.5H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z"/><path d="M12 7.5v4.5"/><circle cx="12" cy="14.2" r=".9" fill="currentColor" stroke="none"/>'),
  'admin-sus':NAV_SVG('<path d="M12 3.5 21 19.5H3Z"/><path d="M12 9.5v5"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>'),
  'admin-hidden':NAV_SVG('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path d="m4 4 16 16"/>'),
  'admin-bans':NAV_SVG('<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>'),
  'admin-ambnotes':NAV_SVG('<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.6" ry="8.5"/><path d="M3.5 12h17"/>'),
  'admin-help':NAV_SVG('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="m6 6 3.5 3.5M14.5 14.5 18 18M18 6l-3.5 3.5M9.5 14.5 6 18"/>'),
  /* email to support@ and privacy@: an envelope */
  'admin-inbox':NAV_SVG('<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="m3.5 6.5 8.5 7 8.5-7"/>'),
  'admin-bugs':NAV_ICONS.bugs,
  'admin-edicts':NAV_ICONS.issues,
  'admin-news':NAV_ICONS.devnews,
  'admin-board':NAV_ICONS.community,
  'admin-health':NAV_SVG('<path d="M12 19.5S3.5 14.8 3.5 9a4.3 4.3 0 0 1 8.5-1.6A4.3 4.3 0 0 1 20.5 9c0 5.8-8.5 10.5-8.5 10.5Z"/><path d="M7 12h2.3l1.4-2.4 2.2 4.6 1.4-2.2H17"/>'),
  'admin-notes':NAV_SVG('<rect x="3" y="6.5" width="18" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
  'admin-audit':NAV_SVG('<rect x="5" y="4.5" width="14" height="16" rx="1.5"/><path d="M9 3.5h6v3H9Z"/><path d="M8.5 10.5h7M8.5 14h7M8.5 17.5h4"/>')};
function admShell(v,body){
  const n=ADMH.d?admhNeeds(ADMH.d):ADM.d&&ADM.d.help;setTimeout(awCount,0);
  const tab=(k,l,count)=>`<a href="#${k}" data-act="adm-tab" data-v="${k}"${v===k?' aria-current="page"':''}><span class="adm-nav-ic">${ADM_ICONS[k]||NAV_IC_DEF}</span><span class="adm-nav-l">${l}</span>${count?` <span class="chip">${count}</span>`:''}</a>`;
  const group=(label,links)=>`<section class="adm-nav-group" aria-label="${label}"><h2 class="adm-nav-label">${label}</h2>${links}</section>`;
  return `<div class="adm">
    <dialog id="adm-menu" class="adm-sidebar" role="${ADM_MOBILE.matches?'dialog':'complementary'}" aria-label="Admin navigation"${ADM_MOBILE.matches?'':' open'}>
      <div class="adm-brand"><span class="wordmark">Edictum</span>${S.isOwner&&!modPreview()?'<span class="adm-pill">Admin</span>':'<span class="adm-pill mod">Mod</span>'}<button type="button" class="btn ghost small adm-menu-close" data-act="adm-menu-close" aria-label="Close admin menu">Close</button></div>
      ${rolePicker()}<nav class="adm-nav" aria-label="Admin portal">
        ${group('Today',tab('admin-triage','Needs attention',triCount()))}
        ${(!S.isOwner||modPreview())?(S.isDesk&&!modPreview()?group('Support',tab('admin-bugs','Bug reports',dkNavCount())):'')+group('Moderation',tab('admin-reports','Reports',ADM.d&&ADM.d.reports&&ADM.d.reports.length)+tab('admin-chat','Region chats')+tab('admin-flagup','Flag uploads',fuaNew())+tab('admin-ambnotes','Ambassadors&rsquo; notes',abnWaiting())+tab('admin-council','World Assembly Council')):`${group('World',tab('admin','Overview')+tab('admin-stats','Statistics')+tab('admin-bugs','Bug reports',dkNavCount())+tab('admin-shop','Shop statistics')+tab('admin-letters','Letter statistics')+tab('admin-survey','Player survey')+tab('admin-feed','Live feed')+tab('admin-players','Player search')+tab('admin-online','Online players',ADMX.online&&ADMX.online.players.length)+tab('admin-alliances','Alliances')+tab('admin-diplomacy','Diplomatic relations',faaCount())+tab('admin-watch','Watchlist &amp; alerts',AW.unseen)+tab('admin-regions','Region control')+tab('admin-forbidden','Forbidden Reach')+tab('admin-efo','Frontier Orchestrator'))}
        ${group('Moderation',tab('admin-reports','Reports',ADM.d&&ADM.d.reports&&ADM.d.reports.length)+tab('admin-chat','Region chats')+tab('admin-flagup','Flag uploads',fuaNew())+tab('admin-sus','Suspicious',AUDIT.size)+tab('admin-hidden','Hidden nations')+tab('admin-bans','Banned players'))}
        ${group('Support',tab('admin-inbox','Inbox',admiNeeds(ADMH.d))+tab('admin-help','Help queries',n)+tab('admin-mentors','Mentors',typeof mtaWaiting==='function'?mtaWaiting():0)+tab('admin-ambnotes','Ambassadors&rsquo; notes',abnWaiting())+tab('admin-gone','Recently dissolved')+tab('admin-fading','Fading nations'))}
        ${group('Game content',tab('admin-edicts','All edicts')+tab('admin-news','Development news')+tab('admin-board','Community boards')+tab('admin-colloquium','Colloquium Conditorum',typeof ccaWaiting==='function'?ccaWaiting():0)+tab('admin-flagc','Flag competition',window.fcaRep||0)+tab('admin-certamen','Certamen',window.ctaRep||0)+tab('admin-council','World Assembly Council',wcaWaiting())+tab('admin-notes','Banknote design guide')+tab('admin-balance','Balance'))}
        ${group('Operations',tab('admin-health','Save health')+tab('admin-audit','Admin audit log'))}`}
      </nav>
      ${admTzPicker()}
      <button type="button" class="btn ghost adm-return" data-act="admin-close">← Back to the game</button>
    </dialog>
    <main class="adm-main" id="adm-main" tabindex="-1"><button type="button" id="adm-menu-toggle" class="btn ghost adm-menu-toggle" data-act="adm-menu-open" aria-haspopup="dialog" aria-controls="adm-menu">☰ Admin menu</button>${roleBanner()}${admFresh(v)}${body}</main>
  </div>`;
}
ADM_MOBILE.addEventListener('change',()=>{admMenuOpen=false;const m=document.getElementById('adm-menu');if(!m)return;if(m.open)m.close();m.setAttribute('role',ADM_MOBILE.matches?'dialog':'complementary');if(!ADM_MOBILE.matches)m.show();});
render=(f=>function(){const r=f.apply(this,arguments);if(admMenuOpen&&ADM_MOBILE.matches)admShowMenu();return r;})(render);
shell=(f=>function(){if(ADM_PAGES.includes(S.view)&&portalOk(S.view))return adminView(S.view);if(ADM_EXTRA.includes(S.view)&&S.isOwner)return adminExtraView(S.view);if(S.view==='admin-help'&&S.isOwner)return adminHelpView();if(S.view==='admin-inbox'&&S.isOwner)return adminInboxView();if(S.view==='admin-sus'&&S.isOwner)return adminSusView();if(S.view==='admin-edicts'&&S.isOwner)return adminEdictsView();if(S.view==='admin-stats'&&S.isOwner)return adminStatsView();if(S.view==='admin-notes'&&S.isOwner)return admShell('admin-notes',cuGuideHTML());if(S.view==='admin-shop'&&S.isOwner)return adminShopView();if(regBlocked())return maintenanceView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v!==S.view){admMenuOpen=false;if(ADM_EXTRA.includes(v))ADMX.loaded[v]=false;}if(ADM_PAGES.includes(v)&&S.view!==v){if(!ADM_VIEWS.includes(S.view))ADM.seen=0;ADM.act='';ADM.ask=null;}if(v==='admin-help'&&S.view!=='admin-help'){ADMH.seen=0;ADMH.act='';ADMH.ask=null;}if(v==='admin-inbox'&&S.view!=='admin-inbox'){ADMH.seen=0;ADMI.act='';ADMI.ask=null;ADMI.st=null;}if(v==='help'&&S.view!=='help')supReset();return f.apply(this,arguments);})(go);
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='admin-open'){e.preventDefault();go(S.isOwner?'admin':'admin-reports');return;}
  if(a==='adm-tab'){e.preventDefault();if(el.dataset.v==='admin-players'&&S.isOwner){ADMX.player=null;ADMX.menu=false;}go(el.dataset.v);const m=document.getElementById('adm-main');if(m)m.focus({preventScroll:true});return;}
  if(a==='adm-menu-open'){admMenuOpen=true;admShowMenu();return;}
  if(a==='adm-menu-close'){admHideMenu();return;}
  if(a==='admin-close'){ROLE_PREVIEW.role='admin';ROLE_PREVIEW.serial++;go('nation');return;}
  if(a==='admin-refresh'){admLoad(true);render();return;}
  if(a==='adm-ask-no'){ADM.ask=null;render();return;}
  if(/^adm-(delpost|delpost-yes|hide|hide-yes|rename|rename-yes|remove|remove-yes|ban|ban-yes|close|unhide|unban)$/.test(a)){if(S.isOwner||S.isMod&&/^adm-(delpost|delpost-yes|close)$/.test(a))admAct(a,el.dataset.id);return;}
  if(a==='report-nation'||a==='report-post'){
    const id=el.dataset.id||el.dataset.a,x=findNation(id);if(!x||x.npc)return;
    let info={kind:'nation',target:id,reg:REG.id,name:fullName(x.n),x:[x.n.motto,x.n.about,x.n.anth&&x.n.anth.nm?'Anthem: '+x.n.anth.nm:'',typeof x.n.anthL==='string'?x.n.anthL.slice(0,300):''].filter(Boolean).join(' · ').slice(0,900)};
    if(a==='report-post'){const p=((S.rmb[id]||{}).posts||[]).find(q=>q.id===el.dataset.p);if(!p)return;info={kind:'post',target:id,post:p.id,reg:REG.id,name:x.n.name,x:p.x};}
    Promise.resolve(window.claude&&window.claude.use('report')).then(r=>{if(r)r.open(info);else toast('Reporting needs a connection to the region.');});
    return;
  }
});

/* ───────── staff operations ───────── */
setInterval(()=>{if(S.isOwner&&S.view==='admin-online'&&!document.hidden&&!ADMX.busy)adminExtraLoad('admin-online');},30000);
const ADMX={loaded:{},busy:false,err:'',q:'',reg:'',act:'',eng:'',sort:'',watchWhy:'',watchFor:'',watchBusy:false,watchMsg:'',onceFor:'',onceAsk:'',onceBusy:false,onceMsg:'',onceLink:'',query:null,search:null,player:null,health:null,audit:null,target:'',ask:null,reasons:{},modes:{},regionBusy:'',message:'',mod:null,modReason:'',modBusy:false,modMsg:'',note:'',noteFor:'',noteBusy:false,noteMsg:'',noteDrop:'',clubDays:30,clubWhy:'',clubBusy:false,clubMsg:'',packP:'',packWhy:'',packBusy:false,packMsg:''};
async function adminRequest(data){const api=await window.claude.use('admin');if(!api)throw new Error('The admin service needs a connection.');if(modPreview()){if(!['player','ambNotes','flagUps'].includes(data.op))throw new Error('The moderator preview is read-only.');data={...data,previewRole:'moderator'};}return api.request(data);}
const adminTime=t=>t?new Date(t).toLocaleString():'No confirmed save';
async function adminExtraLoad(v,more=false,refresh=false){
  if(ADMX.busy)return;ADMX.busy=true;ADMX.err='';ADMX.loaded[v]=true;render();
  try{
    if(v==='admin-players'){
      if(!more)ADMX.query={q:ADMX.q,reg:ADMX.reg,act:ADMX.act,eng:ADMX.eng,sort:ADMX.sort};
      const d=await adminRequest({op:'search',...ADMX.query,offset:more&&ADMX.search?ADMX.search.next:0,refresh});
      if(more&&ADMX.search)d.players=ADMX.search.players.concat(d.players);ADMX.search=d;
    }
    if(v==='admin-health')ADMX.health=await adminRequest({op:'health'});
    if(v==='admin-online')ADMX.online=await adminRequest({op:'online'});
    if(v==='admin-alliances'){ADMX.alls=await adminRequest({op:'alliances'});if(ADMX.alc)ADMX.alc=await adminRequest({op:'alChat',aid:ADMX.alc.aid});}
    if(v==='admin-audit'){
      const d=await adminRequest({op:'audit',target:ADMX.target,after:more&&ADMX.audit?ADMX.audit.next:''});
      if(more&&ADMX.audit)d.events=ADMX.audit.events.concat(d.events);ADMX.audit=d;
    }
  }catch(e){ADMX.err=e.message||'The admin service could not be reached.';}
  finally{ADMX.busy=false;if(ADM_EXTRA.includes(S.view))render();}
}
/* Region control › Front page: the region newcomers are shown first (regionStatus/<id> def, through the admin console's
   regionDefault op; none set: the game's own FIRST_REG), and how fresh the front page's figures and maps are (home/live
   every five minutes by the homeLive Cloud Function, functions/home-live.js; home/map-<region> every night by GitHub
   Actions, home-maps.yml). */
const AHOME={at:0,busy:false,live:null,maps:{},err:'',pick:'',saving:false};
function admHomeLoad(){
  if(AHOME.busy||!S.db||Date.now()-AHOME.at<60000)return;AHOME.busy=true;AHOME.at=Date.now();
  Promise.resolve().then(()=>S.db.doc('home/live').get()).then(async s=>{
    AHOME.live=s&&s.exists?s.data():null;const ids=Object.keys((AHOME.live&&AHOME.live.r)||{}).filter(id=>REG_BY_ID[id]);
    const docs=await Promise.all(ids.map(id=>S.db.doc('home/map-'+id).get().then(x=>[id,x&&x.exists?x.data():null],()=>[id,null])));
    AHOME.maps=Object.fromEntries(docs.map(([id,d])=>[id,d?{at:+d.at||0,n:(d.ns||[]).filter(x=>!x.npc).length}:null]));AHOME.err='';
  },e=>{AHOME.err='The front page’s figures could not be read.';}).finally(()=>{AHOME.busy=false;if(S.view==='admin-regions')render();});
}
function admFrontPage(){
  admHomeLoad();
  const L=AHOME.live,now=Date.now(),def=Object.keys(RCTRL.states).find(id=>RCTRL.states[id]&&RCTRL.states[id].def===true)||'',open=regionsByAvail().filter(R=>regMode(R.id)==='enabled');
  const pick=AHOME.pick||def,age=t=>t?rel(+t):'never',late=(t,ms)=>!t||now-t>ms;
  const liveLine=L?`Figures from ${esc(age(L.at))}: <b>${fmt0(L.c&&L.c.n||0)}</b> player nations, <b>${fmt0(L.c&&L.c.a||0)}</b> active in the past 24 hours, <b>${fmt0(L.c&&L.c.e||0)}</b> edicts decided, <b>${(L.ev||[]).length}</b> events in the live bar.`:'No figures yet: the homeLive function has not run.';
  const maps=Object.keys(AHOME.maps).sort((a,b)=>regName(a).localeCompare(regName(b))).map(id=>{const m=AHOME.maps[id];return `<li>${esc(regName(id))}: ${m?`drawn ${esc(age(m.at))}, ${m.n} player ${m.n===1?'nation':'nations'}${late(m.at,36*3600e3)?' <span class="chip">Late</span>':''}`:'not drawn yet'}</li>`;}).join('');
  return `<section class="adm-home" aria-labelledby="adm-home-h"><h2 class="h2" id="adm-home-h">Front page</h2>
    <div class="adm-home-g"><div class="adm-home-c"><h3 class="lbl-h">Default region for newcomers</h3>
      <p class="hint">The region the front page shows first and founds in, unless the visitor chooses another (or came by a recruiting link). It must be open.</p>
      <div class="row"><select class="input" id="adm-home-def" data-adm-home="def"><option value=""${!pick?' selected':''}>The game’s own (${esc(regName(FIRST_REG))})</option>${open.map(R=>`<option value="${R.id}"${pick===R.id?' selected':''}>${esc(R.name)}</option>`).join('')}</select>
        <button type="button" class="btn small" data-act="adm-home-def"${AHOME.saving||pick===def?' disabled':''}>${AHOME.saving?'Saving…':'Save'}</button></div>
      <p class="hint">Now: <b>${esc(def?regName(def):'the game’s own, '+regName(FIRST_REG))}</b>.</p></div>
    <div class="adm-home-c"><h3 class="lbl-h">Live figures</h3><p class="${L&&late(L.at,20*60000)?'err':'hint'}">${liveLine}${L&&late(L.at,20*60000)?' They are late: check the homeLive function’s logs (Firebase console › Functions), or the latest Deploy run, which warns when it left the function out.':''}</p>
      <h3 class="lbl-h" style="margin-top:12px">Region maps <span class="hint">(drawn each night)</span></h3>${maps?`<ul class="adm-home-l">${maps}</ul>`:'<p class="hint">No maps yet: the Front page maps workflow has not run.</p>'}
      ${AHOME.err?`<p class="err">${esc(AHOME.err)}</p>`:''}</div></div></section>`;
}
async function admHomeSave(){
  if(AHOME.saving)return;const reg=AHOME.pick;AHOME.saving=true;ADM.err='';render();
  try{await adminRequest({op:'regionDefault',reg});await regionControls();toast(reg?`New visitors now start in ${regName(reg)}.`:`New visitors now start in the game’s own default, ${regName(FIRST_REG)}.`);AHOME.pick='';}
  catch(e){ADM.err=e.message||'The default region could not be saved.';}
  finally{AHOME.saving=false;render();}
}
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.admHome==='def'){AHOME.pick=t.value;render();}});
document.addEventListener('click',e=>{const el=e.target.closest('[data-act="adm-home-def"]');if(el&&!el.disabled)admHomeSave();});
function adminRegionControl(id){
  const disabled=regDisabled(id),busy=ADMX.regionBusy===id,mode=ADMX.modes[id]||'maintenance';
  if(ADMX.ask!==id)return `<div class="row">${disabled?`<button class="btn ghost small" data-act="region-enable" data-id="${id}"${ADMX.regionBusy?' disabled':''}>${busy?'Updating…':'Enable region'}</button>`:''}<button class="btn ghost small" data-act="region-ask" data-id="${id}"${ADMX.regionBusy?' disabled':''}>${disabled?'Change status…':'Disable region…'}</button></div>`;
  return `<div class="adm-ask"><label class="admh-lbl" for="region-mode-${id}">Player-facing status</label><select class="input adm-region-reason" id="region-mode-${id}" data-region-mode="${id}"><option value="maintenance"${mode==='maintenance'?' selected':''}>Maintenance</option><option value="coming_soon"${mode==='coming_soon'?' selected':''}>Coming soon</option></select><label class="admh-lbl" for="region-reason-${id}">Reason (staff only)</label><input class="input adm-region-reason" id="region-reason-${id}" data-region-reason="${id}" maxlength="300" value="${esc(ADMX.reasons[id]||(mode==='coming_soon'?'Preparing the region for launch':'Scheduled maintenance'))}"><p>Players will see “${mode==='coming_soon'?'Coming soon':'Maintenance'}” and its matching message. Their nation records are kept.</p><div class="row"><button class="btn danger small" data-act="region-disable" data-id="${id}"${busy?' disabled':''}>${busy?'Updating…':disabled?'Apply status':'Confirm disable'}</button><button class="btn ghost small" data-act="region-cancel">Cancel</button></div></div>`;
}
async function adminSetRegion(id,enabled){
  if(ADMX.regionBusy)return;ADMX.regionBusy=id;ADMX.message='';ADM.err='';render();
  const mode=enabled?'enabled':ADMX.modes[id]||'maintenance';
  try{await adminRequest({op:'region',reg:id,enabled,mode,reason:enabled?'Region opened':ADMX.reasons[id]||(mode==='coming_soon'?'Preparing the region for launch':'Scheduled maintenance')});ADMX.ask=null;ADMX.message=`${regName(id)} is now ${enabled?'enabled':mode==='coming_soon'?'marked Coming soon':'under maintenance'}.`;await regionControls();}
  catch(e){ADM.err=e.message||'The region could not be updated.';}
  finally{ADMX.regionBusy='';render();if(ADMX.message)toast(ADMX.message);}
}
/* who is behind a nation, as Firebase Authentication knows the account (functions/admin.js, account()) */
const ADM_SIGN_IN={google:'Google',microsoft:'Microsoft',email:'Email link',email_unverified:'Email, not verified',discord:'Discord'};
function adminAccount(a){
  if(!a)return '<p class="hint">No sign-in account: the player deleted it, or it never existed.</p>';
  const when=t=>t?`${esc(new Date(t).toLocaleString())} <span class="hint">(${esc(rel(t))})</span>`:'Not recorded';
  return `<dl><dt>Account type</dt><dd>${a.kind==='registered'?'Registered':'Guest'}${a.admin?' <span class="chip">Admin</span>':''}${a.disabled?' <span class="chip">Disabled</span>':''}</dd><dt>Linked sign-ins</dt><dd>${a.linked.length?a.linked.map(k=>esc(ADM_SIGN_IN[k]||k)).join(', '):'None'}</dd><dt>Last sign-in</dt><dd>${when(a.lastSignIn)}</dd><dt>Last token refresh</dt><dd>${when(a.lastRefresh)}</dd><dt>Account created</dt><dd>${when(a.created)}</dd><dt>IP address</dt><dd>${a.ip?`<code>${esc(a.ip)}</code> <span class="hint">last seen ${esc(rel(a.ipAt))}; kept 90 days</span>`:'Not recorded in the last 90 days'}</dd></dl>`;
}
/* hiding, renaming, deleting and banning any nation from its details: each asks for a reason and is confirmed
   first, and every action goes through the moderation path (and the audit log) that reports use */
const ADM_MOD_ASK={hide:['Hide <b>%</b> from other players? It disappears from their maps, regions and boards; its owner can still play it and is told why.','Yes, hide'],
  rename:['Ask the player of <b>%</b> for a new name? Until they save one, the nation is hidden from other players; they can keep playing and are told why.','Yes, ask for a new name'],
  remove:['Delete <b>%</b> for good? The nation and its posts are deleted and its reports closed; the player may found a new one.','Yes, delete'],
  ban:['Ban the player of <b>%</b>? Their nation and posts are deleted and the account can no longer play. A guest can come back by clearing their browser; a linked account cannot.','Yes, ban']};
function adminModActions(p){
  if(p.uid===S.uid)return '<p class="hint">This is your own account. Moderation actions are for other players.</p>';
  const busy=ADMX.modBusy?' disabled':'',b=(a,l,c='')=>`<button class="btn ghost small${c}" data-act="admin-mod" data-a="${a}" data-id="${esc(p.uid)}"${busy}>${l}</button>`;
  const ask=ADMX.mod&&ADMX.mod.uid===p.uid&&ADM_MOD_ASK[ADMX.mod.a],a=ask&&ADMX.mod.a;
  return `<div class="row">${p.hidden?b('unhide',p.rename?'Unhide without a new name':'Unhide'):p.exists?b('hide','Hide the nation…'):''}${p.exists&&!p.rename?b('rename','Force a rename…'):''}${p.exists?b('remove','Delete the nation…'):''}${p.banned?b('unban','Unban'):b('ban','Ban the player…',' adm-danger')}</div>
    ${ask?`<div class="adm-ask" id="admin-mod-ask"><p>${ask[0].replace('%',()=>esc(p.name))}</p>${admImpactBox(p.uid,a)}
      ${admReasonPick('admin-mod-why-pick',a)}<label class="admh-lbl" for="admin-mod-reason">Reason (the player is told this, and it is kept in the audit log)</label><input class="input" id="admin-mod-reason" maxlength="300" value="${esc(ADMX.modReason)}">${a==='ban'?admBanDays('admin-mod-days'):''}
      <div class="row"><button class="btn ${a==='hide'||a==='rename'?'':'danger '}small" data-act="admin-mod-yes" data-a="${a}" data-id="${esc(p.uid)}"${busy}>${ADMX.modBusy?'Working…':a==='ban'?ask[1]+admDaysWord(ADMR.days):ask[1]}</button><button class="btn ghost small" data-act="admin-mod-no">Cancel</button></div></div>`:''}
    ${ADMX.modMsg?`<p class="hint" aria-live="polite">${esc(ADMX.modMsg)}</p>`:''}`;
}
async function adminModerate(a,uid){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.modBusy)return;
  const reason=ADMX.modReason.trim(),name=String(p.name||'').slice(0,80);
  if(ADM_MOD_ASK[a]&&!reason){ADMX.modMsg='Write a reason first.';render();document.getElementById('admin-mod-reason')?.focus();return;}
  ADMX.modBusy=true;ADMX.modMsg='';render();
  try{
    await adminRequest({op:'moderate',action:a,target:uid,reason:reason||(a==='unban'?'Lifted account ban':'Restored nation visibility'),name,...(a==='ban'&&ADMR.days?{days:ADMR.days}:{})});
    ADMX.mod=null;ADMX.modReason='';
    ADMX.modMsg={hide:`${name} is hidden from other players.`,rename:`${name} is hidden until its player chooses a new name.`,unhide:`${name} is visible to other players again.`,remove:`${name} was deleted.`,ban:`The player of ${name} is banned${admDaysWord(ADMR.days)} and the nation deleted.`,unban:'The player is no longer banned.'}[a];
    if((a==='remove'||a==='ban')&&ADMX.search){const before=ADMX.search.players.length;ADMX.search.players=ADMX.search.players.filter(x=>x.uid!==uid);ADMX.search.total-=before-ADMX.search.players.length;}
  }catch(e){ADMX.modMsg='That did not work: '+(e.message||e.code||'unknown error');}
  try{ADMX.player=await adminRequest({op:'player',uid});}catch(e){}
  ADMX.modBusy=false;admLoad(true);render();
}
/* The player page (5 Dec 2026; the owner: "a mess, a long scroll", 6,328 px in nineteen sections one under another).
   A player opens on a page of their own, with the way back to the list they came from. Their name, ID, standing and the
   ways to act stay at the top while it scrolls, with what is worth a look before anything else, and six tabs share out
   the rest. Every tab is drawn and the others hidden, so what is typed in one survives a switch, and each section's
   explanation waits behind its ⓘ. A moderator keeps a short page of their own (below). */
const ADM_PTABS=[['overview','Overview'],['nation','Nation'],['money','Account &amp; money'],['history','Reports &amp; history'],['staff','Staff tools'],['mod','Moderation']];
const admPtab=()=>ADM_PTABS.some(t=>t[0]===ADMX.ptab)?ADMX.ptab:'overview';
const admModState=p=>p.banned?'Banned':p.rename?'Hidden until the player chooses a new name':p.hidden?'Hidden':!p.exists&&p.removed?'Nation deleted by a moderator':'No restrictions';
const admSeen=p=>{const a=p.account,n=p.nation;return Math.max(p.savedAt||0,a&&a.lastRefresh||0,n&&n.t||0);};
const ADP_I='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 11v6"/><path d="M12 7h.01"/></svg>';
/* a section of a tab: its heading, an ⓘ for what it is for (in the page, hidden until asked for), then the section */
function admSec(k,title,body,info){
  const open=!!(ADMX.info&&ADMX.info[k]);
  return `<section class="adp-sec" aria-labelledby="adp-h-${k}"><div class="adp-sh"><h3 class="help-h3" id="adp-h-${k}">${title}</h3>${info?`<button type="button" class="adp-ib" data-act="adp-info" data-k="${k}" aria-expanded="${open}" aria-controls="adp-i-${k}" aria-label="About ${esc(title)}">${ADP_I}</button>`:''}</div>${info?`<p class="hint adp-info" id="adp-i-${k}"${open?'':' hidden'}>${info}</p>`:''}${body}</section>`;
}
/* what is worth a look before anything else, each with the tab that has it */
function admFlags(p){
  const now=Date.now(),R=p.reports||{},a=p.account,n=p.nation,tx=(p.purchases&&p.purchases.tx)||[],al=p.alts||[],L=[];
  if(p.banned)L.push(['Banned','mod']);else if(p.rename)L.push(['Hidden until a new name','mod']);else if(p.hidden)L.push(['Hidden from other players','mod']);
  const wk=(R.against||[]).filter(x=>now-x.t<7*DAY).length;
  if(wk)L.push([`${wk} ${wk===1?'report':'reports'} in the last 7 days`,'history']);
  if(al.length)L.push([`Same address as ${al[0].name||'an account with no nation'}${al.length>1?` and ${al.length-1} more`:''}`,'money']);
  if(a&&a.disabled)L.push(['Account disabled','money']);
  if(tx.some(t=>t.refund))L.push(['Refund asked','money']);
  if(tx.some(t=>!t.ok))L.push(['A purchase not delivered','money']);
  if(tx.some(t=>(t.adj||[]).some(x=>/chargeback/i.test(String(x.action||'')))))L.push(['Chargeback','money']);
  if(p.rc&&(p.rc.h==='ip'||p.rc.h==='dev'))L.push([`Recruit held: same ${p.rc.h==='dev'?'device':'address'}`,'nation']);
  if(n&&n.bq&&n.bq.st)L.push([`${n.bq.st} queued ${n.bq.st===1?'work':'works'} timed oddly`,'nation']);
  if(p.watch)L.push(['On the watchlist','mod']);
  return L;
}
/* the top of the page, which stays put while it scrolls */
function admPlayerHead(p){
  const a=p.account,c=p.club||{},now=Date.now(),cur=admPtab(),seen=admSeen(p),st=admModState(p),flags=admFlags(p),u=esc(p.uid);
  const against=((p.reports||{}).against||[]).length;
  const mi=(k,l,d)=>`<button type="button" role="menuitem" data-act="adp-mod" data-a="${k}" data-id="${u}"${d?' class="adm-danger"':''}>${l}</button>`;
  const menu=p.uid===S.uid?'':`<div class="adp-mw"><button type="button" class="btn small" data-act="adp-menu" aria-haspopup="menu" aria-expanded="${!!ADMX.menu}"${ADMX.menu?' aria-controls="adp-menu"':''}>Moderate <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${ADMX.menu?`<div class="adp-menu" role="menu" id="adp-menu" aria-label="Moderate ${esc(p.name)}">${p.hidden?mi('unhide',p.rename?'Unhide without a new name':'Unhide'):p.exists?mi('hide','Hide the nation…'):''}${p.exists&&!p.rename?mi('rename','Force a rename…'):''}${p.exists?mi('remove','Delete the nation…'):''}${p.banned?mi('unban','Unban'):mi('ban','Ban the player…',1)}${mi('watch',p.watch?'The watchlist…':'Add to the watchlist…')}</div>`:''}</div>`;
  const view=p.exists?(p.reg===REG.id?`<button type="button" class="btn ghost small" data-act="visit" data-id="${u}">View nation</button>`:obsVisitBtn(p.reg,p.uid))+pvBtn(p.reg,p.uid):'';
  const chips=[...rolePills(p.uid),a?`<span class="chip${a.disabled?' bad':''}">${a.disabled?'Disabled':a.kind==='registered'?'Registered':'Guest'}</span>`:'<span class="chip">No account</span>',
    c.until>now?`<span class="chip ok">Club · ${c.plan==='comp'?'free':c.plan==='gift'?'gifted':'paying'}</span>`:'',
    `<span class="chip${st==='No restrictions'?' ok':' bad'}">${esc(st)}</span>`,p.watch?'<span class="chip bad">Watched</span>':''].join('');
  return `<header class="adp-head"><div class="adp-top"><div class="adp-who"><h1 class="adp-name">${esc(p.name)}</h1>
      <p class="adp-sub"><span>${p.reg?esc(regName(p.reg)):'No nation'}</span><span aria-hidden="true">·</span><code>${u}</code><button type="button" class="linkish small" data-act="adp-copy" data-id="${u}">Copy ID</button><span aria-hidden="true">·</span><span>Last seen ${seen?esc(rel(seen)):'never'}</span></p></div>
    <div class="adp-acts"><button type="button" class="btn ghost small" data-act="adp-note">Add note</button>${view}${menu}</div></div>
    <p class="adp-chips">${chips}</p>
    ${flags.length?`<div class="adp-flags" role="group" aria-label="Worth a look"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg><b>Worth a look</b>${flags.map(([t,k])=>`<button type="button" class="adp-flag" data-act="adm-ptab" data-v="${k}">${esc(t)}</button>`).join('')}</div>`:''}
    <div class="adp-tabs" role="tablist" aria-label="${esc(p.name)}">${ADM_PTABS.map(([k,l])=>`<button type="button" role="tab" class="adp-tab" id="adp-t-${k}" data-act="adm-ptab" data-v="${k}" aria-controls="adp-p-${k}" aria-selected="${k===cur}" tabindex="${k===cur?0:-1}">${l}${k==='history'&&against?`<span class="adp-n" title="Reports against them">${against}</span>`:''}</button>`).join('')}</div></header>`;
}
/* the overview: the cards, the latest staff note and the latest events */
function admOverview(p){
  const N=p.staffNote&&Array.isArray(p.staffNote.entries)?p.staffNote.entries:[],e=N[0],ev=admEvents(p).slice(0,5);
  const who=by=>by===S.uid?'you':by?`<code>${esc(String(by).slice(0,8))}…</code>`:'a colleague';
  return `${adminCards(p)}<div class="adp-row">
    <section class="adp-sec" aria-labelledby="adp-h-ln"><h3 class="help-h3" id="adp-h-ln">Latest staff note</h3>${e?`<p class="hint">${esc(adminTime(e.t))} · ${who(e.by)}</p><div class="adm-note-x">${esc(e.text)}</div>`:'<p class="hint">Nothing written about this player yet.</p>'}
      <div class="row"><button type="button" class="btn ghost small" data-act="adp-note">${N.length>1?`All ${N.length} notes · add one`:'Add a note'}</button></div></section>
    <section class="adp-sec adp-wide" aria-labelledby="adp-h-le"><h3 class="help-h3" id="adp-h-le">Latest events</h3>${ev.length?admEvList(ev):'<p class="hint">Nothing recorded yet.</p>'}
      <div class="row"><button type="button" class="btn ghost small" data-act="adm-ptab" data-v="history">Full timeline</button></div></section></div>`;
}
function adminPlayerDetail(p){
  if(!p)return '';
  const cur=admPtab(),st=admModState(p),u=esc(p.uid);
  const panel=(k,html)=>`<div class="adp-panel" role="tabpanel" id="adp-p-${k}" aria-labelledby="adp-t-${k}"${k===cur?'':' hidden'}>${html}</div>`;
  return `<section class="adm-detail adp" aria-label="Player details">${admPlayerHead(p)}
    ${panel('overview',admOverview(p))}
    ${panel('nation',admSec('nation','Nation',adminNation(p,true))+`<div class="adp-row">${admSec('recruit','Recruiting',adminRecruit(p))}${admSec('letters','Letters with other players',adminLetters(p),'Letters are private. Open them only to look into a report or a rule break. Each list and each conversation you open is written to the admin audit log with your reason; the player is not told.')}</div>`)}
    ${panel('money',`<div class="adp-row">${admSec('account','Account',adminAccount(p.account))}${admSec('once','One-time sign-in',adminOnce(p),'For a player who cannot get back in. The link signs whoever opens it in to this nation, once, within a day; the player is asked first, and then shown how to make sure they can get back in on their own. A new link cancels the last. The player gets a letter from the Edictum Team when it is used.')}</div>`
      +admSec('alts','Same address',adminAlts(p),'Other accounts last seen from the same address in the last 90 days. A shared household, school or mobile network can explain this.')
      +admSec('buy','Purchases',adminPurchases(p)))}
    ${panel('history',admSec('reports','Reports and tickets',adminReports(p))+admSec('timeline','Timeline',adminTimeline(p)))}
    ${panel('staff',admSec('roles','Roles',adminRoles(p),ADM_ROLES_INFO)
      +(isStaff(p.uid)||isModId(p.uid)?admSec('clock','Portal clock',adminClock(p),'The time zone their admin portal shows its times in, on every device. “This device’s clock” follows the clock of whatever they play on.'+(p.uid===S.uid?' This is your own: the same choice as at the foot of the admin menu.':'')):'')
      +admSec('give','Give',adminGive(p),ADM_GIVE_INFO)
      +admSec('notes','Staff notes',adminNotes(p)))}
    ${panel('mod',admSec('mod','Moderation',`<dl><dt>Moderation</dt><dd>${esc(st)}${p.note?': '+esc(p.note):''}</dd></dl>${adminModActions(p)}<div class="row"><button type="button" class="btn ghost small" data-act="admin-history" data-id="${u}">View admin history</button></div>`)
      +admSec('watch','Watchlist',adminWatch(p),'The alerts job reports when this player plays again, changes name or region, is reported or loses the nation, and the watchlist compares their nation with now.'))}
  </section>`;
}
/* the player page at a glance, and its panels (functions/admin.js, overview()) */
const ADM_PRODUCT={winterpack:'Winter Pack',founder:'Founder’s Package',idpack:'Identity Card Pack',vip:'Chancery Club, monthly',vipyear:'Chancery Club, yearly',giftvip:'Gifted Club month',bfpack:'Black Friday Pack',orpack:'Old Republic Pack',sailpack:'Age of Sail Pack',cbpack:'Central Bank Pack',tulippack:'Tulip Mania Pack',cartopack:'Cartographer’s Pack',embpack:'Embassy Stationery',mayapack:'Mayan Pack',afripack:'African Kingdoms Pack',beastpack:'Bestiary Pack',sparpack:'Spartan Pack'};
/* a transaction's product, or a basket's products */
const admProd=t=>Array.isArray(t.products)&&t.products.length>1?'Basket: '+t.products.map(k=>ADM_PRODUCT[k]||k).join(' + '):ADM_PRODUCT[t.product]||t.product;
const admEdict=id=>{try{return (ISSUE_BY_ID[id]||{}).t||id;}catch(e){return id;}};
function adminCards(p){
  const a=p.account,c=p.club||{},n=p.nation,now=Date.now(),R=p.reports||{},against=(R.against||[]).length,al=p.alts||[],seen=admSeen(p);
  const card=(l,v,sub,warn)=>`<div class="adm-card${warn?' warn':''}"><span>${l}</span><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`;
  return `<div class="adm-cards">${[
    card('Account',a?(a.disabled?'Disabled':a.kind==='registered'?'Registered':'Guest'):'No account',a&&a.linked&&a.linked.length?esc(a.linked.map(k=>ADM_SIGN_IN[k]||k).join(', ')):'',a&&a.disabled),
    card('Chancery Club',c.until>now?(c.plan==='comp'?'Free':c.plan==='gift'?'Gifted':'Paying'):'No',c.until>now?'until '+esc(adminTime(c.until)):''),
    card('Founded',n&&n.founded?esc(fmtDate(n.founded)):'–',n?`${Number(n.dec)||0} ${n.dec===1?'ruling':'rulings'}`:''),
    card('Population',n?esc(fmtPop(Number(n.pop)||0)):'–',n?`${n.cities} ${n.cities===1?'city':'cities'} · ${n.claims} claims`:''),
    card('Engagement',n&&Array.isArray(n.eng)?admEng(n.eng)+' <span class="hint">of 100</span>':'–'),
    card('Purchases',String(((p.purchases||{}).tx||[]).length)),
    card('Reports against',against,'',against>0),
    card('Same address',al.length,al.length?esc(al[0].name||'no nation'):'',al.length>0)].join('')}</div>`;
}
function adminNation(p,own){
  const n=p.nation,save=own?`<dt>Last confirmed save</dt><dd>${esc(adminTime(p.savedAt))}</dd><dt>Server revision</dt><dd>${p.revision}</dd><dt>Reporting sessions</dt><dd>${(p.sessions||[]).length}</dd>`:'';
  if(!n)return '<p class="hint">No nation saved.</p>'+(own?`<dl>${save}</dl>`:'');
  return `<dl><dt>Founded</dt><dd>${n.founded?esc(adminTime(n.founded)):'–'}</dd><dt>Rulings</dt><dd>${n.dec}${n.inbox?` · ${n.inbox} waiting`:''}</dd><dt>Cities / claims</dt><dd>${n.cities} / ${n.claims}</dd><dt>Tutorial</dt><dd>${n.tut} tasks done${n.lists?` · lists ${esc(n.lists)}`:''}</dd>${save}${n.features&&n.features.length?`<dt>Uses</dt><dd>${esc(n.features.join(', '))}</dd>`:''}</dl>
    ${typeof adminQueue==='function'?adminQueue(n):''}`;
}
function adminAlts(p){
  const L=p.alts||[];if(!p.account||!p.account.ip)return '<p class="hint">No address on record (kept 90 days).</p>';
  if(!L.length)return '<p class="hint">No other account was seen from this address in the last 90 days.</p>';
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nation</th><th>Region</th><th>Seen there</th><th></th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.name||'No nation')}<br><code>${esc(x.uid)}</code></td><td>${x.reg?esc(regName(x.reg)):'–'}</td><td>${esc(adminTime(x.at))}</td><td><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(x.uid)}">Inspect</button></td></tr>`).join('')}</tbody></table></div>`;
}
function adminPurchases(p){
  const P=p.purchases;if(!P)return '';
  const link=P.ctm?`<a href="https://${P.env==='live'?'':'sandbox-'}vendors.paddle.com/customers-v2/${encodeURIComponent(P.ctm)}" target="_blank" rel="noopener">Open customer in Paddle</a>`:'No Paddle customer yet';
  return `<p>${link}</p>${P.tx.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Paid</th><th>Product</th><th>Status</th><th>Transaction</th></tr></thead><tbody>${P.tx.map(t=>`<tr><td>${esc(adminTime(t.t))}</td><td>${esc(admProd(t))}${t.gift?'<br><span class="hint">gift'+(t.payer?' from <code>'+esc(t.payer)+'</code>':'')+'</span>':''}</td><td>${esc(t.status)}${t.ok?'':' · not delivered'}${t.refund?' · refund asked ('+esc(t.refund)+')':''}${t.adj.map(a=>'<br>'+esc(a.action+' '+a.status)).join('')}</td><td><code>${esc(t.id)}</code></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No transactions.</p>'}`;
}
function adminReports(p){
  const R=p.reports||{},why=x=>`<time>${esc(adminTime(x.t))}</time>${esc(REPORT_WHY[x.reason]||x.reason)}${x.note?': '+esc(x.note):''}`;
  const G=[['Reports against this player',R.against||[],x=>`${why(x)} · by <button class="linkish" data-act="admin-inspect" data-id="${esc(x.by)}">${esc(x.by.slice(0,8))}…</button>`],
    ['Reports filed by this player',R.by||[],x=>`${why(x)} · about ${esc(x.name||x.target)}`],
    ['Support tickets',R.tickets||[],x=>`<time>${esc(adminTime(x.t))}</time>${esc(x.topic)} · ${esc(x.st)}${x.n?` · ${x.n} ${x.n===1?'reply':'replies'}`:''}${x.x?': '+esc(x.x):''}`],
    ['Bug reports',R.bugs||[],x=>`<time>${esc(adminTime(x.t))}</time>${esc(x.ti)} · ${esc(x.st)}`]];
  /* the kinds with nothing in them share one line */
  const none=G.filter(g=>!g[1].length).map(g=>g[0].toLowerCase());
  return G.filter(g=>g[1].length).map(([h,L,f])=>`<p class="hint">${h} (${L.length})</p><ul class="adm-tl">${L.map(x=>`<li>${f(x)}</li>`).join('')}</ul>`).join('')
    +(none.length?`<p class="hint">No ${none.length>1?none.slice(0,-1).join(', ')+' or '+none[none.length-1]:none[0]}.</p>`:'');
}
/* everything on record about the player, newest first, as [time, kind, text]: the timeline filters by kind */
function admEvents(p){
  const ev=[],a=p.account,add=(t,k,txt)=>{if(t)ev.push([t,k,txt]);};
  if(a){add(a.created,'play','Account created');add(a.lastSignIn,'play','Last sign-in');}
  if(p.nation){add(p.nation.founded,'play','Nation founded');for(const r of p.nation.rulings||[])add(r.t,'play','Ruled on '+esc(admEdict(r.id))+(r.o<0?' · skipped':` · option ${r.o+1}`));}
  for(const s of p.sessions||[])add(s.t,'play',`Session report · ${esc(s.device||'device')} · ${esc(s.status||'')}`);
  for(const t of (p.purchases||{}).tx||[])add(t.t,'money','Bought '+esc(admProd(t))+(t.adj&&t.adj.length?' · '+esc(t.adj.map(x=>x.action).join(', ')):''));
  const R=p.reports||{};
  for(const x of R.against||[])add(x.t,'reports','Reported: '+esc(REPORT_WHY[x.reason]||x.reason));
  for(const x of R.by||[])add(x.t,'reports','Filed a report about '+esc(x.name||x.target));
  for(const x of R.tickets||[])add(x.t,'reports','Support ticket: '+esc(x.topic));
  for(const x of R.bugs||[])add(x.t,'reports','Bug report: '+esc(x.ti));
  for(const x of p.actions||[])add(x.t,'staff','Admin: '+esc(x.action.replace(/_/g,' '))+(x.reason?' · '+esc(x.reason):'')+(x.outcome==='failed'?' (failed)':''));
  return ev.sort((x,y)=>y[0]-x[0]);
}
const ADP_TLK={play:'Play',money:'Money',reports:'Reports',staff:'Staff'};
const admEvList=L=>`<ul class="adm-tl adp-ev">${L.map(([t,k,x])=>`<li><time>${esc(adminTime(t))}</time><span class="adp-k ${k}">${ADP_TLK[k]}</span><span>${x}</span></li>`).join('')}</ul>`;
/* the timeline, ten at a time (up to 80), of one kind or all */
function adminTimeline(p){
  const ev=admEvents(p);if(!ev.length)return '<p class="hint">Nothing recorded yet.</p>';
  const n=k=>k==='all'?ev.length:ev.filter(e=>e[1]===k).length,f=ADMX.tlF&&ADMX.tlF!=='all'&&n(ADMX.tlF)?ADMX.tlF:'all';
  const L=ev.filter(e=>f==='all'||e[1]===f).slice(0,80),show=ADMX.tlMore?L:L.slice(0,10);
  const fl=(k,l)=>`<button type="button" class="adp-fl" data-act="adp-tl" data-v="${k}" aria-pressed="${f===k}">${l} · ${n(k)}</button>`;
  return `<div class="adp-tlf" role="group" aria-label="Which events">${fl('all','All')}${Object.entries(ADP_TLK).filter(([k])=>n(k)).map(([k,l])=>fl(k,l)).join('')}</div>${admEvList(show)}${L.length>show.length?`<button type="button" class="btn ghost small" data-act="adp-tl-more">Show ${L.length-show.length} more</button>`:''}`;
}
/* The four roles an admin hands out, one switch each (functions/admin.js setMod, setAmb, setWiki; the mentors' setMentor):
   a moderator gets the green Mod pill and badge and a portal with the report queue and every region's chat; an Edictum
   Ambassador the blue pill and Silence in a chat line's menu; a Wiki Administrator the silver pill and no powers; a mentor
   the light blue pill and the Mentor Desk. Roles stack. A moderator reading a player never sees this (their own page). */
const ADM_ROLES_INFO='A moderator sees the Reports queue and every region’s chat in a small portal, can silence players, delete chat lines, remove a reported line and close reports; hiding, removing and banning stay with admins. An ambassador has the blue pill on their nation card and beside their lines in the chats, and can silence a player from a chat line’s menu: no portal, no removing lines, no lifting a silence, and never staff or another ambassador. A wiki administrator looks after the players’ Edictum Wiki: in the game it is a title and nothing more, the silver pill on their nation card, beside their lines in the chats and on their Community Board posts. A mentor answers players’ questions on the Mentor Desk and needs a linked sign-in; most come through an application, under Support › Mentors. Roles stack: with more than one, every pill shows, and the name takes the colour of the highest: admin, then moderator, then wiki administrator, then ambassador. Moderators and ambassadors reload the game to get their tools.';
function adminRoles(p){
  const u=esc(p.uid),mod=isModId(p.uid),amb=isAmbId(p.uid),wiki=isWikiId(p.uid),staff=isStaff(p.uid);
  const sw=(act,on,yes,no,busy)=>`<button type="button" role="switch" class="adp-sw" aria-checked="${on}" data-act="${act}" data-v="${on?'off':'on'}" data-id="${u}"${busy?' disabled':''}><span class="u-sr">${on?no:yes}</span></button>`;
  const tile=(name,head,ctl,desc)=>`<div class="adp-role"><p class="adp-role-h"><b>${name}</b> ${head}</p>${ctl}<p class="adp-role-d">${desc}</p></div>`;
  const msgs=[ADMX.modRoleMsg,ADMX.ambRoleMsg,ADMX.wikiRoleMsg].filter(Boolean).map(m=>`<p class="hint" aria-live="polite">${esc(m)}</p>`).join('');
  return `<div class="adp-roles">
    ${tile('Moderator',mod?MOD_PILL:'<span class="chip">Not a moderator</span>',staff&&!mod?'':sw('admin-modrole',mod,'Appoint as moderator','Stand down as moderator',ADMX.modRoleBusy),staff&&!mod?'This player is an admin.':'Reports queue and region chats: silence, delete lines, close reports.')}
    ${tile('Ambassador',amb?AMB_PILL:'<span class="chip">Not an ambassador</span>',staff&&!amb?'':sw('admin-ambrole',amb,'Appoint as ambassador','Stand down as ambassador',ADMX.ambRoleBusy),staff&&!amb?`This player is ${mod?'a moderator':'an admin'}, and can silence players already.`:'Blue pill; can silence from a chat line. No portal.')}
    ${tile('Wiki administrator',wiki?WIKI_PILL:'<span class="chip">Not a wiki administrator</span>',sw('admin-wikirole',wiki,'Appoint as wiki administrator','Stand down as wiki administrator',ADMX.wikiRoleBusy),'Silver pill. A title, with no powers.')}
    ${adminMentorRole(p)}</div>${msgs}`;
}
async function adminModRoleSet(uid,on){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.modRoleBusy)return;
  ADMX.modRoleBusy=true;ADMX.modRoleMsg='';render();
  try{await adminRequest({op:'setMod',uid,on});if(!S.staffMod)S.staffMod=new Set();if(on)S.staffMod.add(uid);else S.staffMod.delete(uid);if(on&&S.ambs)S.ambs.delete(uid);ADMX.modRoleMsg=on?'Appointed. They see the Mod pill once they reload the game.':'No longer a moderator.';}
  catch(e){ADMX.modRoleMsg='That did not work: '+(e.message||e.code||'unknown error');}
  ADMX.modRoleBusy=false;render();
}
async function adminAmbRoleSet(uid,on){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.ambRoleBusy)return;
  ADMX.ambRoleBusy=true;ADMX.ambRoleMsg='';render();
  try{await adminRequest({op:'setAmb',uid,on});if(!S.ambs)S.ambs=new Set();if(on)S.ambs.add(uid);else S.ambs.delete(uid);ADMX.ambRoleMsg=on?'Appointed. Everyone sees the blue Ambassador pill now; they can silence players once they reload the game.':'No longer an ambassador.';}
  catch(e){ADMX.ambRoleMsg='That did not work: '+(e.message||e.code||'unknown error');}
  ADMX.ambRoleBusy=false;render();
}
async function adminWikiRoleSet(uid,on){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.wikiRoleBusy)return;
  ADMX.wikiRoleBusy=true;ADMX.wikiRoleMsg='';render();
  try{await adminRequest({op:'setWiki',uid,on});if(!S.wikis)S.wikis=new Set();if(on)S.wikis.add(uid);else S.wikis.delete(uid);ADMX.wikiRoleMsg=on?'Appointed. Everyone sees the silver Wiki Administrator pill now.':'No longer a wiki administrator.';}
  catch(e){ADMX.wikiRoleMsg='That did not work: '+(e.message||e.code||'unknown error');}
  ADMX.wikiRoleBusy=false;render();
}
/* the player's Chancery Club, and a free membership an admin turns on or off (functions/admin.js, club()) */
const ADM_CLUB_DAYS=[[7,'A week'],[30,'30 days'],[90,'90 days'],[365,'A year'],[3650,'Ten years']];
function adminClub(p){
  const c=p.club||{},now=Date.now(),comp=c.comp&&c.comp.until>now?c.comp:null,on=c.until>now,busy=ADMX.clubBusy?' disabled':'';
  const paid=on&&c.plan!=='comp'&&c.plan!=='gift'?` Paid membership${c.renews?`, renews ${esc(adminTime(c.renews))}`:''}${c.status&&c.status!=='active'?` (${esc(c.status.replace('_',' '))})`:''}.`:on&&c.plan==='gift'?' A gifted month.':'';
  const state=on?`<span class="chip ok">Member</span> until ${esc(adminTime(c.until))}.${paid}`:'<span class="chip">Not a member</span>';
  return `<p>${state}</p>${comp?`<p class="hint">Free membership granted by ${comp.by===S.uid?'you':`<code>${esc(comp.by)}</code>`} ${esc(rel(comp.at))}, until ${esc(adminTime(comp.until))}${comp.why?': '+esc(comp.why):''}.</p>`:''}
    <div class="field"><label for="admin-club-why">Reason (kept in the audit log)</label><input class="input" id="admin-club-why" maxlength="500" value="${esc(ADMX.clubWhy)}" placeholder="e.g. Tester, contest prize, support goodwill"></div>
    <div class="row"><select class="input" id="admin-club-days" aria-label="How long">${ADM_CLUB_DAYS.map(([d,l])=>`<option value="${d}"${ADMX.clubDays===d?' selected':''}>${l}</option>`).join('')}</select><button class="btn small" data-act="admin-club" data-v="on" data-id="${esc(p.uid)}"${busy}>${comp?'Change free membership':'Enable the Club'}</button>${comp?`<button class="btn ghost small adm-danger" data-act="admin-club" data-v="off" data-id="${esc(p.uid)}"${busy}>Disable the free membership</button>`:''}</div>
    ${ADMX.clubMsg?`<p class="hint" aria-live="polite">${esc(ADMX.clubMsg)}</p>`:''}`;
}
async function adminClubSet(uid,on){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.clubBusy)return;
  const reason=ADMX.clubWhy.trim();if(!reason){ADMX.clubMsg='Write a reason first.';render();document.getElementById('admin-club-why')?.focus();return;}
  ADMX.clubBusy=true;ADMX.clubMsg='';render();
  try{const r=await adminRequest({op:'club',uid,days:on?ADMX.clubDays:0,reason});p.club=r.club;ADMX.clubWhy='';ADMX.clubMsg=on?'The Club is enabled for this player.':'The free membership is switched off.';}
  catch(e){ADMX.clubMsg='That did not work: '+(e.message||e.code||'unknown error');}
  ADMX.clubBusy=false;render();
}
/* the Shop's packs: which the player owns and how, and a pack an admin gives for free or takes back (functions/admin.js,
   pack(); functions/shop.js, setGrant). The Founder's Package is not given here, and the Club has its own switch above. */
function adminPacks(p){
  const L=Array.isArray(p.packs)?p.packs:[],busy=ADMX.packBusy?' disabled':'';
  if(!L.length)return '<p class="hint">The pack list could not be read.</p>';
  const free=L.filter(k=>!k.owned&&!k.incl&&!k.given),pick=free.some(k=>k.p===ADMX.packP)?ADMX.packP:(free[0]||{}).p||'';
  return `${free.length?`<div class="field"><label for="admin-pack-p">Which pack (${free.length} they do not have)</label><select class="input" id="admin-pack-p">${free.map(k=>`<option value="${esc(k.p)}"${k.p===pick?' selected':''}>${esc(k.name)}</option>`).join('')}</select></div>`:'<p class="hint">This player owns every pack.</p>'}
    <div class="field"><label for="admin-pack-why">Reason (kept in the audit log; the player never sees it)</label><input class="input" id="admin-pack-why" maxlength="500" value="${esc(ADMX.packWhy)}" placeholder="e.g. Contest prize, tester, support goodwill"></div>
    ${free.length?`<div class="row"><button type="button" class="btn small" data-act="admin-pack" data-v="on" data-id="${esc(p.uid)}"${busy}>Give this pack</button></div>`:''}${ADMX.packMsg?`<p class="hint" aria-live="polite">${esc(ADMX.packMsg)}</p>`:''}`;
}
/* what the player has already, bought or given: given packs can be taken back from here */
function admOwns(p){
  const c=p.club||{},now=Date.now(),L=Array.isArray(p.packs)?p.packs:[],own=(p.purchases||{}).owns||{},busy=ADMX.packBusy?' disabled':'',u=esc(p.uid);
  const who=g=>g.by===S.uid?'you':`<code>${esc(String(g.by).slice(0,8))}…</code>`;
  const lc=(Array.isArray(p.lcg)?p.lcg:[]).reduce((s,g)=>s+(Number(g.k)||0),0);
  const all=(c.until>now?`<span class="adp-chip ok">Chancery Club · ${c.plan==='comp'?'free':c.plan==='gift'?'gifted':'paying'}, until ${esc(adminTime(c.until))}</span>`:'')
    +(own.founder?'<span class="adp-chip">Founder’s Package · bought</span>':'')
    +L.filter(k=>k.owned||k.incl||k.given||k.fg).map(k=>k.given?`<span class="adp-chip given">${esc(k.name)} · given by ${who(k.given)} ${esc(rel(k.given.at))}${k.given.why?': '+esc(k.given.why):''} <button type="button" class="linkish small adm-danger" data-act="admin-pack" data-v="off" data-p="${esc(k.p)}" data-id="${u}"${busy}>Take back</button></span>`
      :`<span class="adp-chip">${esc(k.name)} · ${k.fg?'the founders’ thank-you gift':k.incl?'in the Founder’s Package':'bought '+esc(adminTime(k.owned))}</span>`).join('')
    +(lc?`<span class="adp-chip">${lc} land ${lc===1?'credit':'credits'} granted</span>`:'');
  return `<p class="hint adp-owns-h">Already theirs</p><div class="adp-owns" id="admin-packs">${all||'<span class="hint">Nothing yet.</span>'}</div>`;
}
const ADM_GIVE_INFO='Nothing is charged, and Shop statistics list gifts apart from sales. A free Club membership starts now and runs for the chosen time, with every Club benefit and a monthly pick; it does not touch a paid membership, which is cancelled or refunded in Paddle. A given pack is theirs at once, like a bought one: every piece in Customise, shown to other players, and their Shop calls it a gift from the Edictum team. The Edictum Team writes them a letter in Messages when you give a pack and when you take one back, and taking it back takes its pieces off. Land credits are added once to the nation’s bonus land credits (up to their cap) the next time its game is open, at once if it is open now, with a line in its record giving the reason. Every reason is kept in the audit log.';
function adminGive(p){
  const g=['club','pack','land'].includes(ADMX.give)?ADMX.give:'club';
  const seg=(k,l)=>`<button type="button" class="adp-seg" data-act="adp-give" data-v="${k}" aria-pressed="${g===k}">${l}</button>`;
  const form=(k,h)=>`<div class="adp-gf" id="adp-g-${k}"${g===k?'':' hidden'}>${h}</div>`;
  return `<div class="adp-segs" role="group" aria-label="What to give">${seg('club','Club membership')}${seg('pack','A shop pack')}${seg('land','Land credits')}</div>${form('club',adminClub(p))}${form('pack',adminPacks(p))}${form('land',adminLand(p))}${admOwns(p)}`;
}
async function adminPackSet(uid,pk,on){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.packBusy)return;
  const L=Array.isArray(p.packs)?p.packs:[];
  if(on&&!L.some(k=>k.p===pk&&!k.owned&&!k.incl&&!k.given))pk=(L.find(k=>!k.owned&&!k.incl&&!k.given)||{}).p||'';
  if(!pk){ADMX.packMsg='Choose a pack.';render();return;}
  const reason=ADMX.packWhy.trim();if(!reason){ADMX.packMsg='Write a reason first.';render();document.getElementById('admin-pack-why')?.focus();return;}
  const name=(L.find(k=>k.p===pk)||{}).name||pk;
  ADMX.packBusy=true;ADMX.packMsg='';render();
  try{const r=await adminRequest({op:'pack',uid,p:pk,on,reason});p.packs=r.packs;ADMX.packWhy='';ADMX.packP='';ADMX.packMsg=on?`The ${name} is theirs now. A letter from the Edictum Team tells them.`:`The ${name} is taken back. A letter from the Edictum Team tells them.`;}
  catch(e){ADMX.packMsg='That did not work: '+(e.message||e.code||'unknown error');}
  ADMX.packBusy=false;render();
}
/* the staff's private notes on a player (functions/admin.js, note()): one text, which the player never sees */
/* a one-time sign-in link for a player who cannot get back in (functions/once.js): emailed to the verified address on
   their account (the safe way), or copied for the admin to send. It works once, within a day, and a new one cancels the
   last; the player is asked before it is used, then guided to make sure they can get back in on their own */
function adminOnce(p){
  const o=p.once,mine=ADMX.onceFor===p.uid,ask=mine?ADMX.onceAsk:'',busy=ADMX.onceBusy?' disabled':'';
  if(!p.account||!o)return '<p class="hint">No sign-in account: there is nothing to sign in to.</p>';
  if(!p.exists)return '<p class="hint">This player has no nation, so a link would sign in to nothing.</p>';
  const by=x=>x===S.uid?'you':`<code>${esc(x)}</code>`;
  const state=o.live?`A link is waiting: made ${esc(rel(o.at))} by ${by(o.by)}, ${o.via==='mail'?`emailed to ${esc(o.to)}`:'copied to send by hand'}. It works once, until ${esc(new Date(o.exp).toLocaleString())}.`
    :o.usedAt?`No link waiting. The last one signed the player in ${esc(rel(o.usedAt))}.`:'No link made for this player yet.';
  const confirm={mail:`Make a one-time sign-in link for <b>${esc(p.name)}</b> and email it to <b>${esc(o.mail)}</b>, the verified address on the account?`,
    copy:`Make a one-time sign-in link for <b>${esc(p.name)}</b> to copy? Anyone who opens it can sign in to this nation, until it is used or a day has passed: send it only to the player, by a way you know is theirs.`}[ask];
  return `<p>${state}</p>
    ${confirm?`<div class="adm-ask" id="admin-once-ask"><p>${confirm}${o.live?' The link waiting now stops working.':''}</p><div class="row"><button class="btn small" data-act="admin-once-yes" data-v="${ask}" data-id="${esc(p.uid)}"${busy}>${ADMX.onceBusy?'Working…':ask==='mail'?'Yes, email it':'Yes, make the link'}</button><button class="btn ghost small" data-act="admin-once-no">Cancel</button></div></div>`
      :`<div class="row">${o.mail?`<button class="btn ghost small" data-act="admin-once" data-v="mail" data-id="${esc(p.uid)}"${busy}>Email a link to ${esc(o.mail)}</button>`:''}<button class="btn ghost small" data-act="admin-once" data-v="copy" data-id="${esc(p.uid)}"${busy}>${o.mail?'Copy a link instead':'Copy a link'}</button>${o.live?`<button class="btn ghost small" data-act="admin-once-yes" data-v="revoke" data-id="${esc(p.uid)}"${busy}>Cancel the link</button>`:''}</div>`}
    ${!o.mail?'<p class="hint">The account has no verified email address, so the link can only be copied.</p>':''}
    ${mine&&ADMX.onceLink?`<div class="field"><label for="admin-once-link">The link (shown once: copy it now)</label><input class="input" id="admin-once-link" readonly value="${esc(ADMX.onceLink)}"></div><div class="row"><button class="btn ghost small" data-act="admin-once-copy">Copy the link</button></div>`:''}
    ${mine&&ADMX.onceMsg?`<p class="hint" aria-live="polite">${esc(ADMX.onceMsg)}</p>`:''}`;
}
async function adminOnceDo(v,uid){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.onceBusy)return;
  ADMX.onceBusy=true;ADMX.onceFor=uid;ADMX.onceMsg='';ADMX.onceLink='';render();
  try{
    const r=await adminRequest({op:'once',step:v,uid});p.once=r.once;ADMX.onceAsk='';
    if(v==='mail')ADMX.onceMsg=`The Herald emailed the link to ${r.sent}. It works once, within a day.`;
    else if(v==='copy'){ADMX.onceLink=r.link;ADMX.onceMsg='Send it to the player yourself. It works once, within a day.';}
    else ADMX.onceMsg='The link no longer works.';
  }catch(e){ADMX.onceMsg='That did not work: '+(e.message||e.code||'unknown error');}
  ADMX.onceBusy=false;render();
}
/* The staff's case file on a player (functions/admin.js, note): one entry per note, each kept as it was written and
   beside who wrote it, so two admins reading the same player never write over each other. Newest first. */
function adminNotes(p){
  const n=p.staffNote||{entries:[]},L=Array.isArray(n.entries)?n.entries:[],val=ADMX.noteFor===p.uid?ADMX.note:'';
  const who=by=>by===S.uid?'you':by?`<code>${esc(String(by).slice(0,8))}…</code>`:'a colleague';
  const entry=e=>`<li class="adm-note"><p class="hint">${esc(adminTime(e.t))} · ${who(e.by)}${ADMX.noteDrop===e.id?'':` · <button type="button" class="linkish" data-act="admin-note-drop" data-id="${esc(p.uid)}" data-e="${esc(e.id)}">Delete</button>`}</p>
    <div class="adm-note-x">${esc(e.text)}</div>
    ${ADMX.noteDrop===e.id?`<div class="adm-ask"><p>Delete this note? It is gone for good; the audit log keeps that you deleted one, never its words.</p><div class="row"><button class="btn danger small" data-act="admin-note-drop-yes" data-id="${esc(p.uid)}" data-e="${esc(e.id)}"${ADMX.noteBusy?' disabled':''}>Yes, delete</button><button class="btn ghost small" data-act="admin-note-drop-no">Cancel</button></div></div>`:''}</li>`;
  return `${L.length?`<ul class="adm-notes">${L.map(entry).join('')}</ul>`:'<p class="hint">Nothing written about this player yet.</p>'}
    <div class="field"><label for="admin-note">Add a note</label><textarea class="input" id="admin-note" data-id="${esc(p.uid)}" maxlength="4000" rows="4" placeholder="What you found, what you decided, what to watch for" aria-describedby="admin-note-h">${esc(val)}</textarea>
    <span class="hint" id="admin-note-h">Only staff see these; the player never does. Each note is kept as written, with your name and the time. Deleting the account deletes them all.</span></div>
    <div class="row"><button class="btn ghost small" data-act="admin-note-save" data-id="${esc(p.uid)}"${ADMX.noteBusy?' disabled':''}>${ADMX.noteBusy?'Saving…':'Add note'}</button></div>${ADMX.noteMsg?`<p class="hint" aria-live="polite">${esc(ADMX.noteMsg)}</p>`:''}`;
}
/* Letters between players (functions/admin.js, lettersOp): first who this player writes to, then one conversation,
   read only with a reason. Every look is in the admin audit log; the player is not told. */
const ADLT={uid:'',people:null,limited:false,busy:false,msg:'',with:'',why:'',thread:null};
function adminLetters(p){
  const L=ADLT;if(L.uid!==p.uid){L.uid=p.uid;L.people=null;L.with='';L.why='';L.thread=null;L.msg='';}
  const note='';/* what letters are for: the section's ⓘ */
  const msg=L.msg?`<p class="hint" aria-live="polite">${esc(L.msg)}</p>`:'';
  if(!L.people)return `${note}<div class="row"><button class="btn ghost small" data-act="admin-lt-list" data-id="${esc(p.uid)}"${L.busy?' disabled':''}>${L.busy?'Loading…':'Show who this player writes to'}</button></div>${msg}`;
  const nm=c=>c.name?esc(c.name):`<code>${esc(c.uid)}</code>`;
  if(L.thread){const T=L.thread,who=u=>u===T.uid?esc(T.name||'This player'):esc(T.otherName||'The other player');
    return `${note}<div class="row"><button class="btn ghost small" data-act="admin-lt-back">Back to the list</button></div>
      <h4 class="adlt-h">${esc(T.name||p.name)} and ${esc(T.otherName||T.with)} <span class="hint">· ${T.letters.length} letter${T.letters.length===1?'':'s'}${T.limited?', the latest only':''}</span></h4>
      ${T.letters.length?`<ol class="adlt-th">${T.letters.map(l=>`<li class="${l.by===T.uid?'me':'them'}"><p class="adlt-meta"><b>${who(l.by)}</b> · ${esc(new Date(l.t).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}))}${l.g?' · group letter':''}</p><p class="adlt-x">${esc(l.x).replace(/\n/g,'<br>')}</p></li>`).join('')}</ol>`:'<p class="hint">No letters between them are kept (letters are deleted after a year, or by either player).</p>'}${msg}`;}
  if(!L.people.length)return `${note}<p class="hint">This player has no letters with other players.</p>${msg}`;
  const pick=L.with?L.people.find(c=>c.uid===L.with):null;
  return `${note}<div class="tbl-wrap"><table class="tbl adlt-tbl"><thead><tr><th>Correspondent</th><th class="num">Sent</th><th class="num">Received</th><th>Last letter</th><th></th></tr></thead><tbody>${L.people.map(c=>`<tr${c.uid===L.with?' class="me"':''}><td>${nm(c)}${c.reg?` <span class="hint">${esc(regName(c.reg))}</span>`:''}</td><td class="num">${c.sent}</td><td class="num">${c.got}</td><td>${c.last?esc(rel(c.last)):''}</td><td><button class="btn ghost small" data-act="admin-lt-pick" data-id="${esc(c.uid)}">Read…</button></td></tr>`).join('')}</tbody></table></div>
    ${L.limited?'<p class="hint">Only the first 1,000 letters each way were counted.</p>':''}
    ${pick?`<div class="field adlt-why"><label for="admin-lt-why">Why are you reading the conversation with ${nm(pick)}?</label><input class="input" id="admin-lt-why" maxlength="300" value="${esc(L.why)}" placeholder="For example: report about harassment, ticket 123"><span class="hint">Kept in the admin audit log.</span></div>
      <div class="row"><button class="btn small" data-act="admin-lt-read"${L.busy||L.why.trim().length<5?' disabled':''}>${L.busy?'Opening…':'Open the conversation'}</button><button class="btn ghost small" data-act="admin-lt-cancel">Cancel</button></div>`:''}${msg}`;
}
async function adminLettersLoad(uid){
  const L=ADLT;if(L.busy)return;L.busy=true;L.msg='';render();
  try{const r=await adminRequest({op:'letters',uid});if(L.uid===uid){L.people=r.people||[];L.limited=!!r.limited;}}
  catch(e){L.msg='The letters could not be listed: '+(e.message||e.code||'unknown error');}
  L.busy=false;render();
}
async function adminLettersRead(){
  const L=ADLT,uid=L.uid,w=L.with,reason=L.why.trim();if(L.busy||!uid||!w||reason.length<5)return;L.busy=true;L.msg='';render();
  try{const r=await adminRequest({op:'letters',uid,with:w,reason});if(L.uid===uid){L.thread=r;L.why='';}}
  catch(e){L.msg='The conversation was not opened: '+(e.message||e.code||'unknown error');}
  L.busy=false;render();
}
document.addEventListener('input',e=>{const t=e.target;if(t.id!=='admin-lt-why')return;ADLT.why=t.value;const b=document.querySelector('[data-act="admin-lt-read"]');if(b)b.disabled=ADLT.busy||ADLT.why.trim().length<5;});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='admin-lt-list'){adminLettersLoad(el.dataset.id);return;}
  if(a==='admin-lt-pick'){ADLT.with=el.dataset.id;ADLT.why='';ADLT.msg='';render();const f=document.getElementById('admin-lt-why');if(f)f.focus();return;}
  if(a==='admin-lt-cancel'){ADLT.with='';ADLT.why='';render();return;}
  if(a==='admin-lt-read'){adminLettersRead();return;}
  if(a==='admin-lt-back'){ADLT.thread=null;ADLT.with='';render();return;}});
/* add a note to the case file, or delete one of them (functions/admin.js, note) */
async function adminNoteSave(uid,drop){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.noteBusy)return;
  const text=ADMX.noteFor===uid?ADMX.note:'';
  if(!drop&&!text.trim())return;
  ADMX.noteBusy=true;ADMX.noteMsg='';render();
  try{
    const r=await adminRequest(drop?{op:'note',action:'drop',uid,id:drop}:{op:'note',action:'add',uid,text});
    p.staffNote=r.staffNote;ADMX.noteDrop='';
    if(!drop){ADMX.note='';ADMX.noteFor='';}
    ADMX.noteMsg=drop?'The note was deleted.':'Note added.';
  }
  catch(e){ADMX.noteMsg=(drop?'The note was not deleted: ':'The note was not saved: ')+(e.message||e.code||'unknown error');}
  ADMX.noteBusy=false;render();
}
/* ── admin: the banknote design guide, every part of the note system side by side (a specimen nation that has
   opened every era) ── */
function cuGuideHTML(){
  const me=S.nation||{name:'Specimen',leader:'Leader',capital:'Capital',seed:1};
  const n=Object.assign({},me,{cities:(Array.isArray(me.cities)?me.cities:[]).concat(Array(8).fill({c:-1})),sp:Object.assign({},me.sp,{moon:(me.sp&&me.sp.moon)||{}}),founded:me.founded||Date.now()-30*DAY});
  const base=cuOf(n),W=(note,o)=>cuNoteSVG(n,Object.assign({},base,{note:Object.assign({},base.note,note)}),Object.assign({lite:1,cls:'cu-note-g'},o||{}));
  const fig=(svg,cap)=>`<figure class="cug-f">${svg}<figcaption class="hint">${cap}</figcaption></figure>`;
  const sec=(h,lede,body)=>`<section class="adst-sec"><h2 class="h2">${h}</h2><p class="hint">${lede}</p><div class="cug-grid">${body}</div></section>`;
  const tok=e=>{const T=cuTok(n,{note:Object.assign({},base.note,{era:e})},base.note.den,base.note.den);return `<div class="cug-tok"><b>${esc(CU_ERAS[e])}</b> ${['c1','c2','vc','pin','rule','ink'].map(k=>`<span class="cug-sw" style="background:${T[k]}" title="${k} ${T[k]}"></span>`).join('')}<span class="hint">${esc(T.F.t.split(',')[0])} · ${esc(T.F.d.split(',')[0])}</span></div>`;};
  const legi=['#1D6A5C','#808080','#C9961A','#7FA7C9','#F2D27A','#2D3E6B'].map(h=>{const L=cuLegible(h);return `<tr><td><span class="cug-sw" style="background:${h}"></span> ${h}</td><td class="num">${cuContrast(h,L.ink).toFixed(1)}</td><td><span class="cug-sw" style="background:${L.c1}"></span> ${L.c1}</td><td class="num">${cuContrast(L.c1,L.ink).toFixed(1)}</td></tr>`;}).join('');
  return `<h1 class="h1">Banknote design guide</h1><p class="lede">Every part of the banknote system, drawn for ${esc(me.name||'a specimen nation')} with every era opened. Check new art here before it ships.</p>
  ${sec('Layers','A note is built in six named layers, each drawn by one part of the kit (CU_KIT). Each picture adds one.',CU_LAYERS.map((k,i)=>fig(W({},{only:CU_LAYERS.slice(0,i+1)}),`+ ${k}`)).join(''))}
  ${sec('Layouts','Where the parts go.',Object.entries(CU_LAYS).map(([k,l])=>fig(W({lay:k}),l)).join(''))}
  ${sec('Eras','Inks, paper and type. Art Deco opens with three cities, Polymer with six or after two weeks, Futurist on the Moon.',Object.entries(CU_ERAS).map(([k,l])=>fig(W({era:k}),l)).join(''))}
  ${sec('Tokens','The colours and typefaces each era gives the same design: ground, second colour, vignette paper, engraving ink, rule and text ink.',`<div class="cug-toks">${Object.keys(CU_ERAS).map(tok).join('')}</div>`)}
  ${sec('Denominations','Colour, size and tactile marks rise with the value.',CU_DENOMS.map(v=>{const t=cuDenTier(v);return fig(W({},{den:v,mini:1}),`${v.toLocaleString('en-US')} · ${t.k} × ${t.sh}`);}).join(''))}
  ${sec('Engravings','Every background pattern, including the nation’s own guilloché from its seed.',Object.entries(CU_PATS).map(([k,l])=>fig(W({pat:k}),esc(l))).join(''))}
  ${sec('Presets','Style presets as the designer applies them.',Object.entries(CU_FLAV).map(([k,P])=>fig(W({c1:P.c1,c2:P.c2,pat:P.pat,lay:P.lay,era:P.era}),esc(P.nm))).join(''))}
  ${sec('Backs','The back of each era: the register’s other half and the tactile marks.',Object.keys(CU_ERAS).map(e=>fig(cuNoteBackSVG(n,Object.assign({},base,{note:Object.assign({},base.note,{era:e})}),{lite:1,cls:'cu-note-g'}),esc(CU_ERAS[e]))).join(''))}
  ${sec('Legibility','The ground is nudged until the value is at least 4.5 : 1 against its ink.',`<div class="tbl-wrap" style="grid-column:1/-1"><table class="tbl"><thead><tr><th>Chosen</th><th class="num">Contrast</th><th>Printed</th><th class="num">Contrast</th></tr></thead><tbody>${legi}</tbody></table></div>`)}
  <p class="hint">Cache: ${CU_MEMO.size} of 80 drawn notes kept.</p>`;
}
function adminExtraView(v){
  if(!ADMX.loaded[v]&&!ADMX.busy)setTimeout(()=>adminExtraLoad(v),0);
  const title={'admin-players':'Player search','admin-online':'Online players','admin-alliances':'Alliances','admin-health':'Save health','admin-audit':'Admin audit log'}[v];
  let body='';
  /* a player opens on a page of their own (5 Dec 2026), with the way back to where they were found */
  if(v==='admin-players'&&ADMX.player&&S.isOwner&&!modPreview()){
    const d=ADMX.search,list=!ADMX.from||ADMX.from==='admin-players';
    return admShell(v,`<nav class="adp-back" aria-label="Back"><button type="button" class="linkish" data-act="adp-back"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>${list?(d?'Back to the results':'Back to Player search'):'Back to '+esc(ADM_BACK[ADMX.from]||'where you were')}</button>${list&&d?`<span class="hint">${ADMX.q?`“${esc(ADMX.q)}” · `:''}${d.total} ${d.total===1?'match':'matches'} · you come back to the same place in the list</span>`:''}</nav>${ADMX.err?`<p class="err" role="alert">${esc(ADMX.err)}</p>`:''}${adminPlayerDetail(ADMX.player)}`);
  }
  if(v==='admin-players'){
    const d=ADMX.search;
    body=`<p class="lede">Find a nation by name or player ID across every region. Inspect its latest confirmed save, the account behind it and its moderation status, keep private notes on it, and ask it for a new name, hide, delete or ban it.</p>
      <form class="adm-search" id="admin-search"><button class="btn"${ADMX.busy?' disabled':''}>Search</button><button type="button" class="btn ghost" data-act="admin-extra-refresh"${ADMX.busy?' disabled':''}>Refresh directory</button>${ADMX.q||ADMX.reg||ADMX.act||ADMX.eng?`<button type="button" class="btn ghost" data-act="admin-filter-clear"${ADMX.busy?' disabled':''}>Clear filters</button>`:''}<div class="field adin-sort"><label for="admin-sort">Sort by</label><select class="input" id="admin-sort">${[['','Name'],['eng','Engagement, highest first'],['act','Last activity, latest first'],['pop','Population, largest first']].map(([k,l])=>`<option value="${k}"${ADMX.sort===k?' selected':''}>${l}</option>`).join('')}</select></div></form>
      ${d?`<p class="hint">${d.total} ${d.total===1?'match':'matches'}${d.online!=null?` · <span class="adm-on" aria-hidden="true"></span> ${d.online} online now`:''} · directory refreshed ${esc(adminTime(d.at))}${d.engAt?` · engagement scored ${esc(rel(d.engAt))}`:' · engagement is scored when Statistics is counted and every night'}</p>`:''}<div class="tbl-wrap"><table class="tbl adm-ptbl"><thead><tr><th>Nation</th><th>Region</th><th>Last activity</th><th class="num">Engagement</th><th>Player</th></tr>
        <tr class="adm-filt"><td><label class="u-sr" for="admin-q">Filter by nation name or player ID</label><input class="input" id="admin-q" form="admin-search" maxlength="128" value="${esc(ADMX.q)}" placeholder="Name or player ID" enterkeyhint="search"></td>
        <td><label class="u-sr" for="admin-reg">Filter by region</label><select class="input" id="admin-reg" form="admin-search"><option value="">All regions</option>${REGIONS.map(r=>`<option value="${r.id}"${ADMX.reg===r.id?' selected':''}>${esc(r.name)}</option>`).join('')}</select></td>
        <td><label class="u-sr" for="admin-act">Filter by last activity</label><select class="input" id="admin-act" form="admin-search">${[['','Any time'],['online','Online now'],['h1','In the last hour'],['d1','In the last 24 hours'],['d7','In the last 7 days'],['old7','Quiet over 7 days'],['old30','Quiet over 30 days']].map(([k,l])=>`<option value="${k}"${ADMX.act===k?' selected':''}>${l}</option>`).join('')}</select></td>
        <td><label class="u-sr" for="admin-eng">Filter by engagement</label><select class="input" id="admin-eng" form="admin-search">${[['','Any'],['hi','High (60+)'],['mid','Middling (30–59)'],['lo','Low (under 30)'],['none','Not scored yet']].map(([k,l])=>`<option value="${k}"${ADMX.eng===k?' selected':''}>${l}</option>`).join('')}</select></td>
        <td><label class="adm-onlyon"><input type="checkbox" id="admin-onlyon" form="admin-search"${ADMX.act==='online'?' checked':''}> Online only</label></td></tr></thead>
        <tbody>${d&&d.players.length?d.players.map(p=>`<tr><td>${p.on?'<span class="adm-on" title="Online now" role="img" aria-label="Online now"></span> ':''}${esc(p.name)}</td><td>${esc(regName(p.reg))}</td><td>${p.on?'<b class="adm-on-t">Online now</b><br>':''}${esc(adminTime(p.t))}</td><td class="num">${admEng(p.eng)}</td><td><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(p.uid)}">Inspect player</button></td></tr>`).join(''):`<tr><td colspan="5" class="hint">${d?'No matching players.':'Loading the directory…'}</td></tr>`}</tbody></table></div>${d&&d.next!=null?'<button class="btn ghost" data-act="admin-extra-more">Load more players</button>':''}`;
  }
  if(v==='admin-online'){
    const d=ADMX.online,rows=d?d.players.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))):[];
    const page=pg=>!pg?'<span class="hint">Not reported</span>':esc(NAV_LABELS[pg]||(pg.charAt(0).toUpperCase()+pg.slice(1)).replace(/-/g,' '));
    body=`<p class="lede">Everyone with the game open in the last three minutes: the page their latest tab is on, their region and flag. Write to any of them directly; the letter arrives in their Messages from you. The list refreshes every 30 seconds while you are here.</p><button class="btn ghost" data-act="admin-extra-refresh"${ADMX.busy?' disabled':''}>Refresh now</button>
      ${d?`<p class="hint"><span class="adm-on" aria-hidden="true"></span> ${rows.length} online · checked ${esc(adminTime(d.at))}${d.limited?' · showing the latest 1,000 sessions':''}. Older game versions do not report their page.</p>${rows.length?`<div class="tbl-wrap"><table class="tbl adm-otbl"><thead><tr><th>Flag</th><th>Nation</th><th>Region</th><th>Page</th><th>Device</th><th>Actions</th></tr></thead><tbody>${rows.map(p=>`<tr><td><span class="adm-oflag">${flagSVG(p.flag,'Flag of '+p.name)}</span></td><td><b>${esc(p.name)}</b><br><span class="hint">seen ${esc(rel(p.t))}</span></td><td>${esc(regName(p.reg))}</td><td>${page(p.pg)}</td><td>${esc(p.device||'')}${p.tabs>1?`<br><span class="hint">${p.tabs} tabs</span>`:''}</td><td><div class="row"><button class="btn small" data-act="admin-online-msg" data-id="${esc(p.uid)}">Message</button><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(p.uid)}">Inspect</button></div></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Nobody is online right now.</p>'}`:''}`;
  }
  if(v==='admin-alliances'){
    const d=ADMX.alls,all=d?d.alliances:[],f=ADMX.alReg||'',ft=AL_TY_KEYS.includes(ADMX.alTy)?ADMX.alTy:'',rows=all.filter(a=>(!f||a.reg===f)&&(!ft||(a.ty||'def')===ft));
    const regs=[...new Set(all.map(a=>a.reg))].sort((a,b)=>regName(a).localeCompare(regName(b)));
    const by={};rows.forEach(a=>(by[a.reg]=by[a.reg]||[]).push(a));
    const role={ld:'Leader',o:'Officer',m:''};
    const c=ADMX.alc;
    const chat=c?`<section class="card adm-alchat" id="adm-alchat"><div class="row" style="justify-content:space-between"><h3>Channel of ${esc(c.name)}</h3><button class="btn ghost small" data-act="admin-al-close">Close</button></div><p class="hint">${c.posts.length} ${c.posts.length===1?'message':'messages'}${c.limited?' · the latest 300':''} · your reading is kept in the audit log.</p>${c.posts.length?`<ol class="adm-alposts" style="list-style:none;padding:0;max-height:60vh;overflow:auto">${c.posts.map(p=>`<li style="padding:6px 0;border-bottom:1px solid var(--line,#ddd)"><b>${esc(p.nm||p.a)}</b> <span class="hint">${esc(new Date(p.t).toLocaleString())}</span><div style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(p.x)}</div></li>`).join('')}</ol>`:'<p class="hint">Nobody has written in this channel yet.</p>'}</section>`:'';
    body=`<p class="lede">Every alliance in every region: its members, leader, renown, pacts and rivals. Open an alliance's channel to read what its members say to each other.</p><div class="row"><button class="btn ghost" data-act="admin-extra-refresh"${ADMX.busy?' disabled':''}>Refresh</button><label class="u-sr" for="admin-alreg">Region</label><select class="input" id="admin-alreg"><option value="">Every region (${all.length})</option>${regs.map(r=>`<option value="${esc(r)}"${r===f?' selected':''}>${esc(regName(r))} (${all.filter(a=>a.reg===r).length})</option>`).join('')}</select><label class="u-sr" for="admin-alty">Type</label><select class="input" id="admin-alty"><option value="">Every type</option>${AL_TY_KEYS.map(t=>`<option value="${t}"${t===ft?' selected':''}>${esc(AL_TY_UI[t].n)} (${all.filter(a=>(a.ty||'def')===t).length})</option>`).join('')}</select></div>
      ${chat}${d?`<p class="hint">${rows.length} ${rows.length===1?'alliance':'alliances'} · checked ${esc(adminTime(d.at))}</p>`:''}
      ${Object.keys(by).sort((a,b)=>regName(a).localeCompare(regName(b))).map(r=>`<h3>${esc(regName(r))}</h3><div class="tbl-wrap"><table class="tbl adm-altbl"><thead><tr><th>Alliance</th><th>Type</th><th>Members</th><th class="num">Renown</th><th>Relations</th><th>Actions</th></tr></thead><tbody>${by[r].sort((a,b)=>b.mem.length-a.mem.length).map(a=>`<tr><td><b>${esc(a.name)}</b>${a.mo?`<br><span class="hint">${esc(a.mo)}</span>`:''}<br><span class="hint">${a.acc?esc(a.acc)+' · ':''}founded ${esc(a.t?new Date(a.t).toLocaleDateString():'?')}</span></td><td><span class="al-rank-ty">${alTyMark(a.ty||'def','',true)}${esc((AL_TY_UI[a.ty]||AL_TY_UI.def).n)}</span></td><td>${a.mem.map(m=>`${esc(m.name||m.uid)}${role[m.r]?` <span class="hint">(${role[m.r]})</span>`:''}`).join('<br>')}${a.npc?`<br><span class="hint">+ ${a.npc} computer ${a.npc===1?'nation':'nations'}</span>`:''}</td><td class="num">${fmt0(a.xp)}</td><td>${a.pacts?`${a.pacts} ${a.pacts===1?'pact':'pacts'}`:''}${a.pacts&&a.rivals?'<br>':''}${a.rivals?`${a.rivals} ${a.rivals===1?'rival':'rivals'}`:''}${!a.pacts&&!a.rivals?'<span class="hint">None</span>':''}</td><td><button class="btn small" data-act="admin-al-chat" data-id="${esc(a.aid)}"${ADMX.busy?' disabled':''}>Read channel</button></td></tr>`).join('')}</tbody></table></div>`).join('')}
      ${d&&!rows.length?'<p class="hint">No alliances yet.</p>':''}`;
  }
  if(v==='admin-health'){
    const d=ADMX.health,rows=d?d.sessions:[],stale=s=>Date.now()-s.t>5*60000;
    const label=s=>regDisabled(s.reg)?'Region '+regLabel(s.reg).toLowerCase():stale(s)?'Not recently seen':s.status==='offline'?'Reported error':s.pending||s.status==='saving'?'Saving':s.revision<s.serverRevision?'Behind server':'Synced';
    const count=l=>rows.filter(s=>label(s)===l).length;
    body=`<p class="lede">Recent session reports alongside the actual server-confirmed save. A browser that is offline cannot send a live report; sessions unseen for five minutes are marked accordingly.</p><button class="btn ghost" data-act="admin-extra-refresh"${ADMX.busy?' disabled':''}>Refresh save health</button>
      ${d?`<div class="adm-kpis">${['Synced','Saving','Reported error','Not recently seen'].map(l=>`<div class="adm-kpi"><b>${count(l)}</b><span>${l}</span></div>`).join('')}</div><p class="hint">${rows.length} reporting sessions seen in the last 24 hours${d.limited?' · showing the latest 250':''}. Older game versions may not report session diagnostics.</p>${rows.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nation / device</th><th>Region</th><th>Session status</th><th>Last confirmed save</th><th>Revisions</th><th>Diagnostics</th></tr></thead><tbody>${rows.map(s=>`<tr><td><button class="linkish" data-act="admin-inspect" data-id="${esc(s.uid)}">${esc(s.name)}</button><br><span class="hint">${esc(s.device)} · seen ${esc(adminTime(s.t))}</span></td><td>${esc(regName(s.reg))}</td><td>${label(s)}</td><td>${esc(adminTime(s.savedAt))}</td><td>Session ${s.revision}<br>Server ${s.serverRevision}</td><td>${s.error?`<code>${esc(s.error)}</code><br>`:''}${s.conflicts} conflicts reported</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No session diagnostics have arrived yet. Confirmed nation saves are available through Player search.</p>'}`:''}`;
  }
  if(v==='admin-audit'){
    const d=ADMX.audit;
    body=`<p class="lede">Server-recorded changes made through the admin console. Each event keeps the acting admin, target, reason and outcome. Records cannot be edited or deleted from the game. Logging begins with this release.</p><form class="adm-search" id="admin-audit-filter"><div class="field"><label for="admin-audit-target">Target player or region ID (optional)</label><input class="input" id="admin-audit-target" maxlength="128" value="${esc(ADMX.target)}"></div><button class="btn"${ADMX.busy?' disabled':''}>Filter log</button><button type="button" class="btn ghost" data-act="admin-extra-refresh"${ADMX.busy?' disabled':''}>Refresh log</button></form>
      ${d?(d.events.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Time / action</th><th>Admin</th><th>Target</th><th>Reason</th><th>Outcome</th></tr></thead><tbody>${d.events.map(e=>`<tr><td>${esc(adminTime(e.at))}<br>${esc(e.action.replace(/_/g,' '))}${e.mode&&e.mode!=='enabled'?' · '+(e.mode==='coming_soon'?'Coming soon':'Maintenance'):''}${e.action==='ban'?esc(e.days?admDaysWord(e.days).replace(' for ',' · '):' · until lifted'):''}</td><td><code>${esc(e.actor)}</code></td><td>${esc(e.name||e.target)}<br><code>${esc(e.target)}</code></td><td>${esc(e.reason)}</td><td>${esc(e.outcome)}${e.error?'<br>'+esc(e.error):''}</td></tr>`).join('')}</tbody></table></div>${d.next?'<button class="btn ghost" data-act="admin-extra-more">Load older events</button>':''}`:'<p class="hint">No audit events match this filter yet.</p>'):''}`;
  }
  return admShell(v,`<p class="eyebrow">Admin portal</p><h1 class="display">${title}</h1>${body}${ADMX.busy?'<p class="hint" role="status">Loading…</p>':''}${ADMX.err?`<p class="err" role="alert">${esc(ADMX.err)}</p>`:''}`);
}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='admin-q')ADMX.q=t.value;if(t.id==='admin-audit-target')ADMX.target=t.value;if(t.id==='admin-mod-reason')ADMX.modReason=t.value;if(t.id==='admin-note'){ADMX.note=t.value;ADMX.noteFor=t.dataset.id;}if(t.id==='admin-club-why')ADMX.clubWhy=t.value;if(t.id==='admin-club-days')ADMX.clubDays=Number(t.value);if(t.id==='admin-pack-why')ADMX.packWhy=t.value;if(t.id==='admin-pack-p')ADMX.packP=t.value;if(t.dataset.regionReason)ADMX.reasons[t.dataset.regionReason]=t.value;});
document.addEventListener('change',e=>{const t=e.target;
  /* the column filters search as soon as they change; the name filter on Enter or Search */
  if(t.id==='admin-alreg'){ADMX.alReg=t.value;render();return;}
  if(t.id==='admin-alty'){ADMX.alTy=t.value;render();return;}
  if(t.id==='admin-reg'||t.id==='admin-act'||t.id==='admin-onlyon'||t.id==='admin-eng'||t.id==='admin-sort'){if(t.id==='admin-eng')ADMX.eng=t.value;if(t.id==='admin-sort')ADMX.sort=t.value;if(t.id==='admin-reg')ADMX.reg=t.value;if(t.id==='admin-act')ADMX.act=t.value;if(t.id==='admin-onlyon')ADMX.act=t.checked?'online':'';if(S.isOwner&&S.view==='admin-players')adminExtraLoad('admin-players');return;}
  if(e.target.id==='admin-reg')ADMX.reg=e.target.value;if(e.target.dataset.regionMode){ADMX.modes[e.target.dataset.regionMode]=e.target.value;render();}});
document.addEventListener('submit',e=>{if(e.target.id==='admin-search'||e.target.id==='admin-audit-filter'){e.preventDefault();if(S.isOwner)adminExtraLoad(S.view);}});
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='region-recheck'){regionControls();return;}
  if(!S.isOwner||modPreview())return;
  if(a==='region-ask'){ADMX.ask=id;ADMX.modes[id]=regMode(id)==='coming_soon'?'coming_soon':'maintenance';render();return;}
  if(a==='region-cancel'){ADMX.ask=null;render();return;}
  if(a==='region-enable'||a==='region-disable'){adminSetRegion(id,a==='region-enable');return;}
  if(a==='admin-filter-clear'){ADMX.q='';ADMX.reg='';ADMX.act='';ADMX.eng='';adminExtraLoad('admin-players');return;}
  if(a==='admin-extra-refresh'||a==='admin-extra-more'){adminExtraLoad(S.view,a==='admin-extra-more',a==='admin-extra-refresh');return;}
  if(a==='admin-al-close'){ADMX.alc=null;render();return;}
  if(a==='admin-al-chat'){
    if(ADMX.busy)return;ADMX.busy=true;ADMX.err='';render();
    adminRequest({op:'alChat',aid:id}).then(c=>{ADMX.alc=c;},e=>{ADMX.err=e.message||'The channel could not be read.';}).finally(()=>{ADMX.busy=false;render();setTimeout(()=>{const el=document.getElementById('adm-alchat');if(el)el.scrollIntoView({block:'start'});},0);});
    return;
  }
  if(a==='admin-online-msg'){
    const p=ADMX.online&&ADMX.online.players.find(q=>q.uid===id);if(!p)return;
    if(id===myId()){toast('That is you.');return;}
    if(!findNation(id))XN.set(id,{id,n:{name:String(p.name).slice(0,80)},far:true,reg:String(p.reg||'')});
    go('messages');dmSetPeer(id);render();return;
  }
  if(a==='admin-history'){ADMX.target=id;ADMX.loaded['admin-audit']=false;ADMX.audit=null;go('admin-audit');return;}
  if(a==='admin-mod'){
    if(ADM_MOD_ASK[el.dataset.a]){ADMX.mod={a:el.dataset.a,uid:id};ADMX.modMsg='';render();document.getElementById('admin-mod-reason')?.focus();}
    else adminModerate(el.dataset.a,id);
    return;
  }
  if(a==='admin-mod-yes'){adminModerate(el.dataset.a,id);return;}
  if(a==='admin-mod-no'){ADMX.mod=null;ADMX.modMsg='';render();return;}
  if(a==='admin-note-save'){adminNoteSave(id);return;}
  if(a==='admin-note-drop'){ADMX.noteDrop=el.dataset.e;ADMX.noteMsg='';render();return;}
  if(a==='admin-note-drop-no'){ADMX.noteDrop='';render();return;}
  if(a==='admin-note-drop-yes'){adminNoteSave(id,el.dataset.e);return;}
  if(a==='admin-once'){ADMX.onceFor=id;ADMX.onceAsk=el.dataset.v;ADMX.onceMsg='';ADMX.onceLink='';render();return;}
  if(a==='admin-once-no'){ADMX.onceAsk='';ADMX.onceMsg='';render();return;}
  if(a==='admin-once-yes'){adminOnceDo(el.dataset.v,id);return;}
  if(a==='admin-once-copy'){const f=document.getElementById('admin-once-link');const done=ok=>{ADMX.onceMsg=ok?'Copied. Send it to the player yourself; it works once, within a day.':'Select the link and copy it.';render();};try{navigator.clipboard.writeText(ADMX.onceLink).then(()=>done(true),()=>{if(f){f.focus();f.select();}done(false);});}catch(err){done(false);}return;}
  if(a==='admin-club'){adminClubSet(id,el.dataset.v==='on');return;}
  if(a==='admin-modrole'){adminModRoleSet(id,el.dataset.v==='on');return;}
  if(a==='admin-ambrole'){adminAmbRoleSet(id,el.dataset.v==='on');return;}
  if(a==='admin-wikirole'){adminWikiRoleSet(id,el.dataset.v==='on');return;}
  if(a==='admin-pack'){ADMX.give='pack';adminPackSet(id,el.dataset.v==='on'?ADMX.packP:el.dataset.p,el.dataset.v==='on');return;}
  if(a==='admin-inspect'){
    ADMTZ.other=null;ADMX.err='';ADMX.mod=null;ADMX.modReason='';ADMX.modMsg='';ADMX.note='';ADMX.noteFor='';ADMX.noteMsg='';ADMX.clubWhy='';ADMX.clubMsg='';ADMX.modRoleMsg='';ADMX.packWhy='';ADMX.packMsg='';ADMX.packP='';ADMX.watchWhy='';ADMX.watchFor='';ADMX.watchMsg='';ADMX.onceFor='';ADMX.onceAsk='';ADMX.onceMsg='';ADMX.onceLink='';
    try{admShow(await adminRequest({op:'player',uid:id}));}
    catch(err){ADMX.err=err.message;render();}
  }
});

