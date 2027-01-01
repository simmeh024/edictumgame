/* ───────── motion: page transitions, entrances and the decision moment ─────────
   A real navigation (a click, Back or Forward, the founding form) that changes the page cross-fades
   the main column with the View Transitions API, and the flag flies between the sidebar and the Nation
   banner. The new page's cards rise in a short stagger. Renders from the tick and in-page updates never
   animate: render() compares a page key, and only a render that changes it right after user input counts.
   After a decision the result plays once: paper, stamp, chips, count-ups. Any click or key finishes it.
   Reduced motion (the system setting or Customisation's) turns all of it off.
   The DOM swap inside a view transition happens one frame later, so only actions whose handlers do
   nothing after render() but scroll to the top use it; a script's synthetic click renders at once, and so
   does a browser driven by automation (navigator.webdriver), so that scripted checks read the new page
   straight after a click. A test can set window.__fxForce to see the transitions anyway (2: always).
   Where the compositor cannot keep up (two transitions under about 35 frames a second, as with software
   rendering), later navigations use the plain fade and stagger instead, which cost far less. */
const FX={slow:0,slowN:0,morph:null,key:null,intent:null,vt:null,cur:null,id:0,busy:0,res:null,seq:null,cnt:[],raf:0,reclick:null,n:{vt:0,enter:0,res:0}};
const FX_VT_ACTS=new Set(['go','open','close-issue','answer','visit','st-open','spy-go','trade-go','nt-go','submit:found-form']);
const FX_CARDS='.fig,.st-card,.cen-row,.issue-list>li,.mem,.ach-card,.ach-mini,.col-case,.mu-room,.min,.gev,.pod,.bld,.res-row,.lc,.help-sec,.dip-sec,.opt,.fr,.overview,.factbook,.legis li,.report,.city,.cz-sec,.mu-fig,.leader';
const FX_EASE='cubic-bezier(.2,.7,.2,1)';
function fxAuto(){try{return !!navigator.webdriver&&!window.__fxForce;}catch(e){return false;}}
function fxReduced(){try{return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){return false;}}
function fxKey(){
  if(!S.nation)return 'found';const v=S.view;
  return v+'|'+(v==='issues'?(S.result?'r'+S.result.t:S.openIssue?'o'+S.openIssue:''):v==='visit'?S.visit:v==='stats'?(S.statsFor||''):v==='museum'?(S.museumFor||''):v==='achievements'?(S.achFor||''):'');
}
function fxHeroFlag(){const f=document.querySelector('.main [data-vt="hero-flag"]');if(f)return f;const g=document.querySelector('.main .hero-in>:first-child');return g&&g.classList.contains('cz-ban')?g.firstElementChild:g;}
function fxInView(el){if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;}
function fxAnim(el,kf,o){try{const a=el.animate(kf,Object.assign({easing:FX_EASE,fill:'backwards'},o));return a;}catch(e){return null;}}
/* user input marks the next render as a navigation; the mark lasts until the event has been handled */
function fxMark(it){FX.intent=it;setTimeout(()=>{if(FX.intent===it)FX.intent=null;},0);}
document.addEventListener('click',e=>{
  if(FX.reclick&&e.target===document.documentElement){
    /* the press landed while a transition covered the page: hand the click to what is under the pointer */
    const p=FX.reclick;FX.reclick=null;if(performance.now()-p.t<1500){
      const el=document.elementFromPoint(e.clientX,e.clientY);
      if(el&&el!==document.documentElement&&el!==document.body){e.stopImmediatePropagation();const f=el.closest('button,input,select,textarea,a,summary,[tabindex]');if(f)try{f.focus({preventScroll:true});}catch(err){}el.click();return;}}
  }
  const el=e.target&&e.target.closest?e.target.closest('[data-act]'):null;
  fxMark({act:el?el.dataset.act:'',trusted:e.isTrusted});
},true);
document.addEventListener('submit',e=>{fxMark({act:'submit:'+((e.target&&e.target.id)||''),trusted:e.isTrusted});},true);
document.addEventListener('input',e=>{if(e.target&&e.target.tagName==='SELECT')fxMark({act:'select',trusted:e.isTrusted});},true);
window.addEventListener('popstate',()=>fxMark({act:'pop',pop:1,trusted:true}));
/* nothing waits on an animation: a press skips a running transition, and finishes the result sequence */
function fxInterrupt(e){
  if(FX.cur){try{FX.cur.skipTransition();}catch(err){}if(e&&e.type==='pointerdown')FX.reclick={t:performance.now()};}
  if(FX.seq&&e&&(e.type==='pointerdown'||e.type==='keydown'))fxFinish();
}
document.addEventListener('pointerdown',fxInterrupt,true);
document.addEventListener('keydown',fxInterrupt,true);
window.addEventListener('wheel',fxInterrupt,{capture:true,passive:true});
window.addEventListener('touchstart',fxInterrupt,{capture:true,passive:true});

/* render() asks first: a navigation render may become a view transition, and every render is followed
   by the small effects (bell panel, tab underline, entrances, the decision moment) */
function fxRender(){
  if(FX.busy)return false;
  const k=fxKey(),it=FX.intent,nav=FX.key!==null&&k!==FX.key&&!!it;
  if(FX.vt){FX.vt=null;try{FX.cur.skipTransition();}catch(e){}fxDo(true);return true;}
  if(nav&&fxVtOk(it)&&fxStartVT(k))return true;
  fxDo(nav);return true;
}
function fxVtOk(it){return typeof document.startViewTransition==='function'&&!fxReduced()&&!fxAuto()&&!(FX.slow&&window.__fxForce!==2)&&document.visibilityState==='visible'&&!!(it.pop||(it.trusted&&FX_VT_ACTS.has(it.act)));}
function fxDo(nav,vt){
  const pre=fxPre();
  FX.busy=1;try{render();}finally{FX.busy=0;}
  FX.key=fxKey();
  try{fxPost(nav,pre,vt);}catch(e){}
}
function fxStartVT(k){
  const R=document.documentElement,from=FX.key||'',fromN=from.startsWith('nation|'),toN=k.startsWith('nation|');
  /* the flag pair: one element named fx-flag in each state; the sidebar's own flag holds still as fx-sflag */
  let old=null;
  if(fromN!==toN&&S.nation){old=fromN?fxHeroFlag():document.querySelector('.side-flag');if(!fxInView(old))old=null;}
  const named=[],nm=(el,n)=>{el.style.viewTransitionName=n;named.push(el);};
  if(old){nm(old,'fx-flag');const sf=fromN&&document.querySelector('.side-flag');if(sf)nm(sf,'fx-sflag');}
  const id=++FX.id,y0=window.scrollY,wrap=document.querySelector('.main .wrap');
  R.classList.add('fx-vt');R.classList.toggle('fx-vt-res',k.startsWith('issues|r'));
  let tr=null;
  try{tr=document.startViewTransition(()=>{if(FX.vt!==tr)return;FX.vt=null;fxDo(true,{flag:!!old,toN,named});});}
  catch(e){tr=null;}
  if(!tr){for(const el of named)el.style.viewTransitionName='';R.classList.remove('fx-vt','fx-vt-res');return false;}
  FX.vt=FX.cur=tr;FX.n.vt++;
  /* go() scrolls to the top (and Back may restore a scroll) before the old page is captured, which happens
     after this frame's animation callbacks: hold the old column where it was seen */
  requestAnimationFrame(()=>{if(FX.vt===tr&&wrap&&wrap.isConnected){const dy=window.scrollY-y0;if(dy)wrap.style.translate='0 '+dy+'px';}});
  const end=()=>{for(const el of named)el.style.viewTransitionName='';if(FX.id===id){R.classList.remove('fx-vt','fx-vt-res');FX.cur=null;}};
  for(const p of [tr.ready,tr.updateCallbackDone])if(p&&p.catch)p.catch(()=>{});
  if(tr.finished)tr.finished.then(end,end);else end();
  /* frame pace while it runs: a slow compositor turns view transitions off for the session */
  if(tr.ready&&tr.finished)tr.ready.then(()=>{const f=[];let last=0,on=1;const s=t=>{if(!on)return;if(last)f.push(t-last);last=t;requestAnimationFrame(s);};requestAnimationFrame(s);
    tr.finished.then(()=>{on=0;if(f.length>=4){f.sort((a,b)=>a-b);if(f[f.length>>1]>28&&++FX.slowN>=2)FX.slow=1;}},()=>{on=0;});},()=>{});
  return true;
}
function fxPre(){
  const p=document.querySelector('.notif-pop'),t=document.querySelector('.stabs>.stab.on');let tab=null;
  if(t&&!fxReduced()){const b=t.parentElement,r=t.getBoundingClientRect();tab={cls:b.className,n:b.children.length,i:[...b.children].indexOf(t),l:r.left,w:r.width};}
  return {pop:p,tab};
}
function fxPost(nav,pre,vt){
  const red=fxReduced();FX.morph=null;
  if(vt){
    if(vt.flag){const sf=document.querySelector('.side-flag'),f=vt.toN?fxHeroFlag():sf;
      if(fxInView(f)){f.style.viewTransitionName='fx-flag';vt.named.push(f);FX.morph=vt.toN?f:null;if(vt.toN&&sf){sf.style.viewTransitionName='fx-sflag';vt.named.push(sf);}}}
  }
  if(!red){
    const pop=document.querySelector('.notif-pop');
    if(pop&&!pre.pop)fxAnim(pop,[{opacity:0,translate:'0 -6px',scale:'.985',offset:0}],{duration:190});
    else if(!pop&&pre.pop)fxPopOut(pre.pop);
    if(pre.tab)fxTab(pre.tab);
  }
  if(S.nation&&S.view==='issues'&&S.result){if(FX.res!==S.result.t){FX.res=S.result.t;if(nav&&!red)fxResult(!!vt);else if(nav)sfxQuiet(S.result);}return;}
  if(!nav||red)return;
  /* the column drifts up inside the cross-fade (the banner holds still while the flag flies into it);
     without a view transition it fades in briefly instead */
  const w=document.querySelector('.main .wrap');
  if(w&&!(vt&&FX.morph))fxAnim(w,[vt?{translate:'0 8px',offset:0}:{opacity:0,translate:'0 6px',offset:0}],{duration:vt?340:180});
  if(vt)fxEnter();else queueMicrotask(fxEnter);/* after the handler's scroll to the top */
  FX.morph=null;
}
function fxPopOut(el){
  if(el.isConnected)return;
  el.setAttribute('aria-hidden','true');el.inert=true;el.style.pointerEvents='none';document.body.appendChild(el);
  const a=fxAnim(el,[{opacity:0,translate:'0 -4px'}],{duration:140,easing:'ease-in',fill:'forwards'});
  if(!a){el.remove();return;}a.onfinish=a.oncancel=()=>el.remove();
}
/* the underline glides from the tab that was chosen to the new one */
function fxTab(p){
  const t=document.querySelector('.stabs>.stab.on');if(!t)return;const b=t.parentElement;
  if(b.className!==p.cls||b.children.length!==p.n||[...b.children].indexOf(t)===p.i)return;
  const r=t.getBoundingClientRect();if(!r.width)return;
  t.classList.add('fx-tab');
  const a=fxAnim(t,[{transform:`translateX(${(p.l-r.left).toFixed(1)}px) scaleX(${(p.w/r.width).toFixed(3)})`},{transform:'none'}],{duration:300,easing:'cubic-bezier(.3,.8,.2,1)',fill:'none',pseudoElement:'::after'});
  if(!a){t.classList.remove('fx-tab');return;}a.onfinish=a.oncancel=()=>t.classList.remove('fx-tab');
}
/* entrance: top-level blocks of the column, and the cards inside them, rise in turn; only what is on screen */
function fxEnter(){
  const w=document.querySelector('.main .wrap');if(!w||fxReduced())return;
  const H=innerHeight,items=[],vis=el=>{const r=el.getBoundingClientRect();return r.height>0&&r.top<H&&r.bottom>0;};
  for(const b of w.children){
    const r=b.getBoundingClientRect();if(r.top>=H)break;if(!r.height||r.bottom<=0)continue;
    let cs=b.matches(FX_CARDS)?[]:[...b.querySelectorAll(FX_CARDS)].filter(vis);
    cs=cs.filter(c=>!cs.some(o=>o!==c&&o.contains(c))).slice(0,18);
    /* the banner only fades, and holds still while the flag flies into it */
    if(FX.morph&&b.contains(FX.morph))continue;
    const hero=b.classList.contains('hero')||b.querySelector('.hero');
    if(!cs.length)items.push([b,!hero]);else{items.push([b,false]);for(const c of cs)items.push([c,true]);}
  }
  if(!items.length)return;FX.n.enter++;
  const step=items.length>8?Math.max(22,Math.round(280/(items.length-1))):40;
  items.forEach(([el,rise],i)=>{const a=fxAnim(el,[rise?{opacity:0,translate:'0 12px',offset:0}:{opacity:0,offset:0}],{duration:rise?320:260,delay:Math.min(i*step,280)});if(a)a.id='fx-rise';});
  const v=S.view;
  if((v==='nation'||v==='stats')&&!fxAuto()){const els=[...w.querySelectorAll(v==='nation'?'.factbook [data-live="pop"]':'.fig-v')].filter(vis).slice(0,8);els.forEach((el,i)=>fxCount(el,60+i*40,700));}
}

