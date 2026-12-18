// Military bases, on the emulators (functions/ca-bases.js, docs/ca-bases.md; #797):
//   - founding seals the base in the nation's ledger (a base entry at level 1), writes it where the nation alone reads it
//     and into its public summary, and counts it in the region's founding lock; the price is the config's, by number;
//   - the server keeps bases apart: a base on the hex, one closer than bases.gap (this nation's or another's), two
//     nations founding side by side at the same moment: one base, the other refused;
//   - and refuses what is not a base: a name the nation has, a hex off the map, a kind or word that is not one, no
//     nation, more bases than a nation may hold;
//   - through the civic callable: a test account founds in the Forbidden Reach's own database and nowhere else; a real
//     region's nation is refused (ca_off) while ca1 is off, and nothing is written.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const B = await import('../functions/ca-bases.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const db = DB.defaultDb(), reach = DB.frDb();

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
const code = e => e && e.details && e.details.code;
const refused = c => e => code(e) === c || e.code === c;
/* the Forbidden Reach's grid: a hex by its row and column */
const GRID = B.regionGrid('forbidden'), at = (r, q) => r * GRID.cols + q;
const UIDS = ['cabA', 'cabB', 'cabC'];
const found = (uid, d, now) => B.caBaseOp(db, { uid }, d, now);
async function clean() {
  for (const d of [db, reach]) {
    for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); }
    for (const s of (await d.collection(B.BASE_REG).get()).docs) await s.ref.delete();
  }
  await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
before(clean);
beforeEach(async () => {
  await clean();
  for (const u of UIDS) await db.doc('nations/' + u).set({ reg: 'forbidden', name: 'Nation ' + u });
});
after(clean);

test('founding: sealed in the ledger, the base written privately and publicly, counted in the region; the config’s price', async () => {
  const cfg = await C.caCfgLoad();
  const r = await found('cabA', { c: at(40, 40), k: 'camp', w: 'Marrow' }, 1000);
  assert.equal(r.ok, true);
  const { id, ...base } = r.base;
  assert.deepEqual(base, { c: at(40, 40), k: 'camp', w: 'Marrow', nm: 'Camp Marrow', lv: 1, at: 1000, p: B.basePrice(cfg.vals, 1), n: 1, cv: cfg.v });
  assert.deepEqual(base.p, { timber: 225, iron: 145, goods: 25 }, 'the first base’s, as the config sets it');
  const doc = (await db.doc(`caForces/cabA/${B.BASE_KIND_COL}/${id}`).get()).data();
  assert.deepEqual({ ...doc, t: 0 }, { ...base, v: 1, t: 0, reg: 'forbidden' });
  const head = L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data());
  assert.equal(head.n, 1); assert.equal(r.sealed, 1);
  assert.deepEqual(head.lv.base, { [id]: 1 }, 'a base entry, at level 1');
  const E = await L.ledgerEntries(db, 'cabA');
  assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds');
  assert.deepEqual(E.entries.map(e => [e.k, e.x, e.v, e.o]), [['base', id, 1, 'caBase']]);
  const pub = (await db.doc('caPublic/cabA').get()).data();
  assert.deepEqual(pub.bases, [{ id, hex: at(40, 40), lv: 1, nm: 'Camp Marrow' }]);
  assert.equal(pub.reg, 'forbidden');
  assert.equal((await db.doc(B.BASE_REG + '/forbidden').get()).get('n'), 1);
  /* the second costs the second price, and the summary holds both */
  const r2 = await found('cabA', { c: at(40, 50), k: 'fort', w: 'Ardent' });
  assert.deepEqual(r2.base.p, B.basePrice(cfg.vals, 2));
  assert.equal(r2.base.n, 2);
  assert.deepEqual((await db.doc('caPublic/cabA').get()).get('bases').map(b => b.nm), ['Camp Marrow', 'Fort Ardent']);
  assert.equal((await db.doc(B.BASE_REG + '/forbidden').get()).get('n'), 2);
});

test('the summary keeps the title it had', async () => {
  await F.publicWrite(db, { uid: 'cabA', reg: 'forbidden', src: { bases: [], power: 5000 }, titles: [100, 1000, 10000, 100000, 1000000] });
  assert.equal((await db.doc('caPublic/cabA').get()).get('title'), 'regional');
  await found('cabA', { c: at(40, 40), k: 'camp', w: 'Marrow' });
  assert.equal((await db.doc('caPublic/cabA').get()).get('title'), 'regional');
});

test('bases are kept apart: on the hex, closer than the gap, this nation’s or another’s; exactly the gap is enough', async () => {
  const gap = C.caCfgGet(await C.caCfgLoad(), B.BASE_CFG.gap);
  await found('cabA', { c: at(60, 60), k: 'camp', w: 'Marrow' });
  await assert.rejects(found('cabA', { c: at(60, 60), k: 'fort', w: 'Ardent' }), refused('ca_base_taken'));
  await assert.rejects(found('cabA', { c: at(60, 60 + gap - 1), k: 'fort', w: 'Ardent' }), refused('ca_base_near'));
  await assert.rejects(found('cabB', { c: at(60, 60 + gap - 1), k: 'fort', w: 'Ardent' }), refused('ca_base_near'), 'a foreign base');
  await assert.rejects(found('cabB', { c: at(60, 60), k: 'fort', w: 'Ardent' }), refused('ca_base_taken'));
  const r = await found('cabB', { c: at(60, 60 + gap), k: 'fort', w: 'Ardent' });
  assert.equal(r.ok, true, 'exactly the gap away');
  assert.equal((await db.collection(`caForces/cabB/${B.BASE_KIND_COL}`).get()).size, 1);
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, 1, 'nothing written for a refusal');
  assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).n, 1);
});

