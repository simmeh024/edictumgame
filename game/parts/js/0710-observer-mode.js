/* ───────── observer mode ─────────
   An admin, or a player visiting from the World page, opens another region read-only (OBS, by REG): its world map,
   Region page and board, Census, Assembly, the World page and its nations' pages, as a player there sees them, with a
   bar on every page that leads back. The tab reloads into the region and out of it, so the map, the region's listeners
   and everything worked out from them are the observed region's, and nothing of the reader's own nation is in the
   page. A player sees only what the rules let any player read (obsStaff for the rest). Defined last: these wrap the
   views. */
const OBS_NAV=['map','region','census','world','assembly','wonder','dispatch','community','games'],OBS_VIEWS=OBS_NAV.concat('visit','stats','alliance','ranking');
let obsGoing=false;
/* the observing tab's S.nation: a nation with no land, no clock and no record, which nothing saves */
function obsNation(){const now=Date.now();return normalize({name:'Observer',pretitle:'Observer',leader:'Observer',reg:REG.id,founded:now,popAt:now,issueClock:now,updatedAt:now,claims:[],inbox:[],log:[]});}
/* may this tab observe or visit another region: online and signed in, an admin, or a player with a nation (the
   server's Assembly asks the same, functions/civic.js mayObserve); not from the player view */
function obsCan(){return S.mode!=='local'&&!!S.db&&!!S.uid&&!PV&&!S.banned&&(!!S.isOwner||!!OBS||!!(S.nation&&S.nation.name&&!S.nation.npc));}
/* into a region (and to one of its nations), or back to the reader's own when it is theirs. The Forbidden Reach is
   the admins' alone (docs/forbidden-reach.md; part 0, PR 5): this is the one door into it, and its own database's
   rules refuse everybody else in any case (firestore.forbidden.rules, frIn) */
async function obsEnter(id,visit){
  if(!obsCan()||!REG_BY_ID[id]||obsGoing||id===REGION_FR.id&&!S.isOwner||regDisabled(id)&&!S.isOwner&&id!==HOME_REG.id)return;obsGoing=true;
  try{await flushNow();}catch(e){}
  try{if(id===HOME_REG.id){sessionStorage.removeItem(OBS_KEY);sessionStorage.removeItem(OBS_KEY+'.adm');}else{sessionStorage.setItem(OBS_KEY,id);if(S.isOwner)sessionStorage.setItem(OBS_KEY+'.adm','1');else sessionStorage.removeItem(OBS_KEY+'.adm');}}
  catch(e){obsGoing=false;toast('This browser keeps no session storage, which visiting a region needs.');return;}
  try{history.replaceState(null,'','#'+(visit?'visit/'+encodeURIComponent(visit):id===HOME_REG.id?'nation':'map'));}catch(e){}
  location.reload();
}
function obsExit(){
  try{sessionStorage.removeItem(OBS_KEY);sessionStorage.removeItem(OBS_KEY+'.adm');}catch(e){return;}
  try{history.replaceState(null,'','#nation');}catch(e){}
  location.reload();
}
/* connect() has confirmed the admin: the region's pages may be drawn */
function obsConnected(){S.obsOn=true;}
function obsBar(){return `<div class="obs-bar" role="region" aria-label="${obsWord()==='Observing'?'Observer mode':'Visiting another region'}"><p><b>${obsWord()} ${esc(REG.name)}</b> — read-only${obsWord()==='Observing'?'':'. Your nation stays at home. Open a nation’s page to collect its entry stamp'}</p><button type="button" class="btn small" data-act="obs-exit">Return to my nation</button></div>`;}
function obsWho(){return `<div class="side-who obs-who"><span class="side-name"><span class="side-pre">${obsWord()}, read-only</span><span class="side-nm">${esc(REG.name)}</span></span>${S.isOwner?'<a class="adm-pill" href="#admin" data-act="admin-open" title="Open the admin portal">Admin</a>':''}</div>`;}
/* the ways in: the World page's region (anyone who may, obsCan), the admin portal's region, and a nation of another
   region (obsVisitBtn, the admins'; a player's by its name in the chat or a link to it, natGo) */
function obsRegionBtn(id,cls='btn ghost small'){
  if(!obsCan()||!REG_BY_ID[id]||id===REG.id||regDisabled(id)&&!S.isOwner&&!(OBS&&id===HOME_REG.id))return '';
  return OBS&&id===HOME_REG.id?`<button type="button" class="${cls}" data-act="obs-exit">Return to my nation</button>`:`<button type="button" class="${cls}" data-act="obs-go" data-id="${esc(id)}">${S.isOwner?'Observe':'Visit'} ${esc(regName(id))}</button>`;
}
function obsVisitBtn(reg,id){return S.isOwner&&S.mode!=='local'&&REG_BY_ID[reg]?`<button type="button" class="btn ghost small" data-act="obs-go" data-id="${esc(reg)}" data-visit="${esc(id)}">View nation in ${esc(regName(reg))}</button>`:'';}
/* the pages a tab observing shows: the region's (OBS_VIEWS) and, an admin's, the admin portal (until the sign-in is
   confirmed an admin page may stay: mainView says the region is opening meanwhile) */
function obsView(v){return ADM_VIEWS.includes(v)&&(!!S.isOwner||!S.obsOn)||OBS_VIEWS.includes(v)&&(v!=='stats'||!!S.statsFor&&S.statsFor!==myId())?v:'map';}
/* the map without a nation of one's own: a click selects the nation there */
function obsMapPanel(){
  const T=territory(),i=S.mapSel!=null?T.byId[S.mapSel]:undefined;
  if(i===undefined){const pl=allNations().filter(x=>!x.npc).length;
    return `<p class="eyebrow">${obsWord()}</p><h2 class="mp-h">${esc(REG.name)}</h2><p class="muted">${pl===1?'One nation is':pl+' nations are'} run by players here. Select a nation on the map to see it.</p>`;}
  const x=T.list[i];
  return `<p class="eyebrow">${x.npc?'Computer-run nation':'Player nation'}</p><div class="mp-nat"><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span><h2 class="mp-h">${esc(x.n.name)}</h2></div>
    <p class="muted">${esc(fullName(x.n))} · ${esc(classify(x.n.s))}</p>
    <dl class="mp-dl"><div><dt>Population</dt><dd>${fmtPop(popNow(x.n))}</dd></div><div><dt>Land area</dt><dd>${fmtArea(T.count[i])}</dd></div><div><dt>Army</dt><dd>${armyHid(x)?CLS_BAR:brig(x.n)}</dd></div><div><dt>Alliance</dt><dd>${esc(allianceName(x.id))}</dd></div></dl>
    <div class="row" style="margin-top:16px"><button class="btn ghost" data-act="visit" data-id="${esc(x.id)}">View nation</button></div>`;
}
/* an alliance's page, with its channel, read-only: an admin observing reads every alliance's channel (firestore.rules);
   a player visiting reads none */
function obsChat(A){
  const C=AL.chat;if(C.aid!==A.id)return '<p class="hint" role="status">Opening the channel…</p>';
  if(C.err)return `<p class="err">${esc(C.err)}</p>`;
  if(!C.list.length)return C.ready?'<p class="hint">No messages in this channel yet.</p>':'<p class="hint" role="status">Opening the channel…</p>';
  return `<ol class="al-chat" data-stick="alo:${esc(A.id)}">${C.list.map(m=>`<li class="al-msg"><p class="al-msg-h"><b>${nationLink(m.a,findNation(m.a)?findNation(m.a).n.name:m.nm,false)}</b>${chatDelegateBadge(m.a)}<span class="hint">${esc(rel(m.t))}</span></p>${m.x||!m.gf?`<p class="al-msg-x">${esc(m.x)}</p>`:''}${m.gf?gifHTML(m.gf,{small:true,nm:m.nm}):''}</li>`).join('')}</ol>`;
}
alPageView=(f=>function(){const h=f.apply(this,arguments);if(!obsStaff())return h;const A=politics().al.get(AL.view);if(!A||!A.srv)return h;
  try{alChatConnect();}catch(e){}
  return h+`<section class="dip-sec obs-chan"><h2 class="h2">Channel <span class="hint">· the members’ messages, read-only</span></h2>${obsChat(A)}</section>`;})(alPageView);
go=(f=>function(v){return f.call(this,OBS?obsView(v):v);})(go);
shell=(f=>function(){if(OBS)S.view=obsView(S.view);return f.apply(this,arguments);})(shell);
mainView=(f=>function(){
  if(!OBS)return f.apply(this,arguments);
  if(!S.obsOn)return `<p class="hint" role="status">Opening ${esc(REG.name)}…</p>`;
  try{return f.apply(this,arguments);}catch(e){return `<div class="empty"><p class="empty-h">This page could not be drawn while ${obsWord(1)}</p><p>${esc(e.message)}</p></div>`;}
})(mainView);
navGroups=(f=>function(){const g=f.apply(this,arguments);return OBS?g.map(x=>({...x,items:x.items.filter(([v])=>OBS_NAV.includes(v))})).filter(x=>x.items.length):g;})(navGroups);
mapPanel=(f=>function(){return OBS?obsMapPanel():f.apply(this,arguments);})(mapPanel);
worldMapView=(f=>function(){
  if(!OBS)return f.apply(this,arguments);
  return `<header class="vh"><p class="eyebrow">Cartographer’s office</p><h1>World map</h1><p>${REGION} as its players see it. Select a nation on the map to see it.</p></header>
  <div class="map-layout${mapFsOn('main')?' ml-full':''}">
    <div class="ml-map">${mapBox('main','')}</div>
    <aside class="map-panel" id="map-panel" aria-live="polite">${mapPanel()}</aside>
    <div class="ml-legend">${mapLegend()}</div>
  </div>`;
})(worldMapView);
/* ───────── player view ─────────
   An admin sees one player's game as that player does (PV): their nation as saved, private half too, in their
   region, with their layout, menus and settings; settings kept only in the player's browser are not seen. Nothing can
   be done: commit and every save return early, S.mode is readonly and the adapter refuses all writes and calls. */
let pvGoing=false;
async function pvLoad(db){
  const snap=await db.doc('nations/'+PV.uid).get(),raw=snap.exists?snap.data():null;
  if(!raw){S.pvErr='This player has no nation.';render();return false;}
  if(raw.reg&&raw.reg!==PV.reg&&REG_BY_ID[raw.reg]){pvEnter(PV.uid,raw.reg,LOOK);return false;}
  const n=normalize(LOOK?lookClean(raw):raw);if(LOOK&&LKV.over)return false;if(!n){S.pvErr='Their nation could not be read.';render();return false;}
  S.nation=n;S.pvAt=Date.now();render();return true;
}
function pvEnter(uid,reg,look){
  if(!S.isOwner&&!look||!uid||!REG_BY_ID[reg]||pvGoing)return;pvGoing=true;
  Promise.resolve(OBS||PV?0:flushNow()).catch(()=>{}).then(()=>{
    try{sessionStorage.removeItem(OBS_KEY);sessionStorage.setItem(PV_KEY,uid+'|'+reg+(look?'|l':''));}
    catch(e){pvGoing=false;toast('This browser keeps no session storage, which the player view needs.');return;}
    try{history.replaceState(null,'','#nation');}catch(e){}
    location.reload();});
}
function pvExit(){
  try{sessionStorage.removeItem(PV_KEY);}catch(e){return;}
  try{history.replaceState(null,'','#admin');}catch(e){}
  location.reload();
}
function pvBtn(reg,uid){return S.isOwner&&S.mode!=='local'&&REG_BY_ID[reg]&&uid&&!PV?`<button type="button" class="btn ghost small" data-act="pv-go" data-id="${esc(uid)}" data-reg="${esc(reg)}">View as player</button>`:'';}
function pvBar(){const n=S.nation;return `<div class="obs-bar pv-bar" role="region" aria-label="Player view"><p><b>Viewing as ${esc(n&&n.name?n.name:'a player')}</b> — ${esc(REG.name)}, read-only: nothing can be done or saved${S.pvAt?`, as of ${esc(rel(S.pvAt))}`:''}</p><button type="button" class="btn small" data-act="pv-exit">Leave player view</button></div>`;}
function pvWait(){return S.pvErr?`<div class="empty"><p class="empty-h">The player view could not open</p><p>${esc(S.pvErr)}</p></div>`:`<p class="hint" role="status" style="padding:24px">Opening the player's game…</p>`;}
/* any action that would change their nation is stopped before it is tried */
let pvTap=0;window.addEventListener('pointerdown',()=>{pvTap=Date.now();},{capture:true,passive:true});
commit=(f=>function(n){if(PV){if(Date.now()-pvTap<1500)toast(LOOK?'You are observing: nothing can be changed here.':'Player view: nothing can be done here.');return;}return f.apply(this,arguments);})(commit);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='pv-go'){e.preventDefault();pvEnter(el.dataset.id,el.dataset.reg);return;}
  if(a==='pv-exit'){e.preventDefault();pvExit();return;}
  if(a==='obs-go'){e.preventDefault();obsEnter(el.dataset.id,el.dataset.visit||'');return;}
  if(a==='obs-exit'){e.preventDefault();obsExit();}});

/* ───────── cities, expanded: building levels, a city's mood and its matters, mayors, roads and walls ─────────
   A finished building (not a wonder, a leadership building or the Warehouse, which has tiers of its own) can be upgraded
   five times, one coloured block at a time: grey (common), green (uncommon), blue (rare), purple (epic) and gold
   (legendary). Each block adds a little more of the building's output, upkeep and bonuses than the one before (+10%, +15%,
   +20%, +25%, +30% of the base, so double at gold), and each costs more and takes longer to fit. Buildings raised to the
   old levels 2 and 3 (×1.5 and ×2, before the blocks) count as four and five blocks, so nobody lost output. A city has a mood (0–100) from what
   stands in it, its mayor, its roads and how its last matter went: a thriving city produces 10% more, an uneasy one 5%
   less and a restless one 15% less, and is easier to take. About every two days a city brings the player a matter
   (round two, 28 November 2026: see "city matters, round two" below). A mayor brings one trait. Roads are the map's transport network, built from the city's page; a city
   on a finished road builds 10% faster. Walls (three levels) make the city hex, and a little the hexes next to it,
   harder to take, for whoever holds it. All of it lives in the city's record (my, wl, wu, ne, en, ch, sq; a building's ug, uu),
   so other players work out the same mood and walls.
   The Cities page shows one city at a time: a list (a row of tabs on a phone), what needs the player, a slim
   stockpile, and the city in four tabs: Buildings, Build, People, Defence & roads. */
/* the five upgrade blocks: fx is what the block adds (a share of the building's base effect), cost and h scale the
   building's own cost and build time. The costs were 0.4, 0.6, 0.9, 1.3 and 1.8 until 2026-11-16, when the owner made
   building upgrades 20% dearer (the Warehouse's tiers, WH_UP_K, and the economy levels, EL_COST, with them). Since
   2026-12-22 some buildings' steps have prices of their own instead (UP_PRICE), and since 2026-12-31 those of
   the buildings that unlock from 50 million people cost twice the rule's (UP_DEAR, the same part). */
