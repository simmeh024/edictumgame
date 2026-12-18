/* ───────── Act Now: Google Cloud's security notices, in red for the staff (17 December 2026) ─────────
   Google Cloud sends the security fixes the team must act on (code, configuration or a workflow to change before Google
   applies the fix, usually 21 days later) to the project's Security Essential Contacts, with "[Act Now]" in the
   subject. management@edictumgame.com is one of them. functions/mail-in.js files such an email as a ticket in the
   Inbox with act: true, when it comes from a Google address whose domain vouches for it (docs/mail.md, Act Now).

   Admins and moderators both see it, in bright red with a [!]:
   - a banner at the top of every page of the portal while a notice is open, and a [!] on the Admin or Mod button in
     the game's header, so nobody has to be in the portal to notice;
   - the Inbox, where it heads the page; a moderator may open the Inbox for these notices alone (firestore.rules lets
     moderators read act tickets and no other email), read-only;
   - Needs attention, above everything else, and a [!] beside Inbox and Needs attention in the menu.
   An admin marks a notice handled (it closes like any ticket) once the change is made. Google sends from a no-reply
   address, so there is no reply box, and Delete offers no block, which would stop the next notice. */
const ACT={list:null,at:0,busy:false,again:false,n:0,err:'',sig:'',want:null};
const ACT_TTL_PORTAL=60000,ACT_TTL_GAME=300000;
MOD_VIEWS.push('admin-inbox');

function actStaff(){return !!(S.isOwner||S.isMod)&&S.mode!=='local'&&!PV;}
/* the open notices, the oldest first */
function actOpen(){try{return (ACT.list||[]).filter(t=>t&&t.st==='open').sort((a,b)=>(a.t||0)-(b.t||0));}catch(e){return [];}}
const actInPortal=()=>typeof S.view==='string'&&S.view.slice(0,5)==='admin';
/* the notices, read again at most every minute in the portal and every five minutes in the game; force after an
   admin acts on one. One read at a time: a forced read asked for during another waits for it and then goes (that
   read may have started before the newest notice came, 18 December 2026), and only the latest read's answer counts.
   A read still out after 30 seconds no longer holds the next one back. */
function actLoad(force){
  if(!actStaff())return;
  const t=performance.now();   // a pace, not a time of day: the monotonic clock
  if(ACT.busy&&t-ACT.at<30000){if(force)ACT.again=true;return;}
  if(!force&&ACT.at&&t-ACT.at<(actInPortal()?ACT_TTL_PORTAL:ACT_TTL_GAME))return;
  const n=++ACT.n;ACT.busy=true;ACT.again=false;ACT.at=t;
  const next=()=>{ACT.busy=false;if(ACT.again){ACT.again=false;setTimeout(()=>actLoad(true),0);}};
  supApi().then(a=>a&&typeof a.actNow==='function'?a.actNow():null).then(list=>{
    if(n!==ACT.n)return;
    if(Array.isArray(list)){
      const sig=list.map(t=>t.id+':'+t.st+':'+t.lt+':'+t.msgs.length).sort().join('|'),was=ACT.sig;
      ACT.list=list;ACT.err='';ACT.sig=sig;
      if(sig!==was)actPaint();
    }
    next();
  },e=>{if(n!==ACT.n)return;ACT.err=(e&&e.message)||'unknown error';if(actInPortal()&&!ACT.list)actPaint();next();});
}
/* the admin's Inbox reads every email; when it holds other open notices than the banner knows, the banner reads them
   again, once for each set of notices the Inbox shows (so a read that still differs cannot start another) */
function actSync(open){
  const ids=L=>L.map(t=>t.id).join(),want=ids(open);
  if(want===ids(actOpen())||want===ACT.want)return;
  ACT.want=want;
  setTimeout(()=>actLoad(true),0);
}
/* what changed shows at once: the portal draws again (not while someone is typing in it), the game's header button
   gets or loses its mark */
