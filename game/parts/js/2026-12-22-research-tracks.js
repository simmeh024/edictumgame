/*@eager: what the later research tracks do reaches the economy, the cities, migration and the stockpile, which are worked out from the first page on*/
/* ───────── what Exploration, Culture and Statecraft do (22 December 2026) ─────────
   The owner's three later research tracks (docs/research.md › The six tracks). The technologies, their icons and their
   prices stand with the first three in 1010-player-survey.js (RS_DATA x, c and s); rsFxN adds up what a nation has
   researched and caps it (RS_FX_CAP, the catalogue's own totals). Here each effect that can be hung on a function is:

     xr  expedition rolls            xd, xt  fleeting parties' rest and travel (an expedition's own time: xuTimeK, 0110)
     xc  expedition supplies         xo      expeditions' reach
     ds, dr  sea finds and the salvage ships' reach        lv, lc, lu  settlers' voyages, a colony's price, its upkeep
     ro  colony referendums          mv, mf, mr, tk        the museum's visitors, floors, restorations and takings
     tg  goods from tourists         pd      a parade's price       cm  city mood        ap  appeal to migrants
     gl  governors' loyalty

   The rest act in place: ch lndReachOf (1060), ld lnuWait (2026-12-18-colony-union), co mpCutBill (1170), pm pdMoodOf
   (1180), eh ec es gw ew the embassies (0870), sl sxLevyK (1130), pc prvFxOf (0380), mc mdCap (0450); and mdt and dig, as
   the first three tracks' own, in 1010. Everything is worked out by the player's own game, as it was before; the server
   holds the research itself to its rules (functions/research-rules.js). */
/* a price with a share taken off, never below one of anything it asks for */
function rsCut(o,k){if(!(k>0))return o;const v={};for(const r in o)v[r]=o[r]>0?Math.max(1,Math.round(o[r]*(1-k))):o[r];return v;}

/* ── Exploration ── */
EXP_MODS.push(n=>{const v=n?rsFxN(n).xr:0;return v?[['your national research',v]]:[];});
xuResK=(f=>function(n,r){return f.apply(this,arguments)*(1-rsFxN(n).xc);})(xuResK);
expRange=(f=>function(n){return f.apply(this,arguments)+rsFxN(n).xo;})(expRange);
xuParty=(f=>function(n){const P=f.apply(this,arguments),F=rsFxN(n);if(F.xt)P.t*=1-F.xt;if(F.xd)P.cd=Math.max(5*60000,P.cd-F.xd*60000);return P;})(xuParty);
/* every Harbour of the nation's hauls more and sends its ship further (the haul is held to DS_HM_MAX) */
dsHarbours=(f=>function(n){
  const H=f.apply(this,arguments),F=rsFxN(n);if(!F.ds&&!F.dr)return H;
  return H.map(h=>Object.assign({},h,{hm:Math.min(DS_HM_MAX,Math.round(h.hm*(1+F.ds))),reach:h.reach+F.dr}));})(dsHarbours);
/* a colony on free or abandoned land: a hostile landing (kind h) is war, and costs what it costs */
lndCost=(f=>function(d,kind,ty){const o=f.apply(this,arguments);return kind==='h'?o:rsCut(o,rsFxN(S.nation).lc);})(lndCost);
lndPlan=(f=>function(T,c,ty){const P=f.apply(this,arguments),k=P&&P.ok&&P.kind!=='h'?rsFxN(S.nation).lv:0;if(k)P.ms=Math.max(LND_RULES.minMin*60000,Math.round(P.ms*(1-k)/60000)*60000);return P;})(lndPlan);
lndUpkeepOf=(f=>function(K,n){const o=f.apply(this,arguments),k=rsFxN(n===undefined?S.nation:n).lu;if(k)for(const r in o)o[r]*=1-k;return o;})(lndUpkeepOf);
lnuOdds=(f=>function(n,T,i,K){const v=f.apply(this,arguments),k=rsFxN(n).ro;return k?clamp(v+k,LND_UNION.odds.min,LND_UNION.odds.max):v;})(lnuOdds);

/* ── Culture ── */
mwVisitors=(f=>function(n){const v=f.apply(this,arguments),k=rsFxN(n).mv;return k?Math.round(v*(1+k)/100)*100:v;})(mwVisitors);
mwTakings=(f=>function(n){const T=f.apply(this,arguments),k=rsFxN(n).tk;if(k&&T.goods>0)T.goods=Math.round(T.goods*(1+k)*10)/10;return T;})(mwTakings);
/* the builders and the restorers are asked about the player's own museum only */
mwFloorMs=(f=>function(){return Math.round(f.apply(this,arguments)*(1-rsFxN(S.nation).mf));})(mwFloorMs);
mwRestoreCost=(f=>function(){const R=f.apply(this,arguments);R.cost=rsCut(R.cost,rsFxN(S.nation).mr);return R;})(mwRestoreCost);
fxTouristGoods=(f=>function(n){const g=f.apply(this,arguments),k=g>0?rsFxN(n).tg:0;return k?Math.round(g*(1+k)*10)/10:g;})(fxTouristGoods);
pdCost=(f=>function(n){return rsCut(f.apply(this,arguments),rsFxN(n).pd);})(pdCost);
migAppeal=(f=>function(x){const a=f.apply(this,arguments);let p=0;try{p=rsFxN(x&&x.n).ap;}catch(e){}return a+p;})(migAppeal);
/* the mood of every city the nation founded and still holds, as a parade's (1180): half points add up, then round */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);let d=0;
  try{const T=ct.tT,hi=T?T.owner[ct.c]:-1,x=hi>=0?T.list[hi]:null;if(x&&!x.npc&&T.byId[ct.fid]===hi)d=rsFxN(x.n).cm;}catch(e){d=0;}
  if(!d)return m;
  let v=55;for(const [q] of m.parts)v+=q;m.parts.push([d,'Cultural research']);m.v=clamp(Math.round(v+d),0,100);return m;
})(cxMood);

/* ── Statecraft ── */
prvLoyAim=(f=>function(n,p){const v=f.apply(this,arguments),g=p.q.g,k=g&&!g.ac?rsFxN(n).gl:0;return k?clamp(v+k,5,95):v;})(prvLoyAim);
