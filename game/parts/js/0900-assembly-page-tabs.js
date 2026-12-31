/* ───────── the Assembly page's tabs (asmView): the address #assembly/<tab>, jumps into a hidden tab, the tutorial ─────────
   As on Region, switching a tab only flips .asmx[data-tab] (no redraw). Kept at the end, outside the other wrappers. */
function asmxHash(){if(S.view!=='assembly')return;const h='#assembly'+(ASMX.tab==='vote'?'':'/'+ASMX.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function asmxShow(t){
  if(!ASMX_TABS.some(x=>x[0]===t))return;ASMX.tab=t;
  const w=document.getElementById('asmx');
  if(w){w.dataset.tab=t;RENDER_LAST.k=null;for(const b of w.querySelectorAll('.asmx-tab')){const on=b.dataset.v===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    const r=w.querySelector('.asmx-tabs'),b=document.getElementById('asmx-tab-'+t);if(r&&b&&r.scrollWidth>r.clientWidth+1)r.scrollLeft=Math.max(0,b.offsetLeft-(r.clientWidth-b.offsetWidth)/2);}
  asmxHash();
}
function asmxSetTab(t,focus){
  asmxShow(t);
  const w=document.getElementById('asmx');if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});}
  if(focus){const b=document.getElementById('asmx-tab-'+t);if(b)b.focus({preventScroll:true});}
}
/* #assembly/book and the like open that tab; plain #assembly the vote */
uxHashView=(f=>function(h){if(h==='assembly')ASMX.tab='vote';const m=/^assembly\/(\w+)$/.exec(h||'');if(m&&ASMX_TABS.some(t=>t[0]===m[1])){ASMX.tab=m[1];return 'assembly';}return f.apply(this,arguments);})(uxHashView);
uxJump=(f=>function(target){
  if(S.view==='assembly'){const el=typeof target==='string'?document.querySelector(target):target,p=el&&el.closest&&el.closest('.asmx-pane');if(p)asmxShow(p.dataset.asmx);}
  return f.apply(this,arguments);})(uxJump);
/* the tutorial's "put a resolution to the Assembly" opens the Proposals tab at the form; its other Assembly step the vote */
tutGo=(f=>function(v,b,to){if(v==='assembly')ASMX.tab=to==='asm-form'?'prop':'vote';return f.apply(this,arguments);})(tutGo);
go=(f=>function(v){const r=f.apply(this,arguments);if(S.view==='assembly')asmxHash();return r;})(go);
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('asmx-tab'))return;
  const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const i=ASMX_TABS.findIndex(x=>x[0]===t.dataset.v),L=ASMX_TABS.length,j=e.key==='Home'?0:e.key==='End'?L-1:(i+d+L)%L;asmxSetTab(ASMX_TABS[j][0],true);
});

/* ── Region chat ──
   One live channel per region (functions/regionchat.js, civic ops rcPost and rcDelete). The Chat button beside the bell
   opens a drawer on any page; the drawer lives outside #app, so the game drawing itself again never touches it or what
   is being typed in it. It shows the newest RGC_SHOW lines of rchat/<region>/chat, each with its nation's flag and name
   as the region has them now (the name the server stamped, for a nation no longer in the region). Lines by one nation
   within a few minutes run together under one heading, and a divider marks the first line not yet read.
   Every nation writes (RGC_TEXT characters, paced by the server); a guest RGC_GUEST lines an hour, counted under the
   writing box with an offer to link a sign-in (RGC.gt: the times of their lines the server last told, RGC.gw: when the
   server said they may write again). A line's menu reports it (a post
   rc:<region>:<line> in the moderators' queue), blocks its nation (the Letters block list, dmx.bl and lblock: its
   letters stop as well, and its lines are hidden) or deletes it (one's own; staff anyone's, which the audit log keeps).
   A line naming the player's nation is marked and, with the drawer shut, told in a notice. Settings › Chat turns
   the chat off for the nation (dmx.rc 0) or those notices (dmx.rcn 0). An admin observing a region reads its chat,
   and may remove lines, but writes nothing.
   RGC keeps the state: the region followed, the lines, the newest line's time (top), the last line read (seen, in
   localStorage per region) and where the divider stands while the drawer is open (mark), lines on their way (pend),
   the open line menu and the question it asks (ask). */
const RGC_SHOW=60,RGC_TEXT=300,RGC_RUN=5*60000,RGC_RETRY=30000,RGC_FRESH=5*60000,RGC_GUEST=20;
const RGC={reg:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,open:false,busy:false,msg:'',menu:'',ask:null,who:'',nc:'',pend:[],ready:false,toastAt:0,dock:null,foot:'',stick:true,draft:'',sil:null,silAt:0,gt:[],gw:0,pic:null,picErr:''};
/* the world chat (functions/regionchat.js, RC_WORLD): one more channel, rchat/world/chat, which the nations of every
   region read and write in, on the drawer's World tab. RGW keeps its lines as RGC keeps the region's (on: 'world' while it
   listens), the last line read (localStorage edictum.rgc.world), where its divider stands (looked: the tab was looked at
   since the drawer opened), its lines on their way, and its writing box's draft and answer. A line there carries what a
   reader in another region cannot look up: the author's region, flag, rank, alliance and Founding Supporter mark. */
const RGW={reg:'world',on:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,looked:false,ready:false,pend:[],draft:'',re:null};
/* the French chat (functions/regionchat.js, RC_FR; 2026-11-20): a second chat every region shares, rchat/fr/chat, for the
   nations that play in French, kept as the world chat is (RGF beside RGW; localStorage edictum.rgc.fr). Its tab,
   Français, shows by itself when the interface is in French (Settings › Display › Language), unless the player turned
   it off, and for anyone who turned it on in Settings › Chat (dmx.rf: 1 on, 0 off, unset follows the language). Staff
   read it in the admin portal's Region chats whatever their language. RGS lists the shared chats; each one's tx() is
   what its tab, header, intro and writing box say (the French chat's in French when the interface is); its the and The
   name it inside the game's English sentences (notices, errors), so they stay English in either language. */
const RGF={reg:'fr',on:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,looked:false,ready:false,pend:[],draft:'',re:null};
/* the Spanish chat (functions/regionchat.js, RC_ES; 2026-12-19): the French chat's twin for the nations that play in
   Spanish, rchat/es/chat (RGE; localStorage edictum.rgc.es). Its tab, Español, shows by itself when the interface is in
   Spanish, unless the player turned it off, and for anyone who turned it on in Settings › Chat (dmx.rs: 1 on, 0 off,
   unset follows the language). Staff read it in the admin portal whatever their language. */
const RGE={reg:'es',on:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,looked:false,ready:false,pend:[],draft:'',re:null};
/* the Par Pari chat (functions/regionchat.js, RC_PP; 2026-12-20, docs/par-pari.md): the chat of Par Pari, the ranked
   head-to-head of every region, rchat/pp/chat (RGPP; localStorage edictum.rgc.pp). Its tab, Par Pari, in the World list
   (21 Dec 2026), shows for every player unless they turned it off in Settings › Chat (dmx.pp 0); it counts only the lines
   that mention the player's nation or answer it (rgcTabNew). The server writes every ranked
   match there (sys 'pp', drawn by game/parts/js/2026-12-20-par-pari-chat.js); players answer and react to them. */
const RGPP={reg:'pp',on:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,looked:false,ready:false,pend:[],draft:'',re:null};
/* the ambassadors' chat (functions/regionchat.js, RC_AMB; 2026-11-23): a closed chat, rchat/amb/chat, for the Edictum
   Ambassadors and staff (moderators and admins) alone, kept as the world chat is (RGA; localStorage edictum.rgc.amb). Its
   tab, Ambassadors, shows only to them (rgaMay), and the Chat button counts every new line there, not only those naming
   the player, as it is a small room. A mention there offers only ambassadors and staff, as no one else reads it. */
const RGA={reg:'amb',on:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,looked:false,ready:false,pend:[],draft:'',re:null};
/* the Council chat (functions/regionchat.js, RC_WAC; 2026-11-27): a closed chat, rchat/wac/chat, for the Delegates holding a
   seat at the World Assembly Council and staff, kept as the ambassadors' chat is (RGK; localStorage edictum.rgc.wac). Its
   tab, Council, shows only to them (rgkMay: a seat in the Council's public record, council/state, as the rules read
   councilSeats/{uid}), and the Chat button counts every new line there. A mention there offers only seats and staff. */
const RGK={reg:'wac',on:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,looked:false,ready:false,pend:[],draft:'',re:null};
/* the mentors' chat (functions/regionchat.js, RC_MENTORS; 2026-12-05): a closed chat, rchat/mentors/chat, for Edictum
   Mentors, ambassadors and staff, kept as the ambassadors' chat is (RGM; localStorage edictum.rgc.mentors). Its tab,
   Mentors, shows only to them (rgmMay, the Mentor Desk below), and the Chat button counts every new line there. */
const RGM={reg:'mentors',on:'',list:[],top:0,unsub:null,err:'',retry:0,fails:0,seen:0,mark:0,markTop:0,looked:false,ready:false,pend:[],draft:'',re:null};
const RGS=[RGW,RGF,RGE,RGPP,RGA,RGK,RGM];
RGM.tx=()=>uiLang()==='fr'
  ?{tab:'Mentors',eye:'Discussion des mentors',head:'Mentors et ambassadeurs',the:'the mentors’ chat',The:'The mentors’ chat',lbl:'Écrire aux mentors',ph:'Écrire aux mentors…',
    intro:'Seuls les mentors, les ambassadeurs et l’équipe d’Edictum lisent cette discussion. Parlez des demandes d’aide, des réponses qui marchent et des joueurs à suivre. Tapez @ pour mentionner un mentor.',
    empty:'Aucune ligne pour l’instant. Dites bonjour aux autres mentors.',sub:'Mentors, ambassadeurs et l’équipe',subN:()=>'Mentors, ambassadeurs et l’équipe'}
  :{tab:'Mentors',eye:'Mentors’ chat',head:'Mentors and ambassadors',the:'the mentors’ chat',The:'The mentors’ chat',lbl:'Write to the mentors',ph:'Write to the mentors…',
    intro:'Only Edictum Mentors, ambassadors and the team read this chat. Talk over help requests, answers that work and players worth a second look. Type @ to mention a mentor; a line’s menu answers it or reacts to it.',
    empty:'No lines yet. Say hello to the other mentors.',sub:'Edictum Mentors, ambassadors and the team',subN:()=>'Edictum Mentors, ambassadors and the team'};
RGW.tx=()=>({tab:'World',eye:'World chat',head:'Every region',the:'the world chat',The:'The world chat',lbl:'Write to every region',ph:'Write to every region…',
  intro:'The nations of every region read this chat. Be kind. Type @ to mention a nation; a line’s menu answers it, reacts to it, reports it or blocks its nation. Words between [[ and ]] are written in your nation’s own script.',
  empty:'No lines yet. Say hello to every region.',sub:'The nations of every region, in one chat',subN:k=>`${k} regions talking today`});
RGF.tx=()=>uiLang()==='fr'
  ?{tab:'Français',eye:'Discussion francophone',head:'En français',the:'the French chat',The:'The French chat',lbl:'Écrire dans la discussion francophone',ph:'Écrire en français…',
    intro:'Les nations francophones de toutes les régions discutent ici. Écrivez en français et restez courtois. Tapez @ pour mentionner une nation ; le menu d’une ligne permet d’y répondre, d’y réagir, de la signaler ou de bloquer sa nation. Les mots placés entre [[ et ]] s’écrivent dans l’écriture de votre nation.',
    empty:'Aucune ligne pour l’instant. Dites bonjour à toutes les régions.',sub:'Les nations de toutes les régions, en français',subN:k=>`${k} régions en discussion aujourd’hui`}
  :{tab:'Français',eye:'French chat',head:'En français',the:'the French chat',The:'The French chat',lbl:'Write to the French chat',ph:'Write in French…',
    intro:'The nations that play in French talk here, from every region. Write in French, and be kind. Type @ to mention a nation; a line’s menu answers it, reacts to it, reports it or blocks its nation. Words between [[ and ]] are written in your nation’s own script.',
    empty:'No lines yet. Say bonjour to every region.',sub:'The nations of every region, in French',subN:k=>`${k} regions talking today`};
RGE.tx=()=>uiLang()==='es'
  ?{tab:'Español',eye:'Chat en español',head:'En español',the:'the Spanish chat',The:'The Spanish chat',lbl:'Escribir en el chat en español',ph:'Escribe en español…',
    intro:'Aquí conversan las naciones que juegan en español, de todas las regiones. Escribe en español y sé amable. Escribe @ para mencionar a una nación; el menú de una línea permite responderla, reaccionar, reportarla o bloquear a su nación. Las palabras entre [[ y ]] se escriben en la escritura de tu nación.',
    empty:'Todavía no hay líneas. Saluda a todas las regiones.',sub:'Las naciones de todas las regiones, en español',subN:k=>`${k} ${k===1?'región conversa':'regiones conversan'} hoy`}
  :{tab:'Español',eye:'Spanish chat',head:'En español',the:'the Spanish chat',The:'The Spanish chat',lbl:'Write to the Spanish chat',ph:'Write in Spanish…',
    intro:'The nations that play in Spanish talk here, from every region. Write in Spanish, and be kind. Type @ to mention a nation; a line’s menu answers it, reacts to it, reports it or blocks its nation. Words between [[ and ]] are written in your nation’s own script.',
    empty:'No lines yet. Say hola to every region.',sub:'The nations of every region, in Spanish',subN:k=>`${k} regions talking today`};
RGPP.tx=()=>({tab:'Par Pari',eye:'Par Pari chat',head:'Par Pari',the:'the Par Pari chat',The:'The Par Pari chat',lbl:'Write to the Par Pari chat',ph:'Write to the Par Pari chat…',
  intro:'The chat of Par Pari, for every region. Every ranked match lands here as it is played: cheer the winners, answer a result, react to it, and talk about this week’s hand. Be kind. Type @ to mention a nation; a line’s menu answers it, reacts to it, reports it or blocks its nation.',
  empty:'No matches yet. Play one, or say hello to every region.',sub:'Every region’s ranked matches, as they are played',subN:k=>`${k} regions talking today`});
RGK.tx=()=>({tab:'Council',eye:'Council chat',head:'The World Assembly Council',the:'the Council chat',The:'The Council chat',lbl:'Write to the Council',ph:'Write to the Council…',
  intro:'Only the Delegates who hold a seat at the World Assembly Council, and the Edictum team, read this chat. Talk over the matters between the regions. Type @ to mention another Delegate; a line’s menu answers it or reacts to it.',
  empty:'No lines yet. Greet the other Delegates.',sub:'The Delegates of every region',subN:()=>'The Delegates of every region'});
RGA.tx=()=>({tab:'Ambassadors',eye:'Ambassadors’ chat',head:'Ambassadors and staff',the:'the ambassadors’ chat',The:'The ambassadors’ chat',lbl:'Write to the ambassadors and staff',ph:'Write to the ambassadors…',
  intro:'Only Edictum Ambassadors, moderators and the team read this chat. Talk over help questions, players who need a hand and ideas for the game. Type @ to mention an ambassador or a member of staff; a line’s menu answers it or reacts to it.',
  empty:'No lines yet. Say hello to the other ambassadors.',sub:'Edictum Ambassadors, moderators and the team',subN:()=>'Edictum Ambassadors, moderators and the team'});
/* the shared chat a tab or a line's ch names, or null */
const rgsOf=k=>RGS.find(C=>C.reg===k)||null;
/* the Edictum team's mark, in place of a flag on the lines the team signs */
/* a line the Edictum team signed: a pill naming the writer's role (MOD or TEAM), whose hover says who wrote it,
   and which opens a short card on who the team is */
function rgcRole(m){return m.st==='mod'||isModId(m.a)?'mod':m.st==='admin'?'dev':'team';}
function rgcRolePill(m){const r=rgcRole(m),who=m.wn?'Posted by '+m.wn:'Posted by a member of the Edictum team';
  return `<button type="button" class="staff-pill rgc-role${r==='mod'?' mod':''}" data-rgc="team-who" data-id="${esc(m.id)}" title="${esc(who+(r==='mod'?' (moderator)':r==='dev'?' (developer)':' (Edictum team)'))}" aria-expanded="${RGC.who===m.id}">${r==='mod'?'MOD':r==='dev'?'DEV':'TEAM'}</button>${m.wn?`<span class="rgc-wn">${esc(m.wn)}</span>`:''}`;}
function rgcTeamWho(){const ids=[...(S.staff||[])],mods=S.staffMod||new Set();
  const nm=id=>{const n=nameOf(id);return n==='a former nation'?'':n;};
  const li=ids.map(id=>[nm(id),mods.has(id)]).filter(x=>x[0]).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]));
  return `<div class="rgc-ask rgc-who" role="note"><b>Who's the Edictum team?</b><p>Lines signed <b>Edictum team</b> come from one of the people who run the game. The pill shows their role: <span class="staff-pill">DEV</span> makes and runs the game, <span class="staff-pill mod">MOD</span> keeps the chats friendly. Hover the pill to see who wrote the line.</p>${li.length?`<ul>${li.map(([n,m])=>`<li>${esc(n)} <span class="staff-pill${m?' mod':''}">${m?'MOD':'DEV'}</span></li>`).join('')}</ul>`:''}<button type="button" class="linkish small" data-rgc="team-who" data-id="${esc(RGC.who)}">Close</button></div>`;}
const RGC_TEAM_SVG='<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M6 .8 11 2.7v3.9c0 3.1-2.1 5.6-5 6.6-2.9-1-5-3.5-5-6.6V2.7Z" fill="currentColor"/></svg>';
const RGC_SVG='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4.5 5.8A2.3 2.3 0 0 1 6.8 3.5h10.4a2.3 2.3 0 0 1 2.3 2.3v7.4a2.3 2.3 0 0 1-2.3 2.3h-6.6l-4 3.4c-.5.4-1.1 0-1.1-.5v-2.9a2.3 2.3 0 0 1-1-1.9Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.3 8.4h7.4M8.3 11.4h4.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
function rgcOn(){if(PV||!S.db)return false;if(OBS)return !!S.obsOn&&(!!S.isOwner||!!S.isMod);return !!S.nation&&S.mode==='world'&&dmx(S.nation).rc!==0;}
function rgcMod(){return !!S.isOwner&&!PV||isStaff(myId());}
/* an ambassador silences the author of a line (not staff, not another ambassador), and does nothing else here */
function rgcAmb(){return !!S.isAmb&&!PV&&!OBS;}
/* why the player cannot write here, if they cannot: the server checks it again */
function rgcWrite(){
  if(OBS)return {why:'You are observing this region: you can read its chat and remove lines, not write in it.'};
  if(S.banned)return {why:'Writing in the chat is unavailable while this account is banned. Contact support for help.'};
  const q=RGC.sil;
  if(q&&q.until>Date.now())return {why:`${q.amb?'An ambassador':'A moderator'} has silenced you in the region chat${q.perm?'':` until ${fmtDate(q.until)}, ${fmtTime(q.until)}`}${q.why?`. Reason: ${q.why}`:''}. You can still read along. If you think it is a mistake, write to the team from the Help page.`};
  const a=accountInfo();
  if(a&&a.reason==='moderated')return {why:'Writing in the chat is unavailable while this nation is under moderation.'};
  return null;
}
/* a guest writes RGC_GUEST lines an hour (functions/regionchat.js, RC_GUEST_HOUR) */
function rgcGuest(){const a=accountInfo();return !OBS&&!!a&&a.kind==='guest';}
/* the times of the guest's lines in the last hour: what the server last told, and their lines in the chat */
function rgcGuestTimes(){
  const now=Date.now(),me=myId(),s=new Set((RGC.gt||[]).filter(t=>t>now-3600000&&t<=now));
  for(const m of RGC.list.concat(...RGS.map(C=>C.list)))if(m.a===me&&!m.tm&&!m.sys&&m.t>now-3600000)s.add(m.t);
  return [...s].sort((a,b)=>a-b);
}
function rgcGuestNote(){
  const now=Date.now(),t=rgcGuestTimes(),full=t.length>=RGC_GUEST||RGC.gw>now,link='<button type="button" class="linkish" data-act="acct-open">Link a sign-in</button>';
  if(!full){const left=RGC_GUEST-t.length;return `Guests can send ${RGC_GUEST} lines an hour: <b>${left}</b> ${left===1?'is':'are'} left. ${link} to chat freely.`;}
  const at=Math.max(RGC.gw,t.length>=RGC_GUEST?t[t.length-RGC_GUEST]+3600000:0);
  return `You have sent your ${RGC_GUEST} lines for this hour. You can write again at ${fmtTime(at)}. ${link} to chat freely.`;
}
function rgcConnect(){if(hmQuiet())return;
  for(const C of RGS)try{rgwConnect(C);}catch(e){}
  const reg=rgcOn()&&!(sgSaverOn()&&!RGC.open)?rgcWantReg():'',now=Date.now();
  if(RGC.reg===reg&&(RGC.unsub||!reg||now<RGC.retry))return;
  if(RGC.unsub)try{RGC.unsub();}catch(e){}
  RGC.unsub=null;
  if(RGC.reg!==reg){
    Object.assign(RGC,{reg,list:[],kept:null,top:0,err:'',retry:0,fails:0,ready:false,wide:false,menu:'',ask:null,pend:[],mark:0,markTop:0,foot:'',re:null,nc:'',who:''});
    try{RGC.seen=Number(localStorage.getItem('edictum.rgc.'+reg))||0;}catch(e){RGC.seen=0;}
    if(!reg&&RGC.open)rgcOpen(false);
    rgcKeptShow(RGC,reg);
  }
  if(!reg){rgcBadge();return;}
  try{rgcFkLoad();}catch(e){}
  /* its newest RGC_FIRST lines, then all RGC_SHOW (rgcFeed, chat load speed option 3) */
  try{RGC.unsub=rgcFeed((n,next,fail)=>S.db.collection('rchat/'+reg+'/chat').orderBy('t','desc').limit(n).as('chat.region').onSnapshot(next,fail),'region',(qs,wide)=>rgcHear(reg,qs,wide),()=>{
    /* a nation founded a moment ago is not saved yet, and the rules read its region from the saved record: tried again
       soon, then less often */
    if(RGC.reg!==reg)return;RGC.unsub=null;RGC.retry=Date.now()+Math.min(RGC_RETRY,3000*2**RGC.fails++);
    RGC.err=RGC.ready?'The chat lost its connection. It tries again in a moment.':'The region chat could not be loaded yet. It tries again in a moment.';rgcPaint();});}
  catch(e){RGC.retry=now+RGC_RETRY;}
}
/* a line as the chat draws it; one of a shared chat (w: the shared chat's id, kept as ch) keeps its
   author's region, flag, rank, alliance and Founding Supporter mark as the server stamped them */
function rgcLineOf(d,w,at){
  /* at: the region chat the line is read for, when it is not the one shown (rgcWarm) */
  at=at||RGC.reg;
  const v=d.data()||{},r=v.r&&typeof v.r==='object'&&typeof v.r.id==='string'?v.r:null;
  /* a region's line (w false): in a chat that is not the reader's own region's, or written there by a visitor from
     another region (a mentor, an ambassador, staff: functions/regionchat.js stamps rg and the marks), it shows the
     writer's region, flag and marks as a World chat line does (vis) */
  const vr=!w&&typeof v.rg==='string'&&v.rg?v.rg.slice(0,40):'',vis=!w&&(!!vr&&vr!==at||!!at&&at!==REG.id&&!OBS);
  return {id:d.id,a:String(v.a||''),nm:String(v.nm||'A nation').slice(0,80),x:String(v.x||'').slice(0,RGC_TEXT),t:Number(v.t)||0,st:v.st==='admin'||v.st==='mod'?v.st:'',tm:v.tm===true,wn:typeof v.wn==='string'?v.wn.slice(0,80):'',sys:!w&&v.sys==='found'?'found':!w&&v.sys==='all'&&v.tm===true?'all':w==='wac'&&v.sys==='wac'&&v.tm===true?'wac':!w&&v.sys==='ct'&&v.tm===true&&typeof v.c==='string'&&CT_CAT[v.c]?'ct':!w&&v.sys==='mile'&&v.tm===true&&(v.k==='cz83'||v.k==='n1000')?'mile':'',mk:v.k==='n1000'?'n1000':'',ctc:!w&&typeof v.c==='string'&&CT_CAT[v.c]?v.c:'',cte:Math.max(0,Math.floor(Number(v.e)||0)),
    r:r?{id:r.id,a:String(r.a||''),nm:String(r.nm||'A nation').slice(0,80),x:String(r.x||'').slice(0,90),tm:r.tm===true,im:r.im===true}:null,im:rgcImOf(v.im),
    cd:rgcCardOf(v.cd),mn:v.mn&&typeof v.mn==='object'&&!Array.isArray(v.mn)?v.mn:null,rv:v.rv&&typeof v.rv==='object'&&!Array.isArray(v.rv)?v.rv:null,
    /* held for a moderator (functions/regionchat.js rcHold, 18 Dec 2026): its words wait with the server, so it is empty */
    ...(v.hd&&typeof v.hd==='object'?{hd:{by:String(v.hd.by||''),t:Number(v.hd.t)||0,st:v.hd.st===1}}:{}),
    /* the writer's flag, which the server keeps on every line (2026-12-07): drawn where this page does not hold the
       nation, as for a reader visiting another region's chat */
    ...(!w&&typeof v.fl==='string'&&v.fl.length<=4000?{fl:v.fl}:{}),
    /* or, since 13 Dec 2026, its key, the flag itself read once from chatFlags (rgcFl) */
    ...(typeof v.fk==='string'&&RGC_FK_ID.test(v.fk)?{fk:v.fk}:{}),
    /* a newcomer's question (functions/regionchat.js, rcPost q): its answers, the first to answer, when it went up to
       the world chat, and (a copy there) the region's line it came from */
    ...(v.q===true?{q:true,qn:Math.max(0,Number(v.qn)|0),qb:v.qb&&typeof v.qb==='object'&&typeof v.qb.nm==='string'?{a:String(v.qb.a||''),nm:v.qb.nm.slice(0,80)}:null,up:Number(v.up)||0,
      qr:v.qr&&typeof v.qr==='object'&&typeof v.qr.reg==='string'?{reg:v.qr.reg.slice(0,40),id:String(v.qr.id||'').slice(0,40)}:null}:{}),
    ...(w||vis?{...(w?{w:true,ch:typeof w==='string'?w:'world'}:{vis:true}),rg:vis?vr||at:typeof v.rg==='string'?v.rg.slice(0,40):'',fl:typeof v.fl==='string'&&v.fl.length<=4000?v.fl:'',rk:Number.isInteger(v.rk)&&v.rk>=0?v.rk:-1,rkn:Number.isInteger(v.rkn)&&v.rkn>=0?v.rkn:0,
      al:v.al&&typeof v.al==='object'&&typeof v.al.n==='string'&&v.al.n?{n:v.al.n.slice(0,40),c:typeof v.al.c==='string'?v.al.c:''}:null,fd:v.fd===true}:{})};
}
function rgcHear(reg,qs,wide){
  if(RGC.reg!==reg)return;
  const me=myId(),first=!RGC.ready,top=RGC.top;
  /* the full listener's first answer (rgcFeed) brings the older lines the first one left out: among them, those of the
     last few minutes not yet read are new too, as on a first answer, unless the first answer had them already */
  const widened=!!wide&&!RGC.wide,had=widened?new Set(RGC.list.map(m=>m.id)):null;if(wide)RGC.wide=true;
  RGC.list=qs.docs.map(d=>rgcLineOf(d,false)).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));rgcFkPre(RGC.list);
  rgcKept(RGC,reg,wide,first&&RGC.open);
  /* new lines: since the last snapshot; on the first, those of the last few minutes not yet read (the chat may have
     connected a little after the game, while a nation founded a moment ago was still being saved) */
  const last=RGC.list.length?RGC.list[RGC.list.length-1].t:0,since=first||widened?Math.max(RGC.seen,last-RGC_FRESH):top,fresh=RGC.list.filter(m=>m.t>since&&m.a!==me&&!dmBlocked(m.a)&&!(had&&had.has(m.id)));
  RGC.top=Math.max(top,last);RGC.err='';RGC.ready=true;RGC.retry=0;RGC.fails=0;
  /* a line on its way leaves once it is back from the server: by its id, or, before the server has answered, as a new
     line of ours with the same words */
  if(RGC.pend.length){const ids=new Set(RGC.list.map(m=>m.id));RGC.pend=RGC.pend.filter(p=>p.id?!ids.has(p.id):!RGC.list.some(m=>m.a===me&&!m.sys&&m.x===p.x&&!!m.im===!!p.im&&m.t>p.top));}
  rgcNamed(fresh);rgcCastNote(fresh);
  if(RGC.open&&!document.hidden&&rgcTab()==='region'){rgcSeen();if(fresh.length){const m=fresh[fresh.length-1],l=document.getElementById('rgc-live');if(l)l.textContent=m.sys==='found'||m.sys==='ct'||m.sys==='ws3'||m.sys==='rt'?m.x:`${rgcName(m)}: ${m.im?'(a picture) ':''}${m.x}`;}}
  rgcBadge();rgcPaintFor('region');rgcAhead('region');
}
/* the world chat's listener, beside the region's: on while the chat is and the player has not turned the World tab off
   (Settings › Chat, dmx.rw 0); a refused or lost listener tries again as the region's does. The French chat's is the
   same (rgfOn: see RGF), and the Spanish chat's (rgeOn: see RGE), and the Par Pari chat's (rgppOn: see RGPP). Each function below takes the shared chat it works on, the world chat's when none is given */
function rgwOn(){return rgcOn()&&(OBS||!S.nation||dmx(S.nation).rw!==0);}
/* the Français tab wanted: turned on in Settings › Chat (dmx.rf 1), or the interface in French and not turned off */
function rgfWant(n){const v=n&&!OBS?dmx(n).rf:undefined;return v===1||v!==0&&uiLang()==='fr';}
function rgfOn(){return rgcOn()&&rgfWant(S.nation);}
/* the Español tab wanted: turned on in Settings › Chat (dmx.rs 1), or the interface in Spanish and not turned off */
function rgeWant(n){const v=n&&!OBS?dmx(n).rs:undefined;return v===1||v!==0&&uiLang()==='es';}
function rgeOn(){return rgcOn()&&rgeWant(S.nation);}
/* the Par Pari tab wanted: on for everyone, as the World tab is, unless turned off in Settings › Chat (dmx.pp 0) */
function rgppWant(n){return OBS||!n||dmx(n).pp!==0;}
function rgppOn(){return rgcOn()&&rgppWant(S.nation);}
/* the Ambassadors tab: an ambassador (the live ambassadors list once it is heard, so one appointed or stood down a moment
   ago is right at once, as the rules read that list) or staff */
