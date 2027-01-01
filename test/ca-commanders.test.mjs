// Commanders with preset ranks, and the slot rule (#801; functions/ca-cmd-core.js, functions/ca-cmd.js, the slot rule in
// functions/ca-div-core.js, docs/ca-commanders.md). This checks that:
//   - the ranks are the Classic preset's, Colonel (OF-5) to General (OF-9), and each allows its battalions: 4 to 8;
//   - the slot rule: a division fills the lower of its own slots and its commander's rank's, when it is formed and when
//     units move in, refused with the rank's words when the rank is the lower; battalions beyond it wait in the base's
//     reserve (divFit), with their experience, listed as moved;
//   - names are generated from the word lists, the same for the same seed, never twice in a nation; a division with no
//     commander kept reads as a Colonel named from its id; the record keeps a commander through every change;
//   - merit: days of service in the rank (the region's own), training and victories banked; what each rank needs; why a
//     promotion waits; a promotion carries the merit beyond what it needed;
//   - the op is ca1's, behind the gate, paced, sealed in the ledger with a kind of its own, and the readiness raise banks
//     training; a new division gets its commander from the server;
//   - the game runs the same rules (the lazy page cacmdcore is current), and each division card shows its commander, the
//     merit and Promote, refused here with the server's words before anything is sent; the reserve lists the battalions
//     that do not fit.
// On the emulators: test/ca-commanders-store.test.mjs (test:admin). In a browser: test/ca-base-e2e.mjs, section 11.
//   node --test test/ca-commanders.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as Q from '../functions/ca-cmd-core.js';
import * as O from '../functions/ca-cmd.js';
import * as C from '../functions/ca-div-core.js';
import * as D from '../functions/ca-divisions.js';
import { ledgerNext, ledgerCounts, LEDGER_KINDS } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-cmd-lazy.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const no = code => e => e && e.code === code;
const VALS = Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def]));
const DAY = Q.CMD_DAY;
const BASES = [{ id: 'B1', at: 10, lv: 5 }, { id: 'B2', at: 20, lv: 2 }];
/* the limits with a division's own slots set to so many (division upgrades will raise div.slots; up to 8) */
const lim = (slots = 4) => D.divLimits({ ...VALS, 'div.slots': slots }, BASES);
function head(units) {
  const e = [];
  for (const [m, c] of Object.entries(units)) e.push({ k: 'build', m, mk: 1, c });
  return ledgerNext(null, e, { o: 'test', now: 1 }).head;
}
const slot = (m, n, o = {}) => ({ m, x: 0, pk: n, u: { 1: n }, wc: 0, ...o });
const cmd = (r, o = {}) => ({ nm: 'Ada Ashcombe', r, t: 0, m: 0, ...o });

test('the config: what each rank needs, and what training and a victory are worth, part ca1', () => {
  for (const k of Q.CMD_KEYS) { const e = SCHEMA.entries[k]; assert.ok(e && e.part === 'ca1' && e.issue === 801 && e.unit === 'days' && !e.secret, k); }
  assert.deepEqual(VALS['cmd.need'], [5, 10, 20, 40]);
  assert.deepEqual(SCHEMA.entries['cmd.need'].len, [4, 4], 'one for each promotion: to OF-6, 7, 8 and 9');
  assert.equal(VALS['cmd.train'], 3); assert.equal(VALS['cmd.win'], 2);
});

test('the ranks: the Classic preset, Colonel (OF-5) to General (OF-9), each allowing its battalions', () => {
  assert.equal(Q.CMD_PRESET, 'Classic');
  assert.deepEqual(Object.entries(Q.CMD_RANKS).map(([r, x]) => [Number(r), x.code, x.name]),
    [[5, 'OF-5', 'Colonel'], [6, 'OF-6', 'Brigadier'], [7, 'OF-7', 'Major General'], [8, 'OF-8', 'Lieutenant General'], [9, 'OF-9', 'General']]);
  /* idea 478: OF-5 four, OF-6 five, OF-7 six, OF-8 seven, OF-9 eight */
  assert.deepEqual(J(C.RANK_SLOTS), { 5: 4, 6: 5, 7: 6, 8: 7, 9: 8 });
  assert.deepEqual(Object.keys(Q.CMD_RANKS), Object.keys(C.RANK_SLOTS), 'the rules name every rank the slot rule knows');
  assert.equal(Q.CMD_FIRST, C.RANK_FIRST); assert.equal(Q.CMD_TOP, C.RANK_TOP);
  assert.ok(C.RANK_SLOTS[C.RANK_TOP] <= C.DIV_SLOTS_MAX && SCHEMA.entries['div.slots'].max <= C.RANK_SLOTS[C.RANK_TOP], 'a General commands every slot a division may have');
  assert.ok(Object.isFrozen(Q.CMD_RANKS) && Object.values(Q.CMD_RANKS).every(Object.isFrozen) && Object.isFrozen(C.RANK_SLOTS));
  assert.equal(Q.cmdRank(7), 'Major General'); assert.equal(Q.cmdRank(4), ''); assert.equal(Q.cmdTitle(cmd(6)), 'Brigadier Ada Ashcombe');
});

