/* ───────── observing a nation with its player's permission (1 January 2027; docs/observe.md) ─────────
   The owner asked (1 January 2027) that mentors and ambassadors can look at a player's nation themselves, once the player
   says yes: they ask in Messages, they only look, and letters stay out of it. Moderators and admins have the same button
   (a moderator can do what an ambassador can); an admin's own "View as player" asks nobody and stays as it was.

   In Messages: a button in the conversation asks (lookAsk, functions/looks.js), and a letter with a card tells the player
   (attachment k 'look': id the permission, c when it was asked). The card allows it for a day or a week, or says no; a no
   stops nothing but this request. What goes on is one document the two of them read, looks/{by~to}, heard only while
   their conversation is open (lookFollow), and shown in a strip above the letters, where either of them ends it.

   Looking: the tab reloads into the player view (PV) with PV.look, LOOK. There the server is asked first and every five
   minutes after, the permission is listened to, and the page closes by itself when it ends. Nothing can be done (every PV
   guard holds), nothing of the player's own half is read (src/shim.js, looking), and only LOOK_PAGES are drawn. What the
   player did not tick, their secrets, stays closed: the army, the spies' work (taken out of the record, lookClean) and
   every topic the player keeps classified (lookHid), pages and figures alike. A nation's record is public data, so this is
   the game's secrecy and not the database's, as classified topics are. */
