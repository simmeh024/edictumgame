// The go-live switch on the emulators (functions/ca-golive.js, docs/forbidden-reach.md › 15; part 0, PR 15; #777):
//   - only an admin: a player, a moderator and a test account are refused, and the moderator preview too;
//   - as deployed (no part ready): the dry run writes nothing in either database, not even the audit log; the press is
//     refused and writes nothing either; the presses are listed;
//   - with a part made ready here, in this process: a press for now runs its steps, then turns its switch on beside the
//     switches already on, and logs it; it runs once, pressed twice at once or run again; a part already on refuses a
//     new press;
//   - a press set for a time waits in the queue, and the clock fires it once, in its minute; cancelled, it never does;
//   - a step that fails keeps the switch off and frees the part for a new press; a press that stopped half-way is marked
//     failed by the clock; a press that does not match its dry run (its digest) is refused;
//   - turning a part back (#778): on, off and on again leaves every old field of the nations exactly as it was, and what
//     the part added is set aside, not deleted; the 48 hours, to the millisecond and through the console; the dry run
//     writes nothing and two confirmations are one turn-back; a failing turn-back step leaves the switch off and is run
//     again, and the part cannot go live until it has; a digest that no longer matches, a press under way, a part off.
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
  await wipe('caTest/forces/f');
  for (const id of RT) await real.doc('nations/' + id).delete();
  /* each test reads the log of its own parts: what earlier tests logged for them goes */
  for (const d of (await real.collection('adminAudit').where('target', 'in', Object.keys(G.CA_PARTS)).get()).docs) await d.ref.delete();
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
const plansWith = (over, backs = {}) => ({ ...C.CA_GOLIVE, ...Object.fromEntries(Object.entries(over).map(([k, steps]) => [k, { ready: true, steps, back: backs[k] || [] }])) });

/* turning back (#778): nations of the old war system, what going live adds beside their old fields, and a turn-back step */
const RT = ['ca-rt-1', 'ca-rt-2'];
const OLD = i => ({ v: 1, reg: 'meridian', name: 'Old Guard ' + i, pop: 9.25 + i, army: 40 + i, mil: { inf: 12, art: 3, lvl: [1, 2] },
  cities: [{ id: 'c1', n: 'Keep', pop: 1.5 }], updatedAt: 1700000000000 + i, j: JSON.stringify({ reg: 'meridian', army: 40 + i }) });
const muster = {
  id: 'muster', label: 'Muster Day (test)',
  dry: async () => ({ ok: true, lines: ['the old guard would be mustered'] }),
  run: async ctx => {
    for (const id of RT) {
      await real.doc('nations/' + id).set({ caM: { units: 3, part: ctx.part } }, { merge: true });
      await real.doc('caTest/forces/f/' + id).set({ units: 3, part: ctx.part });
    }
    return { lines: [RT.length + ' mustered'] };
  },
};
const keepSlots = {
  id: 'slots', label: 'Keep the freed city slots (test)',
  dry: async () => ({ ok: true, lines: ['0 slots freed'] }),
  run: async ctx => { await real.collection('caTest/runs/r').add({ p: 'back:' + ctx.part, kind: ctx.press.kind }); return { lines: ['kept'] }; },
};
const nation = async id => (await real.doc('nations/' + id).get()).data();
const oldOf = d => { const { caM, ...rest } = d; void caM; return rest; };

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

