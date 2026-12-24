// Par Pari's Pot and the comeback, the rules (functions/parpari-core.js; docs/par-pari.md › The Pot): what each win in a
// row puts in, the full Pot paid with the match, a loss, a draw and a defence, Gold, challenges below, computer nations,
// guests, cashing in with a promotion, the turn of a season, and the ten Seals more after three losses in a row.
//   npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../functions/parpari-core.js';
const { PP, ppSettle, ppCashIn, ppRecord, ppRoll, ppPotAdd, ppPotOpen, ppGroup, ppDay } = P;
const now = PP.START + 5 * PP.DAY + 3600000, fw = ppDay(now); /* fw: the day's first win already taken */
const play = (L, res, o = {}) => ppSettle(L, { role: 'a', res, opp: ppRecord(L).s, now, ...o });
const got = L => { const R = ppRecord(L); return { pt: R.pt, pn: R.pn, lr: R.lr, st: R.st }; };

test('every win in a row puts more in than the one before, 2, 4, 6 … Seals, and the seventh fills it: 50 Seals, paid at once', () => {
  let L = { s: 200, fw }; const pots = [], ds = [];
  for (let i = 0; i < 8; i++) { const x = play(L, 'w'); pots.push(x.pot); ds.push(x.d); L = { ...x.L, sh: 0 }; }
  assert.deepEqual(pots, [{ a: 2, t: 2 }, { a: 4, t: 6 }, { a: 6, t: 12 }, { a: 8, t: 20 }, { a: 10, t: 30 }, { a: 12, t: 42 }, { a: 8, t: 0, p: 50 }, { a: 2, t: 2 }]);
  assert.deepEqual(ds, [24, 24, 24, 24, 24, 24, 74, 24], 'no flat bonus any more; the full Pot is in the seventh win’s Seals');
  assert.equal(PP.POT_MAX, 50);
  assert.deepEqual(got(L), { pt: 2, pn: 1, lr: 0, st: 8 }, 'after it, from the first step again; the run goes on');
});

test('an attack lost empties it; a draw and a defence leave it alone', () => {
  const L = { s: 200, fw, st: 3, pt: 12, pn: 3 };
  const l = play(L, 'l'); assert.deepEqual(l.pot, { x: 12 }); assert.deepEqual(got(l.L), { pt: 0, pn: 0, lr: 1, st: 0 }); assert.equal(l.d, -18, 'the loss itself costs what it did');
  assert.equal(play({ s: 200 }, 'l').pot, null, 'nothing to lose, nothing told');
  const d = play(L, 'd'); assert.equal(d.pot, null); assert.deepEqual(got(d.L), { pt: 12, pn: 3, lr: 0, st: 3 });
  for (const res of ['w', 'l', 'd']) { const b = ppSettle(L, { role: 'b', res, opp: 200, now }); assert.equal(b.pot, null, res); assert.deepEqual(got(b.L), { pt: 12, pn: 3, lr: 0, st: 3 }, 'a defence: ' + res); }
});

test('below Gold only: from Gold up it takes no more, but can be cashed in or lost', () => {
  assert.equal(ppPotOpen(1799), true, 'Lapis fills it too'); assert.equal(ppPotOpen(1800), false); assert.equal(ppGroup(1800).name, 'Gold III');
  const w = play({ s: 1850, fw, pt: 20, pn: 4 }, 'w'); assert.equal(w.pot, null); assert.deepEqual([w.L.pt, w.L.pn], [20, 4]); assert.equal(w.d, 24);
  assert.deepEqual(play({ s: 1850, pt: 20, pn: 4 }, 'l').pot, { x: 20 });
  assert.equal(ppCashIn({ s: 1850, pt: 20, pn: 4 }, { now }).d, 20);
});

test('a challenge below pays its share into it; one that pays nothing leaves the Pot and the comeback as they were', () => {
  const L = { s: 400, fw, pt: 12, pn: 3, lr: 3 };
  const half = ppSettle(L, { role: 'a', res: 'w', opp: 350, ch: true, foe: 'u2', now });
  assert.deepEqual(half.pot, { a: 4, t: 16 }, 'half of the fourth step'); assert.equal(half.L.pn, 4); assert.equal(half.bk, true); assert.equal(half.L.lr, 0);
  assert.equal(half.d, Math.round((P.ppGain(400, 350) + PP.COME_BONUS) * .5), 'the comeback by the same share');
  const none = ppSettle(L, { role: 'a', res: 'w', opp: 250, ch: true, foe: 'u2', now });
  assert.equal(none.d, 0); assert.equal(none.pot, null); assert.equal(none.bk, false); assert.deepEqual(got(none.L), { pt: 12, pn: 3, lr: 3, st: 1 });
  assert.deepEqual(ppSettle(L, { role: 'a', res: 'w', opp: 460, ch: true, foe: 'u2', now }).pot, { a: 8, t: 20 }, 'above: the whole step');
  assert.deepEqual(play(L, 'w', { npc: true }).pot, { a: 8, t: 20 }, 'a computer nation: the whole step');
});

