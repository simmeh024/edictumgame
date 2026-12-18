// Military bases, on the emulators (functions/ca-bases.js, docs/ca-bases.md; #797):
//   - founding seals the base in the nation's ledger (a base entry at level 1), writes it where the nation alone reads it
//     and into its public summary, and counts it in the region's founding lock; the price is the config's, by number;
//   - the price must be set aside in the nation's saved record (n.cbe) under the payment's id, covering it, and each
//     payment founds one base only;
//   - the server keeps bases on land (the map's, or land the nation made), off free cities, and apart: a base on the hex,
//     one closer than bases.gap (this nation's or another's), two nations founding side by side at the same moment: one
//     base, the other refused;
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
/* the Forbidden Reach's grid and land: a hex by its row and column, and places where bases may stand on its real map */
const GRID = B.regionGrid('forbidden'), LAND = B.regionLand('forbidden'), at = (r, q) => r * GRID.cols + q;
/* the first block of land w columns wide and h rows high, from row r0 on: its corner {r, q}, and a hex in it by offset */
function block(w, h, r0 = 0) {
  for (let r = r0; r + h <= GRID.rows; r++) for (let q = 0; q + w <= GRID.cols; q++) {
    let ok = true;
    for (let i = 0; i < h && ok; i++) for (let j = 0; j < w && ok; j++) if (!LAND[at(r + i, q + j)]) ok = false;
    if (ok) return { r, q, c: (i, j) => at(r + i, q + j) };
  }
  throw new Error('no block of land ' + w + ' × ' + h);
}
const SEA = LAND.indexOf(0);
const UIDS = ['cabA', 'cabB', 'cabC'];
/* a nation's saved record, as nations/{uid} holds its shared half (JSON text in j), with a payment set aside */
let paid = 0;
const payId = () => 'cbTest' + String(++paid).padStart(6, '0');
const RICH = { timber: 99999, iron: 99999, goods: 99999 };
async function nation(d, uid, rec = {}, reg = 'forbidden') { await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, ...rec }) }); }
async function setAside(d, uid, r = RICH, rec = {}) { const id = payId(); await nation(d, uid, { ...rec, cbe: { id, r, t: Date.now() } }); return id; }
/* founding as the page does: the price set aside first (unless pay is given), then the op */
const found = async (uid, d, now) => B.caBaseOp(db, { uid }, { pay: d.pay || await setAside(db, uid), ...d }, now);
async function clean() {
  for (const d of [db, reach]) {
    for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); }
    for (const s of (await d.collection(B.BASE_REG).get()).docs) await s.ref.delete();
    for (const s of (await d.collection('freeCities').where('reg', '==', 'forbidden').get()).docs) await s.ref.delete();
  }
  await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
before(clean);
beforeEach(async () => {
  await clean();
  for (const u of UIDS) await nation(db, u);
});
after(clean);

test('founding: sealed in the ledger, the base written privately and publicly, counted in the region; the config’s price', async () => {
  const cfg = await C.caCfgLoad(), K = block(12, 1);
  const pay = await setAside(db, 'cabA');
  const r = await found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay }, 1000);
  assert.equal(r.ok, true);
  const { id, ...base } = r.base;
  assert.deepEqual(base, { c: K.c(0, 0), k: 'camp', w: 'Marrow', nm: 'Camp Marrow', lv: 1, at: 1000, p: B.basePrice(cfg.vals, 1), n: 1, pay, cv: cfg.v });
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
  assert.deepEqual(pub.bases, [{ id, hex: K.c(0, 0), lv: 1, nm: 'Camp Marrow' }]);
  assert.equal(pub.reg, 'forbidden');
  assert.equal((await db.doc(B.BASE_REG + '/forbidden').get()).get('n'), 1);
  /* the second costs the second price, and the summary holds both */
  const r2 = await found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent' });
  assert.deepEqual(r2.base.p, B.basePrice(cfg.vals, 2));
  assert.equal(r2.base.n, 2);
  assert.deepEqual((await db.doc('caPublic/cabA').get()).get('bases').map(b => b.nm), ['Camp Marrow', 'Fort Ardent']);
  assert.equal((await db.doc(B.BASE_REG + '/forbidden').get()).get('n'), 2);
});

