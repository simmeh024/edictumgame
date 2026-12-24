/* A war begun without a casus belli (#843; functions/ca-undeclared.js, docs/ca-undeclared.md): its mark, and how long its
   attacker waits. Apart, as the arrival of a march (functions/ca-march-due.js), the marches and the referee ask it too, and
   this file needs nothing of theirs. */
import { forceRef } from './ca-forces.js';

/* the mark of such a war in its attacker's own record: n.wars[d].nd 1 */
export const UNDECL_MARK = 'nd';
/* where a declaration is noted for its attacker (functions/ca-power.js DEC_COL), ho beside its w */
const DEC = 'dec', FOE = /^[A-Za-z0-9_-]{1,40}$/;
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* does a record say its war with d began so */
export const undeclMark = (n, d) => !!(n && plain(n.wars) && plain(n.wars[d]) && n.wars[d][UNDECL_MARK] === 1);
/* the mark is the server's word: a war that is on keeps the one it began with, whatever a page sends */
export function undeclKeep(n, before, d) {
  const w = n && plain(n.wars) ? n.wars[d] : null;
  if (!plain(w)) return;
  if (undeclMark(before, d)) w[UNDECL_MARK] = 1; else delete w[UNDECL_MARK];
}
/* until when nation uid may attack nothing of nation d, in the caller's transaction (tx) or outside one (db for both); 0 when
   nothing holds it. theirs: when d last declared war on uid (its record's word). One it has declared since is another war, of
   its own beginning, and the wait of the one before is over with that one (#844) */
export async function undeclHold(tx, db, uid, d, now, theirs = 0) {
  if (typeof d !== 'string' || !FOE.test(d)) return 0;
  const ref = forceRef(db, uid, DEC, d), s = tx === db ? await ref.get() : await tx.get(ref), ho = s.exists ? s.get('ho') : 0;
  if (!(typeof ho === 'number' && Number.isFinite(ho) && ho > now)) return 0;
  return theirs > s.get('w') ? 0 : ho;
}
