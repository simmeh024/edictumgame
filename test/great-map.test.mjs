// The Great Map (30 December 2026; docs/great-map.md): where every region lies in the one world, what fills the sea between
// them, and that a hex is where its region is. The drawing core (game/lazy/greatmap.js) runs here as it does in its worker.
//   node --test test/great-map.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { WORLD, WORLD_AT, farHexes } from '../functions/gateway-rules.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), LAZY = read('game/lazy/greatmap.js'), PART = read('game/parts/js/2027-01-02-great-map.js');
const REGIONS = JSON.parse(read('functions/civic-data.json')).regions.map(r => ({ id: r.id, name: r.name || r.id, cols: r.cols, rows: r.rows, soon: r.soon, geo: { lat: [60, -20], wet: 0 } }));
function load() {
  const c = vm.createContext({ console, Math, Date, URL, performance: { now: () => 0 } }); c.window = c; c.addEventListener = undefined; vm.runInContext(LAZY, c, { filename: 'greatmap.js' });
  const G = { S: { view: '', nation: null }, WMP: {}, REG: REGIONS.find(r => r.id === 'meridian'), REGIONS, REG_BY_ID: Object.fromEntries(REGIONS.map(r => [r.id, r])), WORLD, WORLD_AT, regGrid: r => ({ cols: r.cols, rows: r.rows }), clamp: (v, a, b) => Math.max(a, Math.min(b, v)), hash: s => [...s].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0, 2166136261), esc: s => s, fmt0: String };
  return c.EdictumLazy.greatmap(G);
}
const plain = v => JSON.parse(JSON.stringify(v)), M = load(), two = load(), W = M.world.W, H = M.world.H, R = M.world.rects, wrap = d => ((d % W) + W * 1.5) % W - W / 2;
/* how far two turned rectangles lie apart (separating axes); below 0 they overlap */
const axes = r => [[r.c, r.s], [-r.s, r.c]], ext = (r, u) => { const A = axes(r); return Math.abs(A[0][0] * u[0] + A[0][1] * u[1]) * r.w / 2 + Math.abs(A[1][0] * u[0] + A[1][1] * u[1]) * r.h / 2; };
const apart = (a, b) => Math.max(...[...axes(a), ...axes(b)].map(u => Math.abs(wrap(b.x - a.x) * u[0] + (b.y - a.y) * u[1]) - ext(a, u) - ext(b, u)));

test('every region of the game is on the map, open or not, and the hidden one is not', () => {
  assert.deepEqual(plain(R.map(r => r.id)).sort(), REGIONS.map(r => r.id).sort()); assert.equal(R.length, 39); assert.ok(REGIONS.some(r => r.soon)); assert.ok(!('reach' in WORLD_AT) && !('forbidden' in WORLD_AT)); assert.ok(!/reach'|forbidden/i.test(LAZY.replace(/meridianreach/gi, '')), 'nor named in it');
});

test('scattered and turned, not in rows: no two overlap, and all lie on the map', () => {
  let min = 1e9; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) min = Math.min(min, apart(R[i], R[j])); assert.ok(min >= 5, 'the closest two are ' + min.toFixed(1) + ' hexes apart');
  for (const r of R) { const e = ext(r, [0, 1]); assert.ok(r.y - e > 0 && r.y + e < H, r.id + ' lies on the map'); }
  const turn = R.map(r => Math.abs(((r.d % 180) + 270) % 180 - 90)); assert.ok(turn.filter(d => d > 8).length >= 26, 'most are turned'); assert.ok(turn.filter(d => d > 45).length >= 6, 'some a long way'); assert.equal(new Set(R.map(r => Math.round(r.y / 20))).size > 24, true, 'no rows'); assert.equal(new Set(R.map(r => Math.round(r.x / 20))).size > 28, true, 'no columns');
});

