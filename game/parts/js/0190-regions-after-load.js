/* ───────── regions, after load: computer nations, issues, moving ───────── */
/* the region’s own computer nations take over the tables the Meridian ones filled */
if(!REG_MER){
  NPC_BLOCS.length=0;for(const b of REG.blocs||[])NPC_BLOCS.push({id:b.id,name:b.name,members:b.members.slice()});
  NPC_HOSTS.length=0;REG.npcs.slice().sort((a,b)=>hash(a.id)-hash(b.id)).forEach(x=>NPC_HOSTS.push(x.id));
  for(const x of REG.npcs){NPC_SPORT[x.id]=x.sport;NPC_VOICE[x.id]=x.voice;NPC_CITY_DEF[x.id]=x.cities;NPC_ROOM[x.id]=x.room;NPC_HAWK[x.id]=x.hawk;NPC_CULTURE[x.id]={dish:x.dish,faith:x.faith,lang:x.lang};}
  NPC_NATIONS.forEach(n=>{const x=REG.npcs.find(y=>y.id===n.id);if(x)Object.assign(n,{sport:x.sport,dish:x.dish,faith:x.faith,lang:x.lang});});
}
/* issues that name Meridian Reach’s nations only come up there; an edict of the update (Doctrina's, #960) only where its
   part is on (caIssueOn) */
var MER_ONLY=null;
function regionIssueOk(i){
  if(i&&i.ca&&!caIssueOn(i))return false;
  if(REG_MER)return true;
  if(!MER_ONLY){const rx=new RegExp('\\b('+NPCS_MER.flatMap(x=>[x.name,x.demonym,x.capital]).concat(['Iron Compact','Meridian League','Lucantan','Saint Brennoch','Brennoch','Ilsund']).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')');
    MER_ONLY=new Set(ISSUES.filter(x=>rx.test([x.t,x.q,...x.o.flatMap(o=>[o.t,o.fx])].join(' '))).map(x=>x.id));}
  return !MER_ONLY.has(i.id);
}
function regText(s){return REG_MER?s:String(s).replace(/The Meridian Reach/g,()=>cap1(REG.the)).replace(/the Meridian Reach/g,()=>REG.the).replace(/Meridian Reach/g,()=>REG.name);}

/* what a record keeps about regions */
NORM_HOOKS.push((n,d)=>{
  const num=v=>typeof v==='number'&&isFinite(v);
  n.reg=typeof d.reg==='string'&&REG_BY_ID[d.reg]?d.reg:'meridian';
  if(num(d.mvAt)&&d.mvAt>0)n.mvAt=Math.min(d.mvAt,Date.now()+6e4);
  if(Number.isInteger(d.mvN)&&d.mvN>0)n.mvN=Math.min(d.mvN,9999);
  if(Number.isInteger(d.mvl)&&d.mvl>0)n.mvl=Math.min(d.mvl,9999);
  if(typeof d.mvFrom==='string'&&REG_BY_ID[d.mvFrom])n.mvFrom=d.mvFrom;
  n.regs=Array.isArray(d.regs)?[...new Set(d.regs.filter(r=>typeof r==='string'&&REG_BY_ID[r]))].slice(0,60):[];if(!n.regs.includes(n.reg))n.regs.push(n.reg);
  if(d.mvCap&&typeof d.mvCap==='object'&&cellOf(n.loc)<0){let X=-1;for(let i=0;i<MAP.N;i++)if(MAP.T[i]>=2){X=i;break;}
    if(X>=0){const r=normCities({loc:locOf(X),cv:MAP_VER,cities:[{...d.mvCap,c:X}]});if(r.length){const o={...r[0]};delete o.c;n.mvCap=o;}}}
  /* put right for the frontier on its own region's page (remapFront, remapLate); another region's is left for its own */
  if(d.fz===1||recReg(d)===REG.id)n.fz=1;
  if(Array.isArray(d.discArc))n.discArc=d.discArc.filter(e=>e&&num(e.t)&&['lost','traces','found','great'].includes(e.o)).slice(-200).map(e=>({t:e.t,o:e.o,f:e.f?1:0,k:typeof e.k==='string'&&SITE_KINDS[e.k]?e.k:'',nm:typeof e.nm==='string'?e.nm.replace(/[\u0000-\u001f<>]/g,'').slice(0,40):'',reg:typeof e.reg==='string'&&REG_BY_ID[e.reg]?e.reg:'meridian'}));
});
/* Forward compatibility (2026-11-13). A record can carry fields from a newer build than this tab's (a tab stays on the
   build it loaded, for days on a phone). A field no code here reads at load was dropped, and this tab's next save wiped
   it: a new achievement, a province peak written back by hand. Now loading watches which fields it reads; one it never
   touches is kept exactly as it was and listed in n._fk, and the save puts those in the private half (src/shim.js,
   splitNation), so a newer build's private field never turns public by way of an older tab. A field this build reads and
   leaves out (a value it refuses) stays left out. Bounded: FWD_MAX fields, FWD_SIZE characters in all. */
/* FWD_NEVER: names that are never data, the shim's own fold of the Assembly (asmLocal), and apw, which every save of
   this build writes again (commit, or apwSet as it is sent) and loading never needs: the only field the live records
   showed as unread (13 Nov) */
const FWD_MAX=60,FWD_SIZE=120000,FWD_NEVER=new Set(['__proto__','constructor','prototype','asmLocal','apw']);
/* A record saved on a newer map than this page's (map version MAP_VER): every hex in it is numbered for a grid this page
   does not have. Read here, the capital, cities, claims and conquests were another map's and went, the player was asked
   to settle again, land credits were laid out elsewhere, and the next save put that over the record (Lévice, 19 Nov
   2026: a tab still on map version 4, left in front for hours, met its own nation's first save on the frontier's map 5
   from another device). Such a record is never adopted or saved from here: its own nation's stops this page and
   reloads it for the new build (mapStaleStop), another nation's is left out until then (the region's listener). */
function mapAhead(d){return !!d&&typeof d==='object'&&(typeof d.cv==='number'&&d.cv>MAP_VER||!!d.loc&&typeof d.loc==='object'&&typeof d.loc.m==='number'&&d.loc.m>MAP_VER);}
/* What a page must know to save a nation whole (25 December 2026, VIT-AK0JE and VIT-VFSAG; docs/old-pages.md). A field
   an older page does not know survives it (n._fk, above), but not what is new inside a field it does know: it leaves out
   a building of a kind it has never heard of, and keeps as many claims as its own CLAIM_MAX. On 24 December a page of
   5 December, before the Gold Mine and with room for 3,000 claims, read Nilfgaard's record and saved it back without 49
   buildings and 33 claims. So every record says which SAVE_BV it was saved with (n.bv), and the server refuses a page of
   a lower one (functions/civic.js, buildBehind: newer_map), which stops it and loads the new build.
   2 (25 December 2026): captured hexes the server has checked, without their signatures (ok; docs/nation-size.md), which
   an older page takes for land its nation does not hold.
   3 (28 December 2026): the Airport's tiers II and III, and proposals of a joint air route in n.jvp (docs/air-routes.md),
   which an older page would take back to tier I and drop.
   4 (29 December 2026): long-haul flights (n.air, k far), tier III's two specialisations and proposals of a shared
   airline in n.jvp (docs/air-routes.md, part 3), which an older page would leave out.
   5 (30 December 2026): the Airport's tier IV and the links with other regions that are paid for (n.gwq, n.gwt, n.psp;
   docs/world-gateway.md): an older page would take the Airport back to tier III and lose what was paid.
   6 (31 December 2026): a portrait's new keys and pieces in n.rpt, n.cpt and n.cdc (hair, coat and hat colours, a background,
   medals and the rest), which an older page would strip from every face.
   8 (31 December 2026): up to 224 air routes in n.air (docs/air-routes.md), of which an older page would keep twelve.
   9 (31 December 2026): a script's finer pen, redrawn and locked letters, inks of its own and new families (n.scr), and
   the script on the flag (n.flag tf 'scr', ts; docs/script-studio.md), which an older page would leave out.
   10 (31 December 2026): the Materials Laboratory (docs/materials-centre.md), which an older page would drop.
   11 (31 December 2026): tiers III and IV of the Production and Society buildings (docs/city-tiers.md), whose gold on a retool or
   an upgrade under way an older page would forget.
   12 (31 December 2026): computer nations fall (docs/npc-falls.md). An older page keeps the fallen one standing, so claims on
   the land it left are refused there.
   13 (31 December 2026): a passport's own layout, print, colours and versions (n.pp c.L, g.gp, s.L, dv, dh …), and what is new
   about the stamps collected (n.pp.v, a thirteenth field) and its pages XXI to XL
   (docs/customise.md), which an older page would leave out.
   14 (1 January 2027): the gates an Airport has from edicts (gx on the building; docs/gate-edicts.md), which an older
   page would take away.
   15 (1 January 2027): the keepsakes a hundred edicts bring (ids in n.ppx and cz; docs/edict-keepsakes.md), which an older
   page would drop from the list it knows.
   16 (2 January 2027): a capital its government moved to another city (n.cpm; docs/move-capital.md), whose land an older
   page would lay out round the new capital instead.
   RAISE IT BY ONE with every new kind of building, a higher CLAIM_MAX, or anything else an older page would leave out of
   a field it knows: test/old-pages.test.mjs says when. Never lower it, not even to take a change back. */
const SAVE_BV=16;
/* the SAVE_BV of the page that wrote record d, 0 for one from before it: a page that does not know the field keeps the
   number it read, but lists it among the fields it does not know */
const buildOf=d=>d&&Number.isInteger(d.bv)&&d.bv>0&&!(Array.isArray(d._fk)&&d._fk.includes('bv'))?d.bv:0;
/* src/shim.js writes it beside every save (mv), and refuses to save over a record a newer map's page saved */
if(window.__edictum)window.__edictum.mapVer=MAP_VER;
function normalize(d){
  /* a newer map's record is moved by nothing here: neither remap knows its numbers */
  const ahead=mapAhead(d),r=ahead?d:remapFront(mapSouth(remapLegacy(d)));if(!r||typeof r!=='object'||Array.isArray(r))return normalizeR2(r);
  const seen=new Set(),px=new Proxy(r,{get(t,k,rv){if(typeof k==='string')seen.add(k);return Reflect.get(t,k,rv);},has(t,k){if(typeof k==='string')seen.add(k);return Reflect.has(t,k);}});
  const n=normalizeR2(px);if(!n||typeof n!=='object')return n;
  const fk=[];let size=0;
  for(const k of Object.keys(r)){
    if(seen.has(k)||k in n||k[0]==='_'||FWD_NEVER.has(k)||fk.length>=FWD_MAX)continue;
    let s;try{s=JSON.stringify(r[k]);}catch(e){continue;}
    if(s===undefined||size+s.length>FWD_SIZE)continue;
    size+=s.length;n[k]=JSON.parse(s);fk.push(k);
  }
  if(fk.length)n._fk=fk;else delete n._fk;
  /* a nation of another region is checked against this page's map, not its own: its cities, roads and land would
     not fit and be dropped, and a save that followed (or the copy regionReload keeps) lost them for good (Guatapanal,
     17 Nov 2026: signed in on a new phone, which opens FIRST_REG). They are kept as they were; the region's own page
     checks them. A newer map's record (mapAhead) is kept so too: a path that reads one anyway drops nothing of it. */
  if(ahead||typeof r.reg==='string'&&REG_BY_ID[r.reg]&&r.reg!==REG.id)for(const k of MAP_KEEP){
    if(!(k in r))continue;let s;try{s=JSON.stringify(r[k]);}catch(e){continue;}if(s!==undefined)n[k]=JSON.parse(s);}
  return n;
}
const MAP_KEEP=['loc','cv','cities','infra','dep','mapPlan','claims','conq','bx','rec','isl','isx','isw','mvCap','cpm'];

