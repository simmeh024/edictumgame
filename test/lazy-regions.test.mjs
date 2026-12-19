// The twelve regions of 19 Dec 2026 and their lazy details (docs/game-source.md, "Lazy regions"). The source holds them
// whole between /*REGX*/ and /*REGX_END*/; the build (scripts/split-regions.mjs) keeps in game.js only what every page
// shows of a region it is not in, and writes the rest to regx-<region>.<hash>.js, which the page loader adds only in a
// tab that shows that region ('@regx'), and which the game merges in as it decides its region (regxFill), or when the
// World page opens that region (regxLoad). Here: the split keeps every field somewhere and nothing twice where it
// should not; merging gives the region back exactly; the game fetches a file the loader did not foresee, and says so
// when it cannot; the World page's load, once, and again only after a pause when it failed; the loader's choice is the
// game's own; a slim entry sizes its map as the whole region does; and the twelve are closed until an admin opens
// them, with their colours, Games words and the Council chamber's back row, the first 27 regions keeping their desks.
// Run with: node --test test/lazy-regions.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { gameRegion, mapKit } from '../scripts/bake-maps.mjs';
import { splitRegions } from '../scripts/split-regions.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(path.join(ROOT, p), 'utf8');
const src = gameSource();
const NEW = ['cedarshore', 'inlandseas', 'thornwood', 'turquoise', 'cypressbayou', 'rumcays', 'jaguarhighlands', 'acaciaplains',
  'condorheights', 'redoutback', 'windward', 'australice'];
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, a); const j = s.indexOf(b, i); assert.ok(j > i, b); return s.slice(i, j); };
const extra = s => vm.runInNewContext(cut(s, 'const REGIONS_EXTRA=', 'const REGION_MER=').replace('const REGIONS_EXTRA=', '').trim().replace(/;$/, ''));
function fn(s, name) {
  const at = s.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name);
  let i = s.indexOf('{', at), depth = 0;
  for (; i < s.length; i++) { const ch = s[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return s.slice(at + 1, i + 1);
}
/* structuredClone: lists made in this test's own realm, for strict comparisons */
const WHOLE = structuredClone(extra(src)), SPLIT = splitRegions(src), SLIM = structuredClone(extra(SPLIT.code));
const whole = id => WHOLE.find(R => R.id === id), slim = id => SLIM.find(R => R.id === id);
const OUTSIDE = src.slice(0, src.indexOf('/*REGX*/')) + src.slice(src.indexOf('/*REGX_END*/'));
/* game.js as built: without the French (FR_MORE, a file only a page in French downloads) */
/* game.js as build.py leaves it: the French (FR_MORE) and the Spanish (ES_MORE) are cut into fr.js and es.js, and the
   Spanish's keys are the English texts */
const cutLang = (s, m) => s.slice(0, s.indexOf(`/*${m}*/`)) + s.slice(s.indexOf(`/*${m}_END*/`));
const NOFR = cutLang(cutLang(SPLIT.code, 'FR_MORE'), 'ES_MORE');
const detail = id => { const t = SPLIT.files[id]; return JSON.parse(t.slice(t.indexOf(']=') + 2, t.lastIndexOf(';'))); };

test('the twelve are whole in the source, last of the regions, and the only ones the build splits', () => {
  assert.deepEqual(WHOLE.slice(-12).map(R => R.id), NEW);
  assert.equal(WHOLE.length, 38, 'Meridian and 38 more: 39 regions');
  assert.deepEqual(Object.keys(SPLIT.files).sort(), NEW.slice().sort());
  assert.deepEqual(SLIM.slice(0, 26), WHOLE.slice(0, 26), 'the first regions are left as they were');
  assert.match(src, /const REGX_URLS=\/\*REGX_URLS\*\/\{\},REGX_AT=27;/);
  assert.equal(1 + WHOLE.findIndex(R => R.id === NEW[0]), 27, 'REGX_AT: the first lazy region in REGIONS, Meridian first');
  for (const id of NEW) {
    const R = whole(id);
    assert.ok(R.lands.length >= 20 && R.frontier.length && R.south.length === 12 && R.npcs.length >= 5, id + ' is whole in the source');
    assert.equal(R.soon, true, id + ' opens as Terra does, closed until an admin opens it');
  }
});

test('game.js keeps what any page shows of a lazy region; its own file holds the rest', () => {
  for (const id of NEW) {
    const L = slim(id), D = detail(id), R = whole(id);
    assert.deepEqual(Object.keys(L).sort(), ['geo', 'id', 'lz', 'name', 'nn', 'short', 'soon', 'the'], id);
    assert.equal(L.lz, 1);
    assert.deepEqual(L.nn, R.npcs.map(n => n.name), id + ': its computer nations’ names, for counts and name checks');
    assert.deepEqual(Object.keys(D).sort(), ['blocs', 'desc', 'frontier', 'lands', 'npcs', 'south']);
    assert.ok(!NOFR.includes(R.desc), id + ': the description is in its own file (and in French and Spanish, in fr.js and es.js)');
    assert.ok(SPLIT.files[id].startsWith(`(window.__edictum.regx||(window.__edictum.regx={}))["${id}"]=`), id + ' adds itself beside the others');
    /* the long texts are in the region's file and not in the game */
    for (const n of R.npcs) for (const t of [n.motto, n.fx[0], n.voice.open, n.voice.lines[2]]) {
      if (OUTSIDE.includes(t)) continue;
      assert.ok(!SPLIT.code.includes(t), `${n.id}: "${t.slice(0, 40)}…" is not in game.js`);
      assert.ok(SPLIT.files[id].includes(JSON.stringify(t).slice(1, -1)), `${n.id}: it is in ${id}'s file`);
    }
  }
  assert.ok(SPLIT.code.length < src.length - 100000, 'the game is lighter by the twelve regions’ details');
  assert.ok(JSON.stringify(SLIM.slice(-12)).length < 4800, 'and keeps about a third of a KB of each');
});

test('the game counts a region’s computer nations from regNpcNames, never from a list a lazy region lacks', () => {
  /* the front page, the founding page and the World page once counted R.npcs, which a slim entry has not */
  const game = src.slice(0, src.indexOf('/*FR_MORE*/')) + src.slice(src.indexOf('/*FR_MORE_END*/'));
  assert.doesNotMatch(game, /NPCS_MER:R\.npcs\)\.length/);
  assert.equal((game.match(/regNpcNames\(R\)\.length/g) || []).length, 4, 'the front page, the founding page (twice) and the World page’s cards');
});

