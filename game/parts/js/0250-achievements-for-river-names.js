/* ───────── achievements for river names (16 November 2026) ─────────
   Twelve achievements for naming rivers and streams. Two things are counted in the tally, in a hook that runs before
   the honours office looks: every river and stream a nation has named, once each and for good (rvr:<region>:<key> for
   a river, main rivers included, rvs:<region>:<key> for a stream), and every time it changed a name it had given for
   another (rvre). The first is written while the region's network is ready, so names given before these achievements
   came are counted at the nation's next save. A name given back for the river's old one is counted by rvReset (rvback).
   The rest read the names on record (n.rvn) against the land as it stands: a nation's name is used across the region
   on a river where it holds most of the river (more than half the hexes on its banks), as rvSync has it. */
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc||!n.name||!n.tly||typeof n.tly!=='object'||!Array.isArray(n.rvn))return [];
  const R=rvTried?RV:null,was=new Map((old&&Array.isArray(old.rvn)?old.rvn:[]).map(e=>[e.r+':'+e.v,e.n]));
  for(const e of n.rvn){const k=e.r+':'+e.v,o=was.get(k);if(o!==undefined&&o!==e.n)gbBump(n,'rvre',1,now);
    if(!R||!R.byKey||e.r!==REG.id)continue;const id=R.byKey.get(e.v);if(id===undefined)continue;
    const t=(R.list[id].cls>=2?'rvr:':'rvs:')+k;if(!(t in n.tly))gbBump(n,t,1,e.t||now);}
  return [];
});
/* this nation's names on record for the rivers of this region (one per river), and the land as it stands */
const aRv=x=>achM(x,'rv',()=>{const o={L:[],T:null,i:-1};if(x.npc||!Array.isArray(x.n.rvn))return o;try{
  const R=rvReady();if(!R||!R.byKey)return o;const T=territory(),i=T.byId[x.id],seen=new Set();o.T=T;o.i=i===undefined||T.list[i].hid?-1:i;
  for(const e of x.n.rvn){if(!e||e.r!==REG.id)continue;const id=R.byKey.get(e.v);if(id===undefined||seen.has(id))continue;seen.add(id);o.L.push({r:R.list[id],n:e.n});}
}catch(e){}return o;});
/* rivers (k 'r') or streams (k 's') ever named, and all of them; the names on record count too, should the tally be full */
const aRvN=(x,k)=>Math.max(aKeys(x,k==='r'?'rvr:':'rvs:'),aRv(x).L.filter(q=>(q.r.cls>=2)===(k==='r')).length);
const aRvAll=x=>Math.max(aKeys(x,'rvr:')+aKeys(x,'rvs:'),aRv(x).L.length);
/* rivers that carry this nation's name across the region: it holds most of them */
const aRvMost=(x,f)=>{const o=aRv(x);return o.i<0?0:o.L.filter(q=>rvMost(o.T,q.r,o.i)&&(!f||f(q.r))).length;};
achDef('land','rv-str1','b','Babbling Brook','Name a stream that runs through your land: click it on the Map.',1,x=>aRvN(x,'s'));
achDef('land','rv-riv1','b','Christening the Waters','Name a river that runs through your land: click it on the Map.',1,x=>aRvN(x,'r'));
achDef('land','rv-blank','b','Uncharted Waters','Give a name to a river or stream that the old maps left without one.',1,x=>aRv(x).L.filter(q=>!q.r.name0).length);
achDef('land','rv-5','s','The Gazetteer','Name 5 different rivers and streams.',5,aRvAll);
achDef('land','rv-15','g','Hydrographer Royal','Name 15 different rivers and streams.',15,aRvAll);
achDef('land','rv-most','s','On Every Map','Hold most of a river or stream you have named, so every map in the region uses your name for it.',1,x=>aRvMost(x));
achDef('land','rv-most3','g','Master of the Watershed','Have every map in the region use your names for 3 rivers or streams at once.',3,x=>aRvMost(x));
achDef('land','rv-main','g','Father of Waters','Hold most of one of the region’s main rivers, the widest on the map, and give it a name of your own.',1,x=>aRvMost(x,r=>r.cls===3),{fm:'bool'});
achDef('land','rv-trib','s','Confluence','Name a river or stream and another one that flows into it.',1,x=>{const L=aRv(x).L,ids=new Set(L.map(q=>q.r.id));return achYes(L.some(q=>q.r.parent>=0&&ids.has(q.r.parent)));},{fm:'bool'});
achDef('land','rv-shared','s','By Any Other Name','Name your stretch of a river or stream that another nation calls by a name of its own.',1,x=>{const o=aRv(x);if(o.i<0)return 0;try{rvSync(o.T);}catch(e){return 0;}
  return achYes(o.L.some(q=>(rvStretch(o.T,q.r,o.i)>0||rvMost(o.T,q.r,o.i))&&q.r.nm&&[...q.r.nm].some(([id,nm])=>id!==x.id&&nm!==q.n)));},{fm:'bool',mp:1});
achDef('land','rv-again','b','A Change of Heart','Rename a river or stream you had already named.',1,x=>aT(x,'rvre'),{sec:'The cartographers keep a very good eraser, just for you.'});
achDef('land','rv-back','b','As It Was','Give a river or stream back the name it had before you named it.',1,x=>aTP(x,'rvback'),{sec:'Some names are worth keeping after all.'});

/* drawing: Path2Ds per class, width step and square tile of the map, in map units, built once and reused at
   every view. Only the tiles on screen are stroked; they are joined back into one path per class and width
   first, so overlapping ends blend as they did when each class and width was a single path. */
let rvGeo=null,rvColK='',rvColV=null;
const RV_TILE=480;
function rvCurve(r){
  const P=r.pts.slice(),W=r.w.slice();if(r.tail){P.push(r.tail);W.push(W[W.length-1]*1.25);}
  return {P,W};
}
/* the pieces a river is drawn in, from its source to its mouth: f(width in quarters, from x, y, bend x, y (none: a
   straight line), to x, y). The 2D map and the land by WebGL (game/lazy/mapgl.js) both draw these */
function rvPieces(r,f){
  const {P,W}=rvCurve(r),E=P.length-1;if(E<1)return;
  const m=k=>[(P[k][0]+P[k+1][0])/2,(P[k][1]+P[k+1][1])/2];let x=P[0][0],y=P[0][1];
  const go=(w,cx,cy,q)=>{f(Math.round(w*4),x,y,cx,cy,q[0],q[1]);x=q[0];y=q[1];};
  go(W[0],undefined,undefined,m(0));for(let k=1;k<E;k++)go(W[k],P[k][0],P[k][1],m(k));go(W[E-1],undefined,undefined,P[E]);
}
/* how wide rivers and lakes are drawn at scale s, in map units, and what shows at it */
function rvLook(s){const hx=s*HEX_W;return {min:[0,0.7/s,0.8/s,(hx<9?1.25:1.1)/s],add:Math.min(1.6,1.1/s+0.35),bank:hx>=12,hi:hx>=26,hiMin:2.5,hiW:0.28,hiA:0.5,lake:Math.max(0.6,1/s),ring:0.8/s,ringA:0.35,r1:hx>=18,r2:hx>=34,k1:0.68,k2:0.38};}
function rvGeom(){
  if(rvGeo||!rvReady())return rvGeo;
  const TC=Math.ceil(MAP.W/RV_TILE)+1,bins=new Map(),get=(c,b,t)=>{const k=(c*100+b)*1e5+t;let p=bins.get(k);if(!p)bins.set(k,p={c,b,t,p:new Path2D(),bb:[1e9,1e9,-1e9,-1e9]});return p;};
  const grow=(B,a,b)=>{const q=B.bb;if(a<q[0])q[0]=a;if(b<q[1])q[1]=b;if(a>q[2])q[2]=a;if(b>q[3])q[3]=b;};
  for(const r of RV.list){const {P}=rvCurve(r),E=P.length-1;if(E<1)continue;
    const cum=[0];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let k=0;k<=E;k++){const [a,b]=P[k];if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b;if(k)cum.push(cum[k-1]+Math.hypot(a-P[k-1][0],b-P[k-1][1]));}
    r._g={P,cum,L:cum[E],bb:[x0-6,y0-6,x1+6,y1+6]};
    let cur=null,ck=-1;
    /* a piece starts a new subpath when its width step or the tile it starts in changes */
    rvPieces(r,(b,x,y,cx,cy,nx,ny)=>{const t=Math.floor(y/RV_TILE)*TC+Math.floor(x/RV_TILE),k=b*1e5+t;if(k!==ck){cur=get(r.cls,b,t);ck=k;cur.p.moveTo(x,y);grow(cur,x,y);}
      if(cx!==undefined){grow(cur,cx,cy);cur.p.quadraticCurveTo(cx,cy,nx,ny);}else cur.p.lineTo(nx,ny);grow(cur,nx,ny);});
  }
  const lakes=RV.lakes.map(L=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let k=0;k<L.loop.length;k+=2){const a=L.loop[k],b=L.loop[k+1];if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b;}
    return {L,p:rvLoopPath(L.loop,1,L.x,L.y),i1:rvLoopPath(L.loop,rvLook(1).k1,L.x,L.y),i2:rvLoopPath(L.loop,rvLook(1).k2,L.x,L.y),bb:[x0,y0,x1,y1]};});
  rvGeo={bins:[...bins.values()].sort((a,b)=>a.c-b.c||a.b-b.b||a.t-b.t),lakes,join:typeof Path2D.prototype.addPath==='function'};return rvGeo;
}
/* the class-and-width paths that reach into the view (x0..y1 in map units, pad: the widest stroke drawn) */
function rvVisible(G,tier,x0,y0,x1,y1,pad){
  const out=[];let last=null;
  for(const B of G.bins){if(B.c<tier||B.bb[2]+pad<x0||B.bb[0]-pad>x1||B.bb[3]+pad<y0||B.bb[1]-pad>y1)continue;
    if(G.join&&last&&last.c===B.c&&last.b===B.b){if(!last.own){const p=new Path2D();p.addPath(last.p);last={c:last.c,b:last.b,p,own:true};out[out.length-1]=last;}last.p.addPath(B.p);continue;}
    last={c:B.c,b:B.b,p:B.p,own:false};out.push(last);}
  return out;
}
/* the page's own maps take the theme's river colours; a poster's look brings its own palette, with no river colours in
   it, so it takes the defaults for its own lightness (an Atlas poster drawn in the dark theme drew its rivers with the
   dark theme's #0f2c33 banks) */
