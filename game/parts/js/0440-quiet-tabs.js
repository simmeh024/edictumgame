/* ───────── quiet tabs ─────────
   Every save in the region reaches every listening tab, and Firestore bills each one. A tab in the background
   for QUIET_HIDDEN, or one nobody has touched (no key, click, touch, scroll or mouse move) for QUIET_IDLE, lets
   go of connect()'s live listeners: the region's records, space, the board, moderation and staff. They are
   taken up again the moment the player is back, and Firestore then sends only what changed meanwhile (a
   listener taken up again skips the snapshot from this browser's own cache: it is what the page still shows).
   While the tab is in the background the clock (tick) and the snapshots do not redraw the page, and saves that
   only the clock would make wait too: on the player's return one tick and, if a snapshot asked for one, one
   drawing catch up. The player's own changes still save on leaving (flushNow), and the tab's title still
   counts what arrives (tabTitle). */
const QUIET={subs:[],off:false,hiddenAt:0,last:Date.now(),owe:false,renders:0};
const quietMs=(k,d)=>Math.max(1000,Number(window[k])||d);/* EDICTUM_QUIET_HIDDEN and EDICTUM_QUIET_IDLE: the tests' shorter waits */
function quietListen(q,next,err){const s={q,next,err,off:null,back:false};QUIET.subs.push(s);if(!QUIET.off)quietOn(s);}
function quietOn(s){s.off=s.q.onSnapshot(qs=>{if(s.back&&qs&&qs.fromCache)return;s.back=false;s.next(qs);},e=>{s.back=false;if(s.err)s.err(e);});}
function quietSleep(){if(QUIET.off||!QUIET.subs.length)return;QUIET.off=true;for(const s of QUIET.subs){try{if(s.off)s.off();}catch(e){}s.off=null;}}
function quietWake(){if(!QUIET.off)return;QUIET.off=false;landSince=Date.now();for(const s of QUIET.subs){s.back=true;quietOn(s);}}
/* a redraw a snapshot asks for, kept for the player's return while the tab is in the background */
function quietRender(f){if(document.hidden){QUIET.owe=true;return;}(f||render)();}
function quietPaint(){if(!S.nation||S.view==='map'){updateMapPanel();redrawMaps();if(!S.nation)updateFoundLife();}else if(!S.spyRolling)render();}
function quietCheck(){
  const now=Date.now();
  if(document.hidden){if(!QUIET.hiddenAt)QUIET.hiddenAt=now;if(now-QUIET.hiddenAt>=quietMs('EDICTUM_QUIET_HIDDEN',180000))quietSleep();}
  else if(now-QUIET.last>=quietMs('EDICTUM_QUIET_IDLE',600000))quietSleep();
}
/* back in front: the listeners again, the clock's missed work, then the drawing owed (unless the clock, or the
   first snapshot after the listeners came back, has drawn the page already) */
function quietBack(){
  QUIET.hiddenAt=0;QUIET.last=Date.now();const woke=QUIET.off;quietWake();
  const n0=QUIET.renders;try{tick();}catch(e){}
  if(!QUIET.owe)return;
  const paint=()=>{if(!QUIET.owe||document.hidden)return;QUIET.owe=false;if(QUIET.renders===n0)quietPaint();};
  if(woke)setTimeout(paint,1500);else paint();
}
render=(f=>function(){QUIET.renders++;return f.apply(this,arguments);})(render);
document.addEventListener('visibilitychange',()=>{if(document.hidden)QUIET.hiddenAt=Date.now();else quietBack();});
for(const t of ['pointerdown','pointermove','keydown','wheel','touchstart','scroll'])
  window.addEventListener(t,()=>{QUIET.last=Date.now();if(QUIET.off&&!document.hidden)quietWake();},{capture:true,passive:true});
setInterval(quietCheck,20000);

/* ───────── shared region ───────── */
/* A returning account with no copy of its nation in this browser (site data partly cleared, another browser on the
   same sign-in): its saved nation comes with connect's first read. Until then, or 10 seconds at most, the page says
   so instead of showing the founding form, which the nation would replace a moment later (staging, 2026-11-16) */
