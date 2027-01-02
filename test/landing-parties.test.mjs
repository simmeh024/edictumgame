// Landing parties and colonies (2026-11-27, game/edictum.html "landing parties and colonies"): the rules table, the
// records as the game keeps them, a colony's land, reach and upkeep, the harbour's landing reach, the hostile landing's
// count against the sixteen hexes a day, the beach defences' prices, the colonial edicts (the last added) and when they
// come, the map's acceptance of a landing on an abandoned coast, the referee's two new requests and the war letter,
// the admins' figures (functions/stats-more.js), and (30 November 2026) a colony's type changed, a new Garrison's
// troops on their way, and the war panels saying when a colony is why no hex is in reach.
// Run with: npm run test:fx
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rowMore, moreSummary} from '../functions/stats-more.js';
import {warLetter} from '../functions/mail-core.js';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const code=source.slice(source.indexOf('<script>')+8,source.lastIndexOf('</script>'));
/* the section runs to the next section (a later one follows it now) or the end of the script's sections */
const SEC=(()=>{const a=code.indexOf('/* ───────── landing parties and colonies (27 November 2026)'),n=code.indexOf('/* ───────── ',a+20),m=code.indexOf('/* Keep the moderator preview',a),b=n>a&&(m<0||n<m)?n:m;assert.ok(a>0&&b>a,'the section');return code.slice(a,b);})();
/* the game's own rings of hexes, and which city works which hex (a copy here once had the same fault as the game) */
const CUT=(a,b)=>{const i=code.indexOf(a),j=code.indexOf(b,i);assert.ok(i>=0&&j>i,a);return code.slice(i,j);};
const RINGS=CUT('const ringMemo=','function cityList(')+CUT('function mpAssignDistricts(','/* Population uses the established');
const J=v=>JSON.parse(JSON.stringify(v));
const OUT='None of their hexes are within reach yet. Your army can strike up to 3 hexes beyond your border or your allies’ borders, and your border moves outward each time you spend land credits on the map.';
const DAY=864e5,NOW=Date.UTC(2026,10,27,12);

/* the section run on a small hex grid (axial: W columns, H rows), with the rest of the game stubbed */
function load(over={}){
  const W=40,H=12,N=W*H,nbr=new Int32Array(N*6).fill(-1),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
  for(let r=0;r<H;r++)for(let q=0;q<W;q++)dirs.forEach(([dq,dr],d)=>{const x=q+dq,y=r+dr;if(x>=0&&x<W&&y>=0&&y<H)nbr[(r*W+q)*6+d]=y*W+x;});
  const ax=c=>[c%W,Math.floor(c/W)],hexDist=(a,b)=>{const [q1,r1]=ax(a),[q2,r2]=ax(b),dq=q1-q2,dr=r1-r2;return (Math.abs(dq)+Math.abs(dr)+Math.abs(dq+dr))/2;};
  const landPatches=(T,j)=>{const own=new Set(),id=new Map();for(let c=0;c<N;c++)if(T.owner[c]===j)own.add(c);let k=0;for(const c of own){if(id.has(c))continue;const st=[c];id.set(c,k);while(st.length){const x=st.pop();for(let d=0;d<6;d++){const y=nbr[x*6+d];if(y>=0&&own.has(y)&&!id.has(y)){id.set(y,k);st.push(y);}}}k++;}return id;};
  const stub=()=>{},wrap=()=>function(){return '';};
  const ctx={Math,Object,Number,String,Array,Set,Map,WeakMap,JSON,Promise,Date:class extends Date{static now(){return NOW;}},isFinite,
    MAP:{N,nbr,T:new Uint8Array(N).fill(2),comp:new Int32Array(N).fill(-1),comps:[],cx:new Float64Array(N),cy:new Float64Array(N)},DAY,RES:['food','timber','iron','oil','goods'],
    CELL_RES:{food:new Float64Array(N).fill(2),timber:new Float64Array(N).fill(1),iron:new Float64Array(N).fill(.5),oil:new Float64Array(N)},
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),num0:v=>Number(v)||0,hexDist,landPatches,cityList:n=>(n&&n.cities)||[],esc:s=>String(s),
    NORM_HOOKS:[],inReach:()=>false,landCredits:()=>5,claimRoom:()=>7000,claimShortWhy:(c,cr,r)=>`room for ${r}`,frontier:T=>T._fr||new Map(),conqCap:()=>'',BATTLE_MODS:[],FIX_EPOCH:0,fmtDur:ms=>Math.round(ms/60000)+' min',
    BUILDINGS:{},MILESTONES:[{p:10,b:['dockyard']}],DC_GLYPH:{},DC_GEO:{},BLD_ICO:{},NOTIF_SOURCES:[],NOTIF_K:{},warNotice:()=>'',mpMapToolbar:()=>'',
    MAP_PANEL_TOP:[],MAP_PANEL:[],MAP_CLICK:[],MAP_TIP:[],MAP_CONTROLS:[],MAP_LEGEND:[],MAP_LAYERS:[],document:{addEventListener:stub},tick:stub,
    ISSUES:[],ISSUE_BY_ID:{},fill:(t)=>t,syncInbox:n=>n,edictTopicBadge:()=>'',logLine:()=>'',ST_LOG:{},DSP_LOG:{},ACH:[],achDef(...a){ctx.ACH.push(a);},aT:()=>0,HELP_EXT:[],stDeep:()=>'',window:{},
    /* no research (what it does to a colony: research-tracks.test.mjs) */rsFxN:()=>new Proxy({},{get:()=>0}),
    S:{nation:null},myId:()=>'me',dsHarbours:()=>[],dsDock:()=>false,pol:n=>(n&&n.policies)||{},rsKnows:(n,id)=>!!(n&&n.techs&&n.techs.includes(id)),cityState:()=>({all:[],byCell:new Map()}),
    issLast:n=>new Map((n.seen||[]).map(id=>[id,1])),deskN:a=>a.length,EDICT_KEEP:10,clone:v=>JSON.parse(JSON.stringify(v)),OBS:false,territory:()=>null,
    OUT_OF_REACH:OUT,warControls:x=>`<div class="war-box"><p>You declared this war. ${OUT} They can strike back whenever they play.</p></div>`,armyBlock:()=>`<p class="mp-note">At war. ${OUT}</p>`,enemies:()=>[],
    fmtTime:t=>'at '+t,dayTail:()=>'',HOUR_MS:3600e3,updateMapPanel:()=>{},
    COL_CITIES:6,MAX_CITIES:82,maxCities:()=>3,
    ...over};
  ctx.globalThis=ctx;vm.createContext(ctx);
  vm.runInContext(RINGS,ctx);
  vm.runInContext(SEC.replace(/^const /gm,'var ').replace(/^let /gm,'var ')+'\nthis.X={LND_RULES,lndReachOf,LND_TY,LND_AB,LND_ISSUES,lndCleanV,lndCleanC,lndGeo,lndActive,lndSlots,lndFar,lndCost,lndUpkeepOf,lndBdfCost,lndHarbours,lndDue,lndReserved,lndSourceCol,lndColRow,lndLandingAt,lndBdfLv,lndAway,lndThreats,lndThreatCard,lndDigIn,lndBase,lndColBlock,lndWarPreview,lndBlockHTML,lndRtNext,lndRtCost,lndRtWhy,lndRetype,lndRtForm,lndWho,lndTargets,lndPlan,lndWhyNot,lndSeaTo,lndSouth,lndSouthTo,lndSailed,lndPath,lndSend,lndBlocked,lndCityCols,lndCityMore,maxCities,lndProvinceTry,lndProvinceHome,LND_OVS};',ctx);
  return {ctx,X:ctx.X,W,N,cell:(q,r)=>r*W+q};
}

test('the rules: 28 hexes of sea from a Harbour (24 before 13 December 2026), up to 70 (60 before); hostile landings 30, announced 12 to 24 hours ahead, two hexes, a day ashore',()=>{
  const {X}=load(),R=X.LND_RULES;
  assert.equal(R.reach,28);assert.equal(R.max,70);assert.equal(R.ug,4);assert.equal(R.navy,12);
  assert.equal(R.hReach,30);assert.equal(R.hMin,12*3600000);assert.equal(R.hMax,24*3600000);assert.equal(R.hHex,2);assert.equal(R.hWin,DAY);assert.equal(R.hDef,1.5);
  assert.equal(R.beach,3);assert.equal(R.slots,6,'six colonies (three before 4 December 2026)');assert.equal(R.colReach,8);assert.equal(R.bat,6);assert.equal(R.away,14*DAY);
  assert.deepEqual(J(R.bdf.map(b=>b.m)),[1.3,1.6,2],'three levels of beach defences');
  assert.deepEqual(Object.keys(X.LND_TY),['t','s','g']);
  assert.equal(X.LND_AB,'~abandoned');
});

test('a voyage and a colony as the game keeps them: bad ones dropped, fields bounded, kept public',()=>{
  const {X,ctx}=load();
  const v={id:'labc',k:'p',c:10,h:3,d:22,s:NOW,a:NOW+2*3600e3,st:'sea',cl:[10,11,11,12,13],ty:'s',nm:' New  <b>Haven</b> ',p:{timber:53,food:37,junk:9}};
  const o=X.lndCleanV(v);
  assert.deepEqual(J(o.cl),[10,11,12],'at most three hexes, no repeats');
  assert.equal(o.nm,'New bHaven/b','no markup');assert.equal(o.ty,'s');assert.deepEqual(J(o.p),{timber:53,food:37});
  assert.equal(X.lndCleanV({...v,id:'bad id!'}),null);assert.equal(X.lndCleanV({...v,a:v.s-1}),null);assert.equal(X.lndCleanV({...v,a:v.s+4*DAY}),null,'never more than three days at sea');
  const h=X.lndCleanV({...v,k:'h',w:'uid-2',wn:'Foeland',cl:[10,11,12],won:5});
  assert.equal(h.k,'h');assert.deepEqual(J(h.cl),[10,11],'a hostile landing makes for two hexes');assert.equal(h.won,2);assert.equal(h.ty,undefined);
  assert.equal(X.lndCleanV({...v,k:'h'}),null,'a hostile landing names its enemy');
  const C=X.lndCleanC({id:'labc',c:10,t:NOW,ty:'x',h:3,d:99,nm:'Fort',sh:NOW,rl:2,pv:1,hs:1});
  assert.deepEqual(J(C),{id:'labc',c:10,t:NOW,ty:'t',h:3,d:95,nm:'Fort',sh:NOW,rl:2,pv:1,hs:1});
  const n={},d={lnd:[v,{id:'x'}],cln:[C],bdf:{labc:{lv:2,t:NOW},old:{lv:1,t:NOW-9*DAY},bad:{lv:7,t:NOW}},lnr:['l1','no way']};
  for(const f of ctx.NORM_HOOKS)f(n,d);
  assert.equal(n.lnd.length,1);assert.equal(n.cln.length,1);assert.deepEqual(J(n.bdf),{labc:{lv:2,t:NOW}});assert.deepEqual(J(n.lnr),['l1']);
  /* the public half: none of the fields is in the shim's private list */
  const shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8'),nx=shim.slice(shim.indexOf('var NX_KEYS'),shim.indexOf('forEach(function (k) { NX_KEYS[k] = 1; })'));
  for(const k of ['lnd','cln','bdf','lnr'])assert.ok(!nx.includes(`'${k}'`),k+' stays public');
});