function rvCols(col){
  const k=col.sea+'|'+col.land+'|'+col.ink;if(rvColV&&rvColK===k)return rvColV;
  const cs=getComputedStyle(document.documentElement),own=cs.getPropertyValue('--sea').trim()===String(col.sea||'').trim(),C=(v,d)=>(own&&cs.getPropertyValue(v).trim())||d,dk=rlfDark(col);
  rvColV={w:C('--river',dk?'#2c5f6b':'#8dbccd'),b:C('--river-bank',dk?'#0f2c33':'#6f98a6'),f:C('--river-far',dk?'#5ba1ae':'#5089a2'),i:C('--river-ink',dk?'#8cc4cf':'#2f6577'),hi:dk?'rgba(150,215,225,.5)':'rgba(255,255,255,.75)',dk};rvColK=k;return rvColV;
}
/* level of detail: main rivers only when the whole region shows, rivers from mid zoom, streams close up */
function rvTier(s){const hx=s*HEX_W;return hx<9?3:hx<20?2:1;}
function rvDraw(M){
  const G=rvGeom();if(!G)return;const {g,s,kind}=M,hx=s*HEX_W,C=rvCols(M.col),tier=window.__rvTier||(kind==='mini'?2:rvTier(s));
  const K=rvLook(s),min=K.min;g.lineCap='round';g.lineJoin='round';
  const pad=Math.max(5.3,min[3])+K.add+2,v=M.x1!==undefined?M:{x0:-1e9,y0:-1e9,x1:1e9,y1:1e9};
  const vis=rvVisible(G,tier,v.x0,v.y0,v.x1,v.y1,pad);
  /* while the map moves (draft): the water only, no banks, highlights or rings in the lakes */
  const dr=!!M.draft;
  if(K.bank&&!dr){g.strokeStyle=C.b;for(const B of vis){g.lineWidth=Math.max(B.b/4,min[B.c])+K.add;g.stroke(B.p);}}
  g.strokeStyle=K.bank?C.w:C.f;for(const B of vis){g.lineWidth=Math.max(B.b/4,min[B.c]);g.stroke(B.p);}
  if(K.hi&&!dr){g.strokeStyle=C.hi;g.globalAlpha=K.hiA;for(const B of vis){if(B.b/4<K.hiMin)continue;g.lineWidth=B.b/4*K.hiW;g.stroke(B.p);}g.globalAlpha=1;}
  for(const q of G.lakes){if(q.bb[2]+pad<v.x0||q.bb[0]-pad>v.x1||q.bb[3]+pad<v.y0||q.bb[1]-pad>v.y1)continue;g.fillStyle=C.w;g.fill(q.p);g.lineWidth=K.lake;g.strokeStyle=C.b;g.stroke(q.p);
    if(K.r1&&!dr){g.globalAlpha=K.ringA;g.lineWidth=K.ring;g.strokeStyle=C.dk?C.i:C.b;g.stroke(q.i1);if(K.r2)g.stroke(q.i2);g.globalAlpha=1;}}
}
MAP_LAYERS.push({stage:'land',draw:M=>{if(!M.gl)rvDraw(M);if(M.kind!=='mini'&&M.kind!=='atlas')rvDrawBridges(M);}});
MAP_LAYERS.push({stage:'top',kinds:['main','visit','found'],draw:rvNames});

/* names along the rivers (CSS pixels, after national labels: they give way to them and to each other) */
const rvGW=new Map();
function rvGlyphW(g,font,ch){const k=font+ch;let w=rvGW.get(k);if(w===undefined){w=g.measureText(ch).width;rvGW.set(k,w);}return w;}
function rvHit(boxes,b){return boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h);}
/* where a level name goes: how far along the stretch, and how far below its line in letter heights */
const RV_LVL=[-0.75,1.6].flatMap(dy=>[0.5,0.7,0.3,0.9,0.1].map(f=>[f,dy]));
function rvNames(M){
  const G=rvGeom();if(!G)return;rvSync(M.T);wnSync(M.T);const {g,s,ox,oy,w,h,boxes,col}=M,hx=s*HEX_W;if(hx<11)return;
  const C=rvCols(col),fs=hx>=26?13:12,font='italic 600 '+fs+'px '+MAP_FONT,sp=1.2;g.font=font;g.textAlign='left';g.textBaseline='alphabetic';g.lineJoin='round';
  const placed=[],avoid=[];
  for(const L of RV.lakes){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let k=0;k<L.loop.length;k+=2){const x=L.loop[k]*s+ox,y=L.loop[k+1]*s+oy;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}if(x1>0&&x0<w&&y1>0&&y0<h)avoid.push({x:x0-2,y:y0-2,w:x1-x0+4,h:y1-y0+4});}
  const list=RV.list.filter(r=>r._g&&(r.name||r.sn)&&(r.cls===3||hx>=20)).sort((a,b)=>b.cls-a.cls||b.acc-a.acc);
  for(const r of list){const {P,cum,bb}=r._g;if(bb[2]*s+ox<0||bb[0]*s+ox>w||bb[3]*s+oy<0||bb[1]*s+oy>h)continue;
    const X=P.map(p=>p[0]*s+ox),Y=P.map(p=>p[1]*s+oy),n=X.length,cs=cum.map(c=>c*s);
    /* one name for each stretch that carries one: the whole river, unless nations have named their own stretches */
    for(const pt of rvParts(r,n)){if(!pt.nm)continue;const chs=[...pt.nm],pk=r.id+':'+pt.a;
      const ws=chs.map(ch=>rvGlyphW(g,font,ch)),tl=ws.reduce((a,b)=>a+b,0)+sp*(ws.length-1),need=tl+fs*1.2;
      /* visible runs of the path, inset from the edges of the map */
      const runs=[];let a=-1;for(let k=pt.a;k<=pt.b+1;k++){const ok=k<=pt.b&&X[k]>8&&X[k]<w-8&&Y[k]>fs+6&&Y[k]<h-8;if(ok&&a<0)a=k;if(!ok&&a>=0){if(cs[k-1]-cs[a]>=need)runs.push([a,k-1]);a=-1;}}
      let count=0;
      for(const [ra,rb] of runs){const len=cs[rb]-cs[ra],two=len>Math.max(need*5,720),tries=two?[0.24,0.76,0.5,0.12,0.88]:[0.5,0.32,0.68,0.18,0.82];
        for(const f of tries){if(count>=(two?2:1))break;const mid=cs[ra]+len*f,d0=mid-tl/2,d1=mid+tl/2;if(d0<cs[ra]+fs*0.6||d1>cs[rb]-fs*0.6)continue;
          if(placed.some(q=>q.r===pk&&Math.abs(q.m-mid)<Math.max(need*2.5,360)))continue;
          const at=d=>{let k=ra;while(k<rb-1&&cs[k+1]<d)k++;const t=(d-cs[k])/((cs[k+1]-cs[k])||1);return [X[k]+(X[k+1]-X[k])*t,Y[k]+(Y[k+1]-Y[k])*t,Math.atan2(Y[k+1]-Y[k],X[k+1]-X[k])];};
          const A=at(d0),B=at(d1),chord=Math.hypot(B[0]-A[0],B[1]-A[1]);if(chord<tl*0.86)continue;
          const rev=B[0]<A[0],off=(r.w[Math.min(r.w.length-1,Math.floor(r.w.length*(mid/cs[n-1])))]||1)*s/2+3;
          const gl=[];let d=rev?d1:d0;for(let i=0;i<ws.length;i++){const c=rev?d-ws[i]/2:d+ws[i]/2,[x,y,an]=at(c),a2=rev?an+Math.PI:an,nx=Math.sin(a2),ny=-Math.cos(a2);gl.push([x+nx*off,y+ny*off,a2]);d=rev?d-ws[i]-sp:d+ws[i]+sp;}
          const bx=[];for(let i=0;i<gl.length;i+=4){const part=gl.slice(i,i+4);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of part){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}bx.push({x:x0-fs*0.6,y:y0-fs*0.9,w:x1-x0+fs*1.2,h:y1-y0+fs*1.15});}
          if(bx.some(b=>rvHit(boxes,b)||rvHit(avoid,b)))continue;
          for(const pass of [0,1])for(let i=0;i<gl.length;i++){const [x,y,an]=gl[i],ch=chs[i];g.setTransform(M.dpr,0,0,M.dpr,0,0);g.translate(x,y);g.rotate(an);
            if(!pass){g.globalAlpha=0.85;g.lineWidth=3.4;g.strokeStyle=col.sheet;g.strokeText(ch,-ws[i]/2,fs*0.32);g.globalAlpha=1;}else{g.fillStyle=C.i;g.fillText(ch,-ws[i]/2,fs*0.32);}}
          g.setTransform(M.dpr,0,0,M.dpr,0,0);boxes.push(...bx);placed.push({r:pk,m:mid});count++;}}
      /* a stretch too short for its name to follow it (one a player named) has the name written level above its middle; with
         a lake or another label in the way there, above another part of it, or else below it (22 December 2026: a river
         named where it leaves its lake, as the Skerlorn does Grey Mere, never showed the name) */
      if(!count&&pt.by&&pt.b>pt.a){const tw=mapTW(g,pt.nm);
        for(const [f,dy] of RV_LVL){const m=cs[pt.a]+(cs[pt.b]-cs[pt.a])*f;let k=pt.a;while(k<pt.b-1&&cs[k+1]<m)k++;const t=(m-cs[k])/((cs[k+1]-cs[k])||1),mx=X[k]+(X[k+1]-X[k])*t,my=Y[k]+(Y[k+1]-Y[k])*t;
          const y=my+fs*dy,b={x:mx-tw/2-3,y:y-fs,w:tw+6,h:fs+5};
          if(mx-tw/2<=4||mx+tw/2>=w-4||y-fs<=4||Math.max(my,y)>=h-8||rvHit(boxes,b)||rvHit(avoid,b))continue;
          g.setTransform(M.dpr,0,0,M.dpr,0,0);g.textAlign='center';
          g.globalAlpha=0.85;g.lineWidth=3.4;g.strokeStyle=col.sheet;g.strokeText(pt.nm,mx,y);g.globalAlpha=1;g.fillStyle=C.i;g.fillText(pt.nm,mx,y);g.textAlign='left';boxes.push(b);placed.push({r:pk,m});break;}}
    }
  }
  /* lake names, close up */
  if(hx<20)return;g.font='italic 600 '+(fs-1)+'px '+MAP_FONT;g.textAlign='center';
  for(const L of RV.lakes){const x=L.x*s+ox,y=L.y*s+oy+HEX_R*1.15*s+fs;if(x<-80||x>w+80||y<0||y>h+20)continue;const tw=mapTW(g,L.name),b={x:x-tw/2-3,y:y-fs,w:tw+6,h:fs+5};
    if(rvHit(boxes,b))continue;boxes.push(b);g.globalAlpha=0.85;g.lineWidth=3.4;g.strokeStyle=col.sheet;g.strokeText(L.name,x,y);g.globalAlpha=1;g.fillStyle=C.i;g.fillText(L.name,x,y);}
}

/* Bridges. A nation builds one on a river hex it holds; it stands while the builder holds the hex
   (retreating troops blow their bridges). Saved in the builder's own record: n.brg = [{c,r,s,d,o?}],
   the hex, the region, when work started and when it is done (o: its opening was announced). */
