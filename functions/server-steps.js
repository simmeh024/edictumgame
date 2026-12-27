/* Steps kept on the server (docs/server-pages.md, Steps): a nation that has reached the pages kept on the server starts,
   pays for, finishes and uses the steps they show. What the steps are is in the pack an admin put there; what a nation may
   do with them is functions/server-steps-core.js. What it has done is in a record only the server writes, so a page neither
   loses it nor makes it up, and the times are this clock's:

     srvPgOf/{uid}   the nation's state (server-steps-core.js). Server only; the page is told of it (stView)

   The credits are the Research Programme's (n.nrp: re earned, rs spent). A study's price goes on sp here as it starts; the
   next save must have spent as much more, and is made to if it has not (functions/research-rules.js rsSettle, which notes in
   nrp.zs how much of sp the record has counted). Materials are the page's own to give up, as an institution's are: the
   server keeps how much was handed in.

   What the steps do for the nation is in its saved record, n.sx {f: {hook: figure}, c: {hook: choice}}, written by the
   server at every save (stepsSave) and by nobody else. */
import { HttpsError } from 'firebase-functions/v2/https';
import { spLive, spReached, spRules } from './server-pages.js';
import { spWhole } from './server-pages-core.js';
import { callerMs } from './forbidden.js';
import { stClean, stDue, stGive, stMark, stNext, stStart, stUse, stView, ST_ID } from './server-steps-core.js';
import { rsClean } from './research-rules.js';

export const isServerStepOp = op => op === 'spDo';
export const ST_OF = 'srvPgOf';
const WHY = { open: 'That is not open to you now.', busy: 'A study is under way there: one at a time.', materials: 'Not all of its materials have been handed in.',
  credits: 'You do not have enough Research Credits for it yet.', wait: 'It was used a short while ago, and has to wait.', choice: 'That cannot be chosen.', same: 'That is the choice you have now.', give: 'It asks for no more of that now.' };
const no = (why, more = {}) => { throw new HttpsError('failed-precondition', WHY[why], { code: 'sp_' + why, ...more }); };
const foundedAt = n => Number(n && n.founded) || 0;

/* the credits a saved record has left for these steps: what it has, less what of theirs it has not counted yet */
export function stCredits(n, st) { const p = rsClean(n && n.nrp); return p ? p.re - p.rs - Math.max(0, st.sp - p.zs) : 0; }

/* civic op spDo {k: 'state' | 'seen' (the pages were opened) | 'start' {id} | 'give' {id, m: [goods, timber, iron]} | 'use' {id, c?}} → {v, st, mark, ...}.
   Every answer carries the whole state, so a page never works from an old one */
const KINDS = ['state', 'seen', 'start', 'give', 'use'];
export async function serverStepOp(db, who, auth, d) {
  const k = KINDS.includes(d.k) ? d.k : '', id = typeof d.id === 'string' && ST_ID.test(d.id) ? d.id : '';
  if (!k || (k !== 'state' && k !== 'seen' && !id)) throw new HttpsError('invalid-argument', 'Choose what to do.');
  const L = await spLive(auth);
  return db.runTransaction(async tx => {
    const ref = db.doc(ST_OF + '/' + who.uid), e = await spReached(tx, who, auth, L), s = await tx.get(ref), now = Date.now(), R = L.rules;
    const st = stClean(s.exists ? s.data() : null, foundedAt(e.n)), was = JSON.stringify(st), done = stDue(R, st, now), out = {};
    if (k === 'seen') st.o = st.o || now;
    else if (k === 'give') { out.took = stGive(R, st, id, d.m); if (!out.took) no('give'); }
    else if (k === 'start') { const why = stStart(R, st, id, stCredits(e.n, st), now, callerMs); if (why) no(why); }
    else if (k === 'use') { const why = stUse(R, st, id, d.c, now, callerMs); if (why) no(why, why === 'wait' ? { until: stNext(R, st, id, callerMs) } : {}); }
    if (JSON.stringify(st) !== was) tx.set(ref, { ...st, v: L.v, t: now });
    return { v: L.v, st: stView(R, st, now, callerMs), mark: stMark(R, st), ...(done.length ? { done } : {}), ...out };
  });
}

/* for a save (functions/civic.js settleSave): n.sx as the server has it, and the credits spent on these steps in all, which
   the record's research must show. Read only for a record with the whole Research Programme, so no other save reads more
   than it did; a record without it carries no n.sx */
export async function stepsSave(read, uid, before, n, now) {
  if (!spWhole(before)) { delete n.sx; return 0; }
  const s = await read(ST_OF + '/' + uid), st = s && s.exists ? stClean(s.data(), foundedAt(before)) : null, L = st ? await spRules(now) : null;
  if (!st || !L) { if (before.sx && st) n.sx = before.sx; else delete n.sx; return st ? st.sp : 0; }
  stDue(L.rules, st, now);
  const mark = stMark(L.rules, st);
  if (mark) n.sx = mark; else delete n.sx;
  return st.sp;
}
