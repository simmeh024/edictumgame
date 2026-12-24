// Par Pari's themes (docs/par-pari.md › Themes): every match is played in one, with five cards close to it. The rules
// (functions/parpari-core.js): the eighteen themes and their hands, the theme of the day, the four offered before an
// attack, the record's results by theme, the laurels and the Polymath, what the save holds to the ladder; the game's
// part (game/parts/js/2026-12-22-par-pari-themes.js) that keeps the titles and the achievement; the server's indexes for
// the places and boards it counts by theme; and the balance report (tools/pp-theme-balance.mjs).
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { PP, PP_THEMES, PP_THEME, PP_STD, PP_STD_ALL, PP_HOME, PP_TUTOR, ppCard, ppKind, ppThemeCard, ppThemeIn, ppThemeCards, ppHome, ppDayTheme, ppCupTheme, ppSaturnalia,
  ppOffer, ppMastery, ppThemeBits, ppThemeNew, ppThemeKeep, ppThemeRates, ppBestWorstTheme, ppThemeTk, ppStats, ppSettle, ppRecord, ppDay, ppWeek, ppAuto, ppResolve, ppRng } = P;
const DAY = PP.DAY, day0 = ppDay(PP.START);

test('eighteen themes: twelve all year, Saturnalia, a Golden and a Dark Age, the middle way’s three; five different stats each, the hand rule kept', () => {
  assert.equal(PP_THEMES.length, 18);
  assert.deepEqual([...PP_STD], ['treasury', 'forum', 'legion', 'academy', 'tour', 'temple', 'games', 'green', 'law', 'plague', 'court', 'market']);
  assert.equal(PP_STD_ALL, 4095);
  assert.deepEqual(PP_THEMES.filter(t => t.ev).map(t => t.k + ':' + t.ev), ['saturnalia:sat', 'golden:age', 'dark:age', 'mean:mid', 'fence:mid', 'subura:mid']);
  const names = new Set();
  for (const T of PP_THEMES) {
    assert.equal(T.c.length, PP.HAND, T.k + ': five cards');
    assert.equal(T.cn.length, PP.HAND, T.k + ': five names');
    assert.ok(T.c.every(id => ppCard(id)), T.k + ': real cards');
    assert.equal(new Set(T.c.map(id => ppCard(id).s)).size, PP.HAND, T.k + ': five different stats');
    assert.match(T.n, /^[A-Z]/); assert.match(T.line, /[.!…]$/, T.k + ': an opening line');
    assert.match(T.tone[0], /^#[0-9a-f]{6}$/); assert.match(T.tone[1], /^#[0-9a-f]{6}$/);
    for (const x of T.cn) { assert.ok(!names.has(x), 'one name, one card: ' + x); names.add(x); }
    if (T.ev === 'age' || T.c.every(id => ppCard(id).mid)) continue;   /* the ages are one thing each; a hand of Middle cards is one kind */
    /* the hand rule (ppHand's): a good card or more, one or two bad, a stance at least */
    const kinds = T.c.map(id => ppCard(id).kind), n = k => kinds.filter(x => x === k).length;
    assert.ok(n('good') >= 1, T.k + ': a good card'); assert.ok(n('bad') >= 1 && n('bad') <= 2, T.k + ': one or two bad'); assert.ok(n('stance') >= 1, T.k + ': a stance');
  }
  /* the ages are all one thing: a Golden Age all good, a Dark Age all bad */
  assert.ok(PP_THEME.golden.c.every(id => ppCard(id).kind === 'good'));
  assert.ok(PP_THEME.dark.c.every(id => ppCard(id).kind === 'bad'));
  /* the names */
  assert.equal(ppThemeCard('legion', 'mil+'), 'Largest Legions');
  assert.equal(ppThemeCard('legion', 'wealth+'), ppCard('wealth+').t, 'a card not in the theme: its own title');
  assert.equal(ppThemeIn('legion'), 'in the Legion'); assert.equal(ppThemeIn('games'), 'in Bread and Games'); assert.equal(ppThemeIn('golden'), 'in a Golden Age'); assert.equal(ppThemeIn('x'), '');
  assert.deepEqual(ppThemeCards('forum'), [...PP_THEME.forum.c]); assert.equal(ppThemeCards('nope'), null);
  assert.deepEqual([...PP_TUTOR.TH], ['treasury', 'legion', 'games'], 'the tutorial’s three');
});

test('each region has a home theme, one of the twelve; one not listed gets one by its name', () => {
  const regions = JSON.parse(read('functions/civic-data.json')).regions || {};
  const ids = Array.isArray(regions) ? regions.map(r => r.id) : Object.keys(regions);
  assert.ok(ids.length >= 30, 'the regions');
  for (const id of ids) assert.ok(PP_HOME[id], 'a home for ' + id);
  for (const k of Object.values(PP_HOME)) assert.ok(PP_STD.includes(k), k);
  const used = new Set(Object.values(PP_HOME));
  assert.equal(used.size, 12, 'every one of the twelve is some region’s home');
  assert.ok(PP_STD.includes(ppHome('somewhere-new')));
  assert.equal(ppHome('somewhere-new'), ppHome('somewhere-new'), 'the same each time');
  assert.equal(ppHome(''), ''); assert.equal(ppHome(null), '');
});

test('the theme of the day: Saturnalia from 17 to 23 December, the Cup’s on Sundays, never the same two days running', () => {
  const at = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / DAY);
  for (let d = 17; d <= 23; d++) assert.equal(ppDayTheme(at(2026, 12, d)), 'saturnalia', 'Saturnalia, ' + d + ' December');
  assert.notEqual(ppDayTheme(at(2026, 12, 16)), 'saturnalia'); assert.notEqual(ppDayTheme(at(2026, 12, 24)), 'saturnalia');
  assert.ok(ppSaturnalia(at(2027, 12, 20)), 'every year');
  let repeats = 0;
  for (let d = day0; d < day0 + 800; d++) {
    const t = ppDayTheme(d), dow = (d - day0) % 7, w = Math.floor((d - day0) / 7);
    assert.ok(PP_THEME[t], 'a theme every day');
    if (!ppSaturnalia(d)) {
      if (P.ppIdes(d)) { assert.equal(t, 'mean', 'the Ides: the Golden Mean, on a Sunday too'); }
      else assert.ok(PP_STD.includes(t), 'one of the twelve');
      if (dow === 6 && !P.ppIdes(d)) assert.equal(t, ppCupTheme(w), 'Sunday is Cup day: the Cup’s theme');
    }
    if (d > day0 && t === ppDayTheme(d - 1) && !ppSaturnalia(d)) repeats++;
  }
  assert.equal(repeats, 0);
  /* the Cup's theme changes every week, all twelve in turn */
  assert.equal(new Set(Array.from({ length: 12 }, (_, w) => ppCupTheme(w))).size, 12);
  assert.ok(PP_STD.includes(ppCupTheme(-1)), 'before Par Pari too');
  /* the days were the week starts: 14 December 2026 is a Monday */
  assert.equal(new Date(PP.START).getUTCDay(), 1);
});

