// Hex numbers from before the frontier (30 December 2026, VIT-COLF5 and VIT-RJPT6; functions/map-old.js): a nation last
// saved before the map was widened still has its cities on the old numbers, and the settlements and breakaway cities it
// left behind were written on them, most of them out at sea. The server now reads them as every page does.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onOldMap, cellNow, citiesNow } from '../functions/map-old.js';
import { freeCity } from '../functions/free-cities.js';
import { regionLand } from '../functions/ca-bases.js';
import { FADE, DAY } from '../functions/fade-rules.js';
import { mapKit } from '../scripts/bake-maps.mjs';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), DATA = JSON.parse(readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
const line = re => { const m = src.match(re);assert.ok(m, 'the game has ' + re);return m[0]; };

test('every region: the server moves an old number exactly as the game does', () => {
  const FC = line(/^function frontCell\(c\)\{[^\n]+/m);
  let grew = 0;
  for (const R of DATA.regions.concat(DATA.hidden || [])) {
    const k = mapKit(src, R.id), same = k.CHART_COLS === k.MAP_COLS;
    assert.deepEqual(R.chart, same ? undefined : [k.CHART_COLS, k.CHART_ROWS], R.id + ': its old grid (node tools/build-civic.mjs)');
    if (!same) grew++;
    const front = new Function('CHART_COLS', 'CHART_ROWS', 'MAP_COLS', FC + ';return frontCell;')(k.CHART_COLS, k.CHART_ROWS, k.MAP_COLS), N = k.CHART_COLS * k.CHART_ROWS;
    for (const c of [0, 1, k.CHART_COLS - 1, k.CHART_COLS, 7445, 33274, N - 1, N, N + 500, -1, 1.5, null, undefined]) assert.equal(cellNow(c, R.id), front(c), `${R.id} ${c}`);
  }
  assert.ok(grew > 30, 'most regions grew');
  assert.equal(cellNow(7445, 'nowhere'), 7445, 'an unknown region: left as it is');
});

test('only a record on map version 4 is moved, by the test the game uses, and the record itself is left alone', () => {
  assert.ok(src.includes('if(!((d.loc&&d.loc.m===4)||d.cv===4))return'), 'the game’s own test (remapFront)');
  assert.ok(onOldMap({ cv: 4 }));assert.ok(onOldMap({ loc: { c: 1, r: 1, m: 4 } }));
  for (const r of [{ cv: 5 }, { cv: 6, loc: { m: 6 } }, {}, null, undefined, { loc: null }]) assert.equal(onOldMap(r), false);
  const rec = { cv: 4, cities: [{ id: 'cap', c: 7445 }, null, { id: 'b', c: 33274, nm: 'B' }] }, was = JSON.stringify(rec);
  assert.deepEqual(citiesNow(rec, 'saffron'), [{ id: 'cap', c: 9185 }, null, { id: 'b', c: 41191, nm: 'B' }]);
  assert.equal(JSON.stringify(rec), was);
  assert.deepEqual(citiesNow({ cv: 6, cities: [{ c: 7445 }] }, 'saffron'), [{ c: 7445 }]);
  assert.deepEqual(citiesNow({ cv: 4 }, 'saffron'), []);assert.deepEqual(citiesNow(null, 'saffron'), []);
});

/* ── the settlements and breakaway cities themselves ── */
const LAST = Date.UTC(2026, 10, 18), old = (more = {}) => ({ name: 'Gwyshet', capital: 'Curoconum', pop: 40, popAt: LAST, founded: LAST - 10 * DAY, cv: 4,
  loc: { c: 165, r: 20, m: 4 }, s: { happy: 50, civil: 50 }, cities: [{ id: 'cap', c: 7445, nm: '' }, { id: 'b', c: 33274, nm: 'Hillfort' }], ...more });
function world(rec) {
  const store = new Map([['nations/me', { reg: 'saffron', ts: LAST, rec: { name: 'Volkemia', pop: 10, cv: 6 } }], ['nations/z', { reg: 'saffron', ts: LAST, rec }]]);
  const snap = p => { const v = store.get(p);return { exists: v !== undefined, id: p.split('/').pop(), get: k => k === 'ts' ? { toMillis: () => v.ts } : v && v[k], data: () => v }; };
  const db = { doc: p => ({ path: p, id: p.split('/').pop(), get: async () => snap(p) }), getAll: async (...rs) => rs.map(r => snap(r.path)),
    collection: c => ({ where: (f, op, v) => ({ get: async () => ({ docs: [...store].filter(([k, x]) => k.startsWith(c + '/') && x[f] === v).map(([k]) => snap(k)) }) }) }),
    runTransaction: async f => f({ get: async r => snap(r.path), getAll: async (...rs) => rs.map(r => snap(r.path)), set: (r, v) => store.set(r.path, v) }) };
  const ask = (data, now) => freeCity(db, 'me', data, { record: s => s.data().rec, regOf: s => s.get('reg'), now });
  return { store, ask, left: () => [...store.keys()].filter(k => k.startsWith('freeCities/')) };
}
const land = regionLand('saffron');

test('a nation asleep since before the frontier leaves its settlements where its cities stood, on land', async () => {
  const w = world(old());
  assert.deepEqual(await w.ask({ k: 'sleep', d: 'z' }, FADE.epoch + (FADE.dormant + 1) * DAY), { ok: true, n: 2 });
  assert.deepEqual(w.left(), ['freeCities/saffron_9185', 'freeCities/saffron_41191'], 'Gwyshet’s capital and its other city on today’s numbers');
  const cap = w.store.get('freeCities/saffron_9185'), b = w.store.get('freeCities/saffron_41191');
  assert.equal(cap.c, 9185);assert.equal(cap.nm, 'Curoconum', 'the capital is still known as the capital');assert.equal(b.c, 41191);assert.equal(b.nm, 'Hillfort');
  assert.ok(Math.abs(cap.pop / b.pop - 2) < 0.01, 'with twice the people of another city');
  for (const c of [9185, 41191]) assert.ok(land[c], c + ' is land');
  assert.ok(!land[7445], 'its old number is open sea today');
  assert.deepEqual(await w.ask({ k: 'sleep', d: 'z' }, FADE.epoch + (FADE.dormant + 1) * DAY), { ok: true, n: 0 }, 'once');
});

test('a city of such a nation breaks away by today’s number, never the capital', async () => {
  const w = world(old()), t = FADE.epoch + (FADE.unrest + 1) * DAY;
  assert.equal((await w.ask({ k: 'revolt', d: 'z', c: 9185 }, t)).why, 'hex', 'the capital holds');
  assert.equal((await w.ask({ k: 'revolt', d: 'z', c: 33274 }, t)).why, 'held', 'the old number is no city of its');
  const r = await w.ask({ k: 'revolt', d: 'z', c: 41191, pp: 5 }, t);
  assert.ok(r.ok);assert.equal(r.doc.c, 41191);assert.equal(r.doc.nm, 'Hillfort');assert.deepEqual(w.left(), ['freeCities/saffron_41191']);
});

test('a nation saved since keeps its numbers', async () => {
  const w = world(old({ cv: 6, loc: { c: 165, r: 20, m: 6 }, cities: [{ id: 'cap', c: 9185, nm: '' }] }));
  assert.deepEqual(await w.ask({ k: 'sleep', d: 'z' }, FADE.epoch + (FADE.dormant + 1) * DAY), { ok: true, n: 1 });
  assert.deepEqual(w.left(), ['freeCities/saffron_9185']);
});
