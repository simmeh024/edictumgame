// The Forbidden Reach's baked map (Operation Initium Maxima, idea 7; scripts/bake-maps.mjs reachScript, build.py's
// maps-reach and game_loader's '@reach'). The Reach's page used to generate its whole map at every load; now a file of
// its own carries the baked entry, and only a tab that is in the Reach loads it. The real maps file is unchanged
// (test/maps.test.mjs: its regions are exactly REGIONS).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { mapKit, mapDiff, bakeMaps, mapsScript, reachScript } from '../scripts/bake-maps.mjs';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const FR = 'forbidden';
const run = (code, win = {}) => { win.window = win; vm.runInNewContext(code, win); return win; };

test('the Reach file adds its entry to the maps file, and a page in the Reach decodes the very map it generates', () => {
  const win = run(mapsScript(bakeMaps(src, ['meridian'])), { __edictum: {} });
  run(reachScript(src), win);
  const maps = win.__edictum.maps;
  assert.deepEqual(Object.keys(maps.r), ['meridian', FR], 'the real entry stays, the Reach’s is added');
  const made = mapKit(src, FR).generate(), page = mapKit(src, FR, { __edictum: { maps: JSON.parse(JSON.stringify(maps)) } });
  assert.equal(page.REG.id, FR);
  const back = page.bakedMap();
  assert.ok(back, 'the page decodes the baked entry');
  assert.equal(mapDiff(back, made), '');
  assert.equal(Object.keys(back.npcLoc).length, Object.keys(made.npcLoc).length, 'every computer nation’s capital');
});

test('without the maps file (a failed download) the Reach file still gives its own map', () => {
  const win = run(reachScript(src), { __edictum: {} });
  assert.deepEqual(Object.keys(win.__edictum.maps.r), [FR]);
  assert.equal(win.__edictum.maps.v, 1);
  assert.doesNotThrow(() => run(reachScript(src), {}), 'and does nothing at all outside the game');
});

test('asked for no region by name, the bake leaves the Reach out', () => {
  assert.deepEqual(Object.keys(bakeMaps(src, ['meridian', 'terra']).r), ['meridian', 'terra']);
  assert.deepEqual(Object.keys(bakeMaps(src, [FR]).r), [FR], 'only when named');
});

/* the page loader: build.py's game_loader, run as the browser would run it */
function loaderOf() {
  const code = 'import build,json,sys;sys.stdout.write(build.game_loader([["/a/maps.js",False],["/a/maps-reach.js",False,"@reach"],["/a/fr.js",False,"fr"],["/a/es.js",False,"es"],["/a/game.js",True]]))';
  for (const py of process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python']) {
    const r = spawnSync(py, ['-c', code], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
    if (r.status === 0) return r.stdout;
  }
  throw new Error('Python is needed to read build.py’s page loader');
}
const LOADER = loaderOf();
function loaded(session = {}, local = {}) {
  const added = [], store = o => ({ getItem: k => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null });
  const document = { hidden: true, head: { appendChild() {} }, body: { appendChild: el => added.push(el.src.split('/').pop()) },
    createElement: () => ({}) };
  vm.runInNewContext(LOADER, { document, sessionStorage: store(session), localStorage: store(local), window: { __edictum: {} },
    requestAnimationFrame: null, setTimeout() {} });
  return added;
}

test('only a tab in the Reach loads its map; everyone else loads what they did before', () => {
  assert.deepEqual(loaded(), ['maps.js', 'game.js'], 'a player in a real region');
  assert.deepEqual(loaded({ 'edictum.fr': '1' }), ['maps.js', 'maps-reach.js', 'game.js'], 'a tester’s tab in the Reach');
  assert.deepEqual(loaded({ 'edictum.observe': FR }), ['maps.js', 'maps-reach.js', 'game.js'], 'an admin observing the Reach');
  assert.deepEqual(loaded({ 'edictum.observe': 'frostmarch', 'edictum.fr': '1' }), ['maps.js', 'game.js'], 'observing a real region');
  assert.deepEqual(loaded({ 'edictum.pview': 'abc123|forbidden' }), ['maps.js', 'maps-reach.js', 'game.js'], 'a player view of a tester');
  assert.deepEqual(loaded({ 'edictum.pview': 'abc123|meridian', 'edictum.fr': '1' }), ['maps.js', 'game.js'], 'a player view in a real region');
  assert.deepEqual(loaded({}, { 'statehood.lang.v1': 'fr' }), ['maps.js', 'fr.js', 'game.js'], 'French still loads for French players');
  assert.deepEqual(loaded({}, { 'statehood.lang.v1': 'es' }), ['maps.js', 'es.js', 'game.js'], 'and Spanish for Spanish players');
});

/* since 14 Dec 2026 each region's map is a file of its own ('@map', test/region-maps.test.mjs); the Reach's still follows them */
test('the build lists the Reach file right after the regions’ maps, marked @reach', () => {
  const py = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
  assert.match(py, /\[\(u, False, '@map'\) for u in map_urls\.values\(\)\] \+ \[\(reach_url, False, '@reach'\)\]/);
  assert.match(py, /reach_url = hashed\(out, 'maps-reach', 'js', bake_maps\(script, reach=True\)\)/);
});
