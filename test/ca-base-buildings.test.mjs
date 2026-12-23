// The base's own buildings (#799; functions/ca-bld-core.js, functions/ca-base-bld.js, docs/ca-base-buildings.md). This
// checks that:
//   - the first release has its eight buildings, in order, each with its effect from the config (part ca1, issue 799),
//     and the Gun Foundry, Radar Station and Air Defence come later;
//   - a level's price, gold bars from level III, and hours are the config's, the same for every building;
//   - one of each at a base, in its level's slots (Muster Day's take none), no higher than its base, one build at a time,
//     one Staff HQ a nation, and a base's first factory free;
//   - a build done goes into the base with every payment it took, and its level is sealed in the ledger (kind bld);
//   - every payment a base's buildings took counts as spent, on the server and the page alike;
//   - the op is ca1's, behind the gate, paced with the bases, and its due event has a handler sharing the upgrade's load;
//   - the game runs the same rules (the lazy page cabldcore is current), and the Cities page draws each base's buildings
//     and sends what the server takes: the price set aside first, none for a free factory;
//   - dark: the stub draws and sends nothing unless ca1 is on here.
// On the emulators: test/ca-base-buildings-store.test.mjs (test:admin). In a browser: test/ca-base-e2e.mjs.
//   node --test test/ca-base-buildings.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import { readFileSync } from 'node:fs';
import * as C from '../functions/ca-bld-core.js';
import * as O from '../functions/ca-base-bld.js';
import * as B from '../functions/ca-bases.js';
import * as V from '../functions/ca-base-levels.js';
import * as R from '../functions/ca-resolver.js';
import { LEDGER_KINDS, ledgerHead } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf, caPartsOf } from '../functions/ca-gate.js';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-bld-lazy.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const code = e => e && e.details && e.details.code;
const DEF = k => SCHEMA.entries[k] && SCHEMA.entries[k].def;
const VALS = Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, DEF(k)]));
const OFF = caPartsOf(null);
/* a base: its level, what stands (key → level) and a build under way */
const base = (lv = 1, bb = {}, bu = null, more = {}) => ({ id: 'B1', lv, nm: 'Fort Ardent', reg: 'forbidden',
  bb: Object.fromEntries(Object.entries(bb).map(([k, l]) => [k, typeof l === 'object' ? l : { lv: l, pays: [] }])), ...(bu ? { bu } : {}), ...more });

test('the first release’s eight buildings, in order, each with its effect, and three to come', () => {
  assert.deepEqual([...C.BLD_KEYS], ['barracks', 'motor', 'armoury', 'depot', 'range', 'hospital', 'drill', 'staff']);
  assert.deepEqual(C.BLD_KEYS.map(k => C.BLD[k].n), ['Barracks blocks', 'Motor Pool', 'Armoury', 'Depot', 'Training Range', 'Field Hospital', 'Drill Ground', 'Staff HQ']);
  assert.deepEqual(C.BLD_KEYS.filter(k => C.BLD[k].fac), ['motor', 'armoury'], 'the factories');
  assert.deepEqual(C.BLD_KEYS.filter(k => C.BLD[k].one), ['staff'], 'one per nation');
  assert.deepEqual([...C.BLD_LATER], ['Gun Foundry', 'Radar Station', 'Air Defence']);
  /* what merges into each on Muster Day (idea 438, #808) */
  assert.deepEqual(Object.fromEntries(C.BLD_KEYS.filter(k => C.BLD[k].from).map(k => [k, C.BLD[k].from])),
    { barracks: 'Barracks', depot: 'Arsenal', hospital: 'Military Hospital', drill: 'Drill Ground', staff: 'General Staff and High Command' });
  assert.ok(Object.isFrozen(C.BLD) && Object.values(C.BLD).every(Object.isFrozen));
  for (const k of C.BLD_KEYS) assert.ok(Object.prototype.hasOwnProperty.call(C.BLD_FX, C.BLD[k].fx), k + ' has an effect');
  assert.deepEqual(Object.keys(C.BLD_WHY).filter(k => !/^ca_bld_/.test(k)), [], 'every code is a ca_bld_ one');
});

