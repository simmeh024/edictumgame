// The starter division every newly founded base comes with (#820; docs/ca-bases.md; functions/ca-starter.js, in the
// founding's transaction, functions/ca-bases.js baseFound). On a fake Firestore, these tests check:
//   - a base founded comes with its division: the two tier I models at the nation's marks, Green, grade I, a Colonel, in
//     the army record the server writes; sealed in the army ledger with the founding, the chain holding;
//   - one for each base founded, numbered on, the rest of the army record kept, units waiting from Muster Day in the
//     reserve of the first base; never paid for, and never given twice: a payment used again, a founding refused;
//   - at the division limit, or where a base may hold none, the units wait in its reserve; past the manpower pool they
//     still come;
//   - none for the base Muster Day gives, none for a base raised a level, none when the config gives no units;
//   - its Military Power title counts it at once;
//   - dark: refused in a real region while Citadel Ares 1 is off, with nothing written.
// On the emulators, through the callable: test/ca-bases-store.test.mjs. In a browser: test/ca-base-e2e.mjs.
//   node --test test/ca-starter.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDb } from './ca-fake-db.mjs';
import * as B from '../functions/ca-bases.js';
import * as St from '../functions/ca-starter.js';
import * as D from '../functions/ca-div-core.js';
import * as De from '../functions/ca-designs.js';
import * as L from '../functions/ca-ledger.js';
import * as M from '../functions/ca-muster-day.js';
import * as R from '../functions/ca-resolver.js';
import { MUSTER_SHOPS } from '../functions/ca-muster.js';
import { modelOf } from '../functions/ca-models.js';
import { cmdNames } from '../functions/ca-cmd-core.js';
import { orderSoldiers } from '../functions/ca-crew-core.js';
import { DIV_CAT } from '../functions/ca-divisions.js';
import { caPartsOf } from '../functions/ca-gate.js';
import { valueError } from '../functions/ca-config-core.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const code = e => (e && e.details && e.details.code) || (e && e.code);
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', REAL = 'meridian', T0 = 1_800_000_000_000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN };
const RIFLE = 'boltRifle', TANK = 'landship';
const refused = (p, c) => assert.rejects(p, e => code(e) === c || assert.fail(`${c} expected, ${code(e)}: ${e && e.message}`));
/* hexes of a region's land, far apart */
function spots(reg, n) {
  const g = B.regionGrid(reg), land = B.regionLand(reg), out = [];
  for (let c = 0; c < land.length && out.length < n; c++) if (land[c] && out.every(x => B.hexDistIn(x, c, g.cols) >= 6)) out.push(c);
  assert.equal(out.length, n);
  return out;
}
const AT = spots(REG, 6);
/* a nation that may hold six bases: 500 million people and High Command */
const BIG = { pop: 500, popAt: T0, pk: 500, cities: [{ id: 'hq', c: 0, b: [{ k: 'staffhq', d: 1, tr: 2 }] }] };
const nation = (reg, more = {}) => ({ reg, army: 4.8, pop: 500, j: JSON.stringify({ name: 'Ownerland', ...BIG, ...more }) });
const world = (docs = {}, reg = REG) => fakeDb({ 'nations/nA': nation(reg), ...docs });
let paid = 0;
const payId = () => 'cb' + String(++paid).padStart(10, '0');
/* a base founded as the page does it: the price set aside in the saved record, then the op's transaction */
async function found(db, { c = AT[0], k = 'fort', w = 'Ardent', now = T0, reg = REG, parts = OFF, vals = VALS, pay, uid = 'nA' } = {}) {
  const id = pay || payId();
  if (!pay) { const d = db.store.get('nations/' + uid); db.store.set('nations/' + uid, { ...d, j: JSON.stringify({ ...JSON.parse(d.j), cbe: { id, r: { timber: 99999, iron: 99999, goods: 99999 }, t: now } }) }); }
  return db.runTransaction(tx => B.baseFound(tx, db, { uid, reg, parts, cfg: { v: 7, vals }, gap: 3, grid: B.regionGrid(reg), land: B.regionLand(reg), c, k, w, pay: id, now }));
}
const army = db => db.store.get('caForces/nA'), head = db => db.store.get('caLedger/nA');
const count = (db, m, mk = 1) => L.ledgerCount(L.ledgerHead(head(db)), m, mk);
const entries = db => [...db.store.entries()].filter(([k]) => k.startsWith('caLedger/nA/p/')).flatMap(([, d]) => structuredClone(d.e)).sort((a, b) => a.n - b.n);
const bases = db => [...db.store.entries()].filter(([k]) => k.startsWith('caForces/nA/bas/')).map(([k, d]) => ({ id: k.split('/').pop(), ...d }));
const layout = db => D.layoutOf(L.ledgerCounts(L.ledgerHead(head(db))), army(db), bases(db));
const units = l => l.map(s => [s.m, s.x, s.u]);
/* the record holds exactly the ledger's units: none lost, none claimed twice */
function whole(db) {
  const lay = layout(db), held = {};
  for (const s of [...Object.values(lay.divs).flatMap(d => d.s), ...Object.values(lay.rs).flat()]) for (const [mk, c] of Object.entries(s.u)) (held[s.m] = held[s.m] || {})[mk] = (held[s.m][mk] || 0) + c;
  assert.deepEqual(held, L.ledgerCounts(L.ledgerHead(head(db)))); assert.deepEqual(lay.loose, {});
  assert.deepEqual(L.ledgerVerify(head(db), entries(db)), { ok: true }, 'the chain holds');
}

