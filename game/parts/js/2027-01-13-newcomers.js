/* ───────── newcomers: a mentor's welcome, its gift box and "Your mentor" (2 January 2027; docs/newcomers.md) ─────────
   The owner asked (2 January 2027) that mentors and ambassadors see who joined and when they were last online, and write
   each of them a welcome in their own voice, with a gift box: "direct contact with other human". The rules are the
   server's (functions/newcomers.js, the civic ops nw…), and one document tells a new nation all of it: ambGreet/{uid}.

   Here: what the new nation sees (the letter that opens on its screen with a box to open and a field to write back, the
   bar on its Nation page for two weeks with "Did your mentor help?" after three days, and before any of it the language
   it reads best), what the desk asks the server (the list, the figures; its pages are
   game/lazy/mentor.js), fair play (no offers from a mentor in the first week), and the call for mentors in a region that
   has none. Prefix nwm. */
const NWM_LOOK=17*DAY,NWM_HELP=3*DAY,NWM_YOUNG=3*DAY,NWM_NEXT=20*36e5,NWM_FAIR=7*DAY,NWM_CALL=20,NWM_SILENT=14*DAY;
/* the boxes (NW_BOX in functions/newcomers.js says the same; test/newcomers.test.mjs holds them together) */
const NWM_BOX={b:{n:'The Builder’s box',r:{timber:30,iron:30}},m:{n:'The Merchant’s box',r:{goods:30,oil:30}},s:{n:'The Statesman’s box',r:{lc:2}}};
const NWM_LANGS=[['en','English','English'],['fr','Français','French'],['es','Español','Spanish']];
const nwmLangW=l=>(NWM_LANGS.find(x=>x[0]===l)||[])[2]||'';
const NWM={u:'',me:null,lg:'',lgAt:0,later:false,re:'',sent:false,ask:null,busy:'',err:'',
  desk:null,deskAt:0,deskBusy:false,deskErr:'',hold:null,w:null,p:'',box:'b',keep:true,want:'',all:false,fig:null,figAt:0,figBusy:false,figErr:'',fair:new Map(),fairU:'',
  give:null,hrs:null,cover:null,coverAt:0,coverBusy:false,coverErr:'',
  call:null,callBusy:false};
/* what a box, or one half of it, holds, in words */
function nwmWords(k,half){const r=(NWM_BOX[k]||{}).r||{},d=half?2:1;
  return Object.entries(r).map(([x,v])=>x==='lc'?`${v/d} land credit${v/d===1?'':'s'}`:`${v/d} ${resName(x).toLowerCase()}`).join(' and ');}