test('the config: twelve entries of part ca1 for issue 799, five levels each, players may see them', () => {
  const mine = Object.entries(SCHEMA.entries).filter(([, e]) => e.issue === 799).map(([k]) => k);
  assert.deepEqual(mine, ['bb.cost.timber', 'bb.cost.iron', 'bb.cost.goods', 'bb.gold', 'bb.hours', 'bb.room', 'bb.lines', 'bb.hold', 'bb.xp', 'bb.save', 'bb.fast', 'bb.army']);
  for (const k of mine) {
    const e = SCHEMA.entries[k];
    assert.ok(e.part === 'ca1' && !e.secret && e.rising === true, k);
    assert.deepEqual(e.len, [5, 5], k);
    assert.ok(e.label.length <= 120, k);
  }
  for (const k of O.BLD_KEYS_CFG) assert.ok(SCHEMA.entries[k], k + ' is an entry');
  assert.deepEqual([...O.BLD_KEYS_CFG].sort(), [...mine, 'bases.level.slots'].sort(), 'the op reads every one, and the slots');
  /* the proposed numbers, as the docs give them */
  assert.deepEqual([DEF('bb.cost.timber'), DEF('bb.cost.iron'), DEF('bb.cost.goods'), DEF('bb.gold'), DEF('bb.hours')],
    [[60, 120, 240, 450, 800], [40, 80, 160, 300, 520], [10, 25, 50, 110, 220], [0, 0, 1, 1, 2], [2, 3, 5, 8, 12]]);
});

test('a level’s price, gold bars from level III, and hours: the same for every building', () => {
  assert.deepEqual(C.bldPrice(VALS, 1), { timber: 60, iron: 40, goods: 10 });
  assert.deepEqual(C.bldPrice(VALS, 3), { timber: 240, iron: 160, goods: 50, gold: 1 });
  assert.deepEqual(C.bldPrice(VALS, 5), { timber: 800, iron: 520, goods: 220, gold: 2 });
  assert.deepEqual([1, 2, 3, 4, 5].map(l => C.bldHours(VALS, l)), [2, 3, 5, 8, 12]);
  for (const l of [0, 6, 1.5, '2', null]) { assert.equal(C.bldPrice(VALS, l), null, String(l)); assert.equal(C.bldHours(VALS, l), null, String(l)); }
  assert.equal(C.bldPrice({ ...VALS, 'bb.gold': undefined }, 1), null, 'not ready while the config has none');
  assert.equal(C.bldPrice({ ...VALS, 'bb.cost.iron': [1, 2] }, 3), null, 'nor a list too short');
  /* what each does, by level */
  assert.equal(C.bldFx(VALS, 'barracks', 2), 40000);
  assert.equal(C.bldFx(VALS, 'motor', 5), 3); assert.equal(C.bldFx(VALS, 'armoury', 1), 1);
  assert.equal(C.bldFx(VALS, 'hospital', 1), 0.2); assert.equal(C.bldFx(VALS, 'staff', 5), 0.05);
  assert.equal(C.bldFx(VALS, 'nope', 1), null); assert.equal(C.bldFx(VALS, 'depot', 0), null);
  assert.deepEqual(C.bldEffects(VALS, base(3, { barracks: 2, motor: 1, hospital: 3, staff: 1 })),
    { room: 40000, tanks: 1, arms: 0, hold: 0, xp: 0, save: 0.24, fast: 0, army: 0.025 });
  assert.deepEqual(C.bldEffects(VALS, base(1)), { room: 0, tanks: 0, arms: 0, hold: 0, xp: 0, save: 0, fast: 0, army: 0 });
});

test('slots: one building in each, the level’s number, Muster Day’s taking none, a new build counted', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(l => C.bldSlots(VALS, base(l))), [5, 6, 7, 8, 9]);
  assert.equal(C.bldUsed(base(1)), 0);
  assert.equal(C.bldUsed(base(1, { barracks: 1, motor: 1 })), 2);
  assert.equal(C.bldUsed(base(1, { barracks: { lv: 1, mu: true }, motor: 1 })), 1, 'Muster Day’s take no slot');
  assert.equal(C.bldUsed(base(1, { motor: 1 }, { k: 'depot', lv: 1 })), 2, 'a new building under way takes its slot');
  assert.equal(C.bldUsed(base(2, { motor: 1 }, { k: 'motor', lv: 2 })), 1, 'an upgrade takes none more');
  assert.equal(C.bldUsed(base(1, { nope: 1, depot: 9 })), 0, 'only real buildings at real levels');
});

