// Colonies joined to the homeland (18 December 2026, game/parts/js/2026-12-18-colony-union.js; docs/colony-union.md):
// the record's new fields, the homeland's land (an incorporated colony, a bridge or sea tunnel), the slots, a Dominion's
// upkeep and the steps' prices, where a colony lies from the homeland, when each step may be taken, the referendum's
// odds and its fixed answer, the three steps on the record (a Dominion, a referendum, a decree), the tick (the vote's
// result, colonies marked apart, the union and its land credits), the edict (due, its colony, its answers), the
// Overseas Territory renamed, the division panel's note on merging, the form, the history, the Dispatch, the
// achievement and How to play.
// Run with: npm run test:fx
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const code=source.slice(source.indexOf('<script>')+8,source.lastIndexOf('</script>'));
const cutAt=(from,to)=>{const a=code.indexOf(from),b=code.indexOf(to,a+from.length);assert.ok(a>0&&b>a,'found '+from);return code.slice(a,b);};
/* the colonies' own section (to the next section or the moderator preview's line), and this one, without its probe */
const LND=(()=>{const a=code.indexOf('/* ───────── landing parties and colonies (27 November 2026)'),n=code.indexOf('/* ───────── ',a+20),m=code.indexOf('/* Keep the moderator preview',a),b=n>a&&(m<0||n<m)?n:m;assert.ok(a>0&&b>a);return code.slice(a,b);})();
const SEC=cutAt('/* ───────── colonies joined to the homeland: Dominions and incorporation (18 December 2026)','/* the browser tests\' window into colonies joined');
const J=v=>JSON.parse(JSON.stringify(v));
const DAY=864e5,NOW=Date.UTC(2026,11,18,12),RES=['food','timber','iron','oil','goods'];
const hash=str=>{let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};

