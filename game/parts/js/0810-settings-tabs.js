/* ───────── Settings tabs: switching, the address, jumps from elsewhere, and unsaved changes ─────────
   Kept at the end so these wrappers sit outside every other wrapper of go, uxJump and tutGo. Switching a tab only
   flips .sg[data-tab] (no redraw), so a half-typed draft and the scroll position stay as they are. */
function sgHash(){if(S.view!=='settings')return;const h='#settings'+(SG.tab==='nation'?'':'/'+SG.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function sgShow(t){
  if(!SG_TABS.some(x=>x[0]===t))return;SG.tab=t;
  const w=document.getElementById('sg');
  if(w){w.dataset.tab=t;for(const b of w.querySelectorAll('.sg-tab')){const on=b.dataset.v===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    const r=w.querySelector('.sg-rail'),b=document.getElementById('sg-tab-'+t);if(r&&b&&r.scrollWidth>r.clientWidth+1)r.scrollLeft=Math.max(0,b.offsetLeft-(r.clientWidth-b.offsetWidth)/2);}
  sgHash();
}
function sgSetTab(t,focus){
  sgShow(t);
  const w=document.getElementById('sg');if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:sgRow()?0:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});}
  if(focus){const b=document.getElementById('sg-tab-'+t);if(b)b.focus({preventScroll:true});}
}
/* typing in Your nation: the preview, the culture count and the tab's own line follow the draft */
function sgPaint(){
  const st=S.settings,n=S.nation;if(!st||!n||S.view!=='settings')return;
  const p=document.getElementById('sg-pv-in');if(p)p.innerHTML=sgPreview(st,n);const rd=document.getElementById('s-ptb-ex');if(rd)rd.textContent=ptbReads(st,n);
  const c=document.getElementById('sg-cult-n');if(c)c.textContent=sgCultN(st)+' of 6 filled';
  const bp=document.getElementById('sg-belief-preview');if(bp)bp.innerHTML=sgBeliefPreview(st);
  const s=document.querySelector('[data-sg-sub="nation"]');if(s)s.textContent=sgTabSub('nation',n);
  const b=document.getElementById('sg-tab-nation');if(b)b.classList.toggle('dirty',settingsDirty());
}
markDirty=(f=>function(){const r=f.apply(this,arguments);sgPaint();return r;})(markDirty);
/* on a phone the tab row sticks under the top bar, when that bar sticks */
function sgDom(){
  if(S.view!=='settings')return;const m=document.getElementById('main'),sd=document.querySelector('.side');
  if(m)m.style.setProperty('--sg-top',(navNarrow()&&sd&&getComputedStyle(sd).position==='sticky'?sd.offsetHeight:0)+'px');
}
navAfter=(f=>function(){const r=f.apply(this,arguments);try{sgDom();}catch(e){}return r;})(navAfter);
/* #settings/edicts and the like open that tab; the confirmation letter's link opens Notifications */
uxHashView=(f=>function(h){if(h==='settings')SG.tab=ML_LINK?'notif':'nation';const m=/^settings\/(\w+)$/.exec(h||'');if(m&&SG_TABS.some(t=>t[0]===m[1])){SG.tab=m[1];return 'settings';}return f.apply(this,arguments);})(uxHashView);
if(ML_LINK)SG.tab='notif';
/* a jump to something in a closed tab opens that tab first */
uxJump=(f=>function(target){
  if(S.view==='settings'){const el=typeof target==='string'?document.querySelector(target):target,p=el&&el.closest&&el.closest('.sg-pane');if(p)sgShow(p.dataset.sg);}
  return f.apply(this,arguments);})(uxJump);
const sgRow=()=>{const r=S.view==='settings'&&document.querySelector('.sg-rail');return r&&getComputedStyle(r).flexDirection==='row'?r:null;};
uxJumpY=(f=>function(el){const y=f.apply(this,arguments),r=sgRow();return r&&!r.contains(el)?Math.max(0,y-r.offsetHeight):y;})(uxJumpY);
tutGo=(f=>function(v,b,to){if(v==='settings'&&to)SG.tab=sgTabOfId(to);return f.apply(this,arguments);})(tutGo);
/* and a jump asked for from another page (search, Customise) picks the tab before the page is drawn */
uxOpen=(f=>function(view,setup,target){if(view==='settings'&&typeof target==='string'&&target)SG.tab=sgTabOfId(target.trim().split(/[\s>]/)[0]);return f.apply(this,arguments);})(uxOpen);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-sg-tab]');if(el&&SG_TABS.some(t=>t[0]===el.dataset.sgTab))SG.tab=el.dataset.sgTab;},true);
/* leaving Settings with Your nation half changed asks first, in the save bar. The browser's Back button is not
   stopped (the address has already moved); the draft then waits in Settings, and the tab says so. */
go=(f=>function(v){
  if(S.view==='settings'&&v!=='settings'&&!SG.leaveOK&&!S.noPush&&S.nation&&settingsDirty()){
    SG.leave={v};SG.tab='nation';render();const b=document.getElementById('sg-save');if(b)b.scrollIntoView({block:'nearest'});const k=b&&b.querySelector('.btn');if(k)k.focus({preventScroll:true});return;}
  SG.leaveOK=false;SG.leave=null;const r=f.apply(this,arguments);if(S.view==='settings')sgHash();return r;})(go);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='sg-tab')sgSetTab(el.dataset.v,false);
  else if(a==='sg-topics-reset')sgApply(n=>{n.topics={};});
  else if(a==='sg-leave-go'){const v=SG.leave&&SG.leave.v;SG.leave=null;S.settings=null;if(v){SG.leaveOK=true;go(v);}else render();}
  else if(a==='sg-leave-save'){const v=SG.leave&&SG.leave.v;SG.leave=null;if(saveSettings()&&v)go(v);}
  else if(a==='sg-leave-stay'){SG.leave=null;render();const b=document.querySelector('#settings-form button[type="submit"]');if(b){b.scrollIntoView({block:'nearest'});b.focus({preventScroll:true});}}
});
/* the danger zone's name check: the last button works once the name is typed */
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='dz-type')return;S.dzType=t.value.slice(0,80);const b=document.getElementById('dz-go');if(b)b.disabled=!sgDzOk();});
document.addEventListener('keydown',e=>{const t=e.target;if(t&&t.id==='dz-type'&&e.key==='Enter'&&sgDzOk()){e.preventDefault();const b=document.getElementById('dz-go');if(b)b.click();}});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="sg-rs-drop"]');if(!el)return;sgCarry(null);S.draft=newDraft();draftKeep();render();});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='s-freq'&&S.nation){const f=parseInt(t.value,10);if(FREQS.some(x=>x[0]===f))sgApply(n=>{n.freq=f;});}});
/* Settings › Display: What's next on the Nation page, on or off on this device (the card's own Hide button, the same key) */
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.act!=='sg-gloss')return;try{localStorage.setItem(GLOSS_KEY,t.checked?'1':'0');}catch(err){}render();});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.act!=='sg-tut'||!S.nation)return;tutHide(!t.checked);render();
  toast(t.checked?'What’s next is back on your Nation page.':'What’s next is hidden on this device. Switch it back on here, or in How to play.');});
/* and the "Earned in the tutorial" list on it (the list's own Hide button, the same key) */
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.act!=='sg-tuthon'||!S.nation)return;tutHonHide(!t.checked);render();
  toast(t.checked?'Earned in the tutorial is back on What’s next.':'Earned in the tutorial is hidden on this device. Switch it back on here.');});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('sg-tab'))return;
  const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const i=SG_TABS.findIndex(x=>x[0]===t.dataset.v),L=SG_TABS.length,j=e.key==='Home'?0:e.key==='End'?L-1:(i+d+L)%L;sgSetTab(SG_TABS[j][0],true);
});
/* the search knows every part of Settings */
UX_SETTINGS.push(
  {v:'focus:set-name',l:'Rename your nation',g:'Settings',words:'rename name change the name new name formerly known as nation name',view:'settings',target:'#set-name'},
  {v:'focus:s-ruler',l:'Leader’s name and title',g:'Settings',words:'leader ruler name title president king queen head',view:'settings',target:'#s-ruler'},
  {v:'focus:s-ptsel',l:'Type of state',g:'Settings',words:'pretitle republic kingdom queendom empire duchy form of state own custom base type',view:'settings',target:'#s-ptsel'},
  {v:'focus:s-motto',l:'Motto, capital and citizens',g:'Settings',words:'motto capital city demonym citizens animal particulars',view:'settings',target:'#s-motto'},
  {v:'focus:s-lang',l:'Culture: language, religion, sport, dish, anthem',g:'Settings',words:'culture language religion faith beliefs agnostic atheist pluralist secular holiday occasion sport dish food anthem song about description',view:'settings',target:'#s-lang'},
  {v:'focus:set-mapc',l:'Map colour',g:'Settings',words:'map colour color territory shade',view:'settings',target:'#set-mapc'},
  {v:'focus:away-box',l:'Holiday mode',g:'Settings',words:'holiday away vacation pause break absent',view:'settings',target:'#away-box'},
  {v:'focus:sg-topics',l:'Edict topics',g:'Settings',words:'topics subjects more fewer kinds of edict',view:'settings',target:'#sg-topics'},
  {v:'focus:set-notif',l:'Notifications and pop-ups',g:'Settings',words:'notifications pop-ups popups toasts bell badge alerts',view:'settings',target:'#set-notif'},
  {v:'focus:set-mail',l:'Letters by post (email)',g:'Settings',words:'email e-mail mail letters digest newsletter',view:'settings',target:'#set-mail'},
  {v:'focus:set-social',l:'Recruit a player',g:'Settings',words:'recruit invite friend referral link share',view:'settings',target:'#set-social'},
  {v:'focus:set-tasks',l:'Show What’s next',g:'Settings',words:'tutorial tasks next steps what’s next whats next card nation page restore hide show earned in the tutorial honours epithets titles designs',view:'settings',target:'#set-tasks'},
  {v:'focus:set-restart',l:'Start over (danger zone)',g:'Settings',words:'start over restart reset begin again new game danger zone',view:'settings',target:'#set-restart'},
  {v:'focus:set-dissolve',l:'Dissolve nation (danger zone)',g:'Settings',words:'dissolve quit end nation danger zone',view:'settings',target:'#set-dissolve'},
  {v:'focus:set-delete',l:'Delete nation and account (danger zone)',g:'Settings',words:'delete account erase data privacy remove me gdpr danger zone',view:'settings',target:'#set-delete'}
);
/* ───────── Customise, one section at a time ─────────
   The page's nine sections (CZ_SECS) show one at a time, like Settings' tabs. On a wide screen a list down the side
   names them under the three groups (Identity, Presentation, Money) and says how much of each is held; below 1180px
   the dock keeps the group tabs and gains a row of section chips. Only the open section is on the page (czCut) and drawn
   in full (czPart); a jump from anywhere only has to pick the section (czTabFor, czSecSet, czSecPaint). The open
   section is remembered (statehood.cz.sec, and the last one of each group) and is in the address as
   #customise/<slug>. Kept at the end so these wrappers sit outside every other wrapper of the view, go and uxOpen. */
