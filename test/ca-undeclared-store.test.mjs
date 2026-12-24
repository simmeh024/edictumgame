// A war begun without a casus belli on the emulators (#843; functions/ca-undeclared.js, docs/ca-undeclared.md), through the
// civic and referee callables as the game calls them, for Forbidden Reach test accounts in the Reach's own database:
//   - a save that says so (nd 1) starts the war at once: the public document, the seal, the note its marches ask, the event;
//     the same war without the word is refused with its save, as before;
//   - a protected nation is refused in the protection's own words, and nothing of the save lands;
//   - the referee holds its attacker's battles, sieges and landings until its time, and not the other side's;
//   - the scenario "Declare war on me without a cause";
//   - a real region while ca1 is off: the same save is a war as it is today, with no word of this.
// Every rule and limit is test/ca-undeclared.test.mjs's. Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { resolveRegion } from '../functions/ca-resolver.js';
import { caPartsOf } from '../functions/ca-gate.js';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const FS = 'http://' + (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080');
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, DAY = 86400000, HOUR = 3600000;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const REG_NPCS = (await import('../functions/civic-data.json', { with: { type: 'json' } })).default.hidden.npcs;
const db = DB.defaultDb(), reach = DB.frDb();

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: u.localId, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
  const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  return { uid: u.localId, token: (await r.json()).id_token };
}
async function ask(fn, u, data) {
  const r = await fetch(FN + fn, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) }), b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code, details: b.error.details });
  return b.result;
}
const call = (u, d) => ask('civic', u, d), referee = (u, d) => ask('referee', u, d);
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
const recOf = async (d, u) => JSON.parse((await d.doc('nations/' + u.uid).get()).get('j')), warsOf = async (d, u) => (await recOf(d, u)).wars || {};
const between = async (d, a, b) => (await d.collection('caCasus').where('p', '==', [a.uid, b.uid].sort().join('~')).get()).docs.map(s => ({ id: s.id, ...s.data() }));
let holder = null;
const tester = async () => user({ frt: (holder = holder || (await user({ frr: 1, dc: 'x' }))).uid, frr: 1, dc: 'tester' });

test('a save that says so starts the war at once: public, sealed, noted, and its event set; without the word it is refused', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); const t = Date.now();
  await assert.rejects(save(a, { motto: 'Early', wars: { [b.uid]: { t, g: 'c' } } }), e => { assert.deepEqual([e.code, e.details.d], ['ca_war_casus', b.uid]); return true; }); assert.deepEqual(await between(reach, a, b), []);
  await save(a, { motto: 'Bare', wars: { [b.uid]: { t, g: 'c', nd: 1 } } }); const [c, ...rest] = await between(reach, a, b); assert.equal(rest.length, 0);
  assert.deepEqual([c.nd, c.u, c.d, c.un, c.dn, c.r, c.m, c.st, c.wt, c.wb, c.live, c.open], [true, a.uid, b.uid, a.n.name, b.n.name, '', [], 'war', c.at, a.uid, true, true]);
  assert.ok(c.w - c.at === 3 * HOUR && c.a - c.at === 14 * DAY / 4 && Math.abs(c.at - t) < 60000, '12 hours and 14 days on the Reach’s clock');
  const due = (await reach.doc('caDue/' + c.due).get()).data(); assert.deepEqual([due.k, due.x, due.u, due.at], ['casus', c.id, a.uid, c.w]);
  assert.deepEqual((await reach.doc(`caLedger/${a.uid}/p/0`).get()).get('e').map(e => [e.k, e.x, e.v, e.r]), [['casus', b.uid, 4, c.id]]);
  const note = (await reach.doc(`caForces/${a.uid}/dec/${b.uid}`).get()).data(); assert.deepEqual([note.w, note.ho], [t, c.w]);
  assert.equal((await db.doc('caCasus/' + c.id).get()).exists, false, 'in the Reach’s database alone');
  /* saved again, without the mark: it stays, and no second war begins */
  await save(a, { motto: 'Again', wars: { [b.uid]: { t, g: 'b' } } }); assert.deepEqual(await warsOf(reach, a), { [b.uid]: { t, g: 'b', nd: 1 } }); assert.equal((await between(reach, a, b)).length, 1);
  /* the attacked nation's own word on the same war is no second declaration */
  await save(b, { wars: { [a.uid]: { t: Date.now(), g: 'c', nd: 1 } } }); assert.equal((await between(reach, a, b)).length, 1); assert.equal((await warsOf(reach, b))[a.uid].nd, undefined);
});

