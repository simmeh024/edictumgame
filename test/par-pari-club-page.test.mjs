// Par Pari's Club rewards in the game (docs/par-pari.md › Club rewards at every rank-up), read from the source: the lists
// the server and the game each keep are the same, piece by piece and season by season; every piece of the Shop's kinds has
// a name of its own; the words on the pages promise what the rules give; and every gold button that leads to the Club has
// the price in the same lines. The pages themselves: test/par-pari-club-e2e.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PP_CLUB_RUNGS, PP_WINS } from '../functions/parpari-core.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const PART = read('game/parts/js/2026-12-30-par-pari-club.js'), ROOM = read('game/lazy/ppclub.js'), CORE = read('game/lazy/ppcore.js');
const SETS = new Function(PART.slice(PART.indexOf('const PCL_SETS='), PART.indexOf('const PCL_KIND=')) + 'return PCL_SETS;')();

test('the game’s list is the server’s: the same pieces at the same ranks in the same seasons, each with a name', () => {
  assert.deepEqual(SETS.map(x => x[0]), PP_CLUB_RUNGS.map(S => S.n));
  SETS.forEach(([, s], k) => {
    const ranks = s.split('|').map(x => x ? x.split('+').map(y => y.split('=')) : []);
    assert.deepEqual(ranks.map(r => r.map(y => y[0])), PP_CLUB_RUNGS[k].at.map(r => [...r]), PP_CLUB_RUNGS[k].n);
    for (const r of ranks) if (r.length) assert.ok(r[r.length - 1][1], 'a name: ' + r.join());
  });
  for (const [a, n] of Object.entries(PP_WINS)) assert.ok(PART.includes(`pa-${a}=${n}`), a);
  assert.ok(CORE.includes('PP_CLUB_RUNGS') && CORE.includes('sphinx: \'The Sphinx\''), 'node tools/pp-lazy.mjs after a change to the core');
});

test('what the room says is what the rules do: looks only, kept after leaving, the free days open none, a season closes', () => {
  for (const t of ['Looks only. Club rewards give no Seals, no better cards and no extra matches.', 'unlocks at once, and stays yours when you leave', 'show the Club, and do not unlock these', 'can no longer be unlocked', 'Cancel any time', 'Leave Club rewards out of my rank-ups'])
    assert.ok(ROOM.includes(t), t);
  assert.ok(!/hurry|last chance|don.t miss|only today|running out/i.test(ROOM), 'nobody is rushed');
});

test('nothing moves for a player who asked for less motion, and nothing outside the game is loaded', () => {
  assert.match(ROOM, /prefers-reduced-motion:reduce/); assert.match(ROOM, /data-motion="reduce"/);
  for (const s of [ROOM, read('game/lazy/pcart.js'), PART]) assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(s));
});

test('the three pieces of headwear have a number of their own, in the portraits and in the office', () => {
  const src = readFileSync(new URL('../game/parts/js/2026-12-30-par-pari-club.js', import.meta.url), 'utf8'), at = +(src.match(/const PCL_HAT=(\d+)/) || [])[1];
  const core = JSON.parse(readFileSync(new URL('../src/office/leader-core.json', import.meta.url), 'utf8'));
  /* the numbers are in players' portraits since 24 December 2026, so they stay; a later pack's hat goes on after them (the Stained Glass
     Pack's halo is 49), and each of the three keeps its own picture from above (scripts/office-leader-pieces.mjs names it by its number) */
  assert.equal(at, 46); assert.ok(core.w.length >= at + 3);
  for (let i = at; i < at + 3; i++) assert.ok(core.w[i].includes('olp9' + i), 'headwear ' + i + ' is the Club’s own');
});
