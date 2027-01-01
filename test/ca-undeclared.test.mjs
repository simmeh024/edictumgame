// A war begun without a casus belli (#843; docs/ca-undeclared.md; ideas 328, 329 and 487 in the private design document).
// These tests check:
//   - its rules: the first attack 12 hours after the war was declared, on the region's clock; the pair's one of 14 days;
//   - the declaration: a save that says so (n.wars[d].nd) starts the war at once, as one public document, sealed in the
//     attacker's ledger, noted for its marches (ho), and against its reputation; a save that does not say so is refused as before;
//   - everything that stops a casus belli stops it too, each refusal naming the nation, so that the game takes the war back;
//   - the mark is the server's word: a page can neither drop it from a war that began so nor put it on one that did not;
//   - the 12 hours: no march onto that nation's land may set out or arrive before then; the nation attacked may strike at once;
//     the referee holds today's attacks too;
//   - weariness: the war climbs 1.5 times as fast for its attacker, with other wars for its share of them, and for nobody else;
//   - the surprise: an attack nobody saw coming, in its division's first battle, has the bonus in the situation bucket;
//   - its reputation: Aggressor, the same on the server and in the game; and what ends it: no battle counts as it does for a
//     casus belli;
//   - the page: the button beside the casus belli, the warning, the mark, the countdowns, the pop-up, notices and headline;
//   - dark: only where Citadel Ares 1 is on and the lever Casus belli is open; a real region as it was.
// On the emulators: test/ca-undeclared-store.test.mjs; in a browser: test/ca-undeclared-e2e.mjs (npm run test:ca-undeclared).
//   node --test test/ca-undeclared.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-casus-core.js';
import * as D from '../functions/ca-casus-due.js';
import * as K from '../functions/ca-casus.js';
import * as U from '../functions/ca-undeclared.js';
import * as FT from '../functions/ca-fight.js';
import * as MS from '../functions/ca-march.js';
import * as MC from '../functions/ca-march-core.js';
import * as R from '../functions/ca-resolver.js';
import * as F from '../functions/ca-forces.js';
import * as P from '../functions/ca-power.js';
import * as Rep from '../functions/reputation-rules.js';
import { ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import { warLetter } from '../functions/mail-core.js';
import { gameSource } from '../game/source.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { page } from './ca-casus-page.mjs';

const J = v => JSON.parse(JSON.stringify(v));
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), LV = caLvOf(null), LV_OFF = caLvOf({ lv: { cb: 'off' } });
const REG = 'forbidden', REAL = 'meridian', MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, NOW = 1_800_000_000_000;
/* the config's own defaults, CI's stand-in battle numbers, and made-up ones for the two the portal fills in */
const BASE = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN };
const VALS = { ...BASE, 'undecl.blame': 20, 'battle.surprise': 0.2 };
const fr = ms => regionMs(REG, ms), same = ms => ms;
const get = (db, p) => db.store.get(p), put = (db, p, more) => db.store.set(p, { ...db.store.get(p), ...more });
const rec = (db, u, f) => { const d = get(db, 'nations/' + u), j = JSON.parse(d.j); f(j); put(db, 'nations/' + u, { j: JSON.stringify(j) }); };
const casus = db => [...db.store.entries()].filter(([p]) => p.startsWith('caCasus/')).map(([p, d]) => ({ id: p.slice(8), ...d }));
const refused = (p, c, m) => assert.rejects(p, e => { assert.equal(code(e), c, String(e && e.message)); assert.equal(e.details.d, 'nB', 'names the nation, so that the game can take the war back'); return !m || m(e); });

const nation = (o, reg) => ({ reg, name: o.nm, pop: o.pop, army: 1, ts: { toMillis: () => NOW - MIN }, j: JSON.stringify({ name: o.nm, pop: o.pop, popAt: NOW, pk: o.pop, founded: NOW - 60 * DAY, ...(o.rec || {}) }) });
function world({ a = {}, b = {}, reg = REG, more = {} } = {}) {
  const side = (u, o) => ({ ['nations/' + u]: nation({ pop: 20, ...o }, reg), ['caLedger/' + u]: ledgerEmpty(), ['caForces/' + u]: { div: {}, rs: {}, rv: 1, reg, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [], ...(o.pub || {}) } });
  return fakeDb({ ...side('nA', { nm: 'Ardent', ...a }), ...side('nB', { nm: 'Brask', ...b }), ...side('nC', { nm: 'Corvin' }), ...more });
}
/* a save, as functions/civic.js settleSave runs it: wars {id: entry} on top of what is stored; ids: those it changes */
const save = (db, wars, { uid = 'nA', now = NOW, reg = REG, parts = OFF, lv = LV, vals = VALS } = {}) => db.runTransaction(async tx => {
  const before = JSON.parse(get(db, 'nations/' + uid).j), n = { ...before, wars: { ...(before.wars || {}), ...structuredClone(wars) } };
  const ids = Object.keys(n.wars).filter(d => JSON.stringify(n.wars[d]) !== JSON.stringify((before.wars || {})[d]));
  const W = await K.casusWars(tx, db, { uid, reg, before, n, ids, now, vals, parts, lv }), told = W.list.length ? K.casusWarNote(tx, db, uid, { reg, parts, ...W, now }) : [];
  tx.update(db.doc('nations/' + uid), { j: JSON.stringify(n) });
  return { W, told, n };
});
const bare = (db, o = {}) => save(db, { [o.d || 'nB']: { t: o.now || NOW, g: 'b', nd: 1 } }, o);

/* ── its rules ── */
test('its times: the first attack 12 hours later, the pair’s one of 14 days, on the region’s clock', () => {
  const t = C.casNdTimes(VALS, NOW, same); assert.deepEqual([t.w - NOW, t.x - NOW, t.a - NOW], [12 * HOUR, 12 * HOUR, 14 * DAY]);
  const f = C.casNdTimes(VALS, NOW, fr); assert.deepEqual([f.w - NOW, f.a - NOW], [3 * HOUR, 3.5 * DAY], 'four times as fast in the Reach');
  assert.ok(C.casNdTimes({ ...VALS, 'casus.again': 0 }, NOW, same).a >= t.w, 'the pair is never free before the first attack may set out');
  assert.equal(C.casNdTimes({ ...VALS, 'undecl.wait': null }, NOW, same), null); assert.equal(C.casNdTimes(null, NOW, same), null);
  assert.deepEqual([C.casNdBlame(VALS, NOW, same), C.casNdBlame(BASE, NOW, same)], [NOW + 20 * DAY, NOW], 'nothing while its number is unset');
  const c = { nd: true, u: 'nA', d: 'nB', w: t.w }; assert.deepEqual([C.casNdHold(c, 'nA', t.w - 1), C.casNdHold(c, 'nA', t.w), C.casNdHold(c, 'nB', NOW), C.casNdHold({ ...c, nd: undefined }, 'nA', NOW)], [t.w, 0, 0, 0], 'its attacker alone');
});

