// Regional symbols on the server (functions/region-symbols.js), against the emulators: suggestions, the Delegate's call for
// them, the ballot of two to four, one vote each that can be changed, the count with its ties, the 60 days, the thing and
// the colours another region has, the Vice-Delegate, a moderator's hush, the clock and a closed account.
//   npm run test:symbols
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { SYM } from '../functions/region-symbols-core.js';
import { symForget } from '../functions/region-symbols.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), DAY = 86400000, REG = 'meridian', OTHER = 'frostmarch';

async function sign(method, data) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken };
}
/* a nation with a seat: registered, founded nine days ago */
async function player(name, { reg = REG, old = true } = {}) {
  const email = `sy-${crypto.randomUUID()}@example.test`, password = 'test-only-password';
  await auth.createUser({ email, password, emailVerified: true });
  const p = await sign('signInWithPassword', { email, password });
  const j = { reg, name, ruler: 'Ruler of ' + name, seed: name.toLowerCase(), pop: 10, s: { civil: 50, econ: 50, pol: 50 }, founded: Date.now() - (old ? 9 : 0) * DAY, last: Date.now(), asm: { r: reg, e: [], s: [], v: [] } };
  await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify(j), reg, name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  if (old) { const s = await db.doc('nations/' + p.uid).get(); await db.doc('accountIdentity/' + p.uid).set({ nationAt: Date.now() - 9 * DAY, nationGeneration: s.createTime.toMillis(), kind: 'registered', linkedAt: Date.now() - 9 * DAY }, { merge: true }); }
  return { ...p, name };
}
async function civic(p, data, tries = 12) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) { const e = Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status }); if (e.code === 'paced' && tries > 0) { await new Promise(z => setTimeout(z, 1100)); return civic(p, data, tries - 1); } throw e; }
  return b.result;
}
const rejects = (p, code) => assert.rejects(p, e => { assert.equal(e.code || e.status, code, e.message); return true; });
const doc = async p => (await db.doc(p).get()).data();
const chat = async k => (await db.collection(`rchat/${REG}/chat`).get()).docs.filter(d => d.id.startsWith('sym-') && d.id.endsWith('-' + k)).map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.t - b.t);
/* the open vote's close moved into the past, as if its three days were over */
async function over(reg = REG) { const r = db.doc('regionSymbols/' + reg), d = (await r.get()).data(), t = Date.now() - 1000; await r.set({ ...d, v: { ...d.v, t1: t }, end: t }); }
/* and the wait before the next vote */
async function ready(reg = REG) { const r = db.doc('regionSymbols/' + reg); await r.update({ ag: 0 }); const i = db.doc('regionIdentity/' + reg), s = (await i.get()).get('sy'); if (s) await i.update({ 'sy.un': Date.now() - 1 }); }

/* the server keeps a region's view for a minute, until the region's own document changes */
const reread = (reg = REG) => db.doc('assemblyRegions/' + reg).set({ touched: Date.now() }, { merge: true });

