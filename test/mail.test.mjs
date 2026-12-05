// Letters by post (functions/mail.js, jobs/mail/run.mjs) against the emulators: letters land in mailOutbox.
//   npm run test:mail
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
const project = process.env.GCLOUD_PROJECT || 'demo-edictum';
const auth = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const docs = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${project}/databases/(default)/documents`;
const functions = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${project}/europe-west1/`;
const headers = { 'content-type': 'application/json', authorization: 'Bearer owner' };
async function user() {
  const r = await fetch(auth + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
  const u = await r.json(); return { uid: u.localId, token: u.idToken };
}
async function call(u, data) {
  const r = await fetch(functions + 'accounts', { method: 'POST', headers: { 'content-type': 'application/json', ...(u ? { authorization: 'Bearer ' + u.token } : {}) }, body: JSON.stringify({ data: { op: 'mail', ...data } }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status }); return b.result;
}
const value = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : v instanceof Date ? { timestampValue: v.toISOString() } : { integerValue: String(v) };
async function put(path, data) { const r = await fetch(docs + '/' + path, { method: 'PATCH', headers, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, value(v)])) }) }); assert.equal(r.status, 200); }
async function get(path) { const r = await fetch(docs + '/' + path, { headers }); return r.status === 200 ? r.json() : null; }
async function outbox(to) {
  const r = await (await fetch(docs + '/mailOutbox?pageSize=300', { headers })).json();
  return (r.documents || []).map(d => Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, Object.values(v)[0]]))).filter(l => l.to === to).sort((a, b) => a.t - b.t);
}
const job = (now, env = {}) => promisify(execFile)(process.execPath, [fileURLToPath(new URL('../jobs/mail/run.mjs', import.meta.url)), '--project', project, '--now', String(now)], { env: { ...process.env, ...env } });

test('an address is confirmed by its code, welcomed once, and every letter can be stopped', async () => {
  const u = await user(), to = u.uid.toLowerCase() + '@example.test';
  await put('summaries/' + u.uid, { name: 'Herald Test Republic', reg: 'meridian', pop: 5, t: Date.now() });
  await assert.rejects(call(null, { step: 'status' }), e => e.status === 'UNAUTHENTICATED');
  await assert.rejects(call(u, { step: 'set', email: 'not an address' }), e => e.status === 'INVALID_ARGUMENT');
  await call(u, { step: 'set', email: to.toUpperCase() });
  assert.deepEqual((await call(u, { step: 'status' })).wait, true);
  await assert.rejects(call(u, { step: 'set', email: to }), e => e.status === 'RESOURCE_EXHAUSTED');   // a minute between codes
  const [seal] = await outbox(to); assert.match(seal.subject, /^\d{6} is your Edictum confirmation seal$/);
  assert.doesNotMatch(seal.html, /Herald Test Republic/);   // no words of the player's own to an address that may not be theirs
  const code = seal.subject.slice(0, 6), wrong = code === '000000' ? '111111' : '000000';
  await assert.rejects(call(u, { step: 'verify', code: wrong }), /not the code/);
  await assert.rejects(call(u, { step: 'prefs', p: { news: false } }), /Confirm your address/);
  await call(u, { step: 'verify', code });
  const st = await call(u, { step: 'status' });
  assert.equal(st.ok, true); assert.equal(st.email, to); assert.deepEqual(st.p, { msg: true, now: false, war: true, dip: true, news: true, away: true, fc: true });   // each letter right away: only when chosen
  const letters = await outbox(to); assert.equal(letters.length, 2); assert.match(letters[1].subject, /Welcome to the rolls, Herald Test Republic/);
  assert.equal((await call(u, { step: 'prefs', p: { news: false, bogus: true } })).p.news, false);
  const tok = (await get('mailAccounts/' + u.uid)).fields.tok.stringValue;
  assert.match(letters[1].html, new RegExp('/mail\\?t=' + tok));
  await assert.rejects(call(null, { step: 'unsub', t: 'nonsense-key-123' }), /no longer valid/);
  await call(null, { step: 'unsub', t: tok });
  assert.deepEqual((await call(u, { step: 'status' })).p, { msg: false, now: false, war: false, dip: false, news: false, away: false, fc: false });
  await call(u, { step: 'remove' });
  assert.equal((await call(u, { step: 'status' })).email, '');
  assert.equal(await get('mailTokens/' + tok), null);
});

test('a code goes only to a player with a nation', async () => {
  const u = await user(), to = u.uid.toLowerCase() + '@example.test';
  await assert.rejects(call(u, { step: 'set', email: to }), e => e.status === 'FAILED_PRECONDITION');
  assert.equal((await outbox(to)).length, 0);
});

