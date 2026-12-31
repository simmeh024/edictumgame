// The save in one trip (functions/civic.js, serverSave): the server checks a nation save as it checks a permit and
// writes it itself, with the checks firestore.rules made of the game's own transaction. Run against the emulators:
//   npx firebase emulators:exec --project demo-edictum --only auth,firestore,functions "node --test test/server-save.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { nationText } from '../functions/nationtext.js';
import { spaceStep, spaceLayout, headlineOk, serverSave, textHash } from '../functions/civic.js';
import { deflateRawSync } from 'node:zlib';
import { refereeKey, sealConquest, sealSign } from '../functions/referee-key.js';
import { ppText } from '../functions/people-rules.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), sleep = ms => new Promise(r => setTimeout(r, ms));
async function guest() {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken };
}
async function civic(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code || b.error.status, status: b.error.status }); return b.result;
}
const rejects = (p, code) => assert.rejects(p, e => e.code === code || (code === 'permission-denied' && e.status === 'PERMISSION_DENIED'), 'expected ' + code);
const sid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
/* a save as the game sends it (src/shim.js, serverSave) */
function saveOf(p, n, { rev = 0, x = { inbox: [] }, o = {}, s = '', ...more } = {}) {
  const nation = { reg: 'meridian', name: 'Land ' + p.uid.slice(0, 6), pop: 5, claims: [], ...n };
  return { op: 'save', sid: more.sid || sid(), rev, zip: 1, cap: 1, x: JSON.stringify(x), o: JSON.stringify(o), s, sum: {}, rk: [],
    record: { j: JSON.stringify(nation), reg: nation.reg, name: nation.name, pop: nation.pop, army: 1, cl: nation.claims.length, updatedAt: Date.now(), ...(more.record || {}) },
    ...Object.fromEntries(Object.entries(more).filter(([k]) => k !== 'record' && k !== 'sid')) };
}
const get = path => db.doc(path).get();

test('a save in one trip writes the shared half deflated, both private halves and the summary, with no permit', async () => {
  const p = await guest(), d = saveOf(p, { motto: 'First' }, { x: { inbox: [{ id: 'a' }] }, o: { notes: 'mine' }, sum: { f: Date.now() - 1000 } });
  const r = await civic(p, d);
  assert.equal(r.rev, 1); assert.equal(r.sv, 1);
  const n = await get('nations/' + p.uid), x = await get('nationx/' + p.uid), o = await get('nationp/' + p.uid), s = await get('summaries/' + p.uid);
  assert.equal(n.get('v'), 2); assert.equal(n.get('j'), undefined); assert.equal(JSON.parse(nationText(n)).motto, 'First');
  assert.equal(n.get('rev'), 1); assert.equal(n.get('permit'), 'sv-' + d.sid); assert.ok(n.get('ts'));
  assert.ok(JSON.parse(nationText(n)).asm, 'the Assembly record is the server\'s');
  assert.equal(x.get('j'), d.x); assert.equal(o.get('j'), d.o); assert.equal(x.get('t'), d.record.updatedAt);
  assert.deepEqual({ reg: s.get('reg'), name: s.get('name'), t: s.get('t') }, { reg: 'meridian', name: d.record.name, t: d.record.updatedAt });
  assert.ok(s.get('f') > 0);
  assert.equal((await db.collection('nationPermits/' + p.uid + '/requests').get()).size, 0);
});

/* VIT-S1ZJR (15 Dec 2026): the page held the whole record to the shared half's 700,000 characters, and refused every save
   of a nation past that in all. Each of its documents is held to its own limit (src/shim.js, nationFits), as here. */
test('a nation past 700,000 characters in all lands, each of its three documents within its own limit', async () => {
  const p = await guest(), d = saveOf(p, { bulk: 'c'.repeat(420000) }, { x: { inbox: [], lore: ['l'.repeat(220000)] }, o: { dm: { a: 'd'.repeat(160000) } } });
  assert.ok(d.record.j.length + d.x.length + d.o.length > 700000, 'past the old limit in all');
  assert.equal((await civic(p, d)).rev, 1);
  const n = await get('nations/' + p.uid), x = await get('nationx/' + p.uid), o = await get('nationp/' + p.uid);
  assert.equal(JSON.parse(nationText(n)).bulk.length, 420000);
  assert.equal(x.get('j'), d.x); assert.equal(o.get('j'), d.o);
});

/* 25 Dec 2026 (docs/nation-size.md): the packed text is what the database holds, so that is what counts. A text past the old
   700,000 characters lands, sent plain or packed; one that packs past NATION_PACKED is refused as too large, and nothing
   of it is written. */
