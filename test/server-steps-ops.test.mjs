// Steps kept on the server, against the emulators (docs/server-pages.md, Steps; functions/server-steps.js): a nation that
// has reached the pages hands in materials, starts a study, and has it when its time has come; what it cost and gives goes
// into its next save, whatever its page says; nobody else may ask.   npm run test:server-steps
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { shaOf } from '../functions/server-pages-core.js';
import { MARKS, MARK_NEAR, STEPS, TIMES, TIME_NEAR, standIn, wholeNation } from './lib-server-pages.mjs';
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

/* ── marks on the region's map (docs/region-marks.md) ── */
/* a mark has the key of its words and drawing, one text beside the marks (functions/region-marks-core.js mkPack) */
const marksOf = async reg => { const d = (await db.doc('regionMarks/' + reg).get()).data() || {}; return Object.fromEntries(Object.entries(d.m || {}).map(([id, x]) => { assert.equal(typeof d.w[x.w], 'string'); return [id, { ...x, w: JSON.parse(d.w[x.w]) }]; })); }, spot = (r, c, cols) => r * cols + c;
let D1, D2, land;
test('a mark stands where its nation chose, for the whole region to read', async () => {
  const text = standIn({ rules: MARKS, near: MARK_NEAR }); await call('adminConsole', boss, { op: 'srvPgPut', i: 0, n: 1, s: text }); await call('adminConsole', boss, { op: 'srvPgSave', n: 1, sha: shaOf(text), use: true }); await call('adminConsole', boss, { op: 'srvPgSwitch', on: true });
  const { regionLand } = await import('../functions/ca-bases.js'), L = regionLand('meridian'); land = [...L.keys()].filter(i => L[i]).slice(5000, 5010);
  const F = Date.now() - 90 * 86400000, nat = (name, c) => wholeNation({ name, founded: F, s: { sci: 50 }, cities: [{ c }] }), done = async u => { await doit(u, 'seen'); const s = await stateOf(u); Object.assign(s.d, { a1: 5, a2: 5, a3: 5 }); await db.doc('srvPgOf/' + u.uid).set(s); };
  [D1, D2] = await Promise.all([player(nat('Markland', land[0])), player(nat('Otherland', land[1]))]); await Promise.all([done(D1), done(D2)]);
  assert.deepEqual(await marksOf('meridian'), {}, 'nothing stands before a place is chosen');
  for (const [c, code] of [[{ c: L.indexOf(0) }, 'sp_spot_map'], [{ c: -1 }, 'sp_spot_map'], [{ c: land[0] }, 'sp_spot_city'], [7, 'sp_choice'], [undefined, 'sp_choice']]) await no(doit(D1, 'use', { id: 'a3', c }), code);
  const r = await doit(D1, 'use', { id: 'a3', c: { c: land[2], r: 'frostmarch', t: 1 } }); assert.deepEqual([r.mark.c.testMark.c, r.mark.c.testMark.r], [land[2], 'meridian'], 'the region and the time are the server’s'); assert.ok(r.mark.c.testMark.t > 1e12);
  const m = Object.values(await marksOf('meridian')); assert.equal(m.length, 1); assert.deepEqual([m[0].k, m[0].u, m[0].nm, m[0].c, m[0].w.n], ['testMark', D1.uid, 'Markland', land[2], 'The Test Mark']);
  await no(doit(D2, 'use', { id: 'a3', c: { c: land[2] } }), 'sp_spot_mark');
  await doit(D1, 'use', { id: 'a3', c: { c: land[3] } }); assert.deepEqual(Object.values(await marksOf('meridian')).map(x => x.c), [land[3]], 'moved, not doubled');
  /* a hex with the mark of a nation that was founded anew since is free, and that mark goes; one of a nation that is there is not */
  const D3 = await player(nat('Formerland', land[6])); await done(D3); await doit(D3, 'use', { id: 'a3', c: { c: land[7] } }); await no(doit(D2, 'use', { id: 'a3', c: { c: land[7] } }), 'sp_spot_mark');
  await db.doc('nations/' + D3.uid).update({ j: JSON.stringify({ ...D3.n, founded: F + 5 }) }); await doit(D2, 'use', { id: 'a3', c: { c: land[7] } });
  assert.deepEqual(Object.values(await marksOf('meridian')).map(x => [x.nm, x.c]).sort(), [['Markland', land[3]], ['Otherland', land[7]]]);
  const doc = (await db.doc('regionMarks/meridian').get()).data(); assert.equal(Object.keys(doc.w).length, 1, 'two marks that say the same share the text');
  /* the other's account is deleted: its mark goes, and the one beside it stays. (A choice only struck from its state would leave the
     mark: a nation with no place chosen reads no region, docs/region-marks.md) */
  await db.doc('nations/' + D2.uid).delete(); await call('accounts', D2, { op: 'close' }); assert.deepEqual(Object.values(await marksOf('meridian')).map(x => [x.nm, x.c]), [['Markland', land[3]]]);
});
test('one built in parts keeps its place, shows its parts, and stays when its nation goes', async () => {
  await doit(D1, 'use', { id: 'a4', c: { c: land[4] } }); await no(doit(D1, 'use', { id: 'a4', c: { c: land[5] } }), 'sp_open');
  const of = async () => Object.values(await marksOf('meridian')).find(x => x.k === 'testStay'); const lines = x => x.w.a.d.map(l => l[0]);
  assert.deepEqual([(await of()).st, (await of()).v.n, lines(await of())], [1, 0, ['M0 0h1', 'M0 3h1']]);
  const s = await stateOf(D1); s.k.a4 = 2; await db.doc('srvPgOf/' + D1.uid).set(s); await doit(D1, 'state'); assert.deepEqual([(await of()).v.n, lines(await of())], [2, ['M0 0h1', 'M0 1h1']]);
  /* to another region: the one follows to the new capital's hex, the other stays */
  const n = { ...D1.n, reg: 'frostmarch', name: 'Markland Moved', loc: { r: 100, c: 120 } }; await db.doc('nations/' + D1.uid).update({ j: JSON.stringify(n), reg: 'frostmarch', name: n.name }); await doit(D1, 'state');
  const { regionGrid } = await import('../functions/ca-bases.js'); assert.deepEqual(Object.values(await marksOf('frostmarch')).map(x => [x.k, x.c, x.nm]), [['testMark', spot(100, 120, regionGrid('frostmarch').cols), 'Markland Moved']]);
  assert.deepEqual(Object.values(await marksOf('meridian')).map(x => x.k), ['testStay']);
});
test('a deleted account leaves only what stays, without the account', async () => {
  await db.doc('nations/' + D1.uid).delete(); await call('accounts', D1, { op: 'close' });
  assert.deepEqual(await marksOf('frostmarch'), {}); const m = await marksOf('meridian'); assert.equal(Object.keys(m).length, 1); const [id, x] = Object.entries(m)[0]; assert.match(id, /^gone-/); assert.equal(x.u, ''); assert.equal(x.nm, 'Markland Moved'); assert.ok(!JSON.stringify(m).includes(D1.uid));
});

