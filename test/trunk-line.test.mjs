// The region's ventures, part 3 (17 December 2026; docs/region-ventures.md): the Assembly charters a trunk line between
// two capitals, which the nations along it build with railway ventures and sea tunnels, carried across each nation by
// its own railways; and the venture board, where a nation calls for partners. The server keeps the calls
// (functions/ventures.js) and the charter (functions/civic.js); the game works out the line and what it gives. These
// checks run the game's own functions on a small map of four player nations and a computer nation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as J from '../functions/venture-rules.js';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
function block(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const line = name => { const m = html.match(new RegExp('\\nconst ' + name + '=[^\\n]+')); assert.ok(m, name + ' is found'); return m[0]; };
function constOf(name) {
  const at = html.indexOf('const ' + name + '=');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return vm.runInNewContext('(' + html.slice(html.indexOf('{', at), i + 1) + ')');
}
const plain = v => JSON.parse(JSON.stringify(v));
const DAY = 864e5, NOW = Date.UTC(2026, 11, 17, 12);

test('the game and the server share the board’s rules, and the trunk line’s numbers are the owner’s', () => {
  const G = constOf('JV_RULES');
  assert.deepEqual(plain(G.call), plain(J.JV_CALL));
  assert.deepEqual(plain(J.JV_CALL), { days: 7, note: 140, kinds: ['road', 'rail', 'bridge', 'tunnel', 'lroad', 'lrail', 'air', 'lair'], dirs: ['', 'n', 'e', 's', 'w'], answers: 40, built: DAY });
  assert.equal(J.jvCallOpen({ st: 'open', ex: NOW + 1 }, NOW), true);
  assert.equal(J.jvCallOpen({ st: 'open', ex: NOW }, NOW), false, 'its seven days are over');
  assert.equal(J.jvCallOpen({ st: 'built', ex: NOW + DAY }, NOW), false, 'answered');
  assert.equal(J.jvCallOpen(null, NOW), false);
  assert.deepEqual(plain(vm.runInNewContext(line('JV_TRUNK').replace(/^\nconst JV_TRUNK=/, '(').replace(/;$/, ')'))), { min: 40, city: 0.05, flow: 0.02, water: 3 });
  assert.match(read('functions/civic.js'), /every station city on it works 5% more, and ever/, 'the debate says the same');
});

/* the map: 100 by 7 hexes of land (wide enough that the game's distance, which wraps east to west, finds no shorter way round), four player nations in bands from west to east (a, b, c, then d in the north-east),
   a computer nation e in the south-east corner. b has a second city, b2, east of its capital */
const W = 100, H = 7, N = W * H, cell = (q, r) => r * W + q;
function world() {
  const nbr = new Int32Array(N * 6).fill(-1), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) dirs.forEach(([dq, dr], d) => { const x = q + dq, y = r + dr; if (x >= 0 && x < W && y >= 0 && y < H) nbr[(r * W + q) * 6 + d] = y * W + x; });
  const owner = new Int16Array(N).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) { const c = cell(q, r); cx[c] = q * 17.3 + (r % 2) * 8.66; cy[c] = r * 15; owner[c] = q < 15 ? 0 : q < 30 ? 1 : q < 45 ? 2 : r < 5 ? 3 : 4; }
  const city = { a: cell(5, 3), b: cell(18, 3), b2: cell(27, 3), c: cell(37, 3), d: cell(54, 2), e: cell(54, 6) };
  const names = { a: 'Avel', b: 'Bel', c: 'Corr', d: 'Dun', e: 'Ember' };
  const list = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, npc: id === 'e', cap: city[id], n: { name: names[id], capital: names[id] + ' City', infra: [],
    cities: id === 'e' ? undefined : id === 'b' ? [{ id: 'cap', c: city.b, nm: 'Bel City' }, { id: 'b2', c: city.b2, nm: 'Bel Harbour' }] : [{ id: 'cap', c: city[id], nm: names[id] + ' City' }] } }));
  return { T: { owner, byId: { a: 0, b: 1, c: 2, d: 3, e: 4 }, list }, MAP: { N, COLS: W, nbr, cx, cy, T: new Uint8Array(N).fill(2) }, city, names };
}
const route = (from, to) => { const P = [from]; let q = from % W, r = (from - q) / W; const tq = to % W, tr = (to - tq) / W;
  while (q !== tq) { q += Math.sign(tq - q); P.push(cell(q, r)); } while (r !== tr) { r += Math.sign(tr - r); P.push(cell(q, r)); } return P; };
