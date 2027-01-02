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
  const { S, MTR, SUP, RGC, REG, REG_BY_ID, DAY, PV, OBS, AMB_PILL, MOD_PILL, STAFF_PILL, MT_TOPICS, MT_TEAM, MT_TOPIC, MT_OPEN_MAX, MT_OPEN_ST, MT_ST, MT_X, MT_LANGS, MT_ONLINE, MT_TABS, MT_AMB_TABS, esc, rel, fmtDate, fmtTime, uiLang, myId, findNation, regName, rgsOf, rgcRoleIc, isAmbId, isMentorId, mentorPillOf, render, go, toast, admShell, admSkel, civicRegistered, supApi, supRefresh, supRedraw, mtrNow, mtrName, mtrLangW, mtrMonthKey, mtrLastMonth, mtrMonthW, mtrAmb, mtrOnline, mtrQueue, mtrHeld, mtrSecond, mtrChatQs, mtrFrame, mtrDo, mtrDeskLoad, mtaLoad, NWM, NWM_BOX, mtrCall, nwmLoad, nwmFigLoad, nwmCoverLoad, nwmZone, nwmLangW, nwmSent, nwmWords, nwmRedraw, flagSVG, flagNorm, fmtPop, dmOpen, uxVisit } = G;
/* ── Get help (#gethelp) ── */
/* a linked sign-in, which a mentor needs: as the server says, or Google at once, before it has answered */
const mtrLinked=()=>{try{if(civicRegistered())return true;}catch(e){}return !!S.google;};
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
    foot=`${ask&&ask.k==='solve'?`<div class="mtr-ask"><p>Did it help? You can thank ${esc(r.mnm||'your mentor')}${r.mr==='admin'||r.mr==='mod'?'':': it counts towards Mentor of the Month'}.</p>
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
    <h2 class="mtr-h">This month</h2><div class="mtr-kpis">${kpi(mon.a|0,'answered')}${kpi(mon.s|0,'solved')}${kpi(mon.th|0,'thanks')}${kpi(mon.k|0,'newcomers who stayed')}</div>
    <p class="hint">Mentor of the Month is the mentor with the most thanks and newcomers who stayed in a calendar month, counted together (then the most solved, then the most answered). A newcomer you welcomed counts once, ten days after your letter, if they wrote back or thanked you and still played a week after it. They wear a gold star on the light blue pill for the whole month after, and get a letter from the team. Admins and moderators cannot win it.${m?` Last month: ${esc(m.nm||mtrName(m.uid))}.`:''}</p>
    ${mtrNewFigHTML()}
    ${mtrHoursHTML()}
    ${mtrCoverHTML()}
    <div class="row"><button type="button" class="btn ghost small" data-mtr="tour" data-v="start">Take the tour again</button></div>`;
}
function mtrAllHTML(){
  const d=MTR.desk||{},list=Array.isArray(d.mentors)?d.mentors:[],fresh=new Map((Array.isArray(d.fresh)?d.fresh:[]).map(x=>[x.uid,x])),busy=!!MTR.busy,ask=MTR.ask;
  if(!d.mentors)return MTR.deskBusy?'<p class="hint">Counting the mentors…</p>':`<p class="err">${esc(MTR.deskErr||'The list could not be read.')}</p>`;
  const row=x=>{const s=x.stats||{},on=x.duty&&x.duty.on&&mtrNow()-(Number(x.duty.t)||0)<MT_ONLINE,fr=fresh.get(x.uid),u=esc(x.uid),open=ask&&ask.uid===x.uid?ask:null;
    return `<li class="mtr-m"><p class="mtr-rq-h">${on?'<span class="mtr-dot" title="On duty now"></span>':''}${mtrWho(x.uid,x.nm,isAmbId(x.uid)?'amb':'mentor')}<span class="hint">${esc(regName(x.reg||''))} · ${esc(mtrLangW(x.lang))} · since ${esc(fmtDate(Number(x.since)||0))} · last seen ${esc(x.last?rel(x.last):'never')}</span>${fr?'<span class="chip on">First week</span>':''}</p>
      <p class="mtr-m-n">${s.ans|0} answered · ${s.solved|0} solved · ${s.thanks|0} thanks · ${s.kept|0} newcomers who stayed · ${s.esc|0} sent on</p>
      <p class="hint">${s.hrs?'Usually around '+esc(nwHrsText(s.hrs)):'Has not said when they are usually around'}</p>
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
/* ── Newcomers (functions/newcomers.js; docs/newcomers.md): every nation of the last three days, who has welcomed it, the
   letter with its gift box, and how one's own newcomers are doing. The state (NWM) and the requests for the list and the
   figures are the game's (2027-01-13-newcomers.js) ── */
const NW_EX={en:[['Warm and short','Hello {name}, and welcome to Edictum!\n\nI am another player, and I am your mentor for the next two weeks. There are no silly questions: write back whenever something is unclear, or just to say hello.\n\nI hope to hear from you.'],
  ['First steps','Welcome, {name}!\n\nI play this game too, and I like helping new nations find their feet. Two things to start with: decide an edict or two, and have a look at the Cities page to see what your capital can build.\n\nWrite back if you get stuck. I answer myself, no robot involved.']],
  fr:[['In French','Bonjour {name}, et bienvenue dans Edictum !\n\nJe joue moi aussi, et je vous accompagne pendant vos deux premières semaines. Il n’y a pas de question bête : écrivez-moi dès que quelque chose n’est pas clair, ou simplement pour dire bonjour.\n\nAu plaisir de vous lire.']],
  es:[['In Spanish','Hola, {name}, ¡te damos la bienvenida a Edictum!\n\nYo también juego, y voy a acompañarte durante tus dos primeras semanas. No hay preguntas tontas: escríbeme cuando algo no esté claro, o solo para saludar.\n\nEspero leerte pronto.']]};
