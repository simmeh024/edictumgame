// The go-live switch on the emulators (functions/ca-golive.js, docs/forbidden-reach.md › 15; part 0, PR 15; #777):
//   - only an admin: a player, a moderator and a test account are refused, and the moderator preview too;
//   - as deployed (no part ready): the dry run writes nothing in either database, not even the audit log; the press is
//     refused and writes nothing either; the presses are listed;
//   - with a part made ready here, in this process: a press for now runs its steps, then turns its switch on beside the
//     switches already on, and logs it; it runs once, pressed twice at once or run again; a part already on refuses a
//     new press;
//   - a press set for a time waits in the queue, and the clock fires it once, in its minute; cancelled, it never does;
//   - a step that fails keeps the switch off and frees the part for a new press; a press that stopped half-way is marked
//     failed by the clock; a press that does not match its dry run (its digest) is refused.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const MIN = 60000;

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const C = await import('../functions/ca-golive.js');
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
const changed = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k)).sort();
/* a refusal: through the callable its code is details.code (call above); in this process, an HttpsError's details.code */
async function refused(p, re) { await assert.rejects(p, e => { assert.match([e.code, e.details?.code, e.message].filter(Boolean).join(' '), re); return true; }); }
async function wipe(col) { for (const r of await real.collection(col).listDocuments()) await r.delete(); }
async function clean() {
  await real.doc(G.CA_DOC).delete();
  await wipe(C.CA_GO_COL);
  await wipe('caTest/runs/r');
  G.caForget();
}
const audits = async target => (await real.collection('adminAudit').where('target', '==', target).get()).docs.map(d => d.get('action')).sort();
const switches = async () => { const s = await real.doc(G.CA_DOC).get(); return s.exists ? s.data() : null; };

/* a part made ready for the test, with a step that records each of its runs as a document of caTest/runs/r */
const runs = async () => { const out = {}; for (const d of (await real.collection('caTest/runs/r').get()).docs) out[d.get('p')] = (out[d.get('p')] || 0) + 1; return out; };
const counting = (lines = ['the nations are counted']) => ({
  id: 'count', label: 'Count the runs',
  dry: async ctx => ({ ok: true, lines: [...lines, `${ctx.nations.total} nations`] }),
  run: async ctx => { await real.collection('caTest/runs/r').add({ p: ctx.part }); return { lines: ['counted'] }; },
});
const failing = { id: 'boom', label: 'A step that fails', dry: async () => ({ ok: true, lines: [] }), run: async () => { throw new Error('the depot is on fire'); } };
const plansWith = over => ({ ...C.CA_GOLIVE, ...Object.fromEntries(Object.entries(over).map(([k, steps]) => [k, { ready: true, steps }])) });

let admin, player, mod, tester;
before(async () => {
  admin = await user({ admin: true });
  player = await user();
  mod = await user({ mod: true });
  tester = await user({ frt: admin.uid, frr: 1, fra: 1 });
  for (const [uid, reg, name] of [[admin.uid, 'meridian', 'Golive Admin'], [player.uid, 'meridian', 'Golive Player'], [mod.uid, 'greywater', 'Golive Mod']])
    await real.doc('nations/' + uid).set({ v: 1, reg, name, pop: 7.5, updatedAt: Date.now(), j: JSON.stringify({ reg, name }) });
  await clean();
});
beforeEach(clean);
after(clean);

test('only an admin: a player, a moderator, a test account and the moderator preview are refused', async () => {
  for (const op of C.CA_GO_OPS) {
    await refused(call(player, 'adminConsole', { op, parts: ['ca1'] }), /permission|Only Edictum admins/i);
    await refused(call(mod, 'adminConsole', { op, parts: ['ca1'] }), /permission|Only Edictum admins/i);
    await refused(call(tester, 'adminConsole', { op, parts: ['ca1'] }), /permission|Only Edictum admins/i);
    await refused(call(admin, 'adminConsole', { op, parts: ['ca1'], previewRole: 'moderator' }), /read-only/);
  }
});

