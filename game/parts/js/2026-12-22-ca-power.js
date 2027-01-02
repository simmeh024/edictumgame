/* ───────── Citadel Ares: Military Power, protection and new nations (#839; docs/ca-power.md; ideas 20, 274, 452 and 491) ─────────
   The server sums a nation's armed forces into its Military Power Index (functions/ca-power.js). Its title, Militia up
   to Hyperpower, is public: it is on the region's base map, which the bases part follows (CAB.sum), and the factbook of
   every player's nation shows it. The index itself only its own player is told, on the Military power card of their
   Nation page. Below 10 million people that card is locked ("Opens at 10M").
   Too small to attack: before a war on a player's nation is declared, the page asks the server whether it may be (civic
   op caPower {d}), and the war box shows its answer in the server's own words instead of the button, and whether the
   other one may attack this one. The server judges it again with the save that declares the war (functions/civic.js) and
   at each march's departure: a save refused for it (ca_war_small, ca_war_new, or for want of a casus belli, ca_war_casus) takes the war back out of the record here
   and is sent again without it (cpwRefused, asked by writeRemote).
   The drawing is a lazy page, capower (game/lazy/capower.js). This part keeps what must work before it arrives: the
   question, its answers, the declaration's check and its undoing.
   Dark: asked, drawn and checked only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is
   off. Its outermost elements carry data-ca="ca1". */
/* me: the server's last answer about this nation; vs: about others, by id; ask: the questions under way ('' its own);
   head: the ledger the last answer was given for; undo: how to take a declaration back, by nation */
const CPW={key:'',me:null,at:0,err:0,head:null,vs:new Map(),ask:new Set(),undo:new Map(),asks:0};
const CPW_OWN=600000,CPW_VS=300000,CPW_AGAIN=30000;
LZ_API.capower=()=>({S,CPW,CAB,esc,caCfg,popNow,fmtPopShort,fmtPop,fmtDate,peaceWhen,cpwTitle,cpwLocked});
/* the titles, as the server names them (functions/ca-forces.js CA_TITLES; test/ca-power.test.mjs) */
const CPW_TITLES=Object.freeze({militia:'Militia',standing:'Standing Army',regional:'Regional Power',great:'Great Power',super:'Superpower',hyper:'Hyperpower'});
/* a nation's title: its public summary's. One without a summary holds no base yet: a Militia */
function cpwTitle(id){const s=CAB.sum.get(id),k=s&&s.title||'militia';return Object.prototype.hasOwnProperty.call(CPW_TITLES,k)?k:'militia';}
/* the people a military career starts at (bases.popFor's first value), in millions, while this nation has fewer; or 0 */
function cpwLocked(n,now){const v=caCfg('bases.popFor'),open=Array.isArray(v)&&v[0]>0?v[0]/1e6:0;return open&&popNow(n,now)<open-1e-6?open:0;}
function cpwHere(){const key=S.uid&&REG&&caHere('ca1')?S.uid+'|'+REG.id:'';if(key!==CPW.key)Object.assign(CPW,{key,me:null,at:0,err:0,head:null,vs:new Map(),ask:new Set()});return !!key;}
/* ask the server: about this nation (id ''), or whether a war with nation id may start. → its answer, or null */
async function cpwAsk(id){
  if(!cpwHere()||OBS||PV||!S.nation||S.mode!=='world'||CPW.ask.has(id))return null;
  const key=CPW.key,head=CDV.head;CPW.ask.add(id);CPW.asks++;let r=null;
  try{const api=await window.claude.use('civic');r=await api.request(id?{op:'caPower',d:id}:{op:'caPower'});}catch(e){r=null;}
  if(CPW.key!==key)return null;
  CPW.ask.delete(id);const now=Date.now(),ok=!!(r&&r.ok);
  if(ok){CPW.me=r;CPW.at=now;CPW.head=head;CPW.err=0;}else if(!id){CPW.err=now;setTimeout(()=>cpwAgain(key,now),CPW_AGAIN+500);}
  if(id)CPW.vs.set(id,{at:now,vs:ok&&r.vs||null});
  if(S.view==='map'){if(id)updateMapPanel();}else if(S.view==='nation'||S.view==='visit'||S.view==='war')render();else if(S.view==='intel'&&id&&typeof cspDrawn==='function')cspDrawn();
  return ok?r:null;
}
/* the card says a failed answer is asked again shortly, and nothing else may draw the page again meanwhile: ask, unless the
   player has left the page or an answer came since (at: when it failed) */
function cpwAgain(key,at){if(CPW.key===key&&CPW.err===at&&S.view==='nation')cpwAsk('');}
/* what is known of a war with nation id: its answer while it is fresh, asked again when it is not (a failure after half
   a minute); null while nothing is known */