test('the slot rule: the lower of the division’s own slots and its commander’s rank’s', () => {
  for (const [r, n] of [[5, 4], [6, 5], [7, 6], [8, 7], [9, 8]]) {
    assert.equal(C.divSlots(lim(8), { c: cmd(r) }), n, 'own 8, rank OF-' + r);
    assert.equal(C.divSlots(lim(4), { c: cmd(r) }), 4, 'own 4 caps every rank');
  }
  assert.equal(C.divSlots(lim(8), {}), 4, 'no commander kept: a Colonel');
  assert.equal(C.divSlots(lim(8), null), 4, 'a division not formed yet: its new commander is a Colonel');
  assert.equal(C.divSlots(lim(8), { c: cmd(11) }), 4, 'a rank out of range is none');
  assert.equal(C.rankOf({ c: cmd(8) }), 8); assert.equal(C.rankOf({ c: { ...cmd(8), nm: '' } }), 5);
  /* forming: as many battalions as a Colonel commands, refused with the rank's words when it is the lower */
  const units = { boltRifle: 5, landship: 5 }, many = { ...units };
  const L = C.layoutOf(ledgerCounts(head(many)), { rs: { B1: [slot('boltRifle', 1), slot('boltRifle', 1, { x: 1 }), slot('boltRifle', 1, { x: 2 }), slot('boltRifle', 1, { x: 3 }), slot('landship', 1), slot('landship', 1, { x: 1 })] } }, BASES);
  const take = n => Array.from({ length: n }, (_, i) => ({ i, u: { 1: 1 } }));
  assert.equal(C.divForm(L, { b: 'B1', take: take(4), id: 'D1', at: 1 }, lim(8)).divs.D1.s.length, 4);
  assert.throws(() => C.divForm(L, { b: 'B1', take: take(5), id: 'D1', at: 1 }, lim(8)), no('ca_div_rank'), 'own 8, a Colonel: the rank');
  assert.throws(() => C.divForm(L, { b: 'B1', take: take(5), id: 'D1', at: 1 }, lim(4)), no('ca_div_slots'), 'own 4: the division’s own');
  assert.match(C.DIV_WHY.ca_div_rank, /commander’s rank/);
  /* a commander given at forming is kept; a malformed one is not */
  const c = Q.cmdNew('D1', 1, []), F = C.divForm(L, { b: 'B1', take: take(2), id: 'D1', at: 1, c }, lim());
  assert.deepEqual(F.divs.D1.c, c);
  assert.equal(C.divForm(L, { b: 'B1', take: take(2), id: 'D1', at: 1, c: { ...c, r: 3 } }, lim()).divs.D1.c, undefined);
  /* moving units in as a new battalion: a Brigadier's fifth slot, never a sixth */
  const B = C.layoutOf(ledgerCounts(head(many)), { div: { D1: { b: 'B1', n: 1, at: 1, c: cmd(6), s: [slot('boltRifle', 1), slot('boltRifle', 1, { x: 1 }), slot('boltRifle', 1, { x: 2 }), slot('boltRifle', 1, { x: 3 })] } }, rs: { B1: [slot('landship', 5)] } }, BASES);
  const B5 = C.divMove(B, { from: { b: 'B1', i: 0 }, to: { d: 'D1' }, u: { 1: 1 } }, lim(8));
  assert.equal(B5.divs.D1.s.length, 5);
  assert.throws(() => C.divMove(B5, { from: { b: 'B1', i: 0 }, to: { d: 'D1' }, u: { 1: 1 } }, lim(8)), no('ca_div_rank'));
  assert.throws(() => C.divMove(B, { from: { b: 'B1', i: 0 }, to: { d: 'D1' }, u: { 1: 1 } }, lim(4)), no('ca_div_slots'));
  assert.equal(C.divMove(B5, { from: { b: 'B1', i: 0 }, to: { d: 'D1', i: 4 }, u: { 1: 1 } }, lim(8)).divs.D1.s[4].u[1], 2, 'joining a battalion it has needs no slot');
});

