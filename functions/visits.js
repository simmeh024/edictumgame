// A new visitor's first visit, step by step (27 December 2026): of the browsers that open the game for the first time, how
// many see the front page, touch it, choose a way to found a nation, and found one. Every one is given a guest account on
// opening, so the statistics knew how many came and how many had a nation later, but not where the others stopped.
//
// Only a day's totals are kept, visitDays/<date>-<0 to 9> {d, c: {<step>: n}, m: {<step>: n}}: c for computers, m for phones and
// tablets. No player ID, address or anything else about the visitor is written, and the page stores nothing in the browser
// for it (src/shim.js, edictumVisit). A step is filed under the day the visit began, so the steps of a day are the same
// visitors. The game sends each step once a page load; this server also drops one it has just had from the same account,
// which it remembers in its own memory only, until it goes to sleep.
//
// One document takes about one write a second for long, and a launch brings more visitors than that, so a day is spread over
// VISIT_PARTS of them, one picked at random for each call; the page adds them up (visitDays). Nothing waits for the count:
// the page sends it without looking at the answer, and one that fails is lost, no more.
import { FieldValue } from 'firebase-admin/firestore';

/* open: the game opened; look: the front page was drawn; touch: the first click, tap or key on it; region: chose another
   region; quick: pressed Quick Found; form: opened the full founding form; go: either of the two, once; found: a nation was founded, fq through Quick
   Found, ff through the form */
export const VISIT_STEPS = ['open', 'look', 'touch', 'region', 'quick', 'form', 'go', 'found', 'fq', 'ff'];
export const VISIT_PARTS = 10, VISIT_DAYS = 30;   // documents a day, and the days the page reads: 300 at most
export const VISIT_FOR = 3 * 3600000;   // a first visit: the guest account is no older than this
const HAD = new Map(), HAD_MAX = 5000;
/* the steps to count now, or none: a guest's own first visit, each step once */
export function visitNew(uid, token, d, now, had = HAD) {
  const at = (Number(token?.auth_time) || 0) * 1000;
  if (token?.firebase?.sign_in_provider !== 'anonymous' || !(at > now - VISIT_FOR) || at > now + 300000) return null;
  const was = had.get(uid) || new Set(), s = [...new Set(Array.isArray(d.s) ? d.s.slice(0, 12) : [])].filter(k => VISIT_STEPS.includes(k) && !was.has(k));
  if (!s.length) return null;
  s.forEach(k => was.add(k)); had.delete(uid); had.set(uid, was);
  if (had.size > HAD_MAX) had.delete(had.keys().next().value);
  return { day: new Date(at).toISOString().slice(0, 10), on: d.m === 1 ? 'm' : 'c', s };
}
export async function visitStep(db, auth, d, now = Date.now(), part = Math.floor(Math.random() * VISIT_PARTS)) {
  const v = visitNew(auth.uid, auth.token, d, now);
  if (v) await db.doc(`visitDays/${v.day}-${part}`).set({ d: v.day, [v.on]: Object.fromEntries(v.s.map(k => [k, FieldValue.increment(1)])) }, { merge: true });
  return { ok: true };
}
/* for the Statistics page: each day's parts added up, oldest first, whole numbers only */
export function visitDays(docs) {
  const by = new Map();
  for (const x of docs) {
    const d = String(x?.d || ''); if (!/^\d{4}-\d\d-\d\d$/.test(d)) continue;
    if (!by.has(d)) by.set(d, { d, c: {}, m: {} });
    for (const w of ['c', 'm']) for (const k of VISIT_STEPS) by.get(d)[w][k] = (by.get(d)[w][k] || 0) + Math.max(0, Math.floor(Number(x[w]?.[k]) || 0));
  }
  return [...by.values()].sort((a, b) => a.d < b.d ? -1 : 1);
}
