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
//     again, and the part cannot go live until it has; a digest that no longer matches, a press under way, a part off;
//   - the rollback export (#779): a press exports every nation's five documents exactly, before its steps and its switch;
//     the rehearsal: export, players play, a purchase, the part turned back, the restore (the nations exactly as exported,
//     a nation deleted since left deleted, one founded since kept, the purchase still owned and worked out again); two
//     confirmations are one restore; the 48 hours to the millisecond; the clock deletes the export in its minute; a
//     failing export puts nothing live; only admins;
//   - the Forbidden Reach after go-live (#780): a part going live keeps the Reach open and its test nations (none deleted,
//     the roles and pairs untouched), resets them to the press's start (the reset, then the start's grants naming it) and
//     makes every tester with a nation of their own a Veteran, once: a second press gives nobody the badge again; the
//     reset at any other time, from its dry run (which writes nothing), refused when the Reach changed since, and the badge
//     from there only once a part is live; closing the account takes the Veteran's record; a save keeps the badge for a
//     Veteran's account and takes it off anyone else's.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { Timestamp } = createRequire(new URL('../functions/package.json', import.meta.url))('firebase-admin/firestore');

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const MIN = 60000;

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const C = await import('../functions/ca-golive.js');
const X = await import('../functions/ca-export.js');
const FR = await import('../functions/fr-reset.js');
const { frForget } = await import('../functions/forbidden.js');
const G = await import('../functions/ca-gate.js');
const NPC = await import('../functions/ca-npc-core.js');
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
  for (const id of [...RT, ...RX]) for (const c of X.CA_X_DOCS) await real.doc(c + '/' + id).delete();
  for (const r of await real.collection(X.CA_X_COL).listDocuments()) await real.recursiveDelete(r);
  for (const id of RX) { await real.doc('shop/' + id).delete(); await real.doc('finery/' + id).delete(); }
  for (const t of PAID) { await real.doc('shopTx/' + t).delete(); await real.doc('shopCheckouts/' + t).delete(); }
  /* the Reach's testers of the #780 tests */
  for (const id of FRX.splice(0)) {
    for (const c of ['nations/', 'frRole/', 'frAcct/', 'frOf/', 'bans/', FR.FR_VET_COL + '/']) await real.doc(c + id).delete();
    for (const c of ['nations/', 'frGrant/', 'frRole/']) await reach.doc(c + id).delete();
  }
  for (const d of (await real.collection('adminAudit').where('action', 'in', ['fr_reset', 'fr_vet']).get()).docs) await d.ref.delete();
  /* and the log of every press: a press's id is the same for the same parts and dry run within ten seconds, so a test
     that presses what an earlier one pressed a moment before would read that one's entries too */
  for (const d of (await real.collection('adminAudit').where('action', 'in', ['ca_golive_pressed', 'ca_golive_scheduled', 'ca_golive_done', 'ca_golive_failed', 'ca_golive_cancelled',
    'ca_export_made', 'ca_export_failed', 'ca_export_deleted', 'ca_restore', 'ca_restore_again', 'ca_restore_done', 'ca_restore_failed', 'ca_back_again', 'ca_back_done', 'ca_back_failed']).get()).docs) await d.ref.delete();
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
/* the rollback export (#779): nations with all five documents, one deleted after the export, one founded after it, and a
   purchase in between */
