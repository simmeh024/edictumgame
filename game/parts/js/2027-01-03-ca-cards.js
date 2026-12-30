/* ───────── Citadel Ares: deal cards that always get through (#848; docs/ca-cards.md; ideas 403 and 446) ─────────
   Demands, a counter-offer, a ceasefire and an offer of peace stand in the war channel as cards, answered there: accept, refuse,
   or make an offer of one's own (game/lazy/cachan.js draws them). The server judges, seals and carries out each one, once. This
   part keeps what the page needs for it:
     - peace. In a war the server keeps (caWars) it is offered, taken and refused through civic op caPeace (functions/ca-peace.js),
       and no longer through the two records: po the offer that stands, pr the last one refused, pc what the peace came from. An
       offer that asks for no land counts for every page as one in the record does (pairWar): the side that made it holds its fire,
       and it takes effect by itself. An offer in a record, from a page of before this, is answered as it always was;
     - the land of a peace goes by a land deal of its own (0850-land-deals.js, D.pw);
     - the defender's mute (caChanMute): its lines are nothing new any more, its cards still are.
   The form that offers peace, and the question before land is given, are a lazy page, cacards.
   Dark: only where Citadel Ares 1 is on; sent only where its lever Casus belli is open too (casHere). */
const PCE={busy:'',f:null,t:0,ph:''};
LZ_API.cacards=()=>({S,PCE,CCB,NPC_SET,esc,hexWord,peaceWhen,casName,casLeft,casUI,casGone,truceWord,regMs,PCE_ASK,PCE_MAX,pceWar,pceOffer,pceAsks,pceEnds,pceStake,pceSend,sxHas,warWith});
/* peace-rules: the server's own (functions/ca-peace-core.js peaceAsks, peaceOffer; PEACE_ASK in hours, PEACE_HEX_MAX): test/ca-cards-page.test.mjs keeps them the same */
const PCE_ASK=24,PCE_MAX=400;
const pceAsks=po=>!!po&&Array.isArray(po.k)&&po.k.length>0;
/* how long the side that owes the answer has: as for an offer in a record (pairWar). A computer nation's waits */
function pceWait(W,po,t){const o=po.u===W.a?W.d:W.a;if(NPC_SET.has(o)||NPC_SET.has(po.u))return Infinity;const n=docOf(o);return peaceWaitMs(n?fadeStage(n,t):'active');}
const pceEnds=(W,po,t)=>pceAsks(po)?po.x:po.at+pceWait(W,po,t);
/* the offer of peace that stands at t in war W, or null */
const pceOffer=(W,t)=>ccfLive(W,t)&&W.po&&t<pceEnds(W,W.po,t)?W.po:null;
/* peace-rules end */
/* an offer that asks for no land, laid over what the two records say (functions/ca-peace-core.js peaceStands) */
pairWar=(f=>function(a,b){
  const r=f.apply(this,arguments);if(!r||!r.war||!cwrHere())return r;const W=cwrOf(a,b),po=W&&W.st==='war'?W.po:null;if(!po||pceAsks(po)||po.at<r.since)return r;
  const mine=po.u===a;if(!mine&&po.u!==b||(mine?r.offA:r.offB))return r;const now=Date.now(),wait=pceWait(W,po,now),ends=wait===Infinity?0:po.at+wait;
  return ends&&now>=ends?{war:false,peaceAt:ends,truceUntil:ends+truceMs(a,b),auto:po.u,wait}:{...r,offA:mine||r.offA,offB:!mine||r.offB,ends:ends||r.ends,wait:ends?wait:r.wait};
})(pairWar);
/* the war with nation id whose peace goes through the server; null: through the records, as for every war it does not keep, and for
   an offer that stands in a record alone */
function pceWar(id){
  const W=casHere()&&S.nation?cwrOf(S.uid,id):null,now=Date.now();if(!ccfLive(W,now))return null;const w=warWith(id),po=pceOffer(W,now),npc=NPC_SET.has(id);
  return !w.war||!w.direct||w.iOffered&&!(po&&po.u===S.uid)||w.theyOffered&&!npc&&!(po&&po.u===id)?null:W;
}
/* does an offer of this nation's own stand there: the pledge to lift its sanctions stands with it (1130-economic-sanctions.js) */
function pceMine(id){try{const W=cwrOf(S.uid,id),po=W&&pceOffer(W,Date.now());return !!po&&po.u===S.uid;}catch(e){return false;}}
/* the land a peace with nation id could move: g what this nation holds of theirs, k what they hold of its own. A computer nation gives none */
function pceStake(id){const T=territory(),mi=T.byId[S.uid],fi=T.byId[id];return mi===undefined||fi===undefined?{g:[],k:[]}:{g:occupiedFrom(T,mi,fi),k:NPC_SET.has(id)?[]:occupiedFrom(T,fi,mi)};}