/* both sections on a small hex grid (axial: W columns, H rows), the rest of the game stubbed */
function load(over={}){
  const W=40,H=12,N=W*H,nbr=new Int32Array(N*6).fill(-1),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
  for(let r=0;r<H;r++)for(let q=0;q<W;q++)dirs.forEach(([dq,dr],d)=>{const x=q+dq,y=r+dr;if(x>=0&&x<W&&y>=0&&y<H)nbr[(r*W+q)*6+d]=y*W+x;});
  const ax=c=>[c%W,Math.floor(c/W)],hexDist=(a,b)=>{const [q1,r1]=ax(a),[q2,r2]=ax(b),dq=q1-q2,dr=r1-r2;return (Math.abs(dq)+Math.abs(dr)+Math.abs(dq+dr))/2;};
  const ringCells=(c,R)=>{const v=[[c,0]],seen=new Set([c]);let f=[c];for(let d=1;d<=R;d++){const nx=[];for(const a of f)for(let e=0;e<6;e++){const nb=nbr[a*6+e];if(nb<0||seen.has(nb))continue;seen.add(nb);nx.push(nb);v.push([nb,d]);}f=nx;}return v;};
  const landPatches=(T,j)=>{const own=new Set(),id=new Map();for(let c=0;c<N;c++)if(T.owner[c]===j)own.add(c);let k=0;for(const c of own){if(id.has(c))continue;const st=[c];id.set(c,k);while(st.length){const x=st.pop();for(let d=0;d<6;d++){const y=nbr[x*6+d];if(y>=0&&own.has(y)&&!id.has(y)){id.set(y,k);st.push(y);}}}k++;}return id;};
  const saved=[],toasts=[],clicks=[],fx=[],md={spent:0,decrees:0};let T=null;
  const ctx={Math,Object,Number,String,Array,Set,Map,WeakMap,JSON,Promise,isFinite,Date:class extends Date{static now(){return NOW;}},
    MAP:{N,nbr,T:new Uint8Array(N).fill(2),comp:new Int32Array(N).fill(0),comps:[{size:N}],cx:new Float64Array(N),cy:new Float64Array(N)},DAY,RES,HOUR_MS:3600e3,
    CELL_RES:{food:new Float64Array(N).fill(2),timber:new Float64Array(N),iron:new Float64Array(N),oil:new Float64Array(N)},
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),num0:v=>Number(v)||0,hexDist,ringCells,landPatches,cityList:n=>(n&&n.cities)||[],
    esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),
    NORM_HOOKS:[],inReach:()=>false,landCredits:()=>5,claimRoom:()=>7000,claimShortWhy:(c,cr,r)=>`room for ${r}`,frontier:T=>new Map(),FIX_EPOCH:0,cityState:()=>({all:[],byCell:new Map()}),conqCap:()=>'',BATTLE_MODS:[],fmtDur:ms=>Math.round(ms/60000)+' min',
    BUILDINGS:{},MILESTONES:[{p:10,b:['dockyard']}],DC_GLYPH:{},DC_GEO:{},BLD_ICO:{},NOTIF_SOURCES:[],NOTIF_K:{},warNotice:()=>'',mpMapToolbar:()=>'',
    MAP_PANEL_TOP:[],MAP_PANEL:[],MAP_CLICK:[],MAP_TIP:[],MAP_CONTROLS:[],MAP_LEGEND:[],MAP_LAYERS:[],document:{addEventListener:(k,f)=>clicks.push([k,f])},tick:()=>{},
    ISSUES:[{id:'older'}],ISSUE_BY_ID:{},fill:t=>t,syncInbox:n=>n,edictTopicBadge:()=>'',logLine:()=>'older',ST_LOG:{},DSP_LOG:{},ACH:[],achDef(...a){ctx.ACH.push(a);},aT:(x,k)=>(x.n.tly||{})[k]||0,HELP_EXT:[],stDeep:()=>'',window:{},
    /* no research (what it does to a colony: research-tracks.test.mjs) */rsFxN:()=>new Proxy({},{get:()=>0}),
    S:{nation:null},myId:()=>'me',dsHarbours:()=>[],dsDock:()=>false,pol:n=>(n&&n.policies)||{},rsKnows:()=>false,
    issLast:n=>new Map((n.seen||[]).map(id=>[id,1])),deskN:a=>a.length,EDICT_KEEP:10,clone:v=>JSON.parse(JSON.stringify(v)),OBS:false,territory:()=>T,
    OUT_OF_REACH:'',warControls:()=>'',armyBlock:()=>'',enemies:()=>[],fmtTime:t=>'T'+Math.round((t-NOW)/3600e3),dayTail:()=>'',updateMapPanel:()=>{},render:()=>{},toast:t=>toasts.push(t),
    COL_CITIES:6,MAX_CITIES:82,maxCities:()=>3,SOUTH:false,FRONT_N:N,cityLabel:(n,c)=>c.nm,prvOnRec:()=>false,allNations:()=>[],findNation:()=>null,warWith:()=>({}),landName:()=>'The Far Shore',fmt1:v=>(Math.round(v*10)/10).toFixed(1),list:a=>a.join(' and '),
    stockNow:n=>({...n.stock}),roundStock:st=>st,lacking:(c,st)=>RES.filter(r=>c[r]&&(st[r]||0)<c[r]).map(r=>Math.ceil(c[r]-(st[r]||0))+' '+r),costText:c=>RES.filter(r=>c&&c[r]).map(r=>c[r]+' '+r).join(', '),
    commit:n=>{saved.push(n);ctx.S.nation=n;if(T)T.list[0].n=n;},
    /* the rest of the game this section leans on */
    MD_COST:{repeal:3},SEA_LINK:12,seaLinks:()=>new Map(),govApproval:s=>s.ap,hash,tallyOf:(n,k)=>(n&&n.tly&&n.tly[k])||0,
    addBonusCredits:(n,k)=>{const b=n.lcb||0;n.lcb=Math.min(b+k,30);return n.lcb-b;},dsBump:(n,k)=>{n.tly=n.tly||{};n.tly[k]=(n.tly[k]||0)+1;},
    gvDecree:()=>{md.decrees++;},mdOk:n=>(n.mdv??10)>=4,mdSpend:()=>{md.spent+=4;},mdShort:()=>'Not enough mandate: this needs 4.',mdCost:()=>4,
    applyEffects:(n,e)=>{fx.push(J(e));},landWait:()=>0,prvLow:s=>String(s).toLowerCase(),prvT2:()=>'Provinces',REG:{id:'r1'},
    cleBtn:()=>'<cle>',cleOpen(){},PRV_LAND_X:[],
    go(){},centerMain(){},mprSet(){},mapxSheet(){},requestAnimationFrame(){},NEAR_Z:4,
    ...over};
  ctx.globalThis=ctx;vm.createContext(ctx);
  vm.runInContext((LND+'\n'+SEC).replace(/^const /gm,'var ').replace(/^let /gm,'var ')+'\nthis.X={lndGeoMemo,LND_UNION,LNU_HOW,LNU_ED,LNU_ISSUES,lndCleanC,lndGeo,lndActive,lndSlots,lndUpkeepOf,lndCityCols,lnuLinks,lnuCost,lnuWhere,lnuDmWhy,lnuIncWhy,lnuVoteWhy,lnuOdds,lnuYes,lnuDominion,lnuVote,lnuDecree,lnuTick,lndTick,lnuDue,lnuEdictK,lndColFor,lnuEdict,applyEffects,lndHomeAt,lndProvinceHome,lnuPrvNote,lnuForm,lnuBtn,cleBtn,lndColRow,logLine,syncInbox};',ctx);
  const cell=(q,r)=>r*W+q;
  return {ctx,X:ctx.X,N,cell,saved,toasts,clicks,fx,md,setT:t=>{T=t;}};
}
/* a nation with its capital on the left and a colony on the right: cells of the homeland and of the colony, and the
   water (column 11) between them when sea is true */
function world(over={},{sea=false,col={}}={}){
  const L=load(over),{cell,N}=L,owner=new Int16Array(N).fill(-1),cap=cell(2,5),at=cell(20,5);
  for(let q=1;q<=9;q++)for(let r=3;r<=7;r++)owner[cell(q,r)]=0;
  for(let q=18;q<=24;q++)for(let r=3;r<=7;r++)owner[cell(q,r)]=0;
  if(sea)for(let r=0;r<12;r++){L.ctx.MAP.T[cell(11,r)]=0;for(let q=12;q<40;q++)L.ctx.MAP.comp[cell(q,r)]=1;}
  const n={name:'Valoria',founded:NOW-60*DAY,s:{ap:60},stock:{food:900,timber:900,iron:900,oil:900,goods:900},log:[],inbox:[],cities:[{id:'cap',c:cap,nm:'Valor',t:NOW-60*DAY}],
    cln:[{id:'l1',c:at,t:NOW-10*DAY,ty:'s',h:cap,d:20,nm:'Mistral Landing',...col}]};
  const T={list:[{id:'me',me:true,n,cap}],owner,byId:{me:0},count:[80]};
  L.setT(T);L.ctx.S.nation=n;
  /* the gap between the two lands taken: the colony touches the homeland (the land changed, so the colonies' map is
     worked out afresh, as a new territory would be) */
  const bridgeLand=()=>{for(let q=10;q<=17;q++)owner[cell(q,5)]=0;L.X.lndGeoMemo.delete(T);};
  return {...L,T,n,cap,at,owner,bridgeLand};
}
const K0=(W,T=W.T)=>W.X.lndGeo(T,0).cols[0];