/* ── the decision moment ── */
function fxResult(viaVT){
  const p=document.querySelector('.paper.result');if(!p)return;
  FX.n.res++;const A=[],t0=performance.now();let end=0;
  const an=(el,kf,o)=>{if(!el)return null;const a=fxAnim(el,kf,o);if(a){a.id='fx-res';A.push(a);end=Math.max(end,(o.delay||0)+o.duration);}return a;};
  /* the decree slides up as the question fades; the stamp drops, overshoots and settles (impact at hit) */
  const d0=viaVT?60:0,s0=d0+170,sd=420,hit=s0+Math.round(sd*.62);
  an(p,[{opacity:0,translate:'0 28px',scale:'.985',offset:0}],{duration:400,delay:d0,easing:'cubic-bezier(.16,.8,.22,1)'});
  const st=p.querySelector('.stamp');
  if(st){
    an(st,[{opacity:0,scale:'2.1',rotate:'-9deg',easing:'cubic-bezier(.55,0,.9,.45)'},{opacity:1,scale:'.93',rotate:'1deg',offset:.62,easing:'cubic-bezier(.2,.8,.3,1)'},{scale:'1.03',rotate:'-.4deg',offset:.82},{scale:'1',rotate:'0deg'}],{duration:sd,delay:s0,easing:'linear'});
    /* ink spreads from the impact: a soft blot and a ring in the stamp's own colour */
    for(const k of ['fx-blot','fx-ring']){const s=document.createElement('span');s.className=k;s.setAttribute('aria-hidden','true');st.appendChild(s);
      const a=an(s,k==='fx-ring'?[{opacity:.55,scale:'.94'},{opacity:0,scale:'1.45'}]:[{opacity:0,scale:'.5'},{opacity:.24,scale:'1',offset:.22},{opacity:0,scale:'1.3'}],{duration:k==='fx-ring'?480:600,delay:hit-10,easing:'cubic-bezier(.1,.6,.3,1)',fill:'none'});
      if(a)a.onfinish=a.oncancel=()=>s.remove();else s.remove();}
    an(p,[{translate:'0 0'},{translate:'0 2px',offset:.35},{translate:'0 0'}],{duration:170,delay:hit-15,fill:'none',easing:'ease-out'});
  }
  sfx('stamp',hit);
  /* a gamble rolls between the stamp and the outcome: the number counts up to the roll, then the verdict */
  let gx=0;const gb=p.querySelector('.gm-box');
  if(gb){gx=gmbReveal(gb,hit,an);const fx=p.querySelector('.result-fx');if(fx)an(fx,[{opacity:0,translate:'0 6px',offset:0}],{duration:280,delay:hit+gx-60});}
  /* then what changed: notes and policy chips pop in, census and budget rows count to their new values */
  let d=hit+20+gx;
  for(const el of p.querySelectorAll('.reclass,.polchg')){an(el,[{opacity:0,translate:'0 6px',offset:0}],{duration:260,delay:d});d+=30;}
  [...p.querySelectorAll('.polchg>span')].forEach((el,i)=>an(el,[{opacity:0,scale:'.82',offset:0,easing:'cubic-bezier(.3,1.6,.5,1)'}],{duration:320,delay:hit+20+gx+Math.min(i,6)*50}));
  const rows=[...p.querySelectorAll('.deltas>li')],r0=hit+40+gx,step=rows.length>1?Math.min(30,200/(rows.length-1)):0;
  rows.forEach((li,i)=>{const dl=Math.round(r0+i*step);
    an(li,[{opacity:0,translate:'0 6px',offset:0}],{duration:240,delay:dl});
    const bar=li.querySelector('.d-bar'),fill=bar&&bar.firstElementChild;
    if(fill)an(fill,[{transform:`scaleX(${+bar.dataset.a||0})`},{transform:`scaleX(${+bar.dataset.b||0})`}],{duration:460,delay:dl+40,easing:'cubic-bezier(.3,.7,.2,1)'});
    for(const c of li.querySelectorAll('[data-count-to]'))fxCount(c,dl+40,440);
    end=Math.max(end,dl+480);});
  FX.seq={anims:A,paper:p,t0,end:t0+end};fxLoop();
}
function fxFinish(){
  const q=FX.seq;FX.seq=null;
  if(q)for(const a of q.anims)try{a.finish();}catch(e){}
  for(const c of FX.cnt)if(c.el.isConnected&&c.el.textContent===c.last)c.el.textContent=c.fin;
  FX.cnt=[];
}

/* ── numbers: count up from data-count-from (or zero) to data-count-to; the final text is always the
   text the page was rendered with ── */
function fxNum(s){const m=/^(\D{0,2}?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\D.*)?$/s.exec(s);if(!m)return null;
  return {pre:m[1],v:parseFloat(m[2].replace(/,/g,'')+(m[3]||'')),dp:m[3]?m[3].length-1:0,grp:m[2].includes(','),suf:m[4]||''};}
function fxFmt(c,v){
  if(c.f==='1')return v.toFixed(1);if(c.f==='1%')return v.toFixed(1)+'%';
  const p=c.p;return p.pre+numFmt(v,'en-US',p.dp,p.dp,p.grp)+p.suf;
}
function fxCount(el,delay,dur){
  /* in another language, or with numbers written another way, each step would be rewritten after it: no count-up then */
  if(fxReduced()||uiLang()!=='en'||FMUX.on)return;
  const fin=el.textContent,f=el.dataset.countFmt||'';let to=parseFloat(el.dataset.countTo),from=parseFloat(el.dataset.countFrom||'0'),p=null;
  if(!f){p=fxNum(fin.trim());if(!p||!(p.v>0))return;to=p.v;from=0;}
  if(!isFinite(to)||!isFinite(from))return;
  const c={el,fin,f,p,from,to,t0:performance.now()+delay,dur,last:''};
  c.last=fxFmt(c,from);el.textContent=c.last;FX.cnt.push(c);fxLoop();
}
function fxLoop(){if(!FX.raf)FX.raf=requestAnimationFrame(fxTick);}
function fxTick(now){
  FX.raf=0;const t1=performance.now();
  /* a counter stops when its element is replaced or something else (the tick) has written its text */
  FX.cnt=FX.cnt.filter(c=>{
    if(!c.el.isConnected||c.el.textContent!==c.last)return false;
    const t=(t1-c.t0)/c.dur;if(t>=1){c.el.textContent=c.fin;return false;}if(t<=0)return true;
    const e=1-Math.pow(1-t,3);c.last=fxFmt(c,c.from+(c.to-c.from)*e);c.el.textContent=c.last;return true;});
  if(FX.seq&&(t1>=FX.seq.end||!FX.seq.paper.isConnected))FX.seq=null;
  if(FX.cnt.length||FX.seq)FX.raf=requestAnimationFrame(fxTick);
}
/* a hairline under a result row: its length is the value out of 100, and it grows from the old value */
function fxBar(a,b){const f=v=>clamp(v/100,0,1).toFixed(4);return `<span class="d-bar" data-a="${f(a)}" data-b="${f(b)}" style="--b:${f(b)}" aria-hidden="true"><i></i></span>`;}

