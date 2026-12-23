/* The computer nations that play Par Pari a little above their own numbers (docs/par-pari.md › The tougher computer
   nations). The owner, 23 December 2026: ten a tiny bit harder to beat, two larger ones more (PP_TOUGH), and ten more
   that win 55 to 60% of their matches (PP_HARD). Par Pari only: on the map, in the rankings and at the Bureau of Exchange
   these nations keep the stats of functions/civic-data.json. No Firebase here, so a test can run it. */
import { PP_G } from './parpari-core.js';

/* how many points better a computer nation is on every stat, by its id */
export const PP_TOUGH = Object.freeze({
  'npc-ironsteppe-vagonar': 8,          // the two larger ones: 612 million citizens each
  'npc-lanterncoast-lumhara': 8,
  'npc-saffron-cardamar': 4,
  'npc-ambershallows-handelmond': 4,
  'npc-frostmarch-brimvik': 4,
  'npc-scatteredcrown-penvarrow': 4,
  'npc-emberisles-apaisance': 4,
  'npc-sunkenkingdoms-wendsey': 4,
  'npc-mistral-calvessa': 4,
  'npc-gilded-denarra': 4,
  'npc-highcrags-tickenhorn': 4,
  'npc-hollow-hallowdeep': 4
});

/* the hard ones: each with the points that bring it to about 57% of its matches won, against a nation that plays the best
   of three themes and its two strongest cards (test/par-pari-npcs.test.mjs counts it) */
export const PP_HARD = Object.freeze({
  'npc-lucanto': 9,
  'npc-obsidianrim-hyalona': 9,
  'npc-jadeterraces-oolanth': 8,
  'npc-northernpale-ilmavari': 4,
  'npc-longvalley-mallowdene': 12,
  'npc-coralreach-pelumoa': 12,
  'npc-cloudspine-saaveri': 12,
  'npc-wildwood-eibenhain': 14,
  'npc-ashen-solfatar': 13,
  'npc-silentmoors-kettlethwaite': 14
});
const POINTS = Object.freeze({ ...PP_TOUGH, ...PP_HARD });

/* a computer nation's stats as Par Pari plays them: each its points (PP_TOUGH, PP_HARD) higher, Crime and
   Corruption lower (PP_G: less of them is better), never past 1 or 99, so every card can still be won from it. Its figures
   follow, as ppNums works them out from these. A nation on neither list keeps its own stats. */
export function ppNpcStats(id, s) {
  const d = Object.hasOwn(POINTS, id) ? POINTS[id] : 0;
  if (!d) return s;
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.max(1, Math.min(99, v + (PP_G[k] < 0 ? -d : d)))]));
}
