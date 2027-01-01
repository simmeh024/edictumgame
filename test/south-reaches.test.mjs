// The Southern Reaches (4 Dec 2026): every region grows a second time, by rows added below the map and never beside it.
// A hex's number is row × width + column, so the map as it was (the frontier's grid, 19 Nov to 4 Dec) is exactly the
// first FRONT_N hexes of the map as it is now: nothing a player holds moves or is numbered anew, and every draw made on
// the old map (sites, deposits, biomes, rivers, finds) is made as it was. The new land holds the lost tribes.
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mapKit} from '../scripts/bake-maps.mjs';
import {freeCity, fcPop, FC_STORM_MS, FC_STORM_LOSS, P_MIN, P_MAX, tribesOf} from '../functions/free-cities.js';
import {ppRound} from '../functions/people-rules.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const DATA = JSON.parse(readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
const DAY = 86400000;

function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
function line(start) {
  const at = src.indexOf('\n' + start);
  assert.ok(at >= 0, start + ' is found');
  return src.slice(at + 1, src.indexOf('\n', at + 1));
}
const fnv = (a, n) => { let h = 2166136261; for (let i = 0; i < n; i++) h = Math.imul(h ^ a[i], 16777619); return (h >>> 0).toString(16).padStart(8, '0'); };
const fnvS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); };
const hexDistIn = new Function(line('function hexDistIn(a,b,C){') + '\nreturn hexDistIn;')();
const [SOUTH_LAND, SOUTH_GAP] = line('const SOUTH_LAND=').match(/SOUTH_LAND=(\d+),SOUTH_GAP=(\d+)/).slice(1).map(Number);
const TC = (() => {
  const a = src.indexOf('/* tribes-core */'), b = src.indexOf('/* tribes-core end */');
  assert.ok(a > 0 && b > a, 'the tribes-core marks are there');
  return new Function(line('function hash(str){') + '\n' + src.slice(a, b) + '\nreturn {TRIBE_KINDS,TRIBE_N,TRIBE_PER,TRIBE_GAP,tribePpOf,hash};')();
})();

/* The old map, taken from origin/main (1f336b4) on 4 Dec 2026 before the Southern Reaches: the first FRONT_N hexes'
   terrain, coast distances and biomes, the landmasses on them (name and size), the computer capitals and the iron
   deposits. The map below them is new; these must never change. */
const OLD = {
  greywater: { n: 88608, T: 'e739f465', coast: 'c4b9df3d', biome: '08b8aa20', comps: 'fa989b7e', npc: 'aaacc1cd', iron: '6e72fdb1' },
  meridian: { n: 128892, T: 'fb21bc88', coast: 'cb48e51f', biome: 'd0294185', comps: '9703f0c2', npc: '92fbfa5d', iron: '767bb894' },
  coralreach: { n: 164154, T: '7eb8bd6a', coast: '61ef02db', biome: '379b0577', comps: '40dd3a91', npc: '83332488', iron: '8c0d7a49' },
  ironsteppe: { n: 77488, T: '5701462f', coast: '49a37628', biome: 'b45d52b5', comps: '8d6924b6', npc: '8ce1c015', iron: '20aa8c96' }
};
const KITS = new Map();
const kitOf = id => { if (!KITS.has(id)) { const kit = mapKit(src, id, {}, true); KITS.set(id, { kit, M: kit.generate() }); } return KITS.get(id); };