test('battalions beyond a division’s slots wait in its base’s reserve, with their experience, listed as moved', () => {
  const units = { boltRifle: 50, landship: 30 };
  const six = [slot('boltRifle', 10), slot('boltRifle', 10, { x: 1 }), slot('landship', 10), slot('boltRifle', 10, { x: 2 }), slot('landship', 10, { x: 2, wc: 3 }), slot('boltRifle', 10, { x: 3 })];
  const army = { div: { D1: { b: 'B1', n: 1, at: 1, c: cmd(7), s: six }, D2: { b: 'B1', n: 2, at: 2, s: [slot('boltRifle', 10, { x: 4 })] } }, rs: { B1: [slot('landship', 10, { x: 2 })] } };
  const L = C.layoutOf(ledgerCounts(head(units)), army, BASES);
  /* a Major General commands six: nothing moves while the division has six slots of its own */
  assert.deepEqual(C.divFit(L, lim(8)).fit, []);
  assert.equal(C.divFit(L, lim(8)).divs.D1.s.length, 6);
  /* own slots 4: two battalions wait in the reserve, the last two in slot order */
  const F = C.divFit(L, lim(4));
  assert.deepEqual(F.divs.D1.s.map(s => [s.m, s.x]), [['boltRifle', 0], ['boltRifle', 1], ['landship', 0], ['boltRifle', 2]]);
  assert.deepEqual(F.fit, [{ d: 'D1', b: 'B1', m: 'landship', x: 2, c: 10 }, { d: 'D1', b: 'B1', m: 'boltRifle', x: 3, c: 10 }]);
  assert.deepEqual(F.rs.B1.map(s => [s.m, s.x, s.u[1], s.wc]), [['landship', 2, 20, 3], ['boltRifle', 3, 10, 0]], 'joined the reserve’s Veteran landships, wounded and all; the Elite squads a battalion of their own');
  assert.equal(L.divs.D1.s.length, 6, 'the layout it was given is unchanged');
  /* no unit is lost: the record written back holds them all */
  const R = C.layoutRecord(F), n = r => Object.values(r.div).flatMap(d => d.s).concat(Object.values(r.rs).flat()).reduce((t, s) => t + C.slotCount(s), 0);
  assert.equal(n(R), 80);
  assert.deepEqual(R.div.D1.c, cmd(7), 'the commander written back');
  /* a reserve that is full and has no battalion to join: the battalion stays in its division */
  const full = { ...army, rs: { B1: Array.from({ length: C.RESERVE_MAX }, (_, i) => slot('boltRifle', 1, { x: Math.min(4, i / 10) })) } };
  const big = { boltRifle: 60 + C.RESERVE_MAX, landship: 20 };
  const L2 = C.layoutOf(ledgerCounts(head(big)), { ...full, div: { D1: { b: 'B1', n: 1, at: 1, c: cmd(5), s: six.slice(0, 5) } } }, BASES);
  const F2 = C.divFit(L2, lim(8));
  assert.equal(F2.divs.D1.s.length, 5, 'kept: the reserve is full');
  assert.equal(F2.rs.B1.length, C.RESERVE_MAX);
  /* a division whose base is not the nation's keeps its battalions where they are */
  const L3 = C.layoutOf(ledgerCounts(head(units)), { div: { D1: { b: 'BX', n: 1, at: 1, s: six } } }, BASES);
  assert.equal(C.divFit(L3, lim(8)).divs.D1.s.length, 6);
});