/* ── turning a part back (#778) ── */
test('on, off and on again: the old fields exactly as they were, and what the part added set aside, not deleted', async () => {
  for (const [i, id] of RT.entries()) await real.doc('nations/' + id).set(OLD(i));
  const before = Object.fromEntries(await Promise.all(RT.map(async id => [id, await nation(id)])));
  const plans = plansWith({ ca1: [muster] }, { ca1: [keepSlots] });
  let D = await C.caGoDry(real, { parts: ['ca1'] }, { plans });
  let r = await C.caGoPress(real, admin.uid, 'Golive Admin', { parts: ['ca1'], at: 0, digest: D.digest }, { plans });
  assert.equal(r.state, 'done', r.error);
  const since = (await switches()).since.ca1;
  for (const id of RT) {
    const d = await nation(id);
    assert.deepEqual(oldOf(d), before[id], 'going live left the old fields alone');
    assert.equal(d.caM.units, 3, 'and added its own beside them');
  }
  /* turned back */
  const B = await C.caBackDry(real, { part: 'ca1' }, { plans });
  assert.equal(B.ok, true, B.problems.join(' '));
  assert.deepEqual([B.mode, B.on, B.since, B.until], ['back', true, since, since + 48 * 3600e3]);
  assert.ok(B.left > 47.9 * 3600e3 && B.left <= 48 * 3600e3, 'nearly 48 hours left');
  assert.deepEqual(B.steps.map(x => [x.id, x.ok, x.lines.join(' ')]), [['slots', true, '0 slots freed']]);
  assert.ok(B.nations.total >= 5);
  const k = await C.caBack(real, admin.uid, 'Golive Admin', { part: 'ca1', digest: B.digest }, { plans });
  assert.equal(k.state, 'done', k.error);
  assert.equal(k.kind, 'back');
  assert.match(k.id, /^b[0-9a-f]{19}$/);
  const sw = await switches();
  assert.equal(sw.parts.ca1, false, 'its switch is off');
  assert.deepEqual([sw.off.ca1, sw.back.ca1, sw.since.ca1], [k.t, k.id, since], 'when, which turn-back, and when it had gone live');
  G.caForget();
  const parts = await G.caParts(real);
  assert.equal(G.caOn('meridian', 'ca1', parts), false, 'off in a real region, on the server');
  assert.equal(G.caOn('forbidden', 'ca1', parts), true, 'and on in the Reach as ever');
  for (const id of RT) {
    const d = await nation(id);
    assert.deepEqual(oldOf(d), before[id], 'the old fields, exactly as before');
    assert.equal(d.caM.units, 3, 'what the part added is set aside, not deleted');
    assert.ok((await real.doc('caTest/forces/f/' + id).get()).exists, 'its records too');
  }
  assert.deepEqual(await runs(), { 'back:ca1': 1 }, 'its turn-back step ran once');
  assert.equal((await real.collection('caTest/runs/r').get()).docs[0].get('kind'), 'back', 'given the turn-back as its press');
  assert.deepEqual(await audits('ca1'), ['ca_part_off', 'ca_part_on']);
  assert.deepEqual(await audits(k.id), ['ca_back_done']);
  const rec = (await real.doc(C.CA_GO_COL + '/' + k.id).get()).data();
  assert.deepEqual([rec.kind, rec.parts, rec.since, rec.by, rec.byName, rec.state, rec.tries], ['back', ['ca1'], since, admin.uid, 'Golive Admin', 'done', 1]);
  /* and on again: a new press, with 48 hours of its own; the step finds what it had made */
  D = await C.caGoDry(real, { parts: ['ca1'] }, { plans });
  assert.equal(D.ok, true, D.problems.join(' '));
  assert.equal(D.plan[0].lastBack, k.id, 'its last turn-back is part of what the press must match');
  r = await C.caGoPress(real, admin.uid, 'Golive Admin', { parts: ['ca1'], at: 0, digest: D.digest }, { plans });
  assert.equal(r.state, 'done', r.error);
  assert.ok(!r.already, 'a new press, though within seconds of the first');
  const sw2 = await switches();
  assert.equal(G.caPartsOf(sw2).ca1, true);
  assert.ok(sw2.since.ca1 >= since, 'a new time of going live');
  for (const id of RT) assert.deepEqual(oldOf(await nation(id)), before[id], 'off and on again, the old fields still as they were');
  assert.deepEqual(await audits('ca1'), ['ca_part_off', 'ca_part_on', 'ca_part_on']);
  const L = await C.caGoList(real);
  assert.deepEqual(L.presses.map(p => [p.kind, p.state]), [['press', 'done'], ['back', 'done'], ['press', 'done']], 'the switch’s history, newest first');
  assert.deepEqual(L.live.map(x => [x.part, x.open]), [['ca1', true]]);
});

