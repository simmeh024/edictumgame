// Par Pari's middle way (docs/par-pari.md › The middle): the Middle face of the twenty stats, won by the number nearest
// 50, its three themes, one of them always offered, the Ides, the bullseye, how average a nation is, the laurels and wins
// kept with the feats (functions/parpari-core.js), and the game's part with its titles and achievements
// (game/parts/js/2026-12-30-par-pari-middle.js). The page: test/par-pari-page.test.mjs; the server: par-pari-ops.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { PP, PP_STATS, PP_FIGS, PP_MID, PP_MIDS, PP_STD, PP_THEME, PP_FEAT, PP_MID_WON, PP_MID_GOLD, PP_HO_ALL, ppCard, ppTake, ppOff, ppBull, ppGap, ppStrength, ppAuto,
  ppResolve, ppRng, ppVal, ppIdes, ppDayTheme, ppMidWay, ppOffer, ppAverage, ppHonours, ppHonoursKeep, ppFeats, ppSettle, ppRecord, ppNearest, ppWhy, ppDay, ppMidBits } = P;
const flat = v => Object.fromEntries(PP_STATS.map(k => [k, v]));

test('a Middle card for each of the twenty stats, of a kind of its own; none for the figures', () => {
  assert.equal(PP.MIDDLE, 50, 'always 50');
  assert.deepEqual(Object.keys(PP_MID), [...PP_STATS]);
  const names = new Set([...Object.values(P.PP_MOST), ...Object.values(P.PP_LEAST)]);
  for (const s of PP_STATS) {
    const c = ppCard(s + '=');
    assert.deepEqual(c, { id: s + '=', s, up: false, mid: true, t: PP_MID[s], n: P.PP_STAT_NAME[s], kind: 'mid' });
    assert.ok(!names.has(c.t), 'one title, one card: ' + c.t); names.add(c.t);
  }
  for (const f of PP_FIGS) assert.equal(ppCard(f + '='), null, f);
  assert.equal(ppCard('nope='), null); assert.equal(ppCard('constructor='), null); assert.equal(ppCard('wealth+').mid, undefined);
});

test('the number nearest 50 takes it, on either side; as far away as each other: nobody', () => {
  assert.equal(ppTake('tax=', 52, 47), 'a'); assert.equal(ppTake('tax=', 40, 58.1), 'b'); assert.equal(ppTake('tax=', 0, 100), '');
  assert.equal(ppTake('tax=', 45, 55), ''); assert.equal(ppTake('tax=', 50, 50), ''); assert.equal(ppTake('tax=', 50, 50.1), 'a');
  assert.equal(ppTake('tax=', 44.9, 55.1), '', 'no hair of a rounding error decides it'); assert.equal(ppTake('tax=', 49.7, 50.3), '');
  assert.equal(ppTake('tax+', 52, 47), 'a'); assert.equal(ppTake('tax-', 52, 47), 'b', 'the other faces as before');
  assert.equal(ppOff(43.2), 6.8); assert.equal(ppOff(50), 0);
  assert.ok(ppBull('tax=', 50)); assert.ok(!ppBull('tax=', 50.1)); assert.ok(!ppBull('tax+', 50), 'a bullseye is a Middle card’s');
  assert.equal(ppGap('tax=', 45, 58), 3, 'how much nearer'); assert.equal(ppGap('tax+', 45, 58), 13);
  assert.equal(ppStrength('tax=', { tax: 50 }), 100); assert.equal(ppStrength('tax=', { tax: 0 }), 0); assert.equal(ppStrength('tax=', { tax: 75 }), 50);
  /* a defence left to itself lays the two nearest the middle */
  const s = { ...flat(50), wealth: 90, relig: 52, cons: 20, tax: 49, happy: 61 };
  assert.deepEqual(ppAuto(PP_THEME.mean.c, s).map(i => PP_THEME.mean.c[i]).sort(), ['relig=', 'tax=']);
});

test('the themes: the Golden Mean and the Fence all Middle cards, the Subura two; none of the twelve', () => {
  assert.deepEqual([...PP_MIDS], ['mean', 'fence', 'subura']);
  for (const k of PP_MIDS) { assert.ok(!PP_STD.includes(k)); assert.equal(PP_THEME[k].ev, 'mid'); assert.ok(!Object.values(P.PP_HOME).includes(k)); }
  assert.deepEqual([...PP_THEME.mean.c], ['wealth=', 'relig=', 'cons=', 'tax=', 'happy=']);
  assert.deepEqual([...PP_THEME.fence.c], ['econ=', 'cons=', 'mil=', 'pol=', 'tax=']);
  assert.deepEqual([...PP_THEME.subura.c], ['wealth=', 'tax=', 'weird-', 'happy+', 'crime+']);
  assert.equal(P.ppThemeIn('mean'), 'in the Golden Mean');
  for (let w = 0; w < 60; w++) assert.ok(PP_STD.includes(P.ppCupTheme(w)), 'never the Cup’s');
});

