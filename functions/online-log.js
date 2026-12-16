// Who was online over the last day, for the admin portal's Online players chart (game/parts/js/2026-12-12-admin-online.js,
// 13 Dec 2026). The page used to draw its chart from its own checks while it was open, so it showed only the last hour
// and only while an admin watched. Now the front page's five-minute tick (functions/home-live.js) counts the players
// online as the page counts them (a save-health report in the last ADMIN_ONLINE_MS, one per player however many tabs)
// and keeps the counts in onlineLog/day: the times (t) and the counts (n) side by side, since Firestore keeps no list
// inside a list. The page reads them with its list (functions/admin.js onlinePlayers), so the day is there whether or
// not anyone had the page open. Each tick: one query that reads only the uid field, one read and one write.
// Nobody else reads the record (firestore.rules: onlineLog is the server's alone).
//
// Since 15 Dec 2026 each day's counts are also kept for good, one record a UTC day (onlineLog/d2026-12-15), for the
// Overview's Online card and its charts (game/parts/js/2026-12-11-overview-cards.js, game/lazy/onlinehist.js): 48 and
// 72 hours, the week, a month's trend, any date. Each tick adds one read and one write for its day; the first tick of a
// day (and the first after this was deployed) also completes the day before from the rolling record. The rolling record
// keeps since: when the counting began, so the page can say where the history starts.
import { Timestamp } from 'firebase-admin/firestore';

export const ADMIN_ONLINE_MS = 3 * 60000, OL_DOC = 'onlineLog/day', OL_DAY = 86400000, OL_KEEP = 25 * 3600000, OL_MAX = 400;
/* the history's reads: a span of at most OL_SPAN_MAX; up to OL_RAW_MAX every count, longer by the hour */
export const OL_HOUR = 3600000, OL_SPAN_MAX = 62 * OL_DAY, OL_RAW_MAX = 4 * OL_DAY;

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
/* when the counting began: the record's since, or before there was one its oldest count; 0 when nothing was counted */
export function olSince(d) {
  const s = Number(d?.since), p = olPairs(d), o = p.length ? p[0][0] : 0;
  return s > 0 && Number.isFinite(s) ? (o ? Math.min(s, o) : s) : o;
}
/* the record with one more count: older than OL_KEEP dropped, at most OL_MAX kept, since kept */
export function olAdd(d, at, n) {
  const p = olPairs(d).filter(x => x[0] > at - OL_KEEP && x[0] !== at);
  if (Number.isFinite(at) && Number.isInteger(n) && n >= 0) p.push([at, n]);
  p.sort((x, y) => x[0] - y[0]);
  const k = p.slice(-OL_MAX), was = olSince(d), first = k.length ? k[0][0] : 0;
  const since = was && first ? Math.min(was, first) : was || first;
  return { t: k.map(x => x[0]), n: k.map(x => x[1]), at, ...(since ? { since } : {}) };
}
/* the last day's counts for the page, as {t, n}, and from: when the counting began (the page says so when that is
   inside the day) */
export function olDay(d, now = Date.now()) {
  const p = olPairs(d).filter(x => x[0] > now - OL_DAY && x[0] <= now);
  return { t: p.map(x => x[0]), n: p.map(x => x[1]), from: olSince(d) };
}

/* ── the days kept for good ── */
/* the UTC day a time falls in: its start, and its record's path (onlineLog/d2026-12-15) */
export const olDayStart = t => t - (((t % OL_DAY) + OL_DAY) % OL_DAY);
export const olDayPath = t => 'onlineLog/d' + new Date(olDayStart(t)).toISOString().slice(0, 10);
/* a day's record with the rolling record's counts of that day added: one count a time, at most OL_MAX */
export function olDayMerge(d, roll, day) {
  const s = olDayStart(day), e = s + OL_DAY, by = new Map();
  for (const src of [d, roll]) for (const [a, c] of olPairs(src)) if (a >= s && a < e) by.set(a, c);
  const p = [...by].sort((x, y) => x[0] - y[0]).slice(-OL_MAX);
  return { day: new Date(s).toISOString().slice(0, 10), t: p.map(x => x[0]), n: p.map(x => x[1]) };
}

/* the tick: count, then add it to the record. homeLive runs one at a time (maxInstances 1, no retries), so a plain read
   and write is enough; a failed count writes nothing and leaves a gap in the line. */
export async function onlineLogTick(db, { now = Date.now(), count = onlineCount } = {}) {
  const n = await count(db, now);
  const ref = db.doc(OL_DOC), snap = await ref.get();
  const next = olAdd(snap.exists ? snap.data() : null, now, n);
  await ref.set(next);
  /* and the day's own record; a day's first count also completes the day before from the rolling record */
  const dRef = db.doc(olDayPath(now)), dSnap = await dRef.get();
  await dRef.set(olDayMerge(dSnap.exists ? dSnap.data() : null, next, now));
  if (!dSnap.exists) {
    const y = olDayStart(now) - 1, yRef = db.doc(olDayPath(y)), ySnap = await yRef.get(), yd = olDayMerge(ySnap.exists ? ySnap.data() : null, next, y);
    if (yd.t.length && (!ySnap.exists || yd.t.length !== olPairs(ySnap.data()).length)) await yRef.set(yd);
  }
  return { n, kept: next.t.length };
}

