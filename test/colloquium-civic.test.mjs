// Colloquium Conditorum against the real callable (functions/colloquium.js through civic, the board's ops in
// functions/board.js) on the emulators: who may do what, the lifecycle and its proclamations, votes, official responses,
// closure, the schedule, and that a retry never makes a second line. Run with npm run test:civic.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { ccTick, ccEventId } from '../functions/colloquium.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
if (!getApps().length) initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), H = 3600000, DAY = 24 * H;
const REGIONS = JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8')).regions.map(r => r.id), CHATS = [...REGIONS, 'world', 'fr', 'es'];

async function sign(method, data) { const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) }); const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken }; }
async function player(linked = false, reg = 'meridian', nation = true) {
  let p;
  if (linked) { const email = `cc-${crypto.randomUUID()}@example.test`, password = 'test-only-password'; await auth.createUser({ email, password, emailVerified: true }); p = await sign('signInWithPassword', { email, password }); }
  else p = await sign('signUp', {});
  if (nation) await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify({ reg, name: 'N' + p.uid.slice(0, 6), pop: 10, s: { civil: 50, econ: 50, pol: 50 } }), reg, name: 'N' + p.uid.slice(0, 6), pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  return p;
}
async function call(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', ...(p ? { authorization: 'Bearer ' + p.token } : {}) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status });
  return b.result;
}
const civic = call;
const rejects = (pr, code) => assert.rejects(pr, e => e.code === code || e.status === code, 'expected ' + code);
const unpace = p => db.doc('cbPace/' + p.uid).delete();
const ask = async (p, ti, n = 1) => { await unpace(p); return (await civic(p, { op: 'cbTopic', reg: 'colloquium', cs: n, ti, x: 'About ' + ti + '.' })).id; };
const sess = async n => (await db.doc('colloquium/' + n).get()).data();
const Q = async id => (await db.doc('cb/colloquium/posts/' + id).get()).data();

/* two admins: the server paces every account's Colloquium requests (20 at once, then one every three seconds, functions/civic.js),
   and on a fast runner one admin's whole share of these tests would come within the burst */
let admin, admin2, guest, reg, founder, club, qG, qR, qF, qC;
before(async () => {
  for (const c of ['colloquium', 'colloquiumMeta', 'colloquiumStat', 'ccVotes', 'ccPart']) await db.recursiveDelete(db.collection(c));
  await db.recursiveDelete(db.doc('cb/colloquium'));
  admin = await player(true); await auth.setCustomUserClaims(admin.uid, { admin: true });
  admin2 = await player(true); await auth.setCustomUserClaims(admin2.uid, { admin: true });
  guest = await player(false); reg = await player(true, 'frostmarch'); founder = await player(true); club = await player(true, 'wildwood');
  await db.doc('shop/' + founder.uid).set({ owns: { founder: true } });
  await db.doc('shop/' + club.uid).set({ vip: { until: Date.now() + 30 * DAY } });
});

test('only the developer prepares a session; the first is a draft nobody else reads, and numbers follow in order', async () => {
  await rejects(civic(reg, { op: 'ccSeed' }), 'PERMISSION_DENIED');
  await rejects(civic(founder, { op: 'ccSave', ti: 'Mine' }), 'PERMISSION_DENIED');
  await rejects(civic(club, { op: 'ccOpen', n: 1 }), 'PERMISSION_DENIED');
  assert.deepEqual(await civic(admin, { op: 'ccSeed' }), { n: 1 });
  assert.deepEqual(await civic(admin, { op: 'ccSeed' }), { n: 0 }, 'only once');
  const s = await sess(1);
  assert.equal(s.st, 'draft'); assert.equal(s.pub, false); assert.equal(s.ti, 'The First Dialogue'); assert.equal(s.dur, 72 * H);
  assert.equal((await db.doc('colloquiumMeta/now').get()).exists, false, 'nothing announced');
  assert.deepEqual(await civic(admin, { op: 'ccSave' }), { n: 2 }, 'the next number is the server’s');
  await civic(admin, { op: 'ccDrop', n: 2 });
  assert.equal((await db.doc('colloquium/2').get()).exists, false);
  await rejects(ask(guest, 'Too early'), 'cc_missing');
});

