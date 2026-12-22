// One server config for every Citadel Ares number, on the emulators (#785; functions/ca-config.js, docs/ca-config.md):
//   - the first read makes version 1, logged, and writes each part's document in both databases;
//   - only an admin, from their real account, reads or changes the numbers: a player, a moderator and a test account are
//     refused by the admin console, and nothing is written;
//   - a change is checked against its entry and refused, naming it, when out of range, with nothing written;
//   - a change makes the next version: the admin's values, every number at that version, a log entry with who, when and
//     from what to what, an Audit log entry, and each part's document (never a number players must not see) in (default)
//     and in the Forbidden Reach's database;
//   - a change made from a page that showed an older version is refused, and so is one that changes nothing a new
//     version; Back to the default clears the admin's value;
//   - an entry the server seals records the version it used, and that version's numbers can be read back later; a
//     number with no value refuses what needs it;
//   - a deploy whose entries changed starts a new version at the first read, dropping values the entries no longer allow;
//   - the Forbidden Reach's copy, lost, is written again by the portal's button.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const K = await import('../functions/ca-config.js');
const { HASH, ENTRIES, effective } = await import('../functions/ca-config-core.js');
/* every number's value before an admin sets any: the defaults, null where an entry has none (whatever entries the file holds) */
const DEF0 = effective(ENTRIES, {});
const real = DB.defaultDb(), reach = DB.frDb();

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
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
async function refused(p, re) { await assert.rejects(p, e => { assert.match(String(e.code || '') + ' ' + String(e.status || '') + ' ' + String(e.message || ''), re); return true; }); }
const get = (db, path) => db.doc(path).get().then(s => s.exists ? s.data() : null);
async function clear() {
  for (const db of [real, reach]) for (const c of ['caCfgSrv', 'caCfgVer', 'caCfgLog', 'caCfg']) {
    const refs = await db.collection(c).listDocuments();
    if (refs.length) { const b = db.batch(); refs.forEach(r => b.delete(r)); await b.commit(); }
  }
  K.caCfgForget();
}
const logOf = async v => (await real.collection('caCfgLog').where('v', '==', v).get()).docs.map(d => d.data());
const fresh = async () => { K.caCfgForget(); return K.caCfgLoad(); };
let admin, player, mod, tester;

before(async () => {
  admin = await user({ admin: true }); player = await user(); mod = await user({ mod: true });
  tester = await user({ frt: admin.uid, frr: 1, fra: 1 });
  await real.doc('nations/' + admin.uid).set({ v: 1, reg: 'meridian', name: 'Ownerland', pop: 7.5, updatedAt: Date.now(), j: '{}' });
  await clear();
});

test('the first read makes version 1, logged, with each part’s document in both databases', async () => {
  const cfg = await fresh();
  assert.equal(cfg.v, 1); assert.equal(cfg.h, HASH);
  assert.equal(cfg.vals['drill.minutes'], 10, 'the default'); assert.equal(cfg.vals['battle.tier.base'], null); assert.equal(cfg.vals['battle.spread'], null);
  const srv = await get(real, 'caCfgSrv/all');
  assert.deepEqual({ v: srv.v, h: srv.h, over: srv.over, by: srv.by }, { v: 1, h: HASH, over: {}, by: '' });
  assert.deepEqual((await get(real, 'caCfgVer/1')).vals, { ...DEF0 });
  assert.equal(DEF0['drill.minutes'], 10); assert.equal(DEF0['battle.tier.base'], null); assert.equal(DEF0['battle.spread'], null);
  const [L] = await logOf(1);
  assert.equal(L.kind, 'first'); assert.equal(L.from, 0);
  assert.deepEqual(L.ch, Object.keys(DEF0).sort().filter(k => DEF0[k] !== null).map(k => ({ k, a: null, b: DEF0[k] })), 'what got a value: a number still without one is no change');
  assert.ok(L.ch.some(c => c.k === 'drill.minutes' && c.b === 10) && !L.ch.some(c => c.k === 'battle.tier.base'));
  for (const db of [real, reach]) assert.deepEqual(await get(db, 'caCfg/ca1'), { v: 1, t: srv.t, over: {} });
  const again = await fresh();
  assert.equal(again.v, 1, 'the next read makes no new version');
  assert.equal((await real.collection('caCfgLog').get()).size, 1);
});

