/* People of the place (28 November 2026; game/edictum.html, "people of the place"): the server's half, kept apart so the
   tests can run it (test/place-people.test.mjs).

   The people living on a hex go with it. A battle won takes the hex and its people: the attacker's game counts them
   (pp, in millions: a city's people on a city hex, its share of the countryside on any other) and the referee holds
   that figure to what the defender's own record allows (ppHeld), then seals it (ppText, signed like a conquest) so the
   defender's game, and every other, can subtract exactly that many and no more. A figure nobody sealed moves no one.

   Free cities (functions/free-cities.js) are the other half: places whose people belong to no nation. */
export const PP_SEAL = 'edictum-people-1';
/* the most a city hex can hold of its nation's people, and a hex of countryside: PP_HEX_K times an even share of its
   land (never above PP_HEX_MIN of the nation on a small one) */
export const PP_CITY = 0.5, PP_HEX_K = 2.5, PP_HEX_MIN = 0.06;
const DAY = 86400000;
const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
/* a figure in millions as sealed: four decimals (a hundred people) */
export const ppRound = v => Math.round(Math.max(0, num(v)) * 1e4) / 1e4;
export const ppStr = v => ppRound(v).toFixed(4);
export function ppText(uid, c, t, d, pp) { return [PP_SEAL, uid, c, t, d, ppStr(pp)].join('|'); }
function logistic(P0, K, r, dt) { return P0 <= K ? K / (1 + (K - P0) / P0 * Math.exp(-r * dt)) : K + (P0 - K) * Math.exp(-0.02 * dt); }
/* a player's people now, from its record as saved: the game's popNow (growth towards its ceiling, the losses of a war,
   migration), without the people still being counted in (pp ramps), which only add */
export function popOf(n, now) {
  if (!n || typeof n !== 'object') return 0.1;
  const P0 = Math.max(0.1, num(n.pop) || 5), at = num(n.popAt) || now, dt = Math.max(0, now - at) / DAY;
  const K = num(n.pk) || Math.max(50, P0 * 1.5), r = Math.min(0.3, Math.max(0, num(n.pr) || 0.02));
  const w = Math.min(0.2, Math.max(0, num(n.pwl))), m = n.mig && typeof n.mig === 'object' ? num(n.mig.i) - num(n.mig.o) : 0;
  return Math.max(0.1, logistic(P0, K, r, Math.min(dt, 3650)) * (w > 0 ? Math.exp(-w * Math.min(dt, 30)) : 1) + m * Math.min(dt, 3650));
}
/* how many hexes a record holds, roughly: its core and its claims and conquests */
const hexesOf = n => 16 + (Array.isArray(n.claims) ? n.claims.length : 0) + (Array.isArray(n.conq) ? n.conq.filter(e => e && !e.n).length : 0);
/* the people the referee lets a battle take from record n on hex c: what the attacker's game counted (want), held to the
   most such a hex can hold; 0 for a figure that is not a number */
export function ppHeld(n, c, want, now, cap) {
  if (!n || typeof n !== 'object' || typeof want !== 'number' || !isFinite(want) || want <= 0) return 0;
  /* cap: the final assault on a capital the referee found besieged on this hex, a city whether or not the record lists it */
  const P = popOf(n, now), city = !!cap || Array.isArray(n.cities) && n.cities.some(x => x && x.c === c);
  const most = (city ? PP_CITY : Math.min(PP_HEX_MIN, PP_HEX_K / Math.max(16, hexesOf(n)))) * P;
  return ppRound(Math.min(want, most));
}
