/* ───────── Citadel Ares: a casus belli with demands (#840; docs/ca-casus.md; ideas 326, 331 and 445) ─────────
   Before a war with a player a nation sends a casus belli: a reason and one to three demands. The other side has the
   time of casus.window to answer; then either of the two may begin the war, for casus.stand days. That time follows the
   player it is sent to (#841; ideas 330, 444 and 693): it runs from when they next open the game, which this page tells the
   server (civic op caCasusSee, casSee), and there is none for a nation nobody has played for 14 days. The server judges and
   keeps each one (caCasus/{id}, functions/ca-casus.js), and a save that starts a war with a player without one is
   refused (ca_war_casus) and taken back out of the record here (cpwRefused, 2026-12-22-ca-power.js).
   Who sees what: the side it is sent to gets a pop-up on every device once, a notice, a push message and a letter; the
   two capitals carry a countdown on the map, and hexes that are demanded an outline; the Dispatch and the region's news
   say so to everyone.
   The war box (warControls) is where it is sent and where its war begins. A computer nation is declared on as before;
   in the Forbidden Reach it can be sent one too, to test it.
   The rules are a lazy page, cacasuscore, written from the server's own module by node tools/ca-casus-lazy.mjs; the form,
   the pop-up and the boxes are another, cacasus. This part keeps what must work before they arrive: following them, the
   clock, the notices, the map, and stopping a declaration that needs one.
   Or there is no war (#842; ideas 327, 353 and 455): the side it was sent to gives in, or makes a counter-offer that its
   sender takes (civic op caCasusAns, functions/ca-casus-settle.js). The land and the reparations go through a land deal of
   their own (0850-land-deals.js, D.cas); the tribute counts here (casTribs), in both nations' stock.
   A war may begin without one too, at a price (#843): 2026-12-24-ca-undeclared.js. It is a document here as the others are,
   with nd true.
   What it demands can still be done once the war is on, which ends it (#844); the war itself, its score and its end are
   2026-12-24-ca-wars.js.
   Dark: followed, drawn and sent only where Citadel Ares 1 is on and its lever Casus belli is open (casHere): the
   Forbidden Reach while the switch is off. The outermost elements carry data-ca="ca1". */
/* live: the region's, while their time runs or, settled, until their days are over; out, in: this nation's, until their senders are free again; f: the form open */
const CCB={key:'',off:[],reads:0,live:new Map(),out:new Map(),in:new Map(),err:'',f:null,busy:false,t:0,asked:0,ph:'',seen:null,opener:null,see:new Map(),act:Date.now()};
const casHere=()=>caHere('ca1')&&caLvHere('cb');
LZ_API.cacasuscore=()=>({});
LZ_API.cacasus=()=>({S,CCB,MAP,HEX_R,HEX_W,NPC_SET,esc,list,cap1,render,toast,go,fmtDate,MAP_NUM,stockNow,ldSetAside,ldGiveBack,ldEscOf,ldPayWords,ldNetPay,ldTotal,ldStep,can:()=>!OBS&&!PV&&!!S.nation&&S.mode==='world',peaceWhen,placePhrase,nameOf,findNation,myId,territory,cityList,cityLabel,cityState,alliancesOf,hexDist,caCfg,regMs,lzMod,cpwVs,casName,casFade,casZone,casClock,CAS_READY,cptBeside,declareWar:id=>declareWar(id),reach:()=>!!REG&&REG.id===CA_REG,cundBtn:x=>typeof cundBtn==='function'?cundBtn(x):'',casOf,casHold,casSeen,casGone,casDraw,casTick,casLeft,warOf:c=>cwrOf(c.u,c.d),warCas:cwrCas,centerMain,updateMapPanel,redrawMaps,NEAR_Z});
/* the latest between this nation and nation id that is not closed, whoever sent it; or null. The next can be sent only when
   the one before it has run out, so the latest is the one that may stand */
function casOf(id){const now=Date.now();let best=null;for(const M of [CCB.out,CCB.in])for(const c of M.values())if((c.u===id||c.d===id)&&c.open===true&&c.a>now&&(!best||c.at>best.at))best=c;return best;}
/* until when this nation can send nation id no other: its own, for its days; one that stands, or was settled, whoever sent
   it (the server's casHeld). c: that one. null when it may */