const CX_UG=[
  {c:'grey',r:'common',fx:0.10,cost:0.48,h:0.5},
  {c:'green',r:'uncommon',fx:0.15,cost:0.72,h:0.8},
  {c:'blue',r:'rare',fx:0.20,cost:1.08,h:1.2},
  {c:'purple',r:'epic',fx:0.25,cost:1.56,h:1.7},
  {c:'gold',r:'legendary',fx:0.30,cost:2.16,h:2.4}
];
const CX_UG_MAX=CX_UG.length,CX_LV=CX_UG.reduce((a,u)=>(a.push(Math.round((a[a.length-1]+u.fx)*100)/100),a),[1]);
const CX_WALL=[null,{cost:{timber:20,iron:10},h:4},{cost:{timber:30,iron:25},h:8},{cost:{timber:30,iron:40,goods:20},h:12}];
const CX_WALL_CITY=0.15,CX_WALL_NEAR=0.05,CX_MAYOR_COST={goods:15};
const CX_TRAITS={
  builder:['Master builder','Buildings and walls in the city go up 15% faster.'],
  steward:['Steward','Buildings in the city produce 10% more.'],
  populist:['Crowd-pleaser','The city’s mood +12.'],
  marshal:['Old soldier','The city is 15% harder to take.'],
  merchant:['Merchant','Your economy +1%.'],
  scholar:['Scholar','Goods +1 a day from the city’s printing presses.']
};
const CX_FIRST=['Ada','Bertil','Cosima','Dario','Edda','Fenna','Gustav','Hester','Ivo','Juno','Kasimir','Liesl','Matteo','Nora','Otto','Petra','Quentin','Rosa','Silas','Tilde','Ulric','Vera','Wim','Yara'];
const CX_LAST=['Ambergast','Bellcastle','Copperwick','Dunmorrow','Ellerby','Fairhallow','Greavesend','Hollandby','Corbelwick','Jessamond','Kettlewade','Larchmont','Merriwell','Nettlebury','Oakhallow','Pennistock','Quarlesby','Rainsfold','Stillmere','Wendlecott','Underhay','Vandermoot','Whitlowe','Yardleigh'];
const CX_MOOD_B={theatre:10,hospital:6,market:4,housing:4,cathedral:8,library:5,colossus:5,factory:-5,mine:-3,oilwell:-4,barracks:-3};
const CX_BANDS=[[75,'Thriving',1.1,'up','Buildings here produce 10% more.'],[50,'Content',1,'','The city is calm: no effect on output.'],[30,'Uneasy',0.95,'warn','Buildings here produce 5% less.'],[0,'Restless',0.85,'down','Buildings here produce 15% less, and the city is 10% easier to take.']];
const CX_EVENTS=[
  {k:'fire',t:'A fire in the warehouse district of {C}',b:'It is out, but three streets need rebuilding, and the fire brigade would like a bigger hose.',o:[{l:'Rebuild properly',c:{timber:15},m:6,x:{f:'bld',v:10,h:48},r:'The new streets are wider, and the hose is enormous.'},{l:'Patch it up',m:-2,x:{f:'out',v:-5,h:48},r:'The patched streets look patched, and the carts go round them slowly.'}]},
  {k:'festival',t:'{C} asks for a festival',b:'The organisers promise music, food and only a moderate number of fireworks.',o:[{l:'Fund it',c:{food:12,goods:6},m:8,s:{happy:1},r:'A fine festival. The fireworks were more than moderate.'},{l:'Not this year',m:-3,n:'bunting',r:'The bunting goes back into its box. Most of it, anyway.'}]},
  {k:'strike',t:'Workers in {C} down tools',b:'They want a shorter week and a longer lunch.',o:[{l:'Meet them halfway',c:{goods:10},m:6,r:'Lunch is now forty-five minutes. Everyone pretends it always was.'},{l:'Stand firm',g:{goods:6},m:-6,n:'strike2',r:'Work resumes, with a great deal of sighing.'}]},
  {k:'harvest',t:'A bumper harvest outside {C}',b:'The granaries are full, and the farmers want to know what to do with the rest.',o:[{l:'Store it',g:{food:15},m:2,r:'The granaries creak contentedly.'},{l:'Give it to the people',m:7,r:'Free bread on every corner. The city will remember.'}]},
  {k:'bridge',t:'{C}’s old bridge creaks',b:'The engineers say it has a year left, or a week. Their report is unclear on this point.',o:[{l:'Rebuild it',c:{timber:12,iron:6},m:5,x:{f:'out',v:5,h:48},r:'The new bridge does not creak. People miss it, slightly.'},{l:'Put up a sign',p:0.7,m:0,r:'The sign says CAUTION. The bridge says nothing, and holds.',f:{m:-6,x:{f:'out',v:-10,h:48},r:'The bridge said something after all. The ferry is very busy this week.'}}]},
  {k:'caravan',t:'A caravan stops in {C}',b:'Its merchants offer goods for timber, at what they call a fair price.',o:[{l:'Trade with them',c:{timber:10},g:{goods:12},m:2,r:'A fair price. Possibly fairer for them.'},{l:'Send them on',m:0,r:'They leave with a great deal of timber they had hoped to sell.'},{l:'Haggle at the Market',b:'market',c:{timber:10},g:{goods:15},m:3,r:'The Market Hall’s traders haggle them down. The merchants leave impressed and poorer.'}]},
  {k:'school',t:'Parents in {C} want a new school',b:'The old one has a roof. Mostly.',o:[{l:'Build one',c:{timber:10,goods:8},m:6,s:{edu:1},r:'A new school, with an entire roof.'},{l:'Mend the roof',m:0,r:'The roof is mended with whatever was lying about. It is mostly roof.'},{l:'Borrow lecturers',b:'university',c:{goods:3},m:5,s:{edu:1},r:'The University lends its lecturers. The children now correct their parents.'}]},
  {k:'flood',t:'The river floods part of {C}',b:'Cellars are full of water and, in one case, of fish.',o:[{l:'Send relief',c:{food:10,timber:8},m:6,r:'Dry socks for everyone, and the fish are returned to the river.'},{l:'Let the city cope',m:-4,x:{f:'out',v:-5,h:48},r:'The city copes. It also writes letters.'},{l:'Send the nurses',b:'hospital',c:{food:4},m:6,s:{health:1},r:'The Hospital’s nurses go door to door with blankets and stern advice about wet socks.'}]},
  {k:'statue',t:'{C} wants a statue',b:'Of whom is still being argued about.',o:[{l:'Pay for it',c:{iron:8,goods:6},m:5,s:{culture:1},r:'A statue of a local baker, after a close vote.'},{l:'Suggest a plaque',m:1,r:'A brass plaque. Nobody can argue with a plaque, though several try.'}]},
  {k:'hat',t:'A thief is caught in {C}',b:'He stole the town clerk’s hat, and possibly the town clerk’s dignity.',o:[{l:'A public trial',m:3,r:'Justice is done, loudly.'},{l:'A quiet pardon',g:{goods:4},m:-2,r:'He returns the hat, and three others nobody had missed.'}]},
  {k:'square',t:'Market day in {C} spills into the streets',b:'The traders want the square widened. The people who live on it want their doorsteps back.',o:[{l:'Widen the square',c:{timber:8,goods:4},m:5,x:{f:'out',v:5,h:72},r:'A bigger square, and fewer doorsteps.'},{l:'Keep the stalls in line',m:1,x:{f:'out',v:-5,h:48},r:'The stalls stand in a very straight line. Nobody buys anything from it.'}]},
  {k:'choir',t:'{C}’s choir is invited abroad',b:'They need coats, a coach and somebody to stop the tenors arguing.',o:[{l:'Send them',c:{goods:8,food:4},p:0.5,m:7,s:{culture:1},r:'They win first prize. The tenors each take the credit.',f:{m:4,r:'They win second prize. The tenors blame each other.'}},{l:'They can sing at home',m:-1,r:'They sing at home, pointedly.'},{l:'Rehearse at the Theatre',b:'theatre',c:{goods:4},m:5,s:{culture:1},r:'A month on a real stage, and they sing so well the trip seems unnecessary.'}]},
  /* 75 more, 2026-11-20 ("so it feels less repeated"); each can be answered from an empty stockpile */
  {k:'clock',t:'The town clock in {C} has stopped',b:'It stopped at ten past four. Some say that is a perfectly good time and should be kept.',o:[{l:'Repair it',c:{iron:5,goods:3},m:4,r:'The clock runs again. Everyone is now late on time.'},{l:'Keep ten past four',m:1,n:'teatime',r:'It is always ten past four in the square. The tea rooms have never been busier.'}]},
  {k:'library',t:'{C} asks for a public library',b:'The only bookseller in town has written a strongly worded letter against it, in a book he would like you to buy.',o:[{l:'Build it',c:{timber:8,goods:6},m:5,s:{edu:1},r:'A library with long tables, and a librarian who can silence a room with one eyebrow.'},{l:'Buy his book instead',m:-1,r:'The book explains why libraries are a passing fad. It is very long.'},{l:'Open a branch',b:'library',c:{goods:3},m:6,s:{edu:1},r:'The Great Library opens a branch. The bookseller joins, and borrows his own book.'}]},
  {k:'lamps',t:'{C}’s streets are dark at night',b:'The night watch carries lanterns, and keeps walking into the same lamppost, which is unlit.',o:[{l:'Light the streets',c:{oil:6,iron:4},m:5,s:{safety:1},x:{f:'def',v:10,h:72},r:'The streets glow. The lamppost has received an apology.'},{l:'Hand out lanterns',m:1,r:'Everyone carries a lantern. The city looks like a slow parade of fireflies.'}]},
  {k:'pigeons',t:'Pigeons have taken over {C}’s town hall',b:'They nest in the council chamber and vote, as far as anyone can tell, more sensibly than the council.',o:[{l:'Hire a falconer',c:{goods:5},m:3,n:'postpigeons',r:'One falcon, a great deal of respect. The pigeons have moved to the post office.'},{l:'Give them a seat',m:1,r:'The pigeons have a seat on the council. Attendance has never been better.'}]},
  {k:'well',t:'The well in {C} tastes of iron',b:'The doctor says it is good for you. The doctor says this about cabbage too.',o:[{l:'Dig a new well',c:{timber:6,iron:4},m:5,s:{health:1},r:'Fresh, clear water. The doctor drinks it with his cabbage.'},{l:'Call it a tonic',p:0.4,g:{goods:6},m:0,r:'The tonic is a hit in the next town, where nobody has tasted it yet.',f:{m:-3,r:'The iron water is sold as a tonic. Nobody buys it twice.'}},{l:'Have it tested',b:'hospital',c:{goods:2},m:4,s:{health:1},r:'The Hospital finds the iron, and a very old spoon. The well is cleaned out.'}]},
  {k:'bees',t:'A swarm of bees settles on {C}’s bell tower',b:'The bell ringer refuses to climb up. The bees refuse to come down.',o:[{l:'Call a beekeeper',c:{goods:4},g:{food:6},m:3,n:'honey',r:'The bees move into proper hives and pay their rent in honey.'},{l:'Ring the bells anyway',p:0.5,m:2,r:'The bees leave in a huff. The bells ring out over a very relieved city.',f:{m:-4,r:'The bells rang once, very briefly, and the bell ringer ran very fast.'}}]},
  {k:'helmet',t:'A farmer near {C} has dug up an ancient helmet',b:'The museum wants it. So does the farmer, who has started wearing it.',o:[{l:'Buy it for the museum',c:{goods:8},m:4,s:{culture:1},r:'The helmet goes on show. The farmer visits it on Sundays.'},{l:'Let him keep it',m:1,r:'He wears it to market. Nobody haggles with him any more.'}]},
  {k:'oven',t:'{C}’s bakers want a town oven',b:'One great oven for everyone’s bread, they say. They have drawn it, and it is enormous.',o:[{l:'Build the oven',c:{timber:6,iron:6},g:{food:8},m:4,r:'The great oven is lit. The whole city smells of toast.'},{l:'Small ovens will do',m:0,r:'The bread is the same as ever. The bakers sigh into it.'}]},
  {k:'drains',t:'{C} has a smell problem',b:'The old drains are full and the summer is long. The perfume sellers are having an excellent year.',o:[{l:'Rebuild the drains',c:{iron:8,timber:4},m:6,s:{health:1},r:'The drains run clear. The perfume sellers are opening a café instead.'},{l:'Wait for rain',p:0.4,m:1,r:'It rained that very night. The city breathes out.',f:{m:-6,x:{f:'out',v:-5,h:48},r:'It rained, eventually. The city held its nose until it did.'}}]},
  {k:'park',t:'{C} wants a park',b:'There is an empty lot by the old mill, and three committees with three different plans for it.',o:[{l:'Plant a park',c:{timber:5,food:4},m:5,s:{env:1},r:'Trees, benches and a pond with one very proud duck.'},{l:'Sell the lot',g:{goods:6},m:-3,r:'A warehouse goes up. It is, everyone agrees, a very nice warehouse.'}]},
  {k:'players',t:'A travelling theatre company reaches {C}',b:'They need a stage, a week, and somebody to play the back half of the horse.',o:[{l:'Give them a stage',c:{timber:6,goods:4},m:6,s:{culture:1},n:'players2',r:'A sell-out week. The back half of the horse got the best reviews.'},{l:'Use the square',m:2,r:'They perform in the square. The pigeons were not consulted.'},{l:'Lend them the Theatre',b:'theatre',c:{goods:2},m:7,s:{culture:1},r:'A week at the Theatre, full every night. They leave the horse behind as thanks.'}]},
  {k:'hattax',t:'{C}’s tax collector has a new idea',b:'He would like to tax hats. He has already counted them.',o:[{l:'Tax the hats',g:{goods:8},m:-4,n:'hats2',r:'Hats are taxed. The city goes bareheaded and catches a cold.'},{l:'Thank him, and no',m:2,r:'He is disappointed, and goes back to counting chimneys.'}]},
  {k:'dogs',t:'{C} holds its first dog show',b:'Entries are open, and one councillor’s dog has been entered in every class, including cats.',o:[{l:'Put up the prizes',c:{goods:4,food:3},m:5,s:{happy:1},r:'A sheepdog wins. The councillor’s dog wins Best Effort.'},{l:'Ribbons for all',m:1,r:'Every dog gets a ribbon. Every dog is delighted.'}]},
  {k:'telescope',t:'An astronomer in {C} wants a telescope',b:'She says a comet is coming. The council says something is always coming.',o:[{l:'Buy her a telescope',c:{iron:4,goods:6},m:3,s:{sci:1},r:'The comet arrives, right on time. She is insufferable about it.'},{l:'Lend her the tower',m:0,r:'She watches from the bell tower, and is deafened every hour.'},{l:'Give her a chair',b:'university',c:{goods:3},m:4,s:{sci:1},r:'The University gives her a chair, a dome and students who ask about comets.'}]},
  {k:'windmill',t:'{C}’s windmill has lost a sail',b:'It still turns, slowly, in a direction the miller describes as unhelpful.',o:[{l:'Fit a new sail',c:{timber:6},g:{food:5},m:3,r:'Four sails again. The flour is back, and so is the miller’s smile.'},{l:'Grind by hand',m:0,x:{f:'out',v:-5,h:48},r:'The flour is coarse, and so is the miller’s language.'}]},
  {k:'doctor',t:'A famous doctor wants to settle in {C}',b:'She asks for a house, a clinic and a garden for her herbs.',o:[{l:'Make her welcome',c:{timber:8,goods:5},m:5,s:{health:1},r:'Her clinic opens to a queue round the block, mostly of people who feel fine.'},{l:'Point her to the inn',m:-1,r:'She stays a week at the inn, then moves to a city that offered a garden.'},{l:'Give her a ward',b:'hospital',c:{goods:3},m:6,s:{health:1},r:'She takes a ward at the Hospital and fills it with herbs, patients and opinions.'}]},
  {k:'potholes',t:'The main road into {C} is all potholes',b:'Carts lose wheels, and one lost its carter, who was found later in a pothole, unhurt and annoyed.',o:[{l:'Pave it',c:{timber:4,iron:6},m:5,x:{f:'bld',v:10,h:48},r:'Smooth paving from the gate to the square. The carters sing.'},{l:'Fill them with gravel',m:0,x:{f:'bld',v:-10,h:48},r:'The gravel lasts a month. The potholes remember where they were.'}]},
  {k:'flying',t:'An inventor in {C} has built a flying machine',b:'He would like money to make it fly. At the moment it hops.',o:[{l:'Fund the next model',c:{iron:6,goods:6},m:3,s:{sci:1},n:'flying2',r:'It flies, for eleven seconds, over the duck pond and then into it.'},{l:'Admire the hop',m:0,r:'He keeps hopping. The children love it.'}]},
  {k:'dance',t:'Young people in {C} want a dance hall',b:'Their elders say dancing was better in their day. Their elders would also like a dance hall.',o:[{l:'Build it',c:{timber:8,goods:4},m:7,s:{happy:1},r:'Full every Saturday, young and old. The old dance better.'},{l:'Dance in the square',m:0,r:'They dance in the square until the neighbours close their shutters, loudly.'}]},
  {k:'tavern',t:'The taverns of {C} want to stay open later',b:'The landlords say it is good for trade. The neighbours say it is good for singing under their windows.',o:[{l:'Allow it',g:{goods:5},m:-2,r:'Trade booms after dark, and so does the singing.'},{l:'Keep the old hours',m:2,r:'Last orders at ten. The neighbours sleep, and the landlords stack the chairs very loudly.'}]},
  {k:'bells',t:'{C}’s bells are out of tune',b:'They ring a note the choirmaster calls “a sort of B”.',o:[{l:'Recast them',c:{iron:8},m:4,s:{culture:1},r:'The bells ring true. The choirmaster weeps, a little.'},{l:'Learn to like it',m:0,r:'The city learns to love a sort of B.'},{l:'Ask the Cathedral',b:'cathedral',c:{iron:3},m:5,s:{culture:1},r:'The Cathedral’s bellfounder recasts them. They ring a true B, and the choirmaster weeps again.'}]},
  {k:'cheese',t:'A cheese contest in {C} has turned nasty',b:'Two dairies accuse each other of using cheese from another town. The judges have fled.',o:[{l:'Appoint new judges',c:{goods:3},m:3,r:'Both dairies win. Both dairies are furious.'},{l:'Taste the evidence',m:1,r:'The council tried every entry, carefully. No verdict, but a very good lunch.'}]},
  {k:'murals',t:'Artists want to paint the walls of {C}',b:'Big pictures on every blank wall, they say. The owners of the walls have been asked. Some of them.',o:[{l:'Pay for the paint',c:{goods:6},m:5,s:{culture:1},r:'Murals everywhere. Most owners are delighted; one now lives inside a whale.'},{l:'Public walls only',m:1,r:'The town hall is painted as a sunset. It suits it.'}]},
  {k:'crows',t:'Crows are eating the fields outside {C}',b:'The scarecrows were tried. The crows sat on them.',o:[{l:'Hire boys with rattles',c:{goods:3},g:{food:8},m:2,r:'The fields are saved. The rattles can be heard in the next region.'},{l:'Let the crows eat',p:0.5,m:1,r:'The crows eat their fill and leave the rest. The scarecrows are given a medal.',f:{m:-3,r:'The crows eat well. The farmers do not, and say so.'}}]},
  {k:'ghost',t:'People in {C} say the old mill is haunted',b:'Lights at night, a moaning sound and a smell of pipe smoke. The last miller did smoke a pipe.',o:[{l:'Send investigators',c:{goods:3},m:3,r:'The ghost is a night watchman with a pipe and a sad song. He has been given a better shift.'},{l:'Sell ghost tours',g:{goods:5},m:1,n:'ghostcut',r:'The ghost tours sell out. The ghost, it turns out, wants a cut.'}]},
  {k:'storm',t:'A storm has torn the roof off {C}’s market',b:'The stalls are soaked, the awnings are in the next valley and the fruit seller is selling stewed fruit.',o:[{l:'Re-roof the market',c:{timber:10},m:5,r:'A strong new roof. The awnings have been posted back from the next valley.'},{l:'Traders fix their own',m:0,x:{f:'out',v:-5,h:48},r:'Every stall has a different roof. The market looks like a patchwork quilt.'}]},
  {k:'chess',t:'{C} wants to host a chess tournament',b:'Players would come from across the region. Chess players, the innkeepers warn, order one tea and stay all day.',o:[{l:'Host it',c:{goods:5,food:4},m:4,s:{edu:1},r:'A grandmaster wins in forty moves. The innkeepers sold forty teas.'},{l:'Not our sort of thing',m:0,r:'The tournament goes elsewhere. A local player sulks, very slowly.'}]},
  {k:'smugglers',t:'Smugglers are caught near {C}',b:'Their cart is full of goods nobody paid duty on, and a goat nobody can explain.',o:[{l:'Seize the cart',g:{goods:10},m:-2,r:'The goods go to the treasury. The goat goes to the council garden.'},{l:'Fine them',g:{goods:4},m:2,r:'They pay up and promise to smuggle elsewhere. They keep the goat.'}]},
  {k:'newcomers',t:'Families from a flooded valley arrive at {C}',b:'They have carts, children and a great many opinions about the weather.',o:[{l:'Give them homes',c:{timber:8,food:8},m:4,s:{civil:1},n:'newcomers2',r:'They settle in. Within a month they are complaining about the weather here too.'},{l:'Send them on',m:-3,r:'They move on. The next town has written to ask why.'},{l:'Use the estates',b:'housing',c:{food:4},m:5,s:{civil:1},r:'The Housing Estates find room. The newcomers complain about the weather from the top floor.'}]},
  {k:'omnibus',t:'{C} wants a horse-drawn omnibus',b:'One horse, twelve seats and a route that passes everyone’s aunt.',o:[{l:'Buy the omnibus',c:{timber:6,iron:4,food:3},m:5,x:{f:'out',v:5,h:72},r:'The omnibus runs every hour, except when the horse disagrees.'},{l:'People can walk',m:0,x:{f:'out',v:-5,h:24},r:'People walk. The aunts are visited less.'}]},
  {k:'cider',t:'Monks near {C} have made too much cider',b:'The cellar is full and the monks are in good spirits. Too good, some say.',o:[{l:'Buy it for the feast',c:{goods:4},m:5,r:'Cider for the whole city on the feast day. The monks are bottling again.'},{l:'Let them sell it',m:1,r:'The monks open a stall. It is the busiest one on the market.'}]},
  {k:'elephant',t:'A sailor has brought an elephant to {C}',b:'He won it at cards and would like to lose it the same way.',o:[{l:'Start a menagerie',c:{food:10,timber:5},m:6,s:{tour:1},n:'giraffe',r:'The elephant is the city’s pride. It eats a cartload a day and has views on the band.'},{l:'Find it a farm',g:{food:5},m:1,r:'The elephant goes to a farm and ploughs three fields before lunch.'}]},
  {k:'baths',t:'{C} asks for public baths',b:'Many houses have no bath, and the ones that do keep the coal in it.',o:[{l:'Build the baths',c:{timber:6,iron:4,oil:3},m:6,s:{health:1},r:'Hot water, clean towels and a great deal of singing.'},{l:'Open a river beach',m:1,r:'The river beach is cold, and popular for about four minutes at a time.'}]},
  {k:'college',t:'Scholars in {C} want to found a college',b:'They have a name, a motto in an old language and no building.',o:[{l:'Give them a building',c:{timber:10,goods:6},m:4,s:{edu:1},r:'The college opens. Its motto, roughly translated, means “Please Be Quiet”.'},{l:'Lend them an attic',m:0,r:'They meet in the town hall attic and argue about the motto.'},{l:'Join the University',b:'university',c:{goods:3},m:4,s:{edu:1},r:'The scholars join the University, motto and all. The motto is now on every door.'}]},
  {k:'fireworks',t:'{C}’s fireworks maker wants a licence',b:'His last show lit up the sky, two haystacks and a councillor’s eyebrows.',o:[{l:'License him',c:{goods:3},m:4,s:{happy:1},r:'Safer fireworks, a bigger show, and the eyebrows are growing back.'},{l:'Let him carry on',p:0.6,m:4,r:'A splendid show, and every eyebrow in the city survives it.',f:{m:-5,r:'A haystack goes up, and then the councillor’s other eyebrow.'}}]},
  {k:'playground',t:'Children in {C} want a playground',b:'They have drawn the plans. The plans include a dragon and a slide from the bell tower.',o:[{l:'Build it',c:{timber:6,iron:2},m:6,r:'A playground, a wooden dragon and, after some discussion, no slide from the bell tower.'},{l:'Promise next year',m:0,r:'The children have written the date down. They will remember.'}]},
  {k:'measures',t:'Shopkeepers in {C} are giving short measure',b:'A pound of apples weighs more in one shop than in the next. Neither is a pound.',o:[{l:'Send inspectors',c:{goods:3},m:5,r:'Honest scales in every shop. The apples weigh what they say.'},{l:'Let the market decide',m:0,r:'The market sorts it out, slowly, by shouting.'},{l:'Send the wardens',b:'market',c:{goods:1},m:5,x:{f:'out',v:5,h:48},r:'The Market Hall’s wardens bring honest scales and a very loud bell.'}]},
  {k:'feud',t:'{C} has fallen out with the next town',b:'Over a goat, a boundary stone and a song that was, everyone agrees, uncalled for.',o:[{l:'Hold a friendly match',c:{food:5,goods:3},m:5,r:'A match, a draw and a better song. The goat is shared.'},{l:'Stay out of it',p:0.5,m:2,r:'The feud burns itself out. The song is forgotten, mostly.',f:{m:-3,r:'The feud goes on. The song gets a second verse.'}}]},
  {k:'gazette',t:'{C} wants a newspaper of its own',b:'A printer has offered. He has already written the first headline, which is about himself.',o:[{l:'Back the paper',c:{goods:6},m:3,s:{edu:1},r:'The city has a paper. Its crossword is famously unfair.'},{l:'Read the region’s',m:0,r:'The regional paper runs a small story about the city and spells its name wrong.'}]},
  {k:'sheep',t:'Sheep are wandering the streets of {C}',b:'A gate was left open. The sheep have found the window boxes, and approve.',o:[{l:'Pay for new fences',c:{timber:6},m:3,r:'Strong fences and shut gates. The window boxes recover.'},{l:'Round them up',m:1,x:{f:'out',v:-5,h:24},r:'A whole day of chasing sheep. The city is tired and oddly proud.'}]},
  {k:'tower',t:'{C} is short of water pressure',b:'Upper floors get a trickle. The top floor gets a polite drip.',o:[{l:'Build a water tower',c:{iron:8,timber:6},m:6,s:{health:1},r:'The tower stands tall. The top floor showers with confidence.'},{l:'Ration by street',m:-2,x:{f:'out',v:-5,h:48},r:'North side on Mondays, south side on Tuesdays. Thursdays are fought over.'}]},
  {k:'balloon',t:'A balloonist has come down in {C}’s square',b:'He meant to land somewhere else. To take off again he needs fuel, rope and a new basket.',o:[{l:'Help him up',c:{oil:4,goods:3},m:4,s:{sci:1},r:'He rises over the rooftops, waving, and drops a thank-you letter onto the bakery.'},{l:'Keep the balloon',g:{goods:5},m:-2,r:'The balloon becomes a very large market tent. He walks home.'}]},
  {k:'flowers',t:'{C} wants a flower show',b:'The gardeners are already sharpening their shears, and their tongues.',o:[{l:'Fund the prizes',c:{food:3,goods:4},m:5,s:{env:1},r:'The roses win. The losers say the roses were pampered.'},{l:'Judge by applause',m:1,r:'The loudest family wins. The roses were not consulted.'}]},
  {k:'fort',t:'The old fort above {C} is crumbling',b:'Nobody has used it for a century, but everybody likes to look at it.',o:[{l:'Restore it',c:{timber:6,iron:6},m:4,s:{tour:1},x:{f:'def',v:10,h:72},r:'The fort stands proud again, and charges a small fee to look out of it.'},{l:'Let it crumble',m:1,x:{f:'def',v:-5,h:72},r:'It crumbles, beautifully. Painters come to draw it doing so.'}]},
  {k:'archive',t:'{C}’s archive is full of mice',b:'Three hundred years of records, and the mice have read most of them.',o:[{l:'Build new shelves',c:{timber:6,goods:2},m:3,s:{culture:1},r:'New shelves, tight boxes and a very bored archive cat.'},{l:'Get a cat',m:1,r:'One cat, two weeks, no mice. The cat has been made archivist.'}]},
  {k:'uniforms',t:'The city guard of {C} wants new uniforms',b:'The old ones are patched, faded and, in one case, a dressing gown.',o:[{l:'New uniforms',c:{goods:6},m:3,s:{safety:1},x:{f:'def',v:10,h:48},r:'Smart blue coats. The guard stands up straighter, and so does the city.'},{l:'Patch them again',m:0,x:{f:'def',v:-5,h:48},r:'More patches. The dressing gown remains.'},{l:'From the Barracks',b:'barracks',c:{goods:2},m:3,x:{f:'def',v:10,h:48},r:'The Barracks hand over spare coats. The guard looks smart and slightly military.'}]},
  {k:'cough',t:'A cough is going round {C}',b:'Nothing serious, the doctor says, between coughs.',o:[{l:'Send soup and syrup',c:{goods:4,food:4},m:4,s:{health:1},r:'Soup, syrup and rest. The coughing fades within the week.'},{l:'Tell them to wrap up',p:0.6,m:0,r:'It passes on its own. Everyone credits their scarf.',f:{m:-4,x:{f:'out',v:-10,h:48},r:'Half the city coughs at work, and the other half stays home.'}},{l:'Open the Hospital',b:'hospital',c:{food:2},m:5,s:{health:1},r:'The Hospital opens its doors: soup, syrup and a nurse who tolerates no nonsense.'}]},
  {k:'stand',t:'{C}’s football club wants a stand',b:'The fans stand in a field. The field is not happy about it either.',o:[{l:'Build the stand',c:{timber:10,iron:3},m:7,s:{happy:1},r:'A wooden stand, full on match days. The team even won.'},{l:'Bring your own chair',m:0,r:'The fans bring chairs. Some bring sofas.'}]},
  {k:'guild',t:'The merchants of {C} want a guild hall',b:'Somewhere to meet, they say, and to look important while doing it.',o:[{l:'Build it',c:{timber:8,goods:4},m:3,s:{wealth:1},x:{f:'out',v:5,h:72},r:'The guild hall opens. The merchants look very important indeed.'},{l:'Meet in the tavern',g:{goods:3},m:0,r:'They meet in the tavern, and do more business there than ever.'}]},
  {k:'treasure',t:'A treasure map turns up in {C}',b:'It fell out of a library book that is eighty years overdue.',o:[{l:'Fund a dig',c:{food:4,timber:4},p:0.6,g:{goods:12},m:3,r:'They dig, and find a chest of old coins and a note that says “well done”.',f:{m:-1,r:'They dig, and find a very old boot and a note that says “nearly”.'}},{l:'Frame the map',m:1,n:'map2',r:'The map hangs in the town hall. Children follow it every Sunday, to the duck pond.'}]},
  {k:'forge',t:'The blacksmith of {C} works all night',b:'His neighbours have not slept since spring. He says iron does not wait.',o:[{l:'Move his forge',c:{timber:5,iron:3},m:4,r:'The forge moves to the edge of town. Its new neighbours are cows.'},{l:'Ask him nicely',p:0.5,m:2,r:'He agrees, and hammers only by daylight. Mostly.',f:{m:-2,r:'He hammers more quietly, which is still very loudly.'}}]},
  {k:'carnival',t:'{C} wants a masked carnival',b:'A week of masks, music, and nobody quite sure whom they danced with.',o:[{l:'Hold the carnival',c:{goods:8,food:6},m:8,s:{tour:1},r:'A week of colour. Every councillor was there, probably.'},{l:'Masks on Sunday',m:1,r:'One masked Sunday. Everyone recognised everyone.'}]},
  {k:'lender',t:'A moneylender in {C} charges too much',b:'Interest, he says, is the price of patience. His patience is very expensive.',o:[{l:'Cap his rates',m:4,s:{equal:1},r:'Fair rates by law. He is now merely rich.'},{l:'Tax his profits',g:{goods:5},m:-3,r:'The treasury takes its share. He raises his rates to cover it.'}]},
  {k:'painter',t:'A famous painter wants to paint {C}',b:'She needs a room, a view and a great deal of paint.',o:[{l:'Commission it',c:{goods:6},m:4,s:{culture:1},r:'The painting hangs in a famous gallery. Visitors come to see if the city really looks like that.'},{l:'Paint from the hill',m:0,r:'She paints it from the hill, very small.'}]},
  {k:'allotments',t:'People in {C} want vegetable plots',b:'A strip of land each, for beans and arguments about beans.',o:[{l:'Hand out plots',c:{timber:4},g:{food:5},m:4,r:'Beans everywhere. The arguments are excellent.'},{l:'Keep the land',m:-1,r:'The land waits for a building. The beans wait for nobody.'}]},
  {k:'chef',t:'A chef from abroad opens a restaurant in {C}',b:'She asks for help with the rent. The menu is in a language nobody here can read.',o:[{l:'Help her start',c:{goods:5,food:3},m:5,s:{tour:1},r:'The restaurant is a hit. Nobody knows what they ordered, and everyone loved it.'},{l:'Wish her luck',m:1,r:'She opens in a back street. The queue finds her.'}]},
  {k:'racecourse',t:'{C} wants a racecourse',b:'There is a long flat field and a great many people who believe their horse is fastest.',o:[{l:'Build the course',c:{timber:10,food:4},m:6,s:{tour:1},r:'Race days are the city’s new favourite thing. The fastest horse belongs to the vicar.'},{l:'Race on the field',m:1,r:'They race on the field as it is. The cows find it unsettling.'}]},
  {k:'napping',t:'A councillor in {C} was caught napping',b:'Mid-debate, mid-sentence and, the minutes note, mid-snore.',o:[{l:'Coffee for the council',c:{goods:3},m:4,r:'Fresh coffee in the chamber. Debates are short, loud and very awake.'},{l:'Ask him to resign',m:2,r:'He resigns, wide awake. His replacement brings a flask.'}]},
  {k:'icehouse',t:'{C}’s butchers want an ice house',b:'Summer is hard on meat, and harder on the people who buy it.',o:[{l:'Build an ice house',c:{timber:6,goods:3},m:4,s:{health:1},r:'Cold, clean and full of ice. The butchers are cool customers now.'},{l:'Mornings only',m:0,x:{f:'out',v:-5,h:48},r:'The butchers close at noon. The queues start at dawn.'}]},
  {k:'post',t:'{C} wants a post office',b:'Letters are left at the inn. Some reach the right person; most reach the innkeeper.',o:[{l:'Open a post office',c:{timber:5,goods:4},m:5,r:'Letters arrive on time and unopened. The innkeeper reads the newspaper instead.'},{l:'Trust the innkeeper',m:0,r:'The innkeeper promises not to read the letters. He promises it in some detail.'}]},
  {k:'pumpkin',t:'A farmer near {C} has grown a giant pumpkin',b:'It is the size of a cart and still growing. He wants it shown at the town hall.',o:[{l:'Hold a pumpkin fair',c:{food:4,goods:2},m:5,s:{happy:1},r:'Half the region comes to see it. The pie fed everyone.'},{l:'Make soup of it',g:{food:6},m:0,r:'The pumpkin becomes a week of soup. The farmer is heartbroken, but full.'}]},
  {k:'bread',t:'Students in {C} march for cheaper bread',b:'They carry banners, sing songs and, at lunchtime, buy a great deal of bread.',o:[{l:'Lower the price',c:{food:8},m:5,s:{equal:1},r:'Bread is cheaper. The students march for cheaper ink next.'},{l:'Let them march',m:0,x:{f:'out',v:-5,h:24},r:'They march, sing and go home for supper. The banners will be back.'}]},
  {k:'motto',t:'{C} wants a new motto',b:'The old one is in a language nobody speaks and may, it turns out, be a recipe.',o:[{l:'Hold a contest',c:{goods:2},m:4,r:'The new motto is short, proud and not a recipe.'},{l:'Keep the recipe',m:1,r:'The city keeps its motto. Someone cooked it. It was nice.'}]},
  {k:'sinkhole',t:'A hole has opened in {C}’s high street',b:'It swallowed a bench, a lamppost and most of a hat stall.',o:[{l:'Fill it properly',c:{timber:6,iron:5},m:5,r:'The street is whole again. The bench was never found.'},{l:'Fence it off',g:{goods:2},m:0,r:'The fenced hole becomes a sight. Somebody sells postcards of it.'}]},
  {k:'wedding',t:'A grand wedding in {C}',b:'Two old families are joining, and each wants the whole city invited so as not to look mean.',o:[{l:'Lend the town hall',c:{food:6},m:5,r:'A fine wedding. The speeches were long; the cake was longer.'},{l:'A private affair',m:0,r:'They marry quietly. The city reads all about it anyway.'}]},
  {k:'ore',t:'Miners want to dig under the woods by {C}',b:'There is ore below, and the city’s favourite picnic spot above it.',o:[{l:'Let them dig',g:{iron:8},m:-4,r:'Ore comes up. The picnics move elsewhere.'},{l:'Protect the woods',m:3,s:{env:1},r:'The woods stay. The miners picnic there too.'},{l:'Through the mine',b:'mine',g:{iron:6},m:1,r:'The ore comes up through the old mine shafts. The picnics go on above.'}]},
  {k:'forest',t:'Woodcutters want to fell the old forest by {C}',b:'Fine timber, they say. Fine trees, says the city.',o:[{l:'Fell part of it',g:{timber:10},m:-4,r:'Timber for a season. The forest is smaller, and the birds complain.'},{l:'Dead trees only',g:{timber:4},m:1,r:'Only the dead trees come down. Enough for the winter, and the forest looks tidier.'},{l:'Let the Sawmill thin it',b:'sawmill',g:{timber:8},m:1,r:'The Sawmill takes every third tree, and the birds get the rest.'}]},
  {k:'tar',t:'Black tar bubbles up in a field near {C}',b:'The farmer wants it gone. A man in a good suit wants to buy the field.',o:[{l:'Drill for oil',c:{iron:4},g:{oil:8},m:-2,r:'Oil flows. The farmer buys a nicer field with the money.'},{l:'Fill it in',m:2,r:'The field is a field again. The man in the suit leaves his card.'},{l:'Pipe it to the wells',b:'oilwell',c:{iron:2},g:{oil:10},m:0,r:'The oil is piped to the Oil Wells. The farmer keeps his field and gets a fee.'}]},
  {k:'highwaymen',t:'Highwaymen are robbing coaches near {C}',b:'They are polite about it and give receipts, but it is still robbery.',o:[{l:'Send patrols',c:{food:4,goods:4},m:5,s:{safety:1},x:{f:'def',v:10,h:48},r:'The roads are safe. The highwaymen have taken up honest work, still with receipts.'},{l:'Tell coaches to hurry',p:0.5,m:0,r:'The coaches hurry, and the highwaymen cannot keep up.',f:{m:-4,r:'The coaches hurry. The highwaymen hurry after them.'}},{l:'Send soldiers',b:'barracks',c:{food:3},m:5,x:{f:'def',v:10,h:48},r:'Soldiers from the Barracks ride the roads. The highwaymen issue a final receipt.'}]},
  {k:'trees',t:'{C} wants trees along its streets',b:'Shade in summer, colour in autumn and something for the dogs.',o:[{l:'Plant the trees',c:{goods:4},m:4,s:{env:1},r:'Young trees line every street. The dogs are delighted.'},{l:'Window boxes only',m:1,r:'Every window has a box of flowers. Some have tomatoes.'}]},
  {k:'smoke',t:'Smoke from the works blows over {C}',b:'Washing hung out white comes in grey, and the cats are a shade darker.',o:[{l:'Build a tall chimney',c:{iron:6,timber:3},m:5,s:{env:1},r:'The smoke goes higher, and the washing comes in white again.'},{l:'Dry washing indoors',m:-2,r:'The city dries its shirts in the kitchen and loses its temper outside.'},{l:'Fit filters',b:'factory',c:{iron:3},m:5,s:{env:1},r:'The Factory fits filters to its chimneys. The cats are their own colour again.'}]},
  {k:'poet',t:'A great poet was born in {C}, it seems',b:'Two houses claim to be her birthplace. A third claims to be where she was first rude about the other two.',o:[{l:'Buy the likeliest',c:{goods:6,timber:2},m:4,s:{culture:1},r:'A museum opens. The other two houses put up signs anyway.'},{l:'A plaque on each',m:1,r:'Three plaques. Visitors try all three.'}]},
  {k:'smiths',t:'{C}’s smiths are short of iron',b:'They have orders for nails, hinges and one very large gate.',o:[{l:'Send them iron',c:{iron:8},g:{goods:10},m:2,r:'Nails, hinges and the gate. The smiths sell what is left over.'},{l:'They must wait',m:0,x:{f:'bld',v:-10,h:48},r:'The smiths wait. The gate is still a drawing.'}]},
  {k:'grain',t:'The next town begs {C} for grain',b:'Their harvest failed. They promise to repay in cloth, eventually.',o:[{l:'Send grain',c:{food:10},g:{goods:6},m:3,r:'The grain goes, and in time the cloth comes back, beautifully woven.'},{l:'We need it ourselves',m:-1,r:'The town understands, coolly. Nobody visits for a while.'}]},
  {k:'glass',t:'Glassblowers want to set up in {C}',b:'They need a hot furnace, a great deal of sand and patience from the fire brigade.',o:[{l:'Set them up',c:{oil:4,timber:4},g:{goods:8},m:2,r:'Glass windows all over the city, and a very nervous fire brigade.'},{l:'Too risky',m:0,r:'They set up in the next town. Its windows sparkle smugly.'}]},
  /* round two, 2026-11-28: sequels (sq), each brought by an answer's n to one of the city's next matters, a day or more later */
  {k:'bunting',sq:1,t:'{C} holds a festival anyway',b:'The bunting came out of its box on its own, and so did the whole city.',o:[{l:'Join in',c:{food:4},m:5,s:{happy:1},r:'The council turns up with cakes. All is forgiven, mostly.'},{l:'Send the watch',m:-5,x:{f:'def',v:5,h:24},r:'The watch stands about looking stern, and is given cake anyway.'}]},
  {k:'strike2',sq:1,t:'The workers of {C} down tools again',b:'Last time they sighed. This time they have banners, a band and a very long list.',o:[{l:'Meet them properly',c:{goods:12},m:6,r:'A shorter week, a longer lunch and a band that now plays at the works gate.'},{l:'Bring in outsiders',g:{goods:4},m:-6,x:{f:'out',v:-10,h:48},r:'Outsiders take the work, slowly and badly. The banners stay up.'}]},
  {k:'teatime',sq:1,t:'{C}’s tea rooms want ten past four for ever',b:'The stopped clock has made them famous. They would like it made official, in writing.',o:[{l:'Make it official',g:{goods:4},m:4,s:{tour:1},r:'By decree it is always ten past four in the square. Visitors come to have tea at it.'},{l:'Start the clock',c:{iron:3},m:-2,r:'The clock ticks again. The tea rooms put up black ribbons.'}]},
  {k:'postpigeons',sq:1,t:'The pigeons of {C} have taken the post office',b:'Driven from the town hall by the falcon, they now sort the letters, badly.',o:[{l:'A second falcon',c:{goods:4},m:3,r:'Two falcons, no pigeons. The post is slower but far more dignified.'},{l:'Train them',p:0.5,m:5,r:'The pigeons deliver the post, mostly to the right house.',f:{m:-3,r:'The pigeons deliver the post to the duck pond, all of it.'}}]},
  {k:'honey',sq:1,t:'{C}’s honey wins a prize abroad',b:'The hives on the bell tower made the best honey in three countries.',o:[{l:'Open a honey market',c:{timber:4},g:{goods:8},m:3,r:'A honey market every Saturday. The bees work overtime.'},{l:'Keep it at home',g:{food:6},m:3,r:'Honey on every table in the city. The dentists are delighted.'}]},
  {k:'ghostcut',sq:1,t:'The ghost of {C}’s old mill wants a cut',b:'A note in the mill, written in pipe smoke, asks for a share of the tour money.',o:[{l:'Pay the ghost',c:{goods:4},m:3,r:'The money is left on the millstone. By morning it has gone, and so has the watchman’s debt.'},{l:'Call his bluff',p:0.5,m:4,r:'Nothing happens. The tours go on, and the ghost sulks quietly.',f:{m:-4,x:{f:'out',v:-5,h:48},r:'The mill’s sails turn backwards all week. Nobody will go near the place.'}}]},
  {k:'players2',sq:1,t:'The players want to stay in {C} for good',b:'They have grown fond of the city, and the city has grown fond of the horse.',o:[{l:'Give them a home',c:{timber:8,goods:4},m:5,s:{culture:1},r:'A company of its own. The city now has opinions about acting.'},{l:'A summer season only',m:2,r:'They come back every summer, horse and all.'}]},
  {k:'hats2',sq:1,t:'{C} has caught a cold',b:'Since the hat tax nobody wears one, and the whole city is sneezing.',o:[{l:'Send scarves',c:{goods:6},m:4,s:{health:1},r:'Scarves for everyone, and the hat tax quietly forgotten.'},{l:'Tax the scarves too',g:{goods:6},m:-6,x:{f:'out',v:-5,h:48},r:'The scarves are taxed. The city sneezes in protest, loudly.'}]},
  {k:'flying2',sq:1,t:'{C}’s inventor wants to fly across the river',b:'The new machine flies, he says. Further than the duck pond, he insists.',o:[{l:'Fund the crossing',c:{iron:6,goods:6},p:0.6,m:7,s:{sci:1},r:'He flies across the river and lands in a field of cheering cows.',f:{m:-2,r:'He lands in the river, to great applause. The machine floats.'}},{l:'Build him a museum',c:{goods:4},m:3,s:{culture:1},r:'The hopping machine goes on show. He gives talks, and hops.'},{l:'Tell him to wait',m:-1,r:'He waits, and builds a second machine in the meantime. It hops further.'}]},
  {k:'giraffe',sq:1,t:'A second sailor brings a giraffe to {C}',b:'He heard about the elephant. The giraffe has heard nothing and is eating the bunting.',o:[{l:'Grow the menagerie',c:{food:8,timber:6},m:6,s:{tour:1},r:'A giraffe beside the elephant. Visitors come from three regions away.'},{l:'Swap it for a parrot',m:2,r:'The parrot is small, cheap and has learned the mayor’s speeches.'}]},
  {k:'newcomers2',sq:1,t:'The newcomers in {C} open a market',b:'They have brought recipes, cloth and a fondness for haggling that the locals admire.',o:[{l:'Give them a square',c:{timber:4},g:{goods:6},m:4,r:'The new market is the busiest in town, and the weather is discussed in two accents.'},{l:'Join the old market',m:1,r:'They squeeze in at the old market. The haggling there improves.'}]},
  {k:'map2',sq:1,t:'Children in {C} find a box in the duck pond',b:'They followed the old treasure map every Sunday, and now they have found a rusty box.',o:[{l:'Drain the pond',c:{food:4,timber:4},p:0.5,g:{goods:12},m:4,r:'The box is full of old coins. The ducks are put back afterwards.',f:{m:-1,r:'The box holds a love letter from long ago. The ducks are put back, crossly.'}},{l:'Leave it be',m:2,r:'The box stays a mystery. The children are delighted.'}]},
  /* round two: matters that come only to a city on the coast, in the hills or the capital (w), or in wartime */
  {k:'shipwreck',w:'coast',t:'A ship runs aground off {C}',b:'The crew is safe, and the cargo is floating towards the beach, where the whole city is waiting.',o:[{l:'Return the cargo',g:{goods:4},m:4,r:'The owners send a reward and a very formal letter of thanks.'},{l:'Finders keepers',g:{goods:10},m:-1,r:'The cargo vanishes into cellars. The owners send lawyers, who are given tea.'},{l:'Tow her to the Harbour',b:'harbour',c:{timber:4},g:{goods:8},m:4,r:'The Harbour tows her in. The owners pay a salvage fee and take the lawyers home.'}]},
  {k:'lighthouse',w:'coast',t:'{C}’s lighthouse keeper has retired',b:'He has left the light on, a note and a cat who knows the job.',o:[{l:'Hire a new keeper',c:{goods:4},m:3,x:{f:'def',v:10,h:48},r:'A new keeper, a bright light and a cat who supervises.'},{l:'Let the cat run it',p:0.5,m:4,r:'The cat runs it perfectly. Ships are guided in by a very serious stare.',f:{m:-3,r:'A fishing boat ends up in the harbour master’s garden.'}}]},
  {k:'catch',w:'coast',t:'The fishing fleet of {C} brings in a record catch',b:'The quay is silver with fish, and the gulls have called in their relatives.',o:[{l:'Salt it for winter',c:{timber:3},g:{food:12},m:2,r:'Barrels of salted fish for the winter. The gulls are bitterly disappointed.'},{l:'Fish supper for all',m:6,s:{happy:1},r:'Fish suppers on every corner. The gulls get the leftovers.'},{l:'Sell through the Harbour',b:'harbour',g:{goods:8},m:2,r:'The Harbour ships it out by noon. The fleet buys new nets.'}]},
  {k:'surge',w:'coast',t:'A storm tide floods {C}’s waterfront',b:'The quay is under water, and so, briefly, was the harbour master.',o:[{l:'Build a sea wall',c:{timber:8,iron:6},m:5,x:{f:'def',v:10,h:72},r:'A sea wall rises along the front. The next tide sulks against it.'},{l:'Sandbags all round',m:-1,x:{f:'out',v:-5,h:48},r:'Sandbags everywhere. The quay works, slowly, around them.'}]},
  {k:'rockfall',w:'hills',t:'A rockfall blocks the road above {C}',b:'Half the hillside is on the road, and the other half looks as if it is thinking about it.',o:[{l:'Clear it properly',c:{timber:4,iron:4},m:4,r:'The road is clear and the slope netted. The other half has thought better of it.'},{l:'Go the long way',m:-2,x:{f:'bld',v:-10,h:48},r:'Every cart now goes round by the long way, and so does every complaint.'}]},
  {k:'goats',w:'hills',t:'Mountain goats have come down into {C}',b:'They are on the roofs, in the gardens and, once, in the council chamber.',o:[{l:'Herd them back',c:{food:3},m:3,r:'The goats go back up the mountain, with a look that says they will return.'},{l:'Make them the emblem',m:2,s:{tour:1},r:'A goat on the city’s banner. The goats take it as an invitation.'}]},
  {k:'echo',w:'hills',t:'{C}’s choir wants to sing in the gorge',b:'The echo there is magnificent. It also answers back.',o:[{l:'Fund the concert',c:{goods:4},m:5,s:{culture:1},r:'A concert in the gorge. The echo takes the last bow.'},{l:'Let the echo sing',m:1,r:'The echo sings alone, all night. Nobody minds much.'}]},
  {k:'quarry',w:'hills',t:'Fine stone is found in the hills above {C}',b:'The masons are excited. The people with a view of the hills are less so.',o:[{l:'Open a quarry',c:{timber:4},g:{goods:8},m:-1,x:{f:'bld',v:10,h:72},r:'Good stone, quickly cut. The builders work faster with it; the view is worse.'},{l:'Leave the hillside',m:2,s:{env:1},r:'The hills stay as they are. The masons sigh in granite.'},{l:'Cut it at the mine',b:'mine',g:{goods:6},m:1,r:'The Iron Mine cuts the stone from its own tunnels. The view is spared.'}]},
  {k:'envoys',w:'cap',t:'Foreign envoys arrive in {C}, the capital',b:'They want a banquet, a parade and to see the crown jewels, which are at the cleaners.',o:[{l:'Lay on a banquet',c:{food:8,goods:4},m:4,s:{tour:1},r:'A banquet of twelve courses. The envoys leave fuller and friendlier.'},{l:'Show them the sights',m:1,r:'A tour of the capital on foot. The envoys’ feet send a complaint.'},{l:'A night at the Theatre',b:'theatre',c:{goods:3},m:4,s:{culture:1},r:'A gala night at the Theatre. The envoys weep at all the right moments.'}]},
  {k:'guard',w:'cap',t:'The guard of {C} wants taller hats',b:'Tall hats, they say, make them look braver. They also make the doorways look smaller.',o:[{l:'Order the hats',c:{goods:5},m:3,x:{f:'def',v:5,h:72},r:'Very tall hats. The guard looks braver and ducks through every door.'},{l:'Tall enough',m:-1,r:'The hats stay as they are. The guard stands on tiptoe instead.'}]},
  {k:'protest',w:'cap',t:'A crowd gathers outside the government in {C}',b:'They want lower taxes, higher wages and a word with whoever is in charge.',o:[{l:'Hear them out',m:5,s:{civil:1},x:{f:'out',v:-5,h:24},r:'A long day of talking, a short list of promises, and the crowd goes home.'},{l:'Send the watch',m:-5,x:{f:'def',v:10,h:48},r:'The crowd is moved on. It meets again the next street over.'}]},
  {k:'refugees',w:'war',t:'Families fleeing the fighting reach {C}',b:'They have carts, children and nowhere else to go.',o:[{l:'Take them in',c:{food:8,timber:4},m:4,s:{civil:1},r:'They are housed and fed. Some of them have already joined the fire brigade.'},{l:'Turn them away',m:-5,r:'They move on. The city does not talk about it.'},{l:'Use the estates',b:'housing',c:{food:4},m:5,s:{civil:1},r:'The Housing Estates find room for every family.'}]},
  {k:'conscripts',w:'war',t:'{C}’s young people are called up',b:'The army wants recruits. The farms and workshops want them too.',o:[{l:'Call them up',m:-4,x:{f:'def',v:15,h:72},r:'The young march off. The city is safer, and quieter.'},{l:'Spare the farms',m:2,x:{f:'def',v:-5,h:48},r:'The farms keep their hands. The army grumbles.'},{l:'Train at the Barracks',b:'barracks',c:{food:4},m:0,x:{f:'def',v:15,h:72},r:'The Barracks train them quickly and send most of them home for supper.'}]},
  {k:'blackout',w:'war',t:'{C} is asked to darken its lamps at night',b:'Enemy scouts watch for lights. The tavern keepers watch for customers.',o:[{l:'Black out the city',m:-3,x:{f:'def',v:10,h:48},r:'Not a light in the city. Everyone walks into everything.'},{l:'Keep the lamps lit',m:2,x:{f:'def',v:-10,h:48},r:'The lamps stay lit, and so does every enemy telescope.'}]},
  {k:'bonds',w:'war',t:'War bonds go on sale in {C}',b:'The posters are everywhere. So is the man who painted them.',o:[{l:'Buy them publicly',c:{goods:6},m:4,x:{f:'def',v:5,h:72},r:'The council buys first, loudly. The city follows.'},{l:'Let people choose',g:{goods:4},m:-1,r:'Some buy, some do not. The posters fade.'}]},
  {k:'letters',w:'war',t:'Letters from the front reach {C}',b:'The post office is overwhelmed, and so, frankly, is everyone else.',o:[{l:'Hire more postmen',c:{goods:3},m:4,r:'Every letter delivered by supper. Some are even read aloud in the square.'},{l:'Pin them up',m:1,r:'The letters go up on the town hall door. People read each other’s, kindly.'}]}
];
/* round two: matters for the whole nation, one every eight to twelve days; the answer's mood and what it does reach
   every city ({N} is the nation's name) */
