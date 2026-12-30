/* ───────── support tickets ─────────
   The Help page (and the founding page's help) opens a support ticket: src/shim.js shows the form and
   sends it. A ticket is a conversation (functions/support.js): below the form the player sees their own
   tickets, each with every message from them and from the team, writes back while it is open and closes it
   when they need nothing more; writing in a ticket closed in the last 14 days opens it again. Admins reply on
   the Help queries page of the admin portal: a reply keeps the ticket open for the player to write back, and
   Send and close ends it. Firestore deletes closed tickets 90 days later. A word from the team that the
   player has not read puts a number on the Help menu item (supUnread) and a toast on the next page load. */
const SUP={list:null,busy:false,err:'',dr:{},msg:{},open:null,sending:null,timer:0};
const SUP_TOPIC={bug:'Something is broken',account:'Account or signing in',play:'A question about playing',other:'Something else'};
const SUP_IN_A_ROW=3;
/* use() answers with a promise (src/stub.js waits for Firebase): the menu, which counts every second, keeps the API */
let SUP_API=null;
function supApi(){return Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('support'):null).then(a=>{if(a)SUP_API=a;return a;});}
function supUnread(){try{return SUP_API&&typeof SUP_API.unread==='function'?SUP_API.unread()||0:0;}catch(e){return 0;}}
supApi().catch(()=>{});
function supReset(){SUP.list=null;SUP.err='';SUP.msg={};SUP.open=null;}
function supLoad(){
  if(SUP.busy)return;SUP.busy=true;SUP.err='';clearTimeout(SUP.timer);
  supApi().then(a=>a?a.mine():[]).then(list=>{SUP.list=Array.isArray(list)?list:[];SUP.busy=false;supRedraw();supPoll();},
    ()=>{SUP.busy=false;SUP.err='Your tickets could not be loaded.';supRedraw();});
}
/* while a ticket waits for the team, the page looks again every minute, so their reply shows without a reload; never
   while the player is writing in the box */
function supPoll(){
  clearTimeout(SUP.timer);
  if(!(SUP.list||[]).some(t=>t.st==='open'&&t.w==='s'))return;
  SUP.timer=setTimeout(()=>{
    if(!document.getElementById('sup-box')||document.hidden)return;
    const ae=document.activeElement;if(ae&&ae.closest&&ae.closest('#sup-box')&&ae.matches('textarea')){supPoll();return;}
    supLoad();},60000);
}
function supRedraw(focus){
  const el=document.getElementById('sup-box');if(!el)return;
  el.outerHTML=supportBox();
  if(focus){const f=document.getElementById(focus);if(f)try{f.focus({preventScroll:false});}catch(e){}}
}
/* one conversation, oldest first: me = 'p' for the player's own page, 's' for the admin portal; later than `since`
   (a time) is marked new; on the admin page, `keep` messages show and the earlier ones fold away */
function supThread(t,me,since,keep){
  const L=t.msgs||[],cut=keep&&L.length>keep+1?L.length-keep:0;
  /* a reply by a moderator or an ambassador (r, functions/support.js) says so; the admins' is the team's */
  const who=x=>me==='p'?(x.a==='p'?'You':x.r==='amb'?'An Edictum ambassador':x.r==='mod'?'An Edictum moderator':'The Edictum team')
    :(x.a==='p'?esc(t.name||t.email||'The player'):x.r==='amb'?'An ambassador':x.r==='mod'?'A moderator':'The team');
  /* an email's attachments (functions/mail-in.js): the admin fetches download links from Resend, the player sees names */
  const att=x=>{if(!x.att||!x.att.length)return '';const got=me==='s'&&x.eid&&ADMI.att[x.eid];
    const kb=s=>s?` (${s<1024?s+' B':s<1048576?Math.round(s/1024)+' KB':(s/1048576).toFixed(1)+' MB'})`:'';
    return `<p class="sup-att">📎 ${got&&Array.isArray(got)?got.map(f=>`<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.n)}</a>${esc(kb(f.s))}`).join(', '):x.att.map(a=>esc(a.n)+esc(kb(a.s))).join(', ')}${me==='s'&&x.eid&&!(got&&Array.isArray(got))?` <button type="button" class="linkish" data-act="admi-att" data-id="${esc(t.id)}" data-eid="${esc(x.eid)}"${got==='busy'?' disabled':''}>${got==='busy'?'Fetching…':typeof got==='string'?esc(got)+' Try again':'Get download links'}</button>`:''}</p>`;};
  const one=x=>{const fresh=since&&x.a!==me&&x.t>since;
    return `<li class="sup-m ${x.a==='s'?'sup-team':'sup-pl'}${fresh?' sup-new':''}"><p class="sup-who"><b>${who(x)}</b> · <time>${esc(rel(x.t))}</time>${fresh?' <span class="chip sup-new-c">New</span>':''}${me==='s'&&x.a==='s'&&x.em?' <span class="chip sup-em" title="This reply was also sent by email">Emailed</span>':''}${me==='s'&&x.a==='p'&&x.eid&&!t.src?' <span class="chip sup-em" title="The player answered by email">By email</span>':''}${me==='s'&&x.sp?' <span class="chip admi-sp" title="The sender’s domain did not vouch for this email">Suspect</span>':''}</p><p class="sup-x">${esc(x.x)}</p>${x.cut?'<p class="hint">The email was longer; the rest was cut.</p>':''}${att(x)}</li>`;};
  return (cut?`<details class="sup-more"><summary>${cut} earlier ${cut===1?'message':'messages'}</summary><ol class="sup-th">${L.slice(0,cut).map(one).join('')}</ol></details>`:'')
    +`<ol class="sup-th">${L.slice(cut).map(one).join('')}</ol>`;
}
function supState(t){return t.st==='closed'?['Closed','sup-c-x']:t.w==='p'?['The team replied','sup-c-p']:['Waiting for the team','sup-c-s'];}
function supOrder(L){const r=t=>t.st==='open'?(t.w==='p'?0:1):2;return L.slice().sort((a,b)=>r(a)-r(b)||b.lt-a.lt);}
function supItem(t){
  const id=esc(t.id),[st,cls]=supState(t),msg=SUP.msg[t.id],busy=SUP.sending===t.id,box=(label,btns)=>`
    <label class="admh-lbl" for="sup-r-${id}">${label}</label>
    <textarea class="input sup-in" id="sup-r-${id}" data-id="${id}" rows="3" maxlength="2000"${busy?' disabled':''}>${esc(SUP.dr[t.id]||'')}</textarea>
    <div class="row">${btns}</div>`;
  let foot='';
  if(t.st==='open'){
    foot=t.pc>=SUP_IN_A_ROW?`<p class="hint">You have written ${SUP_IN_A_ROW} times in a row. You can write again once the team has replied.</p>`
      :box(t.w==='p'?'Write back to the team':'Add something to your ticket',`<button type="button" class="btn small" data-act="sup-send" data-id="${id}"${busy?' disabled':''}>${busy?'Sending…':'Send reply'}</button>`);
    foot+=`<p class="sup-foot">${t.w==='s'?'Waiting for the team. You are told when they reply. ':''}<button type="button" class="linkish" data-act="sup-close" data-id="${id}"${busy?' disabled':''}>My question is settled: close this ticket</button></p>`;
  }else{
    foot=`<p class="hint">${t.closedBy==='player'?'You closed this ticket':t.msgs.some(x=>x.a==='s')?'The team closed this ticket':'The team closed this ticket without a written reply'}${t.ct?' '+esc(rel(t.ct)):''}.</p>`;
    if(t.reopen)foot+=SUP.open===t.id?box('Write to the team: this opens the ticket again',`<button type="button" class="btn small" data-act="sup-send" data-id="${id}"${busy?' disabled':''}>${busy?'Sending…':'Send and reopen'}</button><button type="button" class="btn ghost small" data-act="sup-more-no" data-id="${id}">Cancel</button>`)
      :`<p class="sup-foot"><button type="button" class="linkish" data-act="sup-more" data-id="${id}">Still need help? Write back to open it again</button></p>`;
  }
  const thread=supThread(t,'p',t.fresh);
  return `<li class="sup-t" id="sup-t-${id}"><p class="sup-h"><span class="chip ${cls}">${st}</span> <b>${esc(SUP_TOPIC[t.topic]||'Support')}</b> · opened ${esc(rel(t.t))}</p>
    ${t.st==='closed'&&!t.fresh&&SUP.open!==t.id?`<details class="sup-more"><summary>The conversation (${t.msgs.length} ${t.msgs.length===1?'message':'messages'})</summary>${thread}</details>`:thread}
    ${foot}${msg?`<p class="${msg[1]?'err':'hint'}" id="sup-m-${id}" role="status" tabindex="-1">${esc(msg[0])}</p>`:''}</li>`;
}
function supportBox(){
  const off=S.mode==='local',L=supOrder(SUP.list||[]);
  if(!off&&!SUP.list&&!SUP.busy&&!SUP.err)setTimeout(supLoad,0);
  return `<section class="sup" id="sup-box" aria-labelledby="sup-h"><h2 class="h2" id="sup-h">Support</h2>
    <p>Stuck, ${S.nation?'':'found a bug, '}or have a question this guide does not answer? Create a support ticket. The game’s team replies here, and you can write back until your question is settled.${S.nation?' Found a bug? <button type="button" class="linkish" data-act="go" data-v="bugs">Report it on the Report a bug page</button>, with a screenshot if you like.':''}</p>
    ${off?`<p class="hint">Support tickets need a connection to the game. Reload the page when you are back online, or write to <a href="mailto:${CONTACT}">${CONTACT}</a>.</p><div class="row">${dcBtn('Join our Discord')}</div>${DC_SUP_HINT}`:`<div class="row"><button type="button" class="btn" data-act="sup-new">Create a support ticket</button>${dcBtn('Join our Discord')}</div>${DC_SUP_HINT}
    ${SUP.err?`<p class="err">${esc(SUP.err)} <button type="button" class="linkish" data-act="sup-retry">Try again</button></p>`:!SUP.list?'<p class="hint">Loading your tickets…</p>':!L.length?'':`<h3 class="help-h3">Your tickets</h3><ul class="sup-list">${L.map(supItem).join('')}</ul><p class="hint">Closed tickets are deleted 90 days after they are closed. For 14 days you can write in one to open it again.</p>`}`}
  </section>`;
}
async function supSend(id){
  const box=document.getElementById('sup-r-'+id);if(box)SUP.dr[id]=box.value;
  const x=(SUP.dr[id]||'').trim();
  if(!x){SUP.msg[id]=['Write your reply first.',1];supRedraw('sup-r-'+id);return;}
  if(SUP.sending)return;
  SUP.sending=id;SUP.msg[id]=null;supRedraw();
  try{
    const api=await supApi();if(!api)throw new Error('offline');
    const r=await api.reply(id,x);
    delete SUP.dr[id];SUP.open=null;SUP.msg[id]=[r&&r.reopened?'Sent. The ticket is open again, and the team will reply here.':'Sent. The team will reply here.',0];
  }catch(e){SUP.msg[id]=[e&&/^support_/.test(e.code||'')&&e.message?e.message:'Your reply could not be sent. Try again in a moment.',1];}
  SUP.sending=null;
  await supRefresh();supRedraw('sup-m-'+id);
}
async function supCloseMine(id){
  if(SUP.sending)return;
  SUP.sending=id;supRedraw();
  try{const api=await supApi();if(!api)throw new Error('offline');await api.close(id);SUP.msg[id]=['Closed. If you need more help with it in the next 14 days, write back here and it opens again.',0];}
  catch(e){SUP.msg[id]=[e&&/^support_/.test(e.code||'')&&e.message?e.message:'The ticket could not be closed. Try again in a moment.',1];}
  SUP.sending=null;
  await supRefresh();supRedraw('sup-m-'+id);
}
/* reads the tickets again, keeping the page's messages and drafts */
function supRefresh(){
  return supApi().then(a=>a?a.mine():null).then(list=>{if(Array.isArray(list)){SUP.list=list;SUP.err='';}supPoll();},()=>{});
}
/* opening the Help page, or choosing it again, reads the tickets again (2026-12-05): a reply from the team or a mentor's
   answer from the Mentor Desk shows at once, not at the next minute's look. At most every 5 seconds, never while the
   player is writing in a ticket's box */
go=(f=>function(v){const r=f.apply(this,arguments);
  try{if(v==='help'&&SUP.list&&!SUP.busy&&Date.now()-(SUP.rt||0)>5000){SUP.rt=Date.now();
    supRefresh().then(()=>{const ae=document.activeElement;if(S.view==='help'&&!(ae&&ae.closest&&ae.closest('#sup-box')&&ae.matches('textarea')))supRedraw();});}}catch(e){}
  return r;})(go);

/* the admin portal's Help queries page: the tickets waiting for the team, oldest wait first, each with a box for the
   reply (kept in ADMH.dr while the page redraws); those waiting for the player; and the latest closed ones */
/*@lazy staff*/
const ADMH={busy:false,err:'',d:null,act:'',ask:null,dr:{},em:{},seen:0,busyId:''};
function admhNeeds(d){return d?d.open.filter(t=>t.w!=='p').length:0;}
/* who may press which button on a help query (18 Dec 2026): an ambassador replies and leaves the ticket open; a
   moderator also answers and closes, closes, reopens and deletes; an admin does all of it and answers emails */
const ADMH_AMB=['admh-reply'],ADMH_MOD=['admh-reply','admh-answer','admh-close','admh-reopen','admh-del','admh-del-yes'];
const admhMay=a=>{const r=portalRole();return r==='admin'?true:r==='mod'?ADMH_MOD.includes(a):r==='amb'?ADMH_AMB.includes(a):false;};
function admhLoad(){
  if(ADMH.busy)return;ADMH.busy=true;ADMH.err='';
  const mine=()=>S.view==='admin-help'||S.view==='admin-inbox';
  /* below an admin, the list comes through the console without the players' addresses (functions/support.js) */
  (portalRole()!=='admin'?adminRequest({op:'helpList'}):supApi().then(a=>{if(!a)throw new Error('offline');return a.list();})).then(d=>{ADMH.d=d;ADMH.busy=false;if(ADM.d)ADM.d.help=admhNeeds(d);if(mine())render();},
    ()=>{ADMH.busy=false;ADMH.err='The help queries could not be loaded. Try again in a moment.';if(mine())render();});
}
/*@lazy-view*/
function adminHelpView(){
  const now0=Date.now();if(now0-ADMH.seen>1e4)admhLoad();ADMH.seen=now0;
  const d=ADMH.d,need=d?d.open.filter(t=>t.w!=='p').sort((a,b)=>a.lt-b.lt):[],wait=d?d.open.filter(t=>t.w==='p').sort((a,b)=>b.lt-a.lt):[];
  return admShell('admin-help',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Help queries</h1>
    ${portalRole()==='amb'?'<p class="info">As an ambassador you answer with <b>Send reply</b>: the player reads it in the game, signed by an Edictum ambassador, and the ticket stays open for them. A moderator closes it. You never see the address a player gave for answers by email.</p>':portalRole()==='mod'?'<p class="info">Your replies are signed by an Edictum moderator. Emailed tickets are the admins’, in the Inbox.</p>':''}
    <p class="lede">Support tickets from players. <b>Send reply</b> keeps the ticket open so the player can write back; <b>Send and close</b> ends it. The player reads the conversation on their Help page, and the game tells them when you have written.</p>
    ${ADMH.err?`<p class="err">${esc(ADMH.err)}</p>`:''}
    ${ADMH.act?`<p class="hint" role="status">${esc(ADMH.act)}</p>`:''}
    ${d?admhHsCount(d):''}
    ${!d?`<p class="hint">${ADMH.busy?'Loading the help queries…':''}</p>`:`
    <h2 class="h2">To answer${need.length?` <span class="chip">${need.length}</span>`:''}</h2>
    ${!need.length?'<p class="hint" data-none="tray">No help queries waiting for the team. When a player creates a support ticket on the Help page, or writes back in one, it appears here.</p>':`<ul class="adm-reps">${need.map(admhOpen).join('')}</ul>`}
    <h2 class="h2">Waiting for the player${wait.length?` <span class="chip">${wait.length}</span>`:''}</h2>
    ${!wait.length?'<p class="hint">None. Tickets you have replied to without closing wait here until the player writes back.</p>':`<ul class="adm-reps">${wait.map(admhOpen).join('')}</ul>`}
    <h2 class="h2">Recently closed</h2>
    ${!d.closed.length?'<p class="hint">None yet.</p>':`<ul class="adm-reps">${d.closed.map(admhClosed).join('')}</ul><p class="hint">Closed tickets are deleted automatically 90 days after they were closed. A player can open their own again for 14 days by writing in it.</p>`}`}
  `);
}
/* a ticket sent from a section of How to play (its Still stuck? button) names the section, and the page counts them */
function admhHs(t){if(!t.hs)return '';helpReady();const ti=helpTxt(helpTitle(t.hs))||t.hs;return ` <span class="chip admh-hs" title="Sent from this section of How to play">How to play: ${esc(ti)}</span>`;}
function admhHsCount(d){
  const c=new Map();for(const t of d.open.concat(d.closed))if(t.hs)c.set(t.hs,(c.get(t.hs)||0)+1);if(!c.size)return '';
  return `<p class="hint admh-hsn">Asked from How to play (open and recently closed): ${[...c].sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${esc(helpTxt(helpTitle(k))||k)} ${n}`).join(' · ')}</p>`;
}
function admhWho(t){return `<b>${esc(t.name||'No nation yet')}</b>${t.reg?` · ${esc(regName(t.reg))}`:''} · <button type="button" class="linkish" data-act="admin-inspect" data-id="${esc(t.by)}">player <code>${esc(t.by.slice(0,8))}…</code></button>`;}
function admhLine(t){
  const last=t.msgs[t.msgs.length-1],n=t.msgs.length;
  return `<p class="hint admh-when">Opened ${esc(rel(t.t))} · ${n} ${n===1?'message':'messages'}${n>1?` · last from ${last.a==='p'?'the player':'the team'} ${esc(rel(last.t))}`:''}${t.st==='open'&&t.pc>=SUP_IN_A_ROW?' · the player can write no more until you reply':''}</p>`;
}
function admhOpen(t){
  const id=esc(t.id),busy=ADMH.busyId===t.id,dis=busy?' disabled':'',dr=ADMH.dr[t.id]||'';
  return `<li class="adm-rep admh-t" id="admh-t-${id}"><p class="adm-rep-h"><span class="chip">${esc(SUP_TOPIC[t.topic]||'Support')}</span>${admhHs(t)} ${admhWho(t)}</p>
    ${admhLine(t)}
    ${supThread(t,'s',0,6)}
    <label class="admh-lbl" for="admh-r-${id}">Your reply (the player reads it on their Help page and can write back)</label>
    <textarea class="input admh-in" id="admh-r-${id}" data-id="${id}" rows="4" maxlength="4000"${dis}>${esc(dr)}</textarea>
    ${t.email?`<label class="admi-mail"><input type="checkbox" class="admh-em" data-id="${id}"${ADMH.em[t.id]===false?'':' checked'}${dis}> Also email the reply to <b>${esc(t.email)}</b>, from ${esc(SUP_BOX.support)} (the player asked for answers by email too; an answer by email joins this ticket)</label>`
      :t.mail&&portalRole()==='mod'?`<label class="admi-mail"><input type="checkbox" class="admh-em" data-id="${id}"${ADMH.em[t.id]===false?'':' checked'}${dis}> Also email the reply to the address the player gave, from ${esc(SUP_BOX.support)}</label>`:''}
    <div class="row"><button class="btn small" data-act="admh-reply" data-id="${id}"${dis}>${busy?'Sending…':'Send reply'}</button>${admhMay('admh-answer')?`<button class="btn ghost small" data-act="admh-answer" data-id="${id}"${dis}>Send and close</button>`:''}${admhMay('admh-close')?`<button class="btn ghost small" data-act="admh-close" data-id="${id}"${dis}>Close without reply</button>`:''}${admhMay('admh-del')?`<button class="btn ghost small adm-danger" data-act="admh-del" data-id="${id}"${dis}>Delete</button>`:''}</div>
    <p class="hint admh-keys">Ctrl+Enter sends the reply and keeps the ticket open.</p>
    ${ADMH.ask===t.id?`<div class="adm-ask"><p>Delete this ticket for good? The player no longer sees it either. Meant for spam.</p><div class="row"><button class="btn danger small" data-act="admh-del-yes" data-id="${id}">Yes, delete</button><button class="btn ghost small" data-act="admh-ask-no">Cancel</button></div></div>`:''}</li>`;
}
function admhClosed(t){
  const id=esc(t.id),busy=ADMH.busyId===t.id,n=t.msgs.length;
  return `<li class="adm-rep admh-t" id="admh-t-${id}"><p class="adm-rep-h"><span class="chip">${esc(SUP_TOPIC[t.topic]||'Support')}</span>${admhHs(t)} ${admhWho(t)} · asked ${esc(rel(t.t))}${t.ct?` · closed ${esc(rel(t.ct))} by ${t.closedBy==='player'?'the player':'the team'}`:''}</p>
    <details class="sup-more"><summary>The conversation (${n} ${n===1?'message':'messages'})${t.msgs.some(x=>x.a==='s')?'':' · no written reply'}</summary>${supThread(t,'s',0,0)}</details>
    ${admhMay('admh-reopen')?`<div class="row"><button class="btn ghost small" data-act="admh-reopen" data-id="${id}"${busy?' disabled':''}>${busy?'Reopening…':'Reopen'}</button></div>`:''}</li>`;
}
async function admhAct(a,id){
  const api=await supApi();if(!api||ADMH.busyId)return;
  const box=document.getElementById('admh-r-'+id);if(box)ADMH.dr[id]=box.value;
  ADMH.ask=null;
  const r=(ADMH.dr[id]||'').trim();
  if(a==='admh-del'){ADMH.ask=id;ADMH.act='';render();return;}
  if((a==='admh-reply'||a==='admh-answer')&&!r){ADMH.act='Write a reply first, or close the ticket without one.';render();const b=document.getElementById('admh-r-'+id);if(b)b.focus();return;}
  ADMH.busyId=id;render();
  const em=document.querySelector(`.admh-em[data-id="${CSS.escape(id)}"]`);if(em)ADMH.em[id]=em.checked;
  const mail=ADMH.em[id]!==false,t=((ADMH.d&&ADMH.d.open)||[]).find(x=>x.id===id),by=t&&t.email&&mail?' It was emailed to '+t.email+' too.':'';
  try{
    if(a==='admh-reply'){await api.answer(id,r,true,mail);delete ADMH.dr[id];ADMH.act='Your reply was sent. The ticket stays open, waiting for the player.'+by;}
    else if(a==='admh-answer'){await api.answer(id,r,false,mail);delete ADMH.dr[id];ADMH.act='Your reply was sent and the ticket closed.'+by;}
    else if(a==='admh-close'){await api.answer(id,'');delete ADMH.dr[id];ADMH.act='The ticket was closed without a reply.';}
    else if(a==='admh-reopen'){await api.reopen(id);ADMH.act='The ticket is open again, under To answer.';}
    else if(a==='admh-del-yes'){await api.remove(id);delete ADMH.dr[id];ADMH.act='The ticket was deleted.';}
  }catch(e){ADMH.act='That did not work: '+((e&&e.message)||(e&&e.code)||'unknown error');}
  ADMH.busyId='';admhLoad();render();
}
/*@lazy-end*/
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.classList)return;if(t.classList.contains('admh-in')&&t.dataset.id)ADMH.dr[t.dataset.id]=t.value;else if(t.classList.contains('sup-in'))SUP.dr[t.dataset.id]=t.value;});
/* Ctrl+Enter (or ⌘+Enter) in a reply box sends it */
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||!(e.ctrlKey||e.metaKey))return;const t=e.target;if(!t||!t.classList)return;
  if(t.classList.contains('admh-in')&&t.dataset.id&&admhMay('admh-reply')&&!t.classList.contains('bga-in')){e.preventDefault();admhAct('admh-reply',t.dataset.id);}
  else if(t.classList.contains('sup-in')){e.preventDefault();supSend(t.dataset.id);}
});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='sup-new'){
    supApi().then(api=>{if(!api){toast('Support tickets need a connection to the game.');return;}
      api.open({name:S.nation?S.nation.name:'',reg:S.nation?REG.id:'',onSent:()=>{SUP.msg={};supRefresh().then(()=>supRedraw());}});});
    return;
  }
  if(a==='sup-retry'){supReset();supLoad();supRedraw();return;}
  if(a==='sup-send'){supSend(id);return;}
  if(a==='sup-close'){supCloseMine(id);return;}
  if(a==='sup-more'){SUP.open=id;SUP.msg[id]=null;supRedraw('sup-r-'+id);return;}
  if(a==='sup-more-no'){SUP.open=null;supRedraw();return;}
  if(a==='admh-refresh'){admhLoad();render();return;}
  if(a==='admh-ask-no'){ADMH.ask=null;render();return;}
  if(/^admh-(reply|answer|close|reopen|del|del-yes)$/.test(a)){if(admhMay(a)&&!rolePreview())admhAct(a,id);return;}
});

/*@lazy staff*/
/* ───────── the admin portal's Inbox: email to support@, privacy@ and management@ (functions/mail-in.js) ─────────
   Each email opens a ticket in support/ (src 'mail', no player). Send reply emails the answer from the address the
   sender wrote to, with the ticket's reference in the subject, and their answer by email joins the same ticket. A
   privacy request shows when it is due (20 business days, as the privacy notice promises). The tickets come with the
   Help queries' (ADMH.d.mail); whether mail comes in at all, with the week's counts, from admin op mailIn. Google
   Cloud's Act Now security notices to management@ (act) head the page in red (2026-12-17-act-now.js). */
