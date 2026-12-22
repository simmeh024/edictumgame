// The five design phases of a new model (#814; docs/ca-phases.md; functions/ca-phase-core.js, functions/ca-phase.js and
// functions/chat-filter.js; the Design Bureau's game/lazy/cabureau.js). These tests check:
//   - the rules: each tier's five phases from the config, the price (a fifth of phase.units units at their price, each
//     material rounded up, gold through the units' own), the order of the phases, a phase of 0 minutes sealed at once,
//     a payment that pays once, the request's shape, and the portal's check (a whole build at most 24 hours);
//   - a model's name: tidied, 2 to 40 letters and digits, and the chat filter (rude words in any disguise, a link, a
//     hateful number) without refusing an innocent word that hides one;
//   - the ops, on a fake Firestore: a phase started with its price set aside in the saved record, its end on the
//     region's clock (four times as fast in the Forbidden Reach), two models side by side, every refusal, the resolver
//     sealing both with the server's time in one run, the finale writing the design record with its name (unique), and
//     refused while ca1 is off in a real region;
//   - the game: the page's copy of the rules current, the phase's price, time and button, a phase under way, the finale's
//     form, the payment set aside first and let go or given back, the stub's escrow hooks;
//   - the config's entries (no defaults: the private numbers are set in the portal), the gate's registry, the docs.
// In a browser: test/ca-phases-e2e.mjs (npm run test:ca-phases), in the Forbidden Reach at 4×.
//   node --test test/ca-phases.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';
import * as P from '../functions/ca-phase-core.js';
import * as PS from '../functions/ca-phase.js';
import * as R from '../functions/ca-resolver.js';
import * as Mo from '../functions/ca-models.js';
import * as De from '../functions/ca-designs.js';
import { chatFilterWhy, chatFilterOk } from '../functions/chat-filter.js';
import { caPartsOf, caPartOf, caFieldPart, CA_OPS, CA_FIELDS } from '../functions/ca-gate.js';
import { FORCE_KINDS } from '../functions/ca-forces.js';
import { ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { regionMs } from '../functions/forbidden.js';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-bureau-lazy.mjs';
import CFG from '../functions/ca-config.json' with { type: 'json' };

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden';
const ENTRIES = CFG.entries || CFG;
const MIN = 60000;
/* ROT13: the filter's words stay out of the source as they are in functions/chat-filter.js */
const rot = s => s.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); });

/* stand-in numbers: whole builds of the issue's 32 minutes, 3 hours and 6 hours, split evenly (the real split is the
   portal's), a made-up phase.units, and the units' prices as the config's defaults */
const defs = Object.fromEntries(Object.entries(ENTRIES).filter(([k, e]) => /^price\.(tanks|arms)\./.test(k) && e.def !== undefined).map(([k, e]) => [k, e.def]));
const STAND = { ...defs, 'phase.minutes.t1': [4, 6, 6, 8, 8], 'phase.minutes.t2': [36, 36, 36, 36, 36], 'phase.minutes.t3': [72, 72, 72, 72, 72], 'phase.units': [5, 8, 10] };
const FREE = { ...STAND, 'phase.units': [0, 0, 0], 'phase.minutes.t2': [0, 0, 0, 0, 0] };
const TANK2 = { iron: 72, oil: 24, goods: 20 }; /* tier II tank at 8 units: 45, 15, 12 a unit, a fifth each phase */

test('each tier’s phases from the config, a whole build of 32 minutes, 3 hours and 6 hours; unset, nothing', () => {
  assert.equal(P.PH_N, 5); assert.equal(Mo.PHASES, P.PH_N, 'the catalogue’s five phases');
  assert.deepEqual([...P.PH_RES], ['iron', 'oil', 'goods', 'gold']);
  assert.deepEqual([1, 2, 3].map(t => P.phTotal(STAND, t)), [32, 180, 360], 'the issue’s times');
  assert.deepEqual(P.phMinutes(STAND, 2), [36, 36, 36, 36, 36]);
  for (const t of [0, 4, 1.5, '1', undefined]) assert.equal(P.phMinutes(STAND, t), null, String(t));
  assert.equal(P.phMinutes({}, 1), null, 'unset: no default');
  assert.equal(P.phMinutes({ 'phase.minutes.t1': [1, 2, 3, 4] }, 1), null, 'five of them');
  assert.equal(P.phMinutes({ 'phase.minutes.t1': [1, 2, -3, 4, 5] }, 1), null);
});

test('the price: a fifth of phase.units units at their price, each material rounded up, gold through the units’ own', () => {
  assert.deepEqual(P.phPrice(STAND, 'tanks', 2), TANK2);
  assert.deepEqual(P.phPrice(STAND, 'tanks', 1), { iron: 6, oil: 2, goods: 2 }, '1.5 goods rounded up; no gold at tier I');
  assert.deepEqual(P.phPrice(STAND, 'tanks', 3), { iron: 420, oil: 140, goods: 112, gold: 2 }, 'gold from tier III, as the units’');
  assert.deepEqual(P.phPrice(STAND, 'tanks', 7), P.phPrice(STAND, 'tanks', 3), 'the last value for every tier after it');
  assert.deepEqual(P.phPrice(STAND, 'arms', 2), { iron: 29, goods: 12 });
  assert.deepEqual(P.phPrice(FREE, 'tanks', 2), {}, 'free at 0 units');
  assert.equal(P.phPrice({ ...STAND, 'phase.units': undefined }, 'tanks', 2), null, 'unset: no price');
  assert.equal(P.phPrice({ ...STAND, 'price.tanks.oil': undefined }, 'tanks', 2), null);
  /* a whole build is phase.units units, give or take the rounding */
  const whole = r => [1, 2, 3, 4, 5].reduce(a => a + (P.phPrice(STAND, 'tanks', 3)[r] || 0), 0);
  assert.equal(whole('iron'), 210 * 10); assert.ok(whole('gold') >= 0.7 * 10);
});