const CZ_SLUG={t:'epithet',e:'flag',a:'arms',y:'symbols',v:'provinces',b:'banner',s:'decrees',z:'finery',c:'currency'};
const CZ_SEC_SUB={y:'Holiday, flower, bird and more',v:'What your regions are called',c:'Names, notes and coins'};
CZ.last=(()=>{try{const o=JSON.parse(czLs('statehood.cz.last')||'null');return o&&typeof o==='object'?o:{};}catch(e){return {};}})();
CZ.sec=(()=>{const k=czLs('statehood.cz.sec');if(CZ_SECS.some(x=>x[0]===k))return k;const l=CZ.last[CZ.tab];return CZ_SECS.some(x=>x[0]===l)?l:CZ.tab==='look'?'b':CZ.tab==='money'?'c':'e';})();
CZ.tab=czTabOf(CZ.sec);
/* the section a group opens at: the last one seen there, else the flag for Identity, else the group's first */
function czSecIn(g,present){
  const ks=(CZ_TABS.find(t=>t[0]===g)||CZ_TABS[0])[2],has=k=>present?present.has(k):(!document.getElementById('cz-dock')||!!document.getElementById('cz-sec-'+k)),ok=k=>ks.includes(k)&&has(k);
  const l=CZ.last[g];if(l&&ok(l))return l;if(g==='id'&&ok('e'))return 'e';return ks.find(ok)||ks[0];
}
function czHash(){if(S.view!=='customise')return;const h='#customise/'+CZ_SLUG[CZ.sec];try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
/* the preview a section opens with: where its pieces are seen */
const CZ_SEC_CTX={g:'map',s:'decree',l:'letter',c:'note'};
function czSecSet(k){
  if(!CZ_SLUG[k])return;if(k!==CZ.sec)CZ.ctx=CZ_SEC_CTX[k]||'card';CZ.sec=k;CZ.tab=czTabOf(k);CZ.last[CZ.tab]=k;
  czLs('statehood.cz.sec',k);czLs('statehood.cz.tab',CZ.tab);czLs('statehood.cz.last',JSON.stringify(CZ.last));czHash();
}
/* the page as it is drawn, brought up to date without a redraw (a jump only flips attributes) */
function czSecPaint(){
  const d=document.getElementById('cz-dock');if(!d)return;d.dataset.sec=CZ.sec;d.dataset.tab=CZ.tab;
  for(const b of d.querySelectorAll('.cz-tab'))b.tabIndex=b.dataset.v===CZ.tab?0:-1;
  for(const b of document.querySelectorAll('.cz-sub'))b.tabIndex=b.dataset.v===CZ.sec?0:-1;
}
function czSecTop(){const L=document.getElementById('cz-lay');if(!L)return;const y=L.getBoundingClientRect().top+window.scrollY-(navNarrow()?64:16);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});}
function czSetSec(k,focus){
  if(!CZ_SLUG[k])return;CZ.q='';CZ.f='all';czSecSet(k);render();czSecTop();
  if(focus){const b=[document.getElementById('cz-go-'+k),document.getElementById('cz-sub-'+k)].find(x=>x&&x.getClientRects().length);if(b)b.focus({preventScroll:true});}
}
function czRail(present){
  return `<nav class="cz-rail" aria-label="Sections of Customise">${CZ_TABS.map(([g,gl,ks])=>{const items=ks.filter(k=>present.has(k));if(!items.length)return '';
    return `<p class="cz-rail-g">${esc(gl)}</p>${items.map(k=>`<button type="button" class="cz-go${k===CZ.sec?' on':''}" id="cz-go-${k}" data-act="cz-sec" data-v="${k}"${k===CZ.sec?' aria-current="true"':''}><span class="cz-go-l">${esc(czSecName(k))}</span><span class="cz-go-n" data-czn="${k}">${esc(CZ_SEC_SUB[k]||'')}</span></button>`).join('')}`;}).join('')}</nav>`;
}
function czSubs(present){
  return `<div class="cz-subs" role="tablist" aria-label="Sections">${CZ_SECS.filter(([k])=>present.has(k)).map(([k,l])=>`<button type="button" role="tab" class="cz-sub${k===CZ.sec?' on':''}" id="cz-sub-${k}" data-g="${czTabOf(k)}" data-act="cz-sec" data-v="${k}" aria-selected="${k===CZ.sec}" tabindex="${k===CZ.sec?0:-1}">${esc(l)}</button>`).join('')}</div>`;
}
/* around the whole page as drawn (extView: Provinces is added there, after the view itself) */
extView=(f=>function(v){
  let h=f.apply(this,arguments);if(v!=='customise'||typeof h!=='string'||!h.includes('<div class="cz-dock'))return h;
  const present=new Set(CZ_SECS.map(x=>x[0]).filter(k=>h.includes(`id="cz-sec-${k}"`)));
  /* the section asked for is not on this page: another one opens, and is drawn in full (only the open one is, czPart) */
  if(!present.has(CZ.sec)){czSecSet(czSecIn(CZ.tab,present));h=f.apply(this,arguments);}
  const i=h.indexOf('<div class="cz-dock');
  return h.slice(0,i)+`<div class="cz-lay" id="cz-lay">${czRail(present)}<div class="cz-main">`+h.slice(i).replace('<!--cz-subs-->',czSubs(present))+`</div></div>`;
})(extView);
/* only the open section is put on the page. The others (all hidden by CSS) were thousands of elements, mostly SVG,
   that made every redraw of Customise slow (about 0.8 s on a phone). Each hidden one keeps its heading and stays a
   stub (data-lazy); the cosmetics it holds are read from its markup here (CZ.lazyIds), so czDom's counts still cover
   every section. A jump that only flips attributes (czSecPaint) redraws when it lands on a stub */
const czCut=h=>{
  const out=[];let pos=0;const open=/<section class="cz-sec[^"]*" id="cz-sec-(\w)"[^>]*>/g;let m;CZ.lazyIds={};
  while((m=open.exec(h))){
    const k=m[1],a=m.index;let d=1,t;const tag=/<\/?section\b/g;tag.lastIndex=open.lastIndex;
    while(d&&(t=tag.exec(h)))d+=t[0][1]==='/'?-1:1;if(d)break;const b=h.indexOf('>',t.index)+1;
    if(k!==CZ.sec){
      const body=h.slice(a,b),ids=new Set();
      for(const g of body.match(/<[a-z][^>]*>/g)||[]){
        const ux=/data-ux-unlock="([^"]+)"/.exec(g);if(ux&&UNLOCKS[ux[1]]){ids.add(ux[1]);continue;}
        if(!/data-act="(cz-pick|cz-try)"/.test(g)&&!(/data-act="cz-arm"/.test(g)&&/data-f="c"/.test(g)))continue;
        const v=/data-id="([^"]+)"/.exec(g)||/data-v="([^"]+)"/.exec(g);if(v&&UNLOCKS[v[1]])ids.add(v[1]);
      }
      CZ.lazyIds[k]=[...ids];const he=body.indexOf('</h2>'),hd=he>0?body.slice(m[0].length,he+5):'';
      out.push(h.slice(pos,a),m[0].replace(/>$/,' data-lazy="1">'),hd,'</section>');pos=b;
    }
    open.lastIndex=b;
  }
  return out.length?out.join('')+h.slice(pos):h;
};
extView=(f=>function(v){const h=f.apply(this,arguments);if(v!=='customise'||typeof h!=='string'||!h.includes('id="cz-dock"'))return h;try{return czCut(h);}catch(e){return h;}})(extView);
czSecPaint=(f=>function(){const s=document.getElementById('cz-sec-'+CZ.sec);if(s&&s.dataset.lazy){render();return;}return f.apply(this,arguments);})(czSecPaint);
/* #customise/arms and the like open that section; plain #customise opens the one last seen */
uxHashView=(f=>function(h){const m=/^customise\/([a-z]+)$/.exec(h||'');if(m){const k=Object.keys(CZ_SLUG).find(x=>CZ_SLUG[x]===m[1]);if(k)czSecSet(k);return 'customise';}return f.apply(this,arguments);})(uxHashView);
go=(f=>function(){const r=f.apply(this,arguments);if(S.view==='customise')czHash();return r;})(go);
/* a jump asked for from another page picks the section before the page is drawn */
uxOpen=(f=>function(view,setup,target){
  if(view==='customise'&&typeof target==='string'){const m=/#cz-sec-(\w)/.exec(target),k=m?m[1]:/data-fgg|#c-f/.test(target)?'e':'';if(CZ_SLUG[k])czSecSet(k);}
  return f.apply(this,arguments);})(uxOpen);
tutGo=(f=>function(v,b,to){if(v==='customise'&&to){const m=/^cz-sec-(\w)$/.exec(to);if(m&&CZ_SLUG[m[1]])czSecSet(m[1]);}return f.apply(this,arguments);})(tutGo);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cz-sec"]');if(!el||!S.nation)return;czSetSec(el.dataset.v,false);});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList)return;const rail=t.classList.contains('cz-go'),sub=t.classList.contains('cz-sub');if(!rail&&!sub)return;
  const d=rail?{ArrowDown:1,ArrowUp:-1}[e.key]:{ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const L=[...document.querySelectorAll(rail?'.cz-go':'.cz-sub')].filter(x=>x.getClientRects().length),i=L.indexOf(t),j=e.key==='Home'?0:e.key==='End'?L.length-1:(i+d+L.length)%L.length;
  if(L[j])czSetSec(L[j].dataset.v,true);
});
/* the search knows every section */
UX_SETTINGS.push(
  {v:'focus:cz-sec-t',l:'Epithet',g:'Design',words:'epithet title name the great',view:'customise',target:'#cz-sec-t'},
  {v:'focus:cz-sec-a',l:'Coat of arms',g:'Design',words:'arms shield charge heraldry tincture blazon crest',view:'customise',target:'#cz-sec-a'},
  {v:'focus:cz-sec-y',l:'National symbols',g:'Design',words:'symbols holiday flower tree bird instrument colours nickname',view:'customise',target:'#cz-sec-y'},
  {v:'focus:cz-sec-v',l:'Provinces',g:'Design',words:'provinces states counties cantons governors regions',view:'customise',target:'#cz-sec-v'},
  {v:'focus:cz-sec-b',l:'Banner, card border and map marker',g:'Design',words:'banner border card frame pattern motto marker pin capital',view:'customise',target:'#cz-sec-b'},
  {v:'focus:cz-sec-s',l:'Decrees and stamps',g:'Design',words:'decree stamp seal signed signature',view:'customise',target:'#cz-sec-s'},
  {v:'focus:cz-sec-z',l:'Finery',g:'Design',words:'finery shop badge card inscription presets',view:'customise',target:'#cz-sec-z'}
);
/* ───────── Settings › Navigation: the menu as the player arranges it (n.nav, see navNorm) ─────────
   The tab works on a model (navModel): the groups in order with their pages, the hidden pages, the style, the
   headings and the tab bar. Every change is packed back into n.nav (navPack leaves out whatever is as usual, so a
   player who changes nothing saves nothing) and applies at once through sgApply: the side bar beside the tab is the
   preview. Every move works three ways: dragging a row, its arrows, or its group menu. Ids stay put from one
   drawing to the next, so render() hands the focus back to the button that was pressed. */
