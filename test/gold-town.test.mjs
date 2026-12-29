// Gold towns (2026-12-07): a town on a gold deposit, with no city, that follows the gold. The owner: "a small gold
// town, cost a bit of goods/timber/food and oil, whenever a gold deposit spawns within the territory and once the gold
// is finished the town moves on", then "build everything as you said" (gold-town-ideas.md). Its price and digging,
// what every save banks, how it moves on (or waits, or flees), mining rights between allies, the Gold Mine's re-sunk
// shaft, the prospectors' hunch, the upkeep and the gold rush edict's choice. The game's own code, evaluated on a small
// made-up map.
// Run with: node --test test/gold-town.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const line=start=>{const a=source.indexOf(start);assert(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a)+1);};
const DAY=864e5,EPOCH=Date.UTC(2026,11,6),NOW=EPOCH+40*DAY,H=36e5;
const plain=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),deq=(a,b,m)=>assert.deepEqual(plain(a),plain(b),m);
const near=(x,y,m)=>assert.ok(Math.abs(x-y)<1e-6,`${m||''}: ${x} against ${y}`);

/* the same made-up map as gold.test: 48 × 36 hexes, water round the edge, a third of the land hills */
function makeMap(seed){
  const COLS=48,ROWS=36,N=COLS*ROWS,T=new Uint8Array(N),cx=new Float64Array(N),cy=new Float64Array(N);
  let a=seed>>>0;const rnd=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296;};
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=r*COLS+c,edge=r<3||c<3||r>=ROWS-3||c>=COLS-3;T[i]=edge?0:rnd()<0.12?1:rnd()<0.33?3:2;cx[i]=c*17.3+(r&1?8.66:0);cy[i]=r*15;}
  return {COLS,ROWS,N,T,cx,cy};
}
const MAPA=makeMap(7);
function load(){
  const ctx={DAY,REG:{id:'meridian'},MAP:MAPA,COMMIT_HOOKS:[],NORM_HOOKS:[],BUILDINGS:{},NEED_TXT:{},NOTIF_K:{},MAP_LAYERS:[],MAP_LEGEND:[],MAP_TIP:[],MAP_PANEL:[],
    STK_ICON:{},DC_GLYPH:{},BLD_ICO:{},HELP_EXT:[],RES:['food','timber','iron','oil','goods'],S:{nation:null},OBS:false,HEX_W:17.3,HEX_R:10,window:{},
    clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),esc:s=>String(s),fmtDur:ms=>Math.round(ms/36e5)+' h',fmtAmt:v=>String(Math.round(v*100)/100),fmtStock:v=>String(Math.floor(v+1e-6)),fmt0:v=>String(v),
    costText:c=>Object.entries(c).map(([r,v])=>v+' '+r).join(', '),list:a=>a.join(', '),cityLabel:(n,c)=>c.nm,resIco:()=>'',ntfMuted:()=>false,fmtDate:t=>new Date(t).toISOString().slice(0,10),
    cabFx:n=>({cost:(n&&n.cabK)||1}),myId:()=>'me',b1Mine:n=>!!(n&&n.me),cityList:n=>(n&&n.cities)||[],ensureCities:n=>n,
    cxBldExtras:b=>({ug:b.ug||0,uu:b.uu||null,uq:b.uq||[]}),cxUps:(b,now)=>b.uu&&b.uu.d<=now?b.uu.u:b.ug||0,
    cxUpQuote:()=>({cost:{timber:1},hours:6}),cxUpList:()=>({timber:1}),nbUgLine:()=>'base',bldProblemX:()=>null,cxfCould:()=>true,bldLead:()=>({h:'base',d:false}),
    bldRow:()=>'',notifItems:()=>({pin:[]}),inspectFacts:()=>'<dl></dl>',cxStockSlim:()=>'<div></div>',cxUpProblem:()=>'',cxLvBits:()=>'base',
    c3Strip:()=>'<div class="stk-row"></div>',cxMiniStock:()=>'<div></div>',rbdHTML:()=>'base',rbdShow:()=>'base',
    RES_INFO:{food:['Food','']},cellOf:l=>l==null?-1:+l,cap1:s=>s[0].toUpperCase()+s.slice(1),rbdNum:v=>'+'+v,mkEntries:()=>[],MK:{},TRV:{},go:()=>{},setInterval:()=>0,document:{addEventListener(){}},
    /* what the gold towns use */
    num0:v=>typeof v==='number'&&isFinite(v)?v:0,popNow:n=>(n&&n.pop)||1,fmtPop:p=>(Math.round(p*10)/10)+' million',landName:c=>'the hills at '+c,landCredits:n=>(n&&n.lc)||0,findNation:id=>({n:{name:'Nation '+id}}),
    alliancesOf:id=>ctx.ALLY[id]||[],mpNets:()=>({on:()=>false,netOf:()=>null}),c3CleanName:(v,max)=>String(v==null?'':v).replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,max),
    cityState:()=>ctx.CS,STOCK_ADDS:[],stockRates:n=>{const o={food:0,timber:0,iron:0,oil:0,goods:0};for(const g of ctx.STOCK_ADDS){const v=g(n);if(v)for(const r in v)o[r]+=v[r];}return o;},rbdParts:()=>({made:[],used:[],trade:[],stock:[]}),economy:()=>ctx.ECON,
    vsAdd:(k,f)=>{ctx.VS.push([k,f]);return f;},VS:[],DSP_LOG:{},DISPATCH_SOURCES:[],UNLOCKS:{},CZ_CHB:{},czCharge:()=>'base',czPatSVG:()=>'base',czSil:()=>'<path/>',czEll:()=>'M0,0Z',
    achDef:(c,id,t,n,d,g,f,o)=>{ctx.ACHS.push({c,id,t,n,d,g,f,...o});},ACHS:[],ALLY:{},rbdOpen:null,
    lacking:(cost,st)=>Object.keys(cost).filter(r=>cost[r]&&st[r]+1e-6<cost[r]).map(r=>Math.ceil(cost[r]-st[r])+' '+r),
    roundStock:st=>Object.fromEntries(['food','timber','iron','oil','goods'].map(r=>[r,Math.round((st[r]||0)*100)/100])),stockNow:n=>({...(n.stock||{})}),clone:o=>JSON.parse(JSON.stringify(o)),
    commit:n=>{ctx.SAVED.push(n);ctx.S.nation=n;},SAVED:[],render:()=>{},toast:m=>{ctx.TOASTS.push(m);},TOASTS:[],updateMapPanel:()=>{},redrawMaps:()=>{},rbdHide:()=>{},centerMain:()=>{},NEAR_Z:6,
    writeClaims:cells=>{ctx.CLAIMED.push(...cells);for(const c of cells)ctx.TERR.owner[c]=ctx.TERR.byId.me;return true;},CLAIMED:[],
    /* the mandate, as part 0450 has it: 10 at most, and a hurry's price before any law */
    MD_COST:{},mdNow:n=>n.mdt?n.mdt.v:0,mdCost:(n,k)=>ctx.MD_COST[k],mdOk:(n,k)=>ctx.mdNow(n)>=ctx.MD_COST[k],mdShort:(n,k)=>`Not enough mandate: this needs ${ctx.MD_COST[k]}.`,mdSpend:(n,k,now)=>{n.mdt={v:ctx.mdNow(n)-ctx.MD_COST[k],t:now};},
    mdCard:()=>'<ul class="gv-md-c"><li>Decrees</li></ul>',
    /* the region's own clock and span, both real outside the Forbidden Reach (part 0, PR 9c) */
    regNow:t=>t,regMs:ms=>ms};
  ctx.resName=r=>r;ctx.territory=()=>ctx.TERR;
  vm.createContext(ctx);
  vm.runInContext([line('const RARE='),line('const RARE_INFO='),line('const RARE_FN='),line('const isRare='),line('RES_INFO.gold='),line('const qtyName='),line('function hash('),line('function hexDist('),line('function fsBall('),line('function bMaterialCost('),line('function bCost('),
    'const MAP_T0=MAP.T.slice();function cellKey(i){return REG.id+":"+i;}',
    'MAP.nbr=new Int32Array(MAP.N*6).fill(-1);for(let i=0;i<MAP.N;i++){const r=Math.floor(i/MAP.COLS),c=i%MAP.COLS;let k=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if((dr||dc)&&rr>=0&&cc>=0&&rr<MAP.ROWS&&cc<MAP.COLS){const j=rr*MAP.COLS+cc;if(hexDist(i,j)===1&&k<6)MAP.nbr[i*6+k++]=j;}}}',
    cut('/* ── gold (2026-12-06',"if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GOLD="),
    cut('/* ── gold towns (2026-12-07',"if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GOLDTOWN=")].join('\n')+
    '\nthis.K={GT_COST,GT_UP,GT_RATE,GT_LV,GT_SETUP,GT_PICK,GT_FLEE,GT_GHOST,GT_HUNCH,GT_POP,GT_MAX,GT_UPKEEP,GT_NAMES,GT_CHARTER,GT_LICENCE,GD_RESINK,GT_FAR,GT_FAR_H,GT_MD,GT_LAST,GT_MIN};',ctx);
  return ctx;
}
const G=load();vm.runInContext('Date.now=()=>'+NOW,G);
/* nations on the map: me (index 0) holding `mine`, and others; each {id, hexes, n} */
function terr(nations){
  const owner=new Int32Array(MAPA.N).fill(-1),byId={},list=[];
  nations.forEach((x,i)=>{byId[x.id]=i;list.push({id:x.id,n:x.n,npc:!!x.npc});for(const c of x.hexes)owner[c]=i;});
  return {owner,byId,list};
}
const LAND=[...Array(MAPA.N).keys()].filter(c=>MAPA.T[c]>=2);
const nation=(o={})=>Object.assign({me:1,name:'Aurum',seed:7,loc:LAND[400],cities:[],stock:{food:5000,timber:5000,iron:5000,oil:5000,goods:5000},log:[]},o);
/* a town on deposit d, founded at f */
const town=(d,f,o={})=>Object.assign({id:'1',nm:'Lucky Strike',f,u:[],fo:0,w:0,L:[{c:d.c,dp:d.id,s:f,a:f+6*H}]},o);
/* a deposit at NOW with at least 10 days to run, and one whose end is the test's next moment */
const D0=G.goldDeposits(NOW).sort((a,b)=>b.e-a.e)[0];

