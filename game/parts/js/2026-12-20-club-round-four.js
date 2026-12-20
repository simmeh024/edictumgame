/* ───────── The Chancery Club, round four (the Club ideas of 20 December 2026) ─────────
   1   The founder's days ending: a letter five days before (what stays, what rests) with Stay a member, and the bell a day
       before. A founder who subscribes while the days run has the days left added to the first paid month: the server
       banks only those (functions/shop-core.js, FD_LEFT_FROM), and the page asks Paddle to move the next payment on by
       them (step fduse) once the payment is in, so no day is paid for twice.
   2   Pause for one or two months instead of cancelling (step pause); Don't pause and Come back now are step resume.
   3   A letter a month after a membership ends: what was kept, what joined the collection since, Rejoin.
   4   A first week's checklist for a new member on the main page.
   7   Chancery Cases: a members' story each month (step case; the stories are 2026-12-20-chancery-cases-text.js), and an
       epithet kept for a month decided in full (the catalogue's vip.cases).
   12  A letter on the Club's crest paper or with its gold seal opens with its wax breaking, once per letter.
   15  A preview of the Club on the player's own nation; 16 the Club card leads with three perks, the table behind a fold;
   18  a line by Join on cancelling, pausing and keeping what you choose.
   17  Which perks members use, told to the server once a day each (step perk; the admin portal's Shop statistics).
   None of it touches materials, gold, rare materials, timers, queue slots or units (docs/shop.md, Fair play). */
const CR4={pause:false,pv:false,fdAuto:false,busy:''};
function cr4Ls(k,d){try{const v=localStorage.getItem('edictum.club4.'+k+'.'+(S.uid||''));return v==null?d:JSON.parse(v);}catch(e){return d;}}
function cr4LsSet(k,v){try{localStorage.setItem('edictum.club4.'+k+'.'+(S.uid||''),JSON.stringify(v));}catch(e){}}

/* ── 17: a perk used, once a day each. The server counts the monthly pick, the seal, boxed advertisements and Chancery
   Cases itself; the first week's checklist (4) ticks off what it lists ── */
const CR4_WEEK=['pick','seal','preset','bureau','chronicle'],CR4_SERVER=['pick','seal','adbox','case'];
function cr4Today(k){return cr4Ls('perk',{})[k]===new Date().toISOString().slice(0,10);}
function cr4Perk(k){
  if(!S.uid||S.mode!=='world'||OBS||PV||!S.nation)return;
  if(k!=='preview'&&!shopMember())return;
  if(CR4_WEEK.includes(k)){const w=cr4Ls('week',{});if(!w[k]){w[k]=1;cr4LsSet('week',w);}}
  if(CR4_SERVER.includes(k)||cr4Today(k))return;
  const u=cr4Ls('perk',{});u[k]=new Date().toISOString().slice(0,10);cr4LsSet('perk',u);
  setTimeout(()=>{shopReq({step:'perk',k}).catch(()=>{});},0);
}
sbBureau=(f=>function(x,A){const h=f.apply(this,arguments);try{if(shopMember()&&(!S.statsFor||S.statsFor===myId()))cr4Perk('bureau');}catch(e){}return h;})(sbBureau);
VIEWS_EXT.chronicle=(f=>function(now){try{if(shopMember())cr4Perk('chronicle');}catch(e){}return f.apply(this,arguments);})(VIEWS_EXT.chronicle);
preSave=(f=>function(){try{if(shopMember())cr4Perk('preset');}catch(e){}return f.apply(this,arguments);})(preSave);
preApply=(f=>function(){try{if(shopMember())cr4Perk('preset');}catch(e){}return f.apply(this,arguments);})(preApply);
pstSave=(f=>function(){try{const L=PST_LOOKS[PST.look];if(L&&L.club&&pstMember())cr4Perk('poster');}catch(e){}return f.apply(this,arguments);})(pstSave);
cbBdOpen=(f=>function(reg){const r=f.apply(this,arguments);try{if(r!==false&&reg===CB_CH.id&&shopMember())cr4Perk('board');}catch(e){}return r;})(cbBdOpen);
shopSeal=(f=>function(){try{cr4Perk('seal');}catch(e){}return f.apply(this,arguments);})(shopSeal);
/* the desk past five, the queue past five, Club stationery chosen, anthem drafts past the free one: seen as the nation is saved */
COMMIT_HOOKS.push(n=>{try{
  if(!n||!S.uid||S.mode!=='world'||!shopMine(n)||!shopMember())return;
  if(!cr4Today('desk')&&Array.isArray(n.inbox)&&deskN(n.inbox)>CAP_BASE)cr4Perk('desk');
  if(!cr4Today('queue')&&bqWaiting(n,Date.now()).length>BQ_BASE)cr4Perk('queue');
  if(!cr4Today('paper')){const c=cz(n);if(c&&(c.lp==='lp-crest'||c.ls==='ls-gold'))cr4Perk('paper');}
  if(!cr4Today('anthem')&&Array.isArray(n.anthD)&&n.anthD.length>1)cr4Perk('anthem');
}catch(e){}});

