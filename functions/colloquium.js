import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { eligibility, refuse } from './eligibility.js';
import { RC_WORLD, RC_FR, RC_ES, RC_KEEP, RC_TEXT, rcSilence } from './regionchat.js';

/* Colloquium Conditorum (30 November 2026): a recurring Ask Me Anything in which every ruler, of any region, rank or
   purse, puts questions to the creator of Edictum. It is a board of the Community Board (cb/colloquium), so its
   questions are topics and the discussion under them replies, written by the board's own ops (functions/board.js:
   cbTopic, cbReply, cbEdit, cbDelete, cbReact, cbFollow, cbMod) with the same author column, pacing, moderation,
   reports and follows. This module adds what a board has not: the sessions and their lifecycle, the support (votes)
   a question gathers, the developer's official responses, the proclamations in every chat and the global notice.

     colloquium/{n}           a session, n = 1, 2, 3 … {n, st, pub, ti, intro, th, op, cl, dur, ce?, by, t, ut,
                              q, a, r, v, p, lq?, la?, ex?, oa?, ca?, aa?, ev: {kind: {t, id, op, cl, ok, w?, d?}}}
                              st: draft (being prepared, staff only), ann (announced: Nuntiatum), open (Apertum),
                              closed (Conclusum), arch (Archivum). pub is true from the announcement on, and only
                              then may players read it (firestore.rules). The counts: q questions, a answered, r
                              replies, v votes, p participants (asked, replied or voted). lq, la: the times of the last
                              question and the last official response. ev: each lifecycle event once delivered or
                              being delivered, under a stable id (ccEventId): ann, open, remind, close, ext1, ext2 …
     colloquiumMeta/now       the newest public session in brief {n, st, ti, th, op, cl, la, ev: {k, id, t}, ut}:
                              the one small document every game listens to, for the menu's AMA OPEN mark and the bell's
                              proclamation, which each player's game shows until they read it (their nation's ccs, the
                              time of the last proclamation read). So the global notice costs no document per player.
     colloquiumStat/{n}       staff-only counters: readers (rd), proclamation impressions (imp), visits from a chat
                              proclamation (chat), from the bell (bell), from the menu (nav), participants by region
                              (rg {reg: n}) and the response times (rt {s: sum of ms, c: count})
     ccVotes/{qid}~{uid}      a player's support for a question {u, q, cs, t}: one document a player and question, so
                              a vote can never count twice; the player reads their own (firestore.rules)
     ccPart/{n}~{uid}         the server's own record of a player in a session {u, cs, rg, t, p?, q?, r?, k?: {rd,
                              imp, chat, bell, nav}}: whether they took part yet, how many questions they put, and
                              which telemetry they were already counted in
   A question (cb/colloquium/posts/{qid}) carries, beside a topic's fields: cs its session, vc its votes, qs its status
   (await, answered, consider, declined), an the official response {x, t, nm, rl?, by, ed?, c: [{x, t}] clarifications}.

   Every rule is the server's: whether a session is open is worked out from its times (ccPhase) at each request, so a
   question one second after the close is refused even before the schedule has marked it closed. The schedule (the
   homeLive function, every five minutes) and any game that sees a time pass (ccNudge) move a session on (ccAdvance):
   the change and the event's record are one transaction, and the delivery writes each chat's line under the event's
   id, so a retry writes the same line again and never a second one. */
const HOUR = 3600000, DAY = 86400000;
export const CB_COLLOQ = 'colloquium';
export const CC_DUR = 72 * HOUR, CC_DUR_MIN = HOUR, CC_DUR_MAX = 14 * DAY;
/* one worldwide reminder, 24 hours before the close, when the session lasts long enough for it to come at least
   half a day after the opening */
export const CC_REMIND = 24 * HOUR, CC_REMIND_MIN = 36 * HOUR;
export const CC_EXT_MAX = 7 * DAY, CC_EXTS = 20;
/* questions one ruler may put to one session; the board's own pacing (5 topics an hour, a post every 30 s) applies too */
export const CC_Q_MAX = 10;
export const CC_TITLE = 120, CC_INTRO = 6000, CC_THEME = 120, CC_ANS = 8000, CC_CLAR = 2000, CC_CLARS = 10, CC_CE = 4000;
export const CC_QS = ['await', 'answered', 'consider', 'declined'];
export const CC_TRACK = ['rd', 'imp', 'chat', 'bell', 'nav'];
export const CC_SYSTEM = 'system';
const NOW_PATH = 'colloquiumMeta/now';

