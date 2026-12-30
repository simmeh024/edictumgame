/*@eager: the region's feeds draw the map through this from the first snapshot on*/
/* ───────── other nations' saves on the World map (22 December 2026) ─────────
   The owner asked for a faster map. Its stutter was not the drawing: every save by another nation drew the map's panel
   and the map again at once, also under a finger dragging it (0.1 to 0.2 s on a laptop, four times that on a phone, for
   up to one save a minute from every player in the region). Now what another nation's save changes on the map is drawn
   by one timer (mapOweRun), which
   - holds it while the map moves: a drag, a pinch, the wheel or a glide, and MSV_STILL ms after, so not between two
     swipes either; and while the reader scrolls the page (scrollBusy). Pages drawn again already waited so (mapBusy);
   - groups the saves: at most one drawing every MSV_GAP, the first at once;
   - lets a save wait that changed only running figures (MSV_RUN: people, stocks, statistics, the week's tallies), which
     the map does not draw or follows by the clock, once a minute (tick). They are drawn with the next thing that is,
     and MSV_LATE after the save at the latest, so nothing is ever lost. A field not on that list is always drawn: a new
     one is seen unless it is put there. The nation chosen on the map (S.mapSel) has its figures in the panel: all of it
     counts.
   A map drawn in full since the save (cv._at, drawMap), when the map settled after a swipe or by the clock, has it
   already and is not drawn again, nor is the panel if a page was drawn since. mapNews() is for the region's other feeds
   on the map (sieges, free cities, borders, land deals): held while the map moves, never grouped. The page's data
   (S.world) is never held: only the drawing is.
   A plate drawn while the map moves (mapMotionFrame) shows the region as the last full picture did (cv._wd, mapAsDrawn):
   with another nation's new claim in it, the first plate of a long swipe worked out all the land and the trade routes
   again under the finger, a second on a phone. The picture drawn when the map settles has it. */
const MSV_GAP=4000,MSV_LATE=60000,MSV_STILL=400;
const MSV_RUN=new Set(['updatedAt','pop','popAt','pk','pr','peak','s','stock','stockAt','apw','gm','hist','answered','budget','bl','ald','ach','coll','dd','dsp','games','gcAt','mw','stk','wkc','wwyAt','sp','belt']);
const MSV={due:0,seen:false,from:0,last:0,at:0,pages:0,t:0,drawn:0};
/* the same value, looked at in depth and only as far as the first difference */
function msvSame(a,b){
  if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return a!==a&&b!==b;
  if(Array.isArray(a)!==Array.isArray(b))return false;
  if(Array.isArray(a)){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!msvSame(a[i],b[i]))return false;return true;}
  const ka=Object.keys(a);if(ka.length!==Object.keys(b).length)return false;
  for(const k of ka)if(!msvSame(a[k],b[k]))return false;return true;
}
/* whether the map or its panel shows a difference between two states of the region's records (id → record). The player's
   own record is drawn as they act, not from its echo; a key that begins with _ is the page's own note on a record */
function msvSeen(a,b){
  if(a===b)return false;if(!a||!b)return true;
  const ids=Object.keys(b);if(ids.length!==Object.keys(a).length)return true;
  for(const id of ids){const x=a[id],y=b[id];if(x===y)continue;if(!x||!y)return true;if(id===S.uid)continue;
    for(const k of new Set([...Object.keys(x),...Object.keys(y)]))if(k[0]!=='_'&&(id===S.mapSel||!MSV_RUN.has(k))&&!msvSame(x[k],y[k]))return true;}
  return false;
}
/* f with the region's records as this map last drew them in full; nothing in f may wait */
function mapAsDrawn(cv,f){
  const W=cv._wd,w=S.world,h=HIDN.w;if(!W||W[0]===w&&W[1]===h)return f();
  S.world=W[0];HIDN.w=W[1];try{return f();}finally{S.world=w;HIDN.w=h;}
}
/* how long until the map has been still for a moment, in ms (0: it is); mapStillIn: and the page as well */
function mapStillIn(){return scrollBusy()?SCROLL_QUIET:mapMoveIn();}
function mapMoveIn(){
  if(mapBusy())return 250;
  const now=performance.now();let w=0;for(const cv of document.querySelectorAll('canvas.map-cv,canvas.sp-cv'))if(cv._mm&&cv._mm.at)w=Math.max(w,cv._mm.at+MSV_STILL-now);
  return Math.ceil(w);
}
/* the region's records moved from w0 and h0 (the hidden nations) to what they are now */
function mapSaves(w0,h0){mapOwe(!S.nation||!!OBS||msvSeen(w0,S.world)||msvSeen(h0,HIDN.w),MSV_GAP);}
function mapNews(){mapOwe(true,0);}
function mapOwe(seen,gap){
  if(document.hidden){QUIET.owe=true;return;}
  const now=Date.now(),due=seen?Math.max(now,MSV.at+gap):now+MSV_LATE;
  if(!MSV.due){MSV.due=due;MSV.from=now;}else MSV.due=Math.min(MSV.due,due);
  if(seen)MSV.seen=true;MSV.last=now;MSV.pages=QUIET.renders;mapOweRun();
}
function mapOweRun(){
  clearTimeout(MSV.t);MSV.t=0;if(!MSV.due)return;
  const done=()=>{MSV.due=0;MSV.seen=false;};
  if(document.hidden){done();QUIET.owe=true;return;}
  /* the map was left: it is drawn afresh when it is opened again */
  if(S.nation&&S.view!=='map'){done();return;}
  const now=Date.now(),wait=Math.max(MSV.due-now,mapStillIn());if(wait>0){MSV.t=setTimeout(mapOweRun,wait);return;}
  /* what only waited for the clock needs a picture from after the first of those saves, what is seen one from after the
     last (so does all of it where the clock does not draw: a tab that is not the one in charge, a closed region) */
  const since=MSV.seen||tabPassive||regBlocked()?MSV.last:MSV.from,panel=QUIET.renders===MSV.pages;
  done();MSV.at=now;MSV.drawn++;
  if(panel)updateMapPanel();
  for(const cv of document.querySelectorAll('canvas.map-cv'))if(!(cv._at>since))schedule(cv);
  if(!S.nation)updateFoundLife();
}
/* ── the Space page (30 December 2026) ──
   Every save anywhere, of any nation in any region, had the Space page drawn again at the next turn of its two second
   clock: menu, panel, lists and map, 0.05 to 0.17 s on a laptop, on a busy evening every two seconds, also under a finger
   dragging the Moon. Now only what those records say of the Moon, Mars and the belt counts, and who says it (SPNW_SEEN); the
   people and points a colony was saved with (SPNW_RUN) follow from the clock and are not news either, and are drawn
   MSV_LATE after the save at the latest. What is drawn waits until the map is still. */