/* ── sent, and answered ── */
/* one act about war W: 'offer' (o.g and o.k its hexes), 'take' or 'off'. o.sx: with the pledge to lift this nation's sanctions.
   → '' or what went wrong */
async function pceSend(W,a,o={}){
  if(PCE.busy||!ccfMay())return 'Try again in a moment.';const me=S.uid,foe=W.a===me?W.d:W.a,who=casName(foe,W.a===me?W.dn:W.an),own=W.po&&W.po.u===me,away='The server could not be reached. Check your connection and try again.';let r=null;PCE.busy=a;
  try{const api=await window.claude.use('civic');r=await api.request({op:'caPeace',d:foe,a,...(a==='offer'?{g:o.g||[],k:o.k||[],cv:MAP_NUM}:{t:W.po&&W.po.at})});}
  catch(e){const c=e&&e.code,u=e&&e.details&&e.details.until;PCE.busy='';return c==='unavailable'||c==='internal'||c==='deadline-exceeded'||!(e&&e.message)?away:e.message+(u?` You can send the next one ${peaceWhen(u,Date.now())}.`:'');}
  PCE.busy='';if(!r||!r.ok||!r.war)return away;
  const w=r.war,now=Date.now(),over=w.st==='peace',po=w.po;(w.a===me?CWR.a:CWR.d).set(w.p,w);if(CWR.live.has(w.p))CWR.live.set(w.p,w);
  if(o.sx&&a!=='off'){const n=clone(S.nation);n.ptsx={...(n.ptsx||{}),[foe]:now};commit(n);saveSoon();}
  toast(over?`Peace with ${who}. A truce holds until ${peaceWhen(w.tu,now)}.`:a==='offer'?`Your offer of peace is with ${who}.${po&&pceEnds(w,po,now)<Infinity?` ${pceAsks(po)?'It can take it until':'Left unanswered, it takes effect at'} ${peaceWhen(pceEnds(w,po,now),now)}.`:''}`:own?'You took your offer of peace back. Your army may attack again.':`You refused the peace of ${who}.`);
  if(over){CWR.at=0;cwrTake();setTimeout(()=>{try{ldStep();}catch(e){}},400);}
  cwrTick();cwrDraw();return '';
}
/* the offer of nation id taken: asked first where this nation hands land over, or has sanctions on them that it may lift */
function pceTake(id,el){const W=pceWar(id),po=W&&pceOffer(W,Date.now());if(!po||po.u!==id)return Promise.resolve();return pceAsks(po)||sxHas(S.uid,id)?pceForm('take',id,el):pceSay(pceSend(W,'take'));}
const pceSay=p=>p.then(why=>{if(why)toast(why);});
/* one of its two windows: their pages are fetched first */
function pceForm(k,id,el){if(document.querySelector('[aria-modal="true"]'))return Promise.resolve();if(el)CCB.opener=el;return Promise.all(['cacasuscore','cacasus','cacards'].map(n=>lzLoad(n))).then(m=>m[2][k](id),()=>toast('The form could not be loaded. Check the connection and try again.'));}
/* every button of before this that offers peace, takes it or takes it back */
offerPeace=(f=>function(id,terms){
  const W=pceWar(id);if(!W)return f.apply(this,arguments);const po=pceOffer(W,Date.now()),L=pceStake(id);if(po&&po.u===id)return pceTake(id);
  /* a computer nation that will not sign says why, and nothing is sent */
  if(NPC_SET.has(id)&&terms!=='return'&&L.g.length&&!warWith(id).theyOffered)return f.apply(this,arguments);
  return pceSay(pceSend(W,'offer',{g:terms==='return'?L.g:[],sx:sxHas(S.uid,id)&&!(S.sxPeace&&S.sxPeace[id]===false)}));
})(offerPeace);
withdrawPeace=(f=>function(id){const W=pceWar(id),po=W&&pceOffer(W,Date.now());return po&&po.u===S.uid?pceSay(pceSend(W,'off')):f.apply(this,arguments);})(withdrawPeace);
/* the war box's and the war office's buttons, for the offer that stands or a first one */
peaceButtons=(f=>function(x,ws,small){
  const W=x&&pceWar(x.id);if(!W)return f.apply(this,arguments);
  const po=pceOffer(W,Date.now()),L=pceStake(x.id),land=L.g.length+L.k.length>0,sx=sxHas(S.uid,x.id),off=PCE.busy||!ccfMay()?' disabled':'',id=`data-id="${esc(x.id)}"${off}`,b=(at,t,c)=>`<button type="button" class="btn${c||''}" ${at} ${id}>${t}</button>`;
  if(po&&po.u===S.uid)return b('data-act="peace-withdraw"','Take the offer back',' ghost')+(land?b('data-pce="ask"','Change it…',' ghost'):'');
  if(po)return b('data-act="peace" data-terms="keep"',pceAsks(po)||sx?'Accept peace…':'Accept peace')+b('data-pce="off"','Refuse',' ghost')+(land?b('data-pce="ask"','Make another offer…',' ghost'):'');
  return land||sx?b('data-pce="ask"',x.npc?'Make peace…':'Offer peace…',' ghost'):b('data-act="peace" data-terms="keep"',x.npc?'Make peace':'Offer peace',' ghost');
})(peaceButtons);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-pce]');if(!el||el.disabled||!ccfMay())return;e.preventDefault();const a=el.dataset.pce,id=el.dataset.id;
  if(a==='take')pceTake(id,el);
  else if(a==='off'){const W=pceWar(id);if(W&&W.po)pceSay(pceSend(W,'off'));}
  else if(a==='ask')pceForm('ask',id,el);
  else{const u=lzMod('cacards');if(u)u.on(a,el);}});