test('the price: set aside in the saved record under the payment’s id, covering the base’s price, and once only', async () => {
  const cfg = await C.caCfgLoad(), K = block(12, 1), P1 = B.basePrice(cfg.vals, 1), P2 = B.basePrice(cfg.vals, 2);
  /* none set aside, another payment, a payment short of a material */
  await nation(db, 'cabA');
  await assert.rejects(found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay: payId() }), refused('ca_base_unpaid'));
  const other = await setAside(db, 'cabA');
  await assert.rejects(found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay: payId() }), refused('ca_base_unpaid'), 'not the payment set aside: ' + other);
  const short = await setAside(db, 'cabA', { ...P1, iron: P1.iron - 1 });
  await assert.rejects(found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay: short }), refused('ca_base_unpaid'));
  /* the record as the server writes it on a save: deflated, in z */
  const { deflateNation } = await import('../functions/nationtext.js');
  const pay = payId();
  await db.doc('nations/cabA').set({ reg: 'forbidden', name: 'Nation cabA', z: deflateNation(JSON.stringify({ name: 'Nation cabA', cbe: { id: pay, r: P1, t: 1 } })) });
  assert.equal((await found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay })).ok, true, 'exactly the price, in a deflated record');
  /* the same payment again (the page has not let it go yet): spent */
  await assert.rejects(found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent', pay }), refused('ca_base_spent'));
  /* the first base’s price is not enough for the second */
  const low = await setAside(db, 'cabA', P1);
  await assert.rejects(found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent', pay: low }), refused('ca_base_unpaid'));
  const ok = await setAside(db, 'cabA', P2);
  assert.equal((await found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent', pay: ok })).base.pay, ok);
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, 2, 'nothing written for a refusal');
  assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).n, 2);
});

test('on land: never at sea, unless the nation made the land; never on a free city or a settlement', async () => {
  const K = block(12, 1);
  assert.ok(SEA >= 0, 'the Reach has water');
  await assert.rejects(found('cabA', { c: SEA, k: 'camp', w: 'Marrow' }), refused('ca_base_sea'));
  /* a hex reclaimed from the sea, or raised as an island, by this nation's own record */
  for (const [rec, w] of [[{ rec: [{ c: SEA, t: 1 }] }, 'Marrow'], [{ isl: [{ c: SEA, t: 1, i: 2 }] }, 'Vigil']]) {
    await clean(); await nation(db, 'cabA');
    const pay = await setAside(db, 'cabA', RICH, rec);
    assert.equal((await found('cabA', { c: SEA, k: 'camp', w, pay })).ok, true, JSON.stringify(rec));
  }
  await clean(); await nation(db, 'cabA');
  await assert.rejects(found('cabA', { c: SEA, k: 'camp', w: 'Marrow', pay: await setAside(db, 'cabA', RICH, { rec: [{ c: SEA + 1, t: 1 }] }) }), refused('ca_base_sea'));
  for (const st of ['free', 'settle']) {
    await db.doc(`freeCities/forbidden_${K.c(0, 0)}`).set({ reg: 'forbidden', c: K.c(0, 0), st, nm: 'Freeport' });
    await assert.rejects(found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow' }), refused('ca_base_free'), st);
  }
  await db.doc(`freeCities/forbidden_${K.c(0, 0)}`).set({ reg: 'forbidden', c: K.c(0, 0), st: 'annexed', nm: 'Freeport' });
  assert.equal((await found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow' })).ok, true, 'held by a nation again: the game judges whose');
});

test('the summary keeps the title it had', async () => {
  await F.publicWrite(db, { uid: 'cabA', reg: 'forbidden', src: { bases: [], power: 5000 }, titles: [100, 1000, 10000, 100000, 1000000] });
  assert.equal((await db.doc('caPublic/cabA').get()).get('title'), 'regional');
  await found('cabA', { c: block(1, 1).c(0, 0), k: 'camp', w: 'Marrow' });
  assert.equal((await db.doc('caPublic/cabA').get()).get('title'), 'regional');
});

test('bases are kept apart: on the hex, closer than the gap, this nation’s or another’s; exactly the gap is enough', async () => {
  const gap = C.caCfgGet(await C.caCfgLoad(), B.BASE_CFG.gap), K = block(gap + 1, 1);
  await found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow' });
  await assert.rejects(found('cabA', { c: K.c(0, 0), k: 'fort', w: 'Ardent' }), refused('ca_base_taken'));
  await assert.rejects(found('cabA', { c: K.c(0, gap - 1), k: 'fort', w: 'Ardent' }), refused('ca_base_near'));
  await assert.rejects(found('cabB', { c: K.c(0, gap - 1), k: 'fort', w: 'Ardent' }), refused('ca_base_near'), 'a foreign base');
  await assert.rejects(found('cabB', { c: K.c(0, 0), k: 'fort', w: 'Ardent' }), refused('ca_base_taken'));
  const r = await found('cabB', { c: K.c(0, gap), k: 'fort', w: 'Ardent' });
  assert.equal(r.ok, true, 'exactly the gap away');
  assert.equal((await db.collection(`caForces/cabB/${B.BASE_KIND_COL}`).get()).size, 1);
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, 1, 'nothing written for a refusal');
  assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).n, 1);
});