test('its numbers: 12 hours and 1.5 times from the issue; the surprise and the reputation have no value in this repository', () => {
  const e = SCHEMA.entries; assert.deepEqual([e['undecl.wait'].def, e['undecl.weary'].def], [12, 1.5]);
  for (const k of ['undecl.blame', 'battle.surprise']) assert.equal(e[k].def, undefined, k);
  for (const k of [...Object.values(C.CAS_ND_CFG), FT.SURPRISE_KEY]) assert.deepEqual([e[k].part, e[k].issue], ['ca1', 843], k);
});

/* ── the declaration ── */
test('declared: the war is on at once, one public document, sealed, noted for its marches, and against its reputation', async () => {
  const db = world(), { told, W } = await bare(db), T = C.casNdTimes(VALS, NOW, fr), [c] = casus(db);
  assert.match(c.id, C.CAS_ID); const { id, ...doc } = c;
  assert.deepEqual(doc, { v: 1, t: NOW, reg: REG, p: 'nA~nB', u: 'nA', un: 'Ardent', d: 'nB', dn: 'Brask', nd: true, r: '', m: [], at: NOW, w: T.w, x: T.w, a: T.a, st: 'war', wt: NOW, wb: 'nA', live: true, open: true, cv: null, due: doc.due });
  assert.deepEqual([W.cas, told.map(x => [x.id, x.d, x.w])], [[], [[id, 'nB', T.w]]], 'handed back, to be told once the save has landed');
  const due = get(db, 'caDue/' + doc.due); assert.deepEqual([due.k, due.u, due.x, due.at, due.reg], ['casus', 'nA', id, T.w, REG]);
  const e = get(db, 'caLedger/nA/p/0').e; assert.deepEqual(e.map(x => [x.k, x.x, x.v, x.r, x.o]), [['casus', 'nB', 4, id, 'save']]); assert.ok(e[0].h);
  const note = get(db, 'caForces/nA/dec/nB'); assert.deepEqual([note.w, note.ho], [NOW, T.w]); assert.equal(get(db, 'caForces/nB/dec/nA'), undefined, 'nothing holds the other side');
  assert.equal(get(db, 'caPublic/nA').ag, NOW + fr(20 * DAY)); assert.equal(get(db, 'caPublic/nB').ag, undefined);
  assert.equal(JSON.parse(get(db, 'nations/nA').j).wars.nB.nd, 1);
  /* the same save again, a retry: the war is on, nothing starts twice */
  assert.deepEqual((await save(db, { nB: { t: NOW, g: 'c', nd: 1 } }, { now: NOW + 5 })).W, { list: [], cas: [], begun: [] }); assert.equal(casus(db).length, 1);
});

test('no number for the reputation: no cost; its other summary fields kept; a nation without a summary gets one', async () => {
  const db = world({ a: { pub: { title: 'great', bl: NOW + 5, wn: 2, bases: [{ id: 'b1', hex: 5, lv: 2 }] } } }); await bare(db);
  const p = get(db, 'caPublic/nA'); assert.deepEqual([p.title, p.bl, p.wn, p.bases.length, p.ag], ['great', NOW + 5, 2, 1, NOW + fr(20 * DAY)]);
  const none = world(); await bare(none, { vals: BASE }); assert.equal(get(none, 'caPublic/nA').ag, undefined); assert.equal(casus(none).length, 1);
  const fresh = world(); fresh.store.delete('caPublic/nA'); await bare(fresh); assert.deepEqual([get(fresh, 'caPublic/nA').ag > NOW, get(fresh, 'caPublic/nA').reg, get(fresh, 'caPublic/nA').bases], [true, REG, []]);
  /* never earlier than it was */
  const late = world({ a: { pub: { ag: NOW + 99 * DAY } } }); await bare(late); assert.equal(get(late, 'caPublic/nA').ag, NOW + 99 * DAY);
});

test('a save that does not say so is refused as before, and starts nothing', async () => {
  const db = world(); await refused(save(db, { nB: { t: NOW, g: 'b' } }), 'ca_war_casus'); await refused(save(db, { nB: { t: NOW, g: 'b', nd: true } }), 'ca_war_casus', () => true);
  assert.equal(casus(db).length, 0); await refused(bare(world(), { vals: { ...VALS, 'undecl.wait': null } }), 'ca_und_unset');
});

test('what stops a casus belli stops it: protection, truce, treaty, ally, pacifists, days of grace, a nation nobody plays', async () => {
  await refused(bare(world({ b: { pop: 5 } })), 'ca_war_new'); await refused(bare(world({ a: { pop: 61 } })), 'ca_war_small', e => /Brask is too small to attack/.test(e.message));
  await refused(bare(world({ b: { pub: { sf: NOW + DAY } } })), 'ca_war_new', e => e.details.until === NOW + DAY);
  const peace = t => world({ a: { rec: { wars: { nB: { t: NOW - 19 * DAY } }, peace: { nB: t } } }, b: { rec: { peace: { nA: t - 5 } } } });
  await refused(bare(peace(NOW - DAY)), 'ca_cas_truce', e => e.details.until === NOW - DAY + fr(30 * DAY)); await bare(peace(NOW - fr(30 * DAY)));
  await refused(bare(world({ more: { 'treaties/nap_nA_nB': { k: 'nap', p: ['nA', 'nB'], st: 'active', at: 1 } } })), 'ca_cas_pact');
  await bare(world({ more: { 'treaties/trade_nA_nB': { k: 'trade', p: ['nA', 'nB'], st: 'active', at: 1 } } }));
  await refused(bare(world({ more: { 'allyOf/nA': { s: { def: 'al1' } }, 'allyOf/nB': { s: { def: 'al1' } } } })), 'ca_cas_ally');
  await refused(bare(world({ a: { rec: { policies: { pacifistConstitution: true } } } })), 'ca_cas_peaceful');
  await refused(bare(world({ b: { rec: { grc: { t: NOW - 5, u: NOW + DAY } } } })), 'ca_cas_shield');
  const gone = world({ reg: REAL, b: { rec: { founded: NOW - 200 * DAY } } }); put(gone, 'nations/nB', { ts: { toMillis: () => NOW - 36 * DAY } }); await refused(bare(gone, { reg: REAL, parts: ON }), 'ca_cas_fade');
});

