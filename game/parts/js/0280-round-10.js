/* ───────── Round 10 (E): the news layer and map lenses ─────────
   News. The main map pins what happened in the region in the last day (NWS_WIN, a rolling 24 hours):
   - the Daily Dispatch's stories, today's edition and the end of yesterday's, the NWS_TOP most important
     (dspEdition's own ranking), at the capital of the first nation each story names; discoveries sit on
     their site, foundings, settlings and arrivals get a flag;
   - battles: every hex taken in the last day, from every record's n.conq, on that very hex, fading;
   - exposed covert operations (cvIndex): a magnifying glass at the target's capital;
   - the Assembly: the resolution at the vote, with the latest result, at the Delegate's capital or at
     the region's centre.
   A pin is {k, kind, c (cell), t, w (importance), h, b, who, go, mine, a (opacity), eb (eyebrow)}. The list
   is rebuilt at most once a minute, or when a record changes (nwsPins). Drawing works it out per view
   (nwsLayout): each pin is a round medallion beside its place, with a tail pointing at it, set clear of
   the nation names; pins that would overlap at this zoom merge into one with a count, and pins sharing a
   capital stay merged until the hexes are 13 px wide. The newest pin pulses in the overlay (a still ring
   with reduced motion). A click on a pin opens its story at the top of the side panel; anywhere else
   closes it.
   Lenses tint every nation by one figure (lensInfo), in five equal steps between the lowest and highest
   value: one hue each, light to dark (dark to light in the dark theme, where light is the stronger),
   from the --lens-* colours. Relations is diverging: orange for nations that dislike you, violet for
   those that like you, grey in between, on fixed steps of 20 round a neutral 50; you are hatched.
   The lens colour is laid under the national fill (MAP_LAYERS 'terrain') and given as the fill
   (MAP_TERR_COL), so it reads at full strength through the usual transparency; national borders turn
   to a soft ink line (lensEdge) so no other colours compete. Settings are per device: mapOpt('news'),
   mapOpt('lens'). Nothing is saved in the nation record. */
const NWS_WIN=DAY,NWS_TOP=10,NWS_R=9,NWS_MAXWAR=40;
const NWS_KIND={news:['Story','The Daily Dispatch'],war:['Battle','Battle'],spy:['Spy caught','Caught spying'],asm:['The Assembly','The Assembly'],disc:['Discovery','Discovery'],arr:['New arrival','New on the map']};
/* the icons, as SVG paths in a box of ±5 units: [path, 's' stroke | 'f' fill, line width] */
const NWS_ICON={
  news:[['M-4.6 -3.7h9.2v7.4h-9.2z','s',1.1],['M-3 -2.3h6v1.6h-6z','f'],['M-3 0.8h6M-3 2.3h3.6','s',0.95]],
  war:[['M-4.1 -4.1L3.2 3.2M4.1 -4.1L-3.2 3.2','s',1.45],['M0.8 4.7L4.7 0.8M-0.8 4.7L-4.7 0.8','s',1.3]],
  spy:[['M1.9 -1.1A3 3 0 1 1 -4.1 -1.1A3 3 0 1 1 1.9 -1.1','s',1.45],['M1.2 1.2L4.4 4.4','s',2.3]],
  asm:[['M-3.9 0.4L0.4 -3.9','s',3.3],['M-1.6 -1.6L3.9 3.9','s',1.4],['M-4.8 4.5h4.4','s',1.6]],
  disc:[['M0 -5.2L1.4 -1.4L5.2 0L1.4 1.4L0 5.2L-1.4 1.4L-5.2 0L-1.4 -1.4Z','f']],
  arr:[['M-3 4.9V-4.9','s',1.3],['M-3 -4.7L4.4 -2.6L-3 -0.5Z','f']]
};
const NWS_P2D={};
function nwsOn(){return mapOpt('news',true)!==false;}
function nwsTwo(b){b=String(b||'').trim();const m=b.match(/[^.!?]+[.!?]+[”’"]?(\s+|$)/g);return m&&m.length>2?m.slice(0,2).join('').trim():b;}
function nwsWhen(t,now){const d=new Date(t),n=new Date(now);return d.toDateString()===n.toDateString()?'at '+fmtTime(t):'on '+DSP_DAYS[d.getDay()]+' at '+fmtTime(t);}
let nwsMemo={k:'',T:null,v:[]},nwsMid={r:'',c:-1},nwsCoarse=null;
/* the land cell nearest the middle of the region, for Assembly news without a Delegate */
function nwsCentre(){
  if(nwsMid.r===REG.id+MAP.N)return nwsMid.c;let best=-1,bd=Infinity;const X=MAP.W/2,Y=FRONT_H/2;
  for(let i=0;i<FRONT_N;i++){if(MAP.T[i]<2)continue;const d=(MAP.cx[i]-X)**2+(MAP.cy[i]-Y)**2;if(d<bd){bd=d;best=i;}}
  nwsMid={r:REG.id+MAP.N,c:best};return best;
}
function nwsPins(now){
  now=now||Date.now();
  const T=territory(),me=myId(),k=REG.id+'|'+Math.floor(now/60000)+'|'+dspSig()+'|'+me+'|'+S.mode+'|'+npcRev;
  if(nwsMemo.k===k&&nwsMemo.T===T)return nwsMemo.v;
  const pins=[],from=now-NWS_WIN,to=now+60000,inW=t=>t>=from&&t<=to,all=allNations(),byId=new Map(all.map(x=>[x.id,x]));
  const nm=id=>{const x=byId.get(id);return x?dspClean(x.n.name,40):'';},capOf=id=>{const i=T.byId[id];return i===undefined?-1:T.list[i].cap;};
  const add=p=>{if(!(p.c>=0&&p.c<MAP.N))return;p.who=(p.who||[]).filter(Boolean);p.mine=p.who.includes(me);if(p.a==null)p.a=1;pins.push(p);};
  /* the Dispatch: today's edition and what is left of yesterday's */
  const st=[],stMap=new Map(),today=dspNoOf(now);
  for(const no of [today,today-1]){let E=null;try{E=dspLate(no,now);}catch(e){}if(!E)continue;
    for(const s of E.all){if(!s||stMap.has(s.k)||s.fill||!inW(s.t))continue;stMap.set(s.k,s);st.push(s);}}
  /* exposed covert operations */
  const skip=new Set();
  try{for(const e of cvIndex().all){const op=e.op;if(!e.ex||!inW(op.t))continue;const sk='x:cov:'+e.key;skip.add(sk);const c=capOf(op.tg);if(c<0)continue;
    const s=stMap.get(sk),tn=nm(op.tg)||dspClean(op.tn,40)||'a neighbour',bn=dspClean(e.bn,40);
    add({k:'spy:'+e.key,kind:'spy',c,t:op.t,w:7.5,h:s?s.h:`${bn} caught spying on ${tn}`,b:s?nwsTwo(s.b):`${bn} has been caught ${cvVerb(op.k)} ${tn}.`,who:[e.by,op.tg],go:'intel'});}}catch(e){}
  /* the Assembly: the resolution at the vote, and how the last one went */
  let asmC=-1;
  try{const A=asmState(now),L=A&&A.cur;if(L){const D=A.D,dc=D?capOf(D.id):-1;asmC=dc>=0?dc:nwsCentre();
    const by=nm(L.by)||dspClean(L.bn,40)||'a member',V=A.V||{y:0,n:0};let O=null;try{O=asmFinal(A.c-1,A.recs,A.L);}catch(e){}
    const last=O?` Last time, “${dspClean(O.ti,80)}” ${O.ok?'passed':'failed'}, ${asmVotes(Math.max(O.y,O.n))} to ${asmW(Math.min(O.y,O.n))}.`:'';
    add({k:'asm:'+REG.id+':'+A.c,kind:'asm',c:asmC,t:A.t0,w:6,h:`At the vote: “${dspClean(L.ti,80)}”`,b:`Proposed by ${by}${D?`, in the Assembly where ${nm(D.id)} is Delegate`:''}. So far ${asmW(V.y)} for and ${asmW(V.n)} against; the count closes ${nwsWhen(A.t1,now)}.${last}`,who:[L.by].concat(D?[D.id]:[]),go:'assembly',tl:'Vote opened '+rel(A.t0)});}}catch(e){}
  /* stories: discoveries on their site, new nations and arrivals with a flag, the rest at a capital */
  const news=[],discSeen=new Set(),named=new Map();let disc=0,arr=0;
  for(const s of st){
    const k=s.k;if(/^(c|gp|f):/.test(k)||/^x:asm:(res|tab):/.test(k)||skip.has(k))continue;
    const m=/^l:(.+):(\d+):(\w+)$/.exec(k),who=s.who||[];let kind='news',c=-1;
    if(m){const x=byId.get(m[1]),l=x&&Array.isArray(x.n.log)?x.n.log.find(q=>q&&q.t===+m[2]&&q.k===m[3]):null;
      if(m[3]==='disc'&&l){const si=parseInt(l.a,10);if(SITES[si]){c=SITES[si].c;kind='disc';discSeen.add(si);try{const r=discoveries().get(si);if(r&&r.nm)named.set(k,dspClean(r.nm,60));}catch(e){}}}
      else if(m[3]==='city'&&l&&x&&Array.isArray(x.n.cities)){const ct=x.n.cities.find(q=>q&&q.nm===l.a);if(ct&&ct.c>=0)c=ct.c;}
      else if(['found','settle','move'].includes(m[3]))kind='arr';}
    if(c<0)c=who.length?capOf(who[0]):k.startsWith('x:asm:')?asmC:-1;
    if(c<0)continue;
    const p={k:'d:'+k,kind:k.startsWith('x:asm:')?'asm':kind,c,t:s.t,w:s.r||s.w||5,h:s.h,b:nwsTwo(s.b)+(named.has(k)&&!String(s.b||'').includes(named.get(k))?` Its finders have named it “${named.get(k)}”.`:''),who,go:s.go||null,eb:'The Daily Dispatch · '+(s.kick||'News')};
    if(kind==='disc'){if(disc++<8)add(p);}else if(kind==='arr'){if(arr++<8)add(p);}else news.push(p);
  }
  news.sort((a,b)=>b.w-a.w||(a.k<b.k?-1:1));for(const p of news.slice(0,NWS_TOP))add(p);
  /* discoveries named in the last day that the paper has not reported */
  try{for(const [si,r] of discoveries()){if(discSeen.has(si)||!inW(r.t)||!SITES[si])continue;const c=SITES[si].c,fd=siteDefault(si),nmd=dspClean(r.nm,60),by=dspClean(r.name,40)||nm(r.id)||'Explorers';
    add({k:'disc:'+si,kind:'disc',c,t:r.t,w:6,h:nmd?`${by} names “${nmd}”`:`${by} finds ${fd}`,b:`Explorers from ${by} have found ${fd} ${placePhrase(c)}${nmd?` and named it “${nmd}”`:''}.`,who:[r.id],go:'explore'});}}catch(e){}
  /* battles: every hex taken in the last day, on the hex itself */
  const bt=[];
  for(const [id,d] of cvDocs()){const mv=d.mvAt||0,log=Array.isArray(d.log)?d.log:[];
    for(const e of Array.isArray(d.conq)?d.conq:[]){
      if(!e||!inW(e.t)||e.t<mv||!(e.c>=0&&e.c<MAP.N))continue;
      const npc=typeof e.n==='string',l=log.find(q=>q&&q.t===e.t&&q.k===(npc?'lost':'conq')),A=npc?e.n:id,B=npc?id:(l&&typeof l.a==='string'?l.a:'');
      bt.push({e,A,B,an:nm(A)||dspClean(npc?(l&&l.b):d.name,40)||'An army',bn:B?(nm(B)||dspClean(l&&l.b,40)):''});}}
  bt.sort((a,b)=>b.e.t-a.e.t||a.e.c-b.e.c);
  for(const q of bt.slice(0,NWS_MAXWAR)){
    const c=q.e.c,pl=placePhrase(c),j=hash(q.A+'|'+c+'|'+q.e.t),age=Math.max(0,now-q.e.t);
    add({k:'war:'+q.A+':'+c+':'+q.e.t,kind:'war',c,t:q.e.t,w:8.5,h:q.bn?`${q.an} takes a hex from ${q.bn}`:`${q.an} takes a hex ${pl}`,
      b:`Troops from ${q.an} took a hex ${pl}${q.bn?` from ${q.bn}`:''}. ${q.bn||'Its former owners'} described the move as ${['“very rude”','“a misunderstanding”','“frankly uncalled for”'][j%3]}.`,who:[q.A,q.B],go:'map',a:1-0.65*Math.min(1,age/NWS_WIN)});}
  nwsMemo={k,T,v:pins};
  return pins;
}

/* where each pin goes in this view: beside its place, clear of names, merged where they would overlap */
function nwsLayout(M,pins){
  const {w,h,s}=M,R=NWS_R,near=s*HEX_W>=13,boxes=M.boxes||[],now=Date.now(),vis=[];
  for(const p of pins){const [x,y]=M.scr(p.c);if(x<-24||y<-24||x>w+24||y>h+24)continue;vis.push({p,x,y});}
  vis.sort((a,b)=>b.p.w-a.p.w||b.p.t-a.p.t||(a.p.k<b.p.k?-1:1));
  const units=[];
  if(near)for(const v of vis)units.push({ax:v.x,ay:v.y,c:v.p.c,pins:[v.p]});
  else{const by=new Map();for(const v of vis){let u=by.get(v.p.c);if(!u){by.set(v.p.c,u={ax:v.x,ay:v.y,c:v.p.c,pins:[]});units.push(u);}u.pins.push(v.p);}}
  /* candidate spots round the place: below and to the sides first (names, and city skylines, sit above), then wider rings below */
  const ring=(d,n,a0)=>Array.from({length:n},(_,i)=>{const a=a0+i*2*Math.PI/n;return [Math.cos(a)*d,Math.sin(a)*d];});
  const D=R+8,OFF=[[D*0.66,D*0.8],[-D*0.66,D*0.8],[D,-2],[-D,-2],[0,D+3],[D*0.72,-D*0.84],[-D*0.72,-D*0.84]].concat(ring(2*D+3,12,0).filter(([x,y])=>y>-D*0.4),near?ring(3*D+6,16,Math.PI/16).filter(([x,y])=>y>0):[]);
  const items=[],over=(x,y,m)=>{let a=0;for(const b of boxes){const w=Math.min(x+m,b.x+b.w)-Math.max(x-m,b.x),h=Math.min(y+m,b.y+b.h)-Math.max(y-m,b.y);if(w>0&&h>0)a+=w*h;}return a;};
  /* how much a spot, and the tail to it, would cover the names */
  const cover=(x,y,ax,ay)=>over(x,y,R)+[0.3,0.55,0.8].reduce((a,t)=>a+over(ax+(x-ax)*t,ay+(y-ay)*t,1.5),0);
  const hitItem=(x,y)=>{let best=null,bd=(2*R+2)**2;for(const it of items){const d=(it.x-x)**2+(it.y-y)**2;if(d<bd){bd=d;best=it;}}return best;};
  const tailHits=(x,y,ax,ay)=>items.some(it=>[0.35,0.55,0.75].some(t=>(it.x-ax-(x-ax)*t)**2+(it.y-ay-(y-ay)*t)**2<(R+1)**2));
  for(const u of units){
    /* far out, a pin whose spot is taken joins the pin there; close up, it looks for another spot first */
    let pick=null,join=null,least=null;
    for(const [dx,dy] of OFF){const x=u.ax+dx,y=u.ay+dy,m=hitItem(x,y);
      if(m){if(!join)join=m;if(near)continue;break;}
      const cv=cover(x,y,u.ax,u.ay);if(!least||cv<least.cv)least={x,y,cv};
      if(cv>0||tailHits(x,y,u.ax,u.ay))continue;pick={x,y};break;}
    if(!pick&&join){join.pins.push(...u.pins);continue;}
    if(!pick)pick=least;
    items.push({x:pick.x,y:pick.y,ax:u.ax,ay:u.ay,c:u.c,pins:u.pins.slice()});
  }
  /* the count badge sits at the top right, or at another corner clear of the names */
  for(const it of items){it.bx=it.x+R*0.78;it.by=it.y-R*0.78;for(const [sx,sy] of [[1,-1],[1,1],[-1,1],[-1,-1]]){const bx=it.x+sx*R*0.78,by=it.y+sy*R*0.78;if(!boxes.some(b=>bx+7>b.x&&bx-7<b.x+b.w&&by+7>b.y&&by-7<b.y+b.h)){it.bx=bx;it.by=by;break;}}}
  for(const it of items)it.pins.sort((a,b)=>b.w-a.w||b.t-a.t||(a.k<b.k?-1:1));
  let pulse=null,nt=now-NWS_WIN;
  for(const it of items)for(const p of it.pins)if(p.t>nt&&p.t<=now+60000){nt=p.t;pulse={x:it.x,y:it.y,mine:p.mine};}
  return {items,pulse,war:vis.filter(v=>v.p.kind==='war'),s,near};
}
function nwsPath(d){return NWS_P2D[d]||(NWS_P2D[d]=new Path2D(d));}
function nwsIcon(g,kind,x,y,ink){
  g.save();g.translate(x,y);g.lineCap='round';g.lineJoin='round';g.strokeStyle=ink;g.fillStyle=ink;
  for(const [d,m,lw] of NWS_ICON[kind]||NWS_ICON.news){if(m==='f')g.fill(nwsPath(d));else{g.lineWidth=lw;g.stroke(nwsPath(d));}}
  g.restore();
}
/* a medallion with a tail that points at its place */
function nwsMedal(g,it,col,R){
  const dx=it.ax-it.x,dy=it.ay-it.y,d=Math.hypot(dx,dy);g.beginPath();
  if(d>R+3){const th=Math.atan2(dy,dx),dl=0.52,tx=it.ax-dx/d*4.5,ty=it.ay-dy/d*4.5;g.moveTo(tx,ty);g.lineTo(it.x+R*Math.cos(th+dl),it.y+R*Math.sin(th+dl));g.arc(it.x,it.y,R,th+dl,th-dl+Math.PI*2);g.closePath();}
  else g.arc(it.x,it.y,R,0,Math.PI*2);
}
function nwsDraw(g,L,col){
  const R=NWS_R;g.lineJoin='round';
  /* battles mark their exact hexes, even inside a cluster */
  if(L.s*HEX_W>=7){g.beginPath();for(const v of L.war){g.moveTo(v.x+2.6,v.y);g.arc(v.x,v.y,2.6,0,Math.PI*2);}g.globalAlpha=0.9;g.fillStyle=col.sheet;g.fill();g.lineWidth=1.4;g.strokeStyle=col.down;g.stroke();g.globalAlpha=1;}
  for(const it of L.items){
    const p=it.pins[0],mine=it.pins.some(q=>q.mine),a=Math.max(0.4,p.a);
    g.globalAlpha=a;g.save();g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=3;g.shadowOffsetY=1;nwsMedal(g,it,col,R);g.fillStyle=col.sheet;g.fill();g.restore();
    g.lineWidth=mine?2:1.15;g.strokeStyle=mine?col.accent:col.ink;g.stroke();
    nwsIcon(g,p.kind,it.x,it.y,p.kind==='war'?col.down:mine?col.accent:col.ink);
    if(it.pins.length>1){const n=it.pins.length,bx=it.bx,by=it.by,br=n>9?7:6.2;g.globalAlpha=1;g.beginPath();g.arc(bx,by,br,0,Math.PI*2);g.fillStyle=col.stamp;g.fill();g.lineWidth=1.3;g.strokeStyle=col.sheet;g.stroke();
      g.fillStyle=col.sheet;g.font='700 '+(n>9?8.5:9.5)+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(n>99?'99':String(n),bx,by+0.5);}
    g.globalAlpha=1;}
}
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{
  /* where the pins are, for clicks, only from a picture drawn on the map itself: the pictures drawn ahead for moving the
     map (mapPrewarm, mapPlate) are larger than the map, with a margin round it, and one finished after the map's own
     put every pin a margin away from where it shows, so a click on the sea opened a story at the capital (27 Nov 2026) */
  const own=M.g.canvas===M.cv;if(own)M.cv._nws=null;if(!nwsOn())return;
  const pins=nwsPins();if(!pins.length)return;
  const L=nwsLayout(M,pins);if(own)M.cv._nws=L;nwsDraw(M.g,L,M.col);
}});
/* the newest pin breathes, gently; with reduced motion it keeps a still ring */
MFX_LAYERS.push({busy:(f,rm)=>!rm&&f.kind==='main'&&!!(f.cv._nws&&f.cv._nws.pulse),draw:(f,g,t,rm)=>{
  const L=f.kind==='main'&&f.cv._nws,P=L&&L.pulse;if(!P)return;const col=f.col,R=NWS_R;
  g.strokeStyle=P.mine?col.accent:col.stamp;
  if(rm){g.globalAlpha=0.7;g.lineWidth=1.5;g.beginPath();g.arc(P.x,P.y,R+3.5,0,Math.PI*2);g.stroke();g.globalAlpha=1;return;}
  for(const ph of [0,0.5]){const u=((t/2.8)+ph)%1;g.globalAlpha=0.55*(1-u)*(1-u);g.lineWidth=1.8-u;g.beginPath();g.arc(P.x,P.y,R+2+u*11,0,Math.PI*2);g.stroke();}
  g.globalAlpha=1;
}});
function nwsHit(cv,x,y){
  const L=cv&&cv._nws;if(!L||!isFinite(x)||!isFinite(y))return null;
  if(nwsCoarse==null)try{nwsCoarse=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);}catch(e){nwsCoarse=false;}
  const rr=NWS_R+(nwsCoarse?10:3);let best=null,bd=rr*rr;
  for(const it of L.items){const d=(it.x-x)**2+(it.y-y)**2;if(d<=bd){bd=d;best=it;}}
  return best;
}
MAP_CLICK.push(ctx=>{
  if(ctx.kind!=='main')return false;
  const it=nwsOn()&&!b2Above(ctx,1)?nwsHit(ctx.cv,ctx.x,ctx.y):null;
  if(it){S.nwsOpen={k:it.pins.map(p=>p.k),sel:it.pins.length===1?it.pins[0].k:null,c:it.c};setTimeout(nwsReveal,0);return true;}
  if(S.nwsOpen)S.nwsOpen=null;
  return false;
});
MAP_TIP.push(ctx=>{
  if(ctx.kind!=='main')return null;
  const it=nwsOn()&&!b2Above(ctx,1)?nwsHit(ctx.cv,ctx.x,ctx.y):null;
  if(ctx.cv)ctx.cv.classList.toggle('nws-hot',!!it);
  if(it){const p=it.pins[0],n=it.pins.length;return n>1?{head:`${n} stories here`,sub:it.pins.slice(0,2).map(q=>q.h).join(' · ')+(n>2?' · and more':'')}:{head:p.h,sub:(p.eb||NWS_KIND[p.kind][1])+' · '+(p.tl||rel(p.t))};}
  return lensTip(ctx.cell);
});

