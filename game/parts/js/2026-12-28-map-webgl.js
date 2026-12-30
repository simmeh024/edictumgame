/* ───────── the maps' land by WebGL, the canvas where it cannot be (28 December 2026; docs/map-webgl.md) ─────────
   The drawing is game/lazy/mapgl.js, fetched once the page has settled; this part has the switch and what drawMap,
   mapPlate and mapCompose (0400) ask. With it, a map's canvas and its plate hold only what lies over the land (outlines,
   names, cities, marks) and are see-through, and the land is a canvas of its own under them, drawn afresh for every frame
   of a drag. A map that never moves (the small one of the Nation page and Expeditions) has a copy of the drawing on its own
   canvas instead. Posters and saved pictures are drawn as before, on the 2D canvas, and so is every map until the file and
   its program are in, in a browser without WebGL2 or a graphics chip, where the chip is too slow (mglTime), and whenever
   the drawing fails or the browser takes it away.
   The names, cities and sites are kept from picture to picture, and painted from ready pictures while the map moves, by a
   second lazy file, game/lazy/mapnames.js (mglNm…, below); without it they are worked out and painted for each picture.
   On for everyone since 30 December 2026 (an admin's trial until then). The switch under Map layers puts it off on this
   device (mapOpt 'gl': 0 off, 1 on, and 2 to use it without a graphics chip as well, for the tests). */
function mglPick(){const v=mapOpt('gl',1);return v===2?2:v?1:0;}
/* the maps whose land has seasons, as in the layers of part 0260; and the hexes that are land now but not yet at the moment
   the atlas shows */
const mglSeason=kind=>kind!=='prov'&&kind!=='atlas';
function mglUnmade(kind){if(kind!=='atlas'||!RECL.time.size)return [];const cut=atlasCut();return [...RECL.time].filter(x=>x[1]>cut).map(x=>x[0]);}
/* the land as it is: its region, and what is won from the sea (RECL is replaced whole when more is, so it is not lent itself) */
const mglBase=()=>REG.id+'|'+RECL.sig;
/* no graphics chip: the processor does its work, far too slowly. A browser should not give WebGL then, as it is asked not to
   (failIfMajorPerformanceCaveat), but some do; mglTime finds what this does not */
function mglSoft(gl){const r=String(gl.getParameter(gl.RENDERER)),x=/webkit/i.test(r)&&gl.getExtension('WEBGL_debug_renderer_info');return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):r);}
/* the drawing, once its file is in; asking for it starts the download, and then the program. The file starts it as it
   comes in: a map at rest is not drawn again by itself, and would wait for the turn of the minute */
let mglLd=null;
function mglMod(){
  const m=mglPick()?lzMod('mapgl'):null,p=LZ.ld.mapgl;if(m&&!m.ready()&&!m.why())m.start(mglPick()===2);
  if(!m&&p&&p!==mglLd){mglLd=p;p.then(()=>{mglMod();mglNm();},()=>{});}
  return m;
}
/* the small map waits until the season is worked out, as it does without WebGL: it must not cost the page's first moments */
function mglOn(cv){
  if(!mglPick()||(cv.dataset.map==='mini'&&!SEA))return false;const w=cv.parentElement;if(!w||!w.classList.contains('map-wrap'))return false;
  const m=mglMod();return !!m&&m.ready()&&!m.why();
}
/* the land lies under this map (true), or is to be copied onto it: one that never moves, or while another map on the page
   has it. A map that starts to move takes it over, and the other one is drawn again, with a copy */
function mglLive(cv,m,moving){
  if(!mapPlateOk(cv)&&!mfxTilted(cv))return false;const at=m.at();if(!at||at===cv.parentElement||!at.isConnected)return true;
  if(moving){const o=at.querySelector('canvas.map-cv');if(o)schedule(o);}return !!moving;
}
/* the land of this view: 1 when it is drawn under the canvas, 2 when it is ready to be copied onto it (mglCopy); 0 when the
   canvas must hold it itself */
