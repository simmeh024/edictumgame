import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { loadWorld } from '../jobs/fx/world.mjs';
import { mapKit } from '../scripts/bake-maps.mjs';
import { npcGround } from './npc-land.mjs';
import { gameSource } from '../game/source.mjs';
const save=(path,content)=>{if(process.argv.includes('--check')){if(readFileSync(path,'utf8')!==content)throw new Error(path+' is stale; run node tools/build-civic.mjs');}else writeFileSync(path,content);};
const src=gameSource();
let code=src.slice(src.indexOf('const ASM_EPOCH='), src.indexOf('/* proposals waiting for the next vote'));
code=code.replace(/for\(const k of Object.keys\(ASM_CATS\)\)[^\n]*\n/,'');
code=code.replace('if(!n||n.npc||T<asmArr(n))return false;', 'if(!n||n.npc||!n.civicAt||T<n.civicAt)return false;');
const a=code.indexOf('function asmLocks('), b=code.indexOf('function asmPickFor(',a);
code=code.slice(0,a)+'function asmLocks(){return new Map(protectedLocks.map(x=>[x.c,x]));}\n'+code.slice(b);
const f=code.indexOf('function asmFinal('), end=code.indexOf('/* everything the pages need',f);
code=code.slice(0,f)+`function asmFinal(c){return protectedLocks.find(x=>x.c===c&&x.f)||null;}\n`+code.slice(end);
/* the Hall of Edicts: once a region's hall is open, its rulebook holds one resolution more (asmBookMax). The engine works
   out the opening from the hall's records (n.hal, which civicRecord keeps) with the game's own tally, the part between
   the hall-core marks */
