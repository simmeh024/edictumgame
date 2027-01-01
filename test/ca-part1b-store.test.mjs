// Milestone 1b as one whole, on the emulators (#811): bases, divisions, readiness, the drill and Muster Day after each other, in an
// order nobody chose. Each part has tests of its own (docs/ca-muster.md, "Tests"); these look for what goes wrong between them.
//   - two nations next to each other in the Forbidden Reach, with today's army and military buildings in their cities, are mustered;
//     then a drawn order of what a player can do, each through its own op: the free move, a base founded and raised, a building, a
//     division formed, units moved, a division disbanded, a readiness grade, a drill, units built, Muster Day's army kept or stood
//     down; and time, with the resolver;
//   - after every step: the ledger's chain holds; the army record claims no unit the ledger does not hold, and none is left out;
//     every division stands at a base its nation has; no two bases are closer than the gap; the public summary names the nation's
//     bases, each at its level, and nothing of its army, and the region's one list of bases (#1200) says the same; an army stood down is paid for once; the saved nation is as it was;
//   - what does not move a unit leaves each at its base with its experience, and nothing of the other nation is ever written;
//   - a refusal has a reason of its own and writes nothing at all; a payment pays once, whatever it is offered for next;
//   - a real region's nation is refused every one of them (ca_off) while ca1 is off, and nothing is written.
// The same order every time: the draws are seeded, and a failure names its walk and its step.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const B = await import('../functions/ca-bases.js');
const Bl = await import('../functions/ca-base-bld.js');
const Mp = await import('../functions/ca-base-map.js');
const Bc = await import('../functions/ca-bld-core.js');
const Bv = await import('../functions/ca-base-levels.js');
const M = await import('../functions/ca-muster-day.js');
const Mv = await import('../functions/ca-bld-move.js');
const Dv = await import('../functions/ca-divisions.js');
const Dc = await import('../functions/ca-div-core.js');
const Rd = await import('../functions/ca-ready.js');
const Dr = await import('../functions/ca-drill.js');
const St = await import('../functions/ca-stand.js');
const R = await import('../functions/ca-resolver.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const db = DB.defaultDb();

const REG = 'forbidden', REAL = 'meridian', HOUR = 36e5, DAY = 24 * HOUR, RIFLE = 'boltRifle', TANK = 'landship';
const WALKS = 6, STEPS = 60;
const code = e => (e && e.details && e.details.code) || (e && e.code);
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const grid = B.regionGrid(REG), land = B.regionLand(REG), COLS = grid.cols;
const dist = (a, b) => B.hexDistIn(a, b, COLS), loc = c => ({ r: Math.floor(c / COLS), c: c % COLS });
/* two capitals ten hexes apart, with plenty of land around each */
const around = (c, d) => { const out = []; for (let x = 0; x < land.length; x++) if (land[x] && x !== c && dist(x, c) <= d) out.push(x); return out; };
const CAPS = (() => { for (let a = 0; a < land.length; a += 5) if (land[a] && around(a, 7).length > 120) { const b = around(a, 11).find(x => dist(a, x) === 10 && around(x, 7).length > 110); if (b !== undefined) return [a, b]; } return []; })();
const UIDS = ['cwkA', 'cwkB'], HOME = 'cwkReal';

async function wipe() {
  for (const u of [...UIDS, HOME]) { await F.forcesForget(db, u); await L.ledgerForget(db, u); for (const p of ['nations/' + u, F.CA_PUBLIC + '/' + u]) await db.doc(p).delete(); }
  const due = await db.collection(R.CA_DUE).get(); for (const s of due.docs) if ([...UIDS, HOME].includes(s.get('u'))) await s.ref.delete();
  await db.recursiveDelete(R.resRef(db, REG)); await Mp.mapRef(db, REG).delete(); await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
before(async () => { assert.equal(CAPS.length, 2, 'the Reach has room for two nations'); await wipe(); });
after(wipe);

/* ── a nation, and what the server holds of it ── */
let paid = 0;
const payId = () => 'cb' + String(++paid).padStart(10, '0'), RICH = { food: 99999, timber: 99999, iron: 99999, oil: 99999, goods: 99999, gold: 9999 };
const day = 1_800_000_000_000;
const record = (uid, cap, reg, more = {}) => ({ name: 'Nation ' + uid, reg, loc: loc(cap), founded: 1, pop: 400, popAt: day, pk: 400,
  cities: [{ id: 'c1', c: cap, nm: 'Cap ' + uid, b: [{ k: 'barracks', s: 1, d: 2, ug: 2 }, { k: 'staffhq', s: 1, d: 2 }, { k: 'armoury', s: 1, d: 2 }] }], ...more });
const saveNation = (uid, rec, army, now) => db.doc('nations/' + uid).set({ reg: rec.reg, name: rec.name, army, pop: rec.pop, at: now, j: JSON.stringify(rec) });
/* every document of these nations and of the region, with its time of writing */
const COLS_OF = [...[...UIDS, HOME].flatMap(u => [`caForces/${u}/bas`, `caLedger/${u}/p`]), R.CA_DUE, R.CA_RES, Mp.CA_BASE_MAP];
const DOCS_OF = [...UIDS, HOME].flatMap(u => ['nations/' + u, 'caForces/' + u, 'caLedger/' + u, F.CA_PUBLIC + '/' + u]);
async function world() {
  const [d, ...q] = await Promise.all([db.getAll(...DOCS_OF.map(p => db.doc(p))), ...COLS_OF.map(c => db.collection(c).get())]);
  return new Map([...d.filter(s => s.exists), ...q.flatMap(x => x.docs)].map(s => [s.ref.path, s.updateTime.valueOf()]));
}
const same = (a, b, what) => { const k = [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k)); assert.deepEqual(k, [], what); };
async function hold(uid) {
  const [nat, army, pub, led, bas, map] = await Promise.all([db.doc('nations/' + uid).get(), F.forcesRef(db, uid).get(), db.doc(F.CA_PUBLIC + '/' + uid).get(), L.ledgerEntries(db, uid), db.collection(`caForces/${uid}/bas`).get(), Mp.mapRef(db, REG).get()]);
  return { uid, rec: JSON.parse(nat.get('j')), army: army.exists ? army.data() : {}, pub: pub.exists ? pub.data() : null, face: pub.exists ? Mp.mapFace(pub.data()) : null, map: (map.exists && (map.get('n') || {})[uid]) || null, head: led.head, entries: led.entries, bases: bas.docs.map(s => ({ id: s.id, ...s.data() })) };
}
const held = (...lists) => { const out = {}; for (const s of lists.flat(2)) for (const [mk, c] of Object.entries(s.u)) { out[s.m] = out[s.m] || {}; out[s.m][mk] = (out[s.m][mk] || 0) + c; } return out; };
const total = h => Object.values(h).flatMap(m => Object.values(m)).reduce((a, b) => a + b, 0);

/* how many units of a model, Mark and experience each base has, in its divisions and its reserve together */
function posts(H) {
  const lay = Dc.layoutOf(L.ledgerCounts(H.head), H.army, H.bases), out = {}, add = (b, s) => { for (const [mk, c] of Object.entries(s.u)) { const k = `${b} ${s.m} Mk ${mk}, experience ${s.x || 0}`; out[k] = (out[k] || 0) + c; } };
  for (const d of Object.values(lay.divs)) for (const s of d.s) add(d.b, s);
  for (const [b, l] of Object.entries(lay.rs)) for (const s of l) add(b, s);
  for (const [m, u] of Object.entries(lay.loose)) add('no base', { m, u });
  return out;
}
/* what never takes a unit to another base, or its experience from it */
const STAY = ['free', 'raise', 'build', 'form', 'shift', 'disband', 'ready', 'drill'];

/* what is true of a nation at every moment */
function sound(H, gap, others) {
  const N = H.army, counts = L.ledgerCounts(H.head);
  assert.deepEqual(L.ledgerVerify(H.head, H.entries), { ok: true }, 'the ledger’s chain holds');
  const divs = Object.values(N.div || {}), raw = held(divs.flatMap(d => d.s), Object.values(N.rs || {}));
  for (const [m, by] of Object.entries(raw)) for (const [mk, c] of Object.entries(by)) assert.ok(c <= ((counts[m] || {})[mk] || 0), `the record claims ${c} ${m} Mk ${mk}, the ledger has ${(counts[m] || {})[mk] || 0}`);
  const lay = Dc.layoutOf(counts, N, H.bases);
  assert.deepEqual(held(Object.values(lay.divs).flatMap(d => d.s), Object.values(lay.rs), Object.entries(lay.loose).map(([m, u]) => ({ m, u }))), counts, 'every unit is somewhere, once');
  const ids = H.bases.map(b => b.id);
  for (const d of divs) assert.ok(ids.includes(d.b), 'a division stands at a base of its nation: ' + d.b);
  for (const b of Object.keys(N.rs || {})) assert.ok(ids.includes(b), 'a reserve is at a base of its nation: ' + b);
  assert.ok(divs.filter(d => d.g).length <= 1, 'one Guard at the most'); assert.equal(new Set(divs.map(d => d.n)).size, divs.length, 'no two divisions have one number');
  for (const [i, a] of H.bases.entries()) for (const b of [...H.bases.slice(i + 1), ...others]) assert.ok(dist(a.c, b.c) >= gap, `bases ${a.c} and ${b.c} keep the gap`);
  const seen = ((H.pub && H.pub.bases) || []).map(b => [b.id, b.hex, b.lv, b.nm]).sort(), are = H.bases.map(b => [b.id, b.c, b.lv, b.nm]).sort();
  assert.deepEqual(seen, are, 'the summary has the nation’s bases as they are');
  assert.deepEqual(H.map, H.face, 'the region’s one list of bases says the same of it');
  assert.ok(!H.pub || !/boltRifle|landship|"div"|"rs"|"pay"/.test(JSON.stringify(H.pub)), 'and nothing of its army');
  const pays = H.bases.flatMap(b => Bv.basePays(b)); assert.equal(new Set(pays).size, pays.length, 'no payment is kept twice');
  /* stood down: what it gives back waits once, as the ledger has it; else there is nothing to give back */
  const a = (N.mu || {}).a, back = (N.rfo || []).filter(x => a && x.id === a.r), gave = H.entries.filter(e => e.k === 'refund');
  assert.equal((N.rfo || []).length, a && a.k === 'down' ? 1 : 0, 'one refund for an army stood down, and none else');
  assert.deepEqual(Object.fromEntries(gave.map(e => [e.x, e.v])), a && a.k === 'down' ? back[0].r : {}, 'the refund is the ledger’s'); assert.equal(new Set(gave.map(e => e.x)).size, gave.length, 'sealed once');
  assert.equal(H.entries.filter(e => e.k === 'stand').length, a && a.k !== 'none' ? 1 : 0, 'answered once');
}

/* ── what a player can do: each gives the op to ask, or null when there is nothing to ask it about ── */
const pick = (rnd, l) => l[Math.floor(rnd() * l.length)];
const some = (rnd, sl) => Object.fromEntries(Object.entries(sl.u).map(([mk, c]) => [mk, 1 + Math.floor(rnd() * c)]));
const laid = (H, lim) => Dc.divFit(Dc.layoutOf(L.ledgerCounts(H.head), H.army, H.bases), lim);
const ACTS = {
  free: (H, X) => { const b = pick(X.rnd, H.bases); return b && { run: (a, t) => M.caBaseMoveOp(db, a, { id: b.id, c: pick(X.rnd, X.near[H.uid]) }, t) }; },
  found: (H, X) => ({ pay: 1, run: (a, t, pay) => B.caBaseOp(db, a, { op: 'caBase', c: pick(X.rnd, X.near[H.uid]), k: pick(X.rnd, B.BASE_LAND), w: pick(X.rnd, B.BASE_WORDS), pay }, t) }),
  raise: (H, X) => { const b = pick(X.rnd, H.bases); return b && { pay: 1, run: (a, t, pay) => B.caBaseUpOp(db, a, { id: b.id, pay }, t) }; },
  build: (H, X) => { const b = pick(X.rnd, H.bases), k = pick(X.rnd, [...Bc.BLD_KEYS, 'range', 'range', 'drill', 'staff']); return b && { pay: 1, run: (a, t, pay) => Bl.caBldOp(db, a, { op: 'caBld', id: b.id, k, pay }, t) }; },
  form: (H, X) => { const l = laid(H, X.lim(H)), b = pick(X.rnd, Object.keys(l.rs)); return b && { rv: 1, run: (a, t, _, rv) => Dv.caDivOp(db, a, 'caDivNew', { rv, b, take: l.rs[b].map((s, i) => ({ i, u: some(X.rnd, s) })).slice(0, 1 + Math.floor(X.rnd() * 3)) }, t) }; },
  shift: (H, X) => {
    const l = laid(H, X.lim(H)), from = [...Object.entries(l.divs).flatMap(([d, x]) => x.s.map((s, i) => [{ d, i }, s])), ...Object.entries(l.rs).flatMap(([b, x]) => x.map((s, i) => [{ b, i }, s]))];
    const f = pick(X.rnd, from), to = pick(X.rnd, [...Object.keys(l.divs).map(d => ({ d })), ...H.bases.map(b => ({ b: b.id }))]);
    return f && to && { rv: 1, run: (a, t, _, rv) => Dv.caDivOp(db, a, 'caDivMove', { rv, from: f[0], to, u: some(X.rnd, f[1]) }, t) };
  },
  disband: (H, X) => { const d = pick(X.rnd, Object.keys(H.army.div || {})); return d && { rv: 1, run: (a, t, _, rv) => Dv.caDivOp(db, a, 'caDivDisband', { rv, d }, t) }; },
  ready: (H, X) => { const d = pick(X.rnd, Object.keys(H.army.div || {})); return d && { rv: 1, pay: 1, run: (a, t, pay, rv) => Rd.caReadyOp(db, a, { op: 'caReadyUp', rv, d, pay }, t) }; },
  drill: (H, X) => { const d = pick(X.rnd, Object.keys(H.army.div || {})); return d && { rv: 1, pay: 1, run: (a, t, pay, rv) => Dr.caDrillOp(db, a, { op: 'caDrill', rv, d, pay }, t) }; },
  stand: (H, X) => { const a = pick(X.rnd, ['see', 'keep', 'keep', 'down']); return { rv: 1, as: a, run: (who, t, _, rv) => St.caStandOp(db, who, a === 'down' ? { op: 'caStand', a, rv } : { op: 'caStand', a }, t) }; },
};
/* how often each is drawn: what changes the army oftener than what founds */
const DRAW = ['stand', 'free', 'found', 'raise', 'raise', 'build', 'build', 'build', 'form', 'form', 'shift', 'shift', 'shift', 'disband', 'ready', 'ready', 'drill', 'drill', 'drill', 'units', 'time', 'time', 'time', 'again'];
/* a refusal: with a reason of this game's own, never an error nobody wrote */
const reason = e => { const c = code(e); assert.ok(typeof c === 'string' && /^ca_[a-z_]+$/.test(c), `a reason of its own, not: ${c} ${e && e.stack}`); return c; };

const DONE = {}, SAID = {};
test(`six drawn walks of ${STEPS} steps: every op in any order, and the nation is sound after each`, async t => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap);
  for (let w = 1; w <= WALKS; w++) await t.test(`walk ${w}`, async () => {
    await wipe();
    const X = { rnd: seeded(w * 7919), near: Object.fromEntries(UIDS.map((u, i) => [u, around(CAPS[i], 7)])), lim: H => Dv.divLimits(cfg.vals, H.bases) };
    let now = day, last = null;
    const recs = Object.fromEntries(UIDS.map((u, i) => [u, record(u, CAPS[i], REG)]));
    for (const u of UIDS) await saveNation(u, recs[u], Math.round((1 + X.rnd() * 12) * 10) / 10, now);
    /* Muster Day, as the portal runs it, for these two */
    const rows = (await M.musterRegionPlan(db, REG, cfg.vals, now)).filter(r => UIDS.includes(r.uid));
    assert.deepEqual(rows.map(r => r.uid).sort(), UIDS);
    for (const row of rows) { const r = await M.musterNation(db, row.uid, { reg: REG, row, vals: cfg.vals, cv: cfg.v, now }); assert.ok(r.base && r.units > 0, JSON.stringify(r)); await Mv.moveNation(db, row.uid, { reg: REG, vals: cfg.vals, cv: cfg.v, now }); }
    const all = async what => { const [a, b] = await Promise.all(UIDS.map(hold)); for (const [H, o] of [[a, b], [b, a]]) try { sound(H, gap, o.bases); const { cbe, ...rec } = H.rec; assert.deepEqual(rec, recs[H.uid], 'the saved nation is as it was'); } catch (e) { e.message = `walk ${w}, ${what}, ${H.uid}: ${e.message}`; throw e; } return { [a.uid]: a, [b.uid]: b }; };
    let S = await all('mustered');
    for (const u of UIDS) assert.equal(Object.keys(S[u].army.div).length, 2);

    for (let i = 1; i <= STEPS; i++) {
      const uid = pick(X.rnd, UIDS), H = S[uid], k = pick(X.rnd, DRAW), what = `step ${i} ${k}`, auth = { uid };
      now += Math.floor(X.rnd() * 10 * 60000);
      if (k === 'time') { now += Math.floor((X.rnd() < 0.7 ? 6 : 30) * HOUR * X.rnd()); const r = await R.resolveRegion(db, REG, { now, by: 'test' }); DONE.time = (DONE.time || 0) + r.n; for (const e of r.ev) assert.ok(!e.err, `walk ${w}, ${what}: ${JSON.stringify(e)}`); S = await all(what); continue; }
      if (k === 'units') { await L.ledgerAppend(db, { uid, reg: REG, parts: {}, o: 'frTool', entries: [{ k: 'build', m: pick(X.rnd, [RIFLE, TANK]), mk: 1, c: 1 + Math.floor(X.rnd() * 90) }], now }); DONE.units = (DONE.units || 0) + 1; S = await all(what); continue; }
      /* a payment that paid for one thing, offered for another: refused, and nothing is written */
      if (k === 'again') {
        if (!last) continue;
        const b = pick(X.rnd, S[last.uid].bases); if (!b) continue;
        await saveNation(last.uid, { ...recs[last.uid], cbe: { id: last.pay, r: RICH, t: now } }, 4, now);
        const was = await world(), c = await Bl.caBldOp(db, { uid: last.uid }, { op: 'caBld', id: b.id, k: 'range', pay: last.pay }, now).then(() => 'paid twice', reason);
        assert.notEqual(c, 'paid twice', `walk ${w}, ${what}`); SAID[c] = (SAID[c] || 0) + 1; same(was, await world(), `walk ${w}, ${what}: nothing is written`); DONE.again = (DONE.again || 0) + 1;
        continue;
      }
      const A = ACTS[k](H, X); if (!A) continue;
      const pay = A.pay ? payId() : undefined, rv = A.rv ? (X.rnd() < 0.05 ? (H.army.rv || 0) + 1 : H.army.rv || 0) : undefined;
      /* the page sets the price aside in the saved record first; now and then it has not, or not enough */
      if (pay) { const r = X.rnd(); await saveNation(uid, { ...recs[uid], ...(r < 0.05 ? {} : { cbe: { id: pay, r: r < 0.1 ? { food: 0, timber: 1 } : RICH, t: now } }) }, 4, now); }
      const was = await world();
      let c = '', r = null;
      try { r = await A.run(auth, now, pay, rv); } catch (e) { try { c = reason(e); } catch (x) { x.message = `walk ${w}, ${what}: ${x.message}`; throw x; } }
      if (c) { SAID[c] = (SAID[c] || 0) + 1; same(was, await world(), `walk ${w}, ${what}: refused (${c}), and nothing is written`); continue; }
      for (const x of [k, ...(A.as ? [`${k} ${A.as}${r.dup ? ' again' : ''}`] : [])]) DONE[x] = (DONE[x] || 0) + 1;
      S = await all(what);
      if (STAY.includes(k)) assert.deepEqual(posts(S[uid]), posts(H), `walk ${w}, ${what}: every unit is at the base it was at, as experienced as it was`);
      const then = await world(), him = new Map([...then].filter(([p]) => p.split('/').includes(UIDS.find(u => u !== uid)))); same(new Map([...was].filter(([p]) => him.has(p))), him, `walk ${w}, ${what}: nothing of the other nation is written`);
      /* a base's first factory is free: its payment was not taken */
      if (pay && S[uid].bases.some(b => Bv.basePays(b).includes(pay))) last = { uid, pay };
    }
  });
  t.diagnostic('done ' + JSON.stringify(DONE)); t.diagnostic('refused ' + JSON.stringify(SAID));
  for (const k of new Set([...DRAW, 'stand see', 'stand keep', 'stand down'])) assert.ok(DONE[k] > 0, `${k} was done at least once: ${JSON.stringify(DONE)}`);
  assert.ok(Object.keys(SAID).length >= 12, 'many reasons were met: ' + JSON.stringify(SAID));
  assert.ok(SAID.ca_bld_spent > 0, 'and a payment spent before was refused as spent');
});

