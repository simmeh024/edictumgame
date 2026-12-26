// Pages kept on the server, against the emulators (docs/server-pages.md; functions/server-pages.js): an admin saves a
// pack in slices, looks at it, puts one live and switches it on; a nation with the whole Research Programme on its saved
// record is given a one-time address; nobody else is told anything.   npm run test:server-pages
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { shaOf, SP_SLICE, SP_TICKETS } from '../functions/server-pages-core.js';
import { standIn, wholeNation } from './lib-server-pages.mjs';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), reach = getFirestore('forbidden'), auth = getAuth();

async function sign(method, data) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken };
}
async function player(nation, { claims = null, at = db } = {}) {
  const email = `sp-${crypto.randomUUID()}@example.test`, password = 'test-only-password', u = await auth.createUser({ email, password, emailVerified: true });
  if (claims) await auth.setCustomUserClaims(u.uid, claims);
  const p = await sign('signInWithPassword', { email, password });
  if (nation) await at.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify(nation), reg: nation.reg, name: nation.name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  return p;
}
async function call(fn, p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status }); return b.result;
}
const ask = (p, part = 'page') => call('civic', p, { op: 'spAsk', p: part }), admin = (p, data) => call('adminConsole', p, data);
const get = (url, o) => fetch(`http://${FN}/${PROJECT}/europe-west1/paddle${url}`, o);
const nothing = p => assert.rejects(p, e => e.code === 'sp_none' && e.message === 'There is nothing here yet.', 'nothing is said');
async function send(boss, text, o = {}) {
  const n = Math.ceil(text.length / SP_SLICE);
  for (let i = 0; i < n; i++) await admin(boss, { op: 'srvPgPut', i, n, s: text.slice(i * SP_SLICE, (i + 1) * SP_SLICE) });
  return admin(boss, { op: 'srvPgSave', n, sha: shaOf(text), ...o });
}

