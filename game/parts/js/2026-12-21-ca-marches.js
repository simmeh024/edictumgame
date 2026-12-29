/* ───────── Citadel Ares: marches (#825, #831; docs/ca-marches.md; ideas 139, 140, 141, 142, 435, 468, 470 and 493) ─────────
   An attack is a march: a division leaves its base, travels a route hex by hex, and fights when it arrives. The server
   keeps every march (functions/ca-march.js), and its resolver works out the time left again when the ground changes on
   the way (functions/ca-march-due.js). The rules, routes, speeds, the time of each hex and supply, are a lazy page,
   camarchcore: the very module the server runs (functions/ca-march-core.js, written by node tools/ca-march-lazy.mjs), so
   a page never times a march differently. The march on the map (#836: 2026-12-23-ca-march-map.js) draws by it, and picking a
   division for a hex (#826: game/lazy/casend.js) asks for it too, with the region's clock (regMs).
   In the field (#831): this part follows the nation's own marches that are not over (caForces/{uid}/mar, listener
   ca.marches), for the division cards on the Cities page (game/lazy/cadivs.js: where a division is, its supply, Order
   home); it asks the server for what falls due when one does (op caResolve); and it puts the land a division took in the
   nation's record. That conquest (cq) comes sealed by the referee's key, as an attack's does today, so every map counts it
   the same way (territory). It is taken once: n.caq is the time of the last one taken, and the ones won while the player
   was away are asked for when the page starts following.
   Dark: followed, drawn and sent only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is
   off. */
LZ_API.camarchcore=()=>({});
/* all: the marches not over, by id (null until read); cq: the conquests seen, by time and hex; back: the ones won while
   away were read */
const CMR={all:null,cq:new Map(),back:false,off:[],key:'',reads:0,err:'',at:0,asked:0,t:0};
const CMR_ST=Object.freeze(['go','in','stop','back']);
NORM_HOOKS.push((n,d)=>{if(typeof d.caq==='number'&&Number.isFinite(d.caq)&&d.caq>0)n.caq=d.caq;else delete n.caq;});
const cmrSince=n=>Math.max(Number(n.caq)||0,Number(n.founded)||0);
/* a conquest as the server sealed it, or null */
function cmrCq(m){const q=m&&m.reg===REG.id&&m.cq;return q&&Number.isInteger(q.c)&&q.c>=0&&q.c<MAP.N&&typeof q.t==='number'&&Number.isFinite(q.t)&&typeof q.d==='string'&&q.d&&typeof q.s==='string'&&typeof q.s2==='string'?{c:q.c,t:q.t,d:q.d,s:q.s,s2:q.s2}:null;}
function cmrSee(m){const q=cmrCq(m);if(q)CMR.cq.set(q.t+':'+q.c,q);}
/* the conquests not in the record yet, oldest first. One the record has a later word on (the hex taken again since) is
   passed over */
function cmrTake(){
  const n0=S.nation;if(!CMR.back||!n0||S.mode!=='world'||OBS||PV||!caHere('ca1'))return;
  const since=cmrSince(n0),due=[...CMR.cq.values()].filter(q=>q.t>since).sort((a,b)=>a.t-b.t),now=Date.now();
  if(!due.length||now-CMR.at<3000)return;CMR.at=now;
  const n=clone(n0),took=[];if(!Array.isArray(n.log))n.log=[];
  for(const q of due){if((n.conq||[]).some(e=>e&&e.c===q.c&&e.t>=q.t))continue;
    n.conq=dedupeConq((n.conq||[]).concat(q));REF.ok.set(refK(myId(),q),true);took.push(q);
    n.log.unshift({t:q.t,k:'conq',a:q.d,b:(S.world[q.d]&&S.world[q.d].name)||(q.d.startsWith('npc-')&&nameOf(q.d))||'another nation',fx:landName(q.c),c:q.c});}
  n.caq=due[due.length-1].t;n.log=n.log.slice(0,60);commit(n);
  if(!S.nation||S.nation.caq!==n.caq||!took.length)return;
  const q=took[took.length-1];
  /* CMR.told: the battle pop-up (2026-12-26-ca-battle-popup.js) says so itself, once it has shown the battle */
  if(!(CMR.told&&CMR.told(took)))toast(took.length===1?`Your division took a hex ${placePhrase(q.c)}.`:`Your divisions took ${took.length} hexes.`);
  try{redrawMaps();}catch(e){}
}
/* a march falls due: the server is asked for it at once, once every 30 seconds at most, as for a base's upgrade (cabDue) */
function cmrDue(){
  clearTimeout(CMR.t);if(!CMR.all||!caHere('ca1'))return;
  const now=Date.now();let soon=Infinity;
  for(const m of CMR.all.values()){const at=m.st==='go'?m.end:m.st==='back'?m.hm:0;if(at>0)soon=Math.min(soon,at);}
  if(soon===Infinity)return;
  if(soon<=now){if(now-CMR.asked>=30000){CMR.asked=now;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}soon=CMR.asked+30000;}
  CMR.t=setTimeout(()=>{try{cmrDue();if(S.view==='cities')render();}catch(e){}},Math.min(Math.max(1000,soon-now+1500),6*3600000));
}
function cmrStop(){for(const f of CMR.off)try{f();}catch(e){}clearTimeout(CMR.t);Object.assign(CMR,{off:[],key:'',all:null,cq:new Map(),back:false,err:'',asked:0});}
function cmrFollow(){
  const on=!!(S.db&&S.nation&&S.uid&&REG&&caHere('ca1')),key=on?S.uid+'|'+REG.id:'';
  if(key===CMR.key)return;
  cmrStop();if(!on)return;
  CMR.key=key;const path='caForces/'+S.uid+'/mar',mine=()=>CMR.key===key;
  CMR.off.push(S.db.collection(path).where('st','in',CMR_ST).as('ca.marches').onSnapshot(qs=>{CMR.reads++;if(!mine())return;
    CMR.all=new Map(qs.docs.map(d=>[d.id,Object.assign({},d.data(),{id:d.id})]).filter(([,m])=>m.reg===REG.id));CMR.err='';
    for(const m of CMR.all.values())cmrSee(m);cmrTake();cmrDue();if(S.view==='cities')render();else if(S.view==='map')mapNews();},
    ()=>{CMR.err='Your marches could not be read just now.';}));
  S.db.collection(path).where('cw','>',cmrSince(S.nation)).get().then(qs=>{if(!mine())return;for(const d of qs.docs)cmrSee(d.data());CMR.back=true;cmrTake();},()=>{if(mine())CMR.back=true;});
}
shell=(f=>function(){try{cmrFollow();cmrTake();}catch(e){}return f.apply(this,arguments);})(shell);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caMarches={CMR,cmrTake,cmrDue,cmrSince,core:()=>lzMod('camarchcore')};}catch(e){}