test('merging a region’s file into its slim entry gives the region back exactly as written', () => {
  for (const id of NEW) {
    const M = Object.assign(structuredClone(slim(id)), detail(id));
    delete M.lz; delete M.nn;
    assert.deepEqual(M, whole(id), id);
  }
});

test('the split refuses a lazy region with a field it does not know, or without its lists', () => {
  const one = (R) => `x=/*REGX*/[${JSON.stringify(R)}]/*REGX_END*/;`;
  const R = whole('thornwood');
  assert.throws(() => splitRegions(one({ ...R, wonder: 1 })), /a field the split does not know \(wonder\)/);
  assert.throws(() => splitRegions(one({ ...R, south: [] })), /needs lands, a frontier, Southern Reaches/);
  assert.throws(() => splitRegions('no marks here'), /must mark its lazy regions once/);
  assert.throws(() => splitRegions(one(R) + one(R)), /must mark its lazy regions once/);
});

/* regxFill, as the game has it, on a page whose window, loader and network are stand-ins */
function filler({ loaded = {}, net = {} } = {}) {
  const code = cut(src, 'const REGX_URLS=', 'regxFill(REG);').replace('/*REGX_URLS*/{}', JSON.stringify(Object.fromEntries(NEW.map(id => [id, `/assets/regx-${id}.0123456789.js`]))));
  const asked = [], errs = [];
  class XMLHttpRequest { open(m, u, a) { this.u = u; asked.push([m, u, a]); } send() { const t = net[this.u]; this.status = t == null ? 404 : 200; this.responseText = t || ''; } }
  const window = { __edictum: { regx: loaded, bootError() { errs.push(1); } } };
  const ctx = { window, XMLHttpRequest, JSON, Array, Object };
  vm.runInNewContext(code + '\nthis.regxFill=regxFill;', ctx);
  return { regxFill: ctx.regxFill, asked, errs };
}
test('the game merges a region’s file in as it decides its region, and fetches it when the loader did not', () => {
  /* the loader added it */
  let f = filler({ loaded: { australice: detail('australice') } }), R = structuredClone(slim('australice'));
  assert.equal(f.regxFill(R), R);
  assert.equal(R.lz, undefined);
  assert.equal(R.nn, undefined);
  assert.equal(R.npcs.find(n => n.id === 'npc-australice-albedia').voice.sign, whole('australice').npcs[0].voice.sign);
  assert.deepEqual(f.asked, [], 'nothing fetched');
  /* the loader foresaw another region: fetched at once, synchronously, before anything reads the region */
  f = filler({ net: { '/assets/regx-windward.0123456789.js': SPLIT.files.windward } });
  R = structuredClone(slim('windward'));
  f.regxFill(R);
  assert.deepEqual(f.asked, [['GET', '/assets/regx-windward.0123456789.js', false]]);
  const M = structuredClone(R);
  assert.deepEqual(M, whole('windward'));
  /* nothing to be had: the page says the files could not be downloaded, and goes no further */
  f = filler();
  assert.throws(() => f.regxFill(structuredClone(slim('rumcays'))), /the details of The Rum Cays could not be loaded/);
  assert.equal(f.errs.length, 1);
  /* any other region is left alone */
  f = filler();
  const G = whole('greywater');
  assert.equal(f.regxFill(G), G);
  assert.deepEqual(f.asked, []);
});

