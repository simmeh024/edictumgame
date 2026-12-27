// One map file per region (14 Dec 2026, docs/load-speed.md): build.py writes every region's baked map to a file of its
// own, maps-<region>.<hash>.js, and the page loader (build.py, game_loader) fetches before play only the one of the region
// the page will show, 6 to 8 KB of brotli where all 27 in one maps.js were 161 KB. Should the loader pick another region
// than the game, the game generates its map (a second or two on a phone), so here the loader's choice is held to the
// game's own (FR_IN, HOME_REG, OBS, PV in 0020-forbidden-reach.js, run by bake-maps' gameRegion) in every case the game
// tells apart. Each region's file adds its map to window.__edictum.maps beside whatever is there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { mapKit, gameRegion, regionScript } from '../scripts/bake-maps.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = gameSource(), ids = mapKit(src, 'meridian').ids, FR = mapKit(src, 'meridian').fr;
const url = id => `/assets/maps-${id}.${(id + '0000000000').slice(0, 10).replace(/[^0-9a-f]/g, 'a')}.js`;
/* the loader as build.py writes it, for the files of a build like the real one */
const entries = [['/assets/firebase.0123456789.js', false], ...ids.map(id => [url(id), false, '@map']),
  ['/assets/maps-reach.0123456789.js', false, '@reach'], ['/assets/content.0123456789.js', true], ['/assets/fr.0123456789.js', false, 'fr'],
  ['/assets/game.0123456789.js', true], ['/assets/shim.0123456789.js', false]];
