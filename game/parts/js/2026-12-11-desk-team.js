/*@lazy staff*/
/* ───────── The bug desk, part 3 of 5: the team (docs/bug-desk.md) ─────────
   Who may work the desk: the admins, and moderators an admin has given it (the claim desk beside mod, functions/admin.js
   setDesk; firestore.rules isDesk), who see Bug reports in their portal and nothing more of the admin's. A desk
   moderator answers, sets statuses, priorities and owners and keeps the known bugs; deleting stays the admins'.
   - Who is looking: each of the desk's staff writes deskView/<uid> {id, w, t} for the ticket they have open (w: writing
     a reply), and the desk shows "Yal is looking at this" on the ticket and an eye on its row, so two never answer one
     player at once.
   - The inbox: a ticket given to someone, or their name with @ in a private note, goes to deskInbox/<uid>/items; the
     count shows beside Bug reports in the portal's menu, a notice comes up wherever they are in the game, and the
     Your inbox view lists them. Opening the ticket clears its items.
   - Urgent tickets also go to the staff alerts (functions/alerts.js, bugAlerts) and from there to the staff Discord.
   - Several at once: tick tickets in the table and set their status, priority or owner together.
   - The playbook: how the team works the desk, as a view of its own. */
const DKT={peers:{},peerOff:null,inbox:[],inOff:null,inUid:'',viewT:0,lastSent:'',deskIds:null,deskAt:0,pick:new Set(),
  bulk:{st:'',pri:'',own:'',res:'fixed'},bulkBusy:'',bulkAsk:false,seenIn:null,roleBusy:false,roleMsg:''};
/* may this player work the desk? */
function dkCan(){return !!S.isOwner||!!S.isDesk;}
/* the desk read-only (18 Dec 2026): every moderator reads the tickets, their threads and pictures; working them (a
   reply, a status, an owner, a priority) stays the desk's (dkCan). 2026-12-18-staff-roles.js keeps a reader's hands off */
function dkSee(){return dkCan()||portalRole()==='mod';}
function dkRO(){return !dkCan()&&dkSee();}
const DK_PEER_FRESH=120000;
/* the moderators with the desk (deskStaff/), for the owner picker and the player page's role switch */
function dkDeskLoad(force){
  if(!force&&(DKT.deskAt||!dkSee()))return;DKT.deskAt=Date.now();
  if(!S.db||typeof S.db.collection!=='function')return;
  Promise.resolve().then(()=>S.db.collection('deskStaff').get()).then(q=>{DKT.deskIds=(q&&q.docs||[]).map(d=>d.id);if(String(S.view||'').startsWith('admin'))render();},()=>{DKT.deskIds=DKT.deskIds||[];});
}
/* the desk's moderators, from deskStaff/ (read once, again with Refresh), and anyone on the desk's presence list (deskView/,
   which only the desk's staff write), so one given the desk while the page was open is there without a reload */
dkStaffIds=(f=>function(){const a=f.apply(this,arguments);dkDeskLoad();for(const id of [...(DKT.deskIds||[]),...(DKT.viewIds||[])])if(!a.includes(id))a.push(id);return a;})(dkStaffIds);

