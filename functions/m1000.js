// The 1,000-nation milestone's server half (2026-12-20; the gift itself is game/parts/js/2026-12-17-nation-gift-1000.js).
//
// Who is one of the first thousand, as the game counts it (m1000In): every public summary, less those founded after this
// nation, 1,000 or fewer, once there are 1,000. A summary's f is the player's own word, so the founding time used here is
// the server's (born: the nation's first save, functions/eligibility.js), or the nation's own f when that is later, or
// at most M1K_EARLY before born (the game founds a nation a moment before its first save). A later f only counts more
// nations as earlier, so it can only shut a nation out, never let it in.
//
// The gift's server-side boxes, as shop steps on the accounts callable (functions/shop.js, shopStep; a new function
// could not be deployed):
//   m1000club: a week of the Chancery Club (shop.js, m1000Club: shopPrize/<uid> d7 m1000, queued after any membership)
//   m1000line {t}: the nation's line in the time capsule, capsule/<uid> {t, nm, reg, born, at}, once, sealed: only its
//     writer and staff read it (firestore.rules) until Edictum reaches 10,000 nations; then the tick below copies every
//     line into the public home/capsule {at, n, lines: [{nm, reg, t}]}, oldest nation first, for everyone to read.
//
// The milestones, on the front page's five-minute tick (functions/home-live.js), one count of the summaries per run:
//   home/milestones {n, at, n1000: {at, n}, n10000: {at, n}}: the first run to find 1,000 nations marks n1000 and starts
//     the Double (home/double {m: 2, s, e: s + 48 hours, k 'n1000'}: every gain in the game twice over, read by every
//     game: 2026-12-20-double.js) and writes one line in every region's chat, sys 'mile', k 'n1000', under one id, so a
//     second or retried run never writes it twice; the first to find 10,000 marks n10000 and opens the capsule.
//   worldEvents/double {w: [{s, e, m: 2, k}]}: the Double's windows, the last DBL_KEEP, kept after they end (every game
//     reckons a nation's stock over the time since its last save, windows it slept through included); public, written
//     here alone: by the tick at 1,000 nations (k 'n1000') and by an admin from the portal (op 'double', k 'admin').
import { Timestamp, FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { getFirestore } from './db.js';
import { refuse, eligibility } from './eligibility.js';
import { RC_KEEP } from './regionchat.js';

export const M1K_AT = 1000, M1K_OPEN = 10000, M1K_EARLY = 3600e3;
export const MS_DOC = 'home/milestones', DBL_DOC = 'worldEvents/double', CAP_DOC = 'home/capsule';
export const DBL_HOURS = 48, DBL_M = 2, DBL_KEEP = 10, DBL_MAX_H = 96;
export const N1K_LINE = 'milestoneNations1000x';
export const N1K_TEXT = 'Edictum just reached 1,000 nations! For the next 48 hours everything your nation gains is doubled.';
export const CAP_MAX = 140;

const countOf = q => q.count().get().then(s => Number(s.data().count) || 0);

/* one of the first thousand (above). count: how a query is counted (a test gives its own) */
export async function m1kIn(db, uid, born, count = countOf) {
  const all = db.collection('summaries'), tot = await count(all);
  if (!(tot >= M1K_AT) || !(born > 0)) return false;
  const own = await db.doc('summaries/' + uid).get(), f = Number(own.exists ? own.get('f') : 0);
  const t = Number.isFinite(f) && f > 0 ? Math.max(Math.floor(f), born - M1K_EARLY) : born;
  return tot - await count(all.where('f', '>', t)) <= M1K_AT;
}

/* the capsule's words: one line of plain text, no links, nothing rude (a short list, whole words, after the usual
   stand-ins for letters), CAP_MAX characters at most */
const LINKISH = /(https?:|www\.|:\/\/|\b[a-z0-9-]{2,}\.(?:com|net|org|io|gg|co|ly|me|app|xyz|ru|cn|tk|info|biz|link|site|online|shop|store|live|tv)\b|discord\.gg)/i;
const CAP_BAD = /\b(?:fuck\w*|f+u+c+k+\w*|shit\w*|cunts?|twats?|wank\w*|sluts?|whores?|bitch\w*|nigg\w*|niggas?|fag(?:got)?s?|retard\w*|rape[ds]?|raping|rapists?|porn\w*|nazis?|hitler|heil|kys|pussy|pussies|dicks?|cocks?|cum|asshole\w*)\b/i;
const unleet = s => s.toLowerCase().replace(/[0@4]/g, m => m === '0' ? 'o' : 'a').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[5$]/g, 's').replace(/7/g, 't');
export function capText(t) {
  if (typeof t !== 'string') return '';
  return t.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CAP_MAX);
}
export function capProblem(t) {
  if (!t) return 'Write a line first.';
  if (LINKISH.test(t)) return 'Leave links and web addresses out of your line.';
  /* as written, with the stand-ins for letters read as letters, without the marks between them, and with letters spelt
     out one by one (f u c k) read as a word */
  const u = unleet(t), spelt = u.replace(/(?:\b[a-z]\b[\s.*_-]*){3,}/g, m => m.replace(/[^a-z]/g, '') + ' ');
  if ([t, u, u.replace(/[^a-z\s]/g, ''), spelt].some(x => CAP_BAD.test(x))) return 'Please choose other words: this line will be read by every nation.';
  return '';
}

