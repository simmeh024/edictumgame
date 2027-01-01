// The regions' lazy details (docs/game-source.md, "Lazy regions"): the twelve of 19 Dec 2026 since then, every region but
// Meridian Reach since 25 Dec 2026. The source holds them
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
const SIX = ['birchlands', 'storiedrealms', 'sardinecoast', 'peacockhills', 'vanillacoast', 'fernlands'];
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

/* every lazy region: all but Meridian Reach */
const LAZY = WHOLE.map(R => R.id), OLD = LAZY.slice(0, 26);
test('the regions are whole in the source, the twelve and then the six last, and the build splits every one but Meridian', () => {
  assert.deepEqual(WHOLE.slice(-18).map(R => R.id), NEW.concat(SIX));
  assert.equal(WHOLE.length, 44, 'Meridian and 44 more: 45 regions');
  assert.deepEqual(Object.keys(SPLIT.files).sort(), LAZY.concat('forbidden').sort(), 'and the Forbidden Reach, which is in no list');
  assert.deepEqual(SLIM.map(R => R.id), LAZY, 'in the same order');
  assert.deepEqual(SLIM.filter(R => R.lz === 2).map(R => R.id), ['terra'], 'Terra alone has neither a frontier nor Southern Reaches');
  assert.match(src, /const REGX_URLS=\/\*REGX_URLS\*\/\{\},REGX_AT=27;/);
  assert.equal(1 + WHOLE.findIndex(R => R.id === NEW[0]), 27, 'REGX_AT: the first lazy region in REGIONS, Meridian first');
  for (const id of NEW) {
    const R = whole(id);
    assert.ok(R.lands.length >= 20 && R.frontier.length && R.south.length === 12 && R.npcs.length >= 5, id + ' is whole in the source');
    assert.equal(R.soon, true, id + ' opens as Terra does, closed until an admin opens it');
  }
});

test('game.js keeps what any page shows of a lazy region; its own file holds the rest', () => {
  for (const id of LAZY) {
    const L = slim(id), D = detail(id), R = whole(id), terra = id === 'terra';
    assert.deepEqual(Object.keys(L).sort(), ['cap', 'geo', 'id', 'lz', 'name', 'nn', 'rp', 'short', 'soon', 'the'].filter(k => k === 'cap' || k === 'soon' || k === 'rp' ? k in R : true), id);
    assert.equal(L.lz, terra ? 2 : 1);
    assert.deepEqual(L.nn, R.npcs.map(n => n.name), id + ': its computer nations’ names, for counts and name checks');
    assert.deepEqual(Object.keys(D).sort(), ['blocs', 'desc', 'frontier', 'lands', 'npcs', 'south'].filter(k => !terra || k !== 'frontier' && k !== 'south'));
    assert.ok(!NOFR.includes(R.desc), id + ': the description is in its own file (and in French and Spanish, in fr.js and es.js)');
    assert.ok(SPLIT.files[id].startsWith(`(window.__edictum.regx||(window.__edictum.regx={}))["${id}"]=`), id + ' adds itself beside the others');
    /* the long texts are in the region's file and not in the game */
    for (const n of R.npcs) for (const t of [n.motto, n.fx[0], n.voice.open, n.voice.lines[2]]) {
      if (OUTSIDE.includes(t)) continue;
      assert.ok(!SPLIT.code.includes(t), `${n.id}: "${t.slice(0, 40)}…" is not in game.js`);
      assert.ok(SPLIT.files[id].includes(JSON.stringify(t).slice(1, -1)), `${n.id}: it is in ${id}'s file`);
    }
  }
  assert.ok(SPLIT.code.length < src.length - 330000, 'the game is lighter by the regions’ details');
  assert.ok(JSON.stringify(SLIM).length < 15200, 'and keeps about a third of a KB of each');
});

test('the game counts a region’s computer nations from regNpcNames, never from a list a lazy region lacks', () => {
  /* the front page, the founding page and the World page once counted R.npcs, which a slim entry has not */
  const game = src.slice(0, src.indexOf('/*FR_MORE*/')) + src.slice(src.indexOf('/*FR_MORE_END*/'));
  assert.doesNotMatch(game, /NPCS_MER:R\.npcs\)\.length/);
  assert.equal((game.match(/regNpcNames\(R\)\.length/g) || []).length, 4, 'the front page, the founding page (twice) and the World page’s cards');
});