test('a shared half past 700,000 characters lands, plain and packed, and one past its packed room is refused as too large', async () => {
  const p = await guest(), land = Array.from({ length: 40000 }, (_, i) => ({ c: i, t: 1766000000000 + i * 977 })), d = saveOf(p, { bulk: land });
  assert.ok(d.record.j.length > 1000000, String(d.record.j.length));
  assert.equal((await civic(p, d)).rev, 1);
  await sleep(1100);
  const e = saveOf(p, { bulk: land, motto: 'Packed' }, { rev: 1 }); e.record.jz = deflateRawSync(Buffer.from(e.record.j)).toString('base64'); delete e.record.j;
  assert.equal((await civic(p, e)).rev, 2);
  const n = await get('nations/' + p.uid), rec = JSON.parse(nationText(n));
  assert.equal(rec.bulk.length, 40000); assert.equal(rec.motto, 'Packed'); assert.ok(n.get('z').length < 750000);
  await sleep(1100);
  const noise = Buffer.from(crypto.getRandomValues(new Uint8Array(65536))).toString('base64'), big = Array.from({ length: 13 }, () => Buffer.from(crypto.getRandomValues(new Uint8Array(65536))).toString('base64')).join(noise.slice(0, 4));
  await rejects(civic(p, saveOf(p, { bulk: big, motto: 'Too large' }, { rev: 2 })), 'too_large');
  await rejects(civic(p, saveOf(p, { bulk: 'x'.repeat(3000000), motto: 'Too long' }, { rev: 2 })), 'too_large');
  const after = await get('nations/' + p.uid); assert.equal(after.get('rev'), 2); assert.equal(JSON.parse(nationText(after)).motto, 'Packed');
});

/* 25 Dec 2026 (functions/conq-keep.js): the signatures of captured hexes filled the record of a nation at war */
test('a captured hex is checked once and kept without its signatures; a forged one never gets the mark, by either way of saving', async () => {
  const p = await guest(), key = await refereeKey(db), t = Date.now() - 60000, took = c => sealConquest(key, { uid: p.uid, c, t, d: 'foe' });
  const people = { ...took(7), pp: 1.25, s3: sealSign(key, ppText(p.uid, 7, t, 'foe', 1.25)) }, forged = { ...took(8), c: 9 }, typed = { c: 10, t, d: 'foe', ok: 1 };
  const conq = async () => JSON.parse(nationText(await get('nations/' + p.uid))).conq, ok = c => ({ c, t, d: 'foe', ok: 1 });
  await civic(p, saveOf(p, { bv: 2, conq: [took(5), took(6), people, forged, typed], raid: [took(4)] }));
  const { ok: _, ...plain } = typed, first = await conq();
  assert.deepEqual(first, [ok(5), ok(6), { ...ok(7), pp: undefined, ok: 1 }, forged, plain].map((e, i) => i === 2 ? { c: 7, t, d: 'foe', pp: 1.25, ok: 1 } : e));
  assert.deepEqual(JSON.parse(nationText(await get('nations/' + p.uid))).raid, [ok(4)]);
  await sleep(1100);
  /* the next saves: from a page that read the record (no signatures), and one that still holds them; a hex moved or typed */
  await civic(p, saveOf(p, { bv: 2, conq: [ok(5), took(6), { c: 7, t, d: 'foe', pp: 50, ok: 1 }, ok(11), took(12)] }, { rev: 1 }));
  assert.deepEqual(await conq(), [ok(5), ok(6), first[2], { c: 11, t, d: 'foe' }, ok(12)]);
  /* and the older way, by a permit: what the page is given to write is already so */
  const d = saveOf(p, { bv: 2, conq: [ok(5), ok(13), took(14)] }, { rev: 2 }), r = await civic(p, { op: 'authorizeSave', rev: 2, cap: 1, record: d.record });
  assert.deepEqual(JSON.parse(r.j).conq, [ok(5), { c: 13, t, d: 'foe' }, ok(14)]);
});

test('a save from an older revision is another device\'s: save_conflict', async () => {
  const p = await guest();
  await civic(p, saveOf(p, {}));
  await sleep(1100);
  await rejects(civic(p, saveOf(p, { motto: 'stale' }, { rev: 0 })), 'save_conflict');
});

test('a save whose answer was lost is followed under the same name, never under another', async () => {
  const p = await guest(), first = saveOf(p, { motto: 'Landed' });
  await civic(p, first);
  await sleep(1100);
  /* the page never heard: it asks again from revision 0, under the same name */
  const again = await civic(p, saveOf(p, { motto: 'Asked again' }, { sid: first.sid }));
  assert.equal(again.rev, 2);
  assert.equal(JSON.parse(nationText(await get('nations/' + p.uid))).motto, 'Asked again');
  await sleep(1100);
  await rejects(civic(p, saveOf(p, { motto: 'Another device' }, { rev: 1 })), 'save_conflict');
});

