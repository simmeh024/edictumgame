// The region's ventures, part 4 (18 December 2026; docs/region-ventures.md): the World Ranking's Regions tab. The job's
// order of the regions (rankNets), what it keeps on rankWorld/meta, the game's count of a region's network (wrlNetBake,
// run on a small map), how the page reads and shows the list, and the wiring of the job and the address.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';
import { rankNets, rankDocs, NET_MIN } from '../jobs/stats/world-rank-core.mjs';

const html = gameSource(), job = readFileSync(new URL('../jobs/stats/world-rank.mjs', import.meta.url), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));
function block(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const line = name => { const m = html.match(new RegExp('\\nconst ' + name + '=[^\\n]+')); assert.ok(m, name + ' is found'); return m[0]; };
const NOW = Date.UTC(2026, 11, 21), DAY = 864e5;

test('the regions are ranked by share, then by how many lie on the network; equals share a rank', () => {
  const rows = rankNets([
    { reg: 'meridian', on: 6, of: 12, open: 9 },
    { reg: 'coralreach', on: 17, of: 21, open: 20 },
    { reg: 'saffron', on: 3, of: 6, open: 2 },
    { reg: 'frostmarch', on: 8, of: 18, open: 7 },
    { reg: 'mistral', on: 8, of: 18, open: 11 },
    { reg: 'longvalley', on: 0, of: 9, open: 0 },
  ]);
  assert.deepEqual(rows.map(x => [x.r, x.rg, x.on, x.of, x.v]), [
    [1, 'coralreach', 17, 21, 20], [2, 'meridian', 6, 12, 9], [3, 'saffron', 3, 6, 2], [4, 'frostmarch', 8, 18, 7], [4, 'mistral', 8, 18, 11], [6, 'longvalley', 0, 9, 0]]);
  /* the fractions decide, not the percents shown: 662 of 1000 and 6 of 9 both show as 66% */
  assert.deepEqual(rankNets([{ reg: 'a', on: 67, of: 100 }, { reg: 'b', on: 66, of: 99 }]).map(x => [x.r, x.rg]), [[1, 'a'], [2, 'b']]);
  assert.deepEqual(rankNets([{ reg: 'a', on: 662, of: 1000 }, { reg: 'b', on: 6, of: 9 }]).map(x => x.rg), ['b', 'a']);
});

test('a region under six player nations follows unranked, one without any is left out, and bad figures are tidied', () => {
  const rows = rankNets([{ reg: 'tiny', on: 2, of: 2, open: 1 }, { reg: 'big', on: 2, of: 30, open: 1 }, { reg: 'small', on: 2, of: 5, open: 3 }, { reg: 'empty', on: 0, of: 0, open: 0 }, { reg: 'odd', on: 99, of: 7.9, open: -4 }, { on: 1, of: 9 }, null]);
  assert.deepEqual(rows, [{ r: 1, rg: 'odd', on: 7, of: 7, v: 0 }, { r: 2, rg: 'big', on: 2, of: 30, v: 1 }, { r: 0, rg: 'tiny', on: 2, of: 2, v: 1 }, { r: 0, rg: 'small', on: 2, of: 5, v: 3 }]);
  assert.deepEqual(rankNets([]), []); assert.deepEqual(rankNets(null), []);
  const one = Number(/const JV_NET=\{[^\n]*?one:(\d+)\}/.exec(html)[1]);
  assert.equal(NET_MIN, one, 'the job and the game agree on the smallest region that counts, the One Region honour’s');
});

test('the list goes on the ranking’s meta, and stays off it when the networks could not be counted', () => {
  const nets = rankNets([{ reg: 'meridian', on: 6, of: 12, open: 9 }]), all = [{ id: 'u1', nm: 'N', rg: 'meridian', p: 5, r: 1, f: '' }];
  assert.deepEqual(rankDocs(all, { at: 1, nets }).meta.nets, [{ r: 1, rg: 'meridian', on: 6, of: 12, v: 9 }]);
  assert.ok(!('nets' in rankDocs(all, { at: 1 }).meta));
  assert.ok(!('nets' in rankDocs(all, { at: 1, nets: null }).meta));
  assert.doesNotMatch(JSON.stringify(rankDocs(all, { at: 1, nets })), /u1/, 'no uid');
});

/* the count, on a map of 40 by 5 hexes: four player nations and a computer nation in bands, one of the players hidden */
const W = 40, H = 5, N = W * H, cell = (q, r) => r * W + q;
function load() {
  const nbr = new Int32Array(N * 6).fill(-1), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]], owner = new Int16Array(N);
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) { owner[cell(q, r)] = Math.floor(q / 8); dirs.forEach(([dq, dr], d) => { const x = q + dq, y = r + dr; if (x >= 0 && x < W && y >= 0 && y < H) nbr[cell(q, r) * 6 + d] = cell(x, y); }); }
  const ids = ['a', 'b', 'npc', 'd', 'hid'], cap = i => cell(i * 8 + 4, 2);
  const list = ids.map((id, i) => ({ id, npc: id === 'npc', hid: id === 'hid', cap: cap(i), n: { name: id, cities: [{ id: 'cap', c: cap(i) }] } }));
  const T = { owner, byId: Object.fromEntries(ids.map((id, i) => [id, i])), list }, JV = { docs: new Map(), rev: 0, reg: '', ready: false };
  const ctx = vm.createContext({ JV, REG: { id: 'meridian', name: 'Meridian Reach', the: 'the Meridian Reach' }, MAP: { N, nbr }, MAP_COLS: W, CHART_COLS: W, FRONT_AT: 0, frontCell: c => c, DAY,
    docOf: () => null, npcFell: () => false, atWar: () => false, cityList: n => n.cities || [], npcCities: () => [{ id: 'cap', c: cap(2) }], territory: () => T, Date: class extends Date { static now() { return NOW; } },
    REG_BY_ID: { meridian: { name: 'Meridian Reach' }, saffron: { name: 'Saffron' }, tiny: { name: 'Tiny <i>Isle</i>' } }, WRL: { tab: 'regions' }, OBS: false,
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), fmt0: String, wrlWhen: t => 'Monday ' + new Date(t).toISOString().slice(0, 10) });
  vm.runInContext([html.match(/\nconst JV_RULES=[\s\S]*?\}\};\n/)[0], line('JV_NET'),
    ...['jvNorm', 'jvLive', 'jvVoid', 'jvIsLine', 'jvMembers', 'jvStops', 'jvNowLine', 'jvWays', 'jvWar', 'jvAdj', 'jvWhole', 'jvCityAt', 'jvOpenAt', 'jvNet', 'wrlNetBake', 'wrgNorm', 'wrgPct', 'wrgTabs', 'wrgCount', 'wrgSay', 'wrgRow', 'wrgView'].map(block)].join('\n'), ctx);
  const along = (i, j) => { const P = []; for (let q = cap(i); q <= cap(j); q++) P.push(q); return P; };
  const doc = (i, j, o = {}) => ({ reg: 'meridian', k: 'road', p: [ids[i], ids[j]], a: ids[i], b: ids[j], ca: cap(i), cb: cap(j), path: along(i, j), st: 'active', t: NOW - 9 * DAY, x: 0, at: NOW - 9 * DAY, d: NOW - 8 * DAY, f: {}, ...o });
  return { ctx, JV, doc };
}

