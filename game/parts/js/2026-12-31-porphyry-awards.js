/* ───────── The awards of the Porphyry ladder (docs/par-pari.md › The Porphyry awards) ─────────
   The owner asked (29 December 2026) for awards for the best of Par Pari's top group. When a season ends, the server writes
   the place of each of the ten best nations of Porphyry on its own ladder record (ppLadder aw {season: place}); what a
   place wins is ppAward (functions/parpari-core.js). Here:
   - the goods, the iron and the timber are added by the winner's own game, once a season (n.ppaw ['season/place', …]), also
     above the storage limit (xsMark), and told in the bell and a pop-up, unless Par Pari's notices are muted or off;
   - the first place's free pack is chosen in the Shop (SHOP.doc.pw, step prize): a banner and "Take it free" on every pack
     it covers, which are the Christmas present's (xdPackOk). There is no last day for it. While the Christmas present is
     still to be chosen, that one goes first.
   The second place's Club days are the server's alone (functions/shop.js, grantPrizeDays). CSS prefix ppa-. */
const PPA_KEEP=60,PPA_XS=250,PPA_RX=/^\d{1,3}\/([1-9]|10)$/;
const PPA={aw:null,u:'',on:false,at:0,busy:false,p:'',done:'',sending:false};
const ppaOf=n=>n&&Array.isArray(n.ppaw)?n.ppaw:[];
NORM_HOOKS.push((n,d)=>{
  const seen=new Set(),a=(d&&Array.isArray(d.ppaw)?d.ppaw:[]).filter(x=>typeof x==='string'&&PPA_RX.test(x)&&!seen.has(x.split('/')[0])&&seen.add(x.split('/')[0])).slice(-PPA_KEEP);
  if(a.length)n.ppaw=a;else delete n.ppaw;
});
/* what stands above the storage limit because of an award may stay there: at most PPA_XS of a kind each */
xsMax=(f=>function(n){return f.apply(this,arguments)+PPA_XS*ppaOf(n).length;})(xsMax);
/* the words: "250 goods, 100 iron, 100 timber, a free pack from the Shop" */
const ppaSeason=k=>k>0?`Season ${ctRoman(k)}`:'the preseason';
function ppaText(a){return [a.goods?`${a.goods} goods`:'',`${a.iron} iron`,`${a.timber} timber`,a.club?`${a.club} days of The Chancery Club`:'',a.pack?'a free pack from the Shop':''].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' and $1');}
const ppaSay=(k,p,a)=>`Par Pari: your nation finished ${ordinal(p)} on the Porphyry ladder in ${ppaSeason(k)}. Its award: ${ppaText(a)}.`;
COMMIT_HOOKS.push(n=>{
  if(!n)return;const g=n._ppaw;delete n._ppaw;if(!Array.isArray(g))return;const out=[];
  for(const [k,p,a] of g){
    const now=Date.now(),st=stockNow(n,now);for(const r of ['goods','iron','timber'])st[r]=num0(st[r])+num0(a[r]);
    xsMark(n,st,now);n.stock=roundStock(st);n.stockAt=now;
    if(!ppNtfQuiet())out.push(ppaSay(k,p,a));}
  return out;
});
/* the awards on the ladder record: each one not yet added is added now. What is heard is kept (PPA.aw) until it is added:
   a page opened at Par Pari often hears it before the nation's own save is read (S.ownIn), and a commit may be refused (a
   tab at rest); the bell asks again each time it is counted. A nation founded after a season ended did not win its award:
   the one before it on this account did */
