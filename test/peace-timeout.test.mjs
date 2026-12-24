/* Peace offers: one left unanswered for 24 hours takes effect by itself, sooner when the side that owes the answer has
   stopped playing (dormant decay: 16 hours once quiet, 8 neglected, 1 in unrest, none dormant), and after any peace
   neither side may declare war again for 72 hours. Runs the game's own pairWar() and peaceWaitMs() against two records. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const GAME = gameSource();
const H = 3600000;
const constOf = name => { const m = new RegExp('\\b' + name + '=(\\d+)\\*3600000\\b').exec(GAME); assert.ok(m, name); return Number(m[1]) * H; };
const PEACE_AUTO_MS = constOf('PEACE_AUTO_MS'), TRUCE_MS = constOf('TRUCE_MS');

/* the game's own ladder and peaceWaitMs(), run beside pairWar so the wait on an unanswered offer is the game's */
const WAIT_SRC = (() => {
  const i = GAME.indexOf('const PEACE_WAIT_H={'), j = GAME.indexOf('\n', GAME.indexOf('function peaceWaitMs(stage)', i));
  assert.ok(i > 0 && j > i, 'the game declares PEACE_WAIT_H and peaceWaitMs');
  return GAME.slice(i, j);
})();
const WAIT_H = JSON.parse(/const PEACE_WAIT_H=(\{[^}]*\})/.exec(WAIT_SRC)[1].replace(/([a-z]+):/g, '"$1":'));

/* how long the truce holds: Citadel Ares has its own (#844, test/ca-wars-page.test.mjs), the same function */
const TRUCE_SRC = /function truceMs\(a,b,surr\)\{[^\n]*\}/.exec(GAME)[0];

/* a record's stage field stands in for the dormant section's fadeStage, so a test can fade either side */
function pairWarWith(recs, now) {
  const a = GAME.indexOf('function pairWar(a,b){'), b = GAME.indexOf('\n}\n', a);
  assert.ok(a > 0 && b > a, 'the game has pairWar');
  const ctx = vm.createContext({
    TRUCE_MS, PEACE_AUTO_MS, NPC_SET: new Set(['npc-1']), DAY: 24 * H, SURR_TRUCE: 14 * 24 * H, WAR_GOALS: { b: {}, c: {}, r: {} }, wrFellOf: () => null,
    docOf: id => recs[id], wakeFence: () => 0, npcPeaceWait: () => 24 * H, fadeStage: rec => (rec && rec.stage) || 'active',
    Date: { now: () => now }
  });
  vm.runInContext(WAIT_SRC + '\n' + TRUCE_SRC + '\n' + GAME.slice(a, b + 2) + '\nthis.pairWar=pairWar;', ctx);
  return ctx.pairWar;
}
const T0 = Date.UTC(2026, 10, 13, 12);

test('the rule is 24 hours to answer and 72 hours of truce', () => {
  assert.equal(PEACE_AUTO_MS, 24 * H);
  assert.equal(TRUCE_MS, 72 * H);
});

test('the ladder shortens the wait as the answering side fades', () => {
  assert.deepEqual(WAIT_H, { active: 24, quiet: 16, neglect: 8, unrest: 1, dormant: 0 });
  assert.equal(WAIT_H.active * H, PEACE_AUTO_MS, 'a nation still being played waits PEACE_AUTO_MS');
});

test('an offer a faded nation leaves unanswered takes effect sooner', () => {
  const offered = T0 + H;
  for (const [stage, hours] of Object.entries(WAIT_H)) {
    const recs = { a: { wars: { b: { t: T0 } }, peace: { b: offered } }, b: { wars: {}, peace: {}, stage } };
    const ends = offered + hours * H;
    if (hours > 0) {
      const before = pairWarWith(recs, ends - 1)('a', 'b');
      assert.equal(before.war, true, stage + ': still at war a moment before');
      assert.equal(before.ends, ends, stage + ': it says when the offer takes effect');
      assert.equal(before.wait, hours * H, stage + ': and how long they have to answer');
    }
    const w = pairWarWith(recs, ends)('a', 'b');
    assert.equal(w.war, false, stage + ': the peace takes effect after ' + hours + ' hours');
    assert.equal(w.auto, 'a', stage + ': it was a’s offer');
    assert.equal(w.peaceAt, ends);
    assert.equal(w.wait, hours * H);
  }
});

test('it is the side that owes the answer that is given less time', () => {
  /* b offered and then stopped playing; a is still playing, so a has the full 24 hours to answer */
  const offered = T0 + H;
  const recs = { a: { wars: { b: { t: T0 } }, peace: {} }, b: { wars: {}, peace: { a: offered }, stage: 'unrest' } };
  assert.equal(pairWarWith(recs, offered + 2 * H)('a', 'b').war, true, 'an hour of b’s unrest does not end a’s war');
  assert.equal(pairWarWith(recs, offered + PEACE_AUTO_MS - 1)('a', 'b').war, true);
  assert.equal(pairWarWith(recs, offered + PEACE_AUTO_MS)('a', 'b').war, false, 'a’s own 24 hours still run');
});

