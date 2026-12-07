// Three more city buildings (2026-12-06): the Aqueduct (a river or a lake within 3 hexes; Public Health, growth, and
// irrigation of the Farm Estates' fields), the Temple or the Philosophers' Hall (a city has one or the other; the
// nation's first five Temples raise Religiousness), and the Conservatory (one per nation; it opens the Anthem Studio's
// six Conservatory styles, one with the building and one with each upgrade, and premieres an adopted anthem in the
// region's chat). The game's own code, evaluated on a small made-up map.
// Run with: npm run test:fx
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const rules=readFileSync(new URL('../functions/build-rules.js',import.meta.url),'utf8');
const E=createRequire(import.meta.url)('../src/anthem.js');
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const line=start=>{const a=source.indexOf(start);assert(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a)+1);};
const DAY=864e5,NOW=Date.UTC(2026,11,20,12);
const plain=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),deq=(a,b,m)=>assert.deepEqual(plain(a),plain(b),m);

/* a made-up map, 30 × 24 hexes in the game's offset rows, all land; LAKES and the river (RIV) are set by each test */
const COLS=30,ROWS=24,N=COLS*ROWS;
const cell=(r,c)=>r*COLS+c;
function load(){
  const ctx={DAY,REG:{id:'meridian'},MAP:{COLS,ROWS,N,T:new Uint8Array(N).fill(2)},BUILDINGS:{},NEED_TXT:{},DC_GLYPH:{},HELP_EXT:[],S:{nation:null},window:{},
    MILESTONES:[6,7,8.5,10,12.5,15].map(p=>({p,b:['old']})),LAKES:new Set(),RIV:null,
    clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),fmtAmt:v=>String(Math.round(v*10)/10),
    fmtDate:t=>new Date(t).toISOString().slice(0,10),fmtTime:t=>new Date(t).toISOString().slice(11,16),flagSVG:(f,l)=>`<svg aria-label="${l}"></svg>`,
    myId:()=>'me',cityList:n=>(n&&n.cities)||[],cityLabel:(n,c)=>c.nm,c3UseMarker:()=>false,fsWhales:()=>[],setTimeout:()=>0,toast:()=>{},
    applyEffects:(n,e)=>{for(const k in e)n.s[k]=(n.s[k]||0)+e[k];},
    CX_UG_MAX:5,AN_NM:E.NAMES,AN_VER:1,RGC_SHOW:60,RGC:{goto:''},AN_I:{play:'<i>p</i>',pause:'<i>q</i>'},
    /* stand-ins for what the section wraps */
    bldProblemX:()=>({k:'base'}),cxfCould:()=>true,nbCity:a=>{a.base=(a.base||0)+1;},bldEffectsX:()=>['base'],nbUgLine:()=>'base',rgcLine:()=>'base',
    gmChatMix:l=>l,bldGain:()=>({lm:1,mk:1,res:[],up:[],x:[],sx:[]}),dspSig:()=>'sig',
    /* the Conservatory, as each test sets it: does it work, and its best upgrades */
    CV:{has:false,ug:0},NATS:[],ANS:{}};
  ctx.isLake=c=>ctx.LAKES.has(c);
  ctx.RIVERS=()=>ctx.RIV;
  ctx.nbWorks=(n,k)=>k==='conserv'&&ctx.CV.has;ctx.nbUg=(n,k)=>k==='conserv'?ctx.CV.ug:0;
  ctx.allNations=()=>ctx.NATS;ctx.findNation=id=>ctx.NATS.find(x=>x.id===id);
  ctx.anOf=n=>n&&n.anth||null;ctx.anClean=a=>a?{nm:a.nm,v:a.v||1,st:a.st}:null;
  ctx.bldLandYield=(ct,r)=>r==='food'?ct.land||0:0;
  vm.createContext(ctx);
  vm.runInContext([line('function hexDist('),'const ringMemo=new Map();',cut('function ringCells(c,R){','\nfunction cityList('),
    /* the map's neighbours, as the game keeps them: six a hex, -1 off the edge */
    'MAP.nbr=new Int32Array(MAP.N*6).fill(-1);for(let i=0;i<MAP.N;i++){const r=Math.floor(i/MAP.COLS),c=i%MAP.COLS;let k=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if((dr||dc)&&rr>=0&&cc>=0&&rr<MAP.ROWS&&cc<MAP.COLS){const j=rr*MAP.COLS+cc;if(hexDist(i,j)===1&&k<6)MAP.nbr[i*6+k++]=j;}}}',
    line('function pendingCompletions('),cut('function syncBuildings(n,now){','\nfunction slotsOf('),line('const nbPol='),
    cut("/* the Conservatory's six styles (city buildings",'\nconst anClub='),
    cut('/* ───────── three more buildings (6 December 2026)',"if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CB3=")].join('\n')+
    '\nthis.K={CB3_WATER,CB3_IRRIGATE,CB3_RELIG,CB3_PREM_DAYS,AN_CV,AN_CV_UG,CB3_WM};',ctx);
  vm.runInContext('Date.now=()=>'+NOW,ctx);
  return ctx;
}
const G=load();
/* a city record as the game's territory pass makes it (done, prog, dist, ug), on a hex */
const city=(c,done=[],o={})=>Object.assign({id:'c'+c,c,nm:'City '+c,done,prog:[],dist:[c],ug:{},mk:1},o);

