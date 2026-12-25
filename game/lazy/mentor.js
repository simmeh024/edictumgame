/* ───────── the Mentor Desk: its pages (a lazy page; docs/mentors.md, docs/game-source.md › Lazy pages) ─────────
   Get help (#gethelp: the mentors online now, a help request, the player's own requests, the application to become a
   mentor), the Mentor Desk's own tabs (#mentors: the queue, Mine, the questions in the chats and on the boards, the
   figures, the tour; for ambassadors the second opinions, every mentor and the applications) and the admin portal's
   Support › Mentors (mtaView), with the buttons and the forms only these pages draw. Only the players who open one of
   them need it, so it is not in the game's script: the game fetches this file the first time one is shown
   (lzMod('mentor')). The game keeps what must work without it (game/parts/js/1190-mentor-desk.js): the listeners and
   MTR, the pills and roles, the frame the desk and the ambassador's round draw in (mtrFrame) and its buttons, the menu,
   the chat's (!) and Take it, the board's marks, the bell, the letters, the admin portal's roles and the requests to
   the server (mtrDo, mtrDeskLoad, mtaLoad). G is what the game lends this file (LZ_API.mentor, in
   game/parts/js/2026-12-14-mentor-lazy.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).mentor = function (G) {
  'use strict';
  const { S, MTR, SUP, RGC, REG, REG_BY_ID, DAY, PV, OBS, AMB_PILL, MOD_PILL, STAFF_PILL, MT_TOPICS, MT_TEAM, MT_TOPIC, MT_OPEN_MAX, MT_OPEN_ST, MT_ST, MT_X, MT_LANGS, MT_ONLINE, MT_TABS, MT_AMB_TABS, esc, rel, fmtDate, fmtTime, uiLang, myId, findNation, regName, rgsOf, rgcRoleIc, isAmbId, isMentorId, mentorPillOf, render, go, toast, admShell, admSkel, civicRegistered, scLinked, supApi, supRefresh, supRedraw, mtrNow, mtrName, mtrLangW, mtrMonthKey, mtrLastMonth, mtrMonthW, mtrAmb, mtrOnline, mtrQueue, mtrHeld, mtrSecond, mtrChatQs, mtrFrame, mtrDo, mtrDeskLoad, mtaLoad } = G;
/* ── Get help (#gethelp) ── */
const mtrLinked=()=>{try{return typeof scLinked==='function'?!!scLinked():!!civicRegistered();}catch(e){return false;}};
function mtrOpenMine(){return MTR.mine.filter(r=>MT_OPEN_ST.includes(r.st));}
/* a mentor's name with their pill, or the team's */
function mtrWho(id,nm,r){const p=r==='admin'?STAFF_PILL:r==='mod'?MOD_PILL:r==='amb'?AMB_PILL:r==='mentor'?mentorPillOf(id):'';return `<b>${esc(nm||mtrName(id))}</b>${p?' '+rgcRoleIc(p):''}`;}
function mtrTopicSelect(id,cur,team){
  return `<select class="input" id="${id}" data-mtr-f="topic">${MT_TOPICS.map(([k,l])=>`<option value="${k}"${cur===k?' selected':''}>${esc(l)}</option>`).join('')}
    ${team?`<optgroup label="These go to the Edictum team">${MT_TEAM.map(([k,l])=>`<option value="${k}"${cur===k?' selected':''}>${esc(l)}</option>`).join('')}</optgroup>`:''}</select>`;
}
function mtrThread(r,mentor){
  const me=myId(),rows=r.msgs.length?r.msgs:[{a:'p',by:r.by,nm:r.nm,x:r.x,t:r.t}];
  return `<ol class="mtr-th">${rows.map(m=>{
    if(m.a==='s')return `<li class="mtr-ms s"><p>${esc(m.x)}</p><time>${esc(rel(m.t))}</time></li>`;
    const mine=m.by===me||(m.a==='p'&&r.by===me),who=m.a==='p'?(mine?'You':esc(r.nm)):mine?'You':mtrWho(m.by,m.nm,m.r||r.mr||'mentor');
    return `<li class="mtr-ms ${m.a}${mine?' me':''}"><p class="mtr-ms-h">${who} <time title="${esc(fmtDate(m.t)+', '+fmtTime(m.t))}">${esc(rel(m.t))}</time></p><p class="mtr-ms-x">${esc(m.x)}</p></li>`;}).join('')}</ol>`;
}
function mtrStChip(r){const k=r.st==='claimed'&&r.aw==='p'?'answered':r.st;const cls={open:'warn',claimed:'on',answered:'ok',amb:'on',team:'warn',solved:'ok',closed:''}[k]||'';
  return `<span class="chip ${cls}">${esc(r.st==='claimed'&&r.mnm?r.mnm+' is on it':MT_ST[k])}</span>`;}