test('a build: the phases in order, one at a time, each sealed with the server’s time; a phase of 0 minutes at once', () => {
  const M = { ws: 'tanks', tier: 2, m: 'cavalryTank' };
  let b = null, now = 1000;
  assert.deepEqual(P.phState(b), { done: 0, now: -1, end: 0, all: false, named: false });
  assert.equal(P.phWhy(b, false), ''); assert.equal(P.phWhy(b, true), 'ca_ph_held', 'a model it holds');
  for (let n = 1; n <= 5; n++) {
    const nx = P.phNext(STAND, b, 'tanks', 2);
    assert.deepEqual(nx, { n, p: TANK2, min: 36 });
    b = P.phStarted(b, M, { n, at: now, end: now + 9 * MIN, p: nx.p, pay: 'cdAAAAAAAAA' + n, cv: 3 });
    assert.deepEqual(P.phState(b), { done: n - 1, now: n - 1, end: now + 9 * MIN, all: false, named: false });
    assert.equal(P.phWhy(b, false), 'ca_ph_busy');
    assert.equal(P.phSealed(b, n, now + 9 * MIN - 1), null, 'not before its end');
    assert.equal(P.phSealed(b, n + 1, now + 9 * MIN), null, 'not another phase');
    now += 9 * MIN;
    b = P.phSealed(b, n, now);
    assert.equal(b.ph[n - 1].done, now, 'the server’s time');
    assert.equal(P.phSealed(b, n, now + 1), null, 'once');
  }
  assert.deepEqual(P.phState(b), { done: 5, now: -1, end: 0, all: true, named: false });
  assert.equal(P.phWhy(b, false), 'ca_ph_done'); assert.equal(P.phNext(STAND, b, 'tanks', 2), null);
  assert.deepEqual(P.phPays([b]), ['cdAAAAAAAAA1', 'cdAAAAAAAAA2', 'cdAAAAAAAAA3', 'cdAAAAAAAAA4', 'cdAAAAAAAAA5']);
  assert.equal(P.phWhy({ ...b, fin: { t: now, nm: 'Badger' } }, false), 'ca_ph_held', 'named: held');
  /* a phase of 0 minutes, and a free one */
  const f = P.phStarted(null, M, { n: 1, at: 5, end: 5, p: {}, pay: '', cv: 3 });
  assert.deepEqual(f.ph, [{ at: 5, end: 5, p: {}, cv: 3, done: 5 }], 'sealed at once, no payment');
  assert.equal(P.phState(f).done, 1);
  assert.deepEqual(P.phNext(FREE, f, 'tanks', 2), { n: 2, p: {}, min: 0 });
  assert.equal(P.phNext({}, null, 'tanks', 2), null, 'unset');
  /* the ledger takes each phase, and the finale, as a record */
  const L = ledgerNext(ledgerEmpty(), [P.phEntry('cavalryTank', 1), P.phEntry('cavalryTank', 5), P.phEntry('cavalryTank', P.PH_FINALE)], { now: 9, o: 'caPhase' });
  assert.deepEqual(L.sealed.map(e => [e.k, e.x, e.v, e.t]), [['phase', 'cavalryTank', 1, 9], ['phase', 'cavalryTank', 5, 9], ['phase', 'cavalryTank', 'finale', 9]]);
});

test('a payment: set aside under its own id, covering the price, and paying once; the requests’ shape', () => {
  const esc = { id: 'cd0123456789', r: { iron: 72, oil: 24, goods: 20 }, t: 1 };
  assert.ok(P.phPaid(esc, 'cd0123456789', TANK2));
  assert.equal(P.phPaid(esc, 'cd0123456780', TANK2), false, 'another id');
  assert.equal(P.phPaid({ ...esc, r: { iron: 72, oil: 24, goods: 19 } }, 'cd0123456789', TANK2), false, 'short');
  assert.equal(P.phPaid(null, 'cd0123456789', TANK2), false);
  assert.ok(P.PH_PAY.test('cdA1b2C3d4E5')); assert.equal(P.PH_PAY.test('cbA1b2C3d4E5'), false, 'a base’s id is not one');
  assert.deepEqual(P.phInput({ m: 'cavalryTank', pay: 'cdA1b2C3d4E5' }), { m: 'cavalryTank', pay: 'cdA1b2C3d4E5' });
  assert.deepEqual(P.phInput({ m: 'cavalryTank' }), { m: 'cavalryTank', pay: '' });
  for (const d of [null, {}, { m: '__proto__' }, { m: 'Cavalry tank' }, { m: 'cavalryTank', pay: 'cb0123456789' }, { m: 'cavalryTank', pay: 7 }]) assert.equal(P.phInput(d), null, JSON.stringify(d));
  assert.deepEqual(P.phFinInput({ m: 'cavalryTank', nm: ' Badger ' }), { m: 'cavalryTank', nm: ' Badger ' });
  for (const d of [{ m: 'cavalryTank' }, { m: 'cavalryTank', nm: 'x'.repeat(201) }, { m: 1, nm: 'Badger' }]) assert.equal(P.phFinInput(d), null);
});

test('a model’s name: tidied, 2 to 40 letters and digits with a few marks between, and compared as read', () => {
  for (const [raw, nm] of [['Badger', 'Badger'], ['  Badger   Mk  II ', 'Badger Mk II'], ['Char B1 bis', 'Char B1 bis'], ['T-34', 'T-34'],
    ['St. George', 'St. George'], ['Mk. II', 'Mk. II'], ['Lion d’Or', 'Lion d’Or'], ["Lion d'Or", "Lion d'Or"], ['Lion d‘Or', 'Lion d’Or'], ['Škoda', 'Škoda'], ['九五式', '九五式'],
    ['M4', 'M4'], ['x'.repeat(40), 'x'.repeat(40)], ['Mk.', 'Mk.']]) assert.equal(P.phName(raw), nm, raw);
  for (const raw of ['', 'B', 'x'.repeat(41), '-Badger', 'Badger-', 'Bad--ger', 'Bad .ger', 'Bad.. ger', 'Bad. .ger', 'Badger!', '<b>Badger</b>', 'Bad_ger', 'Badger 🦡', '   ', 7, null])
    assert.equal(P.phName(raw), '', String(raw));
  assert.equal(P.phFold('Infantry-Tank'), P.phFold('infantry tank'));
  assert.equal(P.phFold('Škoda'), P.phFold('skoda'));
  /* every catalogue name is a name the finale takes, so it can be kept */
  for (const M of Object.values(Mo.MODELS)) assert.equal(P.phName(M.name), M.name, M.name);
});

test('the chat filter: rude words in any disguise, links and a hateful number refused; innocent words that hide one pass', () => {
  for (const nm of ['Badger', 'Assault gun', 'Cockpit Mk', 'Panzer 88', 'Rapier', 'Therapist', 'Titan', 'Dickens', 'Pussycat', 'Cocktail',
    'Passion', 'Assassin', 'Sniggers', 'Shiitake', 'Scunthorpe', 'Model 14', 'Mk 1988', 'Infantry tank']) {
    assert.equal(chatFilterWhy(nm), '', nm); assert.ok(chatFilterOk(nm), nm);
  }
  for (const nm of ['S h p x', 'shhhpx', 'Fu1g gnax', 'Ovgpurf', 'Anmv Jbys', 'Avttn', 'Uvgyrevgr', 'Gvg', 'Zreqr', 'Chgn znqer', 'S.H.P.X.'].map(rot))
    assert.equal(chatFilterWhy(nm), 'rude', 'refused');
  assert.equal(chatFilterWhy('Model 1488'), 'rude');
  for (const nm of ['www.evil.com', 'evil.com', 'https://x.io']) assert.equal(chatFilterWhy(nm), 'link', nm);
  assert.equal(chatFilterOk(rot('Gvg')), false);
  /* the lists stay out of the source as they are */
  const src = read('functions/chat-filter.js');
  for (const w of ['shpx', 'favg', 'anmv', 'uvgyre'].map(rot)) assert.equal(new RegExp('\\b' + w + '\\b', 'i').test(src), false, 'not in the clear');
});

