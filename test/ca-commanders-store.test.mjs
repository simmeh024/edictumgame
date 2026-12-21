// Commanders and the slot rule on the emulators (functions/ca-cmd.js, functions/ca-divisions.js, docs/ca-commanders.md;
// #801):
//   - a promotion: the merit counted in the Reach's days (a quarter of a real one), the next rank from now with the merit
//     beyond what it needed, the record's revision one up and its other fields kept, sealed in the ledger (kind cmd);
//   - refused: not earned yet, the top rank, an older revision, no such division, a bad request, no nation, no sign-in;
//     nothing written;
//   - a new division gets its commander from the server, never named as another of the nation's;
//   - a readiness raise banks training merit, and the promotion it brings sooner;
//   - the slot rule at the server: a Brigadier's fifth slot when the division has its own (div.slots raised), and
//     battalions beyond a division's slots written back into its base's reserve at the next change;
//   - a real region's nation is refused (ca_off) while ca1 is off, directly and through the callable; a test account
//     promotes through the civic callable, in the Forbidden Reach's own database alone.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const O = await import('../functions/ca-cmd.js');
const Q = await import('../functions/ca-cmd-core.js');
const R = await import('../functions/ca-ready.js');
const RK = await import('../functions/ca-ready-core.js');
const Dv = await import('../functions/ca-divisions.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const db = DB.defaultDb(), reach = DB.frDb();

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, { 'content-type': 'application/json', authorization: 'Bearer owner' })).status, 200);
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
const UIDS = ['ccmA', 'ccmB'];
const DAY = Q.CMD_DAY, REACH_DAY = DAY / 4;
const RICH = { timber: 99999, iron: 99999, goods: 99999, gold: 999 };
let paid = 0;
const payId = () => 'cbCmd' + String(++paid).padStart(7, '0');
async function nation(d, uid, rec = {}, reg = 'forbidden') { await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, ...rec }) }); }
async function base(d, uid, id, lv, more = {}) {
  await d.doc(`caForces/${uid}/bas/${id}`).set({ c: 0, k: 'fort', w: 'Ardent', nm: 'Fort ' + id, lv, at: 10, reg: 'forbidden', v: 1, t: 10, bb: {}, ...more });
}
const slot = (m, n, x = 0) => ({ m, x, pk: n, u: { 1: n }, wc: 0 });
/* an army record: division D1 at base B1 with its commander c (none: a Colonel named from its id), the units in the ledger */
async function army(d, uid, c = null, s = [slot('boltRifle', 60)], more = {}, built = { boltRifle: 60 }) {
  await F.forcesRef(d, uid).set({ div: { D1: { b: 'B1', n: 1, at: 0, ...(c ? { c } : {}), s } }, rv: 5, bm: { B1: 60 }, v: 1, t: 1, reg: 'forbidden', ...more });
  await L.ledgerAppend(d, { uid, reg: 'forbidden', parts: {}, o: 'test', entries: Object.entries(built).map(([m, c]) => ({ k: 'build', m, mk: 1, c })) });
}
const armyOf = async (d, uid) => (await F.forcesRef(d, uid).get()).data();
const entries = async (d, uid) => (await L.ledgerEntries(d, uid)).entries;
const up = (uid, rv, now, d = 'D1') => O.caCmdOp(db, { uid }, { rv, d }, now);
async function clean() {
  for (const d of [db, reach]) for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); }
  await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
before(clean);
beforeEach(async () => { await clean(); for (const u of UIDS) await nation(db, u); });
after(clean);