var OWN_WAIT={on:(()=>{try{const u=localStorage.getItem('edictum.uid'+LS_SUF);return !!u&&u!=='-'&&!localStorage.getItem('statehood.nation.v1'+LS_SUF);}catch(e){return false;}})()};
function ownWaitEnd(){if(!OWN_WAIT||!OWN_WAIT.on)return;OWN_WAIT.on=false;if(!S.nation)render();}
if(OWN_WAIT.on)setTimeout(ownWaitEnd,10000);
function ownWaitView(){return `<div class="found own-wait" role="status" aria-live="polite"><header class="found-head"><span class="wordmark">Edictum</span><span class="brand-sub">A nation simulator · Region of ${esc(REGION)}</span></header><p class="eyebrow">One moment</p><h1 class="display">Opening your nation…</h1><p class="lede">Fetching your nation’s latest save.</p></div>`;}
let connectEngaged=false;
async function connect(){
  /* observing needs the region's data and a sign-in (the player view an admin's account): without them, this tab goes
     back to its own nation */
  const quit=()=>{ownWaitEnd();bootDone('none');if(OBS)obsExit();if(PV)pvExit();};
  if(!window.claude||typeof window.claude.use!=='function')return quit();
  let db,user;
  try{[db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);}catch(e){return quit();}
  if(!db||!user)return quit();
  const uid=await user.id();if(!uid)return quit();
  S.db=db;S.uid=uid;raceKept();
  /* this browser's copy is a newer map's (loadLocal): the page is on its way to the new build, and reads nothing more */
  if(mapStale)return;
  S.isOwner=await user.isOwner();
  /* The account's own records are asked for here, all at once, rather than one after another below. On a reload the
     saved nation came about 2 s after this browser's copy was on screen (from Mexico, 28 Nov and 4 Dec 2026): the token,
     the regions' status, the ban and the moderator's word were four trips to Europe in a row before its read even began,
     so the copy here, older when another device saved since, showed that long. The answers are still weighed in the
     same order as before. Observing reads none of the account's own records; the player view reads the regions after
     its player (pvLoad).
     Only after the token: isOwner fetches a fresh one, and Firestore restarts its connection whenever the token changes,
     sending again every listener open at that moment. Asked beside the token, these could all be back before that
     restart, and the region's feeds below then started just in time to be cut off by it (the region suite, CI 4 Dec:
     another player missing from the Nations tab after a reload). Asked after it, they queue behind the restart. */
  const early=(ask=>({rs:PV?null:ask(()=>db.collection('regionStatus').get()),ban:PV?null:ask(()=>db.doc('bans/'+uid).get()),
    mod:OBS||PV?null:ask(()=>db.doc('mod/'+uid).get()),me:OBS||PV?null:ask(()=>db.doc('nations/'+uid).get())}))(f=>{const q=Promise.resolve().then(f);q.catch(()=>{});return q;});
  S.isMod=!S.isOwner&&typeof user.isMod==='function'&&await user.isMod();
  /* a moderator an admin has given the bug desk (docs/bug-desk.md, part 3) */
  S.isDesk=!!S.isMod&&typeof user.isDesk==='function'&&await user.isDesk();
  S.isAmb=!S.isOwner&&!S.isMod&&typeof user.isAmb==='function'&&await user.isAmb();
  /* the Forbidden Reach role (the claim fr on the same token: no read here; the Forbidden Reach section) */
  S.frRole=!PV&&typeof user.frRole==='function'&&await user.frRole();
  /* a Forbidden Reach Veteran (the claim frv on the same token; part 0, PR 18): their real nation wears the badge */
  S.frVet=!PV&&!FR_IN&&typeof user.frVet==='function'&&await user.frVet();
  /* and in the Reach itself: whether this tab is the holder's test account there (the claim frt), and whether that
     account is an admin's own, which has the Reach's own tools there and nowhere else (fra; part 0, PR 6) */
  S.frIn=FR_IN&&typeof user.frIn==='function'&&await user.frIn();
  S.frAdmin=!!S.frIn&&typeof user.frAdmin==='function'&&await user.frAdmin();
  /* a look its player allowed: the server says so first (lookStart), and it shows no staff tool */
  if(PV&&PV.look){if(!(await lookStart(db,uid)))return;}
  else if(PV&&!S.isOwner)return quit();
  if(PV){S.uid=PV.uid;try{if(!(await pvLoad(db)))return;}catch(e){S.pvErr=e&&e.message||'unknown';render();return;}}
  await regionControls(early.rs);
  try{S.google=typeof user.google==='function'?!!(await user.google()):false;}catch(e){S.google=false;}
  const can=await user.can('data.write');
  S.mode=OBS||PV||can===false?'readonly':'world';
  publishSync();
  /* The chat asks for its lines now, with the account's own records still on their way, rather than once the game has
     connected (chat load speed, option 2, 13 Dec 2026): its listeners go out before the region's feeds below, the
     largest of which (every nation of the region) used to come first on the same connection. A page with no nation yet
     waits, as before, for the read below (connect ends with rgcConnect). */
  try{rgcConnect();}catch(e){}
  /* and the player's alliance with them: the region's alliances, and at once the channel of the one this browser
     knows it was in (28 Dec 2026, 2026-12-28-chat-instant.js). They came after the region's feeds, seconds later. */
  try{alConnect();alChatConnect();}catch(e){}
  if(OBS){obsConnected();render();}
  /* a moderator's word comes first: a banned account saves nothing, and a removed nation's copy in this
     browser goes rather than being uploaded again */
  if(!PV)try{const b=await(early.ban||db.doc('bans/'+uid).get());if(b.exists){S.banned=b.data()||{};S.mode='readonly';banNotice();}}catch(e){}
  /* observing, the account's own nation is left alone: it is neither fetched, merged nor followed to its region */
  if(!OBS&&!PV)try{const m=await(early.mod||db.doc('mod/'+uid).get()),v=m.exists?m.data():null;if(v&&v.removed&&S.nation&&(S.nation.founded||0)<v.removed&&!modMoved(v,S.nation))modRemoved(v);if(v&&v.rp&&!S.nation)S.rpw=v.rp;}catch(e){}
  if(!OBS&&!PV)try{
    const snap=await(early.me||db.doc('nations/'+uid).get());
    saveChecked=true;saveFailed=false;
    const rawMe=snap.exists?snap.data():null;
    /* an account with a nation on the server is a player, whatever this browser kept: its feeds start (a returning
       sign-in without a local copy, or one held on the maintenance page, must hear the region as it changes) */
    if(rawMe&&!hmEngaged)setTimeout(hmEngage,0);
    /* saved on a newer map (another device on the new build): never normalised here, nor this page's copy sent over it */
    if(mapAhead(rawMe)){mapStaleStop();return;}
    if(rawMe&&typeof rawMe.reg==='string'&&REG_BY_ID[rawMe.reg]&&rawMe.reg!==REG.id&&(!S.nation||saveRev(rawMe)>saveRev(S.nation)||(saveRev(rawMe)===saveRev(S.nation)&&(rawMe.updatedAt||0)>=(S.nation.updatedAt||0)))){if(S.nation)keepUnsaved(S.nation);regionReload(rawMe);return;}
    const remote=rawMe?normalize(rawMe):null;
    /* the record is this page's own save (sentLog), or a save of this page is still on its way: then it is not another
       device's. A first read that comes after a save whose answer was lost (CI, PR #649 on 30 Nov 2026: the read came
       18 s late, after the founding's first save had landed) took it for one, set the settled nation aside and loaded
       the record from before it settled. The page keeps its copy and the save settles it, as when the read comes first:
       the save lands (writeRemote, landed), or a later one is refused and replayed onto it (rebaseActs) */
    const ownRead=!!(remote&&S.nation&&(remoteBusy||sentLog.some(x=>x.t===remote.updatedAt)));
    /* changes a page of an older map left unsaved (localOld) are not sent: the server refuses that page's saves (newer_map,
       functions/civic.js) and it reloads for this build, which would otherwise send them, land claimed on a map without
       the nations the new build had saved among them (Tela tyhate, 4 Dec 2026: mapPeerStale). They are set aside like a
       copy another device's save overtook. So is what a page of an older build left over a newer build's save (buildOf):
       it lacks what that page did not know (Nilfgaard, 24 Dec 2026: 49 buildings, 33 claims). */
    const oldBuild=!!(remote&&S.nation&&buildOf(S.nation)<buildOf(rawMe));
    const oldDirty=!!(remote&&!ownRead&&(localOld||oldBuild)&&S.nation&&S.nation._dirty);
    /* a newer save, and changes here whose list this browser kept (actsTake) or this page made: replayed onto it. Its own
       save (ownRead) holds whatever came before the list */
    const replay=!!(remote&&!oldDirty&&!remoteBusy&&S.mode==='world'&&S.nation&&S.nation._dirty&&(ownRead||!carried&&!ownActsBroken)&&savedAfter(remote,S.nation));
    if(remote&&!ownRead&&!replay&&(oldBuild||oldDirty||!S.nation||savedAfter(remote,S.nation)||saveRev(remote)===saveRev(S.nation)&&!S.nation._dirty&&remote.updatedAt>=S.nation.updatedAt)){
      if(S.nation&&S.nation._dirty){const kept=keepUnsaved(S.nation);toast((oldDirty?'Edictum was updated before your last changes were saved, so your nation is as it was last saved.':'Another device saved your nation while you were away. The latest save has been loaded.')+(kept?' Your unsaved copy is in your account menu.':' This browser had no room left to keep a copy of your unsaved changes.'));}
      S.nation=remote;saveLocal(remote);carried=false;}
    /* carried stays as the start found it: a change made since the page opened is in its list, whatever came before it */
    else if(S.nation&&S.mode==='world'){S.nation.bv=SAVE_BV;carried=carried&&!!S.nation._dirty;if(replay)replaySoon();else queueRemote();}
  }catch(e){saveFailed=true;
    /* the first read failed: an earlier visit's unsent changes still go, and a newer save read later does not
       silently replace them (syncOwnNation) */
    if(S.nation&&S.nation._dirty&&S.mode==='world')queueRemote();}
  ownWaitEnd();
  publishSync();
  /* the nation's own save is read (or could not be): what waits for it may be put in now (ppvApply), and its figures are drawn plainly from the render at the end of connect, in the same turn (start-up truth) */bootDone('ready');
  S.ownIn=true;
  /* in the Reach with no test nation yet: the Ministry founds it from the particulars this tab carried in, and no
     founding page is shown (the Forbidden Reach section, frFoundNow; part 0, PR 7) */
  if(FR_IN&&!S.nation&&!OBS&&!PV)try{frFoundNow();}catch(e){console.warn('the Reach could not found the test nation',e);}
  civicRefresh();
  /* Three listeners: this region's nations in full; every region's Moon, Mars and belt data (space/,
     only nations that have any; live only in a tab that plays there, see the space feed below); this region's board. Nothing else of other regions is downloaded:
     the World page counts and lists them on demand (RSTAT). With moderation and staff they go quiet in a
     tab in the background or left alone (quietListen); their redraws wait for the player (quietRender). */
  /* A visitor who has not founded yet, and has not touched the page, only looks at the front page: most never go
     further. For them each feed is read once (get), and the live listeners start at their first tap, click or key
     (when founding needs the latest region) or at once for a player with a nation, an admin observing, or a tab
     already used. Saves every passing visitor's phone the region's live traffic, and Firestore its updates. */
  /* Since the front page has figures of its own (home/live, 20 Nov 2026), such a visitor reads none of these at all: the
     feeds wait, and start at the first click or focus outside the front page's showcase (hmEngage), which founding
     itself makes; founding then waits for the region (found, below). */
  const lazyFeeds=[],lazyOnce=[];let engaged=!!S.nation||!!OBS||connectEngaged||hmEngaged;if(engaged){hmEngaged=true;rctrlListen();}
  const listen=(q,next,err)=>{if(engaged)return quietListen(q,next,err);lazyFeeds.push([q,next,err]);};
  /* and the region read once at the same moment, straight from the server (landKick): a live feed's first news can be
     slow or stall (the core suite, 13 Nov 2026), and the region must be known for founding, settling and its pages */
  const engage=()=>{connectEngaged=true;if(engaged)return;engaged=true;for(const [q,nx,er] of lazyFeeds.splice(0))quietListen(q,nx,er);for(const f of lazyOnce.splice(0))f();setTimeout(()=>{try{if(typeof landKick==='function'){landKickAt=Date.now();landKick();}}catch(e){}},0);};
  engageNow=engage;
  let regQS=null,spQS=null,hadMine=false;S.mod=S.mod||{};
  const hidden=id=>!!(S.mod[id]&&S.mod[id].hidden)&&id!==S.uid;
  /* Before founding, with no map on screen, the front page only shows the region's counts: every save in the
     region used to rebuild the whole region (normalising every nation) and redraw the panel at once, a steady
     load on a phone left on the front page. There the rebuild waits and gathers: at most one per SHARED_FRONT. */
  const SHARED_FRONT=15000;let sharedT=0,sharedAt=0;
  const shared=()=>{
    if(S.nation&&!engaged)setTimeout(hmEngage,0);
    if(!regQS||!spQS)return;
    if(S.nation||S.view==='map'||OBS||!sharedAt){sharedAt=Date.now();if(sharedT){clearTimeout(sharedT);sharedT=0;}sharedTimed();return;}
    if(!sharedT)sharedT=setTimeout(()=>{sharedT=0;sharedAt=Date.now();sharedTimed();},Math.max(0,SHARED_FRONT-(Date.now()-sharedAt)));
  };
  /* anything the visitor does (a key, a tap) catches up at once, so founding and naming check the latest region */
  for(const t of ['pointerdown','keydown'])window.addEventListener(t,()=>{if(sharedT){clearTimeout(sharedT);sharedT=0;sharedAt=Date.now();sharedTimed();}},{capture:true,passive:true});
  const sharedNow=()=>{
    if(S.nation&&!engaged)setTimeout(hmEngage,0);
    const w={},all={},now0=Date.now(),seen=new Set(),spSeen=new Set();rcBegin(now0);
    for(const d of spQS.docs){if(hidden(d.id))continue;spSeen.add(d.id);
      const e=rcSpace(d,raw=>{if(!raw||!REG_BY_ID[raw.reg])return null;const a={reg:raw.reg,name:String(raw.name||'').slice(0,40),pop:0,t:Number(raw.updatedAt)||0};spKeep(a,raw);return a;});
      if(e)all[d.id]=e;}
    let mineHere=false;const hw={};
    /* a hidden nation leaves the region's records but keeps its land (HIDN), unless it has fallen dormant */
    /* A record saved on a newer map (mapAhead) is never read with this page's: its own nation's stops this page, which
       reloads for the new build (mapStaleStop); another nation's is left out of the map and the region until then, and
       the adapter asks at once whether a new build is out (src/shim.js, checkVersion: the server's word, not a record's) */
    let ahead=false;
    /* each record decoded, normalised and audited only when its version moved (rcDoc, Initium Maxima idea 5) */
    for(const d of regQS.docs){const id=d.id,hid=hidden(id);seen.add(id);
      const c=rcDoc(d,hid,(raw,xd)=>{const c={reg:raw.reg,ahead:false,n:null,a:null};if(raw.reg!==REG.id)return c;c.ahead=mapAhead(raw);
        if(!hid)spKeep(c.a={reg:REG.id,name:String(raw.name||'').slice(0,40),pop:Number(raw.pop)||0,t:Number(raw.updatedAt)||0},raw);
        if(!c.ahead){const n=normalize(xd?nxJoin(raw,xd):raw);if(n){FADE_ID.set(n,id);auditNation(n,raw,id,Date.now(),hid?false:undefined);c.n=n;}}
        return c;});
      if(c.reg!==REG.id)continue;
      if(hid){if(id===S.uid)mineHere=true;if(c.ahead){ahead=true;continue;}if(c.n&&!isDormant(c.n))hw[id]=c.n;continue;}
      all[id]=c.a;
      if(id===S.uid)mineHere=true;
      if(c.ahead){if(id===S.uid&&!OBS&&!PV)mapStaleStop();else ahead=true;continue;}
      if(c.n)w[id]=c.n;}
    rcEnd(seen,spSeen);
    mapPeerAhead=ahead?(mapPeerAhead||Date.now()):0;
    if(ahead&&!mapStale&&window.__edictum&&typeof window.__edictum.checkVersion==='function')window.__edictum.checkVersion();
    /* this record left the region from another device: follow it there */
    if(!OBS&&!PV&&hadMine&&!mineHere&&S.nation&&!S.moving)db.doc('nations/'+uid).get().then(s=>{const raw=s.exists?s.data():null;
      if(raw&&typeof raw.reg==='string'&&REG_BY_ID[raw.reg]&&raw.reg!==REG.id&&savedAfter(raw,S.nation)){ownLatest=raw;syncOwnNation();}},()=>{});
    hadMine=mineHere;
    dormSift(w,all);
    /* nothing changed (a space save elsewhere, a server's confirmation, a moderation note): the same objects stay, so
       whatever is remembered for them stays good (rcSame) */
    const w0=S.world,h0=HIDN.w;
    S.worldAll=rcSame(all,S.worldAll)?S.worldAll:all;
    S.world=rcSame(w,S.world)?S.world:w;HIDN.w=rcSame(hw,HIDN.w)?HIDN.w:hw;
    /* a nation that came or went: an open search lists the region as it is now */
    if(NAVU.qj&&Object.keys(w0||{}).length!==Object.keys(S.world).length)setTimeout(navQjAgain,0);
    /* the region's nations are in (from the server, or this browser's copy of them, which Firestore only shows when it
       holds some: a listener is not told when the server merely confirms that copy), not the empty stand-in for an
       error: settling and claiming may go ahead (landWait) */
    if(regQS!==none&&(regQS.fromCache===false||regQS.docs.length>0)&&!worldHeardAt){worldHeardAt=Date.now();setTimeout(landTick,0);}
    if(regQS!==none&&!regQS.fromCache)worldSureAt=Date.now();
    /* saved from another device: the region has only its shared half, so load it whole */
    if(PV){if(w[S.uid]&&(w[S.uid].updatedAt||0)>(S.nation&&S.nation.updatedAt||0))pvLoad(S.db).catch(()=>{});}else{ownLatest=w[S.uid]||ownLatest;syncOwnNation();}
    /* the map: held while it moves, grouped, and only when it shows (mapSaves) */
    if(!S.nation||S.view==='map')mapSaves(w0,h0);
    else if((['region','census','visit','nation','diplomacy','trade'].includes(S.view)||S.view==='exchange'&&cuWorldMoved()||S.view==='community'&&cbOfferLive())&&!S.spyRolling)quietRender();
  };
  /* how long a rebuild of the region takes on players' devices, sampled (Initium Maxima idea 2; src/shim.js, regionTrace) */
  const sharedTimed=()=>{const t0=performance.now();sharedNow();try{const E=window.__edictum;if(E&&typeof E.regionTrace==='function')E.regionTrace(t0,performance.now()-t0,regQS&&regQS.docs?regQS.docs.length:0,FR_IN?'test':'real');}catch(e){}};
  reshare=shared;
  const none={docs:[]};
  /* the region's sieges first (a few dozen small records): its falls decide which nations stand on its map, and they came
     seconds after the nations, which meanwhile showed the fallen standing (19 Dec 2026; wrKept has the last list till then) */
  try{wrConnect();}catch(e){}
  listen(db.collection('nations').where('reg','==',REG.id).as('region.nations'),qs=>{regQS=qs;if(!qs.fromCache)regionHeardAt=Date.now();shared();},()=>{regQS=regQS||none;shared();});
  /* The space feed (Operation Initium Maxima, 11 December 2026). The Moon, Mars and the belt are one world for every
     region, so a tab that plays there listens to every space record, as before. Any other tab (no colony, outpost or
     voyage, the Space page not open to it, not on it, not observing: spaceNeed) reads them once, without making its
     region wait for them: the Dispatch's firsts and the like still have them, but a save in space anywhere in the
     world no longer sends every such tab an update and a rebuild of its region. It goes live the moment it needs the
     space world (spaceFeedCheck, at a redraw or the clock). */
  let spLive=false;spaceFeed=null;
  const spaceLive=()=>{if(spLive)return;spLive=true;listen(db.collection('space').as('space.records'),qs=>{spQS=qs;shared();},()=>{spQS=spQS||none;shared();});};
  if(spaceNeed())spaceLive();
  else{spaceFeed=spaceLive;spQS=none;const once=()=>db.collection('space').get().then(qs=>{if(!spLive&&qs&&qs.docs){spQS=qs;shared();}},()=>{});if(engaged)once();else lazyOnce.push(once);}
  /* the region read once more, straight from the server, for settling and claiming (landWait) when its feed has not
     delivered a while after start: a feed that stalls (seen in the core suite on 13 Nov 2026) left a new nation's
     capital waiting for good. The space feed, if it has not come either, counts as empty until it does. */
  landKick=()=>db.collection('nations').where('reg','==',REG.id).get().then(qs=>{if(!qs)return;regQS=qs;if(!qs.fromCache)regionHeardAt=Date.now();if(!spQS)spQS=none;shared();},()=>{});
  let boardQS=none;
  const board=()=>{
    const r={};
    for(const d of boardQS.docs){const p=d.data(),team=!!p&&p.of===true;if(!p||!p.a||typeof p.x!=='string'||!team&&hidden(p.a))continue;
      (r[p.a]||(r[p.a]={posts:[]})).posts.push({id:p.id,t:Number(p.t)||0,x:p.x.slice(0,400),r:REG.id,...(typeof p.re==='string'&&p.re?{re:p.re}:{}),...(p.rv&&typeof p.rv==='object'?{rv:p.rv}:{}),...(team?{of:true,nm:String(p.nm||'Edictum team').slice(0,80),rl:String(p.rl||'').slice(0,60)}:{})});}
    S.rmb=r;
    if(S.view==='region')quietRender();
  };
  listen(db.collection('boards/'+REG.id+'/posts').orderBy('t','desc').limit(60).as('board.region'),qs=>{boardQS=qs;board();},()=>{});
  listen(db.collection('mod').as('staff.mods'),qs=>{
    const m={};for(const d of qs.docs){const v=d.data();if(v&&(v.hidden||v.removed))m[d.id]={hidden:!!v.hidden,rename:!!v.rename,removed:Number(v.removed)||0,...(typeof v.rp==='string'?{rp:v.rp}:{}),note:String(v.note||'').slice(0,300),name:String(v.name||'').slice(0,80),t:Number(v.t)||0};}
    S.mod=m;modNotice();shared();board();
    if(S.isOwner&&['admin','admin-hidden'].includes(S.view))quietRender();
  },()=>{});
  if(S.google)setTimeout(glCheck,3000);
  /* Edictum staff: an admin's page marks its player in staff/ (the rules let only an admin write their own),
     and clears the mark once the right is gone */
  listen(db.collection('staff').as('staff.roles'),qs=>{
    const st=new Set(qs.docs.map(d=>d.id));S.staff=st;S.staffMod=new Set(qs.docs.filter(d=>(d.data()||{}).m===true).map(d=>d.id));
    if(PV&&PV.look);
    else if(S.isOwner&&!st.has(uid))db.doc('staff/'+uid).set({t:Date.now()}).catch(()=>{});
    else if(S.isMod&&!S.staffMod.has(uid))db.doc('staff/'+uid).set({t:Date.now(),m:true}).catch(()=>{});
    else if(!S.isOwner&&!S.isMod&&st.has(uid))db.doc('staff/'+uid).delete().catch(()=>{});
    if(['nation','visit','region','messages','community','staff'].includes(S.view))quietRender();
  },()=>{});
  /* Edictum Ambassadors (functions/admin.js, setAmb): only the server writes the list, and every player reads it for
     the blue Ambassador pill on the nation card and in the chats */
  listen(db.collection('ambassadors').as('staff.ambassadors'),qs=>{
    S.ambs=new Set(qs.docs.map(d=>d.id));
    if(['nation','visit','region','messages','admin-players','community','staff'].includes(S.view))quietRender();
    try{rgcPaint();}catch(e){}
  },()=>{});
  /* Wiki Administrators (functions/admin.js, setWiki): a title with no power, read by every player for the silver
     Wiki Administrator pill on the nation card, in the chats and on the Community Board */
  listen(db.collection('wikiAdmins').as('staff.wiki'),qs=>{
    S.wikis=new Set(qs.docs.map(d=>d.id));
    if(['nation','visit','region','messages','admin-players','community','staff'].includes(S.view))quietRender();
    try{rgcPaint();}catch(e){}
  },()=>{});
  /* commended nations (functions/ambassador.js, ambCommend): an ambassador named them, and the mark stays on the
     card until `until`. Only the server writes the list, and every player reads it. */
  listen(db.collection('commended').as('region.commended'),qs=>{
    const now=Date.now(),m=new Map();
    for(const d of qs.docs){const v=d.data()||{};if(Number(v.until)>now)m.set(d.id,{x:String(v.x||'').slice(0,200),nm:String(v.nm||'').slice(0,80),until:Number(v.until)||0});}
    S.cred=m;
    if(['nation','visit','region'].includes(S.view))quietRender();
  },()=>{});
  if((S.isOwner||S.isMod||S.isAmb)&&!PV)admTzListen(db,uid);
  render();
}
/* The region's listener is how this page hears of a save from another device, and on a phone it can go quiet
   without an error (a connection that died while the phone slept). So while the player is here, unless that
   listener has brought news from the server in the last OWN_CHECK, the page asks the server for its nation's
   revision alone (src/shim.js, revision) at most every OWN_CHECK and on changing page, and loads a save it missed. */
