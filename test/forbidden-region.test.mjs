// The Forbidden Reach, part 0 PR 5 (docs/forbidden-reach.md › "5. The region itself, hidden"): the region itself, in the
// game, in jobs/fx/world.mjs and in functions/civic-data.json, and hidden from everything of the real world.
//
//   - a snapshot of the region ids every list of the real world offers (test/region-ids.json, taken from main before the
//     region was added): REGIONS, the founding list, the World page, the Dispatch, the Council, the boards, the baked
//     maps, loadWorld().regions and civic-data.json's regions, all unchanged;
//   - REGION_FR is in REG_BY_ID and nowhere else, and nothing in the game ever walks REG_BY_ID, so none of the fifty
//     enumerations can reach it;
//   - its geography: land, landmasses and islands enough for about 30 testers and about 40 computer nations, drawn in
//     the page from its own baked file (maps-reach) and never baked into the real maps file;
//   - its computer nations: in no real region's list, on the page or on the server;
//   - loadWorld returns it apart as world.hidden, and civic-data.json carries it apart in the same way;
//   - the way in: admins only, and the observing tab reads the Reach's own database (src/shim.js).
// The saves are proved on the emulators (test/forbidden-region-save.test.mjs) and in a browser (test/forbidden-region-e2e.mjs).
// Run with: node --test test/forbidden-region.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from '../jobs/fx/world.mjs';
import { mapKit } from '../scripts/bake-maps.mjs';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = gameSource();
const shim = read('src/shim.js');
const DATA = JSON.parse(read('functions/civic-data.json'));
const SNAP = JSON.parse(read('test/region-ids.json'));
const FR = 'forbidden';