test('four buildings, their costs, hours and effects, where they unlock, and the server knows their hours',()=>{
  const B=G.BUILDINGS;
  for(const k of ['aqueduct','temple','philo','conserv']){
    assert.ok(B[k]&&B[k].n&&B[k].d&&B[k].q&&B[k].cost&&B[k].h>0,k);assert.equal(B[k].c,'soc',k);
    assert.ok(G.DC_GLYPH[B[k].icon]&&typeof G.DC_GLYPH[B[k].icon].f==='function',k+' has a drawing');
    const calls=[];G.DC_GLYPH[B[k].icon].f(new Proxy({},{get:(t,m)=>(...a)=>calls.push(m)}),0);assert.ok(calls.length>=5,k+' is drawn in the skyline');
    assert.match(rules,new RegExp(`"${k}":${B[k].h}[,}]`),'BQ_B has its hours');
    assert.match(cut('BLD_ICO={','\n};'),new RegExp(`\\n  ${k}:'<path `),k+' has an icon');
  }
  assert.equal(B.aqueduct.need,'water');assert.match(G.NEED_TXT.water,/river or a lake within 3 hexes/);
  deq(B.aqueduct.once,{health:3});assert.equal(B.aqueduct.growth,0.05);assert.equal(B.aqueduct.up,undefined,'nothing to run it');
  deq(B.temple.once,{happy:1});assert.equal(B.temple.prosper,0.01);
  deq(B.philo.once,{culture:2,edu:1,civil:1});deq(B.philo.res,{goods:[0,1]});assert.equal(B.philo.n,'Philosophers’ Hall');
  deq(B.conserv.once,{culture:3,happy:1,tour:1});assert.equal(B.conserv.one,1);assert.equal(B.conserv.ugx,1,'its upgrades open styles');
  const at=p=>G.MILESTONES.find(m=>m.p===p).b;
  deq(at(7),['old','temple','philo']);deq(at(8.5),['old','aqueduct']);deq(at(12.5),['old','conserv']);
  assert.ok(G.HELP_EXT.some(h=>h.k==='cb3'&&/Conservatory/.test(h.body())),'How to play explains them');
  assert.match(source,/"Aqueduct":"Aqueduc","Philosophers’ Hall":"Maison des philosophes","Conservatory":"Conservatoire"/);
});