let del, vice, ann, ben, cas, young, away;
test('a region’s first vote: suggestions, the call, the ballot, the votes and the lemon', async () => {
  /* the computer nations endorse too, so the Delegate is whoever the Assembly says it is */
  const five = await Promise.all(['Torrevela', 'Verasca', 'Vantessa', 'Zefarine', 'Tirandel'].map(n => player(n)));
  young = await player('Newcome', { old: false }); away = await player('Elsewhere', { reg: OTHER });
  const D = (await civic(five[0], { op: 'symState' })).D;
  del = five.find(p => p.uid === D.id); [vice, ann, ben, cas] = five.filter(p => p !== del);
  assert.equal(D.nm, del.name);
  await civic(del, { op: 'cabinet', post: 'v', target: vice.uid });
  await reread();

  const st = await civic(ann, { op: 'symState' });
  assert.equal(st.D && st.D.id, del.uid, 'the Delegate, as the Assembly has it'); assert.equal(st.seat, true); assert.equal(st.run, false); assert.equal(st.v, null); assert.deepEqual(st.sg, []);
  assert.equal(st.m, 5, 'five members have a seat; the newcomer has none yet');
  assert.equal((await civic(del, { op: 'symState' })).run, true);
  assert.equal((await civic(vice, { op: 'symState' })).run, false, 'the Delegate is here, so its Vice-Delegate does not stand in');

  await rejects(civic(young, { op: 'symSuggest', th: 'owl', co: ['purple', 'white'] }), 'seat_required');
  await rejects(civic(ann, { op: 'symSuggest', th: 'dragon', co: ['blue', 'gold'] }), 'INVALID_ARGUMENT');
  await rejects(civic(ann, { op: 'symSuggest', th: 'lemon', co: ['gold', 'primrose'] }), 'INVALID_ARGUMENT');
  await rejects(civic(ann, { op: 'symSuggest', th: 'lemon', co: ['blue', 'gold', 'gold'] }), 'INVALID_ARGUMENT');
  await rejects(civic(ann, { op: 'symCall' }), 'delegate_required');
  await rejects(civic(ann, { op: 'symOpen', pk: [] }), 'delegate_required');

  await civic(del, { op: 'symCall' });
  await rejects(civic(del, { op: 'symCall' }), 'call_cooldown');
  const call = await chat('c'); assert.equal(call.length, 1); assert.equal(call[0].sys, 'sym'); assert.equal(call[0].sy.kd, 'call'); assert.ok(call[0].x.startsWith(del.name + ', the Delegate, asks for regional symbols'), call[0].x); assert.equal(call[0].a, 'assembly');

  await civic(ann, { op: 'symSuggest', th: 'owl', co: ['purple', 'white', 'sage'] });
  const s1 = await civic(ann, { op: 'symSuggest', th: 'lemon', co: ['blue', 'gold', 'white'] });
  assert.deepEqual(s1.sg.map(x => x.th), ['lemon'], 'a member has one suggestion: a new one takes its place');
  await rejects(civic(ben, { op: 'symSuggest', th: 'lemon', co: ['blue', 'white', 'gold'] }), 'twice');
  await civic(ben, { op: 'symSuggest', th: 'swordfish', co: ['sky', 'navy', 'white'] });
  await rejects(civic(del, { op: 'symOpen', pk: [{ u: ann.uid, th: 'lemon' }] }), 'INVALID_ARGUMENT');
  await civic(cas, { op: 'symSuggest', th: 'olive', co: ['white', 'pine', 'sage'] });
  for (const [th, co] of [['amphora', ['amber', 'black', 'sand']], ['anchor', ['navy', 'gold']], ['bell', ['crimson', 'gold']], ['crab', ['teal', 'white', 'coral']]]) await civic(del, { op: 'symSuggest', th, co });
  await rejects(civic(del, { op: 'symSuggest', th: 'drum', co: ['black', 'gold'] }), 'limit');
  assert.equal((await civic(del, { op: 'symDrop', th: 'crab' })).sg.length, 6);
  await rejects(civic(del, { op: 'symOpen', pk: [{ u: ann.uid, th: 'lemon' }, { u: ben.uid, th: 'swordfish' }], q: 'Vote at www.example.com' }), 'filter');

  const pk = [{ u: ann.uid, th: 'lemon' }, { u: ben.uid, th: 'swordfish' }, { u: cas.uid, th: 'olive' }, { u: del.uid, th: 'amphora' }];
  const o = await civic(del, { op: 'symOpen', pk, q: '  Four good ideas\nand only one flag. ' });
  assert.equal(o.v.o.length, 4); assert.equal(o.v.q, 'Four good ideas and only one flag.'); assert.equal(o.v.t1 - o.v.t0, SYM.vote); assert.equal(o.v.o[1].nm, ben.name);
  await rejects(civic(del, { op: 'symOpen', pk }), 'voting');
  await rejects(civic(ann, { op: 'symSuggest', th: 'owl', co: ['purple', 'white'] }), 'voting');
  assert.equal((await doc('regionIdentity/' + REG)).sv.id, o.v.id, 'a page knows a vote is open without asking');
  const op = await chat('o'); assert.equal(op.length, 1); assert.match(op[0].x, /The lemon, the swordfish, the olive branch and the amphora\. Vote on the Assembly page until /); assert.equal(op[0].sy.kd, 'open'); assert.equal(op[0].sy.o.length, 4); assert.ok(op[0].x.length <= 300);

  await rejects(civic(young, { op: 'symVote', id: o.v.id, v: 0 }), 'seat_required');
  await rejects(civic(ann, { op: 'symVote', id: 'nope', v: 0 }), 'vote_closed');
  await rejects(civic(ann, { op: 'symVote', id: o.v.id, v: 4 }), 'INVALID_ARGUMENT');
  await civic(ann, { op: 'symVote', id: o.v.id, v: 2 });
  const w = await civic(ann, { op: 'symVote', id: o.v.id, v: 0 });
  assert.deepEqual([w.v.n, w.v.nn, w.v.k, w.v.mine], [[1, 0, 0, 0], 0, 1, 0], 'changed until the close, counted once');
  await civic(ben, { op: 'symVote', id: o.v.id, v: 1 });
  await civic(cas, { op: 'symVote', id: o.v.id, v: -1 });
  const seen = await civic(del, { op: 'symVote', id: o.v.id, v: 0 });
  assert.equal(JSON.stringify(seen).includes('"vo"'), false, 'who voted for what stays with the server');

  await over();
  const r = await civic(vice, { op: 'symState' });
  assert.equal(r.v, null); assert.equal(r.sy.th, 'lemon'); assert.deepEqual(r.sy.co, ['blue', 'gold', 'white']); assert.equal(r.sy.nm, ann.name);
  assert.deepEqual([r.last.w, r.last.n, r.last.nn, r.last.k, r.last.m], [0, [2, 1, 0, 0], 1, 4, 5]);
  const id = await doc('regionIdentity/' + REG); assert.equal(id.sv, undefined); assert.equal(id.sy.un - id.sy.t, SYM.hold);
  const res = await chat('r'); assert.equal(res.length, 1); assert.deepEqual([res[0].sy.kd, res[0].sy.w, res[0].sy.k, res[0].sy.m], ['res', 0, 4, 5]); assert.equal(res[0].x, `The region has chosen: the lemon wins. Blue, gold and white fly over ${res[0].x.match(/fly over (.*) from today/)[1]} from today, with the lemon in the middle. 4 of 5 voted.`);
  assert.deepEqual(r.sg, [], 'the round starts afresh');
  await rejects(civic(ann, { op: 'symSuggest', th: 'owl', co: ['purple', 'white'] }), 'held');
});