const LK={subs:new Map(),busy:'',ask:'',why:'',err:'',sec:{}};
const LKV={by:'',until:0,sec:false,over:'',off:null,at:0};
DM_ATT.look='Asks to observe your nation';
/* ── the two sides of a permission, in a conversation ── */
const lookIdOf=(by,to)=>by+'~'+to;
function lookSt(v,now=Date.now()){return !v?'':v.st==='yes'?(num0(v.until)>now?'yes':'end'):v.st;}
const lookWho=r=>r==='amb'?'an Edictum Ambassador':r==='mod'?'an Edictum Moderator':r==='admin'?'of the Edictum team':'an Edictum Mentor';
/* listen to the documents of the open conversation, and to nothing else */
function lookFollow(ids){
  for(const [id,s] of LK.subs)if(!ids.includes(id)){try{s.off&&s.off();}catch(e){}LK.subs.delete(id);}
  for(const id of ids){if(LK.subs.has(id)||!S.db)continue;const s={v:null,ready:false,off:null};LK.subs.set(id,s);
    try{s.off=S.db.doc('looks/'+id).as('mentor.look-letter').onSnapshot(d=>{s.v=d.exists?d.data()||null:null;s.ready=true;if(S.view==='messages')quietRender();},()=>{LK.subs.delete(id);});}catch(e){LK.subs.delete(id);}}
}
const lookDoc=id=>{const s=LK.subs.get(id);return s&&s.ready?s:null;};
function lookBtn(peer){
  if(!mtrMay()||dmBlocked(peer))return '';const s=lookDoc(lookIdOf(myId(),peer));if(!s)return '';
  const st=lookSt(s.v);if(st==='yes')return `<button type="button" class="btn small look-b" data-act="look-open" data-id="${esc(peer)}"${LK.busy?' disabled':''}>Observe</button>`;
  return st==='ask'?'':`<button type="button" class="btn ghost small look-b" data-act="look-ask" data-id="${esc(peer)}" aria-expanded="${LK.ask===peer}">Ask to observe</button>`;
}
/* under the name: what runs between the two of them now, or the question before it is asked. all: the letters shown */
function lookStrip(peer,name,all){
  const me=myId(),mine=mtrMay(),ids=[];
  if(mine)ids.push(lookIdOf(me,peer));if(mtrRoleOf(peer)||all.some(m=>m.a&&m.a.k==='look'&&!m.mine))ids.push(lookIdOf(peer,me));
  if(S.mode==='world')setTimeout(()=>{if(S.view==='messages'&&S.msgPeer===peer)lookFollow(ids);},0);
  const nm=esc(name),line=(h,b)=>`<div class="look-strip"><p>${h}</p>${b?`<div class="row">${b}</div>`:''}</div>`,
    end=(id,l)=>`<button type="button" class="linkish small" data-act="look-end" data-id="${esc(id)}"${LK.busy?' disabled':''}>${l}</button>`;
  let h='';
  const a=mine&&lookDoc(lookIdOf(me,peer)),b=lookDoc(lookIdOf(peer,me)),as=a?lookSt(a.v):'',bs=b?lookSt(b.v):'';
  if(as==='yes')h+=line(`You may observe ${nm} until ${esc(dmClock(a.v.until))}. ${a.v.sec?'Their secret parts are open to you.':'Their secret parts stay closed.'}`,end(a.v.by+'~'+a.v.to,'Give it back'));
  else if(as==='ask')h+=line(`You asked to observe ${nm}. They have not answered yet.`,end(a.v.by+'~'+a.v.to,'Take the request back'));
  else if(a&&LK.ask===peer)h+=`<form class="look-strip look-ask" id="look-form" data-id="${esc(peer)}"><p><b>Ask ${nm} to let you observe their nation?</b> They get a letter and choose: a day, a week, or no. You see their pages as they do and change nothing. Their letters, chats, settings and purchases stay closed, and their secret parts too unless they allow them.</p>
    <label class="lbl" for="look-why">What would you like to look at? (optional)</label><input class="input" id="look-why" maxlength="300" autocomplete="off" value="${esc(LK.why)}">
    <div class="row"><button class="btn small" type="submit"${LK.busy?' disabled':''}>Send the request</button><button type="button" class="btn ghost small" data-act="look-ask-no">Cancel</button></div></form>`;
  if(bs==='yes')h+=line(`${nm} may observe your nation until ${esc(dmClock(b.v.until))}. ${b.v.sec?'You opened your secret parts to them.':'Your secret parts stay closed to them.'} ${num0(b.v.last)?`Last looked ${esc(rel(b.v.last))}.`:'They have not looked yet.'}`,end(b.v.by+'~'+b.v.to,'Stop it now'));
  return h+(LK.err&&(a||b)?`<p class="err">${esc(LK.err)}</p>`:'');
}
/* the card under the letter: the player's answer, or what became of the request */
function lookCard(a,from,mine){
  const box=(t,body,acts)=>`<div class="dm-att-c look-card"><p class="dm-att-k">Observing a nation</p><p class="dm-att-t">${t}</p>${body?`<p class="hint">${body}</p>`:''}${acts||''}</div>`;
  const me=myId(),id=String(a.id||''),s=lookDoc(id),nm=esc(nameOf(from));
  if(id.split('~')[0]!==from)return '';
  if(!s)return box(mine?'You asked to observe their nation':`${nm} asks to observe your nation`,'','');
  const v=s.v,st=lookSt(v);
  if(!v||num0(v.t)!==a.c)return box('An earlier request','It no longer needs an answer.','');
  if(st==='yes')return box('Allowed',`Until ${esc(dmClock(v.until))}.`,'');
  if(st==='no')return box(mine?'They said no':'You said no',mine?'You can ask again if it was a mistake.':'They can ask again.','');
  if(st==='end')return box('Over','The permission has ended.','');
  if(mine||v.to!==me)return box('You asked to observe their nation','Waiting for an answer.','');
  const cls=clsOf(S.nation).map(k=>CLS_BY[k].n.toLowerCase()).filter(w=>w!=='armed forces'),dis=LK.busy?' disabled':'',
    b=(k,l,g)=>`<button type="button" class="btn${g?' ghost':''} small" data-act="look-answer" data-id="${esc(from)}" data-v="${k}"${dis}>${l}</button>`;
  return box(`${nm}, ${lookWho(v.r)}, asks to observe your nation`,'They would see your pages as you do: your edicts, cities, money, trade, map and research. They can change nothing, and your letters, chats, settings and purchases stay closed to them. You can stop it at any time, here in this conversation.',
    `<label class="look-sec"><input type="checkbox" data-look-sec="${esc(from)}"${LK.sec[from]?' checked':''}> <span>Show them my secret parts too: my armed forces, my intelligence service${cls.length?' and what I keep classified ('+esc(cls.join(', '))+')':''}</span></label>
    <div class="row">${b('1','Allow for a day')}${b('7','Allow for a week')}${b('0','No',1)}</div>`);
}
dmAttCard=(f=>function(a,from,mine){return a&&a.k==='look'?lookCard(a,from,mine):f.apply(this,arguments);})(dmAttCard);
dmAttOpen=(f=>function(a,m){return a&&a.k==='look'?!m.mine:f.apply(this,arguments);})(dmAttOpen);
async function lookDo(key,d,then){
  if(LK.busy)return;LK.busy=key;LK.err='';render();let r=null;
  try{r=await mtrCall(d);}catch(e){LK.err=(e&&e.message)||'That did not work. Try again in a moment.';}
  LK.busy='';if(r&&then)then(r);render();
}
/* the letter that carries a request, sent beside whatever the writer has in their draft */
function lookLetter(peer,r,why){
  /* the writer may have opened another conversation since: theirs, and the draft left in this one, come back after */
  const keep=[S.msgPeer,S.msgDraft,S.dmCompose],was=keep[0]===peer?null:dmDrafts()[peer],them=nameOf(peer);S.msgPeer=peer;
  S.msgDraft=`To the government of ${them},\n\nMay I observe your nation? I would see your pages as you see them and could change nothing, so I can help you better. Your letters, chats and purchases stay closed to me, and your secrets too unless you allow them.${why?`\n\nWhat I would like to look at: ${why}`:''}\n\nYou answer in the card under this letter.`;
  S.dmCompose={a:{k:'look',id:r.id,c:r.t}};sendDm();[S.msgPeer,S.msgDraft,S.dmCompose]=[keep[0],keep[1]||'',keep[2]||{}];if(was)dmDrafts()[peer]=was;dmDraftKeep();
}
function lookGo(peer){lookDo('open',{op:'lookOpen',to:peer},r=>{
  if(!REG_BY_ID[r.reg]){LK.err='Their region could not be found.';return;}
  pvEnter(peer,r.reg,true);});}
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='look-form')return;e.preventDefault();
  const peer=e.target.dataset.id,f=document.getElementById('look-why'),why=String(f?f.value:'').replace(/\s+/g,' ').trim().slice(0,300);LK.why=why;
  lookDo('ask',{op:'lookAsk',to:peer},r=>{LK.ask='';LK.why='';if(!r.already){lookLetter(peer,r,why);toast(`The request goes to ${nameOf(peer)} with a letter.`);}});});
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.lookSec;if(k)LK.sec[k]=!!e.target.checked;});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="look-"]');if(!el)return;const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='look-ask'){LK.ask=LK.ask===id?'':id;LK.err='';render();const f=document.getElementById('look-why');if(f)f.focus();}
  else if(a==='look-ask-no'){LK.ask='';LK.err='';render();}
  else if(a==='look-open')lookGo(id);
  else if(a==='look-end')lookDo('end',{op:'lookEnd',id},()=>toast('The permission to observe has ended.'));
  else if(a==='look-answer'){const d=+el.dataset.v;lookDo('answer',{op:'lookAnswer',by:id,ok:d>0,days:d,sec:!!LK.sec[id]},()=>{delete LK.sec[id];toast(d?`${nameOf(id)} may observe your nation for ${d===1?'a day':'a week'}.`:`You said no to ${nameOf(id)}.`);});}
});