test('as deployed: the dry run writes nothing, and a press is refused and writes nothing either', async () => {
  const a = await snapshot(real), ra = await snapshot(reach);
  const D = await call(admin, 'adminConsole', { op: 'caGoDry', parts: ['pa1', 'ca1'] });
  assert.deepEqual(D.parts, ['ca1', 'pa1'], 'in the gate’s order');
  assert.equal(D.ok, false);
  assert.equal(D.problems.filter(p => /not ready/.test(p)).length, 2, 'neither is ready');
  assert.deepEqual(D.plan.map(P => [P.part, P.on, P.ready, P.steps.length]), [['ca1', false, false, 0], ['pa1', false, false, 0]]);
  const meridian = (await real.collection('nations').where('reg', '==', 'meridian').count().get()).data().count;
  assert.equal(D.nations.regions.meridian, meridian, 'the nations of each region, counted');
  assert.ok(D.nations.total >= 3 && D.nations.npcs > 100);
  assert.equal(Object.keys(D.nations.regions).length, 27, 'the real regions, and not the Reach');
  assert.match(D.digest, /^[0-9a-f]{16}$/);
  assert.match(D.server.build, /^[0-9a-f]{10}$/);
  await refused(call(admin, 'adminConsole', { op: 'caGoPress', parts: ['ca1', 'pa1'], at: 0, digest: D.digest }), /ca_not_ready/);
  await refused(call(admin, 'adminConsole', { op: 'caGoDry', parts: ['ca9'] }), /ca_part/);
  await refused(call(admin, 'adminConsole', { op: 'caGoPress', parts: ['ca1'], at: Date.now() + 5000, digest: D.digest }), /ca_when/);
  assert.deepEqual(changed(a, await snapshot(real)), [], 'the real world’s database is as it was');
  assert.deepEqual(changed(ra, await snapshot(reach)), [], 'and the Reach’s');
  const L = await call(admin, 'adminConsole', { op: 'caGoList' });
  assert.deepEqual(L.presses, []);
  assert.equal(Object.values(L.switches).filter(Boolean).length, 0);
});

test('a press for now: its steps, then its switch beside the others, logged, once', async () => {
  await real.doc(G.CA_DOC).set({ parts: { pa1: true }, t: 1 });
  const plans = plansWith({ ca7: [counting()] }), now = Date.now();
  const a = await snapshot(reach);
  const D = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now });
  assert.equal(D.ok, true, D.problems.join(' '));
  assert.match(D.plan[0].steps[0].lines.join(' '), /nations/);
  const r = await C.caGoPress(real, admin.uid, 'Golive Admin', { parts: ['ca7'], at: 0, digest: D.digest }, { plans, now });
  assert.equal(r.state, 'done', r.error);
  assert.deepEqual(r.results.map(x => [x.part, x.on]), [['ca7', true]]);
  const sw = await switches();
  assert.deepEqual(G.caPartsOf(sw), { ...Object.fromEntries(Object.keys(G.CA_PARTS).map(k => [k, false])), ca7: true, pa1: true }, 'its own switch, and the one already on');
  assert.ok(sw.since.ca7 >= now && sw.t >= now);
  assert.deepEqual(await runs(), { ca7: 1 });
  assert.deepEqual(await audits(r.id), ['ca_golive_done', 'ca_golive_pressed']);
  assert.deepEqual(await audits('ca7'), ['ca_part_on']);
  const p = (await real.doc(C.CA_GO_COL + '/' + r.id).get()).data();
  assert.equal(p.by, admin.uid); assert.equal(p.byName, 'Golive Admin'); assert.equal(p.now, true);
  assert.deepEqual(C.caGoQueue((await real.doc(C.CA_GO_NEXT).get()).data()), [], 'nothing left waiting');
  /* run again, by the clock or anyone: it was taken */
  const again = await C.caGoRun(real, r.id, { plans, now: now + MIN });
  assert.equal(again.already, true);
  assert.deepEqual(await runs(), { ca7: 1 });
  /* and a new press for a part already on is refused at the dry run */
  const D2 = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now: now + MIN });
  assert.equal(D2.ok, false);
  assert.match(D2.problems.join(' '), /ca7 is already on/);
  await refused(C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at: 0, digest: D2.digest }, { plans, now: now + MIN }), /ca_not_ready/);
  /* the gate sees it: the part is on in a real region now */
  G.caForget();
  assert.equal(G.caOn('meridian', 'ca7', await G.caParts(real)), true);
  assert.equal(G.caOn('meridian', 'ca6', await G.caParts(real)), false);
  assert.deepEqual(changed(a, await snapshot(reach)), [], 'nothing in the Reach');
  /* the portal's list */
  const L = await C.caGoList(real);
  assert.deepEqual(L.presses.map(x => [x.id, x.state]), [[r.id, 'done']]);
  assert.ok(L.since.ca7 > 0 && L.switches.ca7 === true);
});

