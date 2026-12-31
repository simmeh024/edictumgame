// Tier II for Farm Estates, the Hospital, Housing Estates and the Theatre (2026-12-05): eighteen lines in four tables,
// the Theatre's five upgrades (mood, and Tourism +1 for each new one), the lines that do their own thing (the Grain
// Reserve, the Public Health Institute, the Veterans' Hospital, the Tower Estate, the Garden Suburb, the Housing
// Co-operative, the Newcomers' Quarter, the People's Theatre, the Newsreel Cinema and the Festival Park), what each pays when it opens (once for each one
// standing), computer-run capitals shown at tier II, and the platinum achievement Master of Works with its three
// rewards. The game's own code, evaluated piece by piece.
// Run with: node --test test/civic-tiers.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const line=start=>{const a=source.indexOf(start);assert(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a)+1);};
const DAY=864e5,YEAR_MS=2*DAY,NOW=1_800_000_000_000;
const plain=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),deq=(a,b,m)=>assert.deepEqual(plain(a),plain(b),m);

function load(){
  const ctx={DAY,YEAR_MS,COMMIT_HOOKS:[],NORM_HOOKS:[],UNLOCKS:{},CZ_CHB:{},ACH:[],ACH_BY_ID:{},ACH_BY_U:{},applied:[],window:{},
    clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),fmt0:v=>Math.round(v).toLocaleString('en-US'),cap1:s=>s?s[0].toUpperCase()+s.slice(1):s,
    list:a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1],fmtDate:t=>new Date(t).toISOString().slice(0,10),
    decisions:n=>n.dec||0,cellOf:l=>l==null?-1:l,myId:()=>'me',cityLabel:(n,c)=>c.nm,hexDist:(a,b)=>Math.abs(a-b),
    c3CleanName:s=>s,CX_TRAITS:{},ldrOf:()=>[],ldrWork:()=>[],esc:s=>String(s),
    achM:(x,k,f)=>k in x.m?x.m[k]:(x.m[k]=f()),
    /* stand-ins for what the new section wraps */
    wrPopFx:()=>({m:0.55,l:0.01}),cxMood:()=>({v:60,parts:[[5,'Seat of government']]}),nbUgLine:()=>'',czCharge:k=>'base:'+k,czPatSVG:p=>'base:'+p};
  ctx.applyEffects=(n,e)=>{ctx.applied.push(e);for(const k in e)n.s[k]=(n.s[k]||0)+e[k];};
  vm.createContext(ctx);
  vm.runInContext([
    line('function hash('),line('function bMaterialCost('),line('function paidClean('),
    cut('const BUILDINGS={','/* ── building tiers (2026-11-16)'),
    cut('/* ── building tiers (2026-11-16)','const NEED_TXT='),
    cut('/* the five upgrade blocks','const CX_WALL='),
    cut('/* ug: upgrade blocks filled','function cxWallLv('),line('function cxUpgradable('),
    cut('const BLK_MAX=','/* a city population, in millions'),
    line('function achDef('),line('function achUs('),line('function achTwin('),
    cut('function czSil(','function czCharge('),
    cut('/* ── tier II for Farm Estates','/* ── gold (2026-12-06')
  ].join('\n')+'\nthis.BUILDINGS=BUILDINGS;this.BTIER=BTIER;this.TS_TYPES=TS_TYPES;this.CX_LV=CX_LV;this.NPC_TR=NPC_TR;this.CT2_WW_MAX=CT2_WW_MAX;',ctx);
  return ctx;
}
const G=load();vm.runInContext('Date.now=()=>'+NOW,G);
const bld=(k,o={})=>Object.assign({k,s:NOW-2*DAY,d:NOW-DAY},o);
const t2=(k,ln,ug,o={})=>bld(k,Object.assign({tr:2,ln},ug?{ug}:{},o));
const nation=(cities,o={})=>Object.assign({name:'Corvana',s:{},cities:cities.map((b,i)=>({id:'c'+i,c:10*i,nm:'City '+i,b}))},o);

