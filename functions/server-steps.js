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
import { stClean, stDue, stGive, stMark, stNext, stNote, stStart, stUse, stView, ST_ID } from './server-steps-core.js';
import { rsClean } from './research-rules.js';
import { marksHome, marksMove, marksPlace, marksRead, marksSpan, marksWrite } from './region-marks.js';
import { cityPick, lawPick, rowPick, tripPick } from './step-picks.js';

export const isServerStepOp = op => op === 'spDo';
export const ST_OF = 'srvPgOf';
const WHY = { open: 'That is not open to you now.', busy: 'A study is under way there: one at a time.', materials: 'Not all of its materials have been handed in.',
  credits: 'You do not have enough Research Credits for it yet.', wait: 'It was used a short while ago, and has to wait.', choice: 'That cannot be chosen.', same: 'That is the choice you have now.', out: 'One is on its way already.', all: 'There is nothing left to find there.', city: 'Choose one your nation has, of its cities, other than your capital.', law: 'Your nation does not have that law.', full: 'More than 25 building blocks are in use there now.', text: 'Write between 1 and 80 characters.', words: 'Choose other words for it.', place: 'Choose where it stands first.', look: 'Choose how it looks.', name: 'Its name is too short or too long.', over: 'One is under way in the region: wait until it is over.', spot_map: 'It cannot stand there: choose a hex of land.', spot_city: 'It cannot stand on a city.', spot_mark: 'Something stands on that hex already.', spot_full: 'There is no room for another one in this region.', give: 'It asks for no more of that now.' };
const no = (why, more = {}) => { throw new HttpsError('failed-precondition', WHY[why], { code: 'sp_' + why, ...more }); };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const foundedAt = n => Number(n && n.founded) || 0;

/* the credits a saved record has left for these steps: what it has, less what of theirs it has not counted yet */
export function stCredits(n, st) { const p = rsClean(n && n.nrp); return p ? p.re - p.rs - Math.max(0, st.sp - p.zs) : 0; }

/* civic op spDo {k: 'state' | 'seen' (the pages were opened) | 'start' {id} | 'give' {id, m: [goods, timber, iron]} | 'use' {id, c?} | 'home' {h: hook}} → {v, st, mark, ...}.
   Every answer carries the whole state, so a page never works from an old one */
const KINDS = ['state', 'seen', 'start', 'give', 'use', 'note', 'home'], BARE = ['state', 'seen', 'home'];
export async function serverStepOp(db, who, auth, d) {
  const k = KINDS.includes(d.k) ? d.k : '', id = typeof d.id === 'string' && ST_ID.test(d.id) ? d.id : '';
  if (!k || (!BARE.includes(k) && !id)) throw new HttpsError('invalid-argument', 'Choose what to do.');
  const L = await spLive(auth);
  return db.runTransaction(async tx => {
    const ref = db.doc(ST_OF + '/' + who.uid), e = await spReached(tx, who, auth, L), s = await tx.get(ref), now = Date.now(), R = L.rules;
    const st = stClean(s.exists ? s.data() : null, foundedAt(e.n)), was = JSON.stringify(st), done = stDue(R, st, now), out = {}, reg = e.n.reg || (e.saved && e.saved.get('reg'));
    /* the marks of the region, read when this nation has one or asks for a place for one */
    const hexed = k === 'use' && own(R.steps, id) && R.steps[id].use && R.steps[id].use.kind === 'hex', timed = k === 'use' && !hexed && own(R.steps, id) && R.steps[id].use && R.steps[id].use.kind === 'span';
    if (timed) { if (!st.d[id]) no('open'); const t = stNext(R, st, id, callerMs); if (t > now) no('wait', { until: t }); }
    const M = await marksRead(tx, db, R, st, reg, hexed || timed, hexed && d.c && typeof d.c === 'object' ? { c: d.c.c, uid: who.uid } : null);
    marksMove(R, st, reg, e.n);
    if (k === 'seen') st.o = st.o || now;
    else if (k === 'home') marksHome(R, st, typeof d.h === 'string' ? d.h : '', reg, e.n);
    else if (k === 'give') { out.took = stGive(R, st, id, d.m); if (!out.took) no('give'); }
    else if (k === 'start') { const why = stStart(R, st, id, stCredits(e.n, st), now, callerMs); if (why) no(why); }
    else if (k === 'use') {
      const kind = own(R.steps, id) && R.steps[id].use ? R.steps[id].use.kind : '', c = d.c;
      const pick = timed ? marksSpan(R, L.near, st, id, { uid: who.uid, name: e.n.name }, reg, M, now, callerMs) : hexed ? marksPlace(R, st, id, c, e.n, who.uid, reg, M, now) : kind === 'job' && c && typeof c === 'object' ? { p: { k: c.k, id: c.id, t: now } }
        : kind === 'city' ? cityPick(R, st, id, c, e.n, reg) : kind === 'law' ? lawPick(R, st, id, c, e.n) : kind === 'row' ? rowPick(R, st, id, c, e.n, now, callerMs) : kind === 'trip' ? tripPick(R, st, id, now, callerMs) : { p: c };
      if (!st.d[id] && !hexed) no('open');
      if (pick.why) no(pick.why, pick.until ? { until: pick.until } : {});
      if (pick.free) delete st.u[id];
      const why = stUse(R, st, id, pick.p, now, callerMs); if (why) no(why, why === 'wait' ? { until: stNext(R, st, id, callerMs) } : {});
      if (pick.z) st.z[id] = pick.z;
    }
    else if (k === 'note') { const why = stNote(R, st, id, d.c); if (why && why !== 'same') no(why); }
    if (JSON.stringify(st) !== was) tx.set(ref, { ...st, v: L.v, t: now });
    marksWrite(tx, db, R, L.near, st, { uid: who.uid, name: e.n.name }, M, now);
    return { v: L.v, st: stView(R, st, now, callerMs), mark: stMark(R, st, L.near), ...(done.length ? { done } : {}), ...out };
  });
}

const NONE = Object.freeze({ sp: 0, g: 0 });
/* for a save (functions/civic.js settleSave): n.sx as the server has it, and the credits these steps cost (sp) and gave (g)
   in all, which the record's research must show. Read only for a record with the whole Research Programme, so no other save reads more
   than it did; a record without it carries no n.sx */
export async function stepsSave(read, uid, before, n, now) {
  if (!spWhole(before)) { delete n.sx; return NONE; }
  const s = await read(ST_OF + '/' + uid), st = s && s.exists ? stClean(s.data(), foundedAt(before)) : null, L = st ? await spRules(now) : null;
  if (!st || !L) { if (before.sx && st) n.sx = before.sx; else delete n.sx; return st ? { sp: st.sp, g: st.g } : NONE; }
  stDue(L.rules, st, now);
  const mark = stMark(L.rules, st, L.near);
  if (mark) n.sx = mark; else delete n.sx;
  return { sp: st.sp, g: st.g };
}
/* the mission whose works a step ended sooner, for embassy-rules.js: its host and by how much at the most. From n.sx as
   stepsSave has just written it */
export function soonOf(n) {
  const x = n && n.sx, c = x && x.c && x.c.soon, h = Number(x && x.f && x.f.soon) || 0;
  return c && c.k === 'em' && h > 0 ? { id: c.id, ms: Math.min(h, 24) * 3600000 } : null;
}
