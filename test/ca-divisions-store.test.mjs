// Divisions, on the emulators (functions/ca-divisions.js, docs/ca-divisions.md; #800):
//   - forming a division writes the nation's army record (caForces/{uid}) with its revision one up, seals the change in
//     its ledger (an entry of kind div) and leaves the ledger's counts as they were;
//   - a request drawn from an older revision is refused, and so are a second division at an Outpost and a battalion the
//     base's reserve does not have; nothing is written;
//   - moving units averages experience by count and keeps the record's other fields; disbanding puts the battalions
//     back in the reserve;
//   - a record that claims more than the ledger holds is written back held to it;
//   - two changes at once from the same revision: one goes through, the other is refused;
//   - a real region's nation is refused (ca_off) while ca1 is off, directly and through the callable, with nothing
//     written; a test account changes its divisions through the civic callable in the Forbidden Reach's own database and
//     nowhere else.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const Dv = await import('../functions/ca-divisions.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const Q = await import('../functions/ca-cmd-core.js');
const db = DB.defaultDb(), reach = DB.frDb();

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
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
const code = e => e && e.details && e.details.code;
const refused = c => e => code(e) === c || e.code === c;
const UIDS = ['cdvA', 'cdvB'];
const slot = (m, n, o = {}) => ({ m, x: 0, pk: n, u: { 1: n }, wc: 0, ...o });
async function nation(d, uid, reg = 'forbidden') { await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid }); }
/* a base as functions/ca-bases.js writes it: an Outpost (lv 1) holds one division, a Camp (lv 2) two */
async function base(d, uid, id, lv, at) { await d.doc(`caForces/${uid}/bas/${id}`).set({ c: at, k: 'camp', w: 'Marrow', nm: 'Camp ' + id, lv, at, reg: 'forbidden', v: 1, t: at }); }
const build = (d, uid, units) => L.ledgerAppend(d, { uid, reg: 'forbidden', parts: {}, o: 'test', entries: Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })) });
const army = async (d, uid) => { const s = await d.doc('caForces/' + uid).get(); return s.exists ? s.data() : null; };
const ledger = async (d, uid) => L.ledgerEntries(d, uid);
const op = (uid, name, data, now) => Dv.caDivOp(db, { uid }, name, data, now);
const TAKE = [{ i: 0, u: { 1: 60 } }, { i: 1, u: { 1: 40 } }];
async function clean() {
  for (const d of [db, reach]) for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); }
  await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
before(clean);
beforeEach(async () => {
  await clean();
  await nation(db, 'cdvA');
  await base(db, 'cdvA', 'B1', 1, 10);
  await base(db, 'cdvA', 'B2', 2, 20);
  await build(db, 'cdvA', { boltRifle: 130, landship: 45 });
});
after(clean);

test('forming: the record written with its revision, the change sealed in the ledger, the counts as they were', async () => {
  const before = await ledger(db, 'cdvA');
  const r = await op('cdvA', 'caDivNew', { rv: 0, b: 'B1', take: TAKE }, 1000);
  assert.equal(r.ok, true); assert.equal(r.rv, 1); assert.match(r.id, /^[A-Za-z0-9]{20}$/);
  const a = await army(db, 'cdvA');
  assert.equal(a.rv, 1); assert.equal(a.reg, 'forbidden'); assert.equal(a.v, 1);
  /* with its commander (#801): a Colonel named from the division's id, in the rank from its forming */
  assert.deepEqual(a.div, { [r.id]: { b: 'B1', n: 1, at: 1000, c: { nm: Q.cmdName(r.id, []), r: 5, t: 1000, m: 0 }, s: [slot('boltRifle', 60), slot('landship', 40)] } });
  assert.deepEqual(a.rs, { B1: [slot('boltRifle', 70), slot('landship', 5)] }, 'the rest waits in the reserve, held there now');
  assert.deepEqual(r.army, { div: a.div, rs: a.rs }, 'the answer is the record');
  const after = await ledger(db, 'cdvA');
  assert.deepEqual(L.ledgerCounts(after.head), L.ledgerCounts(before.head), 'no unit made or lost');
  assert.equal(after.entries.length, before.entries.length + 1);
  const e = after.entries.at(-1);
  assert.deepEqual({ k: e.k, x: e.x, v: e.v, o: e.o, m: e.m }, { k: 'div', x: r.id, v: 'form', o: 'caDivNew', m: undefined });
  assert.equal(L.ledgerVerify(after.head, after.entries).ok, true, 'every seal holds');
});