const SUP_BOX={support:'support@edictumgame.com',privacy:'privacy@edictumgame.com',management:'management@edictumgame.com'};
const ADMI_BOXES=['all','support','privacy','management'];
const ADMI={act:'',ask:null,dr:{},busyId:'',tab:'all',st:null,stBusy:false,att:{}};
function admiWaiting(d){return ((d&&d.mail)||[]).filter(t=>t.st==='open'&&t.w!=='p');}
function admiNeeds(d){return admiWaiting(d).length;}
function admiStLoad(){
  if(ADMI.stBusy)return;ADMI.stBusy=true;
  supApi().then(a=>{if(!a)throw new Error('offline');return a.inbox();}).then(st=>{ADMI.st=st||{};ADMI.stBusy=false;if(S.view==='admin-inbox')render();},
    e=>{ADMI.st={err:(e&&e.message)||'unknown error'};ADMI.stBusy=false;if(S.view==='admin-inbox')render();});
}
const admiDate=t=>new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const ADMI_WHY={auto:'automatic replies',bulk:'newsletters and mailing lists',bounce:'bounces',loop:'from edictumgame.com itself',other:'to other addresses',blocked:'from blocked senders',limit:'over the daily limits',from:'without a sender'};
function admiStatus(){
  const st=ADMI.st;if(!st)return ADMI.stBusy?'<p class="hint">Checking whether mail comes in…</p>':'';
  if(st.err)return `<div class="admi-st off"><p>Whether mail comes in could not be checked: ${esc(st.err)}</p></div>`;
  const days=st.days||[],sum=k=>days.reduce((s,x)=>s+(+x[k]||0),0),last=Math.max(0,...days.map(x=>+x.last||0));
  const drops=Object.keys(ADMI_WHY).map(k=>[k,sum('dr_'+k)]).filter(x=>x[1]),n=sum('n'),th=sum('th');
  return `<div class="admi-st${st.on?'':' off'}">
    ${st.on?`<p><b>Receiving mail.</b> ${last?`The last email came ${esc(rel(last))}.`:'No email has come in yet.'} The last 7 days: ${n} new ${n===1?'ticket':'tickets'}, ${th} ${th===1?'answer':'answers'} to tickets${drops.length?`; not filed: ${drops.map(([k,c])=>`${c} ${ADMI_WHY[k]}`).join(', ')}`:''}.${st.shared?' It reads mail with the Letters by post key.':''}</p>`
      :`<p><b>Not receiving mail yet.</b> ${!st.key&&!st.secret?'The Resend key and the webhook’s signing secret are not set.':!st.key?'The Resend key (full access) is not set.':'The webhook’s signing secret is not set, and Resend has no enabled webhook for /hooks/mail-in that this key can read.'} The owner sets it up once (docs/mail.md, Support inbox); until then, email to these addresses does not reach the game. Replies from here are sent either way.</p>`}
    ${(st.blocked||[]).length?`<details><summary>Blocked senders (${st.blocked.length})</summary><ul class="admi-blk">${st.blocked.map(b=>`<li>${esc(b.e)} · blocked ${esc(rel(b.t))} <button type="button" class="linkish" data-act="admi-unblock" data-e="${esc(b.e)}">Unblock</button></li>`).join('')}</ul></details>`:''}
  </div>`;
}
function admiHead(t){
  const due=t.box==='privacy'&&t.st==='open'&&t.due,late=due&&Date.now()>t.due;
  return `<p class="adm-rep-h">${t.act?`<span class="chip ${t.st==='open'?'act-chip':'act-chip-done'}">${t.st==='open'?'[!] Act Now':'Act Now, handled'}</span> `:''}<span class="chip${t.box==='privacy'?' admi-priv':''}">${t.box==='privacy'?'Privacy request':t.box==='management'?'Management':'Support'}</span>${due?` <span class="chip${late?' admi-late':''}" title="The privacy notice promises an answer within 20 business days">${late?'Overdue since':'Answer by'} ${esc(admiDate(t.due))}</span>`:''}${t.sp?' <span class="chip admi-sp" title="The sender’s domain did not vouch for this email (SPF, DKIM, DMARC): it may be forged or spam">Suspect</span>':''}${t.prev?' <span class="chip" title="An answer to a ticket that was closed too long ago, or full">Follow-up</span>':''}
    <b class="admi-subj">${esc(t.subj||'(no subject)')}</b>
    <span class="admi-from">From ${t.name?esc(t.name)+' ':''}&lt;${esc(t.email)}&gt;${t.pu?` · the player of <button type="button" class="linkish" data-act="admin-inspect" data-id="${esc(t.pu)}">${esc(t.pn||'a nation')}</button>`:''} · to ${esc(SUP_BOX[t.box])}${t.ref?` · #${esc(t.ref)}`:''}</span></p>`;
}
function admiLine(t){
  const last=t.msgs[t.msgs.length-1],n=t.msgs.length;
  return `<p class="hint admh-when">Received ${esc(rel(t.t))} · ${n} ${n===1?'message':'messages'}${n>1?` · last from ${last.a==='p'?'the sender':'the team'} ${esc(rel(last.t))}`:''}${t.st==='closed'&&t.ct?` · closed ${esc(rel(t.ct))}`:''}</p>`;
}
function admiOpen(t){
  const id=esc(t.id),busy=ADMI.busyId===t.id,dis=busy?' disabled':'',dr=ADMI.dr[t.id]||'';
  return `<li class="adm-rep admh-t admi-t" id="admi-t-${id}">${admiHead(t)}
    ${admiLine(t)}
    ${supThread(t,'s',0,6)}
    <label class="admh-lbl" for="admi-r-${id}">Your reply, emailed to ${esc(t.email)} from ${esc(SUP_BOX[t.box])}</label>
    <textarea class="input admi-in" id="admi-r-${id}" data-id="${id}" rows="5" maxlength="4000"${dis}>${esc(dr)}</textarea>
    <div class="row"><button class="btn small" data-act="admi-reply" data-id="${id}"${dis}>${busy?'Sending…':'Send reply'}</button><button class="btn ghost small" data-act="admi-answer" data-id="${id}"${dis}>Send and close</button><button class="btn ghost small" data-act="admi-close" data-id="${id}"${dis}>Close without reply</button><button class="btn ghost small adm-danger" data-act="admi-del" data-id="${id}"${dis}>Delete</button></div>
    <p class="hint admh-keys">Ctrl+Enter sends the reply and keeps the ticket open. The email is signed “The Edictum team”, quotes their last message, and carries #${esc(t.ref||'…')} in the subject, so their answer finds this ticket.</p>
    ${ADMI.ask===t.id?`<div class="adm-ask"><p>Delete this email for good? Meant for spam. Nothing is sent to the sender.</p><div class="row"><button class="btn danger small" data-act="admi-del-yes" data-id="${id}">Delete</button><button class="btn danger small" data-act="admi-block-yes" data-id="${id}">Delete and block ${esc(t.email)}</button><button class="btn ghost small" data-act="admi-ask-no">Cancel</button></div></div>`:''}</li>`;
}
function admiClosed(t){
  const id=esc(t.id),busy=ADMI.busyId===t.id,n=t.msgs.length;
  return `<li class="adm-rep admh-t admi-t" id="admi-t-${id}">${admiHead(t)}${admiLine(t)}
    <details class="sup-more"><summary>The conversation (${n} ${n===1?'message':'messages'})${t.msgs.some(x=>x.a==='s')?'':' · no written reply'}</summary>${supThread(t,'s',0,0)}</details>
    <div class="row"><button class="btn ghost small" data-act="admi-reopen" data-id="${id}"${busy?' disabled':''}>${busy?'Reopening…':'Reopen'}</button></div></li>`;
}
/*@lazy-view*/
function adminInboxView(){
  const now0=Date.now();if(now0-ADMH.seen>1e4)admhLoad();ADMH.seen=now0;
  if(!ADMI.st&&!ADMI.stBusy)setTimeout(admiStLoad,0);
  const d=ADMH.d,L=(d&&d.mail)||[],tab=ADMI.tab,f=t=>(tab==='all'||t.box===tab)&&!(t.act&&t.st==='open');
  const acts=L.filter(t=>t.act&&t.st==='open').sort((a,b)=>(a.t||0)-(b.t||0));
  if(d&&typeof actSync==='function')actSync(acts);
  const need=L.filter(t=>t.st==='open'&&t.w!=='p'&&f(t)).sort((a,b)=>(a.box==='privacy'&&a.due?a.due:Infinity)-(b.box==='privacy'&&b.due?b.due:Infinity)||a.lt-b.lt);
  const wait=L.filter(t=>t.st==='open'&&t.w==='p'&&f(t)).sort((a,b)=>b.lt-a.lt);
  const done=L.filter(t=>t.st==='closed'&&(tab==='all'||t.box===tab)).sort((a,b)=>b.ct-a.ct).slice(0,30);
  const cnt=k=>L.filter(t=>t.st==='open'&&t.w!=='p'&&(k==='all'||t.box===k)).length;
  const tb=(k,l)=>`<button type="button" class="btn ghost small" data-act="admi-tab" data-v="${k}" aria-pressed="${tab===k}">${l}${cnt(k)?` <span class="chip">${cnt(k)}</span>`:''}</button>`;
  return admShell('admin-inbox',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Inbox</h1>
    <p class="lede">Email to <b>${SUP_BOX.support}</b>, <b>${SUP_BOX.privacy}</b> and <b>${SUP_BOX.management}</b>. Each new email opens a ticket here. <b>Send reply</b> emails your answer to the sender, from the address they wrote to, and keeps the ticket open; their answer by email joins the same ticket. <b>Send and close</b> ends it. Tickets players create in the game are under <a href="#admin-help" data-act="adm-tab" data-v="admin-help">Help queries</a>.</p>
    ${admiStatus()}
    ${ADMH.err?`<p class="err">${esc(ADMH.err)}</p>`:''}
    ${ADMI.act?`<p class="hint" role="status">${esc(ADMI.act)}</p>`:''}
    <div class="admi-tabs" role="group" aria-label="Which address">${tb('all','All addresses')}${tb('support','support@')}${tb('privacy','privacy@')}${tb('management','management@')}</div>
    ${!d?`<p class="hint">${ADMH.busy?'Loading the inbox…':''}</p>`:`
    ${actSection(acts,true)}
    <h2 class="h2">To answer${need.length?` <span class="chip">${need.length}</span>`:''}</h2>
    ${!need.length?'<p class="hint" data-none="post">Nothing waiting. A new email, or an answer to one of your replies, appears here. Privacy requests come first, the soonest due on top.</p>':`<ul class="adm-reps">${need.map(admiOpen).join('')}</ul>`}
    <h2 class="h2">Waiting for the sender${wait.length?` <span class="chip">${wait.length}</span>`:''}</h2>
    ${!wait.length?'<p class="hint">None. Emails you have replied to without closing wait here until the sender answers.</p>':`<ul class="adm-reps">${wait.map(admiOpen).join('')}</ul>`}
    <h2 class="h2">Recently closed</h2>
    ${!done.length?'<p class="hint">None yet.</p>':`<ul class="adm-reps">${done.map(admiClosed).join('')}</ul>`}
    <p class="hint">Closed tickets are deleted 90 days after they were closed. An answer by email within 14 days of closing opens the ticket again; a later one starts a new ticket that names the old one.</p>`}
  `);
}
async function admiAct(a,id){
  const api=await supApi();if(!api||ADMI.busyId)return;
  const box=document.getElementById('admi-r-'+id);if(box)ADMI.dr[id]=box.value;
  ADMI.ask=null;
  const r=(ADMI.dr[id]||'').trim(),t=((ADMH.d&&ADMH.d.mail)||[]).find(x=>x.id===id),to=t?t.email:'the sender';
  if(a==='admi-del'){ADMI.ask=id;ADMI.act='';render();return;}
  if((a==='admi-reply'||a==='admi-answer')&&!r){ADMI.act='Write a reply first, or close the ticket without one.';render();const b=document.getElementById('admi-r-'+id);if(b)b.focus();return;}
  ADMI.busyId=id;render();
  try{
    if(a==='admi-reply'){await api.answer(id,r,true);delete ADMI.dr[id];ADMI.act=`Your reply was emailed to ${to}. The ticket stays open, waiting for their answer.`;}
    else if(a==='admi-answer'){await api.answer(id,r);delete ADMI.dr[id];ADMI.act=`Your reply was emailed to ${to}, and the ticket closed.`;}
    else if(a==='admi-close'){await api.answer(id,'');delete ADMI.dr[id];ADMI.act=t&&t.act?'The notice is marked as handled. It is under Recently closed.':'The ticket was closed without a reply. Nothing was emailed.';}
    else if(a==='admi-reopen'){await api.reopen(id);ADMI.act='The ticket is open again, under To answer.';}
    else if(a==='admi-del-yes'||a==='admi-block-yes'){const bl=a==='admi-block-yes'&&!(t&&t.act);await api.remove(id,bl);delete ADMI.dr[id];ADMI.act=bl?`The email was deleted, and later mail from ${to} will not be filed.`:'The email was deleted.';if(bl)ADMI.st=null;}
  }catch(e){ADMI.act='That did not work: '+((e&&e.message)||(e&&e.code)||'unknown error');}
  ADMI.busyId='';admhLoad();if(t&&t.act)actLoad(true);render();
}
async function admiAtt(id,eid){
  const api=await supApi();if(!api||!eid||ADMI.att[eid]==='busy')return;
  ADMI.att[eid]='busy';render();
  try{const r=await api.attachments(id,eid);ADMI.att[eid]=(r&&r.files)||[];setTimeout(()=>{delete ADMI.att[eid];},50*60000);}   // Resend's links last an hour
  catch(e){ADMI.att[eid]=((e&&e.message)||'The links could not be fetched.')+'.';}
  render();
}
async function admiUnblock(e){
  const api=await supApi();if(!api||!e)return;
  try{await api.unblock(e);ADMI.act=`${e} can write to support again.`;}catch(x){ADMI.act='That did not work: '+((x&&x.message)||'unknown error');}
  ADMI.st=null;render();
}
document.addEventListener('input',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('admi-in')&&t.dataset.id)ADMI.dr[t.dataset.id]=t.value;});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('admh-em')&&t.dataset.id)ADMH.em[t.dataset.id]=t.checked;});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||!(e.ctrlKey||e.metaKey))return;const t=e.target;
  if(t&&t.classList&&t.classList.contains('admi-in')&&t.dataset.id&&S.isOwner){e.preventDefault();admiAct('admi-reply',t.dataset.id);}
});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='admi-tab'){ADMI.tab=ADMI_BOXES.includes(el.dataset.v)?el.dataset.v:'all';render();return;}
  if(a==='admi-refresh'){ADMI.st=null;admhLoad();render();return;}
  if(a==='admi-ask-no'){ADMI.ask=null;render();return;}
  if(a==='admi-att'){if(S.isOwner)admiAtt(id,el.dataset.eid);return;}
  if(a==='admi-unblock'){if(S.isOwner)admiUnblock(el.dataset.e);return;}
  if(/^admi-(reply|answer|close|reopen|del|del-yes|block-yes)$/.test(a)){if(S.isOwner)admiAct(a,id);return;}
});

/*@lazy-end*/
/* ───────── the passport ─────────
   Every nation carries a passport: a cover, an identity page and twenty visa pages of ten entry stamps.
   Opening another nation's page stamps that nation's entry stamp into yours, up to 200 (a full book).
   The owner designs the cover (colour, material, foil, ornament, emblem, wording, layout), the pages
   (tint, security print, watermark, numerals) and the entry stamp other nations collect (shape, border,
   ink, device, wording). The richer choices unlock with the passport achievements and the Passport
   Office set in the museum, through UNLOCKS like the rest of Customise. An editor sets which page and
   place each stamp has, and titles the pages.
   Stored on the nation as n.pp = {c, g, s, ds, v:{<nation id>:[name, region, time, shape, border, ink,
   device, top text, bottom text]}, p:[20 × 10 ids or 0], l:[20 page titles]}; ds marks which parts were
   designed (1 cover, 2 pages, 4 stamp). A stamp keeps the other nation's design as it was when stamped,
   so a passport reads the same wherever it is opened. Computer nations carry the stamps of their
   region's other computer nations. Other regions cannot be visited, so a book fills with the stamps of
   the region a nation lives in, and of the regions it moved through. */
const PP_PAGES=20,PP_SLOTS=10,PP_MAX=PP_PAGES*PP_SLOTS,PP_SEQ=PP_PAGES+4;
Object.assign(UNLOCKS,{
  /* cover colours */
  'pc-burgundy':{k:'ppcol',n:'Burgundy',src:'free',v:'#6b1d2a'},'pc-navy':{k:'ppcol',n:'Navy',src:'free',v:'#1b2a4a'},'pc-green':{k:'ppcol',n:'Bottle green',src:'free',v:'#1f4d3a'},
  'pc-black':{k:'ppcol',n:'Black',src:'free',v:'#1c1c1e'},'pc-tan':{k:'ppcol',n:'Tan',src:'free',v:'#8a5a2b'},'pc-blue':{k:'ppcol',n:'Royal blue',src:'free',v:'#25478a'},
  'pc-crimson':{k:'ppcol',n:'Crimson',src:'ach',v:'#9b1b22'},'pc-purple':{k:'ppcol',n:'Tyrian purple',src:'ach',v:'#4b1c5e'},'pc-ivory':{k:'ppcol',n:'Ivory',src:'set',v:'#e3d8bd'},'pc-teal':{k:'ppcol',n:'Deep teal',src:'set',v:'#0f5557'},
  /* cover materials */
  'px-plain':{k:'pptex',n:'Smooth',src:'free'},'px-leather':{k:'pptex',n:'Leather grain',src:'free'},'px-linen':{k:'pptex',n:'Linen',src:'free'},
  'px-pebble':{k:'pptex',n:'Pebbled',src:'ach'},'px-marble':{k:'pptex',n:'Marble',src:'ach'},'px-velvet':{k:'pptex',n:'Velvet',src:'set'},
  /* foils */
  'pf-gold':{k:'ppfoil',n:'Gold',src:'free'},'pf-silver':{k:'ppfoil',n:'Silver',src:'free'},'pf-blind':{k:'ppfoil',n:'Blind embossed',src:'free'},
  'pf-copper':{k:'ppfoil',n:'Copper',src:'ach'},'pf-rose':{k:'ppfoil',n:'Rose gold',src:'ach'},'pf-holo':{k:'ppfoil',n:'Holographic',src:'ach'},
  /* cover ornaments */
  'po-none':{k:'pporn',n:'None',src:'free'},'po-rule':{k:'pporn',n:'Double rule',src:'free'},'po-corners':{k:'pporn',n:'Corners',src:'free'},
  'po-guilloche':{k:'pporn',n:'Guilloche band',src:'ach'},'po-greek':{k:'pporn',n:'Greek key',src:'ach'},'po-laurel':{k:'pporn',n:'Laurel garland',src:'ach'},'po-deco':{k:'pporn',n:'Art deco',src:'set'},
  /* cover emblems (the charges of the arms serve too) */
  'pe-arms':{k:'ppemb',n:'Coat of arms',src:'free'},'pe-flag':{k:'ppemb',n:'Flag',src:'free'},'pe-laurel':{k:'ppemb',n:'Initial in laurel',src:'free'},
  'pe-rosette':{k:'ppemb',n:'Guilloche rosette',src:'free'},'pe-temple':{k:'ppemb',n:'Temple front',src:'ach'},
  /* page tints */
  'pt-cream':{k:'pptint',n:'Cream',src:'free'},'pt-mint':{k:'pptint',n:'Mint',src:'free'},'pt-sky':{k:'pptint',n:'Sky',src:'free'},'pt-rose':{k:'pptint',n:'Rose',src:'free'},
  'pt-lilac':{k:'pptint',n:'Lilac',src:'ach'},'pt-sand':{k:'pptint',n:'Sand',src:'ach'},'pt-night':{k:'pptint',n:'Night',src:'set'},
  /* page security prints */
  'pg-guilloche':{k:'pppat',n:'Guilloche',src:'free'},'pg-waves':{k:'pppat',n:'Waves',src:'free'},'pg-grid':{k:'pppat',n:'Grid',src:'free'},
  'pg-map':{k:'pppat',n:'Contour map',src:'ach'},'pg-columns':{k:'pppat',n:'Colonnade',src:'ach'},'pg-rosette':{k:'pppat',n:'Rosette',src:'set'},'pg-stars':{k:'pppat',n:'Starfield',src:'set'},
  /* entry stamps: shapes, borders and inks */
  'ps-circle':{k:'ppshape',n:'Circle',src:'free'},'ps-oval':{k:'ppshape',n:'Oval',src:'free'},'ps-rect':{k:'ppshape',n:'Rectangle',src:'free'},'ps-ticket':{k:'ppshape',n:'Ticket',src:'free'},
  'ps-hex':{k:'ppshape',n:'Hexagon',src:'ach'},'ps-diamond':{k:'ppshape',n:'Diamond',src:'ach'},'ps-oct':{k:'ppshape',n:'Octagon',src:'set'},'ps-shield':{k:'ppshape',n:'Shield',src:'set'},
  /* five easy ones from bronze passport achievements, and three ornate ones from gold (see the Passport & travel achievements) */
  'ps-arch':{k:'ppshape',n:'Arch',src:'ach'},'ps-tag':{k:'ppshape',n:'Luggage tag',src:'ach'},'ps-banner':{k:'ppshape',n:'Banner',src:'ach'},'ps-scroll':{k:'ppshape',n:'Scroll',src:'ach'},'ps-scallop':{k:'ppshape',n:'Scalloped seal',src:'ach'},
  'ps-post':{k:'ppshape',n:'Postage stamp',src:'ach'},'ps-laurel':{k:'ppshape',n:'Laurel wreath',src:'ach'},'ps-wings':{k:'ppshape',n:'Wings',src:'ach'},
  'pb-single':{k:'ppbord',n:'Single line',src:'free'},'pb-double':{k:'ppbord',n:'Double line',src:'free'},'pb-dashed':{k:'ppbord',n:'Dashed',src:'free'},'pb-thick':{k:'ppbord',n:'Heavy',src:'free'},
  'pb-dots':{k:'ppbord',n:'Dotted',src:'ach'},'pb-twin':{k:'ppbord',n:'Twin line',src:'ach'},
  'pi-violet':{k:'ppink',n:'Violet',src:'free'},'pi-red':{k:'ppink',n:'Red',src:'free'},'pi-blue':{k:'ppink',n:'Blue',src:'free'},'pi-green':{k:'ppink',n:'Green',src:'free'},'pi-black':{k:'ppink',n:'Black',src:'free'},
  'pi-teal':{k:'ppink',n:'Teal',src:'ach'},'pi-orange':{k:'ppink',n:'Orange',src:'ach'},'pi-gold':{k:'ppink',n:'Gold',src:'ach'},'pi-brown':{k:'ppink',n:'Sepia',src:'set'},'pi-magenta':{k:'ppink',n:'Magenta',src:'set'}
});
const PP_CREDIT_EVERY=20,PP_CREDITS=PP_MAX/PP_CREDIT_EVERY;
const PP_KIND={col:'ppcol',tex:'pptex',foil:'ppfoil',orn:'pporn',tint:'pptint',pat:'pppat',uv:'ppuv',sh:'ppshape',bd:'ppbord',ink:'ppink',fn:'ppfont'};
/* what the pages show under the UV lamp (g.uv, kind ppuv): the Rosette (fibres, a rosette and the initial) for everyone; PP_UVART
   draws the others (the New Year gift's Fireworks), each given the nation, the page (1 the photo page, then the visa pages) and its random numbers */
UNLOCKS['pu-rosette']={k:'ppuv',n:'Rosette',src:'free'};
const PP_UVART=Object.create(null);
const PP_LAYS={classic:'Classic',low:'Emblem above',framed:'Cartouche'},PP_WM={emblem:'Emblem',initial:'Initial',none:'None'},PP_NUM={roman:'Roman',arabic:'Arabic'};
const PP_WORDS=['PASSPORT','PASSEPORT','PASAPORTE','REISEPASS','PASSAPORTO','PASPOORT','LAISSEZ-PASSER','DIPLOMATIC PASSPORT'];
const PP_T2=['ADMITTED','ENTRY','ARRIVAL','WELCOME','SALVE','BIENVENUE','VISITED','FRIEND OF THE STATE'];
const PP={tried:new Set(),tab:'book',dtab:'c',at:0,sel:null,info:null,ask:null,turn:0,from:null,uv:false,seenAt:0,just:null};
const PPV={id:null,at:0,info:null,opener:null,turn:0,from:null,uv:false};
function ppU(id,k){const u=czU(id);return !!u&&u.k===k;}
function ppIcon(id){return typeof id==='string'&&!!czU(id)&&(UNLOCKS[id].k==='charge'||UNLOCKS[id].k==='ppicon');}
function ppWm(id){return czHas(PP_WM,id)||ppU(id,'ppwm');}
function ppEmb(id){return typeof id==='string'&&!!czU(id)&&(UNLOCKS[id].k==='ppemb'||UNLOCKS[id].k==='charge'||UNLOCKS[id].k==='ppicon');}

Object.assign(BUILDINGS,{
  diplo:{n:'Diplomata',c:'soc',one:1,ugx:1,d:'A passport office. Unlocks the Diplomata passport designs: five typefaces, eight devices, five page prints and five watermarks. Immigration +3%, up to +6% with its upgrades. One per nation.',
    q:'Issues passports in eleven languages, stamps them in seven inks, and serves the queue complimentary tea.',cost:{timber:46,iron:25,goods:30},h:6,mig:0.03,icon:'diplo'}
});
DC_GLYPH.diplo={w:5.2,h:5.4,f:(q,x)=>{q.box('face',x,1.5,2.4,{win:1});q.box('face',x+3.7,1.5,2.4,{win:1});q.rect('back',x+1.4,-3.2,2.4,3.2);q.rect('back',x+1.25,-0.38,2.7,0.38,{ol:1});
  for(let i=0;i<3;i++)q.rect('face',x+1.55+i*0.8,-3.2,0.36,2.82,{ol:1});q.rect('face',x+1.3,-3.58,2.6,0.38,{ol:1});q.poly('roof',[[x+1.22,-3.58],[x+2.6,-4.4],[x+3.98,-3.58]],{ol:1});q.rect('flag',x+2.33,-4.12,0.54,0.38,{ol:1});dcFlag(q,x+2.6,-4.5,0);}};
/* whether a nation has a working Diplomata in one of its own cities */
function ppDiplomata(n){if(!n||n.npc)return false;const now=Date.now();try{return cityList(n).some(c=>(c.b||[]).some(b=>b&&b.k==='diplo'&&b.d<=now));}catch(e){return false;}}

/* ── the Diplomata: a passport office in one of your cities. Built, it unlocks five typefaces, eight devices for
   stamps and covers, five page prints and five watermarks (UNLOCKS src 'bld'), and makes the nation a little
   more attractive to migrants. ── */
Object.assign(UNLOCKS,{
  'pfn-cinzel':{k:'ppfont',n:'Roman capitals',src:'free',f:"Cinzel,Georgia,serif",ls:1,sz:1,uc:1},'pfn-plex':{k:'ppfont',n:'Ledger mono',src:'free',f:"'IBM Plex Mono',ui-monospace,monospace",ls:1,sz:1,uc:1},
  'pfn-garamond':{k:'ppfont',n:'Garamond',src:'bld',f:"'Cormorant Garamond',Georgia,serif",ls:1,sz:1.14,uc:1},'pfn-fraktur':{k:'ppfont',n:'Fraktur',src:'bld',f:"UnifrakturMaguntia,serif",ls:0,sz:1.08,uc:0},
  'pfn-script':{k:'ppfont',n:'Copperplate',src:'bld',f:"'Great Vibes',cursive",ls:0,sz:1.35,uc:0},'pfn-typewriter':{k:'ppfont',n:'Typewriter',src:'bld',f:"'Courier Prime',monospace",ls:1,sz:1,uc:1},
  'pfn-poster':{k:'ppfont',n:'Poster capitals',src:'bld',f:"'Bebas Neue',sans-serif",ls:1,sz:1.28,uc:1},
  'pk-globe':{k:'ppicon',n:'Globe',src:'bld'},'pk-compass':{k:'ppicon',n:'Compass rose',src:'bld'},'pk-dove':{k:'ppicon',n:'Dove',src:'bld'},'pk-quill':{k:'ppicon',n:'Quill',src:'bld'},
  'pk-scales':{k:'ppicon',n:'Scales',src:'bld'},'pk-wheel':{k:'ppicon',n:'Ship’s wheel',src:'bld'},'pk-plane':{k:'ppicon',n:'Aeroplane',src:'bld'},'pk-lyre':{k:'ppicon',n:'Lyre',src:'bld'},
  'pg-lattice':{k:'pppat',n:'Banknote lattice',src:'bld'},'pg-mosaic':{k:'pppat',n:'Roman mosaic',src:'bld'},'pg-sunburst':{k:'pppat',n:'Sunburst',src:'bld'},'pg-meridians':{k:'pppat',n:'Meridians',src:'bld'},'pg-weave':{k:'pppat',n:'Weave',src:'bld'},
  'pw-seal':{k:'ppwm',n:'Seal of state',src:'bld'},'pw-flag':{k:'ppwm',n:'Flag',src:'bld'},'pw-globe':{k:'ppwm',n:'Globe',src:'bld'},'pw-laurel':{k:'ppwm',n:'Laurel wreath',src:'bld'},'pw-compass':{k:'ppwm',n:'Compass rose',src:'bld'}
});
/* a typeface: its CSS family, whether it takes letter-spacing, how much larger it is set, and whether it is set in capitals
   (scripts and blackletter are set in their own case, without spacing) */
function ppFont(id,fb){const u=UNLOCKS[id];return u&&u.k==='ppfont'?u:UNLOCKS[fb];}
/* the Diplomata's devices, drawn in one colour in a 100 × 100 box */
function ppIconSVG(id,c){
  const S=(d,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w||6}" stroke-linecap="round" stroke-linejoin="round"/>`,F=d=>`<path d="${d}" fill="${c}"/>`;
  switch(id){
    case 'pk-globe':return `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="6"/>`+S('M50,12C30,30 30,70 50,88C70,70 70,30 50,12M12,50H88M18,31H82M18,69H82',4.5);
    case 'pk-compass':return F('M50,4L58,42L96,50L58,58L50,96L42,58L4,50L42,42Z')+F('M50,22L54,46L50,50L46,46ZM78,22L56,46L52,48ZM22,78L44,54L48,52Z')+`<circle cx="50" cy="50" r="30" fill="none" stroke="${c}" stroke-width="4"/>`;
    case 'pk-dove':return F('M20,62C30,40 46,36 58,40C64,30 74,26 84,30C78,32 74,36 74,42C80,50 76,62 64,68C52,74 36,74 24,70L8,76L16,64Z')+F('M44,40C40,26 46,14 58,10C56,22 58,32 64,36Z')+S('M84,34L94,32M70,70Q76,80 86,82M80,78L88,74M76,82L80,90',3.5);
    case 'pk-quill':return F('M80,6C56,10 36,30 28,58L24,72L36,64C60,56 80,34 88,10Z')+S('M86,10L22,82M22,82L14,94',4)+S('M40,48L56,46M34,60L48,58M48,36L64,32',2.5);
    case 'pk-scales':return S('M50,12V86M30,88H70M16,28H84',6)+`<circle cx="50" cy="12" r="5" fill="${c}"/>`+S('M16,28L6,58M16,28L26,58M84,28L74,58M84,28L94,58',3)+F('M4,58H28Q16,72 4,58ZM72,58H96Q84,72 72,58Z');
    case 'pk-wheel':{let sp='';for(let i=0;i<8;i++){const a=i*Math.PI/4,x1=50+12*Math.cos(a),y1=50+12*Math.sin(a),x2=50+46*Math.cos(a),y2=50+46*Math.sin(a);sp+=`M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}`;}
      return `<circle cx="50" cy="50" r="32" fill="none" stroke="${c}" stroke-width="6"/><circle cx="50" cy="50" r="10" fill="${c}"/>`+S(sp,5);}
    case 'pk-plane':return F('M50,4C54,4 56,10 56,18V38L94,58V66L56,56V78L68,86V92L50,88L32,92V86L44,78V56L6,66V58L44,38V18C44,10 46,4 50,4Z');
    case 'pk-lyre':return S('M28,16C14,36 20,62 34,74H66C80,62 86,36 72,16',6)+S('M24,26H76M40,30V72M50,30V72M60,30V72',3)+F('M30,74H70V86H30Z');
  }
  return '';
}
function ppDevice(id,c){return /^pk-/.test(id)?ppIconSVG(id,c):/^c-/.test(id)?czCharge(id.slice(2),c,'none',true):'';}
/* the Diplomata's page prints */
function ppPrintBld(g,ink){
  const S=d=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width=".55"/>`;let o='';
  switch(g){
    case 'pg-lattice':for(let y=-10;y<440;y+=24)for(let x=-10;x<320;x+=24)o+=`<circle cx="${x+(Math.round(y/24)%2?12:0)}" cy="${y}" r="17"/>`;return `<g fill="none" stroke="${ink}" stroke-width=".45">${o}</g>`;
    case 'pg-mosaic':{const r=rng(5);for(let y=0;y<420;y+=10)for(let x=0;x<300;x+=10)if(r()<.5)o+=`<rect x="${x+1}" y="${y+1}" width="8" height="8" rx="1"/>`;let k='';for(let x=10;x<290;x+=20)k+=`M${x},62V52H${x+14}V58H${x+6}`;
      return `<g fill="${ink}" opacity=".16">${o}</g>`+S(k)+`<g transform="matrix(1 0 0 -1 0 420)">${S(k)}</g>`;}
    case 'pg-sunburst':for(let i=0;i<=36;i++){const a=Math.PI+i*Math.PI/36;o+=`M150,430L${(150+520*Math.cos(a)).toFixed(1)},${(430+520*Math.sin(a)).toFixed(1)}`;}for(let r=60;r<520;r+=60)o+=`M${150-r},430A${r},${r} 0 0,1 ${150+r},430`;return S(o);
    case 'pg-meridians':for(let i=-6;i<=6;i++){const k=i/6;o+=`M150,10Q${(150+190*k).toFixed(1)},210 150,410`;}for(let y=30;y<420;y+=30)o+=`M0,${y}Q150,${y+(y-210)*.12} 300,${y}`;return S(o);
    case 'pg-weave':for(let i=-420;i<300;i+=12)o+=`M${i},0L${i+420},420M${i+420},0L${i},420`;return `<g opacity=".7">${S(o)}</g>`;
  }
  return '';
}
/* the Diplomata's watermarks */
function ppWmBld(w,n,ink){
  const G=inner=>`<g opacity=".13">${inner}</g>`;
  switch(w){
    case 'pw-seal':return G(`<circle cx="150" cy="215" r="74" fill="none" stroke="${ink}" stroke-width="3"/><circle cx="150" cy="215" r="60" fill="none" stroke="${ink}" stroke-width="1.5"/><text x="150" y="238" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="60" fill="${ink}">${esc(((c=>c==='SPQ'?c+String((n&&n.name)||'S').charAt(0).toUpperCase():c)(chamberOf(n||{}).seal)).slice(0,6))}</text>`);
    case 'pw-flag':return n?`<g opacity=".1"><svg x="40" y="140" width="220" height="146" viewBox="0 0 300 200" preserveAspectRatio="none">${flagSVG(n.flag).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg></g>`:'';
    case 'pw-globe':return G(`<g transform="translate(70,135) scale(1.6)">${ppIconSVG('pk-globe',ink)}</g>`);
    case 'pw-laurel':return G(`<g transform="translate(60,125) scale(1.8)">${ppEmblem('pe-laurel',n,ink,50,50,100)}</g>`);
    case 'pw-compass':return G(`<g transform="translate(70,135) scale(1.6)">${ppIconSVG('pk-compass',ink)}</g>`);
  }
  return '';
}
/* a word in its own case, for the typefaces not set in capitals */
const ppTitle=t=>String(t).toLowerCase().replace(/(^|[\s'’(-])([a-zà-ÿ])/g,(m,a,b)=>a+b.toUpperCase());

/* ── drawing: the passport. Covers and pages are 300 × 420; a stamp is 120 × 84. ── */
let ppSeq=0;
const PP_Q=v=>(+v).toFixed(1);
/* foil on the cover: [defs, paint] */
function ppFoil(f,id){
  const G=(stops,x2,y2)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2||1}" y2="${y2||1}">${stops.map((c,i)=>`<stop offset="${(i/(stops.length-1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  switch(f){
    case 'pf-silver':return [G(['#f7f9fb','#a9b2ba','#eef2f5','#8e979f','#e3e8ec']),`url(#${id})`];
    case 'pf-copper':return [G(['#f8cfb0','#b1633a','#f1b48b','#8f4a27','#e4a07a']),`url(#${id})`];
    case 'pf-rose':return [G(['#ffe1e7','#cf7f8b','#f8c3cc','#b1606d','#f2b3bd']),`url(#${id})`];
    case 'pf-holo':return [G(['#f5d6ff','#bfefff','#fff5b5','#ffc6dd','#c6ffd9','#d9d0ff'],1,.6),`url(#${id})`];
    case 'pf-obsidian':return [G(['#6a6a6a','#0b0b0b','#9a9a9a','#050505','#3a3a3a']),`url(#${id})`];
    case 'pf-blind':return ['','rgba(0,0,0,.3)'];
    default:return [G(['#fff1bd','#c99a2e','#f8df8f','#9d7219','#ecc86a']),`url(#${id})`];
  }
}
/* the cover's material: [defs, layers over the base colour] */
function ppTexture(x,id,col){
  const T=(freq,oct,alpha,seed)=>`<filter id="${id}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed||3}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${alpha} 0"/></filter>`;
  switch(x){
    case 'px-leather':return [T('.9',3,'.55'),`<rect width="300" height="420" filter="url(#${id}t)" opacity=".5"/>`];
    case 'px-pebble':return [T('.22',2,'.9',8),`<rect width="300" height="420" filter="url(#${id}t)" opacity=".42"/>`];
    case 'px-linen':return [`<pattern id="${id}l" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0,1H4M1,0V4" stroke="#000" stroke-opacity=".16" stroke-width=".8"/></pattern>`,`<rect width="300" height="420" fill="url(#${id}l)"/>`];
    case 'px-marble':return [`<filter id="${id}m" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".008 .03" numOctaves="4" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.6 1.25"/></filter>`,`<rect width="300" height="420" filter="url(#${id}m)" opacity=".38"/>`];
    case 'px-velvet':return [`<radialGradient id="${id}v" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>`+T('1.4',1,'.35',5),`<rect width="300" height="420" fill="url(#${id}v)"/><rect width="300" height="420" filter="url(#${id}t)" opacity=".35"/>`];
    case 'px-lacquer':return [`<linearGradient id="${id}q" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".22" stop-color="#fff" stop-opacity=".06"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient><linearGradient id="${id}w" x1="0" y1="0" x2="1" y2=".6"><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".3"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>`,`<rect width="300" height="420" fill="url(#${id}q)"/><rect width="300" height="420" fill="url(#${id}w)"/>`];
    default:return [`<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>`,`<rect width="300" height="420" fill="url(#${id}p)"/>`];
  }
}
/* a sine-wave band round a rectangle, the way banknotes and passports frame their pages */
function ppWaveFrame(x,y,w,h,amp,per,ph){
  let d='';const P=2*(w+h),n=Math.round(P/2);
  for(let i=0;i<=n;i++){let s=i*P/n,px,py,nx,ny;
    if(s<w){px=x+s;py=y;nx=0;ny=-1;}else if(s<w+h){px=x+w;py=y+s-w;nx=1;ny=0;}else if(s<2*w+h){px=x+w-(s-w-h);py=y+h;nx=0;ny=1;}else{px=x;py=y+h-(s-2*w-h);nx=-1;ny=0;}
    const o=amp*Math.sin(s/per*2*Math.PI+ph);d+=(i?'L':'M')+PP_Q(px+nx*o)+','+PP_Q(py+ny*o);}
  return d+'Z';
}
function ppOrnament(o,paint){
  const S=(d,w)=>`<path d="${d}" fill="none" stroke="${paint}" stroke-width="${w||1.2}"/>`;
  switch(o){
    case 'po-rule':return S('M14,14H286V406H14Z',1.6)+S('M19,19H281V401H19Z',.7);
    case 'po-corners':{const c='M14,48V14H48M22,40V22H40';return [0,1,2,3].map(i=>`<g transform="${['','matrix(-1 0 0 1 300 0)','matrix(1 0 0 -1 0 420)','matrix(-1 0 0 -1 300 420)'][i]}">${S(c,1.6)}</g>`).join('');}
    case 'po-guilloche':return S(ppWaveFrame(18,18,264,384,3.2,9,0),.6)+S(ppWaveFrame(18,18,264,384,3.2,9,Math.PI),.6)+S(ppWaveFrame(18,18,264,384,1.6,13,1),.5);
    case 'po-greek':{let d='';for(let x=20;x<276;x+=16)d+=`M${x},30V20H${x+12}V28H${x+5}V24`;return S(d,1.1)+`<g transform="matrix(1 0 0 -1 0 420)">${S(d,1.1)}</g>`+S('M16,16H284M16,34H284',.8)+`<g transform="matrix(1 0 0 -1 0 420)">${S('M16,16H284M16,34H284',.8)}</g>`;}
    case 'po-laurel':{const pts=[];for(let i=0;i<14;i++){const th=(98+i*12)*Math.PI/180;pts.push([150+128*Math.cos(th),236+150*Math.sin(th),Math.atan2(150*Math.cos(th),-128*Math.sin(th))*180/Math.PI]);}
      const l=`<g fill="${paint}">${laurelLeaves(pts,17,4.2,1)}</g>`;return l+`<g transform="matrix(-1 0 0 1 300 0)">${l}</g>`;}
    case 'po-deco':{const fan=(cx,cy,dir)=>{let s='';for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;s+=`M${cx},${cy}L${PP_Q(cx+24*Math.cos(a))},${PP_Q(cy+dir*24*Math.sin(a))}`;}return s;};
      return S('M12,12H288V408H12Z',1.4)+S('M20,20H280V400H20Z',.7)+S(fan(150,22,1)+fan(150,398,-1),.9)+S('M20,60H70M230,60H280M20,360H70M230,360H280',.9);}
  }
  return '';
}
/* emblems: the arms or flag in colour, or a device struck in the foil. sil draws the arms and the flag as a
   plain silhouette in paint, for the pressed shadow, the highlight and the glint's mask */
