// Military Power and protection on the emulators (functions/ca-power.js, docs/ca-power.md; #839), through the civic
// callable as the game calls it, for Forbidden Reach test accounts in the Reach's own database:
//   - a save that declares war on a nation too small to attack is refused, and saves nothing; one between equals is saved
//     and noted for the attacker alone, with its own time; a later save of a legal war is let through whatever the two
//     nations have become;
//   - the save that crosses 10 million people notes the new nation's protection in the public summary, and a war with it
//     is then refused; the first base it founds brings the end forward;
//   - caPower tells a nation its own index and title, keeps the public title up, and says who may attack whom;
//   - a real region while ca1 is off: a war is declared as it is today, nothing is noted and caPower is refused.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, DAY = 86400000;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const P = await import('../functions/ca-power.js');
const L = await import('../functions/ca-ledger.js');
const F = await import('../functions/ca-forces.js');
const G = await import('../functions/ca-gate.js');
const { STAND_IN } = await import('../tools/ca-balance.mjs');
const SCHEMA = (await import('../functions/ca-config.json', { with: { type: 'json' } })).default;
const db = DB.defaultDb(), reach = DB.frDb(), OFF = G.caPartsOf(null);
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN };

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: u.localId, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
  const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  return { uid: u.localId, token: (await r.json()).id_token };
}
async function call(u, data) {
  const r = await fetch(FN + 'civic', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) }), b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code, details: b.error.details });
  return b.result;
}
/* a nation, saved a minute ago, and its next save as src/shim.js sends it */
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
async function nation(d, u, pop, { reg = 'forbidden', rec = {}, ago = 60000 } = {}) {
  const n = { reg, name: 'P ' + u.uid.slice(0, 8), pop, popAt: Date.now() - ago, founded: Date.now() - 30 * DAY, claims: [], ...rec }, rev = 1;
  await d.doc('nations/' + u.uid).set({ v: 1, reg, name: n.name, pop, army: 1, cl: 0, updatedAt: Date.now() - ago, rev, ts: new Date(Date.now() - ago), j: JSON.stringify(n) });
  return Object.assign(u, { n, rev });
}
/* the server keeps a second between a nation's saves (functions/civic.js) */
async function save(u, more = {}, pop = u.n.pop) {
  const wait = (u.at || 0) + 1100 - Date.now(); if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
  const n = { ...u.n, pop, popAt: Date.now(), ...more };
  const r = await call(u, { op: 'save', sid: sid(), rev: u.rev, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: {}, rk: [], record: { j: JSON.stringify(n), reg: n.reg, name: n.name, pop, army: 1, cl: 0, updatedAt: Date.now() } });
  u.n = n; u.rev = r.rev; u.at = Date.now(); return r;
}
const saved = async (d, u) => { const s = await d.doc('nations/' + u.uid).get(); return { rev: s.get('rev'), wars: JSON.parse(s.get('j')).wars || {} }; };
const note = async (d, a, b) => (await d.doc(`caForces/${a.uid}/dec/${b.uid}`).get()).data();
/* a casus belli between two whose time to answer has passed (#840, functions/ca-casus.js): a war with a player needs one */
const casus = async (d, a, b) => { const t = Date.now(); await d.doc('caCasus/cb' + a.uid.slice(0, 5) + b.uid.slice(0, 5)).set({ v: 1, t, reg: 'forbidden', p: [a.uid, b.uid].sort().join('~'), u: a.uid, un: 'A', d: b.uid, dn: 'B', r: 'border', m: [{ k: 'sorry' }],
  at: t - 3600000, w: t - 1000, x: t + DAY, a: t + 3 * DAY, st: 'on', live: true, open: true, cv: 1, due: '' }); };
let holder = null;
const tester = async () => user({ frt: (holder = holder || (await user({ frr: 1, dc: 'x' }))).uid, frr: 1 });

test('in the Reach: a war on a nation too small to attack is refused with the save; a legal one is noted, and saved again whatever the two become', async () => {
  const [a, b, c] = [await tester(), await tester(), await tester()];
  await nation(reach, a, 40); await nation(reach, b, 13); await nation(reach, c, 20);
  const t = Date.now();
  await assert.rejects(save(a, { wars: { [b.uid]: { t, g: 'c' } } }), e => { assert.deepEqual([e.code, e.details.d, e.details.by], ['ca_war_small', b.uid, 'people']); assert.match(e.message, /is too small to attack: you have 3 times its people, or more\.$/); return true; });
  assert.deepEqual(await saved(reach, a), { rev: 1, wars: {} }, 'nothing of that save');
  assert.equal(await note(reach, a, b), undefined);
  /* the same save without the war, as the game sends it next, and then a war between equals */
  await save(a); await casus(reach, a, c);
  await save(a, { wars: { [c.uid]: { t, g: 'c' } } });
  assert.deepEqual((await saved(reach, a)).wars, { [c.uid]: { t, g: 'c' } });
  const N = await note(reach, a, c);
  assert.deepEqual([N.w, N.reg, Object.keys(N).sort()], [t, 'forbidden', ['reg', 't', 'v', 'w']], 'when, and nothing of the other nation');
  assert.equal((await db.doc(`caForces/${a.uid}/dec/${c.uid}`).get()).exists, false, 'in the Reach’s database alone');
  /* the other one shrinks: the war is saved on, and its own aim may change */
  await nation(reach, c, 2);
  await save(a, { wars: { [c.uid]: { t, g: 'b' } } });
  assert.deepEqual((await saved(reach, a)).wars, { [c.uid]: { t, g: 'b' } });
  /* the small one may declare on the big one */
  await casus(reach, b, a); await save(b, { wars: { [a.uid]: { t, g: 'c' } } });
  assert.equal((await note(reach, b, a)).w, t);
});