/* a fake Firestore: documents by path, queries on fields with == and <=, ordered, transactions whose reads come
   before their writes (as test/ca-march.test.mjs's) */
function fakeDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  let auto = 0;
  const field = (d, k) => k.split('.').reduce((o, x) => (o == null ? undefined : o[x]), d);
  const snap = path => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path), data: () => (store.has(path) ? structuredClone(store.get(path)) : undefined), get: k => (store.has(path) ? field(store.get(path), k) : undefined) });
  const ref = path => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c) });
  const coll = cp => {
    const q = { f: [], o: [], n: Infinity };
    const api = {
      doc: id => ref(cp + '/' + (id ?? 'auto' + String(++auto).padStart(4, '0'))),
      where: (k, op, v) => (q.f.push([k, op, v]), api), orderBy: k => (q.o.push(k), api), limit: n => (q.n = n, api),
      _run: () => {
        const ok = (s, [k, op, v]) => { const x = s.get(k); if (op === '==') return x === v; if (op === '<=') return x <= v; throw new Error('op ' + op); };
        const rows = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).map(snap).filter(s => q.f.every(f => ok(s, f)));
        rows.sort((a, b) => { for (const k of q.o) if (a.get(k) !== b.get(k)) return a.get(k) < b.get(k) ? -1 : 1; return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        const docs = rows.slice(0, q.n);
        return { empty: !docs.length, size: docs.length, docs, forEach: f => docs.forEach(f) };
      },
    };
    return api;
  };
  const db = {
    store, doc: ref, collection: coll,
    async runTransaction(fn) {
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { if (wrote) throw new Error('a read after a write'); return rs.filter(r => r && r.path).map(r => snap(r.path)); },
        set: (r, d) => { wrote = true; w.push(['set', r.path, d]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p, d] of w) {
        if (op === 'delete') store.delete(p);
        else { if (op === 'create' && store.has(p)) throw new Error('exists: ' + p); store.set(p, structuredClone(d)); }
      }
      return out;
    },
  };
  return db;
}
const nation = (reg, cde) => ({ reg, j: JSON.stringify({ name: 'Ownerland', ...(cde ? { cde } : {}) }) });
const pay = (db, uid, id, r) => { const d = db.store.get('nations/' + uid); db.store.set('nations/' + uid, { ...d, j: JSON.stringify({ ...JSON.parse(d.j), cde: { id, r, t: 1 } }) }); };
const cfgOf = (vals, v = 3) => ({ v, vals });
function phase(db, { uid = 'nA', m = 'cavalryTank', p, reg = REG, parts = OFF, cfg = cfgOf(STAND), now = 1000 } = {}) {
  return db.runTransaction(tx => PS.phaseStart(tx, db, { uid, reg, parts, cfg, q: { m, pay: p || '' }, now, dueAdd: R.dueAdd }));
}
function finale(db, { uid = 'nA', m = 'cavalryTank', nm = 'Badger', reg = REG, parts = OFF, now = 9e6 } = {}) {
  return db.runTransaction(tx => PS.phaseFinale(tx, db, { uid, reg, parts, q: { m }, nm, now }));
}
const build = (db, m, uid = 'nA') => db.store.get(`caForces/${uid}/dph/${m}`);
const dues = db => [...db.store.entries()].filter(([p]) => p.startsWith('caDue/')).map(([p, d]) => ({ id: p.slice(6), ...d }));
const head = (db, uid = 'nA') => db.store.get('caLedger/' + uid);
const refused = (p, c) => assert.rejects(p, e => code(e) === c || assert.fail(`${c} expected, ${code(e)}: ${e && e.message}`));

test('a phase starts: its price set aside first, its end on the region’s clock, a due event; two models side by side', async () => {
  const db = fakeDb({ 'nations/nA': nation(REG, { id: 'cdCavalry0001', r: TANK2, t: 1 }) });
  const a = await phase(db, { p: 'cdCavalry0001' });
  const end = 1000 + regionMs(REG, 36 * MIN);
  assert.equal(end, 1000 + 9 * MIN, 'four times as fast in the Forbidden Reach');
  assert.deepEqual({ ...a, build: undefined }, { ok: true, m: 'cavalryTank', n: 1, phase: 'Chassis', end, sealed: false, price: TANK2, build: undefined });
  const A = build(db, 'cavalryTank');
  assert.deepEqual({ ws: A.ws, tier: A.tier, m: A.m, ph: A.ph, reg: A.reg }, { ws: 'tanks', tier: 2, m: 'cavalryTank', ph: [{ at: 1000, end, p: TANK2, pay: 'cdCavalry0001', cv: 3 }], reg: REG });
  assert.equal(A.t, 1000, 'written with the server’s time');
  /* the second model, side by side, with its own payment */
  pay(db, 'nA', 'cdInfantry001', TANK2);
  const b = await phase(db, { m: 'infantryTank', p: 'cdInfantry001', now: 2000 });
  assert.equal(b.n, 1);
  assert.ok(build(db, 'cavalryTank') && build(db, 'infantryTank'), 'both under way');
  assert.deepEqual(dues(db).map(e => [e.k, e.u, e.x, e.d.n, e.at, e.reg]).sort(),
    [['phaseUp', 'nA', 'cavalryTank', 1, end, REG], ['phaseUp', 'nA', 'infantryTank', 1, 2000 + 9 * MIN, REG]]);
  assert.equal(head(db), undefined, 'nothing sealed before its end');
  /* a third, of the other office, with another price */
  pay(db, 'nA', 'cdSmg00000001', { iron: 29, goods: 12 });
  assert.equal((await phase(db, { m: 'subMachineGun', p: 'cdSmg00000001', now: 3000 })).phase, 'Barrel');
  /* in a real region the clock is the real one */
  const real = fakeDb({ 'nations/nM': nation('meridian', { id: 'cdCavalry0001', r: TANK2, t: 1 }) });
  assert.equal((await phase(real, { uid: 'nM', reg: 'meridian', parts: ON, p: 'cdCavalry0001' })).end, 1000 + 36 * MIN);
});

