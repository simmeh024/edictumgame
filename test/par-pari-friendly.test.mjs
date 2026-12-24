// Par Pari's friendly matches and the day's revenge (docs/par-pari.md › Friendly matches, › Revenge): who may be avenged
// and when, what a revenge leaves on the record, who a friendly match keeps out of the ranked ones, and the page: the
// buttons on the ladders, the alliance's board, the list and a match's result, the twelve themes, what is sent, and the
// button on another nation's page. The server's side is in test/par-pari-ops.test.mjs. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { PP, PP_STD, PP_MEET_WHY, PP_REVENGE_WHY, ppMeetWhy, ppRevengeWhy, ppFriends, ppFriendsOut, ppFriendsPut, ppSettle, ppRecord, ppRoll, ppDay, ppGain, ppThemeCards, ppCard, ppTake, ppDayStat } from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const NOW = PP.START + 3 * PP.DAY + 3600000, DAY = ppDay(NOW);
const lostMatch = (o = {}) => ({ t: NOW - 3600000, th: 'legion', win: 'b', sa: 1, sb: 3, A: { u: 'me', nm: 'Aland' }, B: { u: 'x', nm: 'Bland' }, ...o });

test('a revenge: for a match lost to a player’s nation, attacking or defending, in the last seven days, each once, one a UTC day', () => {
  const why = (m, L = {}, id = 'm1', now = NOW) => ppRevengeWhy(L, id, m, 'me', now);
  assert.equal(why(lostMatch()), '', 'my attack lost');
  assert.equal(why(lostMatch({ win: 'a', A: { u: 'x' }, B: { u: 'me' } })), '', 'my defence lost');
  assert.equal(why(lostMatch({ win: 'a' })), 'none', 'a win'); assert.equal(why(lostMatch({ win: '' })), 'none', 'a draw');
  assert.equal(why(lostMatch({ win: 'b', A: { u: 'x' }, B: { u: 'me' } })), 'none', 'my defence held');
  assert.equal(why(lostMatch({ A: { u: 'y' } })), 'none', 'not my match'); assert.equal(why(null), 'none');
  assert.equal(why(lostMatch({ fr: 1 })), 'none', 'a friendly match'); assert.equal(why(lostMatch({ npc: 1, B: { u: 'npc-a', npc: 1 } })), 'none', 'a computer nation');
  assert.equal(why(lostMatch({ B: { u: '', nm: 'A former nation' } })), 'none', 'a closed account');
  assert.equal(why(lostMatch({ t: NOW - PP.REVENGE_FOR })), '', 'seven days ago'); assert.equal(why(lostMatch({ t: NOW - PP.REVENGE_FOR - 1 })), 'old');
  assert.equal(why(lostMatch(), { rvd: DAY }), 'used'); assert.equal(why(lostMatch(), { rvd: DAY - 1 }), '', 'yesterday’s');
  assert.equal(why(lostMatch(), { rvm: ['m1'] }), 'done'); assert.equal(why(lostMatch(), { rvm: ['m2'] }), '');
  for (const k of ['none', 'done', 'old', 'used']) assert.match(PP_REVENGE_WHY[k], /\.$/, k);
});