function casHold(id){
  const now=Date.now();let best=null;const see=(c,t)=>{if(t>now&&(!best||t>best.t))best={c,t};};
  for(const c of CCB.out.values())if(c.d===id&&c.open===true)see(c,c.a);
  for(const c of CCB.in.values())if(c.u===id&&c.open===true)see(c,c.st==='gave'?c.a:c.st==='on'?c.x:0);
  return best;
}
/* may a war with nation id begin now: the time to answer has passed, or there was none, and the last day has not */
function casReady(id){if(!casHere())return false;const c=casOf(id),now=Date.now();return !!c&&c.st==='on'&&(c.nw===true||now>=c.w)&&now<=c.x;}
/* how long nobody has played nation x: {st: its fade stage, d: whole days}, for the time it has to answer (casWindow) */
function casFade(x){const n=x&&!x.npc&&x.n,st=n?fadeStage(n):'active',k=st==='active'?null:fadeClock(n);return {st,d:k?Math.floor(k.real):0};}
/* until when a casus belli of nation id's that ended without a battle counts against it (repNation) */
function casBluff(id){const s=caHere('ca1')&&CAB.sum.get(id);return s&&typeof s.bl==='number'&&Number.isFinite(s.bl)?s.bl:0;}
/* how often the demands of nation id's casus belli were met without a shot */
function casWon(id){const s=caHere('ca1')&&CAB.sum.get(id);return s&&typeof s.wn==='number'&&Number.isFinite(s.wn)?s.wn:0;}
/* the tribute of settled ones, for this nation (wrTribute): [[whose spare materials, -1 paid or 1 received]] */
function casTribs(id,now){
  if(!casHere()||!id||id!==S.uid)return [];const out=[],on=c=>c.st==='gave'&&c.g&&c.g.at<=now&&c.g.te>now;
  for(const c of CCB.in.values())if(on(c))out.push([id,-1]);for(const c of CCB.out.values())if(on(c))out.push([c.d,1]);
  return out;
}
/* those of the region that stand: no answer yet, and no war */
const casOn=()=>[...CCB.live.values()].filter(c=>c.st==='on');
const casLeft=(t,now)=>fmtWait(Math.max(0,t-(now===undefined?Date.now():now)));
/* the pop-ups shown on this device */
function casSeen(id,put){
  if(!CCB.seen)try{CCB.seen=new Set(JSON.parse(localStorage.getItem('edictum.casus.seen')||'[]'));}catch(e){CCB.seen=new Set();}
  if(put&&!CCB.seen.has(id)){CCB.seen.add(id);try{localStorage.setItem('edictum.casus.seen',JSON.stringify([...CCB.seen].slice(-40)));}catch(e){}}
  return CCB.seen.has(id);
}

/* ── the clock ── */
const casAll=()=>new Map([...CCB.live,...CCB.out,...CCB.in]);
/* when a settled one is looked at next by the server: the time to hand its land over has passed, its days are over, or its
   tribute is (settledDue, functions/ca-casus-due.js); 0 for nothing left */
function casNext(c){if(c.open!==true||!c.g)return 0;return !c.g.ok?c.g.at+3*DAY+60000:c.live?c.a:c.g.te||0;}
function casDraw(){if(S.view==='map'){updateMapPanel();redrawMaps();}else if(S.view==='war'||S.view==='visit')quietRender();}
/* each minute the countdowns, and at once when one's time to answer or its last day passes. One of this nation's own past
   its last day, or a settled one past its next step: the server is asked to end it, once every 30 seconds at most, as for a march (cmrDue) */
