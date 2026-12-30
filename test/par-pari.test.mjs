// Par Pari's rules (functions/parpari-core.js, docs/par-pari.md), the game's copy of them (game/lazy/ppcore.js) and the
// server's wiring. The ops themselves run against the emulators in test/par-pari-ops.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/parpari-core.js';
import { current, OUT } from '../tools/pp-lazy.mjs';
import { gameSource } from '../game/source.mjs';

const { PP, ppHand, ppCard, ppResolve, ppGroup, ppSettle, ppAuto, ppPicks, ppCanMeet, ppRng, ppVal, ppTake, ppToday, ppTickets, ppToNext, ppGain, ppLoss } = P;
const DAY = 86400000, T0 = PP.START + 3 * DAY;

test('the game runs the very same rules: game/lazy/ppcore.js is current', () => {
  assert.equal(readFileSync(new URL('../' + OUT, import.meta.url), 'utf8'), current(), 'run: node tools/pp-lazy.mjs');
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(readFileSync(new URL('../' + OUT, import.meta.url), 'utf8'), ctx);
  const G = ctx.window.EdictumLazy.ppcore({});
  for (let w = 0; w < 60; w++) assert.deepEqual([...G.ppHand(w)], ppHand(w), 'week ' + w);
  assert.equal(G.ppGroup(905).name, 'Bronze III');
});

test('the deck: twenty stats, two faces each, named and coloured by what winning means', () => {
  assert.equal(P.PP_STATS.length, 20);
  const src = gameSource(), keys = /const STAT_KEYS = \[([^\]]+)\]/.exec(src)[1].replace(/'/g, '').split(',');
  assert.deepEqual([...P.PP_STATS], keys, 'the game’s STAT_KEYS, in order');
  for (const s of P.PP_STATS) {
    const g = new RegExp(`\\b${s}:\\{n:'[^']+',r:'([^']+)',g:(-?\\d)\\}`).exec(src);
    assert.ok(g, s + ' in STATS');
    assert.equal(P.PP_MOST[s], g[1], 'the Most face is the game’s ranking title for ' + s);
    assert.equal(P.PP_G[s], +g[2], 'which way ' + s + ' is good');
    assert.ok(P.PP_LEAST[s] && P.PP_LEAST[s] !== P.PP_MOST[s]);
  }
  assert.deepEqual(ppCard('wealth+'), { id: 'wealth+', s: 'wealth', up: true, t: 'Richest Citizens', n: 'Prosperity', kind: 'good' });
  assert.equal(ppCard('wealth-').kind, 'bad');
  assert.equal(ppCard('corrupt+').kind, 'bad');
  assert.equal(ppCard('corrupt-').t, 'Cleanest Governments');
  assert.equal(ppCard('corrupt-').kind, 'good');
  assert.equal(ppCard('relig-').kind, 'stance');
  for (const bad of ['wealth', 'wealth*', 'nope+', '', null, 'constructor+']) assert.equal(ppCard(bad), null, String(bad));
});

test('the week’s hand: the same everywhere, five stats, at least one gold, one or two red, at least one purple', () => {
  const seen = new Set();
  for (let w = 0; w < 520; w++) {
    const h = ppHand(w), k = h.map(id => ppCard(id).kind), stats = h.map(id => ppCard(id).s);
    assert.equal(h.length, PP.HAND);
    assert.equal(new Set(stats).size, PP.HAND, 'five different stats, week ' + w);
    assert.ok(k.includes('good') && k.includes('stance'), 'week ' + w);
    const bad = k.filter(x => x === 'bad').length;
    assert.ok(bad >= 1 && bad <= 2, 'week ' + w);
    assert.deepEqual(ppHand(w), h, 'the same hand every time');
    seen.add(h.join());
  }
  assert.ok(seen.size > 500, 'hands differ from week to week');
});

test('time: weeks from Monday 14 December 2026, the preseason to 28 January 2027, then a season a month, UTC days', () => {
  assert.equal(new Date(PP.START).toISOString(), '2026-12-14T00:00:00.000Z');
  assert.equal(new Date(PP.START).getUTCDay(), 1, 'a Monday');
  assert.equal(new Date(PP.S1).toISOString(), '2027-01-28T00:00:00.000Z');
  assert.ok(PP.START <= Date.UTC(2026, 11, 20), 'open as soon as it is live');
  assert.equal(P.ppWeek(PP.START - 1), -1);
  assert.equal(P.ppWeek(PP.START), 0);
  assert.equal(P.ppWeek(PP.START + 7 * DAY), 1);
  assert.equal(P.ppOpen(PP.START - 1), false); assert.equal(P.ppOpen(PP.START), true);
  assert.equal(P.ppSeason(Date.UTC(2026, 11, 20)), 0, 'the preseason');
  assert.equal(P.ppSeason(PP.S1 - 1), 0);
  assert.equal(P.ppSeason(PP.S1), 1);
  assert.equal(P.ppSeason(Date.UTC(2027, 1, 28) - 1), 1);
  assert.equal(P.ppSeason(Date.UTC(2027, 1, 28)), 2, 'Season II on 28 February');
  assert.equal(P.ppSeason(Date.UTC(2027, 11, 28)), 12);
  assert.equal(P.ppSeason(Date.UTC(2028, 0, 28)), 13, 'over the year');
  assert.equal(P.ppSeasonStart(0), PP.START); assert.equal(P.ppSeasonEnd(0), PP.S1);
  assert.equal(new Date(P.ppSeasonEnd(1)).toISOString(), '2027-02-28T00:00:00.000Z');
  for (let k = 1; k < 40; k++) {
    const a = P.ppSeasonStart(k), b = P.ppSeasonEnd(k);
    assert.equal(P.ppSeason(a), k); assert.equal(P.ppSeason(b - 1), k); assert.equal(new Date(a).getUTCDate(), 28);
    assert.ok(b - a >= 28 * DAY && b - a <= 31 * DAY, 'a month');
  }
});