function mtrMineCard(r){
  const open=MT_OPEN_ST.includes(r.st),i=esc(r.id),f=MTR.rx[r.id]||'',ask=MTR.ask&&MTR.ask.id===r.id?MTR.ask:null,busy=!!MTR.busy;
  const head=`<p class="mtr-rq-h"><span class="chip">${esc(MT_TOPIC[r.topic]||'Help')}</span>${mtrStChip(r)}<span class="hint">asked ${esc(rel(r.t))}</span></p>`;
  let foot='';
  if(r.st==='team')foot=`<p class="hint">The Edictum team has it now${r.esc&&r.esc.auto?', as no mentor answered within a day':''}. Their answer comes back on the Help page, under Your tickets.</p>`;
  else if(r.st==='solved')foot=`<p class="hint">Solved ${esc(rel(r.sv||r.la))}.${r.th?` You thanked ${esc(r.mnm||'your mentor')}.`:''}</p>`;
  else if(open){
    const can=r.st!=='open'||r.msgs.length<12;
    foot=`${ask&&ask.k==='solve'?`<div class="mtr-ask"><p>Did it help? You can thank ${esc(r.mnm||'your mentor')}: it counts towards Mentor of the Month.</p>
        <label class="mtr-chk"><input type="checkbox" data-mtr-f="thank" data-id="${i}"${ask.thank!==false?' checked':''}${r.mnm?'':' disabled'}> Thank ${esc(r.mnm||'your mentor')}</label>
        <label class="lbl" for="mtr-tx-${i}">A word of thanks (optional)</label><input class="input" id="mtr-tx-${i}" data-mtr-f="tx" data-id="${i}" maxlength="300" value="${esc(ask.tx||'')}">
        <div class="row"><button type="button" class="btn small" data-mtr="solve-yes" data-id="${i}"${busy?' disabled':''}>Mark it solved</button><button type="button" class="btn ghost small" data-mtr="ask-no">Not yet</button></div></div>`
      :ask&&ask.k==='report'?`<div class="mtr-ask"><p>Report ${esc(r.mnm||'this mentor')} to the Edictum team? Say what went wrong. The team reads the whole conversation.</p>
        <label class="lbl" for="mtr-rp-${i}">What happened</label><textarea class="input" id="mtr-rp-${i}" data-mtr-f="rp" data-id="${i}" rows="3" maxlength="600">${esc(ask.x||'')}</textarea>
        <div class="row"><button type="button" class="btn small danger" data-mtr="report-yes" data-id="${i}"${busy?' disabled':''}>Send the report</button><button type="button" class="btn ghost small" data-mtr="ask-no">Cancel</button></div></div>`
      :ask&&ask.k==='close'?`<div class="mtr-ask"><p>Withdraw this request? Nobody will answer it any more.</p><div class="row"><button type="button" class="btn small" data-mtr="close-yes" data-id="${i}"${busy?' disabled':''}>Withdraw it</button><button type="button" class="btn ghost small" data-mtr="ask-no">Keep it</button></div></div>`
      :`${can?`<label class="lbl" for="mtr-re-${i}">${r.st==='open'?'Add to your question':'Write back'}</label><textarea class="input" id="mtr-re-${i}" data-mtr-f="re" data-id="${i}" rows="2" maxlength="${MT_X}">${esc(f)}</textarea>`:''}
        <div class="row">${can?`<button type="button" class="btn small" data-mtr="reply" data-id="${i}"${busy||!f.trim()?' disabled':''}>Send</button>`:''}${r.m||r.at?`<button type="button" class="btn ghost small" data-mtr="solve" data-id="${i}">It is solved</button>`:''}<button type="button" class="btn ghost small" data-mtr="close" data-id="${i}">Withdraw</button>${r.m?`<button type="button" class="linkish small" data-mtr="report" data-id="${i}">Report this mentor</button>`:''}</div>`}`;
  }
  return `<li class="mtr-rq${r.aw==='p'&&r.st==='answered'?' new':''}" id="mtr-rq-${i}">${head}${mtrThread(r,false)}${foot}</li>`;
}
function mtrApplyHTML(){
  const n=S.nation,me=myId(),a=MTR.app,f=MTR.af,busy=!!MTR.busy;
  if(isMentorId(me)||isAmbId(me)||S.isOwner)return `<p>You are ${S.isOwner?'on the Edictum team':isAmbId(me)?'an Edictum Ambassador':'an Edictum Mentor'} already: the <button type="button" class="linkish" data-act="go" data-v="mentors">Mentor Desk</button> is yours.</p>`;
  if(!MTR.appRead)return `<p class="hint">Reading your application…</p>`;
  if(a&&a.st==='new')return `<p><span class="chip on">Under review</span> You applied ${esc(rel(a.t))}. An admin reads every application and answers by letter, with the reason, whichever way it goes.</p>
    <div class="row"><button type="button" class="btn ghost small" data-mtr="withdraw"${busy?' disabled':''}>Withdraw my application</button></div>`;
  const wait=a&&a.st==='declined'?a.dt+30*DAY-mtrNow():0;
  if(wait>0)return `<p><span class="chip">Not this time</span> Your application was declined ${esc(rel(a.dt))}${a.reason?`: “${esc(a.reason)}”`:''}. You can apply again in ${Math.ceil(wait/DAY)} days.</p>`;
  if(!mtrLinked())return `<p>Mentors answer other players’ questions in the game, and wear the light blue Edictum Mentor pill. A mentor needs a linked sign-in account, so the team knows who they are.</p>
    <div class="row"><button type="button" class="btn small" data-act="go" data-v="settings">Link an account in Settings</button></div>`;
  if(!f.lang)f.lang=[uiLang()==='fr'?'fr':'en'];
  if(!MTR.applyOpen)return `<p>Mentors answer other players’ questions in the game, and wear the light blue Edictum Mentor pill. You need no special powers, only patience and a good grasp of the game. An admin reads every application.</p>
    <div class="row"><button type="button" class="btn small" data-mtr="apply-open">Apply to become a mentor</button></div>`;
  return `<form class="mtr-form" id="mtr-apply" data-mtr-form="apply">
    <label class="lbl" for="mtr-a-why">Why would you like to be a mentor?</label><textarea class="input" id="mtr-a-why" data-mtr-a="why" rows="3" maxlength="600" required>${esc(f.why)}</textarea>
    <label class="lbl" for="mtr-a-exp">What do you know well in Edictum?</label><textarea class="input" id="mtr-a-exp" data-mtr-a="exp" rows="3" maxlength="600" placeholder="For example: trade, war, the Assembly, Customise" required>${esc(f.exp)}</textarea>
    <label class="lbl" for="mtr-a-when">When are you usually around?</label><input class="input" id="mtr-a-when" data-mtr-a="when" maxlength="200" placeholder="For example: weekday evenings, Central European time" value="${esc(f.when)}" required>
    <fieldset class="mtr-langs"><legend class="lbl">Languages you can answer in</legend>${MT_LANGS.map(([k,l])=>`<label class="mtr-chk"><input type="checkbox" data-mtr-a="lang" value="${k}"${f.lang.includes(k)?' checked':''}> ${l}</label>`).join('')}</fieldset>
    <p class="hint">Your nation (${esc(n?n.name:'')}) and your answers go to the admins. A mentor has no moderation powers: the team keeps those.</p>
    <div class="row"><button type="submit" class="btn small"${busy?' disabled':''}>${MTR.busy==='apply'?'Sending…':'Send my application'}</button><button type="button" class="btn ghost small" data-mtr="apply-close">Cancel</button></div></form>`;
}
function mtrHelpView(){
  const n=S.nation,now=mtrNow(),me=myId(),live=S.mode==='world'&&!OBS&&!PV,f=MTR.f,open=mtrOpenMine(),busy=!!MTR.busy;
  if(!f.lang)f.lang=uiLang()==='fr'?'fr':'en';
  const on=mtrOnline(now).filter(o=>o.uid!==me),team=MT_TEAM.find(x=>x[0]===f.topic),to=f.to&&on.find(o=>o.uid===f.to);
  if(f.to&&!to)f.to='';
  const head=`<header class="vh"><p class="eyebrow">How to play</p><h1>Get help</h1><p>Mentors are players who know the game well and answer questions, often within minutes. Ask anything about playing. Payments, your account and bugs go to the Edictum team.</p></header>`;
  if(!live)return head+`<section class="section"><p>Asking a mentor needs a connection to the game. ${S.mode==='local'?'This nation is saved only in this browser.':''}</p></section>`;
  const urgent=on.length?`<section class="section mtr mtr-urgent" aria-labelledby="mtr-urg-h"><h2 id="mtr-urg-h">Need urgent help? These mentors are online now</h2>
      <ul class="mtr-on">${on.slice(0,12).map(o=>`<li><span class="mtr-dot" aria-hidden="true"></span><span class="mtr-on-n">${mtrWho(o.uid,o.nm,o.r)}<span class="hint">${esc(mtrLangW(o.lang))}${o.reg?' · '+esc(regName(o.reg)):''}</span></span>
        <button type="button" class="btn small${f.to===o.uid?'':' ghost'}" data-mtr="ask-to" data-id="${esc(o.uid)}" aria-pressed="${f.to===o.uid}">${f.to===o.uid?'Asking '+esc(o.nm):'Ask '+esc(o.nm)}</button></li>`).join('')}</ul>
      <p class="hint">Your question goes straight to the mentor you choose. Nobody else answers it while they have it.</p></section>`
    :`<section class="section mtr mtr-urgent none"><h2>No mentor is online just now</h2><p>Send a help request below: the first mentor on duty takes it, and you hear in the bell when they answer. If nobody has answered within a day, it goes to the Edictum team.</p></section>`;
  const full=open.length>=MT_OPEN_MAX;
  const form=`<section class="section mtr" aria-labelledby="mtr-ask-h"><h2 id="mtr-ask-h">${to?'Ask '+esc(to.nm):'Send a help request'}</h2>
    ${to?`<p class="mtr-to">To ${mtrWho(to.uid,to.nm,to.r)} <button type="button" class="linkish small" data-mtr="ask-to" data-id="">Ask any mentor instead</button></p>`:''}
    <form class="mtr-form" id="mtr-ask" data-mtr-form="ask">
      <label class="lbl" for="mtr-topic">What is it about?</label>${mtrTopicSelect('mtr-topic',f.topic,true)}
      ${team?`<p class="mtr-team">Mentors cannot help with this one: the Edictum team can, and only they can see your account. A ticket goes to them, and their answer comes back on the Help page.</p>
        <div class="row"><button type="button" class="btn small" data-mtr="team" data-k="${team[0]}">Write to the Edictum team</button></div>`
      :`<label class="lbl" for="mtr-x">Your question</label><textarea class="input" id="mtr-x" data-mtr-f="x" rows="4" maxlength="${MT_X}" placeholder="What are you trying to do, and what happens instead?">${esc(f.x)}</textarea>
      <label class="lbl" for="mtr-lang">Answer me in</label><select class="input mtr-lang" id="mtr-lang" data-mtr-f="lang">${MT_LANGS.map(([k,l])=>`<option value="${k}"${f.lang===k?' selected':''}>${l}</option>`).join('')}</select>
      <div class="row"><button type="submit" class="btn"${busy||full||!f.x.trim()?' disabled':''}>${MTR.busy==='ask'?'Sending…':to?'Ask '+esc(to.nm):'Send to the mentors'}</button><span class="hint">${open.length} of ${MT_OPEN_MAX} open</span></div>
      ${full?`<p class="err">You have ${MT_OPEN_MAX} requests open, the most at once. Mark one solved or withdraw it to ask another.</p>`:''}`}
    </form>${MTR.err&&!MTR.applyOpen?`<p class="err" role="alert">${esc(MTR.err)}</p>`:''}</section>`;
  const mine=MTR.mine.filter(r=>MT_OPEN_ST.includes(r.st)||now-r.la<14*DAY);
  const list=`<section class="section mtr" aria-labelledby="mtr-mine-h"><h2 id="mtr-mine-h">Your requests</h2>${mine.length?`<ol class="mtr-rqs">${mine.map(mtrMineCard).join('')}</ol>`:'<p class="hint">Nothing yet. Your questions and their answers stay here for two weeks.</p>'}</section>`;
  const apply=`<section class="section mtr" aria-labelledby="mtr-app-h"><h2 id="mtr-app-h">Become a mentor</h2>${mtrApplyHTML()}${MTR.err&&MTR.applyOpen?`<p class="err" role="alert">${esc(MTR.err)}</p>`:''}</section>`;
  return head+urgent+form+list+apply;
}
/* the support ticket form, from Get help: the topic chosen, and why it is the team's */
function mtrTeam(k){
  const t=MT_TEAM.find(x=>x[0]===k)||MT_TEAM[2];
  const lead=k==='shop'?'About payments or the Shop. Only the team can see your purchases.':k==='account'?'About your account, signing in or a lost save. Only the team can see your account.':k==='report'?'Reporting a player. Say who it is and what happened.':'Something is broken. Say what you did and what happened.';
  supApi().then(api=>{if(!api){toast('Support tickets need a connection to the game.');return;}
    api.open({name:S.nation?S.nation.name:'',reg:S.nation?REG.id:'',topic:t[2],lead,onSent:()=>{try{SUP.msg={};supRefresh().then(()=>supRedraw());}catch(e){}}});});
}