/* regxLoad, as the game has it: the World page opening a lazy region the page is not in */
function loader({ net = {} } = {}) {
  const code = cut(src, 'const REGX_URLS=', 'regxFill(REG);').replace('/*REGX_URLS*/{}', JSON.stringify(Object.fromEntries(NEW.map(id => [id, `/assets/regx-${id}.0123456789.js`]))))
    + '\n' + fn(src, 'regxLoad') + '\n' + src.match(/^const regNpcNames=[^\n]+/m)[0];
  const added = [], clock = { t: 1e12 };
  const window = { __edictum: { bootError() {} } };
  const ctx = { window, JSON, Array, Object, Promise, Error, setTimeout, Date: { now: () => clock.t }, NPCS_MER: [{ name: 'Karvesk' }] };
  ctx.document = { createElement: () => ({}), head: { appendChild: s => { added.push(s.src); setTimeout(() => {
    const t = net[s.src]; if (t == null) return s.onerror(); vm.runInContext(t, ctx); s.onload(); }, 1); } } };
  vm.createContext(ctx);
  vm.runInContext(code + '\nthis.regxLoad=regxLoad;this.regNpcNames=regNpcNames;', ctx);
  return { regxLoad: ctx.regxLoad, regNpcNames: ctx.regNpcNames, added, clock };
}
test('the World page loads another lazy region’s file once, and after a failure only 20 seconds on', async () => {
  let f = loader({ net: { '/assets/regx-condorheights.0123456789.js': SPLIT.files.condorheights } });
  const R = structuredClone(slim('condorheights'));
  assert.deepEqual(f.regNpcNames(R), whole('condorheights').npcs.map(n => n.name), 'the names, before the file');
  const p1 = f.regxLoad(R), p2 = f.regxLoad(R);
  assert.equal(p1, p2, 'one download for two asks');
  assert.equal(await p1, R);
  assert.deepEqual(f.added, ['/assets/regx-condorheights.0123456789.js']);
  assert.deepEqual(structuredClone(R), whole('condorheights'), 'whole, as written');
  assert.deepEqual([...f.regNpcNames(R)], whole('condorheights').npcs.map(n => n.name), 'the same names after');
  assert.equal(await f.regxLoad(R), R, 'loaded: nothing more to fetch');
  assert.equal(f.added.length, 1);
  assert.equal(f.regNpcNames({ id: 'meridian' })[0], 'Karvesk', 'Meridian’s own list');
  assert.equal(await f.regxLoad(whole('greywater')).then(G => G.id), 'greywater', 'a region loaded whole is left alone');
  /* a failed download: said, and tried again only 20 seconds on */
  f = loader();
  const T = structuredClone(slim('thornwood'));
  await assert.rejects(f.regxLoad(T), /the details of Thornwood Marches could not be loaded/);
  assert.equal(T.lz, 1);
  await assert.rejects(f.regxLoad(T), /could not be loaded/);
  assert.equal(f.added.length, 1, 'not asked again at once');
  f.clock.t += 21e3;
  await assert.rejects(f.regxLoad(T), /could not be loaded/);
  assert.equal(f.added.length, 2, 'asked again after the pause');
});