const BRIDGE_COST={timber:12,iron:6},BRIDGE_H=3,BRIDGE_PER=15,BRIDGE_MAX=40;
NORM_HOOKS.push((n,d)=>{
  const num=v=>typeof v==='number'&&isFinite(v);
  const a=Array.isArray(d.brg)?d.brg:[],out=[],seen=new Set();
  for(const b of a){if(!b||typeof b!=='object'||!Number.isInteger(b.c)||b.c<0||b.c>=MAP_COLS*MAP_ROWS||typeof b.r!=='string'||!REG_BY_ID[b.r]||!num(b.s)||!num(b.d))continue;
    const k=b.r+':'+b.c;if(seen.has(k))continue;seen.add(k);const o={c:b.c,r:b.r,s:Math.min(b.s,Date.now()+6e4),d:Math.max(b.s,Math.min(b.d,b.s+48*3600e3))};if(b.o)o.o=1;out.push(o);}
  if(out.length)n.brg=out.slice(-BRIDGE_MAX);else delete n.brg;
});
function rvBridgeEdge(c){
  if(!rvData())return -1;let best=-1,ba=-1;
  for(let d=0;d<6;d++){const id=RV.E6[c*6+d]-1;if(id<0||RV.list[id].cls<2)continue;const a=RV.list[id].acc;if(a>ba){ba=a;best=d;}}
  return best;
}
let rvBrMemo={k:null,v:null};
/* the bridges standing in this region now: {c, id (builder), done, d (ready at), dir, river} */
function rvBridges(T){
  T=T||territory();if(!rvData())return [];const docs=[];if(S.nation)docs.push([myId(),S.nation]);if(S.mode!=='local'&&S.world)for(const id of Object.keys(S.world))if(id!==S.uid&&S.world[id])docs.push([id,S.world[id]]);
  const now=Date.now(),k=T;if(rvBrMemo.k===k&&rvBrMemo.n===S.nation&&rvBrMemo.w===S.world&&now<rvBrMemo.until)return rvBrMemo.v;
  const out=[];let until=Infinity;
  for(const [id,n] of docs){const i=T.byId[id];if(i===undefined||!Array.isArray(n.brg))continue;
    for(const b of n.brg){if(b.r!==REG.id||T.owner[b.c]!==i)continue;const dir=rvBridgeEdge(b.c);if(dir<0)continue;const done=b.d<=now;if(!done&&b.d<until)until=b.d;
      out.push({c:b.c,id,i,done,d:b.d,dir,river:RV.E6[b.c*6+dir]-1});}}
  rvBrMemo={k,n:S.nation,w:S.world,until,v:out};return out;
}
function rvBridgeCap(n,T){const i=T.byId[myId()];return Math.max(1,Math.floor((i===undefined?0:T.count[i])/BRIDGE_PER));}
function rvBridgeCost(n){const k=cabFx(n).cost,o={};for(const r of RES)if(BRIDGE_COST[r])o[r]=Math.max(1,Math.round(BRIDGE_COST[r]*k));return o;}
function rvBridgeHours(n){return Math.round(BRIDGE_H*cabFx(n).build*10)/10;}
/* why a bridge cannot be built on this hex now, or '' */
function rvBridgeProblem(T,c,st){
  const n=S.nation,mi=T.byId[myId()];if(!n||mi===undefined||T.owner[c]!==mi)return 'You can only bridge a river on your own land.';
  if(rvBridgeEdge(c)<0)return 'No river runs past this hex.';
  const mine=rvBridges(T).filter(b=>b.id===myId());if(mine.some(b=>b.c===c))return 'There is already a bridge here.';
  const cap=rvBridgeCap(n,T);if(mine.length>=cap)return `You have ${mine.length} of ${cap} ${cap===1?'bridge':'bridges'}: one for every ${BRIDGE_PER} hexes you hold.`;
  const miss=lacking(rvBridgeCost(n),st);if(miss.length)return 'You need '+list(miss)+' more.';
  return '';
}
function rvBuildBridge(c){
  const T=territory(),now=Date.now(),n0=S.nation;if(!n0||!rvData())return false;const st=stockNow(n0,now),p=rvBridgeProblem(T,c,st);
  if(p){S.rvMsg=p;updateMapPanel();return false;}
  const n=clone(n0),cost=rvBridgeCost(n0),ms=rvBridgeHours(n0)*3600e3,mi=T.byId[myId()];
  for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.brg=(n.brg||[]).filter(b=>b.r===REG.id&&T.owner[b.c]===mi).concat({c,r:REG.id,s:now,d:now+regMs(ms)}).slice(-BRIDGE_MAX);
  commit(n);S.rvMsg='';const rv=RV.list[RV.E6[c*6+rvBridgeEdge(c)]-1];
  render();toast(`Work has started on a bridge over ${rvLabelAt(rv,c)}. It will be ready in ${fmtDur(ms)}.`);return true;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="rv-bridge"]');if(!el)return;rvBuildBridge(parseInt(el.dataset.c,10));});
/* a bridge that opened since the last save is announced once */
COMMIT_HOOKS.push((n,old,now)=>{if(!Array.isArray(n.brg))return [];const out=[];
  for(const b of n.brg){if(b.o||b.d>now||b.r!==REG.id)continue;b.o=1;const d=rvBridgeEdge(b.c);if(d<0)continue;const r=RV.list[RV.E6[b.c*6+d]-1];out.push(`The bridge over ${rvLabelAt(r,b.c)} ${placePhrase(b.c)} is open. Attacks across the river from or into that hex lose nothing to the crossing.`);}
  return out.slice(0,2);});
/* drawn where the river meets the hex: a small deck with rails across the water, scaffolding while it is built */
function rvDrawBridges(M){
  const {g,s,x0,x1,y0,y1,col,T}=M,hx=s*HEX_W;if(hx<10||!rvReady())return;const br=rvBridges(T);if(!br.length)return;
  const C=rvCols(col);g.lineCap='butt';
  for(const b of br){const cx=MAP.cx[b.c],cy=MAP.cy[b.c];if(cx<x0||cx>x1||cy<y0||cy>y1)continue;
    const r=RV.list[b.river],q=MAP.nbr[b.c*6+b.dir];if(!r||q<0)continue;
    let j=r.eh.indexOf(b.c*6+b.dir);if(j<0)j=r.eh.indexOf(q*6+(b.dir+3)%6);if(j<0)continue;
    const P=r.pts,a=P[j],z=P[j+1]||a,mx=(a[0]+z[0])/2,my=(a[1]+z[1])/2,tx=z[0]-a[0],ty=z[1]-a[1],tl=Math.hypot(tx,ty)||1,ux=-ty/tl,uy=tx/tl;
    const L=Math.max(6.5,(r.w[j]||1.5)+4.5),Wd=Math.max(1.6,Math.min(2.4,3.2/s));
    g.save();g.translate(mx,my);g.transform(ux,uy,tx/tl,ty/tl,0,0);
    if(b.done){g.fillStyle=col.sheet;g.fillRect(-L/2,-Wd,L,2*Wd);g.beginPath();g.moveTo(-L/2-0.9,-Wd-0.9);g.lineTo(-L/2,-Wd);g.lineTo(L/2,-Wd);g.lineTo(L/2+0.9,-Wd-0.9);g.moveTo(-L/2-0.9,Wd+0.9);g.lineTo(-L/2,Wd);g.lineTo(L/2,Wd);g.lineTo(L/2+0.9,Wd+0.9);
      g.strokeStyle=col.ink;g.lineWidth=Math.max(0.6,1.3/s);g.stroke();
      if(hx>=30){g.beginPath();for(const t of [-0.25,0.25]){g.moveTo(L*t,-Wd);g.lineTo(L*t,Wd);}g.globalAlpha=0.5;g.lineWidth=0.7/s;g.stroke();g.globalAlpha=1;}}
    else{g.setLineDash([1.2,0.9]);g.strokeStyle=col.ink;g.lineWidth=Math.max(0.45,0.8/s);g.globalAlpha=0.75;g.strokeRect(-L/2,-Wd,L,2*Wd);g.setLineDash([]);g.beginPath();g.moveTo(-L/2,-Wd);g.lineTo(-L/6,Wd);g.moveTo(L/6,-Wd);g.lineTo(L/2,Wd);g.stroke();g.globalAlpha=1;}
    g.restore();}
}

/* River crossings in war: an assault is 20% weaker when every hex the attacking side holds next to the
   target is across a river (not a stream) from it. A bridge on the target hex, on one of those hexes,
   or one of the attacker's bridges on that river within 6 hexes, removes the penalty. */
const RV_CROSS=0.8,RV_BRIDGE_REACH=6;
function rvBattle(T,cell,ai,bi){
  if(!rvData()||cell<0)return null;const A=T.list[ai];if(!A)return null;
  const side=new Set([ai]);try{for(const id of alliesOf(A.id)){const j=T.byId[id];if(j!==undefined)side.add(j);}}catch(e){}
  const rivers=new Set();let adj=0;
  for(let d=0;d<6;d++){const nb=MAP.nbr[cell*6+d];if(nb<0||!side.has(T.owner[nb]))continue;adj++;const id=RV.E6[cell*6+d]-1;if(id<0||RV.list[id].cls<2)return null;rivers.add(id);}
  if(!adj)return null;
  try{rvSync(T);}catch(e){}
  const names=[...rivers].map(id=>rvLabelAt(RV.list[id],cell)),nm=names[0],br=rvBridges(T);
  const here=br.find(b=>b.done&&(b.c===cell||(side.has(b.i)&&MAP.nbr.slice(cell*6,cell*6+6).includes(b.c))));
  if(here)return {att:1,note:`A bridge ${here.c===cell?'on this hex':'beside it'} carries the assault over ${nm}, so the crossing costs nothing.`};
  const far=br.find(b=>b.done&&b.i===ai&&rivers.has(b.river)&&hexDist(b.c,cell)<=RV_BRIDGE_REACH);
  if(far)return {att:1,note:`Your bridge over ${nm} ${placePhrase(far.c)} carries the assault across, so the crossing costs nothing.`};
  return {att:RV_CROSS,note:`Crossing ${nm}: your attack is ${Math.round((1-RV_CROSS)*100)}% weaker.`};
}
BATTLE_MODS.push(rvBattle);

