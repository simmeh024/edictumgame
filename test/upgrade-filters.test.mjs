// The filters of the Upgrades page (Cities, key U; 30 December 2026, a player's question: can it show only the upgrades I
// can order, without the grey ones?): cxUpShown in game/parts/js/1120-party-names.js, on made-up rows. The page itself is
// driven in test/cities-redesign-page.mjs.
import { gameSource } from '../game/source.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';

const src = gameSource(), a = src.indexOf('const CXU_ST='), b = src.indexOf('function cxUpBar(');
assert.ok(a > 0 && b > a, 'the filters are in the source');
const BUILDINGS = { farm: { n: 'Farm', c: 'prod' }, sawmill: { n: 'Sawmill', c: 'prod' }, hall: { n: 'Hall', c: 'soc' } };
const CX_UG = ['grey', 'green', 'blue', 'purple', 'gold'].map(c => ({ c }));
const row = (id, o) => { const [c, k] = id.split(':'); return { id, kind: 'up', ct: { id: c }, ci: +c.slice(1), k, tq: { t: 1 }, u: 1, h: 2, tot: 10, why: '', short: false, wait: false, ...o }; };
const ROWS = [
  row('c0:farm', { u: 1, tot: 40, h: 2 }),
  row('c0:sawmill', { u: 3, tot: 90, h: 10, wait: true }),
  row('c1:farm', { u: 5, tot: 200, h: 30, why: 'You need 20 iron more.', short: true, tq: { t: 2 } }),
  row('c1:sawmill', { u: 2, tot: 60, h: 6, wait: true, why: 'The ledger is full.' }),
  row('c2:hall:t', { kind: 'tier', u: undefined, tot: 300, h: 20 }),
  row('c2:farm', { kind: 'tier', u: undefined, tot: 310, h: 20, why: 'The builders are upgrading the Hall first.' }),
];
/* the block as the page runs it, over a browser that remembers uf */
const load = (F, uf) => {
  const S = { cxUpF: F ? { st: 'all', c: 'all', b: 'all', k: 'all', col: [], t: 0, h: 0, a: false, s: 'cheap', ...F } : null }, calls = [];
  const G = new Function('S', 'BUILDINGS', 'CX_UG', 'CX_UG_MAX', 'cxUpRows', 'cxvPrefs', 'cxvSave', 'render', src.slice(a, b) + ';return {cxUpFilt,cxUpSet,cxUpState,cxUpShown};')(
    S, BUILDINGS, CX_UG, 5, () => ROWS, () => ({ uf }), () => calls.push('save'), () => calls.push('render'));
  return { ...G, S, calls };
};
const ids = F => load(F).cxUpShown({}, 0).R.map(r => r.id);

test('without a filter every row shows, the cheapest first, and the page’s own list keeps its order', () => {
  assert.deepEqual(ids({}), ['c0:farm', 'c1:sawmill', 'c0:sawmill', 'c1:farm', 'c2:hall:t', 'c2:farm']);
  assert.equal(ROWS[1].id, 'c0:sawmill', 'the rows are kept for thirty seconds: sorting them in place would reorder them for others');
});

test('Available now leaves out everything whose button is grey: too dear, a full queue, a busy crew', () => {
  assert.deepEqual(ids({ st: 'ok' }), ['c0:farm', 'c0:sawmill', 'c2:hall:t']);
  assert.deepEqual(ids({ st: 'now' }), ['c0:farm', 'c2:hall:t'], 'what can start at once');
  assert.deepEqual(ids({ st: 'q' }), ['c0:sawmill'], 'what can join the queue');
  assert.deepEqual(ids({ st: 'no' }), ['c1:sawmill', 'c1:farm', 'c2:farm'], 'the rest');
});

test('the counts on the chips are what each would show with the other filters as they are', () => {
  for (const F of [{}, { b: 'farm' }, { k: 'tier' }, { h: 12 }, { a: true, col: [1, 3] }]) {
    const { N } = load(F).cxUpShown({}, 0);
    for (const st of ['all', 'ok', 'now', 'q', 'no']) assert.equal(N[st], ids({ ...F, st }).length, JSON.stringify(F) + ' ' + st);
  }
});