function ppEmblem(e,n,paint,cx,cy,sz,sil){
  const ini=esc(String((n&&n.name)||'E').trim().charAt(0).toUpperCase()||'E');
  const nest=inner=>`<g transform="translate(${PP_Q(cx-sz/2)},${PP_Q(cy-sz/2)}) scale(${(sz/100).toFixed(3)})">${inner}</g>`;
  if(e==='pe-flag'&&n){const x=PP_Q(cx-sz*.55),y=PP_Q(cy-sz*.37),w=PP_Q(sz*1.1),h=PP_Q(sz*.73);
    return sil?`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${paint}"/>`:`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 300 200" preserveAspectRatio="none">${flagSVG(n.flag).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${paint}" stroke-width="1.6"/>`;}
  if(e==='pe-arms'&&n){const a=cz(n).a||czDefaultArms(n,1),tr=`translate(${PP_Q(cx-sz*.45)},${PP_Q(cy-sz*.52)}) scale(${(sz*.9/106).toFixed(3)})`;
    return sil?`<g transform="${tr}"><path d="${czShieldPath(a.s)}" fill="${paint}"/></g>`:`<g transform="${tr}">${czArmsSVG(a,{}).replace(/^<svg[^>]*>/,'<svg viewBox="-3 -3 106 126" width="106" height="126">')}</g>`;}
  if(e==='pe-rosette'){let g='';for(let i=0;i<24;i++)g+=`<ellipse cx="50" cy="50" rx="46" ry="17" transform="rotate(${i*7.5} 50 50)"/>`;return nest(`<g fill="none" stroke="${paint}" stroke-width=".7">${g}<circle cx="50" cy="50" r="12"/></g>`);}
  if(e==='pe-temple')return nest(`<g fill="${paint}"><path d="M8,32L50,8L92,32Z"/><rect x="10" y="35" width="80" height="6"/>${[16,32,48,64,80].map(x=>`<rect x="${x-3.5}" y="44" width="7" height="38"/>`).join('')}<rect x="6" y="85" width="88" height="5"/><rect x="2" y="92" width="96" height="5"/></g>`);
  if(e==='pe-laurel'){const pts=[];for(let i=0;i<9;i++){const th=(100+i*19)*Math.PI/180;pts.push([50+40*Math.cos(th),50+40*Math.sin(th),Math.atan2(Math.cos(th),-Math.sin(th))*180/Math.PI]);}
    const l=`<g fill="${paint}">${laurelLeaves(pts,13,3.4,1)}</g>`;
    return nest(`${l}<g transform="matrix(-1 0 0 1 100 0)">${l}</g><text x="50" y="63" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="38" fill="${paint}">${ini}</text>`);}
  if(/^c-/.test(e))return nest(czCharge(e.slice(2),paint,sil?paint:'rgba(0,0,0,.28)',true));
  if(/^pk-/.test(e))return nest(ppIconSVG(e,paint));
  return nest(`<text x="50" y="66" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="52" fill="${paint}">${ini}</text>`);
}
/* the e-passport chip mark */
function ppChip(paint,cx,cy){return `<g fill="none" stroke="${paint}" stroke-width="1.5" transform="translate(${cx-14},${cy-9})"><rect x="0" y="0" width="28" height="18" rx="2"/><circle cx="14" cy="9" r="4.2"/><path d="M0,9H9.8M18.2,9H28"/></g>`;}
function ppNameLines(n){const pre=n&&n.pretitle?('The '+n.pretitle+' of').toUpperCase():'',nm=String((n&&n.name)||'').toUpperCase();return [pre,nm];}
/* a colour between two (#rrggbb) */
function ppMix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(String(h).slice(i,i+2),16)||0),A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
/* the two most colourful colours of a nation's flag, for the rainbow print of its pages */
function ppFlagCols(n){const c=[0,1,2].map(i=>safeColor(n&&n.flag&&n.flag.c&&n.flag.c[i],DEF_FLAG.c[i])),sat=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return Math.max(...v)-Math.min(...v);};return c.slice().sort((a,b)=>sat(b)-sat(a)).slice(0,2);}
/* a line of microtext: from arm's length a rule, close up the nation's name over and over */
function ppMicro(n,x,y,w,col){const t=(String((n&&n.name)||'').toUpperCase()+' · ').repeat(40).slice(0,Math.round(w/1.5));return `<text x="${x}" y="${y}" font-family="'IBM Plex Mono',monospace" font-size="2.4" fill="${col}" opacity=".75" textLength="${w}" lengthAdjust="spacingAndGlyphs">${esc(t)}</text>`;}
/* the passport number punched through every page (the last four figures, in a 3 × 5 dot face). Named ppNoPerf: ppPerf is
   the postage stamp's perforated outline below, and the later of two declarations of a name wins for every caller */
const PP_DIG=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
function ppNoPerf(no,x,y,dark){let o='';String(no).slice(-4).split('').forEach((d,k)=>{const b=PP_DIG[+d]||PP_DIG[0];for(let i=0;i<15;i++)if(b[i]==='1')o+=`<circle cx="${PP_Q(x-2.3+(i%3)*2.3)}" cy="${PP_Q(y+k*15+Math.floor(i/3)*2.3)}" r=".85"/>`;});
  return `<g fill="${dark?'rgba(0,0,0,.6)':'rgba(70,60,40,.42)'}" stroke="${dark?'rgba(255,255,255,.18)':'rgba(255,255,255,.7)'}" stroke-width=".3">${o}</g>`;}
/* engraved scenes, one to a page like the visa pages of real passports (120 × 60, line art) */
const PP_VIG=[
  'M10,58H110M16,52H104M22,52V24M38,52V24M54,52V24M70,52V24M86,52V24M100,52V24M14,24H106L60,6Z',
  'M52,56L56,18H64L68,56M54,40H66M54,30H66M56,18L60,10L64,18M60,10V6M40,14L52,16M80,14L68,16M10,56Q30,50 50,56T90,56T120,54M0,58H120',
  'M0,56L22,30L34,40L52,16L66,34L78,24L100,50L120,40M46,24L52,16L58,24M0,58H120M8,58Q14,52 20,58M96,58Q102,52 108,58',
  'M0,30H120M0,36H120M8,36Q24,58 40,36M40,36Q56,58 72,36M72,36Q88,58 104,36M104,36Q112,48 120,40M24,36V30M56,36V30M88,36V30M0,58Q30,54 60,58T120,58',
  'M54,58L58,26H66L70,58M62,26V22M62,22L40,4M62,22L84,40M62,22L44,42M62,22L80,4M0,58H120M20,58Q24,50 30,58M90,58Q96,48 104,58',
  'M20,44H100L90,54H30ZM60,44V8M60,10L84,40H60M60,14L40,40H60M0,58Q15,54 30,58T60,58T90,58T120,58',
  'M0,58H120M6,58V40H16V58M16,58V30H26V58M28,58V20H38V58M33,20V12M40,58V36H52V58M54,58V26H66V58M60,26V16M68,58V44H80V58M82,58V32H94V58M96,58V38H108V58M110,58V46H118V58',
  'M0,58Q30,44 60,52T120,50M60,52V36M60,40Q40,40 44,26Q42,12 58,12Q66,2 76,12Q90,14 86,28Q90,40 64,40',
  'M14,58V14H106V58M14,14V8H106V14M46,58V36Q60,18 74,36V58M24,58V20M96,58V20M30,30H40M80,30H90M0,58H120',
  'M0,20H120M0,26H120M6,58V26M30,58V26M54,58V26M78,58V26M102,58V26M6,40Q18,28 30,40M30,40Q42,28 54,40M54,40Q66,28 78,40M78,40Q90,28 102,40M102,40Q111,30 120,36M0,58H120'];
/* the cover: d is a cover design. Its lettering, ornament and emblem are pressed in (a shadow below, a
   highlight above), struck in foil, and a glint that follows the pointer runs over the foil */
