/* ───────── the Foreign Exchange Bureau redrawn (13 December 2026) ─────────
   The page had grown to eleven sections in one column, 6,100 px on a desktop and 9,600 px on a phone, and in a 1024 px
   window its first card fell apart: the prestige column ran one letter to a line, because its breakpoints read the
   window's width and forgot the sidebar. Redrawn from the owner's picks (ideas 1-13, 17 and 20 of 13 December):
   - three tabs, Your currency, Markets and Records; the open one is in the address (#exchange/markets) and only it is
     built (FXB_TABS);
   - a strip under the title: today's rate, its change, the prestige badge, the rank and the time to the next rates,
     held at the top of the window on wide screens (fxbTicker);
   - on phones, jump links to the open tab's sections (fxbJump);
   - the first card rebuilt: the note, the rate with its last 30 days, prestige with the ladder of five
     classifications, and the job's published factor scores as bars with their weights (fxbHero, fxbLadder, fxbBars);
   - The X at work as four figures with where to change each, the six monetary laws and the policy signals as a
     timeline (cuConnections, in the currency part);
   - the gold vault, tourists and migrants and the currency union as three cards, one figure each, that open
     (fxbLevers);
   - one table of currencies instead of a ranking and a directory of the same rows (cuDirectory); a currency's name
     opens a side panel with its note, figures, last 30 days and factors (fxbPanel);
   - the converter and the chart in one card (fxbPair).
   Every card lays itself out by its own width (container queries in css/2026-12-13-fx-bureau-redesign.css), not the
   window's. Names, designs and purchases still move nothing; nothing here writes a record. */
const FXB_TABS=[['yours','Your currency'],['markets','Markets'],['records','Records']];
/* tab: the open tab; want: the tab a link asked for; lever: the open card of the three (vault, travel, union);
   panel: the currency whose side panel is open */
const FXB={tab:'yours',want:'',lever:'',panel:''};
const FXB_JUMPS={yours:[['fxb-hero','Today'],['fxb-work','Policy'],['fxb-levers','Gold, travel and union']],markets:[['fxb-pair','Convert and compare'],['fxb-table','All currencies']],records:[['fxb-miles','Milestones'],['fxb-how','How it works']]};

/* the page under the title, for a nation with finance open and a publication to show */
function fxbPage(n,mc,me0,rows,rated,now){
  if(!FXB_TABS.some(t=>t[0]===FXB.tab))FXB.tab='yours';
  const T=FXB.tab;let body;
  if(T==='markets')body=fxbPair(rows)+cuDirectory(rows,mc,me0);
  else if(T==='records')body=cuMiles()+cuHow();
  else body=fxbHero(n,mc,me0)+cuConnections(n,me0,now)+fxbLevers(n,me0,now);
  return fxbTicker(n,mc,me0,rated,now)+fxbTabBar(T,now)+fxbJump(T)+body+fxbPanel(rows,mc,me0);
}

/* ── the strip under the title ── */
function fxbDur(ms){const m=Math.max(1,Math.ceil(ms/60000)),h=Math.floor(m/60),r=m%60;return h?(r?`${h} h ${r} min`:`${h} h`):`${r} min`;}
/* the job publishes shortly after midnight UTC; until today's rates arrive the strip says so */
function fxbNext(now){
  const P=CU.pub,today=new Date(now).toISOString().slice(0,10);
  if(P&&P.day<today)return 'Today’s rates are on their way';
  return 'Next rates after midnight UTC, in '+fxbDur(Math.ceil((now+1)/DAY)*DAY-now);
}
function fxbTicker(n,c,e,rated,now){
  const P=CU.pub,meta=`<span class="fxb-tk-m">Rates of ${esc(fmtDate(Date.parse(P.day+'T12:00:00Z')))} · ${rated.length} currencies</span>`,nx=`<span class="fxb-tk-n" data-fxb-cd="1">${esc(fxbNext(now))}</span>`;
  const own=`<span class="fxb-tk-c">${cuFlag(n,'')}<b>${esc(c.cd)}</b></span>`;
  if(!e)return `<div class="fxb-tick" id="fxb-tick" role="group" aria-label="Today at the Bureau">${own}<span class="hint">Rated from the next publication</span>${meta}${nx}</div>`;
  return `<div class="fxb-tick" id="fxb-tick" role="group" aria-label="Today at the Bureau">${own}
    <span class="fxb-tk-v">1 ${esc(c.cd)} = <b>${esc(cuFig(e.v,c.nf))}</b> <span class="hint">standard units</span></span>
    <span class="fxb-tk-d ${cuCls(e.d1)}">${cuPct(e.d1)} <span class="hint">today</span></span>
    ${cuBadge(e.p)}<span class="fxb-tk-r">${esc(cuOrd(e.r))} of ${Object.keys(P.n).length}</span>${meta}${nx}</div>`;
}
/* the countdown keeps time while the page is open (a timer of its own: the game's tick has no wrappers after it) */
setInterval(()=>{try{if(S.view!=='exchange')return;const el=document.querySelector('[data-fxb-cd]');if(!el)return;const t=fxbNext(Date.now());if(el.textContent!==t)el.textContent=t;}catch(e){}},30000);

