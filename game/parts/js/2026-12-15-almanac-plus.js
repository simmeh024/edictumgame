/* ───────── The Almanac, round two (15 December 2026; docs/almanac.md › Round two) ─────────
   The owner picked ideas 1, 2, 3, 4, 5, 6, 8, 10 and 17 from a list of 25. This part holds three of them:
   - Your own dates (1): words, a day and a time, perhaps a note and a repeat (every day, week, month or year), with a
     bell like any row (the kind 'own', on unless the player turns it off). Kept on this device (localStorage
     statehood.almo.<uid>) and with the reminders on the server (accounts op letters, step alm: own, ot), so every
     device of the account has them: the list changed last wins.
   - The Edictum team's dates (4): a live stream, maintenance, an event on Discord, a game update or anything else, in
     "The world". An admin writes them in the portal (Events › Almanac dates: the lazy page game/lazy/almadmin.js;
     adminConsole op almWorld, functions/almanac.js almWorldSave) into almWorld/now, which the game reads 20 seconds
     after it connects, and again when the Almanac is open and the copy is ten minutes old.
   - Sharing a date (17): Share, under a row of the region, an alliance, the world or the seasons (or one of the player's
     own), posts it as a card in the region chat, the World chat or an alliance's channel (cd {k:'alm', t, at, ky?, go?,
     sc?}: functions/almanac-core.js almCardIn), or starts a Board topic with a line [date: 2026-12-20 18:00 UTC · words],
     which every reader's game draws as the same card. A card counts down in the reader's own time; its bell rings the
     same row in the reader's Almanac when there is one (the key ky), or adds the date to the reader's own. */
const ALM_RP=[['','Once'],['d','Every day'],['w','Every week'],['m','Every month'],['y','Every year']];
const ALM_OWN_MAX=40,ALM_RP_N={d:7,w:9,m:3,y:2},ALM_RP_MS={d:DAY,w:7*DAY,m:28*DAY,y:365*DAY};
const ALM_TEAM={stream:['Live stream','A live stream from the developer'],maint:['Maintenance','The game may be away for a while'],discord:['Discord','An event on the Edictum Discord'],update:['Game update','A new version of Edictum'],event:['Edictum team','From the Edictum team']};
ALM_KINDS.push(['own','Your own dates','nation',1],['team','Dates from the Edictum team','world',1]);
ALM_PAGE.almanac='Almanac';
Object.assign(ALM,{own:[],ownT:0,ownLd:'',ed:null,world:null,worldAt:0,share:'',shBusy:false});

/* ── your own dates ── */
const almOwnKey=()=>{try{return 'statehood.almo.'+(myId()||'local');}catch(e){return 'statehood.almo.local';}};
function almOwnClean(a){
  return (Array.isArray(a)?a:[]).filter(o=>o&&typeof o.i==='string'&&/^[a-z0-9]{4,12}$/.test(o.i)&&typeof o.t==='string'&&o.t&&Number.isFinite(Number(o.at)))
    .map(o=>({i:o.i,t:o.t.slice(0,80),at:Math.round(Number(o.at)),...(['d','w','m','y'].includes(o.rp)?{rp:o.rp}:{}),...(typeof o.l==='string'&&o.l?{l:o.l.slice(0,120)}:{})})).slice(0,ALM_OWN_MAX);
}
function almOwnLoad(){
  const k=almOwnKey();if(ALM.ownLd===k)return;ALM.ownLd=k;let d={};
  try{d=JSON.parse(localStorage.getItem(k)||'{}')||{};}catch(e){d={};}
  ALM.own=almOwnClean(d.own);ALM.ownT=Number(d.t)||0;ALM.ed=null;ALM.cache=null;
}
function almOwnKeep(){try{localStorage.setItem(almOwnKey(),JSON.stringify({own:ALM.own,t:ALM.ownT}));}catch(e){}ALM.cache=null;}
function almOwnSave(){ALM.ownT=Date.now();almOwnKeep();almSyncSoon(1500);}
function almOwnId(){let i='';do{i=Math.random().toString(36).slice(2,10).padEnd(6,'0');}while(ALM.own.some(o=>o.i===i));return i;}
/* the j-th time of a date that repeats, on the player's own clock (a month's 31st falls on its last day) */
function almOwnAt(o,j){
  if(!j)return o.at;const d=new Date(o.at);
  if(o.rp==='d')d.setDate(d.getDate()+j);else if(o.rp==='w')d.setDate(d.getDate()+7*j);
  else{const day=d.getDate(),mo=d.getMonth()+(o.rp==='m'?j:0),y=d.getFullYear()+(o.rp==='y'?j:0);d.setFullYear(y,mo,1);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));}
  return d.getTime();
}
/* the times the Almanac shows: from a day ago to about two months ahead, a few of each repeat */
function almOwnTimes(o,now){
  if(!o.rp)return o.at>now-DAY?[o.at]:[];
  const from=now-DAY,out=[];let j=Math.max(0,Math.floor((from-o.at)/ALM_RP_MS[o.rp])-1);
  for(let g=0;g<400&&out.length<ALM_RP_N[o.rp];g++,j++){const t=almOwnAt(o,j);if(t>now+62*DAY)break;if(t>from)out.push(t);}
  return out;
}
const almRpName=rp=>(ALM_RP.find(r=>r[0]===(rp||''))||ALM_RP[0])[1];
ALM_SOURCES.push((n,now)=>{almOwnLoad();const out=[];
  for(const o of ALM.own)for(const at of almOwnTimes(o,now))out.push(almE('own:'+o.i+':'+at,at,'nation','almanac',o.t,o.l||(o.rp?almRpName(o.rp):'A date of your own'),{kd:'own',ed:o.i,ic:'almanac'}));
  return out;});