function ppCoverSVG(n,d,o){
  o=o||{};const id='ppc'+(++ppSeq),col=(UNLOCKS[d.col]||{}).v||'#6b1d2a',[fd,paint]=ppFoil(d.foil,id+'f'),[td,tex]=ppTexture(d.tex,id,col),blind=d.foil==='pf-blind';
  const fo=ppFont(d.fn,'pfn-cinzel'),z=fo.sz||1,[pre0,nm0]=ppNameLines(n),pre=fo.uc?pre0:ppTitle(pre0),nm=fo.uc?nm0:ppTitle(nm0),fsN=Math.max(15,Math.min(34,250/(Math.max(4,nm.length)*.78))),fsP=Math.max(8,Math.min(13,250/(Math.max(6,pre.length)*.7))),word=fo.uc?d.word||'PASSPORT':ppTitle(d.word||'PASSPORT');
  let k=0;
  const B=(p,sil)=>{const T=(y,fs,t,ls)=>`<text x="150" y="${y}" text-anchor="middle" font-family="${fo.f}" font-weight="700" font-size="${PP_Q(fs*z)}" letter-spacing="${fo.ls?ls||1.5:0}" fill="${p}">${esc(t)}</text>`;let body='';
    if(d.lay==='low')body=ppEmblem(d.emb,n,p,150,150,118,sil)+(pre?T(262,fsP,pre,2.2):'')+T(298,fsN,nm)+T(352,15,word,5)+(d.chip?ppChip(p,150,382):'');
    else if(d.lay==='framed'){const pid=id+'a'+(++k);body=`<defs><path id="${pid}" d="M72,212A78,89 0 1,1 228,212"/></defs><ellipse cx="150" cy="212" rx="98" ry="108" fill="none" stroke="${p}" stroke-width="1.4"/><ellipse cx="150" cy="212" rx="92" ry="102" fill="none" stroke="${p}" stroke-width=".6"/>
<text font-family="${fo.f}" font-weight="700" font-size="${PP_Q(Math.min(14,fsN*.55)*z)}" letter-spacing="${fo.ls?2:0}" fill="${p}" text-anchor="middle"><textPath href="#${pid}" startOffset="50%">${esc(nm)}</textPath></text>`+ppEmblem(d.emb,n,p,150,222,104,sil)+(pre?T(68,fsP,pre,2.2):'')+T(362,15,word,5)+(d.chip?ppChip(p,150,392):'');}
    else body=(pre?T(64,fsP,pre,2.2):'')+T(64+(pre?fsN+8:fsN*.6),fsN,nm)+ppEmblem(d.emb,n,p,150,214,122,sil)+T(330,15,word,5)+(d.chip?ppChip(p,150,368):'');
    return ppOrnament(d.orn,p)+body;};
  const glint=d.foil==='pf-holo'?`<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#ffd1f5" stop-opacity=".7"/><stop offset=".5" stop-color="#c6f6ff" stop-opacity=".9"/><stop offset=".7" stop-color="#fff9c4" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    :`<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const hinge=`<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`;
  return `<svg class="pp-cover${o.cls?' '+o.cls:''}" viewBox="0 0 300 420" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}><defs>${fd}${td}${glint}${hinge}${blind?'':`<mask id="${id}k" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="420">${B('#fff',1)}</mask>`}</defs>
<rect width="300" height="420" rx="10" fill="${col}"/>${tex}<rect width="24" height="420" fill="url(#${id}h)"/><path d="M19,8V412" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/><path d="M20.5,8V412" stroke="rgba(255,255,255,.1)"/>
<g transform="translate(.5,1.3)" opacity=".7">${B('rgba(0,0,0,.55)',1)}</g><g transform="translate(-.4,-.8)" opacity="${blind?.8:.55}">${B('rgba(255,255,255,.3)',1)}</g>${B(paint)}
<rect x=".75" y=".75" width="298.5" height="418.5" rx="9.5" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/></svg>${blind?'':`<svg class="pp-gl" viewBox="0 0 300 420" aria-hidden="true"><g mask="url(#${id}k)"><rect class="pp-glint" x="0" y="0" width="150" height="420" fill="url(#${id}g)"/></g></svg>`}`;
}
/* the security print behind a page */
function ppPagePattern(g,ink){
  if(g==='pg-chart')return ppChartPrint(ink);
  if(UNLOCKS[g]&&UNLOCKS[g].src==='bld')return ppPrintBld(g,ink);
  const S=d=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width=".55"/>`;let o='';
  switch(g){
    case 'pg-waves':for(let y=10;y<420;y+=14){let d='M0,'+y;for(let x=0;x<=300;x+=6)d+=`L${x},${PP_Q(y+4*Math.sin(x/18+y/40))}`;o+=S(d);}return o;
    case 'pg-grid':for(let x=0;x<=300;x+=15)o+=S(`M${x},0V420`);for(let y=0;y<=420;y+=15)o+=S(`M0,${y}H300`);return `<g opacity=".7">${o}</g>`;
    case 'pg-rosette':for(let i=0;i<36;i++)o+=`<ellipse cx="150" cy="210" rx="150" ry="52" transform="rotate(${i*5} 150 210)"/>`;return `<g fill="none" stroke="${ink}" stroke-width=".5">${o}</g>`;
    case 'pg-map':{const r=rng(77);for(const [cx,cy,n0] of [[70,90,9],[230,300,11],[220,70,6]]){const ph=[r()*6,r()*6];for(let k=0;k<n0;k++){const R=12+k*13,pts=[];for(let i=0;i<60;i++){const a=i*Math.PI/30,rr=R*(1+.08*Math.sin(3*a+ph[0])+.05*Math.sin(5*a+ph[1]));pts.push(PP_Q(cx+rr*Math.cos(a))+','+PP_Q(cy+rr*Math.sin(a)*.8));}o+=S('M'+pts.join('L')+'Z');}}return o;}
    case 'pg-columns':for(let x=24;x<300;x+=63)o+=`<g fill="none" stroke="${ink}" stroke-width=".6"><rect x="${x-11}" y="30" width="22" height="7"/><rect x="${x-11}" y="383" width="22" height="7"/>${[-6,-2,2,6].map(dx=>`<path d="M${x+dx},38V382"/>`).join('')}</g>`;return o+S('M0,20H300M0,400H300');
    case 'pg-stars':{const r=rng(31);for(let i=0;i<70;i++){const x=r()*300,y=r()*420,s=1.5+r()*3.5;o+=`<path d="${czStarPts(x,y,5,s,s*.42)}" fill="${ink}" stroke="none"/>`;}return o;}
    default:for(let i=0;i<30;i++){let d='';for(let x=0;x<=300;x+=5){const y=210+(160-i*5)*Math.sin(x/47+i*.21)*Math.cos(x/91);d+=(x?'L':'M')+x+','+PP_Q(y);}o+=S(d);}return `<g opacity=".8">${o}</g>`;
  }
}
const PP_TINT={'pt-cream':['#f6f0df','#c9b98a'],'pt-mint':['#e6f2ea','#94bfa3'],'pt-sky':['#e5eef7','#93afd0'],'pt-rose':['#f8e8ea','#d29aa3'],'pt-lilac':['#efe7f6','#ab93c9'],'pt-sand':['#f3e6d3','#c9a274'],'pt-night':['#1d2433','#55617d']};
/* where the ten stamps of a page sit: two columns of five, nudged and turned a little, the same way every time */
function ppSlots(seed){const r=rng(seed),o=[];for(let i=0;i<PP_SLOTS;i++){const c=i%2,rw=Math.floor(i/2);o.push({x:22+c*134+(r()-.5)*12,y:52+rw*68+(r()-.5)*8,a:(r()-.5)*24});}return o;}
/* a visa page: k is 0–19, ids the ten slots (nation ids or 0), v the collection. Rainbow print in the
   nation's own colours, microtext rules, an engraved scene, the perforated number, and the stamps */
function ppPageSVG(n,d,k,ids,v,o){
  o=o||{};const g=d.g,[bg,ink]=PP_TINT[g.tint]||PP_TINT['pt-cream'],dark=g.tint==='pt-night',txt=dark?'#d6dbea':'#4d4a40';
  const num=g.num==='arabic'?String(k+1):roman(k+1),seed=hash(String((n&&(n.id||n.name))||'')+':pp:'+k),sl=ppSlots(seed),label=d.l&&d.l[k]?d.l[k]:'';
  const ini=esc(String((n&&n.name)||'E').trim().charAt(0).toUpperCase()||'E'),id='ppg'+(++ppSeq),[f1,f2]=ppFlagCols(n),m=dark?.2:.12;
  const rb=[bg,ppMix(bg,f1,m),bg,ppMix(bg,f2,m),bg];
  const wm=/^pw-/.test(g.wm)?ppWmBld(g.wm,n,ink):g.wm==='none'?'':g.wm==='initial'?`<text x="150" y="268" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="190" fill="${ink}" opacity=".13">${ini}</text>`:`<g opacity=".12">${ppEmblem(d.c.emb==='pe-flag'||d.c.emb==='pe-arms'?'pe-laurel':d.c.emb,n,ink,150,215,170)}</g>`;
  const act=o.edit?'pp-slot':'pp-st',ctx=o.ctx?` data-ctx="${o.ctx}"`:'';
  let st='';(ids||[]).forEach((sid,i)=>{if(!sid||!v[sid])return;const s=sl[i],on=o.sel&&o.sel.k===k&&o.sel.i===i,fr=o.fresh&&v[sid][2]>o.fresh;
    st+=`<g class="pp-st${on?' on':''}${fr?' fresh':''}" data-act="${act}"${ctx} data-id="${esc(sid)}" data-k="${k}" data-i="${i}" transform="translate(${PP_Q(s.x)},${PP_Q(s.y)}) rotate(${PP_Q(s.a)} 61 33)"${o.tab?' tabindex="0" role="button"':''} aria-label="${esc(v[sid][0])}${o.edit?`, place ${i+1}`:''}">${ppStampBody(ppSnap(v[sid]),v[sid][2],'pps'+(++ppSeq),dark)}</g>`;});
  const slots=o.edit?sl.map((s,i)=>(ids&&ids[i]&&v[ids[i]])?'':`<rect class="pp-slot${o.sel&&o.sel.k===k&&o.sel.i===i?' on':''}" data-act="pp-slot" data-k="${k}" data-i="${i}" tabindex="0" role="button" aria-label="Empty place ${i+1} on page ${k+1}" x="${PP_Q(s.x-2)}" y="${PP_Q(s.y-2)}" width="126" height="70" rx="6" transform="rotate(${PP_Q(s.a)} ${PP_Q(s.x+61)} ${PP_Q(s.y+33)})"/>`).join(''):'';
  return `<svg class="pp-page${dark?' dark':''}${o.cls?' '+o.cls:''}" viewBox="0 0 300 420" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}><defs><linearGradient id="${id}r" x1="0" y1="0" x2=".3" y2="1">${rb.map((c,i)=>`<stop offset="${i/4}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
<rect width="300" height="420" fill="url(#${id}r)"/><g opacity=".55">${ppPagePattern(g.pat,ink)}</g><g transform="translate(90,322)" fill="none" stroke="${ink}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity="${dark?.5:.38}"><path d="${PP_VIG[k%PP_VIG.length]}"/></g>${wm}${ppNoPerf(ppNo(n),k%2?12:288,150,dark)}
<text x="150" y="30" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="600" font-size="9.5" letter-spacing="3" fill="${txt}">${label?esc(label.toUpperCase()):'VISAS · ENTRIES'}</text>${ppMicro(n,30,39,240,txt)}${ppMicro(n,30,396,240,txt)}
${slots}${st}<text x="150" y="411" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="600" font-size="11" fill="${txt}">${num}</text></svg>`;
}
/* a collected stamp: v entry [name, region, time, shape, border, ink, icon, top text, bottom text] */
function ppSnap(e){return {sh:e[3],bd:e[4],ink:e[5],ic:e[6],t1:e[7],t2:e[8],nm:e[0],fn:e[9]||''};}
const PP_INK={'pi-violet':'#5b2a86','pi-red':'#b0262b','pi-blue':'#1f4fa0','pi-green':'#1f6b3a','pi-black':'#262626','pi-teal':'#0f6c6a','pi-orange':'#c2571a','pi-brown':'#6b4423','pi-magenta':'#a3176f','pi-gold':'#a7801f'};
function ppStampDate(t){try{return new Date(t).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase();}catch(e){return '';}}
/* the drawn parts of the later stamp shapes: a seal's scalloped edge (n half-round bumps on a circle of radius R),
   a postage stamp's perforated edge (half-round bites about every g units), and the laurel and the wings that
   flank a round seal (left side drawn, right side mirrored about cx) */
function ppScallop(cx,cy,R,n){const b=PP_Q(R*Math.sin(Math.PI/n)+.05),P=i=>`${PP_Q(cx+R*Math.cos(i/n*2*Math.PI))},${PP_Q(cy+R*Math.sin(i/n*2*Math.PI))}`;
  let d='M'+P(0);for(let i=1;i<=n;i++)d+=`A${b},${b} 0 0,1 ${P(i)}`;return d+'Z';}
function ppPerf(x0,y0,x1,y1,g,r){
  const nx=Math.max(1,Math.round((x1-x0)/g)),ny=Math.max(1,Math.round((y1-y0)/g)),sx=(x1-x0)/nx,sy=(y1-y0)/ny,A=`A${r},${r} 0 0,0 `;let d=`M${x0},${y0}`;
  for(let i=0;i<nx;i++){const c=x0+sx*(i+.5);d+=`H${PP_Q(c-r)}${A}${PP_Q(c+r)},${y0}`;}d+=`H${x1}`;
  for(let i=0;i<ny;i++){const c=y0+sy*(i+.5);d+=`V${PP_Q(c-r)}${A}${x1},${PP_Q(c+r)}`;}d+=`V${y1}`;
  for(let i=nx-1;i>=0;i--){const c=x0+sx*(i+.5);d+=`H${PP_Q(c+r)}${A}${PP_Q(c-r)},${y1}`;}d+=`H${x0}`;
  for(let i=ny-1;i>=0;i--){const c=y0+sy*(i+.5);d+=`V${PP_Q(c+r)}${A}${x0},${PP_Q(c-r)}`;}return d+'Z';}
function ppLaurel(cx,cy){
  const D=Math.PI/180,E=t=>[cx+40*Math.cos(t*D),cy+30*Math.sin(t*D)],M=(x,m)=>PP_Q(m?2*cx-x:x);let o='';
  for(const m of [0,1]){const [a,b]=[E(100),E(236)];o+=`<path d="M${M(a[0],m)},${PP_Q(a[1])}A40,30 0 0,${m?0:1} ${M(b[0],m)},${PP_Q(b[1])}" fill="none" stroke-width="1"/>`;
    const leaf=(x,y,d)=>{const lx=x+3.6*Math.cos(d*D),ly=y+3.6*Math.sin(d*D),ra=m?180-d:d;return `<ellipse cx="${M(lx,m)}" cy="${PP_Q(ly)}" rx="4" ry="1.55" transform="rotate(${PP_Q(ra)} ${M(lx,m)} ${PP_Q(ly)})" stroke="none"/>`;};
    for(let k=0;k<7;k++){const t=112+k*19,[x,y]=E(t),d=Math.atan2(30*Math.cos(t*D),-40*Math.sin(t*D))/D;o+=leaf(x,y,d-38)+leaf(x,y,d+38);}
    const [x,y]=E(236),d=Math.atan2(30*Math.cos(236*D),-40*Math.sin(236*D))/D;o+=leaf(x,y,d);}
  const [l]=E(100);return o+`<path d="M${PP_Q(l)},${PP_Q(cy+29.5)}Q${cx},${cy+35} ${M(l,1)},${PP_Q(cy+29.5)}" fill="none" stroke-width="1.2"/>`;}
/* round the Midnight watch: the hours from one to eleven (the crown stands at twelve), its bow, and sparks either side */
function ppMidnightRim(cx,cy){let d='';
  for(let h=1;h<12;h++){const a=h*Math.PI/6-Math.PI/2;d+=`M${PP_Q(cx+28.9*Math.cos(a))},${PP_Q(cy+28.9*Math.sin(a))}L${PP_Q(cx+30.9*Math.cos(a))},${PP_Q(cy+30.9*Math.sin(a))}`;}
  const sp=(x,y,s)=>`M${x},${PP_Q(y-s)}L${PP_Q(x+s*.3)},${PP_Q(y-s*.3)}L${PP_Q(x+s)},${y}L${PP_Q(x+s*.3)},${PP_Q(y+s*.3)}L${x},${PP_Q(y+s)}L${PP_Q(x-s*.3)},${PP_Q(y+s*.3)}L${PP_Q(x-s)},${y}L${PP_Q(x-s*.3)},${PP_Q(y-s*.3)}Z`;
  return `<path d="${d}" fill="none" stroke-width="1.1" stroke-linecap="round"/><path d="M58.8,2.4A2.2,2.2 0 0 1 63.2,2.4" fill="none" stroke-width=".9"/><path d="${sp(22,12,4.2)+sp(100,12,4.2)+sp(15,22,2.2)+sp(107,22,2.2)}" stroke="none"/>`;}
function ppWings(cx,cy){
  /* five feathers a side, each a root on the seal's rim and a tip swept up and out */
  const F=[[-11,-5,3,13],[-5,1,7,22],[1,7,12,31],[7,12,18,39],[12,16,25,46]];let o='';
  for(const m of [0,1])for(const [a,b,tx,ty] of F){const X=x=>PP_Q(m?2*cx-x:x),rx=y=>cx-Math.sqrt(Math.max(0,28*28-y*y))+1.5;
    o+=`<path d="M${X(rx(a))},${PP_Q(cy+a)}Q${X((rx(a)+tx)/2)},${PP_Q(cy+a-6+(tx-3)/5)} ${X(tx)},${PP_Q(ty)}Q${X((rx(b)+tx)/2+3)},${PP_Q((cy+b+ty)/2+1)} ${X(rx(b))},${PP_Q(cy+b)}" fill="none" stroke-width="1.05" stroke-linejoin="round"/>`;}
  return o;}
/* a stamp's drawing on a page (122 × 66 box); t is when it was stamped. Ink bleeds a little, pressure is
   uneven, and now and then the clerk struck twice; the same stamp always looks the same */
function ppStampBody(s,t,id,dark){
  const ink=(dark&&s.ink==='pi-black')?'#e6e6e6':PP_INK[s.ink]||PP_INK['pi-violet'],cx=61,cy=33;
  const r=rng(hash(String(s.nm||s.t1||'')+':'+Math.floor((t||0)/DAY))),ang=Math.floor(r()*360),lo=.38+r()*.3,ghost=r()<.16,gx=PP_Q((r()-.5)*3.4),gy=PP_Q((r()-.5)*2.4);
  let outline='',inner='',arc=false,ar=22,extra='';
  switch(s.sh){
    case 'ps-oval':outline=czEll(cx,cy,56,31,0);inner=czEll(cx,cy,49,24.5,0);arc=true;break;
    case 'ps-rect':outline='M5,3H117V63H5Z';inner='M10,8H112V58H10Z';break;
    case 'ps-ticket':{const c=(x0,y0,x1,y1)=>`M${x0+7},${y0}H${x1-7}A7,7 0 0,0 ${x1},${y0+7}V${y1-7}A7,7 0 0,0 ${x1-7},${y1}H${x0+7}A7,7 0 0,0 ${x0},${y1-7}V${y0+7}A7,7 0 0,0 ${x0+7},${y0}Z`;outline=c(4,3,118,63);inner=c(10,8,112,58);break;}
    case 'ps-hex':outline='M20,3H102L119,33L102,63H20L3,33Z';inner='M24,9H98L112,33L98,57H24L10,33Z';break;
    case 'ps-oct':outline='M22,3H100L118,18V48L100,63H22L4,48V18Z';inner='M25,9H97L112,21V45L97,57H25L10,45V21Z';break;
    case 'ps-shield':outline='M18,3H104V30Q104,54 61,64Q18,54 18,30Z';inner='M24,9H98V30Q98,49 61,58Q24,49 24,30Z';break;
    case 'ps-diamond':outline='M61,1L119,33L61,65L3,33Z';inner='M61,9L106,33L61,57L16,33Z';break;
    case 'ps-star':outline=czStarPts(cx,cy,14,32.5,27,-90);inner=czCirc(cx,cy,24);arc=true;break;
    case 'ps-temple':outline='M3,24L61,3L119,24V29H112V56H119V63H3V56H10V29H3Z';inner='M16,28L61,11L106,28V53H16Z';break;
    case 'ps-arch':outline='M8,63V30A53,27 0 0,1 114,30V63Z';inner='M14,58V31A47,22 0 0,1 108,31V58Z';break;
    case 'ps-tag':outline='M5,3H100L118,21V45L100,63H5Z';inner='M10,8H98L112,23V43L98,58H10Z';
      extra='<circle cx="106" cy="33" r="3.4" fill="none" stroke-width="1.3"/><path d="M106,29.6C108,20 112,12 120,4" fill="none" stroke-width=".9"/>';break;
    case 'ps-banner':outline='M3,3H119L110,33L119,63H3L12,33Z';inner='M9,8H112L105,33L112,58H9L16,33Z';break;
    case 'ps-scroll':outline='M11,7H111M11,59H111M7,4H11V62H7A4,4 0 0,1 3,58V8A4,4 0 0,1 7,4ZM111,4H115A4,4 0 0,1 119,8V58A4,4 0 0,1 115,62H111Z';inner='M16,12H106V54H16Z';
      extra='<path d="M3,11H11M3,55H11M111,11H119M111,55H119" fill="none" stroke-width=".8"/>';break;
    case 'ps-scallop':outline=ppScallop(cx,cy,29,24);inner=czCirc(cx,cy,25.5);arc=true;ar=21.5;break;
    case 'ps-post':outline=ppPerf(5,5,117,61,7,2.2);inner='M8.6,8.6H113.4V57.4H8.6Z';extra='<path d="M12,11H110V56H12Z" fill="none" stroke-width=".9"/>';break;
    case 'ps-laurel':outline=czCirc(cx,cy,28);inner=czCirc(cx,cy,25);arc=true;ar=20;extra=ppLaurel(cx,cy);break;
    case 'ps-wings':outline=czCirc(cx,cy,28);inner=czCirc(cx,cy,25);arc=true;ar=20;extra=ppWings(cx,cy);break;
    /* the Winter Pack's: a snow globe on its stand, snow falling inside the glass */
    case 'ps-snowglobe':outline=czCirc(cx,cy-1,28)+'M44,57L40,65H82L78,57';inner=czCirc(cx,cy-1,24.5);arc=true;ar=20;extra='<path d="M40,61H82" fill="none" stroke-width=".9"/><g stroke="none"><circle cx="46" cy="18" r=".9"/><circle cx="76" cy="16" r=".9"/><circle cx="41" cy="30" r=".8"/><circle cx="81" cy="29" r=".8"/></g>';break;
    /* the Spartan Pack's: the hoplon, its bronze rim and the bosses round it */
    case 'ps-hoplon':outline=czCirc(cx,cy,30);inner=czCirc(cx,cy,23.6);arc=true;ar=19;extra='<g fill="none"><circle cx="61" cy="33" r="26.6" stroke-width=".9"/><circle cx="61" cy="33" r="21" stroke-width=".7"/></g><g stroke="none">'+[0,45,90,135,180,225,270,315].map(a=>{const r=a*Math.PI/180;return '<circle cx="'+(61+24.3*Math.cos(r)).toFixed(1)+'" cy="'+(33+24.3*Math.sin(r)).toFixed(1)+'" r="1.1"/>';}).join('')+'</g>';break;
    /* the Saga Pack's: a longship under sail, the nation's name and the date on her sail, ADMITTED along the hull */
    case 'ps-longship':outline='M4,30C7,45 17,55 34,58.5C50,61.5 72,61.5 88,58.5C105,55 115,45 118,30C112,38 106,43 92,45.5C74,48.5 48,48.5 30,45.5C16,43 10,38 4,30Z';inner='M37.4,8.2C40.8,18 40.8,30 36,39.6Q61,43 86,39.6C81.2,30 81.2,18 84.6,8.2Q61,5 37.4,8.2Z';
      extra='<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M34,5C38,17 38,31 32,42.5Q61,46.5 90,42.5C84,31 84,17 88,5Q61,1.5 34,5Z" stroke-width="1.5"/><path d="M4,30C0,22 1,12 8,9C13,7.5 16,12 12.5,14.5C10,16 8.5,13.5 10,12.5M118,30C121,24 119,16 113,14C110,9 115,5 119.5,6.5C124,8.5 123.5,14 118,14.5M61,-3V4M33,3.5Q61,-.5 89,3.5" stroke-width="2"/><path d="M2,65.5q5,-3 10,0t10,0t10,0t10,0t10,0t10,0t10,0t10,0t10,0t10,0t10,0" stroke-width="1.1"/><path d="M42,20.5H80M42,33.5H80" stroke-width=".7"/></g><g stroke="none"><circle cx="115.5" cy="9.8" r=".9"/><path d="M61,-4.5q6,-2 9,0t8,-.5l-3,3 3,2.5q-5,1 -8,-.5t-9,.5z"/></g>';break;
    /* the Retro Pack's: a cassette, the nation's name and the date on its label, ADMITTED on the foot below the reels */
    case 'ps-cassette':outline='M8,1h106a6,6 0 0 1 6,6v64a6,6 0 0 1 -6,6h-106a6,6 0 0 1 -6,-6v-64a6,6 0 0 1 6,-6Z';inner='M9.6,4.6h102.8a4,4 0 0 1 4,4v60.8a4,4 0 0 1 -4,4h-102.8a4,4 0 0 1 -4,-4v-60.8a4,4 0 0 1 4,-4Z';
      extra='<g fill="none" stroke-linejoin="round"><path d="M23,77L28,62.5H94L99,77" stroke-width="1.8"/><path d="M13,7h96a4,4 0 0 1 4,4v42.5a4,4 0 0 1 -4,4h-96a4,4 0 0 1 -4,-4v-42.5a4,4 0 0 1 4,-4ZM38,31.5h46a11,11 0 0 1 11,11v0a11,11 0 0 1 -11,11h-46a11,11 0 0 1 -11,-11v0a11,11 0 0 1 11,-11Z" stroke-width="1.4"/><path d="M31.1,42.5a7.4,7.4 0 1 0 14.8,0a7.4,7.4 0 1 0 -14.8,0M76.1,42.5a7.4,7.4 0 1 0 14.8,0a7.4,7.4 0 1 0 -14.8,0" stroke-width="1.7"/><path d="M45.1,42.5L42.8,42.5M41.8,48.22L40.65,46.22M35.2,48.22L36.35,46.22M31.9,42.5L34.2,42.5M35.2,36.78L36.35,38.78M41.8,36.78L40.65,38.78M90.1,42.5L87.8,42.5M86.8,48.22L85.65,46.22M80.2,48.22L81.35,46.22M76.9,42.5L79.2,42.5M80.2,36.78L81.35,38.78M86.8,36.78L85.65,38.78" stroke-width="2.1" stroke-linecap="round"/><path d="M14,27.5H108" stroke-width=".8"/><path d="M47.5,36h27a1.5,1.5 0 0 1 1.5,1.5v10a1.5,1.5 0 0 1 -1.5,1.5h-27a1.5,1.5 0 0 1 -1.5,-1.5v-10a1.5,1.5 0 0 1 1.5,-1.5ZM36,70.5a2,2 0 1 0 4,0a2,2 0 1 0 -4,0M82,70.5a2,2 0 1 0 4,0a2,2 0 1 0 -4,0" stroke-width="1.1"/></g><path d="M47,37H56Q61,42.5 56,48H47ZM4.9,5a1.1,1.1 0 1 0 2.2,0a1.1,1.1 0 1 0 -2.2,0M114.9,5a1.1,1.1 0 1 0 2.2,0a1.1,1.1 0 1 0 -2.2,0M4.9,73a1.1,1.1 0 1 0 2.2,0a1.1,1.1 0 1 0 -2.2,0M114.9,73a1.1,1.1 0 1 0 2.2,0a1.1,1.1 0 1 0 -2.2,0" stroke="none"/>';break;
    /* the Medieval Pack's: a gate between two towers, the toll paid over it, the date on the board across its way in */
    case 'ps-tollgate':outline='M6.9,64.8V11.3H4V1.6H10.7V5.7H15.4V1.6H23V5.7H27.8V1.6H34.4V11.3H31.6V64.8ZM115.1,64.8V11.3H118V1.6H111.3V5.7H106.6V1.6H99V5.7H94.2V1.6H87.6V11.3H90.4V64.8Z';inner='M9.8,62V13.2H28.7V62ZM112.2,62V13.2H93.3V62Z';
      extra='<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M31.6,19.4H90.4M31.6,19.4V14.6H38.2V17.8M44.9,17.8V14.6H52.4V17.8M58.1,17.8V14.6H63.9V17.8M69.6,17.8V14.6H77.1V17.8M83.8,17.8V14.6H90.4V19.4" stroke-width="1.5"/><path d="M38.2,64.8V59.5M38.2,47V45.3C38.2,30.8 83.8,30.8 83.8,45.3V47M83.8,59.5V64.8" stroke-width="1.8"/><path d="M35.4,47H86.7V59.5H35.4ZM15.4,35V41.5a2.9,2.9 0 0 0 5.7,0V35a2.9,2.9 0 0 0 -5.7,0ZM100.9,35V41.5a2.9,2.9 0 0 0 5.7,0V35a2.9,2.9 0 0 0 -5.7,0ZM43.9,59.5V64.8M51.5,59.5V64.8M61,59.5V64.8M70.5,59.5V64.8M78.1,59.5V64.8M43.9,47V39.4M78.1,47V39.4M38.7,43.4H52M70,43.4H83.3" stroke-width="1.2"/><path d="M12.6,19.4H18M21.4,24.6H26.2M11.6,51.6H16.4M96,24.6H100.8M104.2,19.4H109.6M105.8,53H110.6" stroke-width="1"/></g>';break;
    /* the Stained Glass Pack's: three lights over one sill, the day in the tall one (2026-12-30-stained-glass.js) */
    case 'ps-windowseat':outline=vtSeatEdge();inner='';break;
    /* the State Banquet Pack's: a fried egg. The white is the edge, the yolk has the day */
    case 'ps-friedegg':outline='M32.9,14.3C40.1,4.9 51.6,10 61,5.6C73.2,0.6 83.3,5.6 87.6,14.3C92,20.8 100.6,21.5 101.3,32.3C102,43.1 93.4,46 89.8,52.4C84.8,61.8 73.2,58.9 65.3,60.4C54.5,63.2 44.4,64.7 36.5,57.5C30.8,52.4 21.4,51.7 20.7,40.2C20,30.1 27.2,22.9 32.9,14.3Z';inner='';extra='<path d="M31.5,40.9L32.9,41.6M36.5,48.8L37.6,49.9M85.5,46.7L86.9,46M89.8,35.9L91.6,36.2M80.4,51.7L81.2,52.8M34.4,30.8L35.8,31.2" fill="none" stroke-width="1.3" stroke-linecap="round"/>';break;
    /* the Floating World Pack's: a paper umbrella from above, its rim in twenty panels, the name and the date on the paper between */
    case 'ps-umbrella':outline='M56.1,2.2L65.9,2.2L75.2,5.2L83.1,10.9L88.8,18.8L91.8,28.1L91.8,37.9L88.8,47.2L83.1,55.1L75.2,60.8L65.9,63.8L56.1,63.8L46.8,60.8L38.9,55.1L33.2,47.2L30.2,37.9L30.2,28.1L33.2,18.8L38.9,10.9L46.8,5.2Z';inner='M57.3,9.7L64.7,9.7L71.7,12L77.7,16.3L82,22.3L84.3,29.3L84.3,36.7L82,43.7L77.7,49.7L71.7,54L64.7,56.3L57.3,56.3L50.3,54L44.3,49.7L40,43.7L37.7,36.7L37.7,29.3L40,22.3L44.3,16.3L50.3,12Z';
      extra='<g stroke="none"><path d="M56.5,2.1L65.5,2.1L64.6,8.2L57.4,8.2ZM66.2,2.2L74.9,5L72.1,10.5L65.3,8.3ZM75.5,5.4L82.8,10.7L78.5,15L72.7,10.8ZM83.3,11.2L88.6,18.5L83.2,21.3L79,15.5ZM89,19.1L91.8,27.8L85.7,28.7L83.5,21.9ZM91.9,28.5L91.9,37.5L85.8,36.6L85.8,29.4ZM91.8,38.2L89,46.9L83.5,44.1L85.7,37.3ZM88.6,47.5L83.3,54.8L79,50.5L83.2,44.7ZM82.8,55.3L75.5,60.6L72.7,55.2L78.5,51ZM74.9,61L66.2,63.8L65.3,57.7L72.1,55.5ZM65.5,63.9L56.5,63.9L57.4,57.8L64.6,57.8ZM55.8,63.8L47.1,61L49.9,55.5L56.7,57.7ZM46.5,60.6L39.2,55.3L43.5,51L49.3,55.2ZM38.7,54.8L33.4,47.5L38.8,44.7L43,50.5ZM33,46.9L30.2,38.2L36.3,37.3L38.5,44.1ZM30.1,37.5L30.1,28.5L36.2,29.4L36.2,36.6ZM30.2,27.8L33,19.1L38.5,21.9L36.3,28.7ZM33.4,18.5L38.7,11.2L43,15.5L38.8,21.3ZM39.2,10.7L46.5,5.4L49.3,10.8L43.5,15ZM47.1,5L55.8,2.2L56.7,8.3L49.9,10.5Z"/><path d="M58.9,18.1L63.1,18.1L61.4,28.5L60.6,28.5ZM63.7,18.2L67.6,19.4L62.8,28.9L62,28.6ZM68.1,19.7L71.4,22.1L64,29.6L63.3,29.1ZM71.9,22.6L74.3,25.9L64.9,30.7L64.4,30ZM74.6,26.4L75.8,30.3L65.4,32L65.1,31.2ZM75.9,30.9L75.9,35.1L65.5,33.4L65.5,32.6ZM75.8,35.7L74.6,39.6L65.1,34.8L65.4,34ZM74.3,40.1L71.9,43.4L64.4,36L64.9,35.3ZM71.4,43.9L68.1,46.3L63.3,36.9L64,36.4ZM67.6,46.6L63.7,47.8L62,37.4L62.8,37.1ZM63.1,47.9L58.9,47.9L60.6,37.5L61.4,37.5ZM58.3,47.8L54.4,46.6L59.2,37.1L60,37.4ZM53.9,46.3L50.6,43.9L58,36.4L58.7,36.9ZM50.1,43.4L47.7,40.1L57.1,35.3L57.6,36ZM47.4,39.6L46.2,35.7L56.6,34L56.9,34.8ZM46.1,35.1L46.1,30.9L56.5,32.6L56.5,33.4ZM46.2,30.3L47.4,26.4L56.9,31.2L56.6,32ZM47.7,25.9L50.1,22.6L57.6,30L57.1,30.7ZM50.6,22.1L53.9,19.7L58.7,29.1L58,29.6ZM54.4,19.4L58.3,18.2L60,28.6L59.2,28.9Z"/><path fill-rule="evenodd" d="M57.8,33a3.2,3.2 0 1 0 6.4,0a3.2,3.2 0 1 0 -6.4,0ZM62.2,33a1.2,1.2 0 1 1 -2.4,0a1.2,1.2 0 1 1 2.4,0Z"/><circle cx="40.9" cy="33.7" r=".9"/><circle cx="81.1" cy="33.7" r=".9"/></g>';break;
    /* Par Pari's Season I crate, the Tessera: the bone token a spectator showed at the gate, its rim notched all round
       and a hole at the top for its cord */
    case 'ps-tessera':outline=czCirc(cx,cy,29);inner=czCirc(cx,cy,23.6);arc=true;ar=19.2;extra='<path d="'+Array.from({length:40},(_,i)=>{const r=i*9*Math.PI/180;return 'M'+(cx+25.2*Math.cos(r)).toFixed(1)+','+(cy+25.2*Math.sin(r)).toFixed(1)+'L'+(cx+27.6*Math.cos(r)).toFixed(1)+','+(cy+27.6*Math.sin(r)).toFixed(1);}).join('')+'" fill="none" stroke-width=".7"/><circle cx="'+cx+'" cy="'+(cy-26.4)+'" r="1.5" fill="none" stroke-width=".8"/>';break;
    /* Par Pari's Season II (2026-12-27-par-pari-olympia.js): the disc the truce was written on, olive leaves round it */
    case 'ps-truce':outline=czCirc(cx,cy,31.6);inner=czCirc(cx,cy,24.4);arc=true;ar=18.6;extra='<path d="'+ppTruceRim(cx,cy)+'" stroke="none"/>';break;
    case 'ps-bauble':outline=czCirc(cx,cy+1,30);inner=czCirc(cx,cy+1,26);arc=true;ar=21;extra='<path d="M55,1.6H67V4.6H55Z" fill="none" stroke-width="1.3"/><path d="M58.6,1.6Q61,-1.2 63.4,1.6" fill="none" stroke-width=".9"/>';break;
    /* the New Year gift's: a watch at midnight, its crown and bow on top, the twelve hours round its rim, sparks either side */
    case 'ps-midnight':outline=czCirc(cx,cy+1,27.5)+'M57.6,5.6V2.4H64.4V5.6';inner=czCirc(cx,cy+1,24.2);arc=true;ar=19.6;extra=ppMidnightRim(cx,cy+1);break;
    /* Gerald's (the story of Gerald, the cloud): a puffy cloud round a box, the text inside it */
    case 'ps-cloud':outline=grBumpy(9,8,113,59,6);inner=grBumpy(15,13,107,55,3.4);break;
    default:outline=czCirc(cx,cy,31);inner=czCirc(cx,cy,25.5);arc=true;
  }
  const W={'pb-thick':3.4,'pb-double':1.6,'pb-dashed':2,'pb-dots':2.6}[s.bd]||2,
    dash=s.bd==='pb-dashed'?' stroke-dasharray="5 2.6"':s.bd==='pb-dots'?' stroke-dasharray=".1 4.2" stroke-linecap="round"':'';
  let g=`<path d="${outline}" fill="none" stroke-width="${W}"${dash}/>`;
  if(s.bd==='pb-double'||s.bd==='pb-twin')g+=`<path d="${inner}" fill="none" stroke-width="${s.bd==='pb-twin'?.8:1.2}"/>`;
  g+=extra;
  const fo=ppFont(s.fn,'pfn-plex'),cs=v=>fo.uc?String(v).toUpperCase():ppTitle(v);
  const t1=esc(cs(String(s.t1||s.nm||'')).slice(0,24)),t2=esc(cs(String(s.t2||'ADMITTED')).slice(0,20)),date=esc(ppStampDate(t));
  /* on a round stamp the device sits under the name; a smaller ring of text (ar) takes a smaller device, placed to match */
  const k=ar/22,icon=s.ic&&/^(c|pk)-/.test(s.ic)?`<g transform="translate(${arc?(k===1?cx-12:PP_Q(cx-12*k)):12},${arc?(k===1?cy-23:PP_Q(cy-23*k)):20}) scale(${arc?(k===1?.24:+(.24*k).toFixed(3)):.26})">${ppDevice(s.ic,ink)}</g>`:'';
  let defs='';
  if(arc){const rx=s.sh==='ps-oval'?43:ar,ry=s.sh==='ps-oval'?19:ar,fs=Math.max(4.6,Math.min(7.4,(s.sh==='ps-oval'?118:62*ar/22)/(t1.length*.62+1)));
    defs=`<path id="${id}a" d="M${cx-rx},${cy}A${rx},${ry} 0 0,1 ${cx+rx},${cy}"/><path id="${id}b" d="M${cx-rx-3},${cy+2}A${rx+3},${ry+3} 0 0,0 ${cx+rx+3},${cy+2}"/>`;
    g+=`<text font-size="${PP_Q(fs)}" font-weight="700" letter-spacing=".6" stroke="none" text-anchor="middle"><textPath href="#${id}a" startOffset="50%">${t1}</textPath></text>`+
      `<text font-size="6" font-weight="700" letter-spacing="1.2" stroke="none" text-anchor="middle"><textPath href="#${id}b" startOffset="50%">${t2}</textPath></text>`+
      icon+`<text x="${cx}" y="${cy+5}" text-anchor="middle" font-size="7.2" font-weight="700" stroke="none">${date}</text><path d="M${cx-17},${cy-3}H${cx+17}M${cx-17},${cy+8}H${cx+17}" stroke-width=".7"/>`;}
  else if(s.sh==='ps-longship'){const w=(t,x)=>PP_Q(Math.max(2.6,Math.min(x[0],x[1]/(t.length*.62+.4)))),one=(t,y,f,ls)=>`<text x="${cx}" y="${y}" text-anchor="middle" font-size="${f}" font-weight="700" letter-spacing="${ls}" stroke="none">${t}</text>`;
    g=`<g transform="translate(6.9 6.3) scale(.885)">${g+one(t1,17,w(t1,[8,45]),.4)+one(date,30.6,w(date,[7.4,47]),0)+(icon?`<g transform="translate(56 33.6) scale(.1)">${ppDevice(s.ic,ink)}</g>`:one(cs('By sea'),40,4.6,.6))+one(t2,56.4,w(t2,[7,66]),1.2)}</g>`;}
  else if(s.sh==='ps-cassette'){const w=(t,x)=>PP_Q(Math.max(3,Math.min(x[0],x[1]/(t.length*.62+.4)))),one=(t,x,y,f,ls)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${f}" font-weight="700" letter-spacing="${ls}" stroke="none">${t}</text>`;
    g=`<g transform="translate(9.2 -.1) scale(.85)">${g+one(t1,cx,17,w(t1,[9.2,92]),.6)+one(date,cx,25.3,w(date,[7.2,92]),.2)+one('A',17.5,45.8,9,0)+one('B',104.5,45.8,9,0)+(icon?`<g transform="translate(61.5 36.6) scale(.12)">${ppDevice(s.ic,ink)}</g>`:'')+one(t2,cx,73,w(t2,[7,40]),.7)}</g>`;}
  else if(s.sh==='ps-tollgate'){const w=(t,x)=>PP_Q(Math.max(2.8,Math.min(x[0],x[1]/(t.length*.62+.4)))),one=(t,y,f,ls)=>`<text x="${cx}" y="${y}" text-anchor="middle" font-size="${f}" font-weight="700" letter-spacing="${ls}" stroke="none">${t}</text>`;
    /* the bars that hang in the gate, or the device in place of them */
    g=`<g>${g+(icon?`<g transform="translate(55.4 35.4) scale(.112)">${ppDevice(s.ic,ink)}</g>`:'<path d="M51.5,47V36.2M61,47V35M70.5,47V36.2M52,43.4H70" fill="none" stroke-width="1.2" stroke-linecap="round"/>')+one(t2,10.9,w(t2,[6.4,46]),.5)+one(t1,29.4,w(t1,[8,52]),.4)+one(date,55.7,w(date,[7.2,46]),.1)}</g>`;}
  else if(s.sh==='ps-windowseat'){const w=vtSeat(id,ink,t1,t2,date,icon?c=>ppDevice(s.ic,c):null,fo);defs=w.defs;g=w.g(g);}
  else if(s.sh==='ps-friedegg'){/* the day, or the owner's device, is left open in the yolk; what does not go there goes under it. ADMITTED goes without saying */
    const w=t2.toUpperCase()==='ADMITTED'?'':t2,low=icon?(w?w+' · ':'')+date:w,r=low?12.4:15.4,y=low?32.6:35.6,D=date.split(' '),
      on=(p,t,f)=>`<text font-size="${PP_Q(f)}" font-weight="700" letter-spacing="${PP_Q(f*.08)}" stroke="none" text-anchor="middle"><textPath href="#${id}${p}" startOffset="50%">${t}</textPath></text>`,no=(t,v,f)=>`<text x="61.7" y="${PP_Q(y+v*r)}" text-anchor="middle" font-size="${PP_Q(f*r)}" font-weight="700" fill="#000" stroke="none">${t}</text>`;
    defs=`<path id="${id}a" d="M${PP_Q(61.7-r-3)},${y}a${PP_Q(r+3)},${PP_Q(r+3)} 0 0 1 ${PP_Q(2*r+6)},0"/><path id="${id}b" d="M${PP_Q(61.7-r-6.4)},${y}a${PP_Q(r+6.4)},${PP_Q(r+6.4)} 0 0 0 ${PP_Q(2*r+12.8)},0"/><mask id="${id}y" maskUnits="userSpaceOnUse" x="40" y="14" width="44" height="44"><circle cx="61.7" cy="${y}" r="${r}" fill="#fff"/>${icon?`<g transform="translate(${PP_Q(61.7-.8*r)} ${PP_Q(y-.8*r)}) scale(${PP_Q(.016*r*100)/100})">${ppDevice(s.ic,'#000')}</g>`:D.length===3?no(D[0],.12,.64)+no(D[1],.48,.33)+no(D[2],.8,.31):no(date,.1,.3)}<path d="M${PP_Q(61.7-.76*r)},${PP_Q(y-.26*r)}Q${PP_Q(61.7-.62*r)},${PP_Q(y-.62*r)} ${PP_Q(61.7-.28*r)},${PP_Q(y-.74*r)}" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"/></mask>`;
    g=`<g transform="rotate(-6 61 33)">${g}<circle cx="61.7" cy="${y}" r="${r}" fill="${ink}" stroke="none" mask="url(#${id}y)"/>${on('a',t1,Math.min(7,(r+3)*2.95/(t1.length*.8)))}${low?on('b',low,Math.min(5,(r+6)*2.6/(low.length*.8))):''}</g>`;}
  else if(s.sh==='ps-umbrella'){/* the word the owner chose goes before the date; ADMITTED goes without saying */
    const low=t2.toUpperCase()==='ADMITTED'?date:t2+' · '+date,on=(p,t,f)=>`<text font-size="${PP_Q(f)}" font-weight="700" letter-spacing="${PP_Q(f*.08)}" stroke="none" text-anchor="middle"><textPath href="#${id}${p}" startOffset="50%">${t}</textPath></text>`;
    defs=`<path id="${id}a" d="M43.4,33a17.6,17.6 0 0 1 35.2,0"/><path id="${id}b" d="M39.1,33a21.9,21.9 0 0 0 43.8,0"/>`;
    g=`<g transform="rotate(-9 61 33)">${g+on('a',t1,Math.min(7.2,51/(t1.length*.8)))+on('b',low,Math.min(5.6,64/(low.length*.8)))+(icon?`<circle cx="61" cy="33" r="9.4" fill="#fff" fill-opacity=".001" stroke="none"/><g transform="translate(54.8 26.8) scale(.124)">${ppDevice(s.ic,ink)}</g>`:'')}</g>`;}
  else{const fs=Math.max(5,Math.min(8.2,96/(t1.length*.64+1)));
    g+=`<text x="${cx+(icon?8:0)}" y="${s.sh==='ps-diamond'?24:21}" text-anchor="middle" font-size="${PP_Q(fs)}" font-weight="700" letter-spacing=".5" stroke="none">${t1}</text><text x="${cx+(icon?8:0)}" y="${cy+5}" text-anchor="middle" font-size="7.6" font-weight="700" stroke="none">${date}</text><text x="${cx}" y="${s.sh==='ps-diamond'?49:52}" text-anchor="middle" font-size="6" font-weight="700" letter-spacing="1.3" stroke="none">${t2}</text>`+icon;}
  if(fo.sz!==1||!fo.ls)g=g.replace(/font-size="([\d.]+)"/g,(m,v)=>`font-size="${PP_Q(v*fo.sz)}"`).replace(/letter-spacing="([\d.]+)"/g,(m,v)=>`letter-spacing="${fo.ls?v:0}"`);
  return `<defs>${defs}<filter id="${id}f" x="-6%" y="-6%" width="112%" height="112%"><feGaussianBlur in="SourceGraphic" stdDeviation=".32" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${ang%97}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 2.15" result="m"/><feComposite in="b" in2="m" operator="in"/></filter>
<linearGradient id="${id}p" gradientTransform="rotate(${ang} .5 .5)"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".92"/><stop offset="1" stop-color="#fff" stop-opacity="${lo.toFixed(2)}"/></linearGradient><mask id="${id}q" maskUnits="userSpaceOnUse" x="-8" y="-8" width="138" height="82"><rect x="-8" y="-8" width="138" height="82" fill="url(#${id}p)"/></mask></defs>
<g mask="url(#${id}q)"><g filter="url(#${id}f)" fill="${ink}" stroke="${ink}" font-family="${fo.f}" opacity=".92">${ghost?`<g transform="translate(${gx},${gy})" opacity=".26">${g}</g>`:''}${g}</g></g>`;
}
/* one stamp on its own (the designer's preview, the visit page) */
function ppStampSVG(s,t,o){o=o||{};return `<svg class="pp-stamp${o.cls?' '+o.cls:''}" viewBox="0 0 122 66" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}>${ppStampBody(s,t,'pps'+(++ppSeq),false)}</svg>`;}
/* the identity page: the nation's data page, with a machine-readable zone */
function ppCode(n){const w=String((n&&n.name)||'XXX').toUpperCase().replace(/[^A-Z]/g,'');return (w+'XXX').slice(0,3);}
function ppNo(n){return String(hash(String((n&&(n.id||n.name))||'')+':pp')%1e9).padStart(9,'0');}
/* ── the holder: every passport is issued to a citizen of the nation, drawn from its seed (or the
   owner's choice, pp.hs). A name in the nation's own naming tradition, a date and place of birth, and a
   passport photograph. Looks are drawn from the whole range, whatever the nation. ── */
const PP_SKIN=['#f6d5bf','#efc4a4','#e3ad86','#d39a70','#bf8257','#a26a44','#855433','#6a4027','#4f2f1d'];
const PP_HAIR=['#16110e','#2b1d14','#4a2f1e','#6b4426','#8e5a2d','#b07a3c','#d6b06c','#e9d7a8','#7b2e1b','#16110e','#2b1d14'];
const PP_CLOTH=['#1d2b45','#2e2e33','#4b4f56','#6b1d2a','#1f4d3a','#5a4632','#7a6a58','#3b5a7a','#24343b','#5c2e4f'];
function ppHolder(n){
  const seed=n&&n.pp&&Number.isInteger(n.pp.hs)?n.pp.hs:hash(String((n&&(n.seed||n.name))||'x')+':holder'),r=rng(seed),pk=a=>a[Math.floor(r()*a.length)];
  let P=null;try{P=FK_NAMES[fkFam(n||{})];}catch(e){P=null;}
  const mix=!P||r()<0.15,given=mix?pk(MIN_FIRST):pk(P.f),sur=mix?pk(MIN_LAST):pk(P.l),second=r()<0.35?(P&&!mix?pk(P.f):pk(MIN_FIRST)):'';
  const age=18+Math.floor(Math.pow(r(),1.6)*62),base=(n&&n.founded)||Date.UTC(2026,0,1),dob=base-age*365.25*DAY-Math.floor(r()*365)*DAY;
  const cities=[n&&n.capital].concat(((n&&n.cities)||[]).map(c=>c&&c.nm)).filter(Boolean);
  return {seed,given:second&&second!==given?given+' '+second:given,sur,dob,age,place:cities.length?cities[Math.floor(r()*cities.length)]:'',r:rng(seed^0x5bd1e995)};
}
/* a passport photograph, 80 × 100, from the holder's seed: plain light background, shoulders, face */
function ppPortraitSVG(h,o){
  o=o||{};const r=rng(h.seed^0x27d4eb2f),pk=a=>a[Math.floor(r()*a.length)],id='ppf'+(++ppSeq);
  const skin=pk(PP_SKIN),old=h.age>=58,hairC=old&&r()<0.75?pk(['#9a9a98','#c9c9c4','#e4e4df']):pk(PP_HAIR),cloth=pk(PP_CLOTH),shade=ppMix(skin,'#000000',.22),lite=ppMix(skin,'#ffffff',.18);
  const fw=14.5+r()*3.5,fh=18.5+r()*3,cy=44,jaw=r(),style=pk(['crop','crop','side','long','long','bun','curly','bald','wavy','bob']),beard=r()<0.18,mous=!beard&&r()<0.12,glasses=r()<0.22,hat=r()<0.06;
  const face=`M${40-fw},${cy-2}C${40-fw},${cy-fh-2} ${40+fw},${cy-fh-2} ${40+fw},${cy-2}C${40+fw},${cy+fh*(.55+.2*jaw)} ${40+fw*.45},${cy+fh} 40,${cy+fh}C${40-fw*.45},${cy+fh} ${40-fw},${cy+fh*(.55+.2*jaw)} ${40-fw},${cy-2}Z`;
  const top=cy-fh-3;
  let back='',front='';
  if(style==='long')back=`<path d="M${40-fw-4},${cy-6}C${40-fw-6},${top} ${40+fw+6},${top} ${40+fw+4},${cy-6}L${40+fw+5},${cy+fh+12}H${40-fw-5}Z" fill="${hairC}"/>`;
  if(style==='bob')back=`<path d="M${40-fw-3},${cy-6}C${40-fw-5},${top} ${40+fw+5},${top} ${40+fw+3},${cy-6}L${40+fw+3},${cy+fh*.55}H${40-fw-3}Z" fill="${hairC}"/>`;
  if(style==='bun')back=`<circle cx="40" cy="${top-1}" r="7" fill="${hairC}"/>`;
  if(style==='curly'){for(let i=0;i<11;i++){const a=Math.PI*(1.05+i*0.09),rr=fw+3;back+=`<circle cx="${PP_Q(40+rr*Math.cos(a))}" cy="${PP_Q(cy-3+(fh+2)*Math.sin(a))}" r="${PP_Q(4.2+r()*1.4)}" fill="${hairC}"/>`;}}
  const cap=`M${40-fw-1},${cy-4}C${40-fw-2},${top-2} ${40+fw+2},${top-2} ${40+fw+1},${cy-4}`;
  if(style==='crop'||style==='curly'||style==='bun')front=`<path d="${cap}C${40+fw-2},${cy-fh+5} ${40-fw+2},${cy-fh+5} ${40-fw-1},${cy-4}Z" fill="${hairC}"/>`;
  else if(style==='side')front=`<path d="${cap}C${40+fw-3},${cy-fh+3} ${40-2},${cy-fh+8} ${40-fw-1},${cy-1}Z" fill="${hairC}"/>`;
  else if(style==='long'||style==='bob'||style==='wavy')front=`<path d="${cap}C${40+fw-1},${cy-fh+6} ${40+3},${cy-fh+3} 40,${cy-fh+1}C${40-3},${cy-fh+3} ${40-fw+1},${cy-fh+6} ${40-fw-1},${cy-4}Z" fill="${hairC}"/>`;
  if(style==='wavy')back=`<path d="M${40-fw-4},${cy-6}C${40-fw-7},${top} ${40+fw+7},${top} ${40+fw+4},${cy-6}Q${40+fw+8},${cy+6} ${40+fw+3},${cy+12}Q${40+fw+7},${cy+20} ${40+fw+2},${cy+24}H${40-fw-2}Q${40-fw-7},${cy+20} ${40-fw-3},${cy+12}Q${40-fw-8},${cy+6} ${40-fw-4},${cy-6}Z" fill="${hairC}"/>`;
  if(style==='bald'&&r()<0.6)front=`<path d="M${40-fw-.5},${cy-2}Q${40-fw-1},${cy-9} ${40-fw+3},${cy-11}M${40+fw+.5},${cy-2}Q${40+fw+1},${cy-9} ${40+fw-3},${cy-11}" fill="none" stroke="${hairC}" stroke-width="2.4" stroke-linecap="round"/>`;
  const ex=fw*.42+r()*1.2,ey=cy-1+r()*1.5,brow=ppMix(hairC,'#000000',.15);
  const eyes=[-1,1].map(s=>`<ellipse cx="${PP_Q(40+s*ex)}" cy="${PP_Q(ey)}" rx="2.1" ry="1.25" fill="#fbfbf8"/><circle cx="${PP_Q(40+s*ex)}" cy="${PP_Q(ey)}" r="1.05" fill="${pk(['#2a1a10','#3b2a1a','#264b6b','#3c5a3a','#1b1b1b'])}"/><circle cx="${PP_Q(40+s*ex+.35)}" cy="${PP_Q(ey-.35)}" r=".3" fill="#fff"/><path d="M${PP_Q(40+s*ex-2.6)},${PP_Q(ey-3.4+(r()-.5))}Q${PP_Q(40+s*ex)},${PP_Q(ey-4.6)} ${PP_Q(40+s*ex+2.6)},${PP_Q(ey-3.6)}" fill="none" stroke="${brow}" stroke-width="${PP_Q(.9+r()*.7)}" stroke-linecap="round"/>`).join('');
  const nose=`<path d="M40,${PP_Q(ey+1)}Q${PP_Q(40+1.6+r())},${PP_Q(ey+7)} 40.6,${PP_Q(ey+8.4)}Q39,${PP_Q(ey+9)} ${PP_Q(38.3-r()*.6)},${PP_Q(ey+8)}" fill="none" stroke="${shade}" stroke-width=".8" stroke-linecap="round"/>`;
  const my=ey+12.5+r()*1.5,mw=3.6+r()*1.6,mouth=`<path d="M${PP_Q(40-mw)},${PP_Q(my)}Q40,${PP_Q(my+.7)} ${PP_Q(40+mw)},${PP_Q(my)}" fill="none" stroke="${ppMix(skin,'#5a2420',.55)}" stroke-width="1.1" stroke-linecap="round"/>`;
  const hairF=beard?`<path d="M${40-fw+1},${cy+3}C${40-fw+1},${cy+fh+1} ${40+fw-1},${cy+fh+1} ${40+fw-1},${cy+3}C${40+fw-4},${my+3} ${40-fw+4},${my+3} ${40-fw+1},${cy+3}Z" fill="${hairC}" opacity=".88"/><path d="M${PP_Q(40-mw-1)},${PP_Q(my-1.8)}Q40,${PP_Q(my-3.4)} ${PP_Q(40+mw+1)},${PP_Q(my-1.8)}" fill="none" stroke="${hairC}" stroke-width="2"/>`
    :mous?`<path d="M${PP_Q(40-mw-1)},${PP_Q(my-1.6)}Q40,${PP_Q(my-3.6)} ${PP_Q(40+mw+1)},${PP_Q(my-1.6)}" fill="none" stroke="${hairC}" stroke-width="2.2" stroke-linecap="round"/>`:'';
  const lines=old?`<path d="M${PP_Q(40-mw-2.5)},${PP_Q(my-4)}q-1,2.5 .3,4.5M${PP_Q(40+mw+2.5)},${PP_Q(my-4)}q1,2.5 -.3,4.5M${PP_Q(40-ex-3.6)},${PP_Q(ey+.4)}l-1.4,.8M${PP_Q(40+ex+3.6)},${PP_Q(ey+.4)}l1.4,.8" fill="none" stroke="${shade}" stroke-width=".55" stroke-linecap="round" opacity=".8"/>`:'';
  const specs=glasses?`<g fill="none" stroke="${pk(['#1b1b1b','#5a3b22','#8a8a8a','#7a2a2a'])}" stroke-width=".9">${[-1,1].map(s=>`<rect x="${PP_Q(40+s*ex-4.2)}" y="${PP_Q(ey-3)}" width="8.4" height="6" rx="2"/>`).join('')}<path d="M${PP_Q(40-ex+4.2)},${PP_Q(ey-.4)}Q40,${PP_Q(ey-1.6)} ${PP_Q(40+ex-4.2)},${PP_Q(ey-.4)}"/></g>`:'';
  const topH=hat?`<path d="M${40-fw-4},${top+7}Q40,${top-6} ${40+fw+4},${top+7}Q40,${top+3} ${40-fw-4},${top+7}Z" fill="${ppMix(cloth,'#000000',.15)}"/>`:'';
  const neck=`<path d="M${40-fw*.45},${cy+fh-6}V${cy+fh+8}Q40,${cy+fh+12} ${40+fw*.45},${cy+fh+8}V${cy+fh-6}Z" fill="${shade}"/>`;
  const sh=cy+fh+9,collar=pk(['tie','tie','open','round','round','turtle']);
  const body=`<path d="M2,100C4,${sh+6} 18,${sh} 40,${sh}C62,${sh} 76,${sh+6} 78,100Z" fill="${cloth}"/>`+
    (collar==='tie'?`<path d="M33,${sh}L40,${sh+14}L47,${sh}Z" fill="#f4f4f1"/><path d="M38.6,${sh+3}H41.4L42.4,${sh+16}L40,${sh+19}L37.6,${sh+16}Z" fill="${pk(['#7a1f2b','#1f3a6b','#2f5a3a','#5a4a2a','#3a3a3a'])}"/>`
    :collar==='open'?`<path d="M34,${sh}L40,${sh+10}L46,${sh}Z" fill="${shade}"/><path d="M31,${sh-1}L40,${sh+10}M49,${sh-1}L40,${sh+10}" stroke="#f4f4f1" stroke-width="2.4"/>`
    :collar==='turtle'?`<path d="M${40-fw*.62},${sh-3}H${40+fw*.62}V${sh+3}Q40,${sh+6} ${40-fw*.62},${sh+3}Z" fill="${ppMix(cloth,'#ffffff',.1)}"/>`
    :`<path d="M33,${sh}Q40,${sh+6} 47,${sh}" fill="none" stroke="${ppMix(cloth,'#ffffff',.25)}" stroke-width="1.2"/>`);
  const ears=[-1,1].map(s=>`<ellipse cx="${PP_Q(40+s*(fw+.6))}" cy="${PP_Q(ey+2)}" rx="2.2" ry="3.6" fill="${skin}"/>`).join('');
  const art=`<defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f4"/><stop offset="1" stop-color="#d9e0e4"/></linearGradient><radialGradient id="${id}s" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${lite}"/><stop offset=".65" stop-color="${skin}"/><stop offset="1" stop-color="${shade}"/></radialGradient>${o.ghost?`<filter id="${id}g"><feColorMatrix type="saturate" values="0"/></filter>`:''}</defs>
<g${o.ghost?` filter="url(#${id}g)"`:''}><rect width="80" height="100" fill="url(#${id}b)"/>${back}${neck}${body}${ears}<path d="${face}" fill="url(#${id}s)"/>${lines}${eyes}${nose}${mouth}${hairF}${front}${specs}${topH}</g>`;
  return `<svg x="${o.x||0}" y="${o.y||0}" width="${o.w||80}" height="${o.h||100}" viewBox="0 0 80 100" preserveAspectRatio="xMidYMid slice"${o.op?` opacity="${o.op}"`:''}>${art}</svg>`;
}
/* the machine-readable zone of the holder's passport (ICAO 9303 layout, with the nation's own check digits) */
function ppMrz(n){
  const h=ppHolder(n),code=ppCode(n),no=ppNo(n),A=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Z]+/g,'<');
  const ymd=t=>{const d=new Date(t);return String(d.getUTCFullYear()%100).padStart(2,'0')+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0');};
  const cd=s=>{const w=[7,3,1];let t=0;for(let i=0;i<s.length;i++){const c=s[i],v=c==='<'?0:/\d/.test(c)?+c:c.charCodeAt(0)-55;t+=v*w[i%3];}return String(t%10);};
  const iss=(n&&n.founded)||Date.now(),exp=iss+10*365.25*DAY,b=ymd(h.dob),e=ymd(exp);
  const l1=('P<'+code+A(h.sur)+'<<'+A(h.given)).padEnd(44,'<').slice(0,44);
  const body=no+cd(no)+code+b+cd(b)+'<'+e+cd(e)+'<<<<<<<<<<<<<<'+'<';
  return [l1,(body+cd(no+cd(no)+b+cd(b)+e+cd(e))).padEnd(44,'<').slice(0,44)];
}
function ppBioSVG(n,d,o){
  o=o||{};const [bg,ink]=PP_TINT[d.g.tint]||PP_TINT['pt-cream'],dark=d.g.tint==='pt-night',txt=dark?'#e3e7f2':'#2b2a25',lab=dark?'#9aa4bd':'#6d685a',id='ppb'+(++ppSeq),[f1,f2]=ppFlagCols(n),h=ppHolder(n);
  const F=(x,y,l,v,w)=>`<text x="${x}" y="${y}" font-family="'IBM Plex Mono',monospace" font-size="5.6" letter-spacing=".5" fill="${lab}">${esc(l)}</text><text x="${x}" y="${y+9.5}" font-family="'Public Sans',sans-serif" font-weight="600" font-size="${w||8.6}" fill="${txt}">${esc(v)}</text>`;
  const [l1,l2]=ppMrz(n),iss=(n&&n.founded)||Date.now(),dem=n&&n.demonym?String(n.demonym):n?n.name:'';
  const flag=n?`<svg x="246" y="62" width="36" height="24" viewBox="0 0 300 200" preserveAspectRatio="none">${flagSVG(n.flag).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg><rect x="246" y="62" width="36" height="24" fill="none" stroke="${lab}" stroke-width=".6"/>`:'';
  const holo=`<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2=".2">${['#ff9ad5','#9ad8ff','#b5ffb0','#fff19a','#ffb39a','#c9a6ff','#ff9ad5','#9ad8ff','#b5ffb0'].map((c,i)=>`<stop offset="${(i/8).toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient>
<pattern id="${id}p" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="15" cy="15" r="11" fill="none" stroke="#fff" stroke-width=".6"/><circle cx="15" cy="15" r="6" fill="none" stroke="#fff" stroke-width=".5"/><path d="M0,15H30M15,0V30" stroke="#fff" stroke-width=".25"/></pattern>
<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="50" width="300" height="200"><rect x="0" y="50" width="300" height="200" fill="url(#${id}p)"/></mask>`;
  return `<svg class="pp-page pp-bio${dark?' dark':''}" viewBox="0 0 300 420" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}><defs>${holo}<linearGradient id="${id}r" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset=".35" stop-color="${ppMix(bg,f1,dark?.2:.1)}"/><stop offset=".7" stop-color="${ppMix(bg,f2,dark?.2:.1)}"/><stop offset="1" stop-color="${bg}"/></linearGradient></defs>
