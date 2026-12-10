// The Forbidden Reach, part 0 PR 9a (docs/forbidden-reach.md > "9. The region clock"): the clock through the referee,
// on the emulators. The clock itself is proved in test/region-clock.test.mjs; what this test asks is whether a siege
// really is four times as quick in the Reach and untouched in a real region:
//   - a siege the referee writes for a test account is stamped with real time, as every stamp in both databases is,
//     and stands ready a day of the region's own time later, which is six hours of the tester's afternoon;
//   - the same siege in a real region waits its full day, as it always has;
//   - a city siege, which the people of the hex time, likewise: half an hour of the Reach's time is seven and a half
//     minutes of anyone else's, and the hold after it is ready is a quarter too.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const REG = 'mistral', HOUR = 3600000, DAY = 86400000;

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const { FR_SPEED, FR_REGION, regionMs } = await import('../functions/forbidden.js');
/* a span of the Reach's own time, in real milliseconds, as the server asks for it in a test account's call */
const span = ms => regionMs(FR_REGION, ms);
const { SIEGE_MS, SIEGE_MAX, siegeReady, csgMs, csgReady, csgLive, CSG_HOLD } = await import('../functions/war-rules.js');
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
/* a test account of a holder, as frEnter makes one: the claims and nothing else */
const testOf = holder => user({ frt: holder.uid, frr: 1 });
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '203.0.113.' + (1 + (u.uid.charCodeAt(0) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
/* a founding, as src/shim.js sends it */
function saveOf(u, name, reg) {
  const nation = { reg, name, pop: 5, claims: [] };
  return { op: 'save', sid: sid(), rev: 0, zip: 1, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: Date.now() - 1000 }, rk: [],
    record: { j: JSON.stringify(nation), reg, name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } };
}
/* a nation that declared a war of conquest on u, with a capital to besiege: the record's JSON beside the headline
   numbers, as src/shim.js saves it (test/referee.test.mjs nation), written straight into its own database */
async function foeOf(db, u, reg, id, name) {
  const now = Date.now();
  const rec = { name, reg, capital: 'Adler', pretitle: 'Grand Duchy', leader: 'Duchess', founded: now - 30 * DAY, pop: 12.345,
    cities: [{ c: 50, p: 0.4, nm: 'Adler' }, { c: 52, p: 0.4, nm: 'Oster' }], wars: { [u.uid]: { t: now - 30 * HOUR, g: 'c' } } };
  await db.doc('nations/' + id).set({ v: 1, j: JSON.stringify(rec), reg, name, updatedAt: now, ts: new Date(), pop: 12.345, army: 5, cl: 0 });
  return id;
}
/* both regions open, whichever database is asked */
before(async () => {
  await real.doc('regionStatus/' + REG).set({ enabled: true, mode: 'open' }, { merge: true });
  await reach.doc('regionStatus/' + FR_REGION).set({ enabled: true, mode: 'open' }, { merge: true });
});

test('a siege in the Forbidden Reach is ready in six hours, and in a real region in a day', async () => {
  const holder = await user(), T = await testOf(holder), P = await user();
  await call(T, 'civic', saveOf(T, 'Clockland', FR_REGION));
  await call(P, 'civic', saveOf(P, 'Realland', REG));
  const frFoe = await foeOf(reach, T, FR_REGION, 'frclock_foe', 'Vesad'), reFoe = await foeOf(real, P, REG, 'frclock_foe', 'Vesad');

  const s = await call(T, 'referee', { op: 'siege', d: frFoe, c: 50 });
  assert.equal(s.ok, true, JSON.stringify(s));
  const at = Date.now();
  /* stamped with real time: the game, the server and the jobs all read these stamps, so there is only one clock */
  assert.ok(Math.abs(s.doc.t - at) < 30000, `stamped ${s.doc.t - at}ms from now`);
  /* the waiting is what the Reach shortens: a day of its own time is six hours of the tester's afternoon */
  assert.equal(siegeReady(s.doc) - s.doc.t, SIEGE_MS, 'a day of the region\'s own time');
  const wait = siegeReady(s.doc, span) - at;
  assert.ok(Math.abs(wait - 6 * HOUR) < 30000, `six real hours, not ${Math.round(wait / 60000)} minutes`);
  assert.equal(span(SIEGE_MAX), 18 * HOUR, 'and the assault may come for eighteen, not seventy-two');

  /* the same siege in a real region: its full day */
  const r = await call(P, 'referee', { op: 'siege', d: reFoe, c: 50 });
  assert.equal(r.ok, true, JSON.stringify(r));
  const now = Date.now();
  assert.ok(Math.abs(r.doc.t - now) < 30000, 'stamped with real time');
  assert.ok(Math.abs(siegeReady(r.doc) - now - DAY) < 30000, 'and ready a real day later');
  assert.equal(FR_SPEED, 4, 'four times, which is what the six hours are a quarter of');
  /* what the two databases hold is what came back */
  assert.equal((await reach.doc('sieges/' + s.id).get()).get('t'), s.doc.t);
  assert.equal((await real.doc('sieges/' + r.id).get()).get('t'), r.doc.t);
});

test('a city siege is timed by its people, and the Reach counts their time four times as fast', async () => {
  const holder = await user(), T = await testOf(holder), P = await user();
  await call(T, 'civic', saveOf(T, 'Cityland', FR_REGION));
  await call(P, 'civic', saveOf(P, 'Realcity', REG));
  const frFoe = await foeOf(reach, T, FR_REGION, 'frclock_city', 'Carda'), reFoe = await foeOf(real, P, REG, 'frclock_city', 'Carda');
  const ask = (u, d) => call(u, 'referee', { op: 'csiege', d, c: 52, p: 0.4, cn: 'Oster' });

  const s = await ask(T, frFoe), at = Date.now();
  assert.equal(s.ok, true, JSON.stringify(s));
  assert.equal(s.doc.ms, csgMs(0.4), 'half an hour for a city of under a million, kept as the region\'s own span');
  assert.ok(Math.abs(s.doc.t - at) < 30000, 'stamped with real time');
  const wait = csgReady(s.doc, span) - at;
  assert.ok(Math.abs(wait - 7.5 * 60000) < 30000, `seven and a half real minutes, not ${Math.round(wait / 1000)}s`);
  /* the siege stands its hold after it is ready, a quarter as long in there */
  assert.equal(csgLive(s.doc, at + span(30 * 60000 + CSG_HOLD) + 1000, span), false, 'the hold is a quarter too');
  assert.equal(csgLive(s.doc, at + span(30 * 60000) + 1000, span), true, 'and it stands while it lasts');

  const r = await ask(P, reFoe), now = Date.now();
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.ok(Math.abs(csgReady(r.doc) - now - 30 * 60000) < 30000, 'a real half hour in a real region');
  assert.equal(csgLive(r.doc, now + 30 * 60000 + CSG_HOLD - 1000), true, 'held its full day there');
});