/* ── the Mentor Desk (#mentors) ── */
/* the queue as the desk shows it: one's own open requests too, at the end, to be seen but not taken (2026-12-05: a
   mentor or the owner trying Get help, or a support ticket about playing, saw nothing arrive); the counts leave them out */
function mtrQueueShown(){const me=myId();return mtrQueue().concat(MTR.queue.filter(r=>r.st==='open'&&r.by===me).sort((a,b)=>a.t-b.t));}
const MT_TOUR=[['Welcome to the Mentor Desk','Players ask here for help with the game, and you answer. Nothing on this desk takes anything away from anybody: mentors have no moderation powers.'],
  ['The queue','New requests wait in Queue, those in your languages first. Take one and it is yours: nobody else answers it while you have it. If you have not answered within 12 hours, it goes back to the queue.'],
  ['Answering','Write as yourself, kindly and plainly. When you cannot help, Ask an ambassador for a second opinion, or Send to the team (payments, accounts, bugs and reports are always theirs).'],
  ['Questions','Players also ask in the chats and on the Community Board. A line that asks for help shows a (!). Take it, and answer there.'],
  ['On duty','Switch on duty when you have a few minutes. Players see who is online on Get help, and can ask you directly. Thanks count towards Mentor of the Month.']];
function mtrTourHTML(){const i=Math.max(1,Math.min(MT_TOUR.length,MTR.tour))-1,[h,x]=MT_TOUR[i];
  return `<aside class="mtr-tour" aria-label="A tour of the Mentor Desk"><p class="eyebrow">A tour · ${i+1} of ${MT_TOUR.length}</p><h2>${esc(h)}</h2><p>${esc(x)}</p>
    <div class="row">${i?'<button type="button" class="btn ghost small" data-mtr="tour" data-v="-1">Back</button>':''}${i<MT_TOUR.length-1?'<button type="button" class="btn small" data-mtr="tour" data-v="1">Next</button>':'<button type="button" class="btn small" data-mtr="tour" data-v="0">Start answering</button>'}<button type="button" class="linkish small" data-mtr="tour" data-v="0">Close the tour</button></div></aside>`;}