test('the rules: a Dominion for five days of upkeep at half the upkeep; four days before it may join; a day\'s vote; 4 mandate',()=>{
  const {X,ctx}=load(),R=X.LND_UNION;
  assert.equal(R.dm,5);assert.equal(R.dmUp,0.5);assert.equal(R.wait,4*DAY,'four days, as the owner asked (14 first suggested)');assert.equal(R.inc,3);
  assert.equal(R.vote,DAY);assert.equal(R.again,4*DAY);assert.equal(R.md,4);assert.deepEqual(J(R.decFx),{civil:-1});assert.equal(R.gift,5);assert.equal(R.giftMax,6);
  assert.equal(ctx.MD_COST.union,4);assert.ok(!Object.keys(ctx.MD_COST).includes('union'),'kept off the Government page’s list of decrees');
});

test('the record keeps the new fields, bounded; a referendum goes once the colony is incorporated',()=>{
  const {X}=load(),base={id:'l1',c:10,t:NOW-9*DAY,ty:'t',h:3,d:20,nm:'Port'};
  const C=X.lndCleanC({...base,dm:NOW-6*DAY,rf:NOW-3600e3,rp:71.6,rfx:NOW-5*DAY,ap:1,un:'x',uh:'sea'});
  assert.deepEqual(J(C),{...base,dm:NOW-6*DAY,rf:NOW-3600e3,rp:72,rfx:NOW-5*DAY,ap:1});
  const D=X.lndCleanC({...base,dm:NOW-6*DAY,inc:NOW-DAY,ih:'ref',rf:NOW-2*DAY,rp:50,un:NOW-DAY,uh:'inc'});
  assert.deepEqual(J(D),{...base,dm:NOW-6*DAY,inc:NOW-DAY,ih:'ref',un:NOW-DAY,uh:'inc'});
  assert.deepEqual(J(X.lndCleanC({...base,dm:NOW-99*DAY,inc:'soon',ih:'magic',ap:2})),base,'before its landing, not a time, not a way: dropped');
});

test('an incorporated colony across the sea is part of the homeland: no upkeep, its hexes the homeland\'s, its slot free, its city kept',()=>{
  const W=world({},{sea:true}),{X,T,n}=W;n.cities.push({id:'c2',c:W.at+1,nm:'Port Mistral',t:NOW-8*DAY});
  let G=X.lndGeo(T,0),K=G.cols[0];
  assert.equal(K.joined,false);assert.equal(K.cells.length,35);assert.equal(X.lndActive(G).length,1);assert.equal(X.lndSlots(G),2,'a city of its own: a second');
  assert.equal(G.byCell.get(W.at),0);assert.equal(X.lndHomeAt(T,0,W.at),'');assert.equal(X.lndHomeAt(T,0,W.cap),'land');
  n.cln[0]={...n.cln[0],dm:NOW-5*DAY,inc:NOW-DAY};G=X.lndGeo(T,0);K=G.cols[0];
  assert.equal(K.joined,true);assert.equal(K.how,'inc');assert.equal(K.cells.length,0);assert.equal(K.lost,false);assert.equal(K.city.id,'c2');
  assert.equal(X.lndActive(G).length,0,'no upkeep: not an active colony');assert.equal(G.byCell.has(W.at),false,'an attack from it is from home');
  assert.equal(X.lndSlots(G),2,'it still counts for the slots, so a new landing party may sail');assert.equal(X.lndCityCols(T,0),1,'and still opens its city');
  assert.equal(X.lndHomeAt(T,0,W.at),'inc');
  /* its land taken: lost, as any colony */
  const T2={...T,owner:T.owner.slice()};for(let q=18;q<=24;q++)for(let r=3;r<=7;r++)T2.owner[W.cell(q,r)]=-1;
  K=X.lndGeo(T2,0).cols[0];assert.equal(K.lost,true);assert.equal(K.joined,false);
});