test('why a build cannot start, in the server’s order', () => {
  const full = base(1, { barracks: 1, motor: 1, armoury: 1, depot: 1, range: 1 });
  assert.equal(C.bldWhy(VALS, base(1), 'tower', []), 'ca_bld_bad');
  assert.equal(C.bldWhy(VALS, null, 'motor', []), 'ca_bld_none');
  assert.equal(C.bldWhy(VALS, base(1, {}, { k: 'depot', lv: 1 }), 'motor', []), 'ca_bld_busy', 'one build at a time');
  assert.equal(C.bldWhy(VALS, base(5, { motor: 5 }), 'motor', []), 'ca_bld_top');
  assert.equal(C.bldWhy(VALS, base(1, { motor: 1 }), 'motor', []), 'ca_bld_level', 'an Outpost’s buildings stay at I');
  assert.equal(C.bldWhy(VALS, base(2, { motor: 1 }), 'motor', []), '', 'a Camp’s go to II');
  assert.equal(C.bldWhy(VALS, base(2, { motor: 2 }), 'motor', []), 'ca_bld_level');
  assert.equal(C.bldWhy(VALS, full, 'hospital', []), 'ca_bld_slots', 'five slots at an Outpost');
  assert.equal(C.bldWhy(VALS, { ...full, lv: 2 }, 'hospital', []), '', 'a sixth at a Camp');
  assert.equal(C.bldWhy(VALS, full, 'barracks', []), 'ca_bld_level', 'an upgrade needs no slot, only a level');
  assert.equal(C.bldWhy(VALS, base(1), 'staff', [base(1, { staff: 1 })]), 'ca_bld_one', 'one Staff HQ a nation');
  assert.equal(C.bldWhy(VALS, base(1), 'staff', [base(1, {}, { k: 'staff', lv: 1 })]), 'ca_bld_one', 'counting one under way');
  assert.equal(C.bldWhy(VALS, base(2, { staff: 1 }), 'staff', [base(1, { staff: 1 })]), '', 'its own may still go up');
  assert.equal(C.bldWhy(VALS, base(1), 'drill', [base(1, { drill: 1 })]), '', 'the others one at each base');
});

test('a base’s first factory is free: level I of its first Motor Pool or Armoury', () => {
  assert.deepEqual(C.bldNext(VALS, base(1), 'motor'), { lv: 1, p: {}, h: 2, free: true });
  assert.deepEqual(C.bldNext(VALS, base(1), 'armoury'), { lv: 1, p: {}, h: 2, free: true });
  assert.deepEqual(C.bldNext(VALS, base(1), 'depot'), { lv: 1, p: { timber: 60, iron: 40, goods: 10 }, h: 2, free: false });
  assert.equal(C.bldNext(VALS, base(1, { motor: 1 }), 'armoury').free, false, 'not the second factory');
  assert.equal(C.bldNext(VALS, base(1, {}, { k: 'motor', lv: 1 }), 'armoury').free, false, 'nor while one is being built');
  assert.equal(C.bldNext(VALS, base(2, { motor: 1 }), 'motor').free, false, 'nor level II');
  assert.deepEqual(C.bldNext(VALS, base(2, { motor: 1 }), 'motor').p, { timber: 120, iron: 80, goods: 25 });
  assert.equal(C.bldFree(base(1, { depot: 1, barracks: 1 }), 'motor'), true, 'other buildings do not count');
  assert.equal(C.bldNext({ ...VALS, 'bb.hours': undefined }, base(1), 'motor'), null, 'not ready while the config has none');
});

