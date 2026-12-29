/* ───────── air routes on the World map, and the aircraft (29 December 2026; docs/air-routes.md, part 3) ─────────
   The Air routes layer among the map's layers, off until it is chosen: an arc for every route that flies in the region, in
   its airline's colours, with an aircraft on it that flies there and back. Your own, and those that end with you, are
   drawn strong and first; of the others the AIR_MAP.max longest. A route that a storm delays is dashed and has no
   aircraft. A long-haul flight leaves by a short arc of its own, as the region it goes to is on no map here. Pointing at an
   arc names it. The aircraft is drawn once here, for this layer, the Air routes page and its livery's preview. */
const AIR_MAP={max:160,planes:90};

/* ── the aircraft, seen from above, its nose to the right: the parts and which of them a livery paints in its second colour ── */
const AIR_CRAFT={body:'M10 0C9.7 -.8 8.6 -1.25 7 -1.3L-4.6 -1.25C-7 -1.1 -9 -.6 -9.9 0C-9 .6 -7 1.1 -4.6 1.25L7 1.3C8.6 1.25 9.7 .8 10 0Z',
  wings:'M3.1 -1.1L-2.7 -9.2C-3 -9.7 -3.5 -9.8 -4 -9.5L-1.7 -3.5L-2.1 -1.1ZM4.2 -2.7L1.4 -2.6V-4L4.2 -3.9C4.5 -3.6 4.5 -3 4.2 -2.7ZM3.1 1.1L-2.7 9.2C-3 9.7 -3.5 9.8 -4 9.5L-1.7 3.5L-2.1 1.1ZM4.2 2.7L1.4 2.6V4L4.2 3.9C4.5 3.6 4.5 3 4.2 2.7Z',tail:'M-6.2 -.9L-8.7 -3.6C-9 -3.9 -9.4 -4 -9.8 -3.8L-9 -.5ZM-6.2 .9L-8.7 3.6C-9 3.9 -9.4 4 -9.8 3.8L-9 .5Z',
  /* one a pattern of AIR_LIV: the tail, a stripe from nose to tail, the nose and the tail, the half nearest to you, nothing,
     the tail and a swept half of the body */
  paint:['M-6.2 -.9L-8.7 -3.6C-9 -3.9 -9.4 -4 -9.8 -3.8L-9 -.5ZM-6.2 .9L-8.7 3.6C-9 3.9 -9.4 4 -9.8 3.8L-9 .5ZM-5.6 -1.25C-7.4 -1.1 -9 -.6 -9.9 0C-9 .6 -7.4 1.1 -5.6 1.25L-4.9 0Z','M9.4 -.45L-9.4 -.35V.35L9.4 .45ZM-.9 -6.1L-1.7 -7.2L-3.1 -7.1L-2.7 -6ZM-.9 6.1L-1.7 7.2L-3.1 7.1L-2.7 6Z','M10 0C9.7 -.8 8.6 -1.25 7 -1.3L7.5 0L7 1.3C8.6 1.25 9.7 .8 10 0ZM-6.2 -.9L-8.7 -3.6C-9 -3.9 -9.4 -4 -9.8 -3.8L-9 -.5ZM-6.2 .9L-8.7 3.6C-9 3.9 -9.4 4 -9.8 3.8L-9 .5ZM-5.6 -1.25C-7.4 -1.1 -9 -.6 -9.9 0C-9 .6 -7.4 1.1 -5.6 1.25L-4.9 0Z','M10 0H-9.9C-9 .6 -7 1.1 -4.6 1.25L7 1.3C8.6 1.25 9.7 .8 10 0ZM3.1 1.1L-2.7 9.2C-3 9.7 -3.5 9.8 -4 9.5L-1.7 3.5L-2.1 1.1ZM4.2 2.7L1.4 2.6V4L4.2 3.9C4.5 3.6 4.5 3 4.2 2.7ZM-6.2 .9L-8.7 3.6C-9 3.9 -9.4 4 -9.8 3.8L-9 .5Z','','M-6.2 -.9L-8.7 -3.6C-9 -3.9 -9.4 -4 -9.8 -3.8L-9 -.5ZM-6.2 .9L-8.7 3.6C-9 3.9 -9.4 4 -9.8 3.8L-9 .5ZM.6 -1.28L-4.6 -1.25C-7 -1.1 -9 -.6 -9.9 0C-9 .6 -7 1.1 -4.6 1.25L-3 1.27Z']};