test('a pair’s one declaration of 14 days: none while a casus belli stands or was sent lately, and none again after one', async () => {
  const send = (db, u, d, now = NOW, vals = VALS) => db.runTransaction(tx => K.casusSend(tx, db, { uid: u, reg: REG, parts: OFF, cfg: { v: 1, vals }, q: C.casInput({ id: 'cbAAAAAAAAAA', d, r: 'border', m: [{ k: 'sorry' }] }), now, dueAdd: R.dueAdd }));
  for (const [u, d] of [['nA', 'nB'], ['nB', 'nA']]) { const db = world(); await send(db, u, d); await refused(bare(db, { now: NOW + MIN }), 'ca_cas_again', e => e.details.until > NOW); assert.equal(casus(db).length, 1); }
  /* after one: its attacker has to wait the 14 days, for a casus belli too; the other side does not. The truce after a peace is
     30 days (#844) and says so first: here it is the portal's 3 */
  const vals = { ...VALS, 'war.truce': 3 }, db = world(); await bare(db); const T = C.casNdTimes(VALS, NOW, fr), later = T.w + 73 * HOUR; assert.ok(later < T.a);
  for (const [a, b] of [['nA', 'nB'], ['nB', 'nA']]) rec(db, a, n => { n.peace = { [b]: NOW + HOUR }; });
  await refused(bare(db, { now: later }), 'ca_cas_truce', e => e.details.until === NOW + HOUR + fr(30 * DAY));
  await refused(bare(db, { now: later, vals }), 'ca_cas_again', e => e.details.until === T.a); await assert.rejects(send(db, 'nA', 'nB', later, vals), e => code(e) === 'ca_cas_again' && e.details.until === T.a);
  await save(db, { nA: { t: later, g: 'c', nd: 1 } }, { uid: 'nB', now: later, vals }); assert.deepEqual(casus(db).map(c => c.u).sort(), ['nA', 'nB']);
  /* one that was settled holds both */
  const gave = world(); await send(gave, 'nB', 'nA'); put(gave, 'caCasus/cbAAAAAAAAAA', { st: 'gave', a: NOW + DAY }); await refused(bare(gave), 'ca_cas_settled');
});

test('the mark is the server’s word: kept on a war that began so, taken off any other', async () => {
  const db = world(); await bare(db);
  for (const w of [{ t: NOW, g: 'b' }, { t: NOW, g: 'c', nd: 0 }]) { const { n } = await save(db, { nB: w }, { now: NOW + HOUR }); assert.equal(n.wars.nB.nd, 1, 'a page of before the update sends it back without it'); }
  const T = C.casTimes(VALS, NOW, fr), cb = world(); await cb.runTransaction(tx => K.casusSend(tx, cb, { uid: 'nA', reg: REG, parts: OFF, cfg: { v: 1, vals: VALS }, q: C.casInput({ id: 'cbAAAAAAAAAA', d: 'nB', r: 'border', m: [{ k: 'sorry' }] }), now: NOW, dueAdd: R.dueAdd }));
  put(cb, 'caCasus/cbAAAAAAAAAA', { ...T, aw: undefined }); const { n, W } = await save(cb, { nB: { t: T.w, g: 'b', nd: 1 } }, { now: T.w }); assert.deepEqual([n.wars.nB.nd, W.nd, W.cas.length], [undefined, undefined, 1], 'its casus belli was ready: a war like any other'); assert.equal(get(cb, 'caForces/nA/dec/nB').ho, undefined);
  /* a war the other side declared */
  const back = world({ b: { rec: { wars: { nA: { t: NOW - DAY, g: 'c' } } } } }); assert.equal((await bare(back)).n.wars.nB.nd, undefined); assert.equal(casus(back).length, 0);
  assert.deepEqual([U.undeclMark({ wars: { nB: { nd: 1 } } }, 'nB'), U.undeclMark({ wars: { nB: { nd: true } } }, 'nB'), U.undeclMark({ wars: {} }, '__proto__'), U.undeclMark(null, 'nB')], [true, false, false, false]);
});

test('two in one save: each its own document, one chain of seals', async () => {
  const db = world(), w = { t: NOW, g: 'b', nd: 1 }; const { told } = await save(db, { nB: w, nC: w });
  assert.deepEqual(told.map(c => c.d), ['nB', 'nC']); assert.equal(casus(db).length, 2); assert.deepEqual(get(db, 'caLedger/nA/p/0').e.map(e => [e.n, e.x, e.v]), [[1, 'nB', 4], [2, 'nC', 4]]); assert.ok(get(db, 'caForces/nA/dec/nC').ho);
  /* one of the two refused: neither */
  const no = world({ b: { pop: 5 } }); await refused(save(no, { nC: w, nB: w }), 'ca_war_new'); assert.equal(casus(no).length, 0);
});

/* ── dark ── */
test('the gate: only where the part is on and the lever open; a real region is as it was, whatever a page sends', async () => {
  const real = world({ reg: REAL }), r = await bare(real, { reg: REAL }); assert.deepEqual(r.W, { list: [], cas: [] }); assert.deepEqual([...real.store.keys()].filter(k => /^(caCasus|caDue)\/|\/dec\/|\/p\/0$/.test(k)), [], 'nothing of it is written'); assert.equal(get(real, 'caPublic/nA').ag, undefined);
  assert.equal(Rep.repOf({ founded: NOW - 60 * DAY }, [], 'nA', NOW, 0, 0), 'iso');
  const lever = world(), l = await bare(lever, { lv: LV_OFF }); assert.deepEqual(l.W, { list: [{ d: 'nB', t: NOW }], cas: [] }, 'a war as before casus belli'); assert.equal(casus(lever).length, 0); assert.equal(get(lever, 'caForces/nA/dec/nB').ho, undefined);
  const on = world({ reg: REAL }); await bare(on, { reg: REAL, parts: ON }); assert.deepEqual(casus(on).map(c => [c.nd, c.w - NOW]), [[true, 12 * HOUR]], 'a real region once the part is on: 12 real hours');
  assert.throws(() => F.publicAggress({ set() { throw new Error('written'); } }, real, 'nA', { reg: REAL, parts: OFF, snap: null, ag: NOW + 5, now: NOW }), e => code(e) === 'ca_off');
  /* the page draws and sends nothing there (casHere), and its server ops are none of its own: a war is declared by a save */
  const part = read('game/parts/js/2026-12-24-ca-undeclared.js'); for (const f of ['cundMine', 'cundHold', 'cundMap', 'cundBtn', 'cundAsk']) assert.match(part, new RegExp(`(function ${f}\\(|const ${f}=)[^\\n]*(\\n[^\\n]*)?casHere\\(\\)`), f);
  assert.match(read('game/parts/js/2026-12-23-ca-casus.js'), /const casHere=\(\)=>caHere\('ca1'\)&&caLvHere\('cb'\);/);
});