test('opening proclaims it once in every region’s chat, the world, French and Spanish chats, and the notice every game reads', async () => {
  const r = await civic(admin, { op: 'ccOpen', n: 1 });
  assert.equal(r.k, 'open'); assert.equal(r.delivered, CHATS.length); assert.equal(r.chats, CHATS.length);
  const id = ccEventId(1, 'open');
  const lines = await db.getAll(...CHATS.map(c => db.doc(`rchat/${c}/chat/${id}`)));
  for (const [i, l] of lines.entries()) { assert.ok(l.exists, CHATS[i]); assert.equal(l.get('a'), 'system'); assert.equal(l.get('nm'), 'SYSTEM'); assert.equal(l.get('sys'), 'cc'); assert.equal(l.get('cc').k, 'open'); }
  assert.equal((await db.doc('rchat/amb/chat/' + id).get()).exists, false, 'not the ambassadors’ chat');
  const now = (await db.doc('colloquiumMeta/now').get()).data();
  assert.equal(now.n, 1); assert.equal(now.st, 'open'); assert.equal(now.ev.k, 'open'); assert.equal(now.ev.id, id);
  const s = await sess(1);
  assert.equal(s.pub, true); assert.ok(s.ev.open.ok); assert.ok(Math.abs(s.cl - s.op - 72 * H) < 5);
  /* delivered again, twice, and the schedule's pass: still one line in each chat */
  await civic(admin, { op: 'ccRedeliver', n: 1, k: 'open' }); await civic(admin, { op: 'ccRedeliver', n: 1, k: 'open' });
  await ccTick(db, new Set(REGIONS));
  for (const c of ['meridian', 'world', 'fr', 'es']) {
    const all = (await db.collection(`rchat/${c}/chat`).where('sys', '==', 'cc').get()).docs.filter(d => d.get('cc').n === 1 && d.get('cc').k === 'open');
    assert.equal(all.length, 1, c);
  }
  assert.deepEqual(await civic(admin, { op: 'ccCheck', n: 1, k: 'open' }), { id, chats: CHATS.length, found: CHATS.length, missing: [] });
  await rejects(civic(admin, { op: 'ccOpen', n: 1 }), 'cc_state');
});

test('every ruler asks alike: a guest, a Registered Nation, a Founder and a Club member; never without a nation or signed out', async () => {
  qG = await ask(guest, 'Will there be naval battles?'); qR = await ask(reg, 'How do you balance food?');
  qF = await ask(founder, 'What is next for Mars?'); qC = await ask(club, 'Why Latin?');
  for (const id of [qG, qR, qF, qC]) { const q = await Q(id); assert.equal(q.cs, 1); assert.equal(q.vc, 0); assert.equal(q.qs, 'await'); }
  assert.equal((await Q(qF)).fd, true, 'the Founder keeps their mark, nothing more');
  const bare = await player(false, 'meridian', false);
  await rejects(ask(bare, 'No nation'), 'nation_required');
  await rejects(call(null, { op: 'cbTopic', reg: 'colloquium', cs: 1, ti: 'Signed out', x: 'x' }), 'UNAUTHENTICATED');
  await rejects(call(null, { op: 'ccVote', q: qG }), 'UNAUTHENTICATED');
  const s = await sess(1);
  assert.equal(s.q, 4); assert.equal(s.p, 4);
  const st = (await db.doc('colloquiumStat/1').get()).data();
  assert.equal(st.rg.meridian, 2); assert.equal(st.rg.frostmarch, 1); assert.equal(st.rg.wildwood, 1);
});

test('one ruler puts at most ten questions to a session', async () => {
  for (let i = 2; i <= 10; i++) await ask(guest, 'Question number ' + i);
  await rejects(ask(guest, 'The eleventh'), 'cc_q_max');
  assert.equal((await sess(1)).q, 13);
});