test('a new season: Paper and Parchment start in Paper, Vellum and Bronze in Parchment, the rest in Vellum; the counts start again', () => {
  const place = s => P.ppGroup(P.ppPlace(s, 0), 1).name;
  assert.equal(place(0), 'Paper III'); assert.equal(place(299), 'Paper III'); assert.equal(place(599), 'Paper III');
  assert.equal(place(600), 'Parchment III'); assert.equal(place(1199), 'Parchment III');
  assert.equal(place(1200), 'Vellum III'); assert.equal(place(1999), 'Vellum III'); assert.equal(place(5000), 'Vellum III');
  assert.deepEqual(Object.values(P.PP_PLACE).filter((v, i, a) => a.indexOf(v) === i), ['paper', 'parchment', 'vellum'], 'only the three bottom groups');
  const R = P.ppRoll({ s: 1500, w: 9, l: 3, d: 1, st: 4, sh: 2, hi: 1600, ss: 0, at: 5, dd: 7, dn: 2, mt: ['x'] }, 1);
  assert.deepEqual({ s: R.s, w: R.w, l: R.l, d: R.d, st: R.st, sh: R.sh, hi: R.hi, ss: R.ss }, { s: 900, w: 0, l: 0, d: 0, st: 0, sh: 0, hi: 900, ss: 1 }, 'Vellum III of Season I');
  assert.deepEqual(R.ls, { k: 0, g: 5, s: 1500, w: 9, l: 3, d: 1 }, 'how the last season ended');
  assert.equal(R.at, 5); assert.deepEqual(R.mt, ['x'], 'the day is the day');
  assert.deepEqual(P.ppRoll(R, 1), P.ppRecord(R), 'once a season');
  assert.equal(P.ppRoll({ s: 1500, w: 1, ss: 0 }, 3).s, 0, 'a nation that sits seasons out slides down: Vellum, Parchment, Paper');
  assert.equal(P.ppRoll({ s: 1200, w: 1, ss: 1 }, 2).s, 450);
  assert.equal(P.ppRoll({}, 4).s, 0); assert.equal(P.ppRoll({}, 4).ls, null, 'a new nation has no last season');
  assert.deepEqual(P.ppRoll({ s: 300, ss: 1, ls: { k: 0, g: 4, s: 1300, w: 5, l: 1, d: 0 } }, 2).ls, { k: 0, g: 4, s: 1300, w: 5, l: 1, d: 0 }, 'a season not played keeps the last one played');
  assert.deepEqual(P.ppRecord({ ls: { k: 'x', g: 99 } }).ls, { k: 0, g: P.PP_TOP, s: 0, w: 0, l: 0, d: 0 });
});

test('a card goes to the better number, Most or Least; equal numbers to nobody', () => {
  assert.equal(ppTake('wealth+', 70, 60), 'a');
  assert.equal(ppTake('wealth-', 70, 60), 'b');
  assert.equal(ppTake('crime+', 10, 20), 'b');
  assert.equal(ppTake('crime-', 10, 20), 'a');
  assert.equal(ppTake('happy+', 50, 50), '');
  assert.equal(ppVal({ wealth: 63.26 }, 'wealth'), 63.3);
  assert.equal(ppVal({ wealth: 140 }, 'wealth'), 100);
  assert.equal(ppVal({}, 'wealth'), 50, 'a nation without the stat reads 50, as the server’s savedStats');
  assert.equal(ppTake('wealth+', ppVal({ wealth: 60.01 }, 'wealth'), ppVal({ wealth: 60.04 }, 'wealth')), '', 'one decimal');
});

test('picks and the automatic defence hand', () => {
  assert.deepEqual(ppPicks([3, 1]), [1, 3]);
  for (const bad of [[1, 1], [0], [0, 5], [-1, 2], [1.5, 2], 'ab', null, [0, 1, 2]]) assert.equal(ppPicks(bad), null, JSON.stringify(bad));
  const hand = ['wealth+', 'corrupt+', 'relig-', 'edu+', 'happy-'];
  assert.deepEqual(ppAuto(hand, { wealth: 90, corrupt: 10, relig: 5, edu: 20, happy: 80 }), [0, 2], 'rich, and secular (a Least card: 95)');
  assert.deepEqual(ppAuto(hand, {}), [0, 1], 'all equal: the first two');
});

test('a match: the picks, the opponent’s, a Face-off once, the Lot, then sudden death', () => {
  const hand = ['wealth+', 'corrupt+', 'relig-', 'edu+', 'happy-'];
  const a = { wealth: 90, corrupt: 80, relig: 50, edu: 20, happy: 20 }, b = { wealth: 40, corrupt: 20, relig: 50, edu: 70, happy: 30 };
  const r = ppResolve({ hand, pa: [0, 1], pb: [3, 4], sa: a, sb: b, rnd: ppRng('x') });
  assert.deepEqual(r.c.map(x => x.by), ['a', 'a', 'b', 'b', 'lot']);
  assert.deepEqual(r.c.map(x => x.c), ['wealth+', 'corrupt+', 'edu+', 'happy-', 'relig-']);
  assert.deepEqual(r.c.map(x => x.w), ['a', 'a', 'b', 'a', '']);
  assert.equal(r.sa, 3); assert.equal(r.sb, 1); assert.equal(r.win, 'a');
  /* both picked the same card: it is played once, as a Face-off, before the Lot */
  const f = ppResolve({ hand, pa: [0, 3], pb: [0, 4], sa: a, sb: b, rnd: ppRng('y') });
  assert.deepEqual(f.c.slice(0, 3).map(x => [x.c, x.by]), [['edu+', 'a'], ['happy-', 'b'], ['wealth+', 'ab']]);
  assert.equal(f.c[3].by, 'lot');
  assert.ok(['corrupt+', 'relig-'].includes(f.c[3].c));
  /* level: sudden death until one side leads; the same numbers everywhere is a draw after PP.MAX_CARDS */
  const sd = ppResolve({ hand, pa: [0, 1], pb: [3, 4], sa: { wealth: 60, corrupt: 60, edu: 40, happy: 60, relig: 50, sci: 90 }, sb: { wealth: 40, corrupt: 40, edu: 60, happy: 40, relig: 50, sci: 10 }, rnd: ppRng('z') });
  assert.ok(sd.c.length > 5 || sd.win, 'sudden death or decided');
  assert.ok(sd.c.slice(5).every(x => x.by === 'sd'));
  assert.notEqual(sd.sa, sd.sb);
  const draw = ppResolve({ hand, pa: [0, 1], pb: [2, 3], sa: {}, sb: {}, rnd: ppRng('d') });
  assert.equal(draw.win, ''); assert.equal(draw.c.length, PP.MAX_CARDS);
  assert.equal(new Set(draw.c.map(x => ppCard(x.c).s)).size, PP.MAX_CARDS, 'never the same stat twice');
});

