// The Military Power Index, its title, and who is too small to attack (#839; docs/ca-power.md; ideas 452, 20, 274 and 491
// in the private design document). This checks that:
//   - the index sums every division wherever it is (at its base, on a march, on a hex in the field, at a base of someone
//     else's), the reserve, the units no base holds yet and the Home Guard, each unit once, and none beyond the ledger;
//   - the title comes from the index, is kept up after a battle and when the nation's page asks, and the index itself
//     reaches nobody else;
//   - both ratios: a nation is too small to attack from three times its people, or three times its index, and not below;
//     a nation that has quit may be attacked whatever the gap;
//   - below 10 million people no war with players, and a new nation stays out until 3 days after the first base it founds,
//     or 14 days after reaching 10 million, on the region's clock;
//   - a declaration is judged by the server as it is saved; a war that started legally carries on, whatever the two
//     become; so does one the other side declared; any other is judged as a march sets out;
//   - the page: the 10M lock, the title, the war box and a refused declaration undone;
//   - dark: nothing is read or refused in a real region while ca1 is off.
// node --test test/ca-power.test.mjs (in test:fx); on the emulators: test/ca-power-store.test.mjs; in the browser:
// test/ca-power-e2e.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as P from '../functions/ca-power.js';
import * as F from '../functions/ca-forces.js';
import * as MS from '../functions/ca-march.js';
import * as R from '../functions/ca-resolver.js';
import { warMine } from '../functions/war-rules.js';
import { designsOf } from '../functions/ca-designs.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf, caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.06, `${m || ''} ${a} ≈ ${b}`);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', DAY = 86400000, NOW = 1_800_000_000_000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN };
const RIFLE = 'boltRifle', TANK = 'landship';
const slot = (m, c, x = 0, mk = 1) => ({ m, x, pk: c, u: { [mk]: c }, wc: 0 });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => (Object.keys(units).length === 0 ? ledgerEmpty() : ledgerNext(ledgerEmpty(), Object.entries(units).map(([k, c]) => ({ k: 'build', m: k.split('/')[0], mk: Number(k.split('/')[1] || 1), c })), { now: NOW - 30 * DAY, o: 'test' }).head);
const F0 = (units, army, found = {}) => ({ L: { head: ledger(units) }, army, designs: designsOf(found, Object.keys(units).map(k => k.split('/')[0])) });

/* two nations of the Reach: a and b, each {pop (millions), army, units, div, rec, pub, ts} */
const nation = (o, reg) => ({ reg, name: o.nm, pop: o.pop, army: o.army ?? 1, ts: { toMillis: () => o.ts ?? NOW - 60000 }, j: JSON.stringify({ name: o.nm, pop: o.pop, popAt: NOW, pk: o.pop, ...(o.rec || {}) }) });
function world({ a = {}, b = {}, reg = REG, more = {} } = {}) {
  const side = (u, o) => ({ ['nations/' + u]: nation(o, reg), ['caLedger/' + u]: ledger(o.units || { [TANK]: 10 }),
    ['caForces/' + u]: { div: o.div || { d1: division(1, [slot(TANK, 10)]) }, rs: o.rs || {}, rv: 1, reg, v: 1, t: 0 }, ...(o.pub === null ? {} : { ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [], ...(o.pub || {}) } }) });
  const db = fakeDb({ ...side('nA', { nm: 'Ardent', pop: 20, ...a }), ...side('nB', { nm: 'Brask', pop: 20, ...b }), ...more });
  return db;
}
const get = (db, p) => db.store.get(p);
const setPop = (db, u, pop) => { const d = get(db, 'nations/' + u), j = { ...JSON.parse(d.j), pop, pk: pop }; db.store.set('nations/' + u, { ...d, ts: { toMillis: () => NOW - 60000 }, pop, j: JSON.stringify(j) }); };

/* ── the index ── */

test('the index: every division wherever it stands, the reserve, the units no base holds yet and the Home Guard, each once', () => {
  const units = { [TANK]: 100, [RIFLE]: 50 };
  const army = { div: {
    home: division(1, [slot(TANK, 20)]), march: division(2, [slot(TANK, 10)], { mr: 'm1' }), field: division(3, [slot(TANK, 10)], { mr: 'm2' }),
    abroad: division(4, [slot(TANK, 10)], { b: 'someoneElses' }), none: division(5, [slot(RIFLE, 10)], { b: '' }) },
  rs: { b1: [slot(RIFLE, 25)] } };
  const p = P.powerOf(F0(units, army), 4.8, VALS);
  /* a fresh tier I unit is 1 (STAND_IN): 60 in divisions; 25 in reserve, and 50 tanks and 15 rifles no division or base
     holds yet; the Home Guard is half of 48 brigades */
  assert.deepEqual(p, { power: 60 + 90 + 24, divs: 60, reserve: 90, guard: 24 });
  /* the same units, all at home, or none in a division: the same index */
  for (const div of [{ d1: division(1, [slot(TANK, 100), slot(RIFLE, 50)]) }, {}]) assert.equal(P.powerOf(F0(units, { div, rs: {} }), 4.8, VALS).power, 174);
  /* a division or a reserve that claims more than the ledger holds adds nothing */
  assert.equal(P.powerOf(F0(units, { div: { d1: division(1, [slot(TANK, 4000)]) }, rs: { b1: [slot(RIFLE, 900), slot(RIFLE, 900)] } }), 4.8, VALS).power, 174);
  /* no army at all: the Home Guard alone, one unit at least */
  assert.deepEqual(P.powerOf(F0({}, null), 4.8, VALS), { power: 24, divs: 0, reserve: 0, guard: 24 });
  assert.equal(P.powerOf(F0({}, null), undefined, VALS).power, 1);
});

