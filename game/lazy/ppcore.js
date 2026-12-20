// GENERATED from functions/parpari-core.js by tools/pp-lazy.mjs: do not edit. After changing it, run
//   node tools/pp-lazy.mjs
// The rules of Par Pari as a lazy page (docs/par-pari.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).ppcore=function(G){
'use strict';
const {} = G;
/* Par Pari (docs/par-pari.md): the rules, with no Firebase and no import, so the game runs the very same module
   (game/lazy/ppcore.js, written from this file by `node tools/pp-lazy.mjs`; test/par-pari.test.mjs fails while that
   copy is not current). Only plain `export const` and `export function` here.
   The deck is the nation's twenty stats, each with two faces: Most (the higher number wins) and Least (the lower).
   Every week has one hand of five, the same everywhere (ppHand). Each nation lays two cards, the Lot draws one of the
   rest, and each card in play is a point to the nation with the better number (ppResolve). Seals move with the result
   (ppSettle) and say the group, Paper to Porphyry (ppGroup). The preseason runs from PP.START to Season I (PP.S1);
   a season then runs a month, from the 28th to the 28th, and each one starts every nation again in Paper, Parchment
   or Vellum by the group it ended the last one in (ppPlace, ppRoll). */

const PP = Object.freeze({
  START: Date.UTC(2026, 11, 14),   // Monday 14 December 2026 00:00 UTC: week 0; the preseason is open from here
  S1: Date.UTC(2027, 0, 28),       // Thursday 28 January 2027 00:00 UTC: Season I; a season runs to the same day a month on
  WEEK: 7 * 86400000, DAY: 86400000,
  HAND: 5, PICKS: 2,
  DIV: 100, DIVS: 3,               // Seals a division, divisions a group (Porphyry has none)
  TICKETS: 10,                     // ranked matches a nation plays a day (UTC)
  ATTACKS: 5,                      // ranked matches a nation defends a day
  AGE: 86400000,                   // a nation plays once it is a day old
  GUEST_CAP: 899,                  // a guest nation stops at the top of Vellum
  SHIELD: 3,                       // matches after a promotion that cannot take it back
  STREAK_FROM: 3, STREAK_BONUS: 5,
  DEF_WIN: 5,                      // a defence won
  ASLEEP: 14 * 86400000,           // no Par Pari for this long: out of the matching
  MAX_CARDS: 20,                   // a match that is still level after this many cards is a draw
  WIN: 24, WIN_MIN: 16, WIN_MAX: 32,
  LOSS: 18, LOSS_MIN: 10, LOSS_MAX: 26,
  STEP: 25,                        // one Seal more or less for every 25 between the two nations
  MOST: 0.65                       // the chance a card of the week's hand comes up Most
});