test('refused: a model it holds, not the Bureau’s, under way, unpaid, short, spent, no nation, the numbers unset', async () => {
  const db = fakeDb({ 'nations/nA': nation(REG, { id: 'cdCavalry0001', r: TANK2, t: 1 }) });
  await refused(phase(db, { m: 'landship', p: 'cdCavalry0001' }), 'ca_ph_held');
  await refused(phase(db, { m: 'fieldGun', p: 'cdCavalry0001' }), 'ca_ph_bad');
  await refused(phase(db, { m: 'noSuchModel', p: 'cdCavalry0001' }), 'ca_ph_bad');
  await refused(phase(db, {}), 'ca_ph_unpaid');
  await refused(phase(db, { p: 'cdSomethingEl' }), 'ca_ph_unpaid');
  await refused(phase(db, { cfg: cfgOf({ ...STAND, 'phase.units': [5, 9, 10] }), p: 'cdCavalry0001' }), 'ca_ph_unpaid');
  await refused(phase(db, { cfg: cfgOf({ ...STAND, 'phase.minutes.t2': undefined }), p: 'cdCavalry0001' }), 'ca_ph_unset');
  await refused(phase(db, { uid: 'nX', p: 'cdCavalry0001' }), 'ca_ph_nation');
  await refused(phase(db, { reg: 'meridian', parts: ON, p: 'cdCavalry0001' }), 'ca_ph_nation');
  assert.equal(dues(db).length + [...db.store.keys()].filter(k => k.startsWith('caForces/')).length, 0, 'nothing written');
  await phase(db, { p: 'cdCavalry0001' });
  const busy = await phase(db, { p: 'cdCavalry0001' }).catch(e => e);
  assert.equal(code(busy), 'ca_ph_busy'); assert.equal(busy.details.end, 1000 + 9 * MIN, 'with its end');
  /* the payment paid phase 1: the same id never pays another */
  await refused(phase(db, { m: 'infantryTank', p: 'cdCavalry0001' }), 'ca_ph_spent');
});

test('the resolver seals both phases with the server’s time in one run; then the next phase, the five, the finale', async () => {
  const db = fakeDb({ 'nations/nA': nation(REG, { id: 'cdCavalry0001', r: TANK2, t: 1 }) });
  await phase(db, { p: 'cdCavalry0001' });
  pay(db, 'nA', 'cdInfantry001', TANK2);
  await phase(db, { m: 'infantryTank', p: 'cdInfantry001', now: 1000 });
  const end = 1000 + 9 * MIN;
  assert.equal((await R.resolveRun(db, REG, { now: end - 1, parts: OFF })).n, 0, 'not before');
  const run = await R.resolveRun(db, REG, { now: end + 7, parts: OFF });
  assert.deepEqual(run.ev.map(e => [e.k, e.ok, e.r && e.r.m, e.r && e.r.n]).sort(), [['phaseUp', true, 'cavalryTank', 1], ['phaseUp', true, 'infantryTank', 1]]);
  assert.equal(build(db, 'cavalryTank').ph[0].done, end + 7, 'sealed with the run’s time, the server’s');
  assert.equal(build(db, 'infantryTank').ph[0].done, end + 7);
  assert.deepEqual({ n: head(db).n, t: head(db).t }, { n: 2, t: end + 7 }, 'both in the ledger, one head shared by the run');
  assert.equal(dues(db).length, 0);
  /* a leftover event is refused and logged */
  db.store.set('caDue/late', { reg: REG, k: 'phaseUp', at: end + 8, dep: 0, t: 0, u: 'nA', x: 'cavalryTank', d: { n: 1 } });
  assert.deepEqual((await R.resolveRun(db, REG, { now: end + 8, parts: OFF })).ev.map(e => [e.ok, e.why]), [[false, 'ca_ph_stale']]);
  /* the rest of the cavalry tank's phases; the finale only after all five */
  await refused(finale(db), 'ca_ph_open');
  let now = end + 10;
  for (let n = 2; n <= 5; n++) {
    pay(db, 'nA', 'cdCavalry000' + n, TANK2);
    const r = await phase(db, { p: 'cdCavalry000' + n, now });
    assert.equal(r.n, n); assert.equal(r.phase, Mo.WORKSHOPS.tanks.phases[n - 1]);
    now = r.end;
    assert.equal((await R.resolveRun(db, REG, { now, parts: OFF })).ev[0].ok, true);
  }
  assert.equal(P.phState(build(db, 'cavalryTank')).all, true);
  await refused(phase(db, { p: 'cdCavalry0005', now }), 'ca_ph_done');
  /* the finale: a name of the catalogue's other models is taken; its own catalogue name is not */
  await refused(finale(db, { nm: 'Infantry tank' }), 'ca_ph_taken');
  await refused(finale(db, { nm: 'MEDIUM-TANK' }), 'ca_ph_taken');
  const n0 = head(db).n;
  const f = await finale(db, { nm: 'Badger', now: now + 1 });
  assert.deepEqual({ ok: f.ok, m: f.m, nm: f.nm, finale: f.finale }, { ok: true, m: 'cavalryTank', nm: 'Badger', finale: 'Rollout' });
  const D = db.store.get('caForces/nA/des/cavalryTank');
  assert.deepEqual({ ws: D.ws, br: D.br, tier: D.tier, m: D.m, sec: D.sec, mark: D.mark, mk: D.mk, nm: D.nm },
    { ws: 'tanks', br: 'tanks', tier: 2, m: 'cavalryTank', sec: [0, 0, 0, 0, 0, 0], mark: 1, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] } }, nm: 'Badger' });
  assert.deepEqual(De.designCheck(D, { stored: true }), [], 'a good design record');
  assert.deepEqual(build(db, 'cavalryTank').fin, { t: now + 1, nm: 'Badger' });
  assert.equal(build(db, 'cavalryTank').ph.length, 5, 'the build kept: its payments and seals');
  assert.deepEqual({ n: head(db).n - n0, t: head(db).t }, { n: 1, t: now + 1 }, 'the finale sealed');
  /* named: held from now on; another model can't take its name */
  await refused(finale(db, { nm: 'Wolverine' }), 'ca_ph_named');
  await refused(phase(db, { p: 'cdCavalry0005', now }), 'ca_ph_held');
  const fr = fakeDb(Object.fromEntries([...db.store.entries()].filter(([k]) => !k.startsWith('caDue/'))));
  const ib = build(fr, 'infantryTank');
  fr.store.set('caForces/nA/dph/infantryTank', { ...ib, ph: [1, 2, 3, 4, 5].map(i => ({ at: i, end: i, p: {}, cv: 3, done: i })) });
  await refused(finale(fr, { m: 'infantryTank', nm: 'badger' }), 'ca_ph_taken');
  assert.equal((await finale(fr, { m: 'infantryTank', nm: 'Wolverine' })).nm, 'Wolverine');
});

test('a free phase of 0 minutes is sealed at once: no payment, no due event', async () => {
  const db = fakeDb({ 'nations/nA': nation(REG) });
  const r = await phase(db, { cfg: cfgOf(FREE), now: 500 });
  assert.deepEqual([r.sealed, r.end, r.price], [true, 500, {}]);
  assert.deepEqual(build(db, 'cavalryTank').ph, [{ at: 500, end: 500, p: {}, cv: 3, done: 500 }]);
  assert.equal(dues(db).length, 0); assert.deepEqual({ n: head(db).n, t: head(db).t }, { n: 1, t: 500 });
  assert.equal((await phase(db, { cfg: cfgOf(FREE), now: 600 })).n, 2, 'the next one at once');
});