const NAV_ED_UP=NAV_SVG('<path d="M12 18V6M6.5 11.5 12 6l5.5 5.5"/>',16),NAV_ED_DN=NAV_SVG('<path d="M12 6v12M6.5 12.5 12 18l5.5-5.5"/>',16);
const NAV_ED_EYE=NAV_SVG('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',16);
const NAV_ED_EYEX=NAV_SVG('<path d="M10 5.7c.6-.1 1.3-.2 2-.2 6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.4 3.2M6.6 6.9C3.9 8.7 2.5 12 2.5 12S6 18.5 12 18.5c1.8 0 3.3-.6 4.6-1.4M3.5 3.5l17 17"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',16);
const NAV_ED_LOCK=NAV_SVG('<rect x="5.5" y="10.5" width="13" height="10" rx="1.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',16);
const NAV_ED_GRIP=NAV_SVG([6.5,12,17.5].map(y=>`<circle cx="9" cy="${y}" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="${y}" r="1" fill="currentColor" stroke="none"/>`).join(''),16);
const NAV_STYLES=[['b','Icons and labels','The usual menu, quick to scan.'],['l','Labels only','Words alone, as the menu used to be.'],['i','Icons only','A narrow rail that leaves more room for the page. Names show on hover.']];
const NAV_PRESETS=[['def','Edictum default'],['daily','Every day first'],['az','One list, A to Z'],['rail','Compact rail']];
const NAV_DAILY=['nation','issues','map','cities','messages','dispatch'];
const NAVD={v:null};
const navDefL=k=>{const g=NAV_GROUPS.find(d=>d.k===k);return g?g.l:'';};
function navModel(){
  const P=navPrefs()||{s:'b',h:true,o:null,x:new Set(),t:null},G=navGroups(),by=Object.create(null),lab=Object.create(null);
  for(const g of G){by[g.k]=g;for(const [v,l] of g.items)lab[v]=l;}
  const own=k=>P.o&&(P.o.find(o=>o[0]===k)||[])[1];
  const order=P.o?P.o.map(o=>o[0]):[];for(const g of G)if(!order.includes(g.k))order.push(g.k);
  const named=new Set();if(P.o)for(const o of P.o)for(const v of o[2])named.add(v);
  return {s:P.s,h:P.h,x:new Set(P.x),t:P.t?[...P.t]:null,lab,
    g:order.map(k=>({k,l:by[k]?by[k].l:own(k)||navDefL(k)||'My pages',v:by[k]?by[k].items.map(i=>i[0]):[]})),
    fresh:new Set(P.o?Object.keys(lab).filter(v=>!named.has(v)):[])};
}
function navUsual(M){return navDefault().map(g=>({k:g.k,l:g.l,v:g.items.map(i=>i[0]).filter(v=>M.lab[v])})).filter(g=>g.v.length);}
function navPack(M){
  const ser=G=>JSON.stringify(G.map(g=>[g.k,g.l===navDefL(g.k)?'':g.l,g.v]));
  const p={},o=ser(M.g);if(M.s!=='b')p.s=M.s;if(!M.h)p.h=0;if(o!==ser(navUsual(M)))p.o=o;
  const x=[...M.x].filter(v=>!NAV_LOCK.includes(v));if(x.length)p.x=x;
  if(M.t&&M.t.join(',')!==NAV_TABS.join(','))p.t=M.t.join(',');
  return navNorm(p);
}
function navFind(M,v){for(const g of M.g){const i=g.v.indexOf(v);if(i>=0)return [g,i];}return [null,-1];}
function navTake(M,v){const [g,i]=navFind(M,v);if(g)g.v.splice(i,1);return !!g;}
function navSay(t){
  let el=document.getElementById('nv-live');
  if(!el){el=document.createElement('div');el.id='nv-live';el.className='u-sr';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el);}
  el.textContent='';setTimeout(()=>{el.textContent=t;},60);
}
function navWhere(M,v){const [g,i]=navFind(M,v);return g?`${M.lab[v]}: ${i+1} of ${g.v.length} in ${g.l}.`:'';}
/* apply a change to the model; fn returns false when there is nothing to do */
function navEdit(fn,focus,say){
  let obs=false;try{obs=!!OBS;}catch(e){}if(!S.nation||obs)return;
  const M=navModel();if(fn(M)===false)return;
  const p=navPack(M),msg=typeof say==='function'?say(M):say;
  sgApply(n=>{if(p)n.nav=p;else delete n.nav;});
  if(focus){let el=document.getElementById(focus);
    if(el&&el.disabled){const m=/^nv-(g?)(up|dn)-(.+)$/.exec(focus);if(m)el=document.getElementById(`nv-${m[1]}${m[2]==='up'?'dn':'up'}-${m[3]}`);}
    if(el&&!el.disabled)try{el.focus();if(el.select&&focus.startsWith('nv-gn-'))el.select();}catch(e){}}
  if(msg)navSay(msg);
}
function navMove(M,v,d){
  const [g,i]=navFind(M,v);if(!g)return false;const gi=M.g.indexOf(g);
  if(i+d>=0&&i+d<g.v.length){g.v.splice(i,1);g.v.splice(i+d,0,v);return true;}
  const h=M.g[gi+d];if(!h)return false;g.v.splice(i,1);if(d<0)h.v.push(v);else h.v.unshift(v);return true;
}
function navPreset(M,k){
  if(k==='rail'){M.s='i';return;}
  if(k==='def'){M.s='b';M.h=true;M.x=new Set();M.t=null;M.g=navUsual(M);return;}
  if(k==='az'){M.g=[{k:'c1',l:'All pages',v:Object.keys(M.lab).sort((a,b)=>M.lab[a].localeCompare(M.lab[b]))}];M.h=false;return;}
  if(k==='daily'){const top=NAV_DAILY.filter(v=>M.lab[v]);M.g=[{k:'c1',l:'Every day',v:top},...navUsual(M).map(g=>({...g,v:g.v.filter(v=>!top.includes(v))})).filter(g=>g.v.length)];M.h=true;M.t=['nation','issues','map','messages'];}
}
function navSub(){
  const P=navPrefs();if(!P)return 'The usual menu';const b=[];
  if(P.o)b.push('your own order');if(P.x.size)b.push(P.x.size+' hidden');if(P.s==='i')b.push('icons only');else if(P.s==='l')b.push('labels only');if(!P.h)b.push('one list');if(!b.length&&P.t)b.push('your own tab bar');
  const t=b.join(' · ')||'the usual menu';return t.charAt(0).toUpperCase()+t.slice(1);
}
/* a group's name is kept only in its field until Enter or a blur, so hold what is being typed here: a save or a
   tick that draws the page again in the middle of a name would otherwise put the old one back under the caret */
const NAVGN={k:'',v:null};
function navSettings(){
  const M=navModel(),G=M.g,eff=navTabsOf(M.t||[],M.x,M.lab),usual=!navPack(M),last=G.length-1;
  const opts=k=>G.map(h=>`<option value="${h.k}"${h.k===k?' selected':''}>${esc(h.l)}</option>`).join('');
  const row=(v,g,gi,i)=>{const l=M.lab[v],off=M.x.has(v),lock=NAV_LOCK.includes(v),L=esc(l);
    return `<li class="nve-r${off?' off':''}" draggable="true" data-v="${v}"><span class="nve-grip" title="Drag to move" aria-hidden="true">${NAV_ED_GRIP}</span><span class="nav-ic" aria-hidden="true">${navIcon(v)}</span><span class="nve-n"><span class="nve-t">${L}</span>${M.fresh.has(v)?'<span class="nve-new">New</span>':''}${off?'<span class="nve-off">Hidden</span>':''}</span>`
      +`<select class="nve-mv" id="nv-mv-${v}" data-v="${v}" aria-label="Group for ${L}">${opts(g.k)}</select>`
      +`<button type="button" class="nve-ib" id="nv-up-${v}" data-act="nv-up" data-v="${v}" aria-label="Move ${L} up"${gi||i?'':' disabled'}>${NAV_ED_UP}</button>`
      +`<button type="button" class="nve-ib" id="nv-dn-${v}" data-act="nv-dn" data-v="${v}" aria-label="Move ${L} down"${gi<last||i<g.v.length-1?'':' disabled'}>${NAV_ED_DN}</button>`
      +(lock?`<span class="nve-ib nve-lock" role="img" aria-label="${L} always stays in the menu" title="${L} always stays in the menu">${NAV_ED_LOCK}</span>`
        :`<button type="button" class="nve-ib nve-eye" id="nv-eye-${v}" data-act="nv-eye" data-v="${v}" aria-pressed="${!off}" aria-label="Show ${L} in the menu" title="${off?'Show in the menu':'Hide from the menu'}">${off?NAV_ED_EYEX:NAV_ED_EYE}</button>`)+`</li>`;};
  const groups=G.map((g,gi)=>`<section class="nve-g" data-g="${g.k}" aria-label="${esc(g.l)}"><div class="nve-gh"><input class="nve-gn" id="nv-gn-${g.k}" data-g="${g.k}" value="${esc(NAVGN.k===g.k&&NAVGN.v!=null?NAVGN.v:g.l)}" maxlength="24" autocomplete="off" aria-label="Name of the group ${esc(g.l)}">`
    +`<span class="nve-cnt">${g.v.length===1?'1 page':g.v.length+' pages'}</span>`
    +`<button type="button" class="nve-ib" id="nv-gup-${g.k}" data-act="nv-gup" data-g="${g.k}" aria-label="Move the group ${esc(g.l)} up"${gi?'':' disabled'}>${NAV_ED_UP}</button>`
    +`<button type="button" class="nve-ib" id="nv-gdn-${g.k}" data-act="nv-gdn" data-g="${g.k}" aria-label="Move the group ${esc(g.l)} down"${gi<last?'':' disabled'}>${NAV_ED_DN}</button>`
    +(g.v.length?'':`<button type="button" class="btn ghost small" id="nv-gdel-${g.k}" data-act="nv-gdel" data-g="${g.k}">Remove</button>`)
    +`</div><ul class="nve-l" data-g="${g.k}">${g.v.length?g.v.map((v,i)=>row(v,g,gi,i)).join(''):'<li class="nve-empty">Drag pages here, or remove this group.</li>'}</ul></section>`).join('');
  const all=Object.keys(M.lab).filter(v=>!M.x.has(v));
  return `${sgHead('nav','Saved with your nation','Arrange the menu your way: put the pages you use most at the top, rename or add groups, and hide the pages you never open. Hidden pages are still in the search (press / on a keyboard) and in links from other pages.')}
    <section class="sg-card" id="set-nav-style"><h3 class="sg-ch">Menu style</h3><p class="hint fs-hint">How each page appears in the side bar on a wider screen. On a phone, pages are in the tab bar and the More sheet.</p>
      <div class="nvs-opts" role="group" aria-label="Menu style">${NAV_STYLES.map(([k,l,d])=>`<button type="button" class="nvs-o${M.s===k?' on':''}" id="nv-s-${k}" data-act="nv-style" data-v="${k}" aria-pressed="${M.s===k}"><span class="nvs-pic nvs-${k}" aria-hidden="true"><i></i><i></i><i></i></span><b>${l}</b><span>${d}</span></button>`).join('')}</div>
      <label class="nvs-chk"><input type="checkbox" id="nv-heads"${M.h?' checked':''}><span><b>Show group headings</b><span class="hint">Turn off for one plain list in your own order.</span></span></label>
    </section>
    <section class="sg-card" id="set-nav-presets"><h3 class="sg-ch">Start from a preset</h3><p class="hint fs-hint">A quick starting point. Anything can be changed afterwards.</p>
      <div class="nvp">${NAV_PRESETS.map(([k,l])=>`<button type="button" class="btn ghost small" id="nv-p-${k}" data-act="nv-preset" data-v="${k}">${l}</button>`).join('')}</div>
    </section>
    <section class="sg-card" id="set-nav-pages"><h3 class="sg-ch">Pages and groups</h3><p class="hint fs-hint">Drag a page by its handle, or use its arrows and group menu. The eye hides a page from the menu. Nation and Settings always stay, so the way back is never lost.</p>
      <div class="nve">${groups}<button type="button" class="btn ghost small nve-add" id="nv-gadd" data-act="nv-gadd"${G.length>=NAV_GMAX?' disabled':''}>+ New group</button></div>
    </section>
    <section class="sg-card" id="set-nav-tabs"><h3 class="sg-ch">Phone tab bar</h3><p class="hint fs-hint">The four pages in the bar at the foot of a phone screen. More always comes last and opens every other page.</p>
      <div class="nvt">${eff.map((t,i)=>`<label>Tab ${i+1}<select id="nv-tab-${i}" data-i="${i}">${all.map(v=>`<option value="${v}"${v===t?' selected':''}>${esc(M.lab[v])}</option>`).join('')}</select></label>`).join('')}<label>Last<span class="nvt-more">More</span></label></div>
      <div class="nvt-prev" aria-hidden="true">${eff.concat('more').map(v=>`<span class="nvt-t"><span class="nvt-ic">${navIcon(v)}</span><span>${v==='more'?'More':esc(M.lab[v])}</span></span>`).join('')}</div>
    </section>
    <section class="sg-card" id="set-nav-reset"><h3 class="sg-ch">Start over</h3><p class="hint fs-hint">${usual?'The menu is as usual.':'Every page back in its usual place, with icons and labels, and the usual tab bar.'}</p>
      <button type="button" class="btn ghost" id="nv-reset" data-act="nv-reset"${usual?' disabled':''}>Reset navigation</button>
    </section>`;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="nv-"]');if(!el||!S.nation)return;
  const a=el.dataset.act,v=el.dataset.v,k=el.dataset.g;
  if(a==='nv-style')navEdit(M=>{if(M.s===v)return false;M.s=v;},'nv-s-'+v,()=>NAV_STYLES.find(x=>x[0]===v)[1]+'.');
  else if(a==='nv-preset')navEdit(M=>{navPreset(M,v);},'nv-p-'+v,'Menu set to '+NAV_PRESETS.find(x=>x[0]===v)[1]+'.');
  else if(a==='nv-reset')navEdit(M=>{navPreset(M,'def');},'sg-tab-nav','The menu is back to usual.');
  else if(a==='nv-up'||a==='nv-dn')navEdit(M=>navMove(M,v,a==='nv-up'?-1:1),el.id,M=>navWhere(M,v));
  else if(a==='nv-eye')navEdit(M=>{if(NAV_LOCK.includes(v))return false;if(M.x.has(v))M.x.delete(v);else M.x.add(v);},el.id,M=>`${M.lab[v]} ${M.x.has(v)?'hidden from':'shown in'} the menu.`);
  else if(a==='nv-gup'||a==='nv-gdn')navEdit(M=>{const i=M.g.findIndex(g=>g.k===k),j=i+(a==='nv-gup'?-1:1);if(i<0||!M.g[j])return false;[M.g[i],M.g[j]]=[M.g[j],M.g[i]];},el.id);
  else if(a==='nv-gdel')navEdit(M=>{const i=M.g.findIndex(g=>g.k===k);if(i<0||M.g[i].v.length)return false;M.g.splice(i,1);},'nv-gadd','Group removed.');
  else if(a==='nv-gadd'){let key='';navEdit(M=>{if(M.g.length>=NAV_GMAX)return false;for(let i=1;i<=NAV_GMAX*2&&!key;i++)if(!M.g.some(g=>g.k==='c'+i))key='c'+i;M.g.push({k:key,l:'New group',v:[]});},null,'New group added at the end.');
    const i=document.getElementById('nv-gn-'+key);if(i){i.focus();i.select();}}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!S.nation)return;
  if(t.id==='nv-heads')navEdit(M=>{M.h=t.checked;},'nv-heads');
  else if(t.classList.contains('nve-mv')){const v=t.dataset.v,k=t.value;navEdit(M=>{const h=M.g.find(g=>g.k===k);if(!h||h.v.includes(v))return false;navTake(M,v);h.v.push(v);},t.id,M=>navWhere(M,v));}
  else if(t.classList.contains('nve-gn')){const k=t.dataset.g,l=t.value.replace(/\s+/g,' ').trim().slice(0,24);
    if(NAVGN.k===k){NAVGN.k='';NAVGN.v=null;}
    navEdit(M=>{const g=M.g.find(x=>x.k===k);if(!g)return false;const nl=l||navDefL(k)||'My pages';if(nl===g.l)return false;g.l=nl;},document.activeElement===t?t.id:null);}
  else if(/^nv-tab-\d$/.test(t.id)){const i=+t.dataset.i,v=t.value;navEdit(M=>{const eff=navTabsOf(M.t||[],M.x,M.lab),j=eff.indexOf(v);if(eff[i]===v)return false;if(j>=0)eff[j]=eff[i];eff[i]=v;M.t=eff;},t.id);}
});
/* a group's new name shows in the side bar as it is typed, and Enter keeps it */
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('nve-gn'))return;
  NAVGN.k=t.dataset.g;NAVGN.v=t.value;
  for(const s of document.querySelectorAll(`#ngh-${CSS.escape(t.dataset.g)} .nav-gl`))s.textContent=t.value||navDefL(t.dataset.g)||'My pages';});