test('groups and divisions, Paper III to Porphyry', () => {
  const name = s => ppGroup(s).name;
  assert.deepEqual([0, 99, 100, 299, 300, 599, 600, 899, 900, 1199, 1200, 1499, 1500, 1799, 1800, 2099, 2100, 9999].map(name),
    ['Paper III', 'Paper III', 'Paper II', 'Paper I', 'Parchment III', 'Parchment I', 'Vellum III', 'Vellum I', 'Bronze III', 'Bronze I', 'Marble III', 'Marble I', 'Lapis III', 'Lapis I', 'Gold III', 'Gold I', 'Porphyry', 'Porphyry']);
  assert.equal(ppGroup(-5).name, 'Paper III');
  assert.equal(ppToNext(0), 100); assert.equal(ppToNext(250), 50); assert.equal(ppToNext(1800), 100); assert.equal(ppToNext(2100), 0);
});

test('Seals: gains and losses by the gap, the floor, the shield, the cushion, computer nations', () => {
  assert.equal(ppGain(0, 0), 24); assert.equal(ppGain(0, 1000), 32); assert.equal(ppGain(1000, 0), 16); assert.equal(ppGain(100, 150), 26);
  assert.equal(ppLoss(0, 0), 18); assert.equal(ppLoss(1000, 0), 26); assert.equal(ppLoss(0, 1000), 10);
  const now = T0;
  let L = {};
  const ds = [];
  for (let i = 0; i < 4; i++) { const x = ppSettle(L, { role: 'a', res: 'w', opp: L.s || 0, now }); ds.push(x.d); L = x.L; }
  assert.deepEqual(ds, [24 + PP.FIRST_WIN, 24, 24, 24], 'the day’s first win pays PP.FIRST_WIN more; wins in a row go into the Pot (par-pari-pot.test.mjs)');
  assert.equal(L.st, 4); assert.equal(L.w, 4); assert.equal(L.dn, 4);
  const lost = ppSettle(L, { role: 'a', res: 'l', opp: L.s, now });
  assert.equal(lost.d, -18); assert.equal(lost.L.st, 0);
  assert.equal(ppSettle({ s: 5 }, { role: 'a', res: 'l', opp: 5, now }).L.s, 0, 'never below 0');
  /* the shield: three matches after a promotion, a loss keeps the group */
  const fw = P.ppDay(now), up = ppSettle({ s: 290, fw }, { role: 'a', res: 'w', opp: 290, now });
  assert.equal(up.up, true); assert.equal(up.L.s, 314); assert.equal(up.L.sh, PP.SHIELD);
  let S = up.L;
  for (let i = 0; i < 3; i++) { const x = ppSettle(S, { role: 'a', res: 'l', opp: S.s, now }); S = x.L; assert.ok(S.s >= 300, 'shielded ' + i); }
  assert.equal(S.sh, 0);
  const fell = ppSettle(S, { role: 'a', res: 'l', opp: S.s, now });
  assert.equal(fell.down, true); assert.ok(fell.L.s < 300);
  /* defences: a win pays 5, a loss costs half; the run and the day's matches stay */
  assert.equal(ppSettle({ s: 100, st: 2 }, { role: 'b', res: 'w', opp: 100, now }).d, 5);
  const dl = ppSettle({ s: 100, st: 2, dd: P.ppDay(now), dn: 3, at: 7 }, { role: 'b', res: 'l', opp: 100, now });
  assert.equal(dl.d, -9); assert.equal(dl.L.st, 2); assert.equal(dl.L.dn, 3); assert.equal(dl.L.df, 1);
  assert.equal(dl.L.at, 7, 'a defence does not keep a nation awake');
  /* computer nations: half */
  assert.equal(ppSettle({ fw }, { role: 'a', res: 'w', opp: 0, npc: true, now }).d, 12);
  assert.equal(ppSettle({ s: 50 }, { role: 'a', res: 'l', opp: 50, npc: true, now }).d, -9);
  /* from Vellum into Bronze */
  assert.equal(ppSettle({ s: 890, fw }, { role: 'a', res: 'w', opp: 890, now }).L.s, 914);
  /* a draw changes nothing but the count */
  const dr = ppSettle({ s: 120, st: 2 }, { role: 'a', res: 'd', opp: 120, now });
  assert.equal(dr.d, 0); assert.equal(dr.L.d, 1); assert.equal(dr.L.st, 2);
});

test('the first win of the day: PP.FIRST_WIN more, once a UTC day, for an attack only, also against a computer nation', () => {
  const now = T0, day = P.ppDay(now);
  const a = ppSettle({}, { role: 'a', res: 'w', opp: 0, now });
  assert.equal(a.d, 24 + PP.FIRST_WIN); assert.equal(a.fw, true); assert.equal(a.L.fw, day);
  const b = ppSettle(a.L, { role: 'a', res: 'w', opp: a.L.s, now: now + 3600000 });
  assert.equal(b.fw, false); assert.equal(b.L.fw, day, 'the same day: no more');
  const c = ppSettle(b.L, { role: 'a', res: 'w', opp: b.L.s, now: now + P.PP.DAY });
  assert.equal(c.fw, true, 'the next day: again'); assert.equal(c.L.fw, day + 1);
  assert.equal(ppSettle({}, { role: 'b', res: 'w', opp: 0, now }).fw, false, 'a defence held is not a first win');
  assert.equal(ppSettle({}, { role: 'a', res: 'l', opp: 0, now }).L.fw, 0);
  assert.equal(ppSettle({}, { role: 'a', res: 'w', opp: 0, npc: true, now }).d, 12 + PP.FIRST_WIN, 'the computer nation halves the win, not the bonus');
});