test('a newer map\'s record refuses an older map\'s page: newer_map', async () => {
  const p = await guest();
  await civic(p, saveOf(p, {}, { record: { mv: 9 } }));
  await sleep(1100);
  await rejects(civic(p, saveOf(p, {}, { rev: 1, record: { mv: 8 } })), 'newer_map');
  assert.equal((await civic(p, saveOf(p, {}, { rev: 1, record: { mv: 9 } }))).rev, 2);
});

/* 5 Dec 2026: a page of an older map than the server's saves nothing, whoever saved the record last (functions/civic.js,
   mapBehind): a tab of Tela tyhate left on map 5 claimed The Wandering Isles' land, missing from its map */
test('a page of an older map than the server’s is refused: newer_map, even over its own map’s record', async () => {
  const { MAP_NOW } = await import('../functions/civic.js');
  const p = await guest();
  await rejects(civic(p, saveOf(p, {}, { record: { mv: MAP_NOW - 1 } })), 'newer_map');
  await civic(p, saveOf(p, {}, { record: { mv: MAP_NOW } }));
  await sleep(1100);
  await rejects(civic(p, saveOf(p, {}, { rev: 1, record: { mv: MAP_NOW - 1 } })), 'newer_map');
  assert.equal((await civic(p, saveOf(p, {}, { rev: 1, record: { mv: MAP_NOW } }))).rev, 2, 'this map’s page saves over it');
  const q = await guest();
  assert.equal((await civic(q, saveOf(q, {}))).rev, 1, 'a save that names no map is not judged by the server’s map (only by a newer record’s)');
});

/* 24 Dec 2026, Nilfgaard (docs/old-pages.md): a tab of a build from before the Gold Mine saved the nation without its
   buildings of the kinds it did not know, on the right revision. Such a page has no number (bv), or keeps the one it
   read in the private half */
test('a page of an older build than the one that saved the record is refused: newer_map, and nothing is lost', async () => {
  const { SAVE_NOW } = await import('../functions/civic.js');
  assert.ok(SAVE_NOW >= 1);
  const mine = [{ id: 'cap', c: 5, nm: 'Selwell', t: 1, b: [{ k: 'goldmine', s: 1, d: 2 }] }], p = await guest();
  await civic(p, saveOf(p, { bv: SAVE_NOW, cities: mine }));
  await sleep(1100);
  await rejects(civic(p, saveOf(p, { cities: [{ ...mine[0], b: [] }] }, { rev: 1 })), 'newer_map');
  await rejects(civic(p, saveOf(p, { cities: [{ ...mine[0], b: [] }] }, { rev: 1, x: { inbox: [], bv: SAVE_NOW } })), 'newer_map');
  const doc = await get('nations/' + p.uid), kept = JSON.parse(nationText(doc));
  assert.equal(doc.get('rev'), 1); assert.equal(kept.bv, SAVE_NOW); assert.equal(kept.cities[0].b[0].k, 'goldmine');
  assert.equal((await civic(p, saveOf(p, { bv: SAVE_NOW, cities: mine, motto: 'On' }, { rev: 1 }))).rev, 2, 'this build\'s page saves on');
  const q = await guest();
  await civic(q, saveOf(q, { cities: mine }));
  await sleep(1100);
  assert.equal((await civic(q, saveOf(q, { cities: mine, motto: 'Not yet' }, { rev: 1 }))).rev, 2, 'a record no numbered page has saved is judged as before');
});

test('one save a second, as the rules held it', async () => {
  const p = await guest();
  await civic(p, saveOf(p, {}));
  await rejects(civic(p, saveOf(p, {}, { rev: 1 })), 'permission-denied');
  await sleep(1100);
  assert.equal((await civic(p, saveOf(p, {}, { rev: 1 }))).rev, 2);
});

/* what a save of pop, over one of had counted from h hours ago, may be kept at: the rules' most (grows) */
const mostOf = (had, h) => had * Math.pow(1.35, h / 24) + 3 * h / 24;
/* saved, at the most the rules allow, in every document that says it, and the record says it as of now */
async function heldAt(p, rev, had, h) {
  const n = await get('nations/' + p.uid), rec = JSON.parse(nationText(n)), pop = n.get('pop'), most = mostOf(had, h);
  assert.equal(n.get('rev'), rev); assert.ok(pop >= had && pop <= most + 0.002 && pop > most - 0.002, `${pop} of ${most}`);
  assert.equal(rec.pop, pop, 'the record says the same, or every game lists the nation (auditNation)');
  assert.ok(Math.abs(rec.popAt - n.get('ts').toMillis()) < 5000, 'as of this save');
  assert.equal((await get('summaries/' + p.uid)).get('pop'), pop); assert.equal(n.get('pf'), undefined);
  return pop;
}