test('pressed twice at once, it is one press', async () => {
  const plans = plansWith({ ca7: [counting()] }), now = Date.now();
  const D = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now });
  const both = await Promise.allSettled([1, 2].map(() => C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at: 0, digest: D.digest }, { plans, now })));
  assert.ok(both.some(x => x.status === 'fulfilled' && x.value.state === 'done'), JSON.stringify(both));
  for (const x of both) if (x.status === 'rejected') assert.match(String(x.reason.details?.code), /ca_pending|ca_not_ready|ca_changed/);
  assert.deepEqual(await runs(), { ca7: 1 }, 'its steps ran once');
  assert.equal((await real.collection(C.CA_GO_COL).listDocuments()).filter(d => d.id !== '_next').length, 1, 'one press recorded');
  assert.equal((await switches()).parts.ca7, true);
});

test('a press set for a time waits, and the clock fires it once, in its minute', async () => {
  const plans = plansWith({ ca7: [counting()] }), now = Date.now(), at = now + 5 * MIN;
  const D = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now });
  const r = await C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at, digest: D.digest }, { plans, now });
  assert.equal(r.state, 'scheduled');
  assert.deepEqual(C.caGoQueue((await real.doc(C.CA_GO_NEXT).get()).data()), [{ id: r.id, at, parts: ['ca7'] }]);
  assert.deepEqual(await audits(r.id), ['ca_golive_scheduled']);
  /* another press for the same part is refused while it waits */
  const D2 = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now: now + 1000 });
  assert.equal(D2.ok, false);
  assert.match(D2.problems.join(' '), /ca7 already has a press waiting/);
  assert.equal(D2.plan[0].pending, r.id);
  assert.deepEqual(await C.caGoClock({ db: real, now: at - MIN, plans }), { status: 'idle' }, 'not yet');
  assert.equal(await switches(), null, 'nothing changed before its time');
  const ran = await C.caGoClock({ db: real, now: at, plans });
  assert.deepEqual(ran, { status: 'ran', ran: [{ id: r.id, state: 'done', already: false }] });
  assert.equal((await switches()).parts.ca7, true);
  assert.deepEqual(await C.caGoClock({ db: real, now: at + MIN, plans }), { status: 'idle' }, 'once');
  assert.deepEqual(await runs(), { ca7: 1 });
  assert.deepEqual(await audits(r.id), ['ca_golive_done', 'ca_golive_scheduled']);
  /* an empty queue costs the clock one read and nothing else */
  const a = await snapshot(real);
  assert.deepEqual(await C.caGoClock({ db: real, now: at + 2 * MIN, plans }), { status: 'idle' });
  assert.deepEqual(changed(a, await snapshot(real)), []);
});

test('cancelled before its time, it never goes live', async () => {
  const plans = plansWith({ ca7: [counting()] }), now = Date.now(), at = now + 10 * MIN;
  const D = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now });
  const r = await C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at, digest: D.digest }, { plans, now });
  const c = await call(admin, 'adminConsole', { op: 'caGoCancel', id: r.id });
  assert.equal(c.state, 'cancelled');
  assert.deepEqual(await C.caGoClock({ db: real, now: at, plans }), { status: 'idle' });
  assert.equal(await switches(), null);
  assert.deepEqual(await runs(), {});
  assert.deepEqual(await audits(r.id), ['ca_golive_cancelled', 'ca_golive_scheduled']);
  await refused(call(admin, 'adminConsole', { op: 'caGoCancel', id: r.id }), /ca_not_waiting/);
  await refused(call(admin, 'adminConsole', { op: 'caGoCancel', id: 'nope' }), /ca_press/);
  /* the part is free again: a new dry run and a new press */
  const D2 = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now: now + MIN });
  assert.equal(D2.ok, true, D2.problems.join(' '));
});

test('a step that fails keeps the switch off, and the part can be pressed again', async () => {
  const now = Date.now();
  let plans = plansWith({ ca6: [counting(), failing] });
  const D = await C.caGoDry(real, { parts: ['ca6'] }, { plans, now });
  const r = await C.caGoPress(real, admin.uid, '', { parts: ['ca6'], at: 0, digest: D.digest }, { plans, now });
  assert.equal(r.state, 'failed');
  assert.match(r.error, /the depot is on fire/);
  assert.match(r.error, /its switch stayed off/);
  assert.equal(await switches(), null, 'the switch stayed off');
  assert.deepEqual(await audits(r.id), ['ca_golive_failed', 'ca_golive_pressed']);
  assert.deepEqual(C.caGoQueue((await real.doc(C.CA_GO_NEXT).get()).data()), []);
  /* mended, and pressed again: the steps run again (they must be safe to), then the switch */
  plans = plansWith({ ca6: [counting()] });
  const D2 = await C.caGoDry(real, { parts: ['ca6'] }, { plans, now: now + 20000 });
  const r2 = await C.caGoPress(real, admin.uid, '', { parts: ['ca6'], at: 0, digest: D2.digest }, { plans, now: now + 20000 });
  assert.notEqual(r2.id, r.id, 'a new press');
  assert.equal(r2.state, 'done');
  assert.deepEqual(await runs(), { ca6: 2 });
  assert.equal((await switches()).parts.ca6, true);
});

