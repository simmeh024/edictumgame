// The Games, round five (game/parts/js/2027-01-05-games-together.js): two allies hosting together, the Underdog medal and
// personal bests, in the packed game with a small region of its own (test/games-world.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY, EVS, G5, ROWS, V, bid, nation, player, same, world } from './games-world.mjs';
import { weekDoc, weekStart } from '../functions/games-settle.js';

const SETTLE = weekStart(V + 1) + 2 * 6e4;
const server = world(ROWS(), SETTLE), open = server.games.open(V);
assert.equal(server.games.put(V, { o: open }), true);
const DOC = { o: open, r: server.games.results(V) }, PATH = weekDoc('cloudspine', V);

test('two allies who named each other host together: strengths added, half the home points each', () => {
  const o = JSON.parse(open);
  assert.deepEqual(o.h.slice(0, 3), ['bob', 'Land of bob', 'bob City'], 'the stronger of the two leads');
  assert.deepEqual(o.c, ['ann', 'Land of ann']);
  const g = G5(server), B = same(g.gamesBids(V).map(b => [b.id, b.s, b.co && b.co.id])), H = g.gamesHost(V);
  assert.deepEqual(B, [['bob', 780, 'ann'], ['cat', 500, null]]);
  assert.deepEqual(['bob', 'ann', 'cat'].map(id => g.gmHomePts(H, id)), [4, 4, 0]);
  /* one name is a question, not an agreement; and an agreement after the week began comes too late */
  for (const rows of [ROWS().map(r => (r.id === 'ann' ? nation('ann', 55, 400, { bids: [bid(380)] }) : r)), ROWS().map(r => (r.id === 'ann' ? nation('ann', 55, 400, { bids: [bid(380, { co: 'bob', ct: weekStart(V) + 1 })] }) : r))]) {
    server.probe().dhaluun.load(rows);
    assert.deepEqual(same(g.gamesBids(V).map(b => [b.id, b.s])), [['cat', 500], ['bob', 400], ['ann', 380]]);
  }
  server.probe().dhaluun.load(ROWS());
});

test('the Underdog medal goes to the team of the smaller half furthest above its size', () => {
  const U = G5(server).gamesResults(V).ud, n = U.n;
  assert.equal(U.top.p.id, 'eve', 'few people, strong figures');
  assert.ok(U.rows.every(r => !r.p.npc && r.size > n / 2));
  assert.ok(!U.rows.some(r => r.p.id === 'bob'), 'the largest nation is not in the running');
  assert.equal(U.rows.at(-1).p.id, 'fay');
  /* nobody above its size: no medal */
  assert.equal(G5(server).g5UdRead(10, [{ p: {}, size: 8, avg: 9 }]).top, null);
});

test('personal bests: the first score is noted, a better one is told and kept with the one it beat', () => {
  const score = { ...DOC }, p = player('eve', SETTLE, { [PATH]: score }, r => (r.id === 'eve' ? { ...r, n: { ...r.n, games: { ...r.n.games, pb: Object.fromEntries(EVS.map((k, i) => [k, i % 2 ? [1, 40] : [299, 41]])) } } } : r));
  p.w.games.put(V, DOC);
  const evs = same(G5(p.w).gamesResults(V).evs), notes = p.claim(), pb = same(p.n.games.pb), up = evs.filter(k => EVS.indexOf(k) % 2);
  assert.ok(up.length && up.length < evs.length, 'some events of the week each way');
  for (const k of up) { assert.equal(pb[k][1], V); assert.equal(pb[k][2], 1); assert.ok(pb[k][0] > 1); }
  for (const k of evs.filter(k => !up.includes(k))) assert.deepEqual(pb[k], [299, 41]);
  assert.ok(notes.some(x => /personal best/.test(x)));
  assert.equal(p.n.games.ud, 1);
  assert.ok(notes.some(x => /Underdog medal/.test(x)));
  /* and the cleaner keeps them, but nothing made up */
  const g = G5(p.w).normGames({ games: { ...p.n.games, pb: { ...pb, sack: [5, 1], chess: ['x', 2], song: [9999, 3] }, bids: [{ e: V + 1, t: 1, s: 5, co: 'bob', ct: 2 }, { e: V - 1, t: 1, s: 5, co: 'bob', ct: 2 }, { e: V + 2, t: 1, s: 5, co: '<b>' }] } });
  assert.equal(g.ud, 1); assert.equal(g.pb.sack, undefined); assert.equal(g.pb.chess, undefined); assert.deepEqual(same(g.pb.song), [300, 3]);
  assert.deepEqual(same(g.bids.map(b => [b.e, b.co])), [[V + 1, 'bob'], [V - 1, null], [V + 2, null]]);
});