test('a city, a building or a group, the kind, the colours, the tier, the hours and the price, alone and together', () => {
  assert.deepEqual(ids({ c: 'c1' }), ['c1:sawmill', 'c1:farm']);
  assert.deepEqual(ids({ b: 'farm' }), ['c0:farm', 'c1:farm', 'c2:farm']);
  assert.deepEqual(ids({ b: 'g:soc' }), ['c2:hall:t']);
  assert.deepEqual(ids({ k: 'tier' }), ['c2:hall:t', 'c2:farm']);
  assert.deepEqual(ids({ col: [1, 2] }), ['c0:farm', 'c1:sawmill']);
  assert.deepEqual(ids({ col: [5] }), ['c1:farm', 'c2:hall:t', 'c2:farm'], 'gold keeps the retools, the step after it');
  assert.deepEqual(ids({ col: [5], k: 'up' }), ['c1:farm'], 'unless only upgrades are asked');
  assert.deepEqual(ids({ col: [1], k: 'tier' }), ['c2:hall:t', 'c2:farm'], 'the colours are not on the page with the retools, so they do nothing there');
  assert.deepEqual(ids({ t: 2 }), ['c1:farm']);
  assert.deepEqual(ids({ h: 8 }), ['c0:farm', 'c1:sawmill']);
  assert.deepEqual(ids({ a: true, b: 'farm' }), ['c0:farm', 'c2:farm']);
  assert.deepEqual(ids({ st: 'ok', b: 'g:prod', h: 12, s: 'dear' }), ['c0:sawmill', 'c0:farm']);
});

test('the filters are read back from this browser, and anything unsound in it is left out', () => {
  const f = load(null, { st: 'ok', col: [3, 1, 9, 'x'], t: 2, h: 8, a: true, s: 'dear', k: 'up', c: 'c1', b: 'farm' }).cxUpFilt();
  assert.deepEqual(f, { st: 'ok', c: 'all', b: 'all', k: 'up', col: [1, 3], t: 2, h: 8, a: true, s: 'dear' }, 'all but the city and the building');
  assert.equal(load(null, { t: 4 }).cxUpFilt().t, 4, 'tier IV, the World Gateway');
  for (const bad of [undefined, null, 'x', 7, [], { st: 'zz', col: 'red', t: 9, h: 5, a: 'yes', s: 'c1', k: 4 }])
    assert.deepEqual(load(null, bad).cxUpFilt(), { st: 'all', c: 'all', b: 'all', k: 'all', col: [], t: 0, h: 0, a: false, s: 'cheap' }, JSON.stringify(bad));
  const g = load({}); g.cxUpSet({ st: 'q' }); assert.equal(g.S.cxUpF.st, 'q'); assert.deepEqual(g.calls, ['save', 'render']);
});

/* ── several at once: cxUpTry, with the queue's own plan (bqUpPlan) under it ── */
const fn = name => { const i = src.indexOf('\nfunction ' + name + '(') + 1; assert.ok(i > 0, name); const j = src.slice(i).search(/\n(?:function |\/\*|const |let |var )/); return src.slice(i, i + j); };
const NOW = 1e12, H = 3600e3;
/* cities: {c0: {farm: {ug, uu, uq}}}; every upgrade costs its building's price in food and takes an hour */
const many = ({ cities, food = 1000, gold = 0, cap = 5, price = {}, bars = {}, held = {} }) => {
  const recs = Object.entries(cities).map(([id, b]) => ({ id, b: Object.entries(b).map(([k, e]) => ({ k, d: 0, ...e })) }));
  const S = { nation: { cities: recs } }, asked = { stock: 0 };
  const env = {
    S, RES: ['food'], BUILDINGS: { farm: { n: 'Farm' }, sawmill: { n: 'Sawmill' }, mine: { n: 'Mine' } }, CX_UG, CX_UG_MAX: 5, TIER_ROMAN: ['', 'I', 'II', 'III'],
    myCityStates: () => ({ T: {}, mine: recs.map(rec => ({ id: rec.id, rec })) }), cxOk: ct => !held[ct.id], tierSettle: () => {}, stockNow: () => { asked.stock++; return { food }; },
    bqWaiting: n => n.cities.flatMap(c => c.b.flatMap(b => (b.uq || []).filter(q => q.s > NOW))), bqCap: () => cap, cxUpgradable: () => true,
    cxBldExtras: b => ({ ug: b.ug || 0, uu: b.uu, uq: b.uq, tu: b.tu }), cxTier: () => ({ t: 1 }), cxUpGoldList: k => bars[k] || 0, regMs: x => x, clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    cxUpQuote: (n, ct, k) => ({ cost: { food: price[ct.id + ':' + k] || price[k] || 10 }, hours: 1, gold: bars[k] || 0 }), lacking: (c, st) => st.food < c.food ? [c.food - st.food + ' food'] : [],
    tierGoldShort: (n, g) => Math.max(0, g - gold), list: L => L.join(', '), fmtDur: String, cxUgPut: (b, e) => { b.ug = e.ug; b.uu = e.uu; b.uq = e.uq; },
  };
  const G = new Function(...Object.keys(env), ['bqCostAdd', 'bqRoomWhy', 'bqUpEnd', 'bqUpPlan', 'bqUpPut', 'cxUpTry'].map(fn).join('\n') + ';return cxUpTry;')(...Object.values(env));
  return L => { const n = structuredClone(S.nation), was = JSON.stringify(S.nation), O = G(n, L.map(x => { const [id, k] = x.split(':'); return { id, k }; }), NOW);
    assert.equal(JSON.stringify(S.nation), was, 'the nation itself is left alone'); assert.equal(asked.stock, 1, 'the stockpile is worked out once');
    const on = [], q = []; for (const c of n.cities) for (const b of c.b) { if (b.uu) on.push(c.id + ':' + b.k); for (const w of b.uq || []) q.push(c.id + ':' + b.k); } return { ...O, on, q }; };
};