function casTick(){
  clearTimeout(CCB.t);const now=Date.now();let next=Infinity,ph='',late=false;
  for(const c of casAll().values()){if(c.st==='gave'){const t=casNext(c),me=c.u===S.uid||c.d===S.uid;if(!t||!me)continue;ph+=c.id+(c.g.ok?'k':'g')+(now>=t?'l':'');if(now>=t)late=true;else next=Math.min(next,t-now+300);continue;}
    /* a war begun without one: until its first attack may set out, when its due event is */
    if(c.nd===true&&c.live){const l=now>=c.x;ph+=c.id+(l?'l':'n');if(!l)next=Math.min(next,c.x-now+300);else if(c.u===S.uid||c.d===S.uid)late=true;continue;}
    if(c.st!=='on')continue;const p=now<c.w&&!c.nw?'w':now<=c.x?'r':'l';ph+=c.id+p+(c.aw?'a':'');if(p==='l'){if(c.u===S.uid||c.d===S.uid)late=true;}else next=Math.min(next,(p==='w'?c.w:c.x)-now+300);}
  if(ph!==CCB.ph){CCB.ph=ph;casDraw();}
  else if(!document.hidden&&ph){for(const el of document.querySelectorAll('[data-cas-t]'))el.textContent=casLeft(Number(el.dataset.casT),now);for(const el of document.querySelectorAll('[data-cas-z]'))el.textContent=casClock(Number(el.dataset.casZ),now);if(S.view==='map'&&CCB.live.size)redrawMaps();}
  if(late&&now-CCB.asked>=30000){CCB.asked=now;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}
  if(ph)CCB.t=setTimeout(()=>{try{casTick();}catch(e){}},Math.min(late?30500:60000,Math.max(1000,next)));
}

/* ── following them ── */
function casStop(){for(const f of CCB.off)try{f();}catch(e){}clearTimeout(CCB.t);Object.assign(CCB,{off:[],key:'',live:new Map(),out:new Map(),in:new Map(),err:'',asked:0,ph:'',see:new Map()});casGone();}
function casFollow(){
  const on=!!(S.db&&REG&&casHere()),me=S.nation&&S.uid?S.uid:'',key=on?REG.id+'|'+me:'';if(key===CCB.key)return;
  casStop();if(!on)return;CCB.key=key;
  const C=S.db.collection('caCasus'),mine=()=>CCB.key===key,take=k=>qs=>{CCB.reads++;if(!mine())return;
    CCB[k]=new Map(qs.docs.map(d=>[d.id,Object.assign({},d.data(),{id:d.id})]).filter(([,c])=>c.reg===REG.id));CCB.err='';CCB.ph='-';casTick();},
    bad=()=>{CCB.err='The casus belli could not be read just now.';};
  CCB.off.push(C.where('reg','==',REG.id).where('live','==',true).limit(200).as('ca.casus').onSnapshot(take('live'),bad));
  if(!me)return;
  CCB.off.push(C.where('u','==',me).where('open','==',true).limit(60).as('ca.casus-out').onSnapshot(take('out'),bad));
  CCB.off.push(C.where('d','==',me).where('open','==',true).limit(60).as('ca.casus-in').onSnapshot(take('in'),bad));
}
shell=(f=>function(){try{casFollow();}catch(e){}return f.apply(this,arguments);})(shell);

/* ── the time to answer follows its player (#841) ── */
/* one of this nation's two sides looks at casus belli c, and the server answers: the side it was sent to has the game open,
   so its time runs from now; its sender is told the other side's clock. Asked again half a minute after a failure */
async function casSee(c){
  const was=CCB.see.get(c.id),now=Date.now();if(was&&(was.busy||now-was.t<30000))return;const key=CCB.key;CCB.see.set(c.id,{t:now,busy:true});let r=null;
  try{const a=await window.claude.use('civic');r=await a.request({op:'caCasusSee',id:c.id});}catch(e){}
  if(CCB.key!==key)return;const n=r&&r.ok&&r.casus;CCB.see.set(c.id,{t:Date.now(),busy:false,ok:!!n,z:n&&Number.isInteger(r.z)?r.z:null});
  if(n&&CCB.in.has(c.id)){CCB.in.set(c.id,n);if(CCB.live.has(c.id))CCB.live.set(c.id,n);CCB.ph='-';casTick();
    /* its pop-up was up already, with the latest time it could be */
    const o=document.getElementById('cas-dlg'),u=casUI();if(o&&u&&o.dataset.id===c.id){o.remove();u.pop(n,'');}
  }else if(n&&Number.isInteger(r.z))casDraw();
}
/* one sent to this nation that waits for its player to open the game */
const casWaits=(c,now)=>c.aw===true&&c.st==='on'&&now<c.w;
/* the player is at it: they pressed something in the last ten minutes, or have just opened the page. A game left open on a
   screen nobody looks at does not start their time */