test('an unanswered offer holds for 24 hours, then the peace takes effect by itself', () => {
  const recs = { a: { wars: { b: { t: T0 } }, peace: { b: T0 + H } }, b: { wars: {}, peace: {} } };
  const offered = T0 + H, ends = offered + PEACE_AUTO_MS;
  let w = pairWarWith(recs, ends - 1)('a', 'b');
  assert.equal(w.war, true, 'still at war a moment before');
  assert.equal(w.offA, true);
  assert.equal(w.offB, false);
  assert.equal(w.ends, ends, 'it says when the offer takes effect');
  w = pairWarWith(recs, ends)('b', 'a');
  assert.equal(w.war, false, 'at peace from 24 hours on, seen from either side');
  assert.equal(w.auto, 'a', 'and it names whose offer it was');
  assert.equal(w.peaceAt, ends);
  assert.equal(w.truceUntil, ends + TRUCE_MS, 'then a truce of 72 hours');
});

test('an answer before then ends the war at once, with the same 72-hour truce', () => {
  const recs = { a: { wars: { b: { t: T0 } }, peace: { b: T0 + H } }, b: { wars: {}, peace: { a: T0 + 2 * H } } };
  const w = pairWarWith(recs, T0 + 3 * H)('a', 'b');
  assert.equal(w.war, false);
  assert.equal(w.auto, undefined, 'answered, not by itself');
  assert.equal(w.peaceAt, T0 + 2 * H);
  assert.equal(w.truceUntil, T0 + 2 * H + TRUCE_MS);
});

test('no offer, no clock: a war without one goes on', () => {
  const recs = { a: { wars: { b: { t: T0 } }, peace: {} }, b: { wars: {}, peace: {} } };
  const w = pairWarWith(recs, T0 + 30 * 24 * H)('a', 'b');
  assert.equal(w.war, true);
  assert.equal(w.ends, 0);
});

test('an old offer from before a newer declaration does not count', () => {
  const recs = { a: { wars: { b: { t: T0 } }, peace: { b: T0 - 100 * H } }, b: { wars: { a: { t: T0 - 200 * H } }, peace: {} } };
  const w = pairWarWith(recs, T0 + 40 * H)('a', 'b');
  assert.equal(w.war, true);
  assert.equal(w.ends, 0);
});

test('war declared again after the truce starts a new war, and an offer in it has its own 24 hours', () => {
  const again = T0 + H + PEACE_AUTO_MS + TRUCE_MS + H;
  const recs = { a: { wars: { b: { t: T0 } }, peace: { b: T0 + H } }, b: { wars: { a: { t: again } }, peace: {} } };
  let w = pairWarWith(recs, again + 10 * H)('a', 'b');
  assert.equal(w.war, true, 'the old offer is older than the new declaration');
  recs.a.peace.b = again + 20 * H;
  w = pairWarWith(recs, again + 20 * H + PEACE_AUTO_MS)('a', 'b');
  assert.equal(w.war, false);
  assert.equal(w.auto, 'a');
});

test('a computer nation is never timed out: its peace is its opponent’s', () => {
  const recs = { a: { wars: { 'npc-1': { t: T0 } }, peace: {} }, 'npc-1': {} };
  const w = pairWarWith(recs, T0 + 10 * 24 * H)('a', 'npc-1');
  assert.equal(w.war, true, 'the computer nation offering terms after a while is still the player’s to accept');
  assert.equal(w.offB, true);
  assert.equal(w.ends, 0);
});

test('every text about the truce follows TRUCE_MS', () => {
  assert.doesNotMatch(GAME, /truce now holds for 12 hours/);
  assert.match(GAME, /A truce now holds for \$\{truceWord\(id\)\}/);
  const w = vm.runInNewContext(`${TRUCE_SRC}\n${/function truceWord\(id,surr\)\{[^\n]*\}/.exec(GAME)[0]}\n[truceWord('b'), truceWord('b', true)]`, { TRUCE_MS, SURR_TRUCE: 14 * 24 * H, myId: () => 'a' });
  assert.deepEqual([...w], ['72 hours', '14 days']);
});

test('the letter about a peace that came by itself names the wait that applied, not a fixed figure', () => {
  assert.doesNotMatch(GAME, /peace offer within 30 hours/);
  assert.doesNotMatch(GAME, /peace offer within 24 hours/);
  assert.match(GAME, /peace offer\$\{inW\}/, 'it uses the wait pairWar returned');
  assert.match(GAME, /const inW=d\.wait\?/, 'and leaves it out when there was no wait at all');
});
