// Gold deposits and the Gold Mine (2026-12-06): twelve deposits on every region's map, each lasting 12 to 30 days and
// followed at once by another elsewhere, the same for every player; the Gold Mine (500 goods, 1,000 timber, 2,000 food,
// each upgrade twice the one before) in a city that reaches one on land the nation holds, digging 1 bar a day and one
// more for each upgrade; the gold banked by every save from the record as it was, and nothing counted twice. The
// game's own code, evaluated on a small made-up map.
// Run with: node --test test/gold.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const line=start=>{const a=source.indexOf(start);assert(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a)+1);};
const DAY=864e5,EPOCH=Date.UTC(2026,11,6),NOW=EPOCH+40*DAY;
const plain=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),deq=(a,b,m)=>assert.deepEqual(plain(a),plain(b),m);

/* a made-up map, 48 × 36 hexes in the game's offset rows: water round the edge, land inside, a third of it hills */
function makeMap(seed){
  const COLS=48,ROWS=36,N=COLS*ROWS,T=new Uint8Array(N),cx=new Float64Array(N),cy=new Float64Array(N);
  let a=seed>>>0;const rnd=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296;};
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=r*COLS+c,edge=r<3||c<3||r>=ROWS-3||c>=COLS-3;T[i]=edge?0:rnd()<0.12?1:rnd()<0.33?3:2;cx[i]=c*17.3+(r&1?8.66:0);cy[i]=r*15;}
  return {COLS,ROWS,N,T,cx,cy};
}
function load(map,reg){
  const ctx={DAY,REG:{id:reg||'meridian'},MAP:map,COMMIT_HOOKS:[],NORM_HOOKS:[],BUILDINGS:{},NEED_TXT:{},NOTIF_K:{},MAP_LAYERS:[],MAP_LEGEND:[],MAP_TIP:[],
    STK_ICON:{},DC_GLYPH:{},BLD_ICO:{},HELP_EXT:[],RES:['food','timber','iron','oil','goods'],S:{nation:null},OBS:false,HEX_W:17.3,HEX_R:10,window:{},
    clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),esc:s=>String(s),fmtDur:ms=>Math.round(ms/36e5)+' h',fmtAmt:v=>String(Math.round(v*10)/10),fmtStock:v=>String(Math.floor(v+1e-6)),
    costText:c=>Object.entries(c).map(([r,v])=>v+' '+r).join(', '),list:a=>a.join(', '),cityLabel:(n,c)=>c.nm,resIco:()=>'',ntfMuted:()=>false,
    cabFx:n=>({cost:(n&&n.cabK)||1}),myId:()=>'me',b1Mine:n=>!!(n&&n.me),cityList:n=>(n&&n.cities)||[],
    cxBldExtras:b=>({ug:b.ug||0,uu:b.uu||null,uq:b.uq||[]}),cxUps:(b,now)=>b.uu&&b.uu.d<=now?b.uu.u:b.ug||0,
    /* stand-ins for what the section wraps */
    cxUpQuote:()=>({cost:{timber:1},hours:6}),cxUpList:()=>({timber:1}),nbUgLine:()=>'base',bldProblemX:()=>null,cxfCould:()=>true,bldLead:()=>({h:'base',d:false}),
    bldRow:()=>'',notifItems:()=>({pin:[]}),inspectFacts:()=>'<dl></dl>',cxStockSlim:()=>'<div></div>',cxUpProblem:()=>'',cxLvBits:()=>'base',cityState:()=>({all:[]}),
    c3Strip:()=>'<div class="stk-strip"><div class="stk-row"><button>food</button></div></div><div class="gb-why"></div>',cxMiniStock:()=>'<div class="cx-mini"></div>',rbdHTML:()=>'base',rbdShow:()=>'base',
    /* and what the rare goods' squares and card use */
    RES_INFO:{food:['Food','']},cellOf:l=>l==null?-1:+l,cap1:s=>s[0].toUpperCase()+s.slice(1),rbdNum:v=>'+'+v,mkEntries:n=>(n&&n.mkr)||[],MK:{},TRV:{},go:()=>{},setInterval:()=>0,document:{addEventListener(){}}};
  ctx.resName=r=>ctx.RES_INFO[r][0].toLowerCase();
  ctx.territory=()=>ctx.TERR;
  vm.createContext(ctx);
  vm.runInContext([line('const RARE='),line('const RARE_INFO='),line('const RARE_FN='),line('const isRare='),line('RES_INFO.gold='),line('const qtyName='),line('function hash('),line('function hexDist('),line('function fsBall('),line('function bMaterialCost('),line('function bCost('),
    'const MAP_T0=MAP.T.slice();function cellKey(i){return REG.id+":"+i;}',
    /* the map's neighbours, as the game keeps them: six a hex, -1 off the edge */
    'MAP.nbr=new Int32Array(MAP.N*6).fill(-1);for(let i=0;i<MAP.N;i++){const r=Math.floor(i/MAP.COLS),c=i%MAP.COLS;let k=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if((dr||dc)&&rr>=0&&cc>=0&&rr<MAP.ROWS&&cc<MAP.COLS){const j=rr*MAP.COLS+cc;if(hexDist(i,j)===1&&k<6)MAP.nbr[i*6+k++]=j;}}}',
    cut('/* ── gold (2026-12-06',"if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GOLD=")].join('\n')+
    '\nthis.GD={GD_N,GD_LIFE,GD_REACH,GD_EPOCH,GD_HILLS};this.RR={RARE,RARE_INFO,RARE_FN,isRare,qtyName};',ctx);
  return ctx;
}
const MAPA=makeMap(7),G=load(MAPA);vm.runInContext('Date.now=()=>'+NOW,G);
/* the nation holds the hexes in `held` (index 0 on the map), and has cities [{c, b}] */
const terr=(held)=>{const owner=new Int32Array(MAPA.N).fill(-1);for(const c of held)owner[c]=0;return {owner,byId:{me:0},list:[{n:null}]};};
const nation=(cities,o={})=>Object.assign({me:1,name:'Aurum',s:{},cities:cities.map((x,i)=>({id:'c'+i,nm:'City '+i,c:x.c,b:x.b||[]}))},o);

