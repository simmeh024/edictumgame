/* ───────── drawing the bodies ─────────
   Three levels of detail: an overview bitmap of the whole body (2 × 1 px a tile, painted chunk by chunk in idle
   slices, with a quick low-resolution preview first), cached chunk tiles drawn with real hexagons for the middle
   zooms, and vector hexagons culled to the view close up. Ownership is a bitmap at full zoom, part of the chunk
   tiles in the middle and vector close up; only the chunks whose owners changed are redrawn. */
const SP_TS=0.4,SP_TS2=0.2,SP_L1=0.12,SP_L1B=0.3,SP_L2=0.8,SP_TILE_MAX=96,SP_MAXZ=48,SP_LUNAR=29.53*MFX_DAY;
const SP_PAL={
  moon:{l:['#ece8dc','#a1a9a9','#dbd6c8','#f6f3ea','#cdc6b4','#8a9292','#d0e3e9','#e4e2d8'],d:['#3c4241','#20272a','#30383a','#4b5150','#474b48','#181e20','#2e4952','#373e3f']},
  mars:{l:['#d99d76','#a86e53','#a8644a','#8c4f3a','#d39876','#9c5a41','#c78f6d','#f3efe9','#eec9a8','#d7a886','#e6be9a'],d:['#5c3727','#3f271d','#3a2118','#2d1912','#6a4433','#3b2318','#53372a','#8f969a','#6e4b39','#593b2c','#694836']}
};
const SP_TFC={l:{frost:'#efe2da',lake:'#6c9dbd',green:'#9db57b',sea:'#4d82a7'},d:{frost:'#8c8584',lake:'#2c5b75',green:'#3d5b33',sea:'#1e4660'}};
function spDark(){try{const v=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),m=/^#([0-9a-f]{6})$/i.exec(v);if(!m)return false;const n=parseInt(m[1],16);return ((n>>16)*0.3+((n>>8)&255)*0.59+(n&255)*0.11)<110;}catch(e){return false;}}
const spRGB=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
let SP_PC=null;
/* held while one picture is drawn (SP_PH, spDraw): some ten parts of it ask */
let SP_PH=null;
function spPal(){
  if(SP_PH)return SP_PH;const dk=spDark();if(SP_PC&&SP_PC.dk===dk)return SP_PC;
  const cs=getComputedStyle(document.documentElement),C=k=>cs.getPropertyValue(k).trim();
  const sh=dk?[0.72,0.86,1,1.14,1.3]:[0.82,0.91,1,1.06,1.12],mk=a=>a.map(h=>{const c=spRGB(h);return sh.map(f=>c.map(v=>Math.max(0,Math.min(255,Math.round(v*f)))));});
  const tf=SP_TFC[dk?'d':'l'],tfr={};for(const k in tf)tfr[k]=sh.map(f=>spRGB(tf[k]).map(v=>Math.max(0,Math.min(255,Math.round(v*f)))));
  SP_PC={dk,moon:mk(SP_PAL.moon[dk?'d':'l']),mars:mk(SP_PAL.mars[dk?'d':'l']),tf:tfr,ink:C('--ink')||'#12292a',sheet:C('--sheet')||'#f8fbf9',paper:C('--paper')||'#e8eeeb',accent:C('--accent')||'#1d6a5c',stamp:C('--stamp')||'#6a3db3',down:C('--down')||'#b3302a',space:dk?'#070c0c':'#1d2626',ink2:C('--ink-2')||'#45605c'};
  SP_PC.css={};return SP_PC;
}
const spShLv=s=>s<-56?0:s<-14?1:s<14?2:s<56?3:4;
/* a tile's colour: terrain, relief and (on Mars) the terraforming level L */
function spTfState(K,o,L){if(!K.tk)return 0;const k=K.tk[o];if(!k)return 0;const a=K.th[o]/254,b=K.th2[o]/254;
  if(K.th2[o]<255&&L>=b)return 4;if(L<a)return 0;if(k===1)return L>=a+0.15?2:1;if(k===2)return 3;if(k===3)return 4;if(k===4)return 2;return 0;}
function spRGBOf(B,P,K,o,L){const lv=spShLv(K.S[o]),st=B.id==='mars'?spTfState(K,o,L):0;
  return st?P.tf[['','frost','lake','green','sea'][st]][st===4||st===2?2:lv]:P[B.id][K.T[o]][lv];}

/* the overview bitmap */
function spOv(B){
  const P=spPal(),L=B.id==='mars'?Math.round(spTf()*100)/100:0,key=P.dk+'|'+L;
  let O=B.ov;if(O&&O.key===key)return O;
  if(!O){const cv=document.createElement('canvas');cv.width=2*B.COLS+1;cv.height=B.ROWS;const g=cv.getContext('2d',{willReadFrequently:true});O=B.ov={cv,g,img:g.createImageData(cv.width,cv.height),done:new Uint8Array(B.CX*B.CY),n:0,key:''};}
  O.key=key;O.L=L;O.done.fill(0);O.n=0;O.img.data.fill(0);
  /* the preview: maria, lowlands and the poles from the coarse functions, one sample per 8 × 8 tiles, scaled up */
  const pal=P[B.id],Q=8,pw=Math.ceil(B.COLS/Q),ph=Math.ceil(B.ROWS/Q),pv=document.createElement('canvas');pv.width=pw;pv.height=ph;const pg=pv.getContext('2d'),pi=pg.createImageData(pw,ph),pd=pi.data;
  for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){const X=i*Q+Q/2,Y=(j*Q+Q/2)*0.866;let t;
    if(B.id==='moon'){t=spMarity(B,X,Y,1)>0?1:0;if(Math.min(Y,B.YM-Y)<18)t=7;}else{t=Y<150+30*Math.sin(X/143)?0:10;if(Y<12||B.YM-Y<18)t=7;}
    const rgb=pal[t][2],p=(j*pw+i)*4;pd[p]=rgb[0];pd[p+1]=rgb[1];pd[p+2]=rgb[2];pd[p+3]=255;}
  pg.putImageData(pi,0,0);O.g.imageSmoothingEnabled=true;O.g.clearRect(0,0,O.cv.width,O.cv.height);O.g.drawImage(pv,0,0,pw*Q*2,ph*Q);
  for(const K of B.ch.values())spOvPaint(B,O,K,P,true);
  return O;
}
function spOvPaint(B,O,K,P,put){
  const d=O.img.data,W=O.cv.width;
  for(let o=0;o<SP_CH*SP_CH;o++){const c=K.id[o];if(c<0)continue;const r=(c/B.COLS)|0,q=c-r*B.COLS,rgb=spRGBOf(B,P,K,o,O.L),p=(r*W+2*q+(r&1))*4;
    d[p]=d[p+4]=rgb[0];d[p+1]=d[p+5]=rgb[1];d[p+2]=d[p+6]=rgb[2];d[p+3]=d[p+7]=255;}
  const k=K.cj*B.CX+K.ci;if(!O.done[k]){O.done[k]=1;O.n++;}
  if(put)O.g.putImageData(O.img,0,0,2*K.ci*SP_CH,K.cj*SP_CH,2*SP_CH+2,SP_CH);
}
/* The ground is worked out in chunks, the nearest to the middle of the view first: SP_IDLE_MS of a frame at rest, less while
   the map moves; and the map is drawn again when a chunk it shows is in, at most every SP_IDLE_DRAW ms, and once at the
   end. It used to be drawn for every few chunks, by this step and by WebGL's picture (moongl.js), which worked out some
   more of its own: 30 of the first 40 frames of the Moon took over 20 ms, some 100 (30 December 2026) */
const SP_IDLE={on:false,cvs:new Set()},SP_IDLE_MS=7,SP_IDLE_MOVE=3,SP_IDLE_DRAW=80;
function spIdleKick(cv){SP_IDLE.cvs.add(cv);if(SP_IDLE.on)return;SP_IDLE.on=true;requestAnimationFrame(spIdleStep);}
function spIdleStep(){
  const t0=performance.now();let more=false;
  for(const cv of [...SP_IDLE.cvs]){if(!cv.isConnected){SP_IDLE.cvs.delete(cv);continue;}const B=SPB[cv.dataset.body],O=spOv(B),P=spPal(),all=B.CX*B.CY,cw=HEX_W*SP_CH,ch=15*SP_CH;
    if(O.n<all){
      const v=spViewOf(cv),s=spScale(cv,v),cx=v.cx/cw,cy=v.cy/ch,hw=cv.clientWidth/2/s/cw+0.6,hh=cv.clientHeight/2/s/ch+0.6,q=[],ms=cv._mvg?SP_IDLE_MOVE:SP_IDLE_MS;
      for(let j=0;j<B.CY;j++)for(let i=0;i<B.CX;i++)if(!O.done[j*B.CX+i])q.push([(i+0.5-cx)**2+(j+0.5-cy)**2,i,j]);q.sort((a,b)=>a[0]-b[0]);
      for(const [,i,j] of q){if(performance.now()-t0>=ms)break;spOvPaint(B,O,spChunk(B,i,j),P,true);if(Math.abs(i+0.5-cx)<hw&&Math.abs(j+0.5-cy)<hh)cv._chn=1;}
    }
    if(O.n<all)more=true;else cv._chn=1;
    if(O.n>=all){SP_IDLE.cvs.delete(cv);cv._cht=0;spSched(cv);}else if(cv._chn&&t0-(cv._cht||0)>=SP_IDLE_DRAW){cv._chn=0;cv._cht=t0;spSched(cv);}
  }
  if(more&&!document.hidden)requestAnimationFrame(spIdleStep);else if(more)setTimeout(()=>requestAnimationFrame(spIdleStep),400);else SP_IDLE.on=false;
}

/* the ownership bitmap, kept in step with the shared result */
function spOw(B,W){
  let O=B.ow;const P=spPal();
  if(!O){const cv=document.createElement('canvas');cv.width=2*B.COLS+1;cv.height=B.ROWS;const g=cv.getContext('2d',{willReadFrequently:true});O=B.ow={cv,g,img:g.createImageData(cv.width,cv.height),W:null,dk:null,tv:new Int32Array(B.CX*B.CY)};}
  if(O.W===W&&O.dk===P.dk&&(!W.dirty||!W.dirty.length))return O;
  const d=O.img.data,Wd=O.cv.width,me=W.byId[myId()];
  const put=c=>{const i=W.own[c],r=(c/B.COLS)|0,q=c-r*B.COLS,p=(r*Wd+2*q+(r&1))*4;if(i<0){d[p+3]=d[p+7]=0;return;}const C=W.cols[i],a=C===me?190:118;d[p]=d[p+4]=C.rgb[0];d[p+1]=d[p+5]=C.rgb[1];d[p+2]=d[p+6]=C.rgb[2];d[p+3]=d[p+7]=a;};
  if(O.W!==W||O.dk!==P.dk){d.fill(0);for(const C of W.cols)for(const c of C.held)put(c);O.tv.forEach((v,i)=>{O.tv[i]=v+1;});}
  else{for(const c of W.dirty){put(c);const r=(c/B.COLS)|0,q=c-r*B.COLS;for(const [dq,dr] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]){const ci=Math.floor((q+dq)/SP_CH),cj=Math.floor((r+dr)/SP_CH);if(ci>=0&&cj>=0&&ci<B.CX&&cj<B.CY)O.tv[cj*B.CX+ci]++;}}}
  W.dirty=[];O.W=W;O.dk=P.dk;O.g.putImageData(O.img,0,0);return O;
}