function actPaint(){
  if(actInPortal()){const ae=document.activeElement;if(ae&&ae.closest&&ae.closest('.adm')&&ae.matches('textarea,input'))return;render();return;}
  actPill();
}

/* ── the [!] on the Admin or Mod button in the game's header ── */
function actPill(){
  const on=actOpen().length>0;
  for(const a of document.querySelectorAll('a.adm-pill[data-act="admin-open"]')){
    a.classList.toggle('act-on',on);const mk=a.querySelector('.act-mk');
    if(on&&!mk)a.insertAdjacentHTML('beforeend','<span class="act-mk"><span class="act-ico" aria-hidden="true">[!]</span><span class="adm-sr"> An Act Now security notice is waiting</span></span>');
    else if(!on&&mk)mk.remove();
  }
}

/* ── the banner at the top of the portal's pages (the Inbox has the notices themselves at its top instead) ── */
function actBanner(){
  const L=actOpen();if(!L.length)return '';
  const one=L.length===1,t=L[0];
  return `<section class="act-banner" aria-labelledby="act-b-h"><span class="act-ico" aria-hidden="true">[!]</span>
    <div class="act-b-x"><p class="act-b-h" id="act-b-h"><b>Act Now.</b> ${one?'Google Cloud asks the team to act on a security fix.':`${L.length} security notices from Google Cloud ask the team to act.`}</p>
    <p class="act-b-s">${one?`${esc(t.subj||'(no subject)')} · received ${esc(rel(t.t))}`:`The oldest came ${esc(rel(t.t))}: ${esc(t.subj||'(no subject)')}`}</p></div>
    <button type="button" class="btn small act-b-go" data-act="adm-tab" data-v="admin-inbox">${one?'Read the notice':'Read them'}</button></section>`;
}

/* ── one notice: the admin's copy carries Mark as handled and Delete; the moderator's is for reading ── */
function actCard(t,admin){
  const id=esc(t.id),open=t.st==='open',busy=admin&&ADMI.busyId===t.id,dis=busy?' disabled':'';
  let th=supThread(t,'s',0,6);
  if(!admin)th=th.replace(/ ?<button type="button" class="linkish" data-act="admi-att"[^>]*>[^<]*<\/button>/g,'');   // attachments are fetched by admins
  const more=t.msgs.length>1?` · ${t.msgs.length-1} more ${t.msgs.length===2?'email':'emails'} about it since`:'';
  return `<li class="adm-rep act-card${open?'':' act-done'}" id="admi-t-${id}">
    <p class="act-h">${open?'<span class="act-ico" aria-hidden="true">[!]</span> <span class="chip act-chip">Act Now</span>':'<span class="chip act-chip-done">Act Now, handled</span>'} <b class="admi-subj">${esc(t.subj||'(no subject)')}</b></p>
    <p class="act-from">From ${t.name?esc(t.name)+' ':''}&lt;${esc(t.email)}&gt; · to ${esc(SUP_BOX.management)} · received ${esc(rel(t.t))}${more}${!open&&t.ct?` · handled ${esc(rel(t.ct))}`:''}</p>
    ${open?th:`<details class="sup-more"><summary>The notice</summary>${th}</details>`}
    ${!admin?(open?'<p class="hint">An admin marks it handled once the change is made.</p>':'')
      :open?`<div class="row"><button class="btn small act-handled" data-act="admi-close" data-id="${id}"${dis}>${busy?'Saving…':'Mark as handled'}</button><button class="btn ghost small adm-danger" data-act="admi-del" data-id="${id}"${dis}>Delete</button></div>
    <p class="hint">Google sends these from a no-reply address, so there is nothing to answer. Mark it handled once the code, configuration or workflow is changed. Moderators see it too, until then.</p>
    ${ADMI.ask===t.id?`<div class="adm-ask"><p>Delete this notice for good? Nobody is told, and the moderators no longer see it.</p><div class="row"><button class="btn danger small" data-act="admi-del-yes" data-id="${id}">Delete</button><button class="btn ghost small" data-act="admi-ask-no">Cancel</button></div></div>`:''}`:''}
  </li>`;
}
/* the open notices as the head of a page; nothing for an admin's Inbox when none is open */
function actSection(L,admin){
  if(!L.length)return admin?'':'<h2 class="h2">Act Now</h2><p class="hint">No security notice is waiting. When Google Cloud sends one, it shows here in red, and at the top of every page of the portal.</p>';
  return `<section class="act-sec" aria-labelledby="act-sec-h"><h2 class="h2 act-sec-h" id="act-sec-h"><span class="act-ico" aria-hidden="true">[!]</span> Act Now <span class="chip act-chip">${L.length}</span></h2>
    <p class="hint">Security fixes Google Cloud asks the team to make. Google applies the fix when its notice runs out, usually 21 days after the first email, so start soon.</p>
    <ul class="adm-reps">${L.map(t=>actCard(t,admin)).join('')}</ul></section>`;
}