test('a colony is the land joined to its landing hex apart from the capital\'s; it opens the next once it has a city',()=>{
  const {X,cell,N}=load(),owner=new Int16Array(N).fill(-1),cap=cell(2,5);
  for(const c of [cap,cell(3,5),cell(2,6)])owner[c]=0;
  const col=cell(20,5);for(const c of [col,cell(21,5),cell(20,6)])owner[c]=0;
  const n={cln:[{id:'l1',c:col,t:NOW,ty:'t',h:cap,d:20,nm:'Port'}],cities:[]};
  const T={list:[{id:'me',n,cap}],owner,byId:{me:0},count:[6]};
  let G=X.lndGeo(T,0);
  assert.equal(G.cols[0].cells.length,3);assert.ok(!G.cols[0].joined);assert.equal(X.lndActive(G).length,1);assert.equal(X.lndSlots(G),1,'one colony, no city: no second yet');
  n.cities=[{id:'c1',c:cell(21,5),nm:'Portside'}];T.list[0]={...T.list[0]};G=X.lndGeo({...T},0);
  assert.equal(X.lndSlots(G),2,'a city in the colony opens the second');
  /* grown into the homeland: no longer a colony */
  const T2={...T,owner:owner.slice()};for(let q=3;q<=20;q++)T2.owner[cell(q,5)]=0;
  G=X.lndGeo(T2,0);assert.ok(G.cols[0].joined);assert.equal(X.lndActive(G).length,0);
});

test('up to six colonies: each one with a city opens the next, never a seventh',()=>{
  const {X,cell,N}=load(),owner=new Int16Array(N).fill(-1),cap=cell(2,5);owner[cap]=0;
  const at=[8,13,18,23,28,33,38].map(q=>cell(q,1));for(const c of at)owner[c]=0;
  const T=k=>({list:[{id:'me',n:{cln:at.map((c,i)=>({id:'l'+i,c,t:NOW,ty:'t',h:cap,d:20,nm:'Port '+i})),cities:at.slice(0,k).map((c,i)=>({id:'c'+i,c,nm:'Town '+i}))},cap}],owner,byId:{me:0},count:[8]});
  assert.equal(X.lndActive(X.lndGeo(T(0),0)).length,7);
  assert.equal(X.lndSlots(X.lndGeo(T(0),0)),1);
  assert.equal(X.lndSlots(X.lndGeo(T(4),0)),5,'four with a city: a fifth');
  assert.equal(X.lndSlots(X.lndGeo(T(5),0)),6,'five with a city: a sixth');
  assert.equal(X.lndSlots(X.lndGeo(T(7),0)),6,'and never more than six');
});

/* 6 December 2026: every colony, of whatever kind, opens one more city to found, up to six */
test('each colony held opens one more city, whatever its kind, up to six',()=>{
  const {ctx,X,cell,N}=load(),owner=new Int16Array(N).fill(-1),cap=cell(2,5);owner[cap]=0;
  const at=[8,13,18,23,28,33,38].map(q=>cell(q,1)),tys=['t','s','g','t','s','g','t'];
  const T=(k,o=owner)=>({list:[{id:'me',n:{cln:at.slice(0,k).map((c,i)=>({id:'l'+i,c,t:NOW,ty:tys[i],h:cap,d:20,nm:'Port '+i,...(i===2?{hs:1}:{})})),cities:[]},cap}],owner:o,byId:{me:0},count:[8]});
  for(const c of at)owner[c]=0;
  assert.equal(X.lndCityCols(T(0),0),0,'no colony, no extra city');
  assert.equal(X.maxCities(T(0),0),3,'the limit is the people, land and buildings alone');
  assert.equal(X.lndCityCols(T(1),0),1,'a Trading Post');
  assert.equal(X.maxCities(T(1),0),4,'opens one more');
  assert.equal(X.lndCityCols(T(2),0),2,'a Settlement as well');
  assert.equal(X.lndCityCols(T(3),0),3,'and a Garrison beachhead');
  assert.equal(X.maxCities(T(3),0),6,'with no city in any of them');
  assert.equal(X.lndCityCols(T(6),0),6);assert.equal(X.maxCities(T(6),0),9,'six colonies: six more');
  assert.equal(X.lndCityCols(T(7),0),6,'never more than six');assert.equal(X.maxCities(T(7),0),9);
  /* a colony grown into the homeland was still settled: it keeps its city */
  const o2=owner.slice();for(let q=3;q<=8;q++)o2[cell(q,1)]=0;for(let r=1;r<=5;r++)o2[cell(3,r)]=0;
  const G=X.lndGeo(T(1,o2),0);assert.ok(G.cols[0].joined);assert.equal(X.lndActive(G).length,0);
  assert.equal(X.lndCityCols(T(1,o2),0),1,'joined to the homeland, it still counts');
  /* one lost (its land taken) holds none and counts no more */
  const o3=owner.slice();o3[at[0]]=-1;
  assert.equal(X.lndCityCols(T(2,o3),0),1,'the colony whose land is gone no longer counts');
  assert.equal(X.maxCities(T(2,o3),-1),3,'and nothing for a nation not on the map');
  /* two whose land has grown together are one colony, and both still open their city: the claim that joins them takes
     none away (1 January 2027) */
  const o4=owner.slice();for(const c of at.slice(2))o4[c]=-1;for(let q=9;q<=12;q++)o4[cell(q,1)]=0;
  const G4=X.lndGeo(T(2,o4),0);assert.equal(G4.cols[1].lost,true);assert.equal(G4.cols[1].into,G4.cols[0].col);assert.equal(X.lndActive(G4).length,1,'one colony');
  assert.equal(X.lndCityCols(T(2,o4),0),2,'and two cities');assert.equal(X.maxCities(T(2,o4),0),5,'the limit as it was before they met');
  const o5=o4.slice();o5[at[1]]=-1;assert.equal(X.lndCityCols(T(2,o5),0),1,'its landing hex taken: gone after all');
  /* never above the ceiling */
  ctx.MAX_CITIES=5;assert.equal(X.maxCities(T(6),0),5,'the ceiling holds');ctx.MAX_CITIES=82;
  /* the plan says so while the colony would add one, and so does the landing */
  ctx.territory=()=>T(5);assert.equal(X.lndCityMore(),true,'five held: a sixth opens one more');
  ctx.territory=()=>T(6);assert.equal(X.lndCityMore(),false,'six held: no more');
  ctx.territory=()=>{throw new Error('no map');};assert.equal(X.lndCityMore(),false);
  assert.match(source,/<li>It opens one more city for your nation to found, there or at home\.<\/li>/);
  assert.match(source,/ashore, \$\{LND_TY\[v\.ty\|\|'t'\]\}\.\$\{more\?' It opens one more city for you to found\.':''\}/);
  assert.match(source,/the beachhead is a Garrison colony now\.\$\{more\?' It opens one more city for you to found\.':''\}/);
});

