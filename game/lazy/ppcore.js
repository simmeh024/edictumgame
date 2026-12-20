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
   or Vellum by the group it ended the last one in (ppPlace, ppRoll). Each nation's record also keeps its first win of
   the day (a bonus), its all-time results, every card it has played and the nations it has met (its record page, and
   its nemesis), and what its defence hand did while its player was away (ppSettle). */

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
  MOST: 0.65,                      // the chance a card of the week's hand comes up Most
  FIRST_WIN: 10,                   // Seals more for the first match a nation wins in a day (UTC), as the attacker
  FOES: 30,                        // the nations a record remembers having met (its nemesis among them)
  SHOUT_G: 2,                      // a promotion to this group (Vellum) or above is told in the region's chat
  UPSET: 150,                      // a win against a nation this many Seals above is an upset, told in both regions' chats
  CUP_MIN: 10,                     // matches against other regions a region needs in a week to stand in the Regional Cup
  BOARD: 100, BOARD_G: 25, BOARD_R: 25, BOARD_C: 10, HALL: 10  // the boards' lengths: world, group, region, card; the Hall
});

/* the groups, lowest first; each but the last has three divisions of PP.DIV Seals (III, II, I) */
const PP_GROUPS = Object.freeze(['paper', 'parchment', 'vellum', 'bronze', 'marble', 'gold', 'porphyry']);
const PP_GROUP_NAME = Object.freeze({ paper: 'Paper', parchment: 'Parchment', vellum: 'Vellum', bronze: 'Bronze', marble: 'Marble', gold: 'Gold', porphyry: 'Porphyry' });
const PP_TOP = PP_GROUPS.length - 1;
/* the Card Studio's level above the top group: a nation that reached Porphyry in Season I (ppStudioLv) */
const PP_VICTOR = PP_TOP + 1;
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

/* a ladder record as the rules read it, every field there (a missing record is a new nation in Paper). top is the
   highest group it has ever reached (the Card Studio's unlocks; no season takes it back), cd its studio design, c1 the
   highest group it reached in a match of Season I (its crates, PP_CRATES; kept for good). Kept for good too, across
   seasons: fw the UTC day of its last first-win bonus, bs its longest run of wins, xa and xd its attacks and defences
   [won, lost, drawn], cs every card it has played {card: [taken, lost, level, its own pick]}, nb the nations it has
   met {id: {n: name, w, l, d, t: last}} (PP.FOES of them), and ay what its defence hand did since the player last
   looked: {n matches, w, l, d, s: Seals, f: the first, t: the last}, or null */