/* ── the 12 hours ── */
/* a line of eight land hexes in the Reach, and a division of nA's (or nB's) that marches down it onto the other's land */
const MAP = MS.regionMap(REG);
const LINE = (() => {
  for (let from = 0; from < MAP.cols * MAP.rows; from += 7) { if (!MAP.land[from]) continue; const prev = new Map([[from, -1]]), q = [[from, 0]];
    while (q.length) { const [c, n] = q.shift(); if (n === 6) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); } for (const b of MC.marchNbrs(c, MAP.cols, MAP.rows)) if (MAP.land[b] && !prev.has(b)) { prev.set(b, c); q.push([b, n + 1]); } } }
  throw new Error('no line of land');
})();
const TANK = 'landship', RIFLE = 'boltRifle', built = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: 1, o: 'test' }).head;
const div = (c, m = TANK) => ({ b: 'b1', n: 1, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: [{ m, x: 0, pk: c, u: { 1: c }, wc: 0 }] });
const field = (db, u, hex, d) => { put(db, 'caForces/' + u, { div: { d1: d }, rv: 4 }); put(db, `caForces/${u}/bas/b1`, { reg: REG, c: hex, lv: 1, at: 1, nm: 'Fort' }); };
const depart = (db, now, { uid = 'nA', foe = 'nB', h = LINE, g, e } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid, reg: REG, parts: OFF, cfg: { v: 7, vals: VALS }, now,
  q: MS.marchInput({ rv: get(db, 'caForces/' + uid).rv, d: 'd1', h, g: g || 'o'.repeat(h.length - 1) + 'e', e: e || { [h[h.length - 1]]: foe } }) }));

test('no attack of its attacker’s may set out for 12 hours; the nation attacked may strike at once', async () => {
  const db = world(), T = C.casNdTimes(VALS, NOW, fr); field(db, 'nA', LINE[0], div(3)); field(db, 'nB', LINE[6], div(3)); await bare(db);
  for (const now of [NOW + 1, NOW + HOUR, T.w - 1]) await refused(depart(db, now), 'ca_mar_bare', e => e.details.until === T.w && /without a casus belli/.test(e.message));
  /* nor through its land, on the way to a hex of its own */
  await refused(depart(db, NOW + 1, { g: 'oooeooo', e: { [LINE[3]]: 'nB' } }), 'ca_mar_bare');
  assert.deepEqual([get(db, 'caForces/nA').div.d1.rd.p, get(db, 'caForces/nA').rv], [3, 4], 'no readiness spent');
  const back = await depart(db, NOW + 1, { uid: 'nB', foe: 'nA', h: [...LINE].reverse() }); assert.equal(back.k, 'at', 'the other side attacks at once');
  const r = await depart(db, T.w); assert.equal(r.k, 'at', 'and from then on it may');
});

test('one that began with a casus belli sets out at once; so does an attack on an enemy that stands on your own land', async () => {
  const db = world(); field(db, 'nA', LINE[0], div(3)); rec(db, 'nA', n => { n.wars = { nB: { t: NOW, g: 'b' } }; }); put(db, 'caForces/nA/dec/nB', { w: NOW }); assert.equal((await depart(db, NOW + 1)).k, 'at');
  assert.deepEqual(await Promise.all([[NOW, 5], [NOW + 5, 0], [NOW + 6, 0]].map(async ([now, left]) => { const x = world({ more: { 'caForces/nA/dec/nB': { w: NOW, ho: NOW + 5 } } }); return (await U.undeclHold(x, x, 'nA', 'nB', now)) - (left ? now : 0) === left; })), [true, true, true]);
  const x = world(); assert.deepEqual([await U.undeclHold(x, x, 'nA', 'nB', NOW), await U.undeclHold(x, x, 'nA', 'a/b', NOW), await U.undeclHold(x, x, 'nA', null, NOW)], [0, 0, 0]);
  assert.match(read('functions/ca-march.js'), /const ho = ow && f === R\.fo \? 0 : await undeclHold\(tx, db, uid, f, now, num\(seen\[i\]\.them\.wars\?\.\[uid\]\?\.t\)\);/);
  assert.equal(P.DEC_COL, 'dec', 'where functions/ca-undeclared-hold.js reads it');
});

const KEY = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey;
const run = (db, now, { roll = 0, vals = VALS } = {}) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: { v: 9, vals }, dice: () => roll, key: KEY });
/* an attack of nA's on its way to `to`, and its arrival */
const inbound = (db, { to = LINE[6], at = NOW + 10 * HOUR, more = {} } = {}) => { const h = [LINE[4], LINE[5], to];
  put(db, 'caForces/nA/mar/m1', { reg: REG, div: 'd1', b: 'b1', h, g: 'ooe', at: [at - 20 * MIN, at - 10 * MIN, at], end: at, st: 'go', k: 'at', to, fo: 'nB', pt: 1, cs: true, due: 'em1', sea: false, cv: 9, v: 1, t: at - 20 * MIN, ...more });
  put(db, 'caDue/em1', { reg: REG, k: 'arrive', at, dep: at - 20 * MIN, t: at - 20 * MIN, u: 'nA', x: 'm1', d: { h } }); return at; };
const battle = db => { const b = [...db.store.entries()].filter(([p]) => p.startsWith('caBattles/')).map(([, d]) => d); assert.ok(b.length <= 1); return b[0]; };
const atWar = (o = {}) => { const db = world({ a: { rec: { wars: { nB: { t: NOW - DAY, g: 'c' } } } }, ...o }); put(db, 'caLedger/nA', built({ [TANK]: 60 })); put(db, 'caLedger/nB', built({ [RIFLE]: 400 })); field(db, 'nA', LINE[0], { ...div(60), mr: 'm1' }); return db; };

test('a march that would arrive before then stops on the last hex it holds, with no battle', async () => {
  const db = atWar(), at = inbound(db); put(db, 'caForces/nA/dec/nB', { w: at - HOUR, ho: at + HOUR }); const r = await run(db, at); assert.equal(r.ev[0].ok, true, r.ev[0].why);
  assert.equal(battle(db), undefined); assert.equal(get(db, 'caForces/nA/mar/m1').st, 'stop');
  const past = atWar(); inbound(past); put(past, 'caForces/nA/dec/nB', { w: at - HOUR, ho: at }); await run(past, at); assert.ok(battle(past), 'from that moment on it fights');
  /* an enemy division on its own land is fought all the same, as it may set out against one */
  const own = atWar(); inbound(own, { more: { ow: true, cs: false } }); put(own, 'caForces/nA/dec/nB', { w: at - HOUR, ho: at + HOUR }); put(own, 'caHex/' + REG + '_' + LINE[6], { reg: REG, c: LINE[6], u: 'nB', m: 'm9', ps: false, t: NOW, at: NOW });
  put(own, 'caForces/nB/mar/m9', { reg: REG, div: 'd1', b: 'b1', h: [LINE[5], LINE[6]], g: 'oe', at: [NOW - 5, NOW], end: NOW, ar: NOW, st: 'in', hd: true, k: 'at', to: LINE[6], fo: 'nA', cv: 9, v: 1, t: NOW }); const o = await run(own, at); assert.equal(o.ev[0].ok, true, o.ev[0].why); assert.equal(battle(own) && battle(own).d, 'nB', JSON.stringify(get(own, 'caForces/nA/mar/m1')));
});