test('Farm Estates, the Hospital, Housing Estates and the Theatre each have tier II, eighteen lines in all',()=>{
  const want={farm:['Model Farms',['grain','orchard','ranch','fertiliser','stores']],hospital:['General Hospital',['teaching','military','spa','institute']],
    housing:['New Town',['tower','garden','company','coop','welcome']],theatre:['Theatre District',['opera','people','cinema','festival']]};
  let lines=0;
  for(const [k,[nm,ls]] of Object.entries(want)){const T=G.BTIER[k][2];assert.equal(T.n,nm);deq(Object.keys(T.lines),ls);lines+=ls.length;
    assert.equal(T.ug,2);assert.equal(T.uh,1.5);assert.equal(T.h,{farm:12,housing:16}[k]||24);assert.ok(Object.values(T.cost).every(v=>v<=400),'the retool fits a stockpile of 400');
    for(const L of Object.values(T.lines)){assert.ok(L.n&&L.s&&L.d,L.n);assert.match(L.d,/\.$/);if(L.once)assert.ok(L.ow,L.n+' says what it gives when it opens');}}
  assert.equal(lines,18);
  assert.equal(G.BUILDINGS.theatre.ugx,1,'the Theatre takes the five upgrades');assert.ok(G.cxUpgradable('theatre'));
  assert.match(G.BUILDINGS.theatre.d,/Each of its five upgrades lifts the city’s mood by 1 more, and each new one is Tourism \+1\./);
});

test('each line starts near what gold tier I gives',()=>{
  const gold=G.CX_LV[5],B=G.BUILDINGS,H=G.BTIER.hospital[2].lines,O=G.BTIER.housing[2].lines,F=G.BTIER.farm[2].lines,T=G.BTIER.theatre[2].lines;
  assert.equal(H.teaching.growth,Math.round(B.hospital.growth*gold*100)/100,'a University Hospital: a gold Hospital’s growth');
  assert.equal(O.tower.growth,Math.round(B.housing.growth*gold*100)/100,'a Tower Estate: gold Housing Estates’ growth');
  for(const L of Object.values(H))assert.equal(L.mood,11,'a gold Hospital’s mood, 6 and five upgrades');
  for(const ln of ['opera','cinema','festival'])assert.equal(T[ln].mood,15,'a Theatre’s mood with its five upgrades');
  assert.ok(T.people.mood>15);
  for(const L of Object.values(F)){assert.ok(L.res.food[1]>=3,L.n);assert.ok(L.res.food[0]>=B.farm.res.food[0]*gold-1e-9,L.n+' gives at least a gold farm’s share of its land');}
  assert.ok(O.garden.mood>9&&O.tower.mood<9,'parks lift the mood, towers lower it');
  assert.equal(F.fertiliser.mood,-1);deq(F.fertiliser.up,{oil:1});
});

test('what a line does: growth, room and its own fields laid over the building',()=>{
  const t=G.bEff('hospital',2,'teaching');deq([t.n,t.growth,t.mood,t.base,t.tier,t.line],['University Hospital',0.10,11,'Hospital',2,'teaching']);
  assert.equal(G.bEff('hospital',2,'military').xl.warcut,0.25);
  assert.equal(G.bEff('housing',2,'garden').room,6);deq(G.bEff('housing',2,'company').res,{goods:[0,3],iron:[0,1]});
  assert.equal(G.bEff('theatre',2,'opera').growth,0,'a Theatre gives no growth');
  assert.equal(G.bEff('factory',2,'asm').growth,0);assert.equal(G.bEff('farm',2,'ranch').army,0.01);
  assert.equal(G.bEff('farm',1,''),G.BUILDINGS.farm,'tier I is the building itself');
});