test('48 hours from going live, to the millisecond, and the console says the same', async () => {
  const t = Date.now() - 10 * 60e3, plans = plansWith({ ca2: [] });
  await real.doc(G.CA_DOC).set({ parts: { ca2: true }, since: { ca2: t }, t });
  const late = t + 48 * 3600e3 + 1;
  const a = await snapshot(real);
  const B = await C.caBackDry(real, { part: 'ca2' }, { plans, now: late });
  assert.equal(B.ok, false);
  assert.match(B.problems.join(' '), /ca2’s 48 hours ended at \d{4}-\d\d-\d\d \d\d:\d\d UTC\. It can no longer be turned back here\./);
  assert.equal(B.left, 0);
  await refused(C.caBack(real, admin.uid, '', { part: 'ca2', digest: B.digest }, { plans, now: late }), /ca_back_late/);
  assert.deepEqual(changed(a, await snapshot(real)), [], 'refused, it writes nothing');
  assert.equal(G.caPartsOf(await switches()).ca2, true, 'and the part stays live');
  /* at the 48th hour itself it still can */
  const last = t + 48 * 3600e3, B2 = await C.caBackDry(real, { part: 'ca2' }, { plans, now: last });
  assert.equal(B2.ok, true, B2.problems.join(' '));
  assert.equal((await C.caBack(real, admin.uid, '', { part: 'ca2', digest: B2.digest }, { plans, now: last })).state, 'done');
  assert.equal(G.caPartsOf(await switches()).ca2, false);
  /* through the console, as deployed: the list and the dry run on the server's clock */
  await real.doc(G.CA_DOC).set({ parts: { ca3: true, ca4: true }, since: { ca3: Date.now() - 49 * 3600e3, ca4: Date.now() - 3600e3 }, t: 1 });
  G.caForget();
  const L = await call(admin, 'adminConsole', { op: 'caGoList' });
  assert.deepEqual(L.live.map(x => [x.part, x.open]), [['ca3', false], ['ca4', true]], 'Turn back… is offered for ca4 alone');
  assert.ok(L.live[1].left > 46.9 * 3600e3 && L.live[1].left <= 47 * 3600e3);
  const D3 = await call(admin, 'adminConsole', { op: 'caBackDry', part: 'ca3' });
  assert.equal(D3.ok, false);
  await refused(call(admin, 'adminConsole', { op: 'caBack', part: 'ca3', digest: D3.digest }), /ca_back_late/);
  const D4 = await call(admin, 'adminConsole', { op: 'caBackDry', part: 'ca4' });
  assert.equal(D4.ok, true, D4.problems.join(' '));
  assert.deepEqual(D4.steps, [], 'as deployed no part has turn-back steps');
  const k = await call(admin, 'adminConsole', { op: 'caBack', part: 'ca4', digest: D4.digest });
  assert.equal(k.state, 'done');
  assert.deepEqual(G.caPartsOf(await switches()), { ...Object.fromEntries(Object.keys(G.CA_PARTS).map(x => [x, false])), ca3: true }, 'ca4 off, ca3 kept');
  assert.deepEqual(await audits('ca4'), ['ca_part_off']);
  assert.deepEqual(await audits('ca3'), []);
});

test('the turn-back’s dry run writes nothing, and two confirmations are one turn-back', async () => {
  const t = Date.now() - 60e3, plans = plansWith({ ca1: [] }, { ca1: [keepSlots] });
  await real.doc(G.CA_DOC).set({ parts: { ca1: true, pa1: true }, since: { ca1: t, pa1: t }, t });
  const a = await snapshot(real), ra = await snapshot(reach);
  const B = await C.caBackDry(real, { part: 'ca1' }, { plans });
  assert.equal(B.ok, true, B.problems.join(' '));
  assert.deepEqual(changed(a, await snapshot(real)), [], 'the real world’s database is as it was');
  assert.deepEqual(changed(ra, await snapshot(reach)), [], 'and the Reach’s');
  const now = Date.now();
  const rs = await Promise.allSettled([1, 2].map(() => C.caBack(real, admin.uid, 'Golive Admin', { part: 'ca1', digest: B.digest }, { plans, now })));
  const ok = rs.filter(x => x.status === 'fulfilled').map(x => x.value);
  assert.ok(ok.length >= 1);
  assert.equal(new Set(ok.map(x => x.id)).size, 1, 'one turn-back');
  /* the second either finds it made, or finds the part already off: either way it does nothing */
  for (const x of rs.filter(x => x.status === 'rejected')) assert.match([x.reason.details?.code, x.reason.message].join(' '), /ca_back_off/);
  assert.equal((await real.collection(C.CA_GO_COL).where('kind', '==', 'back').get()).size, 1);
  assert.deepEqual(await runs(), { 'back:ca1': 1 }, 'its steps ran once');
  assert.deepEqual(await audits('ca1'), ['ca_part_off']);
  const sw = await switches();
  assert.deepEqual([G.caPartsOf(sw).ca1, G.caPartsOf(sw).pa1], [false, true], 'its own switch alone');
  /* later: nothing to turn back */
  const D2 = await C.caBackDry(real, { part: 'ca1' }, { plans });
  assert.match(D2.problems.join(' '), /ca1 is off: it was turned back \d{4}-/);
  await refused(C.caBack(real, admin.uid, '', { part: 'ca1', digest: D2.digest }, { plans }), /ca_back_off/);
  const L = await C.caGoList(real);
  assert.deepEqual(L.presses.map(p => [p.kind, p.parts, p.state]), [['back', ['ca1'], 'done']]);
  assert.deepEqual(L.live.map(x => x.part), ['pa1']);
  assert.deepEqual(L.again, []);
});

