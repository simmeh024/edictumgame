/*@lazy staff*/
/* ───────── the admin portal's menu, sorted by job (12 December 2026) ─────────
   Every page of the portal in one table, ADM_NAV: ten groups that each hold one kind of work, read by every role, so a
   moderator sees the admins' groups in the admins' order, only fewer of them. admShell (0500-portal-clock.js) draws the
   frame; this draws what is inside it:
   - Folding: a group's heading folds it, remembered on this device (edictum.admfold). A folded group still shows the
     page that is open, and its heading carries what its pages count together, so nothing waiting is hidden. Today
     never folds.
   - Finding: the box at the top (/ or Ctrl+K from anywhere in the portal) narrows the menu to the pages whose name, or a
     word for what they hold (ADM_NAV_WORDS), matches; Enter opens the first.
   - Pinning: the star on a page puts it in a Pinned group at the top. The pins are kept with the portal's clock in
     staffPrefs/<uid> {tz, pin, t}, so they follow the staff member to every device, and on this device too
     (edictum.admpin), so the first page is drawn with them.
   - Counts: a figure that is work (reports, queries, emails) is drawn as before; red when something in it has waited
     more than a day (the same rows Needs attention marks); grey when it is not work at all (who is online).
   - Coming back: the portal opens on the last page used on this device (edictum.admlast.<uid>), if it is still one's
     to open; otherwise on the Overview (admins) or the Reports (moderators).
   A new page goes into one of the groups below, with an icon in ADM_ICONS. No group holds more than eight pages
   (test/admin-portal.test.mjs checks both). */

/* [view, the name in the menu, its count, its kind, who besides the admins sees it]
   count: a function of the menu's context ({rows}: the Needs attention rows), drawn when above nought;
   kind: 'info' for a figure that is not work, 'also' for a second way in to a page whose home is another group;
   who: 'm' moderators, 'd' the bug desk's moderators, 'a' ambassadors and moderators, 'A' ambassadors alone (what a
   moderator has another way: Passed to staff is the Ambassadors' notes for them). Since 18 December 2026 an ambassador
   has the portal too, and a moderator sees every page an ambassador sees and more (2026-12-18-staff-roles.js,
   test/role-parity.test.mjs). */