/* the story card at the top of the side panel */
function nwsSvg(kind,cls){
  const parts=(NWS_ICON[kind]||NWS_ICON.news).map(([d,m,lw])=>m==='f'?`<path d="${d}" fill="currentColor"/>`:`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return `<svg class="${cls||'nws-ic'}" width="20" height="20" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8.6" class="nws-ic-bg"/>${parts}</svg>`;
}
function nwsLinks(p){
  const me=myId(),out=[];
  const pg={intel:'Intelligence',assembly:'The Assembly',explore:'Expeditions'}[p.go];
  if(pg)out.push(`<button class="linkish small" data-act="go" data-v="${p.go}">${pg} →</button>`);
  else if(p.mine&&p.go&&DSP_GO[p.go]&&p.go!=='map')out.push(`<button class="linkish small" data-act="go" data-v="${p.go}">${esc(DSP_GO[p.go])} →</button>`);
  out.push(`<button class="linkish small" data-act="go" data-v="dispatch">Read the Dispatch →</button>`);
  for(const id of p.who){if(id===me)continue;const x=findNation(id);if(x)out.push(`<button class="linkish small" data-act="visit" data-id="${esc(id)}">${esc(x.n.name)}</button>`);if(out.length>=4)break;}
  return out.join('');
}
function nwsCard(p,many){
  const tm=p.tl||(rel(p.t)+(Date.now()-p.t<DAY&&Date.now()-p.t>=45e3?' · '+fmtTime(p.t):''));
  return `<section class="nws-card${p.mine?' mine':''}" aria-labelledby="nws-h"><p class="nws-eb">${nwsSvg(p.kind)}<span>${esc(p.eb||NWS_KIND[p.kind][1])}</span>${p.mine?'<span class="chip you">You</span>':''}</p>
    <h2 class="nws-h" id="nws-h" tabindex="-1">${esc(p.h)}</h2>${p.b?`<p class="nws-b">${esc(p.b)}</p>`:''}<p class="nws-t">${esc(tm)}</p>
    <p class="nws-links">${nwsLinks(p)}</p><p class="nws-foot">${many?'<button class="linkish small" data-act="nws-back">All the stories here</button>':''}<button class="linkish small" data-act="nws-close">Close</button></p></section>`;
}
function nwsList(list){
  const shown=list.slice(0,8);
  return `<section class="nws-card" aria-labelledby="nws-h"><p class="nws-eb">${nwsSvg('news')}<span>News on the map</span></p><h2 class="nws-h" id="nws-h" tabindex="-1">${list.length} stories here</h2>
    <ul class="nws-list">${shown.map(p=>`<li><button type="button" class="nws-li${p.mine?' mine':''}" data-act="nws-pick" data-k="${esc(p.k)}">${nwsSvg(p.kind)}<span><b>${esc(p.h)}</b><span class="nws-t">${esc(NWS_KIND[p.kind][0])} · ${esc(p.tl||rel(p.t))}</span></span></button></li>`).join('')}</ul>
    ${list.length>shown.length?`<p class="hint">And ${list.length-shown.length} more. Zoom in to see them all.</p>`:''}
    <p class="nws-foot"><button class="linkish small" data-act="nws-zoom">Zoom in here</button><button class="linkish small" data-act="nws-close">Close</button></p></section>`;
}
function nwsReveal(){
  const c=document.querySelector('#map-panel .nws-card');if(!c||window.innerWidth>1100)return;
  const r=c.getBoundingClientRect();if(r.top>window.innerHeight*0.7||r.bottom<60)window.scrollBy({top:r.top-window.innerHeight*0.4,behavior:mfxRM()?'auto':'smooth'});
}
MAP_PANEL_TOP.push(()=>{
  const o=S.nwsOpen;if(!o)return '';if(!nwsOn()){S.nwsOpen=null;return '';}
  const by=new Map(nwsPins().map(p=>[p.k,p])),list=o.k.map(k=>by.get(k)).filter(Boolean);
  if(!list.length){S.nwsOpen=null;return '';}
  const one=(o.sel&&by.get(o.sel))||(list.length===1?list[0]:null);
  return one?nwsCard(one,list.length>1):nwsList(list);
});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="nws-"]');if(!el)return;const a=el.dataset.act,o=S.nwsOpen;if(!o)return;
  if(a==='nws-close'){S.nwsOpen=null;updateMapPanel();return;}
  if(a==='nws-pick')o.sel=el.dataset.k;
  else if(a==='nws-back')o.sel=null;
  else if(a==='nws-zoom'){const cv=document.querySelector('canvas.map-cv[data-map="main"]');if(cv&&o.c>=0){const v=viewOf('main',cv);centerMain(o.c,clamp(Math.max(v.z*2.6,NEAR_Z*0.7),1,MAX_Z));schedule(cv);}}
  updateMapPanel();const h=document.getElementById('nws-h');if(h)try{h.focus({preventScroll:true});}catch(err){}
});

/* ── lenses ── */
const LENSES=[['pol','Political'],['happy','Happiness'],['wealth','Wealth'],['mil','Military strength'],['grow','Population growth'],['endo','Endorsements'],['rel','Relations']];
const LENS_INFO={
  happy:{n:'Happiness',lo:'least happy',hi:'happiest',f:v=>String(Math.round(v))},
  wealth:{n:'Income per head',lo:'poorest',hi:'richest',f:v=>fmt0(v)},
  mil:{n:'Army',lo:'weakest',hi:'strongest',f:v=>v.toLocaleString('en-US')+(v===1?' brigade':' brigades')},
  grow:{n:'Population growth',lo:'slowest',hi:'fastest',f:v=>(v<0?'−':'+')+Math.abs(v).toFixed(2)+'% a day'},
  endo:{n:'Endorsements',lo:'fewest',hi:'most',f:v=>String(v)},
  rel:{n:'Relations',lo:'dislike you',hi:'like you',f:v=>String(v)}
};
function lensKey(){const k=mapOpt('lens','pol');return LENS_INFO[k]?k:'pol';}
const lensOn=kind=>(kind==='main'||kind==='visit')&&lensKey()!=='pol';
function relWord(v){return v>=80?'Firm friends':v>=60?'Warm':v>=40?'Neutral':v>=20?'Cool':'Hostile';}
/* how much a nation likes you, 0 to 100 round a neutral 50: the affinity the game uses for alliances
   (political distance, your cabinet, and for a computer nation the goodwill your choices have earned),
   plus, for a player, the goodwill their own record holds towards you */
