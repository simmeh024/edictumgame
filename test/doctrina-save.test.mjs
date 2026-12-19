// Doctrina's fields through the server's save (#960; docs/doctrina-gate.md; functions/ca-gate.js caHold, called by every
// save in functions/civic.js settleSave), as the game calls it, on the emulators:
//   - a real region with the switches off: a founding or a save that brings gv, ih, inm, dc or dct stores none of them,
//     and the permit an older build asks for (authorizeSave) carries none, so the rules refuse the page's own record
//     (test/doctrina-rules.test.mjs);
//   - a record that has them (saved while a part was on, before it was turned back) keeps them: a save that changes or
//     drops them stores them as they were;
//   - the Forbidden Reach: a test account's record keeps all five;
//   - the identity layer's switch on (di1): gv, ih and inm are stored, dc and dct wait for di2.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const REAL_REG = 'mistral', FR_REG = 'forbidden';
const tag = () => Math.random().toString(36).slice(2, 8);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const DB = await import('../functions/db.js');
await import('../functions/index.js');
const G = await import('../functions/ca-gate.js');
const { deflateNation } = await import('../functions/nationtext.js');
const real = DB.defaultDb(), reach = DB.frDb();
const ALL = [...G.CA_FIELDS.di1, ...G.CA_FIELDS.di2];
const VAL = { gv: { c: 4, o: 13, t: 1.8e12, p: -1, pt: 1.79e12 }, ih: [[1.8e12, 'found', 13, 0]], inm: { 'mil.guard': ['royal', 'guard'] },
  dc: { k: 'armedNeutrality', f: '', t: 1.8e12, pt: 0 }, dct: { armedNeutrality: 3 } };
const J = v => JSON.parse(JSON.stringify(v));

/* ── accounts on the Auth emulator ── */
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
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '203.0.113.' + (1 + (u.uid.charCodeAt(0) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}

/* a save as src/shim.js sends it, of a record that carries `extra`; rev is the revision it follows (0: a founding) */
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
function saveOf(reg, name, rev, extra = {}, op = 'save') {
  const nation = { reg, name, pop: 5, claims: [], ...extra };
  return { op, sid: sid(), rev, zip: 1, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: Date.now() - 1000 }, rk: [],
    record: { j: JSON.stringify(nation), reg, name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } };
}
/* the nation's record as the server stored it (a page that asks, zip, gets the text deflated in z) */
const recordOf = s => JSON.parse(typeof s.get('j') === 'string' ? s.get('j') : inflateRawSync(Buffer.from(s.get('z'))).toString('utf8'));
const stored = async (db, uid) => recordOf(await db.doc('nations/' + uid).get());
const doctrina = rec => ALL.filter(f => Object.prototype.hasOwnProperty.call(rec, f));
/* one save a second, as the rules and the server allow */
let last = 0;
async function save(u, data) { const w = last + 1100 - Date.now(); if (w > 0) await sleep(w); try { return await call(u, 'civic', data); } finally { last = Date.now(); } }

after(async () => { await real.doc(G.CA_DOC).delete(); });

test('a real region with the switches off: a founding and a save that bring Doctrina’s fields store none, and the permit carries none', async () => {
  await real.doc(G.CA_DOC).delete();
  const R = await user(), name = 'Darkdoctrina ' + tag();
  assert.equal((await save(R, saveOf(REAL_REG, name, 0, J(VAL)))).rev, 1, 'the founding is saved');
  let rec = await stored(real, R.uid);
  assert.equal(rec.name, name);
  assert.deepEqual(doctrina(rec), [], 'with none of them');
  assert.equal((await save(R, saveOf(REAL_REG, name, 1, { ...J(VAL), gv: { ...VAL.gv, c: 9 } }))).rev, 2, 'a later save too');
  rec = await stored(real, R.uid);
  assert.deepEqual(doctrina(rec), [], 'still none');
  /* an older build asks for a permit and writes the record itself: the permit names the record without them */
  const p = await save(R, saveOf(REAL_REG, name, 2, J(VAL), 'authorizeSave'));
  const permitted = JSON.parse(inflateRawSync(Buffer.from(p.z, 'base64')).toString('utf8'));
  assert.equal(permitted.name, name);
  assert.deepEqual(doctrina(permitted), [], 'the permit carries none: the rules refuse the page’s own record');
  const doc = await real.doc(`nationPermits/${R.uid}/requests/${p.permit}`).get();
  assert.deepEqual(doctrina(JSON.parse(doc.get('j'))), [], 'nor the permit as stored');
});