function rgaMay(){if(PV)return false;if(S.isOwner||S.isMod)return true;const me=myId();return !!me&&(S.ambs instanceof Set?S.ambs.has(me):!!S.isAmb);}
function rgaOn(){return rgcOn()&&rgaMay();}
/* the Council tab: a seat at the World Assembly Council (wacSeatReg, from its public record) or staff */
function rgkMay(){if(PV)return false;if(S.isOwner||S.isMod)return true;try{return !!wacSeatReg()||!!(typeof wacEnvoyReg==='function'&&wacEnvoyReg());}catch(e){return false;}}
function rgkOn(){return rgcOn()&&rgkMay();}
const rgsOn=C=>C===RGF?rgfOn():C===RGE?rgeOn():C===RGPP?rgppOn():C===RGA?rgaOn():C===RGK?rgkOn():C===RGM?rgcOn()&&typeof mtrMay==='function'&&mtrMay():rgwOn();
function rgwConnect(C){
  C=C||RGW;const k=C.reg,on=rgsOn(C)&&!(sgSaverOn()&&!RGC.open)?k:'',now=Date.now();
  if(C.on===on&&(C.unsub||!on||now<C.retry))return;
  if(C.unsub)try{C.unsub();}catch(e){}
  C.unsub=null;
  if(C.on!==on){
    Object.assign(C,{on,list:[],kept:null,top:0,err:'',retry:0,fails:0,ready:false,wide:false,pend:[],mark:0,markTop:0,looked:false});
    C.seen=Number(rgcLS('edictum.rgc.'+k))||0;rgcKeptShow(C,on);
    if(RGC.open){RGC.menu='';RGC.ask=null;rgcPaint();}
  }
  if(!on){rgcBadge();return;}
  try{C.unsub=rgcFeed((n,next,fail)=>S.db.collection('rchat/'+k+'/chat').orderBy('t','desc').limit(n).as('chat.tab').onSnapshot(next,fail),k,(qs,wide)=>rgwHear(qs,C,wide),()=>{
    if(C.on!==k)return;C.unsub=null;C.retry=Date.now()+Math.min(RGC_RETRY,3000*2**C.fails++);
    C.err=C.ready?'The chat lost its connection. It tries again in a moment.':`${C.tx().The} could not be loaded yet. It tries again in a moment.`;rgcPaint();});}
  catch(e){C.retry=now+RGC_RETRY;}
}
function rgwHear(qs,C,wide){
  C=C||RGW;if(C.on!==C.reg)return;
  const me=myId(),first=!C.ready,top=C.top;
  const widened=!!wide&&!C.wide,had=widened?new Set(C.list.map(m=>m.id)):null;if(wide)C.wide=true;
  C.list=qs.docs.map(d=>rgcLineOf(d,C.reg)).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));rgcFkPre(C.list);
  rgcKept(C,C.reg,wide,first&&C.looked);
  const last=C.list.length?C.list[C.list.length-1].t:0,since=first||widened?Math.max(C.seen,last-RGC_FRESH):top,fresh=C.list.filter(m=>m.t>since&&m.a!==me&&!dmBlocked(m.a)&&!(had&&had.has(m.id)));
  C.top=Math.max(top,last);C.err='';C.ready=true;C.retry=0;C.fails=0;
  if(C.pend.length){const ids=new Set(C.list.map(m=>m.id));C.pend=C.pend.filter(p=>p.id?!ids.has(p.id):!C.list.some(m=>m.a===me&&m.x===p.x&&!!m.im===!!p.im&&m.t>p.top));}
  rgcNamed(fresh,C.reg);
  if(RGC.open&&!document.hidden&&rgcTab()===C.reg){rgwSeen(C);if(fresh.length){const m=fresh[fresh.length-1],l=document.getElementById('rgc-live');if(l)l.textContent=`${rgcName(m)}: ${m.im?'(a picture) ':''}${m.x}`;}}
  rgcBadge();rgcPaintFor(C.reg);rgcAhead(C.reg);
}
function rgwUnread(C){C=C||RGW;if(!C.on)return 0;const me=myId();let k=0;for(const m of C.list)if(m.t>C.seen&&m.a!==me&&!dmBlocked(m.a))k++;return k;}
/* a shared chat's new lines that @mention the player's nation, name it or answer it: these the Chat button counts (a
   line Par Pari's server wrote, a result or a shout-out, names nations but mentions no one, so it never counts) */
function rgwNamedUnread(C){C=C||RGW;if(!C.on||OBS)return 0;const me=myId();let k=0;for(const m of C.list)if(m.t>C.seen&&m.a!==me&&m.a!=='parpari'&&!dmBlocked(m.a)&&(m.mn&&m.mn[me]||m.r&&m.r.a===me||rgcNames(m.x)))k++;return k;}
function rgwSeen(C){C=C||RGW;const t=C.top;if(t>C.seen){C.seen=t;rgcLS('edictum.rgc.'+C.reg,t);}}
/* a shared chat's tab looked at: its divider stands before the first line not yet read, until the drawer closes */
function rgwLook(C){C=C||RGW;if(!C.looked){C.mark=C.seen;C.markTop=C.top;C.looked=true;}if(!document.hidden)rgwSeen(C);}
/* the shown tab's chat: a shared chat's on its tab (World, Français), the region's otherwise */
const rgcCh=()=>rgsOf(rgcTab())||RGC;
const rgcChOf=m=>m&&m.w?rgsOf(m.ch)||RGW:RGC;
const rgcRegOf=m=>m&&m.w?m.ch||'world':RGC.reg;
function rgcName(m){if(m.tm)return 'Edictum team';const x=findNation(m.a);return x?x.n.name:m.nm;}
function rgcUnread(){if(!RGC.reg)return 0;const me=myId();let k=0;for(const m of RGC.list)if(m.t>RGC.seen&&m.a!==me&&!dmBlocked(m.a))k++;return k;}
function rgcSeen(){const t=RGC.top;if(t>RGC.seen){RGC.seen=t;try{localStorage.setItem('edictum.rgc.'+RGC.reg,String(t));}catch(e){}}}
/* the player's nation named in a line: as a word of its own, @ or not, in any case */
let RGC_NRE={n:'',re:null};
function rgcNameRe(){
  const n=S.nation&&!OBS?String(S.nation.name||'').trim():'';
  if(n!==RGC_NRE.n){let re=null;if(n.length>=2)try{re=new RegExp('(^|[^\\p{L}\\p{N}])('+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?=$|[^\\p{L}\\p{N}])','giu');}catch(e){}RGC_NRE={n,re};}
  return RGC_NRE.re;
}
function rgcNames(x){const re=rgcNameRe();if(!re)return false;re.lastIndex=0;return re.test(x);}
/* the words of a line: words between [[ and ]] drawn in the writer's own script, as in a letter (scrSeal), with a
   Translate button beside them; then the nations it @mentions (mn) marked and the player's own nation's name
   highlighted. The line is kept and sent with the marks, so it reads plainly everywhere else. */
function rgcText(x,mn){
  const s=String(x);if(!s.includes('[['))return rgcWords(s,mn);
  let out='',i=0;
  for(const m of s.matchAll(DM_SCR)){out+=rgcWords(s.slice(i,m.index),mn)+scrSeal(esc(m[1]));i=m.index+m[0].length;}
  return out+rgcWords(s.slice(i),mn);
}
/* a stretch of ordinary words between the lines in the script */
function rgcWords(x,mn){
  const me=myId(),names=mn&&typeof mn==='object'?Object.entries(mn).filter(([,n])=>typeof n==='string'&&n).map(([u,n])=>({u,n})).sort((a,b)=>b.n.length-a.n.length):[];
  if(!names.length)return rgcHi(x);
  let re;try{re=new RegExp('@('+names.map(o=>o.n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{N}])','giu');}catch(e){return rgcHi(x);}
  let out='',i=0,m;
  while((m=re.exec(x))){const o=names.find(q=>q.n.toLowerCase()===m[1].toLowerCase());out+=rgcHi(x.slice(i,m.index))+`<span class="rgc-at${o&&o.u===me?' me':''}">@${esc(m[1])}</span>`;i=m.index+m[0].length;if(!m[0].length)re.lastIndex++;}
  return out+rgcHi(x.slice(i));
}
function rgcHi(x){
  const re=rgcNameRe();if(!re)return esc(x);
  re.lastIndex=0;let out='',i=0,m;
  while((m=re.exec(x))){const s=m.index+m[1].length;out+=esc(x.slice(i,s))+'<mark>'+esc(m[2])+'</mark>';i=s+m[2].length;if(!m[0].length)re.lastIndex++;}
  return out+esc(x.slice(i));
}
function rgcNamed(fresh,w){
  if(OBS||!S.nation||dmx(S.nation).rcn===0||!fresh.length)return;
  const me=myId(),hit=fresh.filter(m=>!m.sys&&(rgcNames(m.x)||m.mn&&m.mn[me]||m.r&&m.r.a===me));if(!hit.length||RGC.open&&!document.hidden&&rgcTab()===(w?(w===true?'world':w):'region'))return;
  const now=Date.now();if(now-RGC.toastAt<30000)return;RGC.toastAt=now;
  const m=hit[hit.length-1],where=w?(rgsOf(w)||RGW).tx().the:'the region chat';
  toastNews(m.r&&m.r.a===me&&!(m.mn&&m.mn[me])?`${rgcName(m)} answered you in ${where}.`:`${rgcName(m)} mentioned ${S.nation.name} in ${where}.`);
}
/* the Chat button beside the bell; between drawings rgcBadge keeps its number */
function rgcLabel(c){return 'Region chat'+(c?`, ${c} new`:'');}
function rgcButton(){
  if(!rgcOn())return '';const c=rgcCount();
  return `<button type="button" class="rgc-btn${RGC.open?' on':''}" data-rgc="toggle" aria-expanded="${RGC.open}" aria-controls="rgc-dock" aria-label="${rgcLabel(c)}" title="Region chat">${RGC_SVG}<span class="rgc-n"${c?'':' hidden'}>${c?(c>99?'99+':c):''}</span></button>`;
}
function rgcBadge(){
  const c=rgcCount(),t=c>99?'99+':String(c);
  for(const b of document.querySelectorAll('.rgc-btn')){
    b.classList.toggle('on',RGC.open);b.setAttribute('aria-expanded',String(RGC.open));b.setAttribute('aria-label',rgcLabel(c));
    const n=b.querySelector('.rgc-n');if(n){n.hidden=!c;n.textContent=c?t:'';}
  }
  if(RGC.open)rgcTabsPaint();
}
/* the drawer, made once and kept in <body> */
function rgcDock(){
  if(RGC.dock&&RGC.dock.isConnected)return RGC.dock;
  const d=document.createElement('aside');
  d.id='rgc-dock';d.className='rgc-dock';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-labelledby','rgc-h');
  d.innerHTML=`<div class="rgc-head"><div class="rgc-ht"><p class="eyebrow">Region chat</p><h2 class="rgc-h" id="rgc-h"></h2><p class="rgc-sub" id="rgc-sub"></p></div>
    <div class="rgc-hside"><div class="rgc-hbs"><button type="button" class="rgc-hb rgc-dockb" data-rgc="dock" aria-pressed="false" aria-label="Dock beside the page" title="Dock beside the page"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M14.5 4.5v15" stroke="currentColor" stroke-width="1.6"/><path d="M16.6 8.5h2M16.6 11h2M16.6 13.5h2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>
    <button type="button" class="rgc-hb rgc-fsb" data-rgc="full" aria-pressed="false" aria-label="Full screen" title="Full screen"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path class="rgc-fs-in" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path class="rgc-fs-out" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button type="button" class="rgc-hb" data-rgc="settings" aria-label="Chat settings" title="Chat settings"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.4Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></button>
    <button type="button" class="rgc-hb" data-rgc="close" aria-label="Close the chat" title="Close (Esc)"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button></div>
      <a class="rgc-dc" href="${DISCORD_URL}" target="_blank" rel="noopener noreferrer" aria-label="Join the Edictum Discord (opens in a new tab)" title="Join the Edictum Discord (opens in a new tab)">${discordIc(14)}Discord <span aria-hidden="true">↗</span></a></div></div>
    <div class="rgc-tabw"><button type="button" class="rgc-tarr" data-rgc="tabs-go" data-v="-1" tabindex="-1" aria-label="Show the tabs to the left" title="More tabs" hidden><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="rgc-tabs" id="rgc-tabs" role="tablist" aria-label="Chat"></div><button type="button" class="rgc-tarr" data-rgc="tabs-go" data-v="1" tabindex="-1" aria-label="Show the tabs to the right" title="More tabs" hidden><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    <div class="rgc-body" id="rgc-body" role="tabpanel"><ol class="rgc-list" id="rgc-list"></ol><button type="button" class="rgc-jump" data-rgc="jump" hidden>Latest lines ↓</button></div>
    <p class="sr" id="rgc-live" aria-live="polite"></p>
    <div class="rgc-foot" id="rgc-foot"></div>`;
  document.body.appendChild(d);RGC.dock=d;
  const body=d.querySelector('#rgc-body'),tabs=d.querySelector('#rgc-tabs');
  /* the tab row scrolls sideways when its tabs do not fit (Region, World, Français, an alliance, Happenings on a phone):
     arrows at its ends show there is more, and step through it */
  tabs.addEventListener('scroll',rgcTabsArrows,{passive:true});
  if(typeof ResizeObserver==='function')try{new ResizeObserver(rgcTabsArrows).observe(tabs);}catch(e){}
  /* the Region, World and Alliance tabs keep to their newest line (stickWatch): the reader's own scrolling lets go of it
     and shows Latest lines; a draft, an answer or picture bar or a keyboard that changes the box's size does not */
  stickWatch(body,{on:()=>RGC.stick&&rgcTab()!=='haps',set:v=>{RGC.stick=v;if(!v)rgcUncut(true);const j=d.querySelector('.rgc-jump');if(j)j.hidden=v||rgcTab()==='haps';}},d.querySelector('#rgc-list'));
  rgcViewportWatch();
  return d;
}
/* the region the Region tab's chat belongs to, by name: a roaming mentor or member of staff reading another region's
   chat (rgcAway) is told that region's name in the writing box, the intro, the welcome line and a Welcome's words, never
   their own (2026-12-07). The Happenings tab is always the reader's own region's (rgcHomeIn) */
const rgcHomeIn=()=>REG.the||REGION;
function rgcChatR(){try{return rgcAway()&&REG_BY_ID[RGC.reg]||null;}catch(e){return null;}}
const rgcIn=()=>{const R=rgcChatR();return R?R.the||R.name:rgcHomeIn();};
function rgcOnline(){
  if(ONL.reg!==REG.id)return 0;const now=Date.now(),on=new Set();
  for(const [id,t] of Object.entries(ONL.u))if(now-t<ONL_WIN)on.add(id);
  if(onlMine())on.add(myId());return on.size;
}
/* a shared chat's line under its title: how many regions wrote there in the last day */
function rgwSub(C){C=C||RGW;const now=Date.now(),regs=new Set(C.list.filter(m=>m.rg&&now-m.t<DAY).map(m=>m.rg)).size,T=C.tx();return regs>1?T.subN(regs):T.sub;}
function rgcHead(){
  const d=RGC.dock;if(!d||d.hidden)return;
  const h=d.querySelector('#rgc-h'),s=d.querySelector('#rgc-sub'),e=d.querySelector('.rgc-ht .eyebrow'),C=rgsOf(rgcTab());
  if(e)e.textContent=C?C.tx().eye:'Region chat';
  if(C){if(h)h.textContent=C.tx().head;if(s)s.textContent=rgwSub(C);return;}
  const n=rgcOnline();
  if(h)h.textContent=REGION;
  if(s)s.textContent=n>1?`${n} nations online now`:n===1?'Only you are online just now':`Talk with the nations of ${rgcIn()}`;
}
const rgcDay=t=>{const d=new Date(t);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate();};
function rgcDayWords(t){const now=Date.now();if(rgcDay(t)===rgcDay(now))return 'Today';if(rgcDay(t)===rgcDay(now-DAY))return 'Yesterday';
  /* within the week, the day's name (Monday); older, the date (2026-12-18) */
  if(now-t<6*DAY)try{return new Intl.DateTimeFormat(uiLocale(),{weekday:'long'}).format(new Date(t));}catch(e){}
  return fmtDate(t);}
function rgcAsk(m,nm,mine){
  if(RGC.ask.k==='wlb')return `<div class="rgc-ask">${wlbPicker(m.a,nm,'rgc')}</div>`;
  if(RGC.ask.k==='mute'){const q=RGC.ask,i=esc(m.id);
    return `<div class="rgc-ask rgc-mute" role="group" aria-label="Silence ${esc(nm)}"><p>Silence <b>${esc(nm)}</b> in every region’s chat? It can still read along, and sees the reason. The audit log keeps it.</p>
      <label for="rgc-mh-${i}">For</label><select class="input" id="rgc-mh-${i}" data-rgc="mute-h" data-id="${i}">${ACX_HOURS.map(([h,l])=>`<option value="${h}"${q.hours===h?' selected':''}>${l}</option>`).join('')}</select>
      <label for="rgc-mw-${i}">Reason, shown to the player</label><input class="input" id="rgc-mw-${i}" data-rgc="mute-why" data-id="${i}" maxlength="200" value="${esc(q.why)}" placeholder="For example: spam" autocomplete="off">
      ${rgcMod()?`<label class="rgc-mwipe" for="rgc-mx-${i}"><input type="checkbox" id="rgc-mx-${i}" data-rgc="mute-wipe" data-id="${i}"${q.wipe?' checked':''}> Also remove its lines of the last 24 hours</label>`:''}
      <div class="row"><button type="button" class="btn small danger solid" data-rgc="mute" data-id="${i}"${q.busy?' disabled':''}>${q.busy?'Silencing…':'Silence'}</button><button type="button" class="btn ghost small" data-rgc="ask-no">Cancel</button></div></div>`;}
  if(RGC.ask.k==='hold'){const q=RGC.ask,i=esc(m.id);
    return `<div class="rgc-ask rgc-mute" role="group" aria-label="Hold the line by ${esc(nm)}"><p>Hold this line by <b>${esc(nm)}</b> for a moderator? Nobody reads it until a moderator puts it back or deletes it. The audit log keeps it.</p>
      <label for="rgc-hw-${i}">A note for the moderator</label><input class="input" id="rgc-hw-${i}" data-rgc="hold-why" data-id="${i}" maxlength="200" value="${esc(q.why)}" placeholder="For example: a slur" autocomplete="off">
      <div class="row"><button type="button" class="btn small danger solid" data-rgc="hold" data-id="${i}"${q.busy?' disabled':''}>${q.busy?'Holding…':'Hold the line'}</button><button type="button" class="btn ghost small" data-rgc="ask-no">Cancel</button></div></div>`;}
  const blk=RGC.ask.k==='block';
  const t=blk?`Block <b>${esc(nm)}</b>? Its lines in this chat are hidden and its letters no longer reach you. It is not told. You can unblock it in Settings › Letters.`
    :mine?'Delete this line? It goes for everyone.':`Remove this line by <b>${esc(nm)}</b>? It goes for everyone, and the audit log keeps it.`;
  return `<div class="rgc-ask" role="alert"><p>${t}</p><div class="row"><button type="button" class="btn small danger solid" data-rgc="${blk?'block':'del'}" data-id="${esc(m.id)}">${blk?'Block':mine?'Delete':'Remove'}</button><button type="button" class="btn ghost small" data-rgc="ask-no">Cancel</button></div></div>`;
}
/* a role's pill (staff, moderator, ambassador) as a small round badge beside a name, its words kept for screen readers */
const rgcRoleIc=p=>p.replace('class="staff-pill','class="staff-pill ic').replace(/<\/svg>([^<]+)<\/span>$/,'</svg><span class="sr">$1</span></span>');
/* a nation's card, opened from its flag in a line (its name opens its page, natGo; the name opens the card when the page
   cannot): its flag, name and full style, its region, and each mark beside its name in words (each mark's own title
   says what it is, so a new kind of mark is spelled out here too), with its page a click away, in this region or,
   read-only, in its own */
const RGC_PIN='<svg class="rgc-nc-pin" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.3A4.7 4.7 0 0 0 3.3 6c0 3.5 4.7 8.7 4.7 8.7s4.7-5.2 4.7-8.7A4.7 4.7 0 0 0 8 1.3Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="6" r="1.7" fill="currentColor"/></svg>';
function rgcNcMarks(h){
  const out=[];if(!h||typeof document==='undefined')return out;
  const t=document.createElement('template');t.innerHTML=h;
  for(const el of [...t.content.children]){
    const tip=String(el.getAttribute('title')||el.getAttribute('aria-label')||'').replace(/\s*Select to learn more\.?\s*$/,'').trim();if(!tip)continue;
    /* the mark is a picture here, the words beside it say it: nothing to hover, focus or press */
    for(const a of ['title','aria-label','role','tabindex','data-fno','data-mine'])el.removeAttribute(a);el.setAttribute('aria-hidden','true');
    out.push([el.outerHTML,tip]);
  }
  return out;
}
function rgcNcHTML(m,x,nm,rg,mk){
  const i=esc(m.id),R=REG_BY_ID[rg],wf=!x&&rgcFl(m)?rgwFlag(rgcFl(m),nm):'',page=x?!x.npc:!!m.a&&natCan(rg),far=page&&!x&&!!R&&rg!==REG.id;
  const rows=(R?[[RGC_PIN,`<span>Region</span> <b>${esc(R.name)}</b>${rg===REG.id?' <span class="hint">(yours)</span>':''}`]]:[]).concat(rgcNcMarks(mk).map(([h,t])=>[h,esc(t)]));
  let sub='';try{sub=x?fullName(x.n):'';}catch(e){}
  return `<div class="rgc-ask rgc-nc" role="group" aria-label="${esc(nm)}">
    <p class="rgc-nc-h"><span class="mflag${x||wf?'':' rgc-nofl'}">${x?rgcFlagSVG(x.n.flag,'Flag of '+nm):wf}</span><span class="rgc-nc-t"><b>${esc(nm)}</b>${sub&&sub!==nm?`<span class="hint">${esc(sub)}</span>`:''}</span></p>
    ${rows.length?`<ul class="rgc-nc-l">${rows.map(([h,t])=>`<li><span class="rgc-nc-m">${h}</span><span>${t}</span></li>`).join('')}</ul>`:''}
    ${far?`<p class="hint rgc-nc-far">Its page opens ${esc(R.name)} read-only. Your nation stays at home.</p>`:''}
    <div class="row">${page?`<button type="button" class="btn small" data-act="visit" data-id="${esc(m.a)}"${x?'':` data-reg="${esc(rg)}"`}>${x?'Open its page':'Visit its page'}</button>`:''}<button type="button" class="btn ghost small" data-rgc="nc" data-l="${i}">Close</button></div></div>`;
}
for(const [k,v] of Object.entries({'Open its page':'Voir sa page','(yours)':'(la vôtre)','Visit its page':'Voir sa page','That nation could not be found. It may have been dissolved.':'Cette nation est introuvable. Elle a peut-être été dissoute.','A suspended nation cannot visit other regions.':'Une nation suspendue ne peut pas visiter d’autres régions.','The player view does not visit other regions.':'La vue joueur ne visite pas d’autres régions.','Nations of other regions open once you are online and signed in.':'Les nations des autres régions s’ouvrent une fois en ligne et connecté.','Found a nation first, then you can visit the nations of other regions.':'Fondez d’abord une nation, puis vous pourrez visiter les nations des autres régions.','Opening the nation’s page…':'Ouverture de la page de la nation…'}))if(!(k in FR_UI))FR_UI[k]=v;
function rgcLine(m,run,by,me,mod,memo){
  const notice=!!m.ally&&m.id==='dhaluun-customs-v1'&&m.a==='npc-cloudspine-dhaluun';if(notice)run=false;
  if(m.sys==='all'||m.sys==='wac'||m.sys==='ct'||m.sys==='mile')return rgcCastLine(m,me,mod);
  if(m.sys==='games')return gmChatLine(m);
  if(m.sys)return rgcSysLine(m,by,me,mod);
  /* a line the Edictum team signed (tm): the team's mark and name, never a nation's, and nothing to report or block;
     a line of the alliance channel (ally): Delete for its writer and the alliance's officers, nothing else */
  const ally=!!m.ally,i=esc(m.id),wd=!!m.w||!!m.vis;
  const x=m.tm?null:by.get(m.a),mine=m.a===me&&!m.tm,nm=m.tm?'Edictum team':x?x.n.name:m.nm,named=!mine&&(rgcNames(m.x)||!!(m.mn&&m.mn[me])||!!(m.r&&m.r.a===me)),when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`;
  /* the world chat: a nation of another region shows the flag and marks its line carries, and its region */
  const wf=!x&&!m.tm&&rgcFl(m)?rgwFlag(rgcFl(m),nm):'',rg=wd&&!m.tm?m.rg||(x?REG.id:''):'',from=rg&&rg!==(m.vis?RGC.reg:REG.id)?rgwFrom(rg):'';
  /* a role colours the name, the highest of those the writer holds (admin, moderator, wiki administrator, ambassador),
     and every role's mark comes first among the marks, highest first, each a small badge */
  const rl=m.tm?'':roleOf(m.a,m.st);
  const pill=m.tm?rgcRolePill(m):'',rps=m.tm?[]:rolePills(m.a,m.st),rp=rps.map(rgcRoleIc).join('');
  const marks=x&&!x.npc?rgcBadges(x,memo):wd&&!m.tm?rgwBadges(m):'',mk=m.tm?'':rp+marks;
  /* another nation's name opens its page (natGo: in this region, or read-only in its own, 2026-12-03), and its flag its
     card (rgcNcHTML), where every mark is spelled out; a name whose page cannot open (a computer nation, a closed
     region) opens the card itself */
  const nc=!mine&&!m.tm,ncOpen=nc&&!run&&RGC.nc===m.id,nmc='rgc-nm'+(rl?' rl-'+rl:'');
  const pg=nc&&(x?!x.npc:!rg||natCan(rg)),ncA=`data-rgc="nc" data-id="${esc(m.a)}" data-l="${i}" aria-expanded="${ncOpen}"`;
  const who=m.tm?`<b class="rgc-nm rgc-team">${esc(nm)}</b>`:pg?`<button type="button" class="linkish ${nmc}" data-act="visit" data-id="${esc(m.a)}"${x||!rg?'':` data-reg="${esc(rg)}"`} title="${esc(x||!rg||rg===REG.id||OBS&&rg===HOME_REG.id?'Open its page':'Open its page in '+regName(rg)+', read-only')}">${esc(nm)}</button>`:nc?`<button type="button" class="linkish ${nmc} rgc-ncb" ${ncA}>${esc(nm)}</button>`:`<b class="${nmc}">${esc(nm)}</b>`;
  const flg=`<span class="mflag sm${x||wf?'':' rgc-nofl'}">${x?rgcFlagSVG(x.n.flag,'Flag of '+nm):wf}</span>`;
  const fl=m.tm?`<span class="mflag sm rgc-tmfl" aria-hidden="true">${RGC_TEAM_SVG}</span>`:pg&&!run?`<button type="button" class="rgc-flb rgc-ncb" ${ncA} aria-label="About ${esc(nm)}" title="About ${esc(nm)}">${flg}</button>`:flg;
  const head=run?'':`<p class="rgc-lh">${fl}<span class="rgc-lw">${who}${m.tm?'':chatDelegateBadge(m.a)}${from}${mk?`<span class="rgc-mk">${mk}</span>`:''}${m.tm?pill:''}</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`;
  const staff=m.tm||!!m.st||isStaff(m.a);
  let can;
  if(ally){const A=rgcAllyOn();can={rx:!OBS,del:mine||!!(A&&alMay(A,me,'mod'))};}
  else can={rx:!OBS&&!m.hd,re:!OBS&&!rgcWrite()&&!m.hd,rep:!mine&&!OBS&&!m.tm&&!m.hd,blk:!mine&&!OBS&&!staff&&!dmBlocked(m.a),mute:(mod||rgcAmb()&&!isAmbId(m.a))&&!mine&&!staff,
    /* hold the line for a moderator: an ambassador's (not another ambassador's line), and staff's too */
    hold:(mod||rgcAmb()&&!isAmbId(m.a))&&!mine&&!staff&&!m.hd&&!OBS,del:mine||mod};
  const open=RGC.menu===m.id,myRx=m.rv&&m.rv[me]||'';
  const items=(can.rx?`<div class="rgc-rxp" role="group" aria-label="React">${(ally?RGC_RX.slice(0,8):RGC_RX).map(([k,e,l])=>`<button type="button" role="menuitem" data-rgc="react" data-id="${i}" data-k="${k}" aria-pressed="${myRx===k}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`).join('')}</div>`:'')
    +(can.re?`<button type="button" role="menuitem" data-rgc="reply" data-id="${i}">Answer</button>`:'')
    +(can.rep?`<button type="button" role="menuitem" data-rgc="report" data-id="${i}">Report to the moderators</button>`:'')
    +(can.blk?`<button type="button" role="menuitem" data-rgc="block-ask" data-id="${i}">Block ${esc(nm)}</button>`:'')
    +(can.mute?`<button type="button" role="menuitem" data-rgc="mute-ask" data-id="${i}">Silence ${esc(nm)}…</button>`:'')
    +(can.hold?`<button type="button" role="menuitem" data-rgc="hold-ask" data-id="${i}">Hold for a moderator…</button>`:'')
    +(can.del?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="${ally?'ally-del':'del-ask'}" data-id="${i}">${mine?'Delete':'Remove the line'}</button>`:'');
  const menu=items?`<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${open}" aria-haspopup="menu" aria-label="Options for this line by ${esc(nm)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${open?`<div class="rgc-menu" role="menu">${items}</div>`:''}</div>`:'';
  return `<li class="rgc-l${notice?' dh-warning':''}${run?' run':''}${mine?' me':''}${named?' named':''}${ally?' ally':''}${RGC.goto===m.id?' flash':''}" data-id="${i}">${notice?'<span class="dh-warning-label"><span aria-hidden="true">⚠</span> Imperial customs notice</span>':''}${head}${!ally&&m.r?rgcQuote(m.r):''}<div class="rgc-xw">${run?`<time class="rgc-rt" datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time>`:''}${rgcBody(m,nm)}${menu}</div>${rgcRxs(m,me)}${RGC.ask&&RGC.ask.id===m.id?rgcAsk(m,nm,mine):''}${RGC.who===m.id?rgcTeamWho():''}${ncOpen?rgcNcHTML(m,x,nm,rg||(x?REG.id:ally?'':RGC.reg||REG.id),rps.join('')+chatDelegateMark(m.a)+marks):''}</li>`;
}
/* a new nation's welcome line (sys 'found': functions/regionchat.js, rcHello), drawn as an announcement: its flag and
   name, "has been founded, welcome to #Region!" and, for a week, a Welcome button that starts a line greeting it (Say
   hello, for the new nation itself) until the player has greeted it. Its menu reacts to it and reports it; the nation
   itself and staff remove it */
const rgcChan=()=>{const R=rgcChatR();return String((R?R.name:REGION)||'').replace(/^The /,'');};
function rgcSysLine(m,by,me,mod){
  const i=esc(m.id),x=by.get(m.a),mine=m.a===me,nm=x?x.n.name:m.nm,when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`,low='@'+nm.toLowerCase(),sf=!x&&rgcFl(m)?rgwFlag(rgcFl(m),nm):'';
  const who=x&&!x.npc&&!mine?`<button type="button" class="linkish rgc-nm" data-act="visit" data-id="${esc(m.a)}">${esc(nm)}</button>`:`<b class="rgc-nm">${esc(nm)}</b>`;
  const after=l=>l.a===me&&!l.sys&&!l.tm&&l.t>m.t;
  const done=mine?RGC.list.some(after)||RGC.pend.length>0
    :RGC.list.some(l=>after(l)&&(!!(l.mn&&l.mn[m.a])||l.x.toLowerCase().includes(low)))||RGC.pend.some(p=>p.x.toLowerCase().includes(low));
  const can=!OBS&&!rgcWrite()&&!!RGC.reg&&!done&&Date.now()-m.t<7*DAY;
  /* the welcome basket (neighbours, below): a parcel from a nation that may add one, and what is in it already */
  let wlbL=[],wlbOk=false;try{const t=Date.now();wlbL=wlbFor(m.a,t);wlbOk=!OBS&&!mine&&!!RGC.reg&&!wlbWhy(m.a,t);}catch(e){}
  const btns=(can?`<button type="button" class="btn ghost small rgc-wel" data-rgc="${mine?'hello':'welcome'}" data-id="${esc(m.a)}" data-nm="${esc(nm)}">${mine?'Say hello':'Welcome'}</button>`:'')
    +(wlbOk?`<button type="button" class="btn ghost small rgc-wlb" data-rgc="wlb" data-id="${i}" data-to="${esc(m.a)}">Add to the welcome basket</button>`:'');
  const btn=(btns?`<div class="rgc-sb">${btns}</div>`:'')+(wlbL.length?`<p class="rgc-wlbl">${mine?'Your welcome basket':'In the welcome basket'}: ${wlbL.map(g=>`${esc(g.k)} from ${esc(g.nm)}`).join(', ')}.</p>`:'');
  const open=RGC.menu===m.id,myRx=m.rv&&m.rv[me]||'';
  const items=(!OBS?`<div class="rgc-rxp" role="group" aria-label="React">${RGC_RX.map(([k,e,l])=>`<button type="button" role="menuitem" data-rgc="react" data-id="${i}" data-k="${k}" aria-pressed="${myRx===k}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`).join('')}</div>`:'')
    +(!mine&&!OBS?`<button type="button" role="menuitem" data-rgc="report" data-id="${i}">Report to the moderators</button>`:'')
    +(mine||mod?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">${mine?'Delete':'Remove the line'}</button>`:'');
  const menu=items?`<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${open}" aria-haspopup="menu" aria-label="Options for the welcome of ${esc(nm)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${open?`<div class="rgc-menu" role="menu">${items}</div>`:''}</div>`:'';
  return `<li class="rgc-l rgc-sys${mine?' me':''}${RGC.goto===m.id?' flash':''}" data-id="${i}"><p class="rgc-sh"><span>New nation</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`
    +`<div class="rgc-sw"><span class="mflag sm${x||sf?'':' rgc-nofl'}">${x?rgcFlagSVG(x.n.flag,'Flag of '+nm):sf}</span><p class="rgc-x rgc-sx">${who} has been founded, welcome to <b class="rgc-ch">#${esc(rgcChan())}</b>!</p>${menu}</div>`
    +`${btn}${rgcRxs(m,me)}${RGC.ask&&RGC.ask.id===m.id?rgcAsk(m,nm,mine):''}</li>`;
}
/* an admin's system message to every region (sys 'all': functions/regionchat.js, rcCast), drawn as a yellow notice from
   the system: a gold flag with a gearwheel, "System · To every region", the time and the words. Its menu reacts to it; staff remove
   it from this region's chat (the admin portal's Region chats takes it out of every region). A player who is not reading
   the chat when it arrives is shown it as a notice too (rgcCastNote). The Council's own notices in the Council chat (sys
   'wac', functions/council.js: a vote counted, who takes the chair) are drawn the same way, as "System · World Assembly
   Council" */
const RGC_GEAR_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M19.43 9.03L22.27 9.81L22.27 14.19L19.43 14.97L19.35 15.16L20.81 17.71L17.71 20.81L15.16 19.35L14.97 19.43L14.19 22.27L9.81 22.27L9.03 19.43L8.84 19.35L6.29 20.81L3.19 17.71L4.65 15.16L4.57 14.97L1.73 14.19L1.73 9.81L4.57 9.03L4.65 8.84L3.19 6.29L6.29 3.19L8.84 4.65L9.03 4.57L9.81 1.73L14.19 1.73L14.97 4.57L15.16 4.65L17.71 3.19L20.81 6.29L19.35 8.84ZM15.6 12a3.6 3.6 0 1 0-7.2 0a3.6 3.6 0 1 0 7.2 0Z"/></svg>';
function rgcCastLine(m,me,mod){
  const i=esc(m.id),when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`,open=RGC.menu===m.id,myRx=m.rv&&m.rv[me]||'';
  const items=m.mix?'':(!OBS?`<div class="rgc-rxp" role="group" aria-label="React">${RGC_RX.map(([k,e,l])=>`<button type="button" role="menuitem" data-rgc="react" data-id="${i}" data-k="${k}" aria-pressed="${myRx===k}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`).join('')}</div>`:'')
    +(mod?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">Remove the line</button>`:'');
  const menu=items?`<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${open}" aria-haspopup="menu" aria-label="Options for the system message"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${open?`<div class="rgc-menu" role="menu">${items}</div>`:''}</div>`:'';
  const ct=m.sys==='ct'&&CT_CAT[m.ctc]?m.ctc:'',mi=m.sys==='mile';
  return `<li class="rgc-l rgc-sys rgc-cast${ct?' ct-ann ct-ann-'+ct:''}${mi?' cz83-chat':''}${RGC.goto===m.id?' flash':''}" data-id="${i}"><p class="rgc-sh"><span>${ct?esc(`Certamen · Edition ${ctRoman(m.cte)}`):mi?'System · Milestone':m.sys==='wac'?'System · World Assembly Council':'System · To every region'}</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`
    +`<div class="rgc-sw"><span class="mflag sm rgc-gearfl${ct?' ct-ann-ic':''}${mi?' cz83-fl':''}" aria-hidden="true">${ct?CT_ICON[ct]:mi?(m.mk==='n1000'?N1K_ICON:CZ83_ICON):RGC_GEAR_SVG}</span><p class="rgc-x rgc-sx">${ct?ctAnnHtml(m):mi?(m.mk==='n1000'?n1kChatHtml(m):cz83ChatHtml(m)):rgcText(m.x,null)}</p>${menu}</div>`
    +`${rgcRxs(m,me)}${RGC.ask&&RGC.ask.id===m.id?rgcAsk(m,'System',false):''}</li>`;
}
/* the newest system message that arrived while the player was not reading the region's chat, as a notice */
function rgcCastNote(fresh){
  if(OBS||!S.nation||RGC.open&&!document.hidden&&rgcTab()==='region')return;
  const c=fresh.filter(m=>m.sys==='all');if(!c.length)return;
  toast({m:`System · To every region: ${c[c.length-1].x}`,k:'cast'});
}
/* a nation founded a moment ago asks, once its record is saved, to be welcomed in its region's chat: once for each
   nation (localStorage edictum.rgc.hello.<uid>, the founding time), within the hour; the server decides (rcHello) and
   answers the same whether it wrote the line or not. A refusal is final; a lost connection tries again at a save a
   minute or more later */
