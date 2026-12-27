// Marches on the emulators (functions/ca-march.js and ca-march-due.js, docs/ca-marches.md; #825):
//   - a march set out in the Forbidden Reach's own database, on the Reach's map: its private record with the time of each
//     hex on the Reach's clock, and its arrival in the resolver with its route;
//   - the ground changes ahead of it: the resolver works out the time left again and moves its arrival, through the
//     index's question (the region's arrivals by the hexes of their routes), and leaves alone a march elsewhere;
//   - it arrives at the new time and not before; an arrival left over is refused and logged;
//   - a real region refuses a march and a change of the ground while ca1 is off, and takes them once it is on, in
//     (default) alone;
//   - the march rules (#827), through the civic callable for a Forbidden Reach test account: an attack spends a
//     readiness point and takes a place in the conquest cap, a move neither; a recall before half the way gives the
//     point back and frees the place; the march comes home and frees its division; all in the Reach's own database, and
//     a real region's nation refused (ca_off);
//   - a battle at arrival (#828, #829) in the Reach: two runs of the resolver at once fight it exactly once, the offline
//     defender's division in range of its base defends, its losses sealed in its ledger (naming the battle) and
//     division, its battle of this tick noted (df), the battle kept, none in (default); the hex won is held (#831): its
//     conquest checks against the Reach's public key, and its change of hands is told to the marches through it.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const MS = await import('../functions/ca-march.js');
const K = await import('../functions/ca-march-core.js');
const R = await import('../functions/ca-resolver.js');
const G = await import('../functions/ca-gate.js');
const F = await import('../functions/ca-forces.js');
const { hexDistIn } = await import('../functions/ca-bases.js');
const C = await import('../functions/ca-config.js');
const L = await import('../functions/ca-ledger.js');
const { STAND_IN } = await import('../tools/ca-balance.mjs');
const { sealText, sealText2 } = await import('../functions/referee-key.js');
const { holdRef } = await import('../functions/ca-fight.js');
const SCHEMA = (await import('../functions/ca-config.json', { with: { type: 'json' } })).default;
const db = DB.defaultDb(), reach = DB.frDb();

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, { 'content-type': 'application/json', authorization: 'Bearer owner' })).status, 200);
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

const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = G.caPartsOf(null), ON = G.caPartsOf({ parts: { ca1: true } });
const UIDS = ['cmrA', 'cmrB', 'cmrM'];
const CFG = K.marchCfg(() => undefined), P = K.marchPace([{ m: 'landship', u: { 1: 3 } }], MS.MARCH_CAT, CFG);
const army = { div: { d1: { b: 'b1', n: 1, at: 0, s: [{ m: 'landship', u: { 1: 3 } }] } }, rs: {}, rv: 1 };

/* a route over a region's land: from a land hex to one `legs` hexes away, as the page would find it (enemy land all the
   way); a start at least `far` hexes from every hex in `away` */
function landRoute(reg, legs, away = [], far = 0) {
  const M = MS.regionMap(reg), N = M.cols * M.rows, gOf = c => (M.land[c] ? 'e' : '');
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from] || away.some(c => hexDistIn(c, from, M.cols) < far)) continue;
    const seen = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift(), d = seen.get(c);
      if (d === legs) {
        const r = K.marchRoute({ from, to: c, cols: M.cols, rows: M.rows, groundOf: gOf, p: P, cfg: CFG });
        if (r && r.h.length - 1 === legs) return r;
        continue;
      }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !seen.has(nb)) { seen.set(nb, d + 1); q.push(nb); }
    }
  }
  throw new Error('no route of ' + legs + ' legs on ' + reg + '’s land');
}
const start = (d, { reg = 'forbidden', uid, route, now, parts = OFF }) => d.runTransaction(async tx => MS.marchStart(tx, d, {
  uid, reg, parts, div: 'd1', army, base: { id: 'b1', c: route.h[0] }, h: route.h, g: route.g, cfg: CFG, map: MS.regionMap(reg), now, cv: 1,
}));
const ground = (d, { reg = 'forbidden', g, now, parts = OFF }) => d.runTransaction(async tx => MS.groundAdd(tx, d, { reg, parts, g, now }));
const marchOf = async (d, uid, id) => (await F.forceRef(d, uid, 'mar', id).get()).data();
const dueOf = async (d, id) => { const s = await d.doc('caDue/' + id).get(); return s.exists ? s.data() : null; };