/* ───────── moving ───────── */
/* A move keeps the nation: people, laws, cabinet, treasury, history, honours and museum. The land starts
   again: the old claims, conquests, reclaimed land and cities stay behind (the capital’s buildings are
   packed up and rebuilt, and half the materials of every other building come along), wars end, alliances
   and trade deals lapse, and three quarters of the earned land credits can be spent again in the new region
   (the quarter lost is kept in n.mvl and taken off everything earned). */
function fmtWait(ms){const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d>=1?d+(d===1?' day':' days')+(h?' '+h+(h===1?' hour':' hours'):''):fmtDur(ms);}
function moveWait(n,now){return Math.max(0,((n&&n.mvAt)||0)+MOVE_CD-(now||Date.now()));}
function movePlan(n){
  const capC=cellOf(n.loc),back={},left=[];
  for(const c of n.cities||[]){if(c.c===capC)continue;left.push(c);for(const b of c.b||[]){const B=BUILDINGS[b.k];if(!B||!B.cost)continue;for(const [r,v] of Object.entries(B.cost))back[r]=(back[r]||0)+Math.round(v*0.5);}}
  const T=territory(),i=T.byId[myId()],held=i===undefined?0:T.count[i];
  const earned=landEarned(n),lose=Math.round(earned/4);
  return {back,left,held,earned,lose,cap:(n.cities||[]).find(c=>c.c===capC)||null,wars:enemies().length,al:allianceOf(myId()),deals:(()=>{try{const me=myId();return economy().active.filter(d=>d.a===me||d.b===me).length;}catch(e){return 0;}})()};
}
let moveBusy=false;
/* wake: the free move a nation just woken may make before it settles (dormFresh): its land is already gone, so it
   loses no land credits, waits for nothing, and keeps the capital's buildings that waking packed up (n.mvCap) */
async function moveTo(rid,wake){
  const R=REG_BY_ID[rid],n0=S.nation;if(OBS||!R||!n0||rid===REG.id||moveBusy)return;
  /* into or out of the roleplay region is a move of its own (2027-01-13-roleplay-move.js) */
  if(rid===RP_RID||REG.id===RP_RID){if(typeof rpmOpen==='function')rpmOpen(rid);return;}
  if(regDisabled(rid)||regBlocked()||S.mode==='world'&&!RCTRL.ready){toast(regionMessage(regDisabled(rid)?rid:REG.id));return;}
  wake=!!wake&&dormFresh(n0);
  const now=Date.now();if(!wake&&moveWait(n0,now)>0){toast('You moved too recently. The next move is possible in '+fmtWait(moveWait(n0,now))+'.');return;}
  /* at war, under a casus belli or with divisions away (#851, 2027-01-08-ca-quit.js) */
  const held=wake?[]:cquHeld();if(held.length){toast(held[0]);return;}
  moveBusy=true;const P=movePlan(n0),n=clone(n0);if(wake)P.lose=0;
  const st=stockNow(n0,now);for(const r of RES)st[r]=stockLimit(n0,r,(st[r]||0)+(P.back[r]||0),st[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  if(P.cap){const o=clone(P.cap);delete o.c;n.mvCap=o;}else if(!wake)delete n.mvCap;
  n.cities=[];n.loc=null;n.claims=[];n.conq=[];n.bx=[];n.rec=[];n.isl=[];n.isx=[];delete n.isw;n.cv=MAP_VER;
  for(const id of Object.keys(n.wars||{}))if(n.wars[id]&&n.wars[id].t)n.wh=(n.wh||[]).concat({w:id,a:n.wars[id].t,b:now}).slice(-40);
  n.wars={};n.peace={};delete n.pterm;
  if(n.alli){n.log.unshift({t:now,k:'aldisband',a:myId(),b:n.alli.name});delete n.alli;}
  if(n.allyOf){n.allyOf='';n.alLeft=now;}
  n.deals=[];n.dealNo=[];n.intel=[];n.exp=null;delete n.exp2;delete n.exp3;delete n.xb;delete n.xso;delete n.xsv;delete n.xtg;n.sent=[];n.gw={};
  n.chain=(n.chain||[]).filter(c=>!c.nb);n.inbox=(n.inbox||[]).filter(e=>!e.nb&&!e.sh);
  delete n.alNpc;delete n.wck;delete n.mig;delete n.geo;
  n.discArc=(n.discArc||[]).concat((n.disc||[]).map(e=>({t:e.t,o:e.o,f:e.f?1:0,k:SITES[e.s]?SITES[e.s].k:'',nm:e.f?(e.nm||(SITES[e.s]?siteDefault(e.s):'')):'',reg:REG.id}))).slice(-200);n.disc=[];
  if(P.lose>0)n.mvl=(n0.mvl||0)+P.lose;
  n.regs=[...new Set((n.regs||[]).concat(REG.id,rid))];n.mvFrom=REG.id;n.reg=rid;n.mvAt=now;n.mvN=(n.mvN||0)+1;
  n.log.unshift({t:now,k:'move',a:REG.id,b:rid,fx:R.name});n.log=n.log.slice(0,60);
  cquKeep(n0);commit(n);S.moving=R.name;render();
  try{await flushNow();}catch(e){}
  /* the server refused it: the nation stays (cquRefused) */
  if(!S.moving)return;
  try{history.replaceState(null,'','#map');}catch(e){}
  setTimeout(()=>location.reload(),350);
}
/* this device is behind: the record lives in another region now */
function regionReload(raw){
  if(OBS)return;
  if(mapAhead(raw)){mapStaleStop();return;}
  try{const k='statehood.rr',v=JSON.parse(sessionStorage.getItem(k)||'[]').filter(t=>Date.now()-t<15000);if(v.length>=2)return;v.push(Date.now());sessionStorage.setItem(k,JSON.stringify(v));}catch(e){}
  try{localStorage.setItem(LS_KEY,JSON.stringify(raw));}catch(e){}
  location.reload();
}
/* arrivals show in the new region’s happenings */
HAP_SOURCES.push((x,now)=>(x.n.log||[]).filter(l=>l.k==='move'&&l.b===REG.id).map(l=>({t:l.t,txt:`${nationLink(x.id,x.n.name,x.me)} arrived from ${esc(regThe(l.a))}.`})));

/* ───────── the World page ───────── */
/* from the region's coldest edge to its warmest, by distance from the equator, so a region in the south reads as one in
   the north does (the equator itself is the warmest of a region that crosses it) */
function regClimate(R){const [a,b]=R.geo.lat,t=lt=>{const v=26-(lt-22)*0.42;return v<3?'subarctic':v<8?'cold':v<15?'temperate':v<19?'warm':'subtropical';};
  const x=t(Math.max(Math.abs(a),Math.abs(b))),y=t(a>=0&&b<=0?0:Math.min(Math.abs(a),Math.abs(b)));return x===y?cap1(x):cap1(x)+' to '+y;}
/* Players per region. This region's come from the live records. Other regions' are counted, and for the
   region open on the World page listed, from summaries/ on demand, at most every five minutes. Dormant
   nations are left out, as dormSift leaves them out of the live records. */
const RSTAT={n:{},at:0,busy:false,names:{},nat:{}},REGION_CAP=Math.max(1,Number(window.EDICTUM_REGION_CAP)||250);
const MAINTENANCE='Current region is disabled and undergoing maintainance, check back soon.';
const COMING_SOON='This region is coming soon. Please check back later.';
const RCTRL={ready:false,states:{},err:'',off:null,apply:null};
/* a region marked soon (Terra) is closed, as coming soon, until an admin opens it: no status reads as closed */
/* the region's availability, followed live: for a player, an admin, or a visitor who has started founding (hmQuiet);
   a visitor who only looks has it read once (regionControls) */
function rctrlListen(){if(RCTRL.off||!S.db||!RCTRL.apply||hmQuiet())return;RCTRL.off=S.db.collection('regionStatus').as('region.status').onSnapshot(RCTRL.apply,()=>{RCTRL.err='Region availability could not be refreshed.';});}
function regDisabled(id){const s=RCTRL.states[id];return s?s.enabled===false:!!(REG_BY_ID[id]&&REG_BY_ID[id].soon);}
function regMode(id){if(!regDisabled(id))return 'enabled';const s=RCTRL.states[id];return !s||s.mode==='coming_soon'?'coming_soon':'maintenance';}
/* the regions in the order players see them: open first, then those under maintenance, then those coming soon */
/* until 12 Nov 2026 the founding lists put open regions with the fewest active players first, to spread new nations out */
const QUIET_FIRST_UNTIL=Date.UTC(2026,10,12);
/* the founding lists: open regions first, FIRST_REG at the top while it is open */
function regionsForFounding(){const L=regionsByAvail(),i=L.findIndex(R=>R.id===FIRST_REG);if(i>0&&regMode(FIRST_REG)==='enabled')L.unshift(L.splice(i,1)[0]);return L;}
function regionsByAvail(){const rk=R=>({enabled:0,maintenance:1,coming_soon:2})[regMode(R.id)];return REGIONS.map((R,i)=>[R,i]).sort((a,b)=>rk(a[0])-rk(b[0])||a[1]-b[1]).map(x=>x[0]);}
/* the room a region has for active nations: its own cap, or the usual one (tests set EDICTUM_REGION_CAP for all) */
function regCap(id){const R=REG_BY_ID[id];return window.EDICTUM_REGION_CAP||!(R&&R.cap>0)?REGION_CAP:R.cap;}
function regLabel(id){return regMode(id)==='enabled'?'Enabled':regMode(id)==='coming_soon'?'Coming soon':'Maintenance';}
function regionMessage(id){return regMode(id)==='coming_soon'?COMING_SOON:MAINTENANCE;}
function regBlocked(){return !S.isOwner&&!!regDisabled(S.nation&&S.nation.reg||REG.id);}
/* pre: the regions' status already asked for (connect, at start-up) */
async function regionControls(pre){
  if(!S.db)return;
  const apply=qs=>{RCTRL.states=Object.fromEntries(qs.docs.map(d=>[d.id,d.data()]));RCTRL.ready=true;RCTRL.err='';render();publishSync();if(!regBlocked())resumeNation();};
  RCTRL.apply=apply;
  try{const q=S.db.collection('regionStatus');apply(await(pre&&typeof pre.then==='function'?pre:q.get()));rctrlListen();}
  catch(e){RCTRL.err='Region availability could not be checked. Please reconnect.';render();}
}
/* ───────── the ship-dark gate (Operation Citadel Ares; docs/forbidden-reach.md › The ship-dark gate, 8 December 2026) ─────────
   Every piece of Operation Citadel Ares, Pax Aeterna and Doctrina Imperii ships dark: merged and deployed as usual, but on
   only in the Forbidden Reach until its part's switch is turned on, one switch per part. The switches are one
   server-written document, regionStatus/_ca {parts: {<part>: true}, t}, which comes with the regions' status this page
   already reads and follows (regionControls): no read of its own, nothing at all while it is absent, and a switch turned
   on reaches an open page at once. No document, or no key for a part, is off. The registry is the same as
   functions/ca-gate.js's and the rules' caParts(); test/ca-dark.test.mjs keeps them equal.
   For a builder: draw a part's UI only when caHere(part) (or caOn(reg, part) for another region's nation) and mark it
   data-ca="<part>"; register the fields it adds to a nation's record in CA_FIELDS and its callable ops in CA_OPS, under
   its part. The browser suite ca-dark looks for all three in a real region with every switch off */
/* ca-core */
const CA_REG='forbidden',CA_DOC='_ca';
/* the parts, one switch each. The keys are stored in the switches' document, so they never change: a part is added, never
   renamed */
const CA_PARTS=Object.freeze({
  ca1:'Citadel Ares R1: parts 0 and 1 (1a to 1f), with the pieces moved into it',
  ca2:'Citadel Ares 2: campaigns, air and sea',
  ca3:'Citadel Ares 3: intelligence and war channels',
  ca4:'Citadel Ares 4: industry, the Defence Fund and aid',
  ca5:'Citadel Ares 5: the Military Wing and Expositio Militaris',
  ca6:'Citadel Ares 6: peacetime uses, world reactions and extras',
  ca7:'Citadel Ares 7: tier waves IV to X',
  pa1:'Pax Aeterna R1: neutrality, appeals and Humanitas',
  pas:'Pax Aeterna R1 stretch: centres, vehicles, teams and Pax Day',
  pa2:'Pax Aeterna R2: centres in full, teams, hosts and the Peace Prize',
  pal:'Pax Aeterna later: eras IV to X, neutral missions and exports',
  di1:'Doctrina Imperii R1: identity',
  di2:'Doctrina Imperii R2: doctrines and modifiers',
  dil:'Doctrina Imperii later: deeper pools and the 2027 foundations'
});
const caEach=f=>Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k=>[k,Object.freeze(f(k))])));
/* what each part adds: the callable ops (the server refuses them outside the Forbidden Reach while the part is off) and the
   fields of a nation's record */
