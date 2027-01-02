/* ───────── moving into and out of the roleplay region, The Crownlands [RP] (2 January 2027; docs/roleplay-region.md) ─────────
   A move either way founds the nation anew (functions/roleplay-move.js). The World page opens the window here, which says
   what starts again and what stays; the server files the old nation and puts what stays on a ticket; this page then loads in
   the other region, asks for the ticket, and opens the founding page filled in from it (rpmResume). rpmCarry puts what
   stays on the nation as it is founded. The ticket waits on the server, so a page closed halfway, or another device, goes on
   from there: mod/<uid>.rp says that one waits (S.rpw, read at the start: 0440, modRemoved in 0490).
   In the region, achievements, museum and passport pay half their land credits (rpLc, 0090). The staff's warnings open a
   window of their own until they are read. A new player founds there from the founding page, with the same promise (rpmJoin).
   CSS prefix rpm. */
const RPM={st:null,at:0,busy:false,err:'',tick:false,nm:'',to:'',tk:null,res:false,rerr:'',again:0};
const RPM_KEY='edictum.rpm',RPM_BAR='edictum.rpm.bar',RPM_TTL=15*6e4,RPM_BAR_TO=RPS_OPEN+28*864e5;
const rpmFlag=v=>{try{if(v===undefined)return Number(sessionStorage.getItem(RPM_KEY))||0;if(v)sessionStorage.setItem(RPM_KEY,String(v));else sessionStorage.removeItem(RPM_KEY);}catch(e){}return 0;};
const rpmOn=()=>S.mode==='world'&&!!S.nation&&!OBS&&!PV&&!!REG_BY_ID[RP_RID]&&!regDisabled(RP_RID);
/* the region this nation came from, which is the way back */
const rpmHome=()=>{const n=S.nation,h=(RPM.st&&RPM.st.home)||(n&&n.rp&&n.rp.h)||'';return REG_BY_ID[h]&&h!==RP_RID?h:'';};
async function rpmAsk(force){
  if(RPM.asking||!force&&RPM.st&&Date.now()-RPM.at<RPM_TTL)return RPM.st;
  RPM.asking=true;const u=myId();
  try{const r=await mtrCall({op:'rpState'});if(r&&u===myId()){RPM.st=r;RPM.at=Date.now();}}catch(e){}
  RPM.asking=false;return RPM.st;
}
/* what the honours that stay are worth in land credits in a region: half of it in the roleplay region (rpLc) */
function rpmHonours(n,reg){const x={...n,reg};let v=0;try{v=achRankCredits(x)+achTierCredits(x)+dsCredits(x)+digCredits(x)+ppCredits(x);}catch(e){}return v;}

/* ── on the World page: in place of "Move here" (worldDetail, 0190) ── */
function rpmAct(R,vis,visHint){
  const n=S.nation,into=R.id===RP_RID,home=rpmHome();
  if(!into&&home&&R.id!==home&&!regDisabled(home))return `<p class="hint">From ${esc(REG.the)} you can move back to your original region, ${esc(regName(home))}.</p>${vis?`<div class="row">${vis}</div>${visHint}`:''}`;
  return `<p class="hint">${into?`${esc(R.name)} has a move of its own. ${esc(n.name)} starts again there, and keeps its achievements, museum and passport stamps.`:home?`You can move back at any time. ${esc(n.name)} then starts again.`:`You can move to another region at any time. ${esc(n.name)} then starts again.`}</p>
    <div class="row"><button type="button" class="btn" data-act="rpm-open" data-id="${R.id}">${into||!home?'Move here…':'Move back here…'}</button>${vis}</div>${visHint}`;
}

/* ── the window ── */
const RPM_GOES=['Your people (back to 5 million), cities, buildings, land, provinces, treasury and materials','Laws, budget, cabinet and elections','Research and the laboratory','The Moon, space and the asteroid belt',
  'Wars, alliances, treaties, trade, embassies, air routes and the Council seat','Stories, the Chronicle, Games medals and the tutorial','Progress towards achievements you have not earned yet'];