/* ── the new nation: its letter ── */
function nwmRead(v){
  if(!v||v.wrote!==true||typeof v.by!=='string'||!v.by)return null;const t=num0(v.t);
  return {by:v.by,nm:String(v.nm||'A mentor').slice(0,80),r:['mentor','amb','mod','admin'].includes(v.r)?v.r:'mentor',mr:String(v.mr||''),t,x:String(v.x||'').slice(0,1500),bx:NWM_BOX[v.bx]?v.bx:'',bt:num0(v.bt)||t,
    o1:num0(v.o1),o2:num0(v.o2),sn:num0(v.sn),sw:num0(v.sw),left:v.left===true,gave:v.gave===true,th:num0(v.th),pb:v.pb&&typeof v.pb==='object'?{u:String(v.pb.u||''),t:num0(v.pb.t)}:null,rp:!!v.rp,until:num0(v.until)||t+14*DAY};
}
function nwmListen(){
  const n=S.nation;if(NWM.u!==S.uid){NWM.u=S.uid;NWM.me=null;NWM.lg='';NWM.later=false;NWM.ask=null;NWM.sent=false;NWM.re='';}
  if(!S.db||!S.uid||S.mode!=='world'||PV||OBS||!n||n.npc||!(mtrNow()-num0(n.founded)<NWM_LOOK))return;
  mtrSub('mine:welcome',S.db.doc('ambGreet/'+S.uid),s=>{const d=s.exists?s.data()||{}:null,v=nwmRead(d),o=NWM.me;NWM.lg=d&&NWM_LANGS.some(x=>x[0]===d.lg)?d.lg:'';if(v&&o&&v.t!==o.t&&v.by!==o.by){NWM.sent=false;NWM.later=false;}NWM.me=v;/* another mentor's letter */if(S.view==='nation')quietRender();nwmPaint();});
}
mtrListen=(f=>function(){const r=f.apply(this,arguments);try{nwmListen();nwmFairLoad();}catch(e){}return r;})(mtrListen);
/* the welcome this nation still has: not one written to a nation its player dissolved before it */
function nwmMine(now=Date.now()){const v=NWM.me,n=S.nation;return v&&n&&!OBS&&!PV&&S.mode==='world'&&v.until>now&&v.t>num0(n.founded)-6e5?v:null;}
const nwmGot=h=>!!(S.nation&&num0(S.nation.nwb)&h);
/* which half can be opened now: 1, 2, or 0 */
function nwmReady(v,now=Date.now()){return !v||!v.bx?0:!nwmGot(1)?1:!nwmGot(2)&&now>=v.bt+NWM_NEXT?2:0;}
const nwmPill=v=>v.r==='amb'?AMB_PILL:v.r==='mod'?MOD_PILL:v.r==='admin'?STAFF_PILL:mentorPillOf(v.by);
function nwmDue(now=Date.now()){const v=nwmMine(now);return !!v&&(!v.sw||(v.left||v.gave)&&!!v.x)&&!NWM.later&&(!v.sn||nwmReady(v,now)>0);}
/* the box as it stands: one half to open, or what came out and when the other half opens */
function nwmBoxHTML(v){
  if(!v.bx)return '';
  const h=nwmReady(v),k=v.bx,B=NWM_BOX[k],busy=NWM.busy==='box',wait=!h&&nwmGot(1)&&!nwmGot(2),all=nwmGot(1)&&nwmGot(2);
  const say=h===1?'A gift box came with the letter. Open it.':h===2?'The second half of your gift box is ready. Open it.'
    :wait?`You opened the first half: ${nwmWords(k,true)}. The second half opens ${esc(nwmWhen(v.bt+NWM_NEXT))}, with as much again and a card pattern only a mentor can give.`
    :all?`You opened all of it: ${nwmWords(k)}, and the Lanterns card pattern for your nation’s card.`:'';
  return `<div class="m100-gift nwm-gift${h?'':' open'}" id="nwm-gift"><button type="button" class="m50-box nwm-b${{b:1,m:2,s:3}[k]}" data-nwm-me="open" data-h="${h}"${busy||!h?' disabled':''} aria-label="${h?`Open ${h===2?'the second half of ':''}the gift box: ${esc(B.n)}`:esc(B.n)+', opened'}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>
    <p class="m100-n">${esc(B.n)}</p><p class="nwm-say" aria-live="polite">${say}</p>${all?'<p><button type="button" class="linkish small" data-nwm-me="card">Put the Lanterns on your card</button></p>':''}</div>`;
}
/* when something later today or tomorrow is: "at 14:05", "tomorrow at 14:05" */
function nwmWhen(t){const d=new Date(t),now=new Date();return (d.toDateString()===now.toDateString()?'today':d.toDateString()===new Date(+now+DAY).toDateString()?'tomorrow':'on '+fmtDate(t))+' at '+fmtTime(t);}
function nwmShowHTML(v){
  const n=S.nation,no=NWM.sent||!!v.sw,far=v.mr&&v.mr!==REG.id&&REG_BY_ID[v.mr]?', from '+esc(regName(v.mr)):'';
  return `<div class="m50 m100 nwm" role="dialog" aria-modal="true" aria-labelledby="nwm-h"><p class="eyebrow">A letter for ${esc(n.name)}</p>
    <h2 class="h2" id="nwm-h" tabindex="-1">${esc(v.nm)} wrote to you</h2><p class="nwm-who">${v.left?'':nwmPill(v)}<span>A player like you${far}${v.left?', who has since stopped as a mentor':v.sw?'':', and your mentor for your first two weeks'}.</span></p>
    ${v.x?`<div class="nwm-x" tabindex="0">${esc(v.x)}</div>`:''}
    ${nwmBoxHTML(v)}
    ${NWM.sent?`<p class="ok" role="status">Your answer is on its way. ${esc(v.nm)}’s next letter comes in Messages.</p>`
      :no?''/* nobody to write back to until the next mentor writes */:`<form id="nwm-f"><label class="lbl" for="nwm-re">Write back</label><textarea class="input" id="nwm-re" rows="3" maxlength="1500" placeholder="Say hello, or ask anything about the game">${esc(NWM.re)}</textarea></form>`}
    <p class="err" role="alert">${esc(NWM.err)}</p>
    <div class="m100-foot">${no?'':'<button type="submit" form="nwm-f" class="btn">Send your answer</button>'}<button type="button" class="${no?'btn':'linkish small'}" data-nwm-me="close">${no?'Close':'Later'}</button></div></div>`;
}
function nwmShow(){
  const v=nwmMine();if(!v||document.getElementById('nwm'))return;
  const o=document.createElement('div');o.id='nwm';o.className='m50-bg m100-bg';o.innerHTML=nwmShowHTML(v);document.body.appendChild(o);
  const h=o.querySelector('#nwm-h');if(h)try{h.focus({preventScroll:true});}catch(e){}
}
/* drawn again in place, the field being typed in kept as it is */
function nwmPaint(focus){
  const o=document.getElementById('nwm'),v=o&&nwmMine();if(!o)return;if(!v){o.remove();return;}
  const a=document.activeElement,typing=a&&a.id==='nwm-re',at=typing?[a.selectionStart,a.selectionEnd]:null,top=o.scrollTop;
  o.innerHTML=nwmShowHTML(v);o.scrollTop=top;
  const el=focus?o.querySelector(focus):typing?o.querySelector('#nwm-re'):null;if(el)try{el.focus({preventScroll:true});if(at)el.setSelectionRange(at[0],at[1]);}catch(e){}
}
function nwmClose(){
  const o=document.getElementById('nwm'),v=nwmMine();NWM.later=true;NWM.err='';if(o)o.remove();
  if(v&&!v.sn){v.sn=Date.now();mtrCall({op:'nwSeen'}).catch(()=>{v.sn=0;});}
  quietRender();
}
/* an ordinary letter to the mentor, as Messages writes one; the conversation open there and its draft come back after */
async function nwmLetter(peer,x){
  await xnLoad(peer);if(!dmFind(peer))throw new Error('That nation could not be found. It may have been dissolved.');
  const keep=[S.msgPeer,S.msgDraft,S.dmCompose],was=dmDrafts()[peer];
  S.msgPeer=peer;S.msgDraft=x;S.dmCompose={};S.msgErr='';sendDm();const bad=S.msgErr;
  [S.msgPeer,S.msgDraft,S.dmCompose]=[keep[0],keep[1]||'',keep[2]||{}];S.msgErr='';if(was)dmDrafts()[peer]=was;dmDraftKeep();
  if(bad)throw new Error(bad);
}
async function nwmAnswer(){
  const v=nwmMine(),x=NWM.re.trim();if(!v||NWM.busy)return;
  if(!x){NWM.err='Write a few words first.';nwmPaint('#nwm-re');return;}
  NWM.busy='re';NWM.err='';
  try{await nwmLetter(v.by,x);NWM.re='';NWM.sent=true;}catch(e){NWM.err=(e&&e.message)||'That did not work. Try again in a moment.';}
  NWM.busy='';nwmPaint(NWM.sent?'[data-nwm-me="close"]':'#nwm-re');
}
/* half h of the box: the server marks it opened and says whether to pay it; the stock and the credits are this game's */
async function nwmOpen(h){
  const v=nwmMine();if(!v||NWM.busy||nwmReady(v)!==h)return;
  NWM.busy='box';NWM.err='';nwmPaint();let r=null;
  try{r=await mtrCall({op:'nwOpen',h});}catch(e){NWM.err=(e&&e.message)||'The box did not open. Try again in a moment.';}
  NWM.busy='';
  if(r&&S.nation&&!nwmGot(h)){
    const m=clone(S.nation),g=r.r||{};m.nwb=num0(m.nwb)|h;
    if(r.pay){if(g.lc)addBonusCredits(m,g.lc);else m._rcg=[g];}
    commit(m);toast(r.pay?`${S.nation.name} receives ${nwmWords(v.bx,true)}${h===2?', and the Lanterns card pattern':''}.`:'This half had been opened before.');
  }
  nwmPaint('#nwm-gift .linkish, [data-nwm-me="close"]');if(S.view==='nation')quietRender();
}
/* the letter opens by itself, as the gifts do, and never over another window or a field being typed in */
setInterval(()=>{try{
  const n=S.nation;if(!n||n.npc||navigator.webdriver&&!window.EDICTUM_NWM||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  const a=document.activeElement;if(!nwmDue()||document.getElementById('nwm')||document.querySelector('.m50-bg,dialog[open]')||a&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName))return;
  nwmShow();}catch(e){}},2000);

