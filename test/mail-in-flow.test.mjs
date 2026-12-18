// Email to support@ and privacy@ against the emulators (functions/mail-in.js): Resend's webhook, signed as Resend
// signs it, reaches the paddle function at /hooks/mail-in; a stand-in for Resend's API (an HTTP server in this process)
// hands over the email; the admin replies through the console, and the reply lands in mailOutbox.
//   npm run test:shop-backend   (after the shop's own suite)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { svixSign } from '../functions/mail-in.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT }, 'mail-in-flow');
const { getApp } = require('firebase-admin/app');
const app = getApp('mail-in-flow'), db = getFirestore(app), auth = getAuth(app);
const SECRET = 'whsec_' + crypto.randomBytes(24).toString('base64'), KEY = 're_test_inbound_key_123';
const HOOK = `http://${FN}/${PROJECT}/europe-west1/paddle/hooks/mail-in`;

/* ── the stand-in for Resend's API: received emails by id, and their attachments ── */
const R = { mail: new Map(), calls: [], hookSecret: '' };
let base = '';
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), send = (code, data) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
  R.calls.push({ m: req.method, p: u.pathname, auth: req.headers.authorization });
  if (req.headers.authorization !== 'Bearer ' + KEY) return send(401, { message: 'bad key' });
  let m;
  /* the account's webhooks: the list leaves the secret out, the webhook itself has it */
  if (u.pathname === '/webhooks') return send(200, { object: 'list', has_more: false, data: [
    { id: 'wh_other', endpoint: 'https://example.com/elsewhere', status: 'enabled', events: ['email.sent'] },
    { id: 'wh_mail', endpoint: 'https://edictumgame.com/hooks/mail-in', status: 'enabled', events: ['email.received'] }] });
  if (u.pathname === '/webhooks/wh_mail') return send(200, { object: 'webhook', id: 'wh_mail', endpoint: 'https://edictumgame.com/hooks/mail-in', status: 'enabled', events: ['email.received'], signing_secret: R.hookSecret });
  if ((m = /^\/emails\/receiving\/([\w-]+)\/attachments$/.exec(u.pathname))) {
    const e = R.mail.get(m[1]); if (!e) return send(404, { message: 'not found' });
    return send(200, { object: 'list', has_more: false, data: (e.attachments || []).map(a => ({ ...a, size: 1234, download_url: base + '/dl/' + a.id, expires_at: new Date(Date.now() + 36e5).toISOString() })) });
  }
  if ((m = /^\/emails\/receiving\/([\w-]+)$/.exec(u.pathname))) { const e = R.mail.get(m[1]); return e ? send(200, { object: 'email', ...e }) : send(404, { message: 'not found' }); }
  send(404, { message: 'not found' });
});

/* ── helpers ── */
async function sign(method, data) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) });
  const b = await r.json(); return { uid: b.localId, token: b.idToken };
}
async function account(claims, email = `mailin-${crypto.randomUUID()}@example.test`) {
  const password = 'test-only-password';
  const u = await auth.createUser({ email, password, emailVerified: true });
  if (claims) await auth.setCustomUserClaims(u.uid, claims);
  return sign('signInWithPassword', { email, password });
}
async function call(p, data, name = 'adminConsole') {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status }); return b.result;
}
let n = 0;
/* an email as Resend's API gives it; deliver() posts the webhook for it */
function email(o) {
  const id = o.id || crypto.randomUUID();
  const e = { id, from: o.from, to: o.to || ['support@edictumgame.com'], cc: [], subject: o.subject ?? 'Help', text: o.text ?? '', html: o.html ?? null,
    message_id: o.mid || `<m${++n}.${id.slice(0, 8)}@mail.example>`, headers: { from: o.fromHeader || o.from, ...(o.headers || {}) },
    attachments: o.attachments || [], authentication: o.auth || { spf: 'pass', dkim: 'pass', dmarc: 'pass' }, created_at: new Date().toISOString() };
  R.mail.set(id, e);
  return e;
}
async function deliver(e, { secret = SECRET, ts = Math.floor(Date.now() / 1000) } = {}) {
  const body = JSON.stringify({ type: 'email.received', created_at: new Date().toISOString(), data: { email_id: e.id, from: e.from, to: e.to, subject: e.subject, message_id: e.message_id, attachments: e.attachments } });
  const id = 'msg_' + crypto.randomBytes(8).toString('hex');
  const r = await fetch(HOOK, { method: 'POST', headers: { 'content-type': 'application/json', 'svix-id': id, 'svix-timestamp': String(ts), 'svix-signature': svixSign(secret, id, ts, body) }, body });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* not json */ }
  return { status: r.status, ...(j || {}) };
}
const ticket = async id => { const s = await db.doc('support/' + id).get(); return s.exists ? s.data() : null; };
async function outbox(to) {
  const q = await db.collection('mailOutbox').where('to', '==', to).get();
  return q.docs.map(d => d.data()).sort((a, b) => a.t - b.t);
}