/* the first session, prepared as a draft for the developer to read, change and open (ccSeed) */
export const CC_FIRST = {
  ti: 'The First Dialogue',
  intro: [
    'When the first nations appeared upon our maps, the world was young, its institutions unfamiliar and its future unwritten.',
    'What began as the ambition of a single creator has since become a growing world of rulers, builders, diplomats, storytellers and visionaries.',
    'Every nation has contributed something to that journey.',
    'Today, the Chancery hereby establishes the Colloquium Conditorum, a recurring dialogue between the community and the creator of Edictum.',
    'For the duration of this gathering, every ruler is invited to submit their questions.',
    'Ask about the future. Question the past. Discuss the present.',
    'From the workings of our institutions to the ambitions that lie beyond our borders, no subject concerning Edictum is inherently beyond discussion.',
    'Whether your nation was founded yesterday or stood among the first upon our maps, your voice carries equal weight.',
    'The proceedings shall remain publicly accessible and permanently preserved within the archives, forming another chapter in the history of our world.',
    'Let this be the first of many such gatherings.',
    'The floor is yours.',
    '**The Chancery**'].join('\n\n'),
  th: '',
};

const id20 = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v) ? v : '';
const line = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const body = (x, max) => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
export const ccN = v => Number.isInteger(v) && v >= 1 && v <= 9999 ? v : typeof v === 'string' && /^[1-9]\d{0,3}$/.test(v) ? Number(v) : 0;
const sessRef = (db, n) => db.doc('colloquium/' + n);
const statRef = (db, n) => db.doc('colloquiumStat/' + n);
const partRef = (db, n, uid) => db.doc('ccPart/' + n + '~' + uid);
const qRef = (db, q) => db.doc('cb/' + CB_COLLOQ + '/posts/' + q);

