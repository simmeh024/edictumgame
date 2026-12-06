// Certamen on the server (functions/certamen.js), against the emulators: editions from the first entry to the podium,
// with Certamen's clock moved by ctTest/clock (honoured in the emulators only).
//   npm run test:certamen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { CT, ctTimes, ctAnnId, ctAnnText, roman } from '../functions/certamen-core.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), DAY = 86400000, H = 3600000;

async function sign(method, data) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken };
}
async function player(name, { linked = true, old = true, reg = 'meridian', extra = {} } = {}) {
  let p;
  if (linked) { const email = `ct-${crypto.randomUUID()}@example.test`, password = 'test-only-password'; await auth.createUser({ email, password, emailVerified: true }); p = await sign('signInWithPassword', { email, password }); }
  else p = await sign('signUp', {});
  const j = { reg, name, ruler: 'Ruler of ' + name, seed: name.toLowerCase(), pop: 10, s: { civil: 50, econ: 50, pol: 50 }, founded: Date.now() - 9 * DAY, ...extra };
  await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify(j), reg, name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  if (old) { const s = await db.doc('nations/' + p.uid).get(); await db.doc('accountIdentity/' + p.uid).set({ nationAt: Date.now() - 2 * DAY, nationGeneration: s.createTime.toMillis() }, { merge: true }); }
  return { ...p, name };
}
async function staffer(name, claims) {
  const p = await player(name);
  await auth.setCustomUserClaims(p.uid, claims);
  return { ...p, token: (await sign('signInWithCustomToken', { token: await auth.createCustomToken(p.uid, claims) })).token };
}
/* a call; the civic function paces each player (30 at once, then one a second: functions/pace.js), which a fast machine
   running one player through weeks of calls can reach, so a paced call waits and goes again */
async function civic(p, data, tries = 12) {
  try { return await civic1(p, data); }
  catch (e) { if (e.code !== 'paced' || tries <= 0) throw e; await new Promise(r => setTimeout(r, 1100)); return civic(p, data, tries - 1); }
}
async function civic1(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status }); return b.result;
}
/* a change to a player's saved nation, as its game would save it */
async function save(p, f) { const ref = db.doc('nations/' + p.uid), s = await ref.get(); await ref.update({ j: JSON.stringify(f(JSON.parse(s.get('j')))), rev: (s.get('rev') || 1) + 1 }); }
const rejects = (p, code) => assert.rejects(p, e => e.code === code || e.status === code, code);
const clockTo = t => db.doc('ctTest/clock').set({ skew: t - Date.now() });
const flag = i => ({ p: 'tri-v', c: ['#0F6E67', '#FFFFFF', '#15245' + i], e: 'star', ec: '#C8102E' });
const ids = async e => new Map((await db.collection(`certamen/${e}/entries`).get()).docs.map(d => [d.get('u'), d.id]));