/* ── the language its player reads best, for the one who writes to it ──
   Asked once, in a nation's first three days; a game set to French or Spanish says so by itself. The choice is kept in this
   browser and sent once the nation is saved (ambGreet/{uid}.lg, the server's) */
const NWM_LG='edictum.nwm.lang';
function nwmLangKept(){try{const v=JSON.parse(localStorage.getItem(NWM_LG)||'null');return v&&v.u===S.uid&&NWM_LANGS.some(x=>x[0]===v.l)?v:null;}catch(e){return null;}}
const nwmLangKeep=(l,sent)=>{try{localStorage.setItem(NWM_LG,JSON.stringify({u:S.uid,l,...(sent?{s:1}:{})}));}catch(e){}};
function nwmLangSet(l){nwmLangKeep(l);NWM.lgAt=0;nwmLangSend();}
/* the choice as it stands: one just made, else what the server has */
const nwmLangNow=()=>{const k=nwmLangKept();return k&&!k.s?k.l:NWM.lg;};
/* (a nation founded again by a move into or out of the roleplay region, which names its ticket, is no newcomer) */
const nwmYoung=(now=mtrNow())=>{const n=S.nation;return !!(n&&!n.npc&&!(n.rp&&n.rp.k&&n.rp.k!=='new')&&!OBS&&!PV&&S.mode==='world'&&S.uid&&now-num0(n.founded)<NWM_YOUNG);};
function nwmLangSend(){
  const n=S.nation,k=nwmLangKept(),own=!k&&!NWM.lg&&!NWM.me&&uiLang()!=='en'&&nwmYoung(),l=k&&!k.s?k.l:own?uiLang():'';
  if(!l||!MTR.L['mine:welcome']||!(num0(n&&n._rev)>0)||OBS||PV||S.mode!=='world'||mtrNow()-NWM.lgAt<6e4)return;
  if(l===NWM.lg){nwmLangKeep(l,true);return;}
  NWM.lgAt=mtrNow();mtrCall({op:'nwLang',l}).then(()=>{NWM.lg=l;nwmLangKeep(l,true);},()=>{});
}
setInterval(()=>{try{if(nwmYoung()||NWM.me&&NWM.me.sw)nwmLangSend();}catch(e){}},5000);
function nwmLangAsk(){return NWM_LANGS.map(([k,l])=>`<button type="button" class="btn ghost small" lang="${k}" data-nwm-me="lang" data-v="${k}"${nwmLangNow()===k?' aria-pressed="true"':''}>${l}</button>`).join('');}
function nwmLangBar(){
  if(!nwmYoung()||nwmMine()||NWM.lg||nwmLangKept()||uiLang()!=='en')return '';
  return `<section class="nwm-bar nwm-lang" aria-labelledby="nwm-lh"><div class="nwm-bx"><p class="nwm-h" id="nwm-lh">A mentor may write to you in your first days</p><p>Which language do you read best?</p></div><div class="row">${nwmLangAsk()}</div></section>`;
}