const SPNW_SEEN=['reg','name','col','fl','pt','sp','bt'],SPNW_RUN=new Set(['p','pa','e']),SPNW={due:0,wa:undefined};
function spnSame(a,b){
  if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)||Array.isArray(b))return msvSame(a,b);
  for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(!SPNW_RUN.has(k)&&!spnSame(a[k],b[k]))return false;return true;
}
function spnSeen(a,b){
  if(a===b)return false;if(!a||!b)return true;const on=x=>!!x&&!!(x.sp||x.bt);
  for(const id of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[id],y=b[id];if(x===y||id===S.uid||!on(x)&&!on(y))continue;
    if(!on(x)||!on(y))return true;for(const k of SPNW_SEEN)if(!spnSame(x[k],y[k]))return true;}
  return false;
}
/* the page was drawn: it has everything until now */
function spnDrawn(){SPNW.wa=S.worldAll;SPNW.due=0;}
/* asked by the page's clock: whether it is to be drawn again now */
function spnDue(now){
  const wa=S.worldAll;if(SPNW.wa!==wa){const at=SPNW.wa===undefined?0:spnSeen(SPNW.wa,wa)?now:now+MSV_LATE;SPNW.wa=wa;if(at)SPNW.due=Math.min(SPNW.due||Infinity,at);}
  if(!SPNW.due||now<SPNW.due||mapStillIn()>0)return false;const ae=document.activeElement;return !(ae&&ae.closest&&ae.closest('#sp-ren-in,.bt-ren,#bt-panel form'));
}
/* The ten second clock (tick) waits for the map to be still too, MSV_TICK at most: the first question it asked about the
   land after another nation's claim worked all of it out anew, under the finger. True: it was put off, and runs by
   itself. Asked beside the tick's scroll hold (1130), inside the tick's one pass. */
const MSV_TICK=5000,MSV_TK={t:0,from:0};
function mapTickWait(){
  const K=MSV_TK,now=Date.now(),w=document.hidden?0:mapMoveIn();clearTimeout(K.t);
  if(w>0&&(!K.from||now-K.from<MSV_TICK)){if(!K.from)K.from=now;K.t=setTimeout(()=>tick(),w);return true;}
  K.from=0;return false;
}
/* And so do the game's other clocks of five seconds and slower (30 December 2026): the stores' figures, the almanac, the
   land deals, the ventures and some twenty more each took their turn whenever it came, now and then 0.05 to 0.3 s, also
   under a finger on the map. Every setInterval of the game comes here; the ten second clock has its own wait above. What
   waited runs one after the other, CLK_GAP apart, so that letting go of the map is not a stop either. */
const CLK_Q=new Map(),CLK_GAP=60;let CLK_T=0;
function setInterval(f,ms,...a){return window.setInterval(typeof f==='function'&&ms>=5000?()=>clkStill(f,a):f,ms,...a);}
function clkStill(f,a){
  const w=document.hidden?0:mapMoveIn();if(!(w>0)&&!CLK_Q.size){f(...a);return;}
  if(!CLK_Q.has(f))CLK_Q.set(f,[performance.now(),a]);if(!CLK_T)CLK_T=setTimeout(clkRun,Math.max(w,CLK_GAP));
}
function clkRun(){
  CLK_T=0;const q=CLK_Q.entries().next().value;if(!q)return;const [f,[from,a]]=q,w=document.hidden?0:mapMoveIn();
  if(w>0&&performance.now()-from<MSV_TICK){CLK_T=setTimeout(clkRun,w);return;}
  CLK_Q.delete(f);if(CLK_Q.size)CLK_T=setTimeout(clkRun,CLK_GAP);f(...a);
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.msv={SPNW,spnSeen,spnDue,spnDrawn,MSV,MSV_RUN,MAP_K1,clkStill,CLK_Q,mapSaves,mapNews,msvSeen,mapStillIn};}catch(e){}
