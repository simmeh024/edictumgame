// The 10-minute drill (#805; docs/ca-drills.md; functions/ca-drill-core.js, functions/ca-drill.js; on the page
// game/lazy/cadivs.js, the payment in game/parts/js/2026-12-18-ca-bases.js and the timer in 2026-12-23-ca-refits.js). These tests check:
//   - the Veteran cap: however many drills, no battalion passes Veteran by drilling; Elite and Legendary gain nothing;
//   - the price, by the soldiers who take part; the experience, more with a Training Range; every reason why not;
//   - the op, on a fake Firestore: every refusal, the payment paid once, the record written, the due event added; refused
//     while ca1 is off in a real region;
//   - the resolver: done when its time is up, sealed in the ledger, once; a drill beside a refit in one run;
//   - what a division in a drill cannot do: march, take or give units, disband; and the wait a disbanded one leaves behind;
//   - the page: the price shown is the server's, what the card says at every moment, a drill begun, the food's purse;
//   - the copies current, the config, the gate's registry, the docs.
// In a browser: test/ca-drills-e2e.mjs (npm run test:ca-drills), in the Forbidden Reach.
//   node --test test/ca-drills.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-drill-core.js';
import * as Dr from '../functions/ca-drill.js';
import * as D from '../functions/ca-div-core.js';
import * as Dv from '../functions/ca-divisions.js';
import * as R from '../functions/ca-resolver.js';
import * as L from '../functions/ca-ledger.js';
import * as W from '../functions/ca-crew-core.js';
import { basePays } from '../functions/ca-base-levels.js';
import { marchDepart, MARCH_START_WHY } from '../functions/ca-march.js';
import { oddsWhy } from '../functions/ca-odds.js';
import { regionMs } from '../functions/forbidden.js';
import { caPartsOf, caPartOf, CA_OPS } from '../functions/ca-gate.js';
import { valueError } from '../functions/ca-config-core.js';
import CFG from '../functions/ca-config.json' with { type: 'json' };
import { current as lazyNow, OUT as LAZY } from '../tools/ca-drill-lazy.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const J = x => JSON.parse(JSON.stringify(x));
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', REAL = 'meridian', Q = 4; /* the Reach's clock */
const MIN = 60000, H = 3600000, T0 = 1_700_000_000_000;
const VALS = Object.fromEntries(Object.entries(CFG.entries).map(([k, e]) => [k, e.def]));
const conf = (more = {}) => ({ v: 7, vals: { ...VALS, ...more } });
const LAND = 'landship', RIF = 'boltRifle', sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const bat = (m, c, x = 0, more = {}) => ({ m, x, pk: c, u: { 1: c }, wc: 0, ...more });
const DRILL = { t: T0, end: T0 + 10 * MIN, xp: 0.05, cv: 7, due: 'due1' };
const BASE = (range, drill) => ({ bb: { ...(range ? { range: { lv: range } } : {}), ...(drill ? { drill: { lv: drill } } : {}) } });

/* ── the rules ── */
test('the Veteran cap: a thousand drills never take a battalion past Veteran, whatever each gives', () => {
  assert.equal(D.EXP_BANDS[C.DR_TOP], 'Veteran');
  for (const gain of [0.001, 0.05, 0.065, 0.3, 1, 5]) {
    let d = { s: [0, 0.4, 1.97, 1.999, 2, 2.4, 3, 4].map(x => bat(RIF, 60, x)) };
    for (let i = 0; i < 1000; i++) {
      const was = d.s.map(s => s.x); d = C.drDone({ ...d, dl: { ...DRILL, xp: gain } }).d;
      d.s.forEach((s, k) => { assert.ok(s.x >= was[k], 'never less'); assert.ok(was[k] >= 2 ? s.x === was[k] : s.x <= 2, `${was[k]} → ${s.x} at ${gain}`); });
      if (gain < 0.05 && i > 50) break;
    }
    if (gain >= 0.05) assert.deepEqual(d.s.map(s => s.x), [2, 2, 2, 2, 2, 2.4, 3, 4]);
  }
  /* and then there is no drill to begin at all */
  const vet = { b: 'b1', s: [bat(RIF, 60, 2), bat(LAND, 40, 3.2)] };
  assert.equal(C.drWhy(VALS, vet, BASE(1), T0, 21 * H), 'ca_dr_top'); assert.deepEqual(C.drTakes(vet), []); assert.match(C.DR_WHY.ca_dr_top, /only real battles teach it more/);
  assert.equal(C.drWhy(VALS, { ...vet, s: [...vet.s, bat(RIF, 1, 1.999)] }, BASE(1), T0, 21 * H), '', 'one battalion below is enough');
  /* the number itself is not the portal's to move */
  assert.ok(!Object.keys(CFG.entries).some(k => k.startsWith('drill.') && /top|cap|max|vet/i.test(k)));
});