test('the index: experience, a base’s morale, tier and sections count in the reserve as in a division', () => {
  const find = { heavyT: { br: 'tanks', tier: 3, mk: { 2: { sb: 0.25, sec: [5, 5, 5, 5, 5, 1] } } } }, units = { 'heavyT/2': 10 };
  const one = 5 * 1.25 * 1.2 * 1.1; /* tier III × its sections × Elite × a morale of 100 */
  near(P.powerOf(F0(units, { div: { d1: division(1, [slot('heavyT', 10, 3, 2)]) }, bm: { b1: 100 } }, find), 0.1, VALS).divs, 10 * one, 'in a division');
  near(P.powerOf(F0(units, { div: {}, rs: { b1: [slot('heavyT', 10, 3, 2)] }, bm: { b1: 100 } }, find), 0.1, VALS).reserve, 10 * one, 'in reserve at the same base');
  near(P.powerOf(F0(units, { div: {}, rs: {} }, find), 0.1, VALS).reserve, 10 * 5 * 1.25, 'with no base: Green, at ×1');
  /* a model no design is kept of has no strength, as in a battle; and no index while a number is missing */
  assert.equal(P.powerOf(F0({ 'mystery/1': 10 }, { div: {}, rs: {} }), 0.1, VALS).reserve, 0);
  assert.equal(P.powerOf(F0(units, null, find), 1, { ...VALS, 'battle.tier.base': null }), null);
});

test('the index reads the designs of the units in reserve too', async () => {
  const db = world({ a: { units: { [TANK]: 4, 'heavyT/1': 10 }, div: { d1: division(1, [slot(TANK, 4)]) }, army: 0.2 }, more: { 'caForces/nA/des/heavyT': { br: 'tanks', tier: 3, mk: { 1: { sb: 0 } } } } });
  const r = await db.runTransaction(tx => P.powerAnswer(tx, db, { uid: 'nA', reg: REG, parts: OFF, vals: VALS, now: NOW }));
  assert.equal(r.power, 4 + 50 + 1);
});

/* ── the title ── */

test('the title follows the index, in the public summary; the index reaches no other nation', async () => {
  const db = world({ a: { units: { [TANK]: 300 }, div: { d1: division(1, [slot(TANK, 300)]) }, army: 1, pub: { bases: [{ id: 'b1', hex: 5, lv: 2, nm: 'Fort Ardent' }], title: 'militia', sf: NOW - 5 } } });
  assert.deepEqual(await P.powerTitles(db, ['nA', 'nB', 'gone'], { reg: REG, parts: OFF, vals: VALS, now: NOW }), { nA: 'regional', nB: 'militia' });
  const pub = get(db, 'caPublic/nA');
  assert.deepEqual(pub, { v: 1, t: NOW, reg: REG, bases: [{ id: 'b1', hex: 5, lv: 2, nm: 'Fort Ardent' }], title: 'regional', sf: NOW - 5 }, 'its bases and its protection kept');
  assert.ok(!JSON.stringify([...db.store].filter(([p]) => p.startsWith('caPublic/'))).includes('305'), 'never the index');
  /* unchanged: not written again. A nation with no summary is a Militia to every page: written only when it is more */
  await P.powerTitles(db, ['nA'], { reg: REG, parts: OFF, vals: VALS, now: NOW + 9 });
  assert.equal(get(db, 'caPublic/nA').t, NOW);
  for (const [n, title] of [[10, undefined], [200, 'standing']]) {
    const d2 = world({ a: { units: { [TANK]: n }, div: {}, pub: null } });
    await P.powerTitles(d2, ['nA'], { reg: REG, parts: OFF, vals: VALS, now: NOW });
    assert.deepEqual(get(d2, 'caPublic/nA'), title && { v: 1, t: NOW, reg: REG, bases: [], title });
  }
  /* while a number is missing the title stays as it was */
  await P.powerTitles(db, ['nA'], { reg: REG, parts: OFF, vals: { ...VALS, 'strength.exp': null }, now: NOW + 10 });
  assert.equal(get(db, 'caPublic/nA').title, 'regional');
  await assert.rejects(P.powerTitles(db, ['nA'], { reg: 'meridian', parts: OFF, vals: VALS, now: NOW }), e => code(e) === 'ca_off');
});

/* ── who may not be attacked ── */

const C = P.protectCfg(VALS), M10 = 1e7;
const side = (pop, power, more = {}) => ({ pop, power, sf: 0, stage: 'active', ...more });
const why = (a, b, now = NOW) => P.protectWhy(a, b, C, now);

test('both ratios: too small to attack from three times its people, or three times its index', () => {
  assert.deepEqual(C, { people: 3, power: 3, base: 3 * DAY, size: 14 * DAY, open: M10 });
  assert.equal(why(side(59.9e6, 100), side(20e6, 100)), '', 'people: below three times');
  assert.equal(why(side(60e6, 100), side(20e6, 100)), 'people', 'at three times');
  assert.equal(why(side(20e6, 299.9), side(20e6, 100)), '', 'index: below three times');
  assert.equal(why(side(20e6, 300), side(20e6, 100)), 'power', 'at three times');
  assert.equal(why(side(60e6, 10), side(20e6, 900)), 'people', 'either one is enough');
  assert.equal(why(side(20e6, 100), side(200e6, 9000)), '', 'the small one may attack the big one');
  assert.equal(why(side(20e6, null), side(20e6, 1)), '', 'with no index yet only the people are compared');
  assert.equal(P.protectWhy(side(90e6, 900), side(20e6, 1), P.protectCfg({ ...VALS, 'protect.people': null, 'protect.power': null }), NOW), '');
});