const ADM_NAV=[
  {g:'today',l:'Today',fixed:true,items:[
    ['admin-triage','Needs attention',c=>c.rows.length,'','m'],
    ['admin','Overview'],
    ['admin-bugs','Bug reports',()=>dkNavCount(),'','m'],
    ['admin-feed','Live feed'],
    ['admin-online','Online players',()=>ADMX.online&&ADMX.online.players.length,'info','a']]},
  {g:'amb',l:'Ambassador’s desk',items:[
    ['amb','Your round',()=>ambWaiting(),'','a'],
    ['amb-welcome','Newly founded',()=>ambNew().length,'','a'],
    ['amb-rooms','Quiet rooms',()=>AMB.d?(AMB.d.rooms||[]).filter(ambQuiet).length:0,'','a'],
    ['amb-silences','Silences',()=>AMB.d?(AMB.d.silences||[]).filter(s=>s.mine).length:0,'info','a'],
    ['amb-passed','Passed to staff',null,'','A'],
    ['amb-praise','Commendations',null,'','a'],
    ['amb-asks','What players ask',()=>AMB.d?(AMB.d.asks||[]).length:0,'info','a']]},
  {g:'players',l:'Players',items:[
    ['admin-players','Player search',null,'','a'],
    ['admin-watch','Watchlist',()=>AW.unseen],
    ['admin-alliances','Alliances'],
    ['admin-diplomacy','Diplomacy',()=>faaCount()],
    ['admin-fading','Fading nations',null,'','a'],
    ['admin-gone','Recently dissolved',null,'','a']]},
  {g:'mod',l:'Moderation',items:[
    ['admin-reports','Reports',()=>ADM.d&&ADM.d.reports&&ADM.d.reports.length,'','a'],
    ['admin-chat','Region chats',null,'','a'],
    ['admin-board','Community boards'],
    ['admin-flagup','Flag uploads',()=>fuaNew(),'','a'],
    ['admin-sus','Suspicious',()=>AUDIT.size],
    ['admin-hidden','Hidden nations'],
    ['admin-bans','Banned players']]},
  {g:'support',l:'Support',items:[
    ['admin-inbox','Inbox',()=>admNavAll()?admiNeeds(ADMH.d):actOpen().length,'','m'],
    ['admin-help','Help queries',()=>ADMH.d?admhNeeds(ADMH.d):ADM.d&&ADM.d.help,'','a'],
    ['admin-bugs','Bug reports',()=>dkNavCount(),'also','m'],
    ['admin-mentors','Mentors',()=>mtaWaiting()],
    ['admin-ambnotes','Ambassadors’ notes',()=>abnWaiting(),'','m']]},
  {g:'numbers',l:'Numbers',items:[
    ['admin-stats','Statistics',null,'','m'],
    ['admin-shop','Shop'],
    ['admin-letters','Letters'],
    ['admin-survey','Player survey'],
    ['admin-balance','Balance'],
    ['admin-cacfg','Citadel Ares numbers'],
    ['admin-parpari','Par Pari']]},
  {g:'events',l:'Events',items:[
    ['admin-certamen','Certamen',()=>window.ctaRep||0],
    ['admin-colloquium','Colloquium (AMA)',()=>admNavAll()?ccaWaiting():0,'','a'],
    ['admin-almanac','Almanac dates'],
    ['admin-council','World Assembly Council',()=>admNavAll()?wcaWaiting():0,'','a']]},
  {g:'world',l:'World',items:[
    ['admin-regions','Region control'],
    ['admin-forbidden','Forbidden Reach'],
    ['admin-efo','Frontier Orchestrator'],
    ['admin-roleplay','Roleplay region',null,'','m']]},
  {g:'publish',l:'Publishing',items:[
    ['admin-news','Development news'],
    ['admin-edicts','All edicts'],
    ['admin-srvpages','Pages on the server']]},
  {g:'health',l:'Health',items:[
    ['admin-deploy','Deployment Operations',null,'','m'],
    ['admin-health','Save health']]},
  {g:'system',l:'System',items:[
    ['admin-audit','Audit log']]}];