/* what the server keeps goes with the reminders; what it kept comes back when the game starts (the newer list wins) */
almSyncMore=(f=>function(){const b=f.apply(this,arguments)||{};almOwnLoad();return ALM.ownT?{...b,own:ALM.own,ot:ALM.ownT}:b;})(almSyncMore);
almHelloMore=(f=>function(d){f.apply(this,arguments);almOwnLoad();
  if(d&&Array.isArray(d.own)&&Number(d.ot)>ALM.ownT){ALM.own=almOwnClean(d.own);ALM.ownT=Number(d.ot);almOwnKeep();return true;}return false;})(almHelloMore);

/* ── the Edictum team's dates ── */
function almTeamClean(a){
  return (Array.isArray(a)?a:[]).filter(x=>x&&typeof x.i==='string'&&ALM_TEAM[x.k]&&typeof x.t==='string'&&Number.isFinite(Number(x.at))).slice(0,20)
    .map(x=>({i:x.i.slice(0,12),k:x.k,t:x.t.slice(0,80),l:typeof x.l==='string'?x.l.slice(0,160):'',at:Number(x.at),e:Number(x.e)>Number(x.at)?Number(x.e):0,u:typeof x.u==='string'&&/^https:\/\/[^\s"<>]+$/.test(x.u)?x.u:''}));
}
function almWorldSet(e){ALM.world={e:almTeamClean(e)};ALM.worldAt=Date.now();ALM.cache=null;}
function almWorldGet(now){
  if(ALM.worldAt&&(now-ALM.worldAt<10*60000||S.view!=='almanac'))return;
  if(S.mode!=='world'||OBS||!S.db||typeof S.db.doc!=='function')return;ALM.worldAt=now;
  try{Promise.resolve(S.db.doc('almWorld/now').get()).then(s=>{const d=s&&s.exists?s.data()||{}:{};almWorldSet(d.e);ALM.worldAt=now;if(S.view==='almanac')render();},()=>{});}catch(e){}
}
ALM_SOURCES.push((n,now)=>{if(S.view==='almanac')almWorldGet(now);const W=ALM.world,out=[];if(!W)return out;
  for(const x of W.e){const K=ALM_TEAM[x.k];
    if(x.at>now-DAY)out.push(almE('team:'+x.i+':'+x.at,x.at,'world','almanac',x.t,x.l||K[1],{kd:'team',team:x.k,url:x.u,ic:'almanac'}));
    if(x.e&&x.e>now&&x.at<=now)out.push({span:true,k:'teamspan:'+x.i,a:x.at,b:x.e,sc:'world',go:'almanac',t:x.t,l:K[0].toLowerCase()});}
  return out;});
connect=(f=>async function(){const r=await f.apply(this,arguments);setTimeout(()=>{try{almWorldGet(Date.now());}catch(e){}},20000);return r;})(connect);

/* ── the page: a button to add a date, its form above the list, Edit and Share under a row ── */
const almPad=v=>String(v).padStart(2,'0');
const almIsoDay=d=>`${d.getFullYear()}-${almPad(d.getMonth()+1)}-${almPad(d.getDate())}`,almHm=d=>`${almPad(d.getHours())}:${almPad(d.getMinutes())}`;
almAddBtn=()=>`<button type="button" class="btn small alm-add" data-act="alm-own-new" aria-expanded="${!!(ALM.ed&&!ALM.ed.i)}">+ Add a date</button>`;
/* the form's heading, a choice of who sees it and its last line (part 2, 2026-12-15-almanac-rsvp.js, adds events for an
   alliance or the region: E.w) */
function almFormHead(E){return E.i?'Change your date':'A date of your own';}
function almFormWho(E){return '';}
function almFormHint(E){return `Only you see your own dates. They are in your own time (${esc(almZone().txt)}), come with a bell, and reach your other devices too.`;}
function almOwnForm(){
  const E=ALM.ed;if(!E)return '';
  return `<section class="alm-card alm-of" aria-labelledby="alm-of-h"><h2 id="alm-of-h" class="alm-h2">${almFormHead(E)}</h2>
    <form class="alm-ofg" data-alm-form="own"><label class="alm-ofw">What<input class="input" id="alm-of-t" maxlength="80" required value="${esc(E.t)}" placeholder="Raise taxes again, a summit with a neighbour…"></label>${almFormWho(E)}
    <label>Day<input class="input" type="date" id="alm-of-d" required value="${esc(E.d)}"></label>
    <label>Time<input class="input" type="time" id="alm-of-h" required value="${esc(E.h)}"></label>
    ${E.w?'':`<label>Repeat<select class="input" id="alm-of-rp">${ALM_RP.map(([k,l])=>`<option value="${k}"${E.rp===k?' selected':''}>${l}</option>`).join('')}</select></label>`}
    <label class="alm-ofw">A note, if you like<input class="input" id="alm-of-l" maxlength="${E.w?160:120}" value="${esc(E.l)}"></label>
    ${E.err?`<p class="err alm-ofw" role="alert">${esc(E.err)}</p>`:''}
    <p class="alm-ofb alm-ofw"><button type="submit" class="btn small"${E.busy?' disabled':''}>${E.i?'Save':'Add it'}</button><button type="button" class="btn ghost small" data-act="alm-own-x">Cancel</button>${E.i?`<button type="button" class="btn ghost small alm-del" data-act="${E.w?'alm-ev-del':'alm-own-del'}" data-i="${esc(E.i)}"${E.busy?' disabled':''}>Remove it</button>`:''}</p>
    <p class="hint alm-ofw">${almFormHint(E)}</p></form></section>`;
}
almTop=(f=>function(now){return almOwnForm()+f.apply(this,arguments);})(almTop);
/* the four cards at the top take the next time of a date that repeats, not four of it */
almNext4=(f=>function(ev,now){const seen=new Set();return f.call(this,ev.filter(x=>{if(!x.ed||x.at<=now)return true;if(seen.has(x.ed))return false;seen.add(x.ed);return true;}),now);})(almNext4);
const almShareable=x=>!x.span&&(!!x.ed||!!x.team||['region','alliance','world','season'].includes(x.sc));
const almShareBtn=x=>`<button type="button" class="linkish" data-act="alm-share" data-k="${esc(x.k)}" aria-expanded="${ALM.share===x.k}">Share</button>`;
almLinks=(f=>function(x,past){
  if(x.ed)return `<button type="button" class="linkish" data-act="alm-own-ed" data-i="${esc(x.ed)}">Edit</button>${past?'':' · '+almShareBtn(x)}`;
  const base=x.url?`<a class="linkish" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${x.team==='discord'?'Open Discord':'Open the link'} ›</a>`:x.team?'':f.apply(this,arguments);
  return base+(!past&&almShareable(x)?(base?' · ':'')+almShareBtn(x):'');})(almLinks);
/* where a date may go: the region's chat, the World chat, each alliance's channel, a new topic on the Board */
function almShareTo(){
  const t=[];if(S.mode!=='world'||OBS)return t;
  const reg=(S.nation&&S.nation.reg)||(REG&&REG.id)||'',R=REG_BY_ID[reg];if(reg)t.push(['rc',reg,(R&&R.name?R.name:'The region')+' chat']);
  t.push(['rc','world','World chat']);
  try{for(const A of alMineAll())if(A&&A.id)t.push(['al',A.id,(A.name||'Your alliance')+' channel']);}catch(e){}
  t.push(['cb','','A new Board topic']);return t;
}
function almSharePanel(x){
  const T=almShareTo();
  return `<li class="alm-shr ${almSc(x)}"><span class="alm-shl">Share “${esc(x.t)}” in</span><span class="alm-shb">${T.length?T.map(([w,id,l])=>`<button type="button" class="btn small ghost" data-act="alm-shto" data-w="${w}" data-id="${esc(id)}" data-k="${esc(x.k)}"${ALM.shBusy?' disabled':''}>${esc(l)}</button>`).join(''):'<span class="hint">Sharing needs the online game.</span>'}<button type="button" class="linkish" data-act="alm-share" data-k="${esc(x.k)}">Cancel</button></span></li>`;
}
almRow=(f=>function(x,now){const h=f.apply(this,arguments);return ALM.share===x.k&&x.at>now?h+almSharePanel(x):h;})(almRow);
/* the card a row becomes: its words and time; the key for the readers' own Almanacs (not for one of the player's own) */
function almCardFrom(x){return {k:'alm',t:String(x.t).slice(0,100),at:x.at,...(x.ed?{}:{ky:x.k}),...(x.go&&x.go!=='almanac'?{go:x.go}:{}),sc:x.sc};}
/* a card posted in a chat: the region's or the World chat (rc and its id) or an alliance's channel (al) */
async function almPostCard(w,id,cd){const words='Almanac: '+cd.t;
  if(w==='rc'){await rgcCivic({op:'rcPost',reg:id,x:words,cd,rk:rgwRank(),rkn:RK_MARK_VER});achPend('rch');}
  else{await alReq({op:'alPost',aid:id,x:words,cd});achPend('rch');}
}
async function almShareSend(w,id,k){
  const x=(ALM.cache&&ALM.cache.r.ev||[]).find(e=>e.k===k);if(!x||ALM.shBusy)return;
  const cd=almCardFrom(x);
  if(w==='cb'){almShareBoard(x);return;}
  ALM.shBusy=true;render();
  try{
    await almPostCard(w,id,cd);
    ALM.share='';toast(w==='al'?'Shared in your alliance’s channel.':id==='world'?'Shared in the World chat.':'Shared in the region’s chat.');
  }catch(e){toast(alErrText(e));}
  finally{ALM.shBusy=false;render();}
}
function almShareBoard(x){
  if(typeof CB!=='object'||!CB)return;const iso=new Date(x.at).toISOString().slice(0,16).replace('T',' ');
  const reg=(S.nation&&S.nation.reg)||(REG?REG.id:'');
  CB.f={reg:cbBoardOk(reg)?reg:REG?REG.id:'',ti:String(x.t).slice(0,120),x:`[date: ${iso} UTC · ${String(x.t).slice(0,100)}]\n\n`,tg:'general'};CB.form=true;ALM.share='';
  try{cbCloseTopic();}catch(e){}
  if(S.view!=='community'){try{uxOpen('community',null,'#cb-nf');}catch(e){go('community');}}else render();
}

/* ── the card, in a chat line (rgcCardOf / rgcCardHTML, like /help's) or a Board post ([date: …]) ── */
function almCardOf(c){
  const at=Number(c.at),t=typeof c.t==='string'?c.t.slice(0,100):'';if(!t||!Number.isFinite(at))return null;
  return {k:'alm',t,at,...(typeof c.ky==='string'&&/^[a-z0-9][\w:.-]{0,79}$/i.test(c.ky)?{ky:c.ky}:{}),...(typeof c.go==='string'&&/^[a-z][a-z0-9-]{0,24}$/.test(c.go)?{go:c.go}:{}),...(ALM_SCOPES.includes(c.sc)?{sc:c.sc}:{})};
}
/* whether the reader has it already: the same row with a bell, or a date of their own at that time with those words */
function almCardMine(c,now){
  if(!S.nation)return '';let ev=[];try{almLoad();ev=almAll(S.nation,now).ev;}catch(e){}
  const x=c.ky&&ev.find(e=>e.k===c.ky);if(x&&almOn(x))return 'In your Almanac, with a bell';
  return ALM.own.some(o=>o.t===c.t&&almOwnTimes(o,now).includes(c.at))?'In your Almanac':'';
}
function almCardHTML(c){
  const now=Date.now(),past=c.at<=now,sc=ALM_SCOPES.includes(c.sc)?c.sc:'world',mine=past?'':almCardMine(c,now);
  const page=c.go&&ALM_PAGE[c.go]?`<button type="button" class="linkish" data-act="alm-go" data-v="${esc(c.go)}">${esc(ALM_PAGE[c.go])} ›</button>`:'';
  return `<div class="rgc-cd alm-cd alm-${sc}"><p class="rgc-cd-t">From the Almanac</p><p class="rgc-cd-big">${esc(c.t)}</p>
    <p class="alm-cdw"><time datetime="${new Date(c.at).toISOString()}" title="${almUtc(c.at)}">${almDayTag(c.at)}, ${fmtTime(c.at)}</time> · <b>${past?'gone by':esc(almIn(c.at,now))}</b></p>
    ${past?'':`<p class="alm-cdb">${mine?`<span class="hint">${mine}</span>`:S.nation?`<button type="button" class="btn small" data-act="alm-cdadd" data-t="${esc(c.t)}" data-at="${c.at}" data-ky="${esc(c.ky||'')}">Remind me</button>`:''}${page}</p>`}</div>`;
}
function almCardAdd(t,at,ky){
  const now=Date.now();if(!S.nation||!(at>now))return;almLoad();almOwnLoad();
  let ev=[];try{ev=almAll(S.nation,now).ev;}catch(e){}
  const x=ky&&ev.find(e=>e.k===ky);
  if(x){if(!almOn(x))almBell(ky);toast('Your Almanac will remind you: '+x.t+'.');return;}
  if(ALM.own.length>=ALM_OWN_MAX){toast(`You have ${ALM_OWN_MAX} dates of your own already. Remove one first.`);return;}
  ALM.own=ALM.own.concat({i:almOwnId(),t:String(t).slice(0,80),at:Math.round(at)});almOwnSave();render();toast('Added to your Almanac, with a bell.');
}
rgcCardOf=(f=>function(c){if(c&&c.k==='alm')return almCardOf(c);return f.apply(this,arguments);})(rgcCardOf);
rgcCardHTML=(f=>function(c,m,nm){if(c&&c.k==='alm')return almCardHTML(c);return f.apply(this,arguments);})(rgcCardHTML);
/* a Board line that is only [date: YYYY-MM-DD HH:MM UTC · words] */
const ALM_BD_RE=/^\[\s*date\s*:\s*(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})\s*(?:UTC|Z)?\s*(?:[·|—–-]\s*([^\]]{1,100}?))?\s*\]?$/i;
function almBdOf(l){const m=ALM_BD_RE.exec(String(l||'').trim());if(!m)return null;const at=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);return Number.isFinite(at)?{k:'date',at,t:(m[6]||'').trim()||'A date'}:null;}
cbEmbedOf=(f=>function(l){return almBdOf(l)||f.apply(this,arguments);})(cbEmbedOf);
cbEmbedHTML=(f=>function(E,p){if(E&&E.k==='date')return almCardHTML({k:'alm',t:E.t,at:E.at});return f.apply(this,arguments);})(cbEmbedHTML);

/* ── the buttons ── */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="alm-"]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='alm-own-new'){almLoad();almOwnLoad();if(ALM.ed&&!ALM.ed.i){ALM.ed=null;render();return;}const t=new Date(Date.now()+3600e3);t.setMinutes(0,0,0);
    ALM.ed={i:'',t:'',d:almIsoDay(t),h:almHm(t),rp:'',l:'',err:''};render();setTimeout(()=>{const i=document.getElementById('alm-of-t');if(i)try{i.focus();}catch(err){}},30);return;}
  if(a==='alm-own-ed'){almOwnLoad();const o=ALM.own.find(x=>x.i===el.dataset.i);if(!o)return;const t=new Date(o.at);
    ALM.ed={i:o.i,t:o.t,d:almIsoDay(t),h:almHm(t),rp:o.rp||'',l:o.l||'',err:''};render();setTimeout(()=>{const i=document.getElementById('alm-of-t');if(i)try{i.focus();i.scrollIntoView({block:'center'});}catch(err){}},30);return;}
  if(a==='alm-own-x'){ALM.ed=null;render();return;}
  if(a==='alm-own-del'){ALM.own=ALM.own.filter(o=>o.i!==el.dataset.i);ALM.ed=null;almOwnSave();render();toast('Your date is removed.');return;}
  if(a==='alm-share'){ALM.share=ALM.share===el.dataset.k?'':el.dataset.k;render();return;}
  if(a==='alm-shto'){almShareSend(el.dataset.w,el.dataset.id||'',el.dataset.k);return;}
  if(a==='alm-cdadd'){almCardAdd(el.dataset.t||'',+el.dataset.at,el.dataset.ky||'');return;}
});
document.addEventListener('input',e=>{const el=e.target;if(!ALM.ed||!el||!el.id||el.id.slice(0,7)!=='alm-of-')return;const f=el.id.slice(7);if(['t','d','h','rp','l'].includes(f))ALM.ed[f]=el.value;});
document.addEventListener('change',e=>{const el=e.target;if(ALM.ed&&el&&el.id==='alm-of-rp')ALM.ed.rp=el.value;});
document.addEventListener('submit',e=>{const fm=e.target;if(!fm||!fm.dataset||fm.dataset.almForm!=='own')return;e.preventDefault();const E=ALM.ed;if(!E||!S.nation||E.w)return;almOwnLoad();
  const t=String(E.t||'').replace(/\s+/g,' ').trim().slice(0,80),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(E.d||''),h=/^(\d{2}):(\d{2})$/.exec(E.h||'');
  const at=m&&h?new Date(+m[1],+m[2]-1,+m[3],+h[1],+h[2]).getTime():NaN,now=Date.now(),rp=['d','w','m','y'].includes(E.rp)?E.rp:'';
  E.err=!t?'Give it a few words.':!(at>0)?'Choose a day and a time.':!rp&&at<=now?'Choose a time still to come.':at>now+2*365*DAY?'Choose a day within the next two years.':!E.i&&ALM.own.length>=ALM_OWN_MAX?`You have ${ALM_OWN_MAX} dates of your own. Remove one first.`:'';
  if(E.err){render();return;}
  const l=String(E.l||'').replace(/\s+/g,' ').trim().slice(0,120),o={i:E.i||almOwnId(),t,at,...(rp?{rp}:{}),...(l?{l}:{})};
  ALM.own=E.i?ALM.own.map(x=>x.i===E.i?o:x):ALM.own.concat(o);ALM.ed=null;almOwnSave();render();toast(E.i?'Your date is changed.':'Your date is in the Almanac, with a bell.');});

