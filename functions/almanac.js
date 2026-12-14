/* The Almanac's reminders and calendar feed (14 December 2026; docs/almanac.md).

   The Almanac (News and people; game/parts/js/2026-12-14-almanac.js) lists everything in the game that has a date: what
   the player's nation is waiting for, what its region votes on, what the world counts down to. The player rings a
   bell on a row, or asks to be reminded of a kind always, and the game keeps the reminders here so that they reach
   the player when the game is closed:
   - a push notification on every device that asked for notifications (pushTo, functions/letters.js), sent by
     homeLive's five-minute tick (almanacTick, functions/home-live.js), never while the player is in the game: the
     game shows the reminder in its own bell then;
   - a few lines in a letter by post (jobs/mail/run.mjs, almanacLetter in functions/mail-core.js), for a player who
     chose it and confirmed an address.
   And the calendar link: GET /cal/<key>.ics (the paddle function, functions/shop.js, the project's one public HTTP
   function: a new one cannot be deployed), the events the game last wrote, as iCalendar for Google, Apple or Outlook.

   It runs inside the accounts callable, op letters (functions/letters.js), like the push subscriptions:
     accounts({op:'letters', step:'alm', get:true})  → {r, ld, ch, cal}: what this server keeps for the caller
     accounts({op:'letters', step:'alm', r, ld, ch, tz, nm, ev?})  → {ok, n}: the reminders (at most ALM_MAX), how
         early (ld, minutes: one of ALM_LEADS), the channels (ch {p: push, m: post}), the player's time zone (for the
         words), the nation's name, and, while the calendar link is on, the events for the feed (at most ALM_EV_MAX)
     accounts({op:'letters', step:'cal', on})  → {key}: a new secret for the calendar link ('' when turned off); the
         old link stops working
   Storage (server only; firestore.rules): almRem/<uid> {r: [{k, a, f, t, l, p, s}], ld, ch: {p, m}, tz, nm, nx, cal,
   ev: [{k, a, e, t, l, p}], evt}, where nx is the next time a reminder is due (0: none), the field the tick
   queries; almCal/<key> {u}: whose feed a link opens. */
import { randomBytes } from 'node:crypto';
import { pushTo } from './letters.js';
import { FieldValue } from 'firebase-admin/firestore';
import { ALM_MAX, ALM_EV_MAX, ALM_SCAN, ALM_ONLINE, ALM_LATE, DAY, almList, almLead, almNext, almNote, almIcs, almTxt, tzOk, almOwn, almWorldIn } from './almanac-core.js';
export { almCalPath } from './almanac-core.js';

const ms = v => typeof v === 'number' ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : 0;

/* the accounts op: read, or replace the reminders and choices */
export async function almStep(db, uid, d, now = Date.now()) {
  const ref = db.doc('almRem/' + uid), s = await ref.get(), had = s.exists ? s.data() : {};
  if (d.get === true) {
    return { r: (had.r || []).filter(x => x.a > now - DAY).map(x => ({ k: x.k, a: x.a, s: !!x.s })), ld: almLead(had.ld), ch: { p: had.ch?.p !== 0 ? 1 : 0, m: had.ch?.m === 1 ? 1 : 0 }, cal: typeof had.cal === 'string' ? had.cal : '',
      own: Array.isArray(had.own) ? had.own : [], ot: Number(had.ot) || 0 };
  }
  /* sent once for each event: a reminder already sent stays sent when the player changes how early */
  const ld = almLead(d.ld), sent = new Set((had.r || []).filter(x => x.s).map(x => x.k + '@' + x.a));
  const r = almList(d.r, now, ALM_MAX, ld).map(x => sent.has(x.k + '@' + x.a) || x.f <= now - ALM_LATE ? { ...x, s: true } : x);
  const ch = { p: d.ch && d.ch.p === 0 ? 0 : 1, m: d.ch && d.ch.m === 1 ? 1 : 0 };
  const up = { r, ld, ch, tz: tzOk(d.tz), nm: almTxt(d.nm, 60), nx: ch.p ? almNext(r, now) : 0, t: now };
  if (had.cal && Array.isArray(d.ev)) { up.ev = almList(d.ev, now, ALM_EV_MAX); up.evt = now; }
  /* the player's own dates (round two): sent by a device that has made or fetched them, with the time they last changed */
  if (Array.isArray(d.own)) { up.own = almOwn(d.own, now); up.ot = Math.min(now, Math.round(Number(d.ot)) || now); }
  await ref.set(up, { merge: true });
  return { ok: true, n: r.length };
}
/* the Edictum team's dates (round two): an admin's list from the portal (functions/admin.js, op almWorld), checked whole,
   kept in almWorld/now {e, t, by}, which every game reads, and noted in the audit log */
