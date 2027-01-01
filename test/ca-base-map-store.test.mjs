// The region's base map on the emulators (functions/ca-base-map.js, docs/ca-base-map.md; #1200), on the real client:
//   - a founding keeps the gap from a foreign base by one document: what its transaction reads is counted, and is the same in a
//     region of 40 nations as in one of 2;
//   - foundings side by side follow each other on that document: one base a spot, and every base that was founded is in it;
//   - Muster Day's base, moved, keeps the gap by the same document and stands in it where it is now;
//   - the first founding of a region without a whole document makes it whole from the summaries;
//   - a nation forgotten leaves it; a document that differs is written again by the check; a real region has none while ca1 is
//     off, and has its own once it is on;
//   - with the military buildings that move to the first base (#808): ca1's go-live steps in their own order, the turn-back, live
//     again, and the first base founded after the muster: after each the document is what the summaries say.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const B = await import('../functions/ca-bases.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const M = await import('../functions/ca-base-map.js');
const { caBaseMoveOp, MUSTER_PARTS } = await import('../functions/ca-muster-day.js');
const { CA_GOLIVE } = await import('../functions/ca-golive.js');
const { npcRegion } = await import('../functions/ca-npc.js');
const { pauseLiveRun } = await import('../functions/ca-pause-live.js');
const { npcsOf } = await import('../functions/ca-npc-core.js');
const { caCfgLoad } = await import('../functions/ca-config.js');
const { STAND_IN } = await import('../tools/ca-balance.mjs');
const db = DB.defaultDb(), REG = 'forbidden', REAL = 'meridian', DAY = 864e5;
const code = e => e && e.details && e.details.code, refused = c => e => code(e) === c;
const UIDS = ['cmaA', 'cmaB', 'cmaC', 'cmaD'], GRID = B.regionGrid(REG), LAND = B.regionLand(REG), OFF = G.caPartsOf(null);
/* hexes of the Reach's land at least 8 apart, and one with land beside it */
const FAR = []; for (let c = 0; c < LAND.length && FAR.length < 50; c++) if (LAND[c] && LAND[c + 1] && FAR.every(x => B.hexDistIn(x, c, GRID.cols) >= 8)) FAR.push(c);
let paid = 0;
async function nation(uid, reg = REG) {
  const id = 'cbMap' + String(++paid).padStart(7, '0');
  await db.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, pop: 500, popAt: Date.now(), pk: 500, cbe: { id, r: { timber: 99999, iron: 99999, goods: 99999 }, t: 1 } }) });
  return id;
}
const found = async (uid, c, w = 'Ardent', reg = REG) => B.caBaseOp(db, { uid }, { c, k: 'fort', w, pay: await nation(uid, reg) });
const foreign = (uid, hex, reg = REG) => F.publicWrite(db, { uid, reg, src: { bases: [{ id: 'f1', hex, lv: 1, nm: 'Fort Onyx' }] }, parts: G.caPartsOf({ parts: { ca1: true } }), titles: [] });
const map = async (reg = REG) => { const s = await M.mapRef(db, reg).get(); return s.exists ? s.data() : null; };
/* every summary of the region, as the map must hold them */
const truth = async (reg = REG) => Object.fromEntries((await db.collection(F.CA_PUBLIC).where('reg', '==', reg).get()).docs.map(s => [s.id, M.mapFace(s.data())]));
async function clean() {
  for (const u of UIDS) { await F.forcesForget(db, u); await L.ledgerForget(db, u); await db.doc('nations/' + u).delete(); }
  for (const c of [F.CA_PUBLIC, M.CA_BASE_MAP, 'caDue']) { const q = await db.collection(c).get(), b = db.batch(); for (const s of q.docs) b.delete(s.ref); await b.commit(); }
  await db.doc(G.CA_DOC).delete();
  G.caForget();
}
before(async () => { assert.ok(FAR.length >= 45, 'the Reach has land far apart'); await clean(); });
beforeEach(clean);
after(clean);

/* the documents a transaction reads, by path, on the real client */
function counting() {
  const run = db.runTransaction.bind(db), seen = [];
  db.runTransaction = (fn, o) => run(tx => {
    const g = tx.get.bind(tx), a = tx.getAll.bind(tx), note = r => { if (r.docs) { for (const s of r.docs) seen.push(s.ref.path); if (!r.size) seen.push('(empty)'); } else seen.push(r.ref.path); return r; };
    tx.get = async x => note(await g(x)); tx.getAll = async (...x) => { const r = await a(...x); r.forEach(note); return r; };
    return fn(tx);
  }, o);
  return { seen, stop: () => { delete db.runTransaction; } };
}