/* ── who is looking ── */
function dkPresence(force){
  if(!S.db||!S.uid||!dkCan()||typeof S.db.doc!=='function')return;
  const id=S.view==='admin-bugs'&&DESK.open||'',w=!!(id&&String(DESK.rd[id]||'').trim()),key=id+'|'+w,now=Date.now();
  if(!force&&key===DKT.lastSent&&now-DKT.viewT<45000)return;
  if(!id&&DKT.lastSent===''&&!force)return;
  DKT.lastSent=id?key:'';DKT.viewT=now;
  Promise.resolve().then(()=>S.db.doc('deskView/'+S.uid).set({id,w,t:now})).catch(()=>{});
}
function dkPeersListen(){
  if(DKT.peerOff||!S.db||typeof S.db.collection!=='function')return;
  try{DKT.peerOff=S.db.collection('deskView').as('desk.peers').onSnapshot(q=>{
    const p={};DKT.viewIds=(q.docs||[]).map(d=>d.id);for(const d of q.docs||[]){if(d.id===S.uid)continue;const v=d.data()||{};if(v.id)p[d.id]={id:String(v.id).slice(0,40),w:!!v.w,t:+v.t||0};}
    DKT.peers=p;dkPeersPaint();dkOwnPickAdd();},()=>{DKT.peerOff=null;});}catch(e){DKT.peerOff=null;}
}
/* someone new on the desk: into the open ticket's owner picker at once, without redrawing what is being typed */
function dkOwnPickAdd(){
  for(const sel of document.querySelectorAll('select.dk-own'))for(const id of dkStaffIds())
    if(![...sel.options].some(o=>o.value===id)){const o=document.createElement('option');o.value=id;o.textContent=dkWho(id);sel.appendChild(o);}
}
function dkPeersStop(){if(typeof DKT.peerOff==='function')try{DKT.peerOff();}catch(e){}DKT.peerOff=null;DKT.peers={};}
const dkPeersOn=(id,now=Date.now())=>Object.entries(DKT.peers).filter(([,v])=>v.id===id&&now-v.t<DK_PEER_FRESH);
const dkNames=ids=>{const n=ids.map(dkWho);return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' and '+n[n.length-1];};
function dkPeersHtml(id){
  const on=dkPeersOn(id);if(!on.length)return '';
  const w=on.filter(([,v])=>v.w).map(([u])=>u),l=on.filter(([,v])=>!v.w).map(([u])=>u);
  return `<span aria-hidden="true">👁</span> ${[w.length?`<b>${esc(dkNames(w))}</b> ${w.length===1?'is':'are'} writing a reply`:'',l.length?`<b>${esc(dkNames(l))}</b> ${l.length===1?'is':'are'} looking at this ticket`:''].filter(Boolean).join('; ')}.`;
}
function dkEye(id){const on=dkPeersOn(id);return on.length?`<span class="dk-eye-i" title="${esc(dkNames(on.map(([u])=>u)))} ${on.length===1?'has':'have'} it open"><span aria-hidden="true">👁</span><span class="u-sr">${esc(dkNames(on.map(([u])=>u)))} ${on.length===1?'has':'have'} it open</span></span>`:'';}
/* only the bits that say it, so a snapshot never redraws what someone is typing */
function dkPeersPaint(){
  if(S.view!=='admin-bugs')return;
  const p=document.getElementById('dk-peers');if(p&&DESK.open)p.innerHTML=dkPeersHtml(DESK.open);
  for(const el of document.querySelectorAll('.dk-eye[data-eye]'))el.innerHTML=dkEye(el.dataset.eye);
}