/* ── answers that bring credits, and works a step ends sooner (docs/server-pages.md, Hooks) ── */
test('an answer’s credits are in the next save, once, and a mission may be done sooner only where its step was used', async () => {
  const rules = { ...STEPS, steps: { ...STEPS.steps, b1: { ...STEPS.steps.b1, note: [0, 200] }, b2: { ...STEPS.steps.b2, fx: { soon: 24 }, use: { every: 48 * H, kind: 'job', as: 'soon' } } } }, text = standIn({ rules });
  await call('adminConsole', boss, { op: 'srvPgPut', i: 0, n: 1, s: text }); await call('adminConsole', boss, { op: 'srvPgSave', n: 1, sha: shaOf(text), use: true }); await call('adminConsole', boss, { op: 'srvPgSwitch', on: true });
  const { emLeast } = await import('../functions/embassy-rules.js'), now = Date.now(), v = now - emLeast(11) - H, m = () => ({ o: 1, l: 2, s: 4, v, u: now + 9 * H, us: now - H });
  const E = await player(wholeNation({ name: 'Earlier', founded: now - 90 * 86400000, s: { sci: 50 }, ems: { hostOne: m(), hostTwo: m() } })); E.n.nrp.ra = now - 60000;
  await doit(E, 'seen'); await no(doit(E, 'note', { id: 'b1', c: 1 }), 'sp_open'); const s = await stateOf(E); s.d = { b1: 5, b2: 5 }; await db.doc('srvPgOf/' + E.uid).set(s);
  await no(doit(E, 'note', { id: 'b1', c: 9 }), 'sp_choice'); assert.deepEqual([(await doit(E, 'note', { id: 'b1', c: 1 })).st.g, (await doit(E, 'note', { id: 'b1', c: 0 })).st.g], [200, 200], 'the first answer stands');
  for (const c of [null, { k: 'em' }, { k: 'em', id: 5 }]) await no(doit(E, 'use', { id: 'b2', c }), 'sp_choice');
  const r = await doit(E, 'use', { id: 'b2', c: { k: 'em', id: 'hostOne', t: 1 } }); assert.ok(Math.abs(r.mark.c.soon.t - Date.now()) < 60000, 'when is the server’s to say'); await no(doit(E, 'use', { id: 'b2', c: { k: 'em', id: 'hostTwo' } }), 'sp_wait');
  const re = E.n.nrp.re, k = await save(E, n => ({ ...n, sx: r.mark, ems: Object.fromEntries(Object.entries(n.ems).map(([id, x]) => [id, { o: x.o, v: x.v, l: 3, s: 0 }])) }));
  assert.deepEqual([E.n.ems.hostOne.l, E.n.ems.hostTwo.l], [3, 2]); assert.ok(Math.abs(E.n.nrp.re - re - 200) < 1, `${re} → ${E.n.nrp.re}`); assert.deepEqual([k.rs.zg, E.n.nrp.zg], [200, 200]);
  const at = E.n.nrp.re; await save(E); assert.ok(Math.abs(E.n.nrp.re - at) < 1, 'once');
});

