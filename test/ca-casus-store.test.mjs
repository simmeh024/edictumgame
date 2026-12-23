// A casus belli on the emulators (functions/ca-casus.js, docs/ca-casus.md; #840), through the civic callable as the game
// calls it, for Forbidden Reach test accounts in the Reach's own database:
//   - one sent: a public document of the Reach alone, sealed in the sender's ledger, with the event that ends it; the
//     other nation cannot send one back; anyone in the Reach may read it, nobody may write it;
//   - a save that starts the war is refused before the time to answer has passed, and saves nothing; after it the save
//     lands, and the casus belli is spent;
//   - a protected nation is sent none, and a war on it is refused in the protection's own words;
//   - one that ends without a war costs its sender's reputation, in the public summary and with a computer nation's treaty;
//   - the scenario "Send me a casus belli"; a real region while ca1 is off: refused, and a war as it is today.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const FS = 'http://' + (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080');
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, DAY = 86400000, HOUR = 3600000;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const R = await import('../functions/ca-resolver.js');
const G = await import('../functions/ca-gate.js');
const { STAND_IN } = await import('../tools/ca-balance.mjs');
const REG_NPCS = (await import('../functions/civic-data.json', { with: { type: 'json' } })).default.hidden.npcs;
const SCHEMA = (await import('../functions/ca-config.json', { with: { type: 'json' } })).default;
const db = DB.defaultDb(), reach = DB.frDb(), OFF = G.caPartsOf(null);
const conf = { v: 1, vals: { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN } };

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: u.localId, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
  const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  return { uid: u.localId, token: (await r.json()).id_token };
}
async function call(u, data) {
  const r = await fetch(FN + 'civic', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) }), b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code, details: b.error.details });
  return b.result;
}
const hex = n => Array.from(webcrypto.getRandomValues(new Uint8Array(n)), v => v.toString(16).padStart(2, '0')).join('');
async function nation(d, u, pop = 20, { reg = 'forbidden', rec = {}, ago = 60000 } = {}) {
  const n = { reg, name: 'C ' + u.uid.slice(0, 8), pop, popAt: Date.now() - ago, founded: Date.now() - 30 * DAY, claims: [], ...rec };
  await d.doc('nations/' + u.uid).set({ v: 1, reg, name: n.name, pop, army: 1, cl: 0, updatedAt: Date.now() - ago, rev: 1, ts: new Date(Date.now() - ago), j: JSON.stringify(n) });
  return Object.assign(u, { n, rev: 1 });
}
/* the server keeps a second between a nation's saves (functions/civic.js) */
async function save(u, more = {}) {
  const wait = (u.at || 0) + 1100 - Date.now(); if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
  const n = { ...u.n, popAt: Date.now(), ...more };
  const r = await call(u, { op: 'save', sid: hex(12), rev: u.rev, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: {}, rk: [], record: { j: JSON.stringify(n), reg: n.reg, name: n.name, pop: n.pop, army: 1, cl: 0, updatedAt: Date.now() } });
  u.n = n; u.rev = r.rev; u.at = Date.now(); return r;
}
const warsOf = async (d, u) => JSON.parse((await d.doc('nations/' + u.uid).get()).get('j')).wars || {};
const send = (u, d, more = {}) => call(u, { op: 'caCasus', id: 'cb' + hex(5), d, r: 'border', m: [{ k: 'sorry' }, { k: 'pay', n: 25 }], ...more });
const cas = async id => (await reach.doc('caCasus/' + id).get()).data();
const rest = (u, path, o = {}) => fetch(`${FS}/v1/projects/${PROJECT}/databases/forbidden/documents/${path}`, { ...o, headers: { 'content-type': 'application/json', ...(u ? { authorization: 'Bearer ' + u.token } : {}) } }).then(r => r.status);
let holder = null;
const tester = async () => user({ frt: (holder = holder || (await user({ frr: 1, dc: 'x' }))).uid, frr: 1 });