/* ── 13, 16, 18: the Club card's plans, its three lead perks, and the line by Join ── */
function cr4Plan(){const q=shopSells('vipq'),y=shopSells('vipyear');return SHOP.plan==='year'&&y?'year':SHOP.plan==='quarter'&&q?'quarter':'month';}
const CR4_PLAN={month:{p:'vip',per:'a month',billed:'monthly',len:'month'},quarter:{p:'vipq',per:'every three months',billed:'every three months',len:'three months'},year:{p:'vipyear',per:'a year',billed:'yearly',len:'year'}};
function cr4PlanSeg(){
  const q=shopSells('vipq'),y=shopSells('vipyear');if(!q&&!y)return '';const k=cr4Plan();
  const b=(v,l)=>`<button type="button" class="seg-b${k===v?' on':''}" data-act="shop-plan" data-v="${v}" aria-pressed="${k===v}">${l}</button>`;
  return `<div class="seg shop-plan" role="group" aria-label="Billing">${b('month','Monthly · '+esc(shopPay('vip')))}${q?b('quarter','Every three months · '+esc(shopPay('vipq'))):''}${y?b('year',`Yearly · ${esc(shopPay('vipyear'))} <span class="shop-save">two months free</span>`):''}</div>`;
}
function cr4TrustHTML(cp){
  const l=SHOP.local&&SHOP.local.p&&SHOP.local.p[cp];
  return `<p class="hint cr4-trust">Cancel or pause it any time, here in the Shop · what you choose from the collection stays yours${l?` · ${esc(l)} ${CR4_PLAN[cr4Plan()].per} in your currency`:''}. Paddle shows the exact amount before you pay.</p>`;
}
function cr4LeadHTML(){
  const L=[['A piece a month, kept for good','Choose one look each paid month from the Club’s collection. Two new pieces join it every month.'],
    ['A seal beside your name','Wax while you are a member, then brass, silver, gold and the Grand seal as your months add up, each kept for good.'],
    cr4Cases().length?['A story each month','Chancery Cases: four chapters, one a week, each decided by you, and an epithet to keep for a month decided in full.']
      :['Room on your desk','Ten waiting edicts instead of five, arriving at the same pace as everyone’s.']];
  return `<ul class="cr4-lead">${L.map(([h,x])=>`<li><b>${esc(h)}</b><span>${esc(x)}</span></li>`).join('')}</ul><details class="shop-more cr4-all"><summary>Everything in the Club, beside free play</summary>${clubCompare()}</details>`;
}