test('the referee holds today’s attacks: a battle, a siege of a capital and of a city, a landing', () => {
  const src = read('functions/index.js'), of = n => { const i = src.indexOf(`async function ${n}(uid, data) {`); assert.ok(i > 0, n); return src.slice(i, src.indexOf('\n}\n', i)); };
  assert.match(src, /const bareWait = \(tx, db, uid, mine, d, now, them\) => \(undeclMark\(mine, d\) \? undeclHold\(tx, db, uid, d, now, num\(them && them\.wars\?\.\[uid\]\?\.t\)\) : 0\);/, 'read only where the record carries the mark');
  for (const n of ['battle', 'siege', 'csiege', 'landing']) { const f = of(n); assert.match(f, /await bareWait\(/, n); assert.match(f, /if \(wait\) return \{ ok: false, why: 'wait', next: wait - now \};/, n); }
  assert.match(of('battle'), /w && w !== d \? await bareWait\(tx, db, uid, mine, w, now\) : 0/, 'nor through an ally that joined its war');
});

/* ── weariness ── */
const SRC = gameSource();
function fn(name) { const at = SRC.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name); let i = SRC.indexOf('{', at), n = 0; for (; i < SRC.length; i++) { if (SRC[i] === '{') n++; else if (SRC[i] === '}' && --n === 0) break; } return SRC.slice(at + 1, i + 1); }
test('weariness climbs 1.5 times as fast for the attacker of such a war, for its share beside others, and for nobody else', () => {
  const line = a => { const i = SRC.indexOf(a); assert.ok(i >= 0, a); return SRC.slice(i, SRC.indexOf('\n', i)).replace(/^const /, 'var '); }, goals = (() => { const i = SRC.indexOf('const WAR_GOALS={'); return SRC.slice(i, SRC.indexOf('\nconst NPC_BLOCS', i)).replace(/^const /gm, 'var '); })();
  const ctx = vm.createContext({ DAY, WW_DAY: 4, WW_PEACE: 10, BORDER_CAP: 12, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), myId: () => 'me', nameOf: i => i, esc: s => s, fmt1: v => v.toFixed(1), WAR2_ISSUES: [], S: { nation: null }, here: true, k: 1.5,
    wrWarsOf: () => ctx.wars, casHere: () => ctx.here, caCfg: k => (k === 'undecl.weary' ? ctx.k : undefined), pairWar: (a, b) => ({ war: true, since: ctx.since[b] }) });
  vm.runInContext([line('const WW_OR_TOP='), line('const WW_POW='), goals, ...['wwCeil', 'wrWeary', 'wwBare', 'wwState', 'wwLevers', 'wrWarWeight', 'cundMine', 'cundTimes'].map(fn)].join('\n'), ctx);
  const rate = (wars, own, since) => { ctx.wars = wars.map(([id, g]) => ({ id, g })); ctx.S.nation = { wwy: 10, wars: own }; ctx.since = since || Object.fromEntries(Object.entries(own).map(([k, w]) => [k, w.t])); return [vm.runInContext('wwState(S.nation,1000).rate', ctx), 4 * vm.runInContext("wrWarWeight('me')", ctx)]; };
  const near = (a, b, m) => a.forEach(x => assert.ok(Math.abs(x - b) < 1e-9, `${m || ''} ${x} ≈ ${b}`));
  const W = Object.fromEntries(['b', 'c', 'r'].map(g => [g, vm.runInContext(`WAR_GOALS.${g}.w`, ctx)])), base = g => 4 * Math.pow(W[g], 1.3);
  for (const g of ['b', 'c', 'r']) { near(rate([['x', g]], { x: { t: 5, g } }), base(g), 'a war with a casus belli'); near(rate([['x', g]], { x: { t: 5, g, nd: 1 } }), 1.5 * base(g), 'one without: ' + g); }
  assert.deepEqual(rate([['x', 'c']], { x: { t: 5, g: 'c' } })[0], base('c'), 'exactly as it was');
  /* two wars, one of them so: 1.5 for its share of the weight */
  const s = W.c + W.b; near(rate([['x', 'c'], ['y', 'b']], { x: { t: 5, g: 'c', nd: 1 }, y: { t: 6, g: 'b' } }), 4 * Math.pow(s, 1.3) * (1.5 * W.c + W.b) / s, 'two wars');
  /* what peace with it would bring: the rate of the one that is left */
  const lv = vm.runInContext('wwLevers(wwState(S.nation,1000))', ctx).map(l => l[1]); assert.ok(lv.some(t => t.endsWith(`→ ${base('b').toFixed(1)} a day`)), lv.join(' | '));
  near(rate([['x', 'c']], { x: { t: 5, g: 'c', nd: 1 } }, { x: 900 }), base('c'), 'a later war, which the other side declared');
  near(rate([['x', 'c']], {}, { x: 900 }), base('c'), 'the nation attacked');
  ctx.here = false; near(rate([['x', 'c']], { x: { t: 5, g: 'c', nd: 1 } }), base('c'), 'dark'); ctx.here = true;
  ctx.k = 2; near(rate([['x', 'c']], { x: { t: 5, g: 'c', nd: 1 } }), 2 * base('c'), 'the portal’s number'); ctx.k = undefined; near(rate([['x', 'c']], { x: { t: 5, g: 'c', nd: 1 } }), base('c'), 'no number');
  /* the mark survives loading */
  assert.match(SRC, /if\(d\.wars\[k\]\.nd===1\)wars\[k\]\.nd=1;/);
});

/* ── the surprise ── */
test('what is a surprise: an attack nobody saw coming, in the first battle its division fights since it left its base', () => {
  const C1 = FT.fightCfg(VALS), cand = dug => [{ div: 'd1', dug }], s = (m, o = {}, c = C1) => FT.surprised(m, { cands: cand(false), there: false, at: NOW, ...o }, c);
  assert.equal(C1.surprise, 0.2); assert.equal(s({}), 0.2); assert.equal(s({}, { cands: [] }), 0.2, 'the Home Guard is surprised too');
  assert.equal(s({ fb: true }), 0, 'it has fought already'); assert.equal(s({}, { cands: cand(true) }), 0, 'a division there first'); assert.equal(s({}, { there: true }), 0, 'or there and spent');
  assert.deepEqual([s({ sn: NOW }), s({ sn: NOW - 5 }), s({ sn: NOW + 1 }), s({ sn: null })], [0, 0, 0.2, 0.2], 'seen on its way: the warning ladder’s own word (#856)');
  assert.equal(s({}, {}, FT.fightCfg(BASE)), 0, 'nothing while its number is unset'); assert.ok(!FT.fightCfg({ ...VALS, 'battle.surprise': null }).missing.includes('battle.surprise'), 'and it holds no battle up');
});