/* hover tips and the side panel */
function rvHexText(cell){
  if(!rvData()||cell<0||MAP.T[cell]<2)return '';const li=RV.lakeAt.get(cell),r=riverOf(cell),bn=RV.bonus[cell];
  if(li!==undefined)return RV.lakes[li].name+(bn>0?' · fertile':'');
  if(!r)return '';return 'On '+rvLabelAt(r,cell)+(bn>0?' · fertile':'');
}
MAP_TIP.push(ctx=>{if(ctx.kind==='mini'||ctx.kind==='atlas'||ctx.cell<0)return null;try{if(rvData()){const T=mapTerr(ctx.kind);rvSync(T);wnSync(T);}}catch(e){}const t=rvHexText(ctx.cell);if(!t)return null;
  try{const br=rvBridges(mapTerr(ctx.kind)).find(b=>b.c===ctx.cell);if(br)return t+(br.done?' · bridge':' · bridge being built');}catch(e){}return t;});
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||c<0||!rvData()||MAP.T[c]<2)return '';const li=RV.lakeAt.get(c),r=riverOf(c),bn=RV.bonus[c];if(li===undefined&&!r)return '';
  const T=territory(),mi=T.byId[myId()],mine=mi!==undefined&&T.owner[c]===mi&&S.mapCell===c,food=bn>0?` Fertile: +${fmtAmt(bn)} food a day.`:'';
  rvSync(T);wnSync(T);
  let h=`<div class="rv-pn"><p class="eyebrow">${li!==undefined?'Lake':r.cls>=2?'River':'Stream'}</p><p class="rv-l"><b>${esc(li!==undefined?RV.lakes[li].name:cap1(rvLabelAt(r,c)))}</b>${li!==undefined&&r?' · fed by '+esc(rvLabelAt(r,c)):''}.${food}</p>`;
  const dir=rvBridgeEdge(c);
  if(dir>=0){const b=rvBridges(T).find(x=>x.c===c),rv=RV.list[RV.E6[c*6+dir]-1];
    if(b&&b.done)h+=`<p class="hint">A bridge crosses ${esc(rvLabelAt(rv,c))} here. Attacks across the river from or into this hex lose nothing to the crossing.</p>`;
    else if(b)h+=`<p class="hint">A bridge is being built here: ready in ${esc(fmtDur(b.d-Date.now()))}.</p>`;
    else if(mine){const st=stockNow(S.nation,Date.now()),p=rvBridgeProblem(T,c,st),cap=rvBridgeCap(S.nation,T),n=rvBridges(T).filter(x=>x.id===myId()).length;
      h+=`<p class="hint">Armies attacking across a river lose ${Math.round((1-RV_CROSS)*100)}% of their strength. A bridge here removes that for attacks from or into this hex, and helps your attacks over ${esc(rvLabelAt(rv,c))} within ${RV_BRIDGE_REACH} hexes.</p>
        <div class="row" style="margin-top:10px"><button class="btn ghost" data-act="rv-bridge" data-c="${c}"${p?' disabled':''}>Build a bridge</button></div>
        <p class="hint" style="margin-top:6px">${esc(p||`Costs ${costText(rvBridgeCost(S.nation))} and takes ${fmtDur(rvBridgeHours(S.nation)*3600e3)}. You have ${n} of ${cap} ${cap===1?'bridge':'bridges'} (one for every ${BRIDGE_PER} hexes).`)}</p>${S.rvMsg?`<p class="err">${esc(S.rvMsg)}</p>`:''}`;}
    else h+=`<p class="hint">Armies attacking across ${esc(rvLabelAt(rv,c))} lose ${Math.round((1-RV_CROSS)*100)}% of their strength unless a bridge carries them.</p>`;}
  if(li===undefined&&r)h+=rvnPanel(T,r,mi,mine,c);
  if(li!==undefined)h+=wnPanel(T,c,false);
  return h+'</div>';
});
/* ───────── lake and sea names chosen by players (20 November 2026) ─────────
   A nation names the lakes and the sea within WN_REACH (5) hexes of its land, counted hex by hex from any hex it holds,
   over land or water.
   A lake (water shut in by land, lakeMap, or one of the small lakes of the river network, RV.lakes) carries one name.
   Of the nations that named it and still hold land within reach, the nearest one's name is on the map (the fewest hexes
   from its land to the lake: a nation holding the lake itself is nearest of all); as near, the name given first. A lake
   of the river network keeps the map's own name until a nation names it.
   The sea: a nation's waters are the hexes of sea within reach of its land. Where land or distance breaks them, they
   fall into pieces, and a name goes on one piece: the one holding the hex it was given at. Where the named waters of
   two nations overlap, each hex carries the nearer nation's name; as near, the name given first. Neighbours may give
   their waters the same name, and one label then covers them.
   Names follow the land: lose the land within reach and the name goes with it, win it back and the name comes back.
   Kept in each namer's own record, n.wtn = [{r: region, c: hex, n: name, t: when}], c being a hex of the lake or of
   the sea, where the name was given. A hidden nation's names are not shown.
   After wnSync(T): WN.lake (key → the names given for that lake, the one on the map first), WN.sea (sea hex → the names
   that reach it, the one on the map first), WN.parts (runs of sea under one name, for the labels), WN.lakes (named
   lakes of open water, for theirs), and every lake of the river network has its name (L.name; L.name0 the map's). */
const WN_REACH=5,WTN_MAX=30;
NORM_HOOKS.push((n,d)=>{
  const a=Array.isArray(d.wtn)?d.wtn:[],seen=new Map();
  for(const e of a){if(!e||typeof e!=='object'||typeof e.r!=='string'||!REG_BY_ID[e.r]||!Number.isInteger(e.c)||e.c<0||e.c>=4e6)continue;
    const nm=c3CleanName(e.n,RVN_LEN);if(nm.length<2)continue;const k=e.r+':'+e.c;seen.delete(k);seen.set(k,{r:e.r,c:e.c,n:nm,t:typeof e.t==='number'&&isFinite(e.t)?e.t:0});}
  const out=[...seen.values()].slice(-WTN_MAX);if(out.length)n.wtn=out;else delete n.wtn;
});
/* every hex's body of water, from the map as it was made (a reclaimed hex leaves its body whole): of[c] the body, -1 on
   land; bodies[b] = {id, n, lake, cells (a lake's only)} */
let WB=null;
function wbMap(){
  if(WB)return WB;const N=MAP.N,T=MAP_T0,nb=MAP.nbr,of=new Int32Array(N).fill(-1),L=lakeMap(),bodies=[];
  for(let i=0;i<N;i++){if(T[i]>=2||of[i]>=0)continue;const id=bodies.length,cells=[i];of[i]=id;
    for(let q=0;q<cells.length;q++){const a=cells[q];for(let d=0;d<6;d++){const j=nb[a*6+d];if(j>=0&&T[j]<2&&of[j]<0){of[j]=id;cells.push(j);}}}
    const lake=L[i]===1;bodies.push({id,n:cells.length,lake,cells:lake?cells:null});}
  return WB={of,bodies};
}
/* what hex c is to a namer: {k:'v', id} a lake of the river network, {k:'l', id} a lake of open water (its body),
   {k:'s', b} the sea (its body), or null (land, or a hex reclaimed from the sea) */
function wnKind(c){
  if(!Number.isInteger(c)||c<0||c>=MAP.N)return null;
  if(MAP.T[c]>=2){const li=RV&&RV.lakeAt?RV.lakeAt.get(c):undefined;return li===undefined?null:{k:'v',id:li};}
  const W=wbMap(),b=W.of[c];if(b<0)return null;return W.bodies[b].lake?{k:'l',id:b}:{k:'s',b};
}
const wnKey=K=>K.k==='s'?'s'+K.b:K.k+K.id;
function wnLakeCells(K){return K.k==='v'?((RV&&RV.lakes[K.id]&&RV.lakes[K.id].cells)||[]):wbMap().bodies[K.id].cells.filter(c=>MAP.T[c]<2);}
function wnLakeDist(R,cells){let d=Infinity;for(const c of cells){const v=R.get(c);if(v!==undefined&&v<d)d=v;}return d;}
/* nation i's reach and waters, for the land as it stands in T (memoised per T, which is the same object while the land
   is unchanged): R, Map hex → hexes from its land (0 on it, up to WN_REACH); pc, Map sea hex → its piece; size[p] */
let wnWK=null,wnWM=new Map(),wnOwn=null;
function wnWaters(T,i){
  if(wnWK!==T){wnWK=T;wnWM=new Map();wnOwn=null;}let W=wnWM.get(i);if(W)return W;
  if(!wnOwn){wnOwn=new Map();for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(!(o>=0))continue;const a=wnOwn.get(o);if(a)a.push(c);else wnOwn.set(o,[c]);}}
  const q=(wnOwn.get(i)||[]).slice(),R=new Map(q.map(c=>[c,0]));
  for(let h=0;h<q.length;h++){const a=q[h],d=R.get(a);if(d>=WN_REACH)continue;for(let k=0;k<6;k++){const j=MAP.nbr[a*6+k];if(j>=0&&!R.has(j)){R.set(j,d+1);q.push(j);}}}
  const B=wbMap(),sea=c=>MAP.T[c]<2&&B.of[c]>=0&&!B.bodies[B.of[c]].lake,pc=new Map(),size=[];
  for(const c of R.keys()){if(!sea(c)||pc.has(c))continue;const p=size.length,z=[c];pc.set(c,p);
    for(let h=0;h<z.length;h++){const a=z[h];for(let k=0;k<6;k++){const j=MAP.nbr[a*6+k];if(j>=0&&R.has(j)&&!pc.has(j)&&sea(j)){pc.set(j,p);z.push(j);}}}
    size.push(z.length);}
  W={R,pc,size};wnWM.set(i,W);return W;
}
/* where to write a name over these hexes: the hexes deepest inside them and nearest their middle first (map units) */
function wnSpots(cells){
  const set=new Set(cells),PW=MAP.W,ref=MAP.cx[cells[0]],ux=c=>{let v=MAP.cx[c];if(v-ref>PW/2)v-=PW;else if(ref-v>PW/2)v+=PW;return v;};
  let sx=0,sy=0,x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const c of cells){const x=ux(c),y=MAP.cy[c];sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  const mx=sx/cells.length,my=sy/cells.length,dep=new Map(),q=[];
  for(const c of cells){for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j<0||!set.has(j)){dep.set(c,0);q.push(c);break;}}}
  for(let h=0;h<q.length;h++){const a=q[h],v=dep.get(a);for(let d=0;d<6;d++){const j=MAP.nbr[a*6+d];if(j>=0&&set.has(j)&&!dep.has(j)){dep.set(j,v+1);q.push(j);}}}
  const sc=new Map(cells.map(c=>[c,Math.min(dep.get(c)||0,3)*2*HEX_W-Math.hypot(ux(c)-mx,MAP.cy[c]-my)]));
  return {list:cells.slice().sort((a,b)=>sc.get(b)-sc.get(a)).slice(0,12),w:x1-x0+HEX_W,h:y1-y0+2*HEX_R};
}
const WN={lake:new Map(),sea:new Map(),parts:[],lakes:[]};
let wnK=null;
function wnSync(T){
  if(!T||!T.list||!T.owner)return WN;const K=wnK;
  if(K&&K[0]===T&&K[1]===S.nation&&K[2]===S.world&&K[3]===HIDN.w&&K[4]===RV)return WN;
  wnK=[T,S.nation,S.world,HIDN.w,RV];
  if(RV)for(const L of RV.lakes){if(L.name0===undefined)L.name0=L.name;L.name=L.name0;}
  const lake=new Map(),sea=new Map();
  T.list.forEach((x,i)=>{if(x.npc||x.hid||!x.n||!Array.isArray(x.n.wtn))return;
    const es=x.n.wtn.filter(e=>e&&e.r===REG.id);if(!es.length)return;
    const W=wnWaters(T,i),seen=new Set();
    /* the newest name first: two names for one lake or one piece (pieces that grew together) leave the newer */
    for(const e of es.slice().sort((a,b)=>(b.t||0)-(a.t||0))){const Kd=wnKind(e.c);if(!Kd)continue;
      if(Kd.k==='s'){const p=W.pc.get(e.c);if(p===undefined||seen.has('s'+p))continue;seen.add('s'+p);
        for(const [c,pp] of W.pc){if(pp!==p)continue;const o={i,id:x.id,nm:e.n,t:e.t||0,d:W.R.get(c),c:e.c};const a=sea.get(c);if(a)a.push(o);else sea.set(c,[o]);}}
      else{const key=wnKey(Kd);if(seen.has(key))continue;seen.add(key);const d=wnLakeDist(W.R,wnLakeCells(Kd));if(!(d<=WN_REACH))continue;
        const o={i,id:x.id,nm:e.n,t:e.t||0,d,c:e.c};const a=lake.get(key);if(a)a.push(o);else lake.set(key,[o]);}}
  });
  /* nearest first; as near, the name given first */
  const by=(a,b)=>a.d-b.d||a.t-b.t||a.i-b.i;
  for(const a of lake.values())a.sort(by);for(const a of sea.values())a.sort(by);
  if(RV)for(const [key,a] of lake)if(key[0]==='v'&&RV.lakes[+key.slice(1)])RV.lakes[+key.slice(1)].name=a[0].nm;
  /* the runs of sea under one name, and the named lakes of open water, with where to write their names */
  const parts=[],done=new Set();
  for(const [c,a] of sea){if(done.has(c))continue;const nm=a[0].nm,cells=[c];done.add(c);
    for(let q=0;q<cells.length;q++){const z=cells[q];for(let d=0;d<6;d++){const j=MAP.nbr[z*6+d];if(j<0||done.has(j))continue;const b=sea.get(j);if(b&&b[0].nm===nm){done.add(j);cells.push(j);}}}
    parts.push({nm,n:cells.length,...wnSpots(cells)});}
  parts.sort((a,b)=>b.n-a.n);
  const lakes=[];for(const [key,a] of lake)if(key[0]==='l'){const cells=wnLakeCells({k:'l',id:+key.slice(1)});if(cells.length)lakes.push({nm:a[0].nm,n:cells.length,...wnSpots(cells)});}
  WN.lake=lake;WN.sea=sea;WN.parts=parts;WN.lakes=lakes;return WN;
}
/* the name of the lake or sea at hex c: {k, id|b, nm (on the map; '' if none), by (who gave it, null: the map's own),
   nm0 (the map's own), all (every name given for it there, the one on the map first)}, or null */