test('the name passes the chat filter before anything is read; refused while ca1 is off in a real region', async () => {
  const none = { doc() { throw new Error('read'); }, collection() { throw new Error('read'); }, getAll() { throw new Error('read'); }, runTransaction() { throw new Error('read'); } };
  await refused(PS.caPhaseFinOp(none, { uid: 'nA' }, { op: 'caPhaseFin', m: 'cavalryTank', nm: 'B' }), 'ca_ph_name');
  await refused(PS.caPhaseFinOp(none, { uid: 'nA' }, { op: 'caPhaseFin', m: 'cavalryTank', nm: rot('Gvg Znegre') }), 'ca_ph_rude');
  await refused(PS.caPhaseFinOp(none, { uid: 'nA' }, { op: 'caPhaseFin', m: 'cavalryTank', nm: 'evil.com' }), 'ca_ph_rude');
  await refused(PS.caPhaseOp(none, { uid: 'nA' }, { op: 'caPhase', m: 'landshipX' }), 'ca_ph_bad');
  await assert.rejects(PS.caPhaseOp(none, null, { op: 'caPhase', m: 'cavalryTank' }), e => e.code === 'unauthenticated');
  /* the ops are ca1's: the callable's gate refuses them in a real region while it is off; the writes are gated again */
  assert.equal(caPartOf('caPhase'), 'ca1'); assert.equal(caPartOf('caPhaseFin'), 'ca1');
  assert.ok(CA_OPS.ca1.includes('caPhase') && CA_OPS.ca1.includes('caPhaseFin'));
  assert.equal(caFieldPart('cde'), 'ca1'); assert.ok(CA_FIELDS.ca1.includes('cde'), 'the payment’s field is ca1’s');
  const db = fakeDb({ 'nations/nM': nation('meridian', { id: 'cdCavalry0001', r: TANK2, t: 1 }) });
  await refused(phase(db, { uid: 'nM', reg: 'meridian', parts: OFF, p: 'cdCavalry0001' }), 'ca_off');
  assert.equal([...db.store.keys()].length, 1, 'nothing written');
  const src = read('functions/ca-phase.js');
  assert.match(src, /forcesGate\(reg, parts\);\n  const cfg = await caCfgLoad\(\);/, 'the op gates before it reads the numbers');
  assert.equal(FORCE_KINDS.dph, 'design builds');
  /* civic dispatches both, rate-limited */
  const civic = read('functions/civic.js');
  assert.match(civic, /isPhaseOp\(d\.op\)\) return caPhaseAny\(db, req\.auth, d\)/);
  assert.match(civic, /isPhaseOp\(op\) \? \[\['cph:' \+ uid, 10, 1 \/ 5\]\]/);
  assert.ok(R.RES_KINDS.phaseUp === PS.PHASE_UP_DUE);
});