export function roman(n) {
  n = Math.floor(Number(n));
  if (!(n > 0 && n < 4000)) return String(n);
  let s = '';
  for (const [v, l] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']])
    while (n >= v) { s += l; n -= v; }
  return s;
}
export const ccName = n => 'Colloquium Conditorum ' + roman(n);

/* where a session stands at a moment, from its status and times: an announced session is open from its opening time,
   and an open one is concluded from its closing time, whether or not the schedule has written that yet */
export function ccPhase(s, now = Date.now()) {
  const st = s && s.st;
  if (!st || st === 'draft') return 'draft';
  if (st === 'arch' || st === 'closed') return st;
  const op = Number(s.op) || 0, cl = Number(s.cl) || 0;
  if (st === 'ann' && now < op) return 'ann';
  return now < cl ? 'open' : 'closed';
}
/* the reminder's time, or 0 when the session is too short for one */
export const ccRemindAt = s => s && Number(s.cl) - Number(s.op) >= CC_REMIND_MIN ? Number(s.cl) - CC_REMIND : 0;
/* the next lifecycle event a session owes at `now`, if any: the schedule's part (announcing, extending and manual
   opening or closing are the developer's) */
export function ccDue(s, now = Date.now()) {
  if (!s || !s.pub) return null;
  if (s.st === 'ann' && now >= Number(s.op)) return 'open';
  if (s.st === 'open') {
    if (now >= Number(s.cl)) return 'close';
    const r = ccRemindAt(s);
    if (r && now >= r && !(s.ev && s.ev.remind)) return 'remind';
  }
  return null;
}
/* an event's stable id, also each chat line's: 20 letters and digits, as every chat id is (ccsys0001openxxxxxxx) */
export function ccEventId(n, k) {
  const code = String(k).replace(/[^a-z0-9]/gi, '').slice(0, 9);
  return ('ccsys' + String(ccN(n) || 0).padStart(4, '0') + code).padEnd(20, 'x').slice(0, 20);
}
export const ccKindOk = k => ['ann', 'open', 'remind', 'close'].includes(k) || /^ext([1-9]|1\d|20)$/.test(k);
/* the chats a proclamation goes to: every region's general chat, the world chat, the French and the Spanish chat; never an
   alliance's, a private conversation or the closed specialist channels (ambassadors, Council) */
export const ccChats = regions => [...regions, RC_WORLD, RC_FR, RC_ES];
/* the words of the chat line, for a game that draws it as a plain line (the card is drawn from cc, in the reader's
   own time zone) and for the admin's chat pages */
export function ccLineText(s, k) {
  const N = ccName(s.n);
  if (k === 'ann') return `Praeconium publicum: ${N} is announced. The Forum shall soon open its doors; prepare your questions for the creator of Edictum.`;
  if (k === 'open') return `Praeconium publicum: ${N} is open. All rulers of Edictum are invited to present their questions to its creator. The floor belongs to the people.`;
  if (k === 'remind') return `Ultima vocatio: ${N} draws towards its conclusion. Rulers who have yet to present their questions are invited to do so before the Forum closes.`;
  if (k === 'close') return `Colloquium conclusum: ${N} has closed its doors. The proceedings remain available to all, and outstanding questions may still receive official responses.`;
  return `Praeconium publicum: ${N} is extended by the Chancery. The Forum remains open longer.`;
}
/* the chat line itself: from the system (a: 'system', which no player's uid can be), never a nation */
export function ccLine(s, k, e) {
  return { a: CC_SYSTEM, nm: 'SYSTEM', x: ccLineText(s, k).slice(0, RC_TEXT), t: e.t, exp: Timestamp.fromMillis(e.t + RC_KEEP), sys: 'cc',
    cc: { n: s.n, k, op: Number(e.op) || 0, cl: Number(e.cl) || 0, ti: line(s.ti, CC_TITLE) } };
}
/* the newest public session in brief, for colloquiumMeta/now */
export function ccBrief(s, k, e) {
  const out = { n: s.n, st: s.st, ti: line(s.ti, CC_TITLE), th: line(s.th, CC_THEME), op: Number(s.op) || 0, cl: Number(s.cl) || 0, la: Number(s.la) || 0, ut: Date.now() };
  if (k && e) out.ev = { k, id: e.id, t: e.t };
  return out;
}
/* the status change an event makes, and its record */
export function ccTransition(s, k, now, extra = {}) {
  const patch = {}, base = { ...s, ...extra };
  if (k === 'ann') Object.assign(patch, { st: 'ann', pub: true });
  if (k === 'open') Object.assign(patch, { st: 'open', pub: true, oa: now });
  if (k === 'close') Object.assign(patch, { st: 'closed', ca: now });
  Object.assign(patch, extra);
  const e = { t: now, id: ccEventId(s.n, k), op: Number(base.op) || 0, cl: Number(base.cl) || 0, ok: false };
  patch['ev.' + k] = e;
  return { patch, e, s: { ...base, ...patch, ev: { ...(s.ev || {}), [k]: e } } };
}

/* ── delivery ── */
/* the proclamation of event k in every chat, each under the event's id: a retry writes the same lines again */
export async function ccDeliver(db, s, k, regions) {
  const e = s.ev && s.ev[k];
  if (!e || !e.id) return 0;
  const chats = ccChats(regions), L = ccLine(s, k, e), b = db.batch();
  for (const c of chats) b.set(db.doc('rchat/' + c + '/chat/' + e.id), L);
  await b.commit();
  await sessRef(db, s.n).update({ ['ev.' + k + '.ok']: true, ['ev.' + k + '.w']: chats.length, ['ev.' + k + '.d']: Date.now() });
  return chats.length;
}
async function deliverQuiet(db, s, k, regions) {
  try { return await ccDeliver(db, s, k, regions); } catch (err) { console.error('colloquium delivery', s.n, k, err && err.message); return 0; }
}
/* the global notice: colloquiumMeta/now names the newest public session; an older one changing leaves it alone */
function writeNow(tx, db, nowSnap, s, k, e) {
  const cur = nowSnap.exists ? Number(nowSnap.get('n')) || 0 : 0;
  if (!s.pub || s.n < cur) return;
  const keep = !k && nowSnap.exists && cur === s.n && nowSnap.get('ev') ? { ev: nowSnap.get('ev') } : {};
  tx.set(db.doc(NOW_PATH), { ...ccBrief(s, k, e), ...keep });
}

/* a session's lifecycle, moved on by the schedule or a nudge: at most a few steps (an announced session found past its
   close opens, then closes), each one transaction, each delivered after it */
export async function ccAdvance(db, n, regions, clock = () => Date.now()) {
  const done = [];
  for (let i = 0; i < 3; i++) {
    const r = await db.runTransaction(async tx => {
      const [snap, nowSnap] = await tx.getAll(sessRef(db, n), db.doc(NOW_PATH));
      if (!snap.exists) return null;
      const s = snap.data(), now = clock(), k = ccDue(s, now);
      if (!k) return null;
      const T = ccTransition(s, k, now);
      tx.update(snap.ref, T.patch);
      writeNow(tx, db, nowSnap, T.s, k, T.e);
      return { k, s: T.s };
    });
    if (!r) break;
    await deliverQuiet(db, r.s, r.k, regions);
    done.push(r.k);
  }
  return done;
}
/* every five minutes (functions/home-live.js): the sessions announced or open move on, and an event whose delivery
   failed (ok still false a minute on) is delivered again */
export async function ccTick(db, regions, clock = () => Date.now()) {
  const qs = await db.collection('colloquium').where('st', 'in', ['ann', 'open']).get();
  const out = {};
  for (const d of qs.docs) { const done = await ccAdvance(db, d.data().n, regions, clock); if (done.length) out[d.id] = done; }
  const nowSnap = await db.doc(NOW_PATH).get(), cur = nowSnap.exists ? ccN(nowSnap.get('n')) : 0;
  const ids = new Set(qs.docs.map(d => d.id).concat(cur ? [String(cur)] : []));
  for (const id of ids) {
    const s = (await sessRef(db, id).get()).data();
    if (!s || !s.ev) continue;
    for (const [k, e] of Object.entries(s.ev)) if (e && e.ok !== true && clock() - Number(e.t) > 60000) { await deliverQuiet(db, s, k, regions); (out[id] = out[id] || []).push('retry:' + k); }
  }
  return out;
}

/* ── the board's hooks (functions/board.js) ──
   Read in the post's transaction before any write; done() writes after the post is written. */
export async function ccGate(tx, db, who, kind, d, topic) {
  const staff = !!(who.admin || who.mod);
  const n = kind === 'ask' ? ccN(d.cs) : topic && topic.exists ? ccN(topic.get('cs')) : 0;
  if (!n) throw new HttpsError('invalid-argument', 'Choose a Colloquium.');
  const [s, part, mute] = await tx.getAll(sessRef(db, n), partRef(db, n, who.uid), db.doc('rcMute/' + who.uid));
  if (!s.exists || !s.get('pub')) refuse('cc_missing', 'This Colloquium is not open to the public.');
  /* a player silenced in the chats (rcMute, by staff or an ambassador) is silenced here too, for as long */
  const sil = !staff && (kind === 'ask' || kind === 'reply' || kind === 'edit') ? rcSilence(mute.exists ? mute.data() : null, Date.now()) : null;
  if (sil) throw new HttpsError('failed-precondition', `You are silenced${sil.perm ? '' : ' until ' + new Date(sil.until).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'}${sil.why ? ': ' + sil.why : ''}, so you cannot ask or reply in the Colloquium.`, { code: 'cc_silenced' });
  const ph = ccPhase(s.data(), Date.now());
  if (ph !== 'open' && (kind === 'ask' || !staff))
    refuse('cc_closed', ph === 'ann' ? 'The Forum has not opened yet. Prepare your question: it opens soon.' : 'The Forum has closed: it takes no new questions, replies, edits or votes. The proceedings stay open to read.');
  const asked = part.exists ? Number(part.get('q')) || 0 : 0;
  if (kind === 'ask' && !staff && asked >= CC_Q_MAX) refuse('cc_q_max', `You have put ${CC_Q_MAX} questions to this Colloquium, the most one ruler may. Join the discussion under the others instead.`);
  return {
    n,
    fields: kind === 'ask' ? { cs: n, vc: 0, qs: 'await' } : {},
    /* the counts: a question or a reply, and whether this ruler takes part for the first time (the team's posts count
       for nobody) */
    done(me, now) {
      if (kind !== 'ask' && kind !== 'reply') return;
      const sp = kind === 'ask' ? { q: FieldValue.increment(1), lq: now } : { r: FieldValue.increment(1) };
      const pp = { u: who.uid, cs: n, t: now, ...(kind === 'ask' ? { q: asked + 1 } : { r: (part.exists ? Number(part.get('r')) || 0 : 0) + 1 }) };
      if (!me.of && !(part.exists && part.get('p'))) {
        const reg = typeof me.rg === 'string' && /^[a-z]{2,40}$/.test(me.rg) ? me.rg : 'none';
        pp.p = 1; pp.rg = reg; sp.p = FieldValue.increment(1);
        tx.set(statRef(db, n), { rg: { [reg]: FieldValue.increment(1) } }, { merge: true });
      }
      tx.update(s.ref, sp);
      tx.set(part.ref, pp, { merge: true });
    },
  };
}
/* a question deleted (functions/board.js cbDelete): its counts leave the session, and its votes go */
export async function ccDropped(db, tid, p) {
  const n = ccN(p && p.cs);
  if (!n) return;
  const votes = await db.collection('ccVotes').where('q', '==', tid).select().get();
  for (let i = 0; i < votes.docs.length; i += 400) { const b = db.batch(); votes.docs.slice(i, i + 400).forEach(v => b.delete(v.ref)); await b.commit(); }
  const sp = { q: FieldValue.increment(-1), v: FieldValue.increment(-(Number(p.vc) || 0)), r: FieldValue.increment(-(Number(p.rc) || 0)) };
  if (p.qs === 'answered') sp.a = FieldValue.increment(-1);
  await sessRef(db, n).update(sp).catch(() => {});
}

/* ── the ops ── */
const adminOnly = who => { if (!who.admin) throw new HttpsError('permission-denied', 'Only the developer of Edictum can do that.'); };
const durOf = v => { const h = Number(v); return Number.isFinite(h) && h > 0 ? Math.round(Math.min(CC_DUR_MAX, Math.max(CC_DUR_MIN, h * HOUR))) : 0; };
const timeOf = v => { const t = Number(v); return Number.isFinite(t) && t > 1.7e12 && t < 4.1e12 ? Math.round(t) : 0; };
const audit = (tx, db, who, action, extra) => tx.create(db.collection('adminAudit').doc(), { actor: who.uid, action, outcome: 'completed', at: FieldValue.serverTimestamp(), ...extra });

/* a player supports a question, or takes their support back: one vote a player a question (ccVotes/{qid}~{uid}), no
   votes against, nothing to win, the same weight for every nation; not their own question, and only while the
   session is open. A guest may vote, as a guest may react on the boards */
async function ccVote(db, who, d) {
  const q = id20(d.q);
  if (!q) throw new HttpsError('invalid-argument', 'Choose a question.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const qs = await tx.get(qRef(db, q));
    if (!qs.exists || qs.get('hd')) refuse('cb_missing', 'This question is no longer there.');
    const n = ccN(qs.get('cs')), vref = db.doc('ccVotes/' + q + '~' + who.uid);
    if (!n) refuse('cb_missing', 'This question is no longer there.');
    const [s, v, part] = await tx.getAll(sessRef(db, n), vref, partRef(db, n, who.uid)), now = Date.now();
    if (!s.exists || ccPhase(s.data(), now) !== 'open') refuse('cc_closed', 'The Forum has closed: support is no longer counted.');
    if (qs.get('a') === who.uid) refuse('cc_own', 'You cannot support your own question.');
    const on = typeof d.on === 'boolean' ? d.on : !v.exists, vc = Number(qs.get('vc')) || 0;
    if (on === v.exists) return { on, vc };
    if (on) tx.create(vref, { u: who.uid, q, cs: n, t: now }); else tx.delete(vref);
    tx.update(qs.ref, { vc: Math.max(0, vc + (on ? 1 : -1)) });
    const sp = { v: FieldValue.increment(on ? 1 : -1) };
    if (on && !(part.exists && part.get('p'))) {
      const reg = typeof e.n.reg === 'string' && /^[a-z]{2,40}$/.test(e.n.reg) ? e.n.reg : 'none';
      sp.p = FieldValue.increment(1);
      tx.set(part.ref, { u: who.uid, cs: n, t: now, p: 1, rg: reg }, { merge: true });
      tx.set(statRef(db, n), { rg: { [reg]: FieldValue.increment(1) } }, { merge: true });
    }
    tx.update(s.ref, sp);
    return { on, vc: Math.max(0, vc + (on ? 1 : -1)) };
  });
}