/* ── the inbox ── */
function dkInboxListen(){
  if(!dkCan()||!S.uid||!S.db||typeof S.db.collection!=='function')return;
  if(DKT.inOff&&DKT.inUid===S.uid)return;
  if(typeof DKT.inOff==='function')try{DKT.inOff();}catch(e){}
  DKT.inUid=S.uid;
  try{DKT.inOff=S.db.collection('deskInbox/'+S.uid+'/items').orderBy('t','desc').limit(50).as('desk.inbox').onSnapshot(q=>{
    const list=(q.docs||[]).map(d=>{const v=d.data()||{};return {id:d.id,k:v.k==='at'?'at':'own',tk:String(v.tk||''),ti:String(v.ti||''),x:String(v.x||''),by:String(v.by||''),t:+v.t||0};});
    const fresh=DKT.seenIn?list.filter(i=>!DKT.seenIn.has(i.id)):[];DKT.seenIn=new Set(list.map(i=>i.id));DKT.inbox=list;
    for(const i of fresh.slice(0,3))if(i.tk!==DESK.open||S.view!=='admin-bugs')toast({m:i.k==='own'?`${dkWho(i.by)} gave you a bug ticket: ${i.ti||i.tk}.`:`${dkWho(i.by)} named you in a note on ${i.tk}: ${i.x}`,go:{v:'admin-bugs',l:'Open the bug desk'}});
    if(String(S.view||'').startsWith('admin'))render();
  },()=>{DKT.inOff=null;});}catch(e){DKT.inOff=null;}
}
function dkInboxSend(uid,item){
  if(!uid||uid===S.uid||!S.db||typeof S.db.doc!=='function')return;
  const id='i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  Promise.resolve().then(()=>S.db.doc('deskInbox/'+uid+'/items/'+id).set({k:item.k,tk:String(item.tk).slice(0,40),ti:String(item.ti||'').slice(0,120),x:String(item.x||'').slice(0,300),by:S.uid,t:Date.now()})).catch(()=>{});
}
function dkInboxDone(tk){
  const mine=DKT.inbox.filter(i=>!tk||i.tk===tk);if(!mine.length||!S.db)return;
  DKT.inbox=DKT.inbox.filter(i=>!mine.includes(i));
  for(const i of mine)Promise.resolve().then(()=>S.db.doc('deskInbox/'+S.uid+'/items/'+i.id).delete()).catch(()=>{});
}
/* @name in a private note: the staff whose nation name follows the @ */
function dkMention(b,x){
  const low=String(x).toLowerCase();
  for(const uid of dkStaffIds()){if(uid===S.uid)continue;const n=String(dkWho(uid)||'').trim();if(n.length>1&&low.includes('@'+n.toLowerCase()))dkInboxSend(uid,{k:'at',tk:b.id,ti:b.ti||'',x:x.replace(/\s+/g,' ').slice(0,300)});}
}
function dkNavCount(){return (BGA.n||0)+(dkCan()?DKT.inbox.length:0);}
function dkInboxPage(){
  const L=DKT.inbox;
  return `<section class="dk-inbox" aria-labelledby="dk-inbox-h"><h2 id="dk-inbox-h" class="dk-h3">Your inbox</h2>
    <p class="hint">Tickets given to you, and notes that name you with @. Opening a ticket clears its line.</p>
    ${L.length?`<ul class="dk-in-l">${L.map(i=>`<li><p><b>${esc(dkWho(i.by))}</b> ${i.k==='own'?'gave you':'named you in a note on'} <button type="button" class="linkish" data-act="dk-in-open" data-id="${esc(i.tk)}">${esc(bgTicketId(i.tk))} · ${esc(i.ti||'a ticket')}</button> · <span title="${esc(adminTime(i.t))}">${esc(rel(i.t))}</span></p>${i.x?`<p class="hint dk-in-x">${esc(i.x)}</p>`:''}</li>`).join('')}</ul>
      <div class="row"><button type="button" class="btn ghost small" data-act="dk-in-clear">Clear them all</button></div>`:'<p class="hint">Nothing for you just now.</p>'}</section>`;
}