test('a nation that has quit may be attacked whatever the gap; one below 10 million people never', () => {
  for (const stage of ['quiet', 'neglect', 'unrest', 'dormant']) assert.equal(why(side(900e6, 9e5), side(20e6, 1, { stage })), '', stage);
  assert.equal(why(side(900e6, 9e5), side(20e6, 1)), 'people');
  assert.equal(why(side(20e6, 1), side(9.7e6, 1, { stage: 'quiet' })), 'open');
  assert.equal(why(side(9.7e6, 1), side(20e6, 1)), 'openMe');
  assert.equal(why(side(9.9e6, 1), side(9.85e6, 1)), '', 'as near as a founding counts them (a fiftieth to spare)');
});

test('a new nation stays out of wars with players, both ways, until its protection ends', () => {
  assert.equal(why(side(20e6, 1), side(20e6, 1, { sf: NOW + 1 })), 'new');
  assert.equal(why(side(20e6, 1, { sf: NOW + 1 }), side(20e6, 1)), 'newMe');
  assert.equal(why(side(20e6, 1), side(20e6, 1, { sf: NOW })), '', 'over');
  /* 14 days after reaching 10 million, and 3 after its first base, whichever comes first; four times sooner in the Reach */
  const end = o => P.foundedSf({ vals: VALS, reg: 'meridian', now: NOW, ...o });
  assert.equal(end({ sf: NOW + 14 * DAY }), NOW + 3 * DAY);
  assert.equal(end({ sf: NOW + DAY }), NOW + DAY, 'never later than it was to end');
  assert.equal(end({ sf: NOW - 5 }), NOW - 5, 'over stays over');
  assert.equal(end({ was: 9.9e6 }), NOW + 3 * DAY, 'past 10 million since its last save');
  assert.equal(end({ was: 80e6 }), 0, 'an old nation’s first base makes it no new one');
  assert.equal(end({}), 0);
  assert.equal(end({ sf: NOW + 14 * DAY, reg: REG }), NOW + 0.75 * DAY);
});

test('reaching 10 million is noted once, with the save that does it, and only where the part is on', async () => {
  const db = world({ a: { pub: { bases: [{ id: 'b1', hex: 5, lv: 1 }], title: 'standing' } } }), reads = [];
  const read1 = (o, tx) => P.grownRead(tx, db, { uid: 'nA', reg: REG, now: NOW, vals: VALS, ...o });
  const save = o => db.runTransaction(async tx => { const G = await read1(o, tx); if (G) P.grownNote(tx, db, 'nA', { reg: REG, parts: OFF, G, now: NOW }); return !!G; });
  for (const [was, pop, to] of [[9.2e6, 9.9e6, false], [10e6, 11e6, false], [9.9e6, 9.9e6, false], [NaN, 11e6, false], [11e6, 9e6, false]]) assert.equal(await save({ was, pop }), to, was + ' to ' + pop);
  assert.equal(await save({ was: 9.9e6, pop: 10.1e6 }), true);
  assert.deepEqual(get(db, 'caPublic/nA'), { v: 1, t: NOW, reg: REG, bases: [{ id: 'b1', hex: 5, lv: 1 }], title: 'standing', sf: NOW + 3.5 * DAY }, '14 days on the Reach’s clock');
  assert.equal(await save({ was: 9.9e6, pop: 10.1e6 }), false, 'never again');
  const none = { get: async x => reads.push(x), getAll: async (...x) => reads.push(x) };
  assert.equal(await P.grownRead(none, db, { uid: 'nA', reg: 'meridian', was: 9.9e6, pop: 10.1e6, vals: VALS, parts: OFF }), null);
  assert.equal(reads.length, 0, 'a real region with the switch off: nothing read');
  assert.ok(await db.runTransaction(tx => P.grownRead(tx, db, { uid: 'nX', reg: 'meridian', was: 9.9e6, pop: 10.1e6, now: NOW, vals: VALS, parts: ON })), 'and once it is on');
});

/* ── the declaration ── */

const declare = (db, { uid = 'nA', d = 'nB', t = NOW, before, reg = REG, parts, now = NOW, vals = VALS, note = true } = {}) => db.runTransaction(async tx => {
  const was = before || JSON.parse(get(db, 'nations/' + uid).j), list = await P.warDeclared(tx, db, { uid, reg, before: was, n: { ...was, wars: { ...(was.wars || {}), [d]: { t, g: 'c' } } }, ids: [d], now, vals, parts });
  if (note && list.length) P.warNote(tx, db, uid, { reg, parts: parts || OFF, list, now });
  return list;
});
const setWar = (db, u, d, t) => { const x = get(db, 'nations/' + u), j = JSON.parse(x.j); db.store.set('nations/' + u, { ...x, ts: { toMillis: () => NOW - 60000 }, j: JSON.stringify({ ...j, wars: { ...(j.wars || {}), [d]: { t, g: 'c' } } }) }); };

test('a declaration is judged by the server as it is saved: refused with why, or noted for the attacker', async () => {
  const ok = world();
  assert.deepEqual(await declare(ok, { t: NOW - 4000 }), [{ d: 'nB', t: NOW - 4000 }]);
  assert.deepEqual(get(ok, 'caForces/nA/dec/nB'), { w: NOW - 4000, t: NOW, v: 1, reg: REG }, 'the declaration’s own time beside the document’s, and nothing of the other nation');
  const no = async (o, want, by, say) => assert.rejects(declare(world(o)), e => { assert.equal(code(e), want); assert.equal(e.details.by, by); assert.equal(e.details.d, 'nB'); assert.match(e.message, say); return true; });
  await no({ a: { pop: 60 } }, 'ca_war_small', 'people', /^Brask is too small to attack: you have 3 times its people, or more\.$/);
  await no({ a: { units: { [TANK]: 90 } } }, 'ca_war_small', 'power', /^Brask is too small to attack: your armed forces are 3 times as strong/);
  await no({ b: { pop: 6 } }, 'ca_war_new', 'open', /fewer than 10 million people/);
  await no({ a: { pop: 6 } }, 'ca_war_new', 'openMe', /open at 10 million people/);
  await no({ b: { pub: { sf: NOW + 5 } } }, 'ca_war_new', 'new', /is a new nation/);
  await no({ a: { pub: { sf: NOW + 5 } } }, 'ca_war_new', 'newMe', /for 3 days, or 14 days after it reached 10 million people/);
  /* a nation not played for 14 days, whatever the gap */
  assert.equal((await declare(world({ a: { pop: 900 }, b: { ts: NOW - 15 * DAY, rec: { founded: NOW - 90 * DAY } } }))).length, 1);
  /* the small one may declare on the big one */
  assert.equal((await declare(world({ b: { pop: 900, units: { [TANK]: 900 } } }))).length, 1);
});

