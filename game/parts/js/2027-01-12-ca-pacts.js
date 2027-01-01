/* ───────── Citadel Ares: defence pacts while there is war (#850; docs/ca-pacts.md) ─────────
   Where the server keeps the wars (casHere: Citadel Ares 1 on, its lever Casus belli open):
     - nobody is at war because an ally is. atWar (0050) asks cptLone: only a computer nation still stands by an ally that was
       attacked. battle() counts no ally at half strength;
     - a member that is attacked calls the others to arms (alCalls), only to a war they can join by the server's own rules
       (lazy page capactcore, functions/ca-pact-core.js callWhy). Answering opens a question (lazy page capact), and going on
       declares a war of one's own, with a mark in this nation's record: n.wars[id].al, the ally (cptMark). The save that carries it
       begins the war (functions/ca-pact-war.js), or is refused and the war taken back out (cpwRefused, 2026-12-22-ca-power.js);
     - a nation at war joins or leaves a defence pact at peace: the alliance keeps who waits (wt, functions/ca-pact.js), and its page
       says so. This part notes in the nation's own history when it came true (cptSync).
   Dark: anywhere else alliances, calls and battles are as they were, and nothing here is asked, drawn or kept. */
/* go: the nation this one is joining a war against, and ally: beside whom, until that has been done or stopped; was: what this
   nation waited for when last looked, by alliance; asked: when the server was last asked to settle it */
const CPT={go:'',ally:'',key:'',was:null,asked:0};
LZ_API.capactcore=()=>({});
LZ_API.capact=()=>({S,esc,fmtDate,findNation,popNow,pol,canFeature,featureAt,fmtPopShort,civicRegistered,lzMod,cpwVs,casName,casGone,wrGoalPicker,cptCall,cptJoin,cptWhy});
const cptOn=()=>casHere();
const cptLone=id=>casHere()&&!NPC_SET.has(id);
const cptGoing=id=>CPT.go===id;
/* the wars of this nation that keep it waiting: with players, as the server keeps them */
const cptWars=now=>cptOn()?cwrMine().filter(W=>W.st==='war'&&W.x>now&&!NPC_SET.has(W.a===S.uid?W.d:W.a)):[];
/* who stands beside nation id in a war, as the boxes say before one (empty for nobody) */
function cptBeside(id){
  const L=alliesOf(id),names=l=>esc(list(l.map(a=>casName(a,'')))),npc=L.filter(a=>NPC_SET.has(a)),own=L.filter(a=>!NPC_SET.has(a));
  return (own.length?` ${own.length===1?'Its ally':'Its allies'} ${names(own)} can join the war beside it.`:'')+(npc.length?` ${names(npc)}, ${npc.length===1?'a computer nation allied with it':'computer nations allied with it'}, will defend it.`:'');
}
/* what an answer that waits for peace means: this nation joins (in) or leaves (out), another is let in (let) or removed (off) */
function cptSaid(k,name,id){const x=id?nameOf(id):'';
  return k==='in'?`You are at war, so you join ${name} when you are at peace.`:k==='out'?`You are at war, so you leave ${name} when you are at peace.`:k==='let'?`${x} is at war, so it joins ${name} when it is at peace.`:`${x} is at war, so it leaves ${name} when it is at peace.`;}
/* the question before leaving a defence pact ('' where the rules are the old ones) */
function cptLeaveSay(){return !cptOn()?'':cptWars(Date.now()).length?'You are at war, so you leave when you are at peace. Until then you are a member.':'They will no longer call you to arms, nor you them.';}