document.addEventListener('focusout',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('nve-gn')&&NAVGN.k===t.dataset.g){NAVGN.k='';NAVGN.v=null;}});
document.addEventListener('keydown',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('nve-gn')&&e.key==='Enter'){e.preventDefault();t.dispatchEvent(new Event('change',{bubbles:true}));}});
/* dragging a page: a line shows where it lands; on an empty group, or below its last page, it goes to the end */
document.addEventListener('dragstart',e=>{const r=e.target&&e.target.closest&&e.target.closest('.nve-r');if(!r)return;NAVD.v=r.dataset.v;r.classList.add('drag');
  try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',NAVD.v);}catch(x){}});
const navDragClear=()=>{for(const x of document.querySelectorAll('.nve-r.drag,.nve-r.ov-t,.nve-r.ov-b,.nve-g.drop'))x.classList.remove('drag','ov-t','ov-b','drop');};
document.addEventListener('dragend',()=>{NAVD.v=null;navDragClear();});
document.addEventListener('dragover',e=>{
  if(!NAVD.v)return;const g=e.target&&e.target.closest&&e.target.closest('.nve-g');if(!g)return;e.preventDefault();
  for(const x of document.querySelectorAll('.nve-r.ov-t,.nve-r.ov-b,.nve-g.drop'))x.classList.remove('ov-t','ov-b','drop');
  const r=e.target.closest('.nve-r');
  if(r&&r.dataset.v!==NAVD.v){const b=r.getBoundingClientRect();r.classList.add(e.clientY<b.top+b.height/2?'ov-t':'ov-b');}else if(!r)g.classList.add('drop');
});
document.addEventListener('drop',e=>{
  const v=NAVD.v;if(!v)return;const g=e.target&&e.target.closest&&e.target.closest('.nve-g');if(!g)return;e.preventDefault();
  const r=e.target.closest('.nve-r'),k=g.dataset.g,to=r&&r.dataset.v!==v?r.dataset.v:null,after=!!(r&&r.classList.contains('ov-b'));
  NAVD.v=null;navDragClear();if(r&&!to)return;
  navEdit(M=>{const h=M.g.find(x=>x.k===k);if(!h)return false;navTake(M,v);if(to){const i=h.v.indexOf(to);h.v.splice(i<0?h.v.length:i+(after?1:0),0,v);}else h.v.push(v);},null,M=>navWhere(M,v));
});
/* icons only: the page's name beside the icon under the pointer or the keyboard focus */
const NAVT={b:null};
function navTip(b){
  let t=document.getElementById('nav-tip');NAVT.b=b&&b.isConnected?b:null;
  if(!NAVT.b){if(t)t.hidden=true;return;}
  if(!t){t=document.createElement('div');t.id='nav-tip';t.className='nav-tip';t.setAttribute('aria-hidden','true');document.body.appendChild(t);}
  const r=b.getBoundingClientRect(),l=b.querySelector('.nav-l,.ed-acct-k');t.textContent=l?l.textContent:b.getAttribute('aria-label')||b.textContent.trim();t.hidden=false;
  t.style.left=Math.round(r.right+10)+'px';t.style.top=Math.round(r.top+r.height/2)+'px';
}
const navRailBtn=e=>{const b=e.target&&e.target.closest&&e.target.closest('.side .nav-btn,.side .side-foot button,.side .side-nation');return b&&b.closest('.nav-rail')&&!navNarrow()?b:null;};
document.addEventListener('pointerover',e=>{navTip(navRailBtn(e));},{passive:true});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)navTip(null);},{passive:true});
document.addEventListener('focusin',e=>{navTip(navRailBtn(e));});
document.addEventListener('focusout',()=>{navTip(null);});
/* a scroll carries the name along with a button still under the pointer or focused, and drops it otherwise */
document.addEventListener('scroll',()=>{const b=NAVT.b;if(!b)return;const r=b.isConnected&&b.getBoundingClientRect();
  navTip(r&&r.bottom>0&&r.top<innerHeight&&(b.matches(':hover')||b===document.activeElement)?b:null);},{capture:true,passive:true});
navAfter=(f=>function(){const r=f.apply(this,arguments);navTip(null);return r;})(navAfter);
UX_SETTINGS.push({v:'focus:set-nav-pages',l:'Menu and navigation',g:'Settings',words:'menu navigation side bar sidebar icons order arrange hide pages groups tab bar rail',view:'settings',target:'#set-nav-pages'});
/* ───────── Government tabs: switching, the address, and jumps from elsewhere ─────────
   As in Settings, switching a tab only flips .gv[data-tab] (no redraw), so the scroll position stays where it was.
   Kept at the end so these wrappers sit outside every other wrapper of go, uxJump, uxOpen and tutGo. */
function gvHash(){if(S.view!=='government')return;const h='#government'+(GV.tab==='overview'?'':'/'+GV.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function gvShow(t){
  if(!GV_TABS.some(x=>x[0]===t))return;GV.tab=t;
  const w=document.getElementById('gv');
  if(w){w.dataset.tab=t;for(const b of w.querySelectorAll('.gv-tab')){const on=b.dataset.v===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    const r=w.querySelector('.gv-tabs'),b=document.getElementById('gv-tab-'+t);if(r&&b&&r.scrollWidth>r.clientWidth+1)r.scrollLeft=Math.max(0,b.offsetLeft-(r.clientWidth-b.offsetWidth)/2);}
  gvHash();
}
function gvSetTab(t,focus){
  gvShow(t);
  const w=document.getElementById('gv');if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});}
  if(focus){const b=document.getElementById('gv-tab-'+t);if(b)b.focus({preventScroll:true});}
}
/* #government/laws and the like open that tab; plain #government the Overview */
uxHashView=(f=>function(h){if(h==='government')GV.tab='overview';const m=/^government\/(\w+)$/.exec(h||'');if(m&&GV_TABS.some(t=>t[0]===m[1])){GV.tab=m[1];return 'government';}return f.apply(this,arguments);})(uxHashView);
/* a jump to something in a hidden tab opens that tab first; one asked for from another page picks it before drawing */
uxJump=(f=>function(target){
  if(S.view==='government'){const el=typeof target==='string'?document.querySelector(target):target,p=el&&el.closest&&el.closest('.gv-pane');if(p)gvShow(p.dataset.gv);}
  return f.apply(this,arguments);})(uxJump);