test('from its save to its peace (#844): kept with nothing demanded, ended by the server, sealed for both, and a truce keeps the next one out', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c', nd: 1 } } });
  const [c] = await between(reach, a, b), ref = reach.doc('caWars/' + c.p), W = (await ref.get()).data(); assert.deepEqual([W.a, W.d, W.c, W.nd, W.m, W.hex, W.st, W.at, W.x, W.xw, W.sc], [a.uid, b.uid, c.id, true, [], [], 'war', c.at, c.at + 7 * DAY / 4, 'idle', 0]);
  /* a week passes at once: its attacker has won nothing for that long */
  await new Promise(ok => setTimeout(ok, 1500)); const x = Date.now() - 500; assert.ok(x > c.at); await ref.update({ lb: x - W.T.i, x }); await reach.doc('caDue/' + W.due).update({ at: x });
  const r = await resolveRegion(reach, 'forbidden', { parts: caPartsOf(null), by: 'test' }); assert.ok(r.ev.some(e => e.ok && e.r && e.r.w === 'idle'), JSON.stringify(r.ev));
  const P = (await ref.get()).data(); assert.deepEqual([P.st, P.pc, P.tu], ['peace', { t: x, w: 'idle' }, x + 30 * DAY / 4]);
  for (const [u, o] of [[a, b], [b, a]]) { const e = (await reach.doc(`caLedger/${u.uid}/p/0`).get()).get('e').at(-1); assert.deepEqual([e.k, e.x, e.v, e.r], ['war', o.uid.slice(0, 40), 3, c.id]); }
  /* neither record says peace, and the server lets no next war begin: not without a casus belli either */
  assert.equal((await recOf(reach, a)).peace, undefined); for (const [u, o] of [[b, a], [a, b]]) await assert.rejects(save(u, { wars: { [o.uid]: { t: Date.now(), g: 'c', nd: 1 } } }), e => e.code === 'ca_cas_truce' && e.details.d === o.uid && e.details.until === P.tu);
  assert.equal((await between(reach, a, b)).length, 1); const back = await referee(b, { op: 'battle', c: 5, d: a.uid, p: 0.5, h: [] }); assert.deepEqual([back.ok, back.why], [false, 'war'], 'and nobody fights on');
});

test('a protected nation: refused in the protection’s own words, and nothing of the save lands', async () => {
  const [a, b, c] = [await tester(), await tester(), await tester()]; await nation(reach, a, 61); await nation(reach, b, 20); await nation(reach, c, 5);
  for (const [x, code] of [[b, 'ca_war_small'], [c, 'ca_war_new']]) await assert.rejects(save(a, { motto: 'No', wars: { [x.uid]: { t: Date.now(), g: 'c', nd: 1 } } }), e => e.code === code && e.details.d === x.uid);
  const r = await recOf(reach, a); assert.deepEqual([r.motto, r.wars], [undefined, undefined]); assert.deepEqual(await between(reach, a, b), []);
});

test('the referee holds the attacker’s battles, sieges and landings until its time, and not the other side’s', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c', nd: 1 } } });
  const [c] = await between(reach, a, b), left = c.w - Date.now();
  const tries = { battle: { op: 'battle', c: 5, d: b.uid, p: 0.5, h: [] }, siege: { op: 'siege', d: b.uid, c: 5, cn: 'Cap' }, csiege: { op: 'csiege', d: b.uid, c: 5, p: 1, cn: 'Town' }, landing: { op: 'landing', d: b.uid, c: 5, at: Date.now() + 2 * HOUR, cn: 'Cap' } };
  for (const [k, q] of Object.entries(tries)) { const r = await referee(a, q); assert.deepEqual([r.ok, r.why], [false, 'wait'], k + ' ' + JSON.stringify(r)); assert.ok(Math.abs(r.next - left) < 60000, k + ' ' + r.next); }
  /* the side it was declared on */
  const back = await referee(b, { op: 'battle', c: 5, d: a.uid, p: 0.5, h: [] }).catch(e => ({ why: e.code })); assert.notEqual(back.why, 'wait', JSON.stringify(back));
  /* its time passed */
  await reach.doc(`caForces/${a.uid}/dec/${b.uid}`).update({ ho: Date.now() - 1000 }); for (const [k, q] of Object.entries(tries)) { const r = await referee(a, q).catch(e => ({ why: e.code })); assert.notEqual(r.why, 'wait', k + ' ' + JSON.stringify(r)); }
});

test('the scenario: a computer nation declares war without one, as a grant the tester’s game takes', async () => {
  const [a] = [await tester()], x = REG_NPCS[5]; await nation(reach, a); const r = await call(a, { op: 'frScenario', s: 'undecl', npc: x.id }); assert.deepEqual([r.ok, r.name], [true, x.name]);
  const c = (await reach.doc('caCasus/' + r.id).get()).data(); assert.deepEqual([c.nd, c.u, c.d, c.st, c.live, c.npc, c.w], [true, x.id, a.uid, 'war', true, true, r.w]); assert.equal(c.w - c.at, 3 * HOUR);
  assert.ok(JSON.stringify((await reach.doc('frGrant/' + a.uid).get()).data()).includes(x.id)); await assert.rejects(call(a, { op: 'frScenario', s: 'undecl', npc: x.id }), e => e.code === 'fr_scen_war');
});

test('a real region while ca1 is off: a war as it is today, whatever the save says', async () => {
  const [a, b] = [await user({ dc: 'ua' }), await user({ dc: 'ub' })]; await nation(db, a, 20, { reg: 'meridian' }); await nation(db, b, 20, { reg: 'meridian' });
  const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c', nd: 1 } } }); assert.equal((await warsOf(db, a))[b.uid].t, t);
  assert.deepEqual([(await db.collection('caCasus').limit(1).get()).size, (await db.doc(`caForces/${a.uid}/dec/${b.uid}`).get()).exists, (await db.doc('caPublic/' + a.uid).get()).exists], [0, false, false]);
  const r = await referee(a, { op: 'battle', c: 5, d: b.uid, p: 0.5, h: [] }).catch(e => ({ why: e.code })); assert.notEqual(r.why, 'wait', JSON.stringify(r));
});
