// Email to support@ and privacy@ (functions/mail-in.js): the parts that need no emulator. The whole path, webhook to
// reply, is test/mail-in-flow.test.mjs (npm run test:shop-backend).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { svixSign, svixVerify, mimeWords, addrOf, nameOf, addrsOf, boxOf, autoWhy, htmlText, stripQuoted, bodyOf, refOf, newRef, msgIds, baseSubject,
  privacyDue, replyMail, MAIL_IN, BOX, MAIL_IN_PATH, actNowOf, ACT_NOW } from '../functions/mail-in.js';

const SECRET = 'whsec_' + Buffer.from('a test signing secret, 32 bytes!').toString('base64');

test('the webhook signature is Svix’s: id, time and the raw body, HMAC-SHA256 with the decoded secret', () => {
  const now = Date.UTC(2026, 10, 29, 12), ts = String(now / 1000), raw = Buffer.from('{"type":"email.received","data":{"email_id":"abc"}}');
  const sig = svixSign(SECRET, 'msg_1', ts, raw);
  assert.match(sig, /^v1,[A-Za-z0-9+/]+=*$/);
  assert.equal(svixVerify(SECRET, { id: 'msg_1', ts, sig }, raw, now), true);
  assert.equal(svixVerify(SECRET, { id: 'msg_1', ts, sig: 'v1,bm9wZQ== ' + sig }, raw, now), true, 'any of several signatures');
  assert.equal(svixVerify(SECRET, { id: 'msg_2', ts, sig }, raw, now), false, 'another message id');
  assert.equal(svixVerify(SECRET, { id: 'msg_1', ts, sig }, Buffer.from(raw.toString().replace('abc', 'abd')), now), false, 'a changed body');
  assert.equal(svixVerify('whsec_' + Buffer.from('another signing secret, 32 bytes').toString('base64'), { id: 'msg_1', ts, sig }, raw, now), false, 'another secret');
  assert.equal(svixVerify(SECRET, { id: 'msg_1', ts, sig }, raw, now + (MAIL_IN.TOLERANCE + 5) * 1000), false, 'a replay minutes later');
  assert.equal(svixVerify(SECRET, { id: 'msg_1', ts, sig: sig.replace('v1,', 'v2,') }, raw, now), false);
  assert.equal(svixVerify('', { id: 'msg_1', ts, sig }, raw, now), false);
  assert.equal(svixVerify(SECRET, { id: 'msg_1', ts }, raw, now), false);
  assert.equal(MAIL_IN_PATH, '/hooks/mail-in');
});

test('addresses and names come out of headers, encoded words included', () => {
  assert.equal(addrOf('Ana López <Ana.Lopez@Example.COM>'), 'ana.lopez@example.com');
  assert.equal(addrOf('ana@example.com'), 'ana@example.com');
  assert.equal(addrOf('"Smith, Jo" <jo+tag@mail.example.org>'), 'jo+tag@mail.example.org');
  assert.equal(addrOf('not an address'), '');
  assert.equal(nameOf('"Smith, Jo" <jo@example.org>'), 'Smith, Jo');
  assert.equal(nameOf('ana@example.com'), '');
  assert.equal(mimeWords('=?UTF-8?B?QW5hIEzDs3Bleg==?= <ana@example.com>'), 'Ana López <ana@example.com>');
  assert.equal(nameOf('=?utf-8?Q?Jos=C3=A9_P=C3=A9rez?= <jose@example.com>'), 'José Pérez');
  assert.deepEqual(addrsOf(['"B, C" <b@x.org>, d@y.org', 'B@X.org']), ['b@x.org', 'd@y.org']);
});

test('the box is privacy before support, by the name before the @, on our domain or Resend’s forwarding address', () => {
  assert.equal(boxOf(['support@edictumgame.com']), 'support');
  assert.equal(boxOf(['Edictum <privacy@edictumgame.com>']), 'privacy');
  assert.equal(boxOf(['support@edictumgame.com', 'privacy@edictumgame.com']), 'privacy');
  assert.equal(boxOf(['support+billing@edictumgame.com']), 'support');
  assert.equal(boxOf(['privacy@k3j2h.resend.app']), 'privacy');
  assert.equal(boxOf(['herald@edictumgame.com']), '');
  assert.equal(boxOf(['support@elsewhere.com']), '');
  assert.equal(boxOf([]), '');
  assert.deepEqual(Object.keys(BOX), ['support', 'privacy', 'management']);
  assert.match(BOX.privacy.from, /^Edictum Privacy <privacy@edictumgame\.com>$/);
  assert.match(BOX.management.from, /^Edictum Management <management@edictumgame\.com>$/);
});

