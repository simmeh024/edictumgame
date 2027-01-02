/* ───────── the Mentor Desk (5 Dec 2026) ─────────
   Players ask for help in the game, and mentors answer them (docs/mentors.md, functions/mentors.js). A mentor is a player
   with a linked sign-in account whom an admin accepted (mentors/{uid}, light blue "Edictum Mentor" pill). Ambassadors are
   mentors and more: every mentor tool, plus their own duties, and the Ambassador's Desk is no longer a portal of its own
   but tabs of this same desk. Admins are mentors too.
   - Get help (#gethelp, every player, beside How to play): the mentors online now (on duty, seen in the last 5 minutes)
     to ask straight away, else a request for whoever is free; topics a mentor cannot answer (payments, the account, a bug,
     a report) go to the team's support ticket instead; the player's own requests, and the application to become one.
   - Mentor Desk (#mentors, mentors, ambassadors and admins): the queue, their own requests, the questions asked in the
     chats and on the board, their figures and the on-duty switch; for ambassadors the second opinions, every mentor,
     the applications and the old desk's tabs.
   - The chat: "Need a mentor?" in the drawer's head, a (!) on every line that asks for help, Take it for mentors, the
     mentors' own channel (RGM, above), and for mentors a tab row that shows every channel at once, with (!) on those
     with a question waiting and Alt+1…9 to jump.
   The server keeps every rule: who may take what, the 5 open requests, the 12 h and 24 h hand-backs, the month's award.
   The page only draws, and asks. Names start mtr (rcMentor is the recruiter's). */
var MENTOR_SVG='<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5.2 1.3h3.6M7 1.3v1.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M4.3 3.6h5.4l1 1.7v5.2l-1 1.9H4.3l-1-1.9V5.3Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M7 5.4c1 1 1.4 1.8 1.4 2.6a1.4 1.4 0 0 1-2.8 0c0-.8.4-1.6 1.4-2.6Z" fill="currentColor"/></svg>';
const MT_TOPICS=[['start','Getting started'],['econ','Money, goods and buildings'],['land','Land and the map'],['war','War and armies'],['diplo','Letters, alliances and the Assembly'],['look','Customise, flags and the studios'],['other','Something else about playing']];
/* the topics a mentor does not answer: each opens the support ticket form, with the ticket's own topic chosen */
const MT_TEAM=[['shop','Payments or the Shop','other'],['account','My account, signing in or a lost save','account'],['bug','Something is broken','bug'],['report','Reporting a player','other']];
const MT_TOPIC=Object.fromEntries(MT_TOPICS.concat(MT_TEAM.map(x=>[x[0],x[1]])));
const MT_OPEN_MAX=5,MT_ONLINE=5*60e3,MT_BEAT=2*60e3,MT_X=1000,MT_LANGS=[['en','English'],['fr','Français']];
const MT_OPEN_ST=['open','claimed','answered','amb'];
const MT_ST={open:'Waiting for a mentor',claimed:'A mentor is on it',answered:'Answered',amb:'With the ambassadors',team:'With the Edictum team',solved:'Solved',closed:'Closed'};
const MTR={uid:'',U:{pub:[],mine:[],desk:[]},L:{},retry:{},mentors:new Map(),duty:new Map(),month:null,mine:[],app:null,appRead:false,mail:[],queue:[],held:[],stats:null,
  f:{topic:'start',x:'',lang:'',to:''},af:{why:'',when:'',exp:'',lang:null},busy:'',msg:'',err:'',open:'',rx:{},ask:null,tab:'queue',
  desk:null,deskAt:0,deskBusy:false,deskErr:'',beatAt:0,seenQ:new Set(),qOpen:false,tour:0,adm:{apps:null,list:null,busy:false,err:'',msg:'',f:{}}};
function isMentorId(id){return !!id&&!!(S.mentors&&S.mentors.has(id));}
/* the month a mentor won is worn for the whole calendar month after it (mentorMonth/current, the server's) */
const mtrMonthKey=t=>{const d=new Date(t);return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0');};
const mtrLastMonth=(now=Date.now())=>{const d=new Date(now);return mtrMonthKey(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-1,15));};
function mtrMotm(id){const m=MTR.month;return !!id&&!!m&&m.uid===id&&m.m===mtrLastMonth();}
function mentorPillOf(id){const m=mtrMotm(id);
  return `<span class="staff-pill mentor${m?' motm':''}" title="${m?'Mentor of the Month: the mentor who helped players most last month':'An Edictum Mentor, who answers players’ questions about the game'}">${MENTOR_SVG}${m?'Mentor of the Month':'Edictum Mentor'}</span>`;}
/* the light blue pill beside a name: a mentor's, and last month's winner's even when they are an ambassador */
function mtrPillOf(id){return isMentorId(id)||mtrMotm(id)?mentorPillOf(id):'';}
/* mentorish: an admin, a moderator, an ambassador or a mentor, in their own game (never a preview, an observer or a
   local save). A moderator holds every tool an ambassador holds (18 Dec 2026, functions/mentors.js mtRole) */
function mtrMay(){if(PV||OBS||S.mode!=='world')return false;const me=myId();return !!me&&(!!S.isOwner||!!S.isMod||isAmbId(me)||isMentorId(me));}
/* an ambassador's, moderator's or admin's own tools */
function mtrAmb(){return mtrMay()&&(!!S.isOwner||!!S.isMod||isAmbId(myId()));}
function mtrRoleOf(id){if(!id)return '';if(isStaff(id)&&!isModId(id))return 'admin';if(isModId(id))return 'mod';if(isAmbId(id))return 'amb';if(isMentorId(id))return 'mentor';return '';}
const MT_ROLE_W={admin:'Edictum staff',mod:'Edictum Moderator',amb:'Edictum Ambassador',mentor:'Edictum Mentor'};
/* who someone is, in a line a player reads: ', an ambassador,' */
const mtrRoleAs=r=>r==='amb'?', an ambassador,':r==='mod'?', a moderator,':r==='admin'?', of the team,':', a mentor,';
function mtrName(id,fb){if(!id)return fb||'A nation';const x=typeof dmFind==='function'?dmFind(id):findNation(id);if(x&&x.n&&x.n.name)return x.n.name;const m=MTR.mentors.get(id);if(m&&m.nm)return m.nm;try{xnLoad(id);}catch(e){}return fb||'A nation';}
function mtrLangs(l){return (Array.isArray(l)?l:[]).filter(k=>MT_LANGS.some(x=>x[0]===k));}
const mtrLangW=l=>mtrLangs(l).map(k=>k==='fr'?'Français':'English').join(' · ');
const mtrNow=()=>Date.now();
/* who is on duty now: switched on and seen in the last 5 minutes, and still a mentor or ambassador */
function mtrOnline(now=mtrNow()){
  const out=[];for(const [id,d] of MTR.duty){if(!d||!d.on||!(now-d.t<MT_ONLINE))continue;const r=mtrRoleOf(id);if(!r)continue;
    const m=MTR.mentors.get(id)||{};out.push({uid:id,nm:m.nm||mtrName(id),reg:m.reg||'',lang:mtrLangs(m.lang).length?mtrLangs(m.lang):['en'],r,t:d.t});}
  return out.sort((a,b)=>b.t-a.t);
}
function mtrOnDuty(){const d=MTR.duty.get(myId());return !!(d&&d.on);}

/* ── listening ── */
function mtrSub(k,ref,fn){if(MTR.L[k]||(MTR.retry[k]||0)>mtrNow())return;MTR.L[k]=true;
  const grp=k.split(':')[0];
  try{const off=ref.as('mentor.'+k.replace(':','-')).onSnapshot(fn,()=>{MTR.L[k]=false;MTR.retry[k]=mtrNow()+60e3;});(MTR.U[grp]=MTR.U[grp]||[]).push(off);}catch(e){MTR.L[k]=false;MTR.retry[k]=mtrNow()+60e3;}}
function mtrStop(grp){for(const off of MTR.U[grp]||[])try{off();}catch(e){}MTR.U[grp]=[];for(const k of Object.keys(MTR.L))if(k.split(':')[0]===grp)delete MTR.L[k];}
const mtrReq=d=>{const v=d.data()||{};return {id:d.id,by:String(v.by||''),nm:String(v.nm||'A nation').slice(0,80),reg:String(v.reg||''),lang:v.lang==='fr'?'fr':'en',topic:MT_TOPIC[v.topic]?v.topic:'other',
  x:String(v.x||'').slice(0,MT_X),t:Number(v.t)||0,la:Number(v.la)||Number(v.t)||0,st:MT_ST[v.st]?v.st:'open',aw:v.aw==='p'?'p':'m',m:typeof v.m==='string'?v.m:'',mnm:String(v.mnm||'').slice(0,80),
  mr:['mentor','amb','mod','admin'].includes(v.mr)?v.mr:'',ct:Number(v.ct)||0,at:Number(v.at)||0,src:String(v.src||'page'),ref:v.ref&&typeof v.ref==='object'?v.ref:null,
  esc:v.esc&&typeof v.esc==='object'?{to:v.esc.to==='team'?'team':'amb',nm:String(v.esc.nm||'').slice(0,80),why:String(v.esc.why||'').slice(0,400),t:Number(v.esc.t)||0,auto:v.esc.auto===true}:null,
  th:v.th&&typeof v.th==='object'?{t:Number(v.th.t)||0,x:String(v.th.x||'').slice(0,300)}:null,sv:Number(v.sv)||0,
  msgs:(Array.isArray(v.msgs)?v.msgs:[]).slice(-40).filter(m=>m&&typeof m.x==='string').map(m=>({a:m.a==='m'?'m':m.a==='s'?'s':'p',by:String(m.by||''),nm:String(m.nm||'').slice(0,80),r:String(m.r||''),x:m.x.slice(0,MT_X),t:Number(m.t)||0}))};};