/* ── the hooks of cities (docs/server-pages.md, Hooks) ── */
test('capLook, seats and busts: what may be chosen, and when again', async () => {
  const D = 86400000, rules = { ...STEPS, steps: { ...STEPS.steps, b1: { ...STEPS.steps.b1, fx: { testLook: 1 }, use: { kind: 'flag', as: 'testLook' }, once: { tour: 3 } },
    b2: { ...STEPS.steps.b2, fx: { testSeat: 3 }, use: { every: 48 * H, kind: 'city', as: 'testSeat' } }, a3: { rc: 300, ms: 2 * H, fx: { testRow: 2 }, use: { kind: 'row', as: 'testRow', rest: 30 * D, gain: { tour: 1 } } } } }, text = standIn({ rules });
  await call('adminConsole', boss, { op: 'srvPgPut', i: 0, n: 1, s: text }); await call('adminConsole', boss, { op: 'srvPgSave', n: 1, sha: shaOf(text), use: true }); await call('adminConsole', boss, { op: 'srvPgSwitch', on: true });
  const now = Date.now(), F = now - 90 * D, city = (id, k = 2) => ({ id, name: 'City ' + id, b: Array.from({ length: k }, () => ({ k: 'farm', t: 1 })) });
  const C = await player(wholeNation({ name: 'Citied', founded: F, s: { sci: 50 }, cities: [city('one'), city('two'), city('three')] })); C.n.nrp.ra = now - 60000;
  await doit(C, 'seen'); await no(doit(C, 'use', { id: 'b2', c: { id: 'two' } }), 'sp_open'); const s = await stateOf(C); s.d = { b1: 5, b2: 5, a3: 5 }; await db.doc('srvPgOf/' + C.uid).set(s);

  for (const c of [2, 'on', null, true]) await no(doit(C, 'use', { id: 'b1', c }), 'sp_choice');
  assert.equal((await doit(C, 'use', { id: 'b1', c: 0 })).mark.c.testLook, 0); assert.equal((await doit(C, 'use', { id: 'b1', c: 1 })).mark.c.testLook, 1, 'and back, at once');

  await no(doit(C, 'use', { id: 'b2', c: { id: 'one' } }), 'sp_city'); await no(doit(C, 'use', { id: 'b2', c: { id: 'other' } }), 'sp_city'); await no(doit(C, 'use', { id: 'b2', c: 'two' }), 'sp_choice');
  assert.deepEqual((await doit(C, 'use', { id: 'b2', c: { id: 'two', r: 'frostmarch' } })).mark.c.testSeat, { id: 'two', r: 'meridian' }, 'the region is the server’s to say');
  await no(doit(C, 'use', { id: 'b2', c: { id: 'three' } }), 'sp_wait');
  /* the city is lost: another may be chosen without the wait */
  const less = { ...C.n, cities: [city('one'), city('three')] }; await db.doc('nations/' + C.uid).update({ j: JSON.stringify(less) }); C.n = less;
  assert.equal((await doit(C, 'use', { id: 'b2', c: { id: 'three' } })).mark.c.testSeat.id, 'three');

  const put = o => doit(C, 'use', { id: 'a3', c: { i: 0, t: now - 5 * D, x: 'The day the bridge held.', p: 'founder', ...o } });
  await no(put({ i: 2 }), 'sp_choice'); await no(put({ t: F - 9 * D }), 'sp_choice'); await no(put({ t: now + 9 * D }), 'sp_choice'); await no(put({ x: '  ' }), 'sp_text'); await no(put({ x: 'x'.repeat(81) }), 'sp_text');
  const r = await put({ x: '  The <b>day</b>  the bridge held. ' }), row = r.mark.c.testRow; assert.equal(row.length, 2); assert.deepEqual([row[0].x, row[0].p, row[0].t, row[1]], ['The b day /b the bridge held.', 'founder', now - 5 * D, null]);
  await no(put({}), 'sp_wait'); assert.equal((await put({ i: 1 })).mark.c.testRow[1].x, 'The day the bridge held.', 'each place has its own wait');

  await save(C, n => ({ ...n, sx: { c: { testRow: [{ x: 'Mine' }] }, o: { tour: 99 } } }));
  assert.deepEqual([C.n.sx.f.testSeat, C.n.sx.c.testSeat.id, C.n.sx.c.testRow.map(x => x.x), C.n.sx.o], [3, 'three', ['The b day /b the bridge held.', 'The day the bridge held.'], { tour: 5 }], 'the record has what the server keeps, whatever the page says');
});