/* a chunk tile for the middle zooms: hexagons, relief, crater rims and owners */
function spTileCv(B,ci,cj,W,P,L,TS){
  TS=TS||SP_TS;const ow=spOw(B,W),key=P.dk+'|'+L+'|'+ow.tv[cj*B.CX+ci],T=B.tl||(B.tl=new Map()),k0=(cj*4096+ci)*2+(TS===SP_TS?0:1),hit=T.get(k0);
  if(hit&&hit.key===key){T.delete(k0);T.set(k0,hit);return hit.cv;}
  const K=spChunk(B,ci,cj),x0=ci*SP_CH*HEX_W,y0=cj*SP_CH*15,w=Math.ceil((SP_CH+0.5)*HEX_W*TS)+2,h=Math.ceil((SP_CH*15+5)*TS)+2;
  const cv=hit&&hit.cv||document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.setTransform(TS,0,0,TS,-x0*TS+1,-y0*TS+1);
  spPaintCells(B,g,K,null,P,L,W,TS,x0-HEX_W,y0-20,x0+(SP_CH+1)*HEX_W,y0+SP_CH*15+20);
  T.delete(k0);T.set(k0,{cv,key});if(T.size>SP_TILE_MAX){const old=T.keys().next().value;T.delete(old);}
  return cv;
}
/* hexagons by colour, then owners and borders, for the chunk K (or every visible chunk when K is null) */
function spPaintCells(B,g,K,cells,P,L,W,s,bx0,by0,bx1,by1){
  const byC=new Map(),byO=new Map(),list=[];
  const add=(KK,o)=>{const c=KK.id[o];if(c<0)return;const rgb=spRGBOf(B,P,KK,o,L),k=rgb[0]<<16|rgb[1]<<8|rgb[2];let a=byC.get(k);if(!a)byC.set(k,a=[]);a.push(c);list.push(c);const ow=W.own[c];if(ow>=0){let b=byO.get(ow);if(!b)byO.set(ow,b=[]);b.push(c);}};
  if(K)for(let o=0;o<SP_CH*SP_CH;o++)add(K,o);else for(const [KK,o] of cells)add(KK,o);
  const R=HEX_R+0.6;
  for(const [k,cs] of byC){g.beginPath();for(const c of cs){const x=spX(B,c),y=spY(B,c);g.moveTo(x+HCX[0]*R,y+HCY[0]*R);for(let q=1;q<6;q++)g.lineTo(x+HCX[q]*R,y+HCY[q]*R);}g.fillStyle='rgb('+(k>>16)+','+(k>>8&255)+','+(k&255)+')';g.fill();}
  if(s*HEX_W>=12)spTexture(B,g,list,P,s);
  spLines(B,g,P,s,bx0,by0,bx1,by1);
  spCraterRims(B,g,P,s,bx0,by0,bx1,by1);
  if(s*HEX_W>=9)spGlyphs(B,g,list,P,s);
  if(s*HEX_W>=22){g.beginPath();for(const c of list)spHex(B,g,c,HEX_R);g.strokeStyle=P.dk?'rgba(225,235,231,.07)':'rgba(18,41,42,.07)';g.lineWidth=0.8/s;g.stroke();}
  g.globalAlpha=P.dk?0.5:0.42;for(const [i,cs] of byO){g.beginPath();for(const c of cs)spHex(B,g,c,HEX_R+0.5);g.fillStyle=W.cols[i].col;g.fill();}g.globalAlpha=1;
  g.lineJoin='round';g.lineCap='round';
  for(const [i,cs] of byO){g.beginPath();spEdges(B,g,cs,(c,nb)=>nb<0||W.own[nb]!==i);g.strokeStyle=W.cols[i].col;g.lineWidth=1.5/s;g.stroke();}
}
function spHex(B,g,c,R){const x=spX(B,c),y=spY(B,c);g.moveTo(x+HCX[0]*R,y+HCY[0]*R);for(let q=1;q<6;q++)g.lineTo(x+HCX[q]*R,y+HCY[q]*R);}
/* the outer edges of a set of tiles; HCX/HCY corner d to d+1 faces neighbour d */
const SP_EDGE=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]];
function spEdges(B,g,cells,test){for(const c of cells){const x=spX(B,c),y=spY(B,c);for(let d=0;d<6;d++){if(!test(c,spNb(B,c,d)))continue;const [a,b]=SP_EDGE[d];g.moveTo(x+HCX[a]*HEX_R,y+HCY[a]*HEX_R);g.lineTo(x+HCX[b]*HEX_R,y+HCY[b]*HEX_R);}}}
/* craters drawn as engraved rims: shadow inside the north-west wall, light inside the south-east */
function spCraterRims(B,g,P,s,x0,y0,x1,y1){
  const X0=(x0-HEX_W/2)/HEX_W,X1=(x1-HEX_W/2)/HEX_W,Y0=(y0-HEX_R)/HEX_W,Y1=(y1-HEX_R)/HEX_W,minR=4/(s*HEX_W);
  const cr=spCratersIn(B,X0,Y0,X1,Y1).filter(c=>c.r>=minR&&c.X>=X0-c.r&&c.X<=X1+c.r);
  if(!cr.length)return;const dk=P.dk;
  g.lineCap='round';
  for(const c of cr){const x=spFX(c.X),y=spFY(c.Y),R=c.r*HEX_W,lw=Math.max(1/s,Math.min(R*0.16,5/s));
    g.beginPath();g.arc(x,y,R*0.9,Math.PI*0.62,Math.PI*1.88);g.strokeStyle=dk?'rgba(0,0,0,.55)':'rgba(40,46,46,.30)';g.lineWidth=lw;g.stroke();
    g.beginPath();g.arc(x,y,R*0.9,-Math.PI*0.38,Math.PI*0.62);g.strokeStyle=dk?'rgba(255,255,255,.10)':'rgba(255,255,255,.55)';g.lineWidth=lw*0.8;g.stroke();
    g.beginPath();g.arc(x,y,R*1.02,0,Math.PI*2);g.strokeStyle=dk?'rgba(225,235,231,.16)':'rgba(18,41,42,.18)';g.lineWidth=0.9/s;g.stroke();}
}
/* engraving close up: stipple on the dark plains, hatching on the uplands, little craterlets everywhere */
function spTexture(B,g,cells,P,s){
  const moon=B.id==='moon',dot=[],hat=[],cl=[];
  for(const c of cells){const t=spT(B,c);if(moon?(t===1||t===5):(t===1||t===2))dot.push(c);else if(moon?(t===0||t===7):(t===0||t===10))hat.push(c);if(spH(c,9,B.seed)<(moon?0.16:0.09)&&t!==4)cl.push(c);}
  const ink=P.dk?'225,235,231':'18,41,42';
  if(dot.length){g.beginPath();for(const c of dot){const x=spX(B,c),y=spY(B,c);for(let k=0;k<4;k++){const dx=(spH(c,k,11)-0.5)*13,dy=(spH(c,k,12)-0.5)*12;g.moveTo(x+dx+0.75,y+dy);g.arc(x+dx,y+dy,0.75,0,6.283);}}g.fillStyle='rgba('+ink+','+(P.dk?0.16:0.2)+')';g.fill();}
  if(hat.length){g.beginPath();for(const c of hat){const x=spX(B,c),y=spY(B,c);for(let k=0;k<2;k++){const dx=(spH(c,k,13)-0.5)*10,dy=(spH(c,k,14)-0.5)*9;g.moveTo(x+dx-2.6,y+dy+1.5);g.lineTo(x+dx+2.6,y+dy-1.5);}}g.strokeStyle='rgba('+ink+','+(P.dk?0.12:0.13)+')';g.lineWidth=0.9/s;g.stroke();}
  if(cl.length&&s*HEX_W>=18){g.lineWidth=Math.max(0.8/s,0.7);for(const c of cl){const x=spX(B,c)+(spH(c,1,15)-0.5)*6,y=spY(B,c)+(spH(c,2,15)-0.5)*6,r=1.8+2.4*spH(c,3,15);
    g.beginPath();g.arc(x,y,r,Math.PI*0.62,Math.PI*1.88);g.strokeStyle='rgba('+ink+','+(P.dk?0.4:0.32)+')';g.stroke();g.beginPath();g.arc(x,y,r,-Math.PI*0.38,Math.PI*0.62);g.strokeStyle=P.dk?'rgba(255,255,255,.1)':'rgba(255,255,255,.7)';g.stroke();}}
}
/* rilles and old riverbeds as meandering lines */
function spLines(B,g,P,s,x0,y0,x1,y1){
  if(B.id==='mars')for(const v of spMarsGeo(B).vol){const x=spFX(v.X),y=spFY(v.Y),R=v.R*HEX_W;if(x+R<x0||x-R>x1||y+R<y0||y-R>y1)continue;
    for(let k=1;k<=(v.big?7:4);k++){const r=R*(k/((v.big?7:4)+0.6));g.beginPath();g.arc(x+r*0.04,y+r*0.04,r,0,6.283);g.strokeStyle=P.dk?'rgba(20,10,6,.35)':'rgba(110,60,40,.22)';g.lineWidth=Math.max(0.8/s,1.2);g.stroke();}
    const cr=Math.max(2.2,v.R*0.12)*HEX_W;g.beginPath();g.arc(x,y,cr,Math.PI*0.62,Math.PI*1.88);g.strokeStyle=P.dk?'rgba(0,0,0,.5)':'rgba(70,35,20,.45)';g.lineWidth=Math.max(1/s,cr*0.12);g.stroke();}
  const L=B.id==='moon'?[].concat(...spMoonBasins(B).map(b=>b.rl)):spMarsGeo(B).riv;
  g.lineCap='round';g.lineJoin='round';
  for(const r of L){const bx=r.box||(r.box=spPolyBox(r.pts));if(spFX(bx[2])<x0-40||spFX(bx[0])>x1+40||spFY(bx[3])<y0-40||spFY(bx[1])>y1+40)continue;
    g.beginPath();r.pts.forEach(([x,y],i)=>{const X=spFX(x),Y=spFY(y);if(!i)g.moveTo(X,Y);else{const [px,py]=r.pts[i-1];g.quadraticCurveTo(spFX(px),spFY(py),(spFX(px)+X)/2,(spFY(py)+Y)/2);}});
    g.strokeStyle=B.id==='moon'?(P.dk?'rgba(0,0,0,.45)':'rgba(40,50,52,.35)'):(P.dk?'rgba(20,10,6,.45)':'rgba(120,70,48,.35)');g.lineWidth=Math.max(1/s,r.w*HEX_W*0.55);g.stroke();
    g.strokeStyle=P.dk?'rgba(255,255,255,.07)':'rgba(255,255,255,.35)';g.lineWidth=Math.max(0.6/s,r.w*HEX_W*0.15);g.stroke();}
}
/* small marks close up: mountains, ice glints, riverbeds */
function spGlyphs(B,g,cells,P,s){
  const m=[],ice=[];for(const c of cells){const t=spT(B,c);if(t===4&&(B.id==='moon'||true))m.push(c);else if((B.id==='moon'&&t===6)||(B.id==='mars'&&t===7))ice.push(c);}
  if(m.length){g.beginPath();for(const c of m){const x=spX(B,c),y=spY(B,c);g.moveTo(x-4.4,y+2.8);g.lineTo(x,y-3.4);g.lineTo(x+4.4,y+2.8);}g.strokeStyle=P.dk?'rgba(225,235,231,.45)':'rgba(18,41,42,.42)';g.lineWidth=1.1/s;g.stroke();}
  if(ice.length&&s*HEX_W>=14){g.beginPath();for(const c of ice){const x=spX(B,c)+2,y=spY(B,c)-1;g.moveTo(x-2.6,y);g.lineTo(x+2.6,y);g.moveTo(x,y-2.6);g.lineTo(x,y+2.6);}g.strokeStyle=P.dk?'rgba(200,230,240,.6)':'rgba(70,120,140,.55)';g.lineWidth=0.9/s;g.stroke();}
}

/* the view: zoom z over the fitted scale, centred on cx, cy (map units) */
function spViewOf(cv){const id=cv.dataset.body,k=id+(cv.dataset.mode||'');if(!S.spV)S.spV={};return S.spV[k]||(S.spV[k]={z:1,cx:SPB[id].W/2,cy:SPB[id].H/2});}
function spScale(cv,v){const B=SPB[cv.dataset.body];return Math.min(cv.clientWidth/B.W,cv.clientHeight/B.H)*v.z;}
function spClampV(cv,v){const B=SPB[cv.dataset.body],s=spScale(cv,v),hw=cv.clientWidth/2/s,hh=cv.clientHeight/2/s;v.z=clamp(v.z,1,SP_MAXZ);v.cx=B.W<=2*hw?B.W/2:clamp(v.cx,hw,B.W-hw);v.cy=B.H<=2*hh?B.H/2:clamp(v.cy,hh,B.H-hh);}
const SP_DRAW={pend:new Set(),last:{},cost:{}};
function spSched(cv){if(SP_DRAW.pend.has(cv))return;SP_DRAW.pend.add(cv);requestAnimationFrame(()=>{SP_DRAW.pend.delete(cv);if(cv.isConnected)spDraw(cv);});}
function spRedraw(){document.querySelectorAll('canvas.sp-cv').forEach(spSched);}

