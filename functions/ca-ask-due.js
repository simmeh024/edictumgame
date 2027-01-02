/* A passage that was asked for, as it is kept and as it ends (#927; docs/ca-passage.md). The rules are functions/ca-ask-core.js,
   what the two nations do about it functions/ca-ask.js, and what a march does on that land functions/ca-pass.js.

     askPut     writes the pair's own document (caAsks/{pair}, which no client reads) and the copy of each of the two
                (caForces/{uid}/ask/{the other nation}), with what that nation knows. One the game plays has no copy
     ASK_DUE    the resolver's due event of kind ask (functions/ca-resolver.js RES_KINDS): u the nation that asked, d {p: the pair}.
                It falls due when the time to answer is up, or the time of the passage, which the host's notice brings forward.
                With d.w it is one of two things that end either at once: 'war' (added with every war that begins,
                functions/ca-war.js warBegin; d.by: who began it), which finds nothing where the two had no business.
                Once the land is closed again, every march of the guest that goes by this passage clears it (passClear): one that
                is not there yet turns round, one that is there goes to the nearest hex it may stand on, and fights nothing. One
                on its way home goes on. Nothing of that where the two share an alliance by then, and are at no war: the land is
                open to it as a friend's
     askForget  a nation is dissolved (functions/index.js forget), or moves into or out of the roleplay region (roleplay-move.js rpClear): what it asked and was asked is over, and an offer of the other
                side's goes back to it

   Nothing here is told to anyone else: no line in the Dispatch, none in a war channel, and no war begins by it. */
import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import { caOn, caParts } from './ca-gate.js';
import { forceRef, forcesSet } from './ca-forces.js';
import { regionMs } from './forbidden.js';
import { MARCH_COL, armyKey, armyLoad, keyOf, passClear } from './ca-march-due.js';
import { PASS_COL, seatsIn } from './ca-pass.js';
import { isNpc } from './ca-npc-core.js';
import { ASK_COL, ASK_KIND, askKeep, askOver, askPair, askView } from './ca-ask-core.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';
const stale = () => new HttpsError('failed-precondition', 'That is over already.', { code: 'ca_ask_stale' });
export const askRef = (db, p) => db.doc(ASK_COL + '/' + p);
/* a nation that reads a copy: a player's */
export const askReads = u => !isNpc(u) && idOk(u);

/* A written, and the copies of its two (only: one of them alone) */
export function askPut(w, db, A, { reg, parts, now, only = '' }) {
  const exp = Timestamp.fromMillis(askKeep(A));
  w.set(askRef(db, A.p), { ...A, v: 1, t: now, exp });
  for (const u of A.us) if (askReads(u) && (!only || only === u)) forcesSet(w, db, u, { reg, parts, kind: ASK_KIND, id: u === A.u ? A.h : A.u, data: { ...askView(A, u, ms => regionMs(reg, ms)), exp }, now });
}