test('the four themes offered: the day’s, the home ground, the Lot’s, the middle way’s; never the last; the same for page and server', () => {
  const day = day0 + 30, base = { uid: 'u1', day, n: 0, last: '', rg: 'frostmarch' };
  const o = ppOffer(base);
  assert.equal(o.length, 4); assert.equal(o[3].why, 'mid'); assert.ok(P.PP_MIDS.includes(o[3].k), 'the middle way, always the last');
  assert.deepEqual(o.slice(0, 2), [{ k: ppDayTheme(day), why: 'day' }, { k: 'legion', why: 'home' }].filter((x, i, a) => a.findIndex(y => y.k === x.k) === i).slice(0, 2));
  assert.deepEqual(ppOffer(base), o, 'drawn again: the same four');
  assert.equal(new Set(o.map(x => x.k)).size, 4, 'four different');
  /* the last match's theme is never offered */
  const noDay = ppOffer({ ...base, last: ppDayTheme(day) });
  assert.ok(!noDay.some(x => x.k === ppDayTheme(day))); assert.equal(noDay.length, 4);
  /* another attack draws another */
  const draws = new Set(Array.from({ length: 30 }, (_, n) => ppOffer({ ...base, n }).find(x => x.why === 'lot').k));
  assert.ok(draws.size >= 6, 'the Lot draws widely');
  /* the ages are rare draws: about one offer in twelve */
  let ages = 0, N = 4000;
  for (let i = 0; i < N; i++) if (ppOffer({ uid: 'u' + i, day, n: i % 10, last: '', rg: 'meridian' }).some(x => x.k === 'golden' || x.k === 'dark')) ages++;
  assert.ok(ages / N > 0.05 && ages / N < 0.11, 'rare: ' + ages / N);
  /* Saturnalia week: Saturnalia first */
  const sat = Math.floor(Date.UTC(2026, 11, 20) / DAY);
  assert.deepEqual(ppOffer({ ...base, day: sat })[0], { k: 'saturnalia', why: 'day' });
  /* a region whose home is the day's: the Lot fills in */
  const same = ppOffer({ ...base, rg: Object.keys(PP_HOME).find(r => PP_HOME[r] === ppDayTheme(day)) });
  assert.equal(same.length, 4); assert.equal(same[0].why, 'day'); assert.equal(same.filter(x => x.why === 'lot').length, 2);
});

