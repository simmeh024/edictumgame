// The Forbidden Reach, part 0 PR 10 (docs/forbidden-reach.md › "10. The computer nations, the second wave"): 25 more
// computer nations in the Reach, named as the first six are, of every size: small ones of a town or two, middling ones,
// eight with several cities joined by roads (four of them with bridges across straits), and two great powers of 200
// hexes each. Everything is run with the game's own code on the Reach's own generated map:
//   - the records: whole, named in the Reach's way, with edicts, buildings and flags the game has;
//   - where they stand: the first six keep their capitals (wave), the named ones stand on their landmass (on), the
//     bridge builders on a strait;
//   - the land: the two great powers hold 200 hexes (land, npcLandOf), the others what their people give them;
//   - the cities: as many as their names for the larger ones, spread over their land; the real regions' rule unchanged;
//   - the roads and bridges (frNpcRoutes): routes a player's record could hold (mpRouteShape), each road from a city over
//     the nation's own land, each bridge over water between two parts of it; the same every time;
//   - and nothing of it reaches a real region.
// The browser half is in test/forbidden-region-e2e.mjs (the great powers' land, the cities, every route open).
// Run with: node --test test/forbidden-nations.test.mjs
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapKit } from '../scripts/bake-maps.mjs';
import { gameSource } from '../game/source.mjs';

