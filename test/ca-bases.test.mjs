// Military bases (#797; functions/ca-bases.js, game/parts/js/2026-12-18-ca-bases.js; docs/ca-bases.md):
//   - every placement rule, one test each, on the game's own rules (between the cab-rules marks): the nation is on the
//     map; the hex is land, and its own; it is empty (no city, free city, gold town or base); it is no gold deposit,
//     river or wonder site; it is at least bases.gap hexes from every base, foreign ones too; and the nation holds fewer
//     bases than it may;
//   - the server's part of the placement (the map's bounds, the hex free of bases and the gap) answers as the game's;
//   - the server and the game have the same kinds, words and hex distance, and every name fits the public summary;
//   - the price, by the base's number, from the config's numbers (part ca1, #797), and the page pays what the server
//     answers with;
//   - the drawing is in the theme's own colours, light and dark alike;
//   - dark: in a real region the page follows no base, draws none and offers none; caBase is a ca1 op of the gate's.
// The op itself (ledger, documents, the gap in the transaction) is tried on the emulators in
// test/ca-bases-store.test.mjs, and a base founded from the map in the browser suite ca-base.   npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as B from '../functions/ca-bases.js';
import * as F from '../functions/ca-forces.js';
import { CA_OPS, caPartOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PART = read('game/parts/js/2026-12-18-ca-bases.js'), CSS = read('game/parts/css/2026-12-18-ca-bases.css');
const HELP = read('game/parts/js/0040-helpers.js'), LAYOUT = read('game/parts/css/0010-layout.css');
const plain = v => JSON.parse(JSON.stringify(v));
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
/* the game's own hex distances, as one line each in its helpers */
const fnLine = name => { const m = HELP.match(new RegExp('^function ' + name + '\\(.*$', 'm')); assert.ok(m, 'the game has ' + name); return m[0]; };
const HEX = fnLine('hexDist') + '\n' + fnLine('hexDistIn');

/* a small map: 20 × 12 hexes, all land. The nation (index 0) holds every column below 15, another nation (1) the rest */
const COLS = 20, ROWS = 12, N = COLS * ROWS, at = (r, q) => r * COLS + q, SPOT = at(5, 5);
const PRICE = { 'bases.price.timber': [225, 325, 450, 725, 1050, 1050], 'bases.price.iron': [145, 195, 285, 450, 560, 560], 'bases.price.goods': [25, 50, 80, 180, 340, 340] };
function world(o = {}) {
  const W = {
    me: 'me', here: true, reg: 'forbidden', T: new Array(N).fill(2), owner: Array.from({ length: N }, (_, c) => c % COLS < 15 ? 0 : 1),
    lakes: new Set(), cities: [], free: new Set(), towns: new Map(), gold: new Set(), rivers: new Map(), wonders: [-1, -1, -1, -1],
    cfg: { 'bases.gap': 3, ...PRICE }, settled: true, calls: [], sent: [], answer: null, stock: { food: 5000, timber: 5000, iron: 5000, oil: 0, goods: 5000 }, ...o,
  };
  return W;
}
/* the whole part, run with the game's helpers it uses stood in for by W's world */
function game(W = world()) {
  const hooks = { layers: [], legend: [], tip: [], panel: [], click: [], change: [] };
  const Tof = () => ({ byId: W.settled ? { me: 0, them: 1 } : { them: 1 }, owner: W.owner, list: [{ n: { name: 'Testland' }, col: '#a33' }, { n: { name: 'Otherland' }, col: '#33a' }] });
  const listen = [];
  const fakeDb = {
    collection: path => {
      const q = { path, w: null, name: '', where(...a) { q.w = a; return q; }, as(n) { q.name = n; return q; },
        onSnapshot(ok) { const l = { path, w: q.w, name: q.name, ok, off: false }; listen.push(l); return () => { l.off = true; }; } };
      return q;
    },
  };
  const ctx = vm.createContext({
    Object, Array, Number, String, Math, Map, Set, JSON, Date, Promise, console,
    MAP: { COLS, ROWS, N, T: W.T }, HEX_W: 24, MAP_FONT: 'serif', NEAR_Z: 4, RES: ['food', 'timber', 'iron', 'oil', 'goods'],
    REG: { get id() { return W.reg; } },
    S: { uid: 'me', db: fakeDb, nation: { name: 'Testland', loc: { c: at(5, 2) } }, view: 'cities' },
    myId: () => W.me, isLake: c => W.lakes.has(c), territory: Tof,
    cityState: () => ({ all: W.cities, byCell: new Map(W.cities.map(x => [x.c, x])) }),
    fcFreeAt: c => W.free.has(c), gtAtCell: (T, c) => W.towns.get(c) || null, gdAt: c => W.gold.has(c), riverOf: c => W.rivers.get(c) || null,
    wndCell: () => W.wonders[0], lthCell: () => W.wonders[1], damCell: () => W.wonders[2],
    halCell: () => { if (W.wonders[3] === 'throw') throw new Error('no hall here'); return W.wonders[3]; },
    caCfg: k => (k in W.cfg ? W.cfg[k] : null), caHere: p => p === 'ca1' && W.here,
    cellOf: l => (l && Number.isInteger(l.c) ? l.c : -1), hash: s => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7),
    esc, cap1: s => s.charAt(0).toUpperCase() + s.slice(1), placePhrase: c => 'at hex ' + c, fmtDate: () => '18 Dec',
    stockNow: () => ({ ...W.stock }), roundStock: s => s, clone: x => JSON.parse(JSON.stringify(x)),
    lacking: (p, st) => Object.keys(p).filter(k => (st[k] || 0) < p[k]), costText: p => Object.entries(p).map(([k, v]) => v + ' ' + k).join(', '), list: a => a.join(', '),
    commit: n => W.calls.push(['commit', n]), toast: m => W.calls.push(['toast', m]), render: () => W.calls.push(['render']),
    updateMapPanel: () => W.calls.push(['panel']), redrawMaps: () => W.calls.push(['redraw']), go: v => W.calls.push(['go', v]), centerMain: c => W.calls.push(['center', c]),
    mapTerrCol: (T, i) => T.list[i].col, clamp: (x, a, b) => Math.max(a, Math.min(b, x)), mapTW: (g, s) => s.length * 6, mfxLabel: (...a) => W.calls.push(['label', a[1]]),
    shell: () => 'shell', citiesView: () => '<p>cities</p>',
    MAP_LAYERS: hooks.layers, MAP_LEGEND: hooks.legend, MAP_TIP: hooks.tip, MAP_PANEL: hooks.panel,
    document: { addEventListener: (t, f) => (t === 'click' ? hooks.click : hooks.change).push(f) },
    window: { claude: { use: async n => ({ request: async d => { W.sent.push([n, d]); if (W.answer instanceof Error) throw W.answer; return W.answer; } }) } },
  });
  vm.runInContext(HEX + '\n' + PART + '\n;this.X={CAB,CAB_WORDS,CAB_KINDS,CAB_LAND,CAB_RES,CAB_MAX,cabName,cabAll,cabAt,cabMine,cabSpotWhy,cabProblem,cabLimitWhy,cabPrice,cabIdea,cabPick,cabSelect,cabSites,cabSVG,cabFollow,cabStop,cabFound,cabCitiesHTML,hexDist,hexDistIn};', ctx);
  return { X: ctx.X, ctx, hooks, listen, T: Tof, W };
}
const why = (W, c = SPOT) => { const G = game(W); return G.X.cabSpotWhy(c, G.T(), 0); };
/* a base of this nation (mine) or another's (pub), as the page holds them */
const mine = (G, ...cs) => { G.X.CAB.mine = cs.map((c, i) => ({ id: 'm' + i, c, k: 'camp', w: B.BASE_WORDS[i], nm: 'Camp ' + B.BASE_WORDS[i], lv: 1, at: i })); };
const theirs = (G, ...cs) => { G.X.CAB.pub = new Map([['them', cs.map((c, i) => ({ id: 't' + i, hex: c, lv: 1, nm: 'Fort ' + B.BASE_WORDS[40 + i] }))]]); };

