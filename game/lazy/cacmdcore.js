// GENERATED from functions/ca-cmd-core.js by tools/ca-cmd-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-cmd-lazy.mjs
// The commander rules of Operation Citadel Ares as a lazy page (docs/ca-commanders.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).cacmdcore=function(G){
'use strict';
const {} = G;
/* Commanders with preset ranks: the rules (#801; docs/ca-commanders.md; ideas 163, 164, 166 and 478 in the private design
   document). No import, no clock: the server's op (functions/ca-cmd.js) runs this module, and the game runs the very same
   code as a lazy page, game/lazy/cacmdcore.js, written from it by node tools/ca-cmd-lazy.mjs (a test fails while the copy
   is not current). So a page and the server keep one set of rules.

   Every division has a commanding officer, kept in its record (caForces/{uid} div[id].c, functions/ca-div-core.js
   cmdKept):
     c {nm, r, t, m}: the name; the rank, by its NATO officer code (5 for OF-5 to 9 for OF-9); since when it holds that
     rank; and the merit banked in it (whole days of service, see below). A division with no c (one formed before
     commanders, or by Muster Day) is commanded by a Colonel named from its id, in the rank since its forming.
   - The name is generated from two word lists, never typed (rank names, medal names and memorials stay word lists: the
     owner's decision 4, idea 694): the same seed always gives the same name, and a nation's commanders never share one.
   - The ranks are the Classic preset's (idea 163). The Rank Designer and the other presets are #886, later; a rank keeps
     its code, so a preset renames it and never changes what it does.
   - The rank caps the division's battalion slots (idea 478; the slot rule is the division rules', ca-div-core.js
     RANK_SLOTS and divSlots): a Colonel commands four battalions, a General eight.
   - A commander is promoted through victories, training and time (idea 164). Merit is counted in days of service in the
     rank, in the region's own time: every whole day counts one, and the commander banks cmd.train for each readiness
     grade the division is raised (training) and cmd.win for each victory (battles, part 1d). The next rank needs
     cmd.need of it. The player promotes; the server checks the merit and seals the promotion (op caCmdUp). Merit beyond
     what the rank needed carries into the new one. */

/* the Classic preset's ranks a division's commander holds, by officer code (idea 163) */
const CMD_RANKS = Object.freeze({
  5: Object.freeze({ code: 'OF-5', name: 'Colonel', short: 'Col.' }),
  6: Object.freeze({ code: 'OF-6', name: 'Brigadier', short: 'Brig.' }),
  7: Object.freeze({ code: 'OF-7', name: 'Major General', short: 'Maj. Gen.' }),
  8: Object.freeze({ code: 'OF-8', name: 'Lieutenant General', short: 'Lt. Gen.' }),
  9: Object.freeze({ code: 'OF-9', name: 'General', short: 'Gen.' }),
});
const CMD_PRESET = 'Classic';
const LADDER = Object.keys(CMD_RANKS).map(Number).sort((a, b) => a - b);
const CMD_FIRST = LADDER[0], CMD_TOP = LADDER[LADDER.length - 1];
/* the config's keys (functions/ca-config.json, part ca1) */
const CMD_CFG = Object.freeze({ need: 'cmd.need', train: 'cmd.train', win: 'cmd.win' });
const CMD_KEYS = Object.freeze([CMD_CFG.need, CMD_CFG.train, CMD_CFG.win]);
/* a day, the unit of merit, in milliseconds of the region's own time (the caller turns it into real time) */
const CMD_DAY = 86400000;
const CMD_MERIT_MAX = 1e6;