test('only an admin, from their real account, reads or changes the numbers; nothing is written for anyone else', async () => {
  const before = await get(real, 'caCfgSrv/all');
  for (const u of [player, mod, tester]) {
    await refused(call(u, 'adminConsole', { op: 'caCfg' }), /permission|Only Edictum admins/i);
    await refused(call(u, 'adminConsole', { op: 'caCfgSet', base: 1, set: { 'drill.minutes': 20 } }), /permission|Only Edictum admins/i);
    await refused(call(u, 'adminConsole', { op: 'caCfgSync' }), /permission|Only Edictum admins/i);
  }
  assert.deepEqual(await get(real, 'caCfgSrv/all'), before);
  const page = await call(admin, 'adminConsole', { op: 'caCfg' });
  assert.equal(page.v, 1); assert.equal(page.h, HASH);
  assert.deepEqual(Object.keys(page.entries).sort(), Object.keys(ENTRIES).sort());
  assert.equal(page.entries['battle.spread'].secret, true, 'the admin sees the numbers players must not see');
  assert.match(page.entries['drill.minutes'].partName, /Citadel Ares R1/);
  assert.deepEqual(page.reach, { ca1: 1 }, 'the Reach has this version');
  assert.equal(page.log[0].kind, 'first');
});

test('a value out of range is refused, naming the number, and nothing is written', async () => {
  const before = await get(real, 'caCfgSrv/all'), logs = (await real.collection('caCfgLog').get()).size;
  const bad = [
    [{ 'drill.minutes': 500 }, /How long a drill takes: must be a whole number from 1 to 120/],
    [{ 'drill.minutes': 2.5 }, /whole number/], [{ 'drill.minutes': '20' }, /whole number/],
    [{ 'bases.popFor': [5e7, 1e7] }, /each is no smaller than the one before/],
    [{ 'bases.popFor': [1e7, 2e7, 3e7, 4e7, 5e7, 6e7, 7e7] }, /a list of 1 to 6/],
    [{ 'battle.spread': 2 }, /a number from 0 to 1/],
    [{ 'no.such': 1 }, /no such number/], [{}, /between 1 and 50/], [null, /between 1 and 50/],
  ];
  for (const [set, re] of bad) await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base: 1, set }), re);
  await refused(call(admin, 'adminConsole', { op: 'caCfgSet', base: 1, set: { 'drill.minutes': 0 } }), /ca_cfg_bad|from 1 to 120/);
  assert.deepEqual(await get(real, 'caCfgSrv/all'), before);
  assert.equal((await real.collection('caCfgLog').get()).size, logs);
});

test('a change makes the next version, logged with who, when and from what to what, in both databases', async () => {
  const r = await call(admin, 'adminConsole', { op: 'caCfgSet', base: 1, set: { 'drill.minutes': 15, 'bases.popFor': [1e7, 2.5e7, 5e7], 'battle.spread': 0.2 }, note: 'First go' });
  assert.equal(r.v, 2); assert.equal(r.unchanged, false); assert.equal(r.warn, undefined);
  assert.deepEqual(r.ch.map(c => c.k), ['bases.popFor', 'battle.spread', 'drill.minutes']);
  const srv = await get(real, 'caCfgSrv/all');
  assert.deepEqual({ v: srv.v, by: srv.by, over: srv.over }, { v: 2, by: admin.uid, over: { 'drill.minutes': 15, 'bases.popFor': [1e7, 2.5e7, 5e7], 'battle.spread': 0.2 } }, 'keys with dots are kept as they are');
  assert.deepEqual((await get(real, 'caCfgVer/2')).vals, { ...DEF0, 'battle.spread': 0.2, 'bases.popFor': [1e7, 2.5e7, 5e7], 'drill.minutes': 15 });
  const [L] = await logOf(2);
  assert.deepEqual({ kind: L.kind, from: L.from, by: L.by, note: L.note }, { kind: 'admin', from: 1, by: admin.uid, note: 'First go' });
  assert.deepEqual(L.ch.find(c => c.k === 'drill.minutes'), { k: 'drill.minutes', a: 10, b: 15, o: 'set' });
  const audit = (await real.collection('adminAudit').where('action', '==', 'ca_config').get()).docs.map(d => d.data());
  assert.ok(audit.some(a => a.actor === admin.uid && a.target === 'v2' && a.reason === 'First go'), 'in the Audit log too');
  for (const db of [real, reach]) {
    const d = await get(db, 'caCfg/ca1');
    assert.deepEqual(d.over, { 'drill.minutes': 15, 'bases.popFor': [1e7, 2.5e7, 5e7] }, `${db.databaseId}: never the number players must not see`);
    assert.equal(d.v, 2);
  }
  assert.equal(r.page.v, 2); assert.equal(r.page.names[admin.uid], 'Ownerland'); assert.equal(r.page.log[0].v, 2);
  const cfg = await fresh();
  assert.equal(cfg.vals['battle.spread'], 0.2, 'the server reads the number players must not see');
});

