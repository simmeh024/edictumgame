// Lapis joins the ladder (docs/par-pari.md › Lapis joins the ladder): the eighth group, between Marble and Gold, since
// 24 December 2026. A ladder record of before it is carried over once: 1,500 Seals or more get 300 more, so Gold stays
// Gold and Porphyry Porphyry, and the groups noted by number move with them; ranks kept as a list of three seasons are
// read three higher from Gold III on; the staff's counters keep their groups. The server reads no ladder record any other
// way. Its rewards are still to come: the page says so, everywhere a rank tells what it gives. No Firebase and no browser:
// the carry-over on a database is in test/par-pari-ops.test.mjs, the pictures in test/par-pari-rankups-e2e.mjs.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { PP, PP_TOP, PP_GROUPS, PP_GROUP_NAME, ppGroupSeals, PP_RUNGS, PP_CLUB_RUNGS, PP_CRATES, ppLapisUp, ppGroup, ppRecord, ppRungs, ppRung, ppStatGroups, ppDayStat, ppRoll, ppSettle } = P;

test('eight groups: Lapis from 1,500 Seals, Gold from 1,800, Porphyry from 2,100', () => {
  assert.deepEqual([...PP_GROUPS], ['paper', 'parchment', 'vellum', 'bronze', 'marble', 'lapis', 'gold', 'porphyry']); assert.equal(PP_TOP, 7);
  assert.equal(PP_GROUP_NAME.lapis, 'Lapis'); assert.equal(ppGroupSeals(0), 300, 'a group of the preseason, when it came');
  assert.deepEqual([1499, 1500, 1600, 1700, 1799, 1800, 2099, 2100].map(s => ppGroup(s).name), ['Marble I', 'Lapis III', 'Lapis II', 'Lapis I', 'Lapis I', 'Gold III', 'Gold I', 'Porphyry']);
  assert.equal(ppRoll({ gv: 1, s: 1550, ss: 0 }, 1).s, 2 * ppGroupSeals(1), 'a season later it starts in Vellum, as Marble and Gold do');
});

test('a record of before Lapis keeps its rank: 300 Seals more from 1,500 up, whatever division it stood in', () => {
  /* the names on the ladder of seven, by its own rule */
  const OLD = ['Paper', 'Parchment', 'Vellum', 'Bronze', 'Marble', 'Gold', 'Porphyry'], old = s => { const g = Math.min(6, Math.floor(s / 300)); return g === 6 ? 'Porphyry' : `${OLD[g]} ${['III', 'II', 'I'][Math.floor(s % 300 / 100)]}`; };
  for (const s of [0, 99, 100, 640, 1199, 1200, 1499, 1500, 1599, 1600, 1799, 1800, 1810, 2400, 3111]) {
    const o = ppLapisUp({ s, hi: s, g: Math.min(6, Math.floor(s / 300)), top: Math.min(6, Math.floor(s / 300)) });
    assert.equal(ppGroup(o.s).name, old(s), s + ' Seals'); assert.equal(o.s, s >= 1500 ? s + 300 : s); assert.equal(o.g, ppGroup(o.s).g); assert.equal(o.top, o.g);
    assert.equal(P.ppToNext(o.s), old(s) === 'Porphyry' ? 0 : 100 - s % 100, 'and as far from the next');
  }
});