/* the groups, lowest first; each but the last has three divisions of PP.DIV Seals (III, II, I) */
const PP_GROUPS = Object.freeze(['paper', 'parchment', 'vellum', 'bronze', 'marble', 'gold', 'porphyry']);
const PP_GROUP_NAME = Object.freeze({ paper: 'Paper', parchment: 'Parchment', vellum: 'Vellum', bronze: 'Bronze', marble: 'Marble', gold: 'Gold', porphyry: 'Porphyry' });
const PP_TOP = PP_GROUPS.length - 1;
const PP_GROUP_SEALS = PP.DIV * PP.DIVS;
/* the stats, in the game's STAT_KEYS order, and which way each is good (STATS g: 1 good, -1 bad, 0 a stance) */
const PP_STATS = Object.freeze(['civil', 'econ', 'pol', 'wealth', 'equal', 'health', 'edu', 'safety', 'crime', 'env', 'relig', 'cons', 'happy', 'mil', 'corrupt', 'tax', 'culture', 'tour', 'sci', 'weird']);
const PP_G = Object.freeze({ civil: 1, econ: 0, pol: 1, wealth: 1, equal: 1, health: 1, edu: 1, safety: 1, crime: -1, env: 1, relig: 0, cons: 0, happy: 1, mil: 0, corrupt: -1, tax: 0, culture: 1, tour: 1, sci: 1, weird: 0 });
/* the Most face is the game's own ranking title (STATS r); the Least face its opposite */
const PP_MOST = Object.freeze({ civil: 'Most Liberal', econ: 'Most Free-Market', pol: 'Most Democratic', wealth: 'Richest Citizens', equal: 'Most Equal Incomes', health: 'Healthiest Citizens', edu: 'Smartest Citizens', safety: 'Safest Streets', crime: 'Highest Crime Rates', env: 'Greenest Nations', relig: 'Most Devout', cons: 'Most Conservative', happy: 'Most Cheerful Citizens', mil: 'Most Militaristic', corrupt: 'Most Corrupt Governments', tax: 'Highest Taxes', culture: 'Most Cultured', tour: 'Top Tourist Destinations', sci: 'Most Advanced', weird: 'Weirdest' });
const PP_LEAST = Object.freeze({ civil: 'Fewest Civil Rights', econ: 'Most State-Run', pol: 'Least Democratic', wealth: 'Poorest Citizens', equal: 'Most Unequal Incomes', health: 'Sickest Citizens', edu: 'Least Schooled', safety: 'Most Dangerous Streets', crime: 'Lowest Crime Rates', env: 'Most Polluting', relig: 'Most Secular', cons: 'Most Progressive', happy: 'Gloomiest Citizens', mil: 'Most Pacifist', corrupt: 'Cleanest Governments', tax: 'Lowest Taxes', culture: 'Least Cultured', tour: 'Fewest Tourists', sci: 'Least Advanced', weird: 'Most Ordinary' });
/* the stat's own name, for the card's small print */
const PP_STAT_NAME = Object.freeze({ civil: 'Civil Rights', econ: 'Economic Freedom', pol: 'Political Freedom', wealth: 'Prosperity', equal: 'Income Equality', health: 'Public Health', edu: 'Education', safety: 'Safety', crime: 'Crime', env: 'Eco-Friendliness', relig: 'Religiousness', cons: 'Social Conservatism', happy: 'Happiness', mil: 'Militarism', corrupt: 'Corruption', tax: 'Income Tax', culture: 'Culture', tour: 'Tourism', sci: 'Science & Technology', weird: 'Weirdness' });

/* time: the week (0 from PP.START, negative before it), its first moment, the season and the UTC day. The season is 0
   in the preseason (before PP.S1), then 1, 2 …, each from the day of the month PP.S1 is on (the 28th, in every month)
   to the same day of the next month */
const ppWeek = now => Math.floor((now - PP.START) / PP.WEEK);
const ppWeekStart = w => PP.START + w * PP.WEEK;
const S1D = new Date(PP.S1);
const ppSeasonStart = k => k <= 0 ? PP.START : Date.UTC(S1D.getUTCFullYear(), S1D.getUTCMonth() + k - 1, S1D.getUTCDate());
const ppSeasonEnd = k => ppSeasonStart(Math.max(0, k) + 1);
function ppSeason(now) {
  if (!(now >= PP.S1)) return 0;
  const d = new Date(now);
  return (d.getUTCFullYear() - S1D.getUTCFullYear()) * 12 + d.getUTCMonth() - S1D.getUTCMonth() + (d.getUTCDate() >= S1D.getUTCDate() ? 1 : 0);
}
const ppDay = now => Math.floor(now / PP.DAY);
const ppOpen = now => ppWeek(now) >= 0;

/* a card's id is its stat and its face: 'wealth+' (Most) or 'corrupt-' (Least) */
function ppCard(id) {
  const m = typeof id === 'string' ? /^([a-z]+)([+-])$/.exec(id) : null;
  if (!m || !Object.prototype.hasOwnProperty.call(PP_G, m[1])) return null;
  const s = m[1], up = m[2] === '+';
  return { id, s, up, t: up ? PP_MOST[s] : PP_LEAST[s], n: PP_STAT_NAME[s], kind: ppKind(s, up) };
}
/* what winning the card means: good (gold edge), bad (red) or a stance (purple) */
function ppKind(s, up) {
  const g = PP_G[s];
  return g === 0 ? 'stance' : (g > 0) === up ? 'good' : 'bad';
}

/* a small seeded random (FNV-1a into mulberry32): the same numbers in every browser and on the server */
function ppRng(seed) {
  let h = 2166136261 >>> 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  let a = h || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ppShuffle(list, rnd) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
  return a;
}