test('the Aqueduct needs a river or a lake within 3 hexes of the city',()=>{
  const c=cell(12,12);G.K.CB3_WM.clear();G.LAKES=new Set();G.RIV={at:new Map(),lake:new Set()};
  assert.equal(G.cb3Water(c),false,'nothing near');
  G.K.CB3_WM.clear();G.RIV={at:new Map([[cell(12,15),0]]),lake:new Set()};assert.equal(G.cb3Water(c),true,'a river 3 hexes off');
  G.K.CB3_WM.clear();G.RIV={at:new Map([[cell(12,16),0]]),lake:new Set()};assert.equal(G.cb3Water(c),false,'4 hexes is too far');
  G.K.CB3_WM.clear();G.RIV={at:new Map(),lake:new Set([cell(11,12)])};assert.equal(G.cb3Water(c),true,'a lake of the river network');
  G.K.CB3_WM.clear();G.RIV={at:new Map(),lake:new Set()};G.LAKES=new Set([cell(14,13)]);assert.equal(G.cb3Water(c),true,'a lake of the map');
  /* the answer is kept for the region and the hex, once the rivers are known; without them, nothing is kept */
  G.LAKES=new Set();assert.equal(G.cb3Water(c),true,'kept');G.REG.id='other';assert.equal(G.cb3Water(c),false,'another region asks afresh');G.REG.id='meridian';
  G.K.CB3_WM.clear();G.RIV=null;G.LAKES=new Set([cell(12,13)]);assert.equal(G.cb3Water(c),true);assert.equal(G.K.CB3_WM.size,0,'nothing kept without the rivers');
  G.LAKES=new Set();G.RIV={at:new Map(),lake:new Set()};assert.equal(G.cb3Water(c),false);
  assert.equal(G.cb3Water(-1),false);assert.equal(G.cb3Water(N),false);
  /* what the build menu and the gaps say */
  G.K.CB3_WM.clear();const dry=city(c);
  deq(G.bldProblemX(null,dry,'aqueduct'),{k:'need',t:G.NEED_TXT.water});assert.equal(G.cxfCould(null,dry,'aqueduct'),false);
  G.K.CB3_WM.clear();G.RIV={at:new Map([[cell(12,14),0]]),lake:new Set()};
  deq(G.bldProblemX(null,dry,'aqueduct'),{k:'base'},'with water, the usual rules');assert.equal(G.cxfCould(null,dry,'aqueduct'),true);
  G.K.CB3_WM.clear();G.RIV={at:new Map(),lake:new Set()};
  deq(G.bldProblemX(null,city(c,['aqueduct']),'aqueduct'),{k:'base'},'one already built is never asked about water again');
  deq(G.bldProblemX(null,dry,'farm'),{k:'base'});
});

test('a city has a Temple or a Philosophers’ Hall, never both',()=>{
  const withT=city(cell(5,5),['temple']),building=city(cell(5,5),[],{prog:[{k:'philo'}]});
  const p=G.bldProblemX(null,withT,'philo');assert.equal(p.k,'have');assert.match(p.t,/^City \d+ has a Temple: a city keeps one or the other\.$/);
  assert.match(G.bldProblemX(null,building,'temple').t,/has a Philosophers’ Hall/,'one being built counts');
  deq(G.bldProblemX(null,withT,'temple'),{k:'base'},'its own Temple: the usual rules');
  deq(G.bldProblemX(null,city(cell(5,5)),'temple'),{k:'base'});
  assert.equal(G.cxfCould(null,withT,'philo'),false);assert.equal(G.cxfCould(null,building,'temple'),false);assert.equal(G.cxfCould(null,city(cell(5,5)),'philo'),true);
});