test('the population grows no faster than the rules allow; army and land stay within its bounds', async () => {
  const p = await guest();
  await civic(p, saveOf(p, {}));
  await sleep(1100);
  assert.equal((await civic(p, saveOf(p, { pop: 900, popAt: Date.now() }, { rev: 1 }))).rev, 2, 'a jump lands, and brings nobody');
  await heldAt(p, 2, 5, 0);
  await sleep(1100);
  await rejects(civic(p, saveOf(p, { pop: 900 }, { rev: 2, cap: 0 })), 'permission-denied');
  await rejects(civic(p, saveOf(p, {}, { rev: 2, record: { army: 1e6 } })), 'permission-denied');
  assert.ok(headlineOk(5, 1, 0) && !headlineOk(5, 1e6, 0) && !headlineOk(-1, 0, 0) && !headlineOk(5, 1, 1.5));
});

/* 31 Dec 2026: a nation counting in people from new land while the Double had its growth at the top was ahead of the
   limit after a night away, and every save of it was refused */
test('a nation ahead of the limit after hours away saves, held to it, with all else it did; and the next save counts from there', async () => {
  const p = await guest(), H = 3600000;
  await civic(p, saveOf(p, { pop: 18, popAt: Date.now() }));
  await db.doc('nations/' + p.uid).update({ ts: new Date(Date.now() - 9 * H) });
  assert.equal((await civic(p, saveOf(p, { pop: 23, popAt: Date.now(), motto: 'Back again' }, { rev: 1 }))).rev, 2);
  const pop = await heldAt(p, 2, 18, 9);
  assert.equal(JSON.parse(nationText(await get('nations/' + p.uid))).motto, 'Back again');
  await sleep(1100);
  assert.equal((await civic(p, saveOf(p, { pop: 23.01, popAt: Date.now(), motto: 'Playing on' }, { rev: 2 }))).rev, 3, 'still ahead, still saved');
  await heldAt(p, 3, pop, 0);
  /* a clock a little ahead: held too, and the record keeps the game's own number, as before */
  await db.doc('nations/' + p.uid).update({ ts: new Date(Date.now() - 1 * H) });
  const had = (await get('nations/' + p.uid)).get('pop'), ahead = Math.round((mostOf(had, 1) + 0.05) * 1e4) / 1e4;
  assert.equal((await civic(p, saveOf(p, { pop: ahead, popAt: Date.now() }, { rev: 3 }))).rev, 4);
  const n = await get('nations/' + p.uid);
  assert.ok(n.get('pop') < ahead); assert.equal(JSON.parse(nationText(n)).pop, ahead);
});

/* 25 Dec 2026: a save that landed 11 hours after its population was worked out, then every save refused */
test('a save landing hours late lets the growth of those hours in at the next one, and nothing more', async () => {
  const p = await guest(), H = 3600000, back = h => db.doc('nations/' + p.uid).update({ ts: new Date(Date.now() - h * H) });
  assert.equal((await civic(p, saveOf(p, { pop: 16.6, popAt: Date.now() }))).rev, 1);
  assert.equal((await get('nations/' + p.uid)).get('pf'), undefined, 'an ordinary save keeps no moment of its own');
  await back(12);
  const popAt = Date.now() - 11 * H;
  assert.equal((await civic(p, saveOf(p, { pop: 16.78, popAt }, { rev: 1 }))).rev, 2);
  const late = await get('nations/' + p.uid);
  assert.equal(late.get('pf'), popAt); assert.equal(late.get('pop'), 16.78); assert.ok(Date.now() - late.get('ts').toMillis() < 60000);
  await sleep(1100);
  /* a page that does not ask to be held (no cap) is refused past it, whatever moment it names */
  await rejects(civic(p, saveOf(p, { pop: 24, popAt: Date.now() }, { rev: 2, cap: 0 })), 'permission-denied');
  await rejects(civic(p, saveOf(p, { pop: 24, popAt: Date.now() - 48 * H }, { rev: 2, cap: 0 })), 'permission-denied');
  assert.equal((await civic(p, saveOf(p, { pop: 18.69, popAt: Date.now() }, { rev: 2 }))).rev, 3);
  const n = await get('nations/' + p.uid);
  assert.equal(n.get('pop'), 18.69); assert.equal(n.get('pf'), undefined, 'counted from itself again'); assert.equal((await get('summaries/' + p.uid)).get('pop'), 18.69);
  await sleep(1100);
  await rejects(civic(p, saveOf(p, { pop: 20.5, popAt: Date.now() - 11 * H }, { rev: 3, cap: 0 })), 'permission-denied');
  assert.equal((await civic(p, saveOf(p, { pop: 20.5, popAt: Date.now() - 11 * H }, { rev: 3 }))).rev, 4);
  await heldAt(p, 4, 18.69, 0);
});

