// A casus belli on the emulators (functions/ca-casus.js, docs/ca-casus.md; #840), through the civic callable as the game
// calls it, for Forbidden Reach test accounts in the Reach's own database:
//   - one sent: a public document of the Reach alone, sealed in the sender's ledger, with the event that ends it; the
//     other nation cannot send one back; anyone in the Reach may read it, nobody may write it;
//   - a save that starts the war is refused before the time to answer has passed, and saves nothing; after it the save
//     lands, and the casus belli is spent;
//   - the time to answer starts when the other side looks (#841), once, and the event that ends the war moves with it; the
//     sender alone is told its clock;
//   - a protected nation is sent none, and a war on it is refused in the protection's own words;
//   - one that ends without a war costs its sender's reputation, in the public summary and with a computer nation's treaty;
//   - given in to (#842): the reparations set aside in the save and the land handed over through its land deal, then sealed
//     for both and won without a shot; a counter-offer made and taken, and nobody else answers one or touches its deal;
//   - the war itself (#844): begun with the save, public and written by the server alone; ended by the server when its time
//     is up, sealed for both, with a truce that refuses the next casus belli and the next war; or ended by accepting its
//     demands while it is on;
//   - a ceasefire in it (#845): offered, taken, enforced by the referee and carried out by the resolver, ended early with notice;
//   - peace by a card (#848): refused, replaced, taken twice at once and carried out once, its land handed over by both sides, a
//     fourth card within the hour refused; the channel muted by its defender alone;
//   - the scenarios "Send me a casus belli" and "Answer my casus belli"; a real region while ca1 is off: refused, and a war as it is today.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const FS = 'http://' + (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080');
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, DAY = 86400000, HOUR = 3600000;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const R = await import('../functions/ca-resolver.js');
const G = await import('../functions/ca-gate.js');
const { regionLand } = await import('../functions/ca-bases.js');
const { STAND_IN } = await import('../tools/ca-balance.mjs');
const REG_NPCS = (await import('../functions/civic-data.json', { with: { type: 'json' } })).default.hidden.npcs;
const SCHEMA = (await import('../functions/ca-config.json', { with: { type: 'json' } })).default;
const db = DB.defaultDb(), reach = DB.frDb(), OFF = G.caPartsOf(null);
const LAND = (() => { const L = regionLand('forbidden'), out = []; for (let i = 0; i < L.length && out.length < 6; i++) if (L[i] === 1) out.push(i); return out; })();
const conf = { v: 1, vals: { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN } };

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
const hex = n => Array.from(webcrypto.getRandomValues(new Uint8Array(n)), v => v.toString(16).padStart(2, '0')).join('');
async function nation(d, u, pop = 20, { reg = 'forbidden', rec = {}, ago = 60000 } = {}) {
  const n = { reg, name: 'C ' + u.uid.slice(0, 8), pop, popAt: Date.now() - ago, founded: Date.now() - 30 * DAY, claims: [], ...rec };
  await d.doc('nations/' + u.uid).set({ v: 1, reg, name: n.name, pop, army: 1, cl: 0, updatedAt: Date.now() - ago, rev: 1, ts: new Date(Date.now() - ago), j: JSON.stringify(n) });
  return Object.assign(u, { n, rev: 1 });
}
/* the server keeps a second between a nation's saves (functions/civic.js) */
async function save(u, more = {}) {
  const wait = (u.at || 0) + 1100 - Date.now(); if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
  const n = { ...u.n, popAt: Date.now(), ...more };
  const r = await call(u, { op: 'save', sid: hex(12), rev: u.rev, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: {}, rk: [], record: { j: JSON.stringify(n), reg: n.reg, name: n.name, pop: n.pop, army: 1, cl: 0, updatedAt: Date.now() } });
  u.n = n; u.rev = r.rev; u.at = Date.now(); return r;
}
const warsOf = async (d, u) => JSON.parse((await d.doc('nations/' + u.uid).get()).get('j')).wars || {};
const send = (u, d, more = {}) => call(u, { op: 'caCasus', id: 'cb' + hex(5), d, r: 'border', m: [{ k: 'sorry' }, { k: 'pay', n: 25 }], ...more });
const cas = async id => (await reach.doc('caCasus/' + id).get()).data();
const rest = (u, path, o = {}) => fetch(`${FS}/v1/projects/${PROJECT}/databases/forbidden/documents/${path}`, { ...o, headers: { 'content-type': 'application/json', ...(u ? { authorization: 'Bearer ' + u.token } : {}) } }).then(r => r.status);
let holder = null;
const tester = async () => user({ frt: (holder = holder || (await user({ frr: 1, dc: 'x' }))).uid, frr: 1 });

