// How a war ends (#844; docs/ca-wars.md; idea 443 in the private design document). These tests check:
//   - the rules: the score, who holds the land, and when a war ends;
//   - each way it ends, by the server: the demanded land held for a day, a week without a battle won, three weeks in all, the
//     demands accepted after all, peace offered, a surrender; each sealed in both armies' ledgers, once;
//   - a war is kept from the save that starts it, and nothing at all is read or written for a save that touches no war;
//   - the 30-day truce after any of them: no casus belli, no war and no march, whatever the two records still say; and it
//     falls when the land of a peace is not handed over;
//   - the battles count as they are fought, a march's and the referee's, and a third nation's hex ends the hold;
//   - the war is void when a nation of it is gone, and while the lever is off;
//   - the gate: nothing in a real region while the part is off.
// On the emulators: test/ca-casus-store.test.mjs; in a browser: test/ca-wars-e2e.mjs; the page: test/ca-wars-page.test.mjs.
//   node --test test/ca-wars.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-casus-core.js';
import * as W from '../functions/ca-war-core.js';
import * as D from '../functions/ca-war-due.js';
import * as B from '../functions/ca-war.js';
import * as K from '../functions/ca-casus.js';
import * as S from '../functions/ca-casus-settle.js';
import { undeclHold } from '../functions/ca-undeclared-hold.js';
import * as F from '../functions/ca-forces.js';
import * as R from '../functions/ca-resolver.js';
import { holdRef } from '../functions/ca-fight.js';
import { ledgerEmpty } from '../functions/ca-ledger.js';
import { regionLand } from '../functions/ca-bases.js';
import { caForget, caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), LV = caLvOf(null), SHUT = caLvOf({ lv: { cb: 'off' } });
const REG = 'forbidden', REAL = 'meridian', HOUR = 3600000, DAY = 24 * HOUR, MIN = 60000, NOW = 1_800_000_000_000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN };
const conf = () => ({ v: 9, vals: VALS }), fr = ms => regionMs(REG, ms), T = C.casTimes(VALS, NOW, fr), SP = W.warSpans(VALS, fr);
const ID = 'cbAAAAAAAAAA', ID2 = 'cbBBBBBBBBBB', PAIR = 'caWars/nA~nB', GIVE = 'nB_cbaaaaaaaaaag';
const LAND = (() => { const L = regionLand(REG), out = []; for (let i = 0; i < L.length && out.length < 20; i++) if (L[i] === 1) out.push(i); return out; })();
const HEX = [{ k: 'hex', c: [LAND[1], LAND[2]] }], ALL = [...HEX, { k: 'tribute', n: 14 }], SORRY = [{ k: 'sorry' }];

const nation = (o, reg) => ({ reg, name: o.nm, pop: 20, army: 1, ts: { toMillis: () => NOW - MIN }, j: JSON.stringify({ name: o.nm, pop: 20, popAt: NOW, pk: 20, founded: NOW - 60 * DAY, stock: { food: 1000, timber: 400 }, ...(o.rec || {}) }) });
function world({ a = {}, b = {}, reg = REG, more = {} } = {}) {
  const side = (u, o) => ({ ['nations/' + u]: nation(o, reg), ['caLedger/' + u]: ledgerEmpty(), ['caForces/' + u]: { div: {}, rs: {}, rv: 1, reg, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [] } });
  return fakeDb({ ...side('nA', { nm: 'Ardent', ...a }), ...side('nB', { nm: 'Brask', ...b }), ...more });
}
const get = (db, p) => db.store.get(p), put = (db, p, more) => db.store.set(p, { ...db.store.get(p), ...more }), war = db => get(db, PAIR), rec = (db, u) => JSON.parse(get(db, 'nations/' + u).j);
const refused = (p, c, f) => assert.rejects(p, e => (assert.equal(code(e), c, e.message), f && assert.ok(f(e)), true));
const run = (db, now, more = {}) => R.resolveRun(db, REG, { now, parts: OFF, conf: conf(), lv: LV, by: 'test', ...more });
/* every run up to t, as the tick makes them: each when the next event falls due */
async function until(db, t) { const out = []; for (let i = 0; i < 40; i++) { const next = Math.min(...[...db.store].filter(([p, d]) => p.startsWith('caDue/')).map(([, d]) => d.at)); if (!(next <= t)) return out; out.push(await run(db, next)); } throw new Error('it never rests'); }
const seals = (db, u) => (get(db, `caLedger/${u}/p/0`) || { e: [] }).e.filter(e => e.k === 'war').map(e => [e.x, e.v, e.r]);
const send = async (db, { uid = 'nA', d = 'nB', id = ID, m = HEX, now = NOW } = {}) => { await db.runTransaction(tx => K.casusSend(tx, db, { uid, reg: REG, parts: OFF, cfg: conf(), q: C.casInput({ id, d, r: 'border', m }), now, dueAdd: R.dueAdd })); await db.runTransaction(tx => K.casusSeen(tx, db, { uid: d, reg: REG, parts: OFF, id, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })); };
/* a save of one nation, as functions/civic.js settleSave runs it: f changes its record. → what it writes about wars, or null */
const save = (db, uid, f, now, { lv = LV, parts = OFF, reg = REG } = {}) => { caForget(); return db.runTransaction(async tx => {
  const before = rec(db, uid), n = rec(db, uid); f(n);
  const ids = Object.keys(n.wars || {}).filter(d => !d.startsWith('npc-') && JSON.stringify(n.wars[d]) !== JSON.stringify((before.wars || {})[d]));
  const L = await K.casusWars(tx, db, { uid, reg, before, n, ids, now, vals: VALS, parts, lv }), w = await B.warSaves(tx, db, { uid, reg, before, n, cas: L.begun, now, vals: VALS, parts, lv });
  if (L.list.length) K.casusWarNote(tx, db, uid, { reg, parts, ...L, now });
  if (w) B.warSavesNote(tx, db, w);
  tx.set(db.doc('nations/' + uid), { j: JSON.stringify(n) }, { merge: true });
  return w;
}); };
const declare = (db, now, uid = 'nA', d = 'nB') => save(db, uid, n => { n.wars = { ...(n.wars || {}), [d]: { t: now } }; }, now);
const offer = (db, uid, d, now) => save(db, uid, n => { n.peace = { ...(n.peace || {}), [d]: now }; }, now);
/* a war between the two that nA's casus belli led to, begun at once when the time to answer was over */
async function atWar({ m = HEX, by = 'nA', ...o } = {}) { const db = world(o); await send(db, { m }); await declare(db, T.w, by, by === 'nA' ? 'nB' : 'nA'); return db; }
/* a battle between the two, as the referee notes one (functions/index.js battle): u attacks d */
const fought = (db, u, d, t, { win = true, c = LAND[5], took = win, now = t } = {}) => db.runTransaction(async tx => { const x = await D.warRead(tx, db, REG, u, d, OFF); D.warBattle(tx, db, x, { u: win ? u : d, t, c, took }, now, e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now, ...e }), i => R.dueDrop(tx, db, i)); });
const AT = T.w;