test('what a drill gives: a twentieth of a band to those below Veteran with units; the others stand aside', () => {
  const d = { b: 'b1', n: 1, s: [bat(RIF, 60, 0.31), bat(LAND, 40, 2.5), bat(RIF, 0, 0), bat(LAND, 12, 1.98)], dl: DRILL }, before = J(d), r = C.drDone(d);
  assert.deepEqual(r.d.s.map(s => s.x), [0.36, 2.5, 0, 2]); assert.equal(r.n, 2); assert.deepEqual(r.d.dl, { t: T0 }); assert.deepEqual(d, before, 'the one handed in is left alone');
  assert.equal(C.drGain(VALS, BASE(0, 1)), 0.05); assert.equal(C.drGain(VALS, null), 0.05);
  assert.deepEqual([1, 2, 3, 4, 5].map(l => C.drGain(VALS, BASE(l))), VALS['bb.xp'].map(m => Math.round(0.05 * (1 + m) * 1000) / 1000), 'a Training Range adds its share');
  assert.equal(C.drGain({ ...VALS, 'bb.xp': null }, BASE(3)), 0.05); assert.equal(C.drGain(VALS, { bb: { range: { lv: 0 } } }), 0.05, 'one being built adds nothing');
  /* Green to Veteran by drills alone: about forty of them */
  assert.equal(Math.ceil(2 / 0.05), 40);
});

test('the price: food by the soldiers who take part, rounded up, never nothing', () => {
  assert.deepEqual([0, 1, 1000, 1001, 48000].map(n => C.drPrice(VALS, n)), [1, 1, 1, 2, 48].map(food => ({ food })));
  assert.deepEqual(C.drPrice({ 'drill.food': 0.1 }, 30000), { food: 3 }, 'no rounding error adds one');
  const d = { s: [bat(RIF, 60, 0), bat(LAND, 40, 1), bat(LAND, 40, 2)] }, [i1] = VALS['crew.infantry'], [t1] = VALS['crew.tanks'];
  assert.equal(Dr.drillSoldiers(VALS, d), 60 * i1 + 40 * t1, 'the Veterans are not fed');
});

test('every reason why not, in order; the wait counts from the start of the last drill', () => {
  const d = { b: 'b1', s: [bat(RIF, 60)] }, rest = 21 * H, why = (x, b = BASE(1), v = VALS, now = T0) => C.drWhy(v, x, b, now, rest);
  assert.equal(why(d), ''); assert.equal(why(d, BASE(0, 1)), '', 'a Drill Ground does as well');
  assert.equal(why(null), 'ca_dr_none'); assert.equal(why({ ...d, mr: 'm' }), 'ca_dr_away'); assert.equal(why(d, null), 'ca_dr_base');
  assert.equal(why({ ...d, dl: DRILL }), 'ca_dr_on'); assert.equal(why({ ...d, dl: DRILL }, BASE(1), VALS, DRILL.end + 1), 'ca_dr_on', 'until the server has ended it');
  assert.equal(why(d, {}), 'ca_dr_bld'); assert.equal(why(d, { bb: { range: { lv: 0 }, barracks: { lv: 3 } } }), 'ca_dr_bld'); assert.equal(why({ ...d, s: [] }), 'ca_dr_empty'); assert.equal(why({ ...d, s: [bat(RIF, 0)] }), 'ca_dr_empty');
  for (const k of ['drill.minutes', 'drill.food', 'drill.xp', 'drill.rest']) assert.equal(why(d, BASE(1), { ...VALS, [k]: null }), 'ca_dr_cfg', k);
  assert.equal(why(d, BASE(1), { ...VALS, 'drill.rest': 0 }), '', 'no wait at all is a value too');
  const done = { ...d, dl: { t: T0 } }; assert.equal(why(done, BASE(1), VALS, T0 + rest - 1), 'ca_dr_rest'); assert.equal(why(done, BASE(1), VALS, T0 + rest), ''); assert.equal(C.drNext(done, rest), T0 + rest); assert.equal(C.drNext(d, rest), 0);
  assert.deepEqual([C.drMs(VALS), C.drRestMs(VALS)], [10 * MIN, 21 * H]);
  for (const k of Object.keys(C.DR_WHY)) assert.match(k, /^ca_dr_/);
  /* a request */
  const pay = 'cbA1b2C3d4E5'; assert.deepEqual(C.drInput({ op: 'caDrill', rv: 3, d: 'D1', pay, x: 1 }), { rv: 3, d: 'D1', pay });
  for (const q of [null, {}, { rv: -1, d: 'D1', pay }, { rv: 1.5, d: 'D1', pay }, { rv: 1, d: 'D/1', pay }, { rv: 1, d: '__proto__', pay }, { rv: 1, d: 'D1', pay: 'cfA1b2C3d4E5' }, { rv: 1, d: 'D1' }]) assert.equal(C.drInput(q), null, JSON.stringify(q));
});

