/* ───────── Par Pari's Card Studio among the Studios (31 December 2026; docs/customise.md › The Card Studio's card) ─────────
   The Card Studio is a part of Par Pari's page (game/lazy/parpari.js), not a window over the page as the others are, and until
   this day only Par Pari led to it. Here it gets its card under Studios in Customise, its line in the other Studios' menu, and
   its place in what the desk counts as a design saved (stuSaved: the design itself is in the ladder record, so the nation
   counts its saves, n.tly.ppcd).
   A design is kept from Vellum on (PP_STUDIO_AT in functions/parpari-core.js, which a test holds CDS_AT to). Before that the
   card has its lock and still opens the Studio: every piece can be tried from the first day, and the Studio says what is
   missing. The menu offers it from Vellum on, as it does the Airline Studio with the first Airport. */
const CDS_AT=2,CDS_DIVS=3;
/* the highest group of Par Pari the nation has stood in, as this page knows it: the server's answer once Par Pari has been open,
   and the ranks (n.pprk: three to a group, the first the lowest of Parchment) and crates (n.ppc: a bit a group) it keeps */
function cdsTop(n){
  const me=PRP.st&&n===S.nation&&PRP.st.me,r=Math.max(...pruRanks(n&&n.pprk)),b=ppcBits(n);
  return Math.max(me?Math.floor(+me.top||0):0,Math.floor(r/CDS_DIVS),b?32-Math.clz32(b):0);
}
const cdsOpen=n=>cdsTop(n)>=CDS_AT;
/* the design as it was last seen here, for the card's picture. Only a design of the nation's own is kept: the classic back
   needs nothing of Par Pari's to be drawn, and the rules' file (ppcore, 260 KB) is fetched for no other */
const CDS_KEY=()=>'edictum.prp.cd.'+(myId()||'local');
function cdsKept(cd){try{if(cd&&typeof cd==='object'&&Object.keys(cd).length)localStorage.setItem(CDS_KEY(),JSON.stringify(cd));else localStorage.removeItem(CDS_KEY());}catch(e){}}
function cdsMine(){try{const o=JSON.parse(localStorage.getItem(CDS_KEY())||'null');return o&&typeof o==='object'?o:null;}catch(e){return null;}}
/* the server took a design: a change of it is one more for the desk */
function cdsSaved(cd,was){
  cdsKept(cd);const n=S.nation;if(!n||n.npc||OBS||!S.ownIn||JSON.stringify(cd||{})===JSON.stringify(was||{}))return;
  const m=clone(n);gbBump(m,'ppcd',1,Date.now());commit(m);
}
sdrBase.cards=n=>tallyOf(n,'ppcd');
STU_ALL.push(['cards','Card Studio']);STU_NAME.cards='Card Studio';
stuHas=(f=>function(k){return k==='cards'?cdsOpen(S.nation):f.apply(this,arguments);})(stuHas);
stuOpen=(f=>function(k){if(k==='cards'){cdsGo();return;}return f.apply(this,arguments);})(stuOpen);
function cdsGo(){
  if(!S.nation||OBS||PV)return;
  PRP.match=null;PRP.boards=PRP.rec=false;PRP.tu=null;PRP.msg='';PRP.studio=true;uxOpen('parpari');
  /* the Studio stands under the player's standing, and is drawn when the server has answered */
  let k=0;const see=()=>{if(S.view!=='parpari'||!PRP.studio)return;const el=document.querySelector('.prp-studio');
    if(el){el.scrollIntoView({block:'start'});const h=el.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}else if(++k<60)setTimeout(see,200);};
  setTimeout(see,60);
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cds="open"]');if(el){e.preventDefault();cdsGo();}});

/* ── its card in Customise: two cards, the nation's own back on the front one ── */
function cdsPic(n){
  const cd=cdsMine(),P=cd&&lzMod('ppcore');
  if(cd&&!P)lzLoad('ppcore').then(()=>{const el=document.querySelector('.cz-stc-cards .cz-stc-v');if(el&&S.nation)el.innerHTML=cdsPic(S.nation);},()=>{});
  let h=PRP_BACK0;if(P)try{h=P.ppBackSvg(P.ppCd(cd,P.PP_CD_ALL),n.name);}catch(e){}
  return `<span class="cz-stc-cd"><i></i>${h}</span>`;
}
czStudios=(f=>function(n,club){
  const h=f.apply(this,arguments);if(typeof h!=='string'||!n)return h;const at=h.lastIndexOf('</div></section>');if(at<0)return h;const open=cdsOpen(n);
  return h.slice(0,at)+`<button type="button" class="cz-stc cz-stc-cards${open?'':' lk'}" data-cds="open"><span class="cz-stc-v" aria-hidden="true">${cdsPic(n)}</span><span class="cz-stc-t"><span class="cz-stc-n">Card Studio${open?'':' '+CZ_LOCK}</span><span class="cz-stc-s">${open?'Your cards in Par Pari':'Opens at Vellum in Par Pari'}</span></span></button>`+h.slice(at);
})(czStudios);
UX_SETTINGS.push({v:'focus:cz-cards',l:'Card Studio: your cards in Par Pari',g:'Customise',words:'card cards playing back emblem frame seal finish deck studio par pari vellum',view:'customise',target:'#cz-studios .cz-stc-cards'});
Object.assign(FR_UI,{'Card Studio':'Atelier des cartes','Your cards in Par Pari':'Vos cartes à Par Pari','Opens at Vellum in Par Pari':'S’ouvre au rang Vélin à Par Pari'});