/* ── the rules ── */
const C0 = { id: ID, reg: REG, p: 'nA~nB', u: 'nA', un: 'A', d: 'nB', dn: 'B', m: HEX, r: 'border', a: T.a };
test('a war as it begins: its goal is the demanded land, its score nothing, and its end the first of the three rules', () => {
  assert.deepEqual(SP, { h: fr(DAY), i: fr(7 * DAY), m: fr(21 * DAY), r: fr(30 * DAY) }); assert.equal(W.warSpans({ ...VALS, 'war.max': null }, fr), null);
  const w = W.warNew(C0, C.casHexes(HEX), AT, SP);
  assert.deepEqual([w.a, w.d, w.c, w.at, w.st, w.sc, w.hn, w.hs, w.x, w.xw, w.live, w.open], ['nA', 'nB', ID, AT, 'war', 0, 0, 0, AT + SP.i, 'idle', true, true]);
});
test('the score: demanded land counts for sixty, a battle for ten and forty at the most; without land the battles alone', () => {
  let w = W.warNew(C0, C.casHexes(HEX), AT, SP), t = AT; const f = (u, c, took = true) => { w = W.warFought(w, { u, t: (t += 10), c, took }); return w.sc; };
  assert.equal(f('nA', LAND[9]), 10); assert.equal(f('nB', LAND[9]), 0); assert.equal(f('nA', LAND[1]), 40, 'one of two hexes, and one battle up'); assert.equal(f('nA', LAND[2]), 80); assert.equal(f('nB', LAND[2]), 40, 'lost again');
  for (let i = 0; i < 9; i++) f('nA', LAND[9]); assert.equal(w.sc, 70, 'forty for battles at the most'); f('nA', LAND[2]); assert.equal(w.sc, 100); for (let i = 0; i < 30; i++) f('nB', LAND[9]); assert.equal(w.sc, 20); f('nB', LAND[1]); f('nB', LAND[2]); assert.equal(w.sc, -40);
  w = W.warNew({ ...C0, m: SORRY }, [], AT, SP); for (let i = 0; i < 12; i++) f('nA', LAND[9]); assert.equal(w.sc, 100); for (let i = 0; i < 30; i++) f('nB', LAND[9]); assert.equal(w.sc, -100);
});
test('when it ends: the land held for a day, without a break; a week after the attacker’s last victory; three weeks in all', () => {
  const w0 = W.warNew(C0, C.casHexes(HEX), AT, SP), f = (w, u, t, c, took = true) => W.warFought(w, { u, t, c, took });
  let w = f(w0, 'nA', AT + 10, LAND[1]); assert.deepEqual([w.x, w.xw, w.hs], [AT + 10 + SP.i, 'idle', 0], 'half of it is not enough');
  w = f(w, 'nA', AT + 20, LAND[2]); assert.deepEqual([w.x, w.xw, w.hs, w.hn], [AT + 20 + SP.h, 'held', AT + 20, 2]);
  w = f(w, 'nB', AT + 30, LAND[1]); assert.deepEqual([w.x, w.xw, w.hs, w.hn], [AT + 20 + SP.i, 'idle', 0, 1], 'one hex back: the day is broken');
  w = f(w, 'nA', AT + 40, LAND[1]); assert.deepEqual([w.x, w.xw], [AT + 40 + SP.h, 'held'], 'and starts again');
  assert.equal(f(w, 'nA', w.x + 1, LAND[9]), w, 'a battle after its end changes nothing'); assert.equal(f(w, 'nA', AT - 1, LAND[9]), w); assert.equal(f(w, 'nC', AT + 50, LAND[1]), w); assert.notEqual(f(w, 'nA', w.x, LAND[9]), w);
  assert.equal(W.warLost(w, LAND[2], 'nC', AT + 60).xw, 'idle', 'another nation took one'); assert.equal(W.warLost(w, LAND[2], 'nA', AT + 60), w); assert.equal(W.warLost(w, LAND[2], 'nC', AT + 5), w, 'before the attacker had it');
  w = w0; for (let t = AT; t < AT + 20 * DAY; t += SP.i / 2) w = f(w, 'nA', t, LAND[9]); assert.deepEqual([w.x, w.xw], [AT + SP.m, 'max'], 'winning, but no further');
  assert.deepEqual(Object.values(W.WAR_ENDS).map(e => e.v), [1, 2, 3, 4, 5, 6]); assert.ok(Object.values(W.WAR_ENDS).every(e => e.n));
});
test('the server’s peace laid over two records: the war is over in both, and one declared since is not', () => {
  const pc = { st: 'peace', pc: { t: 100, w: 'idle' } }, mine = { wars: { nB: { t: 50 } } }, L = W.peaceLay(pc, 'nA', mine, 'nB', {});
  assert.deepEqual([L.mine.peace, L.them.peace, mine.peace], [{ nB: 100 }, { nA: 100 }, undefined], 'the records themselves are left alone');
  assert.deepEqual(W.peaceLay(pc, 'nA', { peace: { nB: 200, nC: 1 } }, 'nB', null), { mine: { peace: { nB: 200, nC: 1 } }, them: null });
  assert.equal(W.peaceLay({ st: 'war' }, 'nA', mine, 'nB', {}).mine, mine); assert.equal(W.peaceLay(null, 'nA', mine, 'nB', {}).mine, mine);
});

