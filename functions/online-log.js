// Who was online over the last day, for the admin portal's Online players chart (game/parts/js/2026-12-12-admin-online.js,
// 13 Dec 2026). The page used to draw its chart from its own checks while it was open, so it showed only the last hour
// and only while an admin watched. Now the front page's five-minute tick (functions/home-live.js) counts the players
// online as the page counts them (a save-health report in the last ADMIN_ONLINE_MS, one per player however many tabs)
// and keeps the counts in onlineLog/day: the times (t) and the counts (n) side by side, since Firestore keeps no list
// inside a list. The page reads them with its list (functions/admin.js onlinePlayers), so the day is there whether or
// not anyone had the page open. Each tick: one query that reads only the uid field, one read and one write.
// Nobody else reads the record (firestore.rules: onlineLog is the server's alone).
import { Timestamp } from 'firebase-admin/firestore';

export const ADMIN_ONLINE_MS = 3 * 60000, OL_DOC = 'onlineLog/day', OL_DAY = 86400000, OL_KEEP = 25 * 3600000, OL_MAX = 400;

/* the players online now: distinct players with a report in the last ADMIN_ONLINE_MS */
export async function onlineCount(db, now = Date.now()) {
  const qs = await db.collection('saveHealth').where('t', '>', Timestamp.fromMillis(now - ADMIN_ONLINE_MS)).select('uid').get();
  return new Set(qs.docs.map(d => d.get('uid')).filter(Boolean)).size;
}

/* the kept counts as [time, count] pairs, oldest first: junk dropped, one count a time */
export function olPairs(d) {
  const t = Array.isArray(d?.t) ? d.t : [], n = Array.isArray(d?.n) ? d.n : [], by = new Map();
  for (let i = 0; i < t.length && i < n.length; i++) {
    const a = Number(t[i]), c = Number(n[i]);
    if (Number.isFinite(a) && a > 0 && Number.isInteger(c) && c >= 0) by.set(a, c);
  }
  return [...by].sort((x, y) => x[0] - y[0]);
}
/* the record with one more count: older than OL_KEEP dropped, at most OL_MAX kept */
export function olAdd(d, at, n) {
  const p = olPairs(d).filter(x => x[0] > at - OL_KEEP && x[0] !== at);
  if (Number.isFinite(at) && Number.isInteger(n) && n >= 0) p.push([at, n]);
  p.sort((x, y) => x[0] - y[0]);
  const k = p.slice(-OL_MAX);
  return { t: k.map(x => x[0]), n: k.map(x => x[1]), at };
}
/* the last day's counts for the page, as {t, n}, and from: the oldest count kept. The record keeps OL_KEEP, longer
   than a day, so a from inside the day is when the counting began (the page says so) */
export function olDay(d, now = Date.now()) {
  const all = olPairs(d), p = all.filter(x => x[0] > now - OL_DAY && x[0] <= now);
  return { t: p.map(x => x[0]), n: p.map(x => x[1]), from: all.length ? all[0][0] : 0 };
}

/* the tick: count, then add it to the record. homeLive runs one at a time (maxInstances 1, no retries), so a plain read
   and write is enough; a failed count writes nothing and leaves a gap in the line. */
export async function onlineLogTick(db, { now = Date.now(), count = onlineCount } = {}) {
  const n = await count(db, now);
  const ref = db.doc(OL_DOC), snap = await ref.get();
  const next = olAdd(snap.exists ? snap.data() : null, now, n);
  await ref.set(next);
  return { n, kept: next.t.length };
}

/* the page's read: the last day's counts */
export async function onlineHistory(db, now = Date.now()) {
  const snap = await db.doc(OL_DOC).get();
  return olDay(snap.exists ? snap.data() : null, now);
}