test('once only, nothing else touched, and what is no record given back as it is', () => {
  const L = { s: 1700, hi: 1750, g: 5, top: 5, c1: 5, ss: 0, w: 9, rr: [17, 0, 0], rc: [15, 0, 0], cd: { x: 'foil' }, ls: { k: 0, g: 6, s: 1820, w: 3, l: 1, d: 0 } }, was = JSON.stringify(L), up = ppLapisUp(L);
  assert.equal(JSON.stringify(L), was, 'the record given is not changed');
  assert.deepEqual(up, { ...L, gv: 1, s: 2000, hi: 2050, g: 6, top: 6, c1: 6, ls: { ...L.ls, g: 7, s: 2120 } }); assert.equal(ppLapisUp(up), up, 'never twice');
  assert.deepEqual(ppLapisUp({ s: 900 }), { s: 900, gv: 1 }, 'no field made up'); for (const x of [null, undefined, 'x', 5]) assert.equal(ppLapisUp(x), x); const a = []; assert.equal(ppLapisUp(a), a);
  /* read, and written by a match: marked, so the next read adds nothing */
  const R = ppRecord(up); assert.equal(R.gv, 1); assert.equal(ppLapisUp(R).s, 2000); assert.deepEqual(R.rr, [20, 0, 0, 0], 'the preseason’s as kept'); assert.deepEqual(R.rc, [18, 0, 0, 0]);
  const m = ppSettle(ppLapisUp({ s: 1510, hi: 1510, top: 5, w: 3 }), { role: 'a', res: 'l', opp: 1810, foe: 'u', fnm: 'X', c: [], now: PP.START + 86400000 }); assert.equal(m.L.gv, 1); assert.ok(m.L.s < 1810 && m.L.s > 1700);
  assert.equal(ppRecord({}).gv, 1, 'a new nation begins on the ladder of eight');
});

test('the ranks by the length of the list: three seasons are from before Lapis, four are from now', () => {
  assert.deepEqual(ppRungs([14, 15, 18]), [14, 18, 21, 0]); assert.deepEqual(ppRungs([14, 15, 18, 0]), [14, 15, 18, 0]);
  assert.deepEqual(ppRungs(ppRungs([17, 0, 0])), [20, 0, 0, 0], 'read twice is read once'); assert.deepEqual(ppRungs([99]), [21, 0, 0, 0]); assert.deepEqual(ppRungs(null), [0, 0, 0, 0]);
  for (const s of [0, 700, 1499, 1500, 1700, 1800]) assert.equal(ppRungs([Math.min(18, Math.floor(s / 100)), 0, 0])[0], ppRung(ppLapisUp({ s }).s), 'the same rank as its Seals: ' + s);
  /* the game reads a save in the same way */
  const js = read('game/parts/js/2026-12-26-par-pari-rankups.js'), pr = new Function('PRU_SEASONS', 'PRU_TOP', js.match(/\nconst pruRanks=[^\n]*/)[0] + ';return pruRanks;')([1, 1, 1], 21);
  for (const v of [[14, 15, 18], [17, 0, 0], [16, 0, 0, 0], [21, 3, 0, 0], [99, 99, 99, 0], [], null, ['x', -3, 2.7]]) assert.deepEqual(pr(v), ppRungs(v), JSON.stringify(v));
});

test('the staff’s counters: days counted by the old numbers and by the groups’ names add up to the groups of now', () => {
  assert.deepEqual(ppStatGroups({ g: { 0: 4, 4: 2, 5: 3, 6: 1 } }), { 0: 4, 4: 2, 6: 3, 7: 1 }, 'a day of before'); assert.deepEqual(ppStatGroups({ gk: { lapis: 2, gold: 1 }, g: { 5: 3 } }), { 5: 2, 6: 4 }, 'the day it came'); assert.deepEqual(ppStatGroups({}), {}); assert.deepEqual(ppStatGroups(null), {});
  assert.match(read('functions/parpari.js'), /g: ppStatGroups\(per\[d\]\)/); assert.equal(typeof ppDayStat, 'function');
});