const OWN_CHECK=Math.max(1000,Number(window.EDICTUM_OWN_CHECK)||60000);let ownCheckAt=0,regionHeardAt=0,worldHeardAt=0;
/* Whether the server has given this page the region's nations since t. What is settled once from their records (who hosts
   the Games, whose sponsor offer was the biggest) waits for that: a visit starts from this browser's older copy of them,
   or from none, and until 28 December 2026 a lost bid was then settled as won, for good, with its materials or its gold
   bars gone. ask: read them again when nothing has come for ten seconds, once a minute at most (the listener is not told
   when the server merely confirms the copy this browser had). */
const SINCE_WAIT=10e3,SINCE_AGAIN=60e3;let sinceAsk=0;
function regionSince(t,ask){
  if(S.mode!=='world'||regionHeardAt>=t)return true;
  const now=Date.now();
  if(ask&&typeof landKick==='function'){if(now-sinceAsk>SINCE_AGAIN*3)sinceAsk=now-SINCE_AGAIN+SINCE_WAIT;else if(now-sinceAsk>=SINCE_AGAIN){sinceAsk=now;landKick();}}
  return false;
}
/* What ends something for good because of the other nations' records (a capital taken off the map, a land deal called off)
   is judged twice: only when it still holds on a list of them the server gave after it was first seen. A page opens on this
   browser's copy of the region, and a tab comes back to its own: on 31 December 2026 a claim its nation had long given up,
   on the map for 1.4 seconds, was enough to call a good land deal off. The list is asked for at once. */