test('a slim entry sizes its map as the whole region does', () => {
  const lines = ['const REGION_LAND=', 'const FRONT_GROW=', 'const SOUTH_LAND='].map(a => { const i = src.indexOf(a); assert.ok(i >= 0, a); return src.slice(i, src.indexOf('\n', i)); });
  const hash = src.match(/^function hash\(str\)\{[^\n]+/m)[0];
  const regGrid = vm.runInNewContext(lines.join('\n') + '\n' + hash + '\n' + fn(src, 'southLand') + '\n' + fn(src, 'regGrid') + '\nregGrid');
  for (const id of NEW) {
    assert.deepEqual(regGrid(slim(id)), regGrid(whole(id)), id);
    const K = mapKit(src, id);
    assert.deepEqual([K.MAP_COLS, K.MAP_ROWS, K.CHART_COLS, K.CHART_ROWS], [regGrid(whole(id)).cols, regGrid(whole(id)).rows, regGrid(whole(id)).oc, regGrid(whole(id)).or], id + ' as the page builds it');
  }
});

/* the page loader as build.py writes it, with a lazy region's file for each of the twelve */
const url = (kind, id) => `/assets/${kind}-${id}.0123456789.js`;
const ids = mapKit(src, 'meridian').ids;
const entries = [['/assets/firebase.0123456789.js', false], ...ids.map(id => [url('maps', id), false, '@map']),
  ['/assets/maps-reach.0123456789.js', false, '@reach'], ...NEW.map(id => [url('regx', id), true, '@regx']),
  ['/assets/content.0123456789.js', true], ['/assets/game.0123456789.js', true], ['/assets/shim.0123456789.js', false]];
const py = spawnSync('python', ['-c', 'import build,json,sys;a=json.loads(sys.stdin.read());sys.stdout.write(build.game_loader(a,wait_from=None))'],
  { cwd: ROOT, input: JSON.stringify(entries), encoding: 'utf8' });
const LOADER = py.stdout;
function load({ local = {}, session = {}, href = 'https://edictumgame.com/' } = {}) {
  const own = Object.prototype.hasOwnProperty, added = [];
  const st = o => ({ getItem: k => own.call(o, k) ? o[k] : null });
  const ctx = { document: { hidden: true, createElement: () => ({}), head: { appendChild() {} }, body: { appendChild: s => added.push(s) } },
    sessionStorage: st(session), localStorage: st(local), location: { href, hostname: new URL(href).hostname }, URL, Promise, setTimeout };
  ctx.window = { __edictum: { bootError() {} }, addEventListener() {} };
  vm.runInNewContext(LOADER, ctx);
  return added;
}
test('the loader adds a lazy region’s file only in a tab that shows that region, before the game, and needs it', () => {
  assert.ok(LOADER && !py.status, 'build.py writes the loader: ' + py.stderr);
  const nation = reg => JSON.stringify({ name: 'Testland', reg });
  const CASES = {
    'a player in the Thornwood Marches': { local: { 'statehood.nation.v1': nation('thornwood') } },
    'a newcomer who chose the Acacia Plains': { local: { 'statehood.region': 'acaciaplains' } },
    'a recruiting link to the Windward Pampas': { href: 'https://edictumgame.com/?recruit=abc&rg=windward' },
    'visiting the Austral Ice': { local: { 'statehood.nation.v1': nation('greywater') }, session: { 'edictum.observe': 'australice' } },
    'an admin’s player view in the Red Outback': { local: { 'statehood.nation.v1': nation('greywater') }, session: { 'edictum.pview': 'u1|redoutback' } },
    'a player in Frostmarch': { local: { 'statehood.nation.v1': nation('frostmarch') } },
    'a player of the Cedar Shore visiting Frostmarch': { local: { 'statehood.nation.v1': nation('cedarshore') }, session: { 'edictum.observe': 'frostmarch' } },
    'a newcomer on the site': {},
  };
  const seen = new Set();
  for (const [name, env] of Object.entries(CASES)) {
    const reg = gameRegion(src, env), added = load(env), files = added.map(s => s.src.split('/').pop().split('.')[0]);
    const regx = files.filter(f => f.startsWith('regx-'));
    assert.deepEqual(regx, NEW.includes(reg) ? ['regx-' + reg] : [], name + ': the game shows ' + reg);
    if (regx.length) {
      seen.add(reg);
      assert.ok(files.indexOf(regx[0]) < files.indexOf('game') && files.indexOf(regx[0]) > files.indexOf('maps-' + reg), name + ': after its map, before the game');
      assert.equal(typeof added.find(s => /regx-/.test(s.src)).onerror, 'function', name + ': a failed download is said');
    }
  }
  assert.equal(seen.size, 5, 'five of the twelve reached');
});

test('the twelve are closed until an admin opens them, in the rules and on the server, and named everywhere a region is', () => {
  const rules = read('firestore.rules'), DATA = JSON.parse(read('functions/civic-data.json'));
  const region = cut(rules, 'function region(r) {', '}'), enabled = cut(rules, 'function regionEnabled(r) {', '}');
  const colours = vm.runInNewContext('(' + src.match(/const CHAT_DEL_COLORS=(\{[^}]+\})/)[1] + ')');
  const games = vm.runInNewContext('(' + src.match(/const GAMES_WORD=(\{[^}]+\})/)[1] + ')');
  for (const id of NEW) {
    assert.ok(region.includes(`'${id}'`), id + ' is a real region in the rules');
    assert.ok(enabled.includes(`'${id}'`), id + ' reads as closed in the rules with no status document');
    assert.equal(DATA.regions.find(r => r.id === id).soon, true, id + ' is soon on the server (functions/eligibility.js)');
    assert.match(colours[id] || '', /^#[0-9a-f]{6}$/, id + ' has its colour (Council seat, Delegate pill)');
    assert.ok(games[id], id + ' names its Games');
  }
  assert.equal(new Set(Object.values(colours)).size, Object.keys(colours).length, 'every region a colour of its own');
});

