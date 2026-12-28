/* ── The chat loads faster (13 Dec 2026): the owner's options 2, 3, 4, 8 and 10 ──
   2. The chat asks for its lines as soon as the page knows the nation's region (connect, beside the account's own
      records), not once the game has connected; and a nation founded a moment ago, whose first listener the rules
      refuse until its record is saved, asks again the moment that save lands (rgcLanded) instead of after a pause.
   3. Each chat's listener first asks for its newest RGC_FIRST lines, then for all RGC_SHOW (rgcFeed).
   4. A line names its writer's flag by a key (fk); the flag is read once from chatFlags/{fk} and kept in this browser
      (rgcFl; functions/regionchat.js rcFlagKey).
   8. A flag the chat has drawn is kept and used again (rgcFlagSVG), and the list of nations a redraw looks writers up
      in is built once, not at every redraw (rgcNations).
   10. How long a chat takes to bring its first lines, and the drawer to show them, on players' devices (Firebase
      Performance, chat_ready and chat_open; src/shim.js, chatTrace). */

/* ── 3. newest lines first ──
   open(n, next, fail) starts a listener on the chat's newest n lines (each caller names its own, as('…')). The first
   asks for RGC_FIRST: a small read whose lines can be on screen while the rest are still on their way. As soon as it
   has answered, and the browser has a moment, a second asks for all RGC_SHOW; the first stays until the second has
   answered, so no line is missed in between. next(qs, wide): wide is true for the full listener's answers. Either
   listener failing stops both and calls fail, as one listener's did. Returns the stop. */
const RGC_FIRST=20;
function rgcFeed(open,kind,next,fail){
  let small=null,full=null,done=false,asked=false,shut=false;const t0=performance.now();
  const stop=()=>{if(done)return;done=true;for(const f of [small,full])if(f)try{f();}catch(e){}small=full=null;};
  const lost=e=>{if(done)return;stop();if(fail)fail(e);};
  const widen=()=>{if(done||asked)return;asked=true;
    try{full=open(RGC_SHOW,qs=>{if(done)return;if(small){const s=small;small=null;shut=true;try{s();}catch(e){}}next(qs,true);},lost);}catch(e){lost(e);}};
  let heard=false;
  small=open(RGC_FIRST,qs=>{if(done||shut)return;
    if(!heard){heard=true;rgcTraceReady(kind,t0,qs.docs.length);}
    next(qs,false);if(!asked)rgcIdle(widen);},lost);
  return stop;
}
function rgcIdle(f){try{if(typeof requestIdleCallback==='function'){requestIdleCallback(()=>f(),{timeout:1200});return;}}catch(e){}setTimeout(f,150);}

/* ── 2. a nation's save has landed (writeRemote): a chat whose listener the rules refused, as they do before a new
   nation's first save, asks again now rather than when its pause is over ── */
function rgcLanded(){
  if(!S.db)return;
  if(RGC.reg&&!RGC.ready&&!RGC.unsub&&RGC.retry){RGC.retry=0;RGC.fails=0;}
  for(const C of RGS)if(C.on&&!C.ready&&!C.unsub&&C.retry){C.retry=0;C.fails=0;}
  rgcConnect();
}

/* ── 4. flags by key ──
   RGC_FK: a key's flag as JSON ('' when chatFlags has none), from chatFlags/{fk} or this browser's copy (IndexedDB
   edictum-cache, kv 'rgc:flags': the newest RGC_FK_KEEP). A line that carries its flag itself (fl, written before
   13 Dec 2026) keeps it. A key not known yet is asked for once, with the others a redraw found, and the chat is drawn
   again when they come; its line shows no flag until then. One that could not be read is asked for again a minute
   later at the soonest (by the page's own clock, performance.now: a wait of the page's, not of the game's). */
const RGC_FK=new Map(),RGC_FK_WANT=new Set(),RGC_FK_ASKED=new Map(),RGC_FK_KEEP=400,RGC_FK_ID=/^[\w-]{8,32}$/;
let rgcFkT=0,rgcFkSaveT=0,rgcFkLoaded=null;
function rgcFl(m){
  if(!m)return '';if(m.fl)return m.fl;
  const k=m.fk;if(!k)return '';
  const v=RGC_FK.get(k);if(v!==undefined)return v;
  rgcFkWant(k);return '';
}
function rgcFkWant(k){
  if(!RGC_FK_ID.test(k)||RGC_FK_WANT.has(k))return;
  const at=RGC_FK_ASKED.get(k);if(at!==undefined&&performance.now()-at<60000)return;
  RGC_FK_WANT.add(k);if(!rgcFkT)rgcFkT=setTimeout(rgcFkFetch,0);
}
/* the lines a chat has heard: their flags are asked for now, with the chat still closed, so they are there when it opens
   (rgcHear, rgwHear) */