/* m1000line: the caller's line in the time capsule. With no t, only what is already sealed. */
export async function m1000Line(uid, who, d, { count = countOf } = {}) {
  const db = getFirestore(), ref = db.doc('capsule/' + uid);
  const had = await ref.get();
  if (had.exists) return { ok: true, t: String(had.get('t') || ''), at: Number(had.get('at')) || 0 };
  if (d == null || d.t == null) return { ok: true, t: '', at: 0 };
  const t = capText(d.t), why = capProblem(t);
  if (why) refuse('m1000_line', why);
  if ((await db.doc(MS_DOC).get()).get('n10000')) refuse('m1000_open', 'The time capsule has been opened: it takes no more lines.');
  const e = await db.runTransaction(tx => eligibility(tx, who, { linked: false }));
  if (!(await m1kIn(db, uid, e.born, count))) refuse('m1000_not_eligible', 'The time capsule is for the first 1,000 nations of Edictum.');
  const at = Date.now();
  const kept = await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (s.exists) return { t: String(s.get('t') || ''), at: Number(s.get('at')) || 0 };
    tx.set(ref, { t, nm: String(e.n.name || '').slice(0, 80), reg: String(e.n.reg || '').slice(0, 40), born: e.born, at });
    return { t, at };
  });
  return { ok: true, ...kept };
}

