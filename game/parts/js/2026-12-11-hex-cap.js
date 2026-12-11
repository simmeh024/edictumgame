/* ───────── the most land a nation may hold (11 December 2026) ─────────
   The owner: "update the max amount of hexes a nation can have to 7000, when this threshold is exceeded and players want
   to claim more, give a clear error message and offer to turn the remaining land credits for research credits, ratio
   then 10:1 land credit".
   HEX_MAX and claimLimit (the growth part) stop the land office at 7,000 hexes held, or at a full land record, and say
   why (claimShortWhy). Here: the rate the laboratory's land office pays once nothing more can be claimed, and the offer
   the refusals carry. Below the limit the land office pays RS_RULES.lcPer (25 land credits for one Research Credit) and
   counts them in n.nrp.lx; at the limit it pays RS_RULES.lzPer (10 for one) and counts them in n.nrp.lz. The server
   (functions/research-rules.js, rsSettle) pays lz at its own rate only to a record that shows at least RS_RULES.lzMin
   hexes (rsRecHexes: its core, claims and conquests, as functions/people-rules.js counts them), so the game offers the
   cap's rate only to such a record, and the usual rate to the rare nation that holds the land without it on record
   (land bought from others). Only whole Research Credits are paid for; the land credits left over stay. */
/* the hexes a record shows: its core, its claims and its conquests (the server's rsRecordHexes) */
function rsRecHexes(n){return CORE_HEXES+(Array.isArray(n&&n.claims)?n.claims.length:0)+(Array.isArray(n&&n.conq)?n.conq.filter(e=>e&&!e.n).length:0);}
/* nothing more can be claimed, and the record shows it: the cap's rate */
function rsCapRate(n){try{return !!n&&!n.npc&&claimRoom(n)<1&&rsRecHexes(n)>=RS_RULES.lzMin;}catch(e){return false;}}
/* land credits for one Research Credit, for this nation now */
function rsLandPer(n){return rsCapRate(n)?RS_RULES.lzPer:RS_RULES.lcPer;}
function rsLandRate(n){const per=rsLandPer(n);return `${per} land credits for one Research Credit`+(per<RS_RULES.lcPer?` (${RS_RULES.lcPer} below the limit)`:'');}
/* the offer, as a sentence to follow a refusal (the map's message, the automatic spending) */
function landCapLine(n,cr){
  if(!n||!(cr>0))return '';const per=rsLandPer(n),k=Math.floor(cr/per);
  if(!rsActive(n))return ` Once the National Research Laboratory is at work, its land office takes the ${fmt0(cr)} land ${cr===1?'credit':'credits'} you have left: ${rsLandRate(n)}.`;
  return k>0?` Your ${fmt0(cr)} land ${cr===1?'credit':'credits'} can go to the laboratory instead: ${rsLandRate(n)}, so ${fmt0(k)} Research ${k===1?'Credit':'Credits'}. The Research page’s land office takes them.`
    :` The laboratory’s land office takes ${rsLandRate(n)}, and you have ${fmt0(cr)}.`;
}
/* and as a block with its button, under a refusal on the map (the claim panel, the land box) */
function landCapHTML(n,cr){
  if(!n||!(cr>0))return '';const per=rsLandPer(n),k=Math.floor(cr/per);
  if(!rsActive(n))return `<p class="hint">${esc(rsIdleWhy(n)||'The National Research Laboratory is not at work yet.')} Once it is, its land office takes the land credits you have left: ${esc(rsLandRate(n))}.</p>`;
  if(k<1)return `<p class="hint">The laboratory’s land office takes ${esc(rsLandRate(n))}, and you have ${fmt0(cr)}.</p>`;
  return `<p class="hint">Your land credits can go to the laboratory instead: ${esc(rsLandRate(n))}.${cr>k*per?` The ${fmt0(cr-k*per)} left over stay yours.`:''}</p>
    <div class="row" style="margin-top:10px"><button type="button" class="btn" data-act="rs-land" data-v="${k}">Turn ${fmt0(k*per)} land credits into ${fmt0(k)} Research ${k===1?'Credit':'Credits'}</button></div>`;
}
