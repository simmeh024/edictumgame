/* ───────── Customise: tabs, a preview that stays in view, search, what is new and what is close ─────────
   The page shows one section at a time (0810). A search shows matching cosmetics from every section in one list
   (#cz-res), eight of a kind until more are asked for, built from UNLOCKS rather than copied from the page. Pointing at a
   tile shows it on the preview (CZ.hov), clicking a locked one tries it on (SHOP.tryOn); neither is ever saved. Undo
   steps back through this visit's changes (CZ.undo, filled by czSave and the flag's Save). */
const CZ_TABS=[['id','Identity',['t','e','a','y','v']],['look','Presentation',['b','s','z']],['money','Money',['c']]];
const CZ_SECS=[['t','Epithet','epithet title name'],['e','Flag','flag emblem stripes layers colours'],['a','Coat of arms','arms shield charge heraldry tincture blazon'],['y','National symbols','holiday flower tree bird instrument colours nickname symbols script alphabet letters writing runes'],
  ['v','Provinces','provinces states counties cantons governor divisions'],['b','Banner','banner border card frame pattern motto marker pin capital'],['s','Decrees','decree stamp seal signed'],['z','Finery','finery shop badge card inscription land presets nameplate chat moon landmark dome'],['c','Currency','currency money banknote coin note symbol code']];
const CZ_SEC_OF={title:'t',emblem:'e',charge:'a',tinct:'a',border:'b',frame:'b',pattern:'b',motto:'b',pin:'b',stamp:'s',badge:'z',card:'z',inscription:'z',territory:'z',boundary:'z',mapcol:'z',poster:'z',plate:'z',dome:'z'};
const CZ_KW={title:'Epithet',emblem:'Flag emblem',charge:'Charge',tinct:'Tincture',border:'Card border',frame:'Flag frame',pattern:'Banner pattern',motto:'Motto frame',pin:'Capital marker',stamp:'Stamp',accent:'Accent colour',badge:'Badge',card:'Card design',inscription:'Passport inscription',territory:'Land',boundary:'Map border',mapcol:'Map colour',poster:'Poster look',plate:'Chat nameplate',dome:'Moon landmark'};
const CZ_LB={t:'the epithet',f:'the flag frame',p:'the banner pattern',st:'the stamp',m:'the motto frame',pn:'the capital marker',bd:'the card border',bg:'the badge',cd:'the card design',ins:'the passport inscription',te:'the land',np:'the nameplate',mo:'the Moon landmark'};
/* a preview in the place each thing is seen; pointing at a marker or a stamp shows it where it lives */
const CZ_CTX=[['card','Card'],['side','Sidebar'],['region','Region'],['map','Map'],['note','Banknote'],['decree','Decree']],CZ_CTX_K={pin:'map',territory:'map',boundary:'map',stamp:'decree'};
const CZ_RESET={t:['t'],a:['a'],y:['sy'],b:['bd','f','p','m','pn'],s:['st','ds'],z:['bg','cd','ins','te','np','mo']};
const czLs=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}return null;};
Object.assign(CZ,{tab:CZ_TABS.some(t=>t[0]===czLs('statehood.cz.tab'))?czLs('statehood.cz.tab'):'id',ctx:CZ_CTX.some(c=>c[0]===czLs('statehood.cz.ctx'))?czLs('statehood.cz.ctx'):'card',
  pv:czLs('statehood.cz.pv')==='1'?true:czLs('statehood.cz.pv')==='0'?false:null,q:'',f:'all',undo:[],hov:null,leave:null,leaveOK:false,symOk:'',resAll:new Set()});
const czTabOf=k=>(CZ_TABS.find(t=>t[2].includes(k))||CZ_TABS[0])[0];
const czSecName=k=>(CZ_SECS.find(s=>s[0]===k)||[k,k])[1];
const czPvOn=()=>CZ.pv==null?!navNarrow():CZ.pv;
/* the short key the tile uses for a cosmetic: f, p, st … for the page's own kinds, c for a charge */
function czTryK(id){const u=czU(id);if(!u)return '';if(u.k==='charge')return 'c';return Object.keys(CZ_KIND).find(k=>CZ_KIND[k]===u.k)||'';}
function czTryApply(v,t,n){if(t.k==='c')return {...v,a:{...(v.a||czDefaultArms(n)),c:t.id,on:1}};return CZ_KIND[t.k]?{...v,[t.k]:t.id}:v;}
function czIsOn(id,n){const u=czU(id),k=czTryK(id),c=cz(n);if(!u)return false;if(u.k==='charge')return !!(c.a&&c.a.c===id);if(u.k==='tinct'){const t=czTnKey(id);return !!(c.a&&(c.a.t[0]===t||(c.a.d!=='plain'&&c.a.t[1]===t)||(c.a.c&&c.a.ct===t)));}if(u.k==='accent')return CZ.disp.acc===id;if(u.k==='emblem')return !!(n.flag&&n.flag.e===id);return !!k&&c[k]===id;}
/* what a click does: put it on, or (for a flag emblem, which lives in the designer) show where it is */
function czEquip(id){const u=czU(id),k=czTryK(id);if(u&&u.k==='charge')return `data-act="cz-arm" data-f="c" data-v="${esc(id)}"`;if(u&&u.k==='tinct')return `data-act="cz-arm" data-f="t0" data-v="${esc(czTnKey(id))}"`;if(u&&u.k==='accent')return `data-act="cz-disp" data-f="acc" data-v="${esc(id)}"`;
  return k?`data-act="cz-pick" data-k="${k}" data-id="${esc(id)}"`:`data-act="cz-show" data-id="${esc(id)}"`;}
/* any cosmetic as a small picture */
function czArt(id,n){
  const u=czU(id);if(!u)return '';
  switch(u.k){
    case 'border':return idBdSwatch(ID_BD.findIndex(b=>b[0]===id),idBdCardInner(n),'cz-bdsw');
    case 'charge':return czArmsSVG({...(cz(n).a||czDefaultArms(n)),d:'plain',c:id,s:'heater'});
    case 'tinct':{const t=czTnKey(id),a=cz(n).a||czDefaultArms(n);return czArmsSVG({...a,s:'heater',d:'plain',t:[t,t],c:''});}
    case 'emblem':return `<span class="cz-emb">${flagSVG({...(n.flag||{}),e:id},'')}</span>`;
    case 'motto':return `<span class="cz-mf mf-${esc(id.slice(2))}">${esc(n.motto||'Your motto')}</span>`;
  }
  return shopArt(id,n);
}

/* ── the dock: the preview and the tabs, kept in view at the top ── */
/* the sections that show what they change themselves: no preview over them */
const CZ_OWN=['e','a','c','y','v','r','n','w','p','k'];
function czDock(n){
  const none=CZ_OWN.includes(CZ.sec),pv=czPvOn()&&!none,t=CZ.tab,u=CZ.undo[CZ.undo.length-1],fil=!!CZ.q.trim(),bare=none&&!u&&!SHOP.tryOn;
  const tabs=CZ_TABS.map(([k,l])=>`<button type="button" role="tab" id="cz-tab-${k}" class="cz-tab${k===t&&!fil?' on':''}" data-act="cz-tab" data-v="${k}" aria-selected="${k===t&&!fil}" tabindex="${k===t?0:-1}">${l}<span class="cz-tab-n" data-tab="${k}"></span></button>`).join('');
  return `<div class="cz-dock${fil?' cz-filtering':''}${bare?' bare':''}" id="cz-dock" data-tab="${t}" data-sec="${CZ.sec}">${czLeaveNote()}
    ${bare?'':`<div class="cz-live${pv?'':' shut'}">
      <div class="cz-lv-bar">${pv?`<div class="seg cz-ctx" role="group" aria-label="Preview as">${CZ_CTX.map(([k,l])=>`<button type="button" class="seg-b${CZ.ctx===k?' on':''}" data-act="cz-ctx" data-v="${k}" aria-pressed="${CZ.ctx===k}">${l}</button>`).join('')}</div>`
        :`<span class="cz-lv-mini"><span class="mflag">${flagSVG(n.flag,'')}</span><b>${esc(n.name)}</b>${czEpiRow(n)}</span>`}
        <span class="cz-lv-acts">${u?`<button type="button" class="btn ghost sm" data-act="cz-undo" title="Undo the change to ${esc(u.lb)}">Undo<span class="cz-sr"> the change to ${esc(u.lb)}</span></button>`:''}${none?'':`<button type="button" class="linkish small" data-act="cz-pv" aria-expanded="${pv}">${pv?'Hide preview':'Show preview'}</button>`}</span></div>
      ${czTryLine()}${pv?`<div class="cz-lv-body" id="cz-lv-body" aria-hidden="true" inert>${czLiveBody(n)}</div><button type="button" class="btn small cz-lv-studio" data-cst="open"${CZ.ctx==='note'?'':' hidden'}>Design in Studio</button>`:''}
    </div>`}
    <div class="cz-tabs" role="tablist" aria-label="Customise">${tabs}</div><!--cz-subs--></div>`;
}
function czTryLine(){
  const t=SHOP.tryOn,u=t&&czU(t.id);if(!u)return '';const sh=shopIs(t.id);
  return `<p class="cz-lv-try" role="status"><b>Trying on: ${esc(cap1(u.n))}.</b> <span>Only you see it, and nothing is saved.</span> ${sh&&u.src!=='ppclub'?'<button type="button" class="linkish small" data-act="go" data-v="shop">See it in the Shop</button>':`<button type="button" class="linkish small" data-act="ux-unlock" data-id="${esc(t.id)}">${esc(uxUnlockInfo(t.id).label)}</button>`} <button type="button" class="linkish small" data-act="cz-try-off">Take it off</button></p>`;
}
function czLiveBody(n){
  const t=CZ.hov||SHOP.tryOn,u=t&&czU(t.id),auto=u&&CZ_CTX_K[u.k],ctx=auto||CZ.ctx,c=cz(n),ep=czTitle(n);
  let h='';
  if(ctx==='side')h=`<div class="cz-lv-side"><span class="mflag">${flagSVG(n.flag,'')}</span><span class="cz-lv-sn"><span class="side-pre">The ${esc(n.pretitle)} of</span><b>${esc(n.name)}</b>${shopBadge(n,1)}${ep?`<i>${esc(ep)}</i>`:''}</span></div>`;
  else if(ctx==='region')h=`<div class="cz-lv-reg"><span class="cz-lv-i num">1</span><span class="mflag">${flagSVG(n.flag,'')}</span><span class="cz-lv-rn"><b>${esc(n.name)}</b>${shopBadge(n,1)}${czEpiRow(n)}</span><span class="chip you">You</span></div>`;
  else if(ctx==='map')h=`<div class="cz-lv-map">${ctgLandSVG(n,{te:c.te,tb:c.tb,cap:0})}<span class="cz-lv-pin">${pnSVG(c.pn,n).replace(/<path d="M14,40[^>]*\/>/,'')}</span></div>`;
  else if(ctx==='note'){let cu=null;try{cu=CU.d?cuDraftCur(n,CU.d)[1]:cuOf(n);}catch(e){cu=null;}h=cu?`<div class="cz-lv-note">${cuNoteSVG(n,cu,{})}</div>`:'<p class="hint">Your currency appears here once it has a design.</p>';}
  else if(ctx==='decree')h=`<div class="cz-lv-dec"><p class="eyebrow">Enacted</p><p class="cz-lv-dt">${esc(chamberOf(n).decree(n.name))}, it is ordered as follows.</p>${czStamp(n)}</div>`;
  else h=`<div class="cz-lv-card">${hero(n)}</div>`;
  return h+(auto&&auto!==CZ.ctx?`<p class="cz-lv-why">${esc(CZ_KW[u.k])}: shown where it is seen</p>`:'');
}
let czLiveRaf=0;
/* the picker's own preview, while it is open, else the page's */
function czLivePaint(){cancelAnimationFrame(czLiveRaf);czLiveRaf=requestAnimationFrame(()=>{const k=document.getElementById('cz-pk-lv'),b=k||document.getElementById('cz-lv-body');if(!b||!S.nation)return;b.innerHTML=k?czPkLive(S.nation):czLiveBody(S.nation);b.querySelectorAll('canvas.guill').forEach(drawGuill);czFitCard();if(k)czPkSaid();});}
/* the nation card is drawn at a desktop width and scaled to fit the preview */
function czFitCard(){for(const b of document.querySelectorAll('.cz-lv-body')){const c=b.querySelector('.cz-lv-card');if(!c)continue;const w=b.clientWidth-20,h=b.clientHeight-20;c.style.setProperty('--cz-s',Math.min(w/c.offsetWidth,h/c.offsetHeight,1).toFixed(3));}}

