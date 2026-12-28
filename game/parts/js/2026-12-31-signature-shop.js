/* ───────── the Signature Set in the Shop: its case, its page, and the packs chosen with it (31 December 2026; docs/shop.md › The Signature Set) ─────────
   The set comes in a case of midnight lacquer: a pen on velvet, a gold signet, and a place for each pack of the buyer's choice.
   It lies open on the set's page, with the nation's name in its lid, and the packs chosen there lie in it before a cent is paid
   (kept on this device, edictum.shop.set). Once it is paid for the case comes to the nation closed, over the whole page, and
   opens: the packs are chosen (or confirmed) and signed for, which is when the server is told (functions/shop.js, step spick).
   "Later" leaves the choice open for good: the Shop and the bell say so. Hidden under navigator.webdriver unless window.EDICTUM_NS
   (tests). CSS prefixes nsc- (the case) and nss- (the rest). */
const NSS={busy:false,done:null,err:''};
SHOP.set=(a=>Array.isArray(a)?a.filter(p=>typeof p==='string').slice(0,3):[])(shopLs('set',[]));
const nsCat=()=>shopCatP('signpack')||{},nsShort=p=>String((shopCatP(p)||{}).name||p).replace(/ Pack$/,'');
/* how many packs come with it: one more for a nation that has the Card Pack already (functions/shop-core.js, setPicks) */
function nsMany(){const c=shopCat(),o=q=>shopOwns(q)||!!c&&Object.entries(c.products).some(([k,P])=>k!=='signpack'&&shopOwns(k)&&(P.includes||[]).includes(q));return (nsCat().choose||2)+((nsCat().includes||[]).some(o)?1:0);}
/* what can be chosen: every pack on sale this nation does not have (functions/shop-core.js, setPacks) */
function nsAvail(){const inc=nsCat().includes||[];return SHOP_ORDER.filter(p=>{const P=shopCatP(p);return P&&p!=='founder'&&P.kind==='once'&&!P.giftOnly&&!P.choose&&!inc.includes(p)&&shopSells(p)&&!shopOwns(p)&&!shopIncl(p);});}
/* the ones still to choose after it was paid for: 0 when all are chosen, or nothing is left to choose from */
function nsLeft(){const s=SHOP.doc&&SHOP.doc.set;return shopOwns('signpack')&&s&&Array.isArray(s.p)?Math.max(0,Math.min((+s.n||0)-s.p.length,nsAvail().length)):0;}
const nsNeed=()=>shopOwns('signpack')?nsLeft():nsMany();
function nsSel(){const a=nsAvail();return SHOP.set.filter(p=>a.includes(p)).slice(0,nsNeed());}
/* a place more than there are: the one chosen first makes room */
function nsPick(p){if(!nsAvail().includes(p))return;const s=nsSel();SHOP.set=s.includes(p)?s.filter(q=>q!==p):[...s,p].slice(-Math.max(1,nsNeed()));shopLsSet('set',SHOP.set);}
const nsWant=k=>`${shopNumW(k)} pack${k===1?'':'s'}`;