/* ── looking: which pages open, and what stays closed ── */
/* the pages a look opens: '' always, '*' with the secret parts only, else closed while one of these topics is classified.
   A page that is not here stays closed: messages, every chat and board, the shop, settings, the staff's pages. The new
   Armed Forces (the Citadel Ares pages) are not here either: their records are read by their own player alone */
const LOOK_PAGES={nation:'',map:'',issues:'leg',stories:'leg',almanac:'leg',cities:'cit',provinces:'prv',diplomacy:'',trade:'trd eco',exchange:'eco cu',government:'eco cab',research:'',space:'sp',explore:'',atlas:'',
  airroutes:'',greatmap:'',gateway:'',games:'',wonder:'',museum:'',achievements:'',passport:'',census:'',ranking:'',stats:'',region:'',visit:'',world:'',dispatch:'',assembly:'',help:'',intel:'*',war:'*'};
function lookHid(k){return LOOK&&!LKV.sec&&(k==='mil'||!!S.nation&&clsRaw(S.nation).includes(k));}
/* why a page stays closed: '' for an open one */
function lookShut(v){
  if(!LOOK)return '';const t=Object.hasOwn(LOOK_PAGES,v)?LOOK_PAGES[v]:null;if(t===null)return 'never';
  if(t==='*')return LKV.sec?'':'secret';return t&&t.split(' ').some(lookHid)?'secret':'';
}
function lookClosed(why){const nm=esc(S.nation&&S.nation.name||'This nation');
  return `<div class="empty look-shut"><p class="empty-h">This page stays closed</p><p>${why==='secret'?`${nm} did not open its secret parts to you.`:'Letters, chats, settings, purchases and the staff’s pages are not part of observing a nation.'}</p><button type="button" class="btn ghost small" data-act="go" data-v="nation">To the Nation page</button></div>`;}