function mtrReqCard(r,mode){
  const me=myId(),i=esc(r.id),busy=!!MTR.busy,f=MTR.rx[r.id]||'',ask=MTR.ask&&MTR.ask.id===r.id?MTR.ask:null,amb=mtrAmb();
  const asker=r.reg===REG.id&&findNation(r.by)?`<button type="button" class="linkish" data-act="visit" data-id="${esc(r.by)}">${esc(r.nm)}</button>`:esc(r.nm);
  const head=`<p class="mtr-rq-h"><span class="chip">${esc(MT_TOPIC[r.topic]||'Help')}</span><span class="chip">${r.lang==='fr'?'Français':'English'}</span>${mode==='mine'?mtrStChip(r):''}
    <span class="mtr-rq-w">${asker}${r.reg&&r.reg!==REG.id?` <span class="hint">of ${esc(regName(r.reg))}</span>`:''}</span><span class="hint">${esc(rel(r.t))}${r.src==='chat'?' · from the chat':r.src==='urgent'?' · asked you directly':r.src==='ticket'?' · a support ticket about playing':''}</span></p>`;
  const escd=r.esc&&r.st==='amb'?`<p class="mtr-esc">Asked for a second opinion by <b>${esc(r.esc.nm||'a mentor')}</b>: “${esc(r.esc.why)}”</p>`:'';
  let acts='';
  if((mode==='queue'||mode==='second')&&r.by===me)acts=`<p class="hint mtr-own">Your own request: another mentor or ambassador will take it.</p>`;
  else if(mode==='queue'||mode==='second')acts=`<div class="row"><button type="button" class="btn small" data-mtr="take" data-id="${i}"${busy?' disabled':''}>Take it</button>${amb?mtrAssignHTML(r):''}</div>`;
  else if(ask&&(ask.k==='amb'||ask.k==='team'))acts=`<div class="mtr-ask"><p>${ask.k==='amb'?'Ask an ambassador to take this one. Say what you tried, so they need not start again.':'Send this to the Edictum team? They get the whole conversation as a support ticket, and answer the player there.'}</p>
      <label class="lbl" for="mtr-why-${i}">Why (at least a few words)</label><textarea class="input" id="mtr-why-${i}" data-mtr-f="why" data-id="${i}" rows="2" maxlength="400">${esc(ask.why||'')}</textarea>
      <div class="row"><button type="button" class="btn small" data-mtr="esc-yes" data-id="${i}" data-v="${ask.k}"${busy||String(ask.why||'').trim().length<10?' disabled':''}>${ask.k==='amb'?'Ask an ambassador':'Send to the team'}</button><button type="button" class="btn ghost small" data-mtr="ask-no">Cancel</button></div></div>`;
  else acts=`<label class="lbl" for="mtr-an-${i}">Your answer</label><textarea class="input" id="mtr-an-${i}" data-mtr-f="re" data-id="${i}" rows="3" maxlength="${MT_X}">${esc(f)}</textarea>
      <div class="row"><button type="button" class="btn small" data-mtr="answer" data-id="${i}"${busy||!f.trim()?' disabled':''}>Send the answer</button><button type="button" class="btn ghost small" data-mtr="release" data-id="${i}"${busy?' disabled':''}>Give it back</button>${amb?'':`<button type="button" class="btn ghost small" data-mtr="esc" data-v="amb" data-id="${i}">Ask an ambassador</button>`}<button type="button" class="btn ghost small" data-mtr="esc" data-v="team" data-id="${i}">Send to the team</button>${amb?mtrAssignHTML(r):''}</div>`;
  return `<li class="mtr-rq${mode==='mine'&&r.aw==='m'?' new':''}" id="mtr-rq-${i}">${head}${escd}${mtrThread(r,true)}${acts}</li>`;
}
/* an ambassador gives a request to a mentor on duty (or any mentor) */
function mtrAssignHTML(r){
  const me=myId(),on=new Set(mtrOnline().map(o=>o.uid)),opts=[...MTR.mentors.keys()].filter(id=>id!==me&&id!==r.m&&id!==r.by).sort((a,b)=>on.has(b)-on.has(a));
  if(!opts.length)return '';
  return `<label class="u-sr" for="mtr-as-${esc(r.id)}">Give it to</label><select class="input mtr-as" id="mtr-as-${esc(r.id)}" data-mtr-f="assign" data-id="${esc(r.id)}"><option value="">Give it to…</option>${opts.slice(0,60).map(id=>`<option value="${esc(id)}">${esc(mtrName(id))}${on.has(id)?' · online':''}</option>`).join('')}</select>`;
}
function mtrQsHTML(){
  const d=MTR.desk||{},here=mtrChatQs(),seen=new Set(here.map(q=>q.m.id)),far=(Array.isArray(d.chatQs)?d.chatQs:[]).filter(q=>q&&!seen.has(q.id)),board=Array.isArray(d.board)?d.board:[],busy=!!MTR.busy;
  const chatRow=(id,rc,nm,x,t,where)=>`<li class="mtr-q"><p class="mtr-rq-h"><span class="mtr-hq" aria-hidden="true">!</span><b>${esc(nm)}</b> <span class="hint">${esc(where)} · ${esc(rel(t))}</span></p><p class="mtr-q-x">${esc(x)}</p>
    <div class="row"><button type="button" class="btn small" data-mtr="take-chat" data-rc="${esc(rc)}" data-id="${esc(id)}"${busy?' disabled':''}>Take it</button>${rc===(RGC.reg||REG.id)||rgsOf(rc)?`<button type="button" class="btn ghost small" data-mtr="show-chat" data-rc="${esc(rc)}" data-id="${esc(id)}">Show in the chat</button>`:''}</div></li>`;
  const rows=here.map(q=>chatRow(q.m.id,q.rc,q.m.nm,q.m.x,q.m.t,q.name)).concat(far.map(q=>chatRow(String(q.id||''),String(q.rc||''),String(q.nm||'A nation'),String(q.x||''),Number(q.t)||0,q.rc&&REG_BY_ID[q.rc]?'the chat of '+regName(q.rc):q.rc==='world'?'the world chat':q.rc==='fr'?'the French chat':q.rc==='es'?'the Spanish chat':q.rc==='pp'?'the Par Pari chat':'a chat')));
  const brow=p=>`<li class="mtr-q"><p class="mtr-rq-h"><span class="cb-tag t-help">Help</span><b>${esc(String(p.ti||'').slice(0,140))}</b> <span class="hint">${esc(String(p.nm||''))} · ${esc(p.reg==='general'?'General board':p.reg==='chancery'?'Chancery Club board':REG_BY_ID[p.reg]?regName(p.reg)+' board':'a board')} · ${esc(rel(Number(p.t)||0))}</span></p>
    <div class="row"><a class="btn small" href="#community/${esc(p.reg)}/${esc(p.id||p.tid)}" data-act="cb-topic" data-reg="${esc(p.reg)}" data-t="${esc(p.id||p.tid)}">Open the topic</a>${mtrAmb()?`<button type="button" class="btn ghost small" data-mtr="board-solve" data-reg="${esc(p.reg)}" data-id="${esc(p.id||p.tid)}"${busy?' disabled':''}>Mark it solved</button>`:''}</div></li>`;
  return `<h2 class="mtr-h">Questions in the chats</h2><p class="hint">Lines that ask for help, marked (!) for everyone, from the last day and not yet taken. Take one and answer it in the chat: everyone sees that a mentor is on it.</p>
    ${rows.length?`<ol class="mtr-rqs">${rows.join('')}</ol>`:'<p class="mtr-none">No questions waiting in the chats.</p>'}
    <h2 class="mtr-h">Help topics on the boards</h2><p class="hint">Topics under the Help tag that nobody from the desk has answered yet, from the last two weeks.</p>
    ${MTR.deskBusy&&!MTR.desk?'<p class="hint">Reading the boards…</p>':board.length?`<ol class="mtr-rqs">${board.slice(0,40).map(brow).join('')}</ol>`:'<p class="mtr-none">No help topic is waiting.</p>'}
    ${MTR.deskErr?`<p class="err">${esc(MTR.deskErr)}</p>`:''}`;
}
function mtrStatsHTML(){
  const st=MTR.stats||{},k=mtrMonthKey(mtrNow()),mon=st.mon&&st.mon[k]||{},avg=Number(st.rn)>0?Number(st.rsum)/Number(st.rn):0;
  const kpi=(n,l)=>`<div class="mtr-kpi"><b>${esc(String(n))}</b><span>${esc(l)}</span></div>`;
  const dur=ms=>!(ms>0)?'—':ms<36e5?Math.max(1,Math.round(ms/6e4))+' min':Math.round(ms/36e5*10)/10+' h';
  const m=MTR.month&&MTR.month.m===mtrLastMonth()?MTR.month:null;
  return `<h2 class="mtr-h">Your figures</h2><p class="hint">Only you, the ambassadors and the admins see these.</p>
    <div class="mtr-kpis">${kpi(st.take|0,'taken')}${kpi(st.ans|0,'answered')}${kpi(st.solved|0,'solved')}${kpi(st.thanks|0,'thanks')}${kpi(dur(avg),'to a first answer, on average')}${kpi(st.esc|0,'sent on')}</div>
    <h2 class="mtr-h">This month</h2><div class="mtr-kpis">${kpi(mon.a|0,'answered')}${kpi(mon.s|0,'solved')}${kpi(mon.th|0,'thanks')}</div>
    <p class="hint">Mentor of the Month is the mentor players thanked most in a calendar month (then the most solved, then the most answered). They wear a gold star on the light blue pill for the whole month after, and get a letter from the team.${m?` Last month: ${esc(m.nm||mtrName(m.uid))}.`:''}</p>
    <div class="row"><button type="button" class="btn ghost small" data-mtr="tour" data-v="start">Take the tour again</button></div>`;
}
function mtrAllHTML(){
  const d=MTR.desk||{},list=Array.isArray(d.mentors)?d.mentors:[],fresh=new Map((Array.isArray(d.fresh)?d.fresh:[]).map(x=>[x.uid,x])),busy=!!MTR.busy,ask=MTR.ask;
  if(!d.mentors)return MTR.deskBusy?'<p class="hint">Counting the mentors…</p>':`<p class="err">${esc(MTR.deskErr||'The list could not be read.')}</p>`;
  const row=x=>{const s=x.stats||{},on=x.duty&&x.duty.on&&mtrNow()-(Number(x.duty.t)||0)<MT_ONLINE,fr=fresh.get(x.uid),u=esc(x.uid),open=ask&&ask.uid===x.uid?ask:null;
    return `<li class="mtr-m"><p class="mtr-rq-h">${on?'<span class="mtr-dot" title="On duty now"></span>':''}${mtrWho(x.uid,x.nm,isAmbId(x.uid)?'amb':'mentor')}<span class="hint">${esc(regName(x.reg||''))} · ${esc(mtrLangW(x.lang))} · since ${esc(fmtDate(Number(x.since)||0))} · last seen ${esc(x.last?rel(x.last):'never')}</span>${fr?'<span class="chip on">First week</span>':''}</p>
      <p class="mtr-m-n">${s.ans|0} answered · ${s.solved|0} solved · ${s.thanks|0} thanks · ${s.esc|0} sent on</p>
      ${fr&&Array.isArray(fr.answers)&&fr.answers.length?`<details class="mtr-fresh"><summary>Their latest answers</summary><ul>${fr.answers.slice(0,5).map(a=>`<li><span class="hint">${esc(rel(Number(a.t)||0))}${a.pnm?' · to '+esc(a.pnm):''}</span>${a.q?` <i>“${esc(String(a.q).slice(0,120))}”</i>`:''} ${esc(String(a.x||'').slice(0,300))}</li>`).join('')}</ul></details>`:''}
      ${open?`<div class="mtr-ask"><label class="lbl" for="mtr-nx-${u}">${open.k==='coach'?'Private feedback for their first week':'A note from you, by letter'}</label><textarea class="input" id="mtr-nx-${u}" data-mtr-f="nx" data-uid="${u}" rows="3" maxlength="600">${esc(open.x||'')}</textarea>
        <div class="row"><button type="button" class="btn small" data-mtr="note-yes" data-uid="${u}" data-v="${open.k}"${busy||!String(open.x||'').trim()?' disabled':''}>Send the letter</button><button type="button" class="btn ghost small" data-mtr="ask-no">Cancel</button></div></div>`
      :`<div class="row"><button type="button" class="btn ghost small" data-mtr="note" data-v="nudge" data-uid="${u}">Send a note</button>${fr?`<button type="button" class="btn ghost small" data-mtr="note" data-v="coach" data-uid="${u}">Coach</button>`:''}</div>`}</li>`;};
  return `<h2 class="mtr-h">Every mentor</h2><p class="hint">Their figures, who is on duty, and the newest, in their first week, whose answers you can coach. A note or feedback goes by letter, from the team, with your name.</p>
    ${list.length?`<ol class="mtr-rqs">${list.map(row).join('')}</ol>`:'<p class="mtr-none">No mentors yet.</p>'}`;
}
function mtrAppsHTML(){
  const d=MTR.desk||{},list=Array.isArray(d.apps)?d.apps:[],busy=!!MTR.busy,ask=MTR.ask,me=myId();
  if(!d.apps)return MTR.deskBusy?'<p class="hint">Reading the applications…</p>':`<p class="err">${esc(MTR.deskErr||'The applications could not be read.')}</p>`;
  const row=a=>{const u=esc(a.uid),en=Array.isArray(a.en)?a.en:[],mine=en.find(e=>e.by===me),open=ask&&ask.uid===a.uid&&ask.k==='en'?ask:null;
    return `<li class="mtr-rq"><p class="mtr-rq-h"><b>${esc(a.nm||'A nation')}</b><span class="hint">${esc(regName(a.reg||''))} · ${esc(mtrLangW(a.lang))} · applied ${esc(rel(Number(a.t)||0))}</span></p>
      <dl class="mtr-app"><dt>Why</dt><dd>${esc(a.why)}</dd><dt>Knows well</dt><dd>${esc(a.exp)}</dd><dt>Around</dt><dd>${esc(a.when)}</dd></dl>
      ${en.length?`<ul class="mtr-en">${en.map(e=>`<li><span class="chip ${e.v==='yes'?'ok':'warn'}">${e.v==='yes'?'Endorsed':'A concern'}</span> <b>${esc(e.nm||'An ambassador')}</b>: ${esc(e.x||'')}</li>`).join('')}</ul>`:''}
      ${open?`<div class="mtr-ask"><label class="lbl" for="mtr-ex-${u}">${open.v==='yes'?'Why you endorse them':'Your concern'}, for the admins</label><textarea class="input" id="mtr-ex-${u}" data-mtr-f="ex" data-uid="${u}" rows="2" maxlength="300">${esc(open.x||'')}</textarea>
        <div class="row"><button type="button" class="btn small" data-mtr="en-yes" data-uid="${u}" data-v="${open.v}"${busy||!String(open.x||'').trim()?' disabled':''}>Send</button><button type="button" class="btn ghost small" data-mtr="ask-no">Cancel</button></div></div>`
      :`<div class="row"><button type="button" class="btn ghost small" data-mtr="en" data-v="yes" data-uid="${u}">${mine&&mine.v==='yes'?'Endorsed · change':'Endorse'}</button><button type="button" class="btn ghost small" data-mtr="en" data-v="concern" data-uid="${u}">${mine&&mine.v==='concern'?'Concern raised · change':'Raise a concern'}</button></div>`}</li>`;};
  return `<h2 class="mtr-h">Applications</h2><p class="hint">Applications waiting for an admin. Endorse the ones you would trust with a new player, or raise a concern: the admins read both before they decide.${S.isOwner?' You decide them in the admin portal, under Support › Mentors.':''}</p>
    ${list.length?`<ol class="mtr-rqs">${list.map(row).join('')}</ol>`:'<p class="mtr-none">No applications waiting.</p>'}`;
}
function mtrDeskView(){
  mtrDeskLoad(false);
  if(!MT_TABS.concat(mtrAmb()?MT_AMB_TABS:[]).some(x=>x[0]===MTR.tab))MTR.tab='queue';
  const t=MTR.tab;let body='';
  if(t==='queue'){const q=mtrQueueShown();body=`<h2 class="mtr-h">Queue</h2><p class="hint">Requests nobody has taken yet, in your languages first, the longest waiting first. Take one and it is yours alone; if you have not answered within 12 hours, it goes back to the queue.</p>
    ${q.length?`<ol class="mtr-rqs">${q.map(r=>mtrReqCard(r,'queue')).join('')}</ol>`:'<p class="mtr-none">The queue is empty. Well done, all of you.</p>'}`;}
  else if(t==='mine'){const h=mtrHeld(),done=MTR.held.filter(r=>r.st==='solved'&&mtrNow()-r.la<7*DAY);body=`<h2 class="mtr-h">Your requests</h2>
    ${h.length?`<ol class="mtr-rqs">${h.map(r=>mtrReqCard(r,'mine')).join('')}</ol>`:'<p class="mtr-none">You hold no requests. Take one from the queue.</p>'}
    ${done.length?`<h2 class="mtr-h">Solved this week</h2><ul class="mtr-done">${done.map(r=>`<li><b>${esc(r.nm)}</b>: ${esc(r.x.slice(0,90))}${r.th?` <span class="chip ok">Thanked you</span>${r.th.x?` “${esc(r.th.x)}”`:''}`:''}</li>`).join('')}</ul>`:''}`;}
  else if(t==='qs')body=mtrQsHTML();
  else if(t==='stats')body=mtrStatsHTML();
  else if(t==='second'){const q=mtrSecond();body=`<h2 class="mtr-h">Second opinion</h2><p class="hint">Requests a mentor passed to the ambassadors. Take one to answer it yourself, or give it to a mentor who knows the subject.</p>
    ${q.length?`<ol class="mtr-rqs">${q.map(r=>mtrReqCard(r,'second')).join('')}</ol>`:'<p class="mtr-none">Nothing waiting for a second opinion.</p>'}`;}
  else if(t==='all')body=mtrAllHTML();
  else if(t==='apps')body=mtrAppsHTML();
  return mtrFrame('mentors',body+(MTR.err?`<p class="err" role="alert">${esc(MTR.err)}</p>`:''),MTR.tour?mtrTourHTML():'');
}

