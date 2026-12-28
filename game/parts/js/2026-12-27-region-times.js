/* ───────── region marks, part two (27 December 2026; docs/region-marks.md) ─────────
   What a step kept on the server may do with its mark, and with the whole region, beyond standing there:
     cheer, cheer2   every city of its nation is in a better mood by so much (sxN); the words are the pack's (sxW .n)
     a time          the whole region, computer nations too, is in a better mood by v while it lasts, bands of light drift
                     over its map, and the Dispatch has a line about it (MKS.s, written by the server)
     others' lines   other nations add one each to a mark, and its book tells who (civic ops mkAdd, mkBook)
     a list          the marks that stay, of every region, on the World page (regionMarks/_all)
     a title         an epithet that comes with a step (sxW .title), for its nation alone
   A page of another nation knows none of this before something of it stands: the words come with the marks. */

/* ── the mood ── */
const MKTM={next:0,timer:0,all:null,allAt:0,allBusy:false,book:{},busy:'',strips:null,key:'',cv:null};
const mkTime=now=>{const t=now||spsNow();return MKS.reg===(REG&&REG.id)?MKS.s.find(x=>x.a<=t&&t<x.b)||null:null;};
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments),add=[];
  for(const h of ['cheer','cheer2']){const d=sxN(ct.fn,h);if(d)add.push([d,sxW(ct.fn,h).n||'A mark on the map']);}
  const s=MKS.s.length?mkTime():null;if(s&&s.v)add.push([s.v,mkStr(s.w.n,80)||'A day for the whole region']);
  if(!add.length)return m;
  let v=55;for(const [q] of m.parts)v+=q;for(const [d,t] of add){v+=d;m.parts.push([d,t]);}m.v=clamp(Math.round(v),0,100);return m;
})(cxMood);
/* what was worked out before a time began or ended is so again */
function mkTimeTurn(){
  clearTimeout(MKTM.timer);cityMemo.k=null;redrawMaps();if(['map','cities','nation'].includes(S.view))quietRender();
  const t=spsNow(),at=Math.min(...MKS.s.flatMap(x=>[x.a,x.b]).filter(v=>v>t));if(isFinite(at))MKTM.timer=setTimeout(mkTimeTurn,Math.min(at-t+500,2e9));
}
MK_NEWS.push(()=>{if(MKS.s.length||MKTM.timer)mkTimeTurn();});
/* and a page that shows them is told, as it may have been opened before they were read */
MK_NEWS.push(()=>window.dispatchEvent(new Event('edictum:marks')));

/* ── bands of light over the map: w.c [[colour, colour], …], light and dark. Drawn small and laid over the region, so that they
   are soft and cost little; they stand still for those who want no motion, and with the rest of the map when nobody looks ── */
const MKB_W=240,MKB_H=132,MKB_U=2*Math.PI/MKB_W; /* the map goes on past its edge, so every wave fits its width a whole number of times */
function mkStrips(w,dk){
  const L=(Array.isArray(w.c)?w.c:[]).slice(0,6).map(c=>mkColor(c,dk)).filter(Boolean),key=L.join()+dk;if(MKTM.key===key)return MKTM.strips;MKTM.key=key;
  return MKTM.strips=L.map(c=>{const s=document.createElement('canvas');s.width=1;s.height=64;const g=s.getContext('2d'),h=g.createLinearGradient(0,0,0,64);g.fillStyle=c;g.fillRect(0,0,1,64);
    h.addColorStop(0,'rgba(0,0,0,0)');h.addColorStop(0.62,'rgba(0,0,0,.5)');h.addColorStop(0.86,'rgba(0,0,0,1)');h.addColorStop(1,'rgba(0,0,0,0)');g.globalCompositeOperation='destination-in';g.fillStyle=h;g.fillRect(0,0,1,64);return s;});
}
function mkBands(w,t,dk){
  const L=mkStrips(w,dk);if(!L.length)return null;if(!MKTM.cv){MKTM.cv=document.createElement('canvas');MKTM.cv.width=MKB_W;MKTM.cv.height=MKB_H;}
  const g=MKTM.cv.getContext('2d'),sin=Math.sin;g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,MKB_W,MKB_H);if(dk)g.globalCompositeOperation='lighter';
  L.forEach((s,i)=>{for(let x=0;x<MKB_W;x+=2){
    /* from the top of the region to its foot, and side by side without a gap or a double edge, which would show as a stripe */
    const u=x*MKB_U,y=MKB_H*(0.28+0.68*i/Math.max(1,L.length-1))+sin(u+i*2.1+t*0.13)*11+sin(u*3-t*0.19+i)*5,h=MKB_H*(0.33+0.09*sin(u*2+t*0.27+i*1.7)),a=0.5+0.5*sin(u*2+t*0.33*(i%2?1:-1)+i*3);
    g.globalAlpha=0.2+0.78*a*a;g.drawImage(s,x,y-h,2,h);}});
  return MKTM.cv;
}
MFX_LAYERS.push({
  busy:(f,rm)=>!rm&&(f.kind==='main'||f.kind==='visit')&&!!mkTime(),
  draw:(f,g,t,rm)=>{
    if(f.kind!=='main'&&f.kind!=='visit')return;const s=mkTime();if(!s)return;const dk=!!f.dk,b=mkBands(s.w,rm?0:t,dk);if(!b)return;
    const w=MAP.COLS*HEX_W*f.s,h=MAP.ROWS*1.5*HEX_R*f.s;if(f.ox>f.w||f.oy>f.h||f.ox+w<0||f.oy+h<0)return;
    /* close by they lie over a few hexes only: thinner there, so the map stays readable */
    g.globalAlpha=(dk?0.75:0.6)*clamp(1.15-HEX_R*f.s/60,0.45,1);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(b,f.ox,f.oy,w,h);g.globalAlpha=1;
  }});
