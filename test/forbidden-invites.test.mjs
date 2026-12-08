// The Forbidden Reach's guest list (functions/forbidden.js, docs/forbidden-reach.md, part 0 PR 1): an admin invites an
// existing nation by name from the admin portal and can take the invitation back. The invitation is frInvites/{uid},
// which only the server reads, and the claim fri on the account, merged with its other claims. Nobody else may invite.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const project = process.env.GCLOUD_PROJECT || 'demo-edictum';
const auth = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const docs = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${project}/databases/(default)/documents`;
const functions = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${project}/europe-west1/`;
const headers = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });

/* the account's claims as its next token carries them (the game asks for a fresh token on every load) */
async function fresh(u) {
  const r = await fetch(auth + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  u.token = (await r.json()).id_token;
  return JSON.parse(Buffer.from(u.token.split('.')[1], 'base64url'));
}
async function user(claims = null) {
  const u = await (await post(auth + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken };
  if (claims) {
    assert.equal((await post(`${auth}/identitytoolkit.googleapis.com/v1/projects/${project}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, headers)).status, 200);
    await fresh(me);
  }
  return me;
}
async function call(u, data, name = 'adminConsole') {
  const r = await fetch(functions + name, { method: 'POST', headers: { 'content-type': 'application/json', ...(u ? { authorization: 'Bearer ' + u.token } : {}) }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, details: b.error.details }); return b.result;
}
const value = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : v instanceof Date ? { timestampValue: v.toISOString() }
  : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x)])) } } : { integerValue: String(v) };
async function put(path, data) { const r = await fetch(docs + '/' + path, { method: 'PATCH', headers, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, value(v)])) }) }); assert.equal(r.status, 200); }
async function get(path) { const r = await fetch(docs + '/' + path, { headers }); return r.status === 200 ? r.json() : null; }
async function del(path) { assert.equal((await fetch(docs + '/' + path, { method: 'DELETE', headers })).status, 200); }
async function seed(uid, name, reg = 'greywater') {
  await put('nations/' + uid, { name, reg, pop: 5, army: 2, rev: 3, ts: new Date(), j: JSON.stringify({ name, reg, pop: 5 }) });
  await put('summaries/' + uid, { name, reg, pop: 5, t: Date.now() });
}
async function audits(uid) {
  const r = await post(docs + ':runQuery', { structuredQuery: { from: [{ collectionId: 'adminAudit' }], where: { fieldFilter: { field: { fieldPath: 'target' }, op: 'EQUAL', value: { stringValue: uid } } } } }, headers);
  return (await r.json()).filter(x => x.document).map(x => x.document.fields.action.stringValue);
}
const rejects = (p, status, code) => assert.rejects(p, e => e.status === status && (!code || e.details?.code === code));
const tag = () => Math.random().toString(36).slice(2, 8);

test('an admin invites a nation by name and takes it back: the claim joins the others, the list and the audit log follow', async () => {
  const a = await user({ admin: true }), p = await user({ dc: '4242', dcn: 'Ruler' }), name = 'Reach Testland ' + tag();
  await seed(p.uid, name);
  const r = await call(a, { op: 'frInvite', name });
  assert.equal(r.uid, p.uid);
  assert.equal(r.name, name);
  const doc = await get('frInvites/' + p.uid);
  assert.ok(doc, 'the guest list has it');
  assert.equal(doc.fields.by.stringValue, a.uid);
  assert.equal(doc.fields.reg.stringValue, 'greywater');
  let c = await fresh(p);
  assert.equal(c.fri, true, 'the player’s next token carries the invitation');
  assert.equal(c.dc, '4242', 'and keeps the Discord link it had');
  const list = await call(a, { op: 'frList' });
  assert.ok(list.cap >= 30);
  const row = list.rows.find(x => x.uid === p.uid);
  assert.ok(row && row.name === name && row.reg === 'greywater' && !row.gone, 'the portal lists it');
  // asked twice, it is invited once
  assert.equal((await call(a, { op: 'frInvite', uid: p.uid })).already, true);
  assert.equal((await call(a, { op: 'frList' })).rows.filter(x => x.uid === p.uid).length, 1);
  // and taken back
  assert.equal((await call(a, { op: 'frUninvite', uid: p.uid })).invited, false);
  assert.equal(await get('frInvites/' + p.uid), null);
  c = await fresh(p);
  assert.equal(c.fri, undefined, 'the claim is gone');
  assert.equal(c.dc, '4242', 'the other claims stay');
  assert.deepEqual((await audits(p.uid)).sort(), ['fr_invited', 'fr_uninvited']);
});

test('names are matched as players see them, and a name two nations share must be chosen from the search', async () => {
  const a = await user({ admin: true }), p = await user(), q = await user(), r = await user(), t = tag();
  await seed(p.uid, 'Ünderhill ' + t);
  assert.equal((await call(a, { op: 'frInvite', name: 'Ünderhill ' + t })).uid, p.uid, 'as typed');
  await seed(q.uid, 'Twinland ' + t);
  await seed(r.uid, 'Twinland ' + t, 'terra');
  await rejects(call(a, { op: 'frInvite', name: 'Twinland ' + t }), 'FAILED_PRECONDITION', 'fr_many');
  await rejects(call(a, { op: 'frInvite', name: 'Nowhere At All ' + t }), 'NOT_FOUND', 'fr_none');
  await rejects(call(a, { op: 'frInvite', name: '   ' }), 'INVALID_ARGUMENT');
  assert.equal((await call(a, { op: 'frInvite', uid: r.uid })).uid, r.uid, 'chosen from the list');
  await call(a, { op: 'frUninvite', uid: p.uid });
  await call(a, { op: 'frUninvite', uid: r.uid });
});

test('only an admin may invite: players, moderators and ambassadors are refused, and invite nobody', async () => {
  const p = await user(), mod = await user({ mod: true }), amb = await user({ amb: true }), them = await user(), name = 'Unasked ' + tag();
  await seed(them.uid, name);
  for (const who of [p, mod, amb]) {
    await rejects(call(who, { op: 'frInvite', uid: them.uid }), 'PERMISSION_DENIED');
    await rejects(call(who, { op: 'frList' }), 'PERMISSION_DENIED');
    await rejects(call(who, { op: 'frUninvite', uid: them.uid }), 'PERMISSION_DENIED');
  }
  await rejects(call(null, { op: 'frInvite', uid: them.uid }), 'UNAUTHENTICATED');
  assert.equal(await get('frInvites/' + them.uid), null);
  assert.equal((await fresh(them)).fri, undefined);
});

test('a player with no nation, a banned player and a test account are not invited', async () => {
  const a = await user({ admin: true }), none = await user(), bad = await user(), test = await user({ frt: 'someone' });
  await rejects(call(a, { op: 'frInvite', uid: none.uid }), 'FAILED_PRECONDITION', 'fr_no_nation');
  await seed(bad.uid, 'Banned Land ' + tag());
  await put('bans/' + bad.uid, { note: 'Cheating', name: 'Banned Land', t: Date.now(), by: a.uid });
  await rejects(call(a, { op: 'frInvite', uid: bad.uid }), 'FAILED_PRECONDITION', 'fr_banned');
  await seed(test.uid, 'Test Double ' + tag(), 'greywater');
  await rejects(call(a, { op: 'frInvite', uid: test.uid }), 'FAILED_PRECONDITION', 'fr_test');
  for (const u of [none, bad, test]) assert.equal(await get('frInvites/' + u.uid), null);
});

test('closing the account takes its invitation with it', async () => {
  const a = await user({ admin: true }), p = await user(), name = 'Short Visit ' + tag();
  await seed(p.uid, name);
  await call(a, { op: 'frInvite', uid: p.uid });
  assert.ok(await get('frInvites/' + p.uid));
  // the player's browser deletes the nation first (src/shim.js), then asks the server to end the account
  await del('nations/' + p.uid);
  await del('summaries/' + p.uid);
  await fresh(p);
  await call(p, { op: 'close' }, 'accounts');
  assert.equal(await get('frInvites/' + p.uid), null);
});
