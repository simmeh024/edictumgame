/* ───────── the World map's land by WebGL, a trial behind a switch (28 December 2026; docs/map-webgl.md) ─────────
   The drawing is game/lazy/mapgl.js, fetched only where the switch is on; this part has the switch and what drawMap,
   mapPlate and mapCompose (0400) ask. With it on, the World map's canvas and its plate hold only what lies over the land
   (rivers, signs, names, marks) and are see-through, and the land is a canvas of its own under them, drawn afresh for
   every frame of a drag. The other maps, a tilted map, the poster and saved pictures are drawn as before, as is the World
   map until the file and its program are in, in a browser without WebGL2, and whenever it fails or the browser takes it away.
   The switch is kept on the device (mapOpt 'gl': 1, or 2 to use it without a graphics chip as well, for the tests) and is
   off for everyone. Only an admin sees it, or someone who has it on, so that it can always be put off. */
function mglPick(){const v=mapOpt('gl',0);return v===2?2:v?1:0;}
/* the drawing, once its file is in; asking for it starts the download, and then the program. The file starts it as it
   comes in: a map at rest is not drawn again by itself, and would wait for the turn of the minute */
let mglLd=null;
function mglMod(){
  const m=mglPick()?lzMod('mapgl'):null,p=LZ.ld.mapgl;if(m&&!m.ready()&&!m.why())m.start(mglPick()===2);
  if(!m&&p&&p!==mglLd){mglLd=p;p.then(()=>{mglMod();},()=>{});}
  return m;
}
function mglOn(cv){if(cv.dataset.map!=='main'||!mglPick()||!mapPlateOk(cv))return false;const m=mglMod();return !!m&&m.ready()&&!m.why();}
/* the land of this view, drawn under the canvas; false when the canvas must hold it itself */
function mglLand(cv,T,v,s,col,ta,moving){
  if(cv.dataset.map!=='main')return false;let ok=false;
  if(mglOn(cv))try{ok=mglMod().draw(cv,T,v,s,col,ta,moving);}catch(e){MGL_ERR.n++;MGL_ERR.last=String(e&&e.message||e);if(MGL_ERR.n>2)MAPOPT_MEM.gl=0;}
  if(ok){cv._mgl={T,ta};return true;}
  cv._mgl=null;mglHide();return false;
}
/* a drawing that fails three times is off until the page is loaded again */
const MGL_ERR={n:0,last:''};
function mglHide(){const m=LZ.mods.mapgl;if(m)m.hide();}
/* a frame of a drag: the land as the last full picture had it, at the view of now */
function mglMove(cv,v,s){const k=cv._mgl;return !!k&&mglLand(cv,k.T,v,s,cv._mmcol,k.ta,true);}
/* how much of the view a plate covers, 0 to 1. The land is whole without it, so a swipe goes on past the plate's margin,
   and a new one, the stop in a swipe, is drawn only once less than MGL_KEEP of the view has its names and marks */
const MGL_KEEP=0.35;
function mglCover(V,px,py,pw,ph){return Math.max(0,Math.min(px+pw,V.w)-Math.max(px,0))*Math.max(0,Math.min(py+ph,V.h)-Math.max(py,0))/(pw*ph);}
/* the land drawn again for whoever copies the page's canvases in this same task: the browser empties a WebGL canvas once
   it has shown it */
function mglAgain(){for(const cv of document.querySelectorAll('canvas.map-cv[data-map="main"]'))if(cv._mgl){const v=viewOf('main',cv);mglMove(cv,v,mapScale(cv,v));}}
/* the drawing is ready, or gone: the map draws itself again, and the switch says so */
function mglRedraw(){redrawMaps();if(S.view==='map')render();}
LZ_API.mapgl=()=>({MAP,REG,RECL,HEX_W,HEX_R,MAP_PW,LAKE_A,PAINT_COL,RLF_H,RLF_RS,RLF_FC,RLF_VEC,SF_WL,SF_WA,SF_DL,SF_LW,SF_LWMAX,SF_SH,SF_RAMP,SEA_ICE,SEA_CAP,SEA_CAPK,SEA_CAPF,
  paintOf,sfField,sfPal,rlfField,rlfDark,seaState,seaPal,mtpCells,mapTerrCol,lensEdge,lensOn,lensFill,lensColors,axMapFlat,axMapB,mfxDpr,mapMoving,redraw:mglRedraw});
/* what the switch says beside it */
function mglState(){
  if(!mglPick())return '';const m=LZ.mods.mapgl,w=m&&m.why();
  if(w)return w==='none'?'not possible in this browser':'stopped: the map is drawn as before';
  if(LZ.bad.mapgl)return 'could not be loaded';
  return !m||!m.ready()?'getting ready':mfxTilt?'rests while the map is tilted':'on';
}
MAP_CONTROLS.push(()=>{if(!mglPick()&&portalRole()!=='admin')return '';const st=mglState();
  return `<label class="mig-tog mfx-tog mgl-tog" title="Draws the land with the graphics chip of this device. A trial: only admins see this switch, and it is kept on this device only."><input type="checkbox" data-mgl="1"${mglPick()?' checked':''}> Faster map (trial)${st?` <span class="hint">${esc(st)}</span>`:''}</label>`;});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.mgl==null)return;MGL_ERR.n=0;setMapOpt('gl',el.checked?1:0);});
/* asked for as the page settles, so that it is ready when the World map is opened */
if(mglPick())setTimeout(()=>{try{mglMod();}catch(e){}},1500);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.mgl=()=>({MGL_ERR,mglPick,mglOn,mglMod,mglState,mglAgain,mod:LZ.mods.mapgl,setMapOpt,redrawMaps,viewOf,mapScale,drawMap,mapMoveStart,schedule,mapTerr,commit,MAP,S,HEX_W,seaClock:v=>{seaClock=v;}});}catch(e){}