test('a base founded comes with its division: 20 Bolt-action rifles and 10 Landships, Green, grade I, a Colonel; written and sealed by the server', async () => {
  const db = world(), r = await found(db), id = r.base.id, div = r.starter.div;
  assert.deepEqual([VALS[St.STARTER_CFG], St.STARTER_MODELS], [[20, 10], [RIFLE, TANK]]);
  assert.deepEqual(r.starter, { div, units: [{ m: RIFLE, mk: 1, c: 20 }, { m: TANK, mk: 1, c: 10 }] }); assert.ok(div);
  const A = army(db), x = A.div[div];
  assert.deepEqual(Object.keys(A.div), [div]); assert.deepEqual([A.rs, A.rv, A.reg, A.t], [{}, 1, REG, T0]);
  assert.deepEqual([x.b, x.n, x.at, x.c.r, x.c.t, x.c.m, x.rd, x.g], [id, 1, T0, 5, T0, 0, undefined, undefined], 'the 1st Division at the new base, a Colonel, as drawn up (no readiness kept: grade I)');
  assert.match(x.c.nm, /^[A-Z]\S+ [A-Z]\S+/);
  assert.deepEqual(x.s, [{ m: RIFLE, x: 0, pk: 20, u: { 1: 20 }, wc: 0 }, { m: TANK, x: 0, pk: 10, u: { 1: 10 }, wc: 0 }], 'a battalion each, Green');
  assert.deepEqual(entries(db).map(e => [e.k, e.x || e.m, e.v ?? e.c, e.mk, e.r, e.o]), [['base', id, 1, undefined, undefined, 'caBase'], ['build', RIFLE, 20, 1, id, 'caBase'], ['build', TANK, 10, 1, id, 'caBase'], ['div', div, 'form', undefined, undefined, 'caBase']]);
  assert.equal(r.sealed, 4); whole(db);
  /* the base's price is the config's: nothing more is asked for the units */
  assert.deepEqual(r.base.p, B.basePrice(VALS, 1)); assert.equal('starter' in bases(db)[0], false);
  /* the type of the page: infantry and tanks together */
  assert.ok(orderSoldiers(VALS, DIV_CAT, { [RIFLE]: 20, [TANK]: 10 }) <= VALS['bb.room'][0], 'its soldiers fit the first Barracks block');
});