document.addEventListener('change',e=>{const el=e.target;if(el&&el.dataset&&el.dataset.pceOn&&PCE.f){const u=lzMod('cacards');if(u)u.change(el);}});

/* ── what an offer says ── */
/* who hands over what, to this nation: give of its own hexes, get of nation nm's */
const pceTerms=(give,get,nm)=>!give&&!get?'Each side keeps the land it holds.':`${[give?`You hand over ${hexWord(give)}`:'',get?`${nm} hands you ${hexWord(get)}`:''].filter(Boolean).join(', and ')}. Each side keeps the rest of the land it holds.`;
/* how many hexes this nation gives by an offer or a peace of its own war, and gets */
const pceHexes=o=>{const g=(o.g||[]).length,k=(o.k||[]).length;return (o.u||o.by)===S.uid?[g,k]:[k,g];};
/* in the war box, above its score: the land the offer moves, which the box's own words do not know, or that one was refused */
ccfBox=(f=>function(W){
  const r=f.apply(this,arguments);if(!W||W.a!==S.uid&&W.d!==S.uid)return r;const now=Date.now(),po=pceOffer(W,now),att=W.a===S.uid,nm=esc(casName(att?W.d:W.a,att?W.dn:W.an)),card=h=>({top:`<div class="ccf pce" data-p="${esc(W.p)}">${h}</div>${r.top}`,foot:r.foot});
  if(po&&(pceAsks(po)||(po.g||[]).length)){const own=po.u===S.uid;return card(`<p class="ccf-h"><b>${own?'You offered peace':`${nm} offers you peace`}</b></p><p>${pceTerms(...pceHexes(po),nm)}${pceAsks(po)?` ${own?`${nm} can`:'You can'} take it until ${esc(peaceWhen(po.x,now))}. Until then the war goes on.`:''}</p>`);}
  return !po&&W.pr&&W.pr.u!==S.uid&&now-W.pr.t<7*DAY?card(`<p>${nm} refused your offer of peace.</p>`):r;
})(ccfBox);

/* ── as time passes ── */
function pceTick(){
  clearTimeout(PCE.t);const now=Date.now();let next=Infinity,ph='';
  for(const W of cwrMine()){const po=pceOffer(W,now);if(!po){if(W.st==='war'&&W.pr)ph+=W.p+'r'+W.pr.t+';';continue;}ph+=W.p+po.u+po.at+';';const x=pceEnds(W,po,now);if(x<Infinity)next=Math.min(next,x-now);}
  if(ph!==PCE.ph){PCE.ph=ph;cwrDraw();}
  if(next<Infinity)PCE.t=setTimeout(()=>{try{pceTick();cwrDraw();}catch(e){}},Math.min(6*3600000,Math.max(1000,next+300)));
}
cwrTick=(f=>function(){const r=f.apply(this,arguments);try{pceTick();}catch(e){}return r;})(cwrTick);