test('the rules: a hex the rest allow may take a base', () => {
  assert.equal(why(world()), '');
  const G = game(); mine(G); theirs(G);
  assert.equal(G.X.cabProblem(SPOT, G.T(), 0), '');
});

test('rule: the nation is on the map first', () => {
  assert.equal(why(world({ settled: false })), 'Settle your nation on the map first.');
});

test('rule: a base stands on land, never at sea, on a lake or off the map', () => {
  const sea = world(); sea.T[SPOT] = 1;
  assert.equal(why(sea), 'A base must stand on land.');
  const deep = world(); deep.T[SPOT] = 0;
  assert.equal(why(deep), 'A base must stand on land.');
  assert.equal(why(world({ lakes: new Set([SPOT]) })), 'A base must stand on land.');
  for (const c of [-1, N, N + 7, 1.5, NaN, '105']) assert.equal(why(world(), c), 'A base must stand on land.', String(c));
  const hill = world(); hill.T[SPOT] = 3;
  assert.equal(why(hill), '', 'hills and mountains are land');
});

test('rule: a base stands on the nation’s own land', () => {
  assert.equal(why(world(), at(5, 16)), 'A base can only be founded on your own land.', 'another nation’s');
  const wild = world(); wild.owner[SPOT] = -1;
  assert.equal(why(wild), 'A base can only be founded on your own land.', 'no one’s');
});