test('race stamps: only the claims and finds this save carries first', async () => {
  const p = await guest();
  await civic(p, saveOf(p, { claims: [{ c: 11, t: 1 }] }, { rk: ['c11', 'c99', 'x1'] }));
  assert.ok((await get('stamps/meridian/c11/' + p.uid)).exists);
  assert.equal((await get('stamps/meridian/c99/' + p.uid)).exists, false, 'a claim the record does not carry');
  await sleep(1100);
  const before = (await get('stamps/meridian/c11/' + p.uid)).get('t').toMillis();
  await civic(p, saveOf(p, { claims: [{ c: 11, t: 1 }, { c: 12, t: 2 }] }, { rev: 1, rk: ['c11', 'c12'] }));
  assert.equal((await get('stamps/meridian/c11/' + p.uid)).get('t').toMillis(), before, 'a claim carried before keeps its time');
  assert.ok((await get('stamps/meridian/c12/' + p.uid)).exists);
});

test('the space record: written when it changes (at most every 12 seconds), deleted when the nation has none', async () => {
  const p = await guest(), sj = n => JSON.stringify({ sp: { moon: { cols: n, p: Math.random() } }, belt: null, mapc: '', flag: { c: [] }, pretitle: '' });
  await civic(p, saveOf(p, {}, { s: sj(1) }));
  const t1 = (await get('space/' + p.uid)).get('ts').toMillis();
  await sleep(1100);
  await civic(p, saveOf(p, {}, { rev: 1, s: sj(2) }));
  assert.equal((await get('space/' + p.uid)).get('ts').toMillis(), t1, 'changed too soon: it waits for a later save');
  await sleep(1100);
  await civic(p, saveOf(p, {}, { rev: 2, s: '' }));
  assert.equal((await get('space/' + p.uid)).exists, false);
  /* the decision itself */
  const now = Date.now(), old = { reg: 'meridian', name: 'A', j: sj(1), ts: now - 60000 };
  assert.equal(spaceStep(sj(1), old, 'meridian', 'A', now), '', 'only the running figures differ');
  assert.equal(spaceStep(sj(2), old, 'meridian', 'A', now), 'set');
  assert.equal(spaceStep(sj(2), { ...old, ts: now - 5000 }, 'meridian', 'A', now), '');
  assert.equal(spaceStep(sj(1), { ...old, ts: now - 13 * 3600000 }, 'meridian', 'A', now), 'set', 'rewritten every 12 hours while playing');
  assert.equal(spaceStep('', old, 'meridian', 'A', now), 'delete');
  assert.equal(spaceStep('x'.repeat(60001), null, 'meridian', 'A', now), '');
  assert.equal(spaceLayout('not json'), '');
});

test('the private halves are written only when they change; storage and desk marks stay once there', async () => {
  const p = await guest(), x = { inbox: [{ id: 'kept' }] };
  await civic(p, saveOf(p, {}, { x, record: { storageV: 1, iq: 1 } }));
  const t1 = (await get('nationx/' + p.uid)).get('ts').toMillis();
  await sleep(1100);
  await civic(p, saveOf(p, {}, { rev: 1, x }));
  assert.equal((await get('nationx/' + p.uid)).get('ts').toMillis(), t1);
  const n = await get('nations/' + p.uid);
  assert.equal(n.get('storageV'), 1); assert.equal(n.get('iq'), 1);
  assert.equal((await get('nationp/' + p.uid)).exists, false, 'an empty own half is never written');
  /* the save stamps (src/shim.js ownRead): the record names the save of each half it goes with, kept while unchanged */
  const xd = await get('nationx/' + p.uid);
  assert.equal(n.get('xt'), xd.get('t'), 'the unchanged private half keeps the stamp of the save that wrote it');
  assert.ok(n.get('xt') < n.get('updatedAt'));
  assert.equal(n.get('pt'), 0, 'no own half: 0');
  await sleep(1100);
  const x2 = { inbox: [{ id: 'new' }] }, d3 = saveOf(p, {}, { rev: 2, x: x2, o: { notes: 'mine' } });
  await civic(p, d3);
  const n3 = await get('nations/' + p.uid);
  assert.equal(n3.get('xt'), n3.get('updatedAt')); assert.equal(n3.get('pt'), n3.get('updatedAt'));
  assert.equal((await get('nationx/' + p.uid)).get('t'), n3.get('xt')); assert.equal((await get('nationp/' + p.uid)).get('t'), n3.get('pt'));
});

