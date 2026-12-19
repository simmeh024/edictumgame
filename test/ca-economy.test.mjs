// The economy sheet (#786; tools/ca-economy.mjs, docs/ca-economy.md): the sheet is current, its figures are anonymous,
// its income model reads the game's own numbers, and the first tank and small-arms prices are in the config, public,
// gated with part 1 and held to the sheet's targets.
// Run with: node --test test/ca-economy.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';
import { build, gameModel, figuresFrom, regionLand, income, pricesOf, batchHours, sheet, TARGETS, BANDS, MIN_BAND, FIGURES, RES, upPrices, upHours, UP_TARGETS, UP_LEVELS } from '../tools/ca-economy.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { checkSchema, publicEntries } from '../functions/ca-config-core.js';
import { CA_PARTS } from '../functions/ca-gate.js';

const source = gameSource();
const G = gameModel(source);
const E = SCHEMA.entries;
const F = JSON.parse(readFileSync(FIGURES, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v)); // the game's numbers come from a vm of their own

test('the sheet is current: written from the figures, the config and the game as they are now', () => {
  const r = build({ check: true, source });
  assert.ok(r.current, 'docs/ca-economy.md is not current: run node tools/ca-economy.mjs');
  for (const h of ['## 1. Five typical nations', '## 2. What each banks a day', '## 3. The prices', '## 4. A batch in hours of income', '## 5. The reasoning, and its checks', '## 6. Gold in each region', '## 7. Founding a military base', '## 8. Raising a military base', '## 9. For the owner to review'])
    assert.ok(r.text.includes(h), h);
});

test('five typical sizes, each with enough playing nations, and an income that grows with size', () => {
  assert.equal(F.bands.length, 5);
  assert.deepEqual(F.bands.map(b => [b.lo, b.hi]), BANDS.map(([lo, hi]) => [lo, hi === Infinity ? null : hi]));
  let last = null;
  for (const b of F.bands) {
    assert.ok(b.n >= MIN_BAND && b.pop >= b.lo && (b.hi == null || b.pop < b.hi), b.name);
    const I = income(b, F.land, G);
    for (const r of RES) assert.ok(I.day[r] > 0, `${b.name} banks ${r}`);
    if (last) for (const r of ['iron', 'oil', 'goods']) assert.ok(I.day[r] > last.day[r], `${b.name} banks more ${r} than the size below`);
    assert.ok(I.cap >= G.STOCK_CAP);
    last = I;
  }
});

test('the figures are anonymous: counts, medians and means, never a name, an id or one nation alone', () => {
  const allowed = { top: ['v', 'at', 'active', 'nations', 'playing', 'bands', 'regions', 'land'], band: ['name', 'lo', 'hi', 'n', 'pop', 'hexes', 'cities', 'regions', 'buildings'], region: ['nations', 'playing', 'mines'] };
  assert.deepEqual(Object.keys(F).sort(), allowed.top.slice().sort());
  for (const b of F.bands) for (const k of Object.keys(b)) assert.ok(allowed.band.includes(k), k);
  for (const g of Object.values(F.regions)) assert.deepEqual(Object.keys(g).sort(), allowed.region.slice().sort());
  /* a made-up export: names, ids and a size with too few nations never come out */
  const at = Date.UTC(2026, 11, 14), now = at - 3600e3;
  const n = (i, pop, extra = {}) => ({ id: 'uid-secret-' + i, name: 'Secretland' + i, reg: 'meridian', pop, claims: 100 + i, cities: 3, lastActive: now, buildings: [['factory', 1, 1], ['farm', 2, 1], ['goldmine', 1, 1]], ...extra });
  const rows = [...Array.from({ length: 6 }, (_, i) => n(i, 12 + i)), ...Array.from({ length: 4 }, (_, i) => n(10 + i, 30 + i)), n(20, 15, { lastActive: at - 30 * 86400e3 })];
  const out = figuresFrom({ at, nations: rows }, { meridian: { hexes: 10, food: 1, timber: 1, iron: 1, oil: 1 } }), text = JSON.stringify(out);
  assert.ok(!/Secretland|uid-secret/.test(text), 'no name or id');
  assert.equal(out.playing, 10, 'a nation not seen for 30 days is not playing');
  assert.equal(out.bands[0].n, 6); assert.equal(out.bands[0].pop, 14.5, 'the median');
  assert.equal(out.bands[1].n, 4); assert.equal(out.bands[1].pop, undefined, 'four nations are too few: only their count');
  assert.deepEqual(out.bands[0].buildings.factory, [1, 1], 'one Factory each, upgraded once');
  assert.deepEqual(out.regions.meridian, { nations: 11, playing: 10, mines: [0, 11, 0, 0, 0, 0] });
});