test('the game counts a region’s network from the ventures the job hands it: player nations only, through a computer nation', () => {
  const { ctx, JV, doc } = load(), bake = vs => plain(ctx.wrlNetBake(vs));
  assert.deepEqual(bake({}), { on: 0, of: 3, open: 0 }, 'three player nations: not the computer’s, nor the hidden one');
  assert.deepEqual(bake(undefined), { on: 0, of: 3, open: 0 });
  assert.deepEqual(bake({ v1: doc(0, 1) }), { on: 2, of: 3, open: 1 });
  assert.equal(JV.reg, 'meridian'); assert.equal(JV.ready, true);
  assert.deepEqual(bake({ v1: doc(0, 1), v2: doc(1, 2), v3: doc(2, 3) }), { on: 3, of: 3, open: 3 }, 'the computer nation links them and is not counted');
  assert.deepEqual(bake({ v1: doc(0, 1), v2: doc(3, 4) }), { on: 2, of: 3, open: 2 }, 'a hidden nation is in neither figure');
  assert.deepEqual(bake({ v1: doc(0, 1, { d: NOW + DAY }), v2: doc(0, 1, { reg: 'saffron' }), v3: doc(0, 1, { st: 'offered' }), v4: { reg: 'meridian' }, v5: null }), { on: 0, of: 3, open: 0 }, 'being built, another region’s, only offered, or no venture at all');
  assert.deepEqual(bake({ v1: doc(0, 1) }), { on: 2, of: 3, open: 1 }, 'each count starts afresh');
});

test('the page reads the list: unknown regions and empty ones dropped, figures kept whole, none when the count has none', () => {
  const { ctx } = load();
  assert.equal(ctx.wrgNorm(undefined), null); assert.equal(ctx.wrgNorm({}), null);
  assert.deepEqual(plain(ctx.wrgNorm([{ r: 1, rg: 'meridian', on: 6, of: 12, v: 9 }, { r: 2, rg: 'atlantis', on: 1, of: 7 }, { r: 2, rg: 'saffron', on: 9, of: 7.5, v: 'x' }, { rg: 'tiny', of: 0 }, null, 4])),
    [{ r: 1, rg: 'meridian', on: 6, of: 12, v: 9 }, { r: 2, rg: 'saffron', on: 7, of: 7, v: 0 }]);
  assert.match(html, /nets:wrgNorm\(d\.nets\)\};/);
});

