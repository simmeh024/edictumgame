// The region a save may name (functions/civic.js, saveRegion; docs/forbidden-reach.md › The pull requests of part 0, 5.
// The region itself, hidden). The Forbidden Reach is a region of its own database and of no list: so
//   - a real account's save naming forbidden is refused, and writes nothing in either database;
//   - a test account's save naming a real region is refused, and writes nothing in either database;
//   - a test account's save naming forbidden is a founding, and it lands in forbidden alone.
// The rules say the same in each database, and are tested there: a record naming forbidden is refused by
// firestore.rules (test/rules.test.mjs, the stored shape of a nation), and one naming a real region is refused by
// firestore.forbidden.rules (test/forbidden-db-rules.test.mjs). Here it is the server's own check, through the
// Functions emulator, as the game calls it.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const REAL_REG = 'mistral', FR_REG = 'forbidden';
const tag = () => Math.random().toString(36).slice(2, 8);

const DB = await import('../functions/db.js');
await import('../functions/index.js');
const { REGIONS, roomOf } = await import('../functions/efo.js');
const { default: DATA } = await import('../functions/civic-data.json', { with: { type: 'json' } });
const real = DB.defaultDb(), reach = DB.frDb();

/* ── accounts on the Auth emulator ── */
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken, claims: claims || {} };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: me.refreshToken }) });
    me.token = (await r.json()).id_token;
  }
  return me;
}
const testOf = holder => user({ frt: holder.uid });
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '203.0.113.' + (1 + (u.uid.charCodeAt(0) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}

/* a first save as src/shim.js sends it: a founding in the region named */
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
function saveOf(reg, name) {
  const nation = { reg, name, pop: 5, claims: [] };
  return { op: 'save', sid: sid(), rev: 0, zip: 1, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: Date.now() - 1000 }, rk: [],
    record: { j: JSON.stringify(nation), reg, name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } };
}

/* ── a database, whole: every document's path and when it last changed ── */
async function snapshot(db) {
  const out = new Map();
  const walk = async cols => {
    for (const col of cols) {
      const refs = await col.listDocuments();
      for (let i = 0; i < refs.length; i += 300) for (const s of await db.getAll(...refs.slice(i, i + 300))) if (s.exists) out.set(s.ref.path, s.updateTime.valueOf());
      for (const ref of refs) await walk(await ref.listCollections());
    }
  };
  await walk(await db.listCollections());
  return out;
}
function unchanged(before, after, what) {
  const diff = [...new Set([...before.keys(), ...after.keys()])].filter(p => before.get(p) !== after.get(p));
  assert.deepEqual(diff, [], what + ': nothing written, changed or deleted');
}
const has = async (db, path) => (await db.doc(path).get()).exists;
const refused = e => e.status === 'INVALID_ARGUMENT';
/* the nation's record as the server stored it (a page that asks, zip, saves the text deflated in z instead of j) */
const recordOf = s => JSON.parse(typeof s.get('j') === 'string' ? s.get('j') : inflateRawSync(Buffer.from(s.get('z'))).toString('utf8'));

test('the region a save may name is not a list the server publishes: the Reach is known by id alone', () => {
  /* the 45 regions without the roleplay region, which the Orchestrator leaves alone (functions/efo.js) */
  assert.equal(REGIONS.length, 44);assert.equal(DATA.regions.length, 45);
  assert.ok(!REGIONS.some(R => R.id === FR_REG), 'the Frontier Orchestrator’s regions are the real world’s');
  assert.equal(DATA.hidden.id, FR_REG);
  assert.ok(!DATA.regions.some(r => r.id === FR_REG), 'and so are the server’s');
  assert.equal(roomOf(FR_REG, { cap: 250 }), DATA.hidden.cap, 'its room is its own, read by id');
  assert.equal(roomOf(REAL_REG, { cap: 250 }), 250, 'a real region without one takes the configured default');
});

test('a real account’s save naming the Forbidden Reach is refused, and writes nothing in either database', async () => {
  const R = await user();
  const def0 = await snapshot(real), fr0 = await snapshot(reach);
  await assert.rejects(call(R, 'civic', saveOf(FR_REG, 'Trespass ' + tag())), refused, 'the server refuses the region');
  unchanged(def0, await snapshot(real), '(default), under a real account’s save naming the Reach');
  unchanged(fr0, await snapshot(reach), 'forbidden, under a real account’s save naming the Reach');
  for (const db of [real, reach]) assert.ok(!(await has(db, 'nations/' + R.uid)), 'no nation written');
  /* and the same account’s save naming a real region is the founding it always was */
  assert.equal((await call(R, 'civic', saveOf(REAL_REG, 'Realland ' + tag()))).rev, 1);
  assert.equal((await real.doc('nations/' + R.uid).get()).get('reg'), REAL_REG);
});

test('a test account’s save naming a real region is refused, and writes nothing in either database', async () => {
  const T = await testOf(await user());
  const def0 = await snapshot(real), fr0 = await snapshot(reach);
  await assert.rejects(call(T, 'civic', saveOf(REAL_REG, 'Strayland ' + tag())), refused, 'the server refuses the region');
  unchanged(def0, await snapshot(real), '(default), under a test account’s save naming a real region');
  unchanged(fr0, await snapshot(reach), 'forbidden, under a test account’s save naming a real region');
  for (const db of [real, reach]) assert.ok(!(await has(db, 'nations/' + T.uid)), 'no nation written');
});

test('a test account’s save naming the Forbidden Reach founds a nation there, in that database alone', async () => {
  const T = await testOf(await user()), name = 'Reachland ' + tag();
  const def0 = await snapshot(real);
  assert.equal((await call(T, 'civic', saveOf(FR_REG, name))).rev, 1, 'a founding');
  /* this holder has no nation of their own, so the save has nothing to keep awake either: the hold a test save
     credits a real nation with is in test/forbidden-db-caller.test.mjs (part 0, PR 8b) */
  unchanged(def0, await snapshot(real), '(default), under a test account’s save naming the Reach');
  const n = await reach.doc('nations/' + T.uid).get();
  assert.equal(n.get('reg'), FR_REG);
  assert.equal(n.get('name'), name);
  assert.equal(recordOf(n).reg, FR_REG, 'and the record it carries names it too');
  assert.equal((await reach.doc('summaries/' + T.uid).get()).get('reg'), FR_REG);
  assert.ok(!(await has(real, 'nations/' + T.uid)) && !(await has(real, 'summaries/' + T.uid)));
  assert.ok(await has(reach, 'regionCount/' + FR_REG), 'the Reach counts its own foundings');
  assert.ok(!(await has(real, 'regionCount/' + FR_REG)), 'and the real world counts none');
});