const CA_OPS=caEach(k=>k==='ca1'?['caResolve','caBase','caBaseUp','caBld','caDivNew','caDivMove','caDivDisband','caReadyUp','caBaseMove','caCmdUp','caMarch','caMarchBack','caOdds','caSpy','caPhase','caPhaseFin','caSection','caPower','caOrder','caOrderOff','caRefit','caRefitOff','caRefitKeep','caDrill','caCasus','caCasusAns','caCasusSee','caRebuild','caCease','caWarnMe','caPlan','caAlert','caPeace','caChanMute','caStand','caLeave','caAsk']:[]);
/* ca1's fields: cbe, the price set aside for a military base's founding (#797), and cde, for a design phase (#814) or a section upgrade (#815); coe, the price set aside for an order of units, and cor, the orders called off whose materials are back (#819); cfe and cfb, the same for refits (#821). Doctrina Imperii's fields (#960; game/parts/js/2026-12-18-doctrina-gate.js), all in the shared half of the record: R1
   gv (the settled government), ih (the institutions' history), inm (institution names the player built); R2 dc (the
   doctrine), dct (days held per doctrine). The server saves them only where their part is on (caHold) */
const CA_FIELDS=caEach(k=>k==='ca1'?['cbe','cde','coe','cor','cfe','cfb']:k==='di1'?['gv','ih','inm']:k==='di2'?['dc','dct']:[]);
/* the feature groups, one lever each (#794): its name, the parts its features ship in, its callable ops. The keys are
   stored in the switches' document (lv), so they never change */
const CA_GROUPS=Object.freeze({
  cb:Object.freeze({n:'Casus belli',parts:Object.freeze(['ca1']),ops:Object.freeze(['caCasus','caCasusAns','caCasusSee','caCease','caPeace','caChanMute','caAsk'])}),
  camp:Object.freeze({n:'Campaigns',parts:Object.freeze(['ca2']),ops:Object.freeze([])}),
  mkt:Object.freeze({n:'The market and aid',parts:Object.freeze(['ca4']),ops:Object.freeze([])}),
  spy:Object.freeze({n:'Spies, leaks and bombing',parts:Object.freeze(['ca3','ca2']),ops:Object.freeze([])}),
  dmg:Object.freeze({n:'Demolitions, floods and mines',parts:Object.freeze(['ca6']),ops:Object.freeze([])}),
  fake:Object.freeze({n:'Forgery and interception',parts:Object.freeze(['ca3']),ops:Object.freeze([])}),
  /* Doctrina Imperii's two (#960): the identity layer, live with the update (di1); doctrines and modifiers, with their own
     part (di2) */
  gov:Object.freeze({n:'Doctrina: names, the settled government and its edicts',parts:Object.freeze(['di1']),ops:Object.freeze([])}),
  doc:Object.freeze({n:'Doctrina: doctrines and modifiers',parts:Object.freeze(['di2']),ops:Object.freeze([])})
});
const CA_LV_STATES=Object.freeze(['on','reach','off']);
/* the Pax switches (#931): one for each of Pax Aeterna's own features, pax {<key>: true} in the same document: its name,
   the parts its features ship in, and its callable ops, collections and record fields. A Pax feature runs in the Forbidden
   Reach always, and in a real region only once its part and its switch are both on: draw one only when
   paxHere(switch, part), and mark it data-ca="<part>" data-pax="<switch>" (its pages, edicts, honours and map layers:
   2026-12-18-pax-gate.js). The keys are stored in the switches' document, so they never change */
const paxSw=(n,parts)=>Object.freeze({n,parts:Object.freeze(parts),ops:Object.freeze([]),docs:Object.freeze([]),fields:Object.freeze([])});
const PAX_SW=Object.freeze({
  neutral:paxSw('Neutrality: the declaration, the register of neutrals, the white pennant and what it protects',['pa1','pal']),
  appeals:paxSw('Appeals: missions, consignments, Humanitas, and their edicts and honours',['pa1','pas','pa2','pal']),
  centres:paxSw('Civil Protection Centres: centres, vehicles, teams, deployments and Pax Day',['pas','pa2','pal']),
  eras:paxSw('The civil eras after the first two: era III, then IV to X, wave by wave',['pa2','pal']),
  prize:paxSw('The International Peace Prize',['pa2'])
});
const PAX_REALMS=Object.freeze(['real','reach']);
const caHas=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
/* the switches from the document's data: only parts.<key> === true is on, anything else is off */
function caPartsOf(data){const p=data&&typeof data==='object'&&data.parts&&typeof data.parts==='object'&&!Array.isArray(data.parts)?data.parts:null;
  return Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k=>[k,!!p&&caHas(p,k)&&p[k]===true])));}
/* whether a part is on in a region: always in the Forbidden Reach, elsewhere only with its switch on. An unknown part is off
   everywhere, so a misspelt key shows nothing rather than everything */
function caOn(reg,part,parts=caLive()){if(!caHas(CA_PARTS,part))return false;return reg===CA_REG||(!!parts&&typeof parts==='object'&&caHas(parts,part)&&parts[part]===true);}
/* when each part went live in the real regions (since.<key>, written by the go-live switch with the part's switch), 0 for
   none */
function caSinceOf(data){const s=data&&typeof data==='object'&&data.since&&typeof data.since==='object'&&!Array.isArray(data.since)?data.since:null;
  return Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k=>{const t=s&&caHas(s,k)?s[k]:0;return [k,typeof t==='number'&&isFinite(t)&&t>0?t:0];})));}
/* the levers from the document's data: 'reach' (on in the Forbidden Reach alone) and 'off' (off everywhere) as written,
   anything else (no key) on */
function caLvOf(data){const l=data&&typeof data==='object'&&data.lv&&typeof data.lv==='object'&&!Array.isArray(data.lv)?data.lv:null;
  return Object.freeze(Object.fromEntries(Object.keys(CA_GROUPS).map(g=>[g,l&&caHas(l,g)&&(l[g]==='reach'||l[g]==='off')?l[g]:'on'])));}
/* whether a group's lever lets it run in a region (an unknown group: nowhere). Its features need their part on too:
   draw one only when caHere(part) && caLvHere(group) */
function caLvOpen(reg,group,lv=caLvLive()){if(!caHas(CA_GROUPS,group))return false;const s=lv&&typeof lv==='object'&&caHas(lv,group)?lv[group]:'on';return s==='off'?false:s==='reach'?reg===CA_REG:true;}
/* the Pax switches from the document's data: only pax.<key> === true is on, anything else is off */
function paxOf(data){const p=data&&typeof data==='object'&&data.pax&&typeof data.pax==='object'&&!Array.isArray(data.pax)?data.pax:null;
  return Object.freeze(Object.fromEntries(Object.keys(PAX_SW).map(k=>[k,!!p&&caHas(p,k)&&p[k]===true])));}
/* whether a Pax switch lets its features run in a region: always in the Forbidden Reach, elsewhere only with it on (an
   unknown switch: nowhere) */
function paxOpen(reg,sw,pax=paxLive()){if(!caHas(PAX_SW,sw))return false;return reg===CA_REG||(!!pax&&typeof pax==='object'&&caHas(pax,sw)&&pax[sw]===true);}
/* whether a Pax feature of part `part` and switch `sw` runs in a region: one of the switch's parts, on there, and the
   switch letting it */
function paxOn(reg,sw,part,parts=caLive(),pax=paxLive()){return caHas(PAX_SW,sw)&&PAX_SW[sw].parts.includes(part)&&caOn(reg,part,parts)&&paxOpen(reg,sw,pax);}
/* a Pax document's realm (a mission's, #936): 'reach' for one created in the Forbidden Reach, 'real' otherwise; a page
   shows one only in its own realm, and one with no realm nowhere (functions/pax-realm.js answers the same) */
const paxRealmOf=reg=>reg===CA_REG?'reach':'real';
const paxSees=(reg,d)=>!!d&&typeof d==='object'&&PAX_REALMS.includes(d.realm)&&d.realm===paxRealmOf(reg);
/* ca-core end */
/* the switches as this page last heard them, worked out again only when the document changes */
const CA_SEEN={d:undefined,p:caPartsOf(null),l:caLvOf(null),x:paxOf(null),s:caSinceOf(null)};
function caLive(){const d=typeof RCTRL==='object'&&RCTRL.states?RCTRL.states[CA_DOC]:undefined;if(d!==CA_SEEN.d){CA_SEEN.d=d;CA_SEEN.p=caPartsOf(d);CA_SEEN.l=caLvOf(d);CA_SEEN.x=paxOf(d);CA_SEEN.s=caSinceOf(d);}return CA_SEEN.p;}
/* the Pax switches as this page last heard them, from the same document */
function paxLive(){caLive();return CA_SEEN.x||paxOf(null);}
/* whether a Pax feature runs for the nation on this page */
function paxHere(sw,part){return paxOn(REG&&REG.id,sw,part);}
/* when each part went live, from the same document */
function caSinceLive(){caLive();return CA_SEEN.s||caSinceOf(null);}
/* the levers as this page last heard them, from the same document (in the Forbidden Reach, the Reach's own copy) */
function caLvLive(){caLive();return CA_SEEN.l||caLvOf(null);}
/* whether a group's lever lets it run for the nation on this page */
function caLvHere(group){return caLvOpen(REG&&REG.id,group);}
/* whether a part is on for the nation on this page (an observed region's, in observing and the player view) */
function caHere(part){return caOn(REG&&REG.id,part);}
/* pause-rules: the pause of region reg's wars that holds at t, or null, from the same document (#846; functions/ca-pause-core.js:
   pausesOf, pauseOn, pauseClock; test/ca-pause-page.test.mjs keeps them the same) */
const CA_PZ_WHY=Object.freeze({admin:'The wars of this region are paused',live:'The wars of this region are paused while the new armies take their posts',truce:'The wars of this region are paused for the holidays'});
function caPzOf(data,reg,t){const z=data&&typeof data==='object'&&data.pz,p=z&&typeof z==='object'&&!Array.isArray(z)&&caHas(z,reg)?z[reg]:null;
  return p&&typeof p==='object'&&typeof p.i==='string'&&/^[A-Za-z0-9]{4,20}$/.test(p.i)&&Number.isFinite(p.a)&&Number.isFinite(p.x)&&p.x>=p.a&&caHas(CA_PZ_WHY,p.w)&&t>=p.a&&t<p.x?p:null;}
/* where a march that a pause holds up is at t: from the pause's start to its end, where it will be at the end */
const caPzClock=(pu,t)=>pu&&Number.isFinite(pu.f)&&Number.isFinite(pu.n)&&t>=pu.f&&t<pu.f+pu.n?pu.f+pu.n:t;
/* pause-rules end */
function caPzOn(t){return caHere('ca1')&&REG?caPzOf(typeof RCTRL==='object'&&RCTRL.states?RCTRL.states[CA_DOC]:null,REG.id,t===undefined?Date.now():t):null;}
function caPzSay(){const p=caPzOn(),now=Date.now();return `${CA_PZ_WHY[p?p.w:'admin']}${p?` until ${peaceWhen(p.x,now)}`:''}. No march sets out, no war begins and no battle is fought before that is over.`;}
/* whether an edict may come up for the nation on this page: an edict of the update names its part (ca) and may name its
   lever (lv), and comes up only where both let it (regionIssueOk asks, for every pool) */