test('no two regions have the same thing or the same colours', async () => {
  await rejects(civic(away, { op: 'symSuggest', th: 'lemon', co: ['purple', 'white'] }), 'taken');
  await rejects(civic(away, { op: 'symSuggest', th: 'owl', co: ['gold', 'white', 'blue'] }), 'INVALID_ARGUMENT');
  await rejects(civic(away, { op: 'symSuggest', th: 'owl', co: ['blue', 'white', 'gold'] }), 'taken');
  const s = await civic(away, { op: 'symSuggest', th: 'owl', co: ['purple', 'white', 'sage'] });
  assert.deepEqual(s.tk, { [REG]: { th: 'lemon', co: ['blue', 'gold', 'white'] } });
});

test('after 60 days again, with the symbols it has on the ballot; a tie goes to the Delegate; kept is kept', async () => {
  await ready();
  await civic(ann, { op: 'symSuggest', th: 'fox', co: ['pine', 'white'] }); await civic(ben, { op: 'symSuggest', th: 'swan', co: ['navy', 'white'] });
  await civic(del, { op: 'symSuggest', th: 'lemon', co: ['blue', 'gold', 'white'] });
  await rejects(civic(del, { op: 'symOpen', pk: [{ u: del.uid, th: 'lemon' }, { u: ben.uid, th: 'swan' }] }), 'same_set');
  const o = await civic(del, { op: 'symOpen', pk: [{ u: ann.uid, th: 'fox' }, { u: ben.uid, th: 'swan' }] });
  await civic(ann, { op: 'symVote', id: o.v.id, v: 0 }); await civic(del, { op: 'symVote', id: o.v.id, v: -1 });
  await over();
  const r = await civic(del, { op: 'symState' });
  assert.equal(r.last.w, -1); assert.equal(r.last.tie, 1); assert.equal(r.last.had.th, 'lemon'); assert.equal(r.sy.th, 'lemon'); assert.ok(r.ag > Date.now() + 59 * DAY, 'kept for another 60 days');
  assert.match((await chat('r')).at(-1).x, /^The region has chosen: the lemon stays\. 2 of 5 voted\.$/);
});