/* ── what the pages write as they are typed (kept in MTR, so a redraw keeps a draft) ── */
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.closest||!t.closest('.mtr'))return;
  const k=t.dataset.mtrF,a=t.dataset.mtrA;
  if(a){const f=MTR.af;if(a==='lang'){const l=new Set(f.lang||[]);if(t.checked)l.add(t.value);else l.delete(t.value);f.lang=[...l];}else f[a]=t.value;return;}
  if(!k)return;
  if(k==='x'){MTR.f.x=t.value;const b=document.querySelector('#mtr-ask [type="submit"]');if(b)b.disabled=!!MTR.busy||!t.value.trim()||mtrOpenMine().length>=MT_OPEN_MAX;return;}
  if(k==='re'){MTR.rx[t.dataset.id]=t.value;const b=document.querySelector(`[data-mtr="reply"][data-id="${CSS.escape(t.dataset.id)}"],[data-mtr="answer"][data-id="${CSS.escape(t.dataset.id)}"]`);if(b)b.disabled=!!MTR.busy||!t.value.trim();return;}
  if(MTR.ask){if(k==='why'){MTR.ask.why=t.value;const b=document.querySelector('[data-mtr="esc-yes"]');if(b)b.disabled=!!MTR.busy||t.value.trim().length<10;}
    else if(k==='tx')MTR.ask.tx=t.value;else if(k==='rp'||k==='nx'||k==='ex'){MTR.ask.x=t.value;const b=document.querySelector('[data-mtr="note-yes"],[data-mtr="en-yes"]');if(b)b.disabled=!!MTR.busy||!t.value.trim();}}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.closest||!t.closest('.mtr'))return;const k=t.dataset.mtrF;
  if(k==='topic'){MTR.f.topic=t.value;MTR.err='';render();return;}
  if(k==='lang'){MTR.f.lang=t.value==='fr'?'fr':'en';return;}
  if(k==='thank'&&MTR.ask){MTR.ask.thank=t.checked;return;}
  if(k==='assign'&&t.value){const id=t.dataset.id,to=t.value;mtrDo('assign',{op:'mtAssign',id,to},`Given to ${mtrName(to)}.`);return;}
});
document.addEventListener('submit',e=>{
  const fm=e.target;if(!fm||!fm.dataset||!fm.dataset.mtrForm)return;e.preventDefault();
  if(fm.dataset.mtrForm==='ask'){const f=MTR.f,x=f.x.trim();if(!x||MT_TEAM.some(t=>t[0]===f.topic))return;
    mtrDo('ask',{op:'mtAsk',topic:f.topic,x,lang:f.lang,...(f.to?{to:f.to}:{})},f.to?`Sent to ${mtrName(f.to)}. You hear in the bell when they answer.`:'Sent. The first mentor free takes it, and you hear in the bell when they answer.',()=>{f.x='';f.to='';});return;}
  if(fm.dataset.mtrForm==='apply'){const f=MTR.af;
    if(String(f.why).trim().length<20||String(f.exp).trim().length<10||!String(f.when).trim()){MTR.err='Say a little more: why, what you know well, and when you are around.';render();return;}
    if(!(f.lang||[]).length){MTR.err='Choose at least one language.';render();return;}
    mtrDo('apply',{op:'mtApply',why:f.why.trim(),exp:f.exp.trim(),when:f.when.trim(),lang:f.lang},'Your application is with the admins. They answer by letter.',()=>{MTR.applyOpen=false;MTR.af={why:'',when:'',exp:'',lang:null};});}
});