for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,()=>{CCB.act=Date.now();},{capture:true,passive:true});
const casAtIt=now=>now-CCB.act<600000;
/* the clock of the nation one of this nation's was sent to, in minutes from UTC; null while it is not known, or for a nation
   that hides when it is online. Asked for once, when first shown */
function casZone(c){const s=CCB.see.get(c.id);if(s&&s.ok)return s.z;if(!OBS&&!PV&&c.u===S.uid&&c.st==='on'&&!NPC_SET.has(c.d))casSee(c);return null;}
/* what such a clock says now, as this player's own times read */
function casClock(z,now){now=now||Date.now();return fmtTime(now+(z+new Date(now).getTimezoneOffset())*60000);}
/* what a nation can do at once when it is threatened, or finds itself at war, beside its answer: the pop-up has a button for
   each (ready, game/lazy/cacasus.js). A part that brings another adds it here, as the defence plan does (#860,
   2027-01-04-ca-plan.js). Refits (#821): crfOld and crfGo, 2026-12-23-ca-refits.js.
   {k, n: the button, s: what it is for, on: may it now, go: what a press does, once the pop-up has closed} */
const CAS_READY=[{k:'divs',n:'Go to your divisions',s:'Move battalions, raise their readiness, or order them home.',on:()=>cabMine().length>0,go:()=>tutGo('cities','','cab-sec')},
  {k:'refit',n:'Refit your divisions',s:'Bring battalions that are behind up to the current mark. They defend less well until it is done.',on:()=>crfOld(),go:()=>crfGo()}];

/* ── the war box, the war office, and a declaration that needs one ── */
const casUI=()=>{const c=lzMod('cacasuscore'),u=lzMod('cacasus');return c&&u?u:null;};
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!x||x.me||!S.nation||!casHere())return h;
  const may=/data-act="war-(ask|declare)"/.test(h);if(!may&&!casOf(x.id))return h;
  const u=casUI();if(u)return u.box(h,x,may);
  return x.npc||!may?h:`<div class="war-box calm" data-ca="ca1">${lzWait('cacasus','the war box')}</div>`;
})(warControls);
warOfficeView=(f=>function(){
  const h=f.apply(this,arguments);if(!casHere()||!S.nation||!(CCB.out.size+CCB.in.size))return h;
  const u=casUI(),s=u?u.office():'',i=h.indexOf('<div class="wo-grid">');return !s?h:i<0?h+s:h.slice(0,i)+s+h.slice(i);
})(warOfficeView);
/* a war with a player that no casus belli is ready for opens the form instead: from every button that declares one */
declareWar=(f=>function(id){
  const x=findNation(id);
  if(!x||x.me||x.npc||!S.nation||!casHere()||warWith(id).war||casReady(id)||(typeof cundGoing==='function'&&cundGoing(id))||(typeof cptGoing==='function'&&cptGoing(id)))return f.apply(this,arguments);
  S.confirmWar=null;const c=casOf(id),now=Date.now(),held=casHold(id);
  if(held&&held.c.st==='gave')toast(`${x.n.name} and you settled a casus belli. Neither of you may begin a war before ${peaceWhen(held.t,now)}.`);
  else if(c&&c.st==='on'&&now<c.w)toast(`${x.n.name} and you have a casus belli between you. The war may begin ${c.aw&&c.u===S.uid?`once ${x.n.name} has opened the game and had its time to answer, and by ${peaceWhen(c.w,now)} at the latest`:peaceWhen(c.w,now)}.`);
  else if(held)toast(`You sent ${x.n.name} a casus belli lately. You can send the next one ${peaceWhen(held.t,now)}.`);
  else{casOpen(id);return;}
  casDraw();
})(declareWar);
/* the form, for nation id: its two pages are fetched first */
function casOpen(id){
  if(!casHere()||OBS||PV||!S.nation||S.mode!=='world')return Promise.resolve(false);
  return Promise.all([lzLoad('cacasuscore'),lzLoad('cacasus')]).then(([,u])=>u.open(id),()=>{toast('The form could not be loaded. Check the connection and try again.');return false;});
}
/* a press before its pages are in: fetched, and then done. f gets the last of them; more: one beside the casus belli's own */
const casWith=(f,more)=>Promise.all(['cacasuscore','cacasus',more].filter(Boolean).map(n=>lzLoad(n))).then(m=>f(m[m.length-1]),()=>toast('The form could not be loaded. Check the connection and try again.'));
/* the pop-up or the form goes, and the focus back to where it was */
function casGone(){const o=document.getElementById('cas-dlg');if(!o)return;o.remove();CCB.f=null;const b=CCB.opener;CCB.opener=null;if(b&&b.isConnected)try{b.focus();}catch(e){}}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cas]');if(!el||!casHere())return;
  if(el.dataset.cas==='open'){e.preventDefault();CCB.opener=el;casOpen(el.dataset.id);return;}const u=casUI();if(u)u.on(e,el);else casWith(m=>m.on(e,el));});