/* ── the case ── o: n places, picks the packs in them, s the size a pack's piece is drawn at, shut, signed */
function nsCase(n,o){
  const m=nsArt(),nm=String(n.name||'Your nation'),N=o.n||2,pk=o.picks||[],par=c=>`<svg viewBox="0 0 320 84"><path d="${NSK.paraph(10,1)}" fill="${c}"/></svg>`;
  const slot=i=>{const p=pk[i];return p?`<span class="nsc-slot full" ${shpBg(p)}>${shpScene(p)}${shpArt(shpPk(p).m[0],n,p)}<b>${esc(nsShort(p))}</b></span>`:'<span class="nsc-slot"><i>A pack of<br>your choice</i></span>';};
  const S0=Array.from({length:N},(_,i)=>slot(i));if(N<3)S0.splice(1,0,`<span class="nsc-seat">${NSK.seal('')}</span>`);
  return `<span class="nsc${o.shut?' shut':''}${o.signed?' signed':''}" aria-hidden="true" style="--s:${o.s||70}"><span class="nsc-tray"><span class="nsc-bed"><span class="nsc-pen">${m?`<svg viewBox="0 0 520 60">${m.fountain()}</svg>`:''}</span><span class="nsc-row">${S0.join('')}</span></span></span>
    <span class="nsc-lid"><span class="nsc-out">${par('#dfb862')}</span><span class="nsc-in"><span class="nsc-satin"><small>The first signature of</small><b style="${nm.length>15?`--m:8cqi;--l:${Math.max(...nm.split(' ').map(w=>w.length),Math.ceil(nm.length*.58))}`:`--l:${Math.max(6,nm.length)}`}">${esc(nm)}</b>${o.signed?nsStroke():par('#a87526')}</span></span></span><span class="nsc-hinge"></span></span>`;
}
/* the flourish as it is written: a wide line follows the pen's way and uncovers it */
function nsStroke(){const id='nsk'+(++czSeq);return `<svg viewBox="0 0 320 84"><mask id="${id}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="360" height="124"><path class="nsc-way" d="${NSK.cr(NSK.PAR)}" pathLength="1" fill="none" stroke="#fff" stroke-width="19" stroke-linecap="round"/></mask><path d="${NSK.paraph(10,1)}" fill="#8a5a14" mask="url(#${id})"/></svg>`;}

/* ── its card in the Shop: the width of the page, for it is the one to start with ── */
shpCard=(f=>function(c,n,t){
  if(c.p!=='signpack'||SHOP.at!=='all')return f.apply(this,arguments);
  const p='signpack',N=nsMany(),inn=shopBag().includes(p);
  const add=!shopBagOk(p)?'':SHOP.dr?`<span class="shp-add${inn?' on':''}" aria-hidden="true">${shpIc(inn?SHP_I.tick:SHP_I.plus)}</span>`:`<button type="button" class="shp-add shop-bag-b${inn?' on':''}" data-act="${inn?'shop-bag-del':'shop-bag'}" data-p="${p}" aria-label="${inn?'In your basket: take the Signature Set out':'Add the Signature Set to your basket'}"${SHOP.busy?' disabled':''}>${shpIc(inn?SHP_I.tick:SHP_I.plus)}</button>`;
  return `<article class="shop-cd nss-cd" data-p="${p}" aria-labelledby="shop-cd-${p}" ${shpBg(p)}><button type="button" class="shop-cd-open" data-act="shop-open" data-p="${p}"><span class="shp-v" aria-hidden="true">${shpScene(p)}${nsCase(n,{n:N,picks:nsSel(),s:44})}</span>
      <span class="nss-w"><span class="nss-e">The set to start with</span> <span class="shp-n" id="shop-cd-${p}">${esc(c.name)}</span> <span class="nss-li"><span><b>${shopPieces(p)}</b> pieces made for it, in midnight and gold</span> <span><b>The Card Pack</b>, all ${shopPieces('idpack')} pieces</span> <span><b>${cap1(nsWant(N))}</b> you choose yourself</span></span></span></button>
    <div class="shp-f"><span class="shop-tag" id="shop-${p}-tag">${shopWas(p,true)}${esc(shopPay(p))}</span>${add}</div></article>`;
})(shpCard);

/* ── the packs to choose from ── */
function nsChoice(n,cls){
  const s=nsSel(),D=[...nsAvail()];
  return `<div class="nss-packs${cls?' '+cls:''}" role="group" aria-label="The packs you can choose">${D.map(p=>{const on=s.includes(p);return `<button type="button" class="nss-pk" data-act="ns-pick" data-p="${p}" aria-pressed="${on}"><span class="shp-th" aria-hidden="true" ${shpBg(p)}>${shpScene(p)}${shpArt(shpPk(p).m[0],n,p)}${on?`<i>${shpIc(SHP_I.tick)}</i>`:''}</span><span><b>${esc(nsShort(p))}</b> <small>${shopPieces(p)} pieces</small></span></button>`;}).join('')}</div>`;
}