test('twelve deposits at every moment, each 12 to 30 days long, never on water, and the same every time',()=>{
  assert.equal(G.GD.GD_N,12);deq(G.GD.GD_LIFE,[12,30]);assert.equal(G.GD.GD_EPOCH,EPOCH);
  for(let t=EPOCH;t<EPOCH+400*DAY;t+=DAY*1.37){
    const D=G.goldDeposits(t);assert.equal(D.length,12,'twelve at '+new Date(t).toISOString());
    assert.equal(new Set(D.map(d=>d.c)).size,12,'no two on one hex');
    for(const d of D){assert.ok(MAPA.T[d.c]>=2,'on land');assert.ok(d.a<=t&&t<d.e);const l=d.e-d.a;assert.ok(l>=12*DAY&&l<=30*DAY,String(l/DAY));}
  }
  for(let k=0;k<12;k++)assert.ok(G.gdStart(k)<=EPOCH,'every lane has begun by the day gold came');
  deq(G.goldDeposits(NOW),load(MAPA).goldDeposits(NOW),'worked out afresh, the same');
  assert.notDeepEqual(plain(G.goldDeposits(NOW).map(d=>d.c)),plain(load(MAPA,'saffron').goldDeposits(NOW).map(d=>d.c)),'another region has its own');
  /* at the start the twelve are part of the way through, so they do not all run out together */
  const ends=G.goldDeposits(EPOCH).map(d=>d.e);assert.ok(Math.max(...ends)-Math.min(...ends)>5*DAY);
});

test('a deposit that runs out is followed at once by the next in its lane, somewhere else',()=>{
  for(let k=0;k<12;k++){let d=G.gdLaneAt(k,EPOCH),moved=0;
    for(let i=0;i<12;i++){const nx=G.gdLaneAt(k,d.e);assert.equal(nx.g,d.g+1);assert.equal(nx.a,d.e,'no gap');assert.equal(G.gdLaneAt(k,d.e-1).id,d.id);if(nx.c!==d.c)moved++;d=nx;}
    assert.ok(moved>=10,'it moves');}
  assert.equal(G.gdLaneAt(0,G.gdStart(0)-1),null,'nothing before the lane began');
});