function rgcFkPre(list){try{for(const m of list)if(m&&!m.fl&&m.fk&&!RGC_FK.has(m.fk))rgcFkWant(m.fk);}catch(e){}}
/* this browser's copy, read once a visit (rgcConnect starts it, so the flags are mostly there by the first redraw) */
function rgcFkLoad(){
  return rgcFkLoaded||(rgcFkLoaded=new Promise(ok=>{
    try{rlfDB().then(db=>{const q=db.transaction('kv').objectStore('kv').get('rgc:flags');
      q.onsuccess=()=>{const v=q.result;if(v&&Array.isArray(v.m))for(const e of v.m)if(Array.isArray(e)&&typeof e[0]==='string'&&typeof e[1]==='string'&&e[1].length<=4000&&!RGC_FK.has(e[0]))RGC_FK.set(e[0],e[1]);ok();};
      q.onerror=()=>ok();},()=>ok());}catch(e){ok();}
  }));
}
async function rgcFkFetch(){
  rgcFkT=0;await rgcFkLoad();
  const ks=[...RGC_FK_WANT].filter(k=>!RGC_FK.has(k)).slice(0,80);RGC_FK_WANT.clear();
  if(!ks.length||!S.db){rgcFkHeard();return;}
  const now=performance.now();for(const k of ks)RGC_FK_ASKED.set(k,now);
  const got=await Promise.all(ks.map(k=>S.db.doc('chatFlags/'+k).get().then(d=>[k,d&&d.exists?String((d.data()||{}).f||''):''],()=>[k,null])));
  let any=false;for(const [k,f] of got)if(f!==null){RGC_FK.set(k,f.length<=4000?f:'');any=true;}
  if(any){rgcFkStore();rgcFkHeard();}
}
function rgcFkStore(){
  if(rgcFkSaveT)return;
  rgcFkSaveT=setTimeout(()=>{rgcFkSaveT=0;
    try{const m=[...RGC_FK].filter(e=>e[1]).slice(-RGC_FK_KEEP);rlfDB().then(db=>{db.transaction('kv','readwrite').objectStore('kv').put({v:1,m},'rgc:flags');}).catch(()=>{});}catch(e){}},2000);
}
/* the flags came: the drawer is drawn again where it shows lines */
function rgcFkHeard(){try{if(RGC.open)rgcPaintFor(rgcTab());}catch(e){}}

/* ── 8. a flag drawn once ──
   The chat drew every line's flag anew at every redraw, and redraws whenever any chat it listens to has a new line.
   A flag is kept by what it is (its JSON) and its label, the newest RGC_FLAGS_KEEP. A flag with a mask, clip, filter,
   pattern or gradient defines ids (flagSVG, fid): each copy after the first gets ids of its own, so no two lines on
   the page share one. */
