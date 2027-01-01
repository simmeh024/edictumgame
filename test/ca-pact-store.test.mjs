// Pacts at war on the real store (#850; docs/ca-pacts.md): an alliance's own calls (functions/alliances.js) and the resolver, on the
// emulators, in the Forbidden Reach's database:
//   - a nation at war that asks, is let in, or is invited after asking waits for peace; it, or an officer, can call that off; at peace
//     it is a member, with its seat;
//   - a member at war that leaves, or is removed, stays until peace; it can stay after all, unless it was removed;
//   - while a member is at war the pact is not ended, does not change its type, and merges with no other; the vote stands until then;
//   - the daily count sets the event for who still waits;
//   - a real region, where ca1 is off: at once, as it always was, and nothing of it is written.
//   firebase emulators:exec --project demo-edictum --only auth,firestore,functions "node --test test/ca-pact-store.test.mjs"   (in npm run test:admin)
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const AL = await import('../functions/alliances.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const R = await import('../functions/ca-resolver.js');
const D = await import('../functions/ca-war-due.js');
const db = DB.defaultDb(), reach = DB.frDb(), REG = 'forbidden', REAL = 'meridian', HOUR = 36e5, DAY = 24 * HOUR;
const UIDS = ['pctA', 'pctB', 'pctC', 'pctE'], [A, B, C, E] = UIDS, AIDS = ['pctPactAAAAAAAAAAAA1', 'pctPactBBBBBBBBBBBB2'], [P1, P2] = AIDS;
const code = e => (e && e.details && e.details.code) || (e && e.code), pairOf = (a, b) => [a, b].sort().join('~');
const call = (uid, d, w = reach) => DB.asCaller({ token: w === reach ? { frt: uid } : {} }, () => AL.alliance(w, { uid, registered: true }, d));
const refused = (p, c) => assert.rejects(p, e => (assert.equal(code(e), c, String(e && e.message)), true));
const al = async (aid = P1, w = reach) => (await w.doc('alliances/' + aid).get()).data(), seat = async (uid, w = reach) => ((await w.doc('allyOf/' + uid).get()).data() || { s: {} }).s.def || '';
const war = async (a, b) => (await reach.doc('caWars/' + pairOf(a, b)).get()).data(), dues = async () => (await reach.collection(R.CA_DUE).get()).docs.map(s => s.data()).filter(d => d.k === 'pact').map(d => d.u).sort();

async function nation(w, uid, reg, more = {}) { const j = { name: 'Nation ' + uid, reg, pop: 40, popAt: Date.now(), founded: 100, wars: {}, cities: [], ...more }; await w.doc('nations/' + uid).set({ reg, name: j.name, pop: 40, army: 1, ts: new Date(), j: JSON.stringify(j) }); }
async function pact(w, aid, reg, mem, more = {}) {
  await w.doc('alliances/' + aid).set({ v: 1, reg, name: 'Pact ' + aid.slice(-1), mo: '', col: '#3A8FD1', ty: 'def', acc: 'apply', t: 1, fd: mem[0], ld: mem[0], mem: Object.fromEntries(mem.map(u => [u, { t: Date.now() - 30 * DAY }])), npc: {}, iv: {}, rq: {}, xp: 0, tt: Date.now(), tr: {}, dn: {}, pj: {}, log: [], ...more });
  for (const u of mem) await w.doc('allyOf/' + u).set({ v: 2, reg, t: 1, s: { [more.ty || 'def']: aid }, w: {}, a: aid });
}
/* a war the server keeps, and its end without a peace, which needs no battle numbers */
async function begin(a, d) { const t = Date.now(); await reach.doc('caWars/' + pairOf(a, d)).set({ v: 1, t, reg: REG, p: pairOf(a, d), a, an: 'Nation ' + a, d, dn: 'Nation ' + d, c: 'cb' + a, at: t, st: 'war', x: t + 5 * DAY, hex: [], m: [], live: true, open: true, due: '', dt: 0 }); }
async function over(a, b) { const now = Date.now(); await reach.runTransaction(async tx => { const W = await D.warRead(tx, reach, REG, a, b, {}); D.warGone(tx, reach, W, now, e => R.dueAdd(tx, reach, { reg: REG, parts: {}, now, ...e }), i => R.dueDrop(tx, reach, i)); }); await run(); }
async function run() { for (let i = 0; i < 6; i++) { const x = await R.resolveRegion(reach, REG, { now: Date.now() + i * 2000, by: 'test' }); for (const e of x.ev) assert.equal(e.ok, true, JSON.stringify(e)); if (!(await dues()).length) return; } }
async function clean() {
  for (const w of [reach, db]) {
    for (const u of UIDS) { await F.forcesForget(w, u); await L.ledgerForget(w, u); for (const p of ['nations/', 'allyOf/', 'accountIdentity/', 'alMarks/']) await w.doc(p + u).delete(); }
    for (const a of AIDS) await w.recursiveDelete(w.doc('alliances/' + a));
    for (const s of (await w.collection('caWars').get()).docs) if (UIDS.some(u => s.id.includes(u))) await s.ref.delete();
  }
  for (const s of (await reach.collection(R.CA_DUE).get()).docs) await s.ref.delete();
  await db.doc(G.CA_DOC).delete(); G.caForget();
}
before(clean); after(clean);
beforeEach(async () => { await clean(); for (const u of UIDS) await nation(reach, u, REG); });

test('asked while at war: it waits, can call it off, and is a member once at peace', async () => {
  await pact(reach, P1, REG, [A, B], { acc: 'open' }); await begin(E, C);
  assert.deepEqual(await call(C, { op: 'alRequest', aid: P1 }), { ok: true, waits: true }); let X = await al(); assert.deepEqual([X.wtl, X.wt[C].k, X.wt[C].g > 0, !!X.mem[C], await seat(C), (await war(E, C)).wl], [[C], 'in', true, false, '', [C]]);
  await call(C, { op: 'alCancel', aid: P1 }); X = await al(); assert.deepEqual([X.wt, X.wtl], [{}, []]); await call(C, { op: 'alRequest', aid: P1 }); await over(E, C);
  X = await al(); assert.ok(X.mem[C].t > 0 && X.mem[C].g > 0); assert.deepEqual([X.wt, X.wtl, await seat(C), (await war(E, C)).wl, await dues()], [{}, [], P1, undefined, []]); assert.deepEqual(await call(C, { op: 'alRequest', aid: P1 }).catch(code), 'al_member');
  /* at peace: at once, as ever */
  await call(C, { op: 'alLeave', aid: P1 }); assert.equal((await al()).mem[C], undefined); assert.equal((await call(C, { op: 'alRequest', aid: P1 })).joined, true);
});
test('let in by an officer while at war, by its answer or by an invitation: it waits, and an officer can withdraw it', async () => {
  await pact(reach, P1, REG, [A, B]); await call(C, { op: 'alRequest', aid: P1, x: 'Please' }); assert.ok((await al()).rq[C]); await begin(E, C);
  assert.deepEqual(await call(A, { op: 'alAnswer', aid: P1, id: C, yes: true }), { ok: true, waits: true }); let X = await al(); assert.deepEqual([X.rq[C], X.wt[C].k, X.wt[C].by], [undefined, 'in', A]); assert.equal((await call(A, { op: 'alInvite', aid: P1, id: C })).waits, true);
  await call(A, { op: 'alUninvite', aid: P1, id: C }); assert.deepEqual((await al()).wtl, []);
  await call(C, { op: 'alRequest', aid: P1 }); assert.equal((await call(A, { op: 'alInvite', aid: P1, id: C })).waits, true); await over(E, C); X = await al(); assert.equal(X.mem[C].by, A); assert.equal(X.log[0].k, 'admit');
});
test('a member at war leaves at peace, and can stay after all; one removed goes at peace too, and has no say', async () => {
  await pact(reach, P1, REG, [A, B, C]); await begin(E, B); assert.deepEqual(await call(B, { op: 'alLeave', aid: P1 }), { ok: true, waits: true }); assert.ok((await al()).mem[B]);
  await call(B, { op: 'alCancel', aid: P1 }); assert.deepEqual((await al()).wtl, [B], 'only asked to stay'); await call(B, { op: 'alCancel', aid: P1, stay: true }); assert.deepEqual((await al()).wtl, []); await call(B, { op: 'alLeave', aid: P1 });
  assert.equal((await call(C, { op: 'alLeave', aid: P1 })).waits, undefined, 'one at peace leaves at once'); await over(E, B); let X = await al(); assert.deepEqual([Object.keys(X.mem), await seat(B), X.log[0].x], [[A], '', 'peace']);
  await clean(); for (const u of UIDS) await nation(reach, u, REG); await pact(reach, P1, REG, [A, B]); await begin(E, B); assert.equal((await call(A, { op: 'alRemove', aid: P1, id: B })).waits, true); await call(B, { op: 'alCancel', aid: P1, stay: true }); X = await al(); assert.deepEqual([X.wt[B].by, !!X.mem[B]], [A, true]);
  await over(E, B); X = await al(); assert.equal(X.mem[B], undefined); assert.deepEqual([X.log[0].k, X.log[0].x], ['remove', A]);
});
test('while a member is at war the pact is not ended and keeps its type; the last member leaves at any time', async () => {
  await pact(reach, P1, REG, [A, B]); await begin(E, B); await refused(call(A, { op: 'alLeave', aid: P1, disband: true }), 'al_war_end'); await over(E, B); assert.equal((await call(A, { op: 'alLeave', aid: P1, disband: true })).dissolved, true); assert.equal(await al(), undefined); assert.equal(await seat(B), '');
  await pact(reach, P2, REG, [C]); await begin(E, C); await refused(call(C, { op: 'alEdit', aid: P2, ty: 'trade' }), 'al_war_type'); assert.equal((await call(C, { op: 'alLeave', aid: P2 })).dissolved, true);
});
test('a vote on the type and a merger that passed wait for peace, and are counted again then', async () => {
  const now = Date.now(), vote = { ty: 'trade', t: now - HOUR, end: now + DAY, by: A, y: { [A]: 1 }, n: {} };
  await pact(reach, P1, REG, [A, B], { tv: vote }); await begin(E, B); const r = await call(B, { op: 'alVote', aid: P1, yes: true }); assert.equal(r.waits, true, JSON.stringify(r)); let X = await al(); assert.deepEqual([X.ty, Object.keys(X.tv.y).sort()], ['def', [A, B]]);
  await over(E, B); assert.equal((await call(B, { op: 'alVote', aid: P1, yes: true })).passed, true); assert.equal((await al()).ty, 'trade');
  await clean(); for (const u of UIDS) await nation(reach, u, REG); const mg = o => ({ o, keep: P1, st: 'vote', t: now, by: A, end: now + DAY, y: {}, n: {} }); await pact(reach, P1, REG, [A], { mg: mg(P2) }); await pact(reach, P2, REG, [B], { mg: mg(P1) }); await begin(E, B);
  await call(A, { op: 'alMergeVote', aid: P1, yes: true }); assert.equal((await call(B, { op: 'alMergeVote', aid: P2, yes: true })).waits, true); assert.ok(await al(P2)); await over(E, B); assert.equal((await call(B, { op: 'alMergeVote', aid: P2, yes: true })).merged, true); X = await al(); assert.deepEqual([Object.keys(X.mem).sort(), await al(P2)], [[A, B], undefined]);
});
test('the daily count sets the event for who still waits, and one whose war ended unseen is settled', async () => {
  await pact(reach, P1, REG, [A, B, C], { tt: Date.now() - 2 * DAY }); await begin(E, B); await call(B, { op: 'alLeave', aid: P1 }); await reach.doc('caWars/' + pairOf(E, B)).delete(); assert.deepEqual(await dues(), []);
  await call(A, { op: 'alTally', aid: P1 }); assert.deepEqual(await dues(), [B]); await run(); assert.deepEqual([(await al()).mem[B], (await al()).wtl], [undefined, []]);
});
test('a real region, where ca1 is off: a member leaves at once whatever its wars, and nothing of it is written', async () => {
  for (const u of UIDS) await nation(db, u, REAL); await pact(db, P1, REAL, [A, B], { acc: 'open' }); await db.doc('caWars/' + pairOf(E, B)).set({ reg: REAL, p: pairOf(E, B), a: E, d: B, at: 1, st: 'war', x: Date.now() + DAY });
  const r = await call(B, { op: 'alLeave', aid: P1 }, db); assert.deepEqual(r, { ok: true }); let X = await al(P1, db); assert.deepEqual([X.mem[B], X.wt, X.wtl], [undefined, undefined, undefined]); assert.equal((await call(B, { op: 'alRequest', aid: P1 }, db)).joined, true);
  X = await al(P1, db); assert.deepEqual([X.wt, X.wtl, (await db.doc('caWars/' + pairOf(E, B)).get()).get('wl')], [undefined, undefined, undefined]);
});