test('Edition I, Sedes Potestatis: an office to enter, the copy kept and the copy voters see', async () => {
  const t = ctTimes(1);
  await clockTo(t.open + 2 * H);
  const office = { r: 'forum', fl: 'marble', pc: [['desk', 3, 4]] };
  const [A, B] = await Promise.all([player('Valdoria', { extra: { ofc: office, flag: flag(1), rpt: { s: 'face-v' }, ach: { 'asm-senate': 5, 'war-x': 2 }, stock: { goods: 5 } } }), player('Bareland')]);
  const st = await civic(A, { op: 'ctState' });
  assert.equal(st.e, 1); assert.equal(st.phase, 'entries'); assert.equal(st.c, 'sedes'); assert.equal(st.s, 1); assert.equal(st.w, 1); assert.equal(st.n, 0); assert.equal(st.reg, true);
  assert.deepEqual(st.plan[1].c, [...CT.CATS], 'Season I in the given order'); assert.ok(st.plan[2], 'Season II written ahead');
  const sum = (await db.doc('certamen/1').get()).data();
  assert.equal(sum.st, 'entries'); assert.equal(sum.c, 'sedes'); assert.equal(sum.open, t.open);
  assert.equal((await db.doc('certamen/2').get()).get('st'), 'scheduled', 'the next edition is announced');
  await rejects(civic(B, { op: 'ctEnter' }), 'ct_empty');
  const r = await civic(A, { op: 'ctEnter', o: 'ignored' });
  assert.equal(r.first, true); assert.equal(r.fresh, true); assert.equal(r.o, 'own', 'its own office');
  const kept = JSON.parse(r.d);
  assert.deepEqual(kept.ofc, office); assert.equal(kept.name, 'Valdoria'); assert.deepEqual(kept.ach, { 'asm-senate': 5 }); assert.ok(!('stock' in kept));
  const gal = (await db.doc(`certamen/1/gallery/${r.e}`).get()).data(), seen = JSON.parse(gal.d);
  assert.equal(gal.c, 'sedes'); assert.ok(gal.k >= 0 && gal.k < 1);
  assert.equal(seen.name, 'Civitas'); assert.equal(seen.ruler, 'Civis'); assert.equal(seen.rpt.s, 'face-v', 'the leader keeps the face'); assert.ok(!gal.d.includes('Valdoria'));
  const entry = (await db.doc(`certamen/1/entries/${r.e}`).get()).data();
  assert.equal(entry.u, A.uid); assert.equal(entry.nm, 'Valdoria'); assert.equal(entry.rg, 'meridian');
  assert.equal((await civic(A, { op: 'ctState' })).mine.e, r.e);
  /* any office: a room for Certamen, any of the thirteen, decorated for the entry alone; a nation without an office enters it */
  const room = { r: 'board', d: { r: 'board', f: 'oak', p: [['desk', 4, 5, 90]] } };
  await save(B, j => ({ ...j, cto: { r: 'moon' } }));
  await rejects(civic(B, { op: 'ctEnter', o: 'ct' }), 'ct_empty');
  await save(B, j => ({ ...j, cto: room }));
  const rb = await civic(B, { op: 'ctEnter' });
  assert.equal(rb.o, 'ct', 'the only office it has'); assert.deepEqual(JSON.parse(rb.d).ofc, room); assert.equal((await db.doc(`certamen/1/entries/${rb.e}`).get()).get('o'), 'ct');
  await save(B, j => ({ ...j, cto: { r: 'sanctum', d: { r: 'board', f: 'oak' } } }));
  assert.deepEqual(JSON.parse((await civic(B, { op: 'ctEnter', o: 'ct' })).d).ofc, { r: 'sanctum' }, 'a decoration made for another room is left out');
  /* a nation with both enters the one it chooses */
  await save(A, j => ({ ...j, cto: room }));
  const ra = await civic(A, { op: 'ctEnter', o: 'ct' });
  assert.equal(ra.o, 'ct'); assert.deepEqual(JSON.parse(ra.d).ofc, room); assert.equal(ra.e, r.e, 'the same entry, replaced');
  assert.deepEqual(JSON.parse((await civic(A, { op: 'ctEnter', o: 'own' })).d).ofc, office);
});