const RGC_FLAGS=new Map(),RGC_FLAGS_KEEP=400;let rgcFlagN=0;
function rgcFlagSVG(f,label){
  let key;try{key=(typeof f==='string'?f:JSON.stringify(f||{}))+'\n'+label;}catch(e){return flagSVG(f,label);}
  const hit=RGC_FLAGS.get(key);
  if(hit){RGC_FLAGS.delete(key);RGC_FLAGS.set(key,hit);return hit.re?rgcFlagIds(hit):hit.s;}
  const s=flagSVG(typeof f==='string'?rgwFlagOf(f):f,label);
  const ids=[...s.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  RGC_FLAGS.set(key,{s,re:ids.length?new RegExp('(id="|url\\(#)('+ids.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?=["\\)])','g'):null});
  if(RGC_FLAGS.size>RGC_FLAGS_KEEP)RGC_FLAGS.delete(RGC_FLAGS.keys().next().value);
  return s;
}
function rgcFlagIds(hit){const n=++rgcFlagN;hit.re.lastIndex=0;return hit.s.replace(hit.re,(_,p,id)=>p+id+'-c'+n);}
/* the nations a redraw looks writers up in, by id: built again when the region's records, the page's own nation or
   the computer nations change, and at least every RGC_BY_AGE (a record changed in place) */
const RGC_BY_AGE=5000;let rgcBy=null;
function rgcNations(){
  const now=performance.now(),c=rgcBy;
  if(c&&c.w===S.world&&c.n===S.nation&&c.k===NPC_NATIONS.length&&c.o===!!OBS&&now-c.at<RGC_BY_AGE)return c.by;
  const by=new Map(allNations().map(x=>[x.id,x]));
  rgcBy={w:S.world,n:S.nation,k:NPC_NATIONS.length,o:!!OBS,at:now,by};
  return by;
}

/* ── 10. field traces ──
   chat_ready: a chat's first lines, from the moment its listener was asked for, with how long after the page began
   that was (since_start), once a chat a visit. chat_open: from opening the drawer to its lines drawn, and whether they
   were there already or had to be waited for. Numbers and fixed words only (src/shim.js, chatTrace), nothing from a
   tab in the background, whose timers and frames wait. */
function rgcTraceReady(kind,t0,n){
  try{const E=window.__edictum;if(!E||typeof E.chatTrace!=='function'||document.hidden)return;
    const now=performance.now();E.chatTrace('ready',kind,t0,now-t0,{lines:n,since:now,saver:sgSaverOn()});}catch(e){}
}
/* the chat a tab shows (none for the happenings); a diplomatic channel is timed as 'fa', whichever it is */
const rgcTraceCh=tab=>tab==='region'?RGC:tab==='ally'?AL.chat:/^fa-/.test(tab)?FA.chat:rgsOf(tab);
/* the drawer opened (rgcOpen): the tab it shows, and whether its lines were there */
function rgcTraceOpenStart(){
  RGC.openT=null;if(document.hidden)return;
  const tab=rgcTab(),C=rgcTraceCh(tab);if(!C)return;
  RGC.openT={tab,at:performance.now(),ready:!!(C.ready||C.kept)};
}
/* after a redraw: once the shown tab's lines are in, the first frame after it ends the trace */
function rgcTraceOpenDrawn(){
  const o=RGC.openT;if(!o)return;
  const tab=rgcTab();if(tab!==o.tab||!RGC.open||document.hidden){RGC.openT=null;return;}
  const C=rgcTraceCh(tab);if(!C||!C.ready&&!C.kept)return;
  RGC.openT=null;
  requestAnimationFrame(()=>{try{const E=window.__edictum;if(!E||typeof E.chatTrace!=='function'||document.hidden)return;
    E.chatTrace('open',/^fa-/.test(tab)?'fa':tab,o.at,performance.now()-o.at,{lines:C.list.length,ready:o.ready});}catch(e){}});
}

/* ── the lines a chat last showed (24 Dec 2026) ──
   A chat used to open empty and wait for the server: after a reload, at every other region a mentor, ambassador or member
   of staff chose, and at every opening with the data saver on. Now it opens on its newest lines as this page or, for the
   last RGC_KEPT_CH open chats, this browser last heard them (RGC_KEPT; IndexedDB edictum-cache, kv 'rgc:lines', for this
   account in this region alone), and the live lines take their place when they come. C.kept: the kept lines shown, until
   the chat's full answer. The staff's and offices' closed chats (ambassadors, Council, mentors) are kept by the page only,
   never on the device. The player's own alliances' channels ('al:'+id) and diplomatic ones ('fa:'+id) are, since 28 Dec
   2026, with those alliances themselves (a: RGC_ALK), and go from it when the player leaves (rgcKeptOnly). */
const RGC_KEPT=new Map(),RGC_KEPT_N=30,RGC_KEPT_CH=16;
let rgcKeptT=0,RGC_ALK=null;
const rgcKeptWho=()=>S.uid+'|'+REG.id;
const rgcKeptDev=k=>!!REG_BY_ID[k]||k==='world'||k==='fr'||k==='es'||k==='pp'||/^(al|fa):./.test(k);
/* a chat's lines as heard, the newest chat last */
function rgcKeep(k,L){
  RGC_KEPT.delete(k);RGC_KEPT.set(k,L);if(RGC_KEPT.size>60)RGC_KEPT.delete(RGC_KEPT.keys().next().value);
  if(rgcKeptDev(k))rgcKeptSave();
}
function rgcKeptSave(){
  if(rgcKeptT||OBS||PV)return;
  rgcKeptT=setTimeout(()=>{rgcKeptT=0;
    try{const w=rgcKeptWho(),own=rgcKeptIn&&rgcKeptIn.w===w?rgcKeptIn:null,was=own?own.m.filter(e=>!RGC_KEPT.has(e[0])):[];
      const v={v:1,w,a:RGC_ALK||own&&own.a||[],m:was.concat([...RGC_KEPT].filter(e=>rgcKeptDev(e[0]))).slice(-RGC_KEPT_CH).map(e=>[e[0],e[1].slice(-RGC_KEPT_N)])};
      rlfDB().then(db=>{db.transaction('kv','readwrite').objectStore('kv').put(v,'rgc:lines');}).catch(()=>{});}catch(e){}},4000);
}
/* this browser's copy, read as the game starts: by the time the Chat button shows it is there */
let rgcKeptIn=null;
setTimeout(()=>{try{rlfDB().then(db=>{const q=db.transaction('kv').objectStore('kv').get('rgc:lines');
  q.onsuccess=()=>{const v=q.result;if(v&&v.v===1&&Array.isArray(v.m)){rgcKeptIn=v;if(RGC.reg&&rgcKeptShow(RGC,RGC.reg)&&RGC.open)rgcPaint();for(const C of RGS)if(C.on)rgcKeptShow(C,C.on);try{alChatConnect();}catch(e){}}};}).catch(()=>{});}catch(e){}},0);
/* a chat about to be asked for shows what is kept of it: lines the server still has (it deletes them after 30 days) */
function rgcKeptShow(C,k){
  if(!k||C.ready||C.list.length)return false;
  let L=RGC_KEPT.get(k);
  if(!L&&rgcKeptIn&&!OBS&&!PV&&rgcKeptIn.w===rgcKeptWho()){const e=rgcKeptIn.m.find(e=>Array.isArray(e)&&e[0]===k);if(e&&Array.isArray(e[1]))L=e[1].filter(m=>m&&typeof m.id==='string'&&typeof m.x==='string'&&m.t>Date.now()-30*DAY);}
  if(!L||!L.length)return false;
  C.list=C.kept=L;C.top=L[L.length-1].t;rgcFkPre(L);return true;
}
/* an answer has come (C.list). The first, short one (rgcFeed) keeps the kept lines older than it above it until the full one
   comes, where the two meet; with a gap between them, or in a chat that short, only what the server sent stays. look: the
   chat was opened before its first answer, whose unread lines then stand under the New divider as usual */
function rgcKept(C,k,wide,look){
  const K=C.kept,L=C.list;
  if(wide)C.kept=null;
  else if(K&&L.length>=RGC_FIRST&&K[K.length-1].t>=L[0].t)C.list=K.filter(m=>m.t<L[0].t).concat(L);
  if(look&&L.length)C.markTop=Math.max(C.markTop,L[L.length-1].t);
  rgcKeep(k,C.list);
}
/* a chat was heard. Shown, it is drawn again, unless that would change nothing (rgcPaint, RGC.same); behind another tab,
   only the tabs, the head and the foot are */
function rgcPaintFor(k){
  if(!RGC.open)return;
  if(rgcTab()!==k){rgcHead();rgcTabsPaint();rgcFoot();return;}
  RGC.same=true;try{rgcPaint();}finally{RGC.same=false;}
}
/* Region's list of every region's chat: the one the pointer rests on is read ahead, once, so choosing it shows its lines */
const RGC_WARM=new Set();let rgcWarmT=0;
function rgcWarm(r){
  if(!REG_BY_ID[r]||r===RGC.reg||RGC_KEPT.has(r)||RGC_WARM.has(r)||sgSaverOn()||!rgcRoam())return;RGC_WARM.add(r);
  S.db.collection('rchat/'+r+'/chat').orderBy('t','desc').limit(RGC_FIRST).get().then(qs=>{
    if(!RGC_KEPT.has(r)&&qs.docs.length)RGC_KEPT.set(r,qs.docs.map(d=>rgcLineOf(d,false,r)).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1)));},()=>{RGC_WARM.delete(r);});
}
document.addEventListener('pointerover',e=>{const b=e.target&&e.target.closest&&e.target.closest('#rgc-cmenu [data-rgc="reg-pick"]');clearTimeout(rgcWarmT);if(b)rgcWarmT=setTimeout(()=>{try{rgcWarm(b.dataset.r);}catch(x){}},60);},{passive:true});