function caIssueOn(i){return !i||!i.ca||(caHere(i.ca)&&(!i.lv||caLvHere(i.lv)));}
/* Admin portal › Forbidden Reach: the switches, read only (the go-live switch that turns them on is part 0, PR 15), and
   each part's switch region by region (part 0, PR 18; #780): the Forbidden Reach, where every part is always on and which
   stays open until the last part ships, then every real region as the switches have it */
function caAdmSection(){
  const L=caLive(),keys=Object.keys(CA_PARTS),on=keys.filter(k=>L[k]);
  const regs=(typeof REGIONS!=='undefined'&&Array.isArray(REGIONS)?REGIONS:[]).filter(R=>R&&R.id&&R.id!==CA_REG);
  const cell=(reg,k)=>caOn(reg,k,L)?'<td class="ca-m on">On</td>':'<td class="ca-m"><span aria-hidden="true">·</span><span class="sr">Off</span></td>';
  const row=(reg,name,note)=>`<tr data-ca-reg="${esc(reg)}"><th scope="row">${esc(name)}${note?`<br><span class="hint">${esc(note)}</span>`:''}</th>${keys.map(k=>cell(reg,k)).join('')}</tr>`;
  return `<section class="section ca-adm" aria-labelledby="ca-adm-h"><h2 class="h2" id="ca-adm-h">The switches</h2>
    <p class="hint" id="ca-adm-sum">Every part of the update is on in the Forbidden Reach. In the real regions a part stays dark until its switch is turned on. ${on.length?`On in the real regions: ${on.length} of ${keys.length}.`:'All of them are off in the real regions.'}</p>
    <div class="tbl-wrap"><table class="tbl ca-adm-t"><thead><tr><th>Part</th><th>Key</th><th>Real regions</th></tr></thead><tbody>${keys.map(k=>`<tr data-ca-part="${k}"><td>${esc(CA_PARTS[k])}</td><td><code>${k}</code></td><td>${L[k]?'<b>On</b>':'Off'}</td></tr>`).join('')}</tbody></table></div>
    <details class="ca-adm-by"><summary>Region by region: each part’s switch in the Forbidden Reach and the ${regs.length} real regions</summary>
    <p class="hint">The Forbidden Reach stays open until the last part ships, and every part goes live there first. A part turned on is on in every real region at once.</p>
    <div class="tbl-wrap"><table class="tbl ca-adm-m"><thead><tr><th scope="col">Region</th>${keys.map(k=>`<th scope="col"><abbr title="${esc(CA_PARTS[k])}">${k}</abbr></th>`).join('')}</tr></thead><tbody>
    ${row(CA_REG,'The Forbidden Reach','always on: testing')}${regs.map(R=>row(R.id,R.name||R.id,'')).join('')}</tbody></table></div></details></section>`+(typeof paxAdmSection==='function'?paxAdmSection():'')+(typeof caLvSection==='function'?caLvSection():'');
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca={CA_REG,CA_DOC,CA_PARTS,CA_OPS,CA_FIELDS,CA_GROUPS,CA_LV_STATES,caPartsOf,caOn,caLive,caHere,caLvOf,caLvOpen,caLvLive,caLvHere,caSinceOf,caSinceLive,caIssueOn,PAX_SW,paxOf,paxOpen,paxOn,paxLive,paxHere,paxSees};}catch(e){}
function maintenanceView(){return `<div class="found maintenance"><header class="found-head"><span class="wordmark">Edictum</span></header><p class="eyebrow">${esc(REG.name)}</p><h1 class="display">${regMode(REG.id)==='coming_soon'?'Coming soon':'Region maintenance'}</h1><p class="lede" role="status">${regionMessage(REG.id)}</p><p>Your nation and its saved progress are kept. This page will reopen when the region is enabled.</p><div class="row"><button class="btn" data-act="region-recheck">Check again</button><button class="btn ghost" data-act="sup-new">Contact support</button></div><div class="side-foot maintenance-account"></div>${RCTRL.err?`<p class="err">${esc(RCTRL.err)}</p>`:''}</div>`;}
/* the page's Check again (its click was in the portal's handler, 0500, until that became part of the staff pages' file) */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="region-recheck"]');if(el)regionControls();});
/* a region's active players from summaries: saved since `since`, and saved before it but kept awake by a
   holiday after that save (holiday mode: e is the time the nation counts as active until). null if the
   count could not be had; the holiday part counts nothing if it fails */
function sumActive(reg,since){
  /* a summary dated more than a day ahead is not counted: the rules no longer take one, and it would never fall dormant */
  return Promise.all([S.db.count('summaries',[['reg','==',reg],['t','>',since],['t','<=',Date.now()+DAY]]),Promise.resolve().then(()=>S.db.count('summaries',[['reg','==',reg],['t','<=',since],['e','>',since]])).catch(()=>0)])
    .then(([a,b])=>a==null?null:a+(Number(b)||0),()=>null);
}
function regStatsSoon(maxAge){
  if(S.mode==='local'||!S.db||typeof S.db.count!=='function'||RSTAT.busy||Date.now()-RSTAT.at<(maxAge||3e5))return;
  RSTAT.busy=true;const since=dormSince(Date.now());
  Promise.all(REGIONS.map(R=>sumActive(R.id,since).then(n=>[R.id,n]))).then(rs=>{
    for(const [id,n] of rs)if(n!=null)RSTAT.n[id]=n;
    RSTAT.at=Date.now();RSTAT.busy=false;
    try{if(typeof RGC!=='undefined'&&RGC.cat==='region')rgcTabsPaint();}catch(e){}
    if(!S.nation&&foundAutoRegion())return;
    if(S.view==='world'||!S.nation)render();
  });
}
function regNamesSoon(id){
  if(!id||id===REG.id||S.mode==='local'||!S.db||Date.now()-(RSTAT.nat[id]||0)<3e5)return;
  RSTAT.nat[id]=Date.now();
  const since=dormSince(Date.now()),Q=S.db.collection('summaries').where('reg','==',id);
  Promise.all([Q.where('t','>',since).where('t','<=',Date.now()+DAY).orderBy('t','desc').limit(100).get(),(()=>{try{return Q.where('t','<=',since).where('e','>',since).limit(20).get().catch(()=>({docs:[]}));}catch(e){return {docs:[]};}})()]).then(([qs,qh])=>{
    RSTAT.names[id]=qs.docs.concat(qh.docs).map(d=>d.data()).filter(x=>x&&x.name).sort((a,b)=>(Number(b.pop)||0)-(Number(a.pop)||0)).map(x=>({name:String(x.name).slice(0,40)}));
    if(S.view==='world')render();
  },()=>{RSTAT.nat[id]=0;});
}
function regPlayers(id){
  const out=[];
  if(id===REG.id){const all=S.worldAll||{};for(const k of Object.keys(all))if(all[k].reg===id&&k!==S.uid)out.push(all[k]);}
  else out.push(...(RSTAT.names[id]||[]));
  if(S.nation&&!OBS&&(S.nation.reg||'meridian')===id)out.push({name:S.nation.name,me:1});return out;
}
function regCount(id){return id!==REG.id&&RSTAT.n[id]!=null?RSTAT.n[id]:regPlayers(id).length;}
/* a region takes no new nations once REGION_CAP active nations live there (moving in is still allowed) */
function regFull(id){const n=Math.max(RSTAT.n[id]||0,id===REG.id?regPlayers(id).length:0);return n>=regCap(id);}
/* a newcomer who has not chosen a region and finds this one full is sent to the fullest region with room,
   so players gather rather than spread thin; once per tab, and never once they have changed the name the
   form suggested (RSTAT.nm0, kept when the founding page first draws) */