test('a change from an older page is refused; one that changes nothing makes no version; Back to the default clears', async () => {
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base: 1, set: { 'drill.minutes': 30 } }), /ca_cfg_stale|changed since this page/);
  assert.equal((await get(real, 'caCfgSrv/all')).v, 2);
  const same = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base: 2, set: { 'drill.minutes': 15 } });
  assert.equal(same.unchanged, true); assert.equal(same.v, 2);
  assert.equal((await logOf(3)).length, 0);
  const back = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base: 2, set: { 'drill.minutes': null } });
  assert.equal(back.v, 3);
  assert.deepEqual((await get(real, 'caCfgSrv/all')).over, { 'bases.popFor': [1e7, 2.5e7, 5e7], 'battle.spread': 0.2 });
  const [L] = await logOf(3);
  assert.deepEqual(L.ch, [{ k: 'drill.minutes', a: 15, b: 10, o: 'clear' }]);
  assert.deepEqual((await get(reach, 'caCfg/ca1')).over, { 'bases.popFor': [1e7, 2.5e7, 5e7] });
  const odd = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base: 3, set: { 'drill.minutes': 10 } });
  assert.equal(odd.v, 4, 'setting the default’s value is a change: the admin now holds it');
  assert.deepEqual((await logOf(4))[0].ch, [{ k: 'drill.minutes', a: 10, b: 10, o: 'set' }]);
});

test('a sealed entry records the version it used, and that version’s numbers can be read back later', async () => {
  const cfg = await fresh();
  const entry = K.caSeal({ kind: 'built', n: 3 }, cfg);
  assert.deepEqual(entry, { kind: 'built', n: 3, cv: cfg.v });
  assert.equal(K.caCfgGet(cfg, 'drill.minutes'), 10);
  assert.deepEqual([...K.caCfgGet(cfg, 'bases.popFor')], [1e7, 2.5e7, 5e7]);
  await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base: cfg.v, set: { 'bases.popFor': [2e7], 'battle.spread': null } });
  const later = await fresh();
  assert.equal(later.v, cfg.v + 1);
  const then = await K.caCfgAt(entry.cv);
  assert.deepEqual([...then['bases.popFor']], [1e7, 2.5e7, 5e7], 'the numbers the entry was sealed with');
  assert.equal(then['battle.spread'], 0.2);
  assert.equal(await K.caCfgAt(999), null); assert.equal(await K.caCfgAt(0), null);
  assert.throws(() => K.caCfgGet(later, 'battle.spread'), e => e.details && e.details.code === 'ca_cfg_unset' && e.details.key === 'battle.spread', 'no value: refused, not guessed');
  assert.throws(() => K.caCfgGet(later, 'no.such'), /no entry no\.such/);
});

