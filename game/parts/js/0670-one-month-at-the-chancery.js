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
  if(t.id==='fdl-go'){fdLetterClose();SHOP.f='club';go('shop');return;}
  fdLetterClose();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('fdl'))fdLetterClose();});
setInterval(()=>{try{
  if(FDL.later||!fdLetterDue()||document.getElementById('fdl')||document.getElementById('fgf')||document.getElementById('m50')||document.getElementById('m100')||document.getElementById('m200')
    ||SHOP.open||SHOP.wait||navigator.webdriver&&!window.EDICTUM_FD||document.hidden||tabPassive||regBlocked()||S.moving||S.db&&!RCTRL.ready)return;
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
  const q=d.bq||{},L=q.lengths||[],held=costText(q.avgHeld||{}),total=(q.base&&q.base.nations||0)+(q.club&&q.club.nations||0);
  return `<div class="adst-grid">
    <div class="adst-fig"><h3>Who uses it</h3><p class="hint">${stN(q.using||0)} ${q.using===1?'nation has':'nations have'} works waiting now, ${stN(q.waiting||0)} works in all (${q.avg||0} each on average); ${stN(q.nations||0)} have used the queue at some time. ${stN(q.full||0)} ${q.full===1?'queue is':'queues are'} full.</p>
      <div class="adst-rows">${L.map((v,i)=>i?stBar(i===8?'8 waiting':i+' waiting',v,Math.max(1,q.using||0)):'').join('')}</div></div>
    <div class="adst-fig"><h3>Standard and Chancery Club</h3><p class="hint">By the room each nation had when it last ordered: five for everyone, eight for members.</p>
      <div class="adst-rows">${stBar('Five works (standard)',q.base?q.base.nations:0,Math.max(1,total),q.base?stN(q.base.waiting)+' waiting':'')}${stBar('Eight works (Club)',q.club?q.club.nations:0,Math.max(1,total),q.club?stN(q.club.waiting)+' waiting':'')}</div>
      <p class="hint" style="margin-top:12px">Works ordered through the queue: ${stN(q.added||0)} · done ${stN(q.done||0)} · taken out by players ${stN(q.cancelled||0)} · stopped by events ${stN(q.invalid||0)} · the longest queue held ${stN(q.peak||0)}.</p>
      <p class="hint">Materials held for waiting works: ${held?esc(held)+' per nation using it, on average':'none'}.</p></div>
    ${(q.stuck||[]).length?`<div class="adst-fig"><h3>Queues to look at</h3><p class="hint">Works timed oddly: waiting to start more than 30 days on, longer than 8 days, or backwards.</p><ul class="adst-list">${q.stuck.map(([id,name,k])=>`<li>${esc(name||id)} <span class="hint">${stN(k)} ${k===1?'work':'works'}</span> <button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(id)}">Inspect</button></li>`).join('')}</ul></div>`:''}</div>`;
}
/* the admin portal's player page: the nation's construction queue */
function adminQueue(n){
  const Q=n.queue||[],b=n.bq||{};if(!Q.length&&!b.a)return '';
  const what=x=>x.w==='w'?`Walls, level ${x.l}`:x.w==='u'?`${esc((BUILDINGS[x.k]||{n:x.k}).n)}: ${CX_UG[x.u-1]?CX_UG[x.u-1].c:'?'} upgrade`:esc((BUILDINGS[x.k]||{n:x.k}).n);
  const held=Q.filter(x=>x.wait).reduce((a,x)=>bqCostAdd(a,x.p),{});
  return `<p class="hint">Construction queue: ${stN(Q.filter(x=>x.wait).length)} waiting${b.k===8?' (Club room, eight)':''}, ${stN(Q.filter(x=>!x.wait).length)} under way · holding ${esc(costText(held))||'nothing'} · ordered ${stN(b.a||0)}, done ${stN(b.d||0)}, taken out ${stN(b.c||0)}, stopped by events ${stN(b.i||0)}${b.st?` · <b>${stN(b.st)} timed oddly</b>`:''}</p>
    ${Q.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>City</th><th>Work</th><th>State</th><th>Starts</th><th>Ends</th><th>Paid</th></tr></thead><tbody>${Q.map(x=>`<tr><td>${esc(x.c)}</td><td>${what(x)}</td><td>${x.wait?'Waiting':'Under way'}</td><td>${esc(adminTime(x.s))}</td><td>${esc(adminTime(x.d))}</td><td>${esc(costText(x.p||{}))||'–'}</td></tr>`).join('')}</tbody></table></div>`:''}`;
}

/* ── How to Play: the construction queue ── */
HELP_EXT.push({k:'construction-queue',t:'The construction queue',body:()=>`<p>Every city has three crews, each on one work at a time: its <b>builders</b> put up new buildings, its <b>upgrade crew</b> fits a building’s coloured upgrades (or retools it) and its <b>masons</b> raise the walls. When a crew is busy, whatever you order for it joins the nation’s <b>construction queue</b>, the Chancery’s construction ledger, and starts on its own the moment the crew is free, even while you are away.</p>
  <p>Up to <b>${BQ_BASE}</b> works can wait at once, for every player; members of the Chancery Club may schedule up to <b>${BQ_CLUB}</b>. Works under way do not count, and new buildings, upgrades and wall levels share the same room. The Club changes nothing else: the same crews, build times, prices and levels for everyone. If a membership ends with more than five works waiting, they all go ahead; new ones can be added once fewer than five wait.</p>
  <p>A work is <b>paid for when you order it</b>: its materials are reserved, and the queue shows what it holds. Starting it costs nothing more. Take a waiting work out and every bit of it comes back (stopping one already under way still saves half, as before). Upgrades of one building go in order, grey to gold, and can be queued before the building is even finished: they wait for it. Taking out a work that others wait on asks first and takes those out too.</p>
  <p>Each work is timed when you order it, with the build speed your nation has then. You can change the order of the works waiting for the same crew with the arrows, or by dragging them, on the Cities page. If a work can no longer go ahead (its city is lost or occupied, its building torn down), it comes out of the queue with all its materials back, and the bell says so. The bell also tells you when the last waiting work is done.</p>
  <p class="hint">The construction queue was suggested by Loose Rock in the player survey.</p>`});
function shopVipSec(n,t){
  const v=shopVip(),member=shopMember(),cfg=SHOP.cfg,on=!!(cfg&&cfg.on),st=v&&v.status;
  /* monthly or, when they are on sale, every three months or yearly (two months free): 2026-12-20-club-round-four.js */
  const pk=cr4Plan(),PL=CR4_PLAN[pk],yr=pk==='year',cp=PL.p,cper=' '+PL.per,paused=!member&&st==='paused',fdp=!!(v&&v.plan==='founder'),gift=!!(v&&(v.plan==='gift'||fdp)),comp=!!(v&&v.plan==='comp');
  const planSeg=(!member||fdp)&&!paused?cr4PlanSeg():'';
  let state='';
  if(member){
    state=`<p class="shop-owned"><span class="chip ok">Member</span> ${comp?'Granted by the Edictum team until':fdp?'One Month at the Chancery, with your Founder’s Package, until':'Paid until'} ${esc(shopDate(v.until))}.${comp?' It does not renew.':fdp?' It does not renew, and nothing is charged.':gift?` A gift${shopGiftFrom('giftvip')?' from '+esc(shopGiftFrom('giftvip')):''}: it does not renew, and you can join yourself once it ends.`:v.pauseAt?` It pauses then${v.resumeAt?' until '+esc(shopDate(v.resumeAt)):''}, with nothing charged meanwhile.`:v.cancelAt?` Your membership ends then: you cancelled it.`:v.renews?` Renews on ${esc(shopDate(v.renews))} at ${esc(shopPay(v.plan==='year'?'vipyear':'vip'))}${v.plan==='year'?' a year':''}.`:''}${st==='past_due'?' <b>Your last payment did not go through.</b> Update the payment method to carry on.':''}${SHOP.cached?' <span class="hint">(as this device last saw it)</span>':''}</p>
      ${fdp?`<div class="row shop-row">${shopCta(cp,'Stay a member · '+shopPay(cp)+cper)}</div><p class="hint">Join while your days run and the days you have left are added to your first paid month, so no day is paid for twice.</p>`:''}
      <div class="row shop-row">${gift?'':`<button type="button" class="btn ghost" data-act="shop-portal"${!on||S.mode!=='world'?' disabled':''}>Manage subscription</button>`}${v.cancelAt&&on?`<button type="button" class="btn ghost" data-act="shop-resume"${SHOP.busy?' disabled':''}>Keep my membership</button>`:''}</div>${cr4PauseHTML(v,on)}${typeof fdOf==='function'&&fdOf()&&fdOf().bank?`<p class="hint">${esc(fdLine(fdOf(),t))}</p>${fdUseHTML(fdOf())}`:''}`;
  }else if(paused)state=cr4PausedHTML(v,on);
  else if(v){
    state=`<p class="shop-owned"><span class="chip">Ended</span> Your membership ended on ${esc(shopDate(v.until))}. Your monthly picks are yours to keep, saved presets still load, your Chronicle stays, read-only, and seals you earned with the months are kept.${st==='past_due'?' Your last payment did not go through: update the payment method to rejoin without a gap.':''}</p>
      <div class="row shop-row">${st==='past_due'?`<button type="button" class="btn" data-act="shop-portal"${!on?' disabled':''}>Update payment method</button>`:shopCta(cp,'Join again · '+shopPay(cp)+cper)}</div>${st==='past_due'?'':cr4TrustHTML(cp)}`;
  }else state=`<div class="row shop-row">${shopCta(cp,'Join the Chancery Club · '+shopPay(cp)+cper)}</div>${cr4TrustHTML(cp)}`;
  /* the collection as it stands, its newest pieces first; the months a choice can still be made for */
  const picks=SHOP.doc&&SHOP.doc.picks||{},held=new Set(Object.values(picks)),open=v?clubPerOpen(v,picks,t):[],cur=member&&v&&Array.isArray(v.per)?v.per.find(p=>p.s<=t&&t<p.e):null,used=cur&&picks[cur.s];
  const avail=clubOpenIds(t),left=avail.filter(id=>!held.has(id)),drops=clubDrops(),last=drops.filter(d=>d.from<=t).pop(),next=drops.find(d=>d.from>t);
  const sameMonth=(a,b)=>{const x=new Date(a),y=new Date(b);return x.getUTCFullYear()===y.getUTCFullYear()&&x.getUTCMonth()===y.getUTCMonth();};
  const fresh=new Set(last&&sameMonth(last.from,t)?last.ids:[]),canPick=open.length>0&&on&&S.mode==='world';
  const kindL={title:'Epithet',accent:'Accent colour',stamp:'Decision stamp',pattern:'Banner pattern',frame:'Flag frame',pin:'Capital marker'};
  const pickHTML=[...avail.filter(id=>fresh.has(id)),...avail.filter(id=>!fresh.has(id))].map(id=>{const h=held.has(id),u=UNLOCKS[id];
    return `<li class="shop-pk${h?' held':''}"><span class="shop-pk-v" aria-hidden="true">${shopArt(id,n)}</span><span class="shop-pk-n">${esc(cap1(u.n))}<span class="hint">${esc(kindL[u.k]||'')}${fresh.has(id)?' · <b class="shop-new">New this month</b>':''}</span></span>${h?'<span class="chip ok">Yours</span>':canPick?`<button type="button" class="btn ghost sm" data-act="shop-pick" data-id="${id}"${SHOP.busy?' disabled':''}>Choose</button>`:''}</li>`;}).join('');
  const closes=p=>esc(shopDate(p.e+clubGrace()-1)),nextTxt=next?` Two new pieces join on ${esc(shopDate(next.from))}.`:'';
  let pickNote;
  if(open.length&&!left.length)pickNote='You hold every piece in the collection so far. '+(next&&next.from<open[0].e+clubGrace()?`Two new pieces join on ${esc(shopDate(next.from))}, and your choice waits for them.`:`Your choice stays open until ${closes(open[0])}.`);
  else if(open.length>1)pickNote=`You have ${open.length} choices to make, one for each paid month not yet chosen for. Each stays open until five weeks after its month ends; the first closes on ${closes(open[0])}.`+nextTxt;
  else if(open.length)pickNote=(cur&&open[0].s===cur.s?'Choose one for this month. It stays yours, membership or not.':`Choose one for your month that began on ${esc(shopDate(open[0].s))}: the choice stays open until ${closes(open[0])}.`)+nextTxt;
  else if(member)pickNote=(used?`This month’s choice: ${esc(cap1(UNLOCKS[used]?UNLOCKS[used].n:used))}. The next comes with your next paid month${v.renews?' ('+esc(shopDate(v.renews))+')':''}.`:'Your choice for this month opens once the payment is confirmed.')+nextTxt;
  else pickNote=(v?'Your picks are yours to keep. Rejoin to choose again.':'Members choose one each paid month and keep it for good.')+nextTxt;
  return `<section class="shop-item shop-vip" aria-labelledby="shop-v-h">
    <div class="shop-head"><div><p class="eyebrow">Recurring · billed ${PL.billed} until you cancel</p><h2 class="h2" id="shop-v-h">The Chancery Club</h2></div><p class="shop-price" id="shop-vip-price">${esc(shopPrice(cp))}<span>${PL.per}</span>${shopLocalTag(cp,PL.per)}</p></div>
    <p>A little convenience for those who govern often, and a collection that grows every month. Edicts arrive at the same pace for everyone; members simply have room for more of them.</p>
    ${cr4LeadHTML()}
    ${planSeg}${state}${cr4PreviewHTML(n,t)}${shopGiftHTML('giftvip')}
    <details class="shop-more"><summary>More about each</summary><ul class="shop-list">
      <li><b>Ten waiting edicts instead of five.</b> The same pace of arrival: your desk just holds more while you are away.</li>
      <li><b>The Extended Construction Ledger:</b> schedule up to eight building and upgrade tasks instead of five. The same crews, build times and prices as everyone: members can simply plan further ahead.</li>
      <li><b>One cosmetic each paid month</b> from the Club’s collection, yours to keep for good. Two new pieces join the collection at the start of every month. A month’s choice stays open until five weeks after the month ends.</li>
      <li><b>A Chancery seal beside your nation’s name</b> in chat, on the board, in the Assembly and on your treaties, unless you choose to hide it: wax while you are a member, then brass at three months, silver at six, gold at twelve and the Grand seal at two years, kept for good.</li>
      <li><b>Five design presets</b> in Customise: save whole looks and switch between them. Presets only hold cosmetics you own.</li>
      <li><b>The Bureau of Statistics:</b> a dashboard of your own, charts over a year, records and streaks, a weekly report card, where you stand in the region, projections and an export of every figure. Its three honours bring the epithet “the Well-Informed”.</li>
      <li><b>The Expanded National Chronicle:</b> twelve months of your decisions and a daily snapshot of your nation, private to you, to read, export or print.</li>
      <li><b>Chancery Cases:</b> a members’ story each month in four chapters, one a week, each decided by you. Your decisions change the story, not your nation. Decide a month in full to keep its epithet.</li>
      <li><b>Your letter desk:</b> up to eight labels of your own beside the five everyone has, letters pinned in a conversation, and twelve templates for the letters you write often. What you make stays yours to use after a membership ends.</li>
      <li><b>Your layout:</b> the Overview of your nation in your own order, with the sections you never read hidden, and a compact layout that fits more on the screen. In Settings › Display.</li>
      <li><b>Club stationery for your letters:</b> Chancery crest paper and a gold seal; your letters open with the seal breaking.</li>
      <li><b>Three Club looks for the poster of your nation</b> (World map › Poster): Chancery, in claret and gold leaf with your Chancery seal; Engraved, like a banknote; and Watercolour. And a print size: a picture six times the sheet, at 300 dots to the inch, about 30 × 41 cm for a portrait. Anyone may try them in the poster first.</li></ul></details>
    ${clubSealHTML(n,t)}
    <h3 class="sub-h">The Club’s collection</h3><p class="hint">${pickNote}</p><ul class="shop-picks">${pickHTML}</ul>
    <div class="row shop-row"><button type="button" class="linkish" data-act="go" data-v="customise">Try the collection on in Customise</button><button type="button" class="linkish" data-act="go" data-v="chronicle">The National Chronicle</button><button type="button" class="linkish" data-act="go" data-v="cases">Chancery Cases</button></div>
  </section>`;
}
function shopSmall(){
  return `<section class="shop-small" aria-label="The small print"><h2 class="lbl-h">The small print</h2><ul>
    <li>Prices are set in euros and include VAT or sales tax where it applies. In the United States, the United Kingdom, Canada, Australia and Mexico each has its own fixed price in the local currency; elsewhere Paddle charges in your own currency where it can, at its exchange rate of the day: the Shop shows that amount once Paddle has worked out your country from your connection, and the checkout shows the exact amount before you pay. Paddle.com, our reseller and merchant of record, takes the payment, sends the receipt and answers billing questions.</li>
    <li>Packs can go in your basket and be paid for together, in one checkout and one payment${shopBundleText()?', and several cost less together: '+esc(shopBundleText())+' (the Founder’s Package keeps its own price; with a pack on sale, the basket gets whichever saves more)':''}. Each is yours for good, and if one is refunded the others stay yours. Gifts and the Chancery Club are bought on their own.</li>
    <li>Purchases belong to your account (a linked sign-in), not to this device: they follow you to every device and to any nation you found later.</li>
    <li>The Founder’s Package is sold until 1 February 2027, 23:59:59 UTC, by the server’s clock. A checkout opened before then and paid within two hours of the end counts; a payment made later than that is refunded in full, and if the refund cannot be made the package is delivered. Nobody is charged without receiving it.</li>
    <li>The Chancery Club renews every month (or every three months, or every year, as you chose) until you cancel. Cancel any time under Manage subscription: you keep the benefits until the end of the time you paid for. Or pause it for one or two months from the Shop: nothing is charged meanwhile, and it carries on by itself afterwards. When a membership ends, every waiting edict stays on your desk and new ones arrive once fewer than five are waiting; your picks stay yours, presets still load, and the Chronicle becomes read-only.</li>
    <li>If a payment is refunded or charged back, what it paid for ends. How to ask for a refund is in the <a href="/refunds" target="_blank" rel="noopener">refund policy</a>. Nothing here adds prestige, rank, resources or strength.</li></ul></section>`;
}
/* ── the Shop's front: the Club banner, filter chips, sections of compact cards, and a drawer with each item's full
   page (the sections above, unchanged). A new item is one more entry in shopCards(); its drawer is its section. ── */
const SHOP_LS='edictum.shop.';
function shopLs(k,d){try{const v=localStorage.getItem(SHOP_LS+k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function shopLsSet(k,v){try{localStorage.setItem(SHOP_LS+k,JSON.stringify(v));}catch(e){}}
SHOP.f='all';SHOP.dr='';SHOP.ho=!!shopLs('ho',false);SHOP.sort=(v=>typeof v==='string'&&/^(new|price|pieces)$/.test(v)?v:'')(shopLs('sort',''));SHOP.bag=(a=>Array.isArray(a)?a.filter(p=>typeof p==='string'&&SHOP_PRODUCTS.includes(p)).slice(0,10):[])(shopLs('bag',[]));SHOP.wish=new Set(shopLs('wish',[]));SHOP.rv=shopLs('rv',[]);SHOP.gr={};SHOP.grSeen=null;
const SHOP_FILTERS=[['all','All'],['club','Club'],['cosmetic','Cosmetics'],['gift','Gifts'],['limited','Limited time'],['wish','Wishlist']];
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
const SHOP_SECS=[['limited','Limited time'],['cosmetic','Cosmetics'],['gift','Gifts'],['bundle','Bundles']];
/* the items on sale, as cards; sec: where it sits, tags: which chips find it */
function shopCards(n,t){
  const out=[],until=shopUntil(),fOpen=t<until,fOwn=shopOwns('founder');
  if(fOpen||fOwn){const left=until-t,d=Math.max(0,Math.ceil(left/DAY));
    out.push({p:'founder',sec:'limited',tags:['limited','cosmetic','gift'],name:'The Founder’s Package',pitch:'Founder finery, two portrait pieces, a numbered certificate, a place on the Founders’ Wall and the whole Card Pack.',
      art:()=>shopArt('f-engraver',n)+FOUNDER_DOT,price:'founder',per:'once',own:fOwn,sell:fOpen,
      lbls:[...(fOpen&&!fOwn?[['end',d<=1?'Last day':'Ends in '+d+' d'],['','Card Pack included']]:[]),...(shopGiftFrom('founder')?[['','A gift']]:[])]});}
  out.push({p:'idpack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Nation Identity Card Pack',pitch:'Seven designs for your nation card, two of them animated, two letter papers, and a Microprint ring and Hologram ink for your portraits.',
    art:()=>shopCardMini(n,SHOP.cd||'cd-ledger'),price:'idpack',per:'once',own:shopOwns('idpack')||shopOwns('founder'),sell:true,lbls:shopGiftFrom('idpack')?[['','A gift']]:[]});
  {const bu=shopBfUntil(),bOpen=t<bu&&shopSells('bfpack'),bOwn=shopOwns('bfpack');if(bOpen||bOwn){const d=Math.max(0,Math.ceil((bu-t)/DAY));
    out.push({p:'bfpack',sec:'limited',tags:['limited','cosmetic','gift'],name:'Black Friday Pack',pitch:'Twelve pieces of midnight sale: the Midnight Tag shield, the Night Owl, a black-and-gold card, SOLD stamp, receipt, a nightcap and a price tag for your portraits, and more. Only until 30 November.',
      art:()=>shopBfArt(n,true),price:'bfpack',per:'once',own:bOwn,sell:bOpen,lbls:[...(bOpen&&!bOwn?[['end',d<=1?'Last day':'Ends in '+d+' d'],['','Black Friday']]:[]),...(shopGiftFrom('bfpack')?[['','A gift']]:[])]});}}
  /* the Spartan Pack: on the shelf for good, with the Half price mark while its first week runs */
  if(shopSells('sparpack')||shopOwns('sparpack'))out.push({p:'sparpack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Spartan Pack',
    pitch:'Thirty pieces of Laconia: the Hoplon shield and the Lambda for your arms and flag, a Corinthian helmet and a pilos for your portraits, the phalanx in close order, olive terraces and a spear line on the map, the Bronze House beside your capital, iron spits on your money, and more.',
    art:()=>shopSpArt(n),price:'sparpack',per:'once',own:shopOwns('sparpack'),sell:shopSells('sparpack'),
    lbls:[['','30 pieces'],...(shopSaleOff('sparpack',t)?[['end','Half price']]:[]),...(shopGiftFrom('sparpack')?[['','A gift']]:[])]});
  /* the Winter Pack: on the Limited shelf from 1 December until the end of 30 December (shopSells keeps to the window), and
     for good once owned */
  {const wu=shopWpUntil(),wOpen=shopSells('winterpack'),wOwn=shopOwns('winterpack');if(wOpen||wOwn){const d=Math.max(0,Math.ceil((wu-t)/DAY));
    out.push({p:'winterpack',sec:'limited',tags:['limited','cosmetic','gift'],name:'Winter Pack',pitch:'Twenty pieces of deep winter: the Reindeer for your arms and flag, the Icicle shield, the Northern Lights, an ushanka and a knitted scarf for your portraits, an Ice Palace beside the capital, fresh snow on your land and more. Only until 30 December.',
      art:()=>shopWpArt(n),price:'winterpack',per:'once',own:wOwn,sell:wOpen,lbls:[...(wOpen&&!wOwn?[['end',d<=1?'Last day':'Ends in '+d+' d'],['','20 pieces']]:[]),...(shopGiftFrom('winterpack')?[['','A gift']]:[])]});}}
  /* the Valentine's Pack: on the Limited shelf from 1 February until the end of 14 February (shopSells keeps to the
     window), and for good once owned */
  {const vu=shopVpUntil(),vOpen=shopSells('valpack'),vOwn=shopOwns('valpack');if(vOpen||vOwn){const d=Math.max(0,Math.ceil((vu-t)/DAY));
    out.push({p:'valpack',sec:'limited',tags:['limited','cosmetic','gift'],name:'Valentine’s Pack',pitch:'Twelve pieces for a nation that wears its heart on its sleeve: the Sweetheart shield, the Lovebirds for your arms and flag, a paper lace frame, Sealed with a Kiss on your edicts, a Lovers’ Bridge beside your capital, love letters with a heart seal, and more. Only until 14 February.',
      art:()=>shopVpArt(n),price:'valpack',per:'once',own:vOwn,sell:vOpen,lbls:[...(vOpen&&!vOwn?[['end',d<=1?'Last day':'Ends in '+d+' d'],['','12 pieces']]:[]),...(shopGiftFrom('valpack')?[['','A gift']]:[])]});}}
  if(shopSells('afripack')||shopOwns('afripack'))out.push({p:'afripack',sec:'cosmetic',tags:['cosmetic','gift'],name:'African Kingdoms Pack',pitch:'Fifteen pieces from the old kingdoms of Africa: kente and mud cloth, the Great Zimbabwe shield, the mosque of Djenné by your capital, the Sankofa, the baobab, cowrie and Timbuktu banknotes, and a gele, a beaded collar and a Benin bronze ring for your portraits.',
    art:()=>shopAfArt(n),price:'afripack',per:'once',own:shopOwns('afripack'),sell:shopSells('afripack'),lbls:[['','15 pieces'],...(shopGiftFrom('afripack')?[['','A gift']]:[])]});
  if(shopSells('beastpack')||shopOwns('beastpack'))out.push({p:'beastpack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Bestiary Pack',pitch:'Twenty pieces from the old books of beasts: eight beasts for your arms and flag, the Wyvern shield, the Serpent flag in an Ouroboros frame, dragon scales and griffin feathers, a dragon on its hoard beside your capital, Here Be Dragons on your edicts, and an illuminated folio, paper and seal.',
    art:()=>shopBeastArt(n),price:'beastpack',per:'once',own:shopOwns('beastpack'),sell:shopSells('beastpack'),lbls:[['','20 pieces'],...(shopGiftFrom('beastpack')?[['','A gift']]:[])]});
  if(shopSells('mayapack')||shopOwns('mayapack'))out.push({p:'mayapack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Mayan Pack',pitch:'Jade, quetzal feathers and the jaguar for the portraits of your government: three headdresses, two hairstyles, three kinds of dress, ear spools and a nose bead, a stepped-fret ring and a jade ink. With a stepped fret for your land, a stela card and Dots and Bars banknotes.',
    art:()=>shopMayaArt(n),price:'mayapack',per:'once',own:shopOwns('mayapack'),sell:shopSells('mayapack'),lbls:[['','15 pieces'],...(shopGiftFrom('mayapack')?[['','A gift']]:[])]});
  if(shopSells('embpack')||shopOwns('embpack'))out.push({p:'embpack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Embassy Stationery',pitch:'Letters as an embassy sends them: a diplomatic cable, treaty parchment and a consular folio, three wax seals, two signatures, postage stamps, “the Plenipotentiary”, and a court coat and flag lapel pin for your portraits.',
    art:()=>shopEmbArt(n),price:'embpack',per:'once',own:shopOwns('embpack'),sell:shopSells('embpack'),lbls:[['','13 pieces'],...(shopGiftFrom('embpack')?[['','A gift']]:[])]});
  if(shopSells('cartopack')||shopOwns('cartopack'))out.push({p:'cartopack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Cartographer’s Pack',pitch:'Your land as every neighbour sees it on the map: four finishes, three border lines, three map colours, a wind rose by your capital, “the Surveyor”, a Blueprint poster, and a compass ring and pencil for your portraits.',
    art:()=>shopCtgArt(n),price:'cartopack',per:'once',own:shopOwns('cartopack'),sell:shopSells('cartopack'),lbls:[['','15 pieces'],...(shopGiftFrom('cartopack')?[['','A gift']]:[])]});
  if(shopSells('tulippack')||shopOwns('tulippack'))out.push({p:'tulippack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Tulip Mania Pack',pitch:'Thirteen pieces of bulb fever: a stepped-gable shield and the Flamed Tulip, a Delftware card, tulip banknotes, an auction house on the map, a burgher’s hat and a tulip buttonhole for your portraits, and more.',
    art:()=>shopTlArt(n),price:'tulippack',per:'once',own:shopOwns('tulippack'),sell:shopSells('tulippack'),lbls:[['','13 pieces'],...(shopGiftFrom('tulippack')?[['','A gift']]:[])]});
  if(shopSells('cbpack')||shopOwns('cbpack'))out.push({p:'cbpack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Central Bank Pack',pitch:'Twelve pieces for your money: Art Deco and Acanthus engravings, a clear window in your notes, patina and square-holed coins, a Treasury Note card, bullion on the map, a banker’s waistcoat and an acanthus ring for your portraits, and more.',
    art:()=>shopCbArt(n),price:'cbpack',per:'once',own:shopOwns('cbpack'),sell:shopSells('cbpack'),lbls:[['','12 pieces'],...(shopGiftFrom('cbpack')?[['','A gift']]:[])]});
  if(shopSells('sailpack')||shopOwns('sailpack'))out.push({p:'sailpack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Age of Sail Pack',pitch:'Twelve pieces for a seafaring nation: a rope-edged shield and the Kraken, a chart card, navy, swells, a lighthouse on the map, a tricorne and a captain’s coat for your portraits, and more.',
    art:()=>shopSailArt(n),price:'sailpack',per:'once',own:shopOwns('sailpack'),sell:shopSells('sailpack'),lbls:[['','12 pieces'],...(shopGiftFrom('sailpack')?[['','A gift']]:[])]});
  if(shopSells('orpack')||shopOwns('orpack'))out.push({p:'orpack',sec:'cosmetic',tags:['cosmetic','gift'],name:'Old Republic Pack',pitch:'Twelve pieces of senatorial dignity: a scutum and the aquila, marble card, purple, mosaic, a forum on the map, a legionary helmet and Tyrian purple ink for your portraits, and more.',
    art:()=>shopOrArt(n),price:'orpack',per:'once',own:shopOwns('orpack'),sell:shopSells('orpack'),lbls:[['','12 pieces'],...(shopGiftFrom('orpack')?[['','A gift']]:[])]});
  if(shopSells('giftvip'))out.push({p:'giftvip',sec:'gift',tags:['gift','club'],name:'A month of the Club, as a gift',pitch:'A month of the Chancery Club for another player’s nation. They see your name with it.',
    art:()=>`<span class="shop-cd-seal">${clubSealSVG('csl-member')}</span>`,price:'giftvip',per:'once',own:false,sell:true,gift:true,lbls:[['','Gift only']]});
  return out;
}
/* this week's pick: turns over every Monday among what the player could still buy */
function shopPickOfWeek(cards,t){const c=cards.filter(x=>x.sell&&!x.own);if(c.length<2)return '';return c[Math.floor((t+3*DAY)/(7*DAY))%c.length].p;}
function shopTag(p,per){const v=shopPay(p);return v?`<span class="shop-tag" id="shop-${p}-tag">${shopWas(p,true)}${esc(v)}${per&&per!=='once'?` <i>${esc(per)}</i>`:''}</span>`:'';}
function shopWishBtn(p,name){const on=SHOP.wish.has(p);return `<button type="button" class="shop-heart" data-act="shop-wish" data-p="${p}" aria-pressed="${on}" aria-label="${on?'Remove '+esc(name)+' from':'Add '+esc(name)+' to'} your wishlist" title="Wishlist">${on?'♥':'♡'}</button>`;}
function shopCardHTML(c,pick){
  let art='';try{art=c.art();}catch(e){art='';}
  const g=SHOP.gr[c.p],thump=g&&Date.now()-g<4000;
  const lbls=[...(c.own?[['own','Owned']]:[]),...(!c.own&&shopIsNew(c.p)?[['new','New']]:[]),...(c.own&&SHOP.doc&&SHOP.doc.fg===c.p?[['','Founder’s gift']]:[]),...c.lbls];
  /* while a drawer is open its buttons are the only ones: the cards behind the scrim keep their prices */
  const act=c.own?'<span class="shop-cd-own">In your wardrobe</span>':SHOP.dr?'':c.gift?`<button type="button" class="btn ghost sm" data-act="shop-open" data-p="${c.p}">Choose a nation</button>`
    :c.sell?shopCta(c.p,'Buy',1):'';
  return `<article class="shop-cd${pick?' pick':''}${c.own?' owned':''}${g?' granted':''}${thump?' thump':''}" data-p="${c.p}" aria-labelledby="shop-cd-${c.p}">
    <button type="button" class="shop-cd-v" data-act="shop-open" data-p="${c.p}" tabindex="-1" aria-hidden="true">${art}</button>
    <div class="shop-cd-b">${pick?'<p class="shop-cd-pick">Bureau’s pick of the week</p>':''}
      <h3 class="shop-cd-n" id="shop-cd-${c.p}"><button type="button" class="shop-cd-open" data-act="shop-open" data-p="${c.p}">${esc(c.name)}</button></h3>
      <p class="shop-cd-p">${esc(c.pitch)}</p>
      ${lbls.length?`<p class="shop-lbls">${lbls.map(([k,l])=>`<span class="shop-lbl${k?' '+k:''}">${esc(l)}</span>`).join('')}</p>`:''}
      <div class="shop-cd-f">${c.own?'':shopTag(c.price,c.per)}<span class="shop-cd-act">${act}</span></div>${(d=>d?`<p class="shop-deal">${SHOP_BAG_SVG}${esc(d)}</p>`:'')(c.own||c.gift||!c.sell||SHOP.dr?'':shopDeal(c.p))}</div>
    ${shopWishBtn(c.p,c.name)}
    ${g?'<span class="shop-granted" aria-hidden="true">Granted</span>':''}
  </article>`;
}
function shopClubBanner(n,t){
  const v=shopVip(),member=shopMember(),yr=shopSells('vipyear')&&SHOP.plan==='year',cp=yr?'vipyear':'vip',per=yr?'a year':'a month';
  const drops=clubDrops(),last=drops.filter(d=>d.from<=t).pop(),ids=(last?last.ids:clubOpenIds(t).slice(-2)).slice(0,4);
  let arts='';try{arts=ids.map(id=>`<span class="shop-cb-pc" title="${esc(cap1(UNLOCKS[id].n))}">${shopArt(id,n)}</span>`).join('');}catch(e){arts='';}
  const mon=last?new Date(last.from).toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'}):'';
  const g=SHOP.gr.vip,thump=g&&Date.now()-g<4000;
  const state=member?`<span class="shop-lbl own">Member</span><span class="hint">until ${esc(shopDate(v.until))}</span>`:`${shopTag(cp,per)}${SHOP.dr?'':shopCta(cp,v?'Join again':'Join the Club')}`;
  return `<section class="shop-club${member?' member':''}${thump?' thump':''}" aria-labelledby="shop-cb-h">
    <div class="shop-cb-t"><p class="eyebrow">The Chancery Club${mon?' · the '+esc(mon)+' pieces':''}</p>
      <h2 class="shop-cb-h" id="shop-cb-h">Ten waiting edicts, a piece to keep every month, and a seal beside your name</h2>
      <p>Eight works in the construction queue instead of five, presets, the Bureau of Statistics, the Expanded Chronicle and Club stationery too. Nothing here adds prestige, rank or power.</p>
      ${arts?`<div class="shop-cb-pcs" aria-label="New in the collection">${arts}</div>`:''}</div>
    <div class="shop-cb-a">${state}<button type="button" class="linkish" data-act="shop-open" data-p="vip">${member?'Your membership, picks and seals':'Everything the Club includes'}</button></div>
    ${g?'<span class="shop-granted" aria-hidden="true">Granted</span>':''}
  </section>`;
}
function shopOrArms(n){const a=Object.assign({s:'heater',d:'plain',t:['purpure','or'],c:'',ct:'or',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'scutum',c:'c-aquila',t:['purpure','or'],ct:'or',d:'plain'});}
function shopOrArt(n){try{return `<span class="shop-bf-art mini">${shopOrArms(n)}</span>`;}catch(e){return '';}}
function shopOrPack(n){
  const own=shopOwns('orpack');let card='',arms='',flag='',stamp='',pin='',paper='';
  try{card=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-marble',p:'p-tessera',t:'t-august',a:'a-tyrian'}))}</div>`;}catch(e){}
  try{arms=shopOrArms(n);flag=flagSVG(Object.assign({},n.flag||{},{e:'e-aquila'}),'');stamp=czStampArt('s-senatus',n);pin=pnSVG('pn-forum',n);}catch(e){}
  paper=`<div class="bub lpx lp-i-senate" data-g="SPQ" style="max-width:260px"><p>To the Senate of ${esc(n.name)}: the Old Republic sends its greetings, in triplicate.</p></div>`;
  const items=[['Scutum shield','a legionary’s tall shield for your coat of arms'],['Aquila','the eagle of the standards, as a charge on your arms'],['Aquila on your flag','the same eagle as a flag emblem'],['Marble Senate card','veined marble, gilt Roman capitals and a purple stripe'],
    ['Senatus Consultum','a decision stamp with a temple front, on every edict you sign'],['Tessera mosaic','a Roman floor for your banner'],['Forum columns','a temple front beside your capital on the map'],['Senate Vellum','letter paper with a purple stripe and SPQ'],
    ['“the August”','an epithet after your nation’s name'],['Imperial Purple','the emperors’ colour for your accent'],
    ['Legionary helmet','a crested helmet with cheek and neck guards, for any portrait in your government'],['Tyrian purple','the emperors’ purple again, as the ink your head of government is engraved in']];
  return `<section class="shop-item shop-orpack" aria-labelledby="shop-or-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · twelve pieces</p><h2 class="h2" id="shop-or-h">Old Republic Pack</h2></div><p class="shop-price" id="shop-orpack-price">${shopWas('orpack')}${esc(shopPrice('orpack'))}<span>once</span>${shopLocalTag('orpack')}</p></div>
    <p>Everything a senate needs to look the part, from the shield to the stationery. Wear all of it or a piece at a time.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">Your card, in Marble Senate with Imperial Purple, the Tessera banner and “the August”</p>${card}</div>
    <div class="shop-or-grid"><figure>${arms}<figcaption>Scutum, with the Aquila</figcaption></figure><figure>${flag}<figcaption>The Aquila on your flag</figcaption></figure><figure class="shop-or-st">${stamp}<figcaption>Senatus Consultum</figcaption></figure>
      <figure><svg viewBox="38 8 40 42" class="shop-or-pin">${SHOP_PIN['pn-forum']}</svg><figcaption>Forum columns on the map</figcaption></figure><figure class="shop-or-lp">${paper}<figcaption>Senate Vellum</figcaption></figure></div>
    ${shopPtSec(n,'orpack')}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('orpack'):`<div class="row shop-row">${shopCta('orpack','Buy the Old Republic Pack · '+shopPay('orpack'))}</div>`}${shopGiftHTML('orpack')}
  </section>`;
}
function shopSailArms(n){const a=Object.assign({s:'heater',d:'plain',t:['azure','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'rope',c:'c-kraken',t:['azure','argent'],ct:'argent',d:'plain'});}
function shopSailArt(n){try{return `<span class="shop-bf-art mini">${shopSailArms(n)}</span>`;}catch(e){return '';}}
function shopSailPack(n){
  const own=shopOwns('sailpack');let card='',arms='',flag='',stamp='',pin='',paper='';
  try{card=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-chart',p:'p-swell',t:'t-navigator',a:'a-navy'}))}</div>`;}catch(e){}
  try{arms=shopSailArms(n);flag=flagSVG(Object.assign({},n.flag||{},{e:'e-kraken'}),'');stamp=czStampArt('s-charted',n);}catch(e){}
  pin=`<svg viewBox="44 6 40 44" class="shop-or-pin">${SHOP_PIN['pn-light']}</svg>`;
  paper=`<div class="bub lpx lp-i-log" data-g="⚓" style="max-width:260px"><p>Day 41. Wind fair, sea calm. Sighted ${esc(n.name)} at dawn; all hands cheered.</p></div>`;
  const items=[['Rope-edge shield','a ship’s-boat shield with rope bights along the top'],['Kraken','the deep’s great beast, as a charge on your arms'],['Kraken on your flag','the same Kraken as a flag emblem'],['Admiralty Chart card','old chart paper, a compass rose, rhumb lines and a rope border'],
    ['Charted','a compass-rose stamp on every edict you sign'],['Wave Crest','rolling swells for your banner'],['Lighthouse','a striped lighthouse with its beam beside your capital on the map'],['Ship’s Log','ruled log-book letter paper'],
    ['“the Navigator”','an epithet after your nation’s name'],['Navy','a deep sea blue for your accent'],
    ['Tricorne','the three-cornered hat, laced, with a cockade at the front'],['Captain’s coat','a white stock and waistcoat, gold-laced lapels and a fringed epaulette']];
  return `<section class="shop-item shop-sailpack" aria-labelledby="shop-sail-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · twelve pieces</p><h2 class="h2" id="shop-sail-h">Age of Sail Pack</h2></div><p class="shop-price" id="shop-sailpack-price">${shopWas('sailpack')}${esc(shopPrice('sailpack'))}<span>once</span>${shopLocalTag('sailpack')}</p></div>
    <p>Everything a seafaring nation needs, from the shield to the log book. Wear all of it or a piece at a time.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">Your card, in Admiralty Chart with Navy, the Wave Crest banner and “the Navigator”</p>${card}</div>
    <div class="shop-or-grid"><figure>${arms}<figcaption>Rope-edge, with the Kraken</figcaption></figure><figure>${flag}<figcaption>The Kraken on your flag</figcaption></figure><figure class="shop-or-st">${stamp}<figcaption>Charted</figcaption></figure>
      <figure>${pin}<figcaption>Lighthouse on the map</figcaption></figure><figure class="shop-or-lp">${paper}<figcaption>Ship’s Log</figcaption></figure></div>
    ${shopPtSec(n,'sailpack')}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('sailpack'):`<div class="row shop-row">${shopCta('sailpack','Buy the Age of Sail Pack · '+shopPay('sailpack'))}</div>`}${shopGiftHTML('sailpack')}
  </section>`;
}
/* the Tulip Mania Pack: the arms and the flag, the card, the nation's own banknote in tulips, then the stamp, marker and paper */
function shopTlArms(n){const a=Object.assign({s:'heater',d:'plain',t:['argent','azure'],c:'',ct:'gules',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'gable',c:'c-tulip',t:['argent','azure'],ct:'gules',d:'plain'});}
/* Embassy Stationery: three sample letters on the pack's papers, each sealed, signed and stamped, then the pieces one by one */
function shopEmbArt(n){try{return `<span class="shop-emb-art"><span class="lp-sw ${lpClass('lp-i-treaty')}"><i></i><i></i><i></i></span>${dmWaxN(n,'ls-e-ribbon')}</span>`;}catch(e){return '';}}
function shopEmbWorn(n,c){return SHOP_IDS.embpack.filter(id=>Object.values(c).includes(id));}
function shopEmbLetter(n,lp,ls,lg,lm,x){return `<div class="bub mine ${lpClass(lp)}${lm?' has-pm':''}"${lpGlyph(lp)}>${dmStampN(n,lm,Date.now())}<p>${esc(x)}</p>${dmSignN(n,lg)}${dmWaxN(n,ls)}<span class="bub-t">just now</span></div>`;}
function shopEmbPack(n){
  const own=shopOwns('embpack'),cap=n.capital||'the capital',nm=n.name;
  const letters=[['lp-i-cable','ls-e-star','lg-e-monogram','lm-avion',`CABLE. Weather in ${cap} cloudy with a chance of treaties. Your ambassador requests a second umbrella and a larger desk. More follows. STOP.`],
    ['lp-i-treaty','ls-e-ribbon','lg-e-regards','lm-flag',`The High Contracting Parties, desiring to end at last the dispute over the shared lighthouse, have agreed as follows: the light shall turn for both, and neither shall blame the other for the fog.`],
    ['lp-i-consular','ls-e-chop','lg-e-monogram','lm-flag',`The Consulate of ${nm} certifies that the bearer may travel freely, carry one umbrella, and is not to be detained for longer than a cup of tea.`]];
  const fig=(h,c)=>`<figure>${h}<figcaption>${esc(c)}</figcaption></figure>`;
  const items=[['Diplomatic Cable','a teleprinter form marked confidential, with a red band along the top'],['Treaty Parchment','heavy parchment with a red ribbon down its margin'],['Consular Folio','a green visa page with a guilloche ground'],
    ['Ribboned Seal','red wax over two blue ribbons'],['Embassy Star','midnight wax ringed with gold'],['Vermilion Chop','a square red seal, pressed rather than poured'],
    ['Highest Consideration','your signature under the diplomat’s closing line'],['Monogram','your nation’s initials in a ring beside your signature'],
    ['Flag Postage','a perforated stamp with your flag, cancelled with your capital’s name and the day'],['Par Avion','the airmail label, with the same postmark'],['“the Plenipotentiary”','an epithet after your nation’s name'],
    ['Embroidered court coat','a diplomat’s standing collar and coat front, embroidered with oak leaves, for any portrait in your government'],['Flag lapel pin','your own flag, pinned at the lapel']];
  return `<section class="shop-item shop-embpack" aria-labelledby="shop-emb-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · thirteen pieces</p><h2 class="h2" id="shop-emb-h">Embassy Stationery</h2></div><p class="shop-price" id="shop-embpack-price">${shopWas('embpack')}${esc(shopPrice('embpack'))}<span>once</span>${shopLocalTag('embpack')}</p></div>
    <p>Every letter ${esc(nm)} sends arrives on its own paper, sealed, signed and stamped, and the nation reading it sees all of it. Mix the pieces as you like: a cable can carry a ribbon seal.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">Your letters, as the nations you write to will see them</p><div class="emb-letters">${letters.map(([lp,ls,lg,lm,x])=>shopEmbLetter(n,lp,ls,lg,lm,x)).join('')}</div></div>
    <div class="shop-or-grid emb-grid">${fig(`<span class="emb-seals">${['ls-e-ribbon','ls-e-star','ls-e-chop'].map(id=>dmWaxN(n,id)).join('')}</span>`,'Three seals')}
      ${fig(`<span class="emb-stamps">${dmStampN(n,'lm-flag',Date.now())}${dmStampN(n,'lm-avion',Date.now())}</span>`,'Two postage stamps')}
      ${fig(`<span class="emb-ep"><b>${esc(nm)}</b><i>the Plenipotentiary</i></span>`,'An epithet')}</div>
    ${shopPtSec(n,'embpack')}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('embpack','<button type="button" class="btn ghost" data-act="go" data-v="messages">Write a letter</button>'):`<div class="row shop-row">${shopCta('embpack','Buy Embassy Stationery · '+shopPay('embpack'))}</div>`}${shopGiftHTML('embpack')}
  </section>`;
}
/* the Cartographer's Pack: the player's own land in each finish and border line, with a way to try one on their map */
function shopCtgArt(n){try{return `<span class="shop-ctg-art">${ctgLandSVG(n,{mini:1,te:'te-hatch',tb:'tb-survey'})}</span>`;}catch(e){return '';}}
function shopCtgWorn(n,c){return [CTG_TE.includes(c.te)&&c.te!=='te-fret'?c.te:'',CTG_TB.includes(c.tb)?c.tb:'',c.pn==='pn-windrose'?'pn-windrose':'',c.t==='t-surveyor'?'t-surveyor':'',mcPackOf(safeColor(n.mapc,''))==='cartopack'&&(CTG_MC[safeColor(n.mapc,'')]||[])[0]||''].filter(Boolean);}
function shopCtgPack(n){
  const own=shopOwns('cartopack'),placed=cellOf(n.loc)>=0,tryB=id=>!own&&placed?`<button type="button" class="linkish small" data-act="ctg-try" data-id="${id}">Try it on your map</button>`:'';
  const fig=(id,o)=>`<figure class="ctg-fig">${ctgLandSVG(n,o)}<figcaption><b>${esc(UNLOCKS[id].n)}</b>${tryB(id)}</figcaption></figure>`;
  const fins=[['te-hatch','the engraver’s cross-hatching, in a deep shade of your colour'],['te-stipple','your land stippled in ink, dot by dot'],['te-wash','your colour laid on deep along the borders and paling inward, the way old maps were coloured by hand'],['te-grid','a surveyor’s grid, lined up across the whole region']];
  const bds=[['tb-survey','dash, dot, dash: the map-maker’s mark for a frontier'],['tb-pearl','pearls strung along your border'],['tb-ribbon','a ribbon of colour just inside the line']];
  const mcs=Object.keys(CTG_MC).filter(c=>mcPackOf(c)==='cartopack').map(c=>`<span class="ctg-mc">${ctgLandSVG(n,{mini:1,col:c})}<span>${esc(CTG_MC[c][1])}</span></span>`).join('');
  const pin=`<svg viewBox="44 6 40 44" class="shop-or-pin">${SHOP_PIN['pn-windrose']}</svg>`;
  const items=[...fins,...bds].map(([id,t])=>[UNLOCKS[id].n,t]).concat([['Prussian Blue, Carmine and Sap Green','three more colours for your land on the map, chosen in Settings with the others'],['Wind Rose','a compass rose beside your capital on the map'],['“the Surveyor”','an epithet after your nation’s name'],['Blueprint','a fourth look for your poster: white lines on blueprint blue, over a surveyor’s grid'],
    ['Compass ring','a compass card round your head of government’s portrait, the north point at the top'],['Pencil behind the ear','the surveyor’s pencil, for any portrait in your government']]);
  return `<section class="shop-item shop-cartopack" aria-labelledby="shop-ctg-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · fifteen pieces</p><h2 class="h2" id="shop-ctg-h">Cartographer’s Pack</h2></div><p class="shop-price" id="shop-cartopack-price">${shopWas('cartopack')}${esc(shopPrice('cartopack'))}<span>once</span>${shopLocalTag('cartopack')}</p></div>
    <p>The world map is where everyone sees ${esc(n.name)}. This pack changes how your land looks there, for every player in your region: its finish, the line round it, its colour and the mark beside your capital. Wear one piece or mix them.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">${placed?`Your land round ${esc(n.capital)}, in Engraver’s Hatching with the Surveyor’s Line`:'Engraver’s Hatching with the Surveyor’s Line'}</p><div class="ctg-hero">${ctgLandSVG(n,{big:1,te:'te-hatch',tb:'tb-survey'})}</div></div>
    ${S.view==='map'?'':`<h3 class="sub-h">Four finishes for your land</h3><div class="ctg-figs">${fins.map(([id])=>fig(id,{te:id})).join('')}</div>`}
    <h3 class="sub-h">Three lines for your border</h3><div class="ctg-figs">${bds.map(([id])=>fig(id,{tb:id})).join('')}</div>
    <div class="shop-or-grid"><figure><span class="ctg-mcs">${mcs}</span><figcaption>Three map colours</figcaption></figure><figure>${pin}<figcaption>Wind Rose beside your capital</figcaption></figure>
      <figure>${ctgPosterMini(n)}<figcaption>The Blueprint poster${placed?' <button type="button" class="linkish small" data-act="ctg-poster">Try it</button>':''}</figcaption></figure></div>
    ${shopPtSec(n,'cartopack')}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('cartopack','<button type="button" class="btn ghost" data-act="ctg-mc-set">Map colours in Customise</button>'):`<div class="row shop-row">${shopCta('cartopack','Buy the Cartographer’s Pack · '+shopPay('cartopack'))}</div>`}${shopGiftHTML('cartopack')}
  </section>`;
}
function shopTlArt(n){try{return `<span class="shop-bf-art mini">${shopTlArms(n)}</span>`;}catch(e){return '';}}
function shopTlWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{};
  return [c.a&&c.a.s==='gable'?'sh-gable':'',c.a&&c.a.c==='c-tulip'?'c-tulip':'',n.flag&&n.flag.e==='e-tulip'?'e-tulip':'',N.pat==='tulip'?'cn-tulip':'',...SHOP_IDS.tulippack.filter(id=>Object.values(c).includes(id))].filter(Boolean);}
function shopTlPack(n){
  const own=shopOwns('tulippack');let cu={nm:'currency',pl:'crowns'};try{cu=cuOf(n);}catch(e){}let card='',arms='',flag='',note='',stamp='',pin='',paper='';
  try{card=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-delft',p:'p-tulips',t:'t-speculator',a:'a-delft'}))}</div>`;}catch(e){}
  try{arms=shopTlArms(n);flag=flagSVG(Object.assign({},n.flag||{},{e:'e-tulip'}),'');stamp=czStampArt('s-onebulb',n);}catch(e){}
  try{note=cuNoteSVG(n,shopCbCur(n,{pat:'tulip'},{}),{cls:'shop-cb-n1',label:'A banknote in the Tulips engraving'});}catch(e){}
  pin=`<svg viewBox="44 6 40 44" class="shop-or-pin">${SHOP_PIN['pn-auction']}</svg>`;
  paper=`<div class="bub lpx lp-i-bulb" data-g="❀" style="max-width:260px"><p>The bearer shall buy one Flamed Tulip bulb, to be lifted in spring, for ten thousand ${esc(cu.pl)}. Witnessed at the Bulb Exchange of ${esc(n.name)}.</p></div>`;
  const items=[['Stepped Gable shield','the outline of a canal house’s stepped gable'],['Flamed Tulip','the striped tulip that started the craze, as a charge on your arms'],['Flamed Tulip on your flag','the same tulip as a flag emblem'],['Delftware card','blue-and-white tiles on white glaze'],
    ['Tulips','a banknote engraving for your currency, rows of tulips'],['Sold for One Bulb','an auctioneer’s stamp on every edict you sign'],['Tulip Rows','a bulb field in bloom for your banner'],['Bulb Auction House','a canal house with a tulip at its door beside your capital on the map'],
    ['Bulb Futures Contract','letter paper for deals you may come to regret'],['“the Speculator”','an epithet after your nation’s name'],['Delft Blue','a glazed blue for your accent'],
    ['Burgher’s hat','the tall crown and broad brim of the old Dutch portraits, with a buckled band'],['Tulip buttonhole','a flamed tulip pinned at the lapel']];
  return `<section class="shop-item shop-tulippack" aria-labelledby="shop-tl-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · thirteen pieces</p><h2 class="h2" id="shop-tl-h">Tulip Mania Pack</h2></div><p class="shop-price" id="shop-tulippack-price">${shopWas('tulippack')}${esc(shopPrice('tulippack'))}<span>once</span>${shopLocalTag('tulippack')}</p></div>
    <p>They say a single bulb once sold for the price of a canal house. ${esc(n.name)} can do better. Everything a nation of speculators needs, from the shield to the futures contract. Wear all of it or a piece at a time.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">Your card, in Delftware with Delft Blue, the Tulip Rows banner and “the Speculator”</p>${card}</div>
    <div class="shop-pv-box"><p class="shop-pv-l">The ${esc(cu.nm)}, engraved in Tulips</p><div class="shop-cb-cur">${note}</div></div>
    <div class="shop-or-grid"><figure>${arms}<figcaption>Stepped Gable, with the Flamed Tulip</figcaption></figure><figure>${flag}<figcaption>The Flamed Tulip on your flag</figcaption></figure><figure class="shop-or-st">${stamp}<figcaption>Sold for One Bulb</figcaption></figure>
      <figure>${pin}<figcaption>Bulb Auction House on the map</figcaption></figure><figure class="shop-or-lp">${paper}<figcaption>Bulb Futures Contract</figcaption></figure></div>
    ${shopPtSec(n,'tulippack')}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('tulippack'):`<div class="row shop-row">${shopCta('tulippack','Buy the Tulip Mania Pack · '+shopPay('tulippack'))}</div>`}${shopGiftHTML('tulippack')}
  </section>`;
}
/* the African Kingdoms Pack: the arms, the flag, the banners, the money, the stamp, the marker and the portraits */
function shopAfArms(n,c){const a=Object.assign({s:'heater',d:'plain',t:['or','gules'],c:'',ct:'sable',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'zimbabwe',c:c||'c-baobab',t:['or','gules'],ct:'sable',d:'plain'});}
function shopAfArt(n){try{return `<span class="shop-bf-art mini">${shopAfArms(n)}</span>`;}catch(e){return '';}}
function shopAfWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{};
  return [c.a&&c.a.s==='zimbabwe'?'sh-zimbabwe':'',c.a&&(c.a.c==='c-baobab'||c.a.c==='c-goldweight')?c.a.c:'',n.flag&&n.flag.e==='e-sankofa'?'e-sankofa':'',N.pat==='manuscript'?'cn-manuscript':'',N.pat==='cowrie'?'cn-cowrie':'',
    ...SHOP_IDS.afripack.filter(id=>Object.values(c).includes(id))].filter(Boolean);}
function shopAfPack(n){
  const own=shopOwns('afripack');let cu={nm:'currency'};try{cu=cuOf(n);}catch(e){}let arms='',arms2='',flag='',n1='',n2='',stamp='',pats='',pin='';
  try{arms=shopAfArms(n,'c-baobab');arms2=shopAfArms(n,'c-goldweight');flag=flagSVG(Object.assign({},n.flag||{},{e:'e-sankofa'}),'');stamp=czStampArt('s-adinkra',n);}catch(e){}
  try{n1=cuNoteSVG(n,shopCbCur(n,{pat:'manuscript'},{}),{cls:'shop-cb-n1',label:'A banknote in the Timbuktu Manuscript engraving'});n2=cuNoteSVG(n,shopCbCur(n,{pat:'cowrie'},{}),{cls:'shop-cb-n1',label:'A banknote in the Cowrie Shells engraving'});}catch(e){}
  try{pats=['p-kente','p-mudcloth'].map(p=>`<figure>${czPatSVG(p,hash(n.name||'')%9973)}<figcaption>${esc(UNLOCKS[p].n)}</figcaption></figure>`).join('');}catch(e){}
  pin=`<svg viewBox="44 6 40 44" class="shop-or-pin">${SHOP_PIN['pn-djenne']}</svg>`;
  const items=[['Kente','the strip-woven cloth of the Asante, for your banner'],['Mud Cloth','the hand-painted bogolan of the Bamana, for your banner'],['Red Ochre','an accent the colour of red earth'],['Savanna Gold','an accent the colour of dry grass and gold'],
    ['Great Zimbabwe shield','the curved wall of the Great Enclosure, with its conical tower'],['Great Mosque of Djenné','the mosque of mud brick beside your capital on the map'],['Sankofa','the bird that turns back for its egg, as a flag emblem'],
    ['Baobab','the tree of life, as a charge on your arms (and on your cities’ crests)'],['Gold Weight','a cast brass weight of the Akan goldsmiths, as a charge'],['Adinkrahene','a stamp of the chief of the adinkra symbols on every edict you sign'],
    ['Timbuktu Manuscript','a banknote engraving of flowing script'],['Cowrie Shells','a banknote engraving of the shells that were money'],['Benin bronze ring','a frame of rosettes, as on the Benin plaques, round the head of government’s portrait'],
    ['Beaded collar','a broad collar of beads in rings'],['Gele','a tall headtie, folded and pleated']];
  return `<section class="shop-item shop-afripack" aria-labelledby="shop-af-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · fifteen pieces</p><h2 class="h2" id="shop-af-h">African Kingdoms Pack</h2></div><p class="shop-price" id="shop-afripack-price">${shopWas('afripack')}${esc(shopPrice('afripack'))}<span>once</span>${shopLocalTag('afripack')}</p></div>
    <p>From Great Zimbabwe to Timbuktu, Benin and the Asante court: fifteen pieces after the old kingdoms of Africa, for your arms, flag, banner, money, decrees, map and portraits. Wear all of it or a piece at a time.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">Your banner, in Kente or Mud Cloth</p><div class="shop-af-pats">${pats}</div>
      <div class="shop-af-accs"><span><i style="background:#a8432a"></i>Red Ochre</span><span><i style="background:#9a6e14"></i>Savanna Gold</span></div></div>
    <div class="shop-pv-box"><p class="shop-pv-l">The ${esc(cu.nm)}, engraved as a Timbuktu manuscript and in cowrie shells</p><div class="shop-cb-cur">${n1}${n2}</div></div>
    <div class="shop-or-grid"><figure>${arms}<figcaption>Great Zimbabwe, with the Baobab</figcaption></figure><figure>${arms2}<figcaption>The Gold Weight</figcaption></figure><figure>${flag}<figcaption>The Sankofa on your flag</figcaption></figure>
      <figure class="shop-or-st">${stamp}<figcaption>Adinkrahene</figcaption></figure><figure>${pin}<figcaption>Great Mosque of Djenné on the map</figcaption></figure></div>
    ${shopPtSec(n,'afripack')}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('afripack'):`<div class="row shop-row">${shopCta('afripack','Buy the African Kingdoms Pack · '+shopPay('afripack'))}</div>`}${shopGiftHTML('afripack')}
  </section>`;
}
/* the Mayan Pack: the player's own head of government in the pack's pieces, then the land, the card and the money */
const MAYA_LOOKS=[[{h:20,w:11,d:14,x:7},'Quetzal headdress, jade collar and ear spools, in the stepped fret ring and jade ink',1],[{h:21,w:12,d:15,x:8},'Jaguar headdress and cape, jade-bound hair and a nose bead'],
  [{h:21,w:13,d:16,x:7},'Jade headband and feather mantle'],[{h:20,d:14,x:7},'The tied crest']];
function shopMayaMed(n,L,o){return cvMed(Object.assign({seed:ptLeadSeed(n),look:L,ring:5,ink:'var(--pti-jade)'},o||{}));}
function shopMayaArt(n){try{return `<span class="shop-maya-art" style="--pc:var(--pti-jade);color:var(--pti-jade)">${shopMayaMed(n,{h:20,w:11,d:14,x:7},{cls:'cv-med-l'})}</span>`;}catch(e){return '';}}
/* what of the pack the nation wears: the land, the card, the banknotes, and the pieces in its portraits */
function shopMayaWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const out=SHOP_IDS.mayapack.filter(id=>Object.values(c).includes(id));if(k.note&&k.note.pat==='numerals')out.push('cn-numerals');
  return [...new Set([...out,...shopPtWorn(n)])];}
/* the Shop's portrait pieces in the nation's portraits: the leader's look, ring and ink, and the ministers' looks */
function shopPtWorn(n){const r=(n&&n.rpt)||{},out=[],looks=[r.l||{},...Object.values((n&&n.cpt)||{}).map(x=>(x&&x.l)||{})];
  for(const L of looks)for(const key of Object.keys(L)){const u=PT_SHOP[key+L[key]];if(u)out.push(u);}
  if(r.r&&PT_SHOP['r'+r.r])out.push(PT_SHOP['r'+r.r]);if(r.i&&PT_SHOP['i'+r.i])out.push(PT_SHOP['i'+r.i]);return [...new Set(out)];}
/* a pack's portrait pieces in its drawer: the player's own head of government wearing each one, on their saved look, and
   the way to try them on (the Founder's Package shows the Identity Card Pack's two as well, as it includes them) */
function shopPtLooks(n,p){
  const ids=(SHOP_IDS[p]||[]).concat(p==='founder'?SHOP_IDS.idpack:[]).filter(id=>UNLOCKS[id].k==='portrait'&&PT_SHOP_BY[id]);
  const r=n.rpt||{},base=ptKeep(n,r.l||{}),ink=ptInk(n),ring=ptRingOk(n,r.r)?r.r:0;let age=50;try{age=leaderAge(n);}catch(e){}
  return ids.map(id=>{const pc=PT_SHOP_BY[id],k=pc[0],v=pc.slice(1),o=Object.assign({seed:ptLeadSeed(n),look:Object.assign({},base),cls:'cv-med-l'},ptNat(n));
    if(k==='r'){o.ring=+v;if(ink)o.ink=ink;}else if(k==='i'){o.ink=(PT_INKS.find(x=>x[0]===v)||[])[2];if(ring)o.ring=ring;}else{o.look[k]=+v;if(ink)o.ink=ink;if(ring)o.ring=ring;}
    o.old=ptOld(o.look,age);return {id,o};});}
function shopPtSec(n,p){
  let L=[];try{L=shopPtLooks(n,p);}catch(e){return '';}if(!L.length)return '';
  const who=`${n.leader||'Leader'}${n.ruler?' '+n.ruler:''}`,nw=['','one','two','three','four'][L.length]||String(L.length);
  return `<div class="shop-pv-box shop-pt"><p class="shop-pv-l">${esc(who)}, in the ${nw} portrait pieces</p><div class="shop-pt-row">${L.map(({id,o})=>{const c=o.ink||'var(--cv-lead)';return `<figure style="--pc:${c};color:${c}">${cvMed(o)}<figcaption>${esc(UNLOCKS[id].n)}</figcaption></figure>`;}).join('')}</div>
    <p class="row shop-row"><button type="button" class="btn ghost" id="shop-pt-try-${p}" data-act="pt-edit" data-v="lead">Try ${L.length===1?'it':'them'} on in Customise › Portraits</button></p></div>`;}
function shopMayaPack(n){
  const own=shopOwns('mayapack'),placed=cellOf(n.loc)>=0,who=`${n.leader||'Leader'}${n.ruler?' '+n.ruler:''}`;let cu={nm:'currency'},card='',note='',land='';
  try{cu=cuOf(n);}catch(e){}
  try{card=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-stela'}))}</div>`;}catch(e){}
  try{note=cuNoteSVG(n,shopCbCur(n,{pat:'numerals'},{}),{cls:'shop-cb-n1',label:'A banknote in the Dots and Bars engraving'});}catch(e){}
  try{land=ctgLandSVG(n,{big:1,te:'te-fret'});}catch(e){}
  const meds=MAYA_LOOKS.map(([L,cap,big])=>`<figure${big?' class="big"':''} style="--pc:var(--pti-jade);color:var(--pti-jade)">${shopMayaMed(n,L,{cls:big?'cv-med-l':''})}<figcaption>${esc(cap)}</figcaption></figure>`).join('');
  const items=[['Quetzal headdress','long green tail plumes rising from a jade-studded band'],['Jaguar headdress','the pelt over the head and down the back, the jaguar looking out above the brow'],['Jade headband','the royal band, with a jade jewel at the front'],
    ['Tied crest','hair drawn up, tied at the crown and falling forward'],['Jade-bound hair','long hair passed through jade tubes'],['Jade collar','a broad collar of round and tubular beads, with a pectoral'],['Jaguar cape','a spotted pelt over the shoulders'],['Feather mantle','a short cape of layered feathers'],
    ['Jade ear spools','a jade disc in each ear'],['Nose bead','a jade bead below the nose'],['Stepped fret ring','a frame of stepped frets round the head of government’s portrait'],['Jade ink','a green to engrave the head of government in'],
    ['Stepped Fret','your land on the map with a stepped fret in every hex, as every neighbour sees it'],['Limestone Stela','a card of carved limestone, jade and red ochre'],['Dots and Bars','a banknote engraving of numbers as the Maya wrote them']];
  return `<section class="shop-item shop-mayapack" aria-labelledby="shop-maya-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · fifteen pieces</p><h2 class="h2" id="shop-maya-h">Mayan Pack</h2></div><p class="shop-price" id="shop-mayapack-price">${shopWas('mayapack')}${esc(shopPrice('mayapack'))}<span>once</span>${shopLocalTag('mayapack')}</p></div>
    <p>After the art of the ancient Maya: jade, quetzal feathers and the jaguar. Twelve pieces for the portraits of your government, for the head of government or any minister, and three that carry the stepped fret and the old numbers onto your land, your card and your money. Every piece can be tried on before you buy.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">${esc(who)}, in the pack’s pieces</p><div class="shop-maya-pt">${meds}</div>
      <p class="row shop-row"><button type="button" class="btn ghost" id="shop-maya-try" data-act="pt-edit" data-v="lead">Try them on in Customise › Portraits</button></p></div>
    ${S.view==='map'&&placed?'':`<div class="shop-pv-box"><p class="shop-pv-l">${placed?`Your land round ${esc(n.capital)}, in the Stepped Fret`:'Land in the Stepped Fret'}</p><div class="shop-maya-land">${land}</div>${!own&&placed?'<p class="row shop-row"><button type="button" class="linkish small" data-act="ctg-try" data-id="te-fret">Try it on your map</button></p>':''}</div>`}
    <div class="shop-pv-box"><p class="shop-pv-l">Your card, in Limestone Stela</p>${card}</div>
    <div class="shop-pv-box"><p class="shop-pv-l">The ${esc(cu.nm)}, engraved in Dots and Bars</p><div class="shop-cb-cur">${note}</div></div>
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('mayapack','<button type="button" class="btn ghost" data-act="pt-edit" data-v="lead">Open Portraits</button>'):`<div class="row shop-row">${shopCta('mayapack','Buy the Mayan Pack · '+shopPay('mayapack'))}</div>`}${shopGiftHTML('mayapack')}
  </section>`;
}
/* the Central Bank Pack: the nation's own currency in the pack's designs, then the card, stamp, marker and paper */
function shopCbCur(n,note,coin){const c=cuOf(n);return Object.assign({},c,{note:Object.assign({},c.note,{or:''},note),coin:Object.assign({},c.coin,coin)});}
function shopCbArt(n){try{return `<span class="shop-cb-art">${cuNoteSVG(n,shopCbCur(n,{pat:'deco',strip:4},{}),{mini:1,label:'A banknote in the Art Deco engraving, with a clear window'})}${cuCoinSVG(n,shopCbCur(n,{},{met:'patina',shape:'sqhole'}),{label:'A square-holed coin in Patina'})}</span>`;}catch(e){return '';}}
function shopCbWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{};
  return [N.pat==='deco'?'cn-deco':'',N.pat==='acanthus'?'cn-acanthus':'',N.strip===4?'cx-window':'',K.met==='patina'?'cm-patina':'',K.shape==='sqhole'?'cs-sqhole':'',...SHOP_IDS.cbpack.filter(id=>Object.values(c).includes(id))].filter(Boolean);}
function shopCbPack(n){
  const own=shopOwns('cbpack'),cu=cuOf(n);let deco='',acan='',coin='',card='',stamp='',pin='',paper='';
  try{deco=cuNoteSVG(n,shopCbCur(n,{pat:'deco',strip:4},{}),{cls:'shop-cb-n1'});acan=cuNoteSVG(n,shopCbCur(n,{pat:'acanthus',strip:4},{}),{den:20,lite:1,cls:'shop-cb-n2'});
    coin=cuCoinSVG(n,shopCbCur(n,{},{met:'patina',shape:'sqhole'}),{});}catch(e){}
  try{card=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-treasury',t:'t-creditworthy'}))}</div>`;}catch(e){}
  try{stamp=czStampArt('s-backed',n);}catch(e){}
  pin=`<svg viewBox="44 6 40 44" class="shop-or-pin">${SHOP_PIN['pn-bullion']}</svg>`;
  paper=`<div class="bub lpx lp-i-cheque" data-g="¤" style="max-width:260px"><p>Pay the bearer on demand the sum of one hundred ${esc(cu.pl)}. For the Central Bank of ${esc(n.name)}.</p></div>`;
  const items=[['Art Deco','a banknote engraving: the fans of a 1930s banking hall'],['Acanthus','a banknote engraving of scrolling acanthus leaves'],['Clear window','a see-through window in your notes, with your arms and the value in silver foil'],
    ['Patina','green-bronze coins, as if from the vaults of a much older bank'],['Square-holed','a round coin with a square hole'],['Treasury Note card','your nation card printed like a banknote'],
    ['Fully Backed','a stamp on every edict you sign'],['Bullion','three gold bars beside your capital on the map'],['Bank Draft','letter paper on green safety paper'],['“the Creditworthy”','an epithet after your nation’s name'],
    ['Acanthus ring','the scrolling leaves of a banknote’s border, round your head of government’s portrait'],['Waistcoat and watch chain','a banker’s waistcoat with a watch chain across it, for any portrait in your government']];
  return `<section class="shop-item shop-cbpack" aria-labelledby="shop-cb-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · twelve pieces</p><h2 class="h2" id="shop-cb-h">Central Bank Pack</h2></div><p class="shop-price" id="shop-cbpack-price">${shopWas('cbpack')}${esc(shopPrice('cbpack'))}<span>once</span>${shopLocalTag('cbpack')}</p></div>
    <p>Finery for the ${esc(cu.nm)}: new engravings and a clear window for its notes, a new metal and shape for its coins, and the bank’s own card, stamp, marker and paper. Every visitor to ${esc(n.name)} sees its banknote. Wear all of it or a piece at a time.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">The ${esc(cu.nm)} in Art Deco and Acanthus with the clear window, and a Patina coin</p><div class="shop-cb-cur">${deco}<div class="shop-cb-row">${acan}${coin}</div></div></div>
    <div class="shop-pv-box"><p class="shop-pv-l">Your card, in Treasury Note with “the Creditworthy”</p>${card}</div>
    <div class="shop-or-grid"><figure class="shop-or-st">${stamp}<figcaption>Fully Backed</figcaption></figure><figure>${pin}<figcaption>Bullion on the map</figcaption></figure><figure class="shop-or-lp">${paper}<figcaption>Bank Draft</figcaption></figure></div>
    ${shopPtSec(n,'cbpack')}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('cbpack'):`<div class="row shop-row">${shopCta('cbpack','Buy the Central Bank Pack · '+shopPay('cbpack'))}</div>`}${shopGiftHTML('cbpack')}
  </section>`;
}
function shopDrawerBody(p,n,t){if(p==='bag')return shopBagSec(n,t);if(p==='sparpack')return shopSpPack(n,t);if(p==='valpack')return shopVpPack(n,t);if(p==='winterpack')return shopWpPack(n,t);if(p==='beastpack')return shopBeastPack(n);if(p==='afripack')return shopAfPack(n);if(p==='mayapack')return shopMayaPack(n);if(p==='embpack')return shopEmbPack(n);if(p==='cartopack')return shopCtgPack(n);if(p==='tulippack')return shopTlPack(n);if(p==='cbpack')return shopCbPack(n);if(p==='sailpack')return shopSailPack(n);if(p==='orpack')return shopOrPack(n);return p==='vip'?shopVipSec(n,t):p==='founder'?shopFounder(n,t):p==='idpack'?shopIdPack(n):p==='giftvip'?shopGiftVip(n):p==='bfpack'?shopBfPack(n,t):'';}
/* the Black Friday Pack: until the catalogue's date (the end of 30 November 2026, UTC) */
function shopBfUntil(){const c=shopCat(),v=c&&c.products&&c.products.bfpack&&Date.parse(c.products.bfpack.until);return isFinite(v)?v:Date.UTC(2026,11,1);}
function shopBfArts(n){const a=Object.assign({s:'heater',d:'plain',t:['sable','or'],c:'',ct:'or',m:0,on:1},cz(n).a||{});return {arms:czArmsSVG({...a,s:'midnight',c:'c-nowl',t:[a.t&&a.t[0]||'sable','or'],ct:'or'}),flag:flagSVG(Object.assign({},n.flag||{},{e:'e-nowl'}),'')};}
function shopBfCard(n){try{return `<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-midnight',p:'p-barcode',t:'t-bargain',a:'a-midgold'}))}</div>`;}catch(e){return '';}}
function shopBfArt(n,mini){let A;try{A=shopBfArts(n);}catch(e){return '';}return `<span class="shop-bf-art${mini?' mini':''}">${A.arms}</span>`;}
function shopBfPack(n,t){
  const until=shopBfUntil(),open=t<until,own=shopOwns('bfpack'),left=until-t,d=Math.floor(left/DAY),h=Math.floor(left%DAY/36e5);let A={arms:'',flag:''};try{A=shopBfArts(n);}catch(e){}
  return `<section class="shop-item shop-bfpack" aria-labelledby="shop-bf-h"><p class="shop-bf-band" aria-hidden="true">Black Friday</p>
    <div class="shop-head"><div><p class="eyebrow">Permanent · one payment · twelve pieces · ${open?'only until 30 November':'no longer on sale'}</p><h2 class="h2" id="shop-bf-h">Black Friday Pack</h2></div><p class="shop-price" id="shop-bfpack-price">${shopWas('bfpack')}${esc(shopPrice('bfpack'))}<span>once</span>${shopLocalTag('bfpack')}</p></div>
    <p>A midnight sale at the Bureau of National Finery: twelve pieces, from a shield cut like a price tag and a night owl who stayed up for the bargains to the receipt, and a nightcap for whoever queued all night. All yours for good.</p>
    <div class="shop-pv-box shop-bf-cardpv"><p class="shop-pv-l">Your card, in Midnight Sale with Midnight Gold, the Barcode banner and “the Bargain-Hunter”</p>${shopBfCard(n)}</div>
    <div class="shop-bf-pv" aria-label="Preview on ${esc(n.name)}"><figure>${A.arms}<figcaption>Midnight Tag shield, with the Night Owl</figcaption></figure><figure>${A.flag}<figcaption>The Night Owl on your flag</figcaption></figure>
      <figure class="shop-or-st">${czStampArt('s-sold',n)}<figcaption>SOLD stamp</figcaption></figure><figure><svg viewBox="40 8 40 42" class="shop-or-pin" style="height:80px;color:#f3ead2">${SHOP_PIN['pn-tag']}</svg><figcaption>Price Tag on the map</figcaption></figure>
      <figure class="shop-or-lp"><div class="bub lpx lp-i-receipt" data-g="★" style="max-width:220px"><p>1 × NATION, LIGHTLY USED ....... €1.99<br>THANK YOU FOR SHOPPING AT THE BUREAU</p></div><figcaption>Receipt letter paper</figcaption></figure></div>
    ${shopPtSec(n,'bfpack')}
    <ul class="shop-list"><li><b>Midnight Tag shield</b> for your coat of arms, in any colours you like.</li><li><b>Night Owl</b> as a charge on your arms.</li><li><b>Night Owl</b> as an emblem on your flag.</li>
      <li><b>Midnight Sale</b>: a black-and-gold card with a SALE band.</li><li><b>SOLD</b>: a red rubber stamp on every edict you sign.</li><li><b>Barcode</b>: a banner pattern of bars and digits.</li><li><b>Price Tag</b>: a black-and-gold tag beside your capital on the map.</li>
      <li><b>Receipt</b>: till-roll letter paper.</li><li><b>“the Bargain-Hunter”</b>: an epithet after your nation’s name.</li><li><b>Midnight Gold</b>: an accent colour.</li>
      <li><b>Nightcap</b>: a striped cap with a tassel, for any portrait in your government.</li><li><b>Price tag</b>: a tag on a string at the lapel, marked down.</li></ul>
    <p class="shop-deadline">${open?`On sale until <time datetime="2026-11-30T23:59:59Z">30 November 2026, 23:59 UTC</time>. ${left<2*DAY?`<b>${d?d+' day'+(d===1?'':'s')+' and ':''}${h} hour${h===1?'':'s'} left.</b>`:`${d} days left.`}`:'The sale has ended. Yours stays yours.'}</p>
    ${own?shopOwned('bfpack'):open?`<div class="row shop-row">${shopCta('bfpack','Buy the Black Friday Pack · '+shopPay('bfpack'))}</div>`:''}${open?shopGiftHTML('bfpack'):''}
  </section>`;
}
function shopGiftVip(n){
  if(!SHOP.gift||SHOP.gift.p!=='giftvip')SHOP.gift={p:'giftvip',to:SHOP.gift&&SHOP.gift.to||''};
  return `<section class="shop-item shop-giftvip" aria-labelledby="shop-g-h"><div class="shop-head"><div><p class="eyebrow">One payment · a gift only</p><h2 class="h2" id="shop-g-h">A month of the Club, as a gift</h2></div><p class="shop-price" id="shop-giftvip-price">${shopWas('giftvip')}${esc(shopPrice('giftvip'))}<span>once</span>${shopLocalTag('giftvip')}</p></div>
    <p>A month of the Chancery Club for another player’s nation: ten waiting edicts, a piece of the collection to keep and the wax seal while it lasts. It does not renew.</p>${shopGiftHTML('giftvip')}</section>`;
}
function shopDrawer(n,t,cards){
  const p=SHOP.dr;if(!p)return '';
  const body=shopDrawerBody(p,n,t);if(!body){SHOP.dr='';return '';}
  const nameOf=k=>k==='vip'?'The Chancery Club':k==='bag'?'Your basket':(cards.find(c=>c.p===k)||{}).name||'';
  const mini=k=>{const c=cards.find(x=>x.p===k);let a='';try{a=c?c.art():'';}catch(e){}return `<li><button type="button" class="shop-mini" data-act="shop-open" data-p="${k}"><span class="shop-mini-v" aria-hidden="true">${k==='vip'?clubSealSVG('csl-member'):a}</span><span>${esc(nameOf(k))}</span></button></li>`;};
  /* the basket suggests what else could go in it */
  const pairs=p==='bag'?cards.filter(c=>shopBagOk(c.p)&&!shopBag().includes(c.p)&&!shopBagVia(c.p)).map(c=>c.p).slice(0,4):['vip',...cards.map(c=>c.p)].filter(k=>k!==p&&!(cards.find(c=>c.p===k)||{}).own).slice(0,3);
  const rv=SHOP.rv.filter(k=>k!==p&&nameOf(k)).slice(0,4);
  const isNew=SHOP.drNew;SHOP.drNew=false;
  if(p!=='bag'&&SHOP_PRODUCTS.includes(p))shopSeen('drawer',p);
  const ov=S.view==='map'?' mlk-dr':'';
  return `<div class="shop-scrim${isNew?' in':''}${ov}" data-act="shop-close"></div>
  <aside class="shop-dr${SHOP.drNew?' in':''}${ov}" role="dialog" aria-modal="true" aria-label="${esc(nameOf(p))}" tabindex="-1">
    <div class="shop-dr-top"><span class="eyebrow">Bureau of National Finery</span><button type="button" class="shop-dr-x" data-act="shop-close" aria-label="Close">×</button></div>
    ${shopNotice(n)}${S.view==='map'?mlkGallery(n,p):''}${body}
    ${pairs.length?`<h3 class="shop-dr-h">${p==='bag'?'More that could go in it':'Pairs well with'}</h3><ul class="shop-minis">${pairs.map(mini).join('')}</ul>`:''}
    ${rv.length?`<h3 class="shop-dr-h">Recently viewed</h3><ul class="shop-minis">${rv.map(mini).join('')}</ul>`:''}
  </aside>`;
}
function shopView(now){
  const n=S.nation;if(!n)return '';
  if(!SHOP.cfg)shopStatus();else{shopLocalPrices();if(SHOP.cfg.on)shopSeen('view');}
  const t=shopNow(),cards=shopCards(n,t),pick=shopPickOfWeek(cards,t),f=SHOP.f;
  const show=c=>(f==='all'||(f==='wish'?SHOP.wish.has(c.p):c.tags.includes(f)))&&!(SHOP.ho&&c.own);
  let grid;
  /* sections once one of them holds two items; until then one grid, so no card sits alone in a row */
  const secd=f==='all'&&!SHOP.sort&&SHOP_SECS.some(([k])=>cards.filter(c=>c.sec===k&&show(c)).length>1);
  if(secd)grid=SHOP_SECS.map(([k,l])=>{const cs=cards.filter(c=>c.sec===k&&show(c));
    return cs.length?`<section class="shop-sec" aria-labelledby="shop-sec-${k}"><h2 class="shop-sec-h" id="shop-sec-${k}">${l} <span>${cs.length} item${cs.length===1?'':'s'}</span></h2><div class="shop-grid">${cs.map(c=>shopCardHTML(c,c.p===pick)).join('')}</div></section>`:'';}).join('');
  else{const cs=shopSortCards(cards.filter(show));grid=`${f==='all'&&cs.length?'<h2 class="shop-sec-h">Finery <span>'+cs.length+' item'+(cs.length===1?'':'s')+'</span></h2>':''}<div class="shop-grid">${cs.map(c=>shopCardHTML(c,c.p===pick)).join('')}</div>${cs.length?'':`<p class="hint shop-empty">${f==='wish'?'Nothing on your wishlist yet. Tap the heart on any item to keep it here.':'Nothing here'+(SHOP.ho?' that you do not already own.':' at the moment.')}</p>`}`;}
  const chips=SHOP_FILTERS.map(([k,l])=>`<button type="button" class="shop-chip" data-act="shop-f" data-v="${k}" aria-pressed="${f===k}">${l}${k==='wish'&&SHOP.wish.size?' · '+SHOP.wish.size:''}</button>`).join('');
  return `<header class="vh shop-vh"><div class="shop-vh-t"><p class="eyebrow">Cosmetics and convenience</p><h1>Bureau of National Finery</h1><p>By order of the Bureau, finer things for ${esc(theName(n))}. None of it adds prestige, rank, resources or power. Your citizens will remain unimpressed.</p>${typeof shopFairLine==='function'?shopFairLine():''}</div>
    <button type="button" class="shop-info" data-act="shop-info" aria-label="Prices, payment and refunds" title="Prices, payment and refunds">i</button></header>
  ${SHOP.dr?'':shopNotice(n)}${SHOP.dr?'':fgfBanner()}${f==='all'||f==='club'?shopClubBanner(n,t):''}
  <div class="shop-filters" role="group" aria-label="Show"><div class="shop-chips">${chips}</div><span class="shop-fx"><label class="shop-sort">Sort <select id="shop-sort" class="input">${SHOP_SORTS.map(([k,l])=>`<option value="${k}"${SHOP.sort===k?' selected':''}>${esc(l)}</option>`).join('')}</select></label><label class="shop-ho"><input type="checkbox" id="shop-ho" data-act="shop-ho"${SHOP.ho?' checked':''}> Hide owned</label></span></div>
  ${f==='club'?'':grid}
  ${shopBagBar()}
  <details class="shop-small-d" id="shop-small-d"${SHOP.small?' open':''}><summary>Prices, payment and refunds</summary>${shopSmall()}</details>
  ${shopDrawer(n,t,cards)}`;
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
/* the page is drawn anew on every change: the open drawer keeps where its reader was (opening another item starts at its top) */
render=(f=>function(){const d=S.view==='shop'||S.view==='map'?document.querySelector('.shop-dr'):null,top=d?d.scrollTop:0,p=SHOP.dr;const r=f.apply(this,arguments);
  if(d&&top&&SHOP.dr===p){const e=document.querySelector('.shop-dr');if(e&&e!==d)e.scrollTop=top;}return r;})(render);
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
    ||navigator.webdriver&&!window.EDICTUM_FG||document.hidden||OBS||PV||tabPassive||regBlocked()||S.mode!=='world'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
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
    ['ins','inscription','Passport inscription','On the last page of your passport.'],['te','territory','Land','How your land looks on the world map to every player in the region.'],['tb','boundary','Border on the map','The line round your land on the world map, as every player in the region sees it.']];
  let body='';
  const anyHeld=Object.values(SHOP_IDS).flat().some(id=>mine.has(id));
  /* the Shop's pieces, and those earned elsewhere that have no other place to be worn (FINERY_MORE: Par Pari's crates) */
  const more=typeof FINERY_MORE!=='undefined'?FINERY_MORE.filter(id=>UNLOCKS[id]):[];
  for(const [k,kind,title,hint] of rows){const ids=[...new Set([...Object.values(SHOP_IDS).flat(),...more])].filter(id=>UNLOCKS[id].k===kind);if(!ids.length)continue;
    /* the founder's badge is always worn (cz): nothing to choose, so it says so */
    if(k==='bg'&&mine.has('bg-founder')){body+=`<h3 class="sub-h">${title}</h3><p class="cz-fixed">${FOUNDER_PILL}<span class="hint">Always shown beside your nation’s name, as a thank-you for founding Edictum: on its card, in the map’s hover card, in Messages, on the region board and in the Assembly.</span></p>`;continue;}
    const none=k==='cd'?shopCardMini(n,''):k==='te'||k==='tb'?ctgLandSVG(n,{mini:1}):'<span class="cz-none">None</span>';
    body+=`<h3 class="sub-h">${title}</h3><p class="hint">${hint}</p><div class="cz-grid cz-g-${k}">${czTile(k,'',c[k],true,false,none,k==='cd'?'Classic':'None')}${ids.map(id=>czTile(k,id,c[k],mine.has(id),false,shopArt(id,n),UNLOCKS[id].n)).join('')}</div>`;}
  const pre=preHTML(n),seals=shopVip()&&S.mode==='world'?clubSealHTML(n,shopNow()):'';
  return `<section class="cz-sec" id="cz-sec-z"><h2 class="fs-l"><span class="fs-n">III</span>Finery</h2><p class="hint fs-hint">${anyHeld?'Finery from the Bureau of National Finery, yours to wear or not. Try on the rest: only you see it, and nothing is saved.':'Badges, card designs, a gilt edge for your land and more are in the Shop. Try any of them on here: only you see it, and nothing is saved. None of it adds prestige or power.'} <button type="button" class="linkish small" data-act="go" data-v="shop">Visit the Shop</button></p>${body}${seals}${pre}</section>`;
}
{const base=VIEWS_EXT.customise;VIEWS_EXT.customise=now=>{shopEnum(true);let h;try{h=base(now);}finally{shopEnum();}if(!S.nation||!/id="cz-sec-s"/.test(h))return h;
  return h+shopFineryHTML(S.nation);};}

/* ── trying finery on in Customise: the Shop's pieces appear among the locked ones, and a click shows one on the
   player's own nation, on this page only and saved nowhere, until it is taken off or the page is left ── */
const SHOP_FROM={winterpack:'the Winter Pack',founder:'the Founder’s Package',idpack:'the Nation Identity Card Pack',vip:'The Chancery Club’s collection',bfpack:'the Black Friday Pack',orpack:'the Old Republic Pack',sailpack:'the Age of Sail Pack',tulippack:'the Tulip Mania Pack',cbpack:'the Central Bank Pack',cartopack:'the Cartographer’s Pack',embpack:'Embassy Stationery',mayapack:'the Mayan Pack',afripack:'the African Kingdoms Pack',beastpack:'the Bestiary Pack',sparpack:'the Spartan Pack',valpack:'the Valentine’s Pack'};
czTile=(f=>function(k,id,cur,ok,isNew,inner,label,cls){
  if(ok||!shopIs(id)||!CZ_KIND[k])return f.apply(this,arguments);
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