let seq = 0;
const pair = (k, a, b, ca, cb, o = {}) => ({ id: 'v' + (++seq), k, p: [a, b].sort(), a, b, ca, cb, path: route(ca, cb), st: 'active', t: NOW - 9 * DAY, at: NOW - 9 * DAY, d: NOW - 8 * DAY, end: 0, f: {}, out: {}, lv: 1, ...o });

function load({ wars = [], def = { a: 'a', b: 'd', na: 'Avel', nb: 'Dun', ti: 'The Meridian Reach Trunk Line', c: 40, by: 'a', bn: 'Avel', t: NOW - 20 * DAY } } = {}) {
  const { T, MAP, city, names } = world();
  const JV = { docs: new Map(), rev: 0, ready: true, k: 'road', st: [], calls: new Map() };
  const cities = () => [...T.list.flatMap((x, hi) => (x.n.cities || [{ id: 'cap', c: x.cap, nm: x.n.name + ' City' }]).map(c => ({ id: c.id, c: c.c, nm: c.nm, fid: x.id, hi, active: true, npc: !!x.npc, done: ['rail'], dist: [], buildOutput: { food: 100, timber: 100, iron: 100, oil: 0, goods: 100 } })))];
  const war = (a, b) => wars.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const bordersOf = (T, i) => { const s = new Set(); for (let c = 0; c < N; c++) { if (T.owner[c] !== i) continue; for (let d = 0; d < 6; d++) { const nb = MAP.nbr[c * 6 + d]; if (nb >= 0 && T.owner[nb] >= 0 && T.owner[nb] !== i) s.add(T.owner[nb]); } } return [...s]; };
  const IDENT = { tl: def };
  const ctx = vm.createContext({
    JV, JV_RULES: constOf('JV_RULES'), REG: { id: 'meridian', name: 'Meridian Reach' }, MAP, DAY, bordersOf, myId: () => 'a', S: { mode: 'world', nation: T.list[0].n },
    docOf: () => null, npcFell: () => false, atWar: war, warWith: id => ({ war: war('a', id) }), cityList: n => n.cities || [], npcCities: id => id === 'e' ? [{ id: 'cap', c: city.e, nm: 'Ember City' }] : [],
    cityState: () => ({ all: cities() }), territory: () => T, RES: ['food', 'timber', 'iron', 'oil', 'goods'], CELL_RES: {}, RES_POL: {}, cityLabel: (n, c) => c.nm || n.capital,
    nameOf: id => names[id] || id, cap1: s => s.charAt(0).toUpperCase() + s.slice(1), resName: r => r, terrName: () => 'the plains', esc: s => String(s),
    list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], numWord: n => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] || String(n),
    ASM_IDENT: { at: 1 }, asmIdent: () => IDENT, asmNpcOf: id => id === 'e' ? { id: 'e', name: 'Ember' } : null, asmRecs: () => T.list.filter(x => !x.npc).map(x => ({ id: x.id, n: x.n })),
    mpRouteShape: r => r && r.path ? r : null, mpLiveCells: r => r.path.slice(), MP_WET: k => k === 'tunnel' || k === 'bridge' || k === 'sea', MP_NET_MAX: 40, rgvCityLine: () => '',
  });
  vm.runInContext([line('JV_NET').replace(',JV_NET_MEMO=new WeakMap();', ';') + '\nconst JV_NET_MEMO=new WeakMap();', line('JV_TRUNK'), line('JV_K'), line('JV_LV_K'),
    'const JV_ACROSS=new WeakMap(),JV_BORD=new WeakMap();', cut('\nfunction jvIsLine(', '\n/* the ventures a nation takes part in'),
    ...['jvLive', 'jvWaiting', 'jvVoid', 'jvList', 'jvAdj', 'jvWhole', 'jvState', 'jvCityAt', 'jvOpenAt', 'jvNet', 'jvCross', 'jvEndsAt', 'jvFlow', 'jvTrunkFlow', 'jvTrunkCities', 'jvCityFx', 'jvName', 'hexDist'].map(block),
    cut('/* ── the trunk line ── */', '\n/* the region page: the line'),
    'this.JV_NET=JV_NET;this.JV_TRUNK=JV_TRUNK;'].join('\n'), ctx);
  const put = (...L) => { for (const V of L) JV.docs.set(V.id, V); JV.rev++; return L; };
  const fx = () => { const all = cities(), agg = T.list.map(() => ({ add: { food: 0, timber: 0, iron: 0, oil: 0, goods: 0 } })); ctx.jvCityFx(T, all, agg, NOW); return { all, agg, at: c => all.find(x => x.c === c) }; };
  return { ctx, T, JV, city, put, fx, IDENT };
}