test('the comeback: ten Seals more for the first win after three losses in a row, whole against a computer nation, in every group', () => {
  let L = { s: 600, fw };
  for (let i = 1; i <= 2; i++) L = play(L, 'l').L;
  assert.equal(play(L, 'w').bk, false, 'after two: not yet');
  L = play(L, 'd').L; assert.equal(L.lr, 2, 'a draw neither counts nor clears');
  L = play(L, 'l').L; assert.equal(L.lr, 3);
  const x = play(L, 'w'); assert.equal(x.bk, true); assert.equal(x.d, 24 + PP.COME_BONUS); assert.equal(x.L.lr, 0); assert.equal(PP.COME_BONUS, 10);
  assert.equal(play(x.L, 'w').bk, false, 'once');
  assert.equal(play({ ...L, lr: 7 }, 'w').d, 34, 'after seven: the same ten');
  assert.equal(play(L, 'w', { npc: true }).d, 12 + PP.COME_BONUS); assert.equal(play({ s: 1900, fw, lr: 3 }, 'w').d, 34);
  assert.equal(play({ ...L, fw: 0 }, 'w').d, 24 + PP.COME_BONUS + PP.FIRST_WIN, 'with the first win of the day');
  assert.equal(ppSettle(L, { role: 'b', res: 'w', opp: 600, now }).bk, false, 'a defence held is no comeback');
});

test('cashing in: its Seals to the nation, the steps again from the first, the run left alone; a promotion with its shield', () => {
  const L = { s: 620, fw, st: 4, bs: 6, pt: 20, pn: 4, hi: 620, w: 9 }, x = ppCashIn(L, { now });
  assert.equal(x.d, 20); assert.equal(x.up, false); assert.equal(x.L.s, 640); assert.equal(x.L.hi, 640);
  assert.deepEqual(got(x.L), { pt: 0, pn: 0, lr: 0, st: 4 }); assert.equal(x.L.w, 9); assert.equal(x.L.bs, 6);
  assert.deepEqual(play(x.L, 'w').pot, { a: 2, t: 2 });
  assert.equal(ppCashIn({ s: 620 }, { now }).d, 0, 'an empty one pays nothing');
  const u = ppCashIn({ s: 590, pt: 30, pn: 5, sh: 0 }, { now });
  assert.equal(u.up, true); assert.equal(u.L.s, 620); assert.equal(u.L.sh, PP.SHIELD); assert.equal(u.L.top, 2, 'the highest group ever, for the Card Studio');
  assert.ok(u.L.rr[0] > ppRecord({ s: 590 }).rr[0], 'and the highest rank, for its reward');
});

test('a guest nation stops at the top of Vellum: what has no room stays in the Pot', () => {
  const a = ppCashIn({ s: 890, pt: 20, pn: 4 }, { now, guest: true });
  assert.deepEqual([a.d, a.L.s, a.L.pt, a.L.pn], [9, 899, 11, 0]);
  const b = ppCashIn(a.L, { now, guest: true }); assert.deepEqual([b.d, b.L.pt], [0, 11]);
  assert.equal(ppCashIn(a.L, { now }).d, 11, 'once a sign-in is linked, all of it');
  const f = play({ s: 899, fw, pt: 42, pn: 6 }, 'w', { guest: true });
  assert.deepEqual([f.d, f.L.pt, f.pot], [0, 50, { a: 8, t: 50 }], 'full with no room: it waits');
  assert.equal(play(f.L, 'w', { guest: true }).L.pt, 50, 'and never holds more than 50');
});

test('the record: never more than a full Pot; a new season empties it and starts the run and the losses again', () => {
  assert.equal(ppRecord({ pt: 900 }).pt, 50); assert.deepEqual(got({}), { pt: 0, pn: 0, lr: 0, st: 0 }); assert.deepEqual(got({ pt: -4, pn: 'x', lr: null }), { pt: 0, pn: 0, lr: 0, st: 0 });
  const R = ppRoll({ s: 700, ss: 0, st: 5, pt: 30, pn: 5, lr: 0, w: 5 }, 1);
  assert.deepEqual(got(R), { pt: 0, pn: 0, lr: 0, st: 0 }); assert.equal(ppRoll({ s: 700, ss: 0, lr: 4 }, 1).lr, 0);
  assert.equal(ppRoll({ s: 700, ss: 1, pt: 30, pn: 5 }, 1).pt, 30, 'the same season: kept');
  assert.equal(ppPotAdd(ppRecord({ s: 100, pt: 42, pn: 6 })), 8); assert.equal(ppPotAdd(ppRecord({ s: 100, pt: 50, pn: 7 })), 0);
});
