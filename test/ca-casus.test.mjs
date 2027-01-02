// A casus belli with demands before a war with a player (#840; docs/ca-casus.md; ideas 326, 331 and 445 in the private
// design document). These tests check:
//   - the rules: a reason, one to three demands of different kinds, the three times on the region's clock;
//   - every limit: one a pair in 14 days, whoever sent it; three of one nation's own at once; none to a nation too small
//     or too new, to an ally, under a treaty, a truce or the recruits' pact, or to one it is at war with; land, a city and
//     an alliance that are the other side's to give;
//   - the declaration sealed by the server, in its ledger and as one public document; sent twice, it stands once;
//   - a war with a player starts only on one whose time to answer has passed, by either side, and is noted as let through;
//     where the lever is off a war is declared as before;
//   - what ends one: no war, or a war without a battle, costs the sender's reputation; a battle, or a nation gone, nothing;
//   - the reputation it leaves, the same on the server and in the game;
//   - the time to answer follows the defender (#841): the shortest and the longest, none for a nation nobody has played for
//     14 days, one on Leave as an active one; its game tells the server it is open; the sender alone sees its clock;
//   - the page: the form and what it says of a war that starts at once, the pop-up and its ready actions, the war box, the countdown, the headline, a refused war taken back;
//   - dark: a ca1 op of the lever group cb, refused in a real region while the part is off.
// On the emulators: test/ca-casus-store.test.mjs; in a browser: test/ca-casus-e2e.mjs (npm run test:ca-casus).
//   node --test test/ca-casus.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-casus-core.js';
import * as D from '../functions/ca-casus-due.js';
import * as K from '../functions/ca-casus.js';
import * as F from '../functions/ca-forces.js';
import * as R from '../functions/ca-resolver.js';
import * as Rep from '../functions/reputation-rules.js';
import { ledgerEmpty, LEDGER_KINDS } from '../functions/ca-ledger.js';
import { regionLand } from '../functions/ca-bases.js';
import { CA_GROUPS, CA_OPS, caGroupOf, caLvOf, caPartOf, caPartsOf } from '../functions/ca-gate.js';
import { fadeClock, fadeStage } from '../functions/fade-rules.js';
import { regionMs } from '../functions/forbidden.js';
import { valueError } from '../functions/ca-config-core.js';
import { warLetter } from '../functions/mail-core.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { OUT, current } from '../tools/ca-casus-lazy.mjs';
import { COLS, at, page, settle } from './ca-casus-page.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const J = x => JSON.parse(JSON.stringify(x));
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), LV = caLvOf(null), LV_OFF = caLvOf({ lv: { cb: 'off' } });
const REG = 'forbidden', REAL = 'meridian', HOUR = 3600000, DAY = 24 * HOUR, NOW = 1_800_000_000_000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN };
const conf = (more = {}) => ({ v: 9, vals: { ...VALS, ...more } });
const fr = ms => regionMs(REG, ms), same = ms => ms;
const ID = 'cbAAAAAAAAAA', ID2 = 'cbBBBBBBBBBB', SORRY = [{ k: 'sorry' }];
const LAND = (() => { const L = regionLand(REG), out = []; for (let i = 0; i < L.length && out.length < 20; i++) if (L[i] === 1) out.push(i); return out; })();
const WATER = regionLand(REG).indexOf(0);

/* ── the rules ── */
test('what may be sent: a reason, one to three demands, each of another kind', () => {
  const q = (more = {}) => C.casInput({ id: ID, d: 'nB', r: 'border', m: SORRY, ...more });
  assert.deepEqual(q(), { id: ID, d: 'nB', r: 'border', m: [{ k: 'sorry' }] });
  assert.deepEqual(q({ m: [{ k: 'sorry' }, { k: 'hex', c: [9, 3, 3], x: 'extra' }, { k: 'tribute', n: 14 }] }).m, [{ k: 'hex', c: [3, 9] }, { k: 'tribute', n: 14 }, { k: 'sorry' }], 'in the form’s order, each cut to its kind');
  for (const r of ['border', 'insult', 'treaty', 'ally', 'land', 'defy']) assert.ok(q({ r }), r);
  for (const [bad, why] of [[{ id: 'x' }, 'its id'], [{ r: 'because' }, 'a reason of its own'], [{ r: 'toString' }, 'no reason'], [{ d: 7 }, 'nobody'], [{ m: [] }, 'no demand'], [{ m: 'all' }, 'no list'],
    [{ m: [{ k: 'sorry' }, { k: 'sorry' }] }, 'twice the same'], [{ m: [{ k: 'sorry' }, { k: 'pay', n: 10 }, { k: 'tribute', n: 7 }, { k: 'city', c: 4 }] }, 'four'], [{ m: [{ k: 'moon' }] }, 'no such demand'],
    [{ m: [{ k: 'hex', c: [] }] }, 'no hex'], [{ m: [{ k: 'hex', c: Array.from({ length: 11 }, (_, i) => i) }] }, 'eleven hexes'], [{ m: [{ k: 'hex', c: [1.5] }] }, 'half a hex'], [{ m: [{ k: 'tribute', n: 8 }] }, 'eight days'],
    [{ m: [{ k: 'pay', n: 100 }] }, 'everything'], [{ m: [{ k: 'leave', a: 'a/b' }] }, 'a path'], [{ m: [{ k: 'city' }] }, 'no city']]) assert.equal(q(bad), null, why);
  assert.equal(C.casPair('b', 'a'), C.casPair('a', 'b'), 'one pair, whoever sends');
});

test('its times: 2.5 hours to answer, 3 days to begin the war, 14 days until the next, on the region’s clock', () => {
  const t = C.casTimes(VALS, NOW, same);
  assert.deepEqual([t.w - NOW, t.x - t.w, t.a - NOW], [2.5 * HOUR, 3 * DAY, 14 * DAY]);
  const f = C.casTimes(VALS, NOW, fr);
  assert.deepEqual([f.w - NOW, f.x - f.w, f.a - NOW], [2.5 * HOUR / 4, 3 * DAY / 4, 14 * DAY / 4], 'four times as fast in the Reach');
  assert.ok(C.casTimes({ ...VALS, 'casus.again': 1, 'casus.stand': 5 }, NOW, same).a >= NOW + 5 * DAY, 'the pair is never free before the war may no longer begin');
  assert.equal(C.casTimes({ ...VALS, 'casus.window': null }, NOW, same), null, 'no number, no casus belli');
  const c = { st: 'on', open: true, at: NOW, ...t };
  assert.deepEqual([NOW, t.w - 1, t.w, t.x, t.x + 1].map(n => C.casPhase(c, n)), ['wait', 'wait', 'ready', 'ready', 'late']);
  assert.deepEqual([t.w - 6000, t.w - 5000, t.x + 60000, t.x + 61000].map(n => C.casMayWar(c, n)), [false, true, true, false]);
  assert.equal(C.casMayWar({ ...c, st: 'war' }, t.w), false, 'one war each');
  assert.equal(C.casBlame(VALS, NOW, same), NOW + 30 * DAY);
});

test('the demands in words', () => {
  const m = C.casDemands([{ k: 'hex', c: [1] }, { k: 'tribute', n: 14 }, { k: 'sorry' }]);
  assert.equal(C.casList(m), 'hand over 1 hex, pay tribute for 14 days and apologise in public');
  assert.equal(C.casSay({ k: 'city', c: 4, nm: 'Porto' }), 'hand over the city of Porto');
  assert.equal(C.casSay({ k: 'pay', n: 25 }), 'pay 25% of its stockpile in reparations'); assert.equal(C.casSay({ k: 'pay', n: 25 }, true), 'pay 25% of your stockpile in reparations');
  assert.equal(C.casSay({ k: 'leave', a: 'x', nm: 'The Pact' }), 'leave The Pact'); assert.equal(C.casList([{ k: 'sorry' }]), 'apologise in public');
});

/* ── sent ── */
const nation = (o, reg) => ({ reg, name: o.nm, pop: o.pop, army: 1, ts: { toMillis: () => NOW - 60000 }, j: JSON.stringify({ name: o.nm, pop: o.pop, popAt: NOW, pk: o.pop, founded: NOW - 60 * DAY, ...(o.rec || {}) }) });
function world({ a = {}, b = {}, reg = REG, more = {} } = {}) {
  const side = (u, o) => ({ ['nations/' + u]: nation({ pop: 20, ...o }, reg), ['caLedger/' + u]: ledgerEmpty(), ['caForces/' + u]: { div: {}, rs: {}, rv: 1, reg, v: 1, t: 0 },
    ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [], ...(o.pub || {}) } });
  return fakeDb({ ...side('nA', { nm: 'Ardent', ...a }), ...side('nB', { nm: 'Brask', ...b }), ...more });
}
const get = (db, p) => db.store.get(p), put = (db, p, more) => db.store.set(p, { ...db.store.get(p), ...more });
const rec = (db, u, f) => { const d = get(db, 'nations/' + u), j = JSON.parse(d.j); f(j); put(db, 'nations/' + u, { j: JSON.stringify(j) }); };
/* sent, and opened by the other side at once, so that its time to answer runs from now (#841); open: false leaves it as it
   is while that side is away */