uxOpen=(f=>function(view,setup,target){if(view==='government'&&typeof target==='string'){const t=gvTabOfSel(target);if(t)GV.tab=t;}return f.apply(this,arguments);})(uxOpen);
tutGo=(f=>function(v,b,to){if(v==='government'&&to){const t=gvTabOfSel(to);if(t)GV.tab=t;}return f.apply(this,arguments);})(tutGo);
go=(f=>function(v){const r=f.apply(this,arguments);if(S.view==='government')gvHash();return r;})(go);
/* the bell's cabinet news (a resignation, a retirement) opens the Cabinet tab; [data-gv-tab] links pick their own */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-v="government"],[data-gv-tab]');if(!el)return;const t=el.dataset.gvTab||'cabinet';if(GV_TABS.some(x=>x[0]===t))GV.tab=t;},true);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='gv-tab'){const inPane=!!el.closest('.gv-pane');gvSetTab(el.dataset.v,!inPane);if(inPane){const h=document.querySelector('#gv-p-'+el.dataset.v+' h2');if(h){if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}}
  else if(a==='gv-brief')gvBriefAnswer(+el.dataset.j);
  else if(a==='gv-calm')gvCalm(el.dataset.pf);
  else if(a==='ww-fight')wwFight();
  else if(a==='gv-shift')gvShift();
  else if(a==='gv-tax')gvTax(+el.dataset.v);
  else if(a==='gv-restore-ask'){S.gvAsk=el.dataset.k;S.govMsg='';render();const b=document.querySelector('#gv-recent .pol-conf .btn');if(b)b.focus({preventScroll:true});}
  else if(a==='gv-restore-no'){const k=S.gvAsk;S.gvAsk=null;render();const b=document.querySelector(`[data-act="gv-restore-ask"][data-k="${k}"]`);if(b)b.focus({preventScroll:true});}
  else if(a==='gv-restore')gvRestore(el.dataset.k);
  else if(a==='gv-museum')uxOpen('museum',()=>{S.museumFor=null;S.muHall='leaders';},'.vh');
  else if(a==='gv-edicts'){S.edictTopic=el.dataset.k;S.edictState='all';go('issues');}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||(t.id!=='gv-from'&&t.id!=='gv-to')||!S.nation)return;
  if(t.id==='gv-from')S.gvFrom=t.value;else S.gvTo=t.value;S.gvBudMsg='';render();
  const s=document.getElementById(t.id);if(s)s.focus({preventScroll:true});
});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('gv-tab'))return;
  const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const i=GV_TABS.findIndex(x=>x[0]===t.dataset.v),L=GV_TABS.length,j=e.key==='Home'?0:e.key==='End'?L-1:(i+d+L)%L;gvSetTab(GV_TABS[j][0],true);
});
/* ───────── Settings › Letters, and Customise › Stationery ─────────
   Settings › Letters (the Messages page's Settings button opens it) holds what applies to letters at once: which of
   the region's offices write (dmx.off), read receipts (dmx.rr), the notice in the game (dmx.nt), push notifications
   on this device (PUSH: a service worker, /push-sw.js, and functions/letters.js), and the nations blocked or
   conversations muted and archived. Customise › Stationery (its Customise button) is how letters look to the nations
   they reach: the paper, the wax seal and the signature (n.cz lp, ls, lg), unlocked by writing letters, by prestige
   or with the Chancery Club. Kept at the end so these wrappers sit outside the Settings and Customise wiring. */
COMMIT_HOOKS.push(dmNpcHook);
connect=(f=>async function(){const r=await f.apply(this,arguments);LT.ready=true;setTimeout(()=>{ltStart();dmHomeOpen();if(S.view==='messages')render();},1500);return r;})(connect);
SG_TABS.splice(SG_TABS.findIndex(t=>t[0]==='notif')+1,0,['letters','Letters']);
sgTabOfId=(f=>function(id){return /^#?(set-letters|sl-)/.test(String(id||''))?'letters':f.apply(this,arguments);})(sgTabOfId);
sgTabSub=(f=>function(k,n){if(k!=='letters')return f.apply(this,arguments);const x=dmx(n),all=Object.keys(OFFICES).length,on=Object.keys(OFFICES).filter(id=>!(x.off||{})[id]).length,b=(x.bl||[]).length;
  return `${on} of ${all} offices · ${x.rr===0?'no read receipts':'read receipts on'}${b?` · ${b} blocked`:''}`;})(sgTabSub);
/* push notifications on this device: the browser's subscription, kept by the server (accounts op letters) */
const PUSH={st:'',busy:false};
const pushOk=()=>typeof navigator!=='undefined'&&'serviceWorker' in navigator&&typeof window!=='undefined'&&'PushManager' in window&&'Notification' in window;
function pushB64(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0));}
async function pushSub(){try{const r=await navigator.serviceWorker.getRegistration('/');return r?await r.pushManager.getSubscription():null;}catch(e){return null;}}
async function pushCheck(){
  if(!pushOk())PUSH.st='unsupported';else if(S.mode!=='world')PUSH.st='offline';else if(Notification.permission==='denied')PUSH.st='denied';
  else{const sub=await pushSub();PUSH.st=sub?'on':'off';}
  if(S.view==='settings')render();
}
async function pushOn(){
  if(PUSH.busy)return;PUSH.busy=true;render();
  try{
    const api=await ltApi();if(!api||typeof api.push!=='function'){PUSH.st='offline';return;}
    const k=await api.push('key');if(!k||!k.key){PUSH.st='unset';return;}
    const perm=await Notification.requestPermission();if(perm!=='granted'){PUSH.st=perm==='denied'?'denied':'off';return;}
    const reg=await navigator.serviceWorker.register('/push-sw.js',{scope:'/'});await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushB64(k.key)});
    await api.push('add',{sub:sub.toJSON()});PUSH.st='on';toast('Notifications for letters are on for this device.');
  }catch(e){PUSH.st='err';toast('Notifications could not be turned on just now. Try again in a moment.');}
  finally{PUSH.busy=false;render();}
}
async function pushOff(){
  if(PUSH.busy)return;PUSH.busy=true;render();
  try{const sub=await pushSub();if(sub){const e=sub.endpoint;await sub.unsubscribe();const api=await ltApi();if(api&&typeof api.push==='function')await api.push('remove',{endpoint:e}).catch(()=>{});}PUSH.st='off';toast('Notifications for letters are off for this device.');}
  catch(e){toast('Notifications could not be turned off just now.');}
  finally{PUSH.busy=false;render();}
}
function dmSettingsPane(n){
  const x=dmx(n),bl=x.bl||[],mu=Object.keys(x.mu||{}),arc=Object.keys(x.arc||{}).length;for(const id of bl.concat(mu))xnLoad(id);
  if(!PUSH.st){PUSH.st='…';pushCheck();}
  const st=PUSH.st,push=st==='on'?`<p>Notifications are <b>on</b> for this device: a new letter shows even when the game is closed (not while you are playing). They say who wrote, never what.</p><button type="button" class="btn ghost small" data-act="sl-push-off"${PUSH.busy?' disabled':''}>Turn off on this device</button>`
    :st==='unsupported'?'<p class="hint">This browser cannot show notifications for websites. On an iPhone or iPad, add Edictum to the home screen first (Share › Add to Home Screen), then open it from there.</p>'
    :st==='offline'?'<p class="hint">Notifications need a connection to the region.</p>'
    :st==='denied'?'<p class="hint">This browser has blocked notifications from Edictum. Allow them in the browser’s site settings, then come back here.</p>'
    :st==='unset'?'<p class="hint">Notifications are not set up for this game yet.</p>'
    :`<p>Get a notification on this device when a letter arrives while the game is closed. They say who wrote, never what.</p><button type="button" class="btn small" data-act="sl-push-on"${PUSH.busy||st==='…'?' disabled':''}>${PUSH.busy?'Asking…':'Turn on notifications'}</button>`;
  return `${sgHead('letters','Applies at once','Who writes to you, what other players see, and how you hear of new letters. The letters themselves are in Messages.')}
  <section class="sg-card" id="set-letters-off"><h3 class="sg-ch">Letters that come by themselves</h3><p class="hint fs-hint">Letters nobody wrote to you by hand: the region’s offices write to every nation from what is public, and computer-run nations sometimes write first. Untick any you would rather not hear from; an office’s letters disappear from Messages until you tick it again.</p>
    <div class="sl-list">${Object.entries(OFFICES).map(([id,o])=>`<label class="sl-row"><input type="checkbox" data-act="sl-off" data-id="${esc(id)}"${(x.off||{})[id]?'':' checked'}><span class="mflag">${o.seal}</span><span class="sl-t"><b>${esc(o.name)}</b><span class="hint">${esc(o.about||'Writes to every nation of the region.')}</span></span></label>`).join('')}
      <label class="sl-row" id="sl-npc"><input type="checkbox" data-act="sl-npc"${x.npc===0?'':' checked'}><span class="mflag dm-grp" aria-hidden="true">⚙</span><span class="sl-t"><b>Computer-run nations</b><span class="hint">Letters they write unasked: after a war, a peace or a trade with you, and now and then a trade idea. Their answers to your letters always come.</span></span></label></div></section>
  <section class="sg-card" id="set-letters-rr"><h3 class="sg-ch">Read receipts</h3>
    <label class="tog"><input type="checkbox" data-act="sl-rr"${x.rr===0?'':' checked'}> Let players see when I have read their letters</label>
    <p class="hint">With this off, nobody sees when you have read their letters, and you no longer see when they have read yours. Group conversations never show it.</p></section>
  <section class="sg-card" id="set-letters-push"><h3 class="sg-ch">New letters</h3>
    <label class="tog"><input type="checkbox" data-act="sl-nt"${x.nt===0?'':' checked'}> Show a notice in the game when a letter arrives</label>
    <div class="sl-push">${push}</div>
    <label class="tog"><input type="checkbox" data-act="sl-np"${x.np===0?'':' checked'}> Notifications for important development news too (maintenance, events)</label>
    <p class="hint">Letters by post can tell you of each letter right away, or in a digest: <button type="button" class="linkish small" data-act="sg-tab" data-v="notif">Letters by post</button></p></section>
  <section class="sg-card" id="set-letters-bl"><h3 class="sg-ch">Blocked nations</h3>
    ${bl.length?`<ul class="sl-ul">${bl.map(id=>`<li><span>${esc(nameOf(id))}</span><button type="button" class="linkish small" data-act="dm-block" data-id="${esc(id)}" data-off="1">Unblock</button></li>`).join('')}</ul>`:'<p class="hint">You have not blocked anyone. A conversation’s Options in Messages, or a line’s menu in the region chat, can block a nation: its letters, letters by post about it and its lines in the chat then no longer reach you.</p>'}</section>
  <section class="sg-card" id="set-letters-mu"><h3 class="sg-ch">Muted and archived conversations</h3>
    ${mu.length?`<ul class="sl-ul">${mu.map(id=>`<li><span>${esc(nameOf(id))}</span><button type="button" class="linkish small" data-act="dm-mute" data-id="${esc(id)}">Unmute</button></li>`).join('')}</ul>`:'<p class="hint">No conversation is muted. A muted conversation shows no notice and no badge, and sends no notifications.</p>'}
    <p class="hint">${arc?`${arc} ${arc===1?'conversation is':'conversations are'} archived. `:''}<button type="button" class="linkish small" data-act="sl-arc">Open the archive in Messages</button></p></section>`;
}
settingsView=(f=>function(){const h=f.apply(this,arguments),i=h.indexOf('<div class="sg-pane" id="sg-p-display"');if(i<0||!S.nation)return h;
  return h.slice(0,i)+`<div class="sg-pane" id="sg-p-letters" data-sg="letters" role="tabpanel" aria-labelledby="sg-tab-letters">${dmSettingsPane(S.nation)}</div>`+h.slice(i);})(settingsView);
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!S.nation)return;const a=t.dataset.act;
  if(a==='sl-off')dmToggle('off',t.dataset.id,!t.checked);
  else if(a==='sl-nt')dmSet(x=>{if(t.checked)delete x.nt;else x.nt=0;});
  else if(a==='sl-npc')dmSet(x=>{if(t.checked)delete x.npc;else x.npc=0;});
  else if(a==='sl-np')dmSet(x=>{if(t.checked)delete x.np;else x.np=0;});
  /* online status: the next save report carries it to the server (src/shim.js, saveHealth ho) */
  else if(a==='sg-online'){const on=t.checked;dmSet(x=>{if(on)delete x.on;else x.on=0;});}
  else if(a==='sl-rr'){const on=t.checked;dmSet(x=>{if(on)delete x.rr;else x.rr=0;});
    if(!on){if(LT.sunsub){try{LT.sunsub();}catch(er){}LT.sunsub=null;}LT.seen={};ltApi().then(api=>api&&typeof api.unseen==='function'&&api.unseen()).catch(()=>{});}
    else LT.at=0;}
});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='sl-push-on')pushOn();else if(a==='sl-push-off')pushOff();else if(a==='sl-arc'){S.dmF='archived';dmSetPeer(null);go('messages');}});
UX_SETTINGS.push(
  {v:'focus:set-letters-off',l:'Offices that write to you',g:'Settings',words:'letters offices census gazette bank games statue monuments messages automatic',view:'settings',target:'#set-letters-off'},
  {v:'focus:set-letters-rr',l:'Read receipts',g:'Settings',words:'read receipts seen letters messages privacy',view:'settings',target:'#set-letters-rr'},
  {v:'focus:set-online',l:'Online status',g:'Settings',words:'online status presence green dot appear offline invisible last seen privacy region',view:'settings',target:'#set-online'},
  {v:'focus:set-letters-push',l:'Notifications for new letters',g:'Settings',words:'push notifications letters messages phone alert',view:'settings',target:'#set-letters-push'},
  {v:'focus:set-letters-bl',l:'Blocked nations',g:'Settings',words:'block blocked unblock letters messages harassment',view:'settings',target:'#set-letters-bl'},
  {v:'focus:cz-sec-l',l:'Stationery',g:'Design',words:'stationery letter paper seal wax signature messages',view:'customise',target:'#cz-sec-l'}
);