test('the config: the phases’ numbers have no default (set in the portal), and a whole build is at most 24 hours', () => {
  for (const k of [...P.PH_CFG.minutes, P.PH_CFG.units]) {
    const e = ENTRIES[k];
    assert.ok(e, k);
    assert.equal(e.def, undefined, k + ': private, set in the portal');
    assert.deepEqual([e.part, e.issue], ['ca1', 814], k);
    assert.ok(e.label.length <= 120, k);
  }
  assert.deepEqual(P.PH_CFG.minutes.map(k => ENTRIES[k].len), [[5, 5], [5, 5], [5, 5]]);
  for (const ws of Mo.DRAWN_OFFICES) for (const r of P.PH_RES) assert.ok(ENTRIES[P.phUnitKey(ws, r)], 'the units’ price ' + ws + ' ' + r);
  assert.deepEqual(P.phProblems({}), [], 'nothing set: nothing to check');
  assert.deepEqual(P.phProblems(STAND), []);
  assert.deepEqual(P.phProblems({ 'phase.minutes.t3': [288, 288, 288, 288, 288] }), [], '24 hours exactly');
  assert.match(P.phProblems({ 'phase.minutes.t3': [288, 288, 288, 288, 289] })[0], /^phase\.minutes\.t3: a whole build takes at most 24 hours, and these phases take 1441 minutes$/);
  assert.match(read('functions/ca-config.js'), /const SET_CHECKS = \[[\s\S]*?\bphProblems,\n  vals => balanceProblems/, 'the portal runs it on every save');
  const spec = read('docs/citadel-ares-spec.md');
  for (const k of [...P.PH_CFG.minutes, P.PH_CFG.units]) assert.ok(spec.includes(k), 'the specification lists ' + k);
});

/* ── the game ── */
const PART = read('game/parts/js/2026-12-20-ca-bureau.js'), PAGE = read('game/lazy/cabureau.js'), CORE = read(LAZY);
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function roman(v) { let o = ''; for (const [k, r] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (v >= k) { o += r; v -= k; } return o; }
const text = h => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const K = (() => { const box = { window: {} }; vm.createContext(box); vm.runInContext(CORE, box); return box.window.EdictumLazy.cabureaucore({}); })();
const tick = () => new Promise(r => setImmediate(r));
const J = x => JSON.parse(JSON.stringify(x)); /* the page's objects are of its own realm */

test('the page’s copy of the rules is the server’s own', () => {
  assert.equal(CORE, lazyNow(), `${LAZY} is not current: run node tools/ca-bureau-lazy.mjs`);
  assert.deepEqual(JSON.parse(JSON.stringify(K.PH_WHY)), JSON.parse(JSON.stringify(P.PH_WHY)));
  for (const t of [1, 2, 3, 5]) for (const ws of ['tanks', 'arms']) assert.deepEqual(JSON.parse(JSON.stringify(K.phPrice(STAND, ws, t))), P.phPrice(STAND, ws, t));
  assert.equal(K.phName('  Badger  Mk II'), 'Badger Mk II'); assert.equal(K.PH_NAME_MAX, 40);
  assert.ok(CORE.includes('GENERATED from functions/ca-models.json, functions/ca-designs.js, functions/ca-phase-core.js and'));
});

/* the page, with what the game lends it; answer(q) is the server's */
function phPage({ bld = {}, des = {}, cfg = STAND, stock = { iron: 1e4, oil: 1e4, goods: 1e4 }, gold = 50, cde, answer = () => ({ ok: true }) } = {}) {
  const CDB = { tab: 'tanks', sel: { tanks: 'cavalryTank' }, des, bld, key: '', off: [], reads: 0, err: '', busy: false, msg: '', mm: '' };
  const S = { view: 'designbureau', nation: { name: 'Ownerland', ...(cde ? { cde } : {}) } };
  const pays = [], asks = [], toasts = [], drawn = { n: 0 }, el = { value: 'Cavalry tank', dataset: { m: 'cavalryTank' } };
  const box = { window: {}, crypto: webcrypto, document: { getElementById: id => (id === 'cdb-nm' ? el : null) }, setTimeout: () => 1, clearTimeout() {}, resolved: 0 };
  box.window.claude = { use: async n => (n === 'civic' ? { request: async q => { asks.push(q); return answer(q); } } : { caResolve: async () => { box.resolved++; } }) };
  const G = { S, CDB, CDB_TABS: ['tanks', 'arms'], esc: escH, roman, render: () => { drawn.n++; }, lzMod: n => (n === 'cabureaucore' ? K : null), cdbShow() {},
    caCfg: k => cfg[k], regMs: ms => ms / 4, toast: t => toasts.push(t), list: a => a.join(', '), num0: x => Number(x) || 0,
    lacking: (c, st) => ['iron', 'oil', 'goods'].filter(r => c[r] && (Number(st[r]) || 0) + 1e-6 < c[r]).map(r => Math.ceil(c[r] - (Number(st[r]) || 0)) + ' ' + r),
    cabCost: p => Object.entries(p).map(([k, v]) => v + ' ' + k).join(', '), stockNow: () => ({ ...stock }), rareNow: () => gold,
    cdbEsc: n => (n && n.cde) || null, cabSaved: async () => true,
    cdbPay: (k, v) => { pays.push([k, k === 'pk' ? v.id : v]); if (k === 'pk') S.nation.cde = { id: v.id, r: v.r, t: 1 }; else if (S.nation.cde && S.nation.cde.id === v) delete S.nation.cde; } };
  vm.createContext(box); vm.runInContext(PAGE, box);
  return { ui: box.window.EdictumLazy.cabureau(G), CDB, S, pays, asks, toasts, drawn, el, box };
}
const done5 = (extra = {}) => ({ ws: 'tanks', tier: 2, m: 'cavalryTank', ph: [1, 2, 3, 4, 5].map(i => ({ at: i, end: i, p: TANK2, pay: 'cdCavalry000' + i, cv: 3, done: i })), ...extra });

test('the next phase: its price, its time on the region’s clock and its button; short of materials, what is missing', () => {
  const Q = phPage(), h = Q.ui.view(), t = text(h);
  assert.match(t, /0 of 5 phases drawn Phase 1, Chassis: 72 iron, 24 oil, 20 goods; 9 min\. Start phase 1: Chassis/);
  assert.match(h, /<button type="button" class="btn" data-cdb="phase" data-w="tanks" data-m="cavalryTank">Start phase 1: Chassis<\/button>/);
  assert.match(t, /Cavalry tank Not designed yet Your engineers have not drawn the Cavalry tank yet\. It is built in 5 design phases/);
  const poor = phPage({ stock: { iron: 10, oil: 24, goods: 0 } }), tp = text(poor.ui.view());
  assert.match(tp, /You need 62 iron, 20 goods more\./);
  assert.match(poor.ui.view(), /data-cdb="phase" data-w="tanks" data-m="cavalryTank" disabled>/);
  /* what was set aside already counts */
  const kept = phPage({ stock: { iron: 0, oil: 0, goods: 0 }, cde: { id: 'cdKept0000001', r: TANK2, t: 1 } });
  assert.doesNotMatch(text(kept.ui.view()), /You need/);
  /* tier III asks gold bars too */
  const t3 = phPage({ gold: 1 });
  t3.CDB.sel.tanks = 'mediumTank';
  assert.match(text(t3.ui.view()), /Phase 1, Chassis: 420 iron, 140 oil, 112 goods, 2 gold; 18 min\. You need 1 gold bars more\./);
  /* free, and done at once */
  assert.match(text(phPage({ cfg: FREE }).ui.view()), /Phase 1, Chassis: free; done at once\./);
  /* the builds not read yet; the numbers not set */
  assert.match(text(phPage({ bld: null }).ui.view()), /0 of 5 phases drawn Reading your builds…/);
  assert.match(text(phPage({ cfg: {} }).ui.view()), /The design phases are not ready yet: their times and prices are still being set\./);
});

test('a phase under way, and the model’s card; every phase done: the finale’s name', () => {
  const end = Date.now() + 5 * MIN + 1000;
  const Q = phPage({ bld: { cavalryTank: { ws: 'tanks', tier: 2, m: 'cavalryTank', ph: [{ at: 1, end: 2, p: TANK2, done: 2 }, { at: 2, end, p: TANK2 }] } } });
  const h = Q.ui.view(), t = text(h);
  assert.match(t, /Cavalry tank Being designed Your engineers are drawing the Cavalry tank: phase 2 of 5, tracks and wheels, is under way\./);
  assert.match(t, /Tracks and wheels is under way: ready in 6 min/);
  assert.match(t, /✓ Chassis Phase 1 of 5 2 Tracks and wheels Phase 2 of 5 · under way 3 Engine/);
  assert.match(h, /<li class="now"><span class="rs-sn num">2<\/span>/);
  assert.match(t, /Cavalry tank Offensive · Phase 2 of 5 under way/, 'the card');
  assert.match(t, /1 of 5 phases drawn/);
  assert.doesNotMatch(h, /data-cdb="phase"/, 'no button while one is under way');
  /* another model is not held up by it */
  Q.CDB.sel.tanks = 'infantryTank';
  assert.match(Q.ui.view(), /Start phase 1: Chassis/, 'side by side');
  /* all five: the finale */
  const F = phPage({ bld: { cavalryTank: done5() } }), fh = F.ui.view(), ft = text(fh);
  assert.match(ft, /Cavalry tank Ready for the rollout All 5 phases of the Cavalry tank are drawn\. The rollout names it, and then it is yours, Mk 1\./);
  assert.match(fh, /<input id="cdb-nm" class="input" data-cdb="nm" data-w="tanks" data-m="cavalryTank" maxlength="40" autocomplete="off" spellcheck="false" value="Cavalry tank">/);
  assert.match(fh, /<button type="button" class="btn" data-cdb="fin" data-w="tanks" data-m="cavalryTank">Rollout<\/button>/);
  assert.match(fh, /<li class="now"><span class="rs-sn num">★<\/span><span><b>Rollout<\/b>/);
  assert.match(ft, /Cavalry tank Offensive · Ready for the rollout/);
  assert.match(ft, /The name passes the chat filter/);
  /* a name being typed stays through a redraw */
  F.el.value = 'Badg';
  assert.match(F.ui.view(), /value="Badg">/);
  /* the arms office's finale */
  const A = phPage({ bld: { subMachineGun: { ws: 'arms', tier: 2, m: 'subMachineGun', ph: done5().ph } } });
  A.CDB.tab = 'arms'; A.CDB.sel.arms = 'subMachineGun';
  assert.match(A.ui.view(), />Test firing<\/button>/);
});

test('a phase started from the page: the price set aside and saved first, then let go, or given back on a refusal', async () => {
  const end = Date.now() + 9 * MIN;
  const Q = phPage({ answer: q => ({ ok: true, m: q.m, n: 1, phase: 'Chassis', end, sealed: false, price: TANK2, build: { ws: 'tanks', tier: 2, m: q.m, ph: [{ at: 1, end, p: TANK2, pay: q.pay, cv: 3 }] } }) });
  Q.ui.on({}, { dataset: { cdb: 'phase', w: 'tanks', m: 'cavalryTank' } });
  await tick(); await tick();
  assert.equal(Q.asks.length, 1);
  const id = Q.asks[0].pay;
  assert.match(id, P.PH_PAY);
  assert.deepEqual(J(Q.asks[0]), { op: 'caPhase', m: 'cavalryTank', pay: id });
  assert.deepEqual(Q.pays, [['pk', id], ['drop', id]], 'set aside, then let go once the server took it');
  assert.equal(Q.S.nation.cde, undefined);
  assert.equal(Q.CDB.bld.cavalryTank.ph[0].pay, id);
  assert.match(Q.toasts[0], /^Chassis has started: ready in 9 min\.$/);
  assert.match(text(Q.ui.view()), /Chassis is under way/);
  /* refused: given back, unless the payment was spent */
  for (const [c, k] of [['ca_ph_unpaid', 'rel'], ['ca_ph_busy', 'rel'], ['ca_ph_spent', 'drop']]) {
    const R1 = phPage({ answer: () => { const e = new Error(P.PH_WHY[c]); e.details = { code: c }; throw e; } });
    await R1.ui.start('tanks', 'cavalryTank');
    const pid = R1.asks[0].pay;
    assert.deepEqual(R1.pays, [['pk', pid], [k, pid]], c);
    assert.equal(R1.CDB.msg, P.PH_WHY[c]); assert.equal(R1.CDB.busy, false);
    assert.match(R1.ui.view(), new RegExp(`<p class="hint dn" role="alert">${P.PH_WHY[c].replace(/[.]/g, '\\.')}</p>`));
  }
  /* a payment set aside earlier that covers it is used again, not a second one */
  const K2 = phPage({ cde: { id: 'cdKept0000001', r: TANK2, t: 1 }, answer: q => ({ ok: true, n: 1, phase: 'Chassis', end, build: { ph: [{ at: 1, end, p: TANK2, pay: q.pay }] } }) });
  await K2.ui.start('tanks', 'cavalryTank');
  assert.deepEqual(K2.pays, [['drop', 'cdKept0000001']]); assert.equal(K2.asks[0].pay, 'cdKept0000001');
  /* short of materials: nothing asked */
  const poor = phPage({ stock: { iron: 1 } });
  await poor.ui.start('tanks', 'cavalryTank');
  assert.deepEqual([poor.asks, poor.pays], [[], []]); assert.match(poor.CDB.msg, /^You need 71 iron, 24 oil, 20 goods more\.$/);
  /* free: asked without a payment */
  const free = phPage({ cfg: FREE, answer: () => ({ ok: true, n: 1, phase: 'Chassis', end: 1, sealed: true, build: { ph: [{ at: 1, end: 1, p: {}, done: 1 }] } }) });
  await free.ui.start('tanks', 'cavalryTank');
  assert.deepEqual(J([free.asks, free.pays]), [[{ op: 'caPhase', m: 'cavalryTank' }], []]);
  assert.equal(free.toasts[0], 'Chassis is done.');
  /* a model it holds, or one under way, never asks */
  const held = phPage();
  await held.ui.start('tanks', 'landship');
  assert.equal(held.CDB.msg, P.PH_WHY.ca_ph_held); assert.equal(held.asks.length, 0);
  /* a click for a model of another office, or none, does nothing */
  held.ui.on({}, { dataset: { cdb: 'phase', w: 'navy', m: 'x' } }); held.ui.on({}, { dataset: { cdb: 'phase', w: 'tanks', m: 'boltRifle' } });
  await tick();
  assert.equal(held.asks.length, 0);
});

test('the finale from the page: the name tidied and checked, sent, and the model held; Enter in the name sends it', async () => {
  const Q = phPage({ bld: { cavalryTank: done5() }, answer: q => ({ ok: true, m: q.m, nm: q.nm, finale: 'Rollout', design: { ws: 'tanks', br: 'tanks', tier: 2, m: q.m, sec: [0, 0, 0, 0, 0, 0], mark: 1, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] } }, nm: q.nm } }) });
  Q.el.value = 'B';
  await Q.ui.finale('tanks', 'cavalryTank');
  assert.equal(Q.asks.length, 0); assert.equal(Q.CDB.msg, P.PH_WHY.ca_ph_name);
  Q.el.value = '  Badger  ';
  let prevented = 0;
  Q.ui.key({ key: 'a', preventDefault() { prevented++; } }, { dataset: { cdb: 'nm', w: 'tanks', m: 'cavalryTank' } });
  assert.equal(prevented, 0);
  Q.ui.key({ key: 'Enter', preventDefault() { prevented++; } }, { dataset: { cdb: 'nm', w: 'tanks', m: 'cavalryTank' } });
  await tick(); await tick();
  assert.equal(prevented, 1);
  assert.deepEqual(J(Q.asks), [{ op: 'caPhaseFin', m: 'cavalryTank', nm: 'Badger' }]);
  assert.equal(Q.toasts[0], 'Rollout: the Badger is yours, Mk 1.');
  assert.equal(Q.CDB.bld.cavalryTank.fin.nm, 'Badger');
  const h = Q.ui.view(), t = text(h);
  assert.match(t, /Tank Design Office · Cavalry tank · Tier II · Offensive Badger Mk 1 Your design/);
  assert.match(t, /Badger Cavalry tank Offensive · Mk 1/, 'the card: its name, the catalogue’s beneath');
  assert.match(h, /aria-label="Badger, Mk 1: 5 of 5 phases drawn"/);
  assert.match(t, /✓ Rollout The finale/);
  assert.match(t, /The Badger is ready to build\./);
  assert.doesNotMatch(h, /cdb-nm/);
  /* arrows on anything but a tab do nothing */
  Q.ui.key({ key: 'ArrowRight', preventDefault() { prevented++; } }, { dataset: { cdb: 'model' } });
  assert.equal(prevented, 1);
  /* refused by the server: said, the build left as it is */
  const R2 = phPage({ bld: { cavalryTank: done5() }, answer: () => { const e = new Error(P.PH_WHY.ca_ph_rude); e.details = { code: 'ca_ph_rude' }; throw e; } });
  R2.el.value = 'Wolverine';
  await R2.ui.finale('tanks', 'cavalryTank');
  assert.equal(R2.CDB.msg, P.PH_WHY.ca_ph_rude); assert.equal(R2.CDB.bld.cavalryTank.fin, undefined); assert.equal(R2.pays.length, 0, 'the finale is free');
});

