/* ───────── the Research page's way in to pages kept on the server (27 December 2026; docs/server-pages.md) ─────────
   A nation with the whole Research Programme asks the server for its pages (rsmAsk), quietly: most have none yet, and hear
   nothing. The page that comes, sp-core, may stand in for the whole Research page (view) or for the categories of its tree
   (tree); while it answers null, or if it makes a mistake, the page is as it always was. */
const RSM={next:0,bad:0};
const rsmAll=n=>{const p=n&&rsOf(n);return !!p&&!!p.i&&rsCount(rsBitsOf(p))>=RS_N;};
const rsmGet=part=>spgLoad(part,p=>alReq({op:'spAsk',p}));
function rsmAsk(){
  if(OBS||PV||S.mode!=='world'||LZ.mods['sp-core']||Date.now()<RSM.next||!rsmAll(S.nation))return;
  RSM.next=Date.now()+10*60e3;rsmGet('core').catch(()=>{});
}
/* what those pages may use of the game */
for(const part of ['core','page','pics'])LZ_API['sp-'+part]=()=>({S,RSU,SXS,esc,fill:(...a)=>fill(...a),fmtDate,fmtDur,fmtAmt,fmt0,roman,rsIco,RS_TRACKS,RS_TN,rsOf,rsBal,rsRate:(n,t)=>rsRate(n,t),stockNow:(n,t)=>stockNow(n,t),toast,render:(...a)=>render(...a),go:(...a)=>go(...a),spsDo,spsNow,sxN,sxC,ask:rsmGet,issue:is=>rsmIssue(is),cities:()=>cthCities(),marks:()=>mkApi(),laws:n=>lwList(n),picks:()=>edkPicks(),last:()=>edkLast(),back:()=>edkBackDue(),both:()=>edkBothDue(),trip:()=>xvApi(),past:n=>cthPast(n),poses:STA_SUB,statue:(...a)=>staSVG(...a),soon:(...a)=>rshSoon(...a),enemies:()=>enemies(),nations:()=>S.world||{},myId:()=>myId(),flagSVG:(...a)=>flagSVG(...a),rsCount:n=>{const p=rsOf(n);return p?rsCount(rsBitsOf(p)):0;}});
const rsmMod=()=>{const m=LZ.mods['sp-core'];return m&&!OBS&&!PV&&rsmAll(S.nation)?m:null;};
const rsmTry=f=>{try{return f()||'';}catch(e){if(!RSM.bad++)console.warn('server page',e);return '';}};
rsView=(f=>function(now){
  rsmAsk();const m=rsmMod(),std=()=>f.call(this,now);
  return m&&m.view&&rsmTry(()=>m.view(S.nation,now||Date.now(),std))||std();
})(rsView);
rsTreeHTML=(f=>function(n,now){
  const h=f.apply(this,arguments),m=rsmMod(),i=m&&m.tree?h.indexOf('<div class="rs-eras'):-1;
  return i<0?h:rsmTry(()=>m.tree(n,now,h.slice(0,i),h.slice(i)))||h;
})(rsTreeHTML);
/* asked again once a save is in: the last technology may have been in it */
window.addEventListener('edictum:saved',()=>rsmAsk());
setTimeout(rsmAsk,4000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.researchMore={RSM,rsmAsk,rsmAll};}catch(e){}