/* the week's hand: five cards of five different stats, at least one good (gold), one or two bad (red) and at least one
   stance (purple) */
function ppHand(w) {
  const rnd = ppRng('par-pari:' + w);
  for (let t = 0; t < 64; t++) {
    const ids = ppShuffle(PP_STATS, rnd).slice(0, PP.HAND).map(s => s + (rnd() < PP.MOST ? '+' : '-'));
    const kinds = ids.map(id => ppCard(id).kind);
    const bad = kinds.filter(k => k === 'bad').length;
    if (kinds.includes('good') && kinds.includes('stance') && bad >= 1 && bad <= 2) return ids;
  }
  return ['wealth+', 'corrupt+', 'relig+', 'edu+', 'happy-'];
}

/* a nation's number on a stat: its saved value, 0 to 100, one decimal (50 when it has none, as the server's
   savedStats reads a save) */
function ppVal(s, stat) {
  const v = s && Number.isFinite(+s[stat]) ? +s[stat] : 50;
  return Math.round(Math.max(0, Math.min(100, v)) * 10) / 10;
}
/* who takes a card: 'a', 'b' or '' when the numbers are equal */
function ppTake(id, va, vb) {
  const c = ppCard(id);
  if (!c || va === vb) return '';
  return (va > vb) === c.up ? 'a' : 'b';
}
/* how strong a nation is on a card, for its automatic defence hand: its number, or 100 less it on a Least card */
const ppStrength = (id, s) => { const c = ppCard(id); return c ? (c.up ? ppVal(s, c.s) : 100 - ppVal(s, c.s)) : 0; };
/* the defence hand of a nation that set none: its two strongest cards (the first of equals) */
function ppAuto(hand, s) {
  return hand.map((id, i) => [i, ppStrength(id, s)]).sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, PP.PICKS).map(x => x[0]).sort((x, y) => x - y);
}
/* two picks as the server takes them: two different cards of the hand, in order, or null */
function ppPicks(p) {
  if (!Array.isArray(p) || p.length !== PP.PICKS) return null;
  const q = p.map(Number);
  if (!q.every(i => Number.isInteger(i) && i >= 0 && i < PP.HAND) || q[0] === q[1]) return null;
  return q.sort((x, y) => x - y);
}

/* A match. hand: the week's cards; pa, pb: each side's two picks; sa, sb: each side's stats; rnd: the Lot's random.
   The cards turn in this order: a's picks, b's picks, a card both picked (a Face-off, once), then the Lot, one of the
   cards nobody picked. Still level: sudden death, the hand's other unplayed cards and then the rest of the deck, one
   at a time, until one side leads, at most PP.MAX_CARDS cards in all. Returns {c: [{c, by, va, vb, w}], sa, sb, win}. */
function ppResolve({ hand, pa, pb, sa, sb, rnd }) {
  const c = [];
  let A = 0, B = 0;
  const play = (id, by) => {
    const k = ppCard(id), va = ppVal(sa, k.s), vb = ppVal(sb, k.s), w = ppTake(id, va, vb);
    if (w === 'a') A++; else if (w === 'b') B++;
    c.push({ c: id, by, va, vb, w });
  };
  const both = pa.filter(i => pb.includes(i));
  for (const i of pa) if (!both.includes(i)) play(hand[i], 'a');
  for (const i of pb) if (!both.includes(i)) play(hand[i], 'b');
  for (const i of both) play(hand[i], 'ab');
  const rest = hand.map((_, i) => i).filter(i => !pa.includes(i) && !pb.includes(i));
  const lot = rest[Math.floor(rnd() * rest.length)];
  play(hand[lot], 'lot');
  if (A === B) {
    const left = ppShuffle(rest.filter(i => i !== lot), rnd).map(i => hand[i]);
    const used = new Set(hand.map(id => ppCard(id).s));
    const deck = ppShuffle(PP_STATS.filter(s => !used.has(s)), rnd).map(s => s + (rnd() < PP.MOST ? '+' : '-'));
    for (const id of [...left, ...deck]) {
      if (A !== B || c.length >= PP.MAX_CARDS) break;
      play(id, 'sd');
    }
  }
  return { c, sa: A, sb: B, win: A > B ? 'a' : B > A ? 'b' : '' };
}