const CX_NATION_EVENTS=[
  {k:'holiday',t:'{N} asks for a national holiday',b:'Every city wants a day off, and every city has suggested a different day.',o:[{l:'Declare it',m:6,s:{happy:1},x:{f:'out',v:-5,h:24},r:'A day off across the nation. Production dips; spirits do not.'},{l:'Not this year',m:-2,r:'No holiday. The cities write a joint letter, which is a first.'}]},
  {k:'anthem',t:'{N} wants a new anthem',b:'The old one is long, hard to sing and possibly about a different country.',o:[{l:'Hold a contest',c:{goods:6},m:5,s:{culture:1},r:'A new anthem, short enough to finish before the end of a football match.'},{l:'Keep the old one',m:1,r:'The old anthem stays. Everyone hums the hard bits.'}]},
  {k:'eclipse',t:'An eclipse is coming to {N}',b:'Astronomers are thrilled. Farmers want to know if the cows will notice.',o:[{l:'Organise viewings',c:{goods:4},m:4,s:{sci:1},r:'Every city watches through smoked glass. The cows noticed.'},{l:'Stay indoors',m:-2,r:'The nation hides indoors and misses it. The astronomers are inconsolable.'}]},
  {k:'flu',t:'Winter flu reaches {N}',b:'It started in one city and is now touring the others.',o:[{l:'Doctors everywhere',c:{food:10,goods:6},m:4,s:{health:1},r:'Doctors in every city, soup on every stove. The flu leaves early.'},{l:'Hope it passes',p:0.5,m:0,r:'It passes quickly. Everyone claims their own remedy did it.',f:{m:-5,x:{f:'out',v:-5,h:48},r:'It lingers. Half the nation works with a handkerchief.'}}]},
  {k:'drought',t:'A dry summer across {N}',b:'Rivers are low, gardens are brown and every city blames the one upstream.',o:[{l:'Dig deeper wells',c:{timber:10,iron:6},m:4,r:'New wells in every city. The gardens recover; the blaming does not.'},{l:'Pray for rain',p:0.5,m:2,r:'It rains within the week. The clergy are insufferable.',f:{m:-4,x:{f:'out',v:-5,h:48},r:'It stays dry. The cities blame each other, in writing.'}}]},
  {k:'jubilee',t:'{N} marks a jubilee',b:'Another year of the nation. The bunting is ready; the speeches are long.',o:[{l:'Celebrate everywhere',c:{food:10,goods:8},m:7,s:{happy:1},r:'Parades in every city. The speeches were shortened, by popular demand.'},{l:'A modest ceremony',m:1,r:'A short ceremony in the capital. The bunting goes back in its box.'}]},
  {k:'games',t:'{N}’s cities want national games',b:'Every city is sure it would win, and every city has a team ready.',o:[{l:'Host the games',c:{food:8,goods:8},m:6,s:{tour:1},r:'A week of games. Every city won something, by its own account.'},{l:'Each plays at home',m:1,r:'Every city plays its own games and claims the national title.'}]},
  {k:'roads',t:'The roads of {N} are full of potholes',b:'A cart can lose a wheel between any two cities, and frequently does.',o:[{l:'A national repair',c:{timber:12,iron:8},m:3,x:{f:'bld',v:10,h:72},r:'Smooth roads between every city. Building materials arrive on time, for once.'},{l:'Cities mend their own',m:-1,r:'Every city mends its own stretch, each to a different standard.'}]},
  {k:'comet',t:'A comet hangs over {N}',b:'Astronomers are delighted. Everyone else wants to know what it means.',o:[{l:'Call it a good omen',p:0.7,m:5,r:'A good omen, and a good month. The astronomers say that is a coincidence.',f:{m:-3,r:'The omen turns out to be a hailstorm.'}},{l:'Explain it calmly',c:{goods:3},m:1,s:{sci:1},r:'Leaflets in every city explain the comet. Some people read them.'}]},
  {k:'emigrants',t:'Young people are leaving {N}’s cities',b:'They want work, adventure and somewhere their parents cannot see them.',o:[{l:'Fund apprenticeships',c:{goods:10},m:4,s:{edu:1},r:'Apprenticeships in every city. The young stay, and complain about their parents locally.'},{l:'Let them go',m:-3,r:'They go. Their postcards are very cheerful.'}]},
  {k:'heatwave',t:'A heatwave grips {N}',b:'The roads are soft, the rivers are warm and the ice-cream sellers are rich.',o:[{l:'Open the fountains',c:{food:6},m:4,r:'Fountains run in every square. Nobody goes home until dark.'},{l:'Work at night',m:0,x:{f:'out',v:-5,h:48},r:'The nation works by lamplight and sleeps all afternoon.'}]},
  {k:'census',t:'The census of {N} is due',b:'Every head is to be counted, including several that would rather not be.',o:[{l:'Count properly',c:{goods:8},m:1,x:{f:'out',v:5,h:72},r:'A careful count. The ministries finally know where everyone is.'},{l:'Estimate it',m:0,r:'The census says “quite a lot of people”. Nobody argues.'}]}
];
const CX_LETTERS={
  builder:['The scaffolding on the high street is admired by everyone except the people who walk under it.','I have asked the masons to whistle less. They have agreed to whistle in tune.','We could build twice as fast if the bricks would only arrive on the same day as the bricklayers.'],
  steward:['The ledgers balance, and so, for the first time this year, does the town clerk.','I have found three warehouses nobody knew we had. Two contain grain; the third contains a piano.','Output is up. I have told nobody, in case it hears and stops.'],
  populist:['I opened a bakery, a footbridge and a debate about the footbridge.','My door is always open, which is why I have caught a cold.','The people asked for a holiday, so I gave them a Tuesday. They seem pleased.'],
  marshal:['The walls are sound and the sentries are awake, which is more than can be said for the council.','I inspected the gates. They opened, then closed, as gates should.','Discipline in the city is excellent. Discipline in the city council is under review.'],
  merchant:['Trade is brisk. I sold the old town hall clock, then bought it back at a profit.','A ship arrived with silk, spices and a cat that now runs the harbour office.','Every shop on the square is open, including one that sells nothing but string.'],
  scholar:['The printing presses run day and night. The night shift prints mostly poetry.','I have catalogued the library. It has more books than shelves, and more opinions than books.','A student has proved that the river flows uphill. We are checking the proof.']
};