<rect width="300" height="420" fill="url(#${id}r)"/><g opacity=".5">${ppPagePattern(d.g.pat,ink)}</g>
<text x="150" y="30" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="11" letter-spacing="2.5" fill="${txt}">${esc(String((n&&fullName(n))||'').toUpperCase().slice(0,40))}</text><text x="150" y="46" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="8" letter-spacing="3" fill="${lab}">${esc(d.c.word||'PASSPORT')}</text>${ppMicro(n,20,54,260,lab)}
${ppPortraitSVG(h,{x:18,y:62,w:84,h:108})}<rect x="18" y="62" width="84" height="108" fill="none" stroke="${lab}" stroke-width=".7"/>${flag}
${F(112,70,'TYPE','P')}${F(140,70,'CODE',ppCode(n))}${F(176,70,'PASSPORT NO.',ppNo(n))}
${F(112,96,'SURNAME',h.sur.toUpperCase(),10.5)}${F(112,122,'GIVEN NAMES',h.given,9.4)}${F(112,148,'NATIONALITY',dem.slice(0,26))}
${F(112,174,'DATE OF BIRTH',fmtDate(h.dob))}${F(112,200,'PLACE OF BIRTH',String(h.place||'—').slice(0,24))}
${F(18,186,'DATE OF ISSUE',fmtDate(iss))}${F(18,212,'DATE OF EXPIRY',fmtDate(iss+10*365.25*DAY))}${F(18,238,'AUTHORITY',(chamberOf(n||{}).house+' of '+String((n&&n.name)||'')).slice(0,44))}
${ppPortraitSVG(h,{x:236,y:176,w:44,h:56,ghost:1,op:dark?.35:.3})}
<g mask="url(#${id}m)" opacity="${dark?.5:.42}" style="mix-blend-mode:${dark?'screen':'multiply'}"><rect class="pp-holo" x="0" y="50" width="900" height="200" fill="url(#${id}h)"/></g>
<g transform="translate(166,250) rotate(-6 61 33)">${ppStampBody({sh:d.s.sh,bd:d.s.bd,ink:d.s.ink,ic:d.s.ic,t1:d.s.t1||(n&&n.name),t2:d.s.t2,nm:n&&n.name,fn:d.s.fn},n&&n.founded,'ppb'+(++ppSeq),dark).replace('opacity=".92"','opacity=".72"')}</g>
<text x="18" y="282" font-family="'IBM Plex Mono',monospace" font-size="5.6" letter-spacing=".5" fill="${lab}">HOLDER’S SIGNATURE</text><text x="20" y="312" font-family="'Great Vibes',cursive" font-size="21" fill="${dark?'#c9d4ff':'#23305e'}" transform="rotate(-4 20 312)">${esc((h.given.split(' ')[0]+' '+h.sur).slice(0,26))}</text>${ppNoPerf(ppNo(n),12,150,dark)}
<rect x="0" y="352" width="300" height="68" fill="${dark?'#141a26':'#fff'}" fill-opacity=".55"/><text x="12" y="376" font-family="'IBM Plex Mono',monospace" font-size="9.4" letter-spacing=".25" fill="${txt}">${esc(l1)}</text><text x="12" y="398" font-family="'IBM Plex Mono',monospace" font-size="9.4" letter-spacing=".25" fill="${txt}">${esc(l2)}</text></svg>`;
}
/* the last page: observations, and the issuing government's endorsement under the Seal of state */
function ppObsSVG(n,d){
  const [bg,ink]=PP_TINT[d.g.tint]||PP_TINT['pt-cream'],dark=d.g.tint==='pt-night',txt=dark?'#d6dbea':'#4d4a40',ch=chamberOf(n||{}),nm=String((n&&n.name)||'');
  let lines='';for(let y=78;y<=300;y+=18)lines+=`<path d="M24,${y}H276" stroke="${txt}" stroke-opacity=".22" stroke-width=".6"/>`;
  const seal=czStampArt('s-senate',n).replace(/^<svg viewBox="0 0 124 124"/,'<svg x="168" y="300" width="88" height="88" viewBox="0 0 124 124"');
  return `<svg class="pp-page${dark?' dark':''}" viewBox="0 0 300 420" aria-hidden="true"><rect width="300" height="420" fill="${bg}"/><g opacity=".45">${ppPagePattern(d.g.pat,ink)}</g>
