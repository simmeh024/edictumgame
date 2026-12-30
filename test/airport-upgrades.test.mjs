// Upgrades ordered from an Airport's card on the Air routes page (30 December 2026, the owner: "add a upgrade button and
// upgrade to max as well"): portUps and upgrade in game/lazy/airroutes.js, over the construction queue's own plan
// (bqUpPlan, bqRoomWhy: 0720). The cards themselves are pressed in a browser by test/air-routes-page.mjs.
// Run with: node --test test/airport-upgrades.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), PAGE = fs.readFileSync(new URL('../game/lazy/airroutes.js', import.meta.url), 'utf8');
const fn = name => { const i = src.indexOf('\nfunction ' + name + '(') + 1; assert.ok(i > 0, name); const j = src.slice(i).search(/\n(?:function |\/\*|const |let |var )/); return src.slice(i, i + j); };
const NOW = 1e12, H = 3600e3, CX_UG = ['grey', 'green', 'blue', 'purple', 'gold'].map(c => ({ c }));
/* one city with an Airport b and whatever else stands there; upgrade u costs u × 10 goods and takes u hours, at tier III
   u gold bars too. o: goods in stock, gold, works waiting elsewhere, an economy level under way, held (false: occupied) */
function load(b, o = {}) {
  const rec = { id: 'c1', b: [{ k: 'airport', d: NOW - 1, ...b }, ...(o.b || [])] }, S = { nation: { cities: [rec] } }, did = [];
  const list = L => L.join(' and '), cost = P => P.goods || 0, st = { goods: o.goods ?? 1000 };
  const Q = new Function('list', 'st', 'o', 'cxUpgradable', 'BUILDINGS', 'cxBldExtras', 'CX_UG_MAX', 'clamp', 'cxTier', 'cxUpGoldList', 'cxUpQuote', 'regMs', 'TIER_ROMAN', 'fmtDur', 'lacking', 'stockNow', 'tierGoldShort', 'bqWaiting', 'bqCap',
    `${fn('bqUpEnd')}\n${fn('bqCostAdd')}\n${fn('bqRoomWhy')}\n${fn('bqUpPlan')}\nreturn {bqUpPlan};`)(
    list, st, o, () => true, { airport: { n: 'Airport' }, farm: { n: 'Farm' }, market: { n: 'Market Hall' } }, b => ({ ug: b.ug || 0, uu: b.uu, uq: b.uq, tu: b.tu }), 5, (v, a, z) => Math.max(a, Math.min(z, v)),
    b => ({ t: b.tr || 1 }), (k, u, t) => t >= 3 ? u : 0, (n, ct, k, u, t) => ({ cost: { goods: u * 10 }, hours: u, gold: t >= 3 ? u : 0 }), ms => ms, ['', 'I', 'II', 'III'], ms => ms / H + ' h',
    (c, s) => cost(c) > s.goods ? [cost(c) - s.goods + ' goods'] : [], () => st, (n, g) => Math.max(0, g - (o.gold || 0)), () => ({ length: o.waiting || 0 }), () => 5);
  const window = {}; new Function('window', PAGE)(window);
  const page = window.EdictumLazy.airroutes({ S, CX_UG, CX_UG_MAX: 5, BUILDINGS: { market: { n: 'Market Hall' } }, OPP: () => !!o.opp, cityList: n => n.cities, stockNow: () => st, bqWaiting: () => ({ length: o.waiting || 0 }),
    cxHeld: id => id === 'c1' && o.held !== false ? { id, rec } : null, elBusy: () => o.level ? { k: 'market' } : null, bqUpPlan: Q.bqUpPlan, bqUpQueue: (...a) => did.push(a), render: () => did.push('render'), toast: t => did.push(t) });
  return { page, did, st, o, ups: () => page.portUps(rec, NOW, { st, w: o.waiting || 0 }) };
}
const n = P => P && P.blocks.length;
const real = Date.now; test.beforeEach(() => { Date.now = () => NOW; }); test.afterEach(() => { Date.now = real; });

test('a new Airport: the next upgrade, or all five, the first at once and four in the queue', () => {
  const U = load({}).ups();
  assert.equal(U.left, 5); assert.equal(n(U.one), 1); assert.equal(U.one.wait, 0); assert.equal(U.one.cost.goods, 10);
  assert.equal(U.max, U.all, 'all of them go ahead'); assert.equal(n(U.max), 5); assert.equal(U.max.wait, 4); assert.equal(U.max.cost.goods, 150);
});

