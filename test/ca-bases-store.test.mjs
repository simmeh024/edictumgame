// Military bases, on the emulators (functions/ca-bases.js, docs/ca-bases.md; #797):
//   - founding seals the base in the nation's ledger (a base entry at level 1), writes it where the nation alone reads it
//     and into its public summary, and with it on the region's base map (#1200, test/ca-base-map-store.test.mjs); the price is the config's, by number; the
//     base comes with its starter division (#820), in the army record and the ledger (its rules: test/ca-starter.test.mjs);
//   - the price must be set aside in the nation's saved record (n.cbe) under the payment's id, covering it, and each
//     payment founds one base only;
//   - the server keeps bases on land (the map's, or land the nation made), off free cities, and apart: a base on the hex,
//     one closer than bases.gap (this nation's or another's), two nations founding side by side at the same moment: one
//     base, the other refused;
//   - and refuses what is not a base: a name the nation has, a hex off the map, a kind or word that is not one, no
//     nation, more bases than a nation may hold;
//   - through the civic callable: a test account founds in the Forbidden Reach's own database and nowhere else; a real
//     region's nation is refused (ca_off) while ca1 is off, and nothing is written;
//   - how many (#798, functions/ca-base-levels.js): one from 10 million people, two from 25, three from 50, four from
//     100, one each for a General Staff and High Command, read from the saved record; Muster Day's base not counted;
//   - each upgrade, Outpost to Command Base: its price set aside (gold bars from Fort), its hours on the region's clock,
//     a due event the resolver handles at its end (the level sealed in the ledger, the base and its summary written
//     again), and every refusal: busy, at the top, spent, unpaid, not its own, a real region's.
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
const BM = await import('../functions/ca-base-map.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const V = await import('../functions/ca-base-levels.js');
const R = await import('../functions/ca-resolver.js');
const db = DB.defaultDb(), reach = DB.frDb();
/* a base's days of morale (#804, test/ca-upkeep-store.test.mjs) fall due between what these tests wait for: left out */
const own = l => (l || []).filter(e => e.k !== 'morale');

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
const RICH = { timber: 99999, iron: 99999, goods: 99999, gold: 999 };
/* a nation of 500 million people with High Command (a General Staff retooled to tier II): it may hold six bases, the
   most there are (functions/ca-base-levels.js basesAllowed reads the saved record) */
const HQ = (tr = 2) => ({ id: 'hq', c: 0, b: [{ k: 'staffhq', d: 1, ...(tr >= 2 ? { tr: 2 } : {}) }] });
const BIG = () => ({ pop: 500, popAt: Date.now(), pk: 500, cities: [HQ()] });
async function nation(d, uid, rec = {}, reg = 'forbidden') { await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, ...BIG(), ...rec }) }); }
async function setAside(d, uid, r = RICH, rec = {}) { const id = payId(); await nation(d, uid, { ...rec, cbe: { id, r, t: Date.now() } }); return id; }
/* founding as the page does: the price set aside first (unless pay is given), then the op */
const found = async (uid, d, now) => B.caBaseOp(db, { uid }, { pay: d.pay || await setAside(db, uid), ...d }, now);
async function clean() {
  for (const d of [db, reach]) {
    for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); }
    for (const s of (await d.collection(BM.CA_BASE_MAP).get()).docs) await s.ref.delete();
    for (const s of (await d.collection('freeCities').where('reg', '==', 'forbidden').get()).docs) await s.ref.delete();
    for (const s of (await d.collection(R.CA_DUE).get()).docs) await s.ref.delete();
    await d.recursiveDelete(R.resRef(d, 'forbidden'));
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