function foundAutoRegion(){
  if(tabPassive)return false;
  let chose=null;try{chose=localStorage.getItem('statehood.region');if(sessionStorage.getItem('statehood.autoreg'))return false;}catch(e){return false;}
  /* not on local test hosts: browser suites expect players to stay in the region they open */
  const quiet=Date.now()<QUIET_FIRST_UNTIL&&!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)&&!regDisabled(REG.id)&&REGIONS.every(R=>regDisabled(R.id)||RSTAT.n[R.id]!=null);
  if(chose||S.draftKept||!(regFull(REG.id)||quiet)||(S.draft&&S.draft.name!==RSTAT.nm0))return false;
  const open=REGIONS.filter(R=>R.id!==REG.id&&!regFull(R.id)&&!regDisabled(R.id)&&(!quiet||regFull(REG.id)||(RSTAT.n[R.id]||0)<(RSTAT.n[REG.id]||0))).sort((a,b)=>Date.now()<QUIET_FIRST_UNTIL?(RSTAT.n[a.id]||0)-(RSTAT.n[b.id]||0):(RSTAT.n[b.id]||0)-(RSTAT.n[a.id]||0));
  if(!open.length)return false;
  draftKeep(open[0].id);try{localStorage.setItem('statehood.region',open[0].id);sessionStorage.setItem('statehood.autoreg','1');}catch(e){return false;}
  location.reload();return true;
}
function worldCard(R,now){
  const here=R.id===REG.id,disabled=regDisabled(R.id),pc=regCount(R.id),nn=regNpcNames(R).length,sel=S.wrSel===R.id;
  const chip=here?` <span class="chip ok">${OBS?obsWord():'You are here'}</span>`:OBS&&R.id===HOME_REG.id?' <span class="chip">Your region</span>':'';
  return `<article class="wr-card${here?' here':''}${sel?' sel':''}${disabled?' region-disabled':''}"><button class="wr-pick" data-act="wr-sel" data-id="${R.id}" aria-expanded="${sel}"${disabled?' disabled':''}><canvas class="wr-map" data-wr="${R.id}" width="226" height="124" aria-hidden="true"></canvas>
    <span class="wr-b"><span class="wr-n">${esc(R.name)}${chip}${disabled?` <span class="chip">${regLabel(R.id)}</span>`:''}</span><span class="wr-s">${esc(R.short)}</span>
    <span class="wr-meta">${esc(regClimate(R))} · ${nn} computer nations · ${pc===1?'1 player':pc+' players'}</span></span></button></article>`;
}
function worldDetail(R,now){
  /* one of the lazy regions (regxLoad): its description, alliances and nations come with its own file, and the page
     is drawn again when they are in */
  if(R.lz&&!R.lzP&&Date.now()-(R.lzErr||0)>=2e4){const again=()=>{if(S.view==='world'&&S.wrSel===R.id)render();};regxLoad(R).then(again,again);}
  const lz=!!R.lz,here=R.id===REG.id,npcs=R.id==='meridian'?NPCS_MER:R.npcs||[],pl=regPlayers(R.id),n=S.nation,wait=moveWait(n,now);
  const nat=lz?`<li class="hint">${R.lzP?'Loading its computer-run nations…':'Its computer-run nations could not be loaded just now. Open the region again in a moment.'}</li>`:npcs.slice().sort((a,b)=>b.pop-a.pop).map(x=>`<li class="mem"><span class="mflag">${flagSVG(x.flag,'Flag of '+x.name)}</span><span class="mem-n"><b>${esc(x.name)}</b><span class="mem-s">The ${esc(x.pretitle)} of ${esc(x.name)} · <span class="fmu-no">“${esc(x.motto)}”</span></span></span><span class="mem-v">${fmtPop(here&&NPC_BY_ID[x.id]?popNow(NPC_BY_ID[x.id]):x.pop*NPC_POP)}</span></li>`).join('');
  const blocs=(R.id==='meridian'?[{name:'The Iron Compact'},{name:'The Meridian League'}]:R.blocs||[]).map(b=>esc(b.name));
  let act='';
  /* a visit (obsEnter): the region read-only, as its players see it, while the nation stays at home */
  const vis=here||regDisabled(R.id)&&!S.isOwner?'':obsRegionBtn(R.id,'btn ghost'),visHint=vis&&!OBS?`<p class="hint wr-vis">${S.isOwner?'Observe':'Visit'} to look round ${esc(R.the)} as its players see it, read-only: its map, nations, board, Census and Assembly. ${esc(n.name)} stays at home.</p>`:'';
  if(OBS)act=here?`<p class="hint">You are ${obsWord(1)} this region, read-only.</p><div class="row"><button type="button" class="btn ghost" data-act="obs-exit">Return to my nation</button></div>`:`<div class="row">${obsRegionBtn(R.id,'btn')}</div>`;
  else if(regDisabled(R.id))act=`<p class="err">${regionMessage(R.id)}</p>${vis?`<div class="row">${vis}</div>`:''}`;
  else if(here)act=`<p class="hint">${esc(n.name)} lives here${n.mvAt?`, since ${fmtDate(n.mvAt)}`:''}.</p>`;
  else if((R.id===RP_RID||REG.id===RP_RID)&&typeof rpmAct==='function')act=rpmAct(R,vis,visHint);
  else if(wait>0)act=`<p class="hint">You moved on ${fmtDate(n.mvAt)}. The next move is possible in <b data-mvcd="${(n.mvAt||0)+MOVE_CD}">${fmtWait(wait)}</b>.</p>${vis?`<div class="row">${vis}</div>${visHint}`:''}`;
  else if(S.wrAsk===R.id&&cquHeld().length)act=`<div class="war-box wr-ask wr-held"><p class="war-k">${esc(n.name)} cannot move now</p><ul class="wr-cons">${cquHeld().map(t=>`<li>${esc(t)}</li>`).join('')}</ul><div class="row"><button class="btn ghost" data-act="wr-cancel">Stay</button></div></div>`;
  else if(S.wrAsk===R.id){const P=movePlan(n),bk=RES.filter(r=>P.back[r]).map(r=>`${P.back[r]} ${resName(r)}`);
    act=`<div class="war-box wr-ask"><p class="war-k">Move ${esc(n.name)} to ${esc(R.name)}?</p>
      <p>Your people, laws, cabinet, treasury, history, honours and museum come with you. Your land starts again from the core round a new capital that you choose on arrival, and three quarters of the land credits you have earned can be spent again there.</p>
      <ul class="wr-cons"><li>Left behind: ${P.held} ${P.held===1?'hex':'hexes'} of land${P.left.length?` and ${P.left.length===1?'the city of '+esc(cityLabel(n,P.left[0])):P.left.length+' cities'}`:''}.${bk.length?` Half their building materials come with you: ${esc(list(bk))}.`:''}</li>
        <li>Your capital’s buildings are packed up and rebuilt at the new capital.</li>
        ${P.earned?`<li>Land credits: you keep ${P.earned-P.lose} of the ${P.earned} you have earned${P.lose?`, and lose ${P.lose} in the move`:''}.</li>`:''}
        ${P.wars?`<li>Your ${P.wars===1?'war ends':P.wars+' wars end'}.</li>`:''}${P.al?`<li>You leave ${esc(P.al.name)}.</li>`:''}${P.deals?`<li>${P.deals===1?'Your trade deal lapses':'Your '+P.deals+' trade deals lapse'}.</li>`:''}
        <li>You cannot move again for 14 days.</li></ul>
      <div class="row"><button class="btn danger solid" data-act="wr-go" data-id="${R.id}">Move to ${esc(R.name)}</button><button class="btn ghost" data-act="wr-cancel">Stay</button></div></div>`;}
  else act=`<div class="row"><button class="btn" data-act="wr-ask" data-id="${R.id}">Move here…</button>${vis}</div>${visHint}`;
  return `<section class="wr-detail" aria-label="${esc(R.name)}"><div class="wr-dmap"><canvas class="wr-map big" data-wr="${R.id}" width="452" height="248" aria-hidden="true"></canvas></div>
    <div><p class="eyebrow">${esc(regClimate(R))}</p><h2 class="h2" style="margin-top:4px">${esc(R.name)}</h2><p>${esc(R.desc||R.short)}</p>
    ${blocs.length?`<p class="hint">Alliances: ${list(blocs)}.</p>`:''}
    ${pl.length?`<p class="hint">Player nations: ${esc(list(pl.map(p=>p.name)))}.</p>`:'<p class="hint">No player nations yet.</p>'}
    ${act}</div>
    <h3 class="lbl-h" style="grid-column:1/-1">Computer-run nations</h3><ul class="mems" style="grid-column:1/-1">${nat}</ul></section>`;
}
VIEWS_EXT.world=now=>{
  const n=S.nation,wait=moveWait(n,now),sel=REG_BY_ID[S.wrSel]||null;
  /* a fresh visit to this page counts again if the counts are more than 15 seconds old */
  const now0=Date.now();regStatsSoon(now0-(RSTAT.seen||0)>1e4?15e3:3e5);RSTAT.seen=now0;if(sel)regNamesSoon(sel.id);
  if(S.moving)return `<div class="empty wr-moving"><p class="empty-h">Packing up for ${esc(S.moving)}</p><p>The archives are crated, the anthem is folded, and the capital’s buildings are numbered brick by brick.</p></div>`;
  return `<header class="vh"><p class="eyebrow">Atlas of the known world</p><h1>The World</h1><p>${REGIONS.length} regions, each with its own lands and nations. ${OBS?`You are ${obsWord(1)} ${esc(REG.the)}, read-only. Choose another region to ${S.isOwner?'observe':'visit'} it, or return to your nation.</p></header>`:`${esc(n.name)} lives in ${esc(REG.the)}. You can move to another region: your nation comes with you, but your land starts again, and after a move you must wait 14 days before the next.</p></header>
    <p class="wr-status">${wait>0?`Next move possible in <b data-mvcd="${(n.mvAt||0)+MOVE_CD}">${fmtWait(wait)}</b>, on ${fmtDate((n.mvAt||0)+MOVE_CD)}.`:cquHeld().length?'You cannot move now. '+esc(cquHeld().join(' ')):'You are free to move.'}${n.mvN?` ${esc(n.name)} has moved ${n.mvN===1?'once':n.mvN+' times'}.`:''}</p>`}
    ${sel?worldDetail(sel,now):''}
    <div class="wr-grid">${regionsByAvail().map(R=>worldCard(R,now)).join('')}</div>`;
};
/* small maps of each region: drawn one per frame, cached */
const WR_PREV=new Map();
/* Their terrain is kept between visits (22 Dec 2026), in the relief's IndexedDB store: working out 38 regions' land took
   most of a second on a PC at each session's first look at the World page. A kept one is taken only under this page's
   key: the map generators' own fingerprint (RV_SIG, build.py) and the region's geography. The player's own region is
   read from its map, never kept. */
const WRK={m:null,p:null,t:0};let wrGeom=null;
const wrkKey=R=>['wt1',RV_SIG,R.id,hash(JSON.stringify(R.geo||0)).toString(36)].join('|');
/* reads what is kept, once a page; a store that does not answer is not waited for */
function wrkLoad(){
  if(WRK.p)return WRK.p;
  const kept=rlfDB().then(db=>new Promise(ok=>{const q=db.transaction('kv').objectStore('kv').get('wrt');q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null);})).catch(()=>null);
  return WRK.p=Promise.race([kept,new Promise(ok=>setTimeout(ok,600))]).then(v=>{if(!WRK.m)WRK.m=v&&typeof v==='object'&&!Array.isArray(v)?v:{};});
}
function wrkTake(R,N){const v=WRK.m&&WRK.m[R.id];return v&&v.k===wrkKey(R)&&v.T instanceof Uint8Array&&v.T.length===N?v.T:null;}
function wrkKeep(R,T){
  if(!WRK.m)return;WRK.m[R.id]={k:wrkKey(R),T:Uint8Array.from(T)};clearTimeout(WRK.t);
  WRK.t=setTimeout(()=>{rlfDB().then(db=>{db.transaction('kv','readwrite').objectStore('kv').put(WRK.m,'wrt');}).catch(()=>{});},1500);
}
function regionPreview(R){
  if(WR_PREV.has(R.id))return WR_PREV.get(R.id);let v;
  if(R.id===REG.id)v={G:MAP,T:MAP.T,npc:Object.values(MAP.npcLoc)};
  else if(R.id==='meridian'){const m=embedLegacy(legacyMap());v={G:m,T:m.T,npc:Object.values(m.npcLoc)};}
  else{const G=wrGeom||(wrGeom=genGeom(113,71));let T=wrkTake(R,G.N);if(!T){T=genTerrain(G,R.geo,R.id);wrkKeep(R,T);}v={G,T,npc:[]};}
  WR_PREV.set(R.id,v);return v;
}
function drawRegionPreview(cv){
  const R=REG_BY_ID[cv.dataset.wr];if(!R)return;const P=regionPreview(R),{G,T}=P,w=cv.width,h=cv.height,g=cv.getContext('2d');if(!g)return;
  const cs=getComputedStyle(document.documentElement),C=k=>cs.getPropertyValue(k).trim();
  const col=[C('--sea'),C('--sea-2'),C('--land'),C('--hill'),C('--mount')];
  g.fillStyle=col[0];g.fillRect(0,0,w,h);
  const sx=w/G.W,sy=h/G.H,cw=Math.max(1,G.W/G.COLS*sx)+0.6,ch=Math.max(1,G.H/G.ROWS*sy)+0.6;
  for(let t=1;t<=4;t++){g.fillStyle=col[t];for(let i=0;i<G.N;i++)if(T[i]===t)g.fillRect(G.cx[i]*sx-cw/2,G.cy[i]*sy-ch/2,cw,ch);}
  try{rvPreview(g,R,sx,sy,w);}catch(e){}
  g.fillStyle=C('--ink');for(const c of P.npc){g.beginPath();g.arc(G.cx[c]*sx,G.cy[c]*sy,Math.max(1.6,w/150),0,Math.PI*2);g.fill();}
  cv.dataset.done='1';
}
let wrQ=false;
function wrDrawSoon(){if(wrQ)return;wrQ=true;requestAnimationFrame(function step(){const c=document.querySelector('canvas.wr-map:not([data-done])');if(!c){wrQ=false;return;}try{drawRegionPreview(c);}catch(e){c.dataset.done='x';}requestAnimationFrame(step);});}
try{new MutationObserver(()=>{if(document.querySelector('canvas.wr-map:not([data-done])'))wrDrawSoon();}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
setInterval(()=>{for(const el of document.querySelectorAll('[data-mvcd]')){const v=+el.dataset.mvcd-Date.now();el.textContent=v>0?fmtWait(v):'now';}},15000);
document.addEventListener('click',e=>{
  const regionSummary=e.target.closest('.fr-more>summary');
  if(regionSummary){S.frMore=!regionSummary.parentElement.open;return;}
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='wr-sel'){S.wrSel=S.wrSel===el.dataset.id?null:el.dataset.id;S.wrAsk=null;render();if(S.wrSel){const d=document.querySelector('.wr-detail');if(d)d.scrollIntoView({block:'nearest'});}return;}
  if(a==='wr-ask'){S.wrAsk=el.dataset.id;render();return;}
  if(a==='wr-cancel'){S.wrAsk=null;render();return;}
  if(a==='wr-go'){moveTo(el.dataset.id);return;}
  if(a==='found-region'){
    const id=el.dataset.id;if(el.disabled||!REG_BY_ID[id]||regDisabled(id))return;
    if(id===REG.id){S.frBrowse=false;render();return;}
    draftKeep(id);try{localStorage.setItem('statehood.region',id);if(S.foundFull)sessionStorage.setItem(HM_PEND,JSON.stringify({a:'custom',reg:id,t:Date.now()}));}catch(e){}HM.leaving=true;location.reload();return;
  }
  if(a==='found-browse'){S.frBrowse=!S.frBrowse;render();return;}
});
/* The founding draft survives a change of region (which reloads the page: every region has its own map)
   and a reload: it waits in localStorage (for a day) until the nation is founded, so closing the browser keeps it. The capital's hex
   belongs to one region's map, so it comes back only in the same region. */
const DRAFT_SS='statehood.draft';
function draftKeep(reg){if(S.nation||!S.draft)return;try{localStorage.setItem(DRAFT_SS,JSON.stringify({reg:reg||REG.id,at:Date.now(),d:S.draft}));}catch(e){}}
function draftRestore(){
  let p=null;try{p=JSON.parse(localStorage.getItem(DRAFT_SS)||'null');}catch(e){}
  if(!p||typeof p!=='object'||!p.d||typeof p.d!=='object'||!(Date.now()-(Number(p.at)||0)<DAY))return null;
  const base=newDraft(),d=p.d;
  for(const k of Object.keys(base)){const v=d[k];if(v==null)continue;
    if(k==='answers'){if(Array.isArray(v)&&v.length===base.answers.length&&v.every(x=>x===0||x===1||x===2))base.answers=v.slice();}
    else if(k==='loc'){if(p.reg===REG.id&&v&&typeof v==='object')base.loc=v.m===MAP_NUM?{...v,m:MAP_VER}:v;}
    else if(k==='flag'){if(typeof v==='object'&&!Array.isArray(v))base.flag=v;}
    else if(typeof v===typeof base[k])base[k]=typeof v==='string'?v.slice(0,80):v;}
  /* kept by the page's own form (src/early-form.js), which knows only a name and a type of state */
  if(typeof d.demonym!=='string')base.demonym=demonymOf(base.name);
  S.draftKept=true;return base;
}
window.addEventListener('pagehide',()=>draftKeep());
/* Track summary clicks synchronously above: a redraw can precede the native toggle event.
   Keep the toggle listener for other changes to the details element. */
document.addEventListener('toggle',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('fr-more'))S.frMore=t.open;},true);
/* the region box's map browser: every region's map in miniature, with its players; choosing one keeps the draft */
function foundRegionBrowser(){
  regStatsSoon();
  const known=Object.keys(RSTAT.n).length>0;
  return `<p class="hint">Each region has its own map, computer nations and players. Whatever you fill in below comes with you when you switch.</p>
    <div class="wr-grid fr-grid">${regionsForFounding().map(R=>{const here=R.id===REG.id,full=!here&&regFull(R.id),disabled=regDisabled(R.id),nn=regNpcNames(R).length,c=here||known?regCount(R.id):null;
      return `<article class="wr-card${here?' here':''}${disabled?' region-disabled':''}"><button type="button" class="wr-pick" data-act="found-region" data-id="${R.id}"${here?' aria-current="true"':''}${full||disabled?' disabled':''}><canvas class="wr-map" data-wr="${R.id}" width="226" height="124" aria-hidden="true"></canvas>
        <span class="wr-b"><span class="wr-n">${esc(R.name)}${here?' <span class="chip ok">Chosen</span>':''}${full?' <span class="chip">Full</span>':''}${disabled?` <span class="chip">${regLabel(R.id)}</span>`:''}</span><span class="wr-s">${esc(R.short)}</span>
        <span class="wr-meta">${esc(regClimate(R))} · ${nn} computer nations${c==null?'':` · ${c===1?'1 player':c+' players'}`}</span></span></button></article>`;}).join('')}</div>`;
}
/* choosing a region on the founding page */
/* who lives in the region: its player nations from the live records (the founding map listens to them anyway,
   so this costs no reads), how many were founded this week or were active lately, and a row of their flags,
   topped up with the computer-run nations' */