test('its units are built at the marks the nation’s designs have now', async () => {
  const mk2 = De.designNext(De.blueprintOf(TANK), 0, { sb: 0.01 }), db = world({ 'caForces/nA/des/landship': { ...mk2, reg: REG } }), r = await found(db);
  assert.deepEqual(r.starter.units.map(u => u.mk), [1, 2]); assert.deepEqual([count(db, RIFLE, 1), count(db, TANK, 1), count(db, TANK, 2)], [20, 0, 10]);
  assert.deepEqual(units(army(db).div[r.starter.div].s)[1], [TANK, 0, { 2: 10 }]); whole(db);
});

test('one with every base founded, numbered on; the rest of the army record is kept', async () => {
  const db = world(), a = await found(db);
  db.store.set('caForces/nA', { ...army(db), bm: { [a.base.id]: 80 }, kd: { n: 5, t: T0, h: 9 }, mu: { t: 1 }, rs: {}, div: { [a.starter.div]: { ...army(db).div[a.starter.div], rd: { gr: 3, p: 2, t: T0 }, n: 4 } } });
  const before = army(db).div[a.starter.div], b = await found(db, { c: AT[1], w: 'Marrow', now: T0 + 5 });
  const A = army(db);
  assert.deepEqual([A.rv, A.bm, A.kd, A.mu], [2, { [a.base.id]: 80 }, { n: 5, t: T0, h: 9 }, { t: 1 }]);
  assert.deepEqual(A.div[a.starter.div], before, 'the first as it was'); assert.deepEqual([A.div[b.starter.div].n, A.div[b.starter.div].b], [5, b.base.id], 'the next number after its highest');
  assert.equal(new Set(cmdNames(A.div)).size, 2, 'two commanders, two names');
  assert.deepEqual([count(db, RIFLE), count(db, TANK)], [40, 20]); whole(db);
});

test('never given twice: a payment used again, a name taken, a place refused: nothing is written', async () => {
  const db = world(), pay = payId(), d = db.store.get('nations/nA');
  db.store.set('nations/nA', { ...d, j: JSON.stringify({ ...JSON.parse(d.j), cbe: { id: pay, r: { timber: 9999, iron: 9999, goods: 9999 }, t: T0 } }) });
  await found(db, { pay });
  const was = structuredClone([...db.store.entries()]);
  await refused(found(db, { pay, c: AT[1], w: 'Marrow' }), 'ca_base_spent'); await refused(found(db, { pay, c: AT[0], w: 'Marrow' }), 'ca_base_taken'); await refused(found(db, { pay, c: AT[1] }), 'ca_base_name');
  await refused(found(db, { pay: payId(), c: AT[1], w: 'Marrow' }), 'ca_base_unpaid');
  assert.deepEqual([...db.store.entries()], was); assert.deepEqual([count(db, RIFLE), count(db, TANK)], [20, 10]);
});

