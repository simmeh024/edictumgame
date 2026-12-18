/* ───────── The top of the side menu (18 December 2026) ─────────
   The owner asked for ideas for the side bar's top (the wordmark, the region, the flag, the nation's name, its
   epithet and the staff pill) and picked six:
   - the region's line opens the Region page, and on hover says how many nations the region has and how many are
     online (sideRegion);
   - the flag wears its frame and coat of arms, as on the Nation page, unless Settings › Navigation says otherwise
     (sideFlag; n.nav.f is 'p' for the plain flag, absent for the dressed one). Only in the side bar of a wide screen
     with labels: the icon rail's flag (48 px) and the phone's (40 px) stay plain;
   - the epithet reads as an honour, with a medal before it. On hover it says how it was earned, and a click opens it
     in Customise, where it was chosen (czSide, unlockShow);
   - small stamps under it: the alliance whose code the nation wears in chat, and the Delegate's or the Council
     Chair's gavel (snhStamps);
   - the motto shows while the nation is pointed at or focused (snhMotto);
   - a ▾ beside the name opens the nation's own menu: its page, Customise, Passport, Settings, the account and Sign
     out (snhMenuBtn, snhPop). It opens and closes in place, without drawing the page again; shell() draws it too while
     it is open, so a redraw (the clock, a save) keeps it, and render() gives the focus back by id.
   The staff pill still comes straight after the nation's button, where the start-up's kept pill is put
   (1225-start-up-truth.js). Phones keep their one-line header: the ▾, the epithet and the stamps are for the side bar. */
const SNH={open:false};
const snhW=(en,fr)=>uiLang()==='fr'?fr:en;
const SNH_CHEV='<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 6.2 8 10.2 12 6.2"/></svg>';
const SNH_MEDAL='<svg class="snh-medal" viewBox="0 0 16 19" width="13" height="15" aria-hidden="true" focusable="false"><path d="M3.2 1h3.6l2.3 6.2H5.5Z" class="snh-rib"/><path d="M12.8 1H9.2L6.9 7.2h3.6Z" class="snh-rib2"/><circle cx="8" cy="12.6" r="5.2" class="snh-gold"/><circle cx="8" cy="12.6" r="3.7" fill="none" class="snh-ring"/><path d="m8 10.2.75 1.55 1.7.2-1.27 1.15.35 1.68L8 13.92l-1.53.86.35-1.68-1.27-1.15 1.7-.2Z" class="snh-star"/></svg>';
const SNH_ACCT='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8.5" r="3.7"/><path d="M4.8 19.5c1.2-3.4 4-5.2 7.2-5.2s6 1.8 7.2 5.2"/></svg>';
const SNH_OUT='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10"/><path d="M14.5 8l4 4-4 4M18.5 12H9.5"/></svg>';

/* the region's line: a way to the Region page, with its count on hover */
function sideRegion(){
  let tip=String(REGION||'');
  try{
    const A=allNations(),pl=A.filter(x=>!x.npc).length,on=S.mode==='world'?rgcOnline():0;
    tip+=' · '+snhW(`${A.length} nations`,`${A.length} nations`)+(pl>1?snhW(`, ${pl} of them players`,`, dont ${pl} joueurs`):'')
      +(on>1?' · '+snhW(`${on} online now`,`${on} en ligne`):'');
  }catch(e){}
  return `<button type="button" class="brand-sub snh-reg" data-act="go" data-v="region" title="${esc(tip)}">Region of ${esc(REGION)}</button>`;
}

/* ── the flag: plain, or dressed as on the Nation page ── */
function snhDeco(){const P=navPrefs();return !(P&&P.f==='p');}
/* the dressed flag, drawn again only when what it shows changes (its arms are a large drawing, and the side bar is drawn
   with every page); a <button> holds only spans, so the banner's boxes are spans shown as blocks (css) */
const SNH_FL={k:'',h:''};
function sideFlag(n,nar){
  const plain=()=>`<span class="side-flag">${flagSVG(n.flag,'Flag of '+n.name)}</span>`;
  let rail=false;try{const P=navPrefs();rail=!!(P&&P.s==='i');}catch(e){}
  if(nar||rail||OBS||!snhDeco())return plain();
  let c=null;try{c=cz(n);}catch(e){return plain();}
  const fr=!!(c&&CZ_FR[c.f]),arms=!!(c&&c.a&&c.a.on);
  if(!fr&&!arms)return plain();
  let k='';try{k=JSON.stringify([n.flag,c,n.motto,n.name,typeof scrFor==='function'?scrFor(n,'arms'):null]);}catch(e){return plain();}
  if(k!==SNH_FL.k){let h='';try{h=czBanner(n).replace(/<div\b/g,'<span').replace(/<\/div>/g,'</span>');}catch(e){return plain();}SNH_FL.k=k;SNH_FL.h=h;}
  return `<span class="side-flag snh-deco${arms?' snh-arms':''}">${SNH_FL.h}</span>`;
}