for(const ev of ['input','change'])document.addEventListener(ev,e=>{const el=e.target.closest&&e.target.closest('#cas-dlg');if(!el||!casHere())return;const u=casUI();if(u)u.edit(e);});
document.addEventListener('keydown',e=>{const o=document.getElementById('cas-dlg');if(!o)return;const u=casUI();if(u)u.key(e,o);},true);

/* ── the pop-ups, each once on each device: one sent to this nation, while its time runs; the war it led to, begun by the
   other side (w), which a nation that was away sees first when it comes back; a counter-offer made to it (o); one of its own
   given in to, or its counter-offer taken (g) ── */
function casNews(){
  const now=Date.now(),out=[],on=c=>c.st==='on'&&now<=c.x,set=c=>c.st==='gave'&&c.a>now,add=(c,k,t)=>{if(!casSeen(c.id+k))out.push({c,k,t});};
  /* one that waits for this player is shown once the server knows they are here, and has said until when they can answer */
  const told=c=>{const s=CCB.see.get(c.id);return !casWaits(c,now)||!!s&&!s.busy;};
  for(const c of CCB.in.values()){if(on(c)&&!c.brk&&!c.o){if(told(c))add(c,'',c.w);}else if(c.st==='war'&&c.wb!==S.uid&&c.a>now&&warWith(c.u).war)add(c,'w',0);else if(set(c)&&c.g.o)add(c,'g',0);}
  for(const c of CCB.out.values()){if(on(c)&&c.o&&!c.o.no)add(c,'o',0);else if(set(c)&&!c.g.o&&!c.g.war)add(c,'g',0);}
  return out.sort((a,b)=>a.t-b.t)[0]||null;
}
setInterval(()=>{try{
  if(!(CCB.in.size+CCB.out.size)||!casHere()||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode!=='world'||S.moving||!S.nation)return;
  const now=Date.now();if(casAtIt(now))for(const c of CCB.in.values())if(casWaits(c,now)){casSee(c);break;}
  const x=casNews();
  if(!x||document.querySelector('[aria-modal="true"],.m50-bg'))return;const u=casUI();if(u)u.pop(x.c,x.k);}catch(e){}},1500);

/* in the factbook, below its Military Power title: how often it won without a shot */
factbook=(f=>function(n,now,live,id){
  const h=f.apply(this,arguments);if(!n||n.npc||!casHere())return h;const k=casWon(id);if(!k)return h;
  return h.replace(/<div class="cpw-fb"[^>]*>[\s\S]*?<\/dd><\/div>/,m=>m+`<div data-ca="ca1"><dt>Won without a shot</dt><dd>${k===1?'Once':fmt0(k)+' times'}</dd></div>`);
})(factbook);