test('a founding keeps the gap by one document, and reads as much in a region of 40 nations as in one of 2', async () => {
  const gap = 3, spot = FAR[0], reads = [];
  for (const n of [1, 39]) {
    await clean(); for (let i = 0; i < n; i++) await foreign('cmx' + i, FAR[i + 2]);
    assert.equal((await M.mapCheck(db, REG, {})).n, n);
    const c = counting();
    try { assert.equal((await found('cmaA', spot)).ok, true); } finally { c.stop(); }
    assert.deepEqual(c.seen.filter(p => /^ca(Public|BaseMap)\//.test(p)).sort(), ['caBaseMap/forbidden', 'caPublic/cmaA'], 'the map, and its own summary');
    reads.push(c.seen.filter(p => !p.startsWith('caCfg'))); /* the config's numbers, read once in 30 seconds */ assert.deepEqual((await map()).n, await truth()); assert.equal(Object.keys((await map()).n).length, n + 1);
  }
  assert.deepEqual(reads[0].sort(), reads[1].sort()); console.log(`# a founding reads ${reads[1].length} documents, 2 of them for the region's bases and its own summary`);
  /* refused on the hex and inside the gap, by that document: the foreign nation has no other document at all */
  await assert.rejects(found('cmaB', spot), refused('ca_base_taken')); await assert.rejects(found('cmaB', spot + 1), refused('ca_base_near'));
  assert.ok(B.hexDistIn(spot, spot + 1, GRID.cols) < gap); assert.equal((await map()).n.cmaB, undefined, 'nothing written for a refusal');
});

test('foundings side by side: one base a spot, and nothing lost of those that stand apart', async () => {
  const same = await Promise.allSettled(['cmaA', 'cmaB', 'cmaC'].map((u, i) => found(u, FAR[0] + (i % 2))));
  assert.equal(same.filter(x => x.status === 'fulfilled').length, 1, JSON.stringify(same.map(x => code(x.reason) || (x.reason && x.reason.message) || 'ok')));
  assert.ok(same.every(x => x.status === 'fulfilled' || ['ca_base_near', 'ca_base_taken'].includes(code(x.reason)))); assert.deepEqual((await map()).n, await truth());
  await clean();
  const apart = await Promise.allSettled([...UIDS.map((u, i) => found(u, FAR[i])), foreign('cmx1', FAR[9]), foreign('cmx2', FAR[10])]);
  assert.ok(apart.every(x => x.status === 'fulfilled'), JSON.stringify(apart.map(x => (x.reason && x.reason.message) || 'ok'))); const N = (await map()).n;
  assert.equal(Object.keys(N).length, 6); assert.deepEqual(N, await truth()); assert.deepEqual(UIDS.map(u => N[u].bases[0].hex), FAR.slice(0, 4));
});

test('without a whole document the first founding makes one from the summaries, and the gap holds', async () => {
  /* as a region was before there was one: summaries alone */
  await db.doc('caPublic/cmx1').set({ v: 1, t: 1, reg: REG, bases: [{ id: 'f1', hex: FAR[5], lv: 2, nm: 'Fort Onyx' }], title: 'great', wn: 2 }); await foreign('cmx2', FAR[6]);
  assert.equal((await map()).ck, undefined, 'the writes since are in it, and it is not whole'); assert.deepEqual(Object.keys((await map()).n), ['cmx2']);
  await assert.rejects(found('cmaA', FAR[5] + 1), refused('ca_base_near')); assert.equal((await map()).ck, undefined);
  assert.equal((await found('cmaA', FAR[0])).ok, true); const D = await map(); assert.ok(D.ck > 0); assert.deepEqual(D.n, await truth()); assert.deepEqual(D.n.cmx1, { bases: [{ id: 'f1', hex: FAR[5], lv: 2, nm: 'Fort Onyx' }], title: 'great', wn: 2 });
});

test('Muster Day’s base moved: the gap by the one document, and the base in it where it stands now', async () => {
  const now = Date.now(), base = { c: FAR[0], k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 1, at: now, p: {}, n: 0, mu: true, mvu: now + DAY, v: 1, t: now, reg: REG };
  await nation('cmaA'); await db.doc('caForces/cmaA/bas/m1').set(base); await F.publicWrite(db, { uid: 'cmaA', reg: REG, src: { bases: [{ id: 'm1', hex: FAR[0], lv: 1, nm: 'Fort Ardent' }] }, titles: [] });
  await foreign('cmx1', FAR[5]); await M.mapCheck(db, REG, {});
  await assert.rejects(caBaseMoveOp(db, { uid: 'cmaA' }, { id: 'm1', c: FAR[5] + 1 }), refused('ca_base_near'));
  const c = counting(); try { assert.equal((await caBaseMoveOp(db, { uid: 'cmaA' }, { id: 'm1', c: FAR[0] + 1 })).ok, true, 'next to where it stood: its own old place is no base'); } finally { c.stop(); }
  assert.deepEqual(c.seen.filter(p => /^ca(Public|BaseMap)\//.test(p)).sort(), ['caBaseMap/forbidden', 'caPublic/cmaA']);
  assert.equal((await map()).n.cmaA.bases[0].hex, FAR[0] + 1); assert.deepEqual((await map()).n, await truth());
});

test('a nation forgotten leaves it, its spot free again; a document that differs is written again, once a day', async () => {
  await found('cmaA', FAR[0]); await found('cmaB', FAR[1]); await F.forcesForget(db, 'cmaA');
  assert.deepEqual(Object.keys((await map()).n), ['cmaB']); assert.equal((await found('cmaC', FAR[0])).ok, true);
  const now = Date.now(), tick = at => M.mapTick(db, { regions: [REG], now: at }); assert.equal((await tick(now)).status, 'idle', 'whole since the first founding');
  await M.mapRef(db, REG).update({ 'n.cmaB.bases': [], 'n.ghost': { bases: [{ id: 'g', hex: FAR[9], lv: 1 }] } });
  assert.deepEqual((await tick(now + DAY + 1000)).regions.forbidden.fixed.sort(), ['cmaB', 'ghost']); assert.deepEqual((await map()).n, await truth()); assert.equal((await tick(now + DAY + 2000)).status, 'idle');
});

test('a real region: no document while ca1 is off, whatever is asked; its own once it is on', async () => {
  const c = B.regionLand(REAL).findIndex(x => x);
  await assert.rejects(found('cmaA', c, 'Ardent', REAL), refused('ca_off')); await assert.rejects(M.mapCheck(db, REAL, { parts: OFF }), refused('ca_off')); await F.forcesForget(db, 'cmaA');
  assert.equal((await db.collection(M.CA_BASE_MAP).get()).size, 0);
  await db.doc(G.CA_DOC).set({ parts: { ca1: true } }); G.caForget();
  assert.equal((await found('cmaA', c, 'Ardent', REAL)).ok, true); assert.deepEqual([(await map(REAL)).n, await map()], [await truth(REAL), null]); assert.equal((await map(REAL)).n.cmaA.bases[0].hex, c);
});

/* ── with the military buildings that move to the first base (#808) ── */

const old = (k, x = {}) => ({ k, s: 1e12, d: 1e12 + 1, ...x }), MIL = [old('barracks', { ug: 2 }), old('armoury'), old('farm')];
/* a nation of a region as saved: its capital on hex cap (or nowhere), with the buildings b in it */
async function citizen(uid, reg, cap, b) {
  const g = B.regionGrid(reg), at = cap >= 0 ? { loc: { r: Math.floor(cap / g.cols), c: cap % g.cols } } : {};
  await db.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, army: 4.5, j: JSON.stringify({ name: 'Nation ' + uid, reg, founded: 100, ...at, cities: [{ id: uid + '1', c: cap, b }] }) });
}
const lv = async (uid, reg) => ((await map(reg)).n[uid] || { bases: [] }).bases.map(x => x.lv), mark = async (uid, reg) => ((await map(reg)).n[uid] || {}).mb;

test('ca1’s go-live, its steps in their own order, turned back, and live again: the document is right after each', async () => {
  const g = B.regionGrid(REAL), land = B.regionLand(REAL), caps = []; for (let c = 0; c < land.length && caps.length < 2; c += 7) if (land[c] && caps.every(o => B.hexDistIn(o, c, g.cols) >= 12)) caps.push(c);
  const list = npcsOf(REAL), right = async say => assert.deepEqual((await map(REAL)).n, await truth(REAL), say), steps = CA_GOLIVE.ca1.steps, run = id => steps.find(x => x.id === id).run({ db, part: 'ca1', now: Date.now(), nations: null, press: null });
  assert.deepEqual(steps.map(x => x.id), ['muster', 'buildings', 'npcs', 'pause'], 'a new step writes summaries too? then take it in here');
  await citizen('cmaA', REAL, caps[0], MIL); await citizen('cmaB', REAL, caps[1], [old('farm')]); await citizen('cmaC', REAL, -1, MIL);
  const dry = []; for (const id of ['muster', 'buildings']) dry.push((await steps.find(x => x.id === id).dry({ db, now: Date.now() })).ok); assert.deepEqual([dry, await map(REAL)], [[true, true], null], 'the dry runs write none');
  try {
    await run('muster'); await right('muster'); assert.ok((await map(REAL)).ck > 0, 'whole from its first nation on'); assert.deepEqual([await lv('cmaA', REAL), await mark('cmaA', REAL)], [[1], undefined]);
    await run('buildings'); await right('buildings'); const t = await mark('cmaA', REAL); assert.ok(t > 0); assert.deepEqual([await lv('cmaA', REAL), await lv('cmaB', REAL), (await mark('cmaB', REAL)) > 0, await mark('cmaC', REAL)], [[3], [1], true, undefined]);
    assert.match((await steps.find(x => x.id === 'buildings').dry({ db, now: Date.now() })).lines.join(' '), /keep them in the cities/, 'its report reads the bases from the document');
    /* the computer nations of this region, as the step has it do (stand-in numbers) */
    const cfg = await caCfgLoad(), r = await npcRegion(db, REAL, { parts: MUSTER_PARTS, conf: { ...cfg, vals: { ...cfg.vals, ...STAND_IN } } }); assert.deepEqual([r.muster, r.failed], [list.length, []]); await right('npcs');
    /* the pause of the go-live writes no summary (#846) */
    await pauseLiveRun(db, { ...cfg.vals, ...STAND_IN }); await right('pause');
    /* on, then turned back: nothing undoes it, nothing may write it, and it stays as it is */
    await db.doc(G.CA_DOC).set({ parts: { ca1: true }, since: { ca1: Date.now() } }); G.caForget(); await db.doc(G.CA_DOC).set({ parts: { ca1: false } }); G.caForget();
    for (const b of CA_GOLIVE.ca1.back) await b.run({ db, part: 'ca1', now: Date.now(), nations: null, press: null });
    const was = await map(REAL); await assert.rejects(M.mapCheck(db, REAL, { parts: await G.caParts(db) }), refused('ca_off')); await assert.rejects(caBaseMoveOp(db, { uid: 'cmaA' }, { id: 'x', c: caps[0] + 2 }), refused('ca_off')); assert.deepEqual(await map(REAL), was); await right('turned back');
    /* live again, a Barracks upgraded meanwhile: raised, with the mark of the first time */
    await citizen('cmaA', REAL, caps[0], [old('barracks', { ug: 4 })]); await run('muster'); await run('buildings'); await right('live again'); assert.deepEqual([await lv('cmaA', REAL), await mark('cmaA', REAL)], [[5], t]);
    const c = await M.mapCheck(db, REAL, { parts: MUSTER_PARTS }); assert.deepEqual([c.built, c.fixed, c.n], [undefined, undefined, Object.keys(await truth(REAL)).length], 'and the daily check finds nothing wrong'); assert.ok(c.n >= 2 + list.length);
  } finally { for (const x of list) { await F.forcesForget(db, x.id); await L.ledgerForget(db, x.id); } for (const s of (await db.collection('caNpc').get()).docs) await s.ref.delete(); for (const s of (await db.collection('caRes').get()).docs) if (s.id !== REG) await db.recursiveDelete(s.ref); }
});

test('mustered without a base, then its first one founded: the buildings move in, and the mark and the level are on the document at once', async () => {
  await foreign('cmx1', FAR[5]); await M.mapCheck(db, REG, {}); const pay = await nation('cmaA'), n = (await db.doc('nations/cmaA').get()).data();
  await db.doc('nations/cmaA').set({ ...n, j: JSON.stringify({ ...JSON.parse(n.j), cities: [{ id: 'c1', c: FAR[0] + 1, b: MIL }] }) }); await db.doc('caForces/cmaA').set({ v: 1, t: 1, reg: REG, mu: { t: 1, loose: true } });
  const c = counting(); try { assert.equal((await B.caBaseOp(db, { uid: 'cmaA' }, { c: FAR[0], k: 'fort', w: 'Ardent', pay })).base.lv, 3); } finally { c.stop(); }
  assert.deepEqual(c.seen.filter(p => /^ca(Public|BaseMap)\//.test(p)).sort(), ['caBaseMap/forbidden', 'caPublic/cmaA'], 'the map, and its own summary'); assert.deepEqual((await map()).n, await truth()); assert.deepEqual([await lv('cmaA', REG), await mark('cmaA', REG)], [[3], (await db.doc('caForces/cmaA').get()).get('mb').t]);
});