/* ── the motto, while the nation's button is pointed at or focused ── */
const snhMottoOf=n=>String(n&&n.motto||'').replace(/\s+/g,' ').trim();
function snhMotto(n){const m=snhMottoOf(n);return m?`<span class="snh-motto" id="snh-motto" role="tooltip">“${esc(m)}”</span>`:'';}
function snhDesc(n){return snhMottoOf(n)?' aria-describedby="snh-motto"':'';}

/* ── the epithet: a medal before it, how it was earned on hover, and a click that shows it in Customise ──
   czSide keeps its own work (Customise's open drawer, the display settings) and only its markup changes */
czSide=(f=>function(n){
  const h=f.apply(this,arguments);if(!h)return h;
  let id='';try{id=cz(n).t||'';}catch(e){}
  const t=czTitle(n);if(!t||!id)return h;
  let how='';try{how=unlockHow(id)||'';}catch(e){}
  const lab=snhW(`Epithet: ${t}.`,`Épithète : ${t}.`)+(how?' '+how:'')+snhW(' Show it in Customise.',' La voir dans Personnaliser.');
  return `<button type="button" class="side-ep snh-ep" data-act="snh-ep" data-id="${esc(id)}" aria-label="${esc(lab)}" title="${esc(how||t)}">${SNH_MEDAL}<span class="snh-ep-t">${esc(t)}</span></button>`;
})(czSide);

/* ── the stamps: the alliance worn in chat, and the Assembly's gavel ── */
function snhStamps(n,now){
  if(!n||S.mode==='local'||OBS)return '';
  const id=myId(),out=[];
  try{const A=alWornOf(id);
    if(A&&!A.npc&&A.name){const tag=alTagHTML(A.name,A.doc&&A.doc.tg,(A.doc&&A.doc.col)||A.col,A.ty),lab=snhW('Your alliance: ','Votre alliance : ')+A.name;
      out.push(A.srv?`<button type="button" class="snh-al" data-act="al-page" data-id="${esc(A.id)}" aria-label="${esc(lab)}">${tag}</button>`:`<span class="snh-al">${tag}</span>`);}}catch(e){}
  try{if(id&&heroDelegate(now)===id){const ch=heroChair(id),rn=REG&&REG.name||REGION;
    const tip=ch?snhW(`Chair of the World Assembly Council, as Delegate of ${rn}`,`Président du Conseil de l’Assemblée mondiale, comme délégué de ${rn}`):snhW(`Delegate of ${rn} in the Assembly`,`Délégué de ${rn} à l’Assemblée`);
    out.push(`<button type="button" class="snh-st${ch?' snh-chair':''}" data-act="go" data-v="assembly" title="${esc(tip)}" aria-label="${esc(tip)}">${wacGavelSVG(12)}<span>${ch?'Council Chair':'Delegate'}</span></button>`);}}catch(e){}
  return out.length?`<span class="snh-stamps">${out.join('')}</span>`:'';
}

/* ── the nation's own menu ── */
function snhMenuBtn(){
  if(OBS)return '';
  return `<button type="button" class="snh-menu${SNH.open?' on':''}" id="snh-menu" data-act="snh-menu" aria-haspopup="menu" aria-expanded="${SNH.open}"${SNH.open?' aria-controls="snh-pop"':''} aria-label="Nation menu" title="Nation menu">${SNH_CHEV}</button>${SNH.open?snhPop():''}`;
}
/* the account panel's own buttons (src/shim.js): kept in the side bar's foot, the Sign out one shown when there is
   something to sign out of. The menu offers them only where they are; a test session in the Forbidden Reach has no
   account of its own to change */