let boss, whole, short;
test('an admin saves a pack; nobody else sees the page of it', async () => {
  [boss, whole, short] = await Promise.all([player(null, { claims: { admin: true } }), player(wholeNation()), player(wholeNation({ name: 'Nearly' }, 719))]);
  const mod = await player(null, { claims: { mod: true } });
  for (const p of [whole, mod]) for (const op of ['srvPg', 'srvPgPut', 'srvPgSave', 'srvPgUse', 'srvPgSwitch', 'srvPgLook', 'srvPgFar']) await assert.rejects(admin(p, { op }), e => e.status === 'PERMISSION_DENIED', op);
  assert.deepEqual((await admin(boss, { op: 'srvPg' })).rows, []);
  await nothing(ask(whole));
  await assert.rejects(admin(boss, { op: 'srvPgSwitch', on: true }), e => e.code === 'sp_unready');
  /* over a megabyte of pictures: several slices in, several documents kept */
  const text = standIn({ mark: 'first', pics: 2.2e6, ready: false }), r = await send(boss, text, { note: 'The first', use: true });
  assert.equal(r.saved, 1); assert.deepEqual([r.page.v, r.page.on, r.page.rows[0].note, r.page.rows[0].ready, r.page.rows[0].near], [1, false, 'The first', false, 1]);
  assert.equal((await db.collection('srvPgUp').get()).size, 0, 'the pieces are cleared away'); assert.ok((await db.collection('srvPgBit').get()).size >= 5);
  await assert.rejects(admin(boss, { op: 'srvPgSwitch', on: true }), e => e.code === 'sp_unready', 'an unfinished pack is never switched on');
  await nothing(ask(whole));
});
test('a pack that did not arrive whole, or is wrong, is not saved', async () => {
  const text = standIn();
  await admin(boss, { op: 'srvPgPut', i: 0, n: 1, s: text.slice(0, -5) });
  await assert.rejects(admin(boss, { op: 'srvPgSave', n: 1, sha: shaOf(text) }), e => e.code === 'sp_piece');
  await assert.rejects(admin(boss, { op: 'srvPgSave', n: 2, sha: shaOf(text) }), e => e.code === 'sp_piece');
  await assert.rejects(send(boss, '{"fmt":1}'), e => e.code === 'sp_bad'); await assert.rejects(admin(boss, { op: 'srvPgPut', i: 0, n: 1, s: 'x'.repeat(SP_SLICE + 1) }), e => e.status === 'INVALID_ARGUMENT');
  assert.equal((await admin(boss, { op: 'srvPg' })).rows.length, 1);
});
test('switched on, a nation with the whole programme gets a page, once', async () => {
  const r = await send(boss, standIn({ mark: 'second', pics: 2.2e6 }), { use: true }); assert.equal(r.saved, 2);
  await nothing(ask(whole)); assert.equal((await admin(boss, { op: 'srvPgSwitch', on: true })).page.on, true);
  await nothing(ask(short)); await nothing(ask(whole, 'rules')); await nothing(ask(whole, 'near')); await nothing(call('civic', whole, { op: 'spAsk' }));
  const a = await ask(whole); assert.match(a.url, /^\/sp\/[\w-]{43}\.js$/); assert.equal(a.v, 2);
  assert.equal((await get(a.url, { method: 'HEAD' })).status, 404, 'a look at its head neither answers nor uses it up');
  const s = await get(a.url); assert.equal(s.status, 200);
  assert.match(s.headers.get('content-type'), /javascript/); assert.match(s.headers.get('cache-control'), /no-store/); assert.equal(s.headers.get('x-content-type-options'), 'nosniff'); assert.equal(s.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.match(await s.text(), /second/); assert.equal((await get(a.url)).status, 404, 'used up');
  const b = await ask(whole, 'pics'), body = await (await get(b.url)).text(); assert.ok(body.length > 2.2e6 && body.endsWith('};\n'), 'a part of several documents comes back whole');
  /* the store keeps no address, only a hash of it */
  const c = await ask(whole, 'core'), t = (await db.doc('srvPgTk/' + whole.uid).get()).data(); assert.ok(!JSON.stringify(t).includes(c.url.slice(4, 47)));
  await db.doc('srvPgTk/' + whole.uid).set({ ...t, l: t.l.map(x => ({ ...x, x: Date.now() - 1 })) }); assert.equal((await get(c.url)).status, 404, 'too late');
  for (const u of ['/sp/' + 'A'.repeat(43) + '.js', '/sp/', '/sp/x.js', '/sp/' + 'A'.repeat(43)]) assert.equal((await get(u)).status, 404, u);
  assert.equal((await get('/sp/x.js', { method: 'POST' })).status, 404);
});
test('the server goes by the record it saved, and by who it is', async () => {
  const banned = await player(wholeNation({ name: 'Banned' })); await db.doc('bans/' + banned.uid).set({ note: 'x', t: Date.now() });
  await assert.rejects(ask(banned), e => e.code === 'banned');
  const closed = await player(wholeNation({ name: 'Closed', nrp: { ...wholeNation().nrp, i: 0 } })); await nothing(ask(closed));
  await assert.rejects(ask(await player(null)), e => e.code === 'nation_required');
  /* the player's page may say what it likes */
  await nothing(call('civic', short, { op: 'spAsk', p: 'page', n: wholeNation(), v: 2 }));
});
test('in the Forbidden Reach only an admin\'s own test account gets one, with the switch off as well', async () => {
  const R = wholeNation({ reg: 'forbidden', name: 'Testland' });
  const tester = await player(R, { claims: { frt: whole.uid, frr: 1 }, at: reach }), mine = await player(R, { claims: { frt: boss.uid, frr: 1, fra: 1 }, at: reach }), fake = await player(R, { claims: { frt: whole.uid, frr: 1, fra: 1 }, at: reach });
  const half = await player(wholeNation({ reg: 'forbidden', name: 'Halfland' }, 3), { claims: { frt: boss.uid, frr: 1, fra: 1 }, at: reach });
  for (const on of [true, false]) {
    await admin(boss, { op: 'srvPgSwitch', on }); await new Promise(r => setTimeout(r, 50));
    await nothing(ask(tester)); await nothing(ask(fake)); await nothing(ask(half));
    const a = await ask(mine); assert.match(await (await get(a.url)).text(), /second/); assert.equal((await get(a.url)).status, 404);
  }
  await nothing(ask(whole));
});
test('an admin looks at any version, puts an earlier one back, and every change is in the audit log', async () => {
  const a = await admin(boss, { op: 'srvPgLook', p: 'page', v: 1 }); assert.match(await (await get(a.url)).text(), /first/);
  await assert.rejects(admin(boss, { op: 'srvPgLook', p: 'rules', v: 1 }), e => e.status === 'INVALID_ARGUMENT'); await assert.rejects(admin(boss, { op: 'srvPgLook', p: 'page', v: 9 }), e => e.status === 'NOT_FOUND');
  await admin(boss, { op: 'srvPgSwitch', on: true });
  const r = await admin(boss, { op: 'srvPgUse', v: 1 }); assert.deepEqual([r.page.v, r.page.on], [1, false], 'an unfinished version shuts the switch');
  await nothing(ask(whole)); await admin(boss, { op: 'srvPgUse', v: 2 }); await assert.rejects(admin(boss, { op: 'srvPgUse', v: 7 }), e => e.status === 'NOT_FOUND');
  const log = (await db.collection('adminAudit').get()).docs.map(x => x.get('action')); for (const k of ['server_pages_save', 'server_pages_use', 'server_pages_switch']) assert.ok(log.includes(k), k);
  for (let i = 0; i < SP_TICKETS + 3; i++) await admin(boss, { op: 'srvPgLook', p: 'core', v: 2 });
  assert.equal((await db.doc('srvPgTk/' + boss.uid).get()).get('l').length, SP_TICKETS, 'a few addresses at a time');
});
test('the furthest nations, the first of them first', async () => {
  const f = await admin(boss, { op: 'srvPgFar' });
  assert.ok(f.rows.length >= 2 && f.rows.length <= 5); assert.equal(f.rows[0].n, 720); assert.ok(f.rows.every((r, i) => !i || r.n <= f.rows[i - 1].n)); assert.ok(f.rows.find(r => r.n === 719).need > 0);
});