for (const id of Object.keys(OLD)) test(`${id}: the old map is kept hex for hex, and the Southern Reaches lie below it`, () => {
  const { kit, M } = kitOf(id), n = kit.FRONT_N, want = OLD[id];
  assert.equal(n, kit.MAP_COLS * kit.FRONT_ROWS, 'the old map is the first FRONT_ROWS rows');
  assert.equal(n, want.n, 'of the width and height it had');
  assert.ok(kit.MAP_ROWS > kit.FRONT_ROWS, 'rows were added');
  assert.equal(M.COLS, kit.MAP_COLS, 'and none beside it: the rows are as wide as they were');
  const comps = M.comps.filter(c => c.cells[0] < n).map(c => c.name + ':' + c.size).join('|');
  const npc = JSON.stringify(Object.fromEntries(Object.entries(M.npcLoc).filter(([, c]) => c < n)));
  const iron = []; for (let i = 0; i < n; i++) if (kit.IRON_DEP[i]) iron.push(i);
  assert.deepEqual({ n, T: fnv(M.T, n), coast: fnv(Int32Array.from(M.coast.subarray(0, n)), n), biome: fnv(kit.BIOME, n), comps: fnvS(comps), npc: fnvS(npc), iron: fnvS(iron.join(',')) }, want,
    'terrain, coasts, biomes, landmasses, computer capitals and deposits of the old map are as they were');
  assert.ok(Object.values(M.npcLoc).every(c => c < n), 'every computer nation stays on the old map');
  // open sea first, so no landmass of the old map grows or joins a new one
  for (let r = kit.FRONT_ROWS; r < kit.FRONT_ROWS + SOUTH_GAP; r++) for (let c = 0; c < M.COLS; c++) assert.ok(M.T[r * M.COLS + c] < 2, `row ${r} is open sea`);
  for (const c of M.comps) assert.ok(c.cells.every(h => h < n) || c.cells.every(h => h >= n), `${c.name || 'a landmass'} lies on one side only`);
  // about SOUTH_LAND hexes of new land, in a few large lands
  let land = 0; for (let i = n; i < M.N; i++) if (M.T[i] >= 2) land++;
  assert.ok(land >= SOUTH_LAND * 0.85 && land <= SOUTH_LAND * 1.15, `${id} has about ${SOUTH_LAND} hexes of new land: ${land}`);
  const big = M.comps.filter(c => c.cells[0] >= n && c.size >= 1000);
  assert.ok(big.length >= 2 && big.reduce((a, c) => a + c.size, 0) >= land * 0.6, 'most of it in large lands');
  // every sizeable new land has a name, and no name is used twice on the map
  const named = M.comps.filter(c => c.name);
  assert.equal(new Set(named.map(c => c.name)).size, named.length, 'no two landmasses share a name');
  for (const c of M.comps) if (c.cells[0] >= n && c.size >= 140) assert.ok(c.name, 'a new land of ' + c.size + ' hexes has a name');
});

test('the rows below the old map run on to at most 80° and the old rows keep their latitude', () => {
  for (const id of ['meridian', 'greywater', 'frostmarch']) {
    const kit = mapKit(src, id), R = kit.REG;
    const lat = new Function('REG_MER', 'LEG', 'REG', 'CHART_ROWS', 'FRONT_ROWS', 'MAP_ROWS', fn('regLat0') + fn('regLat') + '\nreturn {regLat0,regLat};')(
      kit.REG_MER, { oy: 0 }, R, kit.CHART_ROWS, kit.FRONT_ROWS, kit.MAP_ROWS);
    for (let r = 0; r < kit.FRONT_ROWS; r += 7) assert.equal(lat.regLat(r), lat.regLat0(r), `${id} row ${r} keeps its latitude`);
    let prev = lat.regLat(kit.FRONT_ROWS - 1), dir = Math.sign(lat.regLat(kit.FRONT_ROWS - 1) - lat.regLat(0));
    for (let r = kit.FRONT_ROWS; r < kit.MAP_ROWS; r++) {
      const v = lat.regLat(r);
      assert.ok(Math.abs(v) <= 80 + 1e-9, `${id} row ${r}: ${v}`);
      if (dir) assert.ok(Math.sign(v - prev) === dir || v === prev, `${id} runs on the same way at row ${r}`);
      prev = v;
    }
  }
});

/* The lost tribes: TRIBE_N villages on each region's new land, the same for every page and for the referee
   (functions/civic-data.json, which tools/build-civic.mjs draws with the game's own tribeDraw) */