test('a build done: its level in the base with every payment it took, the build gone; anything else is stale', () => {
  const b = base(2, { motor: { lv: 1, pays: [], free: true } }, { k: 'motor', lv: 2, at: 10, end: 20, p: { timber: 120 }, pay: 'cbAAAAAAAAAA', cv: 4 });
  const d = C.bldDone(b, 'motor', 2, 30);
  assert.deepEqual(J(d.bb.motor), { lv: 2, at: 10, done: 30, p: { timber: 120 }, cv: 4, pays: ['cbAAAAAAAAAA'], free: true });
  assert.equal(d.bu, undefined);
  assert.equal(d.lv, 2); assert.equal(d.nm, 'Fort Ardent');
  const n = C.bldDone(base(1, {}, { k: 'depot', lv: 1, at: 1, end: 2, p: {}, cv: 1, free: true }), 'depot', 1, 5);
  assert.deepEqual(J(n.bb.depot), { lv: 1, at: 1, done: 5, p: {}, cv: 1, pays: [], free: true });
  assert.equal(C.bldDone(b, 'depot', 2, 30), null, 'another building');
  assert.equal(C.bldDone(b, 'motor', 3, 30), null, 'another level');
  assert.equal(C.bldDone(base(2, { motor: 1 }), 'motor', 2, 30), null, 'nothing under way');
  const mu = C.bldDone(base(2, { barracks: { lv: 1, mu: true, pays: [] } }, { k: 'barracks', lv: 2, at: 1, end: 2, p: {}, pay: 'cbBBBBBBBBBB', cv: 1 }), 'barracks', 2, 3);
  assert.equal(mu.bb.barracks.mu, true, 'Muster Day’s stays Muster Day’s');
});