/* ── 15: the Club on the player's own nation, before joining ── */
function cr4PreviewHTML(n,t){
  if(!n||OBS||PV||shopMember(t))return '';
  const btn=`<button type="button" class="linkish" data-act="cr4-pv" aria-pressed="${CR4.pv}">${CR4.pv?'Hide the preview':'Preview the Club on your own nation'}</button>`;
  if(!CR4.pv)return `<div class="row shop-row">${btn}</div>`;
  const held=new Set(Object.values(SHOP.doc&&SHOP.doc.picks||{})),pcs=clubOpenIds(t).filter(id=>!held.has(id)&&UNLOCKS[id]).slice(-4).map(id=>cap1(UNLOCKS[id].n));
  let flag='';try{flag=flagSVG(n.flag,'');}catch(e){flag='';}
  return `<div class="cr4-pv" role="region" aria-label="Preview: your nation as a member of the Chancery Club"><p class="eyebrow">A preview · nothing changes until you join</p>
    <p class="cr4-pv-name"><span class="cr4-pv-flag" aria-hidden="true">${flag}</span><b>${esc(fullName(n))}</b><span class="cr4-pv-seal" title="Chancery seal">${clubSealSVG('csl-member')}</span></p>
    <div class="cr4-pv-letter bub ${lpClass('lp-crest')}"${lpGlyph('lp-crest')}>${dmWaxN(n,'ls-gold')}<div class="dm-letter-from"><span>From the office of ${esc(n.name)}</span></div><p>Your letters on the Chancery’s crest paper, closed with its gold seal.</p></div>
    <ul class="cr4-pv-l"><li><b>${CAP_VIP}</b> edicts may wait on your desk (${CAP_BASE} now), arriving at the same pace</li><li><b>${BQ_CLUB}</b> works may wait in the construction queue (${BQ_BASE} now)</li>${pcs.length?`<li>To choose from this month: ${esc(list(pcs))}</li>`:''}</ul>
    <div class="row shop-row">${btn}</div></div>`;
}

/* ── 2: pausing instead of cancelling ── */
function cr4Sub(v){return !!v&&['month','quarter','year'].includes(v.plan);}
function cr4PauseHTML(v,on){
  if(!cr4Sub(v)||!on||S.mode!=='world'||SHOP.cached||v.status==='past_due')return '';
  if(v.pauseAt)return `<p class="hint cr4-pz">Your membership pauses on ${esc(shopDate(v.pauseAt))}, when the time you paid for ends${v.resumeAt?`, and carries on by itself on ${esc(shopDate(v.resumeAt))}`:''}. Nothing is charged while it is paused, and your months, seals and picks stay as they are.</p><div class="row shop-row"><button type="button" class="btn ghost" data-act="shop-resume"${SHOP.busy?' disabled':''}>${SHOP.busy==='resume'?'Changing it…':'Don’t pause'}</button></div>`;
  if(!CR4.pause)return `<div class="row shop-row"><button type="button" class="linkish" data-act="cr4-pause-open" aria-expanded="false">${v.cancelAt?'Pause for a month or two instead':'Pause for a month or two'}</button></div>`;
  const end=v.cancelAt||v.renews||v.until;
  return `<div class="cr4-pz-box" role="group" aria-labelledby="cr4-pz-h"><p id="cr4-pz-h"><b>Pause your membership</b></p><p class="hint">From ${esc(shopDate(end))}, when the time you paid for ends, for one or two months. Nothing is charged meanwhile and the Club’s perks rest; your months, seals and picks stay. It carries on by itself afterwards${v.cancelAt?', and your cancellation is taken back':''}, or come back sooner from here.</p>
    <div class="row shop-row"><button type="button" class="btn" data-act="cr4-pause" data-m="1"${SHOP.busy?' disabled':''}>${SHOP.busy==='pause'?'Pausing…':'Pause for a month'}</button><button type="button" class="btn ghost" data-act="cr4-pause" data-m="2"${SHOP.busy?' disabled':''}>Pause for two months</button><button type="button" class="linkish" data-act="cr4-pause-open" aria-expanded="true">Not now</button></div></div>`;
}
function cr4PausedHTML(v,on){
  return `<p class="shop-owned"><span class="chip">Paused</span> Your membership is paused${v.resumeAt?` until ${esc(shopDate(v.resumeAt))}, when it carries on by itself`:''}. Nothing is charged meanwhile, and your months, seals and picks stay as they are.</p>
    <div class="row shop-row"><button type="button" class="btn" data-act="shop-resume"${!on||SHOP.busy||S.mode!=='world'?' disabled':''}>${SHOP.busy==='resume'?'Coming back…':'Come back now'}</button></div><p class="hint">Coming back now starts a new paid ${CR4_PLAN[cr4Sub(v)?v.plan:'month'].len} today.</p>`;
}
async function cr4Pause(m){
  if(SHOP.busy||![1,2].includes(m))return;SHOP.busy='pause';SHOP.err='';render();
  try{const r=await shopReq({step:'pause',months:m});CR4.pause=false;toast(`Your membership pauses on ${shopDate(r&&r.pauseAt||Date.now())} and carries on by itself on ${shopDate(r&&r.resumeAt||Date.now())}. Nothing is charged in between.`);}
  catch(e){SHOP.err=shopErr(e);}finally{SHOP.busy='';render();}
}