test('a war already on is no declaration, and a real region while ca1 is off is not looked at', async () => {
  /* the other side declared it: this side's own entry starts nothing */
  const db = world({ a: { pop: 200 }, b: { rec: { wars: { nA: { t: NOW - 1000, g: 'c' } } } } });
  assert.deepEqual(await declare(db), []);
  /* the aim added to a war just declared, in the next save */
  const own = world({ a: { pop: 200, rec: { wars: { nB: { t: NOW - 1000 } } } } });
  assert.deepEqual(await declare(own, { t: NOW - 1000 }), []);
  /* one made peace over is a new war */
  const over = world({ a: { pop: 200, rec: { wars: { nB: { t: NOW - 9 * DAY } }, peace: { nB: NOW - 8 * DAY } } }, b: { rec: { peace: { nA: NOW - 8 * DAY } } } });
  await assert.rejects(declare(over), e => code(e) === 'ca_war_small');
  const reads = [], tx = { get: async x => reads.push(x), getAll: async (...x) => reads.push(x) }, big = { uid: 'nA', reg: 'meridian', before: {}, n: { wars: { nB: { t: 1 } } }, ids: ['nB'], vals: VALS };
  assert.deepEqual(await P.warDeclared(tx, db, { ...big, parts: OFF }), []);
  assert.equal(reads.length, 0);
  await assert.rejects(declare(world({ a: { pop: 200 }, reg: 'meridian' }), { reg: 'meridian', parts: ON }), e => code(e) === 'ca_war_small', 'once it is on, there too');
});

/* ── the departure ── */

/* a line of land of the Reach's map: A's base on H[0], B's land on H[4] */
const H = (() => {
  const M = MS.regionMap(REG);
  for (let r = 1; r < M.rows - 1; r++) for (let c = 0; c + 5 < M.cols; c++) { const l = [0, 1, 2, 3, 4].map(i => r * M.cols + c + i); if (l.every(x => M.land[x])) return l; }
  throw new Error('no line of land');
})();
const Q = MS.marchInput({ rv: 1, d: 'd1', h: H, g: 'ooooe', e: { [H[4]]: 'nB' } });
const BASE = { 'caForces/nA/bas/b1': { reg: REG, c: H[0], lv: 1, at: 1, nm: 'Fort Ardent' } };
const depart = (db, now = NOW + 1000) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: { v: 1, vals: VALS }, q: Q, now }));

test('a war that started legally carries on: marches go, whatever the two nations become', async () => {
  const db = world({ a: { pop: 50 }, more: BASE });
  await declare(db, { t: NOW - 4000 }); setWar(db, 'nA', 'nB', NOW - 4000);
  /* the other one falls to a tenth of its people, below 10 million, its army all but gone */
  setPop(db, 'nB', 2);
  db.store.set('caLedger/nB', ledger({ [TANK]: 1 }));
  assert.equal(P.protectWhy(side(50e6, 60), side(2e6, 2), C, NOW), 'open', 'it could not be declared on now');
  const r = await depart(db);
  assert.equal(r.ok, true); assert.equal(r.k, 'at');
});

test('any other war is judged as each march sets out: too small to attack, or new', async () => {
  const at = async (o, t = NOW - 5 * DAY) => { const db = world({ ...o, more: BASE }); setWar(db, 'nA', 'nB', t); return depart(db); };
  assert.equal((await at({})).ok, true, 'a war from before the part went live, between equals');
  const no = (o, want, by) => assert.rejects(at(o), e => { assert.deepEqual([code(e), e.details.by, e.details.d], [want, by, 'nB']); return true; });
  await no({ a: { pop: 60 } }, 'ca_mar_small', 'people');
  await no({ a: { units: { [TANK]: 90 } } }, 'ca_mar_small', 'power');
  await no({ b: { pub: { sf: NOW + DAY } } }, 'ca_mar_new', 'new');
  await no({ b: { pop: 6 } }, 'ca_mar_new', 'open');
  /* a note is for its own declaration: another time in the record is another war */
  const db = world({ a: { pop: 60 }, more: { ...BASE, 'caForces/nA/dec/nB': { w: NOW - 9 * DAY, t: NOW - 5 * DAY, v: 1, reg: REG } } });
  setWar(db, 'nA', 'nB', NOW - 5 * DAY);
  await assert.rejects(depart(db), e => code(e) === 'ca_mar_small');
  assert.equal([...db.store.keys()].filter(p => p.startsWith('caDue/')).length, 0, 'nothing set out');
});

