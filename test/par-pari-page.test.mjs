// Par Pari's page (game/lazy/parpari.js) on its own, with a stand-in G and the rules' own lazy page (game/lazy/ppcore.js):
// the four themes turned over at Find a match, the chosen theme's hand with the nation's own numbers and its place in
// its region, picking two, a match drawn from the
// server's answer, a past match seen from the defending side, the matches marked seen once, the days before Par Pari
// opens, refusals in the player's words, and the page's words in French. Also that the game's part puts the page in
// the menu under Abroad and in How to play. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { PP, PP_STATS, PP_DECK, ppCard, ppVal, ppTake, ppGroup, PP_TONES, PP_SEAL_TONES, ppUnlocksAt, ppThemeCards, ppThemeCard, PP_THEME } from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const esc = v => { const s = String(v == null ? '' : v); return /[&<>"']/.test(s) ? s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) : s; };
const ordinal = k => k + ((k % 100 >= 11 && k % 100 <= 13) ? 'th' : (['th', 'st', 'nd', 'rd'][k % 10] || 'th'));
const tick = () => new Promise(r => setTimeout(r, 5));
const STATS = { civil: 61, econ: 44, pol: 72, wealth: 58.25, equal: 47, health: 66, edu: 70, safety: 55, crime: 31, env: 52, relig: 38, cons: 41, happy: 63, mil: 29, corrupt: 22, tax: 47, culture: 68, tour: 49, sci: 74, weird: 12 };
const shift = d => Object.fromEntries(Object.entries(STATS).map(([k, v]) => [k, Math.max(0, Math.min(100, v + d))]));

function page(opt = {}) {
  const store = opt.store || {};
  const win = { EdictumLazy: {}, matchMedia: () => ({ matches: false }), scrollTo() {}, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); } } };
  const doc = { documentElement: { dataset: { motion: opt.motion ?? 'reduce' } }, getElementById: () => null, querySelectorAll: () => [] };
  const ctx = vm.createContext({ window: win, document: doc, setTimeout, clearTimeout, performance });
  vm.runInContext(read('game/lazy/ppcore.js'), ctx);
  vm.runInContext(read('game/lazy/parpari.js'), ctx);
  const core = win.EdictumLazy.ppcore({});
  let coreOver = null; /* the rules with something stood in for (over) */
  const PRP = { st: null, at: 0, err: '', loading: false, busy: '', msg: '', pick: [], match: null, mine: 'a', show: 0, tick: 0, dealt: -1, dealtAt: 0, peek: false, seen: false, past: '',
    th: '', found: false, defTh: '', flip: 0, defs: false, bt: '' };
  const nation = { name: 'Aland', reg: 'meridian', s: { ...STATS }, flag: { p: 'tri-v' } };
  const calls = [], toasts = [], reads = [], kept = [];
  const S = { nation, uid: 'u1', view: 'parpari', db: { doc: p => ({ get: async () => { reads.push(p); return opt.doc ? opt.doc(p) : { exists: false }; } }) } };
  const answers = opt.answers || {};
  const UI_D = opt.UI_D || {};
  const others = opt.others || [{ id: 'npc-a', n: { name: 'Nb', s: shift(5) }, npc: true }, { id: 'u3', n: { name: 'Cl', s: shift(-5) } }];
  const G = {
    S, PRP, REG: { id: 'meridian' }, UI_D, lang: () => opt.lang || 'en', esc, ordinal,
    resIco: r => `<i>${r}</i>`, regName: id => ({ meridian: 'Meridian', frostmarch: 'Frostmarch' }[id] || 'a distant region'), rel: () => 'just now', fmtDate: () => '1 Jan 2027',
    render: () => { G.renders++; }, renders: 0, toast: x => toasts.push(x),
    cbCall: async d => { calls.push(JSON.parse(JSON.stringify(d))); const a = answers[d.op]; if (a instanceof Error) throw a; return typeof a === 'function' ? a(d) : a; },
    alErrText: e => (e && e.message) || 'That did not work.', lzMod: n => n === 'ppcore' ? coreOver || core : null,
    nations: () => [...others, { id: 'u1', n: nation, me: true }], findNation: () => null, obs: () => false, back0: '<svg data-back0></svg>', cdKept: cd => kept.push(['seen', cd]), cdSaved: (cd, was) => kept.push(['saved', cd, was]), packBacks: () => opt.backs || [], packWins: () => opt.wins || [],
    flagOf: (f, nm) => `<svg data-flag="${esc(nm)}"></svg>`, flagOfKey: (fk, nm) => fk ? `<svg data-fk="${esc(fk)}" data-nm="${esc(nm)}"></svg>` : ''
  };
  const m = win.EdictumLazy.parpari(G);
  const click = (prp, data = {}) => m.on({ type: 'click', preventDefault() {} }, { dataset: { prp, ...data } });
  const over = o => { coreOver = o ? Object.assign({}, core, o) : null; };
  return { m, G, S, PRP, core, calls, toasts, reads, kept, UI_D, click, nation, store, over };
}
/* the themes offered: the Legion (the theme of the day), the Forum (Meridian's home ground), the Treasury (the Lot's), the Golden Mean (the middle way) */
const TH = 'legion', OFFER = [{ k: 'legion', why: 'day' }, { k: 'forum', why: 'home' }, { k: 'treasury', why: 'lot' }, { k: 'mean', why: 'mid' }];
const ppHand = () => ppThemeCards(TH);
const state = (o = {}) => ({ now: PP.START + 3600000, w: 0, open: true, start: PP.START, s1: PP.S1, season: 0, ends: PP.S1, next: PP.START + PP.WEEK,
  day: TH, cup: 'court', offer: OFFER,
  me: { s: 140, g: 0, gn: 'Paper II', w: 6, l: 3, d: 1, st: 2, sh: 0, hi: 160, tickets: 7, toNext: 60, pl: 0 }, def: { f: {} }, matches: [], unseen: 0, reg: true, ...o });
/* Find a match, then a theme: its five cards are dealt */
const deal = async (P, k = TH) => { P.click('find'); await tick(); P.click('th', { k }); };
/* a match Aland (A) wins 3–2: its two picks and the Lot, Bland's two picks */
function aWins(hand, picks = [1, 3]) {
  const by = i => picks.includes(i) ? 'a' : i === 4 ? 'lot' : 'b', take = (id, a) => { const c = ppCard(id); return a === c.up ? [70, 40] : [40, 70]; };
  const order = [...picks, ...[0, 1, 2, 3].filter(i => !picks.includes(i)), 4];
  const c = order.map(i => { const [va, vb] = take(hand[i], by(i) !== 'b'); return { c: hand[i], by: by(i), va, vb, w: ppTake(hand[i], va, vb) }; });
  return { id: 'm0000000000000000001', w: 0, t: PP.START + 7200000, th: TH, pl: ['u1', 'u2'], c, sa: 3, sb: 2, win: 'a',
    A: { u: 'u1', nm: 'Aland', rg: 'meridian', s: 290, d: 24, g: 1, gn: 'Parchment III', up: 1 },
    B: { u: 'u2', nm: 'Bland', rg: 'frostmarch', fk: 'abcdefgh12345678', s: 300, d: -9, g: 0, gn: 'Paper I' } };
}