/* ── the pages' own buttons (the game keeps those of the frame, the chat and the board: 1190-mentor-desk.js) ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-mtr]');if(!el)return;
  const a=el.dataset.mtr,id=el.dataset.id||'',v=el.dataset.v||'';
  if(a==='tour'){MTR.tour=v==='start'?1:v==='0'?0:Math.max(1,MTR.tour+(+v||0));try{localStorage.setItem('edictum.mtr.tour.'+myId(),'1');}catch(x){}if(v==='start'&&S.view!=='mentors')go('mentors');else render();return;}
  if(a==='ask-to'){MTR.f.to=id;MTR.err='';render();const x=document.getElementById('mtr-x');if(x)x.focus();return;}
  if(a==='team'){mtrTeam(el.dataset.k);return;}
  if(a==='ask-no'){MTR.ask=null;MTR.err='';render();return;}
  if(a==='apply-open'){MTR.applyOpen=true;MTR.err='';render();const f=document.getElementById('mtr-a-why');if(f)f.focus();return;}
  if(a==='apply-close'){MTR.applyOpen=false;MTR.err='';render();return;}
  if(a==='withdraw'){mtrDo('withdraw',{op:'mtWithdraw'},'Your application is withdrawn.');return;}
  /* the player's own request */
  if(a==='reply'){const x=String(MTR.rx[id]||'').trim();if(!x)return;mtrDo('reply',{op:'mtReply',id,x},'Sent.',()=>{delete MTR.rx[id];});return;}
  if(a==='solve'){const r=MTR.mine.find(q=>q.id===id);MTR.ask={k:'solve',id,thank:!!(r&&r.mnm),tx:''};render();return;}
  if(a==='solve-yes'){const q=MTR.ask||{};mtrDo('solve',{op:'mtSolve',id,thank:q.thank!==false,...(q.tx&&q.tx.trim()?{tx:q.tx.trim()}:{})},q.thank!==false?'Solved, and thanked. Thank you for asking.':'Marked solved.',()=>{MTR.ask=null;});return;}
  if(a==='close'){MTR.ask={k:'close',id};render();return;}
  if(a==='close-yes'){mtrDo('close',{op:'mtClose',id},'Withdrawn.',()=>{MTR.ask=null;});return;}
  if(a==='report'){MTR.ask={k:'report',id,x:''};render();return;}
  if(a==='report-yes'){const x=String((MTR.ask||{}).x||'').trim();if(x.length<10){MTR.err='Say in a sentence what went wrong.';render();return;}mtrDo('report',{op:'mtReport',id,x},'Your report is with the Edictum team.',()=>{MTR.ask=null;});return;}
  /* the mentor's */
  if(a==='take'){mtrDo('take',{op:'mtTake',id},'It is yours. Answer it under Mine.',()=>{MTR.tab='mine';});return;}
  if(a==='answer'){const x=String(MTR.rx[id]||'').trim();if(!x)return;mtrDo('answer',{op:'mtAnswer',id,x},'Answer sent. The player hears in the bell.',()=>{delete MTR.rx[id];});return;}
  if(a==='release'){mtrDo('release',{op:'mtRelease',id},'Back in the queue.');return;}
  if(a==='esc'){MTR.ask={k:v,id,why:''};render();const f=document.getElementById('mtr-why-'+id);if(f)f.focus();return;}
  if(a==='esc-yes'){const why=String((MTR.ask||{}).why||'').trim();if(why.length<10)return;mtrDo('esc',{op:'mtEscalate',id,to:v==='team'?'team':'amb',why},v==='team'?'Sent to the Edictum team.':'Passed to the ambassadors.',()=>{MTR.ask=null;});return;}
  /* the ambassador's */
  if(a==='note'){MTR.ask={k:v,uid:el.dataset.uid,x:''};render();return;}
  if(a==='note-yes'){const x=String((MTR.ask||{}).x||'').trim(),uid=el.dataset.uid;if(!x)return;mtrDo('note',{op:v==='coach'?'mtCoach':'mtNudge',uid,x},'Your letter is on its way.',()=>{MTR.ask=null;});return;}
  if(a==='en'){MTR.ask={k:'en',v,uid:el.dataset.uid,x:''};render();return;}
  if(a==='en-yes'){const x=String((MTR.ask||{}).x||'').trim(),uid=el.dataset.uid;if(!x)return;mtrDo('en',{op:'mtEndorse',uid,v:v==='yes'?'yes':'concern',x},'The admins will read it.',()=>{MTR.ask=null;mtrDeskLoad(true);});return;}
});

