// The levers on the emulators (functions/ca-levers.js, #794; docs/forbidden-reach.md › The levers):
//   - only an admin: a player, a moderator, a test account and the moderator preview are refused;
//   - the page: every group on with no document, its parts and whether they are live, the Forbidden Reach's copy, the log;
//   - a change: one lever to a state, with its note, in the switches' document beside the part switches (which it leaves
//     as they were), in the Reach's copy, in the levers' log and in the audit log; the same state again changes and logs
//     nothing; turned on again, its key goes; a group or state that is not one is refused and writes nothing;
//   - the server reads what was written: caLevers, and caLever refusing (ca_lever) where the lever is off;
//   - the go-live's own write keeps the levers; the Reach's copy, behind, is copied again and logged.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const L = await import('../functions/ca-levers.js');
const G = await import('../functions/ca-gate.js');
const real = DB.defaultDb(), reach = DB.frDb();

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: me.refreshToken }) });
    me.token = (await r.json()).id_token;
  }
  return me;
}
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
async function refused(p, re) { await assert.rejects(p, e => { assert.match([e.code, e.details?.code, e.message].filter(Boolean).join(' '), re); return true; }); }
const data = async (db, path) => { const s = await db.doc(path).get(); return s.exists ? s.data() : null; };
const logOf = async () => (await real.collection(L.CA_LV_LOG).orderBy('t').get()).docs.map(d => d.data());
const audits = async () => (await real.collection('adminAudit').where('action', 'in', ['ca_lever', 'ca_lever_sync']).get()).docs.map(d => d.data());
async function clean() {
  await real.doc(G.CA_DOC).delete();
  await reach.doc(G.CA_DOC).delete();
  for (const r of await real.collection(L.CA_LV_LOG).listDocuments()) await r.delete();
  for (const d of (await real.collection('adminAudit').where('action', 'in', ['ca_lever', 'ca_lever_sync']).get()).docs) await d.ref.delete();
  G.caForget();
}

let admin, player, mod, tester;
before(async () => {
  admin = await user({ admin: true });
  player = await user();
  mod = await user({ mod: true });
  tester = await user({ frt: admin.uid, frr: 1, fra: 1 });
  for (const [uid, reg, name] of [[admin.uid, 'meridian', 'Lever Admin'], [player.uid, 'meridian', 'Lever Player'], [mod.uid, 'greywater', 'Lever Mod']])
    await real.doc('nations/' + uid).set({ v: 1, reg, name, pop: 7.5, updatedAt: Date.now(), j: JSON.stringify({ reg, name }) });
  await clean();
});
beforeEach(clean);
after(async () => {
  await clean();
  for (const u of [admin, player, mod]) await real.doc('nations/' + u.uid).delete();
});

test('only an admin: a player, a moderator, a test account and the moderator preview are refused, and nothing is written', async () => {
  for (const op of L.CA_LV_OPS) {
    const d = { op, g: 'camp', to: 'off' };
    await refused(call(player, 'adminConsole', d), /permission|Only Edictum admins/i);
    await refused(call(mod, 'adminConsole', d), /permission|Only Edictum admins/i);
    await refused(call(tester, 'adminConsole', d), /permission|Only Edictum admins/i);
    /* the preview runs as a moderator (functions/admin.js staffConsole, 18 Dec 2026): refused as a moderator is */
    await refused(call(admin, 'adminConsole', { ...d, previewRole: 'moderator' }), /read-only|Only Edictum admins/);
  }
  assert.equal(await data(real, G.CA_DOC), null);
  assert.deepEqual(await logOf(), []);
  assert.deepEqual(await audits(), []);
});

test('the page: every group on with no document, its parts, the Reach’s copy and an empty log', async () => {
  await real.doc(G.CA_DOC).set({ parts: { ca2: true }, since: { ca2: 1 }, t: 1 });
  const P = await call(admin, 'adminConsole', { op: 'caLv' });
  assert.deepEqual(Object.keys(P.groups), Object.keys(G.CA_GROUPS));
  assert.deepEqual(P.lv, Object.fromEntries(Object.keys(G.CA_GROUPS).map(g => [g, 'on'])));
  assert.deepEqual(P.groups.spy.parts.map(p => [p.k, p.live]), [['ca3', false], ['ca2', true]], 'which of its parts are live');
  assert.equal(P.groups.camp.n, 'Campaigns');
  assert.deepEqual(P.reach, P.lv);
  assert.equal(P.behind, false);
  assert.deepEqual(P.log, []);
  assert.deepEqual(P.states, ['on', 'reach', 'off']);
});