test('every payment a base’s buildings took is spent, on the server and on the page alike', () => {
  const b = { pay: 'cbFOUND00001', up: { pay: 'cbUP00000002' }, ups: [{ pay: 'cbUP00000001' }],
    bb: { motor: { lv: 2, pays: ['cbMOTOR00002'] }, depot: { lv: 1, pays: ['cbDEPOT00001'] }, ghost: { lv: 0, pays: ['cbGHOST00001'] } }, bu: { k: 'range', lv: 1, pay: 'cbRANGE00001' } };
  assert.deepEqual(C.bldPays(b), ['cbMOTOR00002', 'cbDEPOT00001', 'cbRANGE00001']);
  assert.deepEqual(V.basePays(b), ['cbFOUND00001', 'cbUP00000002', 'cbUP00000001', 'cbMOTOR00002', 'cbDEPOT00001', 'cbRANGE00001']);
  /* the page's cabPays, run as the game runs it */
  const src = read('game/parts/js/2026-12-18-ca-bases.js'), m = src.match(/function cabPays\(b\)\{[\s\S]*?return out;\}/);
  assert.ok(m, 'the page has cabPays');
  const pagePays = vm.runInNewContext('(' + m[0] + ')');
  for (const x of [b, {}, null, { bb: { motor: { lv: 1 } } }, { bu: { k: 'motor', free: true } }]) assert.deepEqual(J(pagePays(x)), J(V.basePays(x)), JSON.stringify(x));
  /* and its timer asks the resolver for a building’s end as for an upgrade’s */
  assert.match(src, /for\(const b of CAB\.mine\)for\(const u of \[b&&b\.up,b&&b\.bu\]\)\{if\(!u\|\|!\(u\.end>0\)\)continue;/);
});

test('the requests are checked before anything is read', () => {
  assert.deepEqual(C.bldInput({ id: 'B1', k: 'motor' }), { id: 'B1', k: 'motor', pay: '' });
  assert.deepEqual(C.bldInput({ id: 'B1', k: 'depot', pay: 'cbAAAAAAAAAA', junk: 1 }), { id: 'B1', k: 'depot', pay: 'cbAAAAAAAAAA' });
  for (const d of [null, {}, { id: 'B/1', k: 'motor' }, { id: 'B1', k: 'tower' }, { id: 'B1', k: '__proto__' }, { id: 'B1', k: 'motor', pay: 'x' }, { id: 'B1', k: 'motor', pay: 5 }, { id: 'x'.repeat(41), k: 'motor' }])
    assert.equal(C.bldInput(d), null, JSON.stringify(d));
  assert.equal(C.bldSubject('B1', 'motor'), 'B1_motor');
  assert.ok(/^[A-Za-z0-9_-]{1,40}$/.test(C.bldSubject('a'.repeat(20), 'hospital')), 'a ledger subject');
  assert.equal(O.bldPaid({ id: 'cbA', r: { timber: 60, iron: 40, goods: 10, gold: 1 } }, 'cbA', { timber: 60, iron: 40, goods: 10, gold: 1 }), true);
  assert.equal(O.bldPaid({ id: 'cbA', r: { timber: 60, iron: 40, goods: 10 } }, 'cbA', { timber: 60, gold: 1 }), false, 'gold bars too');
  assert.equal(O.bldPaid({ id: 'cbB', r: { timber: 99 } }, 'cbA', { timber: 60 }), false, 'another payment');
});

test('the op: ca1’s in the gate, behind it in the callable, paced with the bases, its due event handled', async () => {
  assert.equal(O.BLD_OP, 'caBld');
  assert.ok(B.BASE_OPS.includes('caBld') && B.isBaseOp('caBld'), 'one of the base ops: paced with them (cab:)');
  assert.ok(CA_OPS.ca1.includes('caBld')); assert.equal(caPartOf('caBld'), 'ca1');
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\['caResolve','caBase','caBaseUp','caBld'(,'[A-Za-z]+')*\]:\[\]\)/);
  const civic = read('functions/civic.js'), gate = civic.indexOf('await caGateOp(getFirestore(), req.auth, op);');
  const op = civic.indexOf("if (isBaseOp(d.op)) return d.op === 'caBld' ? caBldOp(db, req.auth, d) : d.op === 'caBaseUp' ? caBaseUpOp(db, req.auth, d) : caBaseOp(db, req.auth, d);");
  assert.ok(gate > 0 && op > gate, 'the gate comes first');
  assert.deepEqual(J(LEDGER_KINDS.bld), { type: 'level', n: 'base building level' });
  assert.equal(R.RES_KINDS.bldUp, O.BLD_UP_DUE);
  /* one load a nation a run, shared with the upgrades; a factory's reads the nation's open orders too, once (#820) */
  const db = fakeDb(), state = new Map([['cfg', { vals: VALS }]]), ctx = { db, reg: 'forbidden', state }, keys = [];
  await db.runTransaction(async tx => {
    const S = await V.BASE_UP_DUE.load(tx, { u: 'u1', x: 'B1', d: { lv: 2 } }, ctx);
    for (const k of ['depot', 'motor', 'armoury']) { assert.equal(await O.BLD_UP_DUE.load(tx, { u: 'u1', x: 'B1', d: { k, lv: 2 } }, ctx), S, k); keys.push([...state.keys()].filter(x => x.startsWith('ords:')).length); }
  });
  assert.deepEqual(keys, [0, 1, 1]);
  const src = read('functions/ca-base-bld.js');
  assert.match(src, /forcesGate\(reg, parts\);/);
  assert.ok(!/Date\.now\(\)\s*[,;)]/.test(src.slice(src.indexOf('export const BLD_UP_DUE'))), 'the handler keeps the run’s clock');
  assert.match(src, /regionMs\(reg, Math\.round\(next\.h \* 3600000\)\)/, 'the region’s own hours: four times as fast in the Reach');
});

