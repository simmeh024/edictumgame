// Diplomatic Relations against the real callable (functions/diplomacy.js through civic, the alliance hooks in
// functions/alliances.js, the console's faAdmin in functions/admin.js) on the emulators: the switch, who may ask and
// answer, the one-relationship-a-region rule on both sides, two acceptances at once, declines and their wait, the shared
// channel, pins, forum and communiques, severing, a type change, a dissolved alliance, anniversaries, the directory and
// the admin tools. Run with npm run test:civic.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
if (!getApps().length) initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), DAY = 86400000;

async function sign(method, data) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) });
  const b = await r.json(); return { uid: b.localId, token: b.idToken };
}
async function player(reg = 'meridian', name = '') {
  const email = `fa-${crypto.randomUUID()}@example.test`, password = 'test-only-password';
  await auth.createUser({ email, password, emailVerified: true });
  const p = await sign('signInWithPassword', { email, password }), nm = name || 'N' + p.uid.slice(0, 6);
  await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify({ reg, name: nm, pop: 50, s: { civil: 50, econ: 50, pol: 50 } }), reg, name: nm, pop: 50, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  await db.doc('summaries/' + p.uid).set({ name: nm, reg, t: Date.now() });
  p.name = nm; p.reg = reg;
  return p;
}
async function call(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', ...(p ? { authorization: 'Bearer ' + p.token } : {}) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status });
  return b.result;
}
async function console_(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/adminConsole`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status });
  return b.result;
}
const rejects = (pr, code) => assert.rejects(pr, e => e.code === code || e.status === code, 'expected ' + code);
const unpace = (...ps) => Promise.all(ps.map(p => db.doc('faPace/' + p.uid).delete()));
const al = async aid => (await db.doc('alliances/' + aid).get()).data();
const rel = async rid => (await db.doc('faRel/' + rid).get()).data();
/* an alliance of one leader (founded through the game's own op), and a member added to it */
async function found(p, ty = 'def', name = '') {
  return (await call(p, { op: 'alFound', name: name || 'Fa ' + crypto.randomUUID().slice(0, 8), ty })).aid;
}
const join = (aid, p, r) => db.doc('alliances/' + aid).update({ ['mem.' + p.uid]: { t: Date.now() - 10 * DAY, ...(r ? { r } : {}) } });
const cfg = mode => db.doc('faCfg/main').set({ mode, inc: {}, ex: {}, tst: [] });
/* a request from aid (by p) to to, accepted by q for to */
async function relate(p, aid, q, to) {
  await db.doc('faPace/~' + aid).delete();
  const { q: rq } = await call(p, { op: 'faReq', aid, to, x: 'Greetings from afar.' });
  const { rid } = await call(q, { op: 'faAnswer', aid: to, q: rq, yes: true });
  return rid;
}

let admin;
before(async () => {
  for (const c of ['faRel', 'faReq', 'faPair', 'faHist', 'faAudit', 'faCq', 'faCqHid', 'faCred', 'faPace', 'faCfg']) await db.recursiveDelete(db.collection(c));
  admin = await player('meridian'); await auth.setCustomUserClaims(admin.uid, { admin: true });
  admin = { ...admin, ...(await sign('signInWithPassword', { email: (await auth.getUser(admin.uid)).email, password: 'test-only-password' })) };
});

test('the Foreign Office is open with no switch; an admin closes it, or opens it to the testers alone', async () => {
  const a = await player('meridian'), b = await player('frostmarch');
  const A = await found(a), B = await found(b);
  const { q: q0 } = await call(a, { op: 'faReq', aid: A, to: B });
  await call(a, { op: 'faCancel', aid: A, q: q0 });
  await db.doc('faPace/~' + A).delete();
  await cfg('off');
  await rejects(call(a, { op: 'faReq', aid: A, to: B }), 'fa_off');
  await db.doc('faCfg/main').set({ mode: 'staff', tst: [a.uid] });
  await rejects(call(b, { op: 'faReq', aid: B, to: A }), 'fa_off');
  const { q } = await call(a, { op: 'faReq', aid: A, to: B });
  assert.ok(q);
  await cfg('on');
});

test('who may ask: the same type, a representative, not oneself, one request at a time; asking back accepts', async () => {
  const a = await player('meridian'), b = await player('frostmarch'), c = await player('wildwood'), m = await player('meridian');
  const A = await found(a, 'trade'), B = await found(b, 'trade'), C = await found(c, 'culture');
  await join(A, m);
  await rejects(call(a, { op: 'faReq', aid: A, to: C }), 'fa_type');
  await rejects(call(a, { op: 'faReq', aid: A, to: A }), 'fa_self');
  await rejects(call(m, { op: 'faReq', aid: A, to: B }), 'PERMISSION_DENIED');
  const { q } = await call(a, { op: 'faReq', aid: A, to: B, x: 'Shall we?' });
  await rejects(call(a, { op: 'faReq', aid: A, to: B }), 'fa_pending');
  /* the bell of the other's leader, and the request with its words for their members */
  const bell = await db.collection('mentions/' + b.uid + '/m').where('k', '==', 'fa').get();
  assert.ok(bell.docs.some(x => x.get('e') === 'req' && x.get('q') === q));
  const list = await call(b, { op: 'faReqs', aid: B });
  const inq = list.list.find(r => r.id === q);
  assert.equal(inq.dir, 'in'); assert.equal(inq.x, 'Shall we?'); assert.equal(inq.o.id, A);
  await rejects(call(c, { op: 'faReqs', aid: B }), 'PERMISSION_DENIED');
  /* B asks A back: that is B accepting A's request */
  await db.doc('faPace/~' + B).delete();
  const r = await call(b, { op: 'faReq', aid: B, to: A });
  assert.ok(r.rid);
  const R = await rel(r.rid);
  assert.equal(R.st, 'active'); assert.deepEqual(R.al, [A, B].sort()); assert.equal(R.ty, 'trade'); assert.equal(R.rq, A);
  assert.equal((await al(A)).dp.frostmarch, r.rid); assert.equal((await al(B)).dp.meridian, r.rid);
  assert.equal((await db.doc('faReq/' + q).get()).get('st'), 'accepted');
  await rejects(call(a, { op: 'faReq', aid: A, to: B }), 'fa_exists');
  /* a retried acceptance finds its own work done */
  assert.equal((await call(b, { op: 'faAnswer', aid: B, q, yes: true })).again, true);
  const hist = await db.collection('faHist').where('rid', '==', r.rid).get();
  assert.equal(hist.docs.filter(h => h.get('k') === 'on').length, 1);
  const chat = await db.collection('faRel/' + r.rid + '/chat').get();
  assert.equal(chat.size, 1); assert.equal(chat.docs[0].get('sys'), 'on');
});

test('one relationship a region, kept on both sides, and none across the limit; none in a region left out', async () => {
  const [a, b, c, d, e, f] = await Promise.all(['meridian', 'frostmarch', 'frostmarch', 'meridian', 'wildwood', 'meridian'].map(r => player(r)));
  const [A, B, C, D, E, F] = await Promise.all([a, b, c, d, e, f].map(p => found(p, 'research')));
  const AB = await relate(a, A, b, B);
  assert.ok(AB);
  await db.doc('faPace/~' + A).delete();
  await rejects(call(a, { op: 'faReq', aid: A, to: C }), 'fa_slot_us');
  await rejects(call(d, { op: 'faReq', aid: D, to: B }), 'fa_slot_them');
  /* another region, and its own region: free */
  assert.ok(await relate(a, A, e, E));
  assert.ok(await relate(a, A, f, F));
  assert.deepEqual(Object.keys((await al(A)).dp).sort(), ['frostmarch', 'meridian', 'wildwood']);
  /* a region an admin left out */
  const g = await player('saffron'), G = await found(g, 'research');
  await db.doc('faCfg/main').set({ mode: 'on', ex: { saffron: true } });
  await rejects(call(d, { op: 'faReq', aid: D, to: G }), 'fa_region_them');
  await cfg('on');
  /* an alliance quiet too long */
  await db.doc('alliances/' + G).update({ tt: Date.now() - 20 * DAY, t: Date.now() - 40 * DAY });
  await db.doc('faPace/~' + D).delete();
  await rejects(call(d, { op: 'faReq', aid: D, to: G }), 'fa_inactive_them');
});

test('two acceptances at once for one slot: one goes through, the other is refused and its asker told', async () => {
  const [a, c1, c2] = await Promise.all([player('meridian'), player('ironsteppe'), player('ironsteppe')]);
  const [A, C1, C2] = await Promise.all([found(a, 'culture'), found(c1, 'culture'), found(c2, 'culture')]);
  const { q: q1 } = await call(c1, { op: 'faReq', aid: C1, to: A });
  const { q: q2 } = await call(c2, { op: 'faReq', aid: C2, to: A });
  const out = await Promise.allSettled([call(a, { op: 'faAnswer', aid: A, q: q1, yes: true }), call(a, { op: 'faAnswer', aid: A, q: q2, yes: true })]);
  assert.equal(out.filter(o => o.status === 'fulfilled').length, 1);
  const bad = out.find(o => o.status === 'rejected');
  assert.equal(bad.reason.code, 'fa_slot_us');
  const lost = out[0].status === 'rejected' ? c1 : c2, lostQ = out[0].status === 'rejected' ? q1 : q2;
  assert.equal((await db.doc('faReq/' + lostQ).get()).get('st'), 'open', 'the request stands');
  const bell = await db.collection('mentions/' + lost.uid + '/m').where('e', '==', 'slot').get();
  assert.equal(bell.size, 1);
  assert.equal(Object.values((await al(A)).dp).length, 1);
});

test('a decline keeps the same alliance from asking again for a week; a cancelled request can be sent again', async () => {
  const [a, b, c] = await Promise.all([player('meridian'), player('greywater'), player('longvalley')]);
  const [A, B, C] = await Promise.all([found(a, 'def'), found(b, 'def'), found(c, 'def')]);
  const { q } = await call(a, { op: 'faReq', aid: A, to: B });
  assert.equal((await call(b, { op: 'faAnswer', aid: B, q, yes: false })).declined, true);
  await db.doc('faPace/~' + A).delete();
  await rejects(call(a, { op: 'faReq', aid: A, to: B }), 'fa_wait');
  const { q: q2 } = await call(a, { op: 'faReq', aid: A, to: C });
  await call(a, { op: 'faCancel', aid: A, q: q2 });
  assert.equal((await db.doc('faReq/' + q2).get()).get('st'), 'cancelled');
  await rejects(call(c, { op: 'faAnswer', aid: C, q: q2, yes: true }), 'fa_no_request');
  assert.ok((await call(a, { op: 'faReq', aid: A, to: C })).q);
});

test('the shared channel: members of both write and read it, nobody else; pins are the representatives’', async () => {
  const [a, b, m, o, x] = await Promise.all([player('meridian'), player('coralreach'), player('meridian'), player('coralreach'), player('meridian')]);
  const [A, B] = await Promise.all([found(a, 'def'), found(b, 'def')]);
  await join(A, m); await join(B, o, 'd');
  const rid = await relate(a, A, b, B);
  const { id } = await call(m, { op: 'faPost', rid, x: 'Hello neighbours, @' + o.name, mn: [o.uid], rk: 122, rkn: 2 });
  const line = (await db.doc(`faRel/${rid}/chat/${id}`).get()).data();
  assert.deepEqual([line.rk, line.rkn], [122, 2], 'the top rank is kept, with the numbering it is a place on');
  assert.equal(line.al, A); assert.equal(line.a, m.uid); assert.deepEqual(line.mn, { [o.uid]: o.name });
  assert.equal((await db.collection('mentions/' + o.uid + '/m').where('k', '==', 'faChat').get()).size, 1);
  const { id: id2 } = await call(o, { op: 'faPost', rid, x: 'Well met.' });
  assert.equal((await db.doc(`faRel/${rid}/chat/${id2}`).get()).get('ro'), 'd', 'the Diplomatic Officer is marked');
  await rejects(call(o, { op: 'faPost', rid, x: 'Too soon.' }), 'fa_paced');
  await rejects(call(x, { op: 'faPost', rid, x: 'Let me in.' }), 'PERMISSION_DENIED');
  await call(m, { op: 'faReact', rid, id: id2, k: 'bravo' });
  assert.equal((await db.doc(`faRel/${rid}/chat/${id2}`).get()).get('rv')[m.uid], 'bravo');
  assert.equal((await db.doc(`alReactions/${m.uid}/items/${id2}`).get()).get('rid'), rid);
  /* pins: either side's representative, not a plain member */
  await rejects(call(m, { op: 'faPin', rid, id, on: true }), 'PERMISSION_DENIED');
  const { pin } = await call(o, { op: 'faPin', rid, id, on: true });
  assert.equal(pin[0].id, id); assert.equal(pin[0].bal, B); assert.equal(pin[0].al, A);
  await call(a, { op: 'faPin', rid, id, on: false });
  assert.equal((await db.doc(`faRel/${rid}/priv/s`).get()).get('pin').length, 0);
  const aud = await db.collection('faAudit').where('rid', '==', rid).get();
  assert.ok(aud.docs.some(d => d.get('k') === 'pin') && aud.docs.some(d => d.get('k') === 'unpin'));
  /* a writer deletes their own line; a representative any line in their channel */
  await call(a, { op: 'faDel', rid, id: id2 });
  assert.equal((await db.doc(`faRel/${rid}/chat/${id2}`).get()).exists, false);
});

test('the shared forum: topics in its categories, replies, followers told once a topic, locks', async () => {
  const [a, b, m] = await Promise.all([player('meridian'), player('emberisles'), player('emberisles')]);
  const [A, B] = await Promise.all([found(a, 'trade'), found(b, 'trade')]);
  await join(B, m);
  const rid = await relate(a, A, b, B);
  await rejects(call(a, { op: 'faTopic', rid, c: 'nope', ti: 'A topic', x: 'Words.' }), 'INVALID_ARGUMENT');
  const { tid } = await call(a, { op: 'faTopic', rid, c: 'treaty', ti: 'On tariffs', x: 'We propose friendship in all things economic.' });
  await call(m, { op: 'faReply', rid, tid, x: 'Agreed, in principle.' });
  await unpace(m);
  await call(m, { op: 'faReply', rid, tid, x: 'And in practice.' });
  const note = (await db.doc(`mentions/${a.uid}/m/fat_${tid}`).get()).data();
  assert.equal(note.k, 'faTopic'); assert.equal(note.n, 2, 'one notice, counting both replies');
  const T = (await db.doc(`faRel/${rid}/topics/${tid}`).get()).data();
  assert.equal(T.n, 2); assert.equal(T.c, 'treaty');
  await rejects(call(m, { op: 'faMod', rid, tid, act: 'lock' }), 'PERMISSION_DENIED');
  await call(b, { op: 'faMod', rid, tid, act: 'lock' });
  await unpace(m);
  await rejects(call(m, { op: 'faReply', rid, tid, x: 'Locked out?' }), 'fa_locked');
  const { cats } = await call(a, { op: 'faCats', rid, act: 'add', nm: 'Joint Festivals' });
  assert.equal(cats.length, 7);
  await rejects(call(a, { op: 'faCats', rid, act: 'remove', c: 'treaty' }), 'fa_cat_used');
});

test('a joint communique: drafted, approved by both for the same words, published once, and public', async () => {
  const [a, b] = await Promise.all([player('meridian'), player('jadeterraces')]);
  const [A, B] = await Promise.all([found(a, 'culture'), found(b, 'culture')]);
  const rid = await relate(a, A, b, B);
  const words = { tpl: 'friend', ti: 'A Declaration of Friendship', x: 'Our peoples declare a lasting friendship in matters of art.' };
  const { cid } = await call(a, { op: 'faCq', rid, act: 'draft', ...words });
  await rejects(call(b, { op: 'faCq', rid, cid, act: 'approve', v: 1 }), 'fa_cq_draft');
  /* what waits on whom, on the shared record (aw): nothing for a draft, the other side once submitted */
  const aw = async () => ((await db.doc(`faRel/${rid}/priv/s`).get()).get('aw') || []).filter(w => w.c === cid).map(w => w.a).sort();
  assert.deepEqual(await aw(), []);
  await call(a, { op: 'faCq', rid, cid, act: 'submit' });
  assert.deepEqual(await aw(), [B]);
  await rejects(call(a, { op: 'faCq', rid, cid, act: 'publish' }), 'fa_cq_unapproved');
  /* the other side edits: every approval goes, and the new words wait on both */
  const { v } = await call(b, { op: 'faCq', rid, cid, act: 'edit', ...words, x: words.x + ' And in music.' });
  assert.equal(v, 2);
  assert.deepEqual(await aw(), [A, B].sort());
  await rejects(call(a, { op: 'faCq', rid, cid, act: 'approve', v: 1 }), 'fa_cq_changed');
  await call(a, { op: 'faCq', rid, cid, act: 'approve', v: 2 });
  assert.deepEqual(await aw(), [B]);
  assert.equal((await call(b, { op: 'faCq', rid, cid, act: 'approve', v: 2 })).approved, true);
  assert.deepEqual(await aw(), []);
  assert.equal((await call(b, { op: 'faCq', rid, cid, act: 'publish' })).published, cid);
  const P = (await db.doc('faCq/' + cid).get()).data();
  assert.equal(P.ti, words.ti); assert.ok(P.x.endsWith('And in music.')); assert.equal(P.sg.length, 2); assert.deepEqual(P.al, [A, B].sort());
  assert.equal((await rel(rid)).pc, 1);
  assert.equal((await db.doc(`faRel/${rid}/cq/${cid}`).get()).get('st'), 'published');
  await rejects(call(a, { op: 'faCq', rid, cid, act: 'publish' }), 'fa_cq_closed');
  /* the same words again: refused at publication */
  const { cid: c2 } = await call(a, { op: 'faCq', rid, act: 'draft', ...words, x: words.x + ' And in music.' });
  await call(a, { op: 'faCq', rid, cid: c2, act: 'submit' });
  await call(b, { op: 'faCq', rid, cid: c2, act: 'approve', v: 1 });
  await rejects(call(a, { op: 'faCq', rid, cid: c2, act: 'publish' }), 'fa_cq_dup');
  /* withdrawn, a communique waits on no one */
  const { cid: c3 } = await call(a, { op: 'faCq', rid, act: 'draft', tpl: 'friend', ti: 'A Third Word', x: 'A third communique, submitted and then withdrawn.' });
  await call(a, { op: 'faCq', rid, cid: c3, act: 'submit' });
  assert.ok(((await db.doc(`faRel/${rid}/priv/s`).get()).get('aw') || []).some(w => w.c === c3 && w.a === B));
  await call(a, { op: 'faCq', rid, cid: c3, act: 'withdraw' });
  assert.ok(!((await db.doc(`faRel/${rid}/priv/s`).get()).get('aw') || []).some(w => w.c === c3));
  assert.ok((await db.doc('faCred/' + a.uid).get()).get('p').includes(cid));
});

test('severing: the leader alone; both slots free, the archives read-only; established again, linked to the last', async () => {
  const [a, b, d] = await Promise.all([player('meridian'), player('highcrags'), player('meridian')]);
  const [A, B] = await Promise.all([found(a, 'def'), found(b, 'def')]);
  await join(A, d, 'd');
  const rid = await relate(a, A, b, B);
  await rejects(call(d, { op: 'faSever', aid: A, rid }), 'PERMISSION_DENIED');
  await call(a, { op: 'faSever', aid: A, rid, why: 'We drifted apart.' });
  const R = await rel(rid);
  assert.equal(R.st, 'ended'); assert.equal(R.why, 'severed'); assert.equal(R.eb, A);
  assert.equal((await al(A)).dp.highcrags, undefined); assert.equal((await al(B)).dp.meridian, undefined);
  assert.equal((await db.doc(`faRel/${rid}/priv/s`).get()).get('why'), 'We drifted apart.');
  const off = (await db.collection('faHist').where('rid', '==', rid).get()).docs.find(h => h.get('k') === 'off');
  assert.equal(off.get('x'), 'severed', 'the public history gives the kind, not the words');
  await rejects(call(d, { op: 'faPost', rid, x: 'Hello?' }), 'fa_ended');
  const rid2 = await relate(d, A, b, B);
  assert.notEqual(rid2, rid); assert.equal((await rel(rid2)).pv, rid);
});

test('a type change ends relationships with the old type; a dissolved alliance ends its own', async () => {
  const [a, b, c] = await Promise.all([player('meridian'), player('ambershallows'), player('obsidianrim')]);
  const [A, B, C] = await Promise.all([found(a, 'research'), found(b, 'research'), found(c, 'research')]);
  const AB = await relate(a, A, b, B), CB = await relate(c, C, b, B);
  /* B (one member) becomes a trade bloc at once */
  const out = await call(b, { op: 'alEdit', aid: B, ty: 'trade' });
  assert.equal(out.faEnded, 2);
  for (const r of [AB, CB]) { const R = await rel(r); assert.equal(R.st, 'ended'); assert.equal(R.why, 'type'); }
  assert.deepEqual((await al(B)).dp, {}); assert.equal((await al(A)).dp.ambershallows, undefined);
  assert.equal((await db.doc(`faRel/${AB}/priv/s`).get()).get('why'), 'Alliance type incompatibility.');
  /* C and A again, then C dissolves */
  const AC = await relate(a, A, c, C);
  await call(c, { op: 'alLeave', aid: C, disband: true });
  const R = await rel(AC);
  assert.equal(R.st, 'ended'); assert.equal(R.why, 'disband');
  assert.equal((await al(A)).dp.obsidianrim, undefined);
});

test('an officer appointed goes into the public history; anniversaries are marked once, with the alliances told', async () => {
  const [a, b, d] = await Promise.all([player('meridian'), player('stormwrack'), player('meridian')]);
  const [A, B] = await Promise.all([found(a, 'trade'), found(b, 'trade')]);
  await join(A, d);
  await call(a, { op: 'alRole', aid: A, id: d.uid, r: 'd' });
  const h = await db.collection('faHist').where('al', 'array-contains', A).get();
  assert.ok(h.docs.some(x => x.get('k') === 'officer' && x.get('x') === d.name));
  const rid = await relate(d, A, b, B);
  await db.doc('faRel/' + rid).update({ t: Date.now() - 31 * DAY });
  const t = await call(b, { op: 'faTick', aid: B });
  assert.equal(t.marked, 1);
  assert.equal((await rel(rid)).an, 30, 'the highest milestone reached');
  const lines = await db.collection(`faRel/${rid}/chat`).where('sys', '==', 'anniv').get();
  assert.equal(lines.size, 1);
  assert.ok((await al(A)).log.some(e => e.k === 'faanniv' && e.y === '30'));
  assert.equal((await call(b, { op: 'faTick', aid: B })).skipped, true);
});

test('the directory lists every alliance with its region, type, slots and leader', async () => {
  const p = await player('mistral', 'Dir Leader'), P = await found(p, 'def', 'Directory Test');
  const { list, regs } = await call(p, { op: 'faDir', fresh: true });
  const me = list.find(r => r.id === P);
  assert.equal(me.reg, 'mistral'); assert.equal(me.ty, 'def'); assert.equal(me.el, true); assert.equal(me.act, true);
  assert.ok(regs.includes('mistral')); assert.ok(!regs.includes('terra'));
});

test('admins suspend, restore and end a relationship, and check and repair the slots; never across types', async () => {
  const [a, b] = await Promise.all([player('meridian'), player('sunkenkingdoms')]);
  const [A, B] = await Promise.all([found(a, 'culture'), found(b, 'culture')]);
  const rid = await relate(a, A, b, B);
  await rejects(console_(a, { op: 'faAdmin', act: 'suspend', rid, why: 'x' }), 'PERMISSION_DENIED');
  await console_(admin, { op: 'faAdmin', act: 'suspend', rid, why: 'Reports under review.' });
  assert.equal((await rel(rid)).st, 'suspended');
  await rejects(call(a, { op: 'faPost', rid, x: 'Anyone?' }), 'fa_suspended');
  await console_(admin, { op: 'faAdmin', act: 'restore', rid, why: 'Reviewed.' });
  assert.equal((await rel(rid)).st, 'active');
  /* a stale slot, and a missing one: found, and put right */
  await db.doc('alliances/' + A).update({ 'dp.longvalley': 'AAAAAAAAAAAAAAAAAAAA' });
  await db.doc('alliances/' + B).update({ dp: {} });
  const { issues } = await console_(admin, { op: 'faAdmin', act: 'check' });
  assert.ok(issues.some(i => i.k === 'slot_stale' && i.aid === A));
  assert.ok(issues.some(i => i.k === 'slot_missing' && i.aid === B));
  await console_(admin, { op: 'faAdmin', act: 'repair' });
  assert.equal((await al(A)).dp.longvalley, undefined); assert.equal((await al(B)).dp.meridian, rid);
  const after = (await console_(admin, { op: 'faAdmin', act: 'check' })).issues.filter(i => i.rid === rid || i.aid === A || i.aid === B);
  assert.deepEqual(after, []);
  /* a restore cannot join two types */
  await console_(admin, { op: 'faAdmin', act: 'suspend', rid, why: 'Again.' });
  await db.doc('alliances/' + B).update({ ty: 'def' });
  await rejects(console_(admin, { op: 'faAdmin', act: 'restore', rid, why: 'No.' }), 'fa_restore');
  await console_(admin, { op: 'faAdmin', act: 'end', rid, why: 'Types differ.' });
  assert.equal((await rel(rid)).why, 'admin');
  const st = await console_(admin, { op: 'faAdmin', act: 'stats' });
  assert.ok(st.requests.sent >= 1); assert.ok(typeof st.relationships.active === 'number');
  const audit = await db.collection('adminAudit').where('target', '==', rid).get();
  assert.ok(audit.docs.some(x => x.get('action') === 'fa_suspend') && audit.docs.some(x => x.get('action') === 'fa_end'));
});