/* ── Customise › Stationery ── */
Object.assign(UNLOCKS,{
  'lp-plain':{k:'paper',n:'Plain',src:'free'},'lp-cream':{k:'paper',n:'Cream laid',src:'free'},'lp-air':{k:'paper',n:'Airmail',src:'free'},'lp-blue':{k:'paper',n:'Ministry blue',src:'free'},
  'lp-parch':{k:'paper',n:'Parchment',src:'letters'},'lp-linen':{k:'paper',n:'Embassy linen',src:'letters'},'lp-vellum':{k:'paper',n:'Gilt-edged vellum',src:'letters'},
  'lp-marble':{k:'paper',n:'Marbled',src:'prestige'},'lp-crest':{k:'paper',n:'Chancery crest',src:'club'},
  'ls-red':{k:'seal',n:'Red wax',src:'free'},'ls-blue':{k:'seal',n:'Blue wax',src:'free'},'ls-green':{k:'seal',n:'Green wax',src:'letters'},'ls-black':{k:'seal',n:'Black wax',src:'letters'},
  'ls-arms':{k:'seal',n:'Your arms in wax',src:'prestige'},'ls-gold':{k:'seal',n:'Gold seal',src:'club'},
  'lg-name':{k:'sign',n:'Name and title',src:'free'},'lg-title':{k:'sign',n:'Title only',src:'free'},'lg-flourish':{k:'sign',n:'With a flourish',src:'letters'},'lg-script':{k:'sign',n:'Copperplate',src:'prestige'}
});
const LS_LETTERS={'lp-parch':10,'ls-green':25,'lp-linen':50,'lg-flourish':75,'ls-black':100,'lp-vellum':200},LS_CLUB=['lp-crest','ls-gold'];
Object.assign(ACH_PRESTIGE,{'ls-arms':1000,'lp-marble':1500,'lg-script':2500});
UNLOCK_SOURCES.push({earned:n=>{const k=tallyOf(n,'dm');return Object.keys(LS_LETTERS).filter(id=>k>=LS_LETTERS[id]);},
  how:id=>LS_LETTERS[id]?`Write ${LS_LETTERS[id]} letters to other nations (${fmt0(Math.min(LS_LETTERS[id],tallyOf(S.nation,'dm')))} so far).`:null});
UNLOCK_SOURCES.push({earned:n=>shopMine(n)&&shopMember()?LS_CLUB.slice():[],how:id=>LS_CLUB.includes(id)?'A perk of the Chancery Club, for as long as you are a member.':null});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='letters'?{label:'Open Messages',view:'messages',target:'.msg-layout'}:f.apply(this,arguments);})(uxUnlockInfo);
Object.assign(CZ_KIND,{lp:'paper',ls:'seal',lg:'sign',lm:'postmark'});Object.assign(CZ_DEF,{lp:'lp-plain',ls:'',lg:'',lm:''});
Object.assign(CZ_LB,{lp:'the letter paper',ls:'the wax seal',lg:'the signature',lm:'the postage stamp'});Object.assign(CZ_RESET,{l:['lp','ls','lg','lm']});
Object.assign(CZ_SEC_OF,{paper:'l',seal:'l',sign:'l',postmark:'l'});Object.assign(CZ_KW,{paper:'Letter paper',seal:'Wax seal',sign:'Signature',postmark:'Postage stamp'});
CZ_SECS.push(['l','Stationery','stationery letter paper seal wax signature messages']);CZ_TABS.find(t=>t[0]==='look')[2].push('l');
CZ_SLUG.l='stationery';CZ_SEC_SUB.l='Paper, seal and signature';
CZ_CTX.push(['letter','Letter']);Object.assign(CZ_CTX_K,{paper:'letter',seal:'letter',sign:'letter',postmark:'letter'});
/* ── more papers, drawn from a table: five for achievements, and one for each of the Bureau's 27 classifications ──
   LP_X[id] = {bg, ink, bd: border, acc: accent (ornament, note heading), g: an ornament at the top, pat/ps/pr: a background
   pattern with its size and repeat, bw/bs: border width and style, sh: an inner rule, pl: room on the left, ff: a font}.
   They share one set of rules (.lpx), each with its own variables (an injected stylesheet). A classification's paper is
   earned the first time the nation is classed that way (govCatsHeld: now, its history, its log) and kept for good. */