test('rule: the hex is empty: no city', () => {
  assert.equal(why(world({ cities: [{ c: SPOT, nm: 'Lowmoor' }] })), 'Lowmoor stands on this hex. A base needs an empty one.');
  assert.equal(why(world({ cities: [{ c: SPOT + 1, nm: 'Lowmoor' }] })), '', 'a city beside it is no matter');
});

test('rule: the hex is empty: no free city', () => {
  assert.equal(why(world({ free: new Set([SPOT]) })), 'A free city stands on this hex. A base needs an empty one.');
});

test('rule: the hex is empty: no gold town', () => {
  assert.equal(why(world({ towns: new Map([[SPOT, { t: { nm: 'Aurum' } }]]) })), 'The gold town Aurum stands on this hex. A base needs an empty one.');
});

test('rule: the hex is empty: no base, this nation’s or another’s', () => {
  const G = game(); mine(G, SPOT);
  assert.equal(G.X.cabSpotWhy(SPOT, G.T(), 0), `Camp ${B.BASE_WORDS[0]} already stands on this hex.`);
  const H = game(); theirs(H, SPOT);
  assert.equal(H.X.cabSpotWhy(SPOT, H.T(), 0), `Fort ${B.BASE_WORDS[40]} already stands on this hex.`, 'a foreign base on the nation’s land (a border moved)');
});

test('rule: never on a gold deposit', () => {
  assert.equal(why(world({ gold: new Set([SPOT]) })), 'A base may not stand on a gold deposit.');
});

test('rule: never on a river', () => {
  assert.equal(why(world({ rivers: new Map([[SPOT, { name: 'Sable' }]]) })), 'A base may not stand on a river, and the Sable runs through this hex.');
  assert.equal(why(world({ rivers: new Map([[SPOT, {}]]) })), 'A base may not stand on a river.');
});

test('rule: never on a wonder’s site: the Great Statue, the Lighthouse, the Dam and the Hall of Edicts', () => {
  for (let i = 0; i < 4; i++) {
    const w = [-1, -1, -1, -1]; w[i] = SPOT;
    assert.equal(why(world({ wonders: w })), 'This hex is kept for a wonder. A base may not stand on it.', 'wonder ' + i);
  }
  assert.equal(why(world({ wonders: [-1, -1, -1, 'throw'] })), '', 'a region without one of them');
});

test('rule: at least bases.gap hexes from every base, foreign ones too, across the map’s east–west seam', () => {
  const near = at(5, 7), G = game(); mine(G, near);
  assert.equal(G.X.hexDist(SPOT, near), 2);
  assert.equal(G.X.cabSpotWhy(SPOT, G.T(), 0), `That is too close to Camp ${B.BASE_WORDS[0]}. Bases stand at least 3 hexes apart, foreign ones too.`);
  const H = game(); theirs(H, near);
  assert.match(H.X.cabSpotWhy(SPOT, H.T(), 0), /^That is too close to Fort /, 'a foreign base');
  const I = game(); mine(I, at(5, 8));
  assert.equal(I.X.hexDist(SPOT, at(5, 8)), 3);
  assert.equal(I.X.cabSpotWhy(SPOT, I.T(), 0), '', 'exactly bases.gap away');
  const J = game(world({ cfg: { 'bases.gap': 5, ...PRICE } })); mine(J, at(5, 8));
  assert.match(J.X.cabSpotWhy(SPOT, J.T(), 0), /at least 5 hexes apart/, 'the config’s gap');
  const K = game(); theirs(K, at(4, 19));
  assert.equal(K.X.hexDist(at(4, 0), at(4, 19)), 1, 'the map wraps');
  assert.match(K.X.cabSpotWhy(at(4, 0), K.T(), 0), /too close/);
});

