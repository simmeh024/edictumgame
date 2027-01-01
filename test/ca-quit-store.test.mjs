// An army nobody commands, and leaving the region, on the emulators (functions/ca-quit.js, functions/ca-quit-leave.js, docs/ca-quit.md; #851):
//   - days of a nation's bases, run by the resolver on its real saves' times: Quiet, Neglected, and Dormant, when its army leaves, sealed in
//     the ledger, whose chain holds; its war is void and its enemy's division on the way turns round;
//   - the Reach's scenario through the civic callable, with the next day due at once;
//   - a tester's nation dissolved through the referee: the war is gone, and the other nation's division turns round;
//   - a real region, by the saves of two players: while ca1 is off a nation at war moves, as before; once it is on, the save that moves a
//     nation at war, under a casus belli or with a division away is refused, nothing of it is kept, and it goes through afterwards. The
//     functions server never sees the switch on, so the suites after this one find it off.
// Every rule is test/ca-quit.test.mjs's.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

/* the fade clock began long ago, so that weeks count today (functions/fade-rules.js); the functions' own process keeps its own */
process.env.EDICTUM_FADE_EPOCH = String(Date.now() - 200 * 86400000);
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const FS = 'http://' + (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080');
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, DAY = 86400000, HOUR = 3600000;

await import('../functions/index.js');
const { serverSave } = await import('../functions/civic.js');
const DB = await import('../functions/db.js');
const R = await import('../functions/ca-resolver.js');
const G = await import('../functions/ca-gate.js');
const F = await import('../functions/ca-forces.js');
const LG = await import('../functions/ca-ledger.js');
const { regionLand } = await import('../functions/ca-bases.js');
const { STAND_IN } = await import('../tools/ca-balance.mjs');
const SCHEMA = (await import('../functions/ca-config.json', { with: { type: 'json' } })).default;
const db = DB.defaultDb(), reach = DB.frDb(), OFF = G.caPartsOf(null), REG = 'forbidden';
const LAND = (() => { const L = regionLand(REG), out = []; for (let i = 0; i < L.length && out.length < 6; i++) if (L[i] === 1) out.push(i); return out; })();
const conf = { v: 1, vals: { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN } };

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = {}) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: u.localId, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
  const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  return { uid: u.localId, token: (await r.json()).id_token };
}
async function call(u, data, name = 'civic') {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) }), b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code, details: b.error.details });
  return b.result;
}
const hex = n => Array.from(webcrypto.getRandomValues(new Uint8Array(n)), v => v.toString(16).padStart(2, '0')).join('');
/* every nation made here, taken away again at the end: the suite after this one musters all there are in the Reach */
const made = [];
async function nation(d, u, pop = 20, { reg = 'forbidden', rec = {}, ago = 60000 } = {}) {
  const n = { reg, name: 'C ' + u.uid.slice(0, 8), pop, popAt: Date.now() - ago, founded: Date.now() - 30 * DAY, claims: [], ...rec };
  await d.doc('nations/' + u.uid).set({ v: 1, reg, name: n.name, pop, army: 1, cl: 0, updatedAt: Date.now() - ago, rev: 1, ts: new Date(Date.now() - ago), j: JSON.stringify(n) });
  made.push([d, u.uid]); return Object.assign(u, { n, rev: 1 });
}
/* a save, by the server's own code in this process (functions/civic.js serverSave) and not through the callable: the functions
   server keeps the switches it read for half a minute, so one turned on here would still be on there for the suite after this one.
   Through the callable a browser does it: test/ca-quit-e2e.mjs. A nation's saves are a second apart */