function wnAt(T,c){
  const Kd=wnKind(c);if(!Kd)return null;wnSync(T);
  if(Kd.k==='s'){const a=WN.sea.get(c)||[];return {...Kd,nm:a.length?a[0].nm:'',by:a.length?a[0].id:null,nm0:'',all:a};}
  const a=WN.lake.get(wnKey(Kd))||[],nm0=Kd.k==='v'&&RV&&RV.lakes[Kd.id]?RV.lakes[Kd.id].name0||'':'';
  return {...Kd,nm:a.length?a[0].nm:nm0,by:a.length?a[0].id:null,nm0,all:a};
}
/* a lake or sea of this region already called this (folded) name, as a reason, or ''; Kd, if given, is the one being
   named (its own names are no clash, nor are the names of other waters of the same sea) */
function wnTaken(f,Kd){
  if(RV)for(const L of RV.lakes){if(Kd&&Kd.k==='v'&&Kd.id===L.id)continue;const hit=[L.name,L.name0].find(x=>x&&rvFold(x)===f);if(hit)return `${cap1(hit)} is a lake in ${REGION} already.`;}
  for(const [key,a] of WN.lake){if(Kd&&key===wnKey(Kd))continue;const h=a.find(o=>rvFold(o.nm)===f);if(h)return `${cap1(h.nm)} is a lake in ${REGION} already.`;}
  const of=wbMap().of;for(const [c,a] of WN.sea){if(Kd&&Kd.k==='s'&&of[c]===Kd.b)continue;const h=a.find(o=>rvFold(o.nm)===f);if(h)return `There is already a sea called ${cap1(h.nm)} in ${REGION}.`;}
  return '';
}
function wnNameProblem(c,nm){
  if(nm.length<2||!/\p{L}/u.test(nm))return 'Give it a name of at least two characters, with a letter in it.';
  const f=rvFold(nm);
  if(RV)for(const o of RV.list){const hit=[o.name,o.name0].concat(o.nm?[...o.nm.values()]:[]).find(x=>x&&rvFold(x)===f);if(hit)return `There is already a river called ${cap1(hit)} in ${REGION}.`;}
  if(typeof mrTaken==='function'){const m=mrTaken(f,-1);if(m)return m;}
  return wnTaken(f,wnKind(c));
}
/* whether this nation may name the lake or sea at hex c: [T, kind, waters, index] or the reason it may not */
function wnMine(c){
  if(!S.nation||cellOf(S.nation.loc)<0)return 'Settle your nation on the map first.';
  const T=territory(),mi=T.byId[myId()],Kd=wnKind(c);if(mi===undefined)return 'Settle your nation on the map first.';
  if(!Kd)return 'Only lakes and the sea can be named here.';
  const W=wnWaters(T,mi);
  if(Kd.k==='s'?!W.pc.has(c):!(wnLakeDist(W.R,wnLakeCells(Kd))<=WN_REACH))return `You can name ${Kd.k==='s'?'the sea':'a lake'} only within ${WN_REACH} hexes of your land.`;
  wnSync(T);return [T,Kd,W,mi];
}
/* this nation's names on record for the same lake, or the same piece of its waters, as hex c */
function wnSame(Kd,W,c){
  const p=Kd.k==='s'?W.pc.get(c):null;
  return e=>{if(!e||e.r!==REG.id)return false;const K2=wnKind(e.c);if(!K2||K2.k!==Kd.k)return false;return Kd.k==='s'?W.pc.get(e.c)===p:K2.id===Kd.id;};
}
/* where this nation stands at hex c: its name there (mine), what shows there without it (back), what shows (shown) */
function wnMineOf(T,c){
  const me=myId(),at=wnAt(T,c),my=at.all.find(o=>o.id===me),rest=at.all.filter(o=>o.id!==me);
  return {mine:my?my.nm:'',back:rest.length?rest[0].nm:at.nm0||'',shown:at.nm,by:at.by,at,my};
}
/* one line in the nation's history for a run of renames within six hours; back where it began, no line at all */
function wnLog(n,nm,old,fx,now){
  n.log=Array.isArray(n.log)?n.log:[];
  const j=n.log.findIndex((l,i)=>i<12&&l&&l.k==='wtren'&&l.a===old&&now-l.t<6*3600e3);
  if(j>=0){const l=n.log.splice(j,1)[0];if(nm&&(l.b||'')!==nm)n.log.unshift({...l,a:nm,t:now});return;}
  if(!nm)return;n.log.unshift({t:now,k:'wtren',a:nm,b:old||'',fx});n.log=n.log.slice(0,60);
}
function wnDone(){S.wnEdit=null;S.wnVal=null;S.wnErr='';}
function wnRename(c,raw){
  const m=wnMine(c);if(typeof m==='string'){S.wnErr=m;updateMapPanel();return false;}
  const [T,Kd,W]=m,lake=Kd.k!=='s',{mine,back}=wnMineOf(T,c),old=mine||back,nm=rvTidy(raw);
  if(nm===old){wnDone();updateMapPanel();return false;}
  if(mine&&back&&nm===back)return wnReset(c);
  const why=wnNameProblem(c,nm);if(why){S.wnVal=nm;S.wnErr=why;updateMapPanel();return false;}
  const n=clone(S.nation),now=Date.now(),same=wnSame(Kd,W,c);
  n.wtn=(Array.isArray(n.wtn)?n.wtn:[]).filter(e=>!same(e)).concat({r:REG.id,c,n:nm,t:now}).slice(-WTN_MAX);
  wnLog(n,nm,old,lake?'l':'s',now);commit(n);
  wnDone();const T2=territory(),at=wnAt(T2,c);updateMapPanel();redrawMaps();
  const was=old?cap1(old):lake?'The lake':'The sea off your coast';
  if(!lake){toast(`${was} is now called ${nm}. Every player in ${REGION} sees the name on the sea within ${WN_REACH} hexes of your land there.`);return true;}
  if(at&&at.by===myId())toast(`${was} is now called ${nm} on every map in ${REGION}.`);
  else{const w=at&&at.all[0],i=w?T2.byId[w.id]:undefined,who=i===undefined?'Another nation':T2.list[i].n.name,me=at&&at.all.find(o=>o.id===myId());
    toast(`You call the lake ${nm}. ${who}’s name for it, ${at?at.nm:''}, stays on the map: ${me&&w&&w.d<me.d?'its land lies nearer the lake':'it named the lake first'}.`);}
  return true;
}
/* this nation's name goes, and the lake or sea shows what it would without it */
function wnReset(c){
  const m=wnMine(c);if(typeof m==='string'){S.wnErr=m;updateMapPanel();return false;}
  const [T,Kd,W]=m,lake=Kd.k!=='s',{mine,back}=wnMineOf(T,c),n=clone(S.nation),now=Date.now(),same=wnSame(Kd,W,c);
  const left=(Array.isArray(n.wtn)?n.wtn:[]).filter(e=>!same(e));if(left.length)n.wtn=left;else delete n.wtn;
  wnLog(n,back,mine,lake?'l':'s',now);commit(n);
  wnDone();wnSync(territory());updateMapPanel();redrawMaps();
  toast(back?`${cap1(mine||back)} is ${back} again.`:lake?'The lake has no name again.':'The sea off your coast has no name again.');return true;
}
/* the other names given where the map shows one: “the Cold Sound in Brask” */
function wnOtherNames(T,at){
  const out=[],seen=new Set([at.nm]);
  for(const o of at.all){if(seen.has(o.nm))continue;seen.add(o.nm);const i=T.byId[o.id],who=i===undefined?'':T.list[i].n.name;out.push(esc(o.nm)+(who?' in '+esc(who):''));}
  if(at.nm0&&!seen.has(at.nm0))out.push(esc(at.nm0)+' on the old maps');
  return list(out.slice(0,4));
}
/* the side panel's part for a lake or the sea at hex c: its name and who gave it, its other names, and naming it
   (head: the eyebrow and the name too, for open water; a lake of the river network has them from the river panel) */