test('attacking first gives up the protection, in that war and towards that nation alone', async () => {
  const db = world({ a: { pop: 900, units: { [TANK]: 900 } }, more: BASE });
  setWar(db, 'nB', 'nA', NOW - 1000);
  assert.equal((await depart(db)).ok, true, 'it attacked first');
  /* both declared: the first one started it */
  const both = world({ a: { pop: 900 }, more: BASE });
  setWar(both, 'nB', 'nA', NOW - 1000); setWar(both, 'nA', 'nB', NOW - 500);
  assert.equal((await depart(both)).ok, true);
  const mine = world({ a: { pop: 900 }, more: BASE });
  setWar(mine, 'nA', 'nB', NOW - 1000); setWar(mine, 'nB', 'nA', NOW - 500);
  await assert.rejects(depart(mine), e => code(e) === 'ca_mar_small', 'answering a war gives nothing up');
  assert.deepEqual([[5, 0], [0, 5], [5, 9], [9, 5], [0, 0]].map(([x, y]) => warMine({ wars: { b: { t: x } } }, 'a', { wars: { a: { t: y } } }, 'b')), [true, false, true, false, false]);
  /* a war each declared once, with a peace between: the later declaration started the one there is now */
  const two = (x, y, ends) => warMine({ wars: { b: { t: x } }, ...(ends.mine || {}) }, 'a', { wars: { a: { t: y } }, ...(ends.foe || {}) }, 'b');
  for (const ends of [{ mine: { peace: { b: 7 } } }, { foe: { peace: { a: 7 } } }, { mine: { surr: { b: 7 } } }]) assert.deepEqual([two(5, 9, ends), two(9, 5, ends)], [false, true], JSON.stringify(ends));
  assert.deepEqual([two(5, 9, { mine: { peace: { b: 12 } } }), two(5, 9, { mine: { peace: { b: 3 } } })], [true, true], 'an offer in the war there is, or before both');
  /* another big nation gains nothing from it */
  assert.equal(P.protectWhy(side(900e6, 900), side(20e6, 10), C, NOW), 'people');
});

/* ── what the page asks, and the titles after a battle ── */

test('caPower: the nation’s own index and title, and why neither, either or both may attack the other', async () => {
  const ask = (db, foe) => db.runTransaction(tx => P.powerAnswer(tx, db, { uid: 'nA', foe, reg: REG, parts: OFF, vals: VALS, now: NOW }));
  const db = world({ a: { units: { [TANK]: 150 }, army: 1 }, b: { pop: 90 } });
  assert.deepEqual(await ask(db), { ok: true, power: 155, title: 'standing', sf: 0 });
  assert.equal(get(db, 'caPublic/nA').title, 'standing', 'its title written on the way');
  const v = (await ask(db, 'nB')).vs;
  assert.deepEqual(v, { out: { why: 'power', say: 'Brask is too small to attack: your armed forces are 3 times as strong as its own, or more.' }, in: { why: 'people', say: 'Brask cannot attack you: it has 3 times your people, or more.' },
    spy: { why: 'power', say: 'Brask is too small for hostile missions: your armed forces are 3 times as strong as its own, or more. Gathering intelligence is still possible.' } });
  assert.ok(!/"power":(?!155)/.test(JSON.stringify(await ask(db, 'nB'))), 'never the other one’s index');
  assert.deepEqual((await ask(world(), 'nB')).vs, { out: { why: '' }, in: { why: '' }, spy: { why: '' } });
  const nw = (await ask(world({ a: { pub: { sf: NOW + 5 } } }), 'nB'));
  assert.deepEqual([nw.sf, nw.vs.out.why, nw.vs.out.until, nw.vs.in], [NOW + 5, 'newMe', NOW + 5, { why: 'new', until: NOW + 5, say: 'Brask cannot attack you: your nation is new.' }]);
  await assert.rejects(ask(world(), 'nZ'), e => code(e) === 'ca_pow_gone');
  await assert.rejects(P.caPowerOp(db, null, {}), e => e.code === 'unauthenticated');
  for (const d of ['nA', 'npc-3', 'a/b', 7]) await assert.rejects(P.caPowerOp(db, { uid: 'nA' }, { d }), e => code(e) === 'ca_pow_bad', String(d));
  /* every reason has both its sentences, and its code for a refused declaration */
  assert.deepEqual(Object.keys(P.PROTECT_THEM), Object.keys(P.PROTECT_WHY)); assert.deepEqual(Object.keys(P.DECLARE_CODE), [...Object.keys(P.PROTECT_WHY), 'leaveMe', 'leave'], 'leave has its own words (test/ca-leave.test.mjs)');
  assert.deepEqual(P.protectWords({ ...VALS, 'protect.base': 1, 'protect.size': 7.5, 'protect.people': 2.5, 'bases.popFor': [12500000] }), { people: '2.5', power: '3', base: '1 day', size: '7.5 days', open: '12.5 million' });
});

test('after a battle the resolver works both titles out again', async () => {
  const { privateKey: key } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const big = n => ({ units: { [TANK]: n }, div: { d1: division(1, [slot(TANK, n)]) }, army: 0.1 });
  const db = world({ a: { ...big(101), pub: { title: 'standing' } }, b: { ...big(100), pub: { title: 'standing' } }, more: { ...BASE, 'caForces/nB/bas/b1': { reg: REG, c: H[4], lv: 1, at: 1 } } });
  setWar(db, 'nA', 'nB', NOW - DAY);
  const m = await depart(db), r = await R.resolveRegion(db, REG, { now: m.end, by: 'test', parts: OFF, conf: { v: 1, vals: { ...VALS, 'loss.lose': [0.2, 0.2], 'loss.win': [0.01, 0.01] } }, dice: () => 0.999, key });
  assert.equal(r.ev.find(e => e.k === 'arrive').r.win, false, JSON.stringify(r.ev)); /* the border patrols looked at it first (#856) */
  const u = get(db, 'caLedger/nA').u[TANK][1];
  assert.ok(u.b - u.l < 99, JSON.stringify(u));
  assert.equal(get(db, 'caPublic/nA').title, 'militia', 'the loser, below 100 now');
  assert.ok(['standing', 'militia'].includes(get(db, 'caPublic/nB').title));
});

/* ── the page: game/parts/js/2026-12-22-ca-power.js and game/lazy/capower.js, on stand-ins ── */