const PP_CARD_ID = /^[a-z]+[+-]$/;
function ppRecord(L) {
  const o = L && typeof L === 'object' ? L : {}, n = v => Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0;
  const ls = o.ls && typeof o.ls === 'object' ? { k: n(o.ls.k), g: Math.min(PP_TOP, n(o.ls.g)), s: n(o.ls.s), w: n(o.ls.w), l: n(o.ls.l), d: n(o.ls.d) } : null;
  const s = n(o.s), top = Math.min(PP_TOP, Math.max(n(o.top), ppGroup(s).g));
  const three = a => Array.isArray(a) ? [n(a[0]), n(a[1]), n(a[2])] : [0, 0, 0];
  const cs = {};
  if (o.cs && typeof o.cs === 'object' && !Array.isArray(o.cs)) for (const k of Object.keys(o.cs)) if (PP_CARD_ID.test(k) && ppCard(k) && Array.isArray(o.cs[k])) cs[k] = [0, 1, 2, 3].map(i => n(o.cs[k][i]));
  const nb = {};
  if (o.nb && typeof o.nb === 'object' && !Array.isArray(o.nb)) for (const k of Object.keys(o.nb).slice(0, PP.FOES * 2)) {
    const f = o.nb[k];
    if (/^[\w-]{1,128}$/.test(k) && f && typeof f === 'object') nb[k] = { n: String(f.n || '').slice(0, 80), w: n(f.w), l: n(f.l), d: n(f.d), t: n(f.t) };
  }
  const ay = o.ay && typeof o.ay === 'object' && n(o.ay.n) > 0
    ? { n: n(o.ay.n), w: n(o.ay.w), l: n(o.ay.l), d: n(o.ay.d), s: Number.isFinite(+o.ay.s) ? Math.round(+o.ay.s) : 0, f: n(o.ay.f), t: n(o.ay.t) } : null;
  return { s, w: n(o.w), l: n(o.l), d: n(o.d), st: n(o.st), sh: n(o.sh), hi: n(o.hi), ss: n(o.ss), at: n(o.at),
    dd: n(o.dd), dn: n(o.dn), df: n(o.df), mt: Array.isArray(o.mt) ? o.mt.filter(x => typeof x === 'string').slice(0, 40) : [], ls, top, cd: ppCdClean(o.cd),
    c1: Math.min(PP_TOP, n(o.c1)), fw: n(o.fw), bs: Math.max(n(o.bs), n(o.st)), xa: three(o.xa), xd: three(o.xd), cs, nb, ay };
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
   Seals, npc: the other side is a computer nation, guest: this side is a guest nation, foe: the other side's id, fnm:
   its name, c: the match's cards ({c, by, w}, as ppResolve gives them), now}.
   Returns {L: the record after, d: the Seals it gained or lost, up: moved up a group, down: moved down a group, fw: the
   first-win bonus was in d}. Only the nation's own match moves at (its last Par Pari): a nation that only defends falls
   asleep after PP.ASLEEP. A match of Season I, either side, notes the highest group the nation has stood in this
   season (c1: the group the season placed it in, and the one the match leaves it in), which opens its crates
   (PP_CRATES). The first match a nation wins as the attacker on a UTC day pays PP.FIRST_WIN more (fw: that day). */
function ppSettle(L0, ev) {
  const now = ev.now || 0, R = ppToday(L0, now), s = R.s, G = ppGroup(s), day = ppDay(now);
  let d = 0;
  if (ev.res === 'w') d = ev.role === 'a' ? ppGain(s, ev.opp) : PP.DEF_WIN;
  else if (ev.res === 'l') d = -(ev.role === 'a' ? ppLoss(s, ev.opp) : Math.round(ppLoss(s, ev.opp) / 2));
  if (ev.npc) d = d > 0 ? Math.round(d / 2) : -Math.round(-d / 2);
  const st = ev.role === 'a' ? (ev.res === 'w' ? R.st + 1 : ev.res === 'l' ? 0 : R.st) : R.st;
  if (ev.role === 'a' && ev.res === 'w' && st >= PP.STREAK_FROM && G.g < PP_GROUPS.indexOf('gold')) d += PP.STREAK_BONUS;
  const fb = ev.role === 'a' && ev.res === 'w' && R.fw !== day ? PP.FIRST_WIN : 0;
  d += fb;
  let s2 = Math.max(0, s + d);
  if (d < 0 && R.sh > 0) s2 = Math.max(s2, G.lo);
  if (ev.guest) s2 = Math.min(s2, Math.max(PP.GUEST_CAP, s));
  const G2 = ppGroup(s2), up = G2.g > G.g, down = G2.g < G.g;
  const sh = up ? PP.SHIELD : ev.role === 'a' && R.sh > 0 ? R.sh - 1 : R.sh;
  const c1 = ppSeason(now) === PP_CRATE_SEASON ? Math.max(R.c1, G.g, G2.g) : R.c1;
  const ri = ev.res === 'w' ? 0 : ev.res === 'l' ? 1 : 2, bump = (a, on) => on ? a.map((v, i) => i === ri ? v + 1 : v) : a;
  const out = { ...R, s: s2, st, sh, hi: Math.max(R.hi, s2), top: Math.max(R.top, G2.g), c1, at: ev.role === 'a' ? now : R.at,
    w: R.w + (ev.res === 'w' ? 1 : 0), l: R.l + (ev.res === 'l' ? 1 : 0), d: R.d + (ev.res === 'd' ? 1 : 0),
    dn: R.dn + (ev.role === 'a' ? 1 : 0), df: R.df + (ev.role === 'b' ? 1 : 0),
    mt: ev.foe && !R.mt.includes(ev.foe) ? [...R.mt, ev.foe].slice(-40) : R.mt,
    fw: fb ? day : R.fw, bs: Math.max(R.bs, st), xa: bump(R.xa, ev.role === 'a'), xd: bump(R.xd, ev.role === 'b'),
    cs: ppCardTally(R.cs, ev.c, ev.role), nb: ppFoeTally(R.nb, ev.foe, ev.fnm, ev.res, now),
    ay: ev.role === 'b' ? { n: (R.ay ? R.ay.n : 0) + 1, w: (R.ay ? R.ay.w : 0) + (ev.res === 'w' ? 1 : 0), l: (R.ay ? R.ay.l : 0) + (ev.res === 'l' ? 1 : 0),
      d: (R.ay ? R.ay.d : 0) + (ev.res === 'd' ? 1 : 0), s: (R.ay ? R.ay.s : 0) + (s2 - s), f: R.ay && R.ay.f ? R.ay.f : now, t: now } : R.ay };
  return { L: out, d: s2 - s, up, down, fw: fb > 0 };
}
/* a match's cards on one side's record: each card in play taken, lost or level, and whether it was the side's own pick
   (a Face-off is both sides' own) */
function ppCardTally(cs0, c, role) {
  const cs = { ...(cs0 || {}) };
  if (!Array.isArray(c) || (role !== 'a' && role !== 'b')) return cs;
  for (const x of c) {
    if (!x || typeof x.c !== 'string' || !ppCard(x.c)) continue;
    const v = (cs[x.c] || [0, 0, 0, 0]).slice();
    if (x.w === role) v[0]++; else if (x.w) v[1]++; else v[2]++;
    if (x.by === role || x.by === 'ab') v[3]++;
    cs[x.c] = v;
  }
  return cs;
}
/* a match on the record of the nations met: the other side's name, its wins, losses and draws against it; the PP.FOES
   met most (the latest first among equals) are kept */
function ppFoeTally(nb0, foe, fnm, res, now) {
  const nb = { ...(nb0 || {}) };
  if (typeof foe !== 'string' || !/^[\w-]{1,128}$/.test(foe) || !fnm) return nb;
  const f = nb[foe] || { n: '', w: 0, l: 0, d: 0, t: 0 };
  nb[foe] = { n: String(fnm).slice(0, 80), w: f.w + (res === 'w' ? 1 : 0), l: f.l + (res === 'l' ? 1 : 0), d: f.d + (res === 'd' ? 1 : 0), t: now || f.t };
  const ids = Object.keys(nb);
  if (ids.length > PP.FOES) {
    const keep = new Set(ids.sort((x, y) => (nb[y].w + nb[y].l + nb[y].d) - (nb[x].w + nb[x].l + nb[x].d) || nb[y].t - nb[x].t).slice(0, PP.FOES));
    for (const k of ids) if (!keep.has(k)) delete nb[k];
  }
  return nb;
}

/* ───────── Why a match ended as it did, and a nation's record (docs/par-pari.md › Your record) ───────── */
/* the card that won the match: the winner's point that put it out of reach (one more than the loser's points); -1
   for a draw */
function ppWhy(c, win) {
  if (!Array.isArray(c) || (win !== 'a' && win !== 'b')) return -1;
  const lose = win === 'a' ? 'b' : 'a', need = c.filter(x => x && x.w === lose).length + 1;
  let n = 0;
  for (let i = 0; i < c.length; i++) if (c[i] && c[i].w === win && ++n === need) return i;
  return -1;
}
/* the card a side lost by the least: the one that came nearest to turning the match; -1 when it lost none */
function ppNearest(c, side) {
  if (!Array.isArray(c) || (side !== 'a' && side !== 'b')) return -1;
  let best = -1, gap = Infinity;
  c.forEach((x, i) => { if (x && x.w && x.w !== side) { const g = Math.abs((+x.va || 0) - (+x.vb || 0)); if (g < gap) { gap = g; best = i; } } });
  return best;
}
/* a record's cards, the most played first: {c: card, t: taken, l: lost, e: level, p: its own pick, n: played, r: the
   share taken of those decided, or -1 } */
function ppCardRates(cs) {
  return Object.keys(cs || {}).filter(k => ppCard(k)).map(k => { const [t, l, e, p] = cs[k]; return { c: k, t, l, e, p, n: t + l + e, r: t + l ? t / (t + l) : -1 }; })
    .sort((x, y) => y.n - x.n || y.r - x.r || (x.c < y.c ? -1 : 1));
}
/* the best and the worst card, among those decided at least min times; null where none qualifies */
function ppBestWorst(cs, min = 3) {
  const ok = ppCardRates(cs).filter(x => x.t + x.l >= min);
  if (!ok.length) return { best: null, worst: null };
  const by = ok.slice().sort((x, y) => y.r - x.r || (y.t + y.l) - (x.t + x.l) || (x.c < y.c ? -1 : 1));
  return { best: by[0], worst: by.length > 1 ? by[by.length - 1] : null };
}
/* the nemesis: the nation that has beaten this one most, at least twice and more often than it lost to it */
function ppNemesis(nb) {
  const list = Object.keys(nb || {}).map(u => ({ u, ...nb[u] })).filter(f => f.l >= 2 && f.l > f.w);
  list.sort((x, y) => y.l - x.l || x.w - y.w || y.t - x.t);
  return list[0] || null;
}
/* how strong a nation is on each card of a hand (ppStrength): what the boards and the places in a group compare */
const ppStrengths = (hand, s) => (Array.isArray(hand) ? hand : []).map(id => Math.round(ppStrength(id, s) * 10) / 10);
/* the Regional Cup's table for a week, from {region: {p: matches against other regions, w: won}}: the regions with
   PP.CUP_MIN matches by the share won (then wins, then matches), then the rest by wins. q: it stands in the Cup */
function ppCupTable(r) {
  const rows = Object.keys(r && typeof r === 'object' ? r : {}).map(rg => { const p = Math.max(0, Math.floor(+r[rg].p || 0)), w = Math.max(0, Math.min(p, Math.floor(+r[rg].w || 0))); return { rg, p, w, q: p >= PP.CUP_MIN }; }).filter(x => x.p > 0);
  return rows.sort((x, y) => (y.q - x.q) || (x.q ? y.w / y.p - x.w / x.p : 0) || y.w - x.w || y.p - x.p || (x.rg < y.rg ? -1 : 1));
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

/* ───────── The Card Studio (docs/par-pari.md › The Card Studio) ─────────
   How a nation's cards look: the back (pattern, colours, emblem), the face's frame, the wax seal it stamps on a card
   it wins, and a finish. Each piece is unlocked for good by a group (g): the highest group the nation has ever reached
   (top, the preseason included) keeps it through every season's reset. The studio opens at Vellum; every group above
   it adds more pieces, and better ones (gloss at Marble, a moving foil at Gold, holographic at Porphyry). The first
   piece of each kind is the classic one every nation has. Four more (g PP_VICTOR) are the Victor's: they need Porphyry
   reached in Season I (c1), not just top, so every check reads the nation's studio level (ppStudioLv), not top. */
const PP_STUDIO_AT = 2;
const PP_STUDIO_KINDS = Object.freeze([['b', 'Back'], ['t', 'Colours'], ['e', 'Emblem'], ['f', 'Frame'], ['s', 'Seal'], ['x', 'Finish']]);
const piece = (id, g, n) => Object.freeze({ id, g, n });
const PP_STUDIO = Object.freeze({
  b: Object.freeze([piece('classic', 0, 'Classic'), piece('lattice', 2, 'Lattice'), piece('stripes', 2, 'Stripes'), piece('checker', 2, 'Chequer'), piece('dots', 2, 'Dots'),
    piece('meander', 3, 'Meander'), piece('scales', 3, 'Scales'), piece('marble', 4, 'Marble veins'), piece('laurel', 4, 'Laurel'),
    piece('sunburst', 5, 'Sunburst'), piece('mosaic', 5, 'Mosaic'), piece('imperial', 6, 'Imperial stone'), piece('arena', PP_VICTOR, 'The Colosseum')]),
  t: Object.freeze([piece('aubergine', 0, 'Aubergine'), piece('navy', 2, 'Navy'), piece('forest', 2, 'Forest'), piece('crimson', 2, 'Crimson'), piece('slate', 2, 'Slate'), piece('teal', 2, 'Teal'),
    piece('bronze', 3, 'Bronze'), piece('copper', 3, 'Copper'), piece('marble', 4, 'Marble'), piece('onyx', 4, 'Onyx'),
    piece('gold', 5, 'Gold'), piece('ivory', 5, 'Ivory and gold'), piece('porphyry', 6, 'Porphyry'), piece('imperial', 6, 'Imperial')]),
  e: Object.freeze([piece('pp', 0, 'PP'), piece('initials', 2, 'Your initials'), piece('star', 2, 'Star'), piece('moon', 2, 'Moon'),
    piece('tower', 3, 'Tower'), piece('shield', 3, 'Shield'), piece('column', 4, 'Column'), piece('scales', 4, 'Scales'),
    piece('crown', 5, 'Crown'), piece('wreath', 5, 'Wreath'), piece('sol', 6, 'Sol'), piece('palm', PP_VICTOR, 'Palm of victory')]),
  f: Object.freeze([piece('plain', 0, 'Plain'), piece('double', 2, 'Double rule'), piece('corners', 2, 'Corners'), piece('rope', 3, 'Rope'),
    piece('columns', 4, 'Columns'), piece('filigree', 5, 'Filigree'), piece('imperial', 6, 'Imperial'), piece('victor', PP_VICTOR, 'Victor’s laurel')]),
  s: Object.freeze([piece('red', 0, 'Red wax'), piece('blue', 2, 'Blue wax'), piece('green', 2, 'Green wax'), piece('black', 3, 'Black wax'), piece('bronze', 3, 'Bronze'),
    piece('silver', 4, 'Silver'), piece('gold', 5, 'Gold'), piece('porphyry', 6, 'Porphyry'), piece('victor', PP_VICTOR, 'Victor’s gold')]),
  x: Object.freeze([piece('matte', 0, 'Matte'), piece('gloss', 4, 'Gloss'), piece('foil', 5, 'Gold foil'), piece('holo', 6, 'Holographic')])
});
/* a back's colours: [ground, pattern, gilt] */
const PP_TONES = Object.freeze({ aubergine: ['#4a1d45', '#6b2a5e', '#d9b75f'], navy: ['#1f2f5c', '#2e437d', '#c9d6f0'], forest: ['#1f4d3a', '#2c6a50', '#d8c98f'],
  crimson: ['#6e1a20', '#8c2a31', '#f0d2a8'], slate: ['#3a4250', '#4b5565', '#e5e7eb'], teal: ['#0f5257', '#17706f', '#f2e2b5'],
  bronze: ['#5e3a1c', '#7a4d26', '#e8b37a'], copper: ['#6f3418', '#8f4722', '#f3c09a'], marble: ['#ecebe7', '#c9ccd1', '#5b6472'],
  onyx: ['#18181b', '#2c2c31', '#d1d5db'], gold: ['#3b2a00', '#5a4100', '#f6d365'], ivory: ['#f5ecd7', '#e3d3ac', '#a77d05'],
  porphyry: ['#5b1f52', '#7a2d6e', '#f0c6e6'], imperial: ['#2a0a28', '#4a1d45', '#f6d365'] });
/* a seal's colours: [wax, letters] */
const PP_SEAL_TONES = Object.freeze({ red: ['#9b1c1c', '#f8e7da'], blue: ['#1e3a8a', '#dbe5ff'], green: ['#166534', '#dcfce7'], black: ['#1f2937', '#e5e7eb'],
  bronze: ['#8f5524', '#fde6c8'], silver: ['#9ca3af', '#1f2937'], gold: ['#b8860b', '#fff4cc'], porphyry: ['#6b2a5e', '#f6d365'], victor: ['#c9a227', '#4a1442'] });
const PIECES = Object.fromEntries(Object.keys(PP_STUDIO).map(k => [k, Object.fromEntries(PP_STUDIO[k].map(p => [p.id, p]))]));
const PP_CD0 = Object.freeze(Object.fromEntries(Object.keys(PP_STUDIO).map(k => [k, PP_STUDIO[k][0].id])));
/* a design as it is kept: known pieces other than the classic ones, or null */
function ppCdClean(o) {
  if (!o || typeof o !== 'object') return null;
  const out = {};
  for (const k of Object.keys(PP_CD0)) if (typeof o[k] === 'string' && PIECES[k][o[k]] && o[k] !== PP_CD0[k]) out[k] = o[k];
  return Object.keys(out).length ? out : null;
}
/* the design a nation's cards show: every piece of it the nation has unlocked (top), the classic one otherwise */
function ppCd(o, top) {
  const t = Math.floor(+top || 0), out = { ...PP_CD0 };
  if (o && typeof o === 'object') for (const k of Object.keys(PP_CD0)) { const p = typeof o[k] === 'string' ? PIECES[k][o[k]] : null; if (p && p.g <= t) out[k] = p.id; }
  return out;
}
/* why a design may not be kept: '' when it may, 'pp_design' for a piece that does not exist, 'pp_locked' for one the
   nation has not unlocked (need: the group that unlocks it) */
function ppCdCheck(o, top) {
  const t = Math.floor(+top || 0);
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { code: 'pp_design' };
  /* every piece but the classic ones is won at Vellum or above, so the classic look is always allowed */
  let need = 0;
  for (const k of Object.keys(o)) {
    const p = Object.prototype.hasOwnProperty.call(PIECES, k) && typeof o[k] === 'string' ? PIECES[k][o[k]] : null;
    if (!p) return { code: 'pp_design' };
    if (p.g > t) need = Math.max(need, p.g);
  }
  return need ? { code: 'pp_locked', need } : { code: '' };
}
/* the pieces a group unlocks, and how many a nation has unlocked */
const ppUnlocksAt = g => Object.keys(PP_STUDIO).flatMap(k => PP_STUDIO[k].filter(p => p.g === g && g > 0).map(p => ({ k, ...p })));
const ppUnlocked = top => Object.keys(PP_STUDIO).reduce((n, k) => n + PP_STUDIO[k].filter(p => p.g > 0 && p.g <= Math.floor(+top || 0)).length, 0);
/* a nation's studio level, what its pieces are checked against: the highest group it has reached (top), or PP_VICTOR
   once it reached Porphyry in Season I (c1) */
const ppStudioLv = R => R && Math.floor(+R.c1 || 0) >= PP_TOP ? PP_VICTOR : Math.max(0, Math.min(PP_TOP, Math.floor(+(R && R.top) || 0)));

/* ───────── The Season I crates (docs/par-pari.md › The Season I crates) ─────────
   For Season I only, for now: every group a nation stands in during a match of Season I, from Parchment up, opens its
   crate of Colosseum pieces for Customise, and every crate below it with it (a nation the season placed in Vellum, or
   one that skips a group, misses none). c1 on the ladder record is that highest group (ppSettle), kept for good.
   Porphyry's crate is the Victor's: its pieces, and with c1 at Porphyry the Victor's pieces in the Card Studio and the
   laurel beside the nation's name. The game draws the pieces (game/parts/js/2026-12-21-colosseum.js, which keeps the
   same ids) and keeps the crates opened in the nation's record (n.ppc: bit g - 1 for the crate of group g). The ids are
   here too, so the save keeps a crate and its pieces to the nations whose ladder record has earned it (ppCrateKeep). */
const PP_CRATE_SEASON = 1;
const crate = (g, n, x, ids) => Object.freeze({ g, n, x, ids: Object.freeze(ids) });
const PP_CRATES = Object.freeze([
  crate(1, 'The Tessera', 'the ticket in', ['t-spectator', 'ps-tessera', 'lp-i-libellus', 'a-sand']),
  crate(2, 'The Procession', 'the parade before the games', ['s-ludi', 'ls-s-laurel', 'lm-lion', 'lg-s-ave']),
  crate(3, 'The Gladiators', 'the fighters and their arms', ['sh-parmula', 'c-murmillo', 'e-murmillo', 'p-retiarius', 'tb-podium']),
  crate(4, 'The Arena', 'the sand, the walls and the arcades', ['te-sand', 'f-arcade', 'p-arcades', 'hx-travertine', 'in-ludi']),
  crate(5, 'The Emperor’s Games', 'the awning, the box and the gold', ['fp-velarium', 'cd-colosseum', 'cn-arcade', 'cm-aureus', 'lp-i-marmor', 't-favourite']),
  crate(6, 'The Victor', 'the palm, the laurel and the Colosseum itself', ['pn-colosseum', 'c-vpalm', 'e-vpalm', 'a-laurel', 'hx-porphyry', 't-victor'])]);
const PP_CRATE_ALL = (1 << PP_CRATES.length) - 1;
const PP_CRATE_IDS = Object.freeze(PP_CRATES.flatMap(c => c.ids));
/* the crates a ladder record has earned, as bits (c1 3: the crates of Parchment, Vellum and Bronze) */
const ppCrateBits = c1 => (1 << Math.max(0, Math.min(PP_TOP, Math.floor(+c1 || 0)))) - 1;
/* the pieces of the crates opened (bits) */
const ppCrateIds = bits => PP_CRATES.filter(c => (Math.floor(+bits || 0) >> (c.g - 1)) & 1).flatMap(c => c.ids);
/* Does a save need the ladder record read? Only when it opens a crate, or holds a crate piece, the saved record did not */
function ppCrateNew(n, before) {
  const b = Math.floor(+(n && n.ppc) || 0) & PP_CRATE_ALL, b0 = Math.floor(+(before && before.ppc) || 0) & PP_CRATE_ALL;
  if (b & ~b0) return true;
  const u = n && n.cz && Array.isArray(n.cz.u) ? n.cz.u : [], u0 = new Set(before && before.cz && Array.isArray(before.cz.u) ? before.cz.u : []);
  return u.some(id => PP_CRATE_IDS.includes(id) && !u0.has(id));
}
/* the save: n (changed in place) keeps the crates opened, and the crate pieces it holds, only as far as c1 (its ladder
   record's) has earned them, and only pieces of crates it has opened. Returns the crates kept, as bits */
function ppCrateKeep(n, c1) {
  if (!n || typeof n !== 'object') return 0;
  const bits = Math.floor(+n.ppc || 0) & ppCrateBits(c1);
  if (bits) n.ppc = bits; else delete n.ppc;
  if (n.cz && typeof n.cz === 'object' && Array.isArray(n.cz.u)) {
    const ok = new Set(ppCrateIds(bits));
    n.cz.u = n.cz.u.filter(id => !PP_CRATE_IDS.includes(id) || ok.has(id));
  }
  return bits;
}
/* a nation's initials for its emblem: the first letter or number of its first and last words */
function ppInitials(name) {
  const w = String(name || '').normalize('NFC').split(/\s+/).map(x => (x.match(/[\p{L}\p{N}]/u) || [''])[0]).filter(Boolean);
  return (w.length > 1 ? w[0] + w[w.length - 1] : w[0] || 'PP').toUpperCase().slice(0, 2);
}

/* the card's back as an SVG (60 × 84), drawn only from the pieces' own numbers and colours: nothing a player writes
   goes in it but the letters of the initials */
const r1 = v => Math.round(v * 10) / 10;
function ppRand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function ppPattern(b, L, G) {
  let d = '';
  if (b === 'classic') return `<path d="M0 0l60 84M60 0 0 84" stroke="${L}" stroke-width="7"/>`;
  if (b === 'lattice') { for (let i = -84; i <= 60; i += 10) d += `M${i} 0l84 84M${i + 84} 0l-84 84`; return `<path d="${d}" stroke="${L}" stroke-width="1.6" fill="none"/>`; }
  if (b === 'stripes') { for (let i = -84; i <= 60; i += 9) d += `M${i} 0l84 84`; return `<path d="${d}" stroke="${L}" stroke-width="3.4" fill="none"/>`; }
  if (b === 'checker') { for (let y = 0; y < 84; y += 6) for (let x = 0; x < 60; x += 6) if (((x + y) / 6) % 2) d += `M${x} ${y}h6v6h-6z`; return `<path d="${d}" fill="${L}"/>`; }
  if (b === 'dots') { for (let y = 3, r = 0; y < 84; y += 7, r++) for (let x = r % 2 ? 7 : 3.5; x < 60; x += 7) d += `M${x - 1.5} ${y}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0`; return `<path d="${d}" fill="${L}"/>`; }
  if (b === 'meander') {
    for (let x = 8; x <= 46; x += 8) d += `M${x} 15v-6h6v4h-3v-2M${x + 6} 69v6h-6v-4h3v2`;
    return `<path d="M8 17h44M8 67h44" stroke="${G}" stroke-width=".8" opacity=".7"/><path d="${d}" stroke="${G}" stroke-width="1.2" fill="none" opacity=".85"/>`;
  }
  if (b === 'scales') { for (let y = 2, r = 0; y < 90; y += 6, r++) for (let x = r % 2 ? -4 : 0; x < 64; x += 8) d += `M${x} ${y}a4 4 0 0 0 8 0`; return `<path d="${d}" stroke="${L}" stroke-width="1.3" fill="none"/>`; }
  if (b === 'marble') return `<path d="M-4 18C12 8 22 34 64 24M-4 52C16 40 30 66 64 50M8 -4C14 22 40 30 34 88M-4 76C20 70 30 80 64 72" stroke="${L}" stroke-width="1.8" fill="none"/><path d="M-4 36C18 30 26 44 64 38M20 -4C26 30 50 40 46 88" stroke="${G}" stroke-width=".7" fill="none" opacity=".45"/>`;
  if (b === 'laurel') {
    for (let y = 14; y <= 70; y += 7) for (const [x, a] of [[11, -35], [49, 35]]) d += `<ellipse cx="${x}" cy="${y}" rx="3.4" ry="1.4" transform="rotate(${a} ${x} ${y})"/><ellipse cx="${x + (a < 0 ? 3 : -3)}" cy="${y + 3}" rx="3.4" ry="1.4" transform="rotate(${-a} ${x + (a < 0 ? 3 : -3)} ${y + 3})"/>`;
    return `<g fill="${G}" opacity=".75">${d}</g><path d="M12.5 10v66M47.5 10v66" stroke="${G}" stroke-width=".7" opacity=".6"/>`;
  }
  if (b === 'arena') {
    /* the Colosseum's outer wall from top to foot: the attic with its small windows, then three storeys of arches, each
       arch dark (the shade inside) with a lit keystone, the cornices in gilt between the storeys */
    let a = '', k = '', w = '', c = '';
    for (let x = 3.75; x < 60; x += 7.5) w += `M${r1(x - 1.1)} 11.5h2.2v4.4h-2.2z`;
    for (let t = 1; t < 4; t++) {
      const y0 = 4 + t * 19.5, foot = y0 + 18.5, top = y0 + 7.4;
      for (let i = 0; i < 8; i++) { const x = i * 7.5 + 1.7; a += `M${r1(x)} ${r1(foot)}V${r1(top)}a2.05 2.05 0 0 1 4.1 0V${r1(foot)}z`; k += `M${r1(x + 1.55)} ${r1(top - 2.6)}h1l-.15 1.1h-.7z`; }
    }
    for (let t = 0; t < 5; t++) c += `M0 ${r1(4 + t * 19.5)}h60`;
    return `<path d="${w}" fill="${L}"/><path d="${a}" fill="${L}"/><path d="${a}" fill="#000" opacity=".18"/><path d="${k}" fill="${G}" opacity=".7"/><path d="${c}" stroke="${G}" stroke-width=".9" opacity=".8"/>`;
  }
  if (b === 'sunburst') { for (let i = 0; i < 24; i += 2) { const a = i * Math.PI / 12, z = (i + 1) * Math.PI / 12; d += `M30 42L${r1(30 + 70 * Math.cos(a))} ${r1(42 + 70 * Math.sin(a))}L${r1(30 + 70 * Math.cos(z))} ${r1(42 + 70 * Math.sin(z))}z`; } return `<path d="${d}" fill="${L}"/>`; }
  if (b === 'mosaic') {
    const R = ppRand(7), p = ['', '', ''];
    for (let y = 0; y < 84; y += 5) for (let x = (y / 5) % 2 ? -2.5 : 0; x < 60; x += 5) p[Math.floor(R() * 3)] += `M${x + .5} ${y + .5}h4v4h-4z`;
    return `<path d="${p[0]}" fill="${L}"/><path d="${p[1]}" fill="${G}" opacity=".35"/><path d="${p[2]}" fill="${L}" opacity=".5"/>`;
  }
  if (b === 'imperial') {
    const R = ppRand(11), q = ['', ''];
    for (let i = 0; i < 150; i++) { const x = r1(R() * 60), y = r1(R() * 84), r = r1(.3 + R() * .9); q[i % 5 ? 0 : 1] += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }
    return `<path d="${q[0]}" fill="${L}"/><path d="${q[1]}" fill="${G}" opacity=".7"/><rect x="8" y="8" width="44" height="68" rx="3" fill="none" stroke="${G}" stroke-width=".7" opacity=".8"/>`;
  }
  return '';
}
function ppEmblem(e, G, B, ini) {
  const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return `${r1(cx + q * Math.cos(a))},${r1(cy + q * Math.sin(a))}`; }).join(' ');
  const text = (t, size) => `<text x="30" y="${r1(42 + size * .36)}" text-anchor="middle" font-family="Georgia,serif" font-size="${size}" font-weight="700" fill="${G}">${t}</text>`;
  if (e === 'initials') { const t = ppInitials(ini); return text(t, t.length > 1 ? 11.5 : 14); }
  if (e === 'star') return `<polygon points="${star(30, 42.6, 8.6, 3.6)}" fill="${G}"/>`;
  if (e === 'moon') return `<circle cx="30" cy="42" r="8" fill="${G}"/><circle cx="33.4" cy="39.8" r="6.8" fill="${B}"/>`;
  if (e === 'tower') return `<path d="M24 51V38h-1.2v-4.4h3.2v2h2.4v-2h3.2v2h2.4v-2h3.2v4.4H36v13z" fill="${G}"/><path d="M28.5 51v-4.2a1.5 1.5 0 0 1 3 0V51z" fill="${B}"/>`;
  if (e === 'shield') return `<path d="M22.5 34h15v7.5c0 5.8-3.6 8.8-7.5 10.8-3.9-2-7.5-5-7.5-10.8z" fill="${G}"/><path d="M24.6 44.5l5.4-4.6 5.4 4.6" stroke="${B}" stroke-width="1.6" fill="none"/>`;
  if (e === 'column') return `<path d="M22.5 33h15v2.6h-15zM24.8 35.6h10.4v12.6H24.8zM22.5 48.2h15V51h-15z" fill="${G}"/><path d="M27.4 36.5v11M30 36.5v11M32.6 36.5v11" stroke="${B}" stroke-width=".8"/>`;
  if (e === 'scales') return `<path d="M29.3 35h1.4v15h-1.4zM25 50h10v1.6H25zM21.5 36.6h17v1.2h-17z" fill="${G}"/><path d="M22.5 37.8l-2.8 6.2M22.5 37.8l2.8 6.2M37.5 37.8l-2.8 6.2M37.5 37.8l2.8 6.2" stroke="${G}" stroke-width=".7"/><path d="M19 44a3.5 2 0 0 0 7 0zM34 44a3.5 2 0 0 0 7 0z" fill="${G}"/>`;
  if (e === 'crown') return `<path d="M22 48l-1.2-12 5 4.8 4.2-7.4 4.2 7.4 5-4.8L38 48z" fill="${G}"/><path d="M22 49h16v2.4H22z" fill="${G}"/><circle cx="30" cy="44.5" r="1.4" fill="${B}"/>`;
  if (e === 'wreath') {
    /* two branches from the bottom up the sides, each leaf along its branch */
    let d = '';
    for (let i = 0; i < 6; i++) {
      const th = 108 + i * 26, t = th * Math.PI / 180, x = r1(30 + 8.4 * Math.cos(t)), y = r1(42.5 + 8.4 * Math.sin(t)), a = th + 65;
      d += `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="1.5" transform="rotate(${a} ${x} ${y})"/><ellipse cx="${r1(60 - x)}" cy="${y}" rx="3.2" ry="1.5" transform="rotate(${-a} ${r1(60 - x)} ${y})"/>`;
    }
    return `<g fill="${G}">${d}</g>`;
  }
  if (e === 'palm') {
    let d = '';
    for (let i = 0; i < 8; i++) {
      const y = r1(50.5 - i * 2.4), x = r1(30.1 + i * .22), L0 = 4.6 - i * .42, a = 34 + i * 3;
      d += `<ellipse cx="${r1(x - L0 * .55)}" cy="${r1(y - 1)}" rx="${r1(L0)}" ry=".95" transform="rotate(${a} ${r1(x - L0 * .55)} ${r1(y - 1)})"/><ellipse cx="${r1(x + L0 * .55)}" cy="${r1(y - 1)}" rx="${r1(L0)}" ry=".95" transform="rotate(${-a} ${r1(x + L0 * .55)} ${r1(y - 1)})"/>`;
    }
    return `<path d="M29.4 54C29.8 47 30.4 40.4 32.2 32" stroke="${G}" stroke-width="1.1" fill="none" stroke-linecap="round"/><g fill="${G}">${d}</g>`;
  }
  if (e === 'sol') { let d = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b1 = a - .16, b2 = a + .16; d += `M${r1(30 + 5.6 * Math.cos(b1))} ${r1(42 + 5.6 * Math.sin(b1))}L${r1(30 + 9.6 * Math.cos(a))} ${r1(42 + 9.6 * Math.sin(a))}L${r1(30 + 5.6 * Math.cos(b2))} ${r1(42 + 5.6 * Math.sin(b2))}z`; } return `<path d="${d}" fill="${G}"/><circle cx="30" cy="42" r="4.6" fill="${G}"/>`; }
  return text('PP', 12);
}
/* the back of a nation's card (cd: its design as ppCd gives it; ini: its name, for the initials) */
function ppBackSvg(cd, ini) {
  const c = ppCd(cd, PP_VICTOR), [B, L, G] = PP_TONES[c.t] || PP_TONES.aubergine;
  return `<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="84" fill="${B}"/>${ppPattern(c.b, L, G)}`
    + `<rect x="5" y="5" width="50" height="74" rx="4" fill="none" stroke="${G}" stroke-width="1.2"/><circle cx="30" cy="42" r="13" fill="${B}" stroke="${G}" stroke-width="1.4"/>${ppEmblem(c.e, G, B, ini)}</svg>`;
}
/* the wax seal stamped on a card won (s: the seal's piece) */
function ppSealSvg(s, size) {
  const [W, T] = PP_SEAL_TONES[s] || PP_SEAL_TONES.red, z = Math.max(10, Math.min(60, Math.floor(+size || 30)));
  let ring = `<circle cx="20" cy="20" r="10.5" fill="none" stroke="${T}" stroke-width="1.3" opacity=".75"/>`;
  if (s === 'victor') {
    ring = '';
    for (let i = 0; i < 9; i++) {
      const th = (118 + i * 17) * Math.PI / 180, x = r1(20 + 10.6 * Math.cos(th)), y = r1(20 + 10.6 * Math.sin(th)), a = r1(118 + i * 17 + 70);
      ring += `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="1" transform="rotate(${a} ${x} ${y})"/><ellipse cx="${r1(40 - x)}" cy="${y}" rx="2.3" ry="1" transform="rotate(${-a} ${r1(40 - x)} ${y})"/>`;
    }
    ring = `<g fill="${T}" opacity=".85">${ring}</g>`;
  }
  return `<svg viewBox="0 0 40 40" width="${z}" height="${z}"><path d="M20 2.5l3.2 3 4.3-.9 1.6 4.1 4.2 1.4-.4 4.4 3.3 2.9-2.2 3.8 1.6 4.1-3.7 2.4-.3 4.4-4.4.3-2.4 3.7-4.1-1.6L20 37.5l-3-3.3-4.3.9-1.6-4.1-4.2-1.4.4-4.4L4 22.3l2.2-3.8-1.6-4.1 3.7-2.4.3-4.4 4.4-.3 2.4-3.7 4.1 1.6z" fill="${W}"/>${ring}<text x="20" y="24.3" text-anchor="middle" font-family="Georgia,serif" font-size="11.5" font-weight="700" fill="${T}">PP</text></svg>`;
}