test('a finished bridge or sea tunnel of the nation\'s own joins a colony to the homeland; one unfinished, cut or elsewhere does not',()=>{
  const W=world({},{sea:true}),{X,T,n,cell}=W;
  const tunnel={id:'tn1',k:'tunnel',a:cell(9,5),b:cell(18,5),path:[cell(9,5),cell(10,5),cell(11,5),cell(12,5),cell(13,5),cell(14,5),cell(15,5),cell(16,5),cell(17,5),cell(18,5)],t:NOW-2*DAY,d:NOW+DAY,reg:'r1'};
  n.infra=[tunnel];assert.equal(K0(W).joined,false,'still being built');
  n.infra=[{...tunnel,d:NOW-DAY}];let K=K0(W);assert.equal(K.joined,true);assert.equal(K.how,'link');assert.equal(X.lndHomeAt(T,0,W.at),'link');
  n.infra=[{...tunnel,d:NOW-DAY,reg:'r2'}];assert.equal(K0(W).joined,false,'another region’s');
  n.infra=[{...tunnel,d:NOW-DAY,k:'road'}];assert.equal(K0(W).joined,false,'a road runs over land the nation holds, so it joins nothing new');
  const T2={...T,owner:T.owner.slice()};T2.owner[cell(18,5)]=-1;n.infra=[{...tunnel,d:NOW-DAY}];assert.equal(X.lndGeo(T2,0).cols[0].joined,false,'an end lost');
  /* a bridge over another nation's land is cut */
  const T3={...T,owner:T.owner.slice()};const br={id:'b1',k:'bridge',a:cell(9,5),b:cell(18,5),path:[cell(9,5),cell(10,5),cell(18,5)],t:NOW-2*DAY,d:NOW-DAY,reg:'r1'};
  n.infra=[br];assert.equal(X.lndGeo(T3,0).cols[0].joined,false,'its span over land no one holds');
  T3.owner[cell(10,5)]=0;X.lndGeoMemo.delete(T3);assert.equal(X.lndGeo(T3,0).cols[0].joined,true,'over the nation’s own land');
  T3.owner[cell(10,5)]=1;X.lndGeoMemo.delete(T3);assert.equal(X.lndGeo(T3,0).cols[0].joined,false,'over another nation’s');
  assert.deepEqual(J(X.lnuLinks(T,0,{infra:[{...tunnel,d:NOW-DAY}]},NOW)),[[cell(9,5),cell(18,5),'tn1']]);
  /* a chain: a second colony linked to an incorporated one is joined too */
  n.infra=[{...tunnel,id:'tn2',a:cell(24,5),b:cell(28,5),path:[cell(24,5),cell(25,5),cell(26,5),cell(27,5),cell(28,5)],d:NOW-DAY}];
  for(let q=28;q<=30;q++)T.owner[cell(q,5)]=0;for(let q=25;q<=27;q++)W.ctx.MAP.T[cell(q,5)]=0;
  n.cln.push({id:'l2',c:cell(29,5),t:NOW-3*DAY,ty:'t',h:W.cap,d:30,nm:'Far Point'});
  let G=X.lndGeo(T,0);assert.equal(G.cols[1].joined,false,'linked to a colony only');
  n.cln[0]={...n.cln[0],dm:NOW-6*DAY,inc:NOW-DAY};G=X.lndGeo(T,0);
  assert.equal(G.cols[0].how,'inc');assert.equal(G.cols[1].joined,true);assert.equal(G.cols[1].how,'link');
});

test('joined by land: how is "land", and a city founded there since the landing keeps its slot',()=>{
  const W=world(),{X,T,n,cell}=W;
  W.bridgeLand();
  let G=X.lndGeo(T,0);assert.equal(G.cols[0].joined,true);assert.equal(G.cols[0].how,'land');assert.equal(G.cols[0].city,null);assert.equal(X.lndSlots(G),1);
  n.cities.push({id:'old',c:cell(21,4),nm:'Older',t:NOW-20*DAY});G=X.lndGeo(T,0);assert.equal(G.cols[0].city,null,'a city older than the colony is the homeland’s own');
  n.cities.push({id:'c2',c:cell(22,5),nm:'Newer',t:NOW-5*DAY});G=X.lndGeo(T,0);assert.equal(G.cols[0].city.id,'c2');assert.equal(X.lndSlots(G),2);
});

test('a Dominion costs half as much to keep; the steps cost days of the colony\'s full upkeep, at least ten of each',()=>{
  const W=world(),{X}=W,K=K0(W),full=X.lndUpkeepOf(K);
  const half=X.lndUpkeepOf({...K,col:{...K.col,dm:NOW}});for(const r in full)assert.ok(Math.abs(half[r]-full[r]/2)<1e-9,r);
  const c=X.lnuCost({...K,col:{...K.col,dm:NOW}},5);for(const r in full)assert.equal(c[r],Math.max(10,Math.ceil(full[r]*5)),'the full upkeep, a Dominion or not: '+r);
  assert.deepEqual(Object.keys(X.lnuCost({...K,col:{...K.col,ty:'g'}},3)).sort(),['food','goods','iron','oil'],'a Garrison’s iron and oil too');
});

test('where a colony lies: on the capital\'s land, across a strait of up to twelve hexes of water, or too far',()=>{
  const W=world({},{sea:true}),{X,T,cell}=W;assert.equal(X.lnuWhere(T,0,K0(W)),'');
  W.ctx.seaLinks=()=>new Map([[cell(18,5),new Set([cell(9,5)])]]);assert.equal(X.lnuWhere(T,0,K0(W)),'sea');
  const L=world();assert.equal(L.X.lnuWhere(L.T,0,K0(L)),'land','the same landmass, however far apart the two lands are');
});

test('when each step may be taken, and why not',()=>{
  const W=world(),{X,T,n}=W;let K=K0(W);
  assert.match(X.lnuDmWhy(K),/needs a city of its own first/);
  n.cities.push({id:'c2',c:W.at,nm:'Port',t:NOW-8*DAY});K=K0(W);assert.equal(X.lnuDmWhy(K),'');
  assert.match(X.lnuIncWhy(T,0,K,NOW),/must be a Dominion first/);
  n.cln[0].dm=NOW-DAY;K=K0(W);assert.match(X.lnuDmWhy(K),/is a Dominion already/);
  assert.match(X.lnuIncWhy(T,0,K,NOW),/After 4 days as a Dominion it may join the homeland: from T72\./);
  n.cln[0].dm=NOW-4*DAY;K=K0(W);assert.equal(X.lnuIncWhy(T,0,K,NOW),'');assert.equal(X.lnuVoteWhy(T,0,K,NOW),'');
  n.cln[0].rfx=NOW-DAY;K=K0(W);assert.match(X.lnuVoteWhy(T,0,K,NOW),/voted No at T-24\. Another referendum may be held from T72; a decree needs no vote\./);assert.equal(X.lnuIncWhy(T,0,K,NOW),'','a decree may');
  n.cln[0].rf=NOW-3600e3;K=K0(W);assert.match(X.lnuIncWhy(T,0,K,NOW),/are voting on it now\. The result comes at T23\./);
  const S=world({},{sea:true});S.n.cities.push({id:'c2',c:S.at,nm:'Port',t:NOW-8*DAY});S.n.cln[0].dm=NOW-5*DAY;
  assert.match(S.X.lnuIncWhy(S.T,0,K0(S),NOW),/lies too far across the sea\. Only a Dominion on the same land as your capital, or within 12 hexes of water of your homeland, can join it/);
  assert.match(X.lnuIncWhy(T,0,{...K,joined:true},NOW),/no longer a colony/);
});