/* "Sign in with email" through the Herald (functions/mail.js, signinMail): Firebase's own mailer never reached a Yahoo
   player (4 Dec 2026), so the link leaves from our own address */
async function signinMail(u, data) {
  const r = await fetch(functions + 'accounts', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data: { op: 'signinMail', ...data } }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status }); return b.result;
}
const linkIn = l => decodeURIComponent((String(l && l.text || '').match(/https?:\/\/\S*oobCode=\S+/) || [''])[0]);
test('the Herald sends a sign-in link to the address typed, back to the game, and paces it', async () => {
  const u = await user(), to = u.uid.toLowerCase() + '@example.test';
  await assert.rejects(signinMail(u, { email: 'not an address' }), e => e.status === 'INVALID_ARGUMENT');
  assert.deepEqual(await signinMail(u, { email: to.toUpperCase(), url: 'http://127.0.0.1:5000/', elk: '0123abcd' }), { ok: true });
  const [letter] = await outbox(to);
  assert.equal(letter.subject, 'Sign in to Edictum');
  assert.ok(linkIn(letter), 'the letter holds the sign-in link');
  assert.ok(letter.html.includes('oobCode='), 'and so does its button');
  assert.match(linkIn(letter), /continueUrl=http:\/\/127\.0\.0\.1:5000\/\?elk=0123abcd/, 'the link comes back to the game, with the tag of the nation to keep');
  // the Auth emulator knows the code as it knows the ones its own mailer sends (test/signin-e2e.mjs reads them there)
  const codes = (await (await fetch(auth + `/emulator/v1/projects/${project}/oobCodes`)).json()).oobCodes || [];
  assert.ok(codes.some(c => c.email === to && c.requestType === 'EMAIL_SIGNIN'));
  /* a second link within half a minute is left to Firebase's own mailer (the game falls back on anything but too many) */
  await assert.rejects(signinMail(u, { email: to }), e => e.status === 'FAILED_PRECONDITION' && /moment ago/.test(e.message));
  assert.equal((await outbox(to)).length, 1);
  // a page elsewhere cannot have the link sent back to itself
  const v = await user(), to2 = v.uid.toLowerCase() + '@example.test';
  await signinMail(v, { email: to2, url: 'https://evil.example/', elk: 'zz' });
  assert.match(linkIn((await outbox(to2))[0]), /continueUrl=https:\/\/edictumgame\.com\/(&|$)/);
});

/* a guest's recovery code by email (functions/mail.js, recoveryMail): only the code the account holds now */
async function recoveryMail(u, data) {
  const r = await fetch(functions + 'accounts', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data: { op: 'recoveryMail', ...data } }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status }); return b.result;
}
test('a guest can mail itself its current recovery code, and nothing else', async () => {
  const u = await user(), to = u.uid.toLowerCase() + '@example.test';
  const code = 'EDC-' + crypto.randomBytes(20).toString('hex').toUpperCase().match(/.{8}/g).join('-');   // as src/shim.js makes them
  const hash = crypto.createHash('sha256').update(code.replace(/-/g, '')).digest('hex');
  const lookup = await (await fetch(auth + `/identitytoolkit.googleapis.com/v1/projects/${project}/accounts:lookup`, { method: 'POST', headers, body: JSON.stringify({ localId: [u.uid] }) })).json();
  const generation = new Date(Number(lookup.users[0].createdAt)).toUTCString();   // the Admin SDK's metadata.creationTime
  await assert.rejects(recoveryMail(u, { email: to, code }), e => e.status === 'FAILED_PRECONDITION');   // no code issued yet
  await put('accountIdentity/' + u.uid, { generation, recoveryHash: hash, recoveryIssued: true });
  await assert.rejects(recoveryMail(u, { email: 'not an address', code }), e => e.status === 'INVALID_ARGUMENT');
  await assert.rejects(recoveryMail(u, { email: to, code: 'EDC-' + '0'.repeat(40) }), e => e.status === 'FAILED_PRECONDITION');   // not this account's code
  assert.equal((await outbox(to)).length, 0);
  assert.deepEqual(await recoveryMail(u, { email: to.toUpperCase(), code: code.toLowerCase() }), { ok: true });
  const [letter] = await outbox(to);
  assert.equal(letter.subject, 'Your Edictum recovery code');
  assert.ok(letter.html.includes(code) && letter.text.includes(code), 'the letter holds the code as the game shows it');
  assert.match(letter.text, /Recover with a code/);
  await assert.rejects(recoveryMail(u, { email: to, code }), e => e.status === 'RESOURCE_EXHAUSTED');   // a minute between letters
  assert.equal((await outbox(to)).length, 1);
  assert.equal(await get('mailAccounts/' + u.uid), null, 'the address is not kept with the account');
  // a code from an older sign-in of the account (another generation) is not its current one
  await put('accountIdentity/' + u.uid, { generation: 'Thu, 01 Jan 2026 00:00:00 GMT', recoveryHash: hash, recoveryIssued: true });
  await assert.rejects(recoveryMail(u, { email: 'other.' + to, code }), e => e.status === 'FAILED_PRECONDITION');
});

