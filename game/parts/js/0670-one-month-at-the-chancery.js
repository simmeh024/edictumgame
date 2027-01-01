/* ───────── One Month at the Chancery (30 November 2026) ─────────
   The Founder's Package now includes thirty days of Chancery Club membership (catalogue founder.clubDays), the same Club
   as a paid one. The server gives them once per founder (functions/shop.js: settle writes shopPrize fd, once an admin has
   switched them on in Admin › Shop after a dry run) and says how they stand in the shop record, SHOP.doc.fd {at, bank,
   s, e, used, r}: begun or to begin (s, e: they queue behind any membership already paid for), or banked behind a
   subscription that renews by itself (bank: they begin when it stops, so no day is paid for twice, or now if the player
   asks Paddle to bill the next payment thirty days later, step fduse). r marks a founder who bought before the days were
   part of the package: they are told once, in a letter from the Chancery (FDL; n.fdl keeps that it was read), and the
   bell keeps it for a fortnight. */
const FDL={later:false};
function fdOf(){const d=SHOP.doc,f=d&&d.fd;return f&&typeof f==='object'&&Number.isFinite(f.at)?f:null;}
/* the founder's days in words: thirty, or the days left to a founder who subscribed while they ran (fd.days) */
function fdN(f){const d=f&&Number(f.days);return d>0&&d<30?(d===1?'one day':d+' days'):'thirty days';}
function fdLine(f,now){
  if(!f)return '';
  if(f.bank)return f.ss?`Your ${fdN(f)} left at the Chancery are added to your first paid month: your next payment moves on by them, so no day is paid for twice.`:`Your ${fdN(f)} at the Chancery are banked: your membership renews by itself, so they begin when it stops, and no day is paid for twice.`;
  if(f.used&&f.s)return `Your ${fdN(f)} at the Chancery run from ${shopDate(f.s)} to ${shopDate(f.e)}: Paddle bills your next payment then, ${fdN(f)} later than it would have.`;
  if(f.s&&f.e)return f.e<=now?`Your thirty days at the Chancery ran from ${shopDate(f.s)} to ${shopDate(f.e)}.`:f.s>now?`Your thirty days at the Chancery begin on ${shopDate(f.s)}, when your membership so far ends, and run to ${shopDate(f.e)}.`:`Your thirty days at the Chancery run until ${shopDate(f.e)}.`;
  return '';
}
function fdUseHTML(f){
  if(!f||!f.bank||SHOP.cached)return '';
  return `<div class="row shop-row"><button type="button" class="btn ghost" data-act="fd-use"${SHOP.busy||S.mode!=='world'?' disabled':''}>${SHOP.busy==='fduse'?'Moving your next payment…':`Use them now: move my next payment ${fdN(f)} on`}</button></div><p class="hint">Paddle then bills your next payment ${fdN(f)} later than planned, with nothing charged for the days between. Nothing else about your subscription changes, and you can still cancel it at any time.</p>`;
}
async function fdUse(){
  if(SHOP.busy)return;SHOP.busy='fduse';SHOP.err='';render();
  try{const r=await shopReq({step:'fduse'});toast(`Your ${fdN({days:r&&r.days})} at the Chancery are in use. Your next payment is now due on ${shopDate(r&&r.to||Date.now())}.`);}
  catch(e){SHOP.err=shopErr(e);}finally{SHOP.busy='';render();}
}
/* in the Founder's Package card, for a founder: how the thirty days stand */
function fdShopHTML(now){
  if(!shopOwns('founder'))return '';const f=fdOf();
  if(!f)return '<p class="hint fd-state">Your thirty days at the Chancery are on their way: they reach every founder shortly.</p>';
  return `<div class="fd-state"><p><span class="chip ok">One Month at the Chancery</span> ${esc(fdLine(f,now))}</p>${fdUseHTML(f)}</div>`;
}
/* the letter, once, to a founder from before */
function fdLetterDue(){const f=fdOf(),n=S.nation;return !!(f&&f.r&&n&&!n.npc&&n.fdl!==1&&!OBS&&!PV&&!SHOP.cached);}
function fdLetterHTML(n){
  const f=fdOf(),fno=SHOP.doc&&+SHOP.doc.fno||0,line=fdLine(f,Date.now());
  return `<div class="fgf fd-letter" role="dialog" aria-modal="true" aria-labelledby="fdl-h" aria-describedby="fdl-d"><p class="eyebrow">The Chancery${fno?' · to Founder No. '+fno:''}</p>
  <h2 class="h2" id="fdl-h">A Gift from the Chancery</h2>
  <div id="fdl-d" class="fd-letter-b"><p>When Edictum was young, you chose to support its foundations.</p>
  <p>The Founder’s Package has since been extended to include thirty days of Chancery Club membership. As one of our earliest supporters, you shall receive this privilege too.</p>
  <p>Your support helped build the world we govern today.</p>
  <p class="fd-sign">With gratitude,<br><b>The Chancery</b></p></div>
  ${line?`<p class="hint">${esc(line)}</p>`:''}
  <div class="row fgf-row"><button type="button" class="btn" id="fdl-go">See the Chancery Club</button><button type="button" class="btn ghost" id="fdl-close">Close</button></div></div>`;
}
function fdLetterShow(){
  if(document.getElementById('fdl')||!S.nation)return;
  const el=document.createElement('div');el.id='fdl';el.className='fgf-bg';el.innerHTML=fdLetterHTML(S.nation);document.body.appendChild(el);
  const b=document.getElementById('fdl-go');if(b)b.focus();
}
function fdLetterClose(){const el=document.getElementById('fdl');if(el)el.remove();const n=S.nation;if(n&&n.fdl!==1){const m=clone(n);m.fdl=1;commit(m);}quietRender();}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#fdl-go,#fdl-close,[data-act="fd-use"],[data-act="fd-letter"]');if(!t)return;
  if(t.dataset.act==='fd-use'){fdUse();return;}
  if(t.dataset.act==='fd-letter'){fdLetterShow();return;}
  if(t.id==='fdl-go'){fdLetterClose();SHOP.tab='club';go('shop');return;}
  fdLetterClose();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('fdl'))fdLetterClose();});
setInterval(()=>{try{
  if(FDL.later||!fdLetterDue()||document.getElementById('fdl')||document.getElementById('fgf')||document.getElementById('m50')||document.getElementById('m100')||document.getElementById('m200')
    ||SHOP.open||SHOP.wait||navigator.webdriver&&!window.EDICTUM_FD||document.hidden||admHere()||tabPassive||regBlocked()||S.moving||S.db&&!RCTRL.ready)return;
  fdLetterShow();}catch(e){}},2500);
NORM_HOOKS.push((n,d)=>{if(d&&d.fdl===1)n.fdl=1;});
NOTIF_SOURCES.push((n,now)=>{const f=fdOf();if(!f||!f.r||now-f.at>14*DAY)return [];return [{t:f.at,k:'fd',kl:'The Chancery',go:'shop',txt:'A Gift from the Chancery: the Founder’s Package now includes thirty days of Chancery Club membership, and as one of its first founders you have them too.'}];});

