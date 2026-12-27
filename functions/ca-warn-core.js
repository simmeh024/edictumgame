/* The warning ladder: its rules (#856; docs/ca-warnings.md; ideas 151, 460 and 487 in the private design document). One pure
   module, with no import, no clock and no Firebase. What is kept of a warning, and where: functions/ca-warnings.js; when the
   server looks: functions/ca-warn-due.js.

   A march is seen when a level of the ladder covers its target and no more of its way is left than that level sees at. The
   level that counts is the best one covering the target at that moment. A march nobody saw before it arrived is unseen.

   One level is built: the border patrols, free, on every border hex. A later part adds its level at the end of WARN_LEVELS
   with what it tells (a post #857, radar and the installation #881), the share it sees at to the config's warn.left, and what it
   covers to warnCover. */

const fin = x => typeof x === 'number' && Number.isFinite(x);

/* the levels, lowest first, and all that a warning of each says (warnOf). A level is added, never moved */
export const WARN_LEVELS = Object.freeze([
  Object.freeze({ l: 1, n: 'Border patrols', tells: Object.freeze(['c', 'end', 'f']) }),
]);
/* the config's entry: the share of a march still to go when each level sees it, level 1 first */
export const WARN_LEFT = 'warn.left';
/* the shares, one a level, out of the config: get(key) gives an entry's value. 0: that level sees nothing (no value, or none
   that is a share) */
export function warnLeft(get) {
  const v = get(WARN_LEFT), a = Array.isArray(v) ? v : [];
  return WARN_LEVELS.map((_, i) => (fin(a[i]) && a[i] > 0 && a[i] <= 1 ? a[i] : 0));
}

/* the best level that covers an attack's target now, or 0. g: the ground of its route, seen from the attacker's side
   (functions/ca-march-core.js MARCH_GROUND); held: a division of the nation attacked holds the target in the field.
     1  a border hex: one the attack steps onto from land it holds itself, which is how an attack sets out; or a hex held in
        the field, which is the front. A hex further inland is not one: the attacker lost the last hex of its way since, or
        came over water. The server has no map of whose land is whose, so the attack's own route tells it */
export function warnCover({ g, held = false }) {
  const last = typeof g === 'string' && g.length > 1 ? g[g.length - 2] : '';
  return held === true || last === 'o' || last === 'h' ? 1 : 0;
}

/* has a march that has gone this share of its way been seen by level l? left: warnLeft's */
export const warnSees = (l, gone, left) => l > 0 && left[l - 1] > 0 && fin(gone) && gone >= 1 - left[l - 1] - 1e-9;
/* the next share of its way at which a level may see a march that has gone this one, or null: one look a level at most */
export function warnNext(gone, left) {
  const next = left.filter(x => x > 0).map(x => 1 - x).filter(x => x > gone + 1e-9);
  return next.length ? Math.min(...next) : null;
}

/* a warning as the nation attacked reads it, from what the server knows (src). Only what its level tells is made; nothing else
   of src is ever copied:
     c    the hex the troops are coming to
     end  when they are there
     f    whose they are
   → {l, sn, …}: its level and when they were seen */
export function warnOf(l, src) {
  const L = WARN_LEVELS.find(x => x.l === l);
  if (!L) throw new Error('no such level of warning: ' + l);
  const out = { l, sn: src.sn };
  for (const k of L.tells) out[k] = src[k];
  return out;
}