/* ── a moderator's Inbox: the notices and nothing else ── */
function actModView(){
  actLoad(false);
  const L=ACT.list,done=(L||[]).filter(t=>t.st==='closed').sort((a,b)=>(b.ct||0)-(a.ct||0)).slice(0,10);
  return admShell('admin-inbox',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Inbox</h1>
    <p class="lede">Google Cloud’s Act Now security notices, sent to <b>${esc(SUP_BOX.management)}</b>. Each asks the team to change code, configuration or a workflow before Google applies a security fix. An admin marks it handled once that is done. The rest of the Inbox is for admins.</p>
    ${!L?(ACT.err?`<p class="err">The notices could not be loaded: ${esc(ACT.err)} <button type="button" class="linkish" data-act="act-reload">Try again</button></p>`:'<p class="hint">Loading the notices…</p>'):`
    ${actSection(actOpen(),false)}
    <h2 class="h2">Handled</h2>
    ${done.length?`<ul class="adm-reps">${done.map(t=>actCard(t,false)).join('')}</ul>`:'<p class="hint">None yet.</p>'}`}`);
}
/* each page drawn: the header button gets its mark once the page is in place (render itself is never wrapped here:
   the map's pass and the scroll hold stay its outermost wrappers, test/map-speed.test.mjs, test/scroll-speed.test.mjs) */
shell=(f=>function(){
  setTimeout(actPill,0);
  if(S.view==='admin-inbox'&&(modPreview()||!S.isOwner&&S.isMod)&&portalOk('admin-inbox'))return actModView();
  return f.apply(this,arguments);})(shell);

/* every page of the portal: look again when the minute is up, and carry the banner */
admShell=(f=>function(v,body){
  try{actLoad(false);}catch(e){}
  let top='';try{if(v!=='admin-inbox')top=actBanner();}catch(e){}
  return f.call(this,v,top+body);})(admShell);
/* the menu: a [!] beside Inbox and Needs attention while a notice is open */
admNavHTML=(f=>function(v){
  const h=f.apply(this,arguments);if(!actOpen().length)return h;
  return h.replace(/<div class="adm-nav-row" data-k="(admin-inbox|admin-triage)"([^>]*)>([\s\S]*?<span class="adm-nav-l">[^<]*<\/span>)/g,
    (m,k,rest,inner)=>`<div class="adm-nav-row act-row" data-k="${k}"${rest}>${inner}<span class="act-ico act-nav" aria-hidden="true" title="An Act Now security notice is waiting">[!]</span><span class="adm-sr"> (an Act Now security notice is waiting)</span>`);
})(admNavHTML);

document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="act-reload"]');if(!el)return;
  ACT.err='';actLoad(true);render();
});
/* staff learn of a notice in the game too: look every so often (actLoad keeps to its own pace), and soon after the
   page loads, once the role is known */
setInterval(()=>{if(!document.hidden)try{actLoad(false);actPill();}catch(e){}},15000);

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ACT={ACT,open:actOpen,load:actLoad};}catch(e){}