test('a match’s theme on the record: results by theme for good, this week’s, the last attack’s', () => {
  const now = PP.START + 5 * DAY + 3600000, wk = ppWeek(now);
  let L = ppRecord({});
  assert.deepEqual(L.tr, {}); assert.deepEqual(L.tq, {}); assert.equal(L.lt, '');
  L = ppSettle(L, { role: 'a', res: 'w', opp: 0, foe: 'x1', c: [], th: 'legion', now }).L;
  L = ppSettle(L, { role: 'b', res: 'l', opp: 0, foe: 'x2', c: [], th: 'legion', now: now + 60000 }).L;
  L = ppSettle(L, { role: 'a', res: 'd', opp: 0, foe: 'x3', c: [], th: 'forum', now: now + 120000 }).L;
  assert.deepEqual(L.tr, { legion: [1, 1, 0], forum: [0, 0, 1] });
  assert.deepEqual(L.tq, { legion: [wk, 1, 1, 0], forum: [wk, 0, 0, 1] });
  assert.equal(L.lt, 'forum', 'the last attack’s theme');
  L = ppSettle(L, { role: 'b', res: 'w', opp: 0, foe: 'x4', c: [], th: 'temple', now: now + 180000 }).L;
  assert.equal(L.lt, 'forum', 'a defence does not change it');
  /* a new week: this week's start again, the results for good stay */
  const later = now + PP.WEEK;
  L = ppSettle(L, { role: 'a', res: 'w', opp: 0, foe: 'x5', c: [], th: 'legion', now: later }).L;
  assert.deepEqual(L.tr.legion, [2, 1, 0]);
  assert.deepEqual(L.tq, { legion: [wk + 1, 1, 0, 0] });
  assert.deepEqual(ppThemeTk(L.tq, wk + 1), { legion: (wk + 1) * 1000 + 1 });
  assert.deepEqual(ppThemeTk(L.tq, wk), {}, 'last week’s left out');
  /* a theme the rules do not know is not kept */
  const R = ppRecord({ tr: { legion: [3, 1, 0], nope: [9, 9, 9] }, tq: { nope: [1, 1, 1, 1] }, lt: 'nope' });
  assert.deepEqual(R.tr, { legion: [3, 1, 0] }); assert.deepEqual(R.tq, {}); assert.equal(R.lt, '');
  /* no theme (an older match): nothing by theme */
  const Z = ppSettle(ppRecord({}), { role: 'a', res: 'w', opp: 0, foe: 'x', c: [], now }).L;
  assert.deepEqual(Z.tr, {});
});

test('laurels at 10, 25 and 50 wins; the twelve won and mastered as bits; best and worst theme', () => {
  assert.deepEqual([...PP.MASTER], [10, 25, 50]);
  assert.deepEqual([0, 9, 10, 24, 25, 49, 50, 500].map(ppMastery), [0, 0, 1, 1, 2, 2, 3, 3]);
  const tr = { treasury: [50, 10, 2], legion: [12, 3, 1], forum: [2, 5, 0], dark: [60, 0, 0] };
  assert.equal(ppThemeBits(tr, 1), 0b111, 'the twelve in PP_STD’s order; the ages are not among them');
  assert.equal(ppThemeBits(tr, 50), 0b1);
  const rates = ppThemeRates(tr);
  assert.deepEqual(rates.map(x => x.k), ['treasury', 'dark', 'legion', 'forum'], 'the most played first (62, 60, 16, 7)');
  assert.deepEqual(rates.find(x => x.k === 'legion'), { k: 'legion', w: 12, l: 3, d: 1, n: 16, r: 0.8, m: 1 });
  const bw = ppBestWorstTheme(tr, 3);
  assert.equal(bw.best.k, 'dark'); assert.equal(bw.worst.k, 'forum');
  assert.deepEqual(ppBestWorstTheme({ legion: [1, 1, 0] }, 3), { best: null, worst: null });
  assert.deepEqual(ppStats({}).civil, P.ppVal({}, 'civil'));
  assert.equal(Object.keys(ppStats({})).length, 26, 'the twenty stats and the six figures');
});