test('the trunk line runs from end to end on railway ventures between the nations along it; the corridor lists them in order', () => {
  const { ctx, T, city, put } = load();
  let tl = ctx.tlNow(T, NOW);
  assert.equal(tl.st, 'building'); assert.equal(tl.chain, null);
  const C = ctx.tlCorridor(T, 0, 3);
  assert.deepEqual(plain(C.seq), [0, 1, 2, 3], 'from Avel through Bel and Corr to Dun');
  assert.equal(C.path[0], city.a); assert.equal(C.path[C.path.length - 1], city.d);
  let R = ctx.tlStretches(T, NOW, tl);
  assert.deepEqual(plain(R.rows.map(r => [r.p, r.q, r.b])), [[0, 1, null], [1, 2, null], [2, 3, null]], 'three stretches, none begun');
  assert.equal(R.open, 0);
  put(pair('rail', 'a', 'b', city.a, city.b), pair('rail', 'b', 'c', city.b, city.c), pair('road', 'c', 'd', city.c, city.d));
  tl = ctx.tlNow(T, NOW);
  assert.equal(tl.st, 'building', 'a road is no railway');
  R = ctx.tlStretches(T, NOW, tl);
  assert.equal(R.open, 2); assert.equal(R.rows[2].b, null);
  const [cd] = put(pair('rail', 'c', 'd', city.c, city.d, { d: NOW + DAY }));
  R = ctx.tlStretches(T, NOW, ctx.tlNow(T, NOW));
  assert.equal(R.rows[2].b.st, 'building', 'being built until tomorrow');
  cd.d = NOW - DAY; ctx.JV.rev++;
  tl = ctx.tlNow(T, NOW);
  assert.equal(tl.st, 'open');
  assert.equal(tl.chain.length, 3);
  assert.deepEqual(plain(tl.stations), [[city.a, 0], [city.b, 1], [city.c, 2], [city.d, 3]], 'the four capitals');
  assert.deepEqual(plain(tl.builders).sort(), ['a', 'b', 'c', 'd']);
});

test('across a nation its own railways carry the line: a station in another city needs one; a computer nation’s cities count as joined', () => {
  const { ctx, T, city, put } = load();
  put(pair('rail', 'a', 'b', city.a, city.b), pair('rail', 'b', 'c', city.b2, city.c), pair('rail', 'c', 'd', city.c, city.d));
  let tl = ctx.tlNow(T, NOW);
  assert.equal(tl.st, 'building', 'Bel City and Bel Harbour are not joined');
  const R = ctx.tlStretches(T, NOW, tl);
  assert.equal(R.open, 3, 'every stretch is open');
  assert.deepEqual(plain(R.across), [{ h: 1, c1: city.b, c2: city.b2 }], 'Bel needs its own railway between the two');
  /* a road of its own does not do; a railway still being built does not either */
  T.list[1].n.infra = [{ id: 'r1', k: 'road', a: city.b, b: city.b2, path: route(city.b, city.b2), reg: 'meridian', t: NOW - 3 * DAY, d: NOW - DAY }];
  ctx.JV.rev++; assert.equal(ctx.tlNow(T, NOW + 60000).st, 'building');
  T.list[1].n.infra = [{ id: 'r2', k: 'rail', a: city.b, b: city.b2, path: route(city.b, city.b2), reg: 'meridian', t: NOW - 3 * DAY, d: NOW + DAY }];
  ctx.JV.rev++; assert.equal(ctx.tlNow(T, NOW + 120000).st, 'building');
  T.list[1].n.infra[0].d = NOW - DAY;
  ctx.JV.rev++; tl = ctx.tlNow(T, NOW + 180000);
  assert.equal(tl.st, 'open', 'its own railway joins them');
  assert.deepEqual(plain(tl.stations.map(s => s[0])), [city.a, city.b, city.b2, city.c, city.d], 'both of Bel’s cities are stations');
  assert.equal(ctx.tlHub(T, 4, city.e, NOW), ctx.tlHub(T, 4, cell(50, 6), NOW), 'a computer nation is one hub');
  assert.notEqual(ctx.tlHub(T, 0, city.a, NOW), ctx.tlHub(T, 0, cell(2, 3), NOW), 'a player nation with no railway is not');
});