function mtrListen(){
  if(!S.db||!S.uid||S.mode!=='world'||PV)return;
  if(MTR.uid!==S.uid){for(const g of Object.keys(MTR.U))mtrStop(g);Object.assign(MTR,{uid:S.uid,mine:[],app:null,appRead:false,mail:[],queue:[],held:[],stats:null,desk:null,deskAt:0});}
  const uid=S.uid;
  mtrSub('pub:mentors',S.db.collection('mentors'),qs=>{
    const m=new Map();for(const d of qs.docs){const v=d.data()||{};m.set(d.id,{nm:String(v.nm||'').slice(0,80),reg:String(v.reg||''),lang:mtrLangs(v.lang),t:Number(v.t)||0});}
    MTR.mentors=m;S.mentors=new Set(m.keys());mtrRepaint(['nation','visit','region','messages','community','gethelp','mentors','admin-players','admin-online','admin-mentors','staff']);try{rgcPaintFor(rgcTab());}catch(e){}});
  /* who is on duty, and one's own application: read on the Get help page and at the Mentor Desk only, so they start
     there (or at once for a mentor), not for every player at load (Initium Maxima idea 10, lazy listeners) */
  const page=S.view==='gethelp'||S.view==='mentors'||mtrMay();
  if(page)mtrSub('pub:duty',S.db.collection('mentorDuty'),qs=>{
    const m=new Map();for(const d of qs.docs){const v=d.data()||{};m.set(d.id,{on:v.on===true,t:Number(v.t)||0});}MTR.duty=m;mtrRepaint(['gethelp','mentors']);});
  mtrSub('pub:month',S.db.doc('mentorMonth/current'),s=>{const v=s.exists?s.data()||{}:null;
    MTR.month=v&&typeof v.uid==='string'?{uid:v.uid,nm:String(v.nm||'').slice(0,80),m:String(v.m||''),th:Number(v.th)||0,k:Number(v.k)||0,s:Number(v.s)||0}:null;mtrRepaint(['gethelp','mentors','nation','visit']);});
  if(OBS)return;
  mtrSub('mine:req',S.db.collection('helpReq').where('by','==',uid).limit(40),qs=>{
    const was=new Map(MTR.mine.map(r=>[r.id,r]));MTR.mine=qs.docs.map(mtrReq).sort((a,b)=>b.la-a.la);
    for(const r of MTR.mine){const o=was.get(r.id);if(o&&o.msgs.length<r.msgs.length&&r.msgs[r.msgs.length-1].a==='m'&&S.view!=='gethelp')toastNews(`${r.mnm||'A mentor'} answered your question.`);}
    mtrRepaint(['gethelp']);});
  if(page)mtrSub('mine:app',S.db.doc('mentorApps/'+uid),s=>{const v=s.exists?s.data()||{}:null;MTR.appRead=true;
    MTR.app=v?{t:Number(v.t)||0,st:['new','accepted','declined','withdrawn'].includes(v.st)?v.st:'new',dt:Number(v.dt)||0,reason:String(v.reason||'').slice(0,600),why:String(v.why||''),when:String(v.when||''),exp:String(v.exp||''),lang:mtrLangs(v.lang)}:null;mtrRepaint(['gethelp']);});
  mtrSub('mine:mail',S.db.collection('mentorMail/'+uid+'/items').orderBy('t','desc').limit(40),qs=>{
    MTR.mail=qs.docs.map(d=>{const v=d.data()||{};return {id:d.id,k:String(v.k||''),x:String(v.x||'').slice(0,2000),t:Number(v.t)||0,nm:String(v.nm||'').slice(0,80)};}).filter(l=>MT_MAIL[l.k]&&l.t>0);
    mtrRepaint(['messages']);});
  const may=mtrMay();
  if(may){
    mtrSub('desk:queue',S.db.collection('helpReq').where('st','in',['open','amb']).limit(150),qs=>{
      const before=new Set(MTR.queue.map(r=>r.id));MTR.queue=qs.docs.map(mtrReq).sort((a,b)=>a.t-b.t);
      const fresh=MTR.queue.filter(r=>!before.has(r.id)&&r.by!==uid&&before.size>0&&mtrSpeaks(r.lang)&&(r.st==='open'||mtrAmb()));
      if(fresh.length&&mtrOnDuty()&&S.view!=='mentors')toastNews(fresh.length===1?`A new help request: “${fresh[0].x.slice(0,70)}”`:`${fresh.length} new help requests are waiting.`);
      mtrRepaint(['mentors']);});
    mtrSub('desk:held',S.db.collection('helpReq').where('m','==',uid).limit(60),qs=>{MTR.held=qs.docs.map(mtrReq).sort((a,b)=>b.la-a.la);mtrRepaint(['mentors']);});
    mtrSub('desk:stats',S.db.doc('mentorStats/'+uid),s=>{MTR.stats=s.exists?s.data()||{}:null;mtrRepaint(['mentors']);});
  }else if(MTR.U.desk.length||Object.keys(MTR.L).some(k=>/^desk:/.test(k))){mtrStop('desk');MTR.queue=[];MTR.held=[];MTR.stats=null;}
}
function mtrRepaint(views){if(views.includes(S.view)&&!(typeof mtrTyping==='function'&&mtrTyping()))quietRender();else if(views.includes(S.view))MTR.later=true;}
/* a draft being typed is not swept away by a snapshot: the page is drawn again when the field is left */
function mtrTyping(){const a=document.activeElement;return !!(a&&a.closest&&a.closest('.mtr')&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName));}
document.addEventListener('focusout',e=>{if(!MTR.later||!e.target.closest||!e.target.closest('.mtr'))return;setTimeout(()=>{if(MTR.later&&!mtrTyping()){MTR.later=false;quietRender();}},0);});
function mtrSpeaks(lang){const me=myId(),m=MTR.mentors.get(me),l=m?mtrLangs(m.lang):[];return !l.length||l.includes(lang);}

/* the on-duty switch: mentorDuty/{uid} {on, t}, the server's time (src/shim.js), kept fresh every 2 minutes while the
   page is open and in front; a page closed or hidden for 5 minutes is no longer "online" */
function mtrDutySet(on){
  const me=myId();if(!mtrMay()||!S.db||!me)return;
  MTR.duty.set(me,{on:!!on,t:mtrNow()});MTR.beatAt=mtrNow();
  Promise.resolve().then(()=>S.db.doc('mentorDuty/'+me).set({on:!!on})).catch(e=>{toast('The switch did not stick: '+((e&&e.message)||'try again in a moment'));});
  toast(on?'You are on duty. Players see you under “online now” on Get help.':'You are off duty. New requests still wait in the queue.');
  render();
}
function mtrBeat(){if(!mtrMay()||document.hidden||!S.db||!mtrOnDuty())return;if(mtrNow()-MTR.beatAt<MT_BEAT)return;MTR.beatAt=mtrNow();
  const me=myId();Promise.resolve().then(()=>S.db.doc('mentorDuty/'+me).set({on:true})).catch(()=>{});}
setInterval(mtrBeat,30e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){MTR.beatAt=0;mtrBeat();}});

/* ── asking the server ── */
async function mtrCall(d){civicApi=civicApi||await window.claude.use('civic');if(!civicApi||typeof civicApi.request!=='function')throw new Error('This needs a connection to the game.');return civicApi.request(d);}
async function mtrDo(key,d,ok,after){
  if(MTR.busy)return;MTR.busy=key;MTR.err='';MTR.msg='';render();
  try{const r=await mtrCall(d);MTR.msg=typeof ok==='function'?ok(r):ok||'';if(after)after(r);}
  catch(e){MTR.err=(e&&e.message)||'That did not work. Try again in a moment.';}
  MTR.busy='';render();
  if(MTR.msg)toast(MTR.msg);
}
function mtrDeskLoad(force){
  if(MTR.deskBusy||!mtrMay())return;if(!force&&MTR.desk&&mtrNow()-MTR.deskAt<60e3)return;
  MTR.deskBusy=true;MTR.deskErr='';
  mtrCall({op:'mtDesk'}).then(d=>{MTR.desk=d&&typeof d==='object'?d:{};MTR.deskAt=mtrNow();},e=>{MTR.deskErr=(e&&e.message)||'The desk could not be read just now.';})
    .then(()=>{MTR.deskBusy=false;if(S.view==='mentors')quietRender();});
}

/* ── Get help (#gethelp) ── */
/* The pages themselves (Get help, the Mentor Desk's own tabs and the admin portal's Support › Mentors) are a lazy page,
   game/lazy/mentor.js, fetched the first time one of them is shown (docs/game-source.md › Lazy pages; 14 Dec 2026), so
   a player who never opens them never downloads them. This part keeps what must work without it: the listeners and
   MTR, the pills and roles, the frame the desk draws in and its buttons, the menu, the chat's and the board's marks,
   the bell, the letters and the requests to the server. What the file may use: LZ_API.mentor, in
   2026-12-14-mentor-lazy.js (after the loader, which makes LZ_API). */
function mtrHelpView(){
  mtrListen();const m=lzMod('mentor');if(m)return m.helpView();
  return `<header class="vh"><p class="eyebrow">How to play</p><h1>Get help</h1></header>${lzWait('mentor','the help page')}`;
}

/* ── the Mentor Desk (#mentors) ── */
const MT_TABS=[['queue','Queue'],['new','Newcomers'],['mine','Mine'],['qs','Questions'],['stats','Your figures']];
const MT_AMB_TABS=[['second','Second opinion'],['all','Mentors'],['apps','Applications']];
const MT_AMB_DESK=[['amb','Your round'],['amb-rooms','Quiet rooms'],['amb-silences','Silences'],['amb-passed','Passed to staff'],['amb-praise','Commendations'],['amb-asks','What players ask']];
function mtrQueue(){const me=myId();return MTR.queue.filter(r=>r.st==='open'&&r.by!==me).sort((a,b)=>(mtrSpeaks(b.lang)-mtrSpeaks(a.lang))||a.t-b.t);}
function mtrSecond(){const me=myId();return MTR.queue.filter(r=>r.st==='amb'&&r.by!==me);}
function mtrHeld(){return MTR.held.filter(r=>r.st==='claimed'||r.st==='answered');}
function mtrWaiting(){try{if(!mtrMay())return 0;return mtrQueue().filter(r=>mtrSpeaks(r.lang)).length+mtrHeld().filter(r=>r.aw==='m').length+(mtrAmb()?mtrSecond().length:0);}catch(e){return 0;}}
function mtrCounts(){const d=MTR.desk||{};return {queue:mtrQueue().length,new:nwmFree(),mine:mtrHeld().filter(r=>r.aw==='m').length,qs:mtrChatQs().length+((d.board||[]).length),second:mtrSecond().length,apps:(d.apps||[]).length};}
/* the frame every tab of the desk draws in: the role, the on-duty switch, the tabs (an ambassador's second row is the
   old Ambassador's Desk, whose pages draw their own body here), and above the body what the desk puts there (top: its
   tour, game/lazy/mentor.js) */