/* ── the admin portal's Shop page: One Month at the Chancery for the founders (functions/admin.js founderDays) ── */
const FDA={d:null,busy:false,err:'',ask:false,msg:''};
async function fdaLoad(mode){
  if(FDA.busy)return;FDA.busy=mode||'dry';FDA.err='';FDA.msg='';render();
  try{const r=await adminRequest({op:'founderDays',mode:mode==='run'?'run':'dry'});FDA.d=r;if(mode==='run')FDA.msg=`${stN(r.ran||0)} ${r.ran===1?'founder':'founders'} settled. ${r.sum.pending?`${stN(r.sum.pending)} still to go: run again for the next batch.`:'Every founder has the thirty days.'}`;}
  catch(e){FDA.err=e.message||'The founders could not be counted.';}
  finally{FDA.busy=false;FDA.ask=false;if(S.view==='admin-shop')render();}
}
function fdAdminHTML(nm){
  const d=FDA.d;if(!d&&!FDA.busy&&!FDA.err)setTimeout(()=>fdaLoad('dry'),0);
  const kpi=(v,l)=>`<div class="adm-kpi"><b>${stN(v)}</b><span>${l}</span></div>`,s=d&&d.sum;
  const head=`<h2 class="h2">One Month at the Chancery</h2><p class="hint">The Founder’s Package includes ${d?d.days:30} days of Chancery Club membership. Founders who bought it before then get them too, once each, from this page: a dry run lists who would, and the run switches the gift on for good and settles founders a batch at a time, recording each outcome. New founders get the days as soon as their purchase is confirmed, once the gift is on. A founder whose subscription renews by itself keeps the days banked until it stops, or uses them by moving the next payment.</p>`;
  if(!d)return `<section class="adst-sec" id="adsh-fdays">${head}${FDA.busy?'<p class="hint" role="status">Counting the founders…</p>':''}${FDA.err?`<p class="err" role="alert">${esc(FDA.err)} <button type="button" class="linkish" data-act="fda-dry">Try again</button></p>`:''}</section>`;
  const st=r=>r.fd?(r.used?'In use (next payment moved)':r.bank?'Banked behind a subscription':'Given'):!r.owns?'Not a founder now (refunded)':r.run&&!r.run.ok?`Failed: ${esc(r.run.err||'unknown')}`:r.renews?'Would be banked':'Would begin now';
  const rows=d.rows.slice().sort((a,b)=>(a.fd?1:0)-(b.fd?1:0)||(a.no||1e9)-(b.no||1e9));
  return `<section class="adst-sec" id="adsh-fdays">${head}
    <p>${d.on?`<span class="chip ok">On</span> since ${esc(adminTime(d.at))}${d.by?` · switched on by ${d.by===S.uid?'you':`<code>${esc(d.by.slice(0,8))}</code>`}`:''}`:'<span class="chip">Off</span> Nothing has been given yet: the run switches it on.'}</p>
    <div class="adm-kpis">${kpi(s.founders,'founders now')}${kpi(s.granted,'have the thirty days')}${kpi(s.pending,'still to receive them')}${kpi(s.wouldBank,'of those would be banked')}${kpi(s.banked,'banked behind a subscription')}${kpi(s.used,'moved their next payment')}${kpi(s.failed,'failed (see below)')}${kpi(s.converted,'paid for the Club after their days')}</div>
    <div class="row">${FDA.ask?`<span class="hint">Give the thirty days to up to 25 founders now${d.on?'':' and switch the gift on for good'}? Each gets them once; a founder who has them is skipped.</span><button type="button" class="btn small-btn" data-act="fda-run"${FDA.busy?' disabled':''}>Yes, run it</button><button type="button" class="linkish small" data-act="fda-no">Not now</button>`
      :`<button type="button" class="btn ghost small-btn" data-act="fda-dry"${FDA.busy?' disabled':''}>Dry run again</button>${s.pending||!d.on?`<button type="button" class="btn small-btn" data-act="fda-ask"${FDA.busy?' disabled':''}>${s.pending?`Give them to the next ${Math.min(25,s.pending)}…`:'Switch the gift on…'}</button>`:''}`}</div>
    ${FDA.busy?`<p class="hint" role="status">${FDA.busy==='run'?'Settling founders…':'Counting the founders…'}</p>`:''}${FDA.err?`<p class="err" role="alert">${esc(FDA.err)}</p>`:''}${FDA.msg?`<p class="hint" role="status">${esc(FDA.msg)}</p>`:''}
    ${rows.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="num">No.</th><th>Nation</th><th>State</th><th>Member now</th><th>Run</th><th>Player</th></tr></thead><tbody>
      ${rows.map(r=>`<tr><td class="num">${r.no?stN(r.no):'–'}</td><td>${r.name?esc(r.name):nm(r.uid)}${r.retro?' <span class="hint">before the gift</span>':''}</td><td>${st(r)}</td><td>${r.member?'Yes':'No'}${r.renews?' · renews':''}</td><td>${r.run?`${esc(adminTime(r.run.at))} · ${r.run.ok?'ok':'failed'}`:'–'}</td><td><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No founders yet.</p>'}</section>`;
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act^="fda-"]');if(!t||!S.isOwner)return;const a=t.dataset.act;
  if(a==='fda-dry'){fdaLoad('dry');return;}
  if(a==='fda-ask'){FDA.ask=true;render();return;}
  if(a==='fda-no'){FDA.ask=false;render();return;}
  if(a==='fda-run'){fdaLoad('run');return;}});