test('while it runs from end to end, station cities work 5% more inside the +30% limit, and deals within the region flow 2% more; at war it pauses', () => {
  const { ctx, T, city, put, fx } = load();
  put(pair('rail', 'a', 'b', city.a, city.b, { lv: 3 }), pair('rail', 'b', 'c', city.b, city.c, { lv: 3 }), pair('rail', 'c', 'd', city.c, city.d));
  assert.equal(ctx.tlNow(T, NOW).st, 'open');
  const F = fx();
  assert.ok(Math.abs(F.at(city.a).jv - 0.21) < 1e-9, 'Avel City: its express line’s 16%, and 5% more');
  assert.equal(F.at(city.a).jvtl, 1);
  assert.equal(F.at(city.b).jv, 0.3, 'Bel City: 16% twice and 5% stop at 30%');
  assert.equal(F.at(city.b).jvcap, 1);
  assert.ok(Math.abs(F.at(city.d).jv - 0.13) < 1e-9, 'Dun City: 8% and 5%');
  assert.equal(F.at(city.b2).jv, undefined, 'Bel Harbour is no station');
  assert.equal(F.at(city.e).jv, undefined, 'the computer nation gains nothing');
  assert.equal(ctx.jvTrunkFlow('b', 'e', T, NOW), 0.02, 'any two nations of the region');
  assert.equal(ctx.jvTrunkFlow('b', 'b', T, NOW), 0);
  assert.equal(ctx.jvTrunkFlow('b', 'zz', T, NOW), 0, 'not a nation of the region');
  /* jvFlow reads the clock; its venture and network shares are the same as before the line */
  const flow = ctx.jvFlow('a', 'd', T);
  assert.ok(Math.abs(flow - 1.04) < 1e-9, `on one network 2%, and the trunk line 2% (${flow})`);
  const w = load({ wars: [['b', 'c']] });
  w.put(pair('rail', 'a', 'b', w.city.a, w.city.b), pair('rail', 'b', 'c', w.city.b, w.city.c), pair('rail', 'c', 'd', w.city.c, w.city.d));
  const tl = w.ctx.tlNow(w.T, NOW);
  assert.equal(tl.st, 'paused', 'every leg built, one closed by war');
  assert.equal(w.ctx.jvTrunkCities(w.T, NOW), null);
  assert.equal(w.ctx.jvTrunkFlow('a', 'd', w.T, NOW), 0);
  assert.equal(w.fx().at(w.city.a).jvtl, undefined);
  assert.equal(w.ctx.tlStretches(w.T, NOW, tl).rows[1].b.st, 'paused');
});