/* ───────── round 5 (d): the national fingerprint and the history replay ───────── */
/* The fingerprint draws a nation's 20 census scores as a rosette. Each score is one petal on a fixed
   spoke; its length from the hub is the score (0 at the hub, 100 at the rim), so a petal that reaches
   the faint ring scores 50. Petals keep one width (narrowed only near the hub, where neighbours would
   touch), so a petal's ink grows with its length, not with its square. The spokes sit in the Census's
   five themes, each a fixed sector of the dial; the colour repeats the theme (a validated palette, the
   game's own chart hues; see NOTES), so position carries it first and colour second. */
const FP_GROUPS=CENSUS_GROUPS.map(([g,ks])=>({g,keys:ks.filter(k=>STAT_KEYS.includes(k))})).filter(G=>G.keys.length);
const FP_LAB=['People','Freedoms','Economy','Society','The state'],FP_LAB_S=['People','Freedoms','Economy','Society','State'];
const FP_GAP=0.7,FP_ORDER=[];let FP_TOT=0;
FP_GROUPS.forEach((G,gi)=>{G.a0=FP_TOT;for(const k of G.keys){FP_ORDER.push({k,gi,pos:FP_TOT+0.5,si:STAT_KEYS.indexOf(k)});FP_TOT+=1;}G.a1=FP_TOT;FP_TOT+=FP_GAP;});
const FP_AT=Object.fromEntries(FP_ORDER.map((o,i)=>[o.k,i]));
const fpAng=p=>-Math.PI/2+(p+FP_GAP/2)/FP_TOT*Math.PI*2;
const fpRM=()=>{try{return document.documentElement.getAttribute('data-motion')==='reduce'||!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){return false;}};
const fpFmt=(k,v)=>(Math.round(v*10)/10).toFixed(1)+(k==='tax'?'%':'');
const fpTip=(i,v)=>{const o=FP_ORDER[i];return `${STATS[o.k].n}: ${fpFmt(o.k,v)}${o.k==='tax'?'':' of 100'}${STATS[o.k].g<0?', lower is better':''} (${FP_LAB[o.gi]})`;};
function fpVals(n){const s=(n&&n.s)||{};return FP_ORDER.map(o=>clamp(+s[o.k]||0,0,100));}
function fpValsH(a){return FP_ORDER.map(o=>clamp(+a[o.si]||0,0,100));}
/* geometry: the rim (R) leaves room for the theme labels on a feature-size dial */
function fpGeo(size,lab){const h=size/2,R=lab?h*0.72:size>=110?h*0.9:h*0.95,r0=Math.max(1.6,R*0.13);return {size,h,R,r0,wmax:R*0.1,lab};}
function fpGeoOf(svg){const q=(svg.dataset.fpg||'160|0').split('|');return fpGeo(+q[0],q[1]==='1');}
const fpPt=(r,a)=>(r*Math.cos(a)).toFixed(2)+' '+(r*Math.sin(a)).toFixed(2);
function fpPetal(G,i,v,dp){dp=dp||2;
  const a=fpAng(FP_ORDER[i].pos),ux=Math.cos(a),uy=Math.sin(a),L=Math.max(0.02,(G.R-G.r0)*clamp(v,0,100)/100),rm=G.r0+0.6*L,w=Math.min(G.wmax,0.5*Math.PI*2*rm/FP_TOT);
  const P=(s,b)=>{const r=G.r0+s;return (r*ux-b*uy).toFixed(dp)+' '+(r*uy+b*ux).toFixed(dp);};
  return `M${P(0,0)}C${P(0.3*L,1.25*w)} ${P(0.8*L,1.05*w)} ${P(L,0)}C${P(0.8*L,-1.05*w)} ${P(0.3*L,-1.25*w)} ${P(0,0)}Z`;
}
function fpWedge(G,i){const p=FP_ORDER[i].pos,a0=fpAng(p-0.5),a1=fpAng(p+0.5),r1=G.R+(G.lab?8:4),r0=G.r0;return `M${fpPt(r0,a0)}L${fpPt(r1,a0)}A${r1} ${r1} 0 0 1 ${fpPt(r1,a1)}L${fpPt(r0,a1)}A${r0} ${r0} 0 0 0 ${fpPt(r0,a0)}Z`;}
let fpUid=0;const fpRopeM=new Map();
function fpRope(r,a,k){const key=r.toFixed(1)+'|'+k;let d=fpRopeM.get(key);if(!d){const N=k*6,w=ph=>{let q='';for(let j=0;j<=N;j++){const t=j/N*Math.PI*2,rr=r+a*Math.sin(t*k+ph);q+=(j?'L':'M')+(rr*Math.cos(t)).toFixed(1)+' '+(rr*Math.sin(t)).toFixed(1);}return q+'Z';};d=w(0)+w(Math.PI);fpRopeM.set(key,d);}return `<path class="fp-rope" d="${d}"/>`;}
/* fingerprintSVG(n, {size, labels, vals, from, ghost, id, label, tips, cls}): an SVG string.
   size in px (40 for a list icon up to about 360 for a feature); labels names the themes round the rim
   (from 220 px); tips gives each petal a hover and focus tooltip (from 110 px); vals overrides the
   scores (in FP_ORDER); from draws earlier scores and morphs to the new ones once in the page. */