const nwLive=t=>t>0&&mtrNow()-t<MT_ONLINE;
const nwSeen=r=>nwLive(r.on)?'<span class="mtr-dot" title="Online now"></span>':'';
const nwLast=r=>nwLive(r.on)?'online now':r.on||r.t||r.save?'last online '+rel(Math.max(r.on||0,r.save||r.t||0)):'not back since it was founded';
const nwMin=t=>Math.max(1,Math.ceil((t-mtrNow())/6e4))+' min';
/* the letter as it goes: the welcome with the nation's name in it, and the mentor's own line after its first paragraph */
function nwLetter(w,p,name){
  const ps=String(w||'').split(/\{name\}/i).join(name).trim().split(/\n\s*\n/).filter(x=>x.trim()),own=String(p||'').trim();if(own)ps.splice(Math.min(1,ps.length),0,own);return ps.join('\n\n').slice(0,1500);}
/* the language of the letter being written: what the nation reads best, English when it has not said. A welcome is kept for each */
const nwLg=()=>{const l=NWM.hold&&NWM.hold.lg;return l==='fr'||l==='es'?l:'en';};
const nwSaved=()=>{const l=nwLg();return String((MTR.stats||{})['wl'+(l==='en'?'':l)]||'');};
const nwReads=r=>r.lg?`<span class="chip">Reads ${esc(nwmLangW(r.lg))}</span>`:'';
const nwText=()=>NWM.w==null?nwSaved():NWM.w;
function mtrNewRow(r){
  const me=myId(),u=esc(r.uid),busy=!!MTR.busy,mine=NWM.hold&&NWM.hold.uid===r.uid,far=r.reg!==NWM.desk.reg;
  const take=`<button type="button" class="btn small" data-nwm="hold" data-id="${u}"${busy?' disabled':''}>Write a welcome</button>`,view=`<button type="button" class="btn ghost small" data-nwm="view" data-id="${u}">Open its page</button>`;
  let chip='',act='';
  if(r.st==='hold')chip=r.by===me?'<span class="chip on">You are writing to it</span>':`<span class="chip">${esc(r.nm||'A mentor')} is writing to it</span>`,act=r.by===me?(mine?'':`<button type="button" class="btn small" data-nwm="hold" data-id="${u}"${busy?' disabled':''}>Go on writing</button>`)+`<button type="button" class="btn ghost small" data-nwm="drop" data-id="${u}"${busy?' disabled':''}>Give it back</button>`:view;
  else if(r.st==='done')chip=`<span class="chip ok">${r.by===me?'You':esc(r.nm||'A mentor')} ${r.wrote?'wrote':'said hello in the chat'} ${esc(rel(r.at))}</span>`,act=view;
  else{if(r.st==='other')chip=`<span class="chip warn">${r.left?'Its mentor has stopped':r.gave?'Needs another mentor':'Asks for another mentor'}</span>`;
    act=(r.st==='other'&&!r.left&&!r.gave&&r.by===me?'':r.from>mtrNow()?`<span class="hint">${esc(regName(r.reg))}’s own mentor goes first. Yours in ${nwMin(r.from)}.</span>`:take)+view;}
  return `<li class="nwm-r${NWM.want===r.uid?' want':''}" id="nwm-r-${u}"><div><p class="nwm-rn">${nwSeen(r)}${esc(r.name)} ${chip}${nwReads(r)}</p><p class="hint">${far?esc(regName(r.reg))+' · ':''}founded ${esc(rel(r.f))} · ${esc(nwLast(r))} · ${esc(fmtPop(r.pop))} people</p></div><div class="row">${act}</div></li>`;
}
function mtrNewEditor(){
  const h=NWM.hold;if(!h)return '';const a=h.about||{},busy=!!MTR.busy,w=nwText(),x=nwLetter(w,NWM.p,h.name),box=h.box?'':NWM.box;let fl='';
  try{fl=a.flag?flagSVG(flagNorm(a.flag,{}),''):'';}catch(e){}
  const fact=[a.cap?`Its capital is <b>${esc(a.cap)}</b>${a.cities>1?`, one of ${a.cities} cities`:''}.`:'',a.motto?`Its motto: “${esc(a.motto)}”.`:''].filter(Boolean).join(' ');
  const bx=(k,t,s)=>`<label><input type="radio" name="nwm-box" data-nwm-f="box" value="${k}"${box===k?' checked':''}${h.box&&k||busy?' disabled':''}><span>${esc(t)}<small>${esc(s)}</small></span></label>`;
  return `<section class="nwm-ed" id="nwm-ed" aria-labelledby="nwm-edh"><h3 id="nwm-edh" tabindex="-1">Your welcome to ${esc(h.name)}</h3>
    <p class="hint">${h.until>mtrNow()?`Kept for you for ${nwMin(h.until)}. Nobody else can write to it meanwhile.`:'The time kept for you is over. You can still send it, unless another mentor was first.'}</p>
    ${h.lg?`<p><b>${esc(h.name)} reads ${esc(nwmLangW(h.lg))} best.</b>${h.lg!=='en'?' Write in it if you can. A short letter in simple English is fine too.':''}</p>`:''}
    ${h.from?`<details class="nwm-from"${h.from.note?' open':''}><summary>${esc(h.from.nm||'Another mentor')} was its mentor before you</summary>${h.from.note?`<p class="lbl">Their note to you</p><p class="nwm-pv">${esc(h.from.note)}</p>`:''}${h.from.x?`<p class="lbl">Their letter</p><p class="nwm-pv">${esc(h.from.x)}</p>`:''}</details>`:''}
    <div class="nwm-ab">${fl?`<div class="nwm-fl">${fl}</div>`:''}<div><p><b>What ${esc(h.name)} has done so far</b></p>${fact?`<p>${fact}</p>`:''}
      ${(a.fx||[]).length?`<p>Its latest edicts:</p><ul>${a.fx.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:`<p class="hint">${a.shut?'Its laws are classified.':'It has decided no edicts yet.'}</p>`}</div></div>
    <div><label class="lbl" for="nwm-w">Your welcome</label><p class="hint" id="nwm-wh">Write {name} where the nation’s name goes.</p><textarea class="input" id="nwm-w" aria-describedby="nwm-wh" data-nwm-f="w" rows="7" maxlength="1200" placeholder="In your own words: who you are, and that they can write back">${esc(w)}</textarea>
      <div class="row">${(nwLg()==='en'?[]:[nwLg()]).concat('en').flatMap(l=>NW_EX[l].map(([t],i)=>[l,t,i])).map(([l,t,i])=>`<button type="button" class="linkish small" data-nwm="ex" data-l="${l}" data-v="${i}">Start from an example: ${esc(l==='en'?t.toLowerCase():t[0].toLowerCase()+t.slice(1))}</button>`).join('')}</div>
      <label class="mtr-chk"><input type="checkbox" data-nwm-f="keep"${NWM.keep?' checked':''}> Keep this welcome for the next nation${nwLg()==='en'?'':' that reads '+esc(nwmLangW(nwLg()))}</label></div>
    <div><label class="lbl" for="nwm-p">A line for this nation only</label><textarea class="input" id="nwm-p" data-nwm-f="p" rows="2" maxlength="280" placeholder="About its capital, its flag or one of its edicts">${esc(NWM.p)}</textarea>
      <p class="hint">This is what tells them a person wrote it. It goes after the first paragraph.</p></div>
    <fieldset class="nwm-bxs"><legend class="lbl">The gift box that goes with it</legend>${Object.keys(NWM_BOX).map(k=>bx(k,NWM_BOX[k].n,nwmWords(k))).join('')}${bx('','No box','Only the letter')}</fieldset>
    <p class="hint">${h.box?esc(h.why||'No box can go with this one.'):`They open half of it at once and the other half the next day, with a card pattern only a mentor can give. ${h.left} of your 20 boxes are left today.`}</p>
    <div><p class="lbl">How it reads</p><p class="nwm-pv" id="nwm-pv">${esc(x)||'<span class="hint">Nothing yet.</span>'}</p></div>
    <p class="err" role="alert">${esc(MTR.err)}</p>
    <div class="row"><button type="button" class="btn" data-nwm="send"${busy?' disabled':''}>${MTR.busy==='nwsend'?'Sending…':'Send the letter'}</button><button type="button" class="btn ghost" data-nwm="drop" data-id="${esc(h.uid)}"${busy?' disabled':''}>Give it back</button></div></section>`;
}
/* handing one over: to a mentor who is asked first, or back on the list for anyone */
function nwGiveForm(r){
  const g=NWM.give,me=myId(),busy=!!MTR.busy,on=new Set(mtrOnline().map(o=>o.uid)),regOf=id=>{const m=MTR.mentors.get(id);return m&&m.reg||'';};
  const ids=[...new Set([...MTR.mentors.keys(),...(S.ambs||[])])].filter(id=>id!==me&&id!==r.uid).sort((a,b)=>on.has(b)-on.has(a)||(regOf(b)===r.reg)-(regOf(a)===r.reg)||mtrName(a).localeCompare(mtrName(b)));
  return `<div class="nwm-give" id="nwm-give"><label class="lbl" for="nwm-gt">Who takes over ${esc(r.name)}?</label><select class="input" id="nwm-gt" data-nwm-f="gt"><option value="">Anyone: put it back on the list</option>${ids.slice(0,120).map(id=>`<option value="${esc(id)}"${g.to===id?' selected':''}>${esc(mtrName(id))}${regOf(id)?' · '+esc(regName(regOf(id))):''}${on.has(id)?' · on duty':''}</option>`).join('')}</select>
    ${g.to?`<label class="lbl" for="nwm-gx">A note for them, if you like</label><textarea class="input" id="nwm-gx" data-nwm-f="gx" rows="2" maxlength="400" placeholder="What you talked about, and what they still need">${esc(g.x)}</textarea><p class="hint">They hear it in the bell and can say no. ${esc(r.name)} does not see the note. After three days without an answer it stays with you.</p>`:`<p class="hint">It is told that you cannot be its mentor any longer, and the next one to write is its mentor.</p>`}
    <div class="row"><button type="button" class="btn small" data-nwm="give-yes" data-id="${esc(r.uid)}"${busy?' disabled':''}>${g.to?'Ask them':'Put it back on the list'}</button><button type="button" class="btn ghost small" data-nwm="give-no">Cancel</button></div></div>`;
}
/* what other mentors ask this one to take over */
function mtrNewGiven(){
  const L=NWM.desk.give||[],busy=!!MTR.busy,hold=NWM.hold&&NWM.hold.uid;if(!L.length)return '';
  return `<h2 class="mtr-h">Handed to you <span class="chip">${L.length}</span></h2><p class="hint">Another mentor asks you to take these over. Write to one and you are its mentor from then on.</p>
    <ul class="nwm-l">${L.map(r=>{const u=esc(r.uid);return `<li class="nwm-r${NWM.want===r.uid?' want':''}"><div><p class="nwm-rn">${nwSeen(r)}${esc(r.name)} ${nwReads(r)}</p><p class="hint">${esc(regName(r.reg))} · founded ${esc(rel(r.f))} · ${esc(nwLast(r))} · ${esc(r.nm)} asked ${esc(rel(r.t))}</p>${r.x?`<p>“${esc(r.x)}”</p>`:''}</div>
      <div class="row">${hold===r.uid?'':`<button type="button" class="btn small" data-nwm="hold" data-id="${u}"${busy?' disabled':''}>Write to it</button>`}<button type="button" class="btn ghost small" data-nwm="give-back" data-v="no" data-id="${u}"${busy?' disabled':''}>I cannot take it</button><button type="button" class="btn ghost small" data-nwm="view" data-id="${u}">Open its page</button></div></li>`;}).join('')}</ul>`;
}
function mtrNewMine(){
  const L=NWM.desk.mine||[],now=mtrNow();
  const row=r=>{const u=esc(r.uid),last=Math.max(r.on||0,r.save||0),stay=last>=r.at+7*DAY,back=last>r.at+20*36e5,give=NWM.give&&NWM.give.uid===r.uid,mine=!r.sw&&r.until>now,quiet=now-last>3*DAY;
    const c=[r.sw?`<span class="chip warn">${r.left||r.gave?'Back on the list':'Asked for another mentor'}</span>`:'',r.th?'<span class="chip ok">Thanked you</span>':'',r.rp?'<span class="chip ok">Wrote back</span>':r.sn?'<span class="chip">Read your letter</span>':'<span class="chip">Has not read it yet</span>',
      stay?'<span class="chip ok">Still playing after a week</span>':back?'<span class="chip ok">Came back another day</span>':'',quiet?'<span class="chip warn">Gone quiet</span>':'',r.bx?`<span class="chip">${r.o2?'Box opened':r.o1?'Half the box opened':'Box not opened'}</span>`:'',nwReads(r),r.o?`<span class="chip on">You asked ${esc(r.o.nm)} to take over</span>`:''].filter(Boolean).join(' ');
    return `<li class="nwm-r"><div><p class="nwm-rn">${nwSeen(r)}${esc(r.name)} ${c}</p><p class="hint">${esc(regName(r.reg))} · you wrote ${esc(rel(r.at))} · ${esc(nwLast(r))}</p></div><div class="row"><button type="button" class="btn ghost small" data-nwm="write" data-id="${u}">Write</button><button type="button" class="btn ghost small" data-nwm="view" data-id="${u}">Open its page</button>${!mine?'':r.o?`<button type="button" class="btn ghost small" data-nwm="give-back" data-id="${u}"${MTR.busy?' disabled':''}>Keep it yourself</button>`:give?'':`<button type="button" class="btn ghost small" data-nwm="give" data-id="${u}">Hand over</button>`}</div>${give&&mine&&!r.o?nwGiveForm(r):''}</li>`;};
  return `<h2 class="mtr-h">My newcomers</h2><p class="hint">The nations you welcomed in the last 30 days. You are each one’s mentor for two weeks. If you will be away, hand one over: it keeps you until the other mentor has written to it.</p>
    ${L.length?`<ul class="nwm-l">${L.map(row).join('')}</ul>`:'<p class="mtr-none">You have not welcomed a nation yet.</p>'}`;
}
function mtrNewHTML(){
  nwmLoad(false);const D=NWM.desk,now=mtrNow();
  const head=`<p class="hint">Every nation founded in the last three days, your own region first. Write to one and it is kept for you for 15 minutes. In another region, a mentor from there goes first for five minutes, if one is on duty. For a week after your welcome, you make that nation no offers and send it no invitations.</p>`;
  if(!D)return head+(NWM.deskErr?`<p class="err" role="alert">${esc(NWM.deskErr)}</p>`:'<p class="hint">Reading the list…</p>');
  const open=r=>r.st===''||r.st==='other',wait=D.rows.filter(r=>r.st!=='done').sort((a,b)=>(b.st==='other')-(a.st==='other')||b.f-a.f),done=D.rows.filter(r=>r.st==='done').sort((a,b)=>b.at-a.at);
  const own=wait.filter(r=>r.reg===D.reg),oth=wait.filter(r=>r.reg!==D.reg),shown=NWM.all?oth:oth.slice(0,25),list=l=>`<ul class="nwm-l">${l.map(mtrNewRow).join('')}</ul>`;
  return `${head}${NWM.deskErr?`<p class="err" role="alert">${esc(NWM.deskErr)}</p>`:''}${!NWM.hold&&MTR.err?`<p class="err" role="alert">${esc(MTR.err)}</p>`:''}${mtrNewEditor()}${mtrNewGiven()}
    ${D.hrs===false?'<p class="hint">You have not said yet when you are usually around. <button type="button" class="linkish" data-nwm="hours">Add your hours</button></p>':''}
    <h2 class="mtr-h">${esc(regName(D.reg))}, your region${own.some(open)?` <span class="chip">${own.filter(open).length}</span>`:''}</h2>${own.length?list(own):'<p class="mtr-none">Every new nation here has had its welcome.</p>'}
    <h2 class="mtr-h">Other regions${oth.some(open)?` <span class="chip">${oth.filter(open).length}</span>`:''}</h2>${oth.length?list(shown)+(shown.length<oth.length?`<div class="row"><button type="button" class="btn ghost small" data-nwm="all">Show ${oth.length-shown.length} more</button></div>`:''):'<p class="mtr-none">No new nation is waiting in another region.</p>'}
    ${done.length?`<details class="nwm-done"><summary>Already welcomed (${done.length})</summary>${list(done)}</details>`:''}
    ${mtrNewMine()}`;
}
/* the figures, under Your figures: counts with their share, and a word when there are too few to say anything */
function mtrNewFigHTML(){
  nwmFigLoad();const F=NWM.fig;
  const head='<h2 class="mtr-h">Newcomers, the last 30 days</h2>';
  if(!F)return head+(NWM.figErr?`<p class="err">${esc(NWM.figErr)}</p>`:'<p class="hint">Counting the newcomers…</p>');
  const of=(k,n)=>n>0?`${k} of ${n}${n>=10?` (${Math.round(100*k/n)}%)`:''}`:'none yet',A=F.all,M=F.mine,row=(l,m,a)=>`<tr><th scope="row">${esc(l)}</th><td>${esc(m)}</td><td>${esc(a)}</td></tr>`;
  const cmp=(l,x)=>`<tr><th scope="row">${esc(l)}</th><td>${x.n>0&&x.n<20?esc(`${x.k} of ${x.n}: too few to say yet`):esc(of(x.k,x.n))}</td></tr>`;
  return `${head}<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>You</th><th>Everyone</th></tr></thead><tbody>
      ${row('Welcomed with a letter',String(M.got),`${of(A.got,A.n)} new nations`)}${row('Within ten minutes of being founded',of(M.fast,M.got),of(A.fast,A.got))}${row('Wrote back',of(M.rep,M.got),of(A.rep,A.got))}${row('Said their mentor helped',String(M.yes|0),of(A.yes|0,A.said|0))}${row('Still playing after a week',of(M.keptGot.k,M.keptGot.n),of(A.keptGot.k,A.keptGot.n))}</tbody></table></div>
    <p class="hint nwm-fh">Still playing after a week counts only nations founded at least a week ago, and nations that are gone are not counted.</p>
    <h3 class="help-h3">Does a welcome keep them playing?</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>New nations</th><th>Still playing after a week</th></tr></thead><tbody>
      ${cmp('With a welcome',A.keptGot)}${cmp('Without one',A.keptNot)}${cmp('Founded while a mentor was on duty',A.keptOn)}${cmp('Founded while nobody was',A.keptOff)}</tbody></table></div>
    <p class="hint nwm-fh">The last two are the fairer comparison: mentors may choose nations that were already likely to stay. Counting who was on duty began in January 2027.</p>`;
}
/* ── when the desk is usually around (nwHours, nwCover; mentorStats/{uid}.hrs {d, e, z}: one bit an hour of a weekday and
   of a weekend day, on the mentor's own clock) ── */
const NW_DAYS=[['d','Weekdays','on weekdays'],['e','Weekend','at the weekend']],nwHh=h=>String(h%24).padStart(2,'0')+':00';
const nwJoin=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l[l.length-1];
/* the hours that are on, as spans; one that runs over midnight is one span */
function nwSpans(on){
  if(on.every(Boolean))return ['all day'];const out=[];
  for(let h=0;h<24;h++)if(on[h]&&!on[(h+23)%24]){let e=h;while(on[e%24])e++;out.push(nwHh(h)+'–'+nwHh(e));}
  return out;
}
/* minutes a time zone is ahead of UTC now (functions/newcomers.js nwAhead says the same) */
function nwAhead(z){
  const t=mtrNow();try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(t).map(x=>[x.type,Number(x.value)]));
    return Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(t/6e4)*6e4)/6e4);}catch(e){return 0;}
}
/* someone's hours on this page's clock: {d: [24], e: [24]} */
function nwHrsHere(h){
  const a=nwAhead(nwmZone()),b=nwAhead(h.z),n={d:Array(24).fill(0),e:Array(24).fill(0)},t0=Math.floor(mtrNow()/36e5)*36e5;
  const at=(t,m)=>{const x=new Date(t+m*6e4),w=x.getUTCDay();return [w===0||w===6?'e':'d',x.getUTCHours()];};
  for(let i=0;i<168;i++){const t=t0+i*36e5,[k,q]=at(t,a),[pk,ph]=at(t,b);if((h[pk]|0)>>ph&1)n[k][q]++;}
  return {d:n.d.map(v=>v*2>=5),e:n.e.map(v=>v>=1)};
}
function nwHrsText(h){if(!h)return '';const o=nwHrsHere(h);return NW_DAYS.map(([k,l])=>{const s=nwSpans(o[k]);return s.length?`${l.toLowerCase()} ${nwJoin(s)}`:'';}).filter(Boolean).join(' · ');}
const nwZoneW=z=>String(z||'').replace(/^.*\//,'').replace(/_/g,' ');
function nwDraft(){const h=(MTR.stats||{}).hrs;return NWM.hrs||(h?{d:h.d|0,e:h.e|0,z:h.z||nwmZone()}:{d:0,e:0,z:nwmZone()});}
const nwHrsSay=D=>{const t=NW_DAYS.map(([k,l])=>{const s=nwSpans(Array.from({length:24},(_,h)=>!!(D[k]>>h&1)));return s.length?`${l}: ${nwJoin(s)}.`:'';}).filter(Boolean).join(' ');return t||'No hours chosen yet.';};
function mtrHoursHTML(){
  const D=nwDraft(),busy=!!MTR.busy,here=nwmZone();
  return `<section id="nwm-hrs" aria-labelledby="nwm-hrh"><h2 class="mtr-h" id="nwm-hrh" tabindex="-1">When you are usually around</h2>
    <p class="hint">Choose the hours when you often have a few minutes. It is no promise: the desk uses it to see at which hours nobody is there for a new nation. Ambassadors and admins see whose hours they are, other mentors only how many. The times are in ${esc(nwZoneW(D.z))} time.${D.z!==here?` <button type="button" class="linkish" data-nwm="hr-zone">Use ${esc(nwZoneW(here))} time</button>`:''}</p>
    ${NW_DAYS.map(([k,l])=>`<fieldset class="nwm-hr"><legend class="lbl">${l}</legend><div>${Array.from({length:24},(_,h)=>`<button type="button" data-nwm="hr" data-k="${k}" data-h="${h}" aria-pressed="${!!(D[k]>>h&1)}" aria-label="${l}, ${nwHh(h)} to ${nwHh(h+1)}">${h}</button>`).join('')}</div></fieldset>`).join('')}
    <p id="nwm-hrs-t" aria-live="polite">${esc(nwHrsSay(D))}</p>
    <div class="row"><button type="button" class="btn small" id="nwm-hrs-y" data-nwm="hr-save"${busy||!NWM.hrs?' disabled':''}>Save my hours</button></div></section>`;
}
/* for each hour, how many nations are founded in it (a column) and how many of the desk are usually around (the number
   under it). An hour with new nations and nobody around is a gap: another colour, and its 0 in bold */
function mtrCoverHTML(){
  nwmCoverLoad(false);const C=NWM.cover,head='<h2 class="mtr-h">Who is around when nations are founded</h2>';
  if(!C)return head+(NWM.coverErr?`<p class="err" role="alert">${esc(NWM.coverErr)}</p>`:'<p class="hint">Counting the hours…</p>');
  const any=C.n>0,max=Math.max(.01,...C.f.d,...C.f.e),gap=(k,h)=>any&&!C.m[k][h]&&C.f[k][h]>0,nr=v=>String(v<1?Math.round(v*100)/100:Math.round(v*10)/10),W={d:5,e:2};
  let all=0,lost=0;for(const [k] of NW_DAYS)for(let h=0;h<24;h++){all+=W[k]*C.f[k][h];if(gap(k,h))lost+=W[k]*C.f[k][h];}
  const holes=NW_DAYS.map(([k,,w])=>{const s=nwSpans(Array.from({length:24},(_,h)=>any&&!C.m[k][h]));return s.length?`${w} (${nwJoin(s)})`:'';}).filter(Boolean);
  const say=!any?'Nobody has given their hours yet, so there is nothing to compare with.':!holes.length?'Somebody is usually around at every hour.':`Nobody is usually around ${holes.join(' and ')}. ${all>0?`${Math.round(100*lost/all)}% of new nations are founded in those hours.`:''}`;
  const tip=(k,h)=>`${nwHh(h)} to ${nwHh(h+1)}: ${nr(C.f[k][h])} nations founded a day${any?`, ${C.m[k][h]||'nobody'} around`:''}`;
  const fig=([k,l])=>`<figure class="nwm-cv"><figcaption>${l}</figcaption><div class="nwm-cvp"><span class="nwm-cvy" aria-hidden="true">${nr(max)} a day</span><div class="nwm-cvg" role="img" aria-label="${l}: nations founded at each hour, and how many of the desk are around. The table below has every number.">${C.f[k].map((v,h)=>`<span class="c${gap(k,h)?' gap':''}" title="${esc(tip(k,h))}"><span class="b"><i style="height:${v>0?Math.max(3,Math.round(100*v/max)):0}%"></i></span>${any?`<b>${C.m[k][h]}</b>`:''}<small>${h%3?'':nwHh(h)}</small></span>`).join('')}</div></div></figure>`;
  return `${head}<p>${esc(say)}</p><p class="hint">${C.n} of the ${C.of} on the desk have given their hours. Nations founded in the last ${C.days} days, in ${esc(nwZoneW(nwmZone()))} time.</p>
    <p class="nwm-cvk"><span><i></i>Nations founded a day</span>${any?'<span class="gap"><i></i>Founded while nobody is around</span><span><b>2</b> How many of the desk are usually around</span>':''}</p>
    ${NW_DAYS.map(fig).join('')}
    <details class="nwm-done nwm-cvt"><summary>The same as a table</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Hour</th><th>Weekdays: founded a day</th><th>Around</th><th>Weekend: founded a day</th><th>Around</th></tr></thead><tbody>${Array.from({length:24},(_,h)=>`<tr><th scope="row">${nwHh(h)}</th>${['d','e'].map(k=>`<td>${nr(C.f[k][h])}</td><td>${any?C.m[k][h]:'–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}
document.addEventListener('input',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.nwmF;if(!k)return;
  if(k==='gx'){if(NWM.give)NWM.give.x=t.value;return;}if(k==='gt')return;
  if(k==='w')NWM.w=t.value;else if(k==='p')NWM.p=t.value;else if(k==='box'){NWM.box=t.value;return;}else if(k==='keep'){NWM.keep=t.checked;return;}
  /* what was missing is being written: the note about it goes */
  if(MTR.err){MTR.err='';const er=document.querySelector('#nwm-ed .err');if(er)er.textContent='';}
  const h=NWM.hold,pv=document.getElementById('nwm-pv');if(!h)return;if(pv)pv.textContent=nwLetter(nwText(),NWM.p,h.name);
  /* still writing near the end of the quarter of an hour: it is kept for another */
  if(h.until-mtrNow()<4*6e4&&!h.more){h.more=true;mtrCall({op:'nwHold',uid:h.uid}).then(r=>{h.until=r.until;h.more=false;},()=>{});}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.nwmF!=='gt'||!NWM.give)return;NWM.give.to=t.value;render();const f=document.getElementById('nwm-gt');if(f)f.focus();});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-nwm]');if(!el)return;const a=el.dataset.nwm,id=el.dataset.id||'';
  if(a==='give'){NWM.give={uid:id,to:'',x:''};MTR.err='';render();const f=document.getElementById('nwm-gt');if(f)f.focus();return;}
  if(a==='give-no'){NWM.give=null;MTR.err='';render();return;}
  if(a==='give-yes'){const g=NWM.give;if(!g)return;mtrDo('nwgive',{op:'nwGive',uid:id,to:g.to,x:g.x.trim()},r=>r.to?`${r.nm} is asked to take over ${r.name}.`:`${r.name} is back on the list.`,()=>{NWM.give=null;nwmLoad(true);});return;}
  if(a==='give-back'){mtrDo('nwno',{op:'nwNo',uid:id},el.dataset.v==='no'?'Their mentor hears that you cannot take it.':'It stays with you.',()=>{if(NWM.hold&&NWM.hold.uid===id)NWM.hold=null;nwmLoad(true);});return;}
  if(a==='hours'){MTR.tab='stats';if(S.view!=='mentors')go('mentors');else render();setTimeout(()=>{const s=document.getElementById('nwm-hrs'),h=document.getElementById('nwm-hrh');if(s)s.scrollIntoView({block:'start'});if(h)h.focus({preventScroll:true});},0);return;}
  /* in place, so the next hour can be chosen at once */
  if(a==='hr'){const D={...nwDraft()},k=el.dataset.k,h=+el.dataset.h;D[k]^=1<<h;NWM.hrs=D;el.setAttribute('aria-pressed',String(!!(D[k]>>h&1)));const t=document.getElementById('nwm-hrs-t'),b=document.getElementById('nwm-hrs-y');if(t)t.textContent=nwHrsSay(D);if(b)b.disabled=!!MTR.busy;return;}
  if(a==='hr-zone'){NWM.hrs={...nwDraft(),z:nwmZone()};render();return;}
  if(a==='hr-save'){const D=NWM.hrs;if(!D)return;mtrDo('nwhours',{op:'nwHours',d:D.d,e:D.e,z:D.z},'Your hours are saved.',r=>{NWM.hrs=null;MTR.stats={...(MTR.stats||{}),hrs:r.d||r.e?{d:r.d,e:r.e,z:r.z}:null};if(NWM.desk)NWM.desk.hrs=!!(r.d||r.e);nwmCoverLoad(true);});return;}
  if(a==='all'){NWM.all=true;render();return;}
  if(a==='view'){if(S.view!=='nation')go('nation');uxVisit(id);return;}
  if(a==='write'){dmOpen(id);return;}
  if(a==='ex'){NWM.w=NW_EX[el.dataset.l||'en'][+el.dataset.v][1];render();const f=document.getElementById('nwm-w');if(f)f.focus();return;}
  if(a==='hold'){const old=NWM.hold;mtrDo('nwhold',{op:'nwHold',uid:id},'',r=>{if(old&&old.uid!==id)mtrCall({op:'nwDrop',uid:old.uid}).catch(()=>{});
      NWM.hold=r;NWM.want='';if(!old||old.uid!==id){NWM.p='';if(!old||(old.lg||'en')!==(r.lg||'en'))NWM.w=null;}nwmLoad(true);setTimeout(()=>{const s=document.getElementById('nwm-ed'),h=document.getElementById('nwm-edh');if(s)s.scrollIntoView({block:'start'});if(h)h.focus({preventScroll:true});},0);});return;}
  if(a==='drop'){mtrDo('nwdrop',{op:'nwDrop',uid:id},'Back on the list.',()=>{if(NWM.hold&&NWM.hold.uid===id)NWM.hold=null;nwmLoad(true);});return;}
  if(a==='send'){const h=NWM.hold,w=nwText(),x=h?nwLetter(w,NWM.p,h.name):'';if(!h||MTR.busy)return;const say=(m,f)=>{MTR.err=m;render();const q=document.getElementById(f);if(q)q.focus();};
    if(w.trim().length<20){say('Write your welcome first, in your own words or from an example.','nwm-w');return;}
    if(NWM.p.trim().length<8){say('Add a line for this nation only. It is what tells them a person wrote it.','nwm-p');return;}
    const keep=NWM.keep&&w.trim()!==nwSaved().trim(),lg=nwLg();
    mtrDo('nwsend',{op:'nwSend',uid:h.uid,x,box:h.box?'':NWM.box},`Your letter${h.box||!NWM.box?'':' and the gift box'} went to ${h.name}.`,r=>{if(keep)mtrCall({op:'nwWords',x:w,l:lg}).catch(()=>{});nwmSent(r,x);});}
});
function mtrDeskView(){
  mtrDeskLoad(false);
  if(!MT_TABS.concat(mtrAmb()?MT_AMB_TABS:[]).some(x=>x[0]===MTR.tab))MTR.tab='queue';
  const t=MTR.tab;let body='';
  if(t==='queue'){const q=mtrQueueShown();body=`<h2 class="mtr-h">Queue</h2><p class="hint">Requests nobody has taken yet, in your languages first, the longest waiting first. Take one and it is yours alone; if you have not answered within 12 hours, it goes back to the queue.</p>
    ${q.length?`<ol class="mtr-rqs">${q.map(r=>mtrReqCard(r,'queue')).join('')}</ol>`:'<p class="mtr-none">The queue is empty. Well done, all of you.</p>'}`;}
  else if(t==='new')body='<h2 class="mtr-h">Newcomers</h2>'+mtrNewHTML();
  else if(t==='mine'){const h=mtrHeld(),done=MTR.held.filter(r=>r.st==='solved'&&mtrNow()-r.la<7*DAY);body=`<h2 class="mtr-h">Your requests</h2>
    ${h.length?`<ol class="mtr-rqs">${h.map(r=>mtrReqCard(r,'mine')).join('')}</ol>`:'<p class="mtr-none">You hold no requests. Take one from the queue.</p>'}
    ${done.length?`<h2 class="mtr-h">Solved this week</h2><ul class="mtr-done">${done.map(r=>`<li><b>${esc(r.nm)}</b>: ${esc(r.x.slice(0,90))}${r.th?` <span class="chip ok">Thanked you</span>${r.th.x?` “${esc(r.th.x)}”`:''}`:''}</li>`).join('')}</ul>`:''}`;}
  else if(t==='qs')body=mtrQsHTML();
  else if(t==='stats')body=mtrStatsHTML();
  else if(t==='second'){const q=mtrSecond();body=`<h2 class="mtr-h">Second opinion</h2><p class="hint">Requests a mentor passed to the ambassadors. Take one to answer it yourself, or give it to a mentor who knows the subject.</p>
    ${q.length?`<ol class="mtr-rqs">${q.map(r=>mtrReqCard(r,'second')).join('')}</ol>`:'<p class="mtr-none">Nothing waiting for a second opinion.</p>'}`;}
  else if(t==='all')body=mtrAllHTML();
  else if(t==='apps')body=mtrAppsHTML();
  return mtrFrame('mentors',body+(MTR.err&&t!=='new'?`<p class="err" role="alert">${esc(MTR.err)}</p>`:''),MTR.tour?mtrTourHTML():'');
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
      <p class="hint">${s.take|0} taken · ${s.ans|0} answered · ${s.solved|0} solved · ${s.thanks|0} thanks · ${s.kept|0} newcomers who stayed · ${s.esc|0} sent on${Number(s.rn)>0?' · first answer in '+Math.max(1,Math.round(Number(s.rsum)/Number(s.rn)/6e4))+' min on average':''}</p>
      <p class="hint">${s.hrs?'Usually around '+esc(nwHrsText(s.hrs)):'Has not said when they are usually around'}</p>
      ${f!=null?`<label class="lbl" for="mta-x-${u}">Why they are removed, sent by letter</label><textarea class="input" id="mta-x-${u}" data-mta-f="rm:${u}" rows="2" maxlength="600">${esc(f)}</textarea>
        <div class="row"><button type="button" class="btn small danger" data-mta="rm-yes" data-uid="${u}"${busy||f.trim().length<10?' disabled':''}>Remove as mentor</button><button type="button" class="btn ghost small" data-mta="rm-no" data-uid="${u}">Cancel</button></div>`
      :`<div class="row"><button type="button" class="btn ghost small" data-mta="rm" data-uid="${u}">Remove…</button><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${u}">Open the player</button></div>`}</li>`;};
  const m=A.month&&A.month.uid?A.month:null;
  return admShell('admin-mentors',head+`
    <h2 class="help-h3">Applications <span class="chip">${waiting.length}</span></h2>${waiting.length?`<ol class="adm-tri">${waiting.map(app).join('')}</ol>`:'<p class="hint" data-none="tray">No applications waiting.</p>'}
    <h2 class="help-h3">Mentor of the Month</h2><p>${m?`${mentorPillOf(m.uid)} <b>${esc(m.nm||'')}</b>, for ${esc(mtrMonthW(m.m))}: ${m.th|0} thanks, ${m.k?`${m.k} ${m.k===1?'newcomer':'newcomers'} who stayed, `:''}${m.s|0} solved.`:'Nobody yet. The first is chosen when a month ends, from the thanks players gave and the newcomers who stayed.'}</p>
    ${mtrCoverHTML().replace('class="mtr-h"','class="help-h3"')}
    <h2 class="help-h3">Mentors <span class="chip">${A.list.length}</span></h2>${A.list.length?`<ol class="adm-tri">${A.list.map(ment).join('')}</ol>`:'<p class="hint">No mentors yet. Accept an application, or appoint one on a player’s page.</p>'}
    ${A.done.length?`<h2 class="help-h3">Decided lately</h2><ul class="adm-tri">${A.done.slice(0,30).map(a=>`<li><p class="adm-tri-h"><span class="chip ${a.st==='accepted'?'ok':''}">${esc(a.st==='accepted'?'Accepted':a.st==='withdrawn'?'Withdrawn':'Declined')}</span> <b>${esc(a.nm||'')}</b> <span class="adm-tri-age">${esc(rel(Number(a.dt)||Number(a.t)||0))}${a.dnm?' · by '+esc(a.dnm):''}</span></p>${a.reason?`<p class="hint">“${esc(a.reason)}”</p>`:''}</li>`).join('')}</ul>`:''}`);
}
  return { helpView: mtrHelpView, deskView: mtrDeskView, newView: () => `<div class="mtr">${mtrNewHTML()}</div>`, mtaView };
};