test('merging a region’s file into its slim entry gives the region back exactly as written', () => {
  for (const id of LAZY) {
    const M = Object.assign(structuredClone(slim(id)), detail(id));
    delete M.lz; delete M.nn;
    assert.deepEqual(M, whole(id), id);
  }
});

test('the split refuses a lazy region with a field it does not know, or without its lists', () => {
  const one = (R) => `x=/*REGX*/[${JSON.stringify(R)}]/*REGX_END*/;`;
  const R = whole('thornwood');
  assert.throws(() => splitRegions(one({ ...R, wonder: 1 })), /a field the split does not know \(wonder\)/);
  assert.throws(() => splitRegions(one({ ...R, south: [] })), /needs lands, computer nations, and a frontier and Southern Reaches or neither/);
  assert.throws(() => splitRegions(one({ ...R, lands: undefined })), /needs lands, computer nations/);
  assert.throws(() => splitRegions('no marks here'), /must mark its lazy regions once/);
  assert.throws(() => splitRegions(one(R) + one(R)), /must mark its lazy regions once/);
});

/* regxFill, as the game has it, on a page whose window, loader and network are stand-ins */
function filler({ loaded = {}, net = {} } = {}) {
  const code = cut(src, 'const REGX_URLS=', 'regxFill(REG);').replace('/*REGX_URLS*/{}', JSON.stringify(Object.fromEntries(LAZY.map(id => [id, `/assets/regx-${id}.0123456789.js`]))));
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
  /* a region that is whole is left alone */
  f = filler();
  const G = whole('greywater');
  assert.equal(f.regxFill(G), G);
  assert.deepEqual(f.asked, []);
});

/* regxLoad, as the game has it: the World page opening a lazy region the page is not in */
function loader({ net = {} } = {}) {
  const code = cut(src, 'const REGX_URLS=', 'regxFill(REG);').replace('/*REGX_URLS*/{}', JSON.stringify(Object.fromEntries(LAZY.map(id => [id, `/assets/regx-${id}.0123456789.js`]))))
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
  for (const id of LAZY) {
    assert.deepEqual(regGrid(slim(id)), regGrid(whole(id)), id);
    if (OLD.includes(id) && !['frostmarch', 'greywater', 'terra'].includes(id)) continue; // mapKit is slow: the three that differ in kind
    const K = mapKit(src, id);
    assert.deepEqual([K.MAP_COLS, K.MAP_ROWS, K.CHART_COLS, K.CHART_ROWS], [regGrid(whole(id)).cols, regGrid(whole(id)).rows, regGrid(whole(id)).oc, regGrid(whole(id)).or], id + ' as the page builds it');
  }
});

/* the page loader as build.py writes it, with a file for each lazy region */
const url = (kind, id) => `/assets/${kind}-${id}.0123456789.js`;
const ids = mapKit(src, 'meridian').ids;
const entries = [['/assets/firebase.0123456789.js', false], ...ids.map(id => [url('maps', id), false, '@map']),
  ['/assets/maps-reach.0123456789.js', false, '@reach'], ...LAZY.map(id => [url('regx', id), true, '@regx']),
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
    'a player in Meridian Reach': { local: { 'statehood.nation.v1': nation('meridian') } },
  };
  const seen = new Set();
  for (const [name, env] of Object.entries(CASES)) {
    const reg = gameRegion(src, env), added = load(env), files = added.map(s => s.src.split('/').pop().split('.')[0]);
    const regx = files.filter(f => f.startsWith('regx-'));
    assert.deepEqual(regx, LAZY.includes(reg) ? ['regx-' + reg] : [], name + ': the game shows ' + reg);
    if (regx.length) {
      seen.add(reg);
      assert.ok(files.indexOf(regx[0]) < files.indexOf('game') && files.indexOf(regx[0]) > files.indexOf('maps-' + reg), name + ': after its map, before the game');
      assert.equal(typeof added.find(s => /regx-/.test(s.src)).onerror, 'function', name + ': a failed download is said');
    }
  }
  assert.equal(seen.size, 7, 'five of the twelve reached, Frostmarch and the newcomer’s Greywater');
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