/* ── the tutorial: three practice games against Ludus Magnus, a computer nation that only teaches ──
   Played on the page alone with these same rules (ppResolve): no Seals, no matches of the day, nothing on the server or
   in the chat. Each lesson builds the tutor from the player's own numbers on this week's hand, so it teaches whatever
   the player's nation is like:
     0  Lay your strengths: the two cards the nation is strongest on are marked. Ludus Magnus is behind on those and on
        the third strongest, ahead on the two weakest, which it lays. The marked two win 3–2: the Lot draws the third.
     1  Their defence hand: Ludus Magnus's two cards are shown before the match. Each side is ahead on its own two, the
        card left for the Lot is level, so sudden death decides from the rest of the deck.
     2  On your own: Ludus Magnus plays as any nation would: its numbers near the player's, its two strongest cards. */
const PP_TUTOR = Object.freeze({ N: 3, NAME: 'Ludus Magnus', CD: Object.freeze({ b: 'laurel', t: 'onyx', e: 'wreath', f: 'filigree', s: 'gold', x: 'gloss' }) });
const ppClamp = v => Math.round(Math.max(0, Math.min(100, v)) * 10) / 10;
/* lesson k with the week's hand, the player's stats sa and a seed: {sb: the tutor's stats, pb: its two cards,
   hint: the cards marked for the player (lesson 0), show: whether its cards are shown before the match (lesson 1)} */