function spDraw(cv){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const t0=performance.now();
  const B=SPB[cv.dataset.body],teaser=cv.dataset.mode==='teaser',dpr=Math.min(2,window.devicePixelRatio||1),PW=Math.round(w*dpr),PH=Math.round(h*dpr);
  if(cv.width!==PW||cv.height!==PH){cv.width=PW;cv.height=PH;}
  const g=cv.getContext('2d');if(!g)return;const v=spViewOf(cv);spClampV(cv,v);
  SP_PH=null;SP_PH=spPal();try{
  const s=spScale(cv,v),ox=w/2-v.cx*s,oy=h/2-v.cy*s,sd=s*dpr,P=SP_PH,W=spWorld(B),now=Date.now(),L=B.id==='mars'?Math.round(spTf(now)*100)/100:0;
  /* the ground and the colonies by WebGL, on a canvas under this one (spGl, 2026-12-28-map-webgl.js), where that is on: this
     one is then see-through, with the stars beside the body and what lies over the ground */
  const gl=spGl(cv,B,W,v,s,dpr,P,teaser);g.setTransform(dpr,0,0,dpr,0,0);
  if(gl){g.clearRect(0,0,w,h);if(gl===2)spGlCopy(g,w,h);spStars(g,w,h,P,[ox,oy,ox+B.W*s,oy+B.H*s]);}
  else{g.fillStyle=P.space;g.fillRect(0,0,w,h);spStars(g,w,h,P);}
  const O=spOv(B),ow=spOw(B,W);
  if(O.n<B.CX*B.CY)spIdleKick(cv);
  const x0=-ox/s,x1=(w-ox)/s,y0=-oy/s,y1=(h-oy)/s;
  if(teaser)g.globalAlpha=spFaint(P);
  g.imageSmoothingEnabled=true;
  const lod=sd<SP_L1?0:sd<SP_L2?1:2;
  /* a body bitmap (2 px a tile across, 1 down), only the part in view */
  const bmp=(src,a,b,c,d)=>{const sx=Math.max(0,Math.floor(a/(HEX_W/2))),sy=Math.max(0,Math.floor((b-2.5)/15)),ex=Math.min(src.width,Math.ceil(c/(HEX_W/2))+1),ey=Math.min(src.height,Math.ceil((d-2.5)/15)+1);if(ex<=sx||ey<=sy)return;
    g.drawImage(src,sx,sy,ex-sx,ey-sy,ox+sx*HEX_W/2*s,oy+(sy*15+2.5)*s,(ex-sx)*HEX_W/2*s,(ey-sy)*15*s);};
  if(gl){}
  else if(lod===0){bmp(O.cv,x0,y0,x1,y1);if(teaser)g.globalAlpha=SP_FAINT;bmp(ow.cv,x0,y0,x1,y1);}
  else if(lod===1){
    const ci0=Math.max(0,Math.floor(x0/(HEX_W*SP_CH))-1),ci1=Math.min(B.CX-1,Math.floor(x1/(HEX_W*SP_CH))),cj0=Math.max(0,Math.floor(y0/(15*SP_CH))-1),cj1=Math.min(B.CY-1,Math.floor(y1/(15*SP_CH)));
    let built=0;const tb=performance.now(),TS=sd<SP_L1B?SP_TS2:SP_TS;bmp(O.cv,x0,y0,x1,y1);
    for(let j=cj0;j<=cj1;j++)for(let i=ci0;i<=ci1;i++){const T=B.tl&&B.tl.get((j*4096+i)*2+(TS===SP_TS?0:1));let tc=null;
      if(T&&T.key===P.dk+'|'+L+'|'+ow.tv[j*B.CX+i])tc=spTileCv(B,i,j,W,P,L,TS);else if(performance.now()-tb<6||!built){tc=spTileCv(B,i,j,W,P,L,TS);built++;}
      if(!tc){const a=i*SP_CH*HEX_W,b=j*SP_CH*15;bmp(O.cv,a,b,a+(SP_CH+0.5)*HEX_W,b+SP_CH*15);bmp(ow.cv,a,b,a+(SP_CH+0.5)*HEX_W,b+SP_CH*15);spSched(cv);continue;}
      g.drawImage(tc,ox+(i*SP_CH*HEX_W-1/TS)*s,oy+(j*SP_CH*15-1/TS)*s,tc.width/TS*s,tc.height/TS*s);}
    SP_DRAW.built=built;
  }else{
    g.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
    const cells=[],r0=Math.max(0,Math.floor(y0/15)-1),r1=Math.min(B.ROWS-1,Math.ceil(y1/15)+1),c0=Math.max(0,Math.floor(x0/HEX_W)-1),c1=Math.min(B.COLS-1,Math.ceil(x1/HEX_W)+1);
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const id=r*B.COLS+c,[K,o]=spTile(B,id);cells.push([K,o]);}
    spPaintCells(B,g,null,cells,P,L,W,s,x0,y0,x1,y1);
  }
  g.globalAlpha=1;g.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
  if(B.id==='moon')spTerminator(g,B,P,now,x0,x1,y0,y1,s);
  if(!teaser)spMarks(cv,g,B,W,P,s,lod,x0,y0,x1,y1);
  g.setTransform(dpr,0,0,dpr,0,0);
  spLabels(cv,g,B,W,P,s,ox,oy,w,h,lod,teaser);
  spMini(cv,B,W,v,s);
  SP_DRAW.last[B.id+(teaser?'t':'')]={ms:performance.now()-t0,lod,z:v.z};const k=B.id+lod;(SP_DRAW.cost[k]||(SP_DRAW.cost[k]=[])).push(performance.now()-t0);
  cv._sp={s,ox,oy};if(cv._hv||+cv.dataset.hover>=0)spHover(cv);
  if(B.id==='mars'&&!teaser)spFxKick(cv);
  }finally{SP_PH=null;}
}
/* a teaser's ground and colonies are fainter */
const SP_FAINT=0.8,spFaint=P=>P.dk?0.55:0.5;
/* a few faint stars around the body; none where the body lies (b), which has none under it on a canvas that is see-through */
function spStars(g,w,h,P,b){if(b&&b[0]<=0&&b[1]<=0&&b[2]>=w&&b[3]>=h)return;g.fillStyle=P.dk?'rgba(225,235,231,.5)':'rgba(240,244,242,.55)';for(let i=0;i<70;i++){const x=spH(i,1,77)*w,y=spH(i,2,77)*h,r=spH(i,3,77)<0.9?0.6:1.1;if(b&&x+r>b[0]&&x<b[2]&&y+r>b[1]&&y<b[3])continue;g.fillRect(x,y,r,r);}}
/* the lunar day: the Sun crosses the Moon once every 29.5 game days, about four hours */
function spSunX(B,now){return ((now/SP_LUNAR)%1)*B.W;}
function spNight(B,c,now){const x=spX(B,c),xs=spSunX(B,now);let d=Math.abs(x-xs)%B.W;d=Math.min(d,B.W-d);return d>B.W/4;}
function spTerminator(g,B,P,now,x0,x1,y0,y1,s){
  const xs=spSunX(B,now),q=B.W/4,ed=B.W*0.035,a=P.dk?0.42:0.3;
  for(const k of [-1,0,1]){const n0=xs+q+k*B.W,n1=xs+3*q+k*B.W;if(n1<x0-ed||n0>x1+ed)continue;
    const gr=g.createLinearGradient(n0-ed,0,n0+ed,0);gr.addColorStop(0,'rgba(4,8,10,0)');gr.addColorStop(1,'rgba(4,8,10,'+a+')');g.fillStyle=gr;g.fillRect(Math.max(0,n0-ed),Math.max(0,y0),Math.min(B.W,n0+ed)-Math.max(0,n0-ed),Math.min(B.H,y1)-Math.max(0,y0));
    g.fillStyle='rgba(4,8,10,'+a+')';const a0=Math.max(0,n0+ed),a1=Math.min(B.W,n1-ed);if(a1>a0)g.fillRect(a0,Math.max(0,y0),a1-a0,Math.min(B.H,y1)-Math.max(0,y0));
    const gr2=g.createLinearGradient(n1-ed,0,n1+ed,0);gr2.addColorStop(0,'rgba(4,8,10,'+a+')');gr2.addColorStop(1,'rgba(4,8,10,0)');g.fillStyle=gr2;g.fillRect(Math.max(0,n1-ed),Math.max(0,y0),Math.min(B.W,n1+ed)-Math.max(0,n1-ed),Math.min(B.H,y1)-Math.max(0,y0));}
}

/* landmarks: every computer nation of every region left something on the Moon, and a few on Mars. The twelve regions
   of 19 Dec 2026 (REGX_AT on) came after the space race. The Moon looks the same from every region, so the nations come
   from regnOf: until its file is in there are no landmarks, and nothing is kept. */
function spLandmarks(B){
  if(B.lm)return B.lm;const out=[],seen=new Set(),L=REGIONS.slice(0,REGX_AT).map(regnOf);
  if(L.some(l=>!l)){B.lmAt=B.lmAt||new Map();return out;}
  const all=[].concat(...L.map((l,i)=>l.map(x=>({x,R:REGIONS[i]}))));
  for(const {x,R} of all){if(!x||!x.id||seen.has(x.id))continue;seen.add(x.id);const u=spH(hash(x.id),7,B.seed);if(B.id==='mars'&&u>0.2)continue;
    let c=-1;for(let k=0;k<12&&c<0;k++){const q=Math.floor(spH(hash(x.id),k,B.seed+1)*B.COLS),r=6+Math.floor(spH(hash(x.id),k,B.seed+2)*(B.ROWS-12)),i=r*B.COLS+q;if(!out.some(o=>Math.abs(o.c-i)<B.COLS*3&&spDist(B,o.c,i)<6))c=i;}
    if(c<0)continue;const yr=B.id==='moon'?1959+Math.floor(spH(hash(x.id),9,B.seed)*38):1976+Math.floor(spH(hash(x.id),9,B.seed)*40),kd=Math.floor(spH(hash(x.id),10,B.seed)*4);
    const nm=x.name,txt=B.id==='moon'?[`${nm}’s ${yr} flag, slightly faded`,`${nm}’s ${yr} lander, still waiting for clearance to leave`,`${nm}’s ${yr} plaque: “${x.motto||'We came in peace'}”`,`${nm}’s ${yr} rover, last seen heading for the horizon`][kd]:[`${nm}’s ${yr} rover, still sending postcards`,`${nm}’s ${yr} lander, upside down but optimistic`,`${nm}’s ${yr} flag, sand-blasted to pink`,`${nm}’s ${yr} weather station: “dusty, again”`][kd];
    out.push({c,nm,txt,kd,fl:(x.flag&&x.flag.c)||['#888888'],reg:R.name});}
  B.lmAt=new Map(out.map(o=>[o.c,o]));return B.lm=out;
}
/* the browser tests' window (test/lazy-regions-page.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.regn=()=>({regnOf,spLandmarks,SPB});}catch(e){}
/* glyphs of the colony buildings, drawn in ink on the tile (map units, about one tile across) */
function spIcon(g,ic,x,y,u){
  g.beginPath();
  switch(ic){
    case 'dome':g.arc(x,y+u*0.3,u*0.55,Math.PI,0);g.closePath();g.moveTo(x-u*0.25,y+u*0.3);g.arc(x,y+u*0.3,u*0.25,Math.PI,0);break;
    case 'chimney':g.rect(x-u*0.45,y-u*0.05,u*0.9,u*0.4);g.rect(x+u*0.1,y-u*0.5,u*0.2,u*0.45);break;
    case 'derrick':g.moveTo(x-u*0.35,y+u*0.4);g.lineTo(x,y-u*0.5);g.lineTo(x+u*0.35,y+u*0.4);g.moveTo(x-u*0.2,y);g.lineTo(x+u*0.2,y);break;
    case 'ice':for(let k=0;k<3;k++){const a=k*Math.PI/3;g.moveTo(x-Math.cos(a)*u*0.45,y-Math.sin(a)*u*0.45);g.lineTo(x+Math.cos(a)*u*0.45,y+Math.sin(a)*u*0.45);}break;
    case 'solar':g.rect(x-u*0.5,y-u*0.2,u*0.45,u*0.4);g.rect(x+u*0.05,y-u*0.2,u*0.45,u*0.4);g.moveTo(x-u*0.5,y);g.lineTo(x+u*0.5,y);break;
    case 'rail':g.moveTo(x-u*0.6,y+u*0.3);g.lineTo(x+u*0.6,y-u*0.3);g.moveTo(x-u*0.6,y+u*0.45);g.lineTo(x+u*0.6,y-u*0.15);g.rect(x+u*0.35,y-u*0.45,u*0.18,u*0.18);break;
    case 'dish':g.arc(x,y,u*0.42,Math.PI*0.85,Math.PI*1.95);g.moveTo(x,y);g.lineTo(x,y+u*0.45);g.moveTo(x-u*0.25,y+u*0.45);g.lineTo(x+u*0.25,y+u*0.45);break;
    case 'rocket':g.moveTo(x,y-u*0.6);g.quadraticCurveTo(x+u*0.25,y-u*0.2,x+u*0.18,y+u*0.35);g.lineTo(x-u*0.18,y+u*0.35);g.quadraticCurveTo(x-u*0.25,y-u*0.2,x,y-u*0.6);g.moveTo(x-u*0.18,y+u*0.2);g.lineTo(x-u*0.38,y+u*0.45);g.moveTo(x+u*0.18,y+u*0.2);g.lineTo(x+u*0.38,y+u*0.45);break;
    case 'greenhouse':for(let k=-1;k<=1;k++){g.moveTo(x+k*u*0.32-u*0.15,y+u*0.3);g.quadraticCurveTo(x+k*u*0.32,y-u*0.3,x+k*u*0.32+u*0.15,y+u*0.3);}break;
    case 'headframe':g.moveTo(x-u*0.35,y+u*0.4);g.lineTo(x-u*0.1,y-u*0.45);g.lineTo(x+u*0.1,y-u*0.45);g.lineTo(x+u*0.35,y+u*0.4);g.moveTo(x,y-u*0.3);g.arc(x,y-u*0.45,u*0.12,0,Math.PI*2);break;
    case 'turbine':g.moveTo(x,y+u*0.45);g.lineTo(x,y-u*0.1);for(let k=0;k<3;k++){const a=-Math.PI/2+k*2.094;g.moveTo(x,y-u*0.1);g.lineTo(x+Math.cos(a)*u*0.45,y-u*0.1+Math.sin(a)*u*0.45);}break;
    case 'engine':g.rect(x-u*0.3,y-u*0.15,u*0.6,u*0.55);g.moveTo(x-u*0.15,y-u*0.15);g.lineTo(x-u*0.15,y-u*0.45);g.moveTo(x+u*0.15,y-u*0.15);g.lineTo(x+u*0.15,y-u*0.5);g.moveTo(x+u*0.32,y-u*0.62);g.arc(x+u*0.2,y-u*0.62,u*0.12,0,Math.PI*2);break;
    /* 20 Dec 2026: the Oxygen Plant (a tank and its bubbles), the Regolith Printer (a gantry over a wall), the Earthrise Hotel
       (a block of windows under the Earth), the Fusion Reactor (a torus), a crate */
    case 'oxy':g.rect(x-u*0.2,y-u*0.1,u*0.4,u*0.5);g.moveTo(x+u*0.5,y-u*0.35);g.arc(x+u*0.4,y-u*0.35,u*0.1,0,Math.PI*2);g.moveTo(x+u*0.37,y-u*0.05);g.arc(x+u*0.3,y-u*0.05,u*0.07,0,Math.PI*2);break;
    case 'printer':g.moveTo(x-u*0.45,y+u*0.4);g.lineTo(x-u*0.45,y-u*0.4);g.lineTo(x+u*0.45,y-u*0.4);g.lineTo(x+u*0.45,y+u*0.4);g.moveTo(x-u*0.05,y-u*0.4);g.lineTo(x-u*0.05,y-u*0.1);g.rect(x-u*0.3,y+u*0.1,u*0.6,u*0.3);break;
    case 'hotel':g.rect(x-u*0.3,y-u*0.1,u*0.6,u*0.5);for(const dx of [-0.15,0.15])for(const dy of [0.05,0.25])g.rect(x+u*dx-u*0.05,y+u*dy-u*0.05,u*0.1,u*0.08);g.moveTo(x+u*0.17,y-u*0.4);g.arc(x,y-u*0.4,u*0.17,0,Math.PI*2);break;
    case 'reactor':g.ellipse(x,y,u*0.5,u*0.25,0,0,Math.PI*2);g.moveTo(x+u*0.2,y);g.ellipse(x,y,u*0.2,u*0.09,0,0,Math.PI*2);break;
    case 'crate':g.rect(x-u*0.4,y-u*0.3,u*0.8,u*0.6);g.moveTo(x-u*0.4,y-u*0.3);g.lineTo(x+u*0.4,y+u*0.3);g.moveTo(x+u*0.4,y-u*0.3);g.lineTo(x-u*0.4,y+u*0.3);break;
    default:g.arc(x,y,u*0.3,0,Math.PI*2);
  }
}
/* the player's own colony, claimable tiles, the selection, buildings and landmarks (map units) */
function spMarks(cv,g,B,W,P,s,lod,x0,y0,x1,y1){
  const me=W.byId[myId()],sel=S.spSel&&S.spSel.b===B.id?S.spSel.c:-1,inV=c=>{const x=spX(B,c),y=spY(B,c);return x>=x0-HEX_W&&x<=x1+HEX_W&&y>=y0-20&&y<=y1+20;};
  g.lineJoin='round';g.lineCap='round';
  if(me&&me.ok){
    /* the colony's border and the tiles it may claim, kept as ready paths while nothing about it changes (a minute at most: points grow by the clock) */
    const kk=W.ver+'|'+me.held.length+'|'+Math.floor(Date.now()/6e4);let K=B.mk;
    if(!K||K.n!==S.nation||K.W!==W||K.k!==kk){const set=new Set(me.held);K=B.mk={n:S.nation,W,k:kk,own:new Path2D(),cl:null,ce:null};spEdges(B,K.own,me.held,(c,nb)=>nb<0||!set.has(nb));
      if(spPoints(me.colony,0,spNbBonus(B,me))>0){const cl=spClaimable(B,W,me),cs=new Set(cl);K.cl=new Path2D();for(const c of cl)spHex(B,K.cl,c,HEX_R);K.ce=new Path2D();spEdges(B,K.ce,cl,(c,nb)=>nb<0||!cs.has(nb));}}
    if(cv.dataset.mode!=='mini'&&K.cl){g.globalAlpha=0.2;g.fillStyle=P.accent;g.fill(K.cl);g.globalAlpha=1;if(s*HEX_W>=7){g.setLineDash([3/s,2.2/s]);g.strokeStyle=P.accent;g.lineWidth=1.3/s;g.stroke(K.ce);g.setLineDash([]);}}
    g.strokeStyle=P.sheet;g.lineWidth=Math.max(4.4,2.2*2)/s;g.globalAlpha=0.7;g.stroke(K.own);g.globalAlpha=1;g.strokeStyle=P.ink;g.lineWidth=2.2/s;g.stroke(K.own);
  }
  /* buildings, close up */
  if(s*HEX_W>=11){const u=HEX_R*1.05;g.lineWidth=1.15/s;
    for(const C of W.cols){if(!C.ok)continue;const c0=C.c,cx=spX(B,c0),cy=spY(B,c0);if(cx<x0-400||cx>x1+400||cy<y0-400||cy>y1+400)continue;
      for(const b of C.colony.blds){if(!inV(b.c)||W.own[b.c]!==C.i)continue;const x=spX(B,b.c),y=spY(B,b.c),done=b.d<=Date.now();
        g.globalAlpha=0.9;g.beginPath();g.arc(x,y,u*0.78,0,Math.PI*2);g.fillStyle=P.sheet;g.fill();g.globalAlpha=1;
        spIcon(g,SP_BLDS[B.id][b.k].ic,x,y,u*0.95);g.strokeStyle=P.ink;g.stroke();if(b.u)spPips(g,x,y,u,spLvAt(b,Date.now()),P);
        if(!done){g.beginPath();for(let k=-2;k<=2;k++){g.moveTo(x+k*u*0.3-u*0.3,y+u*0.6);g.lineTo(x+k*u*0.3+u*0.3,y-u*0.6);}g.save();g.beginPath();g.arc(x,y,u*0.78,0,Math.PI*2);g.clip();g.beginPath();for(let k=-2;k<=2;k++){g.moveTo(x+k*u*0.3-u*0.3,y+u*0.6);g.lineTo(x+k*u*0.3+u*0.3,y-u*0.6);}g.strokeStyle=P.stamp;g.lineWidth=0.9/s;g.globalAlpha=0.6;g.stroke();g.restore();g.globalAlpha=1;g.lineWidth=1.15/s;}
      }}}
  /* landmarks of the computer nations */
  if(s*HEX_W>=5){for(const L of spLandmarks(B)){if(!inV(L.c))continue;const x=spX(B,L.c),y=spY(B,L.c),u=Math.max(HEX_R*0.9,5/s);
    g.beginPath();g.moveTo(x-u*0.35,y+u*0.55);g.lineTo(x-u*0.35,y-u*0.65);g.strokeStyle=P.ink;g.lineWidth=1.1/s;g.stroke();
    const fl=L.fl;for(let k=0;k<Math.min(3,fl.length);k++){g.fillStyle=safeColor(fl[k],'#888888');g.fillRect(x-u*0.35,y-u*0.65+k*u*0.4/Math.min(3,fl.length),u*0.75,u*0.4/Math.min(3,fl.length));}
    g.strokeRect(x-u*0.35,y-u*0.65,u*0.75,u*0.4);}}
  /* colonies and outposts on the move: the road from where they left and the convoy on it */
  spMvMarks(g,B,W,P,s,x0,y0,x1,y1);
  /* the tile under the mouse has its outline on a canvas of its own (spHover) */
  if(sel>=0){g.beginPath();spHex(B,g,sel,HEX_R-0.6);g.closePath();g.strokeStyle=P.stamp;g.lineWidth=2.8/s;g.stroke();
    if(s*HEX_W<6){g.beginPath();g.arc(spX(B,sel),spY(B,sel),9/s,0,Math.PI*2);g.lineWidth=2/s;g.stroke();}}
}
/* free tiles next to a colony */
function spClaimable(B,W,C){const out=new Set();for(const c of C.held)for(let d=0;d<6;d++){const nb=spNb(B,c,d);if(nb>=0&&W.own[nb]<0)out.add(nb);}return [...out];}
/* names: the great features, the colonies with their flags */
function spFeatures(B){
  if(B.ft)return B.ft;const out=[];
  if(B.id==='moon'){for(const b of spMoonBasins(B)){out.push({X:b.X,Y:b.Y,nm:b.nm,sz:b.R,k:'mare'});if(b.mt){const a=b.mt.a0+b.mt.span/2;out.push({X:b.X+Math.cos(a)*(b.R+2),Y:b.Y+Math.sin(a)*(b.R+2),nm:b.mt.nm,sz:b.R*0.45,k:'mont'});}for(const r of b.rl){const p=r.pts[Math.floor(r.pts.length/2)];out.push({X:p[0],Y:p[1],nm:r.nm,sz:6,k:'rima'});}}
    out.push({X:B.XM/2,Y:9,nm:'Polus Septentrionalis',sz:30,k:'pole'},{X:B.XM/2,Y:B.YM-9,nm:'Polus Australis',sz:30,k:'pole'});}
  else{const G=spMarsGeo(B);for(const v of G.vol)out.push({X:v.X,Y:v.Y-v.R*0.25,nm:v.nm,sz:v.R*(v.big?1.6:1),k:'mons'});for(const c of G.can){const p=c.pts[Math.floor(c.pts.length/2)];out.push({X:p[0],Y:p[1]+(c.main?c.w1+4:0),nm:c.nm,sz:c.main?60:12,k:'vall'});}
    for(const r of G.riv)if(r.w>1){const p=r.pts[Math.floor(r.pts.length/2)];out.push({X:p[0],Y:p[1],nm:r.nm,sz:10,k:'vall'});}
    for(const b of G.bas)out.push({X:b.X,Y:b.Y,nm:b.nm,sz:b.R,k:'basin'});for(const r of G.reg)out.push({X:r.X,Y:r.Y,nm:r.nm,sz:r.big?90:45,k:'reg'});}
  return B.ft=out;
}
/* the width of a name, kept: it was measured anew for every name in every frame. A typeface that comes in later has others */
const SP_TW=new Map();try{document.fonts.addEventListener('loadingdone',()=>SP_TW.clear());}catch(e){}
function spTw(g,t,font){const k=font+'|'+t;let w=SP_TW.get(k);if(w===undefined){if(SP_TW.size>3000)SP_TW.clear();g.font=font;SP_TW.set(k,w=g.measureText(t).width);}return w;}
/* while the map moves, names and flags are ready pictures (NM.put, moongl.js) where they are on its sheet; at rest, and
   the first time, they are painted stroke by stroke */