test('several parts: in order, and a failure stops the rest', async () => {
  const now = Date.now(), plans = plansWith({ ca6: [counting()], ca7: [failing], pa1: [counting()] });
  const D = await C.caGoDry(real, { parts: ['pa1', 'ca7', 'ca6'] }, { plans, now });
  assert.deepEqual(D.parts, ['ca6', 'ca7', 'pa1']);
  const r = await C.caGoPress(real, admin.uid, '', { parts: D.parts, at: 0, digest: D.digest }, { plans, now });
  assert.equal(r.state, 'failed');
  assert.deepEqual(r.results.map(x => [x.part, !!x.on, !!x.error]), [['ca6', true, false], ['ca7', false, true]]);
  assert.deepEqual(G.caPartsOf(await switches()).ca6, true);
  assert.deepEqual([G.caPartsOf(await switches()).ca7, G.caPartsOf(await switches()).pa1], [false, false]);
  assert.deepEqual(await runs(), { ca6: 1 });
});

test('a press that does not match its dry run is refused', async () => {
  const plans = plansWith({ ca7: [counting()] }), now = Date.now();
  const D = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now });
  await refused(C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at: 0, digest: 'deadbeefdeadbeef' }, { plans, now }), /ca_changed/);
  await refused(C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at: 0 }, { plans, now }), /ca_changed/);
  /* the step list changed under the admin (a new build): the digest no longer matches */
  const other = plansWith({ ca7: [counting(), { ...counting(), id: 'count2' }] });
  await refused(C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at: 0, digest: D.digest }, { plans: other, now }), /ca_changed/);
  assert.equal(await switches(), null);
  assert.deepEqual(await runs(), {});
});

test('a press set for a time meets a build in which its part is not ready: nothing goes live', async () => {
  const plans = plansWith({ ca7: [counting()] }), now = Date.now(), at = now + 3 * MIN;
  const D = await C.caGoDry(real, { parts: ['ca7'] }, { plans, now });
  const r = await C.caGoPress(real, admin.uid, '', { parts: ['ca7'], at, digest: D.digest }, { plans, now });
  const ran = await C.caGoClock({ db: real, now: at });
  assert.equal(ran.ran[0].state, 'failed');
  assert.equal(await switches(), null);
  assert.match((await real.doc(C.CA_GO_COL + '/' + r.id).get()).get('error'), /not ready in this server build/);
});

test('a press that stopped half-way is marked failed, by the clock or an admin', async () => {
  const now = Date.now(), id = 'g' + '0'.repeat(19), id2 = 'g' + '1'.repeat(19);
  await real.doc(C.CA_GO_COL + '/' + id).set({ parts: ['ca7'], at: now - 30 * MIN, by: admin.uid, t: now - 30 * MIN, state: 'running', runAt: now - 20 * MIN });
  await real.doc(C.CA_GO_COL + '/' + id2).set({ parts: ['ca6'], at: now - 30 * MIN, by: admin.uid, t: now - 30 * MIN, state: 'running', runAt: now - 20 * MIN });
  await real.doc(C.CA_GO_NEXT).set({ q: [{ id, at: now - 30 * MIN, parts: ['ca7'] }, { id: id2, at: now - 30 * MIN, parts: ['ca6'] }], t: now });
  /* the portal is told which have stopped, by the server's clock */
  assert.deepEqual((await C.caGoList(real)).presses.map(p => [p.id, p.state, p.stale]).sort(), [[id, 'running', true], [id2, 'running', true]]);
  /* one still running a moment ago is left alone */
  assert.equal((await C.caGoRun(real, id, { now: now - 15 * MIN })).already, true);
  assert.equal((await real.doc(C.CA_GO_COL + '/' + id).get()).get('state'), 'running');
  const c = await call(admin, 'adminConsole', { op: 'caGoCancel', id: id2 });
  assert.equal(c.state, 'failed');
  const ran = await C.caGoClock({ db: real, now });
  assert.deepEqual(ran.ran.map(x => [x.id, x.state]), [[id, 'failed']]);
  for (const x of [id, id2]) assert.equal((await real.doc(C.CA_GO_COL + '/' + x).get()).get('state'), 'failed');
  assert.deepEqual(C.caGoQueue((await real.doc(C.CA_GO_NEXT).get()).data()), []);
  assert.deepEqual(await audits(id), ['ca_golive_failed']);
  assert.equal(await switches(), null);
});