test('a revenge played: the Seals of any match, the day and the match avenged on the record, through a new season too', () => {
  const L = { s: 100, ss: 0, dd: DAY, fw: DAY, at: NOW - 1000 };
  const plain = ppSettle(L, { role: 'a', res: 'w', opp: 150, now: NOW }), r = ppSettle(L, { role: 'a', res: 'w', opp: 150, rv: 'm1', now: NOW });
  assert.equal(r.d, plain.d); assert.equal(r.d, ppGain(100, 150)); assert.equal(r.L.rvd, DAY); assert.deepEqual(r.L.rvm, ['m1']); assert.equal(r.L.dn, 1);
  assert.equal(plain.L.rvd, 0); assert.deepEqual(plain.L.rvm, []);
  assert.equal(ppSettle(L, { role: 'b', res: 'w', opp: 150, rv: 'm1', now: NOW }).L.rvd, 0, 'the nation avenged keeps its own');
  /* one a day for a month: the ones a week can still ask for are remembered */
  let M = L; for (let i = 0; i < 30; i++) M = ppSettle(M, { role: 'a', res: 'l', opp: 100, rv: 'm' + i, now: NOW + i * PP.DAY }).L;
  assert.ok(M.rvm.length > PP.REVENGE_FOR / PP.DAY && M.rvm.length < 12, String(M.rvm.length)); assert.equal(M.rvm.at(-1), 'm29');
  const back = ppRecord(JSON.parse(JSON.stringify(M))); assert.deepEqual(back.rvm, M.rvm); assert.equal(back.rvd, M.rvd);
  assert.deepEqual(ppRoll(M, 1).rvm, M.rvm); assert.deepEqual(ppRecord({ rvm: ['ok', 'a/b', 7, ''] }).rvm, ['ok']);
  assert.equal(ppDayStat({ ...lostMatch(), rv: 1 }).rv, 1);
});

test('who is met: a revenge lifts met today and another group, nothing else; a friendly match keeps a nation out of the ranked ones that UTC day and the next', () => {
  const me = { u: 'me', g: 1, al: 'A1', dd: DAY, mt: ['met'], fm: ['pal'] }, ok = { u: 'x', g: 1, al: 'B2', at: NOW - 1000, dd: DAY, df: 0 };
  const why = (o, rv) => ppMeetWhy(me, { ...ok, ...o }, NOW, rv);
  assert.equal(why({ u: 'met' }), 'met'); assert.equal(why({ u: 'met' }, true), ''); assert.equal(why({ g: 2 }), 'group'); assert.equal(why({ g: 2 }, true), '');
  for (const rv of [false, true]) {
    assert.equal(why({ u: 'pal' }, rv), 'friend'); assert.equal(why({ al: 'A1' }, rv), 'ally'); assert.equal(why({ u: 'me' }, rv), 'self');
    assert.equal(why({ df: PP.ATTACKS }, rv), 'busy'); assert.equal(why({ at: 0 }, rv), 'asleep');
  }
  assert.deepEqual(ppFriends({ d: DAY, u: ['a', 'b', 'a'] }, NOW), ['a', 'b', 'a'], 'one a match, so its length is the count');
  assert.deepEqual(ppFriends({ d: DAY - 1, u: ['a'] }, NOW), [], 'yesterday’s'); assert.deepEqual(ppFriends(null, NOW), []); assert.deepEqual(ppFriends({ d: DAY, u: 'a' }, NOW), []);
  /* kept through midnight: one against pal at 23:55 and it is out at 00:05, and until the midnight after */
  const D = PP.DAY, late = (DAY + 1) * D - 300000, a = ppFriendsPut({ d: DAY, u: ['a'] }, 'pal', late);
  assert.deepEqual(a, { d: DAY, u: ['a', 'pal'], y: [] }); assert.deepEqual(ppFriendsOut(a, late), ['a', 'pal']);
  assert.deepEqual(ppFriendsOut(a, late + 600000), ['a', 'pal']); assert.deepEqual(ppFriends(a, late + 600000), [], 'ten new ones to play all the same');
  const b = ppFriendsPut(a, 'b', late + 600000); assert.deepEqual(b, { d: DAY + 1, u: ['b'], y: ['a', 'pal'] });
  assert.deepEqual(ppFriendsPut(b, 'a', late + 900000), { d: DAY + 1, u: ['b', 'a'], y: ['a', 'pal'] }, 'a second one leaves yesterday’s'); assert.deepEqual(ppFriendsOut(ppFriendsPut(b, 'a', late + 900000), late + 900000), ['b', 'a', 'pal']);
  assert.deepEqual(ppFriendsOut(b, late + D + 600000), ['b'], 'two days on, only the later ones'); assert.deepEqual(ppFriendsOut(a, late + D + 600000), []); assert.deepEqual(ppFriendsPut(a, 'c', late + D + 600000), { d: DAY + 2, u: ['c'], y: [] });
  assert.deepEqual(ppFriendsOut(null, NOW), []); assert.deepEqual(ppFriendsOut({ d: DAY, u: 'a', y: { a: 1 } }, NOW), []);
  for (const k of ['friend', 'next', 'off']) assert.ok(PP_MEET_WHY[k][0] && /\.$/.test(PP_MEET_WHY[k][1]), k);
});