/* ── "Did your mentor help?", three days after the letter, once for each mentor ──
   A no stays out of the record the mentor's game can read, so it is remembered in this browser, and by the server */
const nwmHelpKept=v=>{try{return localStorage.getItem('edictum.nwm.help')===S.uid+':'+v.t;}catch(e){return false;}};
const nwmHelpDue=(v,now=mtrNow())=>!!v&&!v.sw&&v.sn>0&&!v.th&&now-v.t>=NWM_HELP&&!nwmHelpKept(v);
async function nwmHelp(y){
  const v=nwmMine();if(!v||NWM.busy)return;NWM.busy='help';NWM.err='';render();
  try{const r=await mtrCall({op:'nwThank',y});try{localStorage.setItem('edictum.nwm.help',S.uid+':'+v.t);}catch(e){}
    if(r&&r.again)toast('You had answered this before.');else if(y)toast(`${v.nm} hears that they helped you.`);else NWM.ask={k:'no',x:''};}
  catch(e){NWM.err=(e&&e.message)||'That did not work. Try again in a moment.';}
  NWM.busy='';render();
}

/* ── "Your mentor", above the Nation page for two weeks ── */
function nwmBar(){
  const v=nwmMine();if(!v)return '';const q=NWM.ask,busy=!!NWM.busy,h=nwmReady(v);
  /* another mentor is to come: asked for, because this one lost the role (left; 'gone', its account closed), or put back on
     the list by them (gave). The box stays the nation's */
  if(v.sw)return `<section class="nwm-bar" aria-label="Your mentor"><div class="nwm-bx"><p class="nwm-h">${v.left?'Your mentor has stopped':v.gave?'Your next mentor will write to you':'You asked for another mentor'}</p><p>${v.left||v.gave?(v.gave?esc(v.nm)+' cannot be your mentor any longer. ':v.by!=='gone'?esc(v.nm)+' is no longer a mentor. ':'')+'Your nation is back on the mentors’ list.':'The mentors can see it on their list.'} The next one to write to you is your mentor from then on.</p></div>${h?'<div class="row"><button type="button" class="btn small" data-nwm-me="show">Open the gift box</button></div>':''}
    <div class="nwm-ask nwm-lang"><p>The language you read best:</p><div class="row">${nwmLangAsk()}</div></div></section>`;
  return `<section class="nwm-bar" aria-labelledby="nwm-bh"><div class="nwm-bx"><p class="nwm-h" id="nwm-bh">Your mentor: ${esc(v.nm)} ${rgcRoleIc(nwmPill(v))}</p>
      <p>${h===2?'The second half of your gift box is ready.':h===1?'There is a gift box for you to open.':'Ask anything about the game. They wrote to you '+esc(rel(v.t))+'.'}</p></div>
    <div class="row">${h?'<button type="button" class="btn small" data-nwm-me="show">Open the gift box</button>':''}<button type="button" class="btn${h?' ghost':''} small" data-nwm-me="write">Write to them</button>${h?'':'<button type="button" class="btn ghost small" data-nwm-me="show">Read their letter</button>'}
      <button type="button" class="linkish small" data-nwm-me="other"${busy?' disabled':''}>Ask for another mentor</button>${v.rp?'':`<button type="button" class="linkish small" data-nwm-me="report"${busy?' disabled':''}>Report</button>`}</div>
    ${!q&&nwmHelpDue(v)?`<div class="nwm-ask nwm-help"><p><b>Did ${esc(v.nm)} help you?</b> A yes thanks them. They are not told about a no.</p><div class="row"><button type="button" class="btn small" data-nwm-me="help-yes"${busy?' disabled':''}>Yes, thank them</button><button type="button" class="btn ghost small" data-nwm-me="help-no"${busy?' disabled':''}>Not really</button></div><p class="err" role="alert">${esc(NWM.err)}</p></div>`:''}
    ${q&&q.k==='no'?`<div class="nwm-ask"><p>Thank you for saying so. Would you like another mentor? ${esc(v.nm)} is not told why, and your gift box stays yours.</p><div class="row"><button type="button" class="btn small" data-nwm-me="ask-yes"${busy?' disabled':''}>Ask for another</button><button type="button" class="btn ghost small" data-nwm-me="ask-no">Stay with ${esc(v.nm)}</button></div><p class="err" role="alert">${esc(NWM.err)}</p></div>`
      :q?`<div class="nwm-ask">${q.k==='other'?`<p>Ask for another mentor? ${esc(v.nm)} is not told why. Your gift box stays yours.</p>`
      :`<label class="lbl" for="nwm-rx">What went wrong? The Edictum team reads it with their letter. They also read it if a mentor asks you for trades, land or an alliance in your first week.</label><textarea class="input" id="nwm-rx" rows="3" maxlength="1000">${esc(q.x)}</textarea>`}
      <div class="row"><button type="button" class="btn small" data-nwm-me="ask-yes"${busy?' disabled':''}>${q.k==='other'?'Ask for another':'Send the report'}</button><button type="button" class="btn ghost small" data-nwm-me="ask-no">Cancel</button></div><p class="err" role="alert">${esc(NWM.err)}</p></div>`:''}</section>`;
}
async function nwmAskSend(){
  const q=NWM.ask;if(!q||NWM.busy)return;const x=String(q.x||'').trim();
  if(q.k==='report'&&x.length<10){NWM.err='Say in a sentence or two what went wrong.';render();return;}
  NWM.busy='ask';NWM.err='';render();
  try{await mtrCall(q.k!=='report'?{op:'nwOther'}:{op:'nwReport',x});NWM.ask=null;toast(q.k!=='report'?'The mentors can see that you asked.':'Your report is with the Edictum team.');}
  catch(e){NWM.err=(e&&e.message)||'That did not work. Try again in a moment.';}
  NWM.busy='';render();
}
nationView=(f=>function(){const h=f.apply(this,arguments);if(myFall())return h;try{return nwmBar()+nwmLangBar()+nwmCallBar()+h;}catch(e){return h;}})(nationView);
document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='nwm-re')NWM.re=t.value;else if(t.id==='nwm-rx'&&NWM.ask)NWM.ask.x=t.value;});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='nwm-f')return;e.preventDefault();nwmAnswer();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('nwm')){e.stopPropagation();nwmClose();}},true);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-nwm-me]');if(!el)return;const a=el.dataset.nwmMe,v=nwmMine();
  if(a==='close')nwmClose();
  else if(a==='open')nwmOpen(+el.dataset.h);
  else if(a==='card'){nwmClose();go('customise');}
  else if(a==='show'){NWM.sent=false;NWM.err='';nwmShow();}
  else if(a==='write'){if(v)dmOpen(v.by);}
  else if(a==='other'||a==='report'){NWM.ask={k:a,x:''};NWM.err='';render();const f=document.getElementById('nwm-rx');if(f)f.focus();}
  else if(a==='ask-no'){NWM.ask=null;NWM.err='';render();}
  else if(a==='ask-yes')nwmAskSend();
  else if(a==='help-yes'||a==='help-no')nwmHelp(a==='help-yes');
  else if(a==='lang'){nwmLangSet(el.dataset.v);toast(`Mentors can see that you read ${nwmLangW(el.dataset.v)} best.`);render();}
  else if(a==='call-yes'){MTR.applyOpen=true;go('gethelp');}
  else if(a==='call-no'){NWM.call={...(NWM.call||{}),hide:Date.now()};nwmCallKeep();render();}
});

