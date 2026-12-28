/* ───────── the Par Pari Season Pass, €2.49 a season (31 December 2026; docs/shop.md › The Season Pass, docs/par-pari.md › Club rewards at every rank-up) ─────────
   The owner asked (27 December 2026) for a season ticket: the Club's rewards of one season of Par Pari without a membership. It
   is called a pass, for a ticket is what a match costs. It goes on sale five days before its season and is sold until that
   season ends; the next season has one of its own, so in a season's last five days there are two. It opens what a member's
   rank-ups open and nothing else: no match tickets, no Seals, no cards. The server keeps it (functions/shop-core.js, PASS;
   shop/{uid}.pass {season: when paid}) and alone decides what it opens; the dates here are the same ones, for the page.
   Its page is the Club room's furniture (game/lazy/ppclub.js, pass), in the Shop's dialog. */
/* k: the season its page shows; b: the one a payment is for; pc: the reward in the light */
const SPASS={k:0,b:0,pc:0};
/* the seasons' starts, the next one's being the end of each (pclSeason): season k is SSP_AT[k-1] to SSP_AT[k] */
const SSP_AT=[Date.UTC(2027,0,28),Date.UTC(2027,1,28),Date.UTC(2027,2,28)];
const sspDays=()=>+((shopCatP('pppass')||{}).daysBefore)||0,sspFrom=k=>SSP_AT[k-1]-sspDays()*DAY,sspEnd=k=>SSP_AT[k],sspName=k=>'Season '+(['','I','II','III','IV'][k]||k);
const sspSeasons=()=>PCL_SETS.map((_,k)=>k).filter(k=>k>=1&&SSP_AT[k]);
const sspHolds=k=>!!(SHOP.doc&&SHOP.doc.pass&&SHOP.doc.pass[k]);
/* a pass that can be bought now, and the seasons with one */
const sspOpen=(k,t)=>{const now=t==null?shopNow():t;return k>=1&&k<PCL_SETS.length&&sspFrom(k)<=now&&now<sspEnd(k);};
const sspOn=k=>shopSells('pppass')&&sspOpen(k);
/* the Club opens this season's rewards already, and will to its end (functions/shop.js, passCovered) */
function sspCovered(k){const d=SHOP.doc||{},cr=Array.isArray(d.cr)?d.cr:[],end=sspEnd(k)-1,now=shopNow();return cr.some(r=>r&&r.s<=end&&r.e>end)||!!(d.vip&&d.vip.renews>0&&cr.some(r=>r&&r.s<=now&&now<r.e));}
const sspSold=()=>sspSeasons().some(k=>sspOn(k)||sspHolds(k));
const sspWants=k=>sspOn(k)&&!sspHolds(k)&&!sspCovered(k);
/* the season its page shows: the one asked for, else the first with a pass to buy, else one held */
function sspSeason(){const L=sspSeasons(),ok=k=>L.includes(k)&&(sspOn(k)||sspHolds(k));return ok(SPASS.k)?SPASS.k:L.find(sspWants)||L.find(ok)||0;}
function sspGo(k){SPASS.k=k||0;SPASS.pc=0;SHOP.drNew=!SHOP.dr;SHOP.dr='pppass';if(S.view!=='shop'&&S.view!=='map')go('shop');else render();requestAnimationFrame(()=>{const d=document.querySelector('.shop-dr');if(d)d.focus({preventScroll:true});});}
const sspArt=()=>{try{const m=pclMod();return m||null;}catch(e){return null;}};