/* ── how it begins ── */
test('a war is kept from the save that starts it, whichever side begins it: the attacker is who demands', async () => {
  for (const by of ['nA', 'nB']) {
    const db = await atWar({ m: ALL, by }), w = war(db);
    assert.deepEqual([w.reg, w.p, w.a, w.an, w.d, w.dn, w.c, w.at, w.st, w.hex, w.live, w.open, w.v], [REG, 'nA~nB', 'nA', 'Ardent', 'nB', 'Brask', ID, AT, 'war', HEX[0].c, true, true, 1], by); assert.deepEqual(w.m, ALL); assert.deepEqual(w.T, SP);
    const e = get(db, 'caDue/' + w.due); assert.deepEqual([e.k, e.at, e.at === w.dt, e.u, e.d], ['war', AT + SP.i, true, 'nA', { p: 'nA~nB' }]); assert.equal(get(db, 'caCasus/' + ID).st, 'war');
  }
});
test('a save that touches no war reads and writes nothing about one', async () => {
  const none = { get: () => { throw new Error('read'); }, getAll: () => { throw new Error('read'); } }, n = { wars: { nB: { t: 5 } }, peace: { nB: 3 }, surr: {} };
  assert.equal(await B.warSaves(none, null, { uid: 'nA', reg: REG, before: n, n: { ...n, pop: 9 }, parts: OFF, lv: LV }), null);
  assert.equal(await B.warSaves(none, null, { uid: 'nA', reg: REAL, before: {}, n: { wars: { 'npc-x': { t: 5 } } }, parts: OFF, lv: LV }), null, 'a computer nation in a real region');
  assert.equal(await B.warSaves(none, null, { uid: 'nA', reg: REAL, before: {}, n, parts: OFF, lv: LV }), null, 'a peace in a real region while the part is off');
});