function ppaHear(aw){if(aw&&typeof aw==='object'&&Object.keys(aw).length){PPA.aw=aw;PPA.u=S.uid;ppaPay();}}
function ppaPay(){
  if(!PPA.aw||PPA.on)return;if(PPA.u!==S.uid){PPA.aw=null;return;}PPA.on=true;
  lzLoad('ppcore').then(()=>{
    PPA.on=false;const P=lzMod('ppcore'),n=S.nation,aw=PPA.aw;if(!P||!aw||!n||n.npc||!n.name||OBS||PV||!S.ownIn||PPA.u!==S.uid)return;
    const have=new Set(ppaOf(n).map(x=>x.split('/')[0])),list=Object.entries(P.ppAwardsOf(aw)||{}).filter(([k])=>!have.has(k)&&P.ppSeasonEnd(+k)>num0(n.founded)).map(([k,p])=>[+k,p,P.ppAward(p)]);
    if(!list.length){PPA.aw=null;return;}
    const m=clone(n),t=Date.now();m.ppaw=ppaOf(n).concat(list.map(([k,p])=>k+'/'+p)).slice(-PPA_KEEP);m._ppaw=list;
    m.log=list.map(([k,p])=>({t,k:'ppaward',a:String(k),b:String(p),fx:ppaText(P.ppAward(p))})).concat(m.log||[]).slice(0,60);
    commit(m);if(S.nation!==m)return;
    PPA.aw=null;if(!PRP.tick)render();
  },()=>{PPA.on=false;});
}
/* with Par Pari's notices off the ladder record is not read for the bell (ppAwayRead), so it is read here for the awards */
ppAwayRead=(f=>function(now){
  if(ppNtf()==='off'&&!PPA.busy&&now-PPA.at>=PP_AWAY_EVERY&&S.db&&S.uid&&S.nation&&!S.nation.npc&&!OBS){
    PPA.busy=true;PPA.at=now;S.db.doc('ppLadder/'+S.uid).get().then(s=>{PPA.busy=false;if(s&&s.exists)ppaHear((s.data()||{}).aw);},()=>{PPA.busy=false;});}
  return f.apply(this,arguments);})(ppAwayRead);
NOTIF_SOURCES.push(n=>{if(PPA.aw&&!PPA.on)setTimeout(ppaPay,0);return (n.log||[]).filter(l=>l.k==='ppaward'&&typeof l.a==='string').map(l=>({t:l.t,k:'parpari',kl:'Par Pari',go:l.b==='1'?'shop':'parpari',
  txt:`Your nation finished ${ordinal(+l.b)} on the Porphyry ladder in ${ppaSeason(+l.a)}. Its award: ${l.fx}.`}));});

/* ── the free pack ── */
function ppaOpen(){
  const n=S.nation,d=SHOP.doc;
  return !!(n&&!n.npc&&!OBS&&!PV&&S.mode==='world'&&d&&!SHOP.cached&&d.pw>0&&!(PPA.done&&!shopOwns(PPA.done))&&!xdOpenGift()&&xdPacks().length);
}
function ppaShop(){SHOP.tab='packs';SHOP.at='all';SHOP.dr='';go('shop');window.scrollTo(0,0);}
const PPA_ICON='<svg class="ppa-ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18h32v22H8z" fill="#7b2f86"/><path d="M5 12h38v8H5z" fill="#94409f"/><path d="M21 12h6v28h-6z" fill="#e2b13c"/><path d="M24 12c-3-7-12-8-12-3 0 3 6 3 12 3Zm0 0c3-7 12-8 12-3 0 3-6 3-12 3Z" fill="none" stroke="#e2b13c" stroke-width="2.6"/></svg>';
const ppaBtn=p=>`<button type="button" class="btn ppa-take" data-act="ppa-take" data-p="${p}" aria-label="Take the ${esc(shopCatP(p).name)} free, as your Porphyry award">Take it free</button>`;
fgfBanner=(f=>function(){const h=f.apply(this,arguments);if(!ppaOpen())return h;
  return `<section class="ppa-banner" aria-labelledby="ppa-bn-h">${PPA_ICON}<div><p class="eyebrow">First on the Porphyry ladder</p><h2 class="h2" id="ppa-bn-h">Choose one pack, free</h2><p>Your award from Par Pari. Press <b>Take it free</b> on the pack you want: it is yours to keep, and there is no last day.</p></div></section>`+h;})(fgfBanner);
shpCard=(f=>function(c){const h=f.apply(this,arguments);return c&&!c.gift&&!c.own&&ppaOpen()&&xdPackOk(c.p)?h.replace('</article>',()=>`<div class="ppa-cf">${ppaBtn(c.p)}</div></article>`):h;})(shpCard);
shopCta=(f=>function(p){const h=f.apply(this,arguments);return ppaOpen()&&xdPackOk(p)?ppaBtn(p)+h:h;})(shopCta);
issuesView=(f=>function(){const h=f.apply(this,arguments);if(!ppaOpen())return h;
  return h.replace('</header>',()=>`</header><div class="notice ppa-note" role="note"><p><b>Your award is waiting.</b> Your nation finished first on Par Pari’s Porphyry ladder: choose one pack from the Shop, free.</p><div class="row"><button type="button" class="btn sm" data-act="ppa-shop">Choose my free pack</button></div></div>`);})(issuesView);