const SURE={};
function sureOf(key,on,now){
  if(!on){delete SURE[key];return false;}
  if(!SURE[key]){SURE[key]=now;if(S.mode==='world'&&typeof landKick==='function'&&now-sinceAsk>=SINCE_AGAIN){sinceAsk=now;landKick();}}
  return regionSince(SURE[key],true);
}
/* The server's own list of the region's nations is on the map, as of this visit: since the page opened, or since it took its
   listeners up again after a quiet spell (quietWake). What the game does for a player by itself waits for it: land credits
   spent automatically, and what an absence has done (the days without new attacks, war weariness). worldHeardAt is not
   enough: it is set by this browser's copy of the region too, however old. On 1 January 2027 a player came back after 24
   days, and in its first seconds the game claimed 240 hexes that had been free in that copy, all of them other nations'
   since; and it saw none of the 101 hexes lost meanwhile, so the days without new attacks never came. The sieges as well
   (wrHeard), unless they cannot be read. ask: read the region again when nothing has come for ten seconds (regionSince) */
let worldSureAt=0,landSince=1;
function landSure(ask){
  if(S.mode!=='world')return true;
  if(QUIET.off)return false;
  return regionSince(landSince,ask)&&worldSureAt>=landSince&&(wrHeard()||!!WR.err);
}
async function ownCheck(){
  if(S.mode!=='world'||!S.db||!S.uid||!S.nation||document.hidden||QUIET.off||ownSyncBusy||remoteBusy||remoteDirty||conflictPending)return;
  const now=Date.now();if(now-ownCheckAt<OWN_CHECK||now-regionHeardAt<OWN_CHECK)return;
  const ref=S.db.doc('nations/'+S.uid);if(typeof ref.revision!=='function')return;
  ownCheckAt=now;
  try{const r=await ref.revision();if(r&&r.rev>saveRev(S.nation))syncOwnNation(true);}catch(e){/* asked again next time */}
}
setInterval(ownCheck,5000);
go=(f=>function(){const r=f.apply(this,arguments);ownCheck();return r;})(go);

/* ───────── land only on a known map (2026-11-12) ─────────
   Settling and claiming read the other nations' land. A page that has not yet heard its region from the server, or
   that plays in this browser only because the server could not be reached (src/stub.js and src/shim.js: a slow
   start, a failed sign-in), has none of it on its map: a capital chosen there could come down on another nation's
   land once the game got through, as Neverfall's did on Eternia's. landWait() says what settling and claiming wait
   for: '' (nothing), 'wait' (the region is still loading: a chosen spot is kept and settled once it is in) or 'off'
   (this browser only: reload when the connection is better). A game with no server at all (no Firebase configuration)
   keeps its own map, as before, and so does one on this computer (development and the tests, which play offline on
   purpose; EDICTUM_LAND_STRICT gives them the live site's rule). */
const LAND_LOCAL='there is no Firebase configuration',LAND_DEV=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&!window.EDICTUM_LAND_STRICT;
/* Online, the wait is bounded: after LAND_KICK_MS the region is read again directly (landKick, in connect), and after
   LAND_WAIT_MS settling and claiming go ahead on what the page has. A capital that comes down on land claimed first is
   still taken off the map and its player asked to move (capWrong, capLift); a region that never arrives must not keep
   a new player from placing one at all. */
const LAND_KICK_MS=5000,LAND_WAIT_MS=Math.max(1000,Number(window.EDICTUM_LAND_WAIT_MS)||20000);
let landKick=null,landWaitFrom=0,landKickAt=0;
function landWait(){
  if(OBS||PV)return '';
  const w=landWaitWhy();if(w!=='wait')return w;
  /* every wait is bounded, the region's as much as the start-up's (connect still under way after the sign-in: seen in the
     core suite on CI, 13 Nov 2026); only 'off', a game the server never reached, waits for a reload */
  const now=Date.now();if(!landWaitFrom)landWaitFrom=now;
  if(now-landWaitFrom<LAND_WAIT_MS)return 'wait';
  if(landWaitFrom>0){landWaitFrom=-1;console.warn('[edictum] The region did not load; settling and claiming go ahead without it.');}
  return '';
}
/* The region's falls as well as its nations (19 Dec 2026): until the sieges are in (wrHeard), territory() leaves every
   nation whose capital fell on the map with its old capital and claims, and those earlier claims cancel the player's own.
   Eternia's map offered 105 land credits for a few seconds where it had 18. */
function landWaitWhy(){
  if(S.mode==='world')return mapPeerStale()?'stale':worldHeardAt&&wrHeard()?'':'wait';
  if(S.mode!=='local')return '';
  const E=window.__edictum;if(!E||typeof E!=='object')return '';
  if(E.off)return E.why===LAND_LOCAL||LAND_DEV?'':'off';
  return 'wait';
}
/* ── a page older than its region's records (5 Dec 2026) ──
   A record saved on a newer map is left out of this page's map (mapAhead, the region's listener), so its land looks free
   here. On 4 Dec 2026 The Wandering Isles was the first nation of Meridian saved on map 6, and in the same second a tab
   of Tela tyhate still on map 5 lost it from its map, and its land office spent 169 credits on the land it had held: 13
   hexes The Wandering Isles had conquered went to Tela, a claim holding against a conquest. While such a record is in
   the region, nothing is settled or claimed here ('stale') if the server's version.json says a newer build is out, or
   for MAP_PEER_ASK_MS while that is asked; the page reloads for the new build once the player is not busy (src/shim.js,
   checkVersion, buildState). The server's word decides, not the record's: a player who writes a high map version into
   their own record leaves only the others' maps, and holds up nobody's claims for longer than the question takes. The
   save permit refuses an older map's save as well (functions/civic.js, saveInput). */
var mapPeerAhead=0,MAP_PEER_ASK_MS=60000;
function mapPeerStale(){
  if(!mapPeerAhead)return false;
  const E=window.__edictum,b=E&&typeof E.buildState==='function'?E.buildState():'same';
  return b==='new'||b===''&&Date.now()-mapPeerAhead<MAP_PEER_ASK_MS;
}
function landWaitMsg(){return `One moment: the map of ${REGION} is still loading the other nations’ land.`;}
function landOffMsg(){return `Your game can’t reach the other players just now, so it can’t see whose land is whose. Reload the page when your connection is better to place your capital or claim land.`;}
function landStaleMsg(){return `Edictum has been updated and nations of ${REGION} already play the new version, so this page can’t see all of their land. Reload the page to place your capital or claim land.`;}
function landMsg(w){return w==='wait'?landWaitMsg():w==='stale'?landStaleMsg():landOffMsg();}
/* the spot chosen while the region loaded, settled once it is in (if it is still free). One of the founding edict's
   places (S.landQk: by the sea, on farmland, in the hills) was found on a map without the others' land: if it turns out
   taken, the advisors' place of the same kind on the map now takes its place (seen in the core suite, 13 Nov 2026: the
   capital never went up). A place picked by hand is only ever told it is taken. */
function landQueued(){
  const c=S.landQ,n=S.nation,k=S.landQk;if(c==null||landWait())return;S.landQ=null;S.landQk=null;
  if(!n||cellOf(n.loc)>=0)return;
  const T=territory();let at=c,p=pickProblem(c,T);
  if(p&&k!=null){const c2=fdSites(n,T)[k];if(c2>=0&&!pickProblem(c2,T)){at=c2;p='';}}
  if(p){S.mapMsg=p;toast(`${n.capital} could not go up where you chose. ${p} Choose another place on the Map page.`);render();return;}
  S.mapPick=at;S.mapMsg='';settle();
}
/* This nation's capital stands on land another nation had claimed first (capWrong in territory(): the map leaves it
   off already). Its game takes the nation off the map for good, so the land is free again for everyone (cities,
   claims and conquests go; the capital's buildings are packed to go up again, half the materials of any other
   building come back, and every land credit spent is free to spend again), and asks the player, in plain words,
   to settle again: free, as settling always is. n.rsx keeps who and when until the capital stands again.
   Only once the region's falls are in as well (wrHeard, 19 Dec 2026): before, a nation whose capital fell still stands
   on the map with its claims, and a capital since moved onto land it had claimed would read as standing on it. And only
   when the server's own list of nations says so too (sureOf): this browser's copy may still have a claim long given up. */