test('founding: sealed in the ledger, the base written privately and publicly, and on the region’s base map; the config’s price', async () => {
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
  assert.equal(head.n, 4); assert.equal(r.sealed, 4);
  assert.deepEqual(head.lv.base, { [id]: 1 }, 'a base entry, at level 1');
  const E = await L.ledgerEntries(db, 'cabA');
  assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds');
  assert.deepEqual(E.entries.map(e => [e.k, e.x || e.m, e.v ?? e.c, e.o]), [['base', id, 1, 'caBase'], ['build', 'boltRifle', 20, 'caBase'], ['build', 'landship', 10, 'caBase'], ['div', r.starter.div, 'form', 'caBase']]);
  const army = (await F.forcesRef(db, 'cabA').get()).data();
  assert.deepEqual([Object.keys(army.div), army.div[r.starter.div].b, army.div[r.starter.div].s.map(s => [s.m, s.u]), army.rv, army.reg], [[r.starter.div], id, [['boltRifle', { 1: 20 }], ['landship', { 1: 10 }]], 1, 'forbidden'], 'its starter division, in the army record');
  const pub = (await db.doc('caPublic/cabA').get()).data();
  assert.deepEqual(pub.bases, [{ id, hex: K.c(0, 0), lv: 1, nm: 'Camp Marrow' }]);
  assert.equal(pub.reg, 'forbidden');
  assert.deepEqual((await BM.mapRef(db, 'forbidden').get()).get('n').cabA.bases, pub.bases);
  /* the second costs the second price, and the summary holds both */
  const r2 = await found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent' });
  assert.deepEqual(r2.base.p, B.basePrice(cfg.vals, 2));
  assert.equal(r2.base.n, 2);
  assert.deepEqual((await db.doc('caPublic/cabA').get()).get('bases').map(b => b.nm), ['Camp Marrow', 'Fort Ardent']);
  assert.equal((await BM.mapRef(db, 'forbidden').get()).get('n').cabA.bases.length, 2);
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
  await db.doc('nations/cabA').set({ reg: 'forbidden', name: 'Nation cabA', z: deflateNation(JSON.stringify({ name: 'Nation cabA', ...BIG(), cbe: { id: pay, r: P1, t: 1 } })) });
  assert.equal((await found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay })).ok, true, 'exactly the price, in a deflated record');
  /* the same payment again (the page has not let it go yet): spent */
  await assert.rejects(found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent', pay }), refused('ca_base_spent'));
  /* the first base’s price is not enough for the second */
  const low = await setAside(db, 'cabA', P1);
  await assert.rejects(found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent', pay: low }), refused('ca_base_unpaid'));
  const ok = await setAside(db, 'cabA', P2);
  assert.equal((await found('cabA', { c: K.c(0, 10), k: 'fort', w: 'Ardent', pay: ok })).base.pay, ok);
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, 2, 'nothing written for a refusal');
  assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).n, 8, 'two foundings, two starter divisions');
  assert.deepEqual(L.ledgerCounts(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data())), { boltRifle: { 1: 40 }, landship: { 1: 20 } });
});