MAP_LEGEND.push(()=>{const s=mkTime();return s&&s.w.g?`<span class="lg" data-mkt="1">${esc(mkSayT(s.w.g,s))}</span>`:'';});
const mkSayT=(x,s)=>mkStr(x,600).replace(/\{NATION\}/g,()=>s.nm).replace(/\{REGION\}/g,()=>REG.name).replace(/\{LEFT\}/g,()=>fmtDur(Math.max(0,s.b-spsNow())));
/* one line in the region's Dispatch, for the time it began in */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||MKS.reg!==REG.id)return [];
  return MKS.s.filter(s=>s.a>=ctx.from&&s.a<ctx.to&&s.w.h).map(s=>({t:s.a,sec:'society',h:mkSayT(s.w.h,s),b:mkSayT(s.w.b,s),who:s.u?[s.u]:[],w:5,k:'mkt:'+s.k+':'+s.a}));
});

/* ── a mark whose hex another nation took goes back to its nation's capital: its own player's page tells the server ── */
let mkHomeAt=0;
function mkHomeward(){
  if(OBS||PV||S.mode!=='world'||!S.nation||SXS.busy||Date.now()<mkHomeAt||!S.nation.sx)return;
  const m=mkAll().find(x=>x.u===myId()&&!x.st&&x.was!==undefined);if(!m)return;mkHomeAt=Date.now()+30*60e3;
  spsDo('home',{h:m.k}).then(()=>mkLoad(true),()=>{});
}
MK_NEWS.push(()=>setTimeout(mkHomeward,4000));