function ppaAsk(p){
  if(!ppaOpen()||!xdPackOk(p)||document.getElementById('ppat'))return;PPA.p=p;const guest=!shopLinked(),el=document.createElement('div');el.id='ppat';el.className='fgf-bg';
  el.innerHTML=`<form class="fgf gml ppat" novalidate role="dialog" aria-modal="true" aria-labelledby="ppat-h" aria-describedby="ppat-d">${PPA_ICON}<p class="eyebrow">Your Porphyry award</p>
    <h2 class="h2" id="ppat-h">Take the ${esc(shopCatP(p).name)}?</h2><p id="ppat-d">All ${shopPieces(p)} pieces of it, free and yours to keep. The award is one pack, so this choice is final.</p>
    ${guest?`${gmlField('ppat-m')}<p class="hint">You are playing as a guest, so we need an address to find your pack again if this guest nation is ever lost. The game sends nothing to it. <a href="/privacy#purchases" target="_blank" rel="noopener">Privacy</a>.</p>`:''}
    <p class="err" id="ppat-err" role="alert" hidden></p>
    <div class="row fgf-row"><button type="submit" class="btn" id="ppat-ok">Yes, this one</button><button type="button" class="btn ghost" id="ppat-no">Keep looking</button></div></form>`;
  document.body.appendChild(el);
  el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();ppaTake();});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ppatClose();}});
  const f=document.getElementById(guest?'ppat-m':'ppat-ok');if(f)f.focus();
}
function ppatClose(){const el=document.getElementById('ppat');if(!el||PPA.sending)return;el.remove();quietRender();}
async function ppaTake(){
  const p=PPA.p,ok=document.getElementById('ppat-ok'),er=document.getElementById('ppat-err');if(!p||PPA.sending)return;
  let mail='';if(!shopLinked()){mail=gmlRead('ppat-m');if(!mail)return;}
  PPA.sending=true;if(er)er.hidden=true;if(ok){ok.disabled=true;ok.textContent='One moment…';}
  try{
    await shopReq({step:'prize',p,...(mail?{email:mail}:{})});PPA.done=p;SHOP.gr[p]=Date.now();PPA.sending=false;
    const box=document.querySelector('#ppat .fgf');if(!box)return;
    box.innerHTML=`${PPA_ICON}<p class="eyebrow">Your Porphyry award</p><h2 class="h2" id="ppat-h">The ${esc(shopCatP(p).name)} is yours</h2><p id="ppat-d">Every piece of it is in Customise now. Wear it well: you earned it.</p>
      <div class="row fgf-row"><button type="button" class="btn" id="ppat-cz">Open Customise</button><button type="button" class="btn ghost" id="ppat-no">Close</button></div>`;
    document.getElementById('ppat-cz').focus();
  }catch(e){
    PPA.sending=false;const c=e&&e.code;
    if(er){er.textContent=c==='shop_unavailable'||c==='unavailable'?'The server could not be reached. Try again in a moment.':String(e&&e.message||'Something went wrong. Try again.').replace(/ ?Nothing was charged\.?/,'');er.hidden=false;}
    if(ok){ok.disabled=false;ok.textContent='Yes, this one';}}
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-act^="ppa-"],#ppat-no,#ppat-cz');if(!t)return;const a=t.dataset.act||t.id;
  if(a==='ppa-shop')ppaShop();
  else if(a==='ppa-take')ppaAsk(t.dataset.p);
  else if(a==='ppat-no')ppatClose();
  else if(a==='ppat-cz'){SHOP.dr='';ppatClose();go('customise');}
});
{const fr=uiLang()==='fr',es=uiLang()==='es',D=fr?{'Take it free':'Le prendre gratuitement','Choose my free pack':'Choisir mon pack gratuit','Choose one pack, free':'Choisissez un pack, gratuit','First on the Porphyry ladder':'Première de l’échelle Porphyre','Your Porphyry award':'Votre récompense de Porphyre','Your award is waiting.':'Votre récompense vous attend.'}
  :es?{'Take it free':'Llévatelo gratis','Choose my free pack':'Elegir mi paquete gratis','Choose one pack, free':'Elige un paquete, gratis','First on the Porphyry ladder':'Primera del escalafón de Pórfido','Your Porphyry award':'Tu premio de Pórfido','Your award is waiting.':'Tu premio te espera.'}:null;
  if(D&&typeof UI_D==='object'&&UI_D)for(const k of Object.keys(D))if(!(k in UI_D))UI_D[k]=D[k];}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PPA=()=>({PPA,PPA_XS,ppaHear,ppaOpen,ppaText,ppaAsk,ppaTake,ppaShop});}catch(e){}