test('every region has its lost tribes on the new land, apart and of mixed kinds', () => {
  const { TRIBE_KINDS, TRIBE_N, TRIBE_PER, TRIBE_GAP, tribePpOf, hash } = TC;
  assert.equal(TRIBE_N, 6);
  for (const R of DATA.regions) {
    const kit = mapKit(src, R.id);
    if (R.id === 'terra') { assert.deepEqual(R.tribes || [], [], 'Terra, which did not grow, has none'); continue; }
    assert.ok(Array.isArray(R.tribes) && R.tribes.length === TRIBE_N, `${R.id} has ${TRIBE_N} tribes`);
    const per = {};
    for (const [c, k, x, pp] of R.tribes) {
      assert.ok(Number.isInteger(c) && c >= kit.FRONT_N && c < kit.MAP_COLS * kit.MAP_ROWS, `${R.id}: tribe at ${c} is on the new land`);
      assert.ok(TRIBE_KINDS[k], `${R.id}: ${k} is a kind`);per[k] = (per[k] || 0) + 1;
      assert.match(x, /^[A-Z][a-z]{2,9}$/, 'a name of its own');
      assert.equal(pp, tribePpOf(R.id, c, k, hash), 'its people as the game works them out');
      assert.ok(pp >= TRIBE_KINDS[k].pp[0] && pp <= TRIBE_KINDS[k].pp[1]);
    }
    for (const k of Object.keys(per)) assert.ok(per[k] <= TRIBE_PER, `${R.id}: no more than ${TRIBE_PER} ${k}`);
    assert.equal(new Set(R.tribes.map(t => t[2])).size, TRIBE_N, `${R.id}: no two share a name`);
    for (let a = 0; a < TRIBE_N; a++) for (let b = a + 1; b < TRIBE_N; b++)
      assert.ok(hexDistIn(R.tribes[a][0], R.tribes[b][0], kit.MAP_COLS) > TRIBE_GAP, `${R.id}: tribes ${a} and ${b} are more than ${TRIBE_GAP} hexes apart`);
    assert.deepEqual(tribesOf(R.id), R.tribes, 'the referee reads them');
  }
});

/* The game's own sites, on the map as it was before the Southern Reaches (the frontier's) or the whole map of today */
function sitesOn(region, south) {
  const PARTS = [['const LEG={', '/* a stable key for per-hex randomness'], ['/* hex geometry for a grid', '/* older Meridian records (map version 2)'], ['const HEX_R=10,', '\nconst MAP=bakedMap()']];
  const TABLES = [['function climateOf(cell){', '\n/* figures the Statistics page'], ['const CELL_RES=(()=>{', '/* large iron deposits'], ['/* large iron deposits', '\nconst resName='], ['const BIOME=', '\nfunction terrName']];
  const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a + ' is found'); return src.slice(i, j); };
  const code = [line('function rng(seed){'), line('const clamp = '), ...PARTS.map(([a, b]) => cut(a, b)), line('function hash(str){'),
    'const MAP=' + (south ? 'genMap()' : 'genFrontMap()') + ';const SOUTH=MAP.N>FRONT_N;',
    line('function cellKey(i){'), ...TABLES.map(([a, b]) => cut(a, b)), line('function hexDist(a,b){'), line('function hexDistIn(a,b,C){'), line('const BIOME_KEY='),
    'const MAP_T0=MAP.T.slice();', cut('const LAKE_MAX=', 'const claimLand='), cut('const SITE_KINDS={', '/* a site the player may see'),
    'return {MAP,SITES,TRIBE_KINDS,LOST_KINDS,LOST2_KINDS,TI_KINDS,FRONT_N};'].join('\n');
  const store = { 'statehood.nation.v1': JSON.stringify({ name: 'Baker', reg: region }) };
  return new Function('localStorage', 'window', 'performance', code)({ getItem: k => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null }, {}, { now: () => Date.now() });
}
for (const id of ['greywater', 'meridian']) test(`${id}: the sites of the old map keep their indices; the new land's come after, the tribes last`, () => {
  const old = sitesOn(id, false), now = sitesOn(id, true), n = now.FRONT_N, ti = s => !!now.TI_KINDS[s.k];
  /* Terra Incognita (the Map Room's tier III, 14 Dec 2026) is seeded after every other site, each map its own: set apart */
  const S = now.SITES.filter(s => !ti(s)), O = { SITES: old.SITES.filter(s => !ti(s)) };
  assert.ok(now.SITES.length > S.length && now.SITES.slice(S.length).every(ti), 'Terra Incognita comes after every other site');
  assert.ok(old.SITES.slice(O.SITES.length).every(ti), 'on the old map too');
  assert.equal(old.MAP.N, n);
  assert.ok(S.length > O.SITES.length);
  O.SITES.forEach((s, i) => assert.deepEqual([S[i].c, S[i].k, S[i].x, !!S[i].lost], [s.c, s.k, s.x, !!s.lost], `site ${i} is the one it was`));
  const added = S.slice(O.SITES.length);
  assert.ok(added.every(s => s.c >= n), 'every new site is on the new land');
  const tribes = added.filter(s => s.tribe);
  assert.deepEqual(tribes.map(s => [s.c, s.k, s.x]), DATA.regions.find(r => r.id === id).tribes.map(t => [t[0], t[1], t[2]]), 'the tribes are the referee\'s');
  assert.ok(S.slice(S.length - tribes.length).every(s => s.tribe), 'and come last');
  const plain = added.filter(s => !s.tribe && !s.lost), lost = added.filter(s => s.lost);
  assert.ok(plain.length >= 30, 'the new land has sites to explore: ' + plain.length);
  assert.ok(lost.length >= 6, 'and lost places: ' + lost.length);
  assert.equal(new Set(now.SITES.map(s => s.c)).size, now.SITES.length, 'no hex is two sites');
  for (const t of tribes) assert.ok(added.every(s => s === t || hexDistIn(s.c, t.c, now.MAP.COLS) > 1), 'no site at a tribe\'s door');
});

