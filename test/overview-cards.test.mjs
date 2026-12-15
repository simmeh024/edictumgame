// The admin Overview's cards (game/parts/js/2026-12-11-overview-cards.js, 11 Dec 2026): every card opens what it counts,
// and the release-train card counts the pull requests merged into main after the live commit, which /version.json names
// (build.py, live_commit). Here: the train's times are the release train's own (scripts/release-train.mjs), what counts
// as held, and the Overview drawing the cards. The cards in a real portal are in test/overview-cards-e2e.mjs.
//   node --test test/overview-cards.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { nextSlot, slotStart, DEFAULT_SLOTS } from '../scripts/release-train.mjs';

const game = gameSource();
const part = readFileSync(new URL('../game/parts/js/2026-12-11-overview-cards.js', import.meta.url), 'utf8');
const line = s => { const i = part.indexOf(s); assert.ok(i >= 0, s); return part.slice(i, part.indexOf('\n', i)); };
const fn = name => { const i = part.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = part.indexOf('{', i);
  for (; k < part.length; k++) { if (part[k] === '{') d++; else if (part[k] === '}' && !--d) break; } return part.slice(i, k + 1); };
const ctx = vm.createContext({});
vm.runInContext(`${line('const AO_REPO=')}\n${fn('aoDay')}\n${fn('aoNextSlot')}\n${fn('aoSlotStart')}\n${fn('aoPr')}\n${fn('aoHeld')}
  this.T={aoNextSlot,aoSlotStart,aoHeld,AO_SLOTS};`, ctx);
const { aoNextSlot, aoSlotStart, aoHeld, AO_SLOTS } = ctx.T;
const LIVE = 'a'.repeat(40), at = iso => Date.parse(iso);

test('the train leaves at the release train\'s own slots', () => {
  assert.deepEqual([...AO_SLOTS], DEFAULT_SLOTS, 'the same hours as scripts/release-train.mjs');
  /* every quarter of an hour for two days, and the edges of each slot */
  const from = at('2026-12-10T00:00:00Z');
  for (let t = from; t < from + 2 * 864e5; t += 15 * 60e3) for (const x of [t - 1, t, t + 1]) {
    assert.equal(aoNextSlot(x), nextSlot(x, DEFAULT_SLOTS), new Date(x).toISOString());
    assert.equal(aoSlotStart(x), slotStart(x, DEFAULT_SLOTS), new Date(x).toISOString());
  }
  assert.equal(aoNextSlot(at('2026-12-11T13:31:00Z')), at('2026-12-11T18:00:00Z'), 'at 13:31 UTC the next is 18:00');
  assert.equal(aoNextSlot(at('2026-12-11T18:00:00Z')), at('2026-12-12T00:00:00Z'), 'at a slot\'s own time, the one after');
  assert.equal(aoNextSlot(at('2026-12-31T23:59:00Z')), at('2027-01-01T00:00:00Z'), 'over the year\'s end');
});

test('held: merged into main after the live commit; the live one and older ones are not', () => {
  const pr = (n, merged, more = {}) => ({ number: n, title: 'PR ' + n, merged_at: merged, merge_commit_sha: String(n).padStart(40, '0'), base: { ref: 'main' },
    html_url: 'https://github.com/simmeh024/edictumgame/pull/' + n, user: { login: 'simmeh024' }, head: { ref: 'b' + n }, labels: [], ...more });
  const live = { c: LIVE, ct: at('2026-12-11T12:05:00Z') };
  const prs = [
    pr(5, '2026-12-11T14:00:00Z', { labels: [{ name: 'Hotfix' }] }),
    pr(4, '2026-12-11T12:05:00Z', { merge_commit_sha: LIVE }),      /* the live commit itself */
    pr(3, '2026-12-11T11:00:00Z'),                                    /* went with it */
    pr(6, '2026-12-11T13:00:00Z'),
    pr(7, null),                                                      /* closed, never merged */
    pr(8, '2026-12-11T13:30:00Z', { base: { ref: 'bug-desk-look' } }), /* merged into another branch */
    pr(9, '2026-12-11T12:05:01Z', { merge_commit_sha: LIVE }),        /* the live commit, a second off: still live */
  ];
  const held = aoHeld(prs, live);
  assert.deepEqual(held.map(p => p.n), [6, 5], 'oldest first');
  assert.deepEqual({ ...held[1], lb: [...held[1].lb] }, { n: 5, ti: 'PR 5', by: 'simmeh024', br: 'b5', at: at('2026-12-11T14:00:00Z'), url: 'https://github.com/simmeh024/edictumgame/pull/5', lb: ['Hotfix'] });
  assert.deepEqual(aoHeld([pr(3, '2026-12-11T11:00:00Z')], live), [], 'nothing waiting');
  assert.equal(aoHeld(prs, null), null, 'no live commit: cannot say');
  assert.equal(aoHeld(prs, { c: LIVE }), null, 'nor without its time');
  assert.equal(aoHeld(null, live), null);
  /* a link only to the repository's own pull requests */
  assert.equal(aoHeld([pr(10, '2026-12-11T15:00:00Z', { html_url: 'javascript:alert(1)' })], live)[0].url, 'https://github.com/simmeh024/edictumgame/pull/10');
});