/* the record fields, kept on save and load */
/* ug: upgrade blocks filled (1–5); uu: the block being fitted {u,s,d}. A record from before the blocks has lv (2 or 3)
   and lu {l,s,d}: they read as 4 and 5 blocks, and are written back as ug/uu on the next save. Literals, not CX_UG_MAX:
   normCities may run before this section does. */
function cxBldExtras(b,at){
  const o={};if(!b||typeof b!=='object')return o;
  const old=l=>l===3?5:l===2?4:0,g=Number.isInteger(b.ug)&&b.ug>=1&&b.ug<=5?b.ug:old(b.lv);if(g)o.ug=g;
  /* tr, ln: the building's tier (2 or more; none is tier I) and its line (building tiers, BTIER) */
  const tr=Number.isInteger(b.tr)&&b.tr>=2&&b.tr<=5?b.tr:0,lnOk=v=>typeof v==='string'&&/^[a-z]{1,12}$/.test(v);if(tr){o.tr=tr;if(lnOk(b.ln))o.ln=b.ln;
    /* l2: the tier II line a tier III building came from, which some keep in full (the Map Room's, 2026-12-14) */
    if(tr>=3&&lnOk(b.l2))o.l2=b.l2;}
  /* gx: the gates an Airport has from edicts, beside its tier's (2027-01-09-gate-edicts.js); 4 is AIR_RULES.more */
  if(b.k==='airport'&&Number.isInteger(b.gx)&&b.gx>0)o.gx=Math.min(b.gx,4);
  const ol=!b.uu&&b.lu&&typeof b.lu==='object'&&old(b.lu.l)?{u:old(b.lu.l),s:b.lu.s,d:b.lu.d,p:b.lu.p}:null,u=ol||b.uu;
  if(u&&typeof u==='object'&&(ol?u.u>g:u.u===g+1)&&u.u<=5&&Number.isFinite(u.s)&&Number.isFinite(u.d)&&u.d>u.s&&u.d-u.s<=7*DAY){
    o.uu={u:u.u,s:u.s,d:u.d};const p=paidClean(u.p,ol?cxUpList(b.k,0,b.lu.l===3?2.5:1.5):cxUpList(b.k,u.u,0,tr));if(p)o.uu.p=p;
    /* g: the gold bars a block with gold on its price took, no more than its list price */
    if(!ol&&Number.isInteger(u.g)&&u.g>0)try{const m=cxUpGoldList(b.k,u.u,tr);if(m)o.uu.g=Math.min(u.g,m);}catch(e){}}
  /* tu {l,ln,s,d,p}: a retool to tier l under way, only from all five blocks of the tier below, or as many as it asks (bTierFrom) */
  const tu=b.tu;if(tu&&typeof tu==='object'&&tu.l===(tr||1)+1&&g>=bTierFrom(b.k,tu.l)&&!o.uu&&lnOk(tu.ln)&&Number.isFinite(tu.s)&&Number.isFinite(tu.d)&&tu.d>tu.s&&tu.d-tu.s<=7*DAY){
    o.tu={l:tu.l,ln:tu.ln,s:tu.s,d:tu.d};try{const p=paidClean(tu.p,bTierList(b.k,tu.l));if(p)o.tu.p=p;}catch(e){}
    if(Number.isInteger(tu.g)&&tu.g>0)try{const m=bTierGold(b.k,tu.l);if(m)o.tu.g=Math.min(tu.g,m);}catch(e){}}
  /* uq: upgrades waiting in the construction queue after uu (the construction queue, below). Asked for the record (at
     true), they are kept as they are; otherwise folded by the clock (at, or now): the one under way reads as uu, those
     finished count in ug */
  if(o.uu&&u.q===1)o.uu.q=1;
  if(Array.isArray(b.uq)&&b.uq.length&&!o.tu){const q=bqUqClean(b,o,tr);if(q.length){if(at===true)o.uq=q;else bqFoldUp(o,q,typeof at==='number'?at:Date.now());}}
  return o;
}
/* el, eu: economy levels on a Market Hall, Stock Exchange or Central Bank (growth without a ceiling); literals here too */
function elExtras(b){
  const o={};if(!b||typeof b!=='object'||!(b.k==='market'||b.k==='exchange'||b.k==='cbank'))return o;
  if(Number.isInteger(b.el)&&b.el>=1)o.el=Math.min(b.el,999);
  const u=b.eu,l=o.el||0;
  if(u&&typeof u==='object'&&u.l===l+1&&Number.isFinite(u.s)&&Number.isFinite(u.d)&&u.d>u.s&&u.d-u.s<=5*DAY){o.eu={l:u.l,s:u.s,d:u.d};try{const p=paidClean(u.p,elList(b.k,u.l));if(p)o.eu.p=p;}catch(e){}}
  return o;
}
function cxUgPut(b,e){delete b.lv;delete b.lu;delete b.ug;delete b.uu;if(e.ug)b.ug=e.ug;if(e.uu)b.uu=e.uu;if('uq' in e){if(e.uq&&e.uq.length)b.uq=e.uq;else delete b.uq;}}
/* a mayor's portrait (Customise › Portraits): the look's parts as small whole numbers, checked without the portrait
   tables, which are set up later than the cities are first read */