test('the ceiling has room for the six colony cities, and the limit messages name them',()=>{
  assert.match(source,/MILE_CITIES=1\+CITY_POP_AT\.length,COL_CITIES=6,MAX_CITIES=MILE_CITIES\+21\+COL_CITIES,/);
  assert.match(source,/LND_RULES=\{[\s\S]*?colReach:8,slots:6,/,'as many colony cities as colonies');
  assert.equal(source.split('${cityGoldHint(S.nation)}${cityColHint(T,mi)}').length-1,2,'both messages at the limit');
  assert.match(source,/function cityColHint\(T,i\)\{try\{return lndHarbours\(S\.nation\)\.length&&lndCityCols\(T,i\)<COL_CITIES\?/);
  assert.match(source,/every colony you plant across the sea, of any kind, opens one more \(up to \$\{COL_CITIES\}\): \$\{MAX_CITIES\} cities at most\./);
});

/* the Southern Reaches (4 December 2026) on the small grid: rows 0-7 the old map, row 8 open sea, rows 9-11 the new
   land. A home coast (columns 0-9 of rows 0-3) with a Harbour at (5,3); a small island in the old map 10 hexes east by
   sea, and a far coast of the old map (columns 36-39) beyond the Harbour's 28 hexes */
function south(eligible,over={}){
  const W=40,R=12,N=W*R,at=(q,r)=>r*W+q,lands=(q,r)=>r<4&&(q<10||q>=36)||(r===5||r===6)&&q>=14&&q<=16||r>=9;
  let M=null;const sea=c=>M.T[c]<2;
  const seaDist=(c,reach)=>{const d=new Int16Array(N).fill(-1),q=[];for(let k=0;k<6;k++){const j=M.nbr[c*6+k];if(j>=0&&sea(j)&&d[j]<0){d[j]=1;q.push(j);}}
    for(let h=0;h<q.length;h++){const a=q[h];if(d[a]>=reach)continue;for(let k=0;k<6;k++){const j=M.nbr[a*6+k];if(j>=0&&d[j]<0&&sea(j)){d[j]=d[a]+1;q.push(j);}}}d.cells=q;return d;};
  const nation={name:'Lampwick',capital:'Lampwick',cities:[],stock:{food:900,timber:900,iron:900,oil:900,goods:900},log:[]};let saved=null;const toasts=[];
  const {ctx,X}=load({SOUTH:true,FRONT_N:W*8,REG:{id:'t'},LAKE:null,lakeMap:()=>new Uint8Array(N),polMemo:null,dsSeaDist:seaDist,
    claimBan:()=>new Uint8Array(N),claimLand:c=>M.T[c]>=2,warWith:()=>({war:false}),wrSafe:()=>false,freeCell:(T,c)=>M.T[c]>=2&&T.owner[c]===-1,
    isCoastal:c=>{for(let k=0;k<6;k++){const j=M.nbr[c*6+k];if(j>=0&&sea(j))return true;}return false;},
    dsHarbours:()=>[{c:at(5,3),nm:'Portwick',u:0}],iAmHidden:()=>false,territory:()=>T,stockNow:n=>({...n.stock}),lacking:(c,st)=>Object.keys(c).filter(r=>st[r]<c[r]),
    costText:c=>Object.entries(c).map(([r,v])=>v+' '+r).join(', '),list:a=>a.join(' and '),roundStock:st=>st,commit:n=>{saved=n;ctx.S.nation=n;},render:()=>{},redrawMaps:()=>{},
    toast:t=>toasts.push(t),placePhrase:()=>'on the coast of Farshore',landName:()=>'Farshore',hash:s=>[...String(s)].reduce((a,ch)=>(a*31+ch.charCodeAt(0))>>>0,7),dsBump:()=>{},...over});
  M=ctx.MAP;for(let r=0;r<R;r++)for(let q=0;q<W;q++)M.T[at(q,r)]=lands(q,r)?2:0;
  const owner=new Int32Array(N).fill(-1);for(let r=1;r<4;r++)for(let q=3;q<8;q++)owner[at(q,r)]=0;
  const isCap=new Uint8Array(N);isCap[at(5,2)]=1;
  const room=new Set();for(let r=0;r<4;r++)for(let q=0;q<10;q++)if(owner[at(q,r)]<0)room.add(at(q,r));
  ctx.claimFrontier=()=>eligible?new Set():room;
  ctx.S.nation=nation;
  const T={byId:{me:0},list:[{id:'me',n:nation,cap:at(5,2),me:true}],owner,isCap,count:[15]};
  return {ctx,X,T,at,N,H:()=>X.lndHarbours(ctx.S.nation),saved:()=>saved,toasts};
}

test('the Southern Reaches take a landing party from any nation with a Harbour, however far; the old lands keep their rules',()=>{
  const {X,T,at,H}=south(false),near=at(5,9),far=at(39,9),isle=at(14,5),north=at(36,1);
  assert.ok(X.lndSouth(near)&&X.lndSouth(far)&&!X.lndSouth(isle)&&!X.lndSouth(north),'the new land is the rows below the old map');
  const who=X.lndWho(T,0);assert.ok(!who.ok,'a nation with room to grow at home');
  assert.match(who.why,/^Landing parties outside the Southern Reaches are for nations that cannot grow over land/);
  assert.match(who.why,/The Southern Reaches, the new land in the far south, take a landing party from every nation with a Harbour\.$/);
  assert.equal(H()[0].reach,28);
  const tg=X.lndTargets(T);
  assert.ok(tg.size>=40,'the whole south coast: '+tg.size);
  assert.ok([...tg.keys()].every(c=>X.lndSouth(c)),'and nothing in the old map');
  assert.equal(tg.get(near).kind,'p');assert.equal(tg.get(near).d,5);assert.equal(tg.get(near).h.nm,'Portwick');
  assert.equal(tg.get(far).d,39,'39 hexes by sea, past the Harbour\'s 28');assert.equal(tg.get(far).sea,undefined,'within 70: counted as it is');
  assert.ok(!tg.has(isle),'the island in the old map: not for a nation with room at home');
  assert.equal(X.lndWhyNot(T,isle),who.why);
  assert.equal(X.lndWhyNot(T,north),'None of your Harbours reaches this coast by sea.','the old map\'s far coast: still out of reach');
  assert.equal(X.lndSeaTo(H(),far).d,39);
  const P=X.lndPlan(T,far,'t');assert.ok(P.ok);assert.equal(P.kind,'p');assert.equal(P.d,39);assert.equal(P.sea,undefined);
  assert.equal(P.ms,39*6*60000,'six minutes a hex');assert.deepEqual(J(P.cost),J(X.lndCost(39,'p','t')));
  /* the sea lane on the map, all the way */
  const L=X.lndPath(at(5,3),far);assert.equal(L[0],at(5,3));assert.equal(L.at(-1),far);assert.equal(L.length,41);
});

test('tier III (13 December 2026): 2 a block on a Grand Port\'s; an Admiralty sails 2 a block past 70, its hostile landings 2 a block past 30, and counts as a navy',()=>{
  const {X}=load(),R=X.LND_RULES;
  assert.equal(R.t3,2);assert.deepEqual(J(R.adm),{cap:2,h:2,hHex:3,beach:4,fast:0.8,def:1.25,near:6,bat:8});
  const yard={c:1,nm:'A',u:5,t2:true,t3:true,ln:'abyssal',ab:true},adm5={c:2,nm:'B',u:5,t2:true,t3:true,ln:'admiralty',adm:true},adm0={c:3,nm:'C',u:0,t2:true,t3:true,ln:'admiralty',adm:true};
  let L=load({dsHarbours:()=>[yard]}).X.lndHarbours({});
  assert.deepEqual(J(L.map(h=>[h.reach,h.hr,h.adm])),[[58,30,false]],'a gold III Abyssal Yard: 28 + 20 + 10, no navy, still stops at 70');
  const tech={techs:['t-overseas-trade','t-trade-cartography','t-shipbuilding','w-amphibious-operations']};
  L=load({dsHarbours:()=>[yard,adm5,adm0]}).X.lndHarbours(tech);
  assert.deepEqual(J(L.map(h=>[h.reach,h.hr,h.adm,h.b3])),[[70,30,false,5],[80,40,true,5],[70,30,true,0]],'the Admiralty is a navy for all three (+12); only its own boats sail past 70, 2 a block');
});

test('an Admiralty\'s landing party: four hexes of coast, a fifth quicker, and the record says so',async()=>{
  const {X,T,at,saved,ctx}=south(true,{dsHarbours:()=>[{c:at(5,3),nm:'Portwick',u:0,t2:true,t3:true,ln:'admiralty',adm:true}]}),isle=at(14,5),shore=at(20,9);
  const tg=X.lndTargets(T).get(isle);assert.equal(tg.kind,'p');assert.equal(tg.d,10);assert.ok(tg.h.adm);
  assert.equal(X.lndPlan(T,isle,'t').ms,48*60000,'10 hexes at 6 minutes, 20% quicker: 48 minutes');
  const P=X.lndPlan(T,shore,'t');assert.ok(P.ok,P.why);assert.equal(P.adm,1);assert.equal(P.cells.length,4,'four hexes of a long coast, not three');
  assert.equal(P.ms,Math.max(30,Math.round(P.d*6*0.8))*60000);
  ctx.S.lndTy='t';ctx.S.lndNm='Shore Landing';
  await X.lndSend(shore);
  const v=saved().lnd.at(-1);assert.equal(v.adm,1);assert.equal(v.cl.length,4);
  assert.equal(X.lndCleanV(v).cl.length,4,'kept by every viewer');
  const plain={...v};delete plain.adm;assert.equal(X.lndCleanV(plain).cl.length,3,'a plain Harbour\'s record: three hexes at most');
  const h=X.lndCleanV({...v,k:'h',w:'uid-2',wn:'Foeland',cl:[10,11,12,13],won:9});assert.deepEqual(J(h.cl),[10,11,12],'an Admiralty\'s hostile landing: three hexes');assert.equal(h.won,3);
  assert.equal(X.lndCleanV({...v,d:99}).d,95,'past the limit by up to 20 (a High Admiralty at gold IV), and a little room');
  const {X:X2,T:T2}=south(true);assert.equal(X2.lndPlan(T2,isle,'t').ms,60*60000,'a plain Harbour: an hour');assert.equal(X2.lndPlan(T2,shore,'t').cells.length,3);
});

test('a nation that may land anywhere: the island in the old map as before, and the south too',()=>{
  const {X,T,at}=south(true),tg=X.lndTargets(T);
  assert.ok(X.lndWho(T,0).ok);
  assert.equal(tg.get(at(14,5)).kind,'p');assert.equal(tg.get(at(14,5)).d,10);
  assert.ok(tg.has(at(39,9)));assert.ok(!tg.has(at(36,1)),'the far coast of the old map stays beyond its 28 hexes');
});

test('a voyage to the Southern Reaches counts as LND_RULES.max hexes at most: cost, time, the colony\'s upkeep',async()=>{
  const {X,T,at,saved,toasts,ctx}=south(false),far=at(39,9);
  X.LND_RULES.max=30;
  assert.equal(X.lndSailed(far,75),30);assert.equal(X.lndSailed(at(14,5),75),75,'only in the south');
  const tg=X.lndTargets(T).get(far);assert.equal(tg.d,30);assert.equal(tg.sea,39);
  const P=X.lndPlan(T,far,'s');assert.equal(P.d,30);assert.equal(P.sea,39);assert.equal(P.ms,30*6*60000);assert.deepEqual(J(P.cost),J(X.lndCost(30,'p','s')));
  /* sent by a nation that cannot land in the old lands: it sails, kept as 30 hexes */
  ctx.S.lndTy='s';ctx.S.lndNm='Farshore Landing';
  await X.lndSend(far);
  const n=saved();assert.ok(n,'saved: '+ctx.S.lndMsg);const v=n.lnd.at(-1);
  assert.equal(v.c,far);assert.equal(v.d,30);assert.equal(v.ty,'s');assert.equal(v.a-v.s,30*6*60000);
  assert.equal(X.lndCleanV(v).d,30,'and kept so');
  for(const [r,c] of Object.entries(P.cost))assert.equal(n.stock[r],900-c,'paid as 30 hexes: '+r);
  assert.match(toasts[0],/sails from Portwick/);
});

test('claim reach: within eight hexes of a colony\'s landing hex, as well as the capital\'s and the cities\'',()=>{
  const {ctx,cell}=load(),col=cell(30,5),x={n:{cln:[{id:'l1',c:col,t:NOW,ty:'t',h:0,d:30}]}};
  assert.ok(ctx.inReach(x,cell(37,5)),'eight hexes off');assert.ok(!ctx.inReach(x,cell(39,5)),'nine is too far');
  assert.ok(!ctx.inReach({n:{}},cell(31,5)),'no colony, no reach');
});

/* 2 January 2027: a ring of ten hexes round one hex and a ring of two round the hex east of it were kept under the same
   key, and whichever was asked for first answered for both. Only a colony's claim reach is that wide: eight hexes, and
   one more each for Overseas Dominions and The Whole Map */
const reach=k=>({rsFxN:()=>new Proxy({},{get:(o,f)=>f==='ch'?k:0})});
test('a ring of hexes is the same, whatever ring was asked for before it',()=>{
  for(const back of [false,true]){
    const {ctx,N}=load(),asks=[];
    for(let R=0;R<=12;R++)for(let c=0;c<N;c++)asks.push([c,R]);
    if(back)asks.reverse();
    for(const [c,R] of asks){
      const v=ctx.ringCells(c,R);let all=0;for(let i=0;i<N;i++)if(ctx.hexDist(c,i)<=R)all++;
      assert.equal(v.length,all,`ring ${R} of hex ${c}`);assert.ok(v.every(([i,d])=>d===ctx.hexDist(c,i)));
    }
  }
});

test('a colony with both reach technologies keeps its far land, with a city just east of its landing',()=>{
  for(const k of [1,2]){
    const {X,ctx,cell,N}=load(reach(k)),owner=new Int16Array(N).fill(-1),cap=cell(1,5),col=cell(16,5),town=cell(17,5),far=cell(16+8+k,5);
    for(const c of [cap,col,town,far])owner[c]=0;
    ctx.ringCells(town,1);ctx.ringCells(town,2);
    const n={cln:[{id:'l1',c:col,t:NOW,ty:'t',h:cap,d:15,nm:'Port'}],cities:[{id:'c1',c:town,nm:'Portside'}]};
    const G=X.lndGeo({list:[{id:'me',n,cap}],owner,byId:{me:0},count:[4]},0);
    assert.deepEqual(J(G.cols[0].cells).sort((a,b)=>a-b),[col,town,far],`reach ${8+k}`);
  }
});

test('a city just east of a landing works two hexes, not the colony\'s reach',()=>{
  for(const k of [1,2]){
    const {X,ctx,cell,N}=load(reach(k)),owner=new Int16Array(N).fill(0),col=cell(16,5),town=cell(17,5),T={owner};
    ctx.ringCells(col,X.lndReachOf({}));
    const ct={c:town,hi:0,active:true};ctx.mpAssignDistricts([ct],T,()=>2);
    assert.equal(ct.dist.length,19,`reach ${8+k}`);
    assert.equal(ctx.ringCells(town,1).length,7,`and its neighbours are six, reach ${8+k}`);
  }
});

test('a Harbour\'s landing reach: 28, 4 a block (20 for a Grand Port), 12 with a navy, research, never past 70',()=>{
  const H=[{c:1,nm:'A',u:0},{c:2,nm:'B',u:3},{c:3,nm:'C',u:5,t2:true}];
  let {X}=load({dsHarbours:()=>H});
  assert.deepEqual(J(X.lndHarbours({}).map(h=>h.reach)),[28,40,48]);
  ({X}=load({dsHarbours:()=>H}));assert.deepEqual(J(X.lndHarbours({policies:{navalFleet:1}}).map(h=>h.reach)),[40,52,60]);
  ({X}=load({dsHarbours:()=>H,dsDock:()=>true}));assert.deepEqual(J(X.lndHarbours({techs:['t-overseas-trade','t-trade-cartography','t-shipbuilding','w-amphibious-operations']}).map(h=>h.reach)),[51,63,70],'a dockyard is a navy too; research adds 11; 70 at most');
});

test('what a colony costs a day: more the larger and further, a settlement a quarter less, a garrison iron and oil too',()=>{
  const {X}=load(),K=(ty,h,d)=>({col:{ty,d},cells:Array(h).fill(0)});
  const t=X.lndUpkeepOf(K('t',10,30)),s=X.lndUpkeepOf(K('s',10,30)),g=X.lndUpkeepOf(K('g',10,30)),far=X.lndUpkeepOf(K('t',10,60));
  assert.ok(Math.abs(t.food-7)<1e-9&&Math.abs(t.goods-4)<1e-9,'(2+0.15×10)×2 food, (1+0.1×10)×2 goods');
  assert.ok(Math.abs(s.food-t.food*0.75)<1e-9);assert.equal(t.iron,undefined);assert.ok(g.iron>0&&g.oil>0);assert.ok(far.food>t.food);
  assert.equal(X.lndFar(10),1);assert.equal(X.lndFar(16),1);assert.equal(X.lndFar(17),0.85);assert.equal(X.lndFar(40),0.85);assert.equal(X.lndFar(41),0.7);
  const c20=X.lndCost(20,'p','t'),c60=X.lndCost(60,'p','g');assert.deepEqual(J(c20),{timber:50,food:35,goods:30});assert.ok(c60.iron===20&&c60.oil===10&&c60.timber===110);
  const h=X.lndCost(30,'h');assert.ok(h.iron>30&&h.oil>20,'a hostile landing costs more the further it sails');
});

test('beach defences: each level costs what its price is above the levels already bought',()=>{
  const {X}=load(),B=X.LND_RULES.bdf;
  for(let to=1;to<=3;to++){let sum={};for(let k=1;k<=to;k++)for(const [r,v] of Object.entries(X.lndBdfCost(k-1,k)))sum[r]=(sum[r]||0)+v;assert.deepEqual(sum,J(B[to-1].cost));}
  assert.deepEqual(J(X.lndBdfCost(1,3)),Object.fromEntries(Object.entries(J(B[2].cost)).map(([r,v])=>[r,v-(B[0].cost[r]||0)]).filter(([,v])=>v>0)));
});

test('land taken in a hostile landing counts twice towards the hexes an army may take (28 in any 21 hours)',()=>{
  const {ctx}=load(),v={id:'h1',k:'h',c:5,h:1,d:20,s:NOW-20*3600e3,a:NOW-3600e3,st:'sea',cl:[5,6],w:'foe'};
  const conq=[];for(let k=0;k<25;k++)conq.push({c:100+k,t:NOW-k*60000,d:'foe'});
  assert.equal(ctx.conqCap({conq,lnd:[v]},NOW),'','twenty-five hexes');
  conq.push({c:5,t:NOW-30*60000,d:'foe'},{c:6,t:NOW-20*60000,d:'foe'});
  assert.match(ctx.conqCap({conq,lnd:[v]},NOW),/taken 28 hexes in the last 21 hours \(land taken in a landing counts twice\)/,'twenty-seven hexes, two of them from the landing: twenty-nine');
});

test('Beachhead is earned with the first hex a hostile landing takes, not when the landing is over (VIT-7FFLR)',()=>{
  const {ctx}=load(),a=ctx.ACH.find(x=>x[1]==='lnd-beach'),got=(n,tly=0)=>{ctx.aT=(x,k)=>k==='lnd:h'?tly:0;return a[6]({n});};
  /* an Admiralty's landing makes for three hexes: two taken, and it is still ashore */
  const v={id:'h1',k:'h',c:5,h:1,d:20,s:NOW-20*3600e3,a:NOW-3600e3,st:'sea',cl:[5,6,7],adm:1,w:'foe'},q=(c,o)=>({c,t:NOW-60000,d:'foe',...o});
  assert.equal(got({lnd:[v]}),0,'ashore, nothing taken yet');
  assert.equal(got({lnd:[v],conq:[q(5)]}),1,'the first hex');
  assert.equal(got({lnd:[v],conq:[q(5),q(6)]}),1,'two of three');
  /* not the landing's: another hex, before the boats came, after its day, another enemy's, a hex lost */
  for(const [e,why] of [[q(9),'another hex'],[q(5,{t:v.a-1}),'before the boats came'],[q(5,{t:v.a+DAY+1}),'after its day ashore'],[q(5,{d:'other'}),'taken from another nation'],[{c:5,t:NOW,n:'foe'},'a hex lost']])assert.equal(got({lnd:[v],conq:[e]}),0,why);
  assert.equal(got({lnd:[{...v,k:'p'}],conq:[q(5)]}),0,'a peaceful landing');
  /* the hexes lost again before it was over: the beachhead's colony is still on the record */
  assert.equal(got({lnd:[{...v,st:'fail',won:0}],cln:[{id:'h1',c:5,t:NOW,ty:'g',h:1,d:20,hs:1}]}),1,'taken, then lost');
  assert.equal(got({cln:[{id:'l1',c:5,t:NOW,ty:'g',h:1,d:20}]}),0,'a colony settled in peace');
  /* over, as before: by what it won, or the tally */
  assert.equal(got({lnd:[{...v,st:'ok',won:2}]}),1);assert.equal(got({},3),3);assert.equal(got({}),0,'a computer nation, or one that never landed');
});

test('Beachhead counts land taken on an abandoned coast too, but no landing on free land (27 December 2026)',()=>{
  const {ctx}=load(),a=ctx.ACH.find(x=>x[1]==='lnd-beach'),got=(n,tly={})=>{ctx.aT=(x,k)=>tly[k]||0;return a[6]({n});};
  /* as the referee's landing leaves it: a peaceful voyage with the absent nation in ab, its hexes among the conquests */
  const v={id:'p1',k:'p',c:5,h:1,d:30,s:NOW-4*3600e3,a:NOW-3600e3,st:'ok',cl:[5,6],ty:'g',nm:'Fort',ab:'away',e:NOW-3600e3},C={id:'p1',c:5,t:NOW-3600e3,ty:'g',h:1,d:30,nm:'Fort'};
  assert.equal(got({lnd:[v],cln:[C]}),1,'ashore, with land');
  assert.equal(got({lnd:[{...v,st:'sea'}]}),0,'still at sea');assert.equal(got({lnd:[{...v,st:'fail'}]}),0,'nothing taken: the nation came back, or somebody was first');
  assert.equal(got({lnd:[{...v,ab:undefined}],cln:[C]}),0,'free land is nobody’s');
  assert.equal(got({},{'lnd:ab':2}),2,'an older landing, off the list by now, from the tally');assert.equal(got({},{lnd:4,'lnd:far':1}),0,'colonies on free land');
  assert.match(a[4],/hostile landing or on an abandoned coast/);
});

test('battle: the defenders hold a landing\'s beaches half as strong again, more behind defences; an attack from a far colony is weaker',()=>{
  const {ctx,cell,N}=load(),owner=new Int16Array(N).fill(-1),now=NOW;
  const v={id:'h1',k:'h',c:cell(10,5),h:cell(1,5),d:28,s:now-13*3600e3,a:now-3600e3,st:'sea',cl:[cell(10,5)],w:'foe'};
  const A={id:'me',n:{lnd:[v]},cap:cell(1,5)},B={id:'foe',n:{bdf:{h1:{lv:2,t:now-3600e3}}},cap:cell(30,5)};
  owner[cell(10,5)]=1;const T={list:[A,B],owner,byId:{me:0,foe:1}};
  const m=ctx.BATTLE_MODS[0](T,cell(10,5),0,1);
  assert.equal(m.def,1.5*1.6);assert.equal(m.att,0.85,'28 hexes of sea');assert.match(m.note,/guns on the shore/);
  /* an attack from a colony 45 hexes away, with no land of the homeland near */
  const col=cell(20,8);owner.fill(-1);owner[cell(1,5)]=0;owner[col]=0;owner[cell(21,8)]=0;owner[cell(22,8)]=1;
  A.n={cln:[{id:'l1',c:col,t:now,ty:'g',h:cell(1,5),d:45,nm:'Fort'}]};
  const m2=ctx.BATTLE_MODS[0]({list:[A,B],owner,byId:{me:0,foe:1}},cell(22,8),0,1);assert.equal(m2.att,0.7);assert.match(m2.note,/Fort, 45 hexes across the sea/);
});

test('the colonial edicts: nine, never drawn at random, the last added; each comes once, at its moment, dated then',()=>{
  const {X}=load(),L=X.LND_ISSUES;
  assert.equal(L.length,9);assert.equal(new Set(L.map(x=>x.id)).size,9);
  for(const is of L){assert.ok(is.fo===1&&is.nbx===false&&is.lnd,is.id);assert.equal(is.o.length,3,is.id);for(const o of is.o)assert.ok(o.t&&o.h&&o.e&&o.fx,is.id);
    assert.ok(!/\{(COLONY|COAST|LFOE)\}/.test(is.t),is.id+': no placeholder in the title');}
  const pushes=[...code.matchAll(/ISSUES\.push\(/g)].map(m=>m.index);
  /* the last edicts added but four: the World Assembly Council's (council.test.mjs), the General Staff's
     (general-staff.test.mjs), the edicts about places (place-people.test.mjs), the tax revolts (tax-tools.test.mjs)
     and the party names' rebrand edict (party-names.test.mjs) came after them, then the sanctions (sanctions.test.mjs), the next wonders' (wonder-vote.test.mjs),
     the Office's crimson edict (office.test.mjs), the lost tribes' (south-reaches.test.mjs), Gerald's (gerald.test.mjs),
     the Academy of Music's (anthem.test.mjs), the Assembly's summons (assembly-summons.test.mjs), Bartholomew the snail's (snail.test.mjs), the Bigger Hammer's (bigger-hammer.test.mjs)
     and the canal edict (canals.test.mjs) */
  assert.equal(pushes[pushes.length-34],code.indexOf('for(const is of LND_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of LND_ISSUES){is.fo=1;'.length,'added after every older edict');
  assert.equal(pushes[pushes.length-33],code.indexOf('for(const is of WAC_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of WAC_ISSUES){is.fo=1;'.length,'then the Council’s');
  assert.equal(pushes[pushes.length-32],code.indexOf('for(const is of GS_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of GS_ISSUES){is.fo=1;'.length,'then the General Staff’s');
  assert.equal(pushes[pushes.length-31],code.indexOf('for(const is of PP_ISSUES){ISSUES.push(is)')+'for(const is of PP_ISSUES){'.length,'then the edicts about places');
  assert.equal(pushes[pushes.length-30],code.indexOf('for(const is of TX_CRS){ISSUES.push(is)')+'for(const is of TX_CRS){'.length,'then the tax revolts');
  assert.equal(pushes[pushes.length-29],code.indexOf('for(const is of PTY_ISSUES){ISSUES.push(is)')+'for(const is of PTY_ISSUES){'.length,'then the party names’ rebrand edict');
  assert.equal(pushes[pushes.length-28],code.indexOf('for(const is of SX_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of SX_ISSUES){is.fo=1;'.length,'then the sanctions edicts (1 December, sanctions.test.mjs)');
  assert.equal(pushes[pushes.length-27],code.indexOf('for(const is of GWS_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of GWS_ISSUES){is.fo=1;'.length,'then the next wonders’ edicts (3 December, wonder-vote.test.mjs)');
  assert.equal(pushes[pushes.length-26],code.indexOf('for(const is of OFC_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of OFC_ISSUES){is.fo=1;'.length,'then the Office’s crimson edict (4 December, office.test.mjs)');
  assert.equal(pushes[pushes.length-25],code.indexOf('for(const is of TB_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of TB_ISSUES){is.fo=1;'.length,'then the lost tribes’ first-contact edicts (4 December, south-reaches.test.mjs)');
  assert.equal(pushes[pushes.length-24],code.indexOf('for(const is of GR_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of GR_ISSUES){is.fo=1;'.length,'then Gerald’s ten (5 December, gerald.test.mjs)');
  assert.equal(pushes[pushes.length-23],code.indexOf('for(const is of AN_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of AN_ISSUES){is.fo=1;'.length,'then the Academy of Music’s (6 December, anthem.test.mjs)');
  assert.equal(pushes[pushes.length-22],code.indexOf('for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of ASJ_ISSUES){is.fo=1;'.length,'then the Assembly’s summons (assembly-summons.test.mjs)');
  assert.equal(pushes[pushes.length-21],code.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of SN_ISSUES){is.fo=1;'.length,'then Bartholomew the snail’s (snail.test.mjs)');
  assert.equal(pushes[pushes.length-20],code.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of BH_ISSUES){is.fo=1;'.length,'then the Bigger Hammer’s (bigger-hammer.test.mjs)');
  assert.equal(pushes[pushes.length-19],code.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of CNL_ISSUES){is.fo=1;'.length,'then the canal edict (7 December, canals.test.mjs)');
  assert.equal(pushes[pushes.length-18],code.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of EC_ISSUES){is.fo=1;'.length,'then the echo of war’s (war-echo.test.mjs)');
  assert.equal(pushes[pushes.length-17],code.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of CSG_ISSUES){is.fo=1;'.length,'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes[pushes.length-16],code.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of GRU_ISSUES){is.fo=1;'.length,'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes[pushes.length-15],code.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)')+'for(const is of PLT_ISSUES){'.length,'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes[pushes.length-14],code.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)')+'for(const is of MNY_ISSUES){'.length,'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes[pushes.length-13],code.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)')+'for(const is of ALY_ISSUES){'.length,'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes[pushes.length-12],code.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)')+'for(const is of LNU_ISSUES){is.fo=1;'.length,'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes[pushes.length-11], code.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes[pushes.length-10], code.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes[pushes.length-9], code.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes[pushes.length-8], code.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes[pushes.length-7], code.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes[pushes.length-6], code.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), code.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), code.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), code.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), code.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), code.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs',import.meta.url),'utf8'),/'LND_ISSUES'/);
  const pinned=readFileSync(new URL('./edict-order.txt',import.meta.url),'utf8').trim().split(/\r?\n/);
  assert.deepEqual(pinned.slice(-23,-14),J(L.map(x=>x.id)),'pinned in edict-order.txt, before the Council’s twelve and the General Staff’s two');
  /* when they come */
  const t0=NOW-10*DAY,n={founded:NOW-30*DAY,inbox:[],cln:[{id:'l1',c:5,t:t0,ty:'t',h:1,d:20,nm:'Port'}],seen:[]};
  const due=()=>X.lndDue(n,NOW);
  assert.deepEqual(J(due()),[{id:'lnd-first-boats',at:t0+2*3600e3}]);
  n.seen=['lnd-first-boats'];assert.deepEqual(J(due()),[{id:'lnd-governor',at:t0+2*DAY}]);
  n.seen.push('lnd-governor','lnd-charter');assert.deepEqual(J(due()),[{id:'lnd-port',at:t0+DAY}],'a trading post\'s');
  n.inbox=[{id:'lnd-port'}];assert.equal(due()[0].id,'lnd-homesick','one on the desk is not sent again');
  const n2={founded:NOW-30*DAY,inbox:[],lnr:['h9'],tlf:{'lnd:rep':NOW-DAY},seen:[]};assert.deepEqual(J(X.lndDue(n2,NOW)),[{id:'lnd-beaches-held',at:NOW-DAY}]);
});

test('a landing on an abandoned coast is taken without a war, and only from the nation the referee sealed it against',()=>{
  /* dormant decay (29 Nov 2026) takes a neglected nation's hex the same way, sealed as '~fade' */
  const at=code.indexOf("if(e.w==='~abandoned'||e.w==='~fade'){if(e.d!==vid)continue;}");
  assert.ok(at>code.indexOf('function territory(')&&at<code.indexOf('function landMoved(')||at>0,'territory() takes it');
  assert.match(code,/else if\(!warCovers\(e\.src,vid,e\.t\)&&!\(e\.w&&\(warCovers\(e\.src,e\.w,e\.t\)\|\|warCovers\(e\.w,vid,e\.t\)\)\)\)continue;/,'every other conquest still needs its war');
  /* the referee seals it with the same marker */
  const fn=readFileSync(new URL('../functions/index.js',import.meta.url),'utf8');
  assert.match(fn,/LND_AB = '~abandoned'/);assert.match(fn,/if \(data\.op === 'abandon'\)/);assert.match(fn,/if \(data\.op === 'landing'\)/);
  assert.match(fn,/now - last < LND_AWAY\) return \{ ok: false, why: 'active'/,'fourteen days unplayed, by the server\'s time of the last save');
  assert.match(fn,/w\.g !== 'c' \|\| w\.offA \|\| peaceBy\(cw, uid, now\) \|\| warDone\([^\n]{0,80}\)\) return \{ ok: false, why: 'war' \}[\s\S]{0,250}at - now < LND_NOTICE_MIN/,'a hostile landing only in a war of conquest, announced 12 to 24 hours ahead');
  const shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8');assert.match(shim,/landing: function \(d\)/);assert.match(shim,/abandon: function \(d\)/);
});

test('the defender\'s war letter for a landing on its way',()=>{
  const L=warLetter({site:'https://edictumgame.com'},{to:'a@b.c',kind:'landing',by:'Foeland',nation:'Homeland',capital:'Saltmarsh',at:NOW+13*3600e3,tok:'t'});
  assert.equal(L.subject,'Foeland is sending a landing party');assert.match(L.html,/Saltmarsh/);assert.match(L.text,/Dig in on the beaches/);
  assert.equal(warLetter({site:'x'},{to:'a',kind:'siege',by:'F',capital:'C',tok:'t'}).subject,'F has laid siege to C','sieges as before');
});

test('the admins\' figures: colonies by kind, landings sent, won and seen off',()=>{
  const now=NOW,r=(id,x)=>({id,reg:'meridian',t:now-DAY,founded:now-9*DAY,f:[],f2:[],pol:[],ach:[],dd:null,...rowMore(x,now)});
  const a=r('a',{cln:[{id:'1',c:1,ty:'t',d:40},{id:'2',c:2,ty:'g',d:10,hs:1}],lnd:[{st:'sea'}],tly:{'lnd:v':3,'lnd:hv':1,'lnd:h':1,'lnd:ab':1}});
  const b=r('b',{tly:{'lnd:rep':2,'lnd:bd':1}}),c=r('c',{});
  assert.deepEqual(a.lnd,{c:2,ty:[1,0,0],hs:1,v:3,hv:1,h:1,rep:0,ab:1,bd:0,far:40,sea:1});assert.equal(c.lnd,null);
  const M=moreSummary({rows:[a,b,c],at:now},{health:[],bugs:[],tickets:[],posts:[],alliances:[]},'',now).content.lnd;
  assert.deepEqual(M,{nations:1,colonies:2,ty:[1,0,0],beach:1,sent:3,hostile:1,won:1,repelled:2,abandoned:1,dug:1,far:40,sea:1});
  assert.match(SEC,/stDeep=\(f=>function\(M\)\{return f\.apply\(this,arguments\)\+stLanding\(M\);\}\)\(stDeep\);/);
});

test('harbour claims across the water: 16 hexes, 20 with a navy; the Shore Battery, a coastal defence building',()=>{
  assert.match(code,/const MP_CLAIM_REACH=16,MP_NAVY_REACH=20;\nfunction mpHarbourReach\(n\)\{return pol\(n\)\.navalFleet\?MP_NAVY_REACH:MP_CLAIM_REACH;\}/);
  assert.match(code,/your harbours reach 20 hexes across water to claim land, not 16/);
  const {ctx}=load();const B=ctx.BUILDINGS.shorebat;
  assert.ok(B&&B.c==='def'&&B.need==='coast'&&B.icon==='shorebat'&&B.cost.iron>0&&B.h>0&&B.up.iron===1);
  assert.ok(ctx.DC_GLYPH.shorebat&&ctx.BLD_ICO.shorebat&&ctx.DC_GEO.shorebat==='coast');
  assert.ok(ctx.MILESTONES[0].b.includes('shorebat'),'unlocked with the Naval Dockyard');
});

test('the defender: a landing on its way, on the map\'s panel, and beach defences bought against it, level by level',()=>{
  const me={id:'me',me:true,n:null},foe={id:'foe',n:{name:'Grimsund',lnd:[{id:'h9',k:'h',c:7,h:1,d:20,s:NOW-3600e3,a:NOW+11*3600e3,st:'sea',cl:[7,8],w:'me',wn:'Homeland'}]}};
  const other={id:'x',n:{name:'Elsewhere',lnd:[{id:'h8',k:'h',c:9,h:1,d:20,s:NOW,a:NOW+12*3600e3,st:'sea',cl:[9],w:'someone'}]}};
  let saved=null;const toasts=[];
  const nation={name:'Homeland',stock:{food:500,timber:500,iron:500,oil:500,goods:500},log:[]};
  const {X,ctx}=load({allNations:()=>[me,foe,other],stockNow:n=>({...n.stock}),lacking:(c,st)=>Object.keys(c).filter(r=>st[r]<c[r]),costText:c=>Object.entries(c).map(([r,v])=>v+' '+r).join(', '),list:a=>a.join(' and '),
    roundStock:st=>st,commit:n=>{saved=n;ctx.S.nation=n;},render:()=>{},toast:t=>toasts.push(t),placePhrase:()=>'on the coast of Saltreach',landName:()=>'Saltreach',fmtTime:t=>'at '+t,dsBump:()=>{}});
  ctx.S.nation=nation;me.n=nation;
  const th=X.lndThreats(NOW);assert.equal(th.length,1,'only the landing aimed at this nation');assert.equal(th[0].v.id,'h9');
  const card=X.lndThreatCard(th[0],NOW);assert.match(card,/A landing is coming/);assert.match(card,/Grimsund/);assert.match(card,/data-act="lnd-dig" data-id="h9" data-lv="1"/);assert.match(card,/50% the stronger/);
  X.lndDigIn('h9',2);assert.ok(saved,'saved');assert.equal(saved.bdf.h9.lv,2);assert.equal(saved.log[0].k,'lndbd');
  const B=X.LND_RULES.bdf;for(const r of Object.keys(B[1].cost))assert.equal(saved.stock[r],500-B[1].cost[r],'paid level two at once: '+r);
  const before=JSON.parse(JSON.stringify(saved.stock));X.lndDigIn('h9',3);assert.equal(saved.bdf.h9.lv,3);
  for(const r of Object.keys(B[2].cost))assert.equal(saved.stock[r],before[r]-(B[2].cost[r]-(B[1].cost[r]||0)),'level three for the difference: '+r);
  assert.match(X.lndThreatCard(th[0],NOW),/as ready as they can be/);assert.equal(X.lndBdfLv(saved,'h9'),3);
  X.lndDigIn('h8',1);assert.equal(saved.bdf.h8,undefined,'never against a landing on someone else');
});

/* 30 November 2026: Valdor, its capital on an island and nearly all its land one Settlement colony, was at war with the
   neighbour inside that colony and could attack none of its hexes, told only that none were "within reach" */
function colonyWar(over={}){
  const saved=[],toasts=[];let T=null;
  const L=load({territory:()=>T,stockNow:n=>({...n.stock}),lacking:(c,st)=>Object.keys(c).filter(r=>(st[r]||0)<c[r]),costText:c=>Object.entries(c).map(([r,v])=>v+' '+r).join(', '),
    list:a=>a.join(' and '),roundStock:st=>st,commit:n=>{saved.push(n);L.ctx.S.nation=n;T.list[0].n=n;},render:()=>{},toast:t=>toasts.push(t),landName:()=>'The Mill Country',fmt1:v=>v.toFixed(1),...over});
  const {cell,N}=L,owner=new Int16Array(N).fill(-1),cap=cell(2,5),col=cell(20,5);
  for(const c of [cap,cell(3,5),cell(2,6)])owner[c]=0;
  for(let q=18;q<=24;q++)for(let r=3;r<=7;r++)owner[cell(q,r)]=0;
  /* the neighbour: two hexes inside the colony's land, its capital one more */
  const foeCap=cell(26,5);for(const c of [cell(25,5),cell(25,4),foeCap])owner[c]=1;
  const n={name:'Valdor',stock:{food:900,timber:900,iron:900,oil:900,goods:900},log:[],cities:[],cln:[{id:'l1',c:col,t:NOW-4*DAY,ty:'s',h:cap,d:20,nm:'East Landings'}]};
  const foe={id:'foe',n:{name:'Bronncin'},cap:foeCap};
  /* the war's frontier before the colonies have their say: the neighbour's two hexes, beside the colony */
  T={list:[{id:'me',me:true,n,cap},foe],owner,byId:{me:0,foe:1},count:[38,3],isCap:{[cap]:1,[foeCap]:1},_fr:new Map([[cell(25,5),{gap:0}],[cell(25,4),{gap:0}]])};
  L.ctx.S.nation=n;L.ctx.enemies=()=>[foe];
  return {...L,T:()=>T,saved,toasts,foe,cells:[cell(25,5),cell(25,4)],col,cap};
}

test('a colony that is no Garrison is no base for an attack: the frontier leaves its reach out, and the war panels say why',()=>{
  const W=colonyWar(),{X,ctx}=W,T=W.T();
  const fr=ctx.frontier(T);assert.equal(fr.size,0,'neither hex: they lie in reach of the Settlement only');
  const b=X.lndColBlock(T,'foe');assert.deepEqual(J(b.cells).sort(),J(W.cells).sort());assert.equal(b.cols[0].col.id,'l1');
  const box=ctx.warControls({id:'foe',n:{name:'Bronncin'}});
  assert.ok(!box.includes(OUT),'not the bare "none within reach"');
  assert.match(box,/Your land beside Bronncin is East Landings, a Settlement colony, and your army attacks only from the homeland or a Garrison colony/);
  assert.match(box,/data-act="lnd-rt" data-id="l1" data-ty="g">Make it a Garrison</);
  assert.match(ctx.armyBlock(T,0),/East Landings, a Settlement colony/,'and the army\'s note');
  const hex=ctx.MAP_PANEL.map(f=>f({cell:W.cells[0]})).join('');assert.match(hex,/Not from a Settlement/);assert.match(hex,/this hex cannot be attacked from there/);
  assert.equal(ctx.MAP_PANEL.map(f=>f({cell:W.cap})).filter(h=>/Not from a/.test(h)).length,0,'nothing on a hex of its own');
  /* a nation it reaches from the homeland is none of this */
  assert.equal(X.lndColBlock(T,'me'),null);
  const T2={...T,_fr:new Map()};ctx.frontier(T2);assert.equal(X.lndColBlock(T2,'foe'),null,'nothing left out, nothing to say');
  assert.ok(ctx.warControls({id:'foe',n:{name:'Bronncin'}}).includes('East Landings'),'a frontier of its own each time');
});

test('a colony changes its type once a week, for materials by its size; a new Garrison\'s troops take a day, then the army attacks from it',()=>{
  const W=colonyWar(),{X,ctx}=W,T=W.T(),R=X.LND_RULES.re;
  assert.equal(R.wait,DAY);assert.equal(R.gap,7*DAY);
  const K=()=>X.lndGeo(W.T(),0).cols[0];
  assert.equal(K().cells.length,35);
  assert.deepEqual(J(X.lndRtCost(K(),'g')),{iron:Math.round(30+0.1*35),oil:Math.round(15+0.05*35)},'iron and oil by its size');
  assert.deepEqual(Object.keys(X.lndRtCost(K(),'s')).sort(),['food','goods']);assert.deepEqual(Object.keys(X.lndRtCost(K(),'t')).sort(),['goods','timber']);
  assert.match(X.lndRtWhy(K(),'s',NOW),/is a Settlement already/);assert.equal(X.lndRtWhy(K(),'g',NOW),'');
  /* the form: the other two kinds, a Garrison chosen first, what it costs, what it keeps, when the troops come */
  ctx.S.lndRt='l1';const form=X.lndRtForm(X.lndGeo(T,0),NOW);
  assert.match(form,/data-lndrt value="t"/);assert.match(form,/data-lndrt value="g" checked/);assert.ok(!/data-lndrt value="s"/.test(form));
  assert.match(form,/Its troops take 24 hours to arrive/);assert.match(form,/data-act="lnd-rt-go" data-id="l1" data-ty="g"/);assert.match(form,/iron/);
  /* made a Garrison: paid, dated, its troops a day away; still no base until they come */
  X.lndRetype('l1','g');
  const n=W.saved.at(-1),C=n.cln[0];assert.ok(n,'saved');
  assert.equal(C.ty,'g');assert.equal(C.rt,NOW);assert.equal(C.gw,NOW+DAY);
  assert.equal(n.stock.iron,900-Math.round(30+0.1*35));assert.equal(n.stock.oil,900-Math.round(15+0.05*35));assert.equal(n.stock.food,900,'nothing else');
  assert.equal(n.log[0].k,'lndrt');assert.equal(n.log[0].b,'g');assert.match(W.toasts.at(-1),/East Landings is a Garrison now\. Its troops arrive at /);
  assert.ok(!X.lndBase(C,NOW)&&!X.lndBase(C,NOW+DAY-1)&&X.lndBase(C,NOW+DAY),'a base once the troops have come');
  assert.equal(ctx.frontier(W.T()).size,0,'not yet');
  assert.match(ctx.warControls({id:'foe',n:{name:'Bronncin'}}),/a new Garrison: its troops arrive at /);
  assert.ok(X.lndUpkeepOf(K()).iron>0,'a Garrison\'s iron and oil from the start');
  /* once a week */
  assert.match(X.lndRtWhy(K(),'s',NOW+3*DAY),/at most once a week/);X.lndRetype('l1','s');assert.equal(W.saved.length,1,'refused');
  assert.match(ctx.S.lndMsg,/at most once a week/);
  ctx.S.lndRt='l1';assert.match(X.lndRtForm(X.lndGeo(W.T(),0),NOW+DAY),/again from at /);
  /* the troops arrive: the neighbour's hexes are in reach */
  const n2=ctx.clone(n);n2.cln[0].gw=NOW-1;W.T().list[0].n=n2;ctx.S.nation=n2;
  const fr=ctx.frontier(W.T());assert.deepEqual([...fr.keys()].sort(),J(W.cells).sort());assert.equal(X.lndColBlock(W.T(),'foe'),null);
  assert.ok(ctx.warControls({id:'foe',n:{name:'Bronncin'}}).includes(OUT),'the war box as before (no rewrite where nothing is left out)');
  /* the record keeps both times, bounded */
  assert.deepEqual(J(X.lndCleanC(C)),J(C));
  const bad=X.lndCleanC({...C,gw:C.rt+3*DAY});assert.equal(bad.gw,undefined,'troops never more than a day away');
  assert.equal(X.lndCleanC({...C,ty:'s'}).gw,undefined,'only a Garrison waits for troops');
  assert.equal(X.lndCleanC({...C,rt:C.t-1}).rt,undefined,'never changed before it landed');
});

test('short of materials, or a colony no longer apart, it keeps its type',()=>{
  const W=colonyWar({stockNow:()=>({food:0,timber:0,iron:5,oil:0,goods:0})}),{X,ctx}=W;
  X.lndRetype('l1','g');assert.equal(W.saved.length,0);assert.match(ctx.S.lndMsg,/costs .*iron.*You need iron and oil more/);
  const W2=colonyWar(),T=W2.T();for(let q=3;q<=18;q++)T.owner[W2.cell(q,5)]=0;
  assert.match(W2.X.lndRtWhy(W2.X.lndGeo(T,0).cols[0],'g',NOW),/no longer a colony/,'grown into the homeland');
});

test('before a war: the declaration warns when only a colony that is no base reaches the nation',()=>{
  const W=colonyWar(),{X,ctx}=W,T=W.T();
  assert.equal(X.lndWarPreview(T,'foe').cols[0].col.id,'l1');
  /* the section's wrapper over the game's confirm box */
  const L=load({territory:()=>T,warControls:()=>'<div class="war-box"><p class="war-k">Declare war on Bronncin?</p><p>Your army can then attack.</p><div class="row"><button class="btn danger solid" data-act="war-declare" data-id="foe">Declare war</button></div></div>'});
  L.ctx.S.nation=T.list[0].n;L.ctx.S.confirmWar='foe';
  const box=L.ctx.warControls({id:'foe',n:{name:'Bronncin'}});
  assert.match(box,/<p class="lnd-wn">Your land beside Bronncin is East Landings, a Settlement colony[^<]*declared now, the war could not reach their land from there/);
  assert.ok(box.indexOf('lnd-wn')<box.indexOf('data-act="war-declare"'),'above the button');
  /* homeland land as near: no warning */
  const T2={...T,owner:T.owner.slice()};T2.owner[W.cell(29,5)]=0;/* nine hexes from where the colony landed: not the colony's */
  assert.equal(X.lndWarPreview(T2,'foe'),null,'the homeland reaches it too');
  /* a Garrison whose troops have come: no warning either */
  const n=ctx.clone(T.list[0].n);n.cln[0].ty='g';T.list[0].n=n;ctx.S.nation=n;assert.equal(X.lndWarPreview(T,'foe'),null);
});

test('a beachhead near an older colony is its own: a Garrison there is a base, not land of the Trading Post',()=>{
  const {X,ctx,cell,N}=load(),owner=new Int16Array(N).fill(-1),cap=cell(2,5);
  for(const c of [cap,cell(3,5)])owner[c]=0;
  for(const c of [cell(20,5),cell(21,5)])owner[c]=0;
  owner[cell(25,5)]=0;owner[cell(26,5)]=1;owner[cell(27,5)]=1;
  const n={cln:[{id:'l1',c:cell(20,5),t:NOW-9*DAY,ty:'t',h:cap,d:17,nm:'Corrow Landing'},{id:'h2',c:cell(25,5),t:NOW-DAY,ty:'g',h:cap,d:15,nm:'Beachhead',hs:1}],cities:[]};
  const T={list:[{id:'me',me:true,n,cap},{id:'foe',n:{name:'Bevmark'},cap:cell(27,5)}],owner,byId:{me:0,foe:1},count:[5,2],isCap:{[cap]:1,[cell(27,5)]:1},_fr:new Map([[cell(26,5),{gap:0}]])};
  const G=X.lndGeo(T,0);
  assert.deepEqual(J(G.cols.map(K=>[K.col.id,K.cells.length,K.lost])),[['l1',2,false],['h2',1,false]],'five hexes apart, each keeps its own');
  ctx.S.nation=n;
  assert.ok(ctx.frontier(T).has(cell(26,5)),'the army attacks from the beachhead');assert.equal(X.lndColBlock(T,'foe'),null);
  /* the same land, joined into one patch: one colony, the older's, as before */
  const T2={...T,owner:owner.slice()};for(let q=22;q<=24;q++)T2.owner[cell(q,5)]=0;
  assert.deepEqual(J(X.lndGeo(T2,0).cols.map(K=>[K.col.id,K.cells.length,K.lost])),[['l1',6,false],['h2',0,true]]);
});

/* 29 December 2026 (VIT-676Y9): a player's Garrison took the hex between it and an older Settlement, a Dominion, and from
   that moment could attack nothing: the joined land went down as the Settlement's alone, the Garrison as "lost" */
function twoColonies(over={},cols=[{},{}]){
  const L=load({landName:()=>'The Mill Country',fmt1:v=>v.toFixed(1),...over}),{cell,N}=L,owner=new Int16Array(N).fill(-1),cap=cell(2,5),foeCap=cell(24,9);
  for(const c of [cap,cell(3,5)])owner[c]=0;
  /* the Settlement's land, the gap at q 22, and the Garrison's; the enemy along the south of both */
  for(const q of [19,20,21,23,24])owner[cell(q,5)]=0;
  for(let q=19;q<=24;q++)owner[cell(q,6)]=1;owner[foeCap]=1;
  const n={name:'Valdor',log:[],cities:[],cln:[{id:'s1',c:cell(20,5),t:NOW-20*DAY,ty:'s',h:cap,d:45,nm:'East Landings',dm:NOW-9*DAY,...cols[0]},{id:'g2',c:cell(24,5),t:NOW-3*DAY,ty:'g',h:cap,d:20,nm:'Fort Corrow',...cols[1]}]};
  const front=new Map();for(let q=19;q<=24;q++)front.set(cell(q,6),{gap:0});
  const T={list:[{id:'me',me:true,n,cap},{id:'foe',n:{name:'Bronncin'},cap:foeCap}],owner,byId:{me:0,foe:1},count:[7,7],isCap:{[cap]:1,[foeCap]:1},_fr:front};
  const J2={...T,owner:owner.slice(),_fr:new Map(front)};J2.owner[cell(22,5)]=0;/* the hex between them taken */
  L.ctx.S.nation=n;return {...L,n,apart:T,joined:J2,front};
}

test('a Garrison that grows into an older colony keeps its troops: the army attacks from all the joined land (VIT-676Y9)',()=>{
  const {X,ctx,cell,n,joined:T,front}=twoColonies(),G=X.lndGeo(T,0);
  assert.deepEqual(J(G.cols.map(K=>[K.col.id,K.cells.length,K.lost])),[['s1',6,false],['g2',0,true]],'one colony\'s land still, the older\'s: its upkeep, its city and its slot');
  assert.equal(G.cols[1].into.id,'s1');assert.equal(G.cols[0].into,undefined);
  assert.deepEqual([...ctx.frontier(T).keys()].sort(),[...front.keys()].sort(),'every hex the army reached before');
  assert.equal(X.lndColBlock(T,'foe'),null);assert.equal(X.lndWarPreview(T,'foe'),null,'nor a warning before a war');
  /* the attack comes from the Garrison: weaker by the sea it crossed, not the Settlement's */
  assert.equal(X.lndSourceCol(T,0,cell(19,6),G).col.id,'g2');
  assert.match(ctx.BATTLE_MODS.map(f=>f(T,cell(19,6),0,1)).filter(Boolean)[0].note,/comes from Fort Corrow, 20 hexes across the sea/);
  /* it makes no difference which of the two landed first */
  n.cln.reverse();const R={...T,list:[{...T.list[0]},T.list[1]]};assert.equal(ctx.frontier(R).size,front.size);n.cln.reverse();
  /* two colonies that are no base stay none, joined or not */
  const W=twoColonies({},[{},{ty:'t'}]);assert.equal(W.ctx.frontier(W.joined).size,0);assert.equal(W.X.lndColBlock(W.joined,'foe').cols[0].col.id,'s1');
  /* the Garrison's landing hex lost to the enemy: the land left is the Settlement's */
  const T3={...T,owner:T.owner.slice(),_fr:new Map(front)};T3.owner[cell(24,5)]=1;assert.equal(ctx.frontier(T3).size,0);
});

test('the joined land pays the Garrison\'s iron and oil, as much whichever colony landed first (VIT-676Y9)',()=>{
  const {X,ctx,n,apart,joined:T}=twoColonies(),U=X.LND_RULES.up,near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-9,m+': '+a+' and '+b);
  const G=X.lndGeo(T,0),o=X.lndUpkeepOf(G.cols[0]),want=(U.gar[0]+U.gar[1]*6)*(1+20/U.k);
  near(o.iron,want,'iron for all six hexes, over the Garrison\'s own voyage');near(o.oil,want,'and oil');
  const bare=X.lndUpkeepOf({...G.cols[0],gar:undefined});assert.equal(bare.iron,undefined);near(o.food,bare.food,'food as a Settlement');near(o.goods,bare.goods,'goods as a Settlement');
  assert.equal(G.cols[1].paid,true);assert.equal(X.lndUpkeepOf(X.lndGeo(apart,0).cols[0]).iron,undefined,'apart, each pays its own');
  /* what economy() takes off the stores a day */
  const dem=Object.fromEntries(ctx.RES.map(r=>[r,new Float64Array(2)])),prod=Object.fromEntries(ctx.RES.map(r=>[r,new Float64Array(2)]));
  ctx.lndEcon(T,null,prod,dem,2);near(dem.iron[0],want,'in the economy');near(dem.oil[0],want,'oil too');
  /* the Garrison first: the same iron and oil */
  n.cln.reverse();const R=X.lndGeo({...T,list:[{...T.list[0]},T.list[1]]},0);assert.equal(R.cols[0].col.id,'g2');near(X.lndUpkeepOf(R.cols[0]).iron,want,'landed first');assert.equal(R.cols[0].gar,undefined,'paid once');n.cln.reverse();
  /* troops on their way are paid for from the start; two colonies without a Garrison pay no iron */
  const P=twoColonies({},[{},{rt:NOW-3600e3,gw:NOW+23*3600e3}]);near(P.X.lndUpkeepOf(P.X.lndGeo(P.joined,0).cols[0]).iron,want,'on their way');
  const W=twoColonies({},[{},{ty:'t'}]);assert.equal(W.X.lndUpkeepOf(W.X.lndGeo(W.joined,0).cols[0]).iron,undefined);
});

test('a joined Garrison\'s troops can be sent home: its type changed, the iron and oil and the attacks end (VIT-676Y9)',()=>{
  const saved=[],toasts=[];
  const W=twoColonies({stockNow:n=>({...n.stock}),lacking:(c,st)=>Object.keys(c).filter(r=>(st[r]||0)<c[r]),costText:c=>Object.entries(c).map(([r,v])=>v+' '+r).join(', '),list:a=>a.join(' and '),
    roundStock:st=>st,commit:n=>{saved.push(n);W.ctx.S.nation=n;W.joined.list[0].n=n;},render:()=>{},toast:t=>toasts.push(t),territory:()=>W.joined}),{X,ctx,n,joined:T}=W;
  n.stock={food:900,timber:900,iron:900,oil:900,goods:900};
  const K=()=>X.lndGeo(T,0).cols[1];
  assert.equal(X.lndRtWhy(K(),'t',NOW),'');assert.match(X.lndColRow(K(),NOW),/data-act="lnd-rt" data-id="g2">Change its type</);assert.ok(!/cle/.test(X.lndColRow(K(),NOW)),'no land of its own to give up');
  ctx.S.lndRt='g2';const form=X.lndRtForm(X.lndGeo(T,0),NOW);
  assert.match(form,/Fort Corrow<\/b>, its land joined to East Landings, is a Garrison/);
  assert.match(form,/Its troops go home: your army will no longer attack from this land, and East Landings no longer pays 2\.2 iron, 2\.2 oil a day for them/);assert.ok(!/Keeping it then costs/.test(form));
  X.lndRetype('g2','t');assert.equal(saved.length,1);assert.equal(saved[0].cln[1].ty,'t');
  assert.equal(X.lndUpkeepOf(X.lndGeo(T,0).cols[0]).iron,undefined,'nothing more to pay');assert.equal(ctx.frontier(T).size,0,'no troops, no attacks');
  /* made a Trading Post, it is no colony of its own any more: never a cheap Garrison again */
  assert.match(X.lndRtWhy(K(),'g',NOW+8*DAY),/no longer a colony/);assert.ok(!/Change its type/.test(X.lndColRow(K(),NOW)));
});

test('its troops still on their way, the war panels say when they arrive',()=>{
  const {X,ctx,joined:T}=twoColonies({},[{},{rt:NOW-3600e3,gw:NOW+23*3600e3}]);
  ctx.territory=()=>T;assert.equal(ctx.frontier(T).size,0,'not yet');
  assert.match(ctx.warControls({id:'foe',n:{name:'Bronncin'}}),/Your land beside Bronncin is Fort Corrow, a new Garrison: its troops arrive at /);
  assert.equal(X.lndColBlock(T,'foe').cols[0].col.id,'g2');
});

test('a colony that is no base, lying nearer, does not keep the army from a hex a Garrison reaches (VIT-676Y9)',()=>{
  const {X,ctx,cell,apart:T}=twoColonies(),G=X.lndGeo(T,0);
  assert.deepEqual(J(G.cols.map(K=>[K.col.id,K.cells.length,K.lost])),[['s1',3,false],['g2',2,false]]);
  const fr=ctx.frontier(T);
  assert.ok(fr.has(cell(21,6)),'beside the Settlement, two hexes from the Garrison\'s land');assert.equal(X.lndSourceCol(T,0,cell(21,6),G).col.id,'g2');
  assert.ok(!fr.has(cell(19,6))||X.lndSourceCol(T,0,cell(19,6),G).col.id==='g2');
  /* out of the Garrison's reach (more than four hexes from its land) it is still the Settlement's alone, and kept out */
  const far=cell(17,6),T2={...T,owner:T.owner.slice(),_fr:new Map([[far,{gap:0}]])};T2.owner[far]=1;
  assert.equal(ctx.frontier(T2).size,0);assert.equal(X.lndColBlock(T2,'foe').cols[0].col.id,'s1');
});

test('the Landing parties tool says where a joined colony\'s land went, not that it is lost (VIT-676Y9)',()=>{
  const {X,joined:T,n}=twoColonies(),row=i=>X.lndColRow(X.lndGeo(T,0).cols[i],NOW);
  assert.match(row(1),/Fort Corrow<\/b><\/button> · Garrison · its land has joined East Landings; your army attacks from all of it, and East Landings pays for its troops</);assert.ok(!/ · lost/.test(row(1)));
  assert.match(row(0),/ · keeps [^<]* 2\.2 iron, 2\.2 oil a day</,'and its own row counts them');
  n.cln[1].ty='t';const T2={...T};assert.match(X.lndColRow(X.lndGeo(T2,0).cols[1],NOW),/ · its land has joined East Landings</);
  const T3={...T,owner:T.owner.slice()};for(const [c,o] of T3.owner.entries())if(o===0&&c%40>10)T3.owner[c]=1;
  assert.match(X.lndColRow(X.lndGeo(T3,0).cols[1],NOW),/ · lost</,'its land taken');
});

test('a city on a nearby island remains a colony and can change its type',()=>{
  const {X,ctx,cell,N}=load({costText:()=>'',fmt1:String}),owner=new Int16Array(N).fill(-1),cap=cell(2,5),col=cell(7,5);
  owner[cap]=0;owner[col]=0;
  const n={name:'Nation',cln:[{id:'l1',c:col,t:NOW-DAY,ty:'t',h:cap,d:5,nm:'Haven'}],cities:[]};
  const T={list:[{id:'me',me:true,n,cap}],owner,byId:{me:0}};ctx.S.nation=n;
  let G=X.lndGeo(T,0);assert.equal(G.cols[0].joined,false);assert.equal(G.cols[0].cells.length,1);
  n.cities=[{id:'c1',c:col,nm:'Haven City'}];G=X.lndGeo(T,0);
  assert.equal(G.cols[0].city.id,'c1');assert.equal(X.lndSlots(G),2);assert.equal(X.lndRtWhy(G.cols[0],'s',NOW),'');
  ctx.S.lndRt='l1';assert.match(X.lndRtForm(G,NOW),/Make it a Garrison/);
  for(let q=3;q<=6;q++)owner[cell(q,5)]=0;
  const connected=X.lndGeo({...T,owner:owner.slice()},0);assert.equal(connected.cols[0].joined,true);assert.equal(X.lndActive(connected).length,0);
});

/* the provinces, as far as a colony's division needs them: each division's seat is its recorded hex while it is held */
const PRV_STUBS={prvOnRec:n=>!!(n&&n.prov&&n.prov.on&&n.prov.l&&n.prov.l.length),PRV_MAXL:88,prvOfCell:()=>null,prvCheckOld:()=>'',prvPrune:()=>{},
  prvNew:(n,P,seat,nm)=>({id:++P.q,nm,s:seat}),prvNameIdea:(n,cell,P,from)=>from+'shire',cityLabel:(n,c)=>c.nm,prvLow:s=>String(s).toLowerCase(),prvT2:()=>'Provinces',
  prvNatWith:(T,i,P)=>{const prov=P.l.map(q=>({id:q.id,q,nm:q.nm,dorm:T.owner[q.s]!==i,seat:T.owner[q.s]===i?q.s:-1,src:[q.s]}));return {prov,max:5,byId:new Map(prov.map(p=>[p.id,p]))};}};

test('a colony\'s province (7 December 2026): only for a colony apart from the homeland; one the homeland has reached takes a homeland name, once',()=>{
  const W=colonyWar({...PRV_STUBS,seaIsles:(T,i)=>{const id=W.ctx.landPatches(T,i),c=T.list[i].cap;return {id,main:id.has(c)?id.get(c):-1};}}),{X,ctx,cell}=W,T=W.T();
  ctx.S.nation.prov={on:1,l:[{id:1,nm:'Greater Valdor',s:W.cap}],q:1,x:{}};
  assert.equal(X.LND_OVS,'Overseas Territory of ');
  /* across the sea: a division of its own, named for it */
  assert.equal(X.lndProvinceTry(T,0),true);
  let m=W.saved.at(-1);assert.equal(m.cln[0].pv,1);assert.deepEqual(m.prov.l.map(q=>q.nm),['Greater Valdor','Overseas Territory of Valdor']);
  assert.equal(X.lndProvinceTry(T,0),false,'tried once');
  assert.equal(X.lndProvinceHome(T,0),false,'still overseas: the name stays');
  /* the homeland grows along row 5 into the colony's land: the division is overseas no more */
  const T2={...T,owner:T.owner.slice()};for(let q=3;q<=18;q++)T2.owner[cell(q,5)]=0;
  const k=W.saved.length;assert.equal(X.lndProvinceHome(T2,0),true);assert.equal(W.saved.length,k+1);
  m=W.saved.at(-1);assert.deepEqual(m.prov.l.map(q=>q.nm),['Greater Valdor','East Landingsshire'],'a name from the colony\'s own');
  assert.deepEqual(J(m.log[0]),{t:NOW,k:'lndj',a:'East Landingsshire',b:'Overseas Territory of Valdor',fx:'The Mill Country',c:W.col});
  assert.match(W.toasts.at(-1),/^Overseas Territory of Valdor is joined to your homeland by land, so it is overseas no more: it is called East Landingsshire now\.$/);
  assert.equal(X.lndProvinceHome(T2,0),false,'once: the new name is not overseas');
  /* a save refused (a second tab): not tried again, nor said again, until the page loads again */
  {const W3=colonyWar({...PRV_STUBS,seaIsles:(T,i)=>{const id=W3.ctx.landPatches(T,i),c=T.list[i].cap;return {id,main:id.has(c)?id.get(c):-1};}});
    W3.ctx.commit=()=>{};const n3=W3.ctx.S.nation;n3.seed='s3';n3.prov={on:1,l:[{id:1,nm:'Greater Valdor',s:W3.cap},{id:2,nm:'Overseas Territory of Valdor',s:W3.col}],q:2,x:{}};
    const T3={...W3.T(),owner:W3.T().owner.slice()};for(let q=3;q<=18;q++)T3.owner[cell(q,5)]=0;
    assert.equal(W3.X.lndProvinceHome(T3,0),true);assert.equal(W3.X.lndProvinceHome(T3,0),false);assert.equal(W3.toasts.length,1);}
  assert.equal(ctx.logLine({k:'lndj',a:'East Landingsshire',b:'Overseas Territory of Valdor'}),'Overseas Territory of Valdor is joined to the homeland by land, and is called East Landingsshire now.');
  assert.equal(ctx.NOTIF_K.lndj,'Colonies');
  /* a colony that lands on land joined to the capital's already gets no division, and is not tried again */
  ctx.S.nation=J(m);ctx.S.nation.cln.push({id:'l2',c:cell(10,5),t:NOW,ty:'t',h:W.cap,d:4,nm:'Near Landing'});T.list[0].n=ctx.S.nation;
  assert.equal(X.lndProvinceTry(T2,0),true);
  m=W.saved.at(-1);assert.equal(m.cln[1].pv,1);assert.equal(m.prov.l.length,2,'no Overseas Territory on the homeland');
  assert.equal(X.lndProvinceTry(T2,0),false);
  /* a city at the seat names it; a division the nation named itself keeps its name */
  const P=ctx.S.nation.prov;P.l.push({id:3,nm:'Overseas Territory of Old Valdor',s:cell(12,5)},{id:4,nm:'Our Overseas Territory',s:cell(14,5)});P.q=4;ctx.S.nation.cities=[{id:'c9',c:cell(12,5),nm:'Port Narino'}];
  assert.equal(X.lndProvinceHome(T2,0),true);
  m=W.saved.at(-1);assert.deepEqual(m.prov.l.map(q=>q.nm),['Greater Valdor','East Landingsshire','Port Narinoshire','Our Overseas Territory']);
});

test('in Landings mode selecting owned land opens the hex',()=>{
  const W=colonyWar(),{ctx}=W,T=W.T();ctx.S.view='map';ctx.S.mpMode='land';ctx.S.mapTarget=8;ctx.render=()=>{};
  const handled=ctx.MAP_CLICK.some(f=>f({kind:'main',cell:W.col}));
  assert.equal(handled,true);assert.equal(ctx.S.mpMode,'');assert.equal(ctx.S.mapCell,W.col);assert.equal(ctx.S.mapTarget,null);
});

test('the map removes the landing marker and sea lane when a city stands on that hex',()=>{
  const W=colonyWar(),{ctx}=W,T=W.T(),paths=[];let atCity=false;
  ctx.mapOpt=()=>true;ctx.cityState=()=>({byCell:atCity?new Map([[W.col,{}]]):new Map()});ctx.lndPath=()=>[W.cap,W.col];ctx.nationColor=()=> '#333';ctx.HEX_R=10;ctx.S.mpMode='';
  const g={save(){},restore(){},setLineDash(){},beginPath(){},lineTo(){},moveTo(){},closePath(){},fill(){},stroke(){paths.push(1);},translate(){}};
  const M={T,g,s:1,scr:c=>[c,0],off:()=>false,col:{ink:'#000'}};
  const layer=ctx.MAP_LAYERS.find(x=>x.stage==='top'&&x.kinds.includes('visit'));
  layer.draw(M);assert.ok(paths.length>0,'an active colony without a city is marked');
  paths.length=0;atCity=true;layer.draw(M);assert.equal(paths.length,0,'the city replaces the landing marker and lane');
});