/* one function of the game, by name (as test/frontier.test.mjs takes them) */
function fn(name) {
  let at = game.indexOf('\nfunction ' + name + '(');
  if (at < 0) at = game.indexOf('\nasync function ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = game.indexOf('{', at), depth = 0;
  for (; i < game.length; i++) { const ch = game[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return game.slice(at + 1, i + 1);
}
const cut = (a, b) => { const i = game.indexOf(a); assert.ok(i >= 0, a); const j = game.indexOf(b, i); assert.ok(j > i, b); return game.slice(i, j); };

/* the game's regions and the lists built from them, run as the page runs them */
const lists = (() => {
  const code = cut('const REGIONS_EXTRA=', 'const REGION_MER=') + cut('const REGION_MER=', 'const REGION_FR=')
    + cut('const REGION_FR=', 'const REGIONS=[REGION_MER]')
    + '\nconst REGIONS=[REGION_MER].concat(REGIONS_EXTRA);\nconst REG_BY_ID=Object.fromEntries(REGIONS.concat([REGION_FR]).map(r=>[r.id,r]));\n'
    + 'const RCTRL={states:{}},REG=REG_BY_ID.meridian,FIRST_REG="greywater",CB_GEN={id:"general",name:"General discussion"},CBA={regs:null};\n'
    + fn('regDisabled') + fn('regMode') + fn('regionsByAvail') + fn('regionsForFounding') + fn('dspRegs') + fn('wacLat') + fn('wacOrder') + fn('cbaRegs')
    + '\nreturn {REGION_FR,REGIONS,REG_BY_ID,regions:REGIONS.map(r=>r.id),founding:regionsForFounding().map(r=>r.id),'
    + 'world:regionsByAvail().map(r=>r.id),dispatch:dspRegs().map(r=>r.id),council:wacOrder().map(r=>r.id),boards:[...cbaRegs()]};';
  return new Function(code)();
})();

test('the lists of the real world are exactly what they were before the region was added', () => {
  const now = { regions: lists.regions, founding: lists.founding, world: lists.world, dispatch: lists.dispatch, council: lists.council,
    boards: lists.boards, maps: mapKit(game, 'meridian').ids, loadWorld: loadWorld(game).regions.map(r => r.id), civicData: DATA.regions.map(r => r.id) };
  assert.deepEqual(Object.keys(now).sort(), Object.keys(SNAP).sort(), 'the snapshot covers the same lists');
  for (const k of Object.keys(SNAP)) assert.deepEqual(now[k], SNAP[k], k + ' is unchanged (test/region-ids.json, taken from main)');
  assert.equal(SNAP.regions.length, 45, 'the 45 real regions (27, the twelve of 19 Dec 2026 and the six of 1 Jan 2027)');
  for (const k of Object.keys(SNAP)) assert.ok(!SNAP[k].includes(FR) && !now[k].includes(FR), k + ' never names the Forbidden Reach');
});

test('REGION_FR is kept out of REGIONS: only REG_BY_ID knows it, and nothing in the game walks REG_BY_ID', () => {
  const R = lists.REGION_FR;
  assert.equal(R.id, FR);
  assert.equal(R.name, 'the Forbidden Reach');
  assert.equal(R.the, 'the Forbidden Reach');
  assert.equal(lists.REGIONS.some(x => x.id === FR), false, 'not in REGIONS');
  assert.equal(lists.REG_BY_ID[FR], R, 'in REG_BY_ID');
  assert.equal(Object.keys(lists.REG_BY_ID).length, lists.REGIONS.length + 1, 'REG_BY_ID holds the real regions and this one');
  /* the fifty enumerations all walk REGIONS; were one to walk REG_BY_ID it would find the Reach */
  assert.match(game, /^const REGIONS=\[REGION_MER\]\.concat\(REGIONS_EXTRA\);$/m, 'REGIONS is the real regions alone');
  for (const bad of [/Object\.keys\(REG_BY_ID\)/, /Object\.values\(REG_BY_ID\)/, /Object\.entries\(REG_BY_ID\)/, /\bin REG_BY_ID\b/, /\.\.\.REG_BY_ID/])
    assert.doesNotMatch(game, bad, 'nothing in the game enumerates REG_BY_ID: ' + bad);
  /* its French name, for the owner to change in one place (docs/forbidden-reach.md, the open points) */
  assert.match(game, /'Forbidden Reach':'Confins interdits'/, 'les Confins interdits in French');
});

test('its geography: land, landmasses and islands enough for the testers and the computer nations, generated in the page', () => {
  const kit = mapKit(game, FR, {}, false);
  assert.equal(kit.REG.id, FR, 'a page whose nation lives there builds the region');
  assert.equal(kit.MAP_COLS, kit.CHART_COLS, 'no frontier: the grid never grows');
  assert.equal(kit.MAP_ROWS, kit.FRONT_ROWS, 'and no Southern Reaches');
  const M = kit.generate();
  let land = 0; for (const t of M.T) if (t >= 2) land++;
  const sizes = M.comps.map(c => c.size).sort((a, b) => b - a);
  assert.ok(land > 40000, 'lots of land: ' + land + ' hexes');
  /* about 120 hexes a nation: room for 30 testers and the 40 computer nations of PR 10, many times over */
  assert.ok(land / 120 > 200, 'room for far more than the seventy nations the Reach will hold');
  assert.ok(sizes.length > 100, 'many landmasses: ' + sizes.length);
  assert.ok(sizes.filter(s => s >= 16 && s <= 420).length >= 25, 'and plenty of islands');
  assert.ok(sizes[0] < land * 0.3, 'no single continent takes the region over: biggest ' + sizes[0] + ' of ' + land);
  assert.ok(sizes[2] > 5000, 'three large landmasses: ' + sizes.slice(0, 3).join(', '));
  assert.equal(Object.keys(M.npcLoc).length, lists.REGION_FR.npcs.length, 'every computer nation has a capital on it');
  assert.ok(M.comps.filter(c => c.name).length >= 40, 'the landmasses that matter are named');
  /* never in the real maps file: scripts/bake-maps.mjs walks REGIONS, so the file every player loads has no entry for the
     Reach; its own baked file, maps-reach, only a tab in the Reach loads (test/reach-map.test.mjs) */
  assert.equal(mapKit(game, 'meridian').ids.includes(FR), false, 'the real maps file never bakes it');
});

test('its computer nations are in no real region’s list, on the page or on the server', () => {
  const npcs = lists.REGION_FR.npcs;
  /* six to start (PR 5), and 25 more in PR 10 (test/forbidden-nations.test.mjs) */
  assert.equal(npcs.length, 31, 'six and the second wave: ' + npcs.length);
  const ids = npcs.map(n => n.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const n of npcs) {
    assert.match(n.id, /^npc-forbidden-[a-z]+$/, n.id);
    for (const k of ['name', 'pretitle', 'motto', 'capital', 'leader', 'currency', 'animal', 'demonym']) assert.ok(typeof n[k] === 'string' && n[k], n.id + ' has ' + k);
    assert.equal(n.s.length, 20, n.id + ' has every statistic');
    assert.ok(n.s.every(v => Number.isInteger(v) && v >= 0 && v <= 100), n.id + '’s statistics are in range');
    assert.ok(Array.isArray(n.pol) && n.pol.length, n.id + ' has edicts');
    assert.ok(n.pop > 0 && n.fx.length === 3 && n.voice && n.cities, n.id + ' is whole');
  }
  const real = new Set(lists.REGIONS.flatMap(R => (R.npcs || []).map(n => n.id)));
  const mer = [...game.matchAll(/\{id:'(npc-[\w-]+)'/g)].map(m => m[1]);
  for (const id of ids) {
    assert.equal(real.has(id), false, id + ' is in no real region’s list in the game');
    assert.equal(mer.filter(x => x === id).length, 1, id + ' is written once');
  }
  const server = new Set(DATA.regions.flatMap(R => R.npcs.map(n => n.id)));
  for (const id of ids) assert.equal(server.has(id), false, id + ' is not among the server’s computer nations');
  assert.deepEqual(DATA.hidden.npcs.map(n => n.id), ids, 'they are carried apart, with the region');
  /* the referee (functions/alliances.js NPC) kept one table for the whole instance until PR 6, which made it the
     caller's: the real regions' for every real caller, the Reach's own for one of its test accounts, who are the first
     callers that can fight them (test/forbidden-enter.test.mjs puts both tables to the test) */
  assert.match(read('functions/alliances.js'), /const REAL_NPC = new Map\(DATA\.regions\.flatMap/, 'the real caller’s table is built from the real regions alone');
  assert.match(read('functions/alliances.js'), /const npcTable = \(\) => inFr\(\) \? FR_NPC : REAL_NPC;/, 'and the Reach’s is reached only from inside it');
});

test('loadWorld returns the region apart, and civic-data.json carries it apart in the same way', () => {
  const w = loadWorld(game);
  assert.equal(w.regions.some(r => r.id === FR), false);
  assert.equal(w.hidden.id, FR);
  assert.equal(w.hidden.name, 'the Forbidden Reach');
  assert.equal(w.hidden.cap, 350, 'the room it has, as the game has it');
  assert.deepEqual(Object.keys(w.hidden).sort(), Object.keys(w.regions[1]).concat('cap').sort().filter((v, i, a) => a.indexOf(v) === i).sort(),
    'the same shape as a region entry');
  assert.equal(DATA.regions.some(r => r.id === FR), false, 'civic-data.json’s regions are the real ones');
  assert.equal(DATA.hidden.id, FR);
  assert.ok(DATA.hidden.land > 40000, 'with its land measured as every region’s is');
  assert.deepEqual(DATA.hidden.tribes, [], 'and no lost tribes: they live beyond a frontier, and the Reach has none');
  assert.ok(DATA.hidden.npcs.every(n => n.s && typeof n.s.civil === 'number'), 'its nations’ statistics are keyed as the server wants them');
  /* a module that wants the real world asks for DATA.regions, and gets exactly what it got before */
  const n = (DATA.regions.flatMap(R => R.npcs)).length;
  assert.ok(n > 100 && !DATA.regions.flatMap(R => R.npcs).some(x => /^npc-forbidden-/.test(x.id)), n + ' real computer nations, none of them the Reach’s');
});

test('the way in is the admin’s alone, and the observing tab reads the Reach’s own database', () => {
  /* the admin page offers it */
  assert.match(game, /data-act="fbra-observe"/, 'Admin › Forbidden Reach has the way in');
  assert.match(game, /if\(a==='fbra-observe'\)\{obsEnter\(FBR_REG\);return;\}/, 'which observes the region');
  assert.match(game, /function fbrObsSection\(\)\{\n  const R=REG_BY_ID\[FBR_REG\];\n  if\(!S\.isOwner\|\|!R\)return '';/, 'admins only');
  /* obsEnter, run: the one door, shut to anyone who is not an admin */
  const went = [];
  const ctx = {
    obsCan: () => true, REG_BY_ID: { forbidden: { id: FR }, frostmarch: { id: 'frostmarch' }, meridian: { id: 'meridian' } },
    REGION_FR: { id: FR }, regDisabled: () => false, HOME_REG: { id: 'meridian' }, S: { isOwner: false }, OBS_KEY: 'edictum.observe',
    flushNow: async () => {}, toast: () => {},
    sessionStorage: { store: {}, setItem(k, v) { this.store[k] = v; }, removeItem(k) { delete this.store[k]; }, getItem(k) { return this.store[k] ?? null; } },
    history: { replaceState: () => {} }, location: { reload: () => went.push('reload') },
    encodeURIComponent, Promise, Object, console
  };
  vm.createContext(ctx);
  vm.runInContext('let obsGoing=false;\n' + fn('obsEnter'), ctx);
  const enter = id => { ctx.obsGoing = false; vm.runInContext('obsGoing=false', ctx); return ctx.obsEnter(id); };
  return Promise.resolve()
    .then(() => enter(FR))
    .then(() => {
      assert.deepEqual(went, [], 'a player cannot observe the Forbidden Reach');
      assert.equal(ctx.sessionStorage.getItem('edictum.observe'), null, 'and nothing is set');
      return enter('frostmarch');
    })
    .then(() => {
      assert.deepEqual(went, ['reload'], 'a player observes a real region as before');
      ctx.S.isOwner = true;
      return enter(FR);
    })
    .then(() => {
      assert.deepEqual(went, ['reload', 'reload'], 'an admin observes the Forbidden Reach');
      assert.equal(ctx.sessionStorage.getItem('edictum.observe'), FR);
    });
});

test('the shim sends an observing tab to the Reach’s database, and only that tab', () => {
  assert.match(shim, /function observingFr\(\) \{ return SS\.get\(SS_OBSERVE\) === FR_REGION && !pviewing\(\); \}/, 'it knows the tab is observing the Reach');
  assert.match(shim, /if \(observingFr\(\)\) \{\n      var frFs = E\.frDb\(app\);\n      if \(frFs\) \{ A\.fs = fs = frFs; A\.dbPath = FR_REGION; \}\n    \}/, 'and then reads it through PR 4’s handle');
  /* PR 6 adds the second: a tab in the Reach itself, on the test account's own Firebase app (test/forbidden-enter.test.mjs).
     PR 14b adds the bug desk's two: an admin's own tab reads and answers the Reach's bug reports in the Reach's database
     (bugFs and list(more, 'fr'); test/forbidden-bug.test.mjs), each only from a tab on (default), and only when the
     portal's Bug reports page asks: the admin's game asks it nothing before that (test/forbidden-region-e2e.mjs) */
  const frCalls = shim.match(/[^\n]*E\.frDb\([^\n]*/g) || [];
  assert.equal(frCalls.length, 4, 'the two calls in boot and the bug desk’s two');
  assert.equal(frCalls.filter(l => /A\.dbPath === '\(default\)' && E\.frDb\(A\.app\)/.test(l)).length, 2, 'the bug desk’s, each from a tab on (default) alone');
  assert.ok(frCalls.some(l => /function bugFs\(id\)/.test(l)) && frCalls.some(l => /var fr = where === 'fr'/.test(l)), 'in bugFs and in the Reach’s page of reports');
  /* the REST reads name the same database, so a count never answers from the real world while the rest of the tab
     reads the Reach */
  assert.doesNotMatch(shim, /databases\/\(default\)\/documents/, 'no read is pinned to (default) any more');
  assert.equal((shim.match(/databases\/' \+ A\.dbPath \+ '\/documents/g) || []).length, 3, 'all three REST reads follow A.fs (the third: serverDoc, 22 Dec 2026)');
  /* the real database's offline cache is prepared only for a tab that uses that database: an observing tab would
     otherwise join its coordination between tabs and take up the write queue the player's own tab left in it, which is
     a request to (default) that such a tab must never make */
  assert.ok(shim.indexOf('if (observingFr()) {') < shim.indexOf('enablePersistence('), 'the database is picked before the cache is prepared');
  assert.match(shim, /EDICTUM_PERSISTENCE !== false && A\.dbPath === '\(default\)'/, 'and the cache is the real database’s alone');
  assert.equal((shim.match(/enablePersistence\(/g) || []).length, 1, 'one offline cache, and it is never the Reach’s');
  /* and nothing else of the game reaches for it: the admin's observer and the bug desk are its only readers, through the shim */
  assert.equal(/frDb\s*\(/.test(game), false, 'the game itself never calls frDb: the shim does');
});
