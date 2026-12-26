/* What a nation's saved record does to its divisions' readiness (#802; docs/ca-readiness.md). A module of its own, which imports
   rules alone: the resolver's handlers read it too (functions/ca-march-due.js, for a battle's report, #834), and may not
   import functions/ca-ready.js, whose bases import the resolver. */
import { rdMods } from './ca-ready-core.js';
import { milReady } from './war-rules.js';
import { rsWar } from './research-rules.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* what a nation's saved record gives every division (rdMods): the Army Reserve and Rapid Mobilisation policies, the
   research that brings readiness back sooner (rsWar rcut), and the "+3 bonus": any readiness today's pool holds beyond
   its base and the Army Reserve (milReady extra: an Arsenal, veterans in the reserve, research that holds more). The game
   reads the same from the nation it shows (game/lazy/cadivs.js) */
export function rdModsOf(rec, now = Date.now()) {
  const n = plain(rec) ? rec : {}, pol = plain(n.policies) ? n.policies : {};
  let extra = 0, cut = 0;
  try { extra = milReady(n, now).extra || 0; } catch { extra = 0; }
  try { cut = rsWar(n).rcut || 0; } catch { cut = 0; }
  return rdMods({ reserve: !!pol.reservists, rapid: !!pol.rapidMobilisation, extra: extra > 0, cut });
}