test('sent, sealed and public; the war waits for its time, then the save that starts it spends it', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b);
  await reach.doc('nationx/' + b.uid).set({ j: JSON.stringify({ crz: 330 }) });
  const t0 = Date.now(), r = await send(a, b.uid), id = r.casus.id, look = u => call(u, { op: 'caCasusSee', id });
  assert.equal(r.ok, true); const c0 = await cas(id); assert.ok(c0.aw === true && c0.ws === 2.5 * HOUR / 4 && Math.abs(c0.w - t0 - 24 * HOUR / 4) < 60000, 'until the other side opens the game');
  /* its sender looks: told the other side's clock, which is kept nowhere, and nothing changes; a third nation is told nothing */
  const s0 = await look(a); assert.deepEqual([s0.z, s0.casus.w], [330, c0.w]); assert.deepEqual(await cas(id), c0); assert.equal('z' in c0, false);
  const third = await tester(); await nation(reach, third); await assert.rejects(look(third), e => e.code === 'ca_cas_stale');
  const o = await look(b), c = await cas(id); assert.deepEqual([o.casus.w, o.z, c.aw], [c.w, undefined, undefined]); assert.equal(c.x - c.w, c0.x - c0.w);
  assert.equal((await look(b)).casus.w, c.w, 'once'); assert.deepEqual((await reach.collection('caDue').where('x', '==', id).get()).docs.map(s => s.get('at')), [c.x], 'one event');
  assert.deepEqual([c.u, c.d, c.un, c.st, c.live, c.open], [a.uid, b.uid, a.n.name, 'on', true, true]); assert.deepEqual(c.m, [{ k: 'pay', n: 25 }, { k: 'sorry' }]);
  assert.ok(Math.abs(c.w - t0 - 2.5 * HOUR / 4) < 60000 && Math.abs(c.a - t0 - 14 * DAY / 4) < 60000, 'on the Reach’s clock');
  assert.equal((await db.doc('caCasus/' + id).get()).exists, false, 'in the Reach’s database alone');
  const due = (await reach.doc('caDue/' + c.due).get()).data(); assert.deepEqual([due.k, due.x, due.at, due.u], ['casus', id, c.x, a.uid]);
  assert.deepEqual((await reach.doc(`caLedger/${a.uid}/p/0`).get()).get('e').map(e => [e.k, e.x, e.v, e.r]), [['casus', b.uid, 1, id]]);
  assert.equal((await send(a, b.uid, { id })).dup, true); await assert.rejects(send(b, a.uid), e => e.code === 'ca_cas_again' && e.details.until === c.x); await assert.rejects(send(a, b.uid), e => e.code === 'ca_cas_again' && e.details.until === c.a);
  assert.equal(await rest(a, 'caCasus/' + id, { method: 'PATCH', body: JSON.stringify({ fields: { w: { integerValue: '1' } } }) }), 403, 'written by the server alone');
  /* too early: nothing of the save */
  await assert.rejects(save(a, { wars: { [b.uid]: { t: Date.now(), g: 'c' } } }), e => { assert.deepEqual([e.code, e.details.d], ['ca_war_casus', b.uid]); return true; }); assert.deepEqual(await warsOf(reach, a), {});
  await reach.doc('caCasus/' + id).update({ w: Date.now() - 1000 }); const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c' } } });
  const w = await cas(id); assert.deepEqual([w.st, w.live, w.open, w.wt, w.wb], ['war', false, true, t, a.uid]); assert.equal((await reach.doc(`caForces/${a.uid}/dec/${b.uid}`).get()).get('w'), t);
  await save(a, { wars: { [b.uid]: { t, g: 'b' } } });
});