test('what stands or is ordered already is not offered again', () => {
  const U = load({ ug: 2, uu: { u: 3, s: NOW - H, d: NOW + H }, uq: [{ u: 4, s: NOW + H, d: NOW + 2 * H }] }, { waiting: 1 }).ups();
  assert.equal(U.left, 1); assert.equal(U.one.blocks[0].u, 5); assert.equal(U.one.wait, 1, 'it joins the queue'); assert.equal(U.all, null, 'the last one is its own max');
  assert.equal(load({ ug: 5 }).ups(), null, 'all five fitted: only a retool is left');
  assert.equal(load({ ug: 3, uu: { u: 4, s: NOW - H, d: NOW + H }, uq: [{ u: 5, s: NOW + H, d: NOW + 2 * H }] }).ups(), null, 'all five ordered');
  assert.equal(load({ ug: 5, tu: { l: 2, s: NOW - H, d: NOW + H } }).ups(), null, 'a retool under way');
});

test('max goes as far as the materials and the queue’s room allow, two or more', () => {
  let U = load({}, { goods: 65 }).ups();
  assert.equal(n(U.max), 3, '10 + 20 + 30'); assert.match(U.all.why, /^You need 85 goods more\.$/);
  U = load({}, { waiting: 3 }).ups();
  assert.equal(n(U.max), 3, 'one now, two in the places left'); assert.match(U.all.why, /^The construction ledger has room for 2 more works, not 4\./);
  U = load({}, { waiting: 5 }).ups();
  assert.equal(U.one.why, '', 'the first needs no place in the queue'); assert.equal(U.max, null); assert.match(U.all.why, /is full: 5 of 5 works are waiting/);
  U = load({}, { goods: 25 }).ups();
  assert.equal(U.one.why, ''); assert.equal(U.max, null, 'one alone is the other button');
  U = load({}, { goods: 5 }).ups();
  assert.match(U.one.why, /^You need 5 goods more/); assert.equal(U.max, null);
});

test('a crew busy elsewhere in the city: the upgrades wait for it', () => {
  const busy = { k: 'farm', d: NOW - 1, uu: { u: 1, s: NOW - H, d: NOW + 3 * H } }, U = load({}, { b: [busy] }).ups();
  assert.equal(U.one.wait, 1); assert.equal(U.one.blocks[0].s, NOW + 3 * H); assert.equal(n(U.max), 5); assert.equal(U.max.wait, 5);
  const L = load({}, { level: 1 }).ups(); assert.equal(L.one.why, 'The builders are raising the Market Hall first.'); assert.equal(L.max, null);
});

test('at tier III each upgrade takes gold bars and is ordered alone', () => {
  let U = load({ tr: 3 }, { gold: 4 }).ups(); assert.equal(n(U.one), 1); assert.equal(U.one.gold, 1); assert.equal(U.one.why, ''); assert.equal(U.all, null); assert.equal(U.max, null);
  U = load({ tr: 3 }, { gold: 0 }).ups(); assert.match(U.one.why, /1 gold more/);
  U = load({ tr: 3 }, { gold: 9, b: [{ k: 'farm', d: NOW - 1, uu: { u: 1, s: NOW - H, d: NOW + H } }] }).ups(); assert.match(U.one.why, /do not wait in the construction queue/);
});

test('nothing is offered in a city one does not hold, or to someone looking on', () => {
  assert.equal(load({}, { held: false }).ups(), null); assert.equal(load({}, { opp: true }).ups(), null);
});

test('the order goes to the construction queue, and never for more than the button said', () => {
  let g = load({}); g.page.upgrade('c1', false, 1); assert.deepEqual(g.did, [['c1', 'airport', 1]]);
  g = load({}); g.page.upgrade('c1', true, 5); assert.deepEqual(g.did, [['c1', 'airport', 5]]);
  g = load({}); g.page.upgrade('c1', true, 3); assert.deepEqual(g.did, [['c1', 'airport', 3]], 'the materials for the rest came in while the page stood open');
  g = load({}, { goods: 30 }); g.page.upgrade('c1', true, 5); assert.deepEqual(g.did, [['c1', 'airport', 2]], 'some were spent since');
  g = load({}, { goods: 5 }); g.page.upgrade('c1', true, 5); assert.equal(g.did[0], 'render'); assert.match(g.did[1], /^You need 5 goods more/); assert.equal(g.did.length, 2, 'nothing is ordered');
  g = load({ ug: 5 }); g.page.upgrade('c1', false, 1); assert.deepEqual(g.did, ['render', 'There is no upgrade to order here now.']);
  g = load({}); g.page.upgrade('gone', false, 1); assert.deepEqual(g.did, ['render', 'There is no upgrade to order here now.']);
});