const LP_GRID='repeating-linear-gradient(0deg,rgba(31,95,139,.13) 0 1px,transparent 1px 18px),repeating-linear-gradient(90deg,rgba(31,95,139,.13) 0 1px,transparent 1px 18px)';
const LP_LINES=c=>`repeating-linear-gradient(180deg,transparent 0 21px,${c} 21px 22px)`;
const LP_STRIPES=c=>`repeating-linear-gradient(45deg,${c} 0 8px,transparent 8px 16px)`;
const LP_DOTS=c=>`radial-gradient(${c} 1px,transparent 1.6px)`;
const LP_ACH={'lp-a-coalition':'dip-coalition','lp-a-diplomat':'dip-friends3','lp-a-unbowed':'war-unbowed','lp-a-champion':'games-g10','lp-a-isles':'land-isles'};
const LP_X={
  'lp-a-coalition':{n:'Coalition Accord',bg:'#fbf8ef',ink:'#1d2a44',bd:'#b08a2a',acc:'#24427a',g:'✦',bw:'2px',sh:'inset 0 0 0 3px #fbf8ef,inset 0 0 0 4px #24427a'},
  'lp-a-diplomat':{n:'Chancellery Ribbon',bg:'#faf5ea',ink:'#2b1d14',bd:'#d9c6a3',acc:'#7a1f2b',pat:'linear-gradient(90deg,#7a1f2b 0 7px,transparent 7px)',pl:'22px'},
  'lp-a-unbowed':{n:'Field Dispatch',bg:'#d8cfae',ink:'#2c2a1c',bd:'#8a7d4f',acc:'#5b4d1c',g:'✸',pat:LP_STRIPES('rgba(60,50,20,.06)'),ff:'"Courier New",Courier,monospace'},
  'lp-a-champion':{n:'Laurel Letterhead',bg:'#ffffff',ink:'#1f2a1f',bd:'#c9d8c0',acc:'#3f7a3a',g:'❦'},
  'lp-i-embassy':{n:'Embassy Letterhead',bg:'#14213d',ink:'#f3ead2',bd:'#c9a54a',acc:'#e2c26a',g:'✶',bw:'2px',sh:'inset 0 0 0 3px #14213d,inset 0 0 0 4px rgba(201,165,74,.6)',pat:'repeating-radial-gradient(circle at 50% 130%,transparent 0 9px,rgba(226,194,106,.07) 9px 10px)'},
  'lp-i-receipt':{n:'Receipt',bg:'#fbfaf6',ink:'#2a2a2a',bd:'#cfccc2',acc:'#b3122a',g:'★',bs:'dashed',ff:'"IBM Plex Mono","Courier New",monospace',pat:'repeating-linear-gradient(180deg,transparent 0 22px,rgba(0,0,0,.04) 22px 23px)'},
  'lp-i-cheque':{n:'Bank Draft',bg:'#eef4ec',ink:'#1b2a21',bd:'#8fb39b',acc:'#2f5d46',g:'¤',bw:'2px',sh:'inset 0 0 0 3px #eef4ec,inset 0 0 0 4px #8fb39b',pat:'repeating-linear-gradient(45deg,transparent 0 6px,rgba(47,93,70,.07) 6px 7px),repeating-linear-gradient(-45deg,transparent 0 6px,rgba(47,93,70,.07) 6px 7px)'},
  'lp-i-log':{n:'Ship’s Log',bg:'#efe4cb',ink:'#2a2215',bd:'#8a6a3e',acc:'#1d3b5c',g:'⚓',ff:'"IM Fell English",Georgia,serif',pat:'repeating-linear-gradient(180deg,transparent 0 23px,rgba(29,59,92,.18) 23px 24px),linear-gradient(90deg,transparent 0 38px,rgba(160,40,40,.35) 38px 39px,transparent 39px)',pl:'46px'},
  'lp-i-bulb':{n:'Bulb Futures Contract',bg:'#f6efdc',ink:'#2a1f14',bd:'#a3122a',acc:'#a3122a',g:'❀',bw:'2px',ff:'"IM Fell English",Georgia,serif',sh:'inset 0 0 0 3px #f6efdc,inset 0 0 0 4px rgba(163,18,42,.45)',pat:'repeating-linear-gradient(180deg,transparent 0 23px,rgba(42,31,20,.12) 23px 24px),linear-gradient(180deg,rgba(163,18,42,.12) 0 6px,transparent 6px)'},
  'lp-i-senate':{n:'Senate Vellum',bg:'#f6f0e2',ink:'#2b1d2e',bd:'#6b2a5c',acc:'#6b2a5c',g:'SPQ',bw:'2px',ff:'Cinzel,Georgia,serif',sh:'inset 0 0 0 3px #f6f0e2,inset 0 0 0 4px #c9a54a',pat:'linear-gradient(90deg,#6b2a5c 0 6px,transparent 6px)',pl:'20px'},
  'lp-i-telegram':{n:'Telegram Form',bg:'#efe2b6',ink:'#231e10',bd:'#a8925a',acc:'#8c2a1c',g:'✆',ff:'"Courier Prime","Courier New",Courier,monospace',pat:'linear-gradient(#8c2a1c,#8c2a1c),repeating-linear-gradient(180deg,transparent 0 22px,rgba(255,255,255,.5) 22px 40px)',ps:'100% 6px,100% 100%',pr:'no-repeat,repeat'},
  /* Embassy Stationery's three */
  'lp-i-cable':{n:'Diplomatic Cable',bg:'#e9edf1',ink:'#1b2430',bd:'#8a97a8',acc:'#a4161a',g:'CONFIDENTIAL',ff:'"IBM Plex Mono","Courier New",monospace',pat:'linear-gradient(#a4161a,#a4161a),'+LP_LINES('rgba(27,36,48,.07)'),ps:'100% 4px,100% 100%',pr:'no-repeat,repeat'},
  'lp-i-treaty':{n:'Treaty Parchment',bg:'#f3e7c9',ink:'#2b1f10',bd:'#b9975a',acc:'#8a1c1c',g:'§',bw:'2px',ff:'"IM Fell English",Georgia,serif',sh:'inset 0 0 18px rgba(120,80,30,.2)',pat:'linear-gradient(90deg,transparent 0 9px,#8a1c1c 9px 13px,transparent 13px)',pl:'26px'},
  'lp-i-consular':{n:'Consular Folio',bg:'#e7f0ea',ink:'#16302a',bd:'#7fa894',acc:'#1f5f4e',g:'❖',bw:'2px',sh:'inset 0 0 0 3px #e7f0ea,inset 0 0 0 4px #7fa894',pat:'repeating-radial-gradient(circle at 0 0,transparent 0 7px,rgba(31,95,78,.09) 7px 8px),repeating-radial-gradient(circle at 100% 100%,transparent 0 7px,rgba(31,95,78,.09) 7px 8px)'},
  /* the Bestiary Pack's: vellum, a green and gold rule down the margin and faint scales over the page */
  'lp-i-bestiary':{n:'Illuminated Bestiary',bg:'#f4ecd6',ink:'#2a2116',bd:'#a1782a',acc:'#7d1d1d',g:'❦',bw:'2px',ff:'"IM Fell English",Georgia,serif',sh:'inset 0 0 16px rgba(120,90,30,.18)',pat:'linear-gradient(90deg,transparent 0 8px,#2f5d3a 8px 11px,transparent 11px 13px,#a1782a 13px 14px,transparent 14px),'+'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 20 10\'%3E%3Cpath d=\'M0 0a5 5 0 0 0 10 0a5 5 0 0 0 10 0M-5 5a5 5 0 0 0 10 0a5 5 0 0 0 10 0a5 5 0 0 0 10 0\' fill=\'none\' stroke=\'%232f5d3a\' stroke-opacity=\'.12\' stroke-width=\'.8\'/%3E%3C/svg%3E")',ps:'100% 100%,24px 12px',pr:'no-repeat,repeat',pl:'26px'},
  'lp-a-isles':{n:'Sea Chart',bg:'#e9f2f7',ink:'#16324a',bd:'#9bbad0',acc:'#1f5f8b',g:'✵',pat:LP_GRID}
};
/* the 27 classifications, in CATS order: [paper's name, bg, ink, border, accent, ornament, extras] */
[['Black Edict','#151515','#f2e9e4','#8b0000','#e5383b','◆'],
 ['Steelworks Bulletin','#d9dde1','#1f2329','#7d8691','#a4161a','⚙',{pat:LP_STRIPES('rgba(30,35,41,.05)')}],
 ['Ballot Paper','#f4f4f0','#222222','#9a9a9a','#5a5a5a','☐',{pat:LP_LINES('rgba(0,0,0,.08)')}],
 ['Brown Envelope','#c8a26b','#2b1a07','#8f6a35','#5b3a12','✉',{pat:LP_DOTS('rgba(60,40,10,.12)'),ps:'7px 7px'}],
 ['Official Gazette','#f6f1e3','#172033','#23365c','#23365c','⚖',{bw:'2px'}],
 ['Sunday Best','#f8f5fb','#2c2338','#c7b8dc','#6a4c93','✿'],
 ['Memo from Compliance','#e8edf2','#1b2733','#8fa3b8','#2f5d8a','▣',{pat:LP_GRID}],
 ['Loyalty Card','#fde8f1','#3b0a24','#e0569b','#c2185b','★',{pat:'linear-gradient(#e0569b,#e0569b)',ps:'100% 6px',pr:'no-repeat'}],
 ['Permit Form','#f1ead6','#2a2416','#b59f63','#8c6d1f','▲',{pat:LP_STRIPES('rgba(140,109,31,.08)')}],
 ['Notes from Mother','#fdeef0','#3a2226','#e6a5b0','#c45b74','♥',{pat:LP_DOTS('rgba(196,91,116,.18)'),ps:'12px 12px'}],
 ['Union Card','#fbe9e4','#3a1410','#c0392b','#c0392b','❂',{bw:'2px'}],
 ['Public Library','#e6f2f0','#12322e','#7fb3aa','#1f7a6e','❧',{pat:LP_LINES('rgba(31,122,110,.14)')}],
 ['Study Desk','#e9dfcf','#2a1f14','#8a6e4b','#6b4f2c','♜',{pat:'repeating-linear-gradient(45deg,rgba(80,50,20,.08) 0 2px,transparent 2px 5px),repeating-linear-gradient(-45deg,rgba(80,50,20,.06) 0 2px,transparent 2px 5px)'}],
 ['Beige Memo','#ece6da','#2e2b26','#c9bfae','#8a8170','•'],
 ['Club Room','#1f3b2c','#f1e9d2','#b8963e','#d9b45a','♛'],
 ['Coupon','#fff4b8','#2d2700','#e0b100','#b28a00','✂',{bw:'2px',bs:'dashed'}],
 ['Gold Card','#111111','#f5e7b2','#d4af37','#d4af37','◈'],
 ['Private Bank','#fffaf0','#2b2210','#c9a33d','#a07d1c','❖',{sh:'inset 0 0 0 3px #fffaf0,inset 0 0 0 4px #c9a33d'}],
 ['Lecture Notes','#fdfdf8','#1d2a4a','#c8cfe0','#c0392b','✎',{pat:LP_LINES('rgba(60,80,160,.18)')+',linear-gradient(90deg,transparent 0 22px,rgba(200,40,40,.35) 22px 23px,transparent 23px)',pl:'32px'}],
 ['Broadsheet','#efede6','#1a1a1a','#a9a59a','#1a1a1a','¶',{ff:'Georgia,"Times New Roman",serif'}],
 ['Commune Garden','#eef6e6','#1f3318','#9cc488','#3d7a2a','❀',{pat:LP_DOTS('rgba(61,122,42,.16)'),ps:'14px 14px'}],
 ['Gracious Decree','#3a1d4f','#f3e9fb','#c9a33d','#e8c96a','♔'],
 ['Birch Paper','#f7f6f2','#26282b','#d9d6cc','#4a6fa5','❄',{pat:LP_LINES('rgba(40,40,40,.05)')}],
 ['Festival Flyer','#fffdf7','#2a2233','#e8d8f0','#9b5de5','☮',{pat:'linear-gradient(90deg,#e4572e,#f3a712,#a8c686,#669bbc,#9b5de5)',ps:'100% 6px',pr:'no-repeat'}],
 ['Velvet Card','#5a0f1c','#fbe9ec','#d4a24c','#f0c46a','♦',{pat:'radial-gradient(circle at 30% 20%,rgba(255,255,255,.12),transparent 60%)'}],
 ['Ticker Tape','#eef7ee','#12301a','#6fae7c','#1f8a3b','▲',{pat:LP_LINES('rgba(31,138,59,.14)'),ff:'"Courier New",Courier,monospace'}],
 ['Scrap Paper','#d9c7a0','#241a0b','#8c7448','#7a2e1c','Ⓐ',{pat:LP_DOTS('rgba(60,40,10,.12)'),ps:'7px 7px',bs:'dashed'}]
].forEach(([n,bg,ink,bd,acc,g,x],i)=>{LP_X['lp-k'+i]={n,bg,ink,bd,acc,g,cat:CATS[i],...(x||{})};});
const LP_CAT=Object.fromEntries(Object.entries(LP_X).filter(([,v])=>v.cat).map(([id,v])=>[v.cat,id]));
for(const [id,v] of Object.entries(LP_X))if(!(UNLOCKS[id]&&SHOP_IDS[UNLOCKS[id].src]))UNLOCKS[id]={k:'paper',n:v.n,src:v.cat?'gov':'ach'};
/* one stylesheet: each paper's variables, then the rules they share */
{const css=Object.entries(LP_X).map(([id,v])=>`.${id}{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc}${v.pat?`;--lp-pat:${v.pat}`:''}${v.ps?`;--lp-ps:${v.ps}`:''}${v.pr?`;--lp-pr:${v.pr}`:''}${v.bw?`;--lp-bw:${v.bw}`:''}${v.bs?`;--lp-bs:${v.bs}`:''}${v.sh?`;--lp-sh:${v.sh}`:''}${v.pl?`;--lp-pl:${v.pl}`:''}${v.ff?`;--lp-ff:${v.ff}`:''}}`).join('\n');
  const el=document.createElement('style');el.id='lp-papers';el.textContent=css;document.head.appendChild(el);}
function lpClass(id){return id?(LP_X[id]?id+' lpx':id):'';}
function lpGlyph(id){const v=id&&LP_X[id];return v&&v.g?` data-g="${esc(v.g)}"`:'';}
/* every classification the nation has had: the ones kept for good (n.gcs), now, in its history, and the changes its
   log noted. The history keeps a snapshot every three hours for about eleven days and the log its last 60 entries, so
   a classification older than both used to drop out again, and its paper with it; n.gcs keeps each one once seen */
function govCatsHeld(n){
  const s=new Set();if(!n)return s;
  for(const c of Array.isArray(n.gcs)?n.gcs:[])s.add(c);
  try{if(n.s)s.add(classify(n.s));}catch(e){}
  for(const h of Array.isArray(n.hist)?n.hist:[]){try{s.add(classify(sOfH(h)));}catch(e){}}
  for(const l of Array.isArray(n.log)?n.log:[])if(l&&l.k==='cat'){if(l.a)s.add(l.a);if(l.b)s.add(l.b);}
  for(const c of [...s])if(!LP_CAT[c])s.delete(c);
  return s;
}
/* in CATS order, only the Bureau's names, each once */
function gcsNorm(a){const s=new Set(Array.isArray(a)?a.filter(c=>typeof c==='string'):[]);return CATS.filter(c=>s.has(c));}
/* with the record before this save too (the same founding's): commit trims the history before its hooks run, so the
   snapshot this save drops is only there */
COMMIT_HOOKS.push((n,old)=>{if(n.npc)return [];const was=old&&!old.npc&&old.founded===n.founded?[...govCatsHeld(old)]:[];
  const all=gcsNorm([...govCatsHeld(n),...was]);if(all.length>gcsNorm(n.gcs).length)n.gcs=all;return [];});
NORM_HOOKS.push((n,d)=>{const a=gcsNorm(d&&d.gcs);if(a.length)n.gcs=a;});
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc?[...govCatsHeld(n)].map(c=>LP_CAT[c]):[],
  how:id=>{const v=LP_X[id];return v&&v.cat?`Be classed as “${v.cat}” by the Bureau.`:null;}});
