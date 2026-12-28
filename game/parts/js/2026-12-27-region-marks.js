/* ───────── region marks (27 December 2026; docs/region-marks.md) ─────────
   What a nation's steps kept on the server put on the map of its region, for everyone to see. The server writes them in one
   public document a region (regionMarks/<region>: functions/region-marks-core.js); this reads it, draws them and says what
   they are. Each mark brings its own words and drawing (w), so nothing here says what a mark can be.

   w {n: its name, e: a line above it, t: a sentence, no: why nothing else may be built there, a: its drawing}
     In the words, {NATION} is whose it is, {NAME} the name its nation gave it, {N} how many parts are done, {DATE} since when.
   a {k: how many hexes' radii 100 units are, lo, hi: the smallest and largest that may be in pixels, l: from what hex
     radius its name is written beside it, g: [x, y, radius, colour] a glow behind it, d: [[path, style], …]}
     A path is SVG's, its origin on the middle of the hex; a style {f, s, w} is a fill, a line and the line's width. A colour
     is one for light and one for dark ([light, dark]), or one for both. */
const MKS={reg:'',at:0,m:[],s:[],busy:0,bad:0},MK_EVERY=15*60e3,MK_AGAIN=60e3;
const mkStr=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const MK_COL_OK=/^(#[0-9a-f]{3,8}|rgba?\([\d., %]{5,40}\))$/i;
function mkColor(v,dk){const c=Array.isArray(v)?v[dk?1:0]:v;return typeof c==='string'&&MK_COL_OK.test(c)?c:'';}
function mkArt(a){
  if(!a||typeof a!=='object'||!Array.isArray(a.d))return null;
  const d=[];
  for(const x of a.d.slice(0,120)){
    if(!Array.isArray(x)||typeof x[0]!=='string'||x[0].length>4000||!/^[MmLlHhVvCcSsQqTtAaZz\d\s.,eE+-]+$/.test(x[0]))continue;
    try{d.push([new Path2D(x[0]),x[1]&&typeof x[1]==='object'?x[1]:{}]);}catch(e){}
  }
  const n=(v,lo,hi,z)=>typeof v==='number'&&isFinite(v)?clamp(v,lo,hi):z;
  return d.length?{d,k:n(a.k,0.2,6,1),lo:n(a.lo,2,60,8),hi:n(a.hi,4,160,40),l:n(a.l,1,80,14),g:Array.isArray(a.g)&&a.g.slice(0,3).every(v=>typeof v==='number'&&isFinite(v))?a.g:null}:null;
}
/* a mark's words and drawing, one text in the document: under w there, by the mark's key, as marks that say the same share it */
const mkText=(d,x)=>d&&d.w&&typeof d.w==='object'&&typeof d.w[x.w]==='string'?d.w[x.w]:x.w;
function mkWords(w){if(typeof w==='string')try{w=JSON.parse(w);}catch(e){w=null;}return w&&typeof w==='object'?w:{};}
/* the document as the page reads it: anything it does not know is left out */
function mkRead(d){
  const out=[],N=MAP.COLS*MAP.ROWS,arts=new Map();
  for(const [id,x] of Object.entries(d&&typeof d.m==='object'&&d.m||{})){
    if(!x||typeof x!=='object'||!SX_HOOK.test(x.k)||typeof x.u!=='string'||!Number.isInteger(x.c)||x.c<0||x.c>=N)continue;
    const v=x.v&&typeof x.v==='object'?x.v:{},t=mkText(d,x),w=mkWords(t);if(!arts.has(t))arts.set(t,mkArt(w.a));
    out.push({id,k:x.k,u:x.u,st:x.st===1,f:+x.f||0,nm:mkStr(x.nm,80),c:x.c,t:+x.t||0,x:x.x,v:{n:Number.isInteger(v.n)?v.n:null,s:mkStr(v.s,20),nm:mkStr(v.nm,60)},w:{n:mkStr(w.n,80),e:mkStr(w.e,120),t:mkStr(w.t,600),no:mkStr(w.no,160),x:w.x&&typeof w.x==='object'?w.x:null},a:arts.get(t)});
  }
  return out;
}
function mkLoad(force){
  if(!S.db||S.mode!=='world'||!REG||!REG.id)return;const reg=REG.id;
  if(MKS.reg!==reg&&(MKS.m.length||MKS.s.length)){MKS.m=[];MKS.s=[];redrawMaps();}
  if(Date.now()-MKS.busy<MK_AGAIN||(!force&&MKS.reg===reg&&Date.now()-MKS.at<MK_EVERY))return;
  MKS.busy=Date.now();
  const done=d=>{
    MKS.busy=0;const was=MKS.reg===reg?MKS.raw:'';MKS.reg=reg;MKS.at=Date.now();if(d===undefined){MKS.at-=MK_EVERY-MK_AGAIN;return;} /* one that failed is tried again after a minute */
    const raw=JSON.stringify([d.m||{},d.s||[]]);if(raw===was)return;MKS.raw=raw;MKS.m=REG.id===reg?mkRead(d):[];MKS.s=REG.id===reg?mkTimes(d):[];for(const f of MK_NEWS)try{f();}catch(e){}redrawMaps();if(S.view==='map')quietRender();
  };
  try{S.db.doc('regionMarks/'+reg).get().then(s=>done(s&&s.exists?s.data()||{}:{}),()=>done(undefined));}catch(e){MKS.busy=0;}
}
/* the times a step set for the whole region (kind 'span'; 2026-12-27-region-times.js): well formed, the latest first */
function mkTimes(d){return (Array.isArray(d&&d.s)?d.s:[]).filter(x=>x&&typeof x==='object'&&SX_HOOK.test(x.k)&&x.a>0&&x.b>x.a).slice(0,8).map(x=>({k:x.k,u:mkStr(x.u,128),nm:mkStr(x.nm,80),a:+x.a,b:+x.b,v:typeof x.v==='number'&&isFinite(x.v)?clamp(x.v,-20,20):0,w:mkWords(x.w)}));}
/* told whenever the region's document changed */
const MK_NEWS=[];
/* where a mark is: its own hex, or its nation's capital once another nation holds that hex. -1: nowhere */
function mkCell(m){
  if(m.st)return m.c;const T=territory(),i=T.byId[m.u],o=T.owner[m.c];if(o===undefined||o===i&&i!==undefined)return m.c;
  return i===undefined?(o>=0?-1:m.c):o>=0&&T.list&&T.list[i]?T.list[i].cap:m.c;
}
/* a mark goes with its nation: not shown once its player founded another one */
function mkLives(m){if(m.st)return true;const n=m.u===myId()?S.nation:(S.world&&S.world[m.u])||(HIDN.w&&HIDN.w[m.u])||(DORM.w&&DORM.w[m.u]);return !n||!m.f||(+n.founded||0)===m.f;}
const mkAll=()=>MKS.reg===(REG&&REG.id)?MKS.m.filter(mkLives).map(m=>{const c=mkCell(m);return c===m.c?m:{...m,c,was:m.c};}).filter(m=>m.c>=0):[];
const mkAt=c=>mkAll().find(x=>x.c===c)||null;
/* the marks of a kind, and a nation's own */
const mkOf=(k,u)=>mkAll().filter(x=>x.k===k&&(!u||x.u===u));
function mkSay(s,m){return s.replace(/\{(NATION|NAME|N|DATE)\}/g,(z,k)=>k==='NATION'?m.nm:k==='NAME'?m.v.nm||m.w.n.replace(/\{[A-Z]+\}/g,''):k==='N'?String(m.v.n===null?'':m.v.n):m.t?fmtDate(m.t):'');}
const mkName=m=>mkSay(m.w.n,m)||'A mark';
/* one mark, 100 of its units being r pixels, the middle of its hex at x, y */
function mkDraw(g,m,x,y,r,dk){
  const a=m.a,u=r/100;g.save();g.translate(x,y);g.scale(u,u);g.lineJoin='round';g.lineCap='round';
  if(a.g){const [gx,gy,gr]=a.g,c=mkColor(a.g[3],dk);if(c&&gr>0){const h=g.createRadialGradient(gx,gy,gr*0.06,gx,gy,gr);h.addColorStop(0,c);h.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=h;g.beginPath();g.arc(gx,gy,gr,0,Math.PI*2);g.fill();}}
  for(const [p,s] of a.d){const f=mkColor(s.f,dk),l=mkColor(s.s,dk);if(f){g.fillStyle=f;g.fill(p);}if(l){g.strokeStyle=l;g.lineWidth=Math.max(typeof s.w==='number'?s.w:2,0.7/u);g.stroke(p);}}
  g.restore();
}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!M.T)return;const L=mkAll();if(!L.length)return;
  const c=wr3Cols(),dk=monDark(c),hx=M.s*HEX_R;let CS=null;
  for(const m of L){
    if(!m.a)continue;const [x0,y0]=M.scr(m.c);if(M.off(x0,y0))continue;
    if(!CS)try{CS=cityState(M.T);}catch(e){CS={byCell:new Map()};}
    /* beside a city standing on the same hex: up and to the left of it, clear of its name */
    const city=!!(CS.byCell&&CS.byCell.has(m.c)),k=clamp(hx,6,30),x=city?x0-k*0.95:x0,y=city?y0-k*0.7:y0,r=clamp(hx*m.a.k,m.a.lo,m.a.hi);
    try{mkDraw(M.g,m,x,y,r,dk);}catch(e){if(!MKS.bad++)console.warn('region mark',e);}
    if(hx>=m.a.l)monLabel(M.g,mkName(m),x,y+r*0.55+12,'italic 600 11px '+MAP_FONT,c.ink,c);
  }
}});
MAP_TIP.push(ctx=>{
  if(!(ctx.cell>=0)||!(ctx.kind==='main'||ctx.kind==='visit'))return null;const m=mkAt(ctx.cell);
  return m?mkName(m)+(m.nm&&!m.w.n.includes('{NATION}')?', '+m.nm:''):null;
});
/* the card on the hex the panel is about. MK_MORE: [(m, now) => HTML] adds to it */
const MK_MORE=[];
function mkCard(m){
  const now=Date.now();let more='';for(const f of MK_MORE)try{more+=f(m,now)||'';}catch(e){}
  return `<div class="mon-card" data-mk="${esc(m.id)}"><p class="eyebrow">${esc(mkSay(m.w.e,m)||m.nm)}</p><div class="mon-h"><b>${esc(mkName(m))}</b></div>${m.w.t?`<p class="mon-insc">${esc(mkSay(m.w.t,m))}</p>`:''}${more}</div>`;
}
MAP_PANEL.push(ctx=>{const m=ctx.cell>=0?mkAt(ctx.cell):null;return m?mkCard(m):'';});
/* a page kept on the server may offer to place its own mark on the hex the panel is about */
MAP_PANEL.push(ctx=>{const m=ctx.cell>=0?rsmMod():null;return m&&m.spot?rsmTry(()=>m.spot(S.nation,ctx.cell,mkSpotProblem(ctx.cell))):'';});
/* why this nation cannot place a mark on a hex: '' when it can. The server checks the rest (functions/region-marks.js) */
function mkSpotProblem(cell){
  const T=territory(),mi=T.byId[myId()];if(mi===undefined)return 'Settle your nation on the map first.';
  if(!(cell>=0)||MAP.T[cell]<2)return 'It must stand on land.';
  if(T.owner[cell]!==mi)return 'It must stand on land you hold.';
  if(cityState(T).byCell.has(cell))return 'It cannot stand on a city.';
  return mkAt(cell)?'Something stands on that hex already.':'';
}
/* nothing else is built where a mark says so (w.no) */
citySpotProblem=(f=>function(cell,T){const m=mkAt(cell);return m&&m.w.no?mkSay(m.w.no,m):f.apply(this,arguments);})(citySpotProblem);
window.addEventListener('edictum:saved',()=>mkLoad());
/* a slow device may not know its region yet after three seconds: it is looked at every five, and read only when it is time */
setTimeout(mkLoad,3000);setInterval(()=>{if(!document.hidden)mkLoad();},5000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.regionMarks={MKS,mkLoad,mkRead,mkAll,mkAt,mkSpotProblem,mkCard};}catch(e){}