test('the rates read the nation’s own records: the Housing Co-operative, the Newsreel Cinema and the Veterans’ Hospital',()=>{
  assert.equal(G.ct2TaxFree(nation([[t2('housing','coop',5)],[t2('housing','coop',0)]]),NOW),10,'the best one: 5 points times gold II');
  assert.equal(G.ct2TaxFree(nation([[t2('housing','coop',0)]]),NOW),5);
  assert.equal(G.ct2TaxFree(nation([[t2('housing','tower',5)],[bld('housing',{ug:5})]]),NOW),0,'other lines and tier I give none');
  assert.equal(G.ct2TaxFree(nation([[t2('housing','coop',5,{d:NOW+DAY})]]),NOW),0,'not before it stands');
  assert.equal(G.ct2TaxFree(nation([[bld('housing',{ug:5,tu:{l:2,ln:'coop',s:NOW-2*DAY,d:NOW-1}})]]),NOW),5,'a finished retool counts before its save');
  assert.equal(G.ct2TaxFree(nation([[t2('housing','coop',5)]],{npc:true}),NOW),0);
  assert.equal(G.ct2Cinema(nation([[t2('theatre','cinema',5)],[t2('theatre','cinema',0)],[t2('theatre','cinema',0)]]),NOW),0.3,'two count: 20% and 10%');
  assert.equal(G.ct2Cinema(nation([[t2('theatre','cinema',5)],[t2('theatre','cinema',5)]]),NOW),G.CT2_WW_MAX,'at most 35%');
  assert.equal(G.ct2WarCut(nation([[t2('hospital','military')]]),NOW),0.25);
  assert.equal(G.ct2WarCut(nation([[t2('hospital','military')],[t2('hospital','military')],[t2('hospital','military')]]),NOW),0.5,'half at most');
  const q=(tr,ug)=>{const o={phi:0,stores:0};G.ct2Cap({tr,ug:ug||{}},o);return o;};
  deq(q({farm:{t:2,ln:'stores'}}),{phi:0,stores:0.25},'a Grain Reserve softens a famine: a quarter of the room at most, not half');deq(q({farm:{t:2,ln:'grain'}}),{phi:0,stores:0});
  deq(q({hospital:{t:2,ln:'institute'}}),{phi:0.5,stores:0});deq(q({hospital:{t:2,ln:'institute'}},{hospital:5}),{phi:1,stores:0},'Public Health counts twice as much at gold II');
  G.myN=nation([[t2('hospital','military')]]);
  assert.equal(G.wrPopFx(G.myN).l,0.0075,'a quarter fewer people lost to war');
  deq(G.wrPopFx(nation([])),{m:0.55,l:0.01});
});

test('the Theatre’s upgrades pay Tourism +1 each, once, across a retool, and a line’s opening pays once for each one standing',()=>{
  const hook=G.COMMIT_HOOKS.at(-1),n=nation([[bld('theatre',{ug:3})]]);
  deq(hook(n,null,NOW),['Tourism +3: audiences flock to the newly upgraded Theatres.']);assert.equal(n.s.tour,3);assert.equal(n.bt2.th,3);
  deq(hook(n,null,NOW),[],'nothing twice');
  n.cities[0].b[0].ug=5;hook(n,null,NOW);assert.equal(n.s.tour,5);
  n.cities[0].b[0]=t2('theatre','opera');delete n.cities[0].b[0].ug;
  deq(hook(n,null,NOW),['The Opera House in City 0 opens its doors: Culture +6 and Tourism +4.'],'a retooled Theatre counts its five; the opening pays');
  assert.equal(n.s.tour,9);assert.equal(n.s.culture,6);assert.equal(n.bt2['o:theatre:opera'],1);
  n.cities[0].b[0].ug=2;deq(hook(n,null,NOW),['Tourism +2: audiences flock to the newly upgraded Theatres.'],'tier II upgrades pay too');
  /* abandoned and built again elsewhere: nothing more until there are more than before */
  n.cities=[{id:'c9',c:90,nm:'Newham',b:[t2('theatre','opera',2)]}];deq(hook(n,null,NOW),[]);assert.equal(n.s.culture,6);
  n.cities.push({id:'c8',c:80,nm:'Oldham',b:[t2('theatre','opera')]});hook(n,null,NOW);assert.equal(n.s.culture,12,'a second one standing pays');
  const m=nation([[t2('hospital','teaching')],[t2('hospital','teaching')],[t2('housing','coop')]]);hook(m,null,NOW);
  deq([m.s.health,m.s.edu,m.s.happy],[8,6,3]);deq(plain(m.bt2),{'o:hospital:teaching':2,'o:housing:coop':1});
  deq(hook(nation([[t2('farm','grain',5)]]),null,NOW),[],'a line with nothing to open pays nothing');
});

test('the record keeps bt2 clean',()=>{
  const norm=G.NORM_HOOKS.at(-1),run=d=>{const n={bt2:'x'};norm(n,d);return n.bt2;};
  deq(run({bt2:{th:7,'o:theatre:opera':2,bad:0,neg:-1,frac:1.5,big:5000,[('x').repeat(41)]:1}}),{th:7,'o:theatre:opera':2});
  assert.equal(run({bt2:[1]}),undefined);assert.equal(run({}),undefined);assert.equal(run({bt2:{bad:'1'}}),undefined);
});

