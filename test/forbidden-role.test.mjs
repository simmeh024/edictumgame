// The Forbidden Reach role (functions/forbidden.js, docs/forbidden-reach.md, part 0 PR 1): an admin gives it to a
// registered player on the player's page in the portal, and takes it away there or from the holders' list. The role is the
// claim fr on the account, merged with its other claims, and frRole/{uid} {t, name}, which the holder's game listens to.
// Nobody else may give it. Since PR 3 the role has a copy, frRole/{uid} {t, name} in the Forbidden Reach's own database
// (forbidden), which that database's rules look for (test/forbidden-db-rules.test.mjs): written with the role, taken away
// first when it goes, mended when the role is given again, and brought up to date whenever the portal lists the holders.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const project = process.env.GCLOUD_PROJECT || 'demo-edictum';
const auth = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const docs = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${project}/databases/(default)/documents`;
const reach = docs.replace('/databases/(default)/', '/databases/forbidden/');
const functions = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${project}/europe-west1/`;
const headers = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });

/* the account's claims as its next token carries them (the game asks for a fresh token on every load) */
async function fresh(u) {
  const r = await fetch(auth + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  u.token = (await r.json()).id_token;
  return JSON.parse(Buffer.from(u.token.split('.')[1], 'base64url'));
}
async function setClaims(uid, claims) {
  assert.equal((await post(`${auth}/identitytoolkit.googleapis.com/v1/projects/${project}/accounts:update`, { localId: uid, customAttributes: JSON.stringify(claims) }, headers)).status, 200);
}
async function user(claims = null) {
  const u = await (await post(auth + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken };
  if (claims) { await setClaims(me.uid, claims); await fresh(me); }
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
/* the holder's copy of the role in the Forbidden Reach's database */
async function copy(uid) { const r = await fetch(reach + '/frRole/' + uid, { headers }); return r.status === 200 ? r.json() : null; }
async function putCopy(uid, data) { const r = await fetch(reach + '/frRole/' + uid, { method: 'PATCH', headers, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, value(v)])) }) }); assert.equal(r.status, 200); }
async function delCopy(uid) { assert.equal((await fetch(reach + '/frRole/' + uid, { method: 'DELETE', headers })).status, 200); }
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

test('an admin gives a registered player the role and takes it away: the claim joins the others, the record, the list and the audit log follow', async () => {
  const a = await user({ admin: true }), p = await user({ dc: '4242', dcn: 'Ruler' }), name = 'Reach Testland ' + tag();
  await seed(p.uid, name);
  assert.equal((await call(a, { op: 'player', uid: p.uid })).account.fr, false, 'the player page shows the role off');
  const t0 = Date.now(), r = await call(a, { op: 'setFr', uid: p.uid, on: true });
  assert.deepEqual(r, { uid: p.uid, name, fr: true });
  const doc = await get('frRole/' + p.uid);
  assert.ok(doc, 'the holder has a record');
  assert.equal(doc.fields.name.stringValue, name);
  assert.ok(Number(doc.fields.t.integerValue) >= t0, 'dated now: the Ministry’s letter takes its date');
  assert.equal(doc.fields.ok, undefined, 'not yet read');
  let cp = await copy(p.uid);
  assert.ok(cp, 'and a copy in the Forbidden Reach’s database');
  assert.deepEqual(Object.keys(cp.fields).sort(), ['name', 't']);
  assert.equal(cp.fields.t.integerValue, doc.fields.t.integerValue);
  assert.equal(cp.fields.name.stringValue, name);
  let c = await fresh(p);
  assert.equal(c.fr, true, 'the player’s next token carries the role');
  assert.equal(c.dc, '4242', 'and keeps the Discord link it had');
  assert.equal((await call(a, { op: 'player', uid: p.uid })).account.fr, true, 'the player page shows the role on');
  const list = await call(a, { op: 'frRoles' });
  assert.ok(list.count >= 1 && list.count >= list.rows.length);
  let row = list.rows.find(x => x.uid === p.uid);
  assert.ok(row && row.name === name && row.reg === 'greywater' && !row.gone && row.ok === 0, 'the portal lists the holder');
  // given twice, it is given once, and the letter keeps its date
  assert.equal((await call(a, { op: 'setFr', uid: p.uid, on: true })).already, true);
  assert.equal((await get('frRole/' + p.uid)).fields.t.integerValue, doc.fields.t.integerValue);
  assert.equal((await copy(p.uid)).fields.t.integerValue, doc.fields.t.integerValue);
  assert.equal((await call(a, { op: 'frRoles' })).rows.filter(x => x.uid === p.uid).length, 1);
  // the holder pressed "I understand" (the rules let them stamp it): the list says when
  await put('frRole/' + p.uid, { t: Number(doc.fields.t.integerValue), name, ok: new Date(t0 + 1000) });
  row = (await call(a, { op: 'frRoles' })).rows.find(x => x.uid === p.uid);
  assert.equal(row.ok, t0 + 1000);
  // and taken away: the record first, then the claim
  assert.deepEqual(await call(a, { op: 'setFr', uid: p.uid, on: false }), { uid: p.uid, name, fr: false });
  assert.equal(await get('frRole/' + p.uid), null);
  assert.equal(await copy(p.uid), null, 'the copy goes with it');
  c = await fresh(p);
  assert.equal(c.fr, undefined, 'the claim is gone');
  assert.equal(c.dc, '4242', 'the other claims stay');
  assert.ok(!(await call(a, { op: 'frRoles' })).rows.some(x => x.uid === p.uid));
  assert.equal((await call(a, { op: 'setFr', uid: p.uid, on: false })).already, true, 'taken away twice, logged once');
  assert.deepEqual((await audits(p.uid)).sort(), ['fr_granted', 'fr_removed']);
});