test('no room for one more division: the units wait in the new base’s reserve', async () => {
  const many = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ['D' + i, { b: 'old', n: i + 1, at: i, s: [] }]));
  const old = { reg: REG, c: AT[5], at: 1, lv: 5, k: 'fort', w: 'Onyx', nm: 'Fort Onyx', p: {}, n: 1, pay: 'cbOld0000001' };
  const db = world({ 'caForces/nA': { div: many(D.DIVS_MAX), rs: {}, rv: 9, reg: REG }, 'caForces/nA/bas/old': old }), r = await found(db);
  assert.equal(r.starter.div, ''); assert.equal(Object.keys(army(db).div).length, D.DIVS_MAX);
  assert.deepEqual(units(army(db).rs[r.base.id]), [[RIFLE, 0, { 1: 20 }], [TANK, 0, { 1: 10 }]]); assert.deepEqual(entries(db).map(e => e.k), ['base', 'build', 'build'], 'no division formed');
  whole(db);
  /* one place left: a division */
  const one = world({ 'caForces/nA': { div: many(D.DIVS_MAX - 1), rs: {}, rv: 9, reg: REG }, 'caForces/nA/bas/old': old }), x = await found(one);
  assert.equal(army(one).div[x.starter.div].n, D.DIVS_MAX);
  /* a config where a base holds none, or a battalion no unit: the reserve too */
  for (const more of [{ 'bases.level.divisions': [0, 0, 0, 0, 0] }, { 'bases.level.divisions': null }, { 'battalion.max': null }]) {
    const z = world(), y = await found(z, { vals: { ...VALS, ...more } });
    assert.deepEqual([y.starter.div, army(z).div, units(army(z).rs[y.base.id]).length], ['', {}, 2], JSON.stringify(more)); whole(z);
  }
  /* more than a battalion holds: more battalions, then the reserve */
  const big = world(), g = await found(big, { vals: { ...VALS, 'starter.units': [100, 100] } });
  assert.deepEqual(units(army(big).div[g.starter.div].s).map(s => Object.values(s[2])[0]), [60, 40, 40, 40]); assert.deepEqual(units(army(big).rs[g.base.id]), [[TANK, 0, { 1: 20 }]]); whole(big);
});

test('past the manpower pool it still comes: a nation of no people to spare has one too', async () => {
  const db = world({ 'nations/nA': { ...nation(REG, { pop: 10.5, pk: 10.5, cities: [] }), pop: 10.5 }, 'caLedger/nA': L.ledgerNext(L.ledgerEmpty(), [{ k: 'build', m: TANK, mk: 1, c: 5000 }], { now: 1, o: 'test' }).head, 'caForces/nA': { div: {}, rs: {}, rv: 1, reg: REG } });
  const r = await found(db); assert.ok(r.starter.div); assert.equal(count(db, RIFLE), 20);
  /* the units that waited for a first base are in its reserve, beside the division */
  assert.deepEqual(units(army(db).rs[r.base.id]), [[TANK, 0, { 1: 5000 }]]);
});

test('Muster Day’s base brings none; the nation’s own first base after it does', async () => {
  const cfg = { ...VALS }, db = world(), r = await M.musterNation(db, 'nA', { reg: REG, row: { base: { c: AT[2], how: 'own' } }, vals: cfg, cv: 7, now: T0 });
  assert.equal(r.divs, 2); const E = entries(db);
  assert.equal(E.filter(e => e.k === 'div').length, 2); assert.equal(E.filter(e => e.k === 'build').reduce((t, e) => t + e.c, 0), r.units, 'the muster’s own units and no more');
  assert.deepEqual([army(db).mu.u, bases(db).length, bases(db)[0].mu], [r.units, 1, true]);
  assert.doesNotMatch(read('functions/ca-muster-day.js'), /ca-starter|starterOf|baseFound/);
  const f = await found(db); assert.deepEqual([f.base.n, army(db).div[f.starter.div].n, Object.keys(army(db).div).length], [1, 3, 3]); assert.ok(army(db).mu); assert.equal(count(db, RIFLE) + count(db, TANK), r.units + 30);
});