/* staff: take a line out of the capsule ({uid, reason}), with the audit trail the other take-downs keep */
export async function m1000LineClear(db, actor, d) {
  const uid = typeof d.uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(d.uid) ? d.uid : '';
  const reason = typeof d.reason === 'string' ? d.reason.trim().slice(0, 300) : '';
  if (!uid) throw new HttpsError('invalid-argument', 'Which nation?');
  if (!reason) throw new HttpsError('invalid-argument', 'A reason is required.');
  const ref = db.doc('capsule/' + uid), s = await ref.get();
  if (!s.exists) return { ok: true, gone: true };
  await ref.delete();
  await db.collection('adminAudit').doc().set({ actor, action: 'capsule_line_removed', target: uid, reason: reason + ' (it read: ' + String(s.get('t') || '').slice(0, CAP_MAX) + ')', outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { ok: true };
}

/* every line, oldest nation first, for the opened capsule */
export async function capsuleLines(db) {
  const qs = await db.collection('capsule').get();
  return qs.docs.map(s => ({ nm: String(s.get('nm') || ''), reg: String(s.get('reg') || ''), t: String(s.get('t') || ''), b: Number(s.get('born')) || 0 }))
    .filter(x => x.t).sort((a, b) => a.b - b.b).map(({ nm, reg, t }) => ({ nm, reg, t }));
}

/* the windows kept, with a new one added (a window still running is ended where the new one starts) */
export function dblAdd(snap, win) {
  const w = (snap && snap.exists ? snap.get('w') : null) || [];
  const kept = (Array.isArray(w) ? w : []).filter(x => x && Number.isFinite(x.s) && Number.isFinite(x.e) && x.e > x.s)
    .map(x => ({ s: x.s, e: Math.min(x.e, win.s), m: DBL_M, k: String(x.k || '').slice(0, 20) })).filter(x => x.e > x.s);
  return [...kept, win].slice(-DBL_KEEP);
}

/* admin: start a Double now for `hours` (1 to DBL_MAX_H), or hours 0 to end the one running */
export async function dblSet(db, actor, d) {
  const hours = Number(d && d.hours), now = Date.now(), ref = db.doc(DBL_DOC);
  if (!Number.isInteger(hours) || hours < 0 || hours > DBL_MAX_H) throw new HttpsError('invalid-argument', `Choose between 1 and ${DBL_MAX_H} hours, or 0 to end it.`);
  const w = await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    const w = hours ? dblAdd(s, { s: now, e: now + hours * 3600e3, m: DBL_M, k: 'admin' })
      : dblAdd(s, { s: now, e: now + 1, m: DBL_M, k: 'end' }).slice(0, -1);
    tx.set(ref, { w });
    return w;
  });
  await db.collection('adminAudit').doc().set({ actor, action: hours ? 'double_started' : 'double_ended', target: 'double', reason: hours ? `Everything doubled for ${hours} hours` : 'Ended early', outcome: 'completed', at: FieldValue.serverTimestamp() });
  const run = w.find(x => x.s <= now && now < x.e);
  return { ok: true, ev: run ? { s: run.s, e: run.e } : null };
}

/* one run of the tick: count the nations, mark what has been reached. regions: the region ids whose chats get the
   line; count: how the summaries are counted; lines: how the capsule's lines are gathered (tests give their own).
   Returns {n, n1000, n10000}: the count, and whether this run marked each. */
export async function milestoneTick(db, { now = Date.now(), regions = [], count = countOf, lines = capsuleLines } = {}) {
  const n = await count(db.collection('summaries')), ref = db.doc(MS_DOC);
  const out = await db.runTransaction(async tx => {
    const [s, ds] = await tx.getAll(ref, db.doc(DBL_DOC)), d = s.exists ? s.data() || {} : {};
    const k1 = !(d.n1000 && d.n1000.at > 0) && n >= M1K_AT, k10 = !(d.n10000 && d.n10000.at > 0) && n >= M1K_OPEN;
    if (!k1 && !k10) {
      /* only when the count moved, or once an hour, so a quiet game costs no writes */
      if (d.n !== n || !(now - (Number(d.at) || 0) < 3600e3)) tx.set(ref, { n, at: now }, { merge: true });
      return { n, n1000: false, n10000: false, open: !!(d.n10000 && d.n10000.at > 0) };
    }
    const w = { n, at: now };
    if (k1) {
      w.n1000 = { at: now, n };
      tx.set(db.doc(DBL_DOC), { w: dblAdd(ds, { s: now, e: now + DBL_HOURS * 3600e3, m: DBL_M, k: 'n1000' }) });
      const exp = Timestamp.fromMillis(now + RC_KEEP);
      for (const reg of regions) tx.set(db.doc('rchat/' + reg + '/chat/' + N1K_LINE), { a: 'milestone', nm: 'Edictum', x: N1K_TEXT, t: now, exp, st: 'admin', tm: true, sys: 'mile', k: 'n1000' });
    }
    if (k10) w.n10000 = { at: now, n };
    tx.set(ref, w, { merge: true });
    return { n, n1000: k1, n10000: k10, open: k10 || !!(d.n10000 && d.n10000.at > 0) };
  });
  /* the capsule opens the run that marks 10,000, or the next one if that run failed before writing it */
  if (out.open && !(await db.doc(CAP_DOC).get()).exists) {
    const all = await lines(db);
    await db.doc(CAP_DOC).set({ at: now, n, lines: all });
    out.opened = all.length;
  }
  delete out.open;
  return out;
}