test('on land: never at sea, unless the nation made the land; never on a free city', async () => {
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
  await db.doc(`freeCities/forbidden_${K.c(0, 0)}`).set({ reg: 'forbidden', c: K.c(0, 0), st: 'free', nm: 'Freeport' });
  await assert.rejects(found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow' }), refused('ca_base_free'));
  await db.doc(`freeCities/forbidden_${K.c(0, 0)}`).set({ reg: 'forbidden', c: K.c(0, 0), st: 'annexed', nm: 'Freeport' });
  assert.equal((await found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow' })).ok, true, 'held by a nation again: the game judges whose');
});

test('the summary keeps the title it had while the numbers of strength are not set', async () => {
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
  assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).n, 4);
});

test('two nations founding side by side at the same moment: one base, the other refused', async () => {
  const K = block(2, 2), pays = await Promise.all(['cabA', 'cabB', 'cabC'].map(u => setAside(db, u)));
  const got = await Promise.allSettled([found('cabA', { c: K.c(0, 0), k: 'camp', w: 'Marrow', pay: pays[0] }), found('cabB', { c: K.c(0, 1), k: 'camp', w: 'Vigil', pay: pays[1] }), found('cabC', { c: K.c(1, 0), k: 'fort', w: 'Onyx', pay: pays[2] })]);
  assert.equal(got.filter(x => x.status === 'fulfilled').length, 1, JSON.stringify(got.map(x => x.status === 'fulfilled' ? 'ok' : code(x.reason) || x.reason.message)));
  assert.ok(got.filter(x => x.status === 'rejected').every(x => ['ca_base_near', 'ca_base_taken'].includes(code(x.reason))));
  assert.equal(Object.values((await BM.mapRef(db, 'forbidden').get()).get('n')).flatMap(x => x.bases).length, 1);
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
  /* up to six, the most a nation of 500 million people with High Command may hold: land hexes far enough apart */
  const spots = [], far = c => [K.c(0, 0), K.c(0, 20), ...spots].every(x => B.hexDistIn(x, c, GRID.cols) >= gap);
  for (let c = 0; c < LAND.length && spots.length < 6; c++) if (LAND[c] && far(c)) spots.push(c);
  for (let i = 1; i < 6; i++) await found('cabA', { c: spots[i - 1], k: 'camp', w: B.BASE_WORDS[10 + i] });
  assert.equal((await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).get()).size, 6);
  await assert.rejects(found('cabA', { c: spots[5], k: 'camp', w: 'Onyx' }), refused('ca_base_max'));
  assert.equal((await db.doc('caPublic/cabA').get()).get('bases').length, 6, 'the summary shows them all');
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

test('a test account founds through the civic callable and raises the base through the resolver, in the Forbidden Reach’s own database and nowhere else', async () => {
  const holder = await user(), t = await user({ frt: holder.uid }), K = block(2, 1);
  const pay = payId();
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach base', j: JSON.stringify({ name: 'Reach base', ...BIG(), cbe: { id: pay, r: RICH, t: 1 } }) });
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
    /* raised a level (#798): started through the civic callable, raised by the region's resolver through the referee's,
       all in the Reach's own database */
    const upPay = payId();
    await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach base', j: JSON.stringify({ name: 'Reach base', ...BIG(), cbe: { id: upPay, r: RICH, t: 1 } }) });
    const u = await call(t, 'civic', { op: 'caBaseUp', id: r.base.id, pay: upPay });
    assert.equal(u.ok, true); assert.equal(u.level, 'Camp');
    const dues = await reach.collection('caDue').where('x', '==', r.base.id).get();
    assert.equal(dues.size, 1, 'its due event, in the Reach’s database');
    assert.equal((await db.collection('caDue').where('x', '==', r.base.id).get()).size, 0, 'and not in the real world’s');
    const end = Date.now() - 1000, bref = reach.doc(`caForces/${t.uid}/${B.BASE_KIND_COL}/${r.base.id}`);
    await bref.update({ 'up.end': end }); await dues.docs[0].ref.update({ at: end });
    const res = await call(t, 'referee', { op: 'caResolve' });
    assert.equal(res.ok, true); assert.equal(res.n, 1, JSON.stringify(res));
    assert.equal((await bref.get()).get('lv'), 2, 'a Camp');
    assert.equal(L.ledgerHead((await L.ledgerRef(reach, t.uid).get()).data()).lv.base[r.base.id], 2);
    assert.equal((await reach.collection('caDue').where('x', '==', r.base.id).get()).size, 0);
  } finally {
    await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete();
  }
});

/* ── how many, and the levels (#798; functions/ca-base-levels.js) ── */
const spotsApart = (gap, n, not = []) => { const out = []; for (let c = 0; c < LAND.length && out.length < n; c++) if (LAND[c] && [...not, ...out].every(x => B.hexDistIn(x, c, GRID.cols) >= gap)) out.push(c); return out; };
const rec = (pop, tr = 0) => ({ pop, popAt: Date.now(), pk: pop, cities: tr ? [HQ(tr)] : [] });
const may = e => e && e.details && e.details.may;

test('how many: one from 10 million people, more as it grows, one each for a General Staff and High Command; Muster Day’s base not counted', async () => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap), spots = spotsApart(gap, 8);
  let i = 0;
  const tryAt = async r => { const x = await found('cabA', { c: spots[i], k: 'camp', w: B.BASE_WORDS[20 + i], pay: await setAside(db, 'cabA', RICH, r) }); i++; return x; };
  const no = async (r, n) => { const e = await tryAt(r).then(() => null, x => x); assert.equal(code(e), 'ca_base_max', JSON.stringify(r)); assert.equal(may(e), n, 'it says how many'); };
  await no(rec(9.7), 0);
  /* the record leaves out the people still being counted in, so the server allows 2% more than it holds */
  assert.equal((await tryAt(rec(9.85))).ok, true, '9.85 million, within 2% of 10');
  await no(rec(24), 1);
  assert.equal((await tryAt(rec(24, 1))).ok, true, 'a General Staff adds one');
  await no(rec(24, 1), 2);
  assert.equal((await tryAt(rec(30, 1))).ok, true, '25 million: two by size, and the General Staff');
  await no(rec(30, 1), 3);
  assert.equal((await tryAt(rec(60, 2))).ok, true, '50 million: three by size, and High Command adds one more');
  assert.equal((await tryAt(rec(60, 2))).ok, true);
  await no(rec(60, 2), 5);
  assert.equal((await tryAt(rec(120, 2))).ok, true, 'six, the most there are');
  await no(rec(5000, 2), 6);
  /* Muster Day's base (#807 marks it mu) counts neither in the limit nor in the price's number */
  const first = (await db.collection(`caForces/cabA/${B.BASE_KIND_COL}`).where('n', '==', 1).get()).docs[0];
  await first.ref.update({ mu: true });
  const r = await tryAt(rec(5000, 2));
  assert.equal(r.base.n, 6, 'the sixth counted');
  assert.deepEqual(r.base.p, B.basePrice(cfg.vals, 6));
  await no(rec(5000, 2), 6);
});