/* ── fair play: for a week after the welcome its mentor sends the new nation no offers ── */
const NWM_FAIR_X='You are this nation’s mentor. For its first week with you, mentors make no offers and send no invitations.';
/* a mentor's own newcomers of the last week, read once a visit (the server refuses land offers and invitations itself) */
function nwmFairLoad(){
  if(!S.db||!S.uid||NWM.fairU===S.uid||!mtrMay())return;const u=NWM.fairU=S.uid;NWM.fair=new Map();
  S.db.collection('ambGreet').where('by','==',u).where('t','>',mtrNow()-NWM_FAIR).orderBy('t','desc').limit(150).get()
    .then(q=>{if(NWM.fairU===u)for(const d of q.docs){const v=d.data()||{};if(v.wrote===true)NWM.fair.set(d.id,num0(v.t));}},()=>{setTimeout(()=>{if(NWM.fairU===u)NWM.fairU='';},6e4);});
}
const nwmFairTo=id=>mtrNow()-num0(NWM.fair.get(id))<NWM_FAIR;
proposeDeal=(f=>function(){const w=S.trade&&S.trade.w;if(w&&nwmFairTo(w)){S.tradeMsg=NWM_FAIR_X;render();return;}return f.apply(this,arguments);})(proposeDeal);
/* and the new nation's own game shows no such offer, should a page be made to send one */
collectDeals=(f=>function(){const o=f.apply(this,arguments),v=NWM.me;if(!v||!Array.isArray(o.pending))return o;
  /* the mentor's, and those of one they took over from */
  const me=myId(),now=mtrNow(),not=p=>p.to===me&&(p.from===v.by&&now-v.t<NWM_FAIR||!!v.pb&&p.from===v.pb.u&&now-v.pb.t<NWM_FAIR);
  return o.pending.some(not)?{...o,pending:o.pending.filter(p=>!not(p))}:o;})(collectDeals);