function mtrFrame(v,body,top){
  const me=myId(),role=S.isOwner?'admin':S.isMod?'mod':isAmbId(me)?'amb':'mentor',on=mtrOnDuty(),c=mtrCounts(),cur=v==='mentors'?MTR.tab:v;
  const tab=(k,l,n,act)=>`<button type="button" role="tab" class="gv-tab${cur===k?' on':''}" data-mtr="${act||'tab'}" data-v="${k}" aria-selected="${cur===k}">${esc(l)}${n?` <span class="rgn-tab-n">${n>99?'99+':n}</span>`:''}</button>`;
  const m=MTR.month&&MTR.month.uid&&MTR.month.m===mtrLastMonth()?MTR.month:null;
  body=String(body||'').replace(/<p class="eyebrow">Ambassador&rsquo;s desk<\/p><h1 class="display">([\s\S]*?)<\/h1>/,'<h2 class="mtr-h">$1</h2>');
  return `<div class="mtr mtr-desk" data-v="${esc(v)}"><header class="vh"><p class="eyebrow">${esc(MT_ROLE_W[role])}</p><h1>Mentor Desk</h1>
    <div class="mtr-duty"><button type="button" class="mtr-sw${on?' on':''}" data-mtr="duty" aria-pressed="${on}"><span class="mtr-sw-k" aria-hidden="true"></span>${on?'On duty':'Off duty'}</button>
      <span class="hint">${on?'Players see you under “online now” on Get help, and can ask you directly.':'Switch on when you have a few minutes to answer: players see who is online.'}</span></div>
    ${m?`<p class="mtr-motm">${mentorPillOf(m.uid)} <b>${esc(m.nm||mtrName(m.uid))}</b> is Mentor of the Month, with ${m.th} ${m.th===1?'thank':'thanks'}${m.k?` and ${m.k} ${m.k===1?'newcomer':'newcomers'} who stayed`:''} in ${esc(mtrMonthW(m.m))}.</p>`:''}</header>
    <div class="gv-tabs mtr-tabs" role="tablist" aria-label="Mentor Desk">${MT_TABS.map(([k,l])=>tab(k,l,c[k])).join('')}${mtrAmb()?MT_AMB_TABS.map(([k,l])=>tab(k,l,k==='second'?c.second:k==='apps'?c.apps:0)).join(''):''}</div>
    ${typeof ambOk==='function'&&ambOk()?`<div class="gv-tabs mtr-tabs mtr-tabs2" role="tablist" aria-label="The ambassador’s round">${MT_AMB_DESK.map(([k,l])=>tab(k,l,k==='amb'&&typeof ambWaiting==='function'?ambWaiting():0,'amb')).join('')}</div>`:''}
    ${top||''}
    <div class="mtr-body" role="tabpanel">${body}</div></div>`;
}
const mtrMonthW=k=>{const m=/^(\d{4})-(\d{2})$/.exec(k||'');if(!m)return 'last month';try{return new Date(Date.UTC(+m[1],+m[2]-1,15)).toLocaleDateString(uiLocale(),{month:'long',year:'numeric',timeZone:'UTC'});}catch(e){return k;}};
/* help questions in the chats this page reads (the region's, the shared ones), not yet taken, from the last day */
function mtrChatQs(){
  const me=myId(),now=mtrNow(),out=[];
  try{
    const scan=(list,rc,name)=>{for(const m of list||[])if(m&&(m.hq||m.q)&&!m.hm&&!(m.qn>0)&&!m.tm&&!m.sys&&m.a!==me&&now-m.t<DAY)out.push({m,rc,name});};
    scan(RGC.list,RGC.reg||REG.id,'the region chat');
    for(const C of RGS)if(C.on===C.reg&&C!==RGM&&C!==RGA&&C!==RGK)scan(C.list,C.reg,C.tx().the);
  }catch(e){}
  return out.sort((a,b)=>b.m.t-a.m.t);
}
/* the desk: for a mentor, the frame with its tabs at once, and the tab's body when the file has come */
function mtrDeskView(){
  mtrListen();
  if(!mtrMay())return `<header class="vh"><p class="eyebrow">Mentors</p><h1>Mentor Desk</h1><p>The Mentor Desk is for Edictum Mentors, ambassadors and moderators: the players who answer other players’ questions.</p></header>
    <section class="section"><p>Need help yourself? <button type="button" class="linkish" data-act="go" data-v="gethelp">Ask a mentor</button>. Would you like to answer questions? You can apply on the same page.</p></section>`;
  const m=lzMod('mentor');return m?m.deskView():mtrFrame('mentors',lzWait('mentor','the Mentor Desk'));
}

/* ── the buttons the game draws itself: the frame's tabs and on-duty switch, the chat's Take it, Show and questions
   panel, the board's Mark it solved. Those of the pages (Get help, the desk's requests, the tour) are game/lazy/mentor.js's ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-mtr]');if(!el)return;
  const a=el.dataset.mtr,id=el.dataset.id||'',v=el.dataset.v||'';
  if(a==='tab'){MTR.tab=v;MTR.ask=null;MTR.err='';if(S.view!=='mentors')go('mentors');else render();if(v==='qs'||v==='all'||v==='apps')mtrDeskLoad(v!=='qs');if(v==='new')nwmLoad(false);return;}
  if(a==='amb'){MTR.ask=null;go(v);return;}
  if(a==='duty'){mtrDutySet(!mtrOnDuty());return;}
  if(a==='take-chat'){const rc=el.dataset.rc;mtrDo('take',{op:'mtTakeChat',rc,id},'It is yours. Answer it in the chat: everyone sees a mentor is on it.',()=>{mtrShowChat(rc,id);});return;}
  if(a==='show-chat'){mtrShowChat(el.dataset.rc,id);return;}
  if(a==='board-solve'){mtrDo('bsolve',{op:'mtBoardSolve',reg:el.dataset.reg,tid:id},'Marked solved.',()=>{if(MTR.desk&&Array.isArray(MTR.desk.board))MTR.desk.board=MTR.desk.board.filter(p=>(p.id||p.tid)!==id);});return;}
  if(a==='chat-q'){MTR.qOpen=!MTR.qOpen;mtrChatPanel();return;}
  if(a==='chat-alert'){const k='edictum.mtr.alert.'+el.dataset.rc;try{localStorage.setItem(k,mtrAlertOn(el.dataset.rc)?'0':'1');}catch(x){}mtrChatPanel();return;}
});
function mtrShowChat(rc,id){try{const C=rgsOf(rc);rgcGoto(id,C?C.reg:'region');}catch(e){}}

/* ── the menu: Get help under Options, beside How to play; the Mentor Desk under News and people, for mentors ── */
EXT_PAGES.push('gethelp','mentors',...AMB_VIEWS);
NAV_LABELS.gethelp='Get help';NAV_LABELS.mentors='Mentor Desk';
NAV_WORDS.gethelp='help mentor mentors ask question stuck support urgent apply become';
NAV_WORDS.mentors='mentor desk help requests queue questions ambassador round duty';
NAV_ICONS.gethelp=NAV_SVG('<path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"/><path d="M10 9.3a2.1 2.1 0 1 1 2.8 2c-.5.2-.8.6-.8 1.1"/><circle cx="12" cy="14.6" r=".8" fill="currentColor" stroke="none"/>');
NAV_ICONS.mentors=NAV_SVG('<path d="M9.5 3h5M12 3v2"/><path d="M8.5 6h7l1.5 2.5v8L15.5 19h-7L7 16.5v-8Z"/><path d="M12 9.5c1.4 1.4 2 2.5 2 3.6a2 2 0 0 1-4 0c0-1.1.6-2.2 2-3.6Z"/>');
for(const v of AMB_VIEWS)NAV_PARENT[v]='mentors';
(()=>{const o=NAV_GROUPS.find(x=>x.k==='opts');if(o&&!o.v.includes('gethelp'))o.v.splice((o.v.indexOf('help')+1)||o.v.length,0,'gethelp');
  const g=NAV_GROUPS.find(x=>x.k==='news');if(g&&!g.v.includes('mentors'))g.v.push('mentors');})();
/* the ambassadors' pages are EXT_PAGES only to be drawn (VIEWS_EXT): never in the menu, where the desk's own tabs lead to them */
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments),desk=NAVP.raw||mtrMay()||S.view==='mentors';
  return g.map(x=>({...x,items:x.items.filter(([v])=>!AMB_VIEWS.includes(v)&&(desk||v!=='mentors'))})).filter(x=>x.items.length);};}
/* nor is the Mentor Desk in the page search for a player who is not a mentor */
nwGoPages=(f=>function(){const l=f.apply(this,arguments);return Array.isArray(l)&&!(typeof mtrMay==='function'&&mtrMay())?l.filter(v=>v!=='mentors'):l;})(nwGoPages);
VIEWS_EXT.gethelp=()=>mtrHelpView();
VIEWS_EXT.mentors=()=>mtrDeskView();
for(const v of AMB_VIEWS)VIEWS_EXT[v]=()=>{if(!ambOk())return mtrDeskView();if(!AMB.at&&!AMB.busy)setTimeout(()=>ambLoad(false),0);if(v==='amb-silences'||v==='amb-passed')setTimeout(()=>ambLedgerLoad(false),0);return ambView(v);};
go=(f=>function(v){
  if(v==='mentors'&&S.view!=='mentors'){MTR.ask=null;MTR.err='';MTR.msg='';
    try{if(mtrMay()&&!localStorage.getItem('edictum.mtr.tour.'+myId()))MTR.tour=1;}catch(e){}}
  if(v==='gethelp'&&S.view!=='gethelp'){MTR.err='';MTR.msg='';MTR.ask=null;}
  return f.apply(this,arguments);})(go);
/* the numbers beside the menu: what waits on a mentor, and an answer waiting for the player */
navBadges=(f=>function(){const b=f.apply(this,arguments);try{mtrListen();
  const w=mtrWaiting();if(w)(b.mentors=b.mentors||[]).push({h:`<span class="badge" aria-hidden="true">${w>99?'99+':w}</span>`,t:w+' waiting'});
  const ans=MTR.mine.filter(r=>r.st==='answered'&&r.aw==='p').length;if(ans)(b.gethelp=b.gethelp||[]).push({h:`<span class="badge" aria-hidden="true">${ans}</span>`,t:ans+(ans===1?' answer':' answers')+' for you'});
}catch(e){}return b;})(navBadges);
navSigOf=(f=>function(){let x='';try{x=':mt'+mtrWaiting()+'/'+MTR.mine.filter(r=>r.st==='answered'&&r.aw==='p').length;}catch(e){}return f.apply(this,arguments)+x;})(navSigOf);

/* ── the chat: a (!) on every line that asks for help, Take it, "Need a mentor?", and the mentors' tab row ── */
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);try{const v=d.data()||{};if(v.hq===true)o.hq=true;
  /* a help question answered (functions/regionchat.js counts each answerer once: qn, the first qb) is closed */
  if(o.hq&&!o.q){o.qn=Math.max(0,Number(v.qn)|0);o.qb=v.qb&&typeof v.qb==='object'&&typeof v.qb.nm==='string'?{a:String(v.qb.a||''),nm:v.qb.nm.slice(0,80)}:null;}
  if(v.hm&&typeof v.hm==='object'&&typeof v.hm.nm==='string')o.hm={by:String(v.hm.by||''),nm:v.hm.nm.slice(0,80),r:['amb','mod','admin'].includes(v.hm.r)?v.hm.r:'mentor',t:Number(v.hm.t)||0};}catch(e){}return o;})(rgcLineOf);
/* the channel a line was written in, as the server names it: the region's id, or a shared chat's */
const mtrRc=m=>m&&m.w?String(m.ch||'world'):(RGC.reg||REG.id);
rgcBody=(f=>function(m,nm){const h=f.apply(this,arguments);
  try{if(!m||m.tm||m.sys||m.ally||m.cd||!(m.hq||m.q))return h;
    const me=myId(),rc=mtrRc(m),done=m.qn>0,foot=done?(m.q?'':`<p class="rgc-hqs done"><span>Answered by ${esc(m.qb&&m.qb.nm||'a nation')}${m.qn>1?` and ${m.qn-1} more`:''}</span></p>`)
      :m.hm?`<p class="rgc-hqs">${MENTOR_SVG}<span>${esc(m.hm.by===me?'You are on it':m.hm.nm+mtrRoleAs(m.hm.r)+' is on it')}</span></p>`
      :mtrMay()&&m.a!==me&&!OBS?`<p class="rgc-hqs"><button type="button" class="rgc-hqt" data-mtr="take-chat" data-rc="${esc(rc)}" data-id="${esc(m.id)}">Take it</button></p>`:'';
    return `<div class="rgc-hqw${done?' done':m.hm?' taken':''}"><span class="rgc-hq" role="img" aria-label="${done?'A question that has been answered':m.hm?'A question a mentor has taken':'Asks for help'}" title="${done?'Answered: the question is closed':m.hm?'A mentor is on it':'Asks for help: mentors see this line'}">${done?'✓':'!'}</span><div class="rgc-hqb">${h}${foot}</div></div>`;}
  catch(e){return h;}})(rgcBody);