test('names: from the word lists, the same for the same seed, never twice in a nation', () => {
  assert.ok(Q.CMD_GIVEN.length >= 40 && Q.CMD_FAMILY.length >= 60);
  assert.equal(new Set(Q.CMD_GIVEN).size, Q.CMD_GIVEN.length); assert.equal(new Set(Q.CMD_FAMILY).size, Q.CMD_FAMILY.length);
  for (const w of [...Q.CMD_GIVEN, ...Q.CMD_FAMILY]) assert.match(w, /^[\p{Lu}][\p{L}-]+$/u, w);
  /* none of a famous soldier: a few the lists must never hold */
  for (const w of ['Patton', 'Rommel', 'Montgomery', 'Zhukov', 'Napoleon', 'Wellington', 'Eisenhower', 'MacArthur', 'Haig', 'Kitchener', 'Custer', 'Sherman', 'Grant', 'Wolfe'])
    assert.ok(!Q.CMD_FAMILY.includes(w) && !Q.CMD_GIVEN.includes(w), w);
  const a = Q.cmdName('AbCdEfGhIjKlMnOpQrSt', []);
  assert.equal(a, Q.cmdName('AbCdEfGhIjKlMnOpQrSt', []), 'the same seed, the same name');
  assert.match(a, /^\S+ \S+$/);
  assert.ok(C.cmdKept({ nm: a, r: 5, t: 0, m: 0 }), 'a generated name is one the record keeps');
  /* sixty divisions with the same seed: sixty names */
  const taken = [];
  for (let i = 0; i < C.DIVS_MAX; i++) taken.push(Q.cmdName('same', taken));
  assert.equal(new Set(taken).size, C.DIVS_MAX);
  /* every pair is reachable: with all but one taken, the last is found */
  const all = Q.CMD_GIVEN.flatMap(g => Q.CMD_FAMILY.map(f => g + ' ' + f));
  assert.equal(Q.cmdName('x', all.slice(1)), all[0]);
  /* a new commander: a Colonel, from now, nothing banked */
  assert.deepEqual(Q.cmdNew('D1', 500, []), { nm: Q.cmdName('D1', []), r: 5, t: 500, m: 0 });
  /* none kept: a Colonel named from the division's id, in the rank since its forming */
  assert.deepEqual(Q.cmdOf({ at: 77 }, 'D1'), { nm: Q.cmdName('D1', []), r: 5, t: 77, m: 0 });
  assert.deepEqual(Q.cmdOf({ at: 77, c: { nm: 'Vera Wren', r: 8, t: 9, m: 4 } }, 'D1'), { nm: 'Vera Wren', r: 8, t: 9, m: 4 });
  for (const bad of [{ nm: '', r: 5, t: 0 }, { nm: '<b>x</b>', r: 5, t: 0 }, { nm: 'Vera Wren', r: 10, t: 0 }, { nm: 'Vera Wren', r: 5, t: 'x' }])
    assert.equal(Q.cmdOf({ at: 3, c: bad }, 'D2').nm, Q.cmdName('D2', []), JSON.stringify(bad));
  assert.deepEqual(Q.cmdNames({ D2: { at: 1 }, D1: { c: { nm: 'Vera Wren', r: 5, t: 0, m: 0 } } }), ['Vera Wren', Q.cmdName('D2', [])], 'in id order');
});

test('the record keeps a commander through every change, and drops one that is not well formed', () => {
  const units = { boltRifle: 60 };
  const army = { div: { D1: { b: 'B1', n: 1, at: 5, c: cmd(6, { t: 9, m: 2 }), s: [slot('boltRifle', 20)] }, D2: { b: 'B1', n: 2, at: 6, c: { nm: 'x', r: 6, t: 1, m: -1 }, s: [] } }, rs: { B1: [slot('boltRifle', 40)] } };
  const L = C.layoutOf(ledgerCounts(head(units)), army, BASES);
  assert.deepEqual(L.divs.D1.c, cmd(6, { t: 9, m: 2 }));
  assert.equal(L.divs.D2.c, undefined, 'negative merit: none kept');
  const M = C.divMove(L, { from: { b: 'B1', i: 0 }, to: { d: 'D1', i: 0 }, u: { 1: 5 } }, lim());
  assert.deepEqual(C.layoutRecord(M).div.D1.c, cmd(6, { t: 9, m: 2 }), 'a move keeps it');
  assert.deepEqual(C.layoutRecord(C.divDisband(L, { d: 'D2' })).div.D1.c, cmd(6, { t: 9, m: 2 }), 'a disband of another keeps it');
  for (const bad of [null, {}, { nm: 'Ada Ashcombe', r: 5, t: 0 }, { nm: 'Ada Ashcombe', r: 5.5, t: 0, m: 0 }, { nm: 'A'.repeat(61), r: 5, t: 0, m: 0 }, { nm: 'Ada Ashcombe', r: 5, t: 0, m: 2e6 }])
    assert.equal(C.cmdKept(bad), null, JSON.stringify(bad));
});