const game = gameSource();
const DATA = JSON.parse(readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
const FR = 'forbidden';
const line = re => { const m = game.match(re); assert.ok(m, String(re)); return m[0]; };
const fn = name => { const i = game.indexOf('\nfunction ' + name + '('); assert.ok(i >= 0, name); let j = game.indexOf('{', i), d = 0; for (; j < game.length; j++) { const c = game[j]; if (c === '{') d++; else if (c === '}' && --d === 0) break; } return game.slice(i + 1, j + 1); };
const cut = (a, b) => { const i = game.indexOf(a); assert.ok(i >= 0, a); const j = game.indexOf(b, i); assert.ok(j > i, b); return game.slice(i, j); };

const kit = mapKit(game, FR, {}, false), MAP = kit.generate(), REG = kit.REG;
const NPCS = REG.npcs, FIRST = NPCS.slice(0, 6), WAVE = NPCS.slice(6);
const POLICIES = new Set([...cut('const POLICIES = {', '\n};').matchAll(/(?:^|,)\s*(\w+):\['/gm)].map(m => m[1]));
const BUILDINGS = new Set([...cut('const BUILDINGS={', '\n};').matchAll(/^\s+(\w+):\{n:/gm)].map(m => m[1]));
const CONFLICTS = new Function('POLICIES', 'return ' + line(/const POLICY_CONFLICTS=[^\n]+/).slice('const POLICY_CONFLICTS='.length))(Object.fromEntries([...POLICIES].map(k => [k, 1])));

/* the game's land, cities and networks for the Reach's computer nations, run on its map as the page runs them */
const NPC_POP = 0.5;
const NPC_NATIONS = NPCS.map(d => ({ id: d.id, name: d.name, capital: d.capital, pop: d.pop * NPC_POP, ...(Number.isInteger(d.land) && d.land > 0 ? { land: d.land } : {}) }));
const kitCode = [
  line(/^function hash\(str\)[^\n]+/m), line(/^const STEP=[^\n]+/m),
  line(/^const hlt=[^\n]+/m), line(/^function hpush[^\n]+/m), line(/^function hpop[^\n]+/m), line(/^function hexDist\(a,b\)[^\n]+/m),
  line(/^MAP\.nbrFlat=MAP\.nbr\.slice\(\);/m),
  (() => { const a = game.indexOf('(()=>{const C=MAP.COLS,R=MAP.ROWS,nb=MAP.nbr'); assert.ok(a > 0, 'the globe wrap'); return game.slice(a, game.indexOf('})();', a) + 5); })(),
  line(/^const budgetOf=[^\n]+/m), line(/^const npcLand=[^\n]+/m), line(/^const npcLandOf=[^\n]+/m), line(/^const weightOf=[^\n]+/m),
  fn('grow'), line(/^const ringMemo=[^\n]+/m), fn('ringCells'), 'const CITY_MIN_DIST=4;',
  cut('let npcCityCache=null', 'function cityEpochKey('),
  line(/^const MP_TYPES=[^\n]+/m), line(/^const MP_BRIDGE=[^\n]+/m), line(/^const mpAdjacent=[^\n]+/m),
  'const MP_CNL={len:15},MP_SEA_REACH=14,MP_TUNNEL=6,DAY=864e5,mpCell=c=>Number.isInteger(c)&&c>=0&&c<MAP.N;', fn('mpRouteShape'), fn('mpBuildMs'),
  cut("const FR_NET_T0=", "/* the Reach's computer nations with a network carry it"),
  'return {grow,npcCities,frNpcRoutes,mpRouteShape,npcLandOf,npcWeight,land:()=>npcCityLand};'
].join('\n');
const world = () => new Function('MAP', 'NPC_NATIONS', 'NPC_CITY_DEF', 'REG', 'REG_BY_ID', 'NPC_POP', kitCode)(
  { ...MAP, nbr: MAP.nbr.slice() }, NPC_NATIONS, Object.fromEntries(NPCS.map(d => [d.id, d.cities])), REG, { [FR]: REG }, NPC_POP);
const W = world();
const byId = Object.fromEntries(NPCS.map(d => [d.id, d]));

test('25 more computer nations, after the first six, whole and named in the Reach’s way', () => {
  assert.equal(NPCS.length, 31, '6 + 25');
  assert.deepEqual(FIRST.map(d => d.id), ['nullmark', 'errata', 'palimpsest', 'marginalia', 'keyline', 'overleaf'].map(s => 'npc-forbidden-' + s), 'the first six, as they were');
  assert.ok(FIRST.every(d => d.wave === undefined && d.land === undefined && !d.roads && !d.bridges && !d.on), 'and unchanged in what they carry');
  assert.ok(WAVE.every(d => d.wave === 2), 'the 25 are the second wave');
  const words = NPCS.flatMap(d => [d.name, d.capital, ...d.cities.names]);
  assert.equal(new Set(words).size, words.length, 'no name, capital or city twice');
  const real = new Set(DATA.regions.flatMap(R => R.npcs.map(n => n.name)));
  for (const d of WAVE) {
    assert.match(d.id, /^npc-forbidden-[a-z]+$/, d.id);
    assert.equal(real.has(d.name), false, d.name + ' is no real region’s nation');
    for (const k of ['name', 'pretitle', 'motto', 'capital', 'leader', 'currency', 'animal', 'demonym', 'sport', 'dish', 'faith', 'lang']) assert.ok(typeof d[k] === 'string' && d[k].trim(), d.id + ' has ' + k);
    assert.ok(d.s.length === 20 && d.s.every(v => Number.isInteger(v) && v >= 0 && v <= 100), d.id + '’s statistics');
    assert.ok(d.pol.length >= 3 && d.pol.every(p => POLICIES.has(p)), d.id + '’s edicts are the game’s: ' + d.pol.filter(p => !POLICIES.has(p)));
    for (const [a, b] of CONFLICTS) assert.ok(!(d.pol.includes(a) && d.pol.includes(b)), d.id + ' holds ' + a + ' and ' + b);
    assert.ok(d.fx.length === 3 && d.voice.sign && d.voice.open && d.voice.lines.length === 3, d.id + '’s facts and letters');
    assert.ok(['band', 'bi-h', 'bi-v', 'border', 'canton', 'centre', 'chevron', 'cross', 'diag', 'pale', 'plain', 'quarters', 'saltire', 'stripes', 'tri-h', 'tri-v'].includes(d.flag.p) && d.flag.c.length === 3 && d.flag.c.every(c => /^#[0-9A-F]{6}$/.test(c)), d.id + '’s flag');
    assert.ok(['coast', 'inland', 'isle'].includes(d.home) && d.hawk >= 0 && d.hawk <= 1 && d.room > 1 && d.room < 2, d.id + '’s place and temper');
    const c = d.cities, all = [c.cap, ...c.extra].flat();
    assert.ok(c.names.length >= 1 && c.extra.length >= c.names.length && all.every(b => BUILDINGS.has(b)), d.id + '’s cities and buildings: ' + all.filter(b => !BUILDINGS.has(b)));
  }
  /* on the server too, carried apart with the region (tools/build-civic.mjs) */
  assert.deepEqual(DATA.hidden.npcs.map(n => n.id), NPCS.map(d => d.id), 'civic-data.json has all 31, with the region');
});

test('of every size: small ones, middling ones, several cities, and two great powers of 200 hexes', () => {
  const great = WAVE.filter(d => d.land === 200);
  assert.deepEqual(great.map(d => d.name), ['Graticule', 'Mappa Mundi'], 'the two great powers');
  const small = WAVE.filter(d => d.pop < 10), mid = WAVE.filter(d => d.pop >= 25 && d.pop < 70 && !d.land), many = WAVE.filter(d => d.cities.names.length > 2);
  assert.ok(small.length >= 8, small.length + ' small ones');
  assert.ok(mid.length >= 6, mid.length + ' middling ones');
  assert.equal(many.length, 8, 'eight with several cities');
  assert.ok(many.every(d => d.roads && d.land >= 48), 'each of them with roads, and land for its cities');
  assert.deepEqual(WAVE.filter(d => d.bridges > 0).map(d => d.name).sort(), ['Graticule', 'Mappa Mundi', 'Portolan', 'Rhumbline'], 'four that build bridges');
  /* no real region's record carries any of the new fields, so the real nations' land, cities and capitals are as before */
  const real = new Function(cut('const REGIONS_EXTRA=', 'const REGION_MER=') + cut('const REGION_MER=', 'const REGION_FR=') + 'return REGIONS_EXTRA.concat([REGION_MER]);')();
  const realNpcs = real.flatMap(R => R.npcs || []);
  assert.ok(realNpcs.length > 100, realNpcs.length + ' real computer nations');
  for (const x of realNpcs) for (const k of ['land', 'wave', 'roads', 'bridges', 'on']) assert.equal(x[k], undefined, x.id + ' has no ' + k);
  /* every city list in the game (the regions' and Meridian's own table) with more than two names is the Reach's */
  const at = game.indexOf('const REGION_FR='), end = game.indexOf('const REGIONS=[REGION_MER]');
  const longer = [...game.matchAll(/names:\[([^\]]*)\]\s*,\s*cap:\[/g)].filter(m => [...m[1].matchAll(/'[^']*'/g)].length > 2);
  assert.equal(longer.length, 8);
  assert.ok(longer.every(m => m.index > at && m.index < end), 'no real nation has more than two city names');
});

test('where they stand: the first six where they were, the named on their landmass, the bridge builders by a strait', () => {
  const loc = MAP.npcLoc, cells = Object.values(loc);
  assert.equal(Object.keys(loc).length, 31, 'every one has a capital');
  assert.equal(new Set(cells).size, 31, 'each its own');
  assert.ok(cells.every(c => MAP.T[c] >= 2), 'on land');
  /* the first six placed alone stand exactly where they stand among all 31: the second wave is placed after them */
  const place = new Function('HEX_W', 'hash', cut('function placeNpcs(', 'function genChartMap(') + 'return placeNpcs;')(Math.sqrt(3) * 10, s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; });
  const alone = place(MAP, MAP.T, { comp: MAP.comp, comps: MAP.comps, coast: MAP.coast }, FIRST);
  for (const d of FIRST) assert.equal(loc[d.id], alone[d.id], d.name + ' keeps its capital');
  assert.deepEqual(place(MAP, MAP.T, { comp: MAP.comp, comps: MAP.comps, coast: MAP.coast }, NPCS), loc, 'and the map’s capitals are the placement’s');
  for (const d of WAVE.filter(d => d.on)) assert.equal(MAP.comps[MAP.comp[loc[d.id]]].name, d.on, d.name + ' stands on ' + d.on);
  const dist = (a, b) => Math.hypot(MAP.cx[a] - MAP.cx[b], MAP.cy[a] - MAP.cy[b]) / (Math.sqrt(3) * 10);
  for (const d of WAVE.filter(d => d.land === 200)) for (const o of NPCS) if (o !== d) assert.ok(dist(loc[d.id], loc[o.id]) >= 9, d.name + ' has room from ' + o.name);
});

test('the land: the great powers hold 200 hexes, the rest what their people give them', () => {
  const nl = NPC_NATIONS.map(x => ({ id: x.id, n: x, cap: MAP.npcLoc[x.id], budget: W.npcLandOf(x, x.pop), w: W.npcWeight(x.pop) })).sort((a, b) => a.id < b.id ? -1 : 1);
  const { grown } = W.grow(nl, null);
  for (const [i, e] of nl.entries()) {
    const d = byId[e.id];
    assert.equal(grown[i], e.budget, d.name + ' grows to the land it is due: ' + grown[i] + ' of ' + e.budget);
    if (d.land) assert.equal(e.budget, d.land, d.name + ' is due its own land');
  }
  assert.deepEqual(['npc-forbidden-graticule', 'npc-forbidden-mappamundi'].map(id => grown[nl.findIndex(e => e.id === id)]), [200, 200]);
  assert.ok(WAVE.filter(d => d.pop < 10).every(d => grown[nl.findIndex(e => e.id === d.id)] <= 9), 'the small ones a handful of hexes');
  /* a record without land: exactly the land its people give it, as before */
  assert.equal(W.npcLandOf({ pop: 48 }, 48), W.npcLandOf({ pop: 48, land: 0 }, 48));
  assert.equal(W.npcLandOf({ pop: 48, land: 'x' }, 48), W.npcLandOf({}, 48), 'only a whole number counts');
});

test('the cities: one for each name the larger ones have, spread over their land', () => {
  const L = (W.npcCities('npc-forbidden-graticule'), W.land());
  for (const d of NPCS) {
    const cs = W.npcCities(d.id), own = c => L.own[c] === L.at[d.id];
    assert.equal(cs[0].c, MAP.npcLoc[d.id], d.name + '’s first city is its capital');
    assert.ok(cs.every(c => own(c.c) && MAP.T[c.c] >= 2), d.name + '’s cities stand on its land');
    if (d.cities.names.length > 2) {
      assert.equal(cs.length, 1 + Math.min(d.cities.names.length, Math.floor((d.land || 0) / 16)), d.name + ' has a city for each 16 hexes, as far as its names go');
      for (const a of cs) for (const b of cs) if (a !== b) assert.ok(Math.abs(a.c - b.c) > 0 && hexd(a.c, b.c) >= 4, d.name + '’s cities stand 4 hexes apart');
    } else assert.ok(cs.length <= 3, d.name + ' keeps the old rule');
  }
  assert.equal(W.npcCities('npc-forbidden-graticule').length, 7, 'Graticule: its capital and six cities');
  assert.equal(W.npcCities('npc-forbidden-kerning').length, 1, 'Kerning: its capital alone');
});
function hexd(a, b) { const C = MAP.COLS, ar = Math.floor(a / C), ac = a % C, br = Math.floor(b / C), bc = b % C, dq = (ac - (ar - (ar & 1)) / 2) - (bc - (br - (br & 1)) / 2), dr = ar - br, f = q => (Math.abs(q) + Math.abs(dr) + Math.abs(q + dr)) / 2; return Math.min(f(dq), f(dq - C), f(dq + C)); }

test('the roads and bridges: routes a player’s record could hold, over the nation’s own land and across its straits', () => {
  const L = W.land();
  let roads = 0, bridges = 0;
  for (const d of NPCS) {
    const rs = W.frNpcRoutes(d.id), cs = new Set(W.npcCities(d.id).map(c => c.c)), own = c => L.own[c] === L.at[d.id] && MAP.T[c] >= 2;
    if (!d.roads && !d.bridges) { assert.equal(rs.length, 0, d.name + ' has none'); continue; }
    assert.ok(rs.length > 0, d.name + ' has a network');
    assert.equal(new Set(rs.map(r => r.id)).size, rs.length, d.name + '’s routes each have their own id');
    for (const r of rs) {
      assert.deepEqual(W.mpRouteShape(r), r, d.name + ' ' + r.id + ' has the shape of a player’s route');
      assert.ok(r.reg === FR && r.d < Date.UTC(2026, 11, 1), r.id + ' is the Reach’s, and finished long ago');
      if (r.k === 'road') { roads++; assert.ok(r.path.every(own), r.id + ' runs over its own land'); assert.ok(cs.has(r.a), r.id + ' starts at a city'); }
      else { bridges++; assert.equal(r.k, 'bridge'); assert.ok(own(r.a) && own(r.b) && r.path.slice(1, -1).every(c => MAP.T[c] < 2) && r.path.length >= 3, r.id + ' crosses water between two parts of its land'); }
    }
    /* every city is on a road, or at the end of a bridge (a city on an islet of its land) */
    if (d.roads) for (const c of cs) if (c !== MAP.npcLoc[d.id]) assert.ok(rs.some(r => r.a === c || r.b === c), d.name + '’s city at ' + c + ' is on a road or a bridge');
  }
  assert.ok(roads >= 25 && bridges >= 4, roads + ' roads, ' + bridges + ' bridges');
  for (const id of ['npc-forbidden-graticule', 'npc-forbidden-mappamundi', 'npc-forbidden-portolan', 'npc-forbidden-rhumbline']) assert.ok(W.frNpcRoutes(id).some(r => r.k === 'bridge'), id + ' has a bridge');
  /* the same on every page */
  const again = world();
  for (const d of NPCS) assert.deepEqual(again.frNpcRoutes(d.id), W.frNpcRoutes(d.id), d.name + '’s network is the same every time');
});

test('in the page: only the Reach’s nations carry a network, worked out and never saved, and their routes count as at home', () => {
  const tail = cut("/* the Reach's computer nations with a network carry it", 'if(typeof window.EDICTUM_PROBE');
  assert.match(tail, /if\(REG\.id===REGION_FR\.id\)/, 'only in the Reach');
  assert.match(tail, /enumerable:false/, 'not enumerable, so never written anywhere');
  assert.match(fn('mpRouteStatus'), /r\.reg!==\(own\.npc\?REG\.id:own\.n\.reg\)/, 'a computer nation’s routes are in the region it is');
  assert.match(game, /x\.budget=x\.cm\?CORE_HEXES:x\.npc\?npcLandOf\(x\.n,x\.pop\):budgetOf\(x\.pop\);/, 'the territory honours land');
  assert.match(fn('npcCities'), /budget:npcLandOf\(x,x\.pop\)/, 'and so do the cities');
  assert.match(game, /answered:d\.fx\.map\(fx=>\(\{id:'npc',o:0,t:0,fx\}\)\),inbox:\[\],log:\[\],\.\.\.\(Number\.isInteger\(d\.land\)&&d\.land>0\?\{land:d\.land\}:\{\}\)\};/, 'a nation carries land only when its record has it');
});