/* ── the Shop: a card among the packs, a row under Mine, and its page ── */
function sspCard(n,t){
  const k=sspSeasons().find(sspWants);if(!k)return '';const m=sspArt(),d=Math.ceil((sspEnd(k)-t)/DAY),soon=t<SSP_AT[k-1];
  return `<article class="shop-cd ssp-cd ssp-k${k}" data-p="pppass" aria-labelledby="shop-cd-pppass"><button type="button" class="shop-cd-open" data-act="ssp-open" data-k="${k}"><span class="shp-v" aria-hidden="true">${m?m.thumb(k):''}<span class="shp-tag">${soon?`Starts ${esc(shpDay(SSP_AT[k-1]))}`:d<=7?shpLeft(sspEnd(k)-t):esc(sspName(k))}</span></span>
      <span class="shp-n" id="shop-cd-pppass">Par Pari Season Pass</span> <span class="shp-c">${esc(sspName(k))}: a second reward at every rank-up</span></button>
    <div class="shp-f"><span class="shop-tag" id="shop-pppass-tag">${esc(shopPay('pppass'))}</span></div></article>`;
}
function sspMine(){
  const L=sspSeasons().filter(sspHolds).reverse();if(!L.length)return '';const m=sspArt();
  return L.map(k=>{const a=m?m.at(k):null;return `<li class="shp-row" data-p="pppass"><button type="button" class="shop-cd-open" data-act="ssp-open" data-k="${k}"><span class="shp-th ssp-th ssp-k${k}" aria-hidden="true">${m?m.thumb(k,1):''}</span><span class="shp-rt"><b>Par Pari Season Pass, ${esc(sspName(k))}</b> <span class="shop-cd-own">${a?`${a.n} of ${m.of} rewards unlocked · `:''}Yours since ${esc(shopDate(SHOP.doc.pass[k]))}</span></span></button>
    <span class="shp-ra"><button type="button" class="btn ghost" data-act="ssp-room" data-k="${k}">See your room</button></span></li>`;}).join('');
}
function sspDialog(n,t){
  const k=SPASS.k=sspSeason();if(!k){SHOP.dr='';return '';}
  const isNew=shpNew(),map=S.view==='map',cls=(isNew?' in':'')+(map?' mlk-dr':''),m=sspArt();shopSeen('drawer','pppass');
  return `<div class="shop-scrim${cls}" data-act="shop-close"></div>
  <aside id="shp-dr" class="shop-dr shp-dr ssp-dr${cls}" role="dialog" aria-modal="true" aria-labelledby="shp-h" tabindex="-1"><div class="shop-dr-top"><button type="button" class="shp-back" data-act="shop-close">${shpIc(SHP_I.back)}${map?'Map':'Shop'}</button><button type="button" class="shop-dr-x" data-act="shop-close" aria-label="Close">×</button></div>
    <div class="ssp-sc" data-sk="ssp">${shopNotice(n)}${m?m.pass(k,{seasons:sspSeasons().filter(q=>sspOn(q)||sspHolds(q)),pc:SPASS.pc,wait:!!(SHOP.wait&&SHOP.wait.p==='pppass'&&SPASS.b===k)}):`<h2 id="shp-h" class="shp-h2">Par Pari Season Pass</h2><p class="hint" role="status">Bringing in the rewards…</p>`}</div></aside>`;
}
/* it came: said once, with the way to the room */
function sspArrived(){const k=SPASS.b||sspSeasons().filter(sspHolds).pop()||1;toast({m:`Your Season Pass for ${sspName(k)} is in. Every rank you reach brings a second reward${pclRanks(S.nation&&S.nation.pprk)[k]?', and the ones you have won already are unlocking now':''}.`,act:{a:'ssp-room',l:'See your room'}});}

/* what the Club room's page needs of it (LZ_API.ppclub) */
pclPass=()=>({on:sspOn,wants:sspWants,holds:sspHolds,covered:sspCovered,open:k=>sspOpen(k),name:sspName,from:k=>shpDay(SSP_AT[k-1]),to:k=>shpDay(sspEnd(k)-1),since:k=>SHOP.doc&&SHOP.doc.pass&&SHOP.doc.pass[k]||0,price:()=>shopPay('pppass'),
  cta:l=>shopCta('pppass',l)});
/* a Club reward still locked says both ways to it */
pclHow=(f=>function(id){const h=f.apply(this,arguments),k=PCL_AT[id][0];return k>=1&&k>=pclSeason()?h.replace(/\.$/,` or holders of its Season Pass.`):h;})(pclHow);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="ssp-"]');if(!el)return;const a=el.dataset.act,k=+el.dataset.k||0,D=document.getElementById('prc-dlg');
  if(a==='ssp-open'){if(D)D.remove();sspGo(k);}
  else if(a==='ssp-season'){SPASS.k=k;SPASS.pc=0;render();sspFocus(`[data-act="ssp-season"][data-k="${k}"]`);}
  else if(a==='ssp-pc'){SPASS.pc=+el.dataset.v||0;render();sspFocus(`[data-act="ssp-pc"][data-v="${el.dataset.v}"]`);const s=document.querySelector('.ssp-sc'),g=s&&s.querySelector('.crm-stage');if(g&&g.getBoundingClientRect().bottom<s.getBoundingClientRect().top+160)s.scrollTo({top:0,behavior:'auto'});}
  else if(a==='ssp-room'){SHOP.dr='';pclOpen(k||Math.min(pclSeason(),PCL_SETS.length-1));go('parpari');setTimeout(()=>{const r=document.querySelector('.pru-road');if(r)r.scrollIntoView({block:'start'});},350);}
});
function sspFocus(q){requestAnimationFrame(()=>{const b=document.querySelector('.ssp-dr '+q);if(b)b.focus({preventScroll:true});});}

/* the browser check's window (test/season-pass.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ssp={S:SPASS,seasons:sspSeasons,from:sspFrom,end:sspEnd,open:sspOpen,on:sspOn,holds:sspHolds,covered:sspCovered,wants:sspWants,season:sspSeason,go:sspGo,mod:sspArt,shop:()=>SHOP,how:id=>pclHow(id)};}catch(e){}
