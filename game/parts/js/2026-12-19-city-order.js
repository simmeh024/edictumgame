/* ── the order of your own cities (VIT-G87SU, 19 December 2026) ──
   The capital first, then the others in the order they became yours, so a city you found, take or adopt joins the
   bottom of the list and every city keeps its place as the cities grow. Until then the list went largest first, and a
   captured city adopted by edict, which brings its whole population, landed right under the capital. rec.t is when the
   city joined your records (founded, captured or adopted); a record without one keeps its place in n.cities, which is
   the same order. The captured cities you hold but have not adopted, and other nations' cities, still go largest first
   (cpSorted). */
function cxJoinSorted(cs){
  const at=ct=>{const t=ct&&ct.rec?ct.rec.t:null;return typeof t==='number'&&Number.isFinite(t)?t:Infinity;};
  return cs.map((ct,i)=>({ct,i})).sort((a,b)=>(b.ct.cap?1:0)-(a.ct.cap?1:0)||at(a.ct)-at(b.ct)||a.i-b.i).map(x=>x.ct);
}