test('the average nation beats the outstanding one in the middle; sudden death goes on with the other stats’ Middle cards', () => {
  const mean = PP_THEME.mean.c, plain = flat(51), proud = Object.fromEntries(PP_STATS.map((k, i) => [k, i % 2 ? 92 : 6]));
  const r = ppResolve({ hand: mean, pa: [0, 1], pb: [2, 3], sa: plain, sb: proud, rnd: ppRng(3) });
  assert.equal(r.win, 'a'); assert.ok(r.c.every(c => c.w === 'a'));
  /* level on all five: the rest of the deck, Middle cards of the stats only */
  const b = { ...flat(50), sci: 70 }, seen = new Set();
  for (let i = 0; i < 60; i++) {
    const x = ppResolve({ hand: mean, pa: [0, 1], pb: [2, 3], sa: flat(50), sb: b, rnd: ppRng(i + 1) });
    assert.equal(x.win, 'a'); for (const c of x.c) { assert.ok(ppCard(c.c).mid, c.c); seen.add(c.c); }
  }
  assert.equal(seen.size, 20, 'every stat’s'); assert.ok(seen.has('sci='));
  /* the Subura is a mixed hand: the whole deck, as in every other theme */
  const S = new Set();
  for (let i = 0; i < 60; i++) for (const c of ppResolve({ hand: PP_THEME.subura.c, pa: [0, 1], pb: [2, 3], sa: flat(50), sb: flat(50), rnd: ppRng(i + 1) }).c) S.add(c.c);
  assert.ok([...S].filter(id => ppCard(id).mid).every(id => ['wealth=', 'tax='].includes(id))); assert.ok(S.size > 20);
});

test('one of the three is always offered, the last of the four, never the last theme played nor the theme of the day', () => {
  const d0 = ppDay(PP.START), seen = new Set();
  for (let d = d0; d < d0 + 400; d++) for (const last of ['', 'mean', 'fence', 'subura', 'legion']) {
    const o = ppOffer({ uid: 'u' + d % 7, day: d, n: d % 4, last, rg: 'meridian' }), k = o[3].k;
    assert.equal(o.length, 4); assert.equal(o[3].why, 'mid'); assert.equal(k, ppMidWay(d, last)); assert.ok(PP_MIDS.includes(k));
    assert.notEqual(k, last || 'x'); assert.ok(!o.some(x => x.k === last)); assert.equal(new Set(o.map(x => x.k)).size, 4); seen.add(k);
  }
  assert.equal(seen.size, 3);
  assert.deepEqual([0, 1, 2].map(i => ppMidWay(d0 + 20 + i, '')).sort(), ['fence', 'mean', 'subura'], 'in turn by the day');
});

test('the Ides: the 15th of March, May, July and October, the 13th of the others: the Golden Mean is the theme of the day', () => {
  const at = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / PP.DAY), ides = [];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) if (ppIdes(at(2027, m, d))) ides.push(m + '/' + d);
  assert.deepEqual(ides, ['1/13', '2/13', '3/15', '4/13', '5/15', '6/13', '7/15', '8/13', '9/13', '10/15', '11/13', '12/13']);
  for (const x of ides) { const [m, d] = x.split('/').map(Number); assert.equal(ppDayTheme(at(2027, m, d)), 'mean', x); }
  assert.equal(new Date(Date.UTC(2027, 5, 13)).getUTCDay(), 0, 'the Ides of June 2027 are a Sunday');
  const o = ppOffer({ uid: 'u', day: at(2027, 1, 13), n: 0, last: '', rg: 'meridian' });
  assert.deepEqual(o[0], { k: 'mean', why: 'day' }); assert.notEqual(o[3].k, 'mean');
});

test('how average a nation is: 100 with 50 in everything, 0 with everything at an end', () => {
  assert.equal(ppAverage(flat(50)), 100); assert.equal(ppAverage(flat(0)), 0); assert.equal(ppAverage(flat(100)), 0); assert.equal(ppAverage(flat(60)), 80);
  assert.equal(ppAverage({ ...flat(50), tax: 60 }), 99); assert.equal(ppAverage({ ...flat(50), tax: 50.1 }), 99.99, 'two decimals, so few are level');
  assert.equal(ppAverage({ ...flat(50), debt: 100, infl: 25 }), 100, 'the figures do not count');
});

