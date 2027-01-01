// "Keep your army, or stand it down?" (#809; functions/ca-stand-core.js, functions/ca-stand.js, docs/ca-stand.md), from the files alone.
// This checks that:
//   - the question stands from Muster Day until it is answered, or a week of the region's time after it was first shown; never for a
//     nation that was not mustered;
//   - the units asked about are Muster Day's that are still there, by the ledger's own entries: what was lost or deserted since is off,
//     what the player built is never among them, and a tester's history from before the muster does not count;
//   - they leave Muster Day's divisions first, the oldest marks first; a division left empty goes, one with other units stays; one that
//     is needed and is away, in a drill, in refit or under siege stops it all;
//   - a property over 300 drawn armies: exactly those units go, the record left holds no more than the ledger;
//   - the refund is the specification's for every size, each material rounded up once;
//   - the answer and the refund are sealed in the ledger in one transaction, every seal sound; sent twice it pays once; refused late,
//     from an older revision, answered otherwise, in a real region while ca1 is off; nothing is written by a refusal;
//   - the city's military buildings that moved into the base (#808) stay there, and so does their mark;
//   - the op is ca1's, paced and dispatched behind the gate; the page asks once, at the first visit, and only where ca1 is on.
// On the emulators: test/ca-stand-store.test.mjs (test:admin). In a browser: test/ca-stand-e2e.mjs.
//   node --test test/ca-stand.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as C from '../functions/ca-stand-core.js';
import * as S from '../functions/ca-stand.js';
import * as M from '../functions/ca-muster-day.js';
import { musterCfg, musterOf } from '../functions/ca-muster.js';
import { ledgerCounts, ledgerEmpty, ledgerNext, ledgerVerify, LEDGER_KINDS } from '../functions/ca-ledger.js';
import { layoutOf, layoutRecord, slotCount } from '../functions/ca-div-core.js';
import { CA_OPS, caPartOf } from '../functions/ca-gate.js';
import { fakeDb } from './ca-fake-db.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const VALS = Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, 'def' in e ? e.def : null])), CFG = { v: 3, vals: VALS };
const RIFLE = 'boltRifle', TANK = 'landship', DAY = 864e5, T0 = 1_800_000_000_000, FR = 'forbidden', ON = { ca1: true };
const code = e => e && e.details && e.details.code;
const sl = (m, c, more = {}) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0, ...more });
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

/* ── the question ── */
test('the question stands until it is answered, or a week after it was first shown', () => {
  const at = (mu, now = 50) => C.standWhy({ mu }, now);
  assert.equal(C.standWhy(null, 5), 'ca_sd_none'); assert.equal(C.standWhy({}, 5), 'ca_sd_none'); assert.equal(at({ t: 1 }), '', 'however long ago the muster was');
  assert.equal(at({ t: 1, q: { t: 40, x: 50 } }), '', 'to the last moment'); assert.equal(at({ t: 1, q: { t: 40, x: 49 } }), 'ca_sd_late');
  for (const k of ['keep', 'down', 'none']) assert.equal(at({ t: 1, q: { t: 1, x: 2 }, a: { k } }), 'ca_sd_done');
  assert.equal(C.STAND_DAYS, M.MUSTER_MOVE_DAYS, 'as long as the free move of the base');
  for (const c of ['none', 'done', 'late', 'stale', 'away', 'drill', 'refit', 'siege', 'bad', 'nation']) assert.match(C.STAND_WHY['ca_sd_' + c], /^[A-Z].*\.$/);
  assert.deepEqual(C.standInput({ a: 'see', rv: 'x' }), { a: 'see' }); assert.deepEqual(C.standInput({ a: 'keep' }), { a: 'keep' }); assert.deepEqual(C.standInput({ a: 'down', rv: 4 }), { a: 'down', rv: 4 });
  for (const d of [null, {}, { a: 'none' }, { a: 'down' }, { a: 'down', rv: -1 }, { a: 'down', rv: 1.5 }]) assert.equal(C.standInput(d), null);
});

test('the units it is about: Muster Day’s, less what left since; never what the player built, nor what was there before', () => {
  let head = ledgerEmpty(); const E = [], put = (o, ...entries) => { const x = ledgerNext(head, entries, { now: T0, o }); head = x.head; E.push(...x.sealed); };
  assert.deepEqual(C.standLeft([], 'muster'), {});
  put('frTool', { k: 'build', m: RIFLE, mk: 1, c: 9 }); put('resolver', { k: 'lose', m: RIFLE, mk: 1, c: 4 });
  put('muster', { k: 'build', m: RIFLE, mk: 1, c: 30 }, { k: 'build', m: TANK, mk: 1, c: 15 }, { k: 'base', x: 'B', v: 1 });
  assert.deepEqual(C.standLeft(E, 'muster'), { [RIFLE]: 30, [TANK]: 15 }, 'a tester’s battles before it do not count');
  put('orderUp', { k: 'build', m: RIFLE, mk: 1, c: 20 }, { k: 'build', m: 'assaultRifle', mk: 1, c: 5 }); put('resolver', { k: 'lose', m: RIFLE, mk: 1, c: 7 }, { k: 'lose', m: 'assaultRifle', mk: 1, c: 2 }); put('morale', { k: 'desert', m: TANK, mk: 1, c: 3 });
  put('refitUp', { k: 'refit', m: RIFLE, mk: 1, to: 2, c: 10 });
  assert.deepEqual(C.standLeft(E, 'muster'), { [RIFLE]: 23, [TANK]: 12 }, 'a refit takes none away');
  put('resolver', { k: 'lose', m: TANK, mk: 1, c: 12 }); assert.deepEqual(C.standLeft(E, 'muster'), { [RIFLE]: 23 });
});