function fingerprintSVG(n,opts){
  opts=opts||{};const size=Math.max(24,Math.round(opts.size||160)),lab=!!opts.labels&&size>=220,G=fpGeo(size,lab),v=opts.vals||fpVals(n),u='fp'+(++fpUid);
  const big=size>=110,tips=opts.tips!==false&&big,show=opts.from&&!fpRM()?opts.from:v,r50=G.r0+(G.R-G.r0)/2;
  let s='';
  if(big){s+=`<circle r="${G.R.toFixed(2)}" class="fp-r100"/><path class="fp-sp" d="${FP_ORDER.map(o=>{const a=fpAng(o.pos);return `M${fpPt(G.r0,a)}L${fpPt(G.R,a)}`;}).join('')}"/>`;
    s+=FP_GROUPS.map((Gr,gi)=>{const a0=fpAng(Gr.a0+0.1),a1=fpAng(Gr.a1-0.1),r=G.R+(lab?9:3.5);return `<path class="fp-bz fp-s${gi}" d="M${fpPt(r,a0)}A${r.toFixed(2)} ${r.toFixed(2)} 0 ${a1-a0>Math.PI?1:0} 1 ${fpPt(r,a1)}"/>`;}).join('');}
  s+=`<circle r="${r50.toFixed(2)}" class="fp-r50"/>`;
  if(lab)s+=fpRope(G.R+4.2,1.7,Math.round(G.R/2.2));
  if(lab){
    const fs=Math.max(8.5,Math.min(10.5,size/34)),cw=fs*0.62+fs*0.14,rl=G.R+16;
    s+=FP_GROUPS.map((Gr,gi)=>{
      const span=(Gr.a1-Gr.a0)/FP_TOT*Math.PI*2*rl,txt=[FP_LAB[gi],FP_LAB_S[gi]].map(t=>t.toUpperCase()).find(t=>t.length*cw<=span+8);if(!txt)return '';
      const mid=fpAng((Gr.a0+Gr.a1)/2),low=Math.sin(mid)>0.15,r=low?rl+fs*0.78:rl,a0=mid-1.2,a1=mid+1.2;
      return `<path id="${u}-g${gi}" d="${low?`M${fpPt(r,a1)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${fpPt(r,a0)}`:`M${fpPt(r,a0)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${fpPt(r,a1)}`}" fill="none"/><text class="fp-lt" style="font-size:${fs.toFixed(1)}px"><textPath href="#${u}-g${gi}" startOffset="50%" text-anchor="middle">${txt}</textPath></text>`;
    }).join('');
    s+=`<text class="fp-sc" x="0" y="${(-r50+2.6).toFixed(1)}" text-anchor="middle">50</text><text class="fp-sc" x="0" y="${(-G.R+9.5).toFixed(1)}" text-anchor="middle">100</text>`;
  }
  /* a still glyph (no tooltips, no morph) draws each theme's petals as one path: fewer nodes to parse */
  const lite=!tips&&!opts.from&&!opts.id;
  s+=lite?`<g class="fp-ps">${FP_GROUPS.map((Gr,gi)=>`<path class="fp-p fp-g${gi}" d="${FP_ORDER.map((o,i)=>o.gi===gi?fpPetal(G,i,show[i],size<110?1:2):'').join('')}"/>`).join('')}</g>`
    :`<g class="fp-ps">${FP_ORDER.map((o,i)=>`<path class="fp-p fp-g${o.gi}" data-i="${i}" d="${fpPetal(G,i,show[i])}"/>`).join('')}</g>`;
  if(opts.ghost)s+=`<g class="fp-gh">${FP_ORDER.map((o,i)=>`<path d="${fpPetal(G,i,opts.ghost[i])}"/>`).join('')}</g>`;
  s+=`<circle r="${G.r0.toFixed(2)}" class="fp-hub"/>`;
  if(tips)s+=`<g class="fp-hits">${FP_ORDER.map((o,i)=>`<path class="fp-hit" data-i="${i}" d="${fpWedge(G,i)}" data-tip="${esc(fpTip(i,v[i]))}" role="img" aria-label="${esc(fpTip(i,v[i]))}"${lab?' tabindex="0"':''}/>`).join('')}</g>`;
  const name=n&&n.name?n.name:'this nation',aria=opts.label||`Fingerprint of ${name}: the 20 census scores as petals, from 0 at the centre to 100 at the rim.`;
  return `<svg class="fp${lab?' fp-big':''}${size<110?' fp-sm':''}${opts.cls?' '+opts.cls:''}" viewBox="${-G.h} ${-G.h} ${size} ${size}" width="${size}" height="${size}" ${tips?'role="group"':'role="img"'} aria-label="${esc(aria)}" data-fpg="${size}|${lab?1:0}" data-fpv="${show.map(x=>(+x).toFixed(1)).join(',')}"${opts.id?` data-fp-id="${esc(opts.id)}"`:''}${show!==v?` data-fp-to="${v.map(x=>(+x).toFixed(1)).join(',')}"`:''}>${s}</svg>`;
}
/* petals follow new scores: at once, or eased over ms (never under reduced motion) */
function fpSetVals(svg,vals){const G=fpGeoOf(svg);svg.querySelectorAll('.fp-p').forEach(p=>p.setAttribute('d',fpPetal(G,+p.dataset.i,vals[+p.dataset.i])));svg._fpv=vals.slice();}
function fpCurVals(svg){return svg._fpv||(svg.dataset.fpv||'').split(',').map(Number);}
function fpTween(svg,to,ms){
  if(svg._fpa){cancelAnimationFrame(svg._fpa);svg._fpa=0;}
  if(!ms||fpRM()){fpSetVals(svg,to);return;}
  const from=fpCurVals(svg),G=fpGeoOf(svg),ps=[...svg.querySelectorAll('.fp-p')],t0=performance.now();
  if(from.length!==to.length){fpSetVals(svg,to);return;}
  const step=now=>{if(!svg.isConnected){svg._fpa=0;return;}const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3),cur=from.map((a,i)=>a+(to[i]-a)*e);
    for(const p of ps){const i=+p.dataset.i;p.setAttribute('d',fpPetal(G,i,cur[i]));}svg._fpv=cur;svg._fpa=k<1?requestAnimationFrame(step):0;};
  svg._fpa=requestAnimationFrame(step);
}
function fpTips(svg,vals){svg.querySelectorAll('.fp-hit').forEach(h=>{const t=fpTip(+h.dataset.i,vals[+h.dataset.i]);h.dataset.tip=t;h.setAttribute('aria-label',t);});}
/* what sets a nation apart: the scores furthest from the regional average, in standard deviations */
let fpRegMemo={k:'',v:null};
function fpRegion(){
  const all=allNations(),k=npcRev+'#'+all.map(x=>x.id+':'+(x.n.updatedAt||0)).join('|');
  if(fpRegMemo.k===k)return fpRegMemo.v;
  const V=all.map(x=>fpVals(x.n)),N=V.length||1,mean=FP_ORDER.map((o,i)=>V.reduce((s,v)=>s+v[i],0)/N),sd=FP_ORDER.map((o,i)=>Math.sqrt(V.reduce((s,v)=>s+(v[i]-mean[i])**2,0)/N));
  fpRegMemo={k,v:{mean,sd,N}};return fpRegMemo.v;
}
function fpDistinct(n,max){
  const R=fpRegion(),v=fpVals(n);
  return FP_ORDER.map((o,i)=>({o,i,v:v[i],z:(v[i]-R.mean[i])/Math.max(6,R.sd[i])})).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z)).slice(0,max||2).filter(q=>Math.abs(q.z)>=0.5)
    .map(q=>({...q,w:q.z>0?(q.v>=75?'very high':'high'):(q.v<=25?'very low':'low')}));
}
function fpReading(n,max){const d=fpDistinct(n,max);return d.length?`Most distinctive: ${d.map(q=>`${q.w} ${STATS[q.o.k].n}`).join(', ')}.`:'Close to the regional average on every score.';}
function fpGap(a,b){return a.reduce((s,q,i)=>s+Math.abs(q-b[i]),0)/a.length;}
/* the theme key: a petal of each colour, and the reference ring */
function fpKeys(ring){return `<ul class="fp-keys">${FP_LAB.map((l,gi)=>`<li><i class="fp-sw fp-g${gi}" aria-hidden="true"></i>${l}</li>`).join('')}${ring?'<li><i class="fp-sw-r" aria-hidden="true"></i>Faint ring: a score of 50</li>':''}</ul>`;}
/* the legend doubles as the table view: every score, by theme */
function fpLegend(v,id){
  const col=gs=>`<div class="fp-lg-c">${gs.map(gi=>`<div class="fp-lg-g"><p class="fp-lg-h"><i class="fp-sw fp-g${gi}" aria-hidden="true"></i>${FP_LAB[gi]}</p><ul>${FP_GROUPS[gi].keys.map(k=>{const i=FP_AT[k];return `<li data-fp-k="${i}" data-fp-for="${esc(id)}"><span>${STATS[k].n}${STATS[k].g<0?'<span class="fp-lob" title="Lower is better"> (lower is better)</span>':''}</span><b>${fpFmt(k,v[i])}</b></li>`;}).join('')}</ul></div>`).join('')}</div>`;
  return `<div class="fp-lg">${col([0,1,4])}${col([2,3])}</div>`;
}
/* scores last shown for each nation this session, so a change of law morphs the petals on the next view */
const fpSeen=new Map();
function fpMorphFrom(id,v){const was=fpSeen.get(id);fpSeen.set(id,v.slice());return was&&was.some((x,i)=>Math.abs(x-v[i])>=0.05)?was:null;}
/* after a render puts a fingerprint or the replay in the page: watch #app, as a render may be deferred
   (a view transition swaps the page a frame later) */
let fpMountQ=false,fpMO=null;
function fpMountSoon(){
  if(!fpMO&&window.MutationObserver){const app=document.getElementById('app');if(app){fpMO=new MutationObserver(()=>fpMount());fpMO.observe(app,{childList:true});}}
  if(fpMountQ)return;fpMountQ=true;queueMicrotask(()=>{fpMountQ=false;fpMount();});
}
function fpMount(){
  document.querySelectorAll('svg.fp[data-fp-to]').forEach(svg=>{const to=svg.dataset.fpTo.split(',').map(Number);svg.removeAttribute('data-fp-to');fpTween(svg,to,620);});
  const rp=document.getElementById('fp-rp');if(rp&&!rp.dataset.on){rp.dataset.on='1';fpRpMount(rp);}
}

/* ── the Statistics overview: a feature-size fingerprint with its legend ── */
function fpOverview(x){
  const n=x.n,v=fpVals(n),from=fpMorphFrom('st:'+x.id,v);if(from)fpMountSoon();
  return `<section class="st-card fp-card" aria-labelledby="fp-ov-h"><div class="fp-card-h"><h3 class="st-h" id="fp-ov-h">National fingerprint</h3><button class="linkish small" data-act="fp-replay" data-id="${esc(x.id)}">Replay its history</button></div>
    <div class="fp-feat"><div class="fp-fig">${fingerprintSVG(n,{size:340,labels:true,id:'st:'+x.id,from})}</div>
    <div class="fp-side"><p class="fp-read">${esc(fpReading(n,3))}</p>${fpLegend(v,'st:'+x.id)}<p class="hint">Each petal is one census score, from 0 at the centre to 100 at the rim; the faint ring marks 50. Petals are grouped and coloured by theme, as in the Census. “Most distinctive” names the scores furthest from the regional average. ${x.me?'The shape changes as your laws do.':'The shape changes as its laws do.'}</p></div></div></section>`;
}
/* ── the Nation and visit pages ── */
function fpSection(x,mine){
  const n=x&&x.n;if(!n||!n.s)return '';
  const v=fpVals(n),from=fpMorphFrom('sec:'+x.id,v);if(from)fpMountSoon();
  return `<section class="section fp-sec" aria-labelledby="fp-sec-h-${esc(x.id)}"><div class="fp-sec-in"><div class="fp-sec-g">${fingerprintSVG(n,{size:176,id:'sec:'+x.id,from})}</div>
    <div class="fp-sec-t"><p class="eyebrow">National fingerprint</p><h2 class="h2" id="fp-sec-h-${esc(x.id)}">${mine?'Your nation at a glance':esc(n.name)+' at a glance'}</h2><p class="fp-read">${esc(fpReading(n,2))}</p>
    <p class="hint">Twenty census scores as petals, from 0 at the centre to 100 at the rim. The faint ring marks 50. Hover over or tap a petal for its score.</p>${fpKeys(false)}
    <div class="row fp-sec-a"><button class="btn ghost" data-act="fp-replay" data-id="${esc(x.id)}">${x.npc?'Fingerprint and map':'Replay its history'}</button>${mine?`<button class="btn ghost" data-act="go" data-v="census">Compare in the Census</button>`:S.nation&&!OBS?`<button class="btn ghost" data-act="fp-cmp" data-id="${esc(x.id)}">Compare with yours</button>`:''}</div></div></div></section>`;
}
NATION_SECTIONS.push(nvTag('overview',(x,now)=>fpSection(x,true),'print'));
vsAdd('fp',(x,now)=>fpSection(x,false));
/* ── the Region table: a small glyph beside each nation's category ── */
function fpRowGlyph(x){return x&&x.n&&x.n.s&&window.innerWidth>=1300?`<span class="fp-row" aria-hidden="true">${fingerprintSVG(x.n,{size:30,tips:false})}</span>`:'';}