function mglLand(cv,T,v,s,col,ta,moving){
  let ok=false,live=true;const m=LZ.mods.mapgl;
  if(mglOn(cv))try{live=mglLive(cv,m,moving);ok=m.draw(cv,T,v,s,col,ta,moving,cv.dataset.map,!live);}catch(e){MGL_ERR.n++;MGL_ERR.last=String(e&&e.message||e);if(MGL_ERR.n>2){MAPOPT_MEM.gl=0;MGL_ERR.why='errors';}}
  if(ok){cv._mgl=live?{T,ta}:null;return live?1:2;}
  /* nothing may stay under a map that is drawn on the canvas again */
  const at=m&&m.at&&m.at();cv._mgl=null;if(!at||at===cv.parentElement||!at.isConnected)mglHide();return 0;
}
/* the copy, laid on the map's canvas; the map that has the land under it then gets its own view back */
function mglCopy(g,w,h){const m=LZ.mods.mapgl;g.drawImage(m.picture(),0,0,w,h);if(m.at())mglAgain();}
/* a drawing that fails three times is off until the page is loaded again */
const MGL_ERR={n:0,last:'',why:''};
function mglHide(){for(const k of ['mapgl','mapnames']){const m=LZ.mods[k];if(m)m.hide();}}
/* a frame of a drag: the land as the last full picture had it, at the view of now */
function mglMove(cv,v,s){const k=cv._mgl||(cv._mmf0&&{T:mapTerr(cv.dataset.map),ta:cv._mmf0});return !!k&&mglLand(cv,k.T,v,s,cv._mmcol,k.ta,true)===1;}
/* A graphics chip can be there and still be too slow for this: then a swipe on the 2D canvas, which only moves a ready
   picture, is the smoother one. So the first map that has the land under it is timed once, in the idle moment after its
   picture, and again when a map is a good deal larger (full screen); over MGL_SLOW ms a frame, and again MGL_AGAIN ms later (a
   device can be busy with something else), the canvas from then on */
const MGL_SLOW=40,MGL_AGAIN=3000;
function mglTime(cv){
  const m=LZ.mods.mapgl,k=cv._mgl,A=cv.width*cv.height;if(!k||!m||!m.time||mglPick()!==1||A<=1.5*(MGL_ERR.px||0)||performance.now()<(MGL_ERR.wait||0))return;MGL_ERR.px=A;
  try{m.time(()=>{if(!cv.isConnected||mapMoving(cv)||m.at()!==cv.parentElement)return false;const v=viewOf(cv.dataset.map,cv);return m.draw(cv,k.T,v,mapScale(cv,v),cv._mmcol,k.ta,true,cv.dataset.map);},ms=>{
    if(ms<0){MGL_ERR.px=0;return;}MGL_ERR.ms=ms;if(!(ms>MGL_SLOW))MGL_ERR.wait=0;else if(MGL_ERR.wait){m.stop('slow');redrawMaps();}
    else{MGL_ERR.px=0;MGL_ERR.wait=performance.now()+MGL_AGAIN;setTimeout(()=>{if(cv.isConnected&&!mapMoving(cv))mglTime(cv);},MGL_AGAIN+50);}});}catch(e){}
}
/* How long the chip takes for a frame, without anything waiting for it: a fence after the frame, looked at every few ms.
   What counts is the last look at which the chip was not done, so a page that is busy itself never makes it look slow; the
   best of three frames. done(-1): it could not be timed now (the tab went to the back, the map moved). Reading a pixel back
   instead, as at first, held the page for up to 50 ms just as a map had opened */
function mglProbe(gl,frame,done){
  let k=0,best=Infinity;
  const one=()=>{if(document.hidden||gl.isContextLost()||!frame()){done(-1);return;}
    const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),t=performance.now();gl.flush();let busy=0;
    const look=()=>{if(document.hidden||gl.isContextLost()){done(-1);return;}const n=performance.now()-t;
      if(gl.getSyncParameter(f,gl.SYNC_STATUS)!==gl.SIGNALED&&n<2000){busy=n;setTimeout(look,4);return;}
      gl.deleteSync(f);best=Math.min(best,busy);if(++k<3&&best>0)one();else done(best);};setTimeout(look,4);};
  one();
}
/* how much of the view a plate covers, 0 to 1. The land is whole without it, so a swipe goes on past the plate's margin,
   and a new one, the stop in a swipe, is drawn only once less than MGL_KEEP of the view has its names and marks */
const MGL_KEEP=0.35;
function mglCover(V,px,py,pw,ph){return Math.max(0,Math.min(px+pw,V.w)-Math.max(px,0))*Math.max(0,Math.min(py+ph,V.h)-Math.max(py,0))/(pw*ph);}
/* the land drawn again for whoever copies the page's canvases in this same task: the browser empties a WebGL canvas once
   it has shown it */