test('the bonus goes in the situation bucket, once, under its cap, and never to the defender', () => {
  const Cx = FT.fightCfg(VALS), side = (branch, m, c) => ({ divs: { d1: { units: [{ branch, tier: 1, count: c, sections: 0, exp: 1, morale: 1, m, mk: 1 }] } } });
  const go = (surprise, o = {}) => FT.fightOut({ A: side('tanks', TANK, 60), D: side('infantry', RIFLE, 150), div: 'd1', cands: [{ div: 'd1', dug: false }], guard: [], where: { terrain: 'lowland', forest: false }, sea: false, C: Cx, roll: 0.5, surprise, ...o }), base = go(0), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);
  near(go(0.2).att, base.att * 1.2); assert.equal(go(0.2).def, base.def); assert.ok(go(0.2).p > base.p); near(go(9).att, base.att * (1 + STAND_IN['battle.cap.situation']));
  near(go(0.2, { cands: [], guard: side('infantry', RIFLE, 20).divs.d1.units }).att, 1.2 * go(0, { cands: [], guard: side('infantry', RIFLE, 20).divs.d1.units }).att);
  assert.match(read('functions/ca-fight.js'), /const att = \{ units, situation: surprise > 0 \? \[surprise\] : \[\], support/);
});

test('fought at arrival: the surprise raises the attack, is kept with the battle and told on the march; none once it is unset, seen, or not its first', async () => {
  const fight = async ({ vals = VALS, more = {}, there = false } = {}) => { const db = atWar(); field(db, 'nB', LINE[6], div(200, RIFLE)); const at = inbound(db, { more });
    if (there) put(db, 'caForces/nB/mar/mb', { reg: REG, div: 'd1', b: 'b1', h: [LINE[6]], g: 'o', at: [at - HOUR], end: at - HOUR, st: 'in', k: 'mv', to: LINE[6], hd: true, v: 1, t: at - HOUR });
    const r = await run(db, at, { vals }); assert.equal(r.ev[0].ok, true, r.ev[0].why); return { b: battle(db), m: get(db, 'caForces/nA/mar/m1') }; };
  const yes = await fight(), unset = await fight({ vals: { ...VALS, 'battle.surprise': null } }), second = await fight({ more: { fb: true } }), seen = await fight({ more: { sn: NOW } });
  assert.deepEqual([yes.b.su, yes.m.su], [0.2, 0.2]); for (const x of [unset, second, seen]) assert.deepEqual([x.b.su, x.m.su], [undefined, undefined]);
  assert.ok(yes.b.p > unset.b.p, `${yes.b.p} > ${unset.b.p}`); assert.deepEqual([second.b.p, seen.b.p], [unset.b.p, unset.b.p]);
  /* any war: this one was not begun without a casus belli */
  assert.equal((await fight()).b.su, 0.2);
});

test('a march that goes on from the field after a battle carries that: its next battle is no surprise', () => {
  const src = read('functions/ca-march.js'); assert.match(src, /const fought = m => m\.fb === true \|\| typeof m\.bt === 'string';/); assert.match(src, /\.\.\.\(stand && fought\(old\) \? \{ fb: true \} : \{\}\)/);
});

/* ── what ends it, and its reputation ── */
test('what ends it: with no battle it counts against its attacker as a casus belli does; a battle, of either side, settles it', async () => {
  const T = C.casNdTimes(VALS, NOW, fr), end = async f => { const db = world(); await bare(db); await run(db, T.w - 1); assert.equal(casus(db)[0].live, true); if (f) await f(db); await run(db, T.w); const mid = casus(db)[0]; await run(db, T.a); return [mid, casus(db)[0], get(db, 'caPublic/nA').bl]; };
  let [mid, c, bl] = await end(); assert.deepEqual([mid.st, mid.live, mid.open], ['war', false, true], 'the wait is over: it leaves the region’s news'); assert.deepEqual([c.st, c.open, c.live], ['idle', false, false]); assert.ok(bl > T.a, 'a war without a battle');
  [mid, c, bl] = await end(db => put(db, 'armies/nB/log/1', { d: 'nA', t: NOW + HOUR, win: true })); assert.deepEqual([c.st, c.open, bl], ['done', false, undefined], 'the other side struck first, within the 12 hours');
  /* a battle at a march's arrival is noted on it */
  const db = world(); await bare(db); const ctx = { db, reg: REG, now: NOW + 9, state: new Map() }; await db.runTransaction(async tx => { await D.casusLoad(tx, ctx, 'nB', 'nA'); D.casusFought(tx, ctx, 'nB', 'nA', 'bt1', NOW + 5); }); assert.equal(casus(db)[0].bt, 'bt1');
});

test('its reputation: Aggressor, above a Warmonger, 10 more affinity asked, until its day; the same in both copies', () => {
  const old = { founded: NOW - 60 * DAY }, wars = { ...old, log: [1, 2, 3].map(i => ({ k: 'war', t: NOW - i })) };
  assert.deepEqual([Rep.repOf(old, [], 'nA', NOW, 0, NOW + 1), Rep.repOf(old, [], 'nA', NOW, 0, NOW), Rep.repOf(old, [], 'nA', NOW)], ['aggr', 'iso', 'iso']);
  assert.equal(Rep.repOf(wars, [], 'nA', NOW, NOW + 1, NOW + 1), 'aggr'); assert.equal(Rep.repOf(wars, [], 'nA', NOW, NOW + 1, 0), 'war'); assert.deepEqual([Rep.REP_NAME.aggr, Rep.REP_NEED.aggr], ['Aggressor', 10]);
  assert.match(read('functions/treaties.js'), /ag = pub \? Number\(pub\.get\('ag'\)\) \|\| 0 : 0;/);
  assert.match(SRC, /typeof cundBlame==='function'\?cundBlame\(id\):0\)/); assert.match(SRC, /ag:n\(x\.ag\)/, 'read with the public summaries');
  assert.deepEqual([...F.CA_VIEWS.public.fields], ['bases', 'title', 'sf', 'bl', 'wn', 'ag', 'mb', 'lv']); assert.equal(F.publicKeep({ exists: true, get: k => (k === 'ag' ? 7 : undefined) }).ag, 7, 'kept when the summary is written anew');
});

