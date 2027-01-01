// A casus belli given in to, or answered with a counter-offer (#842; docs/ca-casus.md; ideas 327, 353 and 455 in the private
// design document). These tests check:
//   - the rules: what a counter-offer may be, who may answer and until when;
//   - accepted demands are carried out: land and reparations through one land deal in the giver's name, tribute until its
//     day, an alliance left and barred, an apology at once; and sealed in both armies' ledgers;
//   - a counter-offer, taken or not: with the war it falls, with the reparations set aside for it;
//   - land that is not handed over breaks the settlement, and the casus belli stands again, once;
//   - it holds both sides until its days are over, and costs nobody's reputation;
//   - "Won Without a Shot": never inside one alliance, and once in 60 days a pair;
//   - the page: giving in told line by line before it is done, the counter-offer's form, the pop-ups of both sides, the
//     boxes, the notices and the news, the tribute in both stocks, and what is set aside given back when it is refused;
//   - dark: refused in a real region while the part is off.
// The casus belli itself: test/ca-casus.test.mjs. On the emulators: test/ca-casus-store.test.mjs; in a browser:
// test/ca-casus-e2e.mjs.
//   node --test test/ca-casus-settle.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-casus-core.js';
import * as K from '../functions/ca-casus.js';
import * as S from '../functions/ca-casus-settle.js';
import * as F from '../functions/ca-forces.js';
import * as R from '../functions/ca-resolver.js';
import { LD_RULES } from '../functions/land-rules.js';
import { ledgerEmpty } from '../functions/ca-ledger.js';
import { regionLand } from '../functions/ca-bases.js';
import { caForget, caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import { warLetter } from '../functions/mail-core.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { at, page, settle } from './ca-casus-page.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const J = x => JSON.parse(JSON.stringify(x));
const OFF = caPartsOf(null), LV = caLvOf(null);
const REG = 'forbidden', REAL = 'meridian', HOUR = 3600000, DAY = 24 * HOUR, NOW = 1_800_000_000_000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN };
const conf = () => ({ v: 9, vals: VALS });
const fr = ms => regionMs(REG, ms), T = C.casTimes(VALS, NOW, fr);
const ID = 'cbAAAAAAAAAA', ID2 = 'cbBBBBBBBBBB', SORRY = [{ k: 'sorry' }], GIVE = 'nB_cbaaaaaaaaaag', OFFER = 'nB_cbaaaaaaaaaao';
const LAND = (() => { const L = regionLand(REG), out = []; for (let i = 0; i < L.length && out.length < 20; i++) if (L[i] === 1) out.push(i); return out; })();
const DEAL = [{ k: 'hex', c: [LAND[1], LAND[2], LAND[4]] }, { k: 'tribute', n: 14 }, { k: 'pay', n: 25 }];

const nation = (o, reg) => ({ reg, name: o.nm, pop: 20, army: 1, ts: { toMillis: () => NOW - 60000 }, j: JSON.stringify({ name: o.nm, pop: 20, popAt: NOW, pk: 20, founded: NOW - 60 * DAY, stock: { food: 1000, timber: 400, iron: 3, oil: 0, goods: 90000 }, ...(o.rec || {}) }) });
function world({ a = {}, b = {}, reg = REG, more = {} } = {}) {
  const side = (u, o) => ({ ['nations/' + u]: nation(o, reg), ['caLedger/' + u]: ledgerEmpty(), ['caForces/' + u]: { div: {}, rs: {}, rv: 1, reg, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [], ...(o.pub || {}) } });
  return fakeDb({ ...side('nA', { nm: 'Ardent', ...a }), ...side('nB', { nm: 'Brask', ...b }), ...more });
}
const get = (db, p) => db.store.get(p), put = (db, p, more) => db.store.set(p, { ...db.store.get(p), ...more }), cas = (db, id = ID) => get(db, 'caCasus/' + id);
const rec = (db, u, f) => { const j = JSON.parse(get(db, 'nations/' + u).j); f(j); put(db, 'nations/' + u, { j: JSON.stringify(j) }); };
/* sent, and opened by the other side at once, so that its time to answer runs from now (#841); open: false leaves it as it
   is while that side is away */