/* what a nation's spies did and know, left out of the record before it is read */
const LOOK_SPY=['spy','intel','ifl','cvIn','cvEx','cvJ','mh'];
function lookClean(raw){const d={...raw};for(const k of ['dm','seenDm','dmx','anthD','anthP','cup'].concat(LKV.sec?[]:LOOK_SPY))delete d[k];return d;}
function lookOver(msg){
  if(LKV.over)return;LKV.over=msg||'The permission to observe this nation has ended.';if(LKV.off)try{LKV.off();}catch(e){}LKV.off=null;
  S.pvErr=LKV.over;S.nation=null;render();
}
/* the server first: may this account look now, until when, and at the secret parts? */
async function lookStart(db,uid){
  LKV.by=uid;S.isOwner=S.isMod=S.isDesk=S.isAmb=S.frRole=S.frVet=S.frAdmin=false;
  try{const r=await mtrCall({op:'lookOpen',to:PV.uid});LKV.until=num0(r.until);LKV.sec=r.sec===true;LKV.at=Date.now();}
  catch(e){lookOver((e&&e.message)||'The permission could not be checked. Try again in a moment.');return false;}
  const drop=(L,ks)=>{for(const k of ks){const i=L.findIndex(t=>t[0]===k);if(i>=0)L.splice(i,1);}};
  drop(DP_TABS,LKV.sec?['alliance']:['alliance','wars']);if(!LKV.sec)drop(NV_TABS,['war']);
  try{LKV.off=db.doc('looks/'+lookIdOf(uid,PV.uid)).as('mentor.look').onSnapshot(d=>{const v=d.exists?d.data():null;if(v&&lookSt(v)!=='yes')lookOver(v.eb===v.to?`${v.tnm||'This nation'} has ended your permission to observe it.`:'');},()=>{});}catch(e){}
  setInterval(lookTick,20e3);return true;
}
function lookTick(){
  const now=Date.now();if(LKV.over)return;if(now>=LKV.until)return lookOver('');
  if(now-LKV.at<5*60e3||document.hidden)return;LKV.at=now;
  mtrCall({op:'lookOpen',to:PV.uid,still:true}).then(r=>{LKV.until=num0(r.until);},e=>{if(/^(look_|mt_|banned|permission)/.test(String(e&&e.code||'')))lookOver(e.message);});
}
if(LOOK){
  document.documentElement.classList.add('looking');
  clsOf=(f=>function(n){const c=f.apply(this,arguments);return lookHid('mil')&&n&&n===S.nation&&!c.includes('mil')?['mil',...c]:c;})(clsOf);
  clsSeen=(f=>function(x){return x&&x.me&&!x.npc&&!LKV.sec?{ok:false}:f.apply(this,arguments);})(clsSeen);
  clsWhy=(f=>function(x){return x&&x.me?`${esc(x.n.name)} did not open its secret parts to you.`:f.apply(this,arguments);})(clsWhy);
  mainView=(f=>function(){const w=lookShut(S.view);if(w)return lookClosed(w);
    try{return f.apply(this,arguments);}catch(e){return `<div class="empty"><p class="empty-h">This page could not be drawn while observing</p><p>${esc(e.message)}</p></div>`;}})(mainView);
  navGroups=(f=>function(){return f.apply(this,arguments).map(g=>({...g,items:g.items.filter(([v])=>!lookShut(v))})).filter(g=>g.items.length);})(navGroups);
  /* the bell, the chat and the search read letters and lines as well as pages */
  notifItems=()=>({pin:[],ev:[]});bellFirst=()=>'';rgcButton=()=>'';uxSearchButton=()=>'';
  /* what only the player may hear (the rules refuse it): their alliance's channel and plan, their purchases, their mentions */
  alChatConnect=()=>{};alChatBgSync=()=>{};alPlanConnect=()=>{};shopConnect=()=>{};cbMnListen=()=>{};cbWatchListen=()=>{};
  /* the sections of the Nation page and the city's defences, by the topic they belong to */
  const own=(k,f,e)=>function(x){return lookHid(k)&&(typeof x==='string'?x===S.uid:!x||x.me||x===S.nation)?e:f.apply(this,arguments);};
  citiesSection=own('cit',citiesSection,'');prvNationSec=own('prv',prvNationSec,'');cuSection=own('cu',cuSection,'');legislation=own('leg',legislation,'');
  asmAdviceHTML=(f=>function(){return lookHid('cab')?'':f.apply(this,arguments);})(asmAdviceHTML);
  spLine=own('sp',spLine,[]);btLine=own('sp',btLine,'');armyBlock=(f=>function(){return lookHid('mil')?'':f.apply(this,arguments);})(armyBlock);
  warControls=(f=>function(){return lookHid('mil')?'':f.apply(this,arguments);})(warControls);
  cxDefence=(f=>function(){return lookHid('mil')?lookClosed('secret'):f.apply(this,arguments);})(cxDefence);
  modeChip=()=>`<p class="mode"><i></i><span>Observing ${esc(S.nation&&S.nation.name||'a nation')}, read-only. Nothing is saved in this tab.</span></p>`;
  pvBar=()=>{const n=S.nation;return `<div class="obs-bar pv-bar look-bar" role="region" aria-label="Observing a nation"><p><b>Observing ${esc(n&&n.name?n.name:'a nation')}</b> — ${esc(REG.name)}, read-only${LKV.until&&!LKV.over?`. Open to you until ${esc(dmClock(LKV.until))}${LKV.sec?', the secret parts too':'. Its secret parts stay closed'}`:''}</p><button type="button" class="btn small" data-act="pv-exit">Back to my nation</button></div>`;};
  pvWait=()=>S.pvErr?`<div class="empty"><p class="empty-h">This nation is closed to you</p><p>${esc(S.pvErr)}</p></div>`:'<p class="hint" role="status" style="padding:24px">Opening the nation…</p>';
  /* back to one's own nation, at the conversation it was asked in (dmHomeOpen) */
  pvExit=()=>{try{sessionStorage.removeItem(PV_KEY);sessionStorage.setItem(DMH_KEY,PV.uid);}catch(e){return;}try{history.replaceState(null,'','#messages');}catch(e){}location.reload();};
}
