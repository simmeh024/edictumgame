/* ───────── Citadel Ares: an army nobody commands, and leaving the region (#851; docs/ca-quit.md) ─────────
   The army of a nation nobody plays fades with it: that is the server's work (functions/ca-quit-core.js). This page says what
   happened to a player who comes back: on the card "While you were away", and on the Cities page when the whole army is gone. The
   morale of a base and an order that waits say it themselves (game/lazy/caupkeep.js, game/lazy/caorders.js).
   And a nation at war, with a casus belli open or with divisions away from their bases cannot move to another region: the World
   page says why instead of asking (cquHeld), and a move the server refuses is taken back (cquRefused).
   Dark: nothing is said or held where Citadel Ares 1 is off (caHere('ca1')). */
/* the nation as it was before a move, and the number of its last action then */
const CQU={was:null,c:0};
const cquNote=()=>{const A=caHere('ca1')&&CDV.army,q=A&&A.mo&&A.mo.q;return q&&typeof q==='object'&&typeof q.t==='number'?q:null;};
/* why this nation cannot move now, each in a sentence; [] when it can. The server decides (functions/ca-quit-leave.js moveHeld) */
/* here: only what holds the capital in its place (2027-01-13-move-capital.js), which troops away from home do not */
function cquHeld(here){
  const n=S.nation;if(!n||OBS||PV||S.mode!=='world'||!caHere('ca1'))return [];
  const out=[],now=Date.now(),me=S.uid,at=new Map(),cas=new Map();
  for(const W of cwrMine())if(W.st==='war'){const f=W.a===me?W.d:W.a;at.set(f,casName(f,W.a===me?W.dn:W.an));}
  for(const id of Object.keys(n.wars||{}))if(NPC_SET.has(id)&&warIn(n,id))at.set(id,nameOf(id));
  for(const c of [...CCB.out.values(),...CCB.in.values()])if(c.open===true&&(c.st==='on'&&c.a>now||c.st==='gave'&&!(c.g&&c.g.ok===true))){const f=c.u===me?c.d:c.u;if(!at.has(f))cas.set(f,casName(f,c.u===me?c.dn:c.un));}
  if(at.size)out.push(`${n.name} is at war with ${list([...at.values()])}. Make peace or surrender first, or wait until it is over by itself.`);
  if(cas.size)out.push(`A casus belli is open between ${n.name} and ${list([...cas.values()])}. It has to be settled, or to run out, first.`);
  const away=here?0:Object.values(CDV.army&&CDV.army.div||{}).filter(d=>d&&d.mr).length;
  if(away)out.push(`${away===1?'One of your divisions is':cap1(numWord(away))+' of your divisions are'} away from ${away===1?'its base':'their bases'}. Call ${away===1?'it':'them'} home first.`);
  return out;
}
/* moveTo is about to save the move: how to undo it */
function cquKeep(n0){CQU.was=clone(n0);CQU.c=commitNo;}
/* the server refused the move (writeRemote, as for a war it refuses): the nation is as it was before it, and stays */
function cquRefused(e){
  if(!e||!/^ca_move_(war|casus|away)$/.test(e.code)||!S.nation||!CQU.was||(S.nation.reg||REG.id)===REG.id)return false;
  const n=CQU.was;n._rev=S.nation._rev;
  ownActs=ownActs.filter(a=>a.c<=CQU.c);if(ownActsBroken>CQU.c)ownActsBroken=0;
  CQU.was=null;S.nation=n;S.moving='';moveBusy=false;S.wrAsk=null;commit(clone(n));
  /* p: ahead of what the move seemed to earn */
  toast({m:e.message||'Your nation cannot move to another region now.',p:true});render();return true;
}
cpwRefused=(f=>function(e){return cquRefused(e)||f.apply(this,arguments);})(cpwRefused);
/* the card "While you were away": the army */
function cquBack(){
  const q=cquNote();if(!q)return '';const c=q.c>0?q.c:0,wait=[...(COR.all||new Map()).values()].some(o=>o.st==='on'&&o.wt);
  return `<section class="card" data-ca="ca1"><h2 class="h3">The army</h2><p>${c?`${c===1?'One unit':c.toLocaleString('en-US')+' units'} deserted while nobody commanded your army, and `:'Nobody deserted your army, but '}the morale at your bases fell. It rises again now that you are back.${wait?' Units you had ordered wait at your factories, and come in within the hour.':''}</p></section>`;
}
fadeBackView=(f=>function(){const h=f.apply(this,arguments);let x='';try{x=cquBack();}catch(e){}const i=x?h.lastIndexOf('</div>'):-1;return i<0?h:h.slice(0,i)+x+h.slice(i);})(fadeBackView);
/* the Cities page of a nation whose army left while it slept, until it founds a base again */
function cquLeft(){
  const l=caHere('ca1')&&CDV.army&&CDV.army.lf;if(!l||typeof l!=='object'||!(l.t>0)||!Array.isArray(CAB.mine)||cabMine().length)return '';
  const u=l.u>0?`${l.u.toLocaleString('en-US')} ${l.u===1?'unit':'units'}`:'',b=l.b>0?`${l.b} military ${l.b===1?'base':'bases'}`:'';
  return u||b?`<section class="section cqu-left" data-ca="ca1" aria-label="Your army left"><p class="cmp-warn" role="note"><b>Your army left while nobody played ${esc(S.nation.name)}.</b> ${esc(list([b,u].filter(Boolean)))} went with it on ${esc(fmtDate(l.t))}. What you have researched and designed is still yours: found a base to begin again.</p></section>`:'';
}
citiesView=(f=>function(){const h=f.apply(this,arguments);let x='';try{x=S.nation&&cellOf(S.nation.loc)>=0?cquLeft():'';}catch(e){}return h+x;})(citiesView);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caQuit={CQU,held:()=>cquHeld(),back:()=>cquBack(),left:()=>cquLeft(),refused:e=>cquRefused(e),keep:()=>cquKeep(S.nation),move:(r,w)=>moveTo(r,w)};}catch(e){}