/* ── several at once ── */
const DK_BULK_ST=['investigating','seen','progress','closed'];
function dkBulkHtml(rows){
  const L=BGA.list||[];for(const id of [...DKT.pick])if(!L.some(b=>b.id===id))DKT.pick.delete(id);
  const n=DKT.pick.size;if(!n)return '';
  const B=DKT.bulk,staff=dkStaffIds(),letters=B.st?[...DKT.pick].filter(id=>{const b=L.find(x=>x.id===id);return b&&b.st!==B.st;}).length:0;
  return `<div class="dk-bulk" role="region" aria-label="Several tickets at once"><p class="dk-bulk-n"><b>${n}</b> ${n===1?'ticket':'tickets'} ticked</p>
    <label for="dk-b-st" class="sr-only">Status</label><select class="input dk-b" id="dk-b-st" data-k="st"><option value="">Status as it is</option>${DK_BULK_ST.map(k=>`<option value="${k}"${B.st===k?' selected':''}>${esc(BG_ST[k])}</option>`).join('')}</select>
    ${B.st==='closed'?`<label for="dk-b-res" class="sr-only">Resolution</label><select class="input dk-b" id="dk-b-res" data-k="res">${Object.entries(DK_RES).map(([k,l])=>`<option value="${k}"${B.res===k?' selected':''}>${esc(l)}</option>`).join('')}</select>`:''}
    <label for="dk-b-pri" class="sr-only">Priority</label><select class="input dk-b" id="dk-b-pri" data-k="pri"><option value="">Priority as it is</option>${DK_PRI.map(p=>`<option value="${p}"${B.pri===p?' selected':''}>${esc(p)}</option>`).join('')}<option value="Unspecified"${B.pri==='Unspecified'?' selected':''}>No priority</option></select>
    <label for="dk-b-own" class="sr-only">Owner</label><select class="input dk-b" id="dk-b-own" data-k="own"><option value="">Owner as it is</option>${staff.map(u=>`<option value="${esc(u)}"${B.own===u?' selected':''}>${esc(dkWho(u))}</option>`).join('')}<option value="-"${B.own==='-'?' selected':''}>No owner</option></select>
    ${DKT.bulkBusy?`<p class="hint" role="status">${esc(DKT.bulkBusy)}</p>`:DKT.bulkAsk?`<p class="dk-bulk-ask">${letters} ${letters===1?'player gets':'players get'} a letter saying the new status. Go ahead?</p><button type="button" class="btn small" data-act="dk-bulk-go">Yes, apply to ${n}</button><button type="button" class="btn ghost small" data-act="dk-bulk-no">Not yet</button>`
      :`<button type="button" class="btn small" data-act="dk-bulk-apply"${B.st||B.pri||B.own?'':' disabled'}>Apply to ${n}</button><button type="button" class="btn ghost small" data-act="dk-bulk-clear">Untick all</button>`}
    <p class="hint dk-bulk-hint">Fixed and Waiting for player need a word to each player: set those one ticket at a time.</p></div>`;
}
async function dkBulkApply(){
  const L=BGA.list||[],B={...DKT.bulk},ids=[...DKT.pick].filter(id=>L.some(b=>b.id===id));if(!ids.length||DKT.bulkBusy)return;
  const api=await bgApi();if(!api){BGA.act='The desk is offline.';render();return;}
  let done=0,bad=0;DKT.bulkAsk=false;
  for(const id of ids){
    const b=L.find(x=>x.id===id);DKT.bulkBusy=`Working: ${done+bad+1} of ${ids.length}…`;render();
    try{
      if(B.pri){const it=await api.staffSave(id,{priority:B.pri},{k:'e',x:dkPriEv(B.pri)+' (several at once)'});b.staff=Object.assign({},b.staff,{priority:B.pri});dkLogAdd(b,it);}
      if(B.own){const own=B.own==='-'?'':B.own,it=await api.staffSave(id,{own},{k:'e',x:dkOwnEv(own)+' (several at once)'});b.staff=Object.assign({},b.staff,{own});dkLogAdd(b,it);if(own&&own!==S.uid)dkInboxSend(own,{k:'own',tk:id,ti:b.ti||'',x:''});}
      if(B.st&&B.st!==b.st){await api.set(id,B.st,String(b.note||''));if(B.st==='closed'){const it=await api.staffSave(id,{res:B.res},{k:'e',x:'set the resolution: '+DK_RES[B.res]+' (several at once)'});b.staff=Object.assign({},b.staff,{res:B.res});dkLogAdd(b,it);}Object.assign(b,{st:B.st,ut:Date.now(),responseAt:0});}
      done++;
    }catch(e){bad++;}
  }
  DKT.bulkBusy='';DKT.pick.clear();DKT.bulk={st:'',pri:'',own:'',res:'fixed'};
  BGA.act=`${done} ${done===1?'ticket was':'tickets were'} changed${bad?`; ${bad} could not be (try those again)`:''}.`;
  if(B.st){KB.list=null;kbLoad();bgaLoad();}render();
}