function cpwVs(id){
  if(!cpwHere())return null;const v=CPW.vs.get(id),now=Date.now();
  if(!v||now-v.at>(v.vs?CPW_VS:CPW_AGAIN))setTimeout(()=>cpwAsk(id),0);
  return v&&v.vs||null;
}
/* this nation's own answer: asked as its card is drawn, again after ten minutes or when its army changed */
function cpwOwn(){
  if(!cpwHere())return null;const now=Date.now();
  if(now-CPW.err>CPW_AGAIN&&(!CPW.me||now-CPW.at>CPW_OWN||(CPW.head!==CDV.head&&now-CPW.at>CPW_AGAIN)))setTimeout(()=>cpwAsk(''),0);
  return CPW.me;
}
/* the title in the factbook, on every nation's page: a computer nation's once it has its army (#810) */
factbook=(f=>function(n,now,live,id){
  const h=f.apply(this,arguments);if(!n||!caHere('ca1')||(n.npc&&!CAB.sum.has(id)))return h;
  return h.replace(/<div><dt>Army<\/dt><dd>[\s\S]*?<\/dd><\/div>/,m=>m+`<div class="cpw-fb" data-ca="ca1"><dt>Military power</dt><dd>${esc(CPW_TITLES[cpwTitle(id)])}</dd></div>`);
})(factbook);
/* the Military power card, on the player's own Nation page */
NATION_SECTIONS.push(nvTag('overview',(x,now)=>{
  if(!x||!x.me||!caHere('ca1'))return '';
  const u=lzMod('capower');return u?u.card(x.n,now||Date.now(),OBS||PV?null:cpwOwn()):`<section class="section" data-ca="ca1" aria-label="Military power">${lzWait('capower','your military power')}</section>`;
}));
/* the war box of a player's nation: the server's word on a war with it, where one could be declared */
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!h||!x||x.me||x.npc||!S.nation||!caHere('ca1')||!/data-act="war-(ask|declare)"/.test(h)||casReady(x.id))return h;
  const v=cpwVs(x.id),u=v&&lzMod('capower');return u?u.box(h,v,x):h;
})(warControls);
/* a declaration waits for the server's word, so none is made that the save would be refused for. How to take it back is
   kept, should the save be refused all the same (the other nation changed meanwhile) */
declareWar=(f=>function(id){
  const x=findNation(id);if(!x||x.npc||x.me||!S.nation||!caHere('ca1')||warWith(id).war)return f.apply(this,arguments);
  const args=arguments,go=()=>{const before=S.nation,r=f.apply(this,args);if(typeof cundMark==='function')cundMark(id,before);if(typeof cptMark==='function')cptMark(id,before);if(S.nation!==before&&S.nation.wars&&S.nation.wars[id]){const ops=[];actDiff(S.nation,before,[],ops,0);CPW.undo.set(id,ops);}return r;};
  const said=v=>{if(!v.out.why)return go();S.confirmWar=null;toast(v.out.say);if(S.view==='map')updateMapPanel();else render();};
  /* a casus belli between the two was weighed when it was sent: its war may begin (2026-12-23-ca-casus.js) */
  if(casReady(id))return go();
  /* how old the answer is, in real time: no span of the region's */
  const v=CPW.vs.get(id),now=Date.now();if(cpwHere()&&v&&v.vs&&now-v.at<60000)return said(v.vs);
  if(CPW.ask.has(id)){toast('Your generals are still weighing that war. Try again in a moment.');return;}
  return cpwAsk(id).then(r=>{if(r&&r.vs)said(r.vs);else toast('That war could not be checked just now. Try again in a moment.');});
})(declareWar);
/* a save refused for a war it declares (writeRemote): the war leaves the record, as if it had never been declared, and
   the save goes again. So do a war with a nation that has left the region or is gone, one the recruits' pact forbids, and
   the eleventh in one save (functions/civic.js). False when it was refused for something else */
function cpwRefused(e){
  if(!e||!/^(ca_(war_(small|new|casus)|cas_[a-z]+|und_[a-z]+|al_[a-z]+)|invalid_opponent|rc_pact|war_many)$/.test(e.code)||!S.nation)return false;
  const id=e.details&&typeof e.details.d==='string'?e.details.d:'';if(!id||!S.nation.wars||!S.nation.wars[id])return false;
  const n=clone(S.nation);let ok=false;
  for(const op of CPW.undo.get(id)||[])try{if(actApply(n,op))ok=true;}catch(x){}
  /* declared before this page was loaded: the war, and the word of it, go */
  if(!ok||(n.wars&&n.wars[id]&&n.wars[id].t===S.nation.wars[id].t)){n.wars={...n.wars};delete n.wars[id];n.log=(n.log||[]).filter(l=>!(l&&l.k==='war'&&l.a===id&&l.t===S.nation.wars[id].t));
    const w=(n.wh||[]).filter(w=>w&&w.w===id).pop();if(w&&w.b&&!(n.peace&&n.peace[id]))n.peace={...(n.peace||{}),[id]:w.b};}
  CPW.undo.delete(id);CPW.vs.delete(id);if(S.confirmWar===id)S.confirmWar=null;
  if(S.relMsg&&S.relMsg.id===id)S.relMsg=null;S.warMsg='';commit(n);toast(e.message||'That war could not be declared.');
  if(S.view==='map'){updateMapPanel();redrawMaps();}else render();
  return true;
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caPower={CPW,cpwAsk,cpwTitle,cpwRefused,warControls:x=>warControls(x),declareWar:id=>declareWar(id),ui:()=>lzMod('capower')};}catch(e){}