/* ── 1 and 3: the Chancery's letters, each once (n.fde, n.wbl: the membership's end they were written for) ── */
function cr4FdEndDue(t){const v=shopVip(),n=S.nation;return !!(v&&v.plan==='founder'&&t<v.until&&v.until-t<=5*DAY&&n&&!n.npc&&n.fde!==v.until&&!OBS&&!PV&&!SHOP.cached&&SHOP.cfg&&SHOP.cfg.on);}
/* a paid membership or the founder's days, not a short prize or a gifted month */
function cr4WbDue(t){const v=shopVip(),n=S.nation;return !!(v&&['month','quarter','year','founder'].includes(v.plan)&&!shopMember(t)&&v.status!=='paused'&&v.status!=='past_due'&&t-v.until>=30*DAY&&t-v.until<60*DAY&&n&&!n.npc&&n.wbl!==v.until&&!OBS&&!PV&&!SHOP.cached&&SHOP.cfg&&SHOP.cfg.on);}
function cr4Picks(){return Object.values(SHOP.doc&&SHOP.doc.picks||{}).filter(id=>UNLOCKS[id]).map(id=>cap1(UNLOCKS[id].n));}
function cr4FdEndHTML(n,t){
  const v=shopVip(),days=Math.max(1,Math.ceil((v.until-t)/DAY)),picks=cr4Picks();
  return `<div class="fgf fd-letter cr4-letter" role="dialog" aria-modal="true" aria-labelledby="cr4l-h" aria-describedby="cr4l-d"><p class="eyebrow">The Chancery</p>
  <h2 class="h2" id="cr4l-h">Your days at the Chancery end on ${esc(shopDate(v.until))}</h2>
  <div id="cr4l-d" class="fd-letter-b"><p>The days of Chancery Club membership that came with your Founder’s Package end in ${days===1?'a day':days+' days'}.</p>
  <p><b>Yours to keep:</b> ${picks.length?esc(list(picks))+' from the collection, ':''}your saved presets (they still load), your National Chronicle to read, and every edict waiting on your desk.</p>
  <p><b>What rests when they end:</b> room for ${CAP_VIP} waiting edicts and ${BQ_CLUB} works in the queue (${CAP_BASE} each again, and nothing already waiting is lost), the Bureau’s dashboard of your own, a new piece each month, Club stationery, Chancery Cases and the seal beside your name.</p>
  <p>To stay a member, join before then: the days you have left are added to your first paid month, so no day is paid for twice.</p>
  <p class="fd-sign">With gratitude,<br><b>The Chancery</b></p></div>
  <div class="row fgf-row"><button type="button" class="btn" id="cr4l-go">Stay a member</button><button type="button" class="btn ghost" id="cr4l-close">Not now</button></div></div>`;
}
function cr4WbHTML(n,t){
  const v=shopVip(),picks=cr4Picks(),best=clubSealBest(v,t),since=clubDrops().filter(d=>d.from>v.until&&d.from<=t).flatMap(d=>d.ids).filter(id=>UNLOCKS[id]).map(id=>cap1(UNLOCKS[id].n));
  const c=cr4CaseNow(t),T=c&&CASE_TEXT[c.m];
  return `<div class="fgf fd-letter cr4-letter" role="dialog" aria-modal="true" aria-labelledby="cr4l-h" aria-describedby="cr4l-d"><p class="eyebrow">The Chancery</p>
  <h2 class="h2" id="cr4l-h">Your place at the Chancery is kept</h2>
  <div id="cr4l-d" class="fd-letter-b"><p>A month has passed since your membership of the Chancery Club ended on ${esc(shopDate(v.until))}.</p>
  <p><b>Still yours:</b> ${picks.length?esc(list(picks))+' from the collection, ':''}${best&&best!=='csl-member'&&SEAL_INFO[best]?'your '+esc(SEAL_INFO[best].n)+', ':''}your saved presets and your National Chronicle.</p>
  ${since.length?`<p><b>New in the collection since:</b> ${esc(list(since))}.</p>`:''}
  ${T?`<p><b>This month’s Chancery Case:</b> “${esc(T.t)}”, a story in four chapters that members decide.</p>`:''}
  <p>Should you wish to return, your months so far still count towards your seals.</p>
  <p class="fd-sign">With our regards,<br><b>The Chancery</b></p></div>
  <div class="row fgf-row"><button type="button" class="btn" id="cr4l-go">See the Chancery Club</button><button type="button" class="btn ghost" id="cr4l-close">Not now</button></div></div>`;
}
function cr4LetterShow(k){
  if(document.getElementById('cr4l')||!S.nation)return;const t=shopNow();
  const el=document.createElement('div');el.id='cr4l';el.className='fgf-bg';el.dataset.k=k;el.innerHTML=k==='fd'?cr4FdEndHTML(S.nation,t):cr4WbHTML(S.nation,t);document.body.appendChild(el);
  const b=document.getElementById('cr4l-go');if(b)b.focus();
}
function cr4LetterClose(){
  const el=document.getElementById('cr4l');if(!el)return;const f=el.dataset.k==='fd'?'fde':'wbl';el.remove();
  const n=S.nation,v=shopVip();if(n&&v&&n[f]!==v.until){const m=clone(n);m[f]=v.until;commit(m);}quietRender();
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#cr4l-go,#cr4l-close');if(!b)return;const to=b.id==='cr4l-go';cr4LetterClose();if(to){SHOP.f='club';SHOP.dr='vip';go('shop');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('cr4l'))cr4LetterClose();});
setInterval(()=>{try{
  if(document.getElementById('cr4l')||document.querySelector('.fgf-bg')||document.getElementById('m50')||document.getElementById('m100')||document.getElementById('m200')||SHOP.open||SHOP.wait
    ||navigator.webdriver&&!window.EDICTUM_CR4||document.hidden||tabPassive||regBlocked()||S.moving||S.db&&!RCTRL.ready)return;
  const t=shopNow();if(cr4FdEndDue(t))cr4LetterShow('fd');else if(cr4WbDue(t))cr4LetterShow('wb');}catch(e){}},3000);
NORM_HOOKS.push((n,d)=>{if(d&&Number.isFinite(d.fde))n.fde=d.fde;if(d&&Number.isFinite(d.wbl))n.wbl=d.wbl;});
/* the bell, the day before the founder's days end */
NOTIF_SOURCES.push((n,now)=>{if(n!==S.nation)return [];const v=shopVip();if(!v||v.plan!=='founder'||now>=v.until||v.until-now>DAY)return [];
  return [{t:v.until-DAY,k:'club4',kl:'The Chancery Club',go:'shop',txt:`Your founder’s days at the Chancery end tomorrow, ${shopDate(v.until)}. To stay a member, join from the Shop: the days you have left are added to your first paid month.`}];});
/* a founder who joined while the days ran: once the payment is in, the next payment moves on by the days left (step fduse) */
setInterval(()=>{try{const f=fdOf();if(!f||!f.bank||!f.ss||CR4.fdAuto||SHOP.busy||SHOP.cached||S.mode!=='world'||document.hidden)return;CR4.fdAuto=true;fdUse();}catch(e){}},4000);

/* ── 4: the first week, and 7: a chapter waiting, on the main page ── */
function cr4HomeHTML(now){if(OBS||PV||!S.nation||!shopMember(now))return '';return cr4WeekHTML(now)+cr4CaseCard(now);}
NATION_SECTIONS.push(nvTag('overview',(x,now)=>{try{return cr4HomeHTML(shopNow());}catch(e){return '';}},'club'));
function cr4WeekHTML(now){
  const v=shopVip();if(!v||!v.from||now-v.from>=7*DAY)return '';
  const w=cr4Ls('week',{});if(w.hide)return '';
  const picks=SHOP.doc&&SHOP.doc.picks||{};
  const it=[['Choose this month’s piece from the Club’s collection',Object.keys(picks).length>0,'data-act="cr4-go-club"'],
    ['Choose how your Chancery seal shows',!!w.seal||!!(SHOP.doc&&typeof SHOP.doc.seal==='string'),'data-act="cr4-go-club"'],
    ['Save a design preset in Customise',!!w.preset,'data-act="go" data-v="customise"'],
    ['Open your own dashboard in the Bureau of Statistics',!!w.bureau,`data-act="st-open" data-id="${esc(myId())}" data-k="bureau"`],
    ['Read your National Chronicle',!!w.chronicle,'data-act="go" data-v="chronicle"']];
  const done=it.filter(x=>x[1]).length;
  return `<section class="card cr4-week" aria-labelledby="cr4w-h"><div class="cr4-week-hd"><h2 class="h3" id="cr4w-h">Your first week in the Chancery Club</h2><span class="chip${done===it.length?' ok':''}">${done} of ${it.length}</span></div>
    <ul class="cr4-week-l">${it.map(([l,d,a])=>`<li class="${d?'done':''}"><span class="cr4-tick" aria-hidden="true">${d?'✓':''}</span>${d?`<span>${esc(l)}</span><span class="sr"> (done)</span>`:`<button type="button" class="linkish" ${a}>${esc(l)}</button>`}</li>`).join('')}</ul>
    <div class="row"><button type="button" class="linkish small" data-act="cr4-week-hide">Hide this list</button></div></section>`;
}

/* ── 7: Chancery Cases. The calendar is the server's (shop-core.js caseOpens, caseCloses): chapter ch opens ch weeks
   after the 1st of its month (00:00 UTC), and a case stays open until five weeks after its month ends ── */
function cr4Cases(){const v=clubVipCat();return (v&&Array.isArray(v.cases)?v.cases:[]).filter(c=>c&&/^\d{4}-\d{2}$/.test(c.m)&&c.ch>0);}
function cr4CaseOpens(c,ch){const [y,m]=c.m.split('-').map(Number);return Date.UTC(y,m-1,1)+ch*7*DAY;}
function cr4CaseCloses(c){const [y,m]=c.m.split('-').map(Number);return Date.UTC(y,m,1)+clubGrace();}
function cr4CaseAns(c,d){const a=(d||SHOP.doc||{}).cases,x=a&&a[c.m],out=[];if(Array.isArray(x))for(const o of x){if(out.length>=c.ch||![0,1,2].includes(o))break;out.push(o);}return out;}
function cr4CaseNow(t){return cr4Cases().filter(c=>cr4CaseOpens(c,0)<=t&&t<cr4CaseCloses(c)).pop()||null;}
function cr4CaseWaiting(t){return cr4Cases().find(c=>{const a=cr4CaseAns(c);return a.length<c.ch&&t<cr4CaseCloses(c)&&cr4CaseOpens(c,a.length)<=t;})||null;}
function cr4Month(c){const [y,m]=c.m.split('-').map(Number);try{return new Date(Date.UTC(y,m-1,1)).toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});}catch(e){return c.m;}}
/* the epithets a decided month keeps, for shopHeld (the server's caseKeeps) */
function cr4Keeps(d){return cr4Cases().filter(c=>c.keep&&UNLOCKS[c.keep]&&cr4CaseAns(c,d).length>=c.ch).map(c=>c.keep);}
function cr4CaseCard(now){
  const c=cr4CaseWaiting(now);if(!c)return '';const a=cr4CaseAns(c);
  return `<section class="card cr4-case-card" aria-label="Chancery Cases"><p class="eyebrow">Chancery Cases · ${esc(cr4Month(c))}</p><p>${a.length?`Chapter ${a.length+1} of ${c.ch} is waiting for your decision.`:'A new case has opened at the Chancery: four chapters, one each week, decided by you.'}</p><div class="row"><button type="button" class="btn ghost sm" data-act="go" data-v="cases">${a.length?'Read the next chapter':'Open the case'}</button></div></section>`;
}
EXT_PAGES.push('cases');NAV_LABELS.cases='Chancery Cases';
/* its icon in the menu: a case file closed with a seal */
NAV_ICONS.cases=NAV_SVG('<path d="M3.5 7v11a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5V9.5A1.5 1.5 0 0 0 19 8h-7.2L9.9 5.5H5A1.5 1.5 0 0 0 3.5 7Z"/><circle cx="12" cy="14" r="2.6"/><path d="m10.6 16.2-.9 2.3M13.4 16.2l.9 2.3"/>');VIEWS_EXT.cases=now=>cr4CasesView(now||Date.now());
/*@lazy-view*/
function cr4CasesView(now){
  const t=shopNow(),member=shopMember(t),open=cr4Cases().filter(c=>cr4CaseOpens(c,0)<=t&&CASE_TEXT[c.m]).reverse();
  const head=`<header class="page-h cr4-cases-h"><p class="eyebrow">The Chancery Club</p><h1 class="h1">Chancery Cases</h1><p class="lede">Each month the Chancery brings its members a case: four chapters, one opening each week from the first of the month, and three ways to decide each. Your decisions change the story, not your nation: nothing here pays, costs or moves anything in the game. Decide a month in full to keep its epithet.</p></header>`;
  const join=member?'':`<div class="card cr4-join"><p>${shopVip()?'Rejoin':'Join'} the Chancery Club to decide each chapter.</p><div class="row"><button type="button" class="btn" data-act="cr4-go-club">See the Chancery Club</button></div></div>`;
  const next=cr4Cases().find(c=>cr4CaseOpens(c,0)>t);
  const body=open.length?open.map((c,i)=>cr4CaseHTML(c,t,member,i===0)).join(''):`<p class="hint">The first case opens on ${esc(shopDate(next?cr4CaseOpens(next,0):t))}.</p>`;
  return `<div class="cr4-cases">${head}${join}${body}</div>`;
}
function cr4CaseHTML(c,t,member,first){
  const T=CASE_TEXT[c.m],a=cr4CaseAns(c),closed=t>=cr4CaseCloses(c),done=a.length>=c.ch,keep=UNLOCKS[c.keep]?UNLOCKS[c.keep].n:'';
  const chs=T.ch.slice(0,c.ch).map((h,i)=>{
    if(i<a.length){const o=h.o[a[i]];return `<li class="cr4-ch done"><h3 class="h3">${i+1}. ${esc(h.h)}</h3><p>${esc(h.x)}</p><p class="cr4-chose"><span class="chip ok">You chose</span> ${esc(o[0])}</p><p class="cr4-out">${esc(o[1])}</p></li>`;}
    if(i!==a.length||closed)return '';
    const opens=cr4CaseOpens(c,i);
    if(t<opens)return `<li class="cr4-ch wait"><h3 class="h3">${i+1}. A chapter to come</h3><p class="hint">It opens on ${esc(shopDate(opens))}.</p></li>`;
    if(!member)return `<li class="cr4-ch"><h3 class="h3">${i+1}. ${esc(h.h)}</h3><p>${esc(h.x)}</p><ul class="cr4-opts cr4-locked">${h.o.map(o=>`<li>${esc(o[0])}</li>`).join('')}</ul><p class="hint">Members of the Chancery Club decide each chapter.</p></li>`;
    return `<li class="cr4-ch now"><h3 class="h3">${i+1}. ${esc(h.h)}</h3><p>${esc(h.x)}</p><div class="cr4-opts" role="group" aria-label="Your decision">${h.o.map((o,k)=>`<button type="button" class="btn ghost" data-act="cr4-ans" data-m="${esc(c.m)}" data-ch="${i}" data-o="${k}"${CR4.busy||S.mode!=='world'?' disabled':''}>${esc(o[0])}</button>`).join('')}</div></li>`;
  }).join('');
  const foot=done?`<p class="cr4-close">${esc(T.c)}</p>${keep?`<p class="hint">You keep the epithet “${esc(keep)}”: wear it from Customise.</p>`:''}`
    :closed?`<p class="hint">This case closed on ${esc(shopDate(cr4CaseCloses(c)-1))}.</p>`
    :keep?`<p class="hint">Decide all ${c.ch} chapters by ${esc(shopDate(cr4CaseCloses(c)-1))} to keep the epithet “${esc(keep)}”.</p>`:'';
  const inner=`<p class="lede">${esc(T.i)}</p><ol class="cr4-chs">${chs}</ol>${foot}`;
  return first?`<section class="card cr4-case" aria-labelledby="cr4c-${esc(c.m)}"><p class="eyebrow">${esc(cr4Month(c))}</p><h2 class="h2" id="cr4c-${esc(c.m)}">${esc(T.t)}</h2>${inner}</section>`
    :`<details class="card cr4-case"><summary><b>${esc(T.t)}</b> · ${esc(cr4Month(c))}${done?' · decided':''}</summary>${inner}</details>`;
}
async function cr4Answer(m,ch,o){
  if(CR4.busy||S.mode!=='world')return;CR4.busy='case';render();
  try{const r=await shopReq({step:'case',m,ch,o});
    if(SHOP.doc&&r&&Array.isArray(r.answers))SHOP.doc.cases={...(SHOP.doc.cases||{}),[m]:r.answers};
    const c=cr4Cases().find(x=>x.m===m),u=c&&UNLOCKS[c.keep];
    if(r&&r.done)toast(u?{m:`Case decided. ${cap1(u.n)} is yours to keep: find it in Customise.`,links:[{kind:'unlock',id:c.keep}]}:'Case decided.');}
  catch(e){toast(shopErr(e));}finally{CR4.busy='';render();}
}