/* GIFs in the chats (7 December 2026: the owner asked "can we add giphy to the chat somehow?", then chose "GIPHY,
   cached"). The GIF button beside the writing box (the region's chat, the World and Français tabs, the alliance
   channel) opens a GIPHY search above it. The search goes through the server (functions/gifs.js, gifFind), which keeps
   the API key and a shared cache: this page never asks GIPHY's API itself. Choosing a GIF sends it at once, with the
   words in the box if there are any (rcPost or alPost gf {id, w, h}); the server takes only a GIF it showed this
   player. A line's GIF is drawn from GIPHY's servers by its id (gifHTML). Settings › Chat › GIFs, kept on this device:
   play them, show a still until tapped, or ask GIPHY for nothing until tapped (a still by default where the device asks
   for reduced motion). home/gifs says whether an admin has switched GIFs on: Admin portal › Region chats, the owner's
   GIF card (the key, the rating, off and on again). */
const GIF={on:false,readAt:0,pk:null,memo:new Map(),play:new Set(),adm:{cfg:null,busy:false,err:'',msg:'',k:'',r:'',asked:false}};
const GIF_ID_RE=/^[A-Za-z0-9]{5,40}$/,GIF_MEDIA='https://media.giphy.com/media/';
const gifSrc=(id,k)=>GIF_MEDIA+id+'/'+k;
function gifOf(g){
  if(!g||typeof g!=='object'||Array.isArray(g)||typeof g.id!=='string'||!GIF_ID_RE.test(g.id))return null;
  const w=Math.round(Number(g.w)),h=Math.round(Number(g.h));
  return w>=1&&w<=1000&&h>=1&&h<=1000?{id:g.id,w,h}:null;
}
const gifReduced=()=>{try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
function gifShowMode(){const v=rgcLS('edictum.gif.show');return v==='play'||v==='still'||v==='tap'?v:gifReduced()?'still':'play';}
/* a line's GIF: playing; or, by Settings, a still or an empty frame of its size, which plays when tapped and stops when
   tapped again */
function gifHTML(g,o){
  o=o||{};const [w,h]=rgcPicFit(g.w,g.h,o.small?180:240,o.small?140:200),mode=gifShowMode(),from=o.nm?' from '+o.nm:'';
  if(mode==='play')return `<span class="rgc-pic gif-l"><img class="gif-img" src="${esc(gifSrc(g.id,'200w.webp'))}" width="${w}" height="${h}" alt="${esc('A GIF'+from)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="rgc-gif" aria-hidden="true">GIF</span></span>`;
  const on=GIF.play.has(g.id);
  return `<button type="button" class="rgc-pic gif-l gif-tap" data-gif="play" data-id="${esc(g.id)}" data-w="${w}" data-h="${h}" aria-pressed="${on}" aria-label="${esc('Play the GIF'+from)}" title="${on?'Stop the GIF':'Play the GIF'}">${gifTapInner(g.id,w,h,on,mode)}</button>`;
}
function gifTapInner(id,w,h,on,mode){
  const pic=on?`<img class="gif-img" src="${esc(gifSrc(id,'200w.webp'))}" width="${w}" height="${h}" alt="" decoding="async" referrerpolicy="no-referrer">`
    :mode==='still'?`<img class="gif-img" src="${esc(gifSrc(id,'200w_s.gif'))}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
    :`<svg class="gif-ph" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect width="${w}" height="${h}" fill="currentColor" opacity=".1"/></svg>`;
  return pic+`<span class="gif-pl" aria-hidden="true">${on?'GIF':'▶ GIF'}</span>`;
}
/* the GIF button, where GIFs are on and the reader may write */
function gifBtnHTML(to){
  try{return GIF.on&&!OBS?`<button type="button" class="rgc-hb gif-b" data-gif="open" data-for="${to}" aria-label="Add a GIF" title="Add a GIF from GIPHY" aria-expanded="${!!GIF.pk&&GIF.pk.to===to}"><span aria-hidden="true">GIF</span></button>`:'';}catch(e){return '';}
}
/* whether GIFs are on: read when the drawer opens, at most once in two minutes */
function gifFlag(force){
  if(OBS||!S.db)return;const now=Date.now();if(!force&&GIF.readAt&&now-GIF.readAt<120000)return;GIF.readAt=now;
  S.db.doc('home/gifs').get().then(s=>{const v=s&&s.exists?s.data()||{}:{},on=v.on===true;if(on===GIF.on)return;GIF.on=on;if(!on)gifClose(false);rgcFoot();})
    .catch(()=>{GIF.readAt=Date.now()-60000;});
}
/* the search: above the writing box it belongs to, until a GIF is chosen, Escape, the tab changes or the drawer closes */
function gifForm(to){const f=RGC.dock&&RGC.dock.querySelector('#rgc-foot');return f?f.querySelector(to==='ally'?'#rgc-aform':'#rgc-form'):null;}
function gifOpen(to){
  if(!GIF.on||OBS)return;
  if(GIF.pk&&GIF.pk.to===to){gifClose(true);return;}
  gifClose(false);
  GIF.pk={to,tab:rgcTab(),q:'',shown:'',r:[],more:false,page:0,busy:false,moreBusy:false,err:'',seq:0,timer:0,done:false};
  gifMount();if(!GIF.pk)return;gifLoad(false);
  const q=document.getElementById('gif-q');if(q)q.focus({preventScroll:true});
}
function gifMount(){
  const P=GIF.pk;if(!P)return;const form=gifForm(P.to);if(!form){gifClose(false);return;}
  if(!document.getElementById('gif-pk')){
    const el=document.createElement('div');el.className='gif-pk';el.id='gif-pk';el.setAttribute('role','group');el.setAttribute('aria-label','GIF search');
    el.innerHTML=`<div class="gif-pk-h"><label class="sr" for="gif-q">Search GIPHY</label><input class="input" id="gif-q" type="search" maxlength="50" placeholder="Search GIPHY" autocomplete="off" spellcheck="false" enterkeyhint="search"><button type="button" class="rgc-hb" data-gif="close" aria-label="Close the GIF search" title="Close the GIF search">${RGC_X_SVG}</button></div><p class="gif-pk-s" id="gif-pk-s" role="status"></p><ul class="gif-pk-g" id="gif-pk-g" aria-label="GIFs"></ul><div class="gif-pk-f"><button type="button" class="linkish small" data-gif="more" hidden>More GIFs</button><span class="gif-by">Powered by GIPHY</span></div>`;
    el.querySelector('#gif-q').value=P.q;form.parentNode.insertBefore(el,form);gifPaint();
  }
  for(const b of document.querySelectorAll('[data-gif="open"]:not([role="menuitem"])'))b.setAttribute('aria-expanded',String(b.dataset.for===P.to));
}
function gifClose(focus){
  const P=GIF.pk;GIF.pk=null;if(P)clearTimeout(P.timer);
  const el=document.getElementById('gif-pk');if(el)el.remove();
  for(const b of document.querySelectorAll('[data-gif="open"]:not([role="menuitem"])'))b.setAttribute('aria-expanded','false');
  if(focus&&P){const b=document.querySelector(`#rgc-foot [data-gif="open"][data-for="${P.to}"]`),w=b&&b.closest('.rgc-addw'),f=w?w.querySelector('[data-rgc="add"]'):b;if(f)f.focus({preventScroll:true});}
}
function gifDraft(to){const t=document.getElementById(to==='ally'?'rgc-ax':'rgc-x');return t?t.value.trim():'';}
function gifPaint(){
  const P=GIF.pk,el=document.getElementById('gif-pk');if(!P||!el)return;
  const s=el.querySelector('#gif-pk-s'),g=el.querySelector('#gif-pk-g'),m=el.querySelector('[data-gif="more"]'),q=P.shown;
  const txt=P.err||(P.busy?(P.moreBusy?'Fetching more GIFs…':P.q.trim()?'Searching GIPHY…':'Fetching what is trending on GIPHY…')
    :P.done?(P.r.length?(q?`GIFs for “${q}”.`:'Trending on GIPHY.')+(gifDraft(P.to)?' Choose one to send it with the words in the box.':' Choose one to send it.'):q?`No GIFs for “${q}”. Try other words.`:'Nothing is trending just now.'):'');
  if(s&&s.textContent!==txt)s.textContent=txt;if(s)s.classList.toggle('err',!!P.err);
  if(g){const still=gifReduced(),sig=P.r.map(x=>x.id).join(',')+'|'+still;
    if(g.dataset.sig!==sig){g.dataset.sig=sig;g.innerHTML=P.r.map((x,i)=>`<li><button type="button" class="gif-pk-i" data-gif="pick" data-i="${i}" aria-label="${esc(x.t||'A GIF')}"${x.t?` title="${esc(x.t)}"`:''}><img class="gif-pk-img" src="${esc(gifSrc(x.id,still?'200w_s.gif':'giphy-preview.webp'))}" width="${x.w}" height="${x.h}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></button></li>`).join('');}}
  if(m){m.hidden=!P.more;m.disabled=!!P.busy;m.textContent=P.moreBusy?'Fetching more…':'More GIFs';}
  el.setAttribute('aria-busy',String(!!P.busy));
}
/* a page of GIFs: the words in the search (none: trending), from this page's memory for ten minutes, else the server */
async function gifLoad(more){
  const P=GIF.pk;if(!P||more&&(!P.more||P.busy))return;
  const q=P.q.replace(/\s+/g,' ').trim().slice(0,50),page=more?P.page+1:0,k=q.toLowerCase()+'|'+page,seq=++P.seq;
  clearTimeout(P.timer);
  const put=(r,mo)=>{if(GIF.pk!==P||seq!==P.seq)return;P.r=more?P.r.concat(r.filter(g=>!P.r.some(x=>x.id===g.id))):r;P.more=mo;P.page=page;P.busy=P.moreBusy=false;P.err='';P.done=true;P.shown=q;gifPaint();
    if(!more){const g=document.getElementById('gif-pk-g');if(g)g.scrollTop=0;}};
  const hit=GIF.memo.get(k);if(hit&&Date.now()-hit.at<600000){put(hit.r,hit.more);return;}
  P.busy=true;P.moreBusy=!!more;P.err='';gifPaint();
  try{
    const r=await rgcCivic({op:'gifFind',...(q?{q}:{}),page});
    if(r&&r.on===false){GIF.on=false;gifClose(false);rgcFoot();toast('GIFs are switched off for now.');return;}
    const list=(Array.isArray(r&&r.r)?r.r:[]).map(g=>{const o=gifOf(g);return o?{...o,t:typeof g.t==='string'?g.t.slice(0,80):''}:null;}).filter(Boolean),mo=!!(r&&r.more);
    GIF.memo.set(k,{r:list,more:mo,at:Date.now()});if(GIF.memo.size>60)GIF.memo.delete(GIF.memo.keys().next().value);
    put(list,mo);
  }catch(e){if(GIF.pk!==P||seq!==P.seq)return;P.busy=P.moreBusy=false;P.err=alErrText(e);gifPaint();}
}
/* a GIF chosen: it goes at once, to the chat whose box the search is above */
function gifSend(g){
  const P=GIF.pk;if(!P||!g)return;const ally=P.to==='ally';
  if(ally?RGC.abusy:RGC.busy){toast('Your last line is still on its way. Choose the GIF again in a moment.');return;}
  if(!ally&&RGC.pic){toast('A GIF goes on a line of its own: remove the picture first.');return;}
  gifClose(false);RGC.gfOut={id:g.id,w:g.w,h:g.h};
  if(ally)rgcAllySend();else rgcSend();
}
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-gif]');if(!el)return;const a=el.dataset.gif;
  if(a==='play'){e.preventDefault();const id=el.dataset.id||'';if(!GIF_ID_RE.test(id))return;const on=!GIF.play.has(id);if(on)GIF.play.add(id);else GIF.play.delete(id);
    for(const b of document.querySelectorAll(`[data-gif="play"][data-id="${CSS.escape(id)}"]`)){b.setAttribute('aria-pressed',String(on));b.title=on?'Stop the GIF':'Play the GIF';b.innerHTML=gifTapInner(id,Number(b.dataset.w)||200,Number(b.dataset.h)||150,on,gifShowMode());}}
  else if(a==='open')gifOpen(el.dataset.for==='ally'?'ally':'rgc');
  else if(a==='close')gifClose(true);
  else if(a==='more')gifLoad(true);
  else if(a==='pick'){const P=GIF.pk;if(P)gifSend(P.r[Number(el.dataset.i)]);}
});
document.addEventListener('input',e=>{
  const t=e.target,P=GIF.pk;if(!t||t.id!=='gif-q'||!P)return;P.q=t.value;clearTimeout(P.timer);
  if(P.q.trim().length===1){P.seq++;P.busy=P.moreBusy=false;P.err='';const s=document.getElementById('gif-pk-s');if(s){s.textContent='Type at least two letters.';s.classList.remove('err');}return;}
  P.timer=setTimeout(()=>{if(GIF.pk===P)gifLoad(false);},450);
});
/* keys: Escape closes the search (in it, or in the writing box under it) and not the drawer; Enter searches at once;
   the arrows walk the GIFs, three to a row, and Up from the first row goes back to the words */