const see = (db, uid, { id = ID, now = NOW, reg = REG, parts = OFF } = {}) => db.runTransaction(tx => K.casusSeen(tx, db, { uid, reg, parts, id, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const send = async (db, { uid = 'nA', d = 'nB', id = ID, m = SORRY, now = NOW, open = true } = {}) => { const r = await db.runTransaction(tx => K.casusSend(tx, db, { uid, reg: REG, parts: OFF, cfg: conf(), q: C.casInput({ id, d, r: 'border', m }), now, dueAdd: R.dueAdd })); if (open) await see(db, d, { id, now }); return r; };
const ans = (db, a, { uid, id = ID, m, now = NOW + 60000, reg = REG } = {}) => db.runTransaction(tx => S.casusAnswer(tx, db, { uid: uid || (a === 'take' ? 'nA' : 'nB'), reg, parts: OFF, q: C.casAnswerInput({ id, a, m }), cv: 7, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const refused = (p, c) => assert.rejects(p, e => (assert.equal(code(e), c), true));
const run = (db, now) => R.resolveRegion(db, REG, { now, parts: OFF, conf: conf(), lv: LV, by: 'test' });
/* what the giver's game sets aside before it answers: key's reparations of share %, out of its stock */
const aside = (db, key, share) => rec(db, 'nB', n => { const r = C.casPay(n.stock, share); n.lne = (n.lne || []).concat({ id: key, r }); for (const k in r) n.stock[k] -= r[k]; });
const seals = (db, u) => (get(db, `caLedger/${u}/p/0`) || { e: [] }).e.map(e => [e.k, e.x, e.v, e.r]);
const step = (db, f, now = NOW + 120000) => { caForget(); return db.runTransaction(async tx => (await f(tx, db, GIVE, get(db, 'land/' + GIVE), now, VALS))()); };

/* ── the rules ── */
test('a counter-offer is less than what is demanded, or an apology; never something else, and never all of it', () => {
  const m = [...DEAL.slice(0, 1), { k: 'city', c: 40, nm: 'Porto' }, DEAL[1]], less = o => C.casLess(m, o);
  assert.deepEqual(less([{ k: 'hex', c: [LAND[2]] }]), [{ k: 'hex', c: [LAND[2]] }]); assert.deepEqual(less([{ k: 'tribute', n: 7 }, { k: 'city', c: 40 }]), [{ k: 'city', c: 40 }, { k: 'tribute', n: 7 }]);
  assert.deepEqual(less(SORRY), SORRY, 'an apology can always be offered'); assert.deepEqual(less([...m.slice(0, 2), ...SORRY]).map(x => x.k), ['hex', 'city', 'sorry'], 'instead of one of them');
  for (const [bad, why] of [[m, 'all of it'], [[{ k: 'hex', c: [LAND[9]] }], 'another hex'], [[{ k: 'city', c: 41 }], 'another city'], [[{ k: 'tribute', n: 30 }], 'more tribute'], [[{ k: 'pay', n: 10 }], 'something not asked for'], [[], 'nothing'], [null, 'nothing at all']]) assert.equal(less(bad), null, why);
  assert.equal(C.casLess(SORRY, SORRY), null); assert.equal(C.casLess([{ k: 'leave', a: 'x' }], [{ k: 'leave', a: 'y' }]), null);
  assert.deepEqual(C.casAnswerInput({ id: ID, a: 'give', m: 'x', z: 1 }), { id: ID, a: 'give' });
  for (const q of [null, {}, { id: 'x', a: 'give' }, { id: 'x', a: 'no' }, { id: ID, a: 'nope' }, { id: ID, a: 'offer' }, { id: ID, a: 'offer', m: [{ k: 'moon' }] }]) assert.equal(C.casAnswerInput(q), null);
  assert.deepEqual(C.casPay({ food: 1000, timber: 401, iron: 3, oil: -4, goods: 90000, gold: 99 }, 25), { food: 250, timber: 100, goods: C.CAS_PAY_MAX });
});

test('who may answer, and until when', () => {
  const c = { u: 'nA', d: 'nB', st: 'on', w: 100, x: 200 }, why = (u, a, now, more) => C.casAnswerWhy({ ...c, ...more }, u, a, now);
  assert.deepEqual(['give', 'offer'].map(a => why('nB', a, 50)), ['', '']); assert.deepEqual(['give', 'offer', 'take'].map(a => why(a === 'take' ? 'nB' : 'nA', a, 50)), ['ca_cas_bad', 'ca_cas_bad', 'ca_cas_bad'], 'each its own');
  assert.deepEqual([why('nB', 'give', 150), why('nB', 'offer', 100), why('nB', 'give', 201)], ['', 'ca_cas_late', 'ca_cas_stale'], 'an offer in its time to answer, giving in until the war');
  assert.deepEqual([why('nA', 'take', 50), why('nA', 'take', 150, { o: {} }), why('nA', 'take', 201, { o: {} })], ['ca_cas_none', '', 'ca_cas_stale']);
  assert.deepEqual([why('nB', 'offer', 50, { o: {} }), why('nB', 'give', 50, { o: {} }), why('nB', 'give', 50, { brk: 9 }), why('nB', 'give', 50, { st: 'war' })], ['ca_cas_offered', '', 'ca_cas_broke', 'ca_cas_stale']);
  for (const k of ['settled', 'late', 'offered', 'none', 'less', 'broke', 'unpaid', 'lost', 'moved', 'twice']) assert.ok(C.CAS_WHY['ca_cas_' + k], k);
});

/* ── given in to ── */
test('given in to: the demands are carried out and sealed, and its sender has won without a shot', async () => {
  const db = world(); await send(db, { m: DEAL }); const due = cas(db).due;
  await refused(ans(db, 'give'), 'ca_cas_unpaid'); assert.equal(cas(db).st, 'on', 'the reparations first');
  aside(db, GIVE, 25);
  const r = await ans(db, 'give'), c = cas(db), at = NOW + 60000;
  assert.deepEqual([c.st, c.live, c.open, c.g.at, c.g.l, c.g.te, c.g.h, c.g.ok, c.hon], ['gave', true, true, at, GIVE, at + fr(14 * DAY), true, undefined, undefined]);
  assert.deepEqual(c.g.pay, { food: 250, timber: 100, goods: 5000 }); assert.deepEqual(r.casus, { ...c, id: ID });
  const D = get(db, 'land/' + GIVE);
  assert.deepEqual([D.k, D.st, D.a, D.b, D.ga, D.gb, D.pa, D.pb, D.val, D.cas, D.cv, D.reg, D.an, D.bn, D.at], ['deal', 'agreed', 'nB', 'nA', DEAL[0].c, [], c.g.pay, {}, 0, ID, 7, REG, 'Brask', 'Ardent', at]);
  assert.deepEqual(D.f, { nA: NOW - 60 * DAY, nB: NOW - 60 * DAY });
  assert.deepEqual([get(db, 'caDue/' + due), get(db, 'caDue/' + c.due).at], [undefined, at + C.CAS_SETTLE + 60000], 'looked at again when the land should be there');
  assert.deepEqual([seals(db, 'nA').length, seals(db, 'nB').length], [1, 0], 'nothing sealed yet: the land is not over');
  assert.equal((await ans(db, 'give')).dup, true, 'an answer sent twice counts once');
  /* the giver's game hands it over (functions/land.js ldCede), and the settlement is kept */
  await step(db, S.dealKept);
  const k = cas(db); assert.deepEqual([k.g.ok, k.hon, get(db, 'caPublic/nA').wn, get(db, 'caPublic/nA').bl, get(db, 'caPublic/nB').wn], [NOW + 120000, true, 1, undefined, undefined]);
  assert.deepEqual(seals(db, 'nA').slice(1), [['casus', 'nB', 2, ID]]); assert.deepEqual(seals(db, 'nB'), [['casus', 'nA', 3, ID]]); assert.ok(get(db, 'caLedger/nB/p/0').e[0].h, 'sealed');
  await step(db, S.dealKept); assert.equal(get(db, 'caPublic/nA').wn, 1, 'once');
  /* its days over, then its tribute: closed, and nobody blamed */
  assert.ok(k.g.te > k.a); await run(db, k.a); assert.deepEqual([cas(db).st, cas(db).live, cas(db).open], ['gave', false, true]); assert.equal(C.casTribute(cas(db), k.a), k.g.te);
  await run(db, k.g.te); assert.deepEqual([cas(db).st, cas(db).open, cas(db).due], ['gave', false, '']); assert.equal(get(db, 'caPublic/nA').bl, undefined); assert.equal((await run(db, k.g.te + 99 * DAY)).n, 0);
});

test('no land in it: kept at once; an apology needs no deal at all', async () => {
  let db = world(); await send(db, { m: [{ k: 'pay', n: 10 }] }); aside(db, GIVE, 10); await ans(db, 'give');
  assert.deepEqual([get(db, 'land/' + GIVE).st, get(db, 'land/' + GIVE).dt, cas(db).hon, seals(db, 'nB').length], ['done', NOW + 60000, true, 1]); assert.equal(get(db, 'caDue/' + cas(db).due).at, T.a);
  db = world(); await send(db); await ans(db, 'give', { now: T.x }); assert.deepEqual([cas(db).st, cas(db).g.l, cas(db).g.pay, get(db, 'caPublic/nA').wn], ['gave', undefined, undefined, 1]); assert.equal(get(db, 'land/' + GIVE), undefined);
  await run(db, T.a); assert.deepEqual([cas(db).live, cas(db).open], [false, false]);
  await refused(ans(world(), 'give'), 'ca_cas_stale');
  /* nothing in stock: nothing to pay, and no deal */
  db = world({ b: { rec: { stock: {} } } }); await send(db, { m: [{ k: 'pay', n: 50 }] }); await ans(db, 'give'); assert.deepEqual([cas(db).st, get(db, 'land/' + GIVE)], ['gave', undefined]);
});

test('the reparations are held to the stock they come out of', async () => {
  const db = world(); await send(db, { m: [{ k: 'pay', n: 50 }] });
  aside(db, GIVE, 25); await refused(ans(db, 'give'), 'ca_cas_unpaid');
  rec(db, 'nB', n => { n.lne = [{ id: GIVE, r: { food: 498, timber: 199, iron: 1, goods: 5000 } }]; n.stock = { food: 502, timber: 201, iron: 2, goods: 85000 }; }); await ans(db, 'give'); assert.equal(cas(db).st, 'gave', 'a hundredth less, as the stock grows');
});

test('a counter-offer made first does not make giving in cheaper: its reparations count as stock', async () => {
  const db = world({ b: { rec: { stock: { food: 1000, timber: 400 } } } }); await send(db, { m: [{ k: 'pay', n: 50 }] });
  aside(db, OFFER, 25); await ans(db, 'offer', { m: [{ k: 'pay', n: 25 }] }); assert.deepEqual(cas(db).o.pay, { food: 250, timber: 100 });
  /* half of the three quarters left is not half of the whole */
  const over = r => rec(db, 'nB', n => { n.lne = [{ id: OFFER, r: { food: 250, timber: 100 } }, { id: GIVE, r }]; n.stock = { food: 750 - r.food, timber: 300 - r.timber }; });
  over({ food: 375, timber: 150 }); await refused(ans(db, 'give'), 'ca_cas_unpaid'); assert.equal(get(db, 'land/' + OFFER).st, 'offered');
  over({ food: 500, timber: 200 }); await ans(db, 'give'); assert.deepEqual([cas(db).g.pay, get(db, 'land/' + GIVE).pa, get(db, 'land/' + OFFER).st], [{ food: 500, timber: 200 }, { food: 500, timber: 200 }, 'void']);
  /* the other way round too: what was set aside for a giving in that never arrived */
  const d2 = world({ b: { rec: { stock: { food: 1000 } } } }); await send(d2, { m: [{ k: 'pay', n: 50 }] }); aside(d2, GIVE, 50); aside(d2, OFFER, 25); await refused(ans(d2, 'offer', { m: [{ k: 'pay', n: 25 }] }), 'ca_cas_unpaid');
  /* what is set aside for anything else is not his to count */
  const d3 = world({ b: { rec: { stock: { food: 500 }, lne: [{ id: 'nB_other000', r: { food: 500 } }] } } }); await send(d3, { m: [{ k: 'pay', n: 50 }] }); aside(d3, GIVE, 50); await ans(d3, 'give'); assert.deepEqual(cas(d3).g.pay, { food: 250 });
});

test('a hex of another deal, a city gone, a nation gone', async () => {
  let db = world({ more: { 'land/nB_aaaaaaaa': { reg: REG, k: 'deal', a: 'nB', b: 'nC', ga: [LAND[2]], gb: [], pa: {}, pb: {}, st: 'offered', t: NOW, x: NOW + DAY } } }); await send(db, { m: DEAL.slice(0, 1) });
  await refused(ans(db, 'give'), 'ca_cas_twice'); await refused(ans(db, 'offer', { m: [{ k: 'hex', c: [LAND[2]] }] }), 'ca_cas_twice'); await ans(db, 'offer', { m: [{ k: 'hex', c: [LAND[1]] }] }); assert.equal(get(db, 'land/' + OFFER).st, 'offered');
  db = world({ b: { rec: { loc: { r: 0, c: 0 }, cities: [{ c: LAND[3], nm: 'Porto', id: 'x' }] } } }); await send(db, { m: [{ k: 'city', c: LAND[3] }] });
  rec(db, 'nB', n => { n.cities = []; }); await refused(ans(db, 'give'), 'ca_cas_lost'); rec(db, 'nB', n => { n.cities = [{ c: LAND[3], nm: 'Porto' }]; }); await ans(db, 'give'); assert.deepEqual([get(db, 'land/' + GIVE).ga, cas(db).g.m[0].nm], [[LAND[3]], 'Porto']);
  /* the city of a counter-offer gone: its sender reads it in words of its own */
  db = world({ b: { rec: { loc: { r: 0, c: 0 }, cities: [{ c: LAND[3], nm: 'Porto', id: 'x' }] } } }); await send(db, { m: [{ k: 'city', c: LAND[3] }, { k: 'tribute', n: 7 }] }); await ans(db, 'offer', { m: [{ k: 'city', c: LAND[3] }] });
  rec(db, 'nB', n => { n.cities = []; }); await assert.rejects(ans(db, 'take'), e => code(e) === 'ca_cas_moved' && /^They no longer hold the city they offered you/.test(e.message)); assert.equal(cas(db).st, 'on');
  db = world(); await send(db); rec(db, 'nA', n => { n.founded = NOW + 5; }); await refused(ans(db, 'give'), 'ca_cas_gone');
});

test('an alliance is left at once, and not joined again before its days are over', async () => {
  const al = { reg: REG, name: 'The Pact', ld: 'nB', mem: { nB: { at: 1 }, nC: { at: 2 } }, npc: {}, log: [] }, seat = { s: { mil: 'al1' }, a: 'al1' };
  const db = world({ more: { 'alliances/al1': al, 'allyOf/nB': seat, 'allyOf/nC': seat } });
  await send(db, { m: [{ k: 'leave', a: 'al1' }] }); await ans(db, 'give');
  const A = get(db, 'alliances/al1'); assert.deepEqual([Object.keys(A.mem), A.ld, A.bar], [['nC'], 'nC', { nB: T.a }]); assert.deepEqual(A.log.map(x => x.k).sort(), ['leader', 'leave']);
  assert.equal(cas(db).st, 'gave'); assert.doesNotMatch(JSON.stringify(get(db, 'allyOf/nB') || {}), /al1/);
  /* left already: that is done */
  const db2 = world({ more: { 'alliances/al1': al, 'allyOf/nB': seat } }); await send(db2, { m: [{ k: 'leave', a: 'al1' }] }); put(db2, 'alliances/al1', { mem: { nC: { at: 2 } }, ld: 'nC' }); await ans(db2, 'give'); assert.deepEqual([cas(db2).st, get(db2, 'alliances/al1').bar], ['gave', undefined]);
  /* its last member: the alliance ends */
  const db3 = world({ more: { 'alliances/al1': { ...al, mem: { nB: { at: 1 } } }, 'allyOf/nB': seat } }); await send(db3, { m: [{ k: 'leave', a: 'al1' }] }); assert.equal((await ans(db3, 'give')).gone, 'al1'); assert.equal(get(db3, 'alliances/al1'), undefined);
});

/* ── a counter-offer ── */
test('a counter-offer: once, in the time to answer; taken, it is what is carried out', async () => {
  const db = world(); await send(db, { m: DEAL }); const less = [{ k: 'hex', c: [LAND[2]] }, { k: 'pay', n: 10 }, { k: 'sorry' }];
  await refused(ans(db, 'take'), 'ca_cas_none'); await refused(ans(db, 'offer', { m: DEAL }), 'ca_cas_less'); await refused(ans(db, 'offer', { m: less, now: T.w }), 'ca_cas_late'); await refused(ans(db, 'offer', { m: less }), 'ca_cas_unpaid');
  aside(db, OFFER, 10); await ans(db, 'offer', { m: less });
  let c = cas(db); assert.deepEqual([c.st, c.o.l, c.o.at, c.o.pay, c.o.m], ['on', OFFER, NOW + 60000, { food: 100, timber: 40, goods: 5000 }, less]); assert.deepEqual([get(db, 'land/' + OFFER).st, get(db, 'land/' + OFFER).x], ['offered', T.x]);
  assert.equal((await ans(db, 'offer', { m: less })).dup, true); await refused(ans(db, 'offer', { m: SORRY }), 'ca_cas_offered');
  /* its sender may take it after the time to answer too, until the war */
  await ans(db, 'take', { now: T.w + 5 }); c = cas(db);
  assert.deepEqual([c.st, c.o, c.g.o, c.g.l, c.g.te, c.g.m], ['gave', undefined, true, OFFER, undefined, less]); assert.deepEqual([get(db, 'land/' + OFFER).st, get(db, 'land/' + OFFER).at], ['agreed', T.w + 5]);
  assert.equal((await ans(db, 'take', { now: T.w + 6 })).dup, true); await refused(ans(db, 'give', { now: T.w + 6 }), 'ca_cas_stale');
});

test('a counter-offer passed over: giving in replaces it, and the war lets it fall', async () => {
  let db = world(); await send(db, { m: DEAL }); await ans(db, 'offer', { m: [{ k: 'hex', c: [LAND[2]] }] }); aside(db, GIVE, 25); await ans(db, 'give', { now: T.w + 5 });
  assert.deepEqual([get(db, 'land/' + OFFER).st, get(db, 'land/' + OFFER).why, get(db, 'land/' + GIVE).st, cas(db).g.o], ['void', 'withdrawn', 'agreed', undefined]);
  db = world(); await send(db, { m: DEAL }); await ans(db, 'offer', { m: [{ k: 'hex', c: [LAND[2]] }] });
  await saveWar(db, { now: T.w }); assert.deepEqual([cas(db).st, get(db, 'land/' + OFFER).st, get(db, 'land/' + OFFER).why], ['war', 'void', 'war']); await refused(ans(db, 'take', { now: T.w + 1 }), 'ca_cas_stale');
});
/* a save that starts a war, as functions/civic.js settleSave runs it (test/ca-casus.test.mjs) */
const saveWar = (db, { uid = 'nA', d = 'nB', t, now } = {}) => db.runTransaction(async tx => {
  const before = JSON.parse(get(db, 'nations/' + uid).j), n = { ...before, wars: { ...(before.wars || {}), [d]: { t: t || now } } };
  const W = await K.casusWars(tx, db, { uid, reg: REG, before, n, ids: [d], now, vals: VALS, parts: OFF, lv: LV });
  if (W.list.length) K.casusWarNote(tx, db, uid, { reg: REG, parts: OFF, ...W, now });
  return W;
});

/* ── broken ── */
test('land not handed over: the casus belli stands again, its war may begin, and there is no second answer', async () => {
  for (const how of ['its giver’s game says so', 'nobody does']) {
    const db = world(); await send(db, { m: DEAL.slice(0, 1) }); await ans(db, 'give'); const g = cas(db), late = g.g.at + C.CAS_SETTLE + 60000;
    if (how === 'nobody does') { const r = await run(db, late); assert.equal(r.ev[0].ok, true, r.ev[0].why); assert.equal(r.ev[0].r.st, 'broken'); assert.deepEqual([get(db, 'land/' + GIVE).st, get(db, 'land/' + GIVE).why], ['void', 'late']); }
    else await step(db, S.dealBroken, NOW + 120000);
    const c = cas(db), at = how === 'nobody does' ? late : NOW + 120000;
    assert.deepEqual([c.st, c.live, c.open, c.brk, c.g, c.x, get(db, 'caDue/' + c.due).at], ['on', true, true, at, undefined, Math.max(T.x, at + fr(3 * DAY)), c.x], how); assert.ok(c.a >= c.x);
    await refused(ans(db, 'give', { now: at + 1 }), 'ca_cas_broke'); assert.deepEqual([seals(db, 'nB').length, get(db, 'caPublic/nA').wn], [0, undefined]);
    await saveWar(db, { now: Math.max(at, c.w) + 5 }); assert.equal(cas(db).st, 'war');
  }
  /* kept, whatever comes later */
  const db = world(); await send(db, { m: DEAL.slice(0, 1) }); await ans(db, 'give'); await step(db, S.dealKept); await step(db, S.dealBroken); assert.equal(cas(db).st, 'gave');
  /* handed over, but nobody told the casus belli: found when it is looked at */
  const db2 = world(); await send(db2, { m: DEAL.slice(0, 1) }); await ans(db2, 'give'); put(db2, 'land/' + GIVE, { st: 'done' }); await run(db2, cas(db2).g.at + C.CAS_SETTLE + 60000); assert.deepEqual([cas(db2).st, cas(db2).hon, get(db2, 'caPublic/nA').wn, seals(db2, 'nB').length], ['gave', true, 1, 1]);
});

/* ── it holds both ── */
test('settled: neither side sends another before its days are over, and it takes none of the three that may stand', async () => {
  const db = world(); await send(db); await ans(db, 'give'); const c = cas(db);
  for (const [uid, d] of [['nA', 'nB'], ['nB', 'nA']]) { await refused(send(db, { uid, d, id: ID2, now: T.a - 1 }), 'ca_cas_settled'); await refused(saveWar(db, { uid, d, now: T.w + 5 }), 'ca_war_casus'); }
  assert.deepEqual([C.casHeld([{ ...c, id: ID }], 'nA', T.a - 1).until, C.casHeld([{ ...c, id: ID }], 'nB', T.a - 1).until, C.casHeld([{ ...c, id: ID }], 'nB', T.a)], [T.a, T.a, null]);
  for (let i = 0; i < 3; i++) Object.assign(db.store, {}) && ['nations/', 'caLedger/', 'caForces/', 'caPublic/'].forEach(p => db.store.set(p + 'n' + i, structuredClone({ ...get(db, p + 'nB'), ts: undefined }))) || put(db, 'nations/n' + i, { ts: { toMillis: () => NOW } });
  for (let i = 0; i < 3; i++) await send(db, { d: 'n' + i, id: 'cbCCCCCCCCC' + i });
});

test('a war between the two, once it is over, ends the tribute of an earlier one', async () => {
  const db = world(); await send(db, { m: [{ k: 'tribute', n: 30 }] }); await ans(db, 'give'); const te = cas(db).g.te; assert.ok(te > T.a + DAY); await run(db, T.a);
  await send(db, { uid: 'nB', d: 'nA', id: ID2, now: T.a + 1 }); const w = cas(db, ID2).w; assert.equal(C.casTribute(cas(db), w), te, 'paid until then'); await saveWar(db, { uid: 'nB', d: 'nA', now: w });
  assert.deepEqual([cas(db).g.te, C.casTribute(cas(db), w), cas(db, ID2).st], [w, 0, 'war']); await run(db, te); assert.equal(cas(db).open, false);
});

/* ── the honour ── */
test('Won Without a Shot: once in 60 days a pair, whoever sent it, and never inside one alliance', async () => {
  const past = (days, more = {}) => ({ ['caCasus/cbOOOOOOOOOO']: { v: 1, reg: REG, p: 'nA~nB', u: 'nB', d: 'nA', st: 'gave', hon: true, live: false, open: false, at: NOW - 90 * DAY, g: { ok: NOW + 60000 - fr(days * DAY), m: SORRY, at: 1 }, ...more } });
  const won = async (more, o = {}) => { const db = world({ more, ...o }); await send(db, o.m ? { m: o.m } : {}); await ans(db, 'give'); return [cas(db).g.h === true, cas(db).hon === true, get(db, 'caPublic/nA').wn || 0, seals(db, 'nA').length]; };
  assert.deepEqual(await won({}), [true, true, 1, 2]); assert.deepEqual(await won({}, { a: { pub: { wn: 4 } } }), [true, true, 5, 2], 'one more');
  assert.deepEqual(await won(past(59)), [false, false, 0, 2], 'too soon: settled and sealed all the same'); assert.deepEqual(await won(past(60)), [true, true, 1, 2]); assert.deepEqual(await won(past(5, { p: 'nA~nC' })), [true, true, 1, 2], 'another pair'); assert.deepEqual(await won(past(5, { hon: false })), [true, true, 1, 2], 'one that earned nothing');
  /* one alliance of any kind, as a casus belli between two of a trade alliance may be sent */
  assert.deepEqual(await won({ 'allyOf/nA': { s: { trade: 'al7' } }, 'allyOf/nB': { s: { trade: 'al7' } } }), [false, false, 0, 2]); assert.deepEqual(await won({ 'allyOf/nA': { s: { trade: 'al7' } }, 'allyOf/nB': { s: { trade: 'al8' } } }), [true, true, 1, 2]);
  assert.equal(C.CAS_HONOUR_DAYS, 60);
  /* a computer nation earns none */
  const db = world(); const { id } = await db.runTransaction(tx => K.casusFromNpc(tx, db, { x: { id: 'npc-x', name: 'Abacus' }, uid: 'nB', name: 'Brask', reg: REG, parts: OFF, cfg: conf(), now: NOW, dueAdd: R.dueAdd }));
  aside(db, `nB_${C.casDeal(id, 'give')}`, 10); await ans(db, 'give', { id }); assert.deepEqual([cas(db, id).st, cas(db, id).hon, get(db, 'caPublic/npc-x'), seals(db, 'nB').length], ['gave', undefined, undefined, 1]);
});

/* ── a computer nation ── */
test('a computer nation takes a counter-offer, and answers one in the scenario', async () => {
  const x = { id: 'npc-x', name: 'Abacus' }, npcAns = (db, c, now = NOW + 60000) => db.runTransaction(tx => S.casusFromNpcAnswer(tx, db, { c, reg: REG, parts: OFF, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
  const toNpc = async m => { const db = world(); db.store.set('caCasus/' + ID, { v: 1, t: NOW, reg: REG, p: C.casPair('nA', x.id), u: 'nA', un: 'Ardent', d: x.id, dn: x.name, r: 'land', m, at: NOW, ...T, st: 'on', live: true, open: true, npc: true, due: '' }); return db; };
  let db = await toNpc(DEAL); await npcAns(db, { ...cas(db), id: ID }); assert.deepEqual([cas(db).st, cas(db).o.m, cas(db).o.l], ['on', SORRY, undefined]); await ans(db, 'take'); assert.deepEqual([cas(db).st, cas(db).hon], ['gave', true]);
  db = await toNpc(SORRY); await npcAns(db, { ...cas(db), id: ID }); assert.equal(cas(db).st, 'gave', 'where an apology is all that is asked');
  assert.match(read('functions/ca-casus-settle.js'), /if \(q\.a === 'offer' && isNpc\(r\.casus\.u\) && r\.casus\.st === 'on'\)/);
  assert.match(read('functions/fr-scenario.js'), /casusans: \{/);
});

/* ── told, and dark ── */
test('the letter, the public summary, and the land deals’ own hooks', () => {
  const L = warLetter({ site: 'https://x.test', from: 'a@x.test' }, { to: 'b@x.test', kind: 'casans', title: 'Brask <b> gives in', body: 'It will apologise <i>in public</i>.', tok: 'T' });
  assert.equal(L.subject, 'Brask <b> gives in'); assert.match(L.html, /Brask &lt;b&gt;/); assert.doesNotMatch(L.html, /<b> gives|<i>in/); for (const s of [L.html, L.text]) assert.match(s, /mail\?t=T/);
  assert.equal(F.viewOf('public', { bases: [], wn: 3, bl: 5 }, {}).wn, 3); assert.equal(F.publicKeep({ exists: true, get: k => ({ wn: 2 })[k] }).wn, 2, 'whoever writes the summary keeps it');
  const land = read('functions/land.js'); assert.equal((land.match(/if \(D\.cas\) refuse\('ld_casus'/g) || []).length, 2); assert.match(land, /done && D\.cas \? await \(await settle\(\)\)\.dealKept/); assert.match(land, /D\.cas \? await \(await settle\(\)\)\.dealBroken/);
  assert.equal(C.CAS_SETTLE, LD_RULES.settle); assert.equal(C.CAS_PAY_MAX, LD_RULES.max);
});

test('dark: refused in a real region while the part is off, and nothing of a deal is touched there', async () => {
  const { caPartOf, caGroupOf } = await import('../functions/ca-gate.js'); assert.deepEqual([caPartOf('caCasusAns'), caGroupOf('caCasusAns')], ['ca1', 'cb']); assert.ok(K.isCasusOp('caCasusAns'));
  const db = world({ reg: REAL }); db.store.set('caCasus/' + ID, { reg: REAL, st: 'gave', g: { l: GIVE, m: SORRY, at: NOW }, u: 'nA', d: 'nB', a: T.a, open: true }); caForget();
  await db.runTransaction(async tx => { (await S.dealKept(tx, db, GIVE, { cas: ID }, NOW))(); (await S.dealBroken(tx, db, GIVE, { cas: ID }, NOW))(); }); assert.deepEqual([cas(db).st, cas(db).g.ok, get(db, 'caPublic/nA').wn], ['gave', undefined, undefined]);
  assert.throws(() => F.publicWon({ set() {} }, db, 'nA', { reg: REAL, parts: OFF, snap: null }), e => code(e) === 'ca_off'); caForget();
});

/* ── the page (test/ca-casus-page.mjs) ── */
const HEX = [at(2, 5), at(2, 6), at(3, 6)], ASK = [{ k: 'hex', c: HEX }, { k: 'tribute', n: 14 }, { k: 'pay', n: 25 }], STOCK = { food: 1000, timber: 400, iron: 3 };
/* the server, as it answers: the casus belli settled, or offered */
const server = P => q => { const c = P.box.CCB[q.a === 'take' ? 'out' : 'in'].get(ID), m = q.a === 'offer' ? q.m : q.a === 'take' ? c.o.m : c.m, x = { m, at: P.clock.t, ...(q.a === 'take' ? { o: true } : {}) }, t = C.casOfKind(m, 'tribute');
  return { ok: true, casus: q.a === 'offer' ? { ...c, o: x } : { ...c, o: undefined, st: 'gave', g: { ...x, ...(t ? { te: P.clock.t + fr(t.n * DAY) } : {}), ...(C.casHexes(m).length ? { l: 'x' } : { ok: P.clock.t }) } } }; };
const world2 = (o = {}) => { let P; P = page({ stock: STOCK, answer: q => (o.answer || server(P))(q), ...o }); return P; };

test('the page: giving in, told line by line before the press; then settled, and both held', async () => {
  const P = world2(), c = P.put({ m: ASK }, false); P.pop(); const h = P.dlg().innerHTML; assert.match(h, /Make a counter-offer…[\s\S]*Give in…[\s\S]*Write to them[\s\S]*Open the War Room/); assert.match(h, /What you can do now<\/h3>[\s\S]*Offer less than it demands, or an apology\.[\s\S]*Do all that it demands, and there is no war\./);
  P.press('give', { id: ID }); const g = P.dlg().innerHTML; assert.match(g, /Give in to Brask &amp; Co<\/h2>/); assert.deepEqual(P.asked, [], 'nothing done yet');
  for (const r of [/3 hexes at 37 go to Brask &amp; Co\. Your game hands them over by itself, within three days\./, /You pay Brask &amp; Co 15% of your spare materials every day, for 14 days\./, /You pay 250 food, 100 timber in reparations, 25% of your stockpile\./, /Neither of you can send the other a casus belli before T\+5040\./, /id="cas-give" data-cas="giveNow">Give in</, /data-cas="counter" data-id="cbAAAAAAAAAA">Make a counter-offer…/]) assert.match(g, r);
  P.press('giveNow'); P.press('giveNow'); await settle(); assert.deepEqual(P.asked, [{ op: 'caCasusAns', id: ID, a: 'give', cv: 7 }], 'one press');
  assert.deepEqual(P.set, [['me_' + C.casDeal(ID, 'give'), { food: 250, timber: 100 }]], 'set aside first, under the deal’s own id'); assert.deepEqual([P.back, P.dlg(), P.toasts.at(-1)], [[], null, 'You gave in to Brask & Co. There is no war.']);
  const b = P.box2(); assert.match(b, /Casus belli settled<\/p><p>You gave in to Brask &amp; Co, and there is no war\. The land is being handed over\./); assert.match(b, /15% of your spare materials every day, until T\+5040/); assert.doesNotMatch(b, /war-ask|data-cas="open"|data-cas="give"/); assert.match(P.box.warOfficeView(), /Casus belli settled/);
  P.X.declareWar('foe'); assert.deepEqual(P.declared, []); assert.equal(P.toasts.at(-1), 'Brask & Co and you settled a casus belli. Neither of you may begin a war before T+5040.'); assert.equal(P.X.casHold('foe').t, c.a); P.pop(); assert.equal(P.dlg(), null, 'no pop-up for what it did itself');
  assert.deepEqual([J(P.X.casTribs('me', NOW + 1)), J(P.X.casTribs('foe', NOW + 1)), J(P.X.casTribs('me', NOW + fr(14 * DAY)))], [[['me', -1]], [], []]);
  /* its days over: free again */
  P.clock.t = c.a; assert.match(P.box2(), /data-cas="open"/);
});

test('the page: what cannot be given is said, and a refusal gives the reparations back', async () => {
  const P = world2({ answer: () => { throw Object.assign(new Error(C.CAS_WHY.ca_cas_twice), { code: 'failed-precondition' }); } }); P.put({ m: ASK }, false); P.box2(); P.press('give', { id: ID }); P.press('giveNow'); await settle(); const key = 'me_' + C.casDeal(ID, 'give');
  assert.deepEqual(P.back, [key]); assert.match(P.body, /role="alert">One of those hexes is in another land deal of yours/);
  const L = world2(); L.put({ m: ASK }, false); L.T.owner[HEX[1]] = 1; L.press('give', { id: ID }); assert.match(L.dlg().innerHTML, /You no longer hold everything they demand\. Make a counter-offer instead\.[\s\S]*data-cas="giveNow" disabled/); L.press('giveNow'); await settle(); assert.deepEqual([L.set, L.asked], [[], []]);
  /* no answer from the server: it may have been done, so what is set aside waits for the land deal to say */
  const A = world2({ answer: () => { throw Object.assign(new Error('x'), { code: 'unavailable' }); } }); A.put({ m: ASK }, false); A.press('give', { id: ID }); A.press('giveNow'); await settle(); assert.deepEqual(A.back, []); assert.match(A.body, /The server could not be reached/);
  A.set0 = [{ id: key, r: { food: 250, timber: 100 } }]; A.stock = { food: 750, timber: 300, iron: 3 }; A.press('giveNow'); await settle(); assert.deepEqual(A.set.at(-1), [key, { food: 250, timber: 100 }], 'the same share when it is tried again');
  /* what its counter-offer set aside counts as stock, whether or not the rest covers the share */
  /* the stock grows in the save that sets it aside, by a reward: the rest of the share is set aside too, before the server is asked */
  const G2 = world2(); G2.put({ m: ASK }, false); G2.press('give', { id: ID }); G2.grow = { iron: 41 }; G2.press('giveNow'); await settle(); assert.deepEqual([G2.set, G2.asked.length], [[[key, { food: 250, timber: 100 }], [key, { food: 250, timber: 100, iron: 11 }]], 1]);
  const o = 'me_' + C.casDeal(ID, 'offer'), M = [{ k: 'pay', n: 50 }], B = world2(); B.put({ m: M, o: { m: [{ k: 'pay', n: 25 }], at: NOW + 5, l: o, pay: { food: 250, timber: 100 } } }, false); B.set0 = [{ id: o, r: { food: 250, timber: 100 } }]; B.stock = { food: 750, timber: 300, iron: 2 };
  B.press('give', { id: ID }); assert.match(B.dlg().innerHTML, /You pay 500 food, 200 timber, 1 iron in reparations, 50% of your stockpile\./); B.press('giveNow'); await settle(); assert.deepEqual(B.set, [[key, { food: 500, timber: 200, iron: 1 }]]);
  const E = world2(); E.put({ m: M, o: { m: [{ k: 'pay', n: 25 }], at: NOW + 5, l: o, pay: { food: 250 } } }, false); E.set0 = [{ id: o, r: { food: 250 } }]; E.stock = { food: 90 }; E.press('give', { id: ID });
  assert.match(E.dlg().innerHTML, /You pay 170 food in reparations[\s\S]*Until then you are 80 food short\.[\s\S]*data-cas="giveNow" disabled/); E.press('giveNow'); await settle(); assert.deepEqual([E.set, E.asked], [[], []]);
  const Z = world2({ aside: false }); Z.put({ m: ASK }, false); Z.press('give', { id: ID }); Z.press('giveNow'); await settle(); assert.deepEqual([Z.asked, Z.back], [[], [key]]); assert.match(Z.body, /could not be set aside just now/);
  /* the war began while it was open */
  const W = world2(); const w = W.put({ m: SORRY }, false); W.press('give', { id: ID }); W.box.CCB.in.set(ID, { ...w, st: 'war' }); W.press('giveNow'); await settle(); assert.match(W.body, /The war has begun: it is too late to answer\./); assert.deepEqual(W.asked, []);
});

test('the page: a counter-offer: fewer hexes, less of the rest or an apology, never all of it, once', async () => {
  const P = world2(), c = P.put({ m: ASK }, false); P.press('counter', { id: ID }); const h = P.dlg().innerHTML; assert.match(h, /A counter-offer to Brask &amp; Co/); assert.match(h, /demands that you hand over 3 hexes, pay tribute for 14 days and pay 25% of your stockpile in reparations\. Offer less, or an apology instead\. You can make one counter-offer\./); assert.match(h, /id="cas-offer" data-cas="offerNow" disabled/); assert.doesNotMatch(h, /cas-d-city|cas-d-leave/, 'only what they demand, or an apology');
  P.edit({ dataset: { k: 'hex' }, checked: true }); assert.match(P.body, /0 of 3 chosen\./); assert.deepEqual([...P.body.matchAll(/data-cas="hex" data-c="(\d+)"/g)].map(m => +m[1]).sort((a, b) => a - b), HEX); assert.match(P.body, /Demanded: press to offer/); assert.match(P.body, /Choose the hexes you offer\./);
  P.edit({ dataset: { k: 'tribute' }, checked: true }); assert.match(P.body, /<option value="7">7 days<\/option><option value="14" selected>/); assert.doesNotMatch(P.body, /value="30"/); P.edit({ dataset: { k: 'pay' }, checked: true }); assert.match(P.body, /<option value="10">10%[\s\S]*<option value="25" selected>/); assert.doesNotMatch(P.body, /value="50"/);
  for (const i of HEX) P.press('hex', { c: String(i) }); assert.match(P.body, /That is all they demand\. Offer less, or give in\./); P.press('offerNow'); await settle(); assert.deepEqual(P.asked, []);
  P.press('hex', { c: String(HEX[0]) }); P.press('hex', { c: String(HEX[1]) }); P.edit({ dataset: { k: 'tribute' }, checked: false }); P.edit({ id: 'cas-pay', value: '10' }); P.edit({ dataset: { k: 'sorry' }, checked: true });
  assert.match(P.body, /You offer to hand over 1 hex, pay 10% of your stockpile in reparations and apologise in public\./); assert.match(P.body, /You pay 100 food, 40 timber in reparations/); assert.match(P.body, /set aside from your stockpile until then, and come back if it is not taken/);
  P.press('offerNow'); await settle(); assert.deepEqual(P.asked, [{ op: 'caCasusAns', id: ID, a: 'offer', m: [{ k: 'hex', c: [HEX[2]] }, { k: 'pay', n: 10 }, { k: 'sorry' }], cv: 7 }]); assert.deepEqual(P.set, [['me_' + C.casDeal(ID, 'offer'), { food: 100, timber: 40 }]]); assert.match(P.toasts.at(-1), /^Your counter-offer is with Brask & Co\. It can take it until T\+\d+\.$/);
  assert.match(P.box2(), /Your counter-offer:<\/b> to hand over 1 hex[\s\S]*can take it until/); assert.doesNotMatch(P.box2(), /data-cas="counter"/); assert.match(P.box2(), /data-cas="give"/); P.pop(); assert.equal(P.dlg(), null);
  /* a computer nation takes it in the same moment: said once, with no pop-up after it */
  const N = world2({ answer: q => ({ ok: true, casus: { ...N.box.CCB.in.get(ID), st: 'gave', g: { m: q.m, at: NOW, o: true, ok: NOW } } }) }); N.put({ m: ASK }, false); N.press('counter', { id: ID }); N.edit({ dataset: { k: 'sorry' }, checked: true }); N.press('offerNow'); await settle(); assert.equal(N.toasts.at(-1), 'Brask & Co takes your counter-offer. There is no war.'); N.pop(); assert.equal(N.dlg(), null);
  /* once the time to answer has passed: giving in alone */
  const L = world2(); const l = L.put({ m: ASK }, false); L.clock.t = l.w; assert.match(L.box2(), /the war may begin[\s\S]*data-cas="give"/); assert.doesNotMatch(L.box2(), /data-cas="counter"/); L.press('counter', { id: ID }); assert.match(L.dlg().innerHTML, /The time for a counter-offer has passed/); assert.ok(c);
});

test('the page: its sender sees the counter-offer, takes it, and is told when it is given in to', async () => {
  const less = [{ k: 'hex', c: [HEX[0]] }, { k: 'pay', n: 10 }], P = world2(), c = P.put({ m: ASK, o: { m: less, at: NOW + 5, l: 'x', pay: { food: 100 } } }); P.pop(); const h = P.dlg().innerHTML;
  for (const r of [/A counter-offer<\/p>[\s\S]*Brask &amp; Co makes you a counter-offer/, /You demanded that it hand over 3 hexes, pay tribute/, /<li>Hand over 1 hex/, /1 hex at 37 comes to you\. Brask &amp; Co has three days to hand it over\./, /You receive 90 food in reparations, after stamp duty\./, /You can take it until T\+\d+, or begin the war from T\+38\./, /id="cas-take"/]) assert.match(h, r);
  P.press('close'); P.pop(); assert.equal(P.dlg(), null, 'once'); assert.match(P.box2(), /makes you a counter-offer\.<\/b>[\s\S]*data-cas="offer"/); P.press('offer', { id: ID }); assert.ok(P.dlg());
  P.press('take', { id: ID }); await settle(); assert.deepEqual(P.asked, [{ op: 'caCasusAns', id: ID, a: 'take', cv: 7 }]); assert.deepEqual([P.set, P.dlg()], [[], null]); assert.match(P.box2(), /settled by a counter-offer<\/p><p>You took what Brask &amp; Co offered, and there is no war\./);
  /* its war may begin all the same, with the offer beside it */
  const W = world2(); const w = W.put({ m: ASK, o: { m: less, at: NOW + 5 } }); W.clock.t = w.w; assert.match(W.box2(), /data-cas="offer"[\s\S]*Begin the war…/);
  /* given in to */
  const te = NOW + fr(14 * DAY), G = world2(); G.put({ m: ASK, st: 'gave', hon: true, g: { m: ASK, at: NOW + 5, te, ok: NOW + 9, pay: { food: 250 } } }); G.pop(); const x = G.dlg().innerHTML; for (const r of [/Brask &amp; Co gives in to your casus belli/, /3 hexes at 37 came to you\./, /Brask &amp; Co pays you 15% of its spare materials every day, until T\+5040/, /You received 225 food in reparations, after stamp duty\./, /Won Without a Shot\./]) assert.match(x, r); G.press('close'); G.pop(); assert.equal(G.dlg(), null);
  assert.deepEqual(J(G.X.casTribs('me', NOW + 6)), [['foe', 1]]);
  /* and the side whose offer was taken */
  const D = world2(); D.put({ m: ASK, st: 'gave', g: { m: SORRY, at: NOW + 5, o: true, ok: NOW + 5 } }, false); D.pop(); assert.match(D.dlg().innerHTML, /Brask &amp; Co takes your counter-offer[\s\S]*The region’s news carries your apology\./); assert.ok(c);
});

test('the page: the notices, the news, the factbook, the clock, and land not handed over', async () => {
  const txt = (P, t) => J(P.X.notes(t)).map(x => x.txt), P = world2(), o = P.put({ o: { m: SORRY, at: NOW + 5 } }); assert.deepEqual(txt(P, NOW + 6), ['Brask & Co makes you a counter-offer. Take it, or begin the war once its time to answer has passed.']);
  P.put({ st: 'gave', hon: true, g: { m: [...ASK.slice(0, 1), ...SORRY], at: NOW + 7, ok: NOW + 9 } }); assert.deepEqual(txt(P, NOW + 9), ['Brask & Co gives in to your casus belli. There is no war.', 'You have won without a shot: Brask & Co met your demands.']);
  assert.deepEqual(J(P.box.HAP_REGION_SOURCES[0]()).map(x => x.txt), ['Ardent has sent Brask &amp; Co a casus belli.', 'Brask &amp; Co gives in to the casus belli of Ardent. There is no war.']);
  const news = J(P.box.DISPATCH_SOURCES[0]({ reg: REG, from: NOW - 5, to: NOW + DAY })); assert.deepEqual(news.map(x => x.kick), ['No war', 'Ultimatum']); assert.equal(news[0].h, 'Brask & Co gives in to Ardent'); assert.match(news[0].b, /met every demand of Ardent’s casus belli\. It will hand over 3 hexes and apologise in public\. “We regret the offence we gave Ardent, and we say so in public,”/);
  P.put({ st: 'gave', g: { m: SORRY, at: NOW + 7, ok: NOW + 7, o: true } }); assert.equal(J(P.box.DISPATCH_SOURCES[0]({ reg: REG, from: NOW - 5, to: NOW + DAY }))[0].h, 'Ardent and Brask & Co settle');
  const D = world2(); D.put({ st: 'gave', g: { m: SORRY, at: NOW + 7, ok: NOW + 7, o: true } }, false); assert.deepEqual(txt(D, NOW + 8), ['Brask & Co has sent you a casus belli.', 'Brask & Co takes your counter-offer. There is no war.']);
  /* broken: it stands again, with no answer left but the war */
  const B = world2(); const b = B.put({ m: ASK, brk: NOW + 9 }, false); B.clock.t = b.w; assert.match(B.box2(), /You agreed to hand over land, and it was not handed over\. So this casus belli stands again\./); assert.doesNotMatch(B.box2(), /data-cas="(give|counter)"/); assert.ok(txt(B, b.w).includes('The land you agreed to hand Brask & Co was not handed over. Its casus belli stands again.')); B.pop(); assert.equal(B.dlg(), null);
  /* nothing of a settled one on the map */
  const g = new Proxy({}, { get() { throw new Error('nothing is drawn'); } }); for (const L of P.box.MAP_LAYERS) L.draw({ g, T: P.T }); assert.equal(P.box.MAP_LEGEND[0](), '');
  /* the server asked for the next step of ours when its time has come */
  const K2 = world2(); K2.put({ st: 'gave', g: { m: ASK, at: NOW, l: 'x' } }); K2.X.casTick(); await settle(); assert.equal(K2.resolves, undefined); K2.clock.t = NOW + C.CAS_SETTLE + 60000; K2.X.casTick(); await settle(); assert.equal(K2.resolves, 1);
  /* the factbook */
  assert.doesNotMatch(P.box.factbook({}, 0, 0, 'foe'), /without a shot/); for (const [wn, w] of [[1, 'Once'], [4, '4 times']]) { P.box.CAB.sum.set('foe', { wn }); assert.match(P.box.factbook({}, 0, 0, 'foe'), new RegExp('<dt>Won without a shot</dt><dd>' + w)); } assert.ok(o);
});

test('the page: what the game’s other parts do for it', () => {
  const src = f => read('game/parts/js/' + f), land = src('0850-land-deals.js'), bases = src('2026-12-18-ca-bases.js');
  assert.match(bases, /\{title:String\(x\.title\|\|''\),bases:[^{}]*,bl:n\(x\.bl\),wn:n\(x\.wn\),ag:n\(x\.ag\),lv:n\(x\.lv\)\}/, 'the reputation a bluff costs reaches the page');
  assert.match(land, /f,cas:s\(d\.cas,40\),pw:s\(d\.pw,260\)\};/); assert.match(land, /if\(!D\.cas\|\|D\.at\)|filter\(D=>!D\.cas\|\|D\.at\)/); assert.match(land, /towns&&towns\.has\(c\)\?\{ci:1\}/);
  assert.match(src('0100-notifications.js'), /e\.ci===1\?\{ci:1\}/); assert.match(src('0970-how-to-play-rebuilt.js'), /casTribs\(id,now\)/);
  assert.match(src('2026-12-23-ca-casus-honour.js'), /need:\(\)=>caHere\('ca1'\)&&caLvHere\('cb'\)/); assert.equal(C.CAS_TRIB, Number(src('0970-how-to-play-rebuilt.js').match(/TRIB_SHARE=([\d.]+)/)?.[1] ?? 0.15), 'as a surrender’s');
  const P = page({ on: false, answer: () => { throw new Error('asked'); } }); P.put({ st: 'gave', g: { m: SORRY, at: NOW, te: NOW + DAY } }); assert.deepEqual([J(P.X.casTribs('me', NOW + 1)), P.X.casWon('me')], [[], 0], 'dark'); P.press('give', { id: ID }); P.pop(); assert.equal(P.dlg(), null);
});