const RGC_HELLO=3600000;
function rgcHello(){
  try{
    const n=S.nation,me=S.uid,now=Date.now();if(!n||!me||S.mode!=='world'||OBS||PV||!S.db||RGC.helloBusy||now-(RGC.helloAt||0)<60000)return;
    const f=Number(n.founded)||0,k='edictum.rgc.hello.'+me;
    if(!f||now-f>RGC_HELLO||rgcLS(k)===String(f))return;
    RGC.helloBusy=true;RGC.helloAt=now;
    rgcCivic({op:'rcHello'}).then(()=>rgcLS(k,f),e=>{if(e&&e.details&&e.details.code)rgcLS(k,f);}).finally(()=>{RGC.helloBusy=false;});
  }catch(e){RGC.helloBusy=false;}
}
window.addEventListener('edictum:saved',()=>setTimeout(rgcHello,0));
/* The order matters for speed (28 Dec 2026, "the chat opens at once"): the new lines go in first, then the head, the
   tabs, the look and the writing box, and only then is anything measured (the box's height, the newest line's place).
   Measured before the lines were in, the browser first laid out the old list in full, only to throw it away. */
function rgcPaint(){
  const d=RGC.dock;if(!d||d.hidden)return;
  const tab=rgcTab(),turned=RGC.lastTab!==tab;RGC.lastTab=tab;
  if(tab!=='haps')try{RGC.whoSig=rgcWhoSig();}catch(e){}
  const body=d.querySelector('#rgc-body'),list=d.querySelector('#rgc-list');if(!body||!list)return;
  body.setAttribute('aria-labelledby','rgc-tab-'+tab);
  const h=rgcListHTML(tab);
  /* a control of a line that held the focus (its menu button, its nation's name, a field of its form) holds it again,
     caret and all, once drawn anew */
  let caret=null;try{const f=document.activeElement;if(f&&typeof f.selectionStart==='number')caret=[f.selectionStart,f.selectionEnd];}catch(e){}
  /* where the reader is, asked only of one who has left the newest line: asking makes the browser lay out the page */
  const y=(tab==='haps'?!turned:!RGC.stick&&!RGC.goto)?body.scrollTop:0,fa=document.activeElement,keep=fa&&list.contains(fa)&&fa.dataset?{rgc:fa.dataset.rgc||'',act:fa.dataset.act||'',id:fa.dataset.id||'',k:fa.dataset.k||''}:null;
  rgcListPut(list,h,!!RGC.same&&!RGC.goto);
  const W0=tab==='haps'||tab==='ally'?null:rgcCh();
  list.classList.toggle('rgc-old',!!W0&&!W0.ready&&!!W0.kept);
  rgcHead();rgcTabsPaint();if(typeof rgcLook==='function')try{rgcLook();}catch(e){}rgcFoot();
  if(tab==='haps')body.scrollTop=y;
  else if(RGC.goto){rgcUncut(true);const g=list.querySelector(`.rgc-l[data-id="${CSS.escape(RGC.goto)}"]`);if(g){RGC.stick=false;g.scrollIntoView({block:'center'});}}
  else if(RGC.stick)stickPin(body);else body.scrollTop=y;
  const j=d.querySelector('.rgc-jump');if(j)j.hidden=RGC.stick||tab==='haps';
  if(keep&&(keep.id||keep.act)){const sel=keep.rgc?`[data-rgc="${CSS.escape(keep.rgc)}"]`:keep.act?`[data-act="${CSS.escape(keep.act)}"]`:'';
    const b=sel&&list.querySelector(sel+(keep.id?`[data-id="${CSS.escape(keep.id)}"]`:'')+(keep.k?`[data-k="${CSS.escape(keep.k)}"]`:''));
    if(b){b.focus({preventScroll:true});if(caret&&b.setSelectionRange)try{b.setSelectionRange(caret[0],caret[1]);}catch(e){}}}
  if(RGC.menu){const b=list.querySelector('.rgc-menu button'),f=document.activeElement;if(b&&!(f&&f.closest&&f.closest('.rgc-menu')))b.focus({preventScroll:true});}
  if(RGC.openT)rgcTraceOpenDrawn();
}
/* the lines go into the list. An answer from the server that changes nothing shown (rgcPaintFor), and the drawer opening
   on the lines it already holds, leave them as they are (same); a flag's own ids (rgcFlagIds) differ at every drawing
   and are left out of the comparison */
function rgcListPut(list,h,same){
  const hk=h.replace(/-c\d+(?=["\)])/g,'');
  if(!(same&&list._h===hk&&list._h1&&list.firstChild===list._h1)){list.innerHTML=h;list._h=hk;list._h1=list.firstChild;}
}
/* a line on its way: a small clock, and the words for a screen reader (RGC_WAIT) */
function rgcPendHTML(p){return `<li class="rgc-l me pend" data-pend="${Number(p.t)||0}"><div class="rgc-xw">${p.cd?rgcCardHTML(rgcCardOf(p.cd),p,S.nation?S.nation.name:''):p.im?`<div class="rgc-xc">${p.x?`<p class="rgc-x">${esc(p.x)}</p>`:''}${rgcPicHTML(p.im,'',S.nation?S.nation.name:'')}</div>`:p.gf?`<div class="rgc-xc">${p.x?`<p class="rgc-x">${esc(p.x)}</p>`:''}${gifHTML(p.gf)}</div>`:p.du?`<p class="rgc-x">${p.x?esc(p.x)+' · ':''}A duel: Edict, Army, Gold</p>`:`<p class="rgc-x">${esc(p.x)}</p>`}${RGC_WAIT}</div></li>`;}
/* the shown channel's lines */
function rgcListHTML(tab){
  let h='';
  if(tab==='haps')h=rgcHapsHTML();
  else{
    const me=myId(),mod=rgcMod(),by=rgcNations(),memo=new Map(),A=tab==='ally'?rgcAllyOn():null;
    const C=rgcCh(),W=rgsOf(tab),P=(tab==='ally'?AL.chat&&AL.chat.pend:C.pend)||[],src=tab==='ally'?rgcAllyLines():C.list,vis0=src.filter(m=>m.a===me||!dmBlocked(m.a)),hid=src.length-vis0.length,vis1=tab==='ally'||typeof xmChatMix!=='function'?vis0:xmChatMix(vis0),vis=tab==='region'?gmChatMix(vis1):vis1;
    const hidTxt=hid?` <span class="rgc-hid">${hid} ${hid===1?'line from a nation you blocked is':'lines from nations you blocked are'} hidden.</span>`:'';
    h=tab==='ally'?`<li class="rgc-intro">Only the members of ${esc(A?A.name:'your alliance')} read this channel.${hidTxt}</li>`
      :W?`<li class="rgc-intro">${esc(W.tx().intro)}${hidTxt}</li>`
      :`<li class="rgc-intro">Everyone in ${esc(rgcIn())} can read this chat. Be kind. Type @ to mention a nation; a line’s menu answers it, reacts to it, reports it or blocks its nation. Words between [[ and ]] are written in your nation’s own script.${hidTxt}</li>`;
    let prev=null,day='',fresh=false,bun=[];
    /* notices of one kind in a row (a new nation, the Games, a premiere, a call for partners) gather, and three or more
       fold into one line that opens (rgcBunKey, rgcBunHTML: the chat's look, 2026-12-18) */
    const bk=m=>typeof rgcBunKey==='function'?rgcBunKey(m):'',flush=()=>{if(bun.length)h+=typeof rgcBunHTML==='function'?rgcBunHTML(bun):bun.map(o=>o.h).join('');bun=[];};
    for(const m of vis){
      const k=rgcDay(m.t);if(k!==day){flush();day=k;h+=`<li class="rgc-day" role="separator"><span>${esc(rgcDayWords(m.t))}</span></li>`;prev=null;}
      if(tab!=='ally'&&!fresh&&C.mark&&m.t>C.mark&&m.t<=C.markTop&&m.a!==me){flush();fresh=true;h+='<li class="rgc-new" role="separator"><span>New</span></li>';prev=null;}
      const lh=rgcLine(m,!!prev&&prev.a===m.a&&!prev.tm===!m.tm&&!prev.sys&&!m.sys&&!m.r&&m.t-prev.t<RGC_RUN,by,me,mod,memo),b=bk(m);prev=m;
      if(b&&bun.length&&bun[0].k!==b)flush();
      if(b)bun.push({k:b,m,h:lh});else{flush();h+=lh;}
    }
    flush();
    for(const p of P)h+=rgcPendHTML(p);
    const err=tab==='ally'?(AL.chat&&AL.chat.err)||'':C.err;
    /* the lines each game draws (the Games, the festive season) are not talk: with only those, the chat still asks for a hello */
    if(!vis0.length&&!P.length)h+=`<li class="rgc-empty">${err?esc(err):tab==='ally'?AL.chat&&AL.chat.ready?'No messages yet. Say hello to your allies.':'Opening the chat…':C.ready?(W?esc(W.tx().empty):`No lines yet. Say hello to ${esc(rgcIn())}.`):'Opening the chat…'}</li>`;
    else if(err)h+=`<li class="rgc-empty err">${esc(err)}</li>`;
  }
  return h;
}
/* the writing box is drawn again only when what may be written changes, so a draft and the caret stay put */
/* the writing box's script button: the chosen words (or the line being written) go into the nation's own script, or
   come out of it again. The letters' formatting bar has the same button (DM_FMT, scrFmt). */
const RGC_SCR_SVG='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M6 3v18M6 7l7 4M6 12l7 4M18 4l3 3-3 3M17.5 14.5a2.6 2.6 0 1 0 .1 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const RGC_SCR_LBL='In your script: the chosen words, or the line, between [[ and ]]';
function rgcScrBtn(to){return `<button type="button" class="rgc-hb rgc-scrb" data-rgc="scr" data-for="${to}" aria-label="${RGC_SCR_LBL}" title="${RGC_SCR_LBL}">${RGC_SCR_SVG}</button>`;}
function rgcScrApply(ta){
  const r=scrFmt(ta.value,ta.selectionStart,ta.selectionEnd);
  if(!r){toast('Write the words first, then choose them and pick In your script.');return;}
  const [out,s0,s1]=r,max=ta.maxLength>0?ta.maxLength:RGC_TEXT;
  if(out.length>max){toast(`A line holds ${fmt0(max)} characters.`);return;}
  ta.value=out;ta.focus();try{ta.setSelectionRange(s0,s1);}catch(e){}
  ta.dispatchEvent(new Event('input',{bubbles:true}));
}
function rgcFoot(){
  const f=RGC.dock&&RGC.dock.querySelector('#rgc-foot');if(!f)return;if(RGC.open)rgcViewportSoon();
  const tab=rgcTab();
  if(tab==='haps'){if(RGC.foot!=='haps'){RGC.foot='haps';f.innerHTML='';}f.hidden=true;return;}
  f.hidden=false;
  if(tab==='ally'){
    const A=rgcAllyOn(),key='ally|'+(A?A.id:'')+'|'+(gifBtnHTML('ally')?'G':'');
    if(RGC.foot!==key){RGC.foot=key;
      f.innerHTML=!A?'':`<ul class="rgc-mn" id="rgc-amn" role="listbox" aria-label="Allies to mention" hidden></ul><form class="rgc-f" id="rgc-aform" novalidate><label class="sr" for="rgc-ax">Write to ${esc(A.name)}</label><textarea class="input" id="rgc-ax" rows="1" maxlength="1000" placeholder="Write to ${esc(A.name)}…" enterkeyhint="send" autocomplete="off" spellcheck="true" aria-autocomplete="list" aria-controls="rgc-amn" aria-expanded="false"></textarea>${rgcAddHTML('ally',false)}<button class="btn" type="submit" id="rgc-asend">Send</button></form><p class="rgc-msg" id="rgc-amsg" role="status"></p>`;
      const ta=f.querySelector('#rgc-ax');if(ta){ta.value=RGC.adraft[A.id]||'';rgcGrow(ta);}}
    const m=f.querySelector('#rgc-amsg');if(m){m.textContent=RGC.amsg;m.classList.toggle('err',!!RGC.amsg);}
    const b=f.querySelector('#rgc-asend');if(b)b.disabled=RGC.abusy;
    return;
  }
  const C=rgcCh(),W=rgsOf(tab),lbl=W?W.tx().lbl:'Write to '+rgcIn(),ph=W?W.tx().ph:`Write to ${rgcIn()}…`;
  const w=rgcWrite(),gq=!w&&rgcGuest(),pk=!w&&rgcPicCan(),key=(w?'r:'+w.why:'w')+'|'+REGION+'|'+RGC.reg+'|'+tab+'|'+(gq?'g':'')+(pk?'p':'')+(gifBtnHTML('rgc')?'G':'');
  if(RGC.foot!==key){
    RGC.foot=key;RGC.mn=null;
    if(!pk){RGC.pic=null;RGC.picErr='';}
    f.innerHTML=w?`<p class="rgc-ro">${esc(w.why)}</p>${w.link?'<div class="row"><button type="button" class="btn small" data-act="acct-open">Link a sign-in</button><button type="button" class="linkish small" data-act="account-compare">Compare account types</button></div>':''}`
      :`<div class="rgc-rebar" id="rgc-rebar" hidden></div>${pk?'<div class="rgc-picbar" id="rgc-picbar" hidden></div>':''}<ul class="rgc-mn" id="rgc-mn" role="listbox" aria-label="Nations to mention" hidden></ul><form class="rgc-f" id="rgc-form" novalidate><label class="sr" for="rgc-x">${esc(lbl)}</label><textarea class="input" id="rgc-x" rows="1" maxlength="${RGC_TEXT}" placeholder="${esc(ph)}" enterkeyhint="send" autocomplete="off" spellcheck="true" aria-autocomplete="list" aria-controls="rgc-mn" aria-expanded="false"></textarea>${rgcAddHTML('rgc',pk)}<button class="btn" type="submit" id="rgc-send">Send</button></form><p class="rgc-msg" id="rgc-msg" role="status"></p>${gq?'<p class="rgc-gq" id="rgc-gq"></p>':''}`;
    const ta=f.querySelector('#rgc-x');if(ta){ta.value=C.draft;rgcGrow(ta);}
  }
  const rb=f.querySelector('#rgc-rebar');
  if(rb){const r=C.re;rb.hidden=!r;rb.innerHTML=r?`<span class="rgc-reb">Answering <b>${esc(r.nm)}</b>: ${esc(r.x)}</span><button type="button" class="rgc-hb" data-rgc="re-no" aria-label="Stop answering" title="Stop answering"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>`:'';}
  rgcPicBarPaint(f.querySelector('#rgc-picbar'),RGC,'rgc');
  const msg=f.querySelector('#rgc-msg'),ta=f.querySelector('#rgc-x'),left=ta?RGC_TEXT-ta.value.length:RGC_TEXT;
  if(msg){msg.textContent=RGC.msg||(left<=60?`${left} ${left===1?'character':'characters'} left`:'');msg.classList.toggle('err',!!RGC.msg);}
  const b=f.querySelector('#rgc-send');if(b)b.disabled=RGC.busy;
  const g=f.querySelector('#rgc-gq');if(g){const h=rgcGuestNote(),full=/^You have sent/.test(h);if(g.innerHTML!==h)g.innerHTML=h;g.classList.toggle('err',full);g.setAttribute('role',full?'alert':'note');}
}
/* Mobile keyboards often resize only visualViewport, leaving 100dvh and fixed positioning at the old height.
   Follow its visible rectangle while the drawer is open; do not fight the user's pinch zoom. */
let rgcVWatching=false,rgcVFrame=0;
function rgcViewport(){
  const d=RGC.dock,v=window.visualViewport;if(!d)return;
  const mobile=window.matchMedia('(max-width:959px)').matches;
  if(!RGC.open||!mobile||!v||!Number.isFinite(v.height)||v.height<=0||(v.scale||1)>1.01){d.style.removeProperty('top');d.style.removeProperty('height');d.style.removeProperty('bottom');return;}
  const top=Number.isFinite(v.offsetTop)?Math.max(0,v.offsetTop):0;
  d.style.top=top+'px';d.style.height=v.height+'px';d.style.bottom='auto';
  /* The footer itself can scroll on a very short viewport, for example with a reply or picture attached. */
  const foot=d.querySelector('#rgc-foot'),active=document.activeElement;
  if(foot&&active&&foot.contains(active)&&active.matches('textarea,input')){
    const a=active.getBoundingClientRect(),f=foot.getBoundingClientRect();
    if(a.bottom>f.bottom)foot.scrollTop+=a.bottom-f.bottom+4;
    else if(a.top<f.top)foot.scrollTop-=f.top-a.top+4;
  }
}
function rgcViewportSoon(){if(rgcVFrame)return;rgcVFrame=requestAnimationFrame(()=>{rgcVFrame=0;rgcViewport();});}
function rgcViewportWatch(){
  if(rgcVWatching)return;rgcVWatching=true;
  const v=window.visualViewport;if(v){v.addEventListener('resize',rgcViewportSoon);v.addEventListener('scroll',rgcViewportSoon);}
  window.addEventListener('resize',rgcViewportSoon);document.addEventListener('focusin',e=>{if(RGC.open&&RGC.dock&&RGC.dock.contains(e.target))rgcViewportSoon();});
}
/* the line that held the focus is gone: the writing box takes it, or the Close button for a reader */
function rgcRefocus(){const d=RGC.dock;if(!d||d.hidden||d.contains(document.activeElement))return;const t=d.querySelector('#rgc-x')||d.querySelector('[data-rgc="close"]');if(t)t.focus({preventScroll:true});}
function rgcGrow(ta){ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight+2,128)+'px';if(ta.closest('#rgc-dock'))rgcViewportSoon();}
function rgcOpen(on,quiet){
  if(on&&!rgcOn())return;
  const d=rgcDock(),was=RGC.open;RGC.open=!!on;
  if(on){
    /* the divider stands before the first line not yet read when the drawer opened; lines that come in while it is
       open are read as they come */
    if(!was){rgcTraceOpenStart();RGC.mark=RGC.seen;RGC.markTop=RGC.top;RGC.stick=true;RGC.foot='';for(const C of RGS)C.looked=false;const W=rgsOf(rgcTab());if(W)rgwLook(W);}
    /* the drawer's size and place are read while it is still shut, before its lines need laying out */
    rgcViewport();d.hidden=false;document.documentElement.classList.add('rgc-on');rgcConnect();RGC.same=!was;if(!was)rgcCut();try{rgcPaint();}finally{RGC.same=false;}if(!document.hidden&&rgcTab()==='region')rgcSeen();rgcBadge();rgcSilLoad(!was);
    Promise.resolve().then(()=>onlRefresh()).then(rgcHead,()=>{});
    if(!quiet)requestAnimationFrame(()=>{const t=document.getElementById('rgc-x')||d.querySelector('[data-rgc="close"]');if(t)t.focus({preventScroll:true});});
  }else{
    d.hidden=true;rgcViewport();Object.assign(RGC,{menu:'',ask:null,mark:0,markTop:0});for(const C of RGS)Object.assign(C,{mark:0,markTop:0,looked:false});document.documentElement.classList.remove('rgc-on');rgcBadge();
    if(was&&!quiet){const o=RGC.opener,b=o&&o.isConnected&&o.getClientRects().length?o:[...document.querySelectorAll('.rgc-btn')].find(x=>x.getClientRects().length);if(b)b.focus({preventScroll:true});}
  }
}
async function rgcCivic(d){
  const api=await Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('civic'):null);
  if(!api||typeof api.request!=='function')throw Object.assign(new Error('offline'),{code:'unavailable'});
  const r=await api.request(d);return r&&typeof r==='object'&&r.data&&typeof r.data==='object'&&!('ok' in r)?r.data:r||{};
}
async function rgcSend(){
  /* a GIF chosen in the GIF search (gifSend) goes with the words in the box, or alone */
  const G=RGC.gfOut||null;RGC.gfOut=null;
  /* a duel (2026-12-19-chat-duel-pin.js): from the + menu's Duel (duOut), or /duel; @ one nation to make it theirs alone */
  let D=RGC.duOut?{}:null;RGC.duOut=false;
  const ta=document.getElementById('rgc-x'),C=rgcCh(),wd=C!==RGC;if(!ta||RGC.busy||!(wd?C.on:RGC.reg))return;
  /* an admin's picture goes with the words, or alone */
  if(RGC.pic&&RGC.pic.busy){RGC.msg='The picture is still being prepared. Send it in a moment.';rgcFoot();return;}
  const P=RGC.pic&&rgcPicCan()?RGC.pic:null;
  let x=ta.value.replace(/\s+/g,' ').trim();if(!x&&!P&&!G&&!D)return;
  const cmd=!P&&!G&&!D?rgcCmd(x):null;if(cmd&&cmd.err){RGC.msg=cmd.err;rgcFoot();return;}
  if(cmd&&cmd.du){D={};x=cmd.x||'';}
  const cd=cmd?cmd.cd||null:null;
  /* a newcomer's question (neighbours, below): words alone, in the region's chat, not an answer */
  const ask=!!RGC.q&&!wd&&!(C.re&&C.re.id)&&!P&&!G&&!D&&!cmd&&qaCan();
  const p={x:x.slice(0,RGC_TEXT),t:Date.now(),top:C.top,id:'',...(ask?{q:true}:{}),...(P?{im:{s:P.th,w:P.w,h:P.h}}:{}),...(G?{gf:G}:{}),...(D?{du:{s:'open',r:[],sc:[0,0],pk:'',dl:0}}:{}),...(cd?{cd:{...cd,nm:cd.k==='nation'?(allNations().find(o=>o.id===cd.id||(o.me&&cd.id===S.uid))||{n:{name:''}}).n.name:''}}:{})},reg=wd?C.reg:RGC.reg,reo=C.re,re=reo&&reo.id||'',mn=rgcMnIds(p.x);
  if(D&&mn.length===1)D.to=mn[0];
  RGC.busy=true;RGC.msg='';C.pend.push(p);ta.value='';C.draft='';C.re=null;RGC.pic=null;RGC.picErr='';rgcMnShow(ta);rgcGrow(ta);RGC.stick=true;rgcPaint();
  try{
    const r=await rgcCivic({op:'rcPost',reg,x:p.x,...(ask?{q:true}:{}),...(re?{re}:{}),...(mn.length?{mn}:{}),...(P?{pic:rgcPicOut(P)}:{}),...(G?{gf:G}:{}),...(cd?{cd}:{}),...(D?{du:D}:{}),rk:rgwRank(),rkn:RK_MARK_VER});
    p.id=typeof r.id==='string'?r.id:'';achPend('rch');if(re)achPend('rchr');if(mn.length)achPend('mnt');
    if(ask){RGC.q=false;achPend('qask');setTimeout(qaTick,QA_WAIT+5000);}if(r.qa===true)achPend('qans');if(!wd&&mn.length)qaWelc(mn);if(ask||r.qa===true)qaKeep();
    if(r.guest===true&&Array.isArray(r.gt))RGC.gt=r.gt.map(Number).filter(t=>t>0).slice(-RGC_GUEST);
    if(!p.id||C.list.some(m=>m.id===p.id))C.pend=C.pend.filter(q=>q!==p);
    if(!OBS&&!wd)tutMark('h');
  }catch(e){
    C.pend=C.pend.filter(q=>q!==p);const d=e&&e.details;
    if(P&&!RGC.pic)RGC.pic=P;
    if(d&&d.code==='rc_silenced'){RGC.sil={until:Number(d.until)||Date.now()+3600000,perm:d.perm===true,amb:d.amb===true,why:String(d.why||'').slice(0,200)};RGC.silAt=Date.now();RGC.msg='';C.draft=p.x;}
    else{RGC.msg=alErrText(e);if(d&&d.code==='rc_guest'){RGC.gw=Date.now()+Math.max(0,Number(d.wait)||0);RGC.msg='';}
      const t=document.getElementById('rgc-x');if(t&&!t.value){t.value=p.x;C.draft=p.x;rgcGrow(t);}
      if(reo&&!(d&&d.code==='rc_gone'))C.re=C.re||reo;}
  }finally{
    RGC.busy=false;rgcPaint();
    const t=document.getElementById('rgc-x'),f=document.activeElement;if(t&&RGC.open&&(!f||f===document.body||RGC.dock.contains(f)))t.focus({preventScroll:true});
  }
}
/* the player's own silence (rcMute/<uid>, which they may read): asked each time the drawer opens, and each minute it stays
   open while the player is silenced, so a new silence or a lifted one shows at once */
async function rgcSilLoad(force){
  if(OBS||!S.db||!S.uid)return;const now=Date.now();if(!force&&!RGC.sil&&now-RGC.silAt<60000)return;RGC.silAt=now;
  try{const s=await S.db.doc('rcMute/'+S.uid).get(),v=s&&s.exists?s.data()||{}:null;RGC.sil=v&&Number(v.until)>Date.now()?{until:Number(v.until),perm:v.perm===true,amb:v.amb===true,why:String(v.why||'').slice(0,200)}:null;}catch(e){}
  rgcFoot();
}
/* staff silence the author of a line, from its menu (functions/regionchat.js, rcMute) */
async function rgcMute(m){
  const q=RGC.ask;if(!q||q.k!=='mute'||q.busy)return;q.busy=true;rgcPaint();
  try{const r=await rgcCivic({op:'rcMute',uid:m.a,reg:rgcRegOf(m),hours:q.hours,why:q.why.trim(),wipe:q.wipe&&rgcMod()});RGC.ask=null;rgcPaint();rgcRefocus();
    toast(`${rgcName(m)} is silenced in ${m.w?'every chat':'the region chat'} ${q.hours?'for '+rgcHours(q.hours):'until it is lifted'}.${r.removed?` ${r.removed} ${r.removed===1?'line was':'lines were'} removed.`:''}`);}
  catch(e){q.busy=false;rgcPaint();toast(alErrText(e));}
}
/* hold a line for a moderator (functions/regionchat.js, rcHold): its words go to the server until a moderator decides */
async function rgcHold(m){
  const q=RGC.ask;if(!q||q.k!=='hold'||q.busy)return;q.busy=true;rgcPaint();
  try{await rgcCivic({op:'rcHold',reg:rgcRegOf(m),id:m.id,why:q.why.trim()});RGC.ask=null;
    const C=rgcChOf(m),l=C.list.find(x=>x.id===m.id);if(l){l.x='';l.im=null;l.hd={by:myId(),t:Date.now(),st:!!rgcMod()};}rgcPaint();rgcRefocus();
    toast('The line is held. A moderator reads it in the Ambassadors’ notes and puts it back or deletes it.');}
  catch(e){q.busy=false;rgcPaint();toast(alErrText(e));}
}
async function rgcDel(m){
  try{await rgcCivic({op:'rcDelete',reg:rgcRegOf(m),id:m.id});const C=rgcChOf(m);C.list=C.list.filter(x=>x.id!==m.id);rgcPaint();toast(m.a===myId()?'Your line was deleted.':'The line was removed from the chat.');}
  catch(e){toast(alErrText(e));}
}
function rgcReport(m){
  Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('report'):null).then(r=>{
    /* a shared chat's line: rc:world:<line> or rc:fr:<line>, filed under its author's region */
    const reg=m.w&&m.rg&&REG_BY_ID[m.rg]?m.rg:RGC.reg||REG.id;
    if(r&&typeof r.open==='function')r.open({kind:'chat',target:m.a,post:'rc:'+rgcRegOf(m)+':'+m.id,reg,name:rgcName(m),x:m.im?('(a picture) '+m.x).trim():m.gf?('(a GIF) '+m.x).trim():m.x});
    else toast('Reporting needs a connection to the region.');
  },()=>toast('Reporting needs a connection to the region.'));
}
document.addEventListener('click',e=>{
  const t=e.target,el=t.closest&&t.closest('[data-rgc]');
  if(!el){
    if(RGC.menu&&!(t.closest&&t.closest('.rgc-mw'))){RGC.menu='';rgcPaint();}
    /* a nation's card has done its work once its page opens */
    if(RGC.nc&&t.closest&&t.closest('#rgc-dock .rgc-nc [data-act="visit"]'))RGC.nc='';
    /* on a phone the drawer covers the page: a nation's page, opened from its card, so the drawer steps aside; in full
       screen on a wider one, the drawer goes back to its side so the page shows beside it */
    if(RGC.open&&t.closest&&t.closest('#rgc-dock [data-act="visit"],#rgc-dock [data-act="acct-open"],#rgc-dock [data-act="account-compare"]')){if(navNarrow())rgcOpen(false,true);else rgcFull(false);}
    return;
  }
  if(el.tagName==='INPUT')return;
  const a=el.dataset.rgc,id=el.dataset.id||'',m=(rgcTab()==='ally'?rgcAllyLines():rgcCh().list).find(x=>x.id===id);
  if(a==='toggle')rgcOpen(!RGC.open);
  else if(a==='close')rgcOpen(false);
  else if(a==='settings'){if(navNarrow())rgcOpen(false,true);else rgcFull(false);uxOpen('settings',null,'#set-chat-btn');}
  else if(a==='jump'){RGC.stick=true;rgcPaint();}
  else if(a==='team-who'){RGC.who=RGC.who===id?'':id;rgcPaint();}
  else if(a==='nc'){const l=el.dataset.l||'';RGC.nc=RGC.nc===l?'':l;rgcPaint();
    const b=document.querySelector(`#rgc-list .rgc-ncb[data-l="${CSS.escape(l)}"]`),c=RGC.nc&&document.querySelector('#rgc-list .rgc-nc');
    if(b)b.focus({preventScroll:true});if(c)c.scrollIntoView({block:'nearest'});}
  else if(a==='menu'){RGC.menu=RGC.menu===id?'':id;RGC.ask=null;rgcPaint();if(!RGC.menu){const b=document.querySelector(`#rgc-list .rgc-more[data-id="${CSS.escape(id)}"]`);if(b)b.focus();}}
  else if(a==='report'&&m){RGC.menu='';rgcPaint();rgcReport(m);}
  else if((a==='block-ask'||a==='del-ask')&&m){RGC.menu='';RGC.ask={k:a==='block-ask'?'block':'del',id};rgcPaint();const b=document.querySelector('#rgc-list .rgc-ask .btn');if(b)b.focus({preventScroll:true});}
  else if(a==='ask-no'){const k=RGC.ask&&RGC.ask.id;RGC.ask=null;rgcPaint();const b=k&&document.querySelector(`#rgc-list .rgc-more[data-id="${CSS.escape(k)}"]`);if(b)b.focus();}
  else if(a==='block'&&m){RGC.ask=null;dmBlock(m.a,true);rgcPaint();rgcBadge();rgcRefocus();}
  else if(a==='del'&&m){RGC.ask=null;rgcPaint();rgcRefocus();rgcDel(m);}
  else if(a==='mute-ask'&&m){RGC.menu='';RGC.ask={k:'mute',id,hours:24,why:'',wipe:false,busy:false};rgcPaint();const f=document.querySelector('#rgc-list .rgc-mute input[data-rgc="mute-why"]');if(f)f.focus({preventScroll:true});}
  else if(a==='mute'&&m)rgcMute(m);
  else if(a==='hold-ask'&&m){RGC.menu='';RGC.ask={k:'hold',id,why:'',busy:false};rgcPaint();const f=document.querySelector('#rgc-list .rgc-mute input[data-rgc="hold-why"]');if(f)f.focus({preventScroll:true});}
  else if(a==='hold'&&m)rgcHold(m);
});
/* the Silence form inside a line keeps what is chosen and typed, so a line coming in does not lose it */
document.addEventListener('input',e=>{const el=e.target,q=RGC.ask;if(!el||!el.dataset||!q||q.k!=='mute'&&q.k!=='hold')return;if(el.dataset.rgc==='mute-why'||el.dataset.rgc==='hold-why')q.why=el.value.slice(0,200);});
document.addEventListener('change',e=>{const el=e.target,q=RGC.ask;if(!el||!el.dataset||!q||q.k!=='mute')return;if(el.dataset.rgc==='mute-h')q.hours=Number(el.value);else if(el.dataset.rgc==='mute-wipe')q.wipe=el.checked;});
/* Settings › Chat › Region chat: the two switches are checkboxes, read once they have changed */
document.addEventListener('change',e=>{
  const el=e.target;if(!el||!el.dataset||!S.nation)return;const a=el.dataset.rgc;
  if(a==='set-on'){const on=el.checked;if(!on&&RGC.open)rgcOpen(false,true);dmSet(x=>{if(on)delete x.rc;else x.rc=0;});rgcConnect();}
  else if(a==='set-named'){const on=el.checked;dmSet(x=>{if(on)delete x.rcn;else x.rcn=0;});}
  else if(a==='set-world'){const on=el.checked;dmSet(x=>{if(on)delete x.rw;else x.rw=0;});rgcConnect();rgcBadge();}
  /* the Français tab: on or off as chosen, whatever the language from now on */
  else if(a==='set-fr'){const on=el.checked;dmSet(x=>{x.rf=on?1:0;});rgcConnect();rgcBadge();}
  /* the Español tab, the same */
  else if(a==='set-es'){const on=el.checked;dmSet(x=>{x.rs=on?1:0;});rgcConnect();rgcBadge();}
  /* the Par Pari tab: on unless turned off, as the World tab */
  else if(a==='set-pp'){const on=el.checked;dmSet(x=>{if(on)delete x.pp;else x.pp=0;});rgcConnect();rgcBadge();}
});
document.addEventListener('input',e=>{const el=e.target;if(!el||el.id!=='rgc-x')return;if(/\n/.test(el.value))el.value=el.value.replace(/\n+/g,' ');rgcCh().draft=el.value;rgcGrow(el);if(RGC.msg&&!RGC.busy)RGC.msg='';rgcFoot();});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='rgc-form'){e.preventDefault();rgcSend();}});
document.addEventListener('keydown',e=>{
  if(!RGC.open)return;const t=e.target;
  if(t&&t.id==='rgc-x'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();rgcSend();return;}
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  if(RGC.ask||RGC.menu){const k=(RGC.ask&&RGC.ask.id)||RGC.menu;RGC.ask=null;RGC.menu='';rgcPaint();const b=k&&document.querySelector(`#rgc-list .rgc-more[data-id="${CSS.escape(k)}"]`);if(b)b.focus();e.preventDefault();return;}
  /* a nation's card closes first, and what opened it (its flag, or its name) keeps the focus */
  if(RGC.nc&&document.querySelector('#rgc-list .rgc-nc')){const l=RGC.nc;RGC.nc='';rgcPaint();const b=document.querySelector(`#rgc-list .rgc-ncb[data-l="${CSS.escape(l)}"]`);if(b)b.focus();e.preventDefault();return;}
  /* full screen ends first, like the browser's own; the next Escape closes the drawer */
  if(RGC.full&&rgcFullShown()&&RGC.dock&&(RGC.dock.contains(t)||!t||t===document.body)){rgcFull(false);e.preventDefault();return;}
  /* from inside the drawer, or with nothing focused (a line just blocked or deleted), or on a phone, where it covers the page */
  if(RGC.dock&&(RGC.dock.contains(t)||(!t||t===document.body)&&!document.documentElement.classList.contains('rgc-docked')||navNarrow())){e.preventDefault();rgcOpen(false);}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&RGC.open){const t=rgcTab();if(t==='region')rgcSeen();else if(rgsOf(t))rgwSeen(rgsOf(t));else if(t==='ally')try{alChatSeen();}catch(e){}rgcBadge();}});