test('merit: days of service in the rank, in the region’s own time, with training and victories banked', () => {
  const c = cmd(5, { t: 1000 });
  assert.equal(Q.cmdMerit(c, 1000 + 2.9 * DAY, DAY), 2, 'whole days only');
  assert.equal(Q.cmdMerit(c, 500, DAY), 0, 'a clock behind adds nothing');
  assert.equal(Q.cmdMerit({ ...c, m: 4 }, 1000 + DAY, DAY), 5);
  /* in the Forbidden Reach a day of service is a quarter of a real one */
  const reach = regionMs('forbidden', DAY);
  assert.equal(reach, DAY / 4); assert.equal(regionMs('meridian', DAY), DAY);
  assert.equal(Q.cmdMerit(c, 1000 + DAY, reach), 4);
  /* what each rank needs, and nothing above General */
  assert.deepEqual([5, 6, 7, 8, 9].map(r => Q.cmdNeed(VALS, r)), [5, 10, 20, 40, null]);
  assert.equal(Q.cmdNeed({}, 5), null); assert.equal(Q.cmdNeed(VALS, 4), null);
  /* training and a victory bank their days, never more than the most */
  assert.equal(Q.cmdTrain(VALS, c).m, 3); assert.equal(Q.cmdWin(VALS, Q.cmdTrain(VALS, c)).m, 5);
  assert.equal(Q.cmdTrain({}, c).m, 0, 'without the number, nothing');
  assert.equal(Q.cmdWin(VALS, { ...c, m: Q.CMD_MERIT_MAX }).m, Q.CMD_MERIT_MAX);
  assert.deepEqual(Q.cmdTrain(VALS, c), { ...c, m: 3 }, 'the rest as it was');
  /* when it is due by time alone */
  assert.equal(Q.cmdDue(VALS, c, DAY), 1000 + 5 * DAY);
  assert.equal(Q.cmdDue(VALS, { ...c, m: 3 }, DAY), 1000 + 2 * DAY, 'banked merit brings it nearer');
  assert.equal(Q.cmdDue(VALS, { ...c, m: 9 }, DAY), 1000, 'earned already');
  assert.equal(Q.cmdDue(VALS, cmd(9), DAY), null);
});

test('a promotion: why it waits, and the next rank from now with the merit beyond what it needed', () => {
  const c = cmd(5, { t: 0 });
  assert.equal(Q.cmdWhy(VALS, c, 4 * DAY, DAY), 'ca_cmd_merit');
  assert.equal(Q.cmdWhy(VALS, c, 5 * DAY, DAY), '');
  assert.equal(Q.cmdWhy(VALS, { ...c, m: 3 }, 2 * DAY, DAY), '', 'training counts');
  assert.equal(Q.cmdWhy(VALS, cmd(9), 9e12, DAY), 'ca_cmd_top');
  assert.equal(Q.cmdWhy({}, c, 9e12, DAY), 'ca_cmd_cfg');
  assert.equal(Q.cmdWhy(VALS, c, 9e12, 0), 'ca_cmd_cfg', 'no day, no merit');
  assert.equal(Q.cmdWhy(VALS, null, 0, DAY), 'ca_cmd_none');
  assert.deepEqual(Q.cmdPromote(VALS, { ...c, m: 1 }, 7 * DAY + 5, DAY), { nm: 'Ada Ashcombe', r: 6, t: 7 * DAY + 5, m: 3 }, '8 earned, 5 needed: 3 carried');
  assert.deepEqual(Q.cmdPromote(VALS, cmd(8, { t: 0 }), 40 * DAY, DAY), { nm: 'Ada Ashcombe', r: 9, t: 40 * DAY, m: 0 });
  /* a whole career by time alone: 75 days to General */
  let k = cmd(5, { t: 0 }), now = 0;
  for (const need of [5, 10, 20, 40]) { now += need * DAY; assert.equal(Q.cmdWhy(VALS, k, now - 1, DAY), 'ca_cmd_merit'); k = Q.cmdPromote(VALS, k, now, DAY); }
  assert.deepEqual([k.r, now / DAY], [9, 75]);
  for (const code of Object.keys(Q.CMD_WHY)) assert.ok(code.startsWith('ca_cmd_') && Q.CMD_WHY[code].length > 5, code);
  /* the view a card draws */
  const v = Q.cmdView(VALS, { at: 0 }, 'D1', 2 * DAY, DAY);
  assert.deepEqual(J({ ...v, c: undefined }), { rank: { code: 'OF-5', name: 'Colonel', short: 'Col.' }, next: { code: 'OF-6', name: 'Brigadier', short: 'Brig.' }, merit: 2, need: 5, due: 5 * DAY, why: 'ca_cmd_merit' });
  assert.equal(Q.cmdView(VALS, { c: cmd(9) }, 'D1', 0, DAY).next, null);
});

test('the requests are checked before anything is read', () => {
  assert.deepEqual(Q.cmdInput({ rv: 3, d: 'D1', junk: 1 }), { rv: 3, d: 'D1' });
  for (const q of [null, {}, [], { rv: -1, d: 'D1' }, { rv: 1.5, d: 'D1' }, { rv: 0, d: 'D/1' }, { rv: 0, d: '__proto__' }, { rv: 0, d: 'constructor' }, { rv: 0 }, { rv: 0, d: 'x'.repeat(41) }])
    assert.equal(Q.cmdInput(q), null, JSON.stringify(q));
});