test('a protected nation is sent none, and a war on it is refused in the same words', async () => {
  const [a, b, c] = [await tester(), await tester(), await tester()]; await nation(reach, a, 61); await nation(reach, b, 20); await nation(reach, c, 5);
  await assert.rejects(send(a, b.uid), e => e.code === 'ca_war_small' && /is too small to attack/.test(e.message)); await assert.rejects(send(a, c.uid), e => e.code === 'ca_war_new');
  await assert.rejects(save(a, { wars: { [b.uid]: { t: Date.now(), g: 'c' } } }), e => e.code === 'ca_war_small');
});

test('one that ends without a war costs its sender’s reputation; the other side may send its own at once, the sender not until its day', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b);
  const { casus: c } = await send(a, b.uid);
  const r = await R.resolveRegion(reach, 'forbidden', { now: c.x + 5, parts: OFF, conf, by: 'test' }); const e = r.ev.find(x => x.x === c.id || (x.r && x.r.st)); assert.ok(e && e.ok, JSON.stringify(r.ev));
  const d = await cas(c.id); assert.deepEqual([d.st, d.live, d.open], ['idle', false, true]);
  const bl = (await reach.doc('caPublic/' + a.uid).get()).get('bl'); assert.equal(bl, c.x + 30 * DAY / 4); assert.equal((await reach.doc('caPublic/' + b.uid).get()).exists, false);
  await assert.rejects(send(a, b.uid), e => e.code === 'ca_cas_again' && e.details.until === c.a); const { casus: o } = await send(b, a.uid); assert.deepEqual([o.u, o.st], [b.uid, 'on']);
  await R.resolveRegion(reach, 'forbidden', { now: c.a + 5, parts: OFF, conf, by: 'test' }); assert.equal((await cas(c.id)).open, false);
});

const answer = (u, id, a, more = {}) => call(u, { op: 'caCasusAns', id, a, cv: 0, ...more });
const deal = async id => (await reach.doc('land/' + id).get()).data();
test('given in to: the reparations and the land go through one land deal, and it is won without a shot', async () => {
  const [a, b, x] = [await tester(), await tester(), await tester()], stock = { food: 800, timber: 100, iron: 0, oil: 0, goods: 40 }; await nation(reach, a); await nation(reach, b, 20, { rec: { stock, stockAt: Date.now() } }); await nation(reach, x);
  const { casus: { id, a: until } } = await send(a, b.uid, { m: [{ k: 'hex', c: [LAND[0], LAND[1]] }, { k: 'pay', n: 25 }] }), key = `${b.uid}_${id.toLowerCase()}g`;
  await assert.rejects(answer(a, id, 'give'), e => e.code === 'ca_cas_bad'); await assert.rejects(answer(x, id, 'give'), e => e.code === 'ca_cas_bad'); await assert.rejects(answer(b, id, 'give'), e => e.code === 'ca_cas_unpaid'); assert.equal((await cas(id)).st, 'on');
  const r = { food: 200, timber: 25, goods: 10 }; await save(b, { stock: { food: 600, timber: 75, iron: 0, oil: 0, goods: 30 }, stockAt: Date.now(), lne: [{ id: key, r, t: Date.now() }] });
  const g = await answer(b, id, 'give'); assert.deepEqual([g.casus.st, g.casus.g.l, g.casus.g.pay], ['gave', key, r]); assert.equal((await answer(b, id, 'give')).dup, true);
  let D = await deal(key); assert.deepEqual([D.st, D.a, D.b, D.ga, D.pa, D.cas, D.reg], ['agreed', b.uid, a.uid, [LAND[0], LAND[1]], r, id, 'forbidden']);
  /* its deal is nobody's to answer, withdraw or call off but by handing the land over */
  await assert.rejects(call(a, { op: 'ldFail', id: key, why: 'lost' }), e => e.code === 'ld_wait'); await assert.rejects(call(b, { op: 'ldCede', id: key }), e => e.code === 'ld_unceded');
  const t = Date.now(); await save(b, { bx: [LAND[0], LAND[1]].map((c, k) => ({ c, t: t + k, to: a.uid, fr: b.uid })) }); assert.equal((await call(b, { op: 'ldCede', id: key })).done, true);
  D = await deal(key); const c = await cas(id); assert.deepEqual([D.st, c.st, c.hon, c.g.ok > 0], ['done', 'gave', true, true]); assert.equal((await reach.doc('caPublic/' + a.uid).get()).get('wn'), 1); assert.equal((await reach.doc('caDue/' + c.due).get()).get('at'), until);
  for (const [u, o, v] of [[a, b, 2], [b, a, 3]]) { const e = (await reach.doc(`caLedger/${u.uid}/p/0`).get()).get('e').at(-1); assert.deepEqual([e.k, e.x, e.v, e.r], ['casus', o.uid.slice(0, 40), v, id]); }
  /* both hold still */
  for (const [u, o] of [[a, b], [b, a]]) { await assert.rejects(send(u, o.uid), e => e.code === 'ca_cas_settled' && e.details.until === until); await assert.rejects(save(u, { wars: { [o.uid]: { t: Date.now(), g: 'c' } } }), e => e.code === 'ca_war_casus'); }
  await R.resolveRegion(reach, 'forbidden', { now: until + 5, parts: OFF, conf, by: 'test' }); const z = await cas(id); assert.deepEqual([z.st, z.live, z.open], ['gave', false, false]); assert.equal((await reach.doc('caPublic/' + a.uid).get()).get('bl'), undefined, 'nobody blamed');
});