test('islands fill the sea between them, outside every region, the same for everyone', () => {
  const { isles, world } = M; assert.ok(isles.length > 80, isles.length + ' islands with a name'); assert.equal(new Set(isles.map(q => q.nm)).size, isles.length, 'each its own name'); assert.deepEqual(plain(isles.map(q => [q.nm, q.x, q.y])), plain(two.isles.map(q => [q.nm, q.x, q.y]))); assert.ok(world.cores.length > 200, world.cores.length + ' in all');
  for (const q of world.cores) assert.equal(world.chartAt(q.x, q.y), '', `an island at ${q.x | 0}, ${q.y | 0} is in a region`); assert.ok(new Set(isles.map(q => q.k)).size === 3, 'single islands, chains and atolls');
  /* the widest empty water: no blank space left */
  let far = 0, at = ''; for (let y = 60; y < H - 60; y += 40) for (let x = 0; x < W; x += 40) { let d = 1e9; for (const r of R) { const dx = wrap(x - r.x), dy = y - r.y, a = Math.abs(dx * r.c + dy * r.s) - r.w / 2, b = Math.abs(dy * r.c - dx * r.s) - r.h / 2; d = Math.min(d, Math.hypot(Math.max(0, a), Math.max(0, b))); } for (const q of world.cores) d = Math.min(d, Math.hypot(wrap(x - q.x), y - q.y) - q.r); if (d > far) { far = d; at = `${x}, ${y}`; } } assert.ok(far < 170, `${far | 0} hexes of nothing at ${at}`);
  const names = REGIONS.map(r => r.name.toLowerCase()); for (const q of isles) assert.ok(!names.includes(q.nm.toLowerCase()), q.nm);
});

test('a hex of a region is where the map shows that region', () => {
  for (const r of REGIONS) for (const [q, y] of [[0.1, 0.1], [0.9, 0.12], [0.5, 0.5], [0.08, 0.9], [0.92, 0.88]]) { const c = Math.floor(r.rows * y) * r.cols + Math.floor(r.cols * q), p = M.world.spot(r.id, c); assert.equal(M.world.chartAt(p[0], p[1]), r.id, `${r.id} ${q} ${y}`); }
  assert.equal(M.world.spot('nowhere', 5), null);
});

test('the pictures: opaque, the same each time, with land and sea; a region that is not open is drawn no darker', () => {
  const q = M.isles.filter(i => i.k === 'land' && i.r < 34).sort((a, b) => b.r - a.r)[0], a = M.world.draw(q.x - 40, q.y - 40, 0.8, 64, 64, 'light'), b = two.world.draw(q.x - 40, q.y - 40, 0.8, 64, 64, 'light'); assert.deepEqual([...a], [...b]); let land = 0, sea = 0; for (let i = 0; i < a.length; i += 4) { assert.equal(a[i + 3], 255); if (a[i + 2] > a[i] + 20) sea++; else land++; } assert.ok(land > 200 && sea > 200, `${land} land, ${sea} sea`);
  assert.notDeepEqual([...M.world.draw(q.x - 40, q.y - 40, 0.8, 16, 16, 'dark')], [...M.world.draw(q.x - 40, q.y - 40, 0.8, 16, 16, 'light')]);
  /* two regions with the same land, one of them not open: the same colours */
  const [open, shut] = [REGIONS.find(r => !r.soon && r.id !== 'meridian'), REGIONS.find(r => r.soon)], seen = [open, shut].map(r => { const N = r.cols * r.rows, T = new Uint8Array(N).fill(2), B = new Uint8Array(N).fill(1), m = two; m.world.fill(r.id, r.cols, r.rows, T, B, { wet: 0 }); const at = R.find(x => x.id === r.id), px = m.world.draw(at.x - 20, at.y - 20, 0.8, 32, 32, 'light'); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (px.length / 4); }); assert.ok(Math.abs(seen[0] - seen[1]) < 40, seen.join(' and '));
  const core = LAZY.slice(LAZY.indexOf('function worldCore'), LAZY.indexOf('const LAYOUT')); assert.ok(!/regDisabled|soon/.test(core), 'the pictures do not know which regions are open');
});

test('how far a flight goes follows from the map', () => {
  const D = []; for (const a in WORLD_AT) for (const b in WORLD_AT) if (a < b) D.push([farHexes(a, b), a, b]); D.sort((p, q) => p[0] - q[0]); assert.equal(D[0][0], 400); assert.equal(D.at(-1)[0], 600); assert.ok(D.filter(d => d[0] === 400).length <= 2 && D.filter(d => d[0] === 600).length <= 2);
});