/* ── its page ── */
shpPack=(f=>function(c,n,t){
  if(c.p!=='signpack')return f.apply(this,arguments);
  const p='signpack',ids=shpIds(p),cur=ids.includes(SHOP.pc)?SHOP.pc:'',own=c.own,N=nsMany(),left=nsLeft(),sel=nsSel(),card=shopCatP('idpack')||{},few=!own&&nsAvail().length<N,D=SHOP.doc||{},got=own&&D.set&&Array.isArray(D.set.p)?D.set.p:[],had=N>(nsCat().choose||2);
  const tile=(id,h,l)=>`<button type="button" class="shp-tile" data-act="shop-pc" data-id="${id}" aria-pressed="${id===cur}" aria-label="${esc(l)}" title="${esc(l)}">${h}</button>`;
  const tiles=tile('','<span class="nss-tc">'+nsCase(n,{n:N,s:10})+'</span>','The case')+ids.map(id=>tile(id,shpArt(id,n,p),shpName(id))).join('');
  const pre=cur?`${shpScene(p)}${shpArt(cur,n,p,1)}`:`${shpScene(p)}${nsCase(n,{n:own?Math.max(got.length+left,2):N,picks:own?[...got,...sel]:sel,s:62})}`;
  const cap=cur?`<span><b>${esc(shpName(cur))}</b> ${esc(cap1(shpSay(cur)))}.</span>${shpTry(cur,n)}`:`<span><b>The case</b> ${own?left?`${cap1(nsWant(left))} still to choose.`:'Signed for, and yours for good.':sel.length?`With ${esc(shopAnd(sel.map(shopThe)))} in it.`:'It opens on your nation’s name.'}</span>`;
  const at=D.owns&&D.owns[p],from=shopGiftFrom(p),state=own?`<p class="shop-owned"><span class="chip ok">Owned</span> ${at?`since ${esc(shopDate(at))}.`:''}${from?` A gift from ${esc(from)}.`:''}${shopWorn(p)}${SHOP.cached?' <span class="hint">(as this device last saw it)</span>':''}</p>`:'';
  const pack=own?left?`<h3 class="shp-h3">Your ${nsWant(left)}</h3><p class="nss-p">Choose ${left===1?'it':'them'} whenever you like. What you choose is yours for good.</p><p><button type="button" class="btn" data-act="ns-open">Choose your ${left===1?'pack':'packs'}</button></p>`:got.length?`<h3 class="shp-h3">The packs you chose</h3><ul class="shop-list">${got.map(q=>`<li><b>${esc((shopCatP(q)||{}).name||q)}</b>, ${shopPieces(q)} pieces. <button type="button" class="linkish" data-act="shop-open" data-p="${q}">See the pack</button></li>`).join('')}</ul>`:''
    :`<h3 class="shp-h3" id="nss-h3">${cap1(nsWant(N))} you choose</h3><p class="nss-p">${had?`You have the Card Pack already, so you choose ${nsWant(N)} instead of ${shopNumW(N-1)}. `:''}${few?'You already have nearly every pack in the Shop, so there are too few left to choose with it.':`Lay ${N===2?'both':'all '+shopNumW(N)} in the case now, or choose after you pay: there is no hurry.`}</p>${few?'':nsChoice(n)}`;
  const bar=own?`${left?'<button type="button" class="btn" data-act="ns-open">Choose your packs</button>':shopWearBtn(p)}<button type="button" class="btn ghost" data-act="go" data-v="customise">Customise</button>`:c.sell?`<p class="shop-price" id="shop-${p}-price">${shopWas(p,true)}<b>${esc(shopPay(p))}</b><span>once</span></p>${few?'':`<span class="shp-buy">${shopCta(p,'Buy',1)}</span>`}`:'<p class="hint">No longer on sale.</p>';
  return `<section class="shop-item shp-pk shop-${p}" aria-labelledby="shp-h"><div class="shp-sc" data-sk="sc:${p}">
    <div class="shp-l"><div class="shp-pv${cur?'':' nss-pv'}">${pre}</div><p class="shp-cap" aria-live="polite">${cap}</p></div>
    <div class="shp-bd" data-sk="bd:${p}"><h2 id="shp-h">${esc(c.name)}</h2>${shopNotice(n)}<p class="shp-line">${esc(shpPk(p).say)}</p><p class="shp-meta">One payment, yours for good.</p>${shpDue(c,t)}${state}
      <h3 class="shp-h3">${ids.length} pieces made for it</h3><div class="shp-tiles" role="group" aria-label="The pieces">${tiles}</div>${S.view==='map'?mlkGallery(n,p):''}
      ${had&&!own?'':`<h3 class="shp-h3">The whole ${esc(card.name||'Card Pack')}</h3><p class="nss-p">${shopPieces('idpack')} more pieces, ${esc(shopPayFull('idpack'))} on its own. <button type="button" class="linkish" data-act="shop-open" data-p="idpack">See the Card Pack</button></p>`}
      ${pack}
      <details class="shp-words" id="shp-words"${SHOP.words?' open':''}><summary>The ${ids.length} pieces in words</summary><ul class="shop-list">${ids.map(id=>`<li><b>${esc(shpName(id))}</b>: ${esc(shpSay(id))}.</li>`).join('')}</ul></details>${c.sell||shopSells(p)?shopGiftHTML(p):''}</div></div>
    <div class="shp-bar">${bar}</div></section>`;
})(shpPack);