function cxMyLook(v){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};for(const k of Object.keys(v))if(/^[a-z]$/.test(k)&&Number.isInteger(v[k])&&v[k]>=0&&v[k]<256)o[k]=v[k];return Object.keys(o).length?o:null;}
function cxCityExtras(c,at){
  const o={};if(!c||typeof c!=='object')return o;
  const m=c.my;if(m&&typeof m==='object'&&typeof m.nm==='string'&&Object.hasOwn(CX_TRAITS,m.tr)&&Number.isFinite(m.t)){o.my={nm:c3CleanName(m.nm,40),tr:m.tr,t:m.t};const l=cxMyLook(m.l);if(l)o.my.l=l;}
  for(const k of ['cyberDef','econDef']){
    if(Number.isInteger(c[k])&&c[k]>0)o[k]=Math.min(c[k],3);
    const w=c[k+'Work'],lv=o[k]||0,durations=[0,3600000,7200000,14400000];
    if(w&&Number.isInteger(w.l)&&w.l===lv+1&&w.l<=3&&Number.isFinite(w.s)&&Number.isFinite(w.d)&&w.d-w.s===durations[w.l])o[k+'Work']={l:w.l,s:w.s,d:w.d};
  }
  if(Number.isInteger(c.wl)&&c.wl>0)o.wl=clamp(c.wl,0,3);
  const u=c.wu,wl=o.wl||0;if(u&&typeof u==='object'&&u.l===wl+1&&u.l<=3&&Number.isFinite(u.s)&&Number.isFinite(u.d)&&u.d>u.s&&u.d-u.s<=3*DAY){o.wu={l:u.l,s:u.s,d:u.d};const p=paidClean(u.p,cxWallList(u.l));if(p)o.wu.p=p;if(u.q===1)o.wu.q=1;}
  /* wq: wall levels waiting in the construction queue after wu, kept or folded as a building's uq */
  if(Array.isArray(c.wq)&&c.wq.length){const q=bqWqClean(c,o);if(q.length){if(at===true)o.wq=q;else bqFoldWall(o,q,typeof at==='number'?at:Date.now());}}
  if(Number.isFinite(c.ne))o.ne=c.ne;
  if(Number.isInteger(c.en)&&c.en>0)o.en=Math.min(c.en,1e6);
  if(c.cr&&typeof c.cr==='object'){const a=czCleanArms(c.cr,null);if(a)o.cr={s:a.s,d:a.d,t:a.t,c:a.c,ct:a.ct};}
  const mb=c.mb;if(mb&&typeof mb==='object'&&Number.isFinite(mb.v)&&Number.isFinite(mb.u)&&mb.v)o.mb={v:clamp(Math.round(mb.v),-15,15),u:mb.u};
  /* ch, sq: the matters' chronicle and sequels to come (city matters, round two) */
  if(typeof cxChClean==='function'){const ch=cxChClean(c.ch,10);if(ch.length)o.ch=ch;const sq=cxSqClean(c.sq);if(sq.length)o.sq=sq;}
  /* ti: the city's title (Town, Great City, Metropolis), 1–3; a literal 3, as normCities may run before BLK_TI is set */
  if(Number.isInteger(c.ti)&&c.ti>0)o.ti=Math.min(3,c.ti);
  /* tl: its step on the titles' ladder (BLK_TI, Village to World City), 1–8, a literal 8 likewise */
  if(Number.isInteger(c.tl)&&c.tl>0)o.tl=Math.min(8,c.tl);
  return o;
}
function cxUps(b,now){const e=cxBldExtras(b,now);if(e.tu&&e.tu.d<=now)return 0;return e.uu&&e.uu.d<=now?e.uu.u:e.ug||0;}
/* a building's tier and line now: a finished retool counts before the save that writes it in (tierSettle) */
function cxTier(b,now){const e=cxBldExtras(b,now);if(e.tu&&e.tu.d<=now)return {t:e.tu.l,ln:e.tu.ln};return {t:e.tr||1,ln:e.ln||''};}
function cxTrMap(c,now){const o={};for(const b of (c&&c.b)||[])if(b.d<=now&&BUILDINGS[b.k]){const t=cxTier(b,now);if(t.t>=2)o[b.k]=t;}return o;}
/* counted as gold (city bonuses, achievements, gates): five blocks, or any tier past the first */
function cxGoldNow(b,now){return cxTier(b,now).t>=2||cxUps(b,now)>=5;}
/* a finished retool written into the record: the new tier and line, and the blocks start again */
function tierSettle(b,now){const e=cxBldExtras(b);if(!(e.tu&&e.tu.d<=now))return false;if(e.tu.l>=3&&e.tr===2&&e.ln)b.l2=e.ln;b.tr=e.tu.l;b.ln=e.tu.ln;delete b.tu;delete b.ug;delete b.uu;delete b.lv;delete b.lu;return true;}
function cxUpMap(c,now){const o={};for(const b of (c&&c.b)||[])if(b.d<=now&&BUILDINGS[b.k]){const u=cxUps(b,now);if(u)o[b.k]=u;}return o;}
const cxUgWord=u=>`${CX_UG[u-1].c} (${CX_UG[u-1].r})`;
function cxWallLv(rec,now){if(!rec)return 0;const e=cxCityExtras(rec,now);return e.wu&&e.wu.d<=now?e.wu.l:e.wl||0;}
function cxUpgradable(k){const B=BUILDINGS[k];return !!B&&!B.w&&!B.lead&&k!=='warehouse'&&!!(B.res||B.prosper||B.army||B.growth||B.ugx);}

/* mood */
/* a city is on a road when a finished route starts, ends or passes through it; with the territory known, only the part
   of the route still joined to one of its ends counts */
function cxRoadAt(fn,cell,now,T){const hi=T&&fn?T.list.findIndex(x=>x.n===fn):-1;
  return (Array.isArray(fn&&fn.infra)?fn.infra:[]).some(r=>r&&Number.isFinite(r.d)&&r.d<=now&&(r.a===cell||r.b===cell||(r.k!=='sea'&&Array.isArray(r.path)&&r.path.includes(cell)))&&(hi<0||mpLiveCells(r,T,hi).includes(cell)));}
function cxMood(ct,now){
  const rec=ct.rec,parts=[];let v=55;const add=(d,t)=>{if(d){v+=d;parts.push([d,t]);}};
  if(ct.cap)add(5,'Seat of government');
  for(const k of ct.done){const tq=ct.tr&&ct.tr[k],B=tq?bEff(k,tq.t,tq.ln):BUILDINGS[k];if(!B)continue;let d=B.mood??CX_MOOD_B[k]??(B.w?5:B.c==='soc'?3:0);const u=ct.ug&&ct.ug[k];if(d>0&&u)d+=u;add(d,B.n+(u?` (${u} ${u===1?'upgrade':'upgrades'})`:''));}
  const oasis=tsLine(ct,'tsoasis'),bonus=ct.done.includes('tsoasis')?(oasis==='garden'?2*tsStep(ct,'tsoasis'):oasis?0:1):0;
  const more=(tsLine(ct,'tslodge')==='sanctuary'?2*tsStep(ct,'tslodge'):0)+(tsLine(ct,'tsobserv')==='institute'?tsStep(ct,'tsobserv'):0)+(tsLine(ct,'tsgrain')==='market'?tsStep(ct,'tsgrain'):0);
  if(bonus||more)add(bonus+more,'Terrain specialty');
  const my=rec&&cxCityExtras(rec).my;if(my){add(3,'Has a mayor');if(my.tr==='populist')add(12,'A crowd-pleasing mayor');}
  if(cxRoadAt(ct.fn,ct.c,now,ct.tT))add(5,'On a road or other route');
  try{const L=typeof mpLinkedLine==='function'?mpLinkedLine(ct,now):null;if(L)add(L[0],L[1]);}catch(e){}
  let R=null;try{R=cxRipples(ct,now);for(const r of R.list)add(r.d,r);if(R.soft)add(R.soft,'Several answers at once: past ±10 they count half');}catch(e){R=null;}
  {const d=asmMarkMood(ct.fid,now);if(d)add(d,d>0?'The Assembly’s laurel':'The Assembly’s censure');}
  try{const d=asmBoonMood(ct.fid,now);if(d)add(d,'The Assembly’s rulebook');const e=asmDayMood(ct.fid,now);if(e)add(e,'The region’s day');}catch(e){}
  try{const d=typeof asmOrderMood==='function'?asmOrderMood(ct.fid,now):0;if(d)add(d,'The Delegate’s order of the day');}catch(e){}
  return {v:clamp(Math.round(v),0,100),parts,fx:R?R.fx:{out:0,bld:0,def:0}};
}
function cxBand(v){return CX_BANDS.find(b=>v>=b[0]);}
function cxMoodOn(ct,now){const m=cxMood(ct,now);ct.mood=m.v;const my=cxCityExtras(ct.rec).my,o=clamp((m.fx&&m.fx.out)||0,-20,20)/100;ct.mxo=o;ct.mk=cxBand(m.v)[2]*(my&&my.tr==='steward'?1.1:1)*(1+o);}
function cxCityAgg(a,ct){const my=ct.rec&&cxCityExtras(ct.rec).my;if(!my)return;if(my.tr==='merchant')a.prosper+=0.01;if(my.tr==='scholar')a.add.goods+=1;}

/* build times: a builder mayor and a finished road */
function cxBuildK(ct){if(!ct)return 1;const my=ct.rec&&cxCityExtras(ct.rec).my;let k=1;if(my&&my.tr==='builder')k*=0.85;if(cxRoadAt(ct.fn,ct.c,Date.now(),ct.tT))k*=0.9;
  /* an answer to one of its matters (round two): ±10% for a while */
  try{const b=ct.rec&&!ct.npc?cxRipples(ct,Date.now()).fx.bld:0;if(b)k*=1-clamp(b,-20,20)/100;}catch(e){}return k;}
function cxHours(n,ct,key){const m=ct&&ct.done&&ct.done.includes('tsmason')?(tsLine(ct,'tsmason')==='masons'?0.95-0.05*tsStep(ct,'tsmason'):tsLine(ct,'tsmason')?1:0.95):1;return Math.round(bHours(n,key)*cxBuildK(ct)*m*10)/10;}

/* defence: walls, an old soldier, and a restless city */
function cxDefAt(T,bi,cell){
  const CS=cityState(T),now=Date.now(),notes=[];let m=1;
  const ct=CS.byCell.get(cell);
  if(ct&&ct.hi===bi){
    if(tsLine(ct,'tsobserv')==='redoubt'){const q=ct.tr.tsobserv,p=5*tsStep(ct,'tsobserv');m*=1+p/100;notes.push(`${bTierLine('tsobserv',q.t,q.ln).n}, +${p}%`);}
    const w=cxWallLv(ct.rec,now);if(w){m*=1+CX_WALL_CITY*w;notes.push(`walls at level ${w}, +${Math.round(CX_WALL_CITY*w*100)}%`);}
    const my=ct.rec&&cxCityExtras(ct.rec).my;if(my&&my.tr==='marshal'){m*=1.15;notes.push('an old soldier as mayor, +15%');}
    {let d=0;try{d=ct.rec&&!ct.npc?cxRipples(ct,now).fx.def:0;}catch(e){}if(d){m*=1+d/100;notes.push(`how a matter was answered, ${d>0?'+':'−'}${Math.abs(d)}%`);}}
    if(ct.mood!=null&&ct.mood<30){m*=0.9;notes.push('a restless city, −10%');}
  }else{
    let best=0,bc=null;for(let d=0;d<6;d++){const nb=MAP.nbr[cell*6+d];if(nb<0)continue;const c2=CS.byCell.get(nb);if(c2&&c2.hi===bi){const w=cxWallLv(c2.rec,now);if(w>best){best=w;bc=c2;}}}
    if(best){m*=1+CX_WALL_NEAR*best;notes.push(`the walls of ${bc.nm} next door, +${Math.round(CX_WALL_NEAR*best*100)}%`);}
  }
  return {m,notes};
}
BATTLE_MODS.push((T,cell,ai,bi)=>{if(bi===undefined||bi<0||!T.list[bi])return null;const r=cxDefAt(T,bi,cell);if(!r.notes.length)return null;return {def:r.m,note:`${T.list[bi].me?'Your':'Their'} defences here: ${r.notes.join('; ')}.`};});