test('a base raised a level brings none; nor does a founding when the config gives no units', async () => {
  const db = world(), r = await found(db), id = r.base.id, n = head(db).n;
  db.store.set('caForces/nA/bas/' + id, { ...db.store.get('caForces/nA/bas/' + id), up: { lv: 2, at: T0, end: T0 + 1000, p: {}, pay: 'cbUp00000001', cv: 7 } });
  db.store.set('caDue/up', { reg: REG, k: 'baseUp', at: T0 + 1000, dep: T0, t: 0, u: 'nA', x: id, d: { lv: 2 } });
  const x = await R.resolveRun(db, REG, { now: T0 + 1000, by: 'test', parts: OFF, conf: { v: 7, vals: VALS } });
  assert.deepEqual(x.ev.map(e => [e.k, e.ok]), [['baseUp', true]]); assert.deepEqual(entries(db).slice(n).map(e => e.k), ['base']); assert.equal(count(db, RIFLE), 20);
  const none = world(), y = await found(none, { vals: { ...VALS, 'starter.units': [0, 0] } });
  assert.equal(y.starter, undefined); assert.deepEqual(Object.keys(army(none)).sort(), ['mo', 'reg', 'rv', 't', 'v'], 'no units and no division: only the days of its base’s morale begin (#804)'); assert.deepEqual(entries(none).map(e => e.k), ['base']);
  const rifles = world(), z = await found(rifles, { vals: { ...VALS, 'starter.units': [15, 0] } }); assert.deepEqual(z.starter.units, [{ m: RIFLE, mk: 1, c: 15 }]); whole(rifles);
});

test('its Military Power counts the division at once: the title in the public summary, and nothing of what is in it', async () => {
  const vals = { ...VALS, 'power.titles': [50, 1000, 2000, 3000, 4000] }, db = world(), r = await found(db, { vals }), pub = db.store.get('caPublic/nA');
  assert.equal(pub.title, 'standing', '30 units and a Home Guard of 24: above 50'); assert.deepEqual(pub.bases, [{ id: r.base.id, hex: AT[0], lv: 1, nm: 'Fort Ardent' }]);
  assert.deepEqual(Object.keys(pub).sort(), ['bases', 'reg', 't', 'title', 'v'].concat('sf' in pub ? ['sf'] : []).sort());
  assert.equal((await found(world(), { vals: { ...vals, 'starter.units': [0, 0] } })).ok, true);
  /* a number of strength not set yet: the title it had is kept */
  const kept = world({ 'caPublic/nA': { v: 1, t: 1, reg: REG, bases: [], title: 'regional' } }); await found(kept, { vals: { ...vals, 'battle.tier.base': null } }); assert.equal(kept.store.get('caPublic/nA').title, 'regional');
});

test('dark: refused in a real region while ca1 is off, with nothing written; open there once it is on', async () => {
  const [c] = spots(REAL, 1), db = world({}, REAL), was = [...db.store.keys()];
  await refused(found(db, { reg: REAL, c }), 'ca_off'); assert.deepEqual([...db.store.keys()], was);
  const r = await found(db, { reg: REAL, c, parts: ON }); assert.ok(r.starter.div); assert.equal(army(db).reg, REAL);
});

test('the config: two whole numbers, 20 and 10; the models are the ones every nation holds and Muster Day musters', () => {
  const e = SCHEMA.entries[St.STARTER_CFG];
  assert.deepEqual([e.part, e.type, e.def, e.issue, e.secret], ['ca1', 'ints', [20, 10], 820, undefined]);
  assert.equal(valueError(e, [0, 0]), ''); for (const v of [[20], [20, 10, 5], [-1, 5], [1.5, 2], [101, 0], 20]) assert.notEqual(valueError(e, v), '', JSON.stringify(v));
  assert.deepEqual(St.STARTER_MODELS.map(m => [modelOf(m).workshop, modelOf(m).tier]), MUSTER_SHOPS.map(ws => [ws, 1])); for (const m of St.STARTER_MODELS) assert.ok(De.blueprintOf(m));
  assert.deepEqual([undefined, null, [], [5], ['x', 3], [0, 2]].map(v => St.starterUnits({ [St.STARTER_CFG]: v })), [[], [], [], [{ m: RIFLE, c: 5 }], [{ m: TANK, c: 3 }], [{ m: TANK, c: 2 }]]);
  for (const s of [St.STARTER_CFG, 'ca-starter.js']) assert.ok(read('docs/ca-bases.md').includes(s), 'docs/ca-bases.md names ' + s);
});