test('hills and mountains are three times as likely as flat land',()=>{
  const L=G.gdLanes().L,all=L.flat();let flat=0,hill=0;for(let c=0;c<MAPA.N;c++){if(MAPA.T[c]===2)flat++;if(MAPA.T[c]>=3)hill++;}
  assert.equal(all.length,flat+3*hill);
  for(let k=0;k<12;k++)for(const c of L[k])assert.equal(L.findIndex(x=>x.includes(c)),k,'a hex belongs to one lane');
  let dh=0,n=0;for(let k=0;k<12;k++)for(let g=0;g<60;g++){const d=G.gdLaneAt(k,EPOCH+g*13*DAY);n++;if(MAPA.T[d.c]>=3)dh++;}
  assert.ok(dh/n>hill/(flat+hill)+0.15,`deposits on hills ${(dh/n).toFixed(2)}, hills of the land ${(hill/(flat+hill)).toFixed(2)}`);
});

test('the Gold Mine: the owner’s price, each upgrade twice the one before, 1 bar a day and one more a block',()=>{
  const B=G.BUILDINGS.goldmine;assert.equal(B.n,'Gold Mine');assert.equal(B.need,'gold');assert.equal(B.ugx,1);assert.equal(B.h,12);
  deq(G.bCost(null,'goldmine'),{food:2000,timber:1000,goods:500},'after the 20% on food and timber');
  deq(G.bCost({cabK:0.85},'goldmine'),{food:1700,timber:850,goods:425},'a cabinet’s discount, as for any building');
  deq([1,2,3,4,5].map(u=>G.cxUpList('goldmine',u,0,1)),[1,2,3,4,5].map(u=>({food:2000*2**u,timber:1000*2**u,goods:500*2**u})),'no iron in place of timber');
  deq(G.cxUpQuote({cabK:0.85},{},'goldmine',3,1).cost,{food:13600,timber:6800,goods:3400});assert.equal(G.cxUpQuote(null,{},'goldmine',1,1).hours,6,'the hours as for any building');
  deq(G.cxUpQuote(null,{},'farm',1,1).cost,{timber:1},'other buildings as before');deq(G.cxUpList('farm',1,0,1),{timber:1});
  deq([0,1,2,3,4,5].map(g=>G.nbUgLine('goldmine',g)),['1 gold bar a day','2 gold bars a day','3 gold bars a day','4 gold bars a day','5 gold bars a day','6 gold bars a day']);
  assert.equal(G.nbUgLine('farm',1),'base');
  assert.match(G.NEED_TXT.gold,/within 4 hexes of the city, on land you hold/);
});

/* a deposit at NOW with a city 2 hexes from it */
const D0=G.goldDeposits(NOW).find(d=>MAPA.nbr[d.c*6+5]>=0&&MAPA.T[MAPA.nbr[d.c*6+5]]>=2&&G.gdNear(d.c,NOW).length===1);
const ring=(c,r)=>G.fsBall(MAPA.nbr,c,r).filter(([,k])=>k===r).map(([j])=>j).filter(j=>MAPA.T[j]>=2);
const CITY=ring(D0.c,2)[0];

test('a city reaches the deposits within 4 hexes, nearest first, and its mine works the one it was ordered for',()=>{
  assert.ok(D0&&CITY>=0);
  const near=G.gdNear(CITY,NOW);assert.equal(near[0][0].id,D0.id);assert.equal(near[0][1],2);
  for(const [d,k] of near)assert.ok(k<=4&&G.hexDist(CITY,d.c)<=4);
  const far=ring(D0.c,5)[0];if(far>=0)assert.ok(!G.gdNear(far,NOW).some(([d])=>d.id===D0.id),'5 hexes is out of reach');
  const c={c:CITY},b={k:'goldmine',s:NOW-DAY,d:NOW-DAY/2};
  assert.equal(G.gdOfMine(c,b).id,D0.id);
  assert.notEqual((G.gdOfMine(c,{...b,s:D0.a-1})||{}).id,D0.id,'ordered before the deposit appeared: not this one');
});