test('the model reads the game’s own numbers, the buildings it adds later included', () => {
  const line = k => source.match(new RegExp('\\n(?:const )?' + k + '=([^;\\n]+)'))?.[1];
  assert.deepEqual(plain(G.DEMAND), eval('(' + line('const DEMAND') + ')'));
  assert.equal(G.budgetOf(10), 21, 'a 10M nation’s natural size');
  assert.deepEqual(plain(G.CX_LV), [1, 1.1, 1.25, 1.45, 1.7, 2]);
  for (const k of ['factory', 'mine', 'oilwell', 'power', 'rail', 'collfarm', 'armoury', 'windfarm'])
    assert.ok(G.BUILDINGS[k] && (G.BUILDINGS[k].res || G.BUILDINGS[k].up), k);
  assert.deepEqual(plain(G.BUILDINGS.factory.res), { goods: [0, 6] });
  /* the state's share: a nation whose people eat all its food still banks part of it */
  const band = { pop: 20, hexes: 400, cities: 4, regions: { x: 1 }, buildings: {} };
  const hungry = income(band, { x: { food: 0.2, timber: 1, iron: 1, oil: 1 } }, G);
  assert.ok(hungry.use.food > hungry.prod.food);
  assert.ok(Math.abs(hungry.day.food - (G.GB.SHARE * hungry.prod.food * (1 - G.FOOD_SPOIL) + 4 * G.CITY_BASE_INCOME.food)) < 0.11);
});

test('a region’s average hex comes from its own map', () => {
  const L = regionLand(source, ['meridian']).meridian;
  assert.ok(L.hexes > 10000);
  for (const r of ['food', 'timber', 'iron', 'oil']) assert.ok(L[r] > 0 && L[r] < 5, r);
  assert.deepEqual(L, F.land.meridian, 'the figures file holds the same');
});

test('the first prices: tanks and small arms, tiers I–III, public, gated with part 1, with the sheet’s issue', () => {
  assert.deepEqual(checkSchema(SCHEMA, CA_PARTS), []);
  const keys = ['tanks', 'arms'].flatMap(b => [...['iron', 'oil', 'goods', 'gold'].map(r => `price.${b}.${r}`), `order.${b}.minutes`]).concat('order.batch');
  const pub = publicEntries();
  for (const k of keys) {
    const e = E[k];
    assert.ok(e, k);
    assert.equal(e.part, 'ca1', `${k} is part 1's: dark outside the Forbidden Reach while the switch is off`);
    assert.equal(e.issue, 786);
    assert.ok(!e.secret && 'def' in e && k in pub, `${k}: players see prices, so it has a default and reaches the game`);
    if (k !== 'order.batch') assert.equal(e.def.length, 3, `${k}: tiers I, II and III`);
  }
  const P = pricesOf(E);
  assert.deepEqual(Object.keys(P).sort(), ['arms', 'tanks']);
  assert.deepEqual(P.tanks.iron, [6, 45, 210], 'idea 84’s tank table, by tier ×0.5, ×1.5 and ×3.5 (the owner, 15 December 2026)');
  assert.equal(P.tanks.gold[0] + P.tanks.gold[1], 0, 'gold from tier III');
  assert.ok(P.tanks.gold[2] > 0 && P.arms.gold[2] > 0);
});

test('the prices are held to the sheet’s targets, and a batch over a target or the room is marked', () => {
  const P = pricesOf(E), batch = E['order.batch'].def;
  for (const tg of TARGETS) {
    const b = F.bands[tg.band], I = income(b, F.land, G);
    for (const br of ['tanks', 'arms']) {
      const h = batchHours(P[br], tg.tier, batch, I);
      assert.ok(h.h <= tg.hours && h.room, `${br} tier ${tg.tier}: ${h.h.toFixed(1)} h of a ${b.name} nation's income`);
    }
  }
  /* a deliberately dear tank shows as a failed check */
  const dear = structuredClone(E); dear['price.tanks.iron'].def = [12, 30, 6000];
  const text = sheet(F, dear, G);
  assert.match(text, /✗ Tanks, tier III: .* more than its room/);
  assert.match(build({ check: true, source }).text, /✓ Tanks, tier III/);
});

test('raising a military base (#798): each level’s price held to its target and its size’s room, gold bars from Fort', () => {
  const P = upPrices(E);
  assert.equal(P.n, UP_LEVELS.length, 'Camp, Fort, Garrison and Command Base');
  assert.equal(UP_TARGETS.length, P.n);
  for (let i = 0; i < P.n; i++) {
    const T = UP_TARGETS[i], I = income(F.bands[T.band], F.land, G), h = upHours(P, i, I);
    assert.ok(h.h <= T.hours, `${UP_LEVELS[i]}: ${h.h.toFixed(1)} h of a ${F.bands[T.band].name} nation's ${h.r}, at most ${T.hours}`);
    assert.ok(h.room, `${UP_LEVELS[i]} fits a ${F.bands[T.band].name} nation's room`);
    assert.equal(P.gold[i] > 0, i >= 1, `${UP_LEVELS[i]}: gold bars from Fort on`);
  }
  assert.match(build({ check: true, source }).text, /- \[ \] Raising a base in section 8/);
});