/* ── the Census: every nation side by side, ordered by likeness to yours ── */
function fpCensus(all){
  const me=all.find(x=>x.me);if(!me)return '';
  const mv=fpVals(me.n);
  const rows=all.map(x=>{const v=fpVals(x.n);return {x,v,gap:x.me?0:fpGap(v,mv)};}).sort((a,b)=>(b.x.me?1:0)-(a.x.me?1:0)||a.gap-b.gap||a.x.n.name.localeCompare(b.x.n.name));
  const cell=r=>{const nm=esc(r.x.n.name),g=fingerprintSVG(r.x.n,{size:120,tips:false,vals:r.v,label:`Fingerprint of ${r.x.n.name}`});
    return r.x.me?`<li class="fp-cell me"><div class="fp-cell-in">${g}<span class="fp-nm">${nm}</span><span class="fp-alike">Your nation</span></div></li>`
      :`<li class="fp-cell"><button class="fp-cell-in" data-act="fp-cmp" data-id="${esc(r.x.id)}" aria-label="Compare ${nm} with your nation: ${Math.round(100-r.gap)}% alike">${g}<span class="fp-nm">${nm}</span><span class="fp-alike">${Math.round(100-r.gap)}% alike</span></button></li>`;};
  return `<section class="section fp-cen" aria-labelledby="fp-cen-h"><div class="fp-cen-top"><div><p class="eyebrow">Small multiples</p><h2 class="h2" id="fp-cen-h">Fingerprints</h2></div>
    <p class="hint">Every nation’s 20 census scores drawn the same way, ordered by how closely they resemble ${esc(me.n.name)}. Likeness is 100 minus the average gap between two nations’ scores. Select a nation to compare it with yours.</p></div>
    ${fpKeys(true)}<ul class="fp-grid">${rows.map(cell).join('')}</ul></section>`;
}
/* ── the comparison overlay: your glyph against theirs, and the biggest differences ── */
let fpCmpRet=null;
function fpDumb(a,b){return `<svg class="fp-db" viewBox="0 0 204 16" preserveAspectRatio="none" aria-hidden="true"><line x1="2" x2="202" y1="8" y2="8" class="fp-db-ax"/><line x1="102" x2="102" y1="3" y2="13" class="fp-db-ax"/><line x1="${(2+a*2).toFixed(1)}" x2="${(2+b*2).toFixed(1)}" y1="8" y2="8" class="fp-db-l"/><circle cx="${(2+b*2).toFixed(1)}" cy="8" r="3.6" class="fp-db-b"/><circle cx="${(2+a*2).toFixed(1)}" cy="8" r="4.2" class="fp-db-a"/></svg>`;}
function fpCmpHTML(me,x){
  const a=fpVals(me.n),b=fpVals(x.n),gap=fpGap(a,b),z=a.map(()=>0),rm=fpRM();
  const d=FP_ORDER.map((o,i)=>({o,i,a:a[i],b:b[i],d:b[i]-a[i]})).sort((p,q)=>Math.abs(q.d)-Math.abs(p.d)),top=d.filter(q=>Math.abs(q.d)>=2).slice(0,6);
  const nm=esc(x.n.name),mn=esc(me.n.name);
  const rows=top.map(q=>`<li><span class="fp-df-n">${STATS[q.o.k].n}<span class="fp-df-g"><i class="fp-sw fp-g${q.o.gi}" aria-hidden="true"></i>${FP_LAB[q.o.gi]}</span></span>${fpDumb(q.a,q.b)}<span class="fp-df-v"><span>${mn} <b>${fpFmt(q.o.k,q.a)}</b></span><span>${nm} <b>${fpFmt(q.o.k,q.b)}</b></span></span></li>`).join('');
  return `<div class="fp-modal" role="dialog" aria-modal="true" aria-labelledby="fp-cmp-h"><button class="fp-scrim" data-act="fp-cmp-close" aria-label="Close" tabindex="-1"></button>
   <div class="fp-sheet${rm?'':' fp-in'}"><button class="linkish small fp-x" data-act="fp-cmp-close">Close</button>
    <p class="eyebrow">Fingerprints compared</p><h2 class="h2" id="fp-cmp-h">${mn} and ${nm}</h2>
    <p class="fp-alike-l"><b>${Math.round(100-gap)}% alike.</b> Across the 20 census scores the two nations are ${fmt1(gap)} points apart on average.</p>
    <div class="fp-pair"><figure>${fingerprintSVG(me.n,{size:264,labels:true,id:'cmp:me',from:rm?null:z})}<figcaption><span class="fp-pk me" aria-hidden="true"></span>${mn} <span class="hint">(you)</span></figcaption></figure>
      <figure>${fingerprintSVG(x.n,{size:264,labels:true,id:'cmp:x',from:rm?null:z})}<figcaption><span class="fp-pk" aria-hidden="true"></span>${nm}</figcaption></figure></div>
    <h3 class="st-h">Biggest differences</h3>
    ${top.length?`<p class="fp-db-key hint"><span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4" class="fp-db-a"/></svg> ${mn}</span><span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4" class="fp-db-b"/></svg> ${nm}</span><span>Each line runs from 0 to 100; the tick marks 50.</span></p><ul class="fp-diff">${rows}</ul>`:'<p class="muted">No score differs by more than two points.</p>'}
    <div class="row fp-cmp-a"><button class="btn ghost" data-act="visit" data-id="${esc(x.id)}">Visit ${nm}</button><button class="btn ghost" data-act="fp-cmp-close">Close</button></div>
   </div></div>`;
}
function fpCmpOpen(id,from){
  const all=allNations(),me=all.find(y=>y.me),x=all.find(y=>y.id===id);if(!me||!x||x.me)return;
  fpCmpClose(true);fpCmpRet=from||document.activeElement;
  const box=document.createElement('div');box.id='fp-cmp';box.innerHTML=fpCmpHTML(me,x);document.body.appendChild(box);
  try{document.documentElement.classList.add('fp-lock');}catch(e){}
  const c=box.querySelector('.fp-x');if(c)c.focus({preventScroll:true});
  fpMount();
}
function fpCmpClose(quiet){
  const box=document.getElementById('fp-cmp');if(!box)return;box.remove();document.documentElement.classList.remove('fp-lock');
  if(quiet)return;const r=fpCmpRet;fpCmpRet=null;
  if(r&&r.isConnected){try{r.focus({preventScroll:true});}catch(e){}}
  else if(r&&r.dataset&&r.dataset.id){const b=document.querySelector(`[data-act="fp-cmp"][data-id="${CSS.escape(r.dataset.id)}"]`);if(b)b.focus({preventScroll:true});}
}

/* ── the history replay, on the Statistics Timeline tab ── */
/* A player's record keeps a snapshot at most every three hours (n.hist, up to 90) from its founding.
   The slider runs from the founding to now. Between snapshots the dial shows the last one taken, as the
   record does not know when in between a figure moved; playing eases the petals from one snapshot to
   the next. The mini map replays the region's borders with territoryAt(), snapped to the atlas's
   border-change times and called at most ten times a second while scrubbing. */