test('with no charter there is no line; the Assembly’s form checks the ends, the distance and the line still unfinished', () => {
  const { ctx, T, IDENT, put, city } = load();
  assert.equal(ctx.tlDraftWhy('', 'd', NOW), 'Choose the two nations at the trunk line’s ends.');
  assert.equal(ctx.tlDraftWhy('a', 'a', NOW), 'Choose two different nations for the trunk line’s ends.');
  assert.equal(ctx.tlDraftWhy('a', 'zz', NOW), 'That nation has no capital on the map.');
  assert.match(ctx.tlDraftWhy('a', 'b', NOW), /^Their capitals lie 1[0-9] hexes apart\. A trunk line joins two capitals at least 40 hexes apart\.$/);
  assert.match(ctx.tlDraftWhy('a', 'e', NOW), /^The Meridian Reach Trunk Line does not run from end to end yet\./, 'one at a time');
  put(pair('rail', 'a', 'b', city.a, city.b), pair('rail', 'b', 'c', city.b, city.c), pair('rail', 'c', 'd', city.c, city.d));
  assert.equal(ctx.tlDraftWhy('a', 'e', NOW + 60000), '', 'once it runs, the next may be chartered');
  delete IDENT.tl; ctx.tlForget();
  assert.equal(ctx.tlNow(T, NOW + 120000), null);
  assert.equal(ctx.jvTrunkFlow('a', 'd', T, NOW + 120000), 0);
  assert.equal(ctx.tlDraftWhy('a', 'd', NOW + 120000), '');
  assert.deepEqual(plain(ctx.tlDraftEnds({ ta: 'a', tb: 'e' })), { ta: 'a', tb: 'e', tan: 'Avel', tbn: 'Ember' });
  assert.match(ctx.tlFxText({ cat: 'regtrunk', ta: 'a', tb: 'd' }), /every station city on it works 5% more, and every deal within the region flows 2% more\..* Their capitals lie \d+ hexes apart, and its corridor runs through Bel and Corr\.$/);
  assert.doesNotMatch(ctx.tlFxText({ cat: 'regtrunk', ta: 'a', tb: 'd', c: 40 }), /hexes apart/, 'a passed one says only what it does');
  assert.equal(ctx.tlIdea({ ta: 'a' }), null);
  for (let i = 0; i < 12; i++) { const [ti, tx] = ctx.tlIdea({ ta: 'a', tb: 'd' }); assert.doesNotMatch(ti + tx, /[{}—–]/); assert.ok(ti.length <= 80); }
});

test('the Assembly charters it: a region decision of its own, voted, kept, and read back as the region’s identity', () => {
  assert.match(html, /\n  regtrunk:\{n:'A regional trunk line',m:\{\},s:\{\},rd:'tl'\}/);
  assert.match(html, /if\(C\.rd==='tl'&&\(R\.ta===x\.id\|\|R\.tb===x\.id\)\)return 9;/, 'a computer nation at an end votes for it');
  assert.match(html, /rd==='tl'&&!S\.asmEdit\?\{ends:\[d\.ta,d\.tb\]\}:\{\}/, 'the form sends its two ends');
  assert.match(html, /const why=tlDraftWhy\(d\.ta,d\.tb,Date\.now\(\)\);if\(why\)return why;/);
  assert.match(html, /else if\(rd==='tl'&&L\.ta&&L\.tb&&L\.ta!==L\.tb\)o\.tl=Object\.assign\(\{a:L\.ta,b:L\.tb,na:L\.tan\|\|'',nb:L\.tbn\|\|'',ti:L\.ti\},who\);/);
  const civic = read('functions/civic.js'), engine = read('functions/assembly-engine.js');
  assert.match(civic, /refuse\('invalid_target', 'Choose two different nations of the region for the trunk line’s ends\.'\)/);
  assert.match(civic, /decided = \{ ta, tb, tan: text\(A\.n\.name, 40\), tbn: text\(B\.n\.name, 40\) \};/);
  assert.match(civic, /\{ tl: \{ a: L\.ta, b: L\.tb, na: text\(L\.tan, 40\), nb: text\(L\.tbn, 40\), ti: text\(L\.ti, 60\), \.\.\.who \} \}/);
  assert.match(engine, /if\(C\.rd==='tl'&&\(R\.ta===x\.id\|\|R\.tb===x\.id\)\)return 9;/, 'the server’s engine is regenerated');
  assert.doesNotMatch(engine, /tlDraftWhy|tlIdea/, 'and holds none of the form');
});

