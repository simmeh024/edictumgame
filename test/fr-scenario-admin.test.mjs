// The Forbidden Reach's scenario buttons on the emulators (functions/fr-scenario.js, docs/forbidden-reach.md › 13; part 0,
// PR 13; #776), through the Functions emulator's civic, as a tester's game calls it:
//   - refused for a real account (both databases unchanged), for a test account with no nation, for a computer nation
//     of a real region, for a scenario that does not exist;
//   - "Start a war with me": one grant in the Reach's database, nothing in the real world's; refused while at war (the
//     record, or a war grant the game has still to take) and under a non-aggression pact;
//   - "Besiege my capital": the siege a player's is, laid by the computer nation, and the war first when there is none;
//     the same siege asked again is the answer; three standing at once at most;
//   - "Offer me a pact": the computer nation's offer; the tester signs it (trAnswer reads no record for a computer
//     nation) or declines it; refused while at war, and once one is in force.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const HOUR = 3600000;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const S = await import('../functions/fr-scenario.js');
const DATA = (await import('../functions/civic-data.json', { with: { type: 'json' } })).default;
const real = DB.defaultDb(), reach = DB.frDb();
const [N1, N2, N3, N4, N5, N6] = DATA.hidden.npcs.slice(0, 6).map(x => ({ id: x.id, name: x.name }));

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
async function call(u, data) {
  const r = await fetch(FN + 'civic', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '198.51.100.' + (1 + (u.uid.charCodeAt(1) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
async function refused(p, re) { await assert.rejects(p, e => { assert.match(String(e.code || '') + ' ' + String(e.status || '') + ' ' + String(e.message || ''), re); return true; }); }
/* a holder's test account as frEnter leaves it, with its test nation in the Reach (or none); each one made is taken
   away again at the end (after), so a suite run after this one in the same emulators (the go-live reset counts every
   test nation of the Reach) finds the Reach as it was */
const made = [];
async function tester({ nation = true, rec = {} } = {}) {
  const holder = await user(), t = await user({ frt: holder.uid, frr: 1 });
  made.push({ uid: t.uid, holder: holder.uid });
  await real.doc('frOf/' + t.uid).set({ uid: holder.uid, t: Date.now() });
  await real.doc('frAcct/' + holder.uid).set({ uid: t.uid, t: Date.now(), at: Date.now() });
  const founded = Date.now() - HOUR;
  if (nation) await reach.doc('nations/' + t.uid).set({ v: 1, reg: 'forbidden', name: 'Test ' + t.uid.slice(0, 5), pop: 7.5, updatedAt: Date.now(),
    j: JSON.stringify({ reg: 'forbidden', name: 'Test ' + t.uid.slice(0, 5), capital: 'Teston', founded, ...rec }) });
  return Object.assign(t, { founded, name: 'Test ' + t.uid.slice(0, 5) });
}
const grants = async uid => { const s = await reach.doc('frGrant/' + uid).get(); return s.exists ? s.get('g') : []; };
const sieges = async uid => (await reach.collection('sieges').where('d', '==', uid).get()).docs.map(s => ({ id: s.id, ...s.data() }));
const tid = (k, a, b) => k + '_' + (a < b ? a + '_' + b : b + '_' + a);

before(async () => {
  await reach.doc('regionStatus/forbidden').set({ enabled: true, mode: 'open' }, { merge: true });
});
after(async () => {
  for (const { uid, holder } of made) {
    const docs = [reach.doc('nations/' + uid), reach.doc('frGrant/' + uid), real.doc('frOf/' + uid), real.doc('frAcct/' + holder), real.doc('nations/' + uid)];
    for (const q of [reach.collection('sieges').where('d', '==', uid), reach.collection('treaties').where('p', 'array-contains', uid)]) for (const d of (await q.get()).docs) docs.push(d.ref);
    await Promise.all(docs.map(r => r.delete()));
  }
});

test('refused for a real account, with both databases unchanged; for a test account with no nation; for a real region’s computer nation', async () => {
  const realUser = await user();
  made.push({ uid: realUser.uid, holder: realUser.uid });
  await real.doc('nations/' + realUser.uid).set({ v: 1, reg: 'meridian', name: 'Realland', j: JSON.stringify({ reg: 'meridian', name: 'Realland', capital: 'Realton', founded: 1 }) });
  for (const s of S.FR_SCEN_KEYS) await refused(call(realUser, { op: 'frScenario', s, npc: N1.id, c: 5 }), /fr_scen_real/);
  for (const db of [real, reach]) {
    assert.equal((await db.doc('frGrant/' + realUser.uid).get()).exists, false);
    assert.equal((await db.collection('sieges').where('d', '==', realUser.uid).get()).size, 0);
    assert.equal((await db.collection('treaties').where('p', 'array-contains', realUser.uid).get()).size, 0);
  }
  const none = await tester({ nation: false });
  await refused(call(none, { op: 'frScenario', s: 'war', npc: N1.id }), /fr_scen_nation/);
  const t = await tester();
  await refused(call(t, { op: 'frScenario', s: 'war', npc: 'npc-vellmark' }), /INVALID_ARGUMENT.*Forbidden Reach’s computer nations/);
  await refused(call(t, { op: 'frScenario', s: 'war', npc: '' }), /INVALID_ARGUMENT/);
  await refused(call(t, { op: 'frScenario', s: 'nuke', npc: N1.id }), /INVALID_ARGUMENT.*Choose a scenario/);
  assert.deepEqual(await grants(t.uid), []);
});

test('Start a war with me: one grant in the Reach, nothing in the real world; refused while at war, and under a pact', async () => {
  const t = await tester();
  const r = await call(t, { op: 'frScenario', s: 'war', npc: N1.id });
  assert.equal(r.ok, true); assert.equal(r.s, 'war'); assert.equal(r.npc, N1.id); assert.equal(r.name, N1.name);
  const g = await grants(t.uid);
  assert.equal(g.length, 1);
  assert.deepEqual({ ...g[0], t: 0 }, { id: r.id, k: 'war', npc: N1.id, nm: N1.name, t: 0, by: 'A scenario' });
  assert.ok(g[0].t > t.founded);
  assert.equal((await real.doc('frGrant/' + t.uid).get()).exists, false, 'nothing in the real world’s database');
  /* the grant waits for the game: at war already */
  await refused(call(t, { op: 'frScenario', s: 'war', npc: N1.id }), /fr_scen_war/);
  /* at war in the record */
  const w = await tester({ rec: { wars: { [N2.id]: { t: Date.now() - 1000, by: 1 } } } });
  await refused(call(w, { op: 'frScenario', s: 'war', npc: N2.id }), /fr_scen_war/);
  /* a war that ended in peace: a new one */
  const p = await tester({ rec: { wars: { [N2.id]: { t: Date.now() - 5000, by: 1 } }, peace: { [N2.id]: Date.now() - 1000 } } });
  assert.equal((await call(p, { op: 'frScenario', s: 'war', npc: N2.id })).ok, true);
  /* a non-aggression pact binds the two */
  await reach.doc('treaties/' + tid('nap', w.uid, N3.id)).set({ k: 'nap', reg: 'forbidden', p: [w.uid, N3.id].sort(), a: w.uid, b: N3.id, st: 'active', t: Date.now(), at: Date.now(), npc: true, f: {} });
  await refused(call(w, { op: 'frScenario', s: 'war', npc: N3.id }), /fr_scen_pact.*non-aggression pact binds/);
  await refused(call(w, { op: 'frScenario', s: 'siege', npc: N3.id, c: 9 }), /fr_scen_pact/);
});

test('Besiege my capital: the siege a player’s is, the war first, the same one asked again, three at most', async () => {
  const t = await tester();
  await refused(call(t, { op: 'frScenario', s: 'siege', npc: N1.id }), /INVALID_ARGUMENT.*capital is not on the map/);
  const r = await call(t, { op: 'frScenario', s: 'siege', npc: N1.id, c: 4242 });
  assert.equal(r.ok, true); assert.ok(r.war, 'declared war first');
  const L = await sieges(t.uid);
  assert.equal(L.length, 1);
  const x = L[0];
  assert.equal(x.id, r.id); assert.match(x.id, new RegExp('^' + N1.id + '_' + t.uid + '_\\d+$'));
  assert.deepEqual({ reg: x.reg, a: x.a, d: x.d, c: x.c, st: x.st, an: x.an, dn: x.dn, df: x.df, cn: x.cn, npc: x.npc },
    { reg: 'forbidden', a: N1.id, d: t.uid, c: 4242, st: 'on', an: N1.name, dn: t.name, df: t.founded, cn: 'Teston', npc: true });
  const g = await grants(t.uid);
  assert.deepEqual(g.map(e => [e.k, e.npc, e.id]), [['war', N1.id, r.war]]);
  /* the same siege asked again: the answer, and nothing new */
  const again = await call(t, { op: 'frScenario', s: 'siege', npc: N1.id, c: 4242 });
  assert.equal(again.again, true); assert.equal(again.id, r.id);
  assert.equal((await sieges(t.uid)).length, 1); assert.equal((await grants(t.uid)).length, 1);
  /* at war already (the grant waiting): the siege alone */
  const w2 = await call(t, { op: 'frScenario', s: 'war', npc: N2.id });
  const s2 = await call(t, { op: 'frScenario', s: 'siege', npc: N2.id, c: 4242 });
  assert.equal(s2.war, undefined);
  assert.deepEqual((await grants(t.uid)).map(e => e.id), [r.war, w2.id]);
  await call(t, { op: 'frScenario', s: 'siege', npc: N3.id, c: 4242 });
  await refused(call(t, { op: 'frScenario', s: 'siege', npc: N4.id, c: 4242 }), new RegExp(`fr_scen_many.*${S.FR_SIEGE_MAX_ON} sieges`));
  assert.equal((await sieges(t.uid)).length, 3);
  /* a siege laid at the nation before (founded since) no longer counts */
  const old = await tester();
  await reach.doc(`sieges/${N1.id}_${old.uid}_1`).set({ reg: 'forbidden', a: N1.id, d: old.uid, c: 1, t: Date.now() - 1000, st: 'on', df: 12345 });
  assert.equal((await call(old, { op: 'frScenario', s: 'siege', npc: N1.id, c: 1 })).again, undefined);
});

test('Offer me a pact: the computer nation’s offer, signed or declined; refused while at war and once in force', async () => {
  const t = await tester();
  const r = await call(t, { op: 'frScenario', s: 'pact', npc: N5.id });
  assert.equal(r.k, 'nap'); assert.equal(r.tid, tid('nap', t.uid, N5.id));
  const T = (await reach.doc('treaties/' + r.tid).get()).data();
  assert.deepEqual({ ...T, t: 0 }, { k: 'nap', reg: 'forbidden', p: [t.uid, N5.id].sort(), f: { [t.uid]: t.founded }, a: N5.id, b: t.uid, st: 'offered', t: 0, npc: true });
  assert.equal((await real.doc('treaties/' + r.tid).get()).exists, false, 'nothing in the real world’s database');
  assert.equal((await call(t, { op: 'frScenario', s: 'pact', npc: N5.id })).again, true);
  await refused(call(t, { op: 'frScenario', s: 'pact', npc: N5.id, k: 'alliance' }), /INVALID_ARGUMENT.*kind of treaty/);
  /* signed: in force, with no record of the computer nation read */
  assert.deepEqual(await call(t, { op: 'trAnswer', tid: r.tid, yes: true }), { ok: true, signed: true });
  const A = (await reach.doc('treaties/' + r.tid).get()).data();
  assert.equal(A.st, 'active'); assert.ok(A.at > 0); assert.deepEqual(A.f, { [t.uid]: t.founded });
  await refused(call(t, { op: 'frScenario', s: 'pact', npc: N5.id }), /fr_scen_exists.*in force already/);
  await refused(call(t, { op: 'frScenario', s: 'war', npc: N5.id }), /fr_scen_pact/);
  /* another kind, declined: gone */
  const d = await call(t, { op: 'frScenario', s: 'pact', npc: N5.id, k: 'trade' });
  assert.equal(d.k, 'trade');
  assert.deepEqual(await call(t, { op: 'trAnswer', tid: d.tid, yes: false }), { ok: true });
  assert.equal((await reach.doc('treaties/' + d.tid).get()).exists, false);
  /* at war: the computer nation signs nothing */
  await call(t, { op: 'frScenario', s: 'war', npc: N6.id });
  await refused(call(t, { op: 'frScenario', s: 'pact', npc: N6.id }), /fr_scen_peace/);
  /* an offer made before a war: signing it is refused once the war is in the record */
  const w = await tester({ rec: { wars: { [N6.id]: { t: Date.now(), by: 1 } } } });
  await reach.doc('treaties/' + tid('nap', w.uid, N6.id)).set({ k: 'nap', reg: 'forbidden', p: [w.uid, N6.id].sort(), f: {}, a: N6.id, b: w.uid, st: 'offered', t: Date.now() - 5000, npc: true });
  assert.deepEqual(await call(w, { op: 'trAnswer', tid: tid('nap', w.uid, N6.id), yes: true }), { ok: false, why: 'gone' });
  assert.equal((await reach.doc('treaties/' + tid('nap', w.uid, N6.id)).get()).exists, false);
});