function foundLifeHTML(){
  const now=Date.now(),npc=npcsUp(null).length,live=S.mode!=='local'&&!!S.worldAll;
  const ps=live?Object.keys(S.world||{}).filter(id=>id!==S.uid).map(id=>S.world[id]).filter(n=>n&&n.name&&n.flag).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)):[];
  const flags=ps.slice(0,9).concat(npcsUp(null).slice().sort((a,b)=>b.pop-a.pop).slice(0,Math.max(0,9-ps.length)));
  const c=live?regCount(REG.id):0,wk=ps.filter(n=>now-(n.founded||0)<7*DAY).length,on=ps.filter(n=>now-(n.updatedAt||0)<15*6e4).length;
  let t;
  if(!live)t=`${npc} computer-run nations live here.`;
  else if(!c)t=`${npc} computer-run nations live here, and no player has founded a nation yet: yours would be the first.`;
  else t=`<b>${c===1?'1 player nation':c.toLocaleString('en-US')+' player nations'}</b> and ${npc} computer-run nations live here${wk?` · <b>${wk}</b> founded this week`:''}${on?` · <b>${on}</b> active in the last 15 minutes`:''}.`;
  return `<ul class="fr-flags" aria-hidden="true">${flags.map(n=>`<li title="${esc(fullName(n))}${n.npc?' (computer-run)':''}"><span class="mflag">${flagSVG(n.flag,fullName(n))}</span></li>`).join('')}</ul><p>${t}</p>`;
}
function updateFoundLife(){const el=document.getElementById('found-life');if(el)el.innerHTML=foundLifeHTML();}
function foundRegionBox(){
  if(RSTAT.nm0==null&&S.draft)RSTAT.nm0=S.draft.name;
  regStatsSoon();
  const full=regFull(REG.id),known=Object.keys(RSTAT.n).length>0;
  const pl=R=>{if(!known&&R.id!==REG.id)return '';const c=regCount(R.id);return ` · ${c===1?'1 player':c+' players'}`;};
  return `<div class="fr-box"><p class="eyebrow">Region</p><p class="fr-now"><b>${esc(REG.name)}</b> · ${esc(REG.short)}</p>
    <div class="fr-life" id="found-life">${foundLifeHTML()}</div>
    ${regDisabled(REG.id)?`<p class="err" role="status">${regionMessage(REG.id)}</p>`:''}
    ${full?`<p class="hint">${esc(REG.name)} is full: it has room for ${regCap(REG.id)} active nations. Choose another region to found your nation.</p>`:''}
    <details class="fr-more"${full||regDisabled(REG.id)||S.frMore?' open':''}><summary>Choose another region (${REGIONS.length} in all)</summary><ul class="fr-list">${regionsForFounding().map(R=>{const f=R.id!==REG.id&&regFull(R.id),disabled=regDisabled(R.id);return `<li class="${disabled?'region-disabled':''}"><button type="button" class="fr-btn${R.id===REG.id?' on':''}" data-act="found-region" data-id="${R.id}"${R.id===REG.id?' aria-current="true"':''}${f||disabled?' disabled':''}><b>${esc(R.name)}${f?' <span class="chip">Full</span>':''}${disabled?` <span class="chip">${regLabel(R.id)}</span>`:''}${!f&&!disabled?hmLabChip(R.id):''}</b><span>${esc(R.short)}</span><span class="hint">${esc(regClimate(R))} · ${regNpcNames(R).length} computer nations${pl(R)}</span></button></li>`;}).join('')}</ul></details>
    <p class="fr-maps"><button type="button" class="linkish" data-act="found-browse" aria-expanded="${!!S.frBrowse}">${S.frBrowse?'Hide the regions’ maps':'See every region on its map'}</button></p>
    ${S.frBrowse?foundRegionBrowser():''}
    <p class="muted fr-first">Where in ${esc(REG.the||REG.name)} your capital stands is your first edict: three advisors, three pins on the map, one choice.</p></div>`;
}

/* ───────── Round 9 (E): dormant nations ─────────
   A player nation whose record has not been saved for DORMANT_DAYS is dormant. Its last activity is its
   updatedAt, which only its owner can move (every save, and a visit: see dormStamp). Nobody can write a
   flag on another player's record, so every viewer works it out from the same records and the clock.
   - Other players: the shared snapshot leaves dormant records out of S.world and S.worldAll (dormSift),
     so the map, the region, rankings, the census, wars, trade, alliances and every extension page forget
     the nation and its land is free (land taken from it in war, sold or handed over stays with the nation that
     has it: sleptWins in territory()). The records stay in DORM.w for what must survive: old letters, board
     posts, a visit page that says the nation sleeps, and the happenings. A viewer's next save drops its
     own wars, deals and alliance with a sleeper, with a calm note, and a war declared before a nation's
     last wake no longer counts (wakeFence in pairWar).
   - The owner: while their own record is dormant the wake screen replaces the game and every save is
     refused, so only the right name wakes it. Waking keeps the nation and restarts its land the way a move
     does, in the same region, without the land-credit loss or the move wait.
   - Nothing is ever deleted. There is no “found a new nation instead”: the clues grow until the name is
     found. Malformed or missing updatedAt counts as active. One dated more than a day ahead (the rules no longer take
   one) counts from the server's time of its last save (_ts), so it falls dormant like any other. */
/* Dormant decay (29 November 2026): a nation now fades in stages before it sleeps, and sleeps after 50 days, not 250
   (functions/fade-rules.js has the same numbers, and the server's side; test/dormant-decay.test.mjs holds them equal).
   Quiet after 14 days, Neglected after 25 (its countryside lapses), Unrest after 35 (its cities break away), Dormant
   after 50, or 30 for a nation played on fewer than 3 days (until 8 December 2026: 30, 50 and 100). The clock began on
   FADE.epoch for everyone: a nation idle before then counts from that day, and the old 250 days still apply where they
   come sooner. An admin may hold the clock (fadeHold/{uid}: FH.u). The rest of it is in "dormant decay" near the end
   of the script. */
const FADE={epoch:(typeof window!=='undefined'&&Number(window.EDICTUM_FADE_EPOCH))||Date.UTC(2026,10,30),quiet:14,neglect:25,unrest:35,dormant:50,old:250,driveBy:30,played:3,
  warn:[21,30,45],rate:0.015,ring:2,revoltGap:5,shift:7,dibs:2,reclaim:7,gw:30,revoltMax:12};
const DORMANT_DAYS=FADE.dormant,DORM_MS=DORMANT_DAYS*DAY,DORM_KEEP=12,DORM_LS='statehood.wake.v1';
const DORM={w:{},all:{},waking:false,boot:Date.now(),tries:null,msg:'',draft:'',help:false,rs:0,letters:0,offered:false};
/* the admins' holds on the clock: uid → until (fadeHold, read by everyone) */
var FH={u:{},reg:'',unsub:null,ready:false};
/* the last activity: updatedAt, or for one dated more than a day ahead the server's time of its last save; 0 when
   it is missing or malformed */
function dormLast(n){const t=n&&n.updatedAt;if(!(typeof t==='number'&&isFinite(t)&&t>0))return 0;return t<Date.now()+DAY?t:n._ts>0&&n._ts<Date.now()+DAY?n._ts:0;}
/* the fade clock (functions/fade-rules.js fadeClock): seen, base (seen, or the epoch if later), real days since seen,
   d days on the clock, drive (played on fewer than 3 days), dz when it falls dormant, held, at(days) */
const fadeMemo=new WeakMap();
const FADE_ID=new WeakMap();
function fadeHoldOf(n){try{const id=n===S.nation?S.uid:FADE_ID.get(n)||n._civicId;if(id&&FH.u[id])return FH.u[id];}catch(e){}return 0;}
function fadeClock(n,now){
  if(!n||n.npc)return null;const l=dormLast(n);if(!(l>0))return null;now=now||Date.now();
  const h=fadeHoldOf(n),k=Math.floor(now/6e4),m=fadeMemo.get(n);if(m&&m.k===k&&m.h===h)return m.v;
  const seen=h>l?Math.min(now,h):l,base=Math.max(seen,FADE.epoch);
  const real=(now-seen-awayIn(n,seen,now))/DAY,d=Math.max(0,(now-base-awayIn(n,base,now))/DAY);
  const fd=+n.founded||0,drive=fd>0&&l-fd<FADE.played*DAY&&!(Array.isArray(n.dorm)&&n.dorm.length);
  const at=days=>base+days*DAY+awayIn(n,base,Infinity);
  const dz=Math.min(seen+FADE.old*DAY+awayIn(n,seen,Infinity),at(drive?FADE.driveBy:FADE.dormant));
  const v={seen,base,real,d,drive,dz,held:h>now,at};fadeMemo.set(n,{k,h,v});return v;
}
/* 'active', 'quiet', 'neglect', 'unrest' or 'dormant' */
function fadeStage(n,now){const c=fadeClock(n,now);now=now||Date.now();if(!c||c.held)return 'active';if(now>=c.dz)return 'dormant';if(c.d>=FADE.unrest)return 'unrest';if(c.d>=FADE.neglect)return 'neglect';if(c.real>=FADE.quiet)return 'quiet';return 'active';}
function isDormant(n,now){if(!n||n.npc)return false;const c=fadeClock(n,now);return !!c&&!c.held&&(now||Date.now())>=c.dz;}
function dozeAt(n){const c=fadeClock(n);return c?c.dz:Infinity;}
/* the summary time before which a nation counts as dormant (for counts from summaries; holds and drive-by nations
   are left to the records) */
