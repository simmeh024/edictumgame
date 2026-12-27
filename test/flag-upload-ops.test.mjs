// Flag Studio uploads on the server (functions/flagup.js), against the emulators: a player uploads a picture (civic op
// fuUp), everyone can fetch it at once from /fu/<id> (the paddle function), and an admin or a moderator lists the
// uploads with their counts, marks them seen, and removes one, which then serves nowhere and cannot be uploaded again.
//   npm run test:flagup                                                          docs/flag-uploads.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth();

async function sign(method, data) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken };
}
/* a player with a sign-in (or a guest), with a nation unless nation: false; or a member of staff (claims) */
async function player(name, { linked = true, nation = true, claims = null } = {}) {
  let p;
  if (linked) {
    const email = `fu-${crypto.randomUUID()}@example.test`, password = 'test-only-password', u = await auth.createUser({ email, password, emailVerified: true });
    if (claims) await auth.setCustomUserClaims(u.uid, claims);
    p = await sign('signInWithPassword', { email, password });
  } else p = await sign('signUp', {});
  if (nation) await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify({ reg: 'meridian', name, pop: 10 }), reg: 'meridian', name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  return { ...p, name };
}
async function call(fn, p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status }); return b.result;
}
const civic = (p, data) => call('civic', p, data), admin = (p, data) => call('adminConsole', p, data);
const rejects = (p, code) => assert.rejects(p, e => e.code === code || e.status === code, code);
const serve = (id, headers = {}) => fetch(`http://${FN}/${PROJECT}/europe-west1/paddle/fu/${id}`, { headers });

/* the server checks a picture's first bytes, not its pixels (the game drew them), so each test picture is a PNG
   signature and header with a byte of its own after it */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
let serial = 0;
const picture = () => { const b = Buffer.concat([PNG, Buffer.from(`edictum-${process.pid}-${++serial}-${Math.random()}`)]); return { buf: b, pic: { d: 'data:image/png;base64,' + b.toString('base64'), w: 600, h: 400 } }; };
const unpace = uid => db.doc('fuPace/' + uid).set({ p: [] });

test('an upload is kept, served to anyone at once, and the same picture again is the same upload', async () => {
  const A = await player('Uploadia'), { buf, pic } = picture();
  const r = await civic(A, { op: 'fuUp', pic });
  assert.match(r.id, /^[A-Za-z0-9]{20}$/); assert.deepEqual([r.k, r.w, r.h, r.again], ['png', 600, 400, undefined]);
  const up = (await db.doc('flagUp/' + r.id).get()).data();
  assert.deepEqual([up.a, up.nm, up.reg, up.k, up.st, up.sz, up.g], [A.uid, 'Uploadia', 'meridian', 'png', 'new', buf.length, undefined]);
  assert.deepEqual(Buffer.from((await db.doc('flagImg/' + r.id).get()).get('d')), buf, 'kept byte for byte');

  const res = await serve(r.id);
  assert.equal(res.status, 200); assert.equal(res.headers.get('content-type'), 'image/png');
  assert.match(res.headers.get('content-security-policy'), /sandbox/); assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.match(res.headers.get('cache-control'), /max-age=3600/);
  assert.deepEqual(Buffer.from(await res.arrayBuffer()), buf);
  const known = await serve(r.id, { 'if-none-match': `"${r.id}"` });
  assert.equal(known.status, 304, 'asked again with its ETag');
  assert.match(res.headers.get('cache-control'), /stale-while-revalidate=\d+/);
  assert.equal(known.headers.get('cache-control'), res.headers.get('cache-control'), 'kept for as long again');
  assert.equal((await serve('A'.repeat(20))).status, 404);

  const again = await civic(A, { op: 'fuUp', pic });
  assert.equal(again.id, r.id); assert.equal(again.again, true);
});

test('a picture that is not a PNG, JPEG or WebP, a player without a nation, and too many uploads are refused', async () => {
  const A = await player('Strictland'), X = await player('Oddland'), G = await player('Guestland', { linked: false }), N = await player('Nobody', { nation: false });
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>').toString('base64');
  await rejects(civic(X, { op: 'fuUp', pic: { d: 'data:image/svg+xml;base64,' + svg, w: 10, h: 10 } }), 'fu_pic');
  await rejects(civic(X, { op: 'fuUp', pic: { d: 'data:image/png;base64,' + svg, w: 10, h: 10 } }), 'fu_pic');
  await rejects(civic(X, { op: 'fuUp', pic: { ...picture().pic, w: 0 } }), 'fu_pic');
  await rejects(civic(X, { op: 'fuUp' }), 'fu_pic');
  /* four tries in a row, then one each 15 seconds (functions/civic.js, pace), even when they are refused */
  await rejects(civic(X, { op: 'fuUp', pic: picture().pic }), 'paced');
  await rejects(civic(N, { op: 'fuUp', pic: picture().pic }), 'nation_required');

  await civic(A, { op: 'fuUp', pic: picture().pic });
  await rejects(civic(A, { op: 'fuUp', pic: picture().pic }), 'fu_paced');
  const now = Date.now(), hour = 3600e3;
  await db.doc('fuPace/' + A.uid).set({ p: Array.from({ length: 12 }, (_, i) => now - hour * (13 - i)) });
  await rejects(civic(A, { op: 'fuUp', pic: picture().pic }), 'fu_day');

  const g = await civic(G, { op: 'fuUp', pic: picture().pic });
  assert.equal((await db.doc('flagUp/' + g.id).get()).get('g'), true, 'a guest\'s upload is marked so');
  await db.doc('fuPace/' + G.uid).set({ p: Array.from({ length: 4 }, (_, i) => now - hour * (5 - i)) });
  await rejects(civic(G, { op: 'fuUp', pic: picture().pic }), 'fu_day');
});