/* a reading, an impression or a visit, counted once a player a session (ccPart k); the counters are staff-only */
async function ccSeen(db, who, d) {
  const n = ccN(d.n), k = CC_TRACK.includes(d.k) ? d.k : '';
  if (!n || !k) throw new HttpsError('invalid-argument', 'Choose a Colloquium.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false, nation: false, hidden: true, allowClosedRegion: true });
    const [s, part] = await tx.getAll(sessRef(db, n), partRef(db, n, who.uid));
    if (!s.exists || !s.get('pub')) return { ok: false };
    if (part.exists && part.get('k') && part.get('k')[k]) return { ok: true, again: true };
    const reg = e.n && typeof e.n.reg === 'string' && /^[a-z]{2,40}$/.test(e.n.reg) ? e.n.reg : 'none';
    tx.set(part.ref, { u: who.uid, cs: n, ...(part.exists ? {} : { t: Date.now(), rg: reg }), k: { [k]: 1 } }, { merge: true });
    tx.set(statRef(db, n), { [k]: FieldValue.increment(1) }, { merge: true });
    return { ok: true };
  });
}

/* any game that sees a session's time pass asks the server to move it on (the schedule does every five minutes); the
   server decides from its own clock, and the transaction makes a second ask a no-op */
async function ccNudge(db, who, d, regions) {
  const n = ccN(d.n);
  if (!n) throw new HttpsError('invalid-argument', 'Choose a Colloquium.');
  const s = (await sessRef(db, n).get()).data();
  if (!ccDue(s, Date.now())) return { done: [] };
  return { done: await ccAdvance(db, n, regions) };
}