test('two nations founding side by side at the same moment: one base, the other refused', async () => {
  const K = block(2, 2), pays = await Promise.all(['cabA', 'cabB', 'cabC'].map(u => setAside(db, u)));
  const got = await Promise.allSettled([found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay: pays[0] }), found('cabB', { c: K.c(0, 1), k: 'camp', w: 'Vigil', pay: pays[1] }), found('cabC', { c: K.c(1, 0), k: 'fort', w: 'Onyx', pay: pays[2] })]);
  assert.equal(got.filter(x => x.status === 'fulfilled').length, 1, JSON.stringify(got.map(x => x.status === 'fulfilled' ? 'ok' : code(x.reason) || x.reason.message)));
  assert.ok(got.filter(x => x.status === 'rejected').every(x => ['ca_base_near', 'ca_base_taken'].includes(code(x.reason))));
  assert.equal((await db.doc(B.BASE_REG + '/forbidden').get()).get('n'), 1);
});

test('refused: a name the nation has, a hex off the map, no base kind, word or payment, no nation, too many bases', async () => {
  const gap = C.caCfgGet(await C.caCfgLoad(), B.BASE_CFG.gap), K = block(40, 1);
  await found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow' });
  await assert.rejects(found('cabA', { c: K.c(0, 20), k: 'camp', w: 'Marrow' }), refused('ca_base_name'));
  const r = await found('cabB', { c: K.c(0, 20), k: 'camp', w: 'Marrow' });
  assert.equal(r.base.nm, 'Camp Marrow', 'another nation may have the same name');
  await assert.rejects(found('cabA', { c: GRID.cols * GRID.rows, k: 'camp', w: 'Vigil' }), refused('ca_base_map'));
  for (const d of [{ c: K.c(0, 30), k: 'air', w: 'Vigil' }, { c: K.c(0, 30), k: 'camp', w: 'Nowhere' }, { c: -4, k: 'camp', w: 'Vigil' }, {}])
    await assert.rejects(found('cabA', d), refused('ca_base_bad'), JSON.stringify(d));
  await assert.rejects(B.caBaseOp(db, { uid: 'cabA' }, { c: K.c(0, 30), k: 'camp', w: 'Vigil' }), refused('ca_base_bad'), 'no payment');
  await db.doc('nations/cabC').delete();
  await assert.rejects(B.caBaseOp(db, { uid: 'cabC' }, { c: K.c(0, 30), k: 'camp', w: 'Vigil', pay: payId() }), refused('ca_base_nation'));
  await assert.rejects(B.caBaseOp(db, null, { c: K.c(0, 30), k: 'camp', w: 'Vigil', pay: payId() }), e => e.code === 'unauthenticated');
  /* up to MAX_BASES: land hexes far enough apart, away from cabB's */
  const spots = [], far = c => [K.c(0, 0), K.c(0, 20), ...spots].every(x => B.hexDistIn(x, c, GRID.cols) >= gap);
  for (let c = 0; c < LAND.length && spots.length < F.MAX_BASES; c++) if (LAND[c] && far(c)) spots.push(c);
  for (let i = 1; i < F.MAX_BASES; i++) await found('cabA', { c: spots[i - 1], k: 'camp', w: B.BASE_WORDS[10 + i] });
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, F.MAX_BASES);
  await assert.rejects(found('cabA', { c: spots[F.MAX_BASES - 1], k: 'camp', w: 'Onyx' }), refused('ca_base_max'));
  assert.equal((await db.doc('caPublic/cabA').get()).get('bases').length, F.MAX_BASES, 'the summary shows them all');
});