function mglAgain(){for(const cv of document.querySelectorAll('canvas.map-cv'))if(cv._mgl){const v=viewOf(cv.dataset.map,cv);mglMove(cv,v,mapScale(cv,v));}const q=LZ.mods.moongl;if(q&&q.at())q.again();}
/* ── the names, cities and sites (game/lazy/mapnames.js) ──
   It is fetched after the land's, where that can be drawn. A picture that a movement ended with (cv._set) and that nothing else asked for (cv._chg),
   and any plate, may use the names worked out before; every other picture works them out, as something may have changed,
   and in the idle moment after it they are worked out for the land round about (mglNmAhead) */
const MGL_NM={n:0,last:''};
function mglNm(){const m=LZ.mods.mapgl;return mglPick()&&m&&!m.why()&&MGL_NM.n<3?lzMod('mapnames'):null;}
/* whether they can be drawn over a plate, which is then made without them */
function mglNmOn(){return !!mglNm();}
function mglNmTry(f,no){try{return f(mglNm());}catch(e){MGL_NM.n++;MGL_NM.last=String(e&&e.message||e);if(MGL_NM.n>2){const m=LZ.mods.mapnames;if(m)m.hide();}return no;}}
/* the names for a picture or plate P (drawMap), kept from before: {boxes, play(g), after(g)}; or null, and drawMap works
   them out and draws them as ever. A plate that is to do without them (P.nm) always has them, made for it if need be; in
   the middle of a movement those kept will do for as long as MGL_KEEP of the view has them, like the plate itself. At a new
   scale (a zoom) or far from them working them out is more than half of the plate's frame, so there they come after it, in
   two steps (mm.nmq, mglNmLate), and those being moved stay up until then, however few of them are still in view */
function mglNames(cv,P,q){
  const W=cv._wd,moved=!!cv._set&&!cv._chg&&!!W&&W[0]===S.world&&W[1]===HIDN.w;if(!P&&!mapDraftOn){if(!moved&&!(cv._clk&&cv._chg===1))cv._pold=1;cv._set=cv._chg=cv._clk=0;}
  q.dpr=mfxDpr(cv);if(P){const o=P.sh||[0,0];q.view=[P.m+o[0],P.m+o[1],cv.clientWidth,cv.clientHeight];}
  return mglNmTry(m=>{if(!m)return null;if(!P)m.pen(q.g);if(!P&&!moved&&!mapDraftOn){m.drop();return null;}const mv=P&&P.nm&&mapMoving(cv)&&cv._mm;if(mv)mv.nmq=null;
    const L=mv&&m.layout(q,false,MGL_KEEP),R=mv&&!L&&m.room(q);if(R){mv.nmq={q:Object.assign({},q,{g:null}),t:null};return R;}return mglNmHave(cv,P,q,m,L||m.layout(q,!!P&&P.nm,mv?MGL_KEEP:0));},null);
}
function mglNmHave(cv,P,q,m,L){
  if(!L)return null;if(P&&P.nm)m.load(L.tape);if(!P){cv._dc=L.dc;cv._cp={lines:L.lines,boxes:L.boxes};}return L;
}
/* the next step of the names a plate is still to have, after a frame of the movement: first where they go, then their pictures */
function mglNmLate(cv){
  const mm=cv._mm,N=mm&&mm.nmq;if(!N)return;mm.nmq=null;
  mapAsDrawn(cv,()=>mglNmTry(m=>{if(!m)return;if(!N.t){if((N.t=m.late(N.q)))mm.nmq=N;}else m.load(N.t);},null));
}
/* in an idle moment: those round about the full picture on the canvas, for the next swipe; true when it did a part of that
   and is to be asked again */
function mglNmAhead(cv){
  const f=cv._mmf;if(!f||f.gl!==1||!mglNmOn()||!mglOn(cv))return false;const w=cv.clientWidth,h=cv.clientHeight,W=cv._wd;if(!w||!h||W&&(W[0]!==S.world||W[1]!==HIDN.w))return false;
  return mglNmTry(m=>m.ahead({T:mapTerr(cv.dataset.map),kind:cv.dataset.map,s:f.s,ox:w/2-f.cx*f.s,oy:h/2-f.cy*f.s,w,h,dpr:mfxDpr(cv),col:cv._mmcol},Math.round(clamp(0.4*Math.max(w,h),128,400))),false);
}
/* a frame of a movement: on the map's own canvas, over the plate (mapCompose) */
function mglNmMove(cv,g,v,s){return mglNmTry(m=>!!m&&m.move(cv,g,v,s),false);}
LZ_API.mapnames=()=>({MAP,MAP_PW,HEX_W,mapTurns,mapNames,mfxDpr});
/* the drawing is ready, or gone: the map draws itself again, and the switch says so */
function mglRedraw(){redrawMaps();if(S.view==='map')render();}
/* ── the hex signs: trees, hills, peaks, ore, fish, with the season's snow and crowns ──
   Many thousands of hexes show a few dozen different signs. mglSignKeys gives every hex the number of its sign, 0 for
   none: two hexes with the same number must look the same. mglSign draws the sign of hex i round (0, 0), in map units, with
   the 2D map's own functions, so a sign changed there is changed here; what it depends on belongs in the number */