test('a promotion: merit in the Reach’s days, the next rank from now with what is left over, one revision up, sealed', async () => {
  const c = { nm: 'Vera Wren', r: 5, t: 1000, m: 1 };
  await base(db, 'ccmA', 'B1', 1); await army(db, 'ccmA', c);
  /* 5 days for Brigadier: 1 banked and 6 Reach days of service (a day and a half of real time) make 7, 2 left over */
  const now = 1000 + 6 * REACH_DAY + 5, n0 = (await entries(db, 'ccmA')).length;
  const r = await up('ccmA', 5, now);
  assert.deepEqual({ ...r, sealed: undefined }, { ok: true, rv: 6, id: 'D1', c: { nm: 'Vera Wren', r: 6, t: now, m: 2 }, rank: 'Brigadier', sealed: undefined });
  const a = await armyOf(db, 'ccmA');
  assert.deepEqual(a.div.D1, { b: 'B1', n: 1, at: 0, c: { nm: 'Vera Wren', r: 6, t: now, m: 2 }, s: [slot('boltRifle', 60)] });
  assert.equal(a.rv, 6); assert.deepEqual(a.bm, { B1: 60 }, 'its other fields kept'); assert.equal(a.reg, 'forbidden');
  const E = await L.ledgerEntries(db, 'ccmA');
  assert.equal(E.entries.length, n0 + 1);
  assert.deepEqual([E.entries.at(-1)].map(e => [e.k, e.x, e.v, e.o]), [['cmd', 'D1', 6, 'caCmdUp']]);
  assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds');
  /* Major General needs 10 more days in the new rank */
  await assert.rejects(up('ccmA', 6, now + 7 * REACH_DAY), refused('ca_cmd_merit'));
  const r7 = await up('ccmA', 6, now + 8 * REACH_DAY);
  assert.equal(r7.c.r, 7); assert.equal(r7.rank, 'Major General');
});

test('refused: not earned, the top rank, an older revision, no such division, a bad request, no nation, no sign-in; nothing written', async () => {
  await base(db, 'ccmA', 'B1', 1); await army(db, 'ccmA', { nm: 'Vera Wren', r: 5, t: 0, m: 0 });
  const a0 = await armyOf(db, 'ccmA'), n0 = (await entries(db, 'ccmA')).length;
  await assert.rejects(up('ccmA', 5, 4 * REACH_DAY), refused('ca_cmd_merit'));
  await assert.rejects(up('ccmA', 4, 9 * REACH_DAY), e => refused('ca_cmd_stale')(e) && e.details.rv === 5, 'drawn from an older record');
  await assert.rejects(up('ccmA', 5, 9 * REACH_DAY, 'D9'), refused('ca_cmd_none'));
  for (const d of [{ rv: 5 }, { rv: -1, d: 'D1' }, { rv: 5, d: 'a/b' }, { rv: 5, d: 'constructor' }, null])
    await assert.rejects(O.caCmdOp(db, { uid: 'ccmA' }, d), refused('ca_cmd_bad'), JSON.stringify(d));
  await assert.rejects(O.caCmdOp(db, null, { rv: 5, d: 'D1' }), e => e.code === 'unauthenticated');
  await db.doc('nations/ccmB').delete();
  await assert.rejects(O.caCmdOp(db, { uid: 'ccmB' }, { rv: 0, d: 'D1' }), refused('ca_cmd_nation'), 'no nation');
  assert.deepEqual(await armyOf(db, 'ccmA'), a0);
  assert.equal((await entries(db, 'ccmA')).length, n0);
  /* a General is the top */
  await army(db, 'ccmB', { nm: 'Ida Wren', r: 9, t: 0, m: 0 });
  await nation(db, 'ccmB');
  await assert.rejects(up('ccmB', 5, 9e12), refused('ca_cmd_top'));
});

test('a new division gets its commander from the server: a Colonel, never named as another of the nation’s', async () => {
  await base(db, 'ccmA', 'B1', 5);
  await army(db, 'ccmA', null, [slot('boltRifle', 10)], { rs: { B1: [slot('boltRifle', 50)] } });
  const r = await Dv.caDivOp(db, { uid: 'ccmA' }, 'caDivNew', { rv: 5, b: 'B1', take: [{ i: 0, u: { 1: 5 } }] }, 2000);
  const a = await armyOf(db, 'ccmA'), c = a.div[r.id].c;
  assert.deepEqual(c, { nm: Q.cmdName(r.id, [Q.cmdName('D1', [])]), r: 5, t: 2000, m: 0 });
  assert.notEqual(c.nm, Q.cmdName('D1', []), 'not D1’s');
  assert.equal(a.div.D1.c, undefined, 'D1 keeps reading as before: none written for it');
});

test('a readiness raise banks training, and the promotion comes sooner', async () => {
  const cfg = await C.caCfgLoad(), P = RK.rdPrice(cfg.vals, 2), pay = payId();
  await base(db, 'ccmA', 'B1', 1); await army(db, 'ccmA', { nm: 'Vera Wren', r: 5, t: 0, m: 0 });
  await nation(db, 'ccmA', { cbe: { id: pay, r: { ...RICH, ...P }, t: 1 } });
  await R.caReadyOp(db, { uid: 'ccmA' }, { rv: 5, d: 'D1', pay }, 1000);
  assert.deepEqual((await armyOf(db, 'ccmA')).div.D1.c, { nm: 'Vera Wren', r: 5, t: 0, m: cfg.vals['cmd.train'] });
  /* 3 banked: Brigadier after 2 days of service, not 5 */
  await assert.rejects(up('ccmA', 6, 2 * REACH_DAY - 1), refused('ca_cmd_merit'));
  assert.equal((await up('ccmA', 6, 2 * REACH_DAY)).c.r, 6);
});