test('what a mine digs: from when it was finished to when its deposit runs out, at its blocks of the moment, while the land is held',()=>{
  const T=terr([CITY,D0.c]),start=Math.max(D0.a+DAY,NOW-4*DAY);
  const b={k:'goldmine',s:start-12*36e5,d:start},n=nation([{c:CITY,b:[b]}]);
  const near=(x,y,m)=>assert.ok(Math.abs(x-y)<1e-6,`${m}: ${x} against ${y}`);
  near(G.gdDug(n,start-DAY,start+2*DAY,T,0),2,'nothing before it is finished, then a bar a day');
  b.uu={u:1,s:start+DAY-6*36e5,d:start+DAY};
  near(G.gdDug(n,start,start+3*DAY,T,0),1+2+2,'two a day once its first block is fitted');
  near(G.gdDug(n,D0.e-DAY,D0.e+5*DAY,T,0),2,'and nothing after its deposit runs out');
  near(G.gdDug(n,start,start+DAY,terr([CITY]),0),0,'nothing while the deposit’s hex is not held');
  near(G.gdDug(n,start,start+DAY,terr([D0.c]),0),0,'nor while the city is not held');
  near(G.gdDug(n,start,start+DAY,T,undefined),0,'nor for a nation not on the map');
  near(G.gdDug({...n,npc:1},start,start+DAY,T,0),0,'computer nations dig none');
  const st=s=>G.gdState(n.cities[0],b,s,T,0).st;
  assert.equal(st(start-1),'build');assert.equal(st(start+DAY/2),'dig');assert.equal(st(D0.e),'out');
  assert.equal(G.gdState(n.cities[0],b,start+2*DAY,T,0).r,2);
  assert.equal(G.gdState(n.cities[0],b,start+DAY/2,terr([CITY]),0).st,'lost');
});

test('every save banks the bars dug since the last, from the record as it was, and counts nothing twice',()=>{
  const hook=G.COMMIT_HOOKS[0],start=Math.max(D0.a+DAY,NOW-4*DAY);G.TERR=terr([CITY,D0.c]);
  const save=(old,n,now)=>{assert.equal(hook(n,old,now).length,0);return n;};
  /* no gold and no mine: nothing written */
  const plainN=nation([{c:CITY,b:[]}]);save(plainN,plainN,start);assert.equal(plainN.au,undefined);
  /* ordering a mine starts the count at nought */
  const m0=nation([{c:CITY,b:[]}]),m1=nation([{c:CITY,b:[{k:'goldmine',s:start-12*36e5,d:start}]}]);save(m0,m1,start-12*36e5);deq(m1.au,{v:0,t:start-12*36e5});
  /* two days on: two bars */
  const m2=structuredClone(m1);save(m1,m2,start+2*DAY);deq(m2.au,{v:2,t:start+2*DAY});
  /* saved again a moment later: no more than the moment's share */
  const m3=structuredClone(m2);save(m2,m3,start+2*DAY+36e5);assert.ok(Math.abs(m3.au.v-(2+1/24))<1e-3);
  /* dismantled in this save: the bars up to now still count, then no more */
  const m4=structuredClone(m3);m4.cities[0].b=[];save(m3,m4,start+3*DAY);assert.ok(Math.abs(m4.au.v-3)<1e-3,String(m4.au.v));
  const m5=structuredClone(m4);save(m4,m5,start+5*DAY);assert.ok(Math.abs(m5.au.v-3)<1e-3,'the gold stays, with no mine to add to it');
  assert.ok(Math.abs(G.goldNow(m5,start+9*DAY)-3)<1e-3);
  /* goldNow counts what the mines have dug since the last save */
  G.S.nation=m3;assert.ok(Math.abs(G.goldNow(m3,start+2*DAY+36e5+DAY)-(3+1/24))<1e-3);assert.equal(G.goldRate(m3,start+3*DAY),1);
});

test('gold is the first rare good: a change asked of a save is laid on once, after the bars are banked, never below nothing',()=>{
  const hook=G.COMMIT_HOOKS[0],start=Math.max(D0.a+DAY,NOW-4*DAY);G.TERR=terr([CITY,D0.c]);
  deq(G.RR.RARE,['gold']);assert.ok(G.RR.isRare('gold')&&!G.RR.isRare('food'));assert.equal(G.RR.RARE_FN.gold.now,G.goldNow);
  assert.equal(G.RR.qtyName(1,'gold'),'1 gold bar');assert.equal(G.RR.qtyName(5,'gold'),'5 gold bars');assert.equal(G.RR.qtyName(20,'food'),'20 food');
  /* no mine: 10 bars, 4 reserved for the market */
  const a0=nation([{c:CITY,b:[]}],{au:{v:10,t:start}}),a1=structuredClone(a0);G.rareAdd(a1,'gold',-4);
  assert.equal(G.rareNow(a1,'gold',start+DAY),6,'what is waiting for the save already counts');
  hook(a1,a0,start+DAY);deq(a1.au,{v:6,t:start+DAY});assert.equal(a1._rare,undefined,'and is gone once laid on');
  const a2=structuredClone(a1);hook(a2,a1,start+2*DAY);deq(a2.au,{v:6,t:start+2*DAY},'not laid on twice');
  const a3=structuredClone(a2);G.rareAdd(a3,'gold',-100);hook(a3,a2,start+3*DAY);assert.equal(a3.au.v,0,'never below nothing');
  /* a nation that never had gold is paid some by the market */
  const b0=nation([{c:CITY,b:[]}]),b1=structuredClone(b0);G.rareAdd(b1,'gold',3);hook(b1,b0,start);deq(b1.au,{v:3,t:start});
  /* a digging mine: the day's bar, then the change */
  const m=[{k:'goldmine',s:start-12*36e5,d:start}],c0=nation([{c:CITY,b:m}],{au:{v:5,t:start}}),c1=structuredClone(c0);G.rareAdd(c1,'gold',2);G.rareAdd(c1,'gold',-1);
  hook(c1,c0,start+DAY);assert.ok(Math.abs(c1.au.v-(5+1+1))<1e-6,String(c1.au.v));
  /* nothing asked of a good that is not a rare one */
  const d0={};G.rareAdd(d0,'food',5);G.rareAdd(d0,'gold',NaN);G.rareAdd(d0,'gold',0);assert.equal(d0._rare,undefined);assert.equal(G.rareTake(d0,'gold'),0);
  G.TERR=undefined;
});