test('a counter-offer: made once, taken by its sender alone', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b);
  const { casus: { id } } = await send(a, b.uid, { m: [{ k: 'hex', c: [LAND[2], LAND[3]] }, { k: 'tribute', n: 14 }] }), key = `${b.uid}_${id.toLowerCase()}o`, m = [{ k: 'hex', c: [LAND[3]] }, { k: 'tribute', n: 7 }];
  await assert.rejects(answer(a, id, 'take'), e => e.code === 'ca_cas_none'); await assert.rejects(answer(b, id, 'offer', { m: [{ k: 'tribute', n: 30 }] }), e => e.code === 'ca_cas_less'); assert.deepEqual((await answer(b, id, 'offer', { m })).casus.o.m, m);
  await assert.rejects(answer(b, id, 'offer', { m: [{ k: 'sorry' }] }), e => e.code === 'ca_cas_offered'); await assert.rejects(answer(b, id, 'take'), e => e.code === 'ca_cas_bad');
  for (const q of [{ op: 'ldAnswer', id: key, a: 'yes', yes: true }, { op: 'ldAnswer', id: key, a: 'no' }]) await assert.rejects(call(a, q), e => e.code === 'ld_casus', JSON.stringify(q)); await assert.rejects(call(b, { op: 'ldWithdraw', id: key }), e => e.code === 'ld_casus');
  const t0 = Date.now(), r = await answer(a, id, 'take'); assert.deepEqual([r.casus.st, r.casus.g.o, r.casus.g.l], ['gave', true, key]); assert.ok(Math.abs(r.casus.g.te - t0 - 7 * DAY / 4) < 60000, 'the tribute on the Reach’s clock'); assert.equal((await deal(key)).st, 'agreed');
  /* its giver no longer holds the hex: the casus belli stands again, and is not answered twice */
  assert.equal((await call(b, { op: 'ldFail', id: key, why: 'lost' })).st, 'void'); const c = await cas(id); assert.deepEqual([c.st, c.g, c.live, c.brk > 0], ['on', undefined, true, true]); await assert.rejects(answer(b, id, 'give'), e => e.code === 'ca_cas_broke');
});