test('a bullseye in a match won is a feat; wins and gold laurels in the three themes are bits beside the feats', () => {
  const c = (w, va, id = 'tax=') => ({ c: id, by: 'a', va, vb: 70, w });
  const won = cards => ppFeats({ role: 'a', res: 'w', opp: 0, c: cards }, 0, 0) & PP_FEAT.bull;
  assert.equal(won([c('a', 50), c('b', 60), c('a', 51)]), PP_FEAT.bull); assert.equal(won([c('a', 50.1), c('a', 49)]), 0); assert.equal(won([c('a', 50, 'tax+')]), 0);
  assert.equal(ppFeats({ role: 'b', res: 'w', opp: 0, c: [c('a', 50)] }, 0, 0) & PP_FEAT.bull, 0, 'the other side’s number is not one’s own');
  assert.equal(ppFeats({ role: 'a', res: 'l', opp: 0, c: [c('a', 50)] }, 0, 0), 0, 'only in a win');
  /* the bits: apart from each other, all within what n.ppo's f may have */
  const bits = [...Object.values(PP_FEAT), ...Object.values(PP_MID_WON), ...Object.values(PP_MID_GOLD), P.PP_HO_LAPIS];
  assert.equal(bits.reduce((a, b) => a + b, 0), PP_HO_ALL); assert.equal(bits.reduce((a, b) => a | b, 0), PP_HO_ALL);
  assert.equal(ppMidBits({ mean: [1, 0, 0], subura: [50, 9, 0], legion: [99, 0, 0] }), PP_MID_WON.mean | PP_MID_WON.subura | PP_MID_GOLD.subura);
  assert.equal(ppMidBits(null), 0);
  /* on the record: a match in the Golden Mean counts by theme; the figures carry the bits; the save holds them to it */
  const L = ppSettle(ppRecord({}), { role: 'a', res: 'w', opp: 0, foe: 'x', c: [c('a', 50), c('a', 52), c('b', 60)], th: 'mean', now: PP.START + 5 * PP.DAY }).L;
  assert.deepEqual(L.tr, { mean: [1, 0, 0] }); assert.equal(L.fx, PP_FEAT.bull); assert.equal(ppHonours(L).f, PP_FEAT.bull | PP_MID_WON.mean);
  assert.equal(ppHonours(L).m, 0, 'none of the twelve'); assert.equal(P.ppThemeBits(L.tr, 1), 0);
  const n = { ppo: { w: 1, f: PP_HO_ALL } }; ppHonoursKeep(n, L); assert.equal(n.ppo.f, PP_FEAT.bull | PP_MID_WON.mean, 'nothing the record has not');
});

test('why it ended so: the nearest Middle card lost is the one lost by the least distance', () => {
  const cards = [{ c: 'tax=', by: 'a', va: 20, vb: 81, w: 'b' }, { c: 'cons=', by: 'b', va: 70, vb: 50, w: 'b' }, { c: 'relig=', by: 'lot', va: 50, vb: 60, w: 'a' }];
  assert.deepEqual(cards.map(x => ppTake(x.c, x.va, x.vb)), ['a', 'b', 'a'], 'the numbers as a match has them');
  const real = cards.map(x => ({ ...x, w: ppTake(x.c, x.va, x.vb) }));
  assert.equal(ppNearest(real, 'b'), 0, '20 against 81: 1 nearer, though 61 apart'); assert.equal(ppWhy(real, 'a'), 2);
});

test('the server counts the places and builds the card boards from both sides of the middle, and the board of the most average: each query has its index', () => {
  const ix = JSON.parse(read('firestore.indexes.json')).indexes.filter(i => i.collectionGroup === 'ppLadder').map(i => i.fields.map(f => f.fieldPath + ':' + f.order).join());
  for (const k of PP_MIDS) for (const id of PP_THEME[k].c) { const c = ppCard(id); for (const o of c.mid ? ['ASCENDING', 'DESCENDING'] : [c.up ? 'DESCENDING' : 'ASCENDING']) assert.ok(ix.includes(`ss:ASCENDING,g:ASCENDING,v.${c.s}:${o}`), `${k}: ${id} ${o}`); }
  assert.ok(ix.includes('ss:ASCENDING,av:DESCENDING'));
});