test('a deploy whose entries changed starts a new version at the first read, dropping values they no longer allow', async () => {
  const cur = await get(real, 'caCfgSrv/all');
  await real.doc('caCfgSrv/all').set({ ...cur, h: 'oldbuild0000', over: { ...cur.over, 'drill.minutes': 500, 'gone.number': 3 } });
  const cfg = await fresh();
  assert.equal(cfg.v, cur.v + 1); assert.equal(cfg.h, HASH);
  const srv = await get(real, 'caCfgSrv/all'), kept = { ...cur.over };
  delete kept['drill.minutes'];
  assert.deepEqual(srv.over, kept, 'what the entries still allow is kept; a value out of range is dropped, so the default is back');
  assert.equal(cfg.vals['drill.minutes'], 10);
  assert.equal(srv.by, '');
  const [L] = await logOf(cfg.v);
  assert.equal(L.kind, 'deploy'); assert.deepEqual(L.dropped.sort(), ['drill.minutes', 'gone.number']);
  assert.equal((await get(reach, 'caCfg/ca1')).v, cfg.v, 'the Reach has the new version');
  const twice = await Promise.all([fresh(), K.caCfgLoad(), K.caCfgLoad()]);
  assert.deepEqual(twice.map(c => c.v), [cfg.v, cfg.v, cfg.v], 'one version, however many read at once');
});

test('the Forbidden Reach’s copy, lost, is shown as behind and written again by the portal’s button', async () => {
  await reach.doc('caCfg/ca1').delete();
  const page = await K.caCfgAdmin(admin.uid, { op: 'caCfg' });
  assert.deepEqual(page.reach, { ca1: 0 });
  /* through the callable: a server instance that read the numbers earlier copies the stored ones, not its own */
  const r = await call(admin, 'adminConsole', { op: 'caCfgSync' });
  assert.equal(r.v, page.v); assert.deepEqual(r.page.reach, { ca1: page.v });
  assert.deepEqual(await get(reach, 'caCfg/ca1'), await get(real, 'caCfg/ca1'));
  const audit = (await real.collection('adminAudit').where('action', '==', 'ca_config_sync').get()).size;
  assert.ok(audit >= 1);
  await clear();
});

/* the battle formula's numbers hang together (#788; functions/ca-battle.js cfgProblems): a set that breaks the tier promise
   is refused, naming the tiers, and nothing is written; a problem the stored numbers already had does not stop an
   unrelated change */
test('a set of battle numbers that breaks the tier promise is refused, and nothing is written', async () => {
  const page = await K.caCfgAdmin(admin.uid, { op: 'caCfg' });
  let base = page.v;
  const good = [1, 2, 4, 6, 8, 10, 13, 16, 20, 25];
  const before = await get(real, 'caCfgSrv/all'), logs = (await real.collection('caCfgLog').get()).size;
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.sections.cap': 0.2, 'battle.tier.base': [1, 2, 4, 4.5, 8, 10, 13, 16, 20, 25] } }),
    /invalid-argument.*The tier promise: a fully upgraded tier III model \(4\.8\) would match or beat a fresh tier IV model \(4\.5\)/);
  assert.deepEqual(await get(real, 'caCfgSrv/all'), before);
  assert.equal((await real.collection('caCfgLog').get()).size, logs);
  /* a sound table is saved; doubling the sections afterwards would break every tier */
  let r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.sections.cap': 0.2, 'battle.tier.base': good }, note: 'tier table' });
  assert.equal(r.v, base + 1); base = r.v;
  await refused(call(admin, 'adminConsole', { op: 'caCfgSet', base, set: { 'battle.sections.cap': 1 } }), /tier promise.*And 8 more like it/);
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.odds.min': 0.5, 'battle.odds.max': 0.5 } }), /lowest chance of an attack \(50%\) must be below the highest/);
  assert.equal((await fresh()).v, base, 'nothing saved');
  /* stored numbers that already break it (as a deploy that changed an entry could leave them) do not block another change */
  const srv = await get(real, 'caCfgSrv/all');
  await real.doc('caCfgSrv/all').set({ ...srv, over: { ...srv.over, 'battle.tier.base': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] } });
  K.caCfgForget();
  r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'drill.minutes': 12 } });
  assert.equal(r.v, base + 1, 'an unrelated change goes through'); base = r.v;
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.tier.base': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1] } }), /tier IX model \(1\.2\) would match or beat a fresh tier X model \(1\.1\)/, 'a breach of its own is refused');
  r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.tier.base': null, 'battle.sections.cap': null, 'drill.minutes': null } });
  assert.equal(r.v, base + 1, 'clearing the table is always allowed');
});