test('refused: an older revision, a second division at an Outpost, a battalion the reserve lacks; nothing written', async () => {
  const r = await op('cdvA', 'caDivNew', { rv: 0, b: 'B1', take: TAKE });
  const a0 = await army(db, 'cdvA'), n0 = (await ledger(db, 'cdvA')).entries.length;
  await assert.rejects(op('cdvA', 'caDivNew', { rv: 0, b: 'B1', take: TAKE }), refused('ca_div_stale'));
  await assert.rejects(op('cdvA', 'caDivNew', { rv: 1, b: 'B1', take: [{ i: 0, u: { 1: 5 } }] }), refused('ca_div_room'));
  await assert.rejects(op('cdvA', 'caDivNew', { rv: 1, b: 'B2', take: [{ i: 0, u: { 1: 5 } }] }), refused('ca_div_slot'), 'nothing waits at the Camp');
  await assert.rejects(op('cdvA', 'caDivMove', { rv: 1, from: { b: 'B1', i: 0 }, to: { d: r.id, i: 0 }, u: { 1: 1 } }), refused('ca_div_full'));
  await assert.rejects(op('cdvA', 'caDivMove', { rv: 1, from: { b: 'B1', i: 0 }, to: { d: r.id }, u: { 1: 61 } }), refused('ca_div_full'));
  await assert.rejects(op('cdvA', 'caDivDisband', { rv: 1, d: 'nope' }), refused('ca_div_none'));
  await assert.rejects(op('cdvA', 'caDivMove', { rv: 1, from: { b: 'B1' }, to: { d: r.id }, u: { 1: 1 } }), refused('ca_div_bad'));
  await assert.rejects(op('cdvB', 'caDivNew', { rv: 0, b: 'B1', take: TAKE }), refused('ca_div_nation'), 'no nation');
  await assert.rejects(Dv.caDivOp(db, null, 'caDivNew', { rv: 0, b: 'B1', take: TAKE }), e => e.code === 'unauthenticated');
  assert.deepEqual(await army(db, 'cdvA'), a0);
  assert.equal((await ledger(db, 'cdvA')).entries.length, n0);
});

test('moving: experience averaged by count, the record’s other fields kept; disbanding: back to the reserve', async () => {
  await F.forcesRef(db, 'cdvA').set({ div: { V: { b: 'B1', n: 1, at: 5, s: [slot('boltRifle', 30, { x: 2, pk: 40 })] } }, rv: 7, bm: { B1: 60 }, v: 1, t: 1, reg: 'forbidden' });
  const r = await op('cdvA', 'caDivMove', { rv: 7, from: { b: 'B1', i: 0 }, to: { d: 'V', i: 0 }, u: { 1: 10 } });
  assert.equal(r.rv, 8);
  const a = await army(db, 'cdvA');
  assert.deepEqual(a.div.V.s, [{ m: 'boltRifle', x: 1.5, pk: 40, u: { 1: 40 }, wc: 0 }], '30 Veterans and 10 Green');
  assert.deepEqual(a.bm, { B1: 60 }, 'each base’s morale kept');
  assert.deepEqual(a.rs.B1.map(s => [s.m, s.u[1]]), [['boltRifle', 90], ['landship', 45]]);
  const e = (await ledger(db, 'cdvA')).entries.at(-1);
  assert.deepEqual([e.k, e.x, e.v, e.m, e.o], ['div', 'V', 'move', 'boltRifle', 'caDivMove']);
  /* disbanded: its battalion back in the reserve, a Veteran-and-a-half one of its own there */
  await op('cdvA', 'caDivDisband', { rv: 8, d: 'V' });
  const b = await army(db, 'cdvA');
  assert.deepEqual(b.div, {});
  assert.deepEqual(b.rs.B1.map(s => [s.m, s.x, s.u[1]]), [['boltRifle', 0, 90], ['landship', 0, 45], ['boltRifle', 1.5, 40]]);
  assert.equal(b.rv, 9);
  assert.equal((await ledger(db, 'cdvA')).entries.at(-1).v, 'disband');
});