<text x="150" y="30" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="600" font-size="9.5" letter-spacing="3" fill="${txt}">OBSERVATIONS</text>${ppMicro(n,30,39,240,txt)}${lines}
<text x="26" y="74" font-family="'Public Sans',sans-serif" font-size="8.4" fill="${txt}">${esc(('The holder is a citizen of '+nm+'.').slice(0,58))}</text><text x="26" y="92" font-family="'Public Sans',sans-serif" font-size="8.4" fill="${txt}">This passport contains ${PP_PAGES} visa pages.</text>
<text x="26" y="110" font-family="'Public Sans',sans-serif" font-size="8.4" fill="${txt}">${esc(('Issued by the '+ch.house+' of '+nm+', '+annoOf(n)+'.').slice(0,58))}</text>
${seal}<path d="M30,360C48,344 58,366 76,350S104,356 120,346" fill="none" stroke="${txt}" stroke-width="1.1" stroke-linecap="round"/><text x="30" y="378" font-family="'IBM Plex Mono',monospace" font-size="6" fill="${txt}" opacity=".8">${esc(ch.form.toUpperCase())}</text>${ppMicro(n,30,396,240,txt)}</svg>`;
}
/* under the UV lamp: fibres, a rosette and the numeral that only show in ultraviolet */
function ppUVSVG(n,i,bk){
  const id='ppu'+(++ppSeq),r=rng(hash(String((n&&n.name)||'')+':uv:'+i)),cols=['#7df9ff','#ff7de9','#f9ff7d','#8dff7d'],art=PP_UVART[n?ppDesign(n).g.uv:''];let f='';
  for(let k=0;k<54;k++){const x=r()*300,y=r()*420,a=r()*6.28,l=5+r()*9;f+=`<path d="M${PP_Q(x)},${PP_Q(y)}q${PP_Q(Math.cos(a)*l/2+3*(r()-.5))},${PP_Q(Math.sin(a)*l/2+3*(r()-.5))} ${PP_Q(Math.cos(a)*l)},${PP_Q(Math.sin(a)*l)}" stroke="${cols[k%4]}"/>`;}
  let ro='';for(let k=0;k<30;k++)ro+=`<ellipse cx="150" cy="${i===1?160:215}" rx="118" ry="40" transform="rotate(${k*6} 150 ${i===1?160:215})"/>`;
  const ini=esc(String((n&&n.name)||'E').trim().charAt(0).toUpperCase()||'E');
  const mark=i===1?`<text x="68" y="104" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="40" fill="none" stroke="#ff6ad5" stroke-width="1">${ini}</text><circle cx="68" cy="98" r="30" fill="none" stroke="#c6ff5c" stroke-width=".8" stroke-dasharray="2 2"/>`
    :`<text x="150" y="268" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="150" fill="none" stroke="#ff6ad5" stroke-width="1.2">${ini}</text><text x="150" y="411" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="11" fill="#c6ff5c">${i===PP_SEQ-2?'·':roman(i-1)}</text>`;
  let uvs='';if(bk&&i>=2&&i<PP_SEQ-2){const k=i-2,ids=bk.p[k]||[],sl=ppSlots(hash(String((n&&(n.id||n.name))||'')+':pp:'+k));
    ids.forEach((sid,j)=>{const e=sid&&bk.v[sid];if(!e||e[5]!=='pi-uv')return;const s2=sl[j];uvs+=`<g transform="translate(${PP_Q(s2.x)},${PP_Q(s2.y)}) rotate(${PP_Q(s2.a)} 61 33)">${ppStampBody(Object.assign(ppSnap(e),{ink:'pi-uvglow'}),e[2],'ppuv'+(++ppSeq),true)}</g>`;});}
  return `<svg class="pp-uvl" viewBox="0 0 300 420" aria-hidden="true"><defs><filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#${id})"><g fill="none" stroke-width=".8" stroke-linecap="round" opacity=".9">${f}</g>${art?art(n,i,r):`<g fill="none" stroke="#59e0ff" stroke-width=".45" opacity=".42">${ro}</g>${mark}`}${uvs}</g></svg>`;
}
function ppBackSVG(n,d){
  const id='ppk'+(++ppSeq),col=(UNLOCKS[d.c.col]||{}).v||'#6b1d2a',[fd,paint]=ppFoil(d.c.foil,id+'f'),[td,tex]=ppTexture(d.c.tex,id,col);
  const t=`This passport remains the property of ${chamberOf(n||{}).owner(String((n&&n.name)||'').slice(0,40))}`;
  return `<svg class="pp-cover pp-back" viewBox="0 0 300 420" aria-hidden="true"><defs>${fd}${td}<linearGradient id="${id}h" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs><rect width="300" height="420" rx="10" fill="${col}"/>${tex}<rect x="276" width="24" height="420" fill="url(#${id}h)"/><path d="M281,8V412" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>
<text x="150" y="373" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="7.5" letter-spacing="1" fill="rgba(0,0,0,.45)">${esc(t.toUpperCase().slice(0,62))}</text><text x="150" y="372" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="7.5" letter-spacing="1" fill="${paint}">${esc(t.toUpperCase().slice(0,62))}</text>${ppChip(paint,150,392)}<rect x=".75" y=".75" width="298.5" height="418.5" rx="9.5" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/></svg>`;
}
/* ── designs that come only with one answer to a passport edict (option effect ppu); n.ppx keeps them ── */
Object.assign(UNLOCKS,{'pi-uv':{k:'ppink',n:'Ultraviolet ink',src:'edict',ed:'pp-uv-ink'},'ps-star':{k:'ppshape',n:'Starburst',src:'edict',ed:'pp-starburst'},
  'pg-chart':{k:'pppat',n:'Sea chart',src:'edict',ed:'pp-sea-chart'},'px-lacquer':{k:'pptex',n:'Lacquer',src:'edict',ed:'pp-lacquer'},'pf-obsidian':{k:'ppfoil',n:'Black chrome',src:'edict',ed:'pp-black-chrome'}});
Object.assign(PP_INK,{'pi-uv':'#c9c2e4','pi-uvglow':'#b6fbff'});
/* designs that come with one answer to an edict (option effect ul, a list), kept in n.ppx the same way */
/* who tells the player about a design of each kind, and where it is chosen */
const UL_NOTE={charge:['Flag makers','the Flag Studio and the Arms Studio'],emblem:['Flag makers','the Flag Studio'],fpat:['Flag makers','the Flag Studio'],
  tinct:['College of Arms','the Arms Studio'],accent:['College of Arms','Settings › Appearance'],cupor:['Central Bank','the Note Studio'],motto:['Stonemasons','Customise › Banner'],pin:['Mapmakers','Customise › Map']};
const edUl=e=>e&&Array.isArray(e.ul)?e.ul.filter(u=>UNLOCKS[u]&&UNLOCKS[u].src==='edict'):[];
UNLOCK_SOURCES.push({earned:n=>n&&Array.isArray(n.ppx)?n.ppx.filter(id=>UNLOCKS[id]&&UNLOCKS[id].src==='edict'):[],
  how:id=>{const u=UNLOCKS[id];if(!u||u.src!=='edict')return '';const is=ISSUE_BY_ID[u.ed];return `Comes with one answer to the edict “${is?is.t:'?'}”${u.edw?', which reaches '+u.edw:''}.`;}});
/* n.ppx also keeps the people sent away (objects, read by the population hooks): those stay as they are */
NORM_HOOKS.push((n,d)=>{const a=Array.isArray(d&&d.ppx)?[...new Set(d.ppx.filter(id=>typeof id==='string'&&UNLOCKS[id]&&UNLOCKS[id].src==='edict'))]:[],o=Array.isArray(n.ppx)?n.ppx.filter(x=>x&&typeof x==='object'):[];if(a.length||o.length)n.ppx=a.concat(o);else delete n.ppx;});
/* a nation that gave that answer before its designs existed gets them too, while the answer is on record (a gamble
   that failed took its g effects instead) */
NORM_HOOKS.push(n=>{if(!n||n.npc||!Array.isArray(n.answered))return;
  const add=n.answered.flatMap(a=>{const is=a&&ISSUE_BY_ID[a.id],o=is&&a.o>=0&&is.o[a.o];return o?edUl(a.g===0&&o.g?o.g.e:o.e):[];});
  if(add.length)n.ppx=[...new Set([...(n.ppx||[]),...add])];});
geoAfter=(f=>function(n,opt,ent,now){const notes=f.apply(this,arguments)||[],e=opt&&opt.e;
  if(e&&e.ppu&&n&&!n.npc&&UNLOCKS[e.ppu]){const had=(n.ppx||[]).includes(e.ppu);n.ppx=[...new Set([...(n.ppx||[]),e.ppu])];
    notes.push(['Passport office',had?`Your passport already has ${achUnlockWords(e.ppu)}.`:`New for your passport: ${achUnlockWords(e.ppu)}. Choose it under Passport, Design.`]);}
  const ul=n&&!n.npc?edUl(e):[],fresh=ul.filter(u=>!(n.ppx||[]).includes(u));
  if(fresh.length){n.ppx=[...new Set([...(n.ppx||[]),...ul])];
    /* a charge and its twin emblem are named once: “the Motorbike and the Volcano, each a charge for the arms and an emblem for the flag” */
    const ch=fresh.filter(u=>UNLOCKS[u].k==='charge'&&achTwin(u)),rest=fresh.filter(u=>!ch.includes(u)&&!ch.some(c=>achTwin(c)===u)),and=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]||'';
    const w=[];if(ch.length)w.push(and(ch.map(u=>'the '+UNLOCKS[u].n))+(ch.length>1?', each':',')+' a charge for the arms and an emblem for the flag');for(const u of rest)w.push(achUnlockWords(u));
    if(!rest.length)notes.push(['Flag makers',`New for your flag and arms: ${w.join('; ')}. Choose them in the Flag Studio and the Arms Studio.`]);
    /* anything else: who sends it and where it is chosen, by its kind (UL_NOTE) */
    else{const ks=fresh.filter(u=>!ch.some(c=>achTwin(c)===u)).map(u=>UNLOCKS[u].k),T=UL_NOTE[ks[0]]||['Heralds','Customise'];
      notes.push([T[0],`New for your nation: ${w.some(x=>/ and /.test(x))?w.join('; '):and(w)}. Choose ${fresh.length>1?'them':'it'} in ${and([...new Set(ks.flatMap(k=>(UL_NOTE[k]||T)[1].split(' and ')))])}.`]);}}
  return notes;})(geoAfter);
/* the old sea chart: rhumb lines from two compass roses, waves, a coast and a serpent */
function ppChartPrint(ink){
  const S=(d,w,op)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w||.5}"${op?` opacity="${op}"`:''}/>`;let o='';
  for(const [cx,cy] of [[70,118],[232,312]]){for(let i=0;i<16;i++){const a=i*Math.PI/8;o+=S(`M${cx},${cy}L${PP_Q(cx+420*Math.cos(a))},${PP_Q(cy+420*Math.sin(a))}`,.4,i%2?.45:.85);}
    o+=`<g transform="translate(${cx-15},${cy-15}) scale(.3)">${ppIconSVG('pk-compass',ink)}</g>`;}
  for(let k=0;k<14;k++){const x=20+((k*53)%250),y=46+((k*97)%330);o+=S(`M${x},${y}q4,-3 8,0t8,0`,.6,.8);}
  o+=S('M138,252c10,-14 22,-14 30,0s20,14 30,0s18,-12 26,-2M138,252q-8,-6 -14,-2q4,6 14,2',1.1,.9)+`<circle cx="129" cy="250" r="1" fill="${ink}"/>`;
  o+=S('M0,384C30,374 50,396 80,382S130,364 160,376S220,400 300,374',.8,.8);
  return o;
}

/* ── reading and checking: other players' records are untrusted ── */
function ppClean(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;
  const K=(id,k)=>ppU(id,k)?id:'',o={};
  if(d.c&&typeof d.c==='object'){const c=d.c;o.c={col:K(c.col,'ppcol'),tex:K(c.tex,'pptex'),foil:K(c.foil,'ppfoil'),orn:K(c.orn,'pporn'),emb:ppEmb(c.emb)?c.emb:'',word:czText(c.word,20),lay:czHas(PP_LAYS,c.lay)?c.lay:'',chip:c.chip===0?0:1,fn:K(c.fn,'ppfont')};}
  if(d.g&&typeof d.g==='object'){const g=d.g;o.g={tint:K(g.tint,'pptint'),pat:K(g.pat,'pppat'),wm:ppWm(g.wm)?g.wm:'',num:czHas(PP_NUM,g.num)?g.num:'',uv:K(g.uv,'ppuv')};}
  if(d.s&&typeof d.s==='object'){const s=d.s;o.s={sh:K(s.sh,'ppshape'),bd:K(s.bd,'ppbord'),ink:K(s.ink,'ppink'),ic:s.ic==='none'||ppIcon(s.ic)?s.ic:'',t1:czText(s.t1,24),t2:czText(s.t2,20),fn:K(s.fn,'ppfont')};}
  o.ds=Number.isInteger(d.ds)?d.ds&7:0;
  if(Number.isInteger(d.hs))o.hs=Math.abs(d.hs|0);
  o.cr=Number.isInteger(d.cr)?clamp(d.cr,0,PP_CREDITS):0;
  const v={};let k=0;
  if(d.v&&typeof d.v==='object'&&!Array.isArray(d.v))for(const id of Object.keys(d.v)){
    if(k>=PP_MAX)break;const e=d.v[id];if(!/^[\w:.-]{1,80}$/.test(id)||!Array.isArray(e))continue;
    v[id]=[czText(e[0],60)||'?',typeof e[1]==='string'&&REG_BY_ID[e[1]]?e[1]:'',typeof e[2]==='number'&&isFinite(e[2])?e[2]:0,K(e[3],'ppshape')||'ps-circle',K(e[4],'ppbord')||'pb-single',K(e[5],'ppink')||'pi-violet',e[6]==='none'||ppIcon(e[6])?e[6]:'',czText(e[7],24),czText(e[8],20),K(e[9],'ppfont')];k++;}
  o.v=v;
  const seen=new Set(),p=[];
  for(let i=0;i<PP_PAGES;i++){const row=Array.isArray(d.p)&&Array.isArray(d.p[i])?d.p[i]:[],r=[];for(let j=0;j<PP_SLOTS;j++){const id=row[j];if(typeof id==='string'&&v[id]&&!seen.has(id)){seen.add(id);r.push(id);}else r.push(0);}p.push(r);}
  for(const id of Object.keys(v))if(!seen.has(id)){const at=ppFree(p);if(at){p[at[0]][at[1]]=id;seen.add(id);}else delete v[id];}
  o.p=p;
  o.l=Array.from({length:PP_PAGES},(_,i)=>Array.isArray(d.l)?czText(d.l[i],30):'');
  return o;
}
function ppFree(p,from){for(let k=from||0;k<PP_PAGES;k++)for(let i=0;i<PP_SLOTS;i++)if(!p[k][i])return [k,i];return null;}
NORM_HOOKS.push((n,d)=>{const c=ppClean(d&&d.pp);if(c)n.pp=c;else delete n.pp;});
/* a passport's design shows only what its owner holds: keep the list of holdings with the record, as Customise does */
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.pp)return;
  if(!n.cz||typeof n.cz!=='object')n.cz={};
  n.cz.u=[...unlocksOf(n)].filter(id=>czU(id)&&UNLOCKS[id].src!=='free').sort();
});
/* a nation that never opened the designer still has a passport of its own: picked from its name */
function ppDefault(n){
  const r=rng(n&&Number.isInteger(n._pph)?n._pph:hash(String((n&&n.name)||'x')+':passport')),pk=a=>a[Math.floor(r()*a.length)],free=k=>Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k===k&&UNLOCKS[id].src==='free');
  const a=n?cz(n).a:null;
  return {c:{col:pk(free('ppcol')),tex:'px-leather',foil:pk(['pf-gold','pf-gold','pf-silver']),orn:pk(['po-rule','po-corners','po-none']),emb:'pe-arms',word:'PASSPORT',lay:'classic',chip:1,fn:'pfn-cinzel'},
    g:{tint:pk(['pt-cream','pt-mint','pt-sky','pt-rose']),pat:pk(free('pppat')),wm:'emblem',num:'roman',uv:'pu-rosette'},
    s:{sh:pk(['ps-circle','ps-oval','ps-rect','ps-ticket']),bd:pk(['pb-single','pb-double']),ink:pk(free('ppink')),ic:a&&a.c&&ppIcon(a.c)?a.c:'c-star',t1:'',t2:'ADMITTED',fn:'pfn-plex'}};
}
const PP_MEMO=new WeakMap();
/* any nation's design, checked, with defaults, and with anything it does not hold left out */
function ppDesign(n){
  const key=UNLOCK_SOURCES.length+':'+(n===S.nation?czMine().size:'x'),m=n&&typeof n==='object'?PP_MEMO.get(n):null;if(m&&m.k===key)return m.v;
  const D=ppDefault(n),raw=(n&&n.pp)||{},cr=n&&n.cz,H=id=>czHolds(n,id,cr);
  const pick=(o,f,k)=>{const v=o&&o[f];return v&&(k?ppU(v,k):true)&&H(v)?v:null;};
  const rc=raw.c||{},rg=raw.g||{},rs=raw.s||{};
  const v={c:{col:pick(rc,'col','ppcol')||D.c.col,tex:pick(rc,'tex','pptex')||D.c.tex,foil:pick(rc,'foil','ppfoil')||D.c.foil,orn:pick(rc,'orn','pporn')||D.c.orn,
      emb:(rc.emb&&ppEmb(rc.emb)&&H(rc.emb))?rc.emb:D.c.emb,word:rc.word||D.c.word,lay:rc.lay||D.c.lay,chip:rc.chip===0?0:1,fn:pick(rc,'fn','ppfont')||D.c.fn},
    g:{tint:pick(rg,'tint','pptint')||D.g.tint,pat:pick(rg,'pat','pppat')||D.g.pat,wm:rg.wm&&(czHas(PP_WM,rg.wm)||(ppU(rg.wm,'ppwm')&&H(rg.wm)))?rg.wm:D.g.wm,num:rg.num||D.g.num,uv:pick(rg,'uv','ppuv')||D.g.uv},
    s:{sh:pick(rs,'sh','ppshape')||D.s.sh,bd:pick(rs,'bd','ppbord')||D.s.bd,ink:pick(rs,'ink','ppink')||D.s.ink,ic:rs.ic==='none'?'none':(rs.ic&&ppIcon(rs.ic)&&H(rs.ic))?rs.ic:D.s.ic,t1:rs.t1||'',t2:rs.t2||D.s.t2,fn:pick(rs,'fn','ppfont')||D.s.fn},
    l:Array.isArray(raw.l)?raw.l:[]};
  if(n&&typeof n==='object')PP_MEMO.set(n,{k:key,v});
  return v;
}
/* the stamps a nation carries: its own collection, or for a computer nation those of its region's others */
function ppBook(x){
  const n=x&&x.n;if(!n)return {v:{},p:Array.from({length:PP_PAGES},()=>Array(PP_SLOTS).fill(0))};
  if(!n.npc){const pp=n.pp||{};return {v:pp.v||{},p:Array.isArray(pp.p)&&pp.p.length===PP_PAGES?pp.p:Array.from({length:PP_PAGES},()=>Array(PP_SLOTS).fill(0))};}
  const r=rng(hash(String(x.id)+':npcpp')),others=NPC_NATIONS.filter(o=>o.id!==x.id).map(o=>[r(),o]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);
  const take=others.slice(0,Math.min(others.length,4+Math.floor(r()*9))),v={},p=Array.from({length:PP_PAGES},()=>Array(PP_SLOTS).fill(0)),base=Date.UTC(2026,0,1);
  take.forEach((o,i)=>{const s=ppDesign(o).s;v[o.id]=[o.name,REG.id,base+Math.floor(r()*280)*DAY,s.sh,s.bd,s.ink,s.ic,s.t1,s.t2,s.fn];p[Math.floor(i/PP_SLOTS)][i%PP_SLOTS]=o.id;});
  return {v,p};
}
function ppCount(n){return n&&n.pp&&n.pp.v?Object.keys(n.pp.v).length:0;}
/* figures for achievements and the museum, memoised per record */
const PP_STATS=new WeakMap();
function ppStats(n,id){
  if(!n||typeof n!=='object')return {n:0,full:0,pl:0,reg:0,here:0,titles:0,ds:0,day:0,dd:0};
  const m=PP_STATS.get(n);if(m&&m.pp===n.pp)return m.v;
  const pp=n.pp||{},v=pp.v||{},ids=Object.keys(v),days={};let day=0;
  for(const k of ids){const d=Math.floor((v[k][2]||0)/DAY);days[d]=(days[d]||0)+1;if(days[d]>day)day=days[d];}
  const out={n:ids.length,full:(pp.p||[]).filter(r=>Array.isArray(r)&&r.filter(Boolean).length===PP_SLOTS).length,pl:ids.filter(k=>!/^npc-/.test(k)).length,
    reg:new Set(ids.map(k=>v[k][1]).filter(Boolean)).size,here:NPC_NATIONS.filter(o=>v[o.id]).length,titles:(pp.l||[]).filter(Boolean).length,ds:pp.ds||0,day,
    /* the different days on which a stamp was collected */
    dd:Object.keys(days).filter(d=>+d>0).length};
  PP_STATS.set(n,{pp:n.pp,v:out});return out;
}
/* how many nations of this region carry this one's stamp (players only: computer nations' books are drawn) */
function ppCarried(id){let k=0;if(S.mode==='local'||!S.world)return 0;const h=ppHash(id);
  for(const w of Object.keys(S.world)){const r=S.world[w];if(w!==id&&r&&((r.pp&&r.pp.v&&r.pp.v[id])||(Array.isArray(r.pph)&&r.pph.includes(h))))k++;}return k;}