function spLabels(cv,g,B,W,P,s,ox,oy,w,h,lod,teaser){
  const NM=spGlNames(cv),dpr=Math.min(2,window.devicePixelRatio||1),mv=!!cv._mvg;
  const boxes=[],u=HEX_W*s,fit=(b)=>!(b.x+b.w<0||b.x>w||b.y+b.h<0||b.y>h)&&!boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  const col={ink:P.ink,sheet:P.sheet},lab=(t,x,y,font,a)=>{const tw=spTw(g,t,font),fs=parseFloat(font.replace(/^[^0-9]*/,''))||12,b={x:x-tw/2-3,y:y-fs/2-2,w:tw+6,h:fs+4};if(!fit(b))return false;boxes.push(b);g.globalAlpha=a==null?1:a;const pw=tw+12,ph=fs*1.5+8;if(!NM||!NM.put(g,'n|'+font+'|'+P.ink+P.sheet+'|'+t,x,y,-pw/2,-ph/2,pw,ph,dpr,mv,q=>{q.font=font;q.textAlign='center';q.textBaseline='middle';mfxLabel(q,t,0,0,col,2.8);})){g.font=font;mfxLabel(g,t,x,y,col,2.8);}g.globalAlpha=1;return true;};
  /* colonies first: the player's own, then the largest */
  if(!teaser||true){const me=W.byId[myId()];if(!W.order||W.orderV!==W.ver){W.order=W.cols.filter(C=>C.ok&&C.held.length).sort((a,b)=>b.held.length-a.held.length);W.orderV=W.ver;}const list=me&&me.ok?[me].concat(W.order.filter(C=>C!==me)):W.order;let n=0,tried=0,dense=0;
    if(lod){let k=0;for(const C of W.order){const x=spX(B,C.c)*s+ox,y=spY(B,C.c)*s+oy;if(x>-20&&x<w+20&&y>-20&&y<h+20&&++k>30)break;}dense=k>30&&u<10;}
    for(const C of list){if(n>=(lod===0?24:70)||tried>(lod===0?90:400))break;const x=spX(B,C.c)*s+ox,y=spY(B,C.c)*s+oy;if(x<-60||x>w+60||y<-30||y>h+30)continue;tried++;
      const big=C===me,fs=Math.round(clamp(10+Math.sqrt(C.held.length)*0.35+(lod?1:0),10.5,15)*(big?1.1:1));
      /* the flag on its pole at the landing tile */
      const fx=x,fy=y;const placed=lab(C.name,x,y-24,(big?700:600)+' '+fs+'px '+MAP_FONT);if(placed)n++;if((lod&&!dense)||big||placed){const fl=C.fl&&C.fl.length?C.fl:[C.col],flag=(g,fx,fy)=>{g.beginPath();g.moveTo(fx,fy+3);g.lineTo(fx,fy-12);g.strokeStyle=P.ink;g.lineWidth=1.3;g.stroke();for(let k=0;k<fl.length;k++){g.fillStyle=safeColor(fl[k],C.col);g.fillRect(fx,fy-12+k*6/fl.length,9,6/fl.length+0.3);}g.lineWidth=0.8;g.strokeRect(fx,fy-12,9,6);};
        if(!NM||!NM.put(g,'f|'+fl.join()+'|'+C.col+P.ink,fx,fy,-3,-15,15,21,dpr,mv,q=>{q.lineCap='round';flag(q,0,0);}))flag(g,fx,fy);}
}}
  /* the great features, in spaced italic */
  for(const f of spFeatures(B)){const x=spFX(f.X)*s+ox,y=spFY(f.Y)*s+oy,px=f.sz*u;if(px<(f.k==='mare'||f.k==='reg'||f.k==='basin'?24:f.k==='pole'?60:f.k==='rima'?200:f.k==='mons'?30:60)||px>w*4)continue;
    const fs=Math.round(clamp(9+px/40,10,f.k==='mare'||f.k==='reg'?17:14));lab(f.k==='mare'||f.k==='reg'?f.nm.toUpperCase().split('').join(' '):f.nm,x,y,'italic 500 '+fs+'px '+MAP_FONT,f.k==='mare'||f.k==='reg'?0.78:0.85);}
  /* crater names when they are big on screen */
  if(lod>=1){const X0=(-ox/s)/HEX_W,X1=((w-ox)/s)/HEX_W,Y0=(-oy/s)/HEX_W,Y1=((h-oy)/s)/HEX_W;let n=0;
    for(const c of spCratersIn(B,X0,Y0,X1,Y1).filter(c=>c.nm&&c.r*u>=26).sort((a,b)=>b.r-a.r)){if(n>40)break;const x=spFX(c.X)*s+ox,y=spFY(c.Y)*s+oy;if(lab(c.nm,x,y+c.r*u*0.15,'italic 500 '+Math.round(clamp(9+c.r*u/30,10,14))+'px '+MAP_FONT,0.8))n++;}}
}
/* the minimap: the whole body, its owners, and where you are looking */
function spMini(cv,B,W,v,s){
  const m=cv.parentElement&&cv.parentElement.querySelector('canvas.sp-mini');if(!m)return;m.style.visibility=v.z<1.4?'hidden':'visible';if(v.z<1.4)return;const mw=m.clientWidth,mh=m.clientHeight;if(!mw||!mh)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);if(m.width!==Math.round(mw*dpr)){m.width=Math.round(mw*dpr);m.height=Math.round(mh*dpr);}
  const g=m.getContext('2d'),P=spPal(),k=Math.min(mw/B.W,mh/B.H),ox=(mw-B.W*k)/2,oy=(mh-B.H*k)/2;
  /* the body and its owners, cached at the minimap's size until either changes */
  const O=spOv(B),ow=spOw(B,W),all=O.n>=B.CX*B.CY,key=O.key+'|'+W.ver+'|'+ow.tv[0]+'|'+m.width,now=performance.now();
  /* while the ground comes in, some three times a second */
  if(!B.mc||B.mc.key!==key||B.mc.n!==O.n&&(all||now-B.mc.at>300)){const c=B.mc&&B.mc.cv||document.createElement('canvas');c.width=m.width;c.height=m.height;const q=c.getContext('2d');q.setTransform(dpr,0,0,dpr,0,0);q.fillStyle=P.space;q.fillRect(0,0,mw,mh);q.imageSmoothingEnabled=true;q.drawImage(O.cv,ox,oy,B.W*k,B.H*k);q.drawImage(ow.cv,ox,oy,B.W*k,B.H*k);B.mc={cv:c,key,n:O.n,at:now};}
  g.setTransform(1,0,0,1,0,0);g.drawImage(B.mc.cv,0,0);g.setTransform(dpr,0,0,dpr,0,0);
  const me=W.byId[myId()];if(me&&me.ok){g.beginPath();g.arc(ox+spX(B,me.c)*k,oy+spY(B,me.c)*k,3.2,0,Math.PI*2);g.fillStyle=P.stamp;g.fill();g.strokeStyle='#fff';g.lineWidth=1;g.stroke();}
  const hw=cv.clientWidth/2/s,hh=cv.clientHeight/2/s;g.strokeStyle='#fff';g.lineWidth=1.4;g.strokeRect(ox+(v.cx-hw)*k,oy+(v.cy-hh)*k,2*hw*k,2*hh*k);
  m._k={k,ox,oy};
}

