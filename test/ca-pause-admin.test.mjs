// A region's wars paused, on the emulators (functions/ca-pause.js, ca-pause-live.js, #846; docs/ca-pause.md):
//   - only an admin: a player, a moderator and a test account are refused, and nothing is written;
//   - the Forbidden Reach paused from the portal's op: the switches' document, its copy and the resolver of the Reach's own database,
//     the log and the audit log; a march there moved at once, by as much; the end changed, and the pause ended;
//   - a tester's march and casus belli refused meanwhile, each with until when; the march called home;
//   - a region that is none, hours that are none and a region without the new wars refused, nothing written;
//   - a real region, once Citadel Ares 1 is on: in (default) alone, and dark again when the part is off;
//   - the Reach's half written again when it is behind;
//   - the go-live: a press with the pause as its last step puts the regions' pauses on the switches' document with the switch, and
//     the war that was on counts as declared.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const PA = await import('../functions/ca-pause.js');
const PL = await import('../functions/ca-pause-live.js');
const G = await import('../functions/ca-gate.js');
const GO = await import('../functions/ca-golive.js');
const real = DB.defaultDb(), reach = DB.frDb();
/* a computer nation of the Reach */
const NPC_ID = (await import('../functions/forbidden.js')).FR_DATA.npcs[0].id;

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, HOUR = 3600000, REAL = 'meridian', REACH = 'forbidden';
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json(), me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
    me.token = (await r.json()).id_token;
  }
  return me;
}
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) }), b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, details: b.error.details });
  return b.result;
}
const refused = (p, re, f) => assert.rejects(p, e => { assert.match([e.details?.code, e.message].filter(Boolean).join(' '), re); if (f) f(e.details); return true; });
const data = async (db, path) => { const s = await db.doc(path).get(); return s.exists ? s.data() : null; };
const wipe = async (db, col, q = c => c) => { const s = await q(db.collection(col)).get(); await Promise.all(s.docs.map(d => d.ref.delete())); };
const audits = async () => (await real.collection('adminAudit').where('action', 'in', ['ca_pause', 'ca_pause_sync']).get()).docs.map(d => d.data()).sort((a, b) => a.at.toMillis() - b.at.toMillis());
const set = (u, reg, h, note = '') => call(u, 'adminConsole', { op: 'caPzSet', reg, h, note });

let admin, player, mod, tester, holder;
async function clean() {
  for (const db of [real, reach]) { await db.doc(G.CA_DOC).delete(); await wipe(db, 'caDue'); await wipe(db, 'caWars'); for (const r of [REACH, REAL]) await db.recursiveDelete(db.doc('caRes/' + r)); }
  await wipe(real, PA.CA_PZ_LOG); await wipe(real, 'adminAudit', c => c.where('action', 'in', ['ca_pause', 'ca_pause_sync']));
  await reach.recursiveDelete(reach.doc('caForces/' + tester.uid)); await real.recursiveDelete(real.doc('caForces/' + player.uid)); G.caForget();
}
before(async () => {
  admin = await user({ admin: true }); player = await user(); mod = await user({ mod: true }); holder = await user({ frr: 1, dc: 'x' }); tester = await user({ frt: holder.uid, frr: 1 });
  for (const [u, n] of [[admin, 'Pause Admin'], [player, 'Pause Player'], [mod, 'Pause Mod']]) await real.doc('nations/' + u.uid).set({ v: 1, reg: REAL, name: n, pop: 7.5, updatedAt: Date.now(), j: JSON.stringify({ reg: REAL, name: n, founded: 1, wars: {} }) });
  await reach.doc('nations/' + tester.uid).set({ v: 1, reg: REACH, name: 'Pause Tester', pop: 20, updatedAt: Date.now(), j: JSON.stringify({ reg: REACH, name: 'Pause Tester', founded: 1, wars: {} }) });
  await clean();
});
beforeEach(clean);
after(async () => { await clean(); for (const u of [admin, player, mod]) await real.doc('nations/' + u.uid).delete(); await reach.doc('nations/' + tester.uid).delete(); });

/* a march on its way in region reg, as the server keeps one */
async function march(db, uid, reg, id) {
  const now = Date.now(), at = [now - 600000, now + 600000, now + 1800000];
  await db.doc(`caForces/${uid}/mar/${id}`).set({ v: 1, t: now, reg, st: 'go', k: 'mv', h: [1, 2, 3], g: 'ooo', to: 3, fo: '', at, dep: at[0], end: at[2], div: 'd1', b: 'b1', due: 'due' + id });
  await db.doc('caDue/due' + id).set({ reg, k: 'arrive', at: at[2], dep: at[0], t: now, u: uid, x: id });
  return at;
}