function mglFells(T,kind){return (kind==='main'||kind==='visit')&&mapOpt('mp-landscape',true)&&!lensOn(kind)&&T.list.some(x=>x.n&&x.n.policies&&x.n.policies.clearFelling);}
function mglSignKeys(T,st,kind){
  const N=MAP.N,K=new Uint16Array(N),oil=CELL_RES.oil,grp=st.B.grp,fell=mglFells(T,kind);let at=null;try{at=fsSpots().at;}catch(e){}
  for(let i=0;i<N;i++){const t=MAP.T[i];if(t<2){if(at&&at[i])K[i]=at[i]<<12;continue;}
    const p=paintOf(i),b=st.snow[i],g=grp[i];
    /* trees: snow on them, or the season's crowns (seaSigns), and nothing at all where the nation fells its woods; on a
       hill's mark: snow or none; on a peak: how low the snow comes */
    const v=t===4?b:p===3?(b>=2?1:0):p!==5?0:fell&&treeFelled(T,i,kind)?32:g<0?0:b>=2?1:2+(g>=54?9:0)+(((g%9)/3)|0)*3+g%3;
    K[i]=((t<4&&oil[i]?1:0)|(IRON_DEP[i]?2:0)|(p>2?p<<2:0)|v<<6);}
  return K;
}
function mglSign(g,i,s,col,T,flat,kind){
  const byT=[[],[],[],[],[]],byP=PAINT_COL.map(()=>[]),x=MAP.cx[i],y=MAP.cy[i];byT[MAP.T[i]].push(i);byP[paintOf(i)].push(i);
  g.save();g.translate(-x,-y);g.lineJoin=g.lineCap='round';mapSigns(g,s,col,byT,byP,T,kind,flat,x,x,y,y);if(mglSeason(kind)&&kind!=='mini')seaSigns({g,s,col,byT,byP,T,kind});g.restore();
}
LZ_API.mapgl=()=>({MAP,mglBase,HEX_W,HEX_R,MAP_PW,LAKE_A,PAINT_COL,RLF_H,RLF_RS,RLF_FC,RLF_VEC,SF_WL,SF_WA,SF_DL,SF_LW,SF_LWMAX,SF_SH,SF_RAMP,SEA_ICE,SEA_CAP,SEA_CAPK,SEA_CAPF,
  paintOf,sfField,sfPal,rlfField,rlfDark,seaState,seaPal,mtpCells,mapTerrCol,lensEdge,lensOn,lensFill,lensColors,axMapFlat,axMapB,mfxDpr,mapMoving,mglSeason,mglSoft,mglProbe,mglUnmade,
  rvReady,rvPieces,rvLook,rvCols,rvTier,seaIcePieces,seaLakeIce,SEA_RIVICE,SEA_RIVICE_W,mglFells,mglSignKeys,mglSign,redraw:mglRedraw});
/* what the switch says beside it */
function mglState(){
  const m=LZ.mods.mapgl,w=m&&m.why()||MGL_ERR.why;
  if(w)return w==='none'?'not possible in this browser':w==='slow'?'off: this device is quicker without it':'stopped: the maps are drawn without it';if(!mglPick())return '';
  if(LZ.bad.mapgl)return 'could not be loaded';
  return !m||!m.ready()?'getting ready':'on';
}
MAP_CONTROLS.push(()=>{const st=mglState();
  return `<label class="mig-tog mfx-tog mgl-tog" title="Draws the land with the graphics chip of this device, so that the map moves more smoothly. Put it off if a map looks wrong here. Kept on this device only."><input type="checkbox" data-mgl="1"${mglPick()?' checked':''}> Faster map${st&&st!=='on'?` <span class="hint">${esc(st)}</span>`:''}</label>`;});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.mgl==null)return;MGL_ERR.n=MGL_NM.n=SPGL.n=0;MGL_ERR.why='';setMapOpt('gl',el.checked?1:0);});
/* asked for once the page has settled, so that it is ready when a map is opened; a map on the screen asks for it at once,
   and a page loaded on the World map before anything is drawn: that map waits for it (mapAwait).
   Whether it may still come (mglSoon): the warm-up of the maps waits for it (mapNear) */