/* ── Mars weather: dust storms that drift round the planet, deterministic from the clock ── */
const SP_STORM_LIFE=20*3600e3;
function spStorms(B,now){
  const out=[];for(let i=0;i<6;i++){const ph=now/SP_STORM_LIFE+spH(i,1,B.seed+300),gen=Math.floor(ph),f=ph-gen;
    const X0=spH(i,gen,B.seed+301)*B.W,Y0=(0.12+0.76*spH(i,gen,B.seed+302))*B.H,R=(0.04+0.06*spH(i,gen,B.seed+303))*B.W,dir=spH(i,gen,B.seed+304)<0.5?-1:1;
    const x=((X0+dir*f*B.W*0.22)%B.W+B.W)%B.W,y=Y0+Math.sin(f*6.283+i)*B.H*0.03,a=Math.sin(Math.PI*f);if(a<0.08)continue;out.push({x,y,R:R*(0.6+0.4*a),a,i,spin:dir});}
  return out;
}
function spStormAt(B,c,now){const x=spX(B,c),y=spY(B,c);return spStorms(B,now).some(q=>{const dx=Math.abs(q.x-x);return Math.hypot(Math.min(dx,B.W-dx),q.y-y)<q.R*0.75;});}
const SP_FX={on:false,cvs:new Set(),frames:0,cost:0};
function spFxKick(cv){const fx=cv.parentElement&&cv.parentElement.querySelector('canvas.sp-fx');if(!fx)return;SP_FX.cvs.add(fx);spFxDraw(fx,cv);if(SP_FX.on||mfxRM())return;SP_FX.on=true;setTimeout(spFxLoop,100);}
function spFxLoop(){
  let any=false;for(const fx of [...SP_FX.cvs]){if(!fx.isConnected){SP_FX.cvs.delete(fx);continue;}const cv=fx.parentElement.querySelector('canvas.sp-cv');if(!cv)continue;const r=cv.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;any=true;if(!document.hidden)spFxDraw(fx,cv);}
  if(any&&!mfxRM())setTimeout(spFxLoop,83);else SP_FX.on=false;
}
function spFxDraw(fx,cv){
  const t0=performance.now(),w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1),B=SPB.mars,v=cv._sp;if(!v)return;
  if(fx.width!==Math.round(w*dpr)||fx.height!==Math.round(h*dpr)){fx.width=Math.round(w*dpr);fx.height=Math.round(h*dpr);}
  const g=fx.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);const now=Date.now(),t=mfxRM()?0:now/1000,dk=spPal().dk;
  for(const q of spStorms(B,now)){for(const k of [-1,0,1]){const x=(q.x+k*B.W)*v.s+v.ox,y=q.y*v.s+v.oy,R=q.R*v.s;if(x+R<0||x-R>w||y+R<0||y-R>h)continue;
    const gr=g.createRadialGradient(x,y,R*0.1,x,y,R);gr.addColorStop(0,dk?'rgba(170,112,78,.42)':'rgba(214,160,118,.55)');gr.addColorStop(0.6,dk?'rgba(150,98,68,.22)':'rgba(205,150,108,.3)');gr.addColorStop(1,'rgba(200,140,100,0)');
    g.globalAlpha=q.a;g.fillStyle=gr;g.beginPath();g.arc(x,y,R,0,Math.PI*2);g.fill();
    if(R>26){g.strokeStyle=dk?'rgba(220,170,130,.28)':'rgba(150,90,60,.22)';g.lineWidth=Math.max(1,R/40);for(let a=0;a<5;a++){const a0=t*0.12*q.spin+a*1.2566+q.i;g.beginPath();g.arc(x,y,R*(0.3+0.12*a),a0,a0+1.6);g.stroke();}}
    g.globalAlpha=1;}}
  SP_FX.frames++;SP_FX.cost+=performance.now()-t0;
}