test('in the Reach: the save past 10 million people makes a new nation, which nobody may declare on, until its first base has stood', async () => {
  const [a, b] = [await tester(), await tester()], now = Date.now();
  await nation(reach, a, 20); await nation(reach, b, 9.99, { ago: 3 * 3600000 });
  await save(b, {}, 10.0005);
  const sf = (await reach.doc('caPublic/' + b.uid).get()).get('sf');
  assert.ok(sf >= now + 3.5 * DAY && sf <= Date.now() + 3.5 * DAY, '14 days, on the Reach’s clock: ' + (sf - now) / DAY);
  await assert.rejects(save(a, { wars: { [b.uid]: { t: now, g: 'c' } } }), e => { assert.deepEqual([e.code, e.details.by, e.details.until], ['ca_war_new', 'new', sf]); return true; });
  await assert.rejects(save(b, { wars: { [a.uid]: { t: now, g: 'c' } } }), e => e.code === 'ca_war_new' && e.details.by === 'newMe');
  const r = await call(a, { op: 'caPower', d: b.uid });
  assert.deepEqual([r.vs.out.why, r.vs.out.until, r.vs.in.why], ['new', sf, 'newMe']);
  assert.equal((await call(b, { op: 'caPower' })).sf, sf);
});

test('in the Reach: caPower gives a nation its own index and title, and keeps the public title up; the index is in no document', async () => {
  const [a, b] = [await tester(), await tester()], conf = reach.doc('caCfg/x');
  await nation(reach, a, 20); await nation(reach, b, 20);
  await L.ledgerAppend(reach, { uid: a.uid, reg: 'forbidden', parts: OFF, o: 'test', entries: [{ k: 'build', m: 'landship', mk: 1, c: 260 }] });
  const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
  await F.forcesRef(reach, a.uid).set({ div: { d1: { b: 'b1', n: 1, at: 0, rd: { gr: 1, p: 3, t: 0 }, mr: 'm1', s: [slot(200)] } }, rs: { b1: [slot(60)] }, rv: 1, reg: 'forbidden', v: 1, t: 1 });
  /* the strength numbers have no defaults: with them the title is written, without them people alone are compared */
  assert.deepEqual(await P.powerTitles(reach, [a.uid, b.uid], { reg: 'forbidden', parts: OFF, vals: VALS }), { [a.uid]: 'regional', [b.uid]: 'militia' });
  assert.equal((await reach.doc('caPublic/' + a.uid).get()).get('title'), 'regional');
  assert.equal((await reach.doc('caPublic/' + b.uid).get()).exists, false, 'a Militia without a base needs no summary');
  const r = await reach.runTransaction(tx => P.powerAnswer(tx, reach, { uid: a.uid, foe: b.uid, reg: 'forbidden', parts: OFF, vals: VALS }));
  assert.deepEqual([r.power, r.title, r.vs.out.why, r.vs.in.why], [265, 'regional', 'power', '']);
  assert.deepEqual(Object.keys((await reach.doc('caPublic/' + a.uid).get()).data()).sort(), ['bases', 'reg', 't', 'title', 'v']);
  const w = await call(a, { op: 'caPower', d: b.uid });
  assert.deepEqual([w.ok, w.title, w.vs.out.why], [true, w.power === null ? 'regional' : w.title, w.power === null ? '' : w.vs.out.why]);
  await assert.rejects(call(a, { op: 'caPower', d: 'npc-1' }), e => e.code === 'ca_pow_bad');
  await assert.rejects(call(a, { op: 'caPower', d: 'nobodyAtAll' }), e => e.code === 'ca_pow_gone');
  assert.equal((await conf.get()).exists, false);
});

test('a real region while ca1 is off: a war is declared as it is today, nothing is noted, no protection begins, caPower is refused', async () => {
  const [a, b] = [await user({ dc: 'pa' }), await user({ dc: 'pb' })], t = Date.now();
  await nation(db, a, 90, { reg: 'meridian' }); await nation(db, b, 11, { reg: 'meridian' });
  await save(a, { wars: { [b.uid]: { t, g: 'c' } } });
  assert.deepEqual((await saved(db, a)).wars, { [b.uid]: { t, g: 'c' } });
  assert.equal(await note(db, a, b), undefined);
  await nation(db, b, 9.99, { reg: 'meridian', ago: 3 * 3600000 }); b.rev = 1; await save(b, {}, 10.0005);
  for (const u of [a, b]) assert.equal((await db.doc('caPublic/' + u.uid).get()).exists, false);
  await assert.rejects(call(a, { op: 'caPower' }), e => e.code === 'ca_off');
});