async function save(u, more = {}) {
  const wait = (u.at || 0) + 1100 - Date.now(); if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
  const n = { ...u.n, popAt: Date.now(), ...more };
  const r = await serverSave(db, Promise.resolve({ uid: u.uid, admin: false, mod: false, amb: false, registered: false, generation: '', ids: [] }), u.uid, { op: 'save', sid: hex(12), rev: u.rev, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: {}, rk: [], record: { j: JSON.stringify(n), reg: n.reg, name: n.name, pop: n.pop, army: 1, cl: 0, updatedAt: Date.now() } }).catch(e => { throw Object.assign(new Error(e.message), { code: e.details?.code || e.code, details: e.details }); });
  u.n = n; u.rev = r.rev; u.at = Date.now(); return r;
}
let holder = null;
const tester = async () => user({ frt: (holder = holder || (await user({ frr: 1, dc: 'x' }))).uid, frr: 1 });
const slot = (m, n) => ({ m, x: 0, pk: n, u: { 1: n }, wc: 0 }), RIF = 'boltRifle';
/* a base with 100 rifles: 60 in a division, 40 in the reserve */
async function army(d, uid, more = {}, c = LAND[0]) {
  await d.doc(`caForces/${uid}/bas/B1`).set({ c, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 1, at: 10, reg: REG, v: 1, t: 10, bb: { barracks: { lv: 1 } } });
  await F.forcesRef(d, uid).set({ div: { D1: { b: 'B1', n: 1, at: 1, s: [slot(RIF, 60)] } }, rs: { B1: [slot(RIF, 40)] }, rv: 5, bm: { B1: 60 }, v: 1, t: 1, reg: REG, ...more });
  await LG.ledgerAppend(d, { uid, reg: REG, parts: {}, o: 'test', entries: [{ k: 'build', m: RIF, mk: 1, c: 100 }] });
}
const armyOf = async (d, uid) => (await F.forcesRef(d, uid).get()).data(), duesOf = async (d, k) => (await d.collection('caDue').get()).docs.map(s => ({ id: s.id, ...s.data() })).filter(e => e.k === k);
const day = async (d, uid, now) => { await d.runTransaction(async tx => { const a = (await tx.get(F.forcesRef(d, uid))).data(), due = R.dueAdd(tx, d, { reg: REG, parts: {}, k: 'morale', at: now, dep: now, u: uid, now }); tx.update(F.forcesRef(d, uid), { mo: { t: now - DAY, ...(a.mo || {}), nx: now, due } }); }); };
const run = (d, now) => R.resolveRun(d, REG, { now, by: 'test', parts: OFF, conf });
const war = (a, b, more = {}) => ({ a: a.uid, d: b.uid, an: 'A', dn: 'B', p: a.uid < b.uid ? a.uid + '~' + b.uid : b.uid + '~' + a.uid, reg: REG, st: 'war', live: true, open: true, at: Date.now() - HOUR, x: Date.now() + DAY, due: '', c: 'cbAAAAAAAAAA', m: [], ...more });
/* its division, on its way to attack the other's hex */
const march = async (d, u, foe) => { await d.doc(`caForces/${u.uid}/mar/M1`).set({ div: 'D1', b: 'B1', h: [LAND[0], LAND[1]], g: 'oe', k: 'at', fo: foe.uid, to: LAND[1], at: [Date.now(), Date.now() + HOUR], dep: Date.now(), end: Date.now() + HOUR, sp: 1, m: 0, rp: false, rd: 0, rl: 0, sea: false, cv: 0, st: 'go', due: '', reg: REG, v: 1, t: 1 }); await F.forcesRef(d, u.uid).update({ 'div.D1.mr': 'M1' }); };
async function clean() { for (const d of [db, reach]) for (const c of ['caWars', 'caCasus', 'caDue', 'caHex']) for (const s of (await d.collection(c).get()).docs) await s.ref.delete(); await db.doc(G.CA_DOC).delete(); G.caForget(); }
after(async () => {
  await clean();
  for (const [d, uid] of made) { await F.forcesForget(d, uid); await LG.ledgerForget(d, uid); for (const c of ['nations', 'nationx', 'nationp', 'summaries']) await d.doc(`${c}/${uid}`).delete(); }
});