const FP_EVK={found:'Founding',war:'War and peace',city:'Cities',mile:'Milestones',other:'Other events'},FP_EVP={war:5,found:4,city:3,mile:2,other:1};
function fpEvents(x,start,end){
  const n=x.n,ev=[],add=(t,k,txt)=>{if(t>0&&txt&&t>=start-60000&&t<=end+1000)ev.push({t:Math.max(t,start),k,txt});};
  const near=(k,t)=>ev.some(e=>e.k===k&&Math.abs(e.t-t)<120000);
  add(n.founded,'found',`${n.name} was founded.`);
  const KIND={war:'war',npcwar:'war',peace:'war',conq:'war',lost:'war',city:'city',wonder:'city',cityab:'city',mile:'mile',settle:'other',cat:'other',alfound:'other',aljoin:'other',leader:'other',games:'other',hostwin:'other',disc:'other',rec:'other',isl:'other',isb:'other',isg:'other'};
  for(const l of n.log||[]){const k=KIND[l.k];if(!k)continue;let txt='';try{txt=l.k==='npcwar'?`${l.b||nameOf(l.a)} declared war on ${n.name}.`:logLine(l,n,x.id);}catch(e){}add(l.t,k,txt);}
  for(let i=1;i<MILESTONES.length;i++){const t=tallyFirst(n,'mile:'+i),m=MILESTONES[i];if(t&&!near('mile',t))add(t,'mile',`The population passed ${fmtPopShort(m.p)}${m.t?`, and ${n.name} became a ${m.t}`:''}.`);}
  for(const k of Object.keys(n.tlf||{})){const m=/^(war|npcwar|peace):(.+)$/.exec(k);if(!m)continue;const t=n.tlf[k];if(near('war',t))continue;const who=nameOf(m[2]);add(t,'war',m[1]==='war'?`War was declared on ${who}.`:m[1]==='npcwar'?`${who} declared war on ${n.name}.`:`Peace was made with ${who}.`);}
  const cap=cellOf(n.loc);for(const c of n.cities||[])if(c&&c.t&&c.c!==cap&&!near('city',c.t))add(c.t,'city',`The city of ${c.nm||'a new city'} was founded.`);
  const seen=new Set();return ev.sort((a,b)=>a.t-b.t).filter(e=>{const s=e.k+'|'+e.txt+'|'+Math.round(e.t/60000);if(seen.has(s))return false;seen.add(s);return true;});
}
function fpSeries(x,A){
  const n=x.n,now=Date.now(),pr=(A&&A.eff&&A.eff.prosper)||1;
  const H=(Array.isArray(n.hist)?n.hist:[]).filter(h=>h&&isFinite(h.t)&&Array.isArray(h.s)&&h.s.length===STAT_KEYS.length&&h.t<now-1000).slice().sort((a,b)=>a.t-b.t).map(h=>({t:h.t,p:+h.p||0,s:h.s,e:h.e||pr}));
  const pts=H.concat({t:now,p:A?A.pop:popNow(n,now),s:STAT_KEYS.map(k=>n.s[k]),e:pr,cur:1});
  const start=Math.min(n.founded||pts[0].t,pts[0].t);
  return {pts,start,end:now,vals:pts.map(h=>fpValsH(h.s))};
}
/* the key figures: population and income, then the census scores that moved most over the record */
function fpFigDefs(D){
  const ix=k=>STAT_KEYS.indexOf(k),rng=k=>{let lo=1e9,hi=-1e9;for(const h of D.pts){const v=h.s[ix(k)];if(v<lo)lo=v;if(v>hi)hi=v;}return hi-lo;};
  const movers=STAT_KEYS.map(k=>({k,r:rng(k)})).filter(q=>q.r>=0.5).sort((a,b)=>b.r-a.r).slice(0,4).map(q=>q.k);
  for(const k of ['happy','civil','econ','pol'])if(movers.length<4&&!movers.includes(k))movers.push(k);
  return [['Population',h=>h.p,v=>fmtPop(v),null],['Average income',h=>histIncome(h),v=>fmt0(v),null]].concat(movers.map(k=>[STATS[k].n,h=>h.s[ix(k)],v=>fpFmt(k,v),k]));
}
const FPW=240,FPH=58,FPP={l:2,r:2,t:6,b:6};
function fpFig(def,j,D){
  const [title,f,fv,k]=def,ys=D.pts.map(f),span=Math.max(1,D.end-D.start);
  let y1=100;if(!k){const hi=Math.max(...ys,1e-6),st=niceStep(hi/2);y1=Math.max(st,Math.ceil(hi/st-1e-9)*st);}
  const X=t=>FPP.l+(t-D.start)/span*(FPW-FPP.l-FPP.r),Y=v=>FPP.t+(1-clamp(v,0,y1)/y1)*(FPH-FPP.t-FPP.b);
  const xy=D.pts.map((h,i)=>[X(h.t),Y(ys[i])]),d=xy.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+','+q[1].toFixed(1)).join('');
  const area=xy.length>1?d+`L${xy[xy.length-1][0].toFixed(1)},${FPH-FPP.b}L${xy[0][0].toFixed(1)},${FPH-FPP.b}Z`:'';
  const ax=k?(k==='tax'?'100%':'100'):(title==='Population'?fmtPop(y1).replace(/\smillion/,'M').replace(/\sbillion/,'B').replace(/\strillion/,'T'):fmt0(y1));
  return {xy,ys,fv,html:`<figure class="fp-kf"><figcaption><span>${esc(title)}</span><b id="fp-kv-${j}"></b></figcaption>
    <div class="fp-kf-p"><svg viewBox="0 0 ${FPW} ${FPH}" preserveAspectRatio="none" class="fp-kf-s" aria-hidden="true"><line x1="0" x2="${FPW}" y1="${FPP.t}" y2="${FPP.t}" class="lc-grid"/><line x1="0" x2="${FPW}" y1="${FPH-FPP.b}" y2="${FPH-FPP.b}" class="lc-base"/>${area?`<path d="${area}" class="lc-area"/>`:''}<path d="${d}" class="lc-line" vector-effect="non-scaling-stroke"/><line id="fp-kx-${j}" x1="0" x2="0" y1="${FPP.t}" y2="${FPH-FPP.b}" class="fp-kx" vector-effect="non-scaling-stroke"/></svg><i class="fp-kd" id="fp-kd-${j}"></i><span class="fp-kax">${esc(ax)}</span></div></figure>`};
}
function fpYear(D,t,founded){return Math.max(1,Math.floor((t-(founded||D.start))/YEAR_MS)+1);}
let fpRP=null;/* the live replay: {id,D,figs,ev,terr,frame,...} */
function fpReplay(x,A){
  try{return fpReplayBody(x,A);}catch(e){return '';}
}
function fpReplayBody(x,A){
  const n=x.n;fpMountSoon();
  if(x.npc)return `<section class="fp-rp fp-rp-npc" id="fp-rp" data-id="${esc(x.id)}" aria-labelledby="fp-rp-h"><div class="fp-rp-h"><div><p class="eyebrow">Replay</p><h2 class="h2" id="fp-rp-h">${esc(n.name)} today</h2></div></div>
    <p class="info fp-rp-note">Computer nations keep no history snapshots, so there is nothing to replay. This is ${esc(n.name)} as it stands now: its fingerprint and its land.</p>
    <div class="fp-rp-body"><div class="fp-rp-g">${fingerprintSVG(n,{size:320,labels:true,id:'rp:'+x.id})}</div><figure class="fp-rp-m"><canvas class="fp-map" id="fp-map" role="img" aria-label="Map of ${esc(n.name)} and its neighbours today"></canvas><figcaption class="hint" id="fp-map-c"></figcaption></figure></div></section>`;
  const D=fpSeries(x,A),ev=fpEvents(x,D.start,D.end),figs=fpFigDefs(D).map((d,j)=>fpFig(d,j,D));
  if(!S.fpScrub||S.fpScrub.id!==x.id)S.fpScrub={id:x.id,t:D.end,live:true};
  if(S.fpScrub.live)S.fpScrub.t=D.end;
  const t=clamp(S.fpScrub.t,D.start,D.end),i=fpIdx(D,t),span=Math.max(1,D.end-D.start),pc=tt=>((tt-D.start)/span*100).toFixed(2);
  fpRP={id:x.id,D,ev,figs,founded:n.founded,name:n.name,i:-1,shown:null};
  /* event markers, merged when closer than 1.4% of the track */
  const cl=[];for(const e of ev){const p=(e.t-D.start)/span*100,last=cl[cl.length-1];if(last&&p-last.p<1.4){last.e.push(e);if(FP_EVP[e.k]>FP_EVP[last.k])last.k=e.k;}else cl.push({p,k:e.k,e:[e]});}
  const mk=cl.map(c=>{const tip=c.e.slice(0,4).map(e=>`${fmtDate(e.t)}: ${e.txt}`).join(' ')+(c.e.length>4?` And ${c.e.length-4} more.`:'');return `<button class="fp-mk k-${c.k}" style="left:${c.p.toFixed(2)}%" data-act="fp-jump" data-t="${c.e[0].t}" data-tip="${esc(tip)}" aria-label="${esc(tip)}" tabindex="-1"></button>`;}).join('');
  const ticks=D.pts.filter(h=>!h.cur).map(h=>`<line x1="${pc(h.t)}" x2="${pc(h.t)}" y1="0" y2="6"/>`).join('');
  const kinds=[...new Set(ev.map(e=>e.k))].sort((a,b)=>FP_EVP[b]-FP_EVP[a]);
  const nSnap=D.pts.length-1;
  return `<section class="fp-rp" id="fp-rp" data-id="${esc(x.id)}" aria-labelledby="fp-rp-h">
    <div class="fp-rp-h"><div><p class="eyebrow">Replay</p><h2 class="h2" id="fp-rp-h"><span id="fp-when">${esc(fpWhen(t))}</span></h2></div>
      <p class="hint">${nSnap?`${nSnap===1?'One snapshot':nSnap+' snapshots'} since ${esc(fmtDate(D.start))}, taken every few hours of play.`:'A snapshot is taken every few hours of play, from the founding on. The replay fills in as the nation is played.'}</p></div>
    <div class="fp-track"><svg class="fp-ticks" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">${ticks}</svg>
      <input type="range" class="fp-range" id="fp-t" min="0" max="1000" step="1" value="${Math.round((t-D.start)/span*1000)}" style="--p:${((t-D.start)/span).toFixed(4)}" aria-label="Moment in the history of ${esc(n.name)}" aria-valuetext="${esc(fpWhen(t))}"${nSnap?'':' disabled'}>
      <div class="fp-marks">${mk}</div></div>
    <div class="fp-axis"><span>Founded ${esc(fmtDate(D.start))}</span><span>Now</span></div>
    <div class="fp-ctl"><button class="btn fp-play" data-act="fp-play" aria-pressed="false"${nSnap?'':' disabled'}>Play</button>
      <button class="btn ghost fp-st" data-act="fp-ev" data-d="-1" aria-label="Previous event"${ev.length?'':' disabled'}>←</button><button class="btn ghost fp-st" data-act="fp-ev" data-d="1" aria-label="Next event"${ev.length?'':' disabled'}>→</button>
      ${kinds.length?`<span class="fp-mk-key">${kinds.map(k=>`<span><i class="fp-mk-i k-${k}" aria-hidden="true"></i>${FP_EVK[k]}</span>`).join('')}</span>`:''}</div>
    <p class="hint fp-kbd">Drag the slider, or use the arrow keys to step from snapshot to snapshot; hold Shift to jump between events.</p>
    <div class="fp-rp-body"><div class="fp-rp-g">${fingerprintSVG(n,{size:320,labels:true,id:'rp:'+x.id,vals:D.vals[i]})}</div>
      <figure class="fp-rp-m"><canvas class="fp-map" id="fp-map" role="img" aria-label="Map of the region at this moment"></canvas><figcaption class="hint" id="fp-map-c"></figcaption></figure></div>
    <div class="fp-figs">${figs.map(f=>f.html).join('')}</div>
    <div class="fp-now" id="fp-now" aria-live="polite"></div><p class="hint fp-snap" id="fp-snap"></p>
  </section><h3 class="st-h">Chronicle</h3>`;
}
/* the caption changes every frame while playing: keep one date formatter rather than build one per call */
let fpFmtD=null;
function fpDT(t){try{if(!fpFmtD)fpFmtD=[new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}),(typeof NUMP!=='undefined'&&NUMP.c==='12'?new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',hour12:true}):new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false}))];return fpFmtD[0].format(t)+', '+fpFmtD[1].format(t);}catch(e){return fmtDate(t)+', '+fmtTime(t);}}
function fpD(t){fpDT(0);try{return fpFmtD[0].format(t);}catch(e){return fmtDate(t);}}
function fpWhen(t){const R=fpRP;if(!R||!R.D)return fpDT(t);const now=t>=R.D.end-1000;return `${now?'Now, y':'Y'}ear ${fpYear(R.D,t,R.founded)} · ${fpDT(t)}`;}
function fpIdx(D,t){let lo=0,hi=D.pts.length-1,r=0;while(lo<=hi){const m=(lo+hi)>>1;if(D.pts[m].t<=t+500){r=m;lo=m+1;}else hi=m-1;}return r;}
/* move the replay to time t: the slider, the caption, the dial, the figures, the events and the map */
function fpScrubTo(t,o){
  const R=fpRP,root=document.getElementById('fp-rp');if(!R||!root||root.dataset.id!==R.id)return;
  o=o||{};const D=R.D,span=Math.max(1,D.end-D.start);t=clamp(t,D.start,D.end);
  S.fpScrub={id:R.id,t,live:t>=D.end-1000};
  const r=document.getElementById('fp-t');if(r){if(!o.fromInput)r.value=String(Math.round((t-D.start)/span*1000));r.style.setProperty('--p',((t-D.start)/span).toFixed(4));}
  const w=fpWhen(t),we=document.getElementById('fp-when');if(we&&we.textContent!==w)we.textContent=w;if(r)r.setAttribute('aria-valuetext',w);
  const i=fpIdx(D,t);
  if(i!==R.i){
    const svg=root.querySelector('.fp-rp-g svg.fp');if(svg){const v=D.vals[i];if(o.ease&&!fpRM())fpTween(svg,v,o.ease);else fpTween(svg,v,0);fpTips(svg,v);}
    R.figs.forEach((f,j)=>{const b=document.getElementById('fp-kv-'+j);if(b)b.textContent=f.fv(f.ys[i]);const dt=document.getElementById('fp-kd-'+j);if(dt){dt.style.left=(f.xy[i][0]/FPW*100).toFixed(2)+'%';dt.style.top=(f.xy[i][1]/FPH*100).toFixed(2)+'%';}});
    R.i=i;
  }
  R.figs.forEach((f,j)=>{const l=document.getElementById('fp-kx-'+j);if(l){const x=(FPP.l+(t-D.start)/span*(FPW-FPP.l-FPP.r)).toFixed(1);l.setAttribute('x1',x);l.setAttribute('x2',x);}});
  const past=R.ev.filter(e=>e.t<=t+500),h=D.pts[i];
  if(R.nowKey!==past.length){R.nowKey=past.length;const nw=document.getElementById('fp-now');if(nw){const last=past.slice(-3).reverse();
    nw.innerHTML=`<p class="lbl">Up to this moment</p>${last.length?`<ol class="tl fp-tl">${last.map((e,k)=>`<li${k===0?' class="tl-now"':''}><span class="tl-y">Year ${fpYear(D,e.t,R.founded)}</span><span class="tl-d">${esc(fpD(e.t))}</span><span class="tl-x">${esc(e.txt)}</span></li>`).join('')}</ol>`:'<p class="muted">Nothing on record yet.</p>'}`;}}
  if(R.snapI!==i){R.snapI=i;const sn=document.getElementById('fp-snap');if(sn)sn.textContent=h.cur?'Figures as they stand now.':`Figures from the snapshot of ${fpDT(h.t)}.`;}
  fpMapAt(t);
}
/* ── the mini map: our own small renderer over territoryAt(); the main map code is not touched ── */
const fpTerr=new Map();let fpMapLast=0,fpMapTimer=0;
function fpTerrAt(key){
  let T=fpTerr.get(key);if(T)return T;
  const now=performance.now();if(now-fpMapLast<100)return null;
  fpMapLast=now;fpPerf.calls++;T=key==='now'?territory():territoryAt(key);fpPerf.terr.push(performance.now()-now);if(fpPerf.terr.length>200)fpPerf.terr.shift();
  fpTerr.set(key,T);if(fpTerr.size>60)fpTerr.delete(fpTerr.keys().next().value);return T;
}
function fpMapAt(t){
  const R=fpRP;if(!R)return;const D=atlasData(),key=!R.D||t>=R.D.end-1000||t>=D.end-1000?'now':atlasKey(t);
  if(R.mapKey===key)return;
  const T=fpTerrAt(key);
  if(!T){clearTimeout(fpMapTimer);fpMapTimer=setTimeout(()=>{fpMapTimer=0;const sc=S.fpScrub;if(fpRP===R&&sc)fpMapAt(sc.t);},Math.max(10,110-(performance.now()-fpMapLast)));return;}
  R.mapKey=key;fpDrawMap(T,t);
}
function fpFrameOf(id,cw,ch){
  const T=territory(),i=T.byId[id],me=T.byId[myId()];let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o<0||(o!==i&&!(i===undefined&&o===me)))continue;const x=MAP.cx[c],y=MAP.cy[c];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x0>x1){const c=cellOf((findNation(id)||{n:{}}).n.loc);if(c>=0){x0=x1=MAP.cx[c];y0=y1=MAP.cy[c];}else return {x0:0,y0:0,w:MAP.W,h:MAP.H};}
  let w=Math.max(x1-x0+18*HEX_W,34*HEX_W),h=Math.max(y1-y0+18*HEX_R*1.5,22*HEX_R*1.5);const asp=cw/Math.max(1,ch);if(w/h<asp)w=h*asp;else h=w/asp;
  w=Math.min(w,MAP.W);h=Math.min(h,MAP.H);const cx=(x0+x1)/2,cy=(y0+y1)/2;
  return {x0:clamp(cx-w/2,0,MAP.W-w),y0:clamp(cy-h/2,0,MAP.H-h),w,h};
}
let fpBase={k:'',c:null};
function fpDrawMap(T,t){
  const R=fpRP,cv=document.getElementById('fp-map');if(!R||!cv||!cv.isConnected)return;
  /* the canvas size is read once and then kept by the ResizeObserver, so a scrub never forces a layout */
  if(!R.cw){R.cw=cv.clientWidth;R.ch=cv.clientHeight;}const cw=R.cw,ch=R.ch;if(!cw||!ch){R.cw=0;return;}
  const t0=performance.now(),dpr=Math.min(2,window.devicePixelRatio||1),PW=Math.round(cw*dpr),PH=Math.round(ch*dpr);
  if(cv.width!==PW||cv.height!==PH){cv.width=PW;cv.height=PH;}
  if(!R.frame||R.frameW!==cw){R.frame=fpFrameOf(R.id,cw,ch);R.frameW=cw;R.cells=null;}
  const F=R.frame,s=cw/F.w,g=cv.getContext('2d');if(!g)return;
  if(!R.cells){R.cells=[];for(let c=0;c<MAP.N;c++){const x=MAP.cx[c],y=MAP.cy[c];if(x>=F.x0-HEX_W&&x<=F.x0+F.w+HEX_W&&y>=F.y0-2*HEX_R&&y<=F.y0+F.h+2*HEX_R)R.cells.push(c);}}
  const cs=getComputedStyle(document.documentElement),C=k=>cs.getPropertyValue(k).trim();
  const col={sea:C('--sea'),sea2:C('--sea-2'),land:C('--land'),hill:C('--hill'),mount:C('--mount'),forest:C('--forest'),marsh:C('--marsh'),arid:C('--arid'),polder:C('--polder'),coast:C('--coast'),ink:C('--ink'),sheet:C('--sheet'),accent:C('--accent'),a:parseFloat(C('--terr-a'))||0.5};
  const tf=()=>g.setTransform(dpr*s,0,0,dpr*s,-F.x0*s*dpr,-F.y0*s*dpr);
  /* land and sea, drawn once per frame size and theme */
  const bk=[PW,PH,F.x0,F.y0,F.w,col.sea,col.sea2,col.land,col.hill,col.mount,col.forest,col.coast,RECL.sig,sfKey()].join('|');
  if(fpBase.k!==bk){const b=document.createElement('canvas');b.width=PW;b.height=PH;const q=b.getContext('2d');q.fillStyle=sfDeep(col);q.fillRect(0,0,PW,PH);q.setTransform(dpr*s,0,0,dpr*s,-F.x0*s*dpr,-F.y0*s*dpr);
    const byP=PAINT_COL.map(()=>[]);for(const c of R.cells)byP[paintOf(c)].push(c);sfUnder(q,col);
    byP.forEach((cells,pp)=>{if(pp===2)sfOver(q,col,1/s,F.x0,F.y0,F.x0+F.w,F.y0+F.h);if(!pp||!cells.length)return;q.beginPath();for(const c of cells)hexFill(q,c,HEX_R+0.4);q.fillStyle=col[PAINT_COL[pp]]||col.land;q.fill();});
    q.beginPath();edgeList(q,R.cells.filter(c=>MAP.T[c]>=2),(i,j)=>j<0||MAP.T[j]<2);q.strokeStyle=col.coast;q.lineWidth=1/s;q.stroke();fpBase={k:bk,c:b};}
  g.setTransform(1,0,0,1,0,0);g.drawImage(fpBase.c,0,0);tf();
  const by=new Map();for(const c of R.cells){const o=T.owner[c];if(o<0)continue;let a=by.get(o);if(!a)by.set(o,a=[]);a.push(c);}
  g.globalAlpha=col.a;for(const [o,cells] of by)fillHeld(g,cells,T.list[o].col,HEX_R+0.4);g.globalAlpha=1;g.lineJoin='round';
  for(const [o,cells] of by){g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.strokeStyle=T.list[o].col;g.lineWidth=1.1*(typeof axMapB==='function'?axMapB():1)/s;g.stroke();}
  const sub=T.byId[R.id],me=T.byId[myId()];
  const outline=(o,style,lw)=>{const cells=by.get(o);if(!cells)return;g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.strokeStyle=style;g.lineWidth=lw/s;g.stroke();};
  if(me!==undefined&&me!==sub)outline(me,col.accent,1.8);
  if(sub!==undefined){outline(sub,col.sheet,4.2);outline(sub,col.ink,2.2);}
  g.setTransform(dpr,0,0,dpr,0,0);
  T.list.forEach((x,i)=>{if(!T.count[i])return;const px=(MAP.cx[x.cap]-F.x0)*s,py=(MAP.cy[x.cap]-F.y0)*s;if(px<-4||py<-4||px>cw+4||py>ch+4)return;g.beginPath();g.arc(px,py,i===sub?3.6:2.6,0,Math.PI*2);g.fillStyle=col.ink;g.fill();g.lineWidth=1.4;g.strokeStyle=col.sheet;g.stroke();});
  const cap=document.getElementById('fp-map-c'),k=sub===undefined?0:T.count[sub],nm=R.name||'';
  const live=!R.D||t>=R.D.end-1000;
  if(cap)cap.textContent=sub===undefined?`${nm} ${live?'has not settled on the map yet':'had not settled on the map at this moment'}.`:`${nm} ${live?'holds':'held'} ${k===1?'one hex':k+' hexes'} (${(k*AREA_PER_HEX).toLocaleString('en-US')} km²). Outlined in ink; its neighbours in their own colours.`;
  fpPerf.map.push(performance.now()-t0);if(fpPerf.map.length>200)fpPerf.map.shift();
}
const fpPerf={map:[],terr:[],calls:0};
let fpRO=null,fpIO=null;
function fpRpMount(rp){
  const id=rp.dataset.id,x=findNation(id);if(!x)return;
  if(x.npc){fpRP={id,D:null,ev:[],figs:[],name:x.n.name,i:-1,mapKey:'now'};fpDrawMap(territory(),Date.now());}
  else fpScrubTo(S.fpScrub?S.fpScrub.t:Date.now());
  const cv=document.getElementById('fp-map');
  if(window.ResizeObserver&&cv){if(fpRO)fpRO.disconnect();fpRO=new ResizeObserver(es=>{const R=fpRP;if(!R||!cv.isConnected){fpRO&&fpRO.disconnect();return;}const b=es[0]&&es[0].contentRect;if(b&&Math.round(b.width)===R.cw&&Math.round(b.height)===R.ch)return;R.cw=0;R.mapKey=null;R.frame=null;if(R.D)fpMapAt(S.fpScrub?S.fpScrub.t:R.D.end);else fpDrawMap(territory(),Date.now());});fpRO.observe(cv);}
  if(window.IntersectionObserver){if(fpIO)fpIO.disconnect();fpIO=new IntersectionObserver(es=>{for(const e of es)if(!e.isIntersecting&&fpPlay)fpStop();});fpIO.observe(rp);}
  if(fpPlay)fpPlayBtn(true);
}
/* ── playing: each interval between snapshots gets screen time by the square root of its length,
   so long quiet spells pass quickly; reduced motion steps one snapshot at a time without easing ── */