/* ── the tabs ── */
/* currency unions offered to this nation and not yet answered (as cuUnionHTML lists them) */
function fxbOffers(now){try{const me=myId(),out=[];if(cuIssuerOf(me))return out;for(const [id,r] of tradeDocs())if(id!==me&&r.cuo&&Number.isFinite(r.cuo[me])&&now-r.cuo[me]<CU_UN_OFFER)out.push(id);return out;}catch(e){return [];}}
function fxbTabBar(T,now){
  let wait=false;try{wait=fxbOffers(now).length>0||!!cuCounterfeit(myId(),S.nation,now);}catch(e){}
  return `<div class="gv-tabs fxb-tabs" id="fxb-tabs" role="tablist" aria-label="Foreign Exchange Bureau">${FXB_TABS.map(([k,l])=>`<button type="button" role="tab" id="fxb-tab-${k}" class="gv-tab fxb-tab${k===T?' on':''}" data-act="fxb-tab" data-v="${k}" aria-selected="${k===T}" tabindex="${k===T?0:-1}">${l}${k==='yours'&&T!=='yours'&&wait?'<i class="gv-dot" aria-hidden="true"></i><span class="u-sr">, something is waiting</span>':''}</button>`).join('')}</div>`;
}
function fxbJump(T){return `<nav class="fxb-jump" aria-label="Jump to section">${(FXB_JUMPS[T]||[]).map(([id,l])=>`<button type="button" class="fxb-chip" data-act="ux-section-jump" data-id="${id}">${l}</button>`).join('')}</nav>`;}

/* ── the first card: the note, the rate, prestige, and what moves them ── */
const FXB_VL={prod:'Productivity',gro:'Growth',stab:'Stability and confidence',trade:'Trade',dev:'Development'};
const FXB_PL={econ:'Economic stability',gov:'Stable government',vol:'A steady rate',trade:'Trade',prod:'Productivity',mon:'Monetary credibility'};
/* one list of factor scores (0 to 100) with their weights; the strongest and the weakest are marked */
function fxbBarList(sc,lab,wt,title,cls){
  const ks=Object.keys(lab).filter(k=>isFinite(sc[k]));if(!ks.length)return '';
  const hi=ks.reduce((a,k)=>sc[k]>sc[a]?k:a,ks[0]),lo=ks.reduce((a,k)=>sc[k]<sc[a]?k:a,ks[0]),two=hi!==lo;
  return `<div class="fxb-bars ${cls}"><p class="lbl">${title}</p><ul>${ks.map(k=>{const v=clamp(+sc[k],0,100),m=two&&k===hi?'hi':two&&k===lo?'lo':'';
    return `<li class="${m}"><span class="fxb-bl">${esc(lab[k])} <i>${wt[k]}%</i>${m?`<span class="u-sr">, ${m==='hi'?'the strongest':'the weakest'}</span>`:''}</span><span class="fxb-bt" aria-hidden="true"><i style="width:${v.toFixed(1)}%"></i></span><b>${Math.round(v)}</b></li>`;}).join('')}</ul></div>`;
}
function fxbBars(e){
  if(!e)return '';const a=fxbBarList(cuF(e),FXB_VL,CU_VW,'What sets the value','val'),b=fxbBarList(cuG(e),FXB_PL,CU_PW,'What builds trust','pre');
  return a||b?`<div class="fxb-bars2">${a}${b}<p class="hint fxb-bars-n">Today’s scores out of 100, as the Bureau published them; the figure beside each is its weight.</p></div>`:'';
}
/* a currency's value over its last days, from its history (read once a session, when shown); the days count back
   from the publication's */