test('the server reads every ladder record through the carry-over', () => {
  const raw = /pp(?:Record|Roll|Today|Honours|Settle)\(\s*(?:[\w.]+\s*&&\s*)?[\w.]+(?:\.exists\s*\?\s*[\w.]+)?\.data\(\)/;
  for (const f of ['functions/parpari.js', 'functions/civic.js', 'functions/shop.js']) { const s = read(f), hit = s.split('\n').findIndex(l => raw.test(l)); assert.equal(hit, -1, `${f}:${hit + 1} reads a ladder record as it was kept: ladderOf or ppLapisUp first`); }
  const srv = read('functions/parpari.js');
  assert.match(srv, /const ladderOf = s => s && s\.exists \? ppLapisUp\(s\.data\(\)\) : \{\};/); assert.match(srv, /export async function parPariOp\(db, who, d\) \{ await lapisCarry\(db\); return OPS/);
  assert.match(read('functions/civic.js'), /ppRecord\(L && L\.exists \? ppLapisUp\(L\.data\(\)\) : \{\}\)/); assert.equal(read('functions/shop.js').split('ppRecord(ppLapisUp(').length - 1, 2);
});

test('its rewards: a crate in Season I and one in Season II, a reward at each of its ranks, the Club’s beside them, pieces for the Card Studio', () => {
  const L = PP_GROUPS.indexOf('lapis'), ranks = [0, 1, 2].map(i => L * PP.DIVS + i); assert.deepEqual(ranks, [15, 16, 17]);
  const crate = PP_CRATES.find(c => c.g === L), at = k => ranks.map(r => PP_RUNGS[k].at.find(x => x.r === r));
  assert.equal(crate.n, 'The Sea Battle'); assert.deepEqual([...crate.ids], ['sh-ram', 'c-trident', 'e-trident', 'p-warships', 'tb-rollwater', 't-admiral']); assert.equal(P.ppUnlocksAt(L).length, 9);
  assert.deepEqual(at(0).map(x => [...x.ids]), [['p-dolphins'], ['px-bathtiles'], ['te-bathfloor']]);
  assert.deepEqual(at(1).map(x => x && [...x.ids]), [undefined, ['te-flood'], ['pi-lapis']], 'its first rank gives the crate');
  assert.deepEqual(at(2).map(x => [...x.ids]), [['te-moonlit', 'c-wrestlers', 'e-wrestlers', 't-unbeaten'], ['po-moons'], ['pw-gamesdial']]); assert.equal(at(2)[0].cr, 'The Full Moon');
  assert.deepEqual(PP_CLUB_RUNGS.map(S => ranks.map(r => S.at[r - 1].join())), [['fp-vexillum', 'po-swords', 'lm-armourer'], ['fp-coffers', 'po-goldvine', 'lm-peacock'], ['fp-pediment', 'po-palmettes', 'lm-wingedpost']]);
  const page = read('game/lazy/parpari.js'), room = read('game/lazy/ppclub.js');
  for (const s of [page, room]) assert.doesNotMatch(s, /still being made|new on the ladder/, 'nothing says a reward is still to come');
  /* a line for every free piece on the page, and a chest of lapis */
  for (const id of [...crate.ids, ...[0, 1, 2].flatMap(k => at(k)).flatMap(x => x ? [...x.ids] : [])]) if (id !== 'te-flood') assert.match(page, new RegExp(`'${id}':'[^']{12,}'`), id);
  assert.match(page, /marble: 4, lapis: 7, gold: 5, porphyry: 6 \}/);
  /* a Club list of before Lapis with Gold in it has nothing of Lapis' yet; one below Gold, or of now, lacks nothing */
  for (const [v, old] of [[[15, 0, 0], true], [[0, 16, 0], true], [[14, 14, 0], false], [[21, 0, 0, 0], false], [undefined, false], [null, false]]) assert.equal(P.ppClubOld(v), old, String(v));
  /* its colours, wherever a group has some */
  const css = read('game/parts/css/2026-12-20-par-pari.css'); for (const k of PP_GROUPS.slice(2)) { assert.ok(css.includes(`.prp-g-${k}{`), k); assert.ok(css.includes(`.prp-opt-g.prp-g-${k}{`), k); }
  assert.match(page, /lapis: '#2c56b4'/);
});
