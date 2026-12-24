/* ───────── the Shop statistics page: Admin portal › Shop statistics (its look 12 December 2026; a lazy page) ─────────
   The owner's picks from the page's visual ideas: 22 the figures as the Overview's cards (2026-12-11-overview-cards.js),
   each a way to the section it sums up; 23 a bar of the page's sections that stays at the top while the page scrolls,
   marking the one in view; 25 where the money comes from, one whole in four parts (functions/shop-stats.js,
   mixSummary); 28 the Club's health, every subscription in one split (clubHealth) and the members by the month they
   joined (clubCohorts); 34 grey shapes where the figures will be while they are counted, and a word of what will appear
   where a section has nothing yet. CSS prefix shl-. The page itself follows (shopView): the takings, the money mix, day
   by day, the products, the Club, who buys and when, the funnel, the founders' gift, the Club days, the packs given and
   the latest purchases.
   Only admins open the page, so it is not in the game's script (its look on 18 December 2026, the page on 19 December,
   to keep the start-up total under its ceiling, scripts/load-budget.json): the game fetches this file the first time
   the page is drawn (adminShopView, 0510-statistics.js, which starts the count meanwhile; lzMod('shopstats')). G is what
   the game lends this file (LZ_API.shopstats, 2026-12-12-shop-stats-look.js): the money helpers stay in the game. */