async function clean() {
  for (const d of [db, reach]) {
    for (const s of (await d.collection('caDue').get()).docs) await s.ref.delete();
    for (const reg of ['forbidden', 'meridian']) await d.recursiveDelete(R.resRef(d, reg));
    for (const uid of UIDS) await d.recursiveDelete(F.forcesRef(d, uid));
  }
  await db.doc(G.CA_DOC).delete();
  G.caForget();
}
before(clean);
after(clean);

test('in the Forbidden Reach: a march sets out, the ground changes ahead of it, and it arrives at the new time', async () => {
  const now = Date.now(), A = landRoute('forbidden', 10), B = landRoute('forbidden', 6, A.h, 25);
  assert.ok(B.h.every(c => !A.h.includes(c)), 'two routes apart');
  const a = await start(reach, { uid: 'cmrA', route: A, now }), b = await start(reach, { uid: 'cmrB', route: B, now });
  /* the record, on the Reach's clock, and the arrival with its route */
  const A0 = await marchOf(reach, 'cmrA', a.id), B0 = await marchOf(reach, 'cmrB', b.id);
  assert.deepEqual(A0.at, K.marchTimes(A.g, P, now, ms => Math.round(ms / 4)));
  assert.equal(A0.st, 'go'); assert.equal(A0.reg, 'forbidden'); assert.equal(A0.due, a.due);
  assert.deepEqual(await dueOf(reach, a.due), { reg: 'forbidden', k: 'arrive', at: A0.end, dep: now, t: now, u: 'cmrA', x: a.id, d: { h: A.h } });
  assert.equal(await dueOf(db, a.due), null, 'the Reach’s own database alone');
  /* the last four hexes of A's route become its own land, when it is three legs out */
  const T = A0.at[3] + 1, change = Object.fromEntries(A.h.slice(-4).map(c => [c, 'o']));
  const gid = await ground(reach, { g: change, now: T });
  const run = await R.resolveRegion(reach, 'forbidden', { now: T, by: 'test', parts: OFF });
  assert.deepEqual(run.ev.map(e => [e.id, e.k, e.ok]), [[gid, 'ground', true]]);
  assert.deepEqual(run.ev[0].r, { n: 1 }, 'A alone');
  const A1 = await marchOf(reach, 'cmrA', a.id), want = K.marchAgain(A0, T, change, ms => Math.round(ms / 4));
  assert.deepEqual({ g: A1.g, at: A1.at, end: A1.end, rt: A1.rt }, { g: want.g, at: want.at, end: want.end, rt: 1 });
  assert.ok(A1.end < A0.end, 'faster on its own roads');
  assert.equal((await dueOf(reach, a.due)).at, A1.end, 'its arrival moved');
  assert.deepEqual(await marchOf(reach, 'cmrB', b.id), B0, 'B untouched');
  /* not before the new time; then it arrives */
  assert.equal((await R.resolveRegion(reach, 'forbidden', { now: Math.min(A1.end, B0.end) - 1, parts: OFF })).n, 0);
  const late = await R.resolveRegion(reach, 'forbidden', { now: Math.max(A1.end, B0.end), parts: OFF });
  assert.deepEqual(late.ev.map(e => [e.u, e.k, e.ok]).sort(), [['cmrA', 'arrive', true], ['cmrB', 'arrive', true]]);
  const A2 = await marchOf(reach, 'cmrA', a.id);
  assert.deepEqual([A2.st, A2.ar], ['in', A1.end]);
  assert.equal(await dueOf(reach, a.due), null);
  /* an arrival left over finds the march arrived: refused, and named in the run's log */
  await reach.doc('caDue/left').set({ reg: 'forbidden', k: 'arrive', at: now, dep: now, t: now, u: 'cmrA', x: a.id, d: { h: [A.h[0]] } });
  const again = await R.resolveRegion(reach, 'forbidden', { now: Date.now(), parts: OFF });
  assert.deepEqual(again.ev.map(e => [e.ok, e.why]), [[false, 'ca_mar_gone']]);
});