const J = x => JSON.parse(JSON.stringify(x)), tick = () => new Promise(r => setTimeout(r, 3));
const cutPart = (file, a, b) => { const s = read('game/parts/js/' + file), i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
function page({ on = true, pop = 20, foePop = 20, title = '', foeTitle = '', answer = () => ({ ok: true, power: 155, title: 'standing', sf: 0 }), nation = {}, view = 'nation', ready = false } = {}) {
  const P = { asked: [], commits: [], toasts: [], drawn: 0, declared: [], later: [] };
  const S = { db: {}, uid: 'me', mode: 'world', view, nation: { name: 'Ardent', pop, wars: {}, peace: {}, gw: { foe: 4 }, s: { happy: 50 }, log: [], ...nation }, warMsg: '' };
  const foe = { id: 'foe', n: { name: 'Brask & Co', pop: foePop } };
  const box = { S, REG: { id: REG }, OBS: null, PV: null, LZ_API: {}, NATION_SECTIONS: [], CAB: { sum: new Map([['me', { title }], ['foe', { title: foeTitle }]]) }, CDV: { head: null }, caHere: () => on, casReady: () => ready === true,
    caCfg: k => VALS[k], popNow: n => n.pop, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), fmtPopShort: m => m + ' million', fmtPop: m => (m * 1e6).toLocaleString('en-US'), fmtDate: t => 'd' + t, peaceWhen: t => 'time ' + t,
    nvTag: (t, f, k) => Object.assign(f, { nvt: t, nvk: k }), factbook: () => '<dl><div><dt>Army</dt><dd><button>10 brigades</button></dd></div><div><dt>Alliance</dt><dd>None</dd></div></dl>',
    warWith: id => ({ war: !!S.nation.wars[id] }), findNation: id => (id === 'foe' ? foe : id === 'npc-1' ? { id, npc: true, n: { name: 'Computer' } } : null), clone: J, toast: t => P.toasts.push(t),
    warControls: x => (S.confirmWar === x.id ? '<div class="war-box"><div class="row"><button class="btn danger solid" data-act="war-declare" data-id="foe">Declare war</button></div></div>' : '<div class="row"><button data-act="war-ask">Declare war…</button></div>'),
    declareWar: id => { const n = J(S.nation); P.declared.push(id); delete n.peace[id]; n.wars[id] = { t: 777 }; n.gw[id] -= 15; n.s.happy--; n.log.unshift({ t: 777, k: 'war', a: id }); box.commit(n); }, commit: n => { P.commits.push(n); S.nation = n; },
    render: () => { P.drawn++; }, updateMapPanel: () => { P.drawn++; }, redrawMaps: () => {}, lzWait: () => 'Loading', Date, Map, Set, Math, Number, Object, Array, JSON, String, Promise, console,
    /* a wait of seconds is kept in P.later for the test to run */
    setTimeout: (f, ms) => { if (ms >= 1000) P.later.push({ f, ms }); else setTimeout(f, ms); },
    window: { claude: { use: async () => ({ request: async q => { P.asked.push(J(q)); return answer(q); } }) } } };
  box.lzMod = n => (P.mod = P.mod || (vm.runInContext(read('game/lazy/' + n + '.js'), box), box.window.EdictumLazy[n](box.LZ_API[n]())));
  vm.createContext(box);
  vm.runInContext("const actClone=v=>v===undefined?undefined:clone(v);const ACT_SKIP=new Set(['pop','stock','updatedAt']);" + cutPart('0410-state-storage.js', 'const actKey=', '/* read at the start of commit(n)') + read('game/parts/js/2026-12-22-ca-power.js')
    + '\nthis.CPW=CPW;this.cpwTitle=cpwTitle;this.cpwRefused=cpwRefused;this.CPW_TITLES=CPW_TITLES;', box);
  return Object.assign(P, { S, box, foe, card: () => box.NATION_SECTIONS.map(f => f({ id: 'me', me: true, n: S.nation }, NOW)).join('') });
}

test('the page: the 10M lock, then the title and the index its own player alone is told', async () => {
  const L = page({ pop: 7.4 }), lock = L.card();
  assert.match(lock, /<section class="section cpw cpw-lock" data-ca="ca1"/); assert.match(lock, /Opens at 10M/); assert.match(lock, /width:74\.0%/); assert.match(lock, /7,400,000 of 10 million people/);
  assert.doesNotMatch(lock, /Militia|Index/);
  const P0 = page({ title: 'militia' });
  assert.match(P0.card(), /<p class="cpw-t">Militia<\/p>[\s\S]*Counting your armed forces…/, 'the title is known before the answer');
  await tick();
  assert.deepEqual(P0.asked, [{ op: 'caPower' }]); assert.equal(P0.drawn, 1);
  const h = P0.card();
  assert.match(h, /<p class="cpw-t">Standing Army<\/p><p class="cpw-ix"><b>155<\/b> Military Power Index <span class="hint">Only you see this number\.<\/span>/);
  assert.match(h, /width:36\.7%/, 'on the way from 100 to 250'); assert.match(h, /Regional Power from 250\./); assert.match(h, /<li class="on" aria-current="true"><span>Standing Army<\/span><small>from 100<\/small>/);
  assert.match(h, /With 3 times a nation’s people, or armed forces 3 times as strong/);
  await tick(); assert.equal(P0.asked.length, 1, 'asked once');
  P0.box.CPW.at -= 700000; P0.card(); await tick(); assert.equal(P0.asked.length, 2, 'and again after ten minutes');
  const N = page({ answer: () => ({ ok: true, power: 24, title: 'militia', sf: NOW + 5 }) }); N.card(); await tick();
  assert.match(N.card(), new RegExp(`Your nation is new\\.</b> Until time ${NOW + 5} no player can declare war on you, and you can declare none on them\\.`));
  const T = page({ answer: () => ({ ok: true, power: 99999, title: 'hyper', sf: 0 }) }); T.card(); await tick(); assert.match(T.card(), /There is no higher title\./);
  const E = page({ answer: () => { throw new Error('off'); } }); E.card(); await tick(); assert.match(E.card(), /could not be fetched just now/); await tick(); assert.equal(E.asked.length, 1, 'not hammered');
});
test('the page: a failed answer is asked again after half a minute by itself, for as long as its page is open', async () => {
  let down = true;
  const E = page({ answer: () => { if (down) throw new Error('off'); return { ok: true, power: 155, title: 'standing', sf: 0 }; } });
  E.card(); await tick(); assert.equal(E.asked.length, 1); assert.deepEqual(E.later.map(x => x.ms), [30500]);
  E.later.shift().f(); await tick(); assert.equal(E.asked.length, 2, 'with nothing drawn in between'); assert.equal(E.later.length, 1, 'and once more, as it failed again');
  E.S.view = 'map'; E.later[0].f(); await tick(); assert.equal(E.asked.length, 2, 'not once the player has left the page');
  E.S.view = 'nation'; down = false; E.later.shift().f(); await tick(); assert.equal(E.asked.length, 3); assert.match(E.card(), /<b>155<\/b> Military Power Index/); assert.equal(E.later.length, 0, 'an answer ends it');
  const L = page({ answer: () => { throw new Error('off'); } }); L.card(); await tick(); L.box.CPW.err = 0; L.later[0].f(); await tick(); assert.equal(L.asked.length, 1, 'nor when an answer came since');
});