function relScore(x){const me=S.nation;if(!me||!x||x.me)return null;let v=affinity(x.n,me);if(!x.npc)v+=clamp(gwOf(x.n,myId()),-20,20);return clamp(Math.round(v),0,100);}
let lensMemo={k:'',T:null,v:null};
function lensInfo(T,lk){
  lk=lk||lensKey();const now=Date.now();
  const k=lk+'|'+Math.floor(now/60000)+'|'+myId()+'|'+npcRev+'|'+T.list.map(x=>x.id+':'+((x.n&&x.n.updatedAt)||0)).join(',');
  if(lensMemo.k===k&&lensMemo.T===T)return lensMemo.v;
  /* cls: the armies the reader may not see (armyHid, bug VIT-P7R4W): no figure, no rank, and no part in the five steps */
  const v=new Map(),cls=new Set();let asm=null,del=null;
  if(lk==='endo'){try{asm=asmState(now);del=asm.D?asm.D.id:null;}catch(e){}}
  for(const x of T.list){let r=null;try{
    if(lk==='happy')r=x.n.s.happy;
    else if(lk==='wealth')r=avgIncome(x.n,x.id);
    else if(lk==='mil'){if(armyHid(x,now))cls.add(x.id);else r=brigades(x.n);}
    else if(lk==='grow'){const p=popNow(x.n,now);r=p>0?totalGrowth(x.n)/p*100:0;}
    else if(lk==='endo'){if(!x.npc&&asm){const o=asm.DD.info.get(x.id);r=o?o.k:null;}}
    else if(lk==='rel')r=relScore(x);
  }catch(e){r=null;}v.set(x.id,typeof r==='number'&&isFinite(r)?r:null);}
  const vals=[...v.values()].filter(q=>q!=null),min=vals.length?Math.min(...vals):0,max=vals.length?Math.max(...vals):0,st=new Map(),rank=new Map();
  for(const [id,r] of v){
    if(r==null){st.set(id,-1);continue;}
    st.set(id,lk==='rel'?Math.min(4,Math.floor(r/20)):max-min<1e-9?2:Math.min(4,Math.floor((r-min)/(max-min)*5)));
    rank.set(id,{r:1+vals.filter(q=>q>r+1e-9).length,tie:vals.filter(q=>Math.abs(q-r)<=1e-9).length>1});
  }
  const out={lk,v,st,rank,of:vals.length,min,max,del,cls};
  lensMemo={k,T,v:out};return out;
}
/* the five colours of each lens, plus "no figure", from the stylesheet, for the current theme */
let lensPalK='',lensPal=null;
function lensColors(col){
  const key=col.sheet+col.ink;if(lensPal&&lensPalK===key)return lensPal;
  const cs=getComputedStyle(document.documentElement),C=k=>cs.getPropertyValue(k).trim(),out={};
  for(const k of Object.keys(LENS_INFO))out[k]=[1,2,3,4,5].map(i=>C('--lens-'+k+'-'+i)||col.land);
  out.na=C('--lens-na')||col.land;
  const m=/^#([0-9a-f]{6})$/i.exec(col.ink),n=m?parseInt(m[1],16):0x12292a;out.edge=`rgba(${n>>16},${(n>>8)&255},${n&255},.5)`;
  lensPal=out;lensPalK=key;return out;
}
function lensFill(T,o,kind){
  if(!lensOn(kind)||!lensPal)return null;const x=T.list[o],lk=lensKey(),I=lensInfo(T,lk),i=I.st.get(x.id);
  return i==null||i<0?lensPal.na:lensPal[lk][i];
}
MAP_TERR_COL.push((T,o,kind)=>lensFill(T,o,kind));
/* the national borders: a soft ink line under a lens, the nation's own colour otherwise */
function lensEdge(T,o,kind){return lensOn(kind)&&lensPal?lensPal.edge:T.list[o].col;}
/* unclaimed land is muted towards the plain paper, so only nations carry colour: zoomed out from a land mask
   drawn once per region and theme at 0.4 map units a pixel, closer in hex by hex */
let lensMask=null,lensMaskK='';
function lensLandMask(col){
  const k=REG.id+'|'+MAP.N+'|'+col.land+'|'+RECL.sig;if(lensMask&&lensMaskK===k)return lensMask;
  const SC=0.4,c=document.createElement('canvas');c.width=Math.ceil(MAP.W*SC);c.height=Math.ceil(MAP.H*SC);const g=c.getContext('2d');
  g.setTransform(SC,0,0,SC,0,0);g.beginPath();for(let i=0;i<MAP.N;i++)if(MAP.T[i]>=2)hexFill(g,i,HEX_R+0.5);g.fillStyle=col.land;g.fill();
  lensMask=c;lensMaskK=k;return c;
}
/* under the national fill: the lens colour, so it shows at full strength through the usual transparency */
MAP_LAYERS.push({stage:'terrain',kinds:['main','visit'],draw:M=>{
  if(!lensOn(M.kind))return;lensColors(M.col);if(M.gl)return;/* the land by WebGL has the lens in it */const g=M.g,by=new Map();
  g.globalAlpha=0.55;
  if(M.s<=0.9){g.setTransform(M.dpr,0,0,M.dpr,0,0);g.imageSmoothingEnabled=true;g.drawImage(lensLandMask(M.col),M.ox,M.oy,MAP.W*M.s,MAP.H*M.s);g.setTransform(M.dpr*M.s,0,0,M.dpr*M.s,M.dpr*M.ox,M.dpr*M.oy);}
  else{g.beginPath();for(const t of [2,3,4])for(const i of M.byT[t])if(M.T.owner[i]<0)hexFill(g,i,HEX_R+0.5);g.fillStyle=M.col.land;g.fill();}
  for(const [o,cells] of M.byO){const c=lensFill(M.T,o,M.kind);if(!c)continue;let a=by.get(c);if(!a)by.set(c,a=[]);a.push(cells);}
  g.globalAlpha=0.78;
  for(const [c,parts] of by)fillHeld(g,parts.flat(),c,HEX_R+0.5);
  g.globalAlpha=1;
}});
/* Relations: your own land is hatched */
let lensHatch=null,lensHatchK='';
MAP_LAYERS.push({stage:'land',kinds:['main','visit'],draw:M=>{
  if(!lensOn(M.kind)||lensKey()!=='rel')return;const T=M.T,mi=T.list.findIndex(x=>x.me),cells=mi>=0&&M.byO.get(mi);if(!cells)return;
  const g=M.g,d=M.dpr,k=M.col.ink+d;
  if(!lensHatch||lensHatchK!==k){const c=document.createElement('canvas'),z=Math.round(7*d);c.width=c.height=z;const q=c.getContext('2d');q.strokeStyle=M.col.ink;q.globalAlpha=0.5;q.lineWidth=1.1*d;q.beginPath();for(const o of [-z,0,z]){q.moveTo(o,z);q.lineTo(o+z,0);}q.stroke();lensHatch=c;lensHatchK=k;}
  const pat=g.createPattern(lensHatch,'repeat');if(!pat)return;try{pat.setTransform(new DOMMatrix().scale(1/(M.s*d)).translate(-M.ox*d,-M.oy*d));}catch(e){}
  g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.5);g.fillStyle=pat;g.fill();
}});
/* zoomed out, where a nation is only a few pixels across, its capital carries the lens colour as a disc */
MAP_LAYERS.push({stage:'screen',kinds:['main','visit'],draw:M=>{
  if(!lensOn(M.kind)||M.s*HEX_W>=14||!lensPal)return;const g=M.g,T=M.T,rr=clamp(11-M.s*HEX_W*0.35,6.5,9.5),rel=lensKey()==='rel';
  g.lineWidth=1.1;g.strokeStyle=lensPal.edge;
  T.list.forEach((x,i)=>{if(!T.count[i])return;const [px,py]=M.scr(x.cap);if(M.off(px,py))return;g.beginPath();g.arc(px,py,rr,0,Math.PI*2);g.fillStyle=rel&&x.me?M.col.sheet:lensFill(T,i,M.kind)||lensPal.na;g.fill();g.stroke();});
}});
/* under a lens the capitals' night lights stay off, so their warm glow cannot be read as a lens colour */
MFX_LAYERS.push({build:f=>{if(!lensOn(f.kind)||!f.lights||!f.lights.length)return;const L=[];for(let k=0;k<f.lights.length;k+=3)if(!f.lights[k+2])L.push(f.lights[k],f.lights[k+1],f.lights[k+2]);f.lights=L;},draw:()=>{}});
/* Endorsements: the Delegate is named under its capital */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!lensOn(M.kind)||lensKey()!=='endo')return;const I=lensInfo(M.T,'endo'),i=I.del!=null?M.T.byId[I.del]:undefined;if(i===undefined)return;
  const [px,py]=M.scr(M.T.list[i].cap);if(M.off(px,py))return;const g=M.g,t='DELEGATE',y=py+17;
  g.font='700 9.5px '+MAP_FONT;g.textAlign='center';g.textBaseline='alphabetic';
  const tw=g.measureText(t).width;g.globalAlpha=0.94;g.fillStyle=M.col.stamp;g.beginPath();g.rect(px-tw/2-4,y-9.5,tw+8,13);g.fill();g.globalAlpha=1;
  g.fillStyle=M.col.sheet;g.fillText(t,px,y);
}});
function lensRankText(I,id){const r=I.rank.get(id);if(!r)return '';return (r.tie?'joint ':'')+ordinal(r.r)+' of '+I.of;}
/* "Happiness 72, 3rd of 11" */
function lensLine(T,id){
  const lk=lensKey();if(lk==='pol')return '';const I=lensInfo(T,lk),L=LENS_INFO[lk],v=I.v.get(id),x=T.list[T.byId[id]];
  if(lk==='rel')return x&&x.me?'Relations: this is you':v==null?'':`Relations: ${relWord(v).toLowerCase()}, ${v} of 100${x&&tyOf(myId(),x.id,'drill')?' · ⚔️ trains with you':''}`;
  if(lk==='endo'&&v==null)return x&&x.npc?'Endorsements: none, computer nations back a player instead':'Endorsements: not an Assembly member';
  if(v==null)return I.cls&&I.cls.has(id)?`${L.n} classified`:'';
  return `${L.n} ${L.f(v)}, ${lensRankText(I,id)}${lk==='endo'&&I.del===id?' · the Delegate':''}`;
}
function lensTip(cell){
  if(!lensOn('main')||!(cell>=0))return null;const T=mapTerr('main'),o=T.owner[cell];if(!(o>=0))return null;
  return lensLine(T,T.list[o].id)||null;
}

/* the controls and the key */
function lensSwatch(k,i){return `var(--lens-${k}-${i})`;}
MAP_CONTROLS.push(()=>{
  const lk=lensKey();
  return `<div class="nws-ctl"><label class="mig-tog nws-tog" title="Pins for the day’s stories, battles, exposed spies, the Assembly vote and discoveries"><input type="checkbox" data-nws="on"${nwsOn()?' checked':''}> News</label>
    <label class="lens-pick"><span>Lens</span><select class="input lens-sel" data-lens="1" title="Tint every nation by one figure">${LENSES.map(([k,l])=>`<option value="${k}"${k===lk?' selected':''}>${l}</option>`).join('')}</select></label></div>`;
});
MAP_LEGEND.push(()=>{
  const lk=lensKey();let h='';
  if(lk==='prov')h+=prvLensKey();
  else if(lk==='dip'||lk==='ally')h+=alLensKey(lk);
  else if(lk!=='pol'){
    const T=territory(),I=lensInfo(T,lk),L=LENS_INFO[lk],bar=[1,2,3,4,5].map(i=>`<i style="background:${lensSwatch(lk,i)}"></i>`).join('');
    const ends=lk==='rel'?`<span><b>0</b> ${L.lo}</span> <span>neutral</span> <span><b>100</b> ${L.hi}</span>`:I.of?(I.max-I.min<1e-9?`<span>All ${esc(L.f(I.min))}</span>`:`<span><b>${esc(L.f(I.min))}</b> ${L.lo}</span> <span><b>${esc(L.f(I.max))}</b> ${L.hi}</span>`):'<span>No figures yet</span>';
    const sub=lk==='rel'?'How much each nation likes you':lk==='wealth'?'Average income, a head':lk==='endo'?'Endorsements in the Assembly':L.n;
    const extra=lk==='rel'?'<span class="lg"><i class="lens-you"></i>You</span>':lk==='endo'?`<span class="lg"><i style="background:var(--lens-na)"></i>Computer nations: not endorsed</span><span class="lg"><i class="lens-del">D</i>The Delegate</span>`:'';
    h+=`<div class="lens-key"><p class="lens-key-h">${esc(sub)}<span>${lk==='rel'?'five steps of 20':'five equal steps, lowest to highest'}</span></p><div class="lens-bar${lk==='rel'?' div':''}" aria-hidden="true">${bar}</div><p class="lens-ends${lk==='rel'?' three':''}">${ends}</p>${extra?`<p class="lens-extra">${extra}</p>`:''}</div>`;
  }
  if(nwsOn())h+=['news','war','spy','asm','disc','arr'].map(k=>`<span class="lg nws-lg">${nwsSvg(k,'nws-lgi'+(k==='war'?' war':''))}${{news:'Today’s story',war:'Battle, fading over a day',spy:'Spy caught',asm:'Assembly vote',disc:'Discovery',arr:'New nation or arrival'}[k]}</span>`).join('')
    +`<span class="lg nws-lg"><span class="nws-lgc" aria-hidden="true">${nwsSvg('news','nws-lgi')}<b>3</b></span>Several stories</span><span class="lg nws-lg">${nwsSvg('news','nws-lgi mine')}About you</span>`;
  return h;
});
document.addEventListener('change',e=>{
  const el=e.target;if(!el||!el.dataset)return;
  if(el.dataset.nws==='on'){if(!el.checked)S.nwsOpen=null;setMapOpt('news',!!el.checked);const b=document.querySelector('[data-nws="on"]');if(b)b.focus();}
  else if(el.dataset.lens){setMapOpt('lens',LENS_INFO[el.value]?el.value:'pol');const b=document.querySelector('[data-lens]');if(b)b.focus();}
});
/* the lens figure for the nation the side panel shows */
MAP_PANEL_TOP.push(ctx=>{
  const lk=lensKey();if(lk==='pol'||!S.nation)return '';const T=territory(),id=ctx&&ctx.sel!=null&&T.byId[ctx.sel]!==undefined?ctx.sel:myId();if(T.byId[id]===undefined)return '';
  const t=lensLine(T,id);if(!t)return '';const I=lensInfo(T,lk),i=I.st.get(id);
  return `<p class="lens-line">${lk==='rel'&&T.list[T.byId[id]].me?'<i class="lens-you"></i>':`<i style="background:${i>=0?lensSwatch(lk,i+1):'var(--lens-na)'}"></i>`}<span>${esc(t)}</span></p>`;
});

