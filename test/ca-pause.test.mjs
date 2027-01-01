import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAUSE_HOURS_MAX, pauseBorn, pauseClock, pauseLeft, pauseMove, pauseNew, pauseOk, pauseOn, pauseSet, pausesOf, spansJoin } from '../functions/ca-pause-core.js';

const H = 3600000, T = Date.UTC(2027, 0, 16, 18), P = pauseNew('pz01', 12, T, 'live');

test('a pause runs on the real calendar, in every region alike', () => {
  assert.deepEqual(P, { i: 'pz01', a: T, x: T + 12 * H, w: 'live' });
  const all = pausesOf({ pz: { forbidden: P, orient: { ...P, x: T + 24 * H } } });
  for (const r of ['forbidden', 'orient']) { assert.equal(pauseOn(all, r, T - 1), null); assert.ok(pauseOn(all, r, T)); assert.ok(pauseOn(all, r, T + 12 * H - 1)); }
  assert.equal(pauseOn(all, 'forbidden', T + 12 * H), null); assert.ok(pauseOn(all, 'orient', T + 12 * H));
  assert.equal(pauseLeft(all, 'forbidden', T + 2 * H), 10 * H); assert.equal(pauseLeft(all, 'forbidden', T + 13 * H), 0); assert.equal(pauseOn(all, 'nowhere', T), null);
});
test('whatever the document holds, a region has a pause or none', () => {
  for (const d of [null, undefined, {}, { pz: null }, { pz: [] }, { pz: 'x' }, { pz: { orient: null } }, { pz: { orient: { ...P, x: P.a - 1 } } }, { pz: { orient: { ...P, w: 'constructor' } } }, { pz: { 'A b': P } }, { pz: { orient: { ...P, i: '' } } }]) assert.deepEqual(pausesOf(d), {});
  assert.equal(pauseOn(pausesOf({ pz: { orient: P } }), 'constructor', T), null); assert.equal(pauseOk({ ...P, a: NaN }), null);
});
test('asked for in whole hours, thirty days at most; ended sooner or later while it holds', () => {
  for (const h of [0, -1, 1.5, NaN, '4', PAUSE_HOURS_MAX + 1]) assert.equal(pauseNew('pz02', h, T, 'admin'), null);
  assert.ok(pauseNew('pz02', PAUSE_HOURS_MAX, T, 'admin'));
  assert.equal(pauseSet(P, 0, T + H).x, T + H); assert.equal(pauseSet(P, 20, T + H).x, T + 21 * H); assert.equal(pauseSet(P, PAUSE_HOURS_MAX, T + H), null);
  assert.equal(pauseSet(P, 1, T - 1), null); assert.equal(pauseSet(P, 1, T + 12 * H), null); assert.equal(pauseSet(null, 1, T), null);
});
test('a clock moves by the pause once, and by the difference when its end moves', () => {
  const one = pauseMove(undefined, P, T - 5 * H); assert.equal(one.by, 12 * H);
  assert.equal(pauseMove(one.pu, P, T - 5 * H).by, 0, 'the same pause again');
  const cut = pauseMove(one.pu, pauseSet(P, 0, T + 3 * H)); assert.equal(cut.by, -9 * H);
  const longer = pauseMove(cut.pu, { ...P, x: T + 30 * H }); assert.equal(one.by + cut.by + longer.by, 30 * H);
  const next = pauseMove(longer.pu, pauseNew('pz03', 2, T + 100 * H, 'admin')); assert.equal(next.by, 2 * H, 'another pause counts in full');
});
test('a clock that begins in a pause waits for what is left of it', () => {
  const b = pauseBorn(P, T + 4 * H); assert.equal(b.by, 8 * H); assert.equal(pauseMove(b.pu, P).by, 0);
  assert.equal(pauseMove(b.pu, pauseSet(P, 0, T + 5 * H)).by, -7 * H); assert.deepEqual(pauseBorn(null, T), { by: 0, pu: null });
  assert.equal(pauseMove(undefined, P, T + 4 * H).by, 8 * H);
});
test('a march stands where it was from the start of a pause to its end, and then goes on', () => {
  /* four legs of an hour; the pause begins half-way the second */
  const at = [0, 1, 2, 3, 4].map(i => T - 1.5 * H + i * H), share = (at, t) => Math.max(0, Math.min(1, (t - at[0]) / (at[4] - at[0]))), M = pauseMove(undefined, P, at[0]), on = at.map(t => t + M.by);
  const was = share(at, T);
  for (const t of [T, T + H, T + 12 * H - 1]) assert.equal(share(on, pauseClock(M.pu, t)), was);
  assert.equal(share(on, pauseClock(M.pu, T + 12 * H)), was); assert.equal(share(on, pauseClock(M.pu, T + 13 * H)), share(at, T + H)); assert.equal(on[4], at[4] + 12 * H);
  /* cut short after three hours it goes on from there, no hex lost and none won */
  const C = pauseMove(M.pu, pauseSet(P, 0, T + 3 * H)), cut = on.map(t => t + C.by); assert.equal(share(cut, pauseClock(C.pu, T + 3 * H)), was); assert.equal(cut[4], at[4] + 3 * H);
});
test('spans that overlap count once', () => {
  assert.deepEqual(spansJoin([{ a: 10, x: 20 }, { a: 1, x: 3 }, { a: 15, x: 17 }, { a: 20, x: 25 }, { a: 30, x: 30 }, null]), [{ a: 1, x: 3 }, { a: 10, x: 25 }]); assert.deepEqual(spansJoin([]), []);
});