test('a role given again writes a new letter; a record left without its claim keeps its date', async () => {
  const a = await user({ admin: true }), p = await user({ dc: '77' }), name = 'Returning ' + tag();
  await seed(p.uid, name);
  await call(a, { op: 'setFr', uid: p.uid, on: true });
  const first = Number((await get('frRole/' + p.uid)).fields.t.integerValue);
  await call(a, { op: 'setFr', uid: p.uid, on: false });
  await new Promise(r => setTimeout(r, 5));
  await call(a, { op: 'setFr', uid: p.uid, on: true });
  assert.ok(Number((await get('frRole/' + p.uid)).fields.t.integerValue) > first, 'a new grant, a new letter');
  // the claim lost on its own (as by another tool rewriting the claims): giving the role again mends it, record kept
  await setClaims(p.uid, { dc: '77' });
  await put('frRole/' + p.uid, { t: 5, name, ok: new Date(9) });
  assert.equal((await call(a, { op: 'setFr', uid: p.uid, on: true })).fr, true);
  const kept = await get('frRole/' + p.uid);
  assert.equal(kept.fields.t.integerValue, '5');
  assert.ok(kept.fields.ok);
  assert.equal((await copy(p.uid)).fields.t.integerValue, '5', 'the copy carries the letter’s date');
  assert.equal((await fresh(p)).fr, true);
  await call(a, { op: 'setFr', uid: p.uid, on: false });
  assert.equal(await copy(p.uid), null);
});

test('a holder without a copy gets one, given again or when the holders are listed; a copy whose role has gone is taken away', async () => {
  const a = await user({ admin: true }), p = await user({ dc: '31' }), q = await user({ dc: '32' }), name = 'Early Holder ' + tag(), ghost = 'ghost-' + tag();
  await seed(p.uid, name); await seed(q.uid, 'Second Holder ' + tag());
  await call(a, { op: 'setFr', uid: p.uid, on: true });
  await call(a, { op: 'setFr', uid: q.uid, on: true });
  const t = (await get('frRole/' + p.uid)).fields.t.integerValue;
  // as a holder given the role before the Forbidden Reach had its database: given again, the copy is mended
  await delCopy(p.uid);
  assert.equal((await call(a, { op: 'setFr', uid: p.uid, on: true })).already, true);
  assert.equal((await copy(p.uid)).fields.t.integerValue, t);
  // or the portal lists the holders: the missing copies are written and the strays taken away
  await delCopy(p.uid); await delCopy(q.uid);
  await putCopy(ghost, { t: 1, name: 'Nobody' });
  const list = await call(a, { op: 'frRoles' });
  assert.ok(list.synced && list.synced.added >= 2 && list.synced.removed >= 1, JSON.stringify(list.synced));
  assert.equal((await copy(p.uid)).fields.t.integerValue, t);
  assert.ok(await copy(q.uid));
  assert.equal(await copy(ghost), null, 'a copy with no role behind it opens nothing for long');
  assert.deepEqual((await call(a, { op: 'frRoles' })).synced, { added: 0, removed: 0 }, 'and then there is nothing to do');
  for (const u of [p, q]) await call(a, { op: 'setFr', uid: u.uid, on: false });
  assert.equal(await copy(p.uid), null); assert.equal(await copy(q.uid), null);
});