test('the record: all-time attacks and defences, the longest run, every card played, the nations met and the nemesis, the defences while away', () => {
  const now = T0;
  const cards = [{ c: 'wealth+', by: 'a', w: 'a' }, { c: 'edu-', by: 'a', w: 'b' }, { c: 'sci+', by: 'b', w: 'b' }, { c: 'happy+', by: 'ab', w: '' }, { c: 'tour+', by: 'lot', w: 'b' }];
  const x = ppSettle({}, { role: 'a', res: 'l', opp: 0, foe: 'u2', fnm: 'Bland', c: cards, now });
  assert.deepEqual(x.L.xa, [0, 1, 0]); assert.deepEqual(x.L.xd, [0, 0, 0]);
  assert.deepEqual(x.L.cs, { 'wealth+': [1, 0, 0, 1], 'edu-': [0, 1, 0, 1], 'sci+': [0, 1, 0, 0], 'happy+': [0, 0, 1, 1], 'tour+': [0, 1, 0, 0] });
  assert.deepEqual(x.L.nb, { u2: { n: 'Bland', w: 0, l: 1, d: 0, t: now } });
  const y = ppSettle({}, { role: 'b', res: 'w', opp: 0, foe: 'u1', fnm: 'Aland', c: cards, now });
  assert.deepEqual(y.L.cs['sci+'], [1, 0, 0, 1], 'the defender took its own pick'); assert.deepEqual(y.L.xd, [1, 0, 0]);
  assert.deepEqual(y.L.ay, { n: 1, w: 1, l: 0, d: 0, s: PP.DEF_WIN, f: now, t: now }, 'a defence goes into the report for the player');
  const y2 = ppSettle(y.L, { role: 'b', res: 'l', opp: 0, now: now + 60000 });
  assert.equal(y2.L.ay.n, 2); assert.equal(y2.L.ay.f, now); assert.equal(y2.L.ay.t, now + 60000); assert.equal(y2.L.ay.s, PP.DEF_WIN + y2.d);
  assert.equal(ppSettle(y.L, { role: 'a', res: 'w', opp: 0, now }).L.ay.n, 1, 'an attack leaves the report alone');
  /* the longest run outlives the run and the season */
  let L = {}; for (let i = 0; i < 5; i++) L = ppSettle(L, { role: 'a', res: 'w', opp: L.s || 0, now }).L;
  L = ppSettle(L, { role: 'a', res: 'l', opp: L.s, now }).L;
  assert.equal(L.st, 0); assert.equal(L.bs, 5); assert.equal(P.ppRoll(L, 3).bs, 5);
  /* it reads back the same as it is kept (a round trip through the database) */
  const back = P.ppRecord(JSON.parse(JSON.stringify(y2.L)));
  assert.deepEqual({ cs: back.cs, nb: back.nb, ay: back.ay, xd: back.xd }, { cs: y2.L.cs, nb: y2.L.nb, ay: y2.L.ay, xd: y2.L.xd });
  assert.deepEqual(P.ppRecord({ cs: { 'nope+': [1], 'wealth+': 'x', 'edu-': [2, 1, 0, 3, 9] }, nb: { 'bad id!': { n: 'x' } }, ay: { n: 0 } }), { ...P.ppRecord({}), cs: { 'edu-': [2, 1, 0, 3] } });
  /* the nations met: PP.FOES kept, the most met first */
  let nb = {};
  for (const [u, res] of [['n0', 'l'], ['n0', 'l'], ['n0', 'l'], ['n1', 'l'], ['n1', 'l'], ['n2', 'w'], ['n2', 'l']]) nb = P.ppFoeTally(nb, u, u.toUpperCase(), res, now);
  for (let i = 0; i < PP.FOES + 5; i++) nb = P.ppFoeTally(nb, 'x' + i, 'X' + i, 'w', now + 1 + i);
  assert.equal(Object.keys(nb).length, PP.FOES); assert.ok(nb.n0 && nb.n1 && nb.n2, 'the most met stay'); assert.ok(!nb.x0 && nb['x' + (PP.FOES + 4)], 'then the latest');
  assert.deepEqual(P.ppNemesis(nb), { u: 'n0', n: 'N0', w: 0, l: 3, d: 0, t: now });
  assert.equal(P.ppNemesis({ a: { n: 'A', w: 2, l: 2, d: 0, t: 1 } }), null, 'beaten as often as it beat them: no nemesis');
  /* the cards' rates, the best and the worst of those decided three times */
  const cs = { 'wealth+': [3, 0, 1, 2], 'edu-': [1, 3, 0, 4], 'sci+': [2, 2, 0, 0], 'tour+': [1, 0, 0, 1] };
  assert.deepEqual(P.ppCardRates(cs).map(r => r.c), ['wealth+', 'sci+', 'edu-', 'tour+'], 'the most played first, then the best taken');
  const bw = P.ppBestWorst(cs, 3); assert.equal(bw.best.c, 'wealth+'); assert.equal(bw.worst.c, 'edu-');
  assert.deepEqual(P.ppBestWorst({ 'tour+': [1, 0, 0, 1] }, 3), { best: null, worst: null });
});

test('why a match ended: the card that put it out of reach, the nearest card lost, a draw has none', () => {
  const c = [{ c: 'a+', w: 'a', va: 60, vb: 50 }, { c: 'b+', w: 'a', va: 70, vb: 69.5 }, { c: 'c+', w: 'b', va: 40, vb: 80 }, { c: 'd+', w: 'b', va: 30, vb: 31 }, { c: 'e+', w: 'a', va: 55, vb: 54 }];
  assert.equal(P.ppWhy(c, 'a'), 4, '3–2: the third point, the Lot'); assert.equal(P.ppWhy(c.slice(0, 2), 'a'), 0, '2–0: the first point');
  assert.equal(P.ppWhy(c, ''), -1); assert.equal(P.ppWhy([], 'a'), -1);
  assert.equal(P.ppNearest(c, 'b'), 1, 'b lost b+ by half a point'); assert.equal(P.ppNearest(c, 'a'), 3); assert.equal(P.ppNearest([{ w: '' }], 'a'), -1);
  /* with real matches: the card it names was taken by the winner */
  for (let w = 0; w < 30; w++) {
    const hand = ppHand(w), r = ppResolve({ hand, pa: [0, 1], pb: [2, 3], sa: { wealth: 30 + w, edu: 70 - w, sci: 55 }, sb: { wealth: 50, edu: 50, sci: 50 + (w % 7) }, rnd: ppRng('why' + w) });
    const i = P.ppWhy(r.c, r.win);
    if (r.win) { assert.equal(r.c[i].w, r.win); const lose = r.win === 'a' ? 'b' : 'a'; assert.equal(r.c.slice(0, i + 1).filter(x => x.w === r.win).length, r.c.filter(x => x.w === lose).length + 1); }
    else assert.equal(i, -1);
  }
});