test('several at once: free crews first, then the queue up to its room, and the rest stay behind', () => {
  const cities = Object.fromEntries(['c0', 'c1', 'c2', 'c3'].map(c => [c, { farm: {}, sawmill: {}, mine: {} }]));
  const L = ['c0', 'c1', 'c2', 'c3'].flatMap(c => ['farm', 'sawmill', 'mine'].map(k => c + ':' + k));
  const O = many({ cities, cap: 5 })(L);
  assert.deepEqual(O.on, ['c0:farm', 'c1:farm', 'c2:farm', 'c3:farm'], 'a crew in every city, not the first city’s three');
  assert.deepEqual(O.q, ['c0:sawmill', 'c0:mine', 'c1:sawmill', 'c1:mine', 'c2:sawmill']);
  assert.deepEqual([O.go, O.wait, O.no, O.cost.food, O.st.food], [9, 5, { full: 3 }, 90, 910]);
});

test('several at once: one that cannot go ahead is passed over, not the end of it', () => {
  /* 30 December 2026: the first one refused used to stop the rest */
  const cities = { c0: { farm: { uu: { u: 1, s: NOW - H, d: NOW + H } }, sawmill: {} }, c1: { farm: {} }, c2: { farm: {} } };
  let O = many({ cities, cap: 0 })(['c0:sawmill', 'c1:farm', 'c2:farm']);
  assert.deepEqual([O.go, O.wait, O.no], [2, 0, { full: 1 }], 'a full queue does not keep a free crew waiting');
  O = many({ cities, food: 25, price: { 'c1:farm': 90 } })(['c1:farm', 'c2:farm', 'c0:sawmill']);
  assert.deepEqual([O.go, O.wait, O.no, O.st.food], [2, 1, { short: 1 }, 5], 'too dear a one leaves the food to the others, and never goes below nothing');
  O = many({ cities, held: { c1: true } })(['c1:farm', 'c2:farm']);
  assert.deepEqual([O.go, O.no], [1, { city: 1 }], 'a city out of the player’s hands');
});

test('several at once: gold bars are counted over all of them, and gold never waits in the queue', () => {
  const cities = { c0: { farm: {}, mine: {} }, c1: { farm: {} }, c2: { farm: {} } };
  const O = many({ cities, gold: 5, bars: { farm: 2 } })(['c0:mine', 'c0:farm', 'c1:farm', 'c2:farm']);
  assert.deepEqual([O.go, O.gold, O.no], [3, 4, { gold: 1 }]);
  const P = many({ cities, gold: 3, bars: { farm: 2 } })(['c1:farm', 'c2:farm']);
  assert.deepEqual([P.go, P.gold, P.no], [1, 2, { short: 1 }], 'three bars pay for one, not for two');
});