/* ── the referee: first contact, and a village taken by force ── */
function fakeDb(docs) {
  const store = new Map(Object.entries(docs).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]));
  const snap = path => { const v = store.get(path); return { exists: v !== undefined, id: path.split('/').pop(), get: k => v && v[k], data: () => v && JSON.parse(JSON.stringify(v)) }; };
  return {
    store, doc: path => ({ path, id: path.split('/').pop(), get: async () => snap(path) }),
    runTransaction: async f => f({ get: async r => snap(r.path), getAll: async (...rs) => rs.map(r => snap(r.path)), set: (r, v) => store.set(r.path, JSON.parse(JSON.stringify(v))) })
  };
}
const record = s => s.data().rec, regOf = s => s.get('reg') || 'meridian';
test('the referee: a tribe is met once, then courted like a free city or stormed at the odds, held to its bounds', async () => {
  const now = 3e12, mk = (name, log = []) => ({ reg: 'r', rec: { name, pop: 100, popAt: now, cities: [{ c: 5 }], claims: [], log } });
  const db = fakeDb({ 'nations/a': mk('Avaria'), 'nations/b': mk('Borland'), 'nations/x': { reg: 'other', rec: { pop: 5 } } });
  const tribes = reg => reg === 'r' ? [[500, 'reed', 'Karuai', 0.6], [900, 'cliff', 'Obunar', 0.3]] : [];
  const ask = (uid, data, t = now, roll = 0) => freeCity(db, uid, data, { record, regOf, now: t, rand: () => roll, tribes });
  assert.deepEqual(await ask('a', { k: 'meet', c: 501 }), { ok: false, why: 'gone' }, 'only a village the map has');
  assert.equal((await ask('x', { k: 'meet', c: 500 })).why, 'gone', 'in the region of the nation that asks');
  const m = await ask('a', { k: 'meet', c: 500 });
  assert.ok(m.ok && m.met);assert.equal(m.id, 'r_500');
  assert.deepEqual({ k: m.doc.k, st: m.doc.st, nm: m.doc.nm, pop: m.doc.pop, mt: m.doc.mt, c: m.doc.c }, { k: 'tribe', st: 'free', nm: 'Karuai', pop: 0.6, mt: 'a', c: 500 });
  const again = await ask('b', { k: 'meet', c: 500 }, now + DAY);
  assert.ok(again.ok);assert.equal(again.met, false, 'met once');assert.equal(db.store.get('freeCities/r_500').mt, 'a', 'by the first nation to find it');
  // courted as a free city is
  assert.ok((await ask('b', { k: 'court', id: 'r_500' })).ok);
  // stormed: the odds the game worked out, a number, held to P_MIN…P_MAX
  assert.equal((await ask('a', { k: 'storm', id: 'r_500' })).why, 'request', 'odds are needed');
  assert.equal((await ask('a', { k: 'storm', id: 'r_500', p: NaN })).why, 'request');
  await ask('a', { k: 'free', c: 5, nm: 'Kaltheim', pp: 80 });
  assert.equal((await ask('b', { k: 'storm', id: 'r_5', p: 0.9 })).why, 'request', 'a free city is not stormed');
  const lost = await ask('a', { k: 'storm', id: 'r_500', p: 5 }, now, P_MAX + 0.001);
  assert.ok(lost.ok);assert.equal(lost.win, false, 'odds above P_MAX are held to it');
  assert.equal(db.store.get('freeCities/r_500').st, 'free');assert.equal(db.store.get('freeCities/r_500').gw.a, 0, 'a failed attack ends any goodwill');
  assert.equal(db.store.get('freeCities/r_500').gw.b, 10, 'another nation\'s is kept');
  assert.equal((await ask('a', { k: 'storm', id: 'r_500', p: 1 }, now + FC_STORM_MS - 1)).why, 'soon', 'one attack a day');
  assert.ok((await ask('b', { k: 'storm', id: 'r_500', p: 0.2 }, now + 1, 0.5)).ok, 'each nation on its own clock');
  const t = now + FC_STORM_MS, won = await ask('a', { k: 'storm', id: 'r_500', p: 0.6 }, t, 0.59);
  assert.ok(won.ok && won.win);
  const d = db.store.get('freeCities/r_500');
  assert.deepEqual({ st: d.st, by: d.by, bt: d.bt, sw: d.sw }, { st: 'annexed', by: 'a', bt: t, sw: 'a' });
  assert.equal(d.pop, ppRound(fcPop({ pop: 0.6, at: now }, t) * (1 - FC_STORM_LOSS)), 'its people fewer by the fighting');assert.equal(won.pop, d.pop);
  assert.equal((await ask('b', { k: 'storm', id: 'r_500', p: 0.9 }, t + FC_STORM_MS)).why, 'annexed', 'a village taken is taken');
  // odds below P_MIN are held to it
  await ask('b', { k: 'meet', c: 900 });
  assert.ok((await ask('b', { k: 'storm', id: 'r_900', p: -3 }, now, P_MIN - 0.001)).win, 'a P_MIN chance remains');
  // and a nation that took a village by force is turned away by the free cities for a while, as one that sacked a city is
  db.store.get('nations/a').rec.log = [{ k: 'tbstorm', t }];
  db.store.set('freeCities/r_5', { ...db.store.get('freeCities/r_5'), gw: { a: 100 } });
  assert.equal((await ask('a', { k: 'vote', id: 'r_5' }, t)).why, 'harsh');
  assert.ok(P_MIN > 0 && P_MAX < 1);
});

