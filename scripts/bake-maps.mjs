// Bake every region's map at build time, so a page decodes its map in a few milliseconds instead of
// generating it on every load (see "the baked maps" in game/edictum.html). This runs the game's own
// generators, taken from its source, for each region, codes the land levels with the game's own mapLevels
// (a context-modelled binary range coder: all regions together come to about 60 KB) and keeps the landmass
// names and the computer nations' capitals. Every entry is then decoded with the game's own bakedMap and
// compared with the generated map, hex for hex and field by field; any difference stops the build. The
// build bakes from the source it builds, so the maps can never be older than the generators.
// Beside each map go two tables that follow from it alone ("the baked tables" in the game): the biomes and the
// large iron deposits, worked out by the game's own code (TABLES) and checked the same way after decoding.
//   node scripts/bake-maps.mjs < game-script.js > maps.js           every region in one script (tests, tools)
//   node scripts/bake-maps.mjs --split < game-script.js > maps.json  {region: its own script}, as build.py writes them
//   node scripts/bake-maps.mjs --reach < game-script.js > reach.js   the Forbidden Reach's alone
import {fileURLToPath} from 'node:url';

// The parts of the game the generators need, from these markers up to the next ones.
const PARTS=[
  ['const LEG={','/* a stable key for per-hex randomness'],
  ['/* hex geometry for a grid','/* older Meridian records (map version 2)'],
  ['const HEX_R=10,','\nconst MAP=bakedMap()'],
];
// The game's code for the tables, run on the generated map: the climate, the resources and iron deposits, the
// biomes (with the per-hex key, cellKey, taken as one line).
const TABLES=[
  ['function climateOf(cell){','\n/* figures the Statistics page'],
  ['const CELL_RES=(()=>{','/* large iron deposits'],
  ['/* large iron deposits','\nconst resName='],
  ['const BIOME=','\nfunction terrName'],
];
function cut(source,a,b){
  const i=source.indexOf(a),j=i<0?-1:source.indexOf(b,i);
  if(i<0||j<0)throw new Error(`bake-maps: the game no longer has "${a}" … "${b}"; update PARTS in scripts/bake-maps.mjs`);
  return source.slice(i,j);
}
// A fresh copy of the generators, as the game would set them up in a browser whose saved nation lives in `region`.
// With tables, the map is generated once and the kit also holds its BIOME and IRON_DEP as the game works them out, and
// CELL_RES, every hex's yields with the deposits' iron (the economy sheet, tools/ca-economy.mjs, averages them).
export function mapKit(source,region,win={},tables=false){
  const hash=source.match(/^function hash\(str\)\{[^\n]+/m);
  if(!hash)throw new Error('bake-maps: the game no longer has function hash(str) on one line');
  const key=source.match(/^function cellKey\(i\)\{[^\n]+/m);
  if(tables&&!key)throw new Error('bake-maps: the game no longer has function cellKey(i) on one line');
  const gen='genMap()';
  const code=PARTS.map(([a,b])=>cut(source,a,b)).join('\n')+'\n'+hash[0]+'\n'+
    (tables?'const MAP='+gen+';\n'+key[0]+'\n'+TABLES.map(([a,b])=>cut(source,a,b)).join('\n')+'\n':'')+
    'return {REG,REG_MER,MAP_COLS,MAP_ROWS,CHART_COLS,CHART_ROWS,ids:REGIONS.map(r=>r.id),fr:REGION_FR.id,generate:()=>'+(tables?'MAP':gen)+
    ',chartOf:()=>REG_MER?embedLegacy(legacyMap()):genChartMap(REG),frontOf:()=>genFrontMap(),FRONT_ROWS,FRONT_N'+
    ',bakedMap,mapLevels,mapUnpack,mapSum,genGeom,mapBiomes,bakedTab'+(tables?',BIOME,IRON_DEP,CELL_RES':'')+'};';
  const store={'statehood.nation.v1':JSON.stringify({name:'Baker',reg:region})};
  return new Function('localStorage','window',code)({getItem:k=>Object.prototype.hasOwnProperty.call(store,k)?store[k]:null},win);
}
// The region a page of the game shows (REG.id) for the given storage and address, decided by the game's own code (FR_IN,
// HOME_REG, OBS, PV). The page loader must load that region's map before the game runs (build.py, game_loader's '@map'):
// test/region-maps.test.mjs holds the two to each other. A storage given as null throws, as a browser's may.
export function gameRegion(source,{local={},session={},href='https://edictumgame.com/'}={}){
  const hash=source.match(/^function hash\(str\)\{[^\n]+/m);
  if(!hash)throw new Error('bake-maps: the game no longer has function hash(str) on one line');
  const code=PARTS.map(([a,b])=>cut(source,a,b)).join('\n')+'\n'+hash[0]+'\nreturn REG.id;';
  const own=Object.prototype.hasOwnProperty;
  const st=o=>o===null?{getItem(){throw new Error('denied');},setItem(){throw new Error('denied');},removeItem(){throw new Error('denied');}}
    :{getItem:k=>own.call(o,k)?o[k]:null,setItem(k,v){o[k]=String(v);},removeItem(k){delete o[k];}};
  const u=new URL(href);
  return new Function('localStorage','sessionStorage','location','history','window',code)(
    st(local),st(session),{href,hostname:u.hostname,hash:u.hash},{replaceState(){}},{});
}
// The first difference between two maps, as a path ('T[123]', 'comps[4].name'), or '' when they are the same.
export function mapDiff(a,b,path='map'){
  if(ArrayBuffer.isView(a)||ArrayBuffer.isView(b)){
    if(!ArrayBuffer.isView(a)||!ArrayBuffer.isView(b)||a.constructor!==b.constructor)return path+' (type)';
    if(a.length!==b.length)return path+'.length';
    for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))return `${path}[${i}]`;
    return '';
  }
  if(Array.isArray(a)||Array.isArray(b)){
    if(!Array.isArray(a)||!Array.isArray(b))return path+' (type)';
    if(a.length!==b.length)return path+'.length';
    for(let i=0;i<a.length;i++){const x=a[i],y=b[i];if(x===y&&typeof x!=='object')continue;const d=mapDiff(x,y,`${path}[${i}]`);if(d)return d;}
    return '';
  }
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
    const ka=Object.keys(a),kb=Object.keys(b);
    if(ka.join('\n')!==kb.join('\n'))return path+' (keys)';
    for(const k of ka){const d=mapDiff(a[k],b[k],`${path}.${k}`);if(d)return d;}
    return '';
  }
  return Object.is(a,b)?'':path;
}
// An adaptive binary range coder (as in LZMA): 11-bit probabilities that move an eighth of the way each time.
function rangeEncoder(np=4096){
  let low=0,range=0xFFFFFFFF,cache=0,pending=1;const out=[],P=new Uint16Array(np).fill(1024);
  const shift=()=>{
    if(low<0xFF000000||low>=0x100000000){const carry=low>=0x100000000?1:0;let t=cache;do{out.push((t+carry)&255);t=255;}while(--pending);cache=Math.floor(low/0x1000000)&255;}
    pending++;low=(low%0x1000000)*256;
  };
  return {
    bit(k,b){const p=P[k],bound=(range>>>11)*p;if(!b){range=bound;P[k]=p+((2048-p)>>3);}else{low+=bound;range-=bound;P[k]=p-(p>>3);}while(range<0x1000000){range=range*256>>>0;shift();}return b?1:0;},
    finish(){for(let i=0;i<5;i++)shift();return Buffer.from(out);},
  };
}
// One region's entry: its grid, coded levels, exceptions to the worked-out shallows, landmass names, NPC capitals.
function bakeRegion(source,kit,m){
  const id=kit.REG.id,L=Uint8Array.from(m.T,t=>t>=2?t-1:0),coder=rangeEncoder();
  kit.mapLevels(L,m.nbr,(k,b)=>coder.bit(k,b));
  const names=m.comps.map(c=>c.name);while(names.length&&!names[names.length-1])names.pop();
  const entry={c:kit.MAP_COLS,r:kit.MAP_ROWS,t:coder.finish().toString('base64'),x:[],h:kit.mapSum(m.T),n:names,p:{...m.npcLoc}};
  // the page works out the shallows from the land; any sea hex where the generator made something else is listed
  const T=kit.mapUnpack(entry,kit.genGeom(entry.c,entry.r));
  for(let i=0;i<T.length;i++)if(T[i]!==m.T[i]){
    if(T[i]>=2||m.T[i]>=2)throw new Error(`bake-maps: the land levels of ${id} do not decode at hex ${i}`);
    entry.x.push(i,m.T[i]);
  }
  // the tables: the biomes through the range coder (4116 contexts, as bakedTab decodes them), the deposits as gaps
  const B=Uint8Array.from(kit.BIOME),bc=rangeEncoder(4116);
  kit.mapBiomes(m.T,m.nbr,m.coast,B,(k,b)=>bc.bit(k,b));
  entry.b=bc.finish().toString('base64');entry.bh=kit.mapSum(kit.BIOME);
  const dep=[];let last=0;
  for(let i=0;i<kit.IRON_DEP.length;i++)if(kit.IRON_DEP[i]){dep.push((i-last).toString(36));last=i;}
  entry.d=dep.join(',');
  return entry;
}
// The deposits' hexes in order, from an IRON_DEP table.
const depList=a=>{const out=[];for(let i=0;i<a.length;i++)if(a[i])out.push(i);return out;};
// only: the regions to bake (the server's game model needs Cloudspine's alone: tools/exile-source.mjs); every region in
// REGIONS by default. The Forbidden Reach (kit.fr) is in no list and never in the default: its map is baked only when
// asked for by name, into a file of its own that only a page in the Reach loads (reachScript, build.py's maps-reach).
export function bakeMaps(source,only=null){
  const kit0=mapKit(source,'meridian'),all=kit0.fr?kit0.ids.concat([kit0.fr]):kit0.ids;
  const ids=only?all.filter(id=>only.includes(id)):kit0.ids,r={};
  for(const id of ids){
    const kit=mapKit(source,id,{},true);
    if(kit.REG.id!==id)throw new Error(`bake-maps: could not set up region ${id}`);
    const m=kit.generate(),entry=bakeRegion(source,kit,m);
    // the check: a fresh copy of the game, given only this entry, must build exactly the generated map and tables
    const page=mapKit(source,id,{__edictum:{maps:{v:1,r:{[id]:entry}}}}),back=page.bakedMap();
    const diff=back?mapDiff(back,m):'no map';
    if(diff)throw new Error(`bake-maps: the baked map of ${id} differs from the generated one at ${diff}`);
    const bio=page.bakedTab('b',back),dep=page.bakedTab('d',back);
    const td=!bio?'the biomes do not decode':mapDiff(bio,kit.BIOME,'BIOME')||(!dep?'the deposits do not decode':mapDiff(dep,depList(kit.IRON_DEP),'IRON_DEP'));
    if(td)throw new Error(`bake-maps: the baked tables of ${id} differ from the game's at ${td}`);
    r[id]=entry;
  }
  return {v:1,r};
}
export function mapsScript(data){return 'window.__edictum&&(window.__edictum.maps='+JSON.stringify(data)+');\n';}
// One region's map as a script that adds it to window.__edictum.maps, whatever is there already. Since 14 December
// 2026 the build writes every region's map to a file of its own (maps-<region>.<hash>.js) and a page loads only its own
// region's before play (build.py, game_loader's '@map:'): 6 to 8 KB of brotli instead of 161 KB for all 27. The front
// page's region browser fetches another region's file when it shows that region (MAP_URL in the game).
export function regionScript(id,entry){
  return 'window.__edictum&&(function(E){var M=E.maps;if(!M||M.v!==1||!M.r)M=E.maps={v:1,r:{}};M.r['+JSON.stringify(id)+']='+JSON.stringify(entry)+';})(window.__edictum);\n';
}
// every region's script, {id: script}, for build.py to write one file each
export function regionScripts(data){return Object.fromEntries(Object.entries(data.r).map(([id,entry])=>[id,regionScript(id,entry)]));}
// The Forbidden Reach's map (Operation Initium Maxima, 11 December 2026). Its page used to generate the whole map on every
// load (about half a second on a laptop, two on a phone at 4x). It is baked like the others but into its own file, which
// the page loader fetches only in a tab that is in the Reach (build.py, game_loader's '@reach'). The Reach is in no
// region list, so no other file carries it, and the Reach's shape is still not sent to every player.
export function reachScript(source){
  const id=mapKit(source,'meridian').fr,data=bakeMaps(source,[id]);
  if(!data.r[id])throw new Error('bake-maps: the Forbidden Reach was not baked');
  return regionScript(id,data.r[id]);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  process.stdin.setEncoding('utf8');
  let source='';for await(const chunk of process.stdin)source+=chunk;
  process.stdout.write(process.argv.includes('--reach')?reachScript(source):
    process.argv.includes('--split')?JSON.stringify(regionScripts(bakeMaps(source))):mapsScript(bakeMaps(source)));
}