let admin;
before(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port;
  await db.doc('authConfig/mailIn').set({ key: KEY, secret: SECRET, api: base });
  await db.doc('authConfig/mail').delete();   // replies land in mailOutbox
  admin = await account({ admin: true });
});
after(() => server.close());

test('a signed email to support@ opens a ticket, and a forged or replayed one is refused', async () => {
  const e = email({ from: 'ana@example.org', fromHeader: 'Ana López <ana@example.org>', subject: 'My flag vanished', text: 'Hello,\nmy flag is gone since this morning.',
    attachments: [{ id: 'att-1', filename: 'screenshot.png', content_type: 'image/png', size: 2048 }] });
  assert.equal((await deliver(e, { secret: 'whsec_' + crypto.randomBytes(24).toString('base64') })).status, 401, 'another secret');
  assert.equal((await deliver(e, { ts: Math.floor(Date.now() / 1000) - 3600 })).status, 401, 'an hour old');
  const r = await deliver(e);
  assert.equal(r.status, 200); assert.equal(r.how, 'new');
  const t = await ticket(r.id);
  assert.equal(r.id, 'm' + e.id.replace(/-/g, ''));
  assert.equal(t.src, 'mail'); assert.equal(t.box, 'support'); assert.equal(t.topic, 'mail'); assert.equal(t.st, 'open');
  assert.equal(t.email, 'ana@example.org'); assert.equal(t.name, 'Ana López'); assert.equal(t.subj, 'My flag vanished');
  assert.equal(t.x, 'Hello,\nmy flag is gone since this morning.');
  assert.equal(t.by, undefined, 'no player: only admins read it');
  assert.match(t.ref, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.deepEqual(t.mids, [e.message_id]);
  assert.deepEqual(t.att, [{ i: 'att-1', n: 'screenshot.png', ct: 'image/png', s: 2048 }]);
  assert.equal(t.due, undefined);
  assert.ok(R.calls.some(c => c.p === '/emails/receiving/' + e.id && c.auth === 'Bearer ' + KEY), 'the email was fetched with the inbound key');
  assert.equal((await deliver(e)).how, 'dup', 'Resend sending it again files nothing twice');
  // the attachments: fresh links from Resend for the admin
  const files = await call(admin, { op: 'mailAtt', id: r.id, eid: e.id });
  assert.equal(files.files.length, 1); assert.equal(files.files[0].n, 'screenshot.png'); assert.match(files.files[0].url, /\/dl\/att-1$/);
  await assert.rejects(call(admin, { op: 'mailAtt', id: r.id, eid: 'someone-elses-email' }), /not part of this ticket/);
});

test('the reply goes out by email and the answer joins the ticket; only the same sender can join it', async () => {
  const e = email({ from: 'bo@example.net', fromHeader: 'Bo <bo@example.net>', subject: 'Question about edicts', text: 'How often do edicts come?' });
  const r = await deliver(e), id = r.id;
  await assert.rejects(call(admin, { op: 'moderate', action: 'support_reply', target: id, reply: '', reason: 'x' }), /Write an answer first/);
  await call(admin, { op: 'moderate', action: 'support_reply', target: id, reply: 'Every 30 minutes by default; Settings can slow them.', reason: 'Replied to support ticket' });
  let t = await ticket(id);
  assert.equal(t.w, 'p'); assert.equal(t.m.length, 1); assert.equal(t.m[0].a, 's'); assert.equal(t.m[0].em, 1);
  const [l] = await outbox('bo@example.net');
  assert.ok(l, 'the reply was emailed');
  assert.equal(l.from, 'Edictum Support <support@edictumgame.com>'); assert.equal(l.reply_to, 'support@edictumgame.com');
  assert.equal(l.subject, `Re: Question about edicts [#${t.ref}]`);
  assert.equal(l.headers['In-Reply-To'], e.message_id);
  assert.match(l.text, /^Every 30 minutes by default/); assert.match(l.text, /> How often do edicts come\?/);
  assert.match(l.idem, new RegExp('^sup-' + id + '-0$'));
  // the answer, quoting the reply, found by the reference in its subject
  const a = email({ from: 'bo@example.net', subject: `Re: Question about edicts [#${t.ref}]`, text: `Thanks, found it!\n\nOn Sun, 29 Nov 2026 at 14:02, Edictum Support <support@edictumgame.com> wrote:\n> Every 30 minutes`,
    headers: { 'in-reply-to': '<unknown@resend>', references: e.message_id + ' <unknown@resend>' } });
  const ra = await deliver(a);
  assert.equal(ra.how, 'thread'); assert.equal(ra.id, id);
  t = await ticket(id);
  assert.equal(t.m.length, 2); assert.equal(t.m[1].a, 'p'); assert.equal(t.m[1].x, 'Thanks, found it!'); assert.equal(t.m[1].eid, a.id);
  assert.equal(t.w, undefined, 'the team’s turn again'); assert.deepEqual(t.mids, [e.message_id, a.message_id]);
  // found by the message ids alone, when the subject lost the reference
  const b = email({ from: 'bo@example.net', subject: 'Re: Question about edicts', text: 'One more thing.', headers: { references: `${e.message_id} ${a.message_id}` } });
  assert.equal((await deliver(b)).id, id);
  // someone else quoting the reference opens a ticket of their own
  const c = email({ from: 'mallory@example.com', subject: `Re: Question about edicts [#${t.ref}]`, text: 'Let me in.' });
  const rc = await deliver(c);
  assert.equal(rc.how, 'new'); assert.notEqual(rc.id, id);
  // Send and close, then an answer within 14 days opens it again
  await call(admin, { op: 'moderate', action: 'support_answer', target: id, reply: 'Glad it works.', reason: 'Answered and closed support ticket' });
  t = await ticket(id); assert.equal(t.st, 'closed'); assert.equal(t.rby, admin.uid);
  assert.equal((await outbox('bo@example.net')).length, 2);
  const d = email({ from: 'bo@example.net', subject: `Re: Question about edicts [#${t.ref}]`, text: 'Sorry, it broke again.' });
  assert.equal((await deliver(d)).how, 'reopen');
  t = await ticket(id); assert.equal(t.st, 'open'); assert.equal(t.ct, undefined);
  // closing without a reply emails nothing
  await call(admin, { op: 'moderate', action: 'support_close', target: id, reason: 'Closed' });
  assert.equal((await outbox('bo@example.net')).length, 2);
});

test('privacy@ is a privacy request with a due date; other addresses, robots and floods are only counted', async () => {
  const p = email({ from: 'cy@example.org', to: ['Edictum Privacy <privacy@edictumgame.com>'], subject: 'Delete my data', text: 'Please delete everything about me.' });
  const rp = await deliver(p), tp = await ticket(rp.id);
  assert.equal(tp.box, 'privacy'); assert.equal(tp.topic, 'privacy'); assert.ok(tp.due > Date.now() + 25 * 864e5 && tp.due < Date.now() + 33 * 864e5);
  await call(admin, { op: 'moderate', action: 'support_reply', target: rp.id, reply: 'Which nation is yours?', reason: 'Replied' });
  assert.equal((await outbox('cy@example.org'))[0].from, 'Edictum Privacy <privacy@edictumgame.com>');
  // forwarded to Resend's own address: the name before the @ still says which box
  assert.equal((await ticket((await deliver(email({ from: 'dee@example.org', to: ['privacy@k3j2h.resend.app'], text: 'Forwarded' }))).id)).box, 'privacy');
  const day = async () => (await db.doc('mailInDay/' + new Date().toISOString().slice(0, 10)).get()).data() || {};
  const before0 = await day();
  assert.deepEqual(await deliver(email({ from: 'eve@example.org', to: ['herald@edictumgame.com'], text: 'Reply to a letter' })), { status: 200, ok: true, how: 'drop', why: 'other' });
  assert.equal((await deliver(email({ from: 'ooo@example.org', text: 'I am away', headers: { 'auto-submitted': 'auto-replied' } }))).why, 'auto');
  assert.equal((await deliver(email({ from: 'news@shop.example', text: 'Sale!', headers: { 'list-unsubscribe': '<https://x>' } }))).why, 'bulk');
  const after0 = await day();
  assert.equal((after0.dr_other || 0) - (before0.dr_other || 0), 1); assert.equal((after0.dr_auto || 0) - (before0.dr_auto || 0), 1);
  // at most five new tickets a day from one address
  const hows = [];
  for (let i = 0; i < 6; i++) hows.push((await deliver(email({ from: 'flood@example.org', subject: 'Spam ' + i, text: 'Buy now ' + i }))).how);
  assert.deepEqual(hows, ['new', 'new', 'new', 'new', 'new', 'drop']);
  // a suspect sender is marked, not dropped
  const s = await deliver(email({ from: 'ceo@bank.example', text: 'Urgent', auth: { spf: 'fail', dkim: 'fail', dmarc: 'fail' } }));
  const ts = await ticket(s.id); assert.equal(ts.sp, true); assert.deepEqual(ts.au, { spf: 'fail', dkim: 'fail', dmarc: 'fail' });
  // delete and block: the sender's next email is not filed, until unblocked
  await call(admin, { op: 'moderate', action: 'support_delete', target: s.id, block: true, reason: 'Deleted support spam and blocked the sender' });
  assert.equal(await ticket(s.id), null);
  assert.equal((await deliver(email({ from: 'ceo@bank.example', text: 'Urgent 2' }))).why, 'blocked');
  const st = await call(admin, { op: 'mailIn' });
  assert.equal(st.on, true); assert.ok(st.blocked.some(b => b.e === 'ceo@bank.example')); assert.ok(st.days[0].n >= 1);
  await call(admin, { op: 'mailIn', action: 'unblock', e: 'ceo@bank.example' });
  assert.equal((await deliver(email({ from: 'ceo@bank.example', text: 'Urgent 3' }))).how, 'new');
});

test('a player’s ticket that gave an address: the reply is emailed unless unticked, and the answer by email joins it', async () => {
  const pl = await account(null);
  await db.doc('support/game-' + pl.uid.slice(0, 10)).set({ by: pl.uid, topic: 'account', x: 'Lost my nation', t: new Date(), st: 'open', name: 'Nettleton', email: 'nettle@example.org' });
  const id = 'game-' + pl.uid.slice(0, 10);
  await call(admin, { op: 'moderate', action: 'support_reply', target: id, reply: 'Which browser?', mail: false, reason: 'Replied' });
  assert.equal((await outbox('nettle@example.org')).length, 0, 'unticked: not emailed');
  let t = await ticket(id); assert.equal(t.m[0].em, undefined); assert.equal(t.ref, undefined);
  await call(admin, { op: 'moderate', action: 'support_reply', target: id, reply: 'And which device?', reason: 'Replied' });
  const [l] = await outbox('nettle@example.org');
  t = await ticket(id);
  assert.equal(t.m[1].em, 1); assert.match(t.ref, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(l.subject, `Your Edictum support ticket [#${t.ref}]`); assert.match(l.text, /on the Help page/); assert.match(l.text, /> Lost my nation/);
  const a = email({ from: 'Nettle@Example.org', subject: 'Re: ' + l.subject, text: 'Firefox on a phone.' });
  const r = await deliver(a);
  assert.equal(r.how, 'thread'); assert.equal(r.id, id);
  t = await ticket(id); assert.equal(t.m[2].a, 'p'); assert.equal(t.m[2].x, 'Firefox on a phone.'); assert.equal(t.by, pl.uid, 'still the player’s ticket');
});

test('an address that belongs to a player names their nation', async () => {
  const addr = `linked-${crypto.randomUUID()}@example.test`, pl = await account(null, addr);
  await db.doc('summaries/' + pl.uid).set({ name: 'Republic of Mail', reg: 'meridian', pop: 5, t: Date.now() });
  const r = await deliver(email({ from: addr, text: 'It is me' }));
  const t = await ticket(r.id); assert.equal(t.pu, pl.uid); assert.equal(t.pn, 'Republic of Mail');
});

test('without a key of its own the inbox reads mail with the Letters by post key', async () => {
  await db.doc('authConfig/mailIn').set({ secret: SECRET, api: base });
  await db.doc('authConfig/mail').set({ key: KEY });   // the stand-in knows this key; nothing is sent in this test
  try {
    const r = await deliver(email({ from: 'shared@example.org', text: 'Read with the other key' }));
    assert.equal(r.how, 'new');
    const st = await call(admin, { op: 'mailIn' });
    assert.equal(st.on, true); assert.equal(st.shared, true);
  } finally {
    await db.doc('authConfig/mail').delete();
    await db.doc('authConfig/mailIn').set({ key: KEY, secret: SECRET, api: base });
  }
  assert.equal((await call(admin, { op: 'mailIn' })).shared, false);
});

test('with nothing saved, the full-access key reads the webhook’s secret from Resend itself', async () => {
  R.hookSecret = SECRET;
  await db.doc('authConfig/mailIn').set({ api: base });   // no key, no secret: only the stand-in's address
  await db.doc('authConfig/mail').set({ key: KEY });
  try {
    const r = await deliver(email({ from: 'nothing-saved@example.org', text: 'Signed with the secret Resend holds' }));
    assert.equal(r.status, 200); assert.equal(r.how, 'new');
    assert.ok(R.calls.some(c => c.p === '/webhooks/wh_mail' && c.auth === 'Bearer ' + KEY), 'the secret came from the webhook itself');
    const asked = () => R.calls.filter(c => c.p.startsWith('/webhooks')).length, before0 = asked();
    for (let i = 0; i < 3; i++) assert.equal((await deliver(email({ from: 'forger@example.org', text: 'x' }), { secret: 'whsec_' + crypto.randomBytes(24).toString('base64') })).status, 401);
    assert.equal(asked(), before0, 'forged requests do not make the game ask Resend again and again');
    const st = await call(admin, { op: 'mailIn' });
    assert.equal(st.on, true); assert.equal(st.secret, true); assert.equal(st.shared, true);
  } finally {
    await db.doc('authConfig/mail').delete();
    await db.doc('authConfig/mailIn').set({ key: KEY, secret: SECRET, api: base });
  }
});

test('Google Cloud\'s [Act Now] notice to management@ is marked for the staff; a lookalike is an ordinary email', async () => {
  const g = 'cloudplatform-noreply@google.com', to = ['management@edictumgame.com'];
  /* Google's mail is automatic: management@ files it all the same; bounces still go */
  const notice = email({ from: g, fromHeader: 'Google Cloud <' + g + '>', to, subject: '[Act Now] Update Cloud SQL clients before 8 January 2027',
    text: 'Hello Google Cloud customer,\nA security fix needs your action.', headers: { 'auto-submitted': 'auto-generated', precedence: 'bulk' } });
  const r = await deliver(notice);
  assert.equal(r.status, 200); assert.equal(r.how, 'new');
  const t = await ticket(r.id);
  assert.equal(t.box, 'management'); assert.equal(t.topic, 'management'); assert.equal(t.act, true);
  assert.equal(t.subj, '[Act Now] Update Cloud SQL clients before 8 January 2027');
  const plain = await deliver(email({ from: g, to, subject: 'Google Cloud is updating how we communicate security fixes', text: 'For your information.', headers: { 'list-unsubscribe': '<https://x>' } }));
  assert.equal(plain.how, 'new', 'an ordinary notice to management@ is filed too');
  assert.equal((await ticket(plain.id)).act, undefined, 'but not marked');
  assert.equal((await deliver(email({ from: 'mailer-daemon@mx.example.com', to, subject: '[Act Now] Undelivered', text: 'x' }))).how, 'drop', 'a bounce is not');
  /* anyone may write [Act Now]: only Google, vouched for by its domain, is marked */
  for (const o of [{ from: 'ops@example.com' }, { from: g, auth: { spf: 'fail', dkim: 'fail', dmarc: 'fail' } }, { from: 'alerts@google.com.example.net' }]) {
    const x = await deliver(email({ ...o, to, subject: '[Act Now] Verify your account here', text: 'Click the link.' }));
    assert.equal(x.how, 'new'); assert.equal((await ticket(x.id)).act, undefined, o.from + ' is not marked');
  }
  const sup = await deliver(email({ from: g, to: ['support@edictumgame.com'], subject: '[Act Now] x', text: 'x' }));
  assert.equal(sup.how, 'new'); assert.equal((await ticket(sup.id)).act, undefined, 'only management@ marks it');
  /* a notice is never lost to the daily limits */
  await db.doc('mailIn/s_' + crypto.createHash('sha256').update(g).digest('hex')).set({ d: Math.floor(Date.now() / 86400000), n: 99 });
  assert.equal((await deliver(email({ from: g, to, subject: 'Another ordinary notice', text: 'x' }))).why, 'limit', 'an ordinary one waits for tomorrow');
  const late = await deliver(email({ from: g, to, subject: '[Act Now] Rotate service account keys', text: 'x' }));
  assert.equal(late.how, 'new'); assert.equal((await ticket(late.id)).act, true, 'an Act Now notice is filed anyway');
  /* a moderator reads the notices; the admin marks one handled */
  const mod = await account({ mod: true });
  await assert.rejects(call(mod, { op: 'moderate', action: 'support_close', target: r.id, reply: '', reason: 'x' }), e => e.status === 'PERMISSION_DENIED');
  await call(admin, { op: 'moderate', action: 'support_close', target: r.id, reply: '', reason: 'Closed support ticket without an answer' });
  assert.equal((await ticket(r.id)).st, 'closed');
  assert.equal((await outbox(g)).length, 0, 'nothing is sent to Google\'s no-reply address');
});

test('without the set-up the webhook says so, and nobody but an admin reaches the inbox', async () => {
  const pl = await account(null);
  await assert.rejects(call(pl, { op: 'mailIn' }), e => e.status === 'PERMISSION_DENIED');
  await assert.rejects(call(await account({ mod: true }), { op: 'mailAtt', id: 'x', eid: 'y' }), e => e.status === 'PERMISSION_DENIED');
  await db.doc('authConfig/mailIn').delete();
  try {
    assert.equal((await deliver(email({ from: 'late@example.org', text: 'Hello?' }))).status, 503);
    assert.equal((await call(admin, { op: 'mailIn' })).on, false);
  } finally { await db.doc('authConfig/mailIn').set({ key: KEY, secret: SECRET, api: base }); }
});