const warDoc = async (a, b) => (await reach.doc('caWars/' + [a.uid, b.uid].sort().join('~')).get()).data();
/* a war of two nations, begun with a's casus belli */
async function atWar(a, b, m) {
  const { casus: { id } } = await send(a, b.uid, m ? { m } : {}); await reach.doc('caCasus/' + id).update({ w: Date.now() - 1000 });
  const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c' } } }); return { id, t };
}
test('a war begun is kept with its goal; its time up, the server makes the peace, sealed for both, and a truce holds', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); const { id, t } = await atWar(a, b, [{ k: 'hex', c: [LAND[0]] }, { k: 'sorry' }]);
  const W = await warDoc(a, b); assert.deepEqual([W.a, W.d, W.c, W.st, W.at, W.hex, W.hn, W.sc, W.xw, W.live, W.open], [a.uid, b.uid, id, 'war', t, [LAND[0]], 0, 0, 'idle', true, true]); assert.equal(W.x, t + 7 * DAY / 4, 'on the Reach’s clock');
  assert.equal(await rest(b, 'caWars/' + W.p), 200); for (const u of [a, b]) assert.equal(await rest(u, 'caWars/' + W.p, { method: 'PATCH', body: JSON.stringify({ fields: { sc: { integerValue: '100' } } }) }), 403, 'written by the server alone');
  assert.deepEqual((await reach.collection('caDue').where('k', '==', 'war').where('u', '==', a.uid).get()).docs.map(s => s.get('at')), [W.x], 'one event');
  /* no battle in a week: it begins a week earlier than it did */
  const back = W.x - Date.now() + 2000, at = t - back; await reach.doc('nations/' + a.uid).update({ j: JSON.stringify({ ...a.n, founded: a.n.founded - back, wars: { [b.uid]: { t: at, g: 'c' } } }) }); a.n = { ...a.n, founded: a.n.founded - back, wars: { [b.uid]: { t: at, g: 'c' } } };
  await reach.doc('caWars/' + W.p).update({ at, lb: at, x: W.x - back }); await reach.doc('caDue/' + W.due).update({ at: W.x - back });
  const r = await R.resolveRegion(reach, 'forbidden', { parts: OFF, conf, by: 'test' }); assert.ok(r.ev.some(e => e.ok && e.r && e.r.w === 'idle'), JSON.stringify(r.ev));
  const P = await warDoc(a, b); assert.deepEqual([P.st, P.pc, P.tu, P.live], ['peace', { t: W.x - back, w: 'idle' }, W.x - back + 30 * DAY / 4, true]);
  for (const [u, o] of [[a, b], [b, a]]) { const e = (await reach.doc(`caLedger/${u.uid}/p/0`).get()).get('e').at(-1); assert.deepEqual([e.k, e.x, e.v, e.r], ['war', o.uid.slice(0, 40), 3, id]); }
  /* neither can begin the next: not with a casus belli, and not with a save; the record may still say war */
  for (const [u, o] of [[a, b], [b, a]]) await assert.rejects(send(u, o.uid), e => e.code === 'ca_cas_truce' && e.details.until === P.tu, 'a truce');
  await assert.rejects(save(b, { wars: { [a.uid]: { t: Date.now(), g: 'c' } } }), e => /^ca_(cas_truce|war_casus)$/.test(e.code)); assert.deepEqual(await warsOf(reach, b), {});
  await save(a, { peace: { [b.uid]: P.pc.t } });
});

test('its demands accepted while the war is on: over at once, by the defender’s word alone', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); const { id } = await atWar(a, b, [{ k: 'tribute', n: 14 }, { k: 'sorry' }]);
  await assert.rejects(answer(a, id, 'give'), e => e.code === 'ca_cas_bad'); await assert.rejects(answer(b, id, 'offer', { m: [{ k: 'sorry' }] }), e => /^ca_cas_/.test(e.code));
  const t0 = Date.now(), r = await answer(b, id, 'give'); assert.deepEqual([r.casus.st, r.casus.g.war, r.casus.hon, r.casus.g.h], ['gave', true, undefined, undefined]); assert.ok(Math.abs(r.casus.a - t0 - 30 * DAY / 4) < 60000, 'both held for the truce');
  const W = await warDoc(a, b); assert.deepEqual([W.st, W.pc.w, W.live], ['peace', 'give', true]); assert.equal((await reach.doc('caPublic/' + a.uid).get()).get('wn'), undefined, 'no honour for a war'); assert.equal((await answer(b, id, 'give')).dup, true);
  for (const u of [a, b]) assert.ok((await reach.doc(`caLedger/${u.uid}/p/0`).get()).get('e').some(e => e.k === 'war' && e.v === 2 && e.r === id));
});

/* what the ceasefire's test sets, put back once the file is done: the computer nations' below need it too */
let put = null; after(() => put && put());