test('the referendum\'s odds: from approval, ten more on the capital\'s land, 20 to 90; its answer fixed when it begins',()=>{
  const W=world(),{X,T,n}=W,K=K0(W);
  assert.equal(X.lnuOdds({s:{ap:60}},T,0,K),70,'30 + 60/2 + 10');assert.equal(X.lnuOdds({s:{ap:97}},T,0,K),89);assert.equal(X.lnuOdds({s:{ap:3}},T,0,K),42);
  const S=world({},{sea:true});assert.equal(S.X.lnuOdds({s:{ap:3}},S.T,0,K0(S)),32);assert.equal(S.X.lnuOdds({s:{ap:0}},S.T,0,K0(S)),30);
  assert.equal(X.lnuOdds({s:{ap:-200}},T,0,K),20,'never below 20');assert.equal(X.lnuOdds({s:{ap:500}},T,0,K),90,'nor above 90');
  const C={id:'l1',rf:NOW,rp:50},r=hash('lnu:l1:'+NOW)%100;
  assert.equal(X.lnuYes(C),r<50);assert.equal(X.lnuYes(C),X.lnuYes({...C}),'the same every time');assert.equal(X.lnuYes({...C,rp:100}),true);assert.equal(X.lnuYes({...C,rp:0}),false);
  assert.equal(X.lnuYes({id:'l1',rp:100}),false,'no vote, no Yes');n;
});

test('making a Dominion: paid from the stores, recorded, said; refused without a city or the stores',()=>{
  const W=world(),{X,n,saved,toasts}=W;
  assert.equal(X.lnuDominion('l1'),false);assert.match(toasts.at(-1),/needs a city of its own first/);
  n.cities.push({id:'c2',c:W.at,nm:'Port',t:NOW-8*DAY});
  const cost=X.lnuCost(K0(W),5);n.stock={...n.stock,food:cost.food-1};
  assert.equal(X.lnuDominion('l1'),false);assert.match(toasts.at(-1),/^Making Mistral Landing a Dominion costs .*You need 1 food more\.$/);
  n.stock.food=900;assert.equal(X.lnuDominion('l1'),true);
  const m=saved.at(-1);assert.equal(m.cln[0].dm,NOW);assert.equal(m.stock.food,900-cost.food);assert.equal(m.stock.goods,900-cost.goods);
  assert.deepEqual(J(m.log[0]),{t:NOW,k:'lnddm',a:'Mistral Landing',fx:'The Far Shore',c:W.at});assert.equal(m.tly['lnd:dm'],1);
  assert.match(toasts.at(-1),/^Mistral Landing is a Dominion now: it governs itself, keeps its Settlement’s bonus and costs half as much to keep\. After 4 days it may join your homeland\.$/);
});

test('a referendum: paid, its odds fixed; a decree: mandate, civil rights, and part of the homeland at once with its land credits',()=>{
  const W=world(),{X,n,saved,toasts,fx,md}=W;n.cities.push({id:'c2',c:W.at,nm:'Port',t:NOW-8*DAY});n.cln[0].dm=NOW-DAY;
  assert.equal(X.lnuVote('l1'),false);assert.match(toasts.at(-1),/After 4 days as a Dominion/);
  n.cln[0].dm=NOW-4*DAY;n.cln[0].rfx=NOW-5*DAY;assert.equal(X.lnuVote('l1'),true);
  let m=saved.at(-1);assert.equal(m.cln[0].rf,NOW);assert.equal(m.cln[0].rp,70);assert.equal(m.cln[0].rfx,undefined);
  assert.deepEqual(J(m.log[0]),{t:NOW,k:'lndrf',a:'Mistral Landing',b:'70',fx:'The Far Shore',c:W.at});
  assert.match(toasts.at(-1),/^The colonists of Mistral Landing are voting on joining the homeland, about 70% likely Yes\. The result comes at T24\.$/);
  assert.equal(X.lnuDecree('l1'),false,'not while they vote');
  const v=saved.at(-1);delete v.cln[0].rf;delete v.cln[0].rp;v.mdv=3;assert.equal(X.lnuDecree('l1'),false);assert.match(toasts.at(-1),/Not enough mandate/);
  v.mdv=10;const k=saved.length;assert.equal(X.lnuDecree('l1'),true);assert.equal(saved.length,k+1);
  m=saved.at(-1);assert.equal(m.cln[0].inc,NOW);assert.equal(m.cln[0].ih,'dec');assert.equal(m.cln[0].un,NOW);assert.equal(m.cln[0].uh,'inc');
  assert.equal(md.decrees,1);assert.equal(md.spent,4);assert.deepEqual(fx.at(-1),{civil:-1});assert.equal(m.lcb,5);assert.equal(m.tly['lnd:un'],1);
  assert.deepEqual(J(m.log[0]),{t:NOW,k:'lndun',a:'Mistral Landing',b:'dec',fx:'The Far Shore',c:W.at});
  assert.equal(toasts.at(-1),'Mistral Landing is part of the homeland now, by decree. 5 land credits come with it.');
  const K=X.lndGeo(W.T,0).cols[0];assert.equal(K.joined,true);assert.equal(K.how,'inc','part of the homeland, on the same continent');
});