/* ── the desk: what it asks the server (the pages are game/lazy/mentor.js) ── */
function nwmLoad(force){
  if(NWM.deskBusy||!mtrMay()||!force&&NWM.deskAt&&mtrNow()-NWM.deskAt<50e3)return;
  NWM.deskBusy=true;NWM.deskErr='';
  mtrCall({op:'nwDesk'}).then(d=>{NWM.desk=d&&Array.isArray(d.rows)?d:null;},e=>{NWM.deskErr=(e&&e.message)||'The list could not be read just now.';})
    .then(()=>{NWM.deskBusy=false;NWM.deskAt=mtrNow();nwmRedraw();});
}
function nwmFigLoad(){
  if(NWM.figBusy||!mtrMay()||NWM.figAt&&mtrNow()-NWM.figAt<36e5)return;NWM.figBusy=true;NWM.figErr='';
  mtrCall({op:'nwFigures'}).then(d=>{NWM.fig=d&&d.all?d:null;},e=>{NWM.figErr=(e&&e.message)||'The figures could not be counted just now.';})
    .then(()=>{NWM.figBusy=false;NWM.figAt=mtrNow();nwmRedraw();});
}
/* the clock the hours are shown in: the portal's own, else this device's */
function nwmZone(){try{if(typeof admTzOn==='function'&&admTzOn())return ADMTZ.z;}catch(e){}try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch(e){return 'UTC';}}
/* who is usually around at each hour, beside the nations founded in it: once an hour, or after one's own hours changed */
function nwmCoverLoad(force){
  const z=nwmZone();if(NWM.coverBusy||!mtrMay()||!force&&NWM.coverAt&&NWM.coverZ===z&&mtrNow()-NWM.coverAt<36e5)return;NWM.coverBusy=true;NWM.coverErr='';NWM.coverZ=z;
  mtrCall({op:'nwCover',z}).then(d=>{NWM.cover=d&&d.m&&d.f?d:null;},e=>{NWM.coverErr=(e&&e.message)||'The hours could not be counted just now.';})
    .then(()=>{NWM.coverBusy=false;NWM.coverAt=mtrNow();nwmRedraw();});
}
const nwmHere=()=>S.view==='amb-welcome'||S.view==='admin-mentors'||S.view==='mentors'&&(MTR.tab==='new'||MTR.tab==='stats');
/* the page again, unless a letter is being written in it: then when the field is left */
function nwmTyping(){const a=document.activeElement;return !!(a&&a.dataset&&a.dataset.nwmF&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)&&a.type!=='radio'&&a.type!=='checkbox');}
function nwmRedraw(){if(!nwmHere())return;if(nwmTyping())NWM.owe=true;else quietRender();}
document.addEventListener('focusout',()=>{if(NWM.owe)setTimeout(()=>{if(NWM.owe&&!nwmTyping()){NWM.owe=false;if(nwmHere())quietRender();}},0);});
/* the list follows while it is open */
setInterval(()=>{if(!document.hidden&&(S.view==='amb-welcome'||S.view==='mentors'&&MTR.tab==='new'))nwmLoad(false);},15e3);
/* the nations of the mentor's own region nobody has welcomed yet and those another mentor hands them, for the number on the tab */
function nwmFree(){const D=NWM.desk;return D?(D.give||[]).length+D.rows.filter(r=>r.reg===D.reg&&(r.st===''||r.st==='other')).length:0;}
/* a welcome sent: the letter is on the server already, so this nation keeps its own copy and the reader's phone is told */
function nwmSent(r,x){
  const n=clone(S.nation);n.dm=(n.dm||[]).concat({w:r.uid,t:r.t,x});dmTrim(n);n.seenDm=Object.assign({},n.seenDm||{},{[r.uid]:r.t});commit(n);
  xnLoad(r.uid);NWM.fair.set(r.uid,r.t);NWM.hold=null;NWM.p='';NWM.want='';
  ltApi().then(api=>{if(api&&typeof api.notify==='function')api.notify([r.id]);}).catch(()=>{});
  nwmLoad(true);
}
/* from a bell, or a row of the ambassador's round: the list, with that nation shown */
function nwmGo(uid,portal){NWM.want=uid||'';NWM.deskAt=0;MTR.tab='new';go(portal?'amb-welcome':'mentors');nwmLoad(true);}

