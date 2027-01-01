/* ───────── the Chancery Club's pack: one permanent pack of the member's choice each paid month (12 January 2027; docs/shop.md › The Club's monthly pack) ─────────
   The months, the choice and how long it stays open are the server's (functions/shop-core.js packPeriod and clubPacks; the step
   cpack of functions/shop.js); this page does the same sums to show them. A month that was paid for carries a key
   (shop/{uid}.vip.per[].k); free days of the Club carry none and bring no pack. What was chosen is in shop/{uid}.packs.
   Also here: what a month holds beside the Join button (cpkWorth). CSS prefix cpk-. */
const CPK={sel:''};
function cpkFrom(){return Date.parse((clubVipCat()||{}).packFrom)||Infinity;}
function cpkMine(){return SHOP.doc&&SHOP.doc.packs&&typeof SHOP.doc.packs==='object'?SHOP.doc.packs:{};}
function cpkOf(p){return Object.values(cpkMine()).some(x=>x&&x.p===p);}
/* the paid months with no pack chosen yet whose choice is open, the earliest first */
function cpkOpen(v,t){const g=clubGrace(),P=cpkMine(),from=cpkFrom();return (v&&Array.isArray(v.per)?v.per:[]).filter(p=>p&&p.k&&p.e>from&&p.s<=t&&t<p.e+g&&!P[p.k]).sort((a,b)=>a.s-b.s);}
/* this membership is one that brings packs (its first-week list then starts with the first) */
function cpkFirst(v){return !!v&&Array.isArray(v.per)&&v.per.some(p=>p&&p.k&&p.e>cpkFrom());}
/* what can be chosen: every pack on sale for good that this nation does not have */
function cpkAvail(){return SHOP_ORDER.filter(p=>{const P=shopCatP(p);return P&&p!=='founder'&&P.kind==='once'&&!P.giftOnly&&!P.choose&&!P.until&&shopSells(p)&&!shopOwns(p)&&!shopIncl(p);});}
/* a month's name; the months under way when the packs began are called after the month they began in */
function cpkMon(p){return new Date(Math.max(p.s,cpkFrom())).toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'});}
const cpkName=p=>(shopCatP(p)||{}).name||p,cpkShort=p=>cpkName(p).replace(/ Pack$/,''),cpkCan=()=>!!(SHOP.cfg&&SHOP.cfg.on)&&S.mode==='world';

/* ── the packs, to choose from or only to look at (act: what a press does) ── */
function cpkGrid(n,L,act){
  return `<div class="nss-packs cpk-grid" role="group" aria-label="${act==='cpk-pick'?'The packs you can choose':'The packs members can choose'}">${L.map(p=>{const on=act==='cpk-pick'&&CPK.sel===p;return `<button type="button" class="nss-pk" data-act="${act}" data-p="${p}"${act==='cpk-pick'?` aria-pressed="${on}"`:''}><span class="shp-th" aria-hidden="true" ${shpBg(p)}>${shpScene(p)}${shpArt(shpPk(p).m[0],n,p)}${on?`<i>${shpIc(SHP_I.tick)}</i>`:''}</span><span><b>${esc(cpkShort(p))}</b> <small>${shopPieces(p)} pieces</small></span></button>`;}).join('')}</div>`;
}
function cpkHTML(n,t,v,member){
  const L=cpkAvail(),open=cpkOpen(v,t),P=cpkMine(),closes=p=>shopDate(p.e+clubGrace()-1),cur=member&&v&&Array.isArray(v.per)?v.per.find(p=>p.s<=t&&t<p.e):null,used=cur&&cur.k&&P[cur.k];
  const box=(h,note,body)=>`<section class="cpk" aria-labelledby="cpk-h"><h3 class="shp-h2" id="cpk-h">${esc(h)}</h3><p class="hint">${note}</p>${body||''}</section>`;
  if(open.length&&L.length&&cpkCan()){
    const o=open[0],s=L.includes(CPK.sel)?CPK.sel:'',many=open.length>1?`You have ${shopNumW(open.length)} packs to choose, one for each paid month. The first choice stays open until ${esc(closes(o))}.`:`Choose one: it is yours for good, also if you leave the Club. The choice stays open until ${esc(closes(o))}.`;
    return box(`Choose your ${cpkMon(o)} pack`,many,`${cpkGrid(n,L,'cpk-pick')}<div class="cpk-take"><p aria-live="polite">${s?`<b>${esc(cpkName(s))}</b> ${esc(shpPk(s).say)} <button type="button" class="linkish" data-act="shop-open" data-p="${s}">See all ${shopPieces(s)} pieces</button>`:'Choose a pack to see what is in it.'}</p><button type="button" class="btn" data-act="cpk-take" data-p="${s}"${s&&!SHOP.busy?'':' disabled'}>${SHOP.busy==='cpack'?'One moment…':s?`Take the ${esc(cpkName(s))}`:'Choose a pack'}</button></div>`);
  }
  if(open.length&&!L.length)return box('Your monthly pack',`You have every pack there is. Your choice stays open until ${esc(closes(open[0]))}, for a pack that comes out before then.`);
  if(member&&used)return box('Your monthly pack',`For this month you chose the ${esc(cpkName(used.p))}, yours for good. The next choice comes with your next paid month${v.renews&&!v.cancelAt&&!v.pauseAt?` (${esc(shopDate(v.renews))})`:''}.`,`<p><button type="button" class="linkish" data-act="shop-open" data-p="${esc(used.p)}">See the pack</button></p>`);
  if(!L.length)return '';
  const look=`<details class="shop-more"><summary>The ${L.length} packs to choose from</summary>${cpkGrid(n,L,'shop-open')}</details>`;
  if(member)return box('A pack with each paid month','Free days of the Club bring no pack. The first paid month does: you choose any pack below, and it is yours for good.',look);
  return box('A pack of your choice, every paid month','Members choose one pack each paid month and keep it for good, also when they leave.',look);
}

/* ── in a pack's own page: a member with a choice open need not pay for it ── */
function cpkBar(c,t){
  const o=cpkCan()?cpkOpen(shopVip(),t):[];if(!o.length||!cpkAvail().includes(c.p))return '';
  return `<div class="cpk-bar"><p><b>Your ${esc(cpkMon(o[0]))} pack is still to choose.</b> Take this one, and there is nothing to pay.</p><button type="button" class="btn" data-act="cpk-take" data-p="${c.p}"${SHOP.busy?' disabled':''}>${SHOP.busy==='cpack'?'One moment…':'Take it with the Club'}</button></div>`;
}

/* ── what a month holds, beside Join ── what each part costs by itself, in the currency the buyer would pay in. The Season Pass
   counts from the day it is on sale; the sum stands only where every amount is known */
function cpkCost(p){const L=SHOP.local,c=shopCat(),a=L&&L.p&&L.p[p]?L.a&&L.a[p]:((c&&c.products[p])||{}).amount;return Number.isFinite(a)?shopCut(p,a):NaN;}
function cpkWorth(){
  const L=cpkAvail();if(!L.length||!shopSells('vip'))return '';
  /* the price most of the packs have: what a pack costs */
  const by={};for(const p of L){const k=shopPay(p);(by[k]=by[k]||[]).push(p);}
  const p0=Object.values(by).sort((a,b)=>b.length-a.length)[0][0],pass=typeof sspSeasons==='function'&&sspSeasons().some(k=>sspOn(k)),rows=[['A pack of your choice',p0]];if(pass)rows.push(['The Par Pari Season Pass','pppass']);
  const sum=rows.reduce((s,[,p])=>s+cpkCost(p),0),cur=SHOP.local&&SHOP.local.cur||(shopCat()||{}).currency||'EUR',tot=pass&&Number.isFinite(sum)?shopMoney(cur,sum):'';
  return `<div class="cpk-worth"><p><b>In each paid month</b></p><ul>${rows.map(([l,p])=>`<li><span>${l}</span> <span>${p===p0&&Object.keys(by).length>1?'most are ':''}${esc(shopPay(p))} on ${p===p0?'their':'its'} own</span></li>`).join('')}</ul>${tot?`<p>Together ${esc(tot)} on their own. The Club is ${esc(shopPay('vip'))} a month, with everything else in it.</p>`:`<p>And everything else in the Club, for ${esc(shopPay('vip'))} a month.</p>`}</div>`;
}

/* ── choosing ── */
async function cpkTake(p){
  if(SHOP.busy||!cpkAvail().includes(p))return;SHOP.busy='cpack';SHOP.err='';render();
  try{await shopReq({step:'cpack',p});CPK.sel='';SHOP.gr[p]=Date.now();
    const many=S.nation&&shopWearPlan(S.nation,p).used.length>1;if(many)SHOP.wearP=p;
    toast({m:`${cap1(shopThe(p))} is yours for good.${many?' Wear all of it at once, or piece by piece in Customise.':' Find it in Customise.'}`,...(many?{act:{a:'shop-wear',l:'Wear it all'}}:{})});
    try{window.edictumStat&&window.edictumStat('club_pack',{p});}catch(e){}}
  catch(e){SHOP.err=e&&['owned','cpack_chosen','cpack_paid'].includes(e.code)&&e.message?e.message:shopErr(e);}
  finally{SHOP.busy='';render();}
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act^="cpk-"]');if(!b||b.disabled)return;const p=b.dataset.p||'';
  if(b.dataset.act==='cpk-take')cpkTake(p);
  else if(b.dataset.act==='cpk-pick'&&cpkAvail().includes(p)){CPK.sel=CPK.sel===p?'':p;render();requestAnimationFrame(()=>{const x=document.querySelector(`.cpk [data-p="${p}"]`);if(x)x.focus({preventScroll:true});});}
});
/* the bell, for as long as a choice is open */
NOTIF_SOURCES.push((n,t)=>{if(SHOP.cached||!SHOP.cfg)return [];const o=cpkOpen(shopVip(),shopNow());return o.length&&cpkAvail().length?[{t:Math.max(o[0].s,cpkFrom()),k:'cpk',kl:'The Chancery Club',go:'shop',txt:`Your ${cpkMon(o[0])} pack is waiting: choose any of ${shopNumW(cpkAvail().length)} in the Shop’s Club tab, yours for good.`}]:[];});

/* the browser check's window into it (test/club-pack-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cpk={S:CPK,open:cpkOpen,avail:cpkAvail,worth:cpkWorth,html:cpkHTML,take:cpkTake,bar:cpkBar,shop:()=>SHOP,seal:(id,a)=>clubSealSVG(id,a),arms:clubSealArms,club:(n,t)=>shpClub(n,t)};}catch(e){}
