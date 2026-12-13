/* ───────── The menu dressed (13 December 2026) ─────────
   The owner's picks from the menu ideas of 13 December (css/2026-12-13-nav-dress.css draws them):
   1  the open page is a file tab: on wide screens its row reaches the side bar's edge and runs into the page;
   3  each group's icons carry a tint of their own (Your nation wine, Land moss, Abroad blue, News ochre, Collection plum,
      Other slate, Options grey; a group the player made takes the next tint along); the open page keeps the accent;
   4  the open page's icon is filled (its closed shapes, nic-f, take a soft fill of its colour);
   9  one badge a row: a page with two or more figures (edicts waiting and desk tasks, land credits and an expedition
      back) shows them as one pill, the first filled, the rest hollow; a dot beside a figure says nothing more and goes;
   10 so the More sheet's tile, where every badge sat in the same corner, shows the pill, not a blank dot;
   11 the badges are rubber stamps (an inner ring; straight since the owner asked, the same day), and a figure that goes up lands with a thunk, once
      (npThunk, after each drawing of the menu; none in the first seconds, while the counts arrive; none with less motion).
   Every .badge stays in the DOM as it was, inside the pill, so the tests and everything that reads them are unchanged. */
const NPT={tint:null,tagged:new Set(),seen:new Map(),t0:0};
const NPT_KEYS=new Set(['nation','land','abroad','news','coll','other','opts']);
/* 4: mark an icon's closed shapes (rect, circle, ellipse, polygon, a path that closes with Z) that have no fill of their
   own, so the open page can fill them; an open line is left alone, as filling it would draw a blob */
/* two open outlines fill well all the same (the flag's cloth, the vase): their place among the icon's paths */
const NPT_OPEN={nation:1,museum:0};
function npTag(svg,open){
  let p=-1;
  return svg.replace(/<(rect|circle|ellipse|polygon|path)\b([^>]*?)(\/?)>/g,(m,el,at,sl)=>{
    if(el==='path')p++;
    if(/\bfill=|\bclass=/.test(at))return m;
    if(el==='path'&&p!==open){const d=(at.match(/\bd="([^"]*)"/)||[])[1]||'';if(!/[zZ]/.test(d))return m;}
    return `<${el} class="nic-f"${at}${sl}>`;});
}
function npTagAll(){
  for(const k of Object.keys(NAV_ICONS)){const s=NAV_ICONS[k];if(typeof s!=='string'||NPT.tagged.has(s))continue;const t=npTag(s,NPT_OPEN[k]);NAV_ICONS[k]=t;NPT.tagged.add(t);}
}
/* 3: page → its group's tint, from the groups as the player has them */
function npTintMap(){
  const m=Object.create(null);let i=0;
  for(const g of navGroups()){const c=NPT_KEYS.has(g.k)?'nvt-'+g.k:'nvt-c'+(i%6);i++;for(const [v] of g.items)m[v]=c;}
  return m;
}
navHTML=(f=>function(){npTagAll();try{NPT.tint=npTintMap();}catch(e){NPT.tint=null;}return f.apply(this,arguments);})(navHTML);
navTabs=(f=>function(){npTagAll();return f.apply(this,arguments);})(navTabs);
const npDot=h=>/class="[^"]*\bbadge\b[^"]*\bdot\b/.test(h);
/* 9: the page's badges as one: [{h: the pill, t: the first's words}, {h: '', t: the next's words}, …], so the words for
   screen readers stay as they were, one after another */
function npOne(list){
  if(!list||list.length<2)return list;
  const shown=list.filter(x=>!npDot(x.h));if(!shown.length)return list;
  const out=shown.length>1?[{h:`<span class="badge-set" aria-hidden="true">${shown.map(x=>x.h).join('')}</span>`,t:shown[0].t},...shown.slice(1).map(x=>({h:'',t:x.t}))]:[shown[0]];
  for(const x of list)if(npDot(x.h))out.push({h:'',t:x.t});
  return out;
}
navBtn=(f=>function(v,l,b,cur,cls,idp){
  const t=NPT.tint&&NPT.tint[v];if(t)cls+=' '+t;
  if(b&&b[v]&&b[v].length>1)b={...b,[v]:npOne(b[v])};
  return f.call(this,v,l,b,cur,cls,idp);
})(navBtn);
/* 11: a figure that goes up lands with a thunk. Each menu (side bar, tab bar, More sheet, the list at a phone page's
   foot) keeps its own count per page and kind of badge; a page seen for the first time only sets its count */
const npNum=t=>{t=String(t||'').trim();if(t==='!')return 1;const n=parseInt(t.replace(/[^0-9]/g,''),10);return Number.isFinite(n)?n:0;};
function npThunk(){
  if(!S.nation)return;
  const now=Date.now();if(!NPT.t0)NPT.t0=now;const ready=now-NPT.t0>5000;
  for(const btn of document.querySelectorAll('.side nav.nav [data-v],.side-index nav.nav [data-v],.tabbar .tab[data-v],#more-sheet .more-b[data-v]')){
    const where=btn.closest('.tabbar')?'t':btn.closest('#more-sheet')?'m':btn.closest('.side-index')?'i':'s',key=where+btn.dataset.v;
    const now2={},per={};
    for(const x of btn.querySelectorAll('.badge:not(.dot)')){const k=[...x.classList].filter(c=>c!=='badge'&&c!=='bdg-thunk').join('.')||'n';per[k]=(per[k]||0)+1;now2[k+per[k]]=npNum(x.textContent);}
    const old=NPT.seen.get(key);NPT.seen.set(key,now2);
    if(!ready||!old)continue;
    if(Object.keys(now2).some(k=>now2[k]>(old[k]||0))){
      const el=btn.querySelector('.badge-set')||btn.querySelector('.badge:not(.dot)');if(!el)continue;
      el.classList.add('bdg-thunk');el.addEventListener('animationend',()=>el.classList.remove('bdg-thunk'),{once:true});
    }
  }
}
navAfter=(f=>function(){const r=f.apply(this,arguments);try{npThunk();}catch(e){}return r;})(navAfter);