test('rule: no gap configured, no base', () => {
  for (const g of [null, 0, -1]) assert.equal(why(world({ cfg: { 'bases.gap': g, ...PRICE } })), 'Military bases are not ready yet.', String(g));
});

test('rule: a nation holds fewer bases than it may (12 until #798)', () => {
  const G = game(), far = [];
  for (let r = 0; r < 12 && far.length < 12; r += 3) for (let q = 0; q < 15 && far.length < 12; q += 4) far.push(at(r, q));
  mine(G, ...far.slice(0, 11));
  const free = at(11, 13);
  assert.equal(G.X.cabProblem(free, G.T(), 0), '');
  mine(G, ...far);
  assert.equal(G.X.CAB_MAX, F.MAX_BASES);
  assert.equal(G.X.cabProblem(free, G.T(), 0), 'Testland holds as many bases as it may.');
});

test('the rules come in their order: what stands on the hex before what the hex is', () => {
  assert.match(why(world({ cities: [{ c: SPOT, nm: 'Lowmoor' }], gold: new Set([SPOT]), rivers: new Map([[SPOT, {}]]) })), /^Lowmoor/);
  assert.match(why(world({ gold: new Set([SPOT]), rivers: new Map([[SPOT, {}]]) })), /gold deposit/);
  assert.match(why(world({ settled: false, lakes: new Set([SPOT]) })), /^Settle/);
});

test('the server’s part of the placement: the map’s bounds, a base on the hex, and the gap', () => {
  const P = (c, bases = [], gap = 3) => B.baseSpotProblem({ c, cols: COLS, rows: ROWS, bases, gap });
  for (const c of [-1, N, 1.5, NaN, '105', null]) assert.equal(P(c), 'ca_base_map', String(c));
  assert.equal(P(SPOT), '');
  assert.equal(P(SPOT, [{ hex: SPOT }]), 'ca_base_taken');
  assert.equal(P(SPOT, [{ hex: at(5, 7) }]), 'ca_base_near');
  assert.equal(P(SPOT, [{ hex: at(5, 8) }]), '');
  assert.equal(P(SPOT, [{ hex: at(5, 8) }], 4), 'ca_base_near');
  assert.equal(P(at(4, 0), [{ hex: at(4, 19) }]), 'ca_base_near', 'the seam');
  assert.equal(P(SPOT, [null, { hex: 'x' }, {}]), '', 'nothing that is not a base');
});

test('the game and the server keep bases apart alike, and measure hexes alike', () => {
  const G = game();
  let seed = 797; const rnd = n => (seed = (seed * 1103515245 + 12345) >>> 0) % n;
  for (let i = 0; i < 400; i++) {
    const a = rnd(N), b = rnd(N), C = 5 + rnd(400);
    assert.equal(B.hexDistIn(a, b, C), G.X.hexDistIn(a, b, C), `${a} ${b} ${C}`);
  }
  for (let i = 0; i < 300; i++) {
    const c = at(rnd(ROWS), rnd(15)), others = [at(rnd(ROWS), rnd(COLS)), at(rnd(ROWS), rnd(COLS))];
    const H = game(); theirs(H, ...others);
    const g = H.X.cabSpotWhy(c, H.T(), 0), s = B.baseSpotProblem({ c, cols: COLS, rows: ROWS, bases: others.map(hex => ({ hex })), gap: 3 });
    assert.equal(g === '' ? '' : /already stands/.test(g) ? 'ca_base_taken' : /too close/.test(g) ? 'ca_base_near' : g, s, `${c} ${others}`);
  }
});