test('the slot rule at the server: a promotion’s extra slot, and battalions beyond the slots written back into the reserve', async () => {
  await base(db, 'ccmA', 'B1', 5);
  const four = [slot('boltRifle', 10), slot('boltRifle', 10, 1), slot('boltRifle', 10, 2), slot('boltRifle', 10, 3)];
  await army(db, 'ccmA', { nm: 'Vera Wren', r: 6, t: 0, m: 0 }, four, { rs: { B1: [slot('landship', 20)] } }, { boltRifle: 40, landship: 20 });
  /* div.slots 4 (the default): the Brigadier's fifth slot waits for division upgrades (the unit tests cover 8) */
  await assert.rejects(Dv.caDivOp(db, { uid: 'ccmA' }, 'caDivMove', { rv: 5, from: { b: 'B1', i: 0 }, to: { d: 'D1' }, u: { 1: 5 } }), refused('ca_div_slots'));
  /* a record that holds more battalions than its slots (written by an older rule, or a commander lost later): the next
     change writes the extras back into the base's reserve, with their experience, and no unit is lost */
  await army(db, 'ccmB', { nm: 'Ida Wren', r: 5, t: 0, m: 0 }, [...four, slot('landship', 20, 2)], { rs: { B1: [slot('landship', 5)] } }, { boltRifle: 40, landship: 25 });
  await base(db, 'ccmB', 'B1', 5);
  const r = await Dv.caDivOp(db, { uid: 'ccmB' }, 'caDivMove', { rv: 5, from: { d: 'D1', i: 0 }, to: { b: 'B1' }, u: { 1: 1 } });
  assert.equal(r.ok, true);
  const a = await armyOf(db, 'ccmB');
  assert.deepEqual(a.div.D1.s.map(s => [s.m, s.x, s.u[1]]), [['boltRifle', 0, 9], ['boltRifle', 1, 10], ['boltRifle', 2, 10], ['boltRifle', 3, 10]]);
  assert.deepEqual(a.rs.B1.map(s => [s.m, s.x, s.u[1]]), [['landship', 0, 5], ['landship', 2, 20], ['boltRifle', 0, 1]], 'the Veteran landships wait in the reserve');
  assert.deepEqual(a.div.D1.c, { nm: 'Ida Wren', r: 5, t: 0, m: 0 }, 'the commander kept');
});

test('a real region’s nation: refused while ca1 is off, through the callable too, and nothing written', async () => {
  await nation(db, 'ccmA', {}, 'meridian');
  await assert.rejects(up('ccmA', 0, Date.now()), refused('ca_off'));
  assert.equal((await F.forcesRef(db, 'ccmA').get()).exists, false);
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable commander' });
  try {
    await assert.rejects(call(u, 'civic', { op: 'caCmdUp', rv: 0, d: 'D1' }), e => e.code === 'ca_off');
    assert.equal((await F.forcesRef(db, u.uid).get()).exists, false);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

test('a test account promotes a commander through the civic callable, in the Forbidden Reach’s own database and nowhere else', async () => {
  const holder = await user(), t = await user({ frt: holder.uid });
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach staff', j: JSON.stringify({ name: 'Reach staff' }) });
  await base(reach, t.uid, 'B1', 1); await army(reach, t.uid, { nm: 'Vera Wren', r: 5, t: Date.now() - 6 * REACH_DAY, m: 0 });
  try {
    const r = await call(t, 'civic', { op: 'caCmdUp', rv: 5, d: 'D1' });
    assert.equal(r.ok, true); assert.equal(r.c.r, 6); assert.equal(r.rv, 6); assert.equal(r.rank, 'Brigadier');
    assert.equal((await armyOf(reach, t.uid)).div.D1.c.r, 6);
    assert.equal((await entries(reach, t.uid)).at(-1).k, 'cmd');
    for (const p of ['caForces/' + t.uid, 'caLedger/' + t.uid]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
  } finally {
    await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete();
  }
});