/* what else a page answers to in the search box, besides its name and its group's */
const ADM_NAV_WORDS={
  'admin-triage':'queue waiting to do todo attention triage oldest',
  admin:'overview home dashboard summary figures cards',
  'admin-bugs':'bugs bug reports desk tickets errors crashes train',
  'admin-feed':'live feed activity stream events happening',
  'admin-online':'online now active who playing',
  'admin-players':'player search find nation account user lookup inspect',
  'admin-watch':'watchlist alerts watch flagged',
  'admin-alliances':'alliances alliance blocs members',
  'admin-diplomacy':'diplomacy diplomatic relations embassies treaties requests communique',
  'admin-fading':'fading dormant idle inactive decay asleep',
  'admin-gone':'dissolved deleted gone restore lost',
  'admin-reports':'reports reported complaints abuse tickets',
  'admin-chat':'chat chats messages lines region world',
  'admin-board':'boards board posts community forum topics',
  'admin-flagup':'flag uploads pictures images upload',
  'admin-sus':'suspicious cheating cheat anti-cheat referee',
  'admin-hidden':'hidden hide nations renamed',
  'admin-bans':'banned bans ban blocked',
  'admin-inbox':'inbox email mail support privacy management act now security google',
  'admin-help':'help queries questions support tickets',
  'admin-mentors':'mentors mentor desk applications',
  'admin-ambnotes':'ambassadors ambassador notes passed',
  'admin-stats':'statistics stats numbers charts growth retention',
  'admin-shop':'shop money sales revenue paddle purchases refunds club packs',
  'admin-letters':'letters post mail',
  'admin-survey':'survey answers feedback opinions',
  'admin-balance':'balance economy tuning edicts buildings laws',
  'admin-cacfg':'citadel ares armed forces config numbers prices tuning pax doctrina',
  'admin-parpari':'par pari ranked duel matches seals ladder groups themes players health pace inflation',
  'admin-certamen':'certamen contest competition vote entries',
  'admin-colloquium':'colloquium ama questions developer',
  'admin-almanac':'almanac dates calendar stream maintenance discord update event schedule',
  'admin-council':'council world assembly wac seats',
  'admin-regions':'regions region control maintenance open close front page default newcomers',
  'admin-forbidden':'forbidden reach test region testers',
  'admin-efo':'frontier orchestrator new land map expansion',
  'admin-roleplay':'roleplay role play rp crownlands sign up signups signed list promise warn warning move out ban unban region players',
  'admin-news':'news development devnews posts announcements write',
  'admin-edicts':'edicts issues all edicts',
  'admin-srvpages':'pages server kept packs versions switch upload research furthest nations',
  'admin-deploy':'deployment deploy deploys release train trains pipeline github actions hotfix rollback version build ci edr',
  'admin-health':'save health saves errors sync',
  'admin-audit':'audit log history actions staff who did',
  'amb':'round ambassador desk today waiting',
  'amb-welcome':'newly founded new nations welcome greet newcomers',
  'amb-rooms':'quiet rooms chats silent dead',
  'amb-silences':'silences silenced ledger muted',
  'amb-passed':'passed staff notes handed moderators',
  'amb-praise':'commendations commend praise',
  'amb-asks':'asks questions players ask tally faq'};
const ADM_PIN_MAX=8;
const ADM_FOLD_LS='edictum.admfold',ADM_PIN_LS='edictum.admpin',ADM_LAST_LS='edictum.admlast.';
const admNavRead=k=>{try{const a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}};
const admNavWrite=(k,a)=>{try{if(a.length)localStorage.setItem(k,JSON.stringify(a));else localStorage.removeItem(k);}catch(e){}};
/* every page in the menu, at its home (not a second way in) */
const ADM_NAV_HOME=new Map(ADM_NAV.flatMap(G=>G.items.filter(it=>it[3]!=='also').map(it=>[it[0],it])));
/* the pages a list may pin: known ones, each once, eight at most */
function admPinClean(a){return Array.isArray(a)?[...new Set(a.filter(k=>typeof k==='string'&&ADM_NAV_HOME.has(k)))].slice(0,ADM_PIN_MAX):[];}
const ADMNAV={q:'',fold:new Set(admNavRead(ADM_FOLD_LS).filter(g=>ADM_NAV.some(G=>G.g===g&&!G.fixed))),last:''};
const ADMPIN={list:admPinClean(admNavRead(ADM_PIN_LS)),busy:false};
/* the server's list (the staffPrefs listener): true when it changed what this page had */
function admPinUse(a){const p=admPinClean(a);if(p.join()===ADMPIN.list.join())return false;ADMPIN.list=p;admNavWrite(ADM_PIN_LS,p);return true;}

/* who sees what: an admin every page (not while previewing a moderator's portal); a moderator the pages marked for
   them, and a bug desk moderator Bug reports too, each only where the portal would open it */