test('the strengths a record keeps for the week’s cards, and the Regional Cup’s table', () => {
  assert.deepEqual(P.ppStrengths(['wealth+', 'corrupt-'], { wealth: 61.25, corrupt: 20 }), [61.3, 80]);
  const t = P.ppCupTable({ m: { p: 12, w: 9 }, f: { p: 30, w: 15 }, z: { p: 3, w: 3 }, e: { p: 0, w: 0 }, q: { p: 12, w: 9 } });
  assert.deepEqual(t.map(r => [r.rg, r.q]), [['m', true], ['q', true], ['f', true], ['z', false]], 'the share won, then the name; under PP.CUP_MIN after; none played left out');
  assert.deepEqual(P.ppCupTable({ x: { p: 5, w: 9 } })[0], { rg: 'x', p: 5, w: 5, q: false }, 'never more won than played');
});

test('the day: 25 matches, twelve defences, the counts start again at 00:00 UTC', () => {
  let L = {};
  for (let i = 0; i < PP.TICKETS; i++) L = ppSettle(L, { role: 'a', res: 'w', opp: 0, foe: 'f' + i, now: T0 }).L;
  assert.equal(ppTickets(L, T0), 0);
  assert.equal(ppTickets(L, T0 + DAY), PP.TICKETS);
  assert.equal(PP.ATTACKS, 12, '23 December 2026 (was 5)');
  assert.deepEqual(ppToday(L, T0 + DAY).mt, []);
});

test('25 more at 12:00 UTC, never more than 25 left; all 25 back at 00:00 UTC', () => {
  const H = 3600000, NOON = T0 + 12 * H, play = (L, n, now) => { for (let i = 0; i < n; i++) L = ppSettle(L, { role: 'a', res: 'w', opp: 0, foe: 'f' + now + i, now }).L; return L; };
  assert.equal(PP.TOPUP, 25, 'the owner, 23 December 2026 (was 10)'); assert.equal(PP.TOPUP_AT, 12 * H);
  assert.equal(P.ppAfterNoon(NOON - 1), false); assert.equal(P.ppAfterNoon(NOON), true); assert.equal(P.ppAfterNoon(T0 + DAY - 1), true);
  /* all 25 played in the morning: none till noon, 25 then */
  let L = play({}, PP.TICKETS, T0 + H);
  assert.equal(ppTickets(L, NOON - 1), 0);
  assert.equal(ppTickets(L, NOON), 25, 'all 25 again at 12:00 UTC');
  assert.equal(L.dp, 0, 'the morning’s matches are not the afternoon’s');
  L = play(L, 4, NOON + H);
  assert.equal(L.dn, 29); assert.equal(L.dp, 4);
  assert.equal(ppTickets(L, NOON + 2 * H), 21, 'the afternoon’s matches come off the 25');
  L = play(L, 21, NOON + 3 * H);
  assert.equal(L.dn, 50); assert.equal(ppTickets(L, NOON + 4 * H), 0, '50 in a day');
  assert.equal(ppTickets(L, T0 + DAY), PP.TICKETS, 'all 25 at 00:00 UTC, not more');
  assert.equal(ppToday(L, T0 + DAY).dp, 0, 'the afternoon’s count starts again with the day');
  /* never more than 25 left: 25 at noon, whatever the morning took */
  for (const n of [4, 10, 15, 20]) assert.equal(ppTickets(play({}, n, T0 + H), NOON), PP.TICKETS, n + ' played in the morning: 25, not more');
  assert.equal(ppTickets({}, NOON), PP.TICKETS, 'none played: 25, not 50');
  /* a nation that first plays in the afternoon: 25, less its matches */
  assert.equal(ppTickets(play({}, 3, NOON + H), NOON + 2 * H), 22);
  assert.equal(ppTickets(play({}, PP.TICKETS, NOON + H), NOON + 2 * H), 0, 'no more after 25 played since noon');
  /* a record saved before dp was kept (no dp: every match counted as the morning's) */
  assert.equal(ppTickets({ dd: P.ppDay(T0), dn: 25 }, NOON), 25);
  /* when more come */
  assert.deepEqual(P.ppMoreAt(0, T0 + H), { at: NOON, n: 25, noon: true });
  assert.deepEqual(P.ppMoreAt(20, T0 + H), { at: NOON, n: 5, noon: true }, 'never more than 25 left');
  assert.deepEqual(P.ppMoreAt(25, T0 + H), { at: NOON, n: 0, noon: true });
  assert.deepEqual(P.ppMoreAt(0, NOON), { at: T0 + DAY, n: 25, noon: false });
  assert.deepEqual(P.ppMoreAt(18, NOON + H), { at: T0 + DAY, n: 7, noon: false });
  assert.equal(P.ppMoreText(0, T0 + H), '25 more at 12:00 UTC');
  assert.equal(P.ppMoreText(0, NOON + H), '25 more at 00:00 UTC');
  /* every nation met is remembered to the day's end: 50 attacks and 12 defences against 62 nations, the first still met */
  const role = (L, r, n, now) => { for (let i = 0; i < n; i++) L = ppSettle(L, { role: r, res: 'w', opp: 0, foe: r + now + i, now }).L; return L; };
  const M = role(role(role({}, 'a', PP.TICKETS, T0 + H), 'b', PP.ATTACKS, T0 + 2 * H), 'a', PP.TOPUP, NOON + H), them = u => ({ u, g: ppGroup(M.s).g, at: NOON });
  assert.equal(M.dn, 50); assert.equal(M.df, 12); assert.equal(new Set(M.mt).size, 62);
  assert.equal(P.ppMeetWhy({ ...M, u: 'me', g: ppGroup(M.s).g }, them('a' + (T0 + H) + 0), NOON + 2 * H), 'met', 'the first nation of the day');
  assert.equal(P.ppMeetWhy({ ...M, u: 'me', g: ppGroup(M.s).g }, them('new'), NOON + 2 * H), '', 'one not met yet');
  assert.equal(P.ppMeetWhy({ ...P.ppRecord(JSON.parse(JSON.stringify(M))), u: 'me', g: ppGroup(M.s).g }, them('a' + (T0 + H) + 0), NOON + 2 * H), 'met', 'and once the record is read back');
  /* a defence does not use a match, nor count as the afternoon's */
  const D = ppSettle({}, { role: 'b', res: 'w', opp: 0, foe: 'x', now: NOON + H }).L;
  assert.equal(D.dp, 0); assert.equal(ppTickets(D, NOON + H), PP.TICKETS);
});

