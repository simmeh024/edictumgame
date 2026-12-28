/* ───────── hooks of expeditions and lists (27 December 2026; docs/server-pages.md, Hooks) ─────────
   far    {a: left, b: home, got: a list so far, w: 1 once it is home}, all of it the server's (functions/step-picks.js tripPick).
          One of the nation's teams is away with it, and w.c is paid by the first page of its player that sees it
   num    a number and its words, and its list from rankWorld/top, counted on Mondays (jobs/stats/world-rank.mjs) */
const XVL={l:null,w:{},at:0,busy:false};
const xvT=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null,xvS=(v,m)=>typeof v==='string'?v.slice(0,m||120):'';
/* the voyage under way, or null */
const xvOut=n=>{const c=n&&n.sx?xvT(sxC(n,'far')):null;return c&&!c.w&&c.b>Date.now()?c:null;};
/* the team that is away with it: the last one with nothing else to do */
const xvTeam=n=>{if(!xvOut(n))return 0;for(const t of [xpTeam3Open(n)?3:0,xpTeamOpen(n)?2:0,1])if(t&&!n[XP_TEAM_F[t]])return t;return 0;};
expFree=(f=>function(n){const t=f.apply(this,arguments);return t&&xvTeam(n)===t?0:t;})(expFree);
const xvBack=c=>`<b data-live="exp" data-t="${c.b}">${fmtDur(c.b-Date.now())}</b>`;
xpTeam2=(f=>function(n,now,b,t){
  const k=t===3?3:2,c=xvOut(n);if(!c||xvTeam(n)!==k)return f.apply(this,arguments);
  return `<div class="xp-team"><p class="xp-t2-x"><b>The ${k===3?'third':'second'} team</b> ${esc(xvS(sxW(n,'far').o)||'is away')}, back in ${xvBack(c)}.</p></div>`;
})(xpTeam2);
/* when it is the only team, its card says so in place of the base camp */
xpExpCard=(f=>function(n){
  const h=f.apply(this,arguments),c=xvOut(n);if(!c||xvTeam(n)!==1)return h;
  return h.replace(/<p class="eyebrow xp-eb-a">At base camp<\/p>(<h2[^>]*>)[^<]*<\/h2><p class="xp-lede">[\s\S]*?<\/p>/,(m,a)=>`<p class="eyebrow xp-eb-a">In the field</p>${a}Your explorers are away</h2><p class="xp-lede">The team ${esc(xvS(sxW(n,'far').o)||'is away')}, back in ${xvBack(c)}.</p>`).replace(/<div class="xp-acts">[\s\S]*?<\/div>/,'');
})(xpExpCard);
/* what it took along, paid once for each voyage: never for one that left before the last one paid, which an older page may still know */
COMMIT_HOOKS.push((n,old,now)=>{
  const c=n&&n.sx&&!n.npc?xvT(sxC(n,'far')):null,k=c&&xvT(sxW(n,'far').c);if(!k||!(c.a>num0(n.xvp)))return [];
  n.xvp=c.a;now=now||Date.now();const st=stockNow(n,now);for(const r of RES)if(k[r]>0)st[r]=Math.max(0,st[r]-k[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;return [];
});
NOTIF_SOURCES.push((n,now)=>{const c=n&&n.sx?xvT(sxC(n,'far')):null,w=c&&sxW(n,'far');return c&&w.b&&c.b<=now&&now-c.b<14*DAY?[{t:c.b,k:'rsc',kl:'National Research',txt:esc(xvS(w.b)),go:'research'}]:[];});

/* ── what it found, in the Museum: for its player, and for whoever visits ── */
const xvFinds=n=>{const c=n&&n.sx?xvT(sxC(n,'far')):null,f=c&&sxW(n,'far').f;return Array.isArray(f)?f.filter(xvT).slice(0,24):[];};
function xvCase(n){
  const L=xvFinds(n),w=L.length?sxW(n,'far'):null,of=Math.max(L.length,Math.min(24,num0(w&&w.of)));if(!w)return '';
  return `<section class="col-set xvc" aria-labelledby="xvc-h"><header class="col-set-h"><div><h2 class="h2" id="xvc-h">${esc(xvS(w.n))}</h2><p class="col-set-d">${esc(xvS(w.d,200))}</p></div><div class="col-set-p"><span class="col-set-k">${L.length} / ${of}</span></div></header><ul class="xvc-l">${L.map(x=>`<li><span class="xvc-g">${/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]{1,600}$/.test(x.p)?`<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${x.p}"/></svg>`:''}</span><b>${esc(xvS(x.n,60))}</b><span class="hint">${esc(xvS(x.t,160))}</span></li>`).join('')}</ul></section>`;
}
muCollection=(f=>function(x){
  const h=f.apply(this,arguments),c=x&&x.n?xvCase(x.n):'',i=c?h.indexOf('<div class="col-filters">'):-1;return i<0?h+c:h.slice(0,i)+c+h.slice(i);
})(muCollection);

/* ── the number ── */
const xvWord=(w,k)=>k>0&&xvT(w)&&typeof w.n==='string'?w.n.slice(0,40).replace('{R}',roman(Math.min(3999,Math.floor(k)))):'';
const xvNum=n=>xvWord(sxW(n,'num'),sxN(n,'num'));
hero=(f=>function(n){const h=f.apply(this,arguments),w=xvNum(n);return w?h.replace('</h1>',()=>` <span class="xv-n"><span>${esc(w)}</span></span></h1>`):h;})(hero);
/* the list as counted last Monday: rankWorld/top is there once there is something for it */
function xvLoad(){
  if(!S.db||S.mode!=='world'||XVL.busy||Date.now()-XVL.at<36e5)return;XVL.busy=true;
  S.db.doc('rankWorld/top').get().then(s=>{
    const d=s&&s.exists?s.data():null;XVL.w=d&&xvT(d.w)||{};
    XVL.l=d&&Array.isArray(d.l)?d.l.filter(x=>xvT(x)&&x.n>0&&REG_BY_ID[x.rg]).slice(0,10).map(x=>({n:Math.floor(x.n),nm:xvS(x.nm,40),rg:x.rg,f:wrlFlag(x.f)})):[];
  },()=>{}).then(()=>{XVL.busy=false;XVL.at=Date.now();if(XVL.l&&XVL.l.length&&S.view==='world')quietRender();});
}
function xvList(){
  const L=XVL.l,w=XVL.w;if(!L||!L.length)return '';
  return `<section class="rgn-card mkl" aria-labelledby="xvl-h"><p class="eyebrow">${esc(xvS(w.e,80))}</p><h2 class="h3" id="xvl-h">${esc(xvS(w.h,80))}</h2><ol class="mkl-l">${L.map(x=>`<li>${x.f?`<span class="mflag">${flagSVG(x.f,'Flag of '+x.nm)}</span>`:''}<span class="mkl-n"><b>${esc(x.nm)}</b><span class="hint">${esc(mkRegName(x.rg))}</span></span><span class="xv-n"><span>${esc(xvWord(w,x.n))}</span></span></li>`).join('')}</ol><p class="hint">Counted on Mondays, with the World Ranking.</p></section>`;
}
VIEWS_EXT.world=(f=>function(){
  const h=f.apply(this,arguments);xvLoad();const l=xvList(),i=l?h.indexOf('<div class="wr-grid'):-1;return i<0?h+l:h.slice(0,i)+l+h.slice(i);
})(VIEWS_EXT.world);

/* what a page kept on the server is lent of it (2026-12-27-research-more.js): is a team free, and what of this is lacking */
const xvApi=()=>({free:n=>!!expFree(n),lack:(n,k)=>lacking(k,stockNow(n))});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.listHooks={XVL,xvOut,xvTeam,xvFinds,xvCase,xvNum,xvLoad,xvList,expFree:n=>expFree(n)};}catch(e){}