test('a Tower Estate gives one more block, two at gold II, and a retooled Housing Estates keeps its high-rise flats',()=>{
  const city=(o={})=>({id:'c1',c:10,nm:'Ashford',cap:false,fid:'me',fn:{founded:NOW-DAY},npc:false,rec:{id:'c1',c:10,nm:'Ashford',t:NOW-DAY,b:[]},done:['housing'],prog:[],ug:o.ug||{},tr:o.tr||{}});
  const hi=o=>G.blkMs(city(o),null,NOW).high;
  assert.equal(hi({ug:{housing:4}}).g,0);assert.equal(hi({ug:{housing:5}}).g,1);
  assert.equal(hi({tr:{housing:{t:2,ln:'garden'}}}).g,1,'retooled, its five upgrades start again but the flats stay');
  assert.equal(hi({tr:{housing:{t:2,ln:'tower'}}}).g,2);assert.equal(hi({tr:{housing:{t:2,ln:'tower'}},ug:{housing:5}}).g,3);
  const ct=city({tr:{housing:{t:2,ln:'tower'}},ug:{housing:2}}),ms=G.blkMs(ct,null,NOW);
  deq(G.blkMsGot(ms),['towers']);
  const row=G.blkMsRows(ct,ms).find(r=>/Tower Estate/.test(r[0]));deq(row.slice(1),[2,3]);assert.match(row[0],/2 of 5 tier II upgrades so far\./);
  assert.match(G.ct2HsWords({},t2('housing','tower',5),NOW),/three more blocks/);assert.match(G.ct2HsWords({},bld('housing',{ug:5}),NOW),/high-rise flats give the city one more block/);
});

test('the Festival Park: one day a week, every city of the nation within 5 hexes is in a better mood',()=>{
  const n=nation([[t2('theatre','festival')],[],[]]),T={owner:[],byId:{me:0}};for(let c=0;c<40;c++)T.owner[c]=0;
  let day=NOW;while(!G.ct2FestDay('me','c0',day))day+=DAY;
  const ct=c=>({id:'x',c,fid:'me',fn:n,npc:false,tT:T});
  const m=G.cxMood(ct(4),day);deq(m.parts.at(-1),[10,'Festival day at City 0']);assert.equal(m.v,70);
  assert.equal(G.cxMood(ct(6),day).v,60,'6 hexes away: no festival');
  assert.equal(G.cxMood(ct(4),day+DAY).v,60,'not the next day');
  T.owner[0]=1;G.ct2Fests('me',n,T,day);assert.equal(G.cxMood(ct(4),day).v,60,'grounds held by someone else hold no festival');
  let k=0;for(let d=0;d<70;d++)if(G.ct2FestDay('me','c0',NOW+d*DAY))k++;assert.equal(k,10,'once a week');
});

test('the Theatre’s upgrades in words, and computer-run capitals at tier II',()=>{
  assert.equal(G.nbUgLine('theatre',3),'the city’s mood +3, and Tourism +1 for each new one');assert.equal(G.nbUgLine('farm',3),'');
  deq(plain(G.npcTr('npc-brennoch',['cathedral','farm','hospital'])),{farm:{t:2,ln:'stores'},hospital:{t:2,ln:'military'}});
  const o=G.npcTr('npc-someone',['farm','theatre','barracks']);deq(Object.keys(o),['farm','theatre']);
  for(const k in o)assert.ok(Object.hasOwn(G.BTIER[k][2].lines,o[k].ln));
  assert.equal(G.npcTr('npc-someone',['cathedral','barracks']),null);
  for(const [id,m] of Object.entries(G.NPC_TR))for(const k in m)assert.ok(Object.hasOwn(G.BTIER[k][2].lines,m[k]),id+' '+k);
});