const h0=src.indexOf('/* hall-core */'),h1=src.indexOf('/* hall-core end */');
if(h0<0||h1<h0||!code.includes('let asmBookPlus=c=>false;'))throw new Error('the Hall of Edicts core or asmBookPlus is missing from game/edictum.html');
/* the region's Delegates one after another (dh on assemblyRegions/<reg>), for the sitting Delegate's hold on the chair */
if(!code.includes('let asmDh=()=>[];'))throw new Error('asmDh is missing from game/edictum.html');
code=code.replace('let asmDh=()=>[];','const asmDh=()=>Array.isArray(OPTS.dh)?OPTS.dh:[];');
/* and the computer nations that fell (npcFalls/<reg>, functions/npc-falls.js) */
if(!code.includes('let asmFalls=()=>[];'))throw new Error('asmFalls is missing from game/edictum.html');
code=code.replace('let asmFalls=()=>[];','const asmFalls=()=>Array.isArray(OPTS.falls)?OPTS.falls:[];');
code=code.replace('let asmBookPlus=c=>false;',src.slice(h0,h1)+`const HALL_AT=(()=>{try{return halTally(records.filter(r=>r&&r.n&&r.n.hal&&typeof r.n.hal==='object'&&r.n.hal.r===region)).at||0;}catch(e){return 0;}})();
const asmBookPlus=c=>HALL_AT>0&&HALL_AT<asmT0(c+1);`);
const helpers=src.match(/function hash\(str\)[^\n]+/)[0]+'\n'+src.match(/function rng\(seed\)[^\n]+/)[0];
const pre=`// Generated from the trusted Assembly engine in game/edictum.html; regenerate with tools/build-civic.mjs.\nimport DATA from './civic-data.json' with {type:'json'};\nimport {assemblyNPCs} from './exile-npc.js';\n${helpers}\nexport function assemblyEngine(region,records,protectedLocks=[],haalesh=null,OPTS={}){\nconst DAY=86400000,GAMES_EPOCH=Date.UTC(2026,0,5),REG={id:region},NPC_NATIONS=assemblyNPCs(region,haalesh).map(x=>({...x,npc:true,policies:Object.fromEntries(x.pol.map(p=>[p,1]))}))||[],NPC_BASE=Object.fromEntries(NPC_NATIONS.map(x=>[x.id,x])),npcAt=(id,t)=>{const n=NPC_NATIONS.find(x=>x.id===id);return n&&region==='cloudspine'&&haalesh?.v===1&&Number.isFinite(haalesh.t)&&t>=haalesh.t&&DATA.dhaluun?.id===id?{...n,s:{...n.s,...DATA.dhaluun.s}}:n;},npcRev=0;\nconst S={mode:'server',uid:'',nation:null,world:Object.fromEntries(records.map(r=>[r.id,r.n]))},myId=()=>'',clone=x=>structuredClone(x),conflictsOf=k=>DATA.conflicts.flatMap(([a,b])=>a===k?[b]:b===k?[a]:[]);\nconst affinity=(a,b)=>Math.round(Math.max(0,Math.min(100,100-(['civil','econ','pol'].reduce((v,k)=>v+Math.abs((a.s[k]??50)-(b.s[k]??50)),0)/3)+(b.civicAffinity||0)+Math.max(-20,Math.min(20,Number(b.gw?.[a.id])||0)))));\n`;
save('functions/assembly-engine.js',pre+code+'\nreturn {state:now=>asmState(now),pick:(c,exclude)=>asmPickRaw(c,records,exclude),tally:asmTally,swayPick:asmSwayPick,delegate:asmDelegateAt,key:asmPKey,cycle:asmCyc,t0:asmT0,cats:ASM_CATS,book:c=>asmBookAt(c,asmLocks()),bookStep:asmBookStep,absent:asmAbsentAt,weight:asmDW,marks:T=>asmMarks(asmLocks(),T),named:(id,m,T,by)=>asmTgWhy(id,m,records,T,by,asmLocks()),target:id=>asmTgRec(id,records),mark:asmTg,emergency:c=>asmEmOf(c,records),emTally:asmEmTally,emKeys:()=>asmEmKeys(records),order:T=>asmOrderAt(records,T),cabinet:(T,D)=>asmCabinetAt(records,T,D),away:asmDelAway,posts:ASM_POSTS,orders:ASM_ORDERS,veto:(L,c)=>asmVetoOf(records,L,c)};\n}\n');
const conflicts=vm.runInNewContext(src.match(/const POLICY_CONFLICTS=(\[.*\])\.filter\(/)[1]);
const statKeys=vm.runInNewContext(src.match(/const STAT_KEYS = (\[[^\n]+\]);/)[1]);
const world=loadWorld();
/* land: the land hexes a region has, from the game's own generators through mapKit, the same slices scripts/bake-maps
   .mjs bakes the maps from. The Frontier Orchestrator scores a region on the settlement land it has left
   (functions/efo-rules.js, the land factor), and a figure of its own here could drift from the map players walk on;
   this one cannot, because it is generated from the page being built. Generating 27 maps takes about half a minute. */
/* the lost tribes (the Southern Reaches, 4 Dec 2026): the referee makes first contact only with a tribe the map has
   (functions/free-cities.js 'meet'), so each region's are drawn here by the game's own tribeDraw, the part between the
   tribes-core marks, on the map and biomes the page builds: [hex, kind, name, people in millions] */
const tc0=src.indexOf('/* tribes-core */'),tc1=src.indexOf('/* tribes-core end */');
if(tc0<0||tc1<tc0)throw new Error('build-civic: the tribes-core marks are missing from game/edictum.html');
const BIOME_KEY=vm.runInNewContext(src.match(/^const BIOME_KEY=(\[[^\n]+\]);/m)[1]);
const TRIBES=new Function(src.match(/^function hash\(str\)\{[^\n]+/m)[0]+'\n'+src.slice(tc0,tc1)+'\nreturn {tribeDraw,tribePpOf,hash};')();
/* the Forbidden Reach is measured and drawn like any other region, but stays apart in `hidden` (jobs/fx/world.mjs):
   nothing that reads DATA.regions can reach it (docs/forbidden-reach.md; part 0, PR 5) */
const everyRegion=world.regions.concat([world.hidden]);
/* each region's land, hex by hex, for the server's check that a military base stands on land (functions/ca-bases.js,
   #797): the lengths of the runs of water and land along the grid, water first, in base 36. In a file of its own,
   read only when a base is founded, so no other function loads it */
const baseLand={};
/* and its shallow sea, the same way, for the server's check of a march's route (functions/ca-march.js, #825): the water a
   march may cross until the navy comes. Deep sea is the rest of the water */
const marchSea={};
/* and its ground for a battle (functions/ca-fight.js, #828): each hex's terrain as the game's battles read it (MAP.T: 2
   lowland, 3 hills, 4 mountains; TERR_DEF), and whether it is forest (the biome), one letter a hex: w water, l lowland,
   h hills, m mountains, upper case in forest. Runs of one letter, each the letter and its length in base 36 */
const battleGround={};
/* and where its computer nations stand, for their bases and the marches against them (functions/ca-npc-core.js, #810): each
   one's capital, its other cities and its land, nearest the capital first (tools/npc-land.mjs) */
const npcLand={};
const FOREST=BIOME_KEY.indexOf('forest');
if(FOREST<1)throw new Error('build-civic: the forest biome is missing from game/edictum.html');
for(const region of everyRegion){
  const kit=mapKit(src,region.id,{},true);
  if(kit.REG.id!==region.id)throw new Error('build-civic: could not set up region '+region.id);
  const M=kit.generate(),T=M.T;let land=0;for(const t of T)if(t>=2)land++;
  if(!(land>0))throw new Error('build-civic: no land generated for '+region.id);
  region.land=land;
  /* the grid the page numbers its hexes on (MAP_COLS × MAP_ROWS): the server measures the gap between military bases on it
     (functions/ca-bases.js, #797), as the game's hexDist does, the map wrapping east to west */
  region.cols=kit.MAP_COLS;region.rows=kit.MAP_ROWS;
  /* the smaller grid its hexes were numbered on until the frontier (map version 4, before FRONT_AT, 19 Nov 2026): a nation
     not saved since still has those numbers (functions/map-old.js; the game's frontCell) */
  if(kit.CHART_COLS!==kit.MAP_COLS)region.chart=[kit.CHART_COLS,kit.CHART_ROWS];
  if(T.length!==region.cols*region.rows)throw new Error('build-civic: the map of '+region.id+' is not cols × rows');
  {const runs=[];let cur=0,k=0;for(let i=0;i<T.length;i++){const v=T[i]>=2?1:0;if(v===cur)k++;else{runs.push(k);k=1;cur=v;}}runs.push(k);baseLand[region.id]=runs.map(x=>x.toString(36)).join(',');}
  {const runs=[];let cur=0,k=0;for(let i=0;i<T.length;i++){const v=T[i]===1?1:0;if(v===cur)k++;else{runs.push(k);k=1;cur=v;}}runs.push(k);marchSea[region.id]=runs.map(x=>x.toString(36)).join(',');}
  {const B=kit.BIOME;if(!B||B.length!==T.length)throw new Error('build-civic: no biomes for '+region.id);
   const at=i=>{const t=T[i]<2?'w':T[i]===3?'h':T[i]===4?'m':'l';return t!=='w'&&B[i]===FOREST?t.toUpperCase():t;};
   const runs=[];let cur=at(0),k=0;for(let i=0;i<T.length;i++){const v=at(i);if(v===cur)k++;else{runs.push(cur+k.toString(36));k=1;cur=v;}}runs.push(cur+k.toString(36));
   battleGround[region.id]=runs.join(',');}
  region.tribes=TRIBES.tribeDraw(M,kit.BIOME,BIOME_KEY,region.id,TRIBES.hash,kit.FRONT_N).map(t=>[t.c,t.k,t.x,TRIBES.tribePpOf(region.id,t.c,t.k,TRIBES.hash)]);
  {const own=new Map((kit.REG.npcs||[]).map(d=>[d.id,d])),npcs=region.npcs.map(n=>({id:n.id,pop:n.pop,...(own.has(n.id)?{land:own.get(n.id).land,capital:own.get(n.id).capital,cities:own.get(n.id).cities}:{})}));
   npcLand[region.id]=npcGround(src,{cols:region.cols,rows:region.rows,M,npcs,tribes:region.tribes.map(t=>t[0])});
   for(const n of region.npcs)if(!npcLand[region.id][n.id])throw new Error('build-civic: '+n.id+' stands nowhere on the map');}
}
for(const region of everyRegion)for(const npc of region.npcs)npc.s=Object.fromEntries(statKeys.map((key,i)=>[key,npc.s[i]]));
const dhaluun=vm.runInNewContext('('+src.match(/const DH_HAALESH=(\{[^\n]+\});/)[1]+')');
const exile=vm.runInNewContext('('+src.match(/const DH_EXILE_SPEC=(\{[^\n]+\});/)[1]+')');
/* the map version the page numbers hexes on (MAP_VER): the save permit refuses a save from a page of an older map
   (functions/civic.js, mapBehind) */
const mapVer=Number((src.match(/[,\s]MAP_VER=(\d+)[,;]/)||[])[1]);
if(!(Number.isInteger(mapVer)&&mapVer>0))throw new Error('build-civic: MAP_VER is missing from game/edictum.html');
/* what a page must know to save a nation whole (SAVE_BV): the server refuses an older page (functions/civic.js, buildBehind) */
const saveBv=Number((src.match(/\nconst SAVE_BV=(\d+);/)||[])[1]);
if(!(Number.isInteger(saveBv)&&saveBv>0))throw new Error('build-civic: SAVE_BV is missing from the game');
save('functions/civic-data.json',JSON.stringify({...world,conflicts,dhaluun,exile,mapVer,saveBv}));
save('functions/ca-base-land.json',JSON.stringify({v:mapVer,regions:baseLand}));
save('functions/ca-march-sea.json',JSON.stringify({v:mapVer,regions:marchSea}));
save('functions/ca-battle-ground.json',JSON.stringify({v:mapVer,regions:battleGround}));
save('functions/ca-npc-land.json',JSON.stringify({v:mapVer,regions:npcLand}));