/* ── what other nations add to a mark: w.x, its words ── */
const mkX=m=>m&&m.w.x&&typeof m.w.x==='object'?m.w.x:null,mkN=m=>m&&m.x&&Number.isInteger(m.x.n)&&m.x.n>0?m.x.n:0;
const mkCount=(x,n)=>mkStr(n===1?x.one:n?x.many:x.none,120).replace('{N}',fmt0(n));
/* the figure for so many, from the pack's own steps [[count, figure], …], and the count for the next */
const mkSteps=x=>(Array.isArray(x.at)?x.at:[]).filter(a=>Array.isArray(a)&&a[0]>0).slice(0,12);
/* how far along its steps, 0 to 100: every step is as wide as the others */
function mkFar(x,n){const L=mkSteps(x);let p=0;for(let i=0;i<L.length;i++){const a=i?L[i-1][0]:0,b=L[i][0];p+=clamp((n-a)/(b-a),0,1);}return L.length?Math.round(p/L.length*1000)/10:0;}
/* a page of a mark's book, kept for this visit: {n, p, of, l, t} */
function mkBook(m,p,force){
  const k=m.id+':'+(p||0),b=MKTM.book[k];if(b&&!force&&(b.busy||!b.err&&b.n>=mkN(m)||Date.now()-b.at<20e3))return b;
  const now=MKTM.book[k]=Object.assign({},b,{busy:true,at:Date.now(),err:''});
  alReq({op:'mkBook',r:MKS.reg,id:m.id,p:p||0}).then(r=>{Object.assign(now,r,{busy:false,at:Date.now()});},e=>{Object.assign(now,{busy:false,err:alErrText(e),at:Date.now()});}).then(()=>{updateMapPanel();window.dispatchEvent(new Event('edictum:marks'));});
  return now;
}
const mkMine=m=>{for(const k in MKTM.book)if(k.startsWith(m.id+':')&&MKTM.book[k].t)return MKTM.book[k].t;return 0;};
const mkRegName=r=>{const R=REG_BY_ID[r];return R?R.name:'';};
const mkLines=l=>`<ol class="mkb-l">${(l||[]).map(x=>`<li><span class="mflag">${x.f?flagSVG(x.f,''):''}</span><span class="mkb-n"><b>${esc(x.nm)}</b><span class="hint">${esc(mkRegName(x.r))}</span></span><span class="num hint">${fmtDate(x.t)}</span></li>`).join('')}</ol>`;
MKTM.open='';MKTM.pg=0;
MK_MORE.push(m=>{
  const x=mkX(m);if(!x)return '';const n=mkN(m),own=m.u===myId(),may=!own&&!!S.uid&&S.mode==='world'&&!PV,b0=may||MKTM.open===m.id?mkBook(m,0):null,t=mkMine(m);
  let h=`<div class="mkb"><p class="mkb-c"><b>${esc(mkCount(x,n))}</b></p>${mkSteps(x).length?`<div class="mkb-b" style="--p:${mkFar(x,n)}%"></div>`:''}`;
  if(may)h+=t?`<p class="hint">${esc(mkStr(x.has,200).replace('{DATE}',fmtDate(t)))}</p>`:`<button type="button" class="btn sm" data-act="mrk-add" data-id="${esc(m.id)}"${MKTM.busy||b0&&b0.busy?' disabled':''}>${esc(mkStr(x.b,60))}</button>`;
  if(MKTM.err&&MKTM.errFor===m.id)h+=`<p class="err" role="alert">${esc(MKTM.err)}</p>`;
  if(n&&S.uid&&S.mode==='world')h+=`<button type="button" class="linkish small" data-act="mrk-book" data-id="${esc(m.id)}" aria-expanded="${MKTM.open===m.id}">${esc(mkStr(MKTM.open===m.id?x.shut:x.o,60))}</button>`;
  if(MKTM.open===m.id&&n){const b=mkBook(m,MKTM.pg);h+=b.l&&b.l.length?mkLines(b.l)+(b.of>1?`<p class="mkb-p"><button type="button" class="btn sm ghost" data-act="mrk-page" data-v="${b.p-1}"${b.p>0?'':' disabled'}>Earlier</button><span class="num hint">${b.p+1} of ${b.of}</span><button type="button" class="btn sm ghost" data-act="mrk-page" data-v="${b.p+1}"${b.p+1<b.of?'':' disabled'}>Later</button></p>`:''):b.err?`<p class="err">${esc(b.err)}</p>`:'<p class="hint" role="status">One moment…</p>';}
  return h+'</div>';
});
async function mkAdd(m){
  if(MKTM.busy)return;const x=mkX(m);MKTM.busy=m.id;MKTM.err='';updateMapPanel();
  try{const r=await alReq({op:'mkAdd',r:MKS.reg,id:m.id});for(const y of MKS.m)if(y.id===m.id)y.x={n:r.n};MKTM.book={[m.id+':0']:{n:-1,t:r.t,at:0}};toast(mkSay(mkStr(x.done,200),m));redrawMaps();}
  catch(e){MKTM.err=alErrText(e);MKTM.errFor=m.id;}
  MKTM.busy='';updateMapPanel();
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="mrk-"]');if(!el)return;const a=el.dataset.act,m=mkAll().find(x=>x.id===el.dataset.id);
  if(a==='mrk-add'&&m)mkAdd(m);
  else if(a==='mrk-book'&&m){MKTM.open=MKTM.open===m.id?'':m.id;MKTM.pg=0;updateMapPanel();}
  else if(a==='mrk-page'){MKTM.pg=Math.max(0,+el.dataset.v||0);updateMapPanel();}
});

/* nor does a base or a laboratory come where a mark says nothing else is built (w.no), as no city does */
const mkKeeps=c=>{const m=mkAt(c);return m&&m.w.no?mkSay(m.w.no,m):'';};
cabSpotWhy=(f=>function(c){return f.apply(this,arguments)||mkKeeps(c);})(cabSpotWhy);
rsSiteWhy=(f=>function(T,i,c){return f.apply(this,arguments)||mkKeeps(c);})(rsSiteWhy);