test('the save holds the themes won and mastered to the ladder record, and reads it only when a bit is new', () => {
  const tr = { treasury: [50, 1, 0], legion: [3, 0, 0] };
  const n = { ppw: 0b1111, ppm: 0b11 };
  ppThemeKeep(n, tr);
  assert.equal(n.ppw, 0b101, 'won: the Treasury and the Legion only');
  assert.equal(n.ppm, 0b1, 'mastered: the Treasury only');
  const z = { ppw: 3, ppm: 1 }; ppThemeKeep(z, {});
  assert.equal(z.ppw, undefined); assert.equal(z.ppm, undefined);
  assert.equal(ppThemeNew({ ppw: 1 }, { ppw: 1 }), false);
  assert.equal(ppThemeNew({ ppw: 3 }, { ppw: 1 }), true);
  assert.equal(ppThemeNew({ ppw: 1 }, { ppw: 3 }), false, 'fewer is no claim');
  assert.equal(ppThemeNew({ ppm: 1 }, {}), true);
  assert.equal(ppThemeNew({ ppw: 1 << 12 }, {}), false, 'past the twelve: nothing');
  const civic = read('functions/civic.js');
  assert.match(civic, /if \(ppC \|\| ppT[^)]*\) \{ const L = await read\('ppLadder\/' \+ who\.uid\), PR = ppRecord\(L && L\.exists \? ppLapisUp\(L\.data\(\)\) : \{\}\); if \(ppC\) ppCrateKeep\(n, PR\.c1\); if \(ppT\) ppThemeKeep\(n, PR\.tr\);/);
});

