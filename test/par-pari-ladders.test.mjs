// Par Pari's ladders (docs/par-pari.md › Ladders): each group's whole ranking this season, opened at the player's own
// place, and challenges from it. The rules (functions/parpari-core.js: ppChallenge, the challenge in ppSettle,
// ppMeetWhy, ppRankPlaces), the page (game/lazy/parpari.js with the rules' own lazy page: the ladder opened at my row,
// another ladder, more rows above and below, a challenge from a row to the match and back, a challenge refused), the
// chat's line and the index the ranking reads by. The server's own op is tested on the emulators
// (test/par-pari-ops.test.mjs). Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { PP, ppChallenge, ppSettle, ppMeetWhy, ppCanMeet, PP_MEET_WHY, ppRankPlaces, ppGain, ppDay, ppGroup, ppThemeCards, ppTake, ppCard } from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const NOW = PP.START + 3 * 86400000 + 3600000, DAY = ppDay(NOW);

test('a challenge: a bonus above (a Seal for every ten, at most ten), a tenth less for every ten below, nothing from a hundred below', () => {
  assert.deepEqual(ppChallenge(100, 100), { b: 0, x: 1 }, 'level');
  assert.deepEqual(ppChallenge(100, 109), { b: 0, x: 1 });
  assert.deepEqual(ppChallenge(100, 110), { b: 1, x: 1 });
  assert.deepEqual(ppChallenge(100, 175), { b: 7, x: 1 });
  assert.deepEqual(ppChallenge(100, 900), { b: PP.CH_MAX, x: 1 }, 'at most ten');
  assert.deepEqual(ppChallenge(100, 91), { b: 0, x: 1 }, 'under ten below: the whole win');
  assert.deepEqual(ppChallenge(100, 90), { b: 0, x: 0.9 });
  assert.deepEqual(ppChallenge(100, 50), { b: 0, x: 0.5 });
  assert.deepEqual(ppChallenge(200, 101), { b: 0, x: 0.1 });
  assert.deepEqual(ppChallenge(200, 100), { b: 0, x: 0 }, 'a hundred below: nothing');
  assert.deepEqual(ppChallenge(900, 0), { b: 0, x: 0 });
});

test('a challenge settled: the bonus or the share is taken on the whole win (the first win with it); a loss and the defence as ever', () => {
  const L = { s: 100, ss: 0, dd: DAY, at: NOW - 1000 };
  const plain = ppSettle(L, { role: 'a', res: 'w', opp: 150, now: NOW });
  assert.equal(plain.d, ppGain(100, 150) + PP.FIRST_WIN);
  const up = ppSettle(L, { role: 'a', res: 'w', opp: 150, ch: true, now: NOW });
  assert.equal(up.d, plain.d + 5, 'fifty above: five more');
  assert.equal(up.fw, true); assert.equal(up.L.fw, DAY);
  const L2 = { ...L, s: 200 };
  const half = ppSettle(L2, { role: 'a', res: 'w', opp: 150, ch: true, now: NOW });
  assert.equal(half.d, Math.round((ppGain(200, 150) + PP.FIRST_WIN) * 0.5), 'fifty below: half the whole win');
  assert.equal(half.fw, true, 'the first win is had');
  const none = ppSettle({ ...L, s: 260 }, { role: 'a', res: 'w', opp: 150, ch: true, now: NOW });
  assert.equal(none.d, 0, 'over a hundred below: nothing');
  assert.equal(none.fw, false); assert.equal(none.L.fw, 0, 'and the first win of the day is still to come');
  assert.equal(none.L.w, 1, 'a win all the same'); assert.equal(none.L.st, 1);
  assert.equal(ppSettle(L2, { role: 'a', res: 'l', opp: 150, ch: true, now: NOW }).d, ppSettle(L2, { role: 'a', res: 'l', opp: 150, now: NOW }).d, 'a loss costs what it always does');
  assert.equal(ppSettle(L2, { role: 'a', res: 'd', opp: 150, ch: true, now: NOW }).d, 0);
  assert.equal(ppSettle(L, { role: 'b', res: 'w', opp: 260, ch: true, now: NOW }).d, PP.DEF_WIN, 'the defence as ever');
  /* the first win already had today: the bonus on the win alone */
  assert.equal(ppSettle({ ...L, fw: DAY }, { role: 'a', res: 'w', opp: 150, ch: true, now: NOW }).d, ppGain(100, 150) + 5);
  /* a guest stops at the top of Vellum, challenge or not */
  assert.equal(ppSettle({ ...L, s: PP.GUEST_CAP - 3 }, { role: 'a', res: 'w', opp: PP.GUEST_CAP + 100, ch: true, guest: true, now: NOW }).d, 3);
});