/* the group Seals put a nation in: {g: index, k, n: its name, d: division 3 (III) to 1 (I), 0 in Porphyry, lo, hi,
   name: 'Paper III'} */
function ppGroup(seals) {
  const s = Math.max(0, Math.floor(+seals || 0)), g = Math.min(PP_TOP, Math.floor(s / PP_GROUP_SEALS)), k = PP_GROUPS[g];
  const lo = g * PP_GROUP_SEALS, d = g === PP_TOP ? 0 : PP.DIVS - Math.floor((s - lo) / PP.DIV);
  return { g, k, n: PP_GROUP_NAME[k], d, lo, hi: g === PP_TOP ? Infinity : lo + PP_GROUP_SEALS - 1, name: PP_GROUP_NAME[k] + (d ? ' ' + ['', 'I', 'II', 'III'][d] : '') };
}
/* Seals to the next division or group (0 in Porphyry) */
function ppToNext(seals) {
  const s = Math.max(0, Math.floor(+seals || 0)), G = ppGroup(s);
  return G.g === PP_TOP ? 0 : (Math.floor(s / PP.DIV) + 1) * PP.DIV - s;
}
/* where a nation starts a season, by the group it ended the last one in: the first division (III) of Paper, Parchment or
   Vellum, so a strong nation skips the groups below */
const PP_PLACE = Object.freeze({ paper: 'paper', parchment: 'paper', vellum: 'parchment', bronze: 'parchment', marble: 'vellum', gold: 'vellum', porphyry: 'vellum' });
const ppPlace = seals => PP_GROUPS.indexOf(PP_PLACE[ppGroup(seals).k]) * PP_GROUP_SEALS;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/* a win pays more against a nation above, a loss costs more against one below */
const ppGain = (me, opp) => clamp(PP.WIN + Math.round((opp - me) / PP.STEP), PP.WIN_MIN, PP.WIN_MAX);
const ppLoss = (me, opp) => clamp(PP.LOSS + Math.round((me - opp) / PP.STEP), PP.LOSS_MIN, PP.LOSS_MAX);

/* a ladder record as the rules read it, every field there (a missing record is a new nation in Paper) */
function ppRecord(L) {
  const o = L && typeof L === 'object' ? L : {}, n = v => Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0;
  const ls = o.ls && typeof o.ls === 'object' ? { k: n(o.ls.k), g: Math.min(PP_TOP, n(o.ls.g)), s: n(o.ls.s), w: n(o.ls.w), l: n(o.ls.l), d: n(o.ls.d) } : null;
  return { s: n(o.s), w: n(o.w), l: n(o.l), d: n(o.d), st: n(o.st), sh: n(o.sh), hi: n(o.hi), ss: n(o.ss), at: n(o.at),
    dd: n(o.dd), dn: n(o.dn), df: n(o.df), mt: Array.isArray(o.mt) ? o.mt.filter(x => typeof x === 'string').slice(0, 40) : [], ls };
}
/* A record carried into season k (ss is the season it was last in). Each season turned places the nation again
   (ppPlace), so one that sat a season out slides on down; the season's counts start again, and ls keeps how the last
   season played ended: {k: that season, g: its group, s: its Seals, w, l, d}. */
function ppRoll(L, k) {
  const R = ppRecord(L);
  if (R.ss >= k) return R;
  let s = R.s;
  for (let i = R.ss; i < k && s > 0 && i < R.ss + PP_GROUPS.length; i++) s = ppPlace(s);
  const ls = R.w + R.l + R.d > 0 ? { k: R.ss, g: ppGroup(R.s).g, s: R.s, w: R.w, l: R.l, d: R.d } : R.ls;
  return { ...R, s, w: 0, l: 0, d: 0, st: 0, sh: 0, hi: s, ss: k, ls };
}
/* the record on a given day: the day's counts start again when the day has turned */
function ppToday(L, now) {
  const R = ppRecord(L), day = ppDay(now);
  return R.dd === day ? R : { ...R, dd: day, dn: 0, df: 0, mt: [] };
}
/* ranked matches left today */
const ppTickets = (L, now) => Math.max(0, PP.TICKETS - ppToday(L, now).dn);