test('management@ is a box of its own, after privacy and before support', () => {
  assert.equal(boxOf(['management@edictumgame.com']), 'management');
  assert.equal(boxOf(['Edictum <Management@EdictumGame.com>']), 'management');
  assert.equal(boxOf(['support@edictumgame.com', 'management@edictumgame.com']), 'management');
  assert.equal(boxOf(['management@edictumgame.com', 'support@edictumgame.com']), 'management');
  assert.equal(boxOf(['management@edictumgame.com', 'privacy@edictumgame.com']), 'privacy');
  assert.equal(boxOf(['management+gcp@k3j2h.resend.app']), 'management');
  assert.equal(boxOf(['management@elsewhere.com']), '');
});

test('an Act Now notice is Google’s, to management@, marked in the subject, and vouched for by its domain', () => {
  const pass = { spf: 'pass', dkim: 'pass', dmarc: 'pass' }, g = 'cloudplatform-noreply@google.com';
  assert.equal(actNowOf('management', g, '[Act Now] Update GKE node pools before 8 January', pass), true);
  assert.equal(actNowOf('management', g, 'Fwd: [act now] Cloud SQL TLS change', pass), true, 'anywhere in the subject, any capitals');
  assert.equal(actNowOf('management', 'alerts@cloud.google.com', '[Act Now] x', pass), true, 'a Google subdomain');
  assert.equal(actNowOf('management', g, 'Google Cloud is updating how we communicate security fixes', pass), false, 'no mark: an ordinary notice');
  assert.equal(actNowOf('support', g, '[Act Now] x', pass), false, 'to another box');
  assert.equal(actNowOf('management', 'ops@example.com', '[Act Now] x', pass), false, 'not from Google');
  assert.equal(actNowOf('management', 'x@notgoogle.com', '[Act Now] x', pass), false, 'a lookalike domain');
  assert.equal(actNowOf('management', 'x@google.com.evil.io', '[Act Now] x', pass), false);
  assert.equal(actNowOf('management', g, '[Act Now] x', { ...pass, dmarc: 'fail' }), false, 'forged');
  assert.equal(actNowOf('management', g, '[Act Now] x', { ...pass, dmarc: 'gray' }), false, 'not vouched for');
  assert.equal(actNowOf('management', g, '[Act Now] x', null), false, 'no verdict at all');
  assert.deepEqual(ACT_NOW.from, ['google.com']);
});

test('automatic mail gets no ticket: auto-replies, bounces, lists, our own domain', () => {
  assert.equal(autoWhy({}, 'ana@example.com'), '');
  assert.equal(autoWhy({ 'Auto-Submitted': 'no' }, 'ana@example.com'), '');
  assert.equal(autoWhy({ 'Auto-Submitted': 'auto-replied' }, 'ana@example.com'), 'auto');
  assert.equal(autoWhy({ 'X-Autoreply': 'yes' }, 'ana@example.com'), 'auto');
  assert.equal(autoWhy({ Precedence: 'bulk' }, 'news@shop.example'), 'bulk');
  assert.equal(autoWhy({ 'List-Unsubscribe': '<https://x>' }, 'news@shop.example'), 'bulk');
  assert.equal(autoWhy({}, 'MAILER-DAEMON@mx.example.com'.toLowerCase()), 'bounce');
  assert.equal(autoWhy({ 'Content-Type': 'multipart/report; report-type=delivery-status' }, 'x@y.com'), 'bounce');
  assert.equal(autoWhy({}, 'no-reply@service.example'), 'bounce');
  assert.equal(autoWhy({}, 'herald@edictumgame.com'), 'loop');
});

test('an answer loses what it quotes, in the common mail programs and languages', () => {
  assert.equal(stripQuoted('Thanks, that fixed it.\n\nOn Sun, 29 Nov 2026 at 14:02, Edictum Support <support@edictumgame.com> wrote:\n> Try reloading.'), 'Thanks, that fixed it.');
  assert.equal(stripQuoted('Gracias.\n\nEl dom, 29 nov 2026 a las 14:02, Edictum Support (<support@edictumgame.com>) escribió:\n> Prueba de nuevo.'), 'Gracias.');
  assert.equal(stripQuoted('Still broken.\n\nOn Sun, 29 Nov 2026 at 14:02, Edictum Support <\nsupport@edictumgame.com> wrote:\n> Try reloading.'), 'Still broken.', 'a header wrapped over two lines');
  assert.equal(stripQuoted('Yes please.\n\n________________________________\nFrom: Edictum Support <support@edictumgame.com>\nSent: Sunday\n\nTry reloading.'), 'Yes please.');
  assert.equal(stripQuoted('Ok.\n\n-----Original Message-----\nFrom: x'), 'Ok.');
  assert.equal(stripQuoted('Fine by me.\n> quoted\n>\n> more'), 'Fine by me.');
  assert.equal(stripQuoted('> only a quote'), '> only a quote', 'nothing of their own: keep it all');
  assert.equal(stripQuoted('Line one\n> a quote in the middle\nLine three'), 'Line one\n> a quote in the middle\nLine three');
});