/* ── each way it ends ── */
const over = (db, w, t) => { const x = war(db); assert.deepEqual([x.st, x.pc, x.tu, x.live, x.open], ['peace', { t, w }, t + SP.r, true, true]); assert.deepEqual(seals(db, 'nA'), [['nB', W.WAR_ENDS[w].v, ID]]); assert.deepEqual(seals(db, 'nB'), [['nA', W.WAR_ENDS[w].v, ID]]); return x; };
test('the demanded land held for 24 hours: the demands are met, by a sealed peace', async () => {
  const db = await atWar({ m: ALL }), first = war(db).due; await fought(db, 'nA', 'nB', AT + MIN, { c: LAND[1] }); assert.equal(war(db).due, first, 'its look stands'); await fought(db, 'nA', 'nB', AT + 2 * MIN, { c: LAND[2] });
  const w = war(db); assert.deepEqual([w.st, w.wa, w.hn, w.x, w.xw, w.sc, w.dt], ['war', 2, 2, AT + 2 * MIN + SP.h, 'held', 80, w.x]); assert.deepEqual([get(db, 'caDue/' + first), get(db, 'caDue/' + w.due).at], [undefined, w.x], 'looked at when the day is over');
  /* from its last moment it is over, sealed or not yet: no battle, no demands met by an answer, and the truce holds */
  await fought(db, 'nB', 'nA', w.x + 1, { c: LAND[1] }); assert.equal(war(db).wd, 0); assert.equal(D.warDone(war(db), rec(db, 'nA'), 'nA', rec(db, 'nB'), 'nB', w.x), true); assert.equal(D.warDone(war(db), rec(db, 'nA'), 'nA', rec(db, 'nB'), 'nB', w.x - 1), false); await refused(send(db, { id: ID2, now: w.x }), 'ca_cas_truce', e => e.details.until === w.x + SP.r);
  const r = await run(db, w.dt); assert.deepEqual(r.ev.map(e => [e.k, e.ok, e.r]), [['war', true, { st: 'peace', w: 'held' }]]); over(db, 'held', w.x);
  assert.equal(r.tell.length, 1); assert.deepEqual([D.peaceWords(r.tell[0].W, true).title, D.peaceWords(r.tell[0].W, false).title], ['Your demands on Brask are met', 'The war with Ardent is over']);
});
test('7 days without a battle won by the attacker: peace with no gains; the defender’s victories do not keep it going', async () => {
  const db = await atWar(); await fought(db, 'nA', 'nB', AT + DAY / 2, { win: false }); await fought(db, 'nB', 'nA', AT + 3 * DAY / 4);
  await run(db, AT + SP.i - 1); assert.equal(war(db).st, 'war', 'not before'); await run(db, war(db).dt); const w = over(db, 'idle', AT + SP.i); assert.deepEqual([w.wa, w.wd], [0, 2]);
  /* one battle won: seven days more */
  const d2 = await atWar(); await fought(d2, 'nA', 'nB', AT + 6 * DAY / 4); await run(d2, war(d2).dt); assert.deepEqual([war(d2).st, war(d2).x], ['war', AT + 6 * DAY / 4 + SP.i]); await run(d2, war(d2).dt); over(d2, 'idle', AT + 6 * DAY / 4 + SP.i);
});
test('21 days in all: over, however well the attacker does', async () => {
  const db = await atWar(); for (let t = AT + HOUR; t < AT + SP.m; t += SP.i / 2) await fought(db, 'nA', 'nB', t);
  await until(db, AT + SP.m); over(db, 'max', AT + SP.m);
});
test('the defender accepts the demands during the war: it ends at once, land its enemy holds already is not handed over again', async () => {
  const db = await atWar({ m: ALL }); await fought(db, 'nA', 'nB', AT + MIN, { c: LAND[1] }); assert.equal(war(db).hn, 1);
  const ans = (uid, a, now) => db.runTransaction(tx => S.casusAnswer(tx, db, { uid, reg: REG, parts: OFF, q: C.casAnswerInput({ id: ID, a, m: SORRY }), cv: 7, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), due = war(db).due, at = AT + HOUR;
  await refused(ans('nA', 'give', at), 'ca_cas_bad'); await refused(ans('nB', 'offer', at), 'ca_cas_stale'); await ans('nB', 'give', at);
  over(db, 'give', at); const c = get(db, 'caCasus/' + ID); assert.deepEqual([c.st, c.g.war, c.g.hd, c.g.h, c.g.te], ['gave', true, [LAND[1]], undefined, at + fr(14 * DAY)]); assert.deepEqual([get(db, 'land/' + GIVE).st, get(db, 'land/' + GIVE).ga], ['agreed', [LAND[2]]]);
  assert.equal(get(db, 'caDue/' + due), undefined, 'its old look is gone'); await ans('nB', 'give', at); assert.equal(seals(db, 'nB').length, 1, 'once');
  await db.runTransaction(async tx => (await S.dealKept(tx, db, GIVE, get(db, 'land/' + GIVE), at + MIN, VALS))()); assert.deepEqual([get(db, 'caCasus/' + ID).hon, get(db, 'caPublic/nA').wn, war(db).tu], [undefined, undefined, at + SP.r], 'no honour for a war');
});
test('accepted, but the land is not handed over: the peace and its truce fall, and the war may begin again', async () => {
  for (const how of ['its giver’s game says so', 'nobody does']) {
    const db = await atWar(), at = AT + HOUR; await db.runTransaction(tx => S.casusAnswer(tx, db, { uid: 'nB', reg: REG, parts: OFF, q: C.casAnswerInput({ id: ID, a: 'give' }), cv: 7, now: at, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
    await refused(send(db, { id: ID2, now: at + 1 }), 'ca_cas_truce');
    const t = how === 'nobody does' ? at + C.CAS_SETTLE + MIN : at + MIN; if (how === 'nobody does') await run(db, t); else await db.runTransaction(async tx => (await S.dealBroken(tx, db, GIVE, get(db, 'land/' + GIVE), t, VALS))());
    assert.deepEqual([war(db).tu, war(db).brk, get(db, 'caCasus/' + ID).st], [t, t, 'on'], how); await declare(db, t + MIN); assert.deepEqual([war(db).st, war(db).at, war(db).brk, war(db).wa], ['war', t + MIN, undefined, 0]);
    /* the war that broke off is not the one it stands for now: it ends by its own clock again */
    await until(db, war(db).dt); assert.equal(war(db).pc.w, 'idle');
  }
});
test('peace as nations always could make it: offered by both, left unanswered for a day, or by a surrender; the same truce', async () => {
  let db = await atWar(); await offer(db, 'nA', 'nB', AT + HOUR); await run(db, AT + HOUR); assert.deepEqual([war(db).st, war(db).dt], ['war', AT + HOUR + DAY], 'looked at when the offer would count'); await offer(db, 'nB', 'nA', AT + 2 * HOUR); assert.equal(war(db).dt, AT + 2 * HOUR); await run(db, AT + 2 * HOUR); over(db, 'terms', AT + 2 * HOUR);
  db = await atWar(); await offer(db, 'nB', 'nA', AT + HOUR); await until(db, AT + HOUR + DAY); over(db, 'terms', AT + HOUR + DAY);
  /* the wait follows how far the side that owes the answer has faded: 16 hours for one nobody has played for 14 days */
  db = await atWar(); put(db, 'nations/nB', { ts: { toMillis: () => AT - 14 * DAY } }); await offer(db, 'nA', 'nB', AT + HOUR); await run(db, AT + HOUR); assert.deepEqual([war(db).st, war(db).dt], ['war', AT + 17 * HOUR]); await run(db, war(db).dt); over(db, 'terms', AT + 17 * HOUR);
  db = await atWar(); await save(db, 'nB', n => { n.surr = { nA: AT + HOUR }; }, AT + HOUR); await run(db, AT + HOUR); over(db, 'surr', AT + HOUR); assert.equal((await run(db, AT + HOUR + 1)).tell, undefined, 'their own word: nobody is told by the server');
});
test('a nation of the two falls: the war is over with no peace', async () => {
  const db = await atWar(), due = war(db).due; await db.runTransaction(async tx => { const x = await D.warRead(tx, db, REG, 'nA', 'nB', OFF); D.warGone(tx, db, x, AT + 5, e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: AT + 5, ...e }), i => R.dueDrop(tx, db, i)); });
  assert.deepEqual([war(db).st, war(db).open, war(db).tu, get(db, 'caDue/' + due)], ['void', false, undefined, undefined]); assert.match(read('functions/index.js'), /if \(out\.fell && !out\.doc\.ni\) warGone\(/);
});
test('a third nation takes a demanded hex: the attacker no longer holds all of it', async () => {
  const db = await atWar(); await fought(db, 'nA', 'nB', AT + MIN, { c: LAND[1] }); await fought(db, 'nA', 'nB', AT + 2 * MIN, { c: LAND[2] }); assert.equal(war(db).xw, 'held');
  db.store.set(holdRef(db, REG, LAND[2]).path, { reg: REG, c: LAND[2], ps: true, u: 'nC', d: 'nA', t: AT + HOUR }); await run(db, war(db).dt); assert.deepEqual([war(db).st, war(db).hn, war(db).xw], ['war', 1, 'idle']);
});
test('void: a nation of the two is gone or founded again, or the lever is shut; nothing is sealed, and no truce holds', async () => {
  for (const [f, o] of [[db => db.store.delete('nations/nB')], [db => put(db, 'nations/nB', { j: JSON.stringify({ founded: AT + HOUR }) })], [db => put(db, 'nations/nA', { reg: REAL })], [() => {}, { lv: SHUT }], [db => { for (const u of ['nA', 'nB']) put(db, 'nations/' + u, { j: JSON.stringify({ founded: 1 }) }); }]]) {
    const db = await atWar(); f(db); const r = await run(db, war(db).dt, o); assert.deepEqual(r.ev.filter(e => e.k === 'war').map(e => e.r), [{ st: 'void' }]); assert.deepEqual([war(db).st, war(db).live, war(db).open, war(db).due, war(db).tu, seals(db, 'nA').length], ['void', false, false, '', undefined, 0]);
  }
});

/* ── the truce ── */
test('the truce: 30 days after any peace, no casus belli either way and no war; then both may again', async () => {
  const db = await atWar(); await until(db, AT + SP.i); const { tu, pc } = war(db); assert.equal(tu, AT + SP.i + fr(30 * DAY));
  for (const [uid, d] of [['nA', 'nB'], ['nB', 'nA']]) { await refused(send(db, { uid, d, id: ID2, now: tu - 1 }), 'ca_cas_truce', e => e.details.until === tu); }
  /* a casus belli of before cannot start one either, and the records that still say war do not let one through */
  const T2 = C.casTimes(VALS, NOW, fr); db.store.set('caCasus/' + ID2, { ...get(db, 'caCasus/' + ID), ...T2, st: 'on', live: true, u: 'nB', d: 'nA', x: tu + DAY, a: tu + DAY });
  assert.ok(rec(db, 'nA').wars.nB.t < pc.t && !rec(db, 'nA').peace); await refused(declare(db, tu - 1), 'ca_cas_truce', e => e.details.until === tu && e.details.d === 'nB'); db.store.delete('caCasus/' + ID2);
  await send(db, { id: ID2, now: tu }); await run(db, tu + DAY); assert.equal(war(db).open, false, 'closed once the truce is over');
});
test('truces the records tell of, and the server’s own: how long each keeps the two apart', () => {
  const t = (mine, them, WD, now = 1000, d = 'nB') => B.truceUntil({ W: WD, mine, uid: 'nA', them, d, reg: REG, vals: VALS, now }), r = SP.r, warA = { wars: { nB: { t: 100 } } };
  assert.equal(t(warA, {}), 0, 'still at war'); assert.equal(t({}, {}), 0); assert.equal(t({ ...warA, peace: { nB: 200 } }, {}), 0, 'an offer is no peace'); assert.equal(t({ ...warA, peace: { nB: 200 } }, { peace: { nA: 300 } }), 300 + r); assert.equal(t(warA, { surr: { nA: 400 } }), 400 + r);
  assert.equal(t({ ...warA, peace: { nB: 200 } }, { peace: { nA: 300 } }, null, 300 + r), 0, 'over'); assert.equal(t({ wars: { 'npc-x': { t: 1 } }, peace: { 'npc-x': 5 } }, {}, null, 1000, 'npc-x'), 0, 'a computer nation: the game’s own truce');
  const P = (x, tu = x + r) => ({ st: 'peace', pc: { t: x, w: 'idle' }, tu }); assert.equal(t(warA, {}, P(500)), 500 + r); assert.equal(t(warA, {}, P(500, 600)), 0, 'its land not handed over'); assert.equal(t({ ...warA, peace: { nB: 700 } }, { peace: { nA: 700 } }, P(500, 600)), 700 + r, 'a later one stands');
  /* the clock has run out and no run has sealed it: what the two agreed on before that goes first */
  const O = { ...Object.fromEntries(['st', 'x', 'xw', 'T', 'hs'].map(k => [k, undefined])), ...W.warNew({ id: ID, reg: REG, p: 'nA~nB', u: 'nA', un: 'A', d: 'nB', dn: 'B', m: [], r: '', a: 0 }, [], 100, SP) }, late = O.x + 5;
  assert.equal(t(warA, {}, O, late), O.x + r); assert.equal(t({ ...warA, peace: { nB: 700 } }, { peace: { nA: 650 } }, O, late), 700 + r);
});
test('peace the server made is peace for the referee and a march, whatever the two records say', async () => {
  const db = await atWar(), ask = now => db.runTransaction(async tx => D.warDone(await D.warRead(tx, db, REG, 'nA', 'nB'), rec(db, 'nA'), 'nA', rec(db, 'nB'), 'nB', now || Date.now())); assert.equal(await ask(), false); await until(db, AT + SP.i); assert.equal(await ask(), true);
  put(db, 'nations/nB', { j: JSON.stringify({ ...rec(db, 'nB'), wars: { nA: { t: war(db).pc.t + 1 } } }) }); assert.equal(await ask(), false, 'a war declared since'); assert.equal(await D.warRead({ get: () => { throw new Error('read'); } }, db, REAL, 'nA', 'nB'), null, 'nothing is read in a real region while the part is off');
  /* every question the referee asks about a war with a player's nation, and a march's start and arrival */
  const X = read('functions/index.js'); assert.deepEqual([X.split('warRead(').length - 1, X.split('warDone(').length - 1, X.split('warBattle(').length - 1], [5, 4, 1]); for (const f of ['ca-march.js', 'ca-march-due.js', 'ca-casus.js']) assert.match(read('functions/' + f), /peaceLay\(/, f);
});
test('once both games have written the peace down, the region’s pages follow it no longer; the two until the truce is over', async () => {
  const db = await atWar(); await until(db, AT + SP.i); const t = war(db).pc.t; await run(db, war(db).dt); assert.deepEqual([war(db).live, war(db).open], [true, true]);
  for (const [u, d] of [['nA', 'nB'], ['nB', 'nA']]) await offer(db, u, d, t); assert.equal(war(db).st, 'peace'); await run(db, war(db).dt); assert.deepEqual([war(db).live, war(db).open, war(db).dt], [false, true, war(db).tu]);
  await run(db, war(db).tu); assert.deepEqual([war(db).open, war(db).due], [false, '']); assert.equal([...db.store.keys()].filter(p => p.startsWith('caDue/') && get(db, p).k === 'war').length, 0);
});

/* ── computer nations, in the Forbidden Reach alone ── */
test('a war with a computer nation in the Reach: kept as any other, so that it can be tried there', async () => {
  const x = 'npc-x', p = 'caWars/' + C.casPair('nA', x), db = world(); db.store.set('caCasus/' + ID, { v: 1, reg: REG, p: C.casPair('nA', x), u: 'nA', un: 'Ardent', d: x, dn: 'Abacus', r: 'land', m: HEX, at: NOW, ...T, st: 'on', live: true, open: true, npc: true, due: '' });
  await declare(db, AT, 'nA', x); assert.deepEqual([get(db, p).st, get(db, p).a, get(db, p).d, get(db, 'caCasus/' + ID).st, get(db, 'caCasus/' + ID).wb], ['war', 'nA', x, 'war', 'nA']);
  await fought(db, 'nA', x, AT + MIN, { c: LAND[1] }); await fought(db, 'nA', x, AT + 2 * MIN, { c: LAND[2] }); await until(db, AT + DAY + SP.i); assert.deepEqual([get(db, p).pc, seals(db, 'nA')], [{ t: AT + 2 * MIN + SP.h, w: 'held' }, []].map((v, i) => (i ? [[x, 1, ID]] : v)));
  /* it offers peace as the game lets it: its own record is the only one there is */
  const d2 = world(); d2.store.set('caCasus/' + ID, { ...get(db, 'caCasus/' + ID), st: 'on', live: true }); await declare(d2, AT, 'nA', x); await offer(d2, 'nA', x, AT + HOUR); await run(d2, AT + HOUR); assert.equal(get(d2, p).pc.w, 'terms');
  /* the scenario that starts one at once */
  const d3 = world(), r = await d3.runTransaction(tx => K.casusFromNpc(tx, d3, { x: { id: x, name: 'Abacus' }, uid: 'nB', name: 'Brask', reg: REG, parts: OFF, cfg: conf(), war: true, now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop })); assert.deepEqual([d3.store.get('caWars/' + C.casPair(x, 'nB')).a, d3.store.get('caWars/' + C.casPair(x, 'nB')).c], [x, r.id]);
});

/* ── the rest ── */
/* ── one begun without a casus belli (#843) ── */
const ND = C.casNdTimes(VALS, NOW, fr), bareWar = (db, now = NOW, uid = 'nA', d = 'nB') => save(db, uid, n => { n.wars = { ...(n.wars || {}), [d]: { t: now, g: 'c', nd: 1 } }; }, now);
const ndDocs = db => [...db.store].filter(([p, x]) => p.startsWith('caCasus/') && x.nd).map(([p, x]) => ({ id: p.slice(8), ...x }));
test('begun without a casus belli: kept from its own save, with nothing demanded; its battles are its score, and it ends as any war', async () => {
  const db = world(); await bareWar(db); const [c, ...more] = ndDocs(db), w = war(db); assert.equal(more.length, 0);
  assert.deepEqual([w.st, w.a, w.an, w.d, w.dn, w.c, w.r, w.m, w.hex, w.nd, w.at, w.ca, w.x, w.xw, w.sc, w.live, w.open], ['war', 'nA', 'Ardent', 'nB', 'Brask', c.id, '', [], [], true, NOW, ND.a, NOW + SP.i, 'idle', 0, true, true]);
  assert.deepEqual([get(db, 'caDue/' + w.due).k, get(db, 'caDue/' + w.due).at], ['war', NOW + SP.i]); assert.equal(get(db, 'caForces/nA/dec/nB').ho, ND.w, 'its attacker waits');
  await fought(db, 'nB', 'nA', NOW + HOUR); assert.deepEqual([war(db).sc, war(db).wd, war(db).x], [-10, 1, NOW + SP.i], 'the other side may strike at once, and that does not keep the war going');
  await fought(db, 'nA', 'nB', NOW + 4 * HOUR); await fought(db, 'nA', 'nB', NOW + 5 * HOUR); const end = NOW + 5 * HOUR + SP.i; assert.deepEqual([war(db).sc, war(db).x, war(db).xw], [10, end, 'idle']);
  await refused(db.runTransaction(tx => S.casusAnswer(tx, db, { uid: 'nB', reg: REG, parts: OFF, q: C.casAnswerInput({ id: c.id, a: 'give' }), cv: 7, now: NOW + 6 * HOUR, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), 'ca_cas_bad');
  const tell = (await until(db, end)).flatMap(r => r.tell || []); assert.deepEqual([war(db).st, war(db).pc, war(db).tu, seals(db, 'nA'), seals(db, 'nB')], ['peace', { t: end, w: 'idle' }, end + SP.r, [['nB', 3, c.id]], [['nA', 3, c.id]]]);
  assert.match(D.peaceWords(tell.at(-1).W, true).body, /so the war ends with nothing gained\./);
  /* the longest it can be, and by agreement */
  const d2 = world(); await bareWar(d2); for (let t = NOW + 4 * HOUR; t < NOW + SP.m; t += DAY) await fought(d2, 'nA', 'nB', t); await until(d2, NOW + SP.m); assert.deepEqual(war(d2).pc, { t: NOW + SP.m, w: 'max' });
  const d3 = world(); await bareWar(d3); for (const [u, d] of [['nA', 'nB'], ['nB', 'nA']]) await offer(d3, u, d, NOW + HOUR); await run(d3, NOW + HOUR); assert.deepEqual([war(d3).pc, war(d3).tu], [{ t: NOW + HOUR, w: 'terms' }, NOW + HOUR + SP.r]);
});
test('and the truce after a war keeps one out as well, though neither game has written the peace down', async () => {
  const db = await atWar(); await until(db, AT + SP.i); const { tu } = war(db); assert.ok(!rec(db, 'nA').peace && !rec(db, 'nB').peace);
  for (const [uid, d] of [['nA', 'nB'], ['nB', 'nA']]) await refused(bareWar(db, tu - 1, uid, d), 'ca_cas_truce', e => e.details.until === tu && e.details.d === d); assert.equal(ndDocs(db).length, 0); assert.equal(war(db).st, 'peace');
  await bareWar(db, tu, 'nB', 'nA'); assert.deepEqual([war(db).st, war(db).a, war(db).nd, war(db).at, war(db).wa, war(db).pc], ['war', 'nB', true, tu, 0, undefined], 'and then it may');
  /* the same after one that began so itself, by the word of the two records */
  const d2 = world(); await bareWar(d2); for (const [u, d] of [['nA', 'nB'], ['nB', 'nA']]) await offer(d2, u, d, NOW + HOUR); const end = NOW + HOUR + SP.r; assert.ok(ND.a < end); await refused(bareWar(d2, end - 1, 'nB', 'nA'), 'ca_cas_truce', e => e.details.until === end);
  /* what the two agreed on goes before the clock, though no run has looked yet; the run that does says the same */
  assert.ok(end - 1 > war(d2).x && war(d2).st === 'war'); await run(d2, end - 1); assert.deepEqual([war(d2).pc, war(d2).tu], [{ t: NOW + HOUR, w: 'terms' }, end]); await bareWar(d2, end, 'nB', 'nA'); assert.deepEqual([war(d2).st, war(d2).a], ['war', 'nB']);
});
test('its attacker’s wait ends with that war: one the other side begins later holds nothing', async () => {
  const db = world(); await bareWar(db); const at = (now, theirs) => undeclHold(db, db, 'nA', 'nB', now, theirs); assert.deepEqual([await at(NOW + 1), await at(NOW + 1, 0), await at(NOW + 1, NOW - 5), await at(NOW + 1, NOW + 1), await at(ND.w)], [ND.w, ND.w, ND.w, 0, 0]);
  /* and one of its own later is noted anew */
  await run(db, NOW + 1); for (const [u, d] of [['nA', 'nB'], ['nB', 'nA']]) await offer(db, u, d, NOW + HOUR); await run(db, NOW + HOUR); const t = war(db).tu; await send(db, { id: ID2, now: t }); await declare(db, t + T.w - NOW); assert.deepEqual([get(db, 'caForces/nA/dec/nB').ho, war(db).nd, war(db).c], [undefined, undefined, ID2]);
  for (const [f, s] of [['ca-march.js', 'await undeclHold(tx, db, uid, f, now, num(seen[i].them.wars?.[uid]?.t))'], ['ca-march-due.js', 'await undeclHold(tx, ctx.db, ev.u, foe, ctx.now, num(them.wars?.[ev.u]?.t))']]) assert.ok(read('functions/' + f).includes(s), f);
});
test('one a computer nation begins so in the Reach, for its scenario: kept as well', async () => {
  const db = world(), go = () => db.runTransaction(tx => K.casusFromNpc(tx, db, { x: { id: 'npc-x', name: 'Abacus' }, uid: 'nB', name: 'Brask', reg: REG, parts: OFF, cfg: conf(), bare: true, now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), r = await go(), w = get(db, 'caWars/' + C.casPair('npc-x', 'nB'));
  assert.deepEqual([w.a, w.d, w.c, w.nd, w.npc, w.m, w.xw], ['npc-x', 'nB', r.id, true, true, [], 'idle']); assert.equal((await go()).again, true);
  assert.match(read('functions/fr-scenario.js'), /cfg, bare: true, now, dueAdd, dueDrop \}\)/);
});

test('a nation deleted takes its wars with it', async () => {
  const db = await atWar(); assert.match(read('functions/ca-forces.js'), /\[WAR_COL, 'a'\], \[WAR_COL, 'd'\]/); assert.equal(W.WAR_COL, 'caWars'); assert.ok(war(db)); assert.ok(F.forcesForget);
});
test('sealed letters: what each side reads', () => {
  const n = W.warSpans(VALS, ms => ms), w = (k, att, T = n) => D.peaceWords({ an: 'Ardent', dn: 'Brask', w: k, T }, att);
  assert.equal(w('held', true).body, 'You held all the land you demanded for 24 hours, so the war is over and the land is yours. A truce holds for 30 days.'); assert.equal(w('idle', false).title, 'You held out against Ardent'); assert.equal(w('max', true).body, 'It lasted 21 days, the longest a war can. Each side keeps the land it holds. A truce holds for 30 days.');
  assert.equal(D.peaceWords({ dn: '', w: 'idle', T: SP }, true).body, 'Your army won no battle against it for 42 hours, so the war ends with your demands unmet. A truce holds for 7.5 days.', 'the Reach, where time runs four times as fast'); assert.equal(D.spanWord(HOUR), 'an hour');
  /* begun without a casus belli (#843): there were no demands to speak of */
  const nd = att => D.peaceWords({ an: 'Ardent', dn: 'Brask', w: 'idle', T: n, nd: true }, att).body;
  assert.deepEqual([nd(true), nd(false)], ['Your army won no battle against it for 7 days, so the war ends with nothing gained. A truce holds for 30 days.', 'It won no battle against you for 7 days, so the war is over, and each side keeps the land it holds. A truce holds for 30 days.']);
});
test('dark: in a real region no war is kept and nothing is read while the part is off; clients read, never write', async () => {
  const db = world({ reg: REAL }); assert.equal(await D.warRead({ get: () => { throw new Error('read'); } }, db, REAL, 'nA', 'nB', OFF), null);
  assert.equal(await save(db, 'nA', n => { n.peace = { nB: 5 }; }, NOW, { reg: REAL }), null); await assert.rejects(R.resolveRun(db, REAL, { now: NOW, parts: OFF, conf: conf(), lv: LV, by: 'test' }), e => code(e) === 'ca_off'); assert.equal([...db.store.keys()].some(k => k.startsWith('caWars/')), false);
  const rules = read('firestore.rules'); assert.match(rules, /match \/caWars\/\{pair\} \{\s*allow read: if true;\s*allow write: if false;/); assert.match(read('firestore.forbidden.rules'), /match \/caWars\/\{pair\}/);
  assert.deepEqual(Object.values(W.WAR_CFG).map(k => [SCHEMA.entries[k].def, SCHEMA.entries[k].part]), [[24, 'ca1'], [7, 'ca1'], [21, 'ca1'], [30, 'ca1']]);
});