/* ── a call to arms ── */
/* why this nation may not join the war of ally w against e, as the server will judge it; null while the rules are not here */
function cptWhy(w,e){
  const K=lzMod('capactcore'),A=alMine(null,'def'),m=A&&A.doc&&A.doc.mem[myId()];if(!K)return null;
  return K.callWhy({W:cwrOf(w,e),ally:w,foe:e,pact:{me:m?A.id:'',ally:m&&A.doc.mem[w]?A.id:''},since:m?m.t:0,now:Date.now()});
}
alCalls=(f=>function(){
  const l=f.apply(this,arguments);if(!l.length||!cptOn())return l;
  /* nor to one with a nation it has a truce with: its own war beside that ally is over */
  const now=Date.now();return l.filter(c=>{const r=pairWar(myId(),c.e);c.ans=r.war;return c.ans||NPC_SET.has(c.e)||!(r.truceUntil>now)&&cptWhy(c.w,c.e)==='';});
})(alCalls);
/* the call to join a war against nation e that is not answered yet, or null */
const cptCall=e=>alCalls(Date.now()).find(c=>c.e===e&&!c.ans)||null;
/* answering it asks first. A war with a computer nation is declared as any is, on the map */
alAnswerCall=(f=>function(w,e){
  if(!cptOn())return f.apply(this,arguments);
  if(NPC_SET.has(e)){S.confirmWar=e;openMapAt(e);toast(`Declare war on ${nameOf(e)} to stand by ${nameOf(w)}.`);return;}
  return cptAsk(w,e);
})(alAnswerCall);
function cptAsk(w,e){
  if(!cptOn()||OBS||PV||!S.nation||S.mode!=='world')return Promise.resolve(false);
  return Promise.all([lzLoad('capact'),lzLoad('capactcore'),lzLoad('cacasuscore'),lzLoad('cacasus')]).then(([u])=>u.ask(w,e),()=>{toast('The question could not be loaded. Check the connection and try again.');return false;});
}
/* and going on: declared as any war is, the generals' word on protection first, and saved at once, so that both are told */
function cptJoin(w,e){
  CPT.go=e;CPT.ally=w;const done=()=>{if(CPT.go===e)CPT.go='';},mine=()=>!!(S.nation&&S.nation.wars&&S.nation.wars[e]&&S.nation.wars[e].al===w);
  return Promise.resolve(declareWar(e)).then(done,done).then(()=>{if(!mine())return false;try{Promise.resolve(flushNow()).catch(()=>{});}catch(x){}return true;});
}
/* the war just declared gets its mark, and the call its answer, as it always had: goodwill, and a line in the history
   (declareWar, 2026-12-22-ca-power.js). before: the record as it was */
function cptMark(id,before){
  if(CPT.go!==id)return;CPT.go='';const n0=S.nation,w=CPT.ally;if(!n0||n0===before||!n0.wars||!n0.wars[id])return;
  const n=clone(n0),now=Date.now();n.wars={...n.wars,[id]:{...n.wars[id],al:w}};
  n.cta=(Array.isArray(n.cta)?n.cta:[]).filter(c=>now-c.t<30*DAY).concat({w,e:id,t:now}).slice(-20);
  n.gw={...(n.gw||{}),[w]:clamp(((n.gw||{})[w]||0)+4,-GW_MAX,GW_MAX)};n.log=[{t:now,k:'cta',a:w,b:nameOf(w),fx:nameOf(id)}].concat(n.log||[]).slice(0,60);
  commit(n);S.warMsg=`${n.name} is at war with ${nameOf(id)}, beside ${nameOf(w)}. Your divisions can set out now.`;S.relMsg={id,txt:S.warMsg};if(S.view==='map')updateMapPanel();else render();
}
/* the war box of the attacker has the call in it */
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!h||!x||x.me||x.npc||!S.nation||OBS||PV||!cptOn()||warWith(x.id).war)return h;
  const c=cptCall(x.id);return c?`<div class="war-box cpt-box" data-ca="ca1"><p class="war-k">Call to arms</p><p><b>${esc(x.n.name)} attacked your ally ${esc(nameOf(c.w))}.</b> You can join the war beside it, with no casus belli of your own.</p><div class="row"><button type="button" class="btn danger" data-cpt="ask" data-w="${esc(c.w)}" data-e="${esc(c.e)}">Join the war…</button></div></div>`+h:h;
})(warControls);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cpt]');if(!el||!cptOn())return;e.preventDefault();const a=el.dataset.cpt;
  if(a==='ask'){CCB.opener=el;cptAsk(el.dataset.w,el.dataset.e);}
  else if(a==='stay')alAct('alCancel',{aid:el.dataset.aid,stay:true},()=>toast('You stay a member.'));
  else{const u=lzMod('capact');if(u)u.on(el);}});