test('a real region’s nation is refused every one of them while ca1 is off, and nothing is written', async () => {
  await wipe();
  const X = { rnd: seeded(5), near: { [HOME]: [40, 41, 42] }, lim: H => Dv.divLimits({}, H.bases) };
  await saveNation(HOME, { ...record(HOME, 40, REAL), cbe: { id: 'cbRealRegion', r: RICH, t: day } }, 9, day);
  const sl = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), H = { uid: HOME, head: L.ledgerNext(L.ledgerEmpty(), [{ k: 'build', m: RIFLE, mk: 1, c: 60 }], { now: day, o: 'test' }).head, bases: [{ id: 'b1', c: 40, lv: 3 }], army: { rv: 0, div: { D1: { b: 'b1', n: 1, s: [sl(RIFLE, 20)] } }, rs: { b1: [sl(RIFLE, 40)] } } };
  const was = await world();
  for (const k of Object.keys(ACTS)) { const A = ACTS[k](H, X); assert.ok(A, k); await assert.rejects(A.run({ uid: HOME }, day, 'cbRealRegion', 0), e => code(e) === 'ca_off' || assert.fail(`${k}: ${code(e)} ${e && e.message}`)); }
  await assert.rejects(M.musterNation(db, HOME, { reg: REAL, row: null, vals: {}, cv: 1, now: day }).then(r => { if (r) throw Object.assign(new Error('mustered'), { code: 'mustered' }); }), e => !!e);
  same(was, await world(), 'nothing is written');
});