test('each tick: the vote\'s answer, colonies marked apart in one save, and the union once, with land credits for the first six',()=>{
  /* Yes */
  let W=world(),C=W.n.cln[0];W.n.cities.push({id:'c2',c:W.at,nm:'Port',t:NOW-8*DAY});
  Object.assign(C,{dm:NOW-6*DAY,ap:1,rf:NOW-DAY-1,rp:100});assert.equal(W.X.lnuTick(NOW),true);
  let m=W.saved.at(-1);assert.equal(m.cln[0].inc,NOW);assert.equal(m.cln[0].ih,'ref');assert.equal(m.cln[0].rf,undefined);assert.equal(m.log[0].b,'ref');
  assert.match(W.toasts.at(-1),/^The colonists of Mistral Landing voted Yes: Mistral Landing is part of the homeland now\. 5 land credits come with it\.$/);
  /* No */
  W=world();C=W.n.cln[0];W.n.cities.push({id:'c2',c:W.at,nm:'Port',t:NOW-8*DAY});Object.assign(C,{dm:NOW-6*DAY,ap:1,rf:NOW-DAY-1,rp:0});
  assert.equal(W.X.lnuTick(NOW),true);m=W.saved.at(-1);assert.equal(m.cln[0].inc,undefined);assert.equal(m.cln[0].rfx,NOW);assert.equal(m.cln[0].rf,undefined);
  assert.deepEqual(J(m.log[0]),{t:NOW,k:'lndrn',a:'Mistral Landing',fx:'The Far Shore',c:W.at});assert.match(W.toasts.at(-1),/voted No: it stays a Dominion\. Another referendum may be held in 4 days/);
  /* not over yet: nothing */
  W=world();Object.assign(W.n.cln[0],{dm:NOW-6*DAY,ap:1,rf:NOW-3600e3,rp:100});assert.equal(W.X.lnuTick(NOW),false);
  /* a colony apart, not marked yet: marked, in one save, quietly */
  W=world();W.n.cln.push({id:'l2',c:W.cell(30,9),t:NOW-DAY,ty:'t',h:W.cap,d:30,nm:'Two'});W.T.owner[W.cell(30,9)]=0;
  assert.equal(W.X.lnuTick(NOW),true);m=W.saved.at(-1);assert.deepEqual(m.cln.map(c=>c.ap),[1,1]);assert.equal(W.toasts.length,0);assert.equal(W.X.lnuTick(NOW),false,'once');
  /* it grows into the homeland: the union, once */
  W.bridgeLand();assert.equal(W.X.lnuTick(NOW),true);m=W.saved.at(-1);
  assert.equal(m.cln[0].un,NOW);assert.equal(m.cln[0].uh,'land');assert.deepEqual(J(m.log[0]),{t:NOW,k:'lndun',a:'Mistral Landing',b:'land',fx:'The Far Shore',c:W.at});assert.equal(m.lcb,5);
  assert.equal(W.toasts.at(-1),'Mistral Landing is part of the homeland now, joined by land. 5 land credits come with it.');assert.equal(W.X.lnuTick(NOW),false,'celebrated once');
  /* joined before it was ever seen apart (before this build, or landed beside the homeland): no celebration */
  W=world();W.bridgeLand();assert.equal(W.X.lnuTick(NOW),false);
  /* the seventh union brings no credits */
  W=world();W.n.tly={'lnd:un':6};W.n.cln[0].ap=1;W.bridgeLand();assert.equal(W.X.lnuTick(NOW),true);
  assert.equal(W.saved.at(-1).lcb,undefined);assert.equal(W.toasts.at(-1),'Mistral Landing is part of the homeland now, joined by land.');
  /* the tick after the colonies' own */
  W=world();W.n.cln[0].ap=1;W.bridgeLand();return W.X.lndTick(NOW).then(r=>{assert.equal(r,true);assert.equal(W.saved.at(-1).cln[0].un,NOW);});
});

test('the edict: last in the list, once, when the first Dominion may join; its answers start a vote or join it at once',()=>{
  const W=world(),{X,ctx,n}=W;
  assert.equal(ctx.ISSUES.at(-1).id,'lnd-union');assert.equal(ctx.ISSUE_BY_ID['lnd-union'].no,ctx.ISSUES.length);assert.equal(X.LNU_ISSUES[0].fo,1);
  assert.deepEqual(J(X.LNU_ISSUES[0].o.map(o=>o.e.lndInc)),['ref','dec','stay']);assert.equal(X.LNU_ISSUES[0].t,'The Question of {COLONY}');
  assert.deepEqual(J(X.lnuDue(n,NOW)),[],'no Dominion');
  n.cities.push({id:'c2',c:W.at,nm:'Port',t:NOW-8*DAY});n.cln[0].dm=NOW-3*DAY;assert.deepEqual(J(X.lnuDue(n,NOW)),[],'not yet four days');
  n.cln[0].dm=NOW-5*DAY;assert.deepEqual(J(X.lnuDue(n,NOW)),[{id:'lnd-union',at:NOW-DAY}]);
  assert.equal(X.lndColFor(n,'union').id,'l1');
  assert.equal(X.syncInbox(n,NOW).inbox.at(-1).id,'lnd-union','on the desk');
  assert.ok(code.indexOf('due=due.concat(lnuDue(m,now||Date.now()))')>0&&code.indexOf('due=due.concat(lnuDue(m,now||Date.now()))')<code.indexOf('const SI_KEEP=new WeakMap()'),'asked by the colonies’ own wrapper, inside the desk’s memo (nation-speed.test.mjs)');
  assert.deepEqual(J(X.lnuDue({...n,inbox:[{id:'lnd-union'}]},NOW)),[]);assert.deepEqual(J(X.lnuDue({...n,seen:['lnd-union']},NOW)),[],'once');
  /* the answers, on the record being answered */
  let a=ctx.clone(n);X.applyEffects(a,{civil:2,happy:1,lndInc:'ref'});assert.equal(a.cln[0].rf,NOW);assert.equal(a.cln[0].rp,70);assert.equal(a.log[0].k,'lndrf');assert.deepEqual(W.fx.at(-1),{civil:2,happy:1},'the figures move as usual');
  a=ctx.clone(n);X.applyEffects(a,{pol:1,civil:-1,lndInc:'dec'});assert.equal(a.cln[0].inc,NOW);assert.equal(a.cln[0].ih,'ed');assert.equal(a.log[0].k,'lndun');assert.equal(a.log[0].b,'ed');
  a=ctx.clone(n);X.applyEffects(a,{econ:1,lndInc:'stay'});assert.equal(a.cln[0].rf,undefined);assert.equal(a.cln[0].inc,undefined);
});

