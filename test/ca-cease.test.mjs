// Ceasefires, and what a peace does in the field (#845; docs/ca-ceasefires.md; ideas 448 and 457 in the private design
// document). These tests check:
//   - the rules: what each side may ask when, how long an offer and a notice last, and a siege's and a war's clocks stopped;
//   - a ceasefire is offered, countered, taken, refused, taken back and ended early, sealed in both armies' ledgers, an act sent
//     twice counting once;
//   - as it begins, the marches of the two against each other are called back whole; no other march is; nothing sets out between
//     them while it holds, and a battle that fell before it is fought however late the run; a warning of one goes with it;
//   - sieges stand still, of a base and of today's game, and come back with the notice;
//   - a peace, however it was made: marches back, sieges lifted, divisions home from the other's land, land that passed kept;
//   - the gate: nothing in a real region while the part is off, and the referee asks before every attack, siege and landing.
// On the emulators: test/ca-casus-store.test.mjs; in a browser: test/ca-wars-e2e.mjs; the page: test/ca-cease-page.test.mjs.
//   node --test test/ca-cease.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as E from '../functions/ca-cease-core.js';
import * as A from '../functions/ca-cease.js';
import * as W from '../functions/ca-war-core.js';
import * as D from '../functions/ca-war-due.js';
import * as B from '../functions/ca-war.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as SC from '../functions/ca-siege-core.js';
import { SIEGE_MAX, csgLive, csgReady, siegeReady, siegeStands } from '../functions/war-rules.js';
import { CA_GROUPS, CA_OPS, caPartsOf, caLvOf } from '../functions/ca-gate.js';
import { ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const refused = (p, c, f) => assert.rejects(p, e => (assert.equal(code(e), c, e.message), f && f(e.details), true));
const OFF = caPartsOf(null), LV = caLvOf(null), REG = 'forbidden', HOUR = 3600000, DAY = 24 * HOUR, T0 = 1_700_000_000_000, NOW = T0 + 10 * DAY;
/* made-up numbers: how long a ceasefire lasts at the most and an offer stands have no public value */
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'battle.dig': 0.3, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5, 'cease.max': 5, 'cease.offer': 20 };
const CONF = { v: 9, vals: VALS }, fr = ms => regionMs(REG, ms), S = E.ceaseSpans(VALS, fr), SP = W.warSpans(VALS, fr);
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });

