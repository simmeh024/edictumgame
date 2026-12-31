// The Games settled once by the server (functions/games-settle.js; game/parts/js/2027-01-05-games-settled.js). Everything
// runs in the packed game the server itself loads (test/games-world.mjs): one world is the server's, another a player's
// page later on, with other nations in it, which must show what the server settled.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY, G5, ROWS, V, nation, bid, names, player, same, stats, world } from './games-world.mjs';
import { GAMES_EPOCH, GAMES_V5, weekDoc, weekOf, weekStart } from '../functions/games-settle.js';

const SETTLE = weekStart(V + 1) + 2 * 6e4;
const server = world(ROWS(), SETTLE), open = server.games.open(V);
assert.equal(server.games.put(V, { o: open }), true);
const results = server.games.results(V), DOC = { o: open, r: results };

test('the server and the game count the same weeks', () => {
  const GS = server.probe().GS;
  assert.equal(GS.GAMES_V5, GAMES_V5);
  for (const t of [GAMES_EPOCH, SETTLE, weekStart(60) - 1]) assert.equal(GS.edOf(t), weekOf(t));
  assert.equal(GS.edStart(V), weekStart(V));
  assert.equal(new Date(weekStart(V)).toISOString(), '2027-01-11T00:00:00.000Z');
});

test('a page shows the week as it was settled, whatever has changed since', () => {
  /* a week later: the hosts and the winner have left, the others have other figures, and a stranger bids for the past */
  const rows = ROWS().filter(r => !['bob', 'eve'].includes(r.id)).map(r => ({ ...r, n: { ...r.n, s: stats(10) } })).concat(nation('gus', 95, 5000, { bids: [bid(9000)] }));
  const page = world(rows, SETTLE + 3 * DAY), live = same(names(G5(page).gamesResults(V).res.national));
  assert.equal(page.games.put(V, DOC), true);
  const S = G5(server).gamesResults(V), R = G5(page).gamesResults(V);
  assert.ok(R.settled);
  assert.notDeepEqual(live, names(S.res.national), 'worked out again, the week would have moved');
  assert.deepEqual(same(R.evs), same(S.evs));
  for (const ev of S.evs) assert.deepEqual(same(R.res[ev].map(r => [r.p.id, r.p.n.name, r.v, r.b, r.d, !!r.p.npc])), same(S.res[ev].map(r => [r.p.id, r.p.n.name, r.v, r.b, r.d, !!r.p.npc])), ev);
  assert.equal(R.host.n.name, 'Land of bob');
  assert.equal(R.host.n.capital, 'bob City');
  assert.equal(R.host.co.n.name, 'Land of ann');
  assert.equal(R.nov.k, S.nov.k);
  assert.deepEqual(names(R.nov.rows), names(S.nov.rows));
  assert.equal(R.ud.top.p.id, S.ud.top.p.id);
  assert.equal(G5(page).gamesResults(V), R, 'read once while nothing changes');
});

test('a week that cannot be read is not taken in', () => {
  const GS = server.probe().GS;
  for (const d of [null, {}, { o: 'x' }, { o: '{"h":["a"],"ev":["sack race"]}' }, { o: '{"h":[],"ev":["chess"]}' }]) assert.equal(GS.put(V + 5, d), false);
});

const PATH = weekDoc('cloudspine', V), tick = () => new Promise(r => setTimeout(r, 5));

test('nothing is claimed before the server has settled the week, and everything once it has', async () => {
  const docs = {}, p = player('ann', SETTLE, docs), GS = p.w.probe().GS;
  assert.deepEqual(p.claim(), []);
  assert.deepEqual(same(p.n.games.cl), []);
  assert.ok(GS.wait(V, 'r', SETTLE));
  await tick();
  assert.ok(p.asked.includes(PATH));
  assert.equal(p.asked.filter(x => x === PATH).length, 1, 'asked once a minute at most');
  docs[PATH] = DOC; GS.state().at.clear(); GS.wait(V, 'r', SETTLE); await tick();
  assert.equal(GS.wait(V, 'r', SETTLE), false);
  const happy = p.n.s.happy, notes = p.claim();
  assert.ok(notes.some(x => /Land of bob and Land of ann will host .* together, and half your stake was returned/.test(x)), notes.join(' | '));
  assert.ok(Object.values(p.n.stock).some(v => v > 0), 'half the stake is back');
  assert.ok(p.n.s.happy > happy);
  assert.deepEqual([same(p.n.games.ref), same(p.n.games.hc), same(p.n.games.cl)], [[V], [V], [V]]);
  assert.equal(Object.keys(p.n.games.pb).length, 6, 'the first week notes a best in every event');
  assert.deepEqual(p.claim(), [], 'once');
});

test('a page opened days into the week hears first whether its host was settled', async () => {
  const at = weekStart(V) + 3 * DAY, docs = { [PATH]: { o: open.replace('Land of ann', 'Ann as she was') } }, p = player('bob', at, docs), GS = p.w.probe().GS;
  assert.ok(GS.wait(V, 'o', at), 'nothing is worked out before the first answer');
  assert.deepEqual(p.claim(), []);
  await tick();
  assert.equal(GS.wait(V, 'o', at), false);
  assert.ok(p.claim().some(x => /half your stake/.test(x)));
  assert.equal(p.w.games.open(V).length > 0, true);
  /* no answer at all: half a minute, and the page goes on by itself */
  const q = player('cat', at, {}); q.G.S.db = { doc: () => ({ get: () => new Promise(() => {}) }) };
  const W = q.w.probe().GS.wait;
  assert.deepEqual([W(V, 'o', at), W(V, 'o', at + 29e3), W(V, 'o', at + 31e3)], [true, true, false]);
});

test('without an answer for a day the page works the week out itself', async () => {
  const p = player('cat', weekStart(V + 1) + DAY + 1, {});
  assert.deepEqual(p.claim(), []);
  await tick();
  const notes = p.claim();
  assert.ok(notes.some(x => /Your bid to host .* lost/.test(x)));
  assert.deepEqual(same(p.n.games.cl), [V]);
});