/* ── the admin portal: Support › Mentors (functions/admin.js mtApps, mtDecide, mtList, setMentor) ── */
function mtaView(){
  const A=MTR.adm,F=A.f,busy=!!A.busy;
  if(!A.apps&&!A.busy&&!A.err)setTimeout(()=>mtaLoad(false),0);
  const head=`<p class="eyebrow">Support</p><h1 class="display">Mentors</h1><p class="lede">Applications to become an Edictum Mentor, every mentor with their figures, and the Mentor of the Month. Accepting or declining needs a reason: the player gets it by letter. Ambassadors endorse or raise concerns on the Mentor Desk; those show here.</p>
    <p class="adm-fresh"><span class="adm-dot"></span> ${A.busy?'Reading…':A.at?'Read '+esc(rel(A.at)):''} <button type="button" class="linkish small" data-mta="reload">Read again</button></p>
    ${A.err?`<p class="err" role="alert">${esc(A.err)}</p>`:''}${A.msg?`<p class="ok" role="status">${esc(A.msg)}</p>`:''}`;
  if(!A.apps)return admShell('admin-mentors',head+(typeof admSkel==='function'?admSkel(4):''));
  const app=a=>{const u=esc(a.uid),f=F[a.uid]||'',en=Array.isArray(a.en)?a.en:[],age=Number.isFinite(a.age)?a.age:null;
    return `<li><p class="adm-tri-h"><b>${esc(a.nm||'A nation')}</b> <span class="adm-tri-age">${esc(regName(a.reg||''))} · applied ${esc(rel(Number(a.t)||0))}${age!=null?' · account '+age+(age===1?' day':' days')+' old':''}</span>
        ${a.registered===false?'<span class="chip warn">No linked account</span>':'<span class="chip ok">Linked account</span>'}<span class="chip">${esc(mtrLangW(a.lang)||'English')}</span></p>
      <dl class="mtr-app"><dt>Why</dt><dd>${esc(a.why||'')}</dd><dt>Knows well</dt><dd>${esc(a.exp||'')}</dd><dt>Around</dt><dd>${esc(a.when||'')}</dd></dl>
      ${en.length?`<ul class="mtr-en">${en.map(e=>`<li><span class="chip ${e.v==='yes'?'ok':'warn'}">${e.v==='yes'?'Endorsed':'A concern'}</span> <b>${esc(e.nm||'An ambassador')}</b>: ${esc(e.x||'')}</li>`).join('')}</ul>`:'<p class="hint">No ambassador has endorsed this one or raised a concern yet.</p>'}
      <label class="lbl" for="mta-r-${u}">The reason, sent to the player by letter (at least 10 characters)</label><textarea class="input" id="mta-r-${u}" data-mta-f="${u}" rows="2" maxlength="600">${esc(f)}</textarea>
      <div class="row"><button type="button" class="btn small" data-mta="ok" data-uid="${u}"${busy||f.trim().length<10||a.registered===false?' disabled':''}>Accept</button><button type="button" class="btn ghost small" data-mta="no" data-uid="${u}"${busy||f.trim().length<10?' disabled':''}>Decline</button>
        <button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${u}">Open the player</button></div></li>`;};
  const waiting=A.apps.filter(a=>!a.st||a.st==='new');
  const ment=x=>{const s=x.stats||{},u=esc(x.uid),on=x.duty&&x.duty.on&&mtrNow()-(Number(x.duty.t)||0)<MT_ONLINE,f=F['rm:'+x.uid];
    return `<li><p class="adm-tri-h">${on?'<span class="mtr-dot" title="On duty now"></span>':''}<b>${esc(x.nm||'A nation')}</b> <span class="adm-tri-age">${esc(regName(x.reg||''))} · ${esc(mtrLangW(x.lang))} · since ${esc(fmtDate(Number(x.since||x.t)||0))} · last seen ${esc(x.last?rel(x.last):'never')}</span></p>
      <p class="hint">${s.take|0} taken · ${s.ans|0} answered · ${s.solved|0} solved · ${s.thanks|0} thanks · ${s.esc|0} sent on${Number(s.rn)>0?' · first answer in '+Math.max(1,Math.round(Number(s.rsum)/Number(s.rn)/6e4))+' min on average':''}</p>
      ${f!=null?`<label class="lbl" for="mta-x-${u}">Why they are removed, sent by letter</label><textarea class="input" id="mta-x-${u}" data-mta-f="rm:${u}" rows="2" maxlength="600">${esc(f)}</textarea>
        <div class="row"><button type="button" class="btn small danger" data-mta="rm-yes" data-uid="${u}"${busy||f.trim().length<10?' disabled':''}>Remove as mentor</button><button type="button" class="btn ghost small" data-mta="rm-no" data-uid="${u}">Cancel</button></div>`
      :`<div class="row"><button type="button" class="btn ghost small" data-mta="rm" data-uid="${u}">Remove…</button><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${u}">Open the player</button></div>`}</li>`;};
  const m=A.month&&A.month.uid?A.month:null;
  return admShell('admin-mentors',head+`
    <h2 class="help-h3">Applications <span class="chip">${waiting.length}</span></h2>${waiting.length?`<ol class="adm-tri">${waiting.map(app).join('')}</ol>`:'<p class="hint">No applications waiting.</p>'}
    <h2 class="help-h3">Mentor of the Month</h2><p>${m?`${mentorPillOf(m.uid)} <b>${esc(m.nm||'')}</b>, for ${esc(mtrMonthW(m.m))}: ${m.th|0} thanks, ${m.s|0} solved.`:'Nobody yet. The first is chosen when a month ends, from the thanks players gave.'}</p>
    <h2 class="help-h3">Mentors <span class="chip">${A.list.length}</span></h2>${A.list.length?`<ol class="adm-tri">${A.list.map(ment).join('')}</ol>`:'<p class="hint">No mentors yet. Accept an application, or appoint one on a player’s page.</p>'}
    ${A.done.length?`<h2 class="help-h3">Decided lately</h2><ul class="adm-tri">${A.done.slice(0,30).map(a=>`<li><p class="adm-tri-h"><span class="chip ${a.st==='accepted'?'ok':''}">${esc(a.st==='accepted'?'Accepted':a.st==='withdrawn'?'Withdrawn':'Declined')}</span> <b>${esc(a.nm||'')}</b> <span class="adm-tri-age">${esc(rel(Number(a.dt)||Number(a.t)||0))}${a.dnm?' · by '+esc(a.dnm):''}</span></p>${a.reason?`<p class="hint">“${esc(a.reason)}”</p>`:''}</li>`).join('')}</ul>`:''}`);
}
  return { helpView: mtrHelpView, deskView: mtrDeskView, mtaView };
};