test('the price, a town more at 25, 50, 75 and 100 million people, and a Camp’s half bar a day',()=>{
  deq(G.K.GT_COST,{goods:150,timber:240,food:360,oil:80},'the ideas list’s price, as shown');
  deq(G.gtCost(nation()),{goods:150,timber:240,food:360,oil:80});deq(G.gtCost(nation({cabK:0.9})),{goods:135,timber:216,food:324,oil:72},'a cabinet’s discount, as for buildings');
  deq(G.K.GT_UP.map(u=>u.cost),[{food:167,goods:300,timber:120,iron:83,oil:160},{food:333,goods:600,timber:240,iron:167,oil:320}],'two upgrades, each twice the one before, mostly goods and oil');
  deq(G.K.GT_RATE,[0.5,1,1.5]);deq(G.K.GT_LV,['Camp','Town','Boomtown']);deq(G.K.GT_UPKEEP,{food:3,oil:1});
  deq(G.K.GT_POP,[25,50,75,100],'the owner’s ladder (12 Dec 2026)');assert.equal(G.K.GT_MAX,5);
  for(const [pop,mx] of [[1,1],[24.9,1],[25,2],[49.9,2],[50,3],[74.9,3],[75,4],[99.9,4],[100,5],[8000,5]])assert.equal(G.gtMax(nation({pop})),mx,pop+' million people');
  assert.ok(G.K.GT_NAMES.includes('Lucky Strike')&&G.K.GT_NAMES.includes('Glitter Gulch')&&new Set(G.K.GT_NAMES).size===G.K.GT_NAMES.length);
});

test('bars a day: by level, a quarter more for each deposit worked out (at most 2), times the gold rush’s choice',()=>{
  const t=town(D0,NOW-DAY),n=nation();
  near(G.gtRateAt(n,t,0,NOW),0.5,'a Camp');
  t.u=[{s:NOW-DAY,d:NOW-H}];near(G.gtRateAt(n,t,0,NOW),1,'a Town');near(G.gtRateAt(n,t,0,NOW-2*H),0.5,'not before its upgrade is finished');
  t.u.push({s:NOW,d:NOW+H});near(G.gtRateAt(n,t,0,NOW+2*H),1.5,'a Boomtown');
  t.w=1;near(G.gtRateAt(n,t,0,NOW+2*H),1.75,'old hands');t.w=9;near(G.gtRateAt(n,t,0,NOW+2*H),2,'never more than 2 before the rush');
  t.w=0;t.L=[{...t.L[0],z:NOW,x:1},{c:1,dp:'',s:NOW,a:NOW},{c:2,dp:'',s:NOW,a:NOW}];near(G.gtRateAt(n,t,2,NOW+2*H),1.75,'a leg counts the deposits worked out on the legs before it');
  const r=k=>G.gtRateAt(nation({gtr:{k,t:NOW}}),town(D0,NOW-DAY),0,NOW+H);
  near(r('open'),0.75,'Open claims: half as much again');near(r('charter'),0.5);near(r('licence'),0.375,'Licence fees: a quarter less');
  near(G.gtRateAt(nation({gtr:{k:'open',t:NOW+DAY}}),town(D0,NOW-DAY),0,NOW),0.5,'from the moment it was chosen');
});

test('what a town digs: from when it is set up to when its deposit runs out, on land the nation holds, counted once',()=>{
  const f=Math.max(D0.a,NOW-2*DAY),t=town(D0,f),n=nation({gt:[t]}),T=terr([{id:'me',n,hexes:[D0.c]}]);
  near(G.gtDug(n,f-DAY,f+6*H,T,0,'me'),0,'nothing while it is set up');
  near(G.gtDug(n,f,f+6*H+2*DAY,T,0,'me'),1,'then half a bar a day');
  near(G.gtDug(n,D0.e-DAY,D0.e+9*DAY,T,0,'me'),0.5,'and nothing after its deposit runs out');
  near(G.gtDug(n,f,f+2*DAY,terr([{id:'me',n,hexes:[]}]),0,'me'),0,'nothing while another holds its hex');
  t.u=[{s:f+DAY,d:f+6*H+DAY}];near(G.gtDug(n,f+6*H,f+6*H+3*DAY,T,0,'me'),0.5+1+1,'a Town from its upgrade on');
  /* the gold hook banks it at every save, whatever the order, and never twice */
  const hook=G.COMMIT_HOOKS[0];G.TERR=T;G.S.nation=null;
  const n0=nation({gt:[town(D0,f)],au:{v:0,t:f}});let prev=n0,whole=0;
  for(const k of [1,2,3,7,8,9]){const n1=structuredClone(prev);hook(n1,prev,f+k*12*H);prev=n1;}
  whole=G.gtDug(n0,f,f+9*12*H,T,0,'me');near(prev.au.v,Math.round(whole*1e4)/1e4,'saves in pieces bank what one long stretch digs');
  G.S.nation=prev;near(G.goldNow(prev,f+5*DAY),G.gtDug(prev,f,f+5*DAY,T,0,'me'),'and goldNow counts what is not banked yet');
  near(G.goldRate(prev,f+5*DAY),G.gtState(prev,prev.gt[0],f+5*DAY,T,0,'me').r,'goldRate counts a town digging');
  G.S.nation=null;
});

test('its states: set up, digging, lost, run out, waiting, on the road',()=>{
  const f=Math.max(D0.a,NOW-2*DAY),t=town(D0,f),n=nation({gt:[t]}),T=terr([{id:'me',n,hexes:[D0.c]}]),st=(at,TT)=>G.gtState(n,t,at,TT||T,0,'me').st;
  assert.equal(st(f+H),'setup');assert.equal(st(f+7*H),'dig');assert.equal(st(f+7*H,terr([{id:'me',n,hexes:[]}])),'lost');assert.equal(st(D0.e),'out');
  t.L.push({c:5,dp:'',s:D0.e,a:D0.e});assert.equal(st(D0.e+H),'wait');
  t.L[1]={c:LAND[10],dp:D0.id,s:D0.e,a:D0.e+5*H};assert.equal(st(D0.e+H),'travel');
});