let fpPlay=null;
function fpPlayBtn(on){const b=document.querySelector('#fp-rp [data-act="fp-play"]');if(b){b.textContent=on?'Pause':'Play';b.setAttribute('aria-pressed',String(on));}}
function fpStop(){if(fpPlay){if(fpPlay.raf)cancelAnimationFrame(fpPlay.raf);if(fpPlay.tm)clearTimeout(fpPlay.tm);}fpPlay=null;fpPlayBtn(false);}
function fpStart(){
  const R=fpRP;if(!R||!R.D||R.D.pts.length<2)return;const D=R.D;
  let t=S.fpScrub&&S.fpScrub.id===R.id?S.fpScrub.t:D.start;if(t>=D.end-1000)t=D.start;
  const K=[D.start].concat(D.pts.map(h=>h.t).filter(q=>q>D.start)),w=K.slice(1).map((q,i)=>Math.sqrt(Math.max(1,q-K[i]))),tot=w.reduce((a,b)=>a+b,0)||1,dur=clamp(K.length*320,6000,18000);
  fpPlay={K,ms:w.map(q=>q/tot*dur),raf:0,tm:0,last:0,t};fpPlayBtn(true);fpScrubTo(t);
  if(fpRM()){const tick=()=>{if(!fpPlay)return;const root=document.getElementById('fp-rp');if(!root||document.hidden||S.view!=='stats'){fpStop();return;}
      const cur=S.fpScrub.t,nx=K.find(q=>q>cur+500);if(nx==null){fpScrubTo(D.end);fpStop();return;}fpScrubTo(nx);fpPlay.tm=setTimeout(tick,750);};fpPlay.tm=setTimeout(tick,750);return;}
  const loop=ts=>{
    if(!fpPlay)return;const root=document.getElementById('fp-rp');if(!root||!root.isConnected||document.hidden||S.view!=='stats'){fpStop();return;}
    const dt=fpPlay.last?Math.min(64,ts-fpPlay.last):16;fpPlay.last=ts;let cur=S.fpScrub?S.fpScrub.t:fpPlay.t;
    let left=dt;while(left>0){let k=0;while(k<K.length-1&&K[k+1]<=cur)k++;if(k>=K.length-1){cur=D.end;break;}const seg=K[k+1]-K[k],rate=seg/Math.max(1,fpPlay.ms[k]),need=(K[k+1]-cur)/rate;if(need>left){cur+=left*rate;left=0;}else{cur=K[k+1];left-=need;}}
    const ms=fpPlay.ms;let k2=0;while(k2<K.length-1&&K[k2+1]<=cur)k2++;
    fpScrubTo(cur,{ease:clamp((ms[Math.min(k2,ms.length-1)]||300)*0.9,120,420)});fpFrame(ts);
    if(cur>=D.end-1){fpStop();return;}fpPlay.raf=requestAnimationFrame(loop);};
  fpPlay.raf=requestAnimationFrame(loop);
}
/* frame-time sampling while playing, for the notes */
const fpFrames=[];let fpLastTs=0;function fpFrame(ts){if(fpLastTs)fpFrames.push(ts-fpLastTs);fpLastTs=ts;if(fpFrames.length>600)fpFrames.shift();}
/* ── events ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='fp-cmp'){e.preventDefault();fpCmpOpen(el.dataset.id,el);return;}
  if(a==='fp-cmp-close'){fpCmpClose();return;}
  if(a==='visit'&&el.closest('#fp-cmp')){fpCmpClose(true);return;}
  if(a==='fp-replay'){fpCmpClose(true);S.statsFor=el.dataset.id;S.statsTab='timeline';S.statsKeep=true;S.fpScrub=null;go('stats');return;}
  if(a==='fp-play'){if(fpPlay)fpStop();else fpStart();return;}
  if(a==='fp-jump'){fpStop();fpScrubTo(+el.dataset.t);const r=document.getElementById('fp-t');if(r)r.focus({preventScroll:true});return;}
  if(a==='fp-ev'){fpStop();fpStepEv(+el.dataset.d);return;}
});
function fpStepEv(dir){const R=fpRP;if(!R||!R.D)return;const t=S.fpScrub?S.fpScrub.t:R.D.end,E=R.ev.map(e=>e.t);let nt=null;if(dir>0)nt=E.find(q=>q>t+60000);else{for(let i=E.length-1;i>=0;i--)if(E[i]<t-60000){nt=E[i];break;}}if(nt==null)nt=dir>0?R.D.end:R.D.start;fpScrubTo(nt);}
function fpStepSnap(dir,big){const R=fpRP;if(!R||!R.D)return;const K=R.D.pts.map(h=>h.t),t=S.fpScrub?S.fpScrub.t:R.D.end;let i=fpIdx(R.D,t);if(dir<0&&K[i]<t-60000)i++;i=clamp(i+dir*(big?10:1),0,K.length-1);fpScrubTo(i===0&&dir<0?R.D.start:K[i]);}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='fp-t'){fpStop();const R=fpRP;if(!R||!R.D)return;const v=+e.target.value;fpScrubTo(v>=1000?R.D.end:R.D.start+v/1000*(R.D.end-R.D.start),{fromInput:true});}});
document.addEventListener('keydown',e=>{
  const m=document.getElementById('fp-cmp');
  if(m){if(e.key==='Escape'){e.preventDefault();fpCmpClose();return;}
    if(e.key==='Tab'){const f=[...m.querySelectorAll('button:not([tabindex="-1"]),[href],[tabindex="0"]')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}else if(i<0){e.preventDefault();f[0].focus();}}
    return;}
  if(e.target&&e.target.id==='fp-t'){
    const k=e.key,R=fpRP;if(!R||!R.D)return;
    if(k==='ArrowRight'||k==='ArrowUp'||k==='ArrowLeft'||k==='ArrowDown'){e.preventDefault();fpStop();const d=k==='ArrowRight'||k==='ArrowUp'?1:-1;if(e.shiftKey)fpStepEv(d);else fpStepSnap(d);}
    else if(k==='PageUp'||k==='PageDown'){e.preventDefault();fpStop();fpStepSnap(k==='PageUp'?1:-1,true);}
    else if(k==='Home'||k==='End'){e.preventDefault();fpStop();fpScrubTo(k==='Home'?R.D.start:R.D.end);}
    else if(k===' '){e.preventDefault();if(fpPlay)fpStop();else fpStart();}
  }
});
/* linked highlighting: a petal and its legend row light up together */
function fpHi(svg,i){if(!svg)return;svg.classList.toggle('hl',i>=0);svg.querySelectorAll('.fp-p').forEach(p=>p.classList.toggle('on',+p.dataset.i===i));}
function fpHiRow(id,i){document.querySelectorAll('[data-fp-for]').forEach(r=>{if(r.dataset.fpFor===id)r.classList.toggle('on',+r.dataset.fpK===i);});}
function fpOver(e,on){
  const t=e.target;if(!t||!t.closest)return;
  const h=t.closest('.fp-hit');if(h){const svg=h.closest('svg.fp'),i=on?+h.dataset.i:-1;fpHi(svg,i);if(svg&&svg.dataset.fpId)fpHiRow(svg.dataset.fpId,i);return;}
  const r=t.closest('[data-fp-for]');if(r){const svg=document.querySelector(`svg.fp[data-fp-id="${CSS.escape(r.dataset.fpFor)}"]`),i=on?+r.dataset.fpK:-1;fpHi(svg,i);r.classList.toggle('on',on);}
}
document.addEventListener('pointerover',e=>fpOver(e,true));document.addEventListener('pointerout',e=>fpOver(e,false));
document.addEventListener('focusin',e=>fpOver(e,true));document.addEventListener('focusout',e=>fpOver(e,false));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&fpPlay)fpStop();});
window.addEventListener('popstate',()=>fpCmpClose(true));
/* the Statistics page: the fingerprint card goes on the overview, before the history charts */
function fpStats(tab,body,x,A){
  try{
    if(tab==='overview'){const card=fpOverview(x),k=body.indexOf('<h3 class="st-h">History</h3>');return k>=0?body.slice(0,k)+card+body.slice(k):card+body;}
    if(tab==='timeline')return fpReplay(x,A)+body;
  }catch(e){}
  return body;
}