const upAt = async (uid, id, r, now) => B.caBaseUpOp(db, { uid }, { id, pay: await setAside(db, uid, r) }, now);
test('each upgrade, Outpost to Command Base: its price set aside (gold from Fort), the region’s hours, and the resolver raises it at the end', async () => {
  const cfg = await C.caCfgLoad(), K = block(1, 1), T0 = Date.now();
  const b = (await found('cabA', { c: K.c(0, 0), k: 'fort', w: 'Ardent' }, T0)).base;
  let now = T0 + 1000;
  for (let to = 2; to <= 5; to++) {
    const P = V.baseUpPrice(cfg.vals, to), h = V.baseUpHours(cfg.vals, to);
    assert.equal(!!P.gold, to >= 3, 'gold bars from Fort on');
    for (const k of Object.keys(P)) await assert.rejects(upAt('cabA', b.id, { ...P, [k]: P[k] - 1 }, now), refused('ca_base_unpaid'), `to ${to}, short of ${k}`);
    const pay = await setAside(db, 'cabA', P);
    const r = await B.caBaseUpOp(db, { uid: 'cabA' }, { id: b.id, pay }, now);
    /* hours of the region's own time: the Forbidden Reach runs four times as fast */
    const end = now + Math.round(h * 3600000) / 4;
    assert.deepEqual(r.base.up, { lv: to, at: now, end, p: P, pay, cv: cfg.v });
    assert.equal(r.base.lv, to - 1, 'the level stays until the end');
    assert.equal(r.level, V.BASE_LEVELS[to]);
    await assert.rejects(upAt('cabA', b.id, RICH, now + 1), refused('ca_base_busy'));
    const due = own((await db.collection(R.CA_DUE).get()).docs.map(s => s.data()));
    assert.deepEqual(due.map(d => [d.k, d.at, d.u, d.x, d.d.lv, d.reg]), [['baseUp', end, 'cabA', b.id, to, 'forbidden']]);
    assert.equal(own((await R.resolveRegion(db, 'forbidden', { now: end - 1 })).ev).length, 0, 'not due a moment before');
    assert.equal((await db.doc(`caForces/cabA/${B.BASE_KIND_COL}/${b.id}`).get()).get('lv'), to - 1);
    const res = await R.resolveRegion(db, 'forbidden', { now: end });
    assert.deepEqual(own(res.ev).map(e => [e.k, e.ok]), [['baseUp', true]]);
    const doc = (await db.doc(`caForces/cabA/${B.BASE_KIND_COL}/${b.id}`).get()).data();
    assert.equal(doc.lv, to); assert.equal(doc.up, undefined, 'the upgrade is over');
    assert.deepEqual(doc.ups.at(-1), { lv: to, at: now, end, p: P, pay, cv: cfg.v, done: end }, 'and kept in its history');
    assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).lv.base[b.id], to, 'the level sealed');
    assert.deepEqual((await db.doc('caPublic/cabA').get()).get('bases'), [{ id: b.id, hex: K.c(0, 0), lv: to, nm: 'Fort Ardent' }]);
    assert.equal(own((await db.collection(R.CA_DUE).get()).docs.map(s => s.data())).length, 0, 'handled once');
    now = end + 1000;
  }
  await assert.rejects(upAt('cabA', b.id, RICH, now), refused('ca_base_top'));
  const E = await L.ledgerEntries(db, 'cabA');
  assert.deepEqual(E.entries.filter(e => e.k === 'base').map(e => [e.k, e.v, e.o]), [['base', 1, 'caBase'], ['base', 2, 'baseUp'], ['base', 3, 'baseUp'], ['base', 4, 'baseUp'], ['base', 5, 'baseUp']]);
  assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds');
});