test('a real region: refused while ca1 is off, taken once it is on, and the Reach untouched', async () => {
  const now = Date.now(), M = landRoute('meridian', 5);
  await assert.rejects(start(db, { reg: 'meridian', uid: 'cmrM', route: M, now }), e => code(e) === 'ca_off');
  await assert.rejects(ground(db, { reg: 'meridian', g: { [M.h[3]]: 'o' }, now }), e => code(e) === 'ca_off');
  assert.equal((await db.collection('caDue').where('reg', '==', 'meridian').get()).size, 0);
  const m = await start(db, { reg: 'meridian', uid: 'cmrM', route: M, now, parts: ON });
  const doc = await marchOf(db, 'cmrM', m.id);
  assert.equal(doc.end, now + K.marchTimes(M.g, P, 0).at(-1), 'a real region’s clock');
  await ground(db, { reg: 'meridian', g: { [M.h[4]]: 'o' }, now: now + 1, parts: ON });
  const r = await R.resolveRegion(db, 'meridian', { now: now + 1, parts: ON });
  assert.deepEqual(r.ev.map(e => [e.k, e.ok, e.r]), [['ground', true, { n: 1 }]]);
  assert.ok((await marchOf(db, 'cmrM', m.id)).end < doc.end);
  assert.equal((await reach.collection('caDue').where('reg', '==', 'meridian').get()).size, 0, 'nothing in the Reach’s database');
});