/* the first session, as a draft, when there is none at all: what the admin page asks on opening */
async function ccSeed(db, who) {
  adminOnly(who);
  return db.runTransaction(async tx => {
    const any = await tx.get(db.collection('colloquium').limit(1));
    if (!any.empty) return { n: 0 };
    const now = Date.now();
    tx.create(sessRef(db, 1), { n: 1, st: 'draft', pub: false, ...CC_FIRST, op: 0, cl: 0, dur: CC_DUR, by: who.uid, t: now, ut: now, q: 0, a: 0, r: 0, v: 0, p: 0, ev: {} });
    audit(tx, db, who, 'colloquium_create', { colloquium: 1, reason: 'Colloquium Conditorum I prepared as a draft' });
    return { n: 1 };
  });
}

/* a session created (the next number) or changed: a draft or an announced session in full; an open, concluded or
   archived one keeps its times, which only open, close and extend change */
async function ccSave(db, who, d) {
  adminOnly(who);
  const n0 = d.n == null ? 0 : ccN(d.n);
  if (d.n != null && !n0) throw new HttpsError('invalid-argument', 'Choose a Colloquium.');
  const ti = line(d.ti, CC_TITLE), intro = body(d.intro, CC_INTRO), th = line(d.th, CC_THEME), ce = body(d.ce, CC_CE);
  /* at: the opening time (ms; 0 for none yet). d.op is the request's own name */
  const dur = d.dur == null ? 0 : durOf(d.dur), op = d.at == null ? null : d.at === 0 ? 0 : timeOf(d.at);
  if (d.dur != null && !dur) throw new HttpsError('invalid-argument', 'A session lasts between 1 hour and 14 days.');
  if (d.at != null && op === 0 && d.at !== 0) throw new HttpsError('invalid-argument', 'Choose a valid opening time.');
  return db.runTransaction(async tx => {
    const now = Date.now();
    if (!n0) {
      const top = await tx.get(db.collection('colloquium').orderBy('n', 'desc').limit(1)), n = top.empty ? 1 : (Number(top.docs[0].get('n')) || 0) + 1;
      const D = dur || CC_DUR, O = op || 0;
      tx.create(sessRef(db, n), { n, st: 'draft', pub: false, ti: ti || (n === 1 ? CC_FIRST.ti : ''), intro: intro || (n === 1 ? CC_FIRST.intro : ''), th, op: O, cl: O ? O + D : 0, dur: D,
        ...(ce ? { ce } : {}), by: who.uid, t: now, ut: now, q: 0, a: 0, r: 0, v: 0, p: 0, ev: {} });
      audit(tx, db, who, 'colloquium_create', { colloquium: n, reason: line(`${ccName(n)} created as a draft`, 300) });
      return { n };
    }
    const [snap, nowSnap] = await tx.getAll(sessRef(db, n0), db.doc(NOW_PATH));
    if (!snap.exists) refuse('cc_missing', 'There is no such Colloquium.');
    const s = snap.data(), early = s.st === 'draft' || s.st === 'ann', patch = { ut: now };
    if (d.ti != null) patch.ti = ti;
    if (d.intro != null) patch.intro = intro;
    if (d.th != null) patch.th = th;
    if (d.ce != null) patch.ce = ce;
    if (early) {
      const D = dur || Number(s.dur) || CC_DUR, O = op == null ? Number(s.op) || 0 : op;
      if (s.st === 'ann' && (!O || O <= now)) throw new HttpsError('invalid-argument', 'An announced session needs an opening time in the future, or open it now.');
      Object.assign(patch, { dur: D, op: O, cl: O ? O + D : 0 });
    } else if (d.at != null || d.dur != null) throw new HttpsError('failed-precondition', 'This session has opened: change its close with Close now or Extend.');
    tx.update(snap.ref, patch);
    writeNow(tx, db, nowSnap, { ...s, ...patch }, '', null);
    audit(tx, db, who, 'colloquium_edit', { colloquium: n0, reason: line(`${ccName(n0)} changed`, 300) });
    return { n: n0 };
  });
}