export async function almWorldSave(db, actor, d, now = Date.now()) {
  const r = almWorldIn(d.e, now);
  if (r.err) return { ok: false, err: r.err };
  await db.doc('almWorld/now').set({ e: r.e, t: now, by: actor });
  await db.collection('adminAudit').doc().create({ actor, action: 'almanac_world', target: 'almWorld', reason: `${r.e.length} ${r.e.length === 1 ? 'date' : 'dates'} for every Almanac`, outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { ok: true, e: r.e };
}
/* the calendar link: a fresh secret, or none */
export async function almCalStep(db, uid, d) {
  const ref = db.doc('almRem/' + uid), s = await ref.get(), old = s.exists && typeof s.get('cal') === 'string' ? s.get('cal') : '';
  if (old) await db.doc('almCal/' + old).delete().catch(() => {});
  if (d.on !== true) { await ref.set({ cal: '', ev: [] }, { merge: true }); return { key: '' }; }
  const key = randomBytes(18).toString('base64url');
  await db.doc('almCal/' + key).set({ u: uid, t: Date.now() });
  await ref.set({ cal: key }, { merge: true });
  return { key };
}

/* one run of the tick: the players with a reminder due */
export async function almanacTick(db, now = Date.now()) {
  const q = await db.collection('almRem').where('nx', '>', 0).where('nx', '<=', now).limit(ALM_SCAN).get();
  let seen = 0, sent = 0, quiet = 0;
  for (const d of q.docs) {
    seen++;
    try {
      const r = (d.get('r') || []).filter(x => x && x.a > now - DAY), due = r.filter(x => !x.s && x.f <= now && x.a > now - ALM_LATE);
      if (due.length) {
        const pres = await db.doc('presence/' + d.id).get(), here = pres.exists ? ms(pres.get('t')) : 0;
        if (now - here < ALM_ONLINE) quiet++;
        else if (await pushTo(db, d.id, almNote(due, now, d.get('tz')))) sent++;
      }
      const keys = new Set(due.map(x => x.k + '@' + x.a));
      const r1 = r.map(x => keys.has(x.k + '@' + x.a) || (!x.s && x.a <= now - ALM_LATE) ? { ...x, s: true } : x);
      await d.ref.set({ r: r1, nx: almNext(r1, now) }, { merge: true });
    } catch (err) { /* one player's odd record never stops the others */ }
  }
  return { seen, sent, quiet };
}

export async function almCalServe(req, res, db) {
  const key = req.path.slice(5, -4), m = await db.doc('almCal/' + key).get();
  const uid = m.exists ? m.get('u') : '';
  const s = uid ? await db.doc('almRem/' + uid).get() : null;
  if (!s || !s.exists || s.get('cal') !== key) { res.status(404).set('Cache-Control', 'no-store').send('Not found'); return; }
  const now = Date.now(), host = String(req.get('x-forwarded-host') || req.get('host') || '');
  const site = /^[a-z0-9.-]+(:\d+)?$/i.test(host) && !/cloudfunctions|run\.app/.test(host) ? (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host : 'https://edictumgame.com';
  const ev = (s.get('ev') || []).filter(x => x && x.a > now - 2 * DAY);
  res.set('Content-Type', 'text/calendar; charset=utf-8').set('Cache-Control', 'private, max-age=300').set('X-Robots-Tag', 'noindex')
    .set('Content-Disposition', 'inline; filename="edictum-almanac.ics"');
  res.status(200).send(req.method === 'HEAD' ? '' : almIcs(ev, { name: s.get('nm'), site, now }));
}

/* a closed account: its reminders and its calendar link */
export async function forgetAlmanac(db, uid) {
  const s = await db.doc('almRem/' + uid).get();
  if (s.exists && typeof s.get('cal') === 'string' && s.get('cal')) await db.doc('almCal/' + s.get('cal')).delete().catch(() => {});
  await db.doc('almRem/' + uid).delete().catch(() => {});
}
