/* ───────── Citadel Ares: what a nation can lose at most (#849; docs/ca-caps.md; ideas 269, 451, 465 and 467) ─────────
   The server keeps the limits (functions/ca-cap-core.js, ca-cap.js): in 21 hours a nation loses at most caps.land hexes to all its
   attackers together, and in a day of its region at most caps.units of its units are destroyed in its defence; what is over is
   battered, and fights less well until a refit. This part keeps what the page adds to that:
     - the nation's own count of the day (caForces/{uid}/cap/day), followed while its War Room is open, which shows it beside
       what was lost (game/lazy/cawarroom.js), with the server's own rules (cacapcore, written by node tools/ca-cap-lazy.mjs);
     - each other nation that attacks the same one wears an attacker down faster (cpsGang: wrWarWeight, wwState);
     - an attack of today's game that is refused because the land cannot pass now says why (cpsFullSay).
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
const CPS={day:null,key:'',off:null,reads:0};
const CPS_KEYS=['caps.land','caps.units','caps.weak','caps.gang'];
LZ_API.cacapcore=()=>({});
const cpsVals=()=>Object.fromEntries(CPS_KEYS.map(k=>[k,caCfg(k)]));
function cpsFollow(){
  const on=!!(S.db&&REG&&S.nation&&S.uid&&S.mode==='world'&&S.view==='war'&&!OBS&&!PV&&caHere('ca1')),key=on?S.uid+'|'+REG.id:'';
  if(key===CPS.key)return;if(CPS.off)try{CPS.off();}catch(e){}Object.assign(CPS,{off:null,key,day:null});if(!on)return;
  const again=()=>{if(CPS.key===key&&S.view==='war')quietRender();};lzLoad('cacapcore').then(again,()=>{});
  CPS.off=S.db.doc('caForces/'+S.uid+'/cap/day').as('ca.cap-day').onSnapshot(s=>{if(CPS.key!==key)return;CPS.reads++;const d=s.exists?s.data()||{}:{};CPS.day=d.reg===undefined||d.reg===REG.id?d:{};again();},()=>{});
}
shell=(f=>function(){try{cpsFollow();}catch(e){}return f.apply(this,arguments);})(shell);
/* what the War Room is told: the rules, their numbers and the day; null until all of it is here */
function cpsNow(){const M=lzMod('cacapcore');return M&&CPS.day?{M,V:cpsVals(),day:CPS.day,win:regMs(M.UNITS_MS)}:null;}

/* ── several attackers ── */
/* how much faster this nation's war with nation id wears it down: only where it is the attacker, for each other player's nation that
   attacks the same one. 1 for any other war */
function cpsGang(id){
  const k=caHere('ca1')?caCfg('caps.gang'):0;if(!(k>0)||NPC_SET.has(id)||pairWar(myId(),id).agg!==myId())return 1;
  return 1+k*wrWarsOf(id).filter(w=>w.id!==myId()&&!NPC_SET.has(w.id)&&pairWar(id,w.id).agg===w.id).length;
}
/* ── an attack of today's game on land that cannot pass now ── */
const cpsFullSay=(nm,ms)=>`${nm} has lost as much land as it can in 21 hours, to all its enemies together. ${ms>0?`You can attack its land again in ${fmtWait(ms)}.`:'You can attack its land again later.'} Your army lost no readiness.`;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caCaps={CPS,vals:cpsVals,now:cpsNow,gang:cpsGang,follow:cpsFollow,weary:now=>wwState(S.nation,now)};}catch(e){}
