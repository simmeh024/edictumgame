/* ───────── Customise without the long lists (31 December 2026; docs/customise.md) ─────────
   A section of Customise drew every piece of every kind it has, held or not: 22 screens of Banner on a laptop for a nation
   that holds 143 of 1,461. Now a section shows one row per kind with what is on now, and Change opens the picker: a window
   with a preview, what the nation holds, the four locked pieces closest to being earned, and the Shop's in one row at the
   end. The rest is in the Collection, a section of its own: every kind with how much of it is held, one kind at a time.
   The sections are still written as they were (czTile, a grid under its heading): while the open one is drawn, czTile only
   notes what it was asked for (CZ.kit), and czShort turns each grid of notes into a row. So a tile another part adds to a
   grid joins the picker, and nothing is drawn that is not shown.
   CZ.kg: the kinds of the open section by their grid's own class (cz-g-bd: bd). CZ.pk: the one whose picker is open. CZ.pkAt:
   a piece a link jumped to, which the picker then always shows. CZ.pkQ: its search. CZ.pkF: the tile that has the focus.
   CZ.still: it opened under a resting mouse, which points at nothing until it moves (czHover). */
Object.assign(CZ,{kit:null,kg:new Map(),pk:'',pkAt:'',pkQ:'',pkF:'',still:null,ck:'',cf:'all',cp:0,toCk:false});
CZ_SECS.push(['k','Collection','collection everything locked held progress unlock earn all']);CZ_TABS.push(['col','Everything',['k']]);
CZ_SLUG.k='collection';CZ_SEC_SUB.k='Everything there is to earn';
/* where a kind is seen: the preview its picker shows. A kind without one is shown as itself, large */
const CZ_GCTX={t:'card',bg:'card',bd:'card',f:'card',p:'card',m:'card',cd:'card',pn:'map',te:'map',tb:'map',s:'decree',lp:'letter',lpg:'letter',ls:'letter',lg:'letter',lm:'letter'};

/* ── every cosmetic by kind ── */
/* the section a kind is chosen in; '' for the few chosen outside Customise */
const czHomeOf=k=>CZ_SEC_OF[k]||UNLOCK_CZ_SEC[k]||(UNLOCK_PP_TAB[k]?'p':k==='shield'?'a':k==='portrait'?'r':'');
const CZB={n:null,v:-1,t:0,m:null};
/* kind → its pieces, those the Shop sells now among them, as the count at the top has it */
function czByKind(){
  const now=Date.now();if(CZB.m&&CZB.n===S.nation&&CZB.v===czVer&&now-CZB.t<20000)return CZB.m;
  const m=new Map();shopEnum(true);try{for(const id of Object.keys(UNLOCKS)){const k=UNLOCKS[id].k;if(!m.has(k))m.set(k,[]);m.get(k).push(id);}}finally{shopEnum();}
  Object.assign(CZB,{n:S.nation,v:czVer,t:now,m});return m;
}
/* the pieces a section stands for, for the count beside its name. The leader's portrait has a handful only: it keeps its line */
function czSecIds(k){if(k==='r')return [];const out=[];for(const [kind,ids] of czByKind())if(k==='k'||czHomeOf(kind)===k)for(const id of ids)out.push(id);return out;}