const admNavAll=()=>portalRole()==='admin';
function admNavCan(it){
  if(!it)return false;if(admNavAll())return true;
  const who=it[4]||'',r=portalRole();
  return (r==='mod'&&(who==='m'||who==='a'||who==='d'&&!!S.isDesk&&!modPreview())||r==='amb'&&(who==='a'||who==='A'))&&portalOk(it[0]);
}
function admNavNum(it,c){if(!it[2])return 0;try{const n=+it[2](c);return Number.isFinite(n)&&n>0?Math.floor(n):0;}catch(e){return 0;}}
/* the pages where something has waited more than a day: Needs attention's own rows, each sent home (TRI_SRC) */
function admNavLate(rows){
  const out=new Set(),now=Date.now();
  for(const r of rows){if(!r||now-(r.t||now)<=DAY)continue;out.add('admin-triage');const to=(TRI_SRC[r.k]||[])[1];if(to)out.add(to);}
  return out;
}
/* does a page answer to the search? its name, its group's name, or one of its words, from the start of a word */
function admNavHit(it,G,q){
  if(!q)return true;
  const hay=(it[1]+' '+G.l+' '+(ADM_NAV_WORDS[it[0]]||'')).toLowerCase().replace(/[’']/g,'');
  return q.split(/\s+/).filter(Boolean).every(w=>(' '+hay).replace(/[^a-z0-9 -]/g,' ').includes(' '+w));
}
const ADM_PIN_SVG='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6Z"/></svg>';
const ADM_CHEV='<svg class="adm-nav-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3"/></svg>';
function admNavHTML(v){
  let rows=[];try{rows=triRows();}catch(e){}
  const c={rows},late=admNavLate(rows),q=ADMNAV.q.trim().toLowerCase().replace(/[’']/g,'').replace(/\s+/g,' ');
  const row=(it,g,show)=>{
    const [k,l,,kind]=it,n=admNavNum(it,c),pin=ADMPIN.list.includes(k),red=n&&kind!=='info'&&late.has(k);
    const chip=n?` <span class="chip${kind==='info'?' adm-c-info':red?' adm-c-late':''}"${red?' title="Something here has waited more than a day"':''}>${n}</span>`:'';
    return `<div class="adm-nav-row" data-k="${k}"${show?'':' hidden'}><a href="#${k}" data-act="adm-tab" data-v="${k}"${v===k?' aria-current="page"':''}><span class="adm-nav-ic">${ADM_ICONS[k]||NAV_IC_DEF}</span><span class="adm-nav-l">${esc(l)}</span>${chip}</a>`
      +`<button type="button" class="adm-pin" id="adm-pin-${g}-${k}" data-act="adm-pin" data-k="${k}" aria-pressed="${pin}" aria-label="${pin?'Unpin':'Pin'} ${esc(l)}" title="${pin?'Unpin from the top of the menu':'Pin to the top of the menu'}"${ADMPIN.busy?' disabled':''}>${ADM_PIN_SVG}</button></div>`;
  };
  const head=(G,shut,sum,red)=>G.fixed
    ?`<h2 class="adm-nav-label">${esc(G.l)}</h2>`
    :`<h2 class="adm-nav-label"><button type="button" class="adm-nav-gh" id="adm-gh-${G.g}" data-act="adm-fold" data-g="${G.g}" aria-expanded="${!shut}" aria-controls="adm-gl-${G.g}"><span class="adm-nav-gl">${esc(G.l)}</span>${shut&&sum?`<span class="chip${red?' adm-c-late':''}" aria-label="${sum} waiting">${sum}</span>`:''}${ADM_CHEV}</button></h2>`;
  const out=[];let hits=0;
  /* the pinned pages first, in the order they were pinned (not while searching: each page is found once, at home) */
  const pins=ADMPIN.list.map(k=>ADM_NAV_HOME.get(k)).filter(admNavCan);
  if(pins.length&&!q)out.push(`<section class="adm-nav-group adm-nav-pinned" data-g="pinned" aria-label="Pinned"><h2 class="adm-nav-label">Pinned</h2><div class="adm-nav-links">${pins.map(it=>row(it,'pinned',true)).join('')}</div></section>`);
  for(const G of ADM_NAV){
    const its=G.items.filter(admNavCan);if(!its.length)continue;
    const shut=!q&&!G.fixed&&ADMNAV.fold.has(G.g);let any=false,sum=0,red=false;
    const body=its.map(it=>{
      const also=it[3]==='also',show=q?!also&&admNavHit(it,G,q):!shut||v===it[0];if(show)any=true;
      if(!also&&it[3]!=='info'){const n=admNavNum(it,c);sum+=n;if(n&&late.has(it[0]))red=true;}
      return row(it,G.g,show);}).join('');
    if(q&&any)hits+=its.filter(it=>it[3]!=='also'&&admNavHit(it,G,q)).length;
    out.push(`<section class="adm-nav-group${shut?' shut':''}" data-g="${G.g}" aria-label="${esc(G.l)}"${q&&!any?' hidden':''}>${head(G,shut,sum,red)}<div class="adm-nav-links" id="adm-gl-${G.g}">${body}</div></section>`);
  }
  const say=q?(hits?`${hits} ${hits===1?'page matches':'pages match'}`:`No page matches “${esc(ADMNAV.q.trim())}”.`):'';
  return `<nav class="adm-nav" aria-label="Admin portal">${out.join('')}${q&&!hits?`<p class="hint adm-nav-none">${say}</p>`:''}<p class="adm-sr" id="adm-find-st" aria-live="polite">${hits?say:''}</p></nav>`;
}
/* the counts alone, in the menu as it stands: the page beside it, a letter half written, and a press on a link are left alone */
function admNavCounts(){
  const nav=document.querySelector('.adm-nav'),t=document.createElement('template'),sel='.adm-nav-row>a,.adm-nav-gh';if(!nav||!ADM_VIEWS.includes(S.view))return;
  t.innerHTML=admNavHTML(S.view);const old=nav.querySelectorAll(sel),now=t.content.querySelectorAll(sel);if(old.length!==now.length)return;
  old.forEach((a,i)=>{const o=a.querySelector('.chip'),n=now[i].querySelector('.chip');if((o?o.outerHTML:'')===(n?n.outerHTML:''))return;
    if(o)o.remove();if(n)a.insertBefore(n,a.querySelector('.adm-nav-chev'));});
}
function admFindHTML(){
  return `<div class="adm-find" role="search"><label class="adm-sr" for="adm-find">Find a page</label><input class="input" id="adm-find" type="search" placeholder="Find a page" autocomplete="off" spellcheck="false" enterkeyhint="go" value="${esc(ADMNAV.q)}" aria-describedby="adm-find-k adm-find-st"><kbd id="adm-find-k" title="Press / or Ctrl+K to search">/</kbd></div>`;
}
/* the pages the search box shows, in order */
const admNavShown=()=>[...document.querySelectorAll('.adm-nav .adm-nav-group:not([hidden]) .adm-nav-row:not([hidden]) > a')];

/* ── coming back where one left off ── */
function admLastKeep(v){
  const it=ADM_NAV_HOME.get(v);if(!it||!S.uid||ADMNAV.last===v||!admNavCan(it))return;ADMNAV.last=v;
  try{localStorage.setItem(ADM_LAST_LS+S.uid,v);}catch(e){}
}
function admOpenAt(){
  let v='';try{v=localStorage.getItem(ADM_LAST_LS+S.uid)||'';}catch(e){}
  const r=portalRole();return v&&admNavCan(ADM_NAV_HOME.get(v))?v:r==='admin'?'admin':r==='amb'?'amb':'admin-reports';
}

/* ── pinning ── */
async function admPinToggle(k){
  const it=ADM_NAV_HOME.get(k);if(!it||ADMPIN.busy||!S.db)return;
  const was=ADMPIN.list.slice(),on=was.includes(k);
  if(!on&&was.length>=ADM_PIN_MAX){toast(`Up to ${ADM_PIN_MAX} pages can be pinned. Unpin one first.`);return;}
  ADMPIN.list=on?was.filter(x=>x!==k):was.concat(k);admNavWrite(ADM_PIN_LS,ADMPIN.list);ADMPIN.busy=true;render();
  try{await admTzSave(S.uid,ADMTZ.z);}
  catch(e){ADMPIN.list=was;admNavWrite(ADM_PIN_LS,was);toast('The pin was not saved: '+(e.message||e.code||'unknown error'));}
  ADMPIN.busy=false;render();
  /* the star pressed may have gone with the Pinned row: keep the keyboard on the page's own star */
  const ae=document.activeElement;if(!ae||ae===document.body||!ae.isConnected){const b=[...document.querySelectorAll(`.adm-pin[data-k="${k}"]`)].find(b=>!b.closest('.adm-nav-pinned'));if(b)try{b.focus({preventScroll:true});}catch(e){}}
}

document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest?e.target.closest('[data-act="adm-fold"],[data-act="adm-pin"]'):null;if(!el||!(S.isOwner||S.isMod))return;
  e.preventDefault();
  if(el.dataset.act==='adm-pin'){admPinToggle(el.dataset.k);return;}
  const g=el.dataset.g;if(!ADM_NAV.some(G=>G.g===g&&!G.fixed))return;
  if(ADMNAV.fold.has(g))ADMNAV.fold.delete(g);else ADMNAV.fold.add(g);admNavWrite(ADM_FOLD_LS,[...ADMNAV.fold]);render();
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='adm-find'){ADMNAV.q=String(e.target.value||'').slice(0,60);render();}});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||t.id!=='adm-find')return;
  if(e.key==='Enter'){const a=admNavShown()[0];if(a){e.preventDefault();a.click();}return;}
  if(e.key==='ArrowDown'){const a=admNavShown()[0];if(a){e.preventDefault();a.focus();}return;}
  if(e.key==='Escape'&&ADMNAV.q){e.preventDefault();e.stopPropagation();ADMNAV.q='';t.value='';render();}
});
/* from the list of pages found, the arrows walk it and Up from the first goes back to the box */
document.addEventListener('keydown',e=>{
  if(!ADMNAV.q||e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const t=e.target;if(!t||!t.closest||!t.closest('.adm-nav'))return;
  const L=admNavShown(),i=L.indexOf(t);if(i<0)return;e.preventDefault();
  const to=e.key==='ArrowDown'?L[i+1]:i?L[i-1]:document.getElementById('adm-find');if(to)to.focus();
});
/* entering the portal counts afresh, whichever page it opens on: the Overview and Reports always did (adminView), and
   the portal now opens on the last page used, which may be one that does not count: there only the menu's own figures */
go=(f=>function(v){
  const enter=typeof v==='string'&&ADM_VIEWS.includes(v)&&!ADM_VIEWS.includes(S.view);
  if(enter)ADM.seen=0;
  const r=f.apply(this,arguments);
  if(enter&&!ADM_PAGES.includes(v))setTimeout(()=>{if(S.view===v&&!ADM.seen){admMenuLoad();ADM.seen=Date.now();}},0);
  return r;})(go);
/* choosing a page found starts the next search afresh */
go=(f=>function(v){if(ADMNAV.q&&v!==S.view&&ADM_NAV_HOME.has(v))ADMNAV.q='';return f.apply(this,arguments);})(go);
/* / and Ctrl+K: in the portal they find a page of the portal (the game's own quick jump is for the game's pages) */
navQjOpen=(f=>function(){
  const i=document.getElementById('adm-find');
  if(i&&typeof S.view==='string'&&S.view.slice(0,5)==='admin'&&(S.isOwner||S.isMod)){
    if(ADM_MOBILE.matches&&!admMenuOpen){admMenuOpen=true;admShowMenu();}
    const j=document.getElementById('adm-find');if(j)try{j.focus({preventScroll:true});j.select();}catch(e){}
    return true;}
  return f.apply(this,arguments);})(navQjOpen);

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ADMNAV={ADM_NAV,ADMNAV,ADMPIN,views:()=>ADM_VIEWS.slice(),can:k=>admNavCan(ADM_NAV_HOME.get(k)),openAt:admOpenAt,counts:admNavCounts};}catch(e){}
/*@lazy-end*/