const snhAcctBtn=()=>{try{return FR_IN?null:document.querySelector('.ed-acct-b');}catch(e){return null;}};
const snhOutBtn=()=>{try{const o=FR_IN?null:document.querySelector('.ed-out');return o&&!o.hidden?o:null;}catch(e){return null;}};
function snhPop(){
  const pages=[['nation','Nation page'],['customise','Customise'],['passport','Passport'],['settings','Settings']];
  const it=(id,act,v,ic,l)=>`<button type="button" role="menuitem" class="snh-i${v&&v===navCur()?' cur':''}" id="snh-i-${id}" data-act="${act}"${v?` data-v="${v}"`:''} tabindex="-1"><span class="snh-ic" aria-hidden="true">${ic}</span><span class="snh-il">${esc(l)}</span></button>`;
  const acct=!!snhAcctBtn(),out=!!snhOutBtn();
  return `<div class="snh-pop" id="snh-pop" role="menu" aria-labelledby="snh-menu">${pages.map(([v,l])=>it(v,'snh-go',v,navIcon(v),l)).join('')}`
    +`${acct||out?'<hr class="snh-hr">':''}${acct?it('acct','snh-acct','',SNH_ACCT,'Your account'):''}${out?it('out','snh-out','',SNH_OUT,'Sign out'):''}</div>`;
}
const snhItems=()=>[...document.querySelectorAll('#snh-pop [role="menuitem"]')];
function snhOpen(at){
  const btn=document.getElementById('snh-menu');if(!btn)return;
  SNH.open=true;btn.classList.add('on');btn.setAttribute('aria-expanded','true');btn.setAttribute('aria-controls','snh-pop');
  if(!document.getElementById('snh-pop'))btn.insertAdjacentHTML('afterend',snhPop());
  const L=snhItems(),f=at==='last'?L[L.length-1]:L[0];if(f)try{f.focus({preventScroll:true});}catch(e){}
}
function snhClose(back){
  if(!SNH.open)return;SNH.open=false;
  const pop=document.getElementById('snh-pop');if(pop)pop.remove();
  const btn=document.getElementById('snh-menu');
  if(btn){btn.classList.remove('on');btn.setAttribute('aria-expanded','false');btn.removeAttribute('aria-controls');if(back)try{btn.focus({preventScroll:true});}catch(e){}}
}
document.addEventListener('click',e=>{
  const t=e.target,el=t&&t.closest?t.closest('[data-act^="snh-"]'):null;
  if(el){const a=el.dataset.act;
    if(a==='snh-menu'){e.preventDefault();if(SNH.open)snhClose(true);else snhOpen();return;}
    if(a==='snh-go'){snhClose(false);go(el.dataset.v);return;}
    if(a==='snh-acct'){snhClose(false);const b=snhAcctBtn();if(b)b.click();return;}
    if(a==='snh-out'){snhClose(false);const b=snhOutBtn();if(b)b.click();return;}
    if(a==='snh-ep'){snhClose(false);const id=el.dataset.id;let shown=false;try{shown=!!unlockShow(id);}catch(err){}if(!shown)go('customise');return;}
  }
  if(SNH.open&&!(t&&t.closest&&t.closest('#snh-pop,#snh-menu')))snhClose(false);
});
/* the keys of a menu: the arrows, Home and End move, Escape closes and goes back to the ▾, Tab closes and moves on */
document.addEventListener('keydown',e=>{
  const t=e.target;
  if(t&&t.id==='snh-menu'&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();if(!SNH.open)snhOpen(e.key==='ArrowUp'?'last':'first');else{const L=snhItems();const f=e.key==='ArrowUp'?L[L.length-1]:L[0];if(f)f.focus({preventScroll:true});}return;}
  if(!SNH.open)return;
  const pop=document.getElementById('snh-pop');
  if(e.key==='Escape'&&(!pop||pop.contains(t)||(t&&t.id==='snh-menu'))){e.preventDefault();e.stopPropagation();snhClose(true);return;}
  if(!pop||!pop.contains(t))return;
  if(e.key==='Tab'){snhClose(true);return;}
  const L=snhItems(),i=L.indexOf(t);let j=-1;
  if(e.key==='ArrowDown')j=(i+1)%L.length;else if(e.key==='ArrowUp')j=(i-1+L.length)%L.length;else if(e.key==='Home')j=0;else if(e.key==='End')j=L.length-1;
  if(j>=0&&L[j]){e.preventDefault();e.stopPropagation();L[j].focus({preventScroll:true});}
},true);
/* a page left by any other way (a link, the back button) closes it */
go=(f=>function(){if(SNH.open){SNH.open=false;}return f.apply(this,arguments);})(go);