/* ── a nation as the server holds it ── */
const nationDoc = (reg, more = {}) => ({ reg, j: JSON.stringify({ name: 'Ownerland', ...more }) });
const S0 = [bat(RIF, 60), bat(LAND, 40, 1.97), bat(LAND, 40, 2.6)];
function world({ reg = REG, base = {}, slots = S0, rs = { b1: [bat(LAND, 5)] }, div = {}, divs = {}, army = {}, more = {} } = {}) {
  const units = {}; for (const sl of [...slots, ...Object.values(divs).flatMap(d => d.s), ...Object.values(rs).flat()]) units[sl.m] = (units[sl.m] || 0) + sum(sl.u);
  return fakeDb({
    'nations/nA': nationDoc(reg), 'caLedger/nA': L.ledgerNext(L.ledgerEmpty(), Object.entries(units).filter(([, c]) => c).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: 1, o: 'test' }).head,
    'caForces/nA/bas/b1': { reg, c: 5, at: 1, lv: 2, nm: 'Fort Ardent', pay: 'cbFOUNDED001', ...BASE(1), ...base },
    'caForces/nA': { v: 1, t: 1, reg, rv: 3, bm: { b1: 70 }, div: { D1: { b: 'b1', n: 1, at: 1, rd: { gr: 1, p: 3, t: 1 }, s: J(slots), ...div }, ...J(divs) }, rs: J(rs), ...army }, ...more,
  });
}
const save = (db, more) => { const d = db.store.get('nations/nA'); db.store.set('nations/nA', { ...d, j: JSON.stringify({ ...JSON.parse(d.j), ...more }) }); };
let made = 0; const newPay = () => 'cb' + String(++made).padStart(10, '0');
const army = db => db.store.get('caForces/nA'), bas = db => db.store.get('caForces/nA/bas/b1'), head = db => db.store.get('caLedger/nA');
const dues = db => [...db.store.entries()].filter(([p]) => p.startsWith('caDue/')).map(([p, d]) => ({ id: p.slice(6), ...d }));
const entries = db => [...db.store.entries()].filter(([k]) => k.startsWith('caLedger/nA/p/')).flatMap(([, d]) => J(d.e));
const refused = (p, c) => assert.rejects(p, e => code(e) === c || assert.fail(`${c} expected, ${code(e)}: ${e && e.message}`));
async function drill(db, { d = 'D1', now = T0, reg = REG, parts = OFF, cfg = conf(), pay = { food: 1000 }, id = newPay(), rv } = {}) {
  if (pay) save(db, { cbe: { id, r: pay, t: now } });
  return db.runTransaction(tx => Dr.drillBegin(tx, db, { uid: 'nA', reg, parts, cfg, q: { rv: rv ?? army(db).rv, d, pay: id }, now, dueAdd: R.dueAdd }));
}
const run = (db, now, more = {}) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: conf(), ...more });
const nMin = m => T0 + m * MIN;

test('a drill: paid in food, under way for ten minutes of the region’s own time, sealed when done, and once', async () => {
  const db = world(), id = newPay(), food = Math.ceil((60 * VALS['crew.infantry'][0] + 40 * VALS['crew.tanks'][0]) / 1000), xp = Math.round(0.05 * (1 + VALS['bb.xp'][0]) * 1000) / 1000;
  const a = await drill(db, { id, pay: { food } }), [due] = dues(db), end = T0 + 10 / Q * MIN;
  assert.deepEqual(J(a), { ok: true, rv: 4, id: 'D1', dl: { t: T0, end, xp, cv: 7, due: due.id }, price: { food } });
  assert.deepEqual([due.k, due.u, due.x, due.at, due.reg], ['drillUp', 'nA', 'D1', end, REG]);
  assert.deepEqual(army(db).div.D1.dl, a.dl); assert.deepEqual([army(db).bm, army(db).rs, army(db).div.D1.rd], [{ b1: 70 }, { b1: [bat(LAND, 5)] }, { gr: 1, p: 3, t: 1 }], 'the rest of the record is kept');
  assert.deepEqual(bas(db).rdp, [id]); assert.ok(basePays(bas(db)).includes(id), 'the page sees it spent'); assert.equal(bas(db).lv, 2); assert.equal(entries(db).length, 0, 'nothing learned yet');
  /* not before its time */
  assert.equal((await run(db, end - 1)).n, 0);
  const r = await run(db, end); assert.deepEqual(r.ev.map(e => [e.k, e.ok, e.r]), [['drillUp', true, { x: xp, n: 2 }]]);
  assert.deepEqual(army(db).div.D1.s.map(s => s.x), [xp, 2, 2.6], 'the rifles gain it, the first tanks stop at Veteran, the Elite-bound learn nothing'); assert.deepEqual(army(db).div.D1.dl, { t: T0 }); assert.equal(army(db).rv, 5);
  assert.deepEqual(entries(db).map(e => [e.k, e.x, e.v, e.o]), [['drill', 'D1', Math.round(xp * 1000), 'drillUp']]); assert.equal(L.ledgerCount(L.ledgerHead(head(db)), RIF, 1), 60, 'no unit made or lost');
  assert.equal(dues(db).length, 0); assert.equal((await run(db, end + H)).n, 0);
  /* the next one after its rest, on the region's clock */
  const next = T0 + 21 * H / Q; await refused(drill(db, { now: next - 1 }), 'ca_dr_rest'); assert.equal((await drill(db, { now: next })).ok, true);
});