/* the handler, with a transaction that only writes */
function handled(b, d, now) {
  const writes = [], tx = { set: (r, x, o) => writes.push([r.path, J(x), o]) };
  const db = { doc: p => ({ path: p }), collection: c => ({ doc: id => ({ path: c + '/' + id }) }) };
  const S = { L: { db, uid: 'u1', ref: { path: 'caLedger/u1' }, head: ledgerHead(null) }, bases: new Map([['B1', b]]) };
  const ctx = { db, reg: 'forbidden', parts: OFF, now, state: new Map([['cfg', { vals: VALS }], ['ords:u1', []]]) };
  return { out: O.BLD_UP_DUE.run(tx, { u: 'u1', x: 'B1', d }, S, ctx), writes, S };
}
test('the resolver finishes a build at its end: the base written, the level sealed in the ledger', () => {
  const b = { ...base(1, {}, { k: 'motor', lv: 1, at: 100, end: 200, p: {}, cv: 3, free: true }), id: undefined };
  const { out, writes, S } = handled(b, { k: 'motor', lv: 1 }, 250);
  assert.deepEqual(out, { k: 'motor', lv: 1 });
  const bw = writes.find(w => w[0] === 'caForces/u1/bas/B1');
  assert.deepEqual(bw[1].bb.motor, { lv: 1, at: 100, done: 250, p: {}, cv: 3, pays: [], free: true });
  assert.equal(bw[1].bu, undefined);
  assert.equal(S.bases.get('B1').bb.motor.lv, 1, 'the run’s next handler sees it');
  const head = writes.find(w => w[0] === 'caLedger/u1')[1];
  assert.deepEqual(head.lv, { bld: { B1_motor: 1 } });
  assert.equal(head.n, 1);
  assert.ok(!writes.some(w => w[0].startsWith('caPublic/')), 'the public summary does not show buildings');
  for (const [d, now] of [[{ k: 'motor', lv: 1 }, 150], [{ k: 'depot', lv: 1 }, 250], [{ k: 'motor', lv: 2 }, 250]])
    assert.throws(() => handled(b, d, now), e => code(e) === 'ca_bld_stale', JSON.stringify(d) + ' at ' + now);
  assert.throws(() => handled(b, { k: 'tower', lv: 1 }, 250), e => code(e) === 'ca_bld_bad');
  assert.throws(() => handled({ ...b, reg: 'greywater' }, { k: 'motor', lv: 1 }, 250), e => code(e) === 'ca_bld_none');
});

/* ── the game's half ── */
const LZ = read(LAZY);
function lazy(src, name, G = {}) {
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(src, box);
  return box.window.EdictumLazy[name](G);
}
test('the game runs the same rules: the lazy page is current, and answers as the module does', () => {
  assert.equal(LZ, lazyNow(), `${LAZY} is not current: run node tools/ca-bld-lazy.mjs`);
  const K = lazy(LZ, 'cabldcore', {});
  assert.deepEqual(J(K.BLD), J(C.BLD));
  for (const b of [base(1), base(2, { motor: 1 }), base(1, { barracks: 1, motor: 1, armoury: 1, depot: 1, range: 1 }), base(1, {}, { k: 'motor', lv: 1 })])
    for (const k of C.BLD_KEYS) {
      assert.equal(K.bldWhy(VALS, b, k, []), C.bldWhy(VALS, b, k, []), k);
      assert.deepEqual(J(K.bldNext(VALS, b, k)), J(C.bldNext(VALS, b, k)), k);
    }
});