HELP_EXT.push({k:'newsmap',t:'News and lenses on the map',body:()=>`<p><b>News</b> (on by default) pins the last day’s events to the world map: the ${NWS_TOP} most important stories from the Daily Dispatch at the capital of the nation they are about, every hex taken in war on the hex itself (the crossed swords fade over 24 hours), spies caught in the act at their target’s capital, the Assembly’s current vote at the Delegate’s capital, and discoveries, new nations and arrivals where they happened. Stories about you have a green ring, and the newest pin pulses gently.</p>
  <p>Pins that would overlap merge into one with a count; zoom in to separate them. Select a pin to read the story in the side panel, with a link to the Dispatch or the right page; select anywhere else on the map to put it away.</p>
  <p>A <b>lens</b> tints every nation by one figure: happiness, wealth (average income a head), military strength (brigades), population growth (a day, as a share of the people), endorsements in the Assembly (the Delegate is named on the map) or relations. Each lens splits the range between the lowest and highest nation into five equal steps, light to dark; hover over a nation to see its figure and rank. A nation that keeps its army classified shows no figure for military strength, and the steps are drawn without it. Relations shows how much each nation likes you, from 0 to 100: violet likes you, orange does not, grey is neutral round 50. It is the affinity that decides alliances, plus the goodwill a player’s own record holds towards you. Your own land is hatched.</p>`});

/* ───────── Round 10 (G): the interplanetary endgame, the Moon and Mars ───────── */
/* One Moon and one Mars, shared by every nation of every region. A nation that completes the Lunar
   Colony wonder may land one colony on the Moon; a lunar colony of 100 million people may build a
   Starport, and a finished Starport opens Mars. Colonies start on one tile, earn expansion points from
   their people and buildings, and claim neighbouring tiles; the first claim to a tile wins.
   Scale: the Moon is 640 × 400 tiles and Mars 900 × 560, room for thousands of colonies. Terrain is a
   pure function of the tile: seeded noise plus craters, volcanoes and canyons placed by hash on grids
   and stamped chunk by chunk (32 × 32 tiles, computed lazily and cached).
   Saved field (own record only, see spNorm): n.sp = {moon:{t,c,k,b,p,pa,e,nm}, mars:{…}, tf}
     t landing time (ms), c landing tile, k claims (delta-encoded, grouped by minute, see spDecK),
     b buildings ("code cell.start.minutes" in base 36, see spDecB), p people (millions) at pa (ms),
     e expansion points earned by pa, nm the colony's name; tf the terraforming level last seen. */
const SP_CH=32,SP_TILES=300,SP_BLD=40,SP_GAP=4,SP_POP0=0.005,SP_MIN=60000;
const SPB={
  moon:{id:'moon',nm:'the Moon',Nm:'The Moon',COLS:640,ROWS:400,seed:0x51a3},
  mars:{id:'mars',nm:'Mars',Nm:'Mars',COLS:900,ROWS:560,seed:0x7e21}
};
for(const B of Object.values(SPB)){B.N=B.COLS*B.ROWS;B.W=HEX_W*B.COLS+HEX_W/2;B.H=1.5*HEX_R*(B.ROWS-1)+2*HEX_R;B.CX=Math.ceil(B.COLS/SP_CH);B.CY=Math.ceil(B.ROWS/SP_CH);B.XM=B.COLS;B.YM=(B.ROWS-1)*0.866;B.ch=new Map();}

/* geometry: odd rows sit half a tile to the right, as on the region maps */
const spX=(B,c)=>HEX_W*((c%B.COLS)+0.5*(((c/B.COLS)|0)&1))+HEX_W/2;
const spY=(B,c)=>1.5*HEX_R*((c/B.COLS)|0)+HEX_R;
const SP_DE=[[1,0],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]],SP_DO=[[1,0],[1,1],[0,1],[-1,0],[0,-1],[1,-1]];
function spNb(B,c,d){const r=(c/B.COLS)|0,q=c-r*B.COLS,D=(r&1)?SP_DO[d]:SP_DE[d],nc=q+D[0],nr=r+D[1];return nc>=0&&nc<B.COLS&&nr>=0&&nr<B.ROWS?nr*B.COLS+nc:-1;}
const spAx=(B,c)=>{const r=(c/B.COLS)|0,q=c-r*B.COLS;return [q-((r-(r&1))>>1),r];};
const spOfAx=(B,q,r)=>{if(r<0||r>=B.ROWS)return -1;const c=q+((r-(r&1))>>1);return c<0||c>=B.COLS?-1:r*B.COLS+c;};
function spDist(B,a,b){const [aq,ar]=spAx(B,a),[bq,br]=spAx(B,b),dq=aq-bq,dr=ar-br;return (Math.abs(dq)+Math.abs(dr)+Math.abs(dq+dr))/2;}
/* every tile within R of c */
function spRing(B,c,R){const [q,r]=spAx(B,c),out=[];for(let dq=-R;dq<=R;dq++)for(let dr=Math.max(-R,-dq-R);dr<=Math.min(R,-dq+R);dr++){const k=spOfAx(B,q+dq,r+dr);if(k>=0)out.push(k);}return out;}
function spCellAt(B,x,y){
  let best=-1,bd=1e18;const r0=Math.round((y-HEX_R)/(1.5*HEX_R));
  for(let r=r0-1;r<=r0+1;r++){if(r<0||r>=B.ROWS)continue;const c0=Math.round((x-HEX_W/2)/HEX_W-0.5*(r&1));
    for(let c=c0-1;c<=c0+1;c++){if(c<0||c>=B.COLS)continue;const i=r*B.COLS+c,dx=spX(B,i)-x,dy=spY(B,i)-y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=i;}}}
  return bd<=HEX_R*HEX_R*1.1?best:-1;
}
/* feature space: X along the row (half-tile offsets), Y down, one unit per tile; map units are HEX_W per unit */
const spFX=X=>HEX_W*X+HEX_W/2,spFY=Y=>HEX_W*Y+HEX_R;

/* seeded noise */
function spH(x,y,s){let h=Math.imul(x|0,0x27d4eb2d)^Math.imul((y|0)+0x3c6ef372,0x165667b1)^Math.imul(s|0,0x9e3779b1);h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return ((h^(h>>>16))>>>0)/4294967296;}
function spVN(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=spH(xi,yi,s),b=spH(xi+1,yi,s),c=spH(xi,yi+1,s),d=spH(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function spFbm(x,y,s,o){let t=0,a=0.5,f=1,n=0;for(let i=0;i<o;i++){t+=a*spVN(x*f,y*f,s+i*1013);n+=a;a*=0.5;f*=2.03;}return t/n;}
const spD=(x,y)=>Math.sqrt(x*x+y*y);
const spPick=(a,u)=>a[Math.floor(u*a.length)%a.length];

/* names: Latin for the great features, invented scholars for the craters */
const SP_SYL1=['Hev','Kas','Mor','Ost','Pel','Var','Lun','Bran','Tych','Cor','Ald','Fen','Gris','Hal','Ingr','Jor','Kel','Lom','Mar','Nor','Pras','Quil','Rhen','Sev','Tor','Ulm','Vend','Wex','Zan','Abel','Bess','Cald','Dorn','Esk','Fal','Gaud','Hors','Ivel','Lask','Mund'];
const SP_SYL2=['elin','ovar','ard','ius','ani','berg','ski','eau','ini','ton','sen','aldi','ova','emont','ich','ard','ius','ley','ström','avin','etti','ock','ander','is','ell'];
const spScholar=u=>{const a=Math.floor(u*SP_SYL1.length*SP_SYL2.length);return SP_SYL1[a%SP_SYL1.length]+SP_SYL2[Math.floor(a/SP_SYL1.length)%SP_SYL2.length];};
const SP_MARE=['Mare Concordiae','Mare Ambitionis','Mare Decretorum','Mare Suffragii','Mare Tributorum','Mare Clementiae','Mare Patientiae','Mare Silentii','Mare Fortunae','Oceanus Promissorum','Mare Taedii','Mare Comitiorum','Mare Diplomatum','Mare Gloriae','Mare Prudentiae','Mare Otii','Mare Pecuniae','Mare Memoriae','Mare Ceremoniarum','Mare Mandatorum','Mare Quietis','Mare Ignotum'];
const SP_SINUS=['Sinus Procrastinationis','Lacus Ambiguitatis','Palus Bureaucratiae','Sinus Hesitationis','Lacus Somnolentiae','Sinus Formularum','Lacus Minutorum','Palus Protocolli','Sinus Quorum','Lacus Agendae'];
const SP_MONT=['Alti','Graves','Taciti','Superbi','Obliqui','Severi','Longi','Veteres','Ferrei','Solemnes','Officiosi','Recti'];

/* ── the Moon ── terrain: 0 highlands, 1 mare, 2 crater floor, 3 crater rim, 4 mountains, 5 rille, 6 polar ice, 7 polar uplands */
const SP_MOON_T=['Highlands','Mare','Crater floor','Crater rim','Mountains','Rille','Polar ice','Polar uplands'];
/* the maria: one basin in most cells of a coarse grid, a few merged into oceans */
function spMoonBasins(B){
  if(B.basins)return B.basins;const out=[],G=128,used=new Set(),usedS=new Set();
  for(let gj=0;gj*G<B.YM;gj++)for(let gi=0;gi*G<B.XM;gi++){
    const u=spH(gi,gj,B.seed+11);if(u>0.8)continue;
    const X=(gi+0.18+0.64*spH(gi,gj,B.seed+12))*G,Y=Math.min(B.YM-40,Math.max(40,(gj+0.18+0.64*spH(gi,gj,B.seed+13))*G)),R=26+44*spH(gi,gj,B.seed+14);
    let nm;const pool=R>40?SP_MARE:SP_SINUS,set=R>40?used:usedS;for(let k=0;k<pool.length;k++){const c=pool[(Math.floor(spH(gi,gj,B.seed+15)*pool.length)+k)%pool.length];if(!set.has(c)){nm=c;set.add(c);break;}}
    const b={X,Y,R,nm,k:'mare',i:out.length,rl:[],lb:[[X,Y,R]]};
    for(let q=0;q<3;q++){const a=spH(gi*3+q,gj,B.seed+26)*6.283,d=R*(0.35+0.4*spH(gi*3+q,gj,B.seed+27)),r=R*(0.38+0.3*spH(gi*3+q,gj,B.seed+28));b.lb.push([X+Math.cos(a)*d,Y+Math.sin(a)*d,r]);}
    if(R>40){b.mt={a0:spH(gi,gj,B.seed+16)*6.283,span:2.2+1.6*spH(gi,gj,B.seed+17),nm:'Montes '+spPick(SP_MONT,spH(gi,gj,B.seed+18))};}
    /* rilles: sinuous lava channels wandering out from the basin's heart */
    const nr=R>34?1+(spH(gi,gj,B.seed+19)>0.5?1:0):0;
    for(let q=0;q<nr;q++){let x=X+(spH(gi,gj+q,B.seed+20)-0.5)*R*0.6,y=Y+(spH(gi,gj+q,B.seed+21)-0.5)*R*0.6,a=spH(gi,gj+q,B.seed+22)*6.283;const pts=[[x,y]],n=8+Math.floor(spH(gi,gj+q,B.seed+23)*10);
      for(let s=0;s<n;s++){a+=(spH(s,gi*7+gj*13+q,B.seed+24)-0.5)*0.9;x+=Math.cos(a)*3;y+=Math.sin(a)*3;pts.push([x,y]);}
      b.rl.push({pts,nm:'Rima '+spScholar(spH(gi,gj+q,B.seed+25)),w:0.75});}
    out.push(b);
  }
  return B.basins=out;
}
function spMarity(B,X,Y,coarse){const wx=X+16*(spVN(X/34,Y/34,B.seed+1)-0.5),wy=Y+16*(spVN(X/34,Y/34,B.seed+2)-0.5);let m=-1;
  for(const b of spMoonBasins(B)){if(Math.abs(wx-b.X)>b.R*1.9||Math.abs(wy-b.Y)>b.R*1.9)continue;for(const [x,y,r] of b.lb){const dx=wx-x,dy=wy-y,v=1-Math.sqrt(dx*dx+dy*dy)/r;if(v>m)m=v;}}
  return coarse?m:m+0.5*(spFbm(X/20,Y/20,B.seed+3,3)-0.5);}
/* craters on three grids: great (named, ~9-22 tiles), middling (named, 3-8) and small (unnamed) */
const SP_CR_LV=[{G:80,p:0.6,n:1,r0:9,r1:22,nm:1},{G:32,p:0.72,n:2,r0:3,r1:8,nm:1},{G:32,p:1,n:7,r0:1.1,r1:3,nm:0}];
function spCratersCell(B,lv,gi,gj){
  const ck=(lv*4096+gi)*4096+gj,C=B.crc||(B.crc=new Map()),hit=C.get(ck);if(hit)return hit;
  const L=B.crLv[lv],out=[],s=B.seed+100*lv;C.set(ck,out);
  for(let q=0;q<L.n;q++){
    const u=spH(gi*5+q,gj,s+1);if(u>L.p*(L.n>1?(q===0?1:0.75):1))continue;
    const X=(gi+spH(gi*5+q,gj,s+2))*L.G,Y=(gj+spH(gi*5+q,gj,s+3))*L.G;if(X>B.XM+2||Y>B.YM+2)continue;
    const r=L.r0+(L.r1-L.r0)*Math.pow(spH(gi*5+q,gj,s+4),1.6),age=spH(gi*5+q,gj,s+5);
    if(B.id==='moon'&&spMarity(B,X,Y)>0&&age<0.62)continue;
    if(L.r1<4&&spVN(X/70,Y/70,B.seed+8)<0.25+0.5*spH(gi*5+q,gj,s+7))continue;
    if(B.id==='mars'&&B.lowland(X,Y)&&age<0.55)continue;
    if(B.id==='mars'){const G=spMarsGeo(B);if(G.vol.some(v=>spD(v.X-X,v.Y-Y)<v.R+r)||G.can.some(cv=>X>cv.box[0]-20&&X<cv.box[2]+20&&Y>cv.box[1]-20&&Y<cv.box[3]+20&&spPolyD(X,Y,cv.pts)<cv.w1+r+1))continue;}
    out.push({X,Y,r,age,lv,nm:L.nm?spScholar(spH(gi*5+q,gj,s+6)):'',id:lv+':'+gi+':'+gj+':'+q,pk:r>=7});
  }
  return out;
}
/* craters whose rims reach the box, oldest first */
function spCratersIn(B,X0,Y0,X1,Y1){
  const out=[];
  B.crLv.forEach((L,lv)=>{const R=L.r1+1;for(let gj=Math.floor((Y0-R)/L.G);gj<=Math.floor((Y1+R)/L.G);gj++)for(let gi=Math.floor((X0-R)/L.G);gi<=Math.floor((X1+R)/L.G);gi++){if(gi<0||gj<0)continue;
    for(const c of spCratersCell(B,lv,gi,gj))if(c.X+c.r+1>=X0&&c.X-c.r-1<=X1&&c.Y+c.r+1>=Y0&&c.Y-c.r-1<=Y1)out.push(c);}});
  return out.sort((a,b)=>a.age-b.age);
}
function spSegD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;let t=L?((px-ax)*dx+(py-ay)*dy)/L:0;t=t<0?0:t>1?1:t;const ex=ax+dx*t-px,ey=ay+dy*t-py;return Math.sqrt(ex*ex+ey*ey);}
function spPolyD(px,py,pts){let d=1e9;for(let i=1;i<pts.length;i++){const v=spSegD(px,py,pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1]);if(v<d)d=v;}return d;}
const spPolyBox=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,y] of p){if(x<a)a=x;if(y<b)b=y;if(x>c)c=x;if(y>d)d=y;}return [a,b,c,d];};