test('the op: ca1’s, behind the gate in the callable, paced, sealed with a kind of its own; forming and training feed it', () => {
  assert.deepEqual([...O.CMD_OPS], ['caCmdUp']);
  assert.ok(CA_OPS.ca1.includes('caCmdUp')); assert.equal(caPartOf('caCmdUp'), 'ca1');
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\['caResolve'(,'[A-Za-z]+')*,'caCmdUp'(,'[A-Za-z]+')*\]:\[\]\)/);
  const civic = read('functions/civic.js'), gate = civic.indexOf('await caGateOp(getFirestore(), req.auth, op);'), op = civic.indexOf('if (isCmdOp(d.op)) return caCmdOp(db, req.auth, d);');
  assert.ok(gate > 0 && op > gate, 'the gate comes first');
  assert.match(civic, /^  if \(!CIVIC_OPS\.has\(op\).* && !isCmdOp\(op\) .*\) throw new HttpsError\('invalid-argument', 'Unknown request\.'\);$/m);
  assert.match(civic, /\.\.\.\(isCmdOp\(op\) \? \[\['ccm:' \+ uid, 10, 1 \/ 5\]\] : \[\]\)/);
  assert.deepEqual(J(LEDGER_KINDS.cmd), { type: 'record', n: 'commander promoted' });
  const src = read('functions/ca-cmd.js');
  assert.match(src, /ledgerSeal\(tx, L, \{ reg, parts, o: CMD_OP, entries: \[\{ k: 'cmd', x: q\.d, v: c\.r \}\], now \}\);/);
  assert.match(src, /if \(q\.rv !== rv\) throw refuse\('ca_cmd_stale', \{ rv \}\);/, 'a page drawn from an older record is refused');
  assert.match(src, /const day = regionMs\(reg, CMD_DAY\);/, 'the region’s own time');
  assert.match(src, /forcesGate\(reg, parts\);/);
  /* a new division gets its commander from the server; a change lays out the slot rule first */
  const divs = read('functions/ca-divisions.js');
  assert.match(divs, /was = divFit\(layoutOf\(ledgerCounts\(L\.head\), army, bases\), lim\);/);
  assert.match(divs, /divForm\(was, \{ b: req\.b, take: req\.take, id, at: now, c: cmdNew\(id, now, cmdNames\(was\.divs\)\), \.\.\.\(dlx \? \{ dl: \{ t: dlx \} \} : \{\}\) \}, lim\)/);
  /* a readiness raise is training */
  const ready = read('functions/ca-ready.js');
  assert.match(ready, /const c = cmdTrain\(cfg\.vals, cmdOf\(D, q\.d\)\);/);
  assert.match(ready, /div: \{ \.\.\.army\.div, \[q\.d\]: \{ \.\.\.D, rd, c \} \}/);
});

/* ── the game's half ── */
const LZ = read(LAZY);
function lazy(src, name, G = {}) {
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(src, box);
  return box.window.EdictumLazy[name](G);
}
test('the game runs the same rules: the lazy pages are current, and answer as the modules do', () => {
  assert.equal(LZ, lazyNow(), `${LAZY} is not current: run node tools/ca-cmd-lazy.mjs`);
  const K = lazy(LZ, 'cacmdcore');
  assert.deepEqual(J(K.CMD_RANKS), J(Q.CMD_RANKS)); assert.deepEqual(J(K.CMD_WHY), J(Q.CMD_WHY)); assert.deepEqual(J(K.CMD_KEYS), J(Q.CMD_KEYS));
  for (const s of ['D1', 'AbCdEfGhIjKlMnOpQrSt', 'ÿ€x']) assert.equal(K.cmdName(s, ['Ada Ashcombe']), Q.cmdName(s, ['Ada Ashcombe']));
  for (const [c, now] of [[cmd(5), 4 * DAY], [cmd(5, { m: 2 }), 3 * DAY], [cmd(9), 0], [cmd(7, { t: 5 }), 99 * DAY]]) {
    assert.equal(K.cmdWhy(VALS, c, now, DAY), Q.cmdWhy(VALS, c, now, DAY));
    assert.deepEqual(J(K.cmdView(VALS, { c }, 'D', now, DAY)), J(Q.cmdView(VALS, { c }, 'D', now, DAY)));
  }
  const DC = lazy(read('game/lazy/cadivcore.js'), 'cadivcore');
  assert.deepEqual(J(DC.RANK_SLOTS), J(C.RANK_SLOTS));
  assert.equal(DC.divSlots(lim(8), { c: cmd(7) }), 6);
});