/* ── the page ── */
const esc = v => { const s = String(v == null ? '' : v); return /[&<>"']/.test(s) ? s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) : s; };
const tick = () => new Promise(r => setTimeout(r, 5)), plain = v => JSON.parse(JSON.stringify(v));
const STATS = Object.fromEntries(['civil', 'econ', 'pol', 'wealth', 'equal', 'health', 'edu', 'safety', 'crime', 'env', 'relig', 'cons', 'happy', 'mil', 'corrupt', 'tax', 'culture', 'tour', 'sci', 'weird'].map((k, i) => [k, 30 + i * 2]));
function page(answers, opt = {}) {
  const win = { EdictumLazy: {}, matchMedia: () => ({ matches: false }), scrollTo() {}, scrollBy() {}, localStorage: { getItem: () => null, setItem() {} } };
  const doc = { documentElement: { dataset: { motion: 'reduce' } }, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null };
  const ctx = vm.createContext({ window: win, document: doc, setTimeout, clearTimeout, performance });
  vm.runInContext(read('game/lazy/ppcore.js'), ctx); vm.runInContext(read('game/lazy/parpari.js'), ctx);
  const core = win.EdictumLazy.ppcore({});
  const PRP = { st: null, at: 0, err: '', loading: false, busy: '', msg: '', pick: [], match: null, mine: 'a', show: 0, tick: 0, dealt: -1, dealtAt: 0, peek: false, seen: false, past: '',
    th: '', found: false, defTh: '', flip: 0, defs: false, bt: '', boards: false, bv: 'world', bg: -1, bd: {}, lad: {}, ladTo: 0, ch: null, want: null };
  const nation = { name: 'Aland', reg: 'meridian', s: { ...STATS }, flag: { p: 'tri-v' } }, calls = [], toasts = [], UI_D = {};
  const S = { nation, uid: 'me', view: 'parpari', db: { doc: p => ({ get: async () => opt.doc ? opt.doc(p) : { exists: false } }) } };
  const G = { S, PRP, REG: { id: 'meridian' }, UI_D, lang: () => opt.lang || 'en', esc, ordinal: k => k + 'th', regName: id => ({ meridian: 'Meridian', frostmarch: 'Frostmarch' }[id] || 'a distant region'),
    rel: () => 'just now', fmtDate: () => '1 Jan 2027', render() {}, toast: t => toasts.push(t), myAlly: () => true,
    cbCall: async d => { calls.push(plain(d)); const a = answers[d.op]; if (a instanceof Error) throw a; return typeof a === 'function' ? a(d) : a; },
    alErrText: e => (e && e.message) || 'That did not work.', lzMod: n => n === 'ppcore' ? core : null, nations: () => [{ id: 'me', n: nation, me: true }], findNation: () => null, obs: () => false, packBacks: () => [],
    flagOf: (f, nm) => `<svg data-flag="${esc(nm)}"></svg>`, flagOfKey: (fk, nm) => fk ? `<svg data-fk="${esc(fk)}" data-nm="${esc(nm)}"></svg>` : '' };
  const m = win.EdictumLazy.parpari(G);
  return { m, PRP, calls, toasts, UI_D, click: (prp, data = {}) => m.on({ type: 'click', preventDefault() {} }, { dataset: { prp, ...data } }) };
}
const TH = 'legion', OFFER = [{ k: 'legion', why: 'day' }, { k: 'forum', why: 'home' }, { k: 'treasury', why: 'lot' }];
const row = (o = {}) => ({ id: 'm1', t: NOW, role: 'a', them: { nm: 'Bland', rg: 'frostmarch', fk: 'abcdefgh12345678', u: 'x' }, res: 'l', sc: [1, 3], d: -18, th: TH, av: 1, seen: true, ...o });
const state = (o = {}) => ({ now: NOW, w: 0, open: true, start: PP.START, s1: PP.S1, season: 0, ends: PP.S1, next: PP.START + PP.WEEK, day: TH, cup: 'court', offer: OFFER,
  me: { s: 140, g: 0, gn: 'Paper II', w: 6, l: 3, d: 1, st: 2, sh: 0, hi: 160, tickets: 7, toNext: 60, pl: 0, rv: 1 }, def: { f: {} }, matches: [], unseen: 0, reg: true, fr: 10, ...o });
const matchOf = (th, o = {}) => {
  const hand = ppThemeCards(th), c = [0, 1, 2, 3, 4].map(i => { const a = i < 3, up = ppCard(hand[i]).up, [va, vb] = a === up ? [70, 40] : [40, 70]; return { c: hand[i], by: i < 2 ? 'a' : i < 4 ? 'b' : 'lot', va, vb, w: ppTake(hand[i], va, vb) }; });
  return { id: 'f1', w: 0, t: NOW, th, pl: ['me', 'x'], c, sa: 3, sb: 2, win: 'a', A: { u: 'me', nm: 'Aland', rg: 'meridian', s: 140, d: 0, g: 0, gn: 'Paper II' }, B: { u: 'x', nm: 'Bland', rg: 'frostmarch', fk: 'abcdefgh12345678', s: 700, d: 0, g: 2, gn: 'Vellum II' }, ...o };
};
const LAD = [{ u: 'x', nm: 'Bland', rg: 'frostmarch', s: 200, g: 0, w: 4, l: 2, d: 0, p: 1, win: 30, loss: -15 }, { u: 'al', nm: 'Ally', rg: 'meridian', s: 160, g: 0, w: 1, l: 1, d: 0, p: 2, no: 'ally' },
  { u: 'me', nm: 'Aland', rg: 'meridian', s: 140, g: 0, w: 6, l: 3, d: 1, p: 3, me: 1 }, { u: 'gone', nm: 'Gone', rg: 'meridian', s: 90, g: 0, w: 1, l: 1, d: 0, p: 4, no: 'gone' }];

test('a friendly match: a button on every nation of every ladder, any of the twelve themes, sent as ppFriendly; the result says nothing counts, and offers another', async () => {
  const P = page({ ppState: state(), ppRank: d => ({ g: d.g, at: 'me', own: d.g === 0, rows: d.g === 0 ? LAD : [{ ...LAD[0], u: 'v1', nm: 'Velour', win: undefined, loss: undefined }], up: false, down: false, n: 4 }),
    ppFriendly: { match: matchOf('market', { fr: 1 }), fr: 9 } });
  P.m.view(); await tick(); P.click('ladder'); P.m.view(); await tick();
  let h = P.m.view();
  const btn = u => new RegExp(`data-prp="fr" data-u="${u}"`);
  assert.match(h, btn('x')); assert.match(h, btn('al'), 'an ally too'); assert.doesNotMatch(h, btn('me')); assert.doesNotMatch(h, btn('gone'));
  assert.match(h, /<span class="prl-no">Your ally<\/span><button[^>]*>Friendly<\/button>/); assert.match(h, /aria-label="Friendly match against Bland">Friendly</);
  P.click('bg', { g: '2' }); P.m.view(); await tick(); h = P.m.view();
  assert.match(h, btn('v1'), 'another ladder'); assert.match(h, /A friendly match is open to any of them/);
  /* the alliance's board */
  P.PRP.pos = { al: [{ u: 'al', nm: 'Ally', rg: 'meridian', s: 160, w: 1, l: 1, d: 0 }] }; P.PRP.posW = 0; P.PRP.posAt = Date.now(); P.click('bv', { v: 'alliance' });
  h = P.m.view(); assert.match(h, btn('al')); assert.match(h, /play them in a friendly one, which moves no Seals/);
  /* over the themes: all twelve, none of the ages */
  P.click('fr', { u: 'al', nm: 'Ally', rg: 'meridian', fk: '' });
  assert.deepEqual(plain(P.PRP.ch), { k: 'fr', u: 'al', nm: 'Ally', rg: 'meridian' });
  h = P.m.view();
  assert.match(h, /aria-label="A friendly match"/); assert.match(h, /Friendly match: <b data-no-tr="">Ally<\/b>/); assert.match(h, /You have <b>10<\/b> friendly matches left today/); assert.match(h, /You cannot meet it in a ranked match today or tomorrow/);
  assert.equal((h.match(/class="prf-th"/g) || []).length, 12); for (const k of PP_STD) assert.ok(h.includes(`data-prp="th" data-k="${k}"`), k);
  assert.doesNotMatch(h, /data-prp="find"/);
  P.click('th', { k: 'golden' }); assert.equal(P.PRP.th, ''); P.click('th', { k: 'market' }); assert.equal(P.PRP.th, 'market', 'one that is not offered for the next ranked match');
  P.click('pick', { i: '0' }); P.click('pick', { i: '1' }); h = P.m.view();
  assert.match(h, /Play <b data-no-tr="">Ally<\/b> a friendly in the Market with <b>/); assert.match(h, /id="prp-play" data-prp="play">Play the friendly</);
  P.click('play'); await tick();
  assert.deepEqual(P.calls.find(x => x.op === 'ppFriendly'), { op: 'ppFriendly', th: 'market', p: [0, 1], foe: 'al' }); assert.ok(!P.calls.some(x => x.op === 'ppPlay'));
  assert.equal(P.PRP.ch, null); assert.equal(P.PRP.found, false); assert.equal(P.PRP.st.fr, 9); assert.equal(P.PRP.st.me.tickets, 7);
  h = P.m.view();
  assert.match(h, /A friendly match: no Seals, and neither nation’s record changes/); assert.match(h, /<p class="prl-mch">A friendly match<\/p>/); assert.match(h, /data-nm="Bland"[^>]*>Another friendly</);
  assert.doesNotMatch(h, /<b class="num">[^<]*<\/b> Seals · /); assert.doesNotMatch(h, /data-prp="next"/); assert.doesNotMatch(h, /in the Pot/);
});

test('a friendly match with no ranked match left; none left today; the nation of the next ranked match; a server that has none yet', async () => {
  const draw = { n: 5, sw: 1, cards: [{ at: 0, u: 'x', nm: 'Bland', rg: 'frostmarch', s: 150, g: 0, gn: 'Paper II', win: 20, loss: -18 }] };
  const P = page({ ppState: state({ me: { ...state().me, tickets: 0 } }) });
  P.m.view(); await tick();
  P.click('fr', { u: 'al', nm: 'Ally', rg: 'meridian' }); P.click('th', { k: 'market' }); P.click('pick', { i: '0' }); P.click('pick', { i: '1' });
  assert.match(P.m.view(), /id="prp-play" data-prp="play">Play the friendly</, 'it uses no ranked match'); assert.doesNotMatch(P.m.view(), /prp-out-of/);
  P.click('ch-x'); assert.equal(P.PRP.ch, null); assert.match(P.m.view(), /data-prp="find"/, 'and back to Find a match');
  const Q = page({ ppState: state({ fr: 0 }) }); Q.m.view(); await tick();
  Q.click('fr', { u: 'al', nm: 'Ally', rg: 'meridian' }); assert.equal(Q.PRP.ch, null); assert.match(Q.toasts[0], /your 10 friendly matches of today/);
  const R = page({ ppState: state({ draw }) }); R.m.view(); await tick();
  R.click('fr', { u: 'x', nm: 'Bland', rg: 'frostmarch' }); assert.equal(R.PRP.ch, null); assert.equal(R.toasts[0], PP_MEET_WHY.next[1]);
  R.click('fr', { u: 'al', nm: 'Ally', rg: 'meridian' }); R.click('ch-x'); assert.equal(R.PRP.found, true, 'the draw stands through a friendly match let go');
  const old = state(); delete old.fr; delete old.me.rv; old.matches = [row()];
  const O = page({ ppState: old, ppRank: () => ({ g: 0, at: 'me', own: true, rows: LAD, up: false, down: false, n: 4 }) }); O.m.view(); await tick(); O.click('ladder'); O.m.view(); await tick();
  const h = O.m.view(); assert.doesNotMatch(h, /data-prp="fr"/); assert.doesNotMatch(h, /data-prp="rv"/); assert.match(h, /<span class="prl-act prl-no">Your ally<\/span>/);
});

test('the revenge: beside a match lost, over the three themes, sent with the match; gone once taken; on the result of a match just lost', async () => {
  const won = matchOf(TH, { id: 'r1', rv: 1, sc: 1 }); won.A.d = 24;
  const P = page({ ppState: state({ matches: [row(), row({ id: 'm2', role: 'b', d: -9 }), row({ id: 'm3', res: 'w', av: undefined }), row({ id: 'm4', fr: 1, av: undefined, d: 0 }), row({ id: 'm5', rv: 1, role: 'b', res: 'w', av: undefined })] }),
    ppPlay: { match: won, me: { ...state().me, s: 164, tickets: 6, rv: 0 }, offer: OFFER } });
  P.m.view(); await tick();
  let h = P.m.view();
  assert.deepEqual([...h.matchAll(/data-prp="rv" data-id="(\w+)"/g)].map(x => x[1]), ['m1', 'm2']); assert.match(h, /You have a revenge today: one ranked match against a nation that beat you in the last 7 days/);
  assert.match(h, /Friendly against <b>Bland<\/b>: lost/); assert.match(h, /<span class="prp-md prf-no">no Seals<\/span>/); assert.match(h, /<b>Bland<\/b> sought revenge on you: held/);
  P.click('rv', { id: 'm3' }); assert.equal(P.PRP.ch, null, 'a match won');
  P.click('rv', { id: 'm1' }); assert.equal(P.PRP.ch.k, 'rv'); h = P.m.view();
  assert.match(h, /aria-label="Your revenge"/); assert.match(h, /Your revenge: <b data-no-tr="">Bland<\/b>/); assert.match(h, /It beat you <b>3–1<\/b> in the Legion\./); assert.match(h, /Choose the theme of your revenge/);
  P.click('th', { k: 'market' }); assert.equal(P.PRP.th, '', 'one of the three offered, as in any ranked match'); P.click('th', { k: TH }); P.click('pick', { i: '1' }); P.click('pick', { i: '3' }); h = P.m.view();
  assert.match(h, /Take revenge on <b data-no-tr="">Bland<\/b> in the Legion with <b>/); assert.match(h, /data-prp="play">Take revenge</);
  P.click('play'); await tick();
  assert.deepEqual(P.calls.find(x => x.op === 'ppPlay'), { op: 'ppPlay', th: TH, p: [1, 3], foe: 'x', rv: 'm1' });
  h = P.m.view(); assert.match(h, /<p class="prl-mch">Your revenge<\/p>/); assert.match(h, /<b class="num">\+24<\/b> Seals/); assert.doesNotMatch(h, /data-prp="rv"/, 'today’s is taken');
  P.PRP.mine = 'b'; assert.match(P.m.view(), /Aland sought revenge on you<\/p>/);
  /* a match just lost: the revenge on its result, once the list has come with it */
  const l = matchOf(TH, { id: 'l1', win: 'b' }); l.A.d = -18;
  const Q = page({ ppState: state({ matches: [row({ id: 'l1' })] }), ppPlay: { match: l, me: state().me, offer: OFFER } }); Q.m.view(); await tick();
  Q.PRP.found = true; Q.click('th', { k: TH }); Q.click('pick', { i: '0' }); Q.click('pick', { i: '1' }); Q.click('play'); await tick();
  h = Q.m.view(); assert.match(h, /prf-rvb" data-prp="rv" data-id="l1"[^>]*>Revenge</); Q.click('rv', { id: 'l1' }); assert.equal(Q.PRP.match, null); assert.equal(Q.PRP.ch.id, 'l1');
});

test('the revenge for a match the list no longer holds: the older losses, page by page, kept while the list is read again, let go once one is taken', async () => {
  const list = Array.from({ length: 20 }, (_, i) => row({ id: 'n' + i, t: NOW - i * 60000, res: 'w', av: undefined })), T0 = list[19].t, day = PP.DAY;
  const won = matchOf(TH, { id: 'r1', rv: 1, sc: 1 }); let st = state({ matches: list, older: T0 });
  const P = page({ ppState: () => st, ppLost: d => d.t === T0 ? { rows: [row({ id: 'o1', t: NOW - 2 * day, them: { nm: 'Oldfoe', rg: 'frostmarch', u: 'old' } })], next: NOW - 3 * day } : { rows: [row({ id: 'o1' }), row({ id: 'o2', t: NOW - 6 * day })], next: 0 },
    ppPlay: { match: won, me: { ...state().me, rv: 0 }, offer: OFFER } });
  P.m.view(); await tick(); let h = P.m.view();
  assert.match(h, /good for any match you lost in the last 7 days, also one from before this list/); assert.match(h, /data-prp="lost">Show older losses</); assert.ok(!P.calls.some(x => x.op === 'ppLost'), 'read only when asked for');
  P.click('lost'); assert.match(P.m.view(), /disabled>Looking…</); P.click('lost'); await tick(); h = P.m.view();
  assert.deepEqual(P.calls.filter(x => x.op === 'ppLost'), [{ op: 'ppLost', t: T0 }], 'pressed twice, asked once');
  assert.match(h, /<b>Oldfoe<\/b> beat you/); assert.match(h, /data-prp="rv" data-id="o1"/); assert.match(h, /data-prp="lost">Show more</);
  P.click('lost'); await tick(); h = P.m.view();
  assert.deepEqual([...h.matchAll(/data-prp="rv" data-id="(\w+)"/g)].map(x => x[1]), ['o1', 'o2'], 'each once'); assert.doesNotMatch(h, /data-prp="lost"/, 'the whole week is there');
  /* the list read again: a loss that dropped out of it joins the older ones, one that is in it is not there twice */
  st = state({ matches: [row({ id: 'l9' }), ...list.slice(0, 19)], older: list[18].t }); await P.m.load(true); await tick();
  st = state({ matches: [...list.slice(5), row({ id: 'z' })], older: 1 }); await P.m.load(true); await tick(); h = P.m.view();
  assert.deepEqual([...h.matchAll(/data-prp="rv" data-id="(\w+)"/g)].map(x => x[1]), ['z', 'l9', 'o1', 'o2']);
  P.click('rv', { id: 'o2' }); assert.deepEqual([P.PRP.ch.k, P.PRP.ch.id], ['rv', 'o2']);
  P.click('th', { k: TH }); P.click('pick', { i: '0' }); P.click('pick', { i: '1' }); P.click('play'); await tick();
  assert.equal(P.calls.find(x => x.op === 'ppPlay').rv, 'o2'); assert.equal(P.PRP.lost, null);
  /* twenty new matches: there may be others in between, so it is asked for again */
  const Q = page({ ppState: () => st, ppLost: { rows: [], next: 0 } }); st = state({ matches: list, older: T0 }); Q.m.view(); await tick(); Q.click('lost'); await tick();
  assert.match(Q.m.view(), /No older loss left to avenge in the last 7 days/);
  st = state({ matches: list.map(m => ({ ...m, id: 'x' + m.id })), older: T0 + 5 }); await Q.m.load(true); await tick(); assert.equal(Q.PRP.lost, null); assert.match(Q.m.view(), /Show older losses/);
  /* none to show: today's revenge taken, the list goes back the week by itself, or a server that says nothing of it */
  for (const o of [{ older: T0, me: { ...state().me, rv: 0 } }, {}]) { const R = page({ ppState: state({ matches: list, ...o }) }); R.m.view(); await tick(); assert.doesNotMatch(R.m.view(), /Older losses/); }
  /* the server could not be reached: said, and it may be pressed again */
  const E = page({ ppState: state({ matches: list, older: T0 }), ppLost: new Error('No connection.') }); E.m.view(); await tick(); E.click('lost'); await tick(); h = E.m.view(); assert.match(h, /No connection\./); assert.match(h, /data-prp="lost">Show older losses</);
});

test('a revenge refused: in the player’s words, and back to the themes', async () => {
  const no = (code, why) => Object.assign(new Error('x'), { details: { code, why } });
  for (const [e, say] of [[no('pp_revenge', 'used'), PP_REVENGE_WHY.used], [no('pp_foe', 'busy'), PP_MEET_WHY.busy[1]]]) {
    const P = page({ ppState: state({ matches: [row()] }), ppPlay: e }); P.m.view(); await tick();
    P.click('rv', { id: 'm1' }); P.click('th', { k: TH }); P.click('pick', { i: '0' }); P.click('pick', { i: '1' }); P.click('play'); await tick();
    assert.equal(P.PRP.ch, null); assert.equal(P.PRP.th, ''); assert.ok(P.m.view().includes(esc(say)), say);
  }
});

test('a past match offers a friendly against its nation; a nation’s page asks for one; the words in French and Spanish; the chat, the docs', async () => {
  const past = matchOf(TH, { id: 'p1' });
  const P = page({ ppState: state({ matches: [row({ id: 'p1', res: 'w', av: undefined })] }) }, { doc: () => ({ exists: true, data: () => past }) }); P.m.view(); await tick();
  P.click('see', { id: 'p1', r: 'a' }); await tick(); assert.match(P.m.view(), /data-prp="fr" data-u="x"[^>]*>Friendly match</);
  P.click('close'); P.PRP.want = { u: 'n1', nm: 'Neighbour', rg: 'meridian' }; const h = P.m.view();
  assert.equal(P.PRP.want, null); assert.match(h, /Friendly match: <b data-no-tr="">Neighbour<\/b>/);
  for (const lang of ['fr', 'es']) { const Q = page({ ppState: state() }, { lang }); Q.m.view(); for (const k of ['Friendly', 'Friendly match', 'Revenge', 'Take revenge', 'Choose a theme', 'Older losses', 'Show older losses', 'Recent friendly']) assert.ok(Q.UI_D[k] && Q.UI_D[k] !== k, lang + ' ' + k); }
  const part = read('game/parts/js/2026-12-20-par-pari.js'), chat = read('game/parts/js/2026-12-20-par-pari-chat.js');
  assert.ok(read('game/parts/js/0460-world-ranking.js').includes('${prpFriendBtn(x)}')); assert.match(part, /function prpFriendBtn\(x\)\{return x&&x\.n&&!x\.npc&&!x\.me&&!x\.prev/);
  assert.ok(chat.includes("...(v.rvg===1?{rv:1}:{})")); assert.ok(chat.includes("L.rv?(L.win?'A revenge':'A revenge, drawn')"));
  const doc = read('docs/par-pari.md');
  assert.match(doc, /^### Friendly matches$/m); assert.match(doc, /^### Revenge$/m); for (const k of ['PP.FRIENDLY', 'PP.REVENGE_FOR', '`ppFriendly', '`ppLost', 'pp_revenge', 'pp_friendly', 'rvd', 'rvm']) assert.ok(doc.includes(k), k);
});
