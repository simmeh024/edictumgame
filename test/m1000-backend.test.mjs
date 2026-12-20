// The 1,000-nation gift's two server steps against the emulators (2026-12-20): the week of the Chancery Club (shop step
// m1000club) and the line in the time capsule (shop step m1000line), both only for the first 1,000 nations, counted by
// the server from each nation's own first save; the capsule's lines readable by their writer and staff, by no one else
// until the capsule opens at 10,000 nations. Unit checks of the count, the tick and the word filter are in
// test/milestone-1000-plus.test.mjs.
//   npm run test:shop-backend
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
const FS = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), DAY = 864e5;

async function sign(method, data) { const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) }); const b = await r.json(); return { uid: b.localId, token: b.idToken }; }
async function player(reg = 'meridian') {
  const p = await sign('signUp', {}), name = 'N' + p.uid.slice(0, 6);
  await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify({ reg, name, pop: 10, s: {} }), reg, name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  return { ...p, name };
}
async function call(p, data) { const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/accounts`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data: { op: 'shop', ...data } }) }); const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status }); return b.result; }
const rejects = (pr, code, re) => assert.rejects(pr, e => { assert.equal(e.code || e.status, code, e.message); if (re) assert.match(e.message, re); return true; });
/* a document as a signed-in player reads it through the rules (the REST API of the emulator) */
const readAs = async (p, path) => (await fetch(`http://${FS}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { headers: { authorization: 'Bearer ' + p.token } })).status;

/* nations to count: a summary each, founded at f */
const seeded = [];
async function seed(n, f) {
  for (let i = 0; i < n; i += 400) {
    const b = db.batch();
    for (let k = i; k < Math.min(n, i + 400); k++) { const id = 'm1k-' + crypto.randomBytes(9).toString('hex'); seeded.push(id); b.set(db.doc('summaries/' + id), { f, name: 'Seed', reg: 'meridian' }); }
    await b.commit();
  }
}

let first, second;
before(async () => {
  await db.doc('authConfig/paddle').set({ env: 'sandbox', apiKey: 'pdl_sdbx_apikey_test', webhookSecret: 'x', clientToken: 'test_clienttoken', prices: {}, api: 'http://127.0.0.1:9' }, { merge: true });
  first = await player();
});
after(async () => {
  await db.doc('authConfig/paddle').delete();
  for (let i = 0; i < seeded.length; i += 400) { const b = db.batch(); for (const id of seeded.slice(i, i + 400)) b.delete(db.doc('summaries/' + id)); await b.commit(); }
});

test('before Edictum has 1,000 nations: no Club week and no line', async () => {
  const n = (await db.collection('summaries').count().get()).data().count;
  assert.ok(n < 1000, 'the emulator starts with fewer than 1,000 nations: ' + n);
  await rejects(call(first, { step: 'm1000club' }), 'm1000_not_eligible', /first 1,000 nations/);
  await rejects(call(first, { step: 'm1000line', t: 'Hello from the start.' }), 'm1000_not_eligible');
  assert.equal((await db.doc('shopPrize/' + first.uid).get()).exists, false);
  assert.equal((await db.doc('capsule/' + first.uid).get()).exists, false);
});

test('one of the first thousand: a Club week once, however often asked, and one line sealed', async () => {
  /* a thousand nations founded a day after this one: it is among the first */
  await seed(1000, Date.now() + DAY);
  const r = await Promise.all([call(first, { step: 'm1000club' }), call(first, { step: 'm1000club' })]);
  assert.equal(r[0].at, r[1].at, 'one week, however often asked');
  assert.ok(r[0].vip && r[0].vip.until >= r[0].at + 7 * DAY - 60e3, 'a week of membership: ' + JSON.stringify(r[0].vip));
  assert.equal((await db.doc('shopPrize/' + first.uid).get()).get('d7.m1000'), r[0].at);
  assert.ok((await db.doc('shop/' + first.uid).get()).get('vip.until') >= r[0].at + 7 * DAY - 60e3, 'the membership the game reads');

  /* the line: refused when rude or a link, sealed once, then the first one is what comes back */
  await rejects(call(first, { step: 'm1000line', t: 'What the fuck' }), 'm1000_line', /other words/);
  await rejects(call(first, { step: 'm1000line', t: 'visit www.example.com' }), 'm1000_line', /links/);
  assert.deepEqual(await call(first, { step: 'm1000line' }), { ok: true, t: '', at: 0 }, 'nothing sealed yet');
  const a = await call(first, { step: 'm1000line', t: '  Greetings to the ten thousand\nfrom the first.  ' });
  assert.equal(a.t, 'Greetings to the ten thousand from the first.');
  const b = await call(first, { step: 'm1000line', t: 'A second thought.' });
  assert.equal(b.t, a.t, 'sealed: a second line changes nothing'); assert.equal(b.at, a.at);
  const doc = (await db.doc('capsule/' + first.uid).get()).data();
  assert.equal(doc.t, a.t); assert.equal(doc.nm, first.name); assert.equal(doc.reg, 'meridian'); assert.ok(doc.born > 0);
});

test('the capsule’s lines: the writer reads their own, nobody else, and nobody writes one but the server', async () => {
  second = await player();
  assert.equal(await readAs(first, 'capsule/' + first.uid), 200, 'the writer reads it back');
  assert.equal(await readAs(second, 'capsule/' + first.uid), 403, 'another nation does not');
  const w = await fetch(`http://${FS}/v1/projects/${PROJECT}/databases/(default)/documents/capsule/${second.uid}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + second.token, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { t: { stringValue: 'Forged' } } }) });
  assert.equal(w.status, 403, 'no line written but by the server');
});

test('the 1,001st nation: no Club week and no line; the first keeps theirs', async () => {
  /* a thousand and one founded long ago: the nation founded now is past the first thousand */
  await seed(1001, 1);
  await rejects(call(second, { step: 'm1000club' }), 'm1000_not_eligible');
  await rejects(call(second, { step: 'm1000line', t: 'Too late?' }), 'm1000_not_eligible');
  assert.ok((await call(first, { step: 'm1000club' })).at > 0, 'the week already given is given again, not refused');
  assert.ok((await call(first, { step: 'm1000line' })).t, 'and the line is still there');
});

test('once the capsule is opened, it takes no more lines', async () => {
  const third = await player();
  await db.doc('home/milestones').set({ n10000: { at: Date.now(), n: 10000 } }, { merge: true });
  try {
    await rejects(call(third, { step: 'm1000line', t: 'Hello.' }), 'm1000_open');
  } finally { await db.doc('home/milestones').delete(); }
});