test('refused: unpaid, short, spent already, an old page, and every reason of the rules; nothing is written then', async () => {
  const db = world(), before = J([...db.store.entries()].filter(([p]) => p !== 'nations/nA')), id = newPay();
  await refused(drill(db, { pay: null }), 'ca_dr_unpaid'); await refused(drill(db, { pay: { food: 55 } }), 'ca_dr_unpaid'); await refused(drill(db, { pay: { iron: 1000 } }), 'ca_dr_unpaid');
  save(db, { cbe: { id: newPay(), r: { food: 1000 }, t: 1 } }); await refused(drill(db, { id, pay: null }), 'ca_dr_unpaid');
  await refused(drill(db, { rv: 2 }), 'ca_dr_stale'); await refused(drill(db, { d: 'D9' }), 'ca_dr_none');
  await refused(drill(db, { id: 'cbFOUNDED001' }), 'ca_dr_spent'); await refused(drill(db, { cfg: conf({ 'drill.food': null }) }), 'ca_dr_cfg');
  assert.deepEqual(J([...db.store.entries()].filter(([p]) => p !== 'nations/nA')), before);
  await refused(drill(world({ base: { bb: {} } })), 'ca_dr_bld'); await refused(drill(world({ div: { mr: 'm1' } })), 'ca_dr_away'); await refused(drill(world({ div: { b: '' } })), 'ca_dr_base');
  await refused(drill(world({ slots: [bat(RIF, 60, 2)] })), 'ca_dr_top'); await refused(drill(world({ slots: [] })), 'ca_dr_empty'); await refused(drill(fakeDb({}), { pay: null, rv: 0 }), 'ca_dr_nation');
  await drill(db, { id }); await refused(drill(db), 'ca_dr_on');
  /* one payment, one drill: the same id again, for another division */
  const two = world({ divs: { D2: { b: 'b1', n: 2, at: 1, s: [bat(RIF, 30)] } } }); await drill(two, { id }); await refused(drill(two, { id, d: 'D2' }), 'ca_dr_spent'); assert.equal((await drill(two, { d: 'D2' })).ok, true); assert.equal(bas(two).rdp.length, 2);
});

test('the sealed record alone counts: units the ledger does not hold are neither fed nor taught', async () => {
  const db = world({ slots: [bat(RIF, 60)] }), d = army(db); d.div.D1.s[0] = bat(RIF, 60, 0, { u: { 1: 500 }, pk: 500 });
  assert.deepEqual((await drill(db)).price, { food: Math.ceil(60 * VALS['crew.infantry'][0] / 1000) });
});

test('what is fixed when it begins, and what a battle leaves of it', async () => {
  /* another level of the range and other numbers meanwhile: this drill gives what it said */
  const db = world(); const a = await drill(db); db.store.set('caForces/nA/bas/b1', { ...bas(db), bb: { range: { lv: 5 } } });
  await run(db, nMin(9), { conf: conf({ 'drill.xp': 1 }) }); assert.equal(army(db).div.D1.s[0].x, a.dl.xp);
  /* battalions lost meanwhile: those still there learn, and with none left the drill just ends */
  const lost = world({ rs: {} }); await drill(lost); const A = army(lost); lost.store.set('caForces/nA', { ...A, div: { D1: { ...A.div.D1, s: [A.div.D1.s[0]] } } }); await run(lost, nMin(9)); assert.ok(army(lost).div.D1.s[0].x > 0);
  const none = world(); await drill(none); none.store.set('caForces/nA', { ...army(none), div: { D1: { ...army(none).div.D1, s: [] } } }); const r = await run(none, nMin(9)); assert.deepEqual(r.ev[0].r.n, 0); assert.equal(entries(none).length, 0, 'nothing to seal'); assert.deepEqual(army(none).div.D1.dl, { t: T0 });
  /* a division gone, a drill broken off, or another drill's event: refused, nothing changed */
  for (const f of [x => { delete x.div.D1; }, x => { x.div.D1.dl = { t: T0 }; }, x => { x.div.D1.dl = { ...x.div.D1.dl, due: 'other' }; }]) { const w = world(); await drill(w); const x = J(army(w)); f(x); w.store.set('caForces/nA', x); const v = await run(w, nMin(9)); assert.deepEqual(v.ev.map(e => [e.ok, e.why]), [[false, 'ca_dr_due']]); assert.equal(entries(w).length, 0); }
});