/* the lifecycle's manual steps. Only one session is announced or open at a time, and sessions go public in order. */
async function others(tx, db, n) {
  const live = await tx.get(db.collection('colloquium').where('st', 'in', ['ann', 'open']));
  if (live.docs.some(x => Number(x.get('n')) !== n && ccPhase(x.data(), Date.now()) !== 'closed')) refuse('cc_busy', 'Another Colloquium is announced or open. Conclude it first.');
  const later = await tx.get(db.collection('colloquium').where('n', '>', n));
  if (later.docs.some(x => x.get('pub') === true)) refuse('cc_order', 'A later Colloquium is already public; sessions open in their order.');
}
async function step(db, who, d, regions, fn, advance = false) {
  adminOnly(who);
  const n = ccN(d.n);
  if (!n) throw new HttpsError('invalid-argument', 'Choose a Colloquium.');
  /* closing or extending a session the schedule has not caught up with: its opening (and reminder) first */
  if (advance) await ccAdvance(db, n, regions);
  const r = await db.runTransaction(async tx => {
    const [snap, nowSnap] = await tx.getAll(sessRef(db, n), db.doc(NOW_PATH));
    if (!snap.exists) refuse('cc_missing', 'There is no such Colloquium.');
    const s = snap.data(), now = Date.now(), out = await fn(tx, s, now);
    if (!out) return null;
    const T = ccTransition(s, out.k, now, out.extra || {});
    tx.update(snap.ref, { ...T.patch, ut: now });
    writeNow(tx, db, nowSnap, T.s, out.k, T.e);
    audit(tx, db, who, 'colloquium_' + out.a, { colloquium: n, reason: line(out.why, 300) });
    return { k: out.k, s: T.s };
  });
  if (!r) return { ok: true };
  const w = await deliverQuiet(db, r.s, r.k, regions);
  return { ok: true, k: r.k, id: r.s.ev[r.k].id, delivered: w, chats: ccChats(regions).length, op: r.s.op, cl: r.s.cl, st: r.s.st };
}
/* announced: public from now, opening at its time (in the future) */
const ccAnnounce = (db, who, d, regions) => step(db, who, d, regions, async (tx, s, now) => {
  if (s.st !== 'draft') refuse('cc_state', 'Only a draft can be announced.');
  if (!line(s.ti, CC_TITLE)) refuse('cc_title', 'Give the session a title first.');
  const op = Number(s.op) || 0, D = Number(s.dur) || CC_DUR;
  if (op <= now + 60000) refuse('cc_time', 'Choose an opening time at least a minute from now, or open it now.');
  await others(tx, db, s.n);
  return { k: 'ann', a: 'announce', why: `${ccName(s.n)} announced, opening ${new Date(op).toISOString()}`, extra: { cl: op + D } };
});
/* opened now: from a draft (opened at once) or an announced session (opened early) */
const ccOpen = (db, who, d, regions) => step(db, who, d, regions, async (tx, s, now) => {
  if (s.st !== 'draft' && s.st !== 'ann') refuse('cc_state', 'This session has already opened.');
  if (!line(s.ti, CC_TITLE)) refuse('cc_title', 'Give the session a title first.');
  await others(tx, db, s.n);
  const D = Number(s.dur) || CC_DUR;
  return { k: 'open', a: 'open', why: `${ccName(s.n)} opened now, for ${Math.round(D / HOUR)} hours`, extra: { op: now, cl: now + D } };
});
/* concluded now; the questions still waiting may be answered afterwards */
const ccClose = (db, who, d, regions) => step(db, who, d, regions, async (tx, s, now) => {
  const ph = ccPhase(s, now);
  if (ph !== 'open') refuse('cc_state', ph === 'ann' ? 'This session has not opened yet.' : 'This session is not open.');
  return { k: 'close', a: 'close', why: `${ccName(s.n)} concluded early`, extra: { cl: now } };
}, true);
/* the close moved later, by up to a week a time; a proclamation tells every chat the new time */
const ccExtend = (db, who, d, regions) => step(db, who, d, regions, async (tx, s, now) => {
  const ph = ccPhase(s, now), h = Number(d.h), add = Number.isFinite(h) ? Math.round(h * HOUR) : 0;
  if (ph !== 'open') refuse('cc_state', 'Only an open session can be extended.');
  if (!(add >= HOUR && add <= CC_EXT_MAX)) throw new HttpsError('invalid-argument', 'Extend by between 1 hour and 7 days.');
  const ex = (Number(s.ex) || 0) + 1;
  if (ex > CC_EXTS) refuse('cc_ext_max', `A session can be extended at most ${CC_EXTS} times.`);
  const cl = Number(s.cl) + add;
  return { k: 'ext' + ex, a: 'extend', why: `${ccName(s.n)} extended by ${Math.round(add / HOUR)} hours, to ${new Date(cl).toISOString()}`, extra: { cl, ex } };
}, true);
/* archived: a concluded session preserved, with the developer's concluding statement if they write one. No chat line. */
async function ccArchive(db, who, d) {
  adminOnly(who);
  const n = ccN(d.n), ce = d.ce == null ? null : body(d.ce, CC_CE);
  if (!n) throw new HttpsError('invalid-argument', 'Choose a Colloquium.');
  return db.runTransaction(async tx => {
    const [snap, nowSnap] = await tx.getAll(sessRef(db, n), db.doc(NOW_PATH)), now = Date.now();
    if (!snap.exists) refuse('cc_missing', 'There is no such Colloquium.');
    const s = snap.data();
    if (ccPhase(s, now) !== 'closed' || s.st === 'arch') refuse('cc_state', 'Only a concluded session can be archived.');
    const patch = { st: 'arch', aa: now, ut: now, ...(s.st !== 'closed' ? { ca: now } : {}), ...(ce != null ? { ce } : {}) };
    tx.update(snap.ref, patch);
    writeNow(tx, db, nowSnap, { ...s, ...patch }, '', null);
    audit(tx, db, who, 'colloquium_archive', { colloquium: n, reason: `${ccName(n)} archived` });
    return { ok: true };
  });
}
/* a draft the developer no longer wants (never a public session); the number is free again when it was the last */
async function ccDrop(db, who, d) {
  adminOnly(who);
  const n = ccN(d.n);
  if (!n) throw new HttpsError('invalid-argument', 'Choose a Colloquium.');
  return db.runTransaction(async tx => {
    const snap = await tx.get(sessRef(db, n));
    if (!snap.exists) return { ok: true };
    if (snap.get('st') !== 'draft' || snap.get('pub')) refuse('cc_state', 'Only a draft can be deleted.');
    tx.delete(snap.ref);
    audit(tx, db, who, 'colloquium_delete', { colloquium: n, reason: `${ccName(n)} draft deleted` });
    return { ok: true };
  });
}
/* an event delivered again (the same lines, under the same id), and the check of where it is */
async function ccRedeliver(db, who, d, regions) {
  adminOnly(who);
  const n = ccN(d.n), k = typeof d.k === 'string' && ccKindOk(d.k) ? d.k : '';
  if (!n || !k) throw new HttpsError('invalid-argument', 'Choose a proclamation.');
  const s = (await sessRef(db, n).get()).data();
  if (!s || !s.ev || !s.ev[k]) refuse('cc_missing', 'That proclamation was never made.');
  const w = await ccDeliver(db, s, k, regions);
  return { ok: true, delivered: w, chats: ccChats(regions).length };
}
async function ccCheck(db, who, d, regions) {
  adminOnly(who);
  const n = ccN(d.n), k = typeof d.k === 'string' && ccKindOk(d.k) ? d.k : '';
  if (!n || !k) throw new HttpsError('invalid-argument', 'Choose a proclamation.');
  const s = (await sessRef(db, n).get()).data(), e = s && s.ev && s.ev[k];
  if (!e) refuse('cc_missing', 'That proclamation was never made.');
  const chats = ccChats(regions), got = await db.getAll(...chats.map(c => db.doc('rchat/' + c + '/chat/' + e.id)));
  const missing = chats.filter((c, i) => !got[i].exists || got[i].get('sys') !== 'cc');
  return { id: e.id, chats: chats.length, found: chats.length - missing.length, missing };
}