test('a ceasefire: offered and taken, no attack or siege while it holds, sieges moved, ended early with notice', async () => {
  /* its two numbers have no default: set as the portal would, in every instance's copy within half a minute. Asked for every five
     seconds: a nation has eight acts at once, then one every fifteen seconds (functions/civic.js, pace ccf) */
  const CFG = await import('../functions/ca-config.js'), srv = db.doc(CFG.CFG_SRV), c0 = (await CFG.caCfgLoad()); await srv.update({ over: { ...c0.over, 'cease.max': 5, 'cease.offer': 20 } }); put = () => srv.update({ over: { ...c0.over } });
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); await atWar(a, b, [{ k: 'hex', c: [LAND[0]] }]); const say = (u, o, act, more = {}) => call(u, { op: 'caCease', d: o.uid, a: act, ...more });
  let r; for (let i = 0; i < 8 && !r; i++) r = await say(a, b, 'offer', { n: 2 }).catch(async e => { assert.equal(e.code, 'ca_cf_unset', e.message); await new Promise(ok => setTimeout(ok, 5000)); }); assert.ok(r, 'its numbers never arrived'); const { co } = r.war; assert.deepEqual([co.u, co.n, co.x - co.at], [a.uid, 2, 20 * HOUR / 4]);
  await reach.doc('sieges/cf1').set({ reg: 'forbidden', a: b.uid, d: a.uid, c: LAND[1], t: Date.now() - HOUR, st: 'on' }); const x0 = (await warDoc(a, b)).x;
  await assert.rejects(say(a, b, 'take', { t: co.at }), e => e.code === 'ca_cf_none'); const t0 = Date.now(), k = await say(b, a, 'take', { t: co.at }), len = 2 * DAY / 4; assert.ok(Math.abs(k.war.cf.at - t0) < 30000 && k.war.cf.x - k.war.cf.at === len); assert.equal(k.war.x, x0 + len); assert.equal((await say(b, a, 'take', { t: co.at })).dup, true);
  assert.equal((await reach.collection('caDue').where('k', '==', 'halt').where('u', '==', a.uid).get()).size, 0, 'carried out at once'); assert.equal((await reach.doc('sieges/cf1').get()).get('pz'), len);
  for (const u of [a, b]) assert.ok((await reach.doc(`caLedger/${u.uid}/p/0`).get()).get('e').some(e => e.k === 'cease' && e.v === 1));
  /* the referee, asked directly */
  const ref = (u, q) => post(FN + 'referee', { data: q }, { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }).then(x => x.json()).then(x => x.result || x.error); const no = await ref(a, { op: 'battle', d: b.uid, c: LAND[0], p: 0.5 }); assert.deepEqual([no.ok, no.why], [false, 'cease'], JSON.stringify(no)); assert.ok(Math.abs(Date.now() + no.next - k.war.cf.x) < 30000, 'how long it still holds, in ms: ' + no.next);
  const e0 = Date.now(), e = await say(a, b, 'end'); assert.ok(Math.abs(e.war.cf.x - e0 - 3 * HOUR) < 30000); assert.deepEqual([e.war.cf.nb, e.war.cf.x0], [a.uid, k.war.cf.x]); assert.equal(e.war.x, x0 + e.war.cf.x - e.war.cf.at); assert.equal((await reach.doc('sieges/cf1').get()).get('pz'), e.war.cf.x - e.war.cf.at);
  for (const [u, v] of [[a, 2], [b, 3]]) assert.equal((await reach.doc(`caLedger/${u.uid}/p/0`).get()).get('e').at(-1).v, v); await assert.rejects(say(b, a, 'end'), x => x.code === 'ca_cf_ending');
  /* over: the war goes on */
  await reach.doc('caWars/' + e.war.p).update({ 'cf.x': Date.now() - 1000 }); assert.notEqual((await ref(a, { op: 'battle', d: b.uid, c: LAND[0], p: 0.5 })).why, 'cease'); await reach.doc('sieges/cf1').delete();
});