test('the hourly job sends one digest of unseen pings, then waits; and one away reminder', async () => {
  const u = await user(), to = u.uid.toLowerCase() + '@example.test', now = Date.now(), seen = now - 5 * 86400000;
  await put('summaries/' + u.uid, { name: 'Courier Land', reg: 'meridian', pop: 5, t: seen });
  await call(u, { step: 'set', email: to });
  await call(u, { step: 'verify', code: (await outbox(to))[0].subject.slice(0, 6) });
  await call(u, { step: 'prefs', p: { dip: false } });
  const ping = (k, nm, t) => fetch(docs + '/mailQ', { method: 'POST', headers, body: JSON.stringify({ fields: { to: value(u.uid), by: value('someone'), k: value(k), nm: value(nm), t: value(new Date(t)) } }) });
  await ping('war', 'Ravenmark', now - 3600000); await ping('msg', 'Ravenmark', now - 1800000); await ping('msg', 'Ravenmark', now - 1700000);
  await ping('trade', 'Quietvale', now - 3600000);          // diplomacy is off
  await ping('msg', 'Oldnews', seen - 1000);               // before their last visit: already seen
  await job(now);
  // the handled pings, but letters, are kept an hour by hour for the admin portal's Live feed (functions/feed.js)
  const hour = new Date(Math.floor(now / 3600000) * 3600000).toISOString().slice(0, 13);
  const log = await (await fetch(docs + '/feedLog/' + hour, { headers })).json();
  const kinds = (log.fields.items.arrayValue.values || []).map(v => v.mapValue.fields.k.stringValue);
  assert.ok(kinds.includes('war') && kinds.includes('trade') && !kinds.includes('msg'), 'kept for the feed: ' + kinds.join());
  const after = await outbox(to), digest = after.find(l => /dispatches/i.test(l.subject)), away = after.find(l => /awaits its/.test(l.subject));
  assert.ok(digest, 'a digest was sent'); assert.match(digest.subject, /^Urgent dispatches for Courier Land/);
  assert.match(digest.html, /Ravenmark<\/b> declared war/); assert.match(digest.html, /Ravenmark<\/b> has written to you\. <span[^>]*>\(2 times\)/);
  assert.doesNotMatch(digest.html, /Quietvale|Oldnews/);
  assert.ok(away, 'an away reminder was sent'); assert.match(away.html, /5 days/);
  await ping('msg', 'Ravenmark', now + 60000);
  await job(now + 120000);                                 // within six hours: the ping waits, no second reminder
  assert.equal((await outbox(to)).length, after.length);
  await job(now + 7 * 3600000);
  const last = (await outbox(to)).at(-1); assert.match(last.subject, /^Dispatches await Courier Land/);
});

test('a run the mail service stops part of the way sends nothing twice, and the next run sends the rest', async () => {
  const now = Date.now(), people = [];
  for (const name of ['Firstport', 'Secondmere']) {
    const u = await user(), to = u.uid.toLowerCase() + '@example.test';
    await put('summaries/' + u.uid, { name, reg: 'meridian', pop: 5, t: now - 3600000 });
    await call(u, { step: 'set', email: to });
    await call(u, { step: 'verify', code: (await outbox(to))[0].subject.slice(0, 6) });
    await fetch(docs + '/mailQ', { method: 'POST', headers, body: JSON.stringify({ fields: { to: value(u.uid), by: value('someone'), k: value('msg'), nm: value('Ravenmark'), t: value(new Date(now - 600000)) } }) });
    people.push({ u, to, before: (await outbox(to)).length });
  }
  /* news published since the last full run */
  await put('mailState/news', { at: now - 60000 });
  await put('devnews/mail-test-post', { pub: true, t: new Date(now - 30000), ti: 'A post worth a letter', ex: 'Short and sweet.' });
  const sent = async () => (await Promise.all(people.map(p => outbox(p.to)))).map((l, i) => l.slice(people[i].before));
  /* the service takes the first letter, then refuses: the run stops and fails */
  await assert.rejects(job(now, { MAIL_TEST_CHUNK: '1', MAIL_TEST_FAIL_CHUNK: '1' }));
  const first = (await sent()).flat();
  assert.equal(first.length, 1, 'one letter went: ' + first.map(l => l.subject).join(' | '));
  assert.equal(Number((await get('mailState/news')).fields.at.integerValue), now - 60000, 'the news is not marked sent');
  /* the next run sends the rest: each person one digest and one news letter in all */
  await job(now + 60000, { MAIL_TEST_CHUNK: '1' });
  for (const letters of await sent()) {
    assert.equal(letters.filter(l => /dispatches/i.test(l.subject)).length, 1, 'one digest: ' + letters.map(l => l.subject).join(' | '));
    assert.equal(letters.filter(l => /A post worth a letter/.test(l.html)).length, 1, 'and the news once');
  }
  assert.equal(Number((await get('mailState/news')).fields.at.integerValue), now + 60000, 'now the news is marked sent');
  /* and a third run sends nothing more */
  const total = (await sent()).flat().length;
  await job(now + 120000);
  assert.equal((await sent()).flat().length, total);
});