/* ── notices, news and the Dispatch ── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!casHere())return [];const out=[],say=(t,txt)=>out.push({t,k:'war',kl:'War office',txt,go:'war'});
  for(const c of CCB.in.values()){if(c.st==='void'||c.nd||c.al)continue;const who=casName(c.u,c.un);say(c.at,`${who} has sent you a casus belli.${c.st==='gave'?'':c.nw?' Nobody had played your nation for 14 days, so there was no time to answer.':` You have until ${peaceWhen(c.w,now)} to answer its demands.`}`);
    if(c.brk)say(c.brk,`The land you agreed to hand ${who} was not handed over. Its casus belli stands again.`);
    if(c.st==='gave'&&c.g.o)say(c.g.at,`${who} takes your counter-offer. There is no war.`);
    if(c.st==='on'&&c.o&&c.o.no)say(c.o.no,`${who} refuses your counter-offer. Until the war begins you can still give in.`);
    if(c.st==='on'&&!c.nw&&now>=c.w&&now<=c.x)say(c.w,`The time ${who} gave you has passed. Either of you may begin the war until ${peaceWhen(c.x,now)}.`);}
  for(const c of CCB.out.values()){if(c.nd||c.al)continue;const who=casName(c.d,c.dn);
    if(c.brk)say(c.brk,`${who} did not hand over the land it agreed to. Your casus belli stands again.`);
    if(c.st==='on'&&c.ws&&!c.aw&&!c.o&&now<c.w)say(c.w-c.ws,`${who} has until ${peaceWhen(c.w,now)} to answer your casus belli.`);
    if(c.st==='on'&&c.no)say(c.no,`${who} refuses your demands${now<c.w?`. The war may begin from ${peaceWhen(c.w,now)}`:''}.`);
    if(c.st==='on'&&c.o&&!c.o.no)say(c.o.at,`${who} makes you a counter-offer. Take it, or begin the war once its time to answer has passed.`);
    if(c.st==='gave'){if(!c.g.o&&!c.g.war)say(c.g.at,`${who} gives in to your casus belli. There is no war.`);if(c.hon)say(c.g.ok,`You have won without a shot: ${who} met your demands.`);continue;}
    if(c.st==='on'&&(c.nw||now>=c.w)&&now<=c.x)say(c.w,`${c.nw?`Nobody has played ${who} for 14 days, so there is no time to answer.`:`The time you gave ${who} has passed.`} You may begin the war until ${peaceWhen(c.x,now)}.`);
    else if(c.st==='idle')say(c.x,`Your casus belli to ${who} ended without a battle. The region has taken note: it counts against your reputation${casBluff(S.uid)>now?` until ${fmtDate(casBluff(S.uid))}`:''}.`);}
  return out;
});
/* a nation's name now, or as it was when the casus belli was sent */
function casName(id,was){const x=findNation(id);return x?x.n.name:was||'A nation';}
HAP_REGION_SOURCES.push(()=>casHere()?[...CCB.live.values()].filter(c=>!c.nd).map(c=>({t:c.at,txt:`${esc(casName(c.u,c.un))} has sent ${esc(casName(c.d,c.dn))} a casus belli${c.st==='on'?c.nw?', and may begin the war at once':`, and waits for its answer until ${esc(peaceWhen(c.w,Date.now()))}${c.aw?' at the latest':''}`:''}.`})).concat([...CCB.live.values()].filter(c=>c.st==='gave'&&!c.g.war).map(c=>({t:c.g.at,txt:`${esc(casName(c.d,c.dn))} ${c.g.o?`and ${esc(casName(c.u,c.un))} settle their casus belli`:`gives in to the casus belli of ${esc(casName(c.u,c.un))}`}. There is no war.`}))):[]);
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!casHere())return [];const out=[],K=lzMod('cacasuscore'),sorry=m=>m.some(x=>x.k==='sorry');
  for(const c of casAll().values())if(c.st==='gave'&&!c.g.war&&c.g.at>=ctx.from&&c.g.at<ctx.to){const a=casName(c.u,c.un),b=casName(c.d,c.dn);
    out.push({t:c.g.at,sec:'world',kick:'No war',h:c.g.o?`${a} and ${b} settle`:`${b} gives in to ${a}`,b:`${c.g.o?`${a} took what ${b} offered instead of its demands`:`${b} met every demand of ${a}’s casus belli`}.${K?` It will ${K.casList(c.g.m)}.`:''}${sorry(c.g.m)?` “We regret the offence we gave ${a}, and we say so in public,” said the government of ${b}, in public.`:''} There is no war.`,who:[c.u,c.d],w:9,k:'casusg:'+c.id});}
  for(const c of casAll().values()){if(!(c.at>=ctx.from&&c.at<ctx.to)||c.st==='void'||c.nd||c.al)continue;const a=casName(c.u,c.un),b=casName(c.d,c.dn),R=K&&K.CAS_REASONS[c.r];
    out.push({t:c.at,sec:'world',kick:'Ultimatum',h:c.nw?`${a} sends ${b} an ultimatum`:`${a} gives ${b} until ${fmtTime(c.w)}${c.aw?' at the latest':''}`,b:`${R?R.s+' So says':'So says'} ${a}, whose envoy delivered a casus belli to ${b}.${K?` It demands that ${b} ${K.casList(c.m)}.`:''} ${c.nw?`Nobody has given an order in ${b} for 14 days, so there is no time to answer, and the war may begin at once.`:c.aw?`Its time to answer runs from when its government is next at its desk. A war may begin by ${peaceWhen(c.w,ctx.to)} at the latest.`:`From ${peaceWhen(c.w,ctx.to)} a war may begin.`}`,who:[c.u,c.d],w:9,k:'casus:'+c.id});}
  return out;
});