/* ── Mars ── terrain: 0 plains, 1 dark plains, 2 canyon floor, 3 canyon wall, 4 volcano slope, 5 caldera,
   6 ancient riverbed, 7 polar ice, 8 crater rim, 9 crater floor, 10 southern highlands */
const SP_MARS_T=['Dusty plains','Dark plains','Canyon floor','Canyon wall','Volcano slope','Caldera','Ancient riverbed','Polar ice','Crater rim','Crater floor','Cratered highlands'];
function spMarsGeo(B){
  if(B.geo)return B.geo;
  const vol=[{X:150,Y:168,R:44,nm:'Olympus Mons',big:1},{X:228,Y:262,R:19,nm:'Mons Primus'},{X:247,Y:224,R:21,nm:'Mons Secundus'},{X:266,Y:186,R:18,nm:'Mons Tertius'},{X:688,Y:150,R:20,nm:'Mons Elysius'}];
  /* lesser volcanoes, one in some cells of a coarse grid in the north */
  for(let gj=0;gj<2;gj++)for(let gi=0;gi<6;gi++){if(spH(gi,gj,B.seed+31)>0.42)continue;const X=(gi+0.2+0.6*spH(gi,gj,B.seed+32))*150,Y=60+(gj+0.2+0.6*spH(gi,gj,B.seed+33))*90;if(vol.some(v=>Math.hypot(v.X-X,v.Y-Y)<v.R+30))continue;vol.push({X,Y,R:6+6*spH(gi,gj,B.seed+34),nm:'Tholus '+spScholar(spH(gi,gj,B.seed+35))});}
  /* the great canyon, east from the volcanic bulge, with side chasms */
  const can=[],main=[];let x=292,y=252;main.push([x,y]);for(let s=0;s<15;s++){x+=19;y+=(spH(s,1,B.seed+41)-0.45)*12;main.push([x,y]);}
  can.push({pts:main,w0:2.6,w1:7.2,nm:'Valles Longinquae',main:1});
  for(let q=0;q<4;q++){const k=2+Math.floor(spH(q,2,B.seed+42)*10),[ax,ay]=main[k],dy=(q&1?1:-1)*(9+6*spH(q,3,B.seed+43)),pts=[];let px=ax-8,py=ay+dy;for(let s=0;s<3+Math.floor(spH(q,4,B.seed+44)*3);s++){pts.push([px,py]);px+=16;py+=(spH(q,s,B.seed+45)-0.5)*6;}pts.push([px,py]);can.push({pts,w0:1.6,w1:3.2,nm:'Chasma '+spScholar(spH(q,5,B.seed+46))});}
  /* outflow channels from the canyon's mouth into the northern lowlands, and old valleys in the south */
  const riv=[],[ex,ey]=main[main.length-1];
  for(let q=0;q<3;q++){let px=ex-6+q*5,py=ey-6,a=-1.2-q*0.25;const pts=[[px,py]];for(let s=0;s<14;s++){a+=(spH(q,s,B.seed+51)-0.5)*0.7;px+=Math.cos(a)*9;py+=Math.sin(a)*9;pts.push([px,py]);}riv.push({pts,w:1.4+0.6*q%2,nm:['Vallis Pristina','Vallis Sicca','Vallis Antiqua'][q]});}
  for(let gj=0;gj<2;gj++)for(let gi=0;gi<7;gi++){if(spH(gi,gj,B.seed+52)>0.6)continue;let px=(gi+0.2+0.6*spH(gi,gj,B.seed+53))*128,py=300+gj*90+spH(gi,gj,B.seed+54)*50,a=-1.57+(spH(gi,gj,B.seed+55)-0.5)*1.2;const pts=[[px,py]];for(let s=0;s<6+Math.floor(spH(gi,gj,B.seed+56)*6);s++){a+=(spH(gi*9+s,gj,B.seed+57)-0.5)*0.9;px+=Math.cos(a)*6;py+=Math.sin(a)*6;pts.push([px,py]);}riv.push({pts,w:0.8,nm:'Vallis '+spScholar(spH(gi,gj,B.seed+58))});}
  const bas=[{X:640,Y:372,R:60,nm:'Profundum Magnum'},{X:398,Y:404,R:36,nm:'Planitia Argentea'}];
  const reg=[{X:470,Y:70,nm:'Vastitas Septentrionalis',big:1},{X:560,Y:220,nm:'Syrtis Obscura'},{X:300,Y:330,nm:'Terra Antiqua'},{X:120,Y:330,nm:'Terra Sirenum'},{X:820,Y:300,nm:'Terra Cimmeria'},{X:240,Y:200,nm:'Tharsis'},{X:450,Y:18,nm:'Planum Boreum'},{X:450,Y:470,nm:'Planum Australe'}];
  const b=x=>{x.box=spPolyBox(x.pts);return x;};can.forEach(b);riv.forEach(b);
  return B.geo={vol,can,riv,bas,reg};
}
SPB.mars.lowland=function(X,Y){return Y<150+60*(spFbm(X/70,Y/70,this.seed+61,3)-0.5)+30*Math.sin(X/143);};
SPB.moon.crLv=SP_CR_LV;
SPB.mars.crLv=[{G:100,p:0.5,n:1,r0:10,r1:20,nm:1},{G:32,p:0.75,n:2,r0:3,r1:8,nm:1},{G:32,p:1,n:6,r0:1.1,r1:2.8,nm:0}];

/* one chunk: terrain T, elevation E and a relief shade S for its 32 × 32 tiles; Mars adds the
   terraforming change of each tile (tk: 1 lake, 2 green, 3 sea, 4 melting ice; th, th2: the levels) */
function spChunk(B,ci,cj){
  const key=ci*4096+cj,hit=B.ch.get(key);if(hit)return hit;
  const M=SP_CH+2,c0=ci*SP_CH-1,r0=cj*SP_CH-1,n=M*M,T=new Uint8Array(n),E=new Float32Array(n),CR=new Float32Array(n),LW=new Uint8Array(n),XX=new Float32Array(n),YY=new Float32Array(n),moon=B.id==='moon';
  for(let j=0;j<M;j++){const r=Math.min(B.ROWS-1,Math.max(0,r0+j));for(let i=0;i<M;i++){const c=Math.min(B.COLS-1,Math.max(0,c0+i)),k=j*M+i;XX[k]=c+0.5*(r&1);YY[k]=r*0.866;}}
  const X0=XX[0]-1,X1=XX[n-1]+1,Y0=YY[0]-1,Y1=YY[n-1]+1,G=moon?null:spMarsGeo(B);
  /* the local tiles inside a box of feature space */
  const box=(x0,x1,y0,y1,f)=>{const ja=Math.max(0,Math.ceil(y0/0.866)-r0),jb=Math.min(M-1,Math.floor(y1/0.866)-r0);for(let j=ja;j<=jb;j++){const ia=Math.max(0,Math.ceil(x0-0.5)-c0),ib=Math.min(M-1,Math.floor(x1)-c0);for(let i=ia;i<=ib;i++)f(j*M+i);}};
  /* base: maria and highlands, or lowlands, highlands and dark plains */
  for(let k=0;k<n;k++){const X=XX[k],Y=YY[k];
    if(moon){const m=spMarity(B,X,Y),h=spFbm(X/38,Y/38,B.seed+5,3);if(m>0){T[k]=1;E[k]=-34+18*(h-0.5)-Math.min(12,m*20);}else{T[k]=0;E[k]=24+70*(h-0.5)+Math.min(0,m)*-10;}}
    else{const h=spFbm(X/42,Y/42,B.seed+7,4),low=B.lowland(X,Y);LW[k]=low?1:0;if(low){T[k]=Y>90&&spFbm(X/30,Y/30,B.seed+9,3)>0.64?1:0;E[k]=-52+40*(h-0.5);}else{T[k]=Y>160&&Y<300&&spFbm(X/26,Y/26,B.seed+9,3)>0.66?1:10;E[k]=26+60*(h-0.5);}
      const d=spD(X-240,Y-215);if(d<170)E[k]+=40*(1-d/170);}
  }
  /* Mars: basins, volcanoes, the canyon and the riverbeds */
  if(!moon){
    for(const b of G.bas){if(b.X+b.R+4<X0||b.X-b.R-4>X1||b.Y+b.R+4<Y0||b.Y-b.R-4>Y1)continue;
      box(b.X-b.R-3,b.X+b.R+3,b.Y-b.R-3,b.Y+b.R+3,k=>{const d=spD(XX[k]-b.X,YY[k]-b.Y);if(d<b.R-1.5){T[k]=9;CR[k]=99;E[k]=-90+30*(d/b.R);}else if(d<b.R+2.5){T[k]=8;E[k]=Math.max(E[k],30);}});}
    for(const v of G.vol){if(v.X+v.R<X0||v.X-v.R>X1||v.Y+v.R<Y0||v.Y-v.R>Y1)continue;const cr=Math.max(2.2,v.R*0.12);
      box(v.X-v.R-1,v.X+v.R+1,v.Y-v.R-1,v.Y+v.R+1,k=>{const d=spD(XX[k]-v.X,YY[k]-v.Y);if(d>=v.R)return;T[k]=d<cr?5:v.big&&d>v.R-1.3?3:4;E[k]=Math.max(E[k],(v.big?150:80)*Math.pow(1-d/v.R,0.6)+(d<cr?-20:0));});}
    for(const cv of G.can){const [a,b,c,d]=cv.box;if(c+cv.w1+2<X0||a-cv.w1-2>X1||d+cv.w1+2<Y0||b-cv.w1-2>Y1)continue;const L=cv.pts.length;
      for(let k=0;k<n;k++){const X=XX[k],Y=YY[k];let best=1e9,tb=0;for(let s=1;s<L;s++){const p=cv.pts[s-1],q=cv.pts[s],dd=spSegD(X,Y,p[0],p[1],q[0],q[1]);if(dd<best){best=dd;tb=(s-0.5)/(L-1);}}
        const w=cv.w0+(cv.w1-cv.w0)*Math.sin(Math.PI*Math.min(1,tb*1.15))+1.2*(spVN(X/6,Y/6,B.seed+71)-0.5);
        if(best<w-1.1){T[k]=2;E[k]=-95+10*(best/w);}else if(best<w+0.9){if(T[k]!==2){T[k]=3;E[k]=-40;}}}}
    for(const rv of G.riv){const [a,b,c,d]=rv.box;if(c+3<X0||a-3>X1||d+3<Y0||b-3>Y1)continue;
      for(let k=0;k<n;k++){if(T[k]>1&&T[k]!==10)continue;const dd=spPolyD(XX[k],YY[k],rv.pts);if(dd<rv.w){T[k]=6;E[k]-=14;}}}
  }else{
    /* Moon: mountain arcs on the rims of the great basins, and rilles across the maria */
    for(const b of spMoonBasins(B)){
      if(b.mt)box(b.X-b.R-5,b.X+b.R+5,b.Y-b.R-5,b.Y+b.R+5,k=>{const dx=XX[k]-b.X,dy=YY[k]-b.Y,d=Math.sqrt(dx*dx+dy*dy);if(d<b.R*0.98||d>b.R*0.98+4)return;
        let a=Math.atan2(dy,dx)-b.mt.a0;a=((a%6.283)+6.283)%6.283;if(a>b.mt.span)return;if(spFbm(XX[k]/7,YY[k]/7,B.seed+81,2)<0.47)return;T[k]=4;E[k]=Math.max(E[k],70+30*spVN(XX[k]/3,YY[k]/3,B.seed+82));});
      for(const rl of b.rl){const bx=rl.box||(rl.box=spPolyBox(rl.pts));if(bx[2]+2<X0||bx[0]-2>X1||bx[3]+2<Y0||bx[1]-2>Y1)continue;
        for(let k=0;k<n;k++){if(T[k]!==1)continue;if(spPolyD(XX[k],YY[k],rl.pts)<rl.w){T[k]=5;E[k]-=16;}}}
    }
  }
  /* craters, oldest first so the young ones cut the old */
  for(const cr of spCratersIn(B,X0,Y0,X1,Y1)){const R=cr.r,y0=cr.Y-R-1.2,y1=cr.Y+R+1.2,x0=cr.X-R-1.2,x1=cr.X+R+1.2,flo=moon?2:9,rim=moon?3:8;
    box(x0,x1,y0,y1,k=>{if(!moon&&T[k]>=2&&T[k]<=5)return;const d=spD(XX[k]-cr.X,YY[k]-cr.Y);
      if(d<R-0.55){T[k]=cr.pk&&d<1.15?4:flo;CR[k]=R;E[k]=cr.pk&&d<1.15?E[k]+10:Math.min(E[k],0)-18-R*2.2+6*(d/R);}
      else if(d<R+0.65){T[k]=rim;E[k]=Math.max(E[k],0)+16+R*1.2;}});}
  /* the poles */
  for(let k=0;k<n;k++){const Y=YY[k],X=XX[k];if(Y>42&&B.YM-Y>42)continue;
    if(moon){const pol=Math.min(Y,B.YM-Y)<16+8*spFbm(X/20,Y/20,B.seed+91,2);if(pol){if(T[k]===2)T[k]=6;else if(T[k]===0||T[k]===1)T[k]=7;}}
    else{const e=Math.min(Y-(10+12*spFbm(X/25,Y/25,B.seed+93,3)),(B.YM-16-14*spFbm(X/25,Y/25,B.seed+94,3))-Y);if(e<0){T[k]=7;E[k]=Math.max(E[k],10);}}}
  /* the core tiles, with a relief shade lit from the north-west */
  const N=SP_CH*SP_CH,cT=new Uint8Array(N),cE=new Int8Array(N),cS=new Int8Array(N),cid=new Int32Array(N);
  for(let j=0;j<SP_CH;j++)for(let i=0;i<SP_CH;i++){const k=(j+1)*M+i+1,o=j*SP_CH+i,r=cj*SP_CH+j,c=ci*SP_CH+i;
    cid[o]=r<B.ROWS&&c<B.COLS?r*B.COLS+c:-1;cT[o]=T[k];cE[o]=Math.max(-127,Math.min(127,Math.round(E[k])));
    const nw=(r&1)?k-M:k-M-1,w=k-1;cS[o]=Math.max(-127,Math.min(127,Math.round(((E[k]-E[nw])*1.6+(E[k]-E[w])*0.9)*(moon?1:2.4))));}
  const out={T:cT,E:cE,S:cS,id:cid,ci,cj};
  if(!moon){const tk=new Uint8Array(N),th=new Uint8Array(N).fill(255),th2=new Uint8Array(N).fill(255);
    for(let j=0;j<SP_CH;j++)for(let i=0;i<SP_CH;i++){const o=j*SP_CH+i,k=(j+1)*M+i+1,t=cT[o],e=(cE[o]+127)/254,X=XX[k],Y=YY[k],pv=spVN(X/9,Y/9,B.seed+98),jj=spH(o,ci*977+cj,B.seed+97);let a=-1,b=-1,kk=0;
      if(t===9&&CR[k]>=50){kk=3;a=0.56+0.2*e+0.04*jj;}
      else if((t===9&&CR[k]>=5)||t===6){kk=1;a=0.06+0.14*e+0.06*pv;}
      else if(t===2){kk=3;a=0.66+0.1*pv;}
      else if(t===0||t===1||t===10||t===9){kk=2;a=LW[k]?0.44+0.5*Math.max(0,e-0.2)+0.2*(pv-0.5):0.56+1.0*Math.max(0,e-0.25)+0.24*(pv-0.5);if(LW[k]&&(t===0||t===1))b=0.74+1.7*Math.max(0,e-0.2)+0.06*(pv-0.5);}
      else if(t===4&&e<0.62){kk=2;a=0.78+0.3*e;}
      else if(t===7){kk=4;const d=Math.min(Y,B.YM-Y)/28;a=0.3+0.65*d*d+0.05*jj;}
      tk[o]=kk;if(a>=0&&a<1)th[o]=Math.round(Math.max(0,a)*254);if(b>=0&&b<1)th2[o]=Math.round(b*254);}
    out.tk=tk;out.th=th;out.th2=th2;}
  B.ch.set(key,out);return out;
}
/* one tile's terrain, elevation and shade */
function spTile(B,c){const r=(c/B.COLS)|0,q=c-r*B.COLS,K=spChunk(B,(q/SP_CH)|0,(r/SP_CH)|0);return [K,(r%SP_CH)*SP_CH+q%SP_CH];}
function spT(B,c){if(!(c>=0&&c<B.N))return -1;const [K,o]=spTile(B,c);return K.T[o];}
function spTName(B,c){const t=spT(B,c);return t<0?'':(B.id==='moon'?SP_MOON_T:SP_MARS_T)[t];}
/* landing rules: never on a crater rim, a volcano or a canyon wall */
function spNoLand(B,t){return B.id==='moon'?(t===3||t===4):(t===3||t===4||t===5||t===8);}

