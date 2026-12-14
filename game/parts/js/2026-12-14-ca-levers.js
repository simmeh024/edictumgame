/* ───────── The levers: a switch per feature group (docs/forbidden-reach.md › The levers; Citadel Ares 1a, #794) ─────────
   Admin portal › Forbidden Reach, just below the part switches: casus belli, campaigns, the market and aid, spies and
   leaks and bombing, demolitions and floods and mines, forgery and interception, each On, Forbidden Reach only or Off
   everywhere (CA_GROUPS and caLvOpen in the ca-core block, 0190-regions-after-load.js). The server reads them and
   refuses a switched-off group's ops (functions/ca-gate.js), and writes them, logged (functions/ca-levers.js).
   Only admins open the page, so the table and its buttons are a lazy page (game/lazy/calevers.js). What stays here: its
   state, the fetch and where it is drawn. */
const CLV={d:null,busy:'',err:'',ask:null,note:'',warn:''};
async function clvLoad(){
  if(CLV.busy)return;CLV.busy='load';CLV.err='';
  try{CLV.d=await adminRequest({op:'caLv'});}catch(e){CLV.err=e.message||'The feature switches could not be fetched.';}
  CLV.busy='';if(S.view==='admin-forbidden')render();
}
/* what the lazy file may use of the game (an object's keys survive minification; the game's own names do not) */
LZ_API.calevers=()=>({S,CLV,CA_PARTS,esc,render,adminRequest,adminTime,toast,clvLoad});
/* drawn by caAdmSection, below the part switches */
function caLvSection(){
  if(!S.isOwner)return '';
  if(!CLV.d&&!CLV.busy&&!CLV.err)setTimeout(clvLoad,0);
  const m=lzMod('calevers');
  return m?m.view():`<section class="section clv" aria-labelledby="clv-h"><h2 class="h2" id="clv-h">Feature switches</h2>${lzWait('calevers','the feature switches')}</section>`;
}
go=(f=>function(v){if(v==='admin-forbidden'&&S.view!=='admin-forbidden')Object.assign(CLV,{d:null,busy:'',err:'',ask:null,note:'',warn:''});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.clv={CLV,clvLoad,caLvSection};}catch(e){}