test('the march rules through the civic callable: an attack and a move set out, a recall, home again, in the Reach alone', async () => {
  const holder = await user(), t = await user({ frt: holder.uid }), foe = 'cmrF', now = Date.now();
  const A = landRoute('forbidden', 6), att = { h: A.h, g: 'o'.repeat(6) + 'e', e: { [A.h[6]]: foe } }, mv = { h: A.h, g: 'o'.repeat(7) };
  const unit = { m: 'landship', x: 0, pk: 3, u: { 1: 3 }, wc: 0 }, dv = n => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: [unit] });
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach march', j: JSON.stringify({ name: 'Reach march', pop: 20, wars: { [foe]: { t: now - 60000, g: 'c' } } }) });
  await reach.doc('nations/' + foe).set({ reg: 'forbidden', name: 'Reach foe', j: JSON.stringify({ name: 'Reach foe', pop: 20 }) });
  await reach.doc(`caForces/${t.uid}/bas/b1`).set({ reg: 'forbidden', c: A.h[0], lv: 1, at: 1, nm: 'Fort March', v: 1, t: 1 });
  await F.forcesRef(reach, t.uid).set({ div: { d1: dv(1), d2: dv(2) }, rs: {}, rv: 3, v: 1, t: 1, reg: 'forbidden' });
  try {
    const a = await call(t, 'civic', { op: 'caMarch', rv: 3, d: 'd1', ...att });
    assert.deepEqual({ ok: a.ok, k: a.k, rv: a.rv, p: a.rd.p }, { ok: true, k: 'at', rv: 4, p: 2 });
    const m = (await F.forceRef(reach, t.uid, 'mar', a.id).get()).data();
    assert.deepEqual({ k: m.k, fo: m.fo, pt: m.pt, cs: m.cs, st: m.st, cv: m.cv }, { k: 'at', fo: foe, pt: 1, cs: true, st: 'go', cv: (await C.caCfgLoad()).v });
    assert.equal((await F.forcesRef(reach, t.uid).get()).get('div.d1.mr'), a.id);
    /* the border patrols' look at it is due before it arrives (#856), known to its arrival alone */
    const looks = async () => (await reach.collection('caDue').where('u', '==', t.uid).get()).docs.filter(s => s.get('k') === 'warn'), [look, ...more] = await looks();
    assert.ok(look && !more.length && look.get('x') === a.id && look.get('at') > now && look.get('at') < m.end, JSON.stringify(look && look.data()));
    assert.deepEqual((await dueOf(reach, m.due)).d.wn, { i: look.id, p: 0.9 }); assert.doesNotMatch(JSON.stringify(m), /wn|warn/);
    await assert.rejects(call(t, 'civic', { op: 'caMarch', rv: 4, d: 'd1', ...att }), e => e.code === 'ca_mar_away');
    const b = await call(t, 'civic', { op: 'caMarch', rv: 4, d: 'd2', ...mv });
    assert.deepEqual({ k: b.k, rd: b.rd }, { k: 'mv', rd: undefined });
    assert.equal((await reach.collection(`caForces/${t.uid}/mar`).where('cs', '==', true).get()).size, 1, 'one place in the cap: the attack’s');
    /* called back at once: its point back, its place freed, home in the time it took */
    const r = await call(t, 'civic', { op: 'caMarchBack', m: a.id });
    assert.equal(r.gv, 1); assert.equal(r.rv, 6);
    const back = (await F.forceRef(reach, t.uid, 'mar', a.id).get()).data();
    assert.deepEqual({ st: back.st, cs: back.cs }, { st: 'back', cs: false });
    assert.equal((await looks()).length, 0, 'and nobody looks for it any more');
    assert.equal((await F.forcesRef(reach, t.uid).get()).get('div.d1.rd.p'), 3);
    const home = await R.resolveRegion(reach, 'forbidden', { now: back.hm, parts: OFF });
    assert.ok(home.ev.some(e => e.k === 'arrive' && e.ok && e.u === t.uid && e.id === back.due && e.r && e.r.home === 'b1'), JSON.stringify(home.ev));
    assert.equal((await F.forceRef(reach, t.uid, 'mar', a.id).get()).get('st'), 'home');
    assert.equal((await F.forcesRef(reach, t.uid).get()).get('div.d1.mr'), undefined, 'the division home and free');
    for (const p of ['caForces/' + t.uid, `caForces/${t.uid}/mar/${a.id}`]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
    assert.equal((await db.collection('caDue').where('u', '==', t.uid).get()).size, 0);
  } finally {
    await reach.recursiveDelete(F.forcesRef(reach, t.uid));
    for (const u of [t.uid, foe]) await reach.doc('nations/' + u).delete();
    for (const s of (await reach.collection('caDue').where('u', '==', t.uid).get()).docs) await s.ref.delete();
  }
  /* a real region's nation: refused through the callable while ca1 is off */
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable march' });
  try {
    await assert.rejects(call(u, 'civic', { op: 'caMarch', rv: 0, d: 'd1', ...att }), e => e.code === 'ca_off');
    await assert.rejects(call(u, 'civic', { op: 'caMarchBack', m: 'x1' }), e => e.code === 'ca_off');
    assert.equal((await F.forcesRef(db, u.uid).get()).exists, false);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

test('a battle at arrival in the Reach: two runs at once fight it exactly once, the offline defender’s losses sealed, and the hex won is held and sealed (#831)', async () => {
  const a = 'cmrX', b = 'cmrY', now = Date.now(), end = now - 1000, R2 = landRoute('forbidden', 2), to = R2.h[2], h = [to + 1, to];
  const conf = { v: 9, vals: { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN, 'loss.lose': [0.1, 0.1] } };
  const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 });
  await reach.doc('nations/' + a).set({ reg: 'forbidden', name: 'Battle A', j: JSON.stringify({ name: 'Battle A', pop: 20, wars: { [b]: { t: now - 86400000, g: 'c' } } }) });
  await reach.doc('nations/' + b).set({ reg: 'forbidden', name: 'Battle B', j: JSON.stringify({ name: 'Battle B', pop: 20 }) });
  await L.ledgerAppend(reach, { uid: a, reg: 'forbidden', parts: OFF, o: 'test', entries: [{ k: 'build', m: 'landship', mk: 1, c: 60 }] });
  await L.ledgerAppend(reach, { uid: b, reg: 'forbidden', parts: OFF, o: 'test', entries: [{ k: 'build', m: 'boltRifle', mk: 1, c: 300 }] });
  await F.forcesRef(reach, a).set({ div: { d1: { b: 'b1', n: 1, at: 0, rd: { gr: 1, p: 3, t: 0 }, mr: 'mX', s: [slot('landship', 60)] } }, rs: {}, rv: 4, reg: 'forbidden', v: 1, t: 1 });
  await F.forcesRef(reach, b).set({ div: { d1: { b: 'b1', n: 1, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: [slot('boltRifle', 200)] } }, rs: {}, rv: 7, reg: 'forbidden', v: 1, t: 1 });
  /* B's division at a base two hexes from the target: in range (#829) */
  await F.forceRef(reach, b, 'bas', 'b1').set({ reg: 'forbidden', c: R2.h[0], k: 'fort', w: 'Secret', lv: 1, at: 0 });
  /* A's own base beside it: in supply (#831) */
  await F.forceRef(reach, a, 'bas', 'b1').set({ reg: 'forbidden', c: to + 1, k: 'fort', w: 'Secret', lv: 1, at: 0 });
  await F.forceRef(reach, a, 'mar', 'mX').set({ reg: 'forbidden', div: 'd1', b: 'b1', h, g: 'oe', at: [end - 600000, end], end, st: 'go', k: 'at', to, fo: b, pt: 1, cs: true, due: 'dueBattleX', sea: false, cv: 9, v: 1, t: now });
  await reach.doc('caDue/dueBattleX').set({ reg: 'forbidden', k: 'arrive', at: end, dep: end - 600000, t: now, u: a, x: 'mX', d: { h } });
  let bt = '';
  try {
    const runs = await Promise.all([1, 2].map(() => R.resolveRegion(reach, 'forbidden', { now, parts: OFF, conf, dice: () => 0 })));
    const mine = runs.flatMap(r => r.ev).filter(e => e.u === a);
    assert.equal(mine.length, 1, JSON.stringify(mine)); assert.equal(mine[0].ok, true); assert.equal(mine[0].r.win, true);
    bt = mine[0].r.bt;
    const B = (await reach.doc('caBattles/' + bt).get()).data();
    assert.deepEqual({ a: B.a, d: B.d, dd: B.dd, hg: B.hg, win: B.win, cv: B.cv, lost: B.lost.d }, { a, d: b, dd: 'd1', hg: false, win: true, cv: 9, lost: [{ div: 'd1', i: 0, m: 'boltRifle', mk: 1, c: 20 }] });
    assert.equal((await reach.collection('caBattles').where('a', '==', a).get()).size, 1, 'one battle');
    /* the defender never signed in: its losses are in its ledger, once, and its division */
    const lose = (await L.ledgerEntries(reach, b)).entries.filter(e => e.k === 'lose');
    assert.deepEqual(lose.map(e => [e.m, e.c, e.r]), [['boltRifle', 20, bt]]);
    const army = (await F.forcesRef(reach, b).get()).data();
    assert.deepEqual([army.div.d1.s[0].u, army.rv, army.div.d1.df], [{ 1: 180 }, 8, end]);
    /* their crews, 800 a squad (#830): most wounded, the rest killed and off the pool; and what the battle taught them */
    const s0 = army.div.d1.s[0];
    assert.deepEqual([s0.wc, B.men.d, army.kd.n], [9600, { k: 6400, w: 9600 }, 6400]);
    assert.ok(s0.wh > end && s0.x > 0 && s0.x === B.xp.d && army.div.d1.lc === 0.5, JSON.stringify(army.div.d1));
    /* the march holds the hex, with a conquest anybody can check against the Reach's own public key; the region's record of
       who holds what names both nations and the march; the change of hands is told to the marches through it */
    const m = (await F.forceRef(reach, a, 'mar', 'mX').get()).data(), pub = (await reach.doc('referee/pub').get()).get('k');
    assert.deepEqual([m.w, m.st, m.hd, m.cw, m.cq.c, m.cq.t, m.cq.d], [true, 'in', true, end, to, end, b]);
    const key = crypto.createPublicKey({ key: Buffer.from(pub, 'base64'), format: 'der', type: 'spki' });
    for (const [s, text] of [[m.cq.s, sealText(a, to, end, '')], [m.cq.s2, sealText2(a, to, end, '', b)]]) assert.equal(crypto.verify('sha256', Buffer.from(text), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')), true);
    const H = (await holdRef(reach, 'forbidden', to).get()).data();
    assert.deepEqual([H.reg, H.c, H.u, H.d, H.m], ['forbidden', to, a, b, 'mX']);
    const told = runs.flatMap(x => x.ev).filter(e => e.k === 'ground'), left = (await reach.collection('caDue').where('k', '==', 'ground').get()).docs.map(d => d.get('d')).filter(d => d.w && d.w[to] === a);
    assert.equal(told.length + left.length, 1, 'told once, by these runs or the next: ' + JSON.stringify(told)); assert.ok(told.every(e => e.ok === true), JSON.stringify(told));
    assert.equal((await holdRef(db, 'forbidden', to).get()).exists, false, 'nobody holds anything in the real world');
    assert.equal((await db.doc('caBattles/' + bt).get()).exists, false, 'nothing in the real world');
  } finally {
    for (const u of [a, b]) { await F.forcesForget(reach, u); await L.ledgerForget(reach, u); await reach.doc('nations/' + u).delete(); }
    if (bt) await reach.doc('caBattles/' + bt).delete();
    /* and its forces gone, the hexes it held are nobody's (forcesForget) */
    assert.equal((await holdRef(reach, 'forbidden', to).get()).exists, false);
    for (const s of (await reach.collection('caDue').where('k', '==', 'ground').get()).docs) await s.ref.delete();
  }
});