/* the word lists a commander's name is made of: a given name and a family name, invented, none of a famous soldier */
const CMD_GIVEN = Object.freeze([
  'Ada', 'Albrecht', 'Alma', 'Ambrose', 'Anselm', 'Astrid', 'Augustin', 'Aurelia', 'Barnaby', 'Beatrix', 'Bertram',
  'Casimir', 'Cecily', 'Clement', 'Constance', 'Cornelius', 'Dorothea', 'Edmund', 'Eleanor', 'Elias', 'Emmeline',
  'Ferdinand', 'Florian', 'Frederica', 'Gideon', 'Greta', 'Hector', 'Henrietta', 'Hugo', 'Ida', 'Ignatius', 'Imogen',
  'Isidore', 'Jasper', 'Josephine', 'Leopold', 'Lucian', 'Ludmila', 'Magnus', 'Margarethe', 'Matilda', 'Maximilian',
  'Mina', 'Octavia', 'Oswin', 'Ottilie', 'Philippa', 'Quentin', 'Rowena', 'Rupert', 'Sabine', 'Septimus', 'Sophronia',
  'Tabitha', 'Theodora', 'Thaddeus', 'Ulrike', 'Valentin', 'Vera', 'Wilhelmina', 'Xavier', 'Yolanda', 'Zeno', 'Zofia',
]);
const CMD_FAMILY = Object.freeze([
  'Ashcombe', 'Ashby-Vane', 'Bellhaven', 'Blackthorn', 'Bramwell', 'Brandt', 'Brightwater', 'Carrow', 'Castellan',
  'Castillo', 'Clayborne', 'Coldharbour', 'Corrigan', 'Crane', 'Danvers', 'Draycott', 'Dunmore', 'Duval', 'Elmsworth',
  'Everard', 'Fairweather', 'Falconer', 'Fenwick', 'Ferreira', 'Fitzwarren', 'Fothergill', 'Galloway', 'Gantry',
  'Garrick', 'Greaves', 'Gristwood', 'Hallam', 'Hargreave', 'Hawthorne', 'Holloway', 'Kestrel', 'Kingsmill', 'Kowal',
  'Lambert', 'Larkspur', 'Lindqvist', 'Lockwood', 'Loxley', 'Marchbank', 'Merriweather', 'Moreau', 'Mortlake',
  'Nettleford', 'Northcote', 'Novak', 'Oakenshaw', 'Okafor', 'Ormsby', 'Pemberton', 'Penhallow', 'Petrova',
  'Pickering', 'Quarrie', 'Radcliffe', 'Ravensworth', 'Redmayne', 'Rookwood', 'Rossi', 'Saltmarsh', 'Sandford',
  'Scarlett', 'Selwyn', 'Shrike', 'Stanhope', 'Stonebridge', 'Strand', 'Swinburne', 'Tallis', 'Thackeray',
  'Thistlewood', 'Thorne', 'Tolliver', 'Trevelyan', 'Truscott', 'Underhill', 'Valdés', 'Vance', 'Varga', 'Verity',
  'Wainwright', 'Warburton', 'Waverley', 'Westerby', 'Whitlock', 'Winterbourne', 'Woodville', 'Wren', 'Yardley',
  'Yelverton', 'Zaleski', 'Zamora',
]);