test('the game keeps the masters’ titles and the Polymath, from the start, with the rules’ twelve', () => {
  const js = read('game/parts/js/2026-12-22-par-pari-themes.js');
  assert.match(js, /^\/\*@eager: /, 'the first read and save must know the bits; Customise the titles');
  const std = JSON.parse(js.match(/const PPT_STD=(\[[^\]]+\]);/)[1].replace(/'/g, '"'));
  assert.deepEqual(std, [...PP_STD], 'the same twelve, in the same order');
  assert.equal(+js.match(/PPT_GOLD=(\d+)/)[1], PP.MASTER[PP.MASTER.length - 1], 'the gold laurel’s wins');
  /* run it with a stand-in game */
  const UNLOCKS = {}, UNLOCK_SOURCES = [], ACH = [], NORM_HOOKS = [], toasts = [], commits = [];
  const ctx = { UNLOCKS, UNLOCK_SOURCES, NORM_HOOKS, OBS: false, achYes: v => v ? 1 : 0, achDef: (...a) => ACH.push(a), clone: o => JSON.parse(JSON.stringify(o)),
    commit: n => { commits.push(n); ctx.S.nation = n; }, toast: x => toasts.push(x), S: { nation: { name: 'A' } }, window: {} };
  vm.createContext(ctx);
  vm.runInContext(js + ';this.pptSync=pptSync;', ctx);
  const plain = o => JSON.parse(JSON.stringify(o));   /* made in the vm: another realm's Object */
  assert.equal(Object.keys(UNLOCKS).length, 12);
  assert.deepEqual(plain(UNLOCKS['t-ppm-legion']), { k: 'title', n: 'the Master of the Legion', src: 'ppmaster' });
  assert.equal(UNLOCKS['t-ppm-court'].n, 'the Master of the Emperor’s Court');
  const src = UNLOCK_SOURCES[0];
  assert.deepEqual(plain(src.earned({ ppm: 0b101 })), ['t-ppm-treasury', 't-ppm-legion']);
  assert.match(src.how('t-ppm-legion'), /Win 50 Par Pari matches in the Legion/); assert.equal(src.how('t-x'), null);
  const [kind, id, tier, name, , , yes, o] = ACH[0];
  assert.deepEqual([kind, id, tier, name], ['odd', 'odd-pppolymath', 'g', 'Polymath of the Arena']);
  assert.equal(yes({ n: { ppw: PP_STD_ALL } }), 1); assert.equal(yes({ n: { ppw: PP_STD_ALL - 1 } }), 0);
  assert.equal(o.fm, 'bool');
  /* the nation as it is read: the bits kept, nothing else */
  const n = {}; NORM_HOOKS[0](n, { ppw: PP_STD_ALL + 4096, ppm: 'x' });
  assert.deepEqual(n, { ppw: PP_STD_ALL });
  /* the page tells it the record's themes: a new bit kept, a new title told */
  ctx.pptSync({ legion: [50, 2, 0] }); assert.equal(commits.length, 0, 'not before the nation’s own save is read'); assert.equal(toasts.length, 0);
  ctx.S.ownIn = true;
  ctx.pptSync({ legion: [50, 2, 0], forum: [1, 0, 0], dark: [9, 0, 0] });
  assert.equal(commits.length, 1);
  assert.equal(ctx.S.nation.ppw, 0b110); assert.equal(ctx.S.nation.ppm, 0b100);
  assert.match(toasts[0], /The Legion: fifty wins and its gold laurel\. A new title for Customise: the Master of the Legion\./);
  ctx.pptSync({ legion: [51, 2, 0], forum: [1, 0, 0] });
  assert.equal(commits.length, 1, 'nothing new: nothing saved');
  assert.match(read('game/parts/js/2026-12-20-par-pari.js'), /themes:tr=>pptSync\(tr\)/, 'lent to the page');
});

test('the server counts places and boards by theme: an index for every card’s order, the numbers kept out of the single-field indexes', () => {
  const ix = JSON.parse(read('firestore.indexes.json'));
  const has = (fields) => ix.indexes.some(i => i.collectionGroup === 'ppLadder' && i.fields.length === fields.length && i.fields.every((f, j) => f.fieldPath === fields[j][0] && f.order === fields[j][1]));
  for (const T of PP_THEMES) for (const id of T.c) {
    const c = ppCard(id);
    assert.ok(has([['ss', 'ASCENDING'], ['g', 'ASCENDING'], ['v.' + c.s, c.up ? 'DESCENDING' : 'ASCENDING']]), `${T.k}: ${id}`);
  }
  assert.ok(!ix.indexes.some(i => i.collectionGroup === 'ppLadder' && i.fields.some(f => f.fieldPath === 'hw')), 'the weekly hand’s indexes are gone');
  for (const f of ['v', 'tr', 'tq', 'cs']) assert.ok(ix.fieldOverrides.some(o => o.collectionGroup === 'ppLadder' && o.fieldPath === f && o.indexes.length === 0), f + ': not indexed alone');
  assert.ok(!ix.fieldOverrides.some(o => o.collectionGroup === 'ppLadder' && o.fieldPath === 'tk'), 'tk: indexed alone, for the themes’ boards');
  const srv = read('functions/parpari.js');
  assert.match(srv, /const better = id => \{ const c = ppCard\(id\), f = 'v\.' \+ c\.s, v = ppVal\(s, c\.s\); if \(c\.mid\) return nearer\(f, ppOff\(v\)\); return c\.up \? cnt\(group\.where\(f, '>', v\)\.orderBy\(f, 'desc'\)\) : cnt\(group\.where\(f, '<', v\)\.orderBy\(f, 'asc'\)\); \};/);
  assert.match(srv, /return season\.where\('g', '==', g\)\.orderBy\(f, c\.up \? 'desc' : 'asc'\)\.limit\(PP\.BOARD_C\)/);
  assert.match(srv, /return col\.where\(f, '>', w \* 1000\)\.orderBy\(f, 'desc'\)\.limit\(PP\.BOARD_T\)/);
});

test('the defence plays the theme: its two strongest cards in it, or the two chosen; the theme decides the match', () => {
  const sa = { mil: 90, sci: 10, tax: 50, health: 50, safety: 50 }, sb = { mil: 10, sci: 90, tax: 50, health: 50, safety: 50 };
  const hand = ppThemeCards('legion');
  const pa = ppAuto(hand, sa), pb = ppAuto(hand, sb);
  assert.ok(pa.includes(hand.indexOf('mil+')), 'the militarist lays its legions');
  assert.ok(pb.includes(hand.indexOf('sci+')), 'the scholar its siege engines');
  const r = ppResolve({ hand, pa, pb, sa, sb, rnd: ppRng(7) });
  assert.ok(r.c.filter(x => x.by === 'a' || x.by === 'b' || x.by === 'ab' || x.by === 'lot').every(x => hand.includes(x.c)), 'the cards laid and the Lot’s are the theme’s');
});

test('the balance report: every theme replayed with the computer nations of every region', () => {
  const doc = read('docs/par-pari-balance.md');
  assert.match(doc, /tools\/pp-theme-balance\.mjs/);
  for (const T of PP_THEMES) assert.ok(doc.includes(`| ${T.n} |`), T.n);
  assert.match(read('tools/pp-theme-balance.mjs'), /from '\.\.\/functions\/parpari-core\.js'/);
});