test('a turn-back step that fails: the switch stays off, its steps run again, and only then can it go live', async () => {
  const t = Date.now() - 60e3;
  await real.doc(G.CA_DOC).set({ parts: { ca5: true }, since: { ca5: t }, t });
  let fail = true;
  const flaky = { id: 'flaky', label: 'A step that fails once', dry: async () => ({ ok: true, lines: [] }),
    run: async ctx => { if (fail) throw new Error('the archive is locked'); await real.collection('caTest/runs/r').add({ p: 'back:' + ctx.part }); return { lines: ['done'] }; } };
  const plans = plansWith({ ca5: [counting()] }, { ca5: [flaky] });
  let B = await C.caBackDry(real, { part: 'ca5' }, { plans });
  const k = await C.caBack(real, admin.uid, 'Golive Admin', { part: 'ca5', digest: B.digest }, { plans });
  assert.equal(k.state, 'failed');
  assert.match(k.error, /the archive is locked\)\. Its switch is off all the same/);
  assert.equal(G.caPartsOf(await switches()).ca5, false, 'off all the same');
  assert.deepEqual(await audits('ca5'), ['ca_part_off']);
  assert.deepEqual(await audits(k.id), ['ca_back_failed']);
  let L = await C.caGoList(real);
  assert.deepEqual(L.again, [{ part: 'ca5', id: k.id, state: 'failed', can: true }], 'offered to run them again');
  const D = await C.caGoDry(real, { parts: ['ca5'] }, { plans });
  assert.equal(D.ok, false);
  assert.match(D.problems.join(' '), /ca5 was turned back, and that turn-back’s own steps have not finished/);
  await refused(C.caGoPress(real, admin.uid, '', { parts: ['ca5'], at: 0, digest: D.digest }, { plans }), /ca_not_ready/);
  /* its steps again, even after the 48 hours: the switch is already off */
  fail = false;
  const later = t + 50 * 3600e3;
  B = await C.caBackDry(real, { part: 'ca5' }, { plans, now: later });
  assert.deepEqual([B.mode, B.ok], ['again', true], B.problems.join(' '));
  const k2 = await C.caBack(real, admin.uid, 'Golive Admin', { part: 'ca5', digest: B.digest }, { plans, now: later });
  assert.deepEqual([k2.id, k2.state, k2.tries], [k.id, 'done', 2]);
  assert.deepEqual(await audits(k.id), ['ca_back_again', 'ca_back_done', 'ca_back_failed']);
  assert.deepEqual(await runs(), { 'back:ca5': 1 });
  L = await C.caGoList(real);
  assert.deepEqual(L.again, []);
  assert.equal((await C.caGoDry(real, { parts: ['ca5'] }, { plans })).ok, true, 'and it can go live again');
});

test('refused: a turn-back that no longer matches its dry run, a press under way, a part that is off', async () => {
  const t = Date.now() - 60e3, plans = plansWith({ ca6: [] });
  await real.doc(G.CA_DOC).set({ parts: { ca6: true }, since: { ca6: t }, t });
  const B = await C.caBackDry(real, { part: 'ca6' }, { plans });
  await refused(C.caBack(real, admin.uid, '', { part: 'ca6', digest: 'nope' }, { plans }), /ca_changed/);
  /* a press of several parts still running: ca6 is on, ca7 not yet */
  await real.doc(C.CA_GO_NEXT).set({ q: [{ id: 'g' + '7'.repeat(19), at: t, parts: ['ca6', 'ca7'] }], t });
  const B2 = await C.caBackDry(real, { part: 'ca6' }, { plans });
  assert.equal(B2.ok, false);
  assert.match(B2.problems.join(' '), /A press for ca6 is still under way \(g7{19}\)/);
  await refused(C.caBack(real, admin.uid, '', { part: 'ca6', digest: B2.digest }, { plans }), /ca_pending/);
  await real.doc(C.CA_GO_NEXT).delete();
  await refused(C.caBack(real, admin.uid, '', { part: 'ca6', digest: B2.digest }, { plans }), /ca_changed/, 'the press has finished since: read again');
  await refused(C.caBack(real, admin.uid, '', { part: 'pa2', digest: B.digest }, { plans }), /ca_back_off/);
  assert.match((await C.caBackDry(real, { part: 'pa2' }, { plans })).problems.join(' '), /pa2 is not on in the real regions, so there is nothing to turn back/);
  await refused(C.caBackDry(real, { part: 'ca9' }, { plans }), /ca_part/);
  /* on, but with no time of going live recorded */
  await real.doc(G.CA_DOC).set({ parts: { ca6: true, ca7: true }, since: { ca6: t }, t });
  const B3 = await C.caBackDry(real, { part: 'ca7' }, { plans });
  assert.match(B3.problems.join(' '), /ca7 has no recorded time of going live/);
  await refused(C.caBack(real, admin.uid, '', { part: 'ca7', digest: B3.digest }, { plans }), /ca_back_no/);
  assert.deepEqual([G.caPartsOf(await switches()).ca6, G.caPartsOf(await switches()).ca7], [true, true], 'nothing was turned off');
  assert.deepEqual(await audits('ca6'), []);
});