let capLiftAt=0;
function capLift(){
  const n0=S.nation;if(!n0||n0.npc||OBS||PV||tabPassive||S.moving||S.mode!=='world'||!worldHeardAt||!wrHeard()||regBlocked())return false;
  if(cellOf(n0.loc)<0)return false;
  const T=territory(),y=T.wrong&&T.wrong.get(myId()),now=Date.now();
  if(!sureOf('cap',!!y,now)||now-capLiftAt<10000)return false;capLiftAt=now;
  let P;try{P=movePlan(n0);}catch(e){P={back:{},cap:null};}
  const n=clone(n0),st=stockNow(n0,now);
  for(const r of RES)st[r]=stockLimit(n0,r,(st[r]||0)+(P.back[r]||0),st[r]);
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  if(P.cap){const o=clone(P.cap);delete o.c;n.mvCap=o;}
  const cap=cellOf(n0.loc);
  n.cities=[];n.loc=null;n.claims=[];n.conq=[];n.bx=[];n.rec=[];n.isl=[];n.isx=[];delete n.isw;n.cv=MAP_VER;delete n.mapPlan;
  n.rsx={t:now,c:cap,by:String(y.n.name||'').slice(0,40)};
  commit(n);
  S.mapPick=null;S.mapSel=null;S.landQ=null;S.mapMsg='';
  capNote();render();
  return true;
}
function landTick(){
  if(OBS||PV||tabPassive)return;
  /* the region still not in a while after start: read it again directly, at most every LAND_KICK_MS */
  try{const now=Date.now();if(S.mode==='world'&&!worldHeardAt&&landKick&&landWaitFrom>0&&now-landWaitFrom>=LAND_KICK_MS&&now-landKickAt>=LAND_KICK_MS){landKickAt=now;landKick();}}catch(e){}
  try{landQueued();}catch(e){}try{capLift();}catch(e){}
}
setInterval(landTick,1500);
NORM_HOOKS.push((n,d)=>{
  const r=d&&d.rsx;if(!r||typeof r!=='object'||typeof r.t!=='number'||!isFinite(r.t))return;
  n.rsx={t:Math.round(r.t),c:Number.isInteger(r.c)?r.c:-1,by:typeof r.by==='string'?r.by.replace(/[\u0000-\u001f<>]/g,'').slice(0,40):''};
});
COMMIT_HOOKS.push(n=>{if(n&&n.rsx&&cellOf(n.loc)>=0)delete n.rsx;});
/* the note, in plain words: once when the capital is lifted, again from the map */
const CPL_SEEN='edictum.rsx.seen';
function capNoteHTML(){
  const n=S.nation,r=n.rsx||{},cap=esc(n.capital),by=esc(r.by||'another nation');
  return `<div class="dwb-in"><p class="eyebrow">Office of land and borders</p>
    <h2 id="cpl-h" tabindex="-1">Please choose a new home for ${cap}</h2>
    <p class="dwb-lede">When you started, your game could not connect to the other players, so it showed you a map without their land. Without knowing it, you put ${cap} on land that ${by} had already claimed.</p>
    <p>So that nobody’s land is taken by mistake, ${esc(n.name)} has left the map until ${cap} stands somewhere free. Nothing else is lost: your people, laws and treasury are as they were, ${cap}’s buildings go up again wherever you settle, and every land credit you spent is yours to spend again.</p>
    <p>Choose a new place for ${cap} on the map. Settling costs nothing.</p>
    <div class="row"><button class="btn" data-act="cpl-map">Choose a new place</button></div></div>`;
}
let capNoteT=0;
function capNote(){
  const n=S.nation;if(OBS||!n||!n.rsx||cellOf(n.loc)>=0)return false;
  /* never on top of another dialog (a guest's recovery code, say): it waits until that one is closed */
  clearTimeout(capNoteT);
  if(admHere()||[...document.querySelectorAll('dialog[open]')].some(d=>d.id!=='cap-lift')){capNoteT=setTimeout(capNote,1000);return false;}
  try{localStorage.setItem(CPL_SEEN,String(n.rsx.t));}catch(e){}
  let d=document.getElementById('cap-lift');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return false;
  d.id='cap-lift';d.className='dwb';d.setAttribute('aria-labelledby','cpl-h');d.innerHTML=capNoteHTML();
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});
  d.addEventListener('click',ev=>{if(ev.target===d)d.close();});
  d.showModal();try{d.querySelector('#cpl-h').focus({preventScroll:true});}catch(err){}
  return true;
}
/* a later visit before it settles again: the note once more, if this browser has not shown it */
setTimeout(()=>{const n=S.nation;if(!n||!n.rsx||cellOf(n.loc)>=0)return;let seen='';try{seen=localStorage.getItem(CPL_SEEN)||'';}catch(e){}if(seen!==String(n.rsx.t))capNote();},2500);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='cpl-map'){const d=document.getElementById('cap-lift');if(d)d.close();if(S.view!=='map')go('map');return;}
  if(a==='cpl-why'){capNote();return;}
});
/* the map's panel, while the capital waits: why it had to move, and what settling waits for */
mapPanel=(f=>function(){
  const h=f.apply(this,arguments),n=S.nation;if(OBS||!n||cellOf(n.loc)>=0)return h;
  const w=landWait(),why=n.rsx?`<div class="dwb-again cpl-again"><p class="hint">${esc(n.capital)} had to move: it stood on land ${esc(n.rsx.by||'another nation')} had claimed first. Choose a new place; settling costs nothing.</p><button class="btn ghost small-btn" data-act="cpl-why">What happened?</button></div>`:'';
  return h+why+(w&&!S.mapMsg?`<p class="hint land-wait" role="status">${landMsg(w)}</p>`:'');
})(mapPanel);
/* offline, the quick places for a new capital give way to why they wait (they were found on a map without the others) */
fdChoices=(f=>function(n,cls){const lw=landWait();return lw==='off'||lw==='stale'?`<p class="hint land-wait fd-off" role="status">${landMsg(lw)}</p>`:f.apply(this,arguments);})(fdChoices);
fdCard=(f=>function(n){const h=f.apply(this,arguments);return h&&n&&n.rsx?h.replace(/(<p class="muted">)/,`$1${esc(n.capital)} had to move: it stood on land ${esc(n.rsx.by||'another nation')} had claimed first. `):h;})(fdCard);
/* A safety valve for a machine-translated page (see pageTranslated): the translator still keeps its own copy of
   every piece of text it translated, so a long translated session grows by a few megabytes a page. After
   TR_RELOAD pages drawn while translated, the next page the player opens is saved and the tab reloads itself
   on it, which frees all of that (the browser translates the fresh page again). Never with a text field in use, an
   unsaved news post, or anything the reload for a newer build also leaves alone (keepPage: drafts, no nation yet),
   or while the browser has no room for the latest changes (unkeptNow). */
const TR_RELOAD=()=>Math.max(5,Number(window.EDICTUM_TR_RELOAD)||150);/* EDICTUM_TR_RELOAD: the tests' smaller number */
go=(f=>function(){const r=f.apply(this,arguments);
  if(RENDER_LAST.tr>=TR_RELOAD()&&pageTranslated()&&!trBusy()){RENDER_LAST.tr=0;
    Promise.resolve().then(()=>flushNow()).catch(()=>{}).then(()=>location.reload());}
  return r;})(go);
function trBusy(){const a=document.activeElement;return unkeptNow()||(window.__edictum&&window.__edictum.keepPage&&window.__edictum.keepPage())||!!(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))||!!(NWE.dirty||NWE.busy)||OBS;}

/* the computer nations of the region that have fallen by time at (null: now), by id; and those standing then. NPC_NATIONS,
   NPC_SET and NPC_BY_ID keep the whole roster: history still names them */
const NPC_NONE=new Set();let npcDnMemo={v:null,s:NPC_NONE},npcUpMemo={s:null,k:'',l:null};
function npcDown(at){
  const v=typeof WR==='undefined'?[]:wrEndsAt(at);if(!v.length)return NPC_NONE;if(npcDnMemo.v===v)return npcDnMemo.s;
  const l=v.filter(F=>NPC_SET.has(F.d)).map(F=>F.d),s=l.length?new Set(l):NPC_NONE;npcDnMemo={v,s};return s;
}
function npcFell(id,at){return typeof id==='string'&&npcDown(at===undefined?TERR_AT:at).has(id);}
function npcsUp(at){
  const s=npcDown(at===undefined?TERR_AT:at);if(!s.size)return NPC_NATIONS;
  const k=NPC_NATIONS.map(x=>x.id).join();if(npcUpMemo.s!==s||npcUpMemo.k!==k)npcUpMemo={s,k,l:NPC_NATIONS.filter(x=>!s.has(x.id))};return npcUpMemo.l;
}
function allNations(){
  npcLive();
  const out=npcsUp().map(n=>({id:n.id,n,npc:true}));
  if(S.mode!=='local')for(const id of Object.keys(S.world)){if(id!==S.uid)out.push({id,n:S.world[id]});}
  /* observing, the stand-in is nobody's nation */
  if(S.nation&&!OBS)out.push({id:S.uid||'me',n:S.nation,me:true});
  return out;
}
function findNation(id){
  /* in a pass (see passRun) every nation by its id once, not the whole list built and searched for each question */
  if(PASS.m)return passGet('nat',TERR_AT==null?'':String(TERR_AT),()=>{const m=new Map();for(const x of allNations())if(!m.has(x.id))m.set(x.id,x);return m;}).get(id);
  return allNations().find(x=>x.id===id);
}

/* ───────── views ───────── */
const NAV=[['nation','Nation'],['issues','Edicts'],['map','Map'],['cities','Cities'],PRV_NAV,['diplomacy','Diplomacy'],['intel','Intelligence'],['trade','Trade'],['government','Government'],['games','Games'],['museum','Museum'],['achievements','Achievements'],['passport','Passport'],['census','Census'],['stats','Statistics'],['region','Region'],['dispatch','Dispatch'],['assembly','Assembly'],['world','World'],['space','Space'],['messages','Messages'],['flock','Flock'],['settings','Settings'],['customise','Customise'],['help','Help']];