document.addEventListener('keydown',e=>{
  const P=GIF.pk,el=P&&document.getElementById('gif-pk'),t=e.target;if(!el||!t)return;
  const inside=el.contains(t);
  if(e.key==='Escape'&&(inside||t.id==='rgc-x'||t.id==='rgc-ax')&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopPropagation();gifClose(inside);return;}
  if(!inside)return;
  if(t.id==='gif-q'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();clearTimeout(P.timer);if(P.q.trim().length!==1)gifLoad(false);return;}
  if(t.id==='gif-q'&&e.key==='ArrowDown'){const b=el.querySelector('.gif-pk-i');if(b){e.preventDefault();e.stopPropagation();b.focus();}return;}
  if(t.classList&&t.classList.contains('gif-pk-i')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
    e.preventDefault();e.stopPropagation();
    const B=[...el.querySelectorAll('.gif-pk-i')],i=B.indexOf(t),L=B.length;
    const j=e.key==='Home'?0:e.key==='End'?L-1:e.key==='ArrowLeft'?i-1:e.key==='ArrowRight'?i+1:e.key==='ArrowUp'?i-3:Math.min(L-1,i+3);
    if(j<0){if(e.key==='ArrowUp'){const q=el.querySelector('#gif-q');if(q)q.focus();}return;}
    if(B[j])B[j].focus();
  }
},true);
/* a GIF GIPHY no longer has: its frame says so; in the search, it drops out */
document.addEventListener('error',e=>{
  const t=e.target;if(!t||t.tagName!=='IMG'||!t.classList)return;
  if(t.classList.contains('gif-img')){const l=t.closest('.gif-l');if(l)l.classList.add('gif-gone');}
  else if(t.classList.contains('gif-pk-img')){const li=t.closest('li');if(li)li.hidden=true;}
},true);
rgcFoot=(f=>function(){const r=f.apply(this,arguments);
  try{if(!GIF.readAt)gifFlag();const P=GIF.pk;if(P){if(!RGC.open||rgcTab()!==P.tab)gifClose(false);else gifMount();}}catch(e){}
  return r;})(rgcFoot);
rgcOpen=(f=>function(on){const r=f.apply(this,arguments);try{if(RGC.open)gifFlag();else gifClose(false);}catch(e){}return r;})(rgcOpen);
/* a line keeps its GIF; an answer to one says so in its quote */
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);try{const v=d.data()||{},g=gifOf(v.gf);if(g)o.gf=g;if(o.r&&v.r&&v.r.gf===true)o.r.gf=true;}catch(e){}return o;})(rgcLineOf);
rgcBody=(f=>function(m,nm){
  if(!m||!m.gf||m.cd||m.im)return f.apply(this,arguments);
  return `<div class="rgc-xc">${m.x?f.apply(this,arguments):''}${gifHTML(m.gf,{nm})}</div>`;})(rgcBody);
acxLine=(f=>function(d){const o=f.apply(this,arguments);try{const g=gifOf((d.data()||{}).gf);if(g)o.gf=g;}catch(e){}return o;})(acxLine);
/* Settings › Chat › GIFs */
function gifSetHTML(){
  const m=gifShowMode(),o=[['play','Play them'],['still','Show a still picture; tap a GIF to play it'],['tap','Show nothing until I tap a GIF']];
  return `<section class="sg-card" id="set-chat-gif"><h3 class="sg-ch">GIFs</h3><fieldset class="gif-set"><legend class="sr">GIFs in the chats</legend>${o.map(([v,l])=>`<label class="tog"><input type="radio" name="gif-show" value="${v}"${m===v?' checked':''}> ${esc(l)}</label>`).join('')}</fieldset>
    <p class="hint">GIFs come from GIPHY. Your device fetches each one from GIPHY’s servers, so GIPHY sees your IP address, as with any picture from another site; with “Show nothing until I tap a GIF”, GIPHY is asked for one only when you tap it. Your searches go through Edictum’s server, never straight to GIPHY. ${gifReduced()&&!rgcLS('edictum.gif.show')?'Your device asks for reduced motion, so GIFs start still. ':''}Kept on this device.</p></section>`;
}
rgcSetPane=(f=>function(n){const h=f.apply(this,arguments);try{return h+gifSetHTML();}catch(e){return h;}})(rgcSetPane);
document.addEventListener('change',e=>{
  const t=e.target;if(!t||t.name!=='gif-show'||!t.checked||!['play','still','tap'].includes(t.value))return;
  rgcLS('edictum.gif.show',t.value);GIF.play.clear();try{if(RGC.open)rgcPaint();}catch(err){}
  toast(t.value==='play'?'GIFs play in the chats.':t.value==='still'?'GIFs show still until you tap them.':'GIFs show nothing until you tap them.');
});
try{SG_SCOPE['set-chat-gif']='dev';SG_WORDS['set-chat-gif']='gif gifs giphy animated moving pictures play still tap reduced motion';}catch(e){}
UX_SETTINGS.push({v:'focus:set-chat-gif',l:'GIFs',g:'Settings',words:'gif gifs giphy animated moving pictures play still tap reduced motion chat',view:'settings',target:'#set-chat-gif'});
/* Admin portal › Region chats: the owner's GIF card (functions/admin.js, gifCfg and gifKey) */
const gifCfgOf=r=>({on:!!(r&&r.on),has:!!(r&&r.has),tail:String(r&&r.tail||'').slice(-4),rating:r&&r.rating==='g'?'g':'pg',at:Number(r&&r.at)||0});
async function gifAdmLoad(){
  const A=GIF.adm;A.busy=true;A.err='';
  try{A.cfg=gifCfgOf(await adminRequest({op:'gifCfg'}));}catch(e){A.err=alErrText(e);}
  A.busy=false;gifAdmPaint();
}
function gifAdminHTML(){
  const A=GIF.adm,c=A.cfg;if(!c&&!A.busy&&!A.asked){A.asked=true;setTimeout(gifAdmLoad,0);}
  const r=A.r||(c?c.rating:'pg'),lock=A.busy?' disabled':'';
  const st=!c?(A.err?'':'Fetching the GIF settings…')
    :c.on?`GIFs are on: players see a GIF button beside the writing box. Key ending in …${esc(c.tail)}, rating ${c.rating.toUpperCase()}${c.at?`, set ${esc(fmtDate(c.at))}`:''}.`
    :c.has?`GIFs are switched off. The key ending in …${esc(c.tail)} is kept: leave the box empty and choose Save and switch GIFs on to bring them back.`
    :'GIFs are off: there is no GIPHY key yet.';
  return `<section class="acx-gif" id="acx-gif" aria-labelledby="acx-gif-h"><h2 class="h3" id="acx-gif-h">GIFs in the chats</h2>
    <p class="hint">Players search GIPHY from a GIF button beside the writing box: in every region’s chat, the World, French, Spanish and Par Pari chats and the alliance channels. Their searches go through our server, which keeps each one for a day (what is trending, for an hour), so a free key’s 100 searches an hour go a long way; each player may search 60 times an hour. A GIF that GIPHY rates above what you choose here never shows. To get a key: sign in at developers.giphy.com, choose Create an API key, pick API (not SDK), and paste the key here. It is kept on the server, and only its last four characters show again.</p>
    <p class="acx-gif-st" role="status">${st}</p>
    <form class="acx-f" id="acx-gif-f" novalidate><label class="lbl" for="acx-gif-k">GIPHY API key</label><div class="acx-fr"><input class="input" id="acx-gif-k" type="text" maxlength="64" autocomplete="off" spellcheck="false" placeholder="${c&&c.has?'Paste a new key to replace the kept one':'Paste the key from your GIPHY dashboard'}" value="${esc(A.k)}"${A.busy?' readonly':''}></div>
      <fieldset class="acx-gif-r"><legend class="lbl">Rating</legend><label class="tog"><input type="radio" name="acx-gif-r" value="g"${r==='g'?' checked':''}${lock}> G: suitable for everyone</label><label class="tog"><input type="radio" name="acx-gif-r" value="pg"${r==='pg'?' checked':''}${lock}> PG: as G, and mild language or gestures may appear</label></fieldset>
      <div class="row"><button class="btn" type="submit"${lock}>${A.busy?'Saving…':c&&c.on?'Save':'Save and switch GIFs on'}</button>${c&&c.on?`<button type="button" class="btn ghost" data-gifadm="off"${lock}>Switch GIFs off</button>`:''}</div>
      ${A.err?`<p class="err" role="alert">${esc(A.err)}</p>`:''}${A.msg?`<p class="hint" role="status">${esc(A.msg)}</p>`:''}</form></section>`;
}
function gifAdmPaint(){
  const el=document.getElementById('acx-gif');if(!el||S.view!=='admin-chat')return;
  const fa=document.activeElement,keep=fa&&el.contains(fa)?fa.id||(fa.dataset&&fa.dataset.gifadm?'gifadm:'+fa.dataset.gifadm:''):'';
  el.outerHTML=gifAdminHTML();
  if(keep){const n=keep.startsWith('gifadm:')?document.querySelector(`#acx-gif [data-gifadm="${CSS.escape(keep.slice(7))}"]`):document.getElementById(keep);if(n&&!n.disabled)n.focus({preventScroll:true});}
}
async function gifAdmSave(off){
  const A=GIF.adm;if(A.busy)return;const key=off?'':A.k.trim(),rating=A.r||(A.cfg&&A.cfg.rating)||'pg';
  A.busy=true;A.err='';A.msg='';gifAdmPaint();
  try{A.cfg=gifCfgOf(await adminRequest({op:'gifKey',...(off?{off:true}:{}),...(key?{key}:{}),rating}));A.k='';A.r='';
    A.msg=off?'GIFs are switched off. The key is kept for switching them on again.':key?'GIPHY accepted the key. GIFs are on in every chat.':A.cfg.on?'Saved. GIFs are on in every chat.':'Saved.';
    GIF.on=A.cfg.on;GIF.readAt=Date.now();if(!GIF.on)gifClose(false);try{rgcFoot();}catch(e){}}
  catch(e){A.err=alErrText(e);}
  A.busy=false;gifAdmPaint();
}
document.addEventListener('input',e=>{const t=e.target;if(t&&t.id==='acx-gif-k')GIF.adm.k=t.value;});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.name==='acx-gif-r'&&t.checked&&(t.value==='g'||t.value==='pg'))GIF.adm.r=t.value;});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='acx-gif-f'){e.preventDefault();if(portalOk('admin-chat'))gifAdmSave(false);}});
document.addEventListener('click',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-gifadm="off"]');if(el&&!el.disabled&&portalOk('admin-chat'))gifAdmSave(true);});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GIF=()=>({GIF,gifOf,gifHTML,gifShowMode,gifBtnHTML,gifOpen,gifClose,gifLoad,gifSend,gifFlag,gifSetHTML,gifAdminHTML,rgcBody,rgcQuote,rgcAllyLines,alChannelHTML});}catch(e){}
/* the writing box's + menu (7 December 2026: the owner, of the script, GIF and picture buttons beside Send, "lets turn
   this into a dropdown as well", like the chat's channel lists): one + button opens a menu of what can go on the line,
   the script marks (rgcScrApply: the chosen words, or the line, between [[ and ]]), a GIF (the GIF search) and, for an
   admin, a picture. Each item is the old button's own action (data-rgc="scr", data-gif="open", data-pic="pick"), so
   their handlers stay as they were; the picture's file input stays outside the menu. With only one of them (GIFs off,
   not an admin), that one is its own button as before. Keys: Down or Up on the + opens it, the arrows, Home and End
   walk it, Escape closes it (and not the drawer) and gives the focus back to the +, Tab leaves it; a click elsewhere
   closes it. It is fixed in place, above the + (below it when there is no room), so a phone's scrolling foot does not
   clip it; it moves with the + when the window changes size or the foot scrolls (a phone's keyboard going away
   resizes the window as the + is tapped, so closing then would shut it at once). */