test('it is worked out in the background, and lends the page no more than it needs', () => {
  assert.match(LAZY, /new Worker\(/); assert.match(LAZY, /WMP\.want/); assert.match(PART, /LZ_API\.greatmap=/); assert.match(read('docs/great-map.md'), /WORLD_AT/);
});

/* the part's own lines about where the map is found, run beside stand-ins for the game's */
const found = (over = {}) => {
  const a = PART.indexOf('const WM_ROW='), b = PART.indexOf('/* ── the flights ── */'); assert.ok(a > 0 && b > a, 'the lines are there');
  const page = v => () => `<header class="vh"><h1>${v}</h1></header><p>${v}</p>`;
  const c = vm.createContext({ OBS: false, S: { view: 'nation' }, WMP: { from: 'world' }, NAV_LABELS: { greatmap: 'The Great Map' }, NAV_WORDS: { greatmap: 'globe' }, NAV_PARENT: { explore: 'map' }, UX_SETTINGS: [], VIEWS_EXT: { world: page('world'), airroutes: page('airroutes') }, tradeView: page('trade'),
    navGroups: () => [{ k: 'abroad', l: 'Abroad', items: [['trade', 'Trade'], ['world', 'The World'], ['greatmap', 'The Great Map']] }, { k: 'mine', l: 'Mine', items: [['greatmap', 'The Great Map']] }], go(v) { c.S.view = v; }, ...over });
  vm.runInContext(PART.slice(a, b) + '\n;this.X={wmRow,wmWithRow};', c); return c;
};
const tabs = h => [...h.matchAll(/aria-selected="(true|false)" data-act="go" data-v="(\w+)">([^<]+)</g)].map(m => [m[2], m[3], m[1] === 'true']);

test('it is not in the menu, whatever menu a player made, and the search still finds it', () => {
  const c = found(); assert.equal(JSON.stringify(c.navGroups()), JSON.stringify([{ k: 'abroad', l: 'Abroad', items: [['trade', 'Trade'], ['world', 'The World']] }])); assert.ok(!/NAV_GROUPS/.test(PART));
  assert.equal(c.UX_SETTINGS.length, 1); assert.equal(c.UX_SETTINGS[0].view, 'greatmap'); assert.equal(c.UX_SETTINGS[0].when(), true); assert.equal(found({ OBS: true }).UX_SETTINGS[0].when(), false);
});

test('World, Trade and Air routes have it as their second tab, under the title', () => {
  const c = found(), P = { world: ['The World', c.VIEWS_EXT.world()], trade: ['Trade', c.tradeView()], airroutes: ['Air routes', c.VIEWS_EXT.airroutes()] };
  for (const k in P) { assert.deepEqual(tabs(P[k][1]), [[k, P[k][0], true], ['greatmap', 'The Great Map', false]]); assert.match(P[k][1], /<\/header><div class="stabs map-tabs"[^]*<\/div><p>/); }
  const o = found({ OBS: true }); assert.deepEqual(tabs(o.VIEWS_EXT.world()), [], 'a visitor of another region has no Great Map to go to'); assert.equal(c.X.wmWithRow('no title', 'row'), 'no title');
});

test('on the map page it stands between World map and Expeditions', () => {
  const src = read('game/parts/js/0120-migration.js'); assert.match(src, /\[\['map','World map'\],\['greatmap','The Great Map'\],\['explore','Expeditions'\],\['atlas','Atlas'\]\]/);
});

test('it keeps the row of the page it was opened from, and the menu marks that page', () => {
  const c = found(); for (const [from, want] of [['trade', 'trade'], ['airroutes', 'airroutes'], ['map', 'map'], ['atlas', 'map'], ['explore', 'map'], ['world', 'world'], ['gateway', 'world']]) { c.S.view = from; c.go('greatmap'); assert.equal(c.WMP.from, want, from); assert.equal(c.NAV_PARENT.greatmap, want); c.go('greatmap'); assert.equal(c.WMP.from, want, 'opened again from itself'); }
  assert.match(PART, /WMP\.from==='map'\?mapTabs\('greatmap'\):wmRow\(WMP\.from,'greatmap'\)/);
});