test('admins and moderators list the uploads with their counts, mark them seen, and remove one for good', async () => {
  const A = await player('Seenland'), B = await player('Otherland'), Z = await player('Plainland');
  const boss = await player('Admin', { claims: { admin: true } }), mod = await player('Moderator', { claims: { mod: true } });
  const one = picture(), two = picture(), three = picture();
  const u1 = await civic(A, { op: 'fuUp', pic: one.pic }); await unpace(A.uid);
  const u2 = await civic(A, { op: 'fuUp', pic: two.pic });
  const u3 = await civic(B, { op: 'fuUp', pic: three.pic });

  await rejects(admin(Z, { op: 'flagUps' }), 'PERMISSION_DENIED');
  await rejects(admin(Z, { op: 'flagUp', action: 'seen', id: u1.id }), 'PERMISSION_DENIED');
  let L = await admin(mod, { op: 'flagUps' });
  assert.equal(L.f, 'new'); assert(L.n.new >= 3, JSON.stringify(L.n));
  const ids = L.rows.map(r => r.id);
  for (const u of [u1, u2, u3]) assert(ids.includes(u.id), 'a moderator sees every new upload');
  assert(ids.indexOf(u3.id) < ids.indexOf(u1.id), 'newest first');
  const row = L.rows.find(r => r.id === u1.id);
  assert.deepEqual([row.nm, row.a, row.w, row.h, row.k, row.st], ['Seenland', A.uid, 600, 400, 'png', 'new']);
  assert.equal('hs' in row, false, 'the hash stays on the server');
  const before = L.n;

  /* seen, and back to new */
  const s = await admin(mod, { op: 'flagUp', action: 'seen', id: u1.id });
  assert.equal(s.st, 'seen'); assert.equal(s.sb, mod.uid);
  L = await admin(boss, { op: 'flagUps', f: 'seen' });
  assert(L.rows.some(r => r.id === u1.id && r.sb === mod.uid)); assert.equal(L.n.new, before.new - 1); assert.equal(L.n.seen, before.seen + 1);
  assert(!(await admin(boss, { op: 'flagUps' })).rows.some(r => r.id === u1.id), 'a seen one leaves the New list');
  await admin(boss, { op: 'flagUp', action: 'new', id: u1.id });
  assert.equal((await db.doc('flagUp/' + u1.id).get()).get('sb'), undefined);

  /* remove: the picture is gone at once, the record stays with who and why, and the audit log says so */
  const rm = await admin(mod, { op: 'flagUp', action: 'remove', id: u2.id, why: 'Someone else\'s artwork' });
  assert.equal(rm.st, 'gone');
  assert.equal((await db.doc('flagImg/' + u2.id).get()).exists, false);
  const rec = (await db.doc('flagUp/' + u2.id).get()).data();
  assert.deepEqual([rec.st, rec.gby, rec.why], ['gone', mod.uid, 'Someone else\'s artwork']);
  assert.equal((await serve(u2.id)).status, 404, 'no longer served');
  assert.equal((await serve(u2.id, { 'if-none-match': `"${u2.id}"` })).status, 404, 'not even to a browser that had it');
  const audit = await db.collection('adminAudit').where('upload', '==', u2.id).get();
  assert.equal(audit.size, 1); assert.deepEqual([audit.docs[0].get('action'), audit.docs[0].get('actor'), audit.docs[0].get('target')], ['flag_upload_remove', mod.uid, A.uid]);
  assert.equal((await admin(boss, { op: 'flagUp', action: 'remove', id: u2.id })).again, true, 'removing twice is harmless');
  await rejects(admin(boss, { op: 'flagUp', action: 'seen', id: u2.id }), 'FAILED_PRECONDITION');
  assert((await admin(boss, { op: 'flagUps', f: 'gone' })).rows.some(r => r.id === u2.id && r.why === 'Someone else\'s artwork' && r.gby === mod.uid));

  /* the same picture cannot come back, from its uploader or anyone else */
  await unpace(A.uid);
  await rejects(civic(A, { op: 'fuUp', pic: two.pic }), 'fu_removed');
  await rejects(civic(B, { op: 'fuUp', pic: two.pic }), 'fu_removed');

  /* every new one at once, up to the newest the page showed */
  const all = await admin(mod, { op: 'flagUp', action: 'allSeen', upTo: Date.now() });
  assert(all.n >= 2, JSON.stringify(all));
  assert.equal((await admin(mod, { op: 'flagUps' })).n.new, 0);
  assert.equal((await db.doc('flagUp/' + u3.id).get()).get('st'), 'seen');
  assert.equal((await db.collection('adminAudit').where('action', '==', 'flag_upload_seen_all').where('actor', '==', mod.uid).get()).size, 1);
  await rejects(admin(mod, { op: 'flagUp', action: 'remove', id: 'nope' }), 'INVALID_ARGUMENT');
  await rejects(admin(mod, { op: 'flagUp', action: 'shout', id: u3.id }), 'INVALID_ARGUMENT');
});

test('a nation an admin removes takes its uploads with it, and they cannot come back on another account', async () => {
  const A = await player('Gonia'), B = await player('Newia'), boss = await player('Admin two', { claims: { admin: true } }), { pic } = picture();
  const u = await civic(A, { op: 'fuUp', pic });
  await admin(boss, { op: 'moderate', action: 'remove', target: A.uid, reason: 'Offensive flag' });
  const rec = (await db.doc('flagUp/' + u.id).get()).data();
  assert.deepEqual([rec.st, rec.gby, rec.why], ['gone', boss.uid, 'Offensive flag']);
  assert.equal((await db.doc('flagImg/' + u.id).get()).exists, false);
  await rejects(civic(B, { op: 'fuUp', pic }), 'fu_removed');
});