UNLOCK_SOURCES.push({earned:n=>n&&n.ach?Object.keys(LP_ACH).filter(id=>n.ach[LP_ACH[id]]):[],
  how:id=>{const a=LP_ACH[id]&&ACH_BY_ID[LP_ACH[id]];return a?`Earn the achievement “${a.n}”: ${a.d}`:null;}});
uxUnlockInfo=(f=>function(id){if(UNLOCKS[id]&&UNLOCKS[id].src==='gov')return {label:'See your classification',view:'nation',target:'.vh'};
  const a=LP_ACH[id]&&ACH_BY_ID[LP_ACH[id]];if(a)return {label:'View achievement',view:'achievements',target:'#'+CSS.escape('ach-'+a.id),setup:()=>{S.achFor=null;S.achCat=a.c;S.achF='all';}};
  return f.apply(this,arguments);})(uxUnlockInfo);
/* six more patterns for the nation card: milestones of an early game, and an animated one at 1,000 prestige */
const PT2=[['p-charter','Charter rules',n=>tutChOf(n).includes('c'),'Finish your charter on the Nation page.'],
  ['p-lamplight','Lamplight',n=>{const w=wsOf(n);return !!w&&w.c.length>0;},'Start the first Willow Street letter.'],
  ['p-hello','Hello bubbles',n=>tutLcOf(n).includes('rmb')||(n===S.nation&&tutRmbMine()),'Say hi on your region’s community board.'],
  ['p-meridian','Meridians',n=>n===S.nation&&areaOf(myId())>1e6,'Hold more than 1,000,000 km² of land.'],
  ['p-crowd','Multitude',n=>Math.max(+n.pop||0,+n.peak||0)>=10,'Reach a population of 10 million.'],
  ['p-aurora','Aurora (animated)',n=>achPoints(n)>=1000,'Reach 1,000 prestige (achievement points).']];
for(const [id,nm] of PT2)UNLOCKS[id]={k:'pattern',n:nm,src:'pt2'};
UNLOCK_SOURCES.push({earned:n=>{if(!n||n.npc)return [];return PT2.filter(p=>{try{return !!p[2](n);}catch(e){return false;}}).map(p=>p[0]);},
  how:id=>{const p=PT2.find(p=>p[0]===id);return p?p[3]:null;}});
function pt2Body(p,seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||7);let o='';
  if(p==='p-charter'){for(let y=14;y<320;y+=16)o+=`<path d="M40,${y}H1000" stroke-opacity=".55"/>`;o+='<path d="M60,0V320M66,0V320" stroke-opacity=".7"/>';
    for(const [x,y,R] of [[860,160,62],[690,70,28],[740,250,22]]){o+=`<circle cx="${x}" cy="${y}" r="${R}"/><circle cx="${x}" cy="${y}" r="${q(R*.78)}" stroke-dasharray="2 3"/>`;
      let d='';for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?R*.25:R*.55;d+=(i?'L':'M')+q(x+rr*Math.cos(a))+','+q(y+rr*Math.sin(a));}o+=`<path d="${d}Z"/>`;}}
  else if(p==='p-lamplight'){for(let x=60;x<1000;x+=130){const h=170+r()*60,b=300;o+=`<path d="M${x},${b}V${b-h}M${x-10},${b}H${x+10}M${x-9},${b-h}H${x+9}L${x+6},${b-h-16}H${x-6}Z"/>`;
      for(let k=1;k<5;k++)o+=`<circle cx="${x}" cy="${b-h-8}" r="${14*k}" stroke-opacity="${q(.9/k)}"${k>1?' stroke-dasharray="3 4"':''}/>`;}
    o+='<path d="M0,300H1000" stroke-opacity=".6"/>';}
  else if(p==='p-hello'){for(let y=10;y<320;y+=64)for(let x=(y/64%2)*60;x<1000;x+=120){if(r()<.25)continue;const w=46+r()*40,h=26+r()*14,X=x+r()*30,Y=y+r()*16;
      o+=`<path d="M${q(X+6)},${q(Y)}H${q(X+w-6)}Q${q(X+w)},${q(Y)} ${q(X+w)},${q(Y+6)}V${q(Y+h-6)}Q${q(X+w)},${q(Y+h)} ${q(X+w-6)},${q(Y+h)}H${q(X+18)}L${q(X+8)},${q(Y+h+10)}L${q(X+10)},${q(Y+h)}H${q(X+6)}Q${q(X)},${q(Y+h)} ${q(X)},${q(Y+h-6)}V${q(Y+6)}Q${q(X)},${q(Y)} ${q(X+6)},${q(Y)}Z"/>`;
      for(let k=0;k<3;k++)o+=`<circle cx="${q(X+w/2-10+k*10)}" cy="${q(Y+h/2)}" r="1.6" fill="currentColor"/>`;}}
  else if(p==='p-meridian'){for(let x=0;x<=1000;x+=50)o+=`<path d="M${x},0V320" stroke-opacity=".25"/>`;for(let y=0;y<=320;y+=40)o+=`<path d="M0,${y}H1000" stroke-opacity=".25"/>`;
    const cx=820,cy=160,R=140;o+=`<circle cx="${cx}" cy="${cy}" r="${R}" stroke-width="1.4"/>`;
    for(let k=1;k<6;k++){const rx=R*Math.cos(k*Math.PI/12*2);o+=`<ellipse cx="${cx}" cy="${cy}" rx="${q(Math.abs(rx))}" ry="${R}"/>`;}o+=`<path d="M${cx},${cy-R}V${cy+R}"/>`;
    for(let k=-2;k<=2;k++){const y=cy+k*R/3,w=Math.sqrt(R*R-(k*R/3)**2);o+=`<ellipse cx="${cx}" cy="${q(y)}" rx="${q(w)}" ry="${q(w*.12)}"/>`;}}
  else if(p==='p-crowd'){for(let y=6;y<320;y+=12)for(let x=6+((y-6)/12%2)*6;x<1000;x+=12){const s=Math.pow(x/1000,1.4)*4.6*(.75+r()*.5);if(s>.5)o+=`<circle cx="${q(x)}" cy="${y}" r="${q(s)}" fill="currentColor" stroke="none"/>`;}}
  else if(p==='p-aurora'){for(let b=0;b<3;b++){o+=`<g class="czp-au czp-au${b}">`;for(let j=0;j<9;j++){const pts=[];for(let x=-240;x<=1240;x+=20)pts.push(q(x)+','+q(60+b*90+j*4+22*Math.sin(x/110+b*1.3+j*.12)+8*Math.sin(x/41+b)));o+=`<path d="M${pts.join('L')}" stroke-opacity="${q(.9-j*.08)}"/>`;}o+='</g>';}
    for(let i=0;i<40;i++)o+=`<circle class="czp-tw" style="animation-delay:${q(-r()*4)}s" cx="${q(r()*1000)}" cy="${q(r()*320)}" r="${q(.8+r()*1.2)}" fill="currentColor" stroke="none"/>`;}
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(!PT2.some(x=>x[0]===p))return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${pt2Body(p,seed)}</g></svg>`;
})(czPatSVG);
const LS_SAMPLE='We write to propose a lasting friendship between our nations, and a modest exchange of cheese.';
czArt=(f=>function(id,n){const u=czU(id);if(!u||!['paper','seal','sign','postmark'].includes(u.k))return f.apply(this,arguments);
  if(u.k==='postmark')return `<span class="lm-sw">${dmStampN(n,id,Date.now())}</span>`;
  if(u.k==='paper')return `<span class="lp-sw ${lpClass(id)}"><i></i><i></i><i></i></span>`;
  if(u.k==='seal')return dmWaxN(n,id);
  return `<span class="lg-sw">${dmSignN(n,id)}</span>`;})(czArt);
function czStationery(n){
  const c=cz(n),mine=czMine(),has=id=>UNLOCKS[id].src==='free'||mine.has(id),fr=CZ.fresh;
  const U=k=>{const ids=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k===k);return ids.filter(has).concat(ids.filter(id=>!has(id)));};
  const t=(k,id,label)=>czTile(k,id,c[k],!id||has(id),fr.has(id),()=>id?czArt(id,n):'<span class="dm-wax none"></span>',label);
  return czPart('l',()=>`<section class="cz-sec" id="cz-sec-l"><h2 class="fs-l"><span class="fs-n">IV</span>Stationery</h2><p class="hint fs-hint">How your letters look to the nations you write to: the paper, a wax seal and your signature.</p>
    <h3 class="sub-h">Paper</h3><div class="cz-grid cz-g-lp">${U('paper').filter(id=>UNLOCKS[id].src!=='gov').map(id=>t('lp',id,UNLOCKS[id].n)).join('')}</div>
    <h3 class="sub-h">Papers of your government</h3><p class="hint fs-hint">One for each classification of the Bureau. Your nation earns a paper the first time it is classed that way, and keeps it whatever it becomes later. ${(()=>{const k=govCatsHeld(n).size;return `${esc(n.name)} has been ${k===1?'one classification':k+' of the 27'} so far.`;})()}</p>
    <div class="cz-grid cz-g-lp cz-g-lpg">${U('paper').filter(id=>UNLOCKS[id].src==='gov').map(id=>t('lp',id,UNLOCKS[id].n)).join('')}</div>
    <h3 class="sub-h">Wax seal</h3><div class="cz-grid cz-g-ls">${t('ls','','No seal')}${U('seal').map(id=>t('ls',id,UNLOCKS[id].n)).join('')}</div>
    <h3 class="sub-h">Signature</h3><div class="cz-grid cz-g-lg">${t('lg','','Unsigned')}${U('sign').map(id=>t('lg',id,UNLOCKS[id].n)).join('')}</div>
    ${U('postmark').length?`<h3 class="sub-h">Postage stamp</h3><div class="cz-grid cz-g-lm">${t('lm','','No stamp')}${U('postmark').map(id=>t('lm',id,UNLOCKS[id].n)).join('')}</div>`:''}
    <p class="hint">Write a letter in <button type="button" class="linkish small" data-act="go" data-v="messages">Messages</button>. Other players see your stationery on the letters you send them.</p></section>`);
}
{const base=VIEWS_EXT.customise;VIEWS_EXT.customise=now=>{const h=base(now);if(!S.nation||typeof h!=='string'||h.includes('id="cz-sec-l"'))return h;
  /* the Shop's papers, seals, signatures and stamps among the rest, to try on until held (as Finery shows its pieces) */
  let sec='';shopEnum(true);try{sec=czStationery(S.nation);}finally{shopEnum();}
  const i=h.indexOf('<section class="cz-sec" id="cz-sec-z"'),j=h.indexOf('<section class="cz-sec" id="cz-sec-c"'),at=i>=0?i:j;
  return at>=0?h.slice(0,at)+sec+h.slice(at):h+sec;};}
czLiveBody=(f=>function(n){
  const t=CZ.hov||SHOP.tryOn,u=t&&czU(t.id),auto=u&&CZ_CTX_K[u.k],ctx=auto||CZ.ctx;if(ctx!=='letter')return f.apply(this,arguments);
  const c=cz(n),lp=c.lp&&c.lp!=='lp-plain'?c.lp:'';
  return `<div class="cz-lv-letter"><div class="bub mine ${lpClass(lp)}${c.lm?' has-pm':''}"${lpGlyph(lp)}>${dmStampN(n,c.lm,Date.now())}<p>${esc(LS_SAMPLE)}</p>${dmSignN(n,c.lg)}${dmWaxN(n,c.ls)}<span class="bub-t">just now</span></div></div>`+(auto&&auto!==CZ.ctx?`<p class="cz-lv-why">${esc(CZ_KW[u.k])}: shown where it is seen</p>`:'');
})(czLiveBody);