function fxbSpark(id,days){
  const h=cuHist(id);if(h===null)return S.db&&S.mode!=='local'?'<div class="fxb-spark wait" aria-hidden="true"></div>':'';
  const pd=Date.parse(((CU.pub&&CU.pub.day)||'')+'T12:00:00Z');if(!isFinite(pd))return '';
  const from=new Date(pd-days*DAY).toISOString().slice(0,10),pts=(h||[]).filter(p=>p.d>=from&&p.v>0);if(pts.length<2)return '';
  const ys=pts.map(p=>p.v),lo=Math.min(...ys),hi=Math.max(...ys),X=i=>(i/(pts.length-1)*200).toFixed(1),Y=y=>(46-(y-lo)/((hi-lo)||1)*40).toFixed(1);
  const d=pts.map((p,i)=>(i?'L':'M')+X(i)+' '+Y(p.v)).join(''),ch=(pts[pts.length-1].v/pts[0].v-1)*100;
  return `<figure class="fxb-spark ${cuCls(ch)}"><svg viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L200 50L0 50Z" class="fxb-sa"/><path d="${d}" class="fxb-sl" vector-effect="non-scaling-stroke"/></svg><figcaption>The last ${Math.min(days,pts.length-1)} ${Math.min(days,pts.length-1)===1?'day':'days'}: <span class="${cuCls(ch)}">${cuPct(ch)}</span></figcaption></figure>`;
}
/* prestige on the ladder of the five classifications, with the way to the next one */
function fxbLadder(e){
  const p=clamp(+e.p||0,0,100),t=cuTier(p),nx=t<4?(t+1)*20-p:0,pt=e.pt!=null&&isFinite(e.pt)?clamp(+e.pt,0,100):null;
  const tgt=pt!=null&&Math.abs(pt-p)>0.5?`<i class="fxb-lt" style="left:${pt.toFixed(1)}%"></i>`:'';
  return `<div class="fxb-ladder"><div class="fxb-lr" aria-hidden="true"><i class="fxb-lm" style="left:${p.toFixed(1)}%"></i>${tgt}</div>
    <ol class="fxb-ls" aria-label="The five classifications">${CU_TIERS.map((nm,i)=>`<li class="${i===t?'on':''}"${i===t?' aria-current="true"':''}>${esc(nm)}</li>`).join('')}</ol>
    <p class="fxb-ln">${t<4?`<b>${fmt1(nx).replace(/\.0$/,'')} ${Math.abs(nx-1)<0.05?'point':'points'}</b> to ${esc(CU_TIERS[t+1])}`:'The highest classification'}${pt!=null&&pt>p+0.5?` · rising towards ${Math.round(pt)}`:pt!=null&&pt<p-0.5?` · drifting towards ${Math.round(pt)}`:''}</p></div>`;
}
const fxbChg=e=>`<p class="fxb-chg"><span class="fxb-c ${cuCls(e.d1)}">${cuPct(e.d1)} <small>today</small></span><span class="fxb-c ${cuCls(e.d7)}">${cuPct(e.d7)} <small>7 days</small></span><span class="fxb-c ${cuCls(e.d30)}">${cuPct(e.d30)} <small>30 days</small></span></p>`;
function fxbHero(n,c,e){
  const art=`<div class="fxb-art">${cuNoteSVG(n,c,{cls:'cu-note-md'})}<button class="linkish small" data-act="go" data-v="customise" data-cu-jump="1">Redesign the ${esc(c.nm)}</button></div>`;
  const nm=`<p class="eyebrow">Your currency</p><h2 class="h2">The ${esc(c.nm)} <span class="cu-code">${esc(c.cd)}</span></h2>`;
  if(!e)return `<section class="section paper fxb-card fxb-hero cu-yours" id="fxb-hero"><div class="fxb-top">${art}<div class="fxb-head">${nm}<p class="cu-why">The ${esc(c.nm)} is registered with the Bureau. Its first official rate and prestige rating arrive with the next daily publication.</p></div></div></section>`;
  const sd=e.sd!=null?e.sd:null;
  return `<section class="section paper fxb-card fxb-hero cu-yours" id="fxb-hero"><div class="fxb-top">${art}
    <div class="fxb-head">${nm}<p class="lbl">Exchange value</p><p class="cu-big">1 ${esc(c.cd)} = ${esc(cuFig(e.v,c.nf))} <span class="cu-unit">${esc(cuUnit())}s</span></p>${fxbChg(e)}${fxbSpark(myId(),30)}</div></div>
    <div class="fxb-twin">
      <div class="cu-val fxb-val"><p class="cu-mrow"><span class="lbl">Economic strength</span>${cuMeter(e.s,'Economic strength')}<b>${Math.round(e.s)}</b></p><p class="cu-why">${cuWhyValue(c,e)}</p></div>
      <div class="cu-pre fxb-pre"><p class="lbl">Currency Prestige</p><div class="fxb-pre-h">${cuBadge(e.p,{big:1})}<p><b>${esc(cuOrd(e.r))}</b> most trusted of ${Object.keys(CU.pub.n).length} in ${esc(REGION)}<br><span class="${cuCls(e.p7)}">${cuPts(e.p7)} in 7 days</span>${sd!=null?` · day-to-day swing ${fmt1(sd)}%`:''}</p></div>
        ${fxbLadder(e)}<p class="cu-why">${cuWhyPrestige(c,e,n)}</p></div>
    </div>${fxbBars(e)}</section>`;
}