const RGC_ADD_SVG='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
function rgcAddHTML(to,pic){
  const box=to==='ally'?'rgc-ax':'rgc-x',gif=!!gifBtnHTML(to),file=pic?`<input type="file" class="rgc-file" id="rgc-file" data-box="rgc" accept="${RGC_PIC_ACCEPT}" tabindex="-1" aria-hidden="true" hidden>`:'';
  /* a duel (2026-12-19-chat-duel-pin.js), where one may be called */
  const du=to==='rgc'&&typeof rgdCan==='function'&&rgdCan();
  if(!gif&&!pic&&!du)return rgcScrBtn(box);
  const item=(attrs,ic,b,hint)=>`<button type="button" role="menuitem" class="rgc-ci rgc-addi" ${attrs} tabindex="-1"><span class="rgc-addic${ic==='GIF'?' gif-mk':''}" aria-hidden="true">${ic}</span><span class="rgc-ci-l"><b>${b}</b><span class="hint">${hint}</span></span></button>`;
  const items=[item(`data-rgc="scr" data-for="${box}"`,RGC_SCR_SVG,'In your script','The chosen words, or the line, between [[ and ]]')];
  if(gif)items.push(item(`data-gif="open" data-for="${to}"`,'GIF','GIF','Search GIPHY and send one'));
  if(pic)items.push(item('data-pic="pick" data-box="rgc"',RGC_PIC_SVG,'Picture','PNG, JPEG, WebP or GIF; or paste one'));
  if(du)items.push(item('data-rgc="duel"',RGD_SVG,'Duel','Edict, Army, Gold, best of three. @ a nation to challenge it alone'));
  const say=['script',gif&&'a GIF',pic&&'a picture',du&&'a duel'].filter(Boolean),lbl='Add '+say.slice(0,-1).join(', ')+' or '+say[say.length-1],open=RGC.add===to;
  return `<span class="rgc-addw"><button type="button" class="rgc-hb rgc-addb" id="rgc-addb-${to}" data-rgc="add" data-for="${to}" aria-haspopup="menu" aria-expanded="${open}" aria-controls="rgc-addm-${to}" aria-label="${lbl}" title="${lbl}">${RGC_ADD_SVG}</button><div class="rgc-addm" id="rgc-addm-${to}" role="menu" aria-label="Add to your line"${open?'':' hidden'}>${items.join('')}</div></span>${file}`;
}
/* where the menu opens: above the +, right edges together, or below it when the room above is too small */
function rgcAddPlace(to){
  const b=document.getElementById('rgc-addb-'+to),m=document.getElementById('rgc-addm-'+to);if(!b||!m||m.hidden)return;
  /* inside the drawer: at most as wide as it, and never past its left edge (its words wrap rather than spill over) */
  const r=b.getBoundingClientRect(),vw=document.documentElement.clientWidth||window.innerWidth,d=b.closest('#rgc-dock'),dr=d?d.getBoundingClientRect():{left:0,right:vw};
  const lo=Math.max(8,dr.left+8),hi=Math.min(vw-8,dr.right-8);m.style.maxWidth=Math.max(200,hi-lo)+'px';
  const h=m.offsetHeight,w=m.offsetWidth;
  m.style.left=Math.max(lo,Math.min(r.right-w,hi-w))+'px';
  m.style.top=(r.top-h-6>=8?r.top-h-6:Math.min(r.bottom+6,Math.max(8,(window.innerHeight||0)-h-8)))+'px';
}
function rgcAddSet(to,focus){
  RGC.add=to||'';
  for(const w of document.querySelectorAll('.rgc-addw')){
    const b=w.querySelector('[data-rgc="add"]'),m=w.querySelector('.rgc-addm'),on=!!RGC.add&&!!b&&b.dataset.for===RGC.add;
    if(b)b.setAttribute('aria-expanded',String(on));if(m)m.hidden=!on;
  }
  if(RGC.add){rgcAddPlace(RGC.add);if(focus){const m=document.getElementById('rgc-addm-'+RGC.add),i=m&&m.querySelector(focus==='last'?'.rgc-addi:last-of-type':'.rgc-addi');if(i)i.focus({preventScroll:true});}}
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  const b=t.closest('[data-rgc="add"]');
  if(b){const to=b.dataset.for||'rgc';rgcAddSet(RGC.add===to?'':to,RGC.add!==to);return;}
  /* an item: its own handler has run (registered before this one); the menu closes */
  if(t.closest('.rgc-addi')){rgcAddSet('',false);return;}
  if(RGC.add&&!t.closest('.rgc-addw'))rgcAddSet('',false);
});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.closest)return;
  if(t.dataset&&t.dataset.rgc==='add'){
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();rgcAddSet(t.dataset.for||'rgc',e.key==='ArrowUp'?'last':'first');}
    else if(e.key==='Escape'&&RGC.add){e.preventDefault();e.stopPropagation();rgcAddSet('',false);}
    return;
  }
  const m=t.closest('.rgc-addm');if(!m)return;
  const B=[...m.querySelectorAll('.rgc-addi')],i=B.indexOf(t),to=m.id.replace('rgc-addm-','');
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();rgcAddSet('',false);const x=document.getElementById('rgc-addb-'+to);if(x)x.focus({preventScroll:true});}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();const j=i<0?0:(i+(e.key==='ArrowDown'?1:B.length-1))%B.length;if(B[j])B[j].focus();}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();e.stopPropagation();const x=B[e.key==='Home'?0:B.length-1];if(x)x.focus();}
  else if(e.key==='Tab')rgcAddSet('',false);
},true);
window.addEventListener('resize',()=>{if(RGC.add)rgcAddPlace(RGC.add);});
document.addEventListener('scroll',()=>{if(RGC.add)rgcAddPlace(RGC.add);},true);
/* the foot drawn again: a menu that is gone is closed; one still there keeps its place */
rgcFoot=(f=>function(){const r=f.apply(this,arguments);try{if(RGC.add){if(!document.getElementById('rgc-addm-'+RGC.add)||!RGC.open)rgcAddSet('',false);else rgcAddPlace(RGC.add);}}catch(e){}return r;})(rgcFoot);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ADD=()=>({rgcAddHTML,rgcAddSet,rgcAddPlace,RGC});}catch(e){}
/* the drawer's head: "Need a mentor?" for a player; for a mentor, the questions waiting across the chats */
rgcHead=(f=>function(){const r=f.apply(this,arguments);try{mtrChatHead();}catch(e){}return r;})(rgcHead);
function mtrChatHead(){
  const d=RGC.dock;if(!d||d.hidden)return;const ht=d.querySelector('.rgc-ht');if(!ht)return;
  const may=mtrMay(),n=may?mtrChatQs().length:0;let b=d.querySelector('.rgc-head .rgc-mtr');
  if(OBS||S.mode!=='world'){if(b)b.remove();return;}
  const h=may?`${MENTOR_SVG}<span>Questions waiting</span><span class="rgc-mtr-n${n?' on':''}">${n}</span>`:`${MENTOR_SVG}<span>Need a mentor?</span>`;
  const hs=d.querySelector('.rgc-hside');if(b&&hs&&b.parentNode!==hs)b.remove(),b=null;
  if(!b){b=document.createElement('button');b.type='button';b.className='rgc-mtr';(hs||ht).appendChild(b);}
  b.dataset.mtr=may?'chat-q':'need';if(b._h!==h){b.innerHTML=h;b._h=h;}b.classList.toggle('on',!!(may&&n));
  if(may)b.setAttribute('aria-expanded',String(!!MTR.qOpen));else b.removeAttribute('aria-expanded');
  b.title=may?'Help questions in the chats, not yet taken':'Ask a mentor on the Get help page';
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-mtr="need"]');if(!el)return;go('gethelp');try{if(!rgcFullShown()||RGC.full)rgcOpen(false);}catch(x){}},true);
const mtrAlertOn=rc=>{try{const v=localStorage.getItem('edictum.mtr.alert.'+rc);return v==null?true:v==='1';}catch(e){return true;}};
/* the questions panel, above the lines: every question waiting, Take it and Show, and which chats alert */
function mtrChatPanel(){
  const d=RGC.dock;if(!d)return;let p=d.querySelector('.rgc-mq');
  if(!MTR.qOpen||!mtrMay()){if(p)p.remove();try{mtrChatHead();}catch(e){}return;}
  const body=d.querySelector('#rgc-body');if(!body)return;
  if(!p){p=document.createElement('section');p.className='rgc-mq mtr';p.setAttribute('aria-label','Questions waiting in the chats');body.parentNode.insertBefore(p,body);}
  const qs=mtrChatQs(),chans=[['region','The region chat',RGC.reg||REG.id]].concat(RGS.filter(C=>C!==RGM&&C!==RGA&&C!==RGK&&rgsOn(C)).map(C=>[C.reg,C.tx().The,C.reg]));
  const h=`<p class="rgc-mq-h"><b>Questions waiting</b> <span class="hint">the last day, not yet taken</span><button type="button" class="linkish small" data-mtr="tab" data-v="qs">Open the Mentor Desk</button></p>
    ${qs.length?`<ol class="rgc-mq-l">${qs.slice(0,8).map(q=>`<li><span class="rgc-hq" aria-hidden="true">!</span><span class="rgc-mq-x"><b>${esc(q.m.nm)}</b> <span class="hint">${esc(q.name)} · ${esc(rel(q.m.t))}</span><br>${esc(q.m.x.slice(0,140))}</span>
      <span class="rgc-mq-b"><button type="button" class="btn small" data-mtr="take-chat" data-rc="${esc(q.rc)}" data-id="${esc(q.m.id)}">Take it</button><button type="button" class="btn ghost small" data-mtr="show-chat" data-rc="${esc(q.rc)}" data-id="${esc(q.m.id)}">Show</button></span></li>`).join('')}</ol>`:'<p class="hint">No questions waiting. The (!) marks a line that asks for help.</p>'}
    <p class="rgc-mq-al"><span class="hint">Alert me to new questions in:</span>${chans.map(([k,l,rc])=>`<button type="button" class="chip-btn" data-mtr="chat-alert" data-rc="${esc(rc)}" aria-pressed="${mtrAlertOn(rc)}">${esc(l)}</button>`).join('')}</p>`;
  if(p._h!==h){p.innerHTML=h;p._h=h;}
  try{mtrChatHead();}catch(e){}
}
/* the tab row, for a mentor: every channel at once (wrapped, no scrolling), a (!) on each with a question waiting, and
   Alt+1…9 to jump to the first nine */
