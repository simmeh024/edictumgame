// The Forbidden Reach's own database and its wall, on the emulator (docs/forbidden-reach.md › Where the region's data
// lives; part 0, PR 3). The emulator loads firebase.json's one rules file for its (default) database only, so this test
// puts firestore.rules on (default) and firestore.forbidden.rules (tools/forbidden-rules.mjs) on the database forbidden
// itself, as Deploy does with firebase.forbidden.json. Then: everyone but an admin, or a test account whose holder's copy
// of the role is there, is refused every read and write in it, at every path the rules name, even where the real rules
// let them in (the same records in (default) show it); a test account writes only records that name the Forbidden Reach;
// taking the copy away shuts the door at once; and firestore.rules, unchanged, still names only the 27 real regions.
//   npm run test:rules
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, setLogLevel, terminate, doc, collection, collectionGroup, query, limit, getDoc, getDocs, setDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';
import { current, OUT } from '../tools/forbidden-rules.mjs';
import { FR_DB, FR_REGION } from '../functions/forbidden.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };

setLogLevel('silent');
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const real = read('firestore.rules'), walled = read(OUT);
const PROJECT = 'demo-edictum-fr-db', HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const [host, port] = [HOST.slice(0, HOST.lastIndexOf(':')), +HOST.slice(HOST.lastIndexOf(':') + 1)];
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const REAL = DATA.regions.map(R => R.id);