/* ───────── access, landing, claims and buildings ───────── */
const SP_E0=3,SP_POP_PREP=0.02,SP_LANDC={moon:{iron:750,oil:600,goods:750},mars:{iron:250,oil:250,goods:250}};
/* a landing's extra start (Mission Control's prepared crew on the Moon): {p, e} or null */
let spLandBonus=(n,B,now)=>null;
function spLunarDone(n,now){now=now||Date.now();for(const c of (n&&n.cities)||[])for(const b of c.b||[])if(b.k==='lunar'&&b.d<=now)return b.d;return 0;}
function spAccess(n,id,now){
  if(!n||n.npc)return false;if(n.sp&&n.sp[id])return true;
  if(id==='moon')return !!spLunarDone(n,now);
  const C=spColony(SPB.moon,n.sp&&n.sp.moon);return !!C&&(C.blds.some(b=>b.k==='sp'&&(b.d<=(now||Date.now())||spUnpk(b)))||C.cr.some(x=>x.k==='sp'));
}
const spMyCol=B=>{const n=S.nation;return n&&n.sp&&n.sp[B.id]?spColony(B,n.sp[B.id],n.sp.tf):null;};
function spLandProblem(B,c){
  const n=S.nation;if(!n)return 'Found a nation first.';
  if(n.sp&&n.sp[B.id])return `You already have a colony on ${B.nm}.`;
  if(!spAccess(n,B.id))return B.id==='moon'?'Complete the Lunar Colony wonder in one of your cities first.':'Build a Starport in your lunar colony first.';
  if(!(c>=0&&c<B.N))return 'Choose a landing site on the map.';
  const op=B.id==='moon'&&n.sp&&n.sp.op,now=Date.now();if(op&&op.mv&&op.mv.a>now)return `Your outpost is on the move. Your colony can open there when it arrives, in ${fmtDur(op.mv.a-now)}.`;
  if(op&&c!==op.c)return `Your colony opens at your outpost, ${spWhere(B,op.c)}. Select it on the map.`;
  const t=spT(B,c),W=spWorld(B),o=W.own[c],me=W.byId[myId()],mi=me&&me.ok?me.i:-2;
  if(spNoLand(B,t))return B.id==='moon'?(t===3?'A crater rim is no place to land. Try the floor, or the plains beyond.':'The mountains are too steep for a lander.'):(t===3?'A canyon wall is a cliff. Land on the floor or the rim of the plateau.':t===8?'A crater rim is no place to land.':'The slopes of a volcano are no place to land. You may claim them later.');
  /* a colony that opens at its outpost keeps the outpost's time, so it holds the tile exactly as the outpost does in the
     replay. The four-tile gap is for landings only: a neighbour may claim land right up to an outpost, and that land
     must not keep the colony from opening (Guatapanal, 11 Dec 2026: every try said too close to Zatra's colony). An
     outpost that lost its tile is packed up at the next save, so it never gets here holding nothing. */
  const atOp=!!op&&!!me&&me.op&&me.ok&&o===mi;
  if(!atOp){
    if(o>=0&&o!==mi)return `That tile belongs to the ${W.cols[o].op?'outpost':'colony'} of ${W.cols[o].name}.`;
    for(const x of spRing(B,c,SP_GAP)){const i=W.own[x];if(i>=0&&i!==mi)return `That is too close to the ${W.cols[i].op?'outpost':'colony'} of ${W.cols[i].name}. Land more than ${SP_GAP} tiles from any other colony.`;}
  }
  const miss=lacking(SP_LANDC[B.id],stockNow(n));if(miss.length)return 'Your stockpile is short of '+list(miss)+'.';
  return '';
}
function spLand(B,c){
  const p=spLandProblem(B,c);if(p){S.spMsg=p;spRefreshPanel();return false;}
  const n=clone(S.nation),now=Date.now(),st=stockNow(S.nation,now);for(const r of RES)st[r]-=SP_LANDC[B.id][r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  let bo=null;try{bo=spLandBonus(S.nation,B,now);}catch(e){}const p0=bo&&bo.p>SP_POP0?bo.p:SP_POP0,e0=SP_E0+(bo&&bo.e>0?bo.e:0);
  n.sp=n.sp||{};const op=B.id==='moon'&&n.sp.op&&n.sp.op.c===c?n.sp.op:null,lp=Math.round(popNow(S.nation,now)*1000)/1000;
  /* at an outpost the colony keeps the outpost's time (its claim to the tile) and its building, and notes when the crew landed */
  n.sp[B.id]=op?Object.assign({t:op.t,c,k:'',b:op.b||'',p:p0,pa:now,e:e0,ld:now,lp,ml:SP_MILES.map(()=>0),nm:(n.capital||n.name)+' Base'},op.mv?{mv:op.mv}:{}):{t:now,c,k:'',b:'',p:p0,pa:now,e:e0,lp,ml:SP_MILES.map(()=>0),nm:(n.capital||n.name)+(B.id==='moon'?' Base':' Township')};
  if(B.id==='moon')delete n.sp.op;
  S.spMsg='';commit(n);render();toast(`${fmt0(Math.round(p0*1e6))} settlers of ${n.name} have landed on ${B.nm}, ${spWhere(B,c)}${op?', at your outpost':''}.${bo?' Mission Control’s prepared crew brought more settlers and '+bo.e+' more expansion points.':''} Spend expansion points to claim the tiles around them.`);return true;
}
/* where a tile is: the nearest great feature */
function spWhere(B,c){const X=(spX(B,c)-HEX_W/2)/HEX_W,Y=(spY(B,c)-HEX_R)/HEX_W;let best=null,bd=1e9;for(const f of spFeatures(B)){if(f.k==='rima')continue;const d=Math.hypot(f.X-X,f.Y-Y)/Math.max(8,f.sz);if(d<bd){bd=d;best=f;}}
  if(!best)return 'in the wilderness';return bd<1?(/^(Mare|Oceanus|Sinus|Lacus|Palus|Planitia|Vastitas|Profundum|Terra|Planum|Tharsis|Syrtis)/.test(best.nm)?'in ':'on ')+best.nm:'near '+best.nm;}
/* append claims to a record's body data as one group */
function spAppendK(B,o,cells,now){
  const K=spDecK(B,o.c,o.k),lastC=K.cells.length?K.cells[K.cells.length-1]:o.c,lastM=K.mins.length?K.mins[K.mins.length-1]:0,m=Math.max(lastM,Math.floor((regNow(now)-regNow(o.t))/SP_MIN));
  const g=spEncK(B,lastC,[{m:m-lastM,cells}]);return {k:o.k?o.k+'.'+g:g};
}
function spClaim(B,cells){
  const n0=S.nation,col=spMyCol(B),W=spWorld(B),C=W.byId[myId()];if(!col||!C||!C.ok){S.spMsg='Land a colony first.';spRefreshPanel();return 0;}
  if(spMoving(col)){S.spMsg='Your colony is on the move. Claim land when it arrives.';spRefreshPanel();return 0;}
  let pts=spPoints(col,0,spNbBonus(B,C));const held=new Set(C.held),take=[];
  for(const c of cells){if(pts<=0||C.held.length+take.length>=SP_TILES)break;if(W.own[c]>=0||held.has(c))continue;let adj=false;for(let d=0;d<6;d++){const nb=spNb(B,c,d);if(nb>=0&&held.has(nb)){adj=true;break;}}if(!adj)continue;take.push(c);held.add(c);pts--;}
  if(!take.length){S.spMsg=pts<=0?'You have no expansion points to spend yet.':'Claim free tiles next to your colony.';spRefreshPanel();return 0;}
  const n=clone(n0),now=Date.now(),o=n.sp[B.id];Object.assign(o,spAppendK(B,o,take,now));S.spMsg='';commit(n);return take.length;
}
function spAutoClaim(B){
  const col=spMyCol(B),W=spWorld(B),C=W.byId[myId()];if(!col||!C||!C.ok||spMoving(col))return 0;let pts=spPoints(col,0,spNbBonus(B,C));if(pts<=0){S.spMsg='You have no expansion points to spend yet.';spRefreshPanel();return 0;}
  const held=new Set(C.held),take=[];
  while(pts>0&&held.size<SP_TILES){let best=-1,bv=-1;for(const c of held)for(let d=0;d<6;d++){const nb=spNb(B,c,d);if(nb<0||held.has(nb)||W.own[nb]>=0)continue;let v=SP_CAP[B.id][spT(B,nb)]||0.1,k=0;for(let e=0;e<6;e++){const m=spNb(B,nb,e);if(m>=0&&held.has(m))k++;}v+=0.08*k+(B.id==='moon'&&spT(B,nb)===6?0.2:0);if(v>bv||(v===bv&&nb<best)){bv=v;best=nb;}}
    if(best<0)break;take.push(best);held.add(best);pts--;}
  if(!take.length)return 0;const n=clone(S.nation),o=n.sp[B.id];Object.assign(o,spAppendK(B,o,take,Date.now()));S.spMsg='';commit(n);
  toast(`Claimed ${take.length===1?'one tile':take.length+' tiles'} on ${B.nm}.`);return take.length;
}
/* building on a tile */
function spShip(B,col){const half=col&&col.blds.some(b=>b.k===(B.id==='moon'?'md':'os')&&b.d<=Date.now());const s=SP_SHIP[B.id];return {oil:Math.round(s.oil*(half?0.5:1)),h:s.h*(half?0.5:1),half};}
/* a finished Regolith Printer: a quarter less iron and a quarter less building time (not the shipping) */
const spPrinter=(B,col,now)=>{now=now||Date.now();return B.id==='moon'&&!!col&&col.blds.some(b=>b.k==='rp'&&b.d<=now);};
/* the price of a building, or of raising it to level L (SP_UPF times the building's own price), shipping included */
function spCost(B,key,col,L){const D=SP_BLDS[B.id][key],sh=spShip(B,col),f=L>1?SP_UPF[L]||1:1,pr=spPrinter(B,col),o={};
  for(const r in D.cost)o[r]=Math.round(D.cost[r]*f*(r==='iron'&&pr?0.75:1));o.oil=(o.oil||0)+sh.oil;return bMaterialCost(o);}
function spHours(B,key,col){return Math.round(SP_BLDS[B.id][key].h*(spPrinter(B,col)?0.75:1)*10)/10+spShip(B,col).h;}
function spBuildProblem(B,c,key,col,now){
  const D=SP_BLDS[B.id][key],W=spWorld(B),C=W.byId[myId()];now=now||Date.now();if(!D||D.nw)return 'Unknown building.';
  if(!col||!C||!C.ok)return 'Land a colony first.';
  if(spMoving(col,now))return 'Your colony is on the move. Build when it arrives.';
  if(W.own[c]!==C.i)return 'Build on a tile your colony holds.';
  if(col.blds.some(b=>b.c===c))return 'This tile already has a building.';
  if(col.blds.length+col.cr.length>=SP_BLD)return `A colony may have at most ${SP_BLD} buildings, crates included.`;
  const t=spT(B,c);if(D.on&&!D.on.includes(t))return 'Needs '+list(D.on.map(x=>(B.id==='moon'?SP_MOON_T:SP_MARS_T)[x].toLowerCase()))+'.';if(D.no&&D.no.includes(t))return 'Not on '+(B.id==='moon'?SP_MOON_T:SP_MARS_T)[t].toLowerCase()+'.';
  const same=col.blds.filter(b=>b.k===key).length+col.cr.filter(x=>x.k===key).length;if(D.one&&same)return 'One per colony.';if(D.max&&same>=D.max)return `At most ${D.max} per colony.`;
  if(D.req&&spPop(col,now)<D.req)return `Needs ${D.req} million people in the colony.`;
  if(D.need)for(const k in D.need){const run=col.blds.filter(b=>b.k===k&&b.d<=now).length;if(run<D.need[k])return `Needs ${D.need[k]} ${SP_BLDS[B.id][k].n}s running (you have ${run}).`;}
  if(spJobs(col,now).length>=SP_QUEUE)return `${SP_QUEUE} jobs are ordered already. Wait for one to finish.`;
  const miss=lacking(spCost(B,key,col),stockNow(S.nation,now));if(miss.length)return 'You need '+list(miss)+' more at home.';
  return '';
}
function spBuild(B,c,key){
  const col=spMyCol(B),p=spBuildProblem(B,c,key,col);if(p){S.spMsg=p;spRefreshPanel();return false;}
  const n=clone(S.nation),now=Date.now(),st=stockNow(S.nation,now),cost=spCost(B,key,col);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const o=n.sp[B.id],list0=spDecB(B,o.t,o.b).map(b=>({k:b.k,c:b.c,sm:b.sm,dm:b.dm})),st0=spSlotAt(col,now),sm=spMinAt(o,st0);list0.push({k:key,c,sm,dm:Math.max(1,Math.ceil(spHours(B,key,col)*60))});o.b=spEncB(list0);
  const wait=st0>now+SP_MIN;S.spMsg='';commit(n);toast(wait?`${SP_BLDS[B.id][key].n} ordered on ${B.nm}. It starts in ${fmtDur(st0-now)}, when a building crew is free, and takes ${fmtDur(regMs(spHours(B,key,col)*3600e3))}.`:`${SP_BLDS[B.id][key].n} ordered on ${B.nm}. Ready in ${fmtDur(regMs(spHours(B,key,col)*3600e3))}.`);return true;
}
/* building work in hand: new buildings and upgrades not finished by now (unpacking is not building work) →
   [{u (an upgrade), c, k, s, d, sm, dm}] by start */
function spJobs(col,now){
  const out=[];if(!col)return out;
  for(const b of col.blds){if(b.d>now&&!spUnpk(b))out.push({u:0,c:b.c,k:b.k,s:b.s,d:b.d,sm:b.sm,dm:b.dm});
    if(b.u)for(const x of b.u)if(x.d>now&&x.dm>SP_UNPACK)out.push({u:1,c:b.c,k:b.k,s:x.s,d:x.d,sm:x.sm,dm:x.dm});}
  return out.sort((a,b)=>a.s-b.s||a.d-b.d);
}
/* when the next job can start: SP_SLOTS crews, each taking the next job as it finishes one */
function spSlotAt(col,now,jobs){const sl=new Array(SP_SLOTS).fill(now);for(const j of jobs||spJobs(col,now)){let i=0;for(let q=1;q<sl.length;q++)if(sl[q]<sl[i])i=q;sl[i]=Math.max(sl[i],j.d);}return Math.min(...sl);}
/* a time as minutes after the colony's landing (as b and u count them): now rounds down, a later start up */
const spMinAt=(o,T,now=Date.now())=>{const v=(regNow(T)-regNow(o.t))/SP_MIN;return Math.max(0,T<=now+1000?Math.floor(v):Math.ceil(v-1e-9));};
function spRename(B,nm){const n=clone(S.nation);if(!n.sp||!n.sp[B.id])return;const v=String(nm||'').replace(/\s+/g,' ').trim().slice(0,32);if(v)n.sp[B.id].nm=v;else delete n.sp[B.id].nm;commit(n);}

/* ───────── every save: lost races, the population snapshot, milestones and one-off effects ───────── */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||!n.sp)return out;
  for(const id of ['moon','mars']){const B=SPB[id],o=n.sp[id];if(!o)continue;
    let W=null;try{W=spWorld(B);}catch(e){}const C=W&&W.byId[myId()];
    /* a colony that set down on another tile than the one chosen (spDetour): the record follows it. Claims are tiles, not
       steps from the landing, so any made since are kept, written again from the new tile. Not in the save that sends the
       colony off to a site of its choice (o.c is that site then) */
    if(C&&C.ok&&C.dv!==undefined&&C.o&&C.o.t===o.t&&C.o.c===o.c&&(o.mv||spSettled(o))){if(o.c!==C.dv){out.push(spSettled(o)?`An older colony holds the tile yours landed on, on ${B.nm}. Your colony goes on from ${spWhere(B,C.dv).replace(/^(in|on|near) /,'its land $1 ')}.`:`Another colony took the ground your convoy was heading for on ${B.nm}. It set down ${spWhere(B,C.dv)} instead, the nearest free tile.`);
      const K=spDecK(B,o.c,o.k);let k='';if(K&&K.cells.length){const groups=[];let cur=null,pm=0;for(let j=0;j<K.cells.length;j++){if(K.cells[j]===C.dv)continue;if(!cur||cur.m!==K.mins[j]){cur={m:K.mins[j],cells:[]};groups.push(cur);}cur.cells.push(K.cells[j]);}
        let prev=C.dv;const parts=[];for(const g of groups){parts.push(spEncK(B,prev,[{m:g.m-pm,cells:g.cells}]));pm=g.m;prev=g.cells[g.cells.length-1];}k=parts.join('.');}
      o.c=C.dv;o.k=k;}}
    else if(C&&C.done&&!C.ok&&C.o&&C.o.t===o.t&&(o.mv||spSettled(o))){/* nowhere free within 40 tiles: it waits where it is, no harm done */}
    /* a fresh lander with nothing on it yet: the only colony a save may take away (spSettled, functions/space-keep.js) */
    else if(C&&C.done&&!C.ok&&C.o&&C.o.t===o.t){const by=C.why>=0&&W.cols[C.why]?W.cols[C.why].name:'another colony';delete n.sp[id];const st=n.stock||{};for(const r of RES)st[r]=stockLimit(n,r,(st[r]||0)+(SP_LANDC[id][r]||0),st[r]);n.stock=st;
      out.push(`${by} landed beside your chosen site on ${B.nm} moments before you did. Your lander has been recovered and its cargo returned: choose another site.`);continue;}
    if(C&&C.lost.length&&C.dv===undefined&&C.o&&C.o.t===o.t&&C.o.c===o.c){const K=spDecK(B,o.c,o.k),lost=new Set(C.lost),groups=[];let cur=null;
      for(let j=0;j<K.cells.length;j++){if(lost.has(K.cells[j]))continue;if(!cur||cur.m!==K.mins[j]){cur={m:K.mins[j],cells:[]};groups.push(cur);}cur.cells.push(K.cells[j]);}
      let pm=0;for(const g of groups){const m=g.m;g.m=m-pm;pm=m;}
      /* re-encode against the landing tile and the kept tiles */
      let prev=o.c;const parts=[];for(const g of groups){parts.push(spEncK(B,prev,[{m:g.m,cells:g.cells}]));prev=g.cells[g.cells.length-1];}
      o.k=parts.join('.');out.push(`Another colony claimed ${C.lost.length===1?'a tile':C.lost.length+' tiles'} on ${B.nm} a moment before you. The ${C.lost.length===1?'point is':'points are'} returned.`);}
    const col=spColony(B,o,n.sp.tf);if(!col)continue;let eb=0;try{eb=C&&C.ok&&C.o&&C.o.t===o.t?spNbBonus(B,C):0;}catch(e){}const r=spRun(col,now,eb);
    o.ml=SP_MILES.map((x,i)=>(o.ml&&o.ml[i])||(r.P>=x?spCross(col,x,col.pa,now)||now:0));
    /* people to a millionth of a person: other regions carry the colony forward from an older save (their copy of
       the space record is not rewritten for this), and rounding to whole people at every save would drift apart */
    o.p=Math.round(r.P*1e12)/1e12;o.e=Math.round(r.E*1000)/1000;o.pa=now;
    /* one-off effects at home, once per nation */
    for(const b of col.blds){const D=SP_BLDS[id][b.k];if(!D.once||b.d>now)continue;const key='sp:'+id+':'+b.k;n.bonce=n.bonce||[];if(n.bonce.includes(key))continue;applyEffects(n,D.once);n.bonce=n.bonce.concat(key).slice(-200);
      let fig='Science and Culture';try{fig=list(Object.keys(D.once).map(k=>COL_STAT_NM[k]||k));}catch(e){}out.push(`The ${D.n} on ${B.nm} is open: ${fig} rise${Object.keys(D.once).length===1?'s':''} at home.`);}
  }
  if(n.sp.mars||n.sp.tf){try{const L=spTf(now);if(SP.tfTest==null)n.sp.tf=Math.round(L*1e4)/1e4;}catch(e){}}
  /* an outpost that lost the race for its tile (another beacon or colony was there first) is packed up */
  if(n.sp.op){const op=n.sp.op;if(n.sp.moon)delete n.sp.op;else{let W=null;try{W=spWorld(SPB.moon);}catch(e){}const C=W&&W.byId[myId()];
    if(C&&C.op&&C.ok&&C.dv!==undefined&&C.o&&C.o.t===op.t&&op.mv){if(op.c!==C.dv){op.c=C.dv;if(op.b){const bl=spDecB(SPB.moon,op.t,op.b)||[];op.b=bl.length?spEncB([{k:bl[0].k,c:C.dv,sm:bl[0].sm,dm:bl[0].dm}]):'';}out.push(`Another nation took the ground your outpost was heading for. It set down ${spWhere(SPB.moon,C.dv)} instead.`);}}
    else if(C&&C.op&&C.done&&!C.ok&&C.o&&C.o.t===op.t&&op.mv){}
    else if(C&&C.op&&C.done&&!C.ok&&C.o&&C.o.t===op.t){const by=C.why>=0&&W.cols[C.why]?W.cols[C.why].name:'another nation',st=n.stock||{};
      for(const b of spDecB(SPB.moon,op.t,op.b||'')||[]){const cost=spCost(SPB.moon,b.k,null);for(const r of RES)st[r]=stockLimit(n,r,(st[r]||0)+(cost[r]||0),st[r]);}
      n.stock=st;delete n.sp.op;out.push(`${by} set down beside your beacon on the Moon moments before you did. Your outpost has been packed up${op.b?' and its building’s cost returned':''}: choose another site.`);}}}
  if(!n.sp.moon&&!n.sp.mars&&!n.sp.tf&&!n.sp.op)delete n.sp;
  return out;
});

/* the server keeps a settled colony that a save left out (functions/space-keep.js: a tab on an older build had dropped it,
   or the copy it left in this browser), and answers with it: taken up again here. → the bodies it came back on */
function spTakeBack(v){
  const n0=S.nation,k=n0&&!n0.npc?spNorm(v):null,back=[];if(!k)return back;const n=clone(n0),sp=n.sp=n.sp||{};let some=false;
  for(const id of ['moon','mars']){const a=k[id],o=sp[id];if(!a)continue;
    if(!o||o.t!==a.t){sp[id]=a;if(id==='moon')delete sp.op;back.push(SPB[id].nm);some=true;}
    else for(const f of ['mv','cr','u'])if(a[f]&&!o[f]){o[f]=a[f];some=true;}}
  if(some){S.nation=n;saveLocal(n);render();if(back.length)toast(`Your colony on ${list(back)} is back. A page still on an older version of Edictum had left it out of your nation.`);}
  return back;
}

/* ───────── what the colonies send home ───────── */
function spIncome(n,now){
  const o={};if(!n||!n.sp)return o;now=now||Date.now();
  for(const id of ['moon','mars']){const B=SPB[id],col=spColony(B,n.sp[id],n.sp.tf);if(!col)continue;
    /* exporters count up to their limit per colony (eight smelters, extractors or mines; one Mass Driver or spaceport) */
    if(spMoving(col,now))continue;
    const P=spPop(col,now),f=spIncF(P),seen={};for(const b of col.blds){const D=SP_BLDS[id][b.k];if(!D.inc||b.d>now)continue;seen[b.k]=(seen[b.k]||0)+1;if(seen[b.k]>(D.one?1:D.max||Infinity))continue;const m=b.u?spLvM(spLvAt(b,now)):1;for(const r in D.inc)o[r]=(o[r]||0)+D.inc[r]*f*m;}
    o.goods=(o.goods||0)+Math.min(8,Math.floor(P/25));}
  /* an outpost's one building, at the smallest share */
  if(n.sp.op&&!n.sp.moon){const col=spColony(SPB.moon,spOpCol(n.sp.op));if(col)for(const b of col.blds.slice(0,1)){const D=SP_BLDS.moon[b.k];if(!D||!D.inc||b.d>now||!SP_OP_K.includes(b.k))continue;for(const r in D.inc)o[r]=(o[r]||0)+D.inc[r]*SP_INC_MIN;}}
  for(const r in o)o[r]=Math.round(o[r]*100)/100;
  return o;
}
/* what the colonies send home is added to the stock rates last, in the Moon-in-midgame section, after the economy's floor */