test('every stockpile bar has a small square for gold, which opens a card of its own',()=>{
  const start=Math.max(D0.a+DAY,NOW-4*DAY);G.TERR=terr([CITY,D0.c]);
  const n=nation([{c:CITY,b:[{k:'goldmine',s:start-12*36e5,d:start}]}],{loc:CITY,au:{v:7,t:NOW}});G.S.nation=n;
  const h=G.c3Strip(n,NOW),row=h.slice(h.indexOf('<div class="stk-row'),h.indexOf('</div>'));
  assert.match(row,/^<div class="stk-row stk-has-r"><button>food<\/button><span class="stk-rare" role="group" aria-label="Rare goods"><button type="button" class="stk-sq stk-gold" data-act="res-bd" data-r="gold"/,'beside the five, inside their row');
  assert.match(row,/<b data-live="rare" data-r="gold">7<\/b><span class="stk-sq-l">Gold<\/span>/);assert.match(h,/<div class="gb-why"><\/div>$/,'the rest of the bar untouched');
  assert.match(row,/title="Gold: 7 bars, \+1 a day\. No storage limit\. See more"/);
  assert.equal(G.c3Strip({...n,npc:1},NOW),'<div class="stk-strip"><div class="stk-row"><button>food</button></div></div><div class="gb-why"></div>','none for a computer nation');
  assert.ok(!/stk-sq/.test(G.c3Strip({...n,loc:null},NOW)),'nor before settling');
  assert.match(G.cxStockSlim(n,NOW),/^<div><span class="cx-ss-rare"><span class="gd-sep" aria-hidden="true"><\/span><button type="button" class="cx-ss-r cx-ss-sq stk-gold" data-act="res-bd" data-r="gold"[^>]*>.*<b data-live="rare" data-r="gold">7<\/b><small>\+1\/day<\/small><\/button><\/span><\/div>$/);
  assert.match(G.cxMiniStock(n),/^<div class="cx-mini"><span class="gd-sep" aria-hidden="true"><\/span><button type="button" class="cx-mn cx-mn-sq stk-gold" data-act="res-bd" data-r="gold"/);
  const fresh=nation([{c:CITY,b:[]}],{loc:CITY});assert.match(G.c3Strip(fresh,NOW),/data-r="gold">0<\/b>/,'shown with none yet, so gold is there to be found');
  /* the card */
  assert.equal(G.rbdHTML(n,'food'),'base');
  const card=G.rbdHTML({...n,mkr:[{id:'x',resource:'gold',amount:2}]},'gold');
  assert.match(card,/<b>7<\/b> bars held, with no storage limit, gaining <b>1<\/b> a day\. 2 more bars reserved at the nation market\./);
  assert.match(card,/<h3 class="rbd-sec">Gold Mines<\/h3><table class="rbd-t"><tr><td>City 0<\/td><td>\+1 a day, \d+ h left<\/td><\/tr>/);
  assert.match(card,/data-act="rare-mk" data-r="gold">Trade gold at the nation market<\/button>/);assert.match(card,/data-dl="sel:help:#help-gold"/);
  assert.match(G.rbdHTML(fresh,'gold'),/No Gold Mine yet\./);
  assert.equal(G.rbdShow('food'),'base','the five keep their own card');
  G.S.nation=null;G.TERR=undefined;
});