/* ── the open section, a row per kind ── */
const czTileOf=czTile;
czTile=(f=>function(k,id,cur,ok,isNew,inner,label,cls){
  if(CZ.bare||!CZ.kit)return f.apply(this,arguments);
  const i=CZ.kit.push({k,id:id||'',cur,ok:!!ok,isNew:!!isNew,inner,label:label||'',cls:cls||''})-1;return `<i data-n="${i}"></i>`;
})(czTile);
/* the look as it is saved, without what is being tried on or pointed at */
function czSaved(n){const a=CZ.hov,b=SHOP.tryOn;CZ.hov=SHOP.tryOn=null;try{return cz(n);}finally{CZ.hov=a;SHOP.tryOn=b;}}
const czKPic=t=>typeof t.inner==='function'?t.inner():t.inner||'';
const czKNm=t=>t.label||(t.id&&UNLOCKS[t.id]?cap1(UNLOCKS[t.id].n):'None');
function czShort(h,n,kit){
  const r=czSecSpan(h,CZ.sec);CZ.kg=new Map();if(!r)return h;
  let b=h.slice(r[0],r[1]);const now=czSaved(n);
  b=b.replace(/(?:<h3 class="sub-h"[^>]*>((?:(?!<\/h3>)[\s\S])*)<\/h3>\s*)?(?:<p class="hint[^"]*"[^>]*>((?:(?!<\/p>)[\s\S])*)<\/p>\s*)?<div class="cz-grid (cz-g-[^"]*)"[^>]*>((?:\s*<i data-n="\d+"><\/i>)+)\s*<\/div>/g,(m,title,hint,cls,marks)=>{
    const tiles=[...marks.matchAll(/data-n="(\d+)"/g)].map(x=>kit[+x[1]]),g=cls.match(/cz-g-[\w-]+/g).pop().slice(5);
    if(CZ.kg.has(g))return m;CZ.kg.set(g,{g,k:tiles[0].k,title:title||CZ_KW[CZ_KIND[tiles[0].k]]||'',hint:hint||'',cls,tiles});return `\u0001${g}\u0001`;});
  /* a link to one piece opens its picker; a picker of another section shuts */
  if(CZ.pkAt&&!CZ.pk){const G=[...CZ.kg.values()].find(G=>G.tiles.some(t=>t.id===CZ.pkAt));if(G)CZ.pk=G.g;}
  if(!CZ.kg.has(CZ.pk))CZ.pk='';
  b=b.replace(/(?:\u0001[\w-]+\u0001\s*)+/g,m=>`<div class="cz-krs">${[...m.matchAll(/\u0001([\w-]+)\u0001/g)].map(x=>czKr(CZ.kg.get(x[1]),now)).join('')}</div>`)
    .replace(/<i data-n="(\d+)"><\/i>/g,(m,i)=>{const t=kit[+i];return t?czTileOf(t.k,t.id,t.cur,t.ok,t.isNew,t.inner,t.label,t.cls):'';});
  if(CZ.pk)b=b.replace(/<\/section>\s*$/,()=>czPk(CZ.kg.get(CZ.pk),n,now)+'</section>');
  return h.slice(0,r[0])+b+h.slice(r[1]);
}
function czKr(G,now){
  const cur=now[G.k]||'',on=G.tiles.find(t=>t.id===cur),ids=G.tiles.filter(t=>t.id),own=ids.filter(t=>t.ok).length;
  return `<button type="button" class="cz-kr" id="cz-kr-${G.g}" data-act="cz-pk" data-v="${G.g}" aria-haspopup="dialog"><span class="cz-kr-v cz-v-${G.g}${on?'':' off'}" aria-hidden="true">${czKPic(on||G.tiles[0])}</span>
    <span class="cz-kr-t"><span class="cz-kr-k">${G.title}${ids.some(t=>t.isNew)?' <span class="cz-new">New</span>':''}</span><span class="cz-kr-n">${on?esc(czKNm(on)):'None of these is on'}</span><span class="cz-kr-s">${own} of ${ids.length} held</span></span><span class="cz-kr-d">Change</span></button>`;
}
VIEWS_EXT.customise=(f=>function(){
  const n=S.nation;if(!n)return f.apply(this,arguments);
  const kit=CZ.kit=[];let h;try{h=f.apply(this,arguments);}finally{CZ.kit=null;}
  if(typeof h!=='string'||!h.includes('id="cz-dock"'))return h;
  h=czShort(h,n,kit);if(CZ.sec!=='k')CZ.ck='';
  return h+`<section class="cz-sec cz-col" id="cz-sec-k"><h2 class="fs-l"><span class="fs-n">I</span>Collection</h2><p class="hint fs-hint">Everything your nation can wear, held or not, and how to earn it. None of it adds power.</p>${CZ.sec==='k'?czColBody(n):''}</section>`;
})(VIEWS_EXT.customise);
extView=(f=>function(v){const h=f.apply(this,arguments);return v==='customise'&&typeof h==='string'&&h.includes('id="cz-lay"')?h.replace(/<\/div><\/div>\s*$/,'<p class="hint cz-disp-moved">Theme, accent colour, text size and motion are in <button type="button" class="linkish" data-act="cz-show-disp">Settings, under Display</button>.</p></div></div>'):h;})(extView);

/* ── the picker ── */
function czPkTile(t,now,P){
  const on=t.id===(now[t.k]||''),tr=!!(SHOP.tryOn&&t.id&&SHOP.tryOn.id===t.id),nm=esc(czKNm(t)),p=P&&P.get(t.id);
  return `<button type="button" id="cz-${t.ok?'':'try-'}${t.k}-${t.id||'none'}" class="cz-tile${t.ok?on?' on':'':' locked'+(tr?' on':'')+(shopIs(t.id)?' cz-try':'')}${t.cls?' '+t.cls:''}" data-act="${t.ok?'cz-pick':'cz-try'}" data-k="${t.k}" data-id="${esc(t.id)}"${t.id?` data-czid="${esc(t.id)}"`:''} aria-pressed="${t.ok?on:tr}"><span class="cz-tv" aria-hidden="true">${czKPic(t)}</span><span class="cz-tn">${t.ok?'':CZ_LOCK+'<span class="cz-sr">Locked: </span>'}<span${t.label?'':' class="cz-sr"'}>${nm}</span>${p&&p.f>0?`<span class="cz-pc">${Math.floor(p.f*100)}%</span>`:''}${t.isNew?'<span class="cz-new">New</span>':''}${t.ok&&on?CZ_TICK:''}</span></button>`;
}
/* what a kind's picker lists; now: the look as saved */
function czPkList(G,n,now){
  const P=czProgMap(n),pf=t=>{const p=P.get(t.id);return p?p.f:0;},q=CZ.pkQ.trim().toLowerCase(),T=G.tiles,own=T.filter(t=>t.ok),lk=T.filter(t=>!t.ok&&!shopIs(t.id)).sort((a,b)=>pf(b)-pf(a)),sh=T.filter(t=>!t.ok&&shopIs(t.id));
  const grid=L=>`<div class="cz-grid ${G.cls}">${L.map(t=>czPkTile(t,now,P)).join('')}</div>`;
  if(q){const L=[...own,...lk,...sh].filter(t=>(czKNm(t)+' '+(t.ok?'':unlockHow(t.id))).toLowerCase().includes(q));
    return L.length?`<h4 class="cz-pk-g">${L.length} found</h4>${grid(L.slice(0,40))}${L.length>40?`<p class="hint">${L.length-40} more: add a word to narrow the search.</p>`:''}`:'<p class="hint">Nothing here matches. Try another word.</p>';}
  const near=lk.slice(0,4),at=lk.find(t=>t.id===CZ.pkAt);if(at&&!near.includes(at))near.unshift(at);
  return `<h4 class="cz-pk-g">Yours</h4>${grid(own)}${near.length?`<h4 class="cz-pk-g">${near.some(t=>pf(t)>0)?'Closest to unlocking':'To unlock'}</h4>${grid(near)}`:''}
    ${sh.length?`<h4 class="cz-pk-g">In the Shop</h4><div class="cz-pk-row ${G.cls}">${sh.map(t=>czPkTile(t,now)).join('')}</div>`:''}
    ${lk.length>near.length?`<p><button type="button" class="btn ghost small" data-act="cz-col" data-v="${CZ_KIND[G.k]}">${lk.length-near.length} more in the Collection</button></p>`:''}`;
}
function czPk(G,n,now){
  const ids=G.tiles.filter(t=>t.id),own=ids.filter(t=>t.ok).length,Ks=[...CZ.kg.values()];
  return `<div class="cz-pk" id="cz-pk"><div class="cz-pk-w" role="dialog" aria-modal="true" aria-labelledby="cz-pk-h">
    <div class="cz-pk-hd"><h3 id="cz-pk-h">${G.title}</h3><span class="hint">${own} of ${ids.length} held</span><button type="button" class="cst-b cz-pk-x" data-act="cz-pk-x" aria-label="Close">✕</button></div>
    ${Ks.length>1?`<div class="cz-pk-ks" role="group" aria-label="Kinds">${Ks.map(K=>`<button type="button" class="cz-pk-c${K===G?' on':''}" id="cz-pk-k-${K.g}" data-act="cz-pk" data-v="${K.g}" aria-pressed="${K===G}">${K.title}</button>`).join('')}</div>`:''}
    <div class="cz-lv-body" id="cz-pk-lv" aria-hidden="true" inert>${czPkLive(n)}</div><p class="cz-pk-say" id="cz-pk-say" aria-live="polite">${czPkSay(n)}</p>
    <div class="cz-pk-b" id="cz-pk-b">${G.hint?`<p class="hint">${G.hint}</p>`:''}${ids.length>16?`<input type="search" class="input" id="cz-pk-q" value="${esc(CZ.pkQ)}" placeholder="Search this kind" aria-label="Search this kind" autocomplete="off">`:''}<div id="cz-pk-l">${czPkList(G,n,now)}</div></div></div></div>`;
}
/* the kind where it is seen, wearing what is pointed at, tried on or saved */
function czPkLive(n){
  const G=CZ.kg.get(CZ.pk);if(!G)return '';const ctx=CZ_GCTX[G.g];
  if(ctx){const was=CZ.ctx;CZ.ctx=ctx;try{return czLiveBody(n);}finally{CZ.ctx=was;}}
  const t=CZ.hov||SHOP.tryOn,id=t&&t.k===G.k?t.id:czSaved(n)[G.k]||'',T=G.tiles.find(x=>x.id===id)||G.tiles[0];return `<span class="cz-pk-big cz-v-${G.g}">${czKPic(T)}</span>`;
}
/* the line under the preview: what is pointed at, has the focus or is tried on, and how it is earned */
function czPkSay(n){
  const G=CZ.kg.get(CZ.pk);if(!G)return '';const t=SHOP.tryOn,id=CZ.hov?CZ.hov.id:CZ.pkF||(t?t.id:''),cur=czSaved(n)[G.k]||'',T=id&&G.tiles.find(x=>x.id===id);
  if(!T){const on=G.tiles.find(x=>x.id===cur);return on?`<b>${esc(czKNm(on))}</b> <span>is on now.</span>`:'';}
  const nm=`<b>${esc(czKNm(T))}</b>`;if(T.ok)return `${nm} <span>${T.id===cur?'is on now.':'is yours: choose it to put it on.'}</span>`;
  return t&&t.id===T.id?`<span>Trying on</span> ${nm}<span>, which only you see.</span> <span>${esc(unlockHow(T.id))}</span> <button type="button" class="linkish small" data-act="ux-unlock" data-id="${esc(T.id)}">${esc(uxUnlockInfo(T.id).label)}</button> <button type="button" class="linkish small" data-act="cz-try-off">Take it off</button>`
    :`${nm} <span>${esc(unlockHow(T.id))}</span> <span>Choose it to try it on.</span>`;
}
function czPkSaid(){const el=document.getElementById('cz-pk-say');if(!el||!S.nation)return;const h=czPkSay(S.nation);if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;}}
/* opened from a row, or another kind from inside it: nothing stays tried on from the last one */
function czPkOpen(g){
  if(SHOP.tryOn){SHOP.tryOn=null;czVer++;}Object.assign(CZ,{pk:g,pkAt:'',pkQ:'',pkF:'',hov:null,still:true});render();
  const w=document.getElementById('cz-pk'),b=w&&(w.querySelector('.cz-pk-b .cz-tile.on')||w.querySelector('.cz-pk-x'));if(b)b.focus({preventScroll:true});const l=document.getElementById('cz-pk-b');if(l)l.scrollTop=0;
}
function czPkClose(){const g=CZ.pk;if(SHOP.tryOn){SHOP.tryOn=null;czVer++;}Object.assign(CZ,{pk:'',pkAt:'',pkQ:'',pkF:'',hov:null,still:null});render();const b=document.getElementById('cz-kr-'+g);if(b)b.focus({preventScroll:true});}
/* the page behind stands still while a picker is open; one left open does not wait on the way back */
navAfter=(f=>function(){const r=f.apply(this,arguments);if(S.view!=='customise')CZ.pk=CZ.pkAt='';document.documentElement.classList.toggle('cz-pk-on',!!document.getElementById('cz-pk'));return r;})(navAfter);
czSetSec=(f=>function(k){CZ.pk=CZ.pkAt='';if(!CZ.toCk)CZ.ck='';CZ.toCk=false;return f.apply(this,arguments);})(czSetSec);

/* ── links to a piece ── */
/* a jump to a piece ([data-czid]) or to a kind's tiles (.cz-g-te) opens the picker they are in */
uxOpen=(f=>function(view,setup,target){
  if(view==='customise'){const t=String(target||''),m=/\[data-czid="([^"]+)"\]/.exec(t),g=/\.cz-g-([\w-]+)/.exec(t);Object.assign(CZ,{pk:g?g[1]:'',pkAt:m?m[1]:'',pkQ:'',pkF:'',hov:null,still:g||m?true:null});}
  return f.apply(this,arguments);})(uxOpen);
uxJump=(f=>function(target){
  const el=typeof target==='string'?document.querySelector(target):target;if(!el||!el.closest||!el.closest('.cz-pk'))return f.apply(this,arguments);
  UXP.pulse=null;f.call(this,'#cz-sec-'+CZ.sec);el.scrollIntoView({block:'center',inline:'center'});const b=el.matches('button')?el:el.querySelector('button');if(b)b.focus({preventScroll:true});
  if(el.dataset.czid){el.classList.add('cz-pulse');setTimeout(()=>el.classList.remove('cz-pulse'),2600);}return true;})(uxJump);

/* ── the Collection ── */
const CZ_KNS={title:'Epithets',badge:'Badges',plate:'Chat nameplates',emblem:'Flag emblems',fpat:'Flag patterns',charge:'Charges',tinct:'Tinctures',shield:'Shields',border:'Card borders',frame:'Flag frames',pattern:'Banner patterns',motto:'Motto frames',card:'Card designs',
  pin:'Capital markers',territory:'Finishes for your land',boundary:'Borders on the map',mapcol:'Map colours',poster:'Poster looks',dome:'Moon landmarks',stamp:'Decree stamps',paper:'Letter papers',seal:'Wax seals',sign:'Signatures',postmark:'Postage stamps',
  cunote:'Banknote engravings',custrip:'Security strips',cupor:'Banknote portraits',cuface:'Coin faces',cumetal:'Coin metals',cushape:'Coin shapes',portrait:'Portrait pieces',inscription:'Passport inscriptions',
  ppcol:'Passport colours',pptex:'Passport materials',ppfoil:'Passport foils',pporn:'Passport ornaments',ppemb:'Passport emblems',ppicon:'Passport devices',ppfont:'Passport typefaces',ppmix:'Passport colours of your own',pptint:'Page tints',pppat:'Security prints',ppwm:'Watermarks',ppuv:'Marks under the UV lamp',
  ppshape:'Entry stamp shapes',ppbord:'Entry stamp borders',ppink:'Entry stamp inks',accent:'Accent colours',ppback:'Par Pari card backs',ppwin:'Par Pari victory effects',office:'Office rooms',anthem:'Anthem styles'};
const CZ_CPG=18;
/*@lazy-view*/
function czColBody(n){
  const B=czByKind(),order=CZ_SECS.map(s=>s[0]),kinds=[...B.keys()].filter(k=>CZ_KNS[k]).sort((a,b)=>order.indexOf(czHomeOf(a))-order.indexOf(czHomeOf(b))),own=k=>B.get(k).filter(id=>!czLocked(id)).length;
  if(CZ.ck&&B.has(CZ.ck)&&CZ_KNS[CZ.ck])return czColKind(n,CZ.ck,B.get(CZ.ck),own(CZ.ck));
  const card=k=>{const N=B.get(k).length,h=own(k);return `<button type="button" class="cz-ck${h===N?' full':''}" id="cz-ck-${k}" data-act="cz-ck" data-v="${k}"><span class="cz-ck-n">${CZ_KNS[k]}${B.get(k).some(id=>CZ.fresh.has(id))?' <span class="cz-new">New</span>':''}</span><span class="cz-ck-c">${h} of ${N}</span><span class="bar" aria-hidden="true"><i style="width:${(h/N*100).toFixed(1)}%"></i></span></button>`;};
  return [...CZ_TABS.filter(t=>t[0]!=='col').map(([,l,ks])=>[l,kinds.filter(k=>ks.includes(czHomeOf(k)))]),['Elsewhere',kinds.filter(k=>!czHomeOf(k))]].filter(g=>g[1].length).map(([l,K])=>`<h3 class="sub-h">${esc(l)}</h3><div class="cz-cks">${K.map(card).join('')}</div>`).join('');
}
/* one kind: what is new, what is held, then the locked ones, the closest first; the Shop's are named, not listed */
function czColKind(n,k,ids,own){
  const P=czProgMap(n),pf=id=>{const p=P.get(id);return p?p.f:0;},lk=id=>czLocked(id),nw=id=>CZ.fresh.has(id),shop=ids.filter(id=>lk(id)&&shopIs(id)),all=ids.filter(id=>!shop.includes(id));
  const L=all.filter(id=>CZ.cf==='own'?!lk(id):CZ.cf==='locked'?lk(id):CZ.cf==='new'?nw(id):true).sort((a,b)=>nw(b)-nw(a)||lk(a)-lk(b)||pf(b)-pf(a)),pages=Math.max(1,Math.ceil(L.length/CZ_CPG)),p=CZ.cp=Math.min(Math.max(0,CZ.cp),pages-1);
  const item=id=>{const u=UNLOCKS[id],l=lk(id),on=!l&&czIsOn(id,n),q=l&&P.get(id),use=!l&&!!czTryK(id)&&u.k!=='charge';
    return `<li class="cz-ci${l?' lk':''}"><span class="cz-nw-v" aria-hidden="true">${czArt(id,n)||pruFig(id,n)||''}</span><span class="cz-ci-t"><b>${l?CZ_LOCK:''}${esc(cap1(u.n))}${nw(id)?' <span class="cz-new">New</span>':''}</b>${q?`<span class="bar" role="img" aria-label="${Math.floor(q.f*100)}% of the way"><i style="width:${(q.f*100).toFixed(0)}%"></i></span>`:''}<span class="hint">${l?esc(unlockHow(id)):on?'In use':'Yours'}</span>
      <span class="cz-ci-b">${use&&!on?`<button type="button" class="linkish small" ${czEquip(id)}>Use it</button>`:''}${l?`<button type="button" class="linkish small" data-act="ux-unlock" data-id="${esc(id)}">${esc(uxUnlockInfo(id).label)}</button>`:''}${czHomeOf(u.k)||u.k==='accent'?`<button type="button" class="linkish small" data-act="cz-show" data-id="${esc(id)}">${l&&czTryK(id)&&u.k!=='charge'?'Try it on':'Show where'}</button>`:''}</span></span></li>`;};
  return `<div class="cz-ck-hd"><button type="button" class="btn ghost small" id="cz-ck-b" data-act="cz-ck" data-v="">All kinds</button><h3>${CZ_KNS[k]}</h3><span class="hint">${own} of ${ids.length} held</span>
      <div class="seg cz-fil" role="group" aria-label="Show">${[['all','All'],['own','Held'],['locked','Locked'],['new','New']].map(([v,l])=>`<button type="button" class="seg-b${CZ.cf===v?' on':''}" id="cz-cf-${v}" data-act="cz-cf" data-v="${v}" aria-pressed="${CZ.cf===v}">${l}</button>`).join('')}</div></div>
    ${L.length?`<ul class="cz-cl">${L.slice(p*CZ_CPG,(p+1)*CZ_CPG).map(item).join('')}</ul>`:'<p class="hint">Nothing here.</p>'}
    ${pages>1?`<nav class="cz-pg" aria-label="Pages"><button type="button" class="btn ghost small" id="cz-cp-a" data-act="cz-cp" data-v="${p-1}"${p?'':' disabled'}>Previous</button><span class="hint">Page ${p+1} of ${pages}</span><button type="button" class="btn ghost small" id="cz-cp-b" data-act="cz-cp" data-v="${p+1}"${p<pages-1?'':' disabled'}>Next</button></nav>`:''}
    ${shop.length?`<p class="hint">${shop.length} more ${shop.length===1?'comes':'come'} with a pack or the Chancery Club. <button type="button" class="linkish small" data-act="go" data-v="shop">Visit the Shop</button></p>`:''}`;
}

/* ── the controls ── */
document.addEventListener('click',e=>{
  if(e.target&&e.target.id==='cz-pk'){czPkClose();return;}
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act,v=el.dataset.v||'',at=id=>{const b=document.getElementById(id);if(b)b.focus({preventScroll:true});};
  if(a==='cz-pk')czPkOpen(v);
  else if(a==='cz-pk-x')czPkClose();
  else if(a==='cz-col'){if(SHOP.tryOn){SHOP.tryOn=null;czVer++;}Object.assign(CZ,{toCk:true,ck:v,cf:'all',cp:0});czSetSec('k');at(v?'cz-ck-b':'cz-go-k');}
  else if(a==='cz-ck'){const was=CZ.ck;Object.assign(CZ,{ck:v,cf:'all',cp:0});render();czSecTop();at(v?'cz-ck-b':'cz-ck-'+was);}
  else if(a==='cz-cf'){CZ.cf=v;CZ.cp=0;render();}
  else if(a==='cz-cp'){CZ.cp=+v||0;render();czSecTop();at(document.getElementById(el.id)&&!document.getElementById(el.id).disabled?el.id:'cz-ck-b');}
});
document.addEventListener('input',e=>{if(!e.target||e.target.id!=='cz-pk-q')return;CZ.pkQ=e.target.value.slice(0,40);const G=CZ.kg.get(CZ.pk),l=document.getElementById('cz-pk-l');if(G&&l&&S.nation)l.innerHTML=czPkList(G,S.nation,czSaved(S.nation));});
document.addEventListener('focusin',e=>{if(!CZ.pk||!e.target.closest)return;const el=e.target.closest('.cz-pk .cz-tile');if(!el)return;CZ.pkF=el.dataset.czid||'';czPkSaid();});
document.addEventListener('keydown',e=>{
  const w=CZ.pk&&document.getElementById('cz-pk');if(!w)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const q=e.target;if(q&&q.id==='cz-pk-q'&&q.value){q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));}else czPkClose();}
  else if(e.key==='Tab')navTrap(e,w);
},true);
UX_SETTINGS.push({v:'focus:cz-collection',l:'Collection: every cosmetic, and how to earn it',g:'Customise',words:'collection cosmetics locked unlock progress held earn all everything',view:'customise',target:'#cz-sec-k'});