test('peace by a card: refused, replaced, taken twice at once and carried out once, with land from both sides; the channel muted', async () => {
  const [a, b] = [await tester(), await tester()]; await nation(reach, a); await nation(reach, b); const { id } = await atWar(a, b, [{ k: 'hex', c: [LAND[0]] }]), say = (u, o, act, more = {}) => call(u, { op: 'caPeace', d: o.uid, a: act, ...more }), acts = u => reach.doc(`caLedger/${u.uid}/p/0`).get().then(s => (s.get('e') || []).filter(e => e.k === 'war'));
  /* refused, and nothing else changed */
  const o1 = (await say(b, a, 'offer')).war.po; assert.deepEqual([o1.u, o1.g, o1.k], [b.uid, undefined, undefined]); await assert.rejects(say(b, a, 'take', { t: o1.at }), e => e.code === 'ca_pc_none', 'its own'); const no = await say(a, b, 'off', { t: o1.at }); assert.deepEqual([no.war.po, no.war.pr.u, no.war.st], [undefined, a.uid, 'war']); assert.equal((await say(a, b, 'off', { t: o1.at })).dup, true);
  /* the demands were its sender's first card: two offers more, and a fourth within the hour waits */
  await say(a, b, 'offer', { k: [LAND[3]], cv: 1 }); const o2 = (await say(a, b, 'offer', { g: [LAND[1]], k: [LAND[2]], cv: 1 })).war.po; assert.deepEqual([o2.g, o2.k, o2.x - o2.at], [[LAND[1]], [LAND[2]], 24 * HOUR / 4]); await assert.rejects(say(a, b, 'offer', { g: [LAND[1]], cv: 1 }), e => e.code === 'ca_pc_many' && e.details.until > Date.now());
  const two = await Promise.all([say(b, a, 'take', { t: o2.at }), say(b, a, 'take', { t: o2.at })]); assert.equal(two.filter(r => r.dup).length, 1, 'one of the two did it'); const W = await warDoc(a, b), key = `${a.uid}_${id.toLowerCase()}p`; assert.deepEqual([W.st, W.pc.w, W.pc.by, W.pc.ok, W.pc.l, W.pc.g, W.pc.k], ['peace', 'terms', a.uid, b.uid, key, [LAND[1]], [LAND[2]]]);
  for (const u of [a, b]) assert.deepEqual((await acts(u)).map(e => [e.v, e.r]), [[5, id]], 'sealed once'); await assert.rejects(say(a, b, 'offer'), e => e.code === 'ca_pc_war');
  /* its land: both hand theirs over, and then it is noted on the peace */
  const D = await deal(key); assert.deepEqual([D.st, D.a, D.b, D.ga, D.gb, D.pw, D.reg], ['agreed', a.uid, b.uid, [LAND[1]], [LAND[2]], W.p, 'forbidden']); await assert.rejects(call(a, { op: 'ldCede', id: key }), e => e.code === 'ld_unceded');
  for (const [u, o, c, done] of [[a, b, LAND[1], false], [b, a, LAND[2], true]]) { await save(u, { bx: [{ c, t: Date.now(), to: o.uid, fr: u.uid }] }); assert.equal((await call(u, { op: 'ldCede', id: key })).done, done); assert.equal((await warDoc(a, b)).pc.lk > 0, done); }
  /* the channel: each side has a line of every offer; only the side that was attacked can mute it, on its own copy */
  const L = async u => (await reach.collection(`caForces/${u.uid}/chl`).where('c', '==', id).get()).docs.map(s => s.data()).sort((x, y) => x.at - y.at).map(l => l.k).filter(k => /^pc/.test(k)); for (const u of [a, b]) assert.deepEqual(await L(u), ['pco', 'pcr', 'pco', 'pco']);
  await assert.rejects(call(a, { op: 'caChanMute', c: id, on: true }), e => e.code === 'ca_mute_side'); assert.deepEqual(await call(b, { op: 'caChanMute', c: id, on: true }), { ok: true, c: id, on: true }); assert.deepEqual([(await reach.doc(`caForces/${b.uid}/chn/${id}`).get()).get('mu'), (await reach.doc(`caForces/${a.uid}/chn/${id}`).get()).get('mu')], [true, undefined]);
});