test('a whole edition: enter, replace, withdraw, vote blind, change a ballot, report, and the podium with its prizes', async () => {
  const E = 3, t = ctTimes(E);   // Vexillum
  const [A, B, C, D, Ee, F, G] = await Promise.all(['Aland', 'Bland', 'Cland', 'Dland', 'Eland', 'Fland', 'Gland'].map((n, i) => player(n, { reg: i % 2 ? 'aurelia' : 'meridian', extra: { flag: flag(i) } })));
  const guest = await player('Guestland', { linked: false, extra: { flag: flag(8) } }), young = await player('Youngland', { old: false, extra: { flag: flag(9) } });
  const admin = await staffer('Deskland', { admin: true });

  /* entries */
  await clockTo(t.open + H);
  let st = await civic(A, { op: 'ctState' });
  assert.equal(st.e, E); assert.equal(st.c, 'vexillum'); assert.equal(st.w, 3); assert.equal(st.phase, 'entries'); assert.equal(st.mine, null);
  await rejects(civic(A, { op: 'ctVote', v: [] }), 'ct_not_voting');
  const firsts = [];
  for (const p of [A, B, C, D, Ee, F]) firsts.push((await civic(p, { op: 'ctEnter' })).first);
  assert.deepEqual(firsts, [true, false, false, false, false, false], 'the server says whose entry was the first one in');
  assert.equal((await civic(young, { op: 'ctEnter' })).first, false, 'a new nation may enter');
  assert.equal((await civic(guest, { op: 'ctEnter' })).fresh, true, 'a guest nation may enter too');
  assert.deepEqual(await civic(guest, { op: 'ctWithdraw' }), { ok: true });
  const again = await civic(A, { op: 'ctEnter' });
  assert.equal(again.first, false); assert.equal(again.fresh, false, 'entering again replaces the entry');
  assert.deepEqual(await civic(F, { op: 'ctWithdraw' }), { ok: true });
  assert.deepEqual(await civic(F, { op: 'ctWithdraw' }), { ok: false });
  assert.deepEqual(await civic(young, { op: 'ctWithdraw' }), { ok: true });
  st = await civic(A, { op: 'ctState' });
  assert.equal(st.n, 5, 'five entries are in'); assert.equal(st.allow, 3); assert.deepEqual(JSON.parse(st.mine.d), { flag: flag(0) });
  assert.equal((await db.collection(`certamen/${E}/entries`).get()).size, 5); assert.equal((await db.collection(`certamen/${E}/gallery`).get()).size, 5);
  assert.notEqual((await db.doc(`certamen/${E}`).get()).get('pub'), 1, 'the gallery is not public during entries');

  /* voting */
  await clockTo(t.close + H);
  st = await civic(G, { op: 'ctState' });
  assert.equal(st.phase, 'voting'); assert.equal(st.allow, 3); assert.deepEqual(st.ballot, []);
  assert.equal((await db.doc(`certamen/${E}`).get()).get('pub'), 1, 'the gallery opens with the voting');
  await rejects(civic(F, { op: 'ctEnter' }), 'ct_closed');
  await rejects(civic(A, { op: 'ctWithdraw' }), 'ct_closed');
  const gv = await civic(guest, { op: 'ctVote', v: [] });
  assert.equal(gv.ok, true, 'a guest nation may vote too');
  assert.equal((await db.doc(`certamen/${E}/ballots/${guest.uid}`).get()).get('g'), 1, 'its ballot is marked for the staff');
  await rejects(civic(young, { op: 'ctVote', v: [] }), 'nation_too_young');
  const own = await ids(E), e = p => own.get(p.uid);
  await rejects(civic(A, { op: 'ctVote', v: [e(A)] }), 'INVALID_ARGUMENT');
  await rejects(civic(A, { op: 'ctVote', v: [e(B), e(B)] }), 'INVALID_ARGUMENT');
  await rejects(civic(A, { op: 'ctVote', v: [e(B), e(C), e(D), e(Ee)] }), 'INVALID_ARGUMENT');
  await rejects(civic(A, { op: 'ctVote', v: ['x'.repeat(20)] }), 'ct_gone');
  const vote = (p, ...v) => civic(p, { op: 'ctVote', v: v.map(e) });
  assert.equal((await vote(A, B, C, D)).first, true);
  await vote(B, C, D); await vote(C, B, D); await vote(D, B, C); await vote(Ee, B); await vote(F, B, C, Ee);
  assert.equal((await vote(A, B, C, Ee)).first, false, 'a change of mind is not a second ballot');
  assert.deepEqual((await civic(A, { op: 'ctState' })).ballot, [e(B), e(C), e(Ee)]);
  await vote(G, D); await vote(G);   // and an empty ballot takes the votes back
  /* reports */
  await rejects(civic(A, { op: 'ctReport', eid: e(A), why: 'copy' }), 'ct_own');
  await rejects(civic(A, { op: 'ctReport', eid: e(D), why: 'bad' }), 'INVALID_ARGUMENT');
  assert.deepEqual(await civic(A, { op: 'ctReport', eid: e(D), why: 'copy', note: 'Like <b>Bland</b>' }), { ok: true });
  assert.deepEqual(await civic(A, { op: 'ctReport', eid: e(D), why: 'hate' }), { ok: true }, 'a second report replaces the first');
  assert.equal((await db.doc(`certamen/${E}/entries/${e(D)}`).get()).get('rp'), 1);
  /* the staff see names, live votes and reports; players do not */
  await rejects(civic(A, { op: 'ctAdmin' }), 'PERMISSION_DENIED');
  const adm = await civic(admin, { op: 'ctAdmin' });
  assert.equal(adm.e, E); assert.equal(adm.phase, 'voting'); assert.equal(adm.entries.length, 5); assert.equal(adm.voters, 6); assert.equal(adm.votes, 13);
  const row = p => adm.entries.find(x => x.u === p.uid);
  assert.equal(row(B).v, 5); assert.equal(row(B).nm, 'Bland'); assert.equal(row(D).rp, 1);
  assert.equal(adm.reports.length, 1); assert.equal(adm.reports[0].why, 'hate'); assert.equal(adm.reports[0].byNm, 'Aland');

  /* the results: B 5, C 4, then D and E share third with 2 each */
  await clockTo(t.end + H);
  st = await civic(A, { op: 'ctState' });
  assert.equal(st.phase, 'results');
  const sum = (await db.doc(`certamen/${E}`).get()).data();
  assert.equal(sum.st, 'results'); assert.equal(sum.hw, 1); assert.equal(sum.res.club, 1);
  assert.equal(sum.res.all, 5); assert.equal(sum.res.voters, 6); assert.equal(sum.res.votes, 13);
  assert.deepEqual(sum.res.top.map(r => [r.nm, r.v, r.pl]), [['Bland', 5, 1], ['Cland', 4, 2], ['Dland', 2, 3], ['Eland', 2, 3]]);
  assert.deepEqual(JSON.parse(sum.res.top[0].d), { flag: flag(1) });
  const hall = await db.collection(`certamen/${E}/hall`).get();
  assert.equal(hall.size, 5); assert.equal(hall.docs.find(d => d.get('u') === A.uid).get('pl'), 0);
  const prize = (await db.doc('shopPrize/' + B.uid).get()).data();
  assert.deepEqual(Object.keys(prize.d7), ['ct-' + E], 'the winner’s week of the Club, keyed by the edition');
  assert.equal((await db.doc('shopPrize/' + C.uid).get()).exists, false, 'second place wins goods only');
  await civic(admin, { op: 'ctRunNow' });
  assert.deepEqual(Object.keys((await db.doc('shopPrize/' + B.uid).get()).get('d7')), ['ct-' + E], 'granted once');
  await rejects(civic(admin, { op: 'ctRemove', eid: e(B) }), 'ct_closed');

  /* the next edition opens at noon; two later, this one is archived */
  await clockTo(t.next + H);
  st = await civic(A, { op: 'ctState' });
  assert.equal(st.e, E + 1); assert.equal(st.c, 'scriptura'); assert.equal(st.phase, 'entries');
  await clockTo(ctTimes(E + 2).end + H);
  await civic(A, { op: 'ctState' });
  assert.equal((await db.doc(`certamen/${E}`).get()).get('st'), 'archived');
});