/* A result on one side's record. ev {role: 'a' attacker | 'b' defender, res: 'w' | 'l' | 'd', opp: the other side's
   Seals, npc: the other side is a computer nation, guest: this side is a guest nation, foe: the other side's id, now}.
   Returns {L: the record after, d: the Seals it gained or lost, up: moved up a group, down: moved down a group}. Only
   the nation's own match moves at (its last Par Pari): a nation that only defends falls asleep after PP.ASLEEP. */
function ppSettle(L0, ev) {
  const now = ev.now || 0, R = ppToday(L0, now), s = R.s, G = ppGroup(s);
  let d = 0;
  if (ev.res === 'w') d = ev.role === 'a' ? ppGain(s, ev.opp) : PP.DEF_WIN;
  else if (ev.res === 'l') d = -(ev.role === 'a' ? ppLoss(s, ev.opp) : Math.round(ppLoss(s, ev.opp) / 2));
  if (ev.npc) d = d > 0 ? Math.round(d / 2) : -Math.round(-d / 2);
  const st = ev.role === 'a' ? (ev.res === 'w' ? R.st + 1 : ev.res === 'l' ? 0 : R.st) : R.st;
  if (ev.role === 'a' && ev.res === 'w' && st >= PP.STREAK_FROM && G.g < PP_GROUPS.indexOf('gold')) d += PP.STREAK_BONUS;
  let s2 = Math.max(0, s + d);
  if (d < 0 && R.sh > 0) s2 = Math.max(s2, G.lo);
  if (ev.guest) s2 = Math.min(s2, Math.max(PP.GUEST_CAP, s));
  const G2 = ppGroup(s2), up = G2.g > G.g, down = G2.g < G.g;
  const sh = up ? PP.SHIELD : ev.role === 'a' && R.sh > 0 ? R.sh - 1 : R.sh;
  const out = { ...R, s: s2, st, sh, hi: Math.max(R.hi, s2), at: ev.role === 'a' ? now : R.at,
    w: R.w + (ev.res === 'w' ? 1 : 0), l: R.l + (ev.res === 'l' ? 1 : 0), d: R.d + (ev.res === 'd' ? 1 : 0),
    dn: R.dn + (ev.role === 'a' ? 1 : 0), df: R.df + (ev.role === 'b' ? 1 : 0),
    mt: ev.foe && !R.mt.includes(ev.foe) ? [...R.mt, ev.foe].slice(-40) : R.mt };
  return { L: out, d: s2 - s, up, down };
}

/* May the matching put them (a ladder record of another nation, with u its id, g its group, al its alliance, at its
   last Par Pari) against me? Never myself, another group, my own alliance, one I met today, one asleep, or one that
   has already defended PP.ATTACKS times today. */
function ppCanMeet(me, them, now) {
  if (!them || !me || them.u === me.u || them.g !== me.g) return false;
  if (me.al && them.al === me.al) return false;
  if (ppToday(me, now).mt.includes(them.u)) return false;
  if (!(+them.at > 0) || now - them.at > PP.ASLEEP) return false;
  return ppToday(them, now).df < PP.ATTACKS;
}

/* the Par Pari chat's line for a match: 'pp' and the start of the match's id, 20 characters as every chat line id */
const ppLineId = id => ('pp' + String(id).replace(/[^A-Za-z0-9]/g, '')).slice(0, 20).padEnd(20, '0');
return Object.freeze({PP, PP_GROUPS, PP_GROUP_NAME, PP_TOP, PP_GROUP_SEALS, PP_STATS, PP_G, PP_MOST, PP_LEAST, PP_STAT_NAME, ppWeek, ppWeekStart, ppSeasonStart, ppSeasonEnd, ppSeason, ppDay, ppOpen, ppCard, ppKind, ppRng, ppShuffle, ppHand, ppVal, ppTake, ppStrength, ppAuto, ppPicks, ppResolve, ppGroup, ppToNext, PP_PLACE, ppPlace, ppGain, ppLoss, ppRecord, ppRoll, ppToday, ppTickets, ppSettle, ppCanMeet, ppLineId});
};