test('upgrades refused: a payment that paid already, another’s base or none, a bad request; two due in one run; one called off', async () => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap), [c1, c2, c3, c4] = spotsApart(gap, 4);
  const a = (await found('cabA', { c: c1, k: 'camp', w: 'Marrow' })).base, a2 = (await found('cabA', { c: c2, k: 'camp', w: 'Vigil' })).base;
  const bB = (await found('cabB', { c: c3, k: 'camp', w: 'Marrow' })).base;
  /* the founding's payment does not pay again */
  await nation(db, 'cabA', { cbe: { id: a.pay, r: RICH, t: 1 } });
  await assert.rejects(B.caBaseUpOp(db, { uid: 'cabA' }, { id: a.id, pay: a.pay }), refused('ca_base_spent'));
  await assert.rejects(upAt('cabA', bB.id, RICH), refused('ca_base_none'), 'another nation’s base');
  await assert.rejects(upAt('cabA', 'nosuchbase', RICH), refused('ca_base_none'));
  for (const d of [{}, { id: a.id }, { id: 'a/b', pay: payId() }, { id: a.id, pay: 'nope' }, { id: 7, pay: payId() }])
    await assert.rejects(B.caBaseUpOp(db, { uid: 'cabA' }, d), refused('ca_base_bad'), JSON.stringify(d));
  await assert.rejects(B.caBaseUpOp(db, null, { id: a.id, pay: payId() }), e => e.code === 'unauthenticated');
  /* an upgrade's payment pays once: not a second upgrade, not a founding */
  const now = Date.now(), pay = await setAside(db, 'cabA', RICH);
  await B.caBaseUpOp(db, { uid: 'cabA' }, { id: a.id, pay }, now);
  await assert.rejects(B.caBaseUpOp(db, { uid: 'cabA' }, { id: a2.id, pay }, now), refused('ca_base_spent'));
  await assert.rejects(found('cabA', { c: c4, k: 'camp', w: 'Onyx', pay }), refused('ca_base_spent'));
  /* two due in one run: both raised, and the summary shows both */
  await upAt('cabA', a2.id, RICH, now);
  const end = now + Math.round(V.baseUpHours(cfg.vals, 2) * 3600000) / 4, res = await R.resolveRegion(db, 'forbidden', { now: end });
  assert.deepEqual(own(res.ev).map(e => e.ok), [true, true]);
  assert.deepEqual((await db.doc('caPublic/cabA').get()).get('bases').map(b => b.lv), [2, 2]);
  assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).n, 10, 'two foundings, with a division each, and two levels');
  /* called off (the upgrade gone from the base): its event is dropped and nothing is raised */
  await upAt('cabA', a.id, RICH, end + 1);
  const ref = db.doc(`caForces/cabA/${B.BASE_KIND_COL}/${a.id}`), { up, ...rest } = (await ref.get()).data();
  await ref.set(rest);
  const late = await R.resolveRegion(db, 'forbidden', { now: up.end });
  assert.deepEqual(own(late.ev).map(e => [e.ok, e.why]), [[false, 'ca_base_stale']]);
  assert.equal((await ref.get()).get('lv'), 2);
  assert.equal(L.ledgerHead((await L.ledgerRef(db, 'cabA').get()).data()).n, 10);
});

test('a real region’s nation: caBaseUp refused while ca1 is off, through the callable too, and nothing written', async () => {
  await nation(db, 'cabA', {}, 'meridian');
  await assert.rejects(B.caBaseUpOp(db, { uid: 'cabA' }, { id: 'somebase', pay: payId() }), refused('ca_off'));
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable upgrade' });
  try {
    await assert.rejects(call(u, 'civic', { op: 'caBaseUp', id: 'somebase', pay: payId() }), e => e.code === 'ca_off');
    assert.equal((await db.collection(R.CA_DUE).get()).size, 0);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});