test('the matching: my group, not my alliance, not met today, not asleep, not defended twelve times today', () => {
  const now = T0, me = { u: 'me', g: 0, al: 'A1', dd: P.ppDay(now), mt: ['met'] };
  const ok = { u: 'x', g: 0, al: 'B2', at: now - DAY, dd: P.ppDay(now), df: 11 };
  assert.equal(ppCanMeet(me, ok, now), true);
  assert.equal(ppCanMeet(me, { ...ok, u: 'me' }, now), false, 'myself');
  assert.equal(ppCanMeet(me, { ...ok, g: 1 }, now), false, 'another group');
  assert.equal(ppCanMeet(me, { ...ok, al: 'A1' }, now), false, 'my alliance');
  assert.equal(ppCanMeet({ ...me, al: '' }, { ...ok, al: '' }, now), true, 'no alliance on either side');
  assert.equal(ppCanMeet(me, { ...ok, u: 'met' }, now), false, 'met today');
  assert.equal(ppCanMeet({ ...me, dd: P.ppDay(now) - 1 }, { ...ok, u: 'met' }, now), true, 'met yesterday');
  assert.equal(ppCanMeet(me, { ...ok, at: now - PP.ASLEEP - 1 }, now), false, 'asleep');
  assert.equal(ppCanMeet(me, { ...ok, at: 0 }, now), false, 'never played');
  assert.equal(ppCanMeet(me, { ...ok, df: 12 }, now), false, 'twelve defences today');
  assert.equal(ppCanMeet(me, { ...ok, df: 12, dd: P.ppDay(now) - 1 }, now), true, 'twelve defences yesterday');
});

test('the chat line id and words', async () => {
  assert.equal(P.ppLineId('AbCdEfGhIjKlMnOpQrSt'), 'ppAbCdEfGhIjKlMnOpQr');
  assert.match(P.ppLineId('x'), /^[A-Za-z0-9]{20}$/);
  const { ppLineText } = await import('../functions/parpari.js');
  const A = { nm: 'Valoria', rg: 'mistral' }, B = { nm: 'Svoboda', rg: 'frostmarch' };
  assert.equal(ppLineText(A, B, 3, 2, 'a'), 'Valoria (Mistral Sea) beat Svoboda (Frostmarch) 3–2 in Par Pari.');
  assert.equal(ppLineText(A, B, 1, 3, 'b'), 'Svoboda (Frostmarch) beat Valoria (Mistral Sea) 3–1 in Par Pari.');
  assert.equal(ppLineText(A, B, 2, 2, ''), 'Valoria (Mistral Sea) drew with Svoboda (Frostmarch) 2–2 in Par Pari.');
});