function wnPanel(T,c,head){
  const Kd=wnKind(c);if(!Kd)return '';const at=wnAt(T,c),me=myId(),lake=Kd.k!=='s',what=lake?'the lake':'these waters';let h='';
  if(head)h+=`<p class="eyebrow">${lake?'Lake':'Sea'}</p><p class="rv-l wn-l">${at.nm?`<b>${esc(cap1(at.nm))}</b>.`:lake?'A lake with no name yet.':'Waters with no name yet.'}</p>`;
  if(at.by&&at.by!==me){const i=T.byId[at.by],nm=i===undefined?'':T.list[i].n.name;if(nm)h+=`<p class="hint wn-by">Named by ${esc(nm)}${at.nm0&&at.nm!==at.nm0?`; on the old maps, ${esc(at.nm0)}`:''}.</p>`;}
  else if(at.by===me)h+=`<p class="hint wn-by">Named by you.</p>`;
  const aka=wnOtherNames(T,at);if(aka)h+=`<p class="hint wn-aka">Also called ${aka}.</p>`;
  if(!S.nation||cellOf(S.nation.loc)<0)return h;const mi=T.byId[me];if(mi===undefined)return h;
  const W=wnWaters(T,mi),d=lake?wnLakeDist(W.R,wnLakeCells(Kd)):W.R.get(c);
  if(lake?!(d<=WN_REACH):!W.pc.has(c))return h+`<p class="hint wn-why">${lake?`To name this lake, hold land within ${WN_REACH} hexes of it.`:`Nations name the sea within ${WN_REACH} hexes of their land.`}</p>`;
  const M=wnMineOf(T,c),re=M.mine||M.back?'Rename':'Name';
  if(S.wnEdit===c){const val=S.wnVal!=null?S.wnVal:(M.mine||M.back);
    return h+`<form id="wn-form" class="rvn-form wn-form" data-c="${c}" novalidate><label class="rvn-lab" for="wn-name">${re} ${what}</label>
      <p class="hint">${lake?`The name goes on every map in ${esc(REGION)} while no nation nearer the lake has named it.`:`The name goes on the sea within ${WN_REACH} hexes of your land here, for every player in ${esc(REGION)} to see.`} Write it as you would say it: ${lake?'“Lake Morrow”, “the Mere”':'“the Amber Sea”, “Gull Bay”'}.</p>
      <div class="name-row"><input class="input" id="wn-name" maxlength="${RVN_LEN}" value="${esc(val)}" autocomplete="off" spellcheck="false"><button class="btn" type="submit">Name it</button></div>
      <div class="row rvn-acts"><button type="button" class="linkish small" data-act="wn-cancel">Cancel</button>${M.mine?`<button type="button" class="linkish small" data-act="wn-reset" data-c="${c}">${M.back?'Bring back '+esc(M.back):'Take the name away'}</button>`:''}</div>
      ${S.wnErr?`<p class="err">${esc(S.wnErr)}</p>`:''}</form>`;}
  const you=M.mine?`You call ${lake?'it':'them'} ${esc(M.mine)}${M.shown&&M.shown!==M.mine?`; the map shows ${esc(M.shown)} here`:''}. `:'';
  const how=lake?`${d===0?'Your land takes in this lake':`This lake lies ${d} ${d===1?'hex':'hexes'} from your land`}, within the ${WN_REACH} that let you name it. Where several nations name a lake, the map shows the name of the one nearest it; as near, the one named first.`
    :`These waters lie within ${WN_REACH} hexes of your land (${W.size[W.pc.get(c)]} hexes of sea), so you may name them. Where a nation nearer has named its own waters, its name shows there.`;
  return h+`<p class="hint wn-own">${you}${how}</p>
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="wn-edit" data-c="${c}">${re} ${what}</button></div>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="wn-"]');if(!el)return;const a=el.dataset.act;
  if(a==='wn-edit'){S.wnEdit=parseInt(el.dataset.c,10);S.wnVal=null;S.wnErr='';updateMapPanel();
    const i=document.getElementById('wn-name');if(i){i.focus();try{i.select();}catch(x){}}return;}
  if(a==='wn-cancel'){wnDone();updateMapPanel();return;}
  if(a==='wn-reset')wnReset(parseInt(el.dataset.c,10));
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='wn-name')S.wnVal=e.target.value;});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='wn-form')return;e.preventDefault();const i=document.getElementById('wn-name');wnRename(parseInt(e.target.dataset.c,10),i?i.value:S.wnVal||'');});
/* the panel for a hex of open water (a lake of the river network has its part in the river panel), and the hover tip */
MAP_PANEL.push(ctx=>{const c=ctx.cell;if(c==null||!(c>=0&&c<MAP.N)||MAP.T[c]>=2||!S.nation||!wnKind(c))return '';return `<div class="rv-pn wn-pn">${wnPanel(territory(),c,true)}</div>`;});
MAP_TIP.push(ctx=>{if(ctx.kind==='mini'||ctx.kind==='atlas'||!(ctx.cell>=0&&ctx.cell<MAP.N)||MAP.T[ctx.cell]>=2)return null;try{const a=wnAt(mapTerr(ctx.kind),ctx.cell);return a&&a.nm?cap1(a.nm):null;}catch(e){return null;}});
/* the names on the map: the sea's spaced out in italic across its waters, a lake's in the lake (the river network's
   lakes are written by rvNames). Each tries its best few hexes and gives way to every name already written. */
function wnLabels(M){
  const {g,s,ox,oy,w,h,boxes,col,T}=M,hx=s*HEX_W;if(hx<5||!T)return;wnSync(T);if(!WN.parts.length&&!WN.lakes.length)return;
  const C=rvCols(col),sp=(a,b)=>{try{g.letterSpacing=a;}catch(e){}return b;};g.textBaseline='middle';g.textAlign='center';g.lineJoin='round';
  /* how many points along the top and the foot of the words fall on land (a sea's name is written on open water only) */
  const water=(x,y)=>{const c=cellAt((x-ox)/s,(y-oy)/s);return c>=0&&MAP.T[c]<2;};
  const dryAt=(x,y,tw,fs)=>{const st=Math.max(4,hx/2);let k=0;for(let t=x-tw/2;t<=x+tw/2+0.1;t+=st)for(const v of [-0.35,0.35])if(!water(t,y+v*fs))k++;return k;};
  const put=(P,fs,font,lsp,minHx,lake)=>{if(hx<minHx)return;g.font=font;sp(lsp);const tw=g.measureText(P.nm).width;
    if(P.w*s<tw*0.55&&P.h*s<fs*3)return;
    /* a lake's name may reach over its shore when the lake is too small for it, after every hex that keeps it on water */
    for(const wet of lake?[1,0]:[1])for(const c of P.list)for(const dx of lake?[0]:[0,-0.3,0.3]){const x=MAP.cx[c]*s+ox+dx*tw,y=MAP.cy[c]*s+oy;if(x-tw/2<4||x+tw/2>w-4||y-fs<4||y+fs>h-4)continue;
      const b={x:x-tw/2-3,y:y-fs*0.75,w:tw+6,h:fs*1.5};if(rvHit(boxes,b)||(wet&&dryAt(x,y,tw,fs)))continue;
      boxes.push(b);g.globalAlpha=0.85;g.lineWidth=3.4;g.strokeStyle=col.sheet;g.strokeText(P.nm,x,y);g.globalAlpha=1;g.fillStyle=C.i;g.fillText(P.nm,x,y);return;}};
  const fs=Math.round(clamp(8+hx*0.3,11,17));
  for(const P of WN.parts)put(P,fs,'italic 500 '+fs+'px '+MAP_FONT,Math.round(fs*0.22)+'px',P.n>=12?5:9,false);
  for(const P of WN.lakes)put(P,fs-1,'italic 600 '+(fs-1)+'px '+MAP_FONT,'0px',P.n>=6?9:14,true);
  sp('0px');
}
MAP_LAYERS.push({stage:'top',kinds:['main','visit','found'],draw:wnLabels});
MAP_LEGEND.push(()=>`<span class="lg"><svg class="lg-t" width="20" height="15" viewBox="0 0 20 15" aria-hidden="true"><path d="M1 3c5 0 4 9 9 9s5-6 9-7" style="fill:none;stroke:var(--river-bank);stroke-width:3.2;stroke-linecap:round"/><path d="M1 3c5 0 4 9 9 9s5-6 9-7" style="fill:none;stroke:var(--river);stroke-width:1.8;stroke-linecap:round"/></svg>River, named at middle zoom</span><span class="lg"><svg class="lg-t" width="20" height="15" viewBox="0 0 20 15" aria-hidden="true"><path d="M4 7c0-4 6-5 9-3s4 6 0 8-9 0-9-5z" style="fill:var(--river);stroke:var(--river-bank)"/></svg>Lake</span><span class="lg"><svg class="lg-t" width="20" height="15" viewBox="0 0 20 15" aria-hidden="true"><path d="M10 0v15" style="stroke:var(--river);stroke-width:5"/><rect x="4" y="5.5" width="12" height="4" style="fill:var(--sheet);stroke:var(--ink);stroke-width:.9"/></svg>Bridge</span>`);
HELP_EXT.push({k:'rivers',t:'Rivers, lakes and mountains',body:()=>`<p>Rivers run from the hills and mountains to the sea along the edges between hexes, and lakes lie where they pool or rise. Main rivers show on the whole map, smaller rivers from middle zoom, and streams close up.</p>
  <p><b>Fertile valleys.</b> Flat land on the bank of a river yields <b>+1 food</b> a day, hills on a river <b>+0.5</b>, and a lake hex <b>+1</b>. Streams, which show only close up, add nothing.</p>
  <p><b>Crossings.</b> When every hex your side holds next to a target lies across a river from it, the attack is <b>${Math.round((1-RV_CROSS)*100)}% weaker</b>. Streams do not count.</p>
  <p><b>Bridges.</b> Select a river hex of your own on the map to build one: ${costText(BRIDGE_COST)}, ${BRIDGE_H} hours, and one for every ${BRIDGE_PER} hexes you hold. A bridge removes the penalty for attacks from or into its hex, and for your attacks over the same river within ${RV_BRIDGE_REACH} hexes. It stands while you hold the hex; lose the hex and the bridge is lost too. Bridges on the target hex help an attacker as well, so choose where you build.</p>
  <p><b>Names.</b> Every nation holding a stretch of a river or stream (its land on both banks, or on one bank with unclaimed land across) may give it a name of its own, which goes on the stretches in its land, so a river shared by several nations can carry a different name in each. The nation holding most of a river, more than half the hexes on its banks, names it across the region, except on stretches others have named. Select a hex of a river in your land and choose Name or Rename. Names follow the land: lose your stretch and your name goes with it until you win it back.</p>
  <p><b>Lakes and seas.</b> A nation may also name the lakes and the sea within ${WN_REACH} hexes of its land: select the water on the map and choose Name or Rename. A lake carries one name: where several nations have named it, the map shows the name of the one nearest it (holding the lake itself is nearest of all), and when two are as near, the one named first. On the sea, your name goes on the waters within ${WN_REACH} hexes of your land where you gave it, and where your waters meet a neighbour’s, each hex carries the name of the nearer nation. Neighbours may give their waters the same name. These names follow the land too.</p>
  <p><b>Mountain ranges.</b> Mountains that touch make a range, and the map names every range of ${MR_MIN} hexes or more. A nation holding a hex of a range may give it a name of its own: select a mountain hex on the map and choose Name or Rename. A range carries one name: where several nations have named it, the map shows the name given by the one holding most of it, and when two hold as much, the one named first. The name goes on the map, in the tips, in the history and in the Daily Dispatch. It follows the land: lose every hex of the range and your name goes with it until you win one back.</p>`});

/* ───────── mountain ranges, named by players ─────────
   A range is a run of mountain hexes that touch, as the map was made (MAP_T0 4); a map has some thirty, from a lone
   peak to ranges of several hundred hexes. The map names every range of MR_MIN hexes or more (name0: a word and a form
   from the hash of its first hex, the largest ranges first, unique in the region); a smaller run has no name until a
   nation gives it one. Every nation holding a hex of a range may name it; where several have, the map shows the name
   given by the one holding most of the range, and as many, the one named first. Names follow the land: lose every hex
   of the range and the name goes with it, win one back and it comes back.
   Kept in each namer's own record, n.mrn = [{r: region, c: a hex of the range, where the name was given, n: name,
   t: when}]. A hidden nation's names are not shown.
   After mrSync(T): MR.all (range id → the names given for it, the one on the map first) and MR.nm[id] (the name on the
   map: a player's or the map's own, '' when it has none). mrName(c), the name of the range at hex c, reads the last
   sync, so place names (placePhrase) need no territory of their own. */
const MR_MIN=6,MRN_MAX=20;
NORM_HOOKS.push((n,d)=>{
  const a=Array.isArray(d.mrn)?d.mrn:[],seen=new Map();
  for(const e of a){if(!e||typeof e!=='object'||typeof e.r!=='string'||!REG_BY_ID[e.r]||!Number.isInteger(e.c)||e.c<0||e.c>=4e6)continue;
    const nm=c3CleanName(e.n,RVN_LEN);if(nm.length<2)continue;const k=e.r+':'+e.c;seen.delete(k);seen.set(k,{r:e.r,c:e.c,n:nm,t:typeof e.t==='number'&&isFinite(e.t)?e.t:0});}
  const out=[...seen.values()].slice(-MRN_MAX);if(out.length)n.mrn=out;else delete n.mrn;
});
const MR_A=['Ard','Bran','Cairn','Dorn','Esk','Gorm','Hald','Isen','Jarr','Kell','Lorn','Morr','Nev','Orm','Rann','Skar','Tarn','Ulv','Varn','Wend','Brand','Carr','Dun','Grim'],
  MR_B=['a','ach','an','ar','ath','el','en','era','ic','ide','ing','ir','is','mar','or','oth','ska','und'],
  MR_FORM_BIG=['the {X} Mountains','the {X} Range','the {X} Spine','the {X} Heights'],MR_FORM=['the {X} Peaks','the {X} Crags','the {X} Heights','the {X} Range','the {X} Mountains'];
/* every range: of[c] its id, -1 off the mountains; list[id] = {id, cells, n, name0} */
let MRG=null;
function mrMap(){
  if(MRG)return MRG;const N=MAP.N,T=MAP_T0,nb=MAP.nbr,of=new Int32Array(N).fill(-1),list=[];
  for(let i=0;i<N;i++){if(T[i]!==4||of[i]>=0)continue;const id=list.length,cells=[i];of[i]=id;
    for(let q=0;q<cells.length;q++){const a=cells[q];for(let d=0;d<6;d++){const j=nb[a*6+d];if(j>=0&&T[j]===4&&of[j]<0){of[j]=id;cells.push(j);}}}
    list.push({id,cells,n:cells.length,name0:''});}
  const used=new Set();
  const late=R=>R.cells[0]>=FRONT_N?1:0;
  for(const R of list.slice().sort((a,b)=>late(a)-late(b)||b.n-a.n||a.id-b.id)){if(R.n<MR_MIN)continue;const h0=hash('range:'+cellKey(R.cells[0])),F=R.n>=60?MR_FORM_BIG:MR_FORM;
    for(let k=0;k<60;k++){const h=k?hash(h0+':'+k):h0,nm=F[(h>>>11)%F.length].replace('{X}',MR_A[h%MR_A.length]+MR_B[(h>>>5)%MR_B.length]),f=rvFold(nm);
      if(!used.has(f)){used.add(f);R.name0=nm;break;}}}
  return MRG={of,list};
}
function mrOf(c){if(!(c>=0&&c<MAP.N)||MAP_T0[c]!==4)return null;const G=mrMap(),id=G.of[c];return id>=0?G.list[id]:null;}
/* how many hexes of each range each nation holds in T: Map range id → Map nation index → hexes */
let mrHK=null,mrHV=null;
function mrHeld(T){
  if(mrHK===T&&mrHV)return mrHV;const H=new Map();
  for(const R of mrMap().list)for(const c of R.cells){const o=T.owner[c];if(!(o>=0))continue;let m=H.get(R.id);if(!m)H.set(R.id,m=new Map());m.set(o,(m.get(o)||0)+1);}
  mrHK=T;mrHV=H;return H;
}
const mrHolds=(T,id,i)=>{const m=mrHeld(T).get(id);return (m&&m.get(i))||0;};
const MR={all:new Map(),nm:[]};
let mrK=null;
function mrSync(T){
  if(!T||!T.list||!T.owner)return MR;const K=mrK;
  if(K&&K[0]===T&&K[1]===S.nation&&K[2]===S.world&&K[3]===HIDN.w)return MR;
  mrK=[T,S.nation,S.world,HIDN.w];
  const G=mrMap(),all=new Map();
  T.list.forEach((x,i)=>{if(x.npc||x.hid||!x.n||!Array.isArray(x.n.mrn))return;const seen=new Set();
    /* the newest name first, should a record hold two for one range */
    for(const e of x.n.mrn.filter(e=>e&&e.r===REG.id).sort((a,b)=>(b.t||0)-(a.t||0))){const id=e.c>=0&&e.c<MAP.N?G.of[e.c]:-1;if(id<0||seen.has(id))continue;seen.add(id);
      const h=mrHolds(T,id,i);if(h<1)continue;
      const o={i,id:x.id,nm:e.n,t:e.t||0,h,c:e.c},a=all.get(id);if(a)a.push(o);else all.set(id,[o]);}
  });
  /* the most hexes first; as many, the name given first */
  for(const a of all.values())a.sort((a,b)=>b.h-a.h||a.t-b.t||a.i-b.i);
  MR.all=all;MR.nm=G.list.map(R=>{const a=all.get(R.id);return a&&a.length?a[0].nm:R.name0;});return MR;
}
function mrNameOf(id){const v=MR.nm[id];return v!==undefined?v:(mrMap().list[id]||{}).name0||'';}
function mrName(c){const R=mrOf(c);return R?mrNameOf(R.id):'';}
/* “in the Kell Mountains”, “on Mount Clemency” */
function mrIn(nm){return (/^(mount|mt\.?|mont|monte|ben|pic|pico|cerro)\s/i.test(nm)?'on ':'in ')+nm;}
/* the range at hex c: {R, id, nm (on the map; '' if none), by (who gave it, null: the map's own), nm0, all}, or null */
function mrAt(T,c){
  const R=mrOf(c);if(!R)return null;mrSync(T);const a=MR.all.get(R.id)||[];
  return {R,id:R.id,nm:a.length?a[0].nm:R.name0,by:a.length?a[0].id:null,nm0:R.name0,all:a};
}
/* another range of this region already called this (folded) name, as a reason, or '' (id: the range being named) */
function mrTaken(f,id){
  for(const R of mrMap().list){if(R.id===id)continue;const hit=[MR.nm[R.id],R.name0].concat((MR.all.get(R.id)||[]).map(o=>o.nm)).find(x=>x&&rvFold(x)===f);
    if(hit)return `${cap1(hit)} is a mountain range in ${REGION} already.`;}
  return '';
}
/* names are unique among the region's ranges, rivers, lakes and seas */
function mrNameProblem(c,nm){
  if(nm.length<2||!/\p{L}/u.test(nm))return 'Give it a name of at least two characters, with a letter in it.';
  const f=rvFold(nm),R=mrOf(c),m=mrTaken(f,R?R.id:-1);if(m)return m;
  if(RV){for(const o of RV.list){const hit=[o.name,o.name0].concat(o.nm?[...o.nm.values()]:[]).find(x=>x&&rvFold(x)===f);if(hit)return `There is already a river called ${cap1(hit)} in ${REGION}.`;}
    for(const L of RV.lakes)if([L.name,L.name0].some(x=>x&&rvFold(x)===f))return `${cap1(L.name)} is a lake in ${REGION} already.`;}
  return wnTaken(f,null);
}
/* whether this nation may name the range at hex c: [T, range, index, hexes held] or the reason it may not */
function mrMine(c){
  if(!S.nation||cellOf(S.nation.loc)<0)return 'Settle your nation on the map first.';
  const T=territory(),mi=T.byId[myId()],R=mrOf(c);if(mi===undefined)return 'Settle your nation on the map first.';
  if(!R)return 'Only mountains can be named here.';
  const k=mrHolds(T,R.id,mi);if(k<1)return 'You can name a mountain range only while you hold a hex of it.';
  mrSync(T);return [T,R,mi,k];
}
const mrSame=R=>e=>!!e&&e.r===REG.id&&e.c>=0&&e.c<MAP.N&&mrMap().of[e.c]===R.id;
/* where this nation stands on the range at hex c: its name (mine), what shows without it (back), what shows (shown) */
function mrMineOf(T,c){
  const me=myId(),at=mrAt(T,c),my=at.all.find(o=>o.id===me),rest=at.all.filter(o=>o.id!==me);
  return {mine:my?my.nm:'',back:rest.length?rest[0].nm:at.nm0||'',shown:at.nm,by:at.by,at,my};
}
/* one line in the nation's history for a run of renames within six hours; back where it began, no line at all */
function mrLog(n,nm,old,now){
  n.log=Array.isArray(n.log)?n.log:[];
  const j=n.log.findIndex((l,i)=>i<12&&l&&l.k==='mrren'&&l.a===old&&now-l.t<6*3600e3);
  if(j>=0){const l=n.log.splice(j,1)[0];if(nm&&(l.b||'')!==nm)n.log.unshift({...l,a:nm,t:now});return;}
  if(!nm)return;n.log.unshift({t:now,k:'mrren',a:nm,b:old||''});n.log=n.log.slice(0,60);
}
function mrDone(){S.mrEdit=null;S.mrVal=null;S.mrErr='';}
function mrRename(c,raw){
  const m=mrMine(c);if(typeof m==='string'){S.mrErr=m;updateMapPanel();return false;}
  const [T,R]=m,{mine,back}=mrMineOf(T,c),old=mine||back,nm=rvTidy(raw);
  if(nm===old){mrDone();updateMapPanel();return false;}
  if(mine&&back&&nm===back)return mrReset(c);
  const why=mrNameProblem(c,nm);if(why){S.mrVal=nm;S.mrErr=why;updateMapPanel();return false;}
  const n=clone(S.nation),now=Date.now(),same=mrSame(R);
  n.mrn=(Array.isArray(n.mrn)?n.mrn:[]).filter(e=>!same(e)).concat({r:REG.id,c,n:nm,t:now}).slice(-MRN_MAX);
  mrLog(n,nm,old,now);commit(n);
  mrDone();const T2=territory(),at=mrAt(T2,c);updateMapPanel();redrawMaps();
  if(at&&at.by===myId()){toast(`${old?cap1(old):'The range'} is now called ${nm} on every map in ${REGION}.`);return true;}
  const w=at&&at.all[0],i=w?T2.byId[w.id]:undefined,who=i===undefined?'Another nation':T2.list[i].n.name,me=at&&at.all.find(o=>o.id===myId());
  toast(`You call the range ${nm}. ${who}’s name for it, ${at?at.nm:''}, stays on the map: ${me&&w&&w.h>me.h?'it holds more of the range':'it named the range first'}.`);
  return true;
}
/* this nation's name goes, and the range shows what it would without it */
function mrReset(c){
  const m=mrMine(c);if(typeof m==='string'){S.mrErr=m;updateMapPanel();return false;}
  const [T,R]=m,{mine,back}=mrMineOf(T,c),n=clone(S.nation),now=Date.now(),same=mrSame(R);
  const left=(Array.isArray(n.mrn)?n.mrn:[]).filter(e=>!same(e));if(left.length)n.mrn=left;else delete n.mrn;
  mrLog(n,back,mine,now);commit(n);
  mrDone();mrSync(territory());updateMapPanel();redrawMaps();
  toast(back?`${cap1(mine||back)} is ${back} again.`:'The range has no name again.');return true;
}
/* the side panel's part for a hex of mountains: the range's name and who gave it, its other names, and naming it */
function mrPanel(T,c){
  const R=mrOf(c);if(!R)return '';const at=mrAt(T,c),me=myId(),big=R.n>=MR_MIN,hx=R.n===1?'1 hex':R.n+' hexes';
  let h=`<p class="eyebrow">${big?'Mountain range':'Mountains'}</p><p class="rv-l mr-l">${at.nm?`<b>${esc(cap1(at.nm))}</b> · ${hx} of mountains.`:`Mountains with no name yet · ${hx}.`}</p>`;
  if(at.by&&at.by!==me){const i=T.byId[at.by],nm=i===undefined?'':T.list[i].n.name;if(nm)h+=`<p class="hint mr-by">Named by ${esc(nm)}.</p>`;}
  else if(at.by===me)h+=`<p class="hint mr-by">Named by you.</p>`;
  const aka=wnOtherNames(T,at);if(aka)h+=`<p class="hint mr-aka">Also called ${aka}.</p>`;
  if(!S.nation||cellOf(S.nation.loc)<0)return h;const mi=T.byId[me];if(mi===undefined)return h;
  const k=mrHolds(T,R.id,mi),what=big?'the range':'these mountains';
  if(k<1)return h+`<p class="hint mr-why">To name ${big?'this range':'these mountains'}, hold a hex of ${big?'it':'them'}.</p>`;
  const M=mrMineOf(T,c),re=M.mine||M.back?'Rename':'Name';
  if(S.mrEdit===R.id){const val=S.mrVal!=null?S.mrVal:(M.mine||M.back);
    return h+`<form id="mr-form" class="rvn-form mr-form" data-c="${c}" novalidate><label class="rvn-lab" for="mr-name">${re} ${what}</label>
      <p class="hint">The name goes on every map in ${esc(REGION)} and in the Daily Dispatch while no nation holding more of the range has named it. Write it as you would say it: “the Grey Spine”, “the Saltpeaks”, “Mount Clemency”.</p>
      <div class="name-row"><input class="input" id="mr-name" maxlength="${RVN_LEN}" value="${esc(val)}" autocomplete="off" spellcheck="false"><button class="btn" type="submit">Name it</button></div>
      <div class="row rvn-acts"><button type="button" class="linkish small" data-act="mr-cancel">Cancel</button>${M.mine?`<button type="button" class="linkish small" data-act="mr-reset" data-c="${c}">${M.back?'Bring back '+esc(M.back):'Take the name away'}</button>`:''}</div>
      ${S.mrErr?`<p class="err">${esc(S.mrErr)}</p>`:''}</form>`;}
  const you=M.mine?`You call ${big?'it':'them'} ${esc(M.mine)}${M.shown&&M.shown!==M.mine?`; the map shows ${esc(M.shown)}`:''}. `:'';
  const held=R.n===1?'You hold this mountain':k===R.n?`You hold all ${R.n} hexes of it`:`You hold ${k} of its ${R.n} hexes`;
  return h+`<p class="hint mr-own">${you}${held}, so you may name ${big?'it':'them'}. Where several nations name a range, the map shows the name given by the one holding most of it; as many, the one named first.</p>
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="mr-edit" data-c="${c}">${re} ${what}</button></div>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="mr-"]');if(!el)return;const a=el.dataset.act;
  if(a==='mr-edit'){const R=mrOf(parseInt(el.dataset.c,10));S.mrEdit=R?R.id:null;S.mrVal=null;S.mrErr='';updateMapPanel();
    const i=document.getElementById('mr-name');if(i){i.focus();try{i.select();}catch(x){}}return;}
  if(a==='mr-cancel'){mrDone();updateMapPanel();return;}
  if(a==='mr-reset')mrReset(parseInt(el.dataset.c,10));
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='mr-name')S.mrVal=e.target.value;});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='mr-form')return;e.preventDefault();const i=document.getElementById('mr-name');mrRename(parseInt(e.target.dataset.c,10),i?i.value:S.mrVal||'');});
MAP_PANEL.push(ctx=>{const c=ctx.cell;if(c==null||!mrOf(c))return '';return `<div class="rv-pn mr-pn">${mrPanel(territory(),c)}</div>`;});
MAP_TIP.push(ctx=>{if(ctx.kind==='mini'||ctx.kind==='atlas'||!mrOf(ctx.cell))return null;try{const a=mrAt(mapTerr(ctx.kind),ctx.cell);return a&&a.nm?cap1(a.nm):null;}catch(e){return null;}});
/* the snow in the Dispatch's weather lies on the passes of the range most of the cold mountains belong to */
function mrSnowOf(cells,cold){
  try{mrSync(territory());}catch(e){}
  const G=mrMap(),k=new Map();for(const c of cells){if(MAP_T0[c]!==4||!cold(c))continue;const id=G.of[c];if(id>=0&&mrNameOf(id))k.set(id,(k.get(id)||0)+1);}
  let best=-1,bv=0;for(const [id,v] of k)if(v>bv){best=id;bv=v;}
  return best>=0?' of '+mrNameOf(best):'';
}
/* how deep inside its range each hex lies: Map hex → hexes from the range's edge (0 on it) */
function mrDepth(cells){
  const set=new Set(cells),D=new Map(),q=[];
  for(const c of cells)for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j<0||!set.has(j)){D.set(c,0);q.push(c);break;}}
  for(let h=0;h<q.length;h++){const a=q[h],v=D.get(a);for(let d=0;d<6;d++){const j=MAP.nbr[a*6+d];if(j>=0&&set.has(j)&&!D.has(j)){D.set(j,v+1);q.push(j);}}}
  return D;
}
/* the names on the map, in spaced capitals over the range: the largest ranges from far out, the smallest close up.
   They give way to every name already written (nations, cities, rivers, the sea). Close in, where the range's middle
   is off the screen, the name goes on the part in view, as deep inside it and as near the middle of the screen as may be */