test('two divisions’ drills in one late run share one ledger and one army record', async () => {
  const db = world({ divs: { D2: { b: 'b1', n: 2, at: 1, s: [bat(RIF, 30, 0.5)] } } }); await drill(db); await drill(db, { d: 'D2', now: T0 + 1000 });
  const r = await run(db, nMin(60)); assert.deepEqual(r.ev.map(e => e.ok), [true, true]); assert.deepEqual([army(db).div.D1.dl, army(db).div.D2.dl], [{ t: T0 }, { t: T0 + 1000 }]); assert.ok(army(db).div.D1.s[0].x > 0 && army(db).div.D2.s[0].x > 0.5); assert.equal(entries(db).length, 2);
});

test('in a drill: no march, no units in or out, no disbanding; free again when it is done', async () => {
  const b1 = [{ id: 'b1', at: 1, lv: 2 }], lim = { ...Dv.divLimits(VALS, b1), divs: { b1: 3 } }, no = c => e => e.code === c || assert.fail(e.code + ' ' + e.message), db = world({ divs: { D2: { b: 'b1', n: 2, at: 1, s: [bat(RIF, 30)] } } }); await drill(db);
  const lay = () => D.layoutOf(L.ledgerCounts(L.ledgerHead(head(db))), army(db), b1), mv = (from, to, c) => () => D.divMove(lay(), { from, to, u: { 1: c } }, lim), A = { d: 'D1', i: 0 };
  assert.throws(mv(A, { b: 'b1' }, 5), no('ca_div_drill')); assert.throws(mv({ b: 'b1', i: 0 }, { d: 'D1' }, 5), no('ca_div_drill')); assert.throws(mv({ d: 'D2', i: 0 }, A, 5), no('ca_div_drill')); assert.throws(mv({ d: 'D1', i: 1 }, { d: 'D2' }, 5), no('ca_div_drill'));
  assert.throws(() => D.divDisband(lay(), { d: 'D1' }), no('ca_div_drill')); assert.match(D.DIV_WHY.ca_div_drill, /in a drill/); assert.equal(D.inDrill(lay().divs.D1), true); assert.equal(D.inDrill(lay().divs.D2), false);
  assert.equal(mv({ d: 'D2', i: 0 }, { b: 'b1' }, 5)().divs.D1.dl.due, dues(db)[0].id, 'another’s change keeps it'); assert.deepEqual(D.layoutRecord(lay()).div.D1.dl, army(db).div.D1.dl);
  assert.equal(D.divDeliver(lay(), { b: 'b1', d: 'D1', m: RIF, mk: 1, c: 3 }, lim).L.divs.D1.dl.due, dues(db)[0].id, 'units built still come in');
  const go = () => db.runTransaction(tx => marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(), q: { rv: army(db).rv, d: 'D1', h: [5, 6], g: 'oo', e: {} }, now: nMin(9) }));
  await refused(go(), 'ca_mar_drill'); assert.match(MARCH_START_WHY.ca_mar_drill, /in a drill/); assert.match(oddsWhy('ca_mar_drill'), /in a drill/);
  await run(db, nMin(9)); await assert.rejects(go(), e => code(e) !== 'ca_mar_drill'); D.divDisband(lay(), { d: 'D1' });
  /* one that is not well formed is no drill; the last one's time stays */
  for (const [dl, out] of [[{ t: 5, end: 9, xp: 0.1, due: 'x' }, { t: 5, end: 9, xp: 0.1, cv: 0, due: 'x' }], [{ t: 5, end: 'x', xp: 0.1, due: 'x' }, { t: 5 }], [{ t: 5, end: 9, xp: -1, due: 'x' }, { t: 5 }], [{ t: 5, end: 9, xp: 0.1 }, { t: 5 }], [{ end: 9 }, null], ['x', null], [undefined, null]]) assert.deepEqual(D.dlKept(dl), out);
});