test('the server and the game have the same kinds and words; every name is two or three words the public summary keeps', () => {
  const G = game();
  assert.deepEqual({ ...G.X.CAB_KINDS }, { ...B.BASE_KINDS });
  assert.deepEqual([...G.X.CAB_LAND], [...B.BASE_LAND]);
  assert.deepEqual([...G.X.CAB_WORDS], [...B.BASE_WORDS]);
  assert.deepEqual([...G.X.CAB_RES], [...B.BASE_PRICE_RES]);
  assert.equal(new Set(B.BASE_WORDS).size, B.BASE_WORDS.length, 'no word twice');
  assert.ok(B.BASE_WORDS.length >= 64);
  assert.deepEqual(Object.keys(B.BASE_KINDS), ['fort', 'camp', 'air', 'sea']);
  for (const k of Object.keys(B.BASE_KINDS)) for (const w of B.BASE_WORDS) {
    const nm = B.baseName(k, w);
    assert.equal(G.X.cabName(k, w), nm);
    assert.equal(F.viewOf('public', { bases: [{ id: 'b', hex: 1, lv: 1, nm }] }).bases[0].nm, nm, nm + ' is kept in the summary');
  }
  assert.equal(B.baseName('fort', 'Ardent'), 'Fort Ardent');
  assert.equal(B.baseName('camp', 'Marrow'), 'Camp Marrow');
  for (const [k, w] of [['keep', 'Ardent'], ['fort', 'ardent'], ['fort', ''], ['__proto__', 'Ardent'], ['fort', 'toString']]) {
    assert.equal(B.baseName(k, w), '', k + ' ' + w);
    assert.equal(G.X.cabName(k, w), '', k + ' ' + w);
  }
  assert.equal(F.viewOf('public', { bases: [{ id: 'b', hex: 1, lv: 1, nm: '<b>Fort</b>' }] }).bases[0].nm, undefined, 'no other name');
});

test('a name for a hex: a Fort on hills, a Camp below, a word for the hex, never one the nation has; Another name moves on', () => {
  const W = world(); W.T[SPOT] = 3; const G = game(W);
  const a = G.X.cabPick(SPOT), b = G.X.cabPick(SPOT + 1);
  assert.equal(a.k, 'fort'); assert.equal(b.k, 'camp');
  assert.equal(a.nm, B.baseName(a.k, a.w));
  assert.deepEqual({ ...G.X.cabPick(SPOT) }, { ...a }, 'the same each time it is drawn');
  G.X.CAB.mine = [{ id: 'x', c: 0, w: a.w, nm: 'Fort ' + a.w, lv: 1 }];
  assert.notEqual(G.X.cabPick(SPOT).w, a.w, 'not a word the nation has');
  G.X.CAB.mine = [];
  G.X.cabSelect(SPOT).t++;
  assert.notEqual(G.X.cabPick(SPOT).w, a.w, 'Another name');
  G.X.cabSelect(SPOT).k = 'camp';
  assert.equal(G.X.cabPick(SPOT).k, 'camp', 'the kind chosen');
  assert.equal(G.X.cabPick(SPOT + 1).w, b.w, 'another hex keeps its own');
});

test('the input the server takes: a hex, a land kind and a word', () => {
  assert.deepEqual(B.baseInput({ c: 105, k: 'fort', w: 'Ardent', x: 1 }), { c: 105, k: 'fort', w: 'Ardent' });
  for (const d of [null, {}, { c: -1, k: 'fort', w: 'Ardent' }, { c: 1.5, k: 'fort', w: 'Ardent' }, { c: '105', k: 'fort', w: 'Ardent' },
    { c: 105, k: 'air', w: 'Ardent' }, { c: 105, k: 'sea', w: 'Ardent' }, { c: 105, k: 'fort', w: 'Nowhere' }, { c: 105, k: 'fort', w: 'ardent' }, { c: 2e7, k: 'fort', w: 'Ardent' }])
    assert.throws(() => B.baseInput(d), e => e.details && e.details.code === 'ca_base_bad', JSON.stringify(d));
});

test('the price: the config’s numbers by the base’s number, the last for any after it', () => {
  assert.deepEqual(B.basePrice(PRICE, 1), { timber: 225, iron: 145, goods: 25 });
  assert.deepEqual(B.basePrice(PRICE, 4), { timber: 725, iron: 450, goods: 180 });
  assert.deepEqual(B.basePrice(PRICE, 12), { timber: 1050, iron: 560, goods: 340 });
  assert.deepEqual(B.basePrice(PRICE, 0), B.basePrice(PRICE, 1));
  assert.deepEqual(B.basePrice({ ...PRICE, 'bases.price.goods': [0] }, 3), { timber: 450, iron: 285 }, 'a material at 0 is no part of it');
  assert.deepEqual(B.basePrice({}, 1), {});
  const G = game();
  for (let n = 1; n <= 8; n++) assert.deepEqual({ ...G.X.cabPrice(n) }, B.basePrice(PRICE, n), 'the game: base ' + n);
  const H = game(world({ cfg: { 'bases.gap': 3, 'bases.price.timber': [5] } }));
  assert.equal(H.X.cabPrice(1), null, 'not offered while a material has no number');
});