/* ── off the layout ── */
const lay = (div, rs = {}, loose = {}) => ({ divs: J(div), rs: J(rs), loose: J(loose), home: 'B', bases: ['B', 'B2'] });
const D = (n, at, s, more = {}) => ({ b: 'B', n, at, s, ...more });
const take = (L, want, more = {}) => C.standTake(L, want, { mt: T0, ...more });
test('they leave Muster Day’s own divisions first, and a division left empty goes with them', () => {
  const L = lay({ X: D(3, T0 + 5, [sl(RIFLE, 20)]), A: D(1, T0, [sl(RIFLE, 15), sl(TANK, 8)], { g: true }), B: D(2, T0, [sl(RIFLE, 15), sl(TANK, 7)]) }, { B: [sl(RIFLE, 6)] }), was = J(L);
  const r = take(L, { [RIFLE]: 30, [TANK]: 15 });
  assert.deepEqual(J(L), was, 'the layout given is not changed'); assert.deepEqual([r.n, r.divs, Object.keys(r.L.divs)], [45, ['A', 'B'], ['X']]); assert.deepEqual(J(r.L.rs), was.rs); assert.deepEqual(r.gone, [{ m: RIFLE, mk: 1, c: 30 }, { m: TANK, mk: 1, c: 15 }]);
  /* units the player put in with them stay where they are, and so does the division */
  const k = take(lay({ A: D(1, T0, [sl(RIFLE, 15), sl('assaultRifle', 4)], { g: true }), B: D(2, T0, [sl(RIFLE, 25)]) }), { [RIFLE]: 30 });
  assert.deepEqual([k.n, k.divs], [30, []]); assert.deepEqual([k.L.divs.A.s.map(s => s.m), k.L.divs.A.g, k.L.divs.B.s[0].u], [['assaultRifle'], true, { 1: 10 }]);
  /* then units in no battalion, the reserves, and last the divisions formed since; a division that was empty before stays */
  const far = take(lay({ X: D(3, T0 + 5, [sl(RIFLE, 20)]), E: D(4, T0 + 6, []) }, { B: [sl(RIFLE, 6)] }, { [RIFLE]: { 1: 4 } }), { [RIFLE]: 12 });
  assert.deepEqual([far.n, far.L.loose, far.L.rs, far.L.divs.X.s[0].u, far.divs], [12, {}, {}, { 1: 18 }, []]); assert.ok(far.L.divs.E);
});
test('the oldest marks first; the peak goes down with them, and battered units leave by their share', () => {
  const r = take(lay({ A: D(1, T0, [sl(RIFLE, 30, { u: { 2: 12, 1: 18 }, pk: 34, bt: 10, wc: 5, wh: 9, x: 1.5 })]) }), { [RIFLE]: 20 }), s = r.L.divs.A.s[0];
  assert.deepEqual(r.gone, [{ m: RIFLE, mk: 1, c: 18 }, { m: RIFLE, mk: 2, c: 2 }]); assert.deepEqual([s.u, s.pk, s.bt, s.wc, s.x], [{ 2: 10 }, 14, 3, 5, 1.5]);
  assert.equal(take(lay({ A: D(1, T0, [sl(RIFLE, 4, { bt: 1 })]) }), { [RIFLE]: 1 }).L.divs.A.s[0].bt, undefined);
});
test('one that is needed and cannot be reached stops it all; one that is not needed does not', () => {
  const why = (more, s = {}, o = {}) => take(lay({ A: D(1, T0, [sl(RIFLE, 10, s)], more) }), { [RIFLE]: 10 }, o).why, dl = { t: 5, end: 9, xp: 0.1, cv: 1, due: 'd1' };
  assert.equal(why({}), undefined); assert.equal(why({ mr: 'm1' }), 'ca_sd_away'); assert.equal(why({ dl }), 'ca_sd_drill'); assert.equal(why({ dl: { t: 5 } }), undefined, 'the wait after a drill is none'); assert.equal(why({}, { rf: { id: 'cfAAAAAAAAAA_0' } }), 'ca_sd_refit');
  assert.equal(why({}, {}, { siege: ['B'] }), 'ca_sd_siege'); assert.equal(why({}, {}, { siege: ['B2'] }), undefined); assert.equal(take(lay({}, { B: [sl(RIFLE, 10)] }), { [RIFLE]: 3 }, { siege: ['B'] }).why, 'ca_sd_siege');
  const ok = take(lay({ A: D(1, T0, [sl(RIFLE, 10)]), X: D(2, T0 + 1, [sl(RIFLE, 10)], { mr: 'm1' }) }), { [RIFLE]: 10 }); assert.deepEqual([ok.why, ok.n], [undefined, 10]);
});
test('300 drawn armies: exactly the units asked about go, and what is left is the ledger’s to the unit', () => {
  const rnd = seeded(809), int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  for (let i = 0; i < 300; i++) {
    const counts = {}, add = (m, u) => { for (const [mk, c] of Object.entries(u)) { counts[m] = counts[m] || {}; counts[m][mk] = (counts[m][mk] || 0) + c; } };
    const slot = () => { const m = [RIFLE, TANK, 'assaultRifle'][int(0, 2)], u = { 1: int(1, 20), ...(rnd() < 0.4 ? { [int(2, 5)]: int(1, 9) } : {}) }, n = Object.values(u).reduce((a, b) => a + b, 0); add(m, u); return { m, x: int(0, 4000) / 1000, pk: n + int(0, 5), u, wc: 0, ...(rnd() < 0.3 ? { bt: int(1, n) } : {}) }; };
    const div = Object.fromEntries(Array.from({ length: int(0, 5) }, (_, k) => ['D' + k, { b: 'B', n: k + 1, at: k < 2 ? T0 : T0 + k, s: Array.from({ length: int(0, 4) }, slot) }])), rs = rnd() < 0.7 ? { B: Array.from({ length: int(1, 4) }, slot) } : {};
    const L = layoutOf(counts, { div, rs }, [{ id: 'B', at: 1 }]), have = m => Object.values(counts[m] || {}).reduce((a, b) => a + b, 0), want = Object.fromEntries([RIFLE, TANK].map(m => [m, int(0, have(m))]).filter(([, c]) => c));
    const r = take(L, want), by = {}; for (const g of r.gone) { by[g.m] = (by[g.m] || 0) + g.c; counts[g.m][g.mk] -= g.c; assert.ok(counts[g.m][g.mk] >= 0); }
    assert.deepEqual(by, want, 'army ' + i);
    const rec = layoutRecord(r.L), held = {}; for (const s of [...Object.values(rec.div).flatMap(d => d.s), ...Object.values(rec.rs).flat()]) { assert.ok(slotCount(s) > 0 && s.pk >= slotCount(s) && !(s.bt > slotCount(s))); for (const [mk, c] of Object.entries(s.u)) held[s.m + mk] = (held[s.m + mk] || 0) + c; }
    assert.deepEqual(held, Object.fromEntries(Object.entries(counts).flatMap(([m, a]) => Object.entries(a).filter(([, c]) => c > 0).map(([mk, c]) => [m + mk, c])).sort().map(x => x)), 'army ' + i);
    assert.deepEqual(J(layoutRecord(layoutOf(counts, rec, [{ id: 'B', at: 1 }]))), J(rec), 'read again it is the same');
    for (const id of r.divs) assert.ok(L.divs[id].s.length && !r.L.divs[id]);
  }
});