/* ── the colony buildings ── cost from the home stockpile, plus shipping (oil) and transit time */
const SP_SHIP={moon:{oil:200,h:6},mars:{oil:90,h:18}};
const SP_BLDS={
  moon:{
    hd:{n:'Habitat Dome',d:'Room for 1.2 million more people (1.6 million in a rille’s lava tube).',cost:{food:208,iron:640,goods:300},h:16,cap:1.2,capT:{5:1.6},ic:'dome'},
    rs:{n:'Regolith Smelter',d:'Iron +4 a day at home once the colony has 20 million people (1.6 at first). Up to eight per colony.',cost:{goods:250,food:150},h:12,inc:{iron:4},no:[6],max:8,ic:'chimney'},
    he:{n:'Helium-3 Extractor',d:'Oil +5 a day at home once the colony has 20 million people (2 at first): a clean fuel, mined from the maria. Up to eight per colony.',cost:{iron:350,goods:200},h:16,inc:{oil:5},on:[1,5],max:8,ic:'derrick'},
    im:{n:'Ice Mine',d:'Water from a crater that never sees the Sun: growth +0.1 a day and room for 0.4 million.',cost:{iron:500,oil:250,goods:300},h:24,gr:0.1,cap:0.4,on:[6],ic:'ice'},
    ox:{n:'Oxygen Plant',d:'Bakes oxygen out of the basalt of the maria: growth +0.08 a day and room for 0.3 million. Up to four per colony.',cost:{food:66,iron:400,oil:87,goods:250},h:20,gr:0.08,cap:0.3,on:[1,5],max:4,ic:'oxy'},
    hf:{n:'Hydroponic Farm',d:'Food +4 a day at home once the colony has 20 million people (1.6 at first), grown under lamps. Up to eight per colony.',cost:{food:41,iron:300,goods:200},h:14,inc:{food:4},no:[6],max:8,ic:'greenhouse'},
    sa:{n:'Solar Array',d:'Expansion points +0.5 a day (+1 on the polar uplands, where the Sun never sets).',cost:{iron:800,goods:200},h:10,ep:0.5,epT:{7:1},ic:'solar'},
    rp:{n:'Regolith Printer',d:'Prints walls out of moon dust: every building and upgrade in this colony costs a quarter less iron and goes up a quarter faster.',cost:{iron:800,goods:500},h:30,one:1,no:[6],nu:1,ic:'printer'},
    md:{n:'Mass Driver',d:'Halves the shipping cost and time of everything you build here, and ships goods home: +3 a day once the colony has 20 million people.',cost:{iron:1000,goods:600},h:36,inc:{goods:3},one:1,ic:'rail'},
    ob:{n:'Observatory',d:'Science +3 and Culture +1 at home when completed. The far side is wonderfully quiet.',cost:{goods:600,iron:300},h:24,once:{sci:3,culture:1},one:1,nu:1,ic:'dish'},
    eh:{n:'Earthrise Hotel',d:'Tourism +2 and Happiness +1 at home when completed. Every room looks out on the Earth rising.',cost:{goods:700,iron:350},h:24,once:{tour:2,happy:1},one:1,no:[6],nu:1,ic:'hotel'},
    fr:{n:'Fusion Reactor',d:'Burns the colony’s Helium-3: expansion points +1.5 a day and room for 1 million more. Needs three Helium-3 Extractors running and 50 million people.',cost:{iron:2000,oil:500,goods:1500},h:48,ep:1.5,cap:1,one:1,req:50,need:{he:3},no:[6],ic:'reactor'},
    sp:{n:'Starport',d:'Opens Mars when completed. Needs 75 million people on the Moon.',cost:{iron:1500,oil:750,goods:1500},h:48,one:1,req:75,on:[0,1,2],nu:1,ic:'rocket'}
  },
  mars:{
    pt:{n:'Pressurised Township',d:'Room for 1.2 million more people (1.6 million on a canyon floor, out of the wind).',cost:{iron:100,goods:70},h:22,cap:1.2,capT:{2:1.6},ic:'dome'},
    gf:{n:'Greenhouse Farms',d:'Growth +0.08 a day and room for 0.3 million.',cost:{food:80,goods:40},h:16,gr:0.08,cap:0.3,on:[0,1,6,9],ic:'greenhouse'},
    cm:{n:'Canyon Mine',d:'Iron +6 a day at home once the colony has 20 million people (2.4 at first), from the walls of the great canyons. Up to eight per colony.',cost:{goods:60,food:30},h:18,inc:{iron:6},on:[2,3],max:8,ic:'headframe'},
    iq:{n:'Polar Ice Quarry',d:'Growth +0.08 a day and room for 0.3 million, cut from the polar cap.',cost:{iron:90,goods:50},h:24,gr:0.08,cap:0.3,on:[7],ic:'ice'},
    dt:{n:'Dust Turbines',d:'Expansion points +0.5 a day. The storms have to be good for something.',cost:{iron:60,goods:40},h:12,ep:0.5,ic:'turbine'},
    te:{n:'Terraforming Engine',d:'Warms and wets the whole planet, for every nation, and its workers’ quarters make room for 0.5 million more in your colony. Up to four per colony.',cost:{iron:300,goods:300,oil:150},h:72,tf:1,cap:0.5,max:4,nu:1,ic:'engine'},
    os:{n:'Olympus Spaceport',d:'Halves the shipping cost and time of everything you build on Mars, and goods +5 a day at home once the colony has 20 million people.',cost:{iron:250,goods:250,oil:100},h:60,inc:{goods:5},one:1,on:[4],ic:'rocket'}
  }
};
const SP_CAP={moon:[0.2,0.32,0.26,0.1,0.06,0.45,0.12,0.14],mars:[0.22,0.25,0.28,0.08,0.1,0.05,0.3,0.1,0.1,0.22,0.16]};
const SP_R0={moon:0.5,mars:0.4},SP_GRMAX=2,SP_EP0=0.3,SP_EPP=0.17,SP_EPB=8,SP_TF_DAYS=360,SP_TF_MAX=4,SP_MILES=[1,10,100];
const SP_CODES={moon:Object.keys(SP_BLDS.moon),mars:Object.keys(SP_BLDS.mars)};
/* a kind of building this page does not know is a newer build's. It is kept as it stands (code, tile, times), does nothing
   here and is never offered, and the page asks whether a newer build is out. Until 22 December 2026 one unknown code made
   all the buildings unreadable, and spNorm dropped the colony with them: a tab from before the five new Moon buildings
   saved its nation without its colony (VIT-LPG31; functions/space-keep.js). Not enumerable, so no list of kinds counts it */
function spKind(id,k){
  const T=SP_BLDS[id];if(!T[k]){Object.defineProperty(T,k,{value:{n:'Building from a newer version',d:'This page is older than the building. It is safe, and shows once the page has loaded the new version of Edictum.',cost:{},h:0,nu:1,nw:1,ic:'crate'}});
    try{window.__edictum.checkVersion();}catch(e){}}
  return T[k];
}
/* moving, levels and the build queue (20 Dec 2026): a colony packs up and moves at SP_MV_HEX minutes a tile (region
   time), SP_MV_OIL oil a tile from the home stockpile (half with a Mass Driver or the Olympus Spaceport), once in
   SP_MV_CD; its buildings travel as crates and unpack in SP_UNPACK minutes on a tile they fit. A building rises to level
   III (SP_LV_MAX); each level adds half of its first level's effect (spLvM) and costs SP_UPF times the building's price.
   Building work (new buildings and upgrades, not unpacking) runs two at a time (SP_SLOTS) from a queue of SP_QUEUE. */
const SP_MV_HEX=5,SP_MV_OIL=10,SP_MV_CD=7*DAY,SP_UNPACK=20,SP_LV_MAX=3,SP_UPF=[0,1,1.5,2],SP_SLOTS=2,SP_QUEUE=8;
const spLvM=L=>1+0.5*((L||1)-1);
/* the level of a building at time t: one more for each of its upgrades finished by then */
const spLvAt=(b,t)=>Math.min(SP_LV_MAX,1+(b&&b.u?b.u.filter(x=>x.d<=t).length:0));
/* a building that was unpacked from a crate (its "construction" is the unpacking, never shorter for a real build) */
const spUnpk=b=>!!b&&b.dm<=SP_UNPACK;
/* when a colony (or an outpost) takes its tile in the shared replay: at landing, or when it left for its new site */
const spLandT=o=>o&&o.mv&&o.mv.t>0?o.mv.t:o.t;

/* ── the claims string ── groups "<minutes since the previous group, base 36>:<tiles>" joined by '.'; each tile
   is one character for a step of up to 3 in axial q and r from the previous tile (the landing tile first), or
   '~' and four base-36 digits for a jump. A 300-tile colony fits in about one kilobyte. */
