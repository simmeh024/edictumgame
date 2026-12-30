// Where each computer nation of a region stands, for the server (Citadel Ares 1b, #810; functions/ca-npc-core.js): its
// capital, its cities and the land it would hold with no players around, nearest its capital first. Worked out by the
// game's own code (grow and npcCities, game/parts/js/0050 and 0070) on the map tools/build-civic.mjs has just generated,
// so the server can never place a computer nation's base where the game shows no land of it. tools/build-civic.mjs writes
// it to functions/ca-npc-land.json.
const cut = (src, a, b) => {
  const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i + a.length);
  if (i < 0 || j < 0) throw new Error(`npc-land: the game no longer has "${a}" … "${b}"; update tools/npc-land.mjs`);
  return src.slice(i, j);
};
const line = (src, re, what) => { const m = src.match(re); if (!m) throw new Error('npc-land: the game no longer has ' + what); return m[0]; };
/* the most hexes a nation's land is written with: more than any base of its needs to choose from */
export const LAND_KEPT = 80;

/* npcs: [{id, pop: its founding people in millions as the game's papers have them, land?, capital?, cities?}]; M: the region's
   map as generated; tribes: the hexes of the region's lost tribes, which nobody's core grows onto.
   → {id: [capital, [its other cities], [its land, nearest the capital first]]} */
export function npcGround(src, { cols, rows, M, npcs, tribes }) {
  const code = [
    line(src, /^function hash\(str\)\{[^\n]+/m, 'hash(str)'),
    line(src, /^const NPC_POP=[\d.]+;/m, 'NPC_POP'),
    line(src, /^const budgetOf=[^\n]+/m, 'budgetOf'), line(src, /^const npcLand=[^\n]+/m, 'npcLand'),
    line(src, /^const npcLandOf=[^\n]+/m, 'npcLandOf'), line(src, /^const weightOf=[^\n]+/m, 'weightOf'),
    line(src, /^const STEP=\[[^\n]+/m, 'STEP'), line(src, /^const hlt=[^\n]+/m, 'hlt'),
    line(src, /^function hpush\(h,x\)\{[^\n]+/m, 'hpush'), line(src, /^function hpop\(h\)\{[^\n]+/m, 'hpop'),
    line(src, /^function hexDist\(a,b\)\{[^\n]+/m, 'hexDist'),
    'const CITY_MIN_DIST=' + Number((src.match(/[ ,]CITY_MIN_DIST=(\d+)/) || [])[1]) + ';',
    'MAP.nbrFlat=MAP.nbr.slice();\n' + cut(src, '(()=>{const C=MAP.COLS,R=MAP.ROWS,nb=MAP.nbr,', '\n/* the shortest way across x'),
    'function tribeBlk(){const a=new Uint8Array(MAP.N);for(const c of TRIBES){a[c]=1;for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0)a[j]=1;}}return TRIBES.length?a:null;}',
    cut(src, 'function grow(list,over,shut){', '\n/* The land after war and hand-overs'),
    cut(src, 'const NPC_CITY_DEF={', '\nconst CITY_ROOTS='), 'for(const x of NPCS)if(x.cities)NPC_CITY_DEF[x.id]=x.cities;',
    'const NPC_NATIONS=NPCS.map(d=>({id:d.id,npc:true,capital:d.capital||"",pop:d.pop*NPC_POP,...(Number.isInteger(d.land)&&d.land>0?{land:d.land}:{})}));',
    cut(src, 'const ringMemo=new Map();', '\nfunction cityList(n)'),
    cut(src, 'let npcCityCache=null,npcCityLand=null;', '\nfunction cityEpochKey('),
    'const out={};for(const n of NPC_NATIONS){const cs=npcCities(n.id),own=npcCityLand.own,ei=npcCityLand.at[n.id],cap=MAP.npcLoc[n.id];if(ei===undefined)continue;',
    'const land=[];for(let c=0;c<MAP.N;c++)if(own[c]===ei&&MAP.T[c]>=2)land.push([hexDist(c,cap),c]);land.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);',
    'out[n.id]=[cap,cs.filter(c=>!c.cap).map(c=>c.c).sort((a,b)=>a-b),land.slice(0,KEPT).map(x=>x[1])];}return out;',
  ].join('\n');
  const MAP = { ...M, COLS: cols, ROWS: rows, N: cols * rows, nbr: M.nbr.slice() };
  const out = new Function('MAP', 'NPCS', 'TRIBES', 'KEPT', code)(MAP, npcs, tribes, LAND_KEPT);
  for (const [id, [cap, cities, land]] of Object.entries(out)) {
    if (!Number.isInteger(cap) || M.T[cap] < 2) throw new Error('npc-land: ' + id + ' has no capital on land');
    if (land[0] !== cap || cities.some(c => !land.includes(c) && land.length < LAND_KEPT)) throw new Error('npc-land: ' + id + '’s cities are not on its land');
  }
  return out;
}