/* every document path the rules name, with a made-up id for each wildcard (a {x=**} takes the segments it needs) */
function paths(src) {
  const out = [], stack = [];
  for (const line of src.split('\n')) {
    const m = line.match(/^(\s*)match (\/\S+) \{/);
    if (!m || m[2].startsWith('/databases/')) continue;
    while (stack.length && stack[stack.length - 1].ind >= m[1].length) stack.pop();
    const full = stack.map(s => s.p).join('') + m[2];
    stack.push({ ind: m[1].length, p: m[2] });
    let segs = full.split('/').filter(Boolean), n = 0;
    const odd = segs.length % 2 === 1;
    segs = segs.flatMap(s => /^\{\w+=\*\*\}$/.test(s) ? (odd ? ['w' + n++, 'w' + n++] : ['w' + n++]) : /^\{\w+\}$/.test(s) ? ['k' + n++] : [s]);
    assert.equal(segs.length % 2, 0, 'a document path: ' + full);
    out.push(segs.join('/'));
  }
  return [...new Set(out)];
}
const PATHS = paths(real);
/* what each seeded record holds: owned by the player p1 wherever the real rules look for an owner */
const SEED = { uid: 'p1', by: 'p1', a: 'p1', x: 'seeded', reg: 'greywater', t: 1 };

const rest = (db, path = '') => `http://${HOST}/v1/projects/${PROJECT}/databases/${db}/documents${path ? '/' + path : ''}`;
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? { stringValue: v } : { integerValue: String(v) }]));
async function seed(db, docs) {
  const writes = Object.entries(docs).map(([p, d]) => ({ update: { name: `projects/${PROJECT}/databases/${db}/documents/${p}`, fields: fields(d) } }));
  const r = await fetch(rest(db) + ':commit', { method: 'POST', headers: OWNER, body: JSON.stringify({ writes }) });
  assert.equal(r.status, 200, await r.text());
}
const drop = async (db, path) => assert.equal((await fetch(rest(db, path), { method: 'DELETE', headers: OWNER })).status, 200);
async function rules(db, content) {
  const url = `http://${HOST}/emulator/v1/projects/${PROJECT}` + (db === '(default)' ? '' : `/databases/${db}`) + ':securityRules';
  const r = await fetch(url, { method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: db === '(default)' ? 'firestore.rules' : OUT, content }] } }) });
  assert.equal(r.status, 200, 'the rules load on ' + db + ': ' + await r.text());
}
const clear = db => fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/${db}/documents`, { method: 'DELETE' });

/* one signed-in client (or a signed-out one, with no claims) per identity, on both databases */
const apps = [];
function client(uid, claims) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'fake' }, 'fr-db-' + apps.length);
  apps.push(app);
  const tok = uid ? { mockUserToken: { sub: uid, user_id: uid, ...claims } } : {};
  const fr = getFirestore(app, FR_DB), def = getFirestore(app);
  connectFirestoreEmulator(fr, host, port, tok);
  connectFirestoreEmulator(def, host, port, tok);
  return { fr, def, uid };
}
let C;
before(async () => {
  await rules('(default)', real);
  await rules(FR_DB, walled);
  C = {
    anon: client(null), player: client('p1', {}), holder: client('h1', { fr: true }), mod: client('m1', { mod: true }), amb: client('a1', { amb: true }),
    notAdmin: client('n1', { admin: 'true' }), stray: client('t2', { frt: 'nobody' }), blank: client('t3', { frt: '' }), number: client('t4', { frt: 7 }),
    slash: client('t5', { frt: 'h1/x' }), self: client('t6', { frt: 't6' }), holderTest: client('t7', { frt: 'h1', fr: true }),
    admin: client('ad', { admin: true }), test: client('t1', { frt: 'h1' })
  };
});
after(async () => { for (const a of apps) { await terminate(getFirestore(a, FR_DB)); await terminate(getFirestore(a)); await deleteApp(a); } });
beforeEach(async () => {
  await clear('(default)'); await clear(FR_DB);
  /* the holder h1 holds the role: its copy is in the Reach's database */
  await seed(FR_DB, { 'frRole/h1': { t: 1, name: 'Holderland' } });
});
const REFUSED = ['anon', 'player', 'holder', 'mod', 'amb', 'notAdmin', 'stray', 'blank', 'number', 'slash', 'self'];
const chunks = async (fns, n = 40) => { for (let i = 0; i < fns.length; i += n) await Promise.all(fns.slice(i, i + n).map(f => f())); };
const ok = async p => { try { await p; return 1; } catch { return 0; } };
const health = (uid, reg, extra = {}) => ({
  uid, reg, device: 'Desktop', status: 'synced', revision: 1, pending: false, error: '', conflicts: 0, t: serverTimestamp(),
  expiresAt: Timestamp.fromMillis(Date.now() + 86400000), ...extra
});

test('the generated rules are current and load on the second database; the real ones are firestore.rules as it is', () => {
  assert.equal(walled, current(), 'firestore.forbidden.rules is current: run node tools/forbidden-rules.mjs');
  assert.equal(FR_DB, 'forbidden'); assert.equal(FR_REGION, 'forbidden');
  assert.doesNotMatch(real, /frIn\(|'forbidden'\]/, 'firestore.rules has no wall and no Forbidden Reach in region()');
  assert.ok(PATHS.length > 120, PATHS.length + ' paths');
});

test('every path the rules name is shut to everyone but an admin or a test account whose holder has the role, even where the real rules open it', async () => {
  const docs = Object.fromEntries(PATHS.map(p => [p, SEED]));
  await seed('(default)', docs); await seed(FR_DB, docs);
  /* the same records in (default), under the real rules: a signed-out visitor and a player read a good many of them */
  for (const who of ['anon', 'player']) {
    let n = 0;
    await chunks(PATHS.map(p => async () => { if (await ok(getDoc(doc(C[who].def, p)))) n++; }));
    assert.ok(n > 40, who + ' reads ' + n + ' of them in (default)');
  }
  const parents = [...new Set(PATHS.map(p => p.split('/').slice(0, -1).join('/')))];
  /* each client sends its writes one after another, so the clients go side by side */
  await Promise.all(REFUSED.map(async who => {
    const db = C[who].fr, fails = [];
    await chunks([
      ...PATHS.map(p => async () => { await assertFails(getDoc(doc(db, p))); }),
      ...PATHS.map(p => async () => { await assertFails(setDoc(doc(db, p), { ...SEED, uid: C[who].uid || 'p1', reg: FR_REGION })); }),
      ...PATHS.map(p => async () => { await assertFails(deleteDoc(doc(db, p))); }),
      ...parents.map(c => async () => { await assertFails(getDocs(query(collection(db, c), limit(5)))); }),
      ...['posts', 'chat', 'hall', 'mine', 'log'].map(g => async () => { await assertFails(getDocs(query(collectionGroup(db, g), limit(5)))); })
    ].map(f => async () => { try { await f(); } catch (e) { fails.push(e.message); } }));
    assert.deepEqual(fails, [], who + ' is refused everything');
  }));
  /* nothing was changed or deleted */
  await chunks(PATHS.map(p => async () => assert.equal((await (await fetch(rest(FR_DB, p), { headers: OWNER })).json()).fields?.x?.stringValue, 'seeded', p)));
  /* an admin, and the test account, read there just what the real rules let them read in (default) */
  for (const who of ['admin', 'test']) {
    const there = [], here = [];
    await chunks(PATHS.map(p => async () => { if (await ok(getDoc(doc(C[who].fr, p)))) there.push(p); if (await ok(getDoc(doc(C[who].def, p)))) here.push(p); }));
    assert.ok(there.length > 40, who + ' reads ' + there.length);
    assert.deepEqual(there.sort(), here.sort(), 'behind the wall, the same rules');
  }
  await assertSucceeds(getDocs(query(collection(C.test.fr, 'summaries'), limit(5))));
  await assertSucceeds(getDoc(doc(C.holderTest.fr, 'nations/k0')));
});

test('a test account writes records that name the Forbidden Reach, never a real region, and only its own', async () => {
  const db = C.test.fr;
  await assertSucceeds(setDoc(doc(db, 'saveHealth/s1'), health('t1', FR_REGION)));
  await assertSucceeds(getDoc(doc(db, 'saveHealth/s1')));
  for (const r of REAL) await assertFails(setDoc(doc(db, 'saveHealth/s-' + r), health('t1', r)), 'not ' + r);
  await assertFails(setDoc(doc(db, 'saveHealth/s2'), health('t1', '')));
  await assertFails(setDoc(doc(db, 'saveHealth/s3'), health('p1', FR_REGION)), 'nor another player’s');
  await assertFails(setDoc(doc(db, 'regionStatus/forbidden'), { open: true }), 'nor what the real rules keep for the server');
  await assertFails(getDoc(doc(db, 'frRole/h1')), 'nor its holder’s copy of the role');
  /* a whole batch is refused when one record in it names a real region */
  const b = writeBatch(db);
  b.set(doc(db, 'saveHealth/s4'), health('t1', FR_REGION)); b.set(doc(db, 'saveHealth/s5'), health('t1', 'meridian'));
  await assertFails(b.commit());
  assert.equal((await fetch(rest(FR_DB, 'saveHealth/s4'), { headers: OWNER })).status, 404);
  /* an admin is held to the Forbidden Reach as well */
  await assertSucceeds(setDoc(doc(C.admin.fr, 'saveHealth/s6'), health('ad', FR_REGION)));
  await assertFails(setDoc(doc(C.admin.fr, 'saveHealth/s7'), health('ad', 'greywater')));
  /* in (default), under the real rules, nobody writes a record that names it, and the real regions work as ever */
  for (const who of ['player', 'test', 'admin']) await assertFails(setDoc(doc(C[who].def, 'saveHealth/d-' + who), health(C[who].uid, FR_REGION)));
  await assertSucceeds(setDoc(doc(C.player.def, 'saveHealth/d1'), health('p1', 'greywater')));
  await assertFails(setDoc(doc(C.player.fr, 'saveHealth/f1'), health('p1', FR_REGION)), 'the player has no way in');
});

test('tester tools’ grants: a test account reads its own in the Reach, nobody else’s, and writes none', async () => {
  /* (seed writes flat fields; the rules never look inside a grant) */
  await seed(FR_DB, { 'frGrant/t1': { at: 1, x: 'gold' }, 'frGrant/t7': { at: 1, x: 'era' } });
  await assertSucceeds(getDoc(doc(C.test.fr, 'frGrant/t1')));
  await assertFails(getDoc(doc(C.test.fr, 'frGrant/t7')), 'not another tester’s');
  await assertFails(setDoc(doc(C.test.fr, 'frGrant/t1'), { g: [{ id: 'c', k: 'gold', n: 1000, t: 2 }] }), 'nor grants itself anything');
  await assertFails(setDoc(doc(C.admin.fr, 'frGrant/t1'), { g: [] }), 'nor does an admin, from a browser');
  for (const who of REFUSED) await assertFails(getDoc(doc(C[who].fr, 'frGrant/t1')), who);
});

test('the two databases are apart, and taking the holder’s copy away shuts the test account out at once', async () => {
  await seed('(default)', { 'nations/only-live': SEED });
  await seed(FR_DB, { 'nations/only-reach': SEED });
  const live = await getDoc(doc(C.test.fr, 'nations/only-live'));
  assert.equal(live.exists(), false, 'the Reach’s database does not hold the live records');
  assert.equal((await getDoc(doc(C.test.fr, 'nations/only-reach'))).exists(), true);
  assert.equal((await getDoc(doc(C.player.def, 'nations/only-reach'))).exists(), false, 'nor the live database the Reach’s');
  await assertSucceeds(setDoc(doc(C.test.fr, 'saveHealth/a'), health('t1', FR_REGION)));
  await drop(FR_DB, 'frRole/h1');
  await assertFails(getDoc(doc(C.test.fr, 'nations/only-reach')));
  await assertFails(setDoc(doc(C.test.fr, 'saveHealth/b'), health('t1', FR_REGION)));
  await assertFails(getDoc(doc(C.holderTest.fr, 'nations/only-reach')));
  /* the admin still comes in; the role given back opens it again */
  await assertSucceeds(getDoc(doc(C.admin.fr, 'nations/only-reach')));
  await seed(FR_DB, { 'frRole/h1': { t: 2, name: 'Holderland' } });
  await assertSucceeds(getDoc(doc(C.test.fr, 'nations/only-reach')));
  /* a copy in (default) opens nothing in the Reach: the wall looks in its own database */
  await drop(FR_DB, 'frRole/h1');
  await seed('(default)', { 'frRole/h1': { t: 2, name: 'Holderland' } });
  await assertFails(getDoc(doc(C.test.fr, 'nations/only-reach')));
});

/* A tester's bug report (docs/forbidden-reach.md, part 0 PR 14a): the Reach's own, written by the test account in
   the Reach's own database with a number that says where it came from, and wiped with the region at the end. */
test('a tester’s bug report is the Reach’s own, numbered FR-VIT and its number reserved as any other', async () => {
  const db = C.test.fr, now = serverTimestamp();
  const report = (extra = {}) => ({ by: 't1', ti: 'Nation: the map stayed blank', x: 'What happened:\nIt stayed blank.',
    where: 'nation', often: 'once', env: 'Report: The Forbidden Reach', t: now, st: 'new', name: 'Testerland', reg: FR_REGION, img: true, ...extra });
  const send = (as, id, { key = true, ...extra } = {}) => {
    const b = writeBatch(as);
    b.set(doc(as, 'bugs/' + id), report(extra));
    b.set(doc(as, 'bugImg/' + id), { d: 'AAAA', m: 'image/webp', w: 800, h: 600, by: 't1' });
    b.set(doc(as, 'blimits/t1'), { b: now });
    if (key) b.set(doc(as, 'bugTicketKeys/' + id), { t: now });
    return b.commit();
  };
  await assertFails(send(db, 'FR-VIT-8X1A', { key: false }), 'a number of the Reach is reserved like any other');
  await assertFails(send(db, 'FR-VIT-9ZZ2', { reg: 'meridian' }), 'and a report of the Reach names no real region');
  await assertSucceeds(send(db, 'FR-VIT-7Q2M'));
  const mine = await assertSucceeds(getDoc(doc(db, 'bugs/FR-VIT-7Q2M')));
  assert.equal(mine.get('reg'), FR_REGION);
  await assertSucceeds(getDoc(doc(C.admin.fr, 'bugs/FR-VIT-7Q2M')), 'the team reads it');
  await assertFails(getDoc(doc(C.holderTest.fr, 'bugs/FR-VIT-7Q2M')), 'another tester does not');
  /* the same report is nobody's business in the real world's database, whoever asks */
  for (const who of ['player', 'test', 'admin']) await assertFails(send(C[who].def, 'FR-VIT-5K3P'), 'not in (default): ' + who);
  assert.equal((await fetch(rest('(default)', 'bugs/FR-VIT-5K3P'), { headers: OWNER })).status, 404);
});

/* The team's answer to it (part 0 PR 14b): an admin, from their own tab, sets its status and note in the Reach's own
   database, with the letter that tells the tester and a line in its conversation, exactly as the portal does for a
   real report in (default). The tester reads the letter; nobody else does, and the tester cannot answer themself. */
test('the team answers a tester’s report in the Reach’s own database, and the letter that tells them is the Reach’s too', async () => {
  const now = serverTimestamp(), id = 'FR-VIT-4F1X';
  const b0 = writeBatch(C.test.fr);
  b0.set(doc(C.test.fr, 'bugs/' + id), { by: 't1', ti: 'Nation: the desk drew nothing', x: 'What happened:\nNothing.', where: 'issues', often: 'once',
    env: 'Report: The Forbidden Reach', t: now, st: 'new', name: 'Testerland', reg: FR_REGION, img: true });
  b0.set(doc(C.test.fr, 'bugImg/' + id), { d: 'AAAA', m: 'image/webp', w: 800, h: 600, by: 't1' });
  b0.set(doc(C.test.fr, 'blimits/t1'), { b: now });
  b0.set(doc(C.test.fr, 'bugTicketKeys/' + id), { t: now });
  await assertSucceeds(b0.commit());
  const answer = (as, st, note, uby) => {
    const b = writeBatch(as);
    b.update(doc(as, 'bugs/' + id), { st, note, ut: serverTimestamp(), uby, responseAt: null });
    b.set(doc(collection(as, 'bugLetters/t1/items')), { report: id, ti: 'Nation: the desk drew nothing', x: note, st, t: serverTimestamp() });
    b.set(doc(collection(as, 'bugThreads/' + id + '/items')), { by: uby, a: 's', x: 'Status: ' + st + (note ? '. ' + note : ''), t: serverTimestamp() });
    return b.commit();
  };
  await assertFails(answer(C.test.fr, 'fixed', 'I fixed it myself.', 't1'), 'a tester does not answer their own report');
  await assertFails(answer(C.holderTest.fr, 'fixed', 'Fixed.', 't7'), 'nor does another tester');
  await assertFails(answer(C.admin.fr, 'fixed', '', 'ad'), 'fixed needs a note, as at home');
  await assertSucceeds(answer(C.admin.fr, 'seen', '', 'ad'), 'the team confirms it');
  await assertSucceeds(answer(C.admin.fr, 'fixed', 'Fixed in the next build.', 'ad'), 'and marks it fixed, with a note');
  const letters = await assertSucceeds(getDocs(collection(C.test.fr, 'bugLetters/t1/items')));
  assert.deepEqual(letters.docs.map(d => d.get('st')).sort(), ['fixed', 'seen'], 'the tester reads both letters');
  assert.ok(letters.docs.some(d => d.get('x') === 'Fixed in the next build.'), 'with the team’s note');
  await assertSucceeds(getDocs(collection(C.test.fr, 'bugThreads/' + id + '/items')), 'and the conversation');
  await assertFails(getDocs(collection(C.holderTest.fr, 'bugLetters/t1/items')), 'another tester reads none of it');
  /* a reply from the team, a staff note and the Reach's own known bug: the team's, in the Reach */
  await assertSucceeds(setDoc(doc(C.admin.fr, 'bugStaff/' + id), { priority: 'High', assignee: 'Yalchen', notes: 'Desk empties after a reload.' }));
  await assertFails(getDoc(doc(C.test.fr, 'bugStaff/' + id)), 'which the tester never sees');
  await assertSucceeds(setDoc(doc(C.admin.fr, 'known/' + id), { ti: 'Confirmed issue ' + id, x: '', st: 'fixed', linked: true, t: serverTimestamp(), ut: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(C.test.fr, 'known/' + id)), 'the Reach’s own known bugs, which its testers read');
  /* none of it is in the real world's records */
  for (const p of ['bugs/' + id, 'known/' + id, 'bugStaff/' + id]) assert.equal((await fetch(rest('(default)', p), { headers: OWNER })).status, 404, p);
  assert.equal(((await (await fetch(rest('(default)', 'bugLetters/t1/items'), { headers: OWNER })).json()).documents || []).length, 0);
});

/* the Citadel Ares numbers (#785; functions/ca-config.js): in the Reach every part is on, so a test account whose holder
   has the role reads each part's numbers there, and writes none; nobody else gets past the wall */
test('the Citadel Ares numbers: in the Reach a test account reads every part’s, writes none; in (default) only an admin while off', async () => {
  const d = { v: 2, t: 1 };
  await seed(FR_DB, { 'caCfg/ca1': d, 'caCfg/di1': d, 'caCfgSrv/all': d });
  await seed('(default)', { 'caCfg/ca1': d });
  await assertSucceeds(getDoc(doc(C.test.fr, 'caCfg/ca1')));
  await assertSucceeds(getDoc(doc(C.test.fr, 'caCfg/di1')));
  await assertSucceeds(getDoc(doc(C.admin.fr, 'caCfg/ca1')));
  await assertFails(getDoc(doc(C.test.fr, 'caCfg/zz')), 'no such part, even in the Reach');
  await assertFails(setDoc(doc(C.test.fr, 'caCfg/ca1'), { v: 3 }));
  await assertFails(setDoc(doc(C.admin.fr, 'caCfg/ca1'), { v: 3 }), 'the server writes them, admins included');
  await assertFails(getDoc(doc(C.test.fr, 'caCfgSrv/all')), 'the server-only part is nobody’s');
  for (const who of REFUSED) await assertFails(getDoc(doc(C[who].fr, 'caCfg/ca1')), who + ' is outside the wall');
  await assertFails(getDoc(doc(C.test.def, 'caCfg/ca1')), 'a test account in the real database: the switch is off');
  await assertFails(getDoc(doc(C.player.def, 'caCfg/ca1')));
  await assertSucceeds(getDoc(doc(C.admin.def, 'caCfg/ca1')));
});