test('why a nation of the ladder may not be met: the matching and a challenge alike', () => {
  const me = { u: 'me', g: 1, al: 'A1', dd: DAY, mt: ['met'] }, ok = { u: 'x', g: 1, al: 'B2', at: NOW - 1000, dd: DAY, df: 0 };
  assert.equal(ppMeetWhy(me, ok, NOW), ''); assert.equal(ppCanMeet(me, ok, NOW), true);
  const why = o => ppMeetWhy(me, { ...ok, ...o }, NOW);
  assert.equal(why({ u: 'me' }), 'self'); assert.equal(why({ g: 2 }), 'group'); assert.equal(why({ al: 'A1' }), 'ally');
  assert.equal(why({ u: 'met' }), 'met'); assert.equal(why({ at: NOW - PP.ASLEEP - 1 }), 'asleep'); assert.equal(why({ at: 0 }), 'asleep');
  assert.equal(why({ df: PP.ATTACKS }), 'busy'); assert.equal(why({ df: PP.ATTACKS, dd: DAY - 1 }), '', 'yesterday’s defences');
  assert.equal(ppMeetWhy(me, null, NOW), 'gone');
  for (const k of ['self', 'group', 'ally', 'met', 'asleep', 'busy', 'gone']) {
    assert.ok(Array.isArray(PP_MEET_WHY[k]) && PP_MEET_WHY[k][0] && /\.$/.test(PP_MEET_WHY[k][1]), k);
  }
  assert.ok(PP_MEET_WHY.busy[1].includes(String(PP.ATTACKS)));
});

test('a page’s places: equal Seals share one, counted on the whole ladder above and level with its first row', () => {
  assert.deepEqual(ppRankPlaces([50, 50, 40, 40, 30], 3, 2), [4, 4, 6, 6, 8]);
  assert.deepEqual(ppRankPlaces([50, 50, 40, 40, 30], 3, 4), [4, 4, 8, 8, 10], 'two more on 50 before the page');
  assert.deepEqual(ppRankPlaces([50, 50], 0, 10), [1, 1], 'all level');
  assert.deepEqual(ppRankPlaces([90, 80, 70], 0, 1), [1, 2, 3]);
  assert.deepEqual(ppRankPlaces([50, 40], 2, 0), [3, 4], 'a count below the page itself is read as the page');
  assert.deepEqual(ppRankPlaces([50, 40], null, 1), [null, null], 'a count missing: no places');
  assert.deepEqual(ppRankPlaces([], 0, 0), []);
});