/* a line of land on the Reach's own map: A's base on L[0], B's on L[6] and L[12], C's on L[13] */
const M = MS.regionMap(REG), N = M.cols * M.rows;
const L = (() => {
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (dist.get(c) === 14) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
  }
  throw new Error('no line of land');
})();
const HEX = L[6], RIFLE = 'boltRifle', TANK = 'landship', PAIR = 'caWars/nA~nB';
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const at = (...uids) => Object.fromEntries(uids.map(u => [u, { t: T0, g: 'c' }]));
const base = (c, lv, nm) => ({ reg: REG, c, k: 'fort', w: nm, nm: 'Fort ' + nm, lv, at: 0, n: 1, pay: 'cbAAAAAAAAAA' });
/* A at war with B and with C, B with C; the server keeps the war of A and B, which A demands the land of L[8] in */
async function world({ aDivs, bDivs = {}, more = {}, war = true, warC = false } = {}) {
  const side = (u, nm, wars, divs, b, us) => ({ ['nations/' + u]: { reg: REG, j: JSON.stringify({ pop: 20, name: nm, founded: T0 - DAY, wars }), army: 1 }, ['caLedger/' + u]: ledger(us), ['caForces/' + u]: { div: divs, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, [`caForces/${u}/bas/b1`]: b, ['caPublic/' + u]: { v: 1, t: 1, reg: REG, bases: [] } });
  const db = fakeDb({ ...side('nA', 'Ardent', at('nB', 'nC'), aDivs || { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]) }, base(L[0], 5, 'Vigil'), { [TANK]: 120 }),
    ...side('nB', 'Brask', at('nC'), bDivs, base(HEX, 5, 'Ardent'), { [RIFLE]: 900 }), ...side('nC', 'Corvin', {}, {}, base(L[13], 5, 'Onyx'), { [TANK]: 300 }), ...more });
  if (war) await begin(db, 'nA', 'nB', 'nA~nB', 'cbAAAAAAAAAA');
  if (warC) await begin(db, 'nA', 'nC', 'nA~nC', 'cbCCCCCCCCCC');
  return db;
}
const names = { nA: 'Ardent', nB: 'Brask', nC: 'Corvin', 'npc-x': 'Exland' };
const begin = (db, u, d, p, id) => db.runTransaction(async tx => B.warBegin(tx, db, { c: { id, reg: REG, p, u, un: names[u], d, dn: names[d], m: [{ k: 'hex', c: [L[8]] }], r: 'border', a: NOW + 30 * DAY, at: NOW - HOUR }, t: NOW - HOUR, reg: REG, vals: VALS, now: NOW - HOUR, add: e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: NOW - HOUR, ...e }), drop: () => {} }));
const get = (db, p) => db.store.get(p), war = (db, p = PAIR) => get(db, p), mar = (db, id, u = 'nA') => get(db, `caForces/${u}/mar/${id}`), army = (db, u = 'nA') => get(db, 'caForces/' + u), hold = (db, c = HEX) => get(db, `caHex/${REG}_${c}`);
const dues = (db, k) => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && d.k === k).map(([p, d]) => ({ id: p.slice(6), ...d }));
const seals = (db, u, k = 'cease') => [...db.store].filter(([p]) => p.startsWith(`caLedger/${u}/`)).flatMap(([, d]) => d.e || []).filter(e => e.k === k).map(e => [e.x, e.v]);
const act = (db, uid, a, now, more = {}) => db.runTransaction(tx => A.ceaseAct(tx, db, { uid, reg: REG, parts: OFF, vals: VALS, q: E.ceaseInput({ d: uid === 'nA' ? 'nB' : 'nA', a, ...more }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const run = async (db, now, conf = CONF) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, lv: LV, dice: () => 0, key: KEY }); for (const e of r.ev) if (e.why && e.why.length > 24) throw new Error(e.k + ': ' + e.why); return r; };
const depart = (db, h, g, { u = 'nA', d = 'd1', foe = 'nB', now = NOW } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: u, reg: REG, parts: OFF, cfg: CONF, now, q: MS.marchInput({ rv: army(db, u).rv, d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
/* a ceasefire of n days between A and B, offered at t and taken a minute later; carried out unless told not to */
async function cease(db, t, { n = 2, by = 'nA', go = true } = {}) {
  await act(db, by, 'offer', t, { n });
  const r = await act(db, by === 'nA' ? 'nB' : 'nA', 'take', t + 60000, { t });
  if (go) await run(db, t + 60000);
  return r.war.cf;
}
const OUT = L.slice(0, 7), OUTG = 'ooooooe';
const besieged = async o => { const db = await world(o), r = await depart(db, OUT, OUTG); await run(db, r.end); assert.ok(hold(db).sg, 'besieged'); return { db, id: r.id, end: r.end, g: hold(db).sg }; };

/* ── the rules ── */
test('its spans follow the region’s clock, and none can be offered while a number is missing', () => {
  assert.deepEqual(S, { k: 12 * HOUR / 4, o: 20 * HOUR / 4, max: 5 }); assert.equal(SCHEMA.entries['cease.notice'].def, 12, 'as the issue says');
  for (const k of ['cease.max', 'cease.offer']) { assert.equal(E.ceaseSpans({ ...VALS, [k]: null }, fr), null); assert.equal('def' in SCHEMA.entries[k], false, k + ' is the portal’s'); assert.match(SCHEMA.entries[k].label, /while unset/); }
  assert.deepEqual(Object.values(E.CEASE_CFG).sort(), Object.keys(SCHEMA.entries).filter(k => k.startsWith('cease.')).sort());
  assert.deepEqual(E.ceaseInput({ d: 'nB', a: 'offer', n: 3, x: 1 }), { d: 'nB', a: 'offer', n: 3 }); assert.deepEqual(E.ceaseInput({ d: 'nB', a: 'take', t: 5 }), { d: 'nB', a: 'take', t: 5 }); assert.deepEqual(E.ceaseInput({ d: 'nB', a: 'end' }), { d: 'nB', a: 'end' });
  for (const q of [null, [], { d: 'nB' }, { d: 'n B', a: 'end' }, { d: 'nB', a: 'stop' }, { d: 'nB', a: 'offer' }, { d: 'nB', a: 'offer', n: 1.5 }, { d: 'nB', a: 'offer', n: 0 }, { d: 'nB', a: 'take' }, { d: 'nB', a: 'off', t: 'x' }]) assert.equal(E.ceaseInput(q), null, JSON.stringify(q));
});
test('the war’s own clocks stand still in every ceasefire, the week without a battle, the day of holding and the weeks in all', () => {
  const w0 = W.warNew({ id: 'c', reg: REG, p: 'nA~nB', u: 'nA', d: 'nB', m: [], r: '', a: 0 }, [L[8]], NOW, SP), pause = (w, a, x) => W.warSum({ ...w, ...(w.cf ? { pa: [...(w.pa || []), { a: w.cf.at, x: w.cf.x }] } : {}), cf: { at: a, x } });
  assert.deepEqual([w0.x, w0.xl], [NOW + SP.i, NOW + SP.m]);
  const w1 = pause(w0, NOW + HOUR, NOW + 3 * HOUR); assert.deepEqual([w1.x, w1.xw, w1.xl], [NOW + SP.i + 2 * HOUR, 'idle', NOW + SP.m + 2 * HOUR]);
  const w2 = pause(w1, NOW + 5 * HOUR, NOW + 6 * HOUR); assert.deepEqual([w2.x, w2.xl], [NOW + SP.i + 3 * HOUR, NOW + SP.m + 3 * HOUR], 'both of them');
  /* the demanded land taken after the first and held through the second */
  const h = W.warFought(w2, { u: 'nA', t: NOW + 4 * HOUR, c: L[8], took: true }); assert.deepEqual([h.x, h.xw], [NOW + 4 * HOUR + SP.h + HOUR, 'held'], 'the first is no part of it');
  assert.equal(W.warFought(w2, { u: 'nA', t: NOW + 7 * HOUR, c: L[8], took: true }).x, NOW + 7 * HOUR + SP.h, 'nor is one before the land was taken');
  assert.deepEqual(W.warAfter({ cf: { at: 10, x: 20 } }, 0, 10), 10, 'one that begins as the clock runs out does not hold it up'); assert.equal(W.warAfter({ cf: { at: 10, x: 20 } }, 15, 3), 23, 'one it began in');
});
test('a siege stands still as long as the ceasefire holds, and the same one is never counted twice', () => {
  assert.deepEqual(E.ceaseStill({}, { at: 100, x: 400 }), { pz: 300, cp: { a: 100, x: 400 }, by: 300 });
  const g = { pz: 300, cp: { a: 100, x: 400 } }; assert.equal(E.ceaseStill(g, { at: 100, x: 400 }).by, 0); assert.deepEqual(E.ceaseStill(g, { at: 100, x: 250 }), { pz: 150, cp: { a: 100, x: 250 }, by: -150 }, 'ended early');
  assert.deepEqual(E.ceaseStill(g, { at: 900, x: 1000 }), { pz: 400, cp: { a: 900, x: 1000 }, by: 100 }, 'the next one comes on top');
  /* today's sieges of a capital and a city: ready, and gone, as much later (functions/war-rules.js) */
  const s = { st: 'on', t: NOW, ed: 1 }, c = { st: 'on', t: NOW, ms: 1800000, m: 1.5 };
  assert.equal(siegeReady({ ...s, pz: 5000 }, fr) - siegeReady(s, fr), 5000); assert.equal(csgReady({ ...c, pz: 5000 }, fr) - csgReady(c, fr), 5000);
  const end = NOW + fr(SIEGE_MAX); assert.deepEqual([siegeStands(s, end, fr), siegeStands(s, end + 1, fr), siegeStands({ ...s, pz: 5000 }, end + 5000, fr), siegeStands({ ...s, pz: 5000 }, end + 5001, fr)], [true, false, true, false]); assert.equal(csgLive({ ...c, pz: 5000 }, csgReady(c, fr) + fr(DAY) + 5000, fr), true);
  /* the base's own: siegeTag tells the page */
  assert.ok(SC.SIEGE_ENDS.includes('peace'));
});

/* ── offered, answered, ended ── */
test('offered by either side for so many days, replaced, countered, refused, taken back; once none stands, a side makes one in the time an offer stands', async () => {
  const db = await world(); let r = await act(db, 'nA', 'offer', NOW, { n: 3 }); assert.deepEqual(r.war.co, { u: 'nA', n: 3, at: NOW, x: NOW + S.o }); assert.deepEqual(war(db).cq, { nA: NOW }); assert.equal(dues(db, 'halt').length, 0); assert.deepEqual(seals(db, 'nA'), []);
  r = await act(db, 'nA', 'offer', NOW + 5, { n: 3 }); assert.equal(r.dup, true); assert.equal(war(db).co.at, NOW, 'sent twice');
  await refused(act(db, 'nA', 'take', NOW + 5, { t: NOW }), 'ca_cf_none'); await refused(act(db, 'nB', 'take', NOW + 5, { t: NOW - 1 }), 'ca_cf_none'); await refused(act(db, 'nB', 'end', NOW + 5), 'ca_cf_off');
  await refused(act(db, 'nB', 'offer', NOW + 5, { n: 6 }), 'ca_cf_days', d => assert.equal(d.max, 5)); await act(db, 'nB', 'offer', NOW + 6, { n: 5 }); assert.deepEqual([war(db).co.u, war(db).co.n], ['nB', 5], 'its own takes the place of the other’s'); await refused(act(db, 'nB', 'take', NOW + 7, { t: NOW }), 'ca_cf_none');
  r = await act(db, 'nA', 'off', NOW + 8, { t: NOW + 6 }); assert.equal(r.own, undefined); assert.equal(war(db).co, undefined); await refused(act(db, 'nA', 'off', NOW + 9, { t: NOW + 6 }), 'ca_cf_none'); assert.deepEqual(war(db).cr, { u: 'nA', t: NOW + 8 }, 'who refused it, until another is offered');
  await refused(act(db, 'nA', 'offer', NOW + 9, { n: 2 }), 'ca_cf_soon', d => assert.equal(d.until, NOW + S.o)); r = await act(db, 'nA', 'offer', NOW + S.o, { n: 1 }); r = await act(db, 'nA', 'off', NOW + S.o + 1, { t: NOW + S.o }); assert.equal(r.own, true, 'taken back: nobody is told'); assert.equal(war(db).cr, undefined);
  /* too late to take */
  await act(db, 'nB', 'offer', NOW + S.o + 6, { n: 1 }); await refused(act(db, 'nA', 'take', NOW + 2 * S.o + 6, { t: NOW + S.o + 6 }), 'ca_cf_none');
  await refused(db.runTransaction(tx => A.ceaseAct(tx, db, { uid: 'nC', reg: REG, parts: OFF, vals: VALS, q: { d: 'nB', a: 'offer', n: 1 }, now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), 'ca_cf_war', null);
  await refused(db.runTransaction(tx => A.ceaseAct(tx, db, { uid: 'nA', reg: REG, parts: OFF, vals: { ...VALS, 'cease.max': null }, q: { d: 'nB', a: 'offer', n: 1 }, now: NOW + 9 * HOUR, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), 'ca_cf_unset');
});
test('taken: it holds from then for its days, sealed on both sides, and the war’s end moves with it; ended early it holds for the notice', async () => {
  const db = await world(), was = war(db); await act(db, 'nB', 'offer', NOW, { n: 2 }); const T = NOW + 60000, r = await act(db, 'nA', 'take', T, { t: NOW }), len = fr(2 * DAY);
  assert.deepEqual(r.war.cf, { at: T, x: T + len, n: 2, by: 'nB', ok: 'nA', ot: NOW }); let w = war(db); assert.deepEqual([w.co, w.cq, w.x, w.dt, w.xl], [undefined, undefined, was.x + len, was.x + len, was.xl + len]);
  assert.equal(get(db, 'caDue/' + was.due), undefined); assert.equal(get(db, 'caDue/' + w.due).at, w.x); assert.deepEqual([seals(db, 'nA'), seals(db, 'nB')], [[['nB', 1]], [['nA', 1]]]); assert.deepEqual(dues(db, 'halt').map(e => [e.at, e.u, e.d]), [[T, 'nA', { p: 'nA~nB', w: 'cease', at: T }]]);
  assert.equal((await act(db, 'nA', 'take', T + 5, { t: NOW })).dup, true); assert.equal(seals(db, 'nA').length, 1); await refused(act(db, 'nA', 'offer', T + 5, { n: 1 }), 'ca_cf_on', d => assert.equal(d.until, T + len));
  const E0 = T + HOUR; await act(db, 'nB', 'end', E0); w = war(db); assert.deepEqual(w.cf, { at: T, x: E0 + S.k, n: 2, by: 'nB', ok: 'nA', ot: NOW, nb: 'nB', nt: E0, x0: T + len }); assert.deepEqual([w.x, w.dt], [was.x + HOUR + S.k, w.x], 'the war’s end comes back with it');
  assert.deepEqual([seals(db, 'nA'), seals(db, 'nB')], [[['nB', 1], ['nB', 3]], [['nA', 1], ['nA', 2]]]); assert.equal((await act(db, 'nB', 'end', E0 + 5)).dup, true); await refused(act(db, 'nA', 'end', E0 + 5), 'ca_cf_ending');
  assert.equal(E.ceaseOn(w, E0 + S.k - 1), w.cf); assert.equal(E.ceaseOn(w, E0 + S.k), null);
  /* the next one, once it is over: both count */
  const T2 = E0 + S.k + HOUR; await cease(db, T2, { n: 1 }); w = war(db); assert.deepEqual(w.pa, [{ a: T, x: E0 + S.k }]); assert.equal(w.x, was.x + HOUR + S.k + fr(DAY));
  /* with less than the notice left there is none to give */
  await refused(act(db, 'nA', 'end', w.cf.x - S.k), 'ca_cf_ending');
});
test('a peace offered in a ceasefire takes effect as at any time, and the war is looked at then', async () => {
  const db = await world(), w0 = war(db), soon = NOW + HOUR; await db.runTransaction(async tx => D.warSet(tx, db, D.warDue(w0, soon, NOW, e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: NOW, ...e }), id => R.dueDrop(tx, db, id)), NOW));
  await cease(db, NOW); assert.equal(war(db).dt, soon, 'its look stands');
  db.store.set('nations/nB', { ...get(db, 'nations/nB'), j: JSON.stringify({ founded: T0 - DAY, peace: { nA: soon - 5 } }) }); db.store.set('nations/nA', { ...get(db, 'nations/nA'), j: JSON.stringify({ founded: T0 - DAY, wars: at('nB'), peace: { nB: soon - 5 } }) });
  await run(db, soon); assert.equal(war(db).st, 'peace'); assert.equal(war(db).pc.w, 'terms');
});

/* ── in the field ── */
test('as it begins the two sides’ marches against each other turn back whole; one against a third nation and one on its own land go on', async () => {
  const db = await world({ aDivs: { d1: division(1, [slot(TANK, 20)]), d2: division(2, [slot(TANK, 20)]), d3: division(3, [slot(TANK, 20)]) }, bDivs: { d1: division(1, [slot(RIFLE, 90)]) } });
  const a = await depart(db, OUT, OUTG), c = await depart(db, L.slice(0, 5), 'ooooe', { d: 'd2', foe: 'nC' }), mv = await depart(db, L.slice(0, 5), 'ooooo', { d: 'd3' }), b = await depart(db, L.slice(3, 7).reverse(), 'oooe', { u: 'nB', foe: 'nA' });
  assert.deepEqual([army(db).div.d1.rd.p, mar(db, a.id).cs, army(db, 'nB').div.d1.rd.p], [2, true, 2]); const T = NOW + 120000, t = T - 60000; assert.ok(Math.min(a.end, b.end, c.end, mv.end) > T);
  await act(db, 'nA', 'offer', t, { n: 2 }); await act(db, 'nB', 'take', T, { t }); const r = await run(db, T); assert.deepEqual(r.ev.map(e => [e.k, e.r]), [['halt', { w: 'cease', back: 2, home: 0, still: 0 }]]);
  for (const [u, x] of [['nA', a], ['nB', b]]) { const m = mar(db, x.id, u); assert.deepEqual([m.st, m.bk, m.hm, m.cs, m.gv, m.cb], ['back', T, T + (T - NOW), false, 1, 'cease'], u); assert.equal(get(db, 'caDue/' + m.due).at, m.hm); assert.equal(army(db, u).div.d1.rd.p, 3, 'its readiness point whole'); }
  assert.deepEqual([mar(db, c.id).st, mar(db, mv.id).st], ['go', 'go']); assert.equal(dues(db, 'arrive').length, 4, 'one event each');
  /* and home it is home */
  await run(db, T + (T - NOW)); assert.deepEqual([mar(db, a.id).st, army(db).div.d1.mr], ['home', undefined]);
  /* seen again when the ceasefire is ended early: nothing more to call back */
  await act(db, 'nB', 'end', T + HOUR); assert.deepEqual((await run(db, T + HOUR)).ev.filter(e => e.k === 'halt').map(e => e.r), [{ w: 'cease', back: 0, home: 0, still: 0 }]);
});
test('a warning of an attack that is called back goes with it, and so does the next look at one nobody has seen (#856)', async () => {
  const wrn = (db, id) => get(db, `caForces/nB/wrn/${id}`), looks = db => dues(db, 'warn').length, out = async () => { const db = await world(), r = await depart(db, OUT, OUTG); assert.equal(looks(db), 1); return { db, r, look: dues(db, 'warn')[0].at }; };
  const stop = async (db, t) => { await act(db, 'nB', 'offer', t - 5, { n: 2 }); await act(db, 'nA', 'take', t, { t: t - 5 }); return run(db, t); }, gone = (db, r, why) => { assert.deepEqual([mar(db, r.id).st, mar(db, r.id).cb], ['back', why]); assert.deepEqual([wrn(db, r.id), looks(db)], [undefined, 0], why); };
  /* nobody has seen it yet */
  let { db, r, look } = await out(); await stop(db, look - 1000); gone(db, r, 'cease');
  /* seen, and its target warned */
  ({ db, r, look } = await out()); await run(db, look); assert.equal(wrn(db, r.id).l, 1); assert.ok(look + 1000 < r.end); await stop(db, look + 1000); gone(db, r, 'cease');
  /* seen in the very run that calls it back */
  ({ db, r, look } = await out()); assert.deepEqual((await stop(db, look + 1000)).ev.map(e => [e.k, e.ok]), [['warn', true], ['halt', true]]); gone(db, r, 'cease');
  /* and at a peace */
  ({ db, r, look } = await out()); await run(db, look); db.store.set(PAIR, { ...war(db), st: 'peace', pc: { t: look + 1000, w: 'terms' } });
  await db.runTransaction(async tx => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: look + 1000, k: 'halt', at: look + 1000, u: 'nA', d: { p: 'nA~nB', w: 'peace', at: look + 1000 } })); await run(db, look + 1000); gone(db, r, 'peace');
});
test('no march sets out against the other side while it holds: its land, a division of its anywhere, or more of them to a hex held there', async () => {
  const db = await world({ aDivs: { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]) } });
  const r = await depart(db, L.slice(0, 5), 'ooooe'); db.store.set(`caForces/nB/bas/b1`, base(L[12], 5, 'Ardent')); await run(db, r.end); assert.equal(hold(db, L[4]).ps, true); await run(db, r.end + 1);
  /* A holds a hex of B's in the field, its land not passed */
  db.store.set(`caHex/${REG}_${L[4]}`, { ...hold(db, L[4]), ps: false }); const t = r.end + HOUR, cf = await cease(db, t), now = t + 120000;
  await refused(depart(db, OUT, OUTG, { d: 'd2', now }), 'ca_mar_cease', d => assert.deepEqual([d.d, d.until], ['nB', cf.x])); await refused(depart(db, L.slice(0, 5), 'ooooh', { d: 'd2', now }), 'ca_mar_cease');
  /* B may not attack it there either, on its own land though it is */
  db.store.set('caForces/nB', { ...army(db, 'nB'), div: { d1: division(1, [slot(RIFLE, 90)]) } }); await refused(depart(db, L.slice(4, 13).reverse(), 'ooooooooo', { u: 'nB', now }), 'ca_mar_cease');
  assert.equal((await depart(db, L.slice(0, 4), 'oooo', { d: 'd2', now })).ok, true, 'on its own land it may');
  await db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg: REG, parts: OFF, m: r.id, now })); assert.equal(mar(db, r.id).st, 'back', 'and home from where it stands');
  assert.equal((await depart(db, L.slice(4, 13).reverse(), 'ooooooooo', { u: 'nB', now: cf.x })).ok, true, 'over, it may again');
});
test('an attack due before the ceasefire is fought, however late the run; one that still arrives in it stops, its point given back', async () => {
  let db = await world(), r = await depart(db, L.slice(0, 5), 'ooooe'); db.store.set(`caForces/nB/bas/b1`, base(L[12], 5, 'Ardent')); await act(db, 'nA', 'offer', r.end - 50, { n: 2 }); await act(db, 'nB', 'take', r.end + 10, { t: r.end - 50 });
  let v = await run(db, r.end + 60000); assert.deepEqual(v.ev.map(e => [e.k, e.ok]), [['warn', true], ['arrive', true], ['halt', true]]); assert.equal(mar(db, r.id).w, true); assert.equal(hold(db, L[4]).u, 'nA');
  db = await world(); r = await depart(db, L.slice(0, 5), 'ooooe'); await cease(db, NOW + 1000, { go: false }); for (const e of dues(db, 'halt')) db.store.delete('caDue/' + e.id);
  v = await run(db, r.end); assert.deepEqual([mar(db, r.id).st, mar(db, r.id).sc, mar(db, r.id).gv, army(db).div.d1.rd.p], ['stop', 3, 1, 3]);
});
test('a siege of a base stands still: its storm waits for the ceasefire, comes sooner once notice is given, and never in it', async () => {
  const { db, id, end, g } = await besieged(), t = end + HOUR, cf = await cease(db, t, { n: 2 }), len = cf.x - cf.at, now = { ...hold(db).sg };
  assert.equal(now.end, g.end + len); assert.deepEqual([now.pz, now.cp], [len, { a: cf.at, x: cf.x }]); const [e, ...no] = dues(db, 'siege'); assert.deepEqual([no.length, e.id, e.at, e.d], [0, now.due, now.end, { c: HEX, o: 'nB' }]);
  assert.deepEqual(mar(db, id).sg, { nm: g.nm, lv: g.lv, t: g.t, end: now.end, cp: now.cp }); const b = get(db, 'caForces/nB/bas/b1').sg; assert.deepEqual([b.end, b.due, b.cp], [now.end, now.due, now.cp]); assert.equal(mar(db, id).hd, true, 'it stays where it stands');
  /* nothing when it would have come; then notice, and the rest of its hours after it */
  await run(db, g.end); assert.ok(hold(db).sg); const n = cf.at + 2 * HOUR; await act(db, 'nB', 'end', n); await run(db, n); const s = hold(db).sg, late = n + S.k - cf.at; assert.deepEqual([s.end, s.pz], [g.end + late, late]); assert.equal(dues(db, 'siege').length, 1); assert.ok(s.end > n + S.k);
  const v = await run(db, s.end); assert.equal(v.ev.find(x => x.k === 'siege').r.over, 'fell');
  /* a second one comes on top, and a storm that waits for numbers never falls in one */
  const X = await besieged(); let c1 = await cease(X.db, X.end + 1000, { n: 1 }); c1 = c1.x - c1.at; const c2 = await cease(X.db, X.end + 1000 + 7 * HOUR, { n: 1 }); assert.equal(hold(X.db).sg.end, X.g.end + c1 + c2.x - c2.at);
  X.db.store.set(`caHex/${REG}_${HEX}`, { ...hold(X.db), sg: { ...hold(X.db).sg, end: c2.at - 5, cp: { a: 1, x: 1 } } }); await X.db.runTransaction(async tx => R.dueAdd(tx, X.db, { reg: REG, parts: OFF, now: c2.at, k: 'halt', at: c2.at, u: 'nA', d: { p: 'nA~nB', w: 'cease', at: c2.at } })); await run(X.db, c2.at + 5); assert.ok(dues(X.db, 'siege')[0].at >= c2.x);
});
test('a storm due in a ceasefire that nobody moved waits until it is over', async () => {
  const { db, g } = await besieged(); await cease(db, g.end - HOUR, { go: false }); for (const e of dues(db, 'halt')) db.store.delete('caDue/' + e.id);
  const v = await run(db, g.end); assert.equal(v.ev[0].r.still, true); assert.deepEqual(dues(db, 'siege').map(e => e.at), [war(db).cf.x]); assert.equal(hold(db).sg.due, dues(db, 'siege')[0].id);
});
test('a siege of its land by a third nation, and its own of a third, go on', async () => {
  const { db } = await besieged(); db.store.set(`caHex/${REG}_${HEX}`, { ...hold(db), sg: { ...hold(db).sg, o: 'nC' } }); const was = hold(db).sg; await cease(db, NOW + 2 * HOUR); assert.deepEqual(hold(db).sg, was);
});
test('today’s sieges of a capital and of a city stand still between the two, and no other', async () => {
  const s = (a, d, more = {}) => ({ reg: REG, a, d, c: 5, t: NOW - HOUR, st: 'on', ...more }), db = await world({ more: { 'sieges/1': s('nA', 'nB'), 'sieges/2': s('nB', 'nA'), 'sieges/3': s('nC', 'nB'), 'sieges/4': s('nA', 'nB', { st: 'fell' }), 'csieges/1': s('nA', 'nB', { ms: 1800000 }) } });
  const cf = await cease(db, NOW), len = cf.x - cf.at; for (const p of ['sieges/1', 'sieges/2', 'csieges/1']) assert.deepEqual([get(db, p).pz, get(db, p).cp], [len, { a: cf.at, x: cf.x }], p); for (const p of ['sieges/3', 'sieges/4']) assert.equal(get(db, p).pz, undefined, p);
  await act(db, 'nA', 'end', cf.at + 5); await run(db, cf.at + 5); assert.equal(get(db, 'sieges/1').pz, 5 + S.k);
});