test('weeks without a player, by the resolver: units leave, then the whole army, and its war is over', async () => {
  await clean(); const now = Date.now(), a = { uid: 'cquA' }, b = { uid: 'cquB' }; for (const u of [a, b]) { await F.forcesForget(db, u.uid); await LG.ledgerForget(db, u.uid); await army(db, u.uid); } await nation(db, a);
  await nation(db, b, 20, { ago: 26 * DAY, rec: { founded: now - 190 * DAY } }); await day(db, b.uid, now); let e = (await run(db, now)).ev.filter(x => x.k === 'morale'); assert.deepEqual([e.length, e[0].ok, e[0].r], [1, true, { n: 1, quit: 'neglect', left: { B1: 5 } }], JSON.stringify(e)); assert.deepEqual((await armyOf(db, b.uid)).mo.q, { s: 'neglect', t: now, c: 5 });
  await nation(db, b, 20, { ago: 60 * DAY, rec: { founded: now - 190 * DAY } }); const W = war(a, b); await db.doc('caWars/' + W.p).set(W); await march(db, a, b); await day(db, b.uid, now + 1);
  e = (await run(db, now + 1)).ev.find(x => x.k === 'morale'); assert.deepEqual([e.ok, e.r], [true, { left: { units: 95, bases: 1 } }], JSON.stringify(e)); const A = await armyOf(db, b.uid); assert.deepEqual([A.lf, A.div, A.rs, A.mo, A.bm], [{ t: now + 1, u: 95, b: 1 }, {}, {}, undefined, undefined]);
  assert.equal((await db.collection(`caForces/${b.uid}/bas`).get()).size, 0); assert.deepEqual((await db.doc('caPublic/' + b.uid).get()).get('bases'), []); const E = await LG.ledgerEntries(db, b.uid); assert.equal(LG.ledgerVerify(E.head, E.entries).ok, true); assert.equal(LG.ledgerCount(E.head, RIF, 1), 0);
  /* judged in the next run, and the field in the one after it at the latest */
  for (let i = 2; i < 5; i++) await run(db, now + i); assert.equal((await db.doc('caWars/' + W.p).get()).get('st'), 'void'); const m = (await db.doc(`caForces/${a.uid}/mar/M1`).get()).data(); /* it had only just left, so it is home again at once */ assert.ok(['back', 'home'].includes(m.st), m.st); assert.equal(m.cb, 'gone'); assert.equal((await duesOf(db, 'halt')).length, 0);
  for (const u of [a, b]) { await F.forcesForget(db, u.uid); await LG.ledgerForget(db, u.uid); await db.doc('nations/' + u.uid).delete(); }
});

test('the Reach’s scenario through the callable: the stage is kept, and a day is due now', async () => {
  const t = await tester(); await nation(reach, t); await assert.rejects(call(t, { op: 'frScenario', s: 'fade', st: 'neglect' }), e => e.code === 'fr_scen_base'); await army(reach, t.uid);
  const r = await call(t, { op: 'frScenario', s: 'fade', st: 'neglect' }); assert.deepEqual([r.ok, r.s, r.st], [true, 'fade', 'neglect']); const A = await armyOf(reach, t.uid); assert.equal(A.qt.s, 'neglect'); assert.ok(A.qt.x > Date.now() + 5.9 * HOUR && A.qt.x < Date.now() + 6.1 * HOUR, 'a day of the Reach'); assert.deepEqual([(await duesOf(reach, 'morale')).filter(e => e.u === t.uid).map(e => e.id), A.mo.nx <= Date.now()], [[A.mo.due], true]);
  await run(reach, Date.now()); const B = await armyOf(reach, t.uid); assert.deepEqual([B.mo.q.s, B.mo.q.c, B.bm.B1], ['neglect', 5, 55]); await assert.rejects(call(t, { op: 'frScenario', s: 'fade', st: 'soon' }), e => e.code === 'fr_scen_stage');
  assert.equal((await call(t, { op: 'frScenario', s: 'fade', st: 'active' })).st, 'active'); assert.equal((await armyOf(reach, t.uid)).qt, undefined);
});