/* The stamps stay in the private half of a record (src/shim.js), so the shared half keeps a short hash of
   each nation whose stamp it carries: enough to count who carries whose. A record read without its
   private half (no pp.v) keeps the hashes it was saved with. */
function ppHash(id){return hash(String(id)+':pph').toString(36).slice(-5);}
NORM_HOOKS.push((n,d)=>{const dv=d&&d.pp&&d.pp.v,a=dv&&typeof dv==='object'?Object.keys((n.pp&&n.pp.v)||{}).map(ppHash)
  :Array.isArray(d&&d.pph)?d.pph.filter(h=>typeof h==='string'&&/^[0-9a-z]{1,5}$/.test(h)).slice(0,PP_MAX):[];if(a.length)n.pph=a;else delete n.pph;});
COMMIT_HOOKS.push(n=>{if(!n||n.npc)return;const a=Object.keys((n.pp&&n.pp.v)||{}).map(ppHash);if(a.length)n.pph=a;else delete n.pph;});

/* ── land: every 20 stamps earn a land credit, ten for a full book. pp.cr keeps the most ever paid, so a stamp
   taken out and collected again does not pay twice. They add to landEarned like the tutorial's credits. ── */
function ppCredits(n){return n&&n.pp&&Number.isInteger(n.pp.cr)?n.pp.cr:0;}
landEarned=(f=>function(n){return f.apply(this,arguments)+ppCredits(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+ppCredits(n);})(earnedAt);
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.pp)return;const had=ppCredits(n),due=Math.min(PP_CREDITS,Math.floor(ppCount(n)/PP_CREDIT_EVERY));if(due<=had)return;
  n.pp.cr=due;const k=due-had;return [`${due*PP_CREDIT_EVERY} stamps in your passport: ${k===1?'a land credit':k+' land credits'} for the map.${due>=PP_CREDITS?' The book is full, and so is its reward.':''}`];
});

/* ── collecting: opening another nation's page stamps its entry stamp into your passport ── */
function ppCollect(id){
  if(OBS){ppvNote(id);return;}
  const me=S.nation;if(!me||!id||S.mode==='readonly'||PP.tried.has(id))return;
  PP.tried.add(id);
  if(id===myId())return;const x=findNation(id);if(!x||x.me||!x.n||!x.n.name)return;
  if(me.pp&&me.pp.v&&me.pp.v[id])return;
  if(ppCount(me)>=PP_MAX){toast(`Your passport is full. Make room under Passport, Arrange, to collect the stamp of ${x.n.name}.`);return;}
  const m=clone(me);m.pp=ppClean(m.pp)||ppClean({});
  const s=ppDesign(x.n).s,at=ppFree(m.pp.p);if(!at)return;
  m.pp.v[id]=[czText(x.n.name,60),REG_BY_ID[x.n.reg]?x.n.reg:REG.id,Date.now(),s.sh,s.bd,s.ink,s.ic,s.t1,s.t2,s.fn];m.pp.p[at[0]][at[1]]=id;
  PP.just=id;commit(m);render();
  toast(`Stamped: the entry stamp of ${x.n.name} is on page ${roman(at[0]+1)} of your passport.`);
}
render=(f=>function(){const r=f.apply(this,arguments);if(S.view==='visit'&&S.visit&&S.nation&&!PP.tried.has(S.visit)){const id=S.visit;setTimeout(()=>{if(S.view==='visit'&&S.visit===id)ppCollect(id);},500);}if(PP.vDue&&!OBS)setTimeout(ppvApply,0);return r;})(render);

/* ── visiting another region (World page, obsEnter): the tab holds a stand-in nation that nothing saves, so the entry
   stamps of the nations whose pages are opened there wait in this browser, per account, and go into the passport once
   the nation's own tab is home with its save read (S.ownIn), or at once in a home tab already open (the storage event).
   Each keeps the region it was collected in, which is how a passport carries stamps from two regions and more. Staff
   observing (obsWord 'Observing') collect none. ── */
const PPV_KEY='edictum.ppv.';PP.vDue=!OBS;
function ppvKey(){return S.uid?PPV_KEY+S.uid:'';}
function ppvRead(){const k=ppvKey();if(!k)return [];try{const a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a.filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&/^[\w:.-]{1,80}$/.test(e[0])&&Array.isArray(e[1])).slice(-PP_MAX):[];}catch(e){return [];}}
/* the stamps already in the passport, as this browser's copy of the nation has them (read once a visit) */
function ppvHeld(){if(PP.vh)return PP.vh;let v={};try{const d=JSON.parse(localStorage.getItem(LS_KEY)||'null');if(d&&d.pp&&d.pp.v&&typeof d.pp.v==='object'&&!Array.isArray(d.pp.v))v=d.pp.v;}catch(e){}return PP.vh={ids:new Set(Object.keys(v)),n:Object.keys(v).length};}
function ppvNote(id){
  if(!OBS||!id||!S.obsOn||!S.uid||obsWord()!=='Visiting'||PP.tried.has(id))return;
  const x=findNation(id);if(!x||!x.n||!x.n.name)return;   /* the region not in yet: tried again at the next render */
  PP.tried.add(id);
  const q=ppvRead(),h=ppvHeld();if(id===S.uid||h.ids.has(id)||q.some(e=>e[0]===id))return;
  if(h.n+q.length>=PP_MAX){toast(`Your passport is full. Make room under Passport, Arrange, at home to collect the stamp of ${x.n.name}.`);return;}
  const s=ppDesign(x.n).s;q.push([id,[czText(x.n.name,60),REG_BY_ID[x.n.reg]?x.n.reg:REG.id,Date.now(),s.sh,s.bd,s.ink,s.ic,s.t1,s.t2,s.fn]]);
  try{localStorage.setItem(ppvKey(),JSON.stringify(q));}catch(e){return;}
  toast(`Stamped at the border: the entry stamp of ${x.n.name} goes into your passport when you return to your nation.`);
}
function ppvApply(){
  const me=S.nation;if(OBS||PV||tabPassive||S.mode!=='world'||!S.ownIn||!me||!me.name||me.npc||regBlocked())return;
  PP.vDue=false;const q=ppvRead();if(!q.length)return;
  const m=clone(me);m.pp=ppClean(m.pp)||ppClean({});const got=[],left=[];
  for(const [id,v] of q){if(id===myId()||m.pp.v[id])continue;const at=ppCount(m)<PP_MAX&&ppFree(m.pp.p);if(!at){left.push([id,v]);continue;}m.pp.v[id]=v;m.pp.p[at[0]][at[1]]=id;got.push(id);}
  m.pp=ppClean(m.pp);
  try{if(left.length)localStorage.setItem(ppvKey(),JSON.stringify(left));else localStorage.removeItem(ppvKey());}catch(e){}
  const put=got.filter(id=>m.pp.v[id]);
  if(left.length)setTimeout(()=>toast(`Your passport is full: ${left.length===1?'one stamp':left.length+' stamps'} from your travels ${left.length===1?'waits':'wait'} until you make room under Passport, Arrange.`),0);
  if(!put.length)return;
  commit(m);render();
  const regs=[...new Set(put.map(id=>regName(m.pp.v[id][1])))];
  toast(put.length===1?`Stamped on your travels: the entry stamp of ${m.pp.v[put[0]][0]}, from ${regs[0]}, is in your passport.`:`Stamped on your travels: ${put.length} entry stamps from ${list(regs)} are in your passport.`);
}
window.addEventListener('storage',e=>{if(OBS||!e.key||e.key!==ppvKey())return;PP.vDue=true;setTimeout(ppvApply,0);});

/* ── achievements and the museum ── */
ACH_CATS.splice(ACH_CATS.length-1,0,['pass','Passport & travel']);ACH_CAT.pass='Passport & travel';
{const P=(id,t,n,d,g,f,u,o)=>achDef('pass',id,t,n,d,g,f,Object.assign({u},o||{}));
  const N=x=>ppStats(x.n).n;
  P('pass-1','b','First Stamp','Collect the entry stamp of another nation by opening its page.',1,N,'pi-teal');
  P('pass-5','b','Day Tripper','Collect 5 entry stamps.',5,N,'pc-crimson');
  P('pass-10','b','Frequent Traveller','Collect 10 entry stamps.',10,N,'px-pebble');
  P('pass-25','s','Grand Tour','Collect 25 entry stamps.',25,N,'ps-hex');
  P('pass-50','s','Diplomatic Courier','Collect 50 entry stamps.',50,N,'pf-copper');
  P('pass-75','s','Seasoned Envoy','Collect 75 entry stamps.',75,N,'po-guilloche');
  P('pass-100','g','Ambassador at Large','Collect 100 entry stamps.',100,N,'px-marble');
  P('pass-150','g','Well Thumbed','Collect 150 entry stamps.',150,N,'pc-purple');
  P('pass-200','p','Not a Page to Spare','Fill your passport: 200 entry stamps.',200,N,'pf-holo');
  P('pass-page','b','A Full Page','Fill one page of your passport with ten stamps.',1,x=>ppStats(x.n).full,'po-greek');
  P('pass-page5','s','Five Full Pages','Fill five pages of your passport.',5,x=>ppStats(x.n).full,'pt-lilac');
  P('pass-pl10','s','Among Equals','Collect the stamps of 10 nations run by players.',10,x=>ppStats(x.n).pl,'pe-temple');
  P('pass-pl50','g','The Senate Floor','Collect the stamps of 50 nations run by players.',50,x=>ppStats(x.n).pl,'po-laurel');
  P('pass-npc','s','Know the Neighbourhood','Collect the stamp of every computer nation in your region.',x=>NPC_NATIONS.length,x=>ppStats(x.n).here,'pg-columns');
  P('pass-reg2','s','Border Crossings','Carry stamps from two regions: visit another from the World page and open a nation’s page there.',2,x=>ppStats(x.n).reg,'pg-map');
  P('pass-reg5','g','Cosmopolitan','Carry stamps from five regions.',5,x=>ppStats(x.n).reg,'pf-rose');
  P('pass-day','b','Whistle-stop Tour','Collect five stamps in one day.',5,x=>ppStats(x.n).day,'pb-twin');
  P('pass-own','b','Bespoke','Design the entry stamp other nations collect from you.',1,x=>ppStats(x.n).ds&4?1:0,'pb-dots');
  P('pass-design','s','Couturier','Design your passport’s cover, its pages and its entry stamp.',1,x=>ppStats(x.n).ds===7?1:0,'pi-orange');
  P('pass-titles','b','Curator of Travels','Give three pages of your passport a title.',3,x=>ppStats(x.n).titles,'pt-sand');
  P('pass-carried','s','Famous Seal','Have your stamp carried by 10 nations of your region.',10,x=>x.me?ppCarried(x.id):0,'ps-diamond',{mp:1});
  P('pass-carried50','g','Seal of Approval','Have your stamp carried by 50 nations of your region.',50,x=>x.me?ppCarried(x.id):0,'pi-gold',{mp:1});
  /* eight more entry stamp shapes: five that come early, three that take a long friendship, a trading network or a month of travel */
  P('pass-3','b','Weekend Away','Collect 3 entry stamps.',3,N,'ps-arch');
  P('pass-cover','b','Cover Story','Change your passport’s cover: its colour, material, foil, ornament or emblem.',1,x=>ppStats(x.n).ds&1?1:0,'ps-banner');
  P('pass-pl1','b','Fellow Traveller','Collect the stamp of a nation run by another player.',1,x=>ppStats(x.n).pl,'ps-tag',{mp:1});
  P('pass-title1','b','Chapter One','Give a page of your passport a title.',1,x=>ppStats(x.n).titles,'ps-scroll');
  P('pass-endo','b','Endorsed','Have a stamp endorsed: trade with, ally with or write a letter to a nation whose stamp you carry.',1,x=>ppEndo(x.n).any,'ps-scallop');
  P('pass-visa10','g','Merchant Venturer','Carry 10 stamps with a trade visa: make a trade deal with 10 nations whose stamps you carry.',10,x=>ppEndo(x.n).trade,'ps-post');
  P('pass-sworn','g','Sworn Friends','Carry 3 stamps that bear a trade visa, an alliance seal and a letters endorsement, all three.',3,x=>ppEndo(x.n).all,'ps-laurel',{mp:1});
  P('pass-days30','g','Thirty Days on the Road','Collect new entry stamps on 30 different days.',30,x=>ppStats(x.n).dd,'ps-wings');
}
/* how many stamps bear an endorsement (war aside), a trade visa, or a trade visa, an alliance seal and a letters endorsement together (see PPR) */
function ppEndo(n){const v=(n&&n.pp&&n.pp.v)||{},o={any:0,trade:0,all:0};
  for(const k of Object.keys(v)){const e=v[k],b=Array.isArray(e)&&Number.isInteger(e[10])?e[10]&7:0;if(b)o.any++;if(b&1)o.trade++;if(b===7)o.all++;}return o;}