test('support: one vote a ruler a question, the same weight for all, withdrawn at will, never one’s own', async () => {
  assert.deepEqual(await civic(reg, { op: 'ccVote', q: qG, on: true }), { on: true, vc: 1 });
  assert.deepEqual(await civic(reg, { op: 'ccVote', q: qG, on: true }), { on: true, vc: 1 }, 'a second vote does not count');
  assert.deepEqual(await civic(reg, { op: 'ccVote', q: qG, on: false }), { on: false, vc: 0 });
  assert.equal((await db.doc(`ccVotes/${qG}~${reg.uid}`).get()).exists, false);
  await civic(reg, { op: 'ccVote', q: qG }); await civic(founder, { op: 'ccVote', q: qG }); await civic(club, { op: 'ccVote', q: qG });
  assert.equal((await Q(qG)).vc, 3, 'a Founder’s and a Club member’s count one each');
  await rejects(civic(guest, { op: 'ccVote', q: qG }), 'cc_own');
  assert.deepEqual(await civic(guest, { op: 'ccVote', q: qR }), { on: true, vc: 1 }, 'a guest may support another’s');
  assert.equal((await sess(1)).v, 4);
});

test('follow-up questions and discussion under a question; the asker hears of replies', async () => {
  await unpace(reg);
  await civic(reg, { op: 'cbReply', reg: 'colloquium', topic: qG, x: 'And what about submarines?' });
  assert.equal((await Q(qG)).rc, 1);
  assert.equal((await db.doc(`cbWatch/${guest.uid}/t/${qG}`).get()).get('n'), 1);
  await unpace(guest);
  await civic(guest, { op: 'cbReply', reg: 'colloquium', topic: qR, x: 'Me too.' });
  assert.equal((await sess(1)).r, 2);
});

test('official responses are the developer’s alone: published, edited, clarified, and the asker hears of each', async () => {
  await rejects(civic(reg, { op: 'ccAnswer', q: qG, x: 'Yes.', qs: 'answered' }), 'PERMISSION_DENIED');
  await rejects(civic(founder, { op: 'ccClarify', q: qG, x: 'Hm.' }), 'PERMISSION_DENIED');
  await rejects(civic(admin, { op: 'ccAnswer', q: qG, x: '', qs: 'answered' }), 'INVALID_ARGUMENT');
  const r = await civic(admin, { op: 'ccAnswer', q: qG, x: 'Yes, in the spring.', qs: 'answered', nm: 'Pascal', rl: 'Founder & Developer' });
  assert.equal(r.first, true);
  let q = await Q(qG);
  assert.equal(q.qs, 'answered'); assert.equal(q.an.x, 'Yes, in the spring.'); assert.equal(q.an.nm, 'Pascal'); assert.equal(q.an.rl, 'Founder & Developer'); assert.ok(!q.an.ed);
  const s = await sess(1); assert.equal(s.a, 1); assert.ok(s.la > 0);
  assert.ok((await db.doc('colloquiumMeta/now').get()).get('la') > 0, 'the menu’s dot for new responses');
  let m = (await db.collection(`mentions/${guest.uid}/m`).get()).docs.map(d => d.data());
  assert.equal(m.filter(x => x.k === 'cca').length, 1); assert.equal(m[0].reg, 'colloquium'); assert.equal(m[0].tid, qG);
  assert.equal((await civic(admin, { op: 'ccAnswer', q: qG, x: 'Yes, in the spring of 2027.', qs: 'answered' })).first, false);
  q = await Q(qG); assert.ok(q.an.ed > 0, 'marked edited');
  await civic(admin, { op: 'ccClarify', q: qG, x: 'Submarines later.' });
  q = await Q(qG); assert.equal(q.an.c.length, 1);
  m = (await db.collection(`mentions/${guest.uid}/m`).get()).docs.map(d => d.data());
  assert.equal(m.filter(x => x.k === 'cca').length, 1, 'an edit tells nobody'); assert.equal(m.filter(x => x.k === 'ccc').length, 1);
  await civic(admin, { op: 'ccAnswer', q: qC, x: 'That one I keep for later.', qs: 'declined' });
  assert.equal((await Q(qC)).qs, 'declined'); assert.equal((await sess(1)).a, 1, 'declined is no answer');
  assert.equal((await db.doc('colloquiumStat/1').get()).get('rt').c, 2);
});