/* ── one of the nation's own laws, chosen to stay (docs/server-pages.md, Hooks) ── */
test('a law that stays is one the nation has, not one the pack leaves out, and another waits its time', async () => {
  const D = 86400000, rules = { ...STEPS, steps: { ...STEPS.steps, b2: { ...STEPS.steps.b2, fx: { testLaw: 0.5 }, use: { every: 48 * H, kind: 'law', as: 'testLaw', not: ['lowMorale'] } } } }, text = standIn({ rules });
  await call('adminConsole', boss, { op: 'srvPgPut', i: 0, n: 1, s: text }); await call('adminConsole', boss, { op: 'srvPgSave', n: 1, sha: shaOf(text), use: true }); await call('adminConsole', boss, { op: 'srvPgSwitch', on: true });
  const F = Date.now() - 90 * D, L = await player(wholeNation({ name: 'Lawful', founded: F, s: { sci: 50 }, policies: { sportsAcademy: true, peerReview: true, lowMorale: true, bikeLanes: false } })); L.n.nrp.ra = Date.now() - 60000;
  await doit(L, 'seen'); await no(doit(L, 'use', { id: 'b2', c: 'sportsAcademy' }), 'sp_open'); const s = await stateOf(L); s.d = { b1: 5, b2: 5 }; await db.doc('srvPgOf/' + L.uid).set(s);
  for (const [c, code] of [['lowMorale', 'sp_choice'], ['bikeLanes', 'sp_law'], ['noSuchLaw', 'sp_law'], ['constructor', 'sp_law'], [7, 'sp_choice'], [{ k: 'peerReview' }, 'sp_choice']]) await no(doit(L, 'use', { id: 'b2', c }), code);
  assert.equal((await doit(L, 'use', { id: 'b2', c: 'sportsAcademy' })).mark.c.testLaw, 'sportsAcademy'); await no(doit(L, 'use', { id: 'b2', c: 'peerReview' }), 'sp_wait');
  await pass(L, 48 * H); await no(doit(L, 'use', { id: 'b2', c: 'sportsAcademy' }), 'sp_choice'); assert.equal((await doit(L, 'use', { id: 'b2', c: 'peerReview' })).mark.c.testLaw, 'peerReview');
  await save(L, n => ({ ...n, sx: { c: { testLaw: 'sportsAcademy' } } })); assert.deepEqual([L.n.sx.f.testLaw, L.n.sx.c.testLaw], [0.5, 'peerReview'], 'the record has what the server keeps');
});