test('the Council chamber: the first 27 regions keep their desks, the twelve take the back row north to south, and the six sit between them', () => {
  const code = cut(src, 'const REGIONS_EXTRA=', 'const REGION_FR=') + cut(src, 'const REGION_FR=', 'const REGIONS=[REGION_MER]')
    + '\nconst REGIONS=[REGION_MER].concat(REGIONS_EXTRA);\n' + fn(src, 'wacLat') + fn(src, 'wacOrder') + '\nreturn wacOrder().map(r=>r.id);';
  const order = new Function(code)();
  const was = JSON.parse(read('test/region-ids.json')).council;
  assert.equal(order.length, 45);
  assert.deepEqual(order.slice(0, 27), was.slice(0, 27), 'the first 27 desks as they were');
  assert.deepEqual(order.slice(27, 39), NEW, 'the back row, north (left) to south (right)');
  assert.deepEqual(order.slice(39), SIX, 'and the six between them, north to south');
  for (let i = 28; i < 45; i++) if (i !== 39) assert.ok(whole(order[i - 1]).geo.lat[0] + whole(order[i - 1]).geo.lat[1] >= whole(order[i]).geo.lat[0] + whole(order[i]).geo.lat[1], order[i]);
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

/* the nations in brief, as the game reads them (regnOf): REGN_URL's file, and a page drawn again when it arrives */
function brief({ net = SPLIT.brief } = {}) {
  const code = cut(src, "const REGN_URL=", 'const REG_MER=').replace("/*REGN_URL*/''", "'/assets/regn.0123456789.js'");
  const added = [], clock = { t: 1e12 }, drawn = [];
  const ctx = { window: { __edictum: {} }, Promise, Date: { now: () => clock.t }, NPCS_MER: [{ id: 'npc-karvesk', name: 'Karvesk', motto: 'M', flag: { c: ['#111111'] } }], render: () => drawn.push(1) };
  ctx.document = { createElement: () => ({}), head: { appendChild: s => { added.push(s.src); setTimeout(() => { if (net == null) return s.onerror(); vm.runInContext(net, ctx); s.onload(); }, 1); } } };
  vm.createContext(ctx); vm.runInContext(code + '\nthis.regnOf=regnOf;', ctx);
  return { regnOf: ctx.regnOf, added, clock, drawn, ctx };
}
const tick = () => new Promise(r => setTimeout(r, 15));
test('the nations in brief: every region’s, from one file, fetched when first asked for and only once', async () => {
  const f = brief(), R = slim('frostmarch');
  assert.equal(f.regnOf({ id: 'meridian' })[0].name, 'Karvesk', 'Meridian’s own list, at once');
  assert.deepEqual(f.regnOf(whole('ashen')), whole('ashen').npcs, 'a region that is whole answers for itself');
  assert.deepEqual(f.added, [], 'and nothing is fetched for either');
  assert.equal(f.regnOf(R), null); assert.equal(f.regnOf(slim('ashen')), null);
  assert.deepEqual(f.added, ['/assets/regn.0123456789.js'], 'one download for two asks');
  await tick();
  assert.equal(f.drawn.length, 1, 'the page is drawn again once it is in');
  for (const id of LAZY) assert.deepEqual(structuredClone(f.regnOf(slim(id))), whole(id).npcs.map(n => ({ id: n.id, name: n.name, motto: n.motto, flag: n.flag })), id);
  assert.equal(f.added.length, 1);
  const g = brief({ net: null });
  assert.equal(g.regnOf(R), null); await tick(); assert.equal(g.regnOf(R), null);
  assert.equal(g.added.length, 1, 'a failed download is not asked for again at once'); assert.equal(g.drawn.length, 0);
  g.clock.t += 21e3; g.regnOf(R); assert.equal(g.added.length, 2, 'but 20 seconds on');
});

test('the Moon’s and Mars’s landmarks are the same from every region, and wait for the nations in brief', async () => {
  const REG_AT = 27, mer = vm.runInNewContext(cut(src, 'const NPCS_MER = [', 'const NPCS = ') + ';NPCS_MER');
  const marks = (list, regnOf) => new Function('REGIONS', 'REGX_AT', 'regnOf', 'hash', 'spH', 'spDist', fn(src, 'spLandmarks') + ';return spLandmarks;')(list, REG_AT, regnOf,
    s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; },
    (a, b, c) => { let h = Math.imul((a ^ Math.imul(b + 1, 374761393) ^ Math.imul(c + 1, 668265263)) >>> 0, 1274126177); h ^= h >>> 13; return (Math.imul(h, 1103515245) >>> 0) / 4294967296; }, () => 9);
  const body = id => ({ id, seed: 11, COLS: 400, ROWS: 200 });
  const merR = { id: 'meridian', name: 'Meridian Reach' }, all = [merR, ...WHOLE], seen = [merR, ...SLIM.map(R => R.id === 'ashen' ? whole('ashen') : R)];
  const was = R => R.id === 'meridian' ? mer : R.npcs, f = brief(); f.ctx.NPCS_MER.splice(0, 1, ...mer);
  for (const id of ['moon', 'mars']) {
    const B = body(id), old = marks(all, was)(body(id));
    assert.ok(old.length > (id === 'moon' ? 100 : 15), id + ': ' + old.length);
    if (id === 'moon') { assert.deepEqual(marks(seen, f.regnOf)(B), [], 'none before the file'); assert.equal(B.lm, undefined, 'and nothing kept'); assert.equal(B.lmAt.size, 0); await tick(); }
    assert.deepEqual(structuredClone(marks(seen, f.regnOf)(B)), structuredClone(old), id);
    assert.equal(B.lmAt.size, old.length);
  }
});

test('Par Pari finds a computer nation’s flag whichever region it is from', async () => {
  const f = brief(), at = src.indexOf('let prpNpcs=null;');
  const flag = new Function('REGIONS', 'NPCS', 'regnOf', 'flagSVG', src.slice(at, src.indexOf('/* a nation’s flag', at) > 0 ? src.indexOf('/* a nation’s flag', at) : src.indexOf('/* a nation\'s flag by its chatFlags', at)) + ';return prpNpcFlag;')([...SLIM.map(R => R.id === 'ashen' ? whole('ashen') : R)], whole('ashen').npcs, f.regnOf, (F, t) => JSON.stringify(F) + t);
  const mine = whole('ashen').npcs[0], far = whole('frostmarch').npcs[0];
  assert.equal(flag(mine.id), JSON.stringify(mine.flag) + 'Flag of ' + mine.name, 'this page’s own region at once');
  assert.equal(flag(far.id), '', 'another region’s once the file is in');
  await tick();
  assert.equal(flag(far.id), JSON.stringify(far.flag) + 'Flag of ' + far.name);
  assert.equal(flag('npc-nobody'), '');
});

/* ── the Forbidden Reach, split the same way (1 January 2027) ── */
test('the Forbidden Reach keeps in the game what any page may show of it; the rest is a file of its own', () => {
  const at = s => structuredClone(vm.runInNewContext('(' + cut(s, 'const REGION_FR=', 'const REGIONS=[REGION_MER]').replace('const REGION_FR=', '').replace('/*FRX_END*/', '').trim().replace(/;$/, '') + ')'));
  const W = at(src), L = at(SPLIT.code), D = detail('forbidden');
  assert.deepEqual(Object.keys(L).sort(), ['cap', 'geo', 'id', 'lz', 'name', 'nn', 'short', 'the']); assert.equal(L.lz, 2, 'neither a frontier nor Southern Reaches'); assert.deepEqual(L.nn, W.npcs.map(n => n.name));
  const { lz, nn, ...rest } = L; assert.deepEqual({ ...rest, ...D }, W, 'the two halves are the region');
  assert.ok(!SPLIT.code.includes(W.desc) && !SPLIT.code.includes(W.npcs[0].voice.open), 'its texts left the game');
  assert.ok(!SPLIT.brief.includes('npc-forbidden'), 'nor are its nations among those every page may ask for');
  assert.match(src, /const who=regNpcNames\(R\),n=who\.length;/, 'the staff\'s page counts them by name');
  assert.throws(() => splitRegions(src.replace('/*FRX_END*/', '')), /mark the Forbidden Reach once/);
});