const SP_A='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLM',SP_AI={};for(let i=0;i<SP_A.length;i++)SP_AI[SP_A[i]]=i;
function spEncK(B,land,groups){
  const out=[];let pm=0,prev=land;
  for(const g of groups){const gm=Math.floor(g.m);let s=Math.max(0,gm-pm).toString(36)+':';pm=Math.max(pm,gm);
    for(const c of g.cells){const [aq,ar]=spAx(B,prev),[bq,br]=spAx(B,c),dq=bq-aq,dr=br-ar;
      s+=Math.abs(dq)<=3&&Math.abs(dr)<=3?SP_A[(dq+3)*7+dr+3]:'~'+c.toString(36).padStart(4,'0');prev=c;}
    out.push(s);}
  return out.join('.');
}
const SP_DK=new Map();
/* → {cells, mins (minutes after landing), gm (group start index)} or null when malformed */
function spDecK(B,land,k){
  const key=B.id+land+'|'+k,hit=SP_DK.get(key);if(hit!==undefined)return hit;
  let res=null;
  try{
    const cells=[],mins=[],gs=[];let m=0,prev=land,ok=true;
    if(k)for(const g of k.split('.')){const i=g.indexOf(':');if(i<1||i>6||i===g.length-1){ok=false;break;}const dm=parseInt(g.slice(0,i),36);if(!(dm>=0)){ok=false;break;}m+=dm;gs.push(cells.length);
      for(let j=i+1;j<g.length;){let c;if(g[j]==='~'){c=parseInt(g.slice(j+1,j+5),36);if(!(/^[0-9a-z]{4}$/.test(g.slice(j+1,j+5)))||!(c>=0&&c<B.N)){ok=false;break;}j+=5;}
        else{const v=SP_AI[g[j]];if(v===undefined){ok=false;break;}const [q,r]=spAx(B,prev);c=spOfAx(B,q+Math.floor(v/7)-3,r+v%7-3);if(c<0){ok=false;break;}j++;}
        cells.push(c);mins.push(m);prev=c;if(cells.length>SP_TILES+20){ok=false;break;}}
      if(!ok)break;}
    if(ok)res={cells,mins,gs};
  }catch(e){res=null;}
  if(SP_DK.size>8000)SP_DK.clear();SP_DK.set(key,res);return res;
}
/* buildings: "<code><tile>.<start>.<minutes>" in base 36, joined by ','; start in minutes after landing */
function spEncB(list){return list.map(b=>b.k+b.c.toString(36)+'.'+b.sm.toString(36)+'.'+b.dm.toString(36)).join(',');}
const SP_DB=new Map();
function spDecB(B,t,s){
  const key=B.id+t+'|'+s,hit=SP_DB.get(key);if(hit!==undefined)return hit;let res=[];
  if(s)for(const e of s.split(',')){const m=/^([a-z]{2})([0-9a-z]{1,5})\.([0-9a-z]{1,5})\.([0-9a-z]{1,4})$/.exec(e);if(!m||!spKind(B.id,m[1])){res=null;break;}
    const c=parseInt(m[2],36),sm=parseInt(m[3],36),dm=parseInt(m[4],36);if(!(c<B.N)||dm<1){res=null;break;}res.push({k:m[1],c,sm,dm,s:t+regMs(sm*SP_MIN),d:t+regMs((sm+dm)*SP_MIN)});if(res.length>SP_BLD){res=null;break;}}
  if(SP_DB.size>8000)SP_DB.clear();SP_DB.set(key,res);return res;
}
/* upgrades (field u, apart from b so that a page built before levels still reads b): "<tile>.<start>.<minutes>" in base
   36, joined by ','; each entry raises the building on that tile by one level when it ends. Start in minutes after
   landing, as in b. → [{c,sm,dm,s,d}] or null when malformed */
function spEncU(list){return list.map(x=>x.c.toString(36)+'.'+x.sm.toString(36)+'.'+x.dm.toString(36)).join(',');}
const SP_DU=new Map();
function spDecU(B,t,s){
  const key=B.id+t+'|'+s,hit=SP_DU.get(key);if(hit!==undefined)return hit;let res=[];
  if(s)for(const e of s.split(',')){const m=/^([0-9a-z]{1,5})\.([0-9a-z]{1,5})\.([0-9a-z]{1,4})$/.exec(e);if(!m){res=null;break;}
    const c=parseInt(m[1],36),sm=parseInt(m[2],36),dm=parseInt(m[3],36);if(!(c<B.N)||dm<1){res=null;break;}res.push({c,sm,dm,s:t+regMs(sm*SP_MIN),d:t+regMs((sm+dm)*SP_MIN)});if(res.length>SP_BLD*(SP_LV_MAX-1)){res=null;break;}}
  if(SP_DU.size>8000)SP_DU.clear();SP_DU.set(key,res);return res;
}
/* crates (field cr): the buildings of a colony that moved, packed, "<code><level>" joined by ',' → [{k,l}] or null */
const spEncCr=list=>list.map(x=>x.k+x.l).join(',');
function spDecCr(B,s){if(!s)return [];const out=[];for(const e of s.split(',')){const m=/^([a-z]{2})([1-3])$/.exec(e);if(!m||!spKind(B.id,m[1]))return null;out.push({k:m[1],l:+m[2]});}return out.length>SP_BLD?null:out;}
/* a move (field mv): t left (ms), a arrives (ms), f the tile it left from (for the route on the map), s when the trip
   began (t, or the first leg when it turned back), n moves so far, x the longest in tiles, r 1 when it turned back */
function spNormMv(m,B,o,now){
  const fin=v=>typeof v==='number'&&isFinite(v);if(!m||typeof m!=='object'||Array.isArray(m))return null;
  if(!fin(m.t)||!fin(m.a)||m.t<o.t||m.t>now+DAY||m.a<m.t||m.a>m.t+400*DAY||!Number.isInteger(m.f)||m.f<0||m.f>=B.N)return null;
  const r={t:m.t,a:m.a,f:m.f,s:fin(m.s)&&m.s>=o.t&&m.s<=m.t?m.s:m.t,n:Number.isInteger(m.n)&&m.n>0?Math.min(m.n,1e4):1,x:Number.isInteger(m.x)&&m.x>=0?Math.min(m.x,4000):0};if(m.r===1)r.r=1;return r;
}
/* the outpost's building kinds; a colony's buildings send home a share of their output that grows with its people:
   SP_INC_MIN at first (and always at an outpost), all of it from SP_INC_FULL million */
const SP_OP_K=['rs','he'],SP_INC_MIN=0.4,SP_INC_FULL=20;
const spIncF=P=>SP_INC_MIN+(1-SP_INC_MIN)*Math.max(0,Math.min(1,(P||0)/SP_INC_FULL));
/* the fields of a colony this build reads (op is an outpost's mark, never a colony's). Any other is a newer build's: kept
   as it is, SP_FWD characters in all, so that a save from this page does not wipe it */
const SP_KEYS=new Set(['t','c','k','b','p','pa','e','nm','ml','ld','lp','u','cr','mv','op']),SP_FWD=4000;
function spFwd(o,r){let z=0;for(const k of Object.keys(o)){if(SP_KEYS.has(k)||!/^[a-z][a-z0-9]{0,7}$/i.test(k))continue;const s=JSON.stringify(o[k]);if(s===undefined||(z+=s.length)>SP_FWD)continue;r[k]=JSON.parse(s);}}
/* the saved field, checked: anything malformed in one body drops that body */
function spNorm(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;
  const out={},now=Date.now(),fin=v=>typeof v==='number'&&isFinite(v);
  for(const id of ['moon','mars']){const o=d[id],B=SPB[id];if(!o||typeof o!=='object')continue;
    if(!fin(o.t)||o.t<1.75e12||o.t>now+DAY||!Number.isInteger(o.c)||o.c<0||o.c>=B.N)continue;
    const k=typeof o.k==='string'&&o.k.length<=3600&&/^[0-9a-zA-M.:~]*$/.test(o.k)?o.k:null,b=typeof o.b==='string'&&o.b.length<=1200&&/^[0-9a-z.,]*$/.test(o.b)?o.b:null;
    if(k===null||b===null||!spDecK(B,o.c,k)||!spDecB(B,o.t,b))continue;
    const r={t:o.t,c:o.c,k,b,p:fin(o.p)?clamp(o.p,0,1e5):SP_POP0,pa:fin(o.pa)&&o.pa>=o.t&&o.pa<=now+DAY?o.pa:o.t,e:fin(o.e)?clamp(o.e,0,1e5):0};
    if(typeof o.nm==='string'&&o.nm.trim())r.nm=o.nm.replace(/\s+/g,' ').trim().slice(0,32);
    if(Array.isArray(o.ml))r.ml=o.ml.slice(0,SP_MILES.length).map(v=>fin(v)&&v>=o.t&&v<=now+DAY?v:0);
    /* ld: when the crew landed, for a colony that opened at its outpost (t stays the outpost's); lp: the people at home then */
    if(fin(o.ld)&&o.ld>=o.t&&o.ld<=now+DAY)r.ld=o.ld;if(fin(o.lp)&&o.lp>0)r.lp=Math.min(1e7,o.lp);
    /* levels, crates and the latest move: each dropped alone when malformed, never the colony */
    if(typeof o.u==='string'&&o.u&&o.u.length<=2400&&/^[0-9a-z.,]*$/.test(o.u)&&spDecU(B,o.t,o.u))r.u=o.u;
    if(typeof o.cr==='string'&&o.cr&&o.cr.length<=200&&spDecCr(B,o.cr))r.cr=o.cr;
    {const m=spNormMv(o.mv,B,o,now);if(m)r.mv=m;}
    spFwd(o,r);out[id]=r;}
  if(fin(d.tf))out.tf=clamp(d.tf,0,1);
  {const op=d.op,B=SPB.moon;if(!out.moon&&op&&typeof op==='object'&&!Array.isArray(op)&&fin(op.t)&&op.t>=1.75e12&&op.t<=now+DAY&&Number.isInteger(op.c)&&op.c>=0&&op.c<B.N){
    const b=typeof op.b==='string'&&op.b.length<=40&&/^[0-9a-z.,]*$/.test(op.b)?op.b:'',bl=b?spDecB(B,op.t,b):[];out.op={t:op.t,c:op.c,b:bl&&bl.length<=1&&bl.every(x=>SP_OP_K.includes(x.k))?b:''};
    const m=spNormMv(op.mv,B,op,now);if(m)out.op.mv=m;}}
  return out.moon||out.mars||out.tf||out.op?out:null;
}
NORM_HOOKS.push((n,d)=>{const v=spNorm(d&&d.sp);if(v)n.sp=v;else delete n.sp;});
/* the shared snapshot keeps every region's space data (called for each record in connect()) */
function spKeep(a,raw){
  if(!a||!raw||!raw.sp)return;const v=spNorm(raw.sp);if(!v)return;a.sp=v;
  try{a.col=nationColor(raw);}catch(e){a.col='#57A6DE';}
  try{a.fl=Array.isArray(raw.flag&&raw.flag.c)?raw.flag.c.slice(0,3).map(c=>safeColor(c,'#888888')):[];}catch(e){a.fl=[];}
  a.pt=typeof raw.pretitle==='string'?raw.pretitle.slice(0,40):'';
}

/* ── one colony ── decoded from a record's body data, memoised */
const SP_CM=new Map();
function spColony(B,o,tf){
  if(!o)return null;tf=B.id==='mars'&&tf>0?tf:0;const mv=o.mv||null,key=B.id+o.t+'|'+o.c+'|'+o.k+'|'+o.b+'|'+o.p+'|'+o.pa+'|'+o.e+'|'+tf+(o.op?'|op':'')+'|'+(o.u||'')+'|'+(o.cr||'')+(mv?'|'+mv.t+'|'+mv.a+'|'+mv.f+'|'+mv.n+'|'+mv.x:''),hit=SP_CM.get(key);if(hit)return hit;
  const K=spDecK(B,o.c,o.k),bl0=spDecB(B,o.t,o.b);if(!K||!bl0)return null;
  /* each building with its own upgrades (by tile), oldest first. One that began before its building did was raised on a
     building demolished since, and never lifts the next one on that tile */
  const ups=(o.u&&spDecU(B,o.t,o.u))||[],cr=(o.cr&&spDecCr(B,o.cr))||[];
  const bl=ups.length?bl0.map(b=>{const u=ups.filter(x=>x.c===b.c&&x.sm>=b.sm).sort((a,c)=>a.d-c.d).slice(0,SP_LV_MAX-1);return u.length?Object.assign({},b,{u}):b;}):bl0;
  const col={B,o,t:o.t,c:o.c,cells:[o.c].concat(K.cells),ct:[spLandT(o)].concat(K.mins.map(m=>o.t+regMs(m*SP_MIN))),blds:bl,p:o.p,pa:o.pa,e:o.e,tf,nm:o.nm||'',op:!!o.op,cr,mv};
  if(SP_CM.size>6000)SP_CM.clear();SP_CM.set(key,col);return col;
}
/* a colony (or an outpost) on its way to a new site at time t */
const spMoving=(col,t)=>!!(col&&col.mv&&col.mv.a>(t||Date.now()));
/* capacity, growth and expansion-point rate at time t, from the record alone (every viewer agrees) */
function spState(col,t){
  const B=col.B,D=SP_BLDS[B.id],cap=SP_CAP[B.id],tfm=B.id==='mars'?1+1.5*col.tf:1;let K=0.05,gr=0,ep=SP_EP0,eb=0;
  if(!col.cv)col.cv=col.cells.map(c=>cap[spT(B,c)]||0.1);
  for(let i=0;i<col.cells.length;i++)if(col.ct[i]<=t)K+=col.cv[i]*tfm;
  for(const b of col.blds){if(b.d>t)continue;const d=D[b.k],tt=spT(B,b.c),m=b.u?spLvM(spLvAt(b,t)):1;if(d.cap)K+=((d.capT&&d.capT[tt])||d.cap)*m;if(d.gr)gr+=d.gr*m;if(d.ep&&eb<SP_EPB){ep+=((d.epT&&d.epT[tt])||d.ep)*m;eb++;}}
  return {K,r:SP_R0[B.id]+Math.min(gr,SP_GRMAX*0.1),ep};
}
/* the times after pa at which capacity or growth change (claims, buildings and upgrades finishing) */
function spSteps(col,t1){const s=new Set();for(const t of col.ct)if(t>col.pa&&t<t1)s.add(t);for(const b of col.blds){if(b.d>col.pa&&b.d<t1)s.add(b.d);if(b.u)for(const x of b.u)if(x.d>col.pa&&x.d<t1)s.add(x.d);}return [...s].sort((a,b)=>a-b);}
/* people (millions) at time t, and expansion points earned by t. On the road to a new site (mv) a colony stands still:
   its people neither grow nor earn points until it arrives (the move saved them as they were when it left) */
