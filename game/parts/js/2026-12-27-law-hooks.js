/* ───────── hooks of laws (27 December 2026; docs/server-pages.md, Hooks) ─────────
   keep    its choice is the key of one of the nation's laws      keepMd  the mandate, for a law that is not in LW_UP
   What an edict's answer would do to that law is taken out before anything is done (lwHold), and the rest of the answer goes
   ahead. A record saved by a page from before this is put right at the next save. */
const LW_UP=new Set(['farmSubsidies','labMeat','clearFelling','openCastMining','oilDrilling','industrialStrategy','importTariffs','researchTenure','enhancedSport','sportsAcademy']);
const LW_FX={researchTenure:x=>`Research Credits +${5*x}%.`,enhancedSport:x=>`Scores at the Meridian Games +${10*x}%.`,sportsAcademy:x=>`${8*x} more in sporting events at the Meridian Games.`};
const lwKept=n=>{const k=n&&n.sx&&sxN(n,'keep')>0?sxC(n,'keep'):'';return typeof k==='string'&&Object.prototype.hasOwnProperty.call(POLICIES,k)?k:'';};
const lwWord=(n,x)=>{const w=sxW(n,'keep');return w&&typeof w[x]==='string'?w[x]:'';};
/* made by a resolution of the region's Assembly that is in force: its rulebook says so (asmBind: pn 'law', or 'had' where the
   nation had the law before). An entry from before that was kept counts where nothing else says where the law came from */
function lwAsm(n,k){
  const s=(n.pso||{})[k],own=!!(s&&s[1]);
  return ((n.asm&&n.asm.f)||[]).some(f=>f&&f.r===(n.reg||REG.id)&&ASM_CATS[f.cat]&&ASM_CATS[f.cat].p===k&&(f.pn==='law'||(f.pn===undefined&&f.g&&!own)));
}
/* the laws a nation has, for a page that asks which: those that would work more strongly first */
function lwList(n){
  const up=k=>LW_UP.has(k)?1:0;
  return Object.keys((n&&n.policies)||{}).filter(k=>POLICIES[k]&&n.policies[k]).map(k=>({k,n:POLICIES[k][0],up:up(k),asm:lwAsm(n,k),kept:lwKept(n)===k})).sort((a,b)=>b.up-a.up||a.n.localeCompare(b.n));
}
/* an answer's effects, less what would end the law that stays: its repeal, and any law that cannot stand beside it */
function lwHold(n,e){
  const k=lwKept(n);if(!k||!e||!n.policies||!n.policies[k])return e;
  const C=conflictsOf(k);let o=e;
  if(e.p&&typeof e.p==='object'){const q={};let cut=false;for(const x of Object.keys(e.p)){if(e.p[x]?C.includes(x):x===k)cut=true;else q[x]=e.p[x];}if(cut)o=Object.assign({},o,{p:q});}
  if(e.pre&&MONARCH_PRE.includes(e.pre)&&C.includes('monarchy')&&!n.policies.monarchy){o=Object.assign({},o);delete o.pre;}
  return o;
}
applyEffects=(f=>function(n,e){return f.call(this,n,n&&n.sx?lwHold(n,e):e);})(applyEffects);
lawsEnded=(f=>function(n,e){return f.call(this,n,n&&n.sx?lwHold(n,e):e);})(lawsEnded);
lawX=(f=>function(n,k){const x=f.apply(this,arguments);return n&&n.sx&&LW_UP.has(k)&&lwKept(n)===k?x*(1+sxN(n,'keep')):x;})(lawX);
mdRate=(f=>function(n){const m=f.apply(this,arguments),k=n&&n.sx?lwKept(n):'';return k&&!LW_UP.has(k)&&n.policies&&n.policies[k]?m*(1+(sxN(n,'keepMd')||0)):m;})(mdRate);
/* before the hook that notes which laws went (gvTrack, 0450), so that one never sees it gone */
COMMIT_HOOKS.unshift((n,old)=>{
  const k=n&&!n.npc&&n.sx?lwKept(n):'';if(!k||!n.policies||n.policies[k])return [];
  n.policies[k]=true;for(const c of conflictsOf(k))delete n.policies[c];if(k==='monarchy')setMonarchy(n,true);return [];
});
/* decrees: it is not repealed, and a law that would end it is not brought back */
repealCtl=(f=>function(k){return S.nation&&lwKept(S.nation)===k?'':f.apply(this,arguments);})(repealCtl);
repealPolicy=(f=>function(k){if(S.nation&&lwKept(S.nation)===k){S.repealAsk=null;render();return;}return f.apply(this,arguments);})(repealPolicy);
gvRecent=(f=>function(n){const l=f.apply(this,arguments),k=n&&n.sx?lwKept(n):'';if(!k)return l;const C=conflictsOf(k);return l.filter(r=>!C.includes(r[0]));})(gvRecent);
/* its card on the Government page, and the word under an answer that would have ended it */
gvPolFx=(f=>function(k,n){const x=n&&n.sx?lawX(n,k):1;return x!==1&&LW_FX[k]?LW_FX[k](x):f.apply(this,arguments);})(gvPolFx);
gvPolCard=(f=>function(n,k){
  const h=f.apply(this,arguments);if(!n||!n.sx||lwKept(n)!==k)return h;
  const fx=LW_UP.has(k)?gvPolFx(k,n):`Your mandate refills ${Math.round((sxN(n,'keepMd')||0)*100)}% faster while it stands.`;
  return h.replace('<div class="pol"','<div class="pol lw-pol"').replace('</b>',`</b><span class="lw-kept">${esc(lwWord(n,'n')||'This law stays')}</span>`).replace('<span class="gv-src">',`<span class="lw-fx">${esc(fx)}</span><span class="gv-src">`);
})(gvPolCard);
gmbOdds=(f=>function(o,n){
  const h=f.apply(this,arguments);
  try{const k=n&&n.sx?lwKept(n):'';if(k&&o&&o.e&&lwHold(n,o.e)!==o.e)return h+`<p class="opt-ends lw-stays">${esc((lwWord(n,'o')||'{LAW} stays, whatever you choose.').split('{LAW}').join(POLICIES[k][0]))}</p>`;}catch(e){}
  return h;
})(gmbOdds);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.lawHooks={LW_UP,lwKept,lwAsm,lwList,lwHold,lawX:(...a)=>lawX(...a),lawRes:(...a)=>lawRes(...a),mdRate:n=>mdRate(n)};}catch(e){}