function mrLabels(M){
  const {g,s,ox,oy,w,h,boxes,col,T}=M,hx=s*HEX_W;if(hx<4||!T)return;mrSync(T);
  const G=mrMap(),ink=rlfDark(col)?'#dcc7a2':'#6b5234',fs=Math.round(clamp(8+hx*0.25,10,15));
  g.textBaseline='middle';g.textAlign='center';g.lineJoin='round';g.font='600 '+fs+'px '+MAP_FONT;try{g.letterSpacing=Math.round(fs*0.28)+'px';}catch(e){}
  for(const R of G.list.slice().sort((a,b)=>b.n-a.n||a.id-b.id)){const nm=MR.nm[R.id];if(!nm||hx<(R.n>=100?4:R.n>=40?6:R.n>=15?9:13))continue;
    const P=R.sp||(R.sp=wnSpots(R.cells)),t=nm.replace(/^the\s+/i,'').toUpperCase(),tw=g.measureText(t).width;
    if(P.w*s<tw*0.5&&P.h*s<fs*3)continue;
    const fits=(x,y)=>x-tw/2>=4&&x+tw/2<=w-4&&y-fs>=4&&y+fs<=h-4;
    const put=(x,y)=>{if(!fits(x,y))return false;const b={x:x-tw/2-3,y:y-fs*0.75,w:tw+6,h:fs*1.5};if(rvHit(boxes,b))return false;
      boxes.push(b);g.globalAlpha=0.8;g.lineWidth=3.2;g.strokeStyle=col.sheet;g.strokeText(t,x,y);g.globalAlpha=1;g.fillStyle=ink;g.fillText(t,x,y);return true;};
    let done=false;for(const c of P.list)if(put(MAP.cx[c]*s+ox,MAP.cy[c]*s+oy)){done=true;break;}
    if(done||hx<9)continue;
    const D=R.dep||(R.dep=mrDepth(R.cells)),vis=[];
    for(const c of R.cells){const x=MAP.cx[c]*s+ox,y=MAP.cy[c]*s+oy;if(fits(x,y))vis.push([Math.min(D.get(c)||0,3),Math.hypot(x-w/2,y-h/2),x,y]);}
    vis.sort((a,b)=>b[0]-a[0]||a[1]-b[1]);for(const v of vis.slice(0,16))if(put(v[2],v[3]))break;
  }
  try{g.letterSpacing='0px';}catch(e){}
}
MAP_LAYERS.push({stage:'top',kinds:['main','visit','found'],draw:mrLabels});