/* ── what comes back ── */
test('the refund is the specification’s for every size, each material rounded up once', () => {
  const cfg = musterCfg(k => VALS[k]).cfg, price = { [RIFLE]: cfg.price.arms, [TANK]: cfg.price.tanks };
  for (const b of [1, 2, 3, 10, 45, 120, 400, 1500]) { const P = musterOf(b, cfg), p = C.standBack(P.mix, price, VALS['muster.refund']); assert.deepEqual(p, Object.fromEntries(Object.entries(P.refund).map(([r, x]) => [r, Math.ceil(x)])), String(b)); }
  assert.equal(VALS['muster.refund'], 1, 'all of it'); assert.deepEqual(C.standBack({ [RIFLE]: 3 }, { [RIFLE]: { iron: 1.1, gold: 0 } }, 0.5), { iron: 2 }); assert.deepEqual(C.standBack({ [RIFLE]: 3 }, price, 0), {}); assert.deepEqual(C.standBack({ [RIFLE]: 10 }, { [RIFLE]: { iron: 0.1 } }, 1), { iron: 1 }, 'no last digit of a sum tips it over');
  /* the shape the game takes a refit's refund in (CRF_ONE), another for another muster */
  assert.match(S.standId('uA', T0), /^cf[A-Za-z0-9]{10}_[0-9]{1,2}$/); assert.notEqual(S.standId('uA', T0), S.standId('uA', T0 + 1)); assert.notEqual(S.standId('uA', T0), S.standId('uB', T0));
  assert.match(read('game/parts/js/2026-12-23-ca-refits.js'), /CRF_ONE=\/\^cf\[A-Za-z0-9\]\{10\}_\[0-9\]\{1,2\}\$\//);
});

/* ── the op, on a stand-in Firestore ── */
const U = 'nA', force = db => db.store.get('caForces/' + U), entries = db => [...db.store.entries()].filter(([k]) => k.startsWith(`caLedger/${U}/p/`)).flatMap(([, v]) => v.e).sort((a, b) => a.n - b.n);
async function mustered(army = 4.5, { base = true } = {}) {
  const db = fakeDb({ ['nations/' + U]: { reg: FR, army, j: JSON.stringify({ name: 'Ardent', reg: FR }) } });
  await M.musterNation(db, U, { reg: FR, row: { base: base ? { c: 77, how: 'own' } : null }, vals: VALS, cv: 3, now: T0 }); return db;
}
const run = (db, q, now = T0 + 1000, more = {}) => db.runTransaction(tx => S.standRun(tx, db, { uid: U, reg: FR, parts: ON, cfg: CFG, q, now, ...more }));
const sound = db => assert.deepEqual(ledgerVerify(db.store.get('caLedger/' + U), entries(db)), { ok: true }, 'every seal holds');
const same = async (db, f, c) => { const was = J([...db.store]); await assert.rejects(f(), e => code(e) === c, c); assert.deepEqual(J([...db.store]), was, c + ' writes nothing'); };
const seal = (db, o, ...es) => { const x = ledgerNext(db.store.get('caLedger/' + U), es, { now: T0 + 10, o }); db.store.set('caLedger/' + U, x.head); const p = `caLedger/${U}/p/0`; db.store.set(p, { e: [...db.store.get(p).e, ...x.sealed] }); };

test('looked at: what would go and what comes back; its week begins the first time, and only then', async () => {
  const db = await mustered(), r = await run(db, { a: 'see' }, T0 + 30 * DAY);
  assert.deepEqual(r, { ok: true, rv: 1, x: T0 + 30 * DAY + 7 * DAY / 4, n: 45, mix: { [RIFLE]: 30, [TANK]: 15 }, p: { iron: 165, oil: 30, goods: 53 }, s: 1, d: 2 }, 'however late the first visit, a week of the region’s own time');
  assert.deepEqual(force(db).mu.q, { t: T0 + 30 * DAY, x: r.x }); assert.equal(force(db).rv, 1, 'the divisions did not change'); const was = J([...db.store]), n = entries(db).length;
  assert.equal((await run(db, { a: 'see' }, T0 + 31 * DAY)).x, r.x); assert.deepEqual(J([...db.store]), was, 'looking again writes nothing'); assert.ok(!entries(db).some(e => e.o === 'stand') && n === entries(db).length);
});
test('kept: the choice is sealed, and nothing else changes', async () => {
  const db = await mustered(), A = J(force(db)); await run(db, { a: 'see' }); const r = await run(db, { a: 'keep' }, T0 + 2000);
  assert.deepEqual(r, { ok: true, rv: 1, n: 45 }); const B = force(db); assert.deepEqual([B.div, B.rs, B.rv, B.rfo], [A.div, A.rs, 1, undefined]); assert.deepEqual(B.mu.a, { k: 'keep', t: T0 + 2000, u: 45 }); assert.equal(B.mu.b, A.mu.b);
  const e = entries(db).filter(x => x.o === 'stand'); assert.deepEqual(e.map(({ k, x, v }) => [k, x, v]), [['stand', 'keep', 45]]); sound(db);
  assert.equal((await run(db, { a: 'keep' })).dup, true); await same(db, () => run(db, { a: 'down', rv: 1 }), 'ca_sd_done'); await same(db, () => run(db, { a: 'see' }), 'ca_sd_done');
});
test('stood down: every unit and its price sealed in one go; the base stays; sent twice it pays once', async () => {
  const db = await mustered(), base = J(db.store.get(`caForces/${U}/bas/${force(db).mu.base}`)), ids = Object.keys(force(db).div).sort(); await run(db, { a: 'see' });
  await same(db, () => run(db, { a: 'down', rv: 0 }), 'ca_sd_stale'); const r = await run(db, { a: 'down', rv: 1 }, T0 + 2000), p = { iron: 165, oil: 30, goods: 53 }, id = S.standId(U, T0);
  assert.deepEqual([r.ok, r.rv, r.n, r.p, r.army, r.rfo], [true, 2, 45, p, { div: {}, rs: {} }, [{ id, r: p, t: T0 + 2000 }]]); const A = force(db);
  assert.deepEqual([A.div, A.rs, A.rv, A.rfo, A.mu.a], [{}, {}, 2, r.rfo, { k: 'down', t: T0 + 2000, u: 45, p, r: id, cv: 3 }]); assert.deepEqual(db.store.get(`caForces/${U}/bas/${A.mu.base}`), base); assert.ok(A.mo, 'its days of morale go on');
  const e = entries(db).filter(x => x.o === 'stand'); assert.deepEqual(e.map(x => [x.k, x.x || x.m, x.v ?? x.c]), [['stand', 'down', 45], ['disband', RIFLE, 30], ['disband', TANK, 15], ['refund', 'iron', 165], ['refund', 'goods', 53], ['refund', 'oil', 30], ...ids.map(d => ['div', d, 'disband'])].map(x => x)); assert.ok(e.filter(x => x.k !== 'div').every(x => x.r === id)); assert.ok(e.every(x => x.t === e[0].t));
  assert.deepEqual(ledgerCounts(db.store.get('caLedger/' + U)), {}); sound(db); const was = J([...db.store]), again = await run(db, { a: 'down', rv: 1 }, T0 + 3000); assert.deepEqual([again.dup, again.n, again.p, again.rfo], [true, 45, p, r.rfo]); assert.deepEqual(J([...db.store]), was, 'nothing is paid twice');
  await same(db, () => run(db, { a: 'keep' }), 'ca_sd_done');
});
test('the city’s military buildings, moved into the base (#808), stay there with their mark, whichever answer comes', async () => {
  for (const a of ['keep', 'down']) {
    const db = await mustered(), b = db.store.get(`caForces/${U}/bas/${force(db).mu.base}`), lv = { barracks: 4, staff: 1 }; b.lv = 4; b.bb = Object.fromEntries(Object.entries(lv).map(([k, l]) => [k, { lv: l, mu: true, at: T0, done: T0 }]));
    force(db).mb = { t: T0 + 5, g: FR, b: force(db).mu.base, l: lv, cv: 3 }; const was = J(b), A = J(force(db)); await run(db, { a: 'see' }); await run(db, { a, rv: 1 }, T0 + 2000); const Z = J(force(db));
    assert.deepEqual(Z.mb, A.mb, a); assert.deepEqual(db.store.get(`caForces/${U}/bas/${A.mu.base}`), was, a); const rest = ({ t: _t, mu: _m, div: _d, rs: _s, rv: _r, rfo: _f, ...x }) => x; assert.deepEqual(rest(Z), rest(A), a + ': nothing else of the record changes'); sound(db);
  }
});
test('what the player built since stays, with its division; what was lost is not paid for; other refunds wait on', async () => {
  const db = await mustered(), A = force(db), [g, s] = Object.keys(A.div).sort((a, b) => A.div[a].n - A.div[b].n), old = { id: 'cfAAAAAAAAAA_0', r: { iron: 9 }, t: 1 };
  A.div[s].s.push(sl('assaultRifle', 5)); A.rfo = [old]; A.dlx = 7; A.div[g].dl = { t: 99 }; seal(db, 'orderUp', { k: 'build', m: 'assaultRifle', mk: 1, c: 5 }, { k: 'build', m: RIFLE, mk: 1, c: 10 }); seal(db, 'resolver', { k: 'lose', m: TANK, mk: 1, c: 5 }); A.div[g].s.find(x => x.m === TANK).u[1] -= 5;
  const q = await run(db, { a: 'see' }); assert.deepEqual([q.n, q.mix, q.d], [40, { [RIFLE]: 30, [TANK]: 10 }, 1]); const r = await run(db, { a: 'down', rv: q.rv });
  assert.deepEqual(r.p, q.p); assert.deepEqual([Object.keys(r.army.div), r.army.div[s].s.map(x => x.m), Object.values(r.army.rs).flat().map(x => [x.m, x.u])], [[s], ['assaultRifle'], [[RIFLE, { 1: 10 }]]]); assert.deepEqual(r.rfo.map(x => x.id), [old.id, S.standId(U, T0)]); assert.equal(force(db).dlx, 99, 'the wait between two drills outlives the division');
  assert.deepEqual(ledgerCounts(db.store.get('caLedger/' + U)), { [RIFLE]: { 1: 10 }, assaultRifle: { 1: 5 } }); sound(db);
});
test('a nation with no base stands its loose units down; one with nothing left is not asked', async () => {
  const db = await mustered(1, { base: false }); assert.equal(force(db).mu.loose, true); const q = await run(db, { a: 'see' }); assert.deepEqual([q.n, q.d], [10, 0]); const r = await run(db, { a: 'down', rv: q.rv }); assert.deepEqual([r.n, r.army], [10, { div: {}, rs: {} }]); sound(db);
  const gone = await mustered(1); seal(gone, 'quit', { k: 'desert', m: RIFLE, mk: 1, c: 7 }, { k: 'desert', m: TANK, mk: 1, c: 3 }); assert.deepEqual(await run(gone, { a: 'see' }), { ok: true, n: 0 }); assert.deepEqual(force(gone).mu.a, { k: 'none', t: T0 + 1000, u: 0 }); await same(gone, () => run(gone, { a: 'see' }), 'ca_sd_done');
});
test('refused, with nothing written: late, not mustered, a division away, a base under siege, another region, dark', async () => {
  const db = await mustered(); const q = await run(db, { a: 'see' }); for (const a of ['see', 'keep', 'down']) await same(db, () => run(db, { a, rv: 1 }, q.x + 1), 'ca_sd_late');
  Object.values(force(db).div)[0].mr = 'm1'; const w = await run(db, { a: 'see' }); assert.deepEqual([w.why, w.say, w.d, w.n], ['ca_sd_away', C.STAND_WHY.ca_sd_away, 0, 45]); await same(db, () => run(db, { a: 'down', rv: 1 }), 'ca_sd_away'); delete Object.values(force(db).div)[0].mr;
  db.store.get(`caForces/${U}/bas/${force(db).mu.base}`).sg = { o: 'nB', t: 1 }; await same(db, () => run(db, { a: 'down', rv: 1 }), 'ca_sd_siege');
  await same(db, () => run(db, { a: 'keep' }, T0 + 5, { reg: 'meridian' }), 'ca_sd_nation'); db.store.get('nations/' + U).reg = 'meridian'; for (const a of ['see', 'keep']) await same(db, () => run(db, { a }, T0 + 5, { reg: 'meridian', parts: {} }), 'ca_off');
  const none = fakeDb({ ['nations/' + U]: { reg: FR } }); for (const a of ['see', 'keep']) await same(none, () => run(none, { a }), 'ca_sd_none');
});

/* ── the wiring ── */
test('the op is ca1’s, paced and dispatched behind the gate; the ledger has its two kinds; computer nations have no such mark', () => {
  assert.equal(S.STAND_OP, 'caStand'); assert.ok(CA_OPS.ca1.includes('caStand')); assert.equal(caPartOf('caStand'), 'ca1'); assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\[[^\]]*'caStand'[^\]]*\]:\[\]\)/);
  const V = read('functions/civic.js'); assert.match(V, /^ {2}if \(!CIVIC_OPS\.has\(op\).* && !isStandOp\(op\).*\) throw/m); assert.match(V, /\.\.\.\(isStandOp\(op\) \? \[\['csd:' \+ uid, 10, 1 \/ 5\]\] : \[\]\),/);
  const gate = V.indexOf('await caGateOp(getFirestore(), req.auth, op);'), at = V.indexOf('if (isStandOp(d.op)) return caStandOp(db, req.auth, d);'); assert.ok(gate > 0 && at > gate);
  for (const k of ['stand', 'refund']) { assert.equal(LEDGER_KINDS[k].type, 'record'); assert.match(read('docs/ca-ledger.md'), new RegExp('^\\| `' + k + '` \\|', 'm')); }
  for (const k of S.STAND_KEYS) assert.ok(VALS[k] !== null && VALS[k] !== undefined, k + ' has a value'); assert.doesNotMatch(read('functions/ca-npc.js'), /\bmu:/, 'so they are never asked');
  const doc = read('docs/ca-stand.md'); for (const s of ['caStand', 'muster.refund', 'mu.q', 'mu.a', 'rfo', 'n.cfb', ...Object.keys(C.STAND_WHY)]) assert.ok(doc.includes('`' + s), 'docs/ca-stand.md names ' + s);
});