test('a division seated in an incorporated colony is overseas no more, and says so in its own words',()=>{
  const W=world({prvOnRec:n=>!!(n&&n.prov&&n.prov.l&&n.prov.l.length),prvNatWith:(T,i,P)=>{const prov=P.l.map(q=>({id:q.id,q,nm:q.nm,dorm:false,seat:q.s}));return {prov,byId:new Map(prov.map(p=>[p.id,p]))};},
    prvNameIdea:(n,c,P,from)=>from+'shire',cityLabel:(n,c)=>c.nm,seaIsles:(T,i)=>{const id=W.ctx.landPatches(T,i),c=T.list[i].cap;return {id,main:id.get(c)};}},{sea:true}),{X,n,saved,toasts}=W;
  n.seed='s1';n.prov={on:1,l:[{id:1,nm:'Greater Valoria',s:W.cap},{id:2,nm:'Overseas Territory of Valoria',s:W.at}],q:2,x:{}};
  assert.equal(X.lndProvinceHome(W.T,0),false,'overseas still');
  n.cln[0]={...n.cln[0],dm:NOW-6*DAY,inc:NOW-DAY};
  assert.equal(X.lndProvinceHome(W.T,0),true);const m=saved.at(-1);
  assert.deepEqual(m.prov.l.map(q=>q.nm),['Greater Valoria','Mistral Landingshire']);
  assert.deepEqual(J(m.log[0]),{t:NOW,k:'lndj',a:'Mistral Landingshire',b:'Overseas Territory of Valoria',fx:'The Far Shore',c:W.at,d:'inc'});
  assert.equal(toasts.at(-1),'Overseas Territory of Valoria is part of your homeland now, so it is overseas no more: it is called Mistral Landingshire now.');
  assert.equal(X.logLine({k:'lndj',a:'Mistral Landingshire',b:'Overseas Territory of Valoria',d:'inc'}),'Overseas Territory of Valoria is part of the homeland, and is called Mistral Landingshire now.');
  assert.equal(X.logLine({k:'lndj',a:'East',b:'Overseas Territory of Valoria'}),'Overseas Territory of Valoria is joined to the homeland by land, and is called East now.','by land, as before');
});

test('merging divisions: the panel says it does not join a colony, and opens the step it is ready for',()=>{
  const W=world(),{X,T,n,cell}=W,p={id:2,nm:'East March',cells:[W.at,cell(21,5)]};
  /* the Land tab of the divisions page draws what stands in PRV_LAND_X, right after the merger */
  assert.deepEqual(W.ctx.PRV_LAND_X.map(f=>f===X.lnuPrvNote),[true]);const h=X.lnuPrvNote(n,p,T);
  assert.match(h,/^<div class="lnu-prv" id="lnu-prv"><h3 class="prv-h3">Colonies here<\/h3>/);
  assert.match(h,/Merging provinces does not make a colony part of your homeland: provinces only divide your land up\./);
  assert.match(h,/<b>Mistral Landing<\/b>, a colony\. <button type="button" class="linkish lnu-b" data-act="lnu-open" data-id="l1">Make it a Dominion…<\/button>/);
  assert.equal(X.lnuPrvNote(n,{id:1,nm:'Home',cells:[W.cap]},T),'','no colony in it: nothing said');
  n.cln[0].dm=NOW-DAY;n.cln[0].rf=NOW;assert.match(X.lnuPrvNote(n,p,T),/a Dominion, voting on joining the homeland\. <button[^>]*>The referendum…</);
  W.bridgeLand();assert.equal(X.lnuPrvNote(n,p,T),'','joined: nothing to say');
});