export const ASK_DUE = Object.freeze({
  n: 'a passage is over, or a request for one',
  async load(tx, ev, ctx) {
    const { db, reg } = ctx, D = plain(ev.d) ? ev.d : {}, [a, b] = typeof D.p === 'string' ? D.p.split('~') : [];
    if (!a || !b) throw stale();
    const s = await tx.get(askRef(db, D.p)), A = s.exists && s.get('reg') === reg ? s.data() : null;
    if (!A || (A.st !== 'ask' && A.st !== 'yes') || (!D.w && A.due !== ev.id)) throw stale();
    const L = { A, mar: [], arr: new Map(), line: null, kin: false };
    if (A.st !== 'yes') return L;
    const [mine, theirs] = (await tx.getAll(db.doc('allyOf/' + A.u), db.doc('allyOf/' + A.h))).map(x => seatsIn(x.exists ? x.data() : null));
    L.kin = !D.w && theirs.some(x => mine.includes(x));
    if (L.kin) return L;
    /* the guest's marches on their way, and what the server knows of the attacks among them (#856) */
    await armyLoad(tx, ctx, A.u);
    const div = (ctx.state.get(armyKey(A.u)) || {}).div, ids = [...new Set(Object.values(plain(div) ? div : {}).filter(x => plain(x) && idOk(x.mr)).map(x => x.mr))];
    const [ms, line] = await Promise.all([ids.length ? tx.getAll(...ids.map(id => forceRef(db, A.u, MARCH_COL, id))) : [], askReads(A.h) && idOk(A.u) ? tx.get(forceRef(db, A.h, PASS_COL, A.u)) : null]);
    L.mar = ms.filter(x => x.exists && x.get('reg') === reg).map(x => ({ ...x.data(), id: x.id })).filter(m => Array.isArray(m.fr) && m.fr.some(r => plain(r) && r.gr === A.i));
    L.line = line && line.exists ? line.data() : null;
    const seen = L.mar.filter(m => m.st === 'go' && m.k === 'at' && idOk(m.due));
    if (seen.length) (await tx.getAll(...seen.map(m => db.doc('caDue/' + m.due)))).forEach((x, i) => { if (x.exists) L.arr.set(seen[i].id, x.get('d')); });
    return L;
  },
  run(tx, ev, L, ctx) {
    const { db, reg, parts, now } = ctx, D = ev.d, key = 'ask:' + D.p, A = ctx.state.get(key) || L.A;
    if ((A.st !== 'ask' && A.st !== 'yes') || (!D.w && A.due !== ev.id)) throw stale();
    /* in a pause of the region's wars every march stands still, and so does this (#846) */
    if (ctx.pz && now >= ctx.pz.a && now < ctx.pz.x) { ctx.add(tx, { k: ASK_KIND, at: ctx.pz.x, dep: ev.dep, u: ev.u, d: D }); return { later: true }; }
    const { due, ...was } = A, B = askOver(was, now, { w: D.w, by: D.by }), out = { st: B.st, ...(B.w ? { w: B.w } : {}) };
    if (due && due !== ev.id) ctx.drop(tx, db, due);
    let till = 0;
    if (A.st === 'yes' && !L.kin) for (const m0 of L.mar) {
      const m = { ...(ctx.state.get(keyOf(A.u, m0.id)) || m0), id: m0.id };
      if (m.st !== 'go') continue;
      const r = passClear(tx, ctx, A.u, m, ev.at, A.i, L.arr.get(m0.id));
      if (r.do !== 'go') out[r.do] = (out[r.do] || 0) + 1;
      till = Math.max(till, r.x);
    }
    /* the line its host has of them says until when now */
    const at = PASS_COL + ':' + A.h + '/' + A.u, line = ctx.state.get(at) || L.line;
    if (till && line && line.gr === true && line.x !== till && line.x > now) {
      const { v: _v, t: _t, reg: _r, ...rest } = line, n = { ...rest, x: till };
      forcesSet(tx, db, A.h, { reg, parts, kind: PASS_COL, id: A.u, data: n, now });
      ctx.state.set(at, n);
    }
    askPut(tx, db, B, { reg, parts, now });
    ctx.state.set(key, B);
    return out;
  },
});

/* the wars about to begin, and what stands between their two nations: read before the war's writes. pairs: [[a, b], …] → the pairs
   whose request or passage it ends (functions/ca-war.js, ca-casus.js); askWarDue: the due event that does */
export async function askLive(tx, db, reg, pairs) {
  if (!pairs.length) return new Set();
  const l = await tx.getAll(...pairs.map(([a, b]) => askRef(db, askPair(a, b))));
  return new Set(l.filter(s => s.exists && s.get('reg') === reg && (s.get('st') === 'ask' || s.get('st') === 'yes')).map(s => s.get('p')));
}
export const askWarDue = (u, d, now) => ({ k: ASK_KIND, at: now, dep: now, u, d: { p: askPair(u, d), w: 'war', by: u } });

/* best effort, each on its own: the nation goes whatever happens here. → how many were ended */
export async function askForget(db, uid, now = Date.now()) {
  const q = await db.collection(ASK_COL).where('us', 'array-contains', uid).get();
  if (q.empty) return 0;
  const parts = await caParts(db), { dueDrop } = await import('./ca-resolver.js');
  let n = 0;
  for (const d of q.docs) try {
    n += await db.runTransaction(async tx => {
      const s = await tx.get(d.ref), A = s.exists ? s.data() : null;
      if (!A) return 0;
      const live = A.st === 'ask' || A.st === 'yes', { due, ...was } = A, B = live ? askOver(was, now, { w: 'gone' }) : was, o = A.us.find(u => u !== uid);
      if (due) dueDrop(tx, db, due);
      tx.delete(d.ref);
      if (caOn(A.reg, 'ca1', parts) && askReads(o)) forcesSet(tx, db, o, { reg: A.reg, parts, kind: ASK_KIND, id: uid, data: { ...askView(B, o, ms => regionMs(A.reg, ms)), exp: Timestamp.fromMillis(askKeep(B)) }, now });
      return live ? 1 : 0;
    });
  } catch (e) { console.warn('ca-ask forget', String(e && e.message).slice(0, 200)); }
  return n;
}
