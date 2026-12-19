/* Support tickets as a conversation (the Help page, src/shim.js supportApi; the admin portal's Help queries page).

   A player creates support/{id} {by, topic, x, t, st: 'open', name?, reg?, email?} straight from the browser
   (firestore.rules, validTicket). Everything after that is written here, with the server's time:
     m    [{a: 'p' | 's', x, t: ms, by?}]: the replies after the first message, the player's ('p') and the team's
          ('s', by the admin's uid), oldest first, at most MAX_MSGS
     w    'p' while the team waits for the player; absent while the player waits for the team (as on a new ticket)
     pc   the player's messages since the team last wrote, at most IN_A_ROW
     lt   the server time of the latest message
     st   'open' | 'closed'; a closed ticket has ct (when), rby (who: the player themself, or an admin) and exp
          (Firestore deletes it then, KEEP_DAYS after closing). A ticket closed before replies existed may carry
          the team's answer in `reply` instead of m.
   The player's half runs inside the accounts callable (functions/accounts.js), which needs no new public function:
     accounts({op: 'support', step: 'reply', id, x}) → {ok: true, reopened}: writes back; a ticket closed in the
                                                       last REOPEN_DAYS opens again
     accounts({op: 'support', step: 'close', id})    → {ok: true}: the player says they need nothing more
   The team's half is functions/admin.js (moderate: support_reply, support_answer, support_close, support_reopen,
   support_delete), each in the audit log.

   Email (functions/mail-in.js): mail to support@ and privacy@ opens a ticket of its own (src 'mail', no player). The
   team's reply to it, and to a player's ticket that gave an address, is emailed too (that message has em: 1), and an
   answer by email joins the same ticket. */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { refuse } from './eligibility.js';

const DAY = 86400000;
export const SUPPORT = Object.freeze({ MAX_MSGS: 40, IN_A_ROW: 3, REOPEN_DAYS: 14, KEEP_DAYS: 90, LEN: 2000, TEAM_LEN: 4000 });

/* what someone wrote: line breaks kept (as \n), other control characters dropped */
export const supportText = (v, max = SUPPORT.LEN) => typeof v === 'string'
  ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, max) : '';
const ticketId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : '';
export const msOf = v => v && typeof v.toMillis === 'function' ? v.toMillis() : Number(v) || 0;
export const thread = s => Array.isArray(s.get('m')) ? s.get('m') : [];
const closing = (who, now) => ({ st: 'closed', ct: FieldValue.serverTimestamp(), rby: who, exp: Timestamp.fromMillis(now + SUPPORT.KEEP_DAYS * DAY), w: FieldValue.delete() });
export const opening = () => ({ st: 'open', ct: FieldValue.delete(), rby: FieldValue.delete(), exp: FieldValue.delete() });

/* A ticket the server opens for a player (functions/mentors.js, 5 Dec 2026): a help request a mentor, an ambassador or
   the sweep sent on to the team (src 'mentor'), or the player's report about a mentor (src 'mentor-report'). The same
   shape as the player's own ticket (firestore.rules, validTicket), so it shows in Help queries and triage as any other
   and the team's answer reaches the player as usual; src says where it came from and hr names the help request
   (helpReq/{hr}). Written inside the caller's transaction; returns the ticket's id. */
export function serverTicket(tx, db, { by, topic, x, name, reg, src, hr, now = Date.now() }) {
  const ref = db.collection('support').doc();
  tx.create(ref, { by, topic, x: supportText(x) || '(no text)', t: Timestamp.fromMillis(now), lt: FieldValue.serverTimestamp(), st: 'open',
    ...(typeof name === 'string' && name ? { name: name.slice(0, 160) } : {}), ...(typeof reg === 'string' && reg ? { reg: reg.slice(0, 40) } : {}), src, ...(hr ? { hr } : {}) });
  return ref.id;
}

export async function supportStep(db, uid, d) {
  const id = ticketId(d.id);
  if (!id) throw new HttpsError('invalid-argument', 'Choose a ticket.');
  if (d.step !== 'reply' && d.step !== 'close') throw new HttpsError('invalid-argument', 'Unknown support step.');
  const ref = db.doc('support/' + id), now = Date.now(), x = d.step === 'reply' ? supportText(d.x) : '';
  if (d.step === 'reply' && !x) throw new HttpsError('invalid-argument', 'Write your reply first.');
  return db.runTransaction(async tx => {
    const s = await tx.get(ref);
    // someone else's ticket answers exactly as a missing one does
    if (!s.exists || s.get('by') !== uid) refuse('support_gone', 'This ticket is no longer there. Load the page again.');
    const open = s.get('st') === 'open';
    if (d.step === 'close') {
      if (!open) return { ok: true };
      tx.update(ref, closing(uid, now));
      return { ok: true };
    }
    const m = thread(s), pc = Number(s.get('pc')) || 0;
    if (!open && now - msOf(s.get('ct')) > SUPPORT.REOPEN_DAYS * DAY) refuse('support_old', `This ticket was closed more than ${SUPPORT.REOPEN_DAYS} days ago. Create a new ticket instead.`);
    if (m.length >= SUPPORT.MAX_MSGS) refuse('support_full', 'This ticket has as many replies as a ticket can hold. Create a new ticket to go on.');
    if (pc >= SUPPORT.IN_A_ROW) refuse('support_wait', 'You have written three times in a row. Wait for the team to answer before you write again.');
    tx.update(ref, { m: [...m, { a: 'p', x, t: now }], pc: pc + 1, lt: FieldValue.serverTimestamp(), w: FieldValue.delete(), ...(open ? {} : opening()) });
    return { ok: true, reopened: !open };
  });
}