test('disbanding is no way round the rest: the next division formed takes the wait over', () => {
  assert.equal(C.drLeft({}, { dl: { t: 5 } }), 5); assert.equal(C.drLeft({ dlx: 9 }, { dl: { t: 5 } }), 9); assert.equal(C.drLeft({ dlx: 9 }, null), 9); assert.equal(C.drLeft({}, {}), null); assert.equal(C.drLeft({ dlx: 'x' }, null), null);
  const lim = { cat: Dv.DIV_CAT, slots: 4, cap: { infantry: 60, tanks: 40, artillery: 30, ships: 1, planes: 1 }, divs: { b1: 3 } }, lay = { bases: ['b1'], home: 'b1', divs: {}, rs: { b1: [bat(RIF, 60)] } };
  const F = D.divForm(lay, { b: 'b1', take: [{ i: 0, u: { 1: 60 } }], id: 'D5', at: T0, dl: { t: T0 - 5 } }, lim).divs.D5; assert.deepEqual(F.dl, { t: T0 - 5 }); assert.equal(C.drWhy(VALS, F, BASE(1), T0, 21 * H), 'ca_dr_rest');
  const src = read('functions/ca-divisions.js'); assert.match(src, /let dlx = drLeft\(army, op === 'caDivDisband' \? was\.divs\[req\.d\] : null\);\n\s+if \(dlx && dlx \+ regionMs\(reg, drRestMs\(cfg\.vals\)\) <= now\) dlx = null;/); assert.match(src, /\.\.\.\(dlx \? \{ dlx \} : \{\}\)/);
});

/* ── the page: the divisions' lazy page and the refits' part on stand-ins for the game ── */
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '’').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim(), tick = () => new Promise(r => setImmediate(r));
function page(db, { stock = { food: 900 }, cfg = {}, acts = true, answer, now = T0, bare = false } = {}) {
  const V = { ...VALS, ...cfg }, g = { T: now, toasts: [], sent: [], paid: [], mods: {}, renders: 0, resolves: 0, seen: [] }, date = { now: () => g.T };
  const lazy = (n, G) => { const b = { window: { claude: { use: async () => ({ request: async q => { g.sent.push(J(q)); return serve(q); } }) } }, Date: date, crypto: webcrypto, document: { getElementById: () => null } }; vm.createContext(b); vm.runInContext(read(`game/lazy/${n}.js`), b); return b.window.EdictumLazy[n](G); };
  const serve = q => (answer ? answer(q) : db.runTransaction(tx => Dr.drillBegin(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(cfg), q: C.drInput(q), now: g.T, dueAdd: R.dueAdd })));
  const G = { S: { view: 'cities', nation: { name: 'Ownerland', stock } }, CDV: { army: null, head: null, key: 'k', busy: false, msg: '', ui: {} }, CAB: { busy: false }, CAB_LV: ['', 'Outpost', 'Camp'], esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), render: () => { g.renders++; }, toast: t => g.toasts.push(t), caCfg: k => V[k],
    cabMine: () => [{ ...J(bas(db)), id: 'b1' }], cabActs: () => acts, cabLack: p => Object.keys(p).filter(k => (stock[k] || 0) < p[k]).map(k => p[k] - (stock[k] || 0) + ' ' + k), cabCost: p => Object.entries(p).map(([k, v]) => v + ' ' + k).join(', '), fmtWait: ms => Math.round(ms / 6000) / 10 + ' min', regMs: ms => ms / Q, lzMod: n => g.mods[n] || null,
    cabPaid: async (price, ask, say, fail) => { const id = newPay(); g.paid.push(J(price)); save(db, { cbe: { id, r: J(price), t: g.T } }); let r = null; await ask(async q => { try { r = await serve({ ...q, pay: id }); g.sent.push(J({ ...q, pay: id })); } catch (e) { say(e.message); } }); void fail; return r; } };
  for (const n of ['cadivcore', ...(bare ? [] : ['cadrillcore']), 'cacrewcore']) g.mods[n] = lazy(n, {});
  g.sync = () => { G.CDV.army = J(army(db)); G.CDV.head = J(head(db)); }; g.sync(); g.ui = lazy('cadivs', G); g.CDV = G.CDV; g.CAB = G.CAB; g.see = () => text(g.ui.section()); g.html = () => g.ui.section();
  g.press = async d => { g.ui.on({ type: 'click', preventDefault() {} }, { dataset: d, tagName: 'BUTTON', closest: () => null }); for (let i = 0; i < 8; i++) await tick(); };
  return g;
}

test('the page’s copy of the rules is the server’s own, and the price shown is the price charged', async () => {
  assert.equal(read(LAZY), lazyNow(), `${LAZY} is not current: run node tools/ca-drill-lazy.mjs`);
  let seed = 805; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (let i = 0; i < 30; i++) {
    const slots = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => { const t = rnd() < 0.5; return bat(t ? LAND : RIF, 1 + Math.floor(rnd() * (t ? 40 : 60)), Math.floor(rnd() * 3500) / 1000); }), db = world({ slots, base: BASE(Math.floor(rnd() * 6), 1) }), g = page(db, { stock: { food: 1e6 } });
    if (slots.every(s => s.x >= 2)) { assert.match(g.see(), /Every battalion is Veteran or better/); continue; }
    const shown = g.see(), food = Number(shown.match(/Start a drill (\d+) food/)[1]), gain = Number(shown.match(/gains ([\d.]+)% of the way/)[1]);
    await g.press({ cdv: 'drill', id: 'D1' }); assert.deepEqual(g.paid, [{ food }]); assert.equal(g.sent.length, 1); const dl = army(db).div.D1.dl; assert.ok(dl && dl.due, g.CDV.msg); assert.equal(Math.round(dl.xp * 1000) / 10, gain);
  }
});