/* completions */
COMMIT_HOOKS.push((n,old,now)=>{
  /* the first gold upgrade ever opens one more city: judged on the record before this save (old), since the
     achievement for it may already have been written into n by the time this runs */
  const out=[],hadGold=cityGoldKept(old);let newGold=false;let qd=0,qat=0;
  for(const c of n.cities||[]){
    for(const k of ['cyberDef','econDef']){const w=cxCityExtras(c,true)[k+'Work'];if(w&&w.d<=now){c[k]=w.l;delete c[k+'Work'];out.push(`${CX_PROTECTION[k].name} in ${cityLabel(n,c)} reaches level ${w.l}.`);}}
    /* every block finished since the last save, the construction queue's too (uq): written in, the one under way next as
       uu, the rest still waiting; one ordered through the queue (q) is counted done */
    for(const b of c.b||[]){const e=cxBldExtras(b,true),all=(e.uu?[e.uu]:[]).concat(e.uq||[]),fin=all.filter(q=>q.d<=now);if(!fin.length)continue;
      {const rest=all.filter(q=>q.d>now),act=rest.find(q=>q.s<=now)||null;cxUgPut(b,{ug:fin[fin.length-1].u,uu:act,uq:rest.filter(q=>q!==act)});}
      for(const uq of fin){const u=uq.u;if(uq.q===1){qd++;qat=Math.max(qat,uq.d);}if(u===CX_UG_MAX)newGold=true;if(BUILDINGS[b.k])out.push(`The ${BUILDINGS[b.k].n} in ${cityLabel(n,c)} gains its ${CX_UG[u-1].c} upgrade, ${u} of ${CX_UG_MAX}${u===CX_UG_MAX?(b.k==='granary'?': no food spoils any more':nbUgLine(b.k,u)?': '+nbUgLine(b.k,u,n.policies):': it now works at double strength'):''}.`);
      /* the last, gold block is news (the newspaper reports it) */
      if(u===CX_UG_MAX&&BUILDINGS[b.k])n.log=[{t:uq.d,k:'bgold',a:String(cityLabel(n,c)).slice(0,60),b:String(BUILDINGS[b.k].n).slice(0,60)}].concat(n.log||[]).slice(0,60);}}
    const e=cxCityExtras(c,true),all=(e.wu?[e.wu]:[]).concat(e.wq||[]),fin=all.filter(q=>q.d<=now);
    if(fin.length){const rest=all.filter(q=>q.d>now),act=rest.find(q=>q.s<=now)||null;bqWallPut(c,{wl:fin[fin.length-1].l,wu:act,wq:rest.filter(q=>q!==act)});
      for(const w of fin){if(w.q===1){qd++;qat=Math.max(qat,w.d);}out.push(`The walls of ${cityLabel(n,c)} reach level ${w.l}.`);n.log=[{t:w.d,k:'cwall',a:String(cityLabel(n,c)).slice(0,60),b:String(w.l)}].concat(n.log||[]).slice(0,60);}}
  }
  if(qd){n._bqDone=(n._bqDone||0)+qd;n._bqDoneAt=Math.max(n._bqDoneAt||0,qat);}
  if(newGold&&!hadGold)out.push(`${n.name} has its first gold upgrade: it may found one more city.`);
  /* many at once, after a long absence: one toast for them all (the bell lists each) */
  if(out.length>3){const first=out.filter(t=>/first gold upgrade/.test(t)),rest=out.filter(t=>!/first gold upgrade/.test(t));
    return [`While you were away, the crews finished ${rest.length} works: ${rest.slice(0,3).map(t=>t.replace(/\.$/,'')).join('; ')}${rest.length>3?`; and ${rest.length-3} more, listed in the bell`:''}.`,...first];}
  return out;
});

/* actions */
function cxHeld(cid){const {T,mine}=myCityStates(),ct=mine.find(c=>c.id===cid);return ct&&ct.active&&!(ct.hi>=0&&T.list[ct.hi].id!==myId())?ct:null;}
function cxPay(n,st,cost,now){for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;}
function cxRefund(n,st,cost,now){for(const r of RES)st[r]=stockLimit(n,r,st[r]+Math.floor((cost[r]||0)/2),st[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;}
/* the list prices of an upgrade and of a wall level (no cabinet bonus): the most a kept price can be. m stands in for the
   block's share for a raise to an old level (×1.5 or ×2.5) still under way when the blocks arrived */
/* prices round up to whole units, less a hair of floating-point dust first (225 × 1.08 is 243.00000000000003: 243, not 244) */
/* since 2026-11-17 (idea 6) 30% of an upgrade's timber price is asked in iron instead, so upgrades lean on iron: ugIron,
   kept on cxUpList's line so the tests that lift that line get it too */
function cxUpList(k,to,m,tr){const U=CX_UG[to-1];m=m||(U&&U.cost);if(!BUILDINGS[k]||!m)return null;const T=tr>=2?bTier(k,tr):null,base=bCost(null,k,true),c={};for(const r in base)c[r]=Math.max(1,Math.ceil(base[r]*m*(T?T.ug:1)-1e-9));return bMaterialCost(ugIron(c));}function ugIron(c){const t=c.timber||0;if(t<2)return c;const x=Math.round(t*0.3);c.timber=t-x;c.iron=(c.iron||0)+x;return c;}
function cxWallList(to){const W=CX_WALL[to];if(!W)return null;const c={};for(const r in W.cost)c[r]=Math.max(1,Math.round(W.cost[r]));return bMaterialCost(c);}
function tsUpgradeK(ct){const k=tsLine(ct,'tslodge')==='managed'?'tslodge':tsLine(ct,'tsmason')==='workshops'?'tsmason':'';return k?Math.round((1-0.05*tsStep(ct,k))*100)/100:1;}
function cxUpQuote(n,ct,k,to,tr){const U=CX_UG[to-1],T=tr>=2?bTier(k,tr):null,base=bCost(n,k,true),c={};for(const r in base)c[r]=Math.max(1,Math.ceil(base[r]*U.cost*(T?T.ug:1)-1e-9));return {cost:bMaterialCost(ugIron(c)),hours:Math.max(0.1,Math.round(bHours(n,k)*U.h*(T?T.uh:1)*cxBuildK(ct)*(typeof tsUpgradeK==='function'?tsUpgradeK(ct):1)*10)/10),...(typeof cxUpGoldList==='function'&&cxUpGoldList(k,to,tr)>0?{gold:cxUpGoldList(k,to,tr)}:{})};}
function cxBusyLeft(b,now){const e=cxBldExtras(b,now),d=e.tu&&e.tu.d>now?e.tu.d:e.uu?e.uu.d:now;return fmtDur(Math.max(0,d-now));}
function cxUpBusy(rec,now){return ((rec&&rec.b)||[]).find(b=>{if(!b||!cxUpgradable(b.k))return false;const e=cxBldExtras(b,now);return e.uu&&e.uu.d>now||e.tu&&e.tu.d>now;})||null;}
function cxUpProblem(n,ct,k,st,now){
  if(!cxUpgradable(k))return 'This building cannot be upgraded.';
  const b=ct.rec&&ct.rec.b.find(x=>x.k===k);if(!b||b.d>now)return 'Finish the building first.';
  if(cxUps(b,now)>=CX_UG_MAX)return 'All five upgrades are done.';
  const busy=cxUpBusy(ct.rec,now);if(busy)return `The builders are ${cxBldExtras(busy).tu?'retooling':'upgrading'} the ${BUILDINGS[busy.k].n} in this city first, ${cxBusyLeft(busy,now)} left. Each city works on one upgrade or retool at a time.`;
  const q=cxUpQuote(n,ct,k,cxUps(b,now)+1,cxTier(b,now).t),miss=lacking(q.cost,st),gs=q.gold>0?tierGoldShort(n,q.gold,now):0;if(gs)miss.push(gs+' gold');return miss.length?'You need '+list(miss)+' more.':null;
}
function cxUpgrade(cid,k){
  const ct=cxHeld(cid);if(!ct)return;const now=Date.now(),st=stockNow(S.nation,now),p=cxUpProblem(S.nation,ct,k,st,now);
  if(p){S.cityMsg=p;render();return;}
  const b0=ct.rec.b.find(x=>x.k===k),tq=cxTier(b0,now),to=cxUps(b0,now)+1,q=cxUpQuote(S.nation,ct,k,to,tq.t);
  const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid),b=c&&c.b.find(x=>x.k===k);if(!b)return;tierSettle(b,now);
  cxPay(n,st,q.cost,now);if(q.gold>0)rareAdd(n,'gold',-q.gold);cxUgPut(b,{ug:to-1,uu:{u:to,s:now,d:now+regMs(q.hours*3600e3),p:q.cost,...(q.gold>0?{g:q.gold}:{})}});if(typeof bqChain==='function')bqChain(c,now,'u');
  commit(n);S.cityMsg='';render();toast(`Work has started on the ${CX_UG[to-1].c}${tq.t>=3?' '+TIER_ROMAN[tq.t]:''} upgrade of the ${bEff(k,tq.t,tq.ln).n} in ${ct.nm}, ${to} of ${CX_UG_MAX}.${q.gold>0?` It took ${q.gold} gold ${q.gold===1?'bar':'bars'}.`:''} It will be ready in ${fmtDur(q.hours*3600e3)}.`);
}
function cxUpCancel(cid,k){
  const ct=cxHeld(cid);if(!ct)return;const now=Date.now(),n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid),b=c&&c.b.find(x=>x.k===k),e=b&&cxBldExtras(b);
  if(!e||!e.uu||e.uu.d<=now)return;const st=stockNow(S.nation,now);cxRefund(n,st,e.uu.p||cxUpQuote(S.nation,ct,k,e.uu.u,e.tr).cost,now);
  const ug=e.uu.g|0;if(ug>0)rareAdd(n,'gold',ug);
  const deps=e.uq||[],dback={};for(const q of deps)for(const r in q.p||{})dback[r]=(dback[r]||0)+q.p[r];for(const r of RES)if(dback[r])n.stock[r]=stockLimit(n,r,num0(n.stock[r])+dback[r],num0(n.stock[r]));
  cxUgPut(b,{ug:e.ug,uq:[]});
  if(typeof bqChain==='function'){bqChain(c,now,'u');if(deps.length){bqStat(n,'c',deps.length);n._bqGone=deps.map(q=>cid+':'+k+':'+q.u);}}
  commit(n);S.cityMsg='';render();toast(`Work on the ${BUILDINGS[k].n} has stopped. Half the materials were saved${ug>0?`, and all ${ug} gold ${ug===1?'bar':'bars'}`:''}.${deps.length?` The ${deps.length===1?'upgrade':deps.length+' upgrades'} queued after it came out of the queue, with all ${deps.length===1?'its':'their'} materials back.`:''}`);
}
/* City defence investments are paid once and protect the city while it is held. Level l costs l times the cost here,
   rounded: Cyber Defence's three levels take 300 food, 120 iron, 150 goods and 80 oil together (the owner, 26 Dec 2026). */
const CX_PROTECTION={cyberDef:{name:'Cyber Defence',cost:{food:50,iron:20,goods:25,oil:80/6}},econDef:{name:'Economic Defence',cost:{food:25,timber:15,goods:15}}};
const CX_PROTECT_HOURS=[0,1,2,4];
function cxProtectLevel(rec,k,now){const e=cxCityExtras(rec,true),w=e[k+'Work'];return w&&w.d<=(now??Date.now())?w.l:e[k]||0;}
function cxProtectDue(n,now){return (n.cities||[]).some(c=>{const e=cxCityExtras(c,true);return ['cyberDef','econDef'].some(k=>e[k+'Work']&&e[k+'Work'].d<=now);});}
function cxCyberCut(level){return 25-5*Math.max(0,Math.min(3,level||0));}
function cxRaidLoot(loot,level){const k=1-0.15*Math.max(0,Math.min(3,level||0));return Object.fromEntries(Object.entries(loot).map(([r,v])=>[r,Math.round(v*k)]));}
function cxProtectCost(k,level){const b=CX_PROTECTION[k].cost;return Object.fromEntries(Object.entries(b).map(([r,v])=>[r,Math.round(v*level)]));}
function cxProtect(cid,k){
  if(!CX_PROTECTION[k])return;const ct=cxHeld(cid);if(!ct)return;
  const now=Date.now(),e=cxCityExtras(ct.rec,true),work=e[k+'Work'],lv=cxProtectLevel(ct.rec,k,now);if(lv>=3||work&&work.d>now)return;
  const st=stockNow(S.nation,now),cost=cxProtectCost(k,lv+1),miss=lacking(cost,st);
  if(miss.length){S.cityMsg='You need '+list(miss)+' more.';render();return;}
  const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  cxPay(n,st,cost,now);if(lv)c[k]=lv;else delete c[k];c[k+'Work']={l:lv+1,s:now,d:now+regMs(CX_PROTECT_HOURS[lv+1]*3600000)};commit(n);S.cityMsg='';render();toast(`${CX_PROTECTION[k].name} in ${ct.nm} begins level ${lv+1}: ready in ${CX_PROTECT_HOURS[lv+1]} ${CX_PROTECT_HOURS[lv+1]===1?'hour':'hours'}.`);
}
function cxProtectCard(ct,k,st,ok,now){
  const e=cxCityExtras(ct.rec,true),w=e[k+'Work'],working=w&&w.d>now,lv=cxProtectLevel(ct.rec,k,now),cost=lv<3?cxProtectCost(k,lv+1):null,miss=cost?lacking(cost,st):[];
  const desc=k==='cyberDef'?'Each level reduces the effect of enemy military sabotage on this city by 20%.':'Each level reduces loot from raids on this city by 15%. In a capital, each level delays a new siege’s final assault by 3 hours.';
  return `<section class="cx-sec"><h4 class="lbl-h">${CX_PROTECTION[k].name}</h4><p>Level ${lv} of 3. ${desc}</p>${working?`<p>Building level ${w.l}: <span data-live="build" data-d="${w.d}">${fmtDur(w.d-now)}</span> left.</p>`:ok&&cost?`<div class="row cx-wall-b"><button type="button" class="btn${miss.length?' ghost':''}" data-act="cx-protect" data-id="${esc(ct.id)}" data-k="${k}"${miss.length?' disabled':''}>${lv?'Raise to level '+(lv+1):'Establish'}</button><span class="hint">${esc(costText(cost))} · ${CX_PROTECT_HOURS[lv+1]} ${CX_PROTECT_HOURS[lv+1]===1?'hour':'hours'}</span>${miss.length?dlShortHTML(cost,st):''}</div>`:''}</section>`;
}
function cxWallQuote(n,ct,to){const W=CX_WALL[to],f=cabFx(n),c={};for(const r in W.cost)c[r]=Math.max(1,Math.round(W.cost[r]*f.cost));return {cost:bMaterialCost(c),hours:Math.round(W.h*f.build*cxBuildK(ct)*10)/10};}
function cxWallProblem(n,ct,st,now){
  const e=cxCityExtras(ct.rec,now);if(e.wu&&e.wu.d>now)return 'The masons are already at work.';
  const lv=cxWallLv(ct.rec,now);if(lv>=3)return 'The walls are as high as they go.';
  const miss=lacking(cxWallQuote(n,ct,lv+1).cost,st);return miss.length?'You need '+list(miss)+' more.':null;
}
function cxWall(cid){
  const ct=cxHeld(cid);if(!ct)return;const now=Date.now(),st=stockNow(S.nation,now),p=cxWallProblem(S.nation,ct,st,now);
  if(p){S.cityMsg=p;render();return;}
  const to=cxWallLv(ct.rec,now)+1,q=cxWallQuote(S.nation,ct,to),n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  cxPay(n,st,q.cost,now);if(to>1)c.wl=to-1;c.wu={l:to,s:now,d:now+regMs(q.hours*3600e3),p:q.cost};if(typeof bqChain==='function')bqChain(c,now,'w');
  commit(n);S.cityMsg='';render();toast(`The masons start on level ${to} of the walls of ${ct.nm}. Ready in ${fmtDur(q.hours*3600e3)}.`);
}
function cxWallCancel(cid){
  const ct=cxHeld(cid);if(!ct)return;const now=Date.now(),n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid),e=c&&cxCityExtras(c);
  if(!e||!e.wu||e.wu.d<=now)return;const st=stockNow(S.nation,now);cxRefund(n,st,e.wu.p||cxWallQuote(S.nation,ct,e.wu.l).cost,now);
  const deps=e.wq||[],dback={};for(const q of deps)for(const r in q.p||{})dback[r]=(dback[r]||0)+q.p[r];for(const r of RES)if(dback[r])n.stock[r]=stockLimit(n,r,num0(n.stock[r])+dback[r],num0(n.stock[r]));
  if(typeof bqWallPut==='function'){bqWallPut(c,{wl:e.wl,wu:null,wq:[]});if(deps.length){bqStat(n,'c',deps.length);n._bqGone=deps.map(q=>cid+':w'+q.l);}}else delete c.wu;
  commit(n);S.cityMsg='';render();toast(`Work on the walls of ${ct.nm} has stopped. Half the materials were saved.`);
}
function cxCands(ct,now){
  const wk=Math.floor(now/(7*DAY)),tr=Object.keys(CX_TRAITS),out=[],used=new Set();
  for(let i=0;out.length<3&&i<40;i++){const h=hash(ct.id+':'+ct.c+':'+wk+':'+i),t=tr[h%tr.length];if(used.has(t))continue;used.add(t);out.push({nm:CX_FIRST[(h>>>4)%CX_FIRST.length]+' '+CX_LAST[(h>>>12)%CX_LAST.length],tr:t});}
  return out;
}
function cxAppoint(cid,i){
  const ct=cxHeld(cid);if(!ct)return;const now=Date.now(),c0=cxCands(ct,now)[i];if(!c0)return;
  const st=stockNow(S.nation,now),miss=lacking(CX_MAYOR_COST,st);if(miss.length){S.cityMsg='Appointing a mayor costs '+costText(CX_MAYOR_COST)+'. You need '+list(miss)+' more.';render();return;}
  const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  cxPay(n,st,CX_MAYOR_COST,now);c.my={nm:c0.nm,tr:c0.tr,t:now};
  commit(n);S.cityMsg='';S.cxFire=null;render();toast(`${c0.nm} is the new mayor of ${ct.nm}.`);
}
function cxDismiss(cid){
  const ct=cxHeld(cid);if(!ct)return;const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c||!c.my)return;
  const nm=c.my.nm;delete c.my;commit(n);S.cityMsg='';S.cxFire=null;render();toast(`${nm} has left the mayor’s office in ${ct.nm}.`);
}
/* ── city matters, round two (28 November 2026) ──
   The Wandering Isles asked for a matter's mood to fade after a day and to stack with the next one, and for more to
   come of a matter than a mood boost. Until then an answer set the city's mood bonus outright for three days, so a
   weaker matter was best left unanswered, and an unanswered one waited for ever and held the next one back.
   Now a city's matters come on a clock of their own, one every one to three days, from the record's ne (an arrival)
   and en (that arrival's place in the city's order), whatever the player does. Up to two can wait; one left for two
   days is decided by the city council, which takes the free answer that does least for the mood, without its
   resources or its lift for the nation. An answer's mood is a ripple: full for a day, then fading to nothing over the
   next two. Ripples add up, anything past ±10 counting half, ±15 at most; an answer within a day of the matter's
   arrival adds 1. Some answers also change the city's output, build speed or defence for a while (x), bring a later
   matter (n: a sequel), need a building in the city (b) or are a gamble (p, with f what happens otherwise). Some
   matters come only to a city on the coast, in the hills or the capital, or in wartime (w). Every eight to twelve
   days a matter comes for the whole nation (CX_NATION_EVENTS), and its mood reaches every city.
   On the record: ch, a city's chronicle of answers (newest first, up to ten: {a the arrival, k the matter, o the
   answer, t when, v its mood, w 1 the council, q 1 within a day, g 1 a gamble won / 0 lost}); sq, sequels to come
   ([{k, a the arrival that brings it}]); and on the nation wne, wen and wch for its own matters. Which matter an
   arrival brings, and the council's answers until a save writes them down, follow from the record and the clock, so
   every player works out the same mood. An old record's mb (until 28 November) counts in full until it runs out. */
const CX_V2_AT=Date.UTC(2026,10,28),CX_EV_WAIT=2*DAY,CX_NW_WAIT=3*DAY,CX_RIP_HOLD=DAY,CX_RIP_FADE=2*DAY,CX_RIP_SOFT=10,CX_RIP_MAX=15,CX_QUICK=DAY,CX_CH_MAX=10,CX_BLK=4*DAY;
/* how far back an arrival can still count: two days waiting, then three of ripple */
const CX_LOOK=CX_EV_WAIT+CX_RIP_HOLD+CX_RIP_FADE,CX_NW_LOOK=CX_NW_WAIT+CX_RIP_HOLD+CX_RIP_FADE;
const CX_FX={out:'output',bld:'build speed',def:'defence'};
/* an answer's materials cost three times its list (c) since 28 November 2026 (owner: "triple the cost of materials");
   what an answer brings (g) is unchanged */