/* ── a call for mentors, in a region where many nations are founded and no mentor lives; not in the roleplay region, whose
   nations have all moved in ── */
function nwmCallKept(){let v=NWM.call;if(!v)try{v=JSON.parse(localStorage.getItem('edictum.nwm.call')||'null');}catch(e){}return v&&v.u===myId()&&v.reg===REG.id?(NWM.call=v):null;}
function nwmCallKeep(){try{localStorage.setItem('edictum.nwm.call',JSON.stringify(NWM.call));}catch(e){}}
function nwmCallMay(now=Date.now()){
  const n=S.nation,me=myId();if(!n||n.npc||rpIn(n)||OBS||PV||S.mode!=='world'||!S.db||typeof S.db.count!=='function'||!(now-num0(n.founded)>=3*DAY)||!(S.mentors instanceof Set)||!(S.ambs instanceof Set)||mtrMay())return false;
  if(!S.google&&!civicRegistered())return false;
  for(const [,m] of MTR.mentors)if(m.reg===REG.id)return false;
  for(const id of S.ambs)if(findNation(id))return false;
  return !!me;
}
function nwmCallAsk(){
  const now=Date.now(),k=nwmCallKept();if(NWM.callBusy||!nwmCallMay(now)||k&&(now-num0(k.at)<12*36e5||now-num0(k.hide)<NWM_SILENT))return;
  NWM.callBusy=true;const u=myId(),reg=REG.id;
  Promise.all([S.db.count('summaries',[['reg','==',reg],['f','>',now-3*DAY]]),S.db.doc('mentorApps/'+S.uid).get()]).then(([c,a])=>{
    const v=a&&a.exists?a.data()||{}:{};NWM.call={u,reg,at:now,n:num0(c),app:v.st==='new'||v.st==='accepted'||v.st==='declined'&&now-num0(v.dt)<30*DAY?1:0};nwmCallKeep();if(S.view==='nation')quietRender();},()=>{NWM.call={u,reg,at:now,n:0};})
    .then(()=>{NWM.callBusy=false;});
}
function nwmCallBar(){
  const now=Date.now();if(!nwmCallMay(now))return '';setTimeout(nwmCallAsk,0);const k=nwmCallKept();
  if(!k||k.app||!(num0(k.n)>=NWM_CALL)||now-num0(k.hide)<NWM_SILENT)return '';
  return `<section class="nwm-bar nwm-call" aria-labelledby="nwm-ch"><div class="nwm-bx"><p class="nwm-h" id="nwm-ch">${esc(REG.name)} is looking for a mentor</p>
    <p>${fmt0(k.n)} nations were founded here in the last three days, and no mentor lives in the region. A mentor writes each of them a welcome and answers their questions. Anyone who knows the game and likes helping can apply.</p></div>
    <div class="row"><button type="button" class="btn small" data-nwm-me="call-yes">Apply to become a mentor</button><button type="button" class="btn ghost small" data-nwm-me="call-no">Not now</button></div></section>`;
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NWMP=()=>({NWM,NWM_BOX,nwmMine,nwmReady,nwmDue,nwmShow,nwmOpen,nwmCallMay,nwmFairTo,nwmHelpDue,nwmLangSend});}catch(e){}