/* ── the portal: Events › Almanac dates (its page is the lazy file game/lazy/almadmin.js) ── */
ADM_VIEWS.push('admin-almanac');
ADM_ICONS['admin-almanac']=NAV_ICONS.almanac;
LZ_API.almadmin=()=>({S,ALM_TEAM,esc,render:(...a)=>render(...a),toast,adminRequest,adminTime,cagZone,cagZoneMs,cagZoneInput,cagUtc,almWorldSet:e=>almWorldSet(e)});
shell=(f=>function(){if(S.view==='admin-almanac'&&S.isOwner){const m=lzMod('almadmin');return admShell('admin-almanac',m?m.view():`<header class="vh"><p class="eyebrow">Events</p><h1>Almanac dates</h1></header>${lzWait('almadmin','the Almanac’s dates')}`);}return f.apply(this,arguments);})(shell);

/* for the browser checks (EDICTUM_PROBE, as in 2026-12-14-almanac.js) */
if(typeof window.EDICTUM_PROBE==='function'&&window.EDICTUM_PROBE.ALM)try{Object.assign(window.EDICTUM_PROBE.ALM,{card:almCardHTML,bd:almBdOf,world:almWorldSet,own:()=>ALM.own});}catch(e){}
for(const [k,v] of Object.entries({'+ Add a date':'+ Ajouter une date','A date of your own':'Une date à vous','Change your date':'Modifier votre date','Add it':'L’ajouter','Remove it':'La supprimer','Share':'Partager',
  'From the Almanac':'De l’Almanach','Remind me':'Me le rappeler','Your own dates':'Vos propres dates','Dates from the Edictum team':'Les dates de l’équipe d’Edictum','A new Board topic':'Un nouveau sujet sur le Forum',
  'World chat':'Chat mondial','Once':'Une fois','Every week':'Chaque semaine','Every month':'Chaque mois','Every year':'Chaque année'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