/* Muster Day's promises (#787; functions/ca-muster.js musterProblems): numbers that would muster a nation into less than
   today's army, in strength or readiness, are refused, saying which promise; numbers that keep them are saved */
test('Muster Day numbers that fall short of today’s army are refused, and nothing is written', async () => {
  let base = (await K.caCfgAdmin(admin.uid, { op: 'caCfg' })).v;
  const before = await get(real, 'caCfgSrv/all');
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'muster.grade': 1 } }),
    /invalid-argument.*Muster Day would fall short of today's army\. Readiness: 2 divisions at grade I hold 6 points together, against today's 14\..*And 2 more like it/);
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'ready.points': [3, 4, 5, 6, 6] } }), /grade V hold 12 points together, against today's 14/);
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'strength.exp': [0.9, 1.05, 1.1, 1.2, 1.3] } }), /Strength: for every army from 1 to 10,000 brigades.*\(not 2 brigades: 1\.8 against 2\)/);
  assert.deepEqual(await get(real, 'caCfgSrv/all'), before, 'nothing written');
  /* three divisions at grade I hold 9 points: short; at grade IV, 18 points and 12 an hour: kept */
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'muster.divisions': 3, 'muster.grade': 1 } }), /3 divisions at grade I hold 9 points/);
  let r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'muster.divisions': 3, 'muster.grade': 4 }, note: 'three divisions' });
  assert.equal(r.v, base + 1); base = r.v;
  r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'muster.divisions': null, 'muster.grade': null } });
  assert.equal(r.v, base + 1, 'back to the defaults');
});


/* the balance simulation (#795; functions/ca-balance.js balanceProblems): with every battle number set, each save re-fights
   its 1,000 battles and the tier ladder, and a set that breaks a promise is refused, naming it. A promise the stored
   numbers already broke is the same problem whichever battle shows it, so an admin can mend a broken set step by step */
test('a set of battle numbers that breaks a balance promise is refused; a set already broken can be mended', async () => {
  const { STAND_IN } = await import('../tools/ca-balance.mjs');
  let base = (await K.caCfgAdmin(admin.uid, { op: 'caCfg' })).v;
  let r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { ...STAND_IN }, note: 'stand-in battle numbers' });
  assert.equal(r.v, base + 1, 'the stand-in numbers keep every promise'); base = r.v;
  /* tier II five times tier I: the tier promise holds, but a fresh tier II would win 83.3% one on one */
  const steep = [1, 5, 10, 14, 19, 25, 33, 44, 58, 76];
  const before = await get(real, 'caCfgSrv/all');
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.tier.base': steep } }),
    /invalid-argument.*The balance simulation breaks a promise: a fresh model of the next tier wins 55% to 80% of the time.*Infantry: a fresh tier II wins 83\.3% against a fresh tier I \(and 4 more\)/);
  assert.deepEqual(await get(real, 'caCfgSrv/all'), before, 'nothing written');
  /* stored numbers that already break it (as a deploy could leave them): a step towards mending them goes through, though
     the line that shows the problem changes, and so does the mend */
  const srv = await get(real, 'caCfgSrv/all');
  await real.doc('caCfgSrv/all').set({ ...srv, over: { ...srv.over, 'battle.tier.base': steep } });
  K.caCfgForget();
  r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.tier.base': [1, 4.5, 9, 12.5, 17, 22.5, 30, 40, 53, 70] } });
  assert.equal(r.v, base + 1, 'mending goes on'); base = r.v;
  r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.tier.base': STAND_IN['battle.tier.base'] } });
  assert.equal(r.v, base + 1, 'mended'); base = r.v;
  await refused(K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: { 'battle.tier.base': steep } }), /balance simulation breaks a promise/, 'and once mended, breaking it again is refused');
  r = await K.caCfgAdmin(admin.uid, { op: 'caCfgSet', base, set: Object.fromEntries(Object.keys(STAND_IN).map(k => [k, null])) });
  assert.equal(r.v, base + 1, 'back to no battle numbers');
});