/* the game's part, run after the achievements' part it builds on, with a stand-in game */
test('the game: the titles of the three, five achievements, a new gold laurel told once; the same bits as the rules', () => {
  const js = read('game/parts/js/2026-12-30-par-pari-middle.js'), ach = read('game/parts/js/2026-12-23-par-pari-achievements.js');
  assert.match(js, /^\/\*@eager: /);
  const ACH = [], ACH_BY_ID = {}, UNLOCKS = {}, UNLOCK_SOURCES = [], NORM_HOOKS = [], toasts = [], commits = [];
  const ctx = { ACH, ACH_BY_ID, ACH_CATS: [['odd', 'Odd']], ACH_CAT: {}, UNLOCKS, UNLOCK_SOURCES, NORM_HOOKS, OBS: false, window: {}, S: { nation: { name: 'A' }, ownIn: true }, achYes: v => v ? 1 : 0,
    achDef: (c, id, t, n, d, g, f, o) => { assert.ok(!ACH_BY_ID[id], id); ACH.push(ACH_BY_ID[id] = { c, id, t, n, d, g, f, ...o }); }, clone: o => JSON.parse(JSON.stringify(o)),
    commit: n => { commits.push(n); ctx.S.nation = n; }, toast: x => toasts.push(x) };
  vm.createContext(ctx); vm.runInContext(ach + '\n' + js + '\n;this.X={PPMW_N,PPMW_WON,PPMW_GOLD,PPO_FEAT,sync:h=>ppoSync(h)};', ctx);
  const plain = o => JSON.parse(JSON.stringify(o));
  assert.deepEqual(plain(ctx.X.PPMW_WON), { ...PP_MID_WON }); assert.deepEqual(plain(ctx.X.PPMW_GOLD), { ...PP_MID_GOLD }); assert.deepEqual(Object.keys(ctx.X.PPMW_N), [...PP_MIDS]);
  for (const k of PP_MIDS) assert.equal('in ' + ctx.X.PPMW_N[k], P.ppThemeIn(k));
  assert.deepEqual(plain(UNLOCKS['t-ppm-mean']), { k: 'title', n: 'the Master of the Golden Mean', src: 'ppmidmaster' }); assert.equal(Object.keys(UNLOCKS).length, 3);
  const src = UNLOCK_SOURCES[0];
  assert.deepEqual(plain(src.earned({ ppo: { f: PP_MID_GOLD.mean | PP_MID_WON.mean | PP_MID_WON.fence } })), ['t-ppm-mean']); assert.deepEqual(plain(src.earned({})), []);
  assert.match(src.how('t-ppm-fence'), /Win 50 Par Pari matches in the Fence/); assert.equal(src.how('t-ppm-legion'), null, 'the twelve’s own part says those');
  const met = (id, f) => ACH_BY_ID[id].f({ n: { ppo: { f } } }) >= ACH_BY_ID[id].g, W = PP_MID_WON, M = PP_MID_GOLD;
  const mine = ['pp-mid1', 'pp-mid3', 'pp-bull', 'pp-midgold', 'pp-midmaster'];
  assert.deepEqual(mine.map(id => ACH_BY_ID[id].n), ['Perfectly Adequate', 'No Strong Feelings', 'Dead Centre', 'Nothing in Excess', 'Extremely Average']);
  for (const id of mine) { assert.ok(met(id, PP_HO_ALL)); assert.ok(!met(id, 0)); assert.ok(!met(id, 63), id + ': the older feats are not it'); assert.equal(ACH_BY_ID[id].c, 'pp'); }
  assert.ok(met('pp-mid1', W.subura)); assert.ok(!met('pp-mid3', W.mean | W.fence)); assert.ok(met('pp-mid3', W.mean | W.fence | W.subura));
  assert.ok(met('pp-bull', PP_FEAT.bull)); assert.ok(met('pp-midgold', M.mean)); assert.ok(!met('pp-midgold', M.fence)); assert.ok(!met('pp-midmaster', M.mean | M.fence)); assert.ok(met('pp-midmaster', M.mean | M.fence | M.subura));
  ctx.X.sync({ w: 60, f: W.mean | M.mean }); assert.equal(commits.length, 1); assert.deepEqual(toasts, ['The Golden Mean: fifty wins and its gold laurel. A new title for Customise: the Master of the Golden Mean.']);
  ctx.X.sync({ w: 61, f: W.mean | M.mean }); assert.equal(toasts.length, 1, 'told once');
});