test('the buttons beside "Change its type", and the form at each step',()=>{
  const W=world(),{X,T,n,ctx}=W;let G=X.lndGeo(T,0);
  assert.equal(X.cleBtn(G.cols[0]),'<button type="button" class="linkish lnu-b" data-act="lnu-open" data-id="l1">Make it a Dominion…</button> <cle>');
  assert.match(X.lndColRow(G.cols[0],NOW),/Settlement · 35 hexes, no city yet/);
  ctx.S.lnuId='l1';let f=X.lnuForm(G,NOW);
  assert.match(f,/<ol class="lnu-steps"><li class="on" aria-current="step">Colony<\/li><li class="">Dominion<\/li><li class="">Part of the homeland<\/li><\/ol>/);
  assert.match(f,/needs a city of its own first/);
  n.cities.push({id:'c2',c:W.at,nm:'Port',t:NOW-8*DAY});G=X.lndGeo(T,0);f=X.lnuForm(G,NOW);
  assert.match(f,/Costs \d+ food, \d+ goods, once: 5 days of its upkeep\./);assert.match(f,/half of/);assert.match(f,/After 4 days as a Dominion it may join your homeland\./);assert.match(f,/data-act="lnu-dm" data-id="l1">Make Mistral Landing a Dominion</);
  n.cln[0].dm=NOW-5*DAY;G=X.lndGeo(T,0);
  assert.match(X.lndColRow(G.cols[0],NOW),/Settlement · <b class="lnd-dm">Dominion<\/b> · 35 hexes, with /);assert.match(X.cleBtn(G.cols[0]),/>Incorporate it…</);
  f=X.lnuForm(G,NOW);assert.match(f,/<li class="done">Colony<\/li><li class="on" aria-current="step">Dominion<\/li>/);
  assert.match(f,/about 70% likely Yes, from your government’s approval and the land it shares with your capital/);assert.match(f,/data-act="lnu-vote"/);
  assert.match(f,/<b>Pass it by decree\.<\/b> At once, for 4 mandate; civil rights −1\./);assert.match(f,/data-act="lnu-dec" data-id="l1">Incorporate Mistral Landing by decree</);
  assert.match(f,/5 land credits come with it\./);
  n.mdv=0;f=X.lnuForm(X.lndGeo(T,0),NOW);assert.match(f,/Not enough mandate/);assert.ok(!f.includes('data-act="lnu-dec"'));
  n.cln[0].inc=NOW;G=X.lndGeo(T,0);f=X.lnuForm(G,NOW);assert.match(f,/<li class="on" aria-current="step">Part of the homeland<\/li>/);assert.match(f,/is part of the homeland, since T0\./);
  assert.match(X.lndColRow(G.cols[0],NOW),/Settlement · part of the homeland/);assert.equal(X.cleBtn(G.cols[0]),'<cle>','no steps left');
});

test('the history, the bell, the Dispatch, the achievement and How to play',()=>{
  const {X,ctx}=load();
  assert.equal(X.logLine({k:'lnddm',a:'Port'}),'Port became a Dominion: it governs itself, and costs half as much to keep.');
  assert.equal(X.logLine({k:'lndrf',a:'Port'}),'The colonists of Port began voting on joining the homeland.');
  assert.equal(X.logLine({k:'lndrn',a:'Port'}),'The colonists of Port voted to stay a Dominion.');
  assert.equal(X.logLine({k:'lndun',a:'Port',b:'ref'}),'The colonists of Port voted to join the homeland: it is part of it now.');
  assert.equal(X.logLine({k:'lndun',a:'Port',b:'dec'}),'Port was made part of the homeland by decree.');assert.equal(X.logLine({k:'lndun',a:'Port',b:'ed'}),'Port was made part of the homeland by decree.');
  assert.equal(X.logLine({k:'lndun',a:'Port',b:'link'}),'Port is joined to the homeland by a bridge or sea tunnel, and is part of it now.');
  assert.equal(X.logLine({k:'lndun',a:'Port',b:'land'}),'Port grew into the homeland, and is part of it now.');
  assert.equal(X.logLine({k:'other'}),'older');
  for(const k of ['lnddm','lndrf','lndrn','lndun'])assert.equal(ctx.NOTIF_K[k],'Colonies',k);
  assert.deepEqual(J(ctx.ST_LOG.lndun),['land','Made {a} part of the homeland']);
  for(const k of ['lndun','lnddm','lndrn']){const D=ctx.DSP_LOG[k];assert.equal(D.kick,'Colonies');assert.ok(D.h.length&&D.h.every(h=>h.includes('{A1}')),k);}
  const a=ctx.ACH.find(x=>x[1]==='lnd-union');assert.ok(a,'One Nation');assert.equal(a[3],'One Nation');assert.equal(a[6]({n:{tly:{'lnd:un':1}}}),1);
  const H=ctx.HELP_EXT.find(h=>h.k==='landing').body({});
  assert.match(H,/<b>Dominions and the homeland\.<\/b> A colony becomes part of your homeland when its land touches the homeland’s, when a finished bridge or sea tunnel of yours links the two, or when you incorporate it; merging provinces does not do it\./);
  assert.match(H,/After 4 days as a Dominion, one on your capital’s land or within 12 hexes of water of your homeland may join it, for 3 days of its upkeep/);
});

/* 29 December 2026 (VIT-676Y9): a Garrison whose land has joined an older colony's */
test('a Garrison joined to a Dominion: the Dominion pays half its iron and oil, and none once it is the homeland\'s',()=>{
  const {X,n,T,cell}=world({},{col:{dm:NOW-6*DAY}}),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' and '+b);
  n.cln.push({id:'g2',c:cell(24,5),t:NOW-3*DAY,ty:'g',h:cell(2,5),d:30,nm:'Fort Corrow'});
  let G=X.lndGeo(T,0);assert.equal(G.cols[1].lost,true);assert.equal(G.cols[1].paid,true);
  near(X.lndUpkeepOf(G.cols[0]).iron,(1+0.05*35)*2*0.5);
  assert.ok(X.lnuCost(G.cols[0],5).iron>0,'the steps are priced by the same upkeep');
  assert.match(X.lndColRow(G.cols[1],NOW),/its land has joined Mistral Landing; your army attacks from all of it, and Mistral Landing pays for its troops/);
  n.cln[0]={...n.cln[0],inc:NOW-DAY};G=X.lndGeo(T,0);
  assert.equal(G.cols[0].joined,true);assert.equal(X.lndActive(G).length,0,'no upkeep');assert.equal(G.cols[1].paid,false);
  const row=X.lndColRow(G.cols[1],NOW);assert.ok(!/pays for its troops|Change its type/.test(row),row);
});