function dormSince(now){return now>=FADE.epoch+FADE.dormant*DAY?now-FADE.dormant*DAY:now-FADE.old*DAY;}
/* a World page summary {t, e (holiday end), f (founded)} of a nation that sleeps: the same rule from what a summary holds */
function fadeSumAsleep(a,id,now){
  if(id&&FH.u[id]>now)return false;let seen=Math.max(+a.t||0,+a.e||0);const h=id?+FH.u[id]||0:0;if(h>seen)seen=h;const base=Math.max(seen,FADE.epoch),f=+a.f||0;
  const drive=f>0&&(+a.t||0)-f<FADE.played*DAY;return now>=Math.min(seen+FADE.old*DAY,base+(drive?FADE.driveBy:FADE.dormant)*DAY);
}
/* the shared snapshot: sleepers leave this region's records and the World page's summary (an entry whose full
   record is still awake stays, as a holiday does not count towards sleeping) */
function dormSift(w,all,merge){
  const now=Date.now(),dw=merge?Object.assign({},DORM.w):{},da=merge?Object.assign({},DORM.all):{};let k=0;
  if(w)for(const id of Object.keys(w))if(isDormant(w[id],now)){dw[id]=w[id];delete w[id];k++;}
  if(all)for(const id of Object.keys(all)){const a=all[id],t=a&&a.t;if(typeof t==='number'&&isFinite(t)&&t>0&&t<now+DAY&&fadeSumAsleep(a,id,now)&&!(w&&w[id])){da[id]=a;delete all[id];k++;}}
  DORM.w=dw;DORM.all=da;return k;
}
/* a record can doze off between snapshots: look again once a minute */
function dormResift(now){
  if(S.mode==='local'||!S.world||now-DORM.rs<6e4)return;DORM.rs=now;
  const w=Object.assign({},S.world),all=S.worldAll?Object.assign({},S.worldAll):null;
  if(!dormSift(w,all,true))return;
  S.world=w;if(all)S.worldAll=all;
  if(S.view==='map'){updateMapPanel();redrawMaps();}else if(['region','census','visit','nation','diplomacy','trade','world','messages'].concat(EXT_PAGES).includes(S.view))render();
}
function dormFind(id){return typeof id==='string'&&id!==S.uid&&Object.prototype.hasOwnProperty.call(DORM.w,id)?{id,n:DORM.w[id],dorm:true}:null;}
function dormRec(id){const d=dormFind(id);return d?d.n:undefined;}
function dormList(){return Object.keys(DORM.w).filter(id=>id!==S.uid).map(id=>({id,n:DORM.w[id]}));}
/* a war declared before a nation woke is not its war any more */
function wakeFence(n){let t=(n&&n.founded)||0;if(n&&Array.isArray(n.dorm))for(const e of n.dorm)if(e&&e.b>t)t=e.b;return t;}
function dormWarLive(n,d,id,me){
  const dA=(n.wars&&n.wars[id]&&n.wars[id].t)||0,dB=(d.wars&&d.wars[me]&&d.wars[me].t)||0,decl=Math.max(dA,dB);if(!decl)return false;
  return !(((n.peace&&n.peace[id])||0)>decl&&((d.peace&&d.peace[me])||0)>decl);
}