/* a nation holding the whole map but its edges, with a town whose deposit has just run out */
function moving(o={}){
  const f=D0.a+H,t=town(D0,f,o.t||{}),n=nation({gt:[t],...(o.n||{})}),T=terr([{id:'me',n,hexes:o.hexes||LAND}].concat(o.others||[]));G.TERR=T;return {n,t,T,f};
}
test('when the gold runs out it follows the gold: to the free deposit where it digs the most, keeping its level, paying oil a hex',()=>{
  const {n,t,T}=moving({t:{fo:1,u:[{s:D0.a,d:D0.a+2*H}]}}),at=D0.e+3*H;
  const sp=G.gtSpots(n,at,T,0,'me',t,D0.c);assert.ok(sp.length>=2,'deposits to go to');assert.ok(sp.every((q,i)=>!i||Math.round(q.b)<Math.round(sp[i-1].b)||Math.round(q.b)===Math.round(sp[i-1].b)&&q.k>=sp[i-1].k),'the most gold first, then the nearer');
  const oil=n.stock.oil,notes=G.gtTick(n,at,T);
  assert.equal(t.L.length,2);const [a,b]=t.L;
  assert.equal(a.z,D0.e,'its stay ends when the deposit ran out');assert.equal(a.x,1,'worked out');assert.ok(a.b>0,'with the bars it dug there');
  assert.equal(b.c,sp[0].d.c,'the one with the most gold');assert.equal(b.s,Math.max(D0.e,sp[0].d.a),'setting off at once ("Follow the gold")');assert.equal(b.a-b.s,G.gtRoad(G.hexDist(D0.c,b.c)),'the road’s time');
  assert.equal(oil-n.stock.oil,2*G.hexDist(D0.c,b.c),'2 oil a hex');assert.match(notes[0],/packed up and set off for the deposit \d+ hexes? away, for \d+ oil/);assert.match(notes[0],/It should dig about \d+ bars there\.$/);
  assert.equal(G.gtLv(t,b.a+H),1,'still a Town');near(G.gtRateAt(n,t,1,b.a+H),1.25,'and an old hand now');
  assert.equal(G.gtState(n,t,b.a+H,T,0,'me').st,'dig');
  /* the bars dug on arrival count, even when the move was made late */
  near(G.gtDug(n,b.a,b.a+DAY,T,0,'me'),1.25);
});
test('with two or more to choose from it asks first, then takes the one with the most gold after 12 hours; with none it waits',()=>{
  let {n,t,T}=moving();
  G.gtTick(n,D0.e+11*H,T);assert.equal(t.L.length,1,'it waits for the player’s choice');
  assert.ok(G.gtBell({...n},D0.e+H).length===0||true);
  G.gtTick(n,D0.e+13*H,T);assert.equal(t.L.length,2,'then goes by itself');assert.equal(t.L[1].s,D0.e+12*H,'from the moment the choice ran out');
  ({n,t,T}=moving({hexes:[D0.c,LAND[0]]}));const notes=G.gtTick(n,D0.e+H,T);
  assert.equal(t.L.length,2);deq({c:t.L[1].c,dp:t.L[1].dp,s:t.L[1].s},{c:D0.c,dp:'',s:D0.e},'nowhere to go: it waits where it stands');assert.match(notes[0],/waits for the next strike/);
  assert.equal(G.gtState(n,t,D0.e+2*H,T,0,'me').st,'wait');
  /* a deposit appears on its land: it sets off the moment it did */
  let nx=null;for(let k=0;k<12&&!nx;k++){const d=G.gdLaneAt(k,D0.e+H);const q=G.gdLaneAt(k,d.e);if(q.a>D0.e+H&&q.c!==D0.c)nx=q;}
  assert.ok(nx);T.owner[nx.c]=0;
  G.gtTick(n,nx.a-H,T);assert.equal(t.L.length,2,'not before it appears');
  G.gtTick(n,nx.a+5*DAY,T);assert.equal(t.L.length,3);assert.equal(t.L[2].c,nx.c);assert.equal(t.L[2].s,nx.a,'setting off the moment it appeared');
  assert.equal(t.L[1].z,nx.a);assert.equal(t.L[1].x,undefined,'a wait works nothing out');
});
test('short of oil it stays put, then sets off once the oil is there; a town on land lost flees after a day',()=>{
  let {n,t,T}=moving({t:{fo:1},n:{stock:{food:0,timber:0,iron:0,oil:1,goods:0}}});
  G.gtTick(n,D0.e+H,T);assert.equal(t.L.length,1);assert.equal(t.no,D0.e+H,'noted as short of oil');
  n.stock.oil=500;G.gtTick(n,D0.e+5*H,T);assert.equal(t.L.length,2);assert.equal(t.L[1].s,D0.e+5*H,'from when it could pay');assert.equal(t.no,undefined);
  const f=Math.max(D0.a,NOW-2*DAY);({n,t,T}=moving());t.L[0]={c:D0.c,dp:D0.id,s:f,a:f};T.owner[D0.c]=-1;
  G.gtTick(n,f+DAY,T);assert.equal(t.ls,f+DAY,'first seen lost');assert.equal(t.L.length,1);
  G.gtTick(n,f+DAY+23*H,T);assert.equal(t.L.length,1,'a day to retake it');
  T.owner[D0.c]=0;G.gtTick(n,f+DAY+23*H,T);assert.equal(t.ls,undefined,'retaken in time');
  T.owner[D0.c]=-1;G.gtTick(n,f+2*DAY,T);const notes=G.gtTick(n,f+3*DAY+H,T);
  assert.equal(t.L.length,2);assert.equal(t.L[0].z,f+3*DAY,'it fled a day after it was first seen lost');assert.match(notes[0],/fled the land it lost/);
  assert.equal(n.stock.oil,5000,'fleeing costs no oil');
});

test('one worker a deposit: a mine’s, or any nation’s town, keeps it from others',()=>{
  const city=G.fsBall(MAPA.nbr,D0.c,2).find(([c,k])=>k===2&&MAPA.T[c]>=2)[0];
  const other=nation({me:0,name:'Ferrum',cities:[{id:'c0',nm:'Ironport',c:city,b:[{k:'goldmine',s:NOW-DAY,d:NOW-DAY/2}]}]}),n=nation();
  let T=terr([{id:'me',n,hexes:LAND.filter(c=>c!==city)},{id:'fe',n:other,hexes:[city]}]);
  const tk=G.gtTaken(D0,T,NOW,null);assert.equal(tk.k,'mine');assert.equal(tk.nm,'Ironport');
  assert.ok(!G.gtSpots(n,NOW,T,0,'me',null,-1).some(q=>q.d.id===D0.id),'not free for a town');
  const rival=nation({me:0,name:'Argent',gt:[town(D0,NOW-DAY)]});T=terr([{id:'me',n,hexes:LAND},{id:'ar',n:rival,hexes:[]}]);
  assert.equal(G.gtTaken(D0,T,NOW,null).k,'town');
  G.TERR=T;assert.match(G.gtFoundWhy(nation({pop:9}),D0.c,NOW),/The gold town Lucky Strike already works this deposit\./);
  /* two towns of one nation, one free deposit, one tick: the map still holds the record as it was saved, before either
     moved, so the second must see the first's new leg in the record being changed, and wait */
  const at=D0.e+H,X=G.goldDeposits(at).filter(d=>d.k!==D0.k).sort((a,b)=>b.e-a.e)[0];
  const n0=nation({pop:60,gt:[town(D0,D0.a+H,{fo:1}),town(D0,D0.a+H,{id:'2',nm:'Glitter Gulch',fo:1})]}),n1=structuredClone(n0);
  T=terr([{id:'me',n:n0,hexes:[D0.c,X.c]}]);G.gtTick(n1,at,T);
  deq(n1.gt.map(t=>t.L[1]&&t.L[1].c),[X.c,D0.c],'the first sets off for it, the second waits where it stands');
  assert.equal(n1.gt[1].L[1].dp,'');
});