test('admins alone, and nothing is written for anybody else', async () => {
  for (const u of [player, mod, tester]) for (const op of PA.CA_PZ_OPS) await refused(call(u, 'adminConsole', { op, reg: REACH, h: 2 }), /permission|Only Edictum admins/i);
  assert.equal(await data(real, G.CA_DOC), null); assert.equal((await audits()).length, 0);
});
test('the Forbidden Reach paused, its end changed and the pause ended: written everywhere, a march moved at once, logged', async () => {
  const at = await march(reach, tester.uid, REACH, 'mA'), t0 = Date.now(), r = await set(admin, REACH, 5, '  a fault  '), p = r.pz;
  assert.equal(r.warn, undefined); assert.ok(p.a >= t0 && p.a <= Date.now()); assert.deepEqual([p.x - p.a, p.w], [5 * HOUR, 'admin']);
  for (const db of [real, reach]) assert.deepEqual((await data(db, G.CA_DOC)).pz, { [REACH]: p }); assert.deepEqual((await data(reach, 'caRes/' + REACH)).pz, p); assert.equal(await data(real, 'caRes/' + REACH), null);
  const m = await data(reach, `caForces/${tester.uid}/mar/mA`); assert.deepEqual([m.at, m.end, m.pu.i], [at.map(x => x + 5 * HOUR), at[2] + 5 * HOUR, p.i]); assert.equal((await data(reach, 'caDue/duemA')).at, m.end);
  assert.deepEqual(r.page.regs.find(x => x.id === REACH).pz, p); assert.equal(r.page.behind, false); assert.deepEqual(r.page.log.map(l => [l.g, l.a, l.b, l.note, l.by]), [[REACH, 0, p.x, 'a fault', admin.uid]]); assert.equal(r.page.names[admin.uid], 'Pause Admin');
  /* later */
  const l = (await set(admin, REACH, 9)).pz; assert.deepEqual([l.i, l.a], [p.i, p.a]); assert.ok(l.x - Date.now() > 9 * HOUR - 60000); assert.equal((await data(reach, `caForces/${tester.uid}/mar/mA`)).end, at[2] + l.x - l.a);
  /* and over */
  const e = (await set(admin, REACH, 0)).pz; assert.ok(e.x <= Date.now()); const q = await data(reach, `caForces/${tester.uid}/mar/mA`); assert.equal(q.end, at[2] + e.x - e.a); assert.equal((await data(reach, 'caDue/duemA')).at, q.end);
  await refused(set(admin, REACH, 0), /ca_pz_none/); const A = await audits(); assert.equal(A.length, 3); assert.match(A[0].reason, /^Paused until .* UTC\. a fault$/); assert.match(A[1].reason, /^The pause now ends/); assert.match(A[2].reason, /^The pause ended early/); assert.ok(A.every(x => x.actor === admin.uid && x.target === REACH && x.outcome === 'completed'));
});
test('a tester’s march and casus belli are refused in it, each with until when; a march is called home', async () => {
  await march(reach, tester.uid, REACH, 'mB'); await reach.doc('caForces/' + tester.uid).set({ v: 1, t: 1, reg: REACH, rv: 1, rs: {}, div: { d1: { b: 'b1', n: 1, at: 0, s: [], mr: 'mB' } } });
  const p = (await set(admin, REACH, 6)).pz, x = d => assert.equal(d.until, p.x);
  await refused(call(tester, 'civic', { op: 'caMarch', rv: 1, d: 'd1', h: [1, 2], g: 'oo' }), /^ca_mar_pause/, x);
  await refused(call(tester, 'civic', { op: 'caCasus', id: 'cbAAAAAAAAAA', d: NPC_ID, r: 'land', m: [{ k: 'sorry' }] }), /^ca_cas_pause/, x);
  await refused(call(tester, 'civic', { op: 'caCease', d: NPC_ID, a: 'offer', n: 1 }), /^ca_cf_/);
  const b = await call(tester, 'civic', { op: 'caMarchBack', m: 'mB' }), m = await data(reach, `caForces/${tester.uid}/mar/mB`); assert.equal(m.st, 'back'); assert.equal(m.bk, p.x); assert.ok(Math.abs(b.hm - p.x - 600000) < 30000, 'ten minutes of its way, once the pause is over'); assert.equal((await data(reach, 'caDue/' + m.due)).at, b.hm);
});
test('nonsense is refused and writes nothing', async () => {
  for (const [reg, h, re] of [['nowhere', 5, /regions/], [REACH, 721, /ca_pz_hours/], [REACH, 1.5, /ca_pz_hours/], [REACH, -1, /ca_pz_hours/], [REACH, '5', /ca_pz_hours/], [REACH, 0, /ca_pz_none/], [REAL, 5, /ca_off/]]) await refused(set(admin, reg, h), re);
  await refused(call(admin, 'adminConsole', { op: 'caPzSync' }), /ca_pz_none/);
  assert.equal(await data(real, G.CA_DOC), null); assert.equal(await data(real, 'caRes/' + REAL), null); assert.equal((await audits()).length, 0); assert.equal((await real.collection(PA.CA_PZ_LOG).get()).size, 0);
});
test('a real region once the part is on: in (default) alone, and dark again when it is off', async () => {
  await real.doc(G.CA_DOC).set({ parts: { ca1: true }, since: { ca1: 1 }, lv: { mkt: 'off' } }); const at = await march(real, player.uid, REAL, 'mC'), p = (await set(admin, REAL, 4)).pz;
  const d = await data(real, G.CA_DOC); assert.deepEqual([d.pz, d.parts, d.lv], [{ [REAL]: p }, { ca1: true }, { mkt: 'off' }]); assert.deepEqual((await data(real, 'caRes/' + REAL)).pz, p); assert.equal(await data(reach, G.CA_DOC), null);
  assert.equal((await data(real, `caForces/${player.uid}/mar/mC`)).end, at[2] + 4 * HOUR); G.caForget(); assert.deepEqual({ ...await G.caPause(real, REAL, p.a + 1) }, p); assert.equal(await G.caPause(real, 'greywater', p.a + 1), null);
  await real.doc(G.CA_DOC).update({ parts: {} }); G.caForget(); assert.equal(await G.caPause(real, REAL, p.a + 1), null);
});
test('the Reach’s half, behind, is written again', async () => {
  const p = (await set(admin, REACH, 3)).pz; await reach.doc(G.CA_DOC).delete(); await reach.doc('caRes/' + REACH).update({ pz: { ...p, x: p.x - HOUR } });
  assert.equal((await call(admin, 'adminConsole', { op: 'caPz' })).behind, true); const r = await call(admin, 'adminConsole', { op: 'caPzSync' }); assert.equal(r.page.behind, false); assert.deepEqual((await data(reach, 'caRes/' + REACH)).pz, p); assert.equal((await audits()).at(-1).action, 'ca_pause_sync');
});
test('the go-live: the regions’ pauses go on the switches’ document with the switch, and the war that is on counts as declared', async () => {
  const now = Date.now(), war = { [mod.uid]: { t: now - 3 * 864e5, g: 'c' } }; await real.doc('nations/' + player.uid).update({ j: JSON.stringify({ reg: REAL, name: 'Pause Player', founded: 1, wars: war }) });
  const dry = await PL.PAUSE_STEP.dry({ db: real, now }); assert.equal(dry.ok, true, dry.lines.join(' ')); assert.match(dry.lines[0], /^1 war between players would count as declared: 1 in meridian/); assert.equal((await real.collection('caWars').get()).size, 0, 'the dry run writes nothing'); assert.equal(await data(real, 'caRes/' + REAL), null);
  const id = 'gpause', plans = { ...GO.CA_GOLIVE, ca1: { ready: true, steps: [PL.PAUSE_STEP], back: [] } }; await real.doc(GO.CA_GO_COL + '/' + id).set({ state: 'scheduled', at: now - 1, parts: ['ca1'], by: admin.uid, t: now });
  await GO.caGoRun(real, id, { plans, xport: async () => ({ n: 0, at: now, until: now + 1 }) });
  const press = await data(real, GO.CA_GO_COL + '/' + id), d = await data(real, G.CA_DOC); assert.equal(press.state, 'done', JSON.stringify(press).slice(0, 400)); assert.equal(d.parts.ca1, true); const p = d.pz[REAL]; assert.deepEqual([p.w, p.x - p.a], ['live', 12 * HOUR]); assert.equal(d.pz[REACH], undefined);
  assert.deepEqual((await data(real, 'caRes/' + REAL)).pz, p); const W = (await real.collection('caWars').get()).docs.map(s => s.data()); assert.deepEqual(W.map(w => [w.a, w.d, w.st, w.lg]), [[player.uid, mod.uid, 'war', true]]);
  /* a server instance hears of the switch within 30 seconds */
  const ask = () => call(player, 'civic', { op: 'caCasus', id: 'cbAAAAAAAAAA', d: admin.uid, r: 'land', m: [{ k: 'sorry' }] }).catch(e => e.details?.code || e.message); let why = await ask();
  for (const end = Date.now() + 45000; why === 'ca_off' && Date.now() < end; why = await ask()) await new Promise(r => setTimeout(r, 3000));
  assert.equal(why, 'ca_cas_pause');
  await real.doc(GO.CA_GO_COL + '/' + id).delete(); await wipe(real, 'adminAudit', c => c.where('action', 'in', ['ca_part_on', 'ca_golive_done'])); for (const s of (await real.collection('caRes').get()).docs) await real.recursiveDelete(s.ref);
});