test('the Council chamber: the first 27 regions keep their desks, the twelve take the back row north to south', () => {
  const code = cut(src, 'const REGIONS_EXTRA=', 'const REGION_FR=') + cut(src, 'const REGION_FR=', 'const REGIONS=[REGION_MER]')
    + '\nconst REGIONS=[REGION_MER].concat(REGIONS_EXTRA);\n' + fn(src, 'wacLat') + fn(src, 'wacOrder') + '\nreturn wacOrder().map(r=>r.id);';
  const order = new Function(code)();
  const was = JSON.parse(read('test/region-ids.json')).council;
  assert.equal(order.length, 39);
  assert.deepEqual(order.slice(0, 27), was.slice(0, 27), 'the first 27 desks as they were');
  assert.deepEqual(order.slice(27), NEW, 'the back row, north (left) to south (right)');
  for (let i = 28; i < 39; i++) assert.ok(whole(order[i - 1]).geo.lat[0] + whole(order[i - 1]).geo.lat[1] >= whole(order[i]).geo.lat[0] + whole(order[i]).geo.lat[1], order[i]);
});

test('a region south of the equator reads its climate as its mirror in the north does; the old labels are unchanged', () => {
  const regClimate = vm.runInNewContext('const cap1=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;' + fn(src, 'regClimate') + ';regClimate');
  const old = R => { const [a, b] = R.geo.lat, t = lt => { const v = 26 - (lt - 22) * 0.42; return v < 3 ? 'subarctic' : v < 8 ? 'cold' : v < 15 ? 'temperate' : v < 19 ? 'warm' : 'subtropical'; }; const x = t(a), y = t(b); return x === y ? x[0].toUpperCase() + x.slice(1) : x[0].toUpperCase() + x.slice(1) + ' to ' + y; };
  for (const R of WHOLE.slice(0, 26)) assert.equal(regClimate(R), old(R), R.id);
  const mirror = R => ({ geo: { lat: [-R.geo.lat[1], -R.geo.lat[0]] } });
  for (const id of NEW.filter(id => whole(id).geo.lat[0] < 0)) assert.equal(regClimate(whole(id)), regClimate(mirror(whole(id))), id);
  assert.equal(regClimate(whole('australice')), 'Subarctic to cold');
  assert.equal(regClimate(whole('acaciaplains')), 'Subtropical', 'across the equator, the equator is its warmest');
});