test('Master of Works: its original retoolable buildings at tier II, a title, a charge and a banner pattern',()=>{
  const a=G.ACH_BY_ID['bld-works'],K=Object.keys(G.BTIER).filter(k=>G.BUILDINGS[k]&&!Object.hasOwn(G.TS_TYPES,k));
  deq([a.c,a.t,a.n,a.g],['bld','p','Master of Works',K.length]);
  deq(G.achUs(a),['t-works','c-keyarch','p-scaffold']);for(const u of G.achUs(a))assert.equal(G.ACH_BY_U[u],a,u);
  deq(['t-works','c-keyarch','p-scaffold'].map(u=>G.UNLOCKS[u].k),['title','charge','pattern']);
  deq(G.achUs({u:'x'}),['x']);deq(G.achUs({}),[]);
  const x=cities=>({n:{cities},now:NOW,m:{}});
  assert.equal(a.f(x([{b:[t2('farm','grain'),t2('farm','ranch'),t2('hospital','spa'),bld('housing',{ug:5})]}])),2,'kinds, not buildings; gold is not tier II');
  assert.equal(a.f(x([{b:K.map(k=>t2(k,Object.keys(G.BTIER[k][2].lines)[0]))}])),K.length);
  assert.match(a.d,/Farm Estates, Hospital, Housing Estates and Theatre\.$/);
  assert.match(G.czCharge('keyarch','#c','#d'),/<path d="M20,84V62A30,30/);assert.equal(G.czCharge('lion'),'base:lion');assert.equal(G.CZ_CHB.keyarch,'a keystone arch');
  assert.match(G.czPatSVG('p-scaffold',1,true),/^<svg class="czp mini"/);assert.equal(G.czPatSVG('p-x'),'base:p-x');
});

test('the rest of the game reads the new lines',()=>{
  assert.match(line('function rateOf('),/s\.tax-50-\(typeof ct2TaxFree==='function'\?ct2TaxFree\(n,now\):0\)/);
  const cap=cut('function capacityOf(','function growthSnap(');
  assert.match(cap,/if\(ct\.tr&&typeof ct2Cap==='function'\)ct2Cap\(ct,q\);/);assert.match(cap,/q\.stores\?1-q\.stores\+q\.stores\*food:0\.5\+0\.5\*food/);assert.match(cap,/s\.health\/500\*\(1\+q\.phi\)/);
  const war=cut('function wrCityMood(','cxMood=(f=>');
  assert.match(war,/ct2LineOf\(ct,'farm'\)==='stores'\?'food':''/);assert.match(war,/ww\/\(hf\?10:5\)/);
  assert.match(source,/v=wl>0\?v\+dt\*WW_DAY\*wl\*\(1-\(typeof ct2Cinema==='function'\?ct2Cinema\(n,now\):0\)\):v-dt\*WW_PEACE;/);
  assert.match(cut('function wwState(','function wwMeter('),/rate=at\?WW_DAY\*mult\*\(1-slow\)/);
  assert.match(line('function bldRoom('),/B\.room\*\(B\.xl&&B\.xl\.room\?tq\.t>=3&&typeof tierSp==='function'\?tierSp\(tq\.t,ct\.ug&&ct\.ug\[k\]\):ct\.ug&&ct\.ug\[k\]\?CX_LV\[ct\.ug\[k\]\]:1:1\)/);
  assert.match(source,/sm=tq\.t>=3&&typeof tierSp==='function'\?tierSp\(tq\.t,ct\.ug&&ct\.ug\[key\]\):lm;if\(B\.xl\.room&&sm>1\)a\.room=/);
  assert.match(source,/ntr:c\.cap&&typeof npcTr==='function'\?npcTr\(x\.id,c\.b\):null/);
  assert.match(cut('function cxTile(','\n}\n'),/tq=rec\?cxTier\(rec,now\):\(ct\.npc&&ct\.ntr&&ct\.ntr\[k\]\)\|\|\{t:1,ln:''\}/);
  assert.match(source,/const rw=hide\?'':achUs\(a\)\.filter\(u=>UNLOCKS\[u\]\)/);
  assert.match(source,/const ul=got\.flatMap\(achUs\)\.map\(achUnlockWords\)/);
  assert.match(source,/if\(a\.us\)for\(const u of a\.us\)out\.push\(u\);/);
  assert.match(line("achDef('bld','bld-tier2'"),/'Retool a building with all five upgrades to tier II\.'/);
  assert.match(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8'),/NX_KEYS\.bt2 = 1;/);
  const tierA=(0,eval)(line('const tierA=').replace(/^const tierA=/,'(').replace(/;\s*$/,')'));
  deq(['University Hospital','Opera House','Orchard Estate','Industrial Works'].map(tierA),['a University Hospital','an Opera House','an Orchard Estate','an Industrial Works']);
  assert.match(cut('function tierBits(','/* What'),/All five upgrades done: \$\{esc\(\(typeof nbUgLine==='function'&&nbUgLine\(k,CX_UG_MAX,S\.nation\.policies\)\)\|\|'it works at double strength'\)\}\./);
});