/* the page: the lazy cadivs with what the game lends it, and the rules' pages, in a sandbox */
const MIN = 60000;
function page({ army = { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, s: [slot('boltRifle', 60)] } } }, units = { boltRifle: 60 }, acts = true, cfg = {}, answer = null, cmdIn = true } = {}) {
  const DC = lazy(read('game/lazy/cadivcore.js'), 'cadivcore'), K = lazy(LZ, 'cacmdcore'), sent = [], toasts = [], cfgv = { ...VALS, ...cfg };
  const CDV = { army, head: head(units), key: 'k', off: [], reads: 2, err: '', busy: false, msg: '', ui: {} };
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const reply = d => (answer ? answer(d) : { ok: true, rv: d.rv + 1, id: d.d, c: { nm: 'Ada Ashcombe', r: 6, t: 1, m: 0 }, rank: 'Brigadier' });
  const box = { window: { claude: { use: async () => ({ request: async d => { sent.push(J(d)); return reply(d); } }) } }, document: { getElementById: () => null } };
  const G = { caPzOn: () => null, S: { view: 'cities', nation: { name: 'Ownerland' } }, CDV, CAB: { busy: false }, CAB_LV: ['', 'Outpost', 'Camp', 'Fort', 'Garrison', 'Command Base'], esc, render: () => { W.renders++; }, toast: t => toasts.push(t),
    caCfg: k => cfgv[k], cabMine: () => [{ id: 'B1', at: 10, lv: 5, nm: 'Fort Ardent' }], cabActs: () => acts, fmtWait: ms => Math.round(ms / MIN) + ' min', regMs: ms => Math.round(ms / 4),
    lzMod: n => (n === 'cadivcore' ? DC : n === 'cacmdcore' && cmdIn ? K : null) };
  vm.createContext(box);
  vm.runInContext(read('game/lazy/cadivs.js'), box);
  const W = { CDV, sent, toasts, renders: 0, ui: box.window.EdictumLazy.cadivs(G) };
  return W;
}
test('the card: the commander, the battalions the rank allows, the merit and Promote; a looker-on sees no button', () => {
  const now = Date.now(), R = DAY / 4;
  /* a Colonel two days (of the Reach's) into the rank: 2 of 5 for Brigadier, due in three more */
  const W = page({ army: { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, c: { nm: 'Vera Wren', r: 5, t: now - 2 * R - MIN, m: 0 }, s: [slot('boltRifle', 60)] } } } });
  const h = W.ui.section();
  assert.match(h, /<p class="cdv-cmd"><b>Commander<\/b> <span class="cdv-cmd-nm">Colonel Vera Wren<\/span> <span class="chip">OF-5<\/span> <span class="hint">commands up to 4 battalions<\/span><\/p>/);
  assert.match(h, /<p class="cdv-cmd-up"><span class="hint">Merit 2 of 5 days for Brigadier · the next rank in (1079|1080) min of service<\/span> <button type="button" class="btn small" data-cdv="cmd-up" data-id="D1" disabled>Promote to Brigadier<\/button><\/p>/);
  assert.match(h, /<span class="hint">1 of 4 battalion slots<\/span>/);
  assert.match(h, /Its commander’s rank caps its battalions too: a Colonel commands four, a General eight\./);
  /* earned: the button is on */
  const W2 = page({ army: { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, c: { nm: 'Vera Wren', r: 5, t: now - 2 * R, m: 3 }, s: [] } } } });
  assert.match(W2.ui.section(), /Merit 5 of 5 days for Brigadier<\/span> <button type="button" class="btn small" data-cdv="cmd-up" data-id="D1">Promote to Brigadier<\/button>/);
  /* a General: no next rank; a Major General with own slots 4: says so */
  const W3 = page({ army: { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, c: { nm: 'Vera Wren', r: 9, t: 0, m: 0 }, s: [] }, D2: { b: 'B1', n: 2, at: 0, c: { nm: 'Ida Wren', r: 7, t: 0, m: 0 }, s: [] } } } });
  const h3 = W3.ui.section();
  assert.match(h3, /General Vera Wren<\/span> <span class="chip">OF-9<\/span> <span class="hint">commands up to 8 battalions; the division has 4 slots<\/span><\/p>(?!<p class="cdv-cmd-up">)/);
  assert.match(h3, /Major General Ida Wren<\/span> <span class="chip">OF-7<\/span> <span class="hint">commands up to 6 battalions; the division has 4 slots<\/span>/);
  /* none kept: a Colonel named from the division's id */
  assert.match(page().ui.section(), new RegExp(`Colonel ${Q.cmdName('D1', [])}<\\/span>`));
  /* a looker-on: no button */
  assert.doesNotMatch(page({ acts: false }).ui.section(), /data-cdv="cmd-up"/);
  /* before the rules' page is in: no commander line yet */
  assert.doesNotMatch(page({ cmdIn: false }).ui.section(), /cdv-cmd/);
});