function ppTutor(k, hand, sa, seed) {
  const rnd = ppRng((Math.floor(+seed || 0) >>> 0) || 1), sb = {};
  for (const st of PP_STATS) sb[st] = ppVal(sa, st);
  /* the cards by the player's strength, strongest first (the first of equals first, as ppAuto) */
  const r = hand.map((id, i) => [i, ppStrength(id, sa)]).sort((x, y) => y[1] - x[1] || x[0] - y[0]).map(x => x[0]);
  /* the tutor d ahead of the player on card i (behind when d < 0); at 0 or 100 it can only be level */
  const ahead = (i, d) => { const c = ppCard(hand[i]); sb[c.s] = ppClamp(ppVal(sa, c.s) + (c.up ? d : -d)); };
  const kk = Math.max(0, Math.min(PP_TUTOR.N - 1, Math.floor(+k || 0)));
  if (kk === 0) {
    ahead(r[0], -12); ahead(r[1], -12); ahead(r[2], -12); ahead(r[3], 12); ahead(r[4], 12);
    /* the rest of the deck, should a Face-off leave it level: the player a little ahead */
    for (const st of PP_STATS) if (!hand.some(id => ppCard(id).s === st)) sb[st] = ppClamp(ppVal(sa, st) - 3);
    return { sb, pb: [r[3], r[4]].sort((x, y) => x - y), hint: [r[0], r[1]].sort((x, y) => x - y), show: false };
  }
  if (kk === 1) {
    ahead(r[0], -10); ahead(r[1], -10); ahead(r[3], 10); ahead(r[4], 10);
    for (const st of PP_STATS) if (!hand.some(id => ppCard(id).s === st)) { const d = (rnd() < .5 ? -1 : 1) * (4 + Math.floor(rnd() * 8)); sb[st] = ppClamp(ppVal(sa, st) + d); }
    return { sb, pb: [r[3], r[4]].sort((x, y) => x - y), hint: [], show: true };
  }
  for (const st of PP_STATS) sb[st] = ppClamp(ppVal(sa, st) + Math.round((rnd() * 24 - 12) * 10) / 10);
  return { sb, pb: ppAuto(hand, sb), hint: [], show: false };
}
return Object.freeze({PP, PP_GROUPS, PP_GROUP_NAME, PP_TOP, PP_VICTOR, PP_GROUP_SEALS, PP_STATS, PP_G, PP_MOST, PP_LEAST, PP_STAT_NAME, ppWeek, ppWeekStart, ppSeasonStart, ppSeasonEnd, ppSeason, ppDay, ppOpen, ppCard, ppKind, ppRng, ppShuffle, ppHand, ppVal, ppTake, ppStrength, ppAuto, ppPicks, ppResolve, ppGroup, ppToNext, PP_PLACE, ppPlace, ppGain, ppLoss, ppRecord, ppRoll, ppToday, ppTickets, ppSettle, ppCardTally, ppFoeTally, ppWhy, ppNearest, ppCardRates, ppBestWorst, ppNemesis, ppStrengths, ppCupTable, ppCanMeet, ppLineId, PP_STUDIO_AT, PP_STUDIO_KINDS, PP_STUDIO, PP_TONES, PP_SEAL_TONES, PP_CD0, ppCdClean, ppCd, ppCdCheck, ppUnlocksAt, ppUnlocked, ppStudioLv, PP_CRATE_SEASON, PP_CRATES, PP_CRATE_ALL, PP_CRATE_IDS, ppCrateBits, ppCrateIds, ppCrateNew, ppCrateKeep, ppInitials, ppBackSvg, ppSealSvg, PP_TUTOR, ppTutor});
};
