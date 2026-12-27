// Steps kept on the server, against the emulators (docs/server-pages.md, Steps; functions/server-steps.js): a nation that
// has reached the pages hands in materials, starts a study, and has it when its time has come; what it cost and gives goes
// into its next save, whatever its page says; nobody else may ask.   npm run test:server-steps
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { shaOf } from '../functions/server-pages-core.js';
import { STEPS, standIn, wholeNation } from './lib-server-pages.mjs';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), H = 3600000;

async function sign(email, password) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return b.idToken;
}
async function player(n, claims = null) {
  const email = `ss-${crypto.randomUUID()}@example.test`, password = 'test-only-password', u = await auth.createUser({ email, password, emailVerified: true });
  if (claims) await auth.setCustomUserClaims(u.uid, claims);
  if (n) await db.doc('nations/' + u.uid).set({ v: 1, j: JSON.stringify(n), reg: n.reg, name: n.name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date(Date.now() - 60000) });
  return { uid: u.uid, token: await sign(email, password), n, rev: 1, at: 0 };
}
async function call(fn, p, data, tries = 5) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json();
  /* asked faster than any player does: a moment, and again (functions/civic.js, twenty at once) */
  if (b.error && b.error.details?.code === 'paced' && tries > 0) { await new Promise(ok => setTimeout(ok, 3200)); return call(fn, p, data, tries - 1); }
  if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, until: b.error.details?.until, status: b.error.status }); return b.result;
}
const doit = (p, k, o = {}) => call('civic', p, { op: 'spDo', k, ...o }), no = (p, code) => assert.rejects(p, e => e.code === code, code);
/* the page's own save of the nation as it has it; what the server kept comes back, and the record is read again */
async function save(u, change = n => n) {
  const wait = u.at + 1100 - Date.now(); if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
  const n = change({ ...u.n, popAt: Date.now() });
  const r = await call('civic', u, { op: 'save', sid: crypto.randomUUID().slice(0, 13), rev: u.rev, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: {}, rk: [], record: { j: JSON.stringify(n), reg: n.reg, name: n.name, pop: n.pop, army: 1, cl: 0, updatedAt: Date.now() } });
  u.rev = r.rev; u.at = Date.now(); u.n = JSON.parse((await db.doc('nations/' + u.uid).get()).get('j')); delete u.n.asm; return r;
}
const stateOf = async u => (await db.doc('srvPgOf/' + u.uid).get()).data();
/* its studies are over: the server's own times, moved back */
async function pass(u, ms) { const s = await stateOf(u); for (const e of Object.values(s.q)) { e.s -= ms; e.e -= ms; } for (const k of Object.keys(s.u)) s.u[k] -= ms; await db.doc('srvPgOf/' + u.uid).set(s); }

