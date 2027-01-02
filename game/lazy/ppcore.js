// GENERATED from functions/parpari-core.js by tools/pp-lazy.mjs: do not edit. After changing it, run
//   node tools/pp-lazy.mjs
// The rules of Par Pari as a lazy page (docs/par-pari.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).ppcore=function(G){
'use strict';
const {} = G;
/* Par Pari (docs/par-pari.md): the rules, with no Firebase and no import, so the game runs the very same module
   (game/lazy/ppcore.js, written from this file by `node tools/pp-lazy.mjs`; test/par-pari.test.mjs fails while that
   copy is not current). Only plain `export const` and `export function` here.
   The deck is the nation's twenty stats and six figures the game works out from them (PP_FIGS: Government Approval,
   Public Debt, Inflation, Unemployment, Rule of Law, Currency Prestige), each with two faces: Most (the higher number
   wins) and Least (the lower). The twenty stats have a third, Middle: the number nearest PP.MIDDLE (50) wins.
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
  /* Seals a division (ppDiv): in the preseason, and from Season I on (the owner, 26 December 2026: 50% more for each ladder,
     "only from S1"); divisions a group (Porphyry has none) */
  DIV: 100, DIV_S1: 150, DIVS: 3,
  TICKETS: 25,                     // ranked matches a nation plays a day (UTC); the owner, 21 Dec 2026: 25 (was 10)
  /* and at TOPUP_AT (12:00 UTC) TOPUP more, never more than TICKETS left at once (ppTickets); the owner, 21 Dec 2026:
     "add 10 extra matches to Par Pari every day at 12:00 UTC, the max is still 25, so more won't go over it"; 23 Dec
     2026: 25 of them (was 10), so 12:00 UTC fills a nation up again, as 00:00 UTC does */
  TOPUP: 25, TOPUP_AT: 12 * 3600000,
  DRAW: 5,                         // the nations Find a match draws, face down; the Lot turns one over (ppDrawTurn)
  SWAPS: 1,                        // the free swaps of a match: another of the nations drawn turned over in its place
  ATTACKS: 12,                     // ranked matches a nation defends a day; 23 Dec 2026: 12 (was 5), so players keep meeting players at 50 attacks a day
  FRIENDLY: 10,                    // friendly matches a nation starts a day (UTC): no Seals, nothing on its ranked record
  /* a revenge (ppRevengeWhy): one a UTC day, on a nation that beat this one no longer than this ago */
  REVENGE_FOR: 7 * 86400000,
  AGE: 86400000,                   // a nation plays once it is a day old
  SHIELD: 3,                       // matches after a promotion that cannot take it back
  /* the Pot (ppPotAdd, ppCashIn; the owner, 23 December 2026): below Gold each attack won puts POT_STEP Seals more in it
     than the one before (2, 4, 6, 8 …), until the nation cashes in or loses; full at POT_MAX (the seventh win in a
     row), it pays itself out */
  POT_STEP: 2, POT_MAX: 50,
  COME_FROM: 3, COME_BONUS: 10,    // the comeback: after this many attacks lost in a row, Seals more for the next one won
  DEF_WIN: 5,                      // a defence won
  ASLEEP: 14 * 86400000,           // no Par Pari for this long: out of the matching
  MAX_CARDS: 20,                   // a match that is still level after this many cards is a draw
  WIN: 24, WIN_MIN: 16, WIN_MAX: 32,
  LOSS: 18, LOSS_MIN: 10, LOSS_MAX: 26,
  STEP: 25,                        // one Seal more or less for every 25 between the two nations
  MOST: 0.65,                      // the chance a card of the week's hand comes up Most
  FIRST_WIN: 10,                   // Seals more for the first match a nation wins in a day (UTC), as the attacker
  FOES: 30,                        // the nations a record remembers having met (its nemesis among them)
  SHOUT_G: 2,                      // a promotion to this group (Vellum) or above is told in the Par Pari chat
  UPSET: 150,                      // a win against a nation this many Seals above is an upset (The Underdog, the staff's count)
  CUP_MIN: 10,                     // matches against other regions a region needs in a week to stand in the Regional Cup
  BOARD: 100, BOARD_G: 25, BOARD_R: 25, BOARD_C: 10, HALL: 10, // the boards' lengths: world, group, region, card; the Hall
  MIDDLE: 50,                      // what a Middle card is measured from (the owner, 24 December 2026: "always 50")
  BOARD_A: 25,                     // the board of the most average nations in the world (ppAverage)
  BOARD_T: 10,                     // a theme's board: the nations with the most wins in it this week
  AGES: 0.04,                      // the chance the Lot's theme is a Golden Age, and again a Dark Age (ppOffer)
  MASTER: Object.freeze([10, 25, 50]), // wins in a theme for its bronze, silver and gold laurel; the gold one gives its title
  CUP_X: 2,                        // a match in the week's Cup theme counts this many times for the Regional Cup
  /* a challenge (ppChallenge): a Seal more for every CH_STEP Seals the nation challenged stands above, at most CH_MAX;
     a tenth less for every CH_STEP Seals it stands below, and nothing from CH_STEP * 10 below */
  CH_STEP: 10, CH_MAX: 10,
  RANK: 25, RANK_UP: 10,           // a page of a ladder's ranking (ppRank); opened at a nation's place, the nations above it
  GIANT: 250,                      // a win against a nation this many Seals above: the Giant Killer (› Achievements)
  REGIONS: 64,                     // the regions a record remembers having beaten a nation of (rb)
  /* the records (docs/par-pari.md › Records): the nations with the longest run of wins, the most attacks won in a UTC
     day and the biggest upset ever, REC of each; a record counts from REC_MIN */
  REC: 10, REC_MIN: Object.freeze({ run: 3, day: 3, upset: 25 })
});
/* the most nations one can meet on a day (mt): every match of the limit an attack on another one, and every defence */
const PP_MET = PP.TICKETS + PP.TOPUP + PP.ATTACKS;
/* the matches avenged a record remembers (rvm): one a day, and none older than PP.REVENGE_FOR can be avenged again */
const PP_RV_KEEP = Math.ceil(PP.REVENGE_FOR / PP.DAY) + 1;

/* the groups, lowest first; each but the last has three divisions (III, II, I) of ppDiv Seals. Lapis came between Marble
   and Gold on 24 December 2026 (ppLapisUp) */
const PP_GROUPS = Object.freeze(['paper', 'parchment', 'vellum', 'bronze', 'marble', 'lapis', 'gold', 'porphyry']);
const PP_GROUP_NAME = Object.freeze({ paper: 'Paper', parchment: 'Parchment', vellum: 'Vellum', bronze: 'Bronze', marble: 'Marble', lapis: 'Lapis', gold: 'Gold', porphyry: 'Porphyry' });
const PP_TOP = PP_GROUPS.length - 1;
/* the Card Studio's level above the top group: a nation that reached Porphyry in Season I (ppStudioLv) */
const PP_VICTOR = PP_TOP + 1;
/* the Seals a division and a group take in season k (0 the preseason): a record's Seals count on the ladder of the season
   it is in (ss), so everything that makes a rank of Seals is told the season */
const ppDiv = k => (+k || 0) >= 1 ? PP.DIV_S1 : PP.DIV;
const ppGroupSeals = k => ppDiv(k) * PP.DIVS;
/* the feats a match can show on a winner's record (fx; › Achievements): a win in sudden death, 5–0, against a nation
   PP.UPSET or PP.GIANT Seals above, after losing both of its own picks, the day's PP.TICKETS attacks all won, and with a
   bullseye (a Middle card played with a number of exactly PP.MIDDLE) */
const PP_FEAT = Object.freeze({ sd: 1, sweep: 2, upset: 4, giant: 8, back: 16, day: 32, bull: 64 });
const PP_FEAT_ALL = 127;
/* the middle way's themes on the nation's own figures (ppHonours f), beside the feats: a win in each, and its gold laurel.
   They are read from the record's themes (tr), never kept in fx. Lapis has a bit of its own too, for its achievement: the figure g
   still counts the groups without it (PP_HO_TOP). PP_HO_ALL is every bit n.ppo's f may have */
const PP_MID_WON = Object.freeze({ mean: 128, fence: 256, subura: 512 });
const PP_MID_GOLD = Object.freeze({ mean: 1024, fence: 2048, subura: 4096 });
const PP_HO_LAPIS = 8192;
const PP_HO_ALL = 16383;
/* the stats, in the game's STAT_KEYS order, and which way each is good (STATS g: 1 good, -1 bad, 0 a stance) */
const PP_STATS = Object.freeze(['civil', 'econ', 'pol', 'wealth', 'equal', 'health', 'edu', 'safety', 'crime', 'env', 'relig', 'cons', 'happy', 'mil', 'corrupt', 'tax', 'culture', 'tour', 'sci', 'weird']);
const PP_G = Object.freeze({ civil: 1, econ: 0, pol: 1, wealth: 1, equal: 1, health: 1, edu: 1, safety: 1, crime: -1, env: 1, relig: 0, cons: 0, happy: 1, mil: 0, corrupt: -1, tax: 0, culture: 1, tour: 1, sci: 1, weird: 0,
  appr: 1, debt: -1, infl: -1, unemp: -1, law: 1, prest: 1 });
/* the Most face is the game's own ranking title (STATS r); the Least face its opposite */
const PP_MOST = Object.freeze({ civil: 'Most Liberal', econ: 'Most Free-Market', pol: 'Most Democratic', wealth: 'Richest Citizens', equal: 'Most Equal Incomes', health: 'Healthiest Citizens', edu: 'Smartest Citizens', safety: 'Safest Streets', crime: 'Highest Crime Rates', env: 'Greenest Nations', relig: 'Most Devout', cons: 'Most Conservative', happy: 'Most Cheerful Citizens', mil: 'Most Militaristic', corrupt: 'Most Corrupt Governments', tax: 'Highest Taxes', culture: 'Most Cultured', tour: 'Top Tourist Destinations', sci: 'Most Advanced', weird: 'Weirdest',
  appr: 'Most Popular Governments', debt: 'Deepest in Debt', infl: 'Highest Inflation', unemp: 'Most Jobless', law: 'Strongest Rule of Law', prest: 'Strongest Currencies' });
const PP_LEAST = Object.freeze({ civil: 'Fewest Civil Rights', econ: 'Most State-Run', pol: 'Least Democratic', wealth: 'Poorest Citizens', equal: 'Most Unequal Incomes', health: 'Sickest Citizens', edu: 'Least Schooled', safety: 'Most Dangerous Streets', crime: 'Lowest Crime Rates', env: 'Most Polluting', relig: 'Most Secular', cons: 'Most Progressive', happy: 'Gloomiest Citizens', mil: 'Most Pacifist', corrupt: 'Cleanest Governments', tax: 'Lowest Taxes', culture: 'Least Cultured', tour: 'Fewest Tourists', sci: 'Least Advanced', weird: 'Most Ordinary',
  appr: 'Least Popular Governments', debt: 'Least Indebted', infl: 'Most Stable Prices', unemp: 'Fullest Employment', law: 'Most Lawless', prest: 'Weakest Currencies' });
/* the Middle face of a stat (docs/par-pari.md › The middle): the owner, 24 December 2026, for nations that are average in
   everything. The figures have none: Inflation and Unemployment never come near the middle of their range, and a
   currency not rated yet counts as 50, which would be a bullseye for nothing */
const PP_MID = Object.freeze({ civil: 'Neither Free nor Bound', econ: 'Most Mixed Economies', pol: 'Half Democratic', wealth: 'Neither Rich nor Poor', equal: 'Middling Incomes', health: 'Middling Health', edu: 'Average Marks', safety: 'Fairly Safe Streets', crime: 'Average Crime Rates', env: 'Half Green', relig: 'Moderately Devout', cons: 'Middle of the Road', happy: 'Neither Glad nor Gloomy', mil: 'Moderately Armed', corrupt: 'Average Corruption', tax: 'Middling Taxes', culture: 'Middlebrow Culture', tour: 'A Fair Few Tourists', sci: 'Neither Ahead nor Behind', weird: 'Averagely Odd' });
/* the stat's own name, for the card's small print */
const PP_STAT_NAME = Object.freeze({ civil: 'Civil Rights', econ: 'Economic Freedom', pol: 'Political Freedom', wealth: 'Prosperity', equal: 'Income Equality', health: 'Public Health', edu: 'Education', safety: 'Safety', crime: 'Crime', env: 'Eco-Friendliness', relig: 'Religiousness', cons: 'Social Conservatism', happy: 'Happiness', mil: 'Militarism', corrupt: 'Corruption', tax: 'Income Tax', culture: 'Culture', tour: 'Tourism', sci: 'Science & Technology', weird: 'Weirdness',
  appr: 'Government Approval', debt: 'Public Debt', infl: 'Inflation', unemp: 'Unemployment', law: 'Rule of Law', prest: 'Currency Prestige' });

/* ── the figures (docs/par-pari.md › The figures): six numbers the game works out from a nation's stats, its laws and
   its budget, the very ones its Statistics page shows (the game's own formulas, as jobs/fx/engine.mjs keeps them;
   test/par-pari-figures.test.mjs checks they agree), and Currency Prestige, which the Bureau of Exchange rates each
   day (fx/{region}). They are cards beside the twenty stats. Each runs from 0 to ppMax: Inflation and Unemployment are
   percentages, Public Debt a percentage of the economy, the other three out of 100 (Approval in percent). ── */
const PP_FIGS = Object.freeze(['appr', 'debt', 'infl', 'unemp', 'law', 'prest']);
/* the whole deck: the twenty stats, then the figures */
const PP_DECK = Object.freeze([...PP_STATS, ...PP_FIGS]);
const PP_MAX = Object.freeze({ debt: 240, infl: 25, unemp: 30 });
const ppMax = st => PP_MAX[st] || 100;
/* what follows a figure's number on the page (none on the stats): Public Debt too is a percentage, of the economy */
const PP_UNIT = Object.freeze({ appr: '%', debt: '%', infl: '%', unemp: '%' });
/* the budget's lines (the game's BUDGET) and a computer nation's budget (jobs/fx/engine.mjs npcBudget) */
const PP_BUDGET = ['admin', 'defence', 'edu', 'env', 'health', 'commerce', 'aid', 'law', 'transport', 'equality', 'spirit', 'welfare'];
const npcBudgetOf = s => ({ admin: 4 + s.corrupt / 12, defence: 2 + s.mil / 6, edu: 2 + s.edu / 8, env: 1 + s.env / 10, health: 2 + s.health / 8, commerce: 2 + s.econ / 12,
  aid: 1 + (100 - s.mil) / 30, law: 2 + s.safety / 12, transport: 2 + s.env / 20 + s.equal / 20, equality: 1 + s.equal / 10, spirit: 0.5 + s.relig / 10, welfare: 1 + s.equal / 10 + s.tax / 20 });
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
/* a stat as the formulas read it: the saved number, 0 to 100, or 50 */
const st0 = (s, k) => s && Number.isFinite(+s[k]) ? cl(+s[k], 0, 100) : 50;
/* the six figures of a nation's stats s; p its laws (n.policies), budget its budget (n.budget; null: a computer nation's),
   txd the debt its tax raises still leave (the game's txDebt), prest its Currency Prestige (null: not rated yet, 50) */
function ppFigs(s0, { p = {}, budget = null, txd = 0, prest = null } = {}) {
  const s = Object.fromEntries(PP_STATS.map(k => [k, st0(s0, k)])), P = p && typeof p === 'object' ? p : {};
  const b = budget && typeof budget === 'object' ? budget : npcBudgetOf(s), tot = PP_BUDGET.reduce((a, k) => a + (+b[k] || 0), 0) || 1;
  const welfare = (+b.welfare || 0) / tot * 100;
  return {
    appr: cl(s.happy * 0.45 + (100 - s.corrupt) * 0.25 + s.pol * 0.1 + s.civil * 0.05 + (s.wealth - 50) * 0.15 + 10, 3, 97),
    debt: cl(25 + s.tax * 0.35 - s.wealth * 0.25 + s.corrupt * 0.4 - (P.oilFund ? 15 : 0) + welfare * 0.8 + (Number.isFinite(+txd) ? +txd : 0), 2, 240),
    infl: cl(1.2 + Math.abs(s.econ - 55) * 0.05 + s.corrupt * 0.03 - (P.priceCaps ? 0.6 : 0) + (P.cashless ? -0.3 : 0), 0.2, 25),
    unemp: cl(2 + (100 - s.econ) * 0.06 + (100 - s.wealth) * 0.05 + (P.minimumWage ? 0.8 : 0) - (s.tax > 70 ? 1 : 0), 1, 30),
    law: cl((100 - s.corrupt) * 0.6 + s.safety * 0.25 + s.pol * 0.15, 0, 100),
    prest: prest !== null && prest !== undefined && prest !== '' && Number.isFinite(+prest) ? cl(+prest, 0, 100) : 50
  };
}
/* a nation's numbers on the whole deck: its saved stats and its figures. n: the nation's save (n.s, n.policies,
   n.budget, n.txb) or a computer nation {s, npc: 1}; prest: its Currency Prestige, or null */
function ppNums(n, prest = null, now = Date.now()) {
  const s = (n && n.s) || {}, tb = n && n.txb;
  const txd = Array.isArray(tb) && +tb[0] > 0 ? +tb[0] * Math.pow(0.985, Math.max(0, now - (+tb[1] || 0)) / PP.DAY) : 0;
  const f = ppFigs(s, { p: n && n.policies, budget: n && !n.npc ? (n.budget || {}) : null, txd, prest });
  return { ...Object.fromEntries(PP_STATS.map(k => [k, st0(s, k)])), ...f };
}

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

/* a card's id is its stat and its face: 'wealth+' (Most), 'corrupt-' (Least) or 'tax=' (Middle: mid, a stat's only).
   Of a card that is mid, up is false and says nothing: ask mid first */
function ppCard(id) {
  const m = typeof id === 'string' ? /^([a-z]+)([+=-])$/.exec(id) : null;
  if (!m || !Object.prototype.hasOwnProperty.call(PP_G, m[1])) return null;
  const s = m[1], up = m[2] === '+', mid = m[2] === '=';
  if (mid) return Object.prototype.hasOwnProperty.call(PP_MID, s) ? { id, s, up, mid: true, t: PP_MID[s], n: PP_STAT_NAME[s], kind: 'mid' } : null;
  return { id, s, up, t: up ? PP_MOST[s] : PP_LEAST[s], n: PP_STAT_NAME[s], kind: ppKind(s, up) };
}
/* how far a number stands from the middle, one decimal; a bullseye: a Middle card's number exactly on it */
const ppOff = v => Math.round(Math.abs((+v || 0) - PP.MIDDLE) * 10) / 10;
const ppBull = (id, v) => { const c = ppCard(id); return !!(c && c.mid) && ppOff(v) === 0; };
/* what winning the card means: good (gold edge), bad (red) or a stance (purple); a Middle card is of a kind of its own
   (mid, blue) */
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

/* a nation's number on a card's stat: its value, 0 to 100 (to ppMax on a figure), one decimal; 50 when a stat has none,
   as the server's savedStats reads a save; a figure it has not been given is worked out from its stats alone (ppFigs,
   no laws, a computer nation's budget, prestige 50) */
function ppVal(s, stat) {
  let v = s && Number.isFinite(+s[stat]) ? +s[stat] : NaN;
  if (!Number.isFinite(v)) v = PP_FIGS.includes(stat) ? ppFigs(s)[stat] : 50;
  return Math.round(Math.max(0, Math.min(ppMax(stat), v)) * 10) / 10;
}
/* who takes a card: 'a', 'b' or '' when the numbers are equal; on a Middle card, when they are as far from the middle (45
   and 55, or two bullseyes) */
function ppTake(id, va, vb) {
  const c = ppCard(id);
  if (c && c.mid) { const a = ppOff(va), b = ppOff(vb); return a === b ? '' : a < b ? 'a' : 'b'; }
  if (!c || va === vb) return '';
  return (va > vb) === c.up ? 'a' : 'b';
}
/* by how much a card was taken: how far the two numbers lie apart, or on a Middle card their distances from the middle */
const ppGap = (id, va, vb) => { const c = ppCard(id); return Math.round((c && c.mid ? Math.abs(ppOff(va) - ppOff(vb)) : Math.abs((+va || 0) - (+vb || 0))) * 10) / 10; };
/* how strong a nation is on a card, for its automatic defence hand: its number, or 100 less it on a Least card (a
   figure's number as a share of its range, ppMax); on a Middle card 100 on the middle, 0 at either end */
const ppStrength = (id, s) => { const c = ppCard(id); if (!c) return 0; const v = ppVal(s, c.s) * 100 / ppMax(c.s); return c.mid ? 100 - 2 * ppOff(v) : c.up ? v : 100 - v; };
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
   at a time, until one side leads, at most PP.MAX_CARDS cards in all. In a hand of Middle cards only (the Golden Mean, the
   Fence) the rest of the deck is the other stats' Middle cards. Returns {c: [{c, by, va, vb, w}], sa, sb, win}. */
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
    const mids = hand.every(id => ppCard(id).mid);
    const deck = ppShuffle((mids ? PP_STATS : PP_DECK).filter(s => !used.has(s)), rnd).map(s => s + (mids ? '=' : rnd() < PP.MOST ? '+' : '-'));
    for (const id of [...left, ...deck]) {
      if (A !== B || c.length >= PP.MAX_CARDS) break;
      play(id, 'sd');
    }
  }
  return { c, sa: A, sb: B, win: A > B ? 'a' : B > A ? 'b' : '' };
}

/* the group Seals put a nation in, in season `season`: {g: index, k, n: its name, d: division 3 (III) to 1 (I), 0 in Porphyry, lo, hi,
   name: 'Paper III'} */
function ppGroup(seals, season) {
  const gs = ppGroupSeals(season), s = Math.max(0, Math.floor(+seals || 0)), g = Math.min(PP_TOP, Math.floor(s / gs)), k = PP_GROUPS[g];
  const lo = g * gs, d = g === PP_TOP ? 0 : PP.DIVS - Math.floor((s - lo) / ppDiv(season));
  return { g, k, n: PP_GROUP_NAME[k], d, lo, hi: g === PP_TOP ? Infinity : lo + gs - 1, name: PP_GROUP_NAME[k] + (d ? ' ' + ['', 'I', 'II', 'III'][d] : '') };
}
/* a ladder record's own group: its Seals on the ladder of the season it is in */
const ppGroupOf = R => ppGroup(R && R.s, R && R.ss);
/* Seals to the next division or group (0 in Porphyry) */
function ppToNext(seals, season) {
  const s = Math.max(0, Math.floor(+seals || 0)), div = ppDiv(season);
  return ppGroup(s, season).g === PP_TOP ? 0 : (Math.floor(s / div) + 1) * div - s;
}
/* the rank Seals put a nation at, counted up from the first (Paper III 0, Paper II 1 … Gold I 20, Porphyry 21): every step
   up is a rank-up, and in a season of PP_RUNGS every rank-up gives a reward. ppRungName: 'Paper II' */
const PP_RUNG_TOP = PP_TOP * PP.DIVS;
const ppRung = (seals, season) => Math.min(PP_RUNG_TOP, Math.floor(Math.max(0, Math.floor(+seals || 0)) / ppDiv(season)));
const ppRungName = r => ppGroup(Math.max(0, Math.min(PP_RUNG_TOP, Math.floor(+r || 0))) * ppDiv(0), 0).name;
/* where a nation starts a season, by the group it ended the last one in: the first division (III) of Paper, Parchment or
   Vellum, so a strong nation skips the groups below. ppPlace: the Seals it starts season k + 1 with, on that season's
   ladder, after ending season k at `seals` */
const PP_PLACE = Object.freeze({ paper: 'paper', parchment: 'paper', vellum: 'parchment', bronze: 'parchment', marble: 'vellum', lapis: 'vellum', gold: 'vellum', porphyry: 'vellum' });
const ppPlace = (seals, k) => PP_GROUPS.indexOf(PP_PLACE[ppGroup(seals, k).k]) * ppGroupSeals((+k || 0) + 1);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/* a win pays more against a nation above, a loss costs more against one below */
const ppGain = (me, opp) => clamp(PP.WIN + Math.round((opp - me) / PP.STEP), PP.WIN_MIN, PP.WIN_MAX);
const ppLoss = (me, opp) => clamp(PP.LOSS + Math.round((me - opp) / PP.STEP), PP.LOSS_MIN, PP.LOSS_MAX);
/* A challenge (docs/par-pari.md › Ladders): a nation picked from its ladder's ranking, not found by the matching. A
   challenge won against a nation above pays a bonus (b): a Seal for every PP.CH_STEP Seals it stands above, at most
   PP.CH_MAX; one won against a nation below pays less (x, the share of the win it pays): a tenth less for every
   PP.CH_STEP Seals it stands below, nothing from ten times that. A loss costs what it always does. */
function ppChallenge(me, opp) {
  const gap = Math.round((+opp || 0) - (+me || 0)), k = Math.floor(Math.abs(gap) / PP.CH_STEP);
  return gap >= 0 ? { b: Math.min(PP.CH_MAX, k), x: 1 } : { b: 0, x: Math.max(0, 10 - k) / 10 };
}

/* Lapis (docs/par-pari.md › Lapis joins the ladder). Until 24 December 2026 there were seven groups: Gold began at 1,500
   Seals and Porphyry at 1,800. Lapis took 1,500 to 1,799, so a nation that stood at 1,500 or more was given 300
   more and kept its rank. That was the preseason, on its ladder of 300 a group. A record kept before that has no gv: this gives it as it stands on the ladder of eight, its
   Seals, the season's highest and the last season's carried up from Gold's old start, and the groups it notes by number
   (its own, the highest, Season I's) one further from Gold on. Everything the server reads from the ladder goes through it
   first (ladderOf, functions/parpari.js); one that has gv is given back as it is. The ranks (rr, rc) carry their own sign
   (ppRungs) */
const PP_LAPIS = PP_GROUPS.indexOf('lapis');
function ppLapisUp(L) {
  if (!L || typeof L !== 'object' || Array.isArray(L) || L.gv) return L;
  const gs = ppGroupSeals(0), s = v => +v >= PP_LAPIS * gs ? +v + gs : v, g = v => +v >= PP_LAPIS ? +v + 1 : v, o = { ...L, gv: 1 };
  for (const k of ['s', 'hi']) if (k in L) o[k] = s(L[k]);
  for (const k of ['g', 'top', 'c1']) if (k in L) o[k] = g(L[k]);
  if (L.ls && typeof L.ls === 'object') o.ls = { ...L.ls, s: s(L.ls.s), g: g(L.ls.g) };
  return o;
}
/* a ladder record as the rules read it, every field there (a missing record is a new nation in Paper). st is the attacks
   won in a row, pt the Seals in its Pot and pn the wins that filled it, lr the attacks lost in a row (ppSettle). top is the
   highest group it has ever reached (the Card Studio's unlocks; no season takes it back), cd its studio design, c1 the
   highest group it reached in a match of Season I (its crates, PP_CRATES; kept for good). Kept for good too, across
   seasons: fw the UTC day of its last first-win bonus, bs its longest run of wins, xa and xd its attacks and defences
   [won, lost, drawn], cs every card it has played {card: [taken, lost, level, its own pick]}, nb the nations it has
   met {id: {n: name, w, l, d, t: last}} (PP.FOES of them), and ay what its defence hand did since the player last
   looked: {n matches, w, l, d, s: Seals, f: the first, t: the last}, or null. The themes (docs/par-pari.md › Themes):
   tr every theme's results for good {theme: [won, lost, drawn]}, attacks and defences; tq this week's {theme: [week,
   won, lost, drawn]} (the themes' boards; an older week is dropped); lt the theme of its last attack, which it is not
   offered again at once (ppOffer). The achievements (docs/par-pari.md › Achievements), kept for good: fx the feats it
   has done (PP_FEAT bits), rb the regions it has beaten a nation of. The records (docs/par-pari.md › Records), kept
   for good: bsd the UTC day its longest run was reached, bd the most attacks it won in one UTC day and bdd that day,
   bu its biggest upset (the most Seals a nation's it beat stood above it, attacking or defending; computer nations
   never count) and bux {u, n, t} who that was and when; dw the attacks it won today (the day's counts, with dn and df).
   And rr, kept for good: the highest rank (ppRung) the nation has stood at in each season that gives a reward at every
   rank-up, [the preseason, Season I, Season II] (PP_RUNGS). It is read from the season's highest Seals (hi) too, so a nation that
   climbed before the rewards came has them, and never goes down. rc, in the same shape: the highest rank whose Club
   reward the nation has unlocked (PP_CLUB_RUNGS, ppClubRise), written by the server alone. gv 1: its Seals and groups are
   those of the ladder with Lapis in it (ppLapisUp, which a record without it needs first) */
const PP_CARD_ID = /^[a-z]+[+=-]$/;
function ppRecord(L) {
  const o = L && typeof L === 'object' ? L : {}, n = v => Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0;
  const ls = o.ls && typeof o.ls === 'object' ? { k: n(o.ls.k), g: Math.min(PP_TOP, n(o.ls.g)), s: n(o.ls.s), w: n(o.ls.w), l: n(o.ls.l), d: n(o.ls.d) } : null;
  const s = n(o.s), top = Math.min(PP_TOP, Math.max(n(o.top), ppGroup(s, n(o.ss)).g));
  const three = a => Array.isArray(a) ? [n(a[0]), n(a[1]), n(a[2])] : [0, 0, 0];
  const cs = {};
  if (o.cs && typeof o.cs === 'object' && !Array.isArray(o.cs)) for (const k of Object.keys(o.cs)) if (PP_CARD_ID.test(k) && ppCard(k) && Array.isArray(o.cs[k])) cs[k] = [0, 1, 2, 3].map(i => n(o.cs[k][i]));
  const nb = {};
  if (o.nb && typeof o.nb === 'object' && !Array.isArray(o.nb)) for (const k of Object.keys(o.nb).slice(0, PP.FOES * 2)) {
    const f = o.nb[k];
    if (/^[\w-]{1,128}$/.test(k) && f && typeof f === 'object') nb[k] = { n: String(f.n || '').slice(0, 80), w: n(f.w), l: n(f.l), d: n(f.d), t: n(f.t) };
  }
  const tr = {}, tq = {}, obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (obj(o.tr)) for (const k of Object.keys(o.tr)) if (PP_THEME[k] && Array.isArray(o.tr[k])) tr[k] = three(o.tr[k]);
  if (obj(o.tq)) for (const k of Object.keys(o.tq)) if (PP_THEME[k] && Array.isArray(o.tq[k])) tq[k] = [0, 1, 2, 3].map(i => n(o.tq[k][i]));
  const aw = ppAwardsOf(o.aw);
  const ay = o.ay && typeof o.ay === 'object' && n(o.ay.n) > 0
    ? { n: n(o.ay.n), w: n(o.ay.w), l: n(o.ay.l), d: n(o.ay.d), s: Number.isFinite(+o.ay.s) ? Math.round(+o.ay.s) : 0, f: n(o.ay.f), t: n(o.ay.t) } : null;
  /* a season counts once a match of it was played; the preseason places nobody, so its highest Seals are its own */
  const rr = ppRungs(o.rr).map((v, i) => n(o.ss) === i && (i === 0 || n(o.w) + n(o.l) + n(o.d) > 0) ? Math.max(v, ppRung(Math.max(n(o.hi), s), i)) : v);
  return { gv: 1, s, w: n(o.w), l: n(o.l), d: n(o.d), st: n(o.st), sh: n(o.sh), pt: Math.min(PP.POT_MAX, n(o.pt)), pn: n(o.pn), lr: n(o.lr), hi: n(o.hi), ss: n(o.ss), at: n(o.at), rr, rc: ppRungs(o.rc),
    dd: n(o.dd), dn: n(o.dn), dp: n(o.dp), df: n(o.df), mt: Array.isArray(o.mt) ? o.mt.filter(x => typeof x === 'string').slice(0, PP_MET) : [], ls, top, cd: ppCdClean(o.cd),
    c1: Math.min(PP_TOP, n(o.c1)), fw: n(o.fw), bs: Math.max(n(o.bs), n(o.st)), xa: three(o.xa), xd: three(o.xd), cs, nb, ay,
    tr, tq, lt: typeof o.lt === 'string' && PP_THEME[o.lt] ? o.lt : '',
    fx: n(o.fx) & PP_FEAT_ALL, rb: ppRegions(o.rb),
    rvd: n(o.rvd), rvm: Array.isArray(o.rvm) ? o.rvm.filter(x => typeof x === 'string' && /^[A-Za-z0-9]{1,40}$/.test(x)).slice(-PP_RV_KEEP) : [],
    dw: n(o.dw), bsd: n(o.bsd), bd: n(o.bd), bdd: n(o.bdd), bu: n(o.bu), ...(aw ? { aw } : {}),
    bux: o.bux && typeof o.bux === 'object' && n(o.bu) > 0 ? { u: typeof o.bux.u === 'string' ? o.bux.u.slice(0, 128) : '', n: String(o.bux.n || '').slice(0, 80), t: n(o.bux.t) } : null };
}
/* A record carried into season k (ss is the season it was last in). Each season turned places the nation again
   (ppPlace), so one that sat a season out slides on down; the season's counts start again, and ls keeps how the last
   season played ended: {k: that season, g: its group, s: its Seals, w, l, d}. The run, the Pot and the losses in a row
   start again with it. */
function ppRoll(L, k) {
  const R = ppRecord(L);
  if (R.ss >= k) return R;
  let s = R.s;
  for (let i = R.ss; i < k && s > 0 && i < R.ss + PP_GROUPS.length; i++) s = ppPlace(s, i);
  const ls = R.w + R.l + R.d > 0 ? { k: R.ss, g: ppGroupOf(R).g, s: R.s, w: R.w, l: R.l, d: R.d } : R.ls;
  return { ...R, s, w: 0, l: 0, d: 0, st: 0, sh: 0, pt: 0, pn: 0, lr: 0, hi: s, ss: k, ls };
}
/* the record on a given day: the day's counts start again when the day has turned. dd the UTC day they count, dn its
   ranked matches, dp those of them played from PP.TOPUP_AT (12:00 UTC) on, df its defences, mt the nations it met */
function ppToday(L, now) {
  const R = ppRecord(L), day = ppDay(now);
  return R.dd === day ? R : { ...R, dd: day, dn: 0, dp: 0, df: 0, dw: 0, mt: [] };
}
/* from PP.TOPUP_AT (12:00 UTC) to the day's end */
const ppAfterNoon = now => now - ppDay(now) * PP.DAY >= PP.TOPUP_AT;
/* ranked matches left: PP.TICKETS at 00:00 UTC, less one a match; at 12:00 UTC PP.TOPUP more, but never more than
   PP.TICKETS left. So before noon PP.TICKETS less the day's matches; after it, what the morning left plus PP.TOPUP (at
   most PP.TICKETS), less the matches since noon. */
function ppTickets(L, now) {
  const R = ppToday(L, now);
  if (!ppAfterNoon(now)) return Math.max(0, PP.TICKETS - R.dn);
  const pm = Math.min(R.dp, R.dn), am = R.dn - pm;
  return Math.max(0, Math.min(PP.TICKETS, Math.max(0, PP.TICKETS - am) + PP.TOPUP) - pm);
}
/* when more ranked matches come for a nation with `left` of them: at 12:00 UTC PP.TOPUP (up to PP.TICKETS left), at
   00:00 UTC all PP.TICKETS. {at: that moment, n: how many more then, noon: it is the 12:00 UTC one} */
function ppMoreAt(left, now) {
  const day = ppDay(now), l = Math.max(0, Math.min(PP.TICKETS, Math.floor(+left || 0)));
  return ppAfterNoon(now) ? { at: (day + 1) * PP.DAY, n: PP.TICKETS - l, noon: false }
    : { at: day * PP.DAY + PP.TOPUP_AT, n: Math.min(PP.TOPUP, PP.TICKETS - l), noon: true };
}
/* "25 more at 12:00 UTC", for a nation with `left` matches (ppMoreAt) */
function ppMoreText(left, now) {
  const m = ppMoreAt(left, now), t = new Date(m.at).toISOString().slice(11, 16);
  return `${m.n} more at ${t} UTC`;
}
/* The draw (docs/par-pari.md › Who you meet): Find a match draws PP.DRAW nations the matching may put against the
   player, face down, and the Lot turns one over: the nation the match is played against. One free swap a match
   (PP.SWAPS) turns over another of them in its place. pool: the nations drawn [{u, npc?: 1}] (computer nations only
   fill the places the player's group cannot); shown: the places already turned over. The Lot turns a nation of a
   player before a computer nation. The place it turns, or -1 when none is left. */
function ppDrawTurn(pool, shown, rnd) {
  const list = Array.isArray(pool) ? pool : [], had = new Set(Array.isArray(shown) ? shown : []), r = typeof rnd === 'function' ? rnd : Math.random;
  const left = list.map((t, i) => i).filter(i => list[i] && !had.has(i));
  const real = left.filter(i => !list[i].npc), from = real.length ? real : left;
  return from.length ? from[Math.floor(r() * from.length) % from.length] : -1;
}

/* The Pot (docs/par-pari.md › The Pot): what the next attack won puts in it, for a record R (ppRecord). x: the share of the
   win a challenge below pays (ppChallenge); a win that pays nothing puts nothing in. From Gold up it takes no more, and
   what is in it can still be cashed in or lost */
const ppPotOpen = (seals, season) => ppGroup(seals, season).g < PP_GROUPS.indexOf('gold');
const ppPotAdd = (R, x = 1) => ppPotOpen(R.s, R.ss) ? Math.max(0, Math.min(PP.POT_MAX - R.pt, Math.round(PP.POT_STEP * (R.pn + 1) * x))) : 0;
/* the season's highest Seals, the highest group ever, the Season I crates' group and the season's highest rank, once a
   nation of group g stands at s2 Seals */
const highs = (R, g, s2, now) => { const g2 = ppGroup(s2, R.ss).g, k = ppSeason(now);
  return { hi: Math.max(R.hi, s2), top: Math.max(R.top, g2), c1: k === PP_CRATE_SEASON ? Math.max(R.c1, g, g2) : R.c1,
    rr: R.rr.map((v, i) => i === k ? Math.max(v, ppRung(Math.max(R.hi, s2), R.ss)) : v) }; };
/* The Pot cashed in: its Seals go to the nation's own, and it starts again from the first step; the run of wins goes on.
   L0: a record already carried into this season (ppRoll). Returns {L: the
   record after, d: the Seals paid, up: moved up a group}, with the promotion shield of a match */
function ppCashIn(L0, { now = 0 } = {}) {
  const R = ppToday(L0, now), g = ppGroupOf(R).g, d = R.pt, s2 = R.s + d, up = ppGroup(s2, R.ss).g > g;
  return { L: { ...R, s: s2, pt: 0, pn: 0, sh: up ? PP.SHIELD : R.sh, ...highs(R, g, s2, now) }, d, up };
}
/* the free swaps a draw has left: one turned over is the match's own, every other one a swap */
const ppSwapsLeft = shown => Math.max(0, PP.SWAPS - Math.max(0, (Array.isArray(shown) ? shown.length : 0) - 1));

/* A result on one side's record. ev {role: 'a' attacker | 'b' defender, res: 'w' | 'l' | 'd', opp: the other side's
   Seals, npc: the other side is a computer nation, ch: the attack is a challenge
   (ppChallenge), foe: the other side's id, fnm:
   its name, c: the match's cards ({c, by, w}, as ppResolve gives them), th: the match's theme, org: the other side's
   region, now}.
   Returns {L: the record after, d: the Seals it gained or lost, up: moved up a group, down: moved down a group, fw: the
   first-win bonus was in d}. Only the nation's own match moves at (its last Par Pari): a nation that only defends falls
   asleep after PP.ASLEEP. A match of Season I, either side, notes the highest group the nation has stood in this
   season (c1: the group the season placed it in, and the one the match leaves it in), which opens its crates
   (PP_CRATES), and either side notes the highest rank it has stood at this season (rr), whose reward it keeps
   (PP_RUNGS). The first match a nation wins as the attacker on a UTC day pays PP.FIRST_WIN more (fw: that day). The
   theme's results go on the record (tr, and this week's tq), and an attack's theme is its last (lt). For the
   achievements: a win's feats (fx, ppFeats), the region of a nation beaten (rb). The records move with it: the
   attacks won today (dw) and the best day (bd, bdd), the day the longest run grew (bsd), and the biggest
   upset (bu, bux), a win against a player's nation that stood more Seals above it than any before.
   The Pot (pt the Seals in it, pn the wins that filled it) grows with an attack won and is emptied by one lost; full, it is
   paid with the match. The first attack won after PP.COME_FROM lost in a row (lr) pays PP.COME_BONUS more, a comeback; one that
   pays nothing (a challenge far below) leaves the Pot and the comeback as they were.
   Also returned: bk, the comeback was in d; pot, what the match did to the Pot: {a: the Seals put in, t: those in it now, p: those paid
   because it was full} or {x: the Seals lost with it}, null when nothing. */
function ppSettle(L0, ev) {
  const now = ev.now || 0, R = ppToday(L0, now), s = R.s, G = ppGroupOf(R), day = ppDay(now);
  let d = 0;
  if (ev.res === 'w') d = ev.role === 'a' ? ppGain(s, ev.opp) : PP.DEF_WIN;
  else if (ev.res === 'l') d = -(ev.role === 'a' ? ppLoss(s, ev.opp) : Math.round(ppLoss(s, ev.opp) / 2));
  if (ev.npc) d = d > 0 ? Math.round(d / 2) : -Math.round(-d / 2);
  const won = ev.role === 'a' && ev.res === 'w', lost = ev.role === 'a' && ev.res === 'l';
  const st = won ? R.st + 1 : lost ? 0 : R.st;
  let fb = won && R.fw !== day ? PP.FIRST_WIN : 0, bk = won && R.lr >= PP.COME_FROM ? PP.COME_BONUS : 0;
  d += fb + bk;
  /* a challenge won: its bonus, or its share of the whole win (one that pays nothing leaves the first win and the
     comeback to come) */
  const C = ev.ch && won ? ppChallenge(s, ev.opp) : null, x = C ? C.x : 1;
  if (C) { d = Math.round((d + C.b) * x); if (!x) fb = bk = 0; }
  const lr = lost ? R.lr + 1 : won && x ? 0 : R.lr;
  /* the Pot: a win's step into it, a loss empties it */
  const add = won ? ppPotAdd(R, x) : 0;
  let pt = lost ? 0 : R.pt + add, pn = lost ? 0 : R.pn + (add > 0 ? 1 : 0), paid = 0;
  let s2 = Math.max(0, s + d);
  if (d < 0 && R.sh > 0) s2 = Math.max(s2, G.lo);
  /* full: paid at once */
  if (won && pt >= PP.POT_MAX) { paid = pt; s2 += paid; pt = pn = 0; }
  const G2 = ppGroup(s2, R.ss), up = G2.g > G.g, down = G2.g < G.g;
  const sh = up ? PP.SHIELD : ev.role === 'a' && R.sh > 0 ? R.sh - 1 : R.sh;
  const ri = ev.res === 'w' ? 0 : ev.res === 'l' ? 1 : 2, bump = (a, on) => on ? a.map((v, i) => i === ri ? v + 1 : v) : a;
  const dw = R.dw + (ev.role === 'a' && ev.res === 'w' ? 1 : 0), org = ev.res === 'w' && ppRegionOk(ev.org) ? ev.org : '';
  const th = typeof ev.th === 'string' && PP_THEME[ev.th] ? ev.th : '', wk = ppWeek(now), tq = {};
  for (const k of Object.keys(R.tq)) if (R.tq[k][0] === wk) tq[k] = R.tq[k];
  if (th) { const q = tq[th] || [wk, 0, 0, 0]; tq[th] = q.map((v, i) => i === ri + 1 ? v + 1 : v); }
  const out = { ...R, s: s2, st, sh, pt, pn, lr, ...highs(R, G.g, s2, now), at: ev.role === 'a' ? now : R.at,
    w: R.w + (ev.res === 'w' ? 1 : 0), l: R.l + (ev.res === 'l' ? 1 : 0), d: R.d + (ev.res === 'd' ? 1 : 0),
    dn: R.dn + (ev.role === 'a' ? 1 : 0), dp: R.dp + (ev.role === 'a' && ppAfterNoon(now) ? 1 : 0), df: R.df + (ev.role === 'b' ? 1 : 0),
    mt: ev.foe && !R.mt.includes(ev.foe) ? [...R.mt, ev.foe].slice(-PP_MET) : R.mt,
    fw: fb ? day : R.fw, bs: Math.max(R.bs, st), xa: bump(R.xa, ev.role === 'a'), xd: bump(R.xd, ev.role === 'b'),
    cs: ppCardTally(R.cs, ev.c, ev.role), nb: ppFoeTally(R.nb, ev.foe, ev.fnm, ev.res, now),
    ay: ev.role === 'b' ? { n: (R.ay ? R.ay.n : 0) + 1, w: (R.ay ? R.ay.w : 0) + (ev.res === 'w' ? 1 : 0), l: (R.ay ? R.ay.l : 0) + (ev.res === 'l' ? 1 : 0),
      d: (R.ay ? R.ay.d : 0) + (ev.res === 'd' ? 1 : 0), s: (R.ay ? R.ay.s : 0) + (s2 - s), f: R.ay && R.ay.f ? R.ay.f : now, t: now } : R.ay,
    tr: th ? { ...R.tr, [th]: bump(R.tr[th] || [0, 0, 0], true) } : R.tr, tq, lt: ev.role === 'a' && th ? th : R.lt,
    ...(ev.role === 'a' && ev.rv ? { rvd: day, rvm: [...R.rvm.filter(x => x !== ev.rv), ev.rv].slice(-PP_RV_KEEP) } : {}),
    dw, fx: R.fx | ppFeats(ev, s, dw), rb: org && !R.rb.includes(org) ? [...R.rb, org].slice(0, PP.REGIONS) : R.rb };
  const gap = Math.round((+ev.opp || 0) - s);
  if (dw > R.bd) { out.bd = dw; out.bdd = day; }
  if (st > R.bs) out.bsd = day;
  if (ev.res === 'w' && !ev.npc && ev.foe && gap > R.bu) { out.bu = gap; out.bux = { u: String(ev.foe).slice(0, 128), n: String(ev.fnm || '').slice(0, 80), t: now }; }
  const pot = add || paid ? { a: add, t: pt, ...(paid ? { p: paid } : {}) } : lost && R.pt ? { x: R.pt } : null;
  return { L: out, d: s2 - s, up, down, fw: fb > 0, bk: bk > 0, pot };
}
/* A match on the day's counters (docs/par-pari.md › Par Pari in the staff portal): what the staff page adds up for each
   UTC day. m: a match as ppMatch keeps it; x: what the match itself does not say, each a flag: p1 the attacker's first
   attack of the day, nw its first attack ever, cap its PP.TICKETS-th ranked match of the day, sw played after the
   free swap, si another nation of the draw (or the matching) stood in for the one turned over. Every value is a count
   to add; th and tw (the theme's matches and attacks won) and gk (the attacker's group before, by its key) are maps of counts. Until Lapis
   came the group was counted by its number (g): ppStatGroups reads both. */
function ppDayStat(m, x = {}) {
  const M = m && typeof m === 'object' ? m : {}, A = M.A || {}, B = M.B || {}, n = v => Number.isFinite(+v) ? Math.round(+v) : 0;
  const win = M.win === 'a' || M.win === 'b' ? M.win : '', npc = !!(M.npc || B.npc), th = typeof M.th === 'string' && PP_THEME[M.th] ? M.th : '';
  const gap = win === 'a' ? n(B.s) - n(A.s) : win === 'b' ? n(A.s) - n(B.s) : 0;
  const o = { m: 1, n: npc ? 1 : 0, ch: M.ch ? 1 : 0, rv: M.rv ? 1 : 0, aw: win === 'a' ? 1 : 0, bw: win === 'b' ? 1 : 0, dr: win ? 0 : 1,
    ap: Math.max(0, n(A.d)), am: Math.max(0, -n(A.d)), bp: npc ? 0 : Math.max(0, n(B.d)), bm: npc ? 0 : Math.max(0, -n(B.d)),
    up: (A.up ? 1 : 0) + (B.up && !npc ? 1 : 0), fw: A.fw ? 1 : 0, us: !npc && win && gap >= PP.UPSET ? 1 : 0,
    gk: { [ppGroup(n(A.s), M.t > 0 ? ppSeason(M.t) : 0).k]: 1 } };
  if (th) { o.th = { [th]: 1 }; o.tw = { [th]: win === 'a' ? 1 : 0 }; }
  for (const k of ['p1', 'nw', 'cap', 'sw', 'si']) o[k] = x && x[k] ? 1 : 0;
  return o;
}
/* the matches of a day's counters by the attacker's group, {its number now: how many}: gk, and g of the days before Lapis,
   when Gold was the sixth group and Porphyry the seventh */
function ppStatGroups(c) {
  const out = {}, add = (g, v) => { if (g >= 0 && +v) out[g] = (out[g] || 0) + +v; };
  for (const [k, v] of Object.entries((c && c.gk) || {})) add(PP_GROUPS.indexOf(k), v);
  for (const [i, v] of Object.entries((c && c.g) || {})) add(+i >= PP_LAPIS ? +i + 1 : +i, v);
  return out;
}
/* two days' counters (or a shard's and a sum) added up, maps of counts within them too */
function ppStatAdd(a, b) {
  const out = { ...(a && typeof a === 'object' ? a : {}) };
  if (!b || typeof b !== 'object') return out;
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = ppStatAdd(out[k] && typeof out[k] === 'object' ? out[k] : {}, v);
    else if (Number.isFinite(+v)) out[k] = (Number.isFinite(+out[k]) ? +out[k] : 0) + +v;
  }
  return out;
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
  c.forEach((x, i) => { if (x && x.w && x.w !== side) { const g = ppGap(x.c, x.va, x.vb); if (g < gap) { gap = g; best = i; } } });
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

/* ───────── Themes (docs/par-pari.md › Themes) ─────────
   Every match is played in a theme: five cards of the deck that belong together, each with a name of the
   theme's own (the stat and its face stay in the small print). Twelve themes are played all year; three more come as
   events: Saturnalia (17 to 23 December, the world upside down: the Emperor's Court with every card on its other face),
   and a Golden Age (five good cards) or a Dark Age (five bad ones), which the Lot draws now and then. Each of the twelve
   and Saturnalia keeps the week's hand's rule (a good card, one or two bad ones and a stance; test/par-pari.test.mjs).
   Three more are the middle way (PP_MIDS; docs/par-pari.md › The middle; the owner, 24 December 2026), for nations that are
   average in everything: the Golden Mean and the Fence have nothing but Middle cards, the Subura two of them.
   Before each attack four themes are offered (ppOffer): the theme of the day (the same for every nation), the home
   theme of the player's region, one the Lot draws, and one of the middle way, never the theme the nation attacked in last. The attacker
   chooses one and lays two of its cards; the defender plays the two it chose for that theme, or its two strongest
   (ppAuto). tone: the theme's two colours [deep, light]; line: its opening line. */
const theme = (k, n, line, ev, tone, cards, v = 1) => Object.freeze({ k, n, line, ev, tone: Object.freeze(tone), c: Object.freeze(cards.map(x => x[0])), cn: Object.freeze(cards.map(x => x[1])), v });
/* v: the theme's cards' version. The owner, 21 December 2026: the figures' cards (› The figures) each took the place of a
   card in one theme (v 2): the Treasury's Deepest Pockets, the Market's Richest Merchants, the Forum's Honest Senators,
   Law and Order's Honest Magistrates, Bread and Games' Rowdiest Streets and the Plague Year's Gloomiest Streets. A
   defence chosen for an older version of a theme is set aside (its two strongest play) until it is chosen again
   (functions/parpari.js favOf). */
const PP_THEMES = Object.freeze([
  theme('treasury', 'The Treasury', 'Count your coin.', '', ['#7a5a12', '#f3dc8c'],
    [['wealth+', 'Fullest Coffers'], ['econ+', 'Freest Markets'], ['tax-', 'Lightest Taxes'], ['equal-', 'Widest Gap'], ['prest+', 'Soundest Coin']], 2),
  theme('forum', 'The Forum', 'Speak, and be counted.', '', ['#3b4a6b', '#d3dcee'],
    [['civil+', 'Freest Speech'], ['cons-', 'Boldest Reformers'], ['appr+', 'Most Popular Consuls'], ['relig-', 'Secular Senate'], ['pol-', 'Fewest Votes']], 2),
  theme('legion', 'The Legion', 'Shields up.', '', ['#7a1f1f', '#f2c9b8'],
    [['mil+', 'Largest Legions'], ['sci+', 'Best Siege Engines'], ['tax+', 'Fullest War Chest'], ['health+', 'Fittest Recruits'], ['safety-', 'Bandits on the Roads']]),
  theme('academy', 'The Academy', 'Mind your sums.', '', ['#24476b', '#cfe0f0'],
    [['sci+', 'Best Engineers'], ['culture+', 'Finest Poets'], ['weird+', 'Strangest Philosophers'], ['relig-', 'Freest Thinkers'], ['edu-', 'The Dunce’s Bench']]),
  theme('tour', 'The Grand Tour', 'Pack light.', '', ['#0f5f6b', '#c7ecef'],
    [['tour+', 'Most Visited'], ['culture+', 'Grandest Monuments'], ['safety+', 'Safest Roads'], ['weird+', 'Oddest Customs'], ['env-', 'Smokiest Cities']]),
  theme('temple', 'The Temple', 'Light the incense.', '', ['#5b3f86', '#e2d6f5'],
    [['relig+', 'Most Devout'], ['cons+', 'Oldest Ways'], ['happy+', 'Merriest Feasts'], ['culture+', 'Finest Temples'], ['civil-', 'Fewest Freedoms']]),
  theme('games', 'Bread and Games', 'The crowd is watching.', '', ['#8a4b14', '#f6d9b0'],
    [['happy+', 'Loudest Crowds'], ['tour+', 'Biggest Games'], ['tax-', 'Cheapest Bread'], ['debt+', 'Games on Credit'], ['pol-', 'Caesar’s Word Is Law']], 2),
  theme('green', 'The Green Earth', 'Mind the olive groves.', '', ['#2f6b2f', '#d4ecc9'],
    [['env+', 'Greenest Land'], ['health+', 'Healthiest People'], ['sci+', 'Cleverest Inventions'], ['econ-', 'Common Lands'], ['wealth-', 'Simplest Living']]),
  theme('law', 'Law and Order', 'All rise.', '', ['#3a3a3a', '#e2e2e2'],
    [['crime-', 'Fewest Thieves'], ['safety+', 'Safest Streets'], ['law+', 'Fairest Courts'], ['mil+', 'Strongest Watch'], ['civil-', 'Iron Rule']], 2),
  theme('plague', 'The Plague Year', 'Wash your hands.', '', ['#4d5a2a', '#e3e8c6'],
    [['sci+', 'Best Physicians'], ['edu+', 'Wisest Scholars'], ['relig+', 'Most Prayers'], ['health-', 'Sickest Citizens'], ['unemp+', 'Shuttered Workshops']], 2),
  theme('court', 'The Emperor’s Court', 'Bow low.', '', ['#5b1f52', '#f0c6e6'],
    [['wealth+', 'Richest Court'], ['mil+', 'Grandest Army'], ['cons+', 'Oldest Traditions'], ['pol-', 'No Elections'], ['corrupt+', 'Most Bribes']]),
  theme('market', 'The Market', 'Everything has a price.', '', ['#8a3b12', '#f8d6bd'],
    [['tour+', 'Busiest Ports'], ['econ+', 'Freest Trade'], ['infl+', 'Dearest Prices'], ['weird+', 'Strangest Wares'], ['crime+', 'Smugglers’ Coves']], 2),
  theme('saturnalia', 'Saturnalia', 'Io Saturnalia! The world is upside down.', 'sat', ['#1f4d3a', '#f2e2b5'],
    [['pol+', 'Everyone Votes'], ['corrupt-', 'Honest Courtiers'], ['mil-', 'Swords Laid Down'], ['cons-', 'Newest Customs'], ['wealth-', 'Masters Serve at Table']]),
  theme('golden', 'A Golden Age', 'Everything shines.', 'age', ['#a77d05', '#fff4cc'],
    [['wealth+', 'Fullest Granaries'], ['health+', 'Longest Lives'], ['edu+', 'Greatest Minds'], ['culture+', 'Finest Arts'], ['happy+', 'Happiest Days']]),
  theme('dark', 'A Dark Age', 'Win the worst of it.', 'age', ['#18181b', '#b8bcc6'],
    [['crime+', 'Lawless Roads'], ['corrupt+', 'Rotten Rulers'], ['health-', 'Plague in the Streets'], ['edu-', 'Lost Learning'], ['env-', 'Burning Forests']]),
  theme('mean', 'The Golden Mean', 'Nothing in excess.', 'mid', ['#5c5636', '#ece6c8'],
    [['wealth=', 'Comfortably Off'], ['relig=', 'Temple on Feast Days'], ['cons=', 'Old Ways, New Sandals'], ['tax=', 'A Fair Share'], ['happy=', 'Cannot Complain']]),
  theme('fence', 'The Fence', 'On the one hand…', 'mid', ['#46566a', '#d9e2ec'],
    [['econ=', 'Half State, Half Market'], ['cons=', 'A Foot in Both Camps'], ['mil=', 'One Spear Between Two'], ['pol=', 'A Vote Now and Then'], ['tax=', 'Neither High nor Low']]),
  theme('subura', 'The Subura', 'An ordinary street in Rome.', 'mid', ['#7c4433', '#f2d8cb'],
    [['wealth=', 'Rent Paid, Just'], ['tax=', 'Taxes Grumbled At'], ['weird-', 'Nothing to See Here'], ['happy+', 'Merriest Taverns'], ['crime+', 'Lightest Fingers']])
]);
const PP_THEME = Object.freeze(Object.fromEntries(PP_THEMES.map(t => [t.k, t])));
/* the twelve played all year, in this order on the records' bits (ppThemeBits) */
const PP_STD = Object.freeze(PP_THEMES.filter(t => !t.ev).map(t => t.k));
const PP_STD_ALL = (1 << PP_STD.length) - 1;
/* the middle way: offered beside the other three before every attack (ppMidWay), never one of the twelve */
const PP_MIDS = Object.freeze(PP_THEMES.filter(t => t.ev === 'mid').map(t => t.k));
/* a card's name in a theme (its own title, out of one) */
function ppThemeCard(k, id) {
  const t = PP_THEME[k], i = t ? t.c.indexOf(id) : -1, c = ppCard(id);
  return i >= 0 ? t.cn[i] : c ? c.t : String(id || '');
}
/* the theme in a sentence: "in the Legion", "in Bread and Games", "in a Golden Age" */
const ppThemeIn = k => PP_THEME[k] ? 'in ' + PP_THEME[k].n.replace(/^The /, 'the ').replace(/^A /, 'a ') : '';
/* each region's home theme, after its name and its land; a region not listed has one by its id */
const PP_HOME = Object.freeze({ meridian: 'forum', terra: 'forum', windward: 'forum', frostmarch: 'legion', ironsteppe: 'legion', stormwrack: 'legion', jaguarhighlands: 'legion',
  northernpale: 'law', highcrags: 'law', thornwood: 'law', forbidden: 'law', driftlands: 'tour', coralreach: 'tour', mistral: 'tour', redoutback: 'tour',
  silentmoors: 'temple', jadeterraces: 'temple', cedarshore: 'temple', wildwood: 'green', verdantbasin: 'green', longvalley: 'green', acaciaplains: 'green',
  saffron: 'market', lanterncoast: 'market', ambershallows: 'market', inlandseas: 'market', cloudspine: 'academy', condorheights: 'academy', australice: 'academy',
  birchlands: 'academy', storiedrealms: 'court', sardinecoast: 'tour', peacockhills: 'treasury', vanillacoast: 'market', fernlands: 'green',
  ashen: 'plague', greywater: 'plague', gilded: 'treasury', hollow: 'treasury', turquoise: 'treasury', emberisles: 'games', cypressbayou: 'games', rumcays: 'games',
  obsidianrim: 'court', sunkenkingdoms: 'court', scatteredcrown: 'court' });
function ppHome(rg) {
  if (typeof rg !== 'string' || !rg) return '';
  if (PP_HOME[rg]) return PP_HOME[rg];
  let h = 0;
  for (const ch of rg) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PP_STD[h % PP_STD.length];
}
/* the days: d0 the first day of Par Pari (a Monday); a week's last day (Sunday) is Cup day */
const D0 = Math.floor(PP.START / PP.DAY);
const ppSaturnalia = day => { const d = new Date(day * PP.DAY); return d.getUTCMonth() === 11 && d.getUTCDate() >= 17 && d.getUTCDate() <= 23; };
/* the Ides, the middle of the month: the 15th of March, May, July and October, the 13th of every other month (UTC). The
   Golden Mean is the theme of the day */
const ppIdes = day => { const d = new Date(day * PP.DAY); return d.getUTCDate() === ([2, 4, 6, 9].includes(d.getUTCMonth()) ? 15 : 13); };
/* the Regional Cup's theme for week w: a match against a nation of another region in it counts PP.CUP_X times */
const ppCupTheme = w => PP_STD[(((Math.floor(+w || 0) * 7 + 5) % PP_STD.length) + PP_STD.length) % PP_STD.length];
const cyc = day => (((day * 5 + 3) % PP_STD.length) + PP_STD.length) % PP_STD.length;
/* the theme of the day (a UTC day number, ppDay): Saturnalia in its week of December; the Golden Mean on the Ides (a Sunday
   too); the Cup's theme on Sundays; the twelve in turn otherwise, never the same two days running */
function ppDayTheme(day) {
  const d = Math.floor(+day || 0);
  if (ppSaturnalia(d)) return 'saturnalia';
  if (ppIdes(d)) return 'mean';
  const i = d - D0, dow = ((i % 7) + 7) % 7, w = Math.floor(i / 7);
  if (dow === 6) return ppCupTheme(w);
  const x = cyc(d), t = PP_STD[x];
  if ((dow === 5 && t === ppCupTheme(w)) || (dow === 0 && t === ppCupTheme(w - 1))) return PP_STD[(x + 1) % PP_STD.length];
  return t;
}
/* the theme of the middle way a nation is offered: the three in turn by the day, the next of them when it is the theme of
   its last attack or the theme of the day (which is offered already) */
function ppMidWay(day, last) {
  const d = Math.floor(+day || 0), i = (((d - D0) % PP_MIDS.length) + PP_MIDS.length) % PP_MIDS.length, today = ppDayTheme(d);
  return [0, 1, 2].map(x => PP_MIDS[(i + x) % PP_MIDS.length]).find(k => k !== last && k !== today);
}
/* the four themes offered before a nation's next attack: [{k, why: 'day' | 'home' | 'lot' | 'mid'}], the middle way (mid)
   always the last. uid: the nation, day, n: the attacks it has made that day, last: the theme of its last attack, rg: its region. The Lot's draw is seeded by
   these alone, so the page and the server offer the same four and pressing again draws nothing new. The theme of
   the last attack is never offered; a theme already offered is not offered twice; what they leave out the Lot draws. */
function ppOffer({ uid, day, n, last, rg }) {
  const out = [], add = (k, why) => { if (k && PP_THEME[k] && k !== last && !out.some(o => o.k === k) && out.length < 3) out.push({ k, why }); };
  add(ppDayTheme(day), 'day');
  add(ppHome(rg), 'home');
  const rnd = ppRng(`pp-offer:${uid || ''}:${Math.floor(+day || 0)}:${Math.max(0, Math.floor(+n || 0))}`), r = rnd();
  if (r < PP.AGES) add('golden', 'lot'); else if (r < 2 * PP.AGES) add('dark', 'lot');
  for (const k of ppShuffle(PP_STD, rnd)) add(k, 'lot');
  out.push({ k: ppMidWay(day, last), why: 'mid' });
  return out;
}
/* a theme's cards, or null */
const ppThemeCards = k => PP_THEME[k] ? PP_THEME[k].c.slice() : null;
/* the laurel a theme's wins have earned: 0 none, 1 bronze, 2 silver, 3 gold (its title) */
const ppMastery = won => PP.MASTER.filter(m => Math.floor(+won || 0) >= m).length;
/* the twelve themes as bits (PP_STD's order) with at least min wins on the record */
function ppThemeBits(tr, min) {
  let b = 0;
  PP_STD.forEach((k, i) => { if (tr && Array.isArray(tr[k]) && Math.floor(+tr[k][0] || 0) >= min) b |= 1 << i; });
  return b;
}
/* The nation's own record of its themes, for Customise and the achievements: n.ppw, the twelve won at least once (all
   twelve: the Polymath), and n.ppm, those mastered (the gold laurel: the theme's title). The page sets them; the save
   holds them to the ladder record's tr (ppThemeKeep, functions/civic.js), read only when a bit is new (ppThemeNew). */
const bitsOf = (x, f) => Math.floor(+(x && x[f]) || 0) & PP_STD_ALL;
const ppThemeNew = (n, before) => !!((bitsOf(n, 'ppw') & ~bitsOf(before, 'ppw')) || (bitsOf(n, 'ppm') & ~bitsOf(before, 'ppm')));
function ppThemeKeep(n, tr) {
  if (!n || typeof n !== 'object') return;
  const w = bitsOf(n, 'ppw') & ppThemeBits(tr, 1), m = bitsOf(n, 'ppm') & ppThemeBits(tr, PP.MASTER[PP.MASTER.length - 1]);
  if (w) n.ppw = w; else delete n.ppw;
  if (m) n.ppm = m; else delete n.ppm;
}
/* the record's themes, the most played first: {k, w, l, d, n: played, r: the share won of those decided, or -1, m: the
   laurel}; the best and worst, among those decided at least min times */
function ppThemeRates(tr) {
  return Object.keys(tr || {}).filter(k => PP_THEME[k]).map(k => { const [w, l, d] = tr[k]; return { k, w, l, d, n: w + l + d, r: w + l ? w / (w + l) : -1, m: ppMastery(w) }; })
    .sort((x, y) => y.n - x.n || y.r - x.r || (x.k < y.k ? -1 : 1));
}
function ppBestWorstTheme(tr, min = 3) {
  const ok = ppThemeRates(tr).filter(x => x.w + x.l >= min).sort((x, y) => y.r - x.r || (y.w + y.l) - (x.w + x.l) || (x.k < y.k ? -1 : 1));
  return { best: ok[0] || null, worst: ok.length > 1 ? ok[ok.length - 1] : null };
}

/* ───────── Achievements (docs/par-pari.md › Achievements) ─────────
   The owner (21 December 2026): achievements for every rank, for wins, losses and draws, and some rare ones that are
   very hard to do. The game holds them (game/parts/js/2026-12-23-par-pari-achievements.js) and reads the nation's own
   Par Pari figures, n.ppo, which the page copies from the ladder record (ppHonours, sent as me.ho) and a save holds
   to that record (ppHonoursKeep, functions/civic.js), as the themes' bits are held. */
/* a region's id as a record keeps it; the regions a record has beaten a nation of, each once, the first kept */
const ppRegionOk = r => typeof r === 'string' && /^[a-z0-9][\w-]{0,39}$/.test(r);
function ppRegions(a) {
  return Array.isArray(a) ? [...new Set(a.filter(ppRegionOk))].slice(0, PP.REGIONS) : [];
}
/* the feats of one side's result (PP_FEAT bits; ev as ppSettle reads it, s the side's Seals before, dw its attacks won
   today with this one): only a win has any. bull it played a Middle card on exactly the middle; sd a card of sudden death was turned; sweep every card turned, five or more,
   went to it (5–0); upset and giant the other side, a nation and not a computer one, stood PP.UPSET or PP.GIANT Seals
   above it; back it lost both of its own picks (not a Face-off) and still won; day PP.TICKETS attacks won on one
   day */
function ppFeats(ev, s, dw) {
  if (!ev || ev.res !== 'w' || (ev.role !== 'a' && ev.role !== 'b')) return 0;
  const me = ev.role, c = Array.isArray(ev.c) ? ev.c.filter(x => x && typeof x === 'object') : [], gap = (+ev.opp || 0) - (+s || 0);
  let f = 0;
  if (c.some(x => x.by === 'sd')) f |= PP_FEAT.sd;
  if (c.length >= PP.HAND && c.every(x => x.w === me)) f |= PP_FEAT.sweep;
  if (!ev.npc && gap >= PP.UPSET) f |= PP_FEAT.upset;
  if (!ev.npc && gap >= PP.GIANT) f |= PP_FEAT.giant;
  const own = c.filter(x => x.by === me);
  if (own.length === PP.PICKS && own.every(x => x.w && x.w !== me)) f |= PP_FEAT.back;
  if (me === 'a' && dw >= PP.TICKETS) f |= PP_FEAT.day;
  if (c.some(x => ppBull(x.c, me === 'a' ? x.va : x.vb))) f |= PP_FEAT.bull;
  return f;
}
/* the middle way's themes won and mastered, as bits beside the feats (PP_MID_WON, PP_MID_GOLD), from a record's tr */
function ppMidBits(tr) {
  let b = 0;
  for (const k of PP_MIDS) { const won = tr && Array.isArray(tr[k]) ? Math.floor(+tr[k][0] || 0) : 0; if (won >= 1) b |= PP_MID_WON[k]; if (won >= PP.MASTER[PP.MASTER.length - 1]) b |= PP_MID_GOLD[k]; }
  return b;
}
/* The figures the achievements read, from a ladder record (or the page's me, which carries the same fields), all
   seasons: w won, l lost, d drawn (the attacks' and defences' counts, or this season's and the last one's, whichever is
   more: xa and xd began on 21 December 2026, after the first matches), h defences held, r the longest run of wins, g
   the highest group reached, still counted without Lapis (Marble 4, Gold 5, Porphyry 6: PP_HO_TOP), so the figures the
   nations' saves hold, and the achievements read from them, mean what they meant before it came, b the regions beaten a nation of, m the twelve themes mastered (the gold laurel), f the
   feats (PP_FEAT bits) and the middle way's themes won and mastered (ppMidBits) */
const PP_HO_TOP = PP_TOP - 1;
const PP_HONOURS = Object.freeze(['w', 'l', 'd', 'h', 'r', 'g', 'b', 'm', 'f']);
function ppHonours(L) {
  const R = ppRecord(L), ls = R.ls || { w: 0, l: 0, d: 0 }, all = (i, k) => Math.max(R.xa[i] + R.xd[i], R[k] + ls[k]);
  let m = 0;
  for (let b = ppThemeBits(R.tr, PP.MASTER[PP.MASTER.length - 1]); b; b >>= 1) m += b & 1;
  return { w: all(0, 'w'), l: all(1, 'l'), d: all(2, 'd'), h: R.xd[0], r: R.bs, g: R.top - (R.top > 4 ? 1 : 0), b: R.rb.length, m, f: R.fx | ppMidBits(R.tr) | (R.top >= PP_LAPIS ? PP_HO_LAPIS : 0) };
}
/* n.ppo as the game and the server read it: whole numbers above 0 of PP_HONOURS' keys (none: null) */
function ppHonoursClean(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const out = {};
  for (const k of PP_HONOURS) {
    const v = Number.isFinite(+o[k]) && +o[k] > 0 ? Math.floor(+o[k]) : 0;
    const x = k === 'f' ? v & PP_HO_ALL : Math.min(v, k === 'g' ? PP_HO_TOP : k === 'm' ? PP_STD.length : 1e7);
    if (x) out[k] = x;
  }
  return Object.keys(out).length ? out : null;
}
/* Does a save need the ladder record read? Only when a figure of n.ppo is higher, or a feat new, than the saved record's */
function ppHonoursNew(n, before) {
  const a = ppHonoursClean(n && n.ppo) || {}, b = ppHonoursClean(before && before.ppo) || {};
  return PP_HONOURS.some(k => k === 'f' ? !!((a.f || 0) & ~(b.f || 0)) : (a[k] || 0) > (b[k] || 0));
}
/* the save: n.ppo (changed in place) held to what the ladder record L says, each figure no higher and only feats it has
   done. Returns what is kept, or null */
function ppHonoursKeep(n, L) {
  if (!n || typeof n !== 'object') return null;
  const H = ppHonours(L), a = ppHonoursClean(n.ppo) || {}, o = {};
  for (const k of PP_HONOURS) { const v = k === 'f' ? (a.f || 0) & H.f : Math.min(a[k] || 0, H[k]); if (v) o[k] = v; }
  if (Object.keys(o).length) n.ppo = o; else delete n.ppo;
  return n.ppo || null;
}
/* this week's wins in each theme as the themes' boards order them: week * 1000 + wins (tq of other weeks left out) */
function ppThemeTk(tq, wk) {
  const out = {};
  for (const k of Object.keys(tq || {})) if (PP_THEME[k] && Array.isArray(tq[k]) && tq[k][0] === wk && tq[k][1] > 0) out[k] = wk * 1000 + tq[k][1];
  return out;
}
/* a nation's numbers on the whole deck (the twenty stats and the figures), as its ladder record keeps them for the
   places and the boards (v) */
const ppStats = s => Object.fromEntries(PP_DECK.map(st => [st, ppVal(s, st)]));
/* how average a nation is: 100 with every one of its twenty stats on the middle, 0 with every one at an end; two decimals,
   so the board of the most average nations has few that are level (av on the ladder record; the page shows one) */
const ppAverage = s => Math.round((100 - 2 * PP_STATS.reduce((a, st) => a + Math.abs(ppVal(s, st) - PP.MIDDLE), 0) / PP_STATS.length) * 100) / 100;

/* May the matching, or a challenge, put them (a ladder record of another nation, with u its id, g its group, al its
   alliance, at its last Par Pari) against me? Never myself, another group, my own alliance, one I met today, one I
   played a friendly match against today or yesterday (me.fm, ppFriendsOut), one asleep, or one that has already defended
   PP.ATTACKS times today. A revenge (rv) may meet a nation it met today, and one that has changed group since.
   ppMeetWhy says why not ('' when they may meet). */
function ppMeetWhy(me, them, now, rv = false) {
  if (!them || !me) return 'gone';
  if (them.u === me.u) return 'self';
  if (!rv && them.g !== me.g) return 'group';
  if (me.al && them.al === me.al) return 'ally';
  if (!rv && ppToday(me, now).mt.includes(them.u)) return 'met';
  if (Array.isArray(me.fm) && me.fm.includes(them.u)) return 'friend';
  if (!(+them.at > 0) || now - them.at > PP.ASLEEP) return 'asleep';
  return ppToday(them, now).df < PP.ATTACKS ? '' : 'busy';
}
const ppCanMeet = (me, them, now, rv = false) => !ppMeetWhy(me, them, now, rv);
/* why a nation of the ladder cannot be challenged, in a few words for its row (and the whole sentence, refused) */
const PP_MEET_WHY = Object.freeze({
  self: ['You', 'You cannot challenge your own nation.'],
  group: ['Another ladder', 'You can only challenge a nation of your own ladder.'],
  ally: ['Your ally', 'Allies never meet in a ranked match.'],
  met: ['Met today', 'You have already met that nation today. Challenge it again tomorrow.'],
  friend: ['Recent friendly', 'You have played a friendly match against that nation, so you cannot meet it in a ranked one for the rest of that day or the day after.'],
  asleep: ['Away', 'That nation has not played Par Pari for two weeks: it is out of the matching until it plays again.'],
  busy: ['Defended enough today', `That nation has already defended ${PP.ATTACKS} times today. Try it again tomorrow.`],
  gone: ['Not on the ladder', 'That nation is no longer on the ladder.'],
  /* a friendly match only (ppFriendly) */
  next: ['Your next match', 'That is the nation of your next ranked match. Play that one first.'],
  off: ['Not now', 'That nation cannot be played just now.']
});

/* ── a revenge (docs/par-pari.md › Revenge): one ranked match a UTC day against a nation that beat this one, at its
   defence or against it, in the last PP.REVENGE_FOR. L: the avenger's record (rvd: the day of its last revenge, rvm:
   the matches avenged); id and m: the match lost, as ppMatch keeps it; uid: the avenger. Why not, or '' when it may ── */
function ppRevengeWhy(L, id, m, uid, now) {
  const R = ppRecord(L);
  if (!m || typeof m !== 'object' || !uid || m.fr || m.npc || !m.A || !m.B) return 'none';
  const a = m.A.u === uid, foe = a ? m.B : m.A;
  if (!a && m.B.u !== uid || !foe.u || foe.u === uid || foe.npc || m.win !== (a ? 'b' : 'a')) return 'none';
  if (R.rvm.includes(id)) return 'done';
  if (!(now - (+m.t || 0) <= PP.REVENGE_FOR)) return 'old';
  return R.rvd === ppDay(now) ? 'used' : '';
}
const PP_REVENGE_WHY = Object.freeze({
  none: 'A revenge is for a match you lost to another player’s nation.',
  done: 'You have already taken your revenge for that match.',
  old: `That match is over a week old: a revenge is taken within ${PP.REVENGE_FOR / PP.DAY} days.`,
  used: 'You have taken your revenge of today. The next one comes at 00:00 UTC.'
});

/* ── friendly matches (docs/par-pari.md › Friendly matches): the nations this one played a friendly match against, kept
   on its ppHand record (fm: {d: the UTC day, u: [one a match], y: those of the day before d}) ── */
const ppIds = a => Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, PP.FRIENDLY) : [];
/* today's, one a match: their number is what the day's PP.FRIENDLY are counted by */
function ppFriends(fm, now) { return fm && typeof fm === 'object' && +fm.d === ppDay(now) ? ppIds(fm.u) : []; }
/* yesterday's */
const ppFriendsYest = (fm, now) => !fm || typeof fm !== 'object' ? [] : +fm.d === ppDay(now) ? ppIds(fm.y) : +fm.d === ppDay(now) - 1 ? ppIds(fm.u) : [];
/* those it cannot meet in a ranked match: today's and yesterday's, so that a friendly just before midnight shows no
   defence to attack just after it */
const ppFriendsOut = (fm, now) => [...new Set([...ppFriends(fm, now), ...ppFriendsYest(fm, now)])];
/* the record with one more, against u */
const ppFriendsPut = (fm, u, now) => ({ d: ppDay(now), u: [...ppFriends(fm, now), u], y: ppFriendsYest(fm, now) });

/* The places of a page of a ladder's ranking (its rows' Seals, the most first): equal Seals share a place (1, 1, 3),
   counted on the whole ladder. gt: the nations with more Seals than the page's first row; eq: the nations with as many.
   A row level with the first stands at gt + 1; one below it after all of those, and after every row of the page in
   between with more. Null for every row when a count is missing. */
function ppRankPlaces(ss, gt, eq) {
  const list = Array.isArray(ss) ? ss.map(v => +v || 0) : [];
  if (!list.length || !(Number.isFinite(gt) && gt >= 0) || !(Number.isFinite(eq) && eq >= 0)) return list.map(() => null);
  const s0 = list[0], level = Math.max(eq, list.filter(v => v === s0).length);
  return list.map(v => v === s0 ? gt + 1 : gt + level + 1 + list.filter(x => x < s0 && x > v).length);
}

/* The awards of the Porphyry ladder (docs/par-pari.md › The Porphyry awards; the owner, 29 December 2026): when a season
   ends, the preseason too, the TOP best nations of Porphyry win one by their place. GOODS for the first five, MORE iron and
   as much timber for the first place and a tenth of it less for each place after it, a free pack from the Shop (PACK) and
   days of The Chancery Club (CLUB: {place: days}). Equal Seals share a place and its award, as on the ladder. */
const PP_AWARD = Object.freeze({ TOP: 10, GOODS: Object.freeze([250, 100, 50, 25, 10]), MORE: 100, PACK: 1, CLUB: Object.freeze({ 2: 5 }) });
/* what a place wins: {goods, iron, timber, pack?: 1, club?: days}, or null for a place without an award */
function ppAward(p) {
  if (!Number.isInteger(p) || p < 1 || p > PP_AWARD.TOP) return null;
  const more = Math.round(PP_AWARD.MORE * (PP_AWARD.TOP + 1 - p) / PP_AWARD.TOP);
  return { goods: PP_AWARD.GOODS[p - 1] || 0, iron: more, timber: more, ...(p === PP_AWARD.PACK ? { pack: 1 } : {}), ...(PP_AWARD.CLUB[p] ? { club: PP_AWARD.CLUB[p] } : {}) };
}
/* who wins them: [{u, p: its place}], of a season's ladder (rows {u, s}, the most Seals first): the nations that ended
   season k in Porphyry */
function ppAwardPlaces(rows, k) {
  const L = (Array.isArray(rows) ? rows : []).filter(r => r && r.u && ppGroup(r.s, k).g === PP_TOP), at = ppRankPlaces(L.map(r => r.s), 0, 0);
  return L.map((r, i) => ({ u: r.u, p: at[i] })).filter(r => ppAward(r.p));
}
/* the awards a ladder record holds, {season: place}, or null */
function ppAwardsOf(aw) {
  const o = aw && typeof aw === 'object' && !Array.isArray(aw) ? aw : {}, out = {};
  for (const k of Object.keys(o)) if (/^\d{1,3}$/.test(k) && ppAward(o[k])) out[k] = o[k];
  return Object.keys(out).length ? out : null;
}

/* the Par Pari chat's line for a match: 'pp' and the start of the match's id, 20 characters as every chat line id */
const ppLineId = id => ('pp' + String(id).replace(/[^A-Za-z0-9]/g, '')).slice(0, 20).padEnd(20, '0');

/* ───────── The Card Studio (docs/par-pari.md › The Card Studio) ─────────
   How a nation's cards look: the back (pattern, colours, emblem), the face's frame, the wax seal it stamps on a card
   it wins, and a finish. Each piece is unlocked for good by a group (g): the highest group the nation has ever reached
   (top, the preseason included) keeps it through every season's reset. The studio opens at Vellum; every group above
   it adds more, and better ones (gloss at Marble, glinting flecks of gold at Lapis, a moving foil at Gold, holographic
   at Porphyry). The first piece of each kind is the classic one every nation has. Four more (g PP_VICTOR)
   are the Victor's: they need Porphyry reached in Season I (c1), not just top, so every check reads the nation's studio level (ppStudioLv), not top. Two are
   rewards of one rank-up (PP_RUNGS): the Gate of Life (g PP_GATE, Porphyry in the preseason) and Purple and brass (g
   PP_BRASS, Vellum I in Season I). Season II gives five more: the Red-Figure Vase (g PP_VASE, Gold I in it) and the four
   of the Olive Crown (g PP_OLIVE, Porphyry in it). A level carries each of them as a bit above the group's number
   (PP_LV_G), and PP_CD_ALL is the level that has everything: what draws a design another nation's record has already
   been checked for. */
const PP_GATE = 16;
const PP_BRASS = 32;
const PP_LV_G = 15;
const PP_VASE = 64;
const PP_OLIVE = 128;
const PP_CD_ALL = PP_VICTOR | PP_GATE | PP_BRASS | PP_VASE | PP_OLIVE;
/* what those bits are won by, for a player who tries one: n the piece (pl: more than one), at the rank and its season, lb
   the same in short, g the rank's group */
const PP_WON_BY = Object.freeze({
  [PP_GATE]: Object.freeze({ n: 'The Gate of Life', at: 'Porphyry in the preseason', lb: 'Preseason Porphyry', g: 7 }),
  [PP_BRASS]: Object.freeze({ n: 'Purple and brass', at: 'Vellum I in Season I', lb: 'Season I Vellum I', g: 2 }),
  [PP_VASE]: Object.freeze({ n: 'The Red-Figure Vase', at: 'Gold I in Season II', lb: 'Season II Gold I', g: 6 }),
  [PP_OLIVE]: Object.freeze({ n: 'The Olive Crown’s pieces', pl: 1, at: 'Porphyry in Season II', lb: 'Season II Porphyry', g: 7 })
});
const ppWonBy = g => { const w = PP_WON_BY[g]; return w ? `${w.n} ${w.pl ? 'are' : 'is'} won by reaching ${w.at}.` : ''; };
/* has a nation of level t the piece p? */
const ppHas = (p, t) => p.g > PP_LV_G ? !!(t & p.g) : p.g <= (t & PP_LV_G);
const PP_STUDIO_AT = 2;
const PP_STUDIO_KINDS = Object.freeze([['b', 'Back'], ['t', 'Colours'], ['e', 'Emblem'], ['f', 'Frame'], ['s', 'Seal'], ['x', 'Finish']]);
const piece = (id, g, n) => Object.freeze({ id, g, n });
const PP_STUDIO = Object.freeze({
  b: Object.freeze([piece('classic', 0, 'Classic'), piece('lattice', 2, 'Lattice'), piece('stripes', 2, 'Stripes'), piece('checker', 2, 'Chequer'), piece('dots', 2, 'Dots'),
    piece('meander', 3, 'Meander'), piece('scales', 3, 'Scales'), piece('marble', 4, 'Marble veins'), piece('laurel', 4, 'Laurel'),
    piece('stars', 5, 'Starry vault'), piece('waves', 5, 'Rolling waves'), piece('sunburst', 6, 'Sunburst'), piece('mosaic', 6, 'Mosaic'), piece('imperial', 7, 'Imperial stone'), piece('arena', PP_VICTOR, 'The Colosseum'), piece('gate', PP_GATE, 'Gate of Life'),
    piece('vase', PP_VASE, 'Red-Figure Vase'), piece('temple', PP_OLIVE, 'The Temple')]),
  t: Object.freeze([piece('aubergine', 0, 'Aubergine'), piece('navy', 2, 'Navy'), piece('forest', 2, 'Forest'), piece('crimson', 2, 'Crimson'), piece('slate', 2, 'Slate'), piece('teal', 2, 'Teal'),
    piece('bronze', 3, 'Bronze'), piece('copper', 3, 'Copper'), piece('marble', 4, 'Marble'), piece('onyx', 4, 'Onyx'),
    piece('lapis', 5, 'Lapis'), piece('midnight', 5, 'Midnight'), piece('gold', 6, 'Gold'), piece('ivory', 6, 'Ivory and gold'), piece('porphyry', 7, 'Porphyry'), piece('imperial', 7, 'Imperial'), piece('brass', PP_BRASS, 'Purple and brass')]),
  e: Object.freeze([piece('pp', 0, 'PP'), piece('initials', 2, 'Your initials'), piece('star', 2, 'Star'), piece('moon', 2, 'Moon'),
    piece('tower', 3, 'Tower'), piece('shield', 3, 'Shield'), piece('column', 4, 'Column'), piece('scales', 4, 'Scales'),
    piece('dolphin', 5, 'Dolphin'), piece('trident', 5, 'Trident'), piece('crown', 6, 'Crown'), piece('wreath', 6, 'Wreath'), piece('sol', 7, 'Sol'), piece('palm', PP_VICTOR, 'Palm of victory'), piece('olive', PP_OLIVE, 'Olive crown')]),
  f: Object.freeze([piece('plain', 0, 'Plain'), piece('double', 2, 'Double rule'), piece('corners', 2, 'Corners'), piece('rope', 3, 'Rope'),
    piece('columns', 4, 'Columns'), piece('waves', 5, 'Waves'), piece('filigree', 6, 'Filigree'), piece('imperial', 7, 'Imperial'), piece('victor', PP_VICTOR, 'Victor’s laurel'), piece('olive', PP_OLIVE, 'Olive branches')]),
  s: Object.freeze([piece('red', 0, 'Red wax'), piece('blue', 2, 'Blue wax'), piece('green', 2, 'Green wax'), piece('black', 3, 'Black wax'), piece('bronze', 3, 'Bronze'),
    piece('silver', 4, 'Silver'), piece('lapis', 5, 'Lapis'), piece('gold', 6, 'Gold'), piece('porphyry', 7, 'Porphyry'), piece('victor', PP_VICTOR, 'Victor’s gold'), piece('olive', PP_OLIVE, 'Olive and gold')]),
  x: Object.freeze([piece('matte', 0, 'Matte'), piece('gloss', 4, 'Gloss'), piece('flecks', 5, 'Gold flecks'), piece('foil', 6, 'Gold foil'), piece('holo', 7, 'Holographic')])
});
/* a back's colours: [ground, pattern, gilt] */
const PP_TONES = Object.freeze({ aubergine: ['#4a1d45', '#6b2a5e', '#d9b75f'], navy: ['#1f2f5c', '#2e437d', '#c9d6f0'], forest: ['#1f4d3a', '#2c6a50', '#d8c98f'],
  crimson: ['#6e1a20', '#8c2a31', '#f0d2a8'], slate: ['#3a4250', '#4b5565', '#e5e7eb'], teal: ['#0f5257', '#17706f', '#f2e2b5'],
  bronze: ['#5e3a1c', '#7a4d26', '#e8b37a'], copper: ['#6f3418', '#8f4722', '#f3c09a'], marble: ['#ecebe7', '#c9ccd1', '#5b6472'],
  onyx: ['#18181b', '#2c2c31', '#d1d5db'], lapis: ['#1d3f8f', '#3560bd', '#f3cf6e'], midnight: ['#0c1838', '#1c3470', '#b9d2ff'], gold: ['#3b2a00', '#5a4100', '#f6d365'], ivory: ['#f5ecd7', '#e3d3ac', '#a77d05'],
  porphyry: ['#5b1f52', '#7a2d6e', '#f0c6e6'], imperial: ['#2a0a28', '#4a1d45', '#f6d365'], brass: ['#432066', '#80602f', '#e3b455'] });
/* a seal's colours: [wax, letters] */
const PP_SEAL_TONES = Object.freeze({ red: ['#9b1c1c', '#f8e7da'], blue: ['#1e3a8a', '#dbe5ff'], green: ['#166534', '#dcfce7'], black: ['#1f2937', '#e5e7eb'],
  bronze: ['#8f5524', '#fde6c8'], silver: ['#9ca3af', '#1f2937'], lapis: ['#2149a8', '#f8dc8c'], gold: ['#b8860b', '#fff4cc'], porphyry: ['#6b2a5e', '#f6d365'], victor: ['#c9a227', '#4a1442'], olive: ['#5a6a2a', '#f4dc8e'] });
const PIECES = Object.fromEntries(Object.keys(PP_STUDIO).map(k => [k, Object.fromEntries(PP_STUDIO[k].map(p => [p.id, p]))]));
const PP_CD0 = Object.freeze(Object.fromEntries(Object.keys(PP_STUDIO).map(k => [k, PP_STUDIO[k][0].id])));
/* the Shop packs' backs (docs/par-pari.md › Backs from the Shop): a whole back, drawn as one picture, in the place of the
   pattern, the colours and the emblem (those stay kept under it). A design names one in w; its piece in the Shop is
   'pb-' and that id (functions/shop-catalogue.json). It is bought, not won, so no group unlocks it and no group is needed
   to use it: the server asks the nation's finery instead (own, in ppCdCheck). A look, and nothing else */
const PP_PACK_BACKS = Object.freeze({ charter: 'First Charter', holo: 'Microprint', frost: 'First Frost', shieldwall: 'Shield Wall', serpent: 'The World Serpent', compass: 'Compass Rose',
  kente: 'Kente Cloth', longcount: 'The Long Count', aquila: 'The Eagle Standard', delft: 'Blue Flowers', terra: 'Terra Incognita', rosette: 'Engraver’s Rosette', letter: 'Sealed Letter',
  barcode: 'Bar Code', hearts: 'Paper Hearts', ravens: 'Two Ravens',
  album: 'Double Album', mirror: 'Mirror Ball', flower: 'Flower Power', lava: 'Lava Lamp', drummer: 'The Drummer', twocarp: 'Two Carp', lobsterking: 'The Lobster King',
  tortoisehare: 'Tortoise and Hare', mothlamp: 'The Moth and the Lamp', peacock: 'The Peacock',
  redwolf: 'Red and the Wolf', twelve: 'Twelve O’Clock', threebears: 'The Three Bears',
  signature: 'The Flourish', paradehelm: 'The Parade Helmet', turningroom: 'The Turning Room', sphinx: 'The Sphinx' });
/* the backs a nation has for something it did, in the same place of a design (w) and drawn as whole backs too: Carved in
   Stone, for the first ten givers to their region's Mountain of Faces (docs/mountain-of-faces.md), and Bartholomew's Climb, for
   the first three of each team at the Great Renovation (docs/great-renovation.md). Not sold and in no
   finery list: the server asks the nation's own record (ppDeedBacks) */
const PP_DEED_BACKS = Object.freeze({ mountain: 'Carved in Stone', climb: 'Bartholomew’s Climb' });
/* whom such a back is for, in words */
const ppDeedWho = w => w === 'climb' ? 'the first three nations of each team at their region’s Great Renovation' : 'the ten nations that gave the most to their region’s Mountain of Faces';
const deedBack = w => typeof w === 'string' && Object.prototype.hasOwnProperty.call(PP_DEED_BACKS, w);
const ppPackBack = w => typeof w === 'string' && Object.prototype.hasOwnProperty.call(PP_PACK_BACKS, w) || deedBack(w);
const ppBackName = w => PP_PACK_BACKS[w] || PP_DEED_BACKS[w] || '';
/* the pieces of PP_DEED_BACKS a nation's record (n) holds: its place at the mountain's opening is kept in mof.k, or in
   mofx.k once it has moved to another region; its place in its team at the renovation's in rno.k and rnox.k */
const ppDeedBacks = n => { const to = (m, ...L) => L.some(o => !!o && Number.isInteger(o.k) && o.k >= 1 && o.k <= m); return !n ? [] : [...to(10, n.mof, n.mofx) ? ['pb-mountain'] : [], ...to(3, n.rno, n.rnox) ? ['pb-climb'] : []]; };
/* how a match won ends on the page (docs/par-pari.md › Club rewards at every rank-up): a short scene over the result, one
   of three, each a Club reward of a season's last rank. A design names one in a; its piece is 'pa-' and that id, and like
   a pack's back it must be in the nation's finery. Without one a win ends as it always did */
const PP_WINS = Object.freeze({ gold: 'Gold for the Winner', ceiling: 'The Opening Ceiling', wings: 'The Wings of Victory' });
const ppWinScene = a => typeof a === 'string' && Object.prototype.hasOwnProperty.call(PP_WINS, a);
/* a design as it is kept: known pieces other than the classic ones, or null */
function ppCdClean(o) {
  if (!o || typeof o !== 'object') return null;
  const out = {};
  for (const k of Object.keys(PP_CD0)) if (typeof o[k] === 'string' && PIECES[k][o[k]] && o[k] !== PP_CD0[k]) out[k] = o[k];
  if (ppPackBack(o.w)) out.w = o.w;
  if (ppWinScene(o.a)) out.a = o.a;
  return Object.keys(out).length ? out : null;
}
/* the design a nation's cards show: every piece of it the nation has unlocked (top), the classic one otherwise */
function ppCd(o, top) {
  const t = Math.floor(+top || 0), out = { ...PP_CD0 };
  if (o && typeof o === 'object') for (const k of Object.keys(PP_CD0)) { const p = typeof o[k] === 'string' ? PIECES[k][o[k]] : null; if (p && ppHas(p, t)) out[k] = p.id; }
  if (o && typeof o === 'object' && ppPackBack(o.w)) out.w = o.w;
  if (o && typeof o === 'object' && ppWinScene(o.a)) out.a = o.a;
  return out;
}
/* why a design may not be kept: '' when it may, 'pp_design' for a piece that does not exist, 'pp_locked' for one the
   nation has not unlocked (need: the group that unlocks it, PP_VICTOR or one of PP_WON_BY), 'pp_pack' for a Shop pack's back it does not hold (own: the
   pieces its finery lists), 'pp_club' for a Club reward it does not hold: a back, or a win's scene, 'pp_deed' for a back it has not earned */
function ppCdCheck(o, top, own) {
  const t = Math.floor(+top || 0);
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { code: 'pp_design' };
  /* every piece but the classic ones is won at Vellum or above, so the classic look is always allowed */
  let need = 0;
  for (const k of Object.keys(o)) {
    if (k === 'w') { if (!ppPackBack(o.w)) return { code: 'pp_design' }; continue; }
    if (k === 'a') { if (!ppWinScene(o.a)) return { code: 'pp_design' }; continue; }
    const p = Object.prototype.hasOwnProperty.call(PIECES, k) && typeof o[k] === 'string' ? PIECES[k][o[k]] : null;
    if (!p) return { code: 'pp_design' };
    if (!ppHas(p, t)) need = Math.max(need, p.g);
  }
  if (need) return { code: 'pp_locked', need };
  const has = id => Array.isArray(own) && own.includes(id);
  if (o.w && !has('pb-' + o.w)) return { code: deedBack(o.w) ? 'pp_deed' : PP_CLUB_IDS.includes('pb-' + o.w) ? 'pp_club' : 'pp_pack', w: o.w };
  return o.a && !has('pa-' + o.a) ? { code: 'pp_club', a: o.a } : { code: '' };
}
/* the pieces a group unlocks, and how many a nation has unlocked */
const ppUnlocksAt = g => Object.keys(PP_STUDIO).flatMap(k => PP_STUDIO[k].filter(p => p.g === g && g > 0).map(p => ({ k, ...p })));
const ppUnlocked = top => Object.keys(PP_STUDIO).reduce((n, k) => n + PP_STUDIO[k].filter(p => p.g > 0 && ppHas(p, Math.floor(+top || 0))).length, 0);
/* a nation's studio level, what its pieces are checked against: the highest group it has reached (top), or PP_VICTOR
   once it reached Porphyry in Season I (c1); with it the bits of the pieces its rank-ups gave it (rr) */
const ppStudioLv = R => (R && Math.floor(+R.c1 || 0) >= PP_TOP ? PP_VICTOR : Math.max(0, Math.min(PP_TOP, Math.floor(+(R && R.top) || 0))))
  | (ppFirstGate(R) ? PP_GATE : 0) | (R && ppRungs(R.rr)[1] >= 8 ? PP_BRASS : 0) | (R && ppRungs(R.rr)[2] >= 20 ? PP_VASE : 0) | (ppOliveCrown(R) ? PP_OLIVE : 0);

/* ───────── The Season I crates (docs/par-pari.md › The Season I crates) ─────────
   For Season I only, for now: every group a nation stands in during a match of Season I, from Parchment up, opens its
   crate of Colosseum pieces for Customise, and every crate below it with it (a nation the season placed in Vellum, or
   one that skips a group, misses none). c1 on the ladder record is that highest group (ppSettle), kept for good.
   Porphyry's crate is the Victor's: its pieces, and with c1 at Porphyry the Victor's pieces in the Card Studio and the
   laurel beside the nation's name. The game draws the pieces (game/parts/js/2026-12-21-colosseum.js, which keeps the
   same ids) and keeps the crates opened in the nation's record (n.ppc: bit g - 1 for the crate of group g). The ids are
   here too, so the save keeps a crate and its pieces to the nations whose ladder record has earned it (ppCrateKeep).
   Lapis' crate came on 24 December 2026 with the rank, before the season began. */
const PP_CRATE_SEASON = 1;
const crate = (g, n, x, ids) => Object.freeze({ g, n, x, ids: Object.freeze(ids) });
const PP_CRATES = Object.freeze([
  crate(1, 'The Tessera', 'the ticket in', ['t-spectator', 'ps-tessera', 'lp-i-libellus', 'a-sand']),
  crate(2, 'The Procession', 'the parade before the games', ['s-ludi', 'ls-s-laurel', 'lm-lion', 'lg-s-ave']),
  crate(3, 'The Gladiators', 'the fighters and their arms', ['sh-parmula', 'c-murmillo', 'e-murmillo', 'p-retiarius', 'tb-podium']),
  crate(4, 'The Arena', 'the sand, the walls and the arcades', ['te-sand', 'f-arcade', 'p-arcades', 'hx-travertine', 'in-ludi']),
  crate(5, 'The Sea Battle', 'the arena under water, the warships on it', ['sh-ram', 'c-trident', 'e-trident', 'p-warships', 'tb-rollwater', 't-admiral']),
  crate(6, 'The Emperor’s Games', 'the awning, the box and the gold', ['fp-velarium', 'cd-colosseum', 'cn-arcade', 'cm-aureus', 'lp-i-marmor', 't-favourite']),
  crate(7, 'The Victor', 'the palm, the laurel and the Colosseum itself', ['pn-colosseum', 'c-vpalm', 'e-vpalm', 'a-laurel', 'hx-porphyry', 't-victor'])]);
const PP_CRATE_ALL = PP_CRATES.reduce((b, c) => b | 1 << (c.g - 1), 0);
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
  const bits = Math.floor(+n.ppc || 0) & ppCrateBits(c1) & PP_CRATE_ALL;
  if (bits) n.ppc = bits; else delete n.ppc;
  if (n.cz && typeof n.cz === 'object' && Array.isArray(n.cz.u)) {
    const ok = new Set(ppCrateIds(bits));
    n.cz.u = n.cz.u.filter(id => !PP_CRATE_IDS.includes(id) || ok.has(id));
  }
  return bits;
}

/* ───────── A reward at every rank-up (docs/par-pari.md › A reward at every rank-up) ─────────
   The owner asked (22 December 2026) for a customisation at every rank-up, Paper III to Paper II included, in the
   preseason and in Seasons I and II. A season's list has one entry for each rank that gives something (r, ppRung): ids
   are the pieces for Customise, cd a piece of the Card Studio [kind, id] and cds several (set: what they are called
   together), mark what stands beside the nation's name in Par Pari (1 the wooden sword, 2 the olive wreath). In Season I
   the ranks that open a crate (every group's first, r 3, 6 … 21) give their crate and are not listed. Season II's crates
   (cr: the crate's name, at the same ranks) are small ones that open in the pop-up of the rank-up itself: their pieces
   are the nation's at once, like any other rank's, so there is nothing to keep but the rank.
   The rewards of Lapis (r 15 to 17) came with the rank on 24 December 2026.
   A nation has the reward of every rank up to the highest it has stood at in that season (rr on its ladder record), the
   ones it skipped too, and keeps them for good: a rank lost takes nothing back. The game draws the pieces
   (game/parts/js/2026-12-26-par-pari-rankups.js, which keeps the same ids) and the nation's record holds what it has
   been given (n.pprk, the same shape as rr), which the save keeps to what the ladder record has earned (ppRungKeep). */
const rungOf = (r, ids, x) => Object.freeze({ r, ids: Object.freeze(ids), ...(x || {}) });
const PP_RUNGS = Object.freeze([
  Object.freeze({ k: 0, n: 'The Training School', at: Object.freeze([
    rungOf(1, ['t-recruit']), rungOf(2, ['lp-i-tabula']), rungOf(3, ['sh-wicker']), rungOf(4, ['pi-ochre']), rungOf(5, ['s-practice']), rungOf(6, ['c-rudis', 'e-rudis']),
    rungOf(7, ['lg-s-training']), rungOf(8, ['ls-s-beeswax']), rungOf(9, ['pn-palus']), rungOf(10, ['m-graffiti']), rungOf(11, ['p-stakes']), rungOf(12, ['f-timber']),
    rungOf(13, ['hx-yard']), rungOf(14, ['cn-ludus']), rungOf(15, ['p-dolphins']), rungOf(16, ['px-bathtiles']), rungOf(17, ['te-bathfloor']), rungOf(18, ['cd-scaffold']), rungOf(19, ['cm-orichalcum']), rungOf(20, ['tb-palisade']),
    rungOf(21, ['t-firstgate'], { cd: Object.freeze(['b', 'gate']), mark: 1 })]) }),
  Object.freeze({ k: 1, n: 'The Colosseum', at: Object.freeze([
    rungOf(1, ['t-earlyriser']), rungOf(2, ['px-basalt']), rungOf(4, ['m-numbered']), rungOf(5, ['po-petals']), rungOf(7, ['e-cornu']), rungOf(8, [], { cd: Object.freeze(['t', 'brass']) }),
    rungOf(10, ['c-sica']), rungOf(11, ['s-missus']), rungOf(13, ['cf-lion']), rungOf(14, ['pw-hypogeum']), rungOf(16, ['te-flood']), rungOf(17, ['pi-lapis']), rungOf(19, ['s-verdict']), rungOf(20, ['f-torchlit'])]) }),
  Object.freeze({ k: 2, n: 'Olympia', at: Object.freeze([
    rungOf(1, ['t-pilgrim']), rungOf(2, ['ps-truce']), rungOf(3, ['lp-i-papyrus', 'a-olivegrey', 'lg-s-runner'], { cr: 'The Road to Olympia' }), rungOf(4, ['ls-s-olive']), rungOf(5, ['s-marks']),
    rungOf(6, ['tb-startline', 'c-discus', 'e-discus', 'hx-kiln'], { cr: 'The Stadium' }), rungOf(7, ['pi-terracotta']), rungOf(8, ['fp-runwave']),
    rungOf(9, ['sh-boeotian', 'p-runners', 't-swift'], { cr: 'The Athletes' }), rungOf(10, ['m-stele']), rungOf(11, ['cf-runner']),
    rungOf(12, ['f-doric', 'cn-temple', 'in-olympia'], { cr: 'The Temple' }), rungOf(13, ['px-fluted']), rungOf(14, ['te-groves']),
    rungOf(15, ['te-moonlit', 'c-wrestlers', 'e-wrestlers', 't-unbeaten'], { cr: 'The Full Moon' }), rungOf(16, ['po-moons']), rungOf(17, ['pw-gamesdial']),
    rungOf(18, ['cd-quadriga', 'cm-electrum', 't-charioteer'], { cr: 'The Chariot Race' }), rungOf(19, ['tb-torch']), rungOf(20, [], { cd: Object.freeze(['b', 'vase']) }),
    rungOf(21, ['pn-zeus', 't-olivecrown'], { cr: 'The Olive Crown', set: 'The Olive Crown’s cards', mark: 2,
      cds: Object.freeze([Object.freeze(['b', 'temple']), Object.freeze(['e', 'olive']), Object.freeze(['f', 'olive']), Object.freeze(['s', 'olive'])]) })]) })]);
const PP_RUNG_IDS = Object.freeze(PP_RUNGS.flatMap(S => S.at.flatMap(x => x.ids)));
/* the ranks of each season as numbers 0 to PP_RUNG_TOP, whatever is given. A list of four seasons or more counts them on
   the ladder of eight groups; one of three or fewer was kept before Lapis came, when Gold III was the fifteenth rank and
   Porphyry the eighteenth, so from there on its ranks are three higher now. Every list made here has four or more */
function ppRungs(v) {
  const a = Array.isArray(v) ? v : [], old = a.length < 4, from = PP_LAPIS * PP.DIVS;
  return Array.from({ length: Math.max(4, PP_RUNGS.length) }, (_, i) => { const r = Math.max(0, Math.floor(+a[i] || 0)); return Math.min(PP_RUNG_TOP, old && r >= from ? r + PP.DIVS : r); });
}
/* the pieces for Customise those ranks have given */
function ppRungIds(rr) { const R = ppRungs(rr); return PP_RUNGS.flatMap((S, i) => S.at.filter(x => x.r <= R[i]).flatMap(x => x.ids)); }
/* did the nation reach Porphyry in the preseason (the wooden sword beside its name)? */
function ppFirstGate(R) { return !!R && ppRungs(R.rr)[0] >= PP_RUNG_TOP; }
/* and in Season II (the olive wreath)? */
function ppOliveCrown(R) { return !!R && ppRungs(R.rr)[2] >= PP_RUNG_TOP; }
/* Does a save need the ladder record read? Only when it takes a rank's reward, or holds a piece of one, the saved record
   did not; or when it has lost one the saved record had (a tab of the game from before the rewards drops the field) */
function ppRungNew(n, before) {
  const a = ppRungs(n && n.pprk), b = ppRungs(before && before.pprk);
  if (a.some((v, i) => v !== b[i])) return true;
  const u = n && n.cz && Array.isArray(n.cz.u) ? n.cz.u : [], u0 = new Set(before && before.cz && Array.isArray(before.cz.u) ? before.cz.u : []);
  return u.some(id => PP_RUNG_IDS.includes(id) && !u0.has(id));
}
/* the save: n (changed in place) keeps the ranks' rewards as far as its ladder record (rr) has earned them, and always
   those the saved record already had (before), put back if the save came without them: what a nation was given once is
   never lost. Returns the ranks kept */
function ppRungKeep(n, rr, before) {
  if (!n || typeof n !== 'object') return ppRungs(null);
  const R = ppRungs(rr), B = ppRungs(before && before.pprk), out = ppRungs(n.pprk).map((v, i) => Math.max(B[i], Math.min(v, R[i])));
  if (out.some(Boolean)) n.pprk = out; else delete n.pprk;
  if (n.cz && typeof n.cz === 'object' && Array.isArray(n.cz.u)) {
    const ok = new Set(ppRungIds(out));
    n.cz.u = n.cz.u.filter(id => !PP_RUNG_IDS.includes(id) || ok.has(id));
  }
  return out;
}
/* ───────── The Club's reward at every rank-up (docs/par-pari.md › Club rewards at every rank-up) ─────────
   The owner asked (24 December 2026) for a second reward at every rank-up, for members of the Chancery Club: one for
   every rank of a season, looks only. A season's list has the pieces of rank 1 to PP_RUNG_TOP in order; the last rank gives a piece of
   headwear, a win's scene and an epithet, and turns the mark beside the nation's name to gold (ppClubGold).
   A nation that reaches a rank has won its Club reward too, and it opens while the nation is a member: rc on the ladder
   record is, for each season, the highest rank opened, kept for good. Joining opens every rank already reached that season,
   and a season's set closes with the season (ppClubRise). The game draws the pieces
   (game/parts/js/2026-12-30-par-pari-club.js, which keeps the same ids), and the server lists the ones opened in the
   nation's finery, like a pack's. */
const club = (k, n, at) => Object.freeze({ k, n, at: Object.freeze(at.map(x => Object.freeze(x))) });
const PP_CLUB_RUNGS = Object.freeze([
  club(0, 'The Parade Armoury', [['np-parade'], ['lp-i-giltlaurel'], ['sh-gorgon'], ['ls-s-signet'], ['s-patron'], ['pb-paradehelm'], ['c-eaglestd', 'e-eaglestd'], ['px-silver'], ['f-shields'],
    ['cm-beatengold'], ['p-paradehorses'], ['cd-armoury'], ['te-chased'], ['cn-swordsmith'], ['fp-vexillum'], ['po-swords'], ['lm-armourer'], ['pn-goldtrophy'], ['tb-goldchain'], ['mo-silvereagle'], ['rp-goldhelm', 'pa-gold', 't-armourmaster']]),
  club(1, 'The Golden House', [['np-nacre'], ['lp-i-fresco'], ['sh-sunshield'], ['ls-s-amethyst'], ['s-goldenhouse'], ['pb-turningroom'], ['c-peacock', 'e-peacock'], ['px-purplegold'], ['f-palace'],
    ['cm-cameo', 'cf-cameo'], ['p-palacegarden'], ['cd-goldenhouse'], ['te-gemfloor'], ['cn-palacefront'], ['fp-coffers'], ['po-goldvine'], ['lm-peacock'], ['pn-colossus'], ['tb-goldgarland'], ['mo-gardenpavilion'], ['rp-suncrown', 'pa-ceiling', 't-goldenhouse']]),
  club(2, 'The Treasure Houses', [['np-ivorygold'], ['lp-i-goldblue'], ['sh-nike'], ['ls-s-lapis'], ['s-treasury'], ['pb-sphinx'], ['c-goldgriffin', 'e-goldgriffin'], ['px-bronzedoors'], ['f-griffins'],
    ['cf-wingedhorse'], ['p-procession'], ['cd-treasurenight'], ['te-ivory'], ['cn-treasurehouse'], ['fp-pediment'], ['po-palmettes'], ['lm-wingedpost'], ['pn-eternalflame'], ['tb-goldkey'], ['mo-moonvictory'], ['rp-goldolive', 'pa-wings', 't-treasurekeeper']])]);
const PP_CLUB_IDS = Object.freeze(PP_CLUB_RUNGS.flatMap(S => S.at.flat()));
/* the pieces the ranks opened (rc) have given */
function ppClubIds(rc) { const C = ppRungs(rc); return PP_CLUB_RUNGS.flatMap((S, i) => S.at.slice(0, C[i]).flat()); }
/* Was this list of opened ranks (prc of the account's Shop record) kept before Lapis came, with Gold or more in it? Its ranks
   count three further now (ppRungs), but the finery it filled has nothing of Lapis' ranks yet: they are given once, and the
   list is kept in its new form with them (clubUp in functions/parpari.js, the step status in functions/shop.js) */
const ppClubOld = v => Array.isArray(v) && v.length < 4 && v.some(x => +x >= PP_LAPIS * PP.DIVS);
/* What a nation has opened, once its ranks reached (rr), what it had opened (rc) and its time in the Club are counted.
   runs: when it was a member [{s, e}], without the trials that show the rewards but open none (entitlement's cr,
   functions/shop-core.js). A season under way asks whether it is a member now, one that is over whether it was one as
   the season ended; then every rank reached in it is open. Nothing is ever taken back */
function ppClubRise(rr, rc, runs, now) {
  const R = ppRungs(rr), k0 = ppSeason(now), L = Array.isArray(runs) ? runs : [];
  return ppRungs(rc).map((v, k) => { const t = Math.min(now, ppSeasonEnd(k) - 1); return k <= k0 && L.some(p => p && p.s <= t && t < p.e) ? Math.max(v, R[k]) : v; });
}
/* the seasons whose mark beside the name is of gold, as bits: 1 the sword of the preseason, 2 the Victor's laurel, 4 the
   olive wreath */
function ppClubGold(R) { return ppRungs(R && R.rc).reduce((b, v, k) => b | (v >= PP_RUNG_TOP ? 1 << k : 0), 0); }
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
  if (b === 'stars') {
    /* eight-pointed stars in rows on a painted vault, a small one between every four */
    for (let y = 4, r = 0; y < 86; y += 9.6, r++) for (let x = r % 2 ? 0 : 6; x < 64; x += 12) { const q = (R, w) => { let p = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, z = i % 2 ? w : i % 4 ? R * .62 : R; p += (i ? 'L' : 'M') + r1(x + z * Math.sin(a)) + ' ' + r1(y - z * Math.cos(a)); } return p + 'z'; }; d += q(3.5, 1.1); }
    let e = ''; for (let y = 8.8, r = 0; y < 86; y += 9.6, r++) for (let x = r % 2 ? 6 : 0; x < 64; x += 12) e += `M${r1(x - .7)} ${r1(y - 4.8)}h1.4v1.4h-1.4z`;
    return `<path d="${d}" fill="${G}" opacity=".85"/><path d="${e}" fill="${L}"/>`;
  }
  if (b === 'waves') {
    /* the running wave of the mosaic floors, row under row, every other row the other way */
    for (let y = 9, r = 0; y < 92; y += 9, r++) for (let x = r % 2 ? 2 : -4; x < 72; x += 10) { const m = r % 2 ? -1 : 1, p = (...a) => a.map((v, n) => r1(n % 2 ? y + v : x + m * v)).join(' '); d += `M${p(0, 0)}C${p(2.8, 0, 5.2, -1.4, 5.6, -4)}C${p(5.8, -6, 3.9, -6.9, 2.8, -5.9)}C${p(2, -5.1, 2.5, -4, 3.5, -4.2)}M${p(5.6, -4)}C${p(6.3, -1.3, 8.2, 0, 10, 0)}`; }
    return `<path d="${d}" stroke="${L}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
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
  if (b === 'gate') {
    /* the Gate of Life, the door the living left the sand by: a round arch of cut stones over two plank doors standing
       open, daylight between them, the wall's courses either side */
    let w = '', v = '', p = '', l = '';
    for (let y = 7, r = 0; y < 84; y += 7, r++) { w += `M0 ${y}h60`; for (let x = r % 2 ? 6 : 12; x < 60; x += 12) w += `M${x} ${y}v7`; }
    for (let i = 0; i <= 10; i++) { const a = Math.PI + i * Math.PI / 10; v += `M${r1(30 + 18 * Math.cos(a))} ${r1(32 + 18 * Math.sin(a))}L${r1(30 + 24 * Math.cos(a))} ${r1(32 + 24 * Math.sin(a))}`; }
    for (const x of [14.6, 17.2, 19.8, 40.2, 42.8, 45.4]) p += `M${x} 24v60`;
    for (let i = 0; i < 7; i++) { const x = 23.5 + i * 2.17; l += `M30 22L${r1(x)} 84`; }
    return `<path d="${w}" stroke="${L}" stroke-width=".9" fill="none"/><path d="M6 84V32a24 24 0 0 1 48 0v52z" fill="${L}"/><path d="M12 84V32a18 18 0 0 1 36 0v52z" fill="#000" opacity=".45"/>`
      + `<path d="M22 84V20.5l3-3.6h10l3 3.6V84z" fill="${G}" opacity=".5"/><path d="${l}" stroke="#fff" stroke-width=".5" opacity=".35"/>`
      + `<path d="M12 84V32a18 18 0 0 1 10-15.6V84zM48 84V32a18 18 0 0 0-10-15.6V84z" fill="#7a5230"/><path d="${p}" stroke="#4a2f18" stroke-width=".7"/><path d="M12 34h10M12 70h10M38 34h10M38 70h10" stroke="${G}" stroke-width="1.5"/>`
      + `<path d="M12 84V32a18 18 0 0 1 36 0v52M6 84V32a24 24 0 0 1 48 0v52${v}" fill="none" stroke="${G}" stroke-width=".9"/><path d="M27.6 5.6h4.8l-1 9.2h-2.8z" fill="${G}"/>`;
  }
  if (b === 'vase') {
    /* a red-figure amphora filling the card, its black glaze over clay: palmettes on the neck, a key band under it, two
       runners either side of the emblem's disc, rays at the foot */
    const clay = '#cf6f3c', glaze = '#17110f';
    let key = '', ray = '', pal = '', run = '';
    for (let x = 17.2; x < 40; x += 5.2) key += `M${r1(x)} 27.4v-4h3.9v2.8h-2v-1.3`;
    for (let x = 20.9; x < 38; x += 3.05) ray += `M${r1(x)} 77.4l1.7-7.6 1.7 7.6z`;
    for (let i = -3; i <= 3; i++) pal += `<ellipse cx="30" cy="13.4" rx=".85" ry="3.2" transform="rotate(${i * 26} 30 17)"/>`;
    /* one runner: head, body, arms and legs in long strides (the other is its mirror) */
    run = '<circle cx="12.6" cy="35.4" r="1.7"/><path d="M12.4 37l1.6 6.6M12.6 38.4l-3.6 1.6-.4 3M12.8 38.6l3.4-1.2 1.5 1.8M14 43.4l3.2 2.6-1.4 4.2M13.8 43.4l-2.8 3.8-4 .6" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';
    return `<path d="M0 0h60v84H0z" fill="${L}" opacity=".35"/>`
      + `<path d="M21 6h18v2.6c-1.6.8-2.2 2-2.2 4v5.2c0 3.2 3.4 4.4 8.2 7.4 7.4 4.6 10 10.6 10 18.4 0 13.6-9 23.4-15.6 29.6v4.6h4V81H16.6v-3.2h4v-4.6C14 67 5 57.2 5 43.6c0-7.8 2.6-13.8 10-18.4 4.8-3 8.2-4.2 8.2-7.4v-5.2c0-2-.6-3.2-2.2-4z" fill="${glaze}" stroke="${G}" stroke-width=".8"/>`
      + `<path d="M22.6 10c-6 0-9.4 3.4-9.6 9.4-.1 2.6-.6 4.6-1.6 6.6M37.4 10c6 0 9.4 3.4 9.6 9.4.1 2.6.6 4.6 1.6 6.6" fill="none" stroke="${glaze}" stroke-width="2.6"/><path d="M22.6 10c-6 0-9.4 3.4-9.6 9.4-.1 2.6-.6 4.6-1.6 6.6M37.4 10c6 0 9.4 3.4 9.6 9.4.1 2.6.6 4.6 1.6 6.6" fill="none" stroke="${clay}" stroke-width=".5"/>`
      + `<g fill="${clay}">${pal}<path d="${ray}"/></g><path d="${key}" fill="none" stroke="${clay}" stroke-width=".9"/><path d="M12.6 29.4h34.8M12.4 21.6h2M45.6 21.6h2M7 53.6h46M8.4 56h43.2M20.6 68.4h18.8M21.6 8.4h16.8" stroke="${clay}" stroke-width=".9"/>`
      + `<g fill="${clay}" stroke="${clay}">${run}<g transform="matrix(-1 0 0 1 60 0)">${run}</g></g>`;
  }
  if (b === 'temple') {
    /* the temple's front filling the card: the gable with its shield, triglyphs under it, six Doric columns and the steps */
    let fl = '', tri = '', cap = '';
    for (let i = 0; i < 6; i++) { const x = 6.2 + i * 9.5; cap += `M${r1(x - 3.4)} 30h6.8v1.6h-6.8zM${r1(x - 2.9)} 31.6h5.8l-.8 2h-4.2zM${r1(x - 2)} 33.6h4l.5 39.4h-5z`; for (const k of [-1.1, 0, 1.1]) fl += `M${r1(x + k)} 34.6l${r1(k * .25)} 37.6`; }
    for (let x = 1.8; x < 60; x += 4.75) tri += `M${r1(x)} 24.4v3.6M${r1(x + .9)} 24.4v3.6M${r1(x + 1.8)} 24.4v3.6`;
    return `<path d="M30 3.4L62 20.6V22H-2v-1.4z" fill="${L}" stroke="${G}" stroke-width=".9"/><path d="M30 6.8L53.4 19.6H6.6z" fill="#000" opacity=".28"/><circle cx="30" cy="15.2" r="2.9" fill="${G}"/><circle cx="30" cy="15.2" r="1.5" fill="${L}"/><path d="M30 .4l1.6 3h-3.2z" fill="${G}"/>`
      + `<path d="M0 22h60v8H0z" fill="${L}"/><path d="M0 23.2h60M0 29.4h60" stroke="${G}" stroke-width=".8"/><path d="${tri}" stroke="${G}" stroke-width=".55" opacity=".9"/><path d="M0 30h60v43H0z" fill="#000" opacity=".22"/>`
      + `<path d="${cap}" fill="${L}"/><path d="${cap}" fill="none" stroke="${G}" stroke-width=".4" opacity=".75"/><path d="${fl}" stroke="#000" stroke-width=".45" opacity=".3"/>`
      + `<path d="M0 73h60v3.6H0zM0 76.6h60v3.6H0zM0 80.2h60V84H0z" fill="${L}"/><path d="M0 73h60M0 76.6h60M0 80.2h60" stroke="${G}" stroke-width=".7" opacity=".85"/>`;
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
  if (e === 'dolphin') return `<path d="M20.4 45.6C20.6 38.6 25 33.8 31 33.8c4 0 7 2.2 8.2 5.6l3 1.6c.6.4.4 1.2-.4 1.2l-3 0c-2 1-4.4 1-6.4.2-3 1-5.2 3.2-6 6.2l2.6 2.6c.4.6 0 1.2-.8 1.2-2 0-3.6-.8-4.6-2.2-1.6.6-3.4.4-5-.8-.6-.6-.4-1.2.4-1.4zM29.4 34.2C29 32 30 30.4 32.4 29.6c.2 2 .8 3.4 2 4.8z" fill="${G}"/><circle cx="36.6" cy="38.8" r=".8" fill="${B}"/><path d="M26 47.4C27 43.8 29.6 41.4 33 40.8" stroke="${B}" stroke-width=".7" fill="none"/>`;
  if (e === 'trident') return `<path d="M29.2 53V42.6H25C22.4 42.6 21.2 41 21.4 38.4L21.6 36 20 36.4 22.6 31.4 24.8 36.4 23.6 36.2 23.6 38.4C23.6 39.8 24.2 40.4 25.4 40.4H29V34.6L27.6 35.2 30 29.6 32.4 35.2 31 34.6V40.4H34.6C35.8 40.4 36.4 39.8 36.4 38.4L36.4 36.2 35.2 36.4 37.4 31.4 40 36.4 38.4 36 38.6 38.4C38.8 41 37.6 42.6 35 42.6H30.8V53z" fill="${G}"/><path d="M27.4 45.4h5.2v1.4h-5.2z" fill="${G}"/>`;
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
  if (e === 'olive') {
    /* the olive crown: one branch bent round, open at the top, long leaves in pairs and an olive between them */
    let d = '', o = '';
    for (let i = 0; i < 13; i++) {
      const th = (-58 + i * 24.6) * Math.PI / 180, x = 30 + 8 * Math.cos(th), y = 42.4 + 8 * Math.sin(th), t = -58 + i * 24.6 + (i < 6.5 ? -90 : 90);
      for (const s of [1, -1]) { const a = t + s * 34, z = a * Math.PI / 180, cx = r1(x + 2.3 * Math.cos(z)), cy = r1(y + 2.3 * Math.sin(z)); d += `<ellipse cx="${cx}" cy="${cy}" rx="2.4" ry=".75" transform="rotate(${r1(a)} ${cx} ${cy})"/>`; }
      if (i % 3 === 1) o += `<circle cx="${r1(x)}" cy="${r1(y)}" r="1.05"/>`;
    }
    return `<path d="M34.2 35.6A8 8 0 1 1 25.8 35.6" fill="none" stroke="${G}" stroke-width=".9" stroke-linecap="round"/><g fill="${G}">${d}${o}</g><g fill="${B}" opacity=".55">${o}</g>`;
  }
  if (e === 'sol') { let d = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b1 = a - .16, b2 = a + .16; d += `M${r1(30 + 5.6 * Math.cos(b1))} ${r1(42 + 5.6 * Math.sin(b1))}L${r1(30 + 9.6 * Math.cos(a))} ${r1(42 + 9.6 * Math.sin(a))}L${r1(30 + 5.6 * Math.cos(b2))} ${r1(42 + 5.6 * Math.sin(b2))}z`; } return `<path d="${d}" fill="${G}"/><circle cx="30" cy="42" r="4.6" fill="${G}"/>`; }
  return text('PP', 12);
}
/* the back of a nation's card (cd: its design as ppCd gives it; ini: its name, for the initials) */
function ppBackSvg(cd, ini) {
  const c = ppCd(cd, PP_CD_ALL), [B, L, G] = PP_TONES[c.t] || PP_TONES.aubergine;
  if (c.w) return ppPackBackSvg(c.w);
  return `<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="84" fill="${B}"/>${ppPattern(c.b, L, G)}`
    + `<rect x="5" y="5" width="50" height="74" rx="4" fill="none" stroke="${G}" stroke-width="1.2"/><circle cx="30" cy="42" r="13" fill="${B}" stroke="${G}" stroke-width="1.4"/>${ppEmblem(c.e, G, B, ini)}</svg>`;
}
/* ── the Shop packs' backs, each a picture of its own (60 × 84) ──
   No ids inside (many cards stand on one page), nothing a player writes. pbR: a rosette's line, pbP: a point on a circle */
const pbP = (cx, cy, r, a) => `${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`;
function pbR(cx, cy, R, r, k, ph) { const n = Math.max(40, k * 8); let d = ''; for (let i = 0; i < n; i++) { const t = i * 2 * Math.PI / n, q = R + r * Math.cos(k * t + (ph || 0)); d += (i ? 'L' : 'M') + pbP(cx, cy, q, t); } return d + 'z'; }
const pbRect = (B) => `<rect width="60" height="84" fill="${B}"/>`;
const pbFrame = (G, w) => `<rect x="3.5" y="3.5" width="53" height="77" rx="3" fill="none" stroke="${G}" stroke-width="${w || 1.1}"/><rect x="5.6" y="5.6" width="48.8" height="72.8" rx="2" fill="none" stroke="${G}" stroke-width=".4"/>`;
const pbDisc = (x, y, r) => `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const PB_ART = {
  charter() {
    let ray = '', dot = '';
    for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; ray += `M${pbP(30, 42, 22, a)}L${pbP(30, 42, 60, a - .035)}L${pbP(30, 42, 60, a + .035)}z`; }
    for (const [x, y] of [[10, 10], [50, 10], [10, 74], [50, 74]]) dot += pbR(x, y, 2.6, 1.1, 5);
    const g = '#e2bd63', w = '#f7e6b4';
    return pbRect('#131b45') + `<path d="${ray}" fill="#2a3778" opacity=".55"/>` + [0, 1.05, 2.1].map(p => `<path d="${pbR(30, 42, 19, 3.2, 14, p)}" fill="none" stroke="${g}" stroke-width=".45" opacity=".9"/>`).join('')
      + `<path d="${pbR(30, 42, 25.5, 1.6, 26)}" fill="none" stroke="${g}" stroke-width=".35" opacity=".6"/><circle cx="30" cy="42" r="13.6" fill="#0d1435" stroke="${g}" stroke-width="1"/>`
      /* the keystone at the crown of its arch */
      + `<path d="M20.5 50.5V45a9.5 9.5 0 0 1 19 0v5.5h-4.3V45a5.2 5.2 0 0 0-10.4 0v5.5z" fill="${g}"/><path d="M22 38.8l3.3 2.4M38 38.8l-3.3 2.4M20.5 45h4.3M35.2 45h4.3" stroke="#0d1435" stroke-width=".6"/><path d="M26.9 33h6.2l-1.5 8.7h-3.2z" fill="${w}"/><path d="M30 33v8.7h1.6l1.5-8.7z" fill="#c9983a"/><path d="M19.5 50.5h21" stroke="${w}" stroke-width="1"/>`
      + `<path d="${dot}" fill="${g}"/>` + pbFrame(g);
  },
  holo() {
    let mic = '', mer = '';
    for (let y = 2; y < 84; y += 2.4) { mic += `M0 ${r1(y)}`; for (let x = 0; x < 60; x += 6) mic += `q1.5 -1.6 3 0t3 0`; }
    for (const r of [3, 6.2, 9.4]) mer += `M30 32.6a${r} 9.4 0 0 0 0 18.8a${r} 9.4 0 0 0 0-18.8`;
    const bands = [['#ff9ec7', -8], ['#ffe08a', 4], ['#8ff0d0', 16], ['#8fc7ff', 28], ['#cfa4ff', 40]].map(([c, x]) => `<path d="M${x} 84l34-84h12l-34 84z" fill="${c}" opacity=".3"/>`).join('');
    return pbRect('#1f2c3a') + `<path d="${mic}" fill="none" stroke="#6f8ba6" stroke-width=".3" opacity=".7"/>` + bands
      + `<circle cx="30" cy="42" r="14.5" fill="#1a2532" stroke="#e8f2fb" stroke-width=".8"/>` + [0, 1.6].map(p => `<path d="${pbR(30, 42, 12, 1.2, 24, p)}" fill="none" stroke="#a9e9ff" stroke-width=".35"/>`).join('')
      + `<path d="${mer}M20.6 42h18.8M22 37h16M22 47h16M30 32.6v18.8" fill="none" stroke="#e8f2fb" stroke-width=".7"/><path d="M22 34l16 16h-5L22 39z" fill="#ffd1ec" opacity=".35"/>`
      + `<rect x="8" y="9" width="9" height="7" rx="1.2" fill="#e7c878"/><path d="M8 11.4h3v2.3H8M17 11.4h-3v2.3h3M11 9v7M14 9v7" stroke="#8a6a24" stroke-width=".4" fill="none"/>`
      + `<path d="M8 70.5h2M11 70.5h5M17 70.5h1M19 70.5h7M27.5 70.5h2M31 70.5h9M41.5 70.5h2M45 70.5h7M8 73.8h7M16.5 73.8h2M20 73.8h4M25.5 73.8h9M36 73.8h2M39.5 73.8h5M46 73.8h6" stroke="#dbe8f4" stroke-width="1.5" opacity=".85"/>` + pbFrame('#cfe0ef', .8);
  },
  frost() {
    let arm = '', dots = '', rime = '';
    for (let i = 0; i < 6; i++) {
      const a = i * 60;
      arm += `<g transform="rotate(${a} 30 42)"><path d="M30 42V21.5M30 35l-4.5-4.5M30 35l4.5-4.5M30 29.8l-5-5M30 29.8l5-5M30 25l-2.8-2.8M30 25l2.8-2.8M26.8 36.5L30 33.3l3.2 3.2"/></g>`;
    }
    const R = ppRand(5);
    for (let i = 0; i < 60; i++) dots += pbDisc(r1(R() * 60), r1(R() * 84), r1(.2 + R() * .5));
    for (const [x, y, s, t] of [[0, 0, 1, 1], [60, 0, -1, 1], [0, 84, 1, -1], [60, 84, -1, -1]]) for (let i = 0; i < 7; i++) { const a = (.08 + i * .235), L = 11 + (i % 3) * 4.5, ex = x + s * L * Math.cos(a), ey = y + t * L * Math.sin(a), m = .6; rime += `M${x} ${y}L${r1(ex)} ${r1(ey)}M${r1(x + (ex - x) * m)} ${r1(y + (ey - y) * m)}l${r1(s * 3)} ${r1(t * -.6)}M${r1(x + (ex - x) * m)} ${r1(y + (ey - y) * m)}l${r1(s * -.4)} ${r1(t * 3)}`; }
    return pbRect('#0e2747') + `<path d="M0 0h60v26Q30 36 0 26z" fill="#1c4470" opacity=".7"/><path d="M0 62Q30 50 60 62v22H0z" fill="#2b6592" opacity=".6"/><circle cx="30" cy="42" r="24" fill="#7fc3e6" opacity=".13"/><circle cx="30" cy="42" r="17" fill="#a8dcf4" opacity=".14"/>`
      + `<path d="${rime}" fill="none" stroke="#d9f1fb" stroke-width=".7" stroke-linecap="round" opacity=".85"/><path d="${dots}" fill="#fff" opacity=".75"/>`
      + `<g fill="none" stroke="#6db4da" stroke-width="2.6" stroke-linecap="round" opacity=".45">${arm}</g><g fill="none" stroke="#f5fcff" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${arm}</g><path d="M30 38.2l3.3 1.9v3.8L30 45.8l-3.3-1.9v-3.8z" fill="#cdeefb" stroke="#fff" stroke-width=".6"/>`
      + pbFrame('#bfe3f4', .8);
  },
  shieldwall() {
    const sh = (x, y, r, big) => `<circle cx="${x}" cy="${y + .8}" r="${r}" fill="#000" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="#b9812f"/><circle cx="${x}" cy="${y}" r="${r1(r * .9)}" fill="#e2b259"/><circle cx="${x}" cy="${y}" r="${r1(r * .8)}" fill="#8f1d1d"/><path d="M${r1(x - r * .66)} ${r1(y - r * .2)}A${r1(r * .7)} ${r1(r * .7)} 0 0 1 ${r1(x + r * .1)} ${r1(y - r * .68)}" stroke="#d96a5a" stroke-width="${r1(r * .1)}" fill="none" stroke-linecap="round"/><path d="M${x} ${r1(y - r * .55)}l${r1(r * .52)} ${r1(r * 1.02)}h${r1(-r * .26)}L${x} ${r1(y - r * .06)}l${r1(-r * .26)} ${r1(r * .53)}h${r1(-r * .26)}z" fill="${big ? '#fbeecb' : '#eccf8d'}"/>`;
    let sp = '', wall = '', key = '';
    for (let x = 4; x < 60; x += 6.5) sp += `M${x} 84V9.5M${r1(x - 1.3)} 10L${x} 4.5l1.3 5.5z`;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) wall += sh(r1(-1 + i * 11.6 + (r % 2 ? 5.8 : 0)), 18 + r * 17.2, 7.6);
    for (let x = 1; x < 60; x += 6) key += `M${x} 82.5v-5h5v3.4h-2.5v-1.5`;
    return pbRect('#3f0d0d') + `<path d="M0 0h60v20H0z" fill="#6b2416"/><path d="${sp}" stroke="#d9b06a" stroke-width=".8" fill="#e9e2d0" opacity=".9"/>` + wall
      + `<path d="M0 76h60v8H0z" fill="#1a0c08"/><path d="${key}" stroke="#e2b259" stroke-width=".8" fill="none"/>` + sh(30, 42, 17, 1) + `<circle cx="30" cy="42" r="14.9" fill="none" stroke="#f2d48c" stroke-width=".5" stroke-dasharray=".6 1.2"/>` + pbFrame('#e2b259', .9);
  },
  serpent() {
    let sc = '', bod = '', bk = '';
    for (let y = 0, r = 0; y < 90; y += 5, r++) for (let x = r % 2 ? -3.5 : 0; x < 64; x += 7) sc += `M${x} ${y}a3.5 3.8 0 0 0 7 0`;
    /* the ring: scale upon scale from the tail to the head */
    for (let i = 0; i <= 62; i++) { const t = -1.15 - i * (2 * Math.PI - .42) / 62, w = 1.1 + Math.min(1, i / 26) * 2.7, x = 30 + 17.5 * Math.cos(t), y = 42 + 21 * Math.sin(t); bod += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(w)}" ry="${r1(w * .92)}" fill="${i % 2 ? '#3c9a57' : '#57b86d'}" stroke="#0c2416" stroke-width=".35"/>`; if (i > 8 && i % 3 === 0) bk += `M${r1(30 + (17.5 + w * .9) * Math.cos(t))} ${r1(42 + (21 + w * .9) * Math.sin(t))}L${r1(30 + (17.5 + w + 1.9) * Math.cos(t + .03))} ${r1(42 + (21 + w + 1.9) * Math.sin(t + .03))}L${r1(30 + (17.5 + w * .9) * Math.cos(t + .075))} ${r1(42 + (21 + w * .9) * Math.sin(t + .075))}z`; }
    return pbRect('#0d2417') + `<path d="${sc}" fill="none" stroke="#1f4d31" stroke-width=".9"/><ellipse cx="30" cy="42" rx="17" ry="20.5" fill="#07150d" opacity=".75"/><path d="${bk}" fill="#e0b64f"/>${bod}`
      /* the head, its jaw over the tail */
      + `<g transform="translate(35.8 22.6) rotate(16)"><path d="M-3.8 3.6C-5.5-1-1-4.6 4-4.2c4 .3 7.4 2.4 9.6 4.7-2 1.3-4 1.7-6 1.5l4.2 1.7c-2.7 1.9-6 2.3-9 1.5C.8 6.3-2.5 6.3-3.8 3.6z" fill="#57b86d" stroke="#0c2416" stroke-width=".5"/><path d="M-1-3.7l-3.4-3.2 5.7 1.5zM2.5-4.1L1.2-8l4.4 3.7z" fill="#e0b64f" stroke="#0c2416" stroke-width=".3"/><circle cx="4.3" cy="-1.2" r="1.15" fill="#ffd75e"/><path d="M4.3-2.2v2" stroke="#0c2416" stroke-width=".5"/></g>`
      + `<path d="M30 30.5l6 5.5-2 11-4 6-4-6-2-11z" fill="#a3142a"/><path d="M30 30.5l6 5.5-6 2-6-2z" fill="#f0697d"/><path d="M30 38v15l-4-6-2-11z" fill="#d3304a"/><path d="M30 38l6-2-2 11-4 6z" fill="#7c0c1e"/>`
      + pbFrame('#e0b64f');
  },
  compass() {
    let rh = '', rope = '', tick = '', pts = '';
    for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; rh += `M${pbP(30, 40, 4, a)}L${pbP(30, 40, 62, a)}`; tick += `M${pbP(30, 40, i % 4 ? 18.6 : 17.8, a)}L${pbP(30, 40, 19.8, a)}`; }
    const pt = (n, R, r, c1, c2, off) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n + off, b = Math.PI / n; pts += `<path d="M30 40L${pbP(30, 40, r, a - b)}L${pbP(30, 40, R, a)}z" fill="${c1}"/><path d="M30 40L${pbP(30, 40, r, a + b)}L${pbP(30, 40, R, a)}z" fill="${c2}"/>`; } };
    pt(8, 13.5, 4.6, '#d9b45f', '#8b6420', Math.PI / 8); pt(4, 17, 5.2, '#7fb0dc', '#2f5f92', Math.PI / 4); pt(4, 22.5, 5.6, '#fffaf0', '#b3473a', 0);
    let wv = ''; for (const [y, o] of [[66, 0], [70.5, 3.5], [75, 0]]) { wv += `M${-7 + o} ${y}`; for (let x = 0; x < 10; x++) wv += 'q1.75-3.6 3.5 0t3.5 0'; }
    for (let i = 0; i < 100; i++) { const L = 260 * i / 100, w = 51, h = 75; let x, y, a; const q = L % (2 * (w + h)); if (q < w) { x = 4.5 + q; y = 4.5; a = 0; } else if (q < w + h) { x = 55.5; y = 4.5 + q - w; a = 90; } else if (q < 2 * w + h) { x = 55.5 - (q - w - h); y = 79.5; a = 180; } else { x = 4.5; y = 79.5 - (q - 2 * w - h); a = 270; } rope += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="1.7" ry=".85" transform="rotate(${a + 38} ${r1(x)} ${r1(y)})"/>`; }
    return pbRect('#0f2d4d') + `<path d="${rh}" stroke="#5f8fb8" stroke-width=".35" opacity=".7"/><path d="M0 62h60v22H0z" fill="#0b2038" opacity=".6"/><path d="${wv}" fill="none" stroke="#9cc6e6" stroke-width=".9" stroke-linecap="round"/>`
      + `<circle cx="30" cy="40" r="20.3" fill="#123a61" stroke="#d9b45f" stroke-width=".9"/><circle cx="30" cy="40" r="17.3" fill="none" stroke="#d9b45f" stroke-width=".35"/><path d="${tick}" stroke="#f3e3b8" stroke-width=".6"/>${pts}<circle cx="30" cy="40" r="2.5" fill="#d9b45f" stroke="#0f2d4d" stroke-width=".5"/>`
      + `<path d="M30 12.2c1 1.5 2.5 1.7 2.5 3.2 0 1-1 1.5-1.7.9l.3 1.7h-2.2l.3-1.7c-.7.6-1.7.1-1.7-.9 0-1.5 1.5-1.7 2.5-3.2z" fill="#f3e3b8"/><g fill="#d8bd86" stroke="#7b5b2a" stroke-width=".3">${rope}</g>`;
  },
  kente() {
    const C = { g: '#e3a91f', r: '#b3261e', n: '#17713f', k: '#1a1410', b: '#1d4f93', w: '#f6e7c1' };
    let out = '';
    const plain = (x, y, a, b) => { let s = `<path d="M${x} ${y}h12v12h-12z" fill="${C[a]}"/>`; for (let i = 0; i < 4; i++) s += `<path d="M${x} ${y + 1 + i * 3}h12v1.3h-12z" fill="${C[b]}"/>`; return s; };
    const step = (x, y, a, b, c) => `<path d="M${x} ${y}h12v12h-12z" fill="${C[a]}"/><path d="M${x + 6} ${y + .6}h1.6v1.8h1.6v1.8h1.6v3.6h-1.6v1.8h-1.6v1.8H${x + 4.4}v-1.8h-1.6v-1.8h-1.6v-3.6h1.6v-1.8h1.6v-1.8z" fill="${C[b]}"/><path d="M${x + 4.4} ${y + 4.2}h3.2v3.6h-3.2z" fill="${C[c]}"/>`;
    const zig = (x, y, a, b, c) => `<path d="M${x} ${y}h12v12h-12z" fill="${C[a]}"/><path d="M${x} ${y + 4}l3-3 3 3 3-3 3 3v2l-3-3-3 3-3-3-3 3z" fill="${C[b]}"/><path d="M${x} ${y + 9}l3-3 3 3 3-3 3 3v2l-3-3-3 3-3-3-3 3z" fill="${C[c]}"/>`;
    const chk = (x, y, a, b) => { let d = ''; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) if ((i + k) % 2) d += `M${x + i * 2} ${y + k * 2}h2v2h-2z`; return `<path d="M${x} ${y}h12v12h-12z" fill="${C[a]}"/><path d="${d}" fill="${C[b]}"/>`; };
    for (let c = 0; c < 5; c++) for (let r = 0; r < 7; r++) {
      const x = c * 12, y = r * 12, k = (r + (c % 2 ? 3 : 0) + c) % 6;
      out += k === 0 ? step(x, y, 'k', 'g', 'r') : k === 1 ? plain(x, y, 'r', 'g') : k === 2 ? zig(x, y, 'n', 'g', 'w') : k === 3 ? chk(x, y, 'k', 'g') : k === 4 ? plain(x, y, 'n', 'k') : step(x, y, 'g', 'r', 'n');
    }
    let weave = ''; for (let y = 0; y < 84; y += 1.5) weave += `M0 ${y}h60`;
    return out + `<path d="${weave}" stroke="#000" stroke-width=".35" opacity=".16"/><path d="M12 0v84M24 0v84M36 0v84M48 0v84" stroke="#120c08" stroke-width=".9"/>`
      + `<circle cx="30" cy="42" r="14" fill="#1a1410" stroke="#e3a91f" stroke-width="1.4"/>` + [11, 8, 5].map((r, i) => `<circle cx="30" cy="42" r="${r}" fill="none" stroke="${i === 1 ? '#f6e7c1' : '#e3a91f'}" stroke-width="1.5"/>`).join('') + '<circle cx="30" cy="42" r="2" fill="#e3a91f"/>';
  },
  longcount() {
    let gl = '', st = '';
    /* twenty places round the ring, each a number in bars and dots */
    for (let i = 0; i < 12; i++) { const a = i * 30, n = i + 1, bars = Math.floor(n / 5), dots = n % 5; let g = ''; for (let b = 0; b < bars; b++) g += `<path d="M27.2 ${r1(20.9 + b * 1.9)}h5.6v1.2h-5.6z"/>`; for (let d = 0; d < dots; d++) g += `<circle cx="${r1(30 + (d - (dots - 1) / 2) * 1.65)}" cy="19.4" r=".68"/>`; gl += `<g transform="rotate(${a} 30 42)">${g}</g>`; }
    for (const [x, y, s, t] of [[6.5, 6.5, 1, 1], [53.5, 6.5, -1, 1], [6.5, 77.5, 1, -1], [53.5, 77.5, -1, -1]]) st += `<path transform="translate(${x} ${y}) scale(${s} ${t})" d="M0 0h13v3h-3v3H7v3H4v3H0zM2 2v5.5h2V4h3.5V2z" fill-rule="evenodd"/>`;
    let ray = ''; for (let i = 0; i < 12; i++) { const a = (i * 30 + 15) * Math.PI / 180; ray += `M${pbP(30, 42, 25.6, a - .1)}L${pbP(30, 42, 29.5, a)}L${pbP(30, 42, 25.6, a + .1)}z`; }
    return pbRect('#0b3029') + `<path d="M0 0h60v84H0z" fill="#125246" opacity=".45"/><g fill="#d9a441">${st}</g><g transform="translate(3 4.2) scale(.9)"><path d="${ray}" fill="#d9a441"/><circle cx="30" cy="42" r="25.2" fill="#cbbd97"/><circle cx="30" cy="42" r="25.2" fill="none" stroke="#6d5d3a" stroke-width=".8"/><circle cx="30" cy="42" r="17" fill="#177a63" stroke="#6d5d3a" stroke-width=".8"/><circle cx="30" cy="42" r="15.3" fill="none" stroke="#8fe0c4" stroke-width=".5"/><g fill="#7d2b1b">${gl}</g>`
      /* the day's face, in the manner of a carved glyph: headband, eyes, nose, teeth and ear spools */
      + `<path d="M20.5 38a4 4 0 0 1 4-4h11a4 4 0 0 1 4 4v8.5a6 6 0 0 1-6 6h-7a6 6 0 0 1-6-6z" fill="#e8ddbd" stroke="#0b3029" stroke-width=".8"/><path d="M20.5 37.8h19v-1.3a3.5 3.5 0 0 0-3.5-3.5H24a3.5 3.5 0 0 0-3.5 3.5z" fill="#d9a441" stroke="#0b3029" stroke-width=".6"/><circle cx="30" cy="35.3" r="1.3" fill="#177a63"/><circle cx="25" cy="35.5" r=".8" fill="#177a63"/><circle cx="35" cy="35.5" r=".8" fill="#177a63"/><path d="M23 40.3h4.6v2.6h-3a1.6 1.6 0 0 1-1.6-1.6zM32.4 40.3H37v1a1.6 1.6 0 0 1-1.6 1.6h-3z" fill="#0b3029"/><circle cx="26.4" cy="41.5" r=".7" fill="#8fe0c4"/><circle cx="33.6" cy="41.5" r=".7" fill="#8fe0c4"/><path d="M29 39.5h2l.9 5.8h-3.8z" fill="#c9b684" stroke="#0b3029" stroke-width=".5"/><path d="M26 47.3h8v2.9h-2v-1.5h-4v1.5h-2z" fill="#7d2b1b"/><circle cx="18.8" cy="43.5" r="2.2" fill="#8fe0c4" stroke="#0b3029" stroke-width=".7"/><circle cx="41.2" cy="43.5" r="2.2" fill="#8fe0c4" stroke="#0b3029" stroke-width=".7"/></g>`
      + pbFrame('#d9a441', .8);
  },
  aquila() {
    let lv = '', flu = '';
    for (let i = 0; i < 13; i++) { const th = 104 + i * 11.6, t = th * Math.PI / 180, x = 30 + 19 * Math.cos(t), y = 41 + 19 * Math.sin(t), a = th + 66; for (const m of [1, -1]) for (const q of [0, 34]) lv += `<ellipse cx="${r1(30 + m * (x - 30))}" cy="${r1(y)}" rx="3.5" ry="1.25" transform="rotate(${r1(m * (a + q * (i % 2 ? 1 : -1) * .6))} ${r1(30 + m * (x - 30))} ${r1(y)})"/>`; }
    for (const x of [2, 4.4, 53.2, 55.6]) flu += `M${x} 8v68M${r1(x + 1.2)} 8v68`;
    /* a wing: feathers fanned from the shoulder, longest at the tip */
    let wing = ''; for (let i = 0; i < 7; i++) { const a = -62 + i * 15, L = 13.6 - i * 1.15; wing += `<path transform="translate(32 38) rotate(${a})" d="M0-1.3Q${r1(L * .6)} -2 ${r1(L)} 0Q${r1(L * .6)} 1.6 0 1.3z"/>`; }
    return pbRect('#3d0d2e') + `<path d="M0 0h60v84H0z" fill="#66154c" opacity=".35"/><path d="M0 8h7v68H0zM53 8h7v68h-7z" fill="#e9e1d2"/><path d="${flu}" stroke="#b5a98f" stroke-width=".5"/><path d="M0 4h8.5v4H0zM51.5 4H60v4h-8.5zM0 76h8.5v4H0zM51.5 76H60v4h-8.5z" fill="#fbf5e8"/><path d="M0 0h60v4H0zM0 80h60v4H0z" fill="#d6aa4a"/>`
      + `<g fill="#d6aa4a" stroke="#6d4a12" stroke-width=".25">${lv}</g><path d="M27.5 61q2.5-1.8 5 0l1.8 4-4.3-2-4.3 2z" fill="#b3261e"/>`
      + `<g fill="#f0cf74" stroke="#6d4a12" stroke-width=".4">${wing}<g transform="translate(60) scale(-1 1)">${wing}</g><path d="M27.3 36.5c.3-3 1.4-5.2 3-5.8 1.2-.4 2.7 0 3.7 1.3l-2 .8c.6 1.3.8 2.5.8 3.7l1.2 6.5-2.6 3.3 1.3 4.5-2.7-1.5-2.7 1.5 1.3-4.5-2.6-3.3z"/></g><circle cx="31.2" cy="32.4" r=".5" fill="#3d0d2e"/>`
      + `<path d="M22.5 51.5h15v5h-15z" fill="#b3261e" stroke="#f0cf74" stroke-width=".6"/><text x="30" y="55.5" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="4.4" letter-spacing=".8" fill="#fbeecb">SPQ</text>`;
  },
  delft() {
    const b = '#234f94', l = '#5f86c2';
    let cor = '', crk = '', sail = '', tu = '';
    /* the ox-head corners of a Dutch tile, meeting where four tiles meet */
    for (const [x, y] of [[0, 0], [60, 0], [0, 84], [60, 84], [0, 42], [60, 42], [30, 0], [30, 84]]) cor += `<g transform="translate(${x} ${y})"><path d="M0-6.5C2-4 4-2 6.5 0 4 2 2 4 0 6.5-2 4-4 2-6.5 0-4-2-2-4 0-6.5z" fill="${b}"/><circle r="2" fill="#f8fafd"/><circle r=".9" fill="${b}"/><path d="M5-5c1.5 0 2.5 1 2.5 2.5M-5-5C-6.5-5-7.5-4-7.5-2.5M5 5c1.5 0 2.5-1 2.5-2.5M-5 5c-1.5 0-2.5-1-2.5-2.5" fill="none" stroke="${b}" stroke-width=".7"/></g>`;
    const R = ppRand(23); for (let i = 0; i < 16; i++) { const x = R() * 60, y = R() * 84; crk += `M${r1(x)} ${r1(y)}l${r1(R() * 6 - 3)} ${r1(R() * 5)}l${r1(R() * 5 - 2)} ${r1(R() * 5)}`; }
    for (let i = 0; i < 4; i++) sail += `<g transform="rotate(${i * 90 + 32} 30 33)"><path d="M30 33V17.5" stroke="${b}" stroke-width=".9"/><path d="M30.3 31V18.5h4V31z" fill="#dfe8f6" stroke="${b}" stroke-width=".5"/><path d="M30.3 21.6h4M30.3 24.7h4M30.3 27.8h4M32.3 18.5V31" stroke="${l}" stroke-width=".35"/></g>`;
    for (const [x, y, s] of [[13, 63, 1], [20, 66, .8], [44, 65, 1], [50.5, 62, .8]]) tu += `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 2v6M0 7C-3 6-3.5 3.5-3.5 2.5M0 7c3-1 3.5-3.5 3.5-4.5" fill="none" stroke="${b}" stroke-width=".7"/><path d="M-2.6-3.2L-1.3-1.5 0-4l1.3 2.5 1.3-1.7C3.4.2 2 2.5 0 2.5S-3.4.2-2.6-3.2z" fill="${l}" stroke="${b}" stroke-width=".5"/></g>`;
    return pbRect('#f3f6fb') + `<path d="${crk}" fill="none" stroke="#b9c8df" stroke-width=".3"/><path d="M30 0v84M0 42h60" stroke="#d5dfee" stroke-width=".5"/>${cor}<circle cx="30" cy="42" r="25.5" fill="#f8fafd" stroke="${b}" stroke-width=".9"/><circle cx="30" cy="42" r="23.8" fill="none" stroke="${l}" stroke-width=".4"/>`
      + `<path d="M8 53q6-2 11 0t11 0 11 0 11 0c-3 8-11 13.5-22 13.5S11 61 8 53z" fill="#c9d8ef"/><path d="M10 56q5-1.5 10 0t10 0 10 0 10 0M13 59.5q4.5-1.5 9 0t9 0 9 0 6 0" fill="none" stroke="${l}" stroke-width=".5"/><path d="M10 30c2-2.5 5-2 6 0 2-1 4 0 4 1.5H9zM42 25c1.5-2 4-1.6 5 0 1.7-.6 3 0 3 1.5H41z" fill="#dfe8f6" stroke="${l}" stroke-width=".4"/>`
      + `<path d="M26 34.5h8l3 19H23z" fill="#fff" stroke="${b}" stroke-width=".8"/><path d="M30 34.5h4l3 19h-6z" fill="${l}" opacity=".45"/><path d="M25.2 34.7q4.8-6.4 9.6 0z" fill="${b}"/><path d="M23.7 46h12.6v1.5H23.5z" fill="${b}"/><path d="M28.4 53.5v-3.8a1.6 1.6 0 0 1 3.2 0v3.8z" fill="${b}"/><path d="M28.8 39h2.4v2.8h-2.4z" fill="${b}"/>${sail}<circle cx="30" cy="33" r="1.3" fill="${b}"/>${tu}`;
  },
  terra() {
    const ink = '#4b3318', sea = '#a9bfa9';
    let hach = '', mt = '', rh = '', tr = '';
    for (let i = 0; i < 16; i++) rh += `M44 63L${pbP(44, 63, 90, i * Math.PI / 8)}`;
    for (const [x, y, s] of [[22, 27, 1], [27, 24, 1.2], [33, 26, 1], [38, 30, .8], [18, 32, .8]]) mt += `<path d="M${r1(x - 3.6 * s)} ${r1(y + 3 * s)}L${x} ${r1(y - 3.2 * s)}L${r1(x + 3.6 * s)} ${r1(y + 3 * s)}" fill="#e7d3a2" stroke="${ink}" stroke-width=".6"/><path d="M${x} ${r1(y - 3.2 * s)}l${r1(1.2 * s)} ${r1(3 * s)} ${r1(-.6 * s)} ${r1(.9 * s)} ${r1(1.3 * s)} ${r1(2.3 * s)}h${r1(1.7 * s)}z" fill="${ink}" opacity=".55"/>`;
    for (const [x, y] of [[20, 39], [23, 41], [26, 39.5], [29, 42], [33, 37], [36, 39]]) tr += `<path d="M${x} ${y}v1.6" stroke="${ink}" stroke-width=".5"/><path d="M${x} ${y - 3}l1.6 3.2h-3.2z" fill="#6f7f45" stroke="${ink}" stroke-width=".3"/>`;
    const land = 'M12 20c4-7 11-9 18-8 8 1 13 4 15 10 2 5-1 8 1 12 2 5-4 8-8 11-5 4-8 9-14 8-6 0-6-7-9-11-4-6-6-14-3-22z';
    for (const w of [4.2, 2.8, 1.4]) hach += `<path d="${land}" fill="none" stroke="#5f7f74" stroke-width="${w}" opacity=".25"/>`;
    return pbRect('#e4d2a3') + `<path d="M6 6h48v72H6z" fill="${sea}"/><path d="${rh}" stroke="#6b5a34" stroke-width=".25" opacity=".55"/>${hach}<path d="${land}" fill="#efdfb4" stroke="${ink}" stroke-width=".8"/><path d="M31 46c-1-4 2-6 0-10-1.5-3-5-3.5-6-7" fill="none" stroke="#5f7f74" stroke-width=".9"/>${mt}${tr}`
      + `<path d="M22 51l3 4 4 .5 3 4 5 .5" fill="none" stroke="#a3261b" stroke-width=".9" stroke-dasharray="1.6 1.2"/><path d="M36.4 58.5l3 3M39.4 58.5l-3 3" stroke="#a3261b" stroke-width="1"/>`
      /* the sea-serpent, in three humps */
      + `<path d="M10 67.5c0-4 5-4 5 0M17 67.5c0-3.4 4.6-3.4 4.6 0M23.5 67.5c0-2.6 3.6-2.6 3.6 0" fill="none" stroke="#2f6b4a" stroke-width="1.9"/><path d="M10 67.5c-.5-3-3.2-3.6-2.7-6.3.3-1.5 2.3-1.7 3.3-.6l-1.5 1.2 1.7.5" fill="none" stroke="#2f6b4a" stroke-width="1.3"/><path d="M8.5 68.5q2.5 1.6 5 0t5 0 5 0 5 0" fill="none" stroke="${ink}" stroke-width=".5"/>`
      + `<circle cx="44" cy="63" r="6.5" fill="#efdfb4" stroke="${ink}" stroke-width=".6"/><path d="M44 54.5l1.7 6.8 6.8 1.7-6.8 1.7L44 71.5l-1.7-6.8-6.8-1.7 6.8-1.7z" fill="${ink}"/><path d="M44 54.5V63l-1.7-1.7z" fill="#a3261b"/><path d="M44 63h8.5l-6.8 1.7zM44 63v8.5l1.7-6.8zM44 63h-8.5l6.8-1.7z" fill="#d9c08a"/>`
      + `<path d="M11 71.3h27.5l1.8 2.7-1.8 2.7H11l1.3-2.7z" fill="#f6e9c4" stroke="${ink}" stroke-width=".5"/><text x="25.6" y="75" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="2.9" fill="${ink}">Terra Incognita</text>`
      + `<rect x="3.2" y="3.2" width="53.6" height="77.6" fill="none" stroke="${ink}" stroke-width=".6"/><path d="M4.6 4.6h50.8v74.8H4.6z" fill="none" stroke="${ink}" stroke-width="1.6" stroke-dasharray="4 4"/><path d="M6 6h48v72H6z" fill="none" stroke="${ink}" stroke-width=".6"/>`;
  },
  rosette() {
    const g = '#1f5a3e', o = '#a77b22';
    let ln = ''; for (let y = 1; y < 84; y += 2) { ln += `M0 ${y}`; for (let x = 0; x < 60; x += 10) ln += `q2.5-1.9 5 0t5 0`; }
    const rose = (x, y, R, r, k, c, w) => [0, .8, 1.6, 2.4].map(p => `<path d="${pbR(x, y, R, r, k, p)}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('');
    return pbRect('#e3ecdc') + `<path d="${ln}" fill="none" stroke="#a9c4ab" stroke-width=".35"/><path d="M0 0h60v13H0zM0 71h60v13H0z" fill="${g}"/>` + rose(30, 42, 21, 5, 9, g, .32) + rose(30, 42, 14, 4.5, 12, o, .32) + rose(30, 42, 25.5, 1.4, 30, g, .28)
      + `<circle cx="30" cy="42" r="9.5" fill="${g}" stroke="#e7cf87" stroke-width=".9"/>` + rose(30, 42, 7, 1.3, 14, '#cfe3c8', .25) + `<text x="30" y="45.7" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="10.5" fill="#f3e2ab">C</text>`
      + [[10, 6.5], [50, 6.5], [10, 77.5], [50, 77.5]].map(([x, y]) => rose(x, y, 3.4, 1.2, 8, '#cfe3c8', .3)).join('') + `<g font-family="Georgia,serif" font-weight="700" font-size="5.2" fill="#f3e2ab" text-anchor="middle"><text x="30" y="8.8">100</text><text x="30" y="79.3">100</text></g>`
      + `<path d="M3 13h54M3 71h54" stroke="#e7cf87" stroke-width=".6"/><rect x="2" y="2" width="56" height="80" rx="1.5" fill="none" stroke="#e7cf87" stroke-width=".7"/>`;
  },
  letter() {
    let edge = ''; for (let i = -4; i < 40; i++) edge += `<path d="M${i * 7} 0h3.5l-3.5 5h-3.5zM${i * 7} 79h3.5l-3.5 5h-3.5z" fill="${i % 2 ? '#b5262f' : '#27508f'}"/><path d="M0 ${i * 7}l5-3.5v3.5l-5 3.5zM55 ${i * 7}l5-3.5v3.5l-5 3.5z" fill="${i % 2 ? '#b5262f' : '#27508f'}"/>`;
    return pbRect('#f4ecd9') + edge + `<path d="M5 5h50v74H5z" fill="#f8f2e3"/><path d="M5 79L27 44h6l22 35z" fill="#efe4cb"/><path d="M5 5v74l24-37zM55 5v74L31 42z" fill="#f3ead5"/><path d="M5 79l22.5-35.5M55 79L32.5 43.5" stroke="#cdbb93" stroke-width=".6"/><path d="M5 5h50L33 43q-3 4-6 0z" fill="#000" opacity=".1"/><path d="M5 5h50L33 41.5q-3 4-6 0z" fill="#fbf6ea" stroke="#cdbb93" stroke-width=".7"/>`
      + `<g fill="none" stroke="#43587d" stroke-width=".6" opacity=".7"><circle cx="17" cy="66" r="6.5"/><circle cx="17" cy="66" r="4.6"/><path d="M24.5 62.5q2-1.5 4 0t4 0M24.5 65.5q2-1.5 4 0t4 0M24.5 68.5q2-1.5 4 0t4 0"/></g><text x="17" y="67.3" text-anchor="middle" font-family="Georgia,serif" font-size="3.4" font-weight="700" fill="#43587d" opacity=".8">XXII</text>`
      + `<path d="M24.8 50l-4.5 13 4.2-1.3 2.3 3.6L30 53zM35.2 50l4.5 13-4.2-1.3-2.3 3.6L30 53z" fill="#1f3f77"/><path d="M30 31.3c2.6-1.2 4.9.5 6.8 2.2 2.6.6 4.3 2.7 3.9 5.3 1.3 2.4 1 5-1.2 6.5-.6 2.7-2.7 4.3-5.3 4-2 1.9-4.6 2-6.5.2-2.7.2-4.7-1.4-5.2-4-2.1-1.5-2.8-3.9-1.7-6.2-.3-2.7 1.2-4.8 3.8-5.3 1.4-1.7 3.2-3 5.4-2.7z" fill="#a31f28"/><circle cx="30.2" cy="41" r="7" fill="#8a141d"/><circle cx="30.2" cy="41" r="6.4" fill="none" stroke="#d5545b" stroke-width=".5"/><path d="M23.5 36.5c1-2 2.9-3.3 5-3.6" stroke="#e58a8e" stroke-width=".9" fill="none" stroke-linecap="round"/>`
      + `<path d="M26 44.7v-5.4l1.9 1.5 2.3-3.2 2.3 3.2 1.9-1.5v5.4z" fill="#e07a7f"/><path d="M26 45.6h8.4" stroke="#e07a7f" stroke-width=".8"/>`;
  },
  barcode() {
    const W = [1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 2, 3, 1]; let x = 13, bar = '', bg = '';
    for (let i = 0; i < W.length; i++) { const w = W[i] * .95; if (i % 2 === 0) bar += `M${r1(x)} 33h${r1(w)}v15h${r1(-w)}z`; x += w + .38; }
    for (let i = 0; i < 26; i++) bg += `M${r1(i * 2.35)} 0h${[.5, 1.1, .4, .8][i % 4]}v84h-${[.5, 1.1, .4, .8][i % 4]}z`;
    const star = Array.from({ length: 24 }, (_, i) => pbP(43.5, 21.5, i % 2 ? 7.6 : 9.4, i * Math.PI / 12)).join('L');
    return pbRect('#0b0b0c') + `<path d="${bg}" fill="#1c1b19"/><path d="M-6 74L66 58v9L-6 83z" fill="#d8ae48"/><text transform="translate(31 73.4) rotate(-12.5)" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-weight="700" font-size="5" letter-spacing="1" fill="#0b0b0c">SALE · SALE</text>`
      + `<path d="M30 13c-5 1.5-6 6-1.5 9.5" fill="none" stroke="#d8ae48" stroke-width=".8"/><path d="M30 20.5l11.5 6.5v27.5a1.8 1.8 0 0 1-1.8 1.8H20.3a1.8 1.8 0 0 1-1.8-1.8V27z" transform="translate(-6.6 0) scale(1.22 1)" fill="#000" opacity=".5"/><path d="M30 19L49 27v28a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V27z" fill="#f5e9c8"/><circle cx="30" cy="24.3" r="1.7" fill="#0b0b0c" stroke="#d8ae48" stroke-width=".9"/><path d="${bar}" fill="#0b0b0c"/><text x="30" y="53.3" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-weight="600" font-size="4.3" letter-spacing=".7" fill="#0b0b0c">30·11·2026</text>`
      + `<path d="M${star}z" fill="#b3261e"/><text x="43.5" y="23.3" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="5" fill="#fff">SOLD</text>` + pbFrame('#d8ae48', .9);
  },
  hearts() {
    const h = (x, y, s) => `M${r1(x)} ${r1(y + s * .95)}C${r1(x - s * 1.5)} ${r1(y)} ${r1(x - s * .95)} ${r1(y - s * .95)} ${r1(x)} ${r1(y - s * .3)}C${r1(x + s * .95)} ${r1(y - s * .95)} ${r1(x + s * 1.5)} ${r1(y)} ${r1(x)} ${r1(y + s * .95)}z`;
    let sm = '', lace = '', hole = '';
    for (let r = 0, y = 5; y < 84; y += 7.4, r++) for (let x = r % 2 ? 6 : 1.5; x < 62; x += 9) sm += h(x, y, 1.7);
    /* the lace: scallops along a heart's edge, each pierced */
    const at = (t, k) => { const x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return [30 + x * k, 41 - y * k]; };
    let len = 0, prev = at(0, 1.22); const N = 900, step = 4.05; for (let i = 0; i <= N; i++) { const p = at(i * 2 * Math.PI / N, 1.22); len += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; if (len >= step || i === 0) { len = 0; lace += pbDisc(p[0], p[1], 2.7); hole += pbDisc(p[0], p[1], .95); } }
    const big = k => { let d = ''; for (let i = 0; i <= 60; i++) { const p = at(i * Math.PI / 30, k); d += (i ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1]); } return d + 'z'; };
    return pbRect('#7c1236') + `<path d="${sm}" fill="#a32552"/><path d="${lace}${big(1.22)}" fill="#fff3f5"/><path d="${hole}" fill="#7c1236"/><path d="${big(1.1)}" fill="none" stroke="#e79ab0" stroke-width=".5" stroke-dasharray=".9 1.1"/><path d="${big(.98)}" fill="#d12e5c"/><path d="${big(.8)}" fill="#e4557d"/><path d="M19 33.5c.6-4 3.4-6.2 6.5-6" fill="none" stroke="#ffd3dd" stroke-width="1.5" stroke-linecap="round"/>`
      /* the arrow through it */
      + `<path d="M8 57L52 28" stroke="#f6d684" stroke-width="1.1"/><path d="M52 28l-1.8 5.2-3.3-5z" fill="#f6d684"/><path d="M8 57l.6-4.3 3.3-2.2-.6 4.3zM8 57l4.2 1.1 3.3-2.2-4.2-1.1z" fill="#fff3f5"/>` + pbFrame('#f6d684', .8);
  }
};
/* the Saga Pack's back: a raven for either end of the card, a plait round it. pbBlade: a feather along a cubic, w wide
   (the bird of game/parts/js/2026-12-23-saga-pack.js, with fewer points: it stands 30 units tall here); pbPlait: two
   strands of half a turn each, cut short where one passes under the other */
function pbBlade(p, w, tip, n) {
  const A = [], B = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n, v = 1 - u, b = i => v * v * v * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u * u * u * p[3][i], e = i => 3 * v * v * (p[1][i] - p[0][i]) + 6 * v * u * (p[2][i] - p[1][i]) + 3 * u * u * (p[3][i] - p[2][i]);
    const m = Math.hypot(e(0), e(1)) || 1, h = w / 2 * Math.min(1, .55 + u * 1.1) * Math.min(1, Math.sqrt(v / tip)), x = -e(1) / m * h, y = e(0) / m * h;
    A.push(r1(b(0) + x) + ' ' + r1(b(1) + y)); B.unshift(r1(b(0) - x) + ' ' + r1(b(1) - y));
  }
  return 'M' + A.concat(B).join('L') + 'z';
}
function pbPlait(len, at) {
  let d = ''; const N = Math.round(len / 4), s = len / N, r = v => Math.round(v * 100) / 100;
  for (let i = 0; i < N; i++) for (const k of [1, -1]) {
    /* the arch from crossing i to crossing i + 1; strand k is over at every other one */
    let p = [[i * s, 0], [i * s + s * .36, 1.75 * k], [i * s + s * .64, 1.75 * k], [(i + 1) * s, 0]];
    const cut = (q, t) => { const m = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], a = m(q[0], q[1]), b = m(q[1], q[2]), c = m(q[2], q[3]), e = m(a, b), f = m(b, c), g = m(e, f); return [[q[0], a, e, g], [g, f, c, q[3]]]; };
    if ((i % 2 === 0) === (k > 0)) p = cut(p, .2)[1]; else p = cut(p, .8)[0];
    d += p.map((q, j) => (j === 0 ? 'M' : j === 1 ? 'C' : ' ') + r(q[0]) + ' ' + r(q[1])).join('');
  }
  return `<path d="${d}" transform="${at}"/>`;
}
PB_ART.ravens = () => {
  const G = '#e2b659', D = '#0c1a26', W = '#f0e3c4', o = `stroke="${D}" stroke-width="1.7" stroke-linejoin="round"`, line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c || D}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const curl = (x, y, r, k, n) => { let s = ''; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 3.4, q = r * (1 - i / n * .895); s += (i ? 'L' : 'M') + r1(x + k * q * Math.cos(a - .6)) + ' ' + r1(y + q * Math.sin(a - .6)); } return s; };
  const feathers = [[[62, 78], [73, 85], [85, 93], [98, 99], 10.5], [[60, 82], [69, 91], [80, 100], [92, 108], 10.5], [[56, 86], [62, 96], [70, 105], [80, 114], 10.5], [[60, 71], [72, 70], [86, 69], [101, 70], 9], [[61, 67], [73, 61], [89, 55], [106, 53], 11],
    [[60, 63], [71, 52], [87, 42], [105, 36], 12], [[58, 61], [65, 46], [79, 30], [98, 20], 13], [[55, 60], [57, 42], [67, 21], [86, 8], 13], [[53, 60], [50, 40], [55, 19], [70, 1], 12.5]].map(p => pbBlade(p, p[4], .3, 8)).join('');
  const bird = line('M50 90C49 97 47 101 45 105C41 105 37 107 34.5 111M45 105C44 108 43.5 110 44 113.5M45 105C49 105 52 107 53.5 110.5M61 91C61.5 97 61 100 60 104C56 104.5 53.5 107.5 52.5 111.5M60 104C60 107.5 60.5 110 61.5 113.5M60 104C64 104 67 106 69 109.5', 3.8, W)
    + `<g fill="${W}" ${o}>` + feathers.split(/(?=M)/).map(d => `<path d="${d}"/>`).join('') + '<path d="M7 44.5C7.5 37 13 31 21.5 28.5C25 27.4 26.5 25.5 28.5 22.5C32.5 16.5 40 14 47 17C54.5 20.5 57.5 29.5 58.5 39C60 49 66 58 71 68C76 78 74 88 65.5 92C54 97 40 92.5 34 81C28 69 30.5 57 32.5 50C33.5 46.5 32 43.5 28.5 42.2C22 40.2 15.5 39.6 11.5 41.2C9.8 42 8.8 43.4 7 44.5z"/><circle cx="54.5" cy="62" r="12.2"/><circle cx="39.5" cy="27" r="4.7"/></g>'
    + line('M53.5 48C53.5 34 58.5 19 67.5 6.5M60 47C64 34 72 22 83 11.5M66 50C73 40 83 30.5 94 23.5M69 56C78 48 89 42 100.5 38.5M70 63C80 58.5 91 55.5 101.5 54.3M70 70.5C78 69.8 88 69.5 96.5 70M66 81.5C76 86 85 91.5 93 96M63 86C71 92 79 99 86 104.5M59.5 90C65 97 70 103 75 109', .9)
    + line(curl(54.5, 62, 8.6, 1, 22) + curl(56, 82.5, 6.2, -1, 18), 1.9) + line('M9.5 42.8C16 37.2 23 35.6 30.5 36.2C30.7 32 28 29 24 27.6M31.5 49.5C38 53 46 51 52 44.5M33 45C39 48 46 46 51.5 39.5M32.5 60C31 68 33 76 38 82M37.5 62.5C36.5 69 38 75 42 80', 1.4) + `<path d="${pbDisc(39.2, 27, 2.1)}" fill="${D}"/>`;
  const half = `<g transform="translate(29.5 24.8) scale(.272) translate(-51 -58)">${bird}</g>` + line('M8.5 33.5C13 30.5 17 36 13 37.5C10 38.2 10 34.5 12.5 35M51.5 33.5C47 30.5 43 36 47 37.5C50 38.2 50 34.5 47.5 35', .6, G);
  let dust = ''; for (let i = 0, s = 9; i < 40; i++) { s = (s * 1664525 + 1013904223) >>> 0; const x = s / 4294967296; s = (s * 1664525 + 1013904223) >>> 0; dust += `M${r1(9 + x * 42)} ${r1(9 + s / 4294967296 * 66)}h.01`; }
  const knot = 'M14 42C18 38.8 21 38.8 24.5 42S31.5 45.2 35.5 42S42 38.8 46 42M14 42C18 45.2 21 45.2 24.5 42S31.5 38.8 35.5 42S42 45.2 46 42';
  return pbRect(D) + [[38, .16], [32, .18], [26, .2], [20, .22], [14, .24]].map(([r, a]) => `<circle cx="30" cy="42" r="${r}" fill="#23525f" opacity="${a}"/>`).join('') + line(dust, .5, '#7fa3ab')
    + `<g fill="none" stroke="${G}" stroke-width=".75">` + pbPlait(49, 'translate(5.5 5.6)') + pbPlait(49, 'translate(5.5 78.4)') + pbPlait(73, 'translate(5.6 5.5) rotate(90)') + pbPlait(73, 'translate(54.4 5.5) rotate(90)') + '</g>'
    + `<rect x="3.3" y="3.3" width="53.4" height="77.4" rx="3" fill="none" stroke="${G}" stroke-width=".9"/><rect x="7.9" y="7.9" width="44.2" height="68.2" rx="1.5" fill="none" stroke="${G}" stroke-width=".45"/>`
    + half + `<g transform="rotate(180 30 42)">${half}</g>` + line('M9 42H14M46 42H51', .6, G) + line(knot, 2.3) + line(knot, 1.3, G) + `<path d="${pbDisc(19.2, 42, .8) + pbDisc(30, 42, .8) + pbDisc(40.8, 42, .8)}" fill="#d4552a"/>`;
};
/* the Retro Pack's four backs: a double album, a mirror ball, flower power and a lava lamp. pbSet: the picture on its ground,
   and over its edge the pack's frame (cream, a dark line, one of the back's own colours), so nothing needs cutting off;
   pbRR: a rounded box; pbStar: a spark of light. Each is the same upside down, as a playing card's back */
const PB_INK = '#26120e', PB_CREAM = '#f8e8c8', PB_TURN = s => `${s}<g transform="rotate(180 30 42)">${s}</g>`;
const pbRR = (m, r) => { const w = r1(60 - 2 * m - 2 * r), h = r1(84 - 2 * m - 2 * r), c = (x, y) => `a${r} ${r} 0 0 1 ${x} ${y}`; return `M${r1(m + r)} ${m}h${w}${c(r, r)}v${h}${c(-r, r)}h${-w}${c(-r, -r)}v${-h}${c(r, -r)}z`; };
const pbSet = (ground, ring, body) => pbRect(ground) + body + [[4.9, 2.2, ring], [3.7, 2.6, PB_INK], [2.6, 3, PB_CREAM]].map(([m, r, c]) => `<path d="M0 0h60v84H0z${pbRR(m, r)}" fill="${c}" fill-rule="evenodd"/>`).join('');
const pbStar = (x, y, r) => { const a = 2.2 * r, b = .34 * r, p = (u, v) => `L${r1(x + u)} ${r1(y + v)}`; return `M${r1(x)} ${r1(y - a)}${p(b, -b) + p(a, 0) + p(b, b) + p(0, a) + p(-b, b) + p(-a, 0) + p(-b, -b)}z`; };
/* a colour between two, as #rrggbb */
const pbMix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
PB_ART.album = () => {
  /* the ribbon, its stripes o from the middle, and a record at either end of it */
  const run = o => `M3 ${r1(59.8 + o)}H17A${r1(13 + o)} ${r1(13 + o)} 0 0 0 ${r1(30 + o)} 46.8V37.2A${r1(13 - o)} ${r1(13 - o)} 0 0 1 43 ${r1(24.2 + o)}H62`, seg = (h, c) => { const a = r1(Math.sqrt(5.3 * 5.3 - h * h)); return `<path d="M${-a} ${h}A5.3 5.3 0 0 0 ${a} ${h}z" fill="${c}"/>`; };
  const rec = `<g transform="translate(20.5 24.5)"><circle r="14.5" fill="#17100e" stroke="${PB_CREAM}" stroke-width=".7"/><path d="${[13, 11.7, 10.4, 9.1, 7.8].map(r => pbDisc(0, 0, r)).join('')}" fill="none" stroke="#5a4a42" stroke-width=".28"/><path d="M0 0L8-11.5A14 14 0 0 1 12-7zM0 0L-8 11.5A14 14 0 0 1-12 7z" fill="#fff" opacity=".2"/><circle r="5.6" fill="#e96b2a" stroke="${PB_CREAM}" stroke-width=".5"/>${seg(1.7, PB_CREAM) + seg(3, '#efb23c') + seg(4.3, '#1d7f7b')}<path d="M0-4.7L.6-3.4 1.9-3.3 .9-2.4 1.2-1.1 0-1.9-1.2-1.1-.9-2.4-1.9-3.3-.6-3.4z" fill="${PB_CREAM}"/><circle r=".8" fill="#17100e"/></g>`;
  return pbSet('#17605f', '#efb23c', `<g fill="none"><path d="${run(0)}" stroke="#123f3f" stroke-width="16.9"/>${[PB_CREAM, '#efb23c', '#e96b2a', '#efb23c', PB_CREAM].map((c, i) => `<path d="${run((i - 2) * 3.1)}" stroke="${c}" stroke-width="3.4"/>`).join('')}</g>`
    + PB_TURN(rec + `<path d="${[[46.5, 14, 1.5], [50, 20.5, .9], [44, 19.5, .7]].map(a => pbStar(...a)).join('')}" fill="${PB_CREAM}"/>`));
};
PB_ART.mirror = () => {
  const N = 13, r0 = 17.5, pick = ['#fff6e2', '#ffd58a', '#f6a24a', '#e96b2a', '#efc4f7', '#c778dc', '#8f3fa3', '#5f2a6c'], cell = {}, by = {}; let h = 7, rays = '', fl = '';
  const rand = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0; const z = Math.imul(h ^ (h >>> 13), 3266489917); return ((z ^ (z >>> 16)) >>> 0) / 4294967296; };
  for (let i = 0; i < 12; i++) rays += `M30 42L${pbP(30, 42, 60, (2 * i - .5) * Math.PI / 12)}L${pbP(30, 42, 60, (2 * i + .5) * Math.PI / 12)}z`;
  /* the tiles row by row, bent round the ball; each has the colour of the one across from it */
  for (let i = 0; i < N; i++) { const n = Math.max(3, Math.round(14 * Math.sin((i + .5) / N * Math.PI)));
    for (let j = 0; j < n; j++) { const mate = cell[(N - 1 - i) + ',' + (n - 1 - j)], e = Math.hypot((j + .5) / n - .5, (i + .5) / N - .5) * 2, z = rand(), c = mate || pick[e > .7 ? 3 + Math.floor(rand() * 5) : e < .4 ? Math.floor(rand() * 6) : Math.floor(z * 8)]; cell[i + ',' + j] = c;
      const y0 = -Math.cos(i / N * Math.PI), y1 = -Math.cos((i + 1) / N * Math.PI), a = -1 + 2 * j / n, b = -1 + 2 * (j + 1) / n, p = (t, y) => `${r1(30 + r0 * Math.sin(t * Math.PI / 2) * Math.sqrt(Math.max(0, 1 - y * y)))} ${r1(42 + r0 * y)}`, m = (y0 + y1) / 2;
      by[c] = (by[c] || '') + `M${p(a, y0)}L${p(b, y0)}L${p(b, m)}L${p(b, y1)}L${p(a, y1)}L${p(a, m)}z`; } }
  /* the flecks of light going round, as short thick strokes */
  for (const [d, n, w, o] of [[22.5, 7, 1.5, .3], [27.5, 8, 1.9, .1], [33, 9, 2.2, .34], [38.5, 9, 2.5, .05]]) for (let c = 0; c < 4; c++) { let q = ''; for (let k = 0; k < n; k++) if ((k + n) % 4 === c) for (const t of [0, Math.PI]) { const a = k / n * Math.PI + o + t, u = Math.sin(a) * w * .44, v = Math.cos(a) * w * .44, x = 30 + d * Math.cos(a), y = 42 + d * Math.sin(a); if (x > 2 && x < 58 && y > 2 && y < 82) q += `M${r1(x + u)} ${r1(y - v)}L${r1(x - u)} ${r1(y + v)}`; } if (q) fl += `<path d="${q}" stroke="${['#ffd58a', '#efc4f7', '#f6a24a', '#fff6e2'][c]}" stroke-width="${r1(w * 1.12)}"/>`; }
  const o = (r, c, a) => `<circle cx="30" cy="42" r="${r}" fill="${c}" opacity="${a}"/>`;
  return pbSet('#47184a', '#df9bee', `<path d="${rays}" fill="#74307f"/>` + o(33, '#e0559a', .1) + o(29, '#e0559a', .14) + o(25.5, '#e0559a', .2) + o(22.5, '#ee7a78', .3) + o(20.4, '#ffb765', .6) + `<g fill="none" stroke-linecap="round" opacity=".9">${fl}</g><circle cx="30" cy="42" r="18.8" fill="${PB_INK}"/><g stroke="${PB_INK}" stroke-width=".34" stroke-linejoin="round">`
    + Object.keys(by).map(c => `<path d="${by[c]}" fill="${c}"/>`).join('') + `</g><g fill="none" stroke="#2a0c2c"><circle cx="30" cy="42" r="16.2" stroke-width="2.6" opacity=".26"/><circle cx="30" cy="42" r="14.4" stroke-width="2" opacity=".12"/></g>` + o(6.5, '#fff', .16)
    + PB_TURN(`<path d="${[[21, 32.5, 2.7], [27.5, 28.7, 1.1], [12, 13.5, 1.7], [17.5, 9.5, .8]].map(a => pbStar(...a)).join('')}" fill="#fff"/>`));
};
PB_ART.flower = () => {
  const cr = PB_CREAM, mu = '#efb23c', or = '#e96b2a', ru = '#b5361f', te = '#1d7f7b', P = (d, f, x) => `<path d="${d}" fill="${f}"${x || ''}/>`;
  /* a flower: x, y, r, its petals, their colour, the inner flower's, the eye's, and how far it is turned */
  const fl = (x, y, r, n, a, b, c, t) => { const at = i => t + i * 2 * Math.PI / n - Math.PI / 2, ring = (R, e) => { const d = R * .6; let s = pbDisc(x, y, r1(d + e * .5)); for (let i = 0; i < n; i++) s += pbDisc(x + d * Math.cos(at(i)), y + d * Math.sin(at(i)), r1(R * .43 + e)); return s; };
    let v = ''; if (r > 9) for (let i = 0; i < n; i++) v += `M${pbP(x, y, r * .5, at(i))}L${pbP(x, y, r * .84, at(i))}`;
    return P(ring(r, .85), PB_INK) + P(ring(r, 0), a) + (v ? `<path d="${v}" fill="none" stroke="${b}" stroke-width="${r1(r * .055)}" stroke-linecap="round" opacity=".55"/>` : '') + P(ring(r * .54, 0), b) + P(pbDisc(x, y, r1(r * .25)), PB_INK) + P(pbDisc(x, y, r1(r * .25 - .5)), c) + (r > 9 ? P(pbDisc(x, y, r1(r * .1)), PB_INK) : ''); };
  const leaf = (x, y, s, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${P('M0 0C3.5-3 3.5-8 0-11.5C-3.5-8-3.5-3 0 0z', te, ` stroke="${PB_INK}" stroke-width=".8" stroke-linejoin="round"`)}<path d="M0-1.5v-7" stroke="${cr}" stroke-width=".7" stroke-linecap="round" opacity=".7"/></g>`;
  return pbSet(mu, ru, PB_TURN(leaf(18.5, 31, 1, -52) + leaf(38, 24.5, .95, 24) + leaf(9, 38.5, .8, -160) + fl(13, 14.5, 12.5, 6, ru, mu, cr, .2) + fl(44.5, 13, 9.5, 5, '#f28fb0', cr, ru, .5) + fl(6.5, 34.5, 6.2, 5, te, cr, mu, .1) + fl(52, 30.5, 7, 6, cr, or, mu, .3) + fl(29, 9, 4, 5, cr, mu, ru, .2)
    + P(pbDisc(29.5, 19, 1.2), ru) + P(pbDisc(33.5, 21.5, .8) + pbDisc(17.5, 34.5, 1), cr)) + fl(30, 42, 17, 8, cr, or, mu, 0));
};
PB_ART.lava = () => {
  const whole = 'M23.5 8.5h13l3 10C44.5 29 46 36 46 42C46 48 44.5 55 39.5 65.5l-3 10h-13l-3-10C15.5 55 14 48 14 42C14 36 15.5 29 20.5 18.5z', glass = 'M20.5 18.5C15.5 29 14 36 14 42C14 48 15.5 55 20.5 65.5h19C44.5 55 46 48 46 42C46 36 44.5 29 39.5 18.5z', S = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${x || ''}/>`;
  /* the glass's edge at a height, 0 at its middle to 1 at either end (its curve, solved by halving), and the liquid's colours laid in slices between the two edges */
  const edge = k => { let a = 0, b = 1; const f = (t, p, q, r, s) => (1 - t) ** 3 * p + 3 * t * (1 - t) ** 2 * q + 3 * t * t * (1 - t) * r + t ** 3 * s; for (let i = 0; i < 14; i++) { const t = (a + b) / 2; if (f(t, 0, 6, 13, 23.5) < k * 23.5) a = t; else b = t; } return f(a, 16, 16, 14.5, 9.5); };
  let liq = ''; const cs = ['#ff7a4a', '#e0407f', '#8a2a86', '#e0407f', '#ff7a4a']; for (let i = 0; i < 20; i++) { const u = i / 20, v = (i + 1) / 20, a = edge(Math.abs(2 * u - 1)), b = edge(Math.abs(2 * v - 1)), t = (i + .5) / 5, k = Math.floor(t); liq += `<path d="M${r1(30 - a)} ${r1(18.5 + 47 * u)}H${r1(30 + a)}L${r1(30 + b)} ${r1(18.7 + 47 * v)}H${r1(30 - b)}z" fill="${pbMix(cs[k], cs[k + 1], t - k)}"/>`; }
  const gl = (x, y, r) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(r * .28)}" ry="${r1(r * .18)}" fill="#fff6d8" opacity=".9" transform="rotate(-35 ${r1(x)} ${r1(y)})"/>`, ed = ' stroke="#a3271a" stroke-width=".55"';
  const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f58627"${ed}/><circle cx="${r1(x - r * .06)}" cy="${r1(y - r * .08)}" r="${r1(r * .76)}" fill="#ffb02e"/><circle cx="${r1(x - r * .12)}" cy="${r1(y - r * .16)}" r="${r1(r * .46)}" fill="#ffd45c"/>` + gl(x - r * .34, y - r * .4, r);
  const half = `<path d="M18.7 61.4C20.3 60.7 21.9 60.2 23.5 59.5C27 58.3 27.3 55.5 27 53.5C26.5 50.2 28.3 47.8 31.3 47.9C34.5 48 36 50.5 35.2 53.6C34.5 56.3 35 58.6 38 60C39.2 60.5 40.3 60.9 41.3 61.4L39.9 66H20.1z" fill="#f58627"${ed}/><path d="M20.5 63C26 61.5 29 59.5 28.6 54.5C28.4 51.5 29.5 49.5 31.3 49.5C33.3 49.5 34.3 51.3 33.7 53.5C32.8 57.5 34.5 61 39.5 63L38.8 65.5H21.2z" fill="#ffb02e"/><path d="M24.5 64.8C29 63 30.8 59.5 30.2 54.5C30 52 31 51 31.8 51.2C32.8 51.5 32.7 53 32.3 54.5C31.5 58.5 32.5 62.5 36 64.8z" fill="#ffd45c"/>` + gl(30.2, 50.6, 4.6) + ball(21.5, 47, 4.3) + ball(39.8, 52.2, 2.3) + ball(24, 55, 1.3);
  const strip = (a, b, c) => `<path d="M${r1(23.5 + 13 * a)} 75.5L${r1(20.5 + 19 * a)} 65.5H${r1(20.5 + 19 * b)}L${r1(23.5 + 13 * b)} 75.5z" fill="${c}"/>`, cap = strip(0, 1, '#c07a24') + strip(0, .1, '#7a4212') + strip(.13, .32, '#ffe6a0') + strip(.42, .56, '#d9902a') + strip(.6, .78, '#fff2c4') + strip(.9, 1, '#7a4212') + `<path d="M23.5 75.5l-3-10h19l-3 10z" fill="none" stroke="${PB_INK}" stroke-linejoin="round"/><path d="M21.6 68.3h16.8M22.9 72.7h14.2" stroke="${PB_INK}" stroke-width=".5" opacity=".55"/>`;
  return pbSet('#1a1f47', '#e96b2a', `<g stroke-linejoin="round">` + [[29, '#1d7f7b'], [23.5, '#b5361f'], [18, '#e96b2a'], [12.5, '#efb23c'], [7, PB_CREAM]].map(([w, c]) => S(whole, PB_INK, w + .9) + S(whole, c, w)).join('') + `<path d="${whole}" fill="${PB_INK}" stroke="${PB_INK}" stroke-width="2"/></g>` + liq + PB_TURN(half) + S('M18.3 30C16.6 36 16.3 42 17 48', '#fff', 1.5, ' stroke-linecap="round" opacity=".6"') + S('M41.7 54C43.4 48 43.7 42 43 36', '#fff', 1.5, ' stroke-linecap="round" opacity=".35"')
    + S(glass, PB_INK, .9, ' stroke-linejoin="round"') + PB_TURN(cap));
};
/* the Medieval Pack's back (25 December 2026): the drumming cat and, below the ribbon that crosses the card, the same cat again.
   PB_CATS: its shapes from the back to the front, each [where, fill, line, the line's width, how solid, its outline or the
   number of the shape that has it]. The ribbon runs aslant, and each cat ends at it: an <svg> of its own, turned as the ribbon
   is, cuts it off there with no name that two cards on one page could share */
const PB_MD = ['none', '#3f74ad', '#23150e', '#a9cbe4', '#c9341b', '#fdf8ea', '#dfa62c', '#d9b24a', '#ef8a68', '#cf8d9c', '#fff', '#f4e9cf', '#f9e08c'], PB_CATT = ['', 'translate(152 82) rotate(14)', 'translate(156 113) rotate(-14)', 'rotate(9 92 60)'];
const PB_CATS = [[0, 1, 2, 2.16, 1, 'M58 166c-4 22-12 38-25 41c-14 3-22-9-23-25c-.5-8 1-15 3.5-19.5c3 3.5 5 8.5 6 15.5c1.5 10 5.5 15.5 11.5 13.5c10-3.5 16-21.5 18-41.5z'], [0, 0, 3, 3, 1, 'M50 166l6.5 3M46 178l7 4M40 189l6 7M31.5 192.5l2 13M20.5 186.5l-3.5 13.5M18 175.5l-7 4'], [0, 0, 2, 1.86, 1, 0], [0, 1, 2, 2.16, 1, 'M108 84c8-2 14-8 19-16c4-5 11-2 10 4c-3 12-11 23-23 28z'],
  [1, 2, 2, 2.16, 1, 'M-29-29c19 5 39 5 58 0c-5 19-5 39 0 58c-19-5-39-5-58 0c5-19 5-39 0-58z'], [1, 4, 0, 0, 1, 'M-25-25c16 4 34 4 50 0c-4 16-4 34 0 50c-16-4-34-4-50 0c4-16 4-34 0-50z'], [1, 11, 2, 2.4, 1, 'M-17.5-17.5c11.5 2.5 23.5 2.5 35 0c-2.5 11.5-2.5 23.5 0 35c-11.5-2.5-23.5-2.5-35 0c2.5-11.5 2.5-23.5 0-35z'], [1, 0, 6, 1.6, 1, 'M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0'],
  [1, 0, 2, 0.9, .5, 'M-15-8q15 2 30 0M-15 8q15-2 30 0'], [0, 1, 2, 2.16, 1, 'M68 66c-11 10-17 29-18 51c-1 22 3 39 7 54c4 16 7 30 7 43c0 11-4 19-2 27c2 8 14 13 29 13c10 0 17-2.5 16-7c-2-5-12-7-17-14c-4-7-2-21 0-32c1.5-8 3-13 5-18c8 4 15 13 24 23c8 9 14 13 20 20c5 6 15 6 27 1.5c7-2.5 9-8.5 4-11c-9-2.5-18-4.5-24-12.5c-8-10-15-23-19-36c-4-14-3-29-3-45c0-20-3-39-11-51c-9-12-33-17-45-6z'], [0, 0, 3, 3.4, .9, 'M58 86.5q20.5 5 46-1.5M54 96q22 7 48.5 0M53 107q22 7 48 0M51.5 117.5q22.5 8 48 .5M51.5 128.5q22.5 8 46.5 .5M52 139q21 8.5 44.5 1M54 150q19 8.5 41 1M56 161q17 8.5 37.5 1'], [0, 0, 3, 3, .9, 'M62 187q13 5.5 28 1M64.5 200q10.5 4.5 24 .5M65.5 213.5q10 2.5 21-1M64.5 226q9.5 2.5 22-1M109 192.5q8.5-3 17-12.5M118 202.5q8.5-3 17.5-12M128 213q8-2.5 14.5-11'],
  [0, 0, 10, 1.1, .7, 'M116 84c5 16 4 40 4.5 58M103 176c9 8 17 20 25 29'], [0, 0, 2, 1.86, 1, 9], [0, 0, 2, 2.1, 1, 'M103 246q3.5 1 5.5 4M99 249.5q3 2 4 5.5M92 252.5q2.5 2.5 2.5 6.5'], [0, 0, 2, 2.1, 1, 'M168 217.5q3.5 .5 6.5 3M170 222q3 1.5 5 5M164 227q2.5 2.5 3 6.5'],
  [0, 0, 2, 1.8, 1, 'M88 240q7 3 11 9M80 243q6 4 8 9.5M151 219q9-1 15 6M147 224q7-1 11 5'], [0, 0, 2, 6.6, 1, 'M157 132c-1-14 1-28 3-40c1-8 4-13 9-10.5c4 2.5 1 7.5-2.5 6.5'], [0, 0, 5, 3, 1, 17], [0, 1, 2, 2.16, 1, 'M88 103c8-4 17 0 25 6c9 6 19 8 32 2c6-2.5 12 2 9 8c-11 10-30 13-45 7c-11-5-21-10-23-16c-1-3 0-6 2-7z'],
  [0, 0, 3, 3, .9, 'M104 107q-3 7-1 14M114 112q-3 7-1 14M124 115q-2 6 0 14M134 115q-1 6 1 12'], [2, 1, 2, 2.16, 1, 'M-9-5.5c6-2.5 14-2.5 18 1c3 3 2.5 8.5-1 10.5c-6 2.5-13 1.5-17-1z'], [2, 0, 2, 1.8, 1, 'M4-6.5q4 3.5 4.5 4.5M3.5-1q3.5 2 5.5 2.5M2 4q3 1 5.5 1.5'], [2, 0, 2, 1.86, 1, 'M10-4q3-1 6.5 0M11.5 .5q3 .5 5.5 2.5M9.5 5q2.5 1.5 4 5'],
  [3, 1, 2, 2.16, 1, 'M64 31c-2-9-6-19-11-25c9-1 19 3 25 9.5c7-2.5 16-3 23-1c5-6.5 14-11 23-11c-4 6.5-6.5 15.5-7.5 25c4 7.5 4 17.5-.5 25.5c-5 9-15 15.5-25 15.5c-11 0-22-5.5-27-14.5c-4-7.5-4-16.5 0-24z'], [3, 0, 3, 3, 1, 'M88 15l.5 9M94.5 14.5l-.5 8.5M81.5 16l1.5 8.5M62 44l8 1.5M63 50l6 0M118 42l-7 2M117 48.5l-6.5 .5'], [3, 3, 0, 0, .75, 'M80 34c4-6 16-6 21-1c3 9 3 19-1 26c-5 5-14 5-18 0c-4-8-5-17-2-25z'], [3, 5, 2, 2.25, 1, 'M70.5 37.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0'],
  [3, 7, 0, 0, 1, 'M75.5 38.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0'], [3, 2, 0, 0, 1, 'M76.5 38.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'], [3, 0, 2, 2.7, 1, 'M70 34q7-6 14 0'], [3, 5, 2, 2.25, 1, 'M98 36a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0'],
  [3, 7, 0, 0, 1, 'M103 37a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0'], [3, 2, 0, 0, 1, 'M104 37a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'], [3, 0, 2, 2.7, 1, 'M97.5 32.5q7-6 14 0'], [3, 0, 2, 2.25, 1, 'M69.5 30q6.5-4.5 14-.5M97 28.5q7-4.5 14-.5'],
  [3, 0, 2, 1.8, 1, 'M87.5 37c-.5 7-1 11-2.5 14.5M94.5 37c.5 6 1.5 10.5 3.5 13.5'], [3, 8, 2, 1.8, 1, 'M85.5 51.5c3.5-1.5 9-1.5 12.5-.5c-1.5 4-4 6-6 6c-2.5 0-5-2-6.5-5.5z'], [3, 0, 2, 2.25, 1, 'M92 57l0 3M92 60q-4.5 4.5-9.5 1M92 60q5 4 10 0'], [3, 0, 2, 1.14, 1, 'M103 52q13-3 27-11M104 55.5q15-.5 29-5.5M103 59q13 3 26 1M80 53.5q-12-.5-23-7.5M79 57q-12 2-24-1M80 60.5q-11 4.5-21 5.5'],
  [3, 9, 0, 0, 1, 'M66 26c-1.5-6-4-11.5-7-15.5c6 1 11 4 14.5 8z'], [3, 9, 0, 0, 1, 'M113.5 23.5c1-6 3-11.5 5-15.5c-5 1.5-9.5 4.5-12.5 8.5z'], [3, 0, 2, 1.86, 1, 24]];
PB_ART.drummer = () => {
  const M = PB_MD, ink = M[2], gold = '#e3ad35';
  const cat = `<g transform="translate(29.5 38.8) scale(.246) translate(-92 -128)" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="${ink}">` + PB_CATS.map(([t, f, s, w, o, d]) => `<path${t ? ` transform="${PB_CATT[t]}"` : ''} d="${typeof d === 'number' ? PB_CATS[d][5] : d}"${f ? ` fill="${M[f]}"` : ''}${s ? (s === 2 ? '' : ` stroke="${M[s]}"`) + ` stroke-width="${w}"` : ' stroke="none"'}${o < 1 ? ` opacity="${o}"` : ''}/>`).join('') + '</g>';
  const half = `<g transform="rotate(-13.134 30 42)"><svg x="-20" y="-40" width="100" height="82" viewBox="-20 -40 100 82" overflow="hidden"><g transform="rotate(13.134 30 42)">${cat}</g></svg></g>`;
  const ivy = `<path d="M9 15Q9.8 14 9.9 13.4Q10.1 12.8 10.1 12.2Q10 11.6 9.8 11.1Q9.6 10.6 9.2 10.2Q8.8 9.8 8.3 9.6Q7.8 9.4 7.3 9.3Q6.9 9.3 6.4 9.4Q5.9 9.6 5.5 9.8Q5.2 10.1 4.9 10.4Q4.7 10.8 4.6 11.2Q4.5 11.6 4.5 12Q4.6 12.4 4.7 12.7Q4.9 13 5.1 13.2Q5.4 13.5 5.7 13.6Q6 13.8 6.3 13.8Q6.6 13.8 6.9 13.7Q7.2 13.6 7.4 13.4Q7.6 13.3 7.7 13.1Q7.8 12.9 7.8 12.7Q7.9 12.5 7.9 12.3Q7.9 12.1 7.8 12M10 11.6l.7-.5M7.8 9.4l-.1-.9M5.2 10.1l-.9-.3M4.6 12.4l-.7 .6M6 13.8l.2 .8M7.6 13.3l.8 .3M51 15Q51.8 16 52 16.6Q52.1 17.2 52 17.8Q52 18.4 51.8 18.9Q51.6 19.4 51.2 19.8Q50.8 20.2 50.3 20.4Q49.8 20.6 49.4 20.6Q48.9 20.7 48.4 20.6Q47.9 20.5 47.6 20.2Q47.2 19.9 47 19.5Q46.7 19.2 46.6 18.8Q46.5 18.4 46.6 18Q46.6 17.6 46.8 17.3Q46.9 17 47.2 16.7Q47.4 16.5 47.7 16.3Q48 16.2 48.3 16.2Q48.6 16.2 48.9 16.3Q49.2 16.4 49.4 16.5Q49.6 16.7 49.7 16.9Q49.8 17.1 49.9 17.3Q49.9 17.5 49.9 17.7Q49.9 17.9 49.9 18M52 18.4l.7 .5M49.8 20.6l-.1 .9M47.2 19.9l-.9 .3M46.6 17.6l-.7-.6M48 16.2l.2-.8M49.6 16.7l.8-.3" fill="none" stroke="${M[12]}" stroke-width=".42" stroke-linecap="round"/><g stroke="${ink}" stroke-width="2">` + [[10.7, 11.1, 319, .22, 8], [7.7, 8.5, 259, .22, 5], [4.3, 9.8, 198, .22, 12], [3.9, 13.0, 137, .22, 8], [6.2, 14.6, 76, .22, 5], [8.4, 13.6, 16, .22, 12], [7.8, 12.0, 248, .35, 12], [52.7, 18.9, 41, .22, 8], [49.7, 21.5, 101, .22, 5], [46.3, 20.2, 162, .22, 12], [45.9, 17.0, 223, .22, 8], [48.2, 15.4, 284, .22, 5], [50.4, 16.4, 344, .22, 12], [49.8, 18.0, 112, .35, 12]].map(([x, y, a, s, c]) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0c1.5-1.2 2.2-3 1.8-5.4c1.8 .7 3 1.8 3.8 3.1c1.8-.2 4 .6 5.9 2.3c-1.9 1.7-4.1 2.5-5.9 2.3c-.8 1.3-2 2.4-3.8 3.1c.4-2.4-.3-4.2-1.8-5.4z" fill="${M[c]}"/>`).join('') + '</g>';
  let net = '', dots = ''; for (let x = -56; x < 60; x += 7) net += `M${x} 0l60 84M${x + 60} 0l-60 84`; for (let j = 0; j < 14; j++) dots += `M${j % 2 ? 5.5 : 2} ${j * 6 + 3}h54`;
  return pbRect('#85190d') + `<path d="${net}" stroke="#5e0f07" stroke-width=".5" fill="none"/><path d="${dots}" stroke="${M[12]}" stroke-width=".9" stroke-linecap="round" stroke-dasharray="0 7" opacity=".85"/>` + PB_TURN(ivy) + PB_TURN(half)
    + `<g fill="none"><path d="M0 49L60 35" stroke="${ink}" stroke-width="3.4"/><path d="M0 49L60 35" stroke="${M[12]}" stroke-width="2.3"/><path d="M0 49L60 35" stroke="#a3700f" stroke-width=".45" stroke-dasharray="1.5 1.2"/></g>`
    + [[5.9, 1.5, ink], [5.3, 1.8, gold], [3.3, 2.5, ink], [2.4, 3, M[5]]].map(([m, r, c]) => `<path d="M0 0h60v84H0z${pbRR(m, r)}" fill="${c}" fill-rule="evenodd"/>`).join('') + `<path d="${pbRR(4.3, 2.1)}" fill="none" stroke="#fbe79a" stroke-width=".45"/>`;
};
/* the Floating World Pack's back (28 December 2026): two carp in a pond with fallen maple leaves, each after the other whichever way
   up the card is held. PB_KOI: one fish's outline, scales, back, whiskers with the gill, and the patches of the white one and of the
   gold one, cut to its outline beforehand, so nothing here needs a name that two cards on one page could share */
const PB_KOI = ['M42.9 17.3C42.5 16.7 41.9 15.1 40.4 13.7C38.9 12.4 36.2 9.9 33.9 9.2C31.6 8.4 28.9 8.7 26.5 9.2C24.1 9.6 21.4 10.4 19.4 11.8C17.4 13.2 15.7 15.5 14.3 17.5C12.9 19.6 11.8 21.9 11.2 24.2C10.6 26.4 10.6 29 10.8 31.3C10.9 33.5 11.3 35.7 12.2 37.8C13.1 40 14.8 42.4 16 44.1C17.2 45.7 18.9 47.1 19.5 47.8L22.5 46.2C22.3 45.4 21.4 43 20.9 41.3C20.5 39.6 19.9 37.8 19.8 36.2C19.7 34.6 19.9 33 20.3 31.6C20.6 30.2 21.2 29 21.8 27.8C22.4 26.7 23.2 25.4 24 24.4C24.8 23.5 25.7 22.8 26.6 22.2C27.5 21.5 28.4 20.9 29.3 20.5C30.3 20.1 31.2 19.8 32.1 19.8C33 19.8 33.7 20 34.9 20.5C36 20.9 38.4 22.3 39.1 22.7Q44.7 22.5 42.9 17.3Z', 'M31.4 17q-1.97 1.32 .01 2.62M31.4 15.1q-1.97 1.32 .01 2.62M31.4 13.1q-1.97 1.32 .01 2.62M31.4 11q-1.97 1.32 .01 2.62M31.4 9.1q-1.97 1.32 .01 2.62M29.2 16.8q-1.77 1.74 .52 2.7M28.8 14.4q-1.77 1.74 .52 2.7M28.3 12.2q-1.77 1.74 .52 2.7M27.9 9.8q-1.77 1.74 .52 2.7M27.2 18.1q-1.54 2.12 1.01 2.73M26.4 16.2q-1.54 2.12 1.01 2.73M25.6 14q-1.54 2.12 1.01 2.73M24.8 11.9q-1.54 2.12 1.01 2.73M24.1 9.9q-1.54 2.12 1.01 2.73M24.9 18.6q-1.17 2.45 1.54 2.59M23.6 16.3q-1.17 2.45 1.54 2.59M22.3 14.2q-1.17 2.45 1.54 2.59M21 11.9q-1.17 2.45 1.54 2.59M23.7 20.3q-.63 2.63 2.04 2.2M22.2 18.7q-.63 2.63 2.04 2.2M20.6 17q-.63 2.63 2.04 2.2M19 15.3q-.63 2.63 2.04 2.2M17.6 13.7q-.63 2.63 2.04 2.2M21.5 21.6q-.2 2.6 2.28 1.79M19.5 20q-.2 2.6 2.28 1.79M17.6 18.5q-.2 2.6 2.28 1.79M15.7 17q-.2 2.6 2.28 1.79M20.5 24q.14 2.5 2.39 1.4M18.8 23q.14 2.5 2.39 1.4M16.9 21.9q.14 2.5 2.39 1.4M15 20.8q.14 2.5 2.39 1.4M13.3 19.8q.14 2.5 2.39 1.4M18.8 26q.48 2.38 2.49 1.03M16.6 25.1q.48 2.38 2.49 1.03M14.5 24.2q.48 2.38 2.49 1.03M12.4 23.3q.48 2.38 2.49 1.03M18.6 28.3q.84 2.21 2.56 .58M16.8 27.9q.84 2.21 2.56 .58M14.7 27.4q.84 2.21 2.56 .58M12.7 27q.84 2.21 2.56 .58M10.9 26.6q.84 2.21 2.56 .58M17.5 30.6q1.04 1.88 2.37 .19M15.4 30.5q1.04 1.88 2.37 .19M13.4 30.3q1.04 1.88 2.37 .19M11.3 30.1q1.04 1.88 2.37 .19M17.6 33.2q1.11 1.52 2.08 -.09M16.1 33.3q1.11 1.52 2.08 -.09M14.5 33.4q1.11 1.52 2.08 -.09M12.8 33.5q1.11 1.52 2.08 -.09M11.4 33.5q1.11 1.52 2.08 -.09M17.3 35.9q1.17 1.24 1.86 -.32M15.7 36.1q1.17 1.24 1.86 -.32M14.1 36.4q1.17 1.24 1.86 -.32M12.5 36.7q1.17 1.24 1.86 -.32M18.2 38.2q1.33 .93 1.67 -.65M17.1 38.6q1.33 .93 1.67 -.65M15.7 39.2q1.33 .93 1.67 -.65M14.4 39.7q1.33 .93 1.67 -.65M13.2 40.1q1.33 .93 1.67 -.65M19 41.2q1.17 .62 1.3 -.7M17.8 41.8q1.17 .62 1.3 -.7M16.8 42.4q1.17 .62 1.3 -.7M15.6 43q1.17 .62 1.3 -.7', 'M29.7 14.5C29.1 14.6 27.3 15 26.1 15.4C25 15.8 24 16.3 23 17C22 17.7 21.2 18.5 20.4 19.4C19.5 20.4 18.7 21.5 18.1 22.6C17.5 23.7 16.9 24.8 16.5 26C16.1 27.2 15.8 28.5 15.7 29.6C15.5 30.6 15.5 31.9 15.5 32.4', 'M42.31 18.1q1.99 -.2 3.13 1.33M39.69 21.9q.53 1.93 2.36 2.44M36.5 10.93Q31.41 14.38 32.58 19.1', 'M40.4 16.6L39.4 16.4L38.5 16.7L37.8 17.2L37.3 18L37.2 18.9L37.5 19.9L38 20.9L38.4 21.3L38.9 21.6L39.4 21.9L40.4 22.2L41.4 22.1L42.2 21.7L42.8 21.1L43.1 20.2L43 19.2L42.6 18.2L42.3 17.8L41.9 17.4L41.4 17L40.9 16.8ZM30.4 10.2L29.6 9.9L28.8 9.6L28 9.4L27.1 9.4L26.2 9.5L25.4 9.7L24.7 10L24 10.5L23.4 11L23 11.6L22.7 12.2L22.6 12.9L22.6 13.6L22.7 14.3L23 15L23.5 15.6L24 16.1L24.7 16.6L25.5 17L26.3 17.3L27.1 17.4L28 17.4L28.9 17.3L29.7 17.1L30.4 16.8L31.1 16.4L31.7 15.9L32.1 15.3L32.4 14.6L32.5 13.9L32.5 13.2L32.4 12.5L32.1 11.9L31.6 11.3L31.1 10.7ZM18.8 20.1L18.3 20.2L17.7 20.5L17.2 20.8L16.8 21.3L16.4 21.8L16 22.4L15.8 23.1L15.6 23.7L15.5 24.4L15.5 25.1L15.7 25.7L15.9 26.3L16.1 26.8L16.5 27.3L17.4 27.8L18.5 27.9L19 27.7L19.5 27.5L20 27.1L20.5 26.7L20.9 26.2L21.2 25.6L21.5 24.9L21.7 24.2L21.7 23.6L21.7 22.9L21.6 22.2L21.4 21.7L21.1 21.2L20.8 20.7L19.9 20.2ZM14.7 35.3L14.2 35.8L14 36.6L14 37.5L14.2 38.6L14.6 39.5L15.1 40.3L15.8 40.8L16.5 40.9L17.1 40.7L17.5 40.2L17.8 39.4L17.8 38.5L17.6 37.5L17.2 36.5L16.6 35.8L16 35.3L15.3 35.1Z', 'M38.4 12.6L37.7 12.1L37.1 12L36.5 12.2L36.2 12.8L36 13.6L36.1 14.6L36.4 15.7L36.7 16.2L37.3 17.1L37.9 17.7L38.6 18L39.2 18L39.7 17.6L40 16.9L40 15.9L39.8 14.9L39.6 14.4L39.3 13.9L38.8 13ZM27.6 15.2L26.9 15.2L26.2 15.2L25.4 15.3L24.7 15.5L23.9 15.7L23.3 16.1L22.6 16.5L22.1 16.9L21.7 17.4L21.4 17.9L21.1 18.9L21.4 19.8L22.1 20.5L22.7 20.7L23.3 20.9L24 20.9L24.7 20.9L25.5 20.8L26.3 20.6L27 20.4L27.7 20L28.3 19.6L28.8 19.2L29.3 18.7L29.6 18.2L29.8 17.2L29.6 16.3L28.8 15.6L28.3 15.4ZM14.9 21.8L14.2 22.1L13.6 22.7L13.2 23.7L13 24.2L12.9 24.8L12.9 25.5L13 26.1L13.1 26.7L13.2 27.3L13.4 27.8L14 28.6L14.6 29L15.3 29L16 28.6L16.5 27.7L16.7 27.2L16.8 26.7L16.9 26L16.9 25.4L16.9 24.8L16.8 24.2L16.6 23.6L16.4 23.1L15.9 22.3L15.2 21.9ZM16.1 37.6L15.8 38.3L15.9 39L16.1 39.8L16.4 40.5L16.9 41.2L17.4 41.7L17.9 41.9L18.5 41.7L18.8 41L18.7 40.3L18.6 39.6L18.2 38.8L17.8 38.1L17.3 37.7L16.8 37.4Z'];
PB_ART.twocarp = () => {
  const ink = '#1a2030', foam = '#fbf7ea', red = '#c93f28', ln = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`, ring = (x, y, r) => `M${r1(x - r)} ${y}a${r1(r)} ${r1(r)} 0 1 1 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 1 ${r1(-2 * r)} 0`;
  const fish = (c, patch, spots, fin) => [[33.7,10.2,-137,0.8,1],[32.3,18.8,-205,0.8,-1],[12,25.6,132,0.5,1],[20.5,28.1,80,0.5,-1]].map(([x, y, a, l, m]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${l} ${l * m})"><path d="M0-1.5C3-1.5 7 .5 9 4C9.5 6.5 7 8 5 7C2 6-1 3-1.5 .5Z" fill="${fin}" stroke="${ink}" stroke-width="${r1(.55 / l)}"/>${ln('M1 0L6.5 6M2.5-.3L8 4.5M0 1.5L4 6.3', ink, .4)}</g>`).join('')
    + `<g transform="translate(21 47) rotate(63)"><path d="M-2-1.2C2-2 6-6 12-6.5C10.5-3.5 9.5-1.5 8 0C10 1.5 12 4.5 13 7.5C7 7 2 3-2 1.2Z" fill="${fin}" stroke="${ink}" stroke-width=".55"/>${ln('M1-.8C4-2 7-4.5 10-5.5M1 0H7M1 .8C4 2.5 7 4.5 10.5 6', ink, .3)}</g>`
    + `<path d="${PB_KOI[0]}" fill="${c}"/><path d="${spots}" fill="${patch}"/>` + ln(PB_KOI[1], ink, .25, ' opacity=".5"') + ln(PB_KOI[0], ink, .7) + ln(PB_KOI[2], ink, .5) + ln(PB_KOI[3], ink, .44) + ln('M41.33 16.91h.01M37.89 20.74h.01', ink, 1.24) + ln('M41.18 16.76h.01M37.74 20.59h.01', '#fff', .4);
  const leaves = [[8.5, 9, 20, .62, red], [51, 11, -30, .5, '#dda640'], [9.5, 50.5, 70, .42, '#dda640']].map(([x, y, a, s, c]) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0-6L1.3-2.6L4.6-4.3L3.5-1L6.6-.3L3.7 1.7L4.5 4.3L1.3 3.3L.4 3.6V6.5H-.4V3.6L-1.3 3.3L-4.5 4.3L-3.7 1.7L-6.6-.3L-3.5-1L-4.6-4.3L-1.3-2.6Z" fill="${c}" stroke="${ink}" stroke-width="${r1(.5 / s)}"/>`).join('');
  let water = '', rip = ''; for (let i = 0; i < 14; i++) { const t = i / 13, m = (a, b, u) => Math.round(a + (b - a) * u), c = t < .4 ? [27, 55, 99].map((v, j) => m(v, [35, 89, 138][j], t / .4)) : [35, 89, 138].map((v, j) => m(v, [63, 127, 168][j], (t - .4) / .6)); water += `<ellipse cx="30" cy="42" rx="${r1(33 - 31 * t)}" ry="${r1(49 - 46 * t)}" fill="rgb(${c})"/>`; }
  for (const [x, y, n] of [[30, 42, 7], [12, 66, 4], [48, 18, 4]]) for (let i = 1; i <= n; i++) rip += ring(x, y, i * 4.2);
  return pbRect('#1b3763') + water + '<g stroke-linecap="round" stroke-linejoin="round">' + ln(rip, '#a5c8d0', .4, ' opacity=".6"') + PB_TURN(leaves) + fish(foam, red, PB_KOI[4], '#f3e3c8') + `<g transform="rotate(180 30 42)">${fish('#e9a63a', '#2e2523', PB_KOI[5], '#f3d08a')}</g></g>`
    + [[6, 1.5, ink], [5.4, 1.8, red], [3.2, 2.5, ink], [2.4, 3, foam]].map(([m, r, c]) => `<path d="M0 0h60v84H0z${pbRR(m, r)}" fill="${c}" fill-rule="evenodd"/>`).join('') + `<path d="${pbRR(4.4, 2)}" fill="none" stroke="#f3d68c" stroke-width=".5"/>`;
};
/* the State Banquet Pack's back (29 December 2026): the Lobster King, with a fork and a knife for a sceptre and two heads, like any
   king in a pack, so it looks at you whichever way up the card is held. PB_LOB: one half, worked out beforehand */
const PB_LOB = '<g transform="translate(-60 -40) rotate(-3) scale(.95) translate(0 -46)"><path d="M-9.5,2C-9.5,-.600 -6.5,-.600 -6.5,2V23H-4.2V2C-4.2,-.600 -1.3,-.600 -1.3,2V23H1.3V2C1.3,-.600 4.2,-.600 4.2,2V23H6.5V2C6.5,-.600 9.5,-.600 9.5,2V27C9.5,36 4,40 3,47C2.6,61 4.6,78 5.6,91C6.2,101 -6.2,101 -5.6,91C-4.6,78 -2.6,61 -3,47C-4,40 -9.5,36 -9.5,27Z" fill="#cdd6de" stroke-width="1.9"/></g><g transform="translate(62 -40) rotate(3) scale(.95) translate(0 -46)"><path d="M-5,0C4,4 7.5,18 7.5,34V53H-3.5C-3.5,46 -5,20 -5,0ZM-3.4,55.5H6.8C6.9,66 7.8,80 8.1,91C8.4,101 -5,101 -4.6,91C-4.2,80 -3.5,66 -3.4,55.5Z" fill="#cdd6de" stroke-width="2.6"/></g><path d="M-6,-34C-14,-54 -34,-62 -46,-86M6,-34C14,-54 34,-62 46,-86" fill="none" stroke-width="6.12"/><path d="M-6,-34C-14,-54 -34,-62 -46,-86M6,-34C14,-54 34,-62 46,-86" fill="none" stroke="#f58a6a" stroke-width="2.38"/><path d="M-13,-10C-24,-19.2 -32,-12 -36,2M-13,0C-24,-6 -32,2 -36,14.4M-13,10C-24,8 -32,17 -36,27.6" fill="none" stroke-width="8.84"/><path d="M-13,-10C-24,-19.2 -32,-12 -36,2M-13,0C-24,-6 -32,2 -36,14.4M-13,10C-24,8 -32,17 -36,27.6" fill="none" stroke="#d9432c" stroke-width="3.74"/><path d="M13,-10C24,-19.2 32,-12 36,2M13,0C24,-6 32,2 36,14.4M13,10C24,8 32,17 36,27.6" fill="none" stroke-width="8.84"/><path d="M13,-10C24,-19.2 32,-12 36,2M13,0C24,-6 32,2 36,14.4M13,10C24,8 32,17 36,27.6" fill="none" stroke="#d9432c" stroke-width="3.74"/><g transform="scale(-1 1)"><path d="M11,-20C22,-22 30,-26 34,-36" fill="none" stroke-width="15.8"/><path d="M11,-20C22,-22 30,-26 34,-36" fill="none" stroke="#d9432c" stroke-width="9"/><path d="M30,-38C22,-46 22,-62 32,-74C36,-68 38,-62 39,-56C41,-62 45,-68 52,-71C56,-58 52,-44 42,-36C38,-33 33,-34 30,-38Z" fill="#d9432c" stroke-width="3.4"/><path d="M31,-44C28,-50 28,-58 31,-64" fill="none" stroke="#f58a6a" stroke-width="4.42"/><path d="M39,-56C39,-52 38,-50 37,-48" fill="none" stroke-width="3.06"/></g><g transform="scale(1 1)"><path d="M11,-20C22,-22 30,-26 34,-36" fill="none" stroke-width="15.8"/><path d="M11,-20C22,-22 30,-26 34,-36" fill="none" stroke="#d9432c" stroke-width="9"/><path d="M30,-38C22,-46 22,-62 32,-74C36,-68 38,-62 39,-56C41,-62 45,-68 52,-71C56,-58 52,-44 42,-36C38,-33 33,-34 30,-38Z" fill="#d9432c" stroke-width="3.4"/><path d="M31,-44C28,-50 28,-58 31,-64" fill="none" stroke="#f58a6a" stroke-width="4.42"/><path d="M39,-56C39,-52 38,-50 37,-48" fill="none" stroke-width="3.06"/></g><path d="M0,-40C10,-36 17,-22 17,-4C17,10 14,20 8,24H-8C-14,20 -17,10 -17,-4C-17,-22 -10,-36 0,-40Z" fill="#d9432c" stroke-width="3.4"/><path d="M-12,-2C-6,4 6,4 12,-2M0,2V20" fill="none" stroke="#9c2415" stroke-width="3.06"/><path d="M-9,-14C-9,-22 -6,-28 -3,-31" fill="none" stroke="#f58a6a" stroke-width="5.1"/><circle cx="-6.5" cy="-33" r="3.2" fill="#2b1733"/><circle cx="-7.3" cy="-34" r="1" fill="#fff"/><circle cx="6.5" cy="-33" r="3.2" fill="#2b1733"/><circle cx="5.7" cy="-34" r="1" fill="#fff"/><g transform="translate(0 -39)"><path d="M-17,2L-21,-21L-10,-11L0,-27L10,-11L21,-21L17,2C6,6 -6,6 -17,2Z" fill="#f8d568" stroke-width="3.4"/><path d="M-15,-3C-6,1 6,1 15,-3" fill="none" stroke="#b31f4f" stroke-width="2.6"/><circle cx="-21" cy="-22" r="3.2" fill="#fdeaa6" stroke-width="2.2"/><circle cx="0" cy="-28" r="3.2" fill="#fdeaa6" stroke-width="2.2"/><circle cx="21" cy="-22" r="3.2" fill="#fdeaa6" stroke-width="2.2"/></g><path d="M-23,-4C-30,6 -34,16 -34,24H34C34,16 30,6 23,-4C15,8 -15,8 -23,-4Z" fill="#fffdf6" stroke-width="3.2"/><path d="M-24,9l2,6h-4Z" fill="#2b1733" stroke="none"/><path d="M-12,12l2,6h-4Z" fill="#2b1733" stroke="none"/><path d="M0,14l2,6h-4Z" fill="#2b1733" stroke="none"/><path d="M12,12l2,6h-4Z" fill="#2b1733" stroke="none"/><path d="M24,9l2,6h-4Z" fill="#2b1733" stroke="none"/><circle cx="0" cy="8" r="4.5" fill="#f8d568" stroke-width="2.6"/>';
PB_ART.lobsterking = () => {
  const ink = '#2b1733', half = `<g transform="translate(30 35.5) scale(.305)">${PB_LOB}</g>`, box = (m, r, w, c) => `<path d="${pbRR(m, r)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  let dm = '', wall = ''; const dd = (x, y) => { dm += `M${r1(x)} ${r1(y - 1)}l.8 1l-.8 1l-.8-1z`; };
  for (let i = 0; i < 10; i++) { dd(6 + i * 5.333, 4.5); dd(6 + i * 5.333, 79.5); } for (let j = 1; j < 14; j++) { dd(4.5, 4.5 + j * 5.357); dd(55.5, 4.5 + j * 5.357); }
  for (let i = 0; i < 8; i++) wall += `M${r1(6 + i * 6.4)} 6h3.2v72h-3.2z`;
  const slices = [14.5, 22, 30, 38, 45.5].map(x => `<g transform="translate(${x} ${r1(42 - (x - 30) * .146)}) rotate(-8) scale(.21)"><ellipse rx="11" ry="9.5" fill="#fdeaa6" stroke-width="3"/><path d="M-6 0H6M0-6V6M-4-4L4 4M4-4L-4 4" fill="none" stroke="#d9a126" stroke-width="1.8"/></g>`).join('');
  return pbRect('#e2f0d6') + `<path d="${wall}" fill="#bfd9ab" opacity=".65"/><g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">` + PB_TURN(half) + `<path d="M5 39.8L55 32.3V44.3L5 51.8Z" fill="#2d56a5" stroke-width="1.1"/><path d="M6 41.6L54 34.5M6 49.5L54 42.5" fill="none" stroke="#f8d568" stroke-width=".8"/>${slices}</g>`
    + [[6, 2.5, '#b31f4f'], [3, 3, '#fffdf6']].map(([m, r, c]) => `<path d="M0 0h60v84H0z${pbRR(m, r)}" fill="${c}" fill-rule="evenodd"/>`).join('') + `<path d="${dm}" fill="#ef7f9b" opacity=".85"/>` + box(6, 2.5, 1, ink) + box(7.3, 1.7, .7, '#d9a441');
};
/* the Stained Glass Pack's three backs (30 December 2026), drawn on 300 by 420, the same from either end: the tortoise and the hare
   (who had plenty of time), two moths at a lamp, and a peacock. PB_VT holds the pieces, worked out beforehand; vtBack leads them,
   puts the light on the glass and lays the frame of gems over the edge (ks its colours), so nothing has to be cut to it */
const PB_VT = {
  tort: '<g transform="translate(-10 -14) rotate(14)"><path d="M-8-6C-9 4-11 10-11 14H8C9 8 8 0 8-6Z" fill="#5f8a36" stroke-width="2.6"/><path d="M-7 13V10M-1 13V10" fill="none" stroke-width="1.8"/></g><g transform="translate(44 -14) rotate(-12)"><path d="M-8-6C-9 4-11 10-11 14H8C9 8 8 0 8-6Z" fill="#5f8a36" stroke-width="2.6"/><path d="M-7 13V10M-1 13V10" fill="none" stroke-width="1.8"/></g><path d="M58-20C66-19 72-16 76-11C69-11 62-11 56-13Z" fill="#86b04a" stroke-width="2.6"/><circle cx="-54" cy="-54" r="20" fill="#f3a51c" stroke-width="2.6"/><circle cx="-54" cy="-54" r="14.5" fill="#ffe08a" stroke-width="1.8"/><path d="M-28-18C-38-16-44-26-45-34C-54-32-68-34-74-42C-78-48-74-52-71-54C-68-66-52-70-42-62C-34-56-32-44-24-38Z" fill="#86b04a" stroke-width="2.6"/><path d="M-73-46C-66-43-58-44-53-49" fill="none" stroke-width="2.1"/><circle cx="-59" cy="-56" r="2.5" fill="#17131f" stroke="none"/><circle cx="-59" cy="-55.5" r="6.5" fill="none" stroke="#5a2a06" stroke-width="2.1"/><path d="M-52.5-56L-41-55" fill="none" stroke="#5a2a06" stroke-width="2.1"/><path d="M-40-30C-37-31-34-34-33-37M-35-24C-32-26-29-29-28-32" fill="none" stroke-width="1.6"/><g stroke-width="2.3"><path d="M-10-14L-16-34L0-50L20-46L26-26L14-14Z" fill="#d5253a"/><path d="M26-26L20-46L34.2-58.4L35-58.2L42.8-53.7L49.3-47.7L54.3-40.6L57.9-32.5L59.3-26Z" fill="#2b5bd0"/><path d="M26-26L59.3-26L59.8-23.5L60-14L14-14Z" fill="#1c9a68"/><path d="M-16-34L-31.5-31.4L-30.7-34.2L-25.9-42.4L-19.5-49.2L-11.8-54.7L-3.1-58.7L3.1-60.3L0-50Z" fill="#3a72e0"/><path d="M0-50L3.1-60.3L6.3-61.2L16-62L26-61L31.1-59.4L20-46Z" fill="#ffc03f"/><path d="M-10-14L-16-34L-31.5-31.4L-33.5-24.7L-34-14Z" fill="#36b077"/></g><path d="M-34-14C-36-44-10-62 16-62C44-62 62-40 60-14Z" fill="none" stroke-width="2.6"/><path d="M-38-14C-38-20-34-21-30-21H56C62-21 66-18 66-13C60-9-32-9-38-14Z" fill="#ffd061" stroke-width="2.6"/><path d="M-18-20V-11M2-21V-10.5M22-21V-10.5M42-21V-11" fill="none" stroke-width="1.8"/><g transform="translate(-24 -14) rotate(-10)"><path d="M-8-6C-9 4-11 10-11 14H8C9 8 8 0 8-6Z" fill="#86b04a" stroke-width="2.6"/><path d="M-7 13V10M-1 13V10" fill="none" stroke-width="1.8"/></g><g transform="translate(32 -14) rotate(10)"><path d="M-8-6C-9 4-11 10-11 14H8C9 8 8 0 8-6Z" fill="#86b04a" stroke-width="2.6"/><path d="M-7 13V10M-1 13V10" fill="none" stroke-width="1.8"/></g><g transform="translate(16 -61) rotate(3)"><path d="M-20-1H18V-6H-20Z" fill="#fbeccb" stroke-width="1.8"/><path d="M-17-6H20V-11H-17Z" fill="#fff7e2" stroke-width="1.8"/><path d="M-20-11H22V-16H-20Z" fill="#f3e0b6" stroke-width="1.8"/><path d="M-17-16H18V-21H-17Z" fill="#fdf0d2" stroke-width="1.8"/><path d="M-20-21H20V-26H-20Z" fill="#f7e7c4" stroke-width="1.8"/><path d="M-3 0V-27H3V0Z" fill="#d5253a" stroke-width="1.6"/><path d="M0-27C-6-35-12-31-1-27C10-31 6-36 0-27" fill="none" stroke="#c3142d" stroke-width="2.3"/></g>',
  hare: '<path d="M-52 0C-62-24-40-46-10-44C20-46 48-34 56-14C60-4 58 0 52 0Z" fill="#e9cf9c" stroke-width="2.6"/><path d="M20-38C30-32 40-18 34 0H56C62-12 50-30 34-38Z" fill="#d9b878" stroke-width="2.6"/><circle cx="60" cy="-8" r="9" fill="#fff7e2" stroke-width="2.6"/><path d="M8 0C2-14 18-24 30-18C40-12 40 0 36 0Z" fill="#fff7e2" stroke-width="2.6"/><path d="M4-1C-4-9 30-12 46-5C50-2 48 2 42 2H8C5 2 4 1 4-1Z" fill="#fff7e2" stroke-width="2.6"/><path d="M-54-6C-60-14-72-14-80-6C-86 2-80 10-70 10H-34C-26 8-26-6-36-10C-42-13-50-11-54-6Z" fill="#fff7e2" stroke-width="2.6"/><path d="M-40-9C-30-26-6-34 14-30C18-29 18-25 14-24C-4-20-20-12-30-3Z" fill="#fff7e2" stroke-width="2.6"/><path d="M-34-9C-24-20-8-27 8-27C-8-22-20-14-28-6Z" fill="#f7a5ba" stroke-width="1.4"/><path d="M-44-10C-40-28-22-44-2-46C2-46 3-42 0-40C-16-32-28-20-32-6Z" fill="#e9cf9c" stroke-width="2.6"/><path d="M-66-1C-63 2-59 2-56-1" fill="none" stroke-width="2.1"/><circle cx="-81" cy="0" r="2.3" fill="#e07593" stroke-width="1.3"/><path d="M-78 5C-75 7-72 7-70 5M-72 0L-90-4M-72 2L-90 5" fill="none" stroke-width="1.2"/><path d="M-36 9C-30 4-14 4-12 8C-14 12-30 13-36 11Z" fill="#fff7e2" stroke-width="2.6"/>',
  race: '<g stroke-width="2"><path d="M109.8 20L80.4 51.6L65.8 51.9L59.1 45.8L58.2 20ZM51.7 100.5L55.3 97.8L91.1 105.2L94.9 140.6L93.1 143L53.7 135.1L48.4 127ZM65.8 51.9L80.4 51.6L106.7 72.2L109.9 91.8L91.1 105.2L55.3 97.8ZM30.2 245L48.3 249.7L48.6 250.4L27.7 259.6ZM167.5 104L174.8 116.8L159.8 142.1L130.3 138.6L127 134.8L130.1 119.7ZM164.4 161.2L186.2 159.2L191.6 184.6L180.2 193.7L179.2 194.2L175 193.5L163.9 182.8L161.5 166.2ZM130.3 138.6L159.8 142.1L164.4 161.2L161.5 166.2L131.3 166.4ZM88.5 233.3L76.1 220.8L80.5 209.5L112.9 223.4Z" fill="#c3142d"/><path d="M125 226.5L136.1 237.2L138.5 253.8L135.6 258.8L113.8 260.8L108.4 235.4L119.8 226.3L120.9 225.8ZM211.5 186.7L223.9 199.3L219.5 210.5L187.1 196.6ZM87.1 400L103.6 361.1L145 369.7L136.3 400ZM138.5 253.8L136.1 237.2L160.7 224.7L181.2 239.1L181.2 239.3L168.7 253.6ZM86.9 267.5L92.1 237L108.4 235.4L113.8 260.8L98.2 272.3ZM20 263L27.7 259.6L23.5 283.7L20 284.1Z" fill="#2b5bd0"/><path d="M280 83.7L271.6 83.8L249.5 69.3L245.4 36.5L280 36.4ZM153.1 84.1L149.5 54.5L155 50.3L196.4 58.9L198.9 71.8L167.3 99.2Z" fill="#cc5410"/><path d="M280 283.3L251.6 293L246.3 284.9L250.4 249.4L280 259.5ZM251.4 169.6L251.7 170.3L237.4 193L233.1 194.3L228.3 179.7ZM207 277L207.1 263.5L216.4 255.2L247.3 243.7L250.4 249.4L246.3 284.9ZM113.8 260.8L135.6 258.8L140.2 277.9L125.2 303.2L109.6 296.7L98.2 272.3ZM280 372.4L240.9 374.2L234.2 368.1L244.7 322.2L248.3 319.5L280 328.6ZM125 226.5L120.9 225.8L119 221.1L132.9 216ZM49.3 302L63 300.4L79.1 314.9L80 334.9L50.5 350.7L28.4 336.2ZM20 284.1L23.5 283.7L31 284.6L49.3 302L28.4 336.2L20 336.3ZM167.1 204.1L158.9 215.2L149.9 209.9Z" fill="#3a72e0"/><path d="M174.8 116.8L190.4 123.3L201.8 147.7L186.2 159.2L164.4 161.2L159.8 142.1ZM280 135.9L276.5 136.3L269 135.4L250.7 118L271.6 83.8L280 83.7Z" fill="#f0b02c"/><path d="M38.3 210.7L62.7 227L48.3 249.7L30.2 245L20 239.1L20 223.8ZM83.6 164.8L89.1 200.7L81 206.8L52.5 178.8L52.7 176.3ZM190.4 123.3L174.8 116.8L167.5 104L167.3 99.2L198.9 71.8L220 85.1L220.9 105.1ZM280 36.4L245.4 36.5L232.4 20L280 20ZM201.8 147.7L190.4 123.3L220.9 105.1L237 119.6L226.6 149L219.1 151.6L213.1 152.5ZM180.2 193.7L191.6 184.6L207.9 183L211.5 186.7L187.1 196.6ZM20 239.1L30.2 245L27.7 259.6L20 263ZM93.1 143L94.9 140.6L127 134.8L130.3 138.6L131.3 166.4L118.8 180.7L92.9 156.6Z" fill="#d5253a"/><path d="M212.9 20L196.4 58.9L155 50.3L163.8 20ZM111.3 92.5L109.9 91.8L106.7 72.2L133.6 51L149.5 54.5L153.1 84.1ZM161.5 166.2L163.9 182.8L139.3 195.3L118.9 181L118.8 180.7L131.3 166.4ZM280 157.1L272.4 160.4L276.5 136.3L280 135.9ZM112.9 223.4L80.5 209.5L81 206.8L89.1 200.7L108.6 194.3L119 220.9ZM20 136.7L48.4 127L53.7 135.1L49.6 170.6L20 160.5ZM48.3 249.7L62.7 227L66.9 225.7L71.7 240.3L48.6 250.4ZM53.7 135.1L93.1 143L92.9 156.6L83.6 164.8L52.7 176.3L49.6 170.6Z" fill="#a80f28"/><path d="M237 119.6L250.7 118L269 135.4L247.7 160.9L226.6 149ZM133.6 51L106.7 72.2L80.4 51.6L109.8 20L115 20ZM207.9 183L213.1 152.5L219.1 151.6L228.3 179.7L211.6 186.8Z" fill="#fa9a48"/><path d="M59.1 45.8L65.8 51.9L55.3 97.8L51.7 100.5L20 91.4L20 47.6ZM175 193.5L179.2 194.2L181 198.9L167.2 204ZM66.9 225.7L76.1 220.8L88.4 233.2L71.7 240.3ZM250.7 118L237 119.6L220.9 105.1L220 85.1L249.5 69.3L271.6 83.8ZM132.9 215.9L141.2 204.8L150.1 210.1ZM89.1 200.7L83.6 164.8L92.9 156.6L118.8 180.7L118.9 181L108.6 194.3ZM52.5 178.8L81 206.8L80.5 209.5L76.1 220.8L66.9 225.7L62.7 227L38.3 210.7L40.2 192.7Z" fill="#b8122b"/><path d="M216.4 255.2L207.1 263.5L181.2 239.3L181.2 239.1L191.4 225.7L210.9 219.3Z" fill="#7fb6ef"/><path d="M20 160.5L49.6 170.6L52.7 176.3L52.5 178.8L40.2 192.7L20 189.4ZM94.9 140.6L91.1 105.2L109.9 91.8L111.3 92.5L130.1 119.7L127 134.8ZM20 91.4L51.7 100.5L48.4 127L20 136.7ZM226.6 149L247.7 160.9L251.4 169.6L228.3 179.7L219.1 151.6ZM119 221.1L108.6 194.3L118.9 181L139.3 195.3L141.2 204.8L132.9 216ZM139.3 195.3L163.9 182.8L175 193.5L167.1 204.1L149.9 209.9L141.2 204.8Z" fill="#e0384a"/><path d="M245.4 36.5L249.5 69.3L220 85.1L198.9 71.8L196.4 58.9L212.9 20L232.4 20ZM251.4 169.6L247.7 160.9L269 135.4L276.5 136.3L272.4 160.4Z" fill="#e0701f"/><path d="M247.5 241.2L219 213.2L219.5 210.5L223.9 199.3L233.1 194.3L237.4 193L261.7 209.4L259.9 227.3ZM48.6 250.4L52.3 259.1L31 284.6L23.5 283.7L27.7 259.6ZM216.4 255.2L210.9 219.3L219 213.2L247.5 241.2L247.3 243.7ZM109.6 296.7L125.2 303.2L132.5 316L132.7 320.8L101.1 348.2L80 334.9L79.1 314.9ZM20 383.6L54.6 383.5L67.6 400L20 400ZM119.8 226.3L108.4 235.4L92.1 237L88.5 233.3L112.9 223.4Z" fill="#1f47b8"/><path d="M135.6 258.8L138.5 253.8L168.7 253.6L169.7 281.4L140.2 277.9ZM20 336.3L28.4 336.2L50.5 350.7L54.6 383.5L20 383.6ZM146.9 335.9L150.6 365.5L145 369.7L103.6 361.1L101.1 348.2L132.7 320.8Z" fill="#9ccbf7"/><path d="M181 198.9L191.4 225.7L181.2 239.1L160.7 224.7L158.9 215.2L167.2 204ZM88.4 233.2L92.1 237L86.9 267.5L80.9 268.4L71.7 240.3ZM136.1 237.2L125 226.5L132.9 215.9L150.1 210.1L158.9 215.2L160.7 224.7ZM205.1 279.4L207 277L246.3 284.9L251.6 293L248.3 319.5L244.7 322.2L208.9 314.8ZM234.2 368.1L219.6 368.4L193.3 347.8L190.1 328.2L208.9 314.8L244.7 322.2ZM140.2 277.9L169.7 281.4L173 285.2L169.9 300.3L132.5 316L125.2 303.2ZM169.9 300.3L188.7 327.5L146.9 335.9L132.7 320.8L132.5 316Z" fill="#2350c2"/><path d="M58.2 20L59.1 45.8L20 47.6L20 20Z" fill="#e8691c"/><path d="M186.2 159.2L201.8 147.7L213.1 152.5L207.9 183L191.6 184.6Z" fill="#e58f12"/><path d="M280 230.6L259.9 227.3L261.7 209.4L280 196.2ZM188.7 327.5L190.1 328.2L193.3 347.8L166.4 369L150.6 365.5L146.9 335.9ZM219.5 210.5L219 213.2L210.9 219.3L191.4 225.7L181.1 199.1L187.1 196.6Z" fill="#7f3dbb"/><path d="M280 181L269.8 175L272.4 160.4L280 157.1ZM169.7 281.4L168.7 253.6L181.2 239.3L207.1 263.5L207 277L205.1 279.4L173 285.2ZM120.9 225.8L119.8 226.3L112.9 223.4L119 220.9ZM280 259.5L250.4 249.4L247.3 243.7L247.5 241.2L259.9 227.3L280 230.6ZM280 328.6L248.3 319.5L251.6 293L280 283.3ZM136.3 400L145 369.7L150.6 365.5L166.4 369L185 400ZM71.7 240.3L80.9 268.4L73.4 271.1L52.3 259.1L48.6 250.4Z" fill="#1a3a9c"/><path d="M163.8 20L155 50.3L149.5 54.5L133.6 51L115 20Z" fill="#ffd061"/><path d="M130.1 119.7L111.3 92.5L153.1 84.1L167.3 99.2L167.5 104ZM20 189.4L40.2 192.7L38.3 210.7L20 223.8Z" fill="#f3a51c"/><path d="M190.2 400L219.6 368.4L234.2 368.1L240.9 374.2L241.8 400ZM251.7 170.3L251.4 169.6L272.4 160.4L269.8 175Z" fill="#6f33aa"/><path d="M280 196.2L261.7 209.4L237.4 193L251.7 170.3L269.8 175L280 181ZM80.9 268.4L86.9 267.5L98.2 272.3L109.6 296.7L79.1 314.9L63 300.4L73.4 271.1Z" fill="#6b2fa3"/><path d="M31 284.6L52.3 259.1L73.4 271.1L63 300.4L49.3 302ZM166.4 369L193.3 347.8L219.6 368.4L190.2 400L185 400Z" fill="#65a2e2"/><path d="M54.6 383.5L50.5 350.7L80 334.9L101.1 348.2L103.6 361.1L87.1 400L67.6 400Z" fill="#b0d7fa"/><path d="M173 285.2L205.1 279.4L208.9 314.8L190.1 328.2L188.7 327.5L169.9 300.3Z" fill="#56238a"/><path d="M241.8 400L240.9 374.2L280 372.4L280 400Z" fill="#86bdf2"/><path d="M228.3 179.7L233.1 194.3L223.9 199.3L211.6 186.8Z" fill="#9250cc"/><path d="M181.1 199.1L179.2 194.2L180.2 193.7L187.1 196.6Z" fill="#f5832f"/></g>',
  roadS: '<path d="M10 267C66 243 102 225 150 210S234 177 290 153" fill="none" stroke-width="25"/><path d="M10 267C66 243 102 225 150 210S234 177 290 153" fill="none" stroke="#fff3d6" stroke-width="19"/><path d="M10 267C66 243 102 225 150 210S234 177 290 153" fill="none" stroke="#46bb7e" stroke-width="19" stroke-dasharray="13 13" stroke-linecap="butt"/><path d="M10 267C66 243 102 225 150 210S234 177 290 153" fill="none" stroke-width="2" transform="translate(3 9.5)"/><path d="M10 267C66 243 102 225 150 210S234 177 290 153" fill="none" stroke-width="2" transform="translate(-3 -9.5)"/>',
  zz: '<path d="m4 0q-1 0-2-1q-1-1-1-1q0-2 1-2l24-40l-17 0q-1 0-2 1q-1 1-1 2q2 0 4 1q2 2 2 3q0 2-1 3q-1 1-2 1q-3 0-5-3q-2-2-2-5q0-3 2-5q2-2 5-2l21 0q3 0 3 2q0 1-1 2l-22 37q3-2 6-2q4 0 8 4q2 2 4 2q1 0 1-1q-1-1-2-3q0-1 0-3q0-1 1-3q0-1 2-1q2 0 4 2q1 2 1 6q0 3-2 5q-3 2-6 2q-3 0-7-3q-4-2-7-2q-3 0-6 2l-2 2z" transform="translate(58 136) scale(0.3)" fill="#fff3d6" stroke-width="16.7" paint-order="stroke"/><path d="m4 0q-1 0-2-1q-1-1-1-1q0-2 1-2l24-40l-17 0q-1 0-2 1q-1 1-1 2q2 0 4 1q2 2 2 3q0 2-1 3q-1 1-2 1q-3 0-5-3q-2-2-2-5q0-3 2-5q2-2 5-2l21 0q3 0 3 2q0 1-1 2l-22 37q3-2 6-2q4 0 8 4q2 2 4 2q1 0 1-1q-1-1-2-3q0-1 0-3q0-1 1-3q0-1 2-1q2 0 4 2q1 2 1 6q0 3-2 5q-3 2-6 2q-3 0-7-3q-4-2-7-2q-3 0-6 2l-2 2z" transform="translate(40 112) scale(0.38)" fill="#fff3d6" stroke-width="13.2" paint-order="stroke"/><path d="m4 0q-1 0-2-1q-1-1-1-1q0-2 1-2l24-40l-17 0q-1 0-2 1q-1 1-1 2q2 0 4 1q2 2 2 3q0 2-1 3q-1 1-2 1q-3 0-5-3q-2-2-2-5q0-3 2-5q2-2 5-2l21 0q3 0 3 2q0 1-1 2l-22 37q3-2 6-2q4 0 8 4q2 2 4 2q1 0 1-1q-1-1-2-3q0-1 0-3q0-1 1-3q0-1 2-1q2 0 4 2q1 2 1 6q0 3-2 5q-3 2-6 2q-3 0-7-3q-4-2-7-2q-3 0-6 2l-2 2z" transform="translate(58 82) scale(0.48)" fill="#fff3d6" stroke-width="10.4" paint-order="stroke"/>',
  rings: '<g stroke-width="2.2"><path d="M150 176L150 132A78 78 0 0 1 195.9 146.9L170 182.5A34 34 0 0 0 150 176Z" fill="#f3a51c"/><path d="M170 182.5L195.9 146.9A78 78 0 0 1 224.2 185.9L182.3 199.5A34 34 0 0 0 170 182.5ZM198.6 149L228.6 111.5A126 126 0 0 1 263.5 155.3L220.3 176.2A78 78 0 0 0 198.6 149Z" fill="#f5832f"/><path d="M182.3 199.5L224.2 185.9A78 78 0 0 1 224.2 234.1L182.3 220.5A34 34 0 0 0 182.3 199.5Z" fill="#e58f12"/><path d="M182.3 220.5L224.2 234.1A78 78 0 0 1 195.9 273.1L170 237.5A34 34 0 0 0 182.3 220.5ZM132.6 134L122 87.2A126 126 0 0 1 178 87.2L167.4 134A78 78 0 0 0 132.6 134Z" fill="#fa9a48"/><path d="M170 237.5L195.9 273.1A78 78 0 0 1 150 288L150 244A34 34 0 0 0 170 237.5Z" fill="#f0b02c"/><path d="M150 244L150 288A78 78 0 0 1 104.2 273.1L130 237.5A34 34 0 0 0 150 244ZM72 210L24 210A126 126 0 0 1 36.5 155.3L79.7 176.2A78 78 0 0 0 72 210Z" fill="#e8691c"/><path d="M130 237.5L104.2 273.1A78 78 0 0 1 75.8 234.1L117.7 220.5A34 34 0 0 0 130 237.5Z" fill="#ffc03f"/><path d="M117.7 220.5L75.8 234.1A78 78 0 0 1 75.8 185.9L117.7 199.5A34 34 0 0 0 117.7 220.5ZM132.6 286L122 332.8A126 126 0 0 1 71.4 308.5L101.4 271A78 78 0 0 0 132.6 286Z" fill="#cc5410"/><path d="M117.7 199.5L75.8 185.9A78 78 0 0 1 104.2 146.9L130 182.5A34 34 0 0 0 117.7 199.5Z" fill="#ffd061"/><path d="M130 182.5L104.2 146.9A78 78 0 0 1 150 132L150 176A34 34 0 0 0 130 182.5ZM220.3 243.8L263.5 264.7A126 126 0 0 1 228.6 308.5L198.6 271A78 78 0 0 0 220.3 243.8Z" fill="#e0701f"/><path d="M167.4 134L178 87.2A126 126 0 0 1 228.6 111.5L198.6 149A78 78 0 0 0 167.4 134ZM198.6 271L228.6 308.5A126 126 0 0 1 178 332.8L167.4 286A78 78 0 0 0 198.6 271Z" fill="#c3142d"/><path d="M220.3 176.2L263.5 155.3A126 126 0 0 1 276 210L228 210A78 78 0 0 0 220.3 176.2ZM101.4 149L71.4 111.5A126 126 0 0 1 122 87.2L132.6 134A78 78 0 0 0 101.4 149Z" fill="#a80f28"/><path d="M228 210L276 210A126 126 0 0 1 263.5 264.7L220.3 243.8A78 78 0 0 0 228 210ZM101.4 271L71.4 308.5A126 126 0 0 1 36.5 264.7L79.7 243.8A78 78 0 0 0 101.4 271Z" fill="#e0384a"/><path d="M167.4 286L178 332.8A126 126 0 0 1 122 332.8L132.6 286A78 78 0 0 0 167.4 286ZM79.7 176.2L36.5 155.3A126 126 0 0 1 71.4 111.5L101.4 149A78 78 0 0 0 79.7 176.2Z" fill="#d5253a"/><path d="M79.7 243.8L36.5 264.7A126 126 0 0 1 24 210L72 210A78 78 0 0 0 79.7 243.8Z" fill="#b8122b"/><path d="M150 84L150 20A190 190 0 0 1 215 31.5L193.1 91.6A126 126 0 0 0 150 84ZM274.1 231.9L337.1 243A190 190 0 0 1 314.5 305L259.1 273A126 126 0 0 0 274.1 231.9ZM106.9 328.4L85 388.5A190 190 0 0 1 27.9 355.6L69 306.5A126 126 0 0 0 106.9 328.4ZM40.9 147L-14.5 115A190 190 0 0 1 27.9 64.5L69 113.5A126 126 0 0 0 40.9 147ZM177 398.1L188.4 477.3A270 270 0 0 1 111.6 477.3L123 398.1A190 190 0 0 0 177 398.1Z" fill="#6b2fa3"/><path d="M193.1 91.6L215 31.5A190 190 0 0 1 272.1 64.5L231 113.5A126 126 0 0 0 193.1 91.6ZM259.1 273L314.5 305A190 190 0 0 1 272.1 355.6L231 306.5A126 126 0 0 0 259.1 273ZM69 306.5L27.9 355.6A190 190 0 0 1-14.5 305L40.9 273A126 126 0 0 0 69 306.5ZM69 113.5L27.9 64.5A190 190 0 0 1 85 31.5L106.9 91.6A126 126 0 0 0 69 113.5ZM228.9 37.2L262.2-35.6A270 270 0 0 1 326.8 6L274.4 66.4A190 190 0 0 0 228.9 37.2ZM-40 210L-120 210A270 270 0 0 1-109.1 133.9L-32.3 156.5A190 190 0 0 0-40 210Z" fill="#7f3dbb"/><path d="M231 113.5L272.1 64.5A190 190 0 0 1 314.5 115L259.1 147A126 126 0 0 0 231 113.5ZM231 306.5L272.1 355.6A190 190 0 0 1 215 388.5L193.1 328.4A126 126 0 0 0 231 306.5ZM40.9 273L-14.5 305A190 190 0 0 1-37.1 243L25.9 231.9A126 126 0 0 0 40.9 273ZM106.9 91.6L85 31.5A190 190 0 0 1 150 20L150 84A126 126 0 0 0 106.9 91.6ZM309.8 312.7L377.1 356A270 270 0 0 1 326.8 414.1L274.4 353.6A190 190 0 0 0 309.8 312.7Z" fill="#56238a"/><path d="M259.1 147L314.5 115A190 190 0 0 1 337.1 177L274.1 188.1A126 126 0 0 0 259.1 147ZM193.1 328.4L215 388.5A190 190 0 0 1 150 400L150 336A126 126 0 0 0 193.1 328.4ZM25.9 231.9L-37.1 243A190 190 0 0 1-37.1 177L25.9 188.1A126 126 0 0 0 25.9 231.9ZM25.6 353.6L-26.8 414.1A270 270 0 0 1-77.1 356L-9.8 312.7A190 190 0 0 0 25.6 353.6Z" fill="#9250cc"/><path d="M274.1 188.1L337.1 177A190 190 0 0 1 337.1 243L274.1 231.9A126 126 0 0 0 274.1 188.1ZM150 336L150 400A190 190 0 0 1 85 388.5L106.9 328.4A126 126 0 0 0 150 336ZM25.9 188.1L-37.1 177A190 190 0 0 1-14.5 115L40.9 147A126 126 0 0 0 25.9 188.1ZM332.3 156.5L409.1 133.9A270 270 0 0 1 420 210L340 210A190 190 0 0 0 332.3 156.5ZM25.6 66.4L-26.8 6A270 270 0 0 1 37.8-35.6L71.1 37.2A190 190 0 0 0 25.6 66.4Z" fill="#6f33aa"/><path d="M177 21.9L188.4-57.2A270 270 0 0 1 262.2-35.6L228.9 37.2A190 190 0 0 0 177 21.9ZM340 210L420 210A270 270 0 0 1 409.1 286.1L332.3 263.5A190 190 0 0 0 340 210ZM-32.3 263.5L-109.1 286.1A270 270 0 0 1-120 210L-40 210A190 190 0 0 0-32.3 263.5ZM71.1 37.2L37.8-35.6A270 270 0 0 1 111.6-57.2L123 21.9A190 190 0 0 0 71.1 37.2Z" fill="#1f47b8"/><path d="M274.4 66.4L326.8 6A270 270 0 0 1 377.1 64L309.8 107.3A190 190 0 0 0 274.4 66.4ZM71.1 382.8L37.8 455.6A270 270 0 0 1-26.8 414.1L25.6 353.6A190 190 0 0 0 71.1 382.8ZM-32.3 156.5L-109.1 133.9A270 270 0 0 1-77.1 64L-9.8 107.3A190 190 0 0 0-32.3 156.5Z" fill="#1a3a9c"/><path d="M309.8 107.3L377.1 64A270 270 0 0 1 409.1 133.9L332.3 156.5A190 190 0 0 0 309.8 107.3ZM274.4 353.6L326.8 414.1A270 270 0 0 1 262.2 455.6L228.9 382.8A190 190 0 0 0 274.4 353.6ZM-9.8 107.3L-77.1 64A270 270 0 0 1-26.8 6L25.6 66.4A190 190 0 0 0-9.8 107.3Z" fill="#3a72e0"/><path d="M332.3 263.5L409.1 286.1A270 270 0 0 1 377.1 356L309.8 312.7A190 190 0 0 0 332.3 263.5ZM123 398.1L111.6 477.3A270 270 0 0 1 37.8 455.6L71.1 382.8A190 190 0 0 0 123 398.1ZM123 21.9L111.6-57.2A270 270 0 0 1 188.4-57.2L177 21.9A190 190 0 0 0 123 21.9Z" fill="#2b5bd0"/><path d="M228.9 382.8L262.2 455.6A270 270 0 0 1 188.4 477.3L177 398.1A190 190 0 0 0 228.9 382.8ZM-9.8 312.7L-77.1 356A270 270 0 0 1-109.1 286.1L-32.3 263.5A190 190 0 0 0-9.8 312.7Z" fill="#2350c2"/></g>',
  moth: '<g transform="translate(150 111) rotate(180) scale(1.5) translate(-50 -48)"><path d="M47 20C42 12 35 7 27 4.5M53 20C58 12 65 7 73 4.5" fill="none" stroke-width="3.8"/><path d="M47 20C42 12 35 7 27 4.5M53 20C58 12 65 7 73 4.5" fill="none" stroke="#fff3d6" stroke-width="1.5"/><path d="M47 33L36 25L33 39L46 50ZM53 33L64 25L67 39L54 50Z" fill="#7fb6ef" stroke-width="1.5"/><path d="M36 25L20 15L20 32L33 39ZM64 25L80 15L80 32L67 39Z" fill="#fff7e2" stroke-width="1.5"/><path d="M20 15L2 11L6 25L20 32ZM80 15L98 11L94 25L80 32Z" fill="#65a2e2" stroke-width="1.5"/><path d="M20 32L6 25L11 39L19 50ZM80 32L94 25L89 39L81 50Z" fill="#fdf0d2" stroke-width="1.5"/><path d="M33 39L20 32L19 50L33 52ZM67 39L80 32L81 50L67 52Z" fill="#86bdf2" stroke-width="1.5"/><path d="M46 53L33 54.5L33 67L47.5 68ZM54 53L67 54.5L67 67L52.5 68Z" fill="#fbeccb" stroke-width="1.5"/><path d="M33 54.5L19 53.5L13 63L33 67ZM67 54.5L81 53.5L87 63L67 67Z" fill="#9ccbf7" stroke-width="1.5"/><path d="M13 63L16 75L27 83L33 67ZM87 63L84 75L73 83L67 67Z" fill="#f3e0b6" stroke-width="1.5"/><path d="M33 67L27 83L36 93L42 80L47.5 68ZM67 67L73 83L64 93L58 80L52.5 68Z" fill="#b0d7fa" stroke-width="1.5"/><path d="M18.8 38a4.2 4.2 0 1 1 8.4 0a4.2 4.2 0 1 1-8.4 0ZM72.8 38a4.2 4.2 0 1 1 8.4 0a4.2 4.2 0 1 1-8.4 0ZM20 70a4 4 0 1 1 8 0a4 4 0 1 1-8 0ZM72 70a4 4 0 1 1 8 0a4 4 0 1 1-8 0Z" fill="#fff3d6" stroke-width="1.5"/><path d="M21.4 38a1.6 1.6 0 1 1 3.2 0a1.6 1.6 0 1 1-3.2 0ZM75.4 38a1.6 1.6 0 1 1 3.2 0a1.6 1.6 0 1 1-3.2 0ZM22.5 70a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1-3 0ZM74.5 70a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1-3 0Z" fill="#17131f" stroke="none"/><path d="M50 27C55 33 55.5 42 55 53C54.5 67 53 78 50 86C47 78 45.5 67 45 53C44.5 42 45 33 50 27Z" fill="#fff3d6" stroke-width="1.7"/><path d="M46 40H54M45.5 48H54.5M45.7 56H54.3M46.3 64H53.7M47.3 72H52.7" fill="none" stroke-width="1.2"/><circle cx="50" cy="24" r="5.5" fill="#fff3d6" stroke-width="1.7"/><path d="M46.8 23a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0ZM50.8 23a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0Z" fill="#17131f" stroke="none"/></g><g transform="translate(60 176) rotate(118) scale(0.46) translate(-50 -48)"><path d="M47 20C42 12 35 7 27 4.5M53 20C58 12 65 7 73 4.5" fill="none" stroke-width="3.8"/><path d="M47 20C42 12 35 7 27 4.5M53 20C58 12 65 7 73 4.5" fill="none" stroke="#fff3d6" stroke-width="1.5"/><path d="M47 33L36 25L33 39L46 50ZM53 33L64 25L67 39L54 50Z" fill="#ee8ba6" stroke-width="2.5"/><path d="M36 25L20 15L20 32L33 39ZM64 25L80 15L80 32L67 39Z" fill="#ffc03f" stroke-width="2.5"/><path d="M20 15L2 11L6 25L20 32ZM80 15L98 11L94 25L80 32Z" fill="#e07593" stroke-width="2.5"/><path d="M20 32L6 25L11 39L19 50ZM80 32L94 25L89 39L81 50Z" fill="#ffd061" stroke-width="2.5"/><path d="M33 39L20 32L19 50L33 52ZM67 39L80 32L81 50L67 52Z" fill="#ec92aa" stroke-width="2.5"/><path d="M46 53L33 54.5L33 67L47.5 68ZM54 53L67 54.5L67 67L52.5 68Z" fill="#f3a51c" stroke-width="2.5"/><path d="M33 54.5L19 53.5L13 63L33 67ZM67 54.5L81 53.5L87 63L67 67Z" fill="#f7a5ba" stroke-width="2.5"/><path d="M13 63L16 75L27 83L33 67ZM87 63L84 75L73 83L67 67Z" fill="#e58f12" stroke-width="2.5"/><path d="M33 67L27 83L36 93L42 80L47.5 68ZM67 67L73 83L64 93L58 80L52.5 68Z" fill="#fbbccb" stroke-width="2.5"/><path d="M18.8 38a4.2 4.2 0 1 1 8.4 0a4.2 4.2 0 1 1-8.4 0ZM72.8 38a4.2 4.2 0 1 1 8.4 0a4.2 4.2 0 1 1-8.4 0ZM20 70a4 4 0 1 1 8 0a4 4 0 1 1-8 0ZM72 70a4 4 0 1 1 8 0a4 4 0 1 1-8 0Z" fill="#fff3d6" stroke-width="1.5"/><path d="M21.4 38a1.6 1.6 0 1 1 3.2 0a1.6 1.6 0 1 1-3.2 0ZM75.4 38a1.6 1.6 0 1 1 3.2 0a1.6 1.6 0 1 1-3.2 0ZM22.5 70a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1-3 0ZM74.5 70a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1-3 0Z" fill="#17131f" stroke="none"/><path d="M50 27C55 33 55.5 42 55 53C54.5 67 53 78 50 86C47 78 45.5 67 45 53C44.5 42 45 33 50 27Z" fill="#fff3d6" stroke-width="1.7"/><path d="M46 40H54M45.5 48H54.5M45.7 56H54.3M46.3 64H53.7M47.3 72H52.7" fill="none" stroke-width="1.2"/><circle cx="50" cy="24" r="5.5" fill="#fff3d6" stroke-width="1.7"/><path d="M46.8 23a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0ZM50.8 23a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0Z" fill="#17131f" stroke="none"/></g><g transform="translate(58 246) rotate(78) scale(0.36) translate(-50 -48)"><path d="M47 20C42 12 35 7 27 4.5M53 20C58 12 65 7 73 4.5" fill="none" stroke-width="3.8"/><path d="M47 20C42 12 35 7 27 4.5M53 20C58 12 65 7 73 4.5" fill="none" stroke="#fff3d6" stroke-width="1.5"/><path d="M47 33L36 25L33 39L46 50ZM53 33L64 25L67 39L54 50Z" fill="#ee8ba6" stroke-width="3.2"/><path d="M36 25L20 15L20 32L33 39ZM64 25L80 15L80 32L67 39Z" fill="#ffc03f" stroke-width="3.2"/><path d="M20 15L2 11L6 25L20 32ZM80 15L98 11L94 25L80 32Z" fill="#e07593" stroke-width="3.2"/><path d="M20 32L6 25L11 39L19 50ZM80 32L94 25L89 39L81 50Z" fill="#ffd061" stroke-width="3.2"/><path d="M33 39L20 32L19 50L33 52ZM67 39L80 32L81 50L67 52Z" fill="#ec92aa" stroke-width="3.2"/><path d="M46 53L33 54.5L33 67L47.5 68ZM54 53L67 54.5L67 67L52.5 68Z" fill="#f3a51c" stroke-width="3.2"/><path d="M33 54.5L19 53.5L13 63L33 67ZM67 54.5L81 53.5L87 63L67 67Z" fill="#f7a5ba" stroke-width="3.2"/><path d="M13 63L16 75L27 83L33 67ZM87 63L84 75L73 83L67 67Z" fill="#e58f12" stroke-width="3.2"/><path d="M33 67L27 83L36 93L42 80L47.5 68ZM67 67L73 83L64 93L58 80L52.5 68Z" fill="#fbbccb" stroke-width="3.2"/><path d="M18.8 38a4.2 4.2 0 1 1 8.4 0a4.2 4.2 0 1 1-8.4 0ZM72.8 38a4.2 4.2 0 1 1 8.4 0a4.2 4.2 0 1 1-8.4 0ZM20 70a4 4 0 1 1 8 0a4 4 0 1 1-8 0ZM72 70a4 4 0 1 1 8 0a4 4 0 1 1-8 0Z" fill="#fff3d6" stroke-width="1.5"/><path d="M21.4 38a1.6 1.6 0 1 1 3.2 0a1.6 1.6 0 1 1-3.2 0ZM75.4 38a1.6 1.6 0 1 1 3.2 0a1.6 1.6 0 1 1-3.2 0ZM22.5 70a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1-3 0ZM74.5 70a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1-3 0Z" fill="#17131f" stroke="none"/><path d="M50 27C55 33 55.5 42 55 53C54.5 67 53 78 50 86C47 78 45.5 67 45 53C44.5 42 45 33 50 27Z" fill="#fff3d6" stroke-width="1.7"/><path d="M46 40H54M45.5 48H54.5M45.7 56H54.3M46.3 64H53.7M47.3 72H52.7" fill="none" stroke-width="1.2"/><circle cx="50" cy="24" r="5.5" fill="#fff3d6" stroke-width="1.7"/><path d="M46.8 23a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0ZM50.8 23a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0Z" fill="#17131f" stroke="none"/></g>',
  lamp: '<circle cx="150" cy="210" r="34" fill="#fff7d8" stroke-width="3"/><path d="M139.2 183.9A16.8 16.8 0 0 1 160.8 183.9A16.8 16.8 0 0 1 176.1 199.2A16.8 16.8 0 0 1 176.1 220.8A16.8 16.8 0 0 1 160.8 236.1A16.8 16.8 0 0 1 139.2 236.1A16.8 16.8 0 0 1 123.9 220.8A16.8 16.8 0 0 1 123.9 199.2A16.8 16.8 0 0 1 139.2 183.9Z" fill="#ffd45e" stroke-width="2"/><g transform="translate(150 210)"><path d="M0 2C-12-6-10-20 0-30C10-20 12-6 0 2Z" fill="#c3142d" stroke-width="1.9"/><g transform="rotate(180)"><path d="M0 2C-12-6-10-20 0-30C10-20 12-6 0 2Z" fill="#c3142d" stroke-width="1.9"/></g><path d="M0-3C-5-8-4-15 0-20C4-15 5-8 0-3Z" fill="#fff3b0" stroke="none"/><g transform="rotate(180)"><path d="M0-3C-5-8-4-15 0-20C4-15 5-8 0-3Z" fill="#fff3b0" stroke="none"/></g></g>',
  wed: '<g stroke-width="1.8"><path d="M150 210L-88 210A238 238 0 0 1-83.4 163.6ZM150 210L241.1-9.9A238 238 0 0 1 282.2 12.1Z" fill="#1f47b8"/><path d="M150 210L-83.4 163.6A238 238 0 0 1-69.9 118.9Z" fill="#1c9a68"/><path d="M150 210L-69.9 118.9A238 238 0 0 1-47.9 77.8ZM150 210L318.3 41.7A238 238 0 0 1 347.9 77.8Z" fill="#1a3a9c"/><path d="M150 210L-47.9 77.8A238 238 0 0 1-18.3 41.7Z" fill="#9250cc"/><path d="M150 210L-18.3 41.7A238 238 0 0 1 17.8 12.1ZM150 210L369.9 118.9A238 238 0 0 1 383.4 163.6Z" fill="#2350c2"/><path d="M150 210L17.8 12.1A238 238 0 0 1 58.9-9.9Z" fill="#12805a"/><path d="M150 210L58.9-9.9A238 238 0 0 1 103.6-23.4Z" fill="#2b5bd0"/><path d="M150 210L103.6-23.4A238 238 0 0 1 150-28Z" fill="#56238a"/><path d="M150 210L150-28A238 238 0 0 1 196.4-23.4Z" fill="#3a72e0"/><path d="M150 210L196.4-23.4A238 238 0 0 1 241.1-9.9Z" fill="#138a60"/><path d="M150 210L282.2 12.1A238 238 0 0 1 318.3 41.7Z" fill="#7f3dbb"/><path d="M150 210L347.9 77.8A238 238 0 0 1 369.9 118.9Z" fill="#36b077"/><path d="M150 210L383.4 163.6A238 238 0 0 1 388 210Z" fill="#6b2fa3"/></g><path d="M116.5 204.1L14.2 186.1M120.6 193L30.6 141M128.2 184L61.4 104.4M138.4 178.1L102.8 80.4M150 176L150 72.1M161.6 178.1L197.2 80.4M171.9 184L238.7 104.4M179.4 193L269.4 141M183.5 204.1L285.8 186.1" fill="none" stroke-width="3.2"/><path d="M116.5 204.1L14.2 186.1M120.6 193L30.6 141M128.2 184L61.4 104.4M138.4 178.1L102.8 80.4M150 176L150 72.1M161.6 178.1L197.2 80.4M171.9 184L238.7 104.4M179.4 193L269.4 141M183.5 204.1L285.8 186.1" fill="none" stroke="#46bb7e" stroke-width="1.3"/><path d="M64.1 107.7C40.6 104.8 26.2 94.4 21.2 81.7C16.8 69.8 35 54.5 46 60.8C57.6 68 65.4 84 64.1 107.7ZM104.3 84.5C83.2 73.8 73.2 59 72.8 45.3C72.8 32.7 95.2 24.6 103.3 34.3C111.8 45 113.6 62.7 104.3 84.5ZM150 76.4C133.8 59.1 129.5 41.8 133.8 28.9C138.1 17 161.9 17 166.2 28.9C170.5 41.8 166.2 59.1 150 76.4ZM195.7 84.5C186.4 62.7 188.2 45 196.7 34.3C204.9 24.6 227.2 32.7 227.2 45.3C226.8 59 216.8 73.8 195.7 84.5ZM235.9 107.7C234.6 84 242.4 68 254 60.8C265 54.5 283.2 69.8 278.8 81.7C273.8 94.4 259.4 104.8 235.9 107.7Z" fill="#36b077" stroke-width="2.2"/><path d="M55.1 96.9C40.6 96.4 30.5 89.4 27.4 80.7C25 72.8 36.6 63.1 43.9 66.8C52 71.3 57.1 82.5 55.1 96.9ZM99.5 71.3C86 65.8 78.9 55.8 79 46.5C79.5 38.3 93.7 33.2 99.3 39.2C105.3 46.2 106.3 58.4 99.5 71.3ZM150 62.4C139.2 52.6 136 40.8 139.2 32.1C142.4 24.6 157.6 24.6 160.8 32.1C164 40.8 160.8 52.6 150 62.4ZM200.5 71.3C193.7 58.4 194.7 46.2 200.7 39.2C206.3 33.2 220.5 38.3 221 46.5C221.1 55.8 214 65.8 200.5 71.3ZM244.9 96.9C242.9 82.5 248 71.3 256.1 66.8C263.4 63.1 275 72.8 272.6 80.7C269.5 89.4 259.4 96.4 244.9 96.9Z" fill="#f3a51c" stroke-width="1.7"/><path d="M49.6 90.3C40.3 91 33.9 85.1 32.1 79.6C31 74.9 37.6 69.3 42 71.2C47.1 74 51.9 81.3 49.6 90.3ZM96.6 63.1C87.6 60.7 83.6 52.9 83.8 47.1C84.4 42.3 92.5 39.3 96 42.7C99.9 47 101.8 55.5 96.6 63.1ZM150 53.7C142.4 48.3 141.4 39.7 143.5 34.3C145.7 30 154.3 30 156.5 34.3C158.6 39.7 157.6 48.3 150 53.7ZM203.5 63.1C198.2 55.5 200.1 47 204 42.7C207.5 39.3 215.6 42.3 216.2 47.1C216.4 52.9 212.4 60.7 203.5 63.1ZM250.5 90.3C248.1 81.3 252.9 74 258 71.2C262.4 69.3 269 74.9 267.9 79.6C266.1 85.1 259.7 91 250.5 90.3Z" fill="#1f47b8" stroke-width="1.5"/><path d="M45.4 85.3C40 85.6 36.5 81.5 38.4 77.1C43.1 75.9 46.6 80.1 45.4 85.3ZM94.3 57.1C89.2 55.5 87.3 50.4 90.6 46.9C95.4 47.5 97.3 52.5 94.3 57.1ZM150 47.2C145.7 44 145.7 38.6 150 36.4C154.3 38.6 154.3 44 150 47.2ZM205.7 57.1C202.7 52.5 204.6 47.5 209.4 46.9C212.7 50.4 210.8 55.5 205.7 57.1ZM254.6 85.3C253.4 80.1 256.9 75.9 261.6 77.1C263.5 81.5 260 85.6 254.6 85.3Z" fill="#3b1664" stroke="none"/><path d="M36.4 78.8h0M88.1 47.8h0M147.3 36.4h0M206.8 46h0M259.5 75.3h0" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M116.7 203.4L53.4 190.8M121.7 191.1L68.1 155.3M131.1 181.7L95.3 128.1M143.4 176.7L130.8 113.4M156.6 176.7L169.2 113.4M168.9 181.7L204.7 128.1M178.3 191.1L231.9 155.3M183.4 203.4L246.6 190.8" fill="none" stroke-width="3.2"/><path d="M116.7 203.4L53.4 190.8M121.7 191.1L68.1 155.3M131.1 181.7L95.3 128.1M143.4 176.7L130.8 113.4M156.6 176.7L169.2 113.4M168.9 181.7L204.7 128.1M178.3 191.1L231.9 155.3M183.4 203.4L246.6 190.8" fill="none" stroke="#46bb7e" stroke-width="1.3"/><path d="M57.2 191.5C39 202.9 22.8 203.7 12.1 197.6C2.3 191.6 6.5 170.5 17.8 168.7C30.1 167.2 44.7 174.1 57.2 191.5ZM71.3 157.4C50.1 161 34.9 155.5 27.3 145.7C20.5 136.5 32.5 118.5 43.7 121.3C55.6 124.5 66.5 136.5 71.3 157.4ZM97.4 131.3C76.5 126.5 64.5 115.6 61.3 103.7C58.5 92.5 76.5 80.5 85.7 87.3C95.5 94.9 101 110.1 97.4 131.3ZM131.5 117.2C114.1 104.7 107.2 90.1 108.7 77.8C110.5 66.5 131.6 62.3 137.6 72.1C143.7 82.8 142.9 99 131.5 117.2ZM168.5 117.2C157.1 99 156.3 82.8 162.5 72.1C168.4 62.3 189.5 66.5 191.3 77.8C192.8 90.1 185.9 104.7 168.5 117.2ZM202.6 131.3C199.1 110.1 204.5 94.9 214.3 87.3C223.5 80.5 241.5 92.5 238.7 103.7C235.5 115.6 223.5 126.5 202.6 131.3ZM228.7 157.4C233.5 136.5 244.4 124.5 256.3 121.3C267.5 118.5 279.5 136.5 272.7 145.7C265.1 155.5 249.9 161 228.7 157.4ZM242.8 191.5C255.3 174.1 269.9 167.2 282.2 168.7C293.5 170.5 297.8 191.6 287.9 197.6C277.2 203.7 261 202.9 242.8 191.5Z" fill="#36b077" stroke-width="2.2"/><path d="M44.7 189.1C34.2 197 23 197.7 15.9 193.3C9.7 189.1 12.4 175.6 19.7 174.1C28 172.7 38 177.7 44.7 189.1ZM60.8 150.4C48 153.6 37.4 150.1 32.5 143.3C28.4 137 36 125.6 43.4 127C51.5 128.9 58.9 137.3 60.8 150.4ZM90.4 120.8C77.3 118.9 68.9 111.5 67 103.4C65.6 96 77 88.4 83.3 92.5C90.1 97.4 93.6 108 90.4 120.8ZM129.1 104.7C117.7 98 112.7 88 114.1 79.7C115.6 72.4 129.1 69.7 133.3 75.9C137.7 83 137 94.2 129.1 104.7ZM170.9 104.7C163.1 94.2 162.3 83 166.7 75.9C170.9 69.7 184.4 72.4 185.9 79.7C187.3 88 182.3 98 170.9 104.7ZM209.6 120.8C206.4 108 209.9 97.4 216.7 92.5C223 88.4 234.4 96 233 103.4C231.1 111.5 222.7 118.9 209.6 120.8ZM239.3 150.4C241.1 137.3 248.5 128.9 256.6 127C264 125.6 271.6 137 267.5 143.3C262.6 150.1 252 153.6 239.3 150.4ZM255.3 189.1C262 177.7 272 172.7 280.3 174.1C287.6 175.6 290.3 189.1 284.1 193.3C277 197.7 265.8 197 255.3 189.1Z" fill="#f3a51c" stroke-width="1.7"/><path d="M37 187.5C30.9 193.3 23 192.7 18.6 189.9C15.1 187.2 16.7 179.5 20.9 178.3C26.1 177.4 33.6 179.9 37 187.5ZM54.2 146C46.4 149 39.3 145.5 36.3 141.1C34.1 137.3 38.5 130.8 42.8 131.3C48 132.4 54 137.6 54.2 146ZM86 114.2C77.6 114 72.4 108 71.3 102.8C70.8 98.5 77.3 94.1 81.1 96.3C85.5 99.3 89 106.4 86 114.2ZM127.5 97C119.9 93.6 117.4 86.1 118.3 80.9C119.5 76.7 127.2 75.1 129.9 78.6C132.7 83 133.3 90.9 127.5 97ZM172.5 97C166.7 90.9 167.3 83 170.1 78.6C172.8 75.1 180.5 76.7 181.7 80.9C182.7 86.1 180.2 93.6 172.5 97ZM214 114.2C211 106.4 214.6 99.3 218.9 96.3C222.7 94.1 229.2 98.5 228.7 102.8C227.6 108 222.4 114 214 114.2ZM245.8 146C246 137.6 252 132.4 257.2 131.3C261.5 130.8 265.9 137.3 263.7 141.1C260.7 145.5 253.7 149 245.8 146ZM263 187.5C266.4 179.9 273.9 177.4 279.1 178.3C283.4 179.5 284.9 187.2 281.4 189.9C277 192.7 269.1 193.3 263 187.5Z" fill="#1f47b8" stroke-width="1.5"/><path d="M31.3 186.4C27.6 189.7 22.8 188.7 21.7 184.5C24.3 181 29.2 182 31.3 186.4ZM49.3 142.7C44.7 144.4 40.7 141.7 41.2 137.3C45 135.1 49.1 137.9 49.3 142.7ZM82.7 109.3C77.9 109.1 75.1 105 77.3 101.2C81.7 100.7 84.4 104.7 82.7 109.3ZM126.4 91.3C122 89.2 121 84.3 124.5 81.7C128.7 82.8 129.7 87.6 126.4 91.3ZM173.6 91.3C170.4 87.6 171.3 82.8 175.5 81.7C179 84.3 178 89.2 173.6 91.3ZM217.3 109.3C215.6 104.7 218.4 100.7 222.7 101.2C224.9 105 222.2 109.1 217.3 109.3ZM250.7 142.7C250.9 137.9 255 135.1 258.8 137.3C259.4 141.7 255.3 144.4 250.7 142.7ZM268.7 186.4C270.9 182 275.7 181 278.4 184.5C277.2 188.7 272.4 189.7 268.7 186.4Z" fill="#3b1664" stroke="none"/><path d="M21.2 186.9h0M39.8 139.3h0M75.3 102.6h0M122.1 82.1h0M173.1 81.2h0M220.7 99.8h0M257.4 135.3h0M277.9 182.1h0" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M117.2 201.2L89.5 193.8M126 186L105.7 165.7M141.2 177.2L133.8 149.5M158.8 177.2L166.2 149.5M174 186L194.3 165.7M182.8 201.2L210.5 193.8" fill="none" stroke-width="3.2"/><path d="M117.2 201.2L89.5 193.8M126 186L105.7 165.7M141.2 177.2L133.8 149.5M158.8 177.2L166.2 149.5M174 186L194.3 165.7M182.8 201.2L210.5 193.8" fill="none" stroke="#46bb7e" stroke-width="1.3"/><path d="M92.6 194.6C76.8 203.1 63.3 202.9 54.6 197.2C46.7 191.7 51.4 174.2 61 173.4C71.3 172.8 83.1 179.4 92.6 194.6ZM108 168C90 167.4 78.4 160.5 73.8 151.2C69.7 142.5 82.5 129.7 91.2 133.8C100.5 138.4 107.4 150 108 168ZM134.6 152.6C119.4 143.1 112.8 131.3 113.4 121C114.2 111.4 131.7 106.7 137.2 114.6C142.9 123.3 143.1 136.8 134.6 152.6ZM165.4 152.6C156.9 136.8 157.1 123.3 162.8 114.6C168.3 106.7 185.8 111.4 186.6 121C187.2 131.3 180.7 143.1 165.4 152.6ZM192 168C192.6 150 199.5 138.4 208.8 133.8C217.5 129.7 230.3 142.5 226.2 151.2C221.6 160.5 210 167.4 192 168ZM207.4 194.6C216.9 179.4 228.7 172.8 239 173.4C248.6 174.2 253.3 191.7 245.4 197.2C236.8 202.9 223.2 203.1 207.4 194.6Z" fill="#36b077" stroke-width="2.2"/><path d="M82.3 191.9C73.1 197.9 63.7 197.9 58 193.9C53.1 190 56.1 178.9 62.3 178C69.3 177.3 77.3 182 82.3 191.9ZM100.5 160.5C89.4 161 81.3 156.4 78.4 150C76.1 144.2 84.2 136.1 90 138.4C96.4 141.3 101 149.4 100.5 160.5ZM131.9 142.3C122 137.3 117.3 129.3 118 122.3C118.9 116.1 130 113.1 133.9 118C137.9 123.7 137.9 133.1 131.9 142.3ZM168.1 142.3C162.1 133.1 162.1 123.7 166.2 118C170 113.1 181.1 116.1 182 122.3C182.7 129.3 178 137.3 168.1 142.3ZM199.5 160.5C199 149.4 203.6 141.3 210 138.4C215.8 136.1 223.9 144.2 221.6 150C218.7 156.4 210.6 161 199.5 160.5ZM217.7 191.9C222.7 182 230.8 177.3 237.7 178C243.9 178.9 246.9 190 242 193.9C236.3 197.9 226.9 197.9 217.7 191.9Z" fill="#f3a51c" stroke-width="1.7"/><path d="M76 190.2C70.5 194.7 64 193.8 60.5 191.1C57.7 188.7 59.4 182.3 63 181.6C67.4 181.1 73.5 183.6 76 190.2ZM95.8 155.8C88.9 157 83.7 152.9 81.9 148.9C80.8 145.4 85.4 140.8 88.9 141.9C92.9 143.7 97 148.9 95.8 155.8ZM130.2 136C123.6 133.5 121.1 127.4 121.6 123C122.3 119.4 128.7 117.7 131.1 120.5C133.8 124 134.7 130.5 130.2 136ZM169.8 136C165.4 130.5 166.3 124 168.9 120.5C171.3 117.7 177.7 119.4 178.4 123C178.9 127.4 176.4 133.5 169.8 136ZM204.2 155.8C203 148.9 207.1 143.7 211.1 141.9C214.6 140.8 219.3 145.4 218.1 148.9C216.4 152.9 211.1 157 204.2 155.8ZM224 190.2C226.5 183.6 232.6 181.1 237 181.6C240.6 182.3 242.3 188.7 239.5 191.1C236 193.8 229.5 194.7 224 190.2Z" fill="#1f47b8" stroke-width="1.5"/><path d="M71.2 188.9C68 191.4 64.1 190.4 63.3 186.8C65.8 184 69.7 185.1 71.2 188.9ZM92.3 152.3C88.3 152.9 85.4 150 86.5 146.5C90 145.4 92.9 148.3 92.3 152.3ZM128.9 131.2C125.1 129.7 124 125.8 126.8 123.3C130.4 124.1 131.4 128 128.9 131.2ZM171.1 131.2C168.6 128 169.6 124.1 173.2 123.3C176 125.8 174.9 129.7 171.1 131.2ZM207.7 152.3C207.1 148.3 210 145.4 213.5 146.5C214.6 150 211.7 152.9 207.7 152.3ZM228.8 188.9C230.3 185.1 234.3 184 236.7 186.8C236 190.4 232 191.4 228.8 188.9Z" fill="#3b1664" stroke="none"/><path d="M62.8 188.8h0M85.1 148h0M124.8 123.9h0M171.3 122.8h0M212 145.1h0M236.2 184.8h0" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M128 214C124 190 132 176 138 164C142 155 140 146 136 140C134 130 142 122 151 123C161 124 166 133 163 142C160 152 166 162 170 174C176 190 176 204 172 214Z" fill="#2b5bd0" stroke-width="2.8"/><path d="M132 200C142 206 158 206 170 198M134 186C143 192 157 192 168 185M139 172C145 177 155 177 163 171" fill="none" stroke-width="1.5"/><path d="M137 133L120 138L137 143C139 140 139 136 137 133Z" fill="#ffd45e" stroke-width="2.2"/><circle cx="147" cy="134" r="5.6" fill="#fff7e2" stroke-width="1.9"/><circle cx="145.5" cy="134.5" r="2.3" fill="#17131f" stroke="none"/><path d="M150 123L143 106M153 123L153 103M156 124L163 107" fill="none" stroke-width="2.2"/><circle cx="142" cy="103" r="4.2" fill="#ffd45e" stroke-width="1.9"/><circle cx="153" cy="100" r="4.2" fill="#ffd45e" stroke-width="1.9"/><circle cx="164" cy="104" r="4.2" fill="#ffd45e" stroke-width="1.9"/>',
  foot: '<path d="M20 210H280" fill="none" stroke-width="13"/><path d="M27.5 206h15.5v8h-15.5zM65.5 206h15.5v8h-15.5zM103.5 206h15.5v8h-15.5zM141.5 206h15.5v8h-15.5zM179.5 206h15.5v8h-15.5zM217.5 206h15.5v8h-15.5zM255.5 206h15.5v8h-15.5z" fill="#c3142d" stroke-width="1.2"/><path d="M46.5 206h15.5v8h-15.5zM84.5 206h15.5v8h-15.5zM122.5 206h15.5v8h-15.5zM160.5 206h15.5v8h-15.5zM198.5 206h15.5v8h-15.5zM236.5 206h15.5v8h-15.5z" fill="#ffc03f" stroke-width="1.2"/><path d="M143.3 198.4A8.4 8.4 0 0 1 156.7 198.4A8.4 8.4 0 0 1 163.4 210A8.4 8.4 0 0 1 156.7 221.6A8.4 8.4 0 0 1 143.3 221.6A8.4 8.4 0 0 1 136.6 210A8.4 8.4 0 0 1 143.3 198.4Z" fill="#c3142d" stroke-width="2.4"/><path d="M146.2 203.4A4.8 4.8 0 0 1 153.8 203.4A4.8 4.8 0 0 1 157.6 210A4.8 4.8 0 0 1 153.8 216.6A4.8 4.8 0 0 1 146.2 216.6A4.8 4.8 0 0 1 142.4 210A4.8 4.8 0 0 1 146.2 203.4Z" fill="#ffd45e" stroke-width="1.5"/>'
};
const vtBack = (body, ks) => {
  const T = { r: ['#c3142d', '#d5253a', '#a80f28', '#e0384a'], b: ['#1f47b8', '#2b5bd0', '#1a3a9c', '#3a72e0'], a: ['#f3a51c', '#ffc03f', '#e58f12', '#ffd061'], g: ['#12805a', '#1c9a68', '#0c6a4b', '#36b077'], v: ['#6b2fa3', '#7f3dbb', '#56238a', '#9250cc'] }, gem = {}, L = '#17131f'; let dots = '';
  const bar = (x, y, len, a) => { const n = Math.round(len / 26), s = len / n, c = [1, 0, -1, 0][a], d = [0, 1, 0, -1][a], at = (u, v) => `${r1(x + u * c - v * d)} ${r1(y + u * d + v * c)}`;
    for (let i = 0; i < n; i++) { const k = T[ks[i % ks.length]][i % 4], u = i * s + 1, w = u + s - 7; gem[k] = (gem[k] || '') + `M${at(u, 0)}L${at(w, 0)}L${at(w, 11)}L${at(u, 11)}z`; dots += `M${at(i * s + s - 2.5, 5.5)}h.01`; } };
  bar(24, 9, 252, 0); bar(276, 411, 252, 2); bar(291, 24, 372, 1); bar(9, 396, 372, 3);
  let g = '', h = ''; for (let i = 0; i < 20; i++) { const x = 34 + (i * 97) % 226, y = 44 + (i * 151) % 320, l = 14 + (i * 7) % 22; (i % 3 ? (g += `M${x} ${y}l${r1(l * .5)} ${-l}`) : (h += `M${x} ${y}l${r1(l * .5)} ${-l}`)); }
  const four = [[16, 16], [284, 16], [16, 404], [284, 404]].map(([x, y]) => `<path d="M${x} ${y - 7}a3.5 3.5 0 0 1 3.5 3.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 0-7a3.5 3.5 0 0 1 3.5-3.5z" fill="#ffd45e" stroke-width="1.4"/>`).join('');
  return pbRect(L) + `<g transform="scale(.2)" stroke="${L}" stroke-linecap="round" stroke-linejoin="round">${body}<path d="${g}" fill="none" stroke="#fff" stroke-width="4" opacity=".12"/><path d="${h}" fill="none" stroke-width="4" opacity=".1"/>`
    + `<path d="M0 0H300V420H0zM30 25a5 5 0 0 0-5 5V390a5 5 0 0 0 5 5H270a5 5 0 0 0 5-5V30a5 5 0 0 0-5-5z" fill="${L}" fill-rule="evenodd" stroke-width="4"/>` + Object.keys(gem).map(k => `<path d="${gem[k]}" fill="${k}" stroke-width="1.3"/>`).join('') + `<path d="${dots}" fill="none" stroke="#fff3d6" stroke-width="4"/>${four}</g>`;
};
const vtTurn = b => `${b}<g transform="rotate(180 150 210)">${b}</g>`;
PB_ART.tortoisehare = () => vtBack(PB_VT.race + PB_VT.roadS + `<g transform="translate(128 176) rotate(-24) scale(1.12)">${PB_VT.tort}</g><g transform="rotate(180 150 210)"><g transform="translate(150 156) rotate(-24) scale(1.08)">${PB_VT.hare}</g>${PB_VT.zz}</g>`, 'rbab');
PB_ART.mothlamp = () => vtBack(PB_VT.rings + vtTurn(PB_VT.moth) + PB_VT.lamp, 'vbvr');
PB_ART.peacock = () => vtBack(vtTurn(PB_VT.wed) + PB_VT.foot, 'gbga');
/* the Once Upon a Nation Pack's three (2 January 2027): flat pictures in a frame of marks. Each picture is drawn over the edge of
   its window and the frame laid on it last, so nothing is cut; the marks go round in turns, a and b, each one path (the shapes
   around 0,0: a dot, a diamond, a star of four and a heart) */
const PB_OUS = { d: 'm-.8 0a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0', k: 'm0-1.1l.9 1.1l-.9 1.1l-.9-1.1z', s: 'm0-1.9q.3 1.6 1.9 1.9q-1.6.3-1.9 1.9q-.3-1.6-1.9-1.9q1.6-.3 1.9-1.9z', h: 'm0 1.1c-1.4-.9-1.7-1.6-1.3-2.1c.5-.5 1.1-.3 1.3.3c.2-.6.8-.8 1.3-.3c.4.5.1 1.2-1.3 2.1z' };
const pbOu = (bg, out, a, ac, b, bc, body) => { const m = ['', '']; const put = (x, y, i) => { m[i % 2] += `M${r1(x)} ${r1(y)}${PB_OUS[i % 2 ? a : b]}`; };
  for (let i = 0; i < 10; i++) { put(6 + i * 5.333, 4.5, i); put(6 + i * 5.333, 79.5, i + 1); } for (let j = 1; j < 14; j++) { put(4.5, 4.5 + j * 5.357, j); put(55.5, 4.5 + j * 5.357, j + 1); }
  return pbRect(bg) + body + `<path fill="${out}" fill-rule="evenodd" d="M0 0H60V84H0ZM9 7Q7 7 7 9V75Q7 77 9 77H51Q53 77 53 75V9Q53 7 51 7Z"/><path d="${m[1]}" fill="${ac}"/><path d="${m[0]}" fill="${bc}"/><rect x=".8" y=".8" width="58.4" height="82.4" rx="3.4" fill="none" stroke="#fdf6e3" stroke-width="1.8"/><rect x="7" y="7" width="46" height="70" rx="2" fill="none" stroke="#2b2138"/><rect x="8.2" y="8.2" width="43.6" height="67.6" rx="1.4" fill="none" stroke="#efb93f" stroke-width=".7"/>`; };
PB_ART.redwolf = () => pbOu('#bcd9b0', '#9c2231', 'd', '#f6b8c6', 'k', '#ffd977', `<rect x="7" y="7" width="46" height="36" fill="#d5ecdf"/><circle cx="30" cy="23" r="17.5" fill="#fbf3c8"/><path d="M7 33C14 29.5 20 31 30 33C40 29 47 30 53 32V43H7Z" fill="#a9d28f"/><g transform="translate(12 40)scale(.46)"><path d="M-4-7H4V3H-4Z" fill="#6b4428"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#3f8a55"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#2b6a45"/></g><g transform="translate(20.5 38)scale(.3)"><path d="M-4-7H4V3H-4Z" fill="#6b4428"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#63a869"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#4b9059"/></g><g transform="translate(48.5 40.5)scale(.49)"><path d="M-4-7H4V3H-4Z" fill="#6b4428"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#3f8a55"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#2b6a45"/></g><g transform="translate(40 38)scale(.32)"><path d="M-4-7H4V3H-4Z" fill="#6b4428"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#63a869"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#4b9059"/></g><path d="M7 39.5C20 37 40 37 53 39.5V43H7Z" fill="#7dbb68"/><path d="M9.5 13.5C9.5 11.8 11.5 11.3 12.5 12.3C13.3 10.5 16 10.7 16.3 12.5C17.8 12.3 18.3 14.5 16.5 14.5H10.5C9.8 14.5 9.5 14 9.5 13.5ZM43.5 16C43.5 14.6 45 14.2 45.8 15C46.5 13.6 48.7 13.8 49 15.2C50.3 15 50.6 16.8 49.3 16.8H44.3C43.8 16.8 43.5 16.5 43.5 16Z" fill="#fff"/><g transform="translate(30 24.3)scale(.292)"><path d="M0 24C26 22 44 38 50 74H-50C-44 38-26 22 0 24Z" fill="#d23b36" stroke="#2b2138" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 26C31 30 44 45 48.6 72.6H24C27 54 23 36 12 26Z" fill="#a3262f"/><path d="M-20 29C-34 36-43 50-46.5 70H-41C-38 52-32 39-20 29Z" fill="#ee7466"/><path d="M-9 36C-13 48-15 60-15 72M8 36C12 48 14 60 14 72" fill="none" stroke="#7c1a27" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5-52C27-46 39-24 35.5 2C33 21 22 32 0 36C-22 32-33 21-35.5 2C-38-22-24-46 5-52Z" fill="#d23b36" stroke="#2b2138" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M5.5-50.6C26-45 37.6-24 34.2 2C32 19.5 21.5 30.5 2 34.5C18 28 27 16 27.5 0C28-20 20-39 5.5-50.6Z" fill="#a3262f"/><path d="M-8-45.5C-24-38-34.5-21-33.5 0C-33 6-31.5 11.5-29 16C-31-6-25-30-8-45.5Z" fill="#ee7466"/><path d="M0-35C19-35 29-18 27 2C25 19 14 29 0 30C-14 29-25 19-27 2C-29-18-19-35 0-35Z" fill="#fff6e0" stroke="#2b2138" stroke-width="2.16" stroke-linejoin="round" stroke-linecap="round"/><path d="M1.4e-15-26L1.6e-15-30M8-24.5L9.1-28.2M15.1-20.2L17.2-23.2M20.4-13.5L23.1-15.5M23.2-5.4L26.3-6.1M23.2 3.3L26.3 3.9M20.4 11.4L23.1 13.4M15.1 18.1L17.2 21.1M8 22.4L9.1 26.1M1.4e-15 23.9L1.6e-15 27.8M-8 22.4L-9.1 26.1M-15.1 18.1L-17.2 21.1M-20.4 11.4L-23.1 13.4M-23.2 3.3L-26.3 3.9M-23.2-5.4L-26.3-6.1M-20.4-13.5L-23.1-15.5M-15.1-20.2L-17.2-23.2M-8-24.5L-9.1-28.2" fill="none" stroke="#b99c6b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M0-28C14.5-28 22-14 21 2C20 15.5 11 24 0 24.5C-11 24-20 15.5-21 2C-22-14-14.5-28 0-28Z" fill="#f8d3ab" stroke="#2b2138" stroke-width="2.16" stroke-linejoin="round" stroke-linecap="round"/><path d="M19.6-4C21 13 12 23 1 23.2C9 18.5 14.5 10 15-3Z" fill="#e7b185"/><path d="M0-28C14.5-28 22-14 21 0C14-3 7.5-9.5 4-18C-2-8.5-12-3-21 0C-22-14-14.5-28 0-28Z" fill="#6b3f26" stroke="#2b2138" stroke-width="2.03" stroke-linejoin="round" stroke-linecap="round"/><path d="M4-21C7-13 12-8 18-5M1-23C-5-13-12-8-18-5M-1-25.5C-8-20-14-14-17.5-9M6-25C12-20 16-15 18-10" fill="none" stroke="#9a6238" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-8.6" cy="4.5" rx="2.9" ry="3.8" fill="#2b2138"/><ellipse cx="8.6" cy="4.5" rx="2.9" ry="3.8" fill="#2b2138"/><circle cx="-9.6" cy="3" r="1.15" fill="#fff"/><circle cx="7.6" cy="3" r="1.15" fill="#fff"/><path d="M-12.5-1.5C-10.5-3.5-7.5-3.5-5.5-2.2M12.5-1.5C10.5-3.5 7.5-3.5 5.5-2.2" fill="none" stroke="#2b2138" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-13.3" cy="11" rx="3.4" ry="2.2" fill="#f0736a" opacity=".65"/><ellipse cx="13.3" cy="11" rx="3.4" ry="2.2" fill="#e85f5c" opacity=".65"/><path d="M-.8 8.5C.6 9.6 1.6 9.5 2 8.8" fill="none" stroke="#b0714a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-5.5 13.5C-2.5 15 2.5 15 5.5 13.5C5 18.5 2.5 20 0 20C-2.5 20-5 18.5-5.5 13.5Z" fill="#8c2330" stroke="#2b2138" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M-2.8 18C-1 16.7 1.3 16.7 3 18C2 19.2-1.8 19.2-2.8 18Z" fill="#f0736a"/><g transform="translate(0 35)scale(.62)"><path d="M-3 3L-10 17L-4 15L-1 19L1 5ZM3 3L10 17L4 15L1 19L-1 5Z" fill="#e6d2a4" stroke="#2b2138" stroke-width="3.48" stroke-linejoin="round" stroke-linecap="round"/><path d="M0 0C-8-10-20-12-22-5C-23 2-20 9-14 8C-8 7-3 4 0 0ZM0 0C8-10 20-12 22-5C23 2 20 9 14 8C8 7 3 4 0 0Z" fill="#fff6e0" stroke="#2b2138" stroke-width="3.48" stroke-linejoin="round" stroke-linecap="round"/><path d="M-5-1C-10-4-14-5-17-4M-5 1.5C-10 3-13 4-16 3M5-1C10-4 14-5 17-4M5 1.5C10 3 13 4 16 3" fill="none" stroke="#2b2138" stroke-width="1.74" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M-4-4.5H4Q5 0 4 4.5H-4Q-5 0-4-4.5Z" fill="#fff6e0" stroke="#2b2138" stroke-width="3.48" stroke-linejoin="round" stroke-linecap="round"/></g></g><g transform="rotate(180 30 42)"><rect x="7" y="7" width="46" height="36" fill="#27346f"/><circle cx="30" cy="24" r="19.5" fill="#35458a"/><circle cx="30" cy="24" r="16.5" fill="#ffeeb5"/><circle cx="20" cy="15.5" r="1.7" fill="#f1d98d"/><circle cx="42.7" cy="20" r="1.5" fill="#f1d98d"/><path d="M10.5 10.2Q10.7 11.3 11.8 11.5Q10.7 11.7 10.5 12.8Q10.3 11.7 9.2 11.5Q10.3 11.3 10.5 10.2ZM13.8 17.6Q13.9 18.4 14.7 18.5Q13.9 18.6 13.8 19.4Q13.7 18.6 12.9 18.5Q13.7 18.4 13.8 17.6ZM48.8 9.6Q49 10.5 49.9 10.7Q49 10.9 48.8 11.8Q48.6 10.9 47.7 10.7Q48.6 10.5 48.8 9.6ZM45.5 12.3Q45.6 12.9 46.2 13Q45.6 13.1 45.5 13.7Q45.4 13.1 44.8 13Q45.4 12.9 45.5 12.3ZM50 19.2Q50.1 19.9 50.8 20Q50.1 20.1 50 20.8Q49.9 20.1 49.2 20Q49.9 19.9 50 19.2ZM16.5 9.6Q16.6 10.2 17.2 10.3Q16.6 10.4 16.5 11Q16.4 10.4 15.8 10.3Q16.4 10.2 16.5 9.6Z" fill="#ffe9a6"/><path d="M7 34C15 31 22 32 30 34C38 31 46 31.5 53 33.5V43H7Z" fill="#2c5570"/><g transform="translate(12 41)scale(.47)"><path d="M-4-7H4V3H-4Z" fill="#24324f"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#2f6b66"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#1f4a54"/></g><g transform="translate(20 39)scale(.3)"><path d="M-4-7H4V3H-4Z" fill="#24324f"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#3b7a78"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#2c6169"/></g><g transform="translate(48.5 41)scale(.47)"><path d="M-4-7H4V3H-4Z" fill="#24324f"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#2f6b66"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#1f4a54"/></g><g transform="translate(40.5 39)scale(.3)"><path d="M-4-7H4V3H-4Z" fill="#24324f"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C12-3-12-3-28-8C-22-11-16-16-12-24L-23-25C-17-29-12-35-8-42L-14-43C-8-47-3-54 0-62Z" fill="#3b7a78"/><path d="M0-62C3-54 8-47 14-43L8-42C12-35 17-29 23-25L12-24C16-16 22-11 28-8C20-5 11-4 3-4C8-12 6-19 2-25L7-27C5-34 3-39 1-43L4-45C2-51 1-56 0-62Z" fill="#2c6169"/></g><g transform="translate(30 26.4)scale(.262)"><path d="M0 26C26 24 42 34 50 58H-50C-42 34-26 24 0 26Z" fill="#efe4f2" stroke="#2b2138" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M14 28C32 31 42 41 48 56.6H27C28 46 24 36 14 28Z" fill="#cdbcd9"/><path d="M-38 50C-34 48-30 48-27 50M-26 40C-22 38-18 38-15 40M26 42C29 40 32 41 34 43" fill="none" stroke="#b39fc6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14-40C15-52 21-63 31-69C38-59 41-46 38-33Z" fill="#7d7f95" stroke="#2b2138" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M21-42C22-50 26-57 31-62C34.5-54 36-46 34.5-37Z" fill="#3f3550"/><g transform="scale(-1 1)"><path d="M14-40C15-52 21-63 31-69C38-59 41-46 38-33Z" fill="#7d7f95" stroke="#2b2138" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M21-42C22-50 26-57 31-62C34.5-54 36-46 34.5-37Z" fill="#3f3550"/></g><path d="M31-67C37-58 40-46 37-34L33-37C36-46 35-57 31-67Z" fill="#5c5e77"/><path d="M0-54C27-54 43-34 42-8C41 8 36 18 28 26H-28C-36 18-41 8-42-8C-43-34-27-54 0-54Z" fill="#f29bb0" stroke="#2b2138" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M14-51.5C31-45 41.5-28 40.7-8C40 7 35 17 27.5 24.7H20C34 8 35-28 14-51.5Z" fill="#d66d8c"/><path d="M-16-48C-30-41-38.5-26-38.5-9C-37-26-29-39-16-48Z" fill="#fbc9d3"/><path d="M-20.9-40a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0M-6.9-46.5a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0M8.1-45a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0M21.1-37.5a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0M-32.9-27a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0M31.1-24a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0" fill="#fff6e0"/><path d="M-36.2 5.7A4.9 4.9 0 0 1-37-3A4.9 4.9 0 0 1-35.7-11.7A4.9 4.9 0 0 1-32.4-19.8A4.9 4.9 0 0 1-27.3-26.9A4.9 4.9 0 0 1-20.7-32.7A4.9 4.9 0 0 1-12.9-36.7A4.9 4.9 0 0 1-4.4-38.7A4.9 4.9 0 0 1 4.4-38.7A4.9 4.9 0 0 1 12.9-36.7A4.9 4.9 0 0 1 20.7-32.7A4.9 4.9 0 0 1 27.3-26.9A4.9 4.9 0 0 1 32.4-19.8A4.9 4.9 0 0 1 35.7-11.7A4.9 4.9 0 0 1 37-3A4.9 4.9 0 0 1 36.2 5.7C34 16 24 24 0 26C-24 24-34 16-36.2 5.7Z" fill="#fff6e0" stroke="#2b2138" stroke-width="2.16" stroke-linejoin="round" stroke-linecap="round"/><path d="M-26.4 3.6L-33.3 5.1M-27-2.8L-34-2.9M-26.1-9.1L-32.8-10.9M-23.7-15L-29.8-18.4M-19.9-20.2L-25.1-24.9M-15.1-24.4L-19-30.2M-9.4-27.3L-11.9-33.9M-3.2-28.8L-4-35.8M3.2-28.8L4-35.8M9.4-27.3L11.9-33.9M15.1-24.4L19-30.2M19.9-20.2L25.1-24.9M23.7-15L29.8-18.4M26.1-9.1L32.8-10.9M27-2.8L34-2.9M26.4 3.6L33.3 5.1" fill="none" stroke="#b99c6b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M0-30C14-30 24-23 27-9C29-3 33 2 37 5L28 7C29 11 31 14 33 17L23 17C17 26 9 33 0 33C-9 33-17 26-23 17L-33 17C-31 14-29 11-28 7L-37 5C-33 2-29-3-27-9C-24-23-14-30 0-30Z" fill="#8f91a8" stroke="#2b2138" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M8-29.4C17.5-27.5 23.5-20 25.7-9C27.5-3 30.5 1.3 33.5 4L26.3 6C27 10 28.5 13 30.2 15.6L22.2 15.7C17 23.5 9 31 1 31.6C10 22 17 10 17.5-3C18-13 14-23 8-29.4Z" fill="#6a6c86"/><path d="M-4-28.5L0-10L4-28.5Z" fill="#5c5e77"/><path d="M0 3C6-7 17-8 23.5-2C24 9 15 20 0 22C-15 20-24 9-23.5-2C-17-8-6-7 0 3Z" fill="#d3d5e1"/><path d="M0 3C6-7 17-8 23.5-2C24 9 15 20 0 22C9 17 12 9 9 1Z" fill="#b4b7ca"/><path d="M5-4.5C8-11.5 15.5-13.5 22-9.5C19-3 11-1 5-4.5Z" fill="#ffd24d" stroke="#2b2138" stroke-width="1.89" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="13" cy="-7" rx="1.7" ry="3.5" fill="#2b2138"/><path d="M3.5-9.5C8-16.5 16-18.5 24-14" fill="none" stroke="#2b2138" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><g transform="scale(-1 1)"><path d="M5-4.5C8-11.5 15.5-13.5 22-9.5C19-3 11-1 5-4.5Z" fill="#ffd24d" stroke="#2b2138" stroke-width="1.89" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="13" cy="-7" rx="1.7" ry="3.5" fill="#2b2138"/><path d="M3.5-9.5C8-16.5 16-18.5 24-14" fill="none" stroke="#2b2138" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="-14.2" cy="-8.6" r=".95" fill="#fff"/><circle cx="12" cy="-8.6" r=".95" fill="#fff"/><path d="M0 1C8 1 11.5 8 11.5 14.5C11.5 23 6 29 0 29C-6 29-11.5 23-11.5 14.5C-11.5 8-8 1 0 1Z" fill="#eceef4" stroke="#2b2138" stroke-width="2.16" stroke-linejoin="round" stroke-linecap="round"/><path d="M5 2.6C9 5 10.4 10 10.4 14.5C10.4 22 6 27.5 1 27.9C6.5 21 8 10 5 2.6Z" fill="#c6c9d8"/><path d="M-12.5 15C-8 20-3 19.5 0 15.5C3 19.5 8 20 12.5 15C12 22.5 7 26.5 0 26.5C-7 26.5-12 22.5-12.5 15Z" fill="#6b1626" stroke="#2b2138" stroke-width="1.89" stroke-linejoin="round" stroke-linecap="round"/><path d="M-4.5 24.8C-2 22 3 22 5 24.6C2 26-2 26-4.5 24.8Z" fill="#f0736a"/><path d="M-9.8 17.3L-7.6 22L-5.2 18.5ZM9.8 17.3L7.6 22L5.2 18.5Z" fill="#fff"/><path d="M-7 4C-3.5 .5 3.5 .5 7 4C7 8.5 3 11.5 0 11.5C-3 11.5-7 8.5-7 4Z" fill="#2b2138" stroke="#2b2138" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M0 11V15.5" fill="none" stroke="#2b2138" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-2.5" cy="4.3" rx="2" ry="1.1" fill="#fff" opacity=".7"/><path d="M-6.7 13.2a.8 .8 0 1 0 1.5 0a.8 .8 0 1 0-1.5 0M-8.9 11a.7 .7 0 1 0 1.4 0a.7 .7 0 1 0-1.4 0M5.3 13.2a.8 .8 0 1 0 1.5 0a.8 .8 0 1 0-1.5 0M7.5 11a.7 .7 0 1 0 1.4 0a.7 .7 0 1 0-1.4 0" fill="#2b2138"/><g transform="translate(0 39)scale(.66)"><path d="M-3 3L-10 17L-4 15L-1 19L1 5ZM3 3L10 17L4 15L1 19L-1 5Z" fill="#d66d8c" stroke="#2b2138" stroke-width="3.27" stroke-linejoin="round" stroke-linecap="round"/><path d="M0 0C-8-10-20-12-22-5C-23 2-20 9-14 8C-8 7-3 4 0 0ZM0 0C8-10 20-12 22-5C23 2 20 9 14 8C8 7 3 4 0 0Z" fill="#f29bb0" stroke="#2b2138" stroke-width="3.27" stroke-linejoin="round" stroke-linecap="round"/><path d="M-5-1C-10-4-14-5-17-4M-5 1.5C-10 3-13 4-16 3M5-1C10-4 14-5 17-4M5 1.5C10 3 13 4 16 3" fill="none" stroke="#2b2138" stroke-width="1.64" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M-4-4.5H4Q5 0 4 4.5H-4Q-5 0-4-4.5Z" fill="#f29bb0" stroke="#2b2138" stroke-width="3.27" stroke-linejoin="round" stroke-linecap="round"/></g></g></g><g transform="rotate(-8 30 42)"><path d="M-3 44.5H63V47.3H-3Z" fill="#2b2138" opacity=".28"/><path d="M-3 38H63V46H-3Z" fill="#fff6e0" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><path d="M-3 39.4H63M-3 44.6H63" fill="none" stroke="#e0a92f" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(2.5 42.3)scale(.235)"><path d="M-11-3H11L8 9H-8Z" fill="#a8693a" stroke="#2b2138" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M3-1.8H9.7L7.1 7.8H2Z" fill="#7f4a28"/><path d="M-9.5 1.5H9.5M-8.5 5H8.5M-4-2.5L-3.5 8M1.5-2.5V8" fill="none" stroke="#5c3521" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8-3.5C-7-8-2-8 0-5C3-9 8-7 8-3.5Z" fill="#fff6e0" stroke="#2b2138" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M-9.5-3C-9.5-14.5 9.5-14.5 9.5-3" fill="none" stroke="#2b2138" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(13.5 42.4)scale(.21)"><path d="M0 8C-10 1-12-7-6.5-10C-3-11.5-.8-9.5 0-7C.8-9.5 3-11.5 6.5-10C12-7 10 1 0 8Z" fill="#d23b36" stroke="#2b2138" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M4.5-9.6C10-8.5 10.5-1 1 6.3C6 0 7-5 4.5-9.6Z" fill="#a3262f"/><ellipse cx="-5" cy="-6.3" rx="2" ry="1.4" fill="#fff" opacity=".75" transform="rotate(-30 -5 -6.3)"/></g><g transform="translate(24.5 42.3)scale(.235)"><path d="M-11-3H11L8 9H-8Z" fill="#a8693a" stroke="#2b2138" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M3-1.8H9.7L7.1 7.8H2Z" fill="#7f4a28"/><path d="M-9.5 1.5H9.5M-8.5 5H8.5M-4-2.5L-3.5 8M1.5-2.5V8" fill="none" stroke="#5c3521" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8-3.5C-7-8-2-8 0-5C3-9 8-7 8-3.5Z" fill="#fff6e0" stroke="#2b2138" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M-9.5-3C-9.5-14.5 9.5-14.5 9.5-3" fill="none" stroke="#2b2138" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(35.5 42.4)scale(.21)"><path d="M0 8C-10 1-12-7-6.5-10C-3-11.5-.8-9.5 0-7C.8-9.5 3-11.5 6.5-10C12-7 10 1 0 8Z" fill="#d23b36" stroke="#2b2138" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M4.5-9.6C10-8.5 10.5-1 1 6.3C6 0 7-5 4.5-9.6Z" fill="#a3262f"/><ellipse cx="-5" cy="-6.3" rx="2" ry="1.4" fill="#fff" opacity=".75" transform="rotate(-30 -5 -6.3)"/></g><g transform="translate(46.5 42.3)scale(.235)"><path d="M-11-3H11L8 9H-8Z" fill="#a8693a" stroke="#2b2138" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M3-1.8H9.7L7.1 7.8H2Z" fill="#7f4a28"/><path d="M-9.5 1.5H9.5M-8.5 5H8.5M-4-2.5L-3.5 8M1.5-2.5V8" fill="none" stroke="#5c3521" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8-3.5C-7-8-2-8 0-5C3-9 8-7 8-3.5Z" fill="#fff6e0" stroke="#2b2138" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M-9.5-3C-9.5-14.5 9.5-14.5 9.5-3" fill="none" stroke="#2b2138" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(57.5 42.4)scale(.21)"><path d="M0 8C-10 1-12-7-6.5-10C-3-11.5-.8-9.5 0-7C.8-9.5 3-11.5 6.5-10C12-7 10 1 0 8Z" fill="#d23b36" stroke="#2b2138" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M4.5-9.6C10-8.5 10.5-1 1 6.3C6 0 7-5 4.5-9.6Z" fill="#a3262f"/><ellipse cx="-5" cy="-6.3" rx="2" ry="1.4" fill="#fff" opacity=".75" transform="rotate(-30 -5 -6.3)"/></g></g>`);
PB_ART.twelve = () => pbOu('#232a5c', '#efb93f', 'd', '#9c2231', 's', '#232a5c', `<path d="M8.2 51.4a.3 .3 0 1 0 .6 0a.3 .3 0 1 0-.6 0M38.1 11.5a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M47.9 46.1a.3 .3 0 1 0 .6 0a.3 .3 0 1 0-.6 0M47.3 50.8a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M10.7 21.6a.3 .3 0 1 0 .6 0a.3 .3 0 1 0-.6 0M47.3 11.5a.3 .3 0 1 0 .6 0a.3 .3 0 1 0-.6 0M14.8 12.6a.3 .3 0 1 0 .6 0a.3 .3 0 1 0-.6 0M50.9 19.1a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0" fill="#fff" opacity=".85"/><path d="M7 7H19C15 9 11 13 9.5 19C9 22 8 24 7 25Z" fill="#1c2250"/><circle cx="30" cy="33.6" r="23.5" fill="#ffe08a" opacity=".12"/><circle cx="30" cy="33.6" r="21.3" fill="#ffe08a" opacity=".2"/><path d="M45.8 58V51.5H49.2V58Z" fill="#3d4f95"/><path d="M47.9 58V51.5H49.2V58Z" fill="#32427f"/><path d="M45.2 51.5L47.5 47.5L49.8 51.5Z" fill="#5668b5"/><path d="M47.5 47.5L49.8 51.5H47.9Z" fill="#46579f"/><path d="M47.1 54.2v-.9a.4 .4 0 0 1 .8 0v.9z" fill="#ffd977"/><path d="M49.8 59V54.6H52.8V59Z" fill="#3d4f95"/><path d="M51.7 59V54.6H52.8V59Z" fill="#32427f"/><path d="M49.2 54.6L51.3 51.4L53.4 54.6Z" fill="#5668b5"/><path d="M51.3 51.4L53.4 54.6H51.7Z" fill="#46579f"/><path d="M50.9 57.3v-.9a.4 .4 0 0 1 .8 0v.9z" fill="#ffd977"/><path d="M42.3 58.5V54.5H45.1V58.5Z" fill="#3d4f95"/><path d="M44.1 58.5V54.5H45.1V58.5Z" fill="#32427f"/><path d="M41.7 54.5L43.7 51.7L45.7 54.5Z" fill="#5668b5"/><path d="M43.7 51.7L45.7 54.5H44.1Z" fill="#46579f"/><path d="M43.3 57.2v-.9a.4 .4 0 0 1 .8 0v.9z" fill="#ffd977"/><path d="M10.9 59V53.5H14.1V59Z" fill="#3d4f95"/><path d="M12.9 59V53.5H14.1V59Z" fill="#32427f"/><path d="M10.3 53.5L12.5 49.9L14.7 53.5Z" fill="#5668b5"/><path d="M12.5 49.9L14.7 53.5H12.9Z" fill="#46579f"/><path d="M12.1 56.2v-.9a.4 .4 0 0 1 .8 0v.9z" fill="#ffd977"/><path d="M7.7 59.5V55.7H10.3V59.5Z" fill="#3d4f95"/><path d="M9.3 59.5V55.7H10.3V59.5Z" fill="#32427f"/><path d="M7.1 55.7L9 52.9L10.9 55.7Z" fill="#5668b5"/><path d="M9 52.9L10.9 55.7H9.3Z" fill="#46579f"/><path d="M8.6 58.4v-.9a.4 .4 0 0 1 .8 0v.9z" fill="#ffd977"/><path d="M14.7 59V55.6H17.3V59Z" fill="#3d4f95"/><path d="M16.3 59V55.6H17.3V59Z" fill="#32427f"/><path d="M14.1 55.6L16 53L17.9 55.6Z" fill="#5668b5"/><path d="M16 53L17.9 55.6H16.3Z" fill="#46579f"/><path d="M15.6 58.3v-.9a.4 .4 0 0 1 .8 0v.9z" fill="#ffd977"/><path d="M7 60C15 56.5 23 58.5 30 58.2C38 58 46 57 53 59V78H7Z" fill="#3d6b5e"/><path d="M7 65.5C16 62 23 64 30 64C40 64 46 62 53 64.5V78H7Z" fill="#2f5650"/><path d="M7 60C15 56.5 23 58.5 30 58.2C38 58 46 57 53 59" fill="none" stroke="#2b2138" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round"/><path d="M24.8 58.5H35.2L35.7 59.8H24.3Z" fill="#fbeed0"/><path d="M24.3 59.8H35.7V60.8H24.3Z" fill="#d9bf8c"/><path d="M27.5 58.5H32.5L32.7 59.8H27.3Z" fill="#d23b36"/><path d="M27.3 59.8H32.7V60.8H27.3Z" fill="#9c2231"/><path d="M24.3 59.8H35.7" fill="none" stroke="#2b2138" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M24 60.8H36L36.6 62.3H23.4Z" fill="#fbeed0"/><path d="M23.4 62.3H36.6V63.5H23.4Z" fill="#d9bf8c"/><path d="M27.1 60.8H32.9L33.2 62.3H26.8Z" fill="#d23b36"/><path d="M26.8 62.3H33.2V63.5H26.8Z" fill="#9c2231"/><path d="M23.4 62.3H36.6" fill="none" stroke="#2b2138" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M23 63.5H37L37.6 65.3H22.4Z" fill="#fbeed0"/><path d="M22.4 65.3H37.6V66.7H22.4Z" fill="#d9bf8c"/><path d="M26.6 63.5H33.4L33.7 65.3H26.3Z" fill="#d23b36"/><path d="M26.3 65.3H33.7V66.7H26.3Z" fill="#9c2231"/><path d="M22.4 65.3H37.6" fill="none" stroke="#2b2138" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M21.8 66.7H38.2L38.9 68.8H21.1Z" fill="#fbeed0"/><path d="M21.1 68.8H38.9V70.5H21.1Z" fill="#d9bf8c"/><path d="M26.1 66.7H33.9L34.3 68.8H25.7Z" fill="#d23b36"/><path d="M25.7 68.8H34.3V70.5H25.7Z" fill="#9c2231"/><path d="M21.1 68.8H38.9" fill="none" stroke="#2b2138" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M20.5 70.5H39.5L40.4 73H19.6Z" fill="#fbeed0"/><path d="M19.6 73H40.4V75H19.6Z" fill="#d9bf8c"/><path d="M25.4 70.5H34.6L35 73H25Z" fill="#d23b36"/><path d="M25 73H35V75H25Z" fill="#9c2231"/><path d="M19.6 73H40.4" fill="none" stroke="#2b2138" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M18.9 75H41.1L42.1 77.8H17.9Z" fill="#fbeed0"/><path d="M17.9 77.8H42.1V80H17.9Z" fill="#d9bf8c"/><path d="M24.7 75H35.3L35.8 77.8H24.2Z" fill="#d23b36"/><path d="M24.2 77.8H35.8V80H24.2Z" fill="#9c2231"/><path d="M17.9 77.8H42.1" fill="none" stroke="#2b2138" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M24.8 58.5L17.1 80M35.2 58.5L42.9 80" fill="none" stroke="#2b2138" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="33.6" r="19.7" fill="#efb93f" stroke="#2b2138" stroke-width="1"/><path d="M42.3 18.9A19.2 19.2 0 0 1 17.7 48.3A24 24 0 0 0 42.3 18.9Z" fill="#c9861d"/><path d="M12.2 38.4A18.4 18.4 0 0 1 27.4 15.4" fill="none" stroke="#ffe9a6" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/><path d="M47.4 35.9a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M46.2 40.5a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M43.9 44.6a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M40.6 47.9a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M36.5 50.2a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M31.9 51.4a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M27.3 51.4a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M22.7 50.2a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M18.6 47.9a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M15.3 44.6a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M13 40.5a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M11.8 35.9a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M11.8 31.3a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M13 26.7a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M15.3 22.6a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M18.6 19.3a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M22.7 17a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M27.3 15.8a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M31.9 15.8a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M36.5 17a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M40.6 19.3a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M43.9 22.6a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M46.2 26.7a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0M47.4 31.3a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0" fill="#8a5410"/><circle cx="30" cy="33.6" r="16.3" fill="#fff6e0" stroke="#2b2138" stroke-width=".8"/><path d="M43 24.5A15.9 15.9 0 0 1 20.9 46.6A21 21 0 0 0 43 24.5Z" fill="#ecd9ae"/><circle cx="30" cy="33.6" r="9.8" fill="none" stroke="#d9b566" stroke-width=".45"/><path d="M44.9 35.2L44 35.1M44.7 36.7L43.8 36.5M44.3 38.2L43.4 38M43.7 39.7L42.9 39.3M42.1 42.4L41.4 41.9M41.1 43.6L40.5 43M40 44.7L39.4 44.1M38.8 45.7L38.3 45M36.1 47.3L35.7 46.5M34.6 47.9L34.4 47M33.1 48.3L32.9 47.4M31.6 48.5L31.5 47.6M28.4 48.5L28.5 47.6M26.9 48.3L27.1 47.4M25.4 47.9L25.6 47M23.9 47.3L24.3 46.5M21.2 45.7L21.7 45M20 44.7L20.6 44.1M18.9 43.6L19.5 43M17.9 42.4L18.6 41.9M16.3 39.7L17.1 39.3M15.7 38.2L16.6 38M15.3 36.7L16.2 36.5M15.1 35.2L16 35.1M15.1 32L16 32.1M15.3 30.5L16.2 30.7M15.7 29L16.6 29.2M16.3 27.5L17.1 27.9M17.9 24.8L18.6 25.3M18.9 23.6L19.5 24.2M20 22.5L20.6 23.1M21.2 21.5L21.7 22.2M23.9 19.9L24.3 20.7M25.4 19.3L25.6 20.2M26.9 18.9L27.1 19.8M28.4 18.7L28.5 19.6M31.6 18.7L31.5 19.6M33.1 18.9L32.9 19.8M34.6 19.3L34.4 20.2M36.1 19.9L35.7 20.7M38.8 21.5L38.3 22.2M40 22.5L39.4 23.1M41.1 23.6L40.5 24.2M42.1 24.8L41.4 25.3M43.7 27.5L42.9 27.9M44.3 29L43.4 29.2M44.7 30.5L43.8 30.7M44.9 32L44 32.1" fill="none" stroke="#2b2138" stroke-width=".22" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path d="M43 41.1L41 40M37.5 46.6L36.4 44.6M22.5 46.6L23.7 44.6M17 41.1L19 40M17 26.1L19 27.3M22.5 20.6L23.6 22.6M37.5 20.6L36.4 22.6M43 26.1L41 27.2" fill="none" stroke="#2b2138" stroke-width=".75" stroke-linecap="round" stroke-linejoin="round"/><path d="M25.4 20.2L27.6 23.6M27.6 20.2L25.4 23.6M32.7 20.2V23.6M34.1 20.2V23.6M41 31.9V35.3M42.3 31.9V35.3M43.6 31.9V35.3M28.3 43.8L29.3 47.2L30.3 43.8M31.7 43.8V47.2M16 31.9V35.3M17.2 31.9L19.4 35.3M19.4 31.9L17.2 35.3" fill="none" stroke="#2b2138" stroke-width=".62" stroke-linecap="round" stroke-linejoin="round"/><path d="M24.9 20.2H28.1M24.9 23.6H28.1M31.9 20.2H34.9M31.9 23.6H34.9M40.2 31.9H44.4M40.2 35.3H44.4M27.6 43.8H32.5M31 47.2H32.4M15.2 31.9H19.6M15.2 35.3H19.6" fill="none" stroke="#2b2138" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(30 33.6)scale(1)"><path d="M0 3L-.8-5.5C-3.2-6-3.4-9 0-11.5C3.4-9 3.2-6 .8-5.5Z" fill="#3a4488" stroke="#2b2138" stroke-width=".55" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-11C2.9-8.8 2.7-6.5 .6-6L0 2Z" fill="#232a5c"/><path d="M0 4.5L-.9-7L-.7-12L0-14.9L.7-12L1-7Z" fill="#d23b36" stroke="#2b2138" stroke-width=".5" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-14.6L.5-12L.7-7L0 4Z" fill="#9c2231"/><circle cx="0" cy="0" r="1.9" fill="#efb93f" stroke="#2b2138" stroke-width=".6"/><circle cx="-.5" cy="-.5" r=".55" fill="#fff3c4"/></g><g transform="translate(30 14.3)scale(.158)"><path d="M-29 14H29V25C12 30-12 30-29 25Z" fill="#efb93f" stroke="#2b2138" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M-28 16L-34-16L-16-2L0-27L16-2L34-16L28 16Z" fill="#ffd35c" stroke="#2b2138" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-22L14 1L31-11L26 14H3Z" fill="#d8941f"/><path d="M-26 19.5C-10 23 10 23 26 19.5" fill="none" stroke="#9c5f12" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-34" cy="-18" r="5" fill="#d23b36" stroke="#2b2138" stroke-width="4"/><circle cx="0" cy="-30" r="6" fill="#d23b36" stroke="#2b2138" stroke-width="4"/><circle cx="34" cy="-18" r="5" fill="#d23b36" stroke="#2b2138" stroke-width="4"/><path d="M0 1L5.5 8L0 15L-5.5 8Z" fill="#4a7fd0" stroke="#2b2138" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M0 2.5L-4 8H0Z" fill="#cfe4ff"/><circle cx="-17" cy="9" r="2.8" fill="#9c2231"/><circle cx="17" cy="9" r="2.8" fill="#7c1a27"/></g><path d="M9.5 75.5a7.6 1.5 0 1 0 13 0a7.6 1.5 0 1 0-13 0" fill="#2b2138" opacity=".3"/><g transform="translate(16 69.5)scale(.155)"><path d="M-48 22C-56 28-62 26-64 18M-40 26H44" fill="none" stroke="#2b2138" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-44C10-50 24-48 32-40C44-37 51-24 50-8C49 8 40 20 26 22H-26C-40 20-49 8-50-8C-51-24-44-37-32-40C-24-48-10-50 0-44Z" fill="#ef8a2c" stroke="#2b2138" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M14-45C22-46.5 27-44 31-38C43-35 48.5-23 47.5-8C46.5 7 38 17.5 26 19.6H8C26 14 34-8 30-24C27-35 21-42 14-45Z" fill="#c9611b"/><path d="M-30-37C-41-33-47-22-46.5-9C-45-20-40-30-30-37Z" fill="#ffbd6e"/><path d="M-20-43C-32-30-34 4-24 20M20-43C32-30 34 4 24 20" fill="none" stroke="#a8490f" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-17 20V-10C-17-24-9-31 0-31C9-31 17-24 17-10V20Z" fill="#efb93f" stroke="#2b2138" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M-11.5-4V-10C-11.5-19-6-25 0-25C6-25 11.5-19 11.5-10V-4Z" fill="#fff1c2" stroke="#2b2138" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-25C6-25 11.5-19 11.5-10V-4C8-12 4-19 0-25ZM0-25C-6-25-11.5-19-11.5-10V-4C-8-12-4-19 0-25Z" fill="#ee8fa6"/><path d="M-11.5 1H11.5V15H-11.5Z" fill="#3a4488" stroke="#2b2138" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="7" cy="8" r="2.2" fill="#ffd977"/><path d="M0-45C-2-54 2-60 9-62L13-56C8-54 6-50 7-45Z" fill="#4f8f3a" stroke="#2b2138" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M4-47C-8-56-22-54-24-46C-25-41-19-39-17-43M8-47C18-56 32-54 34-46C35-41 29-39 27-43" fill="none" stroke="#2b2138" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4-47C-8-56-22-54-24-46C-25-41-19-39-17-43M8-47C18-56 32-54 34-46C35-41 29-39 27-43" fill="none" stroke="#6fae48" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-33" cy="27" r="13" fill="none" stroke="#2b2138" stroke-width="9"/><path d="M-33 27L-20.8 31.4M-33 27L-27.5 38.8M-33 27L-37.4 39.2M-33 27L-44.8 32.5M-33 27L-45.2 22.6M-33 27L-38.5 15.2M-33 27L-28.6 14.8M-33 27L-21.2 21.5" fill="none" stroke="#2b2138" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-33" cy="27" r="13" fill="none" stroke="#efb93f" stroke-width="4.5"/><path d="M-33 27L-20.8 31.4M-33 27L-27.5 38.8M-33 27L-37.4 39.2M-33 27L-44.8 32.5M-33 27L-45.2 22.6M-33 27L-38.5 15.2M-33 27L-28.6 14.8M-33 27L-21.2 21.5" fill="none" stroke="#efb93f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-33" cy="27" r="4.5" fill="#ffd977" stroke="#2b2138" stroke-width="3"/><circle cx="33" cy="25" r="15" fill="none" stroke="#2b2138" stroke-width="9"/><path d="M33 25L47.1 30.1M33 25L39.3 38.6M33 25L27.9 39.1M33 25L19.4 31.3M33 25L18.9 19.9M33 25L26.7 11.4M33 25L38.1 10.9M33 25L46.6 18.7" fill="none" stroke="#2b2138" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="25" r="15" fill="none" stroke="#efb93f" stroke-width="4.5"/><path d="M33 25L47.1 30.1M33 25L39.3 38.6M33 25L27.9 39.1M33 25L19.4 31.3M33 25L18.9 19.9M33 25L26.7 11.4M33 25L38.1 10.9M33 25L46.6 18.7" fill="none" stroke="#efb93f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="25" r="4.5" fill="#ffd977" stroke="#2b2138" stroke-width="3"/></g><path d="M40 75.2a5.4 1.1 0 1 0 10 0a5.4 1.1 0 1 0-10 0" fill="#2b2138" opacity=".3"/><g transform="translate(37.8 65.3)scale(.112)"><path d="M7 73C6 65 15 61 27 57C45 51 57 39 65 24C69 17 80 14 88 18C94 21 94 28 91 36C87 48 87 60 89 74L90.5 87H82.5L79 65C71 63 64 69 56 75C48 81 35 83 21 83C12 83 8 79 7 73Z" fill="#a9ecf8" stroke="#2b2138" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><path d="M69 26C73 20 82 18 87 21.5C90 25 89 31 87.5 37C80 34 72 37 64 44C58 49 50 55 42 58C55 50 64 39 69 26Z" fill="#5fbcd6"/><path d="M84 60L87.5 84H84.5L81 63Z" fill="#5fbcd6"/><path d="M14 72C22 66 33 64 42 60M52 68C58 62 66 57 74 57" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 55C31 50 24 51 25 56C25.5 60 31 61 36 58C40 62 47 60 46 55C45.5 50 39 50 36 55Z" fill="#fff" stroke="#2b2138" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></g><path d="M14 11.1Q14.4 13.1 16.4 13.5Q14.4 13.9 14 15.9Q13.6 13.9 11.6 13.5Q13.6 13.1 14 11.1ZM46 11.1Q46.4 13.1 48.4 13.5Q46.4 13.9 46 15.9Q45.6 13.9 43.6 13.5Q45.6 13.1 46 11.1ZM10.3 44.7Q10.5 45.8 11.6 46Q10.5 46.2 10.3 47.3Q10.1 46.2 9 46Q10.1 45.8 10.3 44.7ZM49.7 44.7Q49.9 45.8 51 46Q49.9 46.2 49.7 47.3Q49.5 46.2 48.4 46Q49.5 45.8 49.7 44.7ZM46.5 61Q46.8 62.4 48.2 62.7Q46.8 63 46.5 64.4Q46.2 63 44.8 62.7Q46.2 62.4 46.5 61ZM50.3 64.9Q50.5 65.8 51.4 66Q50.5 66.2 50.3 67.1Q50.1 66.2 49.2 66Q50.1 65.8 50.3 64.9ZM39 63.5Q39.2 64.4 40.1 64.6Q39.2 64.8 39 65.7Q38.8 64.8 37.9 64.6Q38.8 64.4 39 63.5Z" fill="#ffe9a6"/>`);
PB_ART.threebears = () => { let w = ''; for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) w += `M${10 + i * 8 + (j % 2) * 4} ${11 + j * 8}${PB_OUS.h}`; return pbOu('#f7d696', '#2c6b41', 'h', '#f6b8c6', 'd', '#ffd977', `<path d="M7 7H13.6V68H7ZM20.2 7H26.8V68H20.2ZM33.4 7H40V68H33.4ZM46.6 7H53.2V68H46.6Z" fill="#f0c273"/><path d="${w}" fill="#e2a355"/><path d="M6 78C5 50 15 37 30 36C45 37 55 50 54 78Z" fill="#4a5fae" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><path d="M40 39.5C49.5 45 53.5 58 53.4 78H43C46.5 62 46 48 40 39.5Z" fill="#35447f"/><path d="M18 41.5C10.5 47 7.3 59 7 74H9.5C10 59 12 48 18 41.5Z" fill="#7488cf"/><path d="M22 36.5L30 60L38 36.5Z" fill="#fff6e0" stroke="#2b2138" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round"/><path d="M30 57L37 37.5L34 37L30 48Z" fill="#ecd9ae"/><path d="M21.5 36L16.5 43L22 46L20 50L30 68V60ZM38.5 36L43.5 43L38 46L40 50L30 68V60Z" fill="#3a4c95" stroke="#2b2138" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round"/><path d="M38.5 37.2L42.3 42.8L37 45.7L39 49.9L30.4 65.5V60.2Z" fill="#2c3b78"/><circle cx="30" cy="50" r=".7" fill="#2b2138"/><circle cx="30" cy="54" r=".7" fill="#2b2138"/><g transform="translate(30 25)scale(.315)"><circle cx="-29" cy="-28" r="13" fill="#8a5532" stroke="#2b2138" stroke-width="3.17"/><path d="M-29-16.5C-22-18-18-24-18-29L-25-22Z" fill="#673c22"/><circle cx="-29" cy="-27.5" r="7.2" fill="#dbab77"/><path d="M-35.5-25C-35-32-28-35-23-31.5C-28-31.5-32-29-35.5-25Z" fill="#bb8650"/><g transform="scale(-1 1)"><circle cx="-29" cy="-28" r="13" fill="#8a5532" stroke="#2b2138" stroke-width="3.17"/><path d="M-29-16.5C-22-18-18-24-18-29L-25-22Z" fill="#673c22"/><circle cx="-29" cy="-27.5" r="7.2" fill="#dbab77"/><path d="M-35.5-25C-35-32-28-35-23-31.5C-28-31.5-32-29-35.5-25Z" fill="#bb8650"/></g><path d="M-9-38C-9-45-4-49 1-50C0-47.5 0-46 1-45C4-49 9-50 13-48.5C10-46 9-43 9-38Z" fill="#8a5532" stroke="#2b2138" stroke-width="3.17" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-40C26-40 42-22 41 2C40 24 24 38 0 38C-24 38-40 24-41 2C-42-22-26-40 0-40Z" fill="#8a5532" stroke="#2b2138" stroke-width="3.17" stroke-linejoin="round" stroke-linecap="round"/><path d="M-7-40H7V-37H-7Z" fill="#8a5532"/><path d="M15-37C31-31.5 40.6-17 39.8 2C39 23 24 36.7 2 36.8C20 31 30 17 30 0C30-16 25-29 15-37Z" fill="#673c22"/><path d="M-13-35.5C-28-30-37.5-16-37 1C-36.7 7-35.5 12-33 16.5C-34.5-6-28-24-13-35.5Z" fill="#ad7448"/><path d="M-5-33L-3-28M1-34V-28.5M7-33L5-28" fill="none" stroke="#673c22" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-15" cy="-6" rx="3.7" ry="4.6" fill="#2b2138"/><circle cx="-16.3" cy="-7.8" r="1.5" fill="#fff"/><g transform="scale(-1 1)"><ellipse cx="-15" cy="-6" rx="3.7" ry="4.6" fill="#2b2138"/><circle cx="-13.7" cy="-7.8" r="1.5" fill="#fff"/></g><path d="M-21-13.5C-18-17-12.5-17.5-9.5-15M21-13.5C18-17 12.5-17.5 9.5-15" fill="none" stroke="#2b2138" stroke-width="2.38" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-26" cy="8" rx="5" ry="3.4" fill="#e8605a" opacity=".42"/><ellipse cx="26" cy="8" rx="5" ry="3.4" fill="#e8605a" opacity=".42"/><ellipse cx="0" cy="15.5" rx="20" ry="15.5" fill="#dbab77" stroke="#2b2138" stroke-width="2.54"/><path d="M17.5 10C20 19 12 29.5 1 29.9C9 26 13 18 11.5 7C14 7.8 16 8.8 17.5 10Z" fill="#bb8650"/><path d="M0 13V18.5M-8.5 19.5C-6 24.5-1.5 24 0 18.5C1.5 24 6 24.5 8.5 19.5" fill="none" stroke="#2b2138" stroke-width="2.54" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 6C-4 2 4 2 8 6C8 11.5 3.5 14 0 14C-3.5 14-8 11.5-8 6Z" fill="#2b2138" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="-2.8" cy="6.5" rx="2.6" ry="1.3" fill="#fff" opacity=".7"/></g><g transform="translate(30 41.2)scale(1)"><path d="M0 0C-3-4-8-5-8.5-3.5C-9-1-9 1-8.5 3.5C-8 5-3 4 0 0ZM0 0C3-4 8-5 8.5-3.5C9-1 9 1 8.5 3.5C8 5 3 4 0 0Z" fill="#d23b36" stroke="#2b2138" stroke-width=".85" stroke-linejoin="round" stroke-linecap="round"/><path d="M2 1.2C4 3.2 6.5 4 8 3.4C8.4 1.5 8.5 0 8.3-1.5C6.5 1 4.5 1.7 2 1.2Z" fill="#a3262f"/><path d="M-6-1.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0-1 0M-4.5 1a.5 .5 0 1 0 1 0a.5 .5 0 1 0-1 0M-7.5 1.2a.5 .5 0 1 0 1 0a.5 .5 0 1 0-1 0M5-1.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0-1 0M3.5 .6a.5 .5 0 1 0 1 0a.5 .5 0 1 0-1 0" fill="#fff6e0"/><path d="M-1.6-1.8H1.6Q2 0 1.6 1.8H-1.6Q-2 0-1.6-1.8Z" fill="#d23b36" stroke="#2b2138" stroke-width=".7" stroke-linejoin="round" stroke-linecap="round"/></g><path d="M8 78C8 64 11 59 18.5 59C26 59 29.5 64 29.5 78Z" fill="#f29bb0" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><path d="M23 60.5C27.5 63 28.7 69 28.7 77.5H24.5C25.5 70 25 64 23 60.5Z" fill="#d66d8c"/><path d="M10 61.3a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12.5 62.7a1 1 0 1 0 2 0a1 1 0 1 0-2 0M15 63.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M17.5 63.8a1 1 0 1 0 2 0a1 1 0 1 0-2 0M20 63.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M22.5 62.7a1 1 0 1 0 2 0a1 1 0 1 0-2 0M25 61.3a1 1 0 1 0 2 0a1 1 0 1 0-2 0" fill="#fff6e0" stroke="#2b2138" stroke-width=".4"/><g transform="translate(18.5 51.8)scale(.25)"><circle cx="-29" cy="-28" r="13" fill="#ab6d44" stroke="#2b2138" stroke-width="4"/><path d="M-29-16.5C-22-18-18-24-18-29L-25-22Z" fill="#85502e"/><circle cx="-29" cy="-27.5" r="7.2" fill="#edc99c"/><path d="M-35.5-25C-35-32-28-35-23-31.5C-28-31.5-32-29-35.5-25Z" fill="#cf9f6c"/><g transform="scale(-1 1)"><circle cx="-29" cy="-28" r="13" fill="#ab6d44" stroke="#2b2138" stroke-width="4"/><path d="M-29-16.5C-22-18-18-24-18-29L-25-22Z" fill="#85502e"/><circle cx="-29" cy="-27.5" r="7.2" fill="#edc99c"/><path d="M-35.5-25C-35-32-28-35-23-31.5C-28-31.5-32-29-35.5-25Z" fill="#cf9f6c"/></g><path d="M-9-38C-9-45-4-49 1-50C0-47.5 0-46 1-45C4-49 9-50 13-48.5C10-46 9-43 9-38Z" fill="#ab6d44" stroke="#2b2138" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-40C26-40 42-22 41 2C40 24 24 38 0 38C-24 38-40 24-41 2C-42-22-26-40 0-40Z" fill="#ab6d44" stroke="#2b2138" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M-7-40H7V-37H-7Z" fill="#ab6d44"/><path d="M15-37C31-31.5 40.6-17 39.8 2C39 23 24 36.7 2 36.8C20 31 30 17 30 0C30-16 25-29 15-37Z" fill="#85502e"/><path d="M-13-35.5C-28-30-37.5-16-37 1C-36.7 7-35.5 12-33 16.5C-34.5-6-28-24-13-35.5Z" fill="#cf9363"/><path d="M-5-33L-3-28M1-34V-28.5M7-33L5-28" fill="none" stroke="#85502e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-15" cy="-6" rx="3.7" ry="4.6" fill="#2b2138"/><circle cx="-16.3" cy="-7.8" r="1.5" fill="#fff"/><g transform="scale(-1 1)"><ellipse cx="-15" cy="-6" rx="3.7" ry="4.6" fill="#2b2138"/><circle cx="-13.7" cy="-7.8" r="1.5" fill="#fff"/></g><path d="M-21-13.5C-18-17-12.5-17.5-9.5-15M21-13.5C18-17 12.5-17.5 9.5-15" fill="none" stroke="#2b2138" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-26" cy="8" rx="5" ry="3.4" fill="#e8605a" opacity=".42"/><ellipse cx="26" cy="8" rx="5" ry="3.4" fill="#e8605a" opacity=".42"/><ellipse cx="0" cy="15.5" rx="20" ry="15.5" fill="#edc99c" stroke="#2b2138" stroke-width="3.2"/><path d="M17.5 10C20 19 12 29.5 1 29.9C9 26 13 18 11.5 7C14 7.8 16 8.8 17.5 10Z" fill="#cf9f6c"/><path d="M0 13V18.5M-8.5 19.5C-6 24.5-1.5 24 0 18.5C1.5 24 6 24.5 8.5 19.5" fill="none" stroke="#2b2138" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 6C-4 2 4 2 8 6C8 11.5 3.5 14 0 14C-3.5 14-8 11.5-8 6Z" fill="#2b2138" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="-2.8" cy="6.5" rx="2.6" ry="1.3" fill="#fff" opacity=".7"/><g transform="translate(-22 -35)rotate(-18)scale(.66)"><path d="M-3 3L-10 17L-4 15L-1 19L1 5ZM3 3L10 17L4 15L1 19L-1 5Z" fill="#d66d8c" stroke="#2b2138" stroke-width="4.85" stroke-linejoin="round" stroke-linecap="round"/><path d="M0 0C-8-10-20-12-22-5C-23 2-20 9-14 8C-8 7-3 4 0 0ZM0 0C8-10 20-12 22-5C23 2 20 9 14 8C8 7 3 4 0 0Z" fill="#f29bb0" stroke="#2b2138" stroke-width="4.85" stroke-linejoin="round" stroke-linecap="round"/><path d="M-5-1C-10-4-14-5-17-4M-5 1.5C-10 3-13 4-16 3M5-1C10-4 14-5 17-4M5 1.5C10 3 13 4 16 3" fill="none" stroke="#2b2138" stroke-width="2.42" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M-4-4.5H4Q5 0 4 4.5H-4Q-5 0-4-4.5Z" fill="#f29bb0" stroke="#2b2138" stroke-width="4.85" stroke-linejoin="round" stroke-linecap="round"/></g></g><path d="M34.5 78C34.5 66 37 61.5 42.8 61.5C48.5 61.5 51.5 66 51.5 78Z" fill="#8fc9e0" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><path d="M46.5 62.5C50 65 50.7 70 50.7 77.5H47C48 70 48 66 46.5 62.5Z" fill="#5fa3c4"/><g transform="translate(42.8 55.8)scale(.205)"><circle cx="-29" cy="-28" r="13" fill="#cb9364" stroke="#2b2138" stroke-width="4.88"/><path d="M-29-16.5C-22-18-18-24-18-29L-25-22Z" fill="#a87246"/><circle cx="-29" cy="-27.5" r="7.2" fill="#f8e0ba"/><path d="M-35.5-25C-35-32-28-35-23-31.5C-28-31.5-32-29-35.5-25Z" fill="#e0b98a"/><g transform="scale(-1 1)"><circle cx="-29" cy="-28" r="13" fill="#cb9364" stroke="#2b2138" stroke-width="4.88"/><path d="M-29-16.5C-22-18-18-24-18-29L-25-22Z" fill="#a87246"/><circle cx="-29" cy="-27.5" r="7.2" fill="#f8e0ba"/><path d="M-35.5-25C-35-32-28-35-23-31.5C-28-31.5-32-29-35.5-25Z" fill="#e0b98a"/></g><path d="M-9-38C-9-45-4-49 1-50C0-47.5 0-46 1-45C4-49 9-50 13-48.5C10-46 9-43 9-38Z" fill="#cb9364" stroke="#2b2138" stroke-width="4.88" stroke-linejoin="round" stroke-linecap="round"/><path d="M0-40C26-40 42-22 41 2C40 24 24 38 0 38C-24 38-40 24-41 2C-42-22-26-40 0-40Z" fill="#cb9364" stroke="#2b2138" stroke-width="4.88" stroke-linejoin="round" stroke-linecap="round"/><path d="M-7-40H7V-37H-7Z" fill="#cb9364"/><path d="M15-37C31-31.5 40.6-17 39.8 2C39 23 24 36.7 2 36.8C20 31 30 17 30 0C30-16 25-29 15-37Z" fill="#a87246"/><path d="M-13-35.5C-28-30-37.5-16-37 1C-36.7 7-35.5 12-33 16.5C-34.5-6-28-24-13-35.5Z" fill="#e8bb8d"/><path d="M-5-33L-3-28M1-34V-28.5M7-33L5-28" fill="none" stroke="#a87246" stroke-width="2.93" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-14" cy="-6" rx="4.3" ry="5.2" fill="#2b2138"/><circle cx="-15.5" cy="-8" r="1.9" fill="#fff"/><ellipse cx="-13" cy="-3.7" rx="1.5" ry="1.2" fill="#fff" opacity=".6"/><g transform="scale(-1 1)"><ellipse cx="-14" cy="-6" rx="4.3" ry="5.2" fill="#2b2138"/><circle cx="-12.5" cy="-8" r="1.9" fill="#fff"/><ellipse cx="-15" cy="-3.7" rx="1.5" ry="1.2" fill="#fff" opacity=".6"/></g><path d="M-20-15C-17-19-12-20-9-18M20-15C17-19 12-20 9-18" fill="none" stroke="#2b2138" stroke-width="3.66" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-26" cy="8" rx="5" ry="3.4" fill="#e8605a" opacity=".42"/><ellipse cx="26" cy="8" rx="5" ry="3.4" fill="#e8605a" opacity=".42"/><ellipse cx="0" cy="15.5" rx="20" ry="15.5" fill="#f8e0ba" stroke="#2b2138" stroke-width="3.9"/><path d="M17.5 10C20 19 12 29.5 1 29.9C9 26 13 18 11.5 7C14 7.8 16 8.8 17.5 10Z" fill="#e0b98a"/><path d="M0 18.5C4 18.5 5 22 4.7 24.5C4.4 27.5 2.5 28.5 0 28.5C-2.5 28.5-4.4 27.5-4.7 24.5C-5 22-4 18.5 0 18.5Z" fill="#6b1626" stroke="#2b2138" stroke-width="2.93" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="0" cy="26.5" rx="2.8" ry="1.5" fill="#f0736a"/><path d="M-8 6C-4 2 4 2 8 6C8 11.5 3.5 14 0 14C-3.5 14-8 11.5-8 6Z" fill="#2b2138" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="-2.8" cy="6.5" rx="2.6" ry="1.3" fill="#fff" opacity=".7"/></g><g transform="translate(42.8 55)scale(1)"><path d="M-10 8.5C-4 12 4 12 10 8.5L13 16C6 22-6 22-13 16Z" fill="#4f9a4a" stroke="#2b2138" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round"/><path d="M-8 13.5C-3 16 3 16 8 13.5" fill="none" stroke="#b9e08a" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M6 67.8H54V79H6Z" fill="#f0736a" stroke="#2b2138" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/><path d="M11.6 69.3h4.6v3h-4.6zM20.8 69.3h4.6v3h-4.6zM30 69.3h4.6v3h-4.6zM39.2 69.3h4.6v3h-4.6zM48.4 69.3h4.6v3h-4.6zM7 72.3h4.6v3h-4.6zM16.2 72.3h4.6v3h-4.6zM25.4 72.3h4.6v3h-4.6zM34.6 72.3h4.6v3h-4.6zM43.8 72.3h4.6v3h-4.6zM11.6 75.3h4.6v3h-4.6zM20.8 75.3h4.6v3h-4.6zM30 75.3h4.6v3h-4.6zM39.2 75.3h4.6v3h-4.6zM48.4 75.3h4.6v3h-4.6z" fill="#fbb8a8"/><path d="M6 68.3H54V69.2H54a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0Z" fill="#fff6e0"/><path d="M54 69.3a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0a1.5 1.3 0 0 1-3 0" fill="none" stroke="#2b2138" stroke-width=".35" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 67L38.3 60" fill="none" stroke="#2b2138" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 67L38.3 60" fill="none" stroke="#d8dbe6" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(30.3 69.9)scale(.36)"><path d="M-6-17C-11-23-1-28-6-35M6-17C1-23 11-28 6-35" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><path d="M-8 9H8L9.5 13.5H-9.5Z" fill="#28387a" stroke="#2b2138" stroke-width="2.22" stroke-linejoin="round" stroke-linecap="round"/><path d="M-18-8H18C18 4 10 10.5 0 10.5C-10 10.5-18 4-18-8Z" fill="#3a56a8" stroke="#2b2138" stroke-width="2.22" stroke-linejoin="round" stroke-linecap="round"/><path d="M6-7H16.8C16.5 3 10 9 1 9.3C6 5 7-1 6-7Z" fill="#28387a"/><path d="M-16.4-1C-8 3 8 3 16.4-1" fill="none" stroke="#fff6e0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-15.5-4C-15 0-13 3.5-10.5 5.5C-12.5 1-13-2-13-4Z" fill="#7f9be0"/><ellipse cx="0" cy="-8" rx="18" ry="4.8" fill="#fff6e0" stroke="#2b2138" stroke-width="2.22"/><ellipse cx="0" cy="-7.4" rx="14.5" ry="3.2" fill="#e9c987"/><ellipse cx="-3.5" cy="-8" rx="7" ry="1.3" fill="#f8e3b0"/></g><g transform="translate(16 70.6)scale(.28)"><path d="M-8 9H8L9.5 13.5H-9.5Z" fill="#98222f" stroke="#2b2138" stroke-width="2.86" stroke-linejoin="round" stroke-linecap="round"/><path d="M-18-8H18C18 4 10 10.5 0 10.5C-10 10.5-18 4-18-8Z" fill="#d23b36" stroke="#2b2138" stroke-width="2.86" stroke-linejoin="round" stroke-linecap="round"/><path d="M6-7H16.8C16.5 3 10 9 1 9.3C6 5 7-1 6-7Z" fill="#98222f"/><path d="M-16.4-1C-8 3 8 3 16.4-1" fill="none" stroke="#fff6e0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-15.5-4C-15 0-13 3.5-10.5 5.5C-12.5 1-13-2-13-4Z" fill="#f58d80"/><ellipse cx="0" cy="-8" rx="18" ry="4.8" fill="#fff6e0" stroke="#2b2138" stroke-width="2.86"/><ellipse cx="0" cy="-7.4" rx="14.5" ry="3.2" fill="#e9c987"/><ellipse cx="-3.5" cy="-8" rx="7" ry="1.3" fill="#f8e3b0"/></g><g transform="translate(44.5 71)scale(.215)"><path d="M-8 9H8L9.5 13.5H-9.5Z" fill="#2c6b41" stroke="#2b2138" stroke-width="3.72" stroke-linejoin="round" stroke-linecap="round"/><path d="M-18-8H18C18 4 10 10.5 0 10.5C-10 10.5-18 4-18-8Z" fill="#4f9a4a" stroke="#2b2138" stroke-width="3.72" stroke-linejoin="round" stroke-linecap="round"/><path d="M6-7H16.8C16.5 3 10 9 1 9.3C6 5 7-1 6-7Z" fill="#2c6b41"/><path d="M-16.4-1C-8 3 8 3 16.4-1" fill="none" stroke="#fff6e0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-15.5-4C-15 0-13 3.5-10.5 5.5C-12.5 1-13-2-13-4Z" fill="#9ad07a"/><ellipse cx="0" cy="-8" rx="18" ry="4.8" fill="#fff6e0" stroke="#2b2138" stroke-width="3.72"/><ellipse cx="0" cy="-7.4" rx="14.5" ry="3.2" fill="#2c6b41"/><path d="M-9-6.5C-5-5 5-5 9-6.5C6-4.6-6-4.6-9-6.5Z" fill="#e9c987"/></g><path d="M47.5 69L50.3 64.6" fill="none" stroke="#2b2138" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M47.5 69L50.3 64.6" fill="none" stroke="#d8dbe6" stroke-width=".65" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="50.6" cy="64" rx="1" ry="1.4" fill="#d8dbe6" stroke="#2b2138" stroke-width=".4"/>`); };
/* ── the Club’s three backs, one a season (rank 6; 24 December 2026): the parade helmet, its plume stirring; the dining room
   whose ceiling of stars turned; the sphinx, the stars twinkling behind her. Flat colours with light laid over them, as nothing
   in a back may have an id; what moves has a class of the game’s (cl-plume, cl-turn, cl-tw), which stands still for whoever asked
   for less motion. The helmet and the sphinx are the game’s own drawings (game/parts/js/2026-12-20-prize-art.js), as numbers */
const PB_CLUB = ['<g transform="translate(4.9 20.2) scale(0.468)"><g class="cl-plume"><path d="M34,27.8Q30.2,18.1 19.3,4.8A2.6,2.6 0 0 0 14.7,7.2Q19.9,23.7 26,32.2A4.6,4.6 0 0 0 34,27.8ZM41.4,23.4Q38,13.1 27.7,-1.6A2.6,2.6 0 0 0 23,.6Q27.4,18 33.1,27.3A4.6,4.6 0 0 0 41.4,23.4ZM48.8,19.6Q45.9,8.7 36.2,-7.1A2.6,2.6 0 0 0 31.3,-5.2Q35,13 40.2,22.9A4.6,4.6 0 0 0 48.8,19.6ZM56.1,16.7Q53.6,5.4 44.6,-11.2A2.6,2.6 0 0 0 39.7,-9.6Q42.6,9.2 47.4,19.6A4.6,4.6 0 0 0 56.1,16.7ZM63.4,15Q61.4,3.7 53,-13.4A2.6,2.6 0 0 0 48,-11.9Q50.2,7 54.6,17.6A4.6,4.6 0 0 0 63.4,15ZM70.7,15Q69.1,3.7 61.4,-13.3A2.6,2.6 0 0 0 56.4,-12Q57.8,6.6 61.8,17.2A4.6,4.6 0 0 0 70.7,15ZM78,16.4Q76.8,5.5 69.8,-11A2.6,2.6 0 0 0 64.7,-9.9Q65.4,8.1 69,18.4A4.6,4.6 0 0 0 78,16.4ZM85.3,19.3Q84.5,9 78.2,-6.8A2.6,2.6 0 0 0 73.1,-5.8Q73.1,11.2 76.2,21A4.6,4.6 0 0 0 85.3,19.3ZM92.5,23.3Q92.2,13.7 86.6,-1.1A2.6,2.6 0 0 0 81.4,-0.3Q80.7,15.6 83.5,24.8A4.6,4.6 0 0 0 92.5,23.3Z" fill="#c3203a" stroke="#3a0a10" stroke-width="0.9"/></g><path d="M27,34C32,12 62,2 92,16L96,25C74,17 52,22 40,38Z" fill="#e2ad43" stroke="#3b2206" stroke-width="1.2"/><path d="M35,29Q58,12 92,20M37,33Q58,17 93,23.4" fill="none" stroke="#3b2206" stroke-width="0.7"/><path d="M29,60C26,38 40,24 60,23C80,22 91,34 92,54L60,60Z" fill="#e2ad43" stroke="#3b2206" stroke-width="1.3"/><path d="M44,55C43,40 52,32 62,32C74,32 80,40 80,50" fill="none" stroke="#3b2206" stroke-width="0.9"/><path d="M56.4,43a5.6,5.6 0 1 0 11.2,0a5.6,5.6 0 1 0 -11.2,0Z" fill="#c3203a" stroke="#3b2206" stroke-width="0.9"/><path d="M46,63L93,56L92,82C82,95 62,97 51,88Z" fill="#e2ad43" stroke="#3b2206" stroke-width="1.3"/><path d="M54.1,68a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM61.7,67.2a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM69.3,66.4a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM76.9,65.6a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM84.5,64.8a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0Z" fill="#3b2206"/><path d="M54.1,73.8a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM61.7,73a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM69.3,72.2a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM76.9,71.4a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM84.5,70.6a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0Z" fill="#3b2206"/><path d="M54.1,79.6a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM61.7,78.8a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM69.3,78a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM76.9,77.2a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM84.5,76.4a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0Z" fill="#3b2206"/><path d="M54.1,85.4a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM61.7,84.6a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM69.3,83.8a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM76.9,83a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0ZM84.5,82.2a1.9,1.9 0 1 0 3.8,0a1.9,1.9 0 1 0 -3.8,0Z" fill="#3b2206"/><path d="M16,62Q58,46 101,50L106,58Q62,57 20,70Z" fill="#e2ad43" stroke="#3b2206" stroke-width="1.3"/><path d="M22,64.6Q60,52 102,54.6" fill="none" stroke="#3b2206" stroke-width="0.7"/><path d="M34,54C32,40 42,29 58,27" fill="none" stroke="#fff0b4" stroke-width="2.6" stroke-opacity=".9"/><path d="M34,30C42,14 64,8 88,17" fill="none" stroke="#fff0b4" stroke-width="1.6"/><path d="M26,64Q60,50 98,53" fill="none" stroke="#fff0b4" stroke-width="1.6"/><path d="M84,31C89,38 90,46 90,52L82,52C82,42 80,36 76,31Z" fill="#a8721c" fill-opacity=".55"/><path d="M50,87C60,95 80,94 90,81L89,76C80,88 62,90 50,82Z" fill="#a8721c" fill-opacity=".6"/></g><path d="M30,78L30,78L28,77.6L26.2,76.5L25,74.9L24.4,72.9L24.6,70.8L25.6,69L27.1,67.6M30,78L30,78L32,77.6L33.8,76.5L35,74.9L35.6,72.9L35.4,70.8L34.4,69L32.9,67.6" fill="none" stroke="#8a5a12" stroke-width="0.3"/><path d="M28,77.6Q26.9,77.1 26.6,75.7Q27.8,76.4 28,77.6ZM28,77.6Q27.1,78.2 26,77.9Q27,77.2 28,77.6ZM26.2,76.5Q25.4,75.6 25.7,74.2Q26.5,75.4 26.2,76.5ZM26.2,76.5Q25.2,76.8 24.3,76Q25.5,75.8 26.2,76.5ZM25,74.9Q24.6,73.7 25.3,72.5Q25.7,73.9 25,74.9ZM25,74.9Q23.9,74.8 23.3,73.7Q24.5,73.9 25,74.9ZM24.4,72.9Q24.5,71.7 25.6,70.8Q25.4,72.2 24.4,72.9ZM24.4,72.9Q23.5,72.4 23.3,71.2Q24.3,71.8 24.4,72.9ZM24.6,70.8Q25.1,69.7 26.5,69.3Q25.8,70.6 24.6,70.8ZM24.6,70.8Q23.9,70 24.2,68.8Q24.9,69.8 24.6,70.8ZM25.6,69Q26.4,68.1 27.8,68.3Q26.7,69.2 25.6,69ZM25.6,69Q25.2,68 25.9,67Q26.2,68.2 25.6,69ZM27.1,67.6Q28.2,67.1 29.5,67.7Q28.1,68.2 27.1,67.6ZM27.1,67.6Q27.1,66.6 28.1,65.9Q28,67.1 27.1,67.6ZM32,77.6Q32.2,76.4 33.4,75.7Q33.1,77.1 32,77.6ZM32,77.6Q33,77.2 34,77.9Q32.9,78.2 32,77.6ZM33.8,76.5Q33.5,75.4 34.3,74.2Q34.6,75.6 33.8,76.5ZM33.8,76.5Q34.5,75.8 35.7,76Q34.8,76.8 33.8,76.5ZM35,74.9Q34.3,73.9 34.7,72.5Q35.4,73.7 35,74.9ZM35,74.9Q35.5,73.9 36.7,73.7Q36.1,74.8 35,74.9ZM35.6,72.9Q34.6,72.2 34.4,70.8Q35.5,71.7 35.6,72.9ZM35.6,72.9Q35.7,71.8 36.7,71.2Q36.5,72.4 35.6,72.9ZM35.4,70.8Q34.2,70.6 33.5,69.3Q34.9,69.7 35.4,70.8ZM35.4,70.8Q35.1,69.8 35.8,68.8Q36.1,70 35.4,70.8ZM34.4,69Q33.3,69.2 32.2,68.3Q33.6,68.1 34.4,69ZM34.4,69Q33.8,68.2 34.1,67Q34.8,68 34.4,69ZM32.9,67.6Q31.9,68.2 30.5,67.7Q31.8,67.1 32.9,67.6ZM32.9,67.6Q32,67.1 31.9,65.9Q32.9,66.6 32.9,67.6Z" fill="#e2ad43" stroke="#3b2206" stroke-width="0.2"/><path d="M10,12Q13.7,11.1 17.4,13.5Q13,14.2 10,12ZM50,12Q47,14.2 42.6,13.5Q46.3,11.1 50,12ZM10,12Q13.5,13.3 15.3,17.5Q11.2,15.6 10,12ZM50,12Q48.8,15.6 44.7,17.5Q46.5,13.3 50,12Z" fill="#e2ad43" stroke="#3b2206" stroke-width="0.4"/>',
  '<g transform="translate(8.9 18.1) scale(.44)"><path d="M20,82C6,84 0,72 7,64C11,59 17,62 15,67" fill="none" stroke="#3b2206" stroke-width="4.4"/><path d="M20,82C6,84 0,72 7,64C11,59 17,62 15,67" fill="none" stroke="#e2ad43" stroke-width="2.8"/><g transform="translate(58,48) scale(0.98)"><path d="M-3.1,-5.3Q-19.2,-9.8 -45.7,-16.1A2,2 0 0 0 -46.8,-12.2Q-21,-3.4 -4.9,1.3A3.4,3.4 0 0 0 -3.1,-5.3ZM-3.3,-4.9Q-17.4,-11.4 -40.8,-21A2,2 0 0 0 -42.5,-17.4Q-20.2,-5.4 -6.3,1.3A3.4,3.4 0 0 0 -3.3,-4.9ZM-3.6,-4.4Q-15.4,-12.6 -35.3,-24.9A2,2 0 0 0 -37.6,-21.6Q-19.2,-7.1 -7.6,1.2A3.4,3.4 0 0 0 -3.6,-4.4ZM-4,-3.8Q-13.4,-13.2 -29.6,-27.5A2,2 0 0 0 -32.4,-24.7Q-18.1,-8.4 -8.8,1A3.4,3.4 0 0 0 -4,-3.8ZM-4.4,-3.1Q-11.4,-13.2 -23.8,-29A2,2 0 0 0 -27.1,-26.8Q-16.9,-9.5 -10,.7A3.4,3.4 0 0 0 -4.4,-3.1ZM-4.9,-2.4Q-9.5,-12.8 -18.1,-29.4A2,2 0 0 0 -21.8,-27.8Q-15.6,-10.1 -11.1,.4A3.4,3.4 0 0 0 -4.9,-2.4ZM-5.5,-1.5Q-7.8,-11.9 -12.9,-28.7A2,2 0 0 0 -16.8,-27.8Q-14.4,-10.5 -12.1,-0.1A3.4,3.4 0 0 0 -5.5,-1.5ZM-6.2,-0.7Q-6.5,-10.7 -8.2,-27.1A2,2 0 0 0 -12.2,-27Q-13.1,-10.6 -13,-0.5A3.4,3.4 0 0 0 -6.2,-0.7ZM-7.1,.2Q-5.5,-9.2 -4.1,-24.8A2,2 0 0 0 -8.1,-25.4Q-12.1,-10.4 -13.7,-1A3.4,3.4 0 0 0 -7.1,.2ZM4,4C2,-10 -8,-22 -20,-28C-22,-18 -18,-4 -4,6Z" fill="#3b2206" stroke="#3b2206" stroke-width="2.4" stroke-linejoin="round"/><path d="M-3.1,-5.3Q-19.2,-9.8 -45.7,-16.1A2,2 0 0 0 -46.8,-12.2Q-21,-3.4 -4.9,1.3A3.4,3.4 0 0 0 -3.1,-5.3ZM-3.3,-4.9Q-17.4,-11.4 -40.8,-21A2,2 0 0 0 -42.5,-17.4Q-20.2,-5.4 -6.3,1.3A3.4,3.4 0 0 0 -3.3,-4.9ZM-3.6,-4.4Q-15.4,-12.6 -35.3,-24.9A2,2 0 0 0 -37.6,-21.6Q-19.2,-7.1 -7.6,1.2A3.4,3.4 0 0 0 -3.6,-4.4ZM-4,-3.8Q-13.4,-13.2 -29.6,-27.5A2,2 0 0 0 -32.4,-24.7Q-18.1,-8.4 -8.8,1A3.4,3.4 0 0 0 -4,-3.8ZM-4.4,-3.1Q-11.4,-13.2 -23.8,-29A2,2 0 0 0 -27.1,-26.8Q-16.9,-9.5 -10,.7A3.4,3.4 0 0 0 -4.4,-3.1ZM-4.9,-2.4Q-9.5,-12.8 -18.1,-29.4A2,2 0 0 0 -21.8,-27.8Q-15.6,-10.1 -11.1,.4A3.4,3.4 0 0 0 -4.9,-2.4ZM-5.5,-1.5Q-7.8,-11.9 -12.9,-28.7A2,2 0 0 0 -16.8,-27.8Q-14.4,-10.5 -12.1,-0.1A3.4,3.4 0 0 0 -5.5,-1.5ZM-6.2,-0.7Q-6.5,-10.7 -8.2,-27.1A2,2 0 0 0 -12.2,-27Q-13.1,-10.6 -13,-0.5A3.4,3.4 0 0 0 -6.2,-0.7ZM-7.1,.2Q-5.5,-9.2 -4.1,-24.8A2,2 0 0 0 -8.1,-25.4Q-12.1,-10.4 -13.7,-1A3.4,3.4 0 0 0 -7.1,.2ZM4,4C2,-10 -8,-22 -20,-28C-22,-18 -18,-4 -4,6Z" fill="#e2ad43"/><path d="M-18.4,-6.1L-42.1,-12.9M-16.8,-7.9L-37.9,-17.5M-15,-9.2L-33.2,-21.1M-13.2,-10.2L-28.3,-23.7M-11.3,-10.8L-23.3,-25.3M-9.4,-11L-18.4,-25.9M-7.7,-10.9L-13.7,-25.6M-6.1,-10.5L-9.5,-24.5M-4.7,-9.9L-5.9,-22.8M-2,-4Q-8,-14 -17,-20M-6,0Q-12,-8 -19,-12" fill="none" stroke="#3b2206" stroke-width="0.8" stroke-linecap="round"/></g><path d="M27,93C17,93 14,85 18,76C21,62 31,55 41,49C50,43 56,38 59,29L75,33C80,45 79,58 77,70V85L85,88C88,90 87,93 84,93H66V73C62,79 56,83 49,84L59,88C61,90 60,93 57,93Z" fill="#e2ad43" stroke="#3b2206" stroke-width="1.3"/><path d="M41,84C34,80 33,70 40,64M70,40C73,50 72,60 71,70M64,44C66,52 66,58 65,64M66,73L66,60" fill="none" stroke="#3b2206" stroke-width="1"/><g transform="translate(68,16) scale(2.05)"><path d="M-3.4,10L-3.2,5.4C-6,6.2 -10.6,5 -10.8,1C-10.8,-1.6 -9,-3 -7.2,-3C-6.6,-7.6 -2.4,-9.6 1.4,-9C4.4,-8.6 5.8,-6.6 5.9,-4.4L6,-2.4L7.8,1L6.3,1.8L6.6,3L5.8,3.8L6,5.2C5.4,6.6 3.6,6.8 2,6.2L2,10Z" fill="#e2ad43" stroke="#3b2206" stroke-width="0.7"/><path d="M5.9,-4.4C2.6,-4.2 .4,-2.4 0,0C-.6,2 -2,3 -4,3.4M-7.4,-2.8Q-6.6,1.6 -3.4,3.6M5.4,3.4H4" fill="none" stroke="#3b2206" stroke-width="0.6"/><path d="M2.4,-1.8Q4.4,-3.4 5.8,-1.9Q4.4,-.9 2.4,-1.8Z" fill="#3b2206"/></g></g><g transform="translate(8.9 18.1) scale(.44)"><path d="M20,76C24,64 34,57 43,51C52,45 58,40 61,32" fill="none" stroke="#fff0b4" stroke-width="2" stroke-opacity=".85"/><path d="M73,60V84M70,86H84" fill="none" stroke="#fff0b4" stroke-width="1.4" stroke-opacity=".8"/></g>'];
const pbTw = (x, y, r, i, f) => `<path class="cl-tw"${i ? ` style="--d:-${r1(i * .6)}s"` : ''} d="M${x} ${r1(y - r)}L${r1(x + r * .22)} ${r1(y - r * .22)}L${r1(x + r)} ${y}L${r1(x + r * .22)} ${r1(y + r * .22)}L${x} ${r1(y + r)}L${r1(x - r * .22)} ${r1(y + r * .22)}L${r1(x - r)} ${y}L${r1(x - r * .22)} ${r1(y - r * .22)}z" fill="${f || '#fff4c8'}"/>`;
const pbGem = (x, y, r, c, l) => `<circle cx="${x}" cy="${y}" r="${r1(r * 1.35)}" fill="#e2ad43" stroke="#3b2206" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#000" stroke-opacity=".4" stroke-width=".4"/><circle cx="${r1(x - r * .3)}" cy="${r1(y - r * .35)}" r="${r1(r * .32)}" fill="${l || '#fff'}"/>`;
/* the sheet: its colour with a lighter middle, and the double gold line round it */
const pbClub = (bg, lit, art) => pbRect(bg) + [[44, .1], [34, .1], [24, .12], [14, .12]].map(([r, o]) => `<ellipse cx="30" cy="38" rx="${r1(r * .8)}" ry="${r}" fill="${lit}" fill-opacity="${o}"/>`).join('')
  + `<path d="M0 0h60v84H0z${pbRR(1.6, 4)}" fill="#8a5a12" fill-rule="evenodd"/><path d="${pbRR(1.6, 4)}" fill="none" stroke="#f6d67a" stroke-width="1.5"/><path d="${pbRR(3.9, 2.6)}" fill="none" stroke="#e2ad43" stroke-width=".7"/>` + art;
PB_ART.paradehelm = () => pbClub('#3f0c15', '#b83445', PB_CLUB[0] + pbTw(30, 12, 3.6, 0, '#ffe08a'));
PB_ART.turningroom = () => {
  const cof = (r, w) => { let d = ''; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; d += `M${pbP(30, 41, r, a - w)}L${pbP(30, 41, r, a + w)}L${pbP(30, 41, r - 5.2, a + w * .9)}L${pbP(30, 41, r - 5.2, a - w * .9)}z`; } return d; };
  let st = ''; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; st += pbStar(r1(30 + 19.6 * Math.cos(a)), r1(41 + 19.6 * Math.sin(a)), 1.8); }
  const leaf = 'M0 0q3-2.2 7.4-.2q-4 2.6-7.4 .2z', lv = [[15, 74, -18], [45, 74, 198], [15, 74, 14], [45, 74, 166]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="${leaf}" fill="#e2ad43" stroke="#3b2206" stroke-width=".35"/>`).join('');
  return pbClub('#35102f', '#a04a94', `<circle cx="30" cy="41" r="24.6" fill="#e2ad43" stroke="#3b2206" stroke-width=".8"/><circle cx="30" cy="41" r="24" fill="none" stroke="#fff0b4" stroke-width=".5"/><g class="cl-turn" style="--o:30px 41px"><circle cx="30" cy="41" r="23.2" fill="#b97f22"/><path d="${cof(22.4, .165)}${cof(15.3, .15)}" fill="#1b2563" stroke="#3b2206" stroke-width=".5"/><path d="${cof(21.7, .13)}" fill="none" stroke="#5d70d8" stroke-width=".4"/><path d="${st}" fill="#ffeaa0"/></g>`
    + '<circle cx="30" cy="41" r="8.4" fill="#8fd0ff" stroke="#3b2206" stroke-width=".9"/><circle cx="30" cy="41" r="8.4" fill="none" stroke="#f6d67a" stroke-width=".5"/><path d="M23.6 43.4q3.2-3.4 6.4-1.2t6.4-1.2M25.4 38.6q2.4-2 4.6-.8" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>' + lv + pbGem(30, 74, 2.7, '#c3203a') + pbGem(10, 11, 1.7, '#17a266') + pbGem(50, 11, 1.7, '#17a266'));
};
PB_ART.sphinx = () => pbClub('#0c1738', '#3b5fae', [[10, 11], [49, 13], [45, 23], [13, 26], [51, 33], [29, 9], [9, 41]].map(([x, y], i) => pbTw(x, y, i % 2 ? 2.2 : 3.2, i)).join('') + PB_CLUB[1]
  + '<path d="M12 59H49v3.6H12zM16.5 62.6h28v11h-28zM13 73.6h35v3.4H13z" fill="#f1e5c8" stroke="#4a3a1c" stroke-width=".7"/><path d="M13 60h35M17.6 64v8.6" stroke="#fffdf4" stroke-width=".7"/><path d="M19.4 71v-5h4.6v3.4h-2.4M26.4 71v-5H31v3.4h-2.4M33.4 71v-5H38v3.4h-2.4M40.2 71v-5h2.6" fill="none" stroke="#b8862a" stroke-width=".9"/>');
/* the Signature Set's (31 December 2026): two gold nibs and the flourish of a signature on midnight, the same whichever way up
   the card is held. Its half, turned */
PB_ART.signature = () => { const h = '<g transform="translate(30 23.5) scale(.62) rotate(180) translate(-30 -21.5)"><path d="M23.7 6.5h12.6c0 3 .9 5.8 1.9 8.6 1.3 3.7.9 7-.8 10.6-1.9 4-5 7-6.9 11.3-.2.5-.8.5-1 0-1.9-4.3-5-7.3-6.9-11.3-1.7-3.6-2.1-6.9-.8-10.6 1-2.8 1.9-5.6 1.9-8.6z" fill="#dfb862"/><path d="M30 6.5h6.3c0 3 .9 5.8 1.9 8.6 1.3 3.7.9 7-.8 10.6-1.9 4-5 7-6.9 11.3z" fill="#a87526"/><path d="M24 8.6h12M30 21v14.5M27 24c-2 1.5-2.6 4-1 6M33 24c2 1.5 2.6 4 1 6" fill="none" stroke="#0d1540" stroke-width=".55" stroke-linecap="round"/><circle cx="30" cy="18.8" r="1.7" fill="#0d1540"/></g><path d="M8.06,41.97L10.6,40.94L14.15,39.65L17.66,38.96L21.36,38.6L25.34,38.5L29.75,38.76L34.1,38.94L38.02,38.9L41.58,38.62L44.52,37.9L46.9,36.84L48.28,35.85L48.45,34.3L47.09,33.45L45.55,33.43L43.65,33.84L41.29,34.89L38.4,36.59L35.15,38.36L31.43,40.22L27.62,41.88L24.06,42.96L20.69,43.59L17.88,43.63L15.56,43.11L14.49,42.41L14.07,41.81L14.56,40.63L16.08,40.07L18.4,39.89L21.23,40.27L24.78,41.23L28.62,42.18L32.53,43.08L36.46,43.71L39.9,43.67L42.94,43.15L46.01,42.26L49.4,40.8L51.87,39.64L51.86,39.61L49.38,40.74L45.96,42.12L42.88,42.86L39.87,43.17L36.55,42.95L32.74,42.16L28.82,41.26L25.05,40.25L21.4,39.37L18.38,39.25L15.99,39.68L14.43,40.47L13.42,41.65L13.41,43.37L15.27,44.1L17.84,44.37L20.76,44.1L24.16,43.34L27.73,42.16L31.54,40.45L35.26,38.58L38.51,36.77L41.4,35.09L43.75,34.22L45.55,34.1L46.68,34.5L47.29,35.16L47.86,35.66L46.79,36.64L44.42,37.57L41.52,38.09L38.01,38.25L34.11,38.26L29.81,38.01L25.34,37.81L21.32,38.02L17.59,38.52L14.08,39.42L10.55,40.84L8.06,41.95Z" fill="#f6dc9a" transform="translate(0 -2.6)"/>'; return '<rect width="60" height="84" fill="#0d1540"/><path d="M0 0h34L0 60zM60 84H26L60 24z" fill="#2b3988" opacity=".42"/><path d="M6 6h.01M14 6h.01M22 6h.01M30 6h.01M38 6h.01M46 6h.01M54 6h.01M10 15h.01M18 15h.01M26 15h.01M34 15h.01M42 15h.01M50 15h.01M58 15h.01M6 24h.01M14 24h.01M22 24h.01M30 24h.01M38 24h.01M46 24h.01M54 24h.01M10 33h.01M18 33h.01M26 33h.01M34 33h.01M42 33h.01M50 33h.01M58 33h.01M6 42h.01M14 42h.01M22 42h.01M30 42h.01M38 42h.01M46 42h.01M54 42h.01M10 51h.01M18 51h.01M26 51h.01M34 51h.01M42 51h.01M50 51h.01M58 51h.01M6 60h.01M14 60h.01M22 60h.01M30 60h.01M38 60h.01M46 60h.01M54 60h.01M10 69h.01M18 69h.01M26 69h.01M34 69h.01M42 69h.01M50 69h.01M58 69h.01M6 78h.01M14 78h.01M22 78h.01M30 78h.01M38 78h.01M46 78h.01M54 78h.01" stroke="#7f92e6" stroke-width=".8" stroke-linecap="round" opacity=".3"/><path d="M3 3h54v78H3z" fill="none" stroke="#dfb862" stroke-width=".9"/><path d="M4.7 4.7h50.6v74.6H4.7z" fill="none" stroke="#dfb862" stroke-width=".35"/>' + h + `<g transform="rotate(180 30 42)">${h}</g>`; };
/* Carved in Stone: the Mountain of Faces under an evening sky, three of its five leaders, a seam of gold and the goat */
PB_ART.mountain = () => {
  const face = 'M3 14C2.6 11 .4 9.6 .4 6C.4 2.4 3 0 6 0C8.6 0 10.2 1.6 10.4 4L11.6 6.6L10.5 7.1L10.7 8.6L10 9L10.1 10.4C10 11.4 9 11.5 7.9 11.4L8.2 14C9.6 15.4 12 16 13.4 17.4H-1.4C.4 16 2.6 15.6 3 14Z';
  const head = (x, y, s, hat) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${face}" transform="translate(.8 .8)" fill="#3b332d" opacity=".55"/><path d="${face}" fill="#c9beae"/><path d="M.4 6C.4 2.4 3 0 6 0C4 1.6 3 4 3.4 7.4C3.6 9.6 5 11 5.4 14L3 14C2.6 11 .4 9.6 .4 6Z" fill="#e6dccb"/><path d="M7.4 5.2Q8.8 4.4 10.2 5.1M7.9 6.5h1.8M8.6 9.6Q9.4 9.9 10.1 9.4" fill="none" stroke="#5d5249" stroke-width=".6" stroke-linecap="round"/><path d="M4.6 5.6q1.4-.4 1.3 1t-1 1.6" fill="none" stroke="#7d7165" stroke-width=".5"/>${hat || ''}</g>`;
  const crown = '<path d="M1.4 2.2L1 -2.6L3.6 -.6L5.4 -3.6L7.2 -.8L9.8 -3L9.9 1.6Q5.6 .2 1.4 2.2Z" fill="#b3a693" stroke="#5d5249" stroke-width=".5" stroke-linejoin="round"/>';
  const top = '<path d="M.4 2.6L2 1.6L1.6 -4.4H9L9.2 1L11.4 1.6Q6 .2 .4 2.6Z" fill="#a99c8a" stroke="#5d5249" stroke-width=".5" stroke-linejoin="round"/>';
  const trees = [[3, 78, 9], [9, 81, 11], [15, 79, 8], [21, 82, 10], [28, 80, 8], [34, 82, 11], [41, 79, 9], [47, 82, 10], [53, 80, 11], [58, 82, 8]].map(([x, y, h]) => `M${x} ${r1(y - h)}l${r1(h * .3)} ${h}h${r1(-h * .6)}z`).join('');
  return pbRect('#2b2a52') + '<path d="M0 26H60V52H0z" fill="#8a4f63"/><path d="M0 38H60V60H0z" fill="#e0925a"/><circle cx="50" cy="13" r="4.6" fill="#f6e2b0"/><path d="M7 9h.1M16 15h.1M24 6h.1M38 7h.1M10 22h.1M57 24h.1" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>'
    + '<path d="M0 42L5 34L12 31L16 21L24 17L29 9L37 11L42 21L49 25L54 34L60 38V84H0Z" fill="#9b8f80"/><path d="M37 11L42 21L49 25L54 34L60 38V84H34L40 52L36 30Z" fill="#6f655b"/><path d="M0 42L5 34L12 31L16 21L24 17L29 9L31 24L22 36L12 44Z" fill="#b5a897"/><path d="M6 48l7-3 3 6M44 30l5 5 1 8M20 24l4 5" fill="none" stroke="#5d5249" stroke-width=".7"/>'
    + '<path d="M38 44l2.6 5-2 4 3 5-1.6 5" fill="none" stroke="#7a5310" stroke-width="1.9" stroke-linejoin="round"/><path d="M38 44l2.6 5-2 4 3 5-1.6 5" fill="none" stroke="#f2c64f" stroke-width="1" stroke-linejoin="round"/>'
    + head(3.6, 44, 1.12) + head(41.6, 46, 1.12, top) + head(18.4, 27, 1.86, crown)
    + `<path d="${trees}" fill="#22382f"/><g transform="translate(28.6 3.6) scale(.36)" fill="#fbf8f0"><path d="M2 9C2 6.6 3.4 5.6 6 5.7L12.6 5.6L14.6 2.6L13.6 .6L15.2 1.6L16 .2L16.4 2L19 3.4L18.8 4.8L16.6 5.2L16.4 8.2L15.4 10.2L15.8 14.6H14.6L13.8 10.8H6.4L5.4 14.6H4.2V10.6L2.8 9.6L1.4 11Z"/></g>`
    + `<path d="M0 0h60v84H0z${pbRR(1.8, 3.6)}" fill="#4a423a" fill-rule="evenodd"/><path d="${pbRR(1.8, 3.6)}" fill="none" stroke="#cfc3b1" stroke-width="1"/><path d="${pbRR(3.4, 2.6)}" fill="none" stroke="#f2c64f" stroke-width=".5" opacity=".8"/>`;
};
/* Bartholomew's Climb: the snail at the top of the Great Statue, on the gold roller of the scroll, in front of the sun */
PB_ART.climb = () => {
  const rays = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8 + .2; return `M${r1(30 + 22 * Math.cos(a))} ${r1(31 + 22 * Math.sin(a))}L${r1(30 + 60 * Math.cos(a - .07))} ${r1(31 + 60 * Math.sin(a - .07))}L${r1(30 + 60 * Math.cos(a + .07))} ${r1(31 + 60 * Math.sin(a + .07))}Z`; }).join('');
  return pbRect('#23566b') + `<path d="${rays}" fill="#3b7889"/><circle cx="30" cy="31" r="19.5" fill="#f3c84f"/><circle cx="30" cy="31" r="16.6" fill="#f9dc7f"/>`
    + '<path d="M5 16h9a3 3 0 0 0-1-5.6a4 4 0 0 0-7 1.2A2.6 2.6 0 0 0 5 16ZM46 23h9a2.6 2.6 0 0 0-1-5a3.6 3.6 0 0 0-6.4 1A2.4 2.4 0 0 0 46 23Z" fill="#eef4f3"/>'
    + '<path d="M13 54H47V84H13Z" fill="#f4eede"/><path d="M13 54H17.5V84H13Z" fill="#d9cfb6"/><path d="M20 61H42M20 65.5H39M20 70H42M20 74.5H37M20 79H41" stroke="#8b6a2c" stroke-width="1.3" stroke-linecap="round"/>'
    + '<rect x="7" y="48" width="46" height="7" rx="1.6" fill="#c98f22"/><rect x="7" y="48" width="46" height="2.6" rx="1.3" fill="#f7dc86"/><circle cx="6.5" cy="51.5" r="4.2" fill="#e3b03a" stroke="#7d5208" stroke-width=".7"/><circle cx="53.5" cy="51.5" r="4.2" fill="#e3b03a" stroke="#7d5208" stroke-width=".7"/>'
    + '<path d="M50 48C40 45 27 45.5 20 45.5C16.4 45.5 15.4 42 15.4 37.5C15.4 34 10.8 33.8 10.6 38C10.3 45 13.6 48 21 48Z" fill="#d2b181" stroke="#4b3620" stroke-width="1" stroke-linejoin="round"/><path d="M15 36.5L17.6 28.6M11.4 36L9.4 28.4" stroke="#4b3620" stroke-width="1.1" stroke-linecap="round"/><circle cx="17.8" cy="28" r="1.5" fill="#22180e"/><circle cx="9.2" cy="27.8" r="1.5" fill="#22180e"/><path d="M11.6 41.6q1.6 1.2 3 .2" fill="none" stroke="#4b3620" stroke-width=".8" stroke-linecap="round"/>'
    + '<circle cx="33.5" cy="35" r="12" fill="#b5562f" stroke="#4b1f0e" stroke-width="1.1"/><path d="M33.5 35a3 3 0 0 1 6 0a6 6 0 0 1-12 0a9 9 0 0 1 15.4-6.3" fill="none" stroke="#f0b98d" stroke-width="1.9" stroke-linecap="round"/>'
    + `<path d="M0 0h60v84H0z${pbRR(1.8, 3.6)}" fill="#6b4312" fill-rule="evenodd"/><path d="${pbRR(1.8, 3.6)}" fill="none" stroke="#f3cf6b" stroke-width="1"/><path d="${pbRR(3.4, 2.6)}" fill="none" stroke="#f3cf6b" stroke-width=".5" opacity=".7"/>`;
};
function ppPackBackSvg(w) {
  return `<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ppPackBack(w) ? PB_ART[w]() : pbRect('#4a1d45')}</svg>`;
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
  if (s === 'olive') {
    /* two sprays of olive round the letters, open at the top: leaves in pairs along each stem, two olives */
    ring = '';
    for (let i = 0; i < 6; i++) for (const m of [0, 1]) for (const k of [38, -38]) {
      const th = (108 + i * 22) * Math.PI / 180, a = 108 + i * 22 + 90 + k, z = a * Math.PI / 180, x0 = 20 + 11.2 * Math.cos(th) + 1.9 * Math.cos(z), y = r1(20 + 11.2 * Math.sin(th) + 1.9 * Math.sin(z)), x = r1(m ? 40 - x0 : x0);
      ring += `<ellipse cx="${x}" cy="${y}" rx="2.1" ry=".72" transform="rotate(${r1(m ? -a : a)} ${x} ${y})"/>`;
    }
    ring = `<g fill="${T}" opacity=".95">${ring}<circle cx="16.4" cy="31.6" r="1.05"/><circle cx="23.6" cy="31.6" r="1.05"/></g><path d="M20 31.2A11.2 11.2 0 0 1 14.6 10.2M20 31.2A11.2 11.2 0 0 0 25.4 10.2" fill="none" stroke="${T}" stroke-width=".7" opacity=".95"/>`;
  }
  return `<svg viewBox="0 0 40 40" width="${z}" height="${z}"><path d="M20 2.5l3.2 3 4.3-.9 1.6 4.1 4.2 1.4-.4 4.4 3.3 2.9-2.2 3.8 1.6 4.1-3.7 2.4-.3 4.4-4.4.3-2.4 3.7-4.1-1.6L20 37.5l-3-3.3-4.3.9-1.6-4.1-4.2-1.4.4-4.4L4 22.3l2.2-3.8-1.6-4.1 3.7-2.4.3-4.4 4.4-.3 2.4-3.7 4.1 1.6z" fill="${W}"/>${ring}<text x="20" y="24.3" text-anchor="middle" font-family="Georgia,serif" font-size="11.5" font-weight="700" fill="${T}">PP</text></svg>`;
}

/* ── the tutorial: three practice games against Ludus Magnus, a computer nation that only teaches ──
   Played on the page alone with these same rules (ppResolve): no Seals, no matches of the day, nothing on the server or
   in the chat. Each lesson is played in a theme of its own (PP_TUTOR.TH) and builds the tutor from the player's own
   numbers on its cards, so it teaches whatever the player's nation is like:
     0  Lay your strengths: the two cards the nation is strongest on are marked. Ludus Magnus is behind on those and on
        the third strongest, ahead on the two weakest, which it lays. The marked two win 3–2: the Lot draws the third.
     1  Their defence hand: Ludus Magnus's two cards are shown before the match. Each side is ahead on its own two, the
        card left for the Lot is level, so sudden death decides from the rest of the deck.
     2  On your own: Ludus Magnus plays as any nation would: its numbers near the player's, its two strongest cards. */
const PP_TUTOR = Object.freeze({ N: 3, NAME: 'Ludus Magnus', CD: Object.freeze({ b: 'laurel', t: 'onyx', e: 'wreath', f: 'filigree', s: 'gold', x: 'gloss' }), TH: Object.freeze(['treasury', 'legion', 'games']) });
/* a number of stat st kept to its range, one decimal; d: a difference of points on a stat, as much of a figure's range */
const ppClamp = (v, st) => Math.round(Math.max(0, Math.min(ppMax(st), v)) * 10) / 10;
const ppStep = (d, st) => d * ppMax(st) / 100;
/* lesson k with its theme's cards (hand), the player's stats sa and a seed: {sb: the tutor's stats, pb: its two cards,
   hint: the cards marked for the player (lesson 0), show: whether its cards are shown before the match (lesson 1)} */
function ppTutor(k, hand, sa, seed) {
  const rnd = ppRng((Math.floor(+seed || 0) >>> 0) || 1), sb = {};
  for (const st of PP_DECK) sb[st] = ppVal(sa, st);
  /* the cards by the player's strength, strongest first (the first of equals first, as ppAuto) */
  const r = hand.map((id, i) => [i, ppStrength(id, sa)]).sort((x, y) => y[1] - x[1] || x[0] - y[0]).map(x => x[0]);
  /* the tutor d ahead of the player on card i (behind when d < 0); at 0 or 100 it can only be level */
  const ahead = (i, d) => { const c = ppCard(hand[i]); sb[c.s] = ppClamp(ppVal(sa, c.s) + ppStep(c.up ? d : -d, c.s), c.s); };
  const kk = Math.max(0, Math.min(PP_TUTOR.N - 1, Math.floor(+k || 0)));
  if (kk === 0) {
    ahead(r[0], -12); ahead(r[1], -12); ahead(r[2], -12); ahead(r[3], 12); ahead(r[4], 12);
    /* the rest of the deck, should a Face-off leave it level: the player a little ahead */
    for (const st of PP_DECK) if (!hand.some(id => ppCard(id).s === st)) sb[st] = ppClamp(ppVal(sa, st) - ppStep(3, st), st);
    return { sb, pb: [r[3], r[4]].sort((x, y) => x - y), hint: [r[0], r[1]].sort((x, y) => x - y), show: false };
  }
  if (kk === 1) {
    ahead(r[0], -10); ahead(r[1], -10); ahead(r[3], 10); ahead(r[4], 10);
    for (const st of PP_DECK) if (!hand.some(id => ppCard(id).s === st)) { const d = (rnd() < .5 ? -1 : 1) * (4 + Math.floor(rnd() * 8)); sb[st] = ppClamp(ppVal(sa, st) + ppStep(d, st), st); }
    return { sb, pb: [r[3], r[4]].sort((x, y) => x - y), hint: [], show: true };
  }
  for (const st of PP_DECK) sb[st] = ppClamp(ppVal(sa, st) + ppStep(Math.round((rnd() * 24 - 12) * 10) / 10, st), st);
  return { sb, pb: ppAuto(hand, sb), hint: [], show: false };
}
return Object.freeze({PP, PP_GROUPS, PP_GROUP_NAME, PP_TOP, PP_VICTOR, ppDiv, ppGroupSeals, PP_FEAT, PP_FEAT_ALL, PP_MID_WON, PP_MID_GOLD, PP_HO_LAPIS, PP_HO_ALL, PP_STATS, PP_G, PP_MOST, PP_LEAST, PP_MID, PP_STAT_NAME, PP_FIGS, PP_DECK, PP_MAX, ppMax, PP_UNIT, ppFigs, ppNums, ppWeek, ppWeekStart, ppSeasonStart, ppSeasonEnd, ppSeason, ppDay, ppOpen, ppCard, ppOff, ppBull, ppKind, ppRng, ppShuffle, ppHand, ppVal, ppTake, ppGap, ppStrength, ppAuto, ppPicks, ppResolve, ppGroup, ppGroupOf, ppToNext, PP_RUNG_TOP, ppRung, ppRungName, PP_PLACE, ppPlace, ppGain, ppLoss, ppChallenge, ppLapisUp, ppRecord, ppRoll, ppToday, ppAfterNoon, ppTickets, ppMoreAt, ppMoreText, ppDrawTurn, ppPotOpen, ppPotAdd, ppCashIn, ppSwapsLeft, ppSettle, ppDayStat, ppStatGroups, ppStatAdd, ppCardTally, ppFoeTally, ppWhy, ppNearest, ppCardRates, ppBestWorst, ppNemesis, ppStrengths, ppCupTable, PP_THEMES, PP_THEME, PP_STD, PP_STD_ALL, PP_MIDS, ppThemeCard, ppThemeIn, PP_HOME, ppHome, ppSaturnalia, ppIdes, ppCupTheme, ppDayTheme, ppMidWay, ppOffer, ppThemeCards, ppMastery, ppThemeBits, ppThemeNew, ppThemeKeep, ppThemeRates, ppBestWorstTheme, ppRegionOk, ppRegions, ppFeats, ppMidBits, PP_HO_TOP, PP_HONOURS, ppHonours, ppHonoursClean, ppHonoursNew, ppHonoursKeep, ppThemeTk, ppStats, ppAverage, ppMeetWhy, ppCanMeet, PP_MEET_WHY, ppRevengeWhy, PP_REVENGE_WHY, ppFriends, ppFriendsOut, ppFriendsPut, ppRankPlaces, PP_AWARD, ppAward, ppAwardPlaces, ppAwardsOf, ppLineId, PP_GATE, PP_BRASS, PP_LV_G, PP_VASE, PP_OLIVE, PP_CD_ALL, PP_WON_BY, ppWonBy, ppHas, PP_STUDIO_AT, PP_STUDIO_KINDS, PP_STUDIO, PP_TONES, PP_SEAL_TONES, PP_CD0, PP_PACK_BACKS, PP_DEED_BACKS, ppDeedWho, ppPackBack, ppBackName, ppDeedBacks, PP_WINS, ppWinScene, ppCdClean, ppCd, ppCdCheck, ppUnlocksAt, ppUnlocked, ppStudioLv, PP_CRATE_SEASON, PP_CRATES, PP_CRATE_ALL, PP_CRATE_IDS, ppCrateBits, ppCrateIds, ppCrateNew, ppCrateKeep, PP_RUNGS, PP_RUNG_IDS, ppRungs, ppRungIds, ppFirstGate, ppOliveCrown, ppRungNew, ppRungKeep, PP_CLUB_RUNGS, PP_CLUB_IDS, ppClubIds, ppClubOld, ppClubRise, ppClubGold, ppInitials, ppBackSvg, ppPackBackSvg, ppSealSvg, PP_TUTOR, ppTutor});
};