/* the team's half, from functions/admin.js inside its audit record; `reply` is already trimmed text. `sent`: the reply
   was emailed first (functions/mail-in.js, supportMail), with {ref}, the ticket's reference in the subject line, new
   when the ticket had none */
/* role: '' for an admin, 'mod' or 'amb' for a moderator or an ambassador (18 Dec 2026), kept on their reply as r so the
   player reads who answered */
export async function supportAdmin(db, actor, action, target, reply, sent = null, role = '') {
  const ref = db.doc('support/' + target), now = Date.now();
  if (action === 'support_delete') { await ref.delete(); return; }
  reply = supportText(reply, SUPPORT.TEAM_LEN);
  await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (!s.exists) throw new HttpsError('failed-precondition', 'This ticket was deleted.');
    const open = s.get('st') === 'open', m = thread(s);
    if (action === 'support_reopen') {
      if (open) throw new HttpsError('failed-precondition', 'This ticket is already open.');
      tx.update(ref, { ...opening(), w: FieldValue.delete() });
      return;
    }
    if (!open) throw new HttpsError('failed-precondition', 'This ticket is already closed or removed.');
    if ((action === 'support_reply' || action === 'support_answer') && !reply) throw new HttpsError('invalid-argument', 'Write an answer first.');
    if (reply && m.length >= SUPPORT.MAX_MSGS) throw new HttpsError('failed-precondition', 'This ticket has as many replies as it can hold. Close it; the player can create a new one.');
    const said = reply ? { m: [...m, { a: 's', x: reply, t: now, by: actor, ...(sent ? { em: 1 } : {}), ...(role === 'mod' || role === 'amb' ? { r: role } : {}) }], pc: 0, lt: FieldValue.serverTimestamp(),
      ...(sent && sent.ref && !s.get('ref') ? { ref: sent.ref } : {}) } : {};
    if (action === 'support_reply') tx.update(ref, { ...said, w: 'p' });
    else tx.update(ref, { ...said, ...closing(actor, now) });
  });
}

/* Help queries for a moderator or an ambassador (functions/admin.js, op helpList, 18 Dec 2026): the players' tickets in
   the shape the portal's page draws (src/shim.js, ticketOf), without the address a player gave for answers by email
   (mail says only whether there is one) and without any emailed ticket, which is the Inbox's and an admin's */
const cut = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
export function staffTicket(s, now = Date.now()) {
  const d = s.data() || {}, by = cut(d.by, 128), t = msOf(d.t), ct = msOf(d.ct), rby = cut(d.rby, 128), st = d.st === 'closed' ? 'closed' : 'open';
  const m = (Array.isArray(d.m) ? d.m : []).slice(0, 60).filter(x => x && typeof x.x === 'string' && x.x)
    .map(x => ({ a: x.a === 's' ? 's' : 'p', x: cut(x.x, 8000), t: Number(x.t) || 0, ...(x.em ? { em: true } : {}), ...(x.r === 'mod' || x.r === 'amb' ? { r: x.r } : {}) }));
  if (typeof d.reply === 'string' && d.reply && !m.some(x => x.a === 's')) m.push({ a: 's', x: cut(d.reply, 2000), t: ct || t });
  const closedBy = st === 'closed' ? (rby && rby === by ? 'player' : 'team') : '';
  let news = 0; for (const x of m) if (x.a === 's') news = Math.max(news, x.t);
  if (closedBy === 'team') news = Math.max(news, ct);
  return { id: s.id, by, topic: cut(d.topic, 20), x: cut(d.x, 8000), t, st, name: cut(d.name, 160), reg: cut(d.reg, 40), email: '', mail: !!d.email, hs: cut(d.hs, 40),
    ct, closedBy, msgs: [{ a: 'p', x: cut(d.x, 8000), t }, ...m], replies: m.length, w: st === 'open' ? (d.w === 'p' ? 'p' : 's') : '',
    pc: Number(d.pc) || 0, lt: msOf(d.lt) || (m.length ? m[m.length - 1].t : t), news, reopen: st === 'closed' && ct > 0 && now - ct < SUPPORT.REOPEN_DAYS * DAY, ref: cut(d.ref, 8) };
}
export async function supportStaffList(db) {
  const c = db.collection('support'), game = s => s.get('src') !== 'mail', now = Date.now();
  const [open, closed] = await Promise.all([c.where('st', '==', 'open').limit(300).get(), c.orderBy('ct', 'desc').limit(40).get()]);
  return { open: open.docs.filter(game).map(s => staffTicket(s, now)),
    closed: closed.docs.filter(s => s.get('st') === 'closed' && game(s)).slice(0, 30).map(s => staffTicket(s, now)), mail: [] };
}