/* ── a peace ── */
/* over by the clock, as the resolver ends it, then carried out */
const peace = async db => { const t = war(db).x, r = await run(db, t); assert.equal(r.ev.find(e => e.k === 'war').r.st, 'peace'); assert.deepEqual(dues(db, 'halt').map(e => e.d), [{ p: 'nA~nB', w: 'peace', at: t }]); return { t, v: await run(db, t) }; };
test('at peace a siege is lifted and its divisions go home, marches turn back, and land that passed stays with who holds it', async () => {
  const { db, id } = await besieged({ aDivs: { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]), d3: division(3, [slot(TANK, 20)]) } });
  /* A holds three more hexes of B's: one whose land passed, one that did not with a division on it, and one of C's land it took from B */
  const stand = (n, c, more = {}) => ({ [`caForces/nA/mar/h${n}`]: { reg: REG, div: 'd' + n, b: 'b1', h: [L[0], c], g: 'oe', at: [NOW - HOUR, NOW], dep: NOW - HOUR, end: NOW, st: 'in', k: 'at', to: c, fo: 'nB', pt: 1, w: true, hd: true, ...more } });
  for (const [p, d] of Object.entries({ ...stand(2, L[8]), ...stand(3, L[9]), [`caHex/${REG}_${L[8]}`]: { reg: REG, c: L[8], u: 'nA', d: 'nB', m: 'h2', t: NOW, ps: true }, [`caHex/${REG}_${L[9]}`]: { reg: REG, c: L[9], u: 'nA', d: 'nB', m: 'h3', t: NOW, ps: false } })) db.store.set(p, d);
  const A0 = army(db); db.store.set('caForces/nA', { ...A0, div: { ...A0.div, d2: { ...A0.div.d2, mr: 'h2' }, d3: { ...A0.div.d3, mr: 'h3' } } });
  /* its war keeps on for the test: the siege would have been over long before */
  for (const e of dues(db, 'siege')) db.store.set('caDue/' + e.id, { ...get(db, 'caDue/' + e.id), at: NOW + 90 * DAY }); const { t, v } = await peace(db);
  assert.deepEqual(v.ev.map(e => [e.k, e.r]), [['halt', { w: 'peace', back: 0, home: 2, still: 0 }]]); const m = mar(db, id); assert.deepEqual([m.st, m.bk, m.hd, m.cs, m.sg, m.se, m.cb], ['back', t, false, false, null, { nm: 'Fort Ardent', t, how: 'peace' }, 'peace']); assert.ok(m.hm > t);
  assert.equal(hold(db), undefined); assert.equal(dues(db, 'siege').length, 0); assert.deepEqual(get(db, 'caForces/nB/bas/b1').sl, { by: 'nA', t, how: 'peace' }); assert.equal(get(db, 'caForces/nB/bas/b1').sg, null);
  assert.deepEqual([mar(db, 'h3').st, hold(db, L[9])], ['back', undefined]); assert.deepEqual([mar(db, 'h2').st, hold(db, L[8]).ps], ['in', true], 'its land passed: it stays');
});
test('peace offered with its withdrawal: the divisions on the land it gave back go home as well, and no other’s', async () => {
  const run1 = async (more, w = 'terms') => {
    const db = await world(), A0 = army(db); for (const [n, c] of [[1, L[8]], [2, L[13]]]) db.store.set('caForces/nA/mar/h' + n, { reg: REG, div: 'd' + n, b: 'b1', h: [L[0], c], g: 'oe', at: [NOW - HOUR, NOW], dep: NOW - HOUR, end: NOW, st: 'in', k: 'at', to: c, fo: n === 1 ? 'nB' : 'nC', hd: true });
    db.store.set(`caHex/${REG}_${L[8]}`, { reg: REG, c: L[8], u: 'nA', d: 'nB', m: 'h1', t: NOW, ps: true }); db.store.set(`caHex/${REG}_${L[13]}`, { reg: REG, c: L[13], u: 'nA', d: 'nC', m: 'h2', t: NOW, ps: true });
    db.store.set('caForces/nA', { ...A0, div: { d1: { ...A0.div.d1, mr: 'h1' }, d2: { ...A0.div.d2, mr: 'h2' } } }); db.store.set('nations/nA', { ...get(db, 'nations/nA'), j: JSON.stringify({ founded: T0 - DAY, wars: at('nB', 'nC'), ...more }) });
    db.store.set(PAIR, { ...war(db), st: 'peace', pc: { t: NOW, w } }); await db.runTransaction(async tx => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: NOW, k: 'halt', at: NOW, u: 'nA', d: { p: 'nA~nB', w: 'peace', at: NOW } })); await run(db, NOW);
    return [mar(db, 'h1').st, !!hold(db, L[8]), mar(db, 'h2').st, !!hold(db, L[13])];
  };
  assert.deepEqual(await run1({ peace: { nB: NOW }, pterm: { nB: 'return', nC: 'return' } }), ['back', false, 'in', true]); assert.deepEqual(await run1({ peace: { nB: NOW }, pterm: { nB: 'keep' } }), ['in', true, 'in', true]);
  assert.deepEqual(await run1({ peace: { nB: NOW - 2 * DAY }, pterm: { nB: 'return' } }), ['in', true, 'in', true], 'said in a war before this one');
});
test('at peace the marches of both sides against each other turn back; a hex taken from the other on a third nation’s land is held on', async () => {
  const db = await world({ bDivs: { d1: division(1, [slot(RIFLE, 90)]) } }), x = war(db).x, t0 = x - 60000;
  const a = await depart(db, OUT, OUTG, { now: t0 }), b = await depart(db, L.slice(3, 7).reverse(), 'oooe', { u: 'nB', foe: 'nA', now: t0 });
  db.store.set(`caHex/${REG}_${L[9]}`, { reg: REG, c: L[9], u: 'nA', d: 'nB', lo: 'nC', m: 'h3', t: NOW, ps: false }); db.store.set('caForces/nA/mar/h3', { reg: REG, div: 'd2', b: 'b1', h: [L[0], L[9]], g: 'oe', at: [NOW - HOUR, NOW], dep: NOW, end: NOW, st: 'in', k: 'at', to: L[9], fo: 'nC', hd: true }); db.store.set('caForces/nA', { ...army(db), div: { ...army(db).div, d2: { ...army(db).div.d2, mr: 'h3' } } });
  const { t, v } = await peace(db); assert.deepEqual(v.ev[0].r, { w: 'peace', back: 2, home: 0, still: 0 }); assert.deepEqual([mar(db, a.id).st, mar(db, a.id).gv, mar(db, a.id).cb, mar(db, b.id, 'nB').st], ['back', 1, 'peace', 'back']); assert.equal(mar(db, a.id).hm, t + 60000);
  assert.deepEqual([mar(db, 'h3').st, hold(db, L[9]).u], ['in', 'nA']);
});
test('a ceasefire over by a peace leaves nothing behind: its event finds the war over, and a war begun again is not touched', async () => {
  const db = await world(); await cease(db, NOW, { go: false }); db.store.set(PAIR, { ...war(db), st: 'peace', pc: { t: NOW, w: 'give' } }); assert.equal((await run(db, NOW + 60000)).ev[0].why, 'ca_halt_stale');
  await db.runTransaction(async tx => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: NOW, k: 'halt', at: NOW + 70000, u: 'nA', d: { p: 'nA~nB', w: 'peace', at: NOW } })); db.store.set(PAIR, { ...war(db), st: 'war' }); assert.equal((await run(db, NOW + 70000)).ev[0].why, 'ca_halt_stale');
});
test('every peace the server makes calls the field home, from the one place that makes them', () => {
  const D0 = read('functions/ca-war-due.js'), all = ['functions/ca-casus-settle.js', 'functions/ca-war-due.js'].map(read).join(''); assert.match(D0, /export function warEnded[\s\S]{0,700}add\(\{ k: HALT_KIND,[^\n]*w: 'peace', at: t \}/);
  assert.equal(all.split('warPeace(').length - 1, 1, 'nothing else makes a peace'); assert.deepEqual(Object.keys(W.WAR_ENDS), ['held', 'give', 'idle', 'max', 'terms', 'surr']);
});

/* ── the Forbidden Reach's scenario ── */
test('the Reach’s scenario: a computer nation at war with the tester offers a ceasefire of two days, as often as it is asked', async () => {
  const x = { id: 'npc-x', name: 'Exland' }, db = await world({ war: false }), ask = now => db.runTransaction(tx => A.ceaseFromNpc(tx, db, { x, uid: 'nA', reg: REG, parts: OFF, vals: VALS, now })); assert.deepEqual([(await ask(NOW)).why, /away” first/.test((await ask(NOW)).say)], ['fr_scen_cease', true]);
  await begin(db, 'nA', 'npc-x', 'nA~npc-x', 'cbXXXXXXXXXX'); const W0 = () => war(db, 'caWars/nA~npc-x'); assert.deepEqual(await ask(NOW), { n: 2, x: NOW + S.o }); assert.deepEqual(W0().co, { u: 'npc-x', n: 2, at: NOW, x: NOW + S.o }); assert.equal((await ask(NOW + 5)).again, true);
  const say = (a, now, more = {}) => db.runTransaction(tx => A.ceaseAct(tx, db, { uid: 'nA', reg: REG, parts: OFF, vals: VALS, q: E.ceaseInput({ d: 'npc-x', a, ...more }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })); await say('off', NOW + 6, { t: NOW }); assert.equal((await ask(NOW + 7)).x, NOW + 7 + S.o, 'at once again');
  await say('take', NOW + 8, { t: NOW + 7 }); assert.equal(W0().cf.by, 'npc-x'); assert.deepEqual(seals(db, 'nA'), [['npc-x', 1]]); assert.match((await ask(NOW + 9)).say, /There is a ceasefire/);
});

/* ── told, and the gate ── */
test('each side reads who did what, and for how long', () => {
  const w = { a: 'nA', an: 'Ardent', d: 'nB', dn: 'Brask', co: { u: 'nA', n: 3, x: NOW + 5 * HOUR }, cf: { x: NOW + 3 * HOUR } }, say = (u, a) => { const { title, body } = A.ceaseWords(w, u, a, x => x, NOW); return title + ' | ' + body; };
  assert.equal(say('nA', 'offer'), 'Ardent offers you a ceasefire | Neither of you attacks the other for 3 days, and sieges stand still. Answer within 5 hours, on its page.'); assert.match(say('nB', 'take'), /^Brask takes your ceasefire \| It holds for 3 hours\. Marches/); assert.match(say('nB', 'off'), /^Brask refuses your ceasefire/); assert.match(say('nA', 'end'), /^Ardent ends the ceasefire early \| It holds for 3 hours more\./);
  assert.ok(Object.values(E.CEASE_WHY).every(x => /^[A-Z].*\.$/.test(x))); assert.match(MS.MARCH_START_WHY.ca_mar_cease, /ceasefire/);
});
test('dark: a ca1 op under the Casus belli lever, a real region refused, and the referee asks before every attack, siege and landing', async () => {
  assert.ok(CA_OPS.ca1.includes(A.CEASE_OP)); assert.ok(CA_GROUPS.cb.ops.includes(A.CEASE_OP));
  const db = await world(); await assert.rejects(db.runTransaction(tx => A.ceaseAct(tx, db, { uid: 'nA', reg: 'meridian', parts: OFF, vals: VALS, q: { d: 'nB', a: 'offer', n: 1 }, now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), e => code(e) === 'ca_cf_war', 'no war is read there');
  assert.equal(await D.warRead({ get: () => { throw new Error('read'); } }, db, 'meridian', 'nA', 'nB', OFF), null);
  const X = read('functions/index.js'); assert.equal(X.split('ceaseNo(').length - 1, 4); for (const f of ['battle', 'siege', 'csiege', 'landing']) assert.match(X.slice(X.indexOf(`async function ${f}(`), X.indexOf('\nasync function ', X.indexOf(`async function ${f}(`) + 10)), /still = await pauseNo\(db, [^\n]*?, now\) \|\| ceaseNo\([^\n]*\n(?:[^\n]*\n){0,3}\s*if \(still\) return still;/, f);
  assert.equal(X.split('pauseNo(').length - 1, 4, 'and for a pause of the region’s wars first (#846)');
  assert.match(X, /ceaseNo\(w && w !== d \? await warRead\(tx, db, myReg, w, d\) : cw, now\)/, 'an ally’s attack in a war of its friend’s too'); assert.match(read('functions/civic.js'), /if \(isCeaseOp\(d\.op\)\) return caCeaseOp\(/);
});