test('the page: every player’s factbook has its title, a computer nation’s once it has its army (#810), and nothing at all while ca1 is off', async () => {
  const P0 = page({ foeTitle: 'great' }), fb = (n, id) => P0.box.factbook(n, NOW, true, id);
  assert.match(fb(P0.foe.n, 'foe'), /10 brigades<\/button><\/dd><\/div><div class="cpw-fb" data-ca="ca1"><dt>Military power<\/dt><dd>Great Power<\/dd><\/div><div><dt>Alliance/);
  assert.match(fb({ name: 'New' }, 'nobody'), /<dd>Militia<\/dd>/, 'no summary yet: a Militia');
  P0.box.CAB.sum.set('foe', { title: '__proto__' }); assert.match(fb(P0.foe.n, 'foe'), /<dd>Militia<\/dd>/);
  assert.doesNotMatch(fb({ npc: true }, 'npc-1'), /Military power/);
  P0.box.CAB.sum.set('npc-1', { title: 'regional' }); assert.match(fb({ ...P0.foe.n, npc: true }, 'npc-1'), /<dd>Regional Power<\/dd>/);
  assert.deepEqual(J(P0.box.CPW_TITLES), Object.fromEntries(F.CA_TITLES.map(t => [t.k, t.n])), 'the server’s titles');
  const D = page({ on: false, foeTitle: 'great' });
  assert.equal(D.card(), ''); assert.doesNotMatch(D.box.factbook(D.foe.n, NOW, true, 'foe'), /Military power/);
  assert.equal(D.box.warControls(D.foe), '<div class="row"><button data-act="war-ask">Declare war…</button></div>');
  D.box.declareWar('foe'); assert.deepEqual(D.declared, ['foe'], 'a war is declared as it is today'); await tick(); assert.equal(D.asked.length, 0);
});