UNLOCK_SOURCES.push({earned:n=>ppDiplomata(n)?Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].src==='bld'):[],how:id=>UNLOCKS[id]&&UNLOCKS[id].src==='bld'?'Build a Diplomata in one of your cities.':''});
achUnlockWords=(f=>u=>{const U=UNLOCKS[u];if(!U)return '';const w={ppfont:`the ${U.n} typeface for the passport`,ppicon:`the ${U.n} device for the passport`,ppwm:`the ${U.n} watermark`,ppcol:`the ${U.n} passport cover`,pptex:`the ${U.n} cover material`,ppfoil:`${U.n} foil for the passport`,pporn:`the ${U.n} cover ornament`,ppemb:`the ${U.n} cover emblem`,
  pptint:`${U.n} passport pages`,pppat:`the ${U.n} page print`,ppshape:`the ${U.n} entry stamp shape`,ppbord:`the ${U.n} stamp border`,ppink:`${U.n} stamp ink`,ppuv:`the ${U.n} UV mark for the passport`}[U.k];return w||f(u);})(achUnlockWords);
{const rule=(k,v)=>({f:n=>ppStats(n)[k]>=v,p:n=>[Math.min(v,ppStats(n)[k]),v]});
  const s={id:'passport',n:'The Passport Office',d:'Ink pads, ledgers and luggage from the nation’s travels, kept by the passport office.',u:['pc-ivory','pc-teal','px-velvet','po-deco','pt-night','pg-rosette','pg-stars','ps-oct','ps-shield','pi-brown','pi-magenta'],fx:{tour:1},items:[
    ['pp-inkpad','The First Ink Pad','stamp','#5B2A86','c','The passport office’s first ink pad, still damp, and slightly purple to the elbow.','Collect your first entry stamp.',rule('n',1)],
    ['pp-chop','The Customs Chop','seal','#9C2B2B','u','The stamp the nation presses into every visitor’s passport, carved by hand.','Design your own entry stamp.',{f:n=>(ppStats(n).ds&4)>0}],
    ['pp-visa','A Full Visa Page','ticket','#2F6F9F','c','Ten stamps, not one of them straight.','Fill a page of your passport.',rule('full',1)],
    ['pp-trunk','A Steamer Trunk','case','#7A5230','u','Labels from twenty-five nations, and one sock.','Collect 25 entry stamps.',rule('n',25)],
    ['pp-compass','The Envoy’s Compass','compass','#335C4A','r','It points to the next embassy, whichever way you hold it.','Carry stamps from three regions.',rule('reg',3)],
    ['pp-ledger','The Consular Ledger','book','#6B4B1F','r','Every crossing, entered in a clerk’s best hand.','Collect 100 entry stamps.',rule('n',100)],
    ['pp-book','The Full Passport','crown','#A7801F','l','Two hundred stamps, and a polite request for a new book.','Fill all twenty pages.',rule('n',200)]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,n,g,c,r,l,h,q])=>{const a={id,set:s.id,n,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}

/* ── the book: shared by the Passport page and the viewer opened from a nation's page ── */
function ppWide(){try{return window.matchMedia('(min-width:760px)').matches;}catch(e){return true;}}
function ppSpread(at,wide){if(!wide)return [at];if(at<=0)return [0];if(at>=PP_SEQ-1)return [PP_SEQ-1];const l=at%2?at:at-1;return [l,l+1];}
function ppStep(at,dir,wide){if(!wide)return clamp(at+dir,0,PP_SEQ-1);const l=ppSpread(at,true)[0];return dir>0?(l===0?1:l>=PP_SEQ-3?PP_SEQ-1:l+2):(l===PP_SEQ-1?PP_SEQ-3:l<=1?0:l-2);}
function ppLabel(i){return i===0?'Cover':i===1?'Identity page':i===PP_SEQ-2?'Observations':i===PP_SEQ-1?'Back cover':'Page '+roman(i-1);}
function ppLeaf(x,d,bk,i,ctx,fresh){
  const n=x.n;
  if(i===0)return ppCoverSVG(n,d.c,{label:`Cover of the passport of ${fullName(n)}`});
  if(i===1)return ppBioSVG(n,d,{label:`Identity page of ${fullName(n)}`});
  if(i===PP_SEQ-2)return ppObsSVG(n,d);
  if(i===PP_SEQ-1)return ppBackSVG(n,d);
  const k=i-2,ids=bk.p[k]||[];return ppPageSVG(n,d,k,ids,bk.v,{tab:1,ctx,fresh,label:`Page ${k+1}: ${ids.filter(Boolean).length} stamps`});
}
function ppReduced(){try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
/* the spread to put in place once a page has finished turning, by book */
const PP_FIN={};
/* the book: the cover's colour frames the open pages like a hardcover, the page block shows on either
   side (thicker where more pages are), and pages turn in 3D around the spine */
function ppBookHTML(x,st,ctx){
  const d=ppDesign(x.n),bk=ppBook(x),wide=ppWide(),sp=ppSpread(st.at,wide),cnt=Object.keys(bk.v).length,col=(UNLOCKS[d.c.col]||{}).v||'#6b1d2a';
  const turn=st.turn,from=st.from;st.turn=0;st.from=null;
  const fresh=ctx==='p'?PP.seenAt:0,uv=!!st.uv;
  const L=i=>`<div class="pp-leaf${i===0?' is-cover':''}${i===PP_SEQ-1?' is-back':''}">${ppLeaf(x,d,bk,i,ctx,fresh)}${uv&&i>0&&i<PP_SEQ-1?ppUVSVG(x.n,i,bk):''}</div>`;
  const blank='<div class="pp-leaf pp-inboard" aria-hidden="true"></div>',face=(a,b)=>`<div class="pp-face front">${a}</div><div class="pp-face back">${b}</div>`;
  const closed=sp.length===1&&(sp[0]===0||sp[0]===PP_SEQ-1),one=sp.length===1&&!closed;
  let inner=sp.map(L).join(''),flip='',simple='';
  if(turn&&from!=null&&!ppReduced()){
    const old=ppSpread(from,wide);
    if(wide&&old.length===2&&sp.length===2){
      if(turn>0){inner=L(old[0])+L(sp[1]);flip=`<div class="pp-flip fwd">${face(L(old[1]),L(sp[0]))}</div>`;}
      else{inner=L(sp[0])+L(old[1]);flip=`<div class="pp-flip back">${face(L(old[0]),L(sp[1]))}</div>`;}
    }else if(wide&&old[0]===0&&sp.length===2){inner=blank+L(sp[1]);flip=`<div class="pp-flip fwd">${face(L(0),L(sp[0]))}</div>`;}
    else if(!wide&&old.length===1&&old[0]!==sp[0]){
      if(turn>0){inner=L(sp[0]);flip=`<div class="pp-flip1 fwd">${L(old[0])}</div>`;}else{inner=L(old[0]);flip=`<div class="pp-flip1 back">${L(sp[0])}</div>`;}
    }else simple=turn>0?' turn-n':' turn-p';
    if(flip)PP_FIN[ctx]=sp.map(L).join('');
  }
  const f=closed?0:clamp((sp[0]-1)/(PP_SEQ-3),0,1),eL=wide&&!closed?1+Math.round(7*f):0,eR=closed?(sp[0]===0?5:0):1+Math.round(7*(1-f));
  const opts=Array.from({length:PP_SEQ},(_,i)=>{const s=i>=2&&i<PP_SEQ-2?(bk.p[i-2]||[]).filter(Boolean).length:-1;return `<option value="${i}"${sp[0]===i?' selected':''}>${ppLabel(i)}${s>=0?` · ${s} ${s===1?'stamp':'stamps'}`:''}</option>`;}).join('');
  const e=st.info&&bk.v[st.info],fn=e&&findNation(st.info);
  const info=e?`<div class="pp-info" role="status"><span class="pp-info-st">${ppStampSVG(ppSnap(e),e[2])}</span><div><p class="pp-info-n">${esc(e[0])}</p><p class="hint">${e[1]?esc(regName(e[1]))+' · ':''}stamped ${esc(fmtDate(e[2]))}</p></div>${fn&&!fn.me?`<button type="button" class="btn ghost small" data-act="pp-visit" data-id="${esc(st.info)}">Visit</button>`:''}</div>`:'';
  return `<div class="pp-book${sp.length>1?' two':''}${uv?' uv':''}" data-ctx="${ctx}">
    <div class="pp-stage${closed?' closed':''}${one?' one':''}${simple}" data-ctx="${ctx}" style="--pp-board:${col}">${eL?`<span class="pp-edge l" style="width:${eL}px"></span>`:''}<div class="pp-spread">${inner}${flip}</div>${eR?`<span class="pp-edge r${closed?' cl':''}" style="width:${eR}px"></span>`:''}</div>
    <div class="pp-nav"><button type="button" class="btn ghost small" data-act="pp-turn" data-ctx="${ctx}" data-d="-1"${sp[0]<=0?' disabled':''} aria-label="Previous page">←</button><select class="input pp-jump" data-pp-jump="${ctx}" aria-label="Go to a page">${opts}</select><button type="button" class="btn ghost small" data-act="pp-turn" data-ctx="${ctx}" data-d="1"${sp[sp.length-1]>=PP_SEQ-1?' disabled':''} aria-label="Next page">→</button><button type="button" class="btn ghost small pp-uvb${uv?' on':''}" data-act="pp-uv" data-ctx="${ctx}" aria-pressed="${uv}" title="Shine an ultraviolet lamp on the pages">UV lamp</button></div>
    <p class="hint pp-count">${cnt} of ${PP_MAX} stamps${cnt?' · choose a stamp to see where it came from':''}</p>${info}</div>`;
}
function ppState(ctx){return ctx==='m'?PPV:PP;}
function ppFindX(id){if(!id||id===myId())return S.nation?{id:myId(),n:S.nation,me:true}:null;return findNation(id);}

/* the viewer for any nation's passport */
function ppViewDraw(){
  const m=document.getElementById('pp-view');if(!m)return;const x=ppFindX(PPV.id);if(!x){ppViewClose();return;}
  m.querySelector('.pp-body').innerHTML=ppBookHTML(x,PPV,'m');
}
function ppViewOpen(id,opener){
  const x=ppFindX(id);if(!x)return;ppViewClose(true);
  Object.assign(PPV,{id:x.id,at:0,info:null,opener:opener||document.activeElement,turn:0,from:null,uv:false});
  const m=document.createElement('div');m.id='pp-view';m.className='pp-modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','pp-view-h');
  m.innerHTML=`<button type="button" class="pp-scrim" data-act="pp-close" aria-label="Close the passport" tabindex="-1"></button><div class="pp-sheet"><div class="pp-sheet-h"><div><p class="eyebrow">Passport</p><h2 class="h2" id="pp-view-h">${esc(fullName(x.n))}</h2></div><button type="button" class="btn ghost small pp-x" data-act="pp-close" aria-label="Close the passport">✕</button></div><div class="pp-body"></div></div>`;
  document.body.appendChild(m);document.documentElement.classList.add('pp-lock');ppViewDraw();
  const b=m.querySelector('.pp-x');if(b)try{b.focus({preventScroll:true});}catch(e){}
}
function ppViewClose(quiet){
  const m=document.getElementById('pp-view');if(!m)return;m.remove();document.documentElement.classList.remove('pp-lock');
  const o=PPV.opener;PPV.id=null;PPV.opener=null;if(!quiet&&o&&o.isConnected)try{o.focus({preventScroll:true});}catch(e){}
}

/* ── the Passport page: the book, the designer and the editor ── */
function ppSave(fn,part){
  if(!S.nation)return;const m=clone(S.nation),d=ppDesign(S.nation);
  m.pp=ppClean(m.pp)||ppClean({});
  m.pp.c=Object.assign({},d.c,m.pp.c&&Object.fromEntries(Object.entries(m.pp.c).filter(([,v])=>v!==''&&v!=null)));
  m.pp.g=Object.assign({},d.g,m.pp.g&&Object.fromEntries(Object.entries(m.pp.g).filter(([,v])=>v!==''&&v!=null)));
  m.pp.s=Object.assign({},d.s,m.pp.s&&Object.fromEntries(Object.entries(m.pp.s).filter(([,v])=>v!==''&&v!=null)));
  fn(m.pp);if(part)m.pp.ds=(m.pp.ds||0)|part;
  commit(m);render();
}
const PP_PART={c:1,g:2,s:4};
/* whether a save changed the passport's design, for the desk's Studio task (stuSaved): the cover, the pages, the entry stamp
   or the citizen it is issued to. A save that only writes down the design the passport already had (ppSave does, when
   stamps are moved) is not one, nor are the stamps themselves and the pages' titles */
function ppDesigned(n,old){
  const D=ppDefault(old),a=n.pp||{},b=old.pp||{},v=(p,k,f)=>{const x=(p[k]||{})[f];return x===''||x==null?D[k][f]:x;};
  return ['c','g','s'].some(k=>Object.keys(D[k]).some(f=>v(a,k,f)!==v(b,k,f)))||a.hs!==b.hs;
}
function ppSet(path,val){
  const [p,f]=path.split('.');if(!PP_PART[p])return;
  const k=PP_KIND[f];if(k&&!ppU(val,k))return;
  if(f==='emb'&&!ppEmb(val))return;if(f==='wm'&&!ppWm(val))return;if(f==='ic'&&val!=='none'&&!ppIcon(val))return;
  if(typeof val==='string'&&czU(val)&&czLocked(val)){toast('Locked. '+unlockHow(val));return;}
  ppSave(pp=>{pp[p][f]=val;},PP_PART[p]);
}
function ppTile(path,id,cur,prev,name){
  const u=czU(id),lock=!!u&&czLocked(id),on=cur===id;
  return `<button type="button" data-ux-unlock="${lock?esc(id):''}" class="pp-tile${on?' on':''}${lock?' locked':''}" data-act="pp-set" data-f="${path}" data-v="${esc(id)}" aria-pressed="${on}">${prev}<span class="pp-tile-n">${esc(name||(u?u.n:id))}${lock?CZ_LOCK:''}</span>${lock?`<span class="cz-how">${esc(unlockHow(id))}</span>`:''}</button>`;
}
function ppOpt(path,val,cur,name){return `<button type="button" class="pp-opt${cur===val?' on':''}" data-act="pp-set" data-f="${path}" data-v="${esc(val)}" aria-pressed="${cur===val}">${esc(name)}</button>`;}
function ppKinds(k){const all=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k===k),has=id=>!czLocked(id);return all.filter(has).concat(all.filter(id=>!has(id)));}
/* typeface tiles: the nation's name set in each */
function ppFontTiles(path,cur,name){return `<div class="pp-tiles pp-tiles-font">${ppKinds('ppfont').map(id=>{const u=UNLOCKS[id],t=String(name||'Edictum').slice(0,12);return ppTile(path,id,cur,`<span class="pp-font" style="font-family:${u.f.replace(/"/g,'')};${u.ls?'':'letter-spacing:0;'}font-size:${(17*(u.sz||1)).toFixed(1)}px">${esc(u.uc?t.toUpperCase():t)}</span>`);}).join('')}</div>`;}
/* a UV mark as its tile shows it: a visa page in the dark, under the lamp */
function ppUvTile(n,id){const a=PP_UVART[id];return `<svg viewBox="0 0 300 420"><rect width="300" height="420" fill="#17142b"/>${a?a(n,2,rng(hash(String((n&&n.name)||'')+':uvt'))):(()=>{let ro='';for(let k=0;k<30;k++)ro+=`<ellipse cx="150" cy="215" rx="118" ry="40" transform="rotate(${k*6} 150 215)"/>`;return `<g fill="none" stroke="#59e0ff" stroke-width="1" opacity=".55">${ro}</g><text x="150" y="268" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="150" fill="none" stroke="#ff6ad5" stroke-width="2">${esc(String((n&&n.name)||'E').trim().charAt(0).toUpperCase()||'E')}</text>`;})()}</svg>`;}
function ppMini(svg,cls){return `<span class="pp-mini${cls?' '+cls:''}">${svg}</span>`;}
function ppDesignHTML(n){
  const d=ppDesign(n),t=PP.dtab,grp=(h,body,hint)=>`<div class="pp-grp"><h3 class="pp-grp-h">${h}</h3>${hint?`<p class="hint">${hint}</p>`:''}${body}</div>`;
  const covers=(over)=>ppCoverSVG(n,Object.assign({},d.c,over));
  let ctl='',prev='';
  if(t==='c'){
    const charges=ppKinds('charge');
    ctl=grp('Colour',`<div class="pp-tiles pp-tiles-sw">${ppKinds('ppcol').map(id=>ppTile('c.col',id,d.c.col,`<span class="pp-sw" style="background:${UNLOCKS[id].v}"></span>`)).join('')}</div>`)
      +grp('Material',`<div class="pp-tiles">${ppKinds('pptex').map(id=>{const sid='ppx'+(++ppSeq),[td,tx]=ppTexture(id,sid);return ppTile('c.tex',id,d.c.tex,ppMini(`<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><defs>${td}</defs><rect width="300" height="420" fill="${UNLOCKS[d.c.col].v}"/>${tx}</svg>`));}).join('')}</div>`)
      +grp('Foil',`<div class="pp-tiles pp-tiles-sw">${ppKinds('ppfoil').map(id=>{const sid='ppf'+(++ppSeq),[fd,pt]=ppFoil(id,sid);return ppTile('c.foil',id,d.c.foil,ppMini(`<svg viewBox="0 0 60 60"><defs>${fd}</defs><rect width="60" height="60" rx="6" fill="${UNLOCKS[d.c.col].v}"/><text x="30" y="41" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="30" fill="${pt}">P</text></svg>`));}).join('')}</div>`)
      +grp('Ornament',`<div class="pp-tiles">${ppKinds('pporn').map(id=>ppTile('c.orn',id,d.c.orn,ppMini(`<svg viewBox="0 0 300 420"><rect width="300" height="420" rx="10" fill="${UNLOCKS[d.c.col].v}"/>${ppOrnament(id,'#e8c766')}</svg>`,'tall'))).join('')}</div>`)
      +grp('Emblem',`<div class="pp-tiles">${ppKinds('ppemb').map(id=>ppTile('c.emb',id,d.c.emb,ppMini(`<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="8" fill="${UNLOCKS[d.c.col].v}"/>${ppEmblem(id,n,'#e8c766',60,60,96)}</svg>`))).join('')}</div>`
        +`<p class="pp-sub">Or a device from the Diplomata:</p><div class="pp-tiles">${ppKinds('ppicon').map(id=>ppTile('c.emb',id,d.c.emb,ppMini(`<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="8" fill="${UNLOCKS[d.c.col].v}"/><g transform="translate(14,14) scale(.72)">${ppIconSVG(id,'#e8c766')}</g></svg>`))).join('')}</div>`
        +`<p class="pp-sub">Or a charge from the coat of arms, struck in the foil:</p><div class="pp-tiles">${charges.map(id=>ppTile('c.emb',id,d.c.emb,ppMini(`<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="8" fill="${UNLOCKS[d.c.col].v}"/><g transform="translate(14,14) scale(.72)">${czCharge(id.slice(2),'#e8c766','rgba(0,0,0,.28)',true)}</g></svg>`))).join('')}</div>`)
      +grp('Wording',`<div class="pp-opts">${PP_WORDS.map(w=>ppOpt('c.word',w,d.c.word,w)).join('')}</div><label class="pp-lbl" for="pp-word">Or your own (up to 20 letters)</label><input class="input" id="pp-word" data-pp-text="c.word" maxlength="20" value="${esc(PP_WORDS.includes(d.c.word)?'':d.c.word)}" placeholder="For example: DOCUMENTO DI VIAGGIO">`)
      +grp('Lettering',ppFontTiles('c.fn',d.c.fn,n.name),'Five more typefaces come with a Diplomata.')
      +grp('Layout',`<div class="pp-opts">${Object.entries(PP_LAYS).map(([k,l])=>ppOpt('c.lay',k,d.c.lay,l)).join('')}</div><div class="pp-opts">${ppOpt('c.chip',1,d.c.chip,'Chip mark')}${ppOpt('c.chip',0,d.c.chip,'No chip mark')}</div>`);
    prev=`<div class="pp-leaf is-cover">${covers({})}</div>`;
  }else if(t==='g'){
    const sample={v:{},p:[[],[]]};NPC_NATIONS.slice(0,6).forEach((o,i)=>{const s=ppDesign(o).s;sample.v[o.id]=[o.name,REG.id,Date.now()-i*DAY*3,s.sh,s.bd,s.ink,s.ic,s.t1,s.t2,s.fn];sample.p[0][i]=o.id;});
    ctl=grp('Tint',`<div class="pp-tiles pp-tiles-sw">${ppKinds('pptint').map(id=>ppTile('g.tint',id,d.g.tint,`<span class="pp-sw sq" style="background:${PP_TINT[id][0]};border-color:${PP_TINT[id][1]}"></span>`)).join('')}</div>`)
      +grp('Security print',`<div class="pp-tiles">${ppKinds('pppat').map(id=>{const [bg,ink]=PP_TINT[d.g.tint];return ppTile('g.pat',id,d.g.pat,ppMini(`<svg viewBox="0 0 300 420"><rect width="300" height="420" fill="${bg}"/><g opacity=".8">${ppPagePattern(id,ink)}</g></svg>`,'tall'));}).join('')}</div>`)
      +grp('Watermark',`<div class="pp-opts">${Object.entries(PP_WM).map(([k,l])=>ppOpt('g.wm',k,d.g.wm,l)).join('')}</div><div class="pp-tiles">${ppKinds('ppwm').map(id=>{const [bg,ink]=PP_TINT[d.g.tint];return ppTile('g.wm',id,d.g.wm,ppMini(`<svg viewBox="0 0 300 420"><rect width="300" height="420" fill="${bg}"/><g transform="translate(0,0)">${ppWmBld(id,n,ink).replace(/opacity="\.1[03]?"/,'opacity=".45"')}</g></svg>`,'tall'));}).join('')}</div>`,'The Diplomata adds five more.')
      +grp('Under the UV lamp',`<div class="pp-tiles">${ppKinds('ppuv').map(id=>ppTile('g.uv',id,d.g.uv,ppMini(ppUvTile(n,id),'tall'))).join('')}</div>`,'What a border guard’s lamp shows on every page. Try it with the UV lamp on the book.')
      +grp('Holder',(h=>`<p class="hint">Issued to <b>${esc(h.given+' '+h.sur)}</b>, born ${esc(fmtDate(h.dob))}${h.place?' in '+esc(h.place):''}, a citizen chosen at random.</p><div class="pp-opts"><button type="button" class="pp-opt" data-act="pp-holder">Issue it to another citizen</button></div>`)(ppHolder(n)))
      +grp('Page numbers',`<div class="pp-opts">${Object.entries(PP_NUM).map(([k,l])=>ppOpt('g.num',k,d.g.num,l+(k==='roman'?' (I, II, III)':' (1, 2, 3)'))).join('')}</div>`);
    prev=`<div class="pp-leaf">${ppPageSVG(n,d,0,sample.p[0],sample.v,{})}</div><div class="pp-leaf">${ppBioSVG(n,d,{})}</div>`;
  }else{
    const st=Object.assign({},d.s,{nm:n.name}),charges=ppKinds('charge');
    ctl=grp('Shape',`<div class="pp-tiles">${ppKinds('ppshape').map(id=>ppTile('s.sh',id,d.s.sh,ppMini(ppStampSVG(Object.assign({},st,{sh:id}),Date.now()),'wide'))).join('')}</div>`)
      +grp('Border',`<div class="pp-tiles">${ppKinds('ppbord').map(id=>ppTile('s.bd',id,d.s.bd,ppMini(ppStampSVG(Object.assign({},st,{bd:id}),Date.now()),'wide'))).join('')}</div>`)
      +grp('Ink',`<div class="pp-tiles pp-tiles-sw">${ppKinds('ppink').map(id=>ppTile('s.ink',id,d.s.ink,`<span class="pp-sw" style="background:${PP_INK[id]}"></span>`)).join('')}</div>`)
      +grp('Device',`<div class="pp-tiles">${ppTile('s.ic','none',d.s.ic,ppMini('<svg viewBox="0 0 100 100"><path d="M30,30L70,70M70,30L30,70" stroke="currentColor" stroke-width="5"/></svg>'),'None')}${ppKinds('ppicon').map(id=>ppTile('s.ic',id,d.s.ic,ppMini(`<svg viewBox="0 0 100 100">${ppIconSVG(id,PP_INK[d.s.ink])}</svg>`))).join('')}${charges.map(id=>ppTile('s.ic',id,d.s.ic,ppMini(`<svg viewBox="0 0 100 100">${czCharge(id.slice(2),PP_INK[d.s.ink],'none',true)}</svg>`))).join('')}</div>`,'The Diplomata’s devices, and the charges you hold for your coat of arms.')
      +grp('Lettering',ppFontTiles('s.fn',d.s.fn,n.name))
      +grp('Wording',`<label class="pp-lbl" for="pp-t1">Top line (empty: your nation’s name)</label><input class="input" id="pp-t1" data-pp-text="s.t1" maxlength="24" value="${esc(d.s.t1)}" placeholder="${esc(String(n.name).toUpperCase())}">
        <p class="pp-sub">Bottom line:</p><div class="pp-opts">${PP_T2.map(w=>ppOpt('s.t2',w,d.s.t2,w)).join('')}</div><label class="pp-lbl" for="pp-t2">Or your own (up to 20 letters)</label><input class="input" id="pp-t2" data-pp-text="s.t2" maxlength="20" value="${esc(PP_T2.includes(d.s.t2)?'':d.s.t2)}">`);
    prev=`<div class="pp-stamp-big">${ppStampSVG(st,Date.now(),{label:'Your entry stamp'})}</div><p class="hint">This is the stamp other nations collect when they open your page. They keep it as it was on the day they came.</p>`;
  }
  const tabs=[['c','Cover'],['g','Pages'],['s','Entry stamp']].map(([k,l])=>`<button type="button" class="pp-opt${t===k?' on':''}" data-act="pp-dtab" data-v="${k}" aria-pressed="${t===k}">${l}</button>`).join('');
  return `<div class="pp-opts pp-dtabs">${tabs}</div><div class="pp-des"><div class="pp-ctl">${ctl}</div><div class="pp-prev">${prev}</div></div>`;
}
function ppArrangeHTML(n){
  const pp=n.pp||{},v=pp.v||{},p=pp.p||Array.from({length:PP_PAGES},()=>Array(PP_SLOTS).fill(0)),d=ppDesign(n),sel=PP.sel,cnt=Object.keys(v).length;
  const sv=sel&&p[sel.k]&&p[sel.k][sel.i],se=sv&&v[sv];
  const bar=se?`<div class="pp-bar" role="status"><p><b>${esc(se[0])}</b> · page ${roman(sel.k+1)}, place ${sel.i+1}. Choose another place to move it there; a stamp already there swaps with it.</p>
      <div class="row"><label class="pp-lbl" for="pp-move">Move to page</label><select class="input" id="pp-move" data-pp-move="1">${Array.from({length:PP_PAGES},(_,k)=>`<option value="${k}"${k===sel.k?' selected':''}>${roman(k+1)} · ${p[k].filter(Boolean).length}/10</option>`).join('')}</select>
      <button type="button" class="btn ghost small adm-danger" data-act="pp-rm">Remove</button><button type="button" class="btn ghost small" data-act="pp-unsel">Done</button></div>
      ${PP.ask===sv?`<div class="adm-ask"><p>Take the stamp of <b>${esc(se[0])}</b> out of your passport? Opening its page again stamps it anew, with today’s date.</p><div class="row"><button type="button" class="btn danger small" data-act="pp-rm-yes">Yes, remove</button><button type="button" class="btn ghost small" data-act="pp-rm-no">Keep it</button></div></div>`:''}</div>`
    :`<div class="pp-bar"><p class="hint">${cnt?'Choose a stamp, then the place where it should go. Give pages a title to group them.':'No stamps yet. Open another nation’s page to collect its entry stamp.'}</p>${cnt?`<div class="row"><span class="pp-lbl">Arrange all</span><button type="button" class="btn ghost small" data-act="pp-sort" data-v="reg">By region</button><button type="button" class="btn ghost small" data-act="pp-sort" data-v="t">By date</button><button type="button" class="btn ghost small" data-act="pp-sort" data-v="nm">By name</button><button type="button" class="btn ghost small" data-act="pp-sort" data-v="gap">Close the gaps</button></div>`:''}</div>`;
  return `${bar}<div class="pp-arr">${Array.from({length:PP_PAGES},(_,k)=>`<div class="pp-arr-p"><div class="pp-arr-h"><span class="pp-arr-no">${roman(k+1)}</span><input class="input pp-arr-t" data-pp-title="${k}" maxlength="30" value="${esc((pp.l||[])[k]||'')}" placeholder="Page title" aria-label="Title of page ${k+1}"><span class="hint">${p[k].filter(Boolean).length}/10</span></div>${ppPageSVG(n,d,k,p[k],v,{edit:1,sel,label:`Page ${k+1}`})}</div>`).join('')}</div>`;
}
function ppSlotClick(k,i){
  const n=S.nation;if(!n)return;const p=(n.pp&&n.pp.p)||[];const here=p[k]&&p[k][i];
  if(!PP.sel){if(here){PP.sel={k,i};PP.ask=null;render();}return;}
  if(PP.sel.k===k&&PP.sel.i===i){PP.sel=null;PP.ask=null;render();return;}
  const a=PP.sel;PP.sel=null;PP.ask=null;
  ppSave(pp=>{const t=pp.p[k][i];pp.p[k][i]=pp.p[a.k][a.i];pp.p[a.k][a.i]=t||0;});
}
function ppSort(how){
  ppSave(pp=>{
    const ids=[];for(const r of pp.p)for(const id of r)if(id)ids.push(id);
    const v=pp.v,nm=id=>String(v[id][0]).toLowerCase();
    if(how==='reg')ids.sort((a,b)=>(v[a][1]||'').localeCompare(v[b][1]||'')||nm(a).localeCompare(nm(b)));
    else if(how==='t')ids.sort((a,b)=>v[a][2]-v[b][2]);
    else if(how==='nm')ids.sort((a,b)=>nm(a).localeCompare(nm(b)));
    pp.p=Array.from({length:PP_PAGES},(_,k)=>Array.from({length:PP_SLOTS},(_,i)=>ids[k*PP_SLOTS+i]||0));
  });
}
VIEWS_EXT.passport=now=>{
  const n=S.nation;if(!n)return '';const st=ppStats(n),me={id:myId(),n,me:true},t=PP.tab;
  const tabs=[['book','Book'],['design','Design'],['arrange','Arrange']].map(([k,l])=>`<button type="button" class="pp-tab${t===k?' on':''}" data-act="pp-tab" data-v="${k}" aria-pressed="${t===k}">${l}</button>`).join('');
  return `<header class="vh"><p class="eyebrow">Passport office of ${esc(n.name)}</p><h1>Your passport</h1>
    <p>${st.n} of ${PP_MAX} stamps${st.full?` · ${st.full} full ${st.full===1?'page':'pages'}`:''} · ${ppCredits(n)} of ${PP_CREDITS} land credits earned${ppCredits(n)<PP_CREDITS?` (the next at ${(ppCredits(n)+1)*PP_CREDIT_EVERY} stamps)`:''}. Open another nation’s page to collect its entry stamp: it goes in the first free place, and you choose where it stays. Richer covers, inks and prints unlock with the Passport achievements, the Passport Office in the museum and a Diplomata in one of your cities.</p></header>
    <div class="pp-tabs">${tabs}</div>
    ${t==='design'?ppDesignHTML(n):t==='arrange'?ppArrangeHTML(n):ppBookHTML(me,PP,'p')}`;
};
NATION_SECTIONS.push(nvTag('honours',(x,now)=>{
  const n=x&&x.n;if(!n||n!==S.nation)return '';const d=ppDesign(n),st=ppStats(n);
  return `<section class="section pp-sec"><div class="pp-sec-in"><button type="button" class="pp-sec-cv" data-act="go" data-v="passport" aria-label="Open your passport">${ppCoverSVG(n,d.c)}</button><div><h2 class="h2">Passport</h2>
    <p class="hint">${st.n?`${st.n} of ${PP_MAX} stamps, from ${st.reg===1?'one region':st.reg+' regions'}.`:'No stamps yet. Open another nation’s page to collect its entry stamp.'} Design its cover and pages, and the stamp other nations collect from you.</p>${ppWhoHTML(now)}
    <div class="row"><button type="button" class="btn ghost" data-act="go" data-v="passport">Open your passport</button><button type="button" class="btn ghost" data-act="pp-design">Design it</button></div></div></div></section>`;
}));
vsAdd('pp',(x,now)=>{
  const n=x&&x.n;if(!n||x.me)return '';const d=ppDesign(n),mine=S.nation&&S.nation.pp&&S.nation.pp.v&&S.nation.pp.v[x.id],bk=ppBook(x),k=Object.keys(bk.v).length;
  let where='';if(mine){const p=S.nation.pp.p||[];for(let i=0;i<p.length;i++)if(p[i].includes(x.id))where=` on page ${roman(i+1)}`;}
  const th=PP.just===x.id;if(th)PP.just=null;
  return `<section class="pp-visit"><span class="pp-visit-st${th?' thump':''}">${ppStampSVG(Object.assign({},mine?ppSnap(mine):d.s,{nm:n.name}),mine?mine[2]:now,{label:`Entry stamp of ${n.name}`})}</span>
    <div><p class="eyebrow">Passport</p><p class="pp-visit-n">Entry stamp of ${esc(n.name)}</p><p class="hint">${mine?`In your passport since ${esc(fmtDate(mine[2]))}${where}.`:!S.nation||OBS?'':ppCount(S.nation)>=PP_MAX?'Your passport is full: make room to collect it.':'Stamping your passport…'} Their passport holds ${k} ${k===1?'stamp':'stamps'}.</p></div>
    <div class="row"><button type="button" class="btn ghost" data-act="pp-view" data-id="${esc(x.id)}">View passport</button></div></section>`;
});
HELP_EXT.push({k:'passport',t:'The passport',body:()=>`<p>Every nation has a passport: a cover, an identity page and twenty pages for entry stamps, ten to a page. Opening another nation’s page stamps that nation’s entry stamp into yours, with the date, up to ${PP_MAX} stamps. Every ${PP_CREDIT_EVERY} stamps earn a land credit for the map, ${PP_CREDITS} for a full book. Other regions cannot be visited, so a passport fills with the nations of your region, and of the regions you move through.</p>
  <p>On the Passport page you can turn the pages, design the cover, the pages and the entry stamp other nations collect from you, and choose which page and place each stamp has. The same designer is in Customise, under Passport. Richer colours, materials, foils, prints, shapes and inks unlock with the Passport & travel achievements and the Passport Office set in the museum, and a Diplomata in one of your cities adds five typefaces, eight devices, five page prints and five watermarks (and 3% more immigrants). Every nation’s page has <b>View passport</b>.</p>${`<p><button class="btn ghost" data-act="go" data-v="passport">Open your passport</button></p>`}`});

/* ── input ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(!/^pp-/.test(a))return;
  if(a==='pp-view'){ppViewOpen(el.dataset.id,el);return;}
  if(a==='pp-close'){ppViewClose();return;}
  if(a==='pp-design'){PP.tab='design';go('passport');return;}
  if(a==='pp-tab'){PP.tab=el.dataset.v;PP.sel=null;PP.ask=null;render();return;}
  if(a==='pp-dtab'){PP.dtab=el.dataset.v;render();return;}
  if(a==='pp-turn'){const st=ppState(el.dataset.ctx),d=+el.dataset.d;st.from=st.at;st.at=ppStep(st.at,d,ppWide());st.turn=d;st.info=null;if(el.dataset.ctx==='m')ppViewDraw();else render();return;}
  if(a==='pp-holder'){ppSave(pp=>{pp.hs=Math.floor(Math.random()*2147483647);});return;}
  if(a==='pp-uv'){const st=ppState(el.dataset.ctx);st.uv=!st.uv;if(el.dataset.ctx==='m')ppViewDraw();else render();return;}
  if(a==='pp-st'){const st=ppState(el.dataset.ctx);st.info=st.info===el.dataset.id?null:el.dataset.id;if(el.dataset.ctx==='m')ppViewDraw();else render();return;}
  if(a==='pp-visit'){const id=el.dataset.id;ppViewClose(true);PP.info=null;S.visit=id;S.view='visit';S.relMsg=null;S.confirmWar=null;render();window.scrollTo(0,0);return;}
  if(a==='pp-set'){const f=el.dataset.f,v=el.dataset.v;ppSet(f,f==='c.chip'?+v:v);return;}
  if(a==='pp-slot'){ppSlotClick(+el.dataset.k,+el.dataset.i);return;}
  if(a==='pp-unsel'){PP.sel=null;PP.ask=null;render();return;}
  if(a==='pp-rm'){const p=S.nation&&S.nation.pp&&S.nation.pp.p,s=PP.sel;if(p&&s)PP.ask=p[s.k][s.i];render();return;}
  if(a==='pp-rm-no'){PP.ask=null;render();return;}
  if(a==='pp-rm-yes'){const s=PP.sel,id=PP.ask;PP.sel=null;PP.ask=null;if(!s||!id)return;PP.tried.delete(id);ppSave(pp=>{for(const r of pp.p)for(let i=0;i<r.length;i++)if(r[i]===id)r[i]=0;delete pp.v[id];});toast('The stamp was removed from your passport.');return;}
  if(a==='pp-sort'){ppSort(el.dataset.v);return;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.dataset)return;
  if(t.dataset.ppJump){const st=ppState(t.dataset.ppJump),to=+t.value;st.turn=to>st.at?1:-1;st.from=st.at;st.at=to;st.info=null;if(t.dataset.ppJump==='m')ppViewDraw();else render();return;}
  if(t.dataset.ppText){const [p,f]=t.dataset.ppText.split('.'),max=f==='t1'?24:20,v=czText(t.value,max).toUpperCase();ppSave(pp=>{pp[p][f]=v||(f==='t2'?'ADMITTED':f==='word'?'PASSPORT':'');},PP_PART[p]);return;}
  if(t.dataset.ppTitle!==undefined&&t.dataset.ppTitle!==''){const k=+t.dataset.ppTitle;ppSave(pp=>{pp.l[k]=czText(t.value,30);});return;}
  if(t.dataset.ppMove){const s=PP.sel,k=+t.value;if(!s||!S.nation||k===s.k)return;const p=S.nation.pp.p,at=p[k].findIndex(x=>!x);
    if(at<0){toast(`Page ${roman(k+1)} is full: choose a stamp there to swap with.`);return;}PP.sel=null;PP.ask=null;ppSave(pp=>{pp.p[k][at]=pp.p[s.k][s.i];pp.p[s.k][s.i]=0;});return;}
});
document.addEventListener('keydown',e=>{
  const m=document.getElementById('pp-view');
  if(m){if(e.key==='Escape'){e.stopPropagation();e.preventDefault();ppViewClose();return;}
    if(e.key==='Tab'){navTrap(e,m.querySelector('.pp-sheet'));return;}
    if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!(e.target&&/SELECT|INPUT|TEXTAREA/.test(e.target.tagName))){e.preventDefault();e.stopPropagation();const d=e.key==='ArrowRight'?1:-1;PPV.from=PPV.at;PPV.at=ppStep(PPV.at,d,ppWide());PPV.turn=d;PPV.info=null;ppViewDraw();return;}}
  const t=e.target;if((e.key==='Enter'||e.key===' ')&&t&&t.getAttribute&&/^pp-(st|slot)$/.test(t.getAttribute('data-act')||'')){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
},true);
document.addEventListener('animationend',e=>{
  if(!/^ppFlip/.test(e.animationName||''))return;const sp=e.target.closest&&e.target.closest('.pp-spread'),st=sp&&sp.closest('.pp-stage');if(!st)return;
  const ctx=st.dataset.ctx,f=PP_FIN[ctx];if(f!=null){sp.innerHTML=f;delete PP_FIN[ctx];}
});
{let raf=0,cur=null,px=0,py=0;
  document.addEventListener('pointermove',e=>{const s=e.target.closest&&e.target.closest('.pp-stage');if(cur&&cur!==s){cur.classList.remove('lit');cur=null;}if(!s)return;cur=s;px=e.clientX;py=e.clientY;
    if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!cur)return;const r=cur.getBoundingClientRect();cur.style.setProperty('--gx',(((px-r.left)/r.width)*2-1).toFixed(3));cur.style.setProperty('--gy',(((py-r.top)/r.height)*2-1).toFixed(3));cur.classList.add('lit');});},{passive:true});}