const CX_COST_K=3,cxCost=o=>{if(!o||!o.c)return null;const c={};for(const r in o.c)c[r]=o.c[r]*CX_COST_K;return c;};
const CX_BY=new Map(CX_EVENTS.map(e=>[e.k,e])),CX_NW_BY=new Map(CX_NATION_EVENTS.map(e=>[e.k,e])),CX_NW_IDX=CX_NATION_EVENTS.map((e,i)=>i);
const CX_WAR=CX_EVENTS.map((e,i)=>i).filter(i=>CX_EVENTS[i].w==='war'&&!CX_EVENTS[i].sq);
function cxEvAt(ct){const rec=ct.rec;return rec&&Number.isFinite(rec.ne)?rec.ne:((rec&&rec.t)||0)+DAY+hash(ct.id+':ev')%DAY;}
const cxEvN=rec=>rec&&Number.isInteger(rec.en)&&rec.en>0?rec.en:0;
/* a shuffled copy of a list of matter indexes, the same for everyone with the same key */
const CX_SHUF=new Map();
function cxShuf(key,L){
  const k=key+'|'+L.length;let o=CX_SHUF.get(k);if(o)return o;
  o=L.slice();const r=rng(hash(key));for(let i=o.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[o[i],o[j]]=[o[j],o[i]];}
  if(CX_SHUF.size>5000)CX_SHUF.clear();CX_SHUF.set(k,o);return o;
}
/* ── matters at a pace (owner, 30 November 2026: "I have 19 cities, so the list of actions can become quite long and a
   chore") ──
   Each city's gap between matters (one to three days) is stretched by k = cities/5 once a nation has more than five,
   so the nation as a whole hears of about two or three a day however many cities it has. k is kept with the nation as
   a history, n.cxp [{t, k}], one entry each time the number of cities changes it, written by the save: an arrival's
   gap uses the k of its own moment, so every arrival already worked out (past ones and those planned) stays where it
   was, for the player and for anyone visiting. Before the first entry k is 1: the pace of before. */
const CX_PACE_N=5,CX_PACE_MAX=24;
function cxPaceK(fn){return Math.round(Math.max(1,cityList(fn).length/CX_PACE_N)*100)/100;}
function cxPaceClean(L){if(!Array.isArray(L))return null;const o=[];for(const x of L){if(!x||!Number.isFinite(x.t)||!Number.isFinite(x.k))continue;const k=Math.round(clamp(x.k,1,20)*100)/100;if(o.length&&x.t<=o[o.length-1].t)continue;o.push({t:x.t,k});}return o.length?o.slice(-CX_PACE_MAX):null;}
function cxPaceOf(fn){return fn&&Array.isArray(fn.cxp)&&fn.cxp.length?fn.cxp:null;}
function cxPaceAt(P,a){let k=1;if(P)for(const x of P){if(x.t<=a)k=x.k;else break;}return k;}
const cxPaceMax=P=>P?Math.max(1,...P.map(x=>x.k)):1;
NORM_HOOKS.push((n,d)=>{const P=cxPaceClean(d&&d.cxp);if(P)n.cxp=P;});
/* a city's arrivals, from its anchor on: [{a, p}] up to (not including) `to`, kept with the record */
/* the gap after an arrival, one to three days, from the city and the arrival: numbers only, as a dormant city's clock may
   step through a hundred arrivals to reach today */
function cxMix(h,a){h=Math.imul(h^(a%4294967296),2654435761);h=Math.imul(h^Math.floor(a/4294967296),2246822519);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return h>>>0;}
const CX_ARR=new WeakMap();
function cxArr(id,rec,to,pace){
  const a0=cxEvAt({id,rec}),p0=cxEvN(rec),obj=rec&&typeof rec==='object',ps=pace?pace.map(x=>x.t+':'+x.k).join(','):'';
  let m=obj?CX_ARR.get(rec):null;
  if(!m||m.a0!==a0||m.p0!==p0||m.id!==id||m.ps!==ps){m={id,a0,p0,ps,L:[],na:a0,np:p0,h:hash(id+':gap')};if(obj)CX_ARR.set(rec,m);}
  /* each gap at the nation's pace of its own moment (cxPaceAt: 1 before any was written down) */
  let g=0;while(m.na<to&&g++<4000){m.L.push({a:m.na,p:m.np});const gap=DAY+cxMix(m.h,m.na)%(2*DAY);m.na+=pace?Math.round(gap*cxPaceAt(pace,m.na)):gap;m.np++;}
  /* only those before `to`: the list may already reach further for an earlier caller */
  let hi=m.L.length;while(hi>0&&m.L[hi-1].a>=to)hi--;return hi===m.L.length?m.L:m.L.slice(0,hi);
}
/* the first arrival at or after t that no sequel is waiting for */
function cxNextAt(id,rec,t,pace){const sq=cxSqOf(rec);for(const x of cxArr(id,rec,t+8*DAY*cxPaceMax(pace),pace))if(x.a>=t&&!sq.some(s=>s.a===x.a))return x.a;return 0;}
/* where a city stands (the coast, the hills, the capital), for the matters that come only there; from the map, so the
   same for everyone */
let CX_TAG_MAP=null;const CX_TAGS=new Map();
function cxTags(fn,c){
  const cell=c&&c.c;if(!(cell>=0))return '';if(CX_TAG_MAP!==MAP){CX_TAG_MAP=MAP;CX_TAGS.clear();}
  let t=CX_TAGS.get(cell);
  if(t===undefined){t='';try{if(isCoastal(cell))t+='coast,';let h=MAP.T[cell]>=3;for(let d=0;d<6&&!h;d++){const nb=MAP.nbr[cell*6+d];h=nb>=0&&MAP.T[nb]>=3;}if(h)t+='hills,';}catch(e){}CX_TAGS.set(cell,t);}
  return t+(cell===cellOf(fn&&fn.loc)?'cap,':'');
}
/* the matters a city brings in turn: no sequels, no matters of war, only those that fit where it stands */
const CX_POOLS=new Map();
function cxPool(tags){let p=CX_POOLS.get(tags);if(!p){p=[];CX_EVENTS.forEach((e,i)=>{if(!e.sq&&e.w!=='war'&&(!e.w||tags.includes(e.w+',')))p.push(i);});CX_POOLS.set(tags,p);}return p;}
/* at war at time t, by the nation's own record: a war it is in, or one in its history */
function cxWarAt(fn,t){
  const w=fn&&fn.wars;if(w&&typeof w==='object')for(const id of Object.keys(w)){const s=w[id]&&w[id].t;if(!(s<=t))continue;const p=fn.peace&&fn.peace[id];if(!(p>s&&p<=t))return true;}
  for(const h of Array.isArray(fn&&fn.wh)?fn.wh:[])if(h&&h.a<=t&&t<h.b)return true;
  return false;
}
/* what an arrival may bring, best first: a sequel planted for it (nothing else), in wartime one time in three a matter
   of war, then the city's own order and three spare orders (for when another city has the same matter waiting) */
function cxEvCands(fid,fn,c,a,p){
  const sq=cxSqOf(c).find(s=>s.a===a);if(sq&&CX_BY.has(sq.k))return {f:1,l:[sq.k]};
  const out=[],tags=cxTags(fn,c),pool=cxPool(tags),L=pool.length;
  if(CX_WAR.length&&cxWarAt(fn,a)&&hash(c.id+':war:'+a)%3===0){const h=hash(c.id+':wk:'+a);for(let i=0;i<CX_WAR.length;i++)out.push(CX_EVENTS[CX_WAR[(h+i)%CX_WAR.length]].k);}
  let fb=null;
  if(L){const r=Math.floor(p/L),key=fid+':'+c.id+':'+r,o=cxShuf(key+':'+tags,pool);out.push(CX_EVENTS[o[p%L]].k);
    /* only should that be waiting elsewhere: three spare orders, then the rest of the city's own */
    fb=()=>{const f=[];for(let ln=1;ln<4;ln++)f.push(CX_EVENTS[cxShuf(key+':'+ln+':'+tags,pool)[p%L]].k);for(let j=1;j<L;j++)f.push(CX_EVENTS[o[(p+j)%L]].k);return f;};}
  return {f:0,l:out,fb};
}
/* which matter each arrival brings, worked out four days at a time for the whole nation in the order they arrive
   (with the two days before as a run-up): two cities never have the same matter waiting at once */
const CX_PICK=new WeakMap();
function cxPickBlock(fid,fn,b){
  let M=CX_PICK.get(fn);if(!M){M=new Map();CX_PICK.set(fn,M);}
  let R=M.get(b);if(R)return R;R=new Map();
  const s=b*CX_BLK,from=s-CX_EV_WAIT,to=s+CX_BLK,ev=[];
  const pace=cxPaceOf(fn);cityList(fn).forEach((c,i)=>{if(!c||typeof c.id!=='string')return;for(const x of cxArr(c.id,c,to,pace))if(x.a>=from)ev.push({c,i,a:x.a,p:x.p});});
  ev.sort((x,y)=>x.a-y.a||x.i-y.i);
  const recent=[];
  for(const e of ev){
    while(recent.length&&recent[0].a<=e.a-CX_EV_WAIT)recent.shift();
    const C=cxEvCands(fid,fn,e.c,e.a,e.p);if(!C.l.length)continue;
    const free=k=>!recent.some(r=>r.k===k&&r.id!==e.c.id),k=C.f?C.l[0]:(C.l.find(free)||(C.fb&&C.fb().find(free))||C.l[0]);
    recent.push({a:e.a,k,id:e.c.id});if(e.a>=s)R.set(e.c.id+':'+e.a,k);
  }
  if(M.size>16)M.delete(M.keys().next().value);M.set(b,R);return R;
}
const cxPick=(fid,fn,id,a)=>cxPickBlock(fid,fn,Math.floor(a/CX_BLK)).get(id+':'+a)||null;
/* the record's answers and sequels, cleaned (literals: normCities may run before this section) */
function cxChClean(L,max){
  if(!Array.isArray(L))return [];const out=[],seen=new Set();
  for(const e of L){
    if(out.length>=(max||10))break;
    if(!e||typeof e!=='object'||!Number.isFinite(e.a)||seen.has(e.a)||typeof e.k!=='string'||!/^[a-z0-9]{1,16}$/.test(e.k)||!Number.isInteger(e.o)||e.o<0||e.o>3||!Number.isFinite(e.t))continue;
    seen.add(e.a);const o={a:e.a,k:e.k,o:e.o,t:e.t,v:Number.isFinite(e.v)?Math.max(-12,Math.min(12,Math.round(e.v))):0};
    if(e.w===1)o.w=1;if(e.q===1)o.q=1;if(e.g===0||e.g===1)o.g=e.g;out.push(o);
  }
  return out;
}
function cxSqClean(L){return Array.isArray(L)?L.filter(s=>s&&typeof s==='object'&&typeof s.k==='string'&&/^[a-z0-9]{1,16}$/.test(s.k)&&Number.isFinite(s.a)).slice(-3).map(s=>({k:s.k,a:s.a})):[];}
const cxChOf=rec=>cxChClean(rec&&rec.ch,CX_CH_MAX),cxSqOf=rec=>cxSqClean(rec&&rec.sq);
/* an answer the player may give here: one that needs a building, only with that building finished in the city */
const cxOptOk=(ct,o)=>!o.b||!!(ct&&ct.done&&(ct.done.includes(o.b)||ct.mv&&ct.mv.some(b=>b.k===o.b)));
/* the council's answer to a matter left too long: of the answers that cost nothing and need no building, the one that
   does least for the mood (a gamble counted at its odds), the last of equals; a gamble's luck fixed by the arrival */
function cxCouncilOpt(ev){let bi=-1,bv=Infinity;ev.o.forEach((o,i)=>{if(o.c||o.b)return;const v=o.p?o.p*(o.m||0)+(1-o.p)*((o.f&&o.f.m)||0):(o.m||0);if(v<=bv){bv=v;bi=i;}});return bi;}
function cxCouncil(seed,ev,a,wait){
  const i=cxCouncilOpt(ev);if(i<0)return null;const o=ev.o[i],won=o.p?hash(seed+':luck:'+a)%1000<o.p*1000:null,R=won===false?o.f:o;
  return Object.assign({a,k:ev.k,o:i,t:a+wait,v:clamp(Math.round(R.m||0),-12,12),w:1},won===null?{}:{g:won?1:0});
}
/* a city's matters at `now`: those waiting [{a,k,ev,due}], and its answers that may still count (on the record, and
   the council's not yet written down); kept a minute with the record */