function mtrTabsMark(){rgcTabsPaint();}
/* Alt+1…9: the first nine channels, in the order the categories show them (mentors, ambassadors and staff) */
document.addEventListener('keydown',e=>{if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!RGC.open||!rgcRoam())return;const n=/^Digit([1-9])$/.exec(e.code||'');if(!n)return;
  const k=rgcFlat()[+n[1]-1];if(!k)return;e.preventDefault();rgcSetTab(k,true);});
/* every few seconds, for a mentor: a new question in a chat they asked to be alerted to is said once, and the marks follow */
setInterval(()=>{
  if(!mtrMay()||document.hidden)return;
  let qs=[];try{qs=mtrChatQs();}catch(e){return;}
  const fresh=qs.filter(q=>!MTR.seenQ.has(q.m.id));for(const q of qs)MTR.seenQ.add(q.m.id);
  if(MTR.qPrimed&&mtrOnDuty()){const f=fresh.filter(q=>mtrAlertOn(q.rc)&&mtrNow()-q.m.t<10*60e3);
    if(f.length)toastNews(f.length===1?`A question in ${f[0].name}: “${f[0].m.x.slice(0,70)}”`:`${f.length} new questions in the chats.`);}
  MTR.qPrimed=true;
  if(RGC.open){try{mtrTabsMark();mtrChatHead();if(MTR.qOpen)mtrChatPanel();}catch(e){}}
  if(S.view==='mentors'&&MTR.tab==='qs'&&fresh.length&&!mtrTyping())quietRender();
},4000);

/* ── the Community Board: help topics carry a (!), "Answered by a mentor" and Solved ── */
cbPost=(f=>function(id,d){const p=f.apply(this,arguments);try{if(p&&d){
  if(d.mh&&typeof d.mh==='object'&&typeof d.mh.nm==='string')p.mh={by:String(d.mh.by||''),nm:d.mh.nm.slice(0,80),r:['amb','mod','admin'].includes(d.mh.r)?d.mh.r:'mentor',t:Number(d.mh.t)||0};
  if(d.sv&&typeof d.sv==='object')p.sv={by:String(d.sv.by||''),nm:String(d.sv.nm||'').slice(0,80),t:Number(d.sv.t)||0};}}catch(e){}return p;})(cbPost);
function mtrCbMark(h,p,reg,full){
  if(reg==='colloquium'||!h)return h;
  const tag=/<span class="cb-tag t-help">([^<]*)<\/span>/;if(!tag.test(h))return h;
  const mark=p.sv?`<span class="chip ok mtr-cb" title="${esc(p.sv.nm?'Marked solved by '+p.sv.nm:'Solved')}">Solved</span>`
    :p.mh?`<span class="chip mtr-cb mtr-cbm" title="${esc(p.mh.nm)}">${MENTOR_SVG}Answered by ${p.mh.r==='amb'?'an ambassador':p.mh.r==='mod'?'a moderator':p.mh.r==='admin'?'the team':'a mentor'}</span>`:'';
  h=h.replace(tag,(m0,l)=>`<span class="cb-tag t-help">${p.sv?'':'<span class="cb-hq" aria-hidden="true">!</span>'}${l}</span>${mark}`);
  if(full&&!p.sv&&S.mode==='world'&&!OBS&&(mtrAmb()||p.a===myId()))
    h=h.replace('</div><h2 class="cb-ti">',`<button type="button" class="linkish small mtr-cbsv" data-mtr="board-solve" data-reg="${esc(reg)}" data-id="${esc(p.id)}">Mark it solved</button></div><h2 class="cb-ti">`);
  return h;
}
cbArticle=(f=>function(reg,p,tid){const h=f.apply(this,arguments);try{if(!tid&&p&&p.tg==='help')return mtrCbMark(h,p,reg,true);}catch(e){}return h;})(cbArticle);
cbRow=(f=>function(reg,p,o){const h=f.apply(this,arguments);try{if(p&&p.tg==='help')return mtrCbMark(h,p,reg,false);}catch(e){}return h;})(cbRow);

/* ── the bell: mentions/{uid}/m with k 'mentor' (functions/mentors.js) ── */
BELL_ACT.add('mentor');NOTIF_K.mentor='Mentor Desk';
{const g=['mentor','The Mentor Desk: help requests and their answers',['mentor']];if(!NTF_GROUPS.some(x=>x[0]==='mentor'))NTF_GROUPS.push(g);}
const MT_BELL={new:['A new help request','Open the queue'],newcomer:['A new nation has no welcome yet','See the newcomers'],assigned:['An ambassador gave you a help request','Open your requests'],reply:['The player wrote back','Open your requests'],
  answer:['A mentor answered your question','Read the answer'],thanks:['A player thanked you','See your figures'],returned:['A request went back to the queue: 12 hours without an answer','Open the queue'],
  amb:['A mentor asks the ambassadors for a second opinion','Open Second opinion'],look:['About your request to observe a nation','Open the letters'],team:['Your question went to the Edictum team','Read more']};
/* the server writes each notice's words whole (functions/mentors.js, bells); an answer says so first */
function mtrBellText(m){const w=MT_BELL[m.ev]||['The Mentor Desk'],x=String(m.x||'').slice(0,160);
  if(m.ev==='answer')return `A mentor answered your question${x?`. “${x}”`:'.'}`;
  return x||w[0]+'.';}
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{const t=now||Date.now();if(!OBS&&!ntfMuted('mentor'))
  for(const m of (CB.mnAll||[]))if(m.k==='mentor'&&typeof m.t==='number'&&t-m.t<30*DAY){const ev=String(m.ev||''),pl=ev==='answer'||ev==='team';
    r.ev.push({t:m.t,k:'mentor',kl:'Mentor Desk',go:pl?'gethelp':ev==='look'?'messages':'mentors',...(ev==='look'&&m.hr?{peer:String(m.hr)}:{}),dl:`mt:${String(m.hr||'').replace(/[^\w-]/g,'').slice(0,40)}:${ev}`,cta:(MT_BELL[ev]||[])[1]||'Open',txt:mtrBellText({...m,ev})});}
  r.ev.sort((a,b)=>b.t-a.t);}catch(e){}return r;})(notifItems);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-dl^="mt:"]');if(!el)return;
  const [,hr,ev]=el.dataset.dl.split(':');if(ev==='look'){const p=el.dataset.peer;if(p&&!dmFind(p)){e.preventDefault();e.stopImmediatePropagation();S.notifOpen=false;dmOpen(p);}return;}/* a far nation loads first */
  if(ev==='newcomer'){nwmGo(hr);return;}MTR.open=hr||'';
  MTR.tab=ev==='new'||ev==='returned'?'queue':ev==='amb'?'second':ev==='thanks'?'stats':'mine';
  if(hr)setTimeout(()=>{const c=document.getElementById('mtr-rq-'+hr);if(c){c.scrollIntoView({block:'center'});c.classList.add('flash');}},250);},true);