/* ── what a mark may do besides standing there: others' lines, a look and a name, a time for the region, the list (docs/region-marks.md) ── */
test('other nations add one each to a mark, and its nation gets the figure', async () => {
  const D = 86400000, text = standIn({ rules: TIMES, near: TIME_NEAR }); await call('adminConsole', boss, { op: 'srvPgPut', i: 0, n: 1, s: text }); await call('adminConsole', boss, { op: 'srvPgSave', n: 1, sha: shaOf(text), use: true }); await call('adminConsole', boss, { op: 'srvPgSwitch', on: true });
  const { regionLand, regionGrid } = await import('../functions/ca-bases.js'), L = regionLand('meridian'), at = [...L.keys()].filter(i => L[i]).slice(7000, 7010), F = Date.now() - 90 * D;
  const K = await player(wholeNation({ name: 'Keeper', founded: F, s: { sci: 50 }, cities: [{ c: at[0] }], loc: { r: Math.floor(at[0] / regionGrid('meridian').cols), c: at[0] % regionGrid('meridian').cols } })); K.n.nrp.ra = Date.now() - 60000;
  await doit(K, 'seen'); const s0 = await stateOf(K); s0.d = { a1: 5, a2: 5, a3: 5, b1: 5, b2: 5 }; await db.doc('srvPgOf/' + K.uid).set(s0); await doit(K, 'use', { id: 'a3', c: { c: at[2] } });
  const mine = async () => Object.entries(await marksOf('meridian')).find(([, x]) => x.u === K.uid && x.k === 'testMark'), [id] = await mine();
  /* three from elsewhere, old enough; one too young; one that is not signed in for good */
  const from = async (name, reg, days = 30) => { const p = await player({ reg, name, pop: 5, founded: Date.now() - days * D, flag: { p: 'tri', c: ['#fff'] } }), n = await db.doc('nations/' + p.uid).get(); await db.doc('accountIdentity/' + p.uid).set({ nationGeneration: n.createTime.toMillis(), nationAt: Date.now() - days * D }); return p; };
  const [V1, V2, V3, Y] = await Promise.all([from('Far One', 'frostmarch'), from('Near Two', 'meridian'), from('Far Three', 'frostmarch'), from('Young', 'meridian', 2)]), add = (p, o = {}) => call('civic', p, { op: 'mkAdd', r: 'meridian', id, ...o }), book = (p, o = {}) => call('civic', p, { op: 'mkBook', r: 'meridian', id, ...o });
  await no(add(K), 'mk_own'); await no(add(Y), 'mk_young'); await no(add(V1, { id: 'nobody-1-testMark' }), 'mk_gone'); await no(add(V1, { r: 'frostmarch' }), 'mk_gone'); await assert.rejects(add(V1, { r: '../x' }), e => e.status === 'INVALID_ARGUMENT');
  assert.equal((await add(V1)).n, 1); assert.equal((await add(V1)).n, 1, 'once and for good'); assert.ok(!('cheer' in (await doit(K, 'state')).mark.f));
  const r = await Promise.all([add(V2), add(V3)]); assert.deepEqual(r.map(x => x.n).sort(), [2, 3], 'two at the same moment are two'); const t = await doit(K, 'state'); assert.deepEqual([t.st.x.a3, t.mark.f.cheer], [3, 2]); assert.equal((await mine())[1].x.n, 3, 'the region sees how many');
  const b = await book(V1); assert.deepEqual([b.n, b.p, b.of, b.l.map(x => x.nm).sort(), b.t > 0, (await book(Y)).t], [3, 0, 1, ['Far One', 'Far Three', 'Near Two'], true, 0]); assert.equal(b.l.find(x => x.nm === 'Far One').r, 'frostmarch'); assert.equal(b.l[0].f.p, 'tri');
  await save(K); assert.equal(K.n.sx.f.cheer, 2, 'and the record has it');
  /* its hex was taken: back to the capital, without counting as a move; it may not be moved again before its time */
  await doit(K, 'home', { h: 'testMark' }); assert.deepEqual([(await mine())[1].c, (await mine())[1].x.n], [at[0], 3]); await no(doit(K, 'use', { id: 'a3', c: { c: at[3] } }), 'sp_wait'); await pass(K, 90 * D); await doit(K, 'use', { id: 'a3', c: { c: at[3] } }); assert.equal((await mine())[1].c, at[3]);

  /* one that stays asks all of its choice before its first study */
  const s = await stateOf(K); s.m = { a4: [5, 5, 5] }; await db.doc('srvPgOf/' + K.uid).set(s); await no(doit(K, 'start', { id: 'a4' }), 'sp_place'); const put = c => doit(K, 'use', { id: 'a4', c: { c: at[5], s: 'ring', nm: 'Tall Thing', ...c } });
  await no(put({ s: 'cube' }), 'sp_look'); await no(put({ nm: 'ab' }), 'sp_name'); await no(put({ c: at[3] }), 'sp_spot_mark'); await put({}); await no(put({ c: at[6] }), 'sp_open'); assert.ok((await doit(K, 'start', { id: 'a4' })).st.q.a, 'placed, so its first study may begin');
  const all = async () => Object.values(await marksOf('_all')).filter(x => x.u === K.uid); assert.equal((await all()).length, 0, 'not in the list before something stands');
  const s2 = await stateOf(K); s2.k = { a4: 1 }; await db.doc('srvPgOf/' + K.uid).set(s2); await doit(K, 'state'); const [l] = await all(); assert.deepEqual([l.r, l.v, l.w.a], ['meridian', { n: 1, s: 'ring', nm: 'Tall Thing' }, undefined]);

  /* a time for the whole region: one at a time, and its nation's next waits */
  const region = async () => (await db.doc('regionMarks/meridian').get()).data(), u = await doit(K, 'use', { id: 'b2' }); assert.ok(Math.abs(u.mark.c.testSky.b - u.mark.c.testSky.a - D) < 5); const [sky] = (await region()).s; assert.deepEqual([sky.k, sky.u, sky.nm, sky.v, JSON.parse(sky.w).n], ['testSky', K.uid, 'Keeper', 2, 'A good day']); assert.ok((await mine()), 'beside the marks');
  await no(doit(K, 'use', { id: 'b2' }), 'sp_wait'); const O = await player(wholeNation({ name: 'Other', founded: F, s: { sci: 50 } })); await doit(O, 'seen'); const so = await stateOf(O); so.d = { b1: 5, b2: 5 }; await db.doc('srvPgOf/' + O.uid).set(so); await no(doit(O, 'use', { id: 'b2' }), 'sp_over');

  /* an account closes: what it added stays without it; a mark's own nation takes its book along */
  await db.doc('nations/' + V1.uid).delete(); await call('accounts', V1, { op: 'close' }); assert.equal((await db.doc('markBy/' + V1.uid).get()).exists, false); assert.equal((await book(V2)).n, 3); assert.ok(!JSON.stringify((await db.collection('markBook').get()).docs.map(x => x.data())).includes(V1.uid));
  await db.doc('nations/' + K.uid).delete(); await call('accounts', K, { op: 'close' }); assert.equal((await db.collection('markBook').where('o', '==', K.uid).get()).size, 0); const left = await region(); assert.ok(!JSON.stringify(left).includes(K.uid)); assert.deepEqual([left.s[0].nm, left.s[0].u], ['Keeper', '']);
  const kept = Object.values(((await db.doc('regionMarks/_all').get()).data() || {}).m || {}); assert.ok(kept.some(x => x.v.nm === 'Tall Thing' && x.u === '')); await no(add(V2), 'mk_gone');
});