function loader(waitFrom, tests = null, sheet = null) {
  const py = spawnSync('python', ['-c', 'import build,json,sys;a=json.loads(sys.stdin.read());sys.stdout.write(build.game_loader(a[0],wait_from=a[1],tests=a[2],sheet=a[3]))'],
    { cwd: ROOT, input: JSON.stringify([entries, waitFrom, tests, sheet]), encoding: 'utf8' });
  if (py.error || py.status) throw new Error('build.py game_loader: ' + (py.error || py.stderr));
  return py.stdout;
}
const GAME = '/assets/game.0123456789.js', LOADER = loader(null), LOADER_W = loader(GAME);
const EARLY_MS = +spawnSync('python', ['-c', 'import build;print(build.EARLY_MS)'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();

/* the loader in a page: storages as given (null: one that throws), a tab in the background, so it adds its scripts at
   once; with frames (a list), a tab in view, whose frames and load event the test gives */
function load({ local = {}, session = {}, href = 'https://edictumgame.com/', js = LOADER, early, timers, win, frames } = {}) {
  const own = Object.prototype.hasOwnProperty, added = [], head = [], on = {};
  const st = o => o === null ? { getItem() { throw new Error('denied'); } } : { getItem: k => own.call(o, k) ? o[k] : null };
  const E = { bootError() {} }, u = new URL(href);
  if (early) E.early = early;
  const ctx = { document: { hidden: !frames, createElement: () => ({}), head: { appendChild: l => head.push(l) }, body: { appendChild: s => added.push(s.src) } },
    sessionStorage: st(session), localStorage: st(local), location: { href, hostname: u.hostname }, URL, Promise,
    setTimeout: timers ? (f, ms) => timers.push([f, ms]) : setTimeout };
  ctx.window = { __edictum: E, addEventListener(k, f) { on[k] = f; }, ...win };
  if (frames) ctx.requestAnimationFrame = ctx.window.requestAnimationFrame = f => frames.push(f);
  vm.runInNewContext(js, ctx);
  return { added, head, E, on };
}
/* what the loader fetched of the maps: a region's id, '@reach' for the Reach's file, '' for none */
function picked(r) {
  const m = r.added.filter(u => /\/maps-/.test(u)).map(u => u.match(/\/maps-([a-z0-9-]+)\./)[1]);
  assert.ok(m.length <= 1, 'one map file at most: ' + m.join());
  return m.length ? (m[0] === 'reach' ? '@reach' : m[0]) : '';
}
const want = env => { const r = gameRegion(src, env); return r === FR ? '@reach' : r; };
const nation = (reg, name = 'Testland') => JSON.stringify(reg === undefined ? { name } : { name, reg });

const CASES = {
  'a newcomer on the site': {},
  'a newcomer on the emulators (the tests)': { href: 'http://127.0.0.1:5000/' },
  'a newcomer who chose a region on the front page': { local: { 'statehood.region': 'frostmarch' } },
  'a player with a nation': { local: { 'statehood.nation.v1': nation('cloudspine'), 'statehood.region': 'frostmarch' } },
  'a nation saved before regions': { local: { 'statehood.nation.v1': nation(undefined) } },
  'a nation in a region that is no more': { local: { 'statehood.nation.v1': nation('atlantis'), 'statehood.region': 'frostmarch' } },
  'a nation with no name yet (a draft)': { local: { 'statehood.nation.v1': JSON.stringify({ reg: 'cloudspine' }), 'statehood.region': 'saffron' } },
  'a damaged save': { local: { 'statehood.nation.v1': '{"name":', 'statehood.region': 'frostmarch' } },
  'a recruiting link': { href: 'https://edictumgame.com/?recruit=abc&rg=coralreach' },
  'a recruiting link to no region': { href: 'https://edictumgame.com/?recruit=abc&rg=atlantis' },
  'a recruiter remembered': { local: { 'edictum.recruitBy.v1': JSON.stringify({ g: 'frostmarch' }) } },
  'a region chosen beats a recruiting link': { local: { 'statehood.region': 'saffron' }, href: 'https://edictumgame.com/?recruit=abc&rg=coralreach' },
  'a tab observing another region': { local: { 'statehood.nation.v1': nation('greywater') }, session: { 'edictum.observe': 'cloudspine' } },
  'a tab "observing" its own region plays it': { local: { 'statehood.nation.v1': nation('cloudspine') }, session: { 'edictum.observe': 'cloudspine' } },
  'observing no region': { local: { 'statehood.nation.v1': nation('cloudspine') }, session: { 'edictum.observe': 'atlantis', 'edictum.pview': 'u1|frostmarch' } },
  'an admin’s player view': { local: { 'statehood.nation.v1': nation('greywater') }, session: { 'edictum.pview': 'u123|frostmarch' } },
  'a player view of no region': { local: { 'statehood.nation.v1': nation('greywater') }, session: { 'edictum.pview': 'u123|atlantis' } },
  'observing beats a player view': { session: { 'edictum.observe': 'saffron', 'edictum.pview': 'u123|frostmarch' } },
  'a tester in the Forbidden Reach': { local: { 'statehood.nation.v1': nation('greywater') }, session: { 'edictum.fr': '1' } },
  'observing the Forbidden Reach': { session: { 'edictum.observe': FR } },
  'a player view in the Forbidden Reach': { session: { 'edictum.pview': 'u123|' + FR } },
  'storage that cannot be read': { local: null, session: null },
  'only the session storage cannot be read': { local: { 'statehood.region': 'frostmarch' }, session: null },
};

test('the page loader fetches the map of the region the game will show, and no other', () => {
  for (const id of ['frostmarch', 'cloudspine', 'saffron', 'coralreach', 'greywater', 'meridian']) assert.ok(ids.includes(id), id);
  const seen = new Set();
  for (const [name, env] of Object.entries(CASES)) {
    const w = want(env), got = picked(load(env));
    assert.equal(got, w, name);
    seen.add(w);
  }
  assert.ok(seen.size >= 7 && seen.has('@reach') && seen.has('meridian') && seen.has('greywater'), 'the cases reach many answers: ' + [...seen]);
});

test('the loader lists every region’s map for the front page, and keeps the other files in order', () => {
  const r = load({ local: { 'statehood.region': 'frostmarch', 'statehood.lang.v1': 'fr' } });
  assert.deepEqual(Object.keys(r.E.mapUrls).sort(), ids.slice().sort());
  assert.equal(r.E.mapUrls.cloudspine, url('cloudspine'));
  assert.deepEqual(r.added.map(u => u.split('/').pop().split('.')[0]), ['firebase', 'maps-frostmarch', 'content', 'fr', 'game', 'shim']);
  assert.equal(r.E.loading, 1);
});

test('the game’s own script waits for the stub’s early reads, at most EARLY_MS, and is added once', () => {
  const names = r => r.added.map(u => u.split('/').pop().split('.')[0]), local = { 'statehood.region': 'frostmarch' };
  /* held: Firebase, the map and the story text go in at once, the game and the adapter once the reads are done */
  let go = null, timers = [];
  let r = load({ local, js: LOADER_W, timers, early: f => { go = f; } });
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content']);
  assert.ok(go, 'the loader asks the stub to call it back');
  go();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  /* the cap firing as well adds nothing twice */
  const cap = timers.find(([, ms]) => ms === EARLY_MS);
  assert.ok(cap && EARLY_MS > 0 && EARLY_MS <= 1000, 'a cap of under a second: ' + EARLY_MS);
  cap[0]();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  /* reads that never finish: the cap adds them */
  timers = [];
  r = load({ local, js: LOADER_W, timers, early: () => {} });
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content']);
  timers.find(([, ms]) => ms === EARLY_MS)[0]();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  /* nothing to wait for (a first visit), or a stub without early: all at once */
  assert.deepEqual(names(load({ local, js: LOADER_W, timers: [], early: f => f() })), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  assert.deepEqual(names(load({ local, js: LOADER_W, timers: [] })), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  /* everything cached: the load event comes before the first frame. Firebase, the map and the text go in, but the game's
     own script waits until a frame is painted, or the loading screen would show only once the game has drawn itself */
  const frames = [], paint = () => { frames.splice(0).forEach(f => f()); timers.filter(([, ms]) => !ms).forEach(t => { t[1] = -1; t[0](); }); };
  timers = [];
  r = load({ local, js: LOADER_W, timers, frames, early: f => f() });
  assert.deepEqual(names(r), [], 'nothing before the first frame or the load event');
  r.on.load();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content']);
  paint();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  /* no frame ever comes (the tab went to the background): the cap adds them */
  timers = []; frames.length = 0;
  r = load({ local, js: LOADER_W, timers, frames, early: f => f() });
  r.on.load();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content']);
  timers.find(([, ms]) => ms === EARLY_MS)[0]();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  /* the build waits from the game's script */
  assert.match(fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8'), /\[\(js_url, True\), \(shim_url, False\)\], wait_from=js_url, late=late_urls, tests=tests_url, sheet=css_url\)/);
});

test('the full stylesheet comes after the first frame, ahead of the downloads, and the game waits for it', () => {
  const SHEET = '/assets/app.0123456789.css', js = loader(GAME, null, SHEET), names = r => r.added.map(u => u.split('/').pop().split('.')[0]);
  const local = { 'statehood.region': 'frostmarch' }, sheets = r => r.head.filter(l => l.rel === 'stylesheet');
  const timers = [], frames = [], paint = () => { frames.splice(0).forEach(f => f()); timers.filter(([, ms]) => !ms).forEach(t => { t[1] = -1; t[0](); }); };
  let r = load({ local, js, timers, frames, early: f => f() });
  assert.equal(r.head.length, 0, 'nothing is asked for before the first frame');
  paint();
  assert.equal(r.head[0].href, SHEET); assert.equal(r.head[0].rel, 'stylesheet');
  assert.ok(r.head.length > 1 && r.head.slice(1).every(l => l.rel === 'preload' && l.as === 'script'), 'then the scripts');
  r.on.load(); paint();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content'], 'the frame is there, the stylesheet is not');
  /* not even the cap lets the game run without it: it reads colours and sizes from it as it draws */
  timers.find(([, ms]) => ms === EARLY_MS)[0]();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content']);
  sheets(r)[0].onload();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  assert.equal(sheets(r).length, 1, 'asked for once');
  /* it comes first (from the browser's cache): the game waits for the rest as before */
  timers.length = frames.length = 0; let go = null;
  r = load({ local, js, timers, frames, early: f => { go = f; } });
  paint(); sheets(r)[0].onload(); r.on.load();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content']);
  go(); paint();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
  /* a failed download does not keep the game out; a tab in the background asks for it at once */
  r = load({ local, js, timers: [], early: f => f() });
  assert.equal(r.head[0].href, SHEET); assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content']);
  sheets(r)[0].onerror();
  assert.deepEqual(names(r), ['firebase', 'maps-frostmarch', 'content', 'game', 'shim']);
});

test('each region’s file adds its map to whatever is there, in any order', () => {
  const kit = mapKit(src, 'meridian'), entry = id => ({ c: 1, r: 2, t: id });
  /* as plain data: the objects are made in the script's own realm */
  const run = (...js) => { const w = { __edictum: {} }; vm.runInNewContext(js.join(''), { window: w }); return JSON.parse(JSON.stringify(w.__edictum.maps)); };
  assert.deepEqual(run(regionScript('frostmarch', entry('frostmarch'))), { v: 1, r: { frostmarch: entry('frostmarch') } });
  const two = run(regionScript('frostmarch', entry('f')), regionScript(kit.fr, entry('fr')));
  assert.deepEqual(Object.keys(two.r).sort(), [kit.fr, 'frostmarch'].sort());
  const w = { __edictum: { maps: { v: 1, r: { meridian: entry('m') } } } };
  vm.runInNewContext(regionScript('cloudspine', entry('c')), { window: w });
  assert.deepEqual(Object.keys(w.__edictum.maps.r), ['meridian', 'cloudspine'], 'a map already there stays');
  assert.doesNotThrow(() => vm.runInNewContext(regionScript('cloudspine', entry('c')), { window: {} }), 'a page without the game’s object is left alone');
});

test('only a page that a test opened takes the tests’ copy of the game, in the players’ file’s place', () => {
  const TESTS = '/assets/game-test.0123456789.js', js = loader(GAME, TESTS), g = r => r.added.filter(u => /\/game/.test(u));
  const player = load({ js }), probe = load({ js, win: { EDICTUM_PROBE() {} } });
  assert.deepEqual(g(player), [GAME]);
  assert.deepEqual(g(probe), [TESTS]);
  assert.deepEqual(probe.added.map(u => u === TESTS ? GAME : u), player.added, 'and everything else is the same, in the same order');
  assert.deepEqual(g(load({ js, win: { EDICTUM_PROBE: { left: 'over' } } })), [GAME], 'a page has to say so with a function');
  assert.deepEqual(g(load({ js: LOADER_W, win: { EDICTUM_PROBE() {} } })), [GAME], 'a debug build has one file');
});