test('the reserve lists the battalions that do not fit, and the slots count is the slot rule’s', () => {
  const s = [slot('boltRifle', 10), slot('boltRifle', 10, { x: 1 }), slot('boltRifle', 10, { x: 2 }), slot('boltRifle', 10, { x: 3 }), slot('landship', 5)];
  const W = page({ army: { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, s } } }, units: { boltRifle: 40, landship: 5 } });
  const h = W.ui.section();
  assert.match(h, /<span class="hint">4 of 4 battalion slots<\/span>/);
  assert.match(h, /<p class="hint cdv-fit">Waiting for a slot: 5 tanks \(Landship\) of the 1st Division, beyond what its division’s commander may command\.<\/p>/);
  assert.match(h, /<ul class="cdv-bats cdv-rs">.*Landship.*5 tanks/);
  /* the form offers as many battalions as a new division's Colonel commands, whatever the division's own slots */
  assert.equal(W.ui.limits().slots, 4);
  const W8 = page({ cfg: { 'div.slots': 8 } });
  W8.CDV.ui = { form: 'B1', take: {} };
  assert.match(W8.ui.section(), /Choose up to 4 battalions from the reserve\./);
});

test('a promotion: checked here, then the op with the record’s revision; the answer kept; refused here before anything is sent', async () => {
  const now = Date.now(), earned = { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, c: { nm: 'Vera Wren', r: 5, t: now - 6 * DAY, m: 0 }, s: [] } } };
  const W = page({ army: earned });
  await W.ui.promote('D1');
  assert.deepEqual(W.sent, [{ op: 'caCmdUp', rv: 3, d: 'D1' }]);
  assert.deepEqual(J(W.CDV.army.div.D1.c), { nm: 'Ada Ashcombe', r: 6, t: 1, m: 0 }); assert.equal(W.CDV.army.rv, 4);
  assert.deepEqual(W.toasts, ['Ada Ashcombe is a Brigadier now, and commands up to 5 battalions.']);
  assert.equal(W.CDV.busy, false);
  /* refused here, nothing sent */
  const none = async (opt, id, re) => { const X = page(opt); await X.ui.promote(id); assert.deepEqual(X.sent, []); assert.match(X.CDV.msg, re); };
  await none({ army: { rv: 1, div: { D1: { b: 'B1', n: 1, at: now, s: [] } } } }, 'D1', /has not earned the next rank yet/);
  await none({ army: earned }, 'D9', /No such division of yours/);
  await none({ army: { rv: 1, div: { D1: { b: 'B1', n: 1, at: 0, c: { nm: 'Vera Wren', r: 9, t: 0, m: 0 }, s: [] } } } }, 'D1', /A General is the highest rank/);
  /* a looker-on, or busy: nothing at all */
  const A = page({ army: earned, acts: false }); await A.ui.promote('D1'); assert.deepEqual(A.sent, []);
  const B = page({ army: earned }); B.CDV.busy = true; await B.ui.promote('D1'); assert.deepEqual(B.sent, []);
  /* the server refused: its words, and nothing kept */
  const F = page({ army: earned, answer: () => { throw new Error('The commander has not earned the next rank yet.'); } });
  await F.ui.promote('D1');
  assert.equal(F.CDV.msg, 'The commander has not earned the next rank yet.'); assert.equal(F.CDV.army.div.D1.c.r, 5); assert.equal(F.CDV.army.rv, 3);
  /* the click goes to it */
  assert.match(read('game/lazy/cadivs.js'), /if \(a === 'cmd-up'\) \{ promote\(el\.dataset\.id \|\| ''\); return; \}/);
});

test('the part: the rules’ lazy page registered, lending nothing; a real region never fetches it', () => {
  const part = read('game/parts/js/2026-12-20-ca-commanders.js');
  assert.match(part, /^LZ_API\.cacmdcore=\(\)=>\(\{\}\);$/m);
  assert.doesNotMatch(part, /@eager/, 'lazy by default');
  assert.match(read('test/ca-dark-e2e.mjs'), /\/\\\/lazy-ca\(div\|ready\|cmd\)\/.*Z\.cacmdcore/);
});
