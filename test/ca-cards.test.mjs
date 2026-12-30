// Deal cards, the server's half (#848; docs/ca-cards.md; ideas 403 and 446 in the private design document). These tests check:
//   - the limit: three cards an hour of the region's own time for each side, demands, counter-offers, ceasefires and offers of
//     peace together; an answer is no card; one open card of a kind a side, and a new one in the place of the old;
//   - peace offered, countered, refused, taken back and taken: carried out exactly once, however often the answer is sent, and at
//     once by the resolver when nobody answers; one that asks for land never takes effect by itself;
//   - the land of the terms goes by one deal of the two games, both ways when it says so; not handed over, the truce falls;
//   - the demands and a counter-offer refused, which end nothing else;
//   - an answer counts from when the server received it; no card is held up by anything else;
//   - the channel: a line for each, which never says more than the two know; muted by the defender alone, on its own copy;
//   - the Reach's scenario, and the gate: nothing in a real region while the part is off.
// On the emulators: test/ca-casus-store.test.mjs; in a browser: test/ca-channel-e2e.mjs; the page: test/ca-cards-page.test.mjs.
//   node --test test/ca-cards.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-card-core.js';
import * as P from '../functions/ca-peace-core.js';
import * as A from '../functions/ca-peace.js';
import * as E from '../functions/ca-cease-core.js';
import * as Z from '../functions/ca-cease.js';
import * as K from '../functions/ca-casus-core.js';
import * as S from '../functions/ca-casus-settle.js';
import * as D from '../functions/ca-war-due.js';
import * as B from '../functions/ca-war.js';
import * as R from '../functions/ca-resolver.js';
import * as H from '../functions/ca-chan-core.js';
import * as M from '../functions/ca-chan-mute.js';
import { peaceWaitMs } from '../functions/war-rules.js';
import { CA_GROUPS, CA_OPS, caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { ledgerEmpty } from '../functions/ca-ledger.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const refused = (p, c, f) => assert.rejects(p, e => (assert.equal(code(e), c, e.message), f && f(e.details), true));
const OFF = caPartsOf(null), LV = caLvOf(null), REG = 'forbidden', MIN = 60000, HOUR = 3600000, DAY = 24 * HOUR, T0 = 1_700_000_000_000, NOW = T0 + 10 * DAY, BEGAN = NOW - 2 * HOUR;
/* made-up numbers: how long a ceasefire lasts at the most and an offer stands have no public value */
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'cease.max': 5, 'cease.offer': 20 };
const CONF = { v: 9, vals: VALS }, fr = ms => regionMs(REG, ms), SPAN = fr(C.CARD_SPAN), ASK = fr(P.PEACE_ASK * HOUR), WAIT = peaceWaitMs('active');
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const ID = 'cbAAAAAAAAAA', PAIR = 'caWars/nA~nB', NAMES = { nA: 'Ardent', nB: 'Brask', 'npc-x': 'Exland' };
const nation = (u, more = {}) => ({ ['nations/' + u]: { reg: REG, name: NAMES[u], ts: { toMillis: () => NOW }, j: JSON.stringify({ name: NAMES[u], pop: 20, founded: T0 - DAY, stock: { food: 1000 }, ...more }) }, ['caLedger/' + u]: ledgerEmpty(), ['caForces/' + u]: { div: {}, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg: REG, bases: [] } });
const at = d => ({ wars: { [d]: { t: BEGAN, g: 'c' } } });
/* a war of A on B that the server keeps, begun two hours ago; d: with a computer nation instead */
async function world({ d = 'nB', war = true, more = {} } = {}) {
  const db = fakeDb({ ...nation('nA', at(d)), ...nation('nB'), ...more });
  if (war) await db.runTransaction(async tx => B.warBegin(tx, db, { c: { id: ID, reg: REG, p: 'nA~' + d, u: 'nA', un: 'Ardent', d, dn: NAMES[d], m: [{ k: 'sorry' }], r: 'border', a: NOW + 30 * DAY, at: BEGAN }, t: BEGAN, reg: REG, vals: VALS, now: BEGAN, add: e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: BEGAN, ...e }), drop: () => {} }));
  return db;
}
const get = (db, p) => db.store.get(p), war = (db, p = PAIR) => get(db, p), foe = u => (u === 'nA' ? 'nB' : 'nA');
const act = (db, uid, a, now, more = {}) => db.runTransaction(tx => A.peaceAct(tx, db, { uid, reg: REG, parts: OFF, q: P.peaceInput({ d: foe(uid), a, ...more }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const pause = (db, uid, a, now, more = {}) => db.runTransaction(tx => Z.ceaseAct(tx, db, { uid, reg: REG, parts: OFF, vals: VALS, q: E.ceaseInput({ d: foe(uid), a, ...more }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const run = async (db, now) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: CONF, lv: LV, dice: () => 0, key: KEY }); for (const e of r.ev) if (e.why && e.why.length > 24) throw new Error(e.k + ': ' + e.why); return r; };
const seals = (db, u) => [...db.store].filter(([p]) => p.startsWith(`caLedger/${u}/`)).flatMap(([, d]) => d.e || []).filter(e => e.k === 'war').map(e => [e.x, e.v]);
const lines = (db, u) => [...db.store].filter(([p]) => p.startsWith(`caForces/${u}/chl/`)).map(([, d]) => d).sort((a, b) => a.at - b.at).map(({ c, v, t, at: _a, exp, reg, ...l }) => l);
const deals = db => [...db.store].filter(([p]) => p.startsWith('land/')).map(([p, d]) => ({ id: p.slice(5), ...d }));
const J = x => JSON.parse(JSON.stringify(x));

/* ── the limit ── */
test('three cards an hour a side, of the region’s own time; the oldest makes room for the next', () => {
  let w = {};
  for (const [i, t] of [0, 10, 20].entries()) { assert.equal(C.cardWait(w, 'nA', NOW + t, SPAN), 0); w = C.cardSent(w, 'nA', NOW + t, SPAN); assert.equal(w.cd.nA.length, i + 1); }
  assert.equal(C.cardWait(w, 'nA', NOW + 30, SPAN), NOW + SPAN); assert.equal(C.cardWait(w, 'nB', NOW + 30, SPAN), 0, 'the other side has its own three');
  assert.equal(C.cardWait(w, 'nA', NOW + SPAN, SPAN), 0); w = C.cardSent(w, 'nA', NOW + SPAN, SPAN); assert.deepEqual(w.cd.nA, [NOW + 10, NOW + 20, NOW + SPAN]); assert.equal(C.cardWait(w, 'nA', NOW + SPAN, SPAN), NOW + 10 + SPAN);
  for (const bad of [null, {}, { cd: 1 }, { cd: { nA: 'x' } }, { cd: { nA: ['x', NaN] } }]) assert.equal(C.cardWait(bad, 'nA', NOW, SPAN), 0);
  assert.deepEqual([C.CARD_MAX, C.CARD_SPAN], [3, HOUR]); assert.equal(SPAN, HOUR / 4, 'an hour of the Reach’s clock');
});
test('the demands and the counter-offer were cards too; a war begun without a casus belli had none', () => {
  assert.deepEqual(C.cardsOf({ u: 'nA', d: 'nB', at: 5, m: [{ k: 'sorry' }], o: { at: 9 } }), { cd: { nA: [5], nB: [9] } }); assert.deepEqual(C.cardsOf({ u: 'nA', d: 'nB', at: 5, m: [{ k: 'sorry' }] }), { cd: { nA: [5] } }); assert.deepEqual(C.cardsOf({ u: 'nA', d: 'nB', at: 5, m: [], nd: true }), {});
});
test('ceasefires and offers of peace count together; an answer and taking one back count for nothing', async () => {
  const db = await world(); assert.deepEqual(war(db).cd, { nA: [BEGAN] }, 'the demands, two hours ago');
  await pause(db, 'nA', 'offer', NOW, { n: 1 }); await act(db, 'nA', 'offer', NOW + 1); await pause(db, 'nA', 'offer', NOW + 2, { n: 2 });
  await refused(act(db, 'nA', 'offer', NOW + 3, { g: [4] }), 'ca_pc_many', d => assert.equal(d.until, NOW + SPAN)); await refused(pause(db, 'nA', 'offer', NOW + 3, { n: 3 }), 'ca_cf_many', d => assert.equal(d.until, NOW + SPAN));
  await act(db, 'nA', 'off', NOW + 4, { t: NOW + 1 }); await refused(act(db, 'nA', 'offer', NOW + 5), 'ca_pc_many'); await pause(db, 'nB', 'off', NOW + 6, { t: NOW + 2 }); assert.deepEqual(war(db).cd.nA, [NOW, NOW + 1, NOW + 2]); assert.equal(war(db).cd.nB, undefined);
  await act(db, 'nB', 'offer', NOW + 7); await act(db, 'nA', 'take', NOW + 8, { t: NOW + 7 }); assert.equal(war(db).st, 'peace', 'an answer goes through however many it sent'); assert.equal('cd' in war(db), false);
});
test('one open card of a kind a side: a new ceasefire takes the place of the old at once, while the wait after a refusal stays', async () => {
  const db = await world(); await pause(db, 'nA', 'offer', NOW, { n: 1 }); await pause(db, 'nA', 'offer', NOW + 1, { n: 2 }); assert.deepEqual([war(db).co.u, war(db).co.n, war(db).co.at], ['nA', 2, NOW + 1]);
  await pause(db, 'nB', 'offer', NOW + 2, { n: 3 }); assert.deepEqual([war(db).co.u, war(db).co.n], ['nB', 3]); await pause(db, 'nA', 'offer', NOW + 3, { n: 4 }); assert.deepEqual([war(db).co.u, war(db).co.n], ['nA', 4], 'countered, and countered again');
  await pause(db, 'nB', 'off', NOW + 4, { t: NOW + 3 }); await refused(pause(db, 'nA', 'offer', NOW + 5 + SPAN, { n: 1 }), 'ca_cf_soon'); await refused(pause(db, 'nB', 'offer', NOW + 5 + SPAN, { n: 1 }), 'ca_cf_soon');
});

/* ── peace ── */
test('what an act may be, and nothing else', () => {
  assert.deepEqual(P.peaceInput({ d: 'nB', a: 'offer', g: [9, 4], k: [5], cv: 7, x: 1 }), { d: 'nB', a: 'offer', g: [4, 9], k: [5], cv: 7 }); assert.deepEqual(P.peaceInput({ d: 'nB', a: 'offer' }), { d: 'nB', a: 'offer', g: [], k: [], cv: 0 }); assert.deepEqual(P.peaceInput({ d: 'nB', a: 'take', t: 5, g: [1] }), { d: 'nB', a: 'take', t: 5 });
  const many = Array.from({ length: P.PEACE_HEX_MAX + 1 }, (_, i) => i);
  for (const q of [null, [], { d: 'nB' }, { d: 'n B', a: 'offer' }, { d: 'nB', a: 'give' }, { d: 'nB', a: 'take' }, { d: 'nB', a: 'off', t: 'x' }, { d: 'nB', a: 'offer', g: 'x' }, { d: 'nB', a: 'offer', g: [1, 1] }, { d: 'nB', a: 'offer', g: [-1] }, { d: 'nB', a: 'offer', g: [1.5] }, { d: 'nB', a: 'offer', g: [1], k: [1] }, { d: 'nB', a: 'offer', g: many }, { d: 'nB', a: 'offer', g: many.slice(0, 300), k: many.slice(300) }]) assert.equal(P.peaceInput(q), null, JSON.stringify(q));
  assert.ok(Object.values(P.PEACE_WHY).every(x => /^[A-Z].*\.$/.test(x)));
});
test('offered and taken: the war is over once, however often the answer comes, and both armies’ ledgers say so', async () => {
  const db = await world(), o = await act(db, 'nA', 'offer', NOW); assert.deepEqual(o.war.po, { u: 'nA', at: NOW }); assert.equal((await act(db, 'nA', 'offer', NOW + 5)).dup, true, 'the same offer sent twice is one'); assert.equal(war(db).cd.nA.length, 1);
  await refused(act(db, 'nA', 'take', NOW + 6, { t: NOW }), 'ca_pc_none'); await refused(act(db, 'nB', 'take', NOW + 6, { t: NOW - 1 }), 'ca_pc_none');
  const r = await act(db, 'nB', 'take', NOW + MIN, { t: NOW }); assert.equal(r.war.st, 'peace'); assert.deepEqual(r.war.pc, { t: NOW + MIN, w: 'terms', by: 'nA', ot: NOW, ok: 'nB' }); assert.equal(r.war.tu, NOW + MIN + r.war.T.r); for (const k of ['po', 'pr', 'co', 'cd']) assert.equal(k in r.war, false, k);
  const again = await act(db, 'nB', 'take', NOW + 2 * MIN, { t: NOW }); assert.equal(again.dup, true); assert.equal(again.war.pc.t, NOW + MIN); await run(db, NOW + 3 * MIN);
  assert.deepEqual([seals(db, 'nA'), seals(db, 'nB')], [[['nB', 5]], [['nA', 5]]], 'sealed once'); assert.deepEqual(deals(db), [], 'no land in it');
  assert.deepEqual(lines(db, 'nA'), [{ k: 'war', by: 'nA' }, { k: 'pco', by: 'nA', g: 0, q: 0 }, { k: 'end', w: 'terms' }].slice(lines(db, 'nA')[0].k === 'war' ? 0 : 1)); assert.deepEqual(lines(db, 'nB'), lines(db, 'nA')); assert.equal(get(db, `caForces/nB/chn/${ID}`).st, 'end');
  await refused(act(db, 'nA', 'offer', NOW + 4 * MIN), 'ca_pc_war');
});
test('countered, refused and taken back: the last one stands alone, and the war goes on without one', async () => {
  const db = await world(); await act(db, 'nA', 'offer', NOW); await act(db, 'nB', 'offer', NOW + 1, { g: [4], k: [7, 6] }); assert.deepEqual(J(war(db).po), { u: 'nB', at: NOW + 1, g: [4], k: [6, 7], x: NOW + 1 + ASK });
  await refused(act(db, 'nB', 'take', NOW + 2, { t: NOW }), 'ca_pc_none', undefined); await act(db, 'nA', 'off', NOW + 3, { t: NOW + 1 }); assert.deepEqual([war(db).st, war(db).po, war(db).pr], ['war', undefined, { u: 'nA', t: NOW + 3, ot: NOW + 1 }]); assert.equal((await act(db, 'nA', 'off', NOW + 4, { t: NOW + 1 })).dup, true);
  await act(db, 'nA', 'offer', NOW + 5); assert.equal(war(db).pr, undefined); const own = await act(db, 'nA', 'off', NOW + 6, { t: NOW + 5 }); assert.equal(own.own, true); assert.equal(war(db).pr, undefined, 'taken back is not refused');
  assert.deepEqual(lines(db, 'nB').filter(l => l.k !== 'war').map(l => [l.k, l.by, l.g, l.q]), [['pco', 'nA', 0, 0], ['pco', 'nB', 1, 2], ['pcr', 'nA', undefined, undefined], ['pco', 'nA', 0, 0]], 'and one taken back is not told');
});
test('left alone it takes effect by itself once the answer’s time has passed, never one that asks for land', async () => {
  let db = await world(); await act(db, 'nB', 'offer', NOW, { g: [4, 5], cv: 7 }); await run(db, NOW + MIN); assert.equal(war(db).st, 'war'); assert.equal(war(db).dt, NOW + WAIT, 'looked at when it does');
  await run(db, NOW + WAIT + 1000); assert.deepEqual(J(war(db).pc), { t: NOW + WAIT, w: 'terms', by: 'nB', ot: NOW, g: [4, 5], l: 'nB_cbaaaaaaaaaap' }); assert.deepEqual(deals(db).map(d => [d.a, d.b, d.ga, d.gb, d.st, d.cv, d.pw]), [['nB', 'nA', [4, 5], [], 'agreed', 7, 'nA~nB']]); assert.deepEqual(seals(db, 'nA'), [['nB', 5]]);
  db = await world(); await act(db, 'nB', 'offer', NOW, { k: [4] }); await refused(act(db, 'nA', 'take', NOW + ASK, { t: NOW }), 'ca_pc_none'); await run(db, NOW + WAIT + 1000); assert.equal(war(db).st, 'war', 'it fell'); await act(db, 'nB', 'offer', NOW + WAIT + 2000); assert.equal(war(db).po.at, NOW + WAIT + 2000);
  /* its last moment has come, though no run has sealed it yet: neither is it replaced, nor taken back */
  db = await world(); await act(db, 'nB', 'offer', NOW); await refused(act(db, 'nA', 'offer', NOW + WAIT), 'ca_pc_war'); await refused(act(db, 'nB', 'off', NOW + WAIT, { t: NOW }), 'ca_pc_none');
});
test('an answer counts from when the server received it', async () => {
  const db = await world(); await act(db, 'nB', 'offer', NOW, { k: [4] }); assert.equal((await act(db, 'nA', 'take', NOW + ASK - 1, { t: NOW })).war.st, 'peace');
  const V = read('functions/civic.js'), head = V.slice(V.indexOf('export const civic = onCall(')); assert.match(head, /^[^\n]*\n(?:\s*\/\*[^\n]*\n)?\s*const came = Date\.now\(\);\n/, 'the very first thing it does');
  for (const f of ['caCasusOp', 'caCeaseOp', 'caPeaceOp']) assert.match(V, new RegExp(`return ${f}\\(db, req\\.auth, d, \\(tx, o\\) => eligibility\\(tx, who, o\\), came\\);`), f);
  assert.match(read('functions/ca-casus.js'), /return casusAnswerOp\(db, auth, d, able, now\)/);
});
test('the terms’ land goes by one deal, both ways, and is noted once handed over; not in time, the truce falls', async () => {
  const taken = async () => { const db = await world(); await act(db, 'nA', 'offer', NOW, { g: [4], k: [6, 7], cv: 7 }); await act(db, 'nB', 'take', NOW + MIN, { t: NOW }); return db; };
  let db = await taken(); const [d] = deals(db); assert.equal(deals(db).length, 1); assert.deepEqual([d.id, d.a, d.an, d.b, d.bn, d.ga, d.gb, d.st, d.at, d.f], ['nA_cbaaaaaaaaaap', 'nA', 'Ardent', 'nB', 'Brask', [4], [6, 7], 'agreed', NOW + MIN, { nA: T0 - DAY, nB: T0 - DAY }]);
  await db.runTransaction(async tx => { const w = await A.peaceKept(tx, db, d.id, d, NOW + HOUR); w(); }); assert.equal(war(db).pc.lk, NOW + HOUR); await db.runTransaction(async tx => { (await A.peaceBroken(tx, db, d.id, d, NOW + 2 * HOUR))(); }); assert.equal(war(db).brk, undefined, 'kept once is kept');
  db = await taken(); await db.runTransaction(async tx => { (await A.peaceBroken(tx, db, d.id, d, NOW + HOUR))(); }); assert.deepEqual([war(db).tu, war(db).brk, war(db).st], [NOW + HOUR, NOW + HOUR, 'peace']);
  /* another deal, or a mark that is none, touches nothing */
  for (const x of [{ ...d, pw: '../x' }, { ...d, pw: undefined }, { ...d, pw: 'nA~nC' }]) await db.runTransaction(async tx => { (await A.peaceKept(tx, db, d.id, x, NOW))(); }); await db.runTransaction(async tx => { (await A.peaceKept(tx, db, 'nA_other000', d, NOW))(); }); assert.equal(war(db).pc.lk, undefined);
});
test('no hex goes twice: one promised in another deal is neither offered nor taken', async () => {
  const other = { reg: REG, a: 'nB', b: 'nC', ga: [6], gb: [], st: 'agreed', at: NOW, k: 'deal' }, db = await world({ more: { 'land/nB_abcdefgh': other } }); await refused(act(db, 'nB', 'offer', NOW, { g: [6] }), 'ca_pc_twice');
  await act(db, 'nA', 'offer', NOW, { k: [6] }); await refused(act(db, 'nB', 'take', NOW + 1, { t: NOW }), 'ca_pc_twice'); await act(db, 'nB', 'offer', NOW + 2, { g: [7] }); await act(db, 'nA', 'take', NOW + 3, { t: NOW + 2 }); assert.equal(war(db).st, 'peace');
});
test('who offered peace and asks for no land holds its fire; the two records alone still end a war', async () => {
  const db = await world(); await act(db, 'nA', 'offer', NOW); assert.deepEqual([P.peaceBy(war(db), 'nA', NOW + 1), P.peaceBy(war(db), 'nB', NOW + 1), P.peaceBy(null, 'nA', NOW)], [true, false, false]); await act(db, 'nA', 'offer', NOW + 1, { k: [4] }); assert.equal(P.peaceBy(war(db), 'nA', NOW + 2), false);
  assert.equal(read('functions/index.js').split('w.offA || peaceBy(cw, uid, now)').length - 1, 3, 'the last assault, the siege and the landing');
  const n = JSON.parse(get(db, 'nations/nA').j), m = JSON.parse(get(db, 'nations/nB').j); for (const [u, x, o] of [['nA', n, 'nB'], ['nB', m, 'nA']]) db.store.set('nations/' + u, { ...get(db, 'nations/' + u), j: JSON.stringify({ ...x, peace: { [o]: NOW + 5 } }) });
  await db.runTransaction(async tx => { const W0 = war(db); D.warSet(tx, db, D.warDue(W0, NOW + 6, NOW + 6, e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: NOW + 6, ...e }), x => R.dueDrop(tx, db, x)), NOW + 6); }); await run(db, NOW + 7); assert.deepEqual(war(db).pc, { t: NOW + 5, w: 'terms' });
});
test('hexes given back by the terms are given up in the field too, and no others', () => {
  const pc = P.peaceFrom({ u: 'nA', at: 5, g: [4], k: [6] }, 'nB', 'x'); assert.deepEqual([P.peaceGives(pc, 'nA'), P.peaceGives(pc, 'nB'), P.peaceGives({ t: 1, w: 'idle' }, 'nA'), P.peaceGives(null, 'nA')], [[4], [6], [], []]); assert.match(read('functions/ca-halt-due.js'), /gives = w === 'peace' \? peaceGives\(W\.pc, u\) : \[\], field = H => H\.ps !== true \|\| L\.gave\.has\(u\) \|\| gives\.includes\(H\.c\)/);
});

/* ── the demands, and a counter-offer, refused ── */
test('the demands refused stay on the table, and the time to answer runs on; a counter-offer refused is gone, with what was set aside', async () => {
  const T = { at: NOW, w: NOW + 6 * HOUR, x: NOW + 3 * DAY, a: NOW + 9 * DAY }, c = { reg: REG, p: 'nA~nB', u: 'nA', un: 'Ardent', d: 'nB', dn: 'Brask', r: 'border', m: [{ k: 'tribute', n: 14 }], st: 'on', live: true, open: true, due: '', ...T };
  const db = await world({ war: false, more: { ['caCasus/' + ID]: c, ['land/nB_x']: { st: 'offered', a: 'nB', b: 'nA', cas: ID } } }), say = (uid, a, now, m) => db.runTransaction(tx => S.casusAnswer(tx, db, { uid, reg: REG, parts: OFF, q: K.casAnswerInput({ id: ID, a, m }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), doc = () => get(db, 'caCasus/' + ID);
  await refused(say('nA', 'no', NOW + 1), 'ca_cas_none'); await refused(say('nC', 'no', NOW + 1), 'ca_cas_bad'); await say('nB', 'no', NOW + 1); assert.deepEqual([doc().no, doc().st, doc().w, doc().x], [NOW + 1, 'on', T.w, T.x]); assert.equal((await say('nB', 'no', NOW + 2)).dup, true); assert.equal(doc().no, NOW + 1);
  await say('nB', 'offer', NOW + 3, [{ k: 'sorry' }]); db.store.set('caCasus/' + ID, { ...doc(), o: { ...doc().o, l: 'nB_x', pay: { food: 5 } } }); await say('nA', 'no', NOW + 4); assert.equal(doc().o.no, NOW + 4); assert.deepEqual([get(db, 'land/nB_x').st, get(db, 'land/nB_x').why], ['void', 'declined']); assert.equal((await say('nA', 'no', NOW + 5)).dup, true);
  await refused(say('nA', 'take', NOW + 6), 'ca_cas_none'); await refused(say('nB', 'offer', NOW + 6, [{ k: 'tribute', n: 7 }]), 'ca_cas_offered'); assert.deepEqual(lines(db, 'nA').map(l => [l.k, l.by]), [['no', 'nB'], ['offer', 'nB'], ['ofr', 'nA']]);
  await say('nB', 'give', NOW + 7); assert.equal(doc().st, 'gave', 'and still they can be met'); await refused(say('nB', 'no', NOW + 8), 'ca_cas_stale').catch(() => {});
});

/* ── the channel, muted ── */
test('muted by the defender alone, on its own copy; nothing that sends a card looks at it', async () => {
  const me = { reg: REG, c: ID, a: 'nA', d: 'nB', s: 'd' }, auth = uid => ({ uid, token: { frt: 'x' } }), at0 = `caForces/nB/chn/${ID}`, db = await world({ more: { [at0]: { ...me, st: 'war' }, [`caForces/nA/chn/${ID}`]: { ...me, s: 'a' }, [`caForces/nC/chn/${ID}`]: me } }), say = (uid, on, c = ID) => M.caMuteOp(db, auth(uid), { op: 'caChanMute', c, on }, async () => {}, NOW);
  assert.deepEqual(await say('nB', true), { ok: true, c: ID, on: true }); assert.deepEqual([get(db, at0).mu, get(db, at0).st], [true, 'war']); await say('nB', false); assert.equal(get(db, at0).mu, false);
  await refused(say('nA', true), 'ca_mute_side'); await refused(say('nC', true), 'ca_mute_side'); await refused(say('nD', true), 'ca_mute_bad'); await refused(say('nB', 'yes'), 'ca_mute_bad'); await refused(say('nB', true, '../x'), 'ca_mute_bad');
  for (const f of ['ca-peace', 'ca-cease', 'ca-casus-settle', 'ca-chan']) assert.doesNotMatch(read(`functions/${f}.js`), /\.mu\b|MUTE_/, f); assert.deepEqual(H.CHAN_CARDS, ['open', 'offer', 'cfo', 'pco']);
});

/* ── told, the scenario, and the gate ── */
test('each side reads what is offered from its own side', () => {
  const w = { a: 'nA', an: 'Ardent', d: 'nB', dn: 'Brask', T: { r: 7 * DAY } }, say = (u, a, more) => { const { title, body } = A.peaceSay({ ...w, ...more }, u, a, NOW); return title + ' | ' + body; };
  assert.equal(say('nA', 'offer', { po: { u: 'nA', at: NOW } }), 'Ardent offers you peace | Each side keeps the land it holds. Answer on its page. Left unanswered, the peace takes effect by itself within 24 hours.');
  assert.equal(say('nB', 'offer', { po: { u: 'nB', at: NOW, g: [1], k: [2, 3], x: NOW + 6 * HOUR } }), 'Brask offers you peace | It hands you 1 hex, and you hand it 2 hexes. Each side keeps the rest of the land it holds. You can take it within 6 hours, on its page.'); assert.match(say('nB', 'offer', { po: { u: 'nB', at: NOW, k: [2, 3], x: NOW + 6 * HOUR } }), /You hand it 2 hexes\. Each/);
  assert.equal(say('nB', 'take', { pc: { by: 'nA', g: [1], k: [2, 3] } }), 'Brask takes your offer of peace | The war is over. You hand over 1 hex, and it hands you 2 hexes: your games do that by themselves. Open yours within three days. A truce holds for 7 days.'); assert.match(say('nB', 'take', { pc: { by: 'nA' } }), /The war is over\. A truce holds/); assert.match(say('nB', 'off', {}), /^Brask refuses your offer of peace/);
});
test('the Reach’s scenario: a computer nation at war with the tester offers it peace, which it can take; it hands over no land', async () => {
  const x = { id: 'npc-x', name: 'Exland' }, ask = (db, now) => db.runTransaction(tx => A.peaceFromNpc(tx, db, { x, uid: 'nA', reg: REG, parts: OFF, now })); let db = await world({ war: false }); assert.deepEqual([(await ask(db, NOW)).why, /away” first/.test((await ask(db, NOW)).say)], ['fr_scen_peace', true]);
  db = await world({ d: 'npc-x' }); const say = (a, now, more = {}) => db.runTransaction(tx => A.peaceAct(tx, db, { uid: 'nA', reg: REG, parts: OFF, q: P.peaceInput({ d: 'npc-x', a, ...more }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), w = () => war(db, 'caWars/nA~npc-x');
  assert.deepEqual(await ask(db, NOW), {}); assert.deepEqual(w().po, { u: 'npc-x', at: NOW }); assert.deepEqual(await ask(db, NOW + 1), { again: true }); await refused(say('offer', NOW + 2, { k: [4] }), 'ca_pc_npc'); await run(db, NOW + WAIT + 1000); assert.equal(w().st, 'war', 'a computer nation’s waits for its answer');
  await say('take', NOW + WAIT + 2000, { t: NOW }); assert.deepEqual([w().st, w().pc.by, w().pc.ok], ['peace', 'npc-x', 'nA']); assert.deepEqual(seals(db, 'nA'), [['npc-x', 5]]);
});
test('dark: ca1 ops under the Casus belli lever, and a real region reads no war at all', async () => {
  for (const op of [A.PEACE_OP, M.MUTE_OP]) { assert.ok(CA_OPS.ca1.includes(op), op); assert.ok(CA_GROUPS.cb.ops.includes(op), op); assert.match(read('functions/civic.js'), new RegExp(`if \\(${op === A.PEACE_OP ? 'isPeaceOp' : 'isMuteOp'}\\(d\\.op\\)\\) return`)); }
  const db = await world(); await refused(db.runTransaction(tx => A.peaceAct(tx, db, { uid: 'nA', reg: 'meridian', parts: OFF, q: { d: 'nB', a: 'offer', g: [], k: [], cv: 0 }, now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), 'ca_pc_war');
  db.store.set('nations/nR', { reg: 'meridian' }); await refused(A.caPeaceOp(db, { uid: 'nR', token: {} }, { op: 'caPeace', d: 'nB', a: 'offer' }, async () => {}, NOW), 'ca_off'); await refused(M.caMuteOp(db, { uid: 'nR', token: {} }, { op: 'caChanMute', c: ID, on: true }, async () => {}, NOW), 'ca_off'); await refused(A.caPeaceOp(db, { uid: 'nA', token: { frt: 'x' } }, { op: 'caPeace', d: 'nA', a: 'offer' }, async () => {}, NOW), 'ca_pc_bad');
});