test('closed regions, bans and malformed saves are refused', async () => {
  const p = await guest();
  await db.doc('regionStatus/meridian').set({ enabled: false, mode: 'maintenance' });
  try { await rejects(civic(p, saveOf(p, {})), 'region_disabled'); }
  finally { await db.doc('regionStatus/meridian').delete(); }
  await rejects(civic(p, { ...saveOf(p, {}), x: 5 }), 'INVALID_ARGUMENT');
  await rejects(civic(p, { ...saveOf(p, {}), o: 'x'.repeat(750001) }), 'INVALID_ARGUMENT');
  const b = await guest();
  await db.doc('bans/' + b.uid).set({ t: Date.now(), by: 'test' });
  await rejects(civic(b, saveOf(b, {})), 'banned');
  assert.equal((await get('nations/' + b.uid)).exists, false);
});

/* ── a lighter upload: deflated text, fingerprints of unchanged private halves (28 Nov 2026) ── */
const deflate = t => deflateRawSync(Buffer.from(t, 'utf8')).toString('base64');
const light = (d, { kept = [] } = {}) => {
  const { record: { j, ...record }, x, o, ...rest } = d, out = { ...rest, record: { ...record, jz: deflate(j) } };
  for (const [k, t] of [['x', x], ['o', o]]) if (kept.includes(k)) out[k + 'h'] = textHash(t); else out[k + 'z'] = deflate(t);
  return out;
};

test('a save says the server takes the lighter upload, and a deflated one saves the same nation', async () => {
  const p = await guest(), x = { inbox: [{ id: 'first' }] }, o = { notes: 'mine' };
  const r = await civic(p, saveOf(p, { motto: 'Plain' }, { x, o }));
  assert.equal(r.up, 1);
  await sleep(1100);
  const x2 = { inbox: [{ id: 'second' }] };
  assert.equal((await civic(p, light(saveOf(p, { motto: 'Deflated' }, { rev: 1, x: x2, o })))).rev, 2);
  const n = await get('nations/' + p.uid);
  assert.equal(JSON.parse(nationText(n)).motto, 'Deflated'); assert.equal(n.get('rev'), 2);
  assert.deepEqual(JSON.parse((await get('nationx/' + p.uid)).get('j')), x2);
  assert.deepEqual(JSON.parse((await get('nationp/' + p.uid)).get('j')), o);
});

test('an unchanged private half by its fingerprint keeps what is stored; one that does not match asks for the text', async () => {
  const p = await guest(), x = { inbox: [{ id: 'kept' }] }, o = { notes: 'kept' };
  await civic(p, saveOf(p, {}, { x, o }));
  const t1 = (await get('nationx/' + p.uid)).get('ts').toMillis();
  await sleep(1100);
  assert.equal((await civic(p, light(saveOf(p, { motto: 'Again' }, { rev: 1, x, o }), { kept: ['x', 'o'] }))).rev, 2);
  assert.equal((await get('nationx/' + p.uid)).get('ts').toMillis(), t1, 'the private half stays as it was');
  assert.equal(JSON.parse((await get('nationp/' + p.uid)).get('j')).notes, 'kept');
  /* a fingerprint of a text the server does not hold (another device's half, say): save_full, and nothing written */
  await sleep(1100);
  await rejects(civic(p, light(saveOf(p, { motto: 'Not this' }, { rev: 2, x: { inbox: [] }, o }), { kept: ['x'] })), 'save_full');
  assert.equal((await get('nations/' + p.uid)).get('rev'), 2);
  /* an own half never written (empty) is matched as {} */
  const q = await guest();
  await civic(q, saveOf(q, {}));
  await sleep(1100);
  assert.equal((await civic(q, light(saveOf(q, {}, { rev: 1 }), { kept: ['x', 'o'] }))).rev, 2);
  assert.equal((await get('nationp/' + q.uid)).exists, false);
});

test('deflated text that is not sound, too large, or a fingerprint that is not one is refused', async () => {
  const p = await guest(), d = saveOf(p, {});
  await rejects(civic(p, { ...light(d), record: { ...light(d).record, jz: '***' } }), 'INVALID_ARGUMENT');
  await rejects(civic(p, { ...light(d), record: { ...light(d).record, jz: deflate('x'.repeat(700001)) } }), 'INVALID_ARGUMENT');
  await rejects(civic(p, { ...light(d), xz: deflate('x'.repeat(750001)) }), 'INVALID_ARGUMENT');
  const { xz, ...noX } = light(d);
  await rejects(civic(p, { ...noX, xh: 'not-a-hash' }), 'INVALID_ARGUMENT');
  assert.equal((await get('nations/' + p.uid)).exists, false);
});

