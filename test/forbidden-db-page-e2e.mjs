// The page's prototype of the Forbidden Reach's own database (src/shim.js, window.__edictum.frDb; docs/forbidden-reach.md
// › Where the region's data lives; part 0, PR 4), on the emulators: the page reaches the database forbidden through the
// compat SDK's provider, beside its own (default), and nothing in the game uses it yet. The emulator loads firebase.json's
// rules for (default) only, so this puts firestore.forbidden.rules (tools/forbidden-rules.mjs) on forbidden, as Deploy
// does with firebase.forbidden.json. Then, in a real game page:
//   - a player is refused at the Reach's wall through frDb, where the same read of (default) is let in;
//   - a test account (the claim frt, its holder's copy of the role in forbidden) reads the Reach's copy of a nation through
//     frDb and the real one through the page's own database, and writes a record naming the Forbidden Reach to forbidden
//     alone (the real rules refuse it in (default));
//   - frDb gives one instance for the app, never the page's own, and the page's own database still answers.
//   npm run test:forbidden-db-page
import { readFileSync } from 'node:fs';
import { player, open, found, check, finish, setClaims, clearEmulators, sleep, until, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const docs = db => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/`;
/* past the rules (the Firestore emulator takes "Bearer owner" as an admin credential) */
const get = (db, path) => fetch(docs(db) + path, { headers: OWNER }).then(async r => (r.status === 200 ? r.json() : null));
const put = (db, path, fields) => fetch(docs(db) + path, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields }) }).then(r => r.status);

await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } })
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const H = await player('holder'), T = await player('tester');
/* every request each page makes to the database forbidden: none from the holder's, as no player's game uses it */
const reach = { H: [], T: [] }, watch = (p, k) => p.on('request', r => { if (/databases(\/|%2F)forbidden\b/i.test(r.url())) reach[k].push(r.url().slice(0, 160)); });
watch(H, 'H'); watch(T, 'T');
const uidH = await open(H); await found(H, 'Holderland');
const uidT = await open(T);
check('two players, signed in', !!uidH && !!uidT && uidH !== uidT);

/* in the page: the prototype, the page's own database, and what each answers (an error's code, or the data) */
const inPage = (p, fn, arg) => p.evaluate(fn, arg);
const answer = 'async ({ via, op, path, data }) => {' +
  ' const db = via === "fr" ? window.__edictum.frDb() : firebase.app().firestore();' +
  ' try {' +
  '   if (op === "get") { const s = await db.doc(path).get(); return { ok: true, exists: s.exists, data: s.exists ? { name: s.get("name") } : null }; }' +
  '   const F = firebase.firestore, now = Date.now();' +
  '   await db.doc(path).set({ ...data, t: F.FieldValue.serverTimestamp(), expiresAt: F.Timestamp.fromMillis(now + 86400000) });' +
  '   return { ok: true };' +
  ' } catch (e) { return { ok: false, code: e && e.code }; } }';
const ask = (p, via, op, path, data = null) => p.evaluate(`(${answer})(${JSON.stringify({ via, op, path, data })})`);
const health = (uid, reg) => ({ uid, reg, device: 'Desktop', status: 'synced', revision: 0, pending: false, conflicts: 0, error: '' });

/* ── 1. the prototype is there, one instance for the app, never the page's own ── */
const shape = await inPage(T, () => {
  const fr = window.__edictum.frDb(), own = firebase.app().firestore();
  return { has: !!fr, same: fr === window.__edictum.frDb(), own: fr === own, compat: fr instanceof firebase.firestore.Firestore, app: fr && fr.app === firebase.app() };
});
check('frDb gives a compat Firestore of the page’s app', shape.has && shape.compat && shape.app, JSON.stringify(shape));
check('the same one each time, and not the page’s own database', shape.same && !shape.own, JSON.stringify(shape));

/* ── 2. a player: refused at the wall ── */
await put('forbidden', 'nations/' + uidH, { name: { stringValue: 'Holderland of the Reach' }, reg: { stringValue: 'forbidden' } });
let own = await ask(T, 'own', 'get', 'nations/' + uidH), fr = await ask(T, 'fr', 'get', 'nations/' + uidH);
check('the page’s own database: anyone reads a nation', own.ok && own.exists && own.data.name === 'Holderland', JSON.stringify(own).slice(0, 200));
check('through frDb, the same read is refused: the Reach’s wall, so the Reach’s database', !fr.ok && fr.code === 'permission-denied', JSON.stringify(fr));
fr = await ask(T, 'fr', 'set', 'saveHealth/' + uidT + '_fr4', health(uidT, 'forbidden'));
check('and so is a write', !fr.ok && fr.code === 'permission-denied', JSON.stringify(fr));

/* ── 3. a test account: its holder's copy of the role in forbidden (functions/forbidden.js), the claim frt on its token ── */
await put('forbidden', 'frRole/' + uidH, { by: { stringValue: 'e2e' } });
check('the claim frt', (await setClaims(uidT, { frt: uidH })) === 200);
check('comes with the next token', await inPage(T, async () => (await firebase.auth().currentUser.getIdTokenResult(true)).claims.frt) === uidH);
await sleep(300);
fr = await ask(T, 'fr', 'get', 'nations/' + uidH);
own = await ask(T, 'own', 'get', 'nations/' + uidH);
check('through frDb, the Reach’s copy of the nation', fr.ok && fr.exists && fr.data.name === 'Holderland of the Reach', JSON.stringify(fr).slice(0, 200));
check('through the page’s own database, still the real one', own.ok && own.exists && own.data.name === 'Holderland', JSON.stringify(own).slice(0, 200));
fr = await ask(T, 'fr', 'set', 'saveHealth/' + uidT + '_fr4', health(uidT, 'forbidden'));
check('a record naming the Forbidden Reach, written through frDb', fr.ok, JSON.stringify(fr));
check('lands in forbidden', await until(async () => !!(await get('forbidden', 'saveHealth/' + uidT + '_fr4')), 5000));
check('and not in (default)', !(await get('(default)', 'saveHealth/' + uidT + '_fr4')));
own = await ask(T, 'own', 'set', 'saveHealth/' + uidT + '_fr4b', health(uidT, 'forbidden'));
check('the same record, written to the page’s own database, is refused there (the real rules name real regions)', !own.ok && own.code === 'permission-denied', JSON.stringify(own));

/* ── 4. the game is as it was ── */
const after = await inPage(T, () => ({ same: window.__edictum.frDb() === window.__edictum.frDb(), own: window.__edictum.frDb() !== firebase.app().firestore() }));
check('still one instance, beside the page’s own', after.same && after.own);
own = await ask(H, 'own', 'get', 'nations/' + uidH);
check('the holder’s game reads its own nation from (default)', own.ok && own.data.name === 'Holderland');
check('the tester’s page went to forbidden for what it asked through frDb (so the watch sees such requests)', reach.T.length > 0);
check('the holder’s game, founding and playing, never asked the database forbidden for anything', reach.H.length === 0, reach.H.join(' '));

await finish();