test('the existing moderation holds: a silenced, hidden or banned ruler cannot ask', async () => {
  const s1 = await player(true), s2 = await player(true), s3 = await player(true);
  await db.doc('rcMute/' + s1.uid).set({ until: Date.now() + H, why: 'Spam', by: admin.uid, t: Date.now(), nm: 'x', reg: 'meridian' });
  await rejects(ask(s1, 'Silenced'), 'cc_silenced');
  await unpace(s1); await rejects(civic(s1, { op: 'cbReply', reg: 'colloquium', topic: qR, x: 'Hi' }), 'cc_silenced');
  await db.doc('mod/' + s2.uid).set({ hidden: true }); await rejects(ask(s2, 'Hidden'), 'moderated');
  await db.doc('bans/' + s3.uid).set({ t: Date.now() }); await rejects(ask(s3, 'Banned'), 'banned');
  await rejects(civic(s3, { op: 'ccVote', q: qR }), 'banned');
});

test('no player speaks as the SYSTEM: a chat line they post never carries a proclamation', async () => {
  await db.doc('rcPace/' + reg.uid).delete();
  const r = await civic(reg, { op: 'rcPost', reg: 'frostmarch', x: 'Hello', sys: 'cc', a: 'system', nm: 'SYSTEM', cc: { n: 1, k: 'open' } });
  const l = (await db.doc('rchat/frostmarch/chat/' + r.id).get()).data();
  assert.equal(l.a, reg.uid); assert.notEqual(l.sys, 'cc'); assert.equal(l.cc, undefined); assert.notEqual(l.nm, 'SYSTEM');
});

test('an extension moves the close and tells every chat; at its time the session closes, and takes nothing new but the developer’s', async () => {
  const before = await sess(1);
  const r = await civic(admin, { op: 'ccExtend', n: 1, h: 24 });
  assert.equal(r.k, 'ext1'); assert.equal(r.cl, before.cl + 24 * H); assert.equal(r.delivered, CHATS.length);
  assert.equal((await db.doc('rchat/meridian/chat/' + ccEventId(1, 'ext1')).get()).get('cc').cl, before.cl + 24 * H);
  assert.equal((await db.doc('colloquiumMeta/now').get()).get('cl'), before.cl + 24 * H);
  await rejects(civic(admin, { op: 'ccExtend', n: 1, h: 0 }), 'INVALID_ARGUMENT');
  /* its time comes: any game's nudge closes it, once */
  await db.doc('colloquium/1').update({ cl: Date.now() - 1000 });
  await rejects(ask(reg, 'Too late'), 'cc_closed');
  assert.deepEqual((await civic(guest, { op: 'ccNudge', n: 1 })).done, ['close']);
  assert.deepEqual((await civic(reg, { op: 'ccNudge', n: 1 })).done, [], 'a second nudge does nothing');
  const s = await sess(1); assert.equal(s.st, 'closed'); assert.ok(s.ev.close.ok);
  assert.ok((await db.doc('rchat/world/chat/' + ccEventId(1, 'close')).get()).exists);
  await unpace(reg); await rejects(civic(reg, { op: 'cbReply', reg: 'colloquium', topic: qG, x: 'Late' }), 'cc_closed');
  await rejects(civic(founder, { op: 'ccVote', q: qR }), 'cc_closed');
  await unpace(reg); await rejects(civic(reg, { op: 'cbEdit', reg: 'colloquium', topic: qR, ti: 'Edited', x: 'Edited' }), 'cc_closed');
  /* the developer answers what is still outstanding, and may still reply as the team */
  assert.equal((await civic(admin, { op: 'ccAnswer', q: qF, x: 'Mars comes after the Moon.', qs: 'answered' })).first, true);
  await civic(admin, { op: 'cbReply', reg: 'colloquium', topic: qF, x: 'More soon.', as: 'team', nm: 'Pascal' });
  assert.equal((await sess(1)).a, 2);
  await civic(admin, { op: 'ccArchive', n: 1, ce: 'Thank you, rulers.' });
  const a = await sess(1); assert.equal(a.st, 'arch'); assert.equal(a.pub, true); assert.equal(a.ce, 'Thank you, rulers.');
  assert.equal((await Q(qG)).an.x, 'Yes, in the spring of 2027.', 'the proceedings stay');
});