test('the next match: four themes face down, turned over at Find a match; the theme chosen deals its five cards', async () => {
  const P = page({ motion: '', answers: { ppState: state() } });
  assert.match(P.m.view(), /Dealing the cards/);
  assert.equal(P.calls[0].op, 'ppState');
  await tick();
  assert.ok(P.G.renders >= 1, 'drawn again when the state came');
  let h = P.m.view();
  assert.match(h, /<h2 class="lbl-h">Your next match<\/h2>/);
  assert.match(h, /Theme of the day: <b>The Legion<\/b> · The Cup’s theme this week: <b>The Emperor’s Court<\/b>/);
  assert.match(h, /class="prt-offer prt-down"/, 'face down');
  assert.equal((h.match(/class="prt-tc[^"]*" data-prp="th"[^>]*aria-label="A theme, face down" disabled/g) || []).length, 4);
  assert.match(h, /id="prp-find" data-prp="find">Find a match</);
  assert.doesNotMatch(h, /class="prp-card /, 'no cards before a theme');
  P.click('pick', { i: '0' }); assert.equal(P.PRP.pick.length, 0, 'nothing to pick yet');
  P.click('th', { k: 'forum' }); assert.equal(P.PRP.th, '', 'nor a theme while face down');
  P.click('find'); await tick();
  h = P.m.view();
  assert.match(h, /class="prt-offer prt-turn"/, 'they turn over, one after another');
  assert.doesNotMatch(h, /id="prp-find"/);
  for (const o of OFFER) assert.ok(h.includes(`data-k="${o.k}"`) && h.includes(`<b class="prt-n">${esc(PP_THEME[o.k].n)}</b>`), o.k);
  assert.match(h, /<span class="prt-why">Theme of the day<\/span>[\s\S]*<span class="prt-why">Your home ground<\/span>[\s\S]*<span class="prt-why">Drawn by the Lot<\/span>[\s\S]*<span class="prt-why">The middle way<\/span>/);
  assert.match(h, /<i class="prt-line">Shields up\.<\/i>/, 'each its opening line');
  assert.ok(h.includes('<span>Largest Legions</span>'), 'and its cards’ names');
  P.click('th', { k: 'court' }); assert.equal(P.PRP.th, '', 'a theme not offered is not taken');
  P.click('th', { k: TH });
  h = P.m.view();
  const hand = ppHand(0);
  assert.match(h, /<div class="prt-band"[^>]*><span class="prt-bi"><svg[\s\S]*<p class="prt-why">Theme of the day<\/p><h2 class="prt-n">The Legion<\/h2><p class="prt-line"><i>Shields up\.<\/i>/);
  assert.match(h, /data-prp="th-back">Other themes</);
  assert.equal((h.match(/class="prp-card /g) || []).length, 5);
  assert.match(h, /class="prp-hand prp-deal" style="--prt-a:#7a1f1f;--prt-b:#f2c9b8"/, 'the hand is dealt in the theme’s colours: each card turns over in its turn');
  assert.equal((h.match(/<span class="prt-cb" aria-hidden="true"><svg/g) || []).length, 5, 'the theme’s emblem on every card');
  hand.forEach((id, i) => {
    const c = ppCard(id);
    assert.ok(h.includes(`<span class="prp-t">${esc(ppThemeCard(TH, id))}</span><span class="prp-n prt-st">${esc(c.t)} <span class="prt-ar" aria-hidden="true">${c.up ? '▲' : '▼'}</span>`), 'the theme’s name, the stat and ▲/▼ in small print: ' + c.t);
    assert.ok(h.includes(`prp-k-${c.kind}`), c.kind);
    assert.ok(h.includes(`>${ppVal(STATS, c.s).toFixed(1)}<`), 'its own number on ' + c.t);
    /* the place: Nb is 5 higher, Cl 5 lower: 2nd on a Most card, 2nd on a Least card too (Cl is lower) */
    assert.ok(h.includes(`2nd of 3 in Meridian`), 'its place in the region');
  });
  assert.equal((h.match(/>Your defence</g) || []).length, 2, 'the defence in the theme marked');
  assert.match(h, /Your defence in the Legion: <b>[^<]+<\/b> and <b>[^<]+<\/b>, your two strongest cards in it, chosen for you/);
  assert.match(h, /<p class="eyebrow">Preseason · every region together/);
  assert.match(h, />140</); assert.match(h, /Paper/); assert.match(h, /60 to Paper I\b/); assert.match(h, /7 of 25 left <small class="prp-more">\+18 at (12|00):00 UTC<\/small>/, 'when more come: back to 25 at noon and at 00:00 UTC');
  assert.match(h, /id="prp-play" data-prp="play" disabled/, 'Play waits for two cards');
  /* a second drawing deals nothing again; another theme deals its own */
  P.PRP.dealtAt = 0;
  assert.doesNotMatch(P.m.view(), /prp-deal/);
  P.click('th-back');
  h = P.m.view();
  assert.match(h, /class="prt-offer"/, 'the four themes, still face up'); assert.doesNotMatch(h, /class="prp-card /);
  P.click('th', { k: 'forum' });
  h = P.m.view();
  assert.match(h, /class="prp-hand prp-deal"/); assert.match(h, /<p class="prt-why">Your home ground<\/p><h2 class="prt-n">The Forum<\/h2>/);
  assert.ok(h.includes('>Freest Speech<'));
});

test('two cards picked (a third replaces the first), Play sends them, and the match the server decided is drawn', async () => {
  const hand = ppHand(0), match = aWins(hand), next = [{ k: 'forum', why: 'day' }, { k: 'tour', why: 'home' }, { k: 'dark', why: 'lot' }];
  const P = page({ answers: { ppState: state(), ppPlay: () => ({ match, me: { ...state().me, s: 290 + 24, gn: 'Parchment III', tickets: 6 }, offer: next }) } });
  P.m.view(); await tick(); await deal(P);
  P.click('pick', { i: '1' }); P.click('pick', { i: '4' }); P.click('pick', { i: '3' });
  assert.deepEqual([...P.PRP.pick], [4, 3]);
  P.click('pick', { i: '4' }); P.click('pick', { i: '1' });
  assert.deepEqual([...P.PRP.pick], [3, 1]);
  let h = P.m.view();
  assert.match(h, /id="prp-play" data-prp="play">Play</);
  assert.ok(h.includes(`Play in the Legion with <b>${esc(ppThemeCard(TH, hand[3]))}</b> and <b>${esc(ppThemeCard(TH, hand[1]))}</b>`));
  P.click('play'); await tick();
  assert.deepEqual(P.calls.find(c => c.op === 'ppPlay'), { op: 'ppPlay', th: TH, p: [1, 3] }, 'the theme and the picks, in order');
  assert.deepEqual(P.PRP.st.offer, next, 'the next match’s themes, from the answer');
  assert.equal(P.PRP.th, '', 'the next match chooses again');
  assert.equal(P.PRP.mine, 'a');
  assert.equal(P.PRP.show, 5, 'with motion reduced, every card at once');
  assert.equal(P.PRP.st.me.s, 314, 'the standing changes once the cards are shown');
  h = P.m.view();
  assert.match(h, /id="prp-match"/);
  assert.equal((h.match(/class="prp-pc /g) || []).length, 5);
  assert.deepEqual([...h.matchAll(/class="prp-by">([^<]+)</g)].map(x => x[1]), ['Your pick', 'Your pick', 'Their pick', 'Their pick', 'The Lot']);
  assert.match(h, /aria-label="3 to 2"/);
  assert.match(h, /<p class="prt-mband" style="--prt-a:#7a1f1f;--prt-b:#f2c9b8"><span class="prt-bi"><svg[\s\S]*<b>The Legion<\/b><i>Shields up\.<\/i><\/p>/, 'the theme over the match');
  assert.ok(h.includes(`<span class="prp-t">${esc(ppThemeCard(TH, match.c[0].c))}</span><span class="prp-n">${esc(ppCard(match.c[0].c).t)} · `), 'its cards by the theme’s names');
  assert.match(h, /Aland wins in the Legion/); assert.match(h, /\+24<\/b> Seals · Parchment III/); assert.match(h, /Promoted to Parchment III/);
  assert.match(h, /class="prp-motto2"><i lang="la">Par pari refertur/);
  assert.match(h, /data-fk="abcdefgh12345678"/, 'their flag by its key');
  assert.match(h, /data-flag="Aland"/, 'and the player’s own');
  assert.match(h, /A computer nation|Frostmarch/);
  assert.equal((h.match(/class="prp-seal"/g) || []).length, 3 + 2 + 1, 'a seal on each card won (three theirs, two the other’s), and on the winner');
  assert.match(h, /data-prp="next">Next match/);
  P.click('close');
  assert.equal(P.PRP.match, null);
  h = P.m.view();
  assert.match(h, /class="prt-offer prt-down"/, 'back to the new themes, face down: the draw lapsed with the match'); assert.ok(h.includes('data-k="dark"'), 'the new ones');
  assert.match(h, /id="prp-find" data-prp="find">Find a match</, 'Find a match draws again');
  assert.match(h, /<span class="prt-flag">A rare draw<\/span>/, 'a Dark Age is rare');
  /* Next match: draws at once */
  const finds = P.calls.filter(c => c.op === 'ppFind').length;
  P.m.start(match, 'a'); P.m.skip(); P.click('next'); await tick();
  assert.equal(P.PRP.match, null); assert.equal(P.PRP.found, true); assert.match(P.m.view(), /class="prt-offer"/);
  assert.equal(P.calls.filter(c => c.op === 'ppFind').length, finds + 1, 'Next match is Find a match');
});

test('a match turns card by card, and Skip shows the rest at once', async () => {
  const hand = ppHand(0), match = aWins(hand);
  const P = page({ motion: '', answers: { ppState: state(), ppPlay: { match, me: state().me } } });
  P.m.view(); await tick(); await deal(P);
  P.click('pick', { i: '1' }); P.click('pick', { i: '3' }); P.click('play'); await tick();
  assert.ok(P.PRP.tick, 'turning');
  assert.equal(P.PRP.show, 1);
  let h = P.m.view();
  assert.equal((h.match(/class="prp-pc /g) || []).length, 1);
  assert.match(h, /prp-pc prp-k-\w+ new/, 'the newest card turns');
  assert.match(h, /data-prp="skip">Skip/);
  assert.doesNotMatch(h, /prp-motto2/);
  P.click('skip');
  assert.equal(P.PRP.tick, 0); assert.equal(P.PRP.show, 5);
  h = P.m.view();
  assert.match(h, /prp-motto2/); assert.doesNotMatch(h, / new"/);
});

test('the matches, attacks and defences, marked new and told seen once; a past match seen from the defending side', async () => {
  const hand = ppHand(0), match = aWins(hand);
  const matches = [
    { id: 'm0000000000000000002', t: PP.START + 9e6, role: 'b', them: { nm: 'Cland', rg: 'frostmarch' }, res: 'l', sc: [2, 3], d: -9, seen: false },
    { id: 'm0000000000000000001', t: PP.START + 8e6, role: 'a', them: { nm: 'Bland', rg: 'frostmarch' }, res: 'w', sc: [3, 2], d: 24, up: 1, th: 'legion', seen: true }];
  const P = page({ answers: { ppState: state({ matches, unseen: 1 }), ppSeen: { ok: true } }, doc: p => ({ exists: true, data: () => match }) });
  P.m.view(); await tick();
  let h = P.m.view(); P.m.view();
  assert.match(h, /Defended against <b>Cland<\/b>: lost/); assert.match(h, /You beat <b>Bland<\/b>/);
  assert.equal((h.match(/>New</g) || []).length, 1);
  assert.match(h, />−9</); assert.match(h, />\+24 ▲</);
  assert.equal((h.match(/<span class="prt-mth"[^>]*><svg[\s\S]*?<\/svg>The Legion<\/span>/g) || []).length, 1, 'the theme it was played in');
  await tick();
  assert.equal(P.calls.filter(c => c.op === 'ppSeen').length, 1, 'told once');
  assert.equal(P.PRP.st.unseen, 0);
  /* Bland's view of the first match: Bland defended (B) */
  P.click('see', { id: 'm0000000000000000001', r: 'b' }); await tick();
  assert.deepEqual(P.reads, ['ppMatch/m0000000000000000001']);
  assert.equal(P.PRP.mine, 'b');
  h = P.m.view();
  assert.deepEqual([...h.matchAll(/class="prp-by">([^<]+)</g)].map(x => x[1]), ['Their pick', 'Their pick', 'Your pick', 'Your pick', 'The Lot']);
  assert.match(h, /Aland wins/, 'the side that won');
  assert.match(h, /−9<\/b> Seals · Paper I/);
  assert.doesNotMatch(h, /data-prp="next"/, 'a past match leads to no match from here');
  /* the numbers: the defender's own first */
  const first = match.c[0];
  assert.ok(h.indexOf(`data-to="${first.vb.toFixed(1)}"`) < h.indexOf(`data-to="${first.va.toFixed(1)}"`));
});

test('before Par Pari opens: a card back, the day it opens, the first hand face down until the player looks', async () => {
  const P = page({ answers: { ppState: state({ open: false, now: PP.START - 86400000, w: -1, season: 0 }), ppPlay: { match: null } } });
  P.m.view(); await tick();
  let h = P.m.view();
  assert.match(h, /Par Pari opens on Monday 14 December 2026 at 00:00 UTC/);
  assert.match(h, /The first day’s theme, The Legion, is dealt below/);
  assert.match(h, /<p class="prt-why">The first theme of the day<\/p><h2 class="prt-n">The Legion<\/h2>/);
  assert.match(h, /class="prp-hand prp-down"/);
  assert.equal((h.match(/data-prp="pick"[^>]*disabled/g) || []).length, 5, 'nothing to pick yet');
  assert.doesNotMatch(h, /id="prp-play"/);
  assert.doesNotMatch(h, /Higher wins<\/span><span class="prp-t">[^<]+<\/span><span class="prp-n">[^<]+<\/span><span class="prp-v num">[^<]+<\/span><span class="prp-pl">/, 'no places on cards face down');
  P.click('pick', { i: '0' });
  assert.equal(P.PRP.pick.length, 0);
  P.click('peek');
  h = P.m.view();
  assert.doesNotMatch(h, /prp-down/); assert.match(h, /Turn them back/);
  assert.match(h, /Every region together/);
});

test('the preseason says when Season I starts and where the player would start it; a season says when it ends and how the last one ended', async () => {
  const P = page({ answers: { ppState: state({ me: { ...state().me, s: 700, g: 2, gn: 'Vellum II', pl: 1 } }) } });
  P.m.view(); await tick();
  let h = P.m.view();
  assert.match(h, /<p class="eyebrow">Preseason · every region together/);
  assert.match(h, /class="prp-season prp-pre"/);
  assert.match(h, /Season I starts on Thursday 28 January 2027<\/b> at 00:00 UTC/);
  assert.match(h, /Paper and Parchment start in <b>Paper<\/b>; Vellum and Bronze start in <b>Parchment<\/b>; Marble, Lapis, Gold and Porphyry start in <b>Vellum<\/b>/);
  assert.match(h, /If the preseason ended now, you would start Season I in <b>Parchment<\/b>/);
  assert.doesNotMatch(h, /prp-last/, 'no last season yet');
  assert.ok(h.indexOf('prp-season') < h.indexOf('prp-me'), 'above the standing');
  const Q = page({ answers: { ppState: state({ season: 2, ends: Date.UTC(2027, 2, 28), me: { ...state().me, pl: 0, ls: { k: 1, g: 5, s: 1520, w: 30, l: 12, d: 2 } } }) } });
  Q.m.view(); await tick();
  h = Q.m.view();
  assert.match(h, /<p class="eyebrow">Season II · every region together/);
  assert.match(h, /Season II ends on <b>Sunday 28 March 2027<\/b> at 00:00 UTC, and Season III starts then\. A season lasts a month\./);
  assert.match(h, /If the season ended now, you would start Season III in <b>Paper<\/b>/);
  assert.match(h, /Your last season, Season I: ended in <b>Lapis<\/b> with 1520 Seals, 30 won, 12 lost, 2 drawn\./);
  assert.match(h, /Season I starts on Thursday 28 January 2027\. From then on a season lasts a month/, 'and How it works says so');
});

test('refusals in the player’s words; a day’s matches all played', async () => {
  const no = code => Object.assign(new Error('refused'), { code: 'failed-precondition', details: { code } });
  const P = page({ answers: { ppState: state(), ppPlay: no('pp_tickets'), ppDefend: no('pp_picks') } });
  assert.match(P.m.errText(no('pp_theme')), /That theme is no longer offered/);
  assert.match(P.m.errText(no('pp_closed')), /opens on Monday 14 December 2026/);
  assert.match(P.m.errText(Object.assign(no('nation_too_young'), { details: { code: 'nation_too_young', readyAt: Date.now() + 3600000 } })), /once it is a day old: from 1 Jan 2027, \d\d:\d\d UTC/);
  assert.equal(P.m.errText(new Error('Something else')), 'Something else');
  P.m.view(); await tick(); await deal(P);
  P.click('pick', { i: '0' }); P.click('pick', { i: '2' });
  P.click('play'); await tick();
  assert.match(P.PRP.msg, /^You have no ranked matches left just now\. 25 more at (12|00):00 UTC\.$/);
  assert.equal(P.PRP.st.me.tickets, 0);
  const h = P.m.view();
  assert.match(h, /id="prp-play" data-prp="play" disabled/);
  assert.match(h, /You have no ranked matches left just now\. 25 more at (12|00):00 UTC; your defence still plays/);
  P.click('defend'); await tick();
  assert.match(P.PRP.msg, /Pick two cards of the theme/);
  /* a theme no longer offered (the day turned, a match played elsewhere): put back, and the state read again */
  const ans = { ppState: state(), ppPlay: no('pp_theme') }, Q = page({ answers: ans });
  Q.m.view(); await tick(); await deal(Q);
  Q.click('pick', { i: '0' }); Q.click('pick', { i: '2' }); Q.click('play'); await tick();
  assert.match(Q.PRP.msg, /no longer offered/); assert.equal(Q.PRP.th, ''); assert.equal(Q.calls.filter(c => c.op === 'ppState').length, 2);
  /* and a state whose offer no longer has the theme chosen puts it back */
  Q.click('th', { k: 'forum' }); assert.equal(Q.PRP.th, 'forum');
  ans.ppState = state({ offer: [{ k: 'tour', why: 'day' }, { k: 'law', why: 'home' }, { k: 'green', why: 'lot' }] });
  await Q.m.load(true);
  assert.equal(Q.PRP.th, '');
});

test('the Card Studio before Vellum: open to look at, every piece to try, kept only once its group is reached', async () => {
  const P = page({ answers: { ppState: state() } });
  P.m.view(); await tick();
  let h = P.m.view();
  assert.match(h, /data-prp="studio" aria-pressed="false">.*Card Studio <small>opens at Vellum<\/small>/s, 'the button for everyone, with where it opens');
  assert.match(h, /class="prp-mini prp-fx-matte"><svg/, 'with the nation’s card back');
  P.click('studio');
  h = P.m.view();
  assert.match(h, /<section class="prp-studio"/); assert.doesNotMatch(h, /class="prp-hand/, 'the studio in place of the hand');
  assert.match(h, /opens when your nation reaches <b>Vellum<\/b>: 460 Seals to go/);
  for (const k of ['Back', 'Colours', 'Emblem', 'Frame', 'Seal', 'Finish']) assert.match(h, new RegExp(`<legend>${k}</legend>`));
  assert.equal((h.match(/class="prp-opt on"/g) || []).length, 6, 'the classic piece of each kind chosen');
  assert.ok((h.match(/class="prp-opt lock"/g) || []).length >= 40, 'the rest marked with the group that unlocks them');
  /* the page is drawn afresh as the Studio opens and when the server answers, and the focus is given back only to what has an id */
  const opts = h.match(/<button[^>]*data-prp="cd"[^>]*>/g) || [], ids = opts.map(x => (/ id="(prpo-[^"]+)"/.exec(x) || [])[1]); assert.ok(opts.length > 40 && ids.every(Boolean) && new Set(ids).size === ids.length, 'every option has an id of its own');
  const lz = readFileSync(new URL('../game/lazy/parpari.js', import.meta.url), 'utf8'); assert.equal((lz.match(/data-prp="cd"/g) || []).length, (lz.match(/ id="prpo-/g) || []).length, 'and so have the whole backs and the scenes of a win');
  assert.match(h, /data-v="lattice"[^>]*title="Lattice · Vellum"/);
  /* trying a piece shows it; an unknown one is ignored */
  P.click('cd', { k: 'b', v: 'sunburst' }); P.click('cd', { k: 'x', v: 'foil' }); P.click('cd', { k: 'b', v: 'nope' }); P.click('cd', { k: 'zz', v: 'lattice' }); P.click('cd', { k: '__proto__', v: 'x' });
  assert.deepEqual({ ...P.PRP.cdd }, { b: 'sunburst', w: '', x: 'foil' });
  h = P.m.view();
  assert.match(h, /class="prp-st-back prp-fx-foil"/); assert.match(h, /Reach Gold to keep this design/);
  P.click('cd-save'); await tick();
  assert.ok(!P.calls.some(c => c.op === 'ppDesign'), 'nothing sent: it would be refused');
  assert.match(P.PRP.msg, /Reach Gold to keep this design/);
  P.click('cd-reset');
  assert.match(P.m.view(), /This is your design/);
  P.click('studio');
  assert.match(P.m.view(), /class="prt-offer/, 'back to the next match');
});

test('the Card Studio: the backs that come with the Shop’s packs, one owned saved at any group, one not owned named by its pack', async () => {
  const backs = [{ w: 'delft', p: 'tulippack', own: true, pack: 'Tulip Mania Pack' }, { w: 'frost', p: 'winterpack', own: false, pack: 'Winter Pack' }];
  const P = page({ backs, answers: { ppState: state(), ppDesign: d => ({ ok: true, cd: d.cd, top: 1 }) } });
  P.m.view(); await tick(); P.click('studio');
  let h = P.m.view();
  assert.match(h, /<legend>Whole backs<\/legend>/); assert.match(h, /data-v="frost"[^>]*title="First Frost · Winter Pack"/);
  P.click('cd', { k: 'w', v: 'frost' }); h = P.m.view();
  assert.match(h, /First Frost comes with Winter Pack\. <button[^>]*data-act="shop-open" data-p="winterpack">See the pack/, 'tried here, with the way to its pack');
  P.click('cd-save'); await tick();
  assert.ok(!P.calls.some(c => c.op === 'ppDesign'), 'and not sent to be kept');
  P.click('cd', { k: 'w', v: 'delft' }); P.click('cd-save'); await tick();
  assert.equal(P.calls.find(c => c.op === 'ppDesign').cd.w, 'delft', 'the one owned is kept, before Vellum too');
  /* the Card Studio's card in Customise hears of it: classic until now, then the new design and what it was before */
  assert.deepEqual(JSON.parse(JSON.stringify(P.kept)), [['seen', null], ['saved', { w: 'delft' }, null]]);
  /* one won by a deed, not by this nation: the mountain is named, no pack, and it is not sent */
  const D = page({ backs: [{ w: 'mountain', p: '', own: false, pack: 'The Mountain of Faces' }], answers: { ppState: state() } }); D.m.view(); await tick(); D.click('studio'); D.click('cd', { k: 'w', v: 'mountain' });
  h = D.m.view(); assert.match(h, /Carved in Stone is for the ten nations that gave the most to their region’s Mountain of Faces\. <button[^>]*data-v="wonder">See the wonders/); assert.doesNotMatch(h, /See the pack/);
  D.click('cd-save'); await tick(); assert.ok(!D.calls.some(c => c.op === 'ppDesign'));
  const C2 = page({ backs: [{ w: 'climb', p: 'climb', own: false, pack: 'the Great Renovation' }], answers: { ppState: state() } }); C2.m.view(); await tick(); C2.click('studio'); C2.click('cd', { k: 'w', v: 'climb' });
  assert.match(C2.m.view(), /Bartholomew’s Climb is for the first three nations of each team at their region’s Great Renovation\./);
  /* no packs on sale and none owned: no row */
  const Q = page({ answers: { ppState: state() } }); Q.m.view(); await tick(); Q.click('studio'); assert.doesNotMatch(Q.m.view(), /Whole backs/);
});

test('the Card Studio: what plays when you win, a Club reward, kept once it is open and told why before', async () => {
  const wins = [{ a: 'gold', id: 'pa-gold', n: 'Gold for the Winner', own: false }];
  const P = page({ wins, answers: { ppState: state(), ppDesign: d => ({ ok: true, cd: d.cd, top: 1 }) } });
  P.m.view(); await tick(); P.click('studio');
  assert.match(P.m.view(), /<legend>When you win<\/legend>/);
  P.click('cd', { k: 'a', v: 'gold' });
  assert.match(P.m.view(), /Gold for the Winner is a Club reward for your rank in Par Pari\. <button[^>]*data-act="pcl-room" data-id="pa-gold">See the Club’s room/, 'tried here, with the way to the Club’s room');
  P.click('cd-save'); await tick();
  assert.ok(!P.calls.some(c => c.op === 'ppDesign'), 'and not sent to be kept');
  wins[0].own = true; P.click('cd', { k: 'a', v: 'gold' }); P.click('cd-save'); await tick();
  assert.equal(P.calls.find(c => c.op === 'ppDesign').cd.a, 'gold', 'the one that is open is kept');
  /* none to show: no row */
  const Q = page({ answers: { ppState: state() } }); Q.m.view(); await tick(); Q.click('studio'); assert.doesNotMatch(Q.m.view(), /When you win/);
});

test('the Card Studio from Vellum: a design saved with the server, worn by the hand, the match and its seals', async () => {
  const me = { ...state().me, s: 1020, g: 3, gn: 'Bronze II', top: 3, cd: { b: 'classic', t: 'aubergine', e: 'pp', f: 'plain', s: 'red', x: 'matte' } };
  const hand = ppHand(0), match = aWins(hand);
  match.A.cd = { b: 'meander', t: 'bronze', s: 'black' }; match.B.cd = { b: 'imperial', t: 'imperial', s: 'porphyry', x: 'holo' };
  const P = page({ answers: { ppState: state({ me }), ppDesign: d => ({ ok: true, cd: { ...me.cd, ...d.cd }, top: 3 }),
    ppPlay: () => ({ match, me: { ...me, s: 1210, top: 4 } }) } });
  P.m.view(); await tick();
  P.click('studio');
  let h = P.m.view();
  assert.doesNotMatch(h, /opens when your nation reaches/); assert.match(h, /to every nation you meet/);
  assert.match(h, /✓ yours<\/b><\/li>\s*<li class="">/, 'Vellum and Bronze won, Marble not yet');
  P.click('cd', { k: 'b', v: 'meander' }); P.click('cd', { k: 't', v: 'bronze' }); P.click('cd', { k: 'f', v: 'rope' }); P.click('cd', { k: 's', v: 'black' });
  assert.match(P.m.view(), /Not saved yet/);
  P.click('cd-save'); await tick();
  assert.deepEqual(P.calls.find(c => c.op === 'ppDesign').cd, { b: 'meander', t: 'bronze', f: 'rope', s: 'black' }, 'only what differs from the classic look');
  assert.match(P.toasts.at(-1), /Your cards are saved/);
  assert.equal(P.PRP.cdd, null); assert.equal(P.PRP.st.me.cd.b, 'meander');
  /* the hand wears it: the frame on every face, the back in its colours */
  P.click('studio'); await deal(P);
  h = P.m.view();
  assert.equal((h.match(/class="prp-card prp-k-\w+ prp-fr-rope prp-fx-matte/g) || []).length, 5);
  assert.ok(h.includes(PP_TONES.bronze[0]), 'the back in bronze');
  /* a match: each side's back beside its name, its own seal on the cards it took; reaching Marble tells of new pieces */
  P.click('pick', { i: '1' }); P.click('pick', { i: '3' }); P.click('play'); await tick();
  h = P.m.view();
  assert.equal((h.match(/class="prp-side[^"]*">\s*<span class="prp-mini/g) || []).length, 2, 'both sides show their card back');
  assert.match(h, /class="prp-mini prp-fx-holo"/, 'theirs with its holographic finish');
  assert.equal((h.match(new RegExp(PP_SEAL_TONES.black[0], 'g')) || []).length, 3 + 1, 'black wax on its three cards and the winner');
  assert.equal((h.match(new RegExp(PP_SEAL_TONES.porphyry[0], 'g')) || []).length, 2, 'porphyry wax on the other’s two');
  assert.match(h, new RegExp(`New in the Card Studio: <b>${ppUnlocksAt(4).length} pieces</b> for reaching Marble`));
  P.click('studio');
  assert.equal(P.PRP.match, null); assert.ok(P.PRP.studio, 'the notice opens the studio');
});

test('the Card Studio’s refusals in the player’s words', () => {
  const no = (code, x = {}) => Object.assign(new Error('refused'), { code: 'failed-precondition', details: { code, ...x } });
  const P = page({ answers: { ppState: state() } });
  assert.equal(P.m.errText(no('pp_locked', { need: 6 })), 'That piece is unlocked by reaching Gold.');
  assert.equal(P.m.errText(no('pp_locked', { need: 'x' })), 'That piece is not unlocked yet.');
  assert.equal(P.m.errText(no('pp_design')), 'That is not a piece of the Card Studio.');
});

test('the tutorial: an invitation for a new nation, three practice games against Ludus Magnus, nothing sent, nothing counted', async () => {
  const P = page({ answers: { ppState: state({ me: { ...state().me, s: 0, w: 0, l: 0, d: 0, tickets: 10 } }) } });
  P.m.view(); await tick();
  let h = P.m.view();
  assert.match(h, /<section class="prp-tu-inv"[\s\S]*New to Par Pari\?[\s\S]*data-prp="tu" data-k="0">Start the tutorial/);
  assert.match(h, /data-prp="tu" data-k="0" aria-pressed="false"><span>Tutorial <small>0 of 3<\/small>/, 'and a button beside the Card Studio');
  assert.match(h, /class="prt-offer/, 'the next match is still there');
  const hand = ppThemeCards(P.core.PP_TUTOR.TH[0]), sa = P.nation.s;
  assert.deepEqual([...P.core.PP_TUTOR.TH], ['treasury', 'legion', 'games'], 'a theme for each practice game');
  /* practice 1: the two strongest marked */
  P.click('tu', { k: '0' });
  h = P.m.view();
  assert.doesNotMatch(h, /prp-tu-inv/); assert.match(h, /Practice 1 of 3 · nothing counts/); assert.match(h, /<h2>Lay your strengths<\/h2>/);
  assert.match(h, /this one is played <b>in the Treasury<\/b>/); assert.match(h, /<h2 class="prt-n">The Treasury<\/h2>/);
  assert.ok(h.includes('>Fullest Coffers<'), 'the theme’s names on the practice cards');
  assert.match(h, /<b>The Magister<\/b>/);
  const hint = P.core.ppAuto(hand, sa);
  assert.equal((h.match(/class="prp-card [^"]* hint"/g) || []).length, 2, 'two cards marked');
  for (const i of hint) assert.match(h, new RegExp(`hint" data-prp="pick" data-i="${i}"`));
  assert.doesNotMatch(h, />Your defence</, 'no defence hand in practice');
  assert.match(h, /id="prp-tu-play" data-prp="tu-play" disabled/);
  P.click('pick', { i: String(hint[0]) }); P.click('pick', { i: String(hint[1]) });
  assert.match(P.m.view(), /id="prp-tu-play" data-prp="tu-play">Play the practice match/);
  P.click('tu-play'); await tick();
  assert.equal(P.PRP.match.tu, 1); assert.equal(P.PRP.match.win, 'a'); assert.equal(P.PRP.match.B.nm, 'Ludus Magnus'); assert.equal(P.PRP.match.th, 'treasury');
  h = P.m.view();
  assert.match(h, /class="prp-match prp-tu-match"/); assert.match(h, /aria-label="3 to 2"/);
  assert.match(h, /Practice: no Seals, none of your matches/); assert.doesNotMatch(h, /<b class="num">[+−±]/, 'no Seals shown');
  assert.match(h, /A training school/); assert.match(h, /class="prp-tu-fl"><svg/);
  assert.match(h, /That is the heart of it/);
  assert.match(h, /data-prp="tu-again">Play it again[\s\S]*data-prp="tu-next">Next practice game/);
  assert.doesNotMatch(h, /data-prp="again"|data-prp="close"/);
  /* practice 2: the tutor's two cards shown */
  P.click('tu-next');
  assert.deepEqual(JSON.parse(P.store['edictum.prp.tu.u1']), { n: 1 }, 'progress kept in this browser');
  h = P.m.view();
  assert.match(h, /Practice 2 of 3/); assert.equal((h.match(/class="prp-card [^"]* their"/g) || []).length, 2);
  assert.match(h, /<h2 class="prt-n">The Legion<\/h2>/);
  assert.match(h, /<li class="done"><span class="num">1<\/span>/);
  const hint2 = P.core.ppAuto(ppThemeCards('legion'), sa);
  P.click('pick', { i: String(hint2[0]) }); P.click('pick', { i: String(hint2[1]) }); P.click('tu-play'); await tick();
  assert.ok(P.PRP.match.c.some(c => c.by === 'sd'), 'level after the Lot: sudden death');
  assert.match(P.m.view(), /sudden death turned more cards/);
  /* played again: a new match from the same lesson */
  P.click('tu-again');
  assert.equal(P.PRP.match, null); assert.equal(P.PRP.tu.k, 1); assert.equal(P.PRP.tu.n, 1);
  P.click('pick', { i: '0' }); P.click('pick', { i: '1' }); P.click('tu-play'); await tick(); P.click('tu-next');
  /* practice 3: on its own */
  h = P.m.view();
  assert.match(h, /Practice 3 of 3/); assert.match(h, /<h2>On your own<\/h2>/); assert.doesNotMatch(h, / hint"| their"/);
  assert.match(h, /<h2 class="prt-n">Bread and Games<\/h2>/);
  P.click('pick', { i: '2' }); P.click('pick', { i: '4' }); P.click('tu-play'); await tick();
  assert.match(P.m.view(), new RegExp(`${PP.WIN} Seals[\\s\\S]*${PP.LOSS}|${PP.LOSS} Seals[\\s\\S]*${PP.WIN}`), 'what a ranked match would have cost or earned');
  assert.match(P.m.view(), /data-prp="tu-next">Finish the tutorial/);
  P.click('tu-next');
  h = P.m.view();
  assert.match(h, /<h2>You know the ropes<\/h2>/); assert.match(h, /Tutorial <small>done<\/small>/);
  assert.deepEqual(JSON.parse(P.store['edictum.prp.tu.u1']), { n: 3 });
  assert.deepEqual(P.calls.map(c => c.op), ['ppState'], 'nothing sent: no ranked match, no Seals');
  assert.equal(P.PRP.st.me.tickets, 10);
  P.click('tu-end');
  h = P.m.view();
  assert.equal(P.PRP.tu, null); assert.match(h, /class="prt-offer/); assert.doesNotMatch(h, /prp-tu-inv/, 'no invitation once done');
});

test('the tutorial’s invitation: only for a nation that has not played, until it says Not now; the button always', async () => {
  const P = page({ answers: { ppState: state() } });
  P.m.view(); await tick();
  assert.doesNotMatch(P.m.view(), /prp-tu-inv/, 'it has played');
  assert.match(P.m.view(), /data-prp="tu" data-k="0"[^>]*><span>Tutorial <small>0 of 3/);
  const Q = page({ store: { 'edictum.prp.tu.u1': '{"n":1}' }, answers: { ppState: state({ me: { ...state().me, w: 0, l: 0, d: 0 } }) } });
  Q.m.view(); await tick();
  assert.match(Q.m.view(), /data-prp="tu" data-k="1">Go on with the tutorial/);
  assert.match(Q.m.view(), /Tutorial <small>1 of 3/);
  Q.click('tu-off');
  assert.deepEqual(JSON.parse(Q.store['edictum.prp.tu.u1']), { n: 1, off: 1 });
  assert.doesNotMatch(Q.m.view(), /prp-tu-inv/);
  Q.click('tu', { k: '1' });
  assert.match(Q.m.view(), /Practice 2 of 3/, 'the button goes on where it stopped');
  Q.click('tu-end'); Q.click('tu', { k: '7' });
  assert.equal(Q.PRP.tu.k, 0, 'past the end: from the start');
  /* a broken store: from the start, nothing thrown */
  const R = page({ store: { 'edictum.prp.tu.u1': '{not json' }, answers: { ppState: state({ me: { ...state().me, w: 0, l: 0, d: 0 } }) } });
  R.m.view(); await tick();
  assert.match(R.m.view(), /Start the tutorial/);
});

test('the card art: every face of the deck (the twenty stats and the six figures) has its own painted window, ids never repeat, nothing of a player’s in it', async () => {
  const P = page({ answers: { ppState: state() } });
  P.nation.name = '<script>alert(1)</script> "Valoria"';
  P.m.view(); await tick();
  assert.equal(P.PRP.st.open, true);
  const ids = PP_DECK.flatMap(s => [s + '+', s + '-']), motifs = new Map();
  /* the theme's five cards stood in for by any five, so that every face is drawn */
  let five = ids.slice(0, 5);
  P.over({ ppThemeCards: () => five.slice() });
  P.PRP.th = TH;
  for (let i = 0; i < ids.length; i += 5) {
    five = ids.slice(i, i + 5);
    while (five.length < 5) five.push(ids[five.length]); /* the last five filled up with the first faces */
    const h = P.m.view(), arts = h.match(/<span class="prp-art" aria-hidden="true">[\s\S]*?<\/svg><span class="prp-dir">[^<]*<\/span>/g) || [];
    assert.equal(arts.length, 5, 'a window on each face');
    arts.forEach((a, k) => {
      const c = ppCard(five[k]);
      assert.match(a, /<svg class="prp-art-bg" viewBox="0 0 120 72" preserveAspectRatio="xMidYMid slice"/, 'the landscape fills the window');
      assert.match(a, /<svg class="prp-art-m" viewBox="[^"]+" preserveAspectRatio="xMidYMid meet"/, 'the motif is always whole');
      assert.ok(a.includes(`<span class="prp-dir">${c.up ? 'Higher wins' : 'Lower wins'}</span>`), c.t);
      assert.doesNotMatch(a, /script|Valoria|alert/, 'fixed shapes only');
      const motif = (a.match(/<g fill="url\(#prpA\d+m\)">([\s\S]*?)<\/g><\/g><\/svg>/) || [])[1];
      assert.ok(motif && motif.length > 200, c.t + ': a motif of its own');
      motifs.set(five[k], motif.replace(/prpA\d+/g, ''));
    });
    const svgIds = [...h.matchAll(/ id="(prpA\d+[a-z])"/g)].map(x => x[1]);
    assert.equal(new Set(svgIds).size, svgIds.length, 'no two gradients share an id');
  }
  const tone = id => motifs.get(id);
  assert.notEqual(tone('happy+'), tone('happy-'), 'comedy for the cheerful, tragedy for the gloomy');
  assert.notEqual(tone('mil+'), tone('mil-'), 'a helmet for the militarist, a dove for the pacifist');
  assert.notEqual(tone('civil+'), tone('civil-'), 'a broken chain for the liberal, shackles for the fewest rights');
  assert.equal(new Set(PP_DECK.map(s => motifs.get(s + '+'))).size, PP_DECK.length, 'twenty-six stats and figures, as many motifs');
  /* each kind paints its own sky: gold a dawn, red a dusk, purple a twilight */
  five = ['wealth+', 'crime+', 'relig+', 'env-', 'happy-'];
  P.PRP.st = { ...P.PRP.st, def: { f: { [TH]: [0, 2] } } };
  const h = P.m.view();
  assert.match(h, /#fff3c4/, 'gold: a dawn'); assert.match(h, /#ffd9c8/, 'red: a dusk'); assert.match(h, /#f1e9ff/, 'purple: twilight');
  assert.equal((h.match(/<span class="prp-tags"><span class="prp-tag">Your defence<\/span><\/span><\/span>/g) || []).length, 2, 'the defence tag lies on the painting');
  /* a match's rows wear the motif as a medallion */
  P.PRP.match = aWins(five); P.PRP.show = 5;
  const mv = P.m.view(), rows = mv.match(/<li class="prp-pc[\s\S]*?<\/li>/g) || [];
  assert.equal(rows.length, 5);
  rows.forEach(r => assert.match(r, /<span class="prp-ct"><svg class="prp-md" viewBox="-10 -9 68 68" aria-hidden="true"/));
});

test('the defence in each theme is kept with the server, and said back; every theme’s in one list', async () => {
  let f = {};
  const P = page({ answers: { ppState: state(), ppDefend: d => { if (d.p) f[d.th] = d.p; else delete f[d.th]; return { ok: true, def: { f: { ...f } } }; } } });
  P.m.view(); await tick(); await deal(P);
  P.click('pick', { i: '4' }); P.click('pick', { i: '1' }); P.click('defend'); await tick();
  assert.deepEqual(P.calls.find(c => c.op === 'ppDefend'), { op: 'ppDefend', th: TH, p: [1, 4] });
  assert.deepEqual([...P.PRP.st.def.f[TH]], [1, 4]);
  const hand = ppHand(0);
  assert.equal(P.toasts[0], `Your defence in the Legion: ${ppThemeCard(TH, hand[1])} and ${ppThemeCard(TH, hand[4])}. They play for you while you are away.`);
  let h = P.m.view();
  assert.match(h, /They play for you while you are away/); assert.doesNotMatch(h, /chosen for you/);
  assert.match(h, /data-prp="def-auto">Back to your strongest/);
  /* the list: every theme, the Legion's chosen, the rest the two strongest */
  assert.match(h, /<details class="prt-defs"><summary data-prp="defs">Your defence in every theme<\/summary>/);
  P.click('th-back'); h = P.m.view();
  assert.equal((h.match(/data-prp="def-th" data-k="/g) || []).length, P.core.PP_THEMES.length, 'each theme');
  assert.equal((h.match(/<span class="prt-dk">Chosen<\/span>/g) || []).length, 1);
  assert.ok(h.includes(`<b>The Legion</b><span>${esc(ppThemeCard(TH, hand[1]))} and ${esc(ppThemeCard(TH, hand[4]))}</span>`));
  P.click('defs'); assert.match(P.m.view(), /<details class="prt-defs" open>/);
  /* choosing the Forum's from the list: its cards, Defend with these, Done */
  P.click('def-th', { k: 'forum' });
  h = P.m.view();
  assert.equal(P.PRP.defTh, 'forum');
  assert.match(h, /<p class="prt-why">Your defence<\/p><h2 class="prt-n">The Forum<\/h2>/);
  assert.doesNotMatch(h, /id="prp-play"/, 'nothing to play from here'); assert.match(h, /data-prp="def-x">Done/);
  assert.match(h, /Pick the two cards that defend for you in the Forum\./);
  P.click('pick', { i: '0' }); P.click('pick', { i: '3' }); P.click('defend'); await tick();
  assert.deepEqual(P.calls.filter(c => c.op === 'ppDefend').pop(), { op: 'ppDefend', th: 'forum', p: [0, 3] });
  assert.equal(P.PRP.defTh, '', 'saved: back to the next match');
  /* the Legion back to its two strongest */
  P.click('def-th', { k: TH }); assert.deepEqual([...P.PRP.pick], [1, 4], 'the cards chosen, picked already');
  P.click('def-auto'); await tick();
  assert.deepEqual(P.calls.filter(c => c.op === 'ppDefend').pop(), { op: 'ppDefend', th: TH, p: null });
  assert.match(P.toasts.at(-1), /Your defence in the Legion: your two strongest cards play for you\./);
  assert.equal(P.PRP.st.def.f[TH], undefined);
  P.click('def-th', { k: 'nope' }); assert.equal(P.PRP.defTh, '', 'no such theme');
});

test('in French, the page’s words and the cards’ titles go into the dictionary, without changing what it has', async () => {
  const UI_D = { Play: 'Lancer' };
  const P = page({ lang: 'fr', UI_D, answers: { ppState: state() } });
  P.m.view(); await tick(); P.m.view();
  assert.equal(UI_D.Play, 'Lancer');
  assert.equal(UI_D['Defend with these'], 'Défendre avec celles-ci');
  assert.equal(UI_D['Richest Citizens'], 'Les citoyens les plus riches');
  assert.equal(UI_D['Cleanest Governments'], 'Les gouvernements les plus intègres');
  assert.equal(UI_D.Porphyry, 'Porphyre'); assert.equal(UI_D.Gold, 'Or'); assert.equal(UI_D.Lapis, 'Lapis');
  assert.equal(UI_D['Card Studio'], 'Atelier des cartes'); assert.equal(UI_D['Start the tutorial'], 'Commencer le tutoriel');
  assert.equal(UI_D['The Legion'], 'La Légion'); assert.equal(UI_D['Shields up.'], 'Levez les boucliers.'); assert.equal(UI_D['Largest Legions'], 'Les plus grandes légions');
  assert.equal(UI_D['Find a match'], 'Trouver un match');
  for (const T of P.core.PP_THEMES) for (const x of [T.n, T.line, ...T.cn]) assert.ok(UI_D[x] && UI_D[x] !== x, 'in French: ' + x);
  const E = page({ lang: 'es', answers: { ppState: state() } });
  E.m.view();
  assert.equal(E.UI_D['Sudden death'], 'Muerte súbita'); assert.equal(E.UI_D['Card Studio'], 'Taller de cartas'); assert.equal(E.UI_D['Leave the tutorial'], 'Salir del tutorial');
  assert.equal(E.UI_D['Bread and Games'], 'Pan y circo');
  for (const T of E.core.PP_THEMES) for (const x of [T.n, T.line, ...T.cn]) assert.ok(E.UI_D[x] && E.UI_D[x] !== x, 'in Spanish: ' + x);
  const N = page({ answers: { ppState: state() } });
  N.m.view();
  assert.deepEqual(Object.keys(N.UI_D), [], 'nothing added in English');
});

test('the game puts Par Pari under Abroad after Certamen, in How to play, and lends the page what it takes', () => {
  const part = read('game/parts/js/2026-12-20-par-pari.js');
  assert.match(part, /EXT_PAGES\.push\('parpari'\);NAV_LABELS\.parpari='Par Pari';/);
  assert.match(part, /NAV_GROUPS\.find\(x=>x\.k==='abroad'\).*indexOf\('certamen'\)/);
  assert.match(part, /VIEWS_EXT\.parpari=/);
  assert.match(part, /HELP_CH\.find\(x=>x\[0\]==='reg'\).*indexOf\('certamen'\)/);
  assert.match(part, /HELP_EXT\.push\(\{k:'parpari'/);
  const lent = /LZ_API\.parpari=\(\)=>\(\{([\s\S]*?)\}\);\n/.exec(part)[1];
  const taken = /const \{ ([^}]+) \} = G;/.exec(read('game/lazy/parpari.js'))[1].split(',').map(s => s.trim());
  for (const k of taken) assert.ok(new RegExp(`(^|[,{\\s])${k}(:|,|$)`, 'm').test(lent.replace(/\n/g, ',')), 'lent: ' + k);
  assert.match(part, /LZ_API\.ppcore=\(\)=>\(\{\}\);/);
  /* the groups and the next division, as the header says them */
  assert.equal(ppGroup(140 + 60).name, 'Paper I');
});

/* ── part 2 and the record (docs/par-pari.md › Boards, Places, Your record, While you were away) ── */
/* the places on each card of the themes offered: the Legion's, then the others' */
const pos = (o = {}) => ({ wd: [1203, 9800], gp: [12, 340], rg: [3, 31],
  cards: { ...Object.fromEntries(OFFER.flatMap(x => ppThemeCards(x.k)).map(id => [id, [5, 40]])), ...Object.fromEntries(ppThemeCards(TH).map((id, i) => [id, [[2, 40], [1, 40], [40, 40], [7, 40], [12, 40]][i]])) }, ...o });
test('the places: asked for with the state, the group place on every card and in the standing; asked again after a match', async () => {
  const hand = ppHand(0), match = aWins(hand);
  const P = page({ answers: { ppState: state({ pos: pos() }), ppPlay: () => ({ match, me: { ...state().me, s: 314 } }) } });
  P.m.view(); await tick(); await deal(P);
  assert.equal(P.calls[0].pos, true, 'the first state asks for the places');
  const h = P.m.view();
  assert.match(h, /<p class="prb-pos">12th of 340 in Paper · 1,203rd of 9,800 in the world · 3rd of 31 in Meridian<\/p>/);
  assert.match(h, /<span class="prp-pl prb-gpl">2nd of 40 in Paper<\/span>/); assert.match(h, /40th of 40 in Paper/);
  assert.match(h, /aria-label="[^"]*2nd of 40 in Paper, 2nd of 3 in Meridian/, 'both places are read out');
  /* within POS_MS the places are not asked again; after a match they are */
  P.PRP.at = 0; await P.m.load(false);
  assert.equal(P.calls[1].pos, undefined);
  P.click('pick', { i: '1' }); P.click('pick', { i: '3' }); P.click('play'); await tick();
  P.m.skip(); await new Promise(r => setTimeout(r, 450));
  assert.equal(P.calls.filter(c => c.op === 'ppState').pop().pos, true, 'a match moves the places: counted again');
  /* a week turned: last week's places are not shown */
  P.PRP.posW = -5;
  assert.doesNotMatch(P.m.view(), /prb-gpl/);
  /* themes offered whose cards were not counted: counted again */
  const Q = page({ answers: { ppState: state({ pos: pos({ cards: {} }) }) } });
  Q.m.view(); await tick();
  Q.PRP.at = 0; Q.PRP.boards = true; Q.PRP.at = Date.now() - 20000; await Q.m.load(false);
  assert.equal(Q.calls.filter(c => c.op === 'ppState').pop().pos, true);
});

test('the first win of the day: waiting, then won; its Seals told in the result', async () => {
  const hand = ppHand(0), match = aWins(hand);
  match.A.fw = 1; match.A.d = 34;
  const P = page({ answers: { ppState: state(), ppPlay: () => ({ match, me: { ...state().me, s: 324, fw: 1 } }) } });
  P.m.view(); await tick(); await deal(P);
  assert.match(P.m.view(), /<div class="prb-fw"><dt>First win<\/dt><dd>\+10 Seals waiting<\/dd><\/div>/);
  P.click('pick', { i: '1' }); P.click('pick', { i: '3' }); P.click('play'); await tick(); P.m.skip();
  const h = P.m.view();
  assert.match(h, /First win of the day: <b>\+10<\/b> Seals in that/);
  assert.match(h, /<div class="prb-fw done"><dt>First win<\/dt><dd>✓ won today<\/dd><\/div>/);
});

test('why a match ended: the card that decided it, its numbers and the gap; for a loss, the nearest card; a draw', async () => {
  const hand = ppHand(0), match = aWins(hand);
  const P = page({ answers: { ppState: state() } });
  P.m.view(); await tick();
  P.m.start(match, 'a'); P.m.skip();
  let h = P.m.view();
  assert.match(h, /<p class="prb-why"><b>The Lot decided it:<\/b> [^<]+, (70\.0 against 40\.0|40\.0 against 70\.0), 30\.0 apart\.<\/p>/, '3–2: the third point was the Lot');
  assert.ok(h.includes(`<b>The Lot decided it:</b> ${esc(ppThemeCard(TH, match.c[4].c))},`), 'by the theme’s name');
  /* the same match from Bland's side: lost; its nearest card */
  const near = JSON.parse(JSON.stringify(match)), c0 = ppCard(near.c[0].c);
  near.c[0].va = c0.up ? 50.5 : 50; near.c[0].vb = c0.up ? 50 : 50.5;
  P.m.start(near, 'b'); P.m.skip(); h = P.m.view();
  assert.match(h, /<b>The Lot decided it:<\/b>/, 'Bland’s side: the same card');
  assert.match(h, /<p class="prb-why prb-near">So close: [^<]+, (50\.0 against 50\.5|50\.5 against 50\.0), only 0\.5 in it\.<\/p>/);
  const draw = { ...match, win: '', sa: 2, sb: 2, c: match.c.slice(0, 4).map(x => ({ ...x })) };
  P.m.start(draw, 'a'); P.m.skip();
  assert.match(P.m.view(), /Level after all 4 cards: nobody took the match\./);
});

test('while you were away: the defences on the page; once the matches are seen, the bell’s report is cleared', async () => {
  const matches = [{ id: 'm0000000000000000002', t: PP.START + 9e6, role: 'b', them: { nm: 'Cland', rg: 'frostmarch' }, res: 'l', sc: [2, 3], d: -9, seen: false }];
  const P = page({ answers: { ppState: state({ matches, unseen: 1, me: { ...state().me, ay: { n: 3, w: 2, l: 1, d: 0, s: 1, f: PP.START, t: PP.START + 9e6 } } }), ppSeen: { ok: true } } });
  let cleared = 0; P.G.awayClear = () => { cleared++; };
  P.m.view(); await tick();
  const h = P.m.view();
  assert.match(h, /<section class="prb-away" aria-label="While you were away"><h2>While you were away<\/h2>/);
  assert.match(h, /Your defence played <b>3 matches<\/b>: held <b>2<\/b>, lost <b>1<\/b>\. <b class="num">\+1 Seals<\/b>/);
  await tick();
  assert.equal(cleared, 1, 'the bell forgets the report once the server is told');
});

test('a group takes 450 Seals from Season I: the page counts by the season of the Seals it shows, and the preseason tells what is coming', async () => {
  const NEWS = /From Season I the climb is longer: every group from Paper to Gold takes <b>450<\/b> Seals, 150 a rank\. In the preseason it is 300, 100 a rank\./;
  let P = page({ answers: { ppState: state() } }), h; P.m.view(); await tick(); h = P.m.view(); assert.match(h, NEWS); assert.match(h, /A group takes 300 Seals to climb through in the preseason, and 450 from Season I\./);
  const s1 = (me, o = {}) => state({ season: 1, ends: Date.UTC(2027, 1, 28), me: { ...state().me, s: 1000, ss: 1, g: 2, gn: 'Vellum III', toNext: 50, top: 1, pt: 0, pn: 0, ...me }, ...o });
  P = page({ answers: { ppState: s1({}) } }); P.m.view(); await tick(); h = P.m.view();
  assert.doesNotMatch(h, NEWS); assert.match(h, /aria-valuenow="67"/); assert.match(h, /50 to Vellum II</); assert.match(h, /The Pot/);
  P = page({ answers: { ppState: s1({ s: 500, g: 1, gn: 'Parchment III', top: 1 }) } }); P.m.view(); await tick(); P.click('studio'); assert.match(P.m.view(), /: 400 Seals to go/, 'Vellum begins at 900');
  /* 1,850 Seals: Marble in Season I, whose Pot fills; Gold in the preseason, whose Pot does not */
  P = page({ answers: { ppState: s1({ s: 1850, g: 4, gn: 'Marble III', toNext: 100, top: 4 }) } }); P.m.view(); await tick(); assert.match(P.m.view(), /class="prp-pot/); P = page({ answers: { ppState: state({ me: { ...state().me, s: 1850, g: 6, gn: 'Gold III', toNext: 50, pt: 0, pn: 0 } }) } }); P.m.view(); await tick(); assert.doesNotMatch(P.m.view(), /class="prp-pot/);
  /* a board row by its own season, one without it by the player's; a match by the season it was played in */
  const row = (nm, o) => ({ u: nm, nm, rg: 'meridian', s: 1000, w: 5, l: 2, d: 0, ...o }), docs = { 'ppBoard/world': { k: 1, w: 5, t: PP.S1, rows: [row('Olda', { ss: 0 }), row('Newa', { ss: 1 }), row('Nona', {})] } };
  P = page({ answers: { ppState: s1({}) }, doc: p => docs[p] ? { exists: true, data: () => docs[p] } : { exists: false } }); P.m.view(); await tick(); P.click('boards'); P.m.view(); await tick(); h = P.m.view();
  assert.deepEqual([...h.matchAll(/<li class="prb-r[\s\S]*?<\/li>/g)].map(x => (x[0].match(/prp-g-(\w+)/) || [])[1]), ['bronze', 'vellum', 'vellum']);
  for (const [t, g] of [[PP.S1 - 1, 'bronze'], [PP.S1, 'vellum']]) { const m = aWins(ppHand()); Object.assign(m, { t }); Object.assign(m.B, { s: 1000, d: 0, gn: '' }); P = page({ answers: { ppState: s1({}) } }); P.m.view(); await tick(); P.m.start(m, 'a'); P.m.skip(); assert.ok(P.m.view().includes('prp-g-' + g), g); }
  /* the page left open over the turn: the server's answer to a match says the season */
  P = page({ answers: { ppState: state() } }); P.m.view(); await tick(); P.PRP.st.me = s1({}).me; assert.match(P.m.view(), /aria-valuenow="67"/);
});

test('the boards: the world, a group, the region, the alliance, the theme of the day, the themes, the Cup and the Hall, each record read once it is shown', async () => {
  const hand = ppHand(0), row = (u, nm, s, o = {}) => ({ u, nm, rg: 'meridian', s, g: ppGroup(s).g, w: 5, l: 2, d: 0, ...o });
  const docs = {
    'ppBoard/world': { k: 0, w: 0, t: PP.START, rows: [row('x1', 'Top', 2210, { v: 1, fk: 'abcdefgh12345678' }), row('x2', 'Second', 2100)] },
    'ppBoard/r-meridian': { k: 0, w: 0, t: PP.START, rows: [row('x5', 'Merid', 400)] },
    'ppBoard/c-0': { w: 0, d: 0, th: TH, t: PP.START, hand, cards: { 0: [row('x6', 'Strong', 100, { h: 91.5 })], 1: [], 2: [], 3: [], 4: [] } },
    'ppBoard/themes': { w: 0, t: PP.START, cup: 'court', th: { legion: [row('x9', 'Legate', 300, { tw: [4, 1, 0] }), row('x10', 'Tribune', 280, { tw: [2, 0, 0] })] } },
    'ppBoard/cup': { w: 0, t: PP.START, rows: [{ rg: 'frostmarch', p: 20, w: 15, q: true }, { rg: 'meridian', p: 12, w: 6, q: true }, { rg: 'x', p: 3, w: 3, q: false }], last: { w: -1, rows: [{ rg: 'meridian', p: 30, w: 20, q: true }] } }
  };
  /* the ladders: read from the server (ppRank), my own at my place, another at its top */
  const rank = d => d.g === 2 ? { g: 2, at: 'top', own: false, rows: [row('x4', 'Vel', 700, { p: 1 })], up: false, down: false, n: 1 }
    : { g: 0, at: 'me', own: true, rows: [row('u1', 'Aland', 140, { p: 1, me: 1 }), row('x3', 'Papery', 120, { p: 2, win: 20, loss: -18 })], up: false, down: false, n: 2 };
  const P = page({ answers: { ppState: state({ pos: pos({ al: [row('u1', 'Aland', 140, { me: 1 }), row('x7', 'Ally', 90)] }) }), ppRank: rank }, doc: p => docs[p] ? { exists: true, data: () => docs[p] } : { exists: false } });
  P.m.view(); await tick();
  P.click('boards'); let h = P.m.view();
  assert.match(h, /<section class="prb-boards" aria-label="Boards">/); assert.match(h, /Reading the board…/);
  await tick(); h = P.m.view();
  assert.deepEqual(P.reads, ['ppBoard/world'], 'only the board shown is read');
  assert.match(h, /<b data-no-tr="">Top<\/b><span class="prc-laurel"/, 'the Victor’s laurel'); assert.match(h, /data-fk="abcdefgh12345678"/);
  assert.match(h, /You: <b>1,203rd of 9,800 in the world<\/b>/);
  assert.match(h, /role="tab" class="prb-tab on" data-prp="bv" data-v="world" aria-selected="true">The world</);
  /* my group, then another */
  const see = async () => { P.m.view(); await tick(); return P.m.view(); };
  P.click('bv', { v: 'group' }); h = await see();
  assert.match(h, /class="prb-r prl-r me"><span class="prb-n num">1<\/span>/); assert.match(h, /prb-you">you</);
  assert.match(h, /data-prp="bv" data-v="group" aria-selected="true">Ladders</);
  P.click('bg', { g: '2' }); h = await see();
  assert.match(h, /<b data-no-tr="">Vel<\/b>/); assert.doesNotMatch(h, /data-prp="ch"/, 'another ladder: nobody to challenge');
  /* the Porphyry ladder has its awards over it (docs/par-pari.md › The Porphyry awards) */
  assert.doesNotMatch(h, /class="ppa/, 'no awards on the other ladders');
  P.click('bg', { g: String(P.core.PP_TOP) }); h = await see();
  assert.match(h, /<details class="ppa"><summary data-prp="awards"><b>The Porphyry awards<\/b> <span>for the first ten when the preseason ends, on Thursday 28 January 2027<\/span>/);
  P.click('awards'); h = P.m.view(); assert.match(h, /<details class="ppa" open>/); P.click('awards'); assert.match(P.m.view(), /<details class="ppa"><summary/);
  assert.deepEqual([...h.matchAll(/<span class="ppa-p">(\w+) place<\/span><b>(\d+) goods<\/b><span>(\d+) iron, (\d+) timber<\/span>/g)].map(x => x.slice(1)),
    [['1st', '250', '100', '100'], ['2nd', '100', '90', '90'], ['3rd', '50', '80', '80'], ['4th', '25', '70', '70'], ['5th', '10', '60', '60']]);
  assert.match(h, /ppa-1"><span[\s\S]*?A free pack from the Shop[\s\S]*?ppa-2"[\s\S]*?5 days of The Chancery Club/); assert.match(h, /6th to 10th place: 50, 40, 30, 20 and 10 iron, and as much timber\./);
  assert.doesNotMatch(h, /ppa-you/, 'not on this ladder: no place of its own');
  P.click('bg', { g: '0' });
  P.click('bv', { v: 'region' });
  assert.match(await see(), /<b data-no-tr="">Merid<\/b>/);
  P.click('bv', { v: 'alliance' });
  h = P.m.view(); assert.match(h, /Allies never meet/); assert.match(h, /<b data-no-tr="">Ally<\/b>/);
  P.click('bv', { v: 'cards' }); h = await see();
  const c0 = ppCard(hand[0]);
  assert.match(h, /role="tab" class="prb-tab on" data-prp="bv" data-v="cards" aria-selected="true">Today’s theme</);
  assert.match(h, /<p class="prt-why">Theme of the day<\/p><h2 class="prt-n">The Legion<\/h2>/);
  assert.ok(h.includes(`>${esc(ppThemeCard(TH, hand[0]))} <small>${esc(c0.t)} ${c0.up ? '▲' : '▼'}`), 'each card of the theme of the day');
  assert.ok(h.includes('<b class="num">91.5</b>'), 'the number');
  assert.match(h, /You: <b>2nd of 40 in Paper<\/b>, with /);
  /* the themes: the most wins in each this week */
  P.click('bv', { v: 'themes' }); h = await see();
  assert.ok(P.reads.includes('ppBoard/themes'));
  assert.equal((h.match(/class="prt-chip[^"]*" data-prp="bt"/g) || []).length, P.core.PP_THEMES.length);
  assert.match(h, /class="prt-chip on" data-prp="bt" data-k="legion" aria-pressed="true"/, 'the theme of the day first');
  assert.match(h, /<b data-no-tr="">Legate<\/b>[\s\S]*<b class="num">4<\/b> <span>won<\/span>/);
  P.click('bt', { k: 'forum' }); h = P.m.view();
  assert.match(h, /Nobody has won in the Forum this week yet\./);
  P.click('bt', { k: 'nope' }); assert.equal(P.PRP.bt, 'forum');
  P.click('bv', { v: 'cup' }); h = await see();
  assert.match(h, /Last week’s Cup: <b>Meridian<\/b>, 20 of 30 won\./);
  assert.match(h, /This week’s Cup theme: <b>The Emperor’s Court<\/b>\. A match in it counts 2 times, and on Sunday, Cup day, it is the theme of the day\./);
  assert.match(h, /class="prb-r me"><span class="prb-n num">2<\/span><span class="prb-who"><b>Meridian<\/b><span class="prb-rg">6 won of 12<\/span><\/span><span class="prb-s"><b class="num">50%<\/b>/);
  assert.match(h, /class="prb-r out"><span class="prb-n num">–<\/span>/, 'under ten matches: not in the Cup');
  P.click('bv', { v: 'hall' }); h = P.m.view();
  assert.match(h, /The Hall’s first names go in when the preseason ends, on Thursday 28 January 2027/);
  /* Season II: the preseason's and Season I's halls */
  P.PRP.st.season = 2; docs['ppHall/s1'] = { k: 1, top: [row('x8', 'Champ', 2500, { aw: 1 }), row('x9', 'Runner', 900)], rg: { meridian: row('x8', 'Champ', 2500) } };
  docs['ppHall/s0'] = { k: 0, top: [row('x3', 'Early', 1200)], rg: {} };
  h = await see(); assert.match(h, /<h3>The preseason<\/h3><ol class="prb-rows"><li class="prb-r"><span class="prb-n num"><svg[\s\S]*?<\/svg><\/span><span class="prb-fl">/, 'a season without awards keeps no room for them');
  assert.match(h, /<h3>Season I<\/h3>/); assert.match(h, /Champions of each region/);
  assert.equal((h.match(/class="ppa-aw" tabindex/g) || []).length, 1); assert.match(h, /data-tip="Season I, 1st place in Porphyry: 250 goods, 100 iron, 100 timber and a free pack from the Shop\."><i>goods<\/i><i>iron<\/i><i>timber<\/i><span class="r-ic ppa-i-pack"/); assert.ok(P.reads.includes('ppHall/s0') && P.reads.includes('ppHall/s1'));
  P.click('boards');
  assert.doesNotMatch(P.m.view(), /prb-boards/, 'Back to Par Pari');
});

test('the Porphyry awards for a nation on that ladder: its place now and what it would win, last season’s award, handed to the game, and a free pack still to choose', async () => {
  const me = { ...state().me, s: 3400, g: 7, gn: 'Porphyry', toNext: 0, aw: { 0: 2 } }, heard = [];
  const P = page({ answers: { ppState: state({ season: 1, ends: Date.UTC(2027, 1, 28), me, pos: { gp: [3, 14], wd: [3, 900], rg: [1, 20], cards: {} } }), ppRank: { g: 7, at: 'me', own: true, up: false, down: false, n: 14,
    rows: [1, 2, 3, 10, 11, null].map((p, i) => ({ u: p === 3 ? 'u1' : 'r' + i, nm: 'N' + i, rg: 'meridian', s: 3500 - i, w: 1, l: 0, d: 0, p, ...(p === 3 ? { me: 1 } : { win: 5, loss: -5 }) })) } } });
  P.G.awards = x => heard.push(x); P.G.freePack = () => true;
  P.m.view(); await tick(); let h = P.m.view();
  assert.deepEqual(JSON.parse(JSON.stringify(heard)), [{ 0: 2 }]);
  assert.match(h, /Porphyry: the top group\. When the season ends, its ten best nations win awards/);
  assert.match(h, /<b>Your award is waiting\.<\/b>[\s\S]*data-act="ppa-shop">Choose my free pack</);
  assert.match(h, /the ten best nations of the <b>Porphyry<\/b> ladder win awards\. First place: 250 goods, 100 iron, 100 timber and a free pack from the Shop\. Second: 100 goods, 90 iron, 90 timber and 5 days of The Chancery Club\./);
  /* tiny icons beside a place, the words on hover: in the standing, and on the ladder's first ten */
  assert.match(h, /<p class="prb-pos"><span class="ppa-aw" tabindex="0" role="img" aria-label="([^"]*)" data-tip="\1"><i>goods<\/i><i>iron<\/i><i>timber<\/i><\/span> 3rd of 14 in Porphyry/);
  P.click('ladder'); P.m.view(); await tick(); h = P.m.view();
  const rows = [...h.matchAll(/<li class="prb-r prl-r[\s\S]*?<\/li>/g)].map(x => x[0]), tip = r => (/class="ppa-aw"[^>]*data-tip="([^"]*)"/.exec(r) || [])[1], icons = r => (/class="ppa-aw"[^>]*>(.*?)<\/span><span class="prb-fl">/.exec(r) || [])[1].replace(/<svg.*?<\/svg>/g, '');
  assert.equal(rows.length, 6); assert.ok(rows.every(r => /<span class="prb-n num">[^<]*<\/span><span class="ppa-aw"/.test(r)), 'beside the place');
  assert.equal(tip(rows[0]), 'When Season I ends, 1st place in Porphyry: 250 goods, 100 iron, 100 timber and a free pack from the Shop.'); assert.match(icons(rows[0]), /timber<\/i><span class="r-ic ppa-i-pack"/);
  assert.equal(tip(rows[1]), 'When Season I ends, 2nd place in Porphyry: 100 goods, 90 iron, 90 timber and 5 days of The Chancery Club.'); assert.match(icons(rows[1]), /ppa-i-club/);
  assert.equal(tip(rows[3]), 'When Season I ends, 10th place in Porphyry: 10 iron and 10 timber.'); assert.equal(icons(rows[3]), '<i>iron</i><i>timber</i>');
  for (const r of rows.slice(4)) { assert.equal(tip(r), undefined, 'from the eleventh place on nothing, only the room'); assert.match(r, /<span class="ppa-aw" aria-hidden="true"><\/span>/); }
  assert.match(h, /for the first ten when Season I ends, on Sunday 28 February 2027/); assert.match(h, /class="ppa-c ppa-3 me"/); assert.match(h, /You are 3rd now: that wins 50 goods, 80 iron and 80 timber\./);
  assert.match(h, /Your award for the preseason: 2nd place, 100 goods, 90 iron, 90 timber and 5 days of The Chancery Club\./);
  P.PRP.pos = { ...P.PRP.pos, gp: [11, 14] }; h = P.m.view(); assert.match(h, /You are 11th now: the first ten win\./); assert.doesNotMatch(h, /ppa-c ppa-\d me/);
  P.G.freePack = () => false; P.click('boards'); assert.doesNotMatch(P.m.view(), /Your award is waiting/);
});

test('the record page: all seasons, attacks and defences, the longest run, the best and worst cards, the nemesis, every card', async () => {
  const hand = ppHand(0);
  const me = { ...state().me, xa: [10, 4, 1], xd: [6, 3, 0], bs: 7, cs: { [hand[0]]: [5, 1, 0, 4], [hand[1]]: [1, 4, 1, 3], [hand[2]]: [2, 2, 0, 0] }, nb: { u9: { n: 'Nemo', w: 1, l: 3, d: 0, t: 5 }, u8: { n: 'Pal', w: 2, l: 0, d: 0, t: 6 } },
    tr: { legion: [12, 3, 1], forum: [2, 5, 0], treasury: [50, 10, 2], dark: [1, 0, 0] } };
  const P = page({ answers: { ppState: state({ me }) } });
  P.m.view(); await tick();
  P.click('rec'); const h = P.m.view();
  assert.match(h, /<section class="prb-rec" aria-label="Your record">/);
  assert.match(h, /<dt>Played<\/dt><dd>24<\/dd>/); assert.match(h, /<dt>Win rate<\/dt><dd>70%<\/dd>/);
  assert.match(h, /<dt>Attacks<\/dt><dd>10 won of 15<\/dd>/); assert.match(h, /<dt>Defences<\/dt><dd>6 held of 9<\/dd>/); assert.match(h, /<dt>Longest run<\/dt><dd>7 won in a row<\/dd>/);
  assert.ok(h.includes(`Best card</p><p class="prb-tc"><span class="prb-dot prp-k-${ppCard(hand[0]).kind}" aria-hidden="true"></span>${esc(ppCard(hand[0]).t)}`));
  assert.ok(h.includes(`Worst card</p><p class="prb-tc"><span class="prb-dot prp-k-${ppCard(hand[1]).kind}" aria-hidden="true"></span>${esc(ppCard(hand[1]).t)}`));
  assert.match(h, /Nemesis<\/p><p class="prb-tc" data-no-tr="">Nemo<\/p><p class="hint">has beaten you 3 times; you beat it once/);
  assert.equal((h.match(/<tr><th scope="row"><span class="prb-dot/g) || []).length, 3, 'every card played');
  /* the themes: best and worst, the laurels, the Polymath, each one's results */
  assert.match(h, /Best theme<\/p><p class="prb-tc"><span class="prt-dot"[^>]*><svg[\s\S]*?<\/svg><\/span>The Treasury<\/p><p class="hint">83% won: 50 of 60/);
  assert.match(h, /Worst theme<\/p><p class="prb-tc"><span class="prt-dot"[^>]*><svg[\s\S]*?<\/svg><\/span>The Forum<\/p>/);
  assert.match(h, /<p class="prb-tc">3 of 12 themes won<\/p>/, 'the Dark Age is not one of the twelve');
  assert.match(h, /<b>The Treasury<\/b><span>Master of the Treasury<\/span><\/span><span class="prt-lau prt-l3"/, 'fifty wins: the gold laurel and the title');
  assert.match(h, /<b>The Legion<\/b><span>12 won · 13 to silver<\/span><\/span><span class="prt-lau prt-l1"/);
  assert.match(h, /<b>The Forum<\/b><span>2 won · 8 to bronze<\/span><\/span><\/li>/);
  assert.equal((h.match(/<tr><th scope="row"><span class="prt-dot/g) || []).length, 4, 'every theme played');
  /* nothing yet */
  P.PRP.st.me = { ...state().me };
  assert.match(P.m.view(), /Nothing yet\. Every match you play/);
});

test('the draw: Find a match fans five nations face down and turns one over, its card before the theme; one free swap; Play against it; the result says when another stood in', async () => {
  const card = (u, nm, o = {}) => ({ at: 0, u, nm, rg: 'frostmarch', fk: 'abcdefgh12345678', s: 180, g: 0, gn: 'Paper II', w: 4, l: 2, d: 0, win: 33, loss: -19, fw: 1, ...o });
  const c1 = card('u2', 'Bland', { at: 3 }), c2 = card('npc-frostmarch-brimvik', 'Brimvik', { at: 0, npc: 1, s: undefined, gn: undefined, fk: undefined, win: 17, loss: -9, fw: undefined });
  const d1 = { n: 5, sw: 1, cards: [c1] }, d2 = { n: 5, sw: 0, cards: [c1, c2] };
  const match = aWins(ppHand());
  const P = page({ motion: '', answers: { ppState: state(), ppFind: { draw: d1 }, ppSwap: { draw: d2 }, ppPlay: () => ({ match, me: { ...state().me, tickets: 6 }, offer: OFFER }) } });
  P.G.npcFlag = id => `<svg data-npc="${esc(id)}"></svg>`;
  P.m.view(); await tick();
  let h = P.m.view();
  assert.match(h, /class="prd prd-wait"/, 'before Find a match: five face down, and what the draw is');
  assert.equal((h.match(/class="prd-f prp-down"/g) || []).length, PP.DRAW);
  assert.match(h, /Find a match draws 5 nations of your group from every region, face down, and the Lot turns one over/);
  P.click('find'); assert.equal(P.PRP.busy, 'find'); assert.match(P.m.view(), />Drawing the nations…</);
  await tick();
  assert.deepEqual(P.calls.map(c => c.op), ['ppState', 'ppFind']);
  h = P.m.view();
  assert.match(h, /class="prd-fan prd-deal"/, 'dealt into the fan');
  assert.equal((h.match(/class="prd-f prp-down"/g) || []).length, PP.DRAW - 1, 'four still face down');
  assert.match(h, /class="prd-f on prd-turn" style="--prd-i:1\.0;--prp-d:3" role="img" aria-label="Bland, turned over by the Lot"/, 'the Lot’s, in its place, turning over');
  assert.match(h, /<article class="prd-card prd-in" aria-label="Your opponent: Bland"/);
  assert.match(h, /<p class="prd-eye">Your opponent<\/p>/); assert.match(h, /<p class="prd-cap">5 drawn of Paper · the Lot turned one over<\/p>/);
  assert.match(h, /<h3 class="prd-nm" data-no-tr="">Bland<\/h3>/); assert.match(h, /data-fk="abcdefgh12345678"/, 'its flag');
  assert.match(h, /<b>Paper<\/b> <span>II<\/span>/); assert.match(h, /<b class="num">180<\/b> Seals/); assert.match(h, /4 won · 2 lost/);
  assert.match(h, /Win <b class="num">\+33<\/b>/); assert.match(h, /Loss <b class="num">−19<\/b>/); assert.match(h, /40 above you/);
  assert.match(h, /Your first win of the day: <b>\+10<\/b> in that/);
  assert.match(h, /Their cards/, 'its own card back');
  assert.match(h, /data-prp="swap"><svg[^>]*>[\s\S]*?<span>Swap <small>1 free<\/small><\/span>/);
  assert.match(h, /class="prt-offer prt-turn"/, 'the four themes turn with it');
  /* the swap: another one turned over, the first greyed in the fan */
  P.click('swap'); assert.match(P.m.view(), /<span>Swapping… <small>1 free<\/small>/); await tick();
  assert.equal(P.calls.at(-1).op, 'ppSwap');
  h = P.m.view();
  assert.match(h, /class="prd-f out"[^>]*aria-label="Bland, swapped"/); assert.match(h, /<span class="prd-sw">Swapped<\/span>/);
  assert.match(h, /class="prd-f on prd-turn" style="--prd-i:-2\.0;--prp-d:0"[^>]*aria-label="Brimvik, turned over by the Lot"/);
  assert.match(h, /<article class="prd-card prd-npc prd-in prd-in-sw"/);
  assert.match(h, /Your opponent · swapped in/); assert.match(h, /5 drawn of Paper · the Lot turned another over · swap used/);
  assert.match(h, /A computer nation of Frostmarch: half the Seals, won or lost/);
  assert.match(h, /data-npc="npc-frostmarch-brimvik"/, 'a computer nation’s flag from the game’s own list');
  assert.doesNotMatch(h, /data-prp="swap"/); assert.match(h, /Your free swap is used: this is the nation you meet\./);
  assert.match(P.toasts.at(-1), /Swapped: your next match is against Brimvik\./);
  P.click('swap'); await tick(); assert.equal(P.calls.filter(c => c.op === 'ppSwap').length, 1, 'no second swap');
  /* the theme: the nation over the hand, and Play against it */
  P.click('th', { k: TH });
  h = P.m.view();
  assert.match(h, /<div class="prd-strip" role="note">[\s\S]*<span class="prd-eye">Against<\/span> <b data-no-tr="">Brimvik<\/b>/);
  assert.match(h, /Pick the two cards you think Aland beats <b data-no-tr="">Brimvik<\/b> with\./);
  P.click('pick', { i: '1' }); P.click('pick', { i: '3' });
  assert.match(P.m.view(), /Play in the Legion against <b data-no-tr="">Brimvik<\/b> with /);
  P.click('play'); assert.match(P.m.view(), /data-prp="play" disabled>Playing…</); await tick();
  assert.deepEqual(P.calls.find(c => c.op === 'ppPlay'), { op: 'ppPlay', th: TH, p: [1, 3] }, 'no nation sent: the server plays the one it turned over');
  assert.equal(P.PRP.dr, null, 'the draw lapsed with the match'); assert.equal(P.PRP.found, false);
  P.m.skip();
  h = P.m.view();
  assert.match(h, /Brimvik could no longer be met \(it had defended enough today, or left the matching\): Bland stood in\./, 'Bland, not Brimvik, was met');
  assert.match(h, /class="prp-x" aria-hidden="true"><span>vs<\/span><\/span>/, 'the medallion between the two');
  assert.equal((h.match(/class="prd-pip (me|th|lv)"/g) || []).length, match.c.length, 'a pip for every card');
  assert.match(h, /class="prp-side win"|class="prp-side me win"/); assert.match(h, /class="prp-side lose"/, 'the loser dimmed');
  /* a refused swap in the player's words; a page reloaded keeps the draw */
  const no = code => Object.assign(new Error('refused'), { code: 'failed-precondition', details: { code } });
  assert.match(P.m.errText(no('pp_swap')), /You have used the free swap of this match/);
  assert.match(P.m.errText(no('pp_draw')), /Find a match first/);
  const Q = page({ answers: { ppState: state({ draw: d1 }) } });
  Q.m.view(); await tick();
  assert.equal(Q.PRP.found, true, 'a draw kept: the themes are up');
  assert.match(Q.m.view(), /aria-label="Your opponent: Bland"/);
  assert.doesNotMatch(Q.m.view(), /class="prd-card[^"]* prd-in/, 'and not dealt again');
});

test('the records: the longest runs, the most wins in a day and the biggest upsets, kept for good; my own best under a board I am not on; my record page shows them too', async () => {
  const row = (u, nm, r, o = {}) => ({ u, nm, rg: 'meridian', s: 500, g: 1, w: 9, l: 2, d: 0, r, ...o });
  const dy = Math.floor((PP.START + 2 * PP.DAY) / PP.DAY);
  const docs = { 'ppBoard/records': { t: PP.START, run: [row('x1', 'Streaker', 14, { dy }), row('u1', 'Aland', 9)], day: [row('x2', 'Busy', 21, { dy })], upset: [row('x3', 'Giantslayer', 640, { fo: 'Goliath', dy })] } };
  const P = page({ answers: { ppState: state({ me: { s: 140, g: 0, gn: 'Paper II', w: 6, l: 3, d: 1, st: 2, sh: 0, hi: 160, tickets: 7, toNext: 60, pl: 0, xa: [6, 3, 1], xd: [0, 0, 0], bs: 9, bd: 6, bdd: dy, bu: 180, bux: { n: 'Brimvik', t: PP.START } } }) },
    doc: p => docs[p] ? { exists: true, data: () => docs[p] } : { exists: false } });
  P.m.view(); await tick();
  P.click('boards'); P.click('bv', { v: 'records' }); P.m.view(); await tick();
  const h = P.m.view();
  assert.ok(P.reads.includes('ppBoard/records'));
  assert.match(h, /data-prp="bv" data-v="records" aria-selected="true">Records</);
  assert.match(h, /<h3>Longest run of wins<\/h3>/); assert.match(h, /<h3>Most wins in a day<\/h3>/); assert.match(h, /<h3>Biggest upset<\/h3>/);
  assert.match(h, /<b data-no-tr="">Streaker<\/b>[\s\S]*?<b class="num">14<\/b> <span>in a row<\/span><\/span><span class="prr-x">Wednesday 16 December 2026<\/span>/);
  assert.match(h, /<b data-no-tr="">Busy<\/b>[\s\S]*?<b class="num">21<\/b> <span>won<\/span>/);
  assert.match(h, /<b class="num">640<\/b> <span>Seals above<\/span><\/span><span class="prr-x">beat <b data-no-tr="">Goliath<\/b>, Wednesday 16 December 2026<\/span>/);
  assert.doesNotMatch(h.slice(h.indexOf('Longest run'), h.indexOf('Most wins in a day')), /prb-mine/, 'on the board: no line of my own under it');
  assert.match(h, /You: <b>6 won, Wednesday 16 December 2026<\/b>/, 'my best day under a board I am not on');
  assert.match(h, /You: <b>180 Seals above, against <span data-no-tr="">Brimvik<\/span><\/b>/);
  assert.doesNotMatch(h.slice(h.indexOf('prr-sec')), /class="prb-wl/, 'no season’s won–lost beside a record');
  P.click('boards'); P.click('rec');
  const r = P.m.view();
  assert.match(r, /<dt>Best day<\/dt><dd>6 won, Wednesday 16 December 2026<\/dd>/);
  assert.match(r, /<dt>Biggest upset<\/dt><dd>beat a nation 180 Seals above: <span data-no-tr="">Brimvik<\/span><\/dd>/);
});

/* the Pot in the player's panel, and the picture's step (0 empty … 7 overflowing) */
const potOf = h => { const i = h.indexOf('<div class="prp-pot'); return i < 0 ? '' : h.slice(i, h.indexOf('</section>', i)); };
const stepOf = h => (h.match(/data-step="(\d)"/) || [])[1];
const withPot = o => state({ me: { ...state().me, pt: 0, pn: 0, lr: 0, ...o } });

test('the Pot in the panel: empty, filling with its picture, the next win, the last one; Gold; the season’s last day; a server from before it', async () => {
  const show = async (o, more = {}) => { const P = page({ answers: { ppState: { ...withPot(o), ...more } } }); P.m.view(); await tick(); return potOf(P.m.view()); };
  let h = await show({});
  assert.match(h, /^<div class="prp-pot" role="group" aria-label="The Pot">/); assert.match(h, /<span class="prp-pot-of">Empty<\/span>/); assert.equal(stepOf(h), '0');
  assert.match(h, /\+2 for the first win, \+4 for the second, \+6 for the third/); assert.doesNotMatch(h, /data-prp="cash"/, 'nothing to cash in');
  h = await show({ st: 3, pt: 12, pn: 3 });
  assert.match(h, /^<div class="prp-pot on"/); assert.match(h, /<b class="num">12<\/b> <span class="prp-pot-of">of 50 Seals<\/span>/); assert.match(h, /Your next win puts <b>\+8<\/b> in\. A loss empties it\./);
  assert.match(h, /data-prp="cash">Cash in 12 Seals<\/button>/);
  for (const [pt, step] of [[1, 1], [2, 1], [5, 1], [6, 2], [12, 3], [19, 3], [20, 4], [30, 5], [42, 6], [49, 6], [50, 7]]) assert.equal(stepOf(await show({ pt, pn: 1 })), String(step), pt + ' Seals');
  assert.match(await show({ st: 6, pt: 42, pn: 6 }), /Your next win fills it, and all <b>50<\/b> Seals are paid at once\. A loss empties it\./);
  assert.match(await show({ s: 1850, g: 6, gn: 'Gold III', pt: 20, pn: 4 }), /From Gold up the Pot takes no more\. Cash in, or a loss empties it\./);
  assert.equal(await show({ s: 1850, g: 6, gn: 'Gold III' }), '', 'empty in Gold: not shown');
  assert.match(await show({ s: 1550, g: 5, gn: 'Lapis III', st: 3, pt: 12, pn: 3 }), /Your next win puts <b>\+8<\/b> in/, 'Lapis fills it');
  assert.match(await show({ pt: 12, pn: 3 }, { ends: Date.now() + 3600000 }), /The season ends within a day, and the Pot with it: cash in before then\./);
  assert.doesNotMatch(await show({ pt: 12, pn: 3 }, { ends: Date.now() + 3 * PP.DAY }), /ends within a day/);
  const O = page({ answers: { ppState: state() } }); O.m.view(); await tick(); assert.equal(potOf(O.m.view()), '', 'no Pot in the answer: none shown');
  const C = page({ answers: { ppState: withPot({ lr: 3 }) } }); C.m.view(); await tick();
  assert.match(C.m.view(), /<div class="prb-fw"><dt>Comeback<\/dt><dd>\+10 Seals waiting<\/dd><\/div>/);
});

test('Cash in: asked once, the Seals told, the standing from the answer; a promotion lets the draw go; an empty Pot refused', async () => {
  const no = code => Object.assign(new Error('Your Pot is empty.'), { code: 'failed-precondition', details: { code } });
  const ans = { ppState: withPot({ pt: 12, pn: 3 }), ppCash: { ok: true, d: 12, me: withPot({ s: 152 }).me } }, P = page({ answers: ans });
  P.m.view(); await tick(); P.m.view();
  P.click('cash'); assert.match(P.m.view(), /data-prp="cash" disabled>Cashing in…</); P.click('cash'); await tick();
  assert.equal(P.calls.filter(c => c.op === 'ppCash').length, 1, 'once'); assert.deepEqual(P.calls.find(c => c.op === 'ppCash'), { op: 'ppCash' });
  assert.match(P.toasts.at(-1), /Cashed in: 12 Seals from the Pot\./); assert.equal(P.PRP.busy, '');
  assert.ok(P.calls.filter(c => c.op === 'ppState').length >= 2, 'the state read again');
  /* a promotion by it: the draw of the old group is gone */
  const U = page({ answers: { ppState: withPot({ s: 290, pt: 12, pn: 3 }), ppCash: { ok: true, d: 12, up: 1, me: withPot({ s: 302, g: 1, gn: 'Parchment III' }).me } } });
  U.m.view(); await tick(); U.PRP.dr = { n: 5, sw: 1, cards: [] }; U.PRP.found = true; U.PRP.th = TH; U.click('cash'); await tick();
  assert.equal(U.PRP.dr, null); assert.equal(U.PRP.found, false); assert.equal(U.PRP.th, '');
  const E = page({ answers: { ppState: withPot({ pt: 12, pn: 3 }), ppCash: no('pp_pot') } });
  E.m.view(); await tick(); E.click('cash'); await tick();
  assert.equal(E.PRP.st.me.pt, 0, 'cashed in elsewhere: the page empties it'); assert.ok(E.PRP.msg); assert.doesNotMatch(E.m.view(), /data-prp="cash"/);
  /* refused beside a match's result: in a pop-up too, for the page's message stands above the match, out of sight (VIT-JJ6NG) */
  assert.equal(E.toasts.length, 0, 'in the panel the message is beside the button');
  const F = page({ answers: { ppState: withPot({ pt: 12, pn: 3 }), ppCash: no('unavailable') } }); F.m.view(); await tick(); F.m.start(aWins(ppHand()), 'a'); F.m.skip(); F.click('cash'); await tick();
  assert.equal(F.toasts.at(-1), 'Your Pot is empty.'); assert.equal(F.PRP.st.me.pt, 12);
  const Z = page({ answers: { ppState: withPot({}) } }); Z.m.view(); await tick(); Z.click('cash'); await tick();
  assert.ok(!Z.calls.some(c => c.op === 'ppCash'), 'an empty one asks nothing');
});

test('the result tells the run, the Pot and the comeback, with the Pot as the match left it; Cash in beside Next match; not on the defending side', async () => {
  const run = async (A, me, o = {}) => { const m = aWins(ppHand()); Object.assign(m.A, A); if (o.lost) { m.win = 'b'; m.sa = 2; m.sb = 3; } const P = page({ answers: { ppState: withPot(me), ppCash: { ok: true, d: +me.pt || 0, me: withPot({}).me } } });
    P.m.view(); await tick(); P.m.start(m, o.side || 'a'); P.m.skip(); return P; };
  const res = P => { const h = P.m.view(), i = h.indexOf('<div class="prp-res'); return h.slice(i, h.indexOf('</div>', h.indexOf('<div class="prp-btns">', i))); };
  let P = await run({ rn: 3, pot: { a: 6, t: 12 } }, { st: 3, pt: 12, pn: 3 }), h = res(P);
  assert.match(h, /3 in a row: <b>\+6<\/b> in the Pot, <b>12<\/b> Seals wait there/); assert.equal(stepOf(h), '3'); assert.match(h, /data-prp="cash">Cash in 12 Seals<\/button><button[^>]*data-prp="next"/);
  const ids = [...P.m.view().matchAll(/ id="(prp-pot-[^"]+)"/g)].map(x => x[1]); assert.ok(ids.length > 10); assert.equal(new Set(ids).size, ids.length, 'the panel’s picture and the result’s share no id');
  P.click('cash'); await tick(); h = res(P);
  assert.match(h, /in the Pot, cashed in for <b>12<\/b> Seals/); assert.equal(stepOf(h), '0', 'and empty in the picture');
  h = res(await run({ d: 74, rn: 7, pot: { a: 8, t: 0, p: 50 } }, {}));
  assert.match(h, /<div class="prp-pot-p full">/); assert.equal(stepOf(h), '7'); assert.match(h, /7 in a row: the Pot is full, and its <b>50<\/b> Seals are in that/); assert.doesNotMatch(h, /data-prp="cash"/);
  /* it runs over once: drawn again a moment later, it stands full; never with motion reduced (above) */
  const O = page({ motion: '', answers: { ppState: withPot({}) } }), om = aWins(ppHand()); Object.assign(om.A, { d: 74, rn: 7, pot: { a: 8, t: 0, p: 50 } }); O.m.view(); await tick(); O.m.start(om, 'a'); O.m.skip();
  assert.match(O.m.view(), /<div class="prp-pot-p full in">/); O.PRP.potAt.t -= 5000; assert.match(O.m.view(), /<div class="prp-pot-p full">/);
  h = res(await run({ d: -18, pot: { x: 20 } }, { lr: 1 }, { lost: true })); assert.match(h, /The Pot is lost: 20 Seals were in it/); assert.equal(stepOf(h), '0');
  h = res(await run({ d: 34, bk: 1, pot: { a: 2, t: 2 } }, { pt: 2, pn: 1 })); assert.match(h, /Comeback: <b>\+10<\/b> Seals in that, for a win after 3 losses or more in a row/); assert.match(h, /"prp-pot-r"><b>\+2<\/b> in the Pot/, 'a first win: no run to tell');
  assert.match(res(await run({ rn: 4 }, { s: 1550, g: 5, st: 4 })), /<p class="prp-pot-r">4 in a row<\/p>/, 'in Gold: the run alone');
  assert.doesNotMatch(res(await run({ rn: 3, pot: { a: 6, t: 12 } }, {}, { side: 'b' })), /in the Pot|in a row/, 'the other side’s Pot is its own');
});

test('the nation drawn: what a win puts in the Pot, the full Pot and the comeback in what it pays', async () => {
  const draw = async (o, me) => { const c = { at: 0, u: 'u2', nm: 'Bland', rg: 'frostmarch', s: 180, g: 0, gn: 'Paper II', w: 4, l: 2, d: 0, win: 24, loss: -18, ...o };
    const P = page({ answers: { ppState: { ...withPot(me), draw: { n: 5, sw: 1, cards: [c] } } } }); P.m.view(); await tick(); return P.m.view(); };
  assert.match(await draw({ pot: { a: 8, t: 20 } }, { st: 3, pt: 12, pn: 3 }), /Win this for 4 in a row: <b>\+8<\/b> in the Pot, 20 Seals in all\. A loss empties it</);
  assert.match(await draw({ pot: { a: 2, t: 2 } }, { st: 0 }), /A win: <b>\+2<\/b> in the Pot, 2 Seals in all</);
  assert.match(await draw({ win: 74, pot: { a: 8, t: 0, p: 50 } }, { st: 6, pt: 42, pn: 6 }), /Win this for 7 in a row: the Pot is full, and its <b>50<\/b> Seals are in that/);
  assert.match(await draw({ win: 34, bk: 1 }, { st: 0, lr: 3 }), /Your comeback: <b>\+10<\/b> in that/);
  const h = await draw({}, {}); assert.doesNotMatch(h, /prd-pot|Your comeback/);
});

test('How it works and the tutorial tell of the Pot and the comeback; its words in French and Spanish', async () => {
  const UI_D = {}, P = page({ answers: { ppState: withPot({}) } }); P.m.view(); await tick();
  const h = P.m.view();
  assert.match(h, /Matches you win in a row fill your <b>Pot<\/b>: 2 Seals for the first, 4 for the second, 6 for the third/); assert.match(h, /At 50 it is full and pays itself out/); assert.match(h, /your next win after 3 losses in a row pays 10 more/);
  for (const lang of ['fr', 'es']) { const D = {}, Q = page({ lang, UI_D: D, answers: { ppState: withPot({}) } }); Q.m.view(); for (const k of ['The Pot', 'Empty', 'Cashing in…', 'Comeback', 'From Gold up the Pot takes no more. Cash in, or a loss empties it.', 'The season ends within a day, and the Pot with it: cash in before then.']) assert.ok(D[k] && D[k] !== k, lang + ': ' + k); }
  assert.deepEqual(UI_D, {});
});

/* the page reads the state again after a match and after a Pot cashed in; Find a match or a swap pressed meanwhile is newer
   than that answer */
test('a state read before the draw does not take the draw away again', async () => {
  const one = { t: 1, sw: 1, cards: [{ u: 'npc-a', nm: 'Nb' }] }, two = { t: 1, sw: 0, cards: [{ u: 'npc-a', nm: 'Nb' }, { u: 'u3', nm: 'Cl' }] };
  let late = null;
  const st = withPot({ pt: 12, pn: 3 }), ans = { ppState: st, ppCash: () => ({ ok: true, d: 12, me: { ...st.me, pt: 0, pn: 0 } }), ppFind: { draw: one }, ppSwap: { draw: two } };
  const P = page({ motion: '', answers: ans });
  P.m.view(); await tick();
  ans.ppState = () => new Promise(r => { late = r; });
  P.click('cash'); await tick(); assert.ok(late, 'the state is read again after the Pot is cashed in');
  P.click('find'); await tick(); assert.equal(P.PRP.found, true);
  late({ ...st, me: { ...st.me, pt: 0, pn: 0 } }); await tick();
  assert.equal(P.PRP.found, true, 'the themes stay turned up'); assert.equal(P.PRP.dr && P.PRP.dr.cards.length, 1, 'and the nation drawn stays');
  assert.equal(P.PRP.st.me.pt, 0, 'the rest of the answer counts');
  /* a swap the same: the answer from before it still has the first nation */
  ans.ppState = () => new Promise(r => { late = r; });
  P.PRP.at = 0; late = null; P.m.view(); await tick(); assert.ok(late);
  P.click('swap'); await tick(); assert.equal(P.PRP.dr.cards.length, 2);
  late({ ...st, draw: one }); await tick(); assert.equal(P.PRP.dr.cards.length, 2, 'the nation swapped in stays');
  /* a state read after it is believed: the draw gone on the server is gone here */
  ans.ppState = st; P.PRP.at = 0; P.m.view(); await tick(); assert.equal(P.PRP.found, false);
});

/* ── the middle way (docs/par-pari.md › The middle) ── */
test('a Middle card: its blue edge, the rule in words, the target line with the nation’s number on it, a bullseye in gold; both numbers in a match', async () => {
  const P = page({ answers: { ppState: state() } });
  P.nation.s = { ...STATS, wealth: 50, relig: 43.2, cons: 88, tax: 51, happy: 50.1 };
  P.m.view(); await tick(); P.click('find'); await tick();
  let h = P.m.view();
  assert.match(h, /class="prt-tc prt-ev-mid" data-prp="th" data-k="mean"/); assert.match(h, /<span class="prt-flag">Nearest to 50 takes it<\/span>/);
  assert.equal((h.match(/class="prm-dia"/g) || []).length, 5, 'its five cards marked'); assert.match(h, /one the Lot draws|Choose the theme of your next match/);
  P.click('th', { k: 'mean' }); h = P.m.view();
  assert.equal((h.match(/class="prp-card prp-k-mid/g) || []).length, 5); assert.equal((h.match(/class="prm-line"/g) || []).length, 5);
  assert.equal((h.match(/<span class="prp-dir">Middle wins<\/span>/g) || []).length, 5);
  assert.match(h, /class="prm-at me bull" style="left:50%"><svg/, 'exactly 50'); assert.match(h, /<span class="prm-off bull">Bullseye<\/span>/);
  assert.match(h, /class="prm-at me" style="left:43\.2%"><\/span>/); assert.match(h, /<span class="prm-off">6\.8 from 50<\/span>/);
  assert.match(h, /aria-label="Temple on Feast Days \(Moderately Devout\): the number nearest to 50 wins\. Aland: 43\.2, 6\.8 from 50/);
  assert.equal((h.match(/class="prm-off bull"/g) || []).length, 1, '50.1 is not one');
  assert.match(h, /class="prp-hand prm-hand/, 'the taller hand, for the target lines');
  /* the place in the region: the nearest the middle first (the others hold STATS five up and five down) */
  assert.match(h, /1st of 3 in Meridian/);
  /* a match: both numbers on the line, the winner's lit, the distances under the numbers and in the why-line */
  const c = [{ c: 'wealth=', by: 'a', va: 50, vb: 61, w: 'a' }, { c: 'tax=', by: 'b', va: 51, vb: 48, w: 'a' }, { c: 'cons=', by: 'lot', va: 88, vb: 40, w: 'b' }];
  const Q = page({ answers: { ppState: state(), ppPlay: { match: { ...aWins(ppHand()), th: 'mean', c, sa: 2, sb: 1 }, me: state().me, offer: OFFER } } });
  Q.m.view(); await tick(); await deal(Q, 'mean'); Q.click('pick', { i: '0' }); Q.click('pick', { i: '3' }); Q.click('play'); await tick(); h = Q.m.view();
  assert.equal((h.match(/class="prp-pc prp-k-mid prm-pc"/g) || []).length, 3); assert.equal((h.match(/◆ nearest to 50</g) || []).length, 3);
  assert.match(h, /class="prm-at them" style="left:61%"><\/span><span class="prm-at me won bull" style="left:50%"><svg/);
  assert.match(h, /class="prm-at them won" style="left:40%"><\/span><span class="prm-at me" style="left:88%">/);
  assert.match(h, /Comfortably Off, 50\.0 \(a bullseye\) against 61\.0 \(11\.0 from 50\)|A Fair Share, 51\.0 \(1\.0 from 50\) against 48\.0 \(2\.0 from 50\)/);
});

test('the Ides are named with the theme of the day; how it works says the middle’s rule', async () => {
  const P = page({ answers: { ppState: state({ day: 'mean', offer: [{ k: 'mean', why: 'day' }, { k: 'forum', why: 'home' }, { k: 'treasury', why: 'lot' }, { k: 'fence', why: 'mid' }] }) } });
  P.m.view(); await tick(); const h = P.m.view();
  assert.match(h, /Theme of the day: <b>The Golden Mean<\/b>[\s\S]*It is the <b>Ides<\/b>, the middle of the month: the day of the Golden Mean\./);
  assert.match(h, /A <b>blue<\/b> edge is a Middle card: ◆ the number nearest to 50 wins, whichever side of it\./); assert.match(h, /The Golden Mean, the Fence and the Subura have them/);
  const Q = page({ answers: { ppState: state() } }); Q.m.view(); await tick(); assert.doesNotMatch(Q.m.view(), /It is the <b>Ides<\/b>/);
});

test('the board of the most average nations: the first in a frame of its own, the player’s own number and place; the record’s laurels of the middle way', async () => {
  const row = (u, nm, av) => ({ u, nm, rg: 'frostmarch', s: 100, g: 0, w: 1, l: 1, d: 0, av });
  const docs = { 'ppBoard/avg': { k: 0, w: 0, t: PP.START, rows: [row('x1', 'Middling', 98.76), row('x2', 'Soso', 97.1)] } };
  const st = state({ pos: pos({ av: { v: 80, p: [7, 40] } }), me: { ...state().me, xa: [62, 4, 0], tr: { mean: [50, 3, 0], fence: [12, 1, 0] } } });
  const P = page({ answers: { ppState: st }, doc: p => docs[p] ? { exists: true, data: () => docs[p] } : { exists: false } });
  P.m.view(); await tick(); P.click('boards'); P.click('bv', { v: 'avg' }); P.m.view(); await tick(); const h = P.m.view();
  assert.match(h, /data-v="avg" aria-selected="true">Most average</);
  assert.match(h, /class="prm-top" aria-label="The Most Average Nation in the World">[\s\S]*<b data-no-tr="">Middling<\/b>[\s\S]*<b class="num">98\.8<\/b><span>% average<\/span>/);
  assert.equal((h.match(/class="prb-r"/g) || []).length, 2);
  assert.ok(h.includes(`You: <b>${P.core.ppAverage(P.nation.s).toFixed(1)}% average</b>, 7th of 40 in the world`), h.slice(h.indexOf('You: '), h.indexOf('You: ') + 90));
  P.click('boards'); P.click('rec'); const r = P.m.view();
  assert.match(r, /<h4 class="lbl-h">The middle way<\/h4>[\s\S]*Master of the Golden Mean[\s\S]*<b>The Fence<\/b><span>12 won · 13 to silver/);
});

test('the Middle faces are translated, as every card is', async () => {
  for (const lang of ['fr', 'es']) {
    const UI_D = {}, P = page({ UI_D, lang, answers: { ppState: state() } }); P.m.view(); await tick(); P.m.view();
    for (const x of [...Object.values(P.core.PP_MID), 'Middle wins', 'Nearest to 50 takes it', '% average', 'Bullseye', 'The middle way', 'Most average']) assert.ok(UI_D[x] && UI_D[x] !== x, lang + ': ' + x);
  }
});

/* the opponent's card is cream in dark mode too, and .btn.ghost has the page's colours: pale there (24 December 2026) */
test('the Swap button keeps its own dark words on the cream card', () => {
  const css = read('game/parts/css/2026-12-24-par-pari-draw.css');
  assert.match(css, /\.btn\.ghost\.prd-swb\{[^}]*color:#4a1d45\}/); assert.match(css, /\.btn\.ghost\.prd-swb:not\(:disabled\):hover\{[^}]*background:#fff\}/);
});