/* ── letters from the team about the role (mentorMail/{uid}/items, written by the server) ── */
const MT_MAIL={accepted:1,declined:1,removed:1,reminder:1,lapsed:1,motm:1,nudge:1,coach:1};
OFFICES['office-team'].about+=' And about the Mentor Desk: an application to become a mentor, the role itself, and notes from the ambassadors.';
function mtrLetter(n,l){
  const x=String(l.x||'').trim(),nm=String(l.nm||'').trim(),to=`To the government of ${n.name},\n\n`,end='\n\nThe Edictum Team';
  if(l.k==='accepted')return to+`Welcome to the Mentor Desk: your application to become an Edictum Mentor has been accepted.${x?`\n\nFrom the admin who read it: “${x}”`:''}

What changes now:
· The light blue Edictum Mentor pill stands beside your name, on your nation’s page and in the chats.
· The Mentor Desk is in your menu, under News and people. Open it and a short tour starts: five steps.
· You can write letters to nations in every region, and you can read the mentors’ chat.

What we expect of a mentor:
· Kindness first. Answer as yourself, plainly, and never make anyone feel foolish for asking.
· Take only what you can answer, and answer within a few hours. A request you have not answered in 12 hours goes back to the queue.
· Payments, accounts, bugs and reports belong to the team: send those on. Never ask anyone for a password or a code.
· You have no moderation powers. If something is wrong, report it, or ask an ambassador.
· Switch on duty when you have time, and off when you go. After 30 days away we send a reminder, and a week later the role lapses (you may apply again).

Thank you for helping.`+end;
  if(l.k==='declined')return to+`Thank you for applying to become an Edictum Mentor. We have not accepted the application this time.${x?`\n\nThe reason: “${x}”`:''}\n\nYou may apply again in 30 days, from the Get help page.`+end;
  if(l.k==='removed')return to+`You are no longer an Edictum Mentor.${x?`\n\nThe reason: “${x}”`:''}\n\nIf you think this is a mistake, write to us from the Help page.`+end;
  if(l.k==='reminder')return to+`We have not seen you on the Mentor Desk for 30 days. If you would like to stay a mentor, answer a request or switch on duty within the next week. After that the role lapses, though you may always apply again.${x?`\n\n${x}`:''}`+end;
  if(l.k==='lapsed')return to+`After 37 days away from the Mentor Desk, your mentor role has lapsed. Thank you for the help you gave. You may apply again from the Get help page whenever you like.`+end;
  if(l.k==='motm')return to+`You are Mentor of the Month${x?` for ${x}`:''}: you helped the players more than anyone. For the whole of this month the light blue pill beside your name carries a gold star, and your name stands at the top of the Mentor Desk.\n\nThank you.`+end;
  if(l.k==='nudge')return to+`A note from ${nm||'an ambassador'}, an Edictum Ambassador, about your work on the Mentor Desk${x?`:\n\n“${x}”`:'.'}\n\nYou can answer them by letter, or in the mentors’ chat.`+end;
  if(l.k==='coach')return to+`Some feedback on your first week as a mentor, from ${nm||'an ambassador'}, an Edictum Ambassador${x?`:\n\n“${x}”`:'.'}\n\nEvery new mentor gets a little. It is meant kindly, and only you can read it.`+end;
  return to+x+end;
}
DM_SOURCES.push(n=>{try{mtrListen();return MTR.mail.map(l=>({peer:'office-team',t:l.t,x:mtrLetter(n,l)}));}catch(e){return [];}});

/* ── How to play: Mentors, in Your region ── */
HELP_EXT.push({k:'mentors',t:'Mentors',body:()=>`<p><b>Mentors</b> are players who know the game well and answer other players’ questions. They wear a light blue <b>Edictum Mentor</b> pill; ambassadors, in blue, help the same way. Neither has any power over your nation.</p>
  <p>Ask from <button type="button" class="linkish" data-act="go" data-v="gethelp">Get help</button>, in the menu. When mentors are online you can ask one of them directly; otherwise your request waits for the first one free, and the bell tells you when they answer. You may have ${MT_OPEN_MAX} requests open at once. If nobody has answered within a day, your question goes to the Edictum team.</p>
  <p>In the chats, a line that asks for help (“can someone help me…”, “how do I…”) shows a <b>(!)</b>, so mentors see it; once one takes it, the line says so. On the Community Board, a topic under the Help tag shows when a mentor has answered it.</p>
  <p>Payments, your account, bugs and reports go to the Edictum team, never to a mentor. No mentor will ever ask you for a password or a code.</p>
  <p>A mentor, an ambassador or a moderator may ask to <b>observe your nation</b>, with a letter in Messages. You choose: a day, a week, or no. They see your pages as you do and can change nothing. Your letters, chats, settings and purchases stay closed to them, and so do your secrets (your armed forces, your intelligence service and what you keep classified) unless you tick that they may see them. The conversation shows when they last looked, and you can stop it there at any time.</p>
  <p><b>A new nation’s own mentor.</b> In your first three days a mentor may write you a welcome, in their own words. It opens on your screen, with a field to write back and often a gift box: half of it at once, the other half the next day. For two weeks they are your mentor, and your Nation page has a button to write to them, to ask for another mentor or to report one. In your first week with them, a mentor sends you no trade or land offers and no invitation to an alliance.</p>
  <p>Would you like to help? You can apply on the Get help page. Mentors need a linked sign-in account, and an admin reads every application.</p>`});
{const c=HELP_CH.find(x=>x[0]==='reg');if(c&&!c[2].includes('mentors')){const i=c[2].indexOf('chat');c[2].splice(i<0?c[2].length:i+1,0,'mentors');}}
for(const [k,v] of Object.entries({'Get help':'Obtenir de l’aide','Mentor Desk':'Bureau des mentors','Need a mentor?':'Besoin d’un mentor ?','Questions waiting':'Questions en attente','Take it':'Je m’en charge','On duty':'De service','Off duty':'Hors service','Mentors':'Mentors'}))if(!(k in FR_UI))FR_UI[k]=v;

/*@lazy staff*/
/* ── the admin portal: Support › Mentors (functions/admin.js mtApps, mtDecide, mtList, setMentor) ── */
function mtaLoad(force){
  const A=MTR.adm;if(A.busy||!S.isOwner)return;if(!force&&A.apps&&mtrNow()-(A.at||0)<60e3)return;
  A.busy=true;A.err='';
  Promise.all([adminRequest({op:'mtApps'}),adminRequest({op:'mtList'})]).then(([a,l])=>{
    A.apps=Array.isArray(a&&a.apps)?a.apps:[];A.done=Array.isArray(a&&(a.decided||a.done))?(a.decided||a.done):[];
    A.list=Array.isArray(l&&l.mentors)?l.mentors:[];A.month=l&&l.month&&typeof l.month==='object'?l.month:null;A.at=mtrNow();},
    e=>{A.err=(e&&e.message)||'The mentors could not be read just now.';})
    .then(()=>{A.busy=false;if(S.view==='admin-mentors')render();});
}
function mtaWaiting(){const A=MTR.adm;return A&&Array.isArray(A.apps)?A.apps.filter(a=>a&&a.st!=='accepted'&&a.st!=='declined'&&a.st!=='withdrawn').length:0;}
function mtaView(){
  const m=lzMod('mentor');if(m)return m.mtaView();
  const A=MTR.adm;if(!A.apps&&!A.busy&&!A.err)setTimeout(()=>mtaLoad(false),0);
  return admShell('admin-mentors',`<p class="eyebrow">Support</p><h1 class="display">Mentors</h1>${lzWait('mentor','the mentors page')}`);
}
ADM_VIEWS.push('admin-mentors');ADM_ICONS['admin-mentors']=NAV_ICONS.mentors;
shell=(f=>function(){if(S.view==='admin-mentors'&&S.isOwner&&!(typeof modPreview==='function'&&modPreview()))return mtaView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-mentors'&&S.view!=='admin-mentors'){MTR.adm.msg='';MTR.adm.err='';setTimeout(()=>mtaLoad(true),0);}return f.apply(this,arguments);})(go);
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.mtaF==null)return;const k=t.dataset.mtaF;MTR.adm.f[k]=t.value;
  const uid=k.replace(/^rm:/,''),ok=t.value.trim().length>=10;for(const b of document.querySelectorAll(`[data-uid="${CSS.escape(uid)}"][data-mta="${k.startsWith('rm:')?'rm-yes':'ok'}"],[data-uid="${CSS.escape(uid)}"][data-mta="no"]`))b.disabled=!!MTR.adm.busy||!ok;});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-mta]');if(!el||!S.isOwner)return;const a=el.dataset.mta,uid=el.dataset.uid||'',A=MTR.adm;
  if(a==='reload'){mtaLoad(true);return;}
  if(a==='rm'){A.f['rm:'+uid]='';render();return;}
  if(a==='rm-no'){delete A.f['rm:'+uid];render();return;}
  const run=async(d,ok)=>{if(A.busy)return;A.busy=true;A.err='';A.msg='';render();try{await adminRequest(d);A.msg=ok;}catch(x){A.err='That did not work: '+((x&&x.message)||(x&&x.code)||'unknown error');}A.busy=false;mtaLoad(true);render();};
  if(a==='ok'||a==='no'){const reason=String(A.f[uid]||'').trim();if(reason.length<10)return;run({op:'mtDecide',uid,ok:a==='ok',reason},a==='ok'?'Accepted. They have their letter, with the tour and what we expect.':'Declined. They have a letter with the reason.').then(()=>{delete A.f[uid];});return;}
  if(a==='rm-yes'){const reason=String(A.f['rm:'+uid]||'').trim();if(reason.length<10)return;run({op:'setMentor',uid,on:false,reason},'Removed. They have a letter with the reason.').then(()=>{delete A.f['rm:'+uid];});return;}
  if(a==='set'){const on=el.dataset.v==='on',reason=String(A.f['set:'+uid]||'').trim();if(reason.length<10){A.err='Give a reason of at least 10 characters.';render();return;}
    run({op:'setMentor',uid,on,reason},on?'Appointed. Everyone sees the light blue Mentor pill now, and they have their letter.':'No longer a mentor. They have a letter with the reason.').then(()=>{delete A.f['set:'+uid];});return;}
});
/* the player page: the Mentor section beside the other roles */
function adminMentorRole(p){
  const on=isMentorId(p.uid),A=MTR.adm,f=A.f['set:'+p.uid]||'',u=esc(p.uid);
  const head=`<p class="adp-role-h"><b>Mentor</b> ${on?mentorPillOf(p.uid):'<span class="chip">Not a mentor</span>'}</p>`;
  if(!S.isOwner)return `<div class="adp-role">${head}</div>`;
  return `<div class="adp-role">${head}<button type="button" role="switch" class="adp-sw" aria-checked="${on}" data-mta="set" data-v="${on?'off':'on'}" data-uid="${u}"${A.busy?' disabled':''}><span class="u-sr">${on?'Remove as mentor':'Appoint as mentor'}</span></button>
    <p class="adp-role-d">Light blue pill; answers on the Mentor Desk.</p>
    <div class="adp-role-x"><label class="lbl" for="mta-s-${u}">${on?'Why they stop':'Why you appoint them'} (a letter tells them; 10 characters or more)</label><input class="input" id="mta-s-${u}" data-mta-f="set:${u}" maxlength="600" value="${esc(f)}"></div>
    ${A.err&&S.view==='admin-players'?`<p class="err">${esc(A.err)}</p>`:A.msg&&S.view==='admin-players'?`<p class="ok">${esc(A.msg)}</p>`:''}</div>`;
}

/* the browser tests' window into the desk (test/mentors-e2e.mjs: EDICTUM_PROBE.mtr) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.mtr={MTR,may:mtrMay,amb:mtrAmb,online:()=>mtrOnline(),qs:()=>mtrChatQs().map(q=>({id:q.m.id,rc:q.rc,x:q.m.x})),isMentor:isMentorId,duty:mtrOnDuty};}catch(e){}
/*@lazy-end*/