test('the tab shows the ranked regions, the player’s own in words, and the small ones apart', () => {
  const { ctx } = load(), nets = [{ r: 1, rg: 'saffron', on: 5, of: 8, v: 6 }, { r: 2, rg: 'meridian', on: 3, of: 12, v: 1 }, { r: 0, rg: 'tiny', on: 0, of: 1, v: 0 }];
  const h = ctx.wrgView({ nets }, '<dl></dl>', NOW, true);
  assert.match(h, /Your region, the Meridian Reach, is <b>#2<\/b> of 2: 3 of its 12 player nations lie on one network\./);
  assert.ok(h.indexOf('Best connected regions') < h.indexOf('Saffron') && h.indexOf('Saffron') < h.indexOf('Not ranked yet') && h.indexOf('Not ranked yet') < h.indexOf('Tiny'));
  assert.match(h, /62%/, 'rounded down, as the region page does'); assert.match(h, /25%/);
  assert.match(h, /class="wrl-row wrg-row me" data-r="2"/); assert.match(h, /data-act="go" data-v="region"/);
  assert.match(h, /None of 1 /); assert.match(h, /Tiny &lt;i>Isle/, 'names are escaped');
  const alone = nets.map(x => ({ ...x }));
  alone[1].on = 0; assert.match(ctx.wrgView({ nets: alone }, '', NOW, true), /no two of its 12 player nations shared a network/);
  alone[1].r = 0; alone[1].of = 1; assert.match(ctx.wrgView({ nets: alone }, '', NOW, true), /is not ranked yet: it had 1 player nation at this count, and 6 are needed/);
  assert.match(ctx.wrgView({ nets: [nets[0]] }, '', NOW, true), /had no player nations at this count/);
  assert.doesNotMatch(ctx.wrgView({ nets }, '', NOW, false), /Your region/, 'an observer has none');
  assert.match(ctx.wrgView({ nets: null }, '', NOW, true), /The regions are not in this count[\s\S]*Monday 2026-12-21/);
  assert.match(ctx.wrgView({ nets: [nets[2]] }, '', NOW, true), /No region is large enough to rank yet/);
  assert.match(ctx.wrgCount({ nets }), /Regions ranked<\/dt><dd>2<span class="hint">and 1 more too small to rank/);
  assert.match(ctx.wrgCount({ nets: [nets[2]] }), /<dd>0<span class="hint">1 too small to rank/);
  assert.equal(ctx.wrgCount({ nets: null }), '');
  assert.doesNotMatch(h + ctx.wrgTabs(), /[—–]/);
});

test('the job reads the ventures as of the same moment, and a network that cannot be counted never stops the nations’ ranking', () => {
  assert.match(job, /const all = db\.collection\('ventures'\), vs = pit \? await db\.runTransaction\(tx => tx\.get\(all\), \{ readOnly: true, readTime: Timestamp\.fromMillis\(at\) \}\) : await all\.get\(\);/);
  assert.match(job, /window\.G\.JV\(\)\.wrlNetBake\(vs\)/);
  assert.match(job, /nets: netWhy \? null : rankNets\(nets\)/);
  const at = job.indexOf('if (!netWhy) {\n        try {'), part = job.slice(at, job.indexOf('} catch (e) { netWhy', at) + 80);
  assert.ok(at > job.indexOf('counted.push('), 'after the region’s nations are counted'); assert.doesNotMatch(part, /failed\+\+/);
});

test('#ranking/regions opens the tab, every other way in opens the nations, and the region page leads there', () => {
  assert.match(html, /VIEW_HASH_FN\.ranking=\(\)=>'ranking'\+\(WRL\.tab==='regions'\?'\/regions':''\);/);
  assert.match(html, /WRL\.tab=h==='ranking\/regions'\?'regions':'nations';return h==='ranking\/regions'\?'ranking':f\.apply\(this,arguments\);/);
  assert.match(html, /if\(v!=='ranking'\)WRL\.tab='nations';/);
  assert.match(html, /data-act="wrg-go">Best connected regions ›<\/button>/);
  assert.match(html, /if\(!regions\)\{wrlPageLoad\(pg\);wrlRegIds\(\);\}/, 'the regions need no page of nations');
  assert.doesNotMatch(block('wrgTabs'), /gv-tab/, 'the Government page’s tab keys answer to gv-tab');
});