test('an edition nobody visited is closed by the next request, and staff may take an entry out', async () => {
  const E = 10, t = ctTimes(E);
  const [P, Q, R] = await Promise.all(['Pland', 'Qland', 'Rland'].map((n, i) => player(n, { extra: { flag: flag(i) } })));
  const mod = await staffer('Modland', { mod: true });
  await clockTo(t.open + H);
  for (const p of [P, Q, R]) await civic(p, { op: 'ctEnter' });   // Season II, week III
  const own = await ids(E);
  assert.deepEqual(await civic(mod, { op: 'ctRemove', eid: own.get(R.uid), why: 'A copy' }), { ok: true });
  assert.deepEqual(await civic(mod, { op: 'ctRemove', eid: own.get(R.uid) }), { ok: false });
  assert.equal((await civic(P, { op: 'ctState' })).n, 2);
  const audit = await db.collection('adminAudit').where('action', '==', 'certamen_remove').get();
  assert.ok(audit.docs.some(d => d.get('target') === R.uid && d.get('reason') === 'A copy'));
  await clockTo(t.close + H);
  await civic(P, { op: 'ctVote', v: [own.get(Q.uid)] });
  /* nobody calls during the rest of the voting or at the close: the next request publishes the results */
  await clockTo(t.next - H);
  const st = await civic(Q, { op: 'ctState' });
  assert.equal(st.phase, 'results');
  const res = (await db.doc(`certamen/${E}`).get()).get('res');
  assert.deepEqual(res.top.map(r => [r.nm, r.v, r.pl]), [['Qland', 1, 1]]); assert.equal(res.all, 2);
  /* an edition that opened and closed with nobody at all */
  const E2 = 13, t2 = ctTimes(E2);
  await clockTo(t2.end + H);
  await civic(P, { op: 'ctState' });
  const s2 = (await db.doc(`certamen/${E2}`).get()).data();
  assert.equal(s2.st, 'results'); assert.deepEqual(s2.res.top, []); assert.equal(s2.res.all, 0);
  assert.equal((await db.doc(`certamen/${E2 - 1}`).get()).exists, false, 'an edition long past is not written');
});