test('the nation’s first five Temples raise Religiousness, by 4 under a state religion; the Hall pays its own effects',()=>{
  const T0=NOW-DAY;
  const nat=(n,pol={})=>({s:{},policies:pol,cities:Array.from({length:n},(_,i)=>({id:'c'+i,nm:'C'+i,c:i,b:[{k:'temple',d:T0+i}]}))});
  let n=nat(7);G.syncBuildings(n,NOW);
  assert.equal(n.s.relig,15,'five Temples, 3 each');assert.equal(n.s.happy,7,'every Temple’s Happiness');
  assert.ok(n.cities.every(c=>c.b[0].a===1));assert.equal(n.bonce.length,7);
  G.syncBuildings(n,NOW);assert.equal(n.s.relig,15,'paid once');
  n=nat(2,{stateReligion:true});G.syncBuildings(n,NOW);assert.equal(n.s.relig,8);
  /* Temples finished before count: with five standing, a sixth adds nothing */
  n=nat(5);G.syncBuildings(n,NOW);assert.equal(n.s.relig,15);
  n.cities.push({id:'c9',nm:'C9',c:9,b:[{k:'temple',d:NOW-1}]});G.syncBuildings(n,NOW);assert.equal(n.s.relig,15,'the sixth');assert.equal(n.s.happy,6);
  /* a city that had a Temple once never pays again, rebuilt */
  n=nat(1);G.syncBuildings(n,NOW);n.cities[0].b=[{k:'temple',d:NOW-5}];G.syncBuildings(n,NOW);assert.equal(n.s.relig,3);
  /* one finishing later is paid when it finishes */
  n=nat(1);n.cities[0].b[0].d=NOW+DAY;G.syncBuildings(n,NOW);assert.equal(n.s.relig,undefined);G.syncBuildings(n,NOW+2*DAY);assert.equal(n.s.relig,3);
  n={s:{},policies:{},cities:[{id:'a',nm:'A',c:1,b:[{k:'philo',d:T0},{k:'aqueduct',d:T0},{k:'conserv',d:T0}]}]};G.syncBuildings(n,NOW);
  deq(n.s,{culture:5,edu:1,civil:1,health:3,happy:1,tour:1});
});

test('an Aqueduct with Farm Estates irrigates the fields: food from the land +30%',()=>{
  const run=(done,land,mk=1,ug={})=>{const a={add:{food:0},nbUg:undefined};G.nbCity(a,city(1,done,{mk,ug}),null,r=>r==='food'?land:0);return a;};
  let a=run(['aqueduct','farm'],20);assert.equal(a.base,1,'the game’s own still runs');assert.ok(Math.abs(a.add.food-6)<1e-9);assert.ok(Math.abs(a.cb3Irr-6)<1e-9);
  assert.ok(Math.abs(run(['aqueduct','farm'],20,1.5).add.food-9)<1e-9,'the city’s mood multiplier');
  assert.equal(run(['aqueduct'],20).add.food,0,'no fields to water');assert.equal(run(['farm'],20).add.food,0);assert.equal(run(['aqueduct','farm'],0).cb3Irr,undefined);
  deq(G.bldEffectsX({cb3Irr:6.04}),['base','aqueducts irrigate 6 more food a day']);deq(G.bldEffectsX({}),['base']);
  /* its row: the food it brings, or what it would bring */
  let g=G.bldGain(city(1,['aqueduct','farm'],{land:15}),'aqueduct');deq(g.res,[{r:'food',m:0,f:0,land:0,v:4.5}]);assert.match(g.sx[0],/^\+4\.5 food from the irrigated fields/);
  g=G.bldGain(city(1,['farm'],{land:15}),'aqueduct');assert.equal(g.res[0].v,4.5,'before it is built too');
  g=G.bldGain(city(1,['aqueduct'],{land:15}),'aqueduct');deq(g.res,[]);assert.match(g.x[0].t,/with Farm Estates in the city, it would irrigate/);
  g=G.bldGain(city(1,['farm'],{land:15}),'farm');deq(g.res,[],'other buildings untouched');
});

test('the Conservatory: the best upgrades held, and each opens one more style',()=>{
  const a={add:{food:0}};
  G.nbCity(a,city(1,['conserv'],{ug:{conserv:2}}),null,()=>0);G.nbCity(a,city(2,['conserv'],{ug:{conserv:1}}),null,()=>0);assert.equal(a.nbUg.conserv,2,'the best');
  G.nbCity(a,city(3,['conserv'],{ug:{conserv:9}}),null,()=>0);assert.equal(a.nbUg.conserv,5,'at most five');
  const b={add:{food:0}};G.nbCity(b,city(1,['conserv']),null,()=>0);assert.equal(b.nbUg.conserv,0,'with none, it still opens Baroque');
  assert.equal(G.nbUgLine('conserv',1),'opens Sea shanty in the Anthem Studio (2 of 6 Conservatory styles)');
  assert.equal(G.nbUgLine('conserv',4),'opens Big band in the Anthem Studio (5 of 6 Conservatory styles)');
  assert.equal(G.nbUgLine('conserv',5),'all 6 Conservatory styles open in the Anthem Studio, Tango the last');
  assert.equal(G.nbUgLine('diplo',2),'base');
  assert.match(source,/k==='diplo'\|\|k==='conserv'\)&&built&&ct\.ug&&ct\.ug\[k\]\)xs\.push\(\{t:nbUgLine/,'its row says what its upgrades opened');
});