/* ── the page, with a stand-in game ── */
function game({ on = true, mu = { t: 1, b: 45, u: 45 }, over = {}, answer = {} } = {}) {
  const out = { sent: [], toasts: [], opened: [], shut: 0, takes: 0, renders: 0, loads: 0 }, on2 = {}, ticks = [], dlg = { open: false }, probe = function () {}, clock = { t: T0 };
  const ui = { open: (q, say, two) => { dlg.open = true; out.opened.push([q && q.n, say || '', !!two]); }, shut: () => { dlg.open = false; out.shut++; }, busy() {}, key: () => '' };
  const api = { request: async q => { out.sent.push(J(q)); const r = typeof answer[q.a] === 'function' ? answer[q.a]() : answer[q.a]; if (r instanceof Error) throw r; if (q.a === 'see' && r && r.n) ctx.CDV.army = { ...ctx.CDV.army, mu: { ...ctx.CDV.army.mu, q: { t: clock.t, x: r.x } } }; return r; } };
  const ctx = vm.createContext({ window: { EDICTUM_PROBE: probe, claude: { use: async () => api } }, LZ_API: {}, OBS: false, PV: false, tabPassive: false, S: { nation: { name: 'Ardent' }, mode: 'world', view: 'nation', ownIn: true, moving: '' }, CDV: { army: { mu, rv: 1, div: {} } }, CRP: { typed: 0 },
    Date: { now: () => clock.t }, caHere: () => on, admHere: () => false, regBlocked: () => false, lzMod: () => ui, lzLoad: async () => { out.loads++; return ui; }, esc: x => String(x), corCost: () => '', cabMine: () => [], peaceWhen: t => 'T+' + (t - clock.t), toast: t => out.toasts.push(t), render: () => { out.renders++; }, crfTake: () => { out.takes++; },
    setInterval: f => ticks.push(f), document: { hidden: false, addEventListener: (k, f) => { on2[k] = f; }, getElementById: id => (id === 'csd-dlg' && dlg.open ? dlg : null), querySelector: () => null }, citiesView: () => '<header>cities</header><p>Cities</p>', VIEWS_EXT: { army: () => '<header>armed forces</header><div class="cay" data-ca="ca1">divisions' } });
  Object.assign(ctx, over.ctx || {}); Object.assign(ctx.S, over.S || {}); Object.assign(ctx.document, over.doc || {}); vm.runInContext(read('game/parts/js/2027-01-10-ca-stand.js'), ctx);
  const wait = () => new Promise(r => setTimeout(r, 0)), tick = async (n = 1) => { for (let i = 0; i < n; i++) { ticks[0](); await wait(); } }, press = async k => { const el = { dataset: { csd: k } }; on2.click({ target: { closest: () => el }, preventDefault() {} }); await wait(); await wait(); };
  return { ctx, out, tick, press, clock, dlg, army: () => ctx.CDV.army };
}
const SEE = { ok: true, rv: 4, x: T0 + DAY, n: 45, mix: {}, p: {}, s: 1, d: 2 };
test('the page asks once, at the first visit: the figures, then the window', async () => {
  const g = game({ answer: { see: SEE } }); await g.tick(3); assert.deepEqual([g.out.sent, g.out.opened], [[{ op: 'caStand', a: 'see' }], [[45, '', false]]]); await g.press('later'); assert.equal(g.dlg.open, false); assert.match(g.out.toasts[0], /^You can still decide until T\+86400000, on the Cities page\.$/); await g.tick(5); assert.equal(g.out.sent.length, 1, 'never by itself again');
  /* its turn still to come, and opened from the notice meanwhile: put off, it does not open by itself after all */
  const w = game({ answer: { see: SEE } }); await w.tick(1); w.ctx.document.querySelector = () => ({}); await w.tick(2); assert.equal(w.out.opened.length, 0, 'another window is open'); await w.press('ask'); w.ctx.document.querySelector = () => null; await w.press('later'); await w.tick(4); assert.equal(w.out.opened.length, 1);
  const seen = game({ mu: { t: 1, u: 45, q: { t: 1, x: T0 + 9 } } }); await seen.tick(3); assert.equal(seen.out.sent.length, 0, 'nor on another device'); const none = game({ answer: { see: { ok: true, n: 0 } } }); await none.tick(2); assert.equal(none.out.opened.length, 0);
});
test('and never where it should not: dark, answered, over, not mustered, or while something else is going on', async () => {
  const quiet = async o => { const g = game({ answer: { see: SEE }, ...o }); await g.tick(3); return g.out.sent.length + g.out.loads; };
  assert.equal(await quiet({}), 2); assert.equal(await quiet({ on: false }), 0, 'dark: nothing is sent or fetched'); for (const mu of [undefined, null, { t: 1, a: { k: 'keep' } }, { t: 1, q: { t: 1, x: T0 - 1 } }]) assert.equal(await quiet({ mu: mu === undefined ? null : mu }), 0);
  for (const over of [{ ctx: { PV: true } }, { ctx: { OBS: true } }, { ctx: { tabPassive: true } }, { ctx: { regBlocked: () => true } }, { ctx: { admHere: () => true } }, { ctx: { CRP: { typed: T0 - 100 } } }, { S: { ownIn: false } }, { S: { moving: 'x' } }, { S: { mode: 'local' } }, { doc: { hidden: true } }, { doc: { querySelector: () => ({}) } }]) assert.equal(await quiet({ over }), 0, JSON.stringify(over));
});
test('the two answers as they are sent, and what the page does with the server’s', async () => {
  const k = game({ answer: { see: SEE, keep: { ok: true, rv: 4, n: 45 } } }); await k.tick(2); await k.press('keep'); assert.deepEqual(k.out.sent[1], { op: 'caStand', a: 'keep' }); assert.deepEqual([k.army().mu.a.k, k.dlg.open, k.out.toasts, k.out.takes], ['keep', false, ['You keep your army.'], 0]);
  const rfo = [{ id: 'cfAAAAAAAAAA_0', r: { iron: 1 } }], d = game({ answer: { see: SEE, down: { ok: true, rv: 5, n: 45, p: {}, rfo, army: { div: {}, rs: {} } } } }); await d.tick(2); await d.press('sure'); assert.deepEqual([d.out.opened.at(-1), d.out.sent.length], [[45, '', true], 1], 'asked once more first'); await d.press('back'); assert.deepEqual(d.out.opened.at(-1), [45, '', false]);
  await d.press('sure'); await d.press('down'); assert.deepEqual(d.out.sent[1], { op: 'caStand', a: 'down', rv: 4 }); assert.deepEqual([d.army().mu.a.k, d.army().rv, d.army().rfo, d.out.takes, d.dlg.open], ['down', 5, rfo, 1, false]); assert.match(d.out.toasts[0], /^45 units are stood down\./);
});
test('refused or lost on the way: it says so, and a changed army is looked at again', async () => {
  const bad = (c, m) => Object.assign(new Error(m), { code: c }), g = game({ answer: { see: SEE, down: () => bad('ca_sd_stale', 'Your army changed.'), keep: () => bad('unavailable', 'No line.') } }); await g.tick(2); await g.press('down'); assert.deepEqual(g.out.sent.map(x => x.a), ['see', 'down', 'see']); assert.deepEqual(g.out.opened.at(-1), [45, 'Your army changed.', false]); await g.press('keep'); assert.deepEqual(g.out.opened.at(-1), [45, 'No line.', false]); assert.equal(g.army().mu.a, undefined);
  const off = game({ answer: { see: () => bad('unavailable', 'No line.') } }); await off.tick(4); assert.equal(off.out.sent.length, 1, 'tried again a minute later'); assert.deepEqual(off.out.toasts, []); off.clock.t += 60001; await off.tick(1); assert.equal(off.out.sent.length, 2);
  const two = game({ answer: { see: SEE } }); await two.tick(2); two.ctx.CDV.army = { mu: { t: 1, a: { k: 'keep' } } }; await two.tick(1); assert.equal(two.dlg.open, false, 'answered in another tab');
});
test('the notice stands at the top of the Cities and Armed Forces pages while the question is open, and nowhere else', async () => {
  const q = { t: 1, x: T0 + 9 }, g = game({ mu: { t: 1, u: 45, q } }), c = g.ctx.citiesView(), a = g.ctx.VIEWS_EXT.army(); for (const h of [c, a]) assert.match(h, /^<header>[a-z ]+<\/header><button type="button" class="notice csd-note" id="csd-ask" data-csd="ask" data-ca="ca1">.*until T\+9\. .*Decide →<\/span><\/button>(<p>|<div)/);
  for (const o of [{ on: false, mu: { t: 1, q } }, { mu: { t: 1 } }, { mu: { t: 1, q, a: { k: 'keep' } } }, { mu: { t: 1, q: { t: 1, x: T0 - 1 } } }, { mu: null }]) { const x = game(o); assert.ok(!/csd/.test(x.ctx.citiesView() + x.ctx.VIEWS_EXT.army())); }
});
test('the window says what each answer means, and asks again before it cannot be undone', () => {
  const els = {}, doc = { getElementById: id => els[id] || (id === 'csd-h' ? { focus() {} } : null), createElement: () => ({ dataset: {}, set innerHTML(h) { this.h = h; } }), head: { appendChild: e => { els[e.id] = e; } }, body: { appendChild: e => { els[e.id] = e; } }, activeElement: null }, b = vm.createContext({ window: {}, document: doc });
  vm.runInContext(read('game/lazy/castand.js'), b); let army = { mu: { t: 5, u: 45 }, div: { D: { at: 5, b: 'B' } } }; const G = { CSD: {}, get CDV() { return { army }; }, esc: x => String(x), corCost: p => Object.entries(p).map(([k, v]) => `${v} ${k}`).join(', '), cabMine: () => [{ id: 'B', nm: 'Fort Ardent' }], peaceWhen: () => '14:05' };
  const u = b.window.EdictumLazy.castand(G), say = (q, ...a) => { u.open(q, ...a); return els['csd-dlg'].h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,:?])/g, '$1').trim(); }, q = { n: 45, mix: { [RIFLE]: 30, [TANK]: 15 }, p: { iron: 165, oil: 30, goods: 53 }, s: 1, d: 2, x: 1 };
  const t = say(q); assert.match(t, /^Muster Day Keep your army, or stand it down\? On Muster Day your army became 45 units at Fort Ardent: 30 Bolt-action rifles and 15 Landships\./); assert.match(t, /All 45 units are disbanded, and both divisions with them\. You get their full price back: 165 iron, 30 oil, 53 goods\. Your base stays, and your Home Guard still defends your land\./); assert.match(t, /You are asked this once\. You can answer until 14:05\. If you do not, you keep your army\./); assert.match(els['csd-dlg'].h, /role="dialog" aria-modal="true" aria-labelledby="csd-h"/); assert.equal(els['csd-dlg'].dataset.ca, 'ca1');
  assert.match(say({ ...q, n: 41, s: 0.5 }), /became 45 units at Fort Ardent\. 41 are still there: .*part of their price back/); assert.match(say(q, 'No line.', true), /^Muster Day Stand down 45 units\? No line\. They are disbanded for good, and both divisions with them\. Into your stock: 165 iron, 30 oil, 53 goods\. You cannot undo this\. Yes, stand them down Back$/);
  assert.match(say({ ...q, why: 'ca_sd_away', say: 'Call it home first.', d: 0 }), /You cannot stand it down just now\. Call it home first\./); assert.match(els['csd-dlg'].h, /data-csd="sure" disabled/);
});