test('the config: the gap and the prices are ca1’s, #797’s, public, with their values', () => {
  const E = SCHEMA.entries;
  assert.equal(E[B.BASE_CFG.gap].def, 3);
  assert.equal(E[B.BASE_CFG.gap].type, 'int');
  for (const k of [B.BASE_CFG.gap, ...Object.values(B.BASE_CFG.price)]) {
    assert.ok(E[k], k);
    assert.equal(E[k].part, 'ca1', k); assert.equal(E[k].issue, 797, k);
    assert.ok(!E[k].secret, k + ' is a number players see');
  }
  for (const r of B.BASE_PRICE_RES) {
    const e = E['bases.price.' + r];
    assert.equal(e.type, 'ints'); assert.equal(e.rising, true);
    assert.deepEqual(e.def, PRICE['bases.price.' + r], 'the values the economy sheet holds to (docs/ca-economy.md section 7)');
  }
  for (const k of Object.keys(E)) assert.ok(!/^price\.base\./.test(k), 'no weapon branch named base');
});

test('every region’s grid is known to the server, the Forbidden Reach’s too', () => {
  for (const R of DATA.regions) {
    const g = B.regionGrid(R.id);
    assert.ok(g && g.cols > 50 && g.rows > 50, R.id);
  }
  assert.ok(B.regionGrid('forbidden'), 'the Forbidden Reach');
  assert.equal(B.regionGrid('nowhere'), null);
});

test('the page pays the price the server answers with, and holds the new base', async () => {
  const W = world(), G = game(W); mine(G);
  W.answer = { ok: true, base: { id: 'b1', c: SPOT, k: 'camp', w: 'Ardent', nm: 'Camp Ardent', lv: 1, at: 5, p: { timber: 300, iron: 100, goods: 20 }, n: 1 } };
  const P = G.X.cabPick(SPOT);
  await G.X.cabFound(SPOT);
  assert.deepEqual(plain(W.sent), [['civic', { op: 'caBase', c: SPOT, k: P.k, w: P.w }]]);
  const n = W.calls.find(x => x[0] === 'commit')[1];
  assert.deepEqual({ timber: n.stock.timber, iron: n.stock.iron, goods: n.stock.goods, food: n.stock.food }, { timber: 4700, iron: 4900, goods: 4980, food: 5000 });
  assert.equal(n._stockSet, true);
  assert.deepEqual(G.X.cabMine().map(b => b.id), ['b1']);
  assert.ok(W.calls.some(x => x[0] === 'toast' && /Camp Ardent has been founded/.test(x[1])));
  /* refused: nothing paid, the reason said */
  const V = world(), H = game(V); mine(H);
  V.answer = Object.assign(new Error('That is too close to another base.'), { code: 'ca_base_near' });
  await H.X.cabFound(SPOT);
  assert.equal(V.calls.some(x => x[0] === 'commit'), false);
  assert.equal(H.X.CAB.msg, 'That is too close to another base.');
  /* a hex the rules refuse, or a price the nation cannot pay: nothing is sent */
  const U = world({ gold: new Set([SPOT]) }), I = game(U); mine(I);
  await I.X.cabFound(SPOT);
  assert.deepEqual(U.sent, []); assert.match(I.X.CAB.msg, /gold deposit/);
  const Q = world({ stock: { food: 0, timber: 10, iron: 0, oil: 0, goods: 0 } }), J = game(Q); mine(J);
  await J.X.cabFound(SPOT);
  assert.deepEqual(Q.sent, []); assert.match(J.X.CAB.msg, /^You need timber, iron, goods more\.$/);
});