test('the Anthem Studio’s Conservatory styles open with the building and its upgrades',()=>{
  deq(G.K.AN_CV,E.STYLES.slice(14,20),'the composer’s six after the older styles, before the third edition’s');deq(G.K.AN_CV,['baroque','shanty','lullaby','opera','bigband','tango']);
  const ug=[...cut('const CX_UG=[','];').matchAll(/c:'(\w+)'/g)].map(m=>m[1]);deq(G.K.AN_CV_UG,ug,'the upgrades’ colours');
  const n={};
  G.CV={has:false,ug:0};
  assert.equal(G.anCvWhy('baroque',n),'Baroque opens with a Conservatory');
  assert.equal(G.anCvWhy('opera',n),'Opera opens with a Conservatory and its blue upgrade');
  assert.equal(G.anCvWhy('orchestral',n),'','the other styles are never closed');
  G.CV={has:true,ug:0};
  assert.equal(G.anCvWhy('baroque',n),'');assert.equal(G.anCvWhy('shanty',n),'Sea shanty opens with your Conservatory’s grey upgrade');
  G.CV={has:true,ug:3};
  deq(G.K.AN_CV.map(s=>!G.anCvWhy(s,n)),[true,true,true,true,false,false]);
  assert.equal(G.anCvWhy('tango',n),'Tango opens with your Conservatory’s gold upgrade');
  G.CV={has:true,ug:5};assert.ok(G.K.AN_CV.every(s=>!G.anCvWhy(s,n)));
  G.CV={has:false,ug:0};
  /* the Studio: a lock on the closed styles, and nothing saved or adopted in one, unless it is the anthem adopted already */
  const st=cut('function anSeg(','\n/* the band the style suggests');assert.match(st,/cv=f==='st'\?anCvWhy\(v\):''/);assert.match(st,/class="an-cl an-cv"/);
  const ft=cut('function anFootH(','\n/* what a control is');assert.match(ft,/cvb=!!cvw&&!\(a&&anMusic\(c\)===anMusic\(anClean\(a\)\)\)/);assert.match(ft,/to keep it, choose another style/);
  assert.equal((ft.match(/\|\|cvb\?' disabled'/g)||[]).length,2,'both buttons');
  assert.match(cut('function anSaveDraft(','\nfunction anAdopt('),/const w=anCvWhy\(c\.st,n\);if\(w&&!\(a&&anMusic/);
  assert.match(cut('function anAdopt(','\nfunction anRetire('),/const w=anCvWhy\(c\.st,n\);if\(w&&!keep\)/);
  assert.match(cut('function anRandAll(','\nfunction anSaveDraft('),/&&!anCvWhy\(s,n\)\)/,'Surprise me picks only open styles');
});

test('a Conservatory premieres its nation’s adopted anthem in the region’s chat, for three days',()=>{
  const nat=(id,o)=>({id,n:Object.assign({name:'Land '+id,flag:{},cities:[]},o)});
  const done=(d,k='conserv')=>[{id:'c',nm:'C',c:1,b:[{k,d}]}];
  G.NATS=[
    nat('a',{cities:done(NOW-2*DAY),anth:{nm:'Rise, Aurum',st:'opera',at:NOW-5*DAY}}),            /* built after adopting: at the building */
    nat('b',{cities:done(NOW-6*DAY),anth:{nm:'Hymn of B',st:'folk',at:NOW-DAY}}),                 /* adopted after building: at the anthem */
    nat('c',{cities:done(NOW-4*DAY),anth:{nm:'Old',st:'folk',at:NOW-5*DAY}}),                     /* too long ago */
    nat('d',{cities:done(NOW-DAY)}),                                                              /* no anthem */
    nat('e',{cities:done(NOW-DAY,'theatre'),anth:{nm:'X',st:'folk',at:NOW-DAY}}),                  /* no Conservatory */
    nat('f',{cities:done(NOW+DAY),anth:{nm:'Soon',st:'folk',at:NOW-DAY}}),                        /* not finished */
    Object.assign(nat('g',{cities:done(NOW-DAY),anth:{nm:'NPC',st:'folk',at:NOW-DAY}}),{npc:true}),
    nat('h',{cities:done(NOW-DAY),anth:{nm:'Newer',st:'folk',v:2,at:NOW-DAY}}),                    /* a newer composer than this page */
    Object.assign(nat('me',{name:'Home',cities:done(NOW-3*3600e3),anth:{nm:'Ours',st:'baroque',at:NOW-9*DAY}}),{me:true})];
  G.dspSig=()=>'s1';
  const L=G.cb3PremLines(NOW);
  deq(L.map(m=>[m.a,m.t,m.an]),[['a',NOW-2*DAY,'Rise, Aurum'],['b',NOW-DAY,'Hymn of B'],['me',NOW-3*3600e3,'Ours']]);
  assert.ok(L.every(m=>m.sys==='prem'&&m.id==='cb3-pm-'+m.a+'-'+m.t));
  assert.equal(G.cb3PremLines(NOW),L,'kept for the minute');G.dspSig=()=>'s2';assert.notEqual(G.cb3PremLines(NOW),L,'drawn afresh when a nation changes');
  /* mixed into the region's lines in time order, never above a full window's first line */
  G.S.nation={name:'Home'};
  const chat=[{id:'x1',t:NOW-3*DAY},{id:'x2',t:NOW-1.5*DAY},{id:'x3',t:NOW-60e3}];
  deq(G.gmChatMix(chat).map(m=>m.id),['x1','cb3-pm-a-'+(NOW-2*DAY),'x2','cb3-pm-b-'+(NOW-DAY),'cb3-pm-me-'+(NOW-3*3600e3),'x3']);
  const full=Array.from({length:60},(_,i)=>({id:'y'+i,t:NOW-1.2*DAY+i*1000}));
  deq(G.gmChatMix(full).filter(m=>m.sys==='prem').map(m=>m.a),['b','me'],'only what falls inside the window');
  deq(G.gmChatMix(G.gmChatMix(chat)).length,6,'mixed twice, still once');
  G.S.nation=null;deq(G.gmChatMix(chat),chat,'not playing: nothing');G.S.nation={name:'Home'};
  /* the line: who, the anthem's title, and a button that plays it */
  const h=G.rgcLine(L[0]);
  assert.match(h,/^<li class="rgc-l rgc-sys cb3-pm" data-id="cb3-pm-a-\d+"><p class="rgc-sh"><span>The Conservatory · Premiere<\/span>/);
  assert.match(h,/The Conservatory of <button type="button" class="linkish rgc-nm" data-act="visit" data-id="a">Land a<\/button> premieres its national anthem, <b>“Rise, Aurum”<\/b>\./);
  assert.match(h,/<button type="button" class="an-pb an-pb-s cb3-pb" data-anp="n:a" data-anp-l="Rise, Aurum, the anthem of Land a" aria-pressed="false" aria-label="Play Rise, Aurum, the anthem of Land a">/);
  assert.match(h,/<svg aria-label="Flag of Land a">/);
  assert.match(G.rgcLine(L[2]),/The Conservatory of <b>Home<\/b> premieres/,'one’s own nation, in bold');
  assert.equal(G.rgcLine({sys:'games'}),'base');assert.equal(G.rgcLine({id:'z'}),'base');
  G.RGC.goto=L[1].id;assert.match(G.rgcLine(L[1]),/cb3-pm flash/);G.RGC.goto='';
  G.NATS=[];G.dspSig=()=>'s3';deq(G.gmChatMix(chat),chat,'no premieres: the lines as they were');
});