/* ── the developer's official responses ── */
/* a notice in the asker's bell (mentions/{uid}/m, as the board's mentions are; the game reads k) */
function tell(tx, db, uid, k, q, s, x, now) {
  if (typeof uid !== 'string' || !/^[\w-]{6,128}$/.test(uid)) return;
  tx.create(db.collection('mentions/' + uid + '/m').doc(), { k, by: CC_SYSTEM, nm: 'The Chancery', reg: CB_COLLOQ, tid: q.id, cs: Number(q.get('cs')) || 0,
    ti: line(q.get('ti'), CB_TITLE_MAX), x: line(x, 160), t: now });
}
const CB_TITLE_MAX = 120;
/* the response published or changed, with the question's status: answered (it needs words), under consideration or
   declined (the words, if any, say why). The first words published tell the asker, count as an answer when answered,
   and give the response time; a change of words is marked edited and tells nobody. */
async function ccAnswer(db, who, d) {
  adminOnly(who);
  const q = id20(d.q), x = body(d.x, CC_ANS), qs = CC_QS.includes(d.qs) ? d.qs : 'answered';
  const nm = line(d.nm, 80) || 'Edictum team', rl = line(d.rl, 60);
  if (!q) throw new HttpsError('invalid-argument', 'Choose a question.');
  return db.runTransaction(async tx => {
    const qs0 = await tx.get(qRef(db, q));
    if (!qs0.exists) refuse('cb_missing', 'This question is no longer there.');
    const n = ccN(qs0.get('cs'));
    const [s, nowSnap] = await tx.getAll(sessRef(db, n), db.doc(NOW_PATH)), now = Date.now();
    if (!s.exists || !s.get('pub')) refuse('cc_missing', 'This Colloquium is not public.');
    const had = qs0.get('an') && typeof qs0.get('an') === 'object' ? qs0.get('an') : null, words = had && had.x;
    if (qs === 'answered' && !x && !words) throw new HttpsError('invalid-argument', 'Write the response first.');
    let an = had;
    if (x) an = { x, t: words ? Number(had.t) || now : now, nm, ...(rl ? { rl } : {}), by: who.uid, ...(words ? { ed: now } : {}), c: had && Array.isArray(had.c) ? had.c : [] };
    tx.update(qs0.ref, { qs, ...(an ? { an } : {}) });
    const was = qs0.get('qs') === 'answered', is = qs === 'answered', first = !!x && !words, sp = { ut: now };
    if (was !== is) sp.a = FieldValue.increment(is ? 1 : -1);
    if (first) {
      sp.la = now;
      tx.set(statRef(db, n), { rt: { s: FieldValue.increment(Math.max(0, now - (Number(qs0.get('t')) || now))), c: FieldValue.increment(1) } }, { merge: true });
      if (qs0.get('a') !== who.uid) tell(tx, db, qs0.get('a'), 'cca', qs0, s, x, now);
    }
    tx.update(s.ref, sp);
    if (first) writeNow(tx, db, nowSnap, { ...s.data(), la: now }, '', null);
    audit(tx, db, who, first ? 'colloquium_answer' : 'colloquium_answer_edit', { colloquium: n, topic: q, target: line(qs0.get('a'), 128), name: line(qs0.get('nm'), 80), x: line(x || qs, 1000), reason: `${qs} on “${line(qs0.get('ti'), 80)}”` });
    return { ok: true, qs, first };
  });
}
/* a clarification under the official response: up to CC_CLARS, each telling the asker */
async function ccClarify(db, who, d) {
  adminOnly(who);
  const q = id20(d.q), x = body(d.x, CC_CLAR);
  if (!q || !x) throw new HttpsError('invalid-argument', 'Write the clarification first.');
  return db.runTransaction(async tx => {
    const qs0 = await tx.get(qRef(db, q)), now = Date.now();
    if (!qs0.exists) refuse('cb_missing', 'This question is no longer there.');
    const an = qs0.get('an');
    if (!an || !an.x) refuse('cc_no_answer', 'Publish the official response first.');
    const c = Array.isArray(an.c) ? an.c : [];
    if (c.length >= CC_CLARS) refuse('cc_clar_max', `A response takes at most ${CC_CLARS} clarifications. Edit the response instead.`);
    tx.update(qs0.ref, { an: { ...an, c: c.concat({ x, t: now }) } });
    if (qs0.get('a') !== who.uid) tell(tx, db, qs0.get('a'), 'ccc', qs0, null, x, now);
    audit(tx, db, who, 'colloquium_clarify', { colloquium: ccN(qs0.get('cs')), topic: q, x: line(x, 1000), reason: `Clarification on “${line(qs0.get('ti'), 80)}”` });
    return { ok: true, c: c.length + 1 };
  });
}

const OPS = { ccVote, ccSeen, ccNudge, ccSeed, ccSave, ccAnnounce, ccOpen, ccClose, ccExtend, ccArchive, ccDrop, ccRedeliver, ccCheck, ccAnswer, ccClarify };
export const CC_OPS = Object.keys(OPS);
export const isColloquiumOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export async function colloquium(db, who, d, regions) {
  return OPS[d.op](db, who, d, regions);
}