if(mglPick()){
  const go=()=>{try{mglMod();}catch(e){}};if(typeof location==='object'&&/^#map(\W|$)/.test(location.hash))go();
  setTimeout(()=>{if(window.requestIdleCallback)requestIdleCallback(go,{timeout:4000});else go();},1500);
}
function mglSoon(){const m=LZ.mods.mapgl;return !!mglPick()&&!LZ.bad.mapgl&&!(m&&(m.ready()||m.why()));}
/* ── the Moon and Mars (spDraw, part 0290; game/lazy/moongl.js) ──
   A file and a program of their own, asked for when the Space page draws its map; until they are in, and wherever the World
   map would do without (above), the body is drawn on the canvas. These maps draw themselves afresh for every frame of a
   drag either way, so there is no plate. spGl: 1 when the ground lies under this canvas, 2 when it is to be copied onto it
   (another map of the page has it), 0 when the canvas must hold it itself */
const SPGL={n:0,last:'',ld:null,px:0,ms:0,w:0,slow:0};
function spGlMod(){
  const w=LZ.mods.mapgl&&LZ.mods.mapgl.why(),m=mglPick()&&w!=='none'&&w!=='slow'&&SPGL.n<3?lzMod('moongl'):null,p=LZ.ld.moongl;if(m&&!m.ready()&&!m.why())m.start(mglPick()===2);
  if(!m&&p&&p!==SPGL.ld){SPGL.ld=p;p.then(()=>{spGlMod();},()=>{});}
  return m;
}
function spGl(cv,B,W,v,s,dpr,P,teaser){
  try{const m=spGlMod();if(m&&m.ready()&&!m.why()){const at=m.at(),copy=!!at&&at!==cv.parentElement&&at.isConnected,r=m.draw(cv,B,W,v,s,{dpr,pal:P,ground:teaser?spFaint(P):1,held:teaser?SP_FAINT:1,copy});
    if(r){if(!copy)spGlTime(cv,m);return copy?2:1;}}}
  catch(e){SPGL.n++;SPGL.last=String(e&&e.message||e);}
  const x=LZ.mods.moongl;if(x&&x.at()===cv.parentElement)x.hide();return 0;
}
function spGlCopy(g,w,h){const m=LZ.mods.moongl;g.drawImage(m.picture(),0,0,w,h);m.again();}
/* too slow a chip: as mglTime, once the map is at rest */
function spGlTime(cv,m){
  const A=cv.width*cv.height;if(mglPick()!==1||A<=1.5*SPGL.px)return;clearTimeout(SPGL.w);
  SPGL.w=setTimeout(()=>{if(!cv.isConnected||mglPick()!==1||!m.ready()||m.at()!==cv.parentElement)return;SPGL.px=A;
    try{m.time(()=>cv.isConnected&&!cv._mvg&&m.at()===cv.parentElement&&m.again(),ms=>{if(ms<0){SPGL.px=0;return;}SPGL.ms=ms;if(!(ms>MGL_SLOW))SPGL.slow=0;else if(SPGL.slow++){m.stop('slow');spRedraw();}else{SPGL.px=0;spGlTime(cv,m);}});}catch(e){}},SPGL.slow?MGL_AGAIN:700);
}
/* the ready pictures of names, where this map's ground is drawn by it */
function spGlNames(cv){const m=LZ.mods.moongl;return m&&m.put&&m.at()===cv.parentElement?m:null;}
/* the page has no such map any more: its canvas is let go */
function spGlTidy(){const m=LZ.mods.moongl;if(m&&m.at()&&!document.querySelector('canvas.sp-cv'))m.hide();}
LZ_API.moongl=()=>({HEX_W,HEX_R,SP_CH,spOv,spOw,spNb,spCratersIn,spMoonBasins,spMarsGeo,spFX,spFY,mglSoft,mglProbe,redraw:spRedraw});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.mgl=()=>({SPGL,spGl,spGlMod,spDraw,spWorld,spViewOf,SPB,moon:LZ.mods.moongl,MGL_ERR,MGL_NM,names:LZ.mods.mapnames,mglNmOn,mglNmAhead,MAP_LAYERS,mglPick,mglOn,mglLand,mglLive,mglTime,mglMod,mapBox,initMaps,spBox,mglState,mglAgain,mod:LZ.mods.mapgl,setMapOpt,redrawMaps,viewOf,mapScale,drawMap,mapMoveStart,schedule,mapTerr,commit,MAP,S,HEX_W,mglSignKeys,mglSign,seaState,rvReady,paintOf,axSet,seaClock:v=>{seaClock=v;}});}catch(e){}