/* the page: the lazy cablds with what the game lends it, in a sandbox */
const CAB_LV = ['', 'Outpost', 'Camp', 'Fort', 'Garrison', 'Command Base'];
function page({ mine = [base(1)], acts = true, here = true, stock = { timber: 999, iron: 999, goods: 999, gold: 9 }, answer = null } = {}) {
  const K = lazy(LZ, 'cabldcore', {}), sent = [], paid = [], toasts = [];
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const reply = d => (answer ? answer(d) : { ok: true, base: { id: d.id, bu: { k: d.k, lv: 1, at: 1, end: 9e12, p: {}, cv: 1, free: true } } });
  const CAB = { mine, busy: false, ver: 0 }, CBB = { msg: '', mc: '' };
  const lack = (P) => Object.entries(P).filter(([k, v]) => (stock[k] || 0) < v).map(([k, v]) => (v - (stock[k] || 0)) + ' ' + k);
  const box = { window: { claude: { use: async () => ({ request: async d => { sent.push(J(d)); return reply(d); } }) } } };
  const G = { S: { nation: { name: 'Ownerland' }, view: 'cities' }, CAB, CBB, CAB_LV, esc, list: a => a.filter(Boolean).join(', '), render: () => { W.renders++; }, toast: t => toasts.push(t),
    fmtWait: ms => Math.round(ms / 60000) + ' min', caCfg: k => VALS[k], caHere: p => here && p === 'ca1', cabMine: () => CAB.mine || [], cabActs: () => acts,
    cabPaid: async (P, ask) => { paid.push(J(P)); CAB.busy = false; return ask(d => { sent.push(J({ ...d, pay: 'cbPAID000001' })); return reply(d); }); },
    cabSettle: () => {}, cabDue: () => { W.due++; }, cabCost: P => Object.entries(P).map(([k, v]) => v + ' ' + k).join(', '), cabHrs: h => h + ' hours', cabLack: P => lack(P),
    lzMod: n => (n === 'cabldcore' ? K : null) };
  vm.createContext(box);
  vm.runInContext(read('game/lazy/cablds.js'), box);
  const W = { K, CAB, CBB, sent, paid, toasts, renders: 0, due: 0, ui: box.window.EdictumLazy.cablds(G) };
  W.click = (id, k) => W.ui.go(id, k);
  return W;
}
test('the page: each base’s slots and buildings, what each does, and the next level’s price', () => {
  const W = page({ mine: [base(2, { motor: 1, barracks: 2 }, null, { nm: 'Camp Marrow' })] });
  const h = W.ui.section();
  assert.match(h, /^<section class="section cbb-sec" id="cbb-sec" data-ca="ca1"/, 'gated');
  assert.match(h, /<h3 class="h3">Camp Marrow <span class="chip">Camp<\/span> <span class="hint">2 of 6 building slots taken<\/span><\/h3>/);
  assert.match(h, /<b>Barracks blocks<\/b> <span class="chip">II<\/span><\/span> <span class="cbb-fx">Houses 40,000 soldiers\.<\/span>/);
  assert.match(h, /<b>Motor Pool<\/b> <span class="chip">I<\/span><\/span> <span class="cbb-fx">1 production line for tanks; replaces lost tanks\.<\/span>/);
  assert.match(h, /data-cbb="go" data-id="B1" data-k="motor">Upgrade to II<\/button> <span class="hint">120 timber, 80 iron, 25 goods; 3 hours<\/span>/);
  assert.match(h, /data-k="barracks" disabled>Upgrade to III<\/button>.*Level III needs a Fort: raise the base first\./, 'no higher than its base');
  assert.match(h, /Build in a free slot:/);
  assert.match(h, /data-k="armoury">Build Armoury<\/button> <span class="hint">60 timber, 40 iron, 10 goods; 2 hours<\/span>/, 'a second factory is paid, at level I’s price');
  assert.match(h, /At level I: Army strength \+2\.5%, and it opens readiness grade V\./);
  assert.match(h, /The Gun Foundry, Radar Station, Air Defence come later\./);
  /* the first factory is free; a build under way; a base full */
  const F = page().ui.section();
  assert.match(F, /data-k="motor">Build Motor Pool<\/button> <span class="hint">Free, the base’s first factory; 2 hours<\/span>/);
  const U = page({ mine: [base(1, {}, { k: 'motor', lv: 1, at: 0, end: Date.now() + 30 * 60000, free: true })] }).ui.section();
  assert.match(U, /Building Motor Pool I: ready in 30 min/);
  assert.ok(!/data-cbb="go"/.test(U), 'nothing more while it builds');
  const X = page({ mine: [base(1, { barracks: 1, motor: 1, armoury: 1, depot: 1, range: 1 })] }).ui.section();
  assert.match(X, /Every slot is taken: raising the base to a Camp adds one\./);
  assert.ok(!/Build in a free slot/.test(X));
  /* short of the price */
  const P = page({ mine: [base(1, { motor: 1 })], stock: { timber: 10, iron: 999, goods: 999 } }).ui.section();
  assert.match(P, /data-k="depot" disabled>Build Depot<\/button>.*You need 50 timber more\./);
  /* dark, or only looking */
  assert.equal(page({ here: false }).ui.section(), '');
  assert.equal(page({ acts: false }).ui.section(), '');
});
const settle = () => new Promise(r => setTimeout(r, 0));
test('the page sends what the server takes: no payment for the free factory, the price set aside for the rest', async () => {
  const W = page();
  await W.click('B1', 'motor');
  assert.deepEqual(W.sent, [{ op: 'caBld', id: 'B1', k: 'motor' }], 'the free factory asks no payment');
  assert.deepEqual(W.paid, []);
  assert.equal(W.CAB.mine[0].bu.k, 'motor', 'the build shows at once');
  assert.equal(W.due, 1, 'the timer waits for its end');
  assert.match(W.toasts[0], /^Motor Pool I is being built at Fort Ardent\.$/);
  const P = page({ mine: [base(1, { motor: 1 })], answer: d => ({ ok: true, base: { id: d.id, bu: { k: d.k, lv: 1, at: 1, end: 9e12, p: {}, pay: 'cbPAID000001', cv: 1 } } }) });
  await P.click('B1', 'depot');
  assert.deepEqual(P.paid, [{ timber: 60, iron: 40, goods: 10 }], 'the price set aside first');
  assert.deepEqual(P.sent, [{ op: 'caBld', id: 'B1', k: 'depot', pay: 'cbPAID000001' }]);
  /* refused on the page with the server's words, nothing sent */
  for (const [mine, k, why] of [[[base(1, { motor: 1 })], 'motor', /Level II needs a Camp/], [[base(1, {}, { k: 'depot', lv: 1 })], 'motor', /being built at that base already/],
    [[base(1, { barracks: 1, motor: 1, armoury: 1, depot: 1, range: 1 })], 'hospital', /Every building slot/], [[base(1), { ...base(1, { staff: 1 }), id: 'B2' }], 'staff', /one per nation/]]) {
    const Q = page({ mine });
    await Q.click('B1', k);
    assert.deepEqual(Q.sent, [], k);
    assert.match(Q.CBB.msg, why, k);
  }
  const S = page({ mine: [base(1, { motor: 1 })], stock: { timber: 0 } });
  await S.click('B1', 'depot');
  assert.deepEqual(S.sent, []); assert.match(S.CBB.msg, /^You need 60 timber, 40 iron, 10 goods more\.$/);
  /* a refusal from the server is said as it is */
  const E = page({ answer: () => { throw Object.assign(new Error('The ledger is busy.'), { details: { code: 'x' } }); } });
  await E.click('B1', 'motor'); await settle();
  assert.equal(E.CBB.msg, 'The ledger is busy.'); assert.equal(E.CAB.busy, false);
  /* nothing while another payment is under way, or only looking */
  const Bz = page(); Bz.CAB.busy = true; await Bz.click('B1', 'motor'); assert.deepEqual(Bz.sent, []);
  const L = page({ acts: false }); await L.click('B1', 'motor'); assert.deepEqual(L.sent, []);
});