test('a suggestion taken by another region while the vote ran cannot win; nobody voting changes nothing; the clock closes a vote', async () => {
  await ready();
  await civic(ann, { op: 'symSuggest', th: 'fox', co: ['pine', 'white'] }); await civic(ben, { op: 'symSuggest', th: 'swan', co: ['navy', 'white'] });
  let o = await civic(del, { op: 'symOpen', pk: [{ u: ann.uid, th: 'fox' }, { u: ben.uid, th: 'swan' }] });
  for (const [p, v] of [[ann, 0], [cas, 0], [ben, 1]]) await civic(p, { op: 'symVote', id: o.v.id, v });
  await db.doc('regionSymbols/_all').set({ r: { [OTHER]: { th: 'fox', co: ['red', 'white'] } } }, { merge: true });
  await over();
  const r = await civic(ann, { op: 'symState' });
  assert.equal(r.sy.th, 'swan', 'the next best'); assert.deepEqual(r.last.n, [2, 1]);
  assert.equal((await doc('regionSymbols/_all')).r[REG].th, 'swan', 'and the lemon is free again');
  await civic(away, { op: 'symSuggest', th: 'lemon', co: ['purple', 'white'] });

  await ready();
  await civic(ann, { op: 'symSuggest', th: 'bee', co: ['gold', 'black'] }); await civic(ben, { op: 'symSuggest', th: 'crab', co: ['teal', 'white', 'coral'] });
  o = await civic(del, { op: 'symOpen', pk: [{ u: ann.uid, th: 'bee' }, { u: ben.uid, th: 'crab' }], q: 'No link here' });
  await over();
  /* nobody opens the page: the clock counts it */
  const { symTick } = await import('../functions/region-symbols.js');
  const seats = async () => ({ D: { id: del.uid, nm: del.name }, stand: '', members: [del, vice, ann, ben, cas].map(p => ({ id: p.uid, nm: p.name })) });
  assert.deepEqual(await symTick(db, seats), [REG]); assert.deepEqual(await symTick(db, seats), [], 'once');
  const s = await civic(ann, { op: 'symState' });
  assert.equal(s.sy.th, 'swan'); assert.equal(s.last.k, 0); assert.ok(s.ag > Date.now() + 6 * DAY && s.ag < Date.now() + 8 * DAY, 'a week later again');
  assert.match((await chat('r')).at(-1).x, /^Nobody voted on the symbols of /);
});

test('a moderator takes the Delegate’s sentence off, and nobody else', async () => {
  await ready();
  await civic(ann, { op: 'symSuggest', th: 'kite', co: ['gold', 'black'] }); await civic(ben, { op: 'symSuggest', th: 'drum', co: ['crimson', 'gold'] });
  const o = await civic(del, { op: 'symOpen', pk: [{ u: ann.uid, th: 'kite' }, { u: ben.uid, th: 'drum' }], q: 'Vote for the kite, or else.' });
  await rejects(civic(ann, { op: 'symHush', reg: REG }), 'PERMISSION_DENIED');
  const m = await player('Moderna', { reg: OTHER }); await auth.setCustomUserClaims(m.uid, { mod: true });
  const mod = { ...m, token: (await sign('signInWithCustomToken', { token: await auth.createCustomToken(m.uid, { mod: true }) })).token };
  const r = await civic(mod, { op: 'symHush', reg: REG });
  assert.equal(r.v.q, ''); assert.equal((await doc(`rchat/${REG}/chat/sym-${o.v.id}-o`)).sy.q, '');
  const log = (await db.collection('adminAudit').where('action', '==', 'symbols_hush').get()).docs; assert.equal(log.length, 1); assert.equal(log[0].get('x'), 'Vote for the kite, or else.');
  const seen = await civic(away, { op: 'symState', obs: REG }); assert.equal(seen.reg, REG); assert.equal(seen.seat, false); assert.equal(seen.run, false); assert.equal(seen.v.o.length, 2);
});

test('the Vice-Delegate stands in while the Delegate is away', async () => {
  const s = db.doc('nations/' + del.uid);
  await s.update({ ts: new Date(Date.now() - 4 * DAY) }); await reread();
  const st = await civic(vice, { op: 'symState' });
  assert.equal(st.D.id, del.uid, 'still the Delegate'); assert.equal(st.run, true);
  assert.equal((await civic(ann, { op: 'symState' })).run, false);
  await s.update({ ts: new Date() }); await reread();
  assert.equal((await civic(vice, { op: 'symState' })).run, false);
});

test('a closed account leaves the ballot without its name and takes its vote along', async () => {
  const v = (await doc('regionSymbols/' + REG)).v;
  await civic(ann, { op: 'symVote', id: v.id, v: 1 });
  await symForget(db, ann.uid, [REG, OTHER]);
  const d = await doc('regionSymbols/' + REG);
  assert.deepEqual([d.v.o[0].u, d.v.o[0].nm, d.v.o[0].th], ['', '', 'kite']); assert.equal(d.v.vo[ann.uid], undefined); assert.equal(d.sg.some(x => x.u === ann.uid), false);
  assert.equal(d.end, v.t1, 'the vote still closes on time');
  /* the Delegate, who opened the vote and asked for suggestions */
  await symForget(db, del.uid, [REG]);
  const e = (await doc('regionSymbols/' + REG)).v, all = (await db.collection(`rchat/${REG}/chat`).get()).docs.map(x => x.data()).filter(x => x.sys === 'sym');
  assert.deepEqual([e.u, e.nm], ['', '']); assert.equal((await chat('c')).length, 0); assert.equal(JSON.stringify(all).includes(del.name), false); assert.equal(JSON.stringify(all).includes(del.uid), false);
});