const RPM_STAYS=['Your achievements and the rank they gave you','Your museum with its artefacts, and your passport stamps','Everything you have unlocked in Customise','Your name, flag and look, which you can change as you move','Shop purchases, the Club, Par Pari, letters and settings'];
function rpmForm(){
  const n=S.nation,R=REG_BY_ID[RPM.to];if(!n||!R)return '';
  const into=R.id===RP_RID,back=!into&&!!rpmHome(),st=RPM.st||{},dis=RPM.busy?' disabled':'',nm=esc(R.name),held=into?cquHeld():[];
  const stop=into&&st.ban?`<p>A moderator has closed ${nm} to you${st.ban.why?`: “${esc(st.ban.why)}”`:'.'}</p>`
    :into&&st.wait>0?`<p>You left ${nm} less than 14 days ago. You can move in again in ${esc(fmtWait(st.wait))}.</p>`
    :held.length?`<p>${esc(n.name)} cannot move now.</p><ul>${held.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'';
  const head=`<div class="dwb-in"><p class="eyebrow">${into?'A region for roleplay':back?'The way back':'Another region'}</p><h2 id="rpm-h" tabindex="-1">${back?`Move back to ${nm}?`:`Move to ${nm}?`}</h2>`;
  if(stop)return head+stop+`<div class="row"><button type="button" class="btn" data-act="rpm-close">Close</button></div></div>`;
  const full=rpmHonours(n,'meridian'),half=rpmHonours(n,RP_RID),li=L=>L.map(t=>`<li>${t}</li>`).join('');
  return head+`<p class="dwb-lede">${esc(n.name)} starts again there as a new nation.</p>
    <div class="rpm-two"><section><h3>Starts again</h3><ul>${li(RPM_GOES)}</ul></section><section class="rpm-stay"><h3>Stays</h3><ul>${li(RPM_STAYS)}</ul></section></div>
    <p>${into?`<b>Land credits.</b> Your achievements, museum and passport pay ${fmt0(full)} land credits today. In ${nm} they pay half: ${fmt0(half)}.`:`<b>Land credits.</b> Your achievements, museum and passport pay in full again: ${fmt0(full)} land credits.`}</p>
    <p>${into?'<b>The way back.</b> You can move back to your original region at any time. Your nation is then reset again, and after that you wait 14 days before you can move in again.':`<b>Later.</b> You can move to ${esc(regName(RP_RID))} again after 14 days.`}</p>
    <p class="hint">Your nation as it is today does not come back when you return.</p>
    ${into?`<label class="rps-promise"><input type="checkbox" id="rpm-tick"${RPM.tick?' checked':''}${dis} aria-describedby="rpm-err"> <span>I promise to join in with fair roleplay. I know that I am free to move back to my original region at any time, and that my nation is then reset again.</span></label>`:''}
    <div class="field"><label for="rpm-nm">Type <b translate="no">${esc(n.name)}</b> to confirm</label><input class="input" type="text" id="rpm-nm" autocomplete="off" spellcheck="false" maxlength="80" value="${esc(RPM.nm)}"${dis} aria-describedby="rpm-err"></div>
    <p class="err" id="rpm-err" role="alert">${esc(RPM.err)}</p>
    <div class="row"><button type="button" class="btn danger solid" data-act="rpm-go"${dis}>${RPM.busy?'Moving…':'Move and start again'}</button><button type="button" class="btn ghost" data-act="rpm-close"${dis}>Stay</button></div></div>`;
}
function rpmPaint(focus){
  const d=document.getElementById('rpm-d');if(!d)return;const at=d.scrollTop,was=document.activeElement&&d.contains(document.activeElement)?document.activeElement.id||'':'';
  d.innerHTML=rpmForm();d.scrollTop=at;const el=d.querySelector(focus||(was?'#'+was:'#rpm-h'));if(el)try{el.focus({preventScroll:!focus});}catch(e){}
}
function rpmOpen(to){
  const old=document.getElementById('rpm-d');if(old)old.remove();if(!rpmOn()||to!==RP_RID&&REG.id!==RP_RID||to===REG.id||regDisabled(to))return;
  const d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  Object.assign(RPM,{to,err:'',tick:false,nm:'',busy:false});d.id='rpm-d';d.className='dwb rps-d rpm-d';d.setAttribute('aria-labelledby','rpm-h');d.innerHTML=rpmForm();document.body.appendChild(d);
  d.addEventListener('close',()=>d.remove(),{once:true});d.addEventListener('cancel',e=>{if(RPM.busy)e.preventDefault();});
  d.addEventListener('click',e=>{if(e.target===d&&!RPM.busy)d.close();});
  d.addEventListener('input',e=>{if(e.target.id==='rpm-nm')RPM.nm=e.target.value;else if(e.target.id==='rpm-tick')RPM.tick=e.target.checked;else return;if(RPM.err){RPM.err='';d.querySelector('#rpm-err').textContent='';}});
  d.showModal();try{d.querySelector('#rpm-h').focus({preventScroll:true});}catch(e){}
  rpmAsk(true).then(()=>rpmPaint());
}
async function rpmGo(){
  const n=S.nation;if(RPM.busy||!n)return;const into=RPM.to===RP_RID;
  if(into&&!RPM.tick){RPM.err='Tick the promise first.';rpmPaint('#rpm-tick');return;}
  if(nameFold(RPM.nm)!==nameFold(n.name)){RPM.err='Type your nation’s name as it is written above.';rpmPaint('#rpm-nm');return;}
  RPM.busy=true;RPM.err='';rpmPaint();let r=null;
  /* everything played so far is saved first: the server takes what stays from the saved nation, and refuses an older save */
  try{await flushNow();if(!S.nation||S.nation._dirty)throw new Error('Your nation could not be saved just now. Try again in a moment.');
    r=await mtrCall({op:'rpMove',to:RPM.to,rev:num0(S.nation._rev),...(into?{promise:true}:{})});}
  catch(e){RPM.err=(e&&e.message)||'That did not work. Try again in a moment.';}
  if(!r||!r.ok){RPM.busy=false;rpmPaint();return;}
  rpmLeave(r.to||RPM.to);
}
/* the old nation is gone on the server: this browser lets go of it and loads in the other region */
function rpmLeave(to){
  goneFounded=S.nation&&S.nation.founded||goneFounded;ownLatest=null;conflictPending=false;ownActs=[];ownActsBroken=0;clearTimeout(remoteTimer);remoteTimer=0;remoteDirty=false;
  S.nation=null;saveLocal(null);sgCarry(null);wrCarry(null);rpmFlag(1);
  try{localStorage.removeItem(DRAFT_SS);localStorage.setItem('statehood.region',to);history.replaceState(null,'','#nation');}catch(e){}
  location.reload();
}

/* ── the other side: the founding page, filled in from the ticket ── */
/* where the ticket leads: its region, or the one it came from when that has closed meanwhile, or any that is open */
function rpmTarget(tk){const ok=id=>REG_BY_ID[id]&&!regDisabled(id);return ok(tk.to)?tk.to:tk.from!==RP_RID&&ok(tk.from)?tk.from:(REGIONS.find(R=>R.id!==RP_RID&&ok(R.id))||{id:tk.to}).id;}
function rpmDraft(tk){
  const d=newDraft(),x=tk.d||{};for(const k of ['name','pretitle','motto','capital','leader','currency','animal','demonym'])if(typeof x[k]==='string'&&x[k])d[k]=x[k];
  if(x.flag&&typeof x.flag==='object')d.flag=clone(x.flag);d.demonymTouched=true;d.nmAuto=false;return d;
}
async function rpmResume(){
  if(S.nation||RPM.tk||RPM.res||OBS||PV||S.mode!=='world')return;RPM.res=true;RPM.rerr='';
  try{
    const r=await mtrCall({op:'rpTicket'}),tk=r&&r.tk;
    if(S.nation)return;
    if(!tk){S.rpw=null;rpmFlag(0);return;}
    const to=rpmTarget(tk),k=rpmFlag();
    if(to!==REG.id&&k<4){rpmFlag(k+1);try{localStorage.setItem('statehood.region',to);}catch(e){}location.reload();return;}
    RPM.tk=tk;S.draft=rpmDraft(tk);S.foundFull=true;S.foundErr='';S.view='nation';
  }catch(e){RPM.rerr='Your nation’s papers could not be fetched just now.';RPM.again=Date.now()+8000;}
  finally{RPM.res=false;if(!S.nation)render();}
}
function rpmNote(){
  const tk=RPM.tk,into=REG.id===RP_RID,nm=esc(tk.nm||'Your nation');
  return `<div class="info rpm-note" role="status"><p><b>${tk.by==='staff'?`A moderator moved ${nm} out of ${esc(regName(RP_RID))}.`:into||tk.first?`${nm} is moving to ${esc(REG.name)}.`:`${nm} is moving back to ${esc(REG.name)}.`}</b>${tk.by==='staff'&&tk.why?` “${esc(tk.why)}”`:''}</p>
    <p>Answer the founding questions and found it here. Your achievements, museum, passport stamps, everything you unlocked and your nation’s look are packed and come along, also if you choose another name or flag.</p></div>`;
}
foundView=(f=>function(){
  if(S.nation||OBS||PV)return f.apply(this,arguments);
  if(!RPM.tk){if(!S.rpw&&!rpmFlag())return f.apply(this,arguments);
    return `<div class="found"><header class="found-head"><span class="wordmark">Edictum</span></header><div class="empty" role="status"><p class="empty-h">Your nation is on its way</p><p>${RPM.rerr?esc(RPM.rerr)+' Trying again in a moment.':'The archives are crated and the museum is packed. One moment, please.'}</p></div></div>`;}
  S.foundFull=true;const h=f.apply(this,arguments);if(typeof h!=='string')return h;
  return h.replace(/<p class="found-back">[\s\S]*?<\/p>/,'').replace('<div class="found-intro">',()=>rpmNote()+'<div class="found-intro">');
})(foundView);
/* the region is settled, and it has room: a move in is let in to a full region, as any move is */
foundRegionBox=(f=>function(){return RPM.tk?'':f.apply(this,arguments)+(rpmJoins(REG.id)?rpmJoinHTML():'');})(foundRegionBox);
regFull=(f=>function(id){return RPM.tk&&id===REG.id?false:f.apply(this,arguments);})(regFull);
/* what the founding page draws at random for a newcomer (flag, motto, capital left as offered) stays as the nation had it */
hmAutoFlag=(f=>function(){return RPM.tk?undefined:f.apply(this,arguments);})(hmAutoFlag);
hmAutoFacts=(f=>function(){return RPM.tk?undefined:f.apply(this,arguments);})(hmAutoFacts);
/* ── a new player founds there from the founding page, once the region is open (the owner, 2 January 2027) ──
   The page says what the region is and asks for the promise, in the quick card and in the charter; the nation carries it to
   the server (n.rp.k 'new'), which refuses one without it. The tick stays over the reload into the region (this tab only). */
const RPM_JOIN='edictum.rpm.join',RPM_TICK='Tick the promise first.';
function rpmJoin(v){try{if(v===undefined)return RPM.join===true||sessionStorage.getItem(RPM_JOIN)==='1';RPM.join=!!v;if(v)sessionStorage.setItem(RPM_JOIN,'1');else sessionStorage.removeItem(RPM_JOIN);}catch(e){}return RPM.join===true;}
const rpmJoins=id=>id===RP_RID&&!S.nation&&!RPM.tk&&S.mode!=='local'&&!OBS&&!PV&&!regDisabled(RP_RID);
function rpmJoinHTML(){
  return `<div class="rpm-join"><p><b>${esc(regName(RP_RID))} is a region for roleplay only.</b> Everybody there joins in with the roleplay. A moderator can warn a player who does not, move them out, or close the region to them. Achievements, museum and passport pay half their land credits there.</p>
    <label class="rps-promise"><input type="checkbox" id="rpm-join"${rpmJoin()?' checked':''}> <span>I promise to join in with fair roleplay. I know that I am free to move to another region at any time, and that my nation is then reset.</span></label></div>`;
}
function rpmJoinAsk(){S.foundErr=RPM_TICK;render();const el=document.getElementById('rpm-join');if(el)try{el.scrollIntoView({block:'center'});el.focus({preventScroll:true});}catch(e){}}
document.addEventListener('change',e=>{if(e.target.id!=='rpm-join')return;rpmJoin(e.target.checked);if(S.foundErr===RPM_TICK){S.foundErr='';for(const p of document.querySelectorAll('.err'))if(p.textContent===RPM_TICK)p.textContent='';}});
hmQuickCard=(f=>function(){
  const h=f.apply(this,arguments);if(typeof h!=='string'||!rpmJoins(hmSel()))return h;
  let i=h.indexOf('<p class="err" role="alert">');if(i<0)i=h.indexOf('<button class="btn big hm-go-q"');return i<0?h:h.slice(0,i)+rpmJoinHTML()+h.slice(i);
})(hmQuickCard);
/* asked before the page loads again in the region; the charter asks on its own page */
hmReady=(f=>function(act){if(act==='quick'&&rpmJoins(hmSel())&&!rpmJoin()){rpmJoinAsk();return false;}return f.apply(this,arguments);})(hmReady);
hmLabChip=(f=>function(id){return id===RP_RID?' <span class="chip hi">Roleplay</span>':f.apply(this,arguments);})(hmLabChip);
wrFoundCarry=(f=>function(n,now){const r=f.apply(this,arguments);if(RPM.tk)rpmCarry(n,now);else if(rpmJoins(REG.id)){n.rp={k:'new',t:now};rpmJoin(false);}return r;})(wrFoundCarry);
/* what stays, on the nation as it is founded (found, before its first commit) */
function rpmCarry(n,now){
  const tk=RPM.tk,c=tk.c&&typeof tk.c==='object'?tk.c:{},bare=landEarned(n);
  for(const k of Object.keys(c))n[k]=clone(c[k]);
  n.rp={k:tk.k,t:now,h:REG.id===RP_RID?tk.from:''};if(!n.rp.h)delete n.rp.h;
  /* the pieces that came from what has been reset (a building, a story, letters written) are kept by name (rpuHeld, 0160) */
  delete n.rpu;const have=unlocksOf(n),u=[...new Set([].concat(c.cz&&Array.isArray(c.cz.u)?c.cz.u:[],Array.isArray(c.rpu)?c.rpu:[]))].filter(id=>rpuOk(id)&&!have.has(id));if(u.length)n.rpu=u;
  n.regs=[...new Set((Array.isArray(n.regs)?n.regs:[]).concat(tk.from,REG.id))].filter(r=>REG_BY_ID[r]);
  /* the gifts' marks stay so that none is given twice, and some of them pay land credits as long as they stand (riddles,
     recruits, Christmas): what they would pay is taken off, as the credits lost in a move are (n.mvl) */
  const kept=achRankCredits(n)+achTierCredits(n)+dsCredits(n)+digCredits(n)+ppCredits(n),more=landEarned(n)-bare-kept;if(more>0)n.mvl=more;
  n.log.push({t:now-1,k:'move',a:tk.from,b:REG.id,fx:REG.name});
  RPM.tk=null;S.rpw=null;rpmFlag(0);RPM.st=null;
}
/* whether a ticket waits is known once the account's records are in (S.rpw: connect, 0440; modRemoved, 0490), or from the
   page this one came from (rpmFlag) */
setInterval(()=>{if(!S.nation&&S.mode==='world'&&!RPM.tk&&(S.rpw||rpmFlag())&&Date.now()>=RPM.again)rpmResume();},500);
/* founding there takes the promise, and a player the region is closed to, or who left it less than 14 days ago, is told so
   before the nation is made (the server has the last word: rpGate). No answer in eight seconds is no reason to wait */
found=(f=>function(){
  if(!rpmJoins(REG.id)||S.mode!=='world'||RPM.may)return f.apply(this,arguments);
  if(!rpmJoin()){HM.wait='';rpmJoinAsk();return;}
  if(RPM.asked)return;RPM.asked=true;hmEngage();if(!HM.wait)HM.wait='quick';S.foundErr='';render();
  const go=()=>f.apply(this,arguments);
  Promise.race([rpmAsk(true),new Promise(ok=>setTimeout(ok,8000))]).then(st=>{
    RPM.asked=false;HM.wait='';if(S.nation)return;
    const no=!st?'':st.ban?`A moderator has closed ${REG.name} to you. Choose another region.`:!st.in&&st.wait>0?`You left ${REG.name} less than 14 days ago. Choose another region, or come back in ${fmtWait(st.wait)}.`:'';
    if(no){S.foundErr=no;render();return;}RPM.may=true;go();});
})(found);

/* ── the staff's word: a window until it is read ── */
function rpmWarn(){
  const w=RPM.st&&Array.isArray(RPM.st.w)?RPM.st.w:[];if(!w.length||document.getElementById('rpm-w')||document.querySelector('dialog[open]')||!S.nation)return;
  const d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  d.id='rpm-w';d.className='dwb rps-d';d.setAttribute('aria-labelledby','rpm-w-h');
  d.innerHTML=`<div class="dwb-in"><p class="eyebrow">${esc(regName(RP_RID))}</p><h2 id="rpm-w-h" tabindex="-1">A word from the moderators</h2><p class="dwb-lede">This region is strictly for roleplay. A moderator wrote to you:</p>
    <ul class="rps-rules">${w.map(x=>`<li><span>${esc(x.x)}</span><br><span class="hint">${esc(fmtDate(x.t))}</span></li>`).join('')}</ul>
    <p class="hint">After a warning, a moderator can move a nation out of the region. Questions? Create a support ticket on the Help page.</p><div class="row"><button type="button" class="btn" data-act="rpm-read">I have read this</button></div></div>`;
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});d.addEventListener('cancel',e=>e.preventDefault());d.showModal();try{d.querySelector('#rpm-w-h').focus({preventScroll:true});}catch(e){}
}
async function rpmRead(){
  const d=document.getElementById('rpm-w'),t=Math.max(0,...(RPM.st&&RPM.st.w||[]).map(x=>x.t));if(RPM.st)RPM.st.w=[];if(d)d.close();
  try{await mtrCall({op:'rpSeen',t});}catch(e){RPM.at=0;}
}
/* asked when the page opens in the region, and every quarter of an hour while it is looked at */
setInterval(()=>{if(REG.id!==RP_RID||document.hidden||S.mode!=='world'||!S.nation||OBS||PV)return;if(!RPM.st||Date.now()-RPM.at>RPM_TTL)rpmAsk().then(rpmWarn);else rpmWarn();},5000);

/* ── once the region is open: its bar for the players who signed up (the sign-up's own bar ends that day) ── */
function rpmBarHTML(){
  return `<section class="rps-bar" aria-labelledby="rpm-b-h">${RPS_CROWN}<div class="rps-x"><p class="rps-h" id="rpm-b-h">${esc(regName(RP_RID))} is open</p><p>You signed up for the region for roleplay. Move there when you like: first you see exactly what starts again and what stays.</p></div>
    <button type="button" class="btn small" data-act="rpm-open" data-id="${RP_RID}">Move there…</button><button type="button" class="btn ghost small" data-act="rpm-bar-no">Not now</button></section>`;
}
function rpmBarOn(){const now=Date.now();if(now<RPS_OPEN||now>RPM_BAR_TO||!rpmOn()||REG.id===RP_RID||myFall())return false;let no=null;try{no=localStorage.getItem(RPM_BAR);}catch(e){}return no!==myId();}
function rpmTop(h){if(typeof h!=='string'||!rpmBarOn())return h;setTimeout(rpsAsk,0);return rpsT()?rpmBarHTML()+h:h;}
nationView=(f=>function(){return rpmTop(f.apply(this,arguments));})(nationView);
for(const v of ['world','greatmap'])VIEWS_EXT[v]=(f=>function(){return rpmTop(f.apply(this,arguments));})(VIEWS_EXT[v]);
/* in the region: the pages of what pays half say so */
for(const v of ['achievements','museum','passport'])if(VIEWS_EXT[v])VIEWS_EXT[v]=(f=>function(){const h=f.apply(this,arguments);if(typeof h!=='string'||REG.id!==RP_RID||!S.nation||OBS)return h;
  const i=h.indexOf('</header>'),t=`<p class="info rpm-half">In ${esc(REG.the)}, achievements, museum and passport pay half their land credits.</p>`;return i<0?t+h:h.slice(0,i+9)+t+h.slice(i+9);})(VIEWS_EXT[v]);

document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="rpm-"]');if(!el)return;const a=el.dataset.act;
  if(a==='rpm-open')rpmOpen(el.dataset.id);
  else if(a==='rpm-close'){const d=document.getElementById('rpm-d');if(d&&!RPM.busy)d.close();}
  else if(a==='rpm-go')rpmGo();
  else if(a==='rpm-read')rpmRead();
  else if(a==='rpm-bar-no'){try{localStorage.setItem(RPM_BAR,myId());}catch(err){}render();}
});
/* in How to play, under The known world (0140), from the day the region is open */
function rpmHelp(){return regDisabled(RP_RID)?'':`<p><b>The roleplay region.</b> ${esc(regName(RP_RID))} is a region for roleplay only. It is connected to the world like any other region, and its moderators see to it that everybody joins in with the roleplay.</p>
  <p>New players can found their nation there. If you already have a nation, you move there on <a href="#world">the World page</a>. Your nation starts again, and keeps its achievements, museum, passport stamps and everything you unlocked. Achievements, museum and passport pay half their land credits there. You can move back to your original region at any time: your nation is then reset again, and you can move in again after 14 days.</p>
  <p>A moderator can warn a player who does not join in, move them out, or close the region to them.</p>`;}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.rpm=()=>({RPM,ACH_BY_ID,COL_BY_ID,landEarned});}catch(e){}