connect=(f=>async function(){const r=await f.apply(this,arguments);try{rgcConnect();}catch(e){}return r;})(connect);
/* keeps the chat following the region as the game connects, changes region or turns the chat off, drops lines that
   never came back from the server, and keeps the drawer's count of who is online */
setInterval(()=>{try{
  rgcConnect();
  if(RGC.open&&!rgcOn())rgcOpen(false,true);
  if(RGC.sil&&RGC.sil.until<=Date.now()){RGC.sil=null;rgcFoot();}
  if(RGC.open&&RGC.sil&&!document.hidden&&Date.now()-RGC.silAt>60000)rgcSilLoad();
  for(const C of [RGC,...RGS,AL.chat,FA.chat])if(C.pend&&C.pend.length){const now=Date.now(),n=C.pend.length;C.pend=C.pend.filter(p=>now-p.t<20000);if(C.pend.length!==n)rgcPaint();}
  if(RGC.open&&!document.hidden)Promise.resolve().then(()=>onlRefresh()).then(rgcHead,()=>{});
}catch(e){}},4000);
/* ── the chat, round two: tabs (Region, Alliance, Happenings), answers, @mentions, reactions, badges, docking ──
   Region is the region chat. Alliance (for a member of a player alliance) is the alliance's channel, the same one as
   on the Diplomacy page (AL.chat, civic ops alPost and alPostDel). Happenings is the region's happenings, as on the
   Region page (regionHaps), newest first, with Welcome beside a nation founded this week: it starts a line in the
   region chat that @mentions it. Each tab counts what is new in it; the Chat button counts the Region and Alliance tabs.
   A line's menu reacts (RGC_RX, one per nation, rcReact) and answers it (re: the answer quotes it, and its writer is
   told); typing @ offers the region's nations, and the server tells each nation named after an @ (mn). Beside a
   nation's name: its rank's colour, its alliance's initials and the Founding Supporter badge it wears (the Chancery
   Club is not shown: a membership is private). On a wide screen the drawer can be docked beside the page (the page
   makes room for it) instead of lying over it; the choice is kept in this browser. */
const RGC_RX=[['hear','👍','Hear, hear'],['ha','😄','Ha!'],['bravo','👏','Bravo'],['shame','👎','Shame'],['fire','🔥','Fire'],['love','❤️','Love'],['wow','😮','Wow'],['hmm','🤔','Hmm'],['sad','😢','Sad'],['angry','😡','Angry'],['hundred','💯','Spot on'],['thanks','🙏','Thanks'],['eyes','👀','Watching'],['salute','🫡','Salute']];
const RGC_HAPS=40,RGC_WIDE=typeof window.matchMedia==='function'?window.matchMedia('(min-width:1100px)'):null;
function rgcLS(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,String(v));}catch(e){}return null;}
Object.assign(RGC,{tab:rgcLS('edictum.rgc.tab')||'region',lastTab:'',re:null,mn:null,docked:rgcLS('edictum.rgc.dock')==='1',full:false,adraft:{},abusy:false,amsg:'',hapMemo:{at:0,k:'',list:[]},want:false,goto:''});
function rgcAllyOn(){if(OBS)return null;try{return alChatA()||rgcAllyKeptOn();}catch(e){return null;}}
/* a member of several alliances has a tab for each one's channel, in type order, each with its type's mark: the one
   being read is 'ally', each other 'ally-<type>'; choosing one reads it instead (AL.cty, kept in this browser) */
function rgcAllyAll(){if(OBS)return [];try{const L=alMineAll().filter(B=>B.srv);return L.length||AL.ready?L:rgcAllyKept();}catch(e){return [];}}
{const t=rgcLS('edictum.rgc.aty');if(!AL.cty&&AL_TY_KEYS.includes(t))AL.cty=t;}
function rgcTabs(){
  const t=[['region','Region']];for(const C of RGS)if(rgsOn(C))t.push([C.reg,C.tx().tab]);
  const A=rgcAllyOn();if(A){const l=rgcAllyAll();if(!l.some(B=>B.id===A.id))l.unshift(A);const many=l.length>1;
    for(const B of l)t.push([B.id===A.id?'ally':'ally-'+B.ty,B.name||'Alliance',B.doc&&B.doc.tg,many?B.ty:'']);}
  t.push(['haps','Happenings']);return t;
}
function rgcIsAl(k){return k==='ally'||/^ally-/.test(k);}
/* the Alliance tab carries the alliance's own name; one longer than RGC_AL_MAX letters shows its short code instead,
   the one that stands beside its members' names (alCode: the leader's own, else the initials), with the full name in
   its tooltip and for screen readers. With two or more alliances (ty given), each tab leads with its type's mark, and
   its type is said in the tooltip and to screen readers.
   The name is the player's own words, so the French interface leaves it alone (data-no-tr). */
const RGC_AL_MAX=14;
function rgcTabLabel(k,l,tg,ty){
  if(k==='amb'){const g=/<svg[\s\S]*<\/svg>/.exec(AMB_PILL);return `<span class="rgc-amk" aria-hidden="true">${g?g[0]:''}</span>${l}`;}
  if(k==='wac')return `<span class="rgc-amk wac-tabk" aria-hidden="true">${wacGavelSVG(13)}</span>${l}`;
  if(k==='mentors'){const g=typeof MENTOR_SVG==='string'?MENTOR_SVG:'';return `<span class="rgc-amk rgc-mtk" aria-hidden="true">${g}</span>${l}`;}
  if(!rgcIsAl(k))return l;
  const U=ty&&AL_TY_UI[ty],nm=String(l||'').trim()||'Alliance',tip=`${esc(nm)} · ${U?esc(U.n.toLowerCase()):'alliance'} chat`;
  const mk=U?alTyMark(ty,'',true):'',sr=U?`<span class="u-sr">, ${esc(U.n.toLowerCase())}</span>`:'';
  if([...nm].length<=RGC_AL_MAX)return `${mk}<span class="rgc-tl" data-no-tr="" title="${tip}">${esc(nm)}</span>${sr}`;
  return `${mk}<span class="rgc-tl" data-no-tr="" title="${tip}" aria-hidden="true">${esc(alCode(nm,tg)||nm)}</span><span class="u-sr" data-no-tr="">${esc(nm)}</span>${sr}`;
}
function rgcTab(){if(!rgcTabs().some(x=>x[0]===RGC.tab))RGC.tab='region';return RGC.tab;}
function rgcAllyUnread(){try{return rgcAllyOn()?alChatUnread():0;}catch(e){return 0;}}
/* the Chat button counts the Region tab, every alliance tab, and the shared chats' lines that name the player */
function rgcAllyAllUnread(){try{return rgcAllyOn()?rgcAllyAll().reduce((k,B)=>k+alChatUnreadOf(B),0):0;}catch(e){return 0;}}
function rgcCount(){return rgcUnread()+rgcAllyAllUnread()+RGS.reduce((k,C)=>k+(C===RGA||C===RGK||C===RGM?rgwUnread(C):rgwNamedUnread(C)),0);}
function rgcAllyLines(){const C=AL.chat;return (C&&C.list||[]).map(m=>({id:m.id,a:m.a,nm:m.nm,x:m.x,mn:m.mn,rv:m.rv,gf:m.gf||null,cd:m.cd||null,t:m.t,st:'',ally:true}));}
/* the alliance channel's listener (alChatConnect) calls this with every snapshot */
function rgcAllyHeard(){if(RGC.open&&rgcTab()==='ally'){if(!document.hidden)try{alChatSeen();}catch(e){}rgcPaintFor('ally');}rgcBadge();rgcAhead('ally');}
/* the channels in categories (2026-12-05): Region; World (the world chat, Français, Español, the Council and, since
   21 Dec 2026, the Par Pari chat, so World is a list for every player who has it); Staff (the ambassadors' chat, the
   mentors'); Alliance (each alliance channel); Happenings. A category with one channel is that
   channel's own tab, as before. One with more is a tab that opens the channel last read in it, with a ▾ beside it that
   lists them all, with what is new in each (rgcCatMenu). Mentors, ambassadors and staff have a ▾ on Region too: their
   own region, then every region whose chat spoke in the last three days, the busiest first (rgcActLoad: each region's
   rchat/{reg} {t, h}, functions/regionchat.js). They read and write in any of them; a line there shows their region. */
const RGC_CATS=[['region','Region'],['world','World'],['staff','Staff'],['ally','Alliance'],['haps','Happenings']];
const RGC_CH_ORDER=['region','world','fr','es','wac','amb','mentors','pp'];
function rgcCatOf(k){return k==='region'?'region':k==='haps'?'haps':rgcIsAl(k)?'ally':k==='amb'||k==='mentors'?'staff':'world';}
/* [category, its name, its channels as rgcTabs gives them], in order; a category with no channel is left out */
function rgcCats(){
  const rank=k=>{const i=RGC_CH_ORDER.indexOf(k);return i>=0?i:k==='haps'?99:10;};
  const L=rgcTabs().map((t,i)=>[t,i]).sort((a,b)=>rank(a[0][0])-rank(b[0][0])||a[1]-b[1]).map(x=>x[0]);
  return RGC_CATS.map(([c,l])=>[c,l,L.filter(t=>rgcCatOf(t[0])===c)]).filter(x=>x[2].length);
}
/* the channels in the order the categories show them: Alt+1…9 follow it */
const rgcFlat=()=>rgcCats().flatMap(c=>c[2].map(t=>t[0]));
/* the channel a category's tab opens: the one last read in it, while it is still there */
function rgcCatPick(c,L){const k=rgcLS('edictum.rgc.cat.'+c);return L.some(t=>t[0]===k)?k:L[0][0];}
const rgcChName=t=>t[0]==='world'?'World chat':String(t[1]||'');
/* may this player read (and write in) every region's chat: mentors, ambassadors and staff (firestore.rules) */
function rgcRoam(){if(PV||OBS||!S.db||S.mode!=='world'||!S.nation)return false;return !!S.isOwner||!!S.isMod||(typeof mtrMay==='function'&&mtrMay());}
Object.assign(RGC,{pick:rgcLS('edictum.rgc.pick')||'',cat:'',act:{at:0,busy:false,list:null,err:''}});
/* the region whose chat the Region tab reads: the player's own, or the one a roaming player chose */
function rgcWantReg(){const p=RGC.pick;return p&&p!==REG.id&&REG_BY_ID[p]&&rgcRoam()?p:REG.id;}
const rgcAway=()=>!!RGC.reg&&RGC.reg!==REG.id&&!OBS;
/* the regions' activity: read when the list opens, at most every 30 seconds */
function rgcActLoad(force){
  const A=RGC.act,now=Date.now();if(!rgcRoam())return;try{regStatsSoon(3e5);}catch(e){}if(A.busy||!force&&A.list&&now-A.at<30000)return;
  A.busy=true;
  Promise.resolve().then(()=>S.db.collection('rchat').where('t','>',now-3*DAY).get()).then(qs=>{
    const hr=Math.floor(Date.now()/3600000);
    A.list=qs.docs.map(d=>{const v=d.data()||{},h=v.h&&typeof v.h==='object'?v.h:{};let n=0;
      for(const [k,c] of Object.entries(h)){const x=Number(k);if(x>hr-24&&x<=hr)n+=Math.max(0,Number(c)|0);}return {reg:d.id,t:Number(v.t)||0,n};})
      .filter(a=>REG_BY_ID[a.reg]).sort((a,b)=>b.n-a.n||b.t-a.t);A.err='';A.at=Date.now();},
    ()=>{A.err='The regions’ chats could not be read just now.';A.list=A.list||[];})
    .then(()=>{A.busy=false;if(RGC.cat==='region')rgcTabsPaint();});
}
/* a line meant for the reader's own region (a Welcome from Happenings, thanks for a welcome basket, the tutorial's hello,
   a question on banknotes): a roaming reader reading another region's chat is brought home first, so it never goes there */
function rgcHome(){if(!rgcAway())return;RGC.pick='';rgcLS('edictum.rgc.pick','');RGC.cat='';rgcConnect();}
/* read another region's chat (or come home): the Region tab follows */
function rgcPickReg(r){
  if(!REG_BY_ID[r]||!rgcRoam())return;RGC.pick=r===REG.id?'':r;rgcLS('edictum.rgc.pick',RGC.pick);RGC.cat='';
  rgcConnect();if(rgcTab()!=='region')rgcSetTab('region',false);else rgcPaint();
  const b=document.getElementById('rgc-tab-region');if(b)b.focus({preventScroll:true});
}
/* what is new in each channel, the one being read counting nothing; the Par Pari chat, busy with every region's
   matches, counts only the lines that mention the player's nation or answer it (21 Dec 2026) */