test('a phase whose time is up: the page asks the resolver, once a model every 30 seconds; a spent payment is let go', async () => {
  const Q = phPage({ bld: { cavalryTank: { ws: 'tanks', tier: 2, m: 'cavalryTank', ph: [{ at: 1, end: Date.now() - 1000, p: TANK2, pay: 'cdCavalry0001' }] } } });
  assert.match(text(Q.ui.view()), /Chassis is under way: the server is sealing it…/);
  await tick();
  assert.equal(Q.box.resolved, 1);
  Q.ui.due(); await tick();
  assert.equal(Q.box.resolved, 1, 'not again within 30 seconds');
  /* a payment the builds show spent is let go; one they don't is kept */
  Q.S.nation.cde = { id: 'cdCavalry0001', r: TANK2, t: 1 };
  Q.ui.settle();
  assert.deepEqual(Q.pays, [['drop', 'cdCavalry0001']]);
  Q.S.nation.cde = { id: 'cdOther000001', r: TANK2, t: 1 };
  Q.ui.settle();
  assert.equal(Q.pays.length, 1);
});

/* the stub's escrow hooks, in a sandbox with what the game has */
function stub() {
  const ctx = vm.createContext({
    S: { db: null, uid: 'me', nation: { name: 'Ownerland' }, view: 'nation' }, REG: { id: 'forbidden' }, OBS: null, PV: null,
    caHere: () => true, esc: escH, roman, render: () => {}, lzWait: () => '', lzMod: () => null,
    LZ_API: {}, EXT_PAGES: [], NAV_LABELS: {}, NAV_WORDS: {}, NAV_ICONS: {}, VIEWS_EXT: {}, NAV_SVG: p => p,
    NAV_GROUPS: [{ k: 'nation', l: 'Your nation', v: ['nation', 'research'] }], location: { hash: '' }, history: { state: null, replaceState() {} },
    document: { addEventListener() {} }, window: {}, setTimeout: f => f(), console,
    COMMIT_HOOKS: [], NORM_HOOKS: [], RES: ['food', 'timber', 'iron', 'oil', 'goods'], GD_MAX_V: 500,
    stockNow: n => ({ ...n.stock }), num0: x => Number(x) || 0, roundStock: s => s, stockLimit: (n, k, v) => Math.min(v, 1000),
    clone: o => structuredClone(o), commit: n => { ctx.committed = n; }
  });
  vm.runInContext(`function navGroups(){return [];} function uxHashView(h){return h;} function go(v){} function shell(){}\n` + PART + '\n;this.X={cdbEsc,cdbPay};', ctx);
  return ctx;
}