test('the game keeps nations off a tribe\'s village and adds the tribes\' edicts last', () => {
  assert.match(src, /const claimLand=c=>[^\n]*&&!\(typeof tribeHeld==='function'&&tribeHeld\(c\)\);/, 'no claim on a village or the ring around it');
  assert.match(src, /const tb=typeof tribeBlk==='function'\?tribeBlk\(\):null;/, 'no core grows onto one');
  assert.match(src, /fcHarshMe=n=>[^\n]*l\.k==='tbstorm'/, 'the game counts a village stormed as harsh, as the referee does');
  const boot = src.indexOf("if(hot&&typeof hot.ready==='function')hot.ready(start);");
  const push = src.indexOf('for(const is of TB_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;');
  assert.ok(push > 0 && push < boot, 'the first-contact edicts are pushed');
  /* Gerald's ten (5 December, gerald.test.mjs) came after them, then the Academy of Music's (6 December, anthem.test.mjs), then the Assembly's summons, then Bartholomew the snail's, then the Bigger Hammer's, then the canal edict (7 December, canals.test.mjs), the echo of war's, the siege edicts, then the gold rush's (gold-town.test.mjs), the provincial titles' (11 December, province-titles.test.mjs), the money stories (14 December, money-stories.test.mjs), and nothing after those */
  const gr = src.indexOf('for(const is of GR_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;');
  assert.equal(src.indexOf('ISSUES.push(', push + 40), gr + 'for(const is of GR_ISSUES){is.fo=1;'.length, 'the next edicts pushed are Gerald’s');
  const an = src.indexOf('for(const is of AN_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;');
  assert.equal(src.indexOf('ISSUES.push(', gr + 60), an + 'for(const is of AN_ISSUES){is.fo=1;'.length, 'then the Academy of Music’s');
  const asj = src.indexOf('for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', an + 60), asj + 'for(const is of ASJ_ISSUES){is.fo=1;'.length, 'then the Assembly’s summons (assembly-summons.test.mjs)');
  const sn = src.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', asj + 60), sn + 'for(const is of SN_ISSUES){is.fo=1;'.length, 'then Bartholomew the snail’s (snail.test.mjs)');
  const bh = src.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', sn + 60), bh + 'for(const is of BH_ISSUES){is.fo=1;'.length, 'then the Bigger Hammer’s (bigger-hammer.test.mjs)');
  const cnl = src.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', bh + 60), cnl + 'for(const is of CNL_ISSUES){is.fo=1;'.length, 'then the canal edict (canals.test.mjs)');
  const ec = src.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', cnl + 60), ec + 'for(const is of EC_ISSUES){is.fo=1;'.length, 'then the echo of war’s (war-echo.test.mjs)');
  const csg = src.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', ec + 60), csg + 'for(const is of CSG_ISSUES){is.fo=1;'.length, 'then the siege edicts (city-sieges.test.mjs)');
  const gru = src.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', csg + 60), gru + 'for(const is of GRU_ISSUES){is.fo=1;'.length, 'then the gold rush’s (gold-town.test.mjs)');
  const plt = src.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', gru + 60), plt + 'for(const is of PLT_ISSUES){'.length, 'then the provincial titles’ (province-titles.test.mjs)');
  const mny = src.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', plt + 40), mny + 'for(const is of MNY_ISSUES){'.length, 'then the money stories (money-stories.test.mjs)');
  const aly = src.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', mny + 40), aly + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  const lnu = src.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', aly + 40), lnu + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  const jve = src.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', lnu + 40), jve + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ (joint-enterprises.test.mjs)');
  const sys = src.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', jve + 40), sys + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  const ifx = src.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', sys + 40), ifx + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act (infra-reach.test.mjs)');
  const ecn = src.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', ifx + 40), ecn + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts (economy-edicts.test.mjs)');
  const xd = src.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', ecn + 40), xd + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel (christmas-day.test.mjs)');
  const nu = src.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(src.indexOf('ISSUES.push(', xd + 45), nu + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United (nobody-united.test.mjs)');
  const aln = src.indexOf('for(const is of ALN_ISSUES){');
  assert.equal(src.indexOf('ISSUES.push(', nu + 45), src.indexOf('ISSUES.push(', aln), 'then the airline edicts (airline-edicts.test.mjs)');
  const mof = src.indexOf('ISSUES.push(', src.indexOf('for(const is of MOF_ISSUES){'));
  assert.equal(src.indexOf('ISSUES.push(', src.indexOf('ISSUES.push(', aln) + 5), mof, 'then the Mountain of Faces’ (mountain-of-faces.test.mjs)');
  const rno = src.indexOf('ISSUES.push(', src.indexOf('for(const is of RNO_ISSUES){'));
  assert.equal(src.indexOf('ISSUES.push(', mof + 5), rno, 'then the Great Renovation’s (great-renovation.test.mjs)');
  const gwy = src.indexOf('ISSUES.push(', src.indexOf('for(const is of GWY_ISSUES){'));
  assert.equal(src.indexOf('ISSUES.push(', rno + 5), gwy, 'then those about visitors from other regions (gateway-edicts.test.mjs)');
  const gat = src.indexOf('ISSUES.push(', src.indexOf('for(const is of GAT_ISSUES){'));
  assert.equal(src.indexOf('ISSUES.push(', gwy + 5), gat, 'then those about an Airport’s gates (gate-edicts.test.mjs)');
  assert.equal(src.indexOf('ISSUES.push(', gat + 5) > boot || src.indexOf('ISSUES.push(', gat + 5) < 0, true, 'and none after them, so no edict number moves');
  assert.match(src, /const SOUTH=MAP\.N>FRONT_N,[^\n]*SOUTH_AT=Date\.UTC\(2026,11,8\);/, 'finds dealt by time come on the new land from 8 Dec 2026 00:00 UTC: not before the release');
});