test('the page: the war box says who is too small to attack, and what declaring gives up', async () => {
  const vs = (out, inn) => () => ({ ok: true, power: 5, title: 'militia', sf: 0, vs: { out, in: inn } });
  const no = page({ view: 'visit', answer: vs({ why: 'power', say: 'Brask & Co is too small to attack: because.' }, { why: '' }) });
  assert.match(no.box.warControls(no.foe), /data-act="war-ask"/, 'until the server has answered'); await tick();
  assert.deepEqual(no.asked, [{ op: 'caPower', d: 'foe' }]); assert.equal(no.drawn, 1);
  assert.equal(no.box.warControls(no.foe), '<div class="war-box calm cpw-box" data-ca="ca1"><p>Brask &amp; Co is too small to attack: because.</p></div>');
  const nw = page({ answer: vs({ why: 'new', say: 'It is new.', until: 99 }, { why: 'newMe', say: 'It cannot attack you.' }) }); nw.box.warControls(nw.foe); await tick();
  assert.match(nw.box.warControls(nw.foe), /<p>It is new\.<\/p><p class="hint">Until time 99\.<\/p><p class="cpw-in">It cannot attack you\.<\/p>/);
  const big = page({ answer: vs({ why: '' }, { why: 'people', say: 'Brask cannot attack you: size.' }) }); big.box.warControls(big.foe); await tick();
  assert.match(big.box.warControls(big.foe), /cpw-safe"><p class="cpw-in">Brask cannot attack you: size\.<\/p><\/div><div class="row"><button data-act="war-ask"/);
  big.S.confirmWar = 'foe';
  assert.match(big.box.warControls(big.foe), /Brask cannot attack you: size\. Declare this war and you give that up for as long as it lasts: it may then attack you\.<\/p><div class="row"><button class="btn danger solid" data-act="war-declare"/);
  const eq = page({ answer: vs({ why: '' }, { why: '' }) }), h = eq.box.warControls(eq.foe); await tick(); assert.equal(eq.box.warControls(eq.foe), h, 'equals: as it always was');
  big.box.warControls({ id: 'npc-1', npc: true, n: { name: 'Computer' } }); await tick(); assert.equal(big.asked.length, 1, 'a computer nation is never asked about');
});

test('the page: a declaration waits for the server’s word; one the save is refused for is taken back whole', async () => {
  const vs = (out, inn = { why: '' }) => () => ({ ok: true, power: 5, title: 'militia', sf: 0, vs: { out, in: inn } });
  const no = page({ answer: vs({ why: 'people', say: 'Too small.' }) }); no.S.confirmWar = 'foe'; await no.box.declareWar('foe');
  assert.deepEqual([no.declared, no.toasts, no.S.confirmWar], [[], ['Too small.'], null]);
  const off = page({ answer: () => { throw new Error('x'); } }); await off.box.declareWar('foe'); assert.deepEqual([off.declared, off.toasts], [[], ['That war could not be checked just now. Try again in a moment.']]);
  const npc = page(); npc.box.declareWar('npc-1'); assert.deepEqual([npc.declared, npc.asked], [['npc-1'], []]);
  const ok = page({ nation: { peace: { foe: 5 } }, answer: vs({ why: '' }) }), was = J(ok.S.nation); await ok.box.declareWar('foe');
  assert.deepEqual(ok.declared, ['foe']); assert.ok(ok.S.nation.wars.foe);
  /* meanwhile the player did something else too */
  ok.S.nation = { ...J(ok.S.nation), motto: 'On', log: [{ t: 800, k: 'flag' }, ...ok.S.nation.log] };
  assert.equal(ok.box.cpwRefused({ code: 'save_conflict' }), false); assert.equal(ok.box.cpwRefused({ code: 'ca_war_small', details: { d: 'other' } }), false);
  assert.equal(ok.box.cpwRefused({ code: 'ca_war_small', message: 'Brask is too small to attack.', details: { d: 'foe' } }), true);
  assert.deepEqual(J(ok.S.nation), { ...was, motto: 'On', log: [{ t: 800, k: 'flag' }] }, 'its peace, goodwill and people as before; the other change kept');
  assert.equal(ok.toasts.at(-1), 'Brask is too small to attack.');
  assert.equal(ok.box.cpwRefused({ code: 'ca_war_small', details: { d: 'foe' } }), false, 'once');
  /* declared before the page was loaded again: the war goes, and the peace before it comes back */
  const old = page({ nation: { wars: { foe: { t: 9 } }, wh: [{ w: 'foe', a: 1, b: 3 }], log: [{ t: 9, k: 'war', a: 'foe' }] } });
  assert.equal(old.box.cpwRefused({ code: 'ca_war_new', details: { d: 'foe' } }), true);
  assert.deepEqual(J([old.S.nation.wars, old.S.nation.peace, old.S.nation.log]), [{}, { foe: 3 }, []]);
  /* a casus belli between the two that is ready (#840): weighed when it was sent, so nothing is asked, and it is taken back as any */
  const cas = page({ ready: true }); assert.match(cas.box.warControls(cas.foe), /data-act="war-ask"/); cas.box.declareWar('foe'); await tick(); assert.deepEqual([cas.declared, cas.asked], [['foe'], []]);
  assert.equal(cas.box.cpwRefused({ code: 'ca_war_casus', message: 'Send one first.', details: { d: 'foe' } }), true); assert.deepEqual(J(cas.S.nation.wars), {});
  /* everywhere, the update or not: a nation that has left the region or is gone, the recruits' pact, more than ten in one save. Until
     28 December 2026 each of these refused every later save, whatever was in it */
  for (const code of ['invalid_opponent', 'rc_pact', 'war_many']) { const g = page({ nation: { wars: { foe: { t: 9 } }, log: [{ t: 9, k: 'war', a: 'foe' }] } });
    assert.equal(g.box.cpwRefused({ code, message: 'No war.', details: { d: 'foe' } }), true, code); assert.deepEqual(J([g.S.nation.wars, g.S.nation.log]), [{}, []], code); assert.equal(g.box.cpwRefused({ code, details: { d: 'foe' } }), false, 'once'); }
  assert.match(read('game/parts/js/0410-state-storage.js'), /cpwRefused\(e\)\)\{saveFailed=false;saveError='';remoteDirty=true;publishSync\(\);return;\}/, 'writeRemote asks it, and sends the save again');
});

/* ── dark, and the documents ── */

test('dark: a ca1 op, the declarations private, and the docs say what is where', async () => {
  assert.ok(CA_OPS.ca1.includes('caPower')); assert.equal(caPartOf('caPower'), 'ca1');
  await assert.rejects(world().runTransaction(tx => P.powerAnswer(tx, world(), { uid: 'nA', reg: 'meridian', parts: OFF, vals: VALS, now: NOW })), e => code(e) === 'ca_off');
  const civic = read('functions/civic.js');
  assert.match(civic, /&& !isPowerOp\(op\) &&/); assert.match(civic, /if \(isPowerOp\(d\.op\)\) return caPowerOp\(db, req\.auth, d\);/); assert.match(civic, /isPowerOp\(op\) \? \[\['cpw:' \+ uid, 30, 1 \/ 3\]\]/, 'rate-limited');
  /* the declaration is judged with the save's reads, before its first write */
  const save = civic.slice(civic.indexOf('async function settleSave('), civic.indexOf('const result = { j: JSON.stringify(n)'));
  assert.ok(save.indexOf('await casusWars(tx') > 0 && save.indexOf('await grownRead(tx') > save.indexOf('await nameFree(tx') && save.indexOf('tx.set(') > save.indexOf('casusWarNote(tx'), 'reads, then writes');
  assert.equal(F.FORCE_KINDS.dec, 'declarations');
  for (const k of Object.values(P.PROTECT_CFG)) { const e = SCHEMA.entries[k]; assert.deepEqual([e.part, e.issue], ['ca1', 839], k); }
  const doc = read('docs/ca-power.md');
  for (const s of ['#839', 'functions/ca-power.js', 'caPower', 'protect.people', 'protect.power', 'protect.base', 'protect.size', 'power.titles', 'ca_war_small', 'ca_war_new', 'ca_mar_small', 'ca_mar_new', 'caForces/{uid}/dec', 'test/ca-power-e2e.mjs'])
    assert.ok(doc.includes(s), 'docs/ca-power.md names ' + s);
});