/* why a promotion cannot be made: the same words on the page and from the server */
const CMD_WHY = Object.freeze({
  ca_cmd_bad: 'That is not a promotion.',
  ca_cmd_nation: 'Found your nation first.',
  ca_cmd_stale: 'Your divisions changed meanwhile: look again.',
  ca_cmd_none: 'No such division of yours.',
  ca_cmd_top: 'A General is the highest rank a division’s commander holds.',
  ca_cmd_cfg: 'Promotions are not ready yet.',
  ca_cmd_merit: 'The commander has not earned the next rank yet.',
});

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const NAME = /^[\p{L}][\p{L}' .-]{0,59}$/u;
const rankOk = r => Number.isInteger(r) && has(CMD_RANKS, r);
const nth = (v, i) => (Array.isArray(v) && fin(v[i]) ? v[i] : null);

/* a seed's 32-bit hash (FNV-1a): the same on the server and the page */
function seedOf(s) {
  let h = 0x811c9dc5;
  const t = String(s);
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/* a commander's name from a seed (the division's id): the pair the seed picks, or the next pair not in taken (the names
   of the nation's other commanders), stepping through every pair once */
function cmdName(seed, taken) {
  const G = CMD_GIVEN.length, F = CMD_FAMILY.length, N = G * F, used = new Set(Array.isArray(taken) ? taken : []);
  /* a step that shares no factor with N visits every pair once, and one near 2/5 of N scatters the next names */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let STEP = Math.floor(N * 0.4) | 1;
  while (gcd(STEP, N) !== 1) STEP += 2;
  let i = seedOf(seed) % N;
  for (let k = 0; k < N; k++, i = (i + STEP) % N) {
    const nm = CMD_GIVEN[i % G] + ' ' + CMD_FAMILY[Math.floor(i / G) % F];
    if (!used.has(nm)) return nm;
  }
  return CMD_GIVEN[0] + ' ' + CMD_FAMILY[0];
}
/* a new division's commander: a Colonel (CMD_FIRST), named from the division's id, in the rank from now, nothing banked */
const cmdNew = (id, now, taken) => ({ nm: cmdName(id, taken), r: CMD_FIRST, t: fin(now) ? now : 0, m: 0 });
/* a division's commander as kept, made whole: its record's c while well formed, else a Colonel named from its id, in the
   rank since the division's forming */
function cmdOf(d, id) {
  const c = plain(d) && plain(d.c) ? d.c : null;
  if (c && typeof c.nm === 'string' && NAME.test(c.nm) && rankOk(c.r) && fin(c.t)) return { nm: c.nm, r: c.r, t: c.t, m: Number.isInteger(c.m) && c.m >= 0 ? Math.min(c.m, CMD_MERIT_MAX) : 0 };
  return cmdNew(typeof id === 'string' ? id : '', plain(d) && fin(d.at) ? d.at : 0, []);
}
/* the names of a nation's commanders now, divisions in id order (army: the record's div) */
const cmdNames = div => Object.keys(plain(div) ? div : {}).sort().map(id => cmdOf(div[id], id).nm);
/* a rank's words: "Colonel", or with the code "Colonel (OF-5)" */
const cmdRank = r => (rankOk(r) ? CMD_RANKS[r].name : '');
const cmdTitle = c => (c && rankOk(c.r) ? `${CMD_RANKS[c.r].name} ${c.nm}` : '');

/* merit now: whole days of service in the rank since t (dayMs: a day in real milliseconds, the region's own time), and
   what was banked */
function cmdMerit(c, now, dayMs) {
  const k = c && fin(c.t) && fin(now) && now > c.t && dayMs > 0 ? Math.floor((now - c.t) / dayMs) : 0;
  return Math.min(CMD_MERIT_MAX, k + (c && Number.isInteger(c.m) && c.m > 0 ? c.m : 0));
}
/* the merit a commander of rank r needs for the next rank, or null (the top rank, or the config's number missing) */
function cmdNeed(vals, r) {
  if (!rankOk(r) || r >= CMD_TOP) return null;
  const x = nth(vals && vals[CMD_CFG.need], r - CMD_FIRST);
  return x !== null && x >= 1 ? Math.round(x) : null;
}
/* when the commander will have earned the next rank by time alone (no victory or training meanwhile), or null */
function cmdDue(vals, c, dayMs) {
  const need = cmdNeed(vals, c && c.r);
  if (need === null || !(dayMs > 0) || !c || !fin(c.t)) return null;
  const banked = Number.isInteger(c.m) && c.m > 0 ? c.m : 0;
  return c.t + Math.max(0, need - banked) * dayMs;
}
/* why commander c cannot be promoted now, or '' */
function cmdWhy(vals, c, now, dayMs) {
  if (!c || !rankOk(c.r)) return 'ca_cmd_none';
  if (c.r >= CMD_TOP) return 'ca_cmd_top';
  const need = cmdNeed(vals, c.r);
  if (need === null || !(dayMs > 0)) return 'ca_cmd_cfg';
  return cmdMerit(c, now, dayMs) >= need ? '' : 'ca_cmd_merit';
}
/* the promoted commander: the next rank from now, the merit beyond what it needed banked in it. The caller checks
   cmdWhy first */
function cmdPromote(vals, c, now, dayMs) {
  const need = cmdNeed(vals, c.r) || 0;
  return { nm: c.nm, r: Math.min(CMD_TOP, c.r + 1), t: now, m: Math.max(0, cmdMerit(c, now, dayMs) - need) };
}
/* merit banked: training (cmd.train, a readiness grade raised) or a victory (cmd.win, part 1d's battles) */
function bank(c, x) {
  const k = fin(x) && x > 0 ? Math.round(x) : 0;
  return { ...c, m: Math.min(CMD_MERIT_MAX, (Number.isInteger(c.m) && c.m > 0 ? c.m : 0) + k) };
}
const cmdTrain = (vals, c) => bank(c, vals && vals[CMD_CFG.train]);
const cmdWin = (vals, c) => bank(c, vals && vals[CMD_CFG.win]);

/* what a page shows for division d (id its id): the commander, the rank's words, the merit, what the next rank needs and
   when it is due by time alone, and why it cannot be promoted now ('' when it can) */
function cmdView(vals, d, id, now, dayMs) {
  const c = cmdOf(d, id), need = cmdNeed(vals, c.r);
  return { c, rank: CMD_RANKS[c.r], next: c.r < CMD_TOP ? CMD_RANKS[c.r + 1] : null, merit: cmdMerit(c, now, dayMs), need, due: cmdDue(vals, c, dayMs), why: cmdWhy(vals, c, now, dayMs) };
}
/* a promotion as asked for: {rv, d}, or null */
function cmdInput(q) {
  if (!plain(q)) return null;
  const { rv, d } = q;
  if (!Number.isInteger(rv) || rv < 0 || rv > 1e12) return null;
  if (typeof d !== 'string' || !ID.test(d) || d in {}) return null;
  return { rv, d };
}
return Object.freeze({CMD_RANKS, CMD_PRESET, CMD_FIRST, CMD_CFG, CMD_KEYS, CMD_DAY, CMD_MERIT_MAX, CMD_GIVEN, CMD_FAMILY, CMD_WHY, cmdName, cmdNew, cmdOf, cmdNames, cmdRank, cmdTitle, cmdMerit, cmdNeed, cmdDue, cmdWhy, cmdPromote, cmdTrain, cmdWin, cmdView, cmdInput});
};