/* ── the marks that stay, of every region: read when the World page is opened, shown only once there is one ── */
function mkAllLoad(){
  if(!S.db||S.mode!=='world'||MKTM.allBusy||Date.now()-MKTM.allAt<MK_EVERY)return;MKTM.allBusy=true;setTimeout(()=>{MKTM.allBusy=false;},MK_AGAIN); /* one that never comes back is asked again */
  S.db.doc('regionMarks/_all').get().then(s=>{
    const d=s&&s.exists&&s.data()||{},m=d.m||{};
    MKTM.all=Object.entries(m).filter(([,x])=>x&&typeof x==='object'&&REG_BY_ID[x.r]&&x.st===1).map(([id,x])=>{const v=x.v&&typeof x.v==='object'?x.v:{},w=mkWords(mkText(d,x));return {id,r:x.r,nm:mkStr(x.nm,80),t:+x.t||0,v:{n:Number.isInteger(v.n)?v.n:null,s:mkStr(v.s,20),nm:mkStr(v.nm,60)},w:{n:mkStr(w.n,80),e:mkStr(w.e,120),t:'',no:'',l:w.l&&typeof w.l==='object'?w.l:{}}};});
  }).then(()=>{MKTM.allAt=Date.now();},()=>{MKTM.allAt=Date.now()-MK_EVERY+MK_AGAIN;}).then(()=>{MKTM.allBusy=false;if(MKTM.all&&MKTM.all.length&&S.view==='world')quietRender();});
}
function mkAllHTML(){
  const L=MKTM.all;if(!L||!L.length)return '';const w=L[0].w.l,done=m=>m.v.n===null||!w.of||m.v.n>=w.of;
  return `<section class="rgn-card mkl" aria-labelledby="mkl-h"><p class="eyebrow">${esc(mkStr(w.e,80))}</p><h2 class="h3" id="mkl-h">${esc(mkStr(w.h,80))}</h2><ul class="mkl-l">${L.slice().sort((a,b)=>done(b)-done(a)||(b.v.n||0)-(a.v.n||0)||a.t-b.t).slice(0,100).map(m=>`<li><span class="mkl-n"><b>${esc(mkName(m))}</b><span class="hint">${esc(m.nm)}, ${esc(mkRegName(m.r))}</span></span><span class="hint num">${done(m)?esc(mkStr(w.d,60)):esc(mkStr(w.p,60).replace('{N}',m.v.n))}</span>${obsRegionBtn(m.r)}</li>`).join('')}</ul></section>`;
}
VIEWS_EXT.world=(f=>function(){
  const h=f.apply(this,arguments);mkAllLoad();const l=mkAllHTML(),i=l?h.indexOf('<div class="wr-grid'):-1;return i<0?h+l:h.slice(0,i)+l+h.slice(i);
})(VIEWS_EXT.world);

/* ── a title that comes with a step: known to the game once its nation has it, and to a neighbour by the nation's own words ── */
const mkTitles=n=>{const o={},w=n&&n.sx&&n.sx.w;if(w)for(const h of Object.keys(w))if(w[h]&&typeof w[h].title==='string'&&w[h].title)o['t-sx-'+h]=w[h].title.slice(0,40);return o;};
UNLOCK_SOURCES.push({
  earned:n=>{const o=n===S.nation?mkTitles(n):{};for(const id of Object.keys(o))if(!UNLOCKS[id])UNLOCKS[id]={k:'title',n:o[id],src:'ach'};return Object.keys(o);},
  how:id=>String(id).startsWith('t-sx-')?'Earned with your research.':''});
czTitle=(f=>function(n){const t=n&&n.cz&&n.cz.t;return typeof t==='string'&&t.startsWith('t-sx-')?mkTitles(n)[t]||'':f.apply(this,arguments);})(czTitle);

/* what a page kept on the server is lent of it (2026-12-27-research-more.js) */
const mkApi=()=>({of:k=>mkOf(k,myId())[0]||null,count:mkN,far:mkFar,book:mkBook,lines:mkLines,time:()=>mkTime(),times:()=>MKS.reg===REG.id?MKS.s:[],load:()=>mkLoad(true),bands:mkBands,
  place:c=>landName(c),to:c=>{if(c>=0){S.mapInspect=c;S.mapSel=null;}go('map');}});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.regionTimes={MKTM,mkTime,mkBands,mkBook,mkAdd,mkFar,mkTitles,mkAllLoad,mkAllHTML,mkHomeward};}catch(e){}