/* ── the first page and the bell: what the records' own notices do not say ── */
warNotice=(f=>function(){
  let h='';
  try{const now=Date.now();if(casHere()&&S.nation&&S.mode==='world')for(const W of cwrMine()){const po=pceOffer(W,now);if(!po||po.u===S.uid||!pceAsks(po))continue;const foe=W.a===S.uid?W.d:W.a,nm=casName(foe,W.a===S.uid?W.dn:W.an);
    h+=`<button class="notice war ccf-n" data-ca="ca1" data-act="visit" data-id="${esc(foe)}"><span class="notice-k">Peace</span><span>${esc(nm)} offers you peace, and asks for ${hexWord(po.k.length)}. You can take it until ${esc(peaceWhen(po.x,now))}.</span><span class="notice-go">Answer it →</span></button>`;}}catch(e){}
  return h+f.apply(this,arguments);
})(warNotice);
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!cwrHere())return [];const out=[],say=(t,txt)=>{if(t>0&&t<=now&&now-t<14*DAY)out.push({t,k:'war',kl:'War office',txt,go:'war'});};
  for(const W of cwrMine()){const att=W.a===S.uid,foe=att?W.d:W.a,who=casName(foe,att?W.dn:W.an),po=pceOffer(W,now),pc=W.st==='peace'&&W.pc.by?W.pc:null;
    if(po&&po.u!==S.uid&&pceAsks(po))say(po.at,`${who} offers you peace, and asks for ${hexWord(po.k.length)}. You can take it until ${peaceWhen(po.x,now)}.`);
    if(W.st==='war'&&W.pr&&W.pr.u!==S.uid)say(W.pr.t,`${who} refused your offer of peace.`);
    if(!pc)continue;const [give,get]=pceHexes(pc),them=docOf(foe),told=!!them&&(them.log||[]).some(l=>l&&l.k==='peace'&&l.a===S.uid&&l.t===pc.t);
    /* told by the other nation's own record too (0100-notifications.js): one line is enough, but for the land it moves */
    if(!told||give||get)say(pc.t,`${pc.ok?pc.by===S.uid?`${who} took your offer of peace`:`You took the peace ${who} offered`:pc.by===S.uid?`${who} did not answer your offer of peace, so it took effect`:`You did not answer the peace ${who} offered, so it took effect`}. The war is over.${give||get?` ${pceTerms(give,get,who)}`:''}`);
    if(W.brk)say(W.brk,`The land of your peace with ${who} was not handed over in time, so the truce between you is over.`);}
  return out;
});

/* ── the war channel, muted by the nation that is attacked ── */
const wchMayMute=H=>!!H&&H.d===S.uid&&!wchOver(H)&&casHere();
async function wchMute(c,on){
  const H=WCH.heads.get(c);if(!wchMayMute(H)||PCE.busy)return;PCE.busy='mute';let r=null,why='The server could not be reached. Check your connection and try again.';
  try{const a=await window.claude.use('civic');r=await a.request({op:'caChanMute',c,on});}catch(e){const k=e&&e.code;if(k!=='unavailable'&&k!=='internal'&&k!=='deadline-exceeded'&&e&&e.message)why=e.message;}
  PCE.busy='';if(!r||!r.ok){toast(why);return;}const h=WCH.heads.get(c);if(h)WCH.heads.set(c,{...h,mu:on});
  toast(on?'This war channel is muted. Offers in it still reach you.':'You hear of this war channel again.');RGC.foot='';wchDraw();
}
/* its button, in the drawer's foot and in the war office */
wchMuteBtn=H=>wchMayMute(H)?`<button type="button" class="linkish small wch-of" data-ca="ca1" data-wcm="${H.mu?'0':'1'}" data-id="${esc(H.c)}" aria-pressed="${H.mu===true}">${H.mu?'Unmute this channel':'Mute this channel'}</button>`:'';
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-wcm]');if(!el||!wchHere())return;e.preventDefault();wchMute(el.dataset.id,el.dataset.wcm==='1');});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caCards={PCE,pceWar,pceOffer,pceAsks,pceEnds,pceStake,pceSend,pceTake,pceTerms,pceHexes,pceTick,wchMute,offerPeace:(id,t)=>offerPeace(id,t),withdrawPeace:id=>withdrawPeace(id),peaceButtons:(x,w)=>peaceButtons(x,w,false),pairWar:(a,b)=>pairWar(a,b),warNotice:()=>warNotice(),ccfBox:W=>ccfBox(W)};}catch(e){}