test('a change: in the switches beside the parts, in the Reach’s copy, in the log and the audit log; read by the server', async () => {
  await real.doc(G.CA_DOC).set({ parts: { ca2: true }, since: { ca2: 1 }, off: { ca1: 2 }, t: 1 });
  const r = await call(admin, 'adminConsole', { op: 'caLvSet', g: 'camp', to: 'off', note: '  A bug in sieges  ' });
  assert.equal(r.from, 'on'); assert.equal(r.to, 'off'); assert.equal(r.unchanged, false); assert.equal(r.warn, undefined);
  const sw = await data(real, G.CA_DOC);
  assert.deepEqual(sw.lv, { camp: 'off' });
  assert.ok(sw.lvt > 0);
  assert.deepEqual([sw.parts, sw.since, sw.off, sw.t], [{ ca2: true }, { ca2: 1 }, { ca1: 2 }, 1], 'the part switches are left as they were');
  assert.deepEqual((await data(reach, G.CA_DOC)).lv, { camp: 'off' }, 'the Forbidden Reach’s pages get it too');
  const log = await logOf();
  assert.equal(log.length, 1);
  assert.deepEqual({ ...log[0], t: 0 }, { g: 'camp', a: 'on', b: 'off', t: 0, by: admin.uid, note: 'A bug in sieges' });
  const A = await audits();
  assert.equal(A.length, 1);
  assert.equal(A[0].action, 'ca_lever'); assert.equal(A[0].actor, admin.uid); assert.equal(A[0].target, 'camp'); assert.equal(A[0].outcome, 'completed');
  assert.match(A[0].reason, /^Campaigns: On → Off everywhere\. A bug in sieges$/);
  /* the page lists it, with who */
  assert.deepEqual(r.page.lv.camp, 'off');
  assert.equal(r.page.log[0].g, 'camp');
  assert.equal(r.page.names[admin.uid], 'Lever Admin');
  /* the server reads it: refused where it is off, the Forbidden Reach included */
  G.caForget();
  assert.equal((await G.caLevers(real)).camp, 'off');
  for (const reg of ['meridian', 'forbidden']) await refused(G.caLever(real, reg, 'camp'), /ca_lever/);
  await G.caLever(real, 'meridian', 'cb');
  /* Forbidden Reach only, then on again: its key goes */
  await call(admin, 'adminConsole', { op: 'caLvSet', g: 'camp', to: 'reach' });
  G.caForget();
  await G.caLever(real, 'forbidden', 'camp');
  await refused(G.caLever(real, 'terra', 'camp'), /ca_lever/);
  await call(admin, 'adminConsole', { op: 'caLvSet', g: 'camp', to: 'on' });
  assert.deepEqual((await data(real, G.CA_DOC)).lv, {});
  assert.deepEqual((await data(reach, G.CA_DOC)).lv, {});
  G.caForget();
  await G.caLever(real, 'terra', 'camp');
  assert.deepEqual((await logOf()).map(x => [x.a, x.b]), [['on', 'off'], ['off', 'reach'], ['reach', 'on']], 'every change logged');
  assert.equal((await audits()).length, 3);
});

test('the same state again changes nothing and logs nothing; a group or state that is not one is refused', async () => {
  await call(admin, 'adminConsole', { op: 'caLvSet', g: 'spy', to: 'reach' });
  const before = await data(real, G.CA_DOC);
  const r = await call(admin, 'adminConsole', { op: 'caLvSet', g: 'spy', to: 'reach' });
  assert.equal(r.unchanged, true);
  assert.deepEqual(await data(real, G.CA_DOC), before);
  assert.equal((await logOf()).length, 1);
  assert.equal((await audits()).length, 1);
  for (const d of [{ g: 'zz', to: 'off' }, { g: 'camp', to: 'OFF' }, { g: 'camp' }, { to: 'off' }, { g: '__proto__', to: 'off' }, { g: 'ca2', to: 'off' }])
    await refused(call(admin, 'adminConsole', { op: 'caLvSet', ...d }), /ca_lv_bad|invalid/i);
  assert.deepEqual(await data(real, G.CA_DOC), before);
  assert.equal((await logOf()).length, 1);
});

test('the go-live’s write keeps the levers; the Reach’s copy, behind, is copied again and logged', async () => {
  await call(admin, 'adminConsole', { op: 'caLvSet', g: 'dmg', to: 'off' });
  /* as functions/ca-golive.js turns a part on, and back */
  await real.doc(G.CA_DOC).set({ parts: { ca6: true }, since: { ca6: 5 }, t: 5 }, { merge: true });
  await real.doc(G.CA_DOC).set({ parts: { ca6: false }, off: { ca6: 6 }, back: { ca6: 'b' }, t: 6 }, { merge: true });
  assert.deepEqual((await data(real, G.CA_DOC)).lv, { dmg: 'off' });
  await reach.doc(G.CA_DOC).delete();
  let P = await call(admin, 'adminConsole', { op: 'caLv' });
  assert.equal(P.behind, true, 'the Reach’s pages are behind');
  const r = await call(admin, 'adminConsole', { op: 'caLvSync' });
  assert.equal(r.page.behind, false);
  assert.deepEqual((await data(reach, G.CA_DOC)).lv, { dmg: 'off' });
  assert.deepEqual((await audits()).map(a => a.action).sort(), ['ca_lever', 'ca_lever_sync']);
  P = await call(admin, 'adminConsole', { op: 'caLv' });
  assert.equal(P.lv.dmg, 'off');
});