test('two nations founding side by side at the same moment: one base, the other refused', async () => {
  const got = await Promise.allSettled([found('cabA', { c: at(80, 80), k: 'camp', w: 'Marrow' }), found('cabB', { c: at(80, 81), k: 'camp', w: 'Vigil' }), found('cabC', { c: at(81, 80), k: 'fort', w: 'Onyx' })]);
  assert.equal(got.filter(x => x.status === 'fulfilled').length, 1, JSON.stringify(got.map(x => x.status === 'fulfilled' ? 'ok' : code(x.reason) || x.reason.message)));
  assert.ok(got.filter(x => x.status === 'rejected').every(x => ['ca_base_near', 'ca_base_taken'].includes(code(x.reason))));
  assert.equal((await db.doc(B.BASE_REG + '/forbidden').get()).get('n'), 1);
});

test('refused: a name the nation has, a hex off the map, no base kind or word, no nation, too many bases', async () => {
  await found('cabA', { c: at(100, 10), k: 'camp', w: 'Marrow' });
  await assert.rejects(found('cabA', { c: at(100, 30), k: 'camp', w: 'Marrow' }), refused('ca_base_name'));
  const r = await found('cabB', { c: at(100, 30), k: 'camp', w: 'Marrow' });
  assert.equal(r.base.nm, 'Camp Marrow', 'another nation may have the same name');
  await assert.rejects(found('cabA', { c: GRID.cols * GRID.rows, k: 'camp', w: 'Vigil' }), refused('ca_base_map'));
  for (const d of [{ c: at(100, 50), k: 'air', w: 'Vigil' }, { c: at(100, 50), k: 'camp', w: 'Nowhere' }, { c: -4, k: 'camp', w: 'Vigil' }, {}])
    await assert.rejects(found('cabA', d), refused('ca_base_bad'), JSON.stringify(d));
  await db.doc('nations/cabC').delete();
  await assert.rejects(found('cabC', { c: at(100, 70), k: 'camp', w: 'Vigil' }), refused('ca_base_nation'));
  await assert.rejects(B.caBaseOp(db, null, { c: at(100, 70), k: 'camp', w: 'Vigil' }), e => e.code === 'unauthenticated');
  for (let i = 1; i < F.MAX_BASES; i++) await found('cabA', { c: at(120, 10 + i * 4), k: 'camp', w: B.BASE_WORDS[10 + i] });
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, F.MAX_BASES);
  await assert.rejects(found('cabA', { c: at(140, 10), k: 'camp', w: 'Onyx' }), refused('ca_base_max'));
  assert.equal((await db.doc('caPublic/cabA').get()).get('bases').length, F.MAX_BASES, 'the summary shows them all');
});

test('a real region’s nation, while ca1 is off: refused, nothing written', async () => {
  await db.doc('nations/cabA').set({ reg: 'meridian', name: 'Meridian base' });
  await assert.rejects(found('cabA', { c: at(10, 10), k: 'camp', w: 'Marrow' }), refused('ca_off'));
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, 0);
  assert.equal((await db.doc('caPublic/cabA').get()).exists, false);
  assert.equal((await L.ledgerRef(db, 'cabA').get()).exists, false);
  /* through the callable: the gate refuses it before anything is read */
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable base' });
  try {
    await assert.rejects(call(u, 'civic', { op: 'caBase', c: 5, k: 'camp', w: 'Marrow' }), e => e.code === 'ca_off');
    assert.equal((await db.collection(`caForces/${u.uid}/${B.BASE_KIND_COL}`).get()).size, 0);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

test('a test account founds through the civic callable, in the Forbidden Reach’s own database and nowhere else', async () => {
  const holder = await user(), t = await user({ frt: holder.uid });
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach base' });
  try {
    const r = await call(t, 'civic', { op: 'caBase', c: at(30, 30), k: 'fort', w: 'Ardent' });
    assert.equal(r.ok, true); assert.equal(r.base.nm, 'Fort Ardent');
    assert.ok((await reach.doc(`caForces/${t.uid}/${B.BASE_KIND_COL}/${r.base.id}`).get()).exists);
    assert.deepEqual((await reach.doc('caPublic/' + t.uid).get()).get('bases').map(b => b.hex), [at(30, 30)]);
    assert.ok(L.ledgerHead((await L.ledgerRef(reach, t.uid).get()).data()).lv.base[r.base.id] === 1);
    for (const p of [`caForces/${t.uid}/${B.BASE_KIND_COL}/${r.base.id}`, 'caPublic/' + t.uid, 'caLedger/' + t.uid])
      assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
    await assert.rejects(call(t, 'civic', { op: 'caBase', c: at(30, 31), k: 'camp', w: 'Vigil' }), e => e.code === 'ca_base_near');
  } finally {
    await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete();
  }
});