test('a save reads everything it needs in one trip, while the account is looked up', async () => {
  const p = await guest();
  await civic(p, saveOf(p, {}, { x: { inbox: [{ id: 'a' }] } }));
  await sleep(1100);
  const asked = [], who = { uid: p.uid, admin: false, mod: false, amb: false, registered: false, generation: new Date().toUTCString(), ids: [] };
  let found = 0;
  const whoP = new Promise(res => setTimeout(() => { found = asked.length; res(who); }, 150));
  const counted = { doc: path => db.doc(path), collection: path => db.collection(path), runTransaction: f => db.runTransaction(tx => f(new Proxy(tx, { get(t, k) {
    const v = t[k];
    if (k === 'get' || k === 'getAll') return (...a) => { asked.push(k === 'get' ? 'get ' + a[0].path : 'getAll ' + a.map(r => r.path).join(',')); return v.apply(t, a); };
    return typeof v === 'function' ? v.bind(t) : v;
  } }))) };
  const r = await serverSave(counted, whoP, p.uid, saveOf(p, { motto: 'Counted' }, { rev: 1, x: { inbox: [{ id: 'a' }] } }));
  assert.equal(r.rev, 2);
  assert.equal(asked.length, 1, asked.join(' | '));
  assert.ok(asked[0].startsWith('getAll ') && asked[0].split(',').length === 9, asked[0]);
  assert.equal(found, 1, 'the documents were asked for before the account was known');
  assert.equal(JSON.parse(nationText(await get('nations/' + p.uid))).motto, 'Counted');
});

test('a name is one nation’s in its region: a save that founds, renames or moves onto a taken one is refused (name_taken)', async () => {
  const a = await guest(), b = await guest(), c = await guest(), name = 'Unique ' + a.uid.slice(0, 8);
  assert.equal((await civic(a, saveOf(a, { name }))).rev, 1);
  // folded as the game folds it: case, accents and spacing do not matter
  await rejects(civic(b, saveOf(b, { name: '  ' + name.toUpperCase().replace(' ', '   ').replace('U', 'Ü') })), 'name_taken');
  await rejects(civic(b, saveOf(b, { name: 'vellmark' })), 'name_taken');   // one of the region's computer nations
  assert.equal((await get('nations/' + b.uid)).exists, false, 'nothing written');
  assert.equal((await civic(b, saveOf(b, { name: 'Other ' + b.uid.slice(0, 8) }))).rev, 1);
  await rejects(civic(b, saveOf(b, { name }, { rev: 1 })), 'name_taken');   // a rename onto it
  // another region may have it, but cannot bring it here
  assert.equal((await civic(c, saveOf(c, { name, reg: 'frostmarch' }))).rev, 1);
  await rejects(civic(c, saveOf(c, { name, reg: 'meridian' }, { rev: 1 })), 'name_taken');
  // its own nation keeps saving under it, and two nations that already share a name go on as they are
  await sleep(1100);
  assert.equal((await civic(a, saveOf(a, { name, motto: 'Still ours' }, { rev: 1 }))).rev, 2);
  const d = await guest(), twin = 'Twin ' + d.uid.slice(0, 8);
  await db.doc('summaries/twin-' + d.uid).set({ reg: 'meridian', name: twin, pop: 5, t: Date.now() });
  await rejects(civic(d, saveOf(d, { name: twin })), 'name_taken', 'a summary is enough to hold a name');
  await db.doc('summaries/twin-' + d.uid).delete();
  assert.equal((await civic(d, saveOf(d, { name: twin }))).rev, 1);
  await db.doc('summaries/twin-' + d.uid).set({ reg: 'meridian', name: twin, pop: 5, t: Date.now() });
  await sleep(1100);
  assert.equal((await civic(d, saveOf(d, { name: twin, motto: 'Unchanged name' }, { rev: 1 }))).rev, 2, 'a save that keeps the name is not asked');
  await db.doc('summaries/twin-' + d.uid).delete();
});

test('two nations founded under one name at once: the server holds it for the first (names/), the second is refused', async () => {
  const x = await guest(), y = await guest(), name = 'Race ' + x.uid.slice(0, 8);
  const r = await Promise.allSettled([civic(x, saveOf(x, { name })), civic(y, saveOf(y, { name }))]);
  assert.equal(r.filter(q => q.status === 'fulfilled').length, 1, JSON.stringify(r.map(q => q.status === 'fulfilled' ? 'ok' : q.reason.code)));
  assert.equal(r.find(q => q.status === 'rejected').reason.code, 'name_taken');
  const held = (await db.collection('names').where('u', 'in', [x.uid, y.uid]).get()).docs;
  assert.equal(held.length, 1); assert.equal(held[0].get('reg'), 'meridian');
});