test('the schedule: an announced session opens at its time, gives one final call, closes, and a lost line is delivered again', async () => {
  const at = Date.now() + 2 * H, { n } = await civic(admin2, { op: 'ccSave', ti: 'The Second Dialogue', at, dur: 72 });
  assert.equal(n, 2);
  const r = await civic(admin2, { op: 'ccAnnounce', n });
  assert.equal(r.k, 'ann'); assert.equal(r.delivered, CHATS.length);
  let now = (await db.doc('colloquiumMeta/now').get()).data(); assert.equal(now.n, 2); assert.equal(now.st, 'ann'); assert.equal(now.ev.k, 'ann');
  await rejects(ask(reg, 'Before the opening', 2), 'cc_closed');
  /* its opening time passes */
  await db.doc('colloquium/2').update({ op: Date.now() - 1000, cl: Date.now() - 1000 + 72 * H });
  assert.deepEqual((await civic(guest, { op: 'ccNudge', n: 2 })).done, ['open']);
  assert.ok(await ask(reg, 'Now it is open', 2));
  /* 24 hours before its close: the final call, once */
  await db.doc('colloquium/2').update({ op: Date.now() - 20 * H, cl: Date.now() + 23 * H });
  assert.deepEqual(await ccTick(db, new Set(REGIONS)), { 2: ['remind'] });
  assert.deepEqual(await ccTick(db, new Set(REGIONS)), {});
  assert.ok((await db.doc('rchat/meridian/chat/' + ccEventId(2, 'remind')).get()).exists);
  /* a short session gets no final call */
  /* its close: the schedule concludes it, and a line lost on the way is delivered again on a later pass */
  await db.doc('colloquium/2').update({ cl: Date.now() - 1000 });
  assert.deepEqual(await ccTick(db, new Set(REGIONS)), { 2: ['close'] });
  await db.doc('rchat/meridian/chat/' + ccEventId(2, 'close')).delete();
  await db.doc('colloquium/2').update({ 'ev.close.ok': false });
  const out = await ccTick(db, new Set(REGIONS), () => Date.now() + 120000);
  assert.deepEqual(out, { 2: ['retry:close'] });
  assert.ok((await db.doc('rchat/meridian/chat/' + ccEventId(2, 'close')).get()).exists);
  now = (await db.doc('colloquiumMeta/now').get()).data(); assert.equal(now.st, 'closed'); assert.equal(now.ev.k, 'close');
  /* the older session's notice stays the newer one's */
  await civic(admin2, { op: 'ccAnswer', q: qR, x: 'Carefully.', qs: 'answered' });
  assert.equal((await db.doc('colloquiumMeta/now').get()).get('n'), 2);
});

test('readers, impressions and visits count each player once', async () => {
  for (const p of [guest, guest, reg]) await civic(p, { op: 'ccSeen', n: 2, k: 'rd' });
  await civic(reg, { op: 'ccSeen', n: 2, k: 'chat' }); await civic(reg, { op: 'ccSeen', n: 2, k: 'chat' }); await civic(founder, { op: 'ccSeen', n: 2, k: 'bell' });
  const st = (await db.doc('colloquiumStat/2').get()).data();
  assert.equal(st.rd, 2); assert.equal(st.chat, 1); assert.equal(st.bell, 1);
  await rejects(civic(reg, { op: 'ccSeen', n: 2, k: 'votes' }), 'INVALID_ARGUMENT');
});