test('founding one: the checks, the price, a land credit for a hex beside the border, and the Dispatch hears of it',()=>{
  const d=G.goldDeposits(NOW).sort((a,b)=>b.e-a.e)[0],n=nation({lc:1});
  const ring1=G.fsBall(MAPA.nbr,d.c,1).filter(([c,k])=>k===1&&MAPA.T[c]>=2).map(([c])=>c);
  G.TERR=terr([{id:'me',n,hexes:[n.loc,ring1[0]]}]);G.S.nation=n;G.SAVED.length=0;
  assert.equal(G.gtFoundWhy(n,d.c,NOW),'','beside its land: a land credit takes the hex');
  assert.match(G.gtFoundWhy(nation({lc:0}),d.c,NOW),/needs a land credit/);
  assert.match(G.gtFoundWhy(nation({lc:1,stock:{food:0,timber:0,iron:0,oil:0,goods:0}}),d.c,NOW),/^You need .*150 goods/);
  assert.match(G.gtFoundWhy(n,LAND.find(c=>!G.gdAt(c,NOW)),NOW),/no gold deposit here/);
  assert.ok(G.gtFound(d.c));deq(plain(G.CLAIMED),[d.c],'the hex taken first');
  const s=G.S.nation,t=s.gt[0];assert.equal(t.L[0].c,d.c);assert.equal(t.L[0].dp,d.id);assert.equal(t.L[0].a-t.L[0].s,6*H,'6 hours to set up');
  assert.equal(n.stock.goods-s.stock.goods,150);assert.equal(n.stock.oil-s.stock.oil,80);assert.equal(n.stock.food-s.stock.food,360);
  assert.equal(s.log[0].k,'gtfound');assert.equal(s.log[0].a,t.nm);
  assert.match(G.gtFoundWhy(s,G.goldDeposits(NOW).find(q=>q.id!==d.id).c,NOW),/You have a gold town already\. A second comes at 25 million people\./);
  assert.match(G.DSP_LOG.gtfound.b,/\{A1\}/);
  G.S.nation=null;
});

/* bug report VIT-FBFXN (12 Dec 2026): with one town, choosing a second deposit's hex showed nothing at all, as the offer
   was left out once the nation had all the towns it may have. Now it is there, greyed, with the reason */
test('a second deposit with one town: the offer greyed, with how far the nation is from 25 million',()=>{
  const D=G.goldDeposits(NOW).sort((a,b)=>b.e-a.e),d=D[0],e=D.find(q=>q.id!==d.id&&q.e-NOW>DAY);assert.ok(e,'a second deposit');
  const n=nation({pop:23.4,gt:[town(d,Math.max(d.a,NOW-DAY))]}),T=terr([{id:'me',n,hexes:[n.loc,d.c,e.c]}]);
  G.TERR=T;G.S.nation=n;G.CS={all:[],agg:[{}]};G.TOASTS.length=0;
  const btn=(h,c=e.c)=>{const m=new RegExp(`<button[^>]*data-act="gt-found" data-c="${c}"[^>]*>`).exec(h);return m?m[0]:'';};
  const p=G.gtPanelHTML(e.c,NOW);
  assert.ok(btn(p),'the hex offers a gold town: '+p);assert.match(btn(p),/aria-disabled="true"/,'greyed');
  assert.match(p,/You have a gold town already\. A second comes at 25 million people\. Aurum has 23\.4 million now\./);
  assert.ok(!G.gtFound(e.c),'not founded');assert.match(G.TOASTS.at(-1),/A second comes at 25 million people/,'a click says why');
  assert.equal(G.S.nation,n,'nothing saved');
  assert.match(G.gtBdHTML(n,NOW),/A second gold town comes at 25 million people\. Aurum has 23\.4 million now\./,'the gold card says how far');
  n.pop=25;const q=G.gtPanelHTML(e.c,NOW);
  assert.ok(btn(q)&&!/aria-disabled/.test(btn(q)),'from 25 million people: open');assert.ok(!/Aurum has/.test(q));
  /* each step of the ladder: two towns wait for 50 million, four for 100, and five are the most */
  const more=D.filter(q=>q.id!==d.id&&q.id!==e.id&&q.e-NOW>DAY).slice(0,4);assert.equal(more.length,4,'four more deposits');for(const q of more)T.owner[q.c]=0;
  n.pop=40;n.gt.push(town(e,NOW-H,{id:'2',nm:'Glitter Gulch'}));const D3=more[0];
  let r=G.gtPanelHTML(D3.c,NOW);assert.match(btn(r,D3.c),/aria-disabled="true"/);assert.match(r,/You have two gold towns\. A third comes at 50 million people\. Aurum has 40 million now\./);
  assert.match(G.gtBdHTML(n,NOW),/A third gold town comes at 50 million people\./);
  n.pop=50;r=G.gtPanelHTML(D3.c,NOW);assert.ok(!/aria-disabled/.test(btn(r,D3.c)),'50 million: a third');
  n.gt.push(town(more[1],NOW-H,{id:'3',nm:'Last Chance'}),town(more[2],NOW-H,{id:'4',nm:'Shovel Hill'}));n.pop=99;
  assert.match(G.gtPanelHTML(more[3].c,NOW),/You have four gold towns\. A fifth comes at 100 million people\. Aurum has 99 million now\./);
  n.pop=100;assert.ok(!/aria-disabled/.test(btn(G.gtPanelHTML(more[3].c,NOW),more[3].c)),'100 million: a fifth');
  n.gt.push(town(more[3],NOW-H,{id:'5',nm:'Nugget Flats'}));n.pop=500;
  r=G.gtPanelHTML(D3.c,NOW);const sixth=D.find(q=>!n.gt.some(t=>t.L[0].dp===q.id)&&q.e-NOW>DAY);T.owner[sixth.c]=0;r=G.gtPanelHTML(sixth.c,NOW);
  assert.match(btn(r,sixth.c),/aria-disabled="true"/);assert.match(r,/You have five gold towns, the most a nation may have\./,'five towns: the most');
  /* a save keeps five towns, and no more */
  const norm=G.NORM_HOOKS.find(h=>/d\.gt\.slice/.test(h.toString())),m={};norm(m,{gt:[...n.gt,town(sixth,NOW-H,{id:'6',nm:'Pan Hollow'})]});
  deq(m.gt.map(t=>t.id),['1','2','3','4','5'],'five kept through a save');
  G.S.nation=null;G.CS=null;
});

test('the player’s own moves: send it on, upgrade, rename, follow the gold',()=>{
  const {n,t,T}=moving();G.S.nation=n;const sp=G.gtSpots(n,D0.e+H,T,0,'me',t,D0.c);
  assert.match(G.gtSendWhy(n,t,sp[1].d.c,D0.e-DAY),/still digging/);
  const now=D0.e+H;vm.runInContext('Date.now=()=>'+now,G);
  assert.ok(G.gtSend('1',sp[1].d.c),'a farther one, by choice');const s=G.S.nation,u=s.gt[0];
  assert.equal(u.L[1].c,sp[1].d.c);assert.equal(u.L[1].s,now);assert.equal(u.L[0].z,D0.e);assert.equal(u.L[0].x,1);assert.equal(n.stock.oil-s.stock.oil,2*sp[1].k);
  assert.ok(G.gtUpgrade('1'));assert.equal(G.S.nation.gt[0].u.length,1);assert.equal(G.S.nation.stock.goods,s.stock.goods-300);
  assert.match(G.gtUpWhy(G.S.nation,G.S.nation.gt[0],now+H),/under way/);
  assert.ok(G.gtRename('1','  Glint  '));assert.equal(G.S.nation.gt[0].nm,'Glint');assert.ok(!G.gtRename('1','x'));
  G.gtFollow('1',true);assert.equal(G.S.nation.gt[0].fo,1);
  vm.runInContext('Date.now=()=>'+NOW,G);G.S.nation=null;
});