/* the overlay: a few slow glints drift downstream on the rivers in view (none with reduced motion) */
MFX_LAYERS.push({
  build:(f,T)=>{f.rv=null;if(f.kind==='mini'||f.kind==='atlas'||!rvGeom())return;const {s,ox,oy,w,h}=f,hx=s*HEX_W;if(hx<9)return;
    /* no glints on stretches frozen in winter (Agent C's seasons, when present) */
    let fr=null;if(typeof seaFrozen==='function')try{const st=typeof seaState==='function'?seaState():undefined;fr=(x,y)=>seaFrozen(cellAt(x,y),st);}catch(e){fr=null;}
    const tier=rvTier(s),out=[];let n=0;
    for(const r of RV.list){if(r.cls<Math.max(2,tier)||!r._g)continue;const {P,cum,bb,L}=r._g;if(bb[2]*s+ox<0||bb[0]*s+ox>w||bb[3]*s+oy<0||bb[1]*s+oy>h)continue;
      let fz=null;if(fr){try{fz=P.map(q=>fr(q[0]+0.6,q[1]+0.4));}catch(e){fz=null;}if(fz&&fz.every(Boolean))continue;}
      const k=Math.min(8,Math.max(1,Math.round(L*s/110)));if(n+k>140)break;n+=k;
      out.push({X:P.map(p=>p[0]*s+ox),Y:P.map(p=>p[1]*s+oy),cs:cum.map(c=>c*s),L:L*s,k,ph:rvHash(r.id,7),sp:9+5*rvHash(r.id,9),fz});}
    f.rv=out.length?out:null;},
  busy:(f,rm)=>!rm&&!!f.rv,
  draw:(f,g,t,rm)=>{if(rm||!f.rv)return;const dk=f.dk,P=[new Path2D(),new Path2D()],gl=Math.min(7,Math.max(3,f.s*HEX_W*0.14));
    for(const r of f.rv)for(let j=0;j<r.k;j++){const u=((t*r.sp/r.L)+j/r.k+r.ph)%1,d=u*r.L,a=Math.sin(Math.PI*u);let q=1;while(q<r.cs.length-1&&r.cs[q]<d)q++;
      if(r.fz&&(r.fz[q-1]||r.fz[q]))continue;
      const tt=(d-r.cs[q-1])/((r.cs[q]-r.cs[q-1])||1),x=r.X[q-1]+(r.X[q]-r.X[q-1])*tt,y=r.Y[q-1]+(r.Y[q]-r.Y[q-1])*tt,dx=r.X[q]-r.X[q-1],dy=r.Y[q]-r.Y[q-1],l=Math.hypot(dx,dy)||1;
      const p=P[a>0.6?1:0];p.moveTo(x-dx/l*gl/2,y-dy/l*gl/2);p.lineTo(x+dx/l*gl/2,y+dy/l*gl/2);}
    g.lineCap='round';g.lineWidth=1.2;g.strokeStyle=dk?'#a9dbe2':'#ffffff';g.globalAlpha=dk?0.25:0.4;g.stroke(P[0]);g.globalAlpha=dk?0.45:0.75;g.stroke(P[1]);g.globalAlpha=1;}
});
/* the World page: the main rivers on the preview of your own region (cheap: the network is already made) */
function rvPreview(g,R,sx,sy,w){
  if(R.id!==REG.id||!rvReady())return;const cs=getComputedStyle(document.documentElement);g.strokeStyle=cs.getPropertyValue('--river-far').trim()||'#5089a2';
  g.lineWidth=Math.max(0.8,w/420);g.lineCap='round';g.lineJoin='round';g.beginPath();
  for(const r of RV.list){if(r.cls<3)continue;const P=r.pts;g.moveTo(P[0][0]*sx,P[0][1]*sy);for(let k=1;k<P.length;k++)g.lineTo(P[k][0]*sx,P[k][1]*sy);}
  g.stroke();
}