let boss, A, B;
test('nobody may ask before the switch is on, nor without the whole programme', async () => {
  const F = Date.now() - 90 * 86400000;
  [boss, A, B] = await Promise.all([player(null, { admin: true }), player(wholeNation({ founded: F, s: { sci: 50 } })), player(wholeNation({ name: 'Nearly', founded: F }, 5))]);
  A.n.nrp.ra = Date.now() - 60000; const text = standIn();
  await no(doit(A, 'state'), 'sp_none');
  await call('adminConsole', boss, { op: 'srvPgPut', i: 0, n: 1, s: text }); await call('adminConsole', boss, { op: 'srvPgSave', n: 1, sha: shaOf(text), use: true });
  await no(doit(A, 'state'), 'sp_none'); await call('adminConsole', boss, { op: 'srvPgSwitch', on: true });
  await no(doit(B, 'state'), 'sp_none'); await no(doit(B, 'start', { id: 'b1' }), 'sp_none');
  const r = await doit(A, 'state'); assert.equal(r.v, 1); assert.equal(r.mark, null); assert.deepEqual([r.st.open.a.map(x => x.id), r.st.open.b.map(x => x.id)], [['a1', 'a2'], ['b1']]); assert.deepEqual([r.st.open.a[0].rc, r.st.open.a[0].m], [100, STEPS.steps.a1.m]);
  assert.equal(await stateOf(A), undefined, 'looking writes nothing'); assert.equal(r.st.o, 0);
  const o = await doit(A, 'seen'); assert.ok(Math.abs(o.st.o - Date.now()) < 5000); assert.equal((await doit(A, 'seen')).st.o, o.st.o, 'opened once');
  for (const d of [{ k: 'other' }, { k: 'start' }, { k: 'start', id: '__proto__' }, {}]) await assert.rejects(call('civic', A, { op: 'spDo', ...d }), e => e.status === 'INVALID_ARGUMENT');
});
test('materials, then the study: paid from what the saved record has, and one at a time', async () => {
  await no(doit(A, 'start', { id: 'a1' }), 'sp_materials'); await no(doit(A, 'start', { id: 'a3' }), 'sp_open'); await no(doit(A, 'give', { id: 'a3', m: [1, 1, 1] }), 'sp_give');
  assert.deepEqual((await doit(A, 'give', { id: 'a1', m: [500, 5, 0] })).took, [50, 5, 0]); assert.deepEqual((await doit(A, 'give', { id: 'a1', m: [500, 500, 500] })).took, [0, 15, 10]);
  /* the fixture has 100 credits left: a1 takes them all, and b1 finds none, though the record does not show it yet */
  const r = await doit(A, 'start', { id: 'a1' }); assert.equal(r.st.sp, 100); assert.ok(Math.abs(r.st.q.a.e - r.st.now - H) < 5000);
  await no(doit(A, 'start', { id: 'b1' }), 'sp_credits'); await no(doit(A, 'start', { id: 'a2' }), 'sp_busy');
});
test('the next save has paid for it, whatever the page says, and carries what it gives once it is done', async () => {
  let r = await save(A, n => ({ ...n, sx: { f: { testOne: 999 } } }));
  assert.deepEqual([r.rs.ok, r.rs.zs, A.n.nrp.zs], [false, 100, 100]); assert.ok(Math.abs(A.n.nrp.rs - 300000) < 0.01, String(A.n.nrp.rs)); assert.equal(r.rs.sx, null); assert.ok(!('sx' in A.n), 'a page does not give itself anything');
  r = await save(A); assert.ok(!('sx' in r.rs)); assert.ok(Math.abs(A.n.nrp.rs - 300000) < 0.01, 'and only once');
  await pass(A, H); r = await save(A); assert.deepEqual(r.rs.sx, { f: { testOne: 5 } }); assert.deepEqual(A.n.sx, { f: { testOne: 5 } });
  assert.deepEqual((await doit(A, 'state')).done, ['a1'], 'the first to ask hears that it is finished');
  const s = await doit(A, 'state'); assert.ok(!('done' in s)); assert.ok(s.st.d.a1); assert.deepEqual(s.mark, { f: { testOne: 5 } });
});
test('a choice is kept by the server, goes into the record, and waits before it changes', async () => {
  const s = await stateOf(A); s.d.b1 = s.d.b2 = 5; await db.doc('srvPgOf/' + A.uid).set(s);
  await no(doit(A, 'use', { id: 'b2', c: 'zz' }), 'sp_choice'); await no(doit(A, 'use', { id: 'a2', c: 't' }), 'sp_open');
  const r = await doit(A, 'use', { id: 'b2', c: 't' }); assert.deepEqual(r.mark, { f: { testOne: 5, testUp: 0.2 }, c: { testUp: 't' } });
  await assert.rejects(doit(A, 'use', { id: 'b2', c: 'g' }), e => e.code === 'sp_wait' && e.until === r.st.next.b2 && e.until > Date.now() + 47 * H);
  const k = await save(A, n => ({ ...n, sx: r.mark })); assert.ok(!('sx' in k.rs), 'a page that has it right hears nothing'); assert.equal(A.n.sx.c.testUp, 't');
});
test('another nation of the same player starts with nothing, and an account’s steps go with it', async () => {
  const n = { ...A.n, founded: A.n.founded + 1000 }; await db.doc('nations/' + A.uid).update({ j: JSON.stringify(n) });
  const r = await doit(A, 'state'); assert.deepEqual([r.st.d, r.st.sp, r.mark], [{}, 0, null]);
  assert.match((await import('node:fs')).readFileSync(new URL('../functions/accounts.js', import.meta.url), 'utf8'), /'srvPgOf\/'/);
});
test('a nation without the whole programme carries nothing of it', async () => {
  const r = await save(B, n => ({ ...n, sx: { f: { testOne: 5 } } })); assert.ok(!('sx' in B.n)); assert.equal(r.rs.sx, null);
});