let AIR_P2=null;
/* drawn on a canvas at its origin, as wide as 20 of the canvas's units: L the airline (airlineOf) */
function airPlaneAt(g,L){
  if(!AIR_P2){const b=new Path2D();for(const k of ['wings','tail','body'])b.addPath(new Path2D(AIR_CRAFT[k]));AIR_P2={all:b,paint:AIR_CRAFT.paint.map(d=>new Path2D(d))};}
  g.lineJoin='round';g.lineWidth=2.6;g.strokeStyle='rgba(18,26,28,.72)';g.stroke(AIR_P2.all);g.fillStyle=AIR_PAINT[L.c];g.fill(AIR_P2.all);g.fillStyle=AIR_PAINT[L.b];g.fill(AIR_P2.paint[L.p]);
}
/* the same as a picture for the page, w pixels wide */
function airlineSVG(L,w,label){return `<svg class="air-craft" viewBox="-12 -11 24 22" width="${w}" height="${Math.round(w*22/24)}" ${label?`role="img" aria-label="${esc(label)}"`:'aria-hidden="true"'}><path d="${AIR_CRAFT.wings+AIR_CRAFT.tail+AIR_CRAFT.body}" fill="${AIR_PAINT[L.c]}" stroke="#121a1c" stroke-opacity=".72" stroke-width="1.1" stroke-linejoin="round" paint-order="stroke"/>${AIR_CRAFT.paint[L.p]?`<path d="${AIR_CRAFT.paint[L.p]}" fill="${AIR_PAINT[L.b]}"/>`:''}</svg>`;}

/* ── the layer ── */
const airOn=()=>mapOpt('mp-air',false)===true;
/* the routes drawn: {id, a, b?, d, k, by (whose), L (its airline), nm (a shared airline's name), mine, wait (the storm that
   delays it), P: the arc's three points in the map's units, bb}, mine first. Kept with the Airports, for the minute */