test('HTML mail reads as text, and an HTML answer stops at the quoted part', () => {
  assert.equal(htmlText('<html><head><style>p{}</style></head><body><p>Hello&nbsp;team,</p><p>My nation &amp; flag<br>vanished.</p><ul><li>one</li><li>two</li></ul></body></html>'),
    'Hello team,\nMy nation & flag\nvanished.\n• one\n• two');
  assert.equal(htmlText('caf&#233; &#x1F600; &lt;b&gt;'), 'café 😀 <b>');
  const a = bodyOf({ html: '<div>Thanks!</div><div class="gmail_quote"><div>On Sun … wrote:</div><blockquote>old</blockquote></div>' }, true);
  assert.deepEqual(a, { x: 'Thanks!', cut: false });
  const b = bodyOf({ text: 'x'.repeat(MAIL_IN.LEN + 50) }, false);
  assert.equal(b.x.length, MAIL_IN.LEN); assert.equal(b.cut, true);
  assert.equal(bodyOf({ text: 'Plain\r\nlines', html: '<p>ignored</p>' }, false).x, 'Plain\nlines');
});

test('references, subjects and message ids tie answers to their ticket', () => {
  assert.equal(refOf('Re: My flag [#K7Q2MX]'), 'K7Q2MX');
  assert.equal(refOf('Re: My flag [#k7q2mx]'), 'K7Q2MX');
  assert.equal(refOf('Re: [#K7Q2M] too short'), '');
  assert.equal(refOf('Re: [#K7Q2M0] has a zero'), '', 'no 0, 1, I or O in a reference');
  for (let i = 0; i < 50; i++) assert.match(newRef(), /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(baseSubject('RE: Fwd: Re: My flag [#K7Q2MX]'), 'My flag');
  assert.equal(baseSubject('AW: =?UTF-8?Q?Mi_naci=C3=B3n?='), 'Mi nación');
  assert.deepEqual(msgIds({ 'In-Reply-To': '<b@x>', References: '<a@x> <b@x>' }), ['<a@x>', '<b@x>']);
  assert.deepEqual(msgIds({}), []);
});

test('a privacy request is due 20 business days later', () => {
  assert.equal(new Date(privacyDue(Date.UTC(2026, 10, 29, 10))).toISOString().slice(0, 10), '2026-12-25');   // a Sunday
  assert.equal(new Date(privacyDue(Date.UTC(2026, 10, 30, 10))).toISOString().slice(0, 10), '2026-12-28');   // a Monday
});

test('the reply comes from the box written to, threads on the sender’s message and quotes it', () => {
  const l = replyMail({ box: 'privacy', to: 'ana@example.com', subj: 'Re: Delete my data', ref: 'K7Q2MX', x: 'Done: your account is <gone>.',
    quote: { who: 'Ana <ana@example.com>', t: Date.UTC(2026, 10, 29, 14, 2), x: 'Please delete\nmy data.' }, ids: ['<a@mail.example>', '<b@mail.example>'] });
  assert.equal(l.from, 'Edictum Privacy <privacy@edictumgame.com>');
  assert.equal(l.reply_to, 'privacy@edictumgame.com');
  assert.equal(l.subject, 'Re: Delete my data [#K7Q2MX]');
  assert.deepEqual(l.headers, { 'In-Reply-To': '<b@mail.example>', References: '<a@mail.example> <b@mail.example>' });
  assert.match(l.text, /^Done: your account is <gone>\.\n\nThe Edictum team\nprivacy@edictumgame\.com/);
  assert.match(l.text, /On Sun, 29 Nov 2026 14:02 UTC, Ana <ana@example\.com> wrote:\n> Please delete\n> my data\./);
  assert.match(l.html, /your account is &lt;gone&gt;/);
  assert.doesNotMatch(l.html, /<gone>/);
  const g = replyMail({ box: 'support', to: 'p@example.com', subj: '', ref: 'ABCDEF', x: 'Hi', ids: [], game: true });
  assert.equal(g.subject, 'Your Edictum support ticket [#ABCDEF]');
  assert.equal(g.headers, undefined);
  assert.match(g.text, /on the Help page/);
  assert.equal(replyMail({ box: 'support', to: 'p@example.com', subj: '', ref: 'ABCDEF', x: 'Hi' }).subject, 'Re: Your email to Edictum [#ABCDEF]');
});