/* ── 12: a letter sealed with the Club's wax: the seal breaks as the letter is first shown (once per letter, on this
   device; letters of the last week; not with reduced motion) ── */
function dmSealSpan(m,P){
  const now=Date.now();if(!m||m.mine||m.npc||isOffice(m.from)||!(P.lp==='lp-crest'||P.ls==='ls-gold')||now-m.t>7*DAY)return '';
  const key=m.from+':'+m.t,o=cr4Ls('sealed',{});if(o[key])return '';
  o[key]=now;for(const k of Object.keys(o))if(now-o[k]>14*DAY)delete o[k];cr4LsSet('sealed',o);
  try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return '';}catch(e){}
  const x=dmFind(m.from);return `<span class="cr4-wax${P.ls==='ls-gold'?' gold':''}" aria-hidden="true"><i>${esc(String(x&&x.n&&x.n.name||'?').charAt(0))}</i></span>`;
}

document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="cr4-"]');if(!el)return;const a=el.dataset.act;
  if(a==='cr4-pause-open'){CR4.pause=!CR4.pause;render();}
  else if(a==='cr4-pause')cr4Pause(+el.dataset.m);
  else if(a==='cr4-pv'){CR4.pv=!CR4.pv;if(CR4.pv)cr4Perk('preview');render();}
  else if(a==='cr4-week-hide'){const w=cr4Ls('week',{});w.hide=1;cr4LsSet('week',w);render();}
  else if(a==='cr4-go-club'){SHOP.f='club';SHOP.dr='vip';go('shop');}
  else if(a==='cr4-ans')cr4Answer(el.dataset.m,+el.dataset.ch,+el.dataset.o);
});