function rgcTabNew(cur){
  const n={region:cur==='region'?0:rgcUnread(),ally:cur==='ally'?0:rgcAllyUnread(),haps:cur==='haps'?0:rgcHapNew()};for(const C of RGS)n[C.reg]=cur===C.reg?0:C===RGPP?rgwNamedUnread(C):rgwUnread(C);
  for(const B of rgcAllyAll())if(B.id!==AL.chat.aid)n['ally-'+B.ty]=alChatUnreadOf(B);
  return n;
}
/* the channels with a help question waiting (a mentor's (!)) */
function rgcQKeys(){const s=new Set();try{if(typeof mtrMay==='function'&&mtrMay())for(const q of mtrChatQs())s.add(rgsOf(q.rc)?q.rc:'region');}catch(e){}return s;}
const rgcBdg=v=>v?`<span class="rgc-tn" aria-label="${v} new">${v>99?'99+':v}</span>`:'';
const rgcQm=on=>on?'<span class="rgc-tq" role="img" aria-label="a question waiting">!</span>':'';
function rgcTabsPaint(){
  const el=RGC.dock&&RGC.dock.querySelector('#rgc-tabs');if(!el)return;const cur=rgcTab(),cc=rgcCatOf(cur),roam=rgcRoam(),n=rgcTabNew(cur),qk=rgcQKeys();
  const caret=(c,l)=>`<button type="button" class="rgc-catc" id="rgc-catc-${c}" data-rgc="cat-menu" data-v="${c}" aria-haspopup="menu" aria-expanded="${RGC.cat===c}" aria-label="${esc(l)}: every channel" title="${esc(l)}: every channel"><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const tab=(k,l,tg,ty,sub)=>`<button type="button" role="tab" id="rgc-tab-${k}" class="rgc-tab${k===cur?' on':''}${rgcIsAl(k)?' rgc-tab-al':''}" data-rgc="tab" data-v="${k}" aria-selected="${k===cur}" aria-controls="rgc-body" tabindex="${k===cur?0:-1}">${rgcTabLabel(k,l,tg,ty)}${sub?`<span class="rgc-cs" data-no-tr="">${esc(sub)}</span>`:''}${rgcBdg(n[k])}${rgcQm(qk.has(k))}</button>`;
  const h=rgcCats().map(([c,l,L])=>{
    if(c==='region')return roam?`<span class="rgc-catw${cc==='region'?' on':''}">${tab('region','Region','','',rgcAway()?regName(RGC.reg):'')}${caret('region',l)}</span>`:tab(...L[0]);
    if(L.length===1)return tab(...L[0]);
    const on=cc===c,pick=on?cur:rgcCatPick(c,L),cl=L.find(t=>t[0]===pick)||L[0],sum=L.reduce((s,t)=>s+(n[t[0]]||0),0);
    const sub=on&&(c==='ally'||L[0][0]!==cur)?rgcChName(cl):'';
    return `<span class="rgc-catw${on?' on':''}"><button type="button" role="tab" id="rgc-cat-${c}" class="rgc-tab rgc-cat${on?' on':''}" data-rgc="cat" data-v="${c}" aria-selected="${on}" aria-controls="rgc-body" tabindex="${on?0:-1}" title="${esc(l)}: ${esc(rgcChName(cl))}">${l}${sub?`<span class="rgc-cs" data-no-tr="">${esc(sub)}</span>`:''}${rgcBdg(sum)}${rgcQm(L.some(t=>qk.has(t[0])))}</button>${caret(c,l)}</span>`;
  }).join('');
  /* compared with what was last written, not innerHTML: a name with an apostrophe (escaped here, not when the browser
     reads it back) or a French label would otherwise rewrite the row on every tick */
  if(el._h!==h){const f=document.activeElement,had=f&&el.contains(f)?f.id:'';el.innerHTML=h;el._h=h;if(had){const b=document.getElementById(had);if(b)b.focus({preventScroll:true});}}
  /* the chosen tab is brought into view when it changes (or the drawer opens), then the arrows say what is left */
  const vis=!RGC.dock.hidden;if(vis&&el._cur!==cur){el._cur=cur;rgcTabsSoon(cur);}else{if(!vis)el._cur='';rgcTabsSoon('');}
  rgcCatMenu(cur,n,qk);
}
/* the row is measured once, just before the screen is painted, however often it was drawn since: measuring it makes the
   browser lay out the page there and then */
let rgcTabsF=0,rgcTabsGo='';
function rgcTabsSoon(k){if(k)rgcTabsGo=k;if(rgcTabsF)return;rgcTabsF=requestAnimationFrame(()=>{rgcTabsF=0;const g=rgcTabsGo;rgcTabsGo='';if(g&&g===rgcTab())rgcTabShow(g);rgcTabsArrows();});}
/* a category's list, under its tab: its channels (each with what is new, a question waiting, its Alt key), or the
   regions for Region */
function rgcCatMenu(cur,n,qk){
  const d=RGC.dock,w=d&&d.querySelector('.rgc-tabw');if(!w)return;let m=w.querySelector('#rgc-cmenu');
  const c=RGC.cat,C=c?rgcCats().find(x=>x[0]===c):null,ok=!!c&&!d.hidden&&(c==='region'?rgcRoam():!!C&&C[2].length>1);
  if(!ok){if(m)m.remove();if(c)RGC.cat='';return;}
  cur=cur||rgcTab();n=n||rgcTabNew(cur);qk=qk||rgcQKeys();
  const roam=rgcRoam(),flat=roam?rgcFlat():[],l=(RGC_CATS.find(x=>x[0]===c)||[c,c])[1];
  const h=c==='region'?rgcRegMenu():`<p class="rgc-cm-h">${esc(l)}</p>`+C[2].map(([k,lb,tg,ty])=>{const i=flat.indexOf(k);
    return `<button type="button" role="menuitemradio" id="rgc-tab-${k}" class="rgc-ci" data-rgc="ci" data-v="${k}" aria-checked="${k===cur}">${rgcTabLabel(k,k==='world'?'World chat':lb,tg,ty)}${rgcBdg(n[k])}${rgcQm(qk.has(k))}${i>=0&&i<9?`<kbd class="rgc-kn" aria-hidden="true">Alt+${i+1}</kbd>`:''}</button>`;}).join('');
  if(!m){m=document.createElement('div');m.id='rgc-cmenu';m.className='rgc-cmenu';m.setAttribute('role','menu');w.appendChild(m);}
  m.setAttribute('aria-label',c==='region'?'Region chats':l+' channels');
  if(m._h!==h){const f=document.activeElement,had=f&&m.contains(f)?(f.id?'#'+CSS.escape(f.id):f.dataset.r?`[data-r="${CSS.escape(f.dataset.r)}"]`:''):'';m.innerHTML=h;m._h=h;if(had){const b=m.querySelector(had);if(b)b.focus({preventScroll:true});}}
  const a=w.querySelector('#rgc-catc-'+c),aw=a&&a.closest('.rgc-catw'),wr=w.getBoundingClientRect(),ar=(aw||a||w).getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(ar.left-wr.left,wr.width-m.offsetWidth-8))+'px';
}
/* Region's list: the player's own region, then every other region with nations in it (RSTAT: the active nations the
   founding page counts) or a chat that spoke in the last three days, the busiest chats first, then the most nations
   (2026-12-05: every active region, quiet or not). Each with its lines of the last day, its nations, a dot for lines
   not yet read and a (!) for questions waiting there (the Mentor Desk's list, and the chat being read) */
/* the player nations of a region, as the list shows them: the founding page's count of active nations (RSTAT), or for
   the reader's own region before it comes, the player nations on its map (never the computer's: npc-) */
function rgcRegNations(r){try{if(RSTAT.n[r]!=null)return Math.max(0,Number(RSTAT.n[r])||0);if(r!==REG.id)return 0;
  const all=S.worldAll||{};let k=S.nation&&!OBS?1:0;for(const id of Object.keys(all))if(id!==S.uid&&!/^npc-/.test(id)&&all[id]&&all[id].reg===r)k++;return k;}catch(e){return 0;}}
function rgcRegMenu(){
  const A=RGC.act,home=REG.id,cur=RGC.reg||home,qBy=new Map();
  try{const d=typeof MTR!=='undefined'&&MTR.desk||{};for(const q of Array.isArray(d.chatQs)?d.chatQs:[])if(q&&q.rc&&q.rc!==cur&&REG_BY_ID[q.rc])qBy.set(q.rc,(qBy.get(q.rc)||0)+1);
    for(const q of typeof mtrChatQs==='function'&&mtrMay()?mtrChatQs():[])if(q.rc===cur)qBy.set(cur,(qBy.get(cur)||0)+1);}catch(e){}
  const by=new Map((A.list||[]).map(a=>[a.reg,a]));
  const row=(r,mine)=>{const R=REG_BY_ID[r];if(!R)return '';const a=by.get(r),seen=Number(rgcLS('edictum.rgc.'+r))||0,nw=!!a&&a.t>seen&&r!==cur,q=qBy.get(r)||0;
    const k=rgcRegNations(r),info=(mine?'Your region · ':'')+(a&&a.n?`${a.n} ${a.n===1?'line':'lines'} in the last day · ${rel(a.t)}`:'Quiet lately')+(k?` · ${k} ${k===1?'nation':'nations'}`:'');
    return `<button type="button" role="menuitemradio" class="rgc-ci" data-rgc="reg-pick" data-r="${esc(r)}" aria-checked="${r===cur}"><span class="rgc-ci-l"><b data-no-tr="">${esc(R.name)}</b><span class="hint">${esc(info)}</span></span>${rgcQm(q>0)}${nw?'<span class="rgc-cdot" role="img" aria-label="lines you have not read"></span>':''}</button>`;};
  const counted=REGIONS.some(R=>R.id!==home&&RSTAT.n[R.id]!=null);
  const live=REGIONS.filter(R=>R.id!==home&&!regDisabled(R.id)&&(RSTAT.n[R.id]||0)>0).map(R=>R.id);
  const rest=[...new Set((A.list||[]).map(a=>a.reg).concat(live))].filter(r=>r!==home&&REG_BY_ID[r]).sort((x,y)=>{const a=by.get(x),b=by.get(y);
    return ((b&&b.n)||0)-((a&&a.n)||0)||((b&&b.t)||0)-((a&&a.t)||0)||rgcRegNations(y)-rgcRegNations(x)||String(REG_BY_ID[x].name).localeCompare(String(REG_BY_ID[y].name));});
  if(cur!==home&&!rest.includes(cur))rest.unshift(cur);
  const foot=A.err?A.err:(A.busy&&!A.list)||(RSTAT.busy&&!counted)?'Reading the regions’ chats…':(A.list&&counted&&!rest.length)?'No other region has nations yet.':'';
  return `<p class="rgc-cm-h">Region chats</p>${row(home,true)}${rest.map(r=>row(r,false)).join('')}${foot?`<p class="rgc-cm-f">${esc(foot)}</p>`:''}<p class="rgc-cm-f">As a mentor, ambassador or member of staff you read and write in every region’s chat. Your lines there show your own region.</p>`;
}
function rgcCatOpen(c){
  RGC.cat=RGC.cat===c?'':c;
  if(RGC.cat==='region'){rgcActLoad(false);try{if(typeof mtrDeskLoad==='function'&&mtrMay())mtrDeskLoad(false);}catch(e){}}
  rgcTabsPaint();
  if(RGC.cat){const m=document.getElementById('rgc-cmenu'),b=m&&(m.querySelector('[aria-checked="true"]')||m.querySelector('.rgc-ci'));if(b)b.focus({preventScroll:true});}
}
document.addEventListener('click',e=>{
  const t=e.target,el=t.closest&&t.closest('[data-rgc="cat"],[data-rgc="cat-menu"],[data-rgc="ci"],[data-rgc="reg-pick"]');
  if(!el){if(RGC.cat&&!(t.closest&&t.closest('#rgc-cmenu'))){RGC.cat='';rgcTabsPaint();}return;}
  const a=el.dataset.rgc,v=el.dataset.v||'';
  if(a==='cat'){const C=rgcCats().find(x=>x[0]===v);if(!C)return;if(rgcCatOf(rgcTab())===v)rgcCatOpen(v);else rgcSetTab(rgcCatPick(v,C[2]),true);}
  else if(a==='cat-menu')rgcCatOpen(v);
  else if(a==='ci')rgcSetTab(v,true);
  else if(a==='reg-pick')rgcPickReg(el.dataset.r||'');
});
/* the keys of a category's list: up and down walk it, Escape closes it (and not the drawer), Tab leaves it */
function rgcCatKeys(e){
  const t=e.target,m=t&&t.closest&&t.closest('#rgc-cmenu');
  if(!m){if(t&&t.dataset&&t.dataset.rgc==='cat-menu'&&e.key==='ArrowDown'){e.preventDefault();if(RGC.cat!==t.dataset.v)rgcCatOpen(t.dataset.v);return true;}
    if(RGC.cat&&e.key==='Escape'&&t&&t.closest&&t.closest('.rgc-tabw')){e.preventDefault();e.stopPropagation();RGC.cat='';rgcTabsPaint();return true;}return false;}
  const B=[...m.querySelectorAll('.rgc-ci')],i=B.indexOf(t);
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const c=RGC.cat;RGC.cat='';rgcTabsPaint();const b=document.getElementById('rgc-catc-'+c);if(b)b.focus({preventScroll:true});return true;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=i<0?0:(i+(e.key==='ArrowDown'?1:B.length-1))%B.length;if(B[j])B[j].focus();return true;}
  if(e.key==='Home'||e.key==='End'){e.preventDefault();const b=B[e.key==='Home'?0:B.length-1];if(b)b.focus();return true;}
  if(e.key==='Tab'){RGC.cat='';setTimeout(rgcTabsPaint,0);}
  return false;
}
/* choosing a channel closes the list and makes it the one its category's tab opens next time */
rgcSetTab=(f=>function(v,focus){
  const ok=rgcTabs().some(x=>x[0]===v),k=/^ally-/.test(v)?'ally':v,r=f.call(this,v,false);
  if(ok){RGC.cat='';rgcLS('edictum.rgc.cat.'+rgcCatOf(v),k);rgcTabsPaint();}
  if(focus){const t=document.getElementById('rgc-tab-'+k),el=RGC.dock&&RGC.dock.querySelector('#rgc-tabs'),b=t&&el&&el.contains(t)?t:document.getElementById('rgc-cat-'+rgcCatOf(v));if(b)b.focus({preventScroll:true});}
  return r;})(rgcSetTab);
/* the head, reading another region's chat: its name, and the way home */
rgcHead=(f=>function(){const r=f.apply(this,arguments);try{
  const d=RGC.dock;if(!d||d.hidden||rgcTab()!=='region'||!rgcAway())return r;const R=REG_BY_ID[RGC.reg];if(!R)return r;
  const h=d.querySelector('#rgc-h'),s=d.querySelector('#rgc-sub');if(h)h.textContent=R.name;
  if(s){const x=`<span class="rgc-away">Visiting: your lines show ${esc(REGION)}. <button type="button" class="linkish" data-rgc="reg-pick" data-r="${esc(REG.id)}">Back to ${esc(REGION)}</button></span>`;if(s._h!==x||!s.querySelector('.rgc-away')){s.innerHTML=x;s._h=x;}}
}catch(e){}return r;})(rgcHead);
/* the lines each game draws into its region's chat from the records it holds (the Games, the Conservatory's premieres,
   the milestone's gift) are its own region's: another region's chat, read by a roaming mentor or member of staff, shows
   none of them (2026-12-07: the owner, visiting the Sunken Kingdoms, saw the Meridian Reach's premieres there) */
gmChatMix=(f=>function(list){return rgcAway()?list:f.apply(this,arguments);})(gmChatMix);
/* @ in another region's chat offers the nations that wrote there lately, not the reader's own region's */
rgcMnPool=(f=>function(A){
  if(A||rgcTab()!=='region'||!rgcAway())return f.apply(this,arguments);
  const me=myId(),have=new Set(),out=[];
  for(let i=RGC.list.length-1;i>=0;i--){const m=RGC.list[i];if(m.tm||m.sys||m.a===me||have.has(m.a))continue;have.add(m.a);out.push({id:m.a,nm:m.nm,fl:rgcFl(m)?rgwFlagOf(rgcFl(m)):null});}
  return out;})(rgcMnPool);
/* the row's arrows: shown only when the tabs overflow it, each dimmed at its end */
function rgcTabsArrows(){
  const d=RGC.dock,el=d&&d.querySelector('#rgc-tabs');if(!el)return;
  const max=el.scrollWidth-el.clientWidth,over=!d.hidden&&max>1,x=el.scrollLeft;
  d.querySelector('.rgc-tabw').classList.toggle('over',over);
  for(const b of d.querySelectorAll('.rgc-tarr')){const back=b.dataset.v==='-1',end=back?x<=1:x>=max-1;b.hidden=!over;b.disabled=end;}
}
/* scroll the row so a tab is in full view, past the arrow that would cover its edge */
function rgcTabShow(k){
  const el=RGC.dock&&RGC.dock.querySelector('#rgc-tabs'),t=document.getElementById('rgc-tab-'+k),b=t&&el&&el.contains(t)?t:document.getElementById('rgc-cat-'+rgcCatOf(k));if(!el||!b)return;
  const r=b.getBoundingClientRect(),q=el.getBoundingClientRect(),pad=8;
  if(r.left<q.left+pad)el.scrollLeft-=q.left+pad-r.left;else if(r.right>q.right-pad)el.scrollLeft+=r.right-(q.right-pad);
}
function rgcSetTab(v,focus){
  if(!rgcTabs().some(x=>x[0]===v))return;
  /* another alliance's tab: its channel is read instead, and its tab becomes the Alliance tab */
  if(/^ally-/.test(v)){const ty=v.slice(5);if(!AL_TY_KEYS.includes(ty))return;AL.cty=ty;rgcLS('edictum.rgc.aty',ty);RGC.amsg='';try{alChatConnect();}catch(e){}v='ally';}
  RGC.tab=v;rgcLS('edictum.rgc.tab',v);Object.assign(RGC,{menu:'',ask:null,stick:v!=='haps',goto:''});
  if(v==='region'&&!document.hidden)rgcSeen();
  if(rgsOf(v))rgwLook(rgsOf(v));
  if(v==='ally')try{alChatSeen();}catch(e){}
  if(v==='haps')rgcHapRead();
  rgcPaint();rgcBadge();
  if(focus){const b=document.getElementById('rgc-tab-'+v);if(b)b.focus({preventScroll:true});}
}
/* the region's happenings, worked out at most every 15 seconds while the drawer wants them */
/* soft: for the number on their tab alone, the list last worked out will do (none before the first), and a new one is
   worked out in an idle moment: it reads every nation of the region, which the drawer's opening does not wait for */
function rgcHaps(soft){
  const now=Date.now(),M=RGC.hapMemo,k=REG.id+'|'+allNations().length;
  if(M.k===k&&now-M.at<15000)return M.list;
  if(soft){if(!rgcHapSoon){rgcHapSoon=true;rgcIdle(()=>{rgcHapSoon=false;try{if(RGC.open){rgcHaps();rgcTabsPaint();}}catch(e){}});}
    return String(M.k||'').split('|')[0]===REG.id?M.list:[];}
  let list=[];try{list=regionHaps(allNations(),now).slice(0,RGC_HAPS);}catch(e){}
  Object.assign(M,{at:now,k,list});return list;
}
const rgcHapKey=()=>'edictum.rgc.haps.'+REG.id;
/* happenings since the player last looked; the first look counts as read, so a new player is not shown the region's whole past */
let rgcHapSoon=false;
function rgcHapNew(){if(!RGC.open)return 0;const L=rgcHaps(true),seen=Number(rgcLS(rgcHapKey()))||0;if(!seen){if(L.length)rgcLS(rgcHapKey(),L[0].t);return 0;}return L.filter(h=>h.t>seen&&!(h.x&&h.x.me)).length;}
function rgcHapRead(){const L=rgcHaps();if(L.length)rgcLS(rgcHapKey(),L[0].t);}
function rgcHapsHTML(){
  const L=rgcHaps(),now=Date.now(),can=!OBS&&!rgcWrite()&&!!RGC.reg;
  if(!L.length)return `<li class="rgc-empty">Nothing has happened in ${esc(rgcHomeIn())} yet.</li>`;
  return `<li class="rgc-intro">What the nations of ${esc(rgcHomeIn())} have been doing lately. A nation’s name opens its page.</li>`+L.map(hp=>{
    const w=can&&hp.l&&hp.l.k==='found'&&hp.x&&!hp.x.me&&!hp.x.npc&&now-hp.t<7*DAY;
    return `<li class="rgc-hap"><time class="rgc-hpt" datetime="${new Date(hp.t).toISOString()}" title="${esc(fmtDate(hp.t)+', '+fmtTime(hp.t))}">${esc(rel(hp.t))}</time><span class="rgc-hx">${hp.txt}</span>${w?`<button type="button" class="btn ghost small rgc-wel" data-rgc="welcome" data-id="${esc(hp.x.id)}">Welcome</button>`:''}</li>`;}).join('');
}
/* the line a line answers: its writer and a few of its words; a click shows it */
function rgcQuote(r){
  const blocked=r.a&&r.a!==myId()&&dmBlocked(r.a),nm=r.tm?'Edictum team':rgcName({a:r.a,nm:r.nm});
  return `<button type="button" class="rgc-q" data-rgc="goto" data-id="${esc(r.id)}" title="Show the line it answers"><span class="rgc-qn">${esc(nm)}</span> ${blocked?'<i>a line from a nation you blocked</i>':r.im?`📷 ${esc(r.x||'A picture')}`:r.gf?`<span class="gif-qm">GIF</span> ${esc(r.x)}`:esc(r.x)}</button>`;
}
function rgcRxs(m,me){
  const rv=m.rv;if(!rv)return '';const by={};
  for(const [u,k] of Object.entries(rv))if(RGC_RX.some(x=>x[0]===k))(by[k]=by[k]||[]).push(u);
  const h=RGC_RX.filter(([k])=>by[k]).map(([k,e,l])=>{const us=by[k],mine=us.includes(me),names=us.slice(0,8).map(u=>u===me?'you':rgcName({a:u,nm:'a nation'})).join(', ')+(us.length>8?` and ${us.length-8} more`:'');
    return `<button type="button" class="rgc-rx${mine?' on':''}" data-rgc="react" data-id="${esc(m.id)}" data-k="${k}" aria-pressed="${mine}" title="${esc(l+': '+names)}"${OBS?' disabled':''}><span aria-hidden="true">${e}</span><span class="sr">${esc(l)},</span> ${us.length}</button>`;}).join('');
  return h?`<div class="rgc-rxs">${h}</div>`:'';
}
/* beside a nation's name: its rank's colour, its alliance's initials, the Founding Supporter badge it wears */
const rgcTag=nm=>{const w=String(nm||'').replace(/^the\s+/i,'').split(/\s+/).filter(Boolean);return (w.length>1?w.map(s=>s.charAt(0)).join(''):w[0]||'').slice(0,4).toUpperCase();};
/* an alliance's short code: the one its leader chose in the charter (tg: 2 to 4 capitals or digits), else its initials */
const alCode=(nm,tg)=>AL_TG_RE.test(tg||'')?tg:rgcTag(nm);
function rgcBadges(x,memo){
  if(memo&&memo.has(x.id))return memo.get(x.id);
  let h='';
  try{const r=achRankOf(x.n),i=Math.min(ID_BD.length-1,r.i);if(i>0)h+=`<i class="rgc-rk id-rk-${idBdLook(i)}" role="img" aria-label="Rank: ${esc(r.name)}" title="Rank: ${esc(r.name)}"></i>`;}catch(e){}
  try{const A=alWornOf(x.id);if(A&&!A.npc&&A.name)h+=alTagHTML(A.name,A.doc&&A.doc.tg,(A.doc&&A.doc.col)||A.col,A.ty);}catch(e){}
  try{h+=shopBadge(x.n,1);}catch(e){}
  if(memo)memo.set(x.id,h);return h;
}
/* beside a name in the world chat, for a nation of another region: what its line carries (rank, alliance, Founding
   Supporter), its flag, and its region */
function rgwBadges(m){
  let h='';
  if(m.rk>0)try{const j=rkMarkIdx(m.rk,m.rkn),i=Math.min(ID_BD.length-1,j),R=ACH_RANKS[j],nm=R?R[1]:'';h+=`<i class="rgc-rk id-rk-${idBdLook(i)}" role="img" aria-label="Rank: ${esc(nm)}" title="Rank: ${esc(nm)}"></i>`;}catch(e){}
  if(m.al&&m.al.n)h+=alTagHTML(m.al.n,m.al.t,m.al.c,m.al.y);
  if(m.fd)h+=`<span class="founder-pill sm" title="Founding Supporter: among the first to help write the world of Edictum">${SHOP_BRASS}<span class="founder-sr">Founding Supporter</span></span>`;
  return h;
}
function rgwFlagOf(fl){let f=NW_FLAGS.get(fl);if(f===undefined){f=null;try{const o=JSON.parse(fl);if(o&&typeof o==='object'&&!Array.isArray(o))f=o;}catch(e){}NW_FLAGS.set(fl,f);}return f;}
function rgwFlag(fl,nm){const f=rgwFlagOf(fl);if(!f)return '';try{return rgcFlagSVG(fl,'Flag of '+nm);}catch(e){return '';}}
/* "of Meridian", quietly after the name (rgcLine leaves it out for the reader's own region) */
function rgwFrom(rg){const R=REG_BY_ID[rg];return R?`<span class="rgc-from" title="${esc('A nation of '+(R.the||R.name))}"><span data-no-tr>${uiLang()==='en'?'of':'de'}</span> ${esc(R.name)}</span>`:'';}
function rgwRank(){try{return Math.max(0,achRankOf(S.nation).i|0);}catch(e){return 0;}}
/* who @ offers: the region's nations, and on a shared chat's tab the nations that wrote there lately as well */
function rgcMnPool(A){
  if(A)return Object.keys(A.doc.mem||{}).filter(id=>id!==myId()).map(id=>{const x=findNation(id);return x?{id,nm:x.n.name,fl:x.n.flag}:null;}).filter(Boolean);
  const me=myId(),out=allNations().filter(x=>!x.npc&&!x.me&&x.id!==me).map(x=>({id:x.id,nm:x.n.name,fl:x.n.flag})),W=rgsOf(rgcTab());
  if(W){const have=new Set(out.map(o=>o.id));
    for(let i=W.list.length-1;i>=0;i--){const m=W.list[i];if(m.tm||m.a===me||have.has(m.a))continue;have.add(m.a);out.push({id:m.a,nm:m.nm,fl:rgcFl(m)?rgwFlagOf(rgcFl(m)):null});}}
  if(W===RGA)return out.filter(o=>isAmbId(o.id)||isStaff(o.id));
  if(W===RGK)return out.filter(o=>wacHolds(o.id)||isStaff(o.id));
  if(W===RGM)return out.filter(o=>isAmbId(o.id)||isStaff(o.id)||typeof isMentorId==='function'&&isMentorId(o.id));
  return out;
}
/* @mentions: the word being typed after an @ offers the region's nations; the server keeps those named after an @ */
function rgcMnFind(ta){const v=ta.value,c=typeof ta.selectionStart==='number'?ta.selectionStart:v.length,m=/(^|\s)@([^\s@]{0,40})$/.exec(v.slice(0,c));return m?{q:m[2],start:c-m[2].length-1,end:c}:null;}
function rgcMnShow(ta){
  if(!ta)return;const ul=document.getElementById(ta.getAttribute('aria-controls'));if(!ul)return;const A=ta.id==='rgc-ax'?rgcAllyOn():ta.id==='al-chat-x'?alMine():null;const t=document.activeElement===ta?rgcMnFind(ta):null;
  const q=t?t.q.toLowerCase():'',items=t?rgcMnPool(A).filter(o=>!dmBlocked(o.id)&&o.nm.toLowerCase().startsWith(q)).sort((a,b)=>a.nm.localeCompare(b.nm)).slice(0,6):[];
  if(!items.length){RGC.mn=null;ul.hidden=true;ul.innerHTML='';ta.setAttribute('aria-expanded','false');ta.removeAttribute('aria-activedescendant');return;}
  const sel=RGC.mn&&RGC.mn.q===q?Math.min(RGC.mn.sel,items.length-1):0;
  RGC.mn={...t,q,sel,items};
  ul.innerHTML=RGC.mn.items.map((o,k)=>`<li role="option" id="${ul.id}-${k}" class="${k===sel?'on':''}" aria-selected="${k===sel}" data-k="${k}"><span class="mflag sm">${o.fl?flagSVG(o.fl,''):''}</span>@${esc(o.nm)}</li>`).join('');
  ul.hidden=false;ta.setAttribute('aria-expanded','true');ta.setAttribute('aria-activedescendant',ul.id+'-'+sel);
}
function rgcMnPick(ta,k){
  const M=RGC.mn;if(!M||!M.items[k])return;const o=M.items[k],v=ta.value,ins='@'+o.nm+' ';
  ta.value=(v.slice(0,M.start)+ins+v.slice(M.end)).slice(0,Number(ta.maxLength)||RGC_TEXT);const c=Math.min(ta.value.length,M.start+ins.length);
  ta.focus();try{ta.setSelectionRange(c,c);}catch(e){}if(ta.id==='rgc-ax'){const A=rgcAllyOn();if(A)RGC.adraft[A.id]=ta.value;}else if(ta.id==='al-chat-x')AL.draft=ta.value;else rgcCh().draft=ta.value;RGC.mn=null;rgcGrow(ta);rgcMnShow(ta);
}
function rgcMnIds(x,A){
  const low=x.toLowerCase(),me=myId(),out=[];
  for(const n of rgcMnPool(A).sort((a,b)=>b.nm.length-a.nm.length)){
    const at='@'+n.nm.toLowerCase();let i=low.indexOf(at);
    while(i>=0){const nx=low.charAt(i+at.length);if(!nx||!/[\p{L}\p{N}]/u.test(nx)){out.push(n.id);break;}i=low.indexOf(at,i+1);}
    if(out.length>=5)break;
  }
  return out;
}
/* a reaction shows at once; the server's answer (and the next snapshot) settles it */
async function rgcReact(m,k){
  if(OBS||!m)return;const me=myId(),had=m.rv&&m.rv[me]||'',rv={...(m.rv||{})};
  if(had===k)delete rv[me];else rv[me]=k;m.rv=rv;if(m.ally){const orig=AL.chat.list.find(x=>x.id===m.id);if(orig)orig.rv=rv;}rgcPaint();
  try{if(m.ally){const A=rgcAllyOn();if(!A)return;await alReq({op:'alReact',aid:A.id,id:m.id,k});}else await rgcCivic({op:'rcReact',reg:rgcRegOf(m),id:m.id,k});if(had!==k)achPend('rx');}
  catch(e){const r={...(m.rv||{})};if(had)r[me]=had;else delete r[me];m.rv=r;if(m.ally){const orig=AL.chat.list.find(x=>x.id===m.id);if(orig)orig.rv=r;}rgcPaint();toast(alErrText(e));}
}
async function rgcAllySend(){
  const G=RGC.gfOut||null;RGC.gfOut=null;
  const ta=document.getElementById('rgc-ax'),A=rgcAllyOn();if(!ta||!A||RGC.abusy)return;
  const x=ta.value.trim();if(!x&&!G)return;
  /* the line stands in the channel at once, on its way, and the box is free again; refused, its words come back to it */
  const C=AL.chat,mn=rgcMnIds(x,A),p=rgcPendAdd(C,x,G);
  RGC.abusy=true;RGC.amsg='';ta.value='';delete RGC.adraft[A.id];rgcMnShow(ta);rgcGrow(ta);RGC.stick=true;rgcPaint();
  try{const r=await alReq({op:'alPost',aid:A.id,x,mn,...(G?{gf:G}:{})});achPend('rch');rgcPendDone(C,p,r);}
  catch(e){rgcPendBack(C,p);RGC.amsg=alErrText(e);if(!RGC.adraft[A.id])RGC.adraft[A.id]=x;
    const t=document.getElementById('rgc-ax'),B=rgcAllyOn();if(t&&!t.value&&B&&B.id===A.id){t.value=x;rgcGrow(t);}}
  finally{RGC.abusy=false;rgcPaint();const t=document.getElementById('rgc-ax');if(t&&RGC.open)t.focus({preventScroll:true});}
}
/* docked: on a wide screen the page makes room for the drawer (html.rgc-docked); full screen: the drawer fills the tab
   (html.rgc-full), and docks again, when it was docked, once it leaves full screen. Full screen lasts until the player
   leaves it or reloads the game: closing the drawer and opening it again keeps it */
function rgcDockApply(){
  const full=RGC.open&&RGC.full,on=RGC.open&&RGC.docked&&!full&&!!(RGC_WIDE&&RGC_WIDE.matches),root=document.documentElement,was=root.classList.contains('rgc-docked');
  root.classList.toggle('rgc-docked',on);root.classList.toggle('rgc-full',!!full);
  const d=RGC.dock;if(d){d.setAttribute('role',on?'complementary':'dialog');const b=d.querySelector('[data-rgc="dock"]');if(b){const t=RGC.docked?'Float over the page':'Dock beside the page';b.setAttribute('aria-pressed',String(!!RGC.docked));b.title=t;b.setAttribute('aria-label',t);}
    const f=d.querySelector('[data-rgc="full"]');if(f){f.setAttribute('aria-pressed',String(!!RGC.full));f.setAttribute('aria-label',RGC.full?'Leave full screen':'Full screen');f.title=RGC.full?'Leave full screen (Esc)':'Full screen';}}
  if(was!==on)try{window.dispatchEvent(new Event('resize'));}catch(e){}
}
/* full screen applies where the button shows: wider than a phone, whose drawer fills the screen already */
const rgcFullShown=()=>{try{return window.matchMedia('(min-width:601px)').matches;}catch(e){return (window.innerWidth||1280)>600;}};
function rgcFull(on){on=!!on;if(RGC.full===on)return;RGC.full=on;rgcDockApply();if(RGC.open)requestAnimationFrame(rgcTabsArrows);}
for(const [k,v] of Object.entries({'Full screen':'Plein écran','Leave full screen':'Quitter le plein écran','Leave full screen (Esc)':'Quitter le plein écran (Échap)'}))if(!(k in FR_UI))FR_UI[k]=v;
if(RGC_WIDE)try{RGC_WIDE.addEventListener('change',rgcDockApply);}catch(e){}
window.addEventListener('resize',()=>{if(RGC.open)rgcTabsArrows();});
/* show a line of the chat (an answer's quote, a mention in the bell), flashed for a moment */
function rgcGoto(id,ch){
  /* ch: the chat the line is in ('region' or a shared chat's id); none: the tab shown, when it is one */
  const want=ch||(rgsOf(rgcTab())?rgcTab():'region'),W=rgsOf(want);
  if(W===RGA&&!rgaOn()){toast('Only Edictum Ambassadors and staff read the ambassadors’ chat.');return;}
  if(W===RGK&&!rgkOn()){toast('Only the Delegates on the World Assembly Council and staff read the Council chat.');return;}
  if(W===RGM&&!rgsOn(RGM)){toast('Only Edictum Mentors, ambassadors and staff read the mentors’ chat.');return;}
  if(W&&!rgsOn(W)){toast(`Turn on ${W.tx().the} in Settings › Chat to read that line.`);return;}
  const t=W?want:'region';
  RGC.goto=id;if(rgcTab()!==t){RGC.tab=t;rgcLS('edictum.rgc.tab',t);RGC.menu='';RGC.ask=null;if(W&&RGC.open)rgwLook(W);}
  if(!RGC.open)rgcOpen(true,true);else rgcPaint();
  if(RGC.open&&!(W||RGC).list.some(m=>m.id===id))toast('That line is no longer among the newest lines of the chat.');
  setTimeout(()=>{if(RGC.goto===id){RGC.goto='';const li=document.querySelector(`#rgc-list .rgc-l[data-id="${CSS.escape(id)}"]`);if(li)li.classList.remove('flash');}},2400);
}
rgcOpen=(f=>function(on){
  const was=RGC.open,r=f.apply(this,arguments);
  if(on&&RGC.open&&!was){const t=rgcTab();if(t==='ally')try{alChatSeen();}catch(e){}if(t==='haps')rgcHapRead();rgcBadge();}
  rgcDockApply();return r;})(rgcOpen);