function modeChip(){
  if(OBS)return `<p class="mode world"><i></i><span>${obsWord()} ${REGION}, read-only. Nothing is saved in this tab.</span></p>`;
  if(S.mode==='world')return `<p class="mode world"><i></i><span>Connected to ${REGION}. Your nation is visible to other players.</span></p>`;
  if(S.mode==='readonly')return `<p class="mode"><i></i><span>View-only access. Your nation is saved in this browser.</span></p>`;
  return `<p class="mode"><i></i><span>Offline. Your nation is saved in this browser.</span></p>`;
}
function shell(){
  const n=S.nation,now=Date.now(),v=syncInbox(n,now),cnt=v.inbox.length;
  S.lastCount=cnt;const lcr=landCredits(n),dmu=dmUnread(now);S.navSig=navSigOf(n,now,lcr,dmu);
  const nb=navBadges(cnt,lcr,dmu),nar=navNarrow(),nav=navHTML(nb);
  return `<div class="layout${navCls()}"><button type="button" class="skip-link" data-act="nav-skip">Skip to content</button>
  <aside class="side">
    <div class="side-top">
      <div class="brand-row"><div class="brand"><span class="wordmark">Edictum</span>${sideRegion()}</div><div class="brand-actions">${OBS?'':bellFirst(now)}${uxSearchButton()}${rgcButton()}</div></div>
      ${OBS?obsWho():`<div class="side-who"><button class="side-nation" data-act="go" data-v="nation" aria-label="Your nation: ${esc(fullName(n))}"${snhDesc(n)}>
        ${sideFlag(n,nar)}
        <span class="side-name"><span class="side-pre">The ${esc(n.pretitle)} of</span><span class="side-nm">${esc(n.name)}</span></span>${snhMotto(n)}
      </button>${S.isOwner&&S.mode!=='local'?'<a class="adm-pill" href="#admin" data-act="admin-open" title="Open the admin portal">Admin</a>':S.isMod&&S.mode!=='local'?'<a class="adm-pill mod" href="#admin-reports" data-act="admin-open" title="Open the moderator portal">Mod</a>':S.isAmb&&S.mode!=='local'&&!PV?'<a class="adm-pill amb" href="#amb" data-act="admin-open" title="Open the ambassador’s portal">Ambassador</a>':typeof isMentorId==='function'&&S.mode!=='local'&&!PV&&isMentorId(myId())?'<a class="adm-pill mentor" href="#mentors" data-act="go" data-v="mentors" title="Open the Mentor Desk">Mentor</a>':''}${snhMenuBtn()}${czSide(n)}${snhStamps(n,now)}</div>`}
    </div>
    ${navSide(nar,nav)}
  </aside>${nar?navTabs(nb):''}
  ${notifPanel(now)}
  <main class="main" id="main"><div class="wrap">${renCard()}${mainView(v,now)}</div></main>${navFoot(nar,nav,nb)}
  </div>`;
}
function mainView(v,now){
  if(EXT_PAGES.includes(S.view))return extView(S.view,now);
  switch(S.view){
    case 'issues':return S.result?resultView():S.openIssue?issueView(v,now):issuesView(v,now);
    case 'map':return worldMapView();
    case 'explore':return exploreView(now);
    case 'atlas':return atlasView();
    case 'cities':return citiesView();
    case 'diplomacy':return diplomacyView(now);
    case 'war':return warOfficeView(now);
    case 'trade':return tradeView();
    case 'government':return govView(now);
    case 'games':return gamesView();
    case 'census':return censusView(now);
    case 'ranking':return wrlView(now);
    case 'stats':return statsView();
    case 'region':return regionView(now);
    case 'visit':return visitView(now);
    case 'messages':return messagesView();
    case 'settings':return settingsView();
    case 'help':return helpView();
    case 'museum':case 'achievements':case 'customise':case 'world':return extView(S.view,now);
    default:return nationView(v,now);
  }
}
/* the banner's stamps: a seat in the region's Assembly (every player nation unless it resigned, and every
   computer nation), the Delegate's chair, and the alliance, if any. The Delegate is worked out from the
   region's records, so it is kept for a minute, a save or a new snapshot, whichever comes first. */
let HS_DEL={w:undefined,c:-1,m:-1,v:null};
/* the Chair of the World Assembly Council (5 Dec 2026): the one account the Council's public record names as chair
   (council/state: ch, the chair's region, whose seat holder is the chair; functions/council.js gives the chair to that
   region's new Delegate at once), and only on this region's page while it is still this region's Delegate here. So one
   nation at most wears it, and it goes as soon as the Delegate's seat or the chair does: the seat with the Assembly's
   own records (heroDelegate), the chair when the record is next read (wacPubLoad) */
function heroChair(id){try{return !!id&&!!REG&&wacChairReg()===REG.id&&wacChairId()===id;}catch(e){return false;}}
function heroDelegate(now){
  const m=Math.floor(now/6e4);
  if(HS_DEL.w!==S.world||HS_DEL.c!==commitNo||HS_DEL.m!==m){let v=null;try{const D=asmDel(asmRecs(),now);v=D?D.id:null;}catch(e){}HS_DEL={w:S.world,c:commitNo,m,v};}
  return HS_DEL.v;
}
/* staff are the game's admins; a player's own page knows its claim at once */
function isStaff(id){return !!id&&((id===S.uid&&!!(S.isOwner||S.isMod)&&!PV)||!!(S.staff&&S.staff.has(id)));}
/* a moderator (appointed by an admin in the portal, Moderators page): green, "Edictum Moderator", and a portal of its own
   with the report queue and the region chats */
function isModId(id){return !!id&&((id===S.uid&&!!S.isMod&&!PV)||!!(S.staffMod&&S.staffMod.has(id)));}
/* an Edictum Ambassador (appointed by an admin on the player's portal page, functions/admin.js setAmb): blue, "Edictum
   Ambassador", on the nation card and in the chats. They may silence players from a chat line's menu, and that is all:
   no portal, no deleting, no lifting a silence */
function isAmbId(id){return !!id&&((id===S.uid&&!!S.isAmb&&!PV)||!!(S.ambs&&S.ambs.has(id)));}
/* a Wiki Administrator (named by an admin on the player's portal page, functions/admin.js setWiki): silver, a book, "Wiki
   Administrator". A title with no power in the game, so it goes with any other role */
function isWikiId(id){return !!id&&!!(S.wikis&&S.wikis.has(id));}
/* A player may hold more than one role (5 Dec 2026): every one of them shows, and the name takes the colour of the highest.
   The order: admin, moderator, wiki administrator, ambassador, mentor (light blue, 5 Dec 2026). st is the role a line or post was stamped with when it was
   written (the server's word), beside what the lists say now.
   roleOf: 'st' (admin), 'mod', 'wiki', 'amb', 'mentor' or ''; rolePills: each role's pill, highest first */
function roleOf(id,st){const mod=st==='mod'||isModId(id),adm=st==='admin'||!mod&&isStaff(id);
  return adm?'st':mod?'mod':isWikiId(id)?'wiki':isAmbId(id)?'amb':typeof isMentorId==='function'&&isMentorId(id)?'mentor':'';}
function rolePills(id,st){const mod=st==='mod'||isModId(id),adm=st==='admin'||!mod&&isStaff(id);
  return [adm?STAFF_PILL:mod?MOD_PILL:'',isWikiId(id)?WIKI_PILL:'',isAmbId(id)?AMB_PILL:'',typeof mtrPillOf==='function'?mtrPillOf(id):''].filter(Boolean);}
/* the pills beside a nation's name: every role it holds, highest first */
function rolePillOf(id){return rolePills(id).join('');}
/* A bare Assembly seat, in its region's colour. These colours are stable across every chat and theme.
   Office is read from the protected server records, never from a posted line or public nation JSON. */
const CHAT_DEL_COLORS={meridian:'#7760ad',frostmarch:'#438ca9',northernpale:'#728da6',driftlands:'#688c7f',silentmoors:'#8c749a',wildwood:'#527544',saffron:'#b4852d',hollow:'#98774e',ashen:'#a36962',ironsteppe:'#8c8050',gilded:'#a79238',verdantbasin:'#34865b',coralreach:'#c46d7b',emberisles:'#bf663c',lanterncoast:'#ad754a',jadeterraces:'#328b7b',highcrags:'#7e839b',cloudspine:'#7d93ba',obsidianrim:'#625a7b',ambershallows:'#c28f43',sunkenkingdoms:'#3e7f86',mistral:'#4b9aa1',stormwrack:'#4e687e',longvalley:'#8c9b43',greywater:'#6e807c',scatteredcrown:'#a25d84',terra:'#688ab5',
  cedarshore:'#765a47',inlandseas:'#4062a0',thornwood:'#73385e',turquoise:'#2f9e9a',cypressbayou:'#809358',rumcays:'#d9804f',jaguarhighlands:'#837e34',
  acaciaplains:'#a78949',condorheights:'#8749b6',redoutback:'#a84b43',windward:'#5c9e4a',australice:'#6aa2cf',
  birchlands:'#7ba420',storiedrealms:'#c42660',sardinecoast:'#2a69d0',peacockhills:'#225a4c',vanillacoast:'#d57abb',fernlands:'#1c631c'};
/* an answer is kept ten minutes (27 December 2026; one minute before, and the server kept its own as long, so an open
   chat waited for a full reading of every region every 75 seconds); a failed ask is tried again after a minute */