/* VIT-LPG31 (22 Dec 2026): a tab from before the Moon's five new buildings could not read a colony that had one, dropped
   the colony and saved the nation without it, on the right revision (functions/space-keep.js) */
test('a save that leaves out a settled colony keeps it, tells the page, and keeps the space record', async () => {
  const p = await guest(), t = Date.now() - 6 * 864e5, founded = t - 864e5;
  const moon = { t, c: 128100, k: '1o:oo', b: 'ox2qp0.1.go', p: 0.4, pa: Date.now(), e: 5, nm: 'New Eden' };
  const sp = { moon }, sj = JSON.stringify({ sp, belt: null, mapc: '', flag: { c: [] }, pretitle: '' });
  assert.equal((await civic(p, saveOf(p, { founded, sp }, { s: sj }))).sp, undefined, 'nothing to say about a sound save');
  await sleep(1100);
  const r = await civic(p, saveOf(p, { founded, motto: 'From the old tab' }, { rev: 1, s: '' }));
  assert.equal(r.rev, 2); assert.deepEqual(r.sp, sp, 'the page hears of it');
  const n = JSON.parse(nationText(await get('nations/' + p.uid)));
  assert.equal(n.motto, 'From the old tab', 'the rest of the save stands'); assert.deepEqual(n.sp, sp);
  const s = await get('space/' + p.uid); assert.ok(s.exists, 'the other regions still see it'); assert.deepEqual(JSON.parse(s.get('j')).sp, sp);
  await sleep(1100);
  /* the older way of saving: the permitted text has it as well */
  const d = saveOf(p, { founded }, { rev: 2 }), a = await civic(p, { op: 'authorizeSave', record: d.record, rev: 2, cap: 1 });
  assert.deepEqual(JSON.parse(a.j).sp, sp); assert.deepEqual(a.sp, sp);
  /* a lander with nothing on it yet may go */
  const q = await guest(), fresh = { moon: { ...moon, k: '', b: '' } };
  await civic(q, saveOf(q, { founded, sp: fresh }));
  await sleep(1100);
  assert.equal((await civic(q, saveOf(q, { founded }, { rev: 1 }))).sp, undefined);
  assert.equal(JSON.parse(nationText(await get('nations/' + q.uid))).sp, undefined);
});

/* 24 December 2026: a tab on a build from before that day keeps ten captured cities of a record and no Hall of Keys
   (functions/city-keep.js; test/city-keep.test.mjs has the page's side) */
test('a save by an older page keeps the captured cities and the Hall of Keys it could not see, and tells the page', async () => {
  const p = await guest(), founded = Date.now() - 9 * 864e5, hall = { k: 'keyhall', s: founded, d: founded + 1, ug: 1 };
  const cities = [{ id: 'cap', c: 1, nm: '', t: founded, b: [hall] }, ...Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, c: 10 + i, nm: 'Taken ' + i, t: founded, b: [], cq: 'Vesad' }))];
  assert.equal((await civic(p, saveOf(p, { founded, cities, cqw: '12.1.0.0.0' }))).cq, undefined);
  await sleep(1100);
  const cut = [{ ...cities[0], b: [] }, ...cities.slice(1, 11)], r = await civic(p, saveOf(p, { founded, cities: cut, motto: 'From the old tab' }, { rev: 1 }));
  assert.deepEqual(r.cq, { c: cities.slice(11), h: { id: 'cap', b: hall }, l: {} }, 'the page hears of it');
  const n = JSON.parse(nationText(await get('nations/' + p.uid)));
  assert.equal(n.motto, 'From the old tab'); assert.deepEqual(n.cities, cities); assert.deepEqual(n.cqk, ['q10', 'q11']);
  await sleep(1100);
  /* the older way of saving */
  const d = saveOf(p, { founded, cities: cut }, { rev: 2 }), a = await civic(p, { op: 'authorizeSave', record: d.record, rev: 2, cap: 1 });
  assert.deepEqual(JSON.parse(a.j).cities, cities); assert.equal(a.cq.c.length, 2);
  /* a page that knows them gives one up */
  await civic(p, saveOf(p, { founded, cities: cities.slice(0, 12), cqw: '11.1.0.0.0' }, { rev: 2 }));
  const m = JSON.parse(nationText(await get('nations/' + p.uid))); assert.equal(m.cities.length, 12); assert.equal(m.cqk, undefined);
});