test('only a registered player with a nation, not banned and not a test account, can hold it', async () => {
  const a = await user({ admin: true }), guest = await user(), none = await user({ dc: '1' }), bad = await user({ dc: '2' }), double = await user({ frt: 'someone', dc: '3' });
  await seed(guest.uid, 'Guestland ' + tag());
  await rejects(call(a, { op: 'setFr', uid: guest.uid, on: true }), 'FAILED_PRECONDITION', 'fr_guest');
  await rejects(call(a, { op: 'setFr', uid: none.uid, on: true }), 'FAILED_PRECONDITION', 'fr_no_nation');
  await seed(bad.uid, 'Banned Land ' + tag());
  await put('bans/' + bad.uid, { note: 'Spam', name: 'Banned Land', t: Date.now(), by: a.uid });
  await rejects(call(a, { op: 'setFr', uid: bad.uid, on: true }), 'FAILED_PRECONDITION', 'fr_banned');
  await seed(double.uid, 'Test Double ' + tag());
  await rejects(call(a, { op: 'setFr', uid: double.uid, on: true }), 'FAILED_PRECONDITION', 'fr_test');
  await rejects(call(a, { op: 'setFr', uid: 'nobody-' + tag(), on: true }), 'NOT_FOUND');
  await rejects(call(a, { op: 'setFr', uid: '  ', on: true }), 'INVALID_ARGUMENT');
  for (const u of [guest, none, bad, double]) {
    assert.equal(await get('frRole/' + u.uid), null);
    assert.equal(await copy(u.uid), null);
    assert.equal((await fresh(u)).fr, undefined);
  }
});

test('only an admin gives the role or lists the holders: players, holders, moderators and ambassadors are refused', async () => {
  const p = await user({ dc: '5' }), holder = await user({ fr: true, dc: '6' }), mod = await user({ mod: true }), amb = await user({ amb: true }), them = await user({ dc: '8' });
  await seed(them.uid, 'Unasked ' + tag());
  for (const who of [p, holder, mod, amb]) {
    await rejects(call(who, { op: 'setFr', uid: them.uid, on: true }), 'PERMISSION_DENIED');
    await rejects(call(who, { op: 'setFr', uid: who.uid, on: true }), 'PERMISSION_DENIED');
    await rejects(call(who, { op: 'frRoles' }), 'PERMISSION_DENIED');
  }
  await rejects(call(null, { op: 'setFr', uid: them.uid, on: true }), 'UNAUTHENTICATED');
  assert.equal(await get('frRole/' + them.uid), null);
  assert.equal(await copy(them.uid), null);
  assert.equal((await fresh(them)).fr, undefined);
});

test('closing the account takes the role’s record and its copy with it', async () => {
  const a = await user({ admin: true }), p = await user({ dc: '9' }), name = 'Short Visit ' + tag();
  await seed(p.uid, name);
  await call(a, { op: 'setFr', uid: p.uid, on: true });
  assert.ok(await get('frRole/' + p.uid));
  assert.ok(await copy(p.uid));
  // the player's browser deletes the nation first (src/shim.js), then asks the server to end the account
  await del('nations/' + p.uid);
  await del('summaries/' + p.uid);
  await fresh(p);
  await call(p, { op: 'close' }, 'accounts');
  assert.equal(await get('frRole/' + p.uid), null);
  assert.equal(await copy(p.uid), null);
});