test('the stub: asks for its pages and acts only where ca1 is on, for a nation with a base, and stays small', () => {
  const part = read('game/parts/js/2026-12-19-ca-base-buildings.js');
  assert.match(part, /citiesView=\(f=>function\(\)\{const h=f\.apply\(this,arguments\);if\(!caHere\('ca1'\)\|\|!S\.nation\|\|!cabActs\(\)\|\|!cabMine\(\)\.length\)return h;/);
  assert.match(part, /data-ca="ca1" aria-label="Base buildings">\$\{lzWait\(/, 'even its loading line is gated');
  assert.match(part, /if\(!el\|\|!S\.nation\|\|!caHere\('ca1'\)\)return;/, 'no click acts where ca1 is off');
  assert.ok(Buffer.byteLength(part) < 2600, Buffer.byteLength(part) + ' bytes: the start-up ceiling has little room');
  const ui = read('game/lazy/cablds.js'), used = ui.match(/const \{ ([^}]+) \} = G;/)[1].split(',').map(s => s.trim());
  const lent = part.match(/LZ_API\.cablds=\(\)=>\(\{([^}]+)\}\)/)[1].split(',');
  assert.deepEqual(used.sort(), lent.sort(), 'the page uses what the game lends it, no more');
  assert.match(read('game/parts/css/2026-12-19-ca-base-buildings.css'), /^\/\* Citadel Ares: the base's own buildings/);
});