test('the ranking reads by an index of its own, both ways; and the docs say how ladders and challenges work', () => {
  const ix = JSON.parse(read('firestore.indexes.json')).indexes.filter(x => x.collectionGroup === 'ppLadder').map(x => x.fields.map(f => f.fieldPath + ':' + f.order).join(','));
  assert.ok(ix.includes('ss:ASCENDING,g:ASCENDING,s:DESCENDING'), 'most first');
  assert.ok(ix.includes('ss:ASCENDING,g:ASCENDING,s:ASCENDING'), 'least first: the rows above');
  const doc = read('docs/par-pari.md');
  assert.match(doc, /^## Ladders$/m);
  assert.ok(doc.includes('`ppRank`'), 'the op');
  for (const k of ['CH_STEP', 'CH_MAX', 'RANK', 'RANK_UP']) assert.ok(doc.includes('PP.' + k), k);
});

/* ── the page ── */
const esc = v => { const s = String(v == null ? '' : v); return /[&<>"']/.test(s) ? s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) : s; };
const ordinal = k => k + ((k % 100 >= 11 && k % 100 <= 13) ? 'th' : (['th', 'st', 'nd', 'rd'][k % 10] || 'th'));
const tick = () => new Promise(r => setTimeout(r, 5));
/* the page's own objects are of its own realm: compared as plain data */
const plain = v => JSON.parse(JSON.stringify(v));
const STATS = { civil: 61, econ: 44, pol: 72, wealth: 58.25, equal: 47, health: 66, edu: 70, safety: 55, crime: 31, env: 52, relig: 38, cons: 41, happy: 63, mil: 29, corrupt: 22, tax: 47, culture: 68, tour: 49, sci: 74, weird: 12 };
function page(answers) {
  const win = { EdictumLazy: {}, matchMedia: () => ({ matches: false }), scrollTo() {}, scrollBy() {}, localStorage: { getItem: () => null, setItem() {} } };
  const doc = { documentElement: { dataset: { motion: 'reduce' } }, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null };
  const ctx = vm.createContext({ window: win, document: doc, setTimeout, clearTimeout, performance });
  vm.runInContext(read('game/lazy/ppcore.js'), ctx);
  vm.runInContext(read('game/lazy/parpari.js'), ctx);
  const core = win.EdictumLazy.ppcore({});
  const PRP = { st: null, at: 0, err: '', loading: false, busy: '', msg: '', pick: [], match: null, mine: 'a', show: 0, tick: 0, dealt: -1, dealtAt: 0, peek: false, seen: false, past: '',
    th: '', found: false, defTh: '', flip: 0, defs: false, bt: '', boards: false, bv: 'world', bg: -1, bd: {}, lad: {}, ladTo: 0, ch: null };
  const nation = { name: 'Aland', reg: 'meridian', s: { ...STATS }, flag: { p: 'tri-v' } };
  const calls = [];
  const S = { nation, uid: 'u1', view: 'parpari', db: { doc: () => ({ get: async () => ({ exists: false }) }) } };
  const G = {
    S, PRP, REG: { id: 'meridian' }, UI_D: {}, lang: () => 'en', esc, ordinal,
    regName: id => ({ meridian: 'Meridian', frostmarch: 'Frostmarch' }[id] || 'a distant region'), rel: () => 'just now', fmtDate: () => '1 Jan 2027',
    render: () => { G.renders++; }, renders: 0, toast() {},
    cbCall: async d => { calls.push(JSON.parse(JSON.stringify(d))); const a = answers[d.op]; if (a instanceof Error) throw a; return typeof a === 'function' ? a(d) : a; },
    alErrText: e => (e && e.message) || 'That did not work.', lzMod: n => n === 'ppcore' ? core : null,
    nations: () => [{ id: 'u1', n: nation, me: true }], findNation: () => null, obs: () => false,
    flagOf: (f, nm) => `<svg data-flag="${esc(nm)}"></svg>`, flagOfKey: (fk, nm) => fk ? `<svg data-fk="${esc(fk)}" data-nm="${esc(nm)}"></svg>` : ''
  };
  const m = win.EdictumLazy.parpari(G);
  const click = (prp, data = {}) => m.on({ type: 'click', preventDefault() {} }, { dataset: { prp, ...data } });
  return { m, G, PRP, calls, click, core };
}
const TH = 'legion', OFFER = [{ k: 'legion', why: 'day' }, { k: 'forum', why: 'home' }, { k: 'treasury', why: 'lot' }];
const state = (o = {}) => ({ now: NOW, w: 0, open: true, start: PP.START, s1: PP.S1, season: 0, ends: PP.S1, next: PP.START + PP.WEEK, day: TH, cup: 'court', offer: OFFER,
  me: { s: 140, g: 0, gn: 'Paper II', w: 6, l: 3, d: 1, st: 2, sh: 0, hi: 160, tickets: 7, toNext: 60, pl: 0 }, def: { f: {} }, matches: [], unseen: 0, reg: true, ...o });
const row = (u, nm, s, o = {}) => ({ u, nm, rg: 'frostmarch', s, g: ppGroup(s).g, w: 4, l: 2, d: 0, ...o });
/* Paper, opened at my place (140, 4th): Boss far above, Tops a little above, me, Low below, Ally (no), Floor far below */
const PAPER = [row('x1', 'Boss', 290, { p: 1, win: 39, loss: -12, b: 10 }), row('x2', 'Tops', 175, { p: 2, win: 35, loss: -17, b: 3, fk: 'abcdefgh12345678' }),
  row('x3', 'Level', 140, { p: 3, win: 34, loss: -18 }), row('u1', 'Aland', 140, { p: 3, me: 1, rg: 'meridian' }), row('x4', 'Low', 90, { p: 5, win: 16, loss: -20, x: 0.5 }),
  row('x5', 'Ally', 80, { p: 6, no: 'ally' }), row('x6', 'Floor', 20, { p: 7, win: 0, loss: -22, x: 0 })];

test('the ladder opens at my place: every row with its place, division and Seals, a Challenge with what a win and a loss do', async () => {
  const ans = { ppState: state(), ppRank: d => ({ g: 0, at: 'me', own: true, rows: PAPER, up: true, down: true, n: 1234 }) };
  const P = page(ans);
  P.m.view(); await tick();
  let h = P.m.view();
  assert.match(h, /data-prp="ladder" aria-pressed="false"><svg class="prb-ic"[^>]*>[\s\S]*?<span>Your ladder<\/span>/, 'Your ladder, beside the boards');
  P.click('ladder');
  assert.equal(P.PRP.boards, true); assert.equal(P.PRP.bv, 'group'); assert.equal(P.PRP.bg, 0);
  h = P.m.view();
  assert.match(h, /Reading the ladder…/);
  assert.deepEqual(P.calls.filter(c => c.op === 'ppRank'), [{ op: 'ppRank', g: 0, at: 'me' }]);
  await tick(); h = P.m.view();
  assert.equal(P.PRP.ladTo, 0, 'opened at my row once');
  assert.match(h, /data-prp="bv" data-v="group" aria-selected="true">Ladders</);
  assert.match(h, /aria-label="Ladder: Paper"/);
  assert.match(h, /<b class="num">1,234<\/b> nations in Paper/);
  assert.match(h, /a win against a nation above you pays a bonus, a Seal for every 10 Seals it stands above you, up to \+10/);
  assert.match(h, /data-prp="lad-up">Show the nations above</); assert.match(h, /data-prp="lad-down">Show more</);
  assert.equal((h.match(/class="prb-r prl-r/g) || []).length, PAPER.length);
  assert.match(h, /class="prb-r prl-r me"><span class="prb-n num">3<\/span>/, 'my row, level with Level: both 3rd');
  assert.match(h, /<span class="prb-n num">5<\/span>[\s\S]*?<b data-no-tr="">Low<\/b>/);
  assert.match(h, /data-prp="ch" data-u="x1" aria-label="Challenge Boss: a win gains 39 Seals, a loss costs 12">Challenge<\/button>/);
  assert.match(h, /<span class="num up">\+39<\/span> <span class="prl-or">or<\/span> <span class="num down">−12<\/span><\/span><span class="prl-tag up">\+10 challenge bonus<\/span>/);
  assert.match(h, /<span class="prl-tag down">a win pays 50%<\/span>/);
  assert.match(h, /class="btn small ghost" data-prp="ch" data-u="x6" aria-label="Challenge Floor: a win gains nothing, a loss costs 22"/, 'nothing to win: a quieter button');
  assert.match(h, /<span class="prl-tag down">a win pays nothing<\/span>/);
  assert.match(h, /class="prb-r prl-r prl-off">[\s\S]*?<b data-no-tr="">Ally<\/b>[\s\S]*?<span class="prl-act prl-no">Your ally<\/span>/);
  assert.doesNotMatch(h, /data-u="u1"/, 'no challenge of my own nation');
  assert.match(h, /data-fk="abcdefgh12345678"/, 'their flags');
  /* more above and below: the rows the server gives after the first and before the last, never twice */
  P.click('lad-up');
  assert.deepEqual(P.calls.at(-1), { op: 'ppRank', g: 0, before: [290, 'x1'] });
  await tick();
  P.PRP.lad[0].busy = '';
  const answer = d => d.after ? { g: 0, at: 'after', own: true, rows: [row('x6', 'Floor', 20, { p: 7 }), row('x7', 'Last', 0, { p: 8, no: 'asleep' })], up: true, down: false }
    : { g: 0, at: 'before', own: true, rows: [row('x0', 'King', 299, { p: 1, win: 40, loss: -12, b: 10 })], up: false, down: true };
  ans.ppRank = answer;
  P.click('lad-up'); await tick();
  P.click('lad-down'); await tick();
  assert.deepEqual(P.calls.slice(-2).map(c => c.before || c.after), [[290, 'x1'], [20, 'x6']]);
  const L = P.PRP.lad[0];
  assert.deepEqual(plain(L.rows.map(r => r.u)), ['x0', 'x1', 'x2', 'x3', 'u1', 'x4', 'x5', 'x6', 'x7']);
  assert.equal(L.up, false); assert.equal(L.down, false);
  h = P.m.view();
  assert.doesNotMatch(h, /data-prp="lad-up"/); assert.doesNotMatch(h, /data-prp="lad-down"/);
  assert.match(h, /<span class="prl-act prl-no">Away<\/span>/);
  assert.match(h, /data-prp="lad-me">Your place</, 'back to my place once the ladder has moved');
  /* out of matches today: no challenges */
  P.PRP.st.me.tickets = 0; h = P.m.view();
  assert.match(h, /You have no ranked matches left just now: challenge again from (12|00):00 UTC\./, 'from 12:00 UTC before noon, 00:00 UTC after it');
  assert.match(h, /data-prp="ch" data-u="x1"[^>]*disabled>Challenge/);
});

test('another ladder: opened at its top, to look at only', async () => {
  const P = page({ ppState: state(), ppRank: d => ({ g: d.g, at: 'top', own: false, rows: [row('x9', 'Vel', 700, { p: 1 }), row('x8', 'Vel2', 650, { p: 2 })], up: false, down: false, n: 2 }) });
  P.m.view(); await tick();
  P.click('ladder'); P.click('bg', { g: '2' }); P.m.view(); await tick();
  const h = P.m.view();
  assert.deepEqual(P.calls.filter(c => c.op === 'ppRank').at(-1), { op: 'ppRank', g: 2, at: 'me' }, 'the server opens another ladder at its top');
  assert.match(h, /You can look at every ladder, and challenge the nations of your own, Paper\./);
  assert.match(h, /<b data-no-tr="">Vel<\/b>/); assert.doesNotMatch(h, /data-prp="ch"/); assert.doesNotMatch(h, /prl-act/);
  assert.match(h, /data-prp="bg" data-g="2" aria-pressed="true"/);
});

test('a challenge: from the row to the three themes and the cards, sent with the nation; the match says so, and leads back to the ladder', async () => {
  const hand = ppThemeCards(TH), picks = [1, 3];
  const by = i => picks.includes(i) ? 'a' : i === 4 ? 'lot' : 'b', take = (id, a) => { const c = ppCard(id); return a === c.up ? [70, 40] : [40, 70]; };
  const c = [...picks, 0, 2, 4].map(i => { const [va, vb] = take(hand[i], by(i) !== 'b'); return { c: hand[i], by: by(i), va, vb, w: ppTake(hand[i], va, vb) }; });
  const match = { id: 'm1', w: 0, t: NOW, th: TH, pl: ['u1', 'x2'], c, sa: 3, sb: 2, win: 'a', ch: 1, cb: 3,
    A: { u: 'u1', nm: 'Aland', rg: 'meridian', s: 140, d: 38, g: 0, gn: 'Paper I', fw: 1 }, B: { u: 'x2', nm: 'Tops', rg: 'frostmarch', s: 175, d: -9, g: 0, gn: 'Paper II' } };
  const P = page({ ppState: state(), ppRank: () => ({ g: 0, at: 'me', own: true, rows: PAPER, up: false, down: false, n: 7 }), ppPlay: { match, me: { ...state().me, s: 178, tickets: 6 }, offer: OFFER } });
  P.m.view(); await tick();
  P.click('ladder'); P.m.view(); await tick(); P.m.view();
  P.click('ch', { u: 'x5' }); assert.equal(P.PRP.ch, null, 'an ally: no challenge');
  P.click('ch', { u: 'nope' }); assert.equal(P.PRP.ch, null);
  P.click('ch', { u: 'x2' });
  assert.equal(P.PRP.ch.u, 'x2'); assert.equal(P.PRP.boards, false); assert.equal(P.PRP.found, true, 'the themes face up at once');
  let h = P.m.view();
  assert.match(h, /aria-label="Your challenge"/);
  assert.match(h, /<p class="prl-chh"><svg[^>]*>[\s\S]*?<\/svg>Your challenge: <b data-no-tr="">Tops<\/b> <span class="prb-rg">Frostmarch<\/span><\/p>/);
  assert.match(h, /2nd in Paper, 35 Seals above you\. A win gains <b>\+35<\/b> Seals, a challenge bonus of \+3 with it; a loss costs <b>17<\/b>\./);
  assert.match(h, /Choose the theme of your challenge/);
  assert.match(h, /data-prp="ch-x">Cancel the challenge</);
  P.click('th', { k: TH }); h = P.m.view();
  assert.match(h, /Your challenge: <b data-no-tr="">Tops<\/b>/, 'over the cards too');
  assert.match(h, /Pick the two cards you think Aland beats <b data-no-tr="">Tops<\/b> with\./);
  P.click('pick', { i: '1' }); P.click('pick', { i: '3' }); h = P.m.view();
  assert.match(h, /Challenge <b data-no-tr="">Tops<\/b> in the Legion with <b>/);
  assert.match(h, /id="prp-play" data-prp="play">Challenge<\/button>/);
  P.click('play'); await tick();
  const sent = P.calls.find(x => x.op === 'ppPlay');
  assert.deepEqual(sent, { op: 'ppPlay', th: TH, p: [1, 3], foe: 'x2' });
  assert.equal(P.PRP.ch, null); assert.deepEqual(plain(P.PRP.lad), {}, 'the ladders read again after the match');
  h = P.m.view();
  assert.match(h, /<p class="prl-mch"><svg[^>]*>[\s\S]*?<\/svg>Your challenge<\/p>/);
  assert.match(h, /Challenge bonus: <b>\+3<\/b> Seals in that, for a nation above you/);
  assert.match(h, /data-prp="ladder">Back to the ladder</);
  /* the same match, seen by the defence */
  P.PRP.mine = 'b'; h = P.m.view();
  assert.match(h, /Aland challenged you<\/p>/); assert.doesNotMatch(h, /Challenge bonus/); assert.doesNotMatch(h, /Back to the ladder/);
  /* in the list */
  P.PRP.match = null;
  P.PRP.st.matches = [{ id: 'm1', t: NOW, role: 'a', them: { nm: 'Tops', rg: 'frostmarch' }, res: 'w', sc: [3, 2], d: 38, th: TH, ch: 1, seen: true },
    { id: 'm2', t: NOW, role: 'b', them: { nm: 'Boss', rg: 'frostmarch' }, res: 'w', sc: [3, 1], d: 5, ch: 1, seen: true }];
  h = P.m.view();
  assert.match(h, /You challenged <b>Tops<\/b>: won/); assert.match(h, /<b>Boss<\/b> challenged you: held/);
});

test('a challenge below: the share a win pays; cancelled; refused by the server (pp_foe): back to the themes, the ladder read again', async () => {
  const no = Object.assign(new Error('You have already met that nation today. Challenge it again tomorrow.'), { code: 'failed-precondition', details: { code: 'pp_foe', why: 'met' } });
  const P = page({ ppState: state(), ppRank: () => ({ g: 0, at: 'me', own: true, rows: PAPER, up: false, down: false, n: 7 }), ppPlay: no });
  P.m.view(); await tick();
  P.click('ladder'); P.m.view(); await tick(); P.m.view();
  P.click('ch', { u: 'x6' });
  let h = P.m.view();
  assert.match(h, /120 Seals below you\. A win gains <b>nothing<\/b>: the nation stands too far below you; a loss costs <b>22<\/b>\./);
  P.click('ch-x'); assert.equal(P.PRP.ch, null); assert.doesNotMatch(P.m.view(), /Your challenge/);
  P.click('ladder'); P.m.view(); await tick(); P.m.view();
  P.click('ch', { u: 'x4' });
  assert.match(P.m.view(), /50 Seals below you\. A win gains <b>\+16<\/b> Seals, 50% of a win, the nation being below you; a loss costs <b>20<\/b>\./);
  P.click('th', { k: TH }); P.click('pick', { i: '0' }); P.click('pick', { i: '2' }); P.click('play'); await tick();
  assert.equal(P.calls.find(x => x.op === 'ppPlay').foe, 'x4');
  assert.equal(P.PRP.ch, null); assert.equal(P.PRP.th, ''); assert.deepEqual(plain(P.PRP.pick), []);
  assert.equal(P.PRP.found, false, 'no draw yet: the themes wait for Find a match');
  assert.deepEqual(plain(P.PRP.lad), {});
  h = P.m.view();
  assert.match(h, /You have already met that nation today\. Challenge it again tomorrow\./);
  assert.match(h, /id="prp-find" data-prp="find">Find a match</);
  /* a nation with no Seals to lose: a loss costs nothing, in the row and over the themes */
  P.PRP.lad = {}; P.click('ladder'); P.m.view(); await tick(); P.m.view();
  P.PRP.lad[0].rows = [row('z0', 'Zero', 175, { p: 2, win: 34, loss: 0, b: 3 }), ...P.PRP.lad[0].rows.filter(r => r.me)];
  assert.match(P.m.view(), /aria-label="Challenge Zero: a win gains 34 Seals, a loss costs nothing"/);
  P.click('ch', { u: 'z0' });
  assert.match(P.m.view(), /A win gains <b>\+34<\/b> Seals, a challenge bonus of \+3 with it; a loss costs nothing\./);
});

test('the chat: a challenge’s line says so', async () => {
  const src = read('game/parts/js/2026-12-20-par-pari-chat.js');
  assert.ok(src.includes("...(v.ch===1?{ch:1}:{})"), 'kept from the line');
  assert.ok(src.includes("L.ch?(L.win?'A challenge':'A challenge, drawn')"), 'its header');
  const { ppLineText } = await import('../functions/parpari.js');
  const A = { nm: 'Aland', rg: 'meridian' }, B = { nm: 'Tops', rg: 'frostmarch' };
  assert.match(ppLineText(A, B, 3, 2, 'a', TH, true), /^Aland \([^)]+\) challenged Tops \([^)]+\) in Par Pari, in the Legion: won 3–2\.$/);
  assert.match(ppLineText(A, B, 1, 3, 'b', TH, true), /: lost 1–3\.$/);
  assert.match(ppLineText(A, B, 2, 2, '', '', true), /in Par Pari: a draw, 2–2\.$/);
  assert.match(ppLineText(A, B, 3, 2, 'a', TH), /^Aland \([^)]+\) beat Tops/, 'a match found by the matching as ever');
});