test('admins cancel an edition and reorder the weeks to come; moderators may not', async () => {
  const E = 16, t = ctTimes(E);   // Season III, week II
  const P = await player('Planland', { extra: { flag: flag(5) } }), admin = await staffer('Chairland', { admin: true }), mod = await staffer('Watchland', { mod: true });
  await clockTo(t.open - DAY);
  const st = await civic(P, { op: 'ctState' });
  assert.equal(st.e, E - 1);
  const plan = st.plan, s3 = plan[3].c, s4 = plan[4].c;
  assert.ok(plan[4], 'the season after is written ahead');
  /* reorder Season IV */
  await rejects(civic(mod, { op: 'ctPlanEdit', s: 4, c: s4 }), 'PERMISSION_DENIED');
  await rejects(civic(admin, { op: 'ctPlanEdit', s: 4, c: s4.slice(1) }), 'ct_plan');
  await rejects(civic(admin, { op: 'ctPlanEdit', s: 3, c: [s3[1], s3[0], ...s3.slice(2)] }), 'ct_plan');   // its first week has opened
  const next = [...s4.slice(1), s4[0]].join() !== s4.join() && s4[1] !== s3[6] ? [...s4.slice(1), s4[0]] : [s4[0], s4[2], s4[1], ...s4.slice(3)];
  assert.deepEqual(await civic(admin, { op: 'ctPlanEdit', s: 4, c: next }), { ok: true });
  assert.deepEqual((await db.doc('certamenPlan/main').get()).get('s')[4].c, next);
  /* cancel the next edition, and put it back on */
  await rejects(civic(mod, { op: 'ctCancel', e: E, why: 'x' }), 'PERMISSION_DENIED');
  await rejects(civic(admin, { op: 'ctCancel', e: E - 3 }), 'INVALID_ARGUMENT');
  assert.deepEqual(await civic(admin, { op: 'ctCancel', e: E, why: 'A <b>fault</b>' }), { ok: true });
  let s = (await db.doc(`certamen/${E}`).get()).data();
  assert.equal(s.st, 'cancelled'); assert.equal(s.cx, 'A bfault/b');
  await clockTo(t.open + H);
  assert.equal((await civic(P, { op: 'ctState' })).phase, 'cancelled');
  await rejects(civic(P, { op: 'ctEnter' }), 'ct_cancelled');
  assert.deepEqual(await civic(admin, { op: 'ctCancel', e: E, undo: 1 }), { ok: true });
  s = (await db.doc(`certamen/${E}`).get()).data();
  assert.equal(s.st, 'entries'); assert.equal(s.cx, undefined);
  assert.equal((await civic(P, { op: 'ctEnter' })).fresh, true);
});