const see = (db, uid, { id = ID, now = NOW, reg = REG, parts = OFF } = {}) => db.runTransaction(tx => K.casusSeen(tx, db, { uid, reg, parts, id, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const send = async (db, { uid = 'nA', d = 'nB', id = ID, r = 'border', m = SORRY, now = NOW, reg = REG, parts = OFF, cfg = conf(), npc, nw, open = true } = {}) => {
  const a = await db.runTransaction(tx => K.casusSend(tx, db, { uid, reg, parts, cfg, q: C.casInput({ id, d, r, m, nw }), npc, now, dueAdd: R.dueAdd }));
  return open && !npc && !a.dup ? { ...a, casus: await see(db, d, { id, now, reg, parts }) } : a;
};
const refused = (p, c, m) => assert.rejects(p, e => code(e) === c && (!m || m(e)), c);

test('sent: one public document with its times, sealed in the sender’s ledger, with the event that ends it', async () => {
  const db = world({ b: { rec: { loc: { r: 0, c: 0 }, cities: [{ c: LAND[3], nm: 'Porto', id: 'x' }] } }, more: { 'alliances/al1': { reg: REG, name: 'The Pact', mem: { nB: {} }, npc: {} } } });
  const r = await send(db, { m: [{ k: 'leave', a: 'al1' }, { k: 'city', c: LAND[3] }, { k: 'hex', c: [LAND[1], LAND[2]] }], open: false });
  const c = get(db, 'caCasus/' + ID), T = C.casTimes(VALS, NOW, fr, 'away');
  assert.deepEqual(c, { v: 1, t: NOW, reg: REG, p: 'nA~nB', u: 'nA', un: 'Ardent', d: 'nB', dn: 'Brask', r: 'border', m: [{ k: 'hex', c: [LAND[1], LAND[2]] }, { k: 'city', c: LAND[3], nm: 'Porto' }, { k: 'leave', a: 'al1', nm: 'The Pact' }],
    at: NOW, ...T, st: 'on', live: true, open: true, cv: 9, due: c.due }, 'the names are the server’s own');
  assert.deepEqual(r, { ok: true, casus: { ...c, id: ID } });
  const due = get(db, 'caDue/' + c.due); assert.deepEqual([due.k, due.u, due.x, due.at, due.reg], ['casus', 'nA', ID, T.x, REG]);
  const e = get(db, 'caLedger/nA/p/0').e[0]; assert.deepEqual([e.k, e.x, e.v, e.r, e.o], ['casus', 'nB', 1, ID, 'caCasus']); assert.ok(e.h, 'sealed'); assert.equal(get(db, 'caLedger/nA').n, 1);
  /* sent again: the one that stands */
  const again = await send(db, { now: NOW + 500 }); assert.equal(again.dup, true); assert.equal(again.casus.at, NOW); assert.equal(get(db, 'caLedger/nA').n, 1);
  await refused(send(db, { uid: 'nB', d: 'nA' }), 'ca_cas_bad', () => true);
});

test('its sender may send the same nation no other for 14 days; the side it was sent to may once it has run out, and nobody while one stands', async () => {
  const db = world(); await send(db);
  const T = C.casTimes(VALS, NOW, fr);
  /* while it stands, nobody: until the sender's 14 days are over, and until its last day for the other */
  for (const now of [NOW + 1000, T.w, T.x - 1]) { await refused(send(db, { id: ID2, now }), 'ca_cas_again', e => e.details.until === T.a); await refused(send(db, { id: ID2, uid: 'nB', d: 'nA', now }), 'ca_cas_again', e => e.details.until === T.x); }
  /* run out: no shield for its sender. The other sends its own at once, and may begin the war with it */
  await run(db, T.x); const at = T.x + 1, r = await send(db, { id: ID2, uid: 'nB', d: 'nA', now: at }), T2 = C.casTimes(VALS, at, fr); assert.deepEqual([r.casus.u, r.casus.w, r.casus.a], ['nB', T2.w, T2.a]);
  await refused(send(db, { id: 'cbCCCCCCCCCC', now: T2.x }), 'ca_cas_again', e => e.details.until === T.a); await refused(send(db, { id: 'cbCCCCCCCCCC', uid: 'nB', d: 'nA', now: T2.x }), 'ca_cas_again', e => e.details.until === T2.a);
  /* the first sender's 14 days are over before the other's: it is free, the other is not */
  await run(db, T2.x + 1); assert.ok(T.a > T2.x && T.a < T2.a); await refused(send(db, { id: 'cbCCCCCCCCCC', now: T.a - 1 }), 'ca_cas_again', e => e.details.until === T.a);
  assert.equal((await send(db, { id: 'cbCCCCCCCCCC', now: T.a })).casus.u, 'nA');
});

test('three of one nation’s own stand at once', async () => {
  const more = {}; for (const u of ['n1', 'n2', 'n3', 'n4']) more['nations/' + u] = nation({ nm: u, pop: 20 }, REG);
  const db = world({ more });
  for (const [i, u] of ['n1', 'n2', 'n3'].entries()) await send(db, { id: 'cbAAAAAAAAA' + i, d: u });
  await refused(send(db, { id: ID2, d: 'n4' }), 'ca_cas_many');
  put(db, 'caCasus/cbAAAAAAAAA0', { live: false, st: 'war' }); await send(db, { id: ID2, d: 'n4' });
});

test('a protected nation is sent none: too small, or new, in the words of the protection', async () => {
  await refused(send(world({ b: { pop: 5 } })), 'ca_war_new', e => /Brask has fewer than 10 million people/.test(e.message));
  await refused(send(world({ a: { pop: 5 } })), 'ca_war_new');
  await refused(send(world({ b: { pub: { sf: NOW + DAY } } })), 'ca_war_new', e => e.details.until === NOW + DAY && /Brask is a new nation/.test(e.message));
  await refused(send(world({ a: { pop: 61 } })), 'ca_war_small', e => /Brask is too small to attack/.test(e.message));
  assert.ok((await send(world({ b: { pop: 61 } }))).ok, 'the smaller one may send it to the bigger');
});

test('not at war, under a truce, a treaty, a recruits’ pact, to an ally, or by pacifists', async () => {
  await refused(send(world({ a: { rec: { wars: { nB: { t: NOW - DAY } } } } })), 'ca_cas_war');
  await refused(send(world({ b: { rec: { wars: { nA: { t: NOW - DAY } } } } })), 'ca_cas_war');
  const peace = t => world({ a: { rec: { wars: { nB: { t: NOW - 9 * DAY } }, peace: { nB: t } } }, b: { rec: { peace: { nA: t - 5 } } } });
  await refused(send(peace(NOW - DAY)), 'ca_cas_truce', e => e.details.until === NOW - DAY + fr(30 * DAY), 'war.truce days after any peace (#844)'); await send(peace(NOW - fr(30 * DAY)));
  const surr = t => world({ a: { rec: { wars: { nB: { t: NOW - 20 * DAY } } } }, b: { rec: { surr: { nA: t } } } });
  await refused(send(surr(NOW - fr(30 * DAY) + 1)), 'ca_cas_truce'); await send(surr(NOW - fr(30 * DAY)));
  const tr = (k, more) => world({ more: { ['treaties/' + k + '_nA_nB']: { k, p: ['nA', 'nB'], st: 'active', at: 1, ...more } } });
  for (const k of ['nap', 'drill']) await refused(send(tr(k)), 'ca_cas_pact');
  await send(tr('trade')); await send(tr('nap', { st: 'broken' })); await send(tr('nap', { f: { nB: 5 } }), {});
  await refused(send(world({ more: { 'recruits/nB': { r: 'nA', p: 1, t: { toMillis: () => NOW - DAY } } } })), 'ca_cas_pact');
  const pact = (x, y) => world({ more: { 'allyOf/nA': { s: { def: x } }, 'allyOf/nB': { s: { def: y } } } });
  await refused(send(pact('al1', 'al1')), 'ca_cas_ally'); await send(pact('al1', 'al2')); await send(pact(undefined, undefined));
  await refused(send(world({ a: { rec: { policies: { pacifistConstitution: true } } } })), 'ca_cas_peaceful');
  await refused(send(world({ b: { rec: { grc: { t: NOW - 5, u: NOW + DAY } } } })), 'ca_cas_shield');
});

test('a demand is for what is theirs: land of the region, a city that is no capital, an alliance they are in', async () => {
  const W = () => world({ b: { rec: { cities: [{ c: LAND[5], nm: 'Seat', id: 'cap' }, { c: LAND[6], nm: 'Porto', id: 'x' }] } }, more: { 'alliances/al1': { reg: REG, name: 'The Pact', mem: { nC: {} } } } });
  await refused(send(W(), { m: [{ k: 'hex', c: [WATER] }] }), 'ca_cas_hex'); await refused(send(W(), { m: [{ k: 'hex', c: [LAND[0], 999999] }] }), 'ca_cas_hex');
  await refused(send(W(), { m: [{ k: 'city', c: LAND[5] }] }), 'ca_cas_city'); await refused(send(W(), { m: [{ k: 'city', c: LAND[7] }] }), 'ca_cas_city');
  await refused(send(W(), { m: [{ k: 'leave', a: 'al1' }] }), 'ca_cas_leave'); await refused(send(W(), { m: [{ k: 'leave', a: 'al2' }] }), 'ca_cas_leave');
});

test('a nation of another region, or none at all, and a computer nation in the Reach alone', async () => {
  await refused(send(world(), { d: 'nZ' }), 'ca_cas_gone'); await refused(send(world(), { uid: 'nZ' }), 'ca_cas_nation');
  const db = world(); const r = await send(db, { d: 'npc-forbidden-x', npc: { name: 'Abacus' } });
  assert.deepEqual([r.casus.npc, r.casus.dn], [true, 'Abacus']);
  await refused(send(world({ reg: REAL }), { reg: REAL }), 'ca_off');
  await refused(K.caCasusOp(world(), { uid: 'nA' }, { op: 'caCasus' }, () => {}), 'ca_cas_bad');
  assert.ok((await send(world({ reg: REAL }), { reg: REAL, parts: ON })).ok, 'a real region, once the part is on');
});

/* ── the war ── */
const saveWar = (db, { uid = 'nA', d = 'nB', now, t = now, lv = LV, reg = REG, parts = OFF, vals = VALS } = {}) => db.runTransaction(async tx => {
  const before = JSON.parse(get(db, 'nations/' + uid).j), n = { ...before, wars: { ...(before.wars || {}), [d]: { t } } };
  const W = await K.casusWars(tx, db, { uid, reg, before, n, ids: [d], now, vals, parts, lv });
  if (W.list.length) K.casusWarNote(tx, db, uid, { reg, parts, ...W, now });
  tx.update(db.doc('nations/' + uid), { j: JSON.stringify(n) });
  return W;
});

test('a war with a player needs one whose time to answer has passed; then either side may begin it', async () => {
  const T = C.casTimes(VALS, NOW, fr), none = e => /begins with a casus belli/.test(e.message) && e.details.d === 'nB';
  await refused(saveWar(world(), { now: NOW }), 'ca_war_casus', none);
  const db = world(); await send(db);
  await refused(saveWar(db, { now: T.w - 6000 }), 'ca_war_casus', none); assert.equal(get(db, 'caCasus/' + ID).st, 'on');
  await refused(saveWar(db, { now: T.x + 61000 }), 'ca_war_casus', none);
  await saveWar(db, { now: T.w });
  const c = get(db, 'caCasus/' + ID); assert.deepEqual([c.st, c.live, c.open, c.wt, c.wb], ['war', false, true, T.w, 'nA']);
  assert.deepEqual([get(db, 'caForces/nA/dec/nB').w], [T.w], 'noted: its marches set out');
  /* the other side */
  const db2 = world({ b: { pop: 61 } }); await send(db2);
  await saveWar(db2, { uid: 'nB', d: 'nA', now: T.w + 5 }); assert.equal(get(db2, 'caCasus/' + ID).wb, 'nB', 'even one that could not have sent it: the smaller one gave its protection up');
  assert.deepEqual((await saveWar(db2, { now: T.w + 9 })).list, [], 'a war already on starts nothing');
});

test('the lever off, or the part: a war as it was', async () => {
  const W = await saveWar(world(), { now: NOW, lv: LV_OFF }); assert.deepEqual(W, { list: [{ d: 'nB', t: NOW }], cas: [] });
  await refused(saveWar(world({ b: { pop: 5 } }), { now: NOW, lv: LV_OFF }), 'ca_war_new');
  assert.deepEqual(await saveWar(world({ reg: REAL }), { now: NOW, reg: REAL }), { list: [], cas: [] });
});

/* ── what ends it ── */
const run = (db, now, o = {}) => R.resolveRegion(db, REG, { now, parts: OFF, conf: conf(), lv: LV, by: 'test', ...o });
const cas = db => get(db, 'caCasus/' + ID);

test('no war by its last day: it costs the sender’s reputation, once, and the pair is free on its day', async () => {
  const db = world({ a: { pub: { title: 'great', bases: [{ id: 'b1', hex: 5, lv: 2, nm: 'Fort Ardent' }] } } }), T = C.casTimes(VALS, NOW, fr); await send(db);
  assert.equal((await run(db, T.x - 1)).n, 0);
  const r = await run(db, T.x); assert.equal(r.ev[0].ok, true, r.ev[0].why); assert.deepEqual([r.ev[0].r.st, r.ev[0].r.bl], ['idle', T.x + fr(30 * DAY)]);
  assert.deepEqual([cas(db).st, cas(db).live, cas(db).open], ['idle', false, true]);
  const pub = get(db, 'caPublic/nA'); assert.equal(pub.bl, T.x + fr(30 * DAY)); assert.deepEqual([pub.bases.length, pub.reg], [1, REG], 'the rest of its summary kept');
  assert.equal(get(db, 'caPublic/nB').bl, undefined);
  const e = get(db, 'caLedger/nA/p/0').e; assert.deepEqual(e.map(x => [x.k, x.v, x.r]), [['casus', 1, ID], ['casus', 0, ID]]);
  await run(db, T.a); assert.deepEqual([cas(db).open, cas(db).due, cas(db).st], [false, '', 'idle']); assert.equal(get(db, 'caPublic/nA').bl, T.x + fr(30 * DAY), 'not twice');
  assert.equal((await run(db, T.a + 99 * DAY)).n, 0, 'nothing left to come');
  /* a run that comes late counts from the day it ended all the same */
  const late = world(); await send(late); await run(late, T.x + 5 * HOUR); assert.equal(get(late, 'caPublic/nA').bl, T.x + fr(30 * DAY));
});

test('a war with no battle costs it too, a battle nothing', async () => {
  const T = C.casTimes(VALS, NOW, fr), at = async db => { await run(db, T.x); assert.equal(cas(db).st === 'war' || cas(db).st === 'done', true, cas(db).st); return run(db, T.a); };
  const warred = async (more = {}) => { const db = world({ more }); await send(db); await saveWar(db, { now: T.w }); return db; };
  let db = await warred(); await at(db); assert.deepEqual([cas(db).st, cas(db).open], ['idle', false]); assert.ok(get(db, 'caPublic/nA').bl);
  /* a peace since changes nothing */
  db = await warred(); rec(db, 'nA', n => { n.peace = { nB: T.w + 9 }; }); rec(db, 'nB', n => { n.peace = { nA: T.w + 9 }; }); await at(db); assert.equal(cas(db).st, 'idle');
  /* a battle the referee logged, of either side */
  for (const [u, foe] of [['nA', 'nB'], ['nB', 'nA']]) { db = await warred({ [`armies/${u}/log/1`]: { d: foe, t: T.w + 99, win: false } }); await at(db); assert.deepEqual([cas(db).st, cas(db).open], ['done', false]); assert.equal(get(db, 'caPublic/nA').bl, undefined); }
  db = await warred({ 'armies/nA/log/1': { d: 'nB', t: NOW - 5 }, 'armies/nA/log/2': { d: 'nC', t: T.w + 5 } }); await at(db); assert.equal(cas(db).st, 'idle', 'one from before, or with someone else, does not count');
  /* one of the resolver's */
  db = await warred(); put(db, 'caCasus/' + ID, { bt: 'b1' }); await at(db); assert.equal(cas(db).st, 'done');
  /* a war the other side declared, on a page that never told: read from the records */
  db = world(); await send(db); rec(db, 'nB', n => { n.wars = { nA: { t: T.w + 3 } }; }); await run(db, T.x); assert.deepEqual([cas(db).st, cas(db).wb, cas(db).wt], ['war', 'nB', T.w + 3]);
});

test('two of a pair not yet closed: a war and its battle count for the one they belong to, never for the one before it', async () => {
  const T = C.casTimes(VALS, NOW, fr), at = T.x + 1, T2 = C.casTimes(VALS, at, fr), two = (db, id = ID2) => get(db, 'caCasus/' + id);
  const second = async (db, first = d => run(d, T.x), now = at, cfg) => { await send(db); await first(db); await send(db, { id: ID2, uid: 'nB', d: 'nA', now, cfg }); return db; };
  const battle = async (db, id, when) => { const ctx = { db, reg: REG, now: when, state: new Map() }; await db.runTransaction(async tx => { await D.casusLoad(tx, ctx, 'nB', 'nA'); D.casusFought(tx, ctx, 'nB', 'nA', id, when); }); };
  /* the first ran out; the second leads to a war, begun by the side that sent it, with a battle */
  let db = await second(world()); const bl = get(db, 'caPublic/nA').bl; await saveWar(db, { uid: 'nB', d: 'nA', now: T2.w });
  assert.deepEqual([two(db).st, two(db).wb, cas(db).st], ['war', 'nB', 'idle'], 'the war is the second’s'); await battle(db, 'bt1', T2.w + 5); assert.deepEqual([two(db).bt, cas(db).bt], ['bt1', undefined]);
  await run(db, T.a); await run(db, T2.a); assert.deepEqual([cas(db).st, cas(db).open, two(db).st, two(db).open], ['idle', false, 'done', false]); assert.equal(get(db, 'caPublic/nA').bl, bl, 'the first ended as it did, with its blame'); assert.equal(get(db, 'caPublic/nB').bl, undefined);
  /* the first led to a war that a peace ended with no battle; the second, once the truce is over (a short one, set in the
     portal), to one with a battle, noted here or in a log */
  const SHORT = { ...conf(), vals: { ...VALS, 'war.truce': 1 } };
  const at3 = T.w + 73 * HOUR, T3 = C.casTimes(VALS, at3, fr); assert.ok(at3 < T.a && T3.w < T.a);
  for (const logged of [false, true]) {
    db = await second(world(), async d => { await saveWar(d, { now: T.w }); for (const [a, b] of [['nA', 'nB'], ['nB', 'nA']]) rec(d, a, n => { n.wars = { [b]: { t: T.w, g: 'c' } }; n.peace = { [b]: T.w + 9 }; }); await run(d, T.x); }, at3, SHORT);
    assert.deepEqual([cas(db).st, cas(db).open], ['war', true]); await saveWar(db, { uid: 'nB', d: 'nA', now: T3.w, vals: SHORT.vals });
    if (logged) put(db, 'armies/nB/log/1', { d: 'nA', t: T3.w + 5, win: true }); else await battle(db, 'bt2', T3.w + 5);
    assert.equal(cas(db).bt, undefined); await run(db, T.a); assert.deepEqual([cas(db).st, cas(db).open], ['idle', false], 'the first had none'); assert.ok(get(db, 'caPublic/nA').bl);
    await run(db, T3.a); assert.equal(two(db).st, 'done'); assert.equal(get(db, 'caPublic/nB').bl, undefined);
  }
  /* the first's own end comes late, after a war on the second: not its war */
  db = await second(world(), async () => {}); rec(db, 'nB', n => { n.wars = { nA: { t: T2.w + 3 } }; }); await run(db, T2.w + 4); assert.deepEqual([cas(db).st, cas(db).wt], ['idle', undefined]);
  /* which one a battle belongs to: the latest that led to a war, else the latest that stands */
  const L = (at, st, more = {}) => ({ at, st, open: true, ...more }); assert.equal(C.casFor([L(1, 'war'), L(2, 'on')], 3).at, 1); assert.equal(C.casFor([L(1, 'war', { bt: 'x' }), L(2, 'war')], 3).at, 2); assert.equal(C.casFor([L(1, 'idle'), L(2, 'on')], 3).at, 2); assert.equal(C.casFor([L(1, 'idle'), L(9, 'on')], 3), null);
});

test('a battle at a march’s arrival is noted on it once, and only while it stands', async () => {
  const db = world(); await send(db); const ctx = { db, reg: REG, now: NOW + 9, state: new Map() };
  await db.runTransaction(async tx => { await D.casusLoad(tx, ctx, 'nB', 'nA'); D.casusFought(tx, ctx, 'nB', 'nA', 'bt1', NOW + 5); D.casusFought(tx, ctx, 'nB', 'nA', 'bt2', NOW + 6); });
  assert.equal(cas(db).bt, 'bt1'); assert.equal(cas(db).st, 'on');
  const c2 = { db, reg: REG, now: NOW + 9, state: new Map() }; await db.runTransaction(async tx => { await D.casusLoad(tx, c2, 'nA', 'nC'); D.casusFought(tx, c2, 'nA', 'nC', 'bt3', NOW + 5); });
  assert.match(read('functions/ca-march-due.js'), /await casusLoad\(tx, ctx, ev\.u, foe\);/); assert.match(read('functions/ca-march-due.js'), /casusFought\(tx, ctx, u, foe, id, at\);/);
});

test('a nation gone, founded again or moved, or the lever off: void, and nobody pays', async () => {
  const T = C.casTimes(VALS, NOW, fr);
  for (const f of [db => db.store.delete('nations/nB'), db => db.store.delete('nations/nA'), db => rec(db, 'nB', n => { n.founded = NOW + 5; }), db => put(db, 'nations/nB', { reg: 'terra' })]) {
    const db = world(); await send(db); f(db); const r = await run(db, T.x); assert.equal(r.ev[0].ok, true, r.ev[0].why); assert.deepEqual([cas(db).st, cas(db).open], ['void', false]); assert.equal(get(db, 'caPublic/nA').bl, undefined);
  }
  const db = world(); await send(db); await run(db, T.x, { lv: LV_OFF }); assert.equal(cas(db).st, 'void');
  /* a computer nation pays nothing */
  const n = world(); await n.runTransaction(tx => K.casusFromNpc(tx, n, { x: { id: 'npc-x', name: 'Abacus' }, uid: 'nB', name: 'Brask', reg: REG, parts: OFF, cfg: conf(), now: NOW, dueAdd: R.dueAdd }));
  const id = [...n.store.keys()].find(k => k.startsWith('caCasus/')), last = n.store.get(id).x; assert.equal(last, C.casTimes(VALS, NOW, fr, 'away').x); assert.match(id, /^caCasus\/cb[A-Za-z0-9]{10}$/);
  assert.deepEqual([n.store.get(id).u, n.store.get(id).d, C.casDemands(n.store.get(id).m).length], ['npc-x', 'nB', 3]);
  const r = await run(n, last); assert.equal(r.ev[0].ok, true, r.ev[0].why); assert.equal(n.store.get(id).st, 'idle'); assert.equal(n.store.get('caPublic/npc-x'), undefined);
});

test('a nation that is gone takes its casus belli with it', () => {
  assert.match(read('functions/ca-forces.js'), /of \[\[CAS_COL, 'u'\], \[CAS_COL, 'd'\], \[WAR_COL, 'a'\], \[WAR_COL, 'd'\]\]\) \{ const l = await db\.collection\(col\)\.where\(f, '==', uid\)\.get\(\);/);
});

/* ── its reputation ── */
test('the reputation it leaves: Sabre-Rattler, below a Warmonger, 10 more affinity asked, until its day', () => {
  const old = { founded: NOW - 60 * DAY };
  assert.equal(Rep.repOf(old, [], 'nA', NOW, NOW + 1), 'bluff'); assert.equal(Rep.repOf(old, [], 'nA', NOW, NOW), 'iso'); assert.equal(Rep.repOf(old, [], 'nA', NOW), 'iso');
  assert.equal(Rep.repOf({ ...old, log: [1, 2, 3].map(i => ({ k: 'war', t: NOW - i })) }, [], 'nA', NOW, NOW + 1), 'war');
  assert.deepEqual([Rep.REP_NAME.bluff, Rep.REP_NEED.bluff], ['Sabre-Rattler', 10]);
  assert.match(read('functions/treaties.js'), /const pub = caOn\(reg, 'ca1', await caParts\(db\)\) \? await tx\.get\(publicRef\(db, who\.uid\)\) : null, bl = pub \? /);
});

/* ── told ── */
test('the letter and the push: who, why, what, and until when', () => {
  const L = warLetter({ site: 'https://x.test', from: 'a@x.test' }, { to: 'b@x.test', kind: 'casus', by: 'Ardent <b>', nation: 'Brask', at: NOW, reason: 'A border dispute', demands: 'hand over 2 hexes', tok: 'T' });
  assert.equal(L.subject, 'Ardent <b> has sent you a casus belli'); assert.match(L.html, /Ardent &lt;b&gt;/); assert.doesNotMatch(L.html, /Ardent <b>/);
  for (const s of [L.html, L.text]) { assert.match(s, /a border dispute/); assert.match(s, /hand over 2 hexes/); assert.match(s, / UTC/); assert.match(s, /mail\?t=T/); }
  assert.match(read('functions/letters.js'), /title: `\$\{by\} has sent you a casus belli`/);
  assert.match(read('functions/ca-casus.js'), /if \(!r\.dup && !npc\) await casusTell\(db, r\.casus\);/, 'once, to a player, after it is written');
});

/* ── dark, and what is where ── */
test('dark: a ca1 op of the lever group cb; its numbers; its records; its document public and the server’s alone', () => {
  assert.ok(CA_OPS.ca1.includes('caCasus')); assert.equal(caPartOf('caCasus'), 'ca1'); assert.equal(caGroupOf('caCasus'), 'cb'); assert.deepEqual([...CA_GROUPS.cb.ops], ['caCasus', 'caCasusAns', 'caCasusSee', 'caCease', 'caPeace', 'caChanMute', 'caAsk']); assert.ok(CA_OPS.ca1.includes('caCasusSee') && caPartOf('caCasusSee') === 'ca1' && caGroupOf('caCasusSee') === 'cb');
  for (const k of Object.values(C.CAS_CFG)) { const e = SCHEMA.entries[k]; assert.ok(e && e.issue === (k === 'casus.wait' ? 841 : 840) && e.part === 'ca1' && !valueError(e, e.def), k); }
  assert.equal(LEDGER_KINDS.casus.type, 'record');
  for (const f of ['firestore.rules', 'firestore.forbidden.rules']) { const m = read(f).match(/match \/caCasus\/\{id\} \{([\s\S]*?)\n {4}\}/); assert.ok(m, f); assert.match(m[1], /allow write: if (frIn\(\) && \()?false\)?;/); }
  assert.deepEqual([...F.CA_VIEWS.public.fields], ['bases', 'title', 'sf', 'bl', 'wn', 'ag', 'mb', 'lv']);
  assert.equal(read(OUT), current(), 'game/lazy/cacasuscore.js is current: node tools/ca-casus-lazy.mjs');
});

/* ── the time to answer follows the defender (#841) ── */
test('the shortest and the longest time to answer: 2.5 hours from when it opens the game, 24 hours after it was sent at the latest', () => {
  const t = C.casTimes(VALS, NOW, same, 'away'), c = { st: 'on', open: true, at: NOW, ...t }, open = h => C.casOpened(c, NOW + h * HOUR);
  assert.deepEqual([t.w - NOW, t.x - t.w, t.a - NOW, t.aw, t.ws], [24 * HOUR, 3 * DAY, 14 * DAY, true, 2.5 * HOUR], 'as if it never opens the game');
  for (const [h, w] of [[0, 2.5], [1, 3.5], [10, 12.5], [21.5, 24], [22, 24], [23.9, 24]]) {
    const o = open(h); assert.equal((o.w - NOW) / HOUR, w, `opened after ${h} hours`); assert.deepEqual([o.x - o.w, o.a, o.aw, o.ws], [3 * DAY, t.a, undefined, 2.5 * HOUR], 'three days to begin the war all the same');
    assert.equal(C.casOpened(o, NOW + (h + 0.5) * HOUR), o, 'opened once: no second time to answer');
  }
  assert.equal(open(24), c, 'its time is over'); assert.equal(C.casOpened(c, NOW - HOUR).w, NOW + 2.5 * HOUR, 'a clock that runs behind gives no less'); assert.equal(C.casOpened({ ...c, st: 'gave' }, NOW).st, 'gave');
  const f = C.casTimes(VALS, NOW, fr, 'away'); assert.deepEqual([f.w - NOW, f.ws], [6 * HOUR, 2.5 * HOUR / 4], 'four times as fast in the Reach');
  assert.equal(C.casTimes({ ...VALS, 'casus.wait': 1 }, NOW, same, 'away').w, NOW + 2.5 * HOUR, 'the longest is never less than the time to answer');
  assert.equal(C.casTimes({ ...VALS, 'casus.wait': null }, NOW, same, 'away'), null);
  /* no time at all */
  const g = C.casTimes(VALS, NOW, same, 'gone'), n = { st: 'on', open: true, at: NOW, ...g }; assert.deepEqual([g.w, g.x, g.nw, g.aw], [NOW, NOW + 3 * DAY, true, undefined]);
  assert.deepEqual([C.casPhase(n, NOW), C.casPhase(n, NOW - 1), C.casMayWar(n, NOW), C.casOpened(n, NOW)], ['ready', 'ready', true, n]);
});

test('no time to answer for a nation from Quiet on; one on Leave counts as active', () => {
  const at = (days, rec = {}) => fadeStage(fadeClock({ founded: NOW - 200 * DAY, ...rec }, NOW - days * DAY, 0, NOW), NOW), w = (...a) => C.casWindow(at(...a), false), leave = { away: { a: NOW - 19 * DAY, b: NOW + 5 * DAY } };
  assert.deepEqual([0, 1, 13.9].map(d => w(d)), ['away', 'away', 'away']); assert.deepEqual([14, 20, 26, 40].map(d => w(d)), ['gone', 'gone', 'gone', 'gone']);
  assert.deepEqual([at(20), at(20, leave), w(20, leave)], ['quiet', 'active', 'away'], '20 days without play, 19 of them on Leave');
  assert.equal(C.casWindow('quiet', true), '', 'a computer nation is always at its desk');
  assert.deepEqual([at(26), at(36), at(46.5)].map(s => C.CAS_LOST.includes(s)), [true, true, true]); assert.equal(C.CAS_LOST.includes(at(20)), false);
});

test('the server: a war on a nation nobody has played for 14 days may begin at once, and none on one it has lost', async () => {
  const w = (days, rec = {}) => { const db = world({ reg: REAL, b: { rec: { founded: NOW - 200 * DAY, ...rec } } }); put(db, 'nations/nB', { ts: { toMillis: () => NOW - days * DAY } }); return db; }, o = { reg: REAL, parts: ON, open: false };
  let db = w(15), r = await send(db, o); assert.deepEqual([r.casus.w, r.casus.nw, r.casus.aw, r.casus.x], [NOW, true, undefined, NOW + 3 * DAY]);
  const war = (db, now) => db.runTransaction(async tx => { const before = JSON.parse(get(db, 'nations/nA').j), n = { ...before, wars: { nB: { t: now } } }; const W = await K.casusWars(tx, db, { uid: 'nA', reg: REAL, before, n, ids: ['nB'], now, vals: VALS, parts: ON, lv: LV }); K.casusWarNote(tx, db, 'nA', { reg: REAL, parts: ON, ...W, now }); });
  await war(db, NOW + 5); assert.equal(get(db, 'caCasus/' + ID).st, 'war', 'at once');
  /* it comes back before the war: no time to answer, though it may still give in */
  db = w(15); await send(db, o); const was = get(db, 'caCasus/' + ID); await see(db, 'nB', { reg: REAL, parts: ON, now: NOW + HOUR }); assert.deepEqual(get(db, 'caCasus/' + ID), was); assert.deepEqual(['give', 'offer'].map(a => C.casAnswerWhy(was, 'nB', a, NOW + 5)), ['', 'ca_cas_late']);
  db = w(20, { away: { a: NOW - 19 * DAY, b: NOW + 5 * DAY } }); r = await send(db, o); assert.deepEqual([r.casus.w, r.casus.aw, r.casus.nw], [NOW + DAY, true, undefined], 'on Leave: active');
  await assert.rejects(war(db, NOW + DAY - HOUR), e => code(e) === 'ca_war_casus'); await war(db, NOW + DAY); assert.deepEqual([get(db, 'caCasus/' + ID).st, get(db, 'caCasus/' + ID).aw], ['war', true], 'never opened: after 24 hours all the same');
  for (const days of [26, 36]) await refused(send(w(days), o), 'ca_cas_fade');
});

test('the defender opens the game: its time runs from there, once, and the event that ends the war comes forward', async () => {
  const db = world(), c0 = () => get(db, 'caCasus/' + ID); await send(db, { open: false }); const was = c0(), T = C.casTimes(VALS, NOW, fr, 'away'), now = NOW + HOUR;
  assert.deepEqual(await see(db, 'nA', { now }), { ...was, id: ID }, 'its sender looks: nothing changes'); assert.deepEqual(c0(), was);
  await assert.rejects(see(db, 'nC', { now }), e => code(e) === 'ca_cas_stale'); await assert.rejects(see(db, 'nB', { now, id: ID2 }), e => code(e) === 'ca_cas_stale'); await assert.rejects(see(db, 'nB', { now, reg: REAL }), e => code(e) === 'ca_cas_stale');
  const r = await see(db, 'nB', { now }), c = c0(); assert.deepEqual([c.w, c.x, c.a, c.aw, c.ws, r.w], [now + fr(2.5 * HOUR), now + fr(2.5 * HOUR) + fr(3 * DAY), T.a, undefined, fr(2.5 * HOUR), c.w]);
  assert.equal(get(db, 'caDue/' + was.due) === undefined || get(db, 'caDue/' + c.due).at === c.x, true); assert.deepEqual([...db.store.keys()].filter(k => k.startsWith('caDue/')).map(k => get(db, k).at), [c.x], 'one event, at its new last day');
  await see(db, 'nB', { now: now + 60000 }); assert.deepEqual(c0(), c, 'once');
  await refused(saveWar(db, { now: c.w - 6000 }), 'ca_war_casus'); await saveWar(db, { now: c.w }); assert.equal(c0().st, 'war');
});

test('the defender’s clock: from the hour its game keeps, for the sender alone, and not for one who hides when it is online', async () => {
  const db = fakeDb({ 'nationx/nB': { j: JSON.stringify({ crz: 330 }) }, 'nationx/nC': { j: JSON.stringify({ crz: -300 }) }, 'nationp/nC': { j: JSON.stringify({ dmx: { on: 0 } }) }, 'nationx/nD': { j: JSON.stringify({ crz: 9999 }) }, 'nationx/nE': { j: '{' } });
  db.getAll = (...rs) => Promise.all(rs.map(r => r.get()));
  assert.deepEqual(await Promise.all(['nB', 'nC', 'nD', 'nE', 'nF'].map(u => K.casusClock(db, u))), [330, null, null, null, null]);
  const src = read('functions/ca-casus.js'); assert.match(src, /const z = casus\.u === uid && casus\.st === 'on' && now <= casus\.x && !isNpc\(casus\.d\) \? await casusClock\(db, casus\.d\) : null;/); assert.doesNotMatch(src.slice(src.indexOf('export async function casusSend')), /crz:/, 'kept nowhere');
});

test('a computer nation’s: until the tester opens the game, or as if nobody had been there, with its war begun', async () => {
  const from = war => { const db = world(); return db.runTransaction(tx => K.casusFromNpc(tx, db, { x: { id: 'npc-x', name: 'Abacus' }, uid: 'nB', name: 'Brask', reg: REG, parts: OFF, cfg: conf(), war, now: NOW, dueAdd: R.dueAdd })).then(r => r.casus); };
  const a = await from(false), b = await from(true); assert.deepEqual([a.st, a.aw, a.w], ['on', true, NOW + 6 * HOUR]); assert.deepEqual([b.st, b.live, b.open, b.nw, b.w, b.wt, b.wb], ['war', false, true, true, NOW, NOW, 'npc-x']);
  /* one of the tester's to a computer nation: 2.5 hours, or none when they ask for it; to a player nobody can */
  assert.equal(C.casInput({ id: ID, d: 'npc-x', r: 'border', m: SORRY, nw: true }).nw, true); assert.equal(C.casInput({ id: ID, d: 'nB', r: 'border', m: SORRY, nw: true }).nw, undefined);
  for (const [nw, w] of [[false, NOW + fr(2.5 * HOUR)], [true, NOW]]) { const r = await send(world(), { d: 'npc-x', npc: { name: 'Abacus' }, nw }); assert.deepEqual([r.casus.w, r.casus.nw === true, r.casus.aw], [w, nw, undefined]); }
});

test('the letter and the push say how its time to answer runs', () => {
  const L = o => warLetter({ site: 'https://x.test', from: 'a@x.test' }, { to: 'b@x.test', kind: 'casus', by: 'Ardent', nation: 'Brask', at: NOW, reason: 'A border dispute', demands: 'hand over 2 hexes', tok: 'T', ...o });
  for (const s of [L({ away: 2.5 * HOUR }).text, L({ away: 2.5 * HOUR }).html.replace(/<\/?b>/g, '')]) assert.match(s, /gives Brask 2\.5 hours from when you open the game, and until [^.]* UTC at the latest\./);
  const g = L({ gone: true }); for (const s of [g.text, g.html]) { assert.match(s, /Nobody has played your nation for 14 days, so the war may begin at once\./); assert.doesNotMatch(s, /until/); }
  assert.match(read('functions/ca-casus.js'), /away: c\.aw === true \? c\.ws : 0, gone: c\.nw === true/);
});

/* ── the page: game/parts/js/2026-12-23-ca-casus.js, game/lazy/cacasuscore.js and game/lazy/cacasus.js, on stand-ins
   (test/ca-casus-page.mjs) ── */
test('the page: a war with a player begins with the form; a declaration from anywhere opens it', async () => {
  const P = page(); assert.match(P.box2(), /A war with Brask &amp; Co begins with a casus belli: your reason, and demands it has 38 min to answer, from when it next opens the game\./); assert.match(P.box2(), /data-cas="open" data-id="foe">Send a casus belli…/); assert.doesNotMatch(P.box2(), /war-ask/);
  P.S.confirmWar = 'foe'; assert.doesNotMatch(P.box2(), /war-declare/, 'the war picker’s confirmation too');
  P.X.declareWar('foe'); await settle(); assert.deepEqual(P.declared, []); assert.equal(P.S.confirmWar, null); assert.match(P.dlg().innerHTML, /role="dialog" aria-modal="true" aria-labelledby="cas-h"/); assert.match(P.dlg().innerHTML, /A casus belli for Brask &amp; Co/);
  P.X.declareWar('npc-1'); assert.deepEqual(P.declared, ['npc-1'], 'a computer nation as before');
  const W = page({ war: true }); W.X.declareWar('foe'); assert.deepEqual(W.declared, ['foe'], 'a war already on');
  const S = page({ h: '<div class="war-box calm cpw-box">Brask is too small to attack.</div>' }); assert.equal(S.box2(), S.box2().replace(/data-cas/, '')); assert.doesNotMatch(S.box2(), /Send a casus/, 'a protected nation: the server’s own word');
  const Z = page(); Z.lazyOff = true; assert.match(Z.box2(), /Loading/); assert.doesNotMatch(Z.box2(), /war-ask/, 'no button that would be refused while it loads');
});

test('the page: the form: a reason, up to three demands, hexes on the map of the border, and what follows', async () => {
  const P = page({ answer: q => ({ ok: true, casus: { ...C.casInput(q), id: q.id, reg: REG, p: 'foe~me', u: 'me', un: 'Ardent', d: 'foe', dn: 'Brask', at: NOW, ...C.casTimes(VALS, NOW, fr, 'away'), st: 'on', live: true, open: true } }) });
  await P.X.casOpen('foe'); const first = P.dlg().innerHTML;
  assert.match(first, /id="cas-send" data-cas="send" disabled/); assert.match(first, /Choose your reason\./);
  for (const R of Object.values(C.CAS_REASONS)) assert.ok(first.includes(R.n), R.n); for (const D of Object.values(C.CAS_DEMANDS)) assert.ok(first.includes('<b>' + D.n + '</b>'), D.n);
  assert.match(first, /has <b>38 min<\/b> to answer from when it next opens the game, and until T\+360 at the latest\. Then either of you may begin the war, for 1080 min\./); assert.doesNotMatch(first, /at once|cas-nw/); assert.match(first, /counts against your reputation until day 8/); assert.match(first, /You can send Brask &amp; Co no other before T\+5040\. Once this one has run out, Brask &amp; Co may send you one\./);
  P.edit({ name: 'cas-r', value: 'land' }); assert.match(P.body, /Choose at least one demand\./);
  P.edit({ dataset: { k: 'hex' }, checked: true }); assert.match(P.body, /Choose the hexes you demand\./);
  const theirs = [...P.body.matchAll(/data-cas="hex" data-c="(\d+)"/g)].map(m => +m[1]); assert.ok(theirs.length > 15); assert.ok(theirs.every(c => P.T.owner[c] === 1 && c !== P.foe.cap && c !== at(5, 8)), 'theirs alone, no city'); assert.ok(theirs.some(c => c % COLS === 7), 'from the border on');
  for (const c of theirs.slice(0, 11)) P.press('hex', { c: String(c) }); assert.match(P.body, /10 of 10 chosen\./); assert.equal((P.body.match(/aria-checked="true"/g) || []).length, 10); assert.match(P.body, /aria-disabled="true"/);
  for (const c of theirs.slice(2, 10)) P.press('hex', { c: String(c) }); assert.match(P.body, /You demand that Brask &amp; Co hand over 2 hexes\./);
  P.edit({ dataset: { k: 'city' }, checked: true }); assert.match(P.body, /<option value="88" selected>Porto<\/option>/); assert.doesNotMatch(P.body, /Seat/, 'not the capital');
  P.edit({ dataset: { k: 'leave' }, checked: true }); assert.match(P.body, /The Pact/); assert.doesNotMatch(P.body, /Computers/); assert.match(P.body, /id="cas-d-pay" data-k="pay" disabled/, 'three at most');
  P.edit({ dataset: { k: 'city' }, checked: false }); P.edit({ dataset: { k: 'tribute' }, checked: true }); P.edit({ id: 'cas-tribute', value: '30' });
  P.press('send'); P.press('send'); await settle();
  assert.equal(P.asked.length, 1, 'one press'); assert.deepEqual({ ...P.asked[0], id: 0 }, { op: 'caCasus', id: 0, d: 'foe', r: 'land', m: [{ k: 'hex', c: theirs.slice(0, 2).sort((a, b) => a - b) }, { k: 'tribute', n: 30 }, { k: 'leave', a: 'al1' }] }); assert.match(P.asked[0].id, C.CAS_ID);
  assert.equal(P.dlg(), null); assert.equal(P.toasts.at(-1), 'Sent. Brask & Co has 38 min to answer from when it next opens the game, and until T+360 at the latest.'); assert.match(P.box2(), /Casus belli: Brask &amp; Co has not seen it yet<\/p><p>It has <b>38 min<\/b> to answer from when it next opens the game, and until T\+360 at the latest\. You demand that it:/);
  /* refused: the server's words, the form kept, the same id again */
  let n = 0; const E = page({ answer: () => { n++; throw Object.assign(new Error(C.CAS_WHY.ca_cas_again), { code: 'ca_cas_again', details: { until: NOW + 600000 } }); } }); await E.X.casOpen('foe'); E.edit({ name: 'cas-r', value: 'insult' }); E.edit({ dataset: { k: 'sorry' }, checked: true }); E.press('send'); await settle(); E.press('send'); await settle();
  assert.match(E.body, /role="alert">You sent this nation a casus belli lately, or one between the two of you still stands\. You can send one T\+10\.</); assert.equal(n, 2); assert.equal(E.asked[0].id, E.asked[1].id);
  const small = page({ vsOut: { why: 'people', say: 'Brask is too small to attack: because.' } }); await small.X.casOpen('foe'); assert.match(small.dlg().innerHTML, /role="alert">Brask is too small to attack: because\.</); assert.match(small.dlg().innerHTML, /id="cas-send" data-cas="send" disabled/);
  E.fire('keydown', { closest: () => null }, { key: 'Escape' }); assert.equal(E.dlg(), null);
});

test('the page: the war box while they have time, once it has passed, and after', () => {
  for (const mine of [true, false]) {
    const P = page(), c = P.put({}, mine);
    assert.match(P.box2(), mine ? /You gave Brask &amp; Co until T\+38\. You demand that it:/ : /Brask &amp; Co gives you until T\+38\. It demands that you:/); assert.match(P.box2(), /<li>Hand over 2 hexes/); assert.match(P.box2(), /data-cas="show" data-c="40"/); assert.doesNotMatch(P.box2(), /war-ask|data-cas="open"/);
    P.X.declareWar('foe'); assert.deepEqual(P.declared, []); assert.match(P.toasts.at(-1), /The war may begin T\+38\./); assert.equal(P.X.casReady('foe'), false);
    P.clock.t = c.w; assert.match(P.box2(), /the war may begin[\s\S]*Either of you may begin the war until T\+\d+\.[\s\S]*data-act="war-ask"[^>]*>Begin the war…</); assert.equal(P.X.casReady('foe'), true); P.X.declareWar('foe'); assert.deepEqual(P.declared, ['foe']);
    P.clock.t = c.x + 1; assert.equal(P.X.casReady('foe'), false); assert.doesNotMatch(P.box2(), /war-ask/); P.X.declareWar('foe'); assert.deepEqual(P.declared, ['foe'], 'no war on it any more');
    /* its sender waits; the side it was sent to may send its own at once */
    if (mine) { assert.match(P.toasts.at(-1), /You sent Brask & Co a casus belli lately\. You can send the next one T\+5040\./); assert.match(P.box2(), /You sent Brask &amp; Co a casus belli on day 0\. You can send the next one T\+5040\. Until then only Brask &amp; Co can send one\./); assert.doesNotMatch(P.box2(), /data-cas="open"/); }
    else { assert.match(P.box2(), /The casus belli Brask &amp; Co sent you has run out, so you can send one now\.<\/p><p>A war with Brask &amp; Co begins with[\s\S]*data-cas="open"/); assert.equal(P.X.casHold('foe'), null);
      /* and does: both are open now, and the one that stands is shown */
      const t = C.casTimes(VALS, P.clock.t, fr); P.put({ id: ID2, at: P.clock.t, ...t }); assert.match(P.box2(), /You gave Brask &amp; Co until/); assert.equal(P.X.casOf('foe').id, ID2); P.clock.t = t.w; assert.equal(P.X.casReady('foe'), true); P.clock.t = t.x + 1; assert.match(P.box2(), /You can send the next one/); P.box.CCB.out.delete(ID2); }
    P.clock.t = c.a; assert.match(P.box2(), /data-cas="open"/, 'and then a new one');
  }
  const N = page({ npc: true }); assert.match(N.box2(), /war-ask[\s\S]*class="btn ghost" data-cas="open" data-id="npc-forbidden-x"/, 'a computer nation in the Reach: war as before, or one to test'); N.box.REG.id = REAL; assert.doesNotMatch(N.box2(), /data-cas/);
  const O = page(); assert.equal(O.box.warOfficeView(), '<header></header><div class="wo-grid"></div>'); O.put(); assert.match(O.box.warOfficeView(), /<\/header><section class="section cas-office"[\s\S]*data-act="visit" data-id="foe"[\s\S]*<div class="wo-grid">/);
});

test('the page: the pop-up of one sent to you, once a device, never over another; the clock; the end asked for', async () => {
  const P = page(), c = P.put({}, false); P.pop(); const h = P.dlg().innerHTML;
  assert.match(h, /An ultimatum<\/p><h2 class="h2" id="cas-h" tabindex="-1">Brask &amp; Co has sent you a casus belli/); assert.match(h, /Land was lost, and is wanted back\. So says Brask &amp; Co/); assert.match(h, /<li>Apologise in public<\/li>/); assert.match(h, /You have <b data-cas-t="\d+">38 min<\/b>, until T\+38\./); assert.match(h, /data-act="dm-open" data-id="foe"/);
  const d = P.dlg(); P.pop(); assert.equal(P.dlg(), d, 'one at a time'); P.press('show', { c: String(at(2, 8)) }); assert.deepEqual([P.dlg(), P.at, P.went, P.S.mapCell], [null, at(2, 8), ['map'], at(2, 8)]);
  P.pop(); assert.equal(P.dlg(), null, 'seen on this device'); assert.deepEqual(JSON.parse(P.box.localStorage.m['edictum.casus.seen']), [ID]);
  const Q = page(); Q.put({}, false); Q.box.document.hidden = true; Q.pop(); assert.equal(Q.dlg(), null, 'not in a hidden tab'); Q.box.document.hidden = false; Q.box.OBS = {}; Q.pop(); assert.equal(Q.dlg(), null); Q.box.OBS = null; Q.pop(); assert.ok(Q.dlg()); Q.press('war'); assert.deepEqual(Q.went, ['war']);
  const M = page(); M.put(); M.pop(); assert.equal(M.dlg(), null, 'not of one’s own');
  /* the clock: drawn again when a time passes, and the server asked to end one of ours, every half minute at most */
  const K2 = page(); const k = K2.put(); K2.X.casTick(); const n = K2.drawn; assert.ok(n > 0); K2.X.casTick(); assert.equal(K2.drawn, n, 'the minutes alone'); K2.clock.t = k.w; K2.X.casTick(); assert.equal(K2.drawn, n + 1); assert.equal(K2.resolves, undefined);
  K2.clock.t = k.x + 1; K2.X.casTick(); await settle(); assert.equal(K2.resolves, 1); K2.X.casTick(); await settle(); assert.equal(K2.resolves, 1); K2.clock.t += 31000; K2.X.casTick(); await settle(); assert.equal(K2.resolves, 2); assert.ok(c);
});

test('the page: the notices, the region’s news and the headline', () => {
  const P = page(), c = P.put({}, false); assert.deepEqual(J(P.X.notes(NOW)).map(x => [x.k, x.go, x.txt]), [['war', 'war', 'Brask & Co has sent you a casus belli. You have until T+38 to answer its demands.']]);
  assert.equal(P.X.notes(c.w).length, 2);
  const O = page(), o = O.put(); assert.deepEqual(O.X.notes(NOW), []); assert.match(O.X.notes(o.w)[0].txt, /You may begin the war until/); O.put({ st: 'idle', live: false }); O.box.CAB.sum.set('me', { bl: NOW + 30 * DAY }); O.clock.t = o.x + 5; assert.match(O.X.notes(o.x + 5)[0].txt, /ended without a battle\. The region has taken note: it counts against your reputation until day 30\./);
  assert.equal(P.box.HAP_REGION_SOURCES[0](NOW)[0].txt, 'Brask &amp; Co has sent Ardent a casus belli, and waits for its answer until T+38.');
  const D = P.box.DISPATCH_SOURCES[0]({ reg: REG, from: NOW - 5, to: NOW + DAY }); assert.equal(D.length, 1); assert.equal(D[0].h, 'Brask & Co gives Ardent until T+38'); assert.match(D[0].b, /Land was lost, and is wanted back\. So says Brask & Co[\s\S]*It demands that Ardent hand over 2 hexes and apologise in public\./);
  assert.deepEqual(J(P.box.DISPATCH_SOURCES[0]({ reg: REG, from: NOW + 5, to: NOW + DAY })), []); assert.deepEqual(J(P.box.DISPATCH_SOURCES[0]({ reg: 'terra', from: 0, to: NOW + DAY })), []);
});

test('the page is dark: nothing followed, drawn or sent while the part or its lever is off', async () => {
  for (const o of [{ on: false }, { lever: false }]) {
    const P = page(o); P.put(); P.put({}, false); const plainBox = '<div class="row" style="margin-top:16px"><button class="btn danger" data-act="war-ask" data-id="foe">Declare war…</button></div>';
    assert.equal(P.box2(), plainBox); assert.equal(P.box.warOfficeView(), '<header></header><div class="wo-grid"></div>'); P.X.declareWar('foe'); assert.deepEqual(P.declared, ['foe'], 'a war as it is today');
    assert.equal(await P.X.casOpen('foe'), false); P.pop(); assert.equal(P.dlg(), null); assert.deepEqual([P.X.notes(NOW), P.box.HAP_REGION_SOURCES[0](NOW), P.box.DISPATCH_SOURCES[0]({ from: 0, to: NOW + DAY }), P.box.MAP_LEGEND[0]()].map(x => x.length), [0, 0, 0, 0]);
    const g = new Proxy({}, { get() { throw new Error('nothing is drawn'); } }); for (const L of P.box.MAP_LAYERS) L.draw({ g, T: P.T });
  }
  const off = page({ on: false }); off.box.CAB.sum.set('foe', { bl: NOW + DAY }); assert.equal(off.X.casBluff('foe'), 0); const on = page(); on.box.CAB.sum.set('foe', { bl: NOW + DAY }); assert.equal(on.X.casBluff('foe'), NOW + DAY);
});

/* ── the page: the time to answer follows the defender (#841) ── */
const sentBack = who => q => ({ ok: true, casus: { ...C.casInput(q), id: q.id, reg: REG, p: 'foe~me', u: 'me', un: 'Ardent', d: q.d, dn: 'Brask', at: NOW, ...C.casTimes(VALS, NOW, fr, who), st: 'on', live: true, open: true } });
test('the page: the planner says when a war starts at once, and the same press begins it', async () => {
  const P = page({ fade: 'quiet', days: 16, allies: ['al-1', 'al-2'], answer: sentBack('gone') });
  assert.match(P.box2(), /<b>Nobody has played Brask &amp; Co for 16 days: the war starts at once\.<\/b> Send your casus belli/); await P.X.casOpen('foe');
  assert.match(P.dlg().innerHTML, /<p class="cas-now"><b>Nobody has played Brask &amp; Co for 16 days: the war starts at once\.<\/b>/); assert.match(P.dlg().innerHTML, /The war begins the moment you send it\. Its allies A nation, A nation can join the war beside it\./); assert.match(P.dlg().innerHTML, />Send it and begin the war</);
  P.edit({ name: 'cas-r', value: 'insult' }); P.edit({ dataset: { k: 'sorry' }, checked: true }); assert.deepEqual(P.declared, [], 'not before the press'); P.press('send'); await settle(); assert.deepEqual(P.declared, ['foe']); assert.equal(P.X.casReady('foe'), true);
  /* only the server knew it: the war box offers the war, and nothing begins by itself */
  const Q = page({ answer: sentBack('gone') }); await Q.X.casOpen('foe'); assert.doesNotMatch(Q.dlg().innerHTML, /at once/); Q.edit({ name: 'cas-r', value: 'insult' }); Q.edit({ dataset: { k: 'sorry' }, checked: true }); Q.press('send'); await settle();
  assert.deepEqual(Q.declared, []); assert.equal(Q.toasts.at(-1), 'Sent. Nobody has played Brask & Co for 14 days, so the war may begin at once.'); assert.match(Q.box2(), /the war may begin[\s\S]*Nobody had played Brask &amp; Co for 14 days, so there was no time to answer\.[\s\S]*Begin the war…/);
  /* one nobody may begin a war with any more: no form to send */
  const L = page({ fade: 'neglect', days: 26 }); assert.doesNotMatch(L.box2(), /data-cas="open"/); assert.ok(L.box2().includes(C.CAS_WHY.ca_cas_fade.replace(/&/g, '&amp;')), L.box2()); await L.X.casOpen('foe'); assert.match(L.dlg().innerHTML, /id="cas-send" data-cas="send" disabled/); assert.doesNotMatch(L.dlg().innerHTML, /at once/);
  /* a computer nation in the Reach: the tester may ask for it */
  const N = page({ npc: true, answer: sentBack('gone') }), n = N.foe.id; await N.X.casOpen(n); assert.match(N.dlg().innerHTML, /id="cas-nw"><span><b>As if nobody had played it for 14 days/); assert.match(N.dlg().innerHTML, /has until <b>T\+38<\/b> to answer/);
  N.edit({ id: 'cas-nw', checked: true }); assert.match(N.body, /for 14 days: the war starts at once/); N.edit({ name: 'cas-r', value: 'insult' }); N.edit({ dataset: { k: 'sorry' }, checked: true }); N.press('send'); await settle(); assert.equal(N.asked[0].nw, true); assert.deepEqual(N.declared, [n]);
  N.box.REG.id = REAL; await N.X.casOpen(n); assert.doesNotMatch(N.dlg().innerHTML, /cas-nw/);
});

test('the page: the defender’s game tells the server it is open, only while somebody is at it, and then shows the pop-up', async () => {
  const away = C.casTimes(VALS, NOW, fr, 'away'), make = o => { const P = page({ ...o, see: q => ({ ok: true, casus: { ...C.casOpened(P.c, P.clock.t), id: q.id } }) }); P.c = P.put({ ...away }, false); return P; };
  const P = make(); P.pop(); assert.equal(P.dlg(), null, 'told first'); await settle(); assert.deepEqual(P.seen, [ID]); P.pop(); assert.match(P.dlg().innerHTML, /You have <b data-cas-t="\d+">38 min<\/b>, until T\+38\./); P.pop(); assert.equal(P.seen.length, 1);
  assert.deepEqual(J(P.X.notes(NOW)).map(x => x.txt), ['Brask & Co has sent you a casus belli. You have until T+38 to answer its demands.']);
  /* a game left open on a screen nobody looks at: not told, until somebody presses something */
  const Q = make(); Q.clock.t = NOW + 11 * 60000; Q.pop(); await settle(); assert.deepEqual([Q.seen, Q.dlg()], [[], null]); Q.fire('pointerdown', { closest: () => null }); Q.pop(); await settle(); assert.equal(Q.seen.length, 1); Q.pop(); assert.match(Q.dlg().innerHTML, /until T\+49\./, '38 minutes from there');
  /* the server cannot be reached: the pop-up all the same, with the latest it could be, and asked again after half a minute */
  const E = page(); E.put({ ...away }, false); E.pop(); await settle(); E.pop(); assert.match(E.dlg().innerHTML, /You have 38 min to answer from the moment your game reaches the server, and until T\+360 at the latest\./); E.pop(); assert.equal(E.seen.length, 1); E.press('close'); E.clock.t += 31000; E.pop(); await settle(); assert.equal(E.seen.length, 2);
  /* hidden, or looking on: nothing */
  for (const f of [B => { B.document.hidden = true; }, B => { B.OBS = {}; }, B => { B.tabPassive = true; }]) { const H = make(); f(H.box); H.pop(); await settle(); assert.equal(H.seen.length, 0); }
});

test('the page: the pop-up’s ready actions, and the war it led to while its nation was away', async () => {
  const labels = P => [...P.dlg().innerHTML.slice(P.dlg().innerHTML.indexOf('What you can do now')).split('</ul>')[0].matchAll(/>([^<>]+)<\/button>/g)].map(m => m[1]);
  const P = page(); P.put({}, false); P.pop(); assert.deepEqual(labels(P), ['Make a counter-offer…', 'Give in…', 'Refuse', 'Go to your divisions']); P.press('ready', { k: 'divs' }); assert.deepEqual([P.dlg(), P.went], [null, ['cities#cab-sec']]);
  /* refits (#821), when a battalion is behind the current mark; in a war it led to as well */
  const B = page({ old: true }); B.put({}, false); B.pop(); assert.deepEqual(labels(B), ['Make a counter-offer…', 'Give in…', 'Refuse', 'Go to your divisions', 'Refit your divisions']); B.press('ready', { k: 'refit' }); assert.deepEqual([B.dlg(), B.went], [null, ['refit']]);
  const N = page({ bases: 0 }); N.put({}, false); N.pop(); assert.deepEqual(labels(N), ['Make a counter-offer…', 'Give in…', 'Refuse'], 'no base, no divisions');
  /* away: the war had begun */
  const W = page({ war: true }), c = W.put({ ...C.casTimes(VALS, NOW, fr, 'gone'), st: 'war', live: false, wt: NOW + 5, wb: 'foe' }, false); W.pop(); const h = W.dlg().innerHTML;
  assert.match(h, /Brask &amp; Co is at war with you<\/h2>/); assert.match(h, /It came while you were away\. Brask &amp; Co began the war on day 0, with no time to answer, as nobody had played your nation for 14 days\./); assert.deepEqual(labels(W), ['Offer peace…', 'Go to your divisions']); assert.match(h, /data-cas="close" data-act="visit" data-id="foe">Offer peace…/);
  W.press('close'); W.pop(); assert.equal(W.dlg(), null, 'once'); assert.deepEqual(J(W.X.notes(NOW)).map(x => x.txt), ['Brask & Co has sent you a casus belli. Nobody had played your nation for 14 days, so there was no time to answer.']); assert.ok(c);
  /* after a time to answer too, though not when it is over, or this nation began it */
  const U = page({ war: true }); U.put({ st: 'war', live: false, wt: NOW + 5, wb: 'foe' }, false); U.pop(); assert.match(U.dlg().innerHTML, /is at war with you/); assert.doesNotMatch(U.dlg().innerHTML, /while you were away/);
  for (const [o, wb] of [[{ war: false }, 'foe'], [{ war: true }, 'me']]) { const X = page(o); X.put({ st: 'war', live: false, wt: NOW + 5, wb }, false); X.pop(); assert.equal(X.dlg(), null); }
});

test('the page: its sender waits for the defender, and sees what time it is there', async () => {
  const away = C.casTimes(VALS, NOW, fr, 'away'), P = page({ see: q => ({ ok: true, casus: { id: q.id }, z: 330 }) }); const c = P.put({ ...away });
  P.box2(); P.box2(); await settle(); assert.deepEqual(P.seen, [ID], 'asked once'); const off = 330 + new Date(NOW).getTimezoneOffset(), b = P.box2(); assert.ok(b.includes(`It is about <b data-cas-z="330">T+${off}</b> in Brask &amp; Co.`), b); assert.match(b, /has not seen it yet/); assert.equal(P.X.casOf('foe').w, c.w, 'its own document is the server’s to change');
  P.X.declareWar('foe'); assert.equal(P.toasts.at(-1), 'Brask & Co and you have a casus belli between you. The war may begin once Brask & Co has opened the game and had its time to answer, and by T+360 at the latest.');
  assert.equal(P.box.HAP_REGION_SOURCES[0](NOW)[0].txt, 'Ardent has sent Brask &amp; Co a casus belli, and waits for its answer until T+360 at the latest.'); assert.equal(P.box.DISPATCH_SOURCES[0]({ reg: REG, from: NOW - 5, to: NOW + DAY })[0].h, 'Ardent gives Brask & Co until T+360 at the latest');
  /* it has opened the game: told, with the time that is left */
  const o = C.casOpened(c, NOW + HOUR); P.put(o); P.clock.t = NOW + HOUR; assert.deepEqual(J(P.X.notes(P.clock.t)).map(x => [x.t, x.txt]), [[NOW + HOUR, 'Brask & Co has until T+98 to answer your casus belli.']]); assert.match(P.box2(), /You gave Brask &amp; Co until T\+98\./);
  /* one that hides it, or a computer nation: no clock */
  const H = page({ see: q => ({ ok: true, casus: { id: q.id } }) }); H.put({ ...away }); H.box2(); await settle(); assert.doesNotMatch(H.box2(), /It is about/); assert.equal(H.seen.length, 1);
  const N = page({ npc: true }); N.put(); N.box2(); await settle(); assert.equal(N.seen.length, 0);
});