test('a nation is dissolved: its war goes with it, and the other’s division turns round', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); await army(reach, a.uid); await army(reach, b.uid, {}, LAND[1]); const due = await reach.runTransaction(async tx => R.dueAdd(tx, reach, { reg: REG, parts: {}, k: 'war', at: Date.now() + DAY, dep: Date.now(), u: a.uid, x: 'cbAAAAAAAAAA', now: Date.now() })), W = war(a, b, { due });
  await reach.doc('caWars/' + W.p).set(W); await march(reach, a, b); await reach.doc('nations/' + b.uid).delete(); assert.deepEqual(await call(b, { op: 'forget' }, 'referee'), { ok: true });
  assert.equal((await reach.doc('caWars/' + W.p).get()).exists, false); assert.equal((await reach.doc('caDue/' + due).get()).exists, false); assert.equal((await F.forcesRef(reach, b.uid).get()).exists, false); const h = (await duesOf(reach, 'halt')).filter(e => e.d.p === W.p);
  /* the callable's own tick may have run it already */
  if (h.length) { assert.deepEqual([h.length, h[0].u, h[0].d.w], [1, a.uid, 'gone']); await run(reach, Date.now()); } const m = (await reach.doc(`caForces/${a.uid}/mar/M1`).get()).data(); assert.ok(['back', 'home'].includes(m.st), m.st); assert.equal(m.cb, 'gone');
});

test('a real region: a nation at war moves while ca1 is off, and does not once it is on', async () => {
  await clean(); const [a, b] = [await user(), await user()], at = { reg: 'meridian' }; for (const u of [a, b]) await nation(db, u, 20, at); const W = war(a, b, at), moved = { reg: 'frostmarch', loc: null, claims: [], mvFrom: 'meridian', mvAt: Date.now(), mvN: 1 }; await db.doc('caWars/' + W.p).set(W);
  await save(b, moved); assert.equal((await db.doc('nations/' + b.uid).get()).get('reg'), 'frostmarch', 'off: as before');
  await db.doc(G.CA_DOC).set({ parts: { ca1: true } }); G.caForget(); await assert.rejects(save(a, moved), e => e.code === 'ca_move_war' && e.details.d === b.uid); const kept = async () => (await db.doc('nations/' + a.uid).get()).get('reg'); assert.equal(await kept(), 'meridian', 'nothing of it is kept');
  await save(a, { pop: 20 }); assert.equal(await kept(), 'meridian', 'any other save goes through'); await db.doc('caWars/' + W.p).delete(); await db.doc('caCasus/cq1').set({ reg: 'meridian', p: W.p, u: b.uid, d: a.uid, un: 'B', dn: 'A', st: 'on', open: true, live: true, at: Date.now(), a: Date.now() + DAY });
  await assert.rejects(save(a, moved), e => { assert.deepEqual([e.code, e.details.d], ['ca_move_casus', b.uid]); assert.match(e.message, /between you and B/); return true; }); await db.doc('caCasus/cq1').delete(); await F.forcesRef(db, a.uid).set({ reg: 'meridian', v: 1, t: 1, rv: 1, rs: {}, div: { D1: { b: 'B1', n: 1, at: 1, mr: 'M1', s: [slot(RIF, 5)] } } });
  await assert.rejects(save(a, moved), e => { assert.deepEqual([e.code, e.details.n], ['ca_move_away', 1]); return true; }); await F.forcesRef(db, a.uid).delete(); await save(a, moved); assert.equal(await kept(), 'frostmarch'); for (const u of [a, b]) await db.doc('nations/' + u.uid).delete();
  /* the functions server never saw it on: a real region is refused there as before */
  await db.doc(G.CA_DOC).delete(); G.caForget(); const c = await user(); await nation(db, c, 20, at); await assert.rejects(call(c, { op: 'caBaseMove', id: 'B1', c: 4 }), e => e.code === 'ca_off'); await db.doc('nations/' + c.uid).delete();
});