/* ── finding: search, filters, and the cosmetics new since the last visit or closest to being earned ── */
function czTools(n,got,total){
  return `<div class="cz-tools"><label class="cz-sr" for="cz-q">Search cosmetics and sections</label><input class="input" id="cz-q" type="search" placeholder="Search: eagle, gold, border, holiday…" value="${esc(CZ.q)}" autocomplete="off" enterkeyhint="search">
    <button type="button" class="cz-count" data-act="cz-col" data-v=""><span class="cz-cn"><b>${fmt0(got)}</b> of ${fmt0(total)} held</span><span class="bar" aria-hidden="true"><i style="width:${(got/total*100).toFixed(1)}%"></i></span><span class="cz-count-l">Collection</span></button></div>`;
}
function czFilterPaint(){
  const dock=document.getElementById('cz-dock'),box=document.getElementById('cz-res'),n=S.nation;if(!dock||!box||!n)return;
  const q=CZ.q.trim().toLowerCase(),f=CZ.f,on=!!q;dock.classList.toggle('cz-filtering',on);
  for(const b of dock.querySelectorAll('.cz-tab')){const k=b.dataset.v===CZ.tab&&!on;b.classList.toggle('on',k);b.setAttribute('aria-selected',k);}
  for(const b of document.querySelectorAll('.cz-go,.cz-sub')){const k=b.dataset.v===CZ.sec&&!on;b.classList.toggle('on',k);if(b.classList.contains('cz-go')){if(k)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');}else b.setAttribute('aria-selected',k);}
  if(!on){if(box.innerHTML)box.innerHTML='';return;}
  shopEnum(true);let ids;try{ids=Object.keys(UNLOCKS);}finally{shopEnum();}
  const groups=new Map();let total=0;
  for(const id of ids){const u=UNLOCKS[id];if(!CZ_SEC_OF[u.k])continue;const lk=czLocked(id),nw=CZ.fresh.has(id);
    if(f==='own'&&lk||f==='locked'&&!lk||f==='new'&&!nw)continue;
    if(q&&!(u.n+' '+CZ_KW[u.k]+' '+czSecName(CZ_SEC_OF[u.k])+' '+(lk?unlockHow(id):'')).toLowerCase().includes(q))continue;
    if(!groups.has(u.k))groups.set(u.k,[]);groups.get(u.k).push(id);total++;}
  const secs=q?CZ_SECS.filter(([k,l,w])=>(l+' '+w).toLowerCase().includes(q)&&(k!=='v'||document.getElementById('cz-sec-v'))&&(k!=='z'||document.getElementById('cz-sec-z'))):[];
  const disp=q&&'appearance theme dark light accent colour color text size density compact motion'.includes(q);
  const tileOf=id=>{const u=UNLOCKS[id],lk=czLocked(id),on=!lk&&czIsOn(id,n),tk=czTryK(id),tr=SHOP.tryOn&&SHOP.tryOn.id===id;
    const act=lk?(tk?`data-act="cz-try" data-k="${tk}" data-id="${esc(id)}"`:`data-act="cz-show" data-id="${esc(id)}"`):czEquip(id);
    return `<button type="button" class="cz-tile${lk?' locked':''}${on||tr?' on':''}" ${act} data-czid="${esc(id)}" aria-pressed="${!!(on||tr)}"><span class="cz-tv" aria-hidden="true">${czArt(id,n)}</span><span class="cz-tn">${lk?CZ_LOCK:''}<span>${esc(cap1(u.n))}</span>${CZ.fresh.has(id)?'<span class="cz-new">New</span>':''}${on?CZ_TICK:''}</span>${lk?`<span class="cz-how">${tr?'<b>Trying it on.</b> ':''}${esc(unlockHow(id))}</span>`:''}</button>`;};
  box.innerHTML=`<div class="cz-res-hd"><p><b>${total}</b> ${total===1?'cosmetic':'cosmetics'} match “${esc(CZ.q.trim())}”</p><div class="seg cz-fil" role="group" aria-label="Show">${[['all','All'],['own','Held'],['locked','Locked'],['new','New']].map(([k,l])=>`<button type="button" class="seg-b${f===k?' on':''}" data-act="cz-fil" data-v="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div><button type="button" class="linkish small" data-act="cz-fil-clear">Clear the search</button></div>`
    +(secs.length||disp?`<p class="cz-res-secs"><span class="lbl">Sections</span>${secs.map(([k,l])=>`<button type="button" class="chip-btn" data-act="cz-open" data-id="cz-sec-${k}">${esc(l)}</button>`).join('')}${disp?'<button type="button" class="chip-btn" data-act="cz-show-disp">Display, in Settings</button>':''}</p>`:'')
    +[...groups].map(([k,list])=>`<div class="cz-res-g"><h3 class="sub-h">${esc(CZ_KW[k])} <span class="hint">${list.length}</span></h3><div class="cz-grid cz-res-grid">${list.slice(0,CZ.resAll.has(k)?60:8).map(tileOf).join('')}</div>${list.length>8&&!CZ.resAll.has(k)?`<button type="button" class="linkish small cz-res-m" data-act="cz-res-all" data-v="${k}">Show all ${list.length}</button>`:list.length>60?`<p class="hint">${list.length-60} more: add a word to narrow the search.</p>`:''}</div>`).join('')
    +(!total&&!secs.length&&!disp?'<p class="cz-res-none">Nothing matches. Try another word, or clear the search.</p>':'');
}
function czNewStrip(n){
  const ids=[...CZ.fresh].filter(id=>czU(id));if(!ids.length)return '';
  return `<details class="cz-near cz-nw" id="cz-nw"><summary class="cz-near-s"><span class="lbl-h">New since your last visit</span><span class="cz-near-peek">${esc(cap1(UNLOCKS[ids[0]].n))}${ids.length>1?` · ${ids.length-1} more`:''}</span></summary>
    <ul class="cz-nw-l">${ids.map(id=>{const u=UNLOCKS[id],on=czIsOn(id,n);return `<li><button type="button" class="cz-nw-b${on?' on':''}" ${czEquip(id)} data-czid="${esc(id)}" aria-pressed="${on}"><span class="cz-nw-v" aria-hidden="true">${czArt(id,n)}</span><span class="cz-nw-n">${esc(cap1(u.n))}<span class="hint">${esc(CZ_KW[u.k]||'')}</span></span><span class="cz-nw-do">${on?'In use':u.k==='emblem'?'Open the designer':'Use it'}</span></button><button type="button" class="linkish small" data-act="cz-show" data-id="${esc(id)}">Show where</button></li>`;}).join('')}</ul><p><button type="button" class="linkish small" data-act="cz-nw-off">Dismiss</button></p></details>`;
}
/* how far along an earned cosmetic is: f from 0 to 1 and a line saying it, or null where nothing can be measured */
function czProg(id,n,rows){
  const a=ACH_BY_U[id];if(a){if(a.sec)return null;const q=rows().get(a.id);if(!q||q.on)return null;const f=achPct(a,q.r)/100;return {f,txt:`The ${achTierWord(a.t)} achievement ${achQ(a.n)}: ${Math.floor(f*100)}% of the way`};}
  const pt=ACH_PRESTIGE[id];if(pt!=null){const p=achPoints(n);return {f:Math.min(1,p/pt),txt:`${fmt0(p)} of ${fmt0(pt)} prestige`};}
  const s=COL_SETS.find(s=>(s.u||[]).includes(id));if(s){const o=colOwned(n),k=s.items.filter(x=>o[x.id]).length;return {f:k/s.items.length,txt:`${k} of ${s.items.length} artefacts in ${colSetThe(s)} collection`};}
  const t=COL_TITLES.find(x=>x[0]===id);if(t){const k=collSetsDone(n);return {f:Math.min(1,k/t[1]),txt:`${k} of ${t[1]} collection sets complete`};}
  const i=STK_UNLOCKS.indexOf(id);if(i>=0){const d=stkDays(n);return {f:Math.min(1,d/(i+1)),txt:`${d} of ${i+1} days of presence`};}
  {const M=STK_MILES.find(x=>x.u===id);if(M){const d=stkDays(n);return {f:Math.min(1,d/M.d),txt:`${d} of ${M.d} days of presence`};}}
  return null;
}
/* how far along every locked piece is that can be measured: id → {f, txt}, worked out once for a nation as it is saved and
   kept for twenty seconds (the lines at the top, each section's nearest, the picker and the Collection all ask) */
const CZP={n:null,v:-1,t:0,m:null};
function czProgMap(n){
  const now=Date.now();if(CZP.m&&CZP.n===n&&CZP.v===czVer&&now-CZP.t<20000)return CZP.m;
  const mine=czMine(),out=new Map();let m=null;const rows=()=>m||(m=new Map(achState({id:myId(),n,me:true}).rows.map(q=>[q.a.id,q])));
  for(const id of Object.keys(UNLOCKS)){if(UNLOCKS[id].src==='free'||mine.has(id)||shopIs(id))continue;let p=null;try{p=czProg(id,n,rows);}catch(e){p=null;}if(p)out.set(id,p);}
  Object.assign(CZP,{n,v:czVer,t:now,m:out});return out;
}
function czNearList(n){
  const out=[];for(const [id,p] of czProgMap(n))if(CZ_SEC_OF[UNLOCKS[id].k]&&p.f>0&&p.f<1)out.push({id,...p});
  /* the three nearest, of three different kinds where there are */
  out.sort((a,b)=>b.f-a.f);const pick=[],kinds=new Set();
  for(const x of out)if(pick.length<3&&!kinds.has(UNLOCKS[x.id].k)){pick.push(x);kinds.add(UNLOCKS[x.id].k);}
  for(const x of out)if(pick.length<3&&!pick.includes(x))pick.push(x);
  return pick.sort((a,b)=>b.f-a.f);
}
function czNear(n){
  const rows=czNearList(n);if(!rows.length)return '';
  /* folded to one line, so the open section starts higher; the page remembers it open (uxDetails) */
  const top=rows[0],peek=`${esc(cap1(UNLOCKS[top.id].n))}, ${Math.floor(top.f*100)}% of the way${rows.length>1?` · ${rows.length-1} more`:''}`;
  return `<details class="cz-near" id="cz-near"><summary class="cz-near-s"><span class="lbl-h" id="cz-near-h">Closest to unlocking</span><span class="cz-near-peek">${peek}</span></summary><ul class="cz-near-l">${rows.map(({id,f,txt})=>{const u=UNLOCKS[id],k=czTryK(id),tr=SHOP.tryOn&&SHOP.tryOn.id===id;
    return `<li><span class="cz-nw-v" aria-hidden="true">${czArt(id,n)}</span><span class="cz-near-t"><b>${esc(cap1(u.n))}</b> <span class="hint">${esc(CZ_KW[u.k]||'')}</span><span class="bar" role="img" aria-label="${Math.floor(f*100)}% of the way"><i style="width:${(f*100).toFixed(0)}%"></i></span><span class="hint">${esc(txt)}</span></span>
      <span class="cz-near-b">${k?`<button type="button" class="btn ghost sm" data-act="cz-try" data-k="${k}" data-id="${esc(id)}" data-czid="${esc(id)}" aria-pressed="${!!tr}">${tr?'Take it off':'Try it on'}</button>`:''}<button type="button" class="linkish small" data-act="ux-unlock" data-id="${esc(id)}">${esc(uxUnlockInfo(id).label)}</button></span></li>`;}).join('')}</ul></details>`;
}

/* ── after the page is drawn: tile ids, how much of each section is held, Back to default ── */
function czDom(){
  if(S.view!=='customise')return;czHash();const dock=document.getElementById('cz-dock'),main=document.getElementById('main');if(!dock||!main)return;
  for(const el of main.querySelectorAll('.cz-sec [data-act="cz-pick"],.cz-sec [data-act="cz-try"],.cz-sec [data-act="cz-arm"][data-f="c"],.cz-sec [data-ux-unlock]')){const id=el.dataset.uxUnlock||el.dataset.id||el.dataset.v;if(id&&UNLOCKS[id])el.dataset.czid=id;}
  const tabN={};
  for(const s of main.querySelectorAll('.cz-sec')){
    const k=s.id.replace('cz-sec-',''),h=s.querySelector(':scope>h2');if(!h)continue;
    /* everything chosen in this section, whatever of it is on the page (czSecIds, 2026-12-31-customise-shorter.js) */
    const T=czSecIds(k),own=T.filter(id=>!czLocked(id)).length;
    let tl=h.querySelector('.cz-sec-tl');if(!tl){tl=document.createElement('span');tl.className='cz-sec-tl';h.appendChild(tl);}
    tl.innerHTML=(T.length?`<span class="cz-prog" title="${own} of ${T.length} held"><span class="cz-sr">Held: </span><b>${own}</b>/${T.length}</span>`:'')+(CZ_RESET[k]&&czResetDirty(k)?`<button type="button" class="linkish small" data-act="cz-reset" data-v="${k}">${k==='y'?'Clear all':'Back to default'}</button>`:'');
    const o=tabN[czTabOf(k)]||(tabN[czTabOf(k)]=[0,0]);o[0]+=own;o[1]+=T.length;
    for(const el of document.querySelectorAll(`[data-czn="${k}"]`)){el.textContent=T.length?`${fmt0(own)} of ${fmt0(T.length)} held`:(CZ_SEC_SUB[k]||'');el.dataset.s=T.length?`${fmt0(own)}/${fmt0(T.length)}`:'';}
  }
  for(const el of dock.querySelectorAll('.cz-tab-n')){const o=tabN[el.dataset.tab];el.textContent=o&&o[1]?`${o[0]}/${o[1]}`:'';}
  czFilterPaint();czDockH();czFitCard();
}
/* the dock's height, for what sticks or lands below it, and on phones where it sticks: under the sticky top bar */
function czDockH(){const d=document.getElementById('cz-dock'),m=document.getElementById('main'),sd=document.querySelector('.side');if(d&&m){m.style.setProperty('--cz-dock-h',d.offsetHeight+'px');m.style.setProperty('--cz-top',(navNarrow()&&sd&&getComputedStyle(sd).position==='sticky'?sd.offsetHeight:0)+'px');}
  if(d&&window.ResizeObserver){if(!CZ.ro)CZ.ro=new ResizeObserver(()=>{const x=document.getElementById('cz-dock'),y=document.getElementById('main');if(x&&y)y.style.setProperty('--cz-dock-h',x.offsetHeight+'px');});CZ.ro.disconnect();CZ.ro.observe(d);}}
navAfter=(f=>function(){const r=f.apply(this,arguments);try{czDom();}catch(e){}return r;})(navAfter);

/* ── tabs, and opening the right one for a jump from elsewhere ── */
function czTabFor(target){
  const id=String(target||'').replace(/^#/,''),m=/^cz-sec-(\w)$/.exec(id);if(!m||!CZ_SECS.some(x=>x[0]===m[1]))return;
  CZ.q='';CZ.f='all';czSecSet(m[1]);
  const d=document.getElementById('cz-dock');if(d){const i=document.getElementById('cz-q');if(i)i.value='';czSecPaint();czFilterPaint();czDockH();}
}
function czSetTab(t,focus){
  if(!CZ_TABS.some(x=>x[0]===t))return;CZ.q='';CZ.f='all';czSecSet(czSecIn(t));render();czSecTop();
  if(focus){const b=document.getElementById('cz-tab-'+t);if(b)b.focus({preventScroll:true});}
}
function czOpenSec(id){const s=/^cz-sec-(\w)$/.exec(id||'');if(!s)return;czTabFor(id);render();uxJump('#'+id);}
/* Show where: the tile in its own section, pulsing; an accent in Settings; an emblem in the flag designer */
function czShow(id){
  const u=czU(id);if(!u||!S.nation)return;
  if(u.k==='accent'){uxOpen('settings',null,'#cz-acc-'+id.slice(2));return;}
  const k=CZ_SEC_OF[u.k];if(!k||k==='a'){unlockShow(id);return;}czTabFor('cz-sec-'+k);
  uxOpen('customise',null,u.k==='emblem'?'#cz-sec-e':`#cz-sec-${k} [data-czid="${id}"]`);
}
/* ── where an unlocked thing is chosen, for the links in toasts and the bell (rewardInfo, kind 'unlock') ──
   A Customise tile in its kind's picker (data-czid), a flag emblem in the flag designer, a design in the currency
   designer, a charge, tincture or shield in the Arms Studio, a passport piece in the Passport Studio, or an accent colour
   in Settings. The jump lands on the thing itself
   and makes it pulse. */
const UNLOCK_PP_TAB={ppcol:'c',pptex:'c',ppfoil:'c',pporn:'c',ppemb:'c',ppicon:'c',ppfont:'c',ppmix:'c',pptint:'g',pppat:'g',ppwm:'g',ppuv:'g',ppshape:'s',ppbord:'s',ppink:'s'};
const UNLOCK_CZ_SEC={fpat:'e',paper:'l',seal:'l',sign:'l',cunote:'c',cumetal:'c',cushape:'c',custrip:'c',cuface:'c',cupor:'c'};
const UNLOCK_CU_ROW={pat:'cu-l-pat',strip:'cu-l-st',met:'cu-l-met',shape:'cu-l-sh',por:'cu-l-por',emb:'cu-l-emb'};
/* the few things chosen on a page of their own say where themselves (the card back of the Mountain of Faces); late: that page is
   drawn once the server has answered, so the link waits for the thing, a quarter of a second at a time */
const UNLOCK_AT={};
function unlockTarget(id){
  const u=czU(id);if(!u)return null;if(Object.hasOwn(UNLOCK_AT,id))return UNLOCK_AT[id];
  if(u.k==='accent')return {view:'settings',href:'#settings',target:'#cz-acc-'+id.slice(2)};
  /* a shield opens the arms at its shape; a portrait piece the leader's portrait at its row (PT_SHOP_BY, below) */
  if(u.k==='shield'){const s=Object.keys(CZ_SH_SHOP).find(k=>CZ_SH_SHOP[k]===id);return s?{view:'customise',href:'#customise/arms',sec:'a',target:'#cz-sec-a [data-ars="open"]',astudio:{tab:'shield',sel:'#as-s-'+s}}:null;}
  if(u.k==='charge'||u.k==='tinct')return {view:'customise',href:'#customise/arms',sec:'a',target:'#cz-sec-a [data-ars="open"]',astudio:u.k==='charge'?{tab:'charges',sel:'#as-c-'+id}:{tab:'tinct',sel:`[data-f="t0"][data-v="${czTnKey(id)}"]`}};
  if(u.k==='portrait'){const p=PT_SHOP_BY[id]||'',k=p[0];return {view:'customise',href:'#customise/portraits',sec:'r',setup:()=>{PT.who='lead';},target:k==='i'?'#pt-i-'+p.slice(1):'#pt-l-'+k};}
  const pt=UNLOCK_PP_TAB[u.k];
  if(pt)return {view:'customise',href:'#customise/passport',sec:'p',target:'#cz-sec-p [data-pps="open"]',pstudio:{tab:pt,id}};
  const k=CZ_SEC_OF[u.k]||UNLOCK_CZ_SEC[u.k];if(!k)return null;
  let target=u.k==='emblem'?`#cz-sec-e [data-act="flag"][data-f="e"][data-val="${id}"]`:`#cz-sec-${k} [data-czid="${id}"]`;
  /* a flag pattern or emblem opens the Flag Studio at the tab that offers it */
  const fpat=Object.keys(FG_PU).find(p=>FG_PU[p]===id);
  if(k==='e'&&(u.k==='emblem'||fpat))return {view:'customise',href:'#customise'+(CZ_SLUG[k]?'/'+CZ_SLUG[k]:''),sec:k,target:'#cz-sec-e [data-fst="open"]',fstudio:{tab:fpat?'style':'charges',sel:fpat?'#c-p-'+fpat:'#c-e-'+id}};
  /* a currency design opens the Note Studio at the tab that offers it */
  let studio=null;if(k==='c')for(const [g,row] of Object.entries(CU_LOCK))for(const [v,uid] of Object.entries(row))if(uid===id&&UNLOCK_CU_ROW[g]){const coin=g==='met'||g==='shape'||g==='emb';studio={mode:coin?'coin':'note',f:(coin?'coin.':'note.')+g,v};target='#cz-sec-c [data-cst="open"]';}
  return {view:'customise',href:'#customise'+(CZ_SLUG[k]?'/'+CZ_SLUG[k]:''),sec:k,target,studio};
}
function unlockLate(t,left){setTimeout(()=>{
  if(left<1||S.view!==t.view||UXP.pulse!==t.target)return;if(document.querySelector(t.target))uxJump(t.target);else unlockLate(t,left-1);},250);}
function unlockShow(id){
  const t=unlockTarget(id);if(!t||!S.nation)return false;
  S.notifOpen=false;S.openIssue=null;S.result=null;if(t.sec)czTabFor('cz-sec-'+t.sec);
  UXP.pulse=t.target;uxOpen(t.view,t.setup||null,t.target);if(t.late)unlockLate(t,60);
  /* what follows a moment later is dropped when the player has gone on by then: to another page, section or link, or out of
     the picker the link opened */
  const lk=CZ.lk=(CZ.lk||0)+1,pk=CZ.pkAt,here=()=>CZ.lk===lk&&S.view===t.view&&(!t.sec||CZ.sec===t.sec)&&(!pk||CZ.pkAt===pk);
  if(t.fstudio)setTimeout(()=>{if(!here())return;FS.tab=t.fstudio.tab;fsOpen();const el=document.querySelector('#fg-st '+t.fstudio.sel);if(el){el.scrollIntoView({block:'center'});el.classList.add('cz-pulse');setTimeout(()=>el.classList.remove('cz-pulse'),2600);}},450);
  if(t.astudio)setTimeout(()=>{if(!here())return;AS.tab=t.astudio.tab;AS.kd=AS.q='';AS.mine=false;asOpen();const el=document.querySelector('#ar-st '+t.astudio.sel);if(el){el.scrollIntoView({block:'center'});el.classList.add('cz-pulse');setTimeout(()=>el.classList.remove('cz-pulse'),2600);}},450);
  if(t.pstudio)setTimeout(()=>{if(here())ppStudio(t.pstudio);},450);
  if(t.studio)setTimeout(()=>{if(!here())return;if(t.studio.mode==='coin')CST.ctab=t.studio.f==='coin.emb'?'faces':'metal';else CST.tab='style';cstOpen(t.studio.mode);
    const el=document.querySelector(`#cu-st [data-f="${t.studio.f}"][data-v="${t.studio.v}"]`);if(el){el.scrollIntoView({block:'center'});el.classList.add('cz-pulse');setTimeout(()=>el.classList.remove('cz-pulse'),2600);}},450);
  /* a thing not drawn where it was expected (a designer folded away) still lands in its section, not at the top */
  setTimeout(()=>{if(here()&&!document.querySelector(t.target)){const s=t.sec?'#cz-sec-'+t.sec:null;if(s)uxJump(s);}},400);
  return true;
}
/* the thing a link jumped to pulses, wherever it is (Customise tiles already do) */
uxJump=(f=>function(target){
  const r=f.apply(this,arguments);
  if(r&&typeof target==='string'&&target===UXP.pulse){UXP.pulse=null;const el=document.querySelector(target);if(el&&!el.dataset.czid){el.classList.remove('cz-pulse');void el.offsetWidth;el.classList.add('cz-pulse');setTimeout(()=>el.classList.remove('cz-pulse'),2600);}}
  return r;})(uxJump);
/* ── a toast that tells of an unlock links to it ──
   commit() hands over what the save unlocked (unlockFresh: the record before against the record after, both read at
   that moment, so a Shop purchase or a change in the region between saves counts on neither side). The first toast
   that names a thing takes its link; one about a reward in Customise takes any left over; whatever no toast has named
   after a moment and a half gets a toast of its own. */
const ULK={ids:[],t:null};
function unlockFresh(n,old){
  if(!n||!old||!old.name||n.npc)return [];
  let a,b;try{a=unlocksOf(old);b=unlocksOf(n);}catch(e){return [];}
  const out=[];for(const id of b)if(!a.has(id)&&UNLOCKS[id]&&UNLOCKS[id].src!=='free'&&unlockTarget(id))out.push(id);
  /* dozens at once is a record catching up (an old save, a repair), not news */
  return out.length>12?[]:out;
}
function unlockQueue(ids){
  if(!ids||!ids.length)return;for(const id of ids)if(!ULK.ids.includes(id))ULK.ids.push(id);
  clearTimeout(ULK.t);ULK.t=setTimeout(unlockFlush,1500);
}
const unlockNamed=(low,id)=>{const nm=String(UNLOCKS[id].n||'').toLowerCase();if(nm.length<3)return false;const i=low.indexOf(nm);return i>=0&&!/[a-z]/.test(low[i-1]||'')&&!/[a-z]/.test(low[i+nm.length]||'');};
function unlockAttach(msg){
  if(!ULK.ids.length||msg==null)return msg;
  const m=String(typeof msg==='object'?msg.m:msg).trim();if(!m)return msg;
  const low=m.toLowerCase(),named=ULK.ids.filter(id=>unlockNamed(low,id)),take=named.length?named:/\bin Customise\b|\bUnlocked\b|\bkeepsake/i.test(m)?ULK.ids.slice():[];
  if(!take.length)return msg;
  const o=typeof msg==='object'?{...msg,links:(Array.isArray(msg.links)?msg.links:[]).slice()}:{m,links:[]};
  /* a tutorial step or a plain notice keeps its own kind, so its own setting still decides whether it shows */
  if(!o.k){const k0=toastKind({m,links:[]});if(k0)o.k=k0;}
  for(const id of take)if(!o.links.some(l=>l&&l.kind==='unlock'&&l.id===id))o.links.push({kind:'unlock',id});
  ULK.ids=ULK.ids.filter(id=>!take.includes(id));if(!ULK.ids.length)clearTimeout(ULK.t);
  return o;
}
function unlockFlush(){
  const ids=ULK.ids.filter(id=>UNLOCKS[id]);ULK.ids=[];if(!ids.length)return;
  const words=ids.slice(0,3).map(id=>achUnlockWords(id)||UNLOCKS[id].n);
  toast({m:`New for ${S.nation?S.nation.name:'your nation'}: ${list(words)}${ids.length>3?`, and ${ids.length-3} more`:''}.`,links:ids.slice(0,4).map(id=>({kind:'unlock',id})),k:'rw'});
}
toast=(f=>function(msg){return f.call(this,unlockAttach(msg));})(toast);
uxJump=(f=>function(target){
  if(S.view==='customise'){const el=typeof target==='string'?document.querySelector(target):target,s=el&&el.closest&&el.closest('.cz-sec');if(s)czTabFor(s.id);}
  const r=f.apply(this,arguments);
  if(r&&S.view==='customise'){const el=typeof target==='string'?document.querySelector(target):target;if(el&&el.dataset&&el.dataset.czid){el.classList.remove('cz-pulse');void el.offsetWidth;el.classList.add('cz-pulse');setTimeout(()=>el.classList.remove('cz-pulse'),2600);}}
  return r;})(uxJump);
/* a jump lands below the dock, not under it */
uxJumpY=(f=>function(el){const y=f.apply(this,arguments),d=S.view==='customise'&&document.getElementById('cz-dock');return d&&!d.contains(el)?Math.max(0,y-d.offsetHeight):y;})(uxJumpY);
tutGo=(f=>function(v,b,to){if(v==='customise'&&to)czTabFor(to);return f.apply(this,arguments);})(tutGo);
/* the tutorial's currency step and others like it: open the Money tab before the page is drawn */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cu-jump]');if(el)czTabFor('cz-sec-c');},true);

/* ── Undo, Back to default, and a warning before an unsaved currency is left behind ── */
function czUndoPush(e,lb){CZ.undo.push({...e,lb});if(CZ.undo.length>20)CZ.undo.shift();}
function czUndo(){
  const e=CZ.undo.pop();if(!e||!S.nation)return;const m=clone(S.nation);
  if('cz' in e){if(e.cz)m.cz=clone(e.cz);else delete m.cz;}
  if('vl' in e){if(e.vl)m.vl=clone(e.vl);else delete m.vl;}
  if(e.flag){m.flag=clone(e.flag);m.log.unshift({t:Date.now(),k:'flag'});m.log=m.log.slice(0,60);S.czFlag=null;}
  SHOP.tryOn=null;CZ.hov=null;CZ.sd=null;commit(m);czVer++;render();toast(`Undone: ${e.lb} is back as it was.`);
}
preApply=(f=>function(k){const n=S.nation;if(n&&PRE.doc&&PRE.doc[k])czUndoPush({cz:n.cz?clone(n.cz):null,flag:clone(n.flag)},'your look, before the preset');return f.apply(this,arguments);})(preApply);
function czResetDirty(k){const raw=(S.nation&&S.nation.cz)||{};return (CZ_RESET[k]||[]).some(f=>f==='a'?!!raw.a:f==='sy'?!!(raw.sy&&Object.keys(raw.sy).length):f==='ds'?raw.ds==='t'||raw.ds==='s':!!raw[f]&&raw[f]!==CZ_DEF[f]);}
function czReset(k){
  if(!CZ_RESET[k]||!S.nation)return;CZ.sd=null;SHOP.tryOn=null;
  czSave(o=>{for(const f of CZ_RESET[k]){if(f==='a')o.a=null;else if(f==='sy')o.sy={};else if(f==='ds')o.ds='l';else o[f]=CZ_DEF[f]||'';}},czSecName(k).toLowerCase()==='finery'?'your finery':'the '+czSecName(k).toLowerCase());
  toast(`${czSecName(k)}: back to the default. Undo puts it back.`);
}
const czCuDirty=()=>{try{return !!(S.nation&&CU.d&&JSON.stringify(CU.d)!==JSON.stringify(cuDraft(S.nation)));}catch(e){return false;}};
/* A currency draft follows the nation while the player leaves it be (23 Nov 2026). Customise keeps the currency it drew
   (CU.d), but much of a currency follows the nation until chosen (cuDefault: the banknote's two colours are the flag's
   first two). A new flag colour (the Flag Studio, Match my flag) therefore left the draft behind: leaving Customise
   asked "Your currency has changes that are not saved", the Note Studio card said Draft waiting, and "Save it and go
   on" kept the old colours for good, so the notes stopped following the flag. At every commit while a draft is open,
   what the player left as it was takes the currency's new value; what they changed stays theirs (a three-way merge of
   the draft d, the currency before a and after b). */
function cuDraftRebase(d,a,b){
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v),copy=v=>v===undefined?undefined:clone(v);
  if(!d||same(a,b))return d;
  const walk=(x,p,q)=>{if(same(x,p))return copy(q);if(!plain(x)||!plain(p)||!plain(q))return x;const o=Object.assign({},x);
    for(const k of new Set([...Object.keys(p),...Object.keys(q)])){if(!(k in x)){if(!(k in p))o[k]=copy(q[k]);continue;}const v=walk(x[k],p[k],q[k]);if(v===undefined)delete o[k];else o[k]=v;}
    return o;};
  return walk(d,a,b);
}
commit=(f=>function(n){
  const d=CU.d,a=d&&S.nation?cuDraft(S.nation):null,r=f.apply(this,arguments);
  try{if(a&&CU.d===d&&S.nation)CU.d=cuDraftRebase(d,a,cuDraft(S.nation));}catch(e){}
  return r;
})(commit);
function czLeaveNote(){
  if(!CZ.leave)return '';
  return `<div class="notice cz-leave" role="alert"><p><b>Your currency has changes that are not saved.</b> Leaving now drops them.</p><div class="row"><button type="button" class="btn" data-act="cz-leave-save">Save it and go on</button><button type="button" class="btn ghost" data-act="cz-leave-go">Leave without saving</button><button type="button" class="linkish small" data-act="cz-leave-stay">Stay here</button></div></div>`;
}
go=(f=>function(v){
  if(S.view==='customise'&&v!=='customise'&&!CZ.leaveOK&&czCuDirty()){CZ.leave={v};render();return;}
  CZ.leaveOK=false;CZ.leave=null;return f.apply(this,arguments);})(go);

/* ── events ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act,v=el.dataset.v;
  if(a==='cz-tab')czSetTab(v,false);
  else if(a==='cz-ctx'){if(!CZ_CTX.some(c=>c[0]===v))return;CZ.ctx=v;czLs('statehood.cz.ctx',v);for(const b of document.querySelectorAll('[data-act="cz-ctx"]')){b.classList.toggle('on',b.dataset.v===v);b.setAttribute('aria-pressed',b.dataset.v===v);}{const sb=document.querySelector('.cz-lv-studio');if(sb)sb.hidden=v!=='note';}czLivePaint();}
  else if(a==='cz-pv'){CZ.pv=!czPvOn();czLs('statehood.cz.pv',CZ.pv?'1':'0');render();}
  else if(a==='cz-undo')czUndo();
  else if(a==='cz-fil'){CZ.f=['own','locked','new'].includes(v)?v:'all';czFilterPaint();const b=document.querySelector(`[data-act="cz-fil"][data-v="${CZ.f}"]`);if(b)b.focus({preventScroll:true});}
  else if(a==='cz-res-all'){CZ.resAll.add(v);czFilterPaint();}
  else if(a==='cz-fil-clear'){CZ.q='';CZ.f='all';const i=document.getElementById('cz-q');if(i){i.value='';i.focus({preventScroll:true});}czFilterPaint();}
  else if(a==='cz-open')czOpenSec(el.dataset.id);
  else if(a==='cz-show')czShow(el.dataset.id);
  else if(a==='cz-show-disp')uxOpen('settings',null,'#set-appearance');
  else if(a==='cz-nw-off'){CZ.fresh=new Set();render();}
  else if(a==='cz-reset')czReset(v);
  else if(a==='cz-leave-go'){const t=CZ.leave&&CZ.leave.v;CZ.leave=null;if(t){CZ.leaveOK=true;go(t);}}
  else if(a==='cz-leave-save'){const t=CZ.leave&&CZ.leave.v;CZ.leave=null;if(cuSave()&&t)go(t);else render();}
  else if(a==='cz-leave-stay'){CZ.leave=null;czTabFor('cz-sec-c');render();uxJump('#cz-sec-c');}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='cz-q'){CZ.q=e.target.value.slice(0,60);CZ.f='all';CZ.resAll.clear();czFilterPaint();}});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList)return;
  if(t.classList.contains('cz-tab')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const i=CZ_TABS.findIndex(x=>x[0]===t.dataset.v),L=CZ_TABS.length;
    const j=e.key==='Home'?0:e.key==='End'?L-1:(i+(e.key==='ArrowRight'?1:-1)+L)%L;czSetTab(CZ_TABS[j][0],true);}
  else if(t.id==='cz-q'&&e.key==='Escape'&&t.value){e.preventDefault();CZ.q='';t.value='';czFilterPaint();}
});
/* pointing at a tile puts it on the preview for as long as the pointer stays. A picker that opens under a resting mouse
   (CZ.still) waits until the mouse has moved a little: the tile that happens to lie there was not pointed at */
function czHover(e){
  if(e.pointerType!=='mouse'||S.view!=='customise'||!S.nation)return;const s=CZ.still;
  if(s){if(s===true){CZ.still=[e.clientX,e.clientY];return;}if(Math.hypot(e.clientX-s[0],e.clientY-s[1])<8)return;CZ.still=null;}
  const el=e.target.closest&&e.target.closest('#main [data-czid]'),id=el?el.dataset.czid:'',cur=CZ.hov?CZ.hov.id:'';
  if(id===cur)return;const k=id?czTryK(id):'';CZ.hov=k?{k,id}:null;if((CZ.hov?CZ.hov.id:'')!==cur)czLivePaint();
}
document.addEventListener('pointerover',czHover);document.addEventListener('pointermove',e=>{if(CZ.still)czHover(e);},{passive:true});

/* ── the Expanded National Chronicle ──
   chron/<uid>/m/<YYYY-MM> {d: {<time>_<edict>: {i, t, o, ti, fx}}, s: {<YYYY-MM-DD>: {p, c, s}}}: a decision under a
   key of its own (so writing it twice changes nothing), and a snapshot a day. The game adds to it while the player is a
   member; firestore.rules refuse writes after, and only the player can read it. Kept for twelve months. */
const CHR={pend:{},t:0,uid:'',docs:null,loading:false,month:'',err:''};
const chrMonth=t=>new Date(t).toISOString().slice(0,7),chrDay=t=>new Date(t).toISOString().slice(0,10);
function chrSeen(){try{return +localStorage.getItem('edictum.chron.t.'+S.uid)||0;}catch(e){return 0;}}
function chrMark(t){try{localStorage.setItem('edictum.chron.t.'+S.uid,String(t));}catch(e){}}
function chrDayDone(){try{return localStorage.getItem('edictum.chron.d.'+S.uid)||'';}catch(e){return '';}}
function chrEntry(n,a){const is=ISSUE_BY_ID[a.id];let ti=a.id;try{ti=is?fill(is.t,n,{}):a.id;}catch(e){}return {i:String(a.id).slice(0,40),t:a.t,o:a.o,ti:String(ti).slice(0,120),fx:String(a.fx||'').slice(0,240)};}
function chrQueue(mk,kind,key,v){(CHR.pend[mk]=CHR.pend[mk]||{d:{},s:{}})[kind][key]=v;clearTimeout(CHR.t);CHR.t=setTimeout(chrFlush,4000);}
function chrSnap(n,now){const s={};for(const [k,v] of Object.entries(n.s||{}))if(typeof v==='number'&&isFinite(v))s[k]=Math.round(v);return {p:Math.round(popNow(n,now)*1000)/1000,c:classify(n.s),s};}
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc)return;
  if(!S.uid||S.mode!=='world'||!shopMember())return;
  const now=Date.now(),since=Math.max(chrSeen(),now-365*DAY);let last=chrSeen();
  for(const a of n.answered||[])if(a&&typeof a.t==='number'&&a.t>since){chrQueue(chrMonth(a.t),'d',a.t+'_'+a.id,chrEntry(n,a));last=Math.max(last,a.t);}
  if(last>chrSeen())chrMark(last);
  const day=chrDay(now);if(chrDayDone()!==day){chrQueue(chrMonth(now),'s',day,chrSnap(n,now));try{localStorage.setItem('edictum.chron.d.'+S.uid,day);}catch(e){}}
});
async function chrFlush(){
  const all=CHR.pend;CHR.pend={};if(!S.db||!S.uid)return;
  for(const [mk,v] of Object.entries(all)){const data={};if(Object.keys(v.d).length)data.d=v.d;if(Object.keys(v.s).length)data.s=v.s;
    try{await S.db.doc('chron/'+S.uid+'/m/'+mk).merge(data);if(CHR.docs){const m=CHR.docs.get(mk)||{d:{},s:{}};Object.assign(m.d=m.d||{},v.d);Object.assign(m.s=m.s||{},v.s);CHR.docs.set(mk,m);}}
    catch(e){if(e&&e.code!=='not_granted'){const p=CHR.pend[mk]=CHR.pend[mk]||{d:{},s:{}};Object.assign(p.d,v.d);Object.assign(p.s,v.s);}}}
  if(S.view==='chronicle')render();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&Object.keys(CHR.pend).length){clearTimeout(CHR.t);chrFlush();}});