/* ───────── the owner's own record ───────── */
function dormHeld(){const n=S.nation;return !!n&&!DORM.waking&&isDormant(n);}
/* while the nation sleeps nothing saves it, the game is replaced by the wake screen, and the tick rests */
commit=(f=>function(n){if(dormHeld())return;return f.apply(this,arguments);})(commit);
shell=(f=>function(){if(dormHeld())return dormView();if(!DORM.offered&&S.view==='map')dormOffer();return f.apply(this,arguments);})(shell);
tick=(f=>function(){if(dormHeld())return;const now=Date.now();dormResift(now);dormStamp(now);return f.apply(this,arguments);})(tick);
/* a visit is activity: once the shared copy has arrived, a record more than a day old is saved */
function dormStamp(now){
  const n=S.nation;if(!n||n.npc||!n.name||now-dormLast(n)<=DAY)return;
  if(window.claude&&typeof window.claude.use==='function'&&!S.worldAll&&now-DORM.boot<45000)return;
  commit(clone(n));
}
/* the name: any capitals, extra spaces, accents and a leading “The” do not matter; the full style works too */
function dormKey(s){return String(s==null?'':s).normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’‘`´]/g,"'").replace(/\s+/g,' ').trim().replace(/^the /,'');}
function dormMatch(typed,n){const t=dormKey(typed);return !!t&&(t===dormKey(n.name)||t===dormKey(n.pretitle+' of '+n.name));}
function dormSig(n){return String((n&&n.seed)||'')+':'+((n&&n.founded)||0);}
function dormTries(n){
  const k=dormSig(n);if(DORM.tries&&DORM.tries.k===k)return DORM.tries.n;
  let v=0;try{const o=JSON.parse(localStorage.getItem(DORM_LS)||'null');if(o&&o.k===k&&Number.isInteger(o.n))v=clamp(o.n,0,999);}catch(e){}
  DORM.tries={k,n:v};return v;
}
function dormSetTries(n,v){DORM.tries={k:dormSig(n),n:v};try{if(v)localStorage.setItem(DORM_LS,JSON.stringify(DORM.tries));else localStorage.removeItem(DORM_LS);}catch(e){}}
function dormDate(t){try{return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});}catch(e){return fmtDate(t);}}
function dormScrub(s,n){let o=String(s||'');for(const w of [n.name,n.demonym])if(w&&String(w).trim().length>=2)o=o.split(String(w).trim()).join('…');return o;}
const DORM_NO=['The archivist checks the ledger and shakes her head. That is not the name on the charter.','No nation of that name sleeps in these archives. Take your time.','The archivist reads the name aloud to the sleeping nation. It snores on.','Not that one either. The archivist offers you a biscuit and another go.','The archivist blows the dust off another drawer. Still not it.','A fine name, but not this nation’s. The kettle is on; try again.'];
function dormClues(n,tries){
  const nm=String(n.name||'').trim(),words=nm.split(/\s+/).filter(Boolean),letters=words.join('').length,out=[];
  if(tries>=5)out.push(`The charter is smudged, but the name begins with “${esc(nm.charAt(0).toUpperCase())}” and has ${letters} letters${words.length>1?` in ${words.length} words`:''}.`);
  if(tries>=10){const pat=words.map(w=>[...w].map((c,i)=>i%2?'_':c).join(' ')).join('   '),cap=n.capital&&n.capital!=='the capital'?` Its capital was ${esc(dormScrub(n.capital,n))}.`:'';
    out.push(`Held up to the light, the charter reads <span class="dorm-pat">${esc(pat)}</span>.${cap}`);}
  return out;
}
function dormMsgHTML(n){const c=dormClues(n,dormTries(n));return (DORM.msg?`<p class="dorm-no">${esc(DORM.msg)}</p>`:'')+c.map(x=>`<p class="dorm-clue">${x}</p>`).join('');}
function dormView(){
  const n=S.nation,now=Date.now(),last=dormLast(n),days=Math.floor((now-last)/DAY),hd=document.querySelector('details.dorm-help');if(hd)DORM.help=hd.open;
  return `<div class="found dorm">
  <header class="found-head"><span class="wordmark">Edictum</span><span class="brand-sub">A nation simulator · Region of ${REGION}</span></header>
  <div class="dorm-grid">
    <section class="dorm-main" aria-labelledby="dorm-h">
      <p class="eyebrow">Office of dormant nations</p>
      <h1 class="dorm-h" id="dorm-h">The ${esc(n.pretitle)} of … has slept since ${esc(dormDate(last))}.</h1>
      <p class="lede">Its land has gone back to the wild, and the neighbours have quietly moved the fences. If this nation is yours, type its name to wake it.</p>
      <form class="dorm-form" id="dorm-form" novalidate>
        <label class="lbl" for="dorm-name">The nation’s name</label>
        <div class="name-row"><input class="input" id="dorm-name" value="${esc(DORM.draft)}" maxlength="80" autocomplete="off" autocapitalize="words" spellcheck="false" aria-describedby="dorm-msg"><button class="btn" type="submit">Wake it</button></div>
        <div class="dorm-msg" id="dorm-msg" role="status" aria-live="polite">${dormMsgHTML(n)}</div>
      </form>
      <p class="muted dorm-keep">Its people, laws, cabinet, treasury, history, honours, museum and land credits are as it left them. Only the land starts again: on waking it chooses where its capital stands.</p>
      <details class="dorm-help"${DORM.help?' open':''}><summary>Can’t remember the name?</summary><p>Nothing here is ever deleted. The archivist keeps the charter for as long as it takes, and every wrong guess sends her deeper into the files: after five she can tell you how the name begins and how long it is, and after ten she finds more. Letters and board posts from your nation are where you left them.</p></details>
    </section>
    <aside class="dorm-card" aria-label="From the archive"><div class="pv"><canvas class="guill" data-seed="${hash(String(n.seed||'1')+':dorm')%9973}" data-cx="1.02" data-cy=".97" data-alpha=".3" aria-hidden="true"></canvas><div class="pv-in">
      <p class="eyebrow" style="margin-bottom:12px">From the archive</p><span class="dorm-stamp" aria-hidden="true">Dormant</span>
      <div class="flag-frame">${flagSVG(n.flag,'The sleeping nation’s flag')}</div>
      <p class="hero-pre">The ${esc(n.pretitle)} of</p><p class="dorm-redact" role="img" aria-label="Name withheld"></p>
      <dl class="pv-fr dorm-fr"><div><dt>Founded</dt><dd>${esc(fmtDate(n.founded))}</dd></div><div><dt>Population</dt><dd>${esc(fmtPop(n.pop))}</dd></div><div><dt>Last heard from</dt><dd>${esc(fmtDate(last))}</dd></div><div><dt>Asleep for</dt><dd>${days.toLocaleString('en-US')} days</dd></div></dl>
    </div></div></aside>
  </div></div>`;
}
function dormPaint(){const el=document.getElementById('dorm-msg');if(!el){render();return;}el.innerHTML=dormMsgHTML(S.nation);const i=document.getElementById('dorm-name');if(i){try{i.focus({preventScroll:true});i.select();}catch(e){}}}
function dormTry(typed){
  const n=S.nation;if(!dormHeld())return;
  if(!dormKey(typed)){DORM.msg='Type a name first. Any name will do, though only one will work.';dormPaint();return;}
  if(!dormMatch(typed,n)){const t=dormTries(n)+1;dormSetTries(n,t);DORM.msg=DORM_NO[(t-1)%DORM_NO.length];dormPaint();return;}
  dormWake();
}
/* waking: time stood still for the nation itself, and its land starts again as after a move, here */
function dormWake(){
  const n0=S.nation;if(!dormHeld())return false;
  const now=Date.now(),last=dormLast(n0),gap=Math.max(0,now-last),days=Math.floor(gap/DAY),oldCap=cellOf(n0.loc);
  let P;try{P=movePlan(n0);}catch(e){P={back:{},cap:null};}
  const n=clone(n0);
  /* the same people, stockpile, ministers and leader as on the day it fell silent */
  const st=Object.assign({},START_STOCK,n0.stock||{});for(const r of RES)st[r]=stockLimit(n0,r,num0(st[r])+(P.back[r]||0),st[r]);
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.popAt=now;n.mgAt=now;n.drAt=now;
  n.cab=clone(cabOf(n0));for(const pf of Object.keys(n.cab)){const m=n.cab[pf];if(m&&typeof m.t==='number')m.t=Math.min(now,m.t+gap);}
  n.lt=Math.min(now,(typeof n0.lt==='number'?n0.lt:(n0.founded||last))+gap);n.rsk=Math.floor(now/RESIGN_SLOT);
  /* the land, as in moveTo: no land credits lost (n.mvl) and no move wait (n.mvAt) */
  if(P.cap){const o=clone(P.cap);delete o.c;n.mvCap=o;}else delete n.mvCap;
  /* what others won or got from it stays theirs: that needs what its record says of that land (sleptWins) */
  let kept={bx:[],w:[]};try{kept=sleptKeep(n0,myId());}catch(e){}
  n.cities=[];n.loc=null;n.claims=[];n.conq=[];n.bx=kept.bx;n.rec=[];n.isl=[];n.isx=[];delete n.isw;n.cv=MAP_VER;
  for(const id of Object.keys(n.wars||{}))if(n.wars[id]&&n.wars[id].t)n.wh=(n.wh||[]).concat({w:id,a:n.wars[id].t,b:(n.peace&&n.peace[id]>n.wars[id].t)?n.peace[id]:last}).slice(-40);
  n.wars={};n.peace={};delete n.pterm;
  if(n.alli){n.log.unshift({t:now,k:'aldisband',a:myId(),b:n.alli.name});delete n.alli;}
  if(n.allyOf){n.allyOf='';n.alLeft=now;}
  n.deals=[];n.dealNo=[];n.intel=[];n.exp=null;delete n.exp2;delete n.exp3;delete n.xb;delete n.xso;delete n.xsv;delete n.xtg;n.sent=[];n.gw={};
  n.chain=(n.chain||[]).filter(c=>!c.nb);n.inbox=(n.inbox||[]).filter(e=>!e.nb&&!e.sh);
  delete n.alNpc;delete n.wck;delete n.mig;delete n.geo;
  n.discArc=(n.discArc||[]).concat((n.disc||[]).map(e=>({t:e.t,o:e.o,f:e.f?1:0,k:SITES[e.s]?SITES[e.s].k:'',nm:e.f?(e.nm||(SITES[e.s]?siteDefault(e.s):'')):'',reg:REG.id}))).slice(-200);n.disc=[];
  n.dorm=(Array.isArray(n0.dorm)?n0.dorm:[]).concat({a:last,b:now,...(oldCap>=0?{c:oldCap,...(capHome(n0)!==oldCap?{h:capHome(n0)}:{})}:{}),z:Math.min(now,Math.round(dozeAt(n0))),...(kept.w.length?{w:kept.w}:{})}).slice(-DORM_KEEP);
  n.log.unshift({t:now,k:'wake',a:String(days)});n.log=n.log.slice(0,60);
  DORM.waking=true;try{commit(n);}finally{DORM.waking=false;}
  if(isDormant(S.nation))return false;
  dormSetTries(n0,0);DORM.msg='';DORM.draft='';
  const free=dormOffer(true),cap=S.nation.capital;go('map');
  if(!dormWelcome({days,free,old:oldCap>=0}))toast(`${fullName(S.nation)} stirs after ${days} days, blinks at the light and asks what it missed. ${free?`The hex where ${cap} stood is still free, and is marked on the map: settle there again, or choose anywhere else.`:oldCap>=0?`The hex where ${cap} stood is no longer free, so choose a new place to begin.`:'Choose where it begins.'}`);
  return true;
}
/* Just woken, and not yet settled or moved since: the land went back to the wild while the nation slept, so it begins
   again, here or (dormWelcome) in a quieter region, a move that costs nothing (moveTo's wake: no land credits lost, no
   wait, the capital's packed buildings kept) */
function dormFresh(n){
  const e=n&&!n.npc&&Array.isArray(n.dorm)&&n.dorm[n.dorm.length-1];
  return !!e&&cellOf(n.loc)<0&&!((n.mvAt||0)>e.b)&&!(n.log||[]).some(l=>(l.k==='settle'||l.k==='move')&&l.t>e.b);
}
/* open regions with fewer active nations than this one, quietest first (counted from summaries: regStatsSoon) */
function dormQuiet(){
  const here=regCount(REG.id);
  return REGIONS.filter(R=>R.id!==REG.id&&!regDisabled(R.id)&&!regFull(R.id)&&RSTAT.n[R.id]!=null&&RSTAT.n[R.id]<here).sort((a,b)=>RSTAT.n[a.id]-RSTAT.n[b.id]||REGIONS.indexOf(a)-REGIONS.indexOf(b)).slice(0,3);
}
function dormRegsHTML(){
  const L=dormQuiet(),k=id=>{const v=RSTAT.n[id];return `${v} active ${v===1?'nation':'nations'}`;};
  if(!L.length)return `<p class="hint">${S.mode!=='world'||!S.db?'Other regions can only be counted online.':RSTAT.at?'No open region is quieter than this one just now.':'Counting the other regions…'}</p>`;
  return `<ul class="dwb-regs">${L.map(R=>`<li><span class="dwb-rn"><b>${esc(R.name)}</b><span class="hint">${esc(regClimate(R))} · ${k(R.id)}</span></span><button class="btn ghost small-btn" data-act="dwb-move" data-id="${esc(R.id)}">Move to ${esc(R.name)}</button></li>`).join('')}</ul>`;
}
function dormWelcomeHTML(o){
  const n=S.nation,cap=esc(n.capital),here=regCount(REG.id),room=regCap(REG.id),days=Math.max(0,o.days|0);
  const land=o.free?`The hex where ${cap} stood is still free, and is marked on the map if you want it back.`:o.old?`Others have settled where ${cap} stood, so it needs a new home.`:`${cap} needs a place to stand.`;
  return `<div class="dwb-in"><p class="eyebrow">Office of dormant nations</p>
    <h2 id="dwb-h" tabindex="-1">Welcome back, ${esc(fullName(n))}</h2>
    <p class="dwb-lede">${days.toLocaleString('en-US')} ${days===1?'day has':'days have'} passed since we last heard from you. Your people, laws, cabinet, treasury, honours and land credits are as you left them.</p>
    <p>While you slept, your land went back to the wild and the neighbours were free to claim it. ${land}</p>
    <div class="dwb-opts">
      <section class="dwb-opt"><h3>Begin again in ${esc(REG.name)}</h3><p class="hint">${here} active ${here===1?'nation':'nations'}, room for ${room}.</p><div class="row"><button class="btn" data-act="dwb-stay">Choose a place on the map</button></div></section>
      <section class="dwb-opt"><h3>Or start afresh somewhere quieter</h3><p class="hint">Moving now costs nothing: no land credits lost and no wait. Your capital’s buildings come with you either way.</p><div id="dwb-regs">${dormRegsHTML()}</div></section>
    </div></div>`;
}
/* the welcome back, as a dialog: on waking (o from dormWake), or again from the map panel while dormFresh */
function dormWelcome(o){
  const n=S.nation;if(OBS||!n||!dormFresh(n))return false;
  if(!o){const e=n.dorm[n.dorm.length-1];let free=false;if(Number.isInteger(e.c))try{free=!pickProblem(e.c,territory());}catch(err){}o={days:Math.floor((e.b-e.a)/DAY),free,old:Number.isInteger(e.c)};}
  regStatsSoon(1);
  let d=document.getElementById('dorm-wb');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return false;
  d.id='dorm-wb';d.className='dwb';d.setAttribute('aria-labelledby','dwb-h');d.innerHTML=dormWelcomeHTML(o);
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});
  d.addEventListener('click',ev=>{if(ev.target===d)d.close();});
  d.showModal();try{d.querySelector('#dwb-h').focus({preventScroll:true});}catch(err){}
  /* the other regions' counts arrive a moment later: fill them in while the dialog is open */
  const t0=RSTAT.at;let k=0;const tick=()=>{const box=document.getElementById('dwb-regs');if(!box||!d.open)return;if(RSTAT.at!==t0){box.innerHTML=dormRegsHTML();return;}if(++k<30)setTimeout(tick,500);else box.innerHTML=dormRegsHTML();};setTimeout(tick,500);
  return true;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='dwb-stay'){const d=document.getElementById('dorm-wb');if(d)d.close();if(S.view!=='map')go('map');return;}
  if(a==='dwb-move'){const id=el.dataset.id,d=document.getElementById('dorm-wb');if(d)d.close();moveTo(id,true);return;}
  if(a==='dorm-welcome'){dormWelcome();return;}
});
/* the unsettled flow (“Where does X begin?”) proposes the old capital's hex while it is still free */
function dormOffer(force){
  DORM.offered=true;const n=S.nation;if(!n||cellOf(n.loc)>=0||S.mapPick!=null)return false;
  const e=Array.isArray(n.dorm)&&n.dorm[n.dorm.length-1];if(!e||!Number.isInteger(e.c)||e.c<0||e.c>=MAP.N)return false;
  if(!force&&(n.log||[]).some(l=>l.k==='settle'&&l.t>e.b))return false;
  if((n.mvAt||0)>e.b)return false;/* moved region since waking: the old capital's hex is another map's */
  let ok=false;try{ok=!pickProblem(e.c,territory());}catch(err){}
  if(ok){S.mapPick=e.c;S.mapMsg='';S.mapSel=null;centerMain(e.c,NEAR_Z);}
  return ok;
}
/* the proposal names the old capital when it is the hex on offer */
mapPanel=(f=>function(){
  const h=f.apply(this,arguments),n=S.nation,e=n&&Array.isArray(n.dorm)&&n.dorm[n.dorm.length-1];
  const out=e&&S.mapPick!=null&&S.mapPick===e.c&&cellOf(n.loc)<0?h.replace('<p class="eyebrow">Proposed location</p>',`<p class="eyebrow">Where ${esc(n.capital)} stood before the long sleep</p>`):h;
  /* until it settles, a nation just woken may still take the free move to a quieter region */
  return !OBS&&n&&dormFresh(n)?out+`<div class="dwb-again"><p class="hint">Back from a long sleep: until ${esc(n.capital)} stands somewhere, you may still begin in a quieter region at no cost.</p><button class="btn ghost small-btn" data-act="dorm-welcome">Quieter regions…</button></div>`:out;
})(mapPanel);
document.addEventListener('input',e=>{if(e.target&&e.target.id==='dorm-name'){DORM.draft=e.target.value;}});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='dorm-form'){e.preventDefault();const i=document.getElementById('dorm-name');dormTry(i?i.value:DORM.draft);}});

/* what a record keeps: its dormant periods, a = last activity before the sleep, b = woken, c = the old capital's hex, h = its first one's, where its core was,
   if its government had moved (capHome), z = when
   it fell asleep, w = what it had held of the land others won or got from it (sleptKeep) */
NORM_HOOKS.push((n,d)=>{
  if(!Array.isArray(d.dorm))return;const lim=Date.now()+6e4,out=[];
  for(const e of d.dorm.slice(-DORM_KEEP*2)){if(!e||typeof e!=='object')continue;const a=e.a,b=e.b;
    if(typeof a!=='number'||typeof b!=='number'||!isFinite(a)||!isFinite(b)||a<=0||b<a||b>lim)continue;
    const o={a:Math.round(a),b:Math.round(b)};if(Number.isInteger(e.c)&&e.c>=0&&e.c<1e6)o.c=e.c;if(Number.isInteger(e.h)&&e.h>=0&&e.h<1e6)o.h=e.h;
    if(typeof e.z==='number'&&e.z>=a&&e.z<=b)o.z=Math.round(e.z);
    if(Array.isArray(e.w)){const w=e.w.filter(q=>Array.isArray(q)&&q.length>1&&q.length<=8&&q.every(v=>Number.isInteger(v)&&v>=0)&&q[0]<1e6).slice(-SLEPT_KEEP);if(w.length)o.w=w;}
    out.push(o);}
  if(out.length)n.dorm=out.slice(-DORM_KEEP);
});