test('an entrant still short of its share of scoring hears once when judging opens and once on its last day', async () => {
  process.env.EDICTUM_FC_LAST = '';   // the monthly competition ended with November 2026: keep it running for this test
  const M = '2032-03', open = Date.UTC(2032, 2, 19), close = Date.UTC(2032, 2, 24);
  const u = await user(), to = u.uid.toLowerCase() + '@example.test', other = await user(), to2 = other.uid.toLowerCase() + '@example.test';
  for (const [x, addr, name] of [[u, to, 'Bannerholm'], [other, to2, 'Quietmere']]) {
    await put('summaries/' + x.uid, { name, reg: 'meridian', pop: 5, t: open });
    await call(x, { step: 'set', email: addr });
    await call(x, { step: 'verify', code: (await outbox(addr))[0].subject.slice(0, 6) });
  }
  await call(other, { step: 'prefs', p: { fc: false } });
  await put('flagc/' + M, { n: 3, st: 'open' });
  await put(`flagc/${M}/mine/${u.uid}`, { e: 'entryofbannerholm00' }); await put(`flagc/${M}/mine/${other.uid}`, { e: 'entryofquietflag000' });
  const votes = async (x, k) => { const r = await fetch(`${docs}/flagc/${M}/votes/${x.uid}`, { method: 'PATCH', headers, body: JSON.stringify({ fields: { v: { mapValue: { fields: Object.fromEntries(Array.from({ length: k }, (_, i) => ['e' + i, { stringValue: '33333' }])) } } } }) }); assert.equal(r.status, 200); };
  await votes(u, 1);   // three flags: each entrant scores the two others, and Bannerholm has scored one
  const fcMail = async addr => (await outbox(addr)).filter(l => /your flag/i.test(l.subject));   // the fake clock also brings away reminders
  const before = (await fcMail(to)).length;
  await job(open - 3600000);                 // entries still open: nothing
  assert.equal((await fcMail(to)).length, before);
  await job(open + 3600000);
  let mine = (await fcMail(to)).slice(before);
  assert.equal(mine.length, 1, 'one letter when judging opens'); assert.equal(mine[0].subject, 'Judging is open: your flag needs you to score one more flag');
  assert.match(mine[0].html, /#flagcomp/);
  assert.equal((await outbox(to2)).filter(l => /your flag/i.test(l.subject)).length, 0, 'not to one who switched these letters off');
  await job(open + 7200000);
  assert.equal((await fcMail(to)).length, before + 1, 'and not again in the same stage');
  await job(close - 6 * 3600000);
  mine = (await fcMail(to)).slice(before);
  assert.equal(mine.length, 2); assert.equal(mine[1].subject, 'Last day: score one more flag to keep your flag in');
  await job(close - 3600000);
  assert.equal((await fcMail(to)).length, before + 2, 'the last day is told once');
  /* one who has scored enough hears nothing */
  const done = await user(), to3 = done.uid.toLowerCase() + '@example.test';
  await put('summaries/' + done.uid, { name: 'Dutyland', reg: 'meridian', pop: 5, t: open });
  await call(done, { step: 'set', email: to3 }); await call(done, { step: 'verify', code: (await outbox(to3))[0].subject.slice(0, 6) });
  await put(`flagc/${M}/mine/${done.uid}`, { e: 'entryofdutyland0000' }); await votes(done, 2);
  await job(close - 1800000);
  assert.equal((await outbox(to3)).filter(l => /your flag/i.test(l.subject)).length, 0);
});