/* ── the map: the hexes demanded, and a countdown at the two capitals ── */
let casDrawn=0;
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  if(!casHere()||!casOn().length)return;const {g,s,col}=M;g.strokeStyle=col.stamp;g.lineWidth=2/s;g.setLineDash([4/s,2.5/s]);g.beginPath();
  for(const c of casOn())for(const m of c.m||[])if(m.k==='hex')for(const i of m.c)if(i>=0&&i<MAP.N)hexPath(g,i,HEX_R-1);
  g.stroke();g.setLineDash([]);
}});
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!casHere()||!M.T)return;const now=Date.now(),L=casOn().concat(typeof cundMap==='function'?cundMap(now):[]);if(!L.length)return;const {g,col,T}=M,fs=Math.round(11*(typeof axMapL==='function'?axMapL():1));let n=0;
  g.font='600 '+fs+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='middle';
  for(const c of L){if(!(now<=c.x))continue;const t=c.nd?'First attack in '+casLeft(c.w,now):now<c.w&&!c.nw?(c.aw?'Up to ':'')+casLeft(c.w,now):'War may begin';
    for(const id of [c.u,c.d]){const i=T.byId[id];if(i===undefined||!T.count[i])continue;const [x,y]=M.scr(T.list[i].cap);if(M.off(x,y))continue;n++;
      const tw=mapTW(g,t),w=tw+fs+14,h=fs+8,bx={x:x-w/2,y:y+9,w,h};
      for(let k=0;k<4&&(M.boxes||[]).some(q=>q.x<bx.x+w&&bx.x<q.x+q.w&&q.y<bx.y+h&&bx.y<q.y+q.h);k++)bx.y+=8;
      if(M.boxes)M.boxes.push(bx);const cy=bx.y+h/2,r=fs*0.36,ix=bx.x+7+r;
      g.beginPath();if(g.roundRect)g.roundRect(bx.x,bx.y,w,h,h/2);else g.rect(bx.x,bx.y,w,h);g.fillStyle=col.stamp;g.fill();g.lineWidth=1.5;g.strokeStyle=col.sheet;g.stroke();
      /* a clock, then the time left */
      g.strokeStyle=col.sheet;g.fillStyle=col.sheet;g.lineWidth=1.4;g.beginPath();g.arc(ix,cy,r,0,Math.PI*2);g.moveTo(ix,cy-r*0.6);g.lineTo(ix,cy);g.lineTo(ix+r*0.5,cy);g.stroke();
      g.fillText(t,bx.x+w/2+r+2,cy+0.5);}}
  /* at the map's edge the globe shows a second turn, drawn after the first: count them together (test/ca-casus-e2e.mjs) */
  casDrawn=M.first?n:casDrawn+n;
}});
MAP_LEGEND.push(()=>casHere()&&casOn().length?`<span class="lg" data-ca="ca1"><svg class="lg-ico cas-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6h4"/></svg>Casus belli: time to answer</span>`:'');
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caCasus={CCB,casOf,casHold,casReady,casBluff,casWon,casTribs,casNews,casSee,casZone,casClock,casFade,ldStep,casOpen,casTick,casSeen,drawn:()=>casDrawn,declareWar:id=>declareWar(id),warControls:x=>warControls(x),notes:now=>NOTIF_SOURCES.flatMap(f=>{try{return f(S.nation,now||Date.now());}catch(e){return [];}}),mods:()=>({core:lzMod('cacasuscore'),ui:lzMod('cacasus')})};}catch(e){}