const RX = ['ca-rx-1', 'ca-rx-2', 'ca-rx-gone', 'ca-rx-new'], PAID = ['txn_carx00000001'];
async function fiveOf(id, i, { space = true, rev = 3 } = {}) {
  const t = 1700000000000 + i, n = { v: 1, reg: 'meridian', name: 'Rollback ' + i, pop: 3.5 + i, army: 10 + i, cl: 4, updatedAt: t, ts: Timestamp.fromMillis(t), rev,
    permit: 'sv-old' + i, xt: t, pt: t, j: JSON.stringify({ reg: 'meridian', name: 'Rollback ' + i, gold: 100 + i }) };
  await real.doc('nations/' + id).set(n);
  await real.doc('nationx/' + id).set({ j: JSON.stringify({ inbox: ['hello ' + i] }), t, ts: Timestamp.fromMillis(t) });
  await real.doc('nationp/' + id).set({ j: JSON.stringify({ notes: i }), t, ts: Timestamp.fromMillis(t) });
  await real.doc('summaries/' + id).set({ reg: 'meridian', name: n.name, pop: n.pop, t });
  if (space) await real.doc('space/' + id).set({ reg: 'meridian', name: n.name, t, j: JSON.stringify({ sp: { moon: { i } } }), ts: Timestamp.fromMillis(t) });
}
/* the go-live step of these tests: Muster Day for the rollback nations alone */
const musterRX = { ...muster, run: async ctx => { for (const id of RX.slice(0, 2)) await real.doc('nations/' + id).set({ caM: { units: 3, part: ctx.part } }, { merge: true }); return { lines: ['mustered'] }; } };
const docsOf = async id => Object.fromEntries(await Promise.all(X.CA_X_DOCS.map(async c => { const s = await real.doc(c + '/' + id).get(); return [c, s.exists ? s.data() : null]; })));
const rowsOf = async id => (await real.collection(X.CA_X_COL + '/' + id + '/' + X.CA_X_ROWS).get()).docs;
/* a player plays on after the switch: a newer save of all its documents */
async function playOn(id, i) {
  const cur = await nation(id), t = Date.now();
  await real.doc('nations/' + id).set({ ...cur, name: 'Rollback ' + i + ' (later)', pop: cur.pop + 1, updatedAt: t, ts: Timestamp.fromMillis(t), rev: cur.rev + 1, xt: t, permit: 'sv-new' + i,
    j: JSON.stringify({ reg: 'meridian', name: 'Rollback ' + i + ' (later)', gold: 999 }) });
  await real.doc('nationx/' + id).set({ j: JSON.stringify({ inbox: ['later'] }), t, ts: Timestamp.fromMillis(t) });
  await real.doc('summaries/' + id).set({ reg: 'meridian', name: 'Rollback ' + i + ' (later)', pop: cur.pop + 1, t });
}
/* a purchase as Paddle's notification stores it (functions/shop.js ingestTx), and the account worked out as it would be */
async function buy(uid, txn) {
  const at = Date.now();
  await real.doc('shopCheckouts/' + txn).set({ uid, product: 'idpack', at, env: 'sandbox', price: 'pri_idpack00000001' });
  await real.doc('shopTx/' + txn).set({ uid, payer: uid, gift: false, product: 'idpack', products: ['idpack'], ok: true, ck: true, created: at, paid: at, period: null,
    sub: null, ctm: 'ctm_carx00000001', origin: 'web', cur: 'EUR', total: 499, price: 'pri_idpack00000001', status: 'completed', env: 'sandbox' });
  const { shopResettle } = await import('../functions/shop.js');
  await shopResettle(uid);
}
const oldOf = d => { const { caM, ...rest } = d; void caM; return rest; };
/* the Forbidden Reach after go-live (#780): two testers who become Veterans (one with another claim of their own), one with
   no nation of their own, a banned one, and a test nation whose tester's account is gone. Every id is wiped by clean() */
const FRX = [];
async function reachTesters() {
  const tag = Math.random().toString(36).slice(2, 8), T = {};
  const h1 = await user({ fr: true, amb: true }), h2 = await user({ fr: true });
  const set = [['h1', h1.uid, 'Vet One', true], ['h2', h2.uid, 'Vet Two', true], ['h3', 'fr-h3-' + tag, '', true], ['h4', 'fr-h4-' + tag, 'Vet Four', true, true]];
  for (const [k, holder, real_, role, banned] of set) {
    const test = 'fr-t-' + k + '-' + tag;
    FRX.push(holder, test);
    if (role) await real.doc('frRole/' + holder).set({ t: 1, name: real_ || 'Nobody', ok: Timestamp.fromMillis(2) });
    if (real_) await real.doc('nations/' + holder).set({ v: 1, reg: 'meridian', name: real_, pop: 2, updatedAt: 3, j: JSON.stringify({ reg: 'meridian', name: real_ }) });
    if (banned) await real.doc('bans/' + holder).set({ t: 4 });
    await real.doc('frAcct/' + holder).set({ uid: test, t: 5, at: 5 });
    await real.doc('frOf/' + test).set({ uid: holder, t: 5 });
    await reach.doc('nations/' + test).set({ v: 1, reg: 'forbidden', name: 'Test ' + k, pop: 1, updatedAt: 6, j: JSON.stringify({ reg: 'forbidden', name: 'Test ' + k }) });
    T[k] = { holder, test };
  }
  const lost = 'fr-lost-' + tag;
  FRX.push(lost);
  await reach.doc('nations/' + lost).set({ v: 1, reg: 'forbidden', name: 'Test lost', pop: 1, updatedAt: 6, j: '{}' });
  T.lost = { test: lost };
  return T;
}
const grantsOf = async test => { const s = await reach.doc('frGrant/' + test).get(); return s.exists ? s.get('g') : null; };
const claimsOf = async uid => JSON.parse((await (await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, { localId: [uid] }, OWNER)).json()).users[0].customAttributes || '{}');
const pairsOf = async T => Promise.all(['h1', 'h2', 'h3', 'h4'].flatMap(k => ['frRole/' + T[k].holder, 'frAcct/' + T[k].holder, 'frOf/' + T[k].test].map(async p => { const s = await real.doc(p).get(); return [p, s.exists ? JSON.stringify(s.data()) : null]; })));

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
    /* the preview runs as a moderator (functions/admin.js staffConsole, 18 Dec 2026): an op that is not a moderator's is
       refused as it is for one, before the preview's own read-only refusal */
    await refused(call(admin, 'adminConsole', { op, parts: ['ca1'], previewRole: 'moderator' }), /read-only|Only Edictum admins/);
  }
});