/* ───────── the Lunar Colony wonder: a stand-in until agent F's module defines it ───────── */
function spStandIn(){
  if(BUILDINGS.lunar)return;
  BUILDINGS.lunar={n:'Lunar Colony',c:'won',w:1,d:'Opens the Moon to your settlers. Science +6 and Weirdness +4 when completed.',cost:{food:400,iron:400,oil:400,goods:400},h:96,once:{sci:6,weird:4},need:'sci',icon:'rocket'};
  if(!MILESTONES.some(m=>(m.b||[]).includes('lunar'))){const m=MILESTONES[MILESTONES.length-1];m.b=(m.b||[]).concat('lunar');}
}
start=(f=>function(){try{spStandIn();}catch(e){}return f.apply(this,arguments);})(start);

/* ───────── the Space page ───────── */
EXT_PAGES.push('space');
VIEWS_EXT.space=now=>spView(now);
const spBodyNow=()=>SPB[S.spBody==='mars'?'mars':'moon'];
const spPeople=v=>v<1?fmt0(v*1e6)+' people':fmtPop(v)+' people';
function spLunarAt(){const m=MILESTONES.find(m=>(m.b||[]).includes('lunar'));return m||null;}
/*@lazy-page pages*/
function spView(now){
  const n=S.nation,acc=spAccess(n,'moon',now),B=spBodyNow();
  const head=`<header class="vh"><p class="eyebrow">Ministry of Space Affairs</p><h1>Space</h1><p>One Moon and one Mars for the whole known world: nations from every region land on the same maps and race for the same ground. There is no war in space. The Outer Space Treaty forbids it, and the insurers would never allow it.</p></header>`;
  if(!acc)return head+spTeaser(n,now);
  const mars=spAccess(n,'mars',now);
  const tabs=`<div class="stabs sp-tabs" role="tablist" aria-label="Bodies">${[['moon','The Moon'],['mars','Mars']].map(([k,l])=>`<button role="tab" class="stab${B.id===k?' on':''}" aria-selected="${B.id===k}" data-act="sp-tab" data-b="${k}">${l}${k==='mars'&&!mars?' <span class="chip">Locked</span>':''}</button>`).join('')}</div>`;
  if(B.id==='mars'&&!mars)return head+tabs+spMarsLocked(n,now);
  return head+tabs+`<div class="map-layout sp-layout">
    <div class="ml-map">${spBox(B,'')}${spFind(B)}</div>
    <aside class="map-panel sp-panel" id="sp-panel" aria-live="polite">${spPanel(B,now)}</aside>
    <div class="ml-legend">${spLegend(B,now)}</div></div>
    ${spColonyList(B,now)}${spNews(B,now)}`;
}
function spBox(B,mode){
  const coarse=window.matchMedia&&matchMedia('(pointer: coarse)').matches,id=B.id+(mode||''),full=mode!=='teaser'&&mapFsOn('space',id),fsn=full?'Leave full screen':'Full screen';
  return `<div class="map-wrap sp-wrap${mode?' sp-'+mode:''}${full?' is-full':''}"${full?` role="dialog" aria-modal="true" aria-label="Map of ${esc(B.nm)}, full screen"`:''}><canvas class="sp-cv" data-body="${B.id}"${mode?` data-mode="${mode}"`:''} data-hover="-1" role="img" aria-label="Map of ${esc(B.nm)}"></canvas>${B.id==='mars'&&!mode?'<canvas class="sp-fx" aria-hidden="true"></canvas>':''}
    ${mode==='teaser'?'':`<canvas class="sp-mini" aria-label="The whole of ${esc(B.nm)}: select to move the view"></canvas><div class="map-ctrl"><button type="button" class="mc-b" data-act="sp-zoom" data-d="1" aria-label="Zoom in">+</button><button type="button" class="mc-b" data-act="sp-zoom" data-d="-1" aria-label="Zoom out">−</button><button type="button" class="mc-b" data-act="sp-fit" aria-label="Show the whole of ${esc(B.nm)}">Fit</button>${spMyCol(B)?'<button type="button" class="mc-b" data-act="sp-me" aria-label="Go to my colony">Me</button>':''}<button type="button" class="mc-b" data-act="map-fs" data-k="space" data-id="${id}" aria-label="${fsn}" title="${fsn}">${full?'✕':'⛶'}</button></div><div class="map-tip" hidden></div><p class="map-hint">${coarse?'Drag to move · pinch to zoom':full?'Drag to move · scroll to zoom':'Drag to move · Ctrl + scroll to zoom'}</p>${full?mapFsBar('space',id):''}`}</div>`;
}
/* before the Lunar Colony: the Moon, faintly, and the road to it */
function spTeaser(n,now){
  const m=spLunarAt(),need=m?m.p:0,pop=popNow(n,now),B=SPB.moon,W=spWorld(B),cols=W.cols.filter(C=>C.ok&&!C.op),regs=new Set(cols.map(C=>C.reg)).size;
  const prog=need?clamp(pop/need,0,1):0,unl=need&&pop>=need-1e-9,LB=BUILDINGS.lunar;
  let bld=null;for(const c of n.cities||[])for(const b of c.b||[])if(b.k==='lunar')bld=b;
  const step=(ok,t,body)=>`<li class="${ok?'done':''}"><span class="sp-ck" aria-hidden="true">${ok?'✓':''}</span><span><b>${t}</b>${body?`<span class="hint">${body}</span>`:''}</span></li>`;
  const cost=LB?costText(LB.cost):'';
  return `<div class="sp-teaser">${spBox(B,'teaser')}<div class="sp-tz"><p class="eyebrow">The Moon is waiting</p><h2 class="h2">A colony of your own, a quarter of a million miles up</h2>
    <ol class="sp-steps">
      ${step(unl,`Reach ${need?fmtPopShort(need):'the top milestone'} people${m&&m.t?`, ${esc(m.t)}`:''}`,unl?'Done.':`${esc(n.name)} has ${fmtPop(pop)}: ${(prog*100).toFixed(prog<0.1?2:1)}% of the way.<span class="bar sp-bar"><i style="width:${(prog*100).toFixed(2)}%"></i></span>`)}
      ${spTzSteps(n,now,step)}
      ${step(!!bld&&bld.d<=now,'Complete the Lunar Colony wonder in one of your cities',bld?(bld.d<=now?'Done.':`Under construction: ready in ${fmtDur(bld.d-now)}.`):`${LB?LB.h+' hours, '+esc(cost)+'.':''} ${lunarOpen(n,now)?'<button class="linkish" data-act="go" data-v="cities">Open Cities</button>':''}`)}
      ${step(false,n.sp&&n.sp.op?'Open the colony at your outpost':'Land on the Moon','Your colony starts on one tile with five thousand settlers and grows over weeks and months.')}
      ${step(false,`Grow to ${SP_BLDS.moon.sp.req} million and build a Starport`,'A finished Starport opens Mars.')}
    </ol>
    <p class="hint">${cols.length?`Already up there: ${cols.length===1?'one colony':cols.length+' colonies'} from ${regs===1?'one region':regs+' regions'}.`:'No nation has landed yet. The first gets the best maria.'}</p></div></div>
    ${cols.length?spColonyList(B,now):''}`;
}
function spMarsLocked(n,now,bare){
  const col=spMyCol(SPB.moon),P=col?spPop(col,now):0,st=col&&col.blds.find(b=>b.k==='sp');
  const txt=!col?'Land on the Moon first.':st?(st.d>now?`Your Starport is under construction: ready in ${fmtDur(st.d-now)}.`:'Your Starport is ready.'):P>=100?'Your lunar colony has 100 million people: build a Starport on one of its tiles.':`A Starport needs 100 million people in your lunar colony. It has ${spPeople(P)}: ${(P).toFixed(1)}% of the way.<span class="bar sp-bar"><i style="width:${clamp(P,0,100).toFixed(1)}%"></i></span>`;
  const L=spTf(now),W=spWorld(SPB.mars),cols=W.cols.filter(C=>C.ok);
  return `<div class="sp-teaser">${spBox(SPB.mars,'teaser')}<div class="sp-tz"><p class="eyebrow">Mars is locked</p><h2 class="h2">The red planet, by way of a Starport</h2><p>${txt}</p>
    <p class="hint">${cols.length?`${cols.length===1?'One nation has':cols.length+' nations have'} landed. `:''}Terraforming: ${Math.round(L*100)}%${spTfStage(L)?', '+esc(spTfStage(L)):''}.</p></div></div>${cols.length&&!bare?spColonyList(SPB.mars,now):''}`;
}
const spTfStage=L=>{let s='';for(const [x,t] of SP_TF_ST)if(L>=x)s=t;return s;};
/* the side panel: landing, or the colony and the selected tile */
function spPanel(B,now){
  now=now||Date.now();const n=S.nation,col=spMyCol(B),W=spWorld(B),C=W.byId[myId()],sel=S.spSel&&S.spSel.b===B.id?S.spSel.c:-1,msg=S.spMsg?`<p class="err">${esc(S.spMsg)}</p>`:'';
  if(!col||!C||!C.ok){
    if(B.id==='moon'&&n.sp&&n.sp.op&&!n.sp.moon)return spOpPanel(B,now)+msg;
    const p=sel>=0?spLandProblem(B,sel):'',lc=SP_LANDC[B.id];
    return `<p class="eyebrow">Landing</p><h3 class="sp-ph">Choose a landing site</h3><p class="hint">Select any tile that is not a crater rim${B.id==='mars'?', canyon wall or volcano':' or a mountain'}, more than ${SP_GAP} tiles from every other colony. Maria${B.id==='mars'?', canyons and the polar ice':', rilles and the polar ice'} make the best neighbours.</p>
      ${sel>=0?spTileInfo(B,sel,W,null,now)+(p?`<p class="err">${esc(p)}</p>`:`<button class="btn" data-act="sp-land">Land here</button>`):''}
      <p class="hint" style="margin-top:12px">The landing costs ${esc(costText(lc))} from your stockpile, fuel included.</p>${msg}`;
  }
  const nbr=spNbrs(B,C),eb=Math.min(0.5,0.1*nbr.length),r=spRun(col,now,eb),P=r.P,st=spState(col,now),pts=Math.max(0,Math.floor(r.E+1e-9)-(col.cells.length-1)),rate=st.ep+eb+SP_EPP*Math.log2(1+P/0.01),frac=r.E-Math.floor(r.E),eta=(1-frac)/Math.max(0.01,rate)*DAY;
  const gr=spGrowth(col,now),inc=spIncome({sp:{[B.id]:col.o}},now),mine=C.held.length;
  const top=`<p class="eyebrow">Your colony on ${esc(B.nm)}</p>${S.spRen===B.id?`<form class="sp-ren" data-act="sp-ren-save"><input id="sp-ren-in" maxlength="32" value="${esc(col.nm)}" aria-label="Colony name"><button class="btn" type="submit">Save</button></form>`:`<h3 class="sp-ph">${esc(col.nm||'Unnamed colony')} <button class="linkish small" data-act="sp-ren">Rename</button></h3>`}
    <p class="hint">Landed ${fmtDate(col.o.ld||col.t)}${col.mv?`, moved ${col.mv.n===1?'once':col.mv.n+' times'}`:''}; ${esc(spWhere(B,col.c))}.</p>${spMvStatus(B,col,now)}
    <dl class="sp-stats"><div><dt>People</dt><dd data-live="sp-pop" data-b="${B.id}">${spPeople(P)}</dd></div><div><dt>Growth</dt><dd>${spMoving(col,now)?'none on the road':`${gr>=0?'+':'−'}${Math.abs(gr)<1?fmt0(Math.abs(gr)*1e6)+' people':popAmt(Math.abs(gr))} a day`}</dd></div>
      <div><dt>Room for</dt><dd>${fmtPop(st.K)}</dd></div><div><dt>Tiles</dt><dd>${mine} of ${SP_TILES}</dd></div>
      <div><dt>Expansion points</dt><dd>${pts}${mine<SP_TILES&&!spMoving(col,now)?` <span class="hint">· next in ${fmtWait(eta)}</span>`:''}</dd></div><div><dt>Points a day</dt><dd>${spMoving(col,now)?'none on the road':rate.toFixed(1)}</dd></div></dl>${nbr.length?`<p class="hint">Trading with ${esc(list(nbr.slice(0,3).map(x=>x.name)))}${nbr.length>3?` and ${nbr.length-3} more`:''} across your border: +${eb.toFixed(1)} points a day.</p>`:''}
    ${pts>0&&mine<SP_TILES&&!spMoving(col,now)?`<div class="row sp-row"><button class="btn" data-act="sp-auto">Claim ${Math.min(pts,SP_TILES-mine)===1?'the best free tile':'the best '+Math.min(pts,SP_TILES-mine)+' tiles'}</button></div><p class="hint">Or select a highlighted tile beside your colony to claim it.</p>`:''}`;
  /* the tile (what it is, claim it, its building and its level, unpack, move here), what to build on it, and the colony:
     one after the other on a computer, three tabs on a phone (spPtabs) */
  const own=sel>=0&&W.own[sel]===C.i,emp=own&&!col.blds.some(b=>b.c===sel);
  const tile=sel>=0?`<div class="sp-tile" id="sp-tile">${spTileInfo(B,sel,W,C,now)}${spTileActions(B,sel,W,C,col,pts,now)}</div>`:`<p class="hint sp-pick">Select a tile on the map: one of yours to build on it, a free one to claim it or to move your colony there.</p>`;
  const build=emp&&!spMoving(col,now)?`<div class="sp-tile" id="sp-build">${spBuildList(B,sel,col,now)}</div>`:`<p class="hint sp-pick${spMoving(col,now)?'':' sp-pt-only'}">${spMoving(col,now)?'Build when your colony arrives.':sel>=0&&own?'This tile has a building. Select an empty tile of your colony to build there.':'Select an empty tile of your colony to build there.'}</p>`;
  const pr=spQueueHTML(B,col,now,true)+spCrateHTML(B,col,W,C,now,true);
  const lv={};for(const b of col.blds)if(b.d<=now){const L=b.u?spLvAt(b,now):1,k=b.k+(L>1?L:'');lv[k]=(lv[k]||0)+1;}
  const bl=Object.keys(lv).length?`<h4 class="lbl-h">Buildings</h4><p class="sp-bl">${Object.entries(lv).map(([k,v])=>`${esc(SP_BLDS[B.id][k.slice(0,2)].n)}${k.length>2?' '+spRom(+k[2]):''}${v>1?' × '+v:''}`).join(' · ')}</p><p class="hint"><button type="button" class="linkish small" data-act="sp-sub" data-s="col">All buildings, levels and the queue</button></p>`:'';
  const ex=RES.filter(r=>inc[r]).map(r=>`${fmt1(inc[r])} ${resName(r)}`),share=Math.round(spIncF(P)*100);
  const exp=`<h4 class="lbl-h">Sent home</h4><p class="hint">${ex.length?esc(list(ex))+' a day':'Nothing yet. Smelters, extractors, mines and a Mass Driver ship goods home; every 25 million colonists add a crate of goods a day.'}${share<100?` Your buildings send ${share}% of their output while the colony is small: all of it from ${SP_INC_FULL} million people.`:''}</p>`;
  let extra='';
  if(B.id==='moon'){const sp=col.blds.find(b=>b.k==='sp');extra=`<h4 class="lbl-h">Starport</h4><p class="hint">${sp?(sp.d<=now?'Your Starport is ready: Mars is open.':`Under construction: ready in ${fmtDur(sp.d-now)}.`):P>=SP_BLDS.moon.sp.req?`Your colony has ${SP_BLDS.moon.sp.req} million people. Build a Starport on a flat tile to open Mars.`:`Needs ${SP_BLDS.moon.sp.req} million people. You have ${(P).toFixed(P<1?2:1)} million: ${clamp(P/SP_BLDS.moon.sp.req*100,0,100).toFixed(1)}%.`}</p>${!sp&&P<SP_BLDS.moon.sp.req?`<span class="bar sp-bar"><i style="width:${clamp(P/SP_BLDS.moon.sp.req*100,0,100).toFixed(1)}%"></i></span>`:''}`;}
  else{const L=spTf(now),eng=spEngines(),mineE=col.blds.filter(b=>b.k==='te'&&b.d<=now).length,nx=SP_TF_ST.find(s=>s[0]>L);
    extra=`<h4 class="lbl-h">Terraforming</h4><p class="hint">Mars is ${Math.round(L*100)}% terraformed${spTfStage(L)?': '+esc(spTfStage(L)):''}. ${(k=>k===1?'One engine is':k+' engines are')(eng.filter(d=>d<=now).length)} running${mineE?(mineE===eng.filter(d=>d<=now).length?(mineE===1?', and it is yours':', all of them yours'):`, ${mineE} of them yours`):''}.${nx?` Next: ${esc(nx[1])} at ${Math.round(nx[0]*100)}%.`:''}</p><span class="bar sp-bar tf"><i style="width:${(L*100).toFixed(1)}%"></i></span>`;}
  return spPtabs(B,sel,msg,top,tile,build,pr+bl+exp+extra);
}
function spTileInfo(B,c,W,C,now){
  const t=spT(B,c),o=W.own[c],O=o>=0?W.cols[o]:null,lm=(spLandmarks(B),B.lmAt.get(c)),notes=[];
  if(B.id==='moon'){if(t===1)notes.push('Helium-3 in the basalt');if(t===5)notes.push('a lava tube: sheltered room');if(t===6)notes.push('water ice in eternal shadow');if(t===7)notes.push('sunlight almost all year');if(spNight(B,c,now))notes.push('lunar night');}
  else{if(t===7)notes.push('water ice');if(t===2||t===3)notes.push('iron in the canyon walls');if(t===4)notes.push('volcanic slope: the Olympus Spaceport stands here');if(spStormAt(B,c,now))notes.push('a dust storm overhead');const L=spTf(now),[K,k]=spTile(B,c),stt=spTfState(K,k,L);if(stt)notes.push(['','frost','a lake','green','open water'][stt]);}
  return `<p class="sp-tn"><b>${esc(spTName(B,c))}</b> <span class="hint">${esc(spWhere(B,c))}</span></p>
    <p class="hint">${O?`${O.me?(O.op?'Your outpost':'Your colony'):(O.op?'The outpost of ':'The colony of ')+esc(O.name)+(O.reg!==REG.id?' ('+esc((REG_BY_ID[O.reg]||{}).name||'')+')':'')}`:'Unclaimed'} · room for ${fmt1(SP_CAP[B.id][t]||0.1)} million${notes.length?' · '+esc(notes.join(', ')):''}</p>${lm?`<p class="hint sp-lm">${esc(lm.txt)}.</p>`:''}`;
}
function spTileActions(B,c,W,C,col,pts,now){
  const o=W.own[c];
  if(o<0){let adj=false;for(let d=0;d<6;d++){const nb=spNb(B,c,d);if(nb>=0&&W.own[nb]===C.i)adj=true;}
    const mv=spMoving(col,now)?'':spMvBox(B,c,W,C,col,now,!adj);
    if(!adj)return '<p class="hint">Claim tiles that touch your colony.</p>'+mv;
    return (pts>0&&!spMoving(col,now)?`<button class="btn" data-act="sp-claim">Claim this tile (1 point)</button>`:spMoving(col,now)?'<p class="hint">Claim land when your colony arrives.</p>':'<p class="hint">You need an expansion point to claim this tile.</p>')+mv;}
  if(o!==C.i)return '';
  const b=col.blds.find(x=>x.c===c);
  if(b)return spBldInfo(B,b,col,now)+spDmBox(B,b,col,now);
  return spCrateFor(B,c,col,W,C,now);
}
/* what can go up on an empty tile of the colony */
function spBuildList(B,c,col,now){
  const st=stockNow(S.nation,now),sh=spShip(B,col),jobs=spJobs(col,now),busy=jobs.length>=SP_SLOTS?spSlotAt(col,now,jobs):0;
  const ok=[],no=[];
  for(const k of SP_CODES[B.id]){const D=SP_BLDS[B.id][k],p=spBuildProblem(B,c,k,col,now),cost=spCost(B,k,col),ct=RES.filter(r=>cost[r]).map(r=>`<span class="cost${st[r]+1e-6<cost[r]?' short':''}">${cost[r]} ${resName(r)}</span>`).join('');
    if(p&&!/^You need|jobs are ordered/.test(p)){no.push(`<li><b>${esc(D.n)}</b> <span class="hint">${esc(p)}</span></li>`);continue;}
    ok.push(`<li class="sp-bi"><div class="opt-h"><b>${esc(D.n)}</b><span class="opt-t">${spHours(B,k,col)} h</span></div><p class="opt-d">${esc(D.d)}</p><div class="sp-bf"><span class="opt-c">${ct}</span><button class="btn small-btn${p?' ghost':''}" data-act="sp-build" data-k="${k}"${p?' disabled':''}>${busy?'Order':'Build'}</button></div>${p?`<p class="opt-why">${esc(p)}</p>`:''}</li>`);}
  return `<h4 class="lbl-h">Build here</h4><p class="hint">Costs include ${sh.oil} oil of fuel and ${sh.h} hours in transit${sh.half?' (halved by your '+(B.id==='moon'?'Mass Driver':'Olympus Spaceport')+')':''}${spPrinter(B,col)?'; your Regolith Printer takes a quarter off the iron and the building time':''}.${busy>now?` Both building crews are busy: a new order starts in ${fmtDur(busy-now)}.`:''}</p><ul class="sp-bls">${ok.join('')}</ul>${no.length?`<details class="sp-no"><summary>Not on this tile (${no.length})</summary><ul>${no.join('')}</ul></details>`:''}`;
}
function spLegend(B,now){
  const P=spPal(),pal=SP_PAL[B.id][P.dk?'d':'l'],T=B.id==='moon'?SP_MOON_T:SP_MARS_T,show=B.id==='moon'?[1,0,2,3,5,6]:[0,1,10,2,4,7,6];
  return `<div class="map-legend sp-legend"><span class="lg"><i class="lg-you"></i>Your colony</span><span class="lg"><i class="lg-claim"></i>Claimable with expansion points</span><span class="lg"><i class="sp-flag"></i>Colony and its flag</span>
    ${B.id==='moon'?'<span class="lg"><i class="sp-night"></i>Lunar night</span>':'<span class="lg"><i class="sp-storm"></i>Dust storms</span>'}
    <details class="sp-lg-more"><summary>More</summary><div class="sp-lg-m">${show.map(t=>`<span class="lg"><i class="sp-sw" style="background:${pal[t]}"></i>${esc(T[t])}</span>`).join('')}<span class="lg"><i class="sp-lmk"></i>Old landers and flags of computer nations</span>${B.id==='moon'?'<span class="hint">The lunar night’s edge moves with the Sun.</span>':'<span class="lg"><i class="sp-sw" style="background:'+SP_TFC[P.dk?'d':'l'].lake+'"></i>Water, as terraforming rises</span>'}</div></details></div>`;
}
function spFind(B){
  return `<div class="sp-find"><label class="sp-q"><span class="lbl">Find a colony</span><input id="sp-q" type="search" placeholder="Nation name" value="${esc(S.spQ||'')}" autocomplete="off"></label><div id="sp-qr" class="sp-qr">${spFindRes(B)}</div></div>`;
}
function spFindRes(B){const q=(S.spQ||'').trim().toLowerCase();if(!q)return '';const W=spWorld(B),hit=W.cols.filter(C=>C.ok&&String(C.name).toLowerCase().includes(q)).slice(0,8);
  return hit.length?hit.map(C=>`<button class="linkish" data-act="sp-goto" data-id="${esc(C.id)}">${esc(C.name)}</button>`).join(' · '):'<span class="hint">No colony by that name.</span>';}