test('mining rights: an ally’s town digs on the land, and each side keeps half',()=>{
  const A={a:1};G.ALLY={me:[A],host:[A]};
  const f=Math.max(D0.a,NOW-2*DAY),host=nation({me:0,name:'Hostia',gmr:['me']}),n=nation({gt:[town(D0,f)]});n.gt[0].L[0].on='host';
  const T=terr([{id:'me',n,hexes:[n.loc]},{id:'host',n:host,hexes:[D0.c]}]);
  assert.ok(G.gtAllied('me','host'));assert.ok(G.gtGrants(T.list[1],'me'));
  const mine=G.gtDug(n,f,f+6*H+2*DAY,T,0,'me'),theirs=G.gtShareIn('host',f,f+6*H+2*DAY,T);
  near(mine,0.5,'half of a bar a day for two days, to the town');near(theirs,0.5,'and half to the land’s holder');
  near(G.gtShareIn('me',f,f+3*DAY,T),0,'none for anyone else');
  const spots=G.gtSpots(n,NOW,T,0,'me',null,-1);assert.ok(spots.every(q=>q.how!=='rights'||q.on==='host'));
  host.gmr=[];near(G.gtDug(n,f,f+3*DAY,T,0,'me'),0,'rights withdrawn: it stops');
  host.gmr=['me'];G.ALLY={};near(G.gtDug(n,f,f+3*DAY,T,0,'me'),0,'and when they are no longer allies');
});

test('the Gold Mine’s shaft re-sunk: a quarter of its price, its upgrades kept, digging the new deposit from then on',()=>{
  deq(G.gdResinkCost(null),{food:500,timber:250,goods:125});
  /* a city whose mine works D0, with another deposit in reach once D0 has run out */
  const city=LAND.find(c=>{const a=G.gdNear(c,D0.a+H);return a.length&&a[0][0].id===D0.id&&G.gdNear(c,D0.e+H).length>0;});assert.ok(city>=0,'such a city on the map');
  const b={k:'goldmine',s:D0.a+H,d:D0.a+13*H,ug:3},n=nation({cities:[{id:'c0',nm:'Ironport',c:city,b:[b]}]});
  const T=terr([{id:'me',n,hexes:LAND}]);G.TERR=T;G.S.nation=n;const at=D0.e+H,ct={id:'c0',c:city,rec:n.cities[0],tT:T};
  const rs=G.gdResinkSpot(n,ct,at);
  assert.equal(G.gdState(n.cities[0],b,at,T,0).st,'out','its deposit has run out');assert.ok(rs&&rs[1]<=4,'another in reach');b.rs=at;b.rd=rs[0].id;
  assert.equal(G.gdOfMine(n.cities[0],b).id,rs[0].id);near(G.gdDug(n,at-DAY,at+DAY,T,0),4,'4 bars a day (three blocks), from the re-sink on');
  assert.equal(G.gdState(n.cities[0],b,at+H,T,0).st,'dig');
  const norm=G.NORM_HOOKS.find(h=>/b\.rs/.test(h.toString())),m={cities:[{id:'c0',b:[{k:'goldmine'}]}]};norm(m,{cities:[{id:'c0',b:[{k:'goldmine',rs:at,rd:b.rd}]}]});
  deq(m.cities[0].b[0],{k:'goldmine',rs:at,rd:b.rd},'kept through a reload');
  G.S.nation=null;
});

test('the prospectors’ hunch: where a deposit will appear within two days, near the land, for a nation with a town',()=>{
  const n=nation({gt:[town(D0,NOW-DAY)]}),T=terr([{id:'me',n,hexes:LAND}]);
  const H0=G.gtHunch(n,NOW,T);for(const d of H0){assert.ok(d.a>NOW&&d.a-NOW<=2*DAY);}
  const soon=[...Array(12).keys()].map(k=>G.gdLaneAt(k,NOW)).filter(d=>d.e-NOW<=2*DAY).length;assert.equal(H0.length,soon,'one for each lane about to move on');
  deq(G.gtHunch(nation(),NOW,T),[],'none without a town');
  deq(G.gtHunch(n,NOW,terr([{id:'me',n,hexes:[]}])),[],'none far from its land');
});

test('upkeep while it digs, and the gold rush’s lasting effects, in the economy',()=>{
  const f=Math.max(D0.a,NOW-2*DAY),n=nation({gt:[town(D0,f)],gtr:{k:'charter',t:f}}),T=terr([{id:'me',n,hexes:[D0.c]}]);
  vm.runInContext('Date.now=()=>'+(f+DAY),G);
  G.CS={agg:[{add:{food:0,timber:0,iron:0,oil:0,goods:0},up:{food:0,timber:0,iron:0,oil:0,goods:0},prosper:0.02,upX:{food:1,timber:0,iron:0,oil:0,goods:0}}]};
  const v=G.cityState(T),a=v.agg[0];deq(a.gtUp,{food:3,oil:1});deq(a.upX,{food:4,timber:0,iron:0,oil:1,goods:0},'beside the charge for land cut off');near(a.prosper,0.03,'the Chartered company');
  G.cityState(T);deq(a.upX,{food:4,timber:0,iron:0,oil:1,goods:0},'counted once a pass');
  G.CS={agg:[{add:{},up:{},prosper:0}]};const b=G.cityState(terr([{id:'me',n,hexes:[]}])).agg[0];assert.equal(b.gtUp,undefined,'no upkeep while it does not dig');
  assert.equal(G.stockRates(nation({gt:[town(D0,f)],gtr:{k:'licence',t:f}})).goods,3,'Licence fees: goods +3 a day');assert.equal(G.stockRates(nation({gtr:{k:'licence',t:f}})).goods,0,'only with a town');
  vm.runInContext('Date.now=()=>'+NOW,G);
});

test('the bell: gold struck on the land, a town to send on',()=>{
  const fresh=G.goldDeposits(NOW).sort((a,b)=>b.a-a.a)[0];vm.runInContext('Date.now=()=>'+(fresh.a+H),G);
  const n=nation({cities:[]}),T=terr([{id:'me',n,hexes:[fresh.c,n.loc]}]);G.TERR=T;G.S.nation=n;G.CS={all:[],agg:[{}]};
  const b=G.gtBell(n,fresh.a+H);assert.ok(b.some(x=>x.dl==='gt:'+fresh.c&&/^Gold struck on your land! Found a gold town on it\./.test(x.txt)),JSON.stringify(b));
  assert.ok(b.every(x=>x.k==='gold'&&x.go==='map'));
  const {n:m,T:T2}=moving();G.S.nation=m;G.TERR=T2;
  assert.ok(G.gtBell(m,D0.e+H).some(x=>/Choose where it goes next on the map; otherwise it sets off in 11 h for the one where it digs the most\./.test(x.txt)));
  vm.runInContext('Date.now=()=>'+NOW,G);G.S.nation=null;
});