test('as deployed: the dry run writes nothing, and a press is refused and writes nothing either', async () => {
  const a = await snapshot(real), ra = await snapshot(reach);
  const D = await call(admin, 'adminConsole', { op: 'caGoDry', parts: ['pa1', 'ca1'] });
  assert.deepEqual(D.parts, ['ca1', 'pa1'], 'in the gate’s order');
  assert.equal(D.ok, false);
  assert.equal(D.problems.filter(p => /not ready/.test(p)).length, 2, 'neither is ready');
  /* ca1's one step, Muster Day (functions/ca-muster-day.js, #807), dry-runs too: it reads, and says what it would do */
  assert.deepEqual(D.plan.map(P => [P.part, P.on, P.ready, P.steps.map(s => s.id)]), [['ca1', false, false, ['muster', 'buildings', 'npcs', 'pause']], ['pa1', false, false, []]]);
  assert.match(D.plan[0].steps[0].lines.join(' '), /would be mustered/);
  const meridian = (await real.collection('nations').where('reg', '==', 'meridian').count().get()).data().count;
  assert.equal(D.nations.regions.meridian, meridian, 'the nations of each region, counted');
  assert.ok(D.nations.total >= 3 && D.nations.npcs > 100);
  assert.equal(Object.keys(D.nations.regions).length, 45, 'the real regions, and not the Reach');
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
  assert.deepEqual(r.results.filter(x => x.part).map(x => [x.part, x.on]), [['ca7', true]]);
  const sw = await switches();
  assert.deepEqual(G.caPartsOf(sw), { ...Object.fromEntries(Object.keys(G.CA_PARTS).map(k => [k, false])), ca7: true, pa1: true }, 'its own switch, and the one already on');
  assert.ok(sw.since.ca7 >= now && sw.t >= now);
  assert.deepEqual(await runs(), { ca7: 1 });
  assert.deepEqual(await audits(r.id), ['ca_export_made', 'ca_golive_done', 'ca_golive_pressed'], 'the rollback export first (#779)');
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
  assert.deepEqual(await audits(r.id), ['ca_export_made', 'ca_golive_done', 'ca_golive_scheduled']);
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
  assert.deepEqual(await audits(r.id), ['ca_export_made', 'ca_golive_failed', 'ca_golive_pressed'], 'the export is made before the steps');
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
  assert.deepEqual(r.results.filter(x => x.part).map(x => [x.part, !!x.on, !!x.error]), [['ca6', true, false], ['ca7', false, true]]);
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

/* ── the rollback export (#779) ── */
test('a press exports every nation’s five documents exactly, before its steps and its switch', async () => {
  await fiveOf(RX[0], 0);
  await fiveOf(RX[1], 1, { space: false });
  const before = { [RX[0]]: await docsOf(RX[0]), [RX[1]]: await docsOf(RX[1]) };
  const total = (await real.collection('nations').count().get()).data().count, ra = await snapshot(reach);
  const plans = plansWith({ ca1: [musterRX] });
  const D = await C.caGoDry(real, { parts: ['ca1'] }, { plans });
  const t0 = Date.now(), r = await C.caGoPress(real, admin.uid, 'Golive Admin', { parts: ['ca1'], at: 0, digest: D.digest }, { plans, now: t0 });
  assert.equal(r.state, 'done', r.error);
  const x = (await real.doc(X.CA_X_COL + '/' + r.id).get()).data();
  assert.deepEqual([x.press, x.parts, x.state, x.by, x.n, x.at, x.until], [r.id, ['ca1'], 'ready', admin.uid, total, t0, t0 + 48 * 3600e3], 'one export for the press, every nation in it');
  assert.equal(x.exp.toMillis(), x.until, 'Firestore’s TTL as the backstop');
  assert.ok(x.done >= t0 && x.docs >= total);
  assert.deepEqual([r.x.n, r.x.until], [total, x.until], 'the press says what was exported');
  assert.equal(((await real.doc(X.CA_X_LIVE).get()).data().x || {})[r.id], x.until, 'the clock knows when to delete it');
  /* each document as it was, the record first; none from the go-live step */
  const rows = await rowsOf(r.id);
  for (const id of RX.slice(0, 2)) {
    const mine = rows.filter(s => s.get('u') === id);
    assert.deepEqual(mine.map(s => s.id).sort(), X.CA_X_DOCS.filter(c => before[id][c]).map(c => X.caRowId(id, c)).sort(), id + ': its documents, and no space record it did not have');
    for (const s of mine) {
      assert.deepEqual(s.get('d'), before[id][s.get('c')], id + ' ' + s.get('c') + ' exactly');
      assert.equal(s.get('exp').toMillis(), x.until);
    }
    assert.equal(mine.find(s => s.get('c') === 'nations').get('d').caM, undefined, 'taken before the go-live steps');
    assert.equal((await nation(id)).caM.units, 3, 'which then ran');
  }
  assert.deepEqual(await audits(r.id), ['ca_export_made', 'ca_golive_done', 'ca_golive_pressed']);
  assert.deepEqual(changed(ra, await snapshot(reach)), [], 'nothing of the Reach is exported or written');
  /* the portal lists it, not restorable while the part is live */
  const L = await C.caGoList(real);
  assert.deepEqual(L.exports.map(e => [e.id, e.n, e.state, e.mode, e.open, e.live, e.can]), [[r.id, total, 'ready', 'restore', true, ['ca1'], false]]);
});

test('the rehearsal: export, players play on, a purchase, the part turned back, and the restore', async () => {
  await fiveOf(RX[0], 0);
  await fiveOf(RX[1], 1, { space: false });
  await fiveOf(RX[2], 2);
  const plans = plansWith({ ca1: [musterRX] });
  let D = await C.caGoDry(real, { parts: ['ca1'] }, { plans });
  const r = await C.caGoPress(real, admin.uid, 'Golive Admin', { parts: ['ca1'], at: 0, digest: D.digest }, { plans });
  assert.equal(r.state, 'done', r.error);
  const kept = Object.fromEntries((await rowsOf(r.id)).filter(s => RX.includes(s.get('u'))).map(s => [s.id, s.get('d')]));
  /* since the switch: two players play on, one starts a space programme, one deletes their nation, one is founded, and one buys */
  await playOn(RX[0], 0);
  await real.doc('space/' + RX[1]).set({ reg: 'meridian', name: 'Rollback 1', t: Date.now(), j: '{"sp":{}}', ts: Timestamp.now() });
  for (const c of X.CA_X_DOCS) await real.doc(c + '/' + RX[2]).delete();
  await fiveOf(RX[3], 3, { rev: 1 });
  await buy(RX[0], PAID[0]);
  assert.ok((await real.doc('shop/' + RX[0]).get()).get('owns').idpack, 'the purchase is delivered');
  /* not while the part is live */
  let R = await X.caRestoreDry(real, { id: r.id });
  assert.equal(R.ok, false);
  assert.match(R.problems.join(' '), /ca1 is still on in the real regions\. Turn it back first/);
  await refused(X.caRestore(real, admin.uid, '', { id: r.id, digest: R.digest, word: 'RESTORE' }), /ca_restore_live/);
  /* turned back (#778): everyone's progress kept, then the restore, the emergency way back */
  const B = await C.caBackDry(real, { part: 'ca1' }, { plans });
  assert.equal((await C.caBack(real, admin.uid, '', { part: 'ca1', digest: B.digest }, { plans })).state, 'done');
  const a = await snapshot(real);
  R = await X.caRestoreDry(real, { id: r.id });
  assert.equal(R.ok, true, R.problems.join(' '));
  const n = (await real.doc(X.CA_X_COL + '/' + r.id).get()).get('n');
  assert.deepEqual([R.mode, R.state, R.n, R.back, R.gone, R.done, R.fresh, R.paid], ['restore', 'ready', n, n - 1, 1, 0, 1, 1], 'all but the one deleted since; one founded since; one account paid since');
  assert.deepEqual(changed(a, await snapshot(real)), [], 'the dry run writes nothing');
  await refused(X.caRestore(real, admin.uid, '', { id: r.id, digest: R.digest, word: 'restore' }), /ca_word/);
  await refused(X.caRestore(real, admin.uid, '', { id: r.id, digest: 'f'.repeat(16), word: 'RESTORE' }), /ca_changed/);
  assert.deepEqual(changed(a, await snapshot(real)), [], 'refused, it writes nothing');
  const t1 = Date.now(), revBefore = (await nation(RX[0])).rev;
  const out = await X.caRestore(real, admin.uid, 'Golive Admin', { id: r.id, digest: R.digest, word: 'RESTORE' });
  assert.deepEqual([out.restore.state, out.restore.put, out.restore.gone, out.restore.settled], ['done', n - 1, 1, 1], out.restore.error);
  /* the nations exactly as exported, their revision one past the one they held */
  const now0 = await docsOf(RX[0]);
  const { rev, ts, ...rec } = now0.nations, { rev: r0, ts: ts0, ...was } = kept[X.caRowId(RX[0], 'nations')];
  assert.deepEqual(rec, was, 'the record as it was just before the switch: the later save and the go-live’s own fields are undone');
  assert.equal(rev, revBefore + 1, 'one revision on, so every open page takes it as the newest save');
  assert.ok(ts.toMillis() >= t1 && r0 === 3 && ts0.toMillis() > 0);
  for (const c of ['nationx', 'nationp', 'space', 'summaries']) assert.deepEqual(now0[c], kept[X.caRowId(RX[0], c)], RX[0] + ' ' + c);
  const now1 = await docsOf(RX[1]);
  assert.equal(now1.space, null, 'a space record started since is gone with the rest of what was done since');
  assert.deepEqual(now1.nationx, kept[X.caRowId(RX[1], 'nationx')]);
  assert.deepEqual(Object.values(await docsOf(RX[2])), [null, null, null, null, null], 'a nation deleted since stays deleted');
  assert.equal((await nation(RX[3])).name, 'Rollback 3', 'a nation founded since is kept');
  /* the purchase: kept, and worked out again from the billing records */
  const shop = (await real.doc('shop/' + RX[0]).get()).data();
  assert.ok(shop.owns.idpack, 'still owned');
  assert.ok(shop.at >= t1, 'worked out again by the restore');
  assert.equal((await real.doc('shopTx/' + PAID[0]).get()).get('status'), 'completed', 'the billing record untouched');
  /* recorded and logged; not restored twice */
  const xs = (await real.doc(X.CA_X_COL + '/' + r.id).get()).data();
  assert.deepEqual([xs.restore.state, xs.restore.by, xs.restore.byName, xs.restore.tries], ['done', admin.uid, 'Golive Admin', 1]);
  const acts = await audits(r.id);
  for (const k of ['ca_export_made', 'ca_restore', 'ca_restore_done']) assert.ok(acts.includes(k), k + ' in ' + acts);
  const R2 = await X.caRestoreDry(real, { id: r.id });
  assert.equal(R2.ok, false);
  assert.match(R2.problems.join(' '), /It was restored \d{4}-\d\d-\d\d \d\d:\d\d UTC\./);
  await refused(X.caRestore(real, admin.uid, '', { id: r.id, digest: R2.digest, word: 'RESTORE' }), /ca_restore_no/);
  const L = await C.caGoList(real);
  assert.deepEqual(L.exports.map(e => [e.id, e.mode, e.can, e.restore.state, e.restore.put]), [[r.id, '', false, 'done', n - 1]]);
});

test('two confirmations are one restore; the 48 hours to the millisecond; the clock deletes the export in its minute; admins only', async () => {
  await fiveOf(RX[0], 0);
  const plans = plansWith({ ca2: [], ca3: [] });
  const live = async part => {
    const D = await C.caGoDry(real, { parts: [part] }, { plans });
    const r = await C.caGoPress(real, admin.uid, '', { parts: [part], at: 0, digest: D.digest }, { plans });
    const B = await C.caBackDry(real, { part }, { plans });
    await C.caBack(real, admin.uid, '', { part, digest: B.digest }, { plans });
    return r.id;
  };
  const x2 = await live('ca2');
  const R = await X.caRestoreDry(real, { id: x2 });
  assert.equal(R.ok, true, R.problems.join(' '));
  const both = await Promise.allSettled([1, 2].map(() => X.caRestore(real, admin.uid, '', { id: x2, digest: R.digest, word: 'RESTORE' })));
  assert.equal(both.filter(b => b.status === 'fulfilled' && b.value.restore && b.value.restore.state === 'done' && !b.value.already).length, 1, JSON.stringify(both.map(b => b.status === 'fulfilled' ? b.value : b.reason.message)));
  for (const b of both) if (b.status === 'rejected') assert.match(String(b.reason.details?.code), /ca_restore_no|ca_changed/);
  assert.equal((await audits(x2)).filter(k => k === 'ca_restore').length, 1, 'one restore logged');
  /* the 48 hours: to the millisecond, refused after them inside the confirmation too */
  const x3 = await live('ca3'), until = (await real.doc(X.CA_X_COL + '/' + x3).get()).get('until');
  const late = await X.caRestoreDry(real, { id: x3 }, { now: until + 1 });
  assert.equal(late.ok, false);
  assert.match(late.problems.join(' '), /Its 48 hours ended \d{4}-\d\d-\d\d \d\d:\d\d UTC: it can no longer be restored\./);
  await refused(X.caRestore(real, admin.uid, '', { id: x3, digest: late.digest, word: 'RESTORE' }, { now: until + 1 }), /ca_restore_late/);
  assert.equal((await X.caRestoreDry(real, { id: x3 }, { now: until })).ok, true, 'at the 48th hour itself it still can');
  /* only admins, through the console */
  await refused(call(player, 'adminConsole', { op: 'caRestoreDry', id: x3 }), /permission|admin/i);
  await refused(call(mod, 'adminConsole', { op: 'caRestore', id: x3, digest: late.digest, word: 'RESTORE' }), /permission|admin/i);
  const viaConsole = await call(admin, 'adminConsole', { op: 'caRestoreDry', id: x3 });
  assert.equal(viaConsole.ok, true, viaConsole.problems.join(' '));
  assert.ok((await call(admin, 'adminConsole', { op: 'caGoList' })).exports.some(e => e.id === x3 && e.can), 'listed, restorable');
  /* the clock: kept until its 48th hour, deleted in that minute, rows and all */
  assert.ok((await rowsOf(x3)).length > 0);
  const c1 = await C.caGoClock({ db: real, now: until - 1 });
  assert.deepEqual([c1.status, c1.deleted], ['deleted', [x2]], 'the earlier export, whose 48 hours are over by then');
  assert.equal((await real.doc(X.CA_X_COL + '/' + x2).get()).exists, false);
  assert.ok((await real.doc(X.CA_X_COL + '/' + x3).get()).exists, 'and not a millisecond early');
  const c = await C.caGoClock({ db: real, now: until });
  assert.deepEqual(c.deleted, [x3], JSON.stringify(c));
  assert.equal((await C.caGoClock({ db: real, now: until + 60e3 })).status, 'idle', 'nothing left to delete');
  assert.equal((await real.doc(X.CA_X_COL + '/' + x3).get()).exists, false);
  assert.equal((await rowsOf(x3)).length, 0, 'every nation’s copy with it');
  assert.equal(((await real.doc(X.CA_X_LIVE).get()).data().x || {})[x3], undefined);
  assert.ok((await audits(x3)).includes('ca_export_deleted'));
  await refused(X.caRestoreDry(real, { id: x3 }), /ca_export_gone/);
});

test('a failing export puts nothing live, and is deleted in the clock’s next minute', async () => {
  const plans = plansWith({ ca4: [counting()] });
  const broken = new Proxy(real, { get: (t, k) => k === 'batch' ? () => { throw new Error('the archive is full'); } : typeof t[k] === 'function' ? t[k].bind(t) : t[k] });
  const D = await C.caGoDry(real, { parts: ['ca4'] }, { plans });
  const r = await C.caGoPress(real, admin.uid, '', { parts: ['ca4'], at: 0, digest: D.digest }, { plans, xport: (db, id, p, o) => X.caExportMake(broken, id, p, o) });
  assert.equal(r.state, 'failed');
  assert.match(r.error, /^The rollback export failed \(the archive is full\), so nothing went live\.$/);
  assert.equal(G.caPartsOf(await switches()).ca4, false, 'the switch stayed off');
  assert.deepEqual(await runs(), {}, 'and its steps never ran');
  assert.deepEqual(await audits(r.id), ['ca_export_failed', 'ca_golive_failed', 'ca_golive_pressed']);
  const x = (await real.doc(X.CA_X_COL + '/' + r.id).get()).data();
  assert.equal(x.state, 'failed');
  assert.match(x.error, /the archive is full/);
  assert.equal((await C.caGoList(real)).exports.find(e => e.id === r.id).can, false, 'never restorable');
  await refused(X.caRestore(real, admin.uid, '', { id: r.id, digest: (await X.caRestoreDry(real, { id: r.id })).digest, word: 'RESTORE' }), /ca_restore_no/);
  assert.ok((await C.caGoClock({ db: real, now: Date.now() })).deleted.includes(r.id));
  assert.equal((await real.doc(X.CA_X_COL + '/' + r.id).get()).exists, false);
  /* the part is free for a new press, with an export of its own */
  const D2 = await C.caGoDry(real, { parts: ['ca4'] }, { plans });
  assert.equal(D2.ok, true, D2.problems.join(' '));
});

/* ── the Forbidden Reach after go-live (#780) ── */
test('a part going live keeps the Reach and its test nations, resets them to the press’s start, and makes Veterans once', async () => {
  const T = await reachTesters(), plans = plansWith({ ca5: [counting()], ca6: [counting()] });
  const pairs = await pairsOf(T);
  const D = await C.caGoDry(real, { parts: ['ca5'] }, { plans });
  assert.equal(D.ok, true, D.problems.join(' '));
  assert.deepEqual(D.reach, { nations: 5, linked: 4, vetNew: 2, vetHave: 0 }, 'five test nations, four with a tester, two testers due the badge');
  const r = await C.caGoPress(real, admin.uid, 'Ownerland', { parts: ['ca5'], digest: D.digest, fr: 'mid' }, { plans });
  assert.equal(r.state, 'done', r.error);
  const reset = r.results.find(x => x.reach), vets = r.results.find(x => x.vet);
  assert.deepEqual(reset.reach, { n: 4, failed: [], start: 'mid', npcs: NPC.npcsOf('forbidden').length });
  assert.deepEqual(vets.vet, { granted: 2, had: 0, failed: [] });
  /* the Reach stays open: every test nation, the roles and the pairs as they were */
  for (const k of ['h1', 'h2', 'h3', 'h4', 'lost']) assert.equal((await reach.doc('nations/' + T[k].test).get()).get('name'), 'Test ' + (k === 'lost' ? 'lost' : k), k + ' is still there');
  assert.deepEqual(await pairsOf(T), pairs, 'the roles and the pairs are untouched');
  /* the reset, then the start's grants, which name it */
  const g = await grantsOf(T.h1.test);
  assert.deepEqual(g.map(x => x.k), ['reset', 'era', 'mat', 'gold']);
  assert.equal(g[0].s, 'mid');
  assert.ok(g.slice(1).every(x => x.af === g[0].id), 'the start reaches only the nation the reset founds');
  assert.equal(g[1].e, 4); assert.deepEqual(g[2].g, { food: 60000, timber: 60000, iron: 60000, oil: 60000, goods: 60000 }); assert.equal(g[3].n, 200);
  assert.ok(g.every(x => x.by === 'Ownerland' && x.why === 'ca5 went live' && x.t > 0));
  for (const k of ['h2', 'h3', 'h4']) assert.equal((await grantsOf(T[k].test)).length, 4, k + ' is reset as well: the reset is every tester’s');
  assert.equal(await grantsOf(T.lost.test), null, 'a test nation whose tester’s account is gone is left as it is');
  /* the Veterans: a record each, and the claim beside every other claim */
  for (const k of ['h1', 'h2']) {
    const v = (await real.doc(FR.FR_VET_COL + '/' + T[k].holder).get()).data();
    assert.deepEqual([v.parts, v.press, v.test], [['ca5'], r.id, 'Test ' + k]);
  }
  assert.equal((await real.doc(FR.FR_VET_COL + '/' + T.h1.holder).get()).get('name'), 'Vet One');
  assert.deepEqual(await claimsOf(T.h1.holder), { fr: true, amb: true, frv: 1 });
  assert.deepEqual(await claimsOf(T.h2.holder), { fr: true, frv: 1 });
  for (const k of ['h3', 'h4']) assert.equal((await real.doc(FR.FR_VET_COL + '/' + T[k].holder).get()).exists, false, k + ' has no nation of their own, or is banned');
  assert.deepEqual(await audits(r.id), ['ca_export_made', 'ca_golive_done', 'ca_golive_pressed', 'fr_reset']);
  assert.deepEqual(await audits(T.h1.holder), ['fr_vet']);
  const D2 = await C.caGoDry(real, { parts: ['ca6'] }, { plans });
  assert.deepEqual(D2.reach, { nations: 5, linked: 4, vetNew: 0, vetHave: 2 });
  /* a second part: the Reach left as it is, and nobody is given the badge again */
  const vetAt = (await real.doc(FR.FR_VET_COL + '/' + T.h1.holder).get()).get('t');
  const r2 = await C.caGoPress(real, admin.uid, 'Ownerland', { parts: ['ca6'], digest: D2.digest, fr: '' }, { plans });
  assert.equal(r2.state, 'done', r2.error);
  assert.equal(r2.results.find(x => x.reach), undefined, 'no reset asked for, none made');
  assert.deepEqual(r2.results.find(x => x.vet).vet, { granted: 0, had: 2, failed: [] });
  assert.equal((await grantsOf(T.h1.test)).length, 4);
  assert.equal((await real.doc(FR.FR_VET_COL + '/' + T.h1.holder).get()).get('t'), vetAt, 'given once');
  assert.deepEqual(await audits(T.h1.holder), ['fr_vet']);
  assert.deepEqual(await audits(r2.id), ['ca_export_made', 'ca_golive_done', 'ca_golive_pressed']);
  /* closing the account takes the Veteran's record */
  await frForget(T.h2.holder);
  assert.equal((await real.doc(FR.FR_VET_COL + '/' + T.h2.holder).get()).exists, false);
  /* a start that is not one is refused before anything is written */
  await refused(C.caGoDry(real, { parts: ['ca7'] }, { plans: plansWith({ ca7: [] }) }).then(d => C.caGoPress(real, admin.uid, 'Ownerland', { parts: ['ca7'], digest: d.digest, fr: 'everything' }, { plans: plansWith({ ca7: [] }) })), /fr_start/);
  assert.equal((await switches()).parts.ca7, undefined);
});

test('the reset at any other time: a dry run that writes nothing, one confirmation, the badge only once a part is live', async () => {
  const T = await reachTesters();
  const a = await snapshot(real), ra = await snapshot(reach);
  const D = await FR.frResetDry(real, { start: 'fresh' });
  assert.deepEqual(changed(a, await snapshot(real)), [], 'the dry run writes nothing in the real world’s database');
  assert.deepEqual(changed(ra, await snapshot(reach)), [], 'nor in the Reach’s');
  assert.deepEqual([D.start, D.nations, D.linked, D.orphan, D.vetNew, D.vetHave, D.on], ['fresh', 5, 4, 1, 2, 0, []]);
  assert.deepEqual(D.rows.map(x => [x.name, x.due, x.orphan]), [['Test h1', true, false], ['Test h2', true, false], ['Test h3', false, false], ['Test h4', false, false], ['Test lost', false, true]]);
  assert.match(D.line, /founded again, with nothing more/);
  await refused(FR.frReset(real, admin.uid, 'Ownerland', { start: 'fresh', digest: 'nope' }), /fr_changed/);
  await refused(FR.frReset(real, admin.uid, 'Ownerland', { start: 'fresh', digest: D.digest, vet: true }), /fr_vet_dark/);
  await refused(FR.frReset(real, admin.uid, 'Ownerland', { start: 'all', digest: D.digest }), /fr_start/);
  assert.deepEqual(changed(ra, await snapshot(reach)), [], 'nothing refused wrote anything');
  /* a tester who founds a test nation after the dry run: the confirmation no longer matches it */
  const late = 'fr-late-' + Math.random().toString(36).slice(2, 8);
  FRX.push(late);
  await real.doc('frOf/' + late).set({ uid: T.h1.holder, t: 9 });
  await reach.doc('nations/' + late).set({ v: 1, reg: 'forbidden', name: 'Test late', pop: 1, updatedAt: 9, j: '{}' });
  await refused(FR.frReset(real, admin.uid, 'Ownerland', { start: 'fresh', digest: D.digest }), /fr_changed/);
  const D2 = await FR.frResetDry(real, { start: 'fresh' });
  const out = await FR.frReset(real, admin.uid, 'Ownerland', { start: 'fresh', digest: D2.digest, why: 'a clean slate' });
  const npcs = NPC.npcsOf('forbidden').map(x => x.id).sort();
  assert.deepEqual(out, { reset: { n: 5, failed: [], start: 'fresh', npcs: npcs.length } });
  assert.deepEqual((await reach.collection('caForces').get()).docs.filter(d => d.get('np')).map(d => d.id).sort(), npcs, 'the computer nations’ armies are mustered afresh (#810)');
  const g = await grantsOf(T.h1.test);
  assert.deepEqual(g.map(x => [x.k, x.s, x.why]), [['reset', 'fresh', 'a clean slate']], 'a new founding: the reset and nothing after it');
  assert.equal((await real.doc(FR.FR_VET_COL + '/' + T.h1.holder).get()).exists, false, 'no badge without asking');
  assert.deepEqual(await audits('forbidden'), ['fr_reset']);
  /* once a part is live, the badge too */
  await real.doc(G.CA_DOC).set({ parts: { ca4: true }, since: { ca4: Date.now() }, t: Date.now() });
  const D3 = await FR.frResetDry(real, { start: 'head' });
  assert.deepEqual(D3.on, ['ca4']);
  const out3 = await FR.frReset(real, admin.uid, 'Ownerland', { start: 'head', digest: D3.digest, vet: true });
  assert.deepEqual(out3.vets, { granted: 2, had: 0, failed: [] });
  assert.deepEqual((await real.doc(FR.FR_VET_COL + '/' + T.h2.holder).get()).get('parts'), ['ca4']);
  assert.equal((await real.doc(FR.FR_VET_COL + '/' + T.h2.holder).get()).get('press'), 'portal');
  assert.deepEqual((await grantsOf(T.h2.test)).map(x => x.k), ['reset', 'reset', 'era', 'mat', 'gold'], 'a head start: research era 2, materials and gold after the reset');
  /* through the console: admins only */
  await refused(call(player, 'adminConsole', { op: 'frResetDry', start: 'fresh' }), /permission|Only Edictum admins/i);
  await refused(call(tester, 'adminConsole', { op: 'frReset', start: 'fresh', digest: D3.digest }), /permission|Only Edictum admins/i);
  const C1 = await call(admin, 'adminConsole', { op: 'frResetDry', start: 'late' });
  assert.equal(C1.nations, 6);
  assert.match(C1.line, /era 6, 100,000 of each material and 500 gold bars/);
});

test('the badge on a save: kept for a Veteran’s account, taken off anyone else’s', async () => {
  const vet = await user({ frv: 1 }), plain = await user();
  FRX.push(vet.uid, plain.uid);
  const founded = Date.now() - 36e5, sid = () => 'sv' + Math.random().toString(36).slice(2, 12);
  const save = (u, name, rev) => call(u, 'civic', { op: 'save', sid: sid(), rev, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: founded }, rk: [],
    record: { j: JSON.stringify({ reg: 'meridian', name, founded, pop: 5, claims: [], frv: 1 }), reg: 'meridian', name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } });
  const worn = async u => { const j = (await real.doc('nations/' + u.uid).get()).get('j'); return JSON.parse(j).frv; };
  await save(vet, 'Veteranland ' + vet.uid.slice(0, 4), 0);
  await save(plain, 'Forgerland ' + plain.uid.slice(0, 4), 0);
  assert.equal(await worn(vet), 1, 'a Veteran wears it');
  assert.equal(await worn(plain), undefined, 'a badge nobody gave is taken off');
  /* the claim taken away: the next save takes it off too */
  assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: vet.uid, customAttributes: '{}' }, OWNER)).status, 200);
  await new Promise(r => setTimeout(r, 1200));                 /* a nation is saved at most once a second */
  await save(vet, 'Veteranland ' + vet.uid.slice(0, 4), 1);
  assert.equal(await worn(vet), undefined);
});