function chrLoad(force){
  if(!S.db||!S.uid||CHR.loading||(CHR.docs&&CHR.uid===S.uid&&!force))return;CHR.loading=true;CHR.uid=S.uid;
  S.db.collection('chron/'+S.uid+'/m').get().then(qs=>{
    const m=new Map(),cut=chrMonth(Date.now()-366*DAY);
    for(const d of qs.docs){if(d.id<cut){S.db.doc('chron/'+S.uid+'/m/'+d.id).delete().catch(()=>{});continue;}const v=d.data()||{};m.set(d.id,{d:v.d&&typeof v.d==='object'?v.d:{},s:v.s&&typeof v.s==='object'?v.s:{}});}
    CHR.docs=m;CHR.err='';
  },e=>{CHR.err='The Chronicle could not be loaded. Check your connection and try again.';}).finally(()=>{CHR.loading=false;if(S.view==='chronicle')render();});
}
function chrAll(){const d=[],s=[];for(const [mk,v] of [...(CHR.docs||new Map())].sort((a,b)=>a[0]<b[0]?-1:1)){for(const e of Object.values(v.d||{}))if(e&&typeof e.t==='number')d.push(e);for(const [day,x] of Object.entries(v.s||{}))if(x)s.push({day,...x});}
  d.sort((a,b)=>a.t-b.t);s.sort((a,b)=>a.day<b.day?-1:1);return {d,s};}
