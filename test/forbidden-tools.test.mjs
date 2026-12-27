// Tester tools (functions/forbidden-tools.js, docs/forbidden-reach.md › 12; part 0, PR 12; #775):
//   - what each tool takes, and the technologies and level a research era gives;
//   - the research rules let in a tester's era grant, and nothing beyond it, and take the same research back without one;
//   - on the emulators: every tool refused for a real account, for a test account with no nation, and for a bad amount,
//     with both databases unchanged; each tool given writes one grant in the Reach's database and one entry in the
//     audit log, and nothing else anywhere; the document keeps the last forty;
//   - the portal's list of testers names each one's test nation;
//   - inside the Reach (accounts op frTool, through the Functions emulator): an admin's own test account may, a tester's
//     may not, nor an account whose holder is no longer an admin, nor a real account;
//   - the save permit: a test nation saving an era's research keeps it with the grant, and has it taken back without.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const HOUR = 3600000;

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const T = await import('../functions/forbidden-tools.js');
const { frAdmin, FR_ADMIN_OPS } = await import('../functions/forbidden.js');
const R = await import('../functions/research-rules.js');
const real = DB.defaultDb(), reach = DB.frDb();

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken, claims: claims || {} };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: me.refreshToken }) });
    me.token = (await r.json()).id_token;
  }
  return me;
}
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '203.0.113.' + (1 + (u.uid.charCodeAt(0) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
/* a holder's test account as frEnter leaves it: the claims, and the pair in (default) */
async function testOf(holder, { fra = false } = {}) {
  const t = await user(fra ? { frt: holder.uid, frr: 1, fra: 1 } : { frt: holder.uid, frr: 1 });
  await real.doc('frOf/' + t.uid).set({ uid: holder.uid, t: Date.now() });
  await real.doc('frAcct/' + holder.uid).set({ uid: t.uid, t: Date.now(), at: Date.now() });
  return t;
}
const nationAt = (db, uid, name, reg, extra = {}) => db.doc('nations/' + uid).set({ v: 1, reg, name, pop: 7.5, updatedAt: Date.now(), j: JSON.stringify({ reg, name, founded: Date.now() - HOUR, ...extra }), ...extra.top });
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
async function refused(p, re) { await assert.rejects(p, e => { assert.match(String(e.code || '') + ' ' + String(e.message || ''), re); return true; }); }
/* a saved record: deflated (z) when the game asked for it (zip), as src/shim.js does */
const recordOf = s => JSON.parse(typeof s.get('j') === 'string' ? s.get('j') : inflateRawSync(Buffer.from(s.get('z'))).toString('utf8'));
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');

before(async () => {
  await reach.doc('regionStatus/forbidden').set({ enabled: true, mode: 'open' }, { merge: true });
});

test('the tools: what each takes, and what a research era gives', () => {
  assert.deepEqual(Object.keys(T.FR_TOOLS).sort(), ['all', 'era', 'gold', 'mat', 'reset', 'units']);
  /* tier I units (#800): the blueprints' models only, each up to FR_UNIT_MAX */
  assert.deepEqual(T.FR_UNIT_MODELS, ['boltRifle', 'landship']);
  assert.deepEqual(T.FR_TOOLS.units.take({ u: { boltRifle: 120, landship: 0, fieldGun: 9 } }), { u: { boltRifle: 120 } });
  for (const u of [{}, { boltRifle: -1 }, { landship: 2.5 }, { boltRifle: T.FR_UNIT_MAX + 1 }, { boltRifle: '9' }]) assert.throws(() => T.FR_TOOLS.units.take({ u }), /units/);
  assert.equal(T.FR_TOOLS.units.line({ u: { boltRifle: 120, landship: 40 } }), 'Units: 120 boltRifle, 40 landship');
  assert.ok(FR_ADMIN_OPS.includes('frTool'));
  assert.deepEqual(T.FR_TOOLS.mat.take({ g: { food: 500, iron: 20, oil: 0, gems: 9 } }), { g: { food: 500, iron: 20 } });
  for (const g of [{}, { food: -1 }, { food: 1.5 }, { food: T.FR_MAT_MAX + 1 }, { food: '9' }]) assert.throws(() => T.FR_TOOLS.mat.take({ g }), /material/);
  assert.deepEqual(T.FR_TOOLS.gold.take({ n: 7 }), { n: 7 });
  for (const n of [0, -2, 1.5, T.FR_GOLD_MAX + 1, '3']) assert.throws(() => T.FR_TOOLS.gold.take({ n }), /gold/);
  assert.deepEqual(T.FR_TOOLS.era.take({ e: 6 }), { e: 6 });
  for (const e of [1, 7, 2.5, '3']) assert.throws(() => T.FR_TOOLS.era.take({ e }), /era/);
  /* era e gives tiers 1 to 4(e-1) of all six tracks, and the level they allow */
  const count = b => R.rsList(b).length;
  assert.deepEqual([2, 3, 4, 5, 6].map(e => count(T.frEraBits(e).bits)), [120, 240, 360, 480, 600]);
  assert.deepEqual([2, 3, 4, 5, 6].map(e => T.frEraBits(e).l), [1, 2, 3, 4, 6]);
  /* only era grants given after the nation's founding count */
  assert.equal(T.frGiven([], 10), null);
  /* everything: one past the last era, and an era grant itself never reaches that far */
  assert.deepEqual(T.FR_TOOLS.all.take({ e: 2 }), { e: 7 }); const every = T.frGiven([{ k: 'all', e: 7, t: 20 }], 10); assert.deepEqual([count(every.bits), every.l], [R.RS_N, R.rsLevelMax(every.bits)]);
  for (const x of [{ k: 'era', e: 7 }, { k: 'all', e: 6 }, { k: 'all' }]) assert.equal(T.frGiven([{ ...x, t: 20 }], 10), null, JSON.stringify(x));
  assert.equal(T.frGiven([{ k: 'era', e: 4, t: 5 }, { k: 'gold', k2: 1, t: 50 }], 10), null);
  const g = T.frGiven([{ k: 'era', e: 3, t: 20 }, { k: 'era', e: 5, t: 5 }, { k: 'era', e: 9, t: 30 }], 10);
  assert.equal(count(g.bits), 240); assert.equal(g.l, 2);
});

/* a record's research of a set of technologies: k, and k2 for the later three tracks */
const halves = b => { const p = {}; R.rsKeep(p, b); return p; };

test('the research rules let in a tester grant, and nothing beyond it', () => {
  const now = Date.now(), founded = now - 5 * HOUR;
  const nrp = (k, l) => ({ v: 1, a: founded, i: founded + HOUR, ...halves(k), l, re: 0, rs: 0, ra: now - HOUR, q: [], ap: [], gr: '' });
  const before = { founded, pop: 10, s: { sci: 40 }, nrp: nrp(R.rsBits(), 0) };
  const e3 = T.frEraBits(3), e4 = T.frEraBits(4);
  /* without a grant, an era of technologies nobody paid for is taken back whole */
  let n = { founded, pop: 10, s: { sci: 40 }, nrp: nrp(e3.bits, 2) };
  let kept = R.rsSettle(n, before, now, now - HOUR);
  assert.equal(kept.ok, false); assert.equal(R.rsList(R.rsBitsOf(n.nrp)).length, 0); assert.equal(n.nrp.l, 0);
  /* with the grant, kept, level and all */
  n = { founded, pop: 10, s: { sci: 40 }, nrp: nrp(e3.bits, 2) };
  kept = R.rsSettle(n, before, now, now - HOUR, undefined, undefined, T.frGiven([{ k: 'era', e: 3, t: now - 60000 }], founded));
  assert.equal(kept.ok, true, JSON.stringify(kept)); assert.equal(R.rsList(R.rsBitsOf(n.nrp)).length, 240); assert.equal(n.nrp.l, 2);
  /* a grant of era 3 does not let in era 4's technologies: what is beyond it is taken back, the grant's own kept */
  n = { founded, pop: 10, s: { sci: 40 }, nrp: nrp(e4.bits, 3) };
  kept = R.rsSettle(n, before, now, now - HOUR, undefined, undefined, T.frGiven([{ k: 'era', e: 3, t: now - 60000 }], founded));
  assert.equal(kept.ok, false); assert.equal(R.rsList(R.rsBitsOf(n.nrp)).length, 240); assert.ok(n.nrp.l <= 2);
});

test('on the emulators: refused outside the Reach, given inside it, and every one logged', async () => {
  const admin = await user({ admin: true }), holder = await user(), tAcct = await testOf(holder), player = await user();
  await nationAt(reach, tAcct.uid, 'Gridiron', 'forbidden');
  await nationAt(real, player.uid, 'Realmark', 'meridian');
  const lonelyHolder = await user(), lonely = await testOf(lonelyHolder);
  const ask = d => frAdmin(admin.uid, { op: 'frTool', ...d });
  let r0 = await snapshot(real), f0 = await snapshot(reach);
  await refused(ask({ uid: player.uid, kind: 'gold', n: 5 }), /fr_not_test|not a Forbidden Reach test nation/);
  await refused(ask({ uid: lonely.uid, kind: 'gold', n: 5 }), /fr_no_nation|no test nation/);
  await refused(ask({ uid: tAcct.uid, kind: 'gold', n: 0 }), /gold/);
  await refused(ask({ uid: tAcct.uid, kind: 'tanks', n: 5 }), /Choose a tool/);
  await refused(ask({ uid: player.uid, kind: 'units', u: { landship: 5 } }), /fr_not_test|not a Forbidden Reach test nation/);
  await refused(ask({ uid: 'a/b', kind: 'gold', n: 1 }), /test nation/);
  assert.deepEqual(changed(r0, await snapshot(real)), [], 'nothing in (default)');
  assert.deepEqual(changed(f0, await snapshot(reach)), [], 'nothing in the Reach');

  /* the four tools, each a grant in the Reach's database and a line in the audit log, and nothing else */
  const auditBefore = new Set((await real.collection('adminAudit').where('target', '==', tAcct.uid).get()).docs.map(d => d.id));
  const out = [];
  out.push(await ask({ uid: tAcct.uid, kind: 'mat', g: { food: 500, iron: 20 }, why: 'Stocked for the war test' }));
  out.push(await ask({ uid: tAcct.uid, kind: 'gold', n: 7 }));
  out.push(await ask({ uid: tAcct.uid, kind: 'era', e: 3 }));
  out.push(await ask({ uid: tAcct.uid, kind: 'reset' }));
  assert.ok(out.every(x => x.ok && x.name === 'Gridiron' && x.id && x.t > 0), JSON.stringify(out));
  const g = (await reach.doc('frGrant/' + tAcct.uid).get()).get('g');
  assert.deepEqual(g.map(x => x.k), ['mat', 'gold', 'era', 'reset']);
  assert.deepEqual(g[0].g, { food: 500, iron: 20 }); assert.equal(g[0].why, 'Stocked for the war test');
  assert.equal(g[1].n, 7); assert.equal(g[2].e, 3);
  assert.deepEqual(g.map(x => x.id), out.map(x => x.id));
  assert.ok(g.every(x => typeof x.by === 'string' && x.t > 0));
  const audits = (await real.collection('adminAudit').where('target', '==', tAcct.uid).get()).docs.filter(d => !auditBefore.has(d.id)).map(d => d.data());
  assert.equal(audits.length, 4, 'every tool logged');
  assert.ok(audits.every(a => a.action === 'fr_tool' && a.actor === admin.uid && a.via === 'portal' && a.holder === holder.uid && a.name === 'Gridiron' && a.outcome === 'completed'));
  assert.deepEqual(audits.map(a => a.tool).sort(), ['era', 'gold', 'mat', 'reset']);
  assert.ok(audits.some(a => a.reason === 'Materials: 500 food, 20 iron: Stocked for the war test'), JSON.stringify(audits.map(a => a.reason)));
  assert.ok(audits.some(a => a.reason === 'Research era 3'));
  const realChanged = changed(r0, await snapshot(real)), reachChanged = changed(f0, await snapshot(reach));
  assert.ok(realChanged.length === 4 && realChanged.every(p => p.startsWith('adminAudit/')), JSON.stringify(realChanged));
  assert.deepEqual(reachChanged, ['frGrant/' + tAcct.uid]);
  assert.equal((await real.doc('frGrant/' + tAcct.uid).get()).exists, false, 'no grant in the real world');

  /* tier I units (#800): sealed at once in the test nation's ledger, in the Reach's database alone, with the grant as
     its record and a line in the audit log */
  const r1 = await snapshot(real), f1 = await snapshot(reach);
  const un = await ask({ uid: tAcct.uid, kind: 'units', u: { boltRifle: 30, landship: 10 } });
  assert.ok(un.ok, JSON.stringify(un));
  const led = (await reach.doc('caLedger/' + tAcct.uid).get()).data();
  assert.deepEqual(led.u, { boltRifle: { 1: { b: 30 } }, landship: { 1: { b: 10 } } }, 'built, Mk 1');
  const pg = (await reach.doc('caLedger/' + tAcct.uid + '/p/0').get()).get('e');
  assert.deepEqual(pg.map(e => [e.k, e.m, e.mk, e.c, e.o]), [['build', 'boltRifle', 1, 30, 'frTool'], ['build', 'landship', 1, 10, 'frTool']]);
  assert.equal((await real.doc('caLedger/' + tAcct.uid).get()).exists, false, 'no ledger in the real world');
  assert.deepEqual(changed(f1, await snapshot(reach)).sort(), ['caLedger/' + tAcct.uid, 'caLedger/' + tAcct.uid + '/p/0', 'frGrant/' + tAcct.uid].sort());
  assert.ok(changed(r1, await snapshot(real)).every(p => p.startsWith('adminAudit/')));
  assert.equal((await reach.doc('frGrant/' + tAcct.uid).get()).get('g').at(-1).k, 'units');

  /* the last forty are kept */
  for (let i = 0; i < 40; i++) await ask({ uid: tAcct.uid, kind: 'gold', n: 1 + i });
  const g2 = (await reach.doc('frGrant/' + tAcct.uid).get()).get('g');
  assert.equal(g2.length, T.FR_GRANT_KEEP); assert.ok(g2.every(x => x.k === 'gold')); assert.equal(g2[0].n, 1); assert.equal(g2.at(-1).n, 40);

  /* the portal's list: each holder's test nation */
  await real.doc('frRole/' + holder.uid).set({ t: Date.now(), name: 'Holderland' });
  await real.doc('frRole/' + lonelyHolder.uid).set({ t: Date.now() - 1, name: 'Lonely' });
  const L = await frAdmin(admin.uid, { op: 'frRoles' });
  const row = L.rows.find(x => x.uid === holder.uid), row2 = L.rows.find(x => x.uid === lonelyHolder.uid);
  assert.deepEqual(row.test, { uid: tAcct.uid, name: 'Gridiron', pop: 7.5 });
  assert.deepEqual(row2.test, { uid: lonely.uid, none: true });
});

test('inside the Reach: an admin’s own test account, and nobody else', async () => {
  const adminHolder = await user({ admin: true }), mine = await testOf(adminHolder, { fra: true });
  const holder = await user(), theirs = await testOf(holder);
  const exAdmin = await user(), stale = await testOf(exAdmin, { fra: true });
  const player = await user();
  await nationAt(reach, mine.uid, 'Adminia', 'forbidden');
  await nationAt(reach, theirs.uid, 'Testoria', 'forbidden');
  const r = await call(mine, 'accounts', { op: 'frTool', uid: theirs.uid, kind: 'gold', n: 3 });
  assert.equal(r.ok, true); assert.equal(r.name, 'Testoria');
  const a = (await real.collection('adminAudit').where('target', '==', theirs.uid).get()).docs.map(d => d.data());
  assert.ok(a.some(x => x.via === 'reach' && x.actor === adminHolder.uid && x.tool === 'gold'), 'logged as its holder, from the Reach');
  assert.equal((await reach.doc('frGrant/' + theirs.uid).get()).get('g').at(-1).k, 'gold');
  await refused(call(theirs, 'accounts', { op: 'frTool', uid: mine.uid, kind: 'gold', n: 3 }), /PERMISSION_DENIED|for admins/);
  await refused(call(stale, 'accounts', { op: 'frTool', uid: theirs.uid, kind: 'gold', n: 3 }), /PERMISSION_DENIED|for admins/);
  await refused(call(player, 'accounts', { op: 'frTool', uid: theirs.uid, kind: 'gold', n: 3 }), /PERMISSION_DENIED|for admins/);
  await refused(call(adminHolder, 'accounts', { op: 'frTool', uid: theirs.uid, kind: 'gold', n: 3 }), /PERMISSION_DENIED|for admins/);
  await refused(call(mine, 'accounts', { op: 'frTool', uid: player.uid, kind: 'gold', n: 3 }), /not a Forbidden Reach test nation/);
});

test('the save permit: an era granted is kept, and taken back without the grant', async () => {
  const holderA = await user(), A = await testOf(holderA), holderB = await user(), B = await testOf(holderB);
  const now = Date.now(), founded = now - 3 * HOUR;
  const lab = k => ({ v: 1, a: founded, i: founded + HOUR, ...halves(k), l: k.some(x => x) ? 2 : 0, re: 0, rs: 0, ra: now - 60000, q: [], ap: [], gr: '' });
  const rec = (name, k) => ({ reg: 'forbidden', name, founded, pop: 5, claims: [], s: { sci: 30 }, nrp: lab(k) });
  const save = async (u, name, k) => {
    const s = await reach.doc('nations/' + u.uid).get(), rev = s.exists ? s.get('rev') || 0 : 0, j = rec(name, k);
    if (s.exists) j.founded = recordOf(s).founded || founded;
    return call(u, 'civic', { op: 'save', sid: sid(), rev, zip: 1, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: founded }, rk: [],
      record: { j: JSON.stringify(j), reg: 'forbidden', name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } });
  };
  const savedK = async u => { const s = await reach.doc('nations/' + u.uid).get(); return R.rsList(R.rsBitsOf(recordOf(s).nrp)).length; };
  for (const [u, nm] of [[A, 'Granted'], [B, 'Ungranted']]) { await save(u, nm, R.rsBits()); assert.equal(await savedK(u), 0); }
  /* an admin grants A era 3 */
  const admin = await user({ admin: true });
  await frAdmin(admin.uid, { op: 'frTool', uid: A.uid, kind: 'era', e: 3 });
  const e3 = T.frEraBits(3).bits;
  await new Promise(r => setTimeout(r, 1200));                 /* a nation is saved at most once a second */
  await save(A, 'Granted', e3);
  await save(B, 'Ungranted', e3);
  assert.equal(await savedK(A), 240, 'kept with the grant, all six tracks');
  assert.equal(await savedK(B), 0, 'taken back without it');
});

test('everything, for an admin’s own test nation alone: the credits once, and what is under way at its end', async () => {
  const admin = await user({ admin: true }), mine = await testOf(admin), holder = await user(), theirs = await testOf(holder), now = Date.now(), founded = now - 9 * HOUR;
  for (const [u, name] of [[mine, 'Owngrid'], [theirs, 'Othergrid']]) await reach.doc('nations/' + u.uid).set({ j: JSON.stringify({ name, founded, reg: 'forbidden' }), name, reg: 'forbidden' });
  const ask = uid => frAdmin(admin.uid, { op: 'frTool', uid, kind: 'all' }), at = async () => (await reach.doc('srvPgOf/' + mine.uid).get()).data();
  const f0 = await snapshot(reach); await refused(ask(theirs.uid), /fr_not_own|own test nation/); assert.deepEqual(changed(f0, await snapshot(reach)), [], 'nothing for a tester');
  assert.ok((await ask(mine.uid)).ok); let st = await at(); assert.deepEqual([st.f, st.g, st.q], [founded, T.FR_ALL_RC, {}]);
  assert.deepEqual((({ k, e }) => ({ k, e }))((await reach.doc('frGrant/' + mine.uid).get()).get('g').at(-1)), { k: 'all', e: 7 });
  /* a study and a voyage under way end; what was spent stays spent, and the credits do not come twice */
  await reach.doc('srvPgOf/' + mine.uid).set({ ...st, sp: 500, q: { a: { id: 'a1', s: now - HOUR, e: now + 60 * HOUR } }, c: { far: { a: now, b: now + 40 * HOUR, got: [], m: 0 } }, z: { b1: [12, 0] } });
  await ask(mine.uid); st = await at(); assert.ok(st.q.a.e <= Date.now() && st.q.a.s < st.q.a.e && st.c.far.b <= Date.now() && st.c.far.a < st.c.far.b, JSON.stringify(st)); assert.deepEqual([st.g, st.sp, st.z], [T.FR_ALL_RC, 500, { b1: [12, 0] }]);
  assert.equal((await real.doc('srvPgOf/' + mine.uid).get()).exists, false);
});