test('when an edition opens, every region’s chat is told once, in the category’s words; never a cancelled one', async () => {
  const E = 20, t = ctTimes(E), regs = DATA.regions.map(R => R.id);
  const P = await player('Heraldia'), admin = await staffer('Criers', { admin: true });
  const lines = e => db.getAll(...regs.map(r => db.doc(`rchat/${r}/chat/${ctAnnId(e)}`)));
  const tell = (at, ann = 1) => db.doc('ctTest/clock').set({ skew: at - Date.now(), ann });
  await tell(t.open + H);
  const st = await civic(P, { op: 'ctState' });
  assert.equal(st.e, E); assert.equal(st.phase, 'entries');
  let got = await lines(E);
  assert.equal(got.filter(s => s.exists).length, regs.length, 'a line in every region');
  const L = got[0].data();
  assert.equal(L.sys, 'ct'); assert.equal(L.c, st.c); assert.equal(L.e, E); assert.equal(L.tm, true); assert.equal(L.st, 'admin'); assert.equal(L.a, 'certamen'); assert.equal(L.nm, 'Certamen');
  assert.equal(L.x, ctAnnText(E, st.c)); assert.ok(L.x.startsWith(`Certamen, Edition ${roman(E)}. `), L.x); assert.ok(L.x.length < 160, 'short');
  assert.ok(Math.abs(L.t - Date.now()) < 60000, 'stamped with the real time, not the test clock'); assert.ok(L.exp.toMillis() > Date.now());
  assert.ok(got.every(s => s.get('x') === L.x && s.get('t') === L.t), 'the same line in every region');
  const ann = (await db.doc(`certamen/${E}`).get()).get('ann');
  assert.ok(ann > 0);
  await Promise.all([civic(P, { op: 'ctState' }), civic(P, { op: 'ctState' })]);
  got = await lines(E);
  assert.ok(got.every(s => s.get('t') === L.t), 'told once'); assert.equal((await db.doc(`certamen/${E}`).get()).get('ann'), ann);
  assert.equal(new Set(CT.CATS.map(c => ctAnnText(E, c))).size, CT.CATS.length, 'each category its own words');
  /* the next edition, cancelled before it opens: never told; put back on while it runs: told */
  assert.deepEqual(await civic(admin, { op: 'ctCancel', e: E + 1, why: 'A fault' }), { ok: true });
  await tell(ctTimes(E + 1).open + H);
  assert.equal((await civic(P, { op: 'ctState' })).phase, 'cancelled');
  assert.equal((await lines(E + 1)).filter(s => s.exists).length, 0, 'a cancelled edition is not announced');
  assert.deepEqual(await civic(admin, { op: 'ctCancel', e: E + 1, undo: 1 }), { ok: true });
  const st2 = await civic(P, { op: 'ctState' });
  got = await lines(E + 1);
  assert.equal(got.filter(s => s.exists && s.get('c') === st2.c && s.get('e') === E + 1).length, regs.length, 'announced once it is back on');
  /* the emulators announce only when a test asks, so other suites' chats stay as they were */
  await tell(ctTimes(E + 2).open + H, 0);
  assert.equal((await civic(P, { op: 'ctState' })).e, E + 2);
  assert.equal((await lines(E + 2)).filter(s => s.exists).length, 0);
  assert.equal((await db.doc(`certamen/${E + 2}`).get()).get('ann'), undefined);
});