document.addEventListener('click',e=>{
  const t=e.target,el=t.closest&&t.closest('[data-rgc]');if(!el||el.tagName==='INPUT')return;
  const a=el.dataset.rgc,id=el.dataset.id||'',m=(rgcTab()==='ally'?rgcAllyLines():rgcCh().list).find(x=>x.id===id);
  if(a==='tab')rgcSetTab(el.dataset.v,true);
  /* each step goes on from where the last one was heading: a smooth scroll still under way would otherwise swallow the
     clicks that came before it finished (three quick clicks back from the end stopped short of the start, 2026-11-21) */
  else if(a==='tabs-go'){const r=RGC.dock&&RGC.dock.querySelector('#rgc-tabs');if(r){const step=Math.max(90,Math.round(r.clientWidth*.6))*(el.dataset.v==='-1'?-1:1);
    const now=performance.now(),max=Math.max(0,r.scrollWidth-r.clientWidth),from=r._tgt!=null&&now-r._tgtAt<700?r._tgt:r.scrollLeft,to=Math.max(0,Math.min(max,from+step));
    r._tgt=to;r._tgtAt=now;try{r.scrollTo({left:to,behavior:'smooth'});}catch(err){r.scrollLeft=to;}}}
  else if(a==='dock'){RGC.docked=!RGC.docked;rgcLS('edictum.rgc.dock',RGC.docked?'1':'0');rgcDockApply();}
  else if(a==='full')rgcFull(!RGC.full);
  else if(a==='reply'&&m){RGC.menu='';rgcCh().re={id:m.id,nm:rgcName(m),x:(m.im?(m.x?'📷 '+m.x:'📷 A picture'):m.gf?(m.x?'GIF · '+m.x:'A GIF'):m.x).replace(DM_SCR,'$1').slice(0,90)};rgcPaint();const f=document.getElementById('rgc-x');if(f)f.focus({preventScroll:true});}
  else if(a==='re-no'){rgcCh().re=null;rgcFoot();const f=document.getElementById('rgc-x');if(f)f.focus({preventScroll:true});}
  else if(a==='scr'){const ta=document.getElementById(el.dataset.for||'rgc-x');if(ta)rgcScrApply(ta);}
  else if(a==='react'&&m){if(RGC.menu){RGC.menu='';}rgcReact(m,el.dataset.k);const b=document.querySelector(`#rgc-list .rgc-more[data-id="${CSS.escape(id)}"]`);if(b&&!document.activeElement.closest('.rgc-rxs'))b.focus({preventScroll:true});}
  else if(a==='goto')rgcGoto(id);
  else if(a==='welcome'||a==='hello'){const x=findNation(id),nm=x?x.n.name:String(el.dataset.nm||'');if(a==='welcome'&&!nm)return;
    /* a nation of the reader's own region is welcomed there (the visited region's own newcomers are not held here) */
    if(x||a==='hello')rgcHome();
    RGC.draft=a==='hello'?'Hello, everyone!':`Welcome to ${rgcIn()}, @${nm}!`;RGC.foot='';RGC.stick=true;rgcSetTab('region');const f=document.getElementById('rgc-x');if(f){f.focus();try{f.setSelectionRange(f.value.length,f.value.length);}catch(e){}}}
  else if(a==='ally-del'){const A=rgcAllyOn();if(!A)return;RGC.menu='';rgcPaint();alReq({op:'alPostDel',aid:A.id,pid:id}).then(()=>toast('The message was deleted.'),err=>toast(alErrText(err)));}
});
/* what the lines in view show of their nations (name, flag, rank, alliance, badge): when another nation renames itself,
   rises a rank or joins an alliance, the drawer draws its lines again (rgcPaint keeps it in RGC.whoSig) */
function rgcWhoSig(){
  const src=rgcTab()==='ally'?rgcAllyLines():rgcCh().list,by=new Map(allNations().map(x=>[x.id,x])),seen=new Set(),out=[];
  for(const m of src){if(m.tm||seen.has(m.a))continue;seen.add(m.a);const x=by.get(m.a);if(!x){out.push(m.a);continue;}
    let rk=0,al='';try{rk=achRankOf(x.n).i;}catch(e){}try{const A=allianceOf(x.id);al=A&&!A.npc?A.id+A.name:'';}catch(e){}
    out.push(m.a+'|'+x.n.name+'|'+rk+'|'+al+'|'+(x.n.flag?hash(JSON.stringify(x.n.flag)):0)+'|'+shopBadge(x.n,1).length);}
  return rgcTab()+'#'+out.join(';');
}
/* the tutorial's Say hi in the region chat */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="tut-chat"]');if(!el)return;
  if(rgcOn()){rgcHome();RGC.tab='region';rgcOpen(true);if(RGC.tab!=='region')rgcSetTab('region');return;}
  toast(S.nation&&dmx(S.nation).rc===0?'Turn the region chat on first: Settings › Chat.':'The region chat needs a connection to the region.');});
/* a mention in the bell opens the chat at its line */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-rc]');if(!el)return;
  const a=/^alliance-([\w-]{1,128})\/([A-Za-z0-9]{20})$/.exec(el.dataset.rc);if(a){setTimeout(()=>rgcAllianceGoto(a[1],a[2]),0);return;}
  const g=/^([a-z]{2,40})\/([A-Za-z0-9]{20})$/.exec(el.dataset.rc);if(!g)return;setTimeout(()=>{if(!rgcOn())return;const r=g[1];
    /* a line of another region's chat than the one being read: home, or (roaming) that region */
    if(!rgsOf(r)&&REG_BY_ID[r]&&r!==(RGC.reg||REG.id)){if(r===REG.id)rgcHome();else if(rgcRoam())rgcPickReg(r);}
    rgcGoto(g[2],rgsOf(r)?r:'region');},0);},true);
NOTIF_SOURCES.push((n,now)=>(CB.mnAll||[]).filter(m=>m.k==='chat'&&typeof m.rc==='string'&&/^[A-Za-z0-9]{20}$/.test(m.rc)&&now-m.t<30*DAY).map(m=>({t:m.t,k:'mention',kl:'Mention',go:S.view||'nation',rc:m.reg+'/'+m.rc,
  txt:`${String(m.nm||'A nation').slice(0,80)} ${m.rp?'answered you':'mentioned you'} in ${m.reg==='amb'?'the ambassadors’ chat':m.reg==='mentors'?'the mentors’ chat':m.reg==='wac'?'the Council chat':m.reg==='fr'?'the French chat':m.reg==='es'?'the Spanish chat':m.reg==='pp'?'the Par Pari chat':m.reg==='world'?'the world chat':'the region chat'}: ${String(m.x||'').slice(0,120)}`})));
NOTIF_SOURCES.push((n,now)=>(CB.mnAll||[]).filter(m=>m.k==='allianceChat'&&typeof m.aid==='string'&&typeof m.rc==='string'&&now-m.t<30*DAY).map(m=>({t:m.t,k:'mention',kl:'Mention',go:S.view||'nation',rc:'alliance-'+m.aid+'/'+m.rc,txt:`${String(m.nm||'A nation').slice(0,80)} mentioned you in the alliance chat: ${String(m.x||'').slice(0,120)}`})));
document.addEventListener('mousedown',e=>{const li=e.target.closest&&e.target.closest('#rgc-mn li,#rgc-amn li,#al-chat-mn li');if(!li)return;e.preventDefault();const ta=document.querySelector('[aria-controls="'+li.parentElement.id+'"]');if(ta)rgcMnPick(ta,Number(li.dataset.k));});
document.addEventListener('focusout',e=>{const ta=e.target;if(ta&&['rgc-x','rgc-ax','al-chat-x'].includes(ta.id))setTimeout(()=>{if(document.activeElement!==ta)rgcMnShow(ta);},0);});
document.addEventListener('input',e=>{const el=e.target;if(!el)return;if(el.id==='rgc-x'||el.id==='al-chat-x')rgcMnShow(el);else if(el.id==='rgc-ax'){const A=rgcAllyOn();if(A)RGC.adraft[A.id]=el.value;rgcMnShow(el);rgcGrow(el);if(RGC.amsg){RGC.amsg='';rgcFoot();}}});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='rgc-aform'){e.preventDefault();rgcAllySend();}});
/* before the drawer's own keys: a category's list, the @ list, leaving an answer, the alliance's Enter, the tabs' arrows */
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t)return;
  if(rgcCatKeys(e))return;
  if(['rgc-x','rgc-ax','al-chat-x'].includes(t.id)&&RGC.mn&&!e.isComposing){const M=RGC.mn,n=M.items.length;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();M.sel=(M.sel+(e.key==='ArrowDown'?1:n-1))%n;rgcMnShow(t);return;}
    if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();rgcMnPick(t,M.sel);return;}
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();RGC.mn=null;const ul=document.getElementById(t.getAttribute('aria-controls'));if(ul){ul.hidden=true;ul.innerHTML='';}t.setAttribute('aria-expanded','false');return;}}
  if(!RGC.open)return;
  if(t.id==='rgc-x'&&e.key==='Escape'&&rgcCh().re){e.preventDefault();e.stopPropagation();rgcCh().re=null;rgcFoot();return;}
  if(t.id==='rgc-ax'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.stopPropagation();rgcAllySend();return;}
  if(t.dataset&&(t.dataset.rgc==='tab'||t.dataset.rgc==='cat')&&t.closest&&t.closest('#rgc-tabs')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();
    const B=[...RGC.dock.querySelectorAll('#rgc-tabs [role="tab"]')],i=B.indexOf(t),L=B.length,b=B[e.key==='Home'?0:e.key==='End'?L-1:(i+(e.key==='ArrowRight'?1:L-1))%L];
    if(b){const id=b.id;b.click();const x=document.getElementById(id);if(x)x.focus({preventScroll:true});}}
},true);
function rgcAllianceGoto(aid,id){const A=rgcAllyAll().find(a=>a.id===aid);if(!A){toast('That alliance channel is no longer available.');return;}AL.cty=A.ty;alChatConnect();RGC.goto=id||'';RGC.tab='ally';if(!RGC.open)rgcOpen(true,true);else rgcPaint();}
/* #chat (a push notification's link) opens the drawer once the game is in the region */
uxHashView=(f=>function(h){if(/^chat\/alliance\/[\w-]{1,128}$/.test(h)){RGC.wantAlliance=h.slice(14);return S.view&&S.view!=='chat'?S.view:'nation';}if(h==='chat'||h==='chat/world'||h==='chat/fr'||h==='chat/es'||h==='chat/pp'||h==='chat/amb'||h==='chat/wac'){RGC.want=h==='chat'?true:h.slice(5);return S.view&&S.view!=='chat'?S.view:'nation';}return f.apply(this,arguments);})(uxHashView);
if(/^#chat\/alliance\/[\w-]{1,128}$/.test(location.hash))RGC.wantAlliance=location.hash.slice(15);else if(location.hash==='#chat')RGC.want=true;else if(location.hash==='#chat/world'||location.hash==='#chat/fr'||location.hash==='#chat/es'||location.hash==='#chat/pp'||location.hash==='#chat/amb'||location.hash==='#chat/wac')RGC.want=location.hash.slice(6);
setInterval(()=>{try{
    if(RGC.wantAlliance&&rgcAllyAll().some(a=>a.id===RGC.wantAlliance)){const aid=RGC.wantAlliance;RGC.wantAlliance='';rgcAllianceGoto(aid,'');}
  if(RGC.want&&rgcOn()){const w=RGC.want,W=rgsOf(w);RGC.want=false;if(W&&rgsOn(W)){RGC.tab=w;rgcLS('edictum.rgc.tab',w);}rgcOpen(true);}
  if(RGC.open&&!document.hidden){if(rgcTab()==='haps'){if(Date.now()-RGC.hapMemo.at>30000)rgcPaint();}else if(rgcWhoSig()!==RGC.whoSig)rgcPaint();else rgcTabsPaint();}
}catch(e){}},5000);
dmxClean=(f=>function(x){const o=f.apply(this,arguments);if(!x||typeof x!=='object')return o;const r=o||{};if(x.rc===0)r.rc=0;if(x.rcn===0)r.rcn=0;if(x.rw===0)r.rw=0;if(x.rf===0||x.rf===1)r.rf=x.rf;if(x.rs===0||x.rs===1)r.rs=x.rs;if(x.pp===0)r.pp=0;if(x.ppn===0||x.ppn===1)r.ppn=x.ppn;return Object.keys(r).length?r:null;})(dmxClean);
/* ── Settings › Chat, and the floating Chat button ──
   Settings › Chat (after Letters) holds where the Chat button sits on this device, and the two switches kept with the
   nation (dmx.rc, dmx.rcn; until 14 November 2026 in Settings › Letters). The button sits beside the bell (the
   default), floats over the page, or both: edictum.rgc.place 'h', 'f' or 'b', in this browser. The floating one
   (RGCF.el, .rgc-fab) lives in <body> outside #app, like the drawer, and is a .rgc-btn, so rgcBadge counts on it too.
   It starts in the bottom-right corner, above the tab bar on a phone. Dragged, it snaps to the nearer side and keeps
   its height (edictum.rgc.fab: s 'l' or 'r', b its bottom edge as a share of the window's height, null for the
   corner; Settings puts it back). rgcFabPlace sets its left and top: above a bar at the foot of the page (unsaved
   changes, the shop's basket, the map's panel on a phone), beside the open drawer on a wider screen. On a phone it
   hides under the open drawer, and while the player types in the page. */
const RGC_PLACES=[['h','Beside the bell'],['f','Floating'],['b','Both']];
const RGC_PLACE_HINT={f:'A round button floats over the page, in the bottom-right corner (above the tab bar on a phone). Drag it to the other side, or up and down: it stays where you leave it.',
  h:'The button sits in the top bar, beside the bell and the search button.',b:'The floating button, and one beside the bell as well.'};
const RGCF={el:null,drag:null,quiet:0,raf:0,snap:0,clear:''};
function rgcPlace(){const v=rgcLS('edictum.rgc.place');return v==='f'||v==='b'?v:'h';}
function rgcFabPos(){let o=null;try{o=JSON.parse(rgcLS('edictum.rgc.fab')||'null');}catch(e){}
  return o&&(o.s==='l'||o.s==='r')?{s:o.s,b:typeof o.b==='number'&&o.b>=0&&o.b<=1?o.b:null}:{s:'r',b:null};}
function rgcFabMoved(){const p=rgcFabPos();return p.s!=='r'||p.b!=null;}
rgcButton=(f=>function(){return rgcPlace()==='f'?'':f.apply(this,arguments);})(rgcButton);
/* made, or taken away, as the chat and the choice allow; rgcBadge calls it before counting */
function rgcFab(){
  const want=rgcOn()&&rgcPlace()!=='h',R=document.documentElement;
  if(!want){if(RGCF.el){RGCF.el.remove();RGCF.el=null;RGCF.drag=null;}R.classList.remove('rgcf-on','rgcf-low','rgcf-lowr');return null;}
  if(!RGCF.el||!RGCF.el.isConnected){
    const b=document.createElement('button');b.type='button';b.className='rgc-btn rgc-fab';b.dataset.rgc='toggle';
    b.setAttribute('aria-controls','rgc-dock');b.setAttribute('aria-expanded',String(RGC.open));b.setAttribute('aria-label',rgcLabel(0));b.title='Region chat (drag to move it)';
    b.innerHTML=RGC_SVG+'<span class="rgc-n" hidden></span>';
    b.addEventListener('pointerdown',rgcFabDown);b.addEventListener('pointermove',rgcFabMove);b.addEventListener('pointerup',rgcFabUp);b.addEventListener('pointercancel',rgcFabUp);
    /* the click that ends a drag opens nothing */
    b.addEventListener('click',e=>{if(Date.now()-RGCF.quiet<450){e.stopPropagation();e.preventDefault();}},true);
    RGCF.el=b;rgcFabPlace();document.body.appendChild(b);
  }
  R.classList.add('rgcf-on');rgcFabPlace();return RGCF.el;
}
rgcBadge=(f=>function(){try{rgcFab();}catch(e){}return f.apply(this,arguments);})(rgcBadge);
/* the lowest the button sits (above the phone's tab bar), and the room it leaves at the top (under the phone's top bar) */
function rgcFabFloor(H){const t=document.querySelector('.tabbar');if(t){const r=t.getBoundingClientRect();if(r.height&&r.bottom>=H-2)return Math.round(H-r.top)+12;}return 22;}
function rgcFabRoof(){const s=navNarrow()&&document.querySelector('.side');if(s){const r=s.getBoundingClientRect();if(r.bottom>0)return Math.round(r.bottom)+10;}return 12;}
const RGCF_AVOID='.save-bar.is-dirty,.shop-bagbar,.sp-selbar';
function rgcFabPlace(){
  const b=RGCF.el;if(!b||RGCF.drag&&RGCF.drag.on)return;
  const p=rgcFabPos(),W=document.documentElement.clientWidth||window.innerWidth||1280,H=window.innerHeight||800,sz=b.offsetWidth||52;
  const lo=rgcFabFloor(H),hi=Math.max(lo,H-rgcFabRoof()-sz);
  /* beside the open drawer (on a phone the drawer covers the page and the button hides) */
  const d=RGC.open&&RGC.dock&&!RGC.dock.hidden?RGC.dock.getBoundingClientRect().width:0;
  const x=p.s==='l'?16:Math.max(16,W-16-sz-(d&&d<W-sz-32?d:0));
  let y=p.b==null?lo:Math.min(hi,Math.max(lo,Math.round(p.b*H)));
  /* a bar at the foot of the page under the button: it stands above it */
  const av=[...document.querySelectorAll(RGCF_AVOID)];if(navNarrow())av.push(...document.querySelectorAll('.map-layout:not(.ml-full):not(.sp-layout)>.map-panel'));
  for(const el of av){const r=el.getBoundingClientRect();
    if(!r.width||!r.height||r.right<=x||r.left>=x+sz||r.bottom<=H-y-sz-8||r.top>=H-y+8)continue;
    const ny=Math.round(H-r.top)+10;if(ny>y&&ny<=hi)y=ny;}
  b.style.left=x+'px';b.style.top=(H-y-sz)+'px';b.dataset.side=p.s;
  /* low on the screen, notices stand clear of it: above it on a phone, beside it on a wide screen (to its left) */
  const R=document.documentElement,low=y<200,c=(y+sz+10)+'px';R.classList.toggle('rgcf-low',low);R.classList.toggle('rgcf-lowr',low&&p.s!=='l');
  if(RGCF.clear!==c){RGCF.clear=c;R.style.setProperty('--rgcf-clear',c);}
}
function rgcFabSoon(){if(RGCF.raf)return;RGCF.raf=requestAnimationFrame(()=>{RGCF.raf=0;try{rgcFab();}catch(e){}});}
window.addEventListener('scroll',()=>{if(RGCF.el)rgcFabSoon();},{passive:true});
window.addEventListener('resize',rgcFabSoon);
render=(f=>function(){const r=f.apply(this,arguments);rgcFabSoon();return r;})(render);
/* dragging: a press that moves more than a few pixels carries the button; let go, it snaps to the nearer side */
function rgcFabDown(e){
  if(e.pointerType==='mouse'&&e.button!==0)return;const b=RGCF.el;if(!b)return;const r=b.getBoundingClientRect();
  RGCF.drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,on:false};
  try{b.setPointerCapture(e.pointerId);}catch(err){}
}
function rgcFabMove(e){
  const g=RGCF.drag,b=RGCF.el;if(!g||!b||g.id!==e.pointerId)return;
  if(!g.on){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;g.on=true;b.classList.remove('snap');b.classList.add('drag');}
  e.preventDefault();
  const W=document.documentElement.clientWidth||window.innerWidth,H=window.innerHeight,sz=b.offsetWidth;
  b.style.left=Math.min(W-sz-4,Math.max(4,e.clientX-g.dx))+'px';b.style.top=Math.min(H-sz-4,Math.max(4,e.clientY-g.dy))+'px';
}
function rgcFabUp(e){
  const g=RGCF.drag,b=RGCF.el;if(!g||g.id!==e.pointerId)return;RGCF.drag=null;
  try{if(b)b.releasePointerCapture(e.pointerId);}catch(err){}
  if(!g.on||!b)return;
  const r=b.getBoundingClientRect(),W=document.documentElement.clientWidth||window.innerWidth,H=window.innerHeight;
  RGCF.quiet=Date.now();b.classList.remove('drag');
  rgcLS('edictum.rgc.fab',JSON.stringify({s:r.left+r.width/2<W/2?'l':'r',b:Math.round(Math.max(0,Math.min(1,(H-r.bottom)/H))*1000)/1000}));
  rgcFabSnap();
}
/* glides to its place: after a drag, and when Settings puts it back */
function rgcFabSnap(){const b=RGCF.el;if(!b)return;b.classList.add('snap');rgcFabPlace();clearTimeout(RGCF.snap);RGCF.snap=setTimeout(()=>{if(RGCF.el)RGCF.el.classList.remove('snap');},300);}
/* on a phone the button keeps out of the way of typing in the page */
const rgcTypes=t=>!!(t&&t.matches&&!(t.closest&&t.closest('#rgc-dock'))&&t.matches('textarea,select,[contenteditable="true"],input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]):not([type="color"]):not([type="file"])'));
document.addEventListener('focusin',e=>document.documentElement.classList.toggle('rgcf-typing',rgcTypes(e.target)));
document.addEventListener('focusout',()=>setTimeout(()=>{if(!rgcTypes(document.activeElement))document.documentElement.classList.remove('rgcf-typing');rgcFabSoon();},0));
/* a bar at the foot of the page comes and goes without a redraw (a change typed in Settings): looked at now and then */
document.addEventListener('input',()=>{if(RGCF.el)rgcFabSoon();},true);
setInterval(()=>{if(RGCF.el&&!document.hidden)rgcFabSoon();},1500);
/* the drawer's focus goes back to the button that opened it */
document.addEventListener('click',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-rgc="toggle"]');if(el)RGC.opener=el;},true);

SG_TABS.splice((i=>i<0?SG_TABS.length-1:i+1)(SG_TABS.findIndex(t=>t[0]==='letters')),0,['chat','Chat']);
sgTabOfId=(f=>function(id){return /^#?(set-chat|rgcs-)/.test(String(id||''))?'chat':f.apply(this,arguments);})(sgTabOfId);
sgTabSub=(f=>function(k,n){if(k!=='chat')return f.apply(this,arguments);const x=dmx(n);if(x.rc===0)return 'The chat is off';
  return `${{f:'Floating button',h:'Button beside the bell',b:'Two buttons'}[rgcPlace()]} · mentions ${x.rcn===0?'off':'on'}`;})(sgTabSub);
function rgcSetPane(n){
  const x=dmx(n),off=x.rc===0,pl=rgcPlace();
  return `${sgHead('chat','Applies at once','The region chat, where the nations of your region talk to each other from any page of the game, and the world chat, where every region does.')}
  <section class="sg-card" id="set-chat-btn"><h3 class="sg-ch">Chat button</h3>
    <div class="cz-disp"><div class="cz-drow"><span class="cz-dl" id="set-l-chat">Where it sits</span><div class="seg" role="group" aria-labelledby="set-l-chat">${RGC_PLACES.map(([v,l])=>`<button type="button" class="seg-b${pl===v?' on':''}" id="rgcs-p-${v}" data-rgc="place" data-v="${v}" aria-pressed="${pl===v}"${off?' disabled':''}>${l}</button>`).join('')}</div></div></div>
    <p class="hint">${off?'The chat is off, so there is no button. Turn it on below.':RGC_PLACE_HINT[pl]} This is kept on this device.</p>
    ${pl!=='h'&&!off?`<p><button type="button" class="btn ghost small" id="rgcs-home" data-rgc="fab-home"${rgcFabMoved()?'':' disabled'}>Put it back in the corner</button></p>`:''}</section>
  <section class="sg-card" id="set-chat-on"><h3 class="sg-ch">Region chat</h3>
    <label class="tog"><input type="checkbox" data-rgc="set-on"${off?'':' checked'}> Show the region chat</label>
    <label class="tog"><input type="checkbox" data-rgc="set-named"${x.rcn===0?'':' checked'}${off?' disabled':''}> Tell me when a line in the chat mentions ${esc(n.name)}</label>
    <p class="hint">Every nation of your region can read the chat. Blocking a nation, from a line’s menu or in Messages, hides its lines as well as its letters: <button type="button" class="linkish small" data-act="sg-tab" data-v="letters">Blocked nations</button></p></section>
  <section class="sg-card" id="set-chat-world"><h3 class="sg-ch">World chat</h3>
    <label class="tog"><input type="checkbox" data-rgc="set-world"${x.rw===0?'':' checked'}${off?' disabled':''}> Show the World tab, where the nations of every region talk</label>
    <p class="hint">The World tab counts its new lines. The Chat button counts only those that mention ${esc(n.name)} or answer it.</p></section>
  <section class="sg-card" id="set-chat-fr"><h3 class="sg-ch">French chat</h3>
    <label class="tog"><input type="checkbox" data-rgc="set-fr"${rgfWant(n)?' checked':''}${off?' disabled':''}> Show the Français tab, where the nations that play in French talk, from every region</label>
    <p class="hint"><span>${x.rf===0||x.rf===1?'You chose this here, so it stays as it is whatever the language.':uiLang()==='fr'?'It is on because the game is in French (Settings › Display › Language).':'It shows by itself when the game is in French (Settings › Display › Language).'}</span> <span>Like the World tab, it counts its new lines; the Chat button counts only those that mention ${esc(n.name)} or answer it.</span></p></section>
  <section class="sg-card" id="set-chat-es"><h3 class="sg-ch">Spanish chat</h3>
    <label class="tog"><input type="checkbox" data-rgc="set-es"${rgeWant(n)?' checked':''}${off?' disabled':''}> Show the Español tab, where the nations that play in Spanish talk, from every region</label>
    <p class="hint"><span>${x.rs===0||x.rs===1?'You chose this here, so it stays as it is whatever the language.':uiLang()==='es'?'It is on because the game is in Spanish (Settings › Display › Language).':'It shows by itself when the game is in Spanish (Settings › Display › Language).'}</span> <span>Like the World tab, it counts its new lines; the Chat button counts only those that mention ${esc(n.name)} or answer it.</span></p></section>
  <section class="sg-card" id="set-chat-pp"><h3 class="sg-ch">Par Pari chat</h3>
    <label class="tog"><input type="checkbox" data-rgc="set-pp"${x.pp===0?'':' checked'}${off?' disabled':''}> Show the Par Pari tab, where every ranked match of every region lands and players talk about them</label>
    <p class="hint">It is in the World list. Its tab and the Chat button count only the lines that mention ${esc(n.name)} or answer it.</p></section>`;
}
settingsView=(f=>function(){const h=f.apply(this,arguments),i=h.indexOf('<div class="sg-pane" id="sg-p-display"');if(i<0||!S.nation)return h;
  return h.slice(0,i)+`<div class="sg-pane" id="sg-p-chat" data-sg="chat" role="tabpanel" aria-labelledby="sg-tab-chat">${rgcSetPane(S.nation)}</div>`+h.slice(i);})(settingsView);
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-rgc="place"],[data-rgc="fab-home"]');if(!el||el.disabled)return;
  if(el.dataset.rgc==='place'){const v=el.dataset.v;if(!RGC_PLACES.some(p=>p[0]===v)||v===rgcPlace())return;rgcLS('edictum.rgc.place',v);rgcFab();render();rgcBadge();
    const b=document.getElementById('rgcs-p-'+v);if(b)b.focus({preventScroll:true});}
  else{try{localStorage.removeItem('edictum.rgc.fab');}catch(err){}rgcFabSnap();render();const b=document.getElementById('rgcs-p-'+rgcPlace());if(b)b.focus({preventScroll:true});toast('The chat button is back in the corner.');}
});
UX_SETTINGS.push({v:'focus:set-chat-on',l:'Region chat',g:'Settings',words:'chat region talk live messages mention block hide turn off',view:'settings',target:'#set-chat-on'},
  {v:'focus:set-chat-world',l:'World chat',g:'Settings',words:'chat world global every region all regions talk tab turn off',view:'settings',target:'#set-chat-world'},
  {v:'focus:set-chat-fr',l:'French chat',g:'Settings',words:'chat french français francais francophone langue language tab turn on off',view:'settings',target:'#set-chat-fr'},
  {v:'focus:set-chat-es',l:'Spanish chat',g:'Settings',words:'chat spanish español espanol hispano idioma language tab turn on off',view:'settings',target:'#set-chat-es'},
  {v:'focus:set-chat-pp',l:'Par Pari chat',g:'Settings',words:'chat par pari ranked match results head to head seals tab turn on off',view:'settings',target:'#set-chat-pp'},
  {v:'focus:set-chat-btn',l:'Chat button',g:'Settings',words:'chat button floating float bubble move drag corner bell top bar where place',view:'settings',target:'#set-chat-btn'});

/* ── the tutorial's designs (Version 27), each drawn where its kind is drawn: the frame (czFrameArt), the Signpost
   (czCharge), the Temple stamp (ppStampBody) and the Ermine pattern (czPatSVG) have cases of their own; the rest are
   colours, here and in the style sheet ── */
Object.assign(CZ_FR,{'f-charter':[18,18,264,34]});
Object.assign(PP_TINT,{'pt-chart':['#eee4c9','#9a8455'],'pt-primrose':['#f8f1d0','#c6ad50']});
Object.assign(PP_INK,{'pi-envoy':'#2b3576','pi-irongall':'#3a3550'});

/* ── the chat, pictures (admins) ──
   An admin adds a picture to a line, in the drawer or as the Edictum team on the admin portal's Region chats page: the
   picture button beside Send, a picture pasted into the writing box, or one dropped on it. The game draws it anew on a
   canvas (so nothing of a camera's metadata goes with it): a copy of at most RGC_PIC_SIDE pixels a side and RGC_PIC_MAX
   bytes (a GIF small enough goes as it is, so it still moves) and a small one, RGC_TH_W × RGC_TH_H at most, which the line
   shows. The server checks both (functions/regionchat.js, rcPicIn) and keeps the picture beside the line,
   rcimg/<region>/chat/<line>, which a reader fetches only on opening it: a click on the small copy shows it over the page,
   fitted to the window, and a click on it shows it at its own size. The words are optional with a picture. */