test('a record that has them, saved before a turn-back, keeps them: a save that changes or drops them stores them as they were', async () => {
  await real.doc(G.CA_DOC).delete();
  const R = await user(), name = 'Turnback ' + tag();
  assert.equal((await save(R, saveOf(REAL_REG, name, 0))).rev, 1);
  /* as a part's switch would have left it: the stored record with all five */
  const ref = real.doc('nations/' + R.uid), had = { ...(await stored(real, R.uid)), ...J(VAL) };
  await ref.update({ z: deflateNation(JSON.stringify(had)) });
  assert.deepEqual(doctrina(await stored(real, R.uid)), ALL);
  /* the page (dark) drops ih and dct and changes gv and inm */
  assert.equal((await save(R, saveOf(REAL_REG, name, 1, { gv: { ...VAL.gv, c: 20 }, inm: {}, dc: VAL.dc }))).rev, 2);
  const rec = await stored(real, R.uid);
  for (const f of ALL) assert.deepEqual(rec[f], VAL[f], f + ' stored as it was');
  assert.equal(rec.name, name);
});

test('the Forbidden Reach: a test account’s record keeps all five', async () => {
  const T = await user({ frt: (await user()).uid }), name = 'Reachdoctrina ' + tag();
  assert.equal((await save(T, saveOf(FR_REG, name, 0, J(VAL)))).rev, 1);
  const rec = await stored(reach, T.uid);
  assert.equal(rec.reg, FR_REG);
  for (const f of ALL) assert.deepEqual(rec[f], VAL[f], f + ' stored in the Reach');
  assert.equal((await real.doc('nations/' + T.uid).get()).exists, false);
});

test('the identity layer’s switch on: gv, ih and inm are stored in the real regions; dc and dct wait for their own', async () => {
  const R = await user(), name = 'Lightdoctrina ' + tag();
  assert.equal((await save(R, saveOf(REAL_REG, name, 0))).rev, 1);
  await real.doc(G.CA_DOC).set({ parts: { di1: true }, since: { di1: Date.now() }, t: Date.now() });
  /* a server instance hears a switch within 30 seconds (functions/ca-gate.js): save until it has */
  let rev = 1, rec = null;
  for (let i = 0; i < 40; i++) {
    rev = (await save(R, saveOf(REAL_REG, name, rev, J(VAL)))).rev;
    rec = await stored(real, R.uid);
    if (rec.gv) break;
  }
  assert.deepEqual(doctrina(rec), ['gv', 'ih', 'inm'], 'the identity layer’s fields, and not the doctrine’s');
  for (const f of ['gv', 'ih', 'inm']) assert.deepEqual(rec[f], VAL[f]);
  /* its lever off (gov), the part still on: the fields stay as saved, whatever a page sends */
  await real.doc(G.CA_DOC).set({ parts: { di1: true }, lv: { gov: 'off' }, since: { di1: Date.now() }, t: Date.now() });
  /* each save brings a gv of its own: stored until the server hears the lever, then held as last stored */
  let last = VAL.gv, held = false;
  for (let i = 0; i < 40 && !held; i++) {
    const g = { ...VAL.gv, c: i % 20 };
    rev = (await save(R, saveOf(REAL_REG, name, rev, { ...J(VAL), gv: g }))).rev;
    rec = await stored(real, R.uid);
    if (JSON.stringify(rec.gv) === JSON.stringify(g)) last = g; else held = true;
  }
  assert.ok(held, 'the server heard the lever');
  assert.deepEqual(doctrina(rec), ['gv', 'ih', 'inm']);
  assert.deepEqual(rec.gv, last, 'gv as it was last saved, not as the page sent it');
  await real.doc(G.CA_DOC).delete();
});