test('the stub: a phase’s price set aside in the saved record (n.cde), given back, let go; kept through a load', () => {
  const c = stub(), [hook] = c.COMMIT_HOOKS, [norm] = c.NORM_HOOKS;
  assert.ok(typeof hook === 'function' && typeof norm === 'function');
  const n = () => ({ name: 'Ownerland', stock: { iron: 100, oil: 50, goods: 30, food: 9 }, au: { v: 5, t: 1 } });
  /* set aside: out of the stock and the gold bars */
  const a = { ...n(), _cd: { pk: { id: 'cdA1b2C3d4E5', r: { iron: 72, oil: 24, goods: 20, gold: 2 } } } };
  hook(a, null, 77);
  assert.deepEqual(J(a.cde), { id: 'cdA1b2C3d4E5', r: { iron: 72, oil: 24, goods: 20, gold: 2 }, t: 77 });
  assert.deepEqual([a.stock.iron, a.stock.oil, a.stock.goods, a.au.v, a._cd], [28, 26, 10, 3, undefined]);
  /* one at a time; never more than there is; not a base's id */
  const b = { ...structuredClone(a), _cd: { pk: { id: 'cdOther000001', r: { iron: 1 } } } };
  hook(b, null, 78); assert.equal(b.cde.id, 'cdA1b2C3d4E5');
  for (const pk of [{ id: 'cdA1b2C3d4E5', r: { iron: 101 } }, { id: 'cdA1b2C3d4E5', r: { gold: 6 } }, { id: 'cbA1b2C3d4E5', r: { iron: 1 } }, { id: 'cdA1b2C3d4E5', r: {} }]) {
    const x = { ...n(), _cd: { pk } };
    hook(x, null, 79); assert.equal(x.cde, undefined, JSON.stringify(pk));
  }
  /* given back, into the stock and the bars */
  const r = { ...structuredClone(a), _cd: { rel: 'cdA1b2C3d4E5' } };
  hook(r, null, 80);
  assert.deepEqual([r.cde, r.stock.iron, r.stock.oil, r.stock.goods, r.au.v], [undefined, 100, 50, 30, 5]);
  /* let go: spent */
  const d = { ...structuredClone(a), _cd: { drop: 'cdA1b2C3d4E5' } };
  hook(d, null, 81);
  assert.deepEqual([d.cde, d.stock.iron], [undefined, 28]);
  /* another id changes nothing */
  const o = { ...structuredClone(a), _cd: { rel: 'cdOther000001' } };
  hook(o, null, 82); assert.equal(o.cde.id, 'cdA1b2C3d4E5');
  /* kept through a load when well formed */
  const k = {}; norm(k, { cde: a.cde }); assert.deepEqual(J(k.cde), J(a.cde));
  for (const cde of [{ ...a.cde, id: 'cb0123456789' }, { ...a.cde, r: {} }, { ...a.cde, t: 0 }, 'x']) { const z = { cde: 1 }; norm(z, { cde }); assert.equal(z.cde, undefined, JSON.stringify(cde)); }
  /* cdbPay commits one step */
  c.S.nation = { name: 'Ownerland' }; c.X.cdbPay('rel', 'cdA1b2C3d4E5');
  assert.deepEqual(J(c.committed._cd), { rel: 'cdA1b2C3d4E5' });
  /* the page's loan */
  for (const k2 of ['caCfg', 'regMs', 'toast', 'cdbEsc', 'cdbPay', 'cabSaved', 'stockNow', 'rareNow', 'lacking', 'cabCost']) assert.ok(PART.includes(k2), k2);
});

test('the docs: the phases, the builds, the ledger’s entries, the due event, the listener', () => {
  const doc = read('docs/ca-phases.md');
  for (const s of ['#814', 'functions/ca-phase-core.js', 'functions/ca-phase.js', 'functions/chat-filter.js', 'caPhase', 'caPhaseFin', 'phaseUp',
    'caForces/{uid}/dph/{model}', 'n.cde', 'phase.minutes.t1', 'phase.units', 'Forbidden Reach', 'side by side', '#816', '#867', 'test/ca-phases.test.mjs', 'test/ca-phases-e2e.mjs'])
    assert.ok(doc.includes(s), 'docs/ca-phases.md names ' + s);
  assert.ok(read('docs/ca-bureau.md').includes('docs/ca-phases.md'));
  assert.ok(read('docs/ca-forces.md').includes('dph'));
  assert.ok(read('docs/ca-resolver.md').includes('phaseUp'));
  assert.ok(read('docs/ca-ledger.md').includes('finale'));
  assert.ok(read('docs/initium-maxima/listeners.md').includes('ca.design-builds'));
});