function chrInRun(t){return VIP_RUNS.some(r=>r[0]<=t&&t<r[1]);}
function chrCsv(rows){return rows.map(r=>r.map(v=>{const x=v==null?'':String(v);return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;}).join(',')).join('\n')+'\n';}
function chrExport(kind){
  const n=S.nation,{d,s}=chrAll(),slug=shopSlug(n&&n.name);
  if(kind==='json')return shopSave(JSON.stringify({nation:n&&n.name,exported:new Date().toISOString(),decisions:d,snapshots:s},null,1),'application/json','chronicle-'+slug+'.json');
  if(kind==='dcsv')return shopSave(chrCsv([['date','time (UTC)','edict','title','ruling','outcome'],...d.map(e=>[new Date(e.t).toISOString().slice(0,10),new Date(e.t).toISOString().slice(11,16),e.i,e.ti,e.o<0?'vetoed':'option '+(e.o+1),e.fx])]),'text/csv','chronicle-decisions-'+slug+'.csv');
  const keys=[...new Set(s.flatMap(x=>Object.keys(x.s||{})))].sort();
  return shopSave(chrCsv([['date','population (millions)','category',...keys],...s.map(x=>[x.day,x.p,x.c,...keys.map(k=>x.s&&x.s[k])])]),'text/csv','chronicle-snapshots-'+slug+'.csv');
}
function chrPrint(){
  const n=S.nation,{d,s}=chrAll(),w=window.open('','_blank');if(!w){toast('Allow pop-ups for this page to print the Chronicle.');return;}
  const css=[...document.querySelectorAll('link[rel="stylesheet"]')].map(l=>`<link rel="stylesheet" href="${esc(l.href)}">`).join('');
  w.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc('National Chronicle · '+(n?n.name:''))}</title>${css}<style>body{font:12px/1.4 'Public Sans',sans-serif;color:#222;background:#fff;margin:16mm}h1{font:600 22px Georgia,serif}h2{font:600 15px Georgia,serif;margin-top:18px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccc;padding:3px 6px;text-align:left;vertical-align:top}</style></head><body>
<h1>The National Chronicle of ${esc(n?fullName(n):'')}</h1><p>Exported ${esc(shopDate(Date.now()))}. Private record kept for the Chancery Club.</p>
<h2>Decisions</h2><table><tr><th>Date</th><th>Edict</th><th>Ruling</th></tr>${d.map(e=>`<tr><td>${esc(fmtDate(e.t))}</td><td>${esc(e.ti)}</td><td>${e.o<0?'Vetoed':esc(cap1(e.fx||''))}</td></tr>`).join('')}</table>
<h2>Daily snapshots</h2><table><tr><th>Day</th><th>Population (m)</th><th>Category</th></tr>${s.map(x=>`<tr><td>${esc(x.day)}</td><td>${esc(x.p)}</td><td>${esc(x.c)}</td></tr>`).join('')}</table></body></html>`);
  w.document.close();setTimeout(()=>{try{w.focus();w.print();}catch(e){}},400);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="chr-"]');if(!el)return;const a=el.dataset.act;
  if(a==='chr-month'){CHR.month=el.dataset.m;render();}else if(a==='chr-reload')chrLoad(true);else if(a==='chr-print')chrPrint();else if(a.startsWith('chr-x-'))chrExport(a.slice(6));
});
/*@lazy-page pages*/
function chrView(now){
  const n=S.nation;if(!n)return '';
  const v=shopVip(),member=shopMember(),head=`<header class="vh"><p class="eyebrow">The Chancery Club · private to you</p><h1>National Chronicle</h1><p>Twelve months of the decisions of ${esc(theName(n))}, and a snapshot of the nation for each day you govern. Only you can read it.</p></header>`;
  if(S.mode!=='world'||!S.uid)return head+'<p class="notice">The Chronicle is kept on the server. Reconnect to read it.</p>';
  chrLoad();
  if(CHR.err)return head+`<div class="notice" role="alert"><p>${esc(CHR.err)}</p><button type="button" class="btn ghost" data-act="chr-reload">Try again</button></div>`;
  if(!CHR.docs)return head+'<p class="hint">Opening the Chronicle…</p>';
  const months=[...CHR.docs.keys()].sort().reverse();
  const status=member?`<p class="notice">Recording while your membership lasts (paid until ${esc(shopDate(v.until))}).</p>`
    :`<p class="notice">Read-only. ${v?`Your membership ended on ${esc(shopDate(v.until))}`:'The Chronicle records while you are a member of the Chancery Club'}; everything recorded stays here, and recording resumes if you rejoin.</p>`;
  if(!months.length)return head+status+(member?'<div class="empty"><p class="empty-h">Nothing recorded yet</p><p>Decide an edict, or come back tomorrow, and the Chronicle begins.</p></div>':`<div class="empty"><p class="empty-h">The Chronicle is kept for members of the Chancery Club</p><p>It records every decision and a daily snapshot of your nation, for twelve months, private to you.</p><div class="empty-act"><button class="btn ghost" data-act="go" data-v="shop">About the Chancery Club</button></div></div>`);
  const mk=months.includes(CHR.month)?CHR.month:months[0],doc=CHR.docs.get(mk)||{d:{},s:{}};
  const dec=Object.values(doc.d||{}).filter(e=>e&&typeof e.t==='number').sort((a,b)=>b.t-a.t);
  const [y,m]=mk.split('-').map(Number),first=Date.UTC(y,m-1,1),days=new Date(Date.UTC(y,m,0)).getUTCDate(),today=chrDay(now),rows=[];
  for(let k=days;k>=1;k--){const t=first+(k-1)*DAY,day=chrDay(t);if(day>today)continue;const x=doc.s&&doc.s[day];
    rows.push(x?`<tr><td>${esc(fmtDayUTC(t))}</td><td class="num">${esc(fmtPop(x.p))}</td><td>${esc(x.c||'')}</td><td class="num">${x.s?Math.round(x.s.econ||0):''}</td><td class="num">${x.s?Math.round(x.s.happy||0):''}</td></tr>`
      :`<tr class="chr-gap"><td>${esc(fmtDayUTC(t))}</td><td colspan="4">${!chrInRun(t+DAY-1)&&!chrInRun(t)?'Not recorded: not a member that day.':'No snapshot: a day is noted when your nation is open in the game.'}</td></tr>`);}
  return `${head}${status}
  <nav class="chr-months" aria-label="Months of the Chronicle">${months.map(k=>`<button type="button" class="chip-btn${k===mk?' on':''}" data-act="chr-month" data-m="${k}" aria-pressed="${k===mk}">${esc(new Date(k+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}))}</button>`).join('')}</nav>
  <div class="row chr-x"><button type="button" class="btn ghost sm" data-act="chr-x-dcsv">Decisions (CSV)</button><button type="button" class="btn ghost sm" data-act="chr-x-scsv">Snapshots (CSV)</button><button type="button" class="btn ghost sm" data-act="chr-x-json">Everything (JSON)</button><button type="button" class="btn ghost sm" data-act="chr-print">Print</button></div>
  <section class="section"><h2 class="h2">Decisions</h2>${dec.length?`<ol class="chr-dec">${dec.map(e=>`<li><span class="when">${esc(fmtDate(e.t))}, ${esc(fmtTime(e.t))}</span><b>${esc(e.ti)}</b><span>${e.o<0?'Vetoed.':esc(cap1(e.fx||''))+(e.fx&&!/[.!?]$/.test(e.fx)?'.':'')}</span></li>`).join('')}</ol>`:'<p class="hint">No decisions recorded this month.</p>'}</section>
  <section class="section"><h2 class="h2">Daily snapshots</h2><div class="tbl-wrap"><table class="tbl chr-tbl"><caption class="sr">Snapshots for ${esc(mk)}</caption><thead><tr><th scope="col">Day</th><th scope="col">Population</th><th scope="col">Category</th><th scope="col">Economy</th><th scope="col">Happiness</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></section>`;
}
VIEWS_EXT.chronicle=now=>chrView(now);

/* ───────── quieter notices: compact toasts, a bell that counts what needs you, and the player's own say ─────────
   A toast is a reward (an achievement, an artefact, a set: it carries links), a tutorial step, or plain feedback.
   Rewards are always in the bell, so their toasts may wait there: in a nation's first hour, or always, as the
   player chooses in Settings (NTF, kept on this device). Several rewards queued at once become one toast. The bell's
   number counts only what needs the player (BELL_ACT); anything else new shows as a dot, and whole kinds of notice
   can be left out of the bell altogether. */
const NTF_KEY='statehood.notif';
const NTF_GROUPS=[['ach','Achievements and rank',['ach']],['museum','Museum finds and digs',['museum','dig']],['build','Finished buildings',['build']],['city','City reminders: empty blocks, mayors, room for a city',['cxtodo']],['mile','Population milestones',['mile','mile0']],
  ['games','The Games',['games','gres','host','hostwin']],['news','The Dispatch and Flock',['dispatch','flock']],['space','Space and the belt',['space','belt']],['gift','Gifts',['gift']],
  ['wnd','The Great Statue, the Great Lighthouse and the Great Dam',['wnd','lth','dam']],['sym','National symbols',['sym']],['alli','Alliance news',['aljoin','alleave','aladmit']],['rmbre','Replies to your messages on the region board',['rmbre']],['cbre','Replies on Community Board topics you follow',['cbre']],['devnews','Results of development news polls you voted in',['nwpoll']],['prv','Room for another province, state or county',['provroom']],['research','Research: discoveries and finished works',['rsd','rsw','rsi','rsx','rsc']]];
const BELL_ACT=new Set(['msg','war','npcwar','conq','cede','hand','alremove','caught','cov','blockade','dig','gift','exp','land','trade','alli']);
const NTF=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(NTF_KEY)||'{}')||{};}catch(e){d={};}
  return {vol:['all','few','min','off'].includes(d.vol)?d.vol:'auto',rw:['auto','on','off'].includes(d.rw)?d.rw:'auto',tut:d.tut===0?0:1,badge:d.badge==='all'?'all':'act',nws:d.nws==='off'?'off':'on',nwc:d.nwc===0?0:1,nvd:d.nvd===0?0:1,mute:Array.isArray(d.mute)?d.mute.filter(k=>NTF_GROUPS.some(g=>g[0]===k)):[]};})();
function ntfSave(){try{localStorage.setItem(NTF_KEY,JSON.stringify(NTF));}catch(e){}}
const ntfMuted=k=>NTF.mute.some(g=>(NTF_GROUPS.find(x=>x[0]===g)||[,,[]])[2].includes(k));
const ntfFirstHour=()=>!!(S.nation&&Date.now()-(S.nation.founded||0)<3600e3);
const TOAST_RW=/^(Achievements? earned|Achievements recorded|\d+ achievements|New in the Museum|\d+ new artefacts|Sets? complete|Half of |.* collection is complete|The Museum of Progress has opened)/;
function toastKind(item){if(item.k)return item.k;if(item.links&&item.links.length||TOAST_RW.test(item.m))return 'rw';if(/^(Step done|List complete)/.test(item.m))return 'tut';return '';}
/* the game telling something by itself, rather than answering the player: marked, so the pop-up volume can tell (nw; 2026-12-25-toast-volume.js) */
function toastNews(t){toast(t&&typeof t==='object'?{...t,nw:1}:{m:t,nw:1});}
toast=(f=>function(msg){
  const m=String(msg&&typeof msg==='object'?msg.m:msg??'').trim(),links=msg&&typeof msg==='object'&&Array.isArray(msg.links)?msg.links:[],k=toastKind({m,links,k:msg&&typeof msg==='object'&&typeof msg.k==='string'?msg.k:''});
  if(k==='rw'&&(NTF.rw==='off'||NTF.rw==='auto'&&ntfFirstHour()))return;
  if(k==='tut'&&!NTF.tut)return;
  return f.apply(this,arguments);
})(toast);
/* rewards waiting together are told once: the first, and how many more the bell holds */
toastNext=(f=>function(){
  const c=TOASTQ.cur,q=TOASTQ.q;
  if(!c&&q.length>1&&toastKind(q[0])==='rw'){const more=q.slice(1).filter(x=>toastKind(x)==='rw');
    if(more.length){TOASTQ.q=[{...q[0],m:q[0].m+` And ${more.length===1?'one more reward':more.length+' more rewards'}: open the bell to see ${more.length===1?'it':'them'}.`,links:(q[0].links||[]).concat(...more.map(x=>x.links||[])).slice(0,6)}].concat(q.slice(1).filter(x=>toastKind(x)!=='rw'));}}
  return f.apply(this,arguments);
})(toastNext);
/* the bell: muted kinds are left out, and the number is what needs you */
notifItems=(f=>function(now){const r=f.apply(this,arguments);if(NTF.mute.length)r.ev=r.ev.filter(x=>!ntfMuted(x.k));return r;})(notifItems);
function notifFresh(now){const n=S.nation;if(!n)return {act:0,info:0};const {pin,ev}=notifItems(now),seen=n.seen||0,nw=ev.filter(x=>x.t>seen&&!x.read);
  const act=pinNew(n,pin).length+nw.filter(x=>NTF.badge==='all'||BELL_ACT.has(x.k)).length;return {act,info:nw.length+pinNew(n,pin).length-act};}
notifCount=function(now){return notifFresh(now).act;};
bellButton=function(now){const {act,info}=notifFresh(now),c=act,dot=!c&&info>0;
  return `<button class="bell${S.notifOpen?' on':''}" data-act="notif" aria-expanded="${!!S.notifOpen}" aria-label="Notifications${c?', '+c+' new':dot?', something new':''}">${BELL_SVG}<span class="bell-n${dot?' dot':''}"${c||dot?'':' hidden'}>${c?(c>99?'99+':c):''}</span></button>`;};
refreshBell=function(now){
  const b=document.querySelector('.bell-n');if(!b)return;const {act,info}=notifFresh(now),dot=!act&&info>0,t=act?(act>99?'99+':String(act)):'',l='Notifications'+(act?', '+act+' new':dot?', something new':'');
  if(b.textContent!==t)b.textContent=t;if(b.hidden!==!(act||dot))b.hidden=!(act||dot);b.classList.toggle('dot',dot);
  const bt=b.closest('.bell');if(bt&&bt.getAttribute('aria-label')!==l)bt.setAttribute('aria-label',l);
};
/* Settings: Notifications */
function ntfSection(){
  const seg=(lab,id,opts,cur,f)=>`<div class="cz-drow"><span class="cz-dl" id="${id}">${lab}</span><div class="seg cz-seg" role="group" aria-labelledby="${id}">${opts.map(([v,l])=>`<button type="button" id="${id}-${v}" class="seg-b${String(cur)===String(v)?' on':''}" data-act="ntf" data-f="${f}" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</div></div>`;
  return `<section class="sg-card" id="set-notif"><h3 class="sg-ch">In the game <span class="sg-scope">This device</span></h3>
    <p class="hint fs-hint">Everything still goes in the bell; these choose what pops up, and what the bell counts.</p>
    <div class="cz-disp">
      ${seg('Pop-ups for achievements and finds','ntf-rw',[['auto','Quiet for the first hour'],['on','Always'],['off','Never, bell only']],NTF.rw,'rw')}
      ${seg('Pop-ups for tutorial steps','ntf-tut',[[1,'Show'],[0,'Hide']],NTF.tut,'tut')}
      ${seg('The bell’s number counts','ntf-badge',[['act','What needs me'],['all','Everything new']],NTF.badge,'badge')}
      ${seg('Pop-up for new development news','ntf-nws',[['on','Show'],['off','Hide']],NTF.nws,'nws')}
      ${seg('Count new development news in the menu','ntf-nwc',[[1,'Show'],[0,'Hide']],NTF.nwc,'nwc')}
      ${seg('Dots in the menu for news since your last visit','ntf-nvd',[[1,'Show'],[0,'Hide']],NTF.nvd,'nvd')}
      <div class="cz-drow"><span class="cz-dl" id="ntf-mute-l">Show in the bell</span><div class="ntf-mute" role="group" aria-labelledby="ntf-mute-l">${NTF_GROUPS.map(([k,l])=>`<label class="tog"><input type="checkbox" data-ntf-mute="${k}"${NTF.mute.includes(k)?'':' checked'}> ${esc(l)}</label>`).join('')}</div></div>
    </div><p class="hint">Messages, wars, trade offers, land credits, alliance invitations and matters in your cities always show, and always count.</p></section>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="ntf"]');if(!el)return;const f=el.dataset.f,v=el.dataset.v;
  if(f==='vol'&&['auto','all','few','min','off'].includes(v))NTF.vol=v;else if(f==='rw'&&['auto','on','off'].includes(v))NTF.rw=v;else if(f==='tut')NTF.tut=v==='1'?1:0;else if(f==='badge')NTF.badge=v==='all'?'all':'act';else if(f==='nws')NTF.nws=v==='off'?'off':'on';else if(f==='nwc')NTF.nwc=v==='0'?0:1;else if(f==='nvd')NTF.nvd=v==='0'?0:1;else return;ntfSave();render();});
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.ntfMute;if(!k)return;NTF.mute=NTF.mute.filter(x=>x!==k);if(!e.target.checked)NTF.mute.push(k);ntfSave();refreshBell(Date.now());});

/* ── the Nation page: one card for what waits, instead of a banner for each ── */
nationNotes=(f=>function(n,cnt,now){
  if(pgGuided(n))return f.apply(this,arguments);
  const cr=landCredits(n),items=[];
  if(cnt)items.push({v:'issues',k:chamberOf(n).house,t:`${cnt===1?'One edict awaits':cnt+' edicts await'} ${chamberOf(n).notice}.`,b:'Open edicts',s:`${cnt} ${cnt===1?'edict':'edicts'} to decide`});
  if(cr)items.push({v:'map',k:'Land office',t:`You have ${cr} land ${cr===1?'credit':'credits'} to spend. Choose where ${n.name} grows next.`,b:'Open the map',s:`${cr} land ${cr===1?'credit':'credits'} to spend`});
  /* the other notices (holiday, war, alliances, trade) are rare and urgent, and keep their own banners */
  const rest=`${asmStrip('home',now)}${crsNotice(n,now)}${ldrNotice(n,now)}${awayNotice(n,now)}${warNotice()}${allianceNotice()}${tradeNotice()}`;
  if(!items.length)return rest;const [a,...more]=items;
  return `<section class="nx-card" aria-label="Waiting for you"><button class="notice nx-main" data-act="go" data-v="${a.v}"><span class="notice-k">${esc(a.k)}</span><span>${esc(a.t)}</span><span class="notice-go">${esc(a.b)} →</span></button>${more.length?`<p class="nx-more"><span class="lbl">Also waiting</span>${more.map(x=>`<button type="button" class="chip-btn" data-act="go" data-v="${x.v}">${esc(x.s)}</button>`).join('')}</p>`:''}</section>${rest}`;
})(nationNotes);

/* ── the World page's region maps: the ones on screen first, a soft placeholder until each is drawn ──
   Only maps within a screen of the window are drawn (22 Dec 2026); the others as the reader comes near them. */
let wrIO=null;
wrDrawSoon=function(){if(wrQ)return;wrQ=true;wrkLoad().then(()=>requestAnimationFrame(function step(){
  const all=[...document.querySelectorAll('canvas.wr-map:not([data-done])')];if(!all.length){wrQ=false;return;}
  let near=all;
  if(typeof IntersectionObserver==='function'){
    if(!wrIO)wrIO=new IntersectionObserver(es=>{let k=false;for(const e of es){e.target._wrNear=e.isIntersecting;k=k||e.isIntersecting;}if(k)wrDrawSoon();},{rootMargin:'100% 0px'});
    for(const x of all)if(!x._wrIO){x._wrIO=true;wrIO.observe(x);}
    near=all.filter(x=>x._wrNear);if(!near.length){wrQ=false;return;}
  }
  const c=near.find(x=>{const r=x.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;})||near[0];try{drawRegionPreview(c);}catch(e){}c.dataset.done=c.dataset.done||'x';requestAnimationFrame(step);}));};


/* ───────── goods and iron, balanced (2026-11-09) ─────────
   1. The state keeps a share: the stockpile always gains GB.SHARE of what the land and buildings make (less what is
      exported), even when the people use it all. 2. Goods: a richer base (0.6), and a small boost that grows with the
      square root of the population. 5. A resource below the price of the cheapest thing it buys gains at least
      GB.TRICKLE a day. (3: plains iron, iron demand and the Ore Pits; 4: the cheaper Factory; 7: the desk and ranks are
      in their own places above.) 6. The Bureau's market on the Trade page. 8. The goods bar says why a resource is slow. */
const GB={SHARE:0.3,POP_K:0.35,TRICKLE:1,MKT_DAY:220,MKT_HI:0.7,MKT_LO:0.4};
const GB_VAL={food:1,timber:1.2,iron:3,oil:3,goods:3};
const GB_MIN=(()=>{const o={};for(const r of RES){let m=Infinity;for(const c of [CITY_COST,...Object.values(BUILDINGS).map(b=>b.cost||{})])if(c[r]>0&&c[r]<m)m=c[r];o[r]=m;}return o;})();
const gbPopGoods=n=>{try{return GB.POP_K*Math.sqrt(Math.max(0,popNow(n)));}catch(e){return 0;}};
{const m=MILESTONES.find(m=>(m.b||[]).includes('mine'));if(m&&!m.b.includes('orepit'))m.b.push('orepit');}
stockRates=(f=>function(n){
  const o=f.apply(this,arguments);let E,i;try{E=economy();i=E.byDoc.get(n);}catch(e){return o;}if(i===undefined)return o;
  for(const r of RES){const fl=GB.SHARE*Math.max(0,E.prod[r][i]-E.exp[r][i]);if(fl>o[r])o[r]=fl;}
  o.food*=1-foodSpoilAt(E.T,i);
  if(n&&!n.npc){o.goods+=gbPopGoods(n);const st=n.stock||START_STOCK;for(const r of RES)if(isFinite(GB_MIN[r])&&num0(st[r])<GB_MIN[r]&&o[r]<GB.TRICKLE)o[r]=GB.TRICKLE;}
  if(n&&!n.npc){const a=cityState(E.T).agg[i],count=a&&a.cities||0;for(const r in CITY_BASE_INCOME)o[r]+=count*CITY_BASE_INCOME[r];}
  return o;
})(stockRates);

/* ───────── the Granary (2026-11-12) ─────────
   Counters the food that spoils on its way to the stockpile (FOOD_SPOIL, next to DEMAND): one per nation, and the best one
   a nation holds sets its spoilage through GRANARY_LEFT. Its upgrades (ugx: they do their own thing, not +x% of a base
   effect) cut the spoilage further, and at gold none spoils. nbCity records the best level held as agg.gran. */
Object.assign(BUILDINGS,{
  granary:{n:'Granary',c:'prod',one:1,ugx:1,d:`Less food spoils on its way to your stockpile: ${spoilPct(FOOD_SPOIL*GRANARY_LEFT[0])}% instead of ${spoilPct(FOOD_SPOIL)}%. Each upgrade cuts it further (${GRANARY_LEFT.slice(1,-1).map(f=>spoilPct(FOOD_SPOIL*f)+'%').join(', ')}), and at gold none spoils at all. One per nation.`,q:'Forty thousand sacks of grain, a weighbridge nobody trusts, and a cat on the payroll as Head of Pest Control.',cost:{timber:15,goods:10},h:3,icon:'silo'}
});
{const m=MILESTONES.find(m=>m.p===6);m.b=(m.b||[]).concat('granary');}
DC_GLYPH.silo={w:4.5,h:4.5,f:(q,x)=>{for(const [i,h] of [[0,3.1],[1,3.8],[2,3.1]]){const bx=x+i*1.3;q.rect('back',bx,-h,1.15,h,{ol:1});q.poly('roof',[[bx-0.1,-h],[bx+0.575,-h-0.6],[bx+1.25,-h]],{ol:1});q.ln('ink',-0.5,[[bx,-h*0.36],[bx+1.15,-h*0.36]],[[bx,-h*0.7],[bx+1.15,-h*0.7]]);}q.rect('cut',x+1.6,-0.9,0.55,0.9);q.ln('ink',-0.85,[[x+4.3,0],[x+4.3,-4.5]],[[x+4.3,-4.45],[x+2.15,-4.15]]);}};
nbCity=(f=>function(a,ct){f.apply(this,arguments);if(ct.done.includes('granary')){const u=(ct.ug&&ct.ug.granary)||0;if(!(a.gran>=u))a.gran=u;}})(nbCity);
/* the Granary's upgrade texts: what spoils now and after the next block */
const granaryLine=g=>g>=GRANARY_LEFT.length-1?'no food spoils at all':`${spoilPct(FOOD_SPOIL*GRANARY_LEFT[g])}% of your food spoils instead of ${spoilPct(FOOD_SPOIL)}%`;

/* where a resource's day comes from, for the goods bar's explanation */
function gbWhy(n,r){
  let E,i;try{E=economy();i=E.byDoc.get(n);}catch(e){return '';}if(i===undefined)return '';
  const made=E.prod[r][i],used=E.dem[r][i],st=n.stock||START_STOCK;
  if(isFinite(GB_MIN[r])&&num0(st[r])<GB_MIN[r])return `${RES_INFO[r][0]} is low, so the state tops it up by ${GB.TRICKLE} a day until you can afford the next thing that needs it.`;
  if(r==='oil'&&made<0.05)return 'There is no oil on your land: claim land with a deposit, sign a deposit edict, or buy it at the Bureau’s market.';
  const fix={food:`Farm Estates, a Harbour, food bought in trade or more lowland help (the people out on your land eat ${fmtAmt(FOOD_EAT)} a hex a day, more than hills and mountains grow), and a Granary keeps more of it from spoiling.`,timber:`A Sawmill or forest land helps (the people out on your land burn ${fmtAmt(TIMBER_BURN)} a hex a day as firewood).`,iron:'An Iron Mine on hills, Ore Pits elsewhere, or hilly land helps.',oil:'Oil Wells near a deposit help.',goods:'A Factory, a Harbour or a University helps; so do a stronger economy and science.'}[r];
  return made<=used?`Your people use all the ${resName(r)} your land makes (${fmtAmt(made)} made, ${fmtAmt(used)} used a day), so only the state’s share reaches the stockpile. ${fix}`:`${fix}`;
}
c3Strip=(f=>function(n,now,o){
  const h=f.apply(this,arguments);if(!h||(o&&o.compact)||!n||n.npc)return h;
  let rt;try{rt=stockRates(n);}catch(e){return h;}const cap=stockCap(n),st=stockNow(n,now||Date.now());
  const slow=RES.filter(r=>rt[r]<0.5&&st[r]<cap);if(!slow.length)return h;
  const lines=slow.slice(0,2).map(r=>`<li><b>${esc(RES_INFO[r][0])} is slow.</b> ${esc(gbWhy(n,r))}</li>`).join('');
  return h+`<div class="gb-why" role="note"><ul>${lines}</ul><div class="row"><button type="button" class="linkish small" data-act="gb-flows">See Budget &amp; flows</button><button type="button" class="linkish small" data-act="gb-market">Trade at the Bureau’s market</button></div></div>`;
})(c3Strip);

/* the stockpile's day, line by line: click a resource on the goods bar (or the Cities stockpile) for a modal that
   lists everything that makes it, uses it, trades it and tops it up, adding up to the "+x a day" shown */
function rbdParts(n,r){
  const E=economy(),i=E.byDoc.get(n);if(i===undefined)return null;
  const T=E.T,x=T.list[i],made=[],used=[],trade=[],stock=[];
  let base=0;
  if(r==='goods'){const s=x.n.s||{};base=econSize(x)*(0.7+(s.econ==null?50:s.econ)/150+(s.sci==null?40:s.sci)/150);made.push(['Industry (size, economy and science)',base]);}
  else{const Y=CELL_RES[r];let h=0;for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&Y[c]){base+=Y[c];h++;}made.push([`Your land (${fmt0(h)} hex${h===1?'':'es'} that yield it)`,base]);}
  const pol=x.n.policies||{};let run=base;
  for(const k in RES_POL)if(pol[k]&&RES_POL[k][r]){const m=lawRes(x.n,k,r),d=run*(m-1);run*=m;made.push([`Policy: ${POLICIES[k]?POLICIES[k][0]:k} (${m>1?'+':'−'}${lawPct(m)}%)`,d]);}
  const CSt=cityState(T),a=CSt.agg[i];let cs=0;
  for(const ct of CSt.all){if(!ct.active||ct.hi!==i||!ct.buildOutput)continue;const v=ct.buildOutput[r]||0;if(Math.abs(v)<0.05)continue;cs+=v;made.push([`${ct.nm}${ct.cap?' (capital)':''}: buildings`,v,1]);}
  const net=(a?a.add[r]:0)-cs;if(Math.abs(net)>=0.05)made.push(['Links between your cities',net,1]);
  const mOther=E.prod[r][i]-run-(a?a.add[r]:0);if(Math.abs(mOther)>=0.05)made.push(['Other sources',mOther]);
  if(E.exp[r][i]>=0.05)trade.push(['Exports in trade deals',-E.exp[r][i]]);
  const im=E.sup[r][i]-E.prod[r][i]+E.exp[r][i];if(Math.abs(im)>=0.05)trade.push([`Imports in trade deals${(pol.importTariffs)?' (after tariffs)':''}`,im]);
  used.push(['Your people',-econSize(x)*DEMAND[r]]);
  if(r==='food'&&E.eat&&E.eat[i]>=0.05){const z=econSize(x),k=Math.max(0,E.held[i]-z),t=foodTier(x.pop);used.push([`People out on your land (${fmt0(k)} hex${k===1?'':'es'} beyond your core of ${fmt0(z)}, ${fmtAmt(FOOD_EAT*t)} each${t>1?`: ${fmtAmt(FOOD_EAT)} and ${Math.round((t-1)*100)}% more for ${fmt0(FOOD_TIERS[Math.round((t-1)/FOOD_TIER_K)-1])}M+ people`:''})`,-E.eat[i]]);}
  if(r==='timber'&&E.burn&&E.burn[i]>=0.05){const k=Math.round(E.burn[i]/TIMBER_BURN);used.push([`Firewood for the people out on your land (${fmt0(k)} hex${k===1?'':'es'} beyond your core of ${fmt0(econSize(x))}, ${fmtAmt(TIMBER_BURN)} each)`,-E.burn[i]]);}
  if(a&&a.up[r]>=0.05)used.push(['Building upkeep',-a.up[r]]);
  if(E.drUp&&E.drUp[r]&&E.drUp[r][i]>=0.05)used.push(['Joint military training',-E.drUp[r][i]]);
  const left=E.sup[r][i]-E.dem[r][i];let got=Math.max(0,left);
  stock.push([left>=0?'What is left over':'Nothing left over (your people use more than you have)',got]);
  const add=(l,v)=>{if(Math.abs(v)>=0.05){stock.push([l,v]);got+=v;}};
  try{add('Space colonies',spIncome(n)[r]||0);}catch(e){}
  try{let b=0;for(const q of [btTrickle(n),btProvision(n)])b+=q[r]||0;if(b){const nv=Math.max(0,got+b);add('The asteroid belt',nv-got);}}catch(e){}
  try{const id=flIdOf(n);if(id)add('Fading bonuses',flResRate(n,flFx(id,n))[r]||0);}catch(e){}
  const share=GB.SHARE*Math.max(0,E.prod[r][i]-E.exp[r][i]);if(share>got)add(`Top-up to the state’s share (${Math.round(GB.SHARE*100)}% of what you make)`,share-got);
  if(r==='food'&&got>0){const f=foodSpoilAt(T,i),sp=got*f;if(sp>=0.05)stock.push([f<FOOD_SPOIL?`Spoils on the way (${spoilPct(f)}%, down from ${spoilPct(FOOD_SPOIL)}% with your buildings)`:`Spoils on the way (${spoilPct(f)}%; a Granary cuts it)`,-sp]);got-=sp;}
  if(r==='goods'&&!n.npc)add('Your population’s own goods',gbPopGoods(n));
  const st0=n.stock||START_STOCK;if(!n.npc&&isFinite(GB_MIN[r])&&num0(st0[r])<GB_MIN[r]&&got<GB.TRICKLE)add('State top-up while it is low',GB.TRICKLE-got);
  if(!n.npc&&a&&CITY_BASE_INCOME[r])add(`City base income (${a.cities} active ${a.cities===1?'city':'cities'})`,a.cities*CITY_BASE_INCOME[r]);
  /* the cabinet briefings' rises and cuts (n.bfx), laid on last: what the rate is with them, less what it is without */
  try{const a=stockRates(n)[r];let b=a;bfOff++;try{b=stockRates(n)[r];}finally{bfOff--;}add('Cabinet briefings',a-b);}catch(e){}
  const all=stockRates(n)[r],tot=stockFlow(n)[r];add('Other effects',all-got);if(all-tot>=0.05){const pay=Math.min(all-tot,mtcPays(n,r));add(`${mtcName(n)}: running costs`,-pay);add(`${mtcName(n)}: turned into Research Credits`,pay-(all-tot));}
  return {made,used,trade,stock,prod:E.prod[r][i],left,tot};
}
const rbdNum=v=>`<span class="${v<-0.04?'rbd-neg':''}">${v<-0.04?'−':'+'}${fmtAmt(Math.abs(v))}</span>`;
function rbdRows(a){return a.map(([l,v,sub])=>`<tr${sub?' class="rbd-sub"':''}><td>${esc(l)}</td><td>${rbdNum(v)}</td></tr>`).join('');}
function rbdHTML(n,r){
  let P;try{P=rbdParts(n,r);}catch(e){P=null;}
  const nm=RES_INFO[r][0],now=Date.now(),cap=stockCap(n),st=stockNow(n,now)[r];
  const body=P?`<p class="rbd-sum">${fmtStock(st)} of ${cap} in the stockpile, ${st>=cap?'which is full: nothing more is added until you spend some':`gaining ${stkRate()==='h'?`<b>${stkHr(P.tot)}</b> an hour`:`<b>${fmtAmt(P.tot)}</b> a day${stkRate()==='b'?`, ${stkHr(P.tot)} an hour`:''}`}`}.</p>
    <h3 class="rbd-sec">Made</h3><table class="rbd-t">${rbdRows(P.made)}<tr class="rbd-tot"><td>Made a day</td><td>${rbdNum(P.prod)}</td></tr></table>
    ${P.trade.length?`<h3 class="rbd-sec">Trade</h3><table class="rbd-t">${rbdRows(P.trade)}</table>`:''}
    <h3 class="rbd-sec">Used</h3><table class="rbd-t">${rbdRows(P.used)}<tr class="rbd-tot"><td>Left over a day</td><td>${rbdNum(P.left)}</td></tr></table>
    <h3 class="rbd-sec">Into the stockpile</h3><table class="rbd-t">${rbdRows(P.stock)}<tr class="rbd-tot"><td>Stockpile gains a day</td><td>${rbdNum(P.tot)}</td></tr></table>
    ${(()=>{const w=gbWhy(n,r);return w?`<p class="rbd-note">${esc(w)}</p>`:'';})()}${ifcLine(n,r)}`:`<p class="rbd-sum">Settle on the map first: your stockpile fills from the land you hold.</p>`;
  return `<div class="rbd-modal" role="dialog" aria-modal="true" aria-labelledby="rbd-h"><button type="button" class="rbd-scrim" data-act="rbd-close" aria-label="Close" tabindex="-1"></button>
    <div class="rbd-sheet"><button type="button" class="rbd-x linkish small" data-act="rbd-close" id="rbd-x">Close</button>
    <p class="eyebrow">Stockpile</p><h2 class="rbd-h" id="rbd-h">${resIco(r)}${esc(nm)}</h2>${body}
    <div class="row" style="margin-top:14px"><button type="button" class="linkish small" data-act="gb-flows">See Budget &amp; flows</button><button type="button" class="linkish small" data-act="gb-market">Trade at the Bureau’s market</button></div></div></div>`;
}
let rbdOpen=null,rbdBack=null;
function rbdShow(r){
  if(!S.nation||!RES.includes(r))return;let el=document.getElementById('rbd-root');
  if(!el){el=document.createElement('div');el.id='rbd-root';document.body.appendChild(el);}
  rbdOpen=r;el.innerHTML=rbdHTML(S.nation,r);const x=document.getElementById('rbd-x');if(x)x.focus();
}
function rbdHide(){const el=document.getElementById('rbd-root');if(el)el.innerHTML='';rbdOpen=null;const b=rbdBack;rbdBack=null;if(b&&b.isConnected)b.focus();}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='res-bd'){rbdBack=el;rbdShow(el.dataset.r);return;}
  if(a==='rbd-close'){rbdHide();return;}
  if(rbdOpen&&el.closest('#rbd-root'))rbdHide();
});
document.addEventListener('keydown',e=>{if(rbdOpen&&e.key==='Escape'){e.preventDefault();rbdHide();}});

/* 6: the Bureau's market. Swap a surplus for what is short, at the Bureau's price: the better the first goods of the day,
   then less for every unit already sold today (GB.MKT_DAY units in all), so the market helps but never replaces trade.
   n.mkt {d: the day, q: units handed over that day} */
const MKT={give:'food',get:'goods',q:'',msg:''};
const gbDay=t=>Math.floor((t||Date.now())/DAY);
NORM_HOOKS.push((n,d)=>{const m=d&&d.mkt;if(m&&Number.isInteger(m.d)&&typeof m.q==='number'&&isFinite(m.q))n.mkt={d:m.d,q:clamp(m.q,0,GB.MKT_DAY)};});
function gbSold(n,now){const m=n&&n.mkt;return m&&m.d===gbDay(now)?m.q:0;}
/* the market opens afresh at midnight UTC: said in the player's own time, so a full day never reads as stuck */
const gbOpens=now=>fmtTime((gbDay(now)+1)*DAY);
const gbClosed=now=>`The Bureau’s market has taken all it will today. It opens again at ${gbOpens(now)}, your time.`;
function gbQuote(n,give,get,q,now){
  if(!RES.includes(give)||!RES.includes(get)||give===get)return {err:'Choose two different resources.'};
  q=Math.floor(+q||0);if(q<1)return {err:'Choose how much to hand over.'};
  const sold=gbSold(n,now),left=Math.max(0,GB.MKT_DAY-sold);if(left<1)return {err:gbClosed(now)};
  if(q>left)return {err:`The market takes ${left} more today.`};
  const st=stockNow(n,now);if(q>st[give]+1e-6)return {err:`You have ${fmtStock(st[give])} ${resName(give)}.`};
  /* the price at the middle of this sale: from GB.MKT_HI for the day's first unit down to GB.MKT_LO for its last */
  const mid=(sold+q/2)/GB.MKT_DAY,rate=GB.MKT_HI-(GB.MKT_HI-GB.MKT_LO)*clamp(mid,0,1);
  const out=Math.floor(q*GB_VAL[give]/GB_VAL[get]*rate*10)/10;
  if(out<1)return {err:`That is too little ${resName(give)} for a whole unit of ${resName(get)}.`};
  const room=stockCap(n)-st[get];if(out>room+1e-6)return {err:`Your stores hold ${fmtStock(Math.max(0,room))} more ${resName(get)}.`};
  return {q,out,rate,left};
}
function gbBump(n,k,by,now){if(!n.tly||typeof n.tly!=='object')n.tly={};n.tlf=n.tlf||{};if(Object.keys(n.tly).length>=TALLY_MAX&&!(k in n.tly))return;n.tly[k]=(n.tly[k]||0)+by;if(!n.tlf[k])n.tlf[k]=now;}
/* the market's achievements, under Economy & trade */
achDef('eco','eco-mkt1','b','A Fair Exchange','Make your first exchange at the Bureau’s market, on the Trade page.',1,x=>aT(x,'mkt'));
achDef('eco','eco-mkt10','s','Regular at the Counter','Make ten exchanges at the Bureau’s market.',10,x=>aT(x,'mkt'));
achDef('eco','eco-mkt500','g','Merchant of the Bureau','Hand over 500 units in all at the Bureau’s market.',500,x=>aT(x,'mktq'));
achDef('eco','eco-mktall','s','Something of Everything','Receive each of the five resources from the Bureau’s market.',5,x=>RES.filter(r=>aT(x,'mktg:'+r)>0).length);
achDef('eco','eco-mktfull','b','Closing Time',`Use up a whole day’s market: ${GB.MKT_DAY} units in one day.`,1,x=>aT(x,'mktfull'));
function gbTrade(){
  const n0=S.nation;if(!n0||OBS)return;const now=Date.now(),Q=gbQuote(n0,MKT.give,MKT.get,MKT.q,now);
  if(Q.err){MKT.msg=Q.err;render();return;}
  const n=clone(n0),st=stockNow(n,now);st[MKT.give]-=Q.q;st[MKT.get]=stockLimit(n,MKT.get,num0(st[MKT.get])+Q.out,st[MKT.get]);
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.mkt={d:gbDay(now),q:gbSold(n0,now)+Q.q};
  /* tallies for the market's achievements: exchanges, units handed over, each resource received, a day's market used up */
  gbBump(n,'mkt',1,now);gbBump(n,'mktq',Q.q,now);gbBump(n,'mktg:'+MKT.get,1,now);if(n.mkt.q>=GB.MKT_DAY)gbBump(n,'mktfull',1,now);
  commit(n);try{saveSoon();}catch(e){}
  MKT.msg=`Exchanged ${Q.q} ${resName(MKT.give)} for ${fmtAmt(Q.out)} ${resName(MKT.get)}.`;MKT.q='';render();
  try{window.edictumStat&&window.edictumStat('bureau_market',{q:Q.q});}catch(e){}
}
function gbMarketHTML(n){
  if(!n||cellOf(n.loc)<0)return '';const now=Date.now(),st=stockNow(n,now),sold=gbSold(n,now),left=Math.max(0,GB.MKT_DAY-sold);
  const opt=(cur,ex)=>RES.map(r=>`<option value="${r}"${r===cur?' selected':''}${r===ex?' disabled':''}>${esc(RES_INFO[r][0])} (${fmtStock(st[r])})</option>`).join('');
  const Q=MKT.q?gbQuote(n,MKT.give,MKT.get,MKT.q,now):null,rateNow=GB.MKT_HI-(GB.MKT_HI-GB.MKT_LO)*clamp(sold/GB.MKT_DAY,0,1);
  const per=GB_VAL[MKT.give]/GB_VAL[MKT.get]*rateNow;
  return `<section class="paper gb-mkt" id="gb-mkt" aria-labelledby="gb-mkt-h"><p class="eyebrow">Open every day</p><h2 class="h2" id="gb-mkt-h">The Bureau’s market</h2>
    <p>Hand over a surplus and take what you are short of. The first units of the day fetch the best price; the market takes ${GB.MKT_DAY} units a day in all${sold?`, and ${left<1?'none':left} more today`:''}, and opens afresh at ${gbOpens(now)} your time. Trade deals with other nations pay better.</p>
    <div class="gb-mkt-f"><label class="field"><span class="cz-flab">Hand over</span><select class="input" id="gb-give">${opt(MKT.give,MKT.get)}</select></label>
      <label class="field"><span class="cz-flab">Amount</span><input class="input" id="gb-q" type="number" min="1" max="${left}" step="1" inputmode="numeric" value="${esc(String(MKT.q))}" placeholder="e.g. 30"></label>
      <label class="field"><span class="cz-flab">Receive</span><select class="input" id="gb-get">${opt(MKT.get,MKT.give)}</select></label>
      <button type="button" class="btn" data-act="gb-trade"${!Q||Q.err||OBS?' disabled':''}>Exchange</button></div>
    <p class="hint" id="gb-mkt-q" aria-live="polite">${Q&&!Q.err?`You hand over ${Q.q} ${esc(resName(MKT.give))} and receive ${esc(fmtAmt(Q.out))} ${esc(resName(MKT.get))}.`:Q&&Q.err?esc(Q.err):left<1?esc(gbClosed(now)):`Today: 1 ${esc(resName(MKT.give))} fetches about ${esc(fmtAmt(per))} ${esc(resName(MKT.get))}.`}</p>
    ${MKT.msg?`<p class="notice" role="status">${esc(MKT.msg)}</p>`:''}</section>`;
}
/* with the Board of Trade in tabs the Market tab carries this itself (trvMarket), beside the one-time exchanges */
tradeView=(f=>function(){const h=f.apply(this,arguments),m=gbMarketHTML(S.nation);if(!m||h.indexOf('id="trv-tabs"')>=0)return h;
  /* under the stockpile and its explanation, before the first section of the page */
  const st=h.indexOf('stk-strip'),sec=st<0?-1:h.indexOf('<section',st),at=sec>=0?sec:h.indexOf('</header>')+9;return at<9?h+m:h.slice(0,at)+m+h.slice(at);})(tradeView);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="gb-"]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='gb-trade')gbTrade();
  else if(a==='gb-flows'){S.statsFor=null;S.statsTab='budget';S.statsKeep=true;go('stats');}
  else if(a==='gb-market'){if(RES.includes(el.dataset.r)){MKT.get=el.dataset.r;if(MKT.give===MKT.get)MKT.give=RES.find(r=>r!==MKT.get);MKT.msg='';}go('trade');requestAnimationFrame(()=>{const m=document.getElementById('gb-mkt');if(m)m.scrollIntoView({block:'start'});});}});
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;
  if(t.id==='gb-q'){MKT.q=t.value;MKT.msg='';const n=S.nation,q=document.getElementById('gb-mkt-q'),b=document.querySelector('[data-act="gb-trade"]');if(!n||!q)return;const Q=gbQuote(n,MKT.give,MKT.get,MKT.q,Date.now());
    q.textContent=Q.err||`You hand over ${Q.q} ${resName(MKT.give)} and receive ${fmtAmt(Q.out)} ${resName(MKT.get)}.`;if(b)b.disabled=!!Q.err;}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.id)return;if(t.id==='gb-give'||t.id==='gb-get'){MKT[t.id==='gb-give'?'give':'get']=t.value;if(MKT.give===MKT.get)MKT[t.id==='gb-give'?'get':'give']=RES.find(r=>r!==t.value);MKT.msg='';render();}});