/* ── the admin portal's Statistics (Content): the construction queue (functions/stats-queue.js) ── */
function stQueue(d){
  const q=d.bq||{},L=q.lengths||[],held=costText(q.avgHeld||{});
  return `<div class="adst-grid">
    <div class="adst-fig"><h3>Who uses it</h3><p class="hint">${stN(q.using||0)} ${q.using===1?'nation has':'nations have'} works waiting now, ${stN(q.waiting||0)} works in all (${q.avg||0} each on average); ${stN(q.nations||0)} have used the queue at some time. ${stN(q.full||0)} ${q.full===1?'queue is':'queues are'} full.</p>
      <div class="adst-rows">${L.map((v,i)=>i?stBar(i===8?'8 waiting':i+' waiting',v,Math.max(1,q.using||0)):'').join('')}</div></div>
    <div class="adst-fig"><h3>What came of the works</h3><p class="hint">Five works can wait for every nation. Longer queues are from before 24 December 2026, when members of the Chancery Club had room for eight.</p>
      <p class="hint">Works ordered through the queue: ${stN(q.added||0)} · done ${stN(q.done||0)} · taken out by players ${stN(q.cancelled||0)} · stopped by events ${stN(q.invalid||0)} · the longest queue held ${stN(q.peak||0)}.</p>
      <p class="hint">Materials held for waiting works: ${held?esc(held)+' per nation using it, on average':'none'}.</p></div>
    ${(q.stuck||[]).length?`<div class="adst-fig"><h3>Queues to look at</h3><p class="hint">Works timed oddly: waiting to start more than 30 days on, longer than 8 days, or backwards.</p><ul class="adst-list">${q.stuck.map(([id,name,k])=>`<li>${esc(name||id)} <span class="hint">${stN(k)} ${k===1?'work':'works'}</span> <button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(id)}">Inspect</button></li>`).join('')}</ul></div>`:''}</div>`;
}
/* the admin portal's player page: the nation's construction queue */
function adminQueue(n){
  const Q=n.queue||[],b=n.bq||{};if(!Q.length&&!b.a)return '';
  const what=x=>x.w==='w'?`Walls, level ${x.l}`:x.w==='u'?`${esc((BUILDINGS[x.k]||{n:x.k}).n)}: ${CX_UG[x.u-1]?CX_UG[x.u-1].c:'?'} upgrade`:esc((BUILDINGS[x.k]||{n:x.k}).n);
  const held=Q.filter(x=>x.wait).reduce((a,x)=>bqCostAdd(a,x.p),{});
  return `<p class="hint">Construction queue: ${stN(Q.filter(x=>x.wait).length)} waiting, ${stN(Q.filter(x=>!x.wait).length)} under way · holding ${esc(costText(held))||'nothing'} · ordered ${stN(b.a||0)}, done ${stN(b.d||0)}, taken out ${stN(b.c||0)}, stopped by events ${stN(b.i||0)}${b.st?` · <b>${stN(b.st)} timed oddly</b>`:''}</p>
    ${Q.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>City</th><th>Work</th><th>State</th><th>Starts</th><th>Ends</th><th>Paid</th></tr></thead><tbody>${Q.map(x=>`<tr><td>${esc(x.c)}</td><td>${what(x)}</td><td>${x.wait?'Waiting':'Under way'}</td><td>${esc(adminTime(x.s))}</td><td>${esc(adminTime(x.d))}</td><td>${esc(costText(x.p||{}))||'–'}</td></tr>`).join('')}</tbody></table></div>`:''}`;
}

/* ── How to Play: the construction queue ── */
HELP_EXT.push({k:'construction-queue',t:'The construction queue',body:()=>`<p>Every city has three crews, each on one work at a time: its <b>builders</b> put up new buildings, its <b>upgrade crew</b> fits a building’s coloured upgrades (or retools it) and its <b>masons</b> raise the walls. When a crew is busy, whatever you order for it joins the nation’s <b>construction queue</b>, the Chancery’s construction ledger, and starts on its own the moment the crew is free, even while you are away.</p>
  <p>Up to <b>${BQ_BASE}</b> works can wait at once, for every player. Works under way do not count, and new buildings, upgrades and wall levels share the same room. The Chancery Club changes nothing here: the same room, crews, build times, prices and levels for everyone. Members who had more than five works waiting when their room of eight ended, on 24 December 2026, see them all go ahead; new ones can be added once fewer than five wait.</p>
  <p>A work is <b>paid for when you order it</b>: its materials are reserved, and the queue shows what it holds. Starting it costs nothing more. Take a waiting work out and every bit of it comes back (stopping one already under way still saves half, as before). Upgrades of one building go in order, grey to gold, and can be queued before the building is even finished: they wait for it. Taking out a work that others wait on asks first and takes those out too.</p>
  <p>Each work is timed when you order it, with the build speed your nation has then. You can change the order of the works waiting for the same crew with the arrows, or by dragging them, on the Cities page. If a work can no longer go ahead (its city is lost or occupied, its building torn down), it comes out of the queue with all its materials back, and the bell says so. The bell also tells you when the last waiting work is done.</p>
  <p class="hint">The construction queue was suggested by Loose Rock in the player survey.</p>`});
function shopSmall(){
  return `<section class="shop-small" aria-label="The small print"><h2 class="lbl-h">The small print</h2><ul>
    <li>Prices are set in euros and include VAT or sales tax where it applies. In the United States, the United Kingdom, Canada, Australia and Mexico each has its own fixed price in the local currency; elsewhere Paddle charges in your own currency where it can, at its exchange rate of the day: the Shop shows that amount once Paddle has worked out your country from your connection, and the checkout shows the exact amount before you pay. Paddle.com, our reseller and merchant of record, takes the payment, sends the receipt and answers billing questions.</li>
    <li>Packs can go in your basket and be paid for together, in one checkout and one payment${shopBundleText()?', and several cost less together: '+esc(shopBundleText())+' (the Founder’s Package keeps its own price; with a pack on sale, the basket gets whichever saves more)':''}. Each is yours for good, and if one is refunded the others stay yours. Gifts and the Chancery Club are bought on their own.</li>
    <li>Purchases belong to your account. With a linked sign-in they follow you to every device and to any nation you found later. A guest buys with an email address, and the purchase stays with the guest nation until a sign-in is linked; the Chancery Club needs a linked sign-in.</li>
    <li>The Founder’s Package is sold until 1 February 2027, 23:59:59 UTC, by the server’s clock. A checkout opened before then and paid within two hours of the end counts; a payment made later than that is refunded in full, and if the refund cannot be made the package is delivered. Nobody is charged without receiving it.</li>
    <li>The Chancery Club renews every month (or every three months, or every year, as you chose) until you cancel. Cancel any time under Manage subscription: you keep the benefits until the end of the time you paid for. Or pause it for one or two months from the Shop: nothing is charged meanwhile, and it carries on by itself afterwards. When a membership ends, every waiting edict stays on your desk and new ones arrive once fewer than five are waiting; your picks stay yours, presets still load, and the Chronicle becomes read-only.</li>
    ${shopSells('signpack')||shopOwns('signpack')?'<li>The packs that come with the Signature Set are chosen after you pay, whenever you like. A choice is final. If the set is refunded, the packs chosen with it end too.</li>':''}${shopCatP('pppass')&&sspSold()?'<li>A Par Pari Season Pass is for one season and does not renew. It is sold from five days before the season until the season ends, and what it unlocks stays yours.</li>':''}
    <li>If a payment is refunded or charged back, what it paid for ends. How to ask for a refund is in the <a href="/refunds" target="_blank" rel="noopener">refund policy</a>. Nothing here adds prestige, rank, resources or strength.</li></ul></section>`;
}
/* ── the Shop's state, and its list of what is on sale: the pages themselves are 2026-12-22-shop-pages.js. A new pack is
   a line in the catalogue, a row in SHP_PACK and its words in SHP_SAY there; the cards below find it by themselves. ── */
const SHOP_LS='edictum.shop.';
function shopLs(k,d){try{const v=localStorage.getItem(SHOP_LS+k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function shopLsSet(k,v){try{localStorage.setItem(SHOP_LS+k,JSON.stringify(v));}catch(e){}}
/* tab: packs, club or mine; at: what the packs are chosen by; dr: the pack (or bag) that is open; pc: its piece on show */
SHOP.tab='packs';SHOP.at='all';SHOP.dr='';SHOP.pc='';SHOP.words=false;SHOP.sort=(v=>typeof v==='string'&&/^(new|price|pieces)$/.test(v)?v:'')(shopLs('sort',''));SHOP.bag=(a=>Array.isArray(a)?a.filter(p=>typeof p==='string'&&SHOP_PRODUCTS.includes(p)).slice(0,10):[])(shopLs('bag',[]));SHOP.wish=new Set(shopLs('wish',[]));SHOP.gr={};SHOP.grSeen=null;
/* ── New and sorting (shop idea 18, 4 Dec 2026): a product on sale for under SHOP_NEW_DAYS carries a New mark (the
   catalogue's added, or its from when later); the grid sorts as the Bureau lays it out, newest first, by price or by how
   many pieces. Any sort but the Bureau's shows one grid, without sections. ── */
const SHOP_NEW_DAYS=14;
const SHOP_SORTS=[['','The Bureau’s order'],['new','Newest first'],['price','Price, lowest first'],['pieces','Most pieces']];
function shopAdded(p){const P=shopCatP(p);if(!P)return 0;const a=Date.parse(P.added),f=Date.parse(P.from);return Math.max(isFinite(a)?a:0,isFinite(f)?f:0);}
function shopIsNew(p,t){const a=shopAdded(p),now=t==null?shopNow():t;return a>0&&now>=a&&now-a<SHOP_NEW_DAYS*DAY;}
function shopPieces(p){const P=shopCatP(p);return P&&Array.isArray(P.grants)?P.grants.length:0;}
function shopSortCards(cs){const k=SHOP.sort,i=new Map(cs.map((c,j)=>[c,j])),by=k==='new'?c=>-shopAdded(c.p):k==='price'?c=>shopAmt(c.price||c.p)||Infinity:k==='pieces'?c=>-shopPieces(c.p):null;
  return by?[...cs].sort((a,b)=>by(a)-by(b)||i.get(a)-i.get(b)):cs;}
/* what is sold and what is owned, in the Bureau's order: the packs whose days are counted first (sec limited), then the
   others, the newest of them first; until: when the sale of it ends. The Signature Set stands before all: its card is as wide
   as the Shop, and after another it would leave that one alone on its row */
const SHOP_ORDER=['signpack','founder','valpack','winterpack','bfpack','talepack','glasspack','banqpack','floatpack','medpack','retropack','sagapack','sparpack','beastpack','sailpack','afripack','mayapack','idpack','orpack','tulippack','cartopack','cbpack','embpack'];
function shopCards(n,t){
  const out=[];
  for(const p of [...SHOP_ORDER,...SHOP_PRODUCTS.filter(q=>SHOP_IDS[q]&&!SHOP_ORDER.includes(q)&&!shopClub(q))]){
    const P=shopCatP(p);if(!P)continue;const until=p==='founder'?shopUntil():Date.parse(P.until)||0,sell=p==='founder'?t<until:shopSells(p),own=shopOwns(p)||shopIncl(p);
    if(sell||own)out.push({p,sec:until?'limited':'cosmetic',name:p==='founder'?'Founder’s Package':P.name,price:p,own,sell,until});}
  if(shopSells('giftvip'))out.push({p:'giftvip',sec:'gift',name:'A month of the Club, as a gift',price:'giftvip',own:false,sell:true,gift:true,until:0});
  return out;
}
function shopOrArms(n){const a=Object.assign({s:'heater',d:'plain',t:['purpure','or'],c:'',ct:'or',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'scutum',c:'c-aquila',t:['purpure','or'],ct:'or',d:'plain'});}
function shopOrArt(n){try{return `<span class="shop-bf-art mini">${shopOrArms(n)}</span>`;}catch(e){return '';}}
function shopSailArms(n){const a=Object.assign({s:'heater',d:'plain',t:['azure','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'rope',c:'c-kraken',t:['azure','argent'],ct:'argent',d:'plain'});}
function shopSailArt(n){try{return `<span class="shop-bf-art mini">${shopSailArms(n)}</span>`;}catch(e){return '';}}
function shopEmbWorn(n,c){return SHOP_IDS.embpack.filter(id=>Object.values(c).includes(id));}
function shopEmbLetter(n,lp,ls,lg,lm,x){return `<div class="bub mine ${lpClass(lp)}${lm?' has-pm':''}"${lpGlyph(lp)}>${dmStampN(n,lm,Date.now())}<p>${esc(x)}</p>${dmSignN(n,lg)}${dmWaxN(n,ls)}<span class="bub-t">just now</span></div>`;}
function shopCtgWorn(n,c){return [CTG_TE.includes(c.te)&&c.te!=='te-fret'?c.te:'',CTG_TB.includes(c.tb)?c.tb:'',c.pn==='pn-windrose'?'pn-windrose':'',c.t==='t-surveyor'?'t-surveyor':'',mcPackOf(safeColor(n.mapc,''))==='cartopack'&&(CTG_MC[safeColor(n.mapc,'')]||[])[0]||''].filter(Boolean);}
function shopTlWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{};
  return [c.a&&c.a.s==='gable'?'sh-gable':'',c.a&&c.a.c==='c-tulip'?'c-tulip':'',n.flag&&n.flag.e==='e-tulip'?'e-tulip':'',N.pat==='tulip'?'cn-tulip':'',...SHOP_IDS.tulippack.filter(id=>Object.values(c).includes(id))].filter(Boolean);}
function shopAfWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{};
  return [c.a&&c.a.s==='zimbabwe'?'sh-zimbabwe':'',c.a&&(c.a.c==='c-baobab'||c.a.c==='c-goldweight')?c.a.c:'',n.flag&&n.flag.e==='e-sankofa'?'e-sankofa':'',N.pat==='manuscript'?'cn-manuscript':'',N.pat==='cowrie'?'cn-cowrie':'',
    ...SHOP_IDS.afripack.filter(id=>Object.values(c).includes(id))].filter(Boolean);}
/* what of the pack the nation wears: the land, the card, the banknotes, and the pieces in its portraits */
function shopMayaWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const out=SHOP_IDS.mayapack.filter(id=>Object.values(c).includes(id));if(k.note&&k.note.pat==='numerals')out.push('cn-numerals');
  return [...new Set([...out,...shopPtWorn(n)])];}
/* the Shop's portrait pieces in the nation's portraits: the leader's look, ring and ink, and the ministers' looks */
function shopPtWorn(n){const r=(n&&n.rpt)||{},out=[],looks=[r.l||{},...Object.values((n&&n.cpt)||{}).map(x=>(x&&x.l)||{})];
  for(const L of looks)for(const key of Object.keys(L)){const u=PT_SHOP[ptIdOf(key,L[key])];if(u)out.push(u);}
  if(r.r&&PT_SHOP['r'+r.r])out.push(PT_SHOP['r'+r.r]);if(r.i&&PT_SHOP['i'+r.i])out.push(PT_SHOP['i'+r.i]);return [...new Set(out)];}
/* a pack's portrait pieces in its drawer: the player's own head of government wearing each one, on their saved look, and
   the way to try them on (the Founder's Package shows the Identity Card Pack's two as well, as it includes them) */
function shopPtLooks(n,p){
  const ids=(SHOP_IDS[p]||[]).concat(p==='founder'?SHOP_IDS.idpack:[]).filter(id=>UNLOCKS[id].k==='portrait'&&PT_SHOP_BY[id]);
  const r=n.rpt||{},base=ptKeep(n,r.l||{}),ink=ptInk(n),ring=ptRingOk(n,r.r)?r.r:0;let age=50;try{age=leaderAge(n);}catch(e){}
  return ids.map(id=>{const pc=PT_SHOP_BY[id],k=pc[0],v=pc.slice(1),o=Object.assign({seed:ptLeadSeed(n),look:Object.assign({},base),cls:'cv-med-l',pi:'var(--cv-lead)'},ptNat(n));
    if(k==='r'){o.ring=+v;if(ink)o.ink=ink;}else if(k==='i'){o.ink=(PT_INKS.find(x=>x[0]===v)||[])[2];if(ring)o.ring=ring;}else{o.look[k]=+v;if(ink)o.ink=ink;if(ring)o.ring=ring;}
    o.old=ptOld(o.look,age);return {id,o};});}
/* the Central Bank Pack: the nation's own currency in the pack's designs, then the card, stamp, marker and paper */
function shopCbCur(n,note,coin){const c=cuOf(n);return Object.assign({},c,{note:Object.assign({},c.note,{or:''},note),coin:Object.assign({},c.coin,coin)});}
function shopCbArt(n){try{return `<span class="shop-cb-art">${cuNoteSVG(n,shopCbCur(n,{pat:'deco',strip:4},{}),{mini:1,label:'A banknote in the Art Deco engraving, with a clear window'})}${cuCoinSVG(n,shopCbCur(n,{},{met:'patina',shape:'sqhole'}),{label:'A square-holed coin in Patina'})}</span>`;}catch(e){return '';}}
function shopCbWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{};
  return [N.pat==='deco'?'cn-deco':'',N.pat==='acanthus'?'cn-acanthus':'',N.strip===4?'cx-window':'',K.met==='patina'?'cm-patina':'',K.shape==='sqhole'?'cs-sqhole':'',...SHOP_IDS.cbpack.filter(id=>Object.values(c).includes(id))].filter(Boolean);}
/* the Black Friday Pack: until the catalogue's date (the end of 30 November 2026, UTC) */
function shopBfUntil(){const c=shopCat(),v=c&&c.products&&c.products.bfpack&&Date.parse(c.products.bfpack.until);return isFinite(v)?v:Date.UTC(2026,11,1);}
function shopView(now){
  const n=S.nation;if(!n)return '';
  if(!SHOP.cfg)shopStatus();else{shopLocalPrices();if(SHOP.cfg.on)shopSeen('view');}
  /* the Club has its tab; an old way in still finds it */
  if(SHOP.dr==='vip'){SHOP.dr='';SHOP.tab='club';}
  return shpView(n,shopNow());
}
EXT_PAGES.push('shop','chronicle');NAV_LABELS.shop='Shop';NAV_LABELS.chronicle='National Chronicle';
(()=>{const o=NAV_GROUPS.find(x=>x.k==='other');if(o)for(const v of ['shop','chronicle'])if(!o.v.includes(v))o.v.push(v);})();
NAV_WORDS.shop='shop store buy finery founder package cosmetics card pack chancery club membership subscription vip seal';
NAV_WORDS.chronicle='chronicle history record decisions snapshots export csv json print chancery club';
VIEWS_EXT.shop=now=>shopView(now);
/* a visit to the Shop ticks its tutorial task, Look round the Shop (after the page is drawn: the mark saves, which draws again) */
VIEWS_EXT.shop=(f=>function(){if(S.nation&&!S.nation.npc&&!OBS&&!tutDevGet().includes('s'))setTimeout(()=>tutMark('s'),0);return f.apply(this,arguments);})(VIEWS_EXT.shop);
/* a purchase begun as a guest carries on once the sign-in is linked: at the next redraw, on any page */
render=(f=>function(){const r=f.apply(this,arguments);const a=SHOP.after;
  if(a&&(Date.now()-a.t>10*60000||S.mode!=='world'))SHOP.after=null;
  else if(a&&shopLinked()&&!SHOP.busy){SHOP.after=null;SHOP.err='';try{window.edictumStat&&window.edictumStat('shop_link_resume',{product:SHOP_PRODUCTS.indexOf(a.p)});}catch(e){}setTimeout(()=>{if(S.view!=='shop')go('shop');shopBuy(a.p,a.to||undefined);},0);}
  return r;})(render);
/* the page is drawn anew on every change: what scrolls inside it (data-sk names it) stays where its reader was; another
   pack is another name, so it starts at its top */
render=(f=>function(){const on=S.view==='shop'||S.view==='map',at=on?[...document.querySelectorAll('.shp [data-sk],.shop-dr[data-sk],.shop-dr [data-sk]')].map(e=>[e.dataset.sk,e.scrollTop,e.scrollLeft]).filter(x=>x[1]||x[2]):[];const r=f.apply(this,arguments);
  if(at.length)for(const e of document.querySelectorAll('.shp [data-sk],.shop-dr[data-sk],.shop-dr [data-sk]')){const x=at.find(y=>y[0]===e.dataset.sk);if(x){e.scrollTop=x[1];e.scrollLeft=x[2];}}return r;})(render);
go=(f=>function(v){if(v!=='shop'&&SHOP.dr){SHOP.dr='';if(SHOP.gift)SHOP.gift=null;}return f.apply(this,arguments);})(go);

/* ───────── the founders' thank-you gift ─────────
   For November 2026 (the catalogue's founderGift): every holder of the Founder's Package, those who have it and those
   who buy it before the offer ends, chooses one pack free: the Central Bank, Age of Sail or Old Republic Pack. A pop-up
   asks once (n.fgs=1 once it is closed or a pack is chosen); until a pack is chosen the Shop keeps a banner that opens it
   again. functions/shop.js (step fgift) keeps the choice in shopFGift/<uid> and grants the pack while the Founder's
   Package is owned; the admin portal's Shop statistics count the choices. A pack the founder owns already cannot be
   chosen. Hidden under navigator.webdriver unless window.EDICTUM_FG (tests). CSS prefix fgf-. */
const FGF={later:false,sel:'',busy:false,done:''};
const FGF_INFO={cbpack:['For your money: Art Deco and Acanthus notes, a clear window, patina and square-holed coins, and more.',n=>shopCbArt(n)],
  sailpack:['For a seafaring nation: a rope-edged shield and the Kraken, a chart card, a lighthouse on the map, and more.',n=>shopSailArt(n)],
  orpack:['Senatorial dignity: a scutum and the aquila, a marble card, Imperial Purple, a forum on the map, and more.',n=>shopOrArt(n)]};
function fgfOffer(){const c=shopCat(),g=c&&c.founderGift,u=g?Date.parse(g.until):NaN;return g&&isFinite(u)?{until:u,packs:(Array.isArray(g.packs)?g.packs:[]).filter(p=>SHOP_IDS[p]&&c.products[p])}:null;}
function fgfEnd(o){try{return new Date(o.until-1).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});}catch(e){return '30 November';}}
const fgfName=p=>{const c=shopCat();return c&&c.products[p]?c.products[p].name:p;};
/* a founder who has not chosen yet, while the offer runs and one of its packs is not theirs yet: the server's word, not a
   copy this device kept */
function fgfOpen(){const o=fgfOffer(),d=SHOP.doc;return !!o&&!!d&&!SHOP.cached&&shopOwns('founder')&&!d.fg&&shopNow()<o.until&&o.packs.some(p=>!shopOwns(p));}
NORM_HOOKS.push((n,d)=>{if(d&&d.fgs===1)n.fgs=1;else delete n.fgs;});
function fgfStat(name,p){try{const o=fgfOffer();window.edictumStat&&window.edictumStat(name,p&&o?{pack:o.packs.indexOf(p)}:{});}catch(e){}}
/* asked once: the pop-up does not come back by itself once closed (the Shop's banner stays until a pack is chosen) */
function fgfSeen(){const n=S.nation;if(!n||n.fgs===1||S.mode!=='world'||OBS||PV)return;const m=clone(n);m.fgs=1;commit(m);}
function fgfBanner(){
  if(!fgfOpen())return '';const o=fgfOffer(),left=o.packs.filter(p=>!shopOwns(p)).map(p=>fgfName(p).replace(/ Pack$/,''));
  const which=left.length>1?`the ${left.slice(0,-1).join(', ')} or ${left[left.length-1]} Pack`:`the ${left[0]} Pack`;
  return `<section class="fgf-banner" aria-labelledby="fgf-bn-h"><div><p class="eyebrow">For founders · until ${esc(fgfEnd(o))}</p><h2 class="h2" id="fgf-bn-h">Your thank-you gift is waiting</h2>
    <p>Choose one pack, free, to keep: ${esc(which)}.</p></div><button type="button" class="btn" data-act="fgf-open">Choose your gift</button></section>`;
}
function fgfHTML(n,o){
  const fno=SHOP.doc&&+SHOP.doc.fno||0,end=fgfEnd(o),c=shopCat();
  const pk=p=>{const own=shopOwns(p),I=FGF_INFO[p]||['',null],k=(c.products[p].grants||[]).length;let art='';try{art=I[1]?I[1](n):'';}catch(e){}
    return `<button type="button" class="fgf-pk" aria-pressed="false" data-fgf="${p}"${own?' disabled':''}><span class="fgf-tick" aria-hidden="true">✓</span><span class="fgf-art" aria-hidden="true">${art}</span>
      <span class="fgf-tx"><b>${esc(fgfName(p))}</b><small>${esc(I[0])}</small><span class="fgf-worth">${own?'Already yours':`${k} pieces · worth ${esc(shopPayFull(p))}`}</span></span></button>`;};
  return `<div class="fgf" role="dialog" aria-modal="true" aria-labelledby="fgf-h" aria-describedby="fgf-d"><p class="eyebrow">For founders · until ${esc(end)}</p>
  <h2 class="h2" id="fgf-h">Thank you, Founder${fno?' No. '+fno:''}</h2>
  <p id="fgf-d">You backed Edictum in its first months. As our thanks, choose one pack, free, to keep for good.</p>
  <div class="fgf-packs" role="group" aria-label="The packs">${o.packs.map(pk).join('')}</div>
  <p class="err" id="fgf-err" role="alert" hidden></p>
  <button type="button" class="btn" id="fgf-ok" disabled>Choose a pack above</button>
  <p class="hint">One pack per founder. Not now? It waits in the Shop until ${esc(end)} (UTC).</p>
  <button type="button" class="linkish small fgf-later" id="fgf-later">Later</button></div>`;
}
function fgfShow(){
  if(document.getElementById('fgf'))return;const n=S.nation,o=fgfOffer();if(!n||!o)return;
  FGF.sel='';FGF.done='';
  const el=document.createElement('div');el.id='fgf';el.className='fgf-bg';el.innerHTML=fgfHTML(n,o);document.body.appendChild(el);
  const f=el.querySelector('.fgf-pk:not(:disabled)');if(f)f.focus();
  fgfStat('founder_gift_shown');
}
function fgfClose(){const el=document.getElementById('fgf');if(el)el.remove();FGF.sel='';quietRender();}
function fgfPick(p){
  if(FGF.busy||FGF.done)return;const el=document.getElementById('fgf'),b=el&&el.querySelector(`.fgf-pk[data-fgf="${p}"]`);if(!b||b.disabled)return;FGF.sel=p;
  for(const x of el.querySelectorAll('.fgf-pk'))x.setAttribute('aria-pressed',String(x===b));
  const ok=document.getElementById('fgf-ok');if(ok){ok.disabled=false;ok.textContent='Take the '+fgfName(p);}
  const er=document.getElementById('fgf-err');if(er)er.hidden=true;
}
async function fgfClaim(){
  const p=FGF.sel,ok=document.getElementById('fgf-ok');if(!p||FGF.busy||FGF.done)return;FGF.busy=true;
  if(ok){ok.disabled=true;ok.textContent='Granting…';}
  try{await shopReq({step:'fgift',p});FGF.done=p;fgfStat('founder_gift_claim',p);fgfSeen();fgfGranted(p);}
  catch(e){const c=e&&e.code||'',m=/^(fgift_|owned$)/.test(c)&&e.message?e.message:c==='unavailable'?'The server could not be reached. Check your connection and try again.':(e&&e.message)||'Something went wrong. Try again.';
    const er=document.getElementById('fgf-err');if(er){er.textContent=m;er.hidden=false;}if(ok){ok.disabled=false;ok.textContent='Take the '+fgfName(p);}
    if(c==='fgift_chosen'||c==='fgift_ended'||c==='fgift_founders'){FGF.done='-';if(ok)ok.remove();}}
  finally{FGF.busy=false;}
}
function fgfGranted(p){
  const el=document.getElementById('fgf'),box=el&&el.querySelector('.fgf');if(!box)return;let art='';try{art=FGF_INFO[p][1](S.nation);}catch(e){}
  box.innerHTML=`<p class="eyebrow">Granted</p><span class="fgf-art fgf-big" aria-hidden="true">${art}</span><h2 class="h2" id="fgf-h">The ${esc(fgfName(p))} is yours</h2>
    <p id="fgf-d">Every piece of it is in Customise now. Thank you for founding Edictum with us.</p>
    <div class="row fgf-row"><button type="button" class="btn" id="fgf-go">Open Customise</button><button type="button" class="btn ghost" id="fgf-close">Close</button></div>`;
  for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`--x:${Math.round(Math.random()*300-150)}px;--y:${Math.round(-80-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${['#E2B13C','#C39A3E','#7B5714','#2457A6','#743A8E'][i%5]}`;box.appendChild(c);}
  const g=document.getElementById('fgf-go');if(g)g.focus();
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#fgf .fgf-pk,#fgf-ok,#fgf-later,#fgf-close,#fgf-go,[data-act="fgf-open"]');if(!t)return;
  if(t.dataset.act==='fgf-open'){if(fgfOpen())fgfShow();return;}
  if(t.classList.contains('fgf-pk')){fgfPick(t.dataset.fgf);return;}
  if(t.id==='fgf-ok'){fgfClaim();return;}
  if(FGF.busy)return;
  if(t.id==='fgf-later'){FGF.later=true;fgfStat('founder_gift_later');fgfSeen();fgfClose();return;}
  if(t.id==='fgf-go'){fgfClose();go('customise');return;}
  fgfClose();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('fgf')||FGF.busy)return;if(!FGF.done){FGF.later=true;fgfSeen();}fgfClose();});
setInterval(()=>{try{const n=S.nation;
  if(FGF.later||!n||n.fgs===1||document.getElementById('fgf')||document.getElementById('m1000')||document.getElementById('m50')||document.getElementById('m100')||document.getElementById('m200')||document.getElementById('m300')||document.getElementById('m400')||document.getElementById('m500')||document.getElementById('m750')||document.getElementById('ny27')||!fgfOpen()||SHOP.open||SHOP.wait||SHOP.gr&&Date.now()-(SHOP.gr.founder||0)<3000
    ||navigator.webdriver&&!window.EDICTUM_FG||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode!=='world'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  fgfShow();}catch(e){}},2000);

/* ── Customise: the new rows (badge, card, inscription, land) and the Chancery Club's design presets ──
   presets/<uid> {p: {1..5: {n, cz, fj, t}}}: written only while a member (firestore.rules), kept and loadable after.
   Loading one puts on only what the nation holds at that moment; anything no longer held is left out and named. */
const PRE={doc:null,uid:'',busy:false,name:'',confirm:'',failAt:0};
function preOf(s){const d=s&&s.exists?s.data():null;return d&&d.p&&typeof d.p==='object'&&!Array.isArray(d.p)?d.p:{};}
/* presets that could not be read stay unknown (null): none shows as empty, none can be saved over, and they are asked
   for again after a while */
function preLoad(){
  if(!S.db||!S.uid||PRE.uid===S.uid||Date.now()-PRE.failAt<30000)return;PRE.uid=S.uid;
  S.db.doc('presets/'+S.uid).get().then(s=>{PRE.doc=preOf(s);PRE.failAt=0;if(S.view==='customise')render();},
    ()=>{PRE.doc=null;PRE.uid='';PRE.failAt=Date.now();if(S.view==='customise')render();});
}
function preNow(n){
  const c=cz(n),o={};for(const f of Object.keys(CZ_KIND))if(c[f]&&c[f]!==CZ_DEF[f])o[f]=c[f];
  if(c.a)o.a=clone(c.a);if(c.ds==='t'||c.ds==='s')o.ds=c.ds;return o;
}
/* Every change is made to the presets as saved now, read afresh: another device may have saved one since this page
   read them. change(p) gets that copy and returns the new one; a failed read writes nothing. */
async function preWrite(change){
  const ref=S.db.doc('presets/'+S.uid),p=change({...preOf(await ref.get())}),keep={};
  for(const [k,v] of Object.entries(p))if(v)keep[k]=v;
  await ref.set({p:keep});PRE.doc=keep;
}
async function preSave(k){
  const n=S.nation;if(!n||PRE.busy||!S.db)return;
  if(!shopMember()){toast('Saving a preset needs the Chancery Club. Saved presets stay yours either way.');return;}
  if(!PRE.doc){toast('Your saved presets have not loaded yet. Try again in a moment.');preLoad();return;}
  if(PRE.doc[k]&&PRE.confirm!==k){PRE.confirm=k;render();return;}
  const known=!!PRE.doc[k];
  PRE.busy=true;PRE.confirm='';render();
  const nm=czText(PRE.name,40)||'Design '+roman(+k);
  try{await preWrite(p=>{
      /* the slot was saved on another device since: asked first, as for any slot in use */
      if(p[k]&&!known)throw Object.assign(new Error('That slot was saved on another device.'),{code:'pre_taken',p});
      return {...p,[k]:{n:nm,cz:preNow(n),fj:JSON.stringify(n.flag||{}).slice(0,20000),t:Date.now()}};});
    PRE.name='';toast(`Saved as “${nm}”.`);}
  catch(e){
    if(e&&e.code==='pre_taken'){PRE.doc=e.p;PRE.confirm=String(k);toast('That slot now holds a preset saved on another device. Replace it, or choose another slot.');}
    else toast(e&&e.code==='not_granted'?'Saving a preset needs an active Chancery Club membership.':'The preset could not be saved. Try again.');}
  finally{PRE.busy=false;render();}
}
async function preRemove(k){
  if(PRE.busy||!PRE.doc||!PRE.doc[k])return;PRE.busy=true;render();
  try{await preWrite(p=>{delete p[k];return p;});toast('Preset removed.');}catch(e){toast('The preset could not be removed. Try again.');}finally{PRE.busy=false;render();}
}
function preApply(k){
  const n0=S.nation,p=PRE.doc&&PRE.doc[k];if(!n0||!p)return;
  const src=p.cz&&typeof p.cz==='object'?p.cz:{},left=[],m=clone(n0),o={};
  for(const f of Object.keys(CZ_KIND)){const id=src[f];if(!id){continue;}const u=czU(id);if(!u||u.k!==CZ_KIND[f])continue;if(czLocked(id)){left.push(u.n);continue;}o[f]=id;}
  const a=czCleanArms(src.a,null);if(a){if(a.c&&czLocked(a.c)){left.push(UNLOCKS[a.c].n);a.c='';}
    for(const t of new Set([a.t[0],a.t[1],a.ct]))if(CZ_TN_U[t]&&czLocked(CZ_TN_U[t]))left.push(CZ_TINCT[t][0]);czTnKeep(a,id=>!czLocked(id));o.a=a;}
  if(src.ds==='t'||src.ds==='s')o.ds=src.ds;
  const keepU=m.cz&&Array.isArray(m.cz.u)?m.cz.u:undefined,sy=m.cz&&m.cz.sy;m.cz={...o};if(sy)m.cz.sy=sy;if(keepU)m.cz.u=keepU;
  let fl=null;try{fl=p.fj?flagNorm(JSON.parse(p.fj),m):null;}catch(e){fl=null;}
  if(fl){const e=czU(fl.e);if(e&&e.src!=='free'&&czLocked(fl.e)){left.push(EMBLEMS[fl.e]||e.n);fl.e='none';}
    if(JSON.stringify(fl)!==JSON.stringify(m.flag)){m.flag=fl;m.log.unshift({t:Date.now(),k:'flag'});m.log=m.log.slice(0,60);}S.czFlag=null;}
  commit(m);render();
  toast(left.length?`Loaded “${p.n}”. Left out, as you no longer hold ${left.length===1?'it':'them'}: ${list(left.map(x=>cap1(x)))}.`:`Loaded “${p.n}”.`);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="pre-"]');if(!el||!S.nation)return;const a=el.dataset.act,k=el.dataset.k;
  if(a==='pre-save')preSave(k);else if(a==='pre-load')preApply(k);else if(a==='pre-del')preRemove(k);else if(a==='pre-cancel'){PRE.confirm='';render();}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='pre-name')PRE.name=e.target.value;});
function preHTML(n){
  if(!S.uid||S.mode!=='world')return '';
  preLoad();
  const member=shopMember(),doc=PRE.doc||{},have=Object.keys(doc).length;
  if(member&&!PRE.doc)return `<h3 class="sub-h">Design presets</h3><p class="hint" id="pre-wait">${PRE.failAt?'Your saved presets could not be loaded just now. They are asked for again in a moment.':'Loading your saved presets…'}</p>`;
  if(!member&&!have)return `<h3 class="sub-h">Design presets</h3><p class="hint">Members of the Chancery Club save up to five whole looks here and switch between them with one click. <button type="button" class="linkish small" data-act="go" data-v="shop">About the Chancery Club</button></p>`;
  const slot=k=>{const p=doc[k],conf=PRE.confirm===String(k);
    return `<li class="pre-slot${p?'':' empty'}"><span class="pre-n">${p?esc(p.n):'Empty'}</span><span class="hint">${p?'Saved '+esc(fmtDate(p.t)):'Slot '+roman(k)}</span><span class="pre-b">
      ${p?`<button type="button" class="btn ghost sm" data-act="pre-load" data-k="${k}"${PRE.busy?' disabled':''}>Load</button>`:''}
      ${member?(conf?`<button type="button" class="btn sm" data-act="pre-save" data-k="${k}">Replace it</button><button type="button" class="linkish small" data-act="pre-cancel">Keep it</button>`:`<button type="button" class="btn ghost sm" data-act="pre-save" data-k="${k}"${PRE.busy?' disabled':''}>${p?'Save over':'Save here'}</button>`):''}
      ${p?`<button type="button" class="linkish small" data-act="pre-del" data-k="${k}"${PRE.busy?' disabled':''} aria-label="Remove ${esc(p.n)}">Remove</button>`:''}</span></li>`;};
  return `<h3 class="sub-h">Design presets</h3><p class="hint">${member?'Save your current look (epithet, banner, card, badge, arms, decrees and flag) to a slot. Loading one puts on only what you hold.':'Your Chancery Club membership has ended: your presets still load, and saving new ones waits until you rejoin.'}</p>
    ${member?`<div class="field pre-name"><label for="pre-name">Name for the next save</label><input class="input" id="pre-name" maxlength="40" value="${esc(PRE.name)}" placeholder="e.g. State occasions" autocomplete="off"></div>`:''}
    <ul class="pre-slots">${[1,2,3,4,5].map(slot).join('')}</ul>`;
}
/* finery earned outside the Shop, listed in its rows all the same (pushed by the parts that add it) */
const FINERY_MORE=[];
function shopFineryHTML(n){
  shopEnum();
  const c=cz(n),mine=czMine(),rows=[['bg','badge','Badge','Shown beside your nation’s name: on its page, the region board and in the Assembly.'],['cd','card','Card design','The look of your nation card. Your rank’s border stays.'],
    ['ins','inscription','Passport inscription','On the last page of your passport.'],['te','territory','Land','How your land looks on the world map to every player in the region.'],['tb','boundary','Border on the map','The line round your land on the world map, as every player in the region sees it.'],
    ['np','plate','Nameplate in chat','A plate behind your nation’s name in the region chat and your alliance’s, for every player there.'],['mo','dome','Landmark on the Moon','Under a glass dome beside your colony, on the Moon and on Mars, for every player in the region. It waits here until you have a colony.']];
  let body='';
  const anyHeld=Object.values(SHOP_IDS).flat().some(id=>mine.has(id));
  /* the Shop's pieces, and those earned elsewhere that have no other place to be worn (FINERY_MORE: Par Pari's crates) */
  const more=typeof FINERY_MORE!=='undefined'?FINERY_MORE.filter(id=>UNLOCKS[id]):[];
  for(const [k,kind,title,hint] of rows){const ids=[...new Set([...Object.values(SHOP_IDS).flat(),...more])].filter(id=>UNLOCKS[id].k===kind&&(UNLOCKS[id].src!=='ppclub'||mine.has(id)||pclOn(id)));if(!ids.length)continue;
    /* the founder's badge is always worn (cz): nothing to choose, so it says so */
    if(k==='bg'&&mine.has('bg-founder')){body+=`<h3 class="sub-h">${title}</h3><p class="cz-fixed">${FOUNDER_PILL}<span class="hint">Always shown beside your nation’s name, as a thank-you for founding Edictum: on its card, in the map’s hover card, in Messages, on the region board and in the Assembly.</span></p>`;continue;}
    const none=()=>k==='cd'?shopCardMini(n,''):k==='te'||k==='tb'?ctgLandSVG(n,{mini:1}):k==='np'?`<b>${esc(n.name)}</b>`:'<span class="cz-none">None</span>';
    body+=czPart(CZ_SEC_OF[kind],()=>`<h3 class="sub-h">${title}</h3><p class="hint">${hint}</p><div class="cz-grid cz-g-${k}">${czTile(k,'',c[k],true,false,none,k==='cd'?'Classic':'None')}${ids.map(id=>czTile(k,id,c[k],mine.has(id),false,()=>shopArt(id,n),UNLOCKS[id].n)).join('')}</div>`);}
  const pre=preHTML(n),seals=shopVip()&&S.mode==='world'?clubSealHTML(n,shopNow()):'';
  return `<section class="cz-sec" id="cz-sec-z"><h2 class="fs-l"><span class="fs-n">III</span>Finery</h2><p class="hint fs-hint">${anyHeld?'Finery from the Bureau of National Finery, yours to wear or not. Try on the rest: only you see it, and nothing is saved.':'Badges, card designs, a gilt edge for your land and more are in the Shop. Try any of them on here: only you see it, and nothing is saved. None of it adds prestige or power.'} <button type="button" class="linkish small" data-act="go" data-v="shop">Visit the Shop</button></p>${body}${seals}${pre}</section>`;
}
{const base=VIEWS_EXT.customise;VIEWS_EXT.customise=now=>{shopEnum(true);let h;try{h=base(now);}finally{shopEnum();}if(!S.nation||!/id="cz-sec-s"/.test(h))return h;
  return h+shopFineryHTML(S.nation);};}

/* ── trying finery on in Customise: the Shop's pieces appear among the locked ones, and a click shows one on the
   player's own nation, on this page only and saved nowhere, until it is taken off or the page is left ── */
const SHOP_FROM={signpack:'the Signature Set',talepack:'the Once Upon a Nation Pack',glasspack:'the Stained Glass Pack',banqpack:'the State Banquet Pack',floatpack:'the Floating World Pack',medpack:'the Medieval Pack',retropack:'the Retro Pack',sagapack:'the Saga Pack',winterpack:'the Winter Pack',founder:'the Founder’s Package',idpack:'the Nation Identity Card Pack',vip:'The Chancery Club’s collection',bfpack:'the Black Friday Pack',orpack:'the Old Republic Pack',sailpack:'the Age of Sail Pack',tulippack:'the Tulip Mania Pack',cbpack:'the Central Bank Pack',cartopack:'the Cartographer’s Pack',embpack:'Embassy Stationery',mayapack:'the Mayan Pack',afripack:'the African Kingdoms Pack',beastpack:'the Bestiary Pack',sparpack:'the Spartan Pack',valpack:'the Valentine’s Pack'};
czTile=(f=>function(k,id,cur,ok,isNew,inner,label,cls){
  if(CZ.bare||ok||!shopIs(id)||!CZ_KIND[k])return f.apply(this,arguments);if(typeof inner==='function')inner=inner();
  const on=!!(SHOP.tryOn&&SHOP.tryOn.id===id);
  return `<button type="button" data-ux-unlock="${esc(id)}" class="cz-tile locked cz-try${on?' on':''}${cls?' '+cls:''}" data-act="cz-try" data-k="${k}" data-id="${esc(id)}" aria-pressed="${on}"><span class="cz-tv" aria-hidden="true">${inner}</span><span class="cz-tn">${CZ_LOCK}${label?`<span>${esc(label)}</span>`:''}</span><span class="cz-how">${on?'Trying it on':'Try it on'} · from ${esc(SHOP_FROM[UNLOCKS[id].src]||'the Shop')}</span></button>`;
})(czTile);
/* the piece being tried on (or pointed at) shows on the player's own nation while Customise is open, and nowhere else */
cz=(f=>function(n){
  const v=f(n),t=CZ.hov||SHOP.tryOn;if(!t)return v;
  if(S.view!=='customise'){SHOP.tryOn=null;CZ.hov=null;return v;}
  return n===S.nation?czTryApply(v,t,n):v;
})(cz);
/* a finish or border line tried on from the Cartographer's Pack shows on the player's own world map, and only there:
   not on a poster, and gone once they leave the map (see the pack) */
cz=(f=>function(n){const v=f(n),t=CTG.try;if(!t||n!==S.nation||S.view!=='map'||PST.run)return v;return {...v,[t.k]:t.id};})(cz);
/* saving reads the look as cz() gives it: it takes the piece being tried on off first, so it is never saved */
czSave=(f=>function(fn){if(SHOP.tryOn){SHOP.tryOn=null;czVer++;}return f.apply(this,arguments);})(czSave);
preSave=(f=>function(k){if(SHOP.tryOn){SHOP.tryOn=null;czVer++;}return f.apply(this,arguments);})(preSave);
uxUnlockInfo=(f=>function(id){return shopIs(id)?{label:'See it in the Shop',view:'shop',target:'.shop-vh',setup:()=>{}}:f(id);})(uxUnlockInfo);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="cz-try"],[data-act="cz-try-off"]');if(!el)return;
  if(el.dataset.act==='cz-try-off')SHOP.tryOn=null;
  else{const id=el.dataset.id,k=el.dataset.k,u=czU(id);if(!u||!czLocked(id)||(k==='c'?u.k!=='charge':!CZ_KIND[k]||u.k!==CZ_KIND[k]))return;SHOP.tryOn=SHOP.tryOn&&SHOP.tryOn.id===id?null:{k,id};}
  CZ.hov=null;czVer++;render();
});