/* ── the gold vault, tourists and migrants, and the currency union: three cards that open ── */
function fxbLevers(n,e,now){
  const cards=[],L=FXB.lever;
  try{const v=cuVaultBars(n),bank=cuVaultBank(n,now),pts=cuVaultPts(n,now);
    cards.push(['vault','The gold vault',bank||v?`${v} of ${FXV_MAX} bars`:'Closed',bank?`+${pts} monetary credibility`:v?'Counts for nothing without a Central Bank':'Opens with a Central Bank',`<span class="fxb-mini" aria-hidden="true"><i style="width:${(v/FXV_MAX*100).toFixed(1)}%"></i></span>`,!!S.fxvMsg]);}catch(er){}
  try{const t=fxTravel(e,n.s&&n.s.tour),s=e?clamp(+e.s||0,0,100):50;
    cards.push(['travel','Tourists and migrants',!e?'No rate yet':t.w>0?`${fmtAmt(fxTouristGoods(n))} goods a day`:t.m>0?`+${fmt1(t.pull)} appeal to migrants`:'Neither',!e?'Both begin with the first rate':t.w>0?`Tourist arrivals +${Math.round((t.arr-1)*100)}%`:t.m>0?'Migrants come for its wages':'At a strength of exactly 50',
      `<span class="fxb-scale" aria-hidden="true"><i style="left:${s.toFixed(1)}%"></i></span><span class="fxb-scale-l" aria-hidden="true"><span>Tourists</span><span>Migrants</span></span>`,false]);}catch(er){}
  try{const me=myId(),u=cuIssuerOf(me),mem=cuMembers(me),off=fxbOffers(now).length;
    cards.push(['union','Currency union',u?`Uses ${nameOf(u)}’s currency`:mem.length?`${mem.length} ${mem.length===1?'nation uses':'nations use'} yours`:'Not in a union',
      off?`${off} ${off===1?'offer':'offers'} waiting`:mem.length?`+${Math.min(CU_UN_TOP,mem.length*CU_UN_BONUS)} prestige`:u?'It can be withdrawn at any moment':'Lend your currency, or adopt another','',off>0||!!S.cuMsg]);}catch(er){}
  if(!cards.length)return '';
  let open='';try{open=L==='vault'?fxVaultHTML(n,now):L==='travel'?fxTravelHTML(n,e):L==='union'?cuUnionHTML(n,e,now):'';}catch(er){open='';}
  return `<section class="section paper fxb-card fxb-levers" id="fxb-levers"><h2 class="h2">Gold, travel and union</h2>
    <div class="fxb-lev-g">${cards.map(([k,t,fig,sub,viz,dot])=>`<button type="button" class="fxb-lever${L===k?' on':''}" data-act="fxb-lever" data-v="${k}" aria-expanded="${L===k}" aria-controls="fxb-drawer"><span class="fxb-lv-t">${t}${dot?'<i class="gv-dot" aria-hidden="true"></i><span class="u-sr">, needs a look</span>':''}</span><span class="fxb-lv-f">${esc(fig)}</span>${viz}<span class="fxb-lv-s">${esc(sub)}</span><span class="fxb-lv-o" aria-hidden="true">${L===k?'Close':'Open'}</span></button>`).join('')}</div>
    <div class="fxb-drawer" id="fxb-drawer">${open}</div></section>`;
}