test('the Overview draws the cards, the train card beside the bug reports', () => {
  assert.match(game, /\$\{v==='admin'\?aoCards\(d\):''\}/, 'adminView draws aoCards');
  const order = ['live', 'hist', 'today', 'week', 'players', 'space', 'reports', 'help', 'bugs', 'train'].map(k => part.indexOf(`{k:'${k}'`));
  assert.ok(order.every((x, i) => x > 0 && (!i || x > order[i - 1])), 'in this order: ' + order);
  assert.match(part, /k:'bugs',kick:'Bugs',row:'desk',v:BGA\.n,l:'new bug reports'/);
  assert.match(part, /k:'train',kick:'Release train',row:'desk',dlg:1,v:H\?H\.length:null,l:'PRs on the train'/);
  assert.match(part, /k:'help',kick:'Help',row:'desk',v:d\.help,l:'help queries to answer'/, 'the words the other suites read');
  /* every card is a way in: a link to a portal page or a button for a dialog, and the click handler knows them all */
  for (const k of ['players', 'live', 'today', 'week', 'reports', 'help', 'bugs']) assert.match(fn('aoGo'), new RegExp(`\\b${k}:'admin-`), k);
  assert.match(fn('aoGo'), /k==='space'\)\{aoSpaceOpen\(\)/);
  assert.match(fn('aoGo'), /k==='hist'\)\{aohOpen\(\)/);
  assert.doesNotMatch(part, /\{k:'nations'/, 'the nations in all are in the Players card now');
  assert.match(fn('aoGo'), /k==='train'\)\{aoTrainOpen\(\)/);
  /* no raw read of the clock that a region's timer would count (test/region-clock.test.mjs) */
  assert.doesNotMatch(part, /[<>]=?\s*Date\.now\(\)|Date\.now\(\)\s*(?:[<>]=?|-)|-\s*Date\.now\(\)/);
});

test('the space dialog lists what the page already read, and reads the space collection no more', () => {
  const c = vm.createContext({});
  vm.runInContext(`${line('const aoWhere=')}\n${fn('aoSpaceRows')}\nthis.R=aoSpaceRows;`, c);
  const rows = c.R({
    a: { reg: 'm', name: 'Aldoria', t: 5, sp: { moon: {} }, col: '#112233' },
    b: { reg: 'm', name: 'Borvia', t: 9, sp: { op: {} }, bt: { v: 1 }, col: 'red;x:1' },
    c: { reg: 'm', name: 'Corvo', t: 7, sp: { mars: {} } },
    d: { reg: 'm', name: 'Homebody', t: 99, pop: 4 },
    e: null,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(rows.map(r => [r.id, r.w.join('+')]))), [['b', 'Moon outpost+The belt'], ['c', 'Mars colony'], ['a', 'Moon colony']], 'newest save first, only nations in space');
  assert.equal(rows[0].c, '', 'a colour that is not a hex colour is left out');
  assert.equal(rows[2].c, '#112233');
  assert.equal(c.R(undefined).length, 0, 'nothing read yet: no rows');
  assert.match(fn('aoSpaceOpen'), /aoSpaceRows\(S\.worldAll\)/);
  assert.doesNotMatch(part, /collection\('space'\)/, 'the space feed keeps its one listener and one read (test/space-feed.test.mjs)');
});

test('/version.json names the commit it was built from', () => {
  const py = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
  assert.match(py, /def live_commit\(\):/);
  assert.match(py, /\['git', 'log', '-1', '--format=%H %ct'\]/);
  assert.match(py, /json\.dumps\(dict\(\{'b': build\}, \*\*live_commit\(\)\)\)/, 'b stays, c and ct beside it');
  assert.match(part, /AOT\.live=v&&\/\^\[0-9a-f\]\{40\}\$\/\.test\(String\(v\.c\|\|''\)\)&&Number\(v\.ct\)>0/);
});