test('the board: calls are read as the server writes them, a nation counts itself in only where it may, and the caller proposes from the call', () => {
  const { ctx, T, city, JV } = load();
  vm.runInContext([cut('/* ── the venture board ── */', '\n/* the region\'s calls, as the server keeps them */'), block('jvcWhyNot'), 'const JVC_WHY=new Map();', block('jvcBoardHTML'),
    block('jvcRegionHTML'), block('jvcPropose')].join('\n'), Object.assign(ctx, {
    civicRegistered: () => true, dmBlocked: id => id === 'blk', rgcMod: () => false, findNation: id => { const i = T.byId[id]; return i === undefined ? null : T.list[i]; },
    alFlag: () => '', nationLink: (id, nm) => nm, fmtDate: t => new Date(t).toISOString().slice(0, 10), OBS: false, AL: {}, render: () => {}, setTimeout: () => {}, document: { querySelector: () => null },
    jvSite: (T, k, i, j) => ({ why: k === 'bridge' ? 'No river along your border.' : '' }), jvKindFor: () => 'rail',
  }));
  const C = ctx.jvcNorm('b', { a: 'b', reg: 'meridian', nm: 'Bel', k: 'rail', c: city.b, cn: 'Bel City', to: '', tn: '', dir: '', x: 'Steel ready', t: NOW - DAY, ex: NOW + 6 * DAY, ans: [{ u: 'c', nm: 'Corr', t: NOW }], au: ['c'], st: 'open' });
  assert.deepEqual(plain(C), { id: 'b', a: 'b', reg: 'meridian', nm: 'Bel', k: 'rail', c: city.b, cn: 'Bel City', to: '', tn: '', dir: '', x: 'Steel ready', t: NOW - DAY, ex: NOW + 6 * DAY, ans: [{ u: 'c', nm: 'Corr', t: NOW }], st: 'open', bt: 0, bv: '' });
  assert.equal(ctx.jvcNorm('x', { a: 'b', reg: 'meridian', k: 'rail', c: 1 }), null, 'another nation’s');
  assert.equal(ctx.jvcNorm('b', { a: 'b', reg: 'meridian', k: 'canal', c: 1 }), null, 'no such kind');
  assert.equal(ctx.jvcOpen(C, NOW), true); assert.equal(ctx.jvcOpen(C, NOW + 7 * DAY), false);
  assert.equal(ctx.jvcShown({ ...C, st: 'built', bt: NOW - 3600e3 }, NOW), true, 'answered, for a day');
  assert.equal(ctx.jvcShown({ ...C, st: 'built', bt: NOW - 2 * DAY }, NOW), false);
  /* which way: Avel lies west of Bel City */
  assert.equal(ctx.jvcThatWay(city.b, city.a, 'w'), true); assert.equal(ctx.jvcThatWay(city.b, city.a, 'e'), false); assert.equal(ctx.jvcThatWay(city.b, city.d, 'n'), false);
  assert.equal(ctx.jvcWhyNot(C, T, NOW), '');
  assert.equal(ctx.jvcWhyNot({ ...C, id: 'b1', to: 'd', tn: 'Dun' }, T, NOW), 'A call for Dun.');
  assert.equal(ctx.jvcWhyNot({ ...C, id: 'b2', dir: 'e' }, T, NOW), 'You do not lie to the east of Bel City.');
  assert.equal(ctx.jvcWhyNot({ ...C, id: 'b3', k: 'bridge' }, T, NOW), 'No river along your border.', 'no route');
  assert.equal(ctx.jvcWhyNot({ ...C, id: 'b4', k: 'lrail', dir: 'w' }, T, NOW), '', 'a line may pass others');
  assert.equal(ctx.jvcWhyNot({ ...C, id: 'b5', ans: Array.from({ length: 40 }, (_, i) => ({ u: 'n' + i })) }, T, NOW), 'It has all the answers it can take.');
  /* the Ventures tab */
  JV.calls.set('b', C); JV.calls.set('d', { ...C, id: 'd', a: 'd', nm: 'Dun', to: 'c', tn: 'Corr' }); JV.calls.set('blk', { ...C, id: 'blk', a: 'blk', nm: 'Blocked' });
  let h = ctx.jvcBoardHTML(T, NOW, '');
  assert.match(h, /<h2 class="h2">The venture board<\/h2>/);
  assert.match(h, /data-act="jvc-yes" data-id="b">Count me in/);
  assert.match(h, /A border railway from Bel City<\/b> <span class="chip">Partners wanted<\/span><span class="hint jv-x">“Steel ready” Toward anyone\. One nation counts itself in\. Open until 2026-12-23\./);
  assert.match(h, /A call for Corr\./, 'Dun’s call names Corr');
  assert.doesNotMatch(h, /Blocked/, 'a blocked nation’s call is not shown');
  assert.match(h, /data-act="jvc-form"/, 'a call of one’s own may be posted');
  JV.calls.set('a', { ...C, id: 'a', a: 'a', nm: 'Avel', cn: 'Avel City', ans: [{ u: 'b', nm: 'Bel', t: NOW }] });
  h = ctx.jvcBoardHTML(T, NOW, '');
  assert.match(h, /Your call for partners/); assert.match(h, /data-act="jvc-propose" data-id="b">Propose to them/); assert.match(h, /data-act="jvc-close"/);
  assert.doesNotMatch(h, /data-act="jvc-form"/, 'one call at a time');
  /* jvcPropose reads the real clock, so the call must be open today, not only at NOW (it ran out on 23 December 2026) */
  JV.calls.get('a').ex = Date.now() + DAY;
  ctx.jvcPropose('b');
  assert.equal(JV.call, true); assert.equal(JV.to, 'b'); assert.equal(JV.k, 'rail'); assert.equal(ctx.AL.tab, 'ventures');
  assert.match(ctx.jvcRegionHTML(NOW), /<b>Bel<\/b>: a border railway from Bel City, toward anyone\./);
});