test('a record that claims more than the ledger holds is written back held to it', async () => {
  await F.forcesRef(db, 'cdvA').set({ div: { X: { b: 'B1', n: 1, s: [slot('boltRifle', 999), slot('landship', 999)] } }, rs: { B1: [slot('landship', 500)] }, rv: 2, v: 1, t: 1, reg: 'forbidden' });
  await op('cdvA', 'caDivMove', { rv: 2, from: { d: 'X', i: 0 }, to: { b: 'B1' }, u: { 1: 30 } });
  const a = await army(db, 'cdvA');
  assert.deepEqual(a.div.X.s.map(s => [s.m, s.u[1]]), [['boltRifle', 100], ['landship', 45]]);
  assert.deepEqual(a.rs.B1.map(s => [s.m, s.u[1]]), [['boltRifle', 30]], 'the landships claimed in the reserve were never there');
});

test('two changes at once from the same revision: one goes through, the other is refused', async () => {
  const f = await op('cdvA', 'caDivNew', { rv: 0, b: 'B1', take: [{ i: 0, u: { 1: 20 } }] });
  const both = await Promise.allSettled([
    op('cdvA', 'caDivMove', { rv: 1, from: { b: 'B1', i: 0 }, to: { d: f.id, i: 0 }, u: { 1: 30 } }),
    op('cdvA', 'caDivMove', { rv: 1, from: { b: 'B1', i: 0 }, to: { d: f.id, i: 0 }, u: { 1: 30 } }),
  ]);
  assert.equal(both.filter(x => x.status === 'fulfilled').length, 1, JSON.stringify(both.map(x => x.status)));
  assert.ok(both.some(x => x.status === 'rejected' && refused('ca_div_stale')(x.reason)));
  const a = await army(db, 'cdvA');
  assert.equal(a.rv, 2); assert.equal(a.div[f.id].s[0].u[1], 50);
});

test('a real region’s nation, while ca1 is off: refused, nothing written', async () => {
  await nation(db, 'cdvB', 'meridian');
  await assert.rejects(op('cdvB', 'caDivNew', { rv: 0, b: 'B1', take: TAKE }), refused('ca_off'));
  assert.equal(await army(db, 'cdvB'), null);
  assert.equal((await L.ledgerRef(db, 'cdvB').get()).exists, false);
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable divisions' });
  try {
    for (const [name, data] of [['caDivNew', { rv: 0, b: 'B1', take: TAKE }], ['caDivMove', { rv: 0, from: { b: 'B1', i: 0 }, to: { b: 'B1' }, u: { 1: 1 } }], ['caDivDisband', { rv: 0, d: 'D' }]])
      await assert.rejects(call(u, 'civic', { op: name, ...data }), e => e.code === 'ca_off', name);
    assert.equal(await army(db, u.uid), null);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

test('a test account changes its divisions through the civic callable, in the Forbidden Reach’s own database and nowhere else', async () => {
  const holder = await user(), t = await user({ frt: holder.uid });
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach divisions' });
  await base(reach, t.uid, 'RB', 1, 10);
  await build(reach, t.uid, { boltRifle: 80, landship: 40 });
  try {
    const r = await call(t, 'civic', { op: 'caDivNew', rv: 0, b: 'RB', take: TAKE });
    assert.equal(r.ok, true); assert.equal(r.rv, 1);
    const a = await army(reach, t.uid);
    assert.deepEqual(a.div[r.id].s.map(s => [s.m, s.u[1]]), [['boltRifle', 60], ['landship', 40]]);
    assert.deepEqual(a.rs, { RB: [slot('boltRifle', 20)] });
    assert.equal((await ledger(reach, t.uid)).entries.at(-1).k, 'div');
    await assert.rejects(call(t, 'civic', { op: 'caDivNew', rv: 0, b: 'RB', take: TAKE }), e => e.code === 'ca_div_stale');
    const m = await call(t, 'civic', { op: 'caDivMove', rv: 1, from: { d: r.id, i: 1 }, to: { b: 'RB' }, u: { 1: 15 } });
    assert.equal(m.rv, 2);
    assert.equal(await army(db, t.uid), null, 'no army in the real world');
    assert.equal((await L.ledgerRef(db, t.uid).get()).exists, false, 'no ledger in the real world');
  } finally { await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete(); }
});