/* ── Settings › Navigation: the flag's dress, saved with the nation as n.nav.f ── */
navNorm=(f=>function(d){
  const p=f.apply(this,arguments);if(!(d&&typeof d==='object'&&!Array.isArray(d)&&d.f==='p'))return p;
  const q=p||{};q.f='p';return q;
})(navNorm);
navPrefs=(f=>function(n){
  const p=f.apply(this,arguments);if(!p||'f' in p)return p;
  if(n===undefined)n=S.nation;p.f=n&&n.nav&&n.nav.f==='p'?'p':'';return p;
})(navPrefs);
navModel=(f=>function(){const M=f.apply(this,arguments),P=navPrefs();M.f=P&&P.f==='p'?'p':'';return M;})(navModel);
navPack=(f=>function(M){const p=f.apply(this,arguments);return M&&M.f==='p'?navNorm({...(p||{}),f:'p'}):p;})(navPack);
navPreset=(f=>function(M,k){const r=f.apply(this,arguments);if(k==='def')M.f='';return r;})(navPreset);
navSub=(f=>function(){const t=f.apply(this,arguments),P=navPrefs();if(!P||P.f!=='p')return t;return t==='The usual menu'?'A plain flag in the menu':t+' · a plain flag';})(navSub);
function snhCard(M){
  let fr=false,arms=false;try{const c=cz(S.nation);fr=!!CZ_FR[c.f];arms=!!(c.a&&c.a.on);}catch(e){}
  const what=fr&&arms?snhW('its frame and its coat of arms','son cadre et ses armoiries'):fr?snhW('its frame','son cadre'):arms?snhW('its coat of arms','ses armoiries'):'';
  const hint=what?snhW(`Your flag with ${what}, as on your Nation page.`,`Votre drapeau avec ${what}, comme sur la page de votre nation.`)
    :'You have no frame or coat of arms yet. Choose them in Customise and they show here too.';
  return `<section class="sg-card" id="set-nav-top"><h3 class="sg-ch">Flag in the side menu</h3><p class="hint fs-hint">The flag at the top of the side bar on a wider screen. The icon rail and phones always show the plain flag.</p>
    <label class="nvs-chk"><input type="checkbox" id="nv-flagdeco"${M.f==='p'?'':' checked'}><span><b>Show its frame and coat of arms</b><span class="hint">${esc(hint)}</span></span></label></section>`;
}
navSettings=(f=>function(){
  const h=f.apply(this,arguments);let card='';try{card=snhCard(navModel());}catch(e){return h;}
  const at=h.indexOf('<section class="sg-card" id="set-nav-presets">');
  return at<0?h+card:h.slice(0,at)+card+h.slice(at);
})(navSettings);
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='nv-flagdeco'||!S.nation)return;
  const on=t.checked;navEdit(M=>{const v=on?'':'p';if(M.f===v)return false;M.f=v;},'nv-flagdeco',on?'The flag in the side menu wears its frame and coat of arms.':'The side menu shows the plain flag.');});
SG_SCOPE['set-nav-top']='nat';
SG_WORDS['set-nav-top']='flag frame coat of arms side menu side bar sidebar top header plain dressed decorated';
UX_SETTINGS.push({v:'focus:set-nav-top',l:'Flag in the side menu: frame and coat of arms',g:'Settings',words:'flag frame coat of arms side menu side bar sidebar top plain',view:'settings',target:'#set-nav-top'});

/* the browser test's window (test/nav-header.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.SNH={SNH,SNH_FL,sideRegion,sideFlag,snhStamps,snhPop,snhOpen,snhClose,czDefaultArms,cz,unlockHow};}catch(e){}

for(const [k,v] of Object.entries({'Nation menu':'Menu de la nation','Nation page':'Page de la nation','Your account':'Votre compte',
  'Delegate':'Délégué','Council Chair':'Président du Conseil','Flag in the side menu':'Drapeau du menu latéral',
  'Show its frame and coat of arms':'Afficher son cadre et ses armoiries',
  'The flag at the top of the side bar on a wider screen. The icon rail and phones always show the plain flag.':'Le drapeau en haut du menu latéral sur un écran large. La barre d’icônes et les téléphones montrent toujours le drapeau simple.',
  'You have no frame or coat of arms yet. Choose them in Customise and they show here too.':'Vous n’avez pas encore de cadre ni d’armoiries. Choisissez-les dans Personnaliser et ils apparaîtront ici aussi.',
  'The flag in the side menu wears its frame and coat of arms.':'Le drapeau du menu latéral porte son cadre et ses armoiries.',
  'The side menu shows the plain flag.':'Le menu latéral montre le drapeau simple.',
  'A plain flag in the menu':'Un drapeau simple dans le menu','Flag in the side menu: frame and coat of arms':'Drapeau du menu latéral : cadre et armoiries'}))if(!(k in FR_UI))FR_UI[k]=v;