(window.EdictumLazy || (window.EdictumLazy = {})).shopstats = function (G) {
  'use strict';
  const { S, ADSH, esc, rel, cap1, stN, stPc, stBar, stCols, stDay, NAV_SVG, AO_GO, admShell, fdAdminHTML, shMoney, shTo, shTwo, shSumTwo, shAsPaid, shOther } = G;

  const SHL_SVG=p=>NAV_SVG(p,18);
  const SHL_IC={
    taken:SHL_SVG('<circle cx="9.5" cy="9.5" r="5.5"/><path d="M15.6 9.9a5.5 5.5 0 1 1-5.7 5.7"/><path d="M9.5 7.3v4.4M7.8 8.4h2.6a1 1 0 0 1 0 2H8.6"/>'),
    month:SHL_SVG('<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8 14h3"/>'),
    clubm:SHL_SVG('<path d="M4.5 17 3.5 8.5l4.8 3.6L12 6l3.7 6.1 4.8-3.6-1 8.5Z"/><path d="M5 20.5h14"/>'),
    back:SHL_SVG('<path d="M9 6.5 4.5 11 9 15.5"/><path d="M4.5 11H15a4.5 4.5 0 0 1 0 9h-3"/>'),
    kept:SHL_SVG('<path d="M5.5 8.5h13l-1 12h-11Z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>'),
    buyers:SHL_SVG('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5.2 5.5-5.2s4.9 1.9 5.5 5.2"/><circle cx="16.6" cy="9.4" r="2.5"/><path d="M15.8 14.3c2.5.1 4.2 1.8 4.8 4.6"/>'),
    members:SHL_SVG('<circle cx="12" cy="9" r="5"/><path d="m9.2 13.2-1.6 7.3L12 18l4.4 2.5-1.6-7.3"/>'),
    conv:SHL_SVG('<path d="M3.5 4.5h2.2l2.2 10.5h10.4l1.9-7.5H6.6"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>'),
    empty:SHL_SVG('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 14h4.5l1.5 2h4l1.5-2H20"/>'),
    ok:SHL_SVG('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    wait:SHL_SVG('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'),
    warn:SHL_SVG('<path d="M12 4 21 19.5H3Z"/><path d="M12 10v4.5M12 17.2v.1"/>'),
    pause:SHL_SVG('<path d="M9 6.5v11M15 6.5v11"/>'),
    ended:SHL_SVG('<path d="m7 7 10 10M17 7 7 17"/>')
  };
  const SHL_GO=AO_GO;

  /* a section's way in: its id on the page and its name in the bar (in the page's order) */
  const SHL_SECS=[['takings','Takings'],['mix','Money mix'],['days','Day by day'],['products','Products'],['club','The Club'],['perks','Club perks'],['timing','Buyers'],
    ['funnel','Shop to payment'],['fgift','Founders’ gift'],['fdays','Club days'],['given','Given'],['latest','Latest']];
  const shlId=k=>'adsh-'+k;

  /* ── 34: nothing yet, and the page while it is counted ── */
  const shlEmpty=(title,line,ic)=>`<div class="shl-empty"><span class="shl-empty-ic">${SHL_IC[ic||'empty']}</span><span><b>${title}</b>${line?`<span class="hint">${line}</span>`:''}</span></div>`;
  function shlSkeleton(){
    const card='<span class="shl-sk shl-sk-card"><i class="shl-sk-l w40"></i><i class="shl-sk-l big w70"></i><i class="shl-sk-l w90"></i></span>';
    const row=n=>`<span class="shl-sk shl-sk-row"><i class="shl-sk-l w${n}"></i></span>`;
    return `<div class="shl-skel" aria-hidden="true">
      <span class="shl-sk-nav">${'<i class="shl-sk-l chip"></i>'.repeat(6)}</span>
      <span class="shl-sk-g"><i class="shl-sk-l w20 head"></i>${card.repeat(4)}</span>
      <span class="shl-sk-g"><i class="shl-sk-l w20 head"></i>${card.repeat(4)}</span>
      <span class="shl-sk shl-sk-sec"><i class="shl-sk-l w30 head"></i><i class="shl-sk-l bar"></i>${row(80)}${row(60)}</span>
      <span class="shl-sk shl-sk-sec"><i class="shl-sk-l w30 head"></i><span class="shl-sk-cols">${Array.from({length:24},(_,i)=>`<i style="height:${18+((i*37)%70)}%"></i>`).join('')}</span></span>
    </div>`;
  }

  /* ── 22: the figures as cards, each a way to its section ── */
  function shlCards(d,two){
    const C=d.club,pc=(a,b)=>a!=null&&b?Math.min(100,Math.round(a/b*100)):null,n=stN;
    const has=k=>k==='timing'?!!(d.timing&&d.timing.buyers):k==='funnel'?!!d.funnel:true;
    const card=o=>{
      const to=has(o.to)?o.to:o.alt;
      return `<a href="#${shlId(to)}" class="akc shl-c shl-${o.tone}${o.hot?' hot':''}${o.calm?' calm':''}${o.cash?' shl-cash':''}" data-act="sh-jump" data-to="${to}">
        <span class="akc-top"><span class="akc-ic">${SHL_IC[o.k]}</span><span class="akc-k">${o.kick}</span><span class="akc-go" aria-hidden="true">${SHL_GO}</span></span>
        <b class="akc-v">${o.v}</b><span class="akc-l">${o.l}</span>
        <span class="akc-b">${o.bar!=null?`<span class="akc-bar" aria-hidden="true"><i style="width:${o.bar}%"></i></span>`:''}${o.sub?`<span class="akc-f">${o.sub}</span>`:''}</span>
        <span class="u-sr">. Goes to ${(SHL_SECS.find(x=>x[0]===to)||[0,'its section'])[1]}</span></a>`;
    };
    const conv=d.checkouts.opened30?pc(d.checkouts.paid30,d.checkouts.opened30):null;
    const money=[
      {k:'taken',kick:'Taken',tone:'money',cash:1,v:two(d.listKept),l:'taken at list price, refunds left out',to:'takings',sub:`${n(d.kept)} ${d.kept===1?'purchase':'purchases'} kept`},
      {k:'month',kick:'Last 30 days',tone:'money',cash:1,v:two(d.list30),l:'of it in the last 30 days',to:'days',bar:pc(d.list30,d.listKept),sub:`${n(d.sold30)} sold to ${n(d.buyers30)} ${d.buyers30===1?'player':'players'}`},
      {k:'clubm',kick:'The Club a month',tone:'club',cash:1,v:two(C.monthlyList),l:'a month from live subscriptions, at list price',to:'club',sub:`${n(C.members)} ${C.members===1?'member':'members'} now`},
      {k:'back',kick:'Given back',tone:'back',hot:d.refunded>0,calm:!d.refunded,v:n(d.refunded),l:`refunded or charged back${d.pendingRefunds?` (${n(d.pendingRefunds)} waiting for Paddle)`:''}`,to:'takings',
        sub:d.refunded?shSumTwo(d.refundedMoney,d.fx,'none'):'<span class="akc-ok">✓ None</span>'}];
    const sales=[
      {k:'kept',kick:'Purchases',tone:'buy',v:n(d.kept),l:`purchases kept, of ${n(d.sold)} paid`,to:'products',bar:pc(d.kept,d.sold),sub:`${n(d.sold7)} this week · ${n(d.sold1)} today`},
      {k:'buyers',kick:'Buyers',tone:'buy',v:n(d.buyers),l:'players who have paid',to:'timing',alt:'latest',sub:`${n(d.buyers30)} in the last 30 days`},
      {k:'members',kick:'Club members',tone:'club',v:n(C.members),l:'Chancery Club members now',to:'club',sub:C.canceling?`${n(C.canceling)} cancelling at the end of the month paid`:C.members?'none cancelling':''},
      {k:'conv',kick:'Checkouts',tone:'conv',v:conv==null?'–':conv+'%',l:`of ${n(d.checkouts.opened30)} checkouts opened in 30 days were paid`,to:'funnel',alt:'products',bar:conv,sub:`${n(d.checkouts.paid30)} paid`}];
    const row=(id,h,cards)=>`<section class="akc-g shl-g" aria-labelledby="shl-${id}"><h2 class="akc-gh" id="shl-${id}">${h}</h2>${cards.map(card).join('')}</section>`;
    return `<div class="adm-kpis akc-groups shl-cards">${row('money','Money',money)}${row('sales','Sales',sales)}</div>`;
  }

  /* ── 23: the sections, in a bar that stays at the top ── */
  /* drawn into the page by render, then marked once it is there (no render wrapper: the map pass keeps render's outermost, docs/game-source.md) */
  function shlNav(have){
    queueMicrotask(shlSpy);
    return `<nav class="shl-nav" aria-label="Sections of this page"><span class="shl-nav-in">${SHL_SECS.filter(([k])=>have.includes(k)).map(([k,l])=>`<a href="#${shlId(k)}" data-act="sh-jump" data-to="${k}">${l}</a>`).join('')}</span></nav>`;
  }
  let shlNow='',shlRaf=0,shlHold=0,shlWant='';
  function shlMark(k){
    const nav=document.querySelector('.shl-nav');if(!nav)return;shlNow=k;
    for(const a of nav.querySelectorAll('a')){const on=a.dataset.to===k;if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
      if(on&&performance.now()>=shlHold){const box=nav.querySelector('.shl-nav-in'),l=a.offsetLeft-box.offsetLeft,r=l+a.offsetWidth;if(l<box.scrollLeft||r>box.scrollLeft+box.clientWidth)box.scrollLeft=Math.max(0,l-24);}}
  }
  /* the section in view: the last one whose heading has passed under the bar (the first, above them all); at the foot of
     the page, the last section once it shows. A section chosen from a card or the bar stays marked while the page glides
     there (the bar is not moved meanwhile: in Chrome, scrolling it would stop the page's glide), and after, while it shows */
  function shlPick(){
    shlRaf=0;
    const nav=document.querySelector('.shl-nav');if(!nav||performance.now()<shlHold)return;
    const line=nav.getBoundingClientRect().bottom+48,links=[...nav.querySelectorAll('a')];let at='';
    for(const a of links){const sec=document.getElementById(shlId(a.dataset.to));if(!sec)continue;if(!at||sec.getBoundingClientRect().top<=line)at=a.dataset.to;else break;}
    const last=links.length&&document.getElementById(shlId(links[links.length-1].dataset.to));
    if(last&&window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2&&last.getBoundingClientRect().top<window.innerHeight)at=last.id.slice(5);
    if(shlWant){const w=document.getElementById(shlId(shlWant)),r=w&&w.getBoundingClientRect();if(r&&r.top<window.innerHeight*.6&&r.bottom>line)at=shlWant;else shlWant='';}
    if(at&&at!==shlNow)shlMark(at);
  }
  /* the glide is over once the page has been still for a moment */
  function shlRelease(){if(performance.now()<shlHold){setTimeout(shlRelease,120);return;}shlHold=0;shlPick();}
  function shlSpy(){
    const nav=document.querySelector('.shl-nav');if(!nav||S.view!=='admin-shop')return;
    if(shlNow&&!nav.querySelector('[aria-current]'))shlMark(shlNow);
    shlPick();
  }
  window.addEventListener('scroll',()=>{if(shlHold){shlHold=Math.max(shlHold,performance.now()+180);return;}if(!shlRaf&&document.querySelector('.shl-nav'))shlRaf=requestAnimationFrame(shlPick);},{passive:true});
  document.addEventListener('click',e=>{
    const a=e.target.closest&&e.target.closest('[data-act="sh-jump"]');if(!a)return;
    const sec=document.getElementById(shlId(a.dataset.to));if(!sec)return;
    e.preventDefault();
    const still=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    shlMark(a.dataset.to);shlWant=a.dataset.to;
    /* just under the bar (scrollIntoView would also keep the room the game leaves for its own top bar on phones, html scroll-padding-top) */
    const nav=document.querySelector('.shl-nav'),top=sec.getBoundingClientRect().top+window.scrollY-(nav?nav.offsetHeight:0)-14;
    window.scrollTo({top:Math.max(0,top),behavior:still?'auto':'smooth'});
   shlHold=performance.now()+(still?100:400);setTimeout(shlRelease,still?110:410);
    const h=sec.querySelector('h2');if(h){if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}
  });

  /* ── a whole in parts: one tall bar, each part's share printed where it fits, its name and figures in the list below ── */
  function shlSplit(parts,total,aria){
    const live=parts.filter(p=>p.v>0);
    const bar=live.map(p=>{const w=p.v/total*100,pc=Math.round(w);return `<span class="shl-seg ${p.cls}" style="flex-grow:${p.v}" tabindex="0" role="img" data-tip="${esc(p.tip)}" aria-label="${esc(p.tip)}">${w>=9?`<b>${pc<1?'<1':pc}%</b>`:''}</span>`;}).join('');
    return `<div class="shl-split" role="group" aria-label="${esc(aria)}">${bar}</div>`;
  }

  /* ── 25: where the money comes from ── */
  const SHL_MIX={founder:['Founder’s Package','the Founder’s Package, bought for themselves'],club:['The Chancery Club','monthly and yearly, renewals included'],packs:['Packs','every pack, in baskets too'],gifts:['Gifts','anything bought for another nation']};
  function shlMix(d,two){
    const M=d.mix||[],total=M.reduce((a,x)=>a+x.list,0);
    const body=!total?shlEmpty('Nothing to split yet','Once a purchase is kept, this shows how much of the money comes from the Founder’s Package, the Club, packs and gifts.'):(()=>{
      const pc=x=>{const p=x.list/total*100;return p>0&&p<1?'<1%':Math.round(p)+'%';};
      const parts=M.map((x,i)=>({v:x.list,cls:'shl-c'+(i+1),tip:`${SHL_MIX[x.k][0]}: ${shTwo(x.list,'EUR',d.fx)}, ${pc(x)} (${stN(x.n)} ${x.n===1?'purchase':'purchases'})`}));
      return `${shlSplit(parts,total,'Where the money comes from, at list price')}
        <ul class="shl-legend">${M.map((x,i)=>`<li class="${x.list?'':'none'}"><span class="shl-sw shl-c${i+1}" aria-hidden="true"></span><span class="shl-lg-n"><b>${SHL_MIX[x.k][0]}</b><span class="hint">${SHL_MIX[x.k][1]}</span></span>
          <span class="shl-lg-v">${two(x.list)}</span><span class="shl-lg-p">${x.list?pc(x):'–'}<span class="hint">${stN(x.n)} ${x.n===1?'purchase':'purchases'}</span></span></li>`).join('')}</ul>`;})();
    return `<section class="adst-sec" id="${shlId('mix')}"><h2 class="h2" tabindex="-1">Where the money comes from</h2><p class="hint">The purchases kept, at list price, in four parts that do not overlap: a gift is anything bought for another nation; the rest is what players bought for themselves.</p>${body}</section>`;
  }

  /* ── 28: the Club's health, and the members by the month they joined ── */
  const SHL_HEALTH=[['active','Active','paying, nothing booked','ok'],['canceling','Cancelling','paid until the end of the period','wait'],['past_due','Payment overdue','Paddle is trying again','warn'],
    ['paused','Paused','','pause'],['ended','Ended','no longer members','ended'],['other','Other','a status Paddle added since','pause']];
  function shlHealth(d){
    const H=d.clubHealth||{},all=SHL_HEALTH.reduce((a,[k])=>a+(H[k]||0),0);
    if(!all)return shlEmpty('No members yet','Each subscription shows here once Paddle reports it: active, cancelling, overdue or ended.');
    const pc=v=>Math.round(v/all*100)+'%';
    const parts=SHL_HEALTH.map(([k,l])=>({v:H[k]||0,cls:'shl-h-'+k,tip:`${l}: ${stN(H[k]||0)} of ${stN(all)} (${pc(H[k]||0)})`}));
    return `<h3 class="help-h3">Every subscription ever started</h3>${shlSplit(parts,all,'The Chancery Club’s subscriptions by state')}
      <ul class="shl-legend shl-hl">${SHL_HEALTH.filter(([k])=>H[k]||k==='active').map(([k,l,note,ic])=>`<li class="${H[k]?'':'none'}"><span class="shl-st shl-h-${k}" aria-hidden="true">${SHL_IC[ic]}</span><span class="shl-lg-n"><b>${l}</b>${note?`<span class="hint">${note}</span>`:''}</span>
        <span class="shl-lg-v">${stN(H[k]||0)}</span><span class="shl-lg-p">${pc(H[k]||0)}</span></li>`).join('')}</ul>`;
  }
  const shlMonth=m=>{try{return new Date(m+'-15T12:00:00Z').toLocaleDateString('en-GB',{month:'short',year:'numeric',timeZone:'UTC'});}catch(e){return m;}};
  const shlMonthLong=m=>{try{return new Date(m+'-15T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});}catch(e){return m;}};
  function shlCohorts(d){
    const C=d.cohorts||[];
    if(!C.length)return `<h3 class="help-h3">Members by the month they joined</h3>${shlEmpty('No member has paid for a month yet','Each month’s new members get a row here, showing how many still pay in their second, third and later months.','wait')}`;
    const cols=Math.max(...C.map(c=>c.of.length));
    const head=`<tr><th scope="col">Joined</th><th scope="col" class="num">Members</th>${Array.from({length:cols},(_,i)=>`<th scope="col" class="num">Month ${i+1}</th>`).join('')}</tr>`;
    const rows=C.slice().reverse().map(c=>`<tr><th scope="row">${esc(shlMonth(c.m))}</th><td class="num">${stN(c.n)}</td>${Array.from({length:cols},(_,i)=>{
      const of=c.of[i];if(!of)return '<td class="shl-cell na"><span class="u-sr">not yet</span></td>';
      const k=c.kept[i]||0,p=Math.round(k/of*100),tip=`Joined in ${shlMonthLong(c.m)}: ${stN(k)} of ${stN(of)} still paid in month ${i+1}`;
      return `<td class="shl-cell${p>=90?' hi':''}" style="--p:${p}" data-tip="${esc(tip)}" tabindex="0" aria-label="${esc(tip)}">${p}%</td>`;}).join('')}</tr>`).join('');
    return `<h3 class="help-h3">Members by the month they joined</h3>
      <div class="tbl-wrap"><table class="tbl shl-coh"><caption class="u-sr">Of each month’s new members, the share still paying in each later month</caption><thead>${head}</thead><tbody>${rows}</tbody></table></div>
      <p class="hint">Month 1 is the month a member joined, so it is always 100%. A later month counts once it has begun, with a day’s grace for a renewal Paddle is still taking; a paid year counts as twelve months. Gifted months and the Founder’s Package’s Club days are not subscriptions, so they are not here.</p>`;
  }

  /* where the peso figures come from */
  function shFxNote(fx){
    if(!(fx&&fx.rates&&fx.rates.MXN>0))return '<p class="hint" id="adsh-fx">The exchange rates could not be fetched, so prices show in euro and takings in the currency each buyer paid.</p>';
    let day=fx.date;try{day=new Date(fx.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});}catch(e){}
    return `<p class="hint" id="adsh-fx">Amounts show in euro and Mexican peso, converted at the European Central Bank’s reference rate of ${esc(day)}: <b>€1 = ${shMoney(Math.round(fx.rates.MXN*100),'MXN')}</b>${fx.stale?' (the bank could not be reached just now, so these are the last rates fetched)':''}. Takings paid in other currencies are converted the same way. Today’s rate is used for every sale, old ones too.</p>`;
  }
  /* the shop's funnel (functions/shop-stats.js, funnelSummary; shop idea 22): Shop, product, checkout, paid */
  function shFunnel(f){
    const top=Math.max(f.view,f.drawer,f.opened,1);
    const rows=[['Opened the Shop',f.view],['Opened a product',f.drawer],['Opened a checkout',f.opened],['Paid',f.paid]];
    const left=`${stN(f.left)} checkout${f.left===1?' was':'s were'} left unpaid${f.waiting?`, and ${stN(f.waiting)} opened in the last hour may still be paid`:''}.`;
    return `<section class="adst-sec" id="adsh-funnel"><h2 class="h2">From Shop to payment (${stN(f.span)} days)</h2>
      <p class="hint">A player counts once a day for each step they reached (three days of visits by one player count three); checkouts count each one opened. ${left} ${stN(f.spot)} ${f.spot===1?'time a player':'times players'} went from another nation’s page to a pack.</p>
      <div class="adst-rows">${rows.map(([l,v])=>stBar(esc(l),v,top)).join('')}</div>
      ${f.opened?`<p class="hint">${stPc(f.paid,f.opened)} of checkouts opened were paid; ${stN(f.payers)} of the ${stN(f.openers)} ${f.openers===1?'player':'players'} who opened one paid.</p>`:''}
      <div class="adst-grid">${stCols('Shop visits each day','Players who opened the Shop, by day (UTC).',f.days.map(x=>[stDay(x.d),x.view]),'players')}
        ${stCols('Checkouts each day','Checkouts opened, by day (UTC).',f.days.map(x=>[stDay(x.d),x.opened]),'checkouts')}</div>
      ${f.products.length?`<h3 class="help-h3">By product</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Product</th><th class="num">Opened</th><th class="num">From another nation</th><th class="num">Checkouts</th><th class="num">Paid</th><th class="num">Left unpaid</th><th class="num">Opened to paid</th></tr></thead><tbody>
        ${f.products.map(p=>`<tr><td>${esc(p.name)}</td><td class="num">${stN(p.drawer)}</td><td class="num">${stN(p.spot)}</td><td class="num">${stN(p.opened)}</td><td class="num">${stN(p.paid)}</td><td class="num">${stN(p.left)}</td><td class="num">${p.drawer?stPc(p.paid,p.drawer):'–'}</td></tr>`).join('')}</tbody></table></div>`:''}
      <p class="hint">Visits and products opened are counted from 4 December 2026. A basket’s checkout counts for each product in it. Paddle sends no reminder for a checkout the game opened, so an unpaid one is not followed up.</p></section>`;
  }
  /* which Club perks members use (functions/shop-stats.js, perkSummary; Club idea 17, 20 December 2026) */
  const SH_PERK={pick:'The monthly pick',seal:'Chose a seal',preset:'Design presets',bureau:'The Bureau of Statistics',chronicle:'The National Chronicle',poster:'A Club poster look',paper:'Club stationery',anthem:'More anthem drafts',board:'The Chancery board',adbox:'Boxed advertisements',desk:'More than five edicts waiting',queue:'More than five works queued (ended 24 December 2026)',case:'Chancery Cases',letters:'The letter desk (own labels, pins, templates)',layout:'Your layout (Overview order, compact)',preview:'Previewed the Club (any player)'};
  function shPerks(p){
    const top=Math.max(p.members,1),nm=k=>esc(SH_PERK[k]||k);
    return `<section class="adst-sec" id="adsh-perks"><h2 class="h2" tabindex="-1">Which perks members use</h2><p class="hint">Of the ${stN(p.members)} ${p.members===1?'member':'members'} now, how many used each perk in the last 30 days, and on how many member-days (each perk counts once a day per player). Counted from 21 December 2026; the preview counts any player.</p>
      ${p.rows.some(r=>r.ever)?`<div class="adst-rows">${p.rows.filter(r=>r.k!=='preview').map(r=>stBar(nm(r.k),r.members,top,` of ${stN(p.members)} · ${stN(r.days)} ${r.days===1?'day':'days'}`)).join('')}</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Perk</th><th class="num">Members, 30 days</th><th class="num">Days used, 30 days</th><th class="num">Players ever</th></tr></thead><tbody>${p.rows.map(r=>`<tr><td>${nm(r.k)}</td><td class="num">${stN(r.members)}</td><td class="num">${stN(r.days)}</td><td class="num">${stN(r.ever)}</td></tr>`).join('')}</tbody></table></div>`
      :shlEmpty('No perk used yet','Each perk a member uses is counted here, once a day, from the day the count began.','wait')}</section>`;
  }
  /* the founders' thank-you gift (November 2026): which pack each founder chose (functions/shop-stats.js, founderGiftSummary) */
  function shFgift(g,nm){
    let end='';try{end=new Date(g.until-1).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});}catch(e){}
    const pk=k=>(g.packs.find(p=>p.k===k)||{}).name||k||'–';
    const hint=`Every holder of the Founder’s Package may choose one of these packs, free, ${g.open?'until':'until the end of'} ${esc(end)} (UTC). ${stN(g.chosen)} ${g.chosen===1?'has':'have'} chosen; ${stN(g.waiting)} of the ${stN(g.founders)} ${g.founders===1?'founder':'founders'} there are now ${g.open?(g.waiting===1?'has':'have')+' not chosen yet':'did not choose'}.`;
    return `<section class="adst-sec" id="adsh-fgift"><h2 class="h2">Founders’ thank-you gift</h2><p class="hint">${hint}</p>
      <div class="adm-kpis">${g.packs.map(p=>`<div class="adm-kpi"><b>${stN(p.n)}</b><span>chose the ${esc(p.name)}</span></div>`).join('')}<div class="adm-kpi"><b>${stN(g.waiting)}</b><span>${g.waiting===1?'founder':'founders'} ${g.open?'still to choose':'who did not choose'}</span></div></div>
      ${g.chosen?`<div class="adst-rows">${g.packs.map(p=>stBar(esc(p.name),p.n,g.chosen)).join('')}</div>
      <h3 class="help-h3">Who chose what</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Nation</th><th class="num">Founder no.</th><th>Pack</th><th>Player</th></tr></thead><tbody>
        ${g.recent.map(r=>`<tr><td>${r.at?esc(rel(r.at)):'–'}</td><td>${nm(r.uid)}${r.founder?'':' <span class="hint">no longer a founder (refunded)</span>'}</td><td class="num">${r.fno?stN(r.fno):'–'}</td><td>${esc(pk(r.p))}</td><td><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect player</button></td></tr>`).join('')}</tbody></table></div>
      ${g.chosen>g.recent.length?`<p class="hint">The latest ${stN(g.recent.length)} choices.</p>`:''}`:shlEmpty('No founder has chosen yet.','Each founder’s choice is listed here, newest first, with the pack and the founder’s number.','wait')}</section>`;
  }
  /* the Christmas present of 2026: which pack each nation chose (functions/shop-stats.js, xmasGiftSummary) */
  function shXgift(g,nm){
    const pk=k=>(g.packs.find(p=>p.k===k)||{}).name||k||'–';
    return `<section class="adst-sec" id="adsh-xgift"><h2 class="h2">Christmas present</h2><p class="hint">Every nation may choose one pack, free, from its own 25 December until the end of 7 January. ${stN(g.chosen)} ${g.chosen===1?'has':'have'} chosen, ${stN(g.guests)} of them ${g.guests===1?'a guest':'guests'}; none of these packs is in the sales above. New to the Shop: nations that owned none of its packs before.</p>
      ${g.chosen?`<div class="adst-rows">${g.packs.map(p=>stBar(esc(p.name),p.n,g.chosen)).join('')}</div>
      <h3 class="help-h3">Who chose what</h3><div class="tbl-wrap"><table class="tbl" id="adsh-xgift-who"><thead><tr><th>Pack</th><th class="num">Chosen</th><th class="num">New to the Shop</th><th class="num">Owned something</th><th class="num">Club members</th><th class="num">Guests</th></tr></thead><tbody>
        ${g.packs.map(p=>`<tr><td>${esc(p.name)}</td><td class="num">${stN(p.n)}</td><td class="num">${stN(p.fresh)}</td><td class="num">${stN(p.n-p.fresh)}</td><td class="num">${stN(p.club)}</td><td class="num">${stN(p.guests)}</td></tr>`).join('')}</tbody></table></div>
      <h3 class="help-h3">The latest choices</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Nation</th><th>Pack</th><th>Player</th></tr></thead><tbody>
        ${g.recent.map(r=>`<tr><td>${r.at?esc(rel(r.at)):'–'}</td><td>${nm(r.uid)}</td><td>${esc(pk(r.p))}</td><td><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect player</button></td></tr>`).join('')}</tbody></table></div>`
      :shlEmpty('No present chosen yet.','Each nation’s choice is counted here, by pack.','wait')}</section>`;
  }
  /* the packs admins gave for free (functions/shop-stats.js, grantSummary): never counted as sales */
  function shGiven(g,nm){
    const pk=k=>(g.packs.find(p=>p.k===k)||{}).name||k||'–';
    return `<section class="adst-sec" id="adsh-given"><h2 class="h2">Packs given by admins</h2><p class="hint">Packs given for free from a player’s page in Players (Shop packs). ${stN(g.total)} ${g.total===1?'pack':'packs'} to ${stN(g.players)} ${g.players===1?'player':'players'}; none of them is in the sales above.</p>
      ${g.total?`<div class="adm-kpis">${g.packs.map(p=>`<div class="adm-kpi"><b>${stN(p.n)}</b><span>${esc(p.name)}</span></div>`).join('')}</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Nation</th><th>Pack</th><th>Given by</th><th>Reason</th><th>Player</th></tr></thead><tbody>
        ${g.recent.map(r=>`<tr><td>${r.at?esc(rel(r.at)):'–'}</td><td>${nm(r.uid)}</td><td>${esc(pk(r.p))}</td><td>${r.by===S.uid?'you':`<code>${esc(r.by.slice(0,8))}</code>`}</td><td>${esc(r.why)}</td><td><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect player</button></td></tr>`).join('')}</tbody></table></div>
      ${g.total>g.recent.length?`<p class="hint">The latest ${stN(g.recent.length)}.</p>`:''}`:shlEmpty('No admin has given a pack yet.','A pack given from a player’s page in Players (Shop packs) is listed here, with who gave it and why.')}</section>`;
  }
  /* the page: the game starts the count (adminShopView, 0510-statistics.js) and draws the page with this once it has come */
  function shopView(){
    const d=ADSH.d;
    /* a section of the page: its id (adsh-…) is where its card and the bar of sections take you */
    const sec=(id,t,hint,b)=>`<section class="adst-sec" id="adsh-${id}"><h2 class="h2" tabindex="-1">${t}</h2>${hint?`<p class="hint">${hint}</p>`:''}${b}</section>`;
    const nm=u=>u?(d.names[u]?esc(d.names[u]):`<code>${esc(u.slice(0,8))}…</code>`):'–';
    let body='';
    if(d){
      const C=d.club,days=d.days,cur=d.currency,fx=d.fx,subsAll=Object.values(C.status).reduce((a,b)=>a+b,0);
      const two=(v,c)=>shTwo(v,c||cur,fx,true),mx=v=>{const x=shTo(Math.round(v*100),'EUR','MXN',fx);return x==null?'':shMoney(x,'MXN');};
      const have=['takings','mix','days','products','club'].concat(d.perks?['perks']:[],d.timing&&d.timing.buyers?['timing']:[],d.funnel?['funnel']:[],d.fgift?['fgift']:[],typeof fdAdminHTML==='function'?['fdays']:[],d.given?['given']:[],['latest']);
      body=`${d.on||d.sold?'':'<p class="err" role="status">The shop is not set up in this project (no authConfig/paddle), so there is nothing to count.</p>'}
      ${shlNav(have)}
      ${shlCards(d,two)}
      ${shFxNote(fx)}
      ${sec('takings','Takings','What buyers paid, before Paddle’s fee and the sales tax it pays. Paddle charges each buyer in their own currency (it localises the price by country); the totals add those up in euro and in peso, and “as paid” lists them by currency.',d.sold?`<div class="adst-rows">
        <div class="adst-row adsh-row"><span class="adst-l">Kept</span><span class="adst-v">${shSumTwo(d.money,fx)} ${shAsPaid(d.money)}</span></div>
        <div class="adst-row adsh-row"><span class="adst-l">Given back</span><span class="adst-v">${shSumTwo(d.refundedMoney,fx,'none')} ${shAsPaid(d.refundedMoney)}</span></div></div>
        <p class="hint">${stN(d.sold1)} sold in the last 24 hours, ${stN(d.sold7)} this week, ${stN(d.sold30)} in 30 days to ${stN(d.buyers30)} ${d.buyers30===1?'player':'players'}. ${stN(d.gifts)} ${d.gifts===1?'was a gift':'were gifts'}; ${stN(d.chargebacks)} ${d.chargebacks===1?'chargeback':'chargebacks'}.</p>`
        :shlEmpty('No sales yet','The first payment Paddle reports shows here, in euro and in peso, with anything given back.'))}
      ${shlMix(d,two)}
      ${sec('days','Day by day','',days.some(x=>x.n)?`<div class="adst-grid">
        ${stCols('Purchases each day','Every payment of the last 60 days, renewals and refunded ones included, by the day it was paid (UTC).',days.map(x=>[stDay(x.d),x.n]),'purchases')}
        ${stCols('Taken each day at list price',`Euros at catalogue price, refunded payments left out${mx(1)?'; hover over a day for it in pesos':''}.`,days.map(x=>[stDay(x.d),x.list/100]),'euros',mx(1)?{h:'Pesos',f:mx}:null)}</div>`
        :shlEmpty('No purchases in the last 60 days','Each day’s purchases and takings are drawn here once there are some.','month'))}
      ${sec('products','By product','',`<div class="tbl-wrap"><table class="tbl adsh-tbl"><thead><tr><th>Product</th><th class="num">List price</th><th class="num">Paid</th><th class="num">Kept</th><th class="num">Refunded</th><th class="num">Gifts</th><th class="num">At list price</th><th>Takings</th><th class="num">Checkouts, 30 days</th><th class="num">Sold, 30 days</th></tr></thead><tbody>
        ${d.products.map(p=>`<tr><td>${esc(p.name)}</td><td class="num">${two(p.amount)}</td><td class="num">${stN(p.sold)}</td><td class="num">${stN(p.kept)}</td><td class="num">${stN(p.refunded)}</td><td class="num">${stN(p.gifts)}</td><td class="num">${p.list?two(p.list):'–'}</td><td>${shSumTwo(p.money,fx,'–',true)}${shAsPaid(p.money)}</td><td class="num">${stN(p.opened30)}</td><td class="num">${stN(p.paid30)}</td></tr>`).join('')}</tbody></table></div>
        <p class="hint">A Club subscription counts once per paid month or year: renewals are purchases too.</p>`)}
      ${sec('club','The Chancery Club',`${stN(C.members)} ${C.members===1?'member':'members'} with a live subscription; ${stN(C.canceling)} of them cancelled, ending with the paid period.`,`${shlHealth(d)}${shlCohorts(d)}`)}
      ${d.perks?shPerks(d.perks):''}
      ${d.timing&&d.timing.buyers?sec('timing','Who buys, and when',`${stN(d.timing.buyers)} buyers. They first paid after ${stN(Math.round(d.timing.medianDays))} days of play, the median, having decided ${stN(d.timing.medianDecided)} edicts by now (the median). ${subsAll?`Club churn: ${stPc(C.status.canceled||0,subsAll)} of subscriptions ever started have ended.`:''}`,`<div class="adst-grid"><div class="adst-fig"><h3>Time to first purchase</h3><div class="adst-rows">${Object.entries(d.timing.bands).map(([k,v])=>stBar(esc(cap1(k)),v,d.timing.buyers)).join('')}</div></div>
        <div class="adst-fig"><h3>First thing bought</h3><div class="adst-rows">${Object.entries(d.timing.firstProduct).sort((a,b)=>b[1]-a[1]).map(([k,v])=>stBar(esc((d.products.find(p=>p.k===k)||{}).name||k||'–'),v,d.timing.buyers)).join('')}</div></div></div>
        <h3 class="help-h3">Checkout to payment, by product (30 days)</h3><div class="adst-rows">${d.products.filter(p=>p.opened30).map(p=>stBar(esc(p.name),p.paid30,p.opened30,` paid of ${stN(p.opened30)} checkouts`)).join('')||'<p class="hint">No checkouts opened in the last 30 days.</p>'}</div>`):''}
      ${d.funnel?shFunnel(d.funnel):''}
      ${d.fgift?shFgift(d.fgift,nm):''}
      ${typeof fdAdminHTML==='function'?fdAdminHTML(nm):''}
      ${d.xgift?shXgift(d.xgift,nm):''}
      ${d.given?shGiven(d.given,nm):''}
      ${sec('latest','Latest purchases','The 30 most recent payments.',d.recent.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Product</th><th>Nation</th><th>Paid</th><th>State</th><th>Player</th></tr></thead><tbody>
        ${d.recent.map(r=>`<tr><td>${r.paid?esc(rel(r.paid)):'–'}</td><td>${esc(Array.isArray(r.products)?'Basket: '+r.products.map(k=>(d.products.find(p=>p.k===k)||{}).name||k).join(' + '):(d.products.find(p=>p.k===r.product)||{}).name||r.product||'Unknown price')}${r.renewal?' <span class="hint">renewal</span>':''}</td><td>${nm(r.uid)}${r.gift?` <span class="hint">gift from ${nm(r.payer)}</span>`:''}</td><td>${r.cur?shMoney(r.total,r.cur)+shOther(r.total,r.cur,fx):'–'}</td><td>${r.refund==='refunded'?'Refunded':r.refund==='pending'?'Refund waiting':r.refund==='rejected'?'Refund refused':'Kept'}</td><td>${r.uid?`<button class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect player</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:shlEmpty('No purchases yet','Each payment Paddle reports is listed here as it comes in, with its nation and what became of it.'))}`;
    }
    /* the first count: grey shapes where the figures will be (idea 34) */
    else if(!ADSH.err)body=shlSkeleton();
    return admShell('admin-shop',`<p class="eyebrow">Admin portal</p><h1 class="display">Shop statistics</h1>
      <p class="lede">What the Bureau of National Finery has sold${d&&d.env?` (Paddle ${esc(d.env)})`:''}: counted from the payments, refunds and subscriptions Paddle reported.${d?` Counted ${esc(rel(d.at))}.`:''} <button type="button" class="linkish" data-act="sh-refresh"${ADSH.busy?' disabled':''}>${ADSH.busy?'Counting…':'Count again'}</button></p>
      ${ADSH.busy?'<p class="hint" role="status">Counting the shop’s records…</p>':''}${ADSH.err?`<p class="err" role="alert">${esc(ADSH.err)} <button type="button" class="linkish" data-act="sh-refresh">Try again</button></p>`:''}${body}`);
  }

  return { view: shopView, empty: shlEmpty, skeleton: shlSkeleton, cards: shlCards, nav: shlNav, mix: shlMix, health: shlHealth, cohorts: shlCohorts };
};