function spColonyList(B,now){
  const W=spWorld(B),me=W.byId[myId()],q=(S.spQ||'').trim().toLowerCase();let cols=W.cols.filter(C=>C.ok&&!C.op);const total=cols.length,regs=new Set(cols.map(C=>C.reg)).size;
  if(!total)return '';
  cols.sort((a,b)=>b.held.length-a.held.length||a.land-b.land);let rows=cols.slice(0,20);if(me&&me.ok&&!me.op&&!rows.includes(me))rows.push(me);
  return `<section class="section"><h2 class="h2">Colonies on ${esc(B.nm)}</h2><p class="hint" style="margin-bottom:12px">${total===1?'One colony':total+' colonies'} from ${regs===1?'one region':regs+' regions'}${total>rows.length?`, the ${rows.length} largest shown`:''}.</p>
    <div class="tbl-wrap"><table class="tbl sp-tbl"><thead><tr><th>Nation</th><th>Home</th><th class="c-pop">Tiles</th><th class="c-pop">People</th><th>Landed</th><th></th></tr></thead><tbody>
    ${rows.map(C=>{const P=spPop(C.colony,now),R=REG_BY_ID[C.reg];return `<tr class="${C.me?'me':''}"><td><span class="nm"><span class="sp-fl">${(C.fl&&C.fl.length?C.fl:[C.col]).map(c=>`<i style="background:${safeColor(c,'#888888')}"></i>`).join('')}</span>${C.me?`<b>${esc(C.name)}</b>`:C.reg===REG.id?nationLink(C.id,C.name,false):esc(C.name)}</span><span class="hint sp-cn">${esc(C.colony.nm||'')}</span></td><td class="c-cat">${esc(R?R.name:'')}</td><td class="c-pop">${C.held.length}</td><td class="c-pop">${P<1?fmt0(P*1e6):fmtPop(P)}</td><td class="c-cat">${fmtDate(C.land)}</td><td><button class="btn ghost small-btn" data-act="sp-goto" data-id="${esc(C.id)}">Show</button></td></tr>`;}).join('')}
    </tbody></table></div></section>`;
}
/* news from the body: landings, milestones and great works from every region */
function spEvents(B,now,since){
  const W=spWorld(B),out=[];
  for(const C of W.cols){if(!C.ok)continue;const R=REG_BY_ID[C.reg],who=esc(C.name)+(R?` <span class="hint">(${esc(R.name)})</span>`:'');
    if(C.op){if(C.land>=since)out.push({t:C.land,id:C.id,k:'op',h:`${who} set up an outpost ${esc(spWhere(B,C.c))}.`});continue;}
    if(C.land>=since)out.push({t:C.land,id:C.id,k:'land',h:`${who} landed ${esc(spWhere(B,C.c))}.`});
    (C.o.ml||[]).forEach((t,i)=>{if(t&&t>=since&&t<=now)out.push({t,id:C.id,k:'mile'+i,h:`${who} reached ${fmtPopShort(SP_MILES[i])} people on ${esc(B.nm)}.`});});
    for(const b of C.colony.blds){if(b.d<since||b.d>now)continue;if(b.k==='sp')out.push({t:b.d,id:C.id,k:'sp',h:`${who} opened a Starport on the Moon. Next stop, Mars.`});if(b.k==='os')out.push({t:b.d,id:C.id,k:'os',h:`${who} opened the Olympus Spaceport.`});if(b.k==='te')out.push({t:b.d,id:C.id,k:'te',h:`${who} switched on a Terraforming Engine.`});}}
  if(B.id==='mars')for(const [x,t,txt] of SP_TF_ST){const tt=spTfCross(x,now);if(tt&&tt>=since)out.push({t:tt,id:'',k:'tf'+x,h:esc(txt)});}
  return out.sort((a,b)=>b.t-a.t);
}
function spNews(B,now){const ev=spEvents(B,now,now-60*DAY).slice(0,12);if(!ev.length)return '';
  return `<section class="section"><h2 class="h2">${B.id==='moon'?'The Lunar Gazette':'The Martian Chronicle'}</h2><ul class="sp-news">${ev.map(e=>`<li><span class="hint num">${fmtDate(e.t)}</span><span>${e.h}</span></li>`).join('')}</ul></section>`;}
function spRefreshPanel(){const p=document.getElementById('sp-panel');if(p)p.innerHTML=spPanel(spBodyNow());}