/* ── told ── */
test('the push message and the letter: a war, not an answer, and what it can do', async () => {
  const L = warLetter({ site: 'https://x.test', from: 'a@x.test' }, { to: 'b@x.test', kind: 'undecl', by: 'Ardent <b>', nation: 'Brask', title: 'Ardent <b> is at war with you', body: 'It declared war. You can attack it now.', tok: 'T' });
  assert.equal(L.subject, 'Ardent <b> is at war with you'); assert.match(L.html, /A war has begun/); assert.match(L.html, /Ardent &lt;b&gt;/); assert.doesNotMatch(L.html, /Ardent <b>|An answer/); for (const s of [L.html, L.text]) { assert.match(s, /You can attack it now\./); assert.match(s, /mail\?t=T/); }
  const a = warLetter({ site: 'https://x.test', from: 'a@x.test' }, { to: 'b@x.test', kind: 'casans', title: 'T', body: 'B', tok: 'T' }); assert.match(a.html, /An answer/, 'an answered one as before');
  const civ = read('functions/civic.js'); assert.equal((civ.match(/if \(bare\.length\) await begunTell\(db, bare\);/g) || []).length, 2, 'after the save has landed, on both ways a save is written'); assert.match(read('functions/ca-undeclared.js'), /catch \(e\) \{ console\.warn\('ca-undeclared word'/, 'a letter that fails stops no save');
});

/* ── the page ── */
/* the casus belli's own page on stand-ins (test/ca-casus-page.mjs), with this part and what it needs of the game on top */
function here({ mine = true, war = true, more = {}, ...o } = {}) {
  const X = page({ war, ...o }), B = X.box, W = { on: war }; X.renders = 0; X.saves = 0; X.legend = [];
  Object.assign(B, { MAP_LEGEND: X.legend, MAP_LAYERS: [], pairWar: () => ({ war: W.on, since: NOW }), wrAttackWhy: () => X.first || '', wrGoalPicker: () => '<fieldset class="wr-goals"><input type="radio" name="wr-goal"></fieldset>', clone: v => JSON.parse(JSON.stringify(v)), commit: n => { X.S.nation = n; X.commits = (X.commits || 0) + 1; }, flushNow: async () => { X.saves++; }, wwState: () => null, alliesOf: i => (i === 'foe' ? o.allies || [] : []) });
  vm.runInContext(read('game/parts/js/2026-12-24-ca-undeclared.js') + '\nthis.cundMark=cundMark;this.cundGoing=cundGoing;', B);
  const P2 = B.window.EDICTUM_PROBE.caUndecl, T = C.casNdTimes(VALS, NOW, fr);
  X.bare = (at = {}, me = mine) => { const c = { id: 'cbNNNNNNNNNN', reg: REG, p: 'foe~me', u: me ? 'me' : 'foe', un: 'A', d: me ? 'foe' : 'me', dn: 'B', nd: true, r: '', m: [], at: NOW, ...T, st: 'war', wt: NOW, wb: me ? 'me' : 'foe', live: true, open: true, ...at }; (me ? B.CCB.out : B.CCB.in).set(c.id, c); if (c.live) B.CCB.live.set(c.id, c); return c; };
  X.cund = (k, more2 = {}) => { const b = { dataset: { cund: k, id: 'foe' }, disabled: false, ...more2 }; b.closest = q => (q.includes('data-cund') ? b : null); X.fire('click', b); return b; };
  return Object.assign(X, { P2, T, W });
}
const tick = () => new Promise(r => setTimeout(r, 5));

test('the page: a second button beside the casus belli, on a player alone, and not on a nation whose war starts at once anyway', () => {
  const X = here({ war: false }); assert.match(X.box2(), /data-cas="open" data-id="foe">Send a casus belli…<\/button><button type="button" class="btn ghost" data-cund="ask" data-id="foe">Attack without one…<\/button>/);
  assert.doesNotMatch(here({ war: false, npc: true }).box2(), /data-cund/); assert.doesNotMatch(here({ war: false, fade: 'quiet', days: 15 }).box2(), /data-cund/); assert.match(here({ war: false, fade: 'quiet', days: 15 }).box2(), /data-cas="open"/);
  for (const o of [{ on: false }, { lever: false }]) assert.doesNotMatch(here({ war: false, ...o }).box2(), /data-cund|data-cas/, 'dark');
  const wait = here({ war: false }); wait.put({}, true); assert.doesNotMatch(wait.box2(), /data-cund/, 'not while a casus belli stands');
});

test('the page: the warning says what it costs, line by line, and nothing is declared until its own press', async () => {
  const X = here({ war: false, allies: ['ally1'] }); X.cund('ask'); await tick(); const h = X.dlg().innerHTML;
  assert.match(h, /role="dialog" aria-modal="true"/); assert.match(h, /This declares war without a cause/); assert.match(h, /Your first attack can set out only in <b>180 min<\/b>, at T\+180\. Brask &amp; Co may attack you before then\./); assert.match(h, /wears your people down <b>1\.5 times<\/b> as fast/);
  assert.match(h, /Its ally A nation can join the war beside it\./); assert.match(h, /You can send Brask &amp; Co no casus belli before T\+5040\./); assert.match(h, /wr-goals/); assert.match(h, /data-cund="go" data-id="foe">Declare war without a cause</); assert.match(h, /data-cund="cas"[^>]*>Send a casus belli instead…/); assert.doesNotMatch(h, /Aggressor/, 'no number for the reputation, no line');
  assert.deepEqual(X.declared, []); X.press('close'); assert.equal(X.dlg(), null); assert.deepEqual(X.declared, []);
  /* with a number for the reputation */
  const Y = here({ war: false }), cfg = Y.box.caCfg; Y.box.caCfg = k => (k === 'undecl.blame' ? 20 : cfg(k)); Y.box.LZ_API.caundecl = (f => () => ({ ...f(), caCfg: Y.box.caCfg }))(Y.box.LZ_API.caundecl); Y.cund('ask'); await tick(); assert.match(Y.dlg().innerHTML, /<b>Aggressor<\/b> until day 5/);
  /* a protected nation: the server's word, and no press */
  const S = here({ war: false, vsOut: { why: 'people', say: 'Brask is too small to attack.' } }); S.cund('ask'); await tick(); assert.match(S.dlg().innerHTML, /role="alert">Brask is too small to attack\.</); assert.match(S.dlg().innerHTML, /data-cund="go" data-id="foe" disabled/); S.cund('go', { disabled: true }); assert.deepEqual(S.declared, []);
  /* and the way to the casus belli */
  const Z = here({ war: false }); Z.cund('ask'); await tick(); Z.cund('cas'); await tick(); assert.match(Z.dlg().innerHTML, /A casus belli for Brask/); assert.deepEqual(Z.declared, []);
});

test('the page: going on declares the war past the casus belli’s own stop, once, and saves it at once with its mark', async () => {
  const X = here({ war: false }); X.P2.cundAsk('foe'); await tick(); X.W.on = true;
  X.box.declareWarIn = null; X.cund('go'); await tick(); assert.deepEqual(X.declared, ['foe'], 'no form instead'); assert.equal(X.dlg(), null); assert.equal(X.P2.CUND.go, '', 'done, whatever came of it');
  /* the mark, on the war just declared (declareWar of 2026-12-22-ca-power.js calls it) */
  const before = X.S.nation; X.P2.CUND.go = 'foe'; X.S.nation = { ...before, wars: { foe: { t: NOW, g: 'b' } } }; X.box.cundMark('foe', before); assert.deepEqual(J(X.S.nation.wars), { foe: { t: NOW, g: 'b', nd: 1 } }); assert.match(X.S.warMsg, /is at war with foe, without a casus belli\. Your first attack can set out at T\+180\. foe may attack you before then\./);
  assert.equal(X.commits, 1); X.box.cundMark('foe', before); assert.equal(X.commits, 1, 'once');
  X.P2.CUND.go = 'foe'; const same2 = X.S.nation; X.box.cundMark('foe', same2); assert.equal(X.commits, 1, 'no war declared: no mark');
  const pw = read('game/parts/js/2026-12-22-ca-power.js'); assert.match(pw, /if\(typeof cundMark==='function'\)cundMark\(id,before\);if\(typeof cptMark==='function'\)cptMark\(id,before\);if\(S\.nation!==before/, 'before what it takes back is kept');
  const re = new RegExp(pw.match(/if\(!e\|\|!\/(.*?)\/\.test\(e\.code\)/)[1]); for (const c of [...Object.keys(C.CAS_WHY).filter(k => /^ca_(cas|und)_/.test(k)), 'ca_war_small', 'ca_war_new', 'ca_war_casus']) assert.ok(re.test(c), c + ' takes the war back out of the record'); for (const c of ['ca_off', 'ca_mar_bare', 'region_full']) assert.ok(!re.test(c), c);
});

test('the page: how long its first attack waits: the server’s word, or its own reckoning until that is here', () => {
  const X = here(), w = X.T.w; X.S.nation.wars = { foe: { t: NOW, g: 'b', nd: 1 } }; assert.equal(X.P2.cundHold('foe', NOW), w); assert.match(X.P2.wrAttackWhy({ id: 'foe' }), /You began this war without a casus belli, so your first attack has to wait\. It can set out at T\+180\./);
  X.bare({ w: w + 5000 }); assert.equal(X.P2.cundHold('foe', NOW), w + 5000); assert.equal(X.P2.cundHold('foe', w + 5000), 0); X.clock.t = w + 5000; assert.equal(X.P2.wrAttackWhy({ id: 'foe' }), ''); X.first = 'A border war’s limit.'; assert.equal(X.P2.wrAttackWhy({ id: 'foe' }), 'A border war’s limit.', 'its own reasons first');
  const D2 = here({ mine: false }); D2.bare(); assert.equal(D2.P2.cundHold('foe', NOW), 0, 'the other side may attack at once'); assert.equal(D2.P2.wrAttackWhy({ id: 'foe' }), '');
  const off = here({ on: false }); off.S.nation.wars = { foe: { t: NOW, nd: 1 } }; assert.equal(off.P2.cundHold('foe', NOW), 0);
  /* a later war of the two is another one (#844 keeps which): nothing of this one holds in it, for either side */
  for (const mine of [true, false]) { const L = here({ mine }), c = L.bare(); L.war({ c: c.id, m: [], hex: [], nd: true }, mine); assert.deepEqual([L.P2.cundHold('foe', NOW) > 0, L.P2.cundMap(NOW).length], [mine, 1]); L.war({ c: 'cbZZZZZZZZZZ' }, mine); assert.deepEqual([L.P2.cundHold('foe', NOW), L.P2.cundMap(NOW).length], [0, 0]); assert.doesNotMatch(L.box2(), /first attack in/); }
});

test('the page: the countdown in the war box, on both sides, until it has passed', () => {
  for (const mine of [true, false]) {
    const X = here({ mine, h: '<div class="war-box">At war</div>' }), c = X.bare(), b = X.box2(); assert.match(b, new RegExp(`${mine ? 'Your' : 'Their'} first attack in <b data-cas-t="${c.w}">180 min</b>`)); assert.match(b, mine ? /may attack you before then/ : /You can attack it now/); assert.match(b, /At war/);
    assert.equal(X.P2.cundMap(NOW).length, 1); assert.match(X.legend.map(f => f()).join(''), /time to the first attack/);
    X.clock.t = c.w; assert.doesNotMatch(X.box2(), /first attack in/); assert.equal(X.P2.cundMap(c.w).length, 0);
    X.clock.t = NOW; X.W.on = false; assert.doesNotMatch(X.box2(), /first attack in/, 'peace: no countdown'); assert.equal(X.P2.cundMap(NOW).length, 0);
  }
});

test('the page: the nation attacked gets the pop-up once, with what it can do now; the notices, the news and the headline', () => {
  const X = here({ mine: false }); const c = X.bare(), n = X.X.casNews(); assert.deepEqual([n.c.id, n.k], [c.id, 'w']); X.pop(); const h = X.dlg().innerHTML;
  assert.match(h, /Brask &amp; Co is at war with you/); assert.match(h, /without a casus belli: it gave no reason, and no time to answer/); assert.match(h, /Its first attack can set out in <b data-cas-t="\d+">180 min<\/b>, at T\+180\. You can attack it now\./); assert.match(h, /Offer peace…/); assert.match(h, /data-cas="ready"/); assert.doesNotMatch(h, /undefined|demanded that you/);
  X.press('close'); assert.equal(X.X.casNews(), null, 'once on this device');
  const notes = (Y, t) => Y.X.notes(t).map(x => x.txt); assert.deepEqual(notes(X, NOW + 5), ['Brask & Co has declared war on you without a casus belli. Its first attack can set out at T+180. You can attack it now.']); assert.deepEqual(notes(X, c.w), ['Brask & Co has declared war on you without a casus belli.', 'The first attack of Brask & Co can set out now.']);
  const A = here(); A.bare(); assert.deepEqual(notes(A, NOW + 5), ['You have declared war on Brask & Co without a casus belli. Your first attack can set out at T+180.']); assert.deepEqual(notes(A, c.w), ['Your army can attack Brask & Co now.']); A.bare({ st: 'idle', live: false }); assert.match(notes(A, c.a)[0], /begun without a casus belli, saw no battle/); assert.equal(A.X.casNews(), null, 'its attacker gets no pop-up');
  const news = X.box.HAP_REGION_SOURCES.flatMap(f => f()); assert.deepEqual(news.map(x => x.txt), ['Brask &amp; Co has declared war on Ardent without a casus belli.']);
  const d = X.box.DISPATCH_SOURCES.flatMap(f => f({ from: NOW - DAY, to: NOW + DAY })); assert.equal(d.length, 1); assert.equal(d[0].h, 'Brask & Co declares war on Ardent without a casus belli'); assert.match(d[0].b, /gave no reason, made no demand/);
});

test('the page: the clock counts it down, and asks the server once its time has passed', () => {
  const X = here(), c = X.bare(); X.X.casTick(); assert.equal(X.timers.at(-1).ms <= 60000, true); assert.equal(X.resolves || 0, 0); X.clock.t = c.w + 1; X.X.casTick(); assert.equal(X.resolves || 0, 0, 'asked through a promise'); return tick().then(() => assert.equal(X.resolves, 1));
});