/* ── the playbook ── */
function dkPlaybook(){
  const tg=(typeof DK_SLA!=='undefined'&&DK_SLA)||null;
  return `<article class="dk-pb" aria-labelledby="dk-pb-h"><h2 id="dk-pb-h" class="dk-h3">The desk’s playbook</h2>
    <p class="hint">How the team works bug reports, so every player is answered the same way, whoever is on the desk.</p>
    <h3>1. Every new ticket, the same day</h3><ol><li>Read it and look at the screenshot and technical details. An old game version (see the details) is often fixed already: answer with the saved reply <i>Please reload</i>.</li>
      <li>Set the <b>priority</b>: <b>Urgent</b> when many players are stuck, saves or money are lost, or the game will not load; <b>High</b> when a main feature is broken for some; <b>Normal</b> for most bugs; <b>Low</b> for looks and words.</li>
      <li><b>Take it</b> (or give it to whoever knows that part of the game), so the queue shows who has it.</li>
      <li>Set the status: <i>Investigating</i> while you look, <i>Confirmed</i> once you can make it happen (this adds it to the known bugs), <i>Waiting for player</i> when you need something from them.</li></ol>
    <h3>2. Answering</h3><ul><li>Every reply and every status change is a letter to the player. Write as the Edictum Team: short, friendly, and say what happens next.</li>
      <li>Use a <b>private note</b> for anything the player should not read: guesses, other players, links to code. Write <b>@name</b> to tell a colleague.</li>
      <li>Watch the eye: when someone else is looking at or writing on a ticket, leave it to them or agree first.</li>
      <li>A second report of the same bug: <b>Link duplicate</b> to the known bug, so its player hears when it is fixed.</li></ul>
    <h3>3. Fixing and resolving</h3><ul><li><b>Resolve</b> needs a word to the player saying what was done, and a resolution: Fixed, Duplicate, Can’t reproduce, Works as intended, Won’t fix or Player side.</li>
      <li>Close without fixing only with a reason the player can accept.</li>
      <li>A player who answers a fixed ticket shows up under <b>Needs your reply</b>.</li></ul>
    <h3>4. The Forbidden Reach</h3><ul><li>Reports from the Reach are tests: they are answered inside the Reach, never on the public known bugs.</li></ul>
    ${tg?'':'<p class="hint">Reply and fix targets per priority come with the desk’s clocks.</p>'}
    <h3>5. Keyboard</h3><p><kbd>j</kbd>/<kbd>k</kbd> next and previous, <kbd>r</kbd> reply, <kbd>n</kbd> note, <kbd>a</kbd> take, <kbd>1</kbd>–<kbd>4</kbd> priority, <kbd>e</kbd> resolve, <kbd>/</kbd> search, <kbd>?</kbd> all the keys.</p></article>`;
}
DK_VIEWS.unshift({k:'inbox',l:'Your inbox',page:()=>dkInboxPage(),n:()=>DKT.inbox.length,warn:true});
DK_VIEWS.push({k:'playbook',l:'Playbook',page:()=>dkPlaybook(),n:()=>''});

async function dkDeskRoleSet(uid,on){
  if(DKT.roleBusy)return;DKT.roleBusy=true;DKT.roleMsg='';render();
  try{await adminRequest({op:'setDesk',uid,on});DKT.deskIds=(DKT.deskIds||[]).filter(x=>x!==uid).concat(on?[uid]:[]);DKT.roleMsg=on?'Given. They see Bug reports in their portal once they reload the game.':'The bug desk was taken away.';}
  catch(e){DKT.roleMsg='That did not work: '+(e.message||e.code||'unknown error');}
  DKT.roleBusy=false;render();
}