const CX_MEMO=new WeakMap();
function cxMemo(obj,key,f){if(!obj||typeof obj!=='object')return f();let m=CX_MEMO.get(obj);if(!m){m=new Map();CX_MEMO.set(obj,m);}if(m.has(key))return m.get(key);const v=f();if(m.size>12)m.delete(m.keys().next().value);m.set(key,v);return v;}
function cxEvState(fid,fn,c,now){
  return cxMemo(c,'s|'+fid+'|'+Math.floor(now/60000),()=>{
    const id=c.id,ch=cxChOf(c),have=new Set(ch.map(e=>e.a)),wait=[],dec=[];
    for(const x of cxArr(id,c,now+1,cxPaceOf(fn))){
      if(x.a<now-CX_LOOK||x.a>now||have.has(x.a))continue;
      const k=cxPick(fid,fn,id,x.a),ev=k&&CX_BY.get(k);if(!ev)continue;
      if(now<x.a+CX_EV_WAIT)wait.push({a:x.a,k,ev,due:x.a+CX_EV_WAIT});
      else if(x.a+CX_EV_WAIT>=CX_V2_AT){const e=cxCouncil(fid+':'+id,ev,x.a,CX_EV_WAIT);if(e)dec.push(e);}
    }
    return {wait,ans:dec.reverse().concat(ch).sort((x,y)=>y.t-x.t)};
  });
}
/* the nation's own matters: their own clock (eight to twelve days apart), order and chronicle (wne, wen, wch) */
const cxNwGap=(fid,a)=>8*DAY+cxMix(hash(fid+':nwgap'),a)%(4*DAY);
function cxNwAnchor(fid,fn){return fn&&Number.isFinite(fn.wne)?fn.wne:Math.max(((fn&&fn.founded)||0)+5*DAY,CX_V2_AT+DAY)+hash(fid+':nw')%(2*DAY);}
function cxNwArr(fid,fn,to){
  const a0=cxNwAnchor(fid,fn),p0=fn&&Number.isInteger(fn.wen)&&fn.wen>0?fn.wen:0,out=[];let a=a0,p=p0,g=0;
  while(a<to&&g++<1000){out.push({a,p});a+=cxNwGap(fid,a);p++;}return out;
}
const cxNwPick=(fid,p)=>CX_NATION_EVENTS[cxShuf(fid+':nw:'+Math.floor(p/CX_NATION_EVENTS.length),CX_NW_IDX)[p%CX_NATION_EVENTS.length]];
function cxNwState(fid,fn,now){
  return cxMemo(fn,'n|'+fid+'|'+Math.floor(now/60000),()=>{
    const ch=cxChClean(fn&&fn.wch,4),have=new Set(ch.map(e=>e.a)),wait=[],dec=[];
    if(!fn||fn.npc||!fid)return {wait,ans:ch};
    for(const x of cxNwArr(fid,fn,now+1)){
      if(x.a<now-CX_NW_LOOK||x.a>now||have.has(x.a))continue;
      const ev=cxNwPick(fid,x.p);if(!ev)continue;
      if(now<x.a+CX_NW_WAIT)wait.push({a:x.a,k:ev.k,ev,due:x.a+CX_NW_WAIT,nw:1});
      else if(x.a+CX_NW_WAIT>=CX_V2_AT){const e=cxCouncil(fid+':nw',ev,x.a,CX_NW_WAIT);if(e)dec.push(e);}
    }
    return {wait,ans:dec.reverse().concat(ch).sort((x,y)=>y.t-x.t)};
  });
}
NORM_HOOKS.push((n,d)=>{if(!d)return;if(Number.isFinite(d.wne))n.wne=d.wne;if(Number.isInteger(d.wen)&&d.wen>0)n.wen=Math.min(d.wen,1e6);const w=cxChClean(d.wch,4);if(w.length)n.wch=w;});
/* an answer's mood at `now`: full for a day after it was given, then fading to nothing over the next two */
function cxRipV(e,now){const age=now-e.t;if(age<0||!e.v)return 0;if(age<CX_RIP_HOLD)return e.v;if(age>=CX_RIP_HOLD+CX_RIP_FADE)return 0;return e.v*(CX_RIP_HOLD+CX_RIP_FADE-age)/CX_RIP_FADE;}
/* the answer given (a gamble lost: what happened instead) */
const cxOutOf=(e,ev)=>{const o=ev&&ev.o[e.o];return o?(e.g===0&&o.f?o.f:o):null;};
/* what an answer does besides mood, while it lasts: {f, v, u until} */
function cxAnsFx(e,ev){const R=cxOutOf(e,ev),x=R&&R.x;if(!x||!CX_FX[x.f]||!Number.isFinite(x.v)||!(x.h>0))return null;return {f:x.f,v:x.v,u:e.t+x.h*3600e3};}
/* the matters' share of a city's mood at `now`, one line per answer still felt, and what they do besides */
function cxRipples(ct,now){
  const empty={list:[],raw:0,sum:0,soft:0,fx:{out:0,bld:0,def:0},fxl:[]},rec=ct&&ct.rec;if(!rec||ct.npc||typeof rec.id!=='string')return empty;
  return cxMemo(rec,'r|'+ct.fid+'|'+Math.floor(now/60000),()=>{
    const out={list:[],raw:0,sum:0,soft:0,fx:{out:0,bld:0,def:0},fxl:[]};
    const S1=cxEvState(ct.fid,ct.fn,rec,now),N1=cxNwState(ct.fid,ct.fn,now);
    const add=(e,ev,nw)=>{
      const o=ev&&ev.o[e.o];if(!o)return;
      const d=Math.round(cxRipV(e,now)),age=now-e.t;
      /* the line's words only when the mood's breakdown is shown: dates are slow to write, and every city's mood is worked out */
      if(d)out.list.push({d,e,ev,nw,get lbl(){return `${nw?'For the nation: ':''}“${o.l}”${e.w?', by the council':''}${e.g===0?', which went badly':''} · ${age<CX_RIP_HOLD?'full until '+c3Until(e.t+CX_RIP_HOLD):'fading, gone by '+c3Until(e.t+CX_RIP_HOLD+CX_RIP_FADE)}`;}});
      const f=cxAnsFx(e,ev);if(f&&e.t<=now&&now<f.u){out.fx[f.f]+=f.v;out.fxl.push(Object.assign({e,ev,nw},f));}
    };
    for(const e of S1.ans)add(e,CX_BY.get(e.k),0);
    for(const e of N1.ans)add(e,CX_NW_BY.get(e.k),1);
    const mb=rec.mb;if(mb&&mb.u>now&&mb.v)out.list.push({d:clamp(Math.round(mb.v),-15,15),old:1,get lbl(){return `How its last matter went · until ${c3Until(mb.u)}`;}});
    out.raw=out.list.reduce((s,r)=>s+r.d,0);
    let s=out.raw;if(s>CX_RIP_SOFT)s=CX_RIP_SOFT+(s-CX_RIP_SOFT)/2;else if(s<-CX_RIP_SOFT)s=-CX_RIP_SOFT+(s+CX_RIP_SOFT)/2;
    out.sum=clamp(Math.round(s),-CX_RIP_MAX,CX_RIP_MAX);out.soft=out.sum-out.raw;
    for(const k in out.fx)out.fx[k]=clamp(out.fx[k],-20,20);
    return out;
  });
}
/* the matters waiting in one of the player's own cities, held now; the first of them (callers from before two could wait) */
function cxEvOk(ct){if(!ct||!ct.rec||ct.npc||ct.fid!==myId()||!ct.active)return false;const T=territory();return !(ct.hi>=0&&T.list[ct.hi]&&T.list[ct.hi].id!==myId());}
function cxEvWait(ct,now){return cxEvOk(ct)?cxEvState(ct.fid,ct.fn,ct.rec,now).wait:[];}
function cxEvDue(ct,now){const w=cxEvWait(ct,now);return w.length?w[0].ev:null;}
/* the nation's own matter waiting, for the player */
function cxNwWait(n,now){try{if(!n||n.npc||n!==S.nation||cellOf(n.loc)<0)return [];return cxNwState(myId(),n,now).wait;}catch(e){return [];}}
const cxFill=(t,ct)=>t.replace(/\{C\}/g,ct.nm);
const cxNwFill=(t,n)=>t.replace(/\{N\}/g,(n&&n.name)||'the nation');
/* an answer's words: what it costs, brings and does */
const cxHrs=h=>h%24?h+' hours':h===24?'a day':h/24+' days';
const cxFxTxt=x=>`${CX_FX[x.f]} ${x.v>0?'+':'−'}${Math.abs(x.v)}% for ${cxHrs(x.h)}`;
function cxOutTxt(o){const b=[];if(o.g)b.push('brings '+costText(o.g));if(o.m)b.push(`mood ${o.m>0?'+':'−'}${Math.abs(o.m)}`);if(o.x)b.push(cxFxTxt(o.x));return b.join(', ');}
function cxOptHint(o,nw){
  const b=[];if(o.c)b.push('Costs '+costText(cxCost(o)));
  if(o.p){const f=o.f||{};b.push(`${Math.round(o.p*100)}% chance: ${cxOutTxt(o)||'no change'}; otherwise ${cxOutTxt(f)||'no change'}`);}
  else{const t=cxOutTxt(o);if(t)b.push(t.charAt(0).toUpperCase()+t.slice(1));}
  if(nw&&(o.m||o.x||(o.f&&(o.f.m||o.f.x))))b.push('in every city');
  if(o.s)b.push('a small lift for the nation');if(o.n)b.push('more may come of it');
  return b.join(' · ')||'No cost';
}
function cxAnswer(cid,a,i,k){
  const ct=cxHeld(cid);if(!ct)return;const now=Date.now(),W=cxEvWait(ct,now),w=W.find(x=>x.a===a);
  if(!w||k&&w.k!==k){S.cityMsg=W.length?`${ct.nm} has brought a different matter since. Here it is.`:`That matter in ${ct.nm} has been settled already: the council decided it.`;render();return;}
  const o=w.ev.o[i];if(!o||!cxOptOk(ct,o))return;
  const st=stockNow(S.nation,now),cost=cxCost(o);if(cost){const miss=lacking(cost,st);if(miss.length){S.cityMsg='You need '+list(miss)+' more for that answer.';render();return;}}
  const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  const won=o.p?Math.random()<o.p:null,R=won===false&&o.f?o.f:o,q=now<w.a+CX_QUICK;
  for(const r of RES){st[r]-=(cost&&cost[r])||0;if(R.g&&R.g[r])st[r]=stockLimit(n,r,st[r]+R.g[r],st[r]);}
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;if(o.s)applyEffects(n,o.s);
  const e={a:w.a,k:w.k,o:i,t:now,v:clamp((R.m||0)+(q?1:0),-12,12)};if(q)e.q=1;if(won!==null)e.g=won?1:0;
  c.ch=[e].concat(cxChOf(c).filter(x=>x.a!==w.a)).slice(0,CX_CH_MAX);
  if(R.n&&CX_BY.has(R.n)){const at=cxNextAt(cid,c,now+DAY,cxPaceOf(n));if(at)c.sq=cxSqOf(c).filter(s=>s.a>now-14*DAY).concat({k:R.n,a:at}).slice(-3);}
  if(won!==null)n.log=[{t:now,k:'cxm',a:String(cityLabel(n,c)).slice(0,60),b:String(o.l).slice(0,60),fx:cxFill(w.ev.t,{nm:cityLabel(n,c)}).slice(0,240),c:won?1:0}].concat(n.log||[]).slice(0,60);
  commit(n);S.cityMsg='';render();toast(R.r+(q?' Answered within a day: mood +1.':''));
}
function cxNwAnswer(a,i,k){
  const n0=S.nation;if(!n0||OBS)return;const now=Date.now(),W=cxNwWait(n0,now),w=W.find(x=>x.a===a);
  if(!w||k&&w.k!==k){S.cityMsg='That matter for the nation has been settled already.';render();return;}
  const o=w.ev.o[i];if(!o)return;
  const st=stockNow(n0,now),cost=cxCost(o);if(cost){const miss=lacking(cost,st);if(miss.length){S.cityMsg='You need '+list(miss)+' more for that answer.';render();return;}}
  const n=ensureCities(clone(n0)),won=o.p?Math.random()<o.p:null,R=won===false&&o.f?o.f:o,q=now<w.a+CX_QUICK;
  for(const r of RES){st[r]-=(cost&&cost[r])||0;if(R.g&&R.g[r])st[r]=stockLimit(n,r,st[r]+R.g[r],st[r]);}
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;if(o.s)applyEffects(n,o.s);
  const e={a:w.a,k:w.k,o:i,t:now,v:clamp((R.m||0)+(q?1:0),-12,12)};if(q)e.q=1;if(won!==null)e.g=won?1:0;
  n.wch=[e].concat(cxChClean(n.wch,4).filter(x=>x.a!==w.a)).slice(0,4);
  n.log=[{t:now,k:'cxn',a:String(o.l).slice(0,60),b:won===null?'':won?'1':'0',fx:cxNwFill(w.ev.t,n).slice(0,240)}].concat(n.log||[]).slice(0,60);
  commit(n);S.cityMsg='';render();toast(R.r+(q?' Answered within a day: mood +1 in every city.':''));
}
/* a save writes down what the councils decided while the player was away (and says so once), and moves each clock's
   anchor past arrivals too old to matter to anyone (two weeks: well before every four-day stretch still worked out) */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[],fid=myId();if(!n||n.npc||!fid||!Array.isArray(n.cities))return out;const told=[];
  for(const c of n.cities){
    if(!c||typeof c.id!=='string')continue;
    try{
      const ch=cxChOf(c),have=new Set(ch.map(e=>e.a)),fresh=cxEvState(fid,n,c,now).ans.filter(e=>e.w&&!have.has(e.a)&&e.t>now-6*DAY);
      if(fresh.length){c.ch=fresh.concat(ch).sort((x,y)=>y.t-x.t).slice(0,CX_CH_MAX);for(const e of fresh)if(e.t>now-CX_RIP_HOLD-CX_RIP_FADE)told.push([cityLabel(n,c),e,CX_BY.get(e.k)]);}
      if(c.mb&&!(c.mb.u>now))delete c.mb;
      const sq=cxSqOf(c).filter(s=>s.a>now-14*DAY);if(sq.length)c.sq=sq;else delete c.sq;
      const a0=cxEvAt({id:c.id,rec:c});if(a0<now-14*DAY){let last=null;for(const x of cxArr(c.id,c,now-14*DAY,cxPaceOf(n)))last=x;if(last&&last.a>a0){c.ne=last.a;c.en=last.p;}}
      CX_MEMO.delete(c);
    }catch(e){}
  }
  try{
    const ch=cxChClean(n.wch,4),have=new Set(ch.map(e=>e.a)),fresh=cxNwState(fid,n,now).ans.filter(e=>e.w&&!have.has(e.a)&&e.t>now-6*DAY);
    if(fresh.length){n.wch=fresh.concat(ch).sort((x,y)=>y.t-x.t).slice(0,4);for(const e of fresh)if(e.t>now-CX_RIP_HOLD-CX_RIP_FADE)told.push([null,e,CX_NW_BY.get(e.k)]);}
    const a0=cxNwAnchor(fid,n);if(a0<now-30*DAY){let last=null;for(const x of cxNwArr(fid,n,now-30*DAY))last=x;if(last&&last.a>a0){n.wne=last.a;n.wen=last.p;}}
    CX_MEMO.delete(n);
  }catch(e){}
  if(told.length===1){const [nm,e,ev]=told[0],o=ev&&ev.o[e.o],R=cxOutOf(e,ev);if(o)out.push(`While you were away, ${nm?'the council of '+nm:'the government'} answered “${o.l}”. ${R.r}`);}
  else if(told.length>1)out.push(`While you were away, councils decided ${told.length} matters for you. Each city’s People tab has its chronicle.`);
  return out;
});
/* the save writes the matters' pace down when the number of cities changes it (cxPaceK, above) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||typeof OBS!=='undefined'&&OBS||!Array.isArray(n.cities))return [];
  const k=cxPaceK(n),P=cxPaceOf(n),last=P?P[P.length-1].k:1;if(Math.abs(k-last)<0.005)return [];
  n.cxp=(P||[]).filter(x=>x.t<now).concat({t:now,k}).slice(-CX_PACE_MAX);return [];
});
/* ── matters on the page: a matter's card (on the city's People tab, and in the inbox at the top of the Cities page),
   what answers do besides mood, the mood ahead, the chronicle, and the latest answers for whoever looks at the city ── */
function cxEvNext(ct,now){const P=cxPaceOf(ct.fn);for(const x of cxArr(ct.id,ct.rec,now+4*DAY*cxPaceMax(P),P))if(x.a>now)return x.a;return now+DAY;}
function cxEvCard(ct,w,st,now,o){
  o=o||{};const ev=w.ev,nw=!!w.nw,co=cxCouncilOpt(ev),quick=now<w.a+CX_QUICK;
  const btn=([op,i],j)=>{const miss=op.c?lacking(cxCost(op),st):[];return `<div class="cx-ev-o"><button class="btn${j?' ghost':''}" data-act="${nw?'cx-nw':'cx-ev'}"${nw?'':` data-id="${esc(ct.id)}"`} data-a="${w.a}" data-i="${i}" data-k="${esc(ev.k)}"${miss.length?' disabled':''}>${esc(op.l)}</button><span class="hint">${op.b&&BUILDINGS[op.b]?`<span class="chip cx-ev-b">Because of its ${esc(BUILDINGS[op.b].n)}</span> `:''}${esc(cxOptHint(op,nw))}${miss.length?` · you need ${esc(list(miss))} more`:''}</span></div>`;};
  const opts=ev.o.map((op,i)=>[op,i]).filter(([op])=>nw||cxOptOk(ct,op));
  const kick=nw?'A matter for the whole nation':ev.sq?'More on an earlier matter':ev.w==='war'?'A matter of war':'A matter for you';
  return `<section class="cx-sec cx-ev${o.inbox?' cx-ev-ib':''}"${o.id?` id="${o.id}"`:''}><p class="notice-k">${o.inbox&&!nw?`<span class="cx-ev-city">${esc(ct.nm)}</span> · `:''}${kick}</p><h4 class="cx-ev-h">${esc(nw?cxNwFill(ev.t,S.nation):cxFill(ev.t,ct))}</h4><p>${esc(ev.b)}</p><div class="cx-ev-os">${opts.map(btn).join('')}</div>
    <p class="hint cx-ev-due">${quick?`Answer by ${esc(c3Until(w.a+CX_QUICK))} for mood +1. `:''}Left unanswered, ${nw?'the government':'the city council'} decides ${esc(c3When(w.due))}${co>=0?`: “${esc(ev.o[co].l)}”`:''}.</p></section>`;
}
function cxFxLine(ct,now){
  let R;try{R=cxRipples(ct,now);}catch(e){return '';}if(!R.fxl.length)return '';
  return `<p class="hint cx-fxl">Also from its matters: ${esc(R.fxl.map(f=>`${CX_FX[f.f]} ${f.v>0?'+':'−'}${Math.abs(f.v)}% until ${c3Until(f.u)}${f.nw?' (for the whole nation)':''}`).join('; '))}.</p>`;
}
/* the mood over the next three days if nothing more is answered: the answers fading, and the councils deciding */
function cxForecast(ct,now,v0){
  if(!ct||ct.npc||!ct.rec)return '';const pts=[];
  for(let d=1;d<=3;d++){let v=null;try{v=cxMood(ct,now+d*DAY).v;}catch(e){}if(v===null)return '';pts.push(v);}
  if(pts.every(v=>v===v0))return '';
  const W=['tomorrow','in two days','in three days'];
  return `<p class="hint cx-fc">If nothing more is answered: ${pts.map((v,i)=>{const b=cxBand(v)[1],prev=cxBand(i?pts[i-1]:v0)[1];return `<b>${v}</b> ${W[i]}${b!==prev?` (${b.toLowerCase()})`:''}`;}).join(', ')}.</p>`;
}
function cxChronList(ct,now){try{return cxEvState(ct.fid,ct.fn,ct.rec,now).ans.filter(e=>e.t<=now&&CX_BY.has(e.k)&&CX_BY.get(e.k).o[e.o]);}catch(e){return [];}}
function cxChronLi(e,nm,who){const ev=CX_BY.get(e.k),o=ev.o[e.o],R=cxOutOf(e,ev);
  return `<li><span class="cx-ch-d">${esc(fmtDate(e.t))}</span><div class="cx-ch-b"><b>${esc(cxFill(ev.t,{nm}))}</b> ${esc(e.w?'The city council chose':who)} “${esc(o.l)}”${e.g===1?', and it paid off':e.g===0?', and it went badly':''}${e.q?', within a day':''}. <span class="cx-ch-r">${esc(R.r)}</span></div><span class="cx-ch-m ${e.v>0?'up':e.v<0?'down':''}" title="Mood">${e.v?(e.v>0?'+':'−')+Math.abs(e.v):'±0'}</span></li>`;}
function cxChron(ct,now,mine){
  if(!ct||!ct.rec||ct.npc)return '';const L=cxChronList(ct,now);if(!L.length)return '';
  const who=mine?'You chose':`${(ct.fn&&ct.fn.name)||'Its government'} chose`;
  return `<section class="cx-sec cx-chron"><h4 class="lbl-h">Chronicle of ${esc(ct.nm)}</h4><ul class="cx-ch">${L.map(e=>cxChronLi(e,ct.nm,who)).join('')}</ul></section>`;
}
function cxLately(ct,now){
  if(!ct||!ct.rec||ct.npc)return '';const L=cxChronList(ct,now).slice(0,2);if(!L.length)return '';
  return `<p class="hint cx-lately">Lately in ${esc(ct.nm)}: ${L.map(e=>{const ev=CX_BY.get(e.k);return `${esc(cxFill(ev.t,ct))} (“${esc(ev.o[e.o].l)}”${e.w?', by the council':''})`;}).join('; ')}.</p>`;
}
/* every matter waiting, the nation's and each city's, the one to be decided soonest first; a city's matters are left
   out here while its own People tab is open below */
function cxInbox(T,mine,n,st,now){
  const items=[],here=S.cxvNow==='city'&&!S.cityOpen&&S.cxTab==='ppl'?S.cxSel:null;
  for(const ct of mine){if(!cxOk(ct,T)||ct.id===here)continue;for(const w of cxEvWait(ct,now))items.push([ct,w]);}
  const nw=cxNwWait(n,now);if(!items.length&&!nw.length)return '';
  items.sort((x,y)=>x[1].due-y[1].due);const k=items.length+nw.length;
  return `<details class="cx-inbox" id="cx-inbox"${S.cxInboxOpen?' open':''}><summary>${k===1?'A matter waits':k+' matters wait'} for your answer</summary><p class="hint">A matter left for two days is decided for you. An answer’s mood holds for a day, then fades over two; answers add up.</p>${typeof cxCouncilBits==='function'?cxCouncilBits(T,mine,n,now):''}${nw.map(w=>cxEvCard(null,w,st,now,{inbox:1,id:'cx-nw'})).join('')}${items.map(([ct,w])=>cxEvCard(ct,w,st,now,{inbox:1})).join('')}</details>`;
}
/* folded until opened (owner, 28 Nov); kept as the player left it while the page stays open */
document.addEventListener('toggle',e=>{const t=e.target;if(t&&t.id==='cx-inbox')S.cxInboxOpen=t.open;},true);
/* the visit page's Cities: the latest answers in the nation's cities */
vsAdd('cit',(x,now)=>{
  if(!x||x.npc||!x.n||!Array.isArray(x.n.cities))return '';const L=[];
  for(const c of x.n.cities){if(!c||typeof c.id!=='string')continue;for(const e of cxChOf(c)){const ev=CX_BY.get(e.k);if(ev&&ev.o[e.o])L.push([c,e]);}}
  if(!L.length)return '';L.sort((a,b)=>b[1].t-a[1].t);const N=x.n.name||'the nation';
  return `<section class="section cx-vs"><h2 class="h2">Lately in the cities of ${esc(N)}</h2><ul class="cx-ch">${L.slice(0,5).map(([c,e])=>cxChronLi(e,cityLabel(x.n,c),`${N} chose`)).join('')}</ul></section>`;
});
function cxBuildRoad(a,b,k='road'){
  const n=S.nation,T=territory(),p=mpRoutePreview(T,k,a,b),now=Date.now();
  /* every refusal said where the player tapped too (a toast): S.cityMsg stands at the top of the page, out of sight */
  const no=t=>{S.cityMsg=t;render();toast(t);};
  if(p.why){no(p.why);return;}
  if(mpNetFull(n)){no(MP_FULL_TXT);return;}
  const st=stockNow(n,now),miss=lacking(p.cost,st);if(miss.length){no('You need '+list(miss)+' more.');return;}
  const next=clone(n);cxPay(next,st,p.cost,now);
  next.infra=(next.infra||[]).concat({id:'net-'+now.toString(36)+'-'+(n.infra||[]).length,k,a,b,path:p.path,t:now,d:now+regMs(p.ms),reg:REG.id,...mpRecX(p)});
  commit(next);saveSoon();S.cityMsg='';render();toast(`${k==='tunnel'?'Boring the sea tunnel':k==='bridge'?'Bridge building':'Road building'} has started. It will be finished in ${fmtDur(p.ms)}.`);
}
function cxQueueUp(cid,k){
  const now=Date.now(),n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  const q=c.b.filter(x=>x.s>now).sort((x,y)=>x.s-y.s),i=q.findIndex(x=>x.k===k);if(i<1)return;
  const a=q[i],b=q[i-1],ms=a.d-a.s;a.s=(b.s+now)/2;a.d=a.s+ms;if(typeof bqChain==='function')bqChain(c,now,'bu');else c3Chain(c,now);
  commit(n);S.cityMsg='';render();
}
function cxCanUp(ct,b,now){const q=ct.prog.filter(x=>x.s>now).sort((x,y)=>x.s-y.s);return q.indexOf(b)>0;}