test('the saved gold is cleaned when a record is read',()=>{
  const norm=G.NORM_HOOKS[0],r=d=>{const n={};norm(n,d);return n.au;};
  deq(r({au:{v:12.5,t:NOW}}),{v:12.5,t:NOW});
  for(const bad of [{au:{v:-1,t:NOW}},{au:{v:'x',t:NOW}},{au:[1,2]},{au:{v:3}},{au:null},{}])assert.equal(r(bad),undefined,JSON.stringify(bad));
  assert.equal(r({au:{v:5e9,t:NOW}}).v,1e6,'never more than the most a record holds');
  assert.equal(r({au:{v:1,t:NOW+30*DAY}}).t,NOW+DAY,'a time in the future is brought back');
});

test('a city with no deposit in reach, or one on land it does not hold, is told why; a spent mine rings the bell',()=>{
  G.TERR={...terr([CITY]),list:[{n:{name:'Aurum'}}]};
  const ct={id:'c0',c:CITY,tT:G.TERR,done:[],prog:[]},n=nation([{c:CITY,b:[]}]);
  assert.match(G.gdNeedWhy(n,ct,NOW),/lies on land nobody holds: hold its hex to mine it/);
  G.TERR=terr([CITY,D0.c]);assert.equal(G.gdNeedWhy(n,{...ct,tT:G.TERR},NOW),'');
  const other=nation([{c:CITY,b:[]},{c:ring(D0.c,1)[0],b:[{k:'goldmine',s:NOW-DAY,d:NOW-DAY/2}]}]);
  deq(G.gdNeedWhy(other,{...ct,tT:G.TERR},NOW),{have:'The Gold Mine in City 1 already works this deposit.'});
  const lone=G.fsBall(MAPA.nbr,0,0).length&&[...Array(MAPA.N).keys()].find(c=>MAPA.T[c]>=2&&!G.gdNear(c,NOW).length);
  assert.match(G.gdNeedWhy(n,{...ct,c:lone,tT:G.TERR},NOW),/^Needs a gold deposit within 4 hexes of the city, on land you hold\. The nearest deposit is \d+ hexes away\.$/);
  /* the bell, once the deposit has run out */
  const spent=nation([{c:CITY,b:[{k:'goldmine',s:NOW-DAY,d:NOW-DAY/2}]}]);G.S.nation=spent;
  deq(G.gdBell(spent,NOW),[]);
  const bell=G.gdBell(spent,D0.e+1);assert.equal(bell.length,1);assert.equal(bell[0].k,'gold');assert.equal(bell[0].cx,'c0');
  assert.match(bell[0].txt,/^The gold deposit by City 0 has run out, and its Gold Mine stands idle\. Dismantle it to free the block; nothing comes back\.$/);
  assert.equal(G.notifItems(D0.e+1).pin.length,1,'pinned in the bell');
  assert.equal(G.cxUpProblem(spent,{rec:spent.cities[0]},'goldmine',{},D0.e+1),'Its gold deposit has run out: dismantle it instead.');
  assert.equal(G.cxLvBits({rec:spent.cities[0]},'goldmine',true,D0.e+1),'','no upgrades offered');assert.equal(G.cxLvBits({rec:spent.cities[0]},'goldmine',true,NOW),'base');
  G.S.nation=null;
});

test('the server knows its hours, the map draws it under the cities, and How to play explains it',()=>{
  const rules=readFileSync(new URL('../functions/build-rules.js',import.meta.url),'utf8');
  assert.match(rules,/"goldmine":12[,}]/,'BQ_B has the Gold Mine’s 12 hours');
  const L=G.MAP_LAYERS.find(l=>l.draw===G.gdGlyphs);assert.equal(L.stage,'screen');deq(L.kinds,['main','visit','found']);
  assert.ok(G.MAP_LEGEND.some(f=>/Gold deposit/.test(f())));assert.ok(G.HELP_EXT.some(h=>h.k==='gold'&&/12 gold deposits/.test(h.body())&&/Trade it with other nations/.test(h.body())));
  assert.equal(G.NOTIF_K.gold,'Bureau of Mines');assert.ok(G.BLD_ICO.goldmine&&G.DC_GLYPH.goldmine&&G.STK_ICON.gold);
  assert.match(source,/NORM_HOOKS\.push\(\(n,d\)=>\{const a=d&&d\.au;/,'the gold survives a reload');
});