test('the Card Studio: six kinds of piece, a classic one of each for everyone, more and better ones at each group from Vellum', () => {
  const { PP_STUDIO, PP_STUDIO_KINDS, PP_STUDIO_AT, PP_CD0, PP_GROUPS, PP_TONES, PP_SEAL_TONES, ppUnlocksAt, ppUnlocked } = P;
  assert.equal(PP_GROUPS[PP_STUDIO_AT], 'vellum', 'the studio opens at Vellum');
  assert.deepEqual(PP_STUDIO_KINDS.map(k => k[0]), ['b', 't', 'e', 'f', 's', 'x']);
  for (const [k] of PP_STUDIO_KINDS) {
    const list = PP_STUDIO[k], ids = list.map(p => p.id);
    assert.equal(new Set(ids).size, ids.length, k + ': each piece once');
    assert.ok(ids.every(id => /^[a-z0-9]{2,12}$/.test(id)), k + ': plain ids');
    assert.equal(list[0].g, 0, k + ': the first is everyone’s'); assert.equal(list[0].id, PP_CD0[k], k + ': and the classic look');
    assert.ok(list.filter(p => p.g === 0).length === 1, k + ': the rest are won');
    assert.ok(list.every(p => p.g === 0 || (p.g >= PP_STUDIO_AT && p.g <= P.PP_VICTOR) || !!P.PP_WON_BY[p.g]), k + ': unlocked at Vellum or above (the Victor’s one above Porphyry; a rank-up’s by its own bit)');
    assert.ok(list.every(p => typeof p.n === 'string' && p.n.length > 1 && p.n.length <= 20), k + ': named');
  }
  for (const t of PP_STUDIO.t) assert.ok(PP_TONES[t.id] && PP_TONES[t.id].every(c => /^#[0-9a-f]{6}$/i.test(c)), 'colours of ' + t.id);
  for (const t of PP_STUDIO.s) assert.ok(PP_SEAL_TONES[t.id] && PP_SEAL_TONES[t.id].every(c => /^#[0-9a-f]{6}$/i.test(c)), 'wax of ' + t.id);
  /* each group from Vellum unlocks pieces; the finishes get better: gloss at Marble, flecks of gold at Lapis, foil at Gold, holographic at Porphyry */
  const per = [2, 3, 4, 5, 6, 7].map(g => ppUnlocksAt(g).length);
  assert.ok(per.every(n => n >= 7), 'every group brings at least seven pieces: ' + per);
  assert.equal(ppUnlocksAt(0).length, 0, 'the classic pieces are no unlock'); assert.equal(ppUnlocksAt(1).length, 0, 'Parchment brings none: the studio is not open yet');
  assert.deepEqual(['gloss', 'flecks', 'foil', 'holo'].map(x => PP_STUDIO.x.find(p => p.id === x).g), [4, 5, 6, 7]);
  for (let g = 1; g <= P.PP_TOP; g++) assert.ok(ppUnlocked(g) >= ppUnlocked(g - 1), 'more at each group');
  assert.equal(ppUnlocked(P.PP_CD_ALL), Object.values(PP_STUDIO).reduce((n, l) => n + l.length - 1, 0), 'a Season I Victor with every rank-up piece has them all');
  assert.equal(ppUnlocked(P.PP_VICTOR), ppUnlocked(P.PP_CD_ALL) - 7, 'without the Gate of Life, Purple and brass, the vase and the Olive Crown’s four, seven fewer');
  assert.equal(ppUnlocked(P.PP_TOP), ppUnlocked(P.PP_VICTOR) - ppUnlocksAt(P.PP_VICTOR).length, 'Porphyry has all but the Victor’s');
});

test('a design: only pieces of the studio, only those the nation has unlocked, the classic look for anything else', () => {
  const { ppCd, ppCdClean, ppCdCheck, PP_CD0 } = P;
  assert.deepEqual(ppCd(null, 0), PP_CD0);
  assert.equal(ppCdClean(PP_CD0), null, 'the classic look is no design at all');
  assert.deepEqual(ppCdClean({ b: 'lattice', t: 'aubergine', zz: 'x', e: 'nope', f: 5 }), { b: 'lattice' }, 'unknown kinds and pieces dropped');
  assert.equal(ppCdClean('lattice'), null); assert.equal(ppCdClean([['b', 'lattice']]), null);
  /* a locked piece shows as the classic one, so a design read later never shows more than was won */
  assert.equal(ppCd({ b: 'imperial', t: 'navy' }, 2).b, 'classic'); assert.equal(ppCd({ b: 'imperial', t: 'navy' }, 2).t, 'navy');
  assert.equal(ppCd({ b: 'imperial' }, 7).b, 'imperial');
  assert.deepEqual(ppCdCheck({ b: 'lattice' }, 2), { code: '' });
  assert.deepEqual(ppCdCheck({ b: 'lattice' }, 1), { code: 'pp_locked', need: 2 });
  assert.deepEqual(ppCdCheck({ b: 'lattice', x: 'holo' }, 4), { code: 'pp_locked', need: 7 }, 'the highest group it needs');
  assert.equal(ppCdCheck({ b: 'nothing' }, 6).code, 'pp_design');
  assert.equal(ppCdCheck({ q: 'lattice' }, 6).code, 'pp_design');
  assert.equal(ppCdCheck('x', 6).code, 'pp_design');
  assert.deepEqual(ppCdCheck({}, 0), { code: '' }, 'back to the classic look: always allowed');
});

test('the highest group reached is kept: a promotion raises it, a new season never lowers it', () => {
  const { ppRecord, ppRoll, ppSettle } = P;
  assert.equal(ppRecord({}).top, 0); assert.equal(ppRecord({ s: 950 }).top, 3, 'at least the group of its Seals'); assert.equal(ppRecord({ s: 10, top: 5 }).top, 5);
  assert.equal(ppRecord({ top: 99 }).top, 7); assert.equal(ppRecord({ top: -3 }).top, 0);
  const x = ppSettle({ s: 590, top: 1 }, { role: 'a', res: 'w', opp: 600, now: T0 });
  assert.ok(x.up); assert.equal(x.L.top, 2, 'promoted to Vellum: the studio opens');
  const y = ppSettle({ s: 610, top: 2 }, { role: 'a', res: 'l', opp: 600, now: T0 });
  assert.equal(y.L.top, 2, 'a loss never lowers it');
  const r = ppRoll({ s: 1850, ss: 0, cd: { b: 'sunburst', x: 'foil' } }, 1);
  assert.equal(r.s, 900, 'Gold starts Season I in Vellum'); assert.equal(r.top, 6, 'but keeps what Gold unlocked'); assert.equal(ppRoll({ s: 1550, ss: 0 }, 1).s, 900, 'and Lapis with it');
  assert.deepEqual(r.cd, { b: 'sunburst', x: 'foil' }, 'and its design');
  assert.equal(P.ppCd(r.cd, r.top).x, 'foil');
});

test('the card back and the seal are drawn from the design alone: no name gets into them but two letters', () => {
  const { ppBackSvg, ppSealSvg, ppInitials, PP_STUDIO } = P;
  assert.equal(ppInitials('Republic of Valoria'), 'RV'); assert.equal(ppInitials('Aland'), 'A'); assert.equal(ppInitials(''), 'PP');
  assert.equal(ppInitials('<script>alert(1)</script>'), 'S'); assert.equal(ppInitials('"><img src=x>'), 'IS'); assert.equal(ppInitials('république d’Élan'), 'RD', 'the first letter of each word');
  for (const b of PP_STUDIO.b) for (const t of PP_STUDIO.t) for (const e of PP_STUDIO.e) {
    const svg = ppBackSvg({ b: b.id, t: t.id, e: e.id }, '<b>"&\'');
    assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'), b.id);
    assert.ok(!/NaN|undefined|<script|on\w+=|&(?!amp;|lt;|gt;|quot;)/.test(svg), `${b.id}/${t.id}/${e.id}`);
    assert.ok(!/<b>|"&'/.test(svg), 'the name never drawn as it is');
  }
  for (const s of PP_STUDIO.s) { const svg = ppSealSvg(s.id, 30); assert.match(svg, /^<svg [^>]*width="30"/); assert.ok(!/NaN|undefined/.test(svg), s.id); }
  assert.equal(ppBackSvg({ b: 'nope', t: 'nope' }, 'x'), ppBackSvg(null, 'x'), 'unknown pieces: the classic back');
});

test('the tutorial’s three lessons, built from the player’s own numbers on the week’s hand', () => {
  const { ppTutor, PP_TUTOR, PP_STATS, ppStrength, PP_TONES } = P;
  assert.equal(PP_TUTOR.N, 3); assert.equal(PP_TUTOR.NAME, 'Ludus Magnus');
  assert.deepEqual(P.ppCd(PP_TUTOR.CD, 6), { ...PP_TUTOR.CD }, 'its cards are studio pieces');
  const nations = [];
  for (let t = 0; t < 300; t++) { const r = ppRng(t + 11), s = {}; for (const st of PP_STATS) s[st] = Math.round(r() * 1000) / 10; nations.push(s); }
  let sd = 0, n = 0;
  for (const sa of nations) for (let w = 0; w < 6; w++) {
    const hand = ppHand(w), byStr = hand.map((id, i) => [i, ppStrength(id, sa)]).sort((x, y) => y[1] - x[1] || x[0] - y[0]).map(x => x[0]);
    /* 0: the two strongest are marked; the tutor lays the two weakest; the marked two win 3–2 */
    const A = ppTutor(0, hand, sa, n);
    assert.deepEqual(A.hint, ppAuto(hand, sa)); assert.deepEqual(A.pb, [byStr[3], byStr[4]].sort((x, y) => x - y)); assert.equal(A.show, false);
    const a = ppResolve({ hand, pa: A.hint, pb: A.pb, sa, sb: A.sb, rnd: ppRng(n) });
    assert.equal(a.win, 'a', 'the marked cards win'); assert.deepEqual([a.sa, a.sb], [3, 2]);
    /* 1: the tutor's two are shown; each side ahead on its own two, the Lot's card level, so sudden death decides */
    const B = ppTutor(1, hand, sa, n);
    assert.equal(B.show, true); assert.deepEqual(B.pb, A.pb); assert.deepEqual(B.hint, []);
    const b = ppResolve({ hand, pa: ppAuto(hand, sa), pb: B.pb, sa, sb: B.sb, rnd: ppRng(n) });
    if (b.c.some(c => c.by === 'sd')) sd++;
    /* 2: a nation like any other, near the player's numbers, its own two strongest */
    const C = ppTutor(2, hand, sa, n);
    assert.deepEqual(C.pb, ppAuto(hand, C.sb));
    assert.ok(PP_STATS.every(st => Math.abs(C.sb[st] - ppVal(sa, st)) <= 12.05), 'within 12 of the player');
    for (const L of [A, B, C]) assert.ok(PP_STATS.every(st => Number.isFinite(L.sb[st]) && L.sb[st] >= 0 && L.sb[st] <= 100));
    n++;
  }
  assert.ok(sd / n > 0.95, 'the second lesson shows sudden death: ' + sd + ' of ' + n);
  /* the same seed, the same lesson; a nation at the edge (every stat 0) still gets a lesson */
  const hand = ppHand(0);
  assert.deepEqual(ppTutor(2, hand, nations[0], 5), ppTutor(2, hand, nations[0], 5));
  assert.notDeepEqual(ppTutor(2, hand, nations[0], 5).sb, ppTutor(2, hand, nations[0], 6).sb);
  const zero = Object.fromEntries(PP_STATS.map(st => [st, 0]));
  assert.equal(ppTutor(0, hand, zero, 1).pb.length, 2); assert.equal(ppTutor(9, hand, zero, 1).pb.length, 2, 'a lesson out of range is the last');
  assert.ok(PP_TONES[PP_TUTOR.CD.t]);
});

test('the server takes the ops, paces them and forgets a closed account', () => {
  const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8');
  assert.match(civic, /!isParPariOp\(op\)/);
  assert.match(civic, /if \(isParPariOp\(d\.op\)\) return parPariOp\(db, who, d\);/);
  assert.match(civic, /isParPariOp\(op\) \? \[\['pp:' \+ uid/);
  for (const f of ['accounts.js', 'admin.js']) assert.match(readFileSync(new URL('../functions/' + f, import.meta.url), 'utf8'), /await ppForget\(db, \w+\)\.catch/, f);
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.match(rules, /match \/ppLadder\/\{uid\} \{ allow read: if signedIn\(\); allow write: if false; \}/);
  assert.match(rules, /match \/ppHand\/\{uid\} \{ allow read, write: if false; \}/);
  const idx = JSON.parse(readFileSync(new URL('../firestore.indexes.json', import.meta.url), 'utf8')).indexes;
  assert.ok(idx.some(i => i.collectionGroup === 'ppLadder' && i.fields.map(f => f.fieldPath).join() === 'g,k'));
  assert.ok(idx.some(i => i.collectionGroup === 'ppLadder' && i.fields.map(f => f.fieldPath).join() === 'ss,k'), 'a season’s first two weeks');
  assert.ok(idx.some(i => i.collectionGroup === 'ppMatch' && i.fields.map(f => f.fieldPath).join() === 'pl,t'));  /* the Card Studio: an op of its own, paced as the others, and the design on both sides of a match and its chat line */
  const pp = readFileSync(new URL('../functions/parpari.js', import.meta.url), 'utf8');
  assert.match(pp, /const OPS = \{[^}]*\bppDesign\b/);
  assert.match(pp, /lv = ppStudioLv\(R\), own = fin && fin\.exists[\s\S]{0,420}? why = ppCdCheck\(d\.cd, lv, deed && deed\.exists \? own\.concat\(ppDeedBacks\(nationJSON\(deed\)\)\) : own\);/, 'checked against the nation’s studio level (the highest group reached; the Victor’s above it)');
  assert.match(pp, /A: \{[^\n]*\.\.\.\(A\.cd \? \{ cd: A\.cd \} : \{\}\)/); assert.match(pp, /B: \{[^\n]*\.\.\.\(Bside\.cd \? \{ cd: Bside\.cd \} : \{\}\)/);
});

test('the draw: 25 matches a day; five nations drawn, a player’s turned over before a computer nation, one free swap', async () => {
  const { ppDrawTurn, ppSwapsLeft } = await import('../functions/parpari-core.js');
  assert.equal(PP.TICKETS, 25, 'the owner, 21 December 2026'); assert.equal(PP.DRAW, 5); assert.equal(PP.SWAPS, 1);
  const pool = [{ u: 'npc-a', npc: 1 }, { u: 'p1' }, { u: 'npc-b', npc: 1 }, { u: 'p2' }, { u: 'npc-c', npc: 1 }];
  const seen = new Set();
  for (let i = 0; i < 200; i++) seen.add(ppDrawTurn(pool, [], ppRng('d' + i)));
  assert.deepEqual([...seen].sort(), [1, 3], 'the Lot turns a player’s nation over while there is one, either of them');
  assert.equal(ppDrawTurn(pool, [1], ppRng('x')), 3, 'the swap: the other player’s');
  const npcs = new Set();
  for (let i = 0; i < 200; i++) npcs.add(ppDrawTurn(pool, [1, 3], ppRng('n' + i)));
  assert.deepEqual([...npcs].sort(), [0, 2, 4], 'then a computer nation, any of them');
  assert.equal(ppDrawTurn(pool, [0, 1, 2, 3, 4], ppRng('y')), -1, 'none left');
  assert.equal(ppDrawTurn([], [], ppRng('z')), -1);
  assert.equal(ppDrawTurn([{ u: 'p' }], [], () => 0.9999999), 0, 'the last place too');
  assert.equal(ppSwapsLeft([2]), 1, 'one turned over: the swap is still there');
  assert.equal(ppSwapsLeft([2, 4]), 0, 'swapped once: none left');
  assert.equal(ppSwapsLeft([]), 1);
  assert.equal(ppTickets({}, Date.UTC(2027, 0, 5)), 25);
});