/* ── Markets: the converter and the chart in one card ── */
function fxbPair(rows){
  return `<section class="section paper fxb-card fxb-pair" id="fxb-pair"><h2 class="h2">Convert and compare</h2><div class="fxb-pair-g">
    <div class="cu-conv fxb-pair-c"><h3 class="lbl-h">Convert</h3>${cuConvForm(rows)}</div><div class="cu-hist fxb-pair-h">${cuHistBody(rows)}</div></div></section>`;
}

/* ── a currency's side panel ── */
function fxbPanel(rows,mc,me0){
  if(!FXB.panel)return '';const me=myId(),r=rows.find(r=>(r.x.me?me:r.x.id)===FXB.panel);if(!r){FXB.panel='';return '';}
  const e=r.e,c=r.c,n=r.x.n,mine=!!r.x.me,id=mine?me:r.x.id,rt=e&&me0&&!mine?cuRate(e.v,me0.v):null;
  const figs=e?`<p class="lbl">Exchange value</p><p class="cu-big">1 ${esc(c.cd)} = ${esc(cuFig(e.v,c.nf))} <span class="cu-unit">${esc(cuUnit())}s</span></p>
    ${rt?`<p class="fxb-pn-r">1 ${esc(c.cd)} = <b>${esc(cuFig(rt,mc.nf))} ${esc(mc.cd)}</b> · 1 ${esc(mc.cd)} = ${esc(cuFig(1/rt,c.nf))} ${esc(c.cd)}</p>`:''}${fxbChg(e)}${fxbSpark(id,30)}
    <p class="lbl fxb-pn-l">Currency Prestige</p><div class="fxb-pre-h">${cuBadge(e.p,{big:1})}<p><b>${esc(cuOrd(e.r))}</b> most trusted of ${Object.keys(CU.pub.n).length}<br><span class="${cuCls(e.p7)}">${cuPts(e.p7)} in 7 days</span>${e.sd!=null?` · swing ${fmt1(e.sd)}%`:''}</p></div>${fxbLadder(e)}${fxbBars(e)}`
    :`<p class="hint">The ${esc(c.nm)} is rated from the next daily publication.</p>`;
  const acts=mine?`<button type="button" class="btn ghost" data-act="fxb-tab" data-v="yours">Your currency in full</button>`
    :`<button type="button" class="btn" data-act="visit" data-id="${esc(id)}">Visit ${esc(n.name)}</button><button type="button" class="btn ghost" data-act="trade-go" data-id="${esc(id)}">Propose a trade</button>${e&&me0?`<button type="button" class="btn ghost" data-act="fxb-cmp" data-id="${esc(id)}">Compare with yours</button>`:''}`;
  return `<div class="fxb-scrim" data-act="fxb-close" aria-hidden="true"></div><div class="fxb-pn" id="fxb-pn" role="dialog" aria-modal="true" aria-labelledby="fxb-pn-h" tabindex="-1">
    <div class="fxb-pn-top"><p class="eyebrow">${mine?'Your currency':esc(n.name)+(r.x.npc?' · computer-run':'')}</p><button type="button" class="fxb-x" data-act="fxb-close" aria-label="Close">×</button></div>
    <h2 class="h2" id="fxb-pn-h">The ${esc(c.nm)} <span class="cu-code">${esc(c.cd)}</span></h2><div class="fxb-pn-art">${cuNoteSVG(n,c,{cls:'cu-note-md'})}</div>${figs}
    <div class="fxb-pn-acts">${acts}</div></div>`;
}