test('the Cities page and the map offer a base only on the nation’s own empty land, each in a data-ca="ca1" section', () => {
  const G = game(); mine(G); theirs(G, at(9, 17));
  const cities = G.ctx.citiesView();
  assert.ok(cities.startsWith('<p>cities</p><section class="section cab-sec" id="cab-sec" data-ca="ca1"'), cities.slice(0, 120));
  assert.match(cities, /data-act="cab-found" data-c="\d+"/);
  assert.match(cities, /costs 225 timber, 145 iron, 25 goods/);
  const sites = G.X.cabSites(G.T(), 0);
  assert.ok(sites.length === 3 && sites.every(c => G.X.cabSpotWhy(c, G.T(), 0) === ''), 'three places the rules allow');
  for (const a of sites) for (const b of sites) if (a !== b) assert.ok(G.X.hexDist(a, b) >= 3, 'each apart');
  const panel = c => G.hooks.panel.map(f => f({ cell: c })).join('');
  assert.match(panel(SPOT), /^<section class="cab-panel" data-ca="ca1" aria-label="Found a military base">/);
  assert.match(panel(SPOT), /data-act="cab-found" data-c="105"/);
  assert.equal(panel(at(5, 16)), '', 'another nation’s land offers nothing');
  assert.match(panel(at(9, 17)), /^<section class="cab-panel" data-ca="ca1" aria-label="Military base">.*Military base of Otherland/, 'a foreign base');
  const W2 = world({ cities: [{ c: SPOT, nm: 'Lowmoor' }] }), H = game(W2); mine(H);
  assert.equal(H.hooks.panel.map(f => f({ cell: SPOT })).join(''), '', 'a city’s hex is the city’s panel');
  const legend = G.hooks.legend.map(f => f()).join('');
  assert.match(legend, /^<span class="lg" data-ca="ca1">/);
  assert.equal(G.hooks.tip.map(f => f({ kind: 'main', cell: at(9, 17) })).join(''), `Fort ${B.BASE_WORDS[40]} (military base of Otherland)`);
});

test('dark: in a real region the page follows no base, draws none and offers none', async () => {
  const W = world({ here: false, reg: 'meridian' }), G = game(W);
  G.X.cabFollow();
  assert.deepEqual(G.listen, [], 'no listener');
  assert.equal(G.X.CAB.reads, 0);
  assert.equal(G.ctx.citiesView(), '<p>cities</p>', 'the Cities page as it was');
  assert.equal(G.hooks.panel.map(f => f({ cell: SPOT })).join(''), '');
  assert.equal(G.hooks.legend.map(f => f()).join(''), '');
  assert.equal(G.hooks.tip.map(f => f({ kind: 'main', cell: SPOT })).join(''), '');
  const drawn = [], g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => drawn.push(k)), set: (o, k, v) => { o[k] = v; return true; } });
  for (const L of G.hooks.layers) L.draw({ g, s: 1, col: {}, T: G.T(), scr: () => [0, 0], off: () => false, boxes: [] });
  assert.deepEqual(drawn, [], 'nothing drawn on the map');
  const el = { dataset: { act: 'cab-found', c: String(SPOT) } };
  for (const f of G.hooks.click) f({ target: { closest: () => el }, preventDefault() {} });
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(W.sent, [], 'nothing sent');
  /* the Reach: both followed, by name; and stopped again when ca1 is off here */
  W.here = true; W.reg = 'forbidden';
  G.X.cabFollow();
  assert.deepEqual(G.listen.map(l => [l.path, l.w && l.w.join(' '), l.name]), [['caForces/me/bas', null, 'ca.bases'], ['caPublic', 'reg == forbidden', 'ca.base-map']]);
  G.X.cabFollow();
  assert.equal(G.listen.length, 2, 'followed once');
  W.here = false; W.reg = 'meridian';
  G.X.cabFollow();
  assert.ok(G.listen.every(l => l.off), 'both stopped');
  assert.equal(G.X.CAB.mine, null);
});