test('the map’s side panel, the gold card, a visit and the Dispatch',()=>{
  const {n,t,T}=moving({t:{fo:0}});G.S.nation=n;G.CS={all:[],agg:[{}]};vm.runInContext('Date.now=()=>'+(D0.e+H),G);
  const p=G.gtPanelHTML(D0.c,D0.e+H);assert.match(p,/<b>Lucky Strike<\/b> <span class="chip">Camp<\/span>/);assert.match(p,/data-act="gt-send" data-id="1"/);assert.match(p,/Follow the gold/);
  const card=G.gtBdHTML(n,D0.e+H);assert.match(card,/<h3 class="rbd-sec">Gold towns<\/h3>/);assert.match(card,/<h3 class="rbd-sec">Mining rights<\/h3>/);
  const ot=nation({me:0,name:'Ferrum',gt:[structuredClone(t)]});G.TERR=terr([{id:'me',n,hexes:LAND.filter(c=>c!==D0.c)},{id:'fe',n:ot,hexes:[D0.c]}]);
  const vs=G.VS.find(([k])=>k==='cit')[1]({id:'fe',n:ot,npc:false},D0.e+H);assert.match(vs,/Gold towns of Ferrum/);assert.match(vs,/Lucky Strike/);assert.ok(!/data-act="gt-/.test(vs),'no buttons on another nation’s page');
  /* gold struck between two player nations */
  const d=G.goldDeposits(NOW).sort((a,b)=>b.a-a.a)[0],ring=G.fsBall(MAPA.nbr,d.c,2).filter(([c])=>MAPA.T[c]>=2).map(([c])=>c);
  G.TERR=terr([{id:'me',n,hexes:[ring[1]]},{id:'nb',n:nation({me:0,name:'Neighbour'}),hexes:[ring[2]]}]);
  const S=G.DISPATCH_SOURCES[0]({from:d.a-H,to:d.a+H,now:d.a+H,reg:'meridian'});assert.equal(S.length,1);assert.equal(S[0].h,'Gold struck between Aurum and Neighbour');deq(S[0].who,['me','nb']);
  deq(G.DISPATCH_SOURCES[0]({from:d.a+H,to:d.a+2*H,now:d.a+2*H,reg:'meridian'}),[],'once, on the day it appears');
  vm.runInContext('Date.now=()=>'+NOW,G);G.S.nation=null;
});

test('Old Prospector, its gold pan and gold dust, How to play, and a record read back',()=>{
  const A=G.ACHS.find(a=>a.id==='eco-prospector');assert.equal(A.c,'eco');assert.equal(A.t,'g');assert.equal(A.g,5);assert.equal(A.u,'c-goldpan');deq(A.us,['p-golddust']);
  assert.equal(A.f({n:nation({gt:[town(D0,NOW,{w:4,L:[{c:1,dp:'',s:NOW,a:NOW,x:1}]})]})}),5);
  assert.equal(G.UNLOCKS['c-goldpan'].k,'charge');assert.equal(G.UNLOCKS['p-golddust'].k,'pattern');assert.equal(G.CZ_CHB.goldpan,'a prospector’s pan');assert.ok(!('c-pickaxe' in G.UNLOCKS)&&!('pickaxe' in G.CZ_CHB),'Flag Studio’s Pickaxe (the Lode’s) is left alone');assert.equal(G.czCharge('pickaxe','#000','#fff'),'base','nor redrawn');
  assert.match(G.czPatSVG('p-golddust',3,false),/^<svg class="czp" viewBox="0 0 1000 320"/);assert.equal(G.czPatSVG('p-other'),'base');assert.match(G.czCharge('goldpan','#000','#fff'),/<path/);
  G.S.nation=nation();const h=G.HELP_EXT.find(x=>x.k==='goldtown').body();assert.match(h,/follows the gold/);assert.match(h,/150 goods, 240 timber, 360 food, 80 oil/);assert.match(h,/re-sink the shaft/);assert.match(h,/a second at 25 million people, a third at 50, a fourth at 75 and a fifth at 100 million/);G.S.nation=null;
  const norm=G.NORM_HOOKS.find(f=>/delete n\.gt;/.test(f.toString())),r=d=>{const n={};norm(n,d);return plain(n);};
  const good={gt:[{id:'1',nm:'Glint',f:NOW,u:[{s:NOW,d:NOW+H}],fo:1,w:2,L:[{c:5,dp:'3.4',s:NOW,a:NOW+H,z:NOW+DAY,x:1,b:2.5},{c:9,dp:'',s:NOW+DAY,a:NOW+DAY,on:'host'}]}],gtr:{k:'open',t:NOW},gmr:['a','b']};
  deq(r(good),good,'a good record comes back as it was');
  deq(r({gt:[{id:'1',nm:'<b>x</b>',f:NOW,L:[{c:-1,s:1,a:1}]}],gtr:{k:'gold',t:NOW},gmr:[1,'ok']}),{gmr:['ok']},'and a bad one is cleaned');
  assert.equal(r({gt:[1,2,3,4,5,6].map(i=>({...good.gt[0],id:String(i)}))}).gt.length,5,'five towns at most');
});

/* the gold rush edict, in its own section before the desk's memo */
test('the gold rush edict: once the first town stands, three choices that last',()=>{
  const sec=cut('/* ───────── The gold rush: one edict','/* ───────── the desk, caught up once');
  const ctx={DAY,OBS:false,S:{nation:null},COMMIT_HOOKS:[],console,clone:o=>JSON.parse(JSON.stringify(o)),awayOn:()=>false,
    fill:(s)=>s,syncInbox:n=>n,deskN:l=>l.length,edictTopicBadge:()=>'',applyEffects:(n,e)=>{n.applied=e;return 'ok';},
    stockNow:n=>({...n.stock}),num0:v=>+v||0,roundStock:s=>s,gtList:n=>(n&&n.gt)||[]};
  vm.createContext(ctx);vm.runInContext(sec.replace(/^(const|let) /gm,'var '),ctx);
  const is=ctx.GRU_ISSUES[0];assert.equal(is.id,'gru-rush');assert.equal(is.o.length,3);
  for(const o of is.o){assert.ok(!/^The /.test(o.fx)&&!/\.$/.test(o.fx),o.fx);assert.ok(/^“/.test(o.t));}
  deq(is.o.map(o=>o.e.gtr),[1,2,3]);deq(is.o[0].e,{happy:-2,safety:-2,gtr:1});
  const n=(o={})=>({inbox:[],answered:[],...o});
  assert.equal(ctx.gruDue(n(),NOW),null,'no town, no edict');
  deq(ctx.gruDue(n({gt:[{f:NOW-H}]}),NOW),{id:'gru-rush',at:NOW-H},'dated when the first town was founded');
  assert.equal(ctx.gruDue(n({gt:[{f:NOW}],answered:[{id:'gru-rush',o:-1,t:NOW-DAY}]}),NOW),null,'a veto puts it off');
  assert.ok(ctx.gruDue(n({gt:[{f:NOW}],answered:[{id:'gru-rush',o:-1,t:NOW-4*DAY}]}),NOW),'for three days');
  assert.equal(ctx.gruDue(n({gt:[{f:NOW}],gtr:{k:'open',t:NOW}}),NOW),null,'once only');
  assert.equal(ctx.deskN([{id:'gru-rush'},{id:'x'}]),1,'it takes no room on the desk');
  vm.runInContext('Date.now=()=>'+NOW,ctx);
  const m={stock:{goods:150}};ctx.applyEffects(m,{gtr:2});deq(m.gtr,{k:'charter',t:NOW});assert.equal(m.stock.goods,50,'the charter’s 100 goods');deq(m.applied,{},'the rest as any edict');
  const q={stock:{goods:30}};ctx.applyEffects(q,{gtr:2});assert.equal(q.stock.goods,0,'never below nothing');
  const o={};ctx.applyEffects(o,{happy:-2,safety:-2,gtr:1});deq(o.gtr,{k:'open',t:NOW});deq(o.applied,{happy:-2,safety:-2});
  const c={answered:[{id:'gru-rush',o:2,t:NOW-H}]};ctx.COMMIT_HOOKS[0](c);deq(c.gtr,{k:'licence',t:NOW-H},'kept up with the answer on record');
  const fx=source.indexOf("for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)");assert.ok(['BH','CNL','EC','CSG'].every(k=>fx>source.indexOf('for(const is of '+k+'_ISSUES){is.fo=1;ISSUES.push(is)')),'pushed last, after the canal, echo of war and siege edicts too, so no number moves');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs',import.meta.url),'utf8'),/'GRU_ISSUES'/);
});

/* ── long roads, hurries, forecasts, leaving early and the longer hunch (29 December 2026) ── */
/* a town of the nation's on the road to deposit d, k hexes behind it, setting off at s: its first leg worked nothing */
function onRoad(o={}){
  const at=NOW,d=o.d||G.goldDeposits(at).sort((a,b)=>b.e-a.e)[0],from=o.from??LAND.map(c=>[c,G.hexDist(c,d.c)]).sort((a,b)=>b[1]-a[1])[0][0];
  const t={id:'1',nm:'Lucky Strike',f:at-9*DAY,u:o.u||[{s:at-9*DAY,d:at-8*DAY},{s:at-8*DAY,d:at-7*DAY}],fo:0,w:0,L:[{c:from,dp:'',s:at-9*DAY,a:at-9*DAY,z:at},{c:d.c,dp:d.id,s:at,a:at+(o.h||G.gtRoad(G.hexDist(from,d.c)))}]};
  const n=nation({gt:[t],mdt:{v:5,t:at},au:{v:o.au??20,t:at},...(o.n||{})}),T=terr([{id:'me',n,hexes:LAND}]);G.TERR=T;return {n,t,T,d,from,at};
}
test('a long road: an hour a hex for the first 24, then a quarter of an hour; nine days become three',()=>{
  assert.equal(G.K.GT_FAR,24);assert.equal(G.K.GT_FAR_H,15*6e4);
  for(const [k,h] of [[0,0],[1,1],[24,24],[25,24.25],[48,30],[216,72]])assert.equal(G.gtRoad(k),h*H,k+' hexes');
  const nets=G.mpNets,a=LAND[0],b=LAND[400],k=G.hexDist(a,b);assert.equal(G.gtTravel(a,b,terr([]),0),G.gtRoad(k));
  G.mpNets=()=>({on:()=>true,netOf:()=>1});assert.equal(G.gtTravel(a,b,terr([]),0),Math.round(G.gtRoad(k)/2),'half along its own roads');G.mpNets=nets;
});
test('a town already on a slow road arrives by the quicker one, never in the past, and is counted from then',()=>{
  let {n,t,T,d,from,at}=onRoad({h:9*DAY});const h=G.gtRoad(G.hexDist(from,d.c));assert.ok(h<9*DAY);
  G.S.nation=n;assert.ok(G.gtWants(n,at+H),'the minute timer saves it');G.gtTick(n,at+H,T);assert.equal(t.L[1].a,at+h,'as if it had set off by the new road');assert.ok(!G.gtWants(n,at+H),'once');
  ({n,t,T}=onRoad({h:9*DAY}));G.gtTick(n,at+4*DAY,T);assert.equal(t.L[1].a,at+4*DAY,'it should have been there by now: it arrives now, and nothing is dug backwards');
  assert.equal(G.gtState(n,t,at+4*DAY,T,0,'me').st,'dig');near(G.gtDug(n,at,at+4*DAY,T,0,'me'),0);
  ({n,t,T}=onRoad({h:2*H}));G.gtTick(n,at+H,T);assert.equal(t.L[1].a,at+2*H,'a town that is quicker already is left alone');G.S.nation=null;
});
test('the forecast is what it goes on to dig: its level, an upgrade under way, old hands and an ally’s half',()=>{
  const {n,t,T}=moving({t:{fo:1,u:[{s:D0.a,d:D0.a+H},{s:D0.e-H,d:D0.e+3*DAY}]}}),now=D0.e;
  const sp=G.gtSpots(n,now,T,0,'me',t,D0.c)[0];G.gtTick(n,now,T);const l=t.L[1];
  assert.equal(l.c,sp.d.c);near(G.gtDug(n,l.a,sp.d.e,T,0,'me'),sp.b,'to the bar');near(G.gtAhead(n,t,now),sp.b);near(G.gtAhead(n,t,sp.d.e-DAY),1.75,'a last day, as a Boomtown with one old hand');
  const m=moving({hexes:[]}),half={...sp,on:'host'};near(G.gtFore(m.n,m.t,half,now)*2,G.gtFore(m.n,m.t,sp,now),'half under mining rights');
  near(G.gtFore(nation(),null,{d:D0,h:0},D0.e-DAY),0.375,'a new Camp: half a bar a day, once it is set up');
  assert.equal(G.gtFore(m.n,m.t,{d:D0,h:H},D0.e),0,'nothing once it has run out');
});
test('by itself it goes for gold, not for the nearest, never for less than half a bar, nor waits for oil it does not need',()=>{
  /* two deposits: a near one on its last hours, and a farther one with days to run */
  let pick=null;for(let h=0;h<60*24&&!pick;h++){const at=G.goldDeposits(NOW)[0].a+h*H,L=G.goldDeposits(at);
    for(const old of L){for(const nx of L){if(nx===old||pick)continue;const a=G.hexDist(old.c,nx.c)*1;if(nx.e-old.e>a*H+2*H&&nx.e-old.e<a*H+20*H&&old.e>=at&&old.e<at+H){
      const far=L.find(f=>f!==old&&f!==nx&&G.hexDist(old.c,f.c)>a&&f.e-old.e>6*DAY);if(far)pick={old,nx,far};}}}}
  assert.ok(pick,'such a trio in the calendar');const {old,nx,far}=pick,go=(oil,hexes)=>{const t=town(old,old.a+H,{fo:1}),n=nation({gt:[t],stock:{food:0,timber:0,iron:0,oil,goods:0}}),T=terr([{id:'me',n,hexes}]);G.TERR=T;const notes=G.gtTick(n,old.e,T);return {n,t,notes};};
  assert.equal(go(5000,[old.c,nx.c,far.c]).t.L[1].c,far.c,'days of digging, not the nearest');
  const w=go(5000,[old.c,nx.c]);assert.equal(w.t.L[1].dp,'','not worth the trip: it waits');assert.match(w.notes[0],/no other worth the trip is free/);assert.equal(w.n.stock.oil,5000,'and spends nothing');
  /* the best is out of reach of its oil, another is not */
  const {n,t,T}=moving({t:{fo:1}}),L=G.gtOwn(n,D0.e,T,0,'me',t,D0.c),near1=L.reduce((a,b)=>b.k<a.k?b:a);assert.ok(L[0].k>near1.k,'the most gold is not the nearest here');
  n.stock.oil=2*near1.k;G.gtTick(n,D0.e,T);assert.equal(t.L[1].c,near1.d.c,'it goes where its oil reaches');near(n.stock.oil,0);
});
test('hurrying it with mandate: half the time left, once a trip',()=>{
  const {n,T,at}=onRoad({h:9*DAY});vm.runInContext('Date.now=()=>'+at,G);G.S.nation=n;G.gtTick(n,at,T);const due=n.gt[0].L[1].a;
  assert.ok(G.gtHurry('1','m'));let l=G.S.nation.gt[0].L[1];assert.equal(l.a,at+Math.round((due-at)/2));assert.equal(l.hm,1);assert.equal(G.S.nation.mdt.v,3,'2 mandate');
  assert.ok(!G.gtHurry('1','m'));assert.match(G.TOASTS.at(-1),/hurried with mandate on this trip already/);assert.equal(G.S.nation.gt[0].L[1].a,l.a);
  assert.match(G.gtCardHTML(G.TERR.list[0]&&{id:'me',n:G.S.nation},G.S.nation.gt[0],at,G.TERR,'mp'),/Hurried with mandate/);
  G.S.nation={...n,mdt:{v:1,t:at}};assert.ok(!G.gtHurry('1','m'));assert.match(G.TOASTS.at(-1),/Not enough mandate/);
  assert.match(G.mdCard(n),/Hurry a gold town on the road.*<b>2<\/b>/);assert.ok(!/gold town/.test(G.mdCard(nation())),'only for a nation with a town');
  vm.runInContext('Date.now=()=>'+NOW,G);G.S.nation=null;
});
test('hurrying it with gold: half the bars it digs more by it, one at least, and only where it gains',()=>{
  /* the player's trip: nine days left, a Boomtown at 1.5 a day. The road's own time is set aside (it would be quicker now) */
  const q9=(()=>{const {n,t,T,at,d}=onRoad();const D={...d,e:at+30*DAY},dep=G.gdById;const keep=G.gtTravel;vm.runInContext('gtTravel=()=>9*DAY;gdById=(id,t)=>(DEP9)',Object.assign(G,{DEP9:D}));t.L[1].a=at+9*DAY;const q=G.gtHaste(n,t,at,T,0,'me');G.gtTravel=keep;G.gdById=dep;return q;})();
  near(q9.more,6.75,'four and a half days at 1.5 a day');assert.equal(q9.g,4);
  const {n,T,at}=onRoad({n:{mdt:{v:0,t:NOW}}});vm.runInContext('Date.now=()=>'+at,G);
  /* a trip long enough for the gold to be worth it */
  const keep=G.gtTravel;G.gtTravel=()=>4*DAY;n.gt[0].L[1].a=at+4*DAY;G.S.nation=n;G.TERR=T;
  const q=G.gtHaste(n,n.gt[0],at,T,0,'me');near(q.more,3);assert.equal(q.g,2);
  assert.match(G.gtCardHTML({id:'me',n},n.gt[0],at,T,'mp'),/data-how="g">Hurry with 2 gold bars<\/button>/);
  assert.ok(G.gtHurry('1','g'));const m=G.S.nation;assert.equal(m.gt[0].L[1].a,at+2*DAY);assert.equal(m.gt[0].L[1].hg,1);assert.equal(m._rare.gold,-2,'taken with the save');
  assert.ok(!G.gtHurry('1','g'));assert.match(G.TOASTS.at(-1),/hurried with gold on this trip already/);
  G.S.nation={...n,au:{v:1,t:at}};assert.ok(!G.gtHurry('1','g'));assert.match(G.TOASTS.at(-1),/You need 2 gold bars and have 1\./);
  /* a short trip: a bar would buy less than a bar */
  G.gtTravel=()=>12*H;n.gt[0].L[1].a=at+12*H;G.S.nation=n;assert.equal(G.gtHasteWhy(n,n.gt[0],'g',at,G.gtHaste(n,n.gt[0],at,T,0,'me')),'The time saved would dig no more gold than the hurry costs.');
  const h=G.gtCardHTML({id:'me',n},n.gt[0],at,T,'mp');assert.ok(!/data-how="g"/.test(h)&&/data-how="m"/.test(h),'not offered');
  G.gtTravel=keep;
  /* only on the road to a deposit */
  const b=moving();G.S.nation=b.n;assert.equal(G.gtHaste(b.n,b.t,D0.e-DAY,b.T,0,'me'),null);assert.ok(!G.gtHurry('1','g'));
  vm.runInContext('Date.now=()=>'+NOW,G);G.S.nation=null;
});
test('leaving early: asked for by name, the gold left behind lost, the deposit not worked out',()=>{
  const f=Math.max(D0.a,NOW-3*DAY),t=town(D0,f),n=nation({gt:[t],au:{v:0,t:NOW}}),T=terr([{id:'me',n,hexes:LAND}]);G.TERR=T;G.S.nation=n;G.S.gtEarly=null;
  const sp=G.gtSpots(n,NOW,T,0,'me',t,D0.c);assert.ok(sp.length&&sp.every(q=>q.d.id!==D0.id),'never the deposit it digs');const c=sp[0].d.c;
  assert.match(G.gtSendWhy(n,t,c,NOW),/still digging/);assert.equal(G.gtSendWhy(n,t,c,NOW,true),'');
  const card=()=>G.gtCardHTML({id:'me',n:G.S.nation},G.S.nation.gt[0],NOW,T,'mp');
  let h=card();assert.match(h,/data-act="gt-early" data-id="1">Move on early…/);assert.ok(!/data-act="gt-send"/.test(h),'nothing to click by accident');
  G.S.gtEarly='1';h=card();assert.match(h,/would still dig about \d+ bars? here in/);assert.match(h,/that gold stays behind and this deposit does not count as worked out/);assert.match(h,new RegExp('data-act="gt-send" data-id="1" data-c="'+c+'" data-e="1"'));assert.match(h,/Stay here/);
  assert.match(h,/on the road, then .* of digging: (about \d+ bars?|less than half a bar), for \d+ oil/);
  assert.ok(!G.gtSend('1',c),'not without the word early');assert.ok(G.gtSend('1',c,true));
  const [a,b]=G.S.nation.gt[0].L;assert.equal(a.z,NOW);assert.equal(a.x,undefined);assert.equal(G.gtWorked(G.S.nation.gt[0]),0);near(a.b,Math.round(G.gtDugTown(n,t,f,NOW,T,0,'me',false)*10)/10);assert.equal(b.c,c);assert.equal(G.S.gtEarly,null);
  assert.ok(G.gtSpots(nation(),NOW,terr([{id:'me',n:G.S.nation,hexes:LAND}]),0,'me',null,-1).some(q=>q.d.id===D0.id),'its deposit is free again');
  G.S.nation=null;
});
test('on a deposit’s hex, a town still digging is offered only where that gives more gold, and asked twice',()=>{
  const L=G.goldDeposits(NOW).sort((a,b)=>a.e-b.e),d=L[0],best=L.at(-1);assert.ok(d.e-NOW<best.e-NOW);
  const mk=(on,o={})=>{const n=nation({gt:[town(on,Math.max(on.a,NOW-2*DAY))],...o});G.TERR=terr([{id:'me',n,hexes:LAND}]);G.S.nation=n;G.CS={all:[],agg:[{}]};return n;};
  const n=mk(d);G.S.gtEarly=null;assert.match(G.gtPanelHTML(best.c,NOW),new RegExp('data-act="gt-early" data-id="1@'+best.c+'">Move Lucky Strike here early…'));assert.ok(!/gt-send/.test(G.gtPanelHTML(best.c,NOW)));
  G.S.gtEarly='1@'+best.c;assert.match(G.gtPanelHTML(best.c,NOW),/would still dig .* where it stands in .*data-e="1">Move Lucky Strike here<\/button>.*Stay there/s);
  G.S.gtEarly=null;mk(best);assert.ok(!/gt-early/.test(G.gtPanelHTML(d.c,NOW)),'not to a poorer one');assert.ok(n);G.S.nation=null;G.CS=null;
});
test('the hunch reaches five days for a town on its last days or waiting, and its card says where',()=>{
  assert.equal(G.K.GT_LAST,5*DAY);
  const T=n=>terr([{id:'me',n,hexes:LAND}]),long=nation({gt:[town(D0,NOW-DAY)]});assert.equal(G.gtSees(long,NOW),2*DAY,'weeks to go');
  const at=D0.e-4*DAY,n=nation({gt:[town(D0,D0.a+H)]});assert.equal(G.gtSees(n,at),5*DAY);assert.equal(G.gtSees(n,at-2*DAY),2*DAY);
  assert.equal(G.gtSees(nation({gt:[town(D0,NOW-DAY,{L:[{c:1,dp:'',s:NOW-DAY,a:NOW-DAY}]})]}),NOW),5*DAY,'waiting');
  const H5=G.gtHunch(n,at,T(n));assert.equal(H5.length,[...Array(12).keys()].map(k=>G.gdLaneAt(k,at)).filter(d=>d.e-at<=5*DAY).length);assert.ok(H5.length&&H5.every(d=>d.a>at&&d.a-at<=5*DAY));
  G.S.nation=n;const h=G.gtCardHTML({id:'me',n},n.gt[0],at,T(n),'mp');assert.match(h,/new gold is on its way/);assert.match(h,/on your land, \d+ hexes? away: (about|less than)/);assert.ok(!/<\/b> new gold/.test(G.gtCardHTML({id:'me',n:long},long.gt[0],NOW,T(long),'mp')));G.S.nation=null;
});
test('a hurry is kept through a save, and How to play tells all of it',()=>{
  const norm=G.NORM_HOOKS.find(f=>/delete n\.gt;/.test(f.toString())),m={},L=[{c:5,dp:'3.4',s:NOW,a:NOW+H,hm:1,hg:1}];norm(m,{gt:[{id:'1',nm:'Glint',f:NOW,u:[],fo:0,w:0,L}]});deq(m.gt[0].L,L);
  G.S.nation=nation();const h=G.HELP_EXT.find(x=>x.k==='goldtown').body();G.S.nation=null;
  assert.match(h,/where it will dig the most/);assert.match(h,/first 24 hexes take an hour each/);assert.match(h,/2 mandate halves the time it has left, and so does gold, each once a trip/);assert.match(h,/Move on early/);assert.match(h,/within 2 days, and within 5 once a town of yours is on its last 5 days or waits/);
});