/* the page's read: the last day's counts */
export async function onlineHistory(db, now = Date.now()) {
  const snap = await db.doc(OL_DOC).get();
  return olDay(snap.exists ? snap.data() : null, now);
}

/* ── the history: any span, for the Overview's Online card and its charts ── */
/* a span asked for: whole milliseconds, ending no later than now, at most OL_SPAN_MAX long (the latest part kept);
   null when it is not a span */
export function olSpan(from, to, now) {
  let f = Math.floor(Number(from)), t = Math.floor(Number(to));
  if (!Number.isFinite(f) || !Number.isFinite(t) || f <= 0 || t <= f) return null;
  t = Math.min(t, now); if (t - f > OL_SPAN_MAX) f = t - OL_SPAN_MAX;
  return t > f ? { from: f, to: t } : { from: f, to: f };
}
/* the whole span in a few figures, from every count: how many counts, the mean (one decimal), the highest and when
   (the latest when it was reached twice), the lowest */
export function olSum(p) {
  if (!p.length) return { c: 0 };
  let hi = p[0], lo = p[0], s = 0;
  for (const x of p) { s += x[1]; if (x[1] >= hi[1]) hi = x; if (x[1] < lo[1]) lo = x; }
  return { c: p.length, avg: Math.round(s / p.length * 10) / 10, hi: hi[1], hiT: hi[0], lo: lo[1] };
}
/* the counts by the hour: each UTC hour's start (t), mean (n, one decimal), highest (hi), lowest (lo) and how many
   counts it had (c), side by side */
export function olHours(p) {
  const by = new Map();
  for (const [a, c] of p) {
    const h = a - (a % OL_HOUR); let b = by.get(h);
    if (!b) by.set(h, b = { s: 0, c: 0, hi: c, lo: c });
    b.s += c; b.c++; if (c > b.hi) b.hi = c; if (c < b.lo) b.lo = c;
  }
  const hs = [...by.keys()].sort((x, y) => x - y), B = hs.map(h => by.get(h));
  return { t: hs, n: B.map(b => Math.round(b.s / b.c * 10) / 10), hi: B.map(b => b.hi), lo: B.map(b => b.lo), c: B.map(b => b.c) };
}
/* a record, read through the cache: a day that ended more than a quarter of an hour ago no longer changes, so it is
   kept for as long as the instance lives (at most OL_CACHED days); the rest for ttl */
const OL_CACHED = 150, OL_SETTLED = 15 * 60000;
async function olRead(db, path, now, cache, ttl, settled) {
  const c = cache && cache.get(path);
  if (c && (c.settled || now - c.at < ttl)) return c.d;
  const snap = await db.doc(path).get(), d = snap.exists ? snap.data() : null;
  if (cache) {
    cache.delete(path); cache.set(path, { d, at: now, settled });
    while (cache.size > OL_CACHED) cache.delete(cache.keys().next().value);
  }
  return d;
}
/* the counts between from and to, oldest first: the days' records, and the rolling record for what they lack (the last
   day, and before the day records began). Days before the counting began are not read. */
async function olCounts(db, from, to, now, cache, ttl, roll, since) {
  const by = new Map(), days = [];
  for (let d = olDayStart(from); d < to; d += OL_DAY) if (!since || d + OL_DAY > since) days.push(d);
  const recs = await Promise.all(days.map(d => olRead(db, olDayPath(d), now, cache, ttl, d + OL_DAY + OL_SETTLED < now)));
  for (const r of [...recs, roll]) for (const [a, c] of olPairs(r)) if (a >= from && a <= to) by.set(a, c);
  return [...by].sort((x, y) => x[0] - y[0]);
}
/* The portal's read (functions/admin.js, op onlineRange): {from, to} and, to compare with, {pf, pt}. Up to OL_RAW_MAX
   every count (step 0, t and n); longer, by the hour (step OL_HOUR, olHours). sum: the span in figures, from every
   count; prev: the same for pf to pt. since: when the counting began. null when from and to are not a span. */
export async function onlineRange(db, q, now = Date.now(), cache = null, ttl = 60000) {
  const span = olSpan(q?.from, q?.to, now);
  if (!span) return null;
  const roll = await olRead(db, OL_DOC, now, cache, ttl, false), since = olSince(roll);
  const p = span.to > span.from ? await olCounts(db, span.from, span.to, now, cache, ttl, roll, since) : [];
  const ps = q && q.pf != null ? olSpan(q.pf, q.pt, now) : null;
  const pp = ps && ps.to > ps.from ? await olCounts(db, ps.from, ps.to, now, cache, ttl, roll, since) : [];
  const raw = span.to - span.from <= OL_RAW_MAX;
  return { at: now, since, from: span.from, to: span.to, step: raw ? 0 : OL_HOUR,
    ...(raw ? { t: p.map(x => x[0]), n: p.map(x => x[1]) } : olHours(p)), sum: olSum(p), ...(ps ? { prev: { ...olSum(pp), from: ps.from, to: ps.to } } : {}) };
}