/* ── at work: the tabs, the address, the cards and the panel ── */
function fxbHash(){if(S.view!=='exchange')return;const h='#exchange'+(FXB.tab==='yours'?'':'/'+FXB.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function fxbSetTab(t,focus){
  if(!S.nation||S.view!=='exchange'||!FXB_TABS.some(x=>x[0]===t))return;
  const was=FXB.panel;FXB.panel='';
  if(t!==FXB.tab){FXB.tab=t;render();fxbHash();}else if(was)render();
  const w=document.getElementById('fxb-tabs');
  if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});}
  if(focus){const b=document.getElementById('fxb-tab-'+t);if(b)try{b.focus({preventScroll:true});}catch(e){}}
}
function fxbClose(){
  if(!FXB.panel)return;const id=FXB.panel;FXB.panel='';render();
  let b=null;try{b=document.querySelector(`.cu-tbl [data-act="fxb-panel"][data-id="${CSS.escape(id)}"]`);}catch(e){}
  if(b)try{b.focus({preventScroll:true});}catch(e){}
}
VIEW_HASH_FN.exchange=()=>'exchange'+(FXB.tab==='yours'?'':'/'+FXB.tab);
/* #exchange/markets and the like open that tab; plain #exchange the first */
uxHashView=(f=>function(h){if(h==='exchange'){FXB.tab='yours';FXB.panel='';}const m=/^exchange\/(\w+)$/.exec(h||'');if(m&&FXB_TABS.some(t=>t[0]===m[1])){FXB.tab=m[1];FXB.panel='';return 'exchange';}return f.apply(this,arguments);})(uxHashView);
/* a link may name its tab (data-t) and a card to open (data-lever); "Foreign Exchange Bureau" on a nation's page
   (cu-open) opens Markets with that pair in the converter */
go=(f=>function(v){FXB.panel='';if(v==='exchange'){if(FXB.want&&FXB_TABS.some(t=>t[0]===FXB.want))FXB.tab=FXB.want;FXB.want='';}return f.apply(this,arguments);})(go);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cu-open"],[data-act="go"][data-v="exchange"]');if(!el)return;
  FXB.want=el.dataset.act==='cu-open'?'markets':(el.dataset.t||'');if(el.dataset.lever)FXB.lever=el.dataset.lever;},true);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="fxb-"]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='fxb-tab'){fxbSetTab(el.dataset.v,true);return;}
  if(a==='fxb-lever'){const k=el.dataset.v;FXB.lever=FXB.lever===k?'':k;render();
    const b=document.querySelector(`.fxb-lever[data-v="${k}"]`);if(b)try{b.focus({preventScroll:true});}catch(er){}
    const d=document.getElementById('fxb-drawer');if(FXB.lever&&d&&d.firstElementChild){const r=d.getBoundingClientRect();if(r.top>window.innerHeight-120)d.scrollIntoView({block:'nearest',behavior:'smooth'});}return;}
  if(a==='fxb-panel'){FXB.panel=el.dataset.id||'';render();const p=document.getElementById('fxb-pn');if(p)try{p.focus({preventScroll:true});}catch(er){}return;}
  if(a==='fxb-close'){fxbClose();return;}
  if(a==='fxb-cmp'){CU.ui.from=el.dataset.id;CU.ui.to=myId();FXB.panel='';render();const p=document.getElementById('fxb-pair');if(p)p.scrollIntoView({block:'start'});return;}
});
/* the arrow keys, Home and End along the tabs; Escape closes the panel and Tab stays inside it */
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('fxb-tab'))return;
  const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();e.stopImmediatePropagation();
  const L=FXB_TABS.map(x=>x[0]),i=L.indexOf(t.dataset.v),j=e.key==='Home'?0:e.key==='End'?L.length-1:(i+d+L.length)%L.length;fxbSetTab(L[j],true);
},true);
document.addEventListener('keydown',e=>{
  if(!FXB.panel||S.view!=='exchange')return;const box=document.getElementById('fxb-pn');if(!box)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fxbClose();}else if(e.key==='Tab'&&typeof navTrap==='function')navTrap(e,box);
},true);
for(const [k,v] of Object.entries({'Your currency':'Votre monnaie','Markets':'Marchés','Records':'Registres','Convert and compare':'Convertir et comparer','Convert':'Convertir','Gold, travel and union':'Or, voyages et union','The gold vault':'La réserve d’or','Tourists and migrants':'Touristes et migrants','Currency union':'Union monétaire','Policy and confidence':'Politique et confiance','Monetary laws':'Lois monétaires','Recent policy signals':'Signaux politiques récents','What sets the value':'Ce qui fait la valeur','What builds trust':'Ce qui bâtit la confiance','Recorded milestones':'Étapes enregistrées','Today':'Aujourd’hui','Policy':'Politique','All currencies':'Toutes les monnaies','Milestones':'Étapes','How it works':'Comment ça marche','Open':'Ouvrir','Close':'Fermer','Compare with yours':'Comparer avec la vôtre','Propose a trade':'Proposer un échange','Your currency in full':'Votre monnaie en détail'}))if(!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.FXB=()=>({FXB,FXB_TABS,fxbNext,fxbDur,fxbLadder,fxbBars,cuSigChip,CU_LAWS});}catch(e){}