test('the card at every moment: the offer, no building, no food, under way, resting, all Veteran; nothing where it does not belong', async () => {
  const db = world(), g = page(db), t = g.see();
  assert.match(t, /Drill Training takes 2\.5 min\. Every battalion below Veteran gains 5\.5% of the way to its next rank, the Training Range’s 10% extra included\. 1 battalion stands aside: only battles teach it more\. Start a drill 56 food/);
  assert.match(g.html(), /<button type="button" class="btn small" data-cdv="drill" data-id="D1">Start a drill<\/button>/); assert.match(g.html(), /data-cdv="dis"/);
  await g.press({ cdv: 'drill', id: 'D1' });
  assert.deepEqual(g.toasts, ['The 1st Division is in a drill: done in 2.5 min.']); assert.equal(g.CDV.army.rv, 4); assert.equal(g.CDV.busy || g.CAB.busy, false);
  /* under way: the card says so, before the record is read again and after */
  for (const s of [() => {}, g.sync]) { s(); assert.match(g.see(), /Drill Under way Done in 2\.5 min\. Every battalion below Veteran gains 5\.5% of the way to its next rank\. Until then the division cannot march or change its battalions\. It defends as usual\./); const h = g.html(); assert.doesNotMatch(h, /Start a drill/); assert.doesNotMatch(h, /data-cdv="dis"/, 'no Disband'); assert.equal((h.match(/data-cdv="mv"/g) || []).length, 1, 'Move for the reserve alone'); }
  g.CDV.ui = { mv: { b: 'b1', i: 0 } }; assert.doesNotMatch(g.see(), /Into the 1st Division|Join the 1st Division/); g.CDV.ui = {};
  g.T = nMin(3); assert.match(g.see(), /Drill Finishing… Every battalion/);
  await run(db, g.T); g.sync(); assert.match(g.see(), /Start a drill 56 food|Start a drill 48 food/); assert.match(g.see(), /It has drilled already\. The next drill can start in 312 min\./); assert.match(g.html(), /data-cdv="drill" data-id="D1" disabled/); assert.match(g.html(), /data-cdv="dis"/, 'free again');
  g.sent.length = 0; await g.press({ cdv: 'drill', id: 'D1' }); assert.deepEqual([g.sent.length, g.CDV.msg], [0, C.DR_WHY.ca_dr_rest]);
  const see = (w, o) => page(world(w), o).see();
  assert.match(see({ base: { bb: {} } }), /Start a drill 56 food A drill needs a Training Range or a Drill Ground at the division’s base\./); assert.match(see({ base: { bb: { drill: { lv: 1 } } } }), /gains 5% of the way to its next rank\. 1 battalion/);
  assert.match(see({}, { stock: { food: 50 } }), /Start a drill 56 food You need 6 food more\./); assert.match(see({ slots: [bat(RIF, 60, 2)] }), /Drill Every battalion is Veteran or better: only real battles teach it more\./);
  for (const [w, o] of [[{ div: { mr: 'm' } }, {}], [{}, { acts: false }], [{}, { cfg: { 'drill.xp': null } }], [{}, { bare: true }]]) assert.doesNotMatch(see(w, { ...o, }), /Start a drill/);
  /* the server refused: its words, and nothing kept */
  const no = page(world(), { answer: () => { throw new Error(C.DR_WHY.ca_dr_stale); } }); await no.press({ cdv: 'drill', id: 'D1' }); assert.equal(no.CDV.msg, C.DR_WHY.ca_dr_stale); assert.equal(no.CDV.army.div.D1.dl, undefined); assert.equal(no.CDV.busy || no.CAB.busy, false);
});