const CHAT_DEL_KEEP=600000,CHAT_DEL_AGAIN=60000;
const CHAT_DEL={cache:new Map(),pending:new Set(),busy:false,timer:0,uid:'',db:null};
function chatDelegateReset(){
  if(CHAT_DEL.uid===S.uid&&CHAT_DEL.db===S.db)return;
  CHAT_DEL.uid=S.uid;CHAT_DEL.db=S.db;CHAT_DEL.cache.clear();CHAT_DEL.pending.clear();
}
function chatDelegateMark(id){
  const entry=CHAT_DEL.cache.get(id),reg=entry&&entry.until>Date.now()?entry.reg:'',R=REG_BY_ID[reg],color=CHAT_DEL_COLORS[reg];
  if(!R||!color)return '';
  const label='WAC Delegate · '+R.name;
  return `<span class="chat-delegate" style="--delegate-color:${color}" role="img" aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 16 4.8v4.6c0 3.3-2.2 5.8-6 7.4-3.8-1.6-6-4.1-6-7.4V4.8Z" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.15"/><path d="M7.3 10.5V7a.6.6 0 0 1 .6-.6h4.2a.6.6 0 0 1 .6.6v3.5M6.5 9.3v1.8h7V9.3M7.6 11.1v1.8m4.8-1.8v1.8" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"/></svg></span>`;
}
function chatDelegateNeed(id){
  chatDelegateReset();
  if(!id||!S.db||S.mode==='local'||!S.uid||!/^[-\w]{1,128}$/.test(id)||NPC_SET.has(id)||isOffice(id)||dmIsGroup(id))return;
  const entry=CHAT_DEL.cache.get(id);if(entry&&entry.until>Date.now())return;
  CHAT_DEL.pending.add(id);
  if(!CHAT_DEL.busy&&!CHAT_DEL.timer)CHAT_DEL.timer=setTimeout(chatDelegateLoad,0);
}
function chatDelegateBadge(id){
  chatDelegateNeed(id);
  return `<span class="chat-delegate-slot" data-chat-delegate="${esc(id)}">${chatDelegateMark(id)}</span>`;
}
function chatDelegatePaint(){
  chatDelegateReset();
  for(const slot of document.querySelectorAll('[data-chat-delegate]')){
    if(!slot.getClientRects().length)continue;
    const id=slot.dataset.chatDelegate,h=chatDelegateMark(id);if(slot.innerHTML!==h)slot.innerHTML=h;
    chatDelegateNeed(id);
  }
}
async function chatDelegateLoad(){
  CHAT_DEL.timer=0;chatDelegateReset();if(CHAT_DEL.busy||!CHAT_DEL.pending.size)return;
  const ids=[...CHAT_DEL.pending].slice(0,80),uid=S.uid,db=S.db;
  for(const id of ids)CHAT_DEL.pending.delete(id);CHAT_DEL.busy=true;
  try{
    const api=await window.claude.use('civic');if(!api)throw new Error('offline');
    const result=await api.request({op:'chatDelegates',ids});
    if(uid!==S.uid||db!==S.db)return;
    const until=Date.now()+CHAT_DEL_KEEP;
    for(const id of ids){const reg=result&&result.badges&&result.badges[id];CHAT_DEL.cache.set(id,{reg:REG_BY_ID[reg]?reg:'',until});}
  }catch(e){if(uid===S.uid&&db===S.db)for(const id of ids)CHAT_DEL.cache.set(id,{reg:'',until:Date.now()+CHAT_DEL_AGAIN});}
  finally{
    for(const id of ids)CHAT_DEL.pending.delete(id);
    CHAT_DEL.busy=false;chatDelegatePaint();
    if(CHAT_DEL.pending.size&&!CHAT_DEL.timer)CHAT_DEL.timer=setTimeout(chatDelegateLoad,0);
  }
}
setInterval(()=>{if(!document.hidden)chatDelegatePaint();},15000);
/* a nation an ambassador commended, for as long as the mark lasts (commended/, ambCommend) */
const CRED_PILL='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/></svg>Commended';
function credOf(id){try{return id&&S.cred?S.cred.get(id)||null:null;}catch(e){return null;}}
function credPillOf(id){const c=credOf(id);return c?`<span class="cred-pill" title="${esc(c.x)}${c.nm?' — '+esc(c.nm):''}">${CRED_PILL}</span>`:'';}
/* Admin role previews never change the signed-in account's claims. */
const ROLE_PREVIEW={role:'admin',reg:'',serial:0};
const rolePreview=()=>!!S.isOwner&&ROLE_PREVIEW.role!=='admin';
const modPreview=()=>!!S.isOwner&&ROLE_PREVIEW.role==='moderator';
const ambPreview=()=>!!S.isOwner&&ROLE_PREVIEW.role==='ambassador';
/* the role the portal is drawn for: an admin's preview of a lower role, else the account's own ('' for a player).
   An ambassador has the portal since 18 December 2026 (2026-12-18-staff-roles.js), never on a local save or a visit */
function portalRole(){if(S.isOwner)return modPreview()?'mod':ambPreview()?'amb':'admin';if(S.isMod)return 'mod';return S.isAmb&&S.mode!=='local'&&!PV?'amb':'';}
/* a moderator opens every page an ambassador opens, and more (test/role-parity.test.mjs) */
function portalOk(v){const r=portalRole();return r==='admin'||r==='mod'&&MOD_VIEWS.includes(v)||r==='amb'&&AMB_PORTAL.includes(v);}
function rolePicker(){return S.isOwner?`<div class="field" style="margin:12px 0"><label class="lbl" for="role-preview">View as</label><select class="input" id="role-preview"><option value="admin"${ROLE_PREVIEW.role==='admin'?' selected':''}>Admin</option><option value="moderator"${ROLE_PREVIEW.role==='moderator'?' selected':''}>Moderator preview</option><option value="ambassador"${ROLE_PREVIEW.role==='ambassador'?' selected':''}>Ambassador preview</option></select></div>`:'';}
function roleBanner(){return rolePreview()?`<div class="info" role="status"><b>${ROLE_PREVIEW.role==='moderator'?'Moderator':'Ambassador'} preview · read-only.</b> Actions are disabled. ${ROLE_PREVIEW.role==='ambassador'?'Personal history and commendation allowance are examples, not another ambassador’s records.':''}</div>`:'';}
/* a moderator's portal: the queue of what needs them, the reports, every region's chat, and the player behind a report
   (functions/admin.js, modPlayer: the nation and its history, never the account behind it) */
const MOD_VIEWS=['admin-triage','admin-reports','admin-chat','admin-players','admin-ambnotes','admin-help','admin-online','admin-fading','admin-gone','admin-colloquium','admin-stats','admin-deploy','admin-bugs'];
/* an ambassador's portal (18 Dec 2026): the Ambassador's Desk (AMB_VIEWS, added below), help queries to answer, and to
   read only: their region's reports, every chat, a nation's public side, who is online, the fading and the dissolved,
   the Council, the Colloquium and the flag uploads (each page says what it leaves to a moderator) */