test('the server keeps the calls and closes one when a venture proposed from it is agreed; the game follows and announces them', () => {
  const ven = read('functions/ventures.js'), rules = read('firestore.rules');
  assert.match(ven, /const OPS = \{ airName, jvOffer, jvAnswer, jvCancel, jvEnd, jvGrant, jvUp, jvUpAnswer, jvRound, jvCall, jvCallAnswer, jvCallClose \};/);
  assert.match(ven, /refuse\('jv_call_open', 'You already have a call on the board\. Close it first\.'\)/);
  assert.match(ven, /if \(C\.to && C\.to !== who\.uid\) refuse\('jv_call_to'/);
  assert.match(ven, /action: 'jv_call_close'/, 'staff removal is audited');
  assert.match(ven, /sys: 'jvcall'/);
  assert.equal((ven.match(/^\s+callBuilt\(tx, /gm) || []).length, 3, 'closed when the venture is agreed: at once, by an answer, or by a right of way');
  assert.match(rules, /match \/jvcalls\/\{uid\} \{ allow read: if signedIn\(\); \}/, 'read by signed-in players, written only by the server');
  /* the game */
  assert.match(html, /\.as\('frontier\.calls'\)/); assert.match(read('docs/initium-maxima/listeners.md'), /\| frontier\.calls \| frontier \|/);
  assert.match(html, /cr=Object\.assign\(site\.cr&&site\.cr\.length\?\{cr:site\.cr\}:\{\},JV\.call\?\{cl:1\}:\{\}\)/, 'a proposal from the call carries cl');
  assert.match(html, /\.\.\.\(e\.cl===1\?\{cl:1\}:\{\}\)/, 'and the record keeps it');
  assert.match(html, /if\(!w&&o&&!o\.sys&&\(d\.data\(\)\|\|\{\}\)\.sys==='jvcall'\)o\.sys='jvcall';/, 'the chat reads its announcement');
  assert.match(html, /if\(m&&m\.sys==='jvcall'\)return jvcChatLine\(m,by,me,mod\);/);
  assert.match(html, /achDef\('dip','dip-jvtl','g','The Iron Road'/);
  assert.match(html, /UNLOCKS\['lm-trunk'\]=\{k:'postmark',n:'Trunk Line',src:'jvtl'\};/);
  assert.match(html, /HELP_EXT\.push\(\{k:'jv-trunk'/);
});