/* ── who waits for peace ── */
const cptWait=(A,id)=>A&&A.doc&&A.doc.wt&&A.doc.wt[id]||null;
/* in the list of members: who joins at peace, and who leaves */
alMembersHTML=(f=>function(A,manage){
  const h=f.apply(this,arguments),L=A&&A.doc&&A.doc.wt?Object.entries(A.doc.wt).sort((a,b)=>a[1].t-b[1].t):[];if(!L.length||!cptOn())return h;
  const gate=manage&&alMay(A,myId(),'gate'),row=([id,e])=>{const x=findNation(id);if(!x)return '';
    return `<li class="mem">${alFlag(x)}<span class="mem-n">${nationLink(x.id,x.n.name,x.me)}<span class="mem-s">${e.k==='in'?`joins at peace${e.by?', let in by '+esc(nameOf(e.by)):''}`:e.by?`leaves at peace, removed by ${esc(nameOf(e.by))}`:'leaves at peace'} · since ${esc(fmtDate(e.t))}</span></span>${e.k==='in'&&gate?`<button type="button" class="linkish small" data-act="al-withdraw" data-id="${esc(id)}">Withdraw</button>`:''}</li>`;};
  return h+`<div class="cpt-w" data-ca="ca1"><h3 class="lbl-h dp-h3">Waiting for peace</h3><p class="hint">A nation at war joins or leaves a defence pact when it is at peace.</p><ul class="mems">${L.map(row).join('')}</ul></div>`;
})(alMembersHTML);
/* in place of the button to leave: that it leaves at peace, and the way back */
alLeaveHTML=(f=>function(A){
  const e=cptOn()&&cptWait(A,myId());if(!e||e.k!=='out')return f.apply(this,arguments);
  return `<div class="war-box cpt-box" data-ca="ca1"><p class="war-k">You leave at peace</p><p>${e.by?`${esc(nameOf(e.by))} removed you from ${esc(A.name)}. You are at war, so you leave when you are at peace.`:esc(cptSaid('out',A.name))}</p>${e.by?'':`<div class="row"><button type="button" class="btn" data-cpt="stay" data-aid="${esc(A.id)}"${alBusy('alCancel')}>Stay a member</button></div>`}</div>`;
})(alLeaveHTML);
/* among what waits for the player: the pact it joins at peace */
dpWaiting=(f=>function(){
  const it=f.apply(this,arguments);if(!cptOn()||!S.nation)return it;const me=myId();
  for(const B of politics().al.values()){const e=B.srv&&cptWait(B,me);if(e&&e.k==='in')it.push({k:'inv',h:`${alSealSVG(B,'sm')}<span>${esc(cptSaid('in',B.name))}</span>`,b:`<button type="button" class="btn ghost sm" data-act="dp-cancel" data-id="${esc(B.id)}"${alBusy('alCancel')}>Cancel</button>`});}
  return it;
})(dpWaiting);
AL_LOG.leave=(f=>e=>e.x==='peace'?`${esc(e.b||nameOf(e.a))} left, now that it is at peace.`:f(e))(AL_LOG.leave);
/* what a pact and its Beacon Towers say they bring, without the help in a battle that no ally gives by itself here */
for(const [o,k,say] of [[AL_TYPES.def,'d','Members’ land is 10% harder to take. When one of them is attacked, the others can join the war.'],[AL_PJ.beacon,1,'Members’ land is 4% harder to take a level.']]){
  const was=o[k];Object.defineProperty(o,k,{get:()=>cptOn()?say:was,enumerable:true,configurable:true});}