const AMB_PORTAL=['admin-help','admin-reports','admin-chat','admin-players','admin-online','admin-fading','admin-gone','admin-council','admin-colloquium','admin-flagup'];
const ROLE_READ_ACTIONS=new Set(['adm-tab','amb-tab','adm-menu-open','adm-menu-close','admin-close','admin-refresh','adm-refresh-now','adm-tri-open','admin-inspect','amb-refresh','acx-reg','acx-reload']);
document.addEventListener('change',e=>{const t=e.target;if(!S.isOwner||!t)return;
  if(t.id==='role-preview'){ROLE_PREVIEW.role=['admin','moderator','ambassador'].includes(t.value)?t.value:'admin';ROLE_PREVIEW.serial++;ROLE_PREVIEW.reg=REG.id;AMB.d=null;AMB.at=0;AMB.led=null;AMB.ledAt=0;AMB.err='';AMB.ledErr='';ADMX.player=null;ADMX.err='';ADM.ask=null;TRI.at=0;go(ROLE_PREVIEW.role==='admin'?'admin':ROLE_PREVIEW.role==='moderator'?'admin-reports':'amb');return;}
  if(t.id==='role-preview-region'&&ROLE_PREVIEW.role==='ambassador'){ROLE_PREVIEW.reg=t.value;ROLE_PREVIEW.serial++;AMB.d=null;AMB.at=0;AMB.err='';ambLoad(true);render();}
},true);
document.addEventListener('click',e=>{if(!rolePreview()||!e.target.closest('.adm'))return;const el=e.target.closest('button,a,[data-act]');if(!el)return;const a=el.dataset.act;if(ROLE_READ_ACTIONS.has(a))return;e.preventDefault();e.stopImmediatePropagation();},true);
document.addEventListener('submit',e=>{if(rolePreview()&&e.target.closest('.adm')){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('keydown',e=>{if(rolePreview()&&typeof S.view==='string'&&(/^(admin|amb)/).test(S.view)&&!['Tab','Escape','Enter',' '].includes(e.key))e.stopImmediatePropagation();},true);
const STAFF_PILL='<span class="staff-pill" title="A member of the Edictum team"><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M6 .8 11 2.7v3.9c0 3.1-2.1 5.6-5 6.6-2.9-1-5-3.5-5-6.6V2.7Z" fill="currentColor"/><path d="m3.6 7 1.7 1.7 3.2-3.4" fill="none" stroke="var(--stamp)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Edictum staff</span>';
const AMB_PILL='<span class="staff-pill amb" title="An ambassador of Edictum, who helps keep the chats friendly"><svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.9" fill="none" stroke="currentColor" stroke-width="1.4"/><ellipse cx="7" cy="7" rx="2.5" ry="5.9" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M1.2 7h11.6" stroke="currentColor" stroke-width="1.2"/></svg>Edictum Ambassador</span>';
const WIKI_PILL='<span class="staff-pill wiki" title="A wiki administrator, who looks after the players’ Edictum Wiki"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 3.4C5.7 2.4 3.8 2 1.4 2.3v8.5c2.4-.3 4.3.1 5.6 1.1 1.3-1 3.2-1.4 5.6-1.1V2.3C10.2 2 8.3 2.4 7 3.4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M7 3.4v8.4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>Wiki Administrator</span>';
const MOD_PILL='<span class="staff-pill mod" title="A moderator of Edictum"><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M6 .8 11 2.7v3.9c0 3.1-2.1 5.6-5 6.6-2.9-1-5-3.5-5-6.6V2.7Z" fill="currentColor"/><path d="m3.6 7 1.7 1.7 3.2-3.4" fill="none" stroke="#1f7a46" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Edictum Moderator</span>';
function heroStamps(n,id){
  const now=Date.now(),out=[],st=(cls,k,v,sub)=>`<span class="hs ${cls}"><span class="hs-k">${esc(k)}</span><span class="hs-v">${esc(v)}</span>${sub?`<span class="hs-s">${esc(sub)}</span>`:''}</span>`;
  let mem=!!n.npc;try{if(!mem)mem=asmMember(n);}catch(e){}
  /* the highest seat only: the Council Chair's stamp stands for the Delegate's, the Delegate's for a member's seat */
  const del=!!id&&!n.npc&&heroDelegate(now)===id;
  if(del&&heroChair(id))out.push(`<span class="hs hs-chair" title="${esc('Chair of the World Assembly Council, as Delegate of '+REG.name)}"><span class="hs-k">World Assembly</span>${wacGavelSVG(26)}<span class="hs-v">Council Chair</span><span class="hs-s">${esc('Delegate of '+REG.name)}</span></span>`);
  else if(del)out.push(st('hs-del','Assembly','Delegate','of '+REG.name));
  else if(mem)out.push(st('hs-asm',REG.name+' Assembly','Member',''));
  let A=null;try{A=id?allianceOf(id):null;}catch(e){}
  if(A)out.push(st('hs-al','Alliance',A.name,A.npc?'':(r=>!A.srv?(r==='ld'?'Leader':''):r&&r!=='m'?alTitle(A.doc,r):'')(alRoleOf(A,id))));
  return out.length?`<div class="hero-stamps">${out.join('')}</div>`:'';
}
function hero(n,opt){
  opt=opt||{};
  const cat=classify(n.s),id=opt.id||(n===S.nation?myId():'');
  return `<section class="hero id-sec${czHeroCls(n)}${idBdCls(n)}">
    ${idPattern(n)}${idBorder(n)}
    <div class="hero-in">
      ${idFlag(czBanner(n))}
      <div>
        ${opt.potentia?`<div class="hero-potentia">${potentiaBadge(opt.potentia,allNations(),Date.now())}</div>`:''}<p class="hero-pre">The ${esc(n.pretitle)} of</p>
        <h1 class="hero-name" style="--lw:${Math.max(6,...String(n.name).split(/[\s-]+/).map(w=>w.length))}">${esc(n.name)}${czEpithet(n)}</h1>${scrHero(n)}${heroWas(n)}
        ${n.motto?`<p class="hero-motto">“${esc(n.motto)}”</p>`:''}
        ${heroLead(n)}
        <div class="hero-cat"><span class="cat-pill">${esc(cat)}</span>${rolePillOf(id)}${credPillOf(id)}${n.npc?'<span class="chip">Computer-run</span>':''}${opt.player?'<span class="chip">Player nation</span>':''}</div>
        <p class="hero-blurb">${esc(CAT_BLURB[cat])}</p>
        ${n.about?`<p class="hero-about">${esc(n.about)}</p>`:''}${heroStamps(n,id)}${idActs(n)}
      </div>
    </div>
  </section>`;
}
/* the leader on the card: their portrait of state (the Government page's medallion, in the look the player chose) beside
   "Led by …", with where they were born and how long they have served (nation page ideas, 2026-11-16). A nation
   whose leader has no name is led by the title alone. */
function heroLead(n){
  const L=String((n&&n.leader)||'').trim(),R=String((n&&n.ruler)||'').trim();if(!L&&!R)return '';
  const who=R?esc([L,R].filter(Boolean).join(' ')):'the '+esc(L.replace(/^the\s+/i,'')),nick=ptNickSafe(n);
  let med='',cap='';try{med=cvMed(ptLead(n,{cls:'cv-med-s hero-med'}));}catch(e){med='';}try{cap=ptCaption(n);}catch(e){cap='';}
  return `<div class="hero-lead">${med}<div><p class="hero-ruler">Led by ${who}${nick?` <i class="pt-nk">${esc(nick)}</i>`:''}</p>${cap?`<p class="hero-lead-c">${esc(cap)}</p>`:''}</div></div>`;
}
function ptNickSafe(n){try{return ptNick(n)||'';}catch(e){return '';}}
function freedoms(s){
  const items=[['Civil Rights',s.civil,CR_DESC],['Economy',ecoStrength(s),EC_DESC],['Political Freedom',s.pol,PF_DESC]];
  return `<section class="freedoms" aria-label="Freedoms">${items.map(([l,val,arr])=>{const i=descIdx(val);return `<div class="fr"><span class="lbl">${l}</span><span class="fr-word">${arr[i]}</span><span class="scale" role="img" aria-label="${l}: ${arr[i]}, step ${i+1} of 15">${Array.from({length:15},(_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</span></div>`;}).join('')}</section>`;
}
/* The factbook in two halves (nation page ideas, 2026-11-16): Figures, the numbers that move, each with how it moved
   since yesterday (fbTrend, from the record's own snapshots) and, on the player's own page, a way to the page that
   manages it; then Particulars, the nation's names and symbols, folded on a phone. Every row keeps the shape
   <div><dt>Label</dt><dd>…</dd></div>, which vlFactbook (classified lines) and the province row match. */
function factbook(n,now,live,id){
  const me=!!live&&n===S.nation&&!OBS,tr=k=>fbTrend(n,now,k,id),go=(v,a)=>me?fbGo(v,a):v;
  const fig=[
    ['Population',go(`<span${live?' data-live="pop"':''}>${fmtPop(popNow(n,now))}</span>`,'data-act="st-open" data-id="'+esc(id)+'" data-k="population" title="Population statistics"')+tr('pop')],
    ['Land area',go(areaText(id),'data-act="go" data-v="map" title="Open the map"')],
    ['Cities',go(String(citiesHeld(id)),'data-act="go" data-v="cities" title="Open your cities"')],
    ...(n.games&&gamesMedals(n)?[['Games medals',esc(medalWords(n.games.med))]]:[]),
    ['Army',go(brig(n),'data-act="st-open" data-id="'+esc(id)+'" data-k="military" title="Military statistics"')],
    ['Alliance',go(esc(allianceName(id)),'data-act="dp-tab" data-v="alliance" title="Alliances on the Diplomacy page"')],
    ['Trade deals',go(String(dealsOf(id).filter(d=>!d.sus).length),'data-act="go" data-v="trade" title="Open Trade"')],
    ['Average income',go(fmt0(avgIncome(n,id))+' '+esc(curPl(n)),'data-act="st-open" data-id="'+esc(id)+'" data-k="economy" title="Economy statistics"')+tr('inc')],
    ['Economic output',go(fmtBig(gdp(n,now))+' '+esc(curPl(n)),'data-act="st-open" data-id="'+esc(id)+'" data-k="economy" title="Economy statistics"')+tr('gdp')],
    ['Income tax',go(Math.round(n.s.tax)+'%','data-act="go" data-v="government" data-dl="tax" title="What your income tax does, and how to bring it down"')+tr('tax')],
    ['Largest industry',esc(industry(n))],
    ['Growth',go(growthText(n),'data-act="st-open" data-id="'+esc(id)+'" data-k="population" title="Population statistics"')]
  ];
  const part=[
    [capsN(n)>1?'Capitals':'Capital',esc(capsOf(n))],['Leader',esc(n.leader)+(n.ruler?' '+esc(n.ruler):'')],['Currency',esc(n.currency)],['National animal',esc(n.animal)],['Demonym',esc(n.demonym)],
    ...[['lang','Language'],['faith','Religion'],['sport','National sport'],['dish','National dish'],['anthem','Anthem']].filter(([k])=>n[k]).map(([k,l])=>[l,k==='anthem'?'“'+esc(n[k])+'”':esc(n[k])]),
    ...(n.beliefOutlook?[['National outlook',esc(beliefLabel(BELIEF_OUTLOOK,n.beliefOutlook))]]:[]),
    ...(n.beliefGov?[['Government and belief',esc(beliefLabel(BELIEF_GOV,n.beliefGov))]]:[]),
    ...(n.beliefWords?[['National beliefs',esc(n.beliefWords)]]:[]),
    ...(n.beliefOccasion?[['National occasion',esc(n.beliefOccasion)]]:[]),
    ...czFactRows(n),
    ['Founded',n.npc?'Before records began':fmtDate(n.founded)]
  ];
  const dl=rows=>rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  return `<aside class="factbook"><h2 class="lbl-h">Factbook</h2><h3 class="fb-h">Figures</h3><dl class="fb-fig">${dl(fig)}</dl>
    <details class="fb-part"${fbPartOpen()?' open':''}><summary class="fb-h">Particulars<span class="fb-n">${part.length}</span></summary><dl>${dl(part)}</dl></details>
    <button class="btn ghost fb-more" data-act="st-open" data-id="${esc(id)}">All statistics and history</button></aside>`;
}
/* a figure on the player's own page: its value, a way to the page that manages it */
function fbGo(v,a){return `<button type="button" class="fb-go" ${a}>${v}</button>`;}
/* Particulars open on a wide screen and folded on a phone, until the reader opens or folds them (this session) */
function fbPartOpen(){if(typeof S.fbPart==='boolean')return S.fbPart;try{return !window.matchMedia('(max-width:640px)').matches;}catch(e){return true;}}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('fb-part'))S.fbPart=d.open;},true);
/* How a figure moved since yesterday: against the record's snapshot (n.hist, one at most every three hours) closest to
   a day ago and at least 20 hours old. Nothing when there is none, when the change is too small to say, and for a
   computer nation. Population and output in per cent; the income tax rate in points. */
const FB_TR={pop:.001,inc:.005,gdp:.005};
function fbYesterday(n,now){
  if(!n||n.npc||!Array.isArray(n.hist))return null;let b=null;
  for(const h of n.hist){if(!h||!(h.t>0)||now-h.t<20*3600e3||now-h.t>3*DAY)continue;if(!b||Math.abs(now-DAY-h.t)<Math.abs(now-DAY-b.t))b=h;}
  return b;
}
function fbTrend(n,now,k,id){
  const b=fbYesterday(n,now);if(!b)return '';let d=0,pts=false;
  try{
    if(k==='pop'){const p0=+b.p;if(!(p0>0))return '';d=popNow(n,now)/p0-1;}
    else if(k==='inc'||k==='gdp'){const e=prosperOf(n,id),i0=histIncome(b,e),i1=avgIncome(n,id);if(!(i0>0&&i1>0))return '';d=k==='inc'?i1/i0-1:(i1*popNow(n,now))/(i0*(+b.p||0))-1;if(!isFinite(d))return '';}
    else if(k==='tax'){const s=sOfH(b),t0=+s.tax;if(!isFinite(t0))return '';d=Math.round(n.s.tax)-Math.round(t0);pts=true;}
  }catch(e){return '';}
  if(pts?!d:Math.abs(d)<FB_TR[k])return '';
  const up=d>0,v=pts?Math.abs(d)+(Math.abs(d)===1?' point':' points'):fmt1(Math.abs(d)*100)+'%';
  return ` <span class="fb-tr ${k==='tax'?'flat':up?'up':'down'}" title="Since yesterday"><span aria-hidden="true">${up?'▲':'▼'} ${pts?Math.abs(d)+' pt'+(Math.abs(d)===1?'':'s'):fmt1(Math.abs(d)*100)+'%'}</span><span class="u-sr"> ${up?'up':'down'} ${esc(v)} since yesterday</span></span>`;
}
function legislation(n){
  const items=n.answered.filter(a=>a.o>=0&&a.fx).slice(-8).reverse();
  return `<section class="section"><h2 class="h2">${n.npc&&!(n.laws&&n.laws.length)?'Notable laws':'Recent legislation'}</h2>${items.length?`<ul class="legis no-gl">${items.map(a=>`<li><span class="when">${n.npc&&!a.t?'Standing law':fmtDate(a.t)}</span><span>${esc(cap1(a.fx))}.${edcDots(a.k)}</span></li>`).join('')}</ul>`:`<div class="empty"><p class="empty-h">No legislation yet</p>${n===S.nation?'<p>Rule on an edict and the outcome is recorded here.</p><div class="empty-act"><button class="btn ghost" data-act="go" data-v="issues">Open your edicts</button></div>':`<p>${esc(n.name)} has not ruled on an edict yet.</p>`}</div>`}</section>`;
}