function spRun(col,t,eb){
  if(col.op)return {P:0,E:0};
  let a=col.pa;if(col.mv&&col.mv.a>a){if(t<=col.mv.a)return {P:Math.max(0.0001,col.p),E:col.e};a=col.mv.a;}
  t=Math.max(t,a);let P=Math.max(0.0001,col.p),E=col.e;
  for(const b of spSteps(col,t).concat([t])){if(b<=a)continue;const st=spState(col,a),dt=(b-a)/DAY,n=Math.max(1,Math.ceil(dt*4)),h=dt/n;
    for(let i=0;i<n;i++){const Pm=logistic(P,st.K,st.r,h/2);E+=(st.ep+(eb||0)+SP_EPP*Math.log2(1+Pm/0.01))*h;P=logistic(P,st.K,st.r,h);}a=b;}
  return {P,E};
}
const spPop=(col,t)=>col?spRun(col,t||Date.now()).P:0;
/* expansion points ready to spend: earned, less every claim on the record */
function spPoints(col,t,eb){return col?Math.max(0,Math.floor(spRun(col,t||Date.now(),eb).E+1e-9)-(col.cells.length-1)):0;}
/* good neighbours: colonies that border each other trade their surplus; each foreign colony touching yours
   adds 0.1 expansion points a day, up to 0.5 (applied from the last save at the current count) */
function spNbrs(B,C){const W=spWorld(B),s=new Set();if(C&&C.ok)for(const c of C.held)for(let d=0;d<6;d++){const nb=spNb(B,c,d);if(nb<0)continue;const i=W.own[nb];if(i>=0&&i!==C.i)s.add(i);}return [...s].map(i=>W.cols[i]);}
const spNbBonus=(B,C)=>Math.min(0.5,0.1*spNbrs(B,C).length);
function spGrowth(col,t){t=t||Date.now();const P=spPop(col,t),st=spState(col,t);return P<=st.K?st.r*P*(1-P/st.K):-0.02*(P-st.K);}
/* the time a colony first reached x million people, between a and b (bisection on the record) */
function spCross(col,x,a,b){if(spPop(col,b)<x)return 0;let lo=Math.max(a,col.pa),hi=b;if(spPop(col,lo)>=x)return lo;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(spPop(col,m)>=x)hi=m;else lo=m;}return Math.round(hi);}
function spMileT(col,i){const v=col&&col.o.ml&&col.o.ml[i];if(v)return v;return 0;}

/* ── who holds what ── every player record with space data, from every region */
const SP={memo:{},tfTest:null,ver:0};
function spRecs(){
  const out=[],me=myId(),all=S.worldAll||{};
  if(S.mode!=='local')for(const id of Object.keys(all)){if(id===S.uid||id===me)continue;const a=all[id];if(!a||!a.sp)continue;out.push({id,name:a.name||'A nation',reg:a.reg,col:a.col||'#57A6DE',fl:a.fl||[],pt:a.pt||'',sp:a.sp,u:a.t||0});}
  if(SP.extra)for(const r of SP.extra)out.push(r);
  const n=S.nation;if(n&&n.sp&&!n.npc)out.push({id:me,name:n.name,reg:n.reg||REG.id,col:nationColor(n),fl:((n.flag&&n.flag.c)||[]).slice(0,3),pt:n.pretitle||'',sp:n.sp,me:true,u:n.updatedAt||0});
  return out.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
const SP_EP=Date.UTC(2026,0,1)-1048576*SP_MIN;
const spHead=o=>o?o.t+'|'+o.c+'|'+o.k.length+'|'+o.k.slice(-12)+(o.op?'|op':'')+(o.b?'|b':'')+(o.mv?'|m'+o.mv.t:''):'';
/* an outpost (sp.op, on the Moon only) takes part in the replay as a colony of one tile with no people; a nation has
   an outpost or a lunar colony, never both */
const spOpCol=op=>op?Object.assign({t:op.t,c:op.c,k:'',b:op.b||'',p:0,pa:op.t,e:0,op:1,nm:''},op.mv?{mv:op.mv}:{}):null;
const spBodyO=(r,id)=>r&&r.sp?(id==='moon'?r.sp.moon||spOpCol(r.sp.op):r.sp[id]):null;
/* the shared result for a body: tile owners and colonies. Landings and claims are replayed in time order
   (minutes; ties by nation id). A landing needs a free tile with no other colony within 4 tiles; a claim
   needs a free tile next to the colony and fewer than 300 tiles held. Recomputed only when the records'
   space data change; claims appended after everything already replayed are applied without a replay. */
function spWorld(B){
  const M=SP.memo[B.id]||(SP.memo[B.id]={}),wa=S.worldAll,na=S.nation;
  if(M.W&&M.wa===wa&&M.na===na&&M.ex===SP.extra&&M.v===SP.ver)return M.W;
  M.wa=wa;M.na=na;M.ex=SP.extra;M.v=SP.ver;
  const recs=spRecs().filter(r=>spBodyO(r,B.id)),heads=new Map(recs.map(r=>[r.id,spHead(spBodyO(r,B.id))]));
  if(M.W&&M.heads&&heads.size===M.heads.size&&[...heads].every(([id,h])=>M.heads.get(id)===h)){spRefresh(M.W,recs);return M.W;}
  if(M.W&&M.heads&&spIncr(B,M,recs,heads)){M.heads=heads;return M.W;}
  M.W=spReplay(B,recs);M.heads=heads;return M.W;
}
function spRefresh(W,recs){for(const r of recs){const C=W.byId[r.id];if(!C)continue;C.rec=r;C.name=r.name;C.me=!!r.me;C.o=spBodyO(r,W.B.id);const K=spColony(W.B,C.o,r.sp.tf);if(K)C.colony=K;}}
function spMkCol(B,r,i){const o=spBodyO(r,B.id),col=spColony(B,o,r.sp.tf);let rgb=[87,166,222];try{const h=safeColor(r.col,'#57A6DE');rgb=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}catch(e){}
  return {i,id:r.id,name:r.name,reg:r.reg,col:r.col,rgb,fl:r.fl,me:!!r.me,rec:r,o,colony:col,land:o.ld||o.t,op:!!o.op,c:o.c,ok:false,held:[],lost:[],n:0,done:0};}
function spReplay(B,recs){
  const t0=performance.now(),own=new Int32Array(B.N).fill(-1),cols=[],ev=[];
  for(const r of recs){const C=spMkCol(B,r,cols.length);if(!C.colony)continue;cols.push(C);}
  /* event groups: [minute, colony, from, to]; from = -1 is the landing */
  for(const C of cols){const K=C.colony;ev.push([Math.floor((spLandT(C.o)-SP_EP)/SP_MIN),C.i,-1,0]);let a=1;
    while(a<K.cells.length){let b=a;while(b<K.cells.length&&K.ct[b]===K.ct[a])b++;ev.push([Math.floor((K.ct[a]-SP_EP)/SP_MIN),C.i,a,b]);a=b;}}
  const keys=new Float64Array(ev.length);for(let i=0;i<ev.length;i++)keys[i]=ev[i][0]*4194304+i;keys.sort();
  const W={B,own,cols,byId:Object.fromEntries(cols.map(C=>[C.id,C])),lastM:-1e9,lastId:'',ver:++SP.ver2||(SP.ver2=1),dirty:null,ms:0};
  for(let q=0;q<keys.length;q++){const e=ev[keys[q]%4194304];spApply(W,e);}
  W.ms=performance.now()-t0;return W;
}
/* A colony that has claimed land or put up a building is settled, and stays: only a fresh lander can lose its site. An older
   colony's record can come back after others have landed beside it (a nation that slept or was hidden wakes; a neighbour's
   move frees the land that had kept a third one away), and the replay then finds the site taken. Until 22 December 2026
   the owner's next save took a colony of any size for a lander that had lost a race, and removed it (VIT-LPG31). It now
   keeps its tile however near the neighbour is; where the tile itself is another's, it goes on from the first tile it
   claimed that is still free, or else from the nearest free one (spDetour) */
const spSettled=o=>!!o&&!o.op&&!!(o.k||o.b);
function spReseat(B,own,C){for(const x of C.colony.cells)if(own[x]<0)return x;return spDetour(B,own,C.colony.c,C.i);}
function spApply(W,e){
  const B=W.B,C=W.cols[e[1]],K=C.colony,own=W.own;if(e[0]>W.lastM||(e[0]===W.lastM&&C.id>W.lastId)){W.lastM=e[0];W.lastId=C.id;}
  if(e[2]<0){let c=K.c,ok=spLandFree(B,own,c,C.i);
    /* a colony on the move whose site was taken while it was being chosen (a record that arrived late) sets down on the
       nearest free tile instead: every viewer finds the same one (spDetour) */
    if(!ok&&C.o&&(C.o.mv||spSettled(C.o))){const x=spSettled(C.o)?spReseat(B,own,C):spDetour(B,own,c,C.i);if(x>=0){ok=true;if(x!==c){c=x;C.dv=x;C.c=x;}}}
    C.done=1;if(!ok){C.ok=false;C.why=own[c]>=0?own[c]:-2;return;}C.ok=true;own[c]=C.i;C.held.push(c);if(W.dirty)W.dirty.push(c);return;}
  for(let j=e[2];j<e[3];j++){const c=K.cells[j];C.done=j+1;
    let ok=C.ok&&own[c]<0&&C.held.length<SP_TILES;if(ok){ok=false;for(let d=0;d<6;d++){const nb=spNb(B,c,d);if(nb>=0&&own[nb]===C.i){ok=true;break;}}}
    if(ok){own[c]=C.i;C.held.push(c);if(W.dirty)W.dirty.push(c);}else C.lost.push(c);}
}
/* a landing tile is free: nobody holds it and no other colony holds anything within SP_GAP tiles */
function spLandFree(B,own,c,i){if(!(c>=0&&c<B.N)||own[c]>=0)return false;for(const x of spRing(B,c,SP_GAP))if(own[x]>=0&&own[x]!==i)return false;return true;}
/* the nearest free tile to c that a lander may use, ring by ring out to 40 tiles (spRing's own order breaks ties), or -1 */
function spDetour(B,own,c,i){
  for(let R=1;R<=40;R++)for(const x of spRing(B,c,R)){if(spDist(B,c,x)!==R||spNoLand(B,spT(B,x)))continue;if(spLandFree(B,own,x,i))return x;}
  return -1;
}
/* only appended claims (and new landings) at or after the last replayed minute: apply them in order */
function spIncr(B,M,recs,heads){
  const W=M.W,ev=[];if(recs.length<W.cols.length)return false;for(const C of W.cols)if(!heads.has(C.id))return false;
  for(const r of recs){const C=W.byId[r.id],o=spBodyO(r,B.id);
    const after=(m,id)=>m>W.lastM||(m===W.lastM&&id>W.lastId);
    if(!C){const C2=spMkCol(B,r,W.cols.length);if(!C2.colony||!after(Math.floor((spLandT(o)-SP_EP)/SP_MIN),r.id))return false;W.cols.push(C2);W.byId[r.id]=C2;const K=C2.colony;ev.push([Math.floor((spLandT(o)-SP_EP)/SP_MIN),C2.i,-1,0]);
      let a=1;while(a<K.cells.length){let b=a;while(b<K.cells.length&&K.ct[b]===K.ct[a])b++;ev.push([Math.floor((K.ct[a]-SP_EP)/SP_MIN),C2.i,a,b]);a=b;}continue;}
    if(M.heads.get(r.id)===heads.get(r.id)){C.rec=r;C.name=r.name;C.me=!!r.me;C.o=o;const K2=spColony(B,o,r.sp.tf);if(K2)C.colony=K2;continue;}
    const old=C.colony,K=spColony(B,o,r.sp.tf);if(!K||K.t!==old.t||K.c!==old.c||!!K.op!==!!old.op||spLandT(o)!==spLandT(C.o)||C.dv!==undefined||!C.ok||!o.k.startsWith(C.o.k)||K.cells.length<old.cells.length)return false;
    for(let j=0;j<old.cells.length;j++)if(K.cells[j]!==old.cells[j])return false;
    let a=old.cells.length;while(a<K.cells.length){let b=a;while(b<K.cells.length&&K.ct[b]===K.ct[a])b++;const m=Math.floor((K.ct[a]-SP_EP)/SP_MIN);if(!after(m,r.id))return false;ev.push([m,C.i,a,b]);a=b;}
    C.rec=r;C.o=o;C.colony=K;C.name=r.name;C.me=!!r.me;}
  const idOf=e=>W.cols[e[1]].id;ev.sort((x,y)=>x[0]-y[0]||(idOf(x)<idOf(y)?-1:idOf(x)>idOf(y)?1:0)||x[2]-y[2]);
  if(!W.dirty)W.dirty=[];for(const e of ev)spApply(W,e);W.ver=++SP.ver2;return true;
}

/* ── terraforming ── each finished engine adds warmth; the planet's level rises with the square root of the
   number of engines running, so every engine helps but a crowd does not finish it in a week: one nation's four
   engines take about six months, sixteen engines about three. The level never falls below what any record last saw
   (capped near the live figure). */
function spEngines(){const W=spWorld(SPB.mars),out=[];for(const C of W.cols){if(!C.ok)continue;for(const b of C.colony.blds)if(b.k==='te')out.push(b.d);}return out.sort((a,b)=>a-b);}
function spTfAt(t,eng){eng=eng||spEngines();let L=0,n=0,a=0;for(const d of eng){if(d>t)break;if(n)L+=Math.sqrt(n)*(d-a)/DAY/SP_TF_DAYS;n++;a=d;}if(n)L+=Math.sqrt(n)*(t-a)/DAY/SP_TF_DAYS;return L;}
function spTf(t){
  if(SP.tfTest!=null)return SP.tfTest;t=t||Date.now();
  const W=spWorld(SPB.mars),k=W.ver+'|'+Math.floor(t/60000);if(SP.tfMemo&&SP.tfMemo.k===k)return SP.tfMemo.v;
  const live=spTfAt(t);let fl=0;for(const r of spRecs())if(r.sp.tf>fl)fl=r.sp.tf;
  const v=clamp(Math.max(live,Math.min(fl,live+0.25)),0,1);SP.tfMemo={k,v};return v;
}
const SP_TF_ST=[[0.1,'frost lakes','Frost lakes glint in the craters.'],[0.3,'blue lakes','Blue lakes fill the craters and the old riverbeds run again.'],[0.5,'green lowlands','Lichen and moss turn the lowlands green.'],[0.7,'seas in the canyons','The great canyons have filled into long seas.'],[0.95,'a northern ocean','An ocean rolls across the northern plains.']];
/* when the level first reached x (or 0) */
function spTfCross(x,now){if(SP.tfTest!=null)return SP.tfTest>=x?now-1:0;const eng=spEngines();if(spTfAt(now,eng)<x)return 0;let lo=eng[0]||now,hi=now;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(spTfAt(m,eng)>=x)hi=m;else lo=m;}return Math.round(hi);}