/* what came true since this nation last looked, in its own history: the server settles it, often while nobody plays */
function cptSync(){
  const n=S.nation,me=myId(),key=S.uid+'|'+REG.id;if(!n||!cptOn()||!AL.ready)return;const at='edictum.cpt.'+key;
  if(CPT.key!==key){CPT.key=key;try{CPT.was=JSON.parse(localStorage.getItem(at)||'{}')||{};}catch(e){CPT.was={};}}
  const now={},was=CPT.was;for(const B of politics().al.values()){const e=B.srv&&cptWait(B,me);if(e)now[B.id]={k:e.k,n:B.name};}
  for(const [id,e] of Object.entries(was)){if(now[id])continue;const A=alById(id),on=!!(A&&A.members.includes(me));
    if(e.k==='in'&&on){alLog('aljoin',id,e.n);toast(`You are at peace, and have joined ${e.n}.`);}
    else if(e.k==='out'&&!on){alLog('alleave',id,e.n);toast(`You are at peace, and have left ${e.n}.`);}}
  if(JSON.stringify(now)!==JSON.stringify(was)){CPT.was=now;try{localStorage.setItem(at,JSON.stringify(now));}catch(e){}}
  /* at peace and still on a list: the server's own clock settles that within minutes, and the page asks for it at once */
  const t=Date.now();if(Object.keys(now).length&&!document.hidden&&t-CPT.asked>=30000&&!cptWars(t).length){CPT.asked=t;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}
}
alTick=(f=>function(){const r=f.apply(this,arguments);try{if(S.ownIn&&!OBS&&S.mode==='world')cptSync();}catch(e){}return r;})(alTick);

/* ── notices, news and the Dispatch ── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!casHere())return [];const out=[],say=(t,txt)=>out.push({t,k:'war',kl:'War office',txt,go:'war'});
  for(const c of CCB.in.values())if(c.al&&c.st==='war')say(c.at,`${casName(c.u,c.un)} has joined the war against you, beside ${casName(c.al,c.aln)}.`);
  for(const c of CCB.out.values())if(c.al&&c.st==='war')say(c.at,`You have joined the war against ${casName(c.d,c.dn)}, beside ${casName(c.al,c.aln)}.`);
  for(const W of cwrMine())for(const [u,j] of Object.entries(W.jn||{}))if(u!==S.uid&&j&&(W.a===S.uid?'a':'d')===j.s&&W.st==='war')say(j.t,`${casName(u,j.nm)} has joined your war against ${W.a===S.uid?casName(W.d,W.dn):casName(W.a,W.an)}.`);
  return out;
});
const cptNews=()=>casHere()?[...cwrAll().values()].filter(W=>W.al):[];
HAP_REGION_SOURCES.push(()=>cptNews().map(W=>({t:W.at,txt:`${esc(casName(W.a,W.an))} has joined the war against ${esc(casName(W.d,W.dn))}, beside ${esc(casName(W.al,W.aln))}.`})));
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];
  return cptNews().filter(W=>W.at>=ctx.from&&W.at<ctx.to).map(W=>{const a=casName(W.a,W.an),b=casName(W.d,W.dn),z=casName(W.al,W.aln);
    return {t:W.at,sec:'world',kick:'A call answered',h:`${a} stands by ${z}`,b:`${b} attacked ${z}, and ${z} called its allies to arms. ${a} has answered, and is at war with ${b} too.`,who:[W.a,W.d,W.al],w:10,k:'pact:'+W.c};});
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caPacts={CPT,cptOn,cptLone,cptBeside,cptSaid,cptWhy,cptCall,cptAsk,cptJoin,cptSync,calls:()=>alCalls(Date.now()),pacts:()=>[...politics().al.values()].filter(A=>A.srv&&A.ty==='def').map(A=>A.name),atWar:(a,b)=>atWar(a,b),waits:A=>A&&A.doc&&A.doc.wt,members:(A,m)=>alMembersHTML(A,m),leave:A=>alLeaveHTML(A),waiting:()=>dpWaiting(Date.now()),warControls:x=>warControls(x)};}catch(e){}