test('caBase is an op of ca1’s: the gate refuses it before the civic callable dispatches it', () => {
  assert.ok(CA_OPS.ca1.includes('caBase'));
  assert.equal(caPartOf('caBase'), 'ca1');
  assert.deepEqual([...B.BASE_OPS], ['caBase']);
  const civic = read('functions/civic.js'), gate = civic.indexOf('await caGateOp(getFirestore(), req.auth, op);'), op = civic.indexOf('if (isBaseOp(d.op)) return caBaseOp(db, req.auth, d);');
  assert.ok(gate > 0 && op > gate, 'the gate comes first');
  assert.match(civic, /^  if \(!CIVIC_OPS\.has\(op\).* && !isBaseOp\(op\) .*\) throw new HttpsError\('invalid-argument', 'Unknown request\.'\);$/m, 'an op the callable takes');
  assert.match(civic, /\[\['cab:' \+ uid, 10, 1 \/ 5\]\]/, 'paced');
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\['caResolve','caBase'\]:\[\]\)/);
  assert.equal(F.FORCE_KINDS[B.BASE_KIND_COL], 'bases', 'a kind of the nation’s private forces');
  const rules = read('firestore.rules');
  assert.ok(!rules.includes(B.BASE_REG), 'the region’s founding count has no rule: no client reads or writes it');
  assert.match(rules, /match \/caForces\/\{uid\} \{[\s\S]*?match \/\{kind\}\/\{id\} \{\s*allow read: if isSelf\(uid\);\s*allow write: if false;/, 'the nation reads its bases, no client writes them');
});

test('the public summary keeps the title it had when a base is founded, and copies nothing else', () => {
  assert.equal(F.viewOf('public', { bases: [], title: 'regional' }).title, 'regional');
  assert.equal(F.viewOf('public', { bases: [], title: 'emperor' }).title, undefined, 'only a title there is');
  assert.equal(F.viewOf('public', { bases: [], title: 'regional', power: 5 }, { titles: [100, 1000, 10000, 100000, 1000000] }).title, 'militia', 'the index decides when there is one');
  assert.deepEqual(Object.keys(F.viewOf('public', { bases: [], title: 'regional', divisions: [1], strength: 3 })).sort(), ['bases', 'title']);
});

test('the drawing: walls, barracks and a flag mast, in the theme’s own colours, light and dark alike', () => {
  const G = game(), svg = G.X.cabSVG(1, '#a33', 'Fort <Ardent>');
  assert.match(svg, /^<svg class="cab-svg" viewBox="0 0 64 64" role="img" aria-label="Fort &lt;Ardent&gt;"/);
  assert.match(svg, /class="cab-w"/); assert.match(svg, /class="cab-b"/); assert.match(svg, /class="cab-m"/); assert.match(svg, /class="cab-f"[^>]*style="fill:#a33"/);
  assert.ok(!/\s(fill|stroke)="/.test(svg), 'no colour of its own: the stylesheet’s');
  assert.equal((svg.match(/style="/g) || []).length, 1, 'only the flag is coloured in place, the nation’s colour');
  assert.match(G.X.cabSVG(1, '', 'x'), /style="fill:var\(--stamp\)"/, 'no colour: the stamp’s');
  assert.ok(G.X.cabSVG(2, '', 'x').split('cab-w').length > svg.split('cab-w').length, 'a Camp has towers');
  assert.ok(G.X.cabSVG(4, '', 'x').split('cab-b').length > svg.split('cab-b').length, 'a Garrison a third row of barracks');
  /* the stylesheet: every colour a variable the theme sets for light and for dark */
  const rules = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /\.cab-[wbgmf]\b/.test(m[1]));
  assert.ok(rules.length >= 4, 'the drawing’s parts are styled');
  const vars = new Set();
  for (const [, , body] of rules) {
    for (const [, prop, val] of body.matchAll(/(fill|stroke|color)\s*:\s*([^;]+)/g)) {
      assert.ok(!/#[0-9a-f]{3,8}\b|rgb|hsl/i.test(val), `${prop}: ${val} is a theme variable`);
      for (const [, v] of val.matchAll(/var\((--[a-z0-9-]+)/g)) vars.add(v);
    }
  }
  const light = LAYOUT.slice(LAYOUT.indexOf(':root{'), LAYOUT.indexOf('}', LAYOUT.indexOf(':root{')));
  const darkAt = LAYOUT.indexOf(':root[data-theme="dark"]{'), dark = LAYOUT.slice(darkAt, LAYOUT.indexOf('}', darkAt));
  const media = LAYOUT.slice(LAYOUT.indexOf('@media (prefers-color-scheme: dark){ :root'), darkAt);
  assert.ok(vars.size >= 3);
  for (const v of vars) for (const [n, block] of [['light', light], ['dark', dark], ['the system’s dark', media]]) assert.ok(block.includes(v + ':'), `${v} is set for ${n}`);
});