test('the food’s purse: set aside with the materials’, given back, and never more than the stock holds', () => {
  const src = read('game/parts/js/2026-12-18-ca-bases.js'); assert.match(src, /const CAB_STK=Object\.freeze\(\['food',\.\.\.CAB_RES\]\),CAB_SET=Object\.freeze\(\[\.\.\.CAB_STK,'gold'\]\);/);
  assert.match(src, /cabPayClean[\s\S]{0,400}for\(const k of CAB_SET\)/); assert.equal((src.match(/for\(const k of CAB_STK\)if\(/g) || []).length, 2, 'taken from the stock, and back into it'); assert.match(src, /!\(r\.base\|\|r\.rd\|\|r\.al\|\|r\.dl\|\|r\.ask\)/, 'an answer with a drill settles the payment');
});

test('the timer: a drill’s end is asked for at once, with the refits’', async () => {
  const part = read('game/parts/js/2026-12-23-ca-refits.js'); assert.match(part, /for\(const r of crfAll\(\)\.concat\(crfDrills\(\)\)\)soon=/); assert.match(part, /LZ_API\.cadrillcore=\(\)=>\(\{\}\);/);
  const box = { CDV: { army: { div: { a: { dl: DRILL }, b: { dl: { t: 5 } }, c: {}, d: null } } } }; vm.runInNewContext(part.match(/^const crfDrills=.*$/m)[0] + ';this.f=crfDrills;', box); assert.deepEqual(J(box.f()), [{ s: DRILL.end, ms: 0 }]); box.CDV.army = null; assert.deepEqual(J(box.f()), []);
});

/* ── the gate, the config, the docs ── */
test('dark: a ca1 op, refused in a real region while the switch is off, on the region’s own clock when it is on', async () => {
  assert.ok(CA_OPS.ca1.includes('caDrill')); assert.equal(caPartOf('caDrill'), 'ca1'); assert.match(read('game/parts/js/0190-regions-after-load.js'), /'caRefitKeep','caDrill','caCasus'/);
  const dark = world({ reg: REAL }), was = J([...dark.store.entries()].filter(([p]) => p !== 'nations/nA')); await refused(drill(dark, { reg: REAL }), 'ca_off'); assert.deepEqual(J([...dark.store.entries()].filter(([p]) => p !== 'nations/nA')), was, 'nothing written');
  const on = world({ reg: REAL }), a = await drill(on, { reg: REAL, parts: ON }); assert.equal(a.dl.end - T0, 10 * MIN); assert.equal(regionMs(REAL, 1), 1);
  const G = read('functions/civic.js'), gate = G.indexOf('await caGateOp(getFirestore(), req.auth, op);'), op = G.indexOf('if (isDrillOp(d.op)) return caDrillOp(db, req.auth, d);'); assert.ok(gate > 0 && op > gate, 'the gate comes first'); assert.match(G, /\['cdr:' \+ uid, 12, 1 \/ 5\]/);
  assert.ok(Dr.isDrillOp('caDrill') && !Dr.isDrillOp('caReadyUp')); await assert.rejects(Dr.caDrillOp(world(), null, {}), e => e.code === 'unauthenticated'); await refused(Dr.caDrillOp(world(), { uid: 'nA' }, { rv: 1 }), 'ca_dr_bad');
  assert.equal(R.RES_KINDS.drillUp, Dr.DRILL_UP_DUE); assert.deepEqual(J(L.LEDGER_KINDS.drill), { type: 'record', n: 'drill' }); assert.doesNotMatch(read('functions/ca-drill.js'), /^import .*ca-(resolver|bases)\.js/m, 'no circle of imports');
});

test('the config: ten minutes, and three numbers the portal can move', () => {
  const E = CFG.entries; assert.deepEqual(['drill.minutes', 'drill.food', 'drill.xp', 'drill.rest'].map(k => E[k].def), [10, 1, 0.05, 21]);
  for (const k of ['drill.minutes', 'drill.food', 'drill.xp', 'drill.rest']) { assert.equal(E[k].part, 'ca1'); assert.equal(E[k].issue, 805); assert.equal(valueError(E[k], E[k].def), ''); }
  for (const k of Dr.DRILL_KEYS) assert.ok(k in E, k); assert.ok(W.CREW_KEYS.every(k => k in E));
});

test('the docs: the rules, the op and every refusal, the record, the ledger, the due event', () => {
  const doc = read('docs/ca-drills.md'); for (const s of ['caDrill', 'drillUp', 'DRILL_UP_DUE', 'rdp', 'dlx', 'ca_mar_drill', 'ca_div_drill', ...C.DR_KEYS, ...Object.keys(C.DR_WHY)]) assert.ok(doc.includes(s), 'docs/ca-drills.md names ' + s);
  for (const [f, s] of [['ca-resolver', 'drillUp'], ['ca-ledger', 'ca-drills.md'], ['ca-forces', 'ca-drills.md'], ['ca-divisions', 'ca_div_drill'], ['ca-marches', 'ca_mar_drill'], ['ca-base-buildings', 'ca-drills.md'], ['ca-readiness', 'ca-drills.md'], ['ca-plan', 'ca-drills.md'], ['ca-sieges', 'ca-drills.md'], ['ca-losses', 'ca-drills.md'], ['game-source', 'cadrillcore'], ['citadel-ares-spec', 'drill.rest']]) assert.ok(read(`docs/${f}.md`).includes(s), `docs/${f}.md has ${s}`);
});