/* ── hooks ── */
setInterval(()=>{if(S.view==='admin-bugs'&&dkCan()&&DESK.open)dkPresence(true);dkPeersPaint();},50000);
addEventListener('pagehide',()=>{if(DKT.lastSent)dkPresence(true);});
try{AW_KINDS.push(['bug','Urgent bug tickets']);}catch(e){}
/* ── the Support role on a moderator's player page ── */
adminRoles=(f=>function(p){
  const h=f.apply(this,arguments);if(portalRole()!=='admin'||!p||!isModId(p.uid))return h;dkDeskLoad();
  const on=(DKT.deskIds||[]).includes(p.uid),u=esc(p.uid);
  return h+`<div class="adp-roles dk-role"><div class="adp-role"><p class="adp-role-h"><b>Bug desk</b> ${on?'<span class="chip">On the bug desk</span>':'<span class="chip">Not on the bug desk</span>'}</p>
    <button type="button" role="switch" class="adp-sw" aria-checked="${on}" data-act="admin-deskrole" data-v="${on?'off':'on'}" data-id="${u}"${DKT.roleBusy||!DKT.deskIds?' disabled':''}><span class="u-sr">${on?'Take the bug desk away':'Give the bug desk'}</span></button>
    <p class="adp-role-d">Answers bug reports in the portal: replies, statuses, priorities, owners and the known bugs. No deleting, and nothing else of the admin portal.</p></div></div>${DKT.roleMsg?`<p class="hint" aria-live="polite">${esc(DKT.roleMsg)}</p>`:''}`;
})(adminRoles);
/* a desk moderator's portal has Bug reports */
portalOk=(f=>function(v){if(v==='admin-bugs'&&S.isDesk&&!modPreview())return true;return f.apply(this,arguments);})(portalOk);
bgaView=(f=>function(){const h=f.apply(this,arguments);dkPeersListen();dkInboxListen();setTimeout(()=>dkPresence(),0);return h;})(bgaView);
go=(f=>function(v){
  const was=S.view,r=f.apply(this,arguments);
  if(was==='admin-bugs'&&S.view!=='admin-bugs'){dkPeersStop();dkPresence(true);}
  if(dkCan()){dkInboxListen();if(S.isDesk&&String(S.view||'').startsWith('admin')&&BGA.list==null&&!BGA.busy)bgaLoad();}
  return r;})(go);
/* the inbox listens from the game's start, so a ticket given to you is noticed wherever you are */
shell=(f=>function(){if(dkCan()&&S.uid&&!DKT.inOff)setTimeout(dkInboxListen,0);return f.apply(this,arguments);})(shell);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='admin-deskrole'&&S.isOwner){dkDeskRoleSet(el.dataset.id,el.dataset.v==='on');return;}
  if(S.view!=='admin-bugs'||!dkCan())return;
  if(a==='bga-refresh'){dkDeskLoad(true);return;}
  if(a==='dk-in-open'){DESK.view='open';dkOpenTk(el.dataset.id);return;}
  if(a==='dk-in-clear'){dkInboxDone('');render();return;}
  if(a==='dk-bulk-clear'){DKT.pick.clear();DKT.bulkAsk=false;render();return;}
  if(a==='dk-bulk-apply'){if(DKT.bulk.st)DKT.bulkAsk=true;else{dkBulkApply();return;}render();return;}
  if(a==='dk-bulk-no'){DKT.bulkAsk=false;render();return;}
  if(a==='dk-bulk-go'){dkBulkApply();return;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||S.view!=='admin-bugs'||!dkCan())return;
  if(t.classList.contains('dk-pick')){if(t.checked)DKT.pick.add(t.dataset.id);else DKT.pick.delete(t.dataset.id);DKT.bulkAsk=false;render();document.querySelector(`.dk-pick[data-id="${CSS.escape(t.dataset.id)}"]`)?.focus();return;}
  if(t.classList.contains('dk-pick-all')){for(const b of DESK.rows||[])if(t.checked)DKT.pick.add(b.id);else DKT.pick.delete(b.id);DKT.bulkAsk=false;render();document.querySelector('.dk-pick-all')?.focus();return;}
  if(t.classList.contains('dk-b')){DKT.bulk[t.dataset.k]=t.value;DKT.bulkAsk=false;render();document.getElementById(t.id)?.focus();return;}
});
/*@lazy-end*/