test('to a computer nation of the Reach, and one from it: the scenarios', async () => {
  const [a] = [await tester()], [x, y] = REG_NPCS; await nation(reach, a);
  const r = await send(a, x.id, { m: [{ k: 'tribute', n: 7 }] }); assert.deepEqual([r.casus.npc, r.casus.dn], [true, x.name]);
  const s = await call(a, { op: 'frScenario', s: 'casus', npc: y.id }); assert.deepEqual([s.ok, s.name], [true, y.name]);
  const c = await cas(s.id); assert.deepEqual([c.u, c.d, c.st, c.w, c.aw], [y.id, a.uid, 'on', s.w, true]); assert.equal((await call(a, { op: 'frScenario', s: 'casus', npc: y.id })).again, true);
  /* it answers one with an apology; and it takes whatever it is offered itself */
  const n = await call(a, { op: 'frScenario', s: 'casusans', npc: x.id }); assert.deepEqual([n.ok, n.gave], [true, false]); assert.deepEqual((await cas(r.casus.id)).o.m, [{ k: 'sorry' }]); assert.equal((await answer(a, r.casus.id, 'take')).casus.st, 'gave');
  await assert.rejects(call(a, { op: 'frScenario', s: 'casusans', npc: x.id }), e => e.code === 'fr_scen_casus'); const o = await answer(a, s.id, 'offer', { m: [{ k: 'tribute', n: 7 }] }); assert.deepEqual([o.casus.st, o.casus.g.o, o.casus.hon, o.casus.aw], ['gave', true, undefined, undefined]);
  /* while the tester was away: no time to answer, and the war has begun, as a grant their game takes (#841) */
  const z = REG_NPCS[2], q = await call(a, { op: 'frScenario', s: 'casuswar', npc: z.id }), w = await cas(q.id); assert.deepEqual([w.u, w.d, w.st, w.nw, w.w, w.wb, w.live], [z.id, a.uid, 'war', true, w.at, z.id, false]);
  const G = (await reach.doc('frGrant/' + a.uid).get()).data(); assert.ok(JSON.stringify(G).includes(z.id), JSON.stringify(G)); await assert.rejects(call(a, { op: 'frScenario', s: 'casuswar', npc: z.id }), e => e.code === 'fr_scen_war');
  /* in a war the server keeps it offers a ceasefire, and takes every one it is offered (#845) */
  await assert.rejects(call(a, { op: 'frScenario', s: 'cease', npc: x.id }), e => e.code === 'fr_scen_cease', 'no war with that one'); await save(a, { wars: { [z.id]: { t: w.at, by: 1 } } }); const f = await call(a, { op: 'frScenario', s: 'cease', npc: z.id }); assert.deepEqual([f.ok, f.n, f.name], [true, 2, z.name]);
  const cz = await call(a, { op: 'caCease', d: z.id, a: 'offer', n: 1 }); assert.deepEqual([cz.war.cf.by, cz.war.cf.ok, cz.war.cf.n], [a.uid, z.id, 1]);
  /* and peace, which the tester accepts (#848) */
  assert.equal((await call(a, { op: 'frScenario', s: 'peace', npc: z.id })).ok, true); const pz = (await warDoc(a, { uid: z.id })).po, tz = await call(a, { op: 'caPeace', d: z.id, a: 'take', t: pz.at }); assert.deepEqual([pz.u, tz.war.st, tz.war.pc.by, tz.war.pc.ok], [z.id, 'peace', z.id, a.uid]); await assert.rejects(call(a, { op: 'frScenario', s: 'peace', npc: z.id }), e => e.code === 'fr_scen_peace');
  /* and one the tester sends as if nobody had played the computer nation */
  const v = await send(a, REG_NPCS[3].id, { m: [{ k: 'sorry' }], nw: true }); assert.deepEqual([v.casus.nw, v.casus.w], [true, v.casus.at]);
});

test('a real region while ca1 is off: refused, and a war as it is today', async () => {
  const [a, b] = [await user({ dc: 'ca' }), await user({ dc: 'cb' })]; await nation(db, a, 20, { reg: 'meridian' }); await nation(db, b, 20, { reg: 'meridian' });
  await assert.rejects(send(a, b.uid), e => e.code === 'ca_off'); await assert.rejects(answer(a, 'cbRealRegio1', 'give'), e => e.code === 'ca_off');
  const t = Date.now(); await save(a, { wars: { [b.uid]: { t, g: 'c' } } }); assert.deepEqual(await warsOf(db, a), { [b.uid]: { t, g: 'c' } });
  await assert.rejects(call(a, { op: 'caCease', d: b.uid, a: 'offer', n: 1 }), e => e.code === 'ca_off'); assert.equal((await db.collection('caCasus').limit(1).get()).size, 0);
});