function airMapRoutes(T,now=Date.now()){
  const V=airPorts(T,now);if(V.map)return V.map;const me=myId(),out=[],A=T.list.map(()=>null);
  const add=(id,k,by,a,b,d,nm,mine)=>{
    const x0=MAP.cx[a],y0=MAP.cy[a],far=b===undefined,h=hash(id),x1=x0+(far?(h&1?1:-1)*24*HEX_W:wrapDx(MAP.cx[b]-x0)),y1=far?y0-(10+h%9)*HEX_W:MAP.cy[b],up=Math.min(26*HEX_W,Math.hypot(x1-x0,y1-y0)*0.2),mx=(x0+x1)/2,my=(y0+y1)/2-up;
    const st=airStorm({a,b},now);out.push({id,k,by,a,b,d,nm,mine,far,wait:st&&st.s,L:A[by]||(A[by]=airlineOf(T.list[by].n)),P:[x0,y0,mx,my,x1,y1],bb:[Math.min(x0,x1),Math.min(y0,y1,my),Math.max(x0,x1),Math.max(y0,y1)]});};
  T.list.forEach((x,i)=>{if(x.npc||!Array.isArray(x.n.air))return;for(const q of airList(T,i,now))if(!q.st)add(q.r.id,q.r.k,i,q.r.a,q.r.k==='far'?undefined:q.r.b,q.d,'',x.id===me||q.r.to===me);});
  for(const J of JV.docs.values()){if(J.k!=='air'||jvState(J,T,now)!=='open')continue;const L=jvNowLine(J,now),by=T.byId[L.m[0]];if(by===undefined)continue;
    L.c.slice(1).forEach((c,s)=>add(J.id+(s?':'+s:''),'air',by,L.c[0],c,hexDist(L.c[0],c),jvIsLine(J)?jvName(J,now):'',L.m.includes(me)));}
  out.sort((p,q)=>q.mine-p.mine||q.d-p.d);const own=out.filter(r=>r.mine).length;return V.map=out.slice(0,own+AIR_MAP.max);
}
/* how far from the screen's own turn of the globe an arc is to be drawn, in the map's units: every turn that shows it */
function airTurns(r,s,ox,w){const P=MAP_PW,out=[],lo=-ox/s,hi=(w-ox)/s;for(let k=Math.ceil((lo-r.bb[2])/P);r.bb[0]+k*P<=hi;k++)out.push(k*P);return out;}
function airMapDraw(M){
  if(M.first===false)return;const {g,s,cv}=M;cv._airR=null;if(!airOn())return;
  const R=airMapRoutes(M.T);cv._airR={R,s,ox:M.ox,oy:M.oy,w:M.w};const y0=-M.oy/s,y1=(M.h-M.oy)/s,wd=(r,k)=>(r.mine?k:k*0.62)/s;
  g.lineCap='round';
  for(const r of R.slice().reverse()){if(r.bb[3]<y0||r.bb[1]>y1)continue;
    for(const dx of airTurns(r,s,M.ox,M.w)){const P=r.P,p=new Path2D();p.moveTo(P[0]+dx,P[1]);p.quadraticCurveTo(P[2]+dx,P[3],P[4]+dx,P[5]);
      if(r.wait||r.far)g.setLineDash([5/s,5/s]);g.globalAlpha=r.mine?0.6:0.2;g.strokeStyle='#121a1c';g.lineWidth=wd(r,4);g.stroke(p);g.globalAlpha=r.mine?(r.wait?0.6:1):r.wait?0.35:0.55;g.strokeStyle=AIR_PAINT[r.L.c];g.lineWidth=wd(r,2.3);g.stroke(p);g.setLineDash([]);}}
  g.globalAlpha=1;
}
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:airMapDraw});
MFX_LAYERS.push({
  build(f){f.airV=null;const st=(f.kind==='main'||f.kind==='visit')&&airOn()&&f.cv._airR;if(!st)return;const y0=-f.oy/f.s,y1=(f.h-f.oy)/f.s,L=st.R.filter(r=>!r.wait&&r.bb[3]>=y0&&r.bb[1]<=y1).slice(0,AIR_MAP.planes);f.airV=L.length?L:null;},
  busy:(f,rm)=>!rm&&!!f.airV,
  /* drawn once a frame, for every turn of the globe it shows on */
  draw(f,g,t,rm,now){if(!f.airV||f.airT===now)return;f.airT=now;const {s,ox,oy,w,h}=f,z=clamp(s*HEX_W/16,0.55,1.15);
    for(const r of f.airV){const P=r.P,T2=5+r.d*0.09,u0=((rm?0.35*T2:t+hash(r.id)%997)%(T2*2))/T2,back=u0>1,u=back?2-u0:u0,v=1-u,mx=v*v*P[0]+2*v*u*P[2]+u*u*P[4],y=(v*v*P[1]+2*v*u*P[3]+u*u*P[5])*s+oy;if(y<-12||y>h+12)continue;
      const tx=2*v*(P[2]-P[0])+2*u*(P[4]-P[2]),ty=2*v*(P[3]-P[1])+2*u*(P[5]-P[3]),a=Math.atan2(ty,tx)+(back?Math.PI:0);
      for(const dx of airTurns(r,s,ox,w)){const x=(mx+dx)*s+ox;if(x<-12||x>w+12)continue;g.save();g.translate(x,y);g.rotate(a);const q=r.mine?z:z*0.8;g.scale(q,q);if(!r.mine)g.globalAlpha=0.8;airPlaneAt(g,r.L);g.restore();}}}
});
/* the arc under the pointer, or null */
function airMapHit(cv,x,y){
  /* by the view as it is now: the drawing's own s, ox and oy (cv._airR) are a plate's once the map has moved, which is
     drawn with a margin round the view (drawMap) */
  const st=cv&&cv._airR;if(!st||!airOn()||!Number.isFinite(x))return null;const v=viewOf(cv.dataset.map,cv),s=mapScale(cv,v),ox=cv.clientWidth/2-v.cx*s,oy=cv.clientHeight/2-v.cy*s,my=(y-oy)/s;let best=null,bd=6/s;
  for(const r of st.R){const P=r.P;if(my<r.bb[1]-bd||my>r.bb[3]+bd)continue;const mx=wrapNear((x-ox)/s,(r.bb[0]+r.bb[2])/2);if(mx<r.bb[0]-bd||mx>r.bb[2]+bd)continue;
    let px=P[0],py=P[1];for(let i=1;i<=24;i++){const u=i/24,v=1-u,qx=v*v*P[0]+2*v*u*P[2]+u*u*P[4],qy=v*v*P[1]+2*v*u*P[3]+u*u*P[5],d=segDist(mx,my,[px,py],[qx,qy]);if(d<bd&&u>0.06&&u<0.98){bd=d;best=r;}px=qx;py=qy;}}
  return best;
}
/* ('pax' in quotes: test/pax-gate.test.mjs takes the bare key for one of the war's Pax switches) */
const AIR_KN={own:'Its own cities','pax':'Passengers',deal:'Trade by air',air:'Joint air route',far:'Long haul'};
function airPlaceName(T,c){const p=airPorts(T).at.get(c);return p?p.nm:'an Airport';}
MAP_TIP.push(ctx=>{
  if(ctx.kind!=='main'||b2Above(ctx,2))return null;const r=airMapHit(ctx.cv,ctx.x,ctx.y);if(!r)return null;const T=territory(),x=T.list[r.by];if(!x)return null;
  const far=r.far&&(x.n.air||[]).find(q=>q.id===r.id);
  return {head:`${r.nm||r.L.n}: ${airPlaceName(T,r.a)} to ${far?(REG_BY_ID[far.rg]||{name:'another region'}).name:airPlaceName(T,r.b)}`,sub:`${r.nm?'Shared airline':AIR_KN[r.k]} · ${fmt0(r.d)} hexes${r.wait?` · Delayed by ${wxPhrase(r.wait)}`:''}`};
});
MAP_CONTROLS.push(()=>S.mode==='local'&&!airMine()?'':`<label class="mig-tog mfx-tog" title="Every flight of the region, in its airline’s colours"><input type="checkbox" data-mp-opt="air"${airOn()?' checked':''}> Air routes</label>`);
MAP_LEGEND.push(()=>airOn()?`<span class="lg"><svg class="lg-t" width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path d="M2 12Q13 -3 24 12" style="fill:none;stroke:var(--accent);stroke-width:1.8;stroke-linecap:round"/></svg>Air route, in its airline’s colour</span><span class="lg"><svg class="lg-t" width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path d="M2 12Q13 -3 24 12" style="fill:none;stroke:var(--accent);stroke-width:1.8;stroke-dasharray:3.5 3;opacity:.7"/></svg>Delayed by a storm, or long haul</span>`:'');