const RGC_PIC_SIDE=1920,RGC_PIC_MAX=690*1024,RGC_TH_W=440,RGC_TH_H=360,RGC_TH_MAX=46*1024,RGC_PIC_IN=30*1024*1024,RGC_PIC_ACCEPT='image/png,image/jpeg,image/webp,image/gif';
const RGC_PIC_SVG='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="10" r="1.7" fill="currentColor"/><path d="m4.5 17.5 5-5 3.4 3.4 2.6-2.6 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
const RGC_X_SVG='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
function rgcPicCan(){return !!S.isOwner&&!PV&&!OBS&&!!S.db;}
/* the small copy a line carries, as the server wrote it: im {s, w, h, fw, fh, k} */
function rgcImOf(v){
  if(!v||typeof v!=='object'||typeof v.s!=='string'||!/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]/.test(v.s))return null;
  const n=(x,M)=>Number.isInteger(x)&&x>0&&x<=M?x:0,w=n(v.w,1000),h=n(v.h,1000);if(!w||!h)return null;
  return {s:v.s,w,h,fw:n(v.fw,8192)||w,fh:n(v.fh,8192)||h,k:['jpeg','png','webp','gif'].includes(v.k)?v.k:''};
}
const rgcPicFit=(w,h,W,H)=>{const s=Math.min(1,W/w,H/h);return [Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))];};
/* the small copy in a line: a button that opens the picture (attrs), or, for a line on its way, the copy alone */
function rgcPicHTML(im,attrs,nm,small){
  const [w,h]=rgcPicFit(im.w,im.h,small?180:240,small?140:200),g=im.k==='gif'?'<span class="rgc-gif" aria-hidden="true">GIF</span>':'';
  const img=`<img src="${esc(im.s)}" width="${w}" height="${h}" alt="" decoding="async">`;
  return attrs?`<button type="button" class="rgc-pic" ${attrs} aria-label="Open the picture${nm?' from '+esc(nm):''}" title="Open the picture">${img}${g}</button>`:`<span class="rgc-pic">${img}${g}</span>`;
}
/* the words of a line, and its picture under them */
/* quick commands (2026-11-18, the owner picked idea 34): /stock, /rank and /nation <name> post a small card instead of
   words. The writer's game fills it (functions/regionchat.js, rcCardIn, keeps only its fields; a nation card's nation must
   be in the region, any region in the world chat, and goes under its saved name). /help, or an unknown command, says what
   there is and sends nothing. A game from before shows the command as words. */
const RGC_CMDS=[['/stock','your stockpile and what it gains a day'],['/rank','your rank and achievements'],['/nation <name>','a card of a nation in your region']];
const rgcCmdHelp=()=>'Quick commands: '+RGC_CMDS.map(([c,d])=>`${c} (${d})`).join(', ')+'.';
function rgcCardOf(c){
  if(!c||typeof c!=='object'||Array.isArray(c))return null;
  const n=v=>Number.isFinite(Number(v))?Number(v):0,i=v=>Number.isInteger(v)&&v>=0?v:0;
  if(c.k==='stock'&&Array.isArray(c.v)&&Array.isArray(c.r)&&c.v.length===5&&c.r.length===5)return {k:'stock',v:c.v.map(n),r:c.r.map(n)};
  if(c.k==='rank')return {k:'rank',i:i(c.i),p:i(c.p),n:i(c.n),rkn:i(c.rkn)};
  if(c.k==='border'&&typeof c.id==='string'&&/^[a-z0-9]{12}$/.test(c.id))return {k:'border',id:c.id};
  if(c.k==='nation'&&typeof c.id==='string'&&c.id)return {k:'nation',id:c.id.slice(0,128),nm:String(c.nm||'A nation').slice(0,80),pop:n(c.pop),ci:i(c.ci),hx:i(c.hx),i:i(c.i),rkn:i(c.rkn),al:typeof c.al==='string'?c.al.slice(0,40):''};
  return null;
}
function rgcAllyName(id){try{for(const a of AL.docs.values())if(a&&a.mem&&a.mem[id])return String(a.name||'').slice(0,40);}catch(e){}return '';}
function rgcNationCard(x){
  const T=territory(),k=T.byId?T.byId[x.id]:undefined;let hx=0;if(k!==undefined)for(let c=0;c<T.owner.length;c++)if(T.owner[c]===k)hx++;
  let r=0;try{r=Math.max(0,achRankOf(x.n).i|0);}catch(e){}
  return {k:'nation',id:x.me?S.uid:x.id,pop:Math.round((popNow(x.n)||0)*10)/10,ci:cityList(x.n).length,hx,i:r,rkn:RK_MARK_VER,al:rgcAllyName(x.me?S.uid:x.id)};
}
/* the command in the words, as a card to send, an error to show, or null for ordinary words */
function rgcCmd(x){
  const m=/^\/(\w+)(?:\s+(.*))?$/.exec(x);if(!m)return null;
  const c=m[1].toLowerCase(),arg=(m[2]||'').trim(),n=S.nation;
  if(c==='help'||c==='commands')return {err:rgcCmdHelp()};
  if(!RGC_CMDS.some(([k])=>k.split(' ')[0]==='/'+c))return /^\/[a-z]+$/i.test(x)?{err:`There is no command /${c}. ${rgcCmdHelp()}`}:null;
  if(!n)return {err:'Found a nation first.'};
  if(c==='stock'){const st=stockNow(n),rt=stockRates(n);return {cd:{k:'stock',v:RES.map(r=>Math.round((st[r]||0)*10)/10),r:RES.map(r=>Math.round((rt[r]||0)*10)/10)}};}
  if(c==='rank'){let p=0;try{p=achPoints(n);}catch(e){}return {cd:{k:'rank',i:rgwRank(),p,n:achEarnedIds(n).length,rkn:RK_MARK_VER}};}
  if(!arg)return {err:'Name a nation: /nation <name>.'};
  const low=arg.toLowerCase().replace(/^@/,''),all=allNations().filter(x=>!x.npc&&x.n&&x.n.name);
  let hit=all.filter(x=>x.n.name.toLowerCase()===low);if(!hit.length)hit=all.filter(x=>x.n.name.toLowerCase().startsWith(low));
  if(!hit.length)return {err:`No nation called “${arg}” in your region.`};
  if(hit.length>1)return {err:`More than one nation starts with “${arg}”: ${hit.slice(0,4).map(x=>x.n.name).join(', ')}.`};
  return {cd:rgcNationCard(hit[0])};
}
function rgcCardHTML(c,m,nm){
  const rows=a=>`<dl class="rgc-cd-g">${a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  if(c.k==='stock')return `<div class="rgc-cd"><p class="rgc-cd-t">Stockpile of ${esc(nm)}</p>${rows(RES.map((r,j)=>[`${resIco(r)}${esc(RES_INFO[r][0])}`,`${fmt0(c.v[j])}<small>${c.r[j]>=0?'+':''}${fmtAmt(c.r[j])} a day</small>`]))}</div>`;
  if(c.k==='border')return bdCardHTML(c);
  if(c.k==='rank'){const R=ACH_RANKS[rkMarkIdx(c.i,c.rkn)];return `<div class="rgc-cd"><p class="rgc-cd-t">Rank of ${esc(nm)}</p><p class="rgc-cd-big">${esc(R[1])}</p>${rows([['Points',fmt0(c.p)],['Achievements',fmt0(c.n)]])}</div>`;}
  const x=allNations().find(o=>o.id===c.id||(o.me&&c.id===S.uid)),R=ACH_RANKS[rkMarkIdx(c.i,c.rkn)];
  const name=x&&!x.me?`<button type="button" class="linkish" data-act="visit" data-id="${esc(c.id)}">${esc(c.nm)}</button>`:esc(c.nm);
  return `<div class="rgc-cd"><p class="rgc-cd-t">Nation card</p><p class="rgc-cd-big">${x?`<span class="mflag sm">${flagSVG(x.n.flag,'Flag of '+c.nm)}</span>`:''}${name}${chatDelegateBadge(c.id)}${rolePillOf(c.id)}</p>${rows([['People',esc(fmtPop(c.pop))],['Cities',fmt0(c.ci)],['Land',fmt0(c.hx)+' hexes'],['Rank',esc(R[1])],...(c.al?[['Alliance',esc(c.al)]]:[])])}</div>`;
}
function rgcBody(m,nm){
  if(m.hd)return `<p class="rgc-x rgc-held">${m.hd.by===myId()?'You held this line for a moderator. Nobody reads it until a moderator puts it back or deletes it.':'This line is held for a moderator to read.'}</p>`;
  if(m.cd)return rgcCardHTML(m.cd,m,nm);
  const p=`<p class="rgc-x">${scrChatWith(m.tm?'':m.a,()=>rgcText(m.x,m.mn))}</p>`;if(!m.im)return p;
  return `<div class="rgc-xc">${m.x?p:''}${rgcPicHTML(m.im,`data-pic="open" data-box="rgc" data-id="${esc(m.id)}"`,nm)}</div>`;
}
const rgcPicBox=pre=>pre==='rgc'?RGC:pre==='acx'?ACX:null;
const rgcPicOut=P=>({th:P.th,w:P.w,h:P.h,d:P.d,fw:P.fw,fh:P.fh});
function rgcPicPicker(pre){
  return `<button type="button" class="rgc-hb rgc-picb" data-pic="pick" data-box="${pre}" aria-label="Add a picture" title="Add a picture (PNG, JPEG, WebP or GIF; or paste one)">${RGC_PIC_SVG}</button><input type="file" class="rgc-file" id="${pre}-file" data-box="${pre}" accept="${RGC_PIC_ACCEPT}" tabindex="-1" aria-hidden="true" hidden>`;
}
/* the bar above the writing box: the picture being prepared, the picture to go, or why it cannot */
function rgcPicBarHTML(box,pre){
  const P=box.pic,no=`<button type="button" class="rgc-hb" data-pic="no" data-box="${pre}" aria-label="Remove the picture" title="Remove the picture">${RGC_X_SVG}</button>`;
  if(P&&P.busy)return '<span class="rgc-pbt" role="status">Preparing the picture…</span>';
  if(P){const [w,h]=rgcPicFit(P.w,P.h,64,48);return `<img class="rgc-pbi" src="${esc(P.th)}" width="${w}" height="${h}" alt=""><span class="rgc-pbt"><b>Picture added</b><span class="rgc-pbs">${P.fw} × ${P.fh}, ${P.kb} KB${P.gif?', a moving GIF':''}. Words are optional.</span></span>${no}`;}
  if(box.picErr)return `<span class="rgc-pbt err" role="alert">${esc(box.picErr)}</span>${no}`;
  return '';
}
function rgcPicBarPaint(el,box,pre){
  if(!el)return;const P=box.pic,sig=(P?P.busy?'busy':P.th.length+':'+P.kb:'')+'|'+(box.picErr||'');
  if(el.dataset.sig===sig)return;el.dataset.sig=sig;const h=rgcPicBarHTML(box,pre);el.innerHTML=h;el.hidden=!h;
}
function rgcPicRepaint(pre){if(pre==='rgc')rgcFoot();else rgcPicBarPaint(document.getElementById('acx-picbar'),ACX,'acx');}
/* making the two copies */
const rgcBlob=(c,type,q)=>new Promise(ok=>{try{c.toBlob(b=>ok(b),type,q);}catch(e){ok(null);}});
const rgcDataURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(r.error);r.readAsDataURL(b);});
function rgcCanvas(src,w,h,opaque){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  if(opaque){g.fillStyle='#fff';g.fillRect(0,0,w,h);}g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);return c;
}
async function rgcDecode(file){
  if(typeof createImageBitmap==='function')try{const b=await createImageBitmap(file);return {src:b,w:b.width,h:b.height,done:()=>{try{b.close();}catch(e){}}};}catch(e){}
  const u=URL.createObjectURL(file),im=new Image();
  try{im.src=u;await im.decode();}catch(e){URL.revokeObjectURL(u);throw Object.assign(new Error('That file could not be read as a picture.'),{rgc:true});}
  return {src:im,w:im.naturalWidth,h:im.naturalHeight,done:()=>URL.revokeObjectURL(u)};
}
/* fitted in bw × bh, as WebP (JPEG where the browser cannot write WebP), at most max bytes: less quality, then smaller */
async function rgcEncode(src,W,H,bw,bh,max,q){
  let s=Math.min(1,bw/W,bh/H),jpeg=false;
  for(let k=0;k<10;k++){
    const w=Math.max(1,Math.round(W*s)),h=Math.max(1,Math.round(H*s));let c=null;
    for(const qq of [q,q-.1,q-.2,q-.3]){
      let b=null;
      if(!jpeg){c=c||rgcCanvas(src,w,h,false);b=await rgcBlob(c,'image/webp',qq);if(!b||b.type!=='image/webp'){jpeg=true;b=null;c=null;}}
      if(jpeg){c=c||rgcCanvas(src,w,h,true);b=await rgcBlob(c,'image/jpeg',qq);}
      if(b&&b.size<=max&&/^image\/(webp|jpeg)$/.test(b.type))return {b,w,h};
    }
    s*=.75;
  }
  throw Object.assign(new Error('That picture could not be made small enough to post.'),{rgc:true});
}
async function rgcPicMake(file){
  if(!file||!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw Object.assign(new Error('Choose a picture: a PNG, JPEG, WebP or GIF file.'),{rgc:true});
  if(file.size>RGC_PIC_IN)throw Object.assign(new Error('That picture is too large: choose one under 30 MB.'),{rgc:true});
  const D=await rgcDecode(file);
  try{
    if(!D.w||!D.h)throw Object.assign(new Error('That file could not be read as a picture.'),{rgc:true});
    const keep=file.type==='image/gif'&&file.size<=RGC_PIC_MAX&&D.w<=4096&&D.h<=4096;
    const full=keep?{b:file,w:D.w,h:D.h}:await rgcEncode(D.src,D.w,D.h,RGC_PIC_SIDE,RGC_PIC_SIDE,RGC_PIC_MAX,.88);
    const th=await rgcEncode(D.src,D.w,D.h,RGC_TH_W,RGC_TH_H,RGC_TH_MAX,.8);
    return {th:await rgcDataURL(th.b),w:th.w,h:th.h,d:await rgcDataURL(full.b),fw:full.w,fh:full.h,gif:keep,kb:Math.max(1,Math.round(full.b.size/1024))};
  }finally{D.done();}
}
async function rgcPicTake(file,pre){
  const box=rgcPicBox(pre);if(!box||!rgcPicCan()||!file)return;
  const tk={busy:true};box.pic=tk;box.picErr='';rgcPicRepaint(pre);
  let out=null,err='';
  try{out=await rgcPicMake(file);}catch(e){err=e&&e.rgc?e.message:'That picture could not be read. Try another one.';}
  if(box.pic!==tk)return;
  box.pic=out;box.picErr=err;
  if(out&&/still being prepared/.test(box.msg||'')){box.msg='';if(pre==='acx'&&S.view==='admin-chat'){render();return;}}
  rgcPicRepaint(pre);
}
/* the picture over the page: the small copy at once, the picture itself once fetched */
async function rgcPicOpen(reg,m,from){
  if(!m||!m.im||!reg||!S.db)return;
  let d=document.getElementById('rgc-lb');if(d){try{d.close();}catch(e){}d.remove();}
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  const im=m.im,nm=m.tm?'Edictum team':rgcName(m),when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`;
  d.id='rgc-lb';d.className='rgc-lb';d.setAttribute('aria-labelledby','rgc-lb-h');
  d.innerHTML=`<div class="rgc-lbh"><p class="rgc-lbt" id="rgc-lb-h"><b>${esc(nm)}</b> <time datetime="${new Date(m.t).toISOString()}">${esc(when)}</time></p><button type="button" class="rgc-hb" data-pic="close" aria-label="Close the picture" title="Close (Esc)">${RGC_X_SVG}</button></div>
    <div class="rgc-lbi"><img id="rgc-lb-img" src="${esc(im.s)}" width="${im.fw}" height="${im.fh}" style="--fw:${im.fw}px;--ar:${(im.fw/im.fh).toFixed(5)}" alt="${esc(m.x||'A picture from '+nm)}"></div>
    ${m.x?`<p class="rgc-lbx">${esc(m.x)}</p>`:''}<p class="rgc-lbs" id="rgc-lb-s" role="status">Loading the picture…</p>`;
  document.body.appendChild(d);
  d.addEventListener('close',()=>{d.remove();if(from&&from.isConnected)try{from.focus({preventScroll:true});}catch(e){}},{once:true});
  d.addEventListener('click',ev=>{const t=ev.target;if(t===d||t.classList&&t.classList.contains('rgc-lbi'))d.close();else if(t.id==='rgc-lb-img'&&d.classList.contains('full'))d.classList.toggle('zoom');});
  d.showModal();try{d.querySelector('[data-pic="close"]').focus({preventScroll:true});}catch(e){}
  const st=()=>d.querySelector('#rgc-lb-s');
  try{
    const s=await S.db.doc('rcimg/'+reg+'/chat/'+m.id).get(),v=s&&s.exists?s.data()||{}:null;
    const src=v&&typeof v.d==='string'&&/^data:image\/(webp|jpeg|png|gif);base64,/.test(v.d)?v.d:'';
    if(!d.isConnected)return;
    if(!src){const p=st();if(p)p.textContent=v?'This picture cannot be shown.':'This picture is no longer kept.';return;}
    const img=d.querySelector('#rgc-lb-img');img.src=src;try{await img.decode();}catch(e){}
    d.classList.add('full');const p=st();if(p)p.textContent='';
  }catch(e){const p=st();if(p&&d.isConnected)p.textContent='The picture could not be fetched. Check the connection and try again.';}
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-pic]');if(!el)return;
  const a=el.dataset.pic,pre=el.dataset.box||'',box=rgcPicBox(pre);
  if(a==='close'){const d=el.closest('dialog');if(d)d.close();return;}
  if(!box)return;
  if(a==='open'){const m=(pre==='rgc'?rgcCh().list:box.list||[]).find(x=>x.id===el.dataset.id);if(m)rgcPicOpen(pre==='acx'?ACX.reg:rgcRegOf(m),m,el);}
  else if(a==='pick'){const f=document.getElementById(pre+'-file');if(f){f.value='';f.click();}}
  else if(a==='no'){box.pic=null;box.picErr='';rgcPicRepaint(pre);const t=document.getElementById(pre+'-x');if(t)t.focus({preventScroll:true});}
});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('rgc-file'))return;const f=t.files&&t.files[0];if(f)rgcPicTake(f,t.dataset.box);});
/* a picture pasted into the writing box, or dropped on the drawer or the team's form */
const rgcPicFile=dt=>{if(!dt)return null;for(const f of dt.files||[])if(/^image\//.test(f.type))return f;for(const it of dt.items||[])if(it.kind==='file'&&/^image\//.test(it.type)){const f=it.getAsFile();if(f)return f;}return null;};
document.addEventListener('paste',e=>{const t=e.target;if(!t||(t.id!=='rgc-x'&&t.id!=='acx-x')||!rgcPicCan())return;const f=rgcPicFile(e.clipboardData);if(!f)return;e.preventDefault();rgcPicTake(f,t.id==='rgc-x'?'rgc':'acx');});
const rgcDropAt=t=>!rgcPicCan()||!t||!t.closest?'':t.closest('#rgc-dock')&&document.getElementById('rgc-file')?'rgc':t.closest('#acx-f')?'acx':'';
document.addEventListener('dragover',e=>{if(rgcDropAt(e.target)&&e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
document.addEventListener('drop',e=>{const pre=rgcDropAt(e.target);if(!pre)return;const f=rgcPicFile(e.dataTransfer);if(!f)return;e.preventDefault();rgcPicTake(f,pre);});

/* ── Admin portal: Region chats ──
   Every region's chat for the admins (functions/regionchat.js): the regions, busiest first, with their newest line; the
   chosen region's chat as it happens (its newest ACX_SHOW lines); a box to write in it as the Edictum team (rcPost
   team, signed "Edictum team", needing no nation there); and on each line Remove, Silence… and Inspect. A silence
   (rcMute) holds in every region's chat for an hour, a day, a week, 30 days or until lifted, with a reason the player
   sees, and may take the player's lines of the last 24 hours in that region with it. Under the chat, the players
   silenced now (rcMute/, which admins read), each with Lift (rcUnmute). Everything here goes in the audit log.
   The chat and the region list are drawn in place as lines come in (acxPaint), so the team's draft and the silence form
   are never drawn over while being typed in. */
const ACX_WORLD={id:'world',name:'World chat',the:'the world chat',chip:'Every region'};
/* the French chat (RC_FR): staff read it here whatever their language, as they read the world chat */
const ACX_FR={id:'fr',name:'French chat',the:'the French chat',chip:'In French'};
/* the Spanish chat (RC_ES), the same */
const ACX_ES={id:'es',name:'Spanish chat',the:'the Spanish chat',chip:'In Spanish'};
/* the Par Pari chat (RC_PP): every player's, with the server's match results */
const ACX_PP={id:'pp',name:'Par Pari chat',the:'the Par Pari chat',chip:'Ranked matches'};
/* the ambassadors' chat (RC_AMB): the Edictum Ambassadors and staff alone */
const ACX_AMB={id:'amb',name:'Ambassadors’ chat',the:'the ambassadors’ chat',chip:'Ambassadors and staff'};
/* the Council chat (RC_WAC): the seats of the World Assembly Council and staff */
const ACX_WAC={id:'wac',name:'Council chat',the:'the Council chat',chip:'Council seats and staff'};
const ACX_SHARED=[ACX_WORLD,ACX_FR,ACX_ES,ACX_PP,ACX_AMB,ACX_WAC],acxShared=id=>ACX_SHARED.find(R=>R.id===id)||null;
/* the shared chats this reader may open: an ambassador reads the portal's chats too (18 Dec 2026), all but the Council's,
   which is its seats' and staff's (firestore.rules, rchat). An ambassador reads here and lifts only their own silences */
const acxRooms=()=>portalRole()==='amb'?ACX_SHARED.filter(R=>R.id!=='wac'):ACX_SHARED;
const acxRead=()=>portalRole()==='amb';
const ACX_SHOW=100,ACX_HOURS=[[1,'1 hour'],[24,'24 hours'],[168,'7 days'],[720,'30 days'],[0,'Until lifted']];
/* kept: each chat's lines as this visit last read them, shown at once when it is chosen again, until the live ones come */
const ACX={reg:'',kept:{},last:null,lbusy:false,lerr:'',lseq:0,list:[],ready:false,unsub:null,lsReg:'',err:'',x:'',busy:false,msg:'',mute:null,ask:null,mutes:null,mbusy:false,merr:'',pic:null,picErr:'',
  cx:'',cask:false,cbusy:false,cmsg:''};
ADM_ICONS['admin-chat']=NAV_SVG('<path d="M4.5 5.8A2.3 2.3 0 0 1 6.8 3.5h10.4a2.3 2.3 0 0 1 2.3 2.3v7.4a2.3 2.3 0 0 1-2.3 2.3h-6.6l-4 3.4c-.5.4-1.1 0-1.1-.5v-2.9a2.3 2.3 0 0 1-1-1.9Z"/><path d="M8.3 8.4h7.4M8.3 11.4h4.6"/>');
const rgcHours=h=>h===1?'an hour':h===24?'24 hours':h===168?'7 days':h===720?'30 days':h+' hours';
function acxLine(d){const v=d.data()||{};return {hd:!!(v.hd&&typeof v.hd==='object'),id:d.id,a:String(v.a||''),nm:String(v.nm||'A nation').slice(0,80),rg:typeof v.rg==='string'?v.rg:'',x:String(v.x||'').slice(0,RGC_TEXT),t:Number(v.t)||0,st:v.st==='admin'||v.st==='mod'?v.st:'',tm:v.tm===true,wn:typeof v.wn==='string'?v.wn.slice(0,80):'',sys:v.sys==='found'?'found':v.sys==='all'&&v.tm===true?'all':v.sys==='wac'&&v.tm===true?'wac':v.sys==='ct'&&v.tm===true?'ct':v.sys==='mile'&&v.tm===true?'mile':v.sys==='pp'&&v.tm===true?'pp':v.sys==='rt'?'rt':'',im:rgcImOf(v.im)};}
/* the newest line of every region: one small query a region, when the page opens and on Refresh */
async function acxRegsLoad(){
  if(!S.db)return;const n=++ACX.lseq;ACX.lbusy=true;ACX.lerr='';
  let last=null,err='';
  try{const per=await Promise.all(acxRooms().concat(REGIONS).map(R=>S.db.collection('rchat/'+R.id+'/chat').orderBy('t','desc').limit(1).get().then(qs=>[R.id,qs.docs[0]?acxLine(qs.docs[0]):null])));last=Object.fromEntries(per);}
  catch(e){err='The region chats could not be fetched. Try again in a moment.';}
  if(n!==ACX.lseq)return;
  if(last&&ACX.lsReg&&ACX.ready)last[ACX.lsReg]=ACX.list.length?ACX.list[ACX.list.length-1]:null;
  ACX.last=last;ACX.lerr=err;ACX.lbusy=false;if(S.view==='admin-chat')render();
}
async function acxMutesLoad(){
  if(!S.db)return;ACX.mbusy=true;ACX.merr='';
  /* an ambassador reads the ambassadors' silences alone (firestore.rules): who silenced whom is a moderator's to read */
  try{let q=S.db.collection('rcMute');if(portalRole()==='amb')q=q.where('amb','==',true);
    const qs=await q.where('until','>',Date.now()).orderBy('until').limit(200).get();
    ACX.mutes=qs.docs.map(d=>{const v=d.data()||{};return {uid:d.id,until:Number(v.until)||0,perm:v.perm===true,why:String(v.why||'').slice(0,200),nm:String(v.nm||'').slice(0,80),reg:String(v.reg||''),t:Number(v.t)||0,amb:v.amb===true,by:String(v.by||'')};});}
  catch(e){ACX.merr='The silenced players could not be fetched. Try again in a moment.';}
  ACX.mbusy=false;if(S.view==='admin-chat')render();
}
/* the chosen region's chat, live while the page is open */
function acxListen(){
  const reg=S.view==='admin-chat'&&portalOk('admin-chat')&&S.db?ACX.reg:'';
  if(ACX.lsReg===reg)return;
  if(ACX.unsub)try{ACX.unsub();}catch(e){}
  Object.assign(ACX,{unsub:null,lsReg:reg,list:ACX.kept[reg]||[],ready:false,err:''});
  if(!reg)return;
  try{ACX.unsub=S.db.collection('rchat/'+reg+'/chat').orderBy('t','desc').limit(ACX_SHOW).as('portal.regionchat').onSnapshot(qs=>{
      if(ACX.lsReg!==reg)return;
      ACX.kept[reg]=ACX.list=qs.docs.map(acxLine).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));ACX.ready=true;ACX.err='';
      if(ACX.last)ACX.last[reg]=ACX.list.length?ACX.list[ACX.list.length-1]:null;
      acxPaint();
    },()=>{if(ACX.lsReg!==reg)return;ACX.unsub=null;ACX.err='This chat could not be read just now. Choose the region again to retry.';acxPaint();});}
  catch(e){ACX.err='This chat could not be read just now.';}
}
function acxRegsHTML(){
  const L=ACX.last,regs=regionsByAvail().map((R,i)=>[R,i]).sort((a,b)=>(L&&L[b[0].id]?L[b[0].id].t:0)-(L&&L[a[0].id]?L[a[0].id].t:0)||a[1]-b[1]).map(x=>x[0]);
  return acxRooms().concat(regs).map(R=>{const l=L&&L[R.id],on=ACX.reg===R.id,md=ACX_SHARED.includes(R)?'world':regMode(R.id);
    return `<li><button type="button" class="acx-reg${on?' on':''}" data-act="acx-reg" data-v="${R.id}"${on?' aria-current="true"':''}><span class="acx-rn">${esc(R.name)}${md!=='enabled'?` <span class="chip">${md==='world'?R.chip:md==='coming_soon'?'Coming soon':'Maintenance'}</span>`:''}</span>${l?`<span class="acx-rt">${esc(rel(l.t))}</span>`:''}<span class="acx-rl">${!L?'…':l?`<b>${esc(l.nm)}</b>: ${l.im?'📷 ':''}${esc((l.x||(l.im?'A picture':'')).slice(0,70))}`:'No lines yet'}</span></button></li>`;}).join('');
}
function acxLogHTML(){
  if(!ACX.reg)return '<li class="hint acx-none">Choose a region to read its chat.</li>';
  if(ACX.err)return `<li class="err acx-none">${esc(ACX.err)}</li>`;
  if(!ACX.ready&&!ACX.list.length)return '<li class="hint acx-none">Opening the chat…</li>';
  if(!ACX.list.length)return '<li class="hint acx-none">No lines in this chat yet.</li>';
  const sil=new Set((ACX.mutes||[]).map(x=>x.uid));let day='';
  return ACX.list.map(m=>{
    const k=rgcDay(m.t),d=k!==day?(day=k,`<li class="acx-day" role="separator">${esc(rgcDayWords(m.t))}</li>`):'',staff=m.tm||!!m.st,ask=ACX.ask&&ACX.ask.id===m.id,all=m.sys==='all';
    const pill=m.sys==='found'?' <span class="chip acx-sys">Welcome line</span>':m.sys==='ws3'?' <span class="chip acx-sys acx-cast-chip">System · Willow Street</span>':m.sys==='rt'?' <span class="chip acx-sys acx-cast-chip">System · First route</span>':m.sys==='wac'?' <span class="chip acx-sys acx-cast-chip">System · Council</span>':m.sys==='ct'?' <span class="chip acx-sys acx-cast-chip">System · Certamen</span>':m.sys==='mile'?' <span class="chip acx-sys acx-cast-chip">System · Milestone</span>':m.sys==='pp'?' <span class="chip acx-sys acx-cast-chip">System · Par Pari result</span>':all?' <span class="chip acx-sys acx-cast-chip">System · To every region</span>':m.tm?` <span class="staff-pill rgc-pill${m.st==='mod'?' mod':''}" title="${esc(m.wn?'Posted by '+m.wn:'Edictum team')}">${m.st==='mod'?'MOD':m.st==='admin'?'DEV':'TEAM'}</span>${m.wn?` <span class="hint">by ${esc(m.wn)}</span>`:''}`:m.st==='mod'?' '+MOD_PILL:m.st==='admin'?' <span class="staff-pill rgc-pill">Staff</span>':'';
    /* a system message is removed from this region alone or, with its own question, from every region */
    const acts=acxRead()?(staff?'':`<button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(m.a)}">Inspect</button>`):ask&&ACX.ask.all?`<button type="button" class="btn danger small" data-act="acx-uncast-yes" data-id="${esc(m.id)}">Remove everywhere</button><button type="button" class="btn ghost small" data-act="acx-ask-no">Keep</button>`
      :ask?`<button type="button" class="btn danger small" data-act="acx-del-yes" data-id="${esc(m.id)}">Remove it</button><button type="button" class="btn ghost small" data-act="acx-ask-no">Keep</button>`
      :`<button type="button" class="linkish small" data-act="acx-del" data-id="${esc(m.id)}">${all?'Remove here':'Remove'}</button>${all?`<button type="button" class="linkish small" data-act="acx-uncast" data-id="${esc(m.id)}">Remove from every region</button>`:''}${staff?'':`<button type="button" class="linkish small" data-act="acx-mute-ask" data-id="${esc(m.id)}">Silence…</button><button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(m.a)}">Inspect</button>`}`;
    return d+`<li class="acx-l${m.tm?' tm':''}" data-id="${esc(m.id)}"><time class="acx-t" datetime="${new Date(m.t).toISOString()}" title="${esc(fmtDate(m.t)+', '+fmtTime(m.t))}">${esc(fmtTime(m.t))}</time><span class="acx-w"><b>${esc(m.nm)}</b>${m.tm?'':chatDelegateBadge(m.a)}${m.rg&&acxShared(ACX.reg)?` <span class="hint acx-rg">${esc(regName(m.rg))}</span>`:''}${pill}${sil.has(m.a)&&!staff?' <span class="chip acx-sil">Silenced</span>':''}</span><span class="acx-x">${m.hd?'<i class="hint">Held for a moderator (Ambassadors’ notes)</i>':esc(m.x)}${m.im?rgcPicHTML(m.im,`data-pic="open" data-box="acx" data-id="${esc(m.id)}"`,m.tm?'Edictum team':m.nm,true):''}${m.gf?gifHTML(m.gf,{small:true,nm:m.nm}):''}</span><span class="acx-b">${acts}</span></li>`;
  }).join('');
}
/* the chat and the region list again, in place */
function acxPaint(){
  if(S.view!=='admin-chat')return;
  const l=document.getElementById('acx-log');
  if(l){const y=l.scrollTop,fa=document.activeElement,keep=fa&&l.contains(fa)?{act:fa.dataset.act||'',id:fa.dataset.id||''}:null;
    l.innerHTML=acxLogHTML();l.scrollTop=y;stickAll();
    if(keep&&keep.act){const b=l.querySelector(`[data-act="${CSS.escape(keep.act)}"]${keep.id?`[data-id="${CSS.escape(keep.id)}"]`:''}`);if(b)b.focus({preventScroll:true});}}
  const r=document.getElementById('acx-regs');if(r)r.innerHTML=acxRegsHTML();roleDisable();
}
function acxMuteHTML(){
  const q=ACX.mute;
  return `<div class="adm-ask acx-mute" id="acx-mute"><p>Silence <b>${esc(q.nm)}</b> in every region’s chat? It can still read along, and sees the reason.</p>
    <div class="acx-mf"><label for="acx-mh">For</label><select class="input" id="acx-mh">${ACX_HOURS.map(([h,l])=>`<option value="${h}"${q.hours===h?' selected':''}>${l}</option>`).join('')}</select>
    <label for="acx-mw">Reason</label><input class="input" id="acx-mw" maxlength="200" value="${esc(q.why)}" placeholder="Shown to the player, e.g. spam or insults" autocomplete="off"></div>
    <label class="acx-mx" for="acx-mx"><input type="checkbox" id="acx-mx"${q.wipe?' checked':''}> Also remove its lines of the last 24 hours in ${esc(acxShared(q.reg)?acxShared(q.reg).the:regName(q.reg))}</label>
    ${q.err?`<p class="err" role="alert">${esc(q.err)}</p>`:''}
    <div class="row"><button type="button" class="btn danger small" id="acx-mute-go" data-act="acx-mute-yes"${q.busy?' disabled':''}>${q.busy?'Silencing…':'Silence'}</button><button type="button" class="btn ghost small" data-act="acx-mute-no">Cancel</button></div></div>`;
}
/* a system message to every region at once (rcCast): written here, and asked about once more before it goes */
function acxCastHTML(){
  const n=REGIONS.length,lock=ACX.cask||ACX.cbusy;
  return `<section class="acx-cast" aria-labelledby="acx-cast-h"><h2 class="h3" id="acx-cast-h">To every region</h2>
    <p class="hint">A system message in all ${n} region chats at once, in yellow with a gold gearwheel flag and marked System · To every region. Players who are in the game when it arrives see it as a notice too. To take it back, choose Remove from every region beside it in any region’s chat above.</p>
    <form class="acx-f" id="acx-cf" novalidate><label class="lbl" for="acx-cx">Message</label><div class="acx-fr"><textarea class="input" id="acx-cx" rows="2" maxlength="${RGC_TEXT}" placeholder="For example: the game restarts at 22:00 UTC for a few minutes."${lock?' readonly':''}>${esc(ACX.cx)}</textarea>${ACX.cask?'':`<button class="btn" type="submit" id="acx-cgo">Send to every region</button>`}</div>
    ${ACX.cask?`<div class="adm-ask acx-cask"><p>Send this to all ${n} regions? It appears in every region’s chat at once.</p><div class="row"><button type="button" class="btn small" id="acx-cyes" data-act="acx-cast-yes"${ACX.cbusy?' disabled':''}>${ACX.cbusy?'Sending…':`Send to ${n} regions`}</button><button type="button" class="btn ghost small" data-act="acx-cast-no"${ACX.cbusy?' disabled':''}>Cancel</button></div></div>`:''}
    ${ACX.cmsg?`<p class="err" role="alert">${esc(ACX.cmsg)}</p>`:''}</form></section>`;
}
function acxView(){
  if(acxRead()){if(!ACX.reg)ACX.reg=REG_BY_ID[REG.id]?REG.id:REGIONS[0].id;if(ACX.reg==='wac')ACX.reg=REGIONS[0].id;}
  const head=acxRead()?`<p class="eyebrow">Ambassador</p><h1 class="display">Region chats</h1>
    <p class="lede">Read any region’s chat, and the world, French and ambassadors’ chats, as it happens. Here you read; in a chat itself a line’s menu holds it for a moderator or silences its writer. Below are the players silenced now: lift one you set yourself.</p>`
  :`<p class="eyebrow">Admin portal</p><h1 class="display">Region chats</h1>
    <p class="lede">Read any region’s chat, or the world, French and Spanish chats every region shares, as it happens, write in it as the Edictum team or to every region at once, and silence players who break the rules. A silence holds in every region’s chat: the player can still read along, and sees the reason. Removing a line, a message to every region and silencing are kept in the audit log.</p>`;
  if(!S.db)return admShell('admin-chat',head+'<div class="info">The chats need a connection. This page works once the game is connected.</div>');
  if(!ACX.reg)ACX.reg=REG_BY_ID[REG.id]?REG.id:REGIONS[0].id;
  if(!ACX.last&&!ACX.lbusy&&!ACX.lerr)acxRegsLoad();
  if(!ACX.mutes&&!ACX.mbusy&&!ACX.merr)acxMutesLoad();
  setTimeout(acxListen,0);
  const R=acxShared(ACX.reg)||REG_BY_ID[ACX.reg];
  const regs=`<section class="acx-side" aria-label="Regions"><div class="acx-sh"><h2 class="h3">Regions</h2></div>
    ${ACX.lerr?`<p class="err">${esc(ACX.lerr)}</p>`:''}<ul class="acx-regs" id="acx-regs">${acxRegsHTML()}</ul></section>`;
  const chat=`<section class="acx-chat" aria-labelledby="acx-ch"><h2 class="h3" id="acx-ch">${R?esc(R.name):'No region chosen'}</h2>
    <ol class="acx-log" id="acx-log" data-stick="acx:${esc(ACX.reg)}">${acxLogHTML()}</ol>${ACX.mute?acxMuteHTML():''}
    ${R&&!acxRead()?(()=>{const pk=rgcPicCan(),pb=pk?rgcPicBarHTML(ACX,'acx'):'';return `<form class="acx-f" id="acx-f" novalidate><label class="lbl" for="acx-x">Write to ${esc(R.the||R.name)} as the Edictum team</label><div class="rgc-picbar acx-picbar" id="acx-picbar"${pb?'':' hidden'}>${pb}</div><div class="acx-fr"><textarea class="input" id="acx-x" rows="2" maxlength="${RGC_TEXT}" placeholder="Players see it at once, signed Edictum team.${pk?' Paste or drop a picture to add one.':''}">${esc(ACX.x)}</textarea>${pk?rgcPicPicker('acx'):''}<button class="btn" type="submit" id="acx-go"${ACX.busy?' disabled':''}>${ACX.busy?'Sending…':'Send'}</button></div>${ACX.msg?`<p class="err" role="alert">${esc(ACX.msg)}</p>`:''}</form>`;})():''}</section>`;
  const M=ACX.mutes,mutes=`<h2 class="h3 acx-mh">Silenced players</h2>${ACX.merr?`<p class="err">${esc(ACX.merr)}</p>`:!M?'<p class="hint">Fetching them…</p>':!M.length?'<p class="hint">Nobody is silenced.</p>'
    :`<div class="tbl-wrap"><table class="tbl acx-mt"><thead><tr><th>Nation</th><th>Region</th><th>Until</th><th>Reason</th><th>Since</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${M.map(x=>`<tr data-uid="${esc(x.uid)}"><td>${esc(x.nm||'A nation')}</td><td>${esc(x.reg?regName(x.reg):'—')}</td><td>${x.perm?'Until lifted':esc(fmtDate(x.until)+', '+fmtTime(x.until))}</td><td>${esc(x.why||'—')}</td><td>${esc(rel(x.t))}</td><td class="acx-mb">${!acxRead()||x.amb&&x.by===myId()?`<button type="button" class="btn ghost small" data-act="acx-lift" data-id="${esc(x.uid)}">Lift</button>`:''}<button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(x.uid)}">Inspect</button></td></tr>`).join('')}</tbody></table></div>`}`;
  return admShell('admin-chat',head+`<div class="acx">${regs}${chat}</div>`+(portalRole()==='admin'?acxCastHTML()+gifAdminHTML():'')+mutes);
}
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!portalOk('admin-chat'))return;const a=el.dataset.act,id=el.dataset.id||'';
  if(!/^acx-/.test(a))return;
  const m=ACX.list.find(x=>x.id===id);
  if(a==='acx-reg'){if(ACX.reg!==el.dataset.v){ACX.reg=el.dataset.v;ACX.ask=null;ACX.mute=null;ACX.msg='';acxListen();}render();}
  else if(a==='acx-reload'){acxRegsLoad();acxMutesLoad();render();}
  else if(a==='acx-del'&&m){ACX.ask={id};acxPaint();const b=document.querySelector('#acx-log [data-act="acx-del-yes"]');if(b)b.focus({preventScroll:true});}
  else if(a==='acx-ask-no'){const q=ACX.ask;ACX.ask=null;acxPaint();const b=q&&document.querySelector(`#acx-log [data-act="${q.all?'acx-uncast':'acx-del'}"][data-id="${CSS.escape(q.id)}"]`);if(b)b.focus({preventScroll:true});}
  else if(a==='acx-del-yes'&&m){ACX.ask=null;acxPaint();
    try{await rgcCivic({op:'rcDelete',reg:ACX.reg,id});ACX.list=ACX.list.filter(x=>x.id!==id);acxPaint();toast('The line was removed from the chat.');}catch(err){toast(alErrText(err));}}
  /* a system message, out of every region's chat at once */
  else if(a==='acx-uncast'&&m){ACX.ask={id,all:true};acxPaint();const b=document.querySelector('#acx-log [data-act="acx-uncast-yes"]');if(b)b.focus({preventScroll:true});}
  else if(a==='acx-uncast-yes'&&m){ACX.ask=null;acxPaint();
    try{const r=await rgcCivic({op:'rcUncast',id});ACX.list=ACX.list.filter(x=>x.id!==id);acxPaint();
      toast(r&&r.removed?`The message was removed from ${r.removed} ${r.removed===1?'region':'regions'}.`:'The message was already gone from every region.');acxRegsLoad();}
    catch(err){toast(alErrText(err));}}
  else if(a==='acx-cast-no'&&!ACX.cbusy){ACX.cask=false;render();const f=document.getElementById('acx-cx');if(f)f.focus();}
  else if(a==='acx-cast-yes'&&ACX.cask&&!ACX.cbusy){const x=ACX.cx.replace(/\s+/g,' ').trim();if(!x){ACX.cask=false;render();return;}
    ACX.cbusy=true;ACX.cmsg='';render();
    try{const r=await rgcCivic({op:'rcCast',x});ACX.cx='';toast(`Sent to ${r&&r.regions||REGIONS.length} regions.`);acxRegsLoad();}catch(err){ACX.cmsg=alErrText(err);}
    ACX.cbusy=false;ACX.cask=false;render();const f=document.getElementById('acx-cx');if(f)f.focus({preventScroll:true});}
  else if(a==='acx-mute-ask'&&m){ACX.mute={uid:m.a,nm:m.nm,reg:ACX.reg,hours:24,why:'',wipe:false,busy:false,err:''};render();const f=document.getElementById('acx-mw');if(f)f.focus();}
  else if(a==='acx-mute-no'){ACX.mute=null;render();}
  else if(a==='acx-mute-yes'&&ACX.mute&&!ACX.mute.busy){const q=ACX.mute;q.busy=true;q.err='';render();
    try{const r=await rgcCivic({op:'rcMute',uid:q.uid,reg:q.reg,hours:q.hours,why:q.why.trim(),wipe:q.wipe});ACX.mute=null;
      toast(`${q.nm} is silenced in ${acxShared(q.reg)?'every chat':'the region chat'} ${q.hours?'for '+rgcHours(q.hours):'until it is lifted'}.${r.removed?` ${r.removed} ${r.removed===1?'line was':'lines were'} removed.`:''}`);acxMutesLoad();}
    catch(err){q.busy=false;q.err=alErrText(err);}
    render();}
  else if(a==='acx-lift'){el.disabled=true;
    try{await rgcCivic({op:'rcUnmute',uid:id});toast('The silence is lifted.');acxMutesLoad();}catch(err){el.disabled=false;toast(alErrText(err));}}
});
document.addEventListener('input',e=>{const t=e.target;if(!t)return;
  if(t.id==='acx-cx'){if(/\n/.test(t.value))t.value=t.value.replace(/\n+/g,' ');ACX.cx=t.value;if(ACX.cmsg){ACX.cmsg='';const p=t.closest('form').querySelector('.err');if(p)p.remove();}return;}
  if(t.id==='acx-x'){if(/\n/.test(t.value))t.value=t.value.replace(/\n+/g,' ');ACX.x=t.value;if(ACX.msg){ACX.msg='';const p=t.closest('form').querySelector('.err');if(p)p.remove();}}else if(t.id==='acx-mw'&&ACX.mute)ACX.mute.why=t.value.slice(0,200);});