/* ── the case arrives ── */
const nsStill=()=>{try{return document.documentElement.getAttribute('data-motion')==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
function nssBody(n){
  const left=nsLeft(),sel=nsSel(),D=NSS.done;
  if(D)return `<p class="eyebrow">Signed</p><h2 class="h2" id="nss-h">${esc(shopAnd(D.map(nsShort)))} ${D.length===1?'is':'are'} yours</h2><p id="nss-d">Signed for by ${esc(n.name)}, together with the Card Pack and ${shopPieces('signpack')} pieces of midnight and gold. All of it is in Customise.</p>
    <div class="row nss-row"><button type="button" class="btn" id="nss-wear">Wear the set</button><button type="button" class="btn ghost" id="nss-go">Open Customise</button><button type="button" class="btn ghost" id="nss-close">Close</button></div>`;
  return `<p class="eyebrow">The Signature Set</p><h2 class="h2" id="nss-h">Your case has arrived</h2><p id="nss-d">The Card Pack and ${shopPieces('signpack')} pieces in midnight and gold are yours already. ${left===1?'One pack goes':cap1(nsWant(left))+' go'} with them: choose, and sign for ${left===1?'it':'them'}.</p>
    ${nsChoice(n,'big')}<p class="err" id="nss-err" role="alert"${NSS.err?'':' hidden'}>${esc(NSS.err)}</p>
    <div class="row nss-row"><button type="button" class="btn" id="nss-ok"${sel.length&&sel.length>=left&&!NSS.busy?'':' disabled'}>${NSS.busy?'Signing…':sel.length>=left?`Sign for ${esc(shopAnd(sel.map(nsShort)))}`:sel.length?`Choose ${shopNumW(left-sel.length)} more`:`Choose ${nsWant(left)}`}</button><button type="button" class="linkish" id="nss-later"${NSS.busy?' disabled':''}>Later</button></div>`;
}
function nssPlaces(){const s=SHOP.doc&&SHOP.doc.set||{p:[]},k=Array.isArray(s.p)?s.p:[];return NSS.done?{n:Math.max(2,k.length),picks:k}:{n:Math.max(2,k.length+nsLeft()),picks:[...k,...nsSel()]};}
function nssShow(){
  if(document.getElementById('nss')||!S.nation||!nsLeft())return;NSS.done=null;NSS.err='';NSS.busy=false;
  const still=nsStill(),el=document.createElement('div');el.id='nss';el.className='nss-bg';
  el.innerHTML=`<div class="nss" role="dialog" aria-modal="true" aria-labelledby="nss-h" aria-describedby="nss-d" tabindex="-1"><div class="nss-c">${nsCase(S.nation,{...nssPlaces(),s:62,shut:!still})}</div><div class="nss-b">${nssBody(S.nation)}</div></div>`;
  document.body.appendChild(el);el.firstElementChild.focus();
  if(!still)setTimeout(()=>{const c=el.querySelector('.nsc');if(c)c.classList.remove('shut');},700);
  try{shopLsSet('setseen',SHOP.doc.owns.signpack);window.edictumStat&&window.edictumStat('shop_set_case',{});}catch(e){}
}
/* only what changed is drawn again: a lid must not start over with every pack chosen */
function nssDraw(focus){
  const el=document.getElementById('nss'),n=S.nation;if(!el||!n)return;const b=el.querySelector('.nss-b'),y=b.scrollTop,g=el.querySelector('.nss-packs'),gy=g?g.scrollTop:0,c=el.querySelector('.nsc');
  const tmp=document.createElement('div');tmp.innerHTML=nsCase(n,{...nssPlaces(),s:62,signed:!!NSS.done});const N=tmp.firstElementChild;
  if(c&&N){c.querySelector('.nsc-row').replaceWith(N.querySelector('.nsc-row'));if(NSS.done){c.querySelector('.nsc-satin').replaceWith(N.querySelector('.nsc-satin'));c.classList.add('signed');}}
  b.innerHTML=nssBody(n);b.scrollTop=y;const g2=el.querySelector('.nss-packs');if(g2)g2.scrollTop=gy;
  const f=focus&&el.querySelector(focus);if(f)f.focus({preventScroll:true});
}
function nssClose(){const el=document.getElementById('nss');if(el)el.remove();if(S.nation&&!document.hidden)render();}
async function nssSign(){
  const p=nsSel();if(NSS.busy||NSS.done||!p.length||p.length<nsLeft())return;NSS.busy=true;NSS.err='';nssDraw();
  try{const r=await shopReq({step:'spick',p});SHOP.set=[];shopLsSet('set',[]);if(r&&r.set&&SHOP.doc)SHOP.doc.set=r.set;NSS.done=p;NSS.busy=false;nssDraw('#nss-wear');
    if(!nsStill())setTimeout(()=>nssGold(),900);try{window.edictumStat&&window.edictumStat('shop_set_signed',{n:p.length});}catch(e){}}
  catch(e){NSS.busy=false;NSS.err=e&&['owned','set_full','set_none'].includes(e.code)&&e.message?e.message:e&&e.code==='unavailable'?'The server could not be reached. Your choice is kept: try again in a moment.':'That did not go through. Your choice is kept: try again in a moment.';nssDraw('#nss-ok');}
}
/* a little gold leaf, once the last stroke is written */
function nssGold(){
  const c=document.querySelector('#nss .nss-c');if(!c)return;const b=document.createElement('span');b.className='nss-leaf';b.setAttribute('aria-hidden','true');
  b.innerHTML=Array.from({length:26},(_,i)=>{const a=i/26*2*Math.PI,r=26+(i*37%30);return `<i style="--x:${(r*Math.cos(a)).toFixed(1)};--y:${(r*Math.sin(a)*.7-14).toFixed(1)};--r:${i*83%360}deg;--d:${(i%7*.05).toFixed(2)}s"></i>`;}).join('');
  c.appendChild(b);setTimeout(()=>b.remove(),2600);
}
/* it comes by itself once for each set, when nothing else is open */
setInterval(()=>{try{
  if(!nsLeft()||SHOP.cached||document.getElementById('nss')||shopLs('setseen',0)===SHOP.doc.owns.signpack||SHOP.open||SHOP.wait||document.querySelector('.fgf-bg,[aria-modal="true"]:not(#shp-dr)')||!S.nation||S.nation.npc||OBS||PV
    ||navigator.webdriver&&!window.EDICTUM_NS||document.hidden||admHere()||tabPassive||regBlocked()||S.moving||S.db&&!RCTRL.ready)return;
  nssShow();}catch(e){}},1500);
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-act^="ns-"],#nss-ok,#nss-later,#nss-close,#nss-go,#nss-wear');if(!t)return;const a=t.dataset.act||t.id;
  if(a==='ns-open'){if(SHOP.dr){SHOP.dr='';render();}nssShow();}
  else if(a==='ns-pick'){const p=t.dataset.p,q=`[data-act="ns-pick"][data-p="${p}"]`;if(NSS.busy)return;nsPick(p);NSS.err='';if(document.getElementById('nss'))nssDraw(q);else{render();requestAnimationFrame(()=>{const b=document.querySelector('.shop-dr '+q);if(b)b.focus({preventScroll:true});});}}
  else if(a==='nss-ok')nssSign();
  else if(a==='nss-later'||a==='nss-close')nssClose();
  else if(a==='nss-go'){nssClose();go('customise');}
  else if(a==='nss-wear'){nssClose();shopWearAll('signpack');}
});
document.addEventListener('keydown',e=>{
  const el=document.getElementById('nss');if(!el)return;
  if(e.key==='Escape'&&!NSS.busy){e.preventDefault();e.stopPropagation();nssClose();return;}
  if(e.key!=='Tab')return;const L=[...el.querySelectorAll('button:not([disabled])')];if(!L.length)return;const i=L.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();L[L.length-1].focus();}else if(!e.shiftKey&&i===L.length-1){e.preventDefault();L[0].focus();}
},true);
/* a choice left open: a band over the Shop's packs, and the bell */
fgfBanner=(f=>function(){const k=nsLeft(),h=f.apply(this,arguments);return k&&!SHOP.cached?`<section class="nss-band" aria-labelledby="nss-bn"><span class="nss-bs" aria-hidden="true">${NSK.seal('')}</span><div><h2 class="h2" id="nss-bn">${cap1(nsWant(k))} still to choose</h2><p>${k===1?'It comes':'They come'} with your Signature Set, and ${k===1?'it is':'they are'} yours for good.</p></div><button type="button" class="btn" data-act="ns-open">Choose ${k===1?'it':'them'} now</button></section>${h}`:h;})(fgfBanner);
NOTIF_SOURCES.push(()=>{const k=SHOP.cached?0:nsLeft();return k?[{t:+SHOP.doc.owns.signpack||0,k:'nsset',kl:'The Shop',go:'shop',txt:`Your Signature Set brings ${nsWant(k)} you choose yourself. ${k===1?'It waits':'They wait'} for you in the Shop.`}]:[];});

/* the browser check's window into the set (test/signature-set.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ns={kit:NSK,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),stamp:(id,n)=>czStampArt(id,n),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),sign:(n,lg)=>dmSignN(n,lg),badge:(n,sm)=>shopBadge(n,sm),
  med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x)=>shopEmbLetter(n,'lp-i-signature','ls-ns-nib','lg-ns-paraph','',x),plate:(id,nm)=>pkPlate(id,nm),back:id=>pkBackSvg(id),piece:(id,n,big)=>shpPiece(id,n,'signpack',big),drawer:(n,t)=>shpPackView('signpack',n,t),box:(n,o)=>nsCase(n,o),
  worn:n=>shopNsWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.signpack.slice(),art:nsArt,url:pkUrl,avail:nsAvail,sel:nsSel,left:nsLeft,many:nsMany,pick:nsPick,show:nssShow,mine:()=>[...czMine()]};}catch(e){}