test('a real region’s nation, while ca1 is off: refused, nothing written', async () => {
  await nation(db, 'cabA', {}, 'meridian');
  await assert.rejects(found('cabA', { c: at(10, 10), k: 'camp', w: 'Marrow', pay: payId() }), refused('ca_off'));
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, 0);
  assert.equal((await db.doc('caPublic/cabA').get()).exists, false);
  assert.equal((await L.ledgerRef(db, 'cabA').get()).exists, false);
  /* through the callable: the gate refuses it before anything is read */
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable base' });
  try {
    await assert.rejects(call(u, 'civic', { op: 'caBase', c: 5, k: 'camp', w: 'Marrow', pay: payId() }), e => e.code === 'ca_off');
    assert.equal((await db.collection(`caForces/${u.uid}/${B.BASE_KIND_COL}`).get()).size, 0);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

test('a test account founds through the civic callable, in the Forbidden Reach’s own database and nowhere else', async () => {
  const holder = await user(), t = await user({ frt: holder.uid }), K = block(2, 1);
  const pay = payId();
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach base', j: JSON.stringify({ name: 'Reach base', cbe: { id: pay, r: RICH, t: 1 } }) });
  try {
    await assert.rejects(call(t, 'civic', { op: 'caBase', c: K.c(0, 0), k: 'fort', w: 'Ardent', pay: payId() }), e => e.code === 'ca_base_unpaid');
    const r = await call(t, 'civic', { op: 'caBase', c: K.c(0, 0), k: 'fort', w: 'Ardent', pay });
    assert.equal(r.ok, true); assert.equal(r.base.nm, 'Fort Ardent');
    assert.ok((await reach.doc(`caForces/${t.uid}/${B.BASE_KIND_COL}/${r.base.id}`).get()).exists);
    assert.deepEqual((await reach.doc('caPublic/' + t.uid).get()).get('bases').map(b => b.hex), [K.c(0, 0)]);
    assert.ok(L.ledgerHead((await L.ledgerRef(reach, t.uid).get()).data()).lv.base[r.base.id] === 1);
    for (const p of [`caForces/${t.uid}/${B.BASE_KIND_COL}/${r.base.id}`, 'caPublic/' + t.uid, 'caLedger/' + t.uid])
      assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
    await assert.rejects(call(t, 'civic', { op: 'caBase', c: K.c(0, 1), k: 'camp', w: 'Vigil', pay: payId() }), e => e.code === 'ca_base_near');
  } finally {
    await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete();
  }
});