document.addEventListener('change',e=>{const t=e.target;if(!t||!ACX.mute)return;if(t.id==='acx-mh')ACX.mute.hours=Number(t.value);else if(t.id==='acx-mx')ACX.mute.wipe=t.checked;});
document.addEventListener('keydown',e=>{const t=e.target;if(t&&(t.id==='acx-x'||t.id==='acx-cx')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();const f=document.getElementById(t.id==='acx-x'?'acx-f':'acx-cf');if(f)f.requestSubmit();}});
/* Send to every region asks once more (acx-cast-yes sends it) */
document.addEventListener('submit',e=>{
  if(!e.target||e.target.id!=='acx-cf')return;e.preventDefault();
  if(ACX.cask||ACX.cbusy||!S.isOwner)return;
  if(!ACX.cx.replace(/\s+/g,' ').trim()){ACX.cmsg='Write the message first.';render();const f=document.getElementById('acx-cx');if(f)f.focus();return;}
  ACX.cask=true;ACX.cmsg='';render();const b=document.getElementById('acx-cyes');if(b)b.focus({preventScroll:true});
});
document.addEventListener('submit',async e=>{
  if(!e.target||e.target.id!=='acx-f')return;e.preventDefault();
  if(ACX.pic&&ACX.pic.busy){ACX.msg='The picture is still being prepared. Send it in a moment.';render();return;}
  const P=ACX.pic&&rgcPicCan()?ACX.pic:null,x=ACX.x.replace(/\s+/g,' ').trim();if((!x&&!P)||ACX.busy||!ACX.reg||!portalOk('admin-chat'))return;
  ACX.busy=true;ACX.msg='';render();
  try{await rgcCivic({op:'rcPost',team:true,reg:ACX.reg,x,...(P?{pic:rgcPicOut(P)}:{})});ACX.x='';if(ACX.pic===P){ACX.pic=null;ACX.picErr='';}}catch(err){ACX.msg=alErrText(err);}
  ACX.busy=false;render();
  const f=document.getElementById('acx-x');if(f)f.focus({preventScroll:true});stickDown('acx:'+ACX.reg);
});
ADM_VIEWS.push('admin-chat');
shell=(f=>function(){if(S.view==='admin-chat'&&portalOk('admin-chat'))return acxView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){
  if(v==='admin-chat'&&S.view!=='admin-chat')Object.assign(ACX,{last:null,lerr:'',mutes:null,merr:'',ask:null,mute:null,msg:''});
  const r=f.apply(this,arguments);if(S.view!=='admin-chat')acxListen();return r;})(go);

/* ── Admin › Recently dissolved (functions/gone.js) ──
   Nations whose players dissolved them, started over, left them behind by switching to another account, or deleted
   them with their account, in the last GONE_DAYS, newest first. Each keeps a copy of its last save, except one
   deleted with its account, which is a line naming it (and an account's other copies go when it is deleted).
   Restore… asks why (for the audit log) and puts the nation back for its player as it was saved; the server refuses
   when its account is gone, holds a nation again, or another nation of the region has taken its land or its name
   since, and says which. */
const AGN={d:null,busy:false,err:'',ask:'',why:'',run:'',fail:''};
const AGN_HOW={dissolve:'Dissolved',restart:'Started over',switch:'Left by an account switch',delete:'Deleted with its account'};
const AGN_ACCOUNT={guest:'Guest',registered:'Registered',deleted:'Deleted'};
ADM_ICONS['admin-gone']=NAV_SVG('<path d="M4.6 13.5a7.6 7.6 0 1 0 1.9-6.6"/><path d="M4.2 3.8v4.6h4.6"/><path d="M12 8.2v4.1l2.7 1.7"/>');
async function agnLoad(){
  if(AGN.busy)return;AGN.busy=true;AGN.err='';if(S.view==='admin-gone')render();
  try{AGN.d=await adminRequest({op:'gone'});}catch(e){AGN.err=e.message||'The list could not be fetched.';}
  AGN.busy=false;if(S.view==='admin-gone')render();
}
function agnNow(r){
  if(r.restoredAt)return `Restored ${esc(adminTime(r.restoredAt))}`;
  if(r.account==='deleted')return 'Account deleted';
  if(r.now)return `Holds ${esc(r.now.name||'a nation')} now`;
  if(!r.copy)return 'No copy kept';
  return '<span class="hint">Can be restored</span>';
}
function agnAct(r){
  /* moderators and ambassadors read the list, to reach out; restoring is an admin's (18 Dec 2026) */
  if(portalRole()!=='admin')return '';
  if(r.restoredAt||r.account==='deleted'||r.now||!r.copy)return '';
  if(AGN.ask!==r.id)return `<button type="button" class="btn ghost small" data-act="agn-ask" data-id="${esc(r.id)}">Restore…</button>`;
  return `<div class="adm-ask agn-ask"><label class="admh-lbl" for="agn-why">Why, for the audit log</label>
    <input class="input" id="agn-why" maxlength="300" value="${esc(AGN.why)}" placeholder="e.g. The player asked: dissolved by mistake" autocomplete="off">
    ${AGN.fail?`<p class="err" role="alert">${esc(AGN.fail)}</p>`:''}
    <div class="row"><button type="button" class="btn small" data-act="agn-yes" data-id="${esc(r.id)}"${AGN.run?' disabled':''}>${AGN.run===r.id?'Restoring…':'Restore '+esc(r.name||'it')}</button><button type="button" class="btn ghost small" data-act="agn-no">Cancel</button></div></div>`;
}
function agnView(){
  const days=AGN.d?AGN.d.days:8;
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Recently dissolved</h1>
    <p class="lede">Nations whose players dissolved them, started over, left them behind by switching to another account, or deleted them with their account, in the last ${days} days, newest first. Each keeps a copy of its last save for ${days} days, except a nation deleted with its account: its player asked for all of it to go, so only its name, region and population are listed, and it cannot be restored (the copies of an account's other nations go with it too). <b>Restore</b> puts it back for its player exactly as it was saved, if the account still exists, holds no nation now, and no nation of the region has taken its land or its name since. An alliance it left is not rejoined. Every restore goes in the audit log.</p>`;
  if(!AGN.d&&!AGN.busy&&!AGN.err)setTimeout(agnLoad,0);
  const rows=AGN.d?AGN.d.rows:[];
  const body=AGN.err?`<p class="err" role="alert">${esc(AGN.err)}</p>`:!AGN.d?'<p class="hint">Fetching the list…</p>':!rows.length?`<p class="hint" data-none="flag">No nation was dissolved in the last ${days} days.</p>`
    :`<div class="tbl-wrap"><table class="tbl agn-t"><thead><tr><th>When</th><th>Nation</th><th>How</th><th>Population</th><th>Account</th><th>Now</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map(r=>`<tr data-id="${esc(r.id)}">
      <td>${esc(adminTime(r.at))}</td>
      <td><b class="agn-nm">${esc(r.name||'Unnamed')}</b><br><span class="hint">${esc(r.reg?regName(r.reg):'')}${r.founded?' · founded '+esc(new Date(r.founded).toLocaleString()):''}</span></td>
      <td>${esc(AGN_HOW[r.how]||r.how||'')}</td><td>${r.pop?esc(fmtPop(r.pop)):'—'}</td>
      <td>${esc(AGN_ACCOUNT[r.account]||r.account)}${r.account!=='deleted'?` <button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect</button>`:''}</td>
      <td>${agnNow(r)}</td><td>${agnAct(r)}</td></tr>`).join('')}</tbody></table></div>`;
  return admShell('admin-gone',head+body);
}
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!portalOk('admin-gone'))return;const a=el.dataset.act,id=el.dataset.id||'';
  if(!/^agn-/.test(a))return;
  if(a==='agn-reload'){agnLoad();return;}
  if(portalRole()!=='admin')return;
  if(a==='agn-ask'){AGN.ask=id;AGN.why='';AGN.fail='';render();const f=document.getElementById('agn-why');if(f)f.focus();return;}
  if(a==='agn-no'){const k=AGN.ask;AGN.ask='';AGN.fail='';render();const b=k&&document.querySelector(`[data-act="agn-ask"][data-id="${CSS.escape(k)}"]`);if(b)b.focus({preventScroll:true});return;}
  if(a==='agn-yes'&&!AGN.run){
    const r=AGN.d&&AGN.d.rows.find(x=>x.id===id);AGN.run=id;AGN.fail='';render();
    try{const res=await adminRequest({op:'restore',id,reason:AGN.why.trim()});AGN.ask='';toast(`${res.name||'The nation'} is back${r&&r.reg?' in '+regName(r.reg):''}, as it was last saved. Its player finds it there on their next visit.`);AGN.run='';agnLoad();}
    catch(err){AGN.fail=err.message||'The nation could not be restored.';AGN.run='';render();}
  }
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='agn-why')AGN.why=e.target.value.slice(0,300);});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='agn-why'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();const b=document.querySelector('[data-act="agn-yes"]');if(b&&!b.disabled)b.click();}});
ADM_VIEWS.push('admin-gone');
shell=(f=>function(){if(S.view==='admin-gone'&&portalOk('admin-gone'))return agnView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-gone'&&S.view!=='admin-gone')Object.assign(AGN,{d:null,err:'',ask:'',why:'',fail:''});return f.apply(this,arguments);})(go);

/* ── Admin › Letter statistics (functions/letter-stats.js, op letterStats) ──
   How players use the Messages page, in counts: letters each day for 30 days, the last 24 hours, 7 and 30 days, and for
   the chosen window (7 or 30 days) the writers, readers, conversations, group letters, formal notes and attachments,
   letters by region, the busiest writers and the nations that get the most, the letter reports waiting and the blocks.
   Never a letter's words, and no pairs of correspondents: who a player writes to is on their page (Inspect › Letters),
   behind a reason the audit log keeps. Each window is fetched once and kept until Refresh. */
const ALS={d:{},days:7,busy:false,err:''};
const ALS_REASON={name:'Name or flag',content:'Offensive',harassment:'Harassment',spam:'Spam',cheating:'Cheating',other:'Something else'};
ADM_ICONS['admin-letters']=NAV_SVG('<rect x="3.5" y="5.5" width="17" height="13" rx="1.6"/><path d="m4.2 7 7.8 6 7.8-6"/>');
async function alsLoad(){
  if(ALS.busy)return;ALS.busy=true;ALS.err='';if(S.view==='admin-letters')render();
  const days=ALS.days;
  try{ALS.d[days]=await adminRequest({op:'letterStats',days});}catch(e){ALS.err=e.message||'The letter statistics could not be fetched.';}
  ALS.busy=false;if(S.view==='admin-letters')render();
}
function alsView(){
  const d=ALS.d[ALS.days];if(!d&&!ALS.busy&&!ALS.err)setTimeout(alsLoad,0);
  const kpi=(v,l)=>`<div class="adm-kpi"><b>${typeof v==='string'?v:stN(v)}</b><span>${l}</span></div>`;
  const sec=(t,hint,body)=>`<section class="adst-sec"><h2 class="h2">${t}</h2>${hint?`<p class="hint">${hint}</p>`:''}${body}</section>`;
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Letter statistics</h1>
    <p class="lede">How players use the Messages page, in counts. No letter’s words are read here, and no pairs of correspondents are listed: who a player writes to is on their page (Inspect, then Letters), behind a reason the audit log keeps.</p>
    <div class="row als-bar"><div class="dm-filters" role="group" aria-label="Window">${[7,30].map(n=>`<button type="button" class="chip-btn${ALS.days===n?' on':''}" data-act="als-days" data-v="${n}" aria-pressed="${ALS.days===n}">Last ${n} days</button>`).join('')}</div></div>`;
  if(ALS.err)return admShell('admin-letters',head+`<p class="err" role="alert">${esc(ALS.err)}</p>`);
  if(!d)return admShell('admin-letters',head+'<p class="hint">Counting the letters…</p>');
  const W=d.window,win=`the last ${d.days} days`,who=r=>`<b>${esc(r.name||'A nation no longer in the game')}</b>${r.reg?`<br><span class="hint">${esc(regName(r.reg))}</span>`:''}`;
  const insp=u=>`<button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(u)}">Inspect</button>`;
  const kinds=(o,names)=>{const e=Object.entries(o||{}).sort((a,b)=>b[1]-a[1]);return e.length?`<div class="adst-rows">${e.map(([k,n])=>stBar(esc(names(k)),n,W.letters,` of ${stN(W.letters)}`)).join('')}</div>`:'<p class="hint">None.</p>';};
  const body=`<div class="adm-kpis">
      ${kpi(d.total.d1,'letters delivered in the last 24 hours')}${kpi(d.total.d7,'in the last 7 days')}${kpi(d.total.d30,'in the last 30 days')}
      ${kpi(W.letters,`letters written in ${win}`)}${kpi(W.writers,'nations wrote them')}${kpi(W.readers,'nations received letters')}
      ${kpi(W.pairs,'conversations between two nations')}${kpi(stPc(W.group,W.letters),'of letters went to a group')}${kpi(W.writers?(W.letters/W.writers).toFixed(1):'–','letters per writer')}
    </div>
    ${d.limited?`<p class="hint">Counted from the newest ${stN(W.copies)} delivered copies of ${win}: the busiest days may be missing a few letters below.</p>`:''}
    ${sec('Day by day','',`<div class="adst-grid">${stCols('Letters delivered each day','Days in UTC. A group letter counts once for each member who got it.',d.perDay.map(x=>[stDay(x.d),x.n||0]),'letters')}</div>`)}
    ${sec('Who writes most',`The ${d.top.length} nations that wrote the most letters in ${win}. A group letter counts once.`,d.top.length?`<div class="tbl-wrap"><table class="tbl als-t"><thead><tr><th>Nation</th><th>Letters</th><th>Readers</th><th>To groups</th><th>Last letter</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${d.top.map(r=>`<tr><td>${who(r)}</td><td>${stN(r.sent)}</td><td>${stN(r.readers)}</td><td>${stN(r.groups)}</td><td>${esc(rel(r.last))}</td><td>${insp(r.uid)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No letters were written.</p>')}
    ${sec('Who gets the most letters',`Letters received in ${win}, group letters included.`,d.most.length?`<div class="tbl-wrap"><table class="tbl als-t"><thead><tr><th>Nation</th><th>Letters received</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${d.most.map(r=>`<tr><td>${who(r)}</td><td>${stN(r.got)}</td><td>${insp(r.uid)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No letters were received.</p>')}
    ${sec('By region',`Letters written in ${win}, by the writer’s region now.`,W.regions.length?`<div class="adst-rows">${W.regions.map(x=>stBar(esc(x.reg?regName(x.reg):'No region'),x.n,W.letters,` of ${stN(W.letters)}`)).join('')}</div>`:'<p class="hint">None.</p>')}
    ${sec('Formal notes',`Letters written as a formal note in ${win}.`,kinds(W.notes,k=>DM_NOTES[k]?DM_NOTES[k][0]:k))}
    ${sec('Attachments',`Letters that carried an attachment in ${win}.`,kinds(W.att,k=>DM_ATT[k]||k))}
    ${sec('Reports and blocks','',`<div class="adm-kpis">${kpi(d.reports.n,'letter reports waiting in the queue')}${kpi(d.blocks.all,'blocks in force (letters and chat)')}${kpi(d.blocks.recent,`new blocks in ${win}`)}</div>
      ${d.reports.recent.length?`<div class="tbl-wrap"><table class="tbl als-t"><thead><tr><th>Reported</th><th>Nation</th><th>Reason</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${d.reports.recent.map(r=>`<tr><td>${esc(r.t?rel(r.t):'')}</td><td><b>${esc(r.name||'A nation no longer in the game')}</b></td><td>${esc(ALS_REASON[r.reason]||r.reason||'')}</td><td>${r.target?insp(r.target):''}</td></tr>`).join('')}</tbody></table></div>
      <div class="row"><a class="btn ghost small" href="#admin-reports" data-act="adm-tab" data-v="admin-reports">Open the Reports queue</a></div>`:''}`)}`;
  return admShell('admin-letters',head+body);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='als-reload')alsLoad();
  else if(a==='als-days'){const n=+el.dataset.v;if(n!==7&&n!==30)return;ALS.days=n;ALS.err='';render();if(!ALS.d[n])alsLoad();}
});
ADM_VIEWS.push('admin-letters');
shell=(f=>function(){if(S.view==='admin-letters'&&S.isOwner)return alsView();return f.apply(this,arguments);})(shell);