test('sent, sealed and public; the war waits for its time, then the save that starts it spends it', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b);
  const t0 = Date.now(), r = await send(a, b.uid), id = r.casus.id;
  assert.equal(r.ok, true); const c = await cas(id);
  assert.deepEqual([c.u, c.d, c.un, c.st, c.live, c.open], [a.uid, b.uid, a.n.name, 'on', true, true]); assert.deepEqual(c.m, [{ k: 'pay', n: 25 }, { k: 'sorry' }]);
  assert.ok(Math.abs(c.w - t0 - 2.5 * HOUR / 4) < 60000 && Math.abs(c.a - t0 - 14 * DAY / 4) < 60000, 'on the Reach’s clock');
  assert.equal((await db.doc('caCasus/' + id).get()).exists, false, 'in the Reach’s database alone');
  const due = (await reach.doc('caDue/' + c.due).get()).data(); assert.deepEqual([due.k, due.x, due.at, due.u], ['casus', id, c.x, a.uid]);
  assert.deepEqual((await reach.doc(`caLedger/${a.uid}/p/0`).get()).get('e').map(e => [e.k, e.x, e.v, e.r]), [['casus', b.uid, 1, id]]);
  assert.equal((await send(a, b.uid, { id })).dup, true); await assert.rejects(send(b, a.uid), e => e.code === 'ca_cas_again' && e.details.until === c.x); await assert.rejects(send(a, b.uid), e => e.code === 'ca_cas_again' && e.details.until === c.a);
  assert.equal(await rest(a, 'caCasus/' + id, { method: 'PATCH', body: JSON.stringify({ fields: { w: { integerValue: '1' } } }) }), 403, 'written by the server alone');
  /* too early: nothing of the save */
  await assert.rejects(save(a, { wars: { [b.uid]: { t: Date.now(), g: 'c' } } }), e => { assert.deepEqual([e.code, e.details.d], ['ca_war_casus', b.uid]); return true; }); assert.deepEqual(await warsOf(reach, a), {});
  await reach.doc('caCasus/' + id).update({ w: Date.now() - 1000 }); const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c' } } });
  const w = await cas(id); assert.deepEqual([w.st, w.live, w.open, w.wt, w.wb], ['war', false, true, t, a.uid]); assert.equal((await reach.doc(`caForces/${a.uid}/dec/${b.uid}`).get()).get('w'), t);
  await save(a, { wars: { [b.uid]: { t, g: 'b' } } });
});

test('a protected nation is sent none, and a war on it is refused in the same words', async () => {
  const [a, b, c] = [await tester(), await tester(), await tester()]; await nation(reach, a, 61); await nation(reach, b, 20); await nation(reach, c, 5);
  await assert.rejects(send(a, b.uid), e => e.code === 'ca_war_small' && /is too small to attack/.test(e.message)); await assert.rejects(send(a, c.uid), e => e.code === 'ca_war_new');
  await assert.rejects(save(a, { wars: { [b.uid]: { t: Date.now(), g: 'c' } } }), e => e.code === 'ca_war_small');
});

test('one that ends without a war costs its sender’s reputation; the other side may send its own at once, the sender not until its day', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b);
  const { casus: c } = await send(a, b.uid);
  const r = await R.resolveRegion(reach, 'forbidden', { now: c.x + 5, parts: OFF, conf, by: 'test' }); const e = r.ev.find(x => x.x === c.id || (x.r && x.r.st)); assert.ok(e && e.ok, JSON.stringify(r.ev));
  const d = await cas(c.id); assert.deepEqual([d.st, d.live, d.open], ['idle', false, true]);
  const bl = (await reach.doc('caPublic/' + a.uid).get()).get('bl'); assert.equal(bl, c.x + 30 * DAY / 4); assert.equal((await reach.doc('caPublic/' + b.uid).get()).exists, false);
  await assert.rejects(send(a, b.uid), e => e.code === 'ca_cas_again' && e.details.until === c.a); const { casus: o } = await send(b, a.uid); assert.deepEqual([o.u, o.st], [b.uid, 'on']);
  await R.resolveRegion(reach, 'forbidden', { now: c.a + 5, parts: OFF, conf, by: 'test' }); assert.equal((await cas(c.id)).open, false);
});

test('to a computer nation of the Reach, and one from it: the scenario', async () => {
  const [a] = [await tester()], [x, y] = REG_NPCS; await nation(reach, a);
  const r = await send(a, x.id, { m: [{ k: 'tribute', n: 7 }] }); assert.deepEqual([r.casus.npc, r.casus.dn], [true, x.name]);
  const s = await call(a, { op: 'frScenario', s: 'casus', npc: y.id }); assert.deepEqual([s.ok, s.name], [true, y.name]);
  const c = await cas(s.id); assert.deepEqual([c.u, c.d, c.st, c.w], [y.id, a.uid, 'on', s.w]); assert.equal((await call(a, { op: 'frScenario', s: 'casus', npc: y.id })).again, true);
});

test('a real region while ca1 is off: refused, and a war as it is today', async () => {
  const [a, b] = [await user({ dc: 'ca' }), await user({ dc: 'cb' })]; await nation(db, a, 20, { reg: 'meridian' }); await nation(db, b, 20, { reg: 'meridian' });
  await assert.rejects(send(a, b.uid), e => e.code === 'ca_off');
  const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c' } } }); assert.deepEqual(await warsOf(db, a), { [b.uid]: { t, g: 'c' } });
  assert.equal((await db.collection('caCasus').limit(1).get()).size, 0);
});
