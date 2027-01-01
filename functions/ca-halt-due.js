/* A ceasefire or a peace takes effect in the field, or a nation of the war is gone (#845, #851; docs/ca-ceasefires.md; ideas 448
   and 457 in the private design document). The handler of the resolver's due events of kind halt (functions/ca-resolver.js RES_KINDS): u the war's attacker,
   d {p: the pair, w: 'cease', 'peace' or 'gone', at: when it began}. Added when a ceasefire begins and when its end moves
   (functions/ca-cease.js), with every peace (functions/ca-war-due.js warEnded), and when a war is void because one of the two fell
   asleep, was dissolved or moved away (WAR_DUE; functions/ca-quit-leave.js quitForget, which has deleted the war itself).

     both    marches under way against the other side are called back, with their whole readiness point and their place in the
             conquest cap (functions/ca-march-due.js callBack): attacks on its land or on a division of its, and moves to a hex
             held on its land. A warning given of one goes with it (#856, functions/ca-warnings.js);
     cease   sieges between the two stand still until it is over: of a base (functions/ca-siege-hold.js siegeStill), and today's
             of a capital or a city (stillDoc). Every division stays where it stands;
     peace   sieges are lifted, every division on a hex of the other's land goes home and the hold on that hex goes with it.
             Land that has passed stays with the nation that holds it, but for what the terms hand over: hexes given in to
             change hands by their land deal (functions/ca-casus-settle.js), and so do those an offer of peace named (#848,
             functions/ca-peace-core.js peaceGives). A nation that offered peace with its withdrawal in its record (pterm
             'return') has given all of it back. Its divisions there go home too;
     gone    as in a peace, but no land is handed over, and a base besieged may be gone with its nation. What the other nation still
             had goes with its army (functions/ca-quit-leave.js), so mostly the one that stays has anything here.

   Everything is of these two nations alone: a march against a third, or an ally's, goes on. */
import { HttpsError } from 'firebase-functions/v2/https';
import { ceaseStill } from './ca-cease-core.js';
import { holdRef } from './ca-fight.js';
import { forceRef } from './ca-forces.js';
import { peaceGives } from './ca-peace-core.js';
import { nationJSON } from './eligibility.js';
import { marchAt, marchHolds } from './ca-march-core.js';
import { MARCH_COL, armyKey, armyLoad, callBack, holdKey, keyOf, turnHome } from './ca-march-due.js';
import { siegeBases, siegeLift, siegeStill, siegeTag } from './ca-siege-hold.js';
import { warLoad, warNow } from './ca-war-due.js';

/* over for good: divisions go home and sieges are lifted */
const forGood = w => w === 'peace' || w === 'gone';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';
const stale = () => new HttpsError('failed-precondition', 'That is over already.', { code: 'ca_halt_stale' });
const num = x => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const last = m => m.h[m.h.length - 1];
/* whose land a hex held in the field is, where it has not passed (ps): the nation it was taken from, unless the hold says another */
const landOf = H => H.lo || (plain(H.sg) && H.sg.o) || H.d;

/* today's sieges of a capital and of a city between the two (functions/index.js; no index beyond the single fields') */
const SIEGE_COLS = Object.freeze(['sieges', 'csieges']), SIEGE_READ = 20;
const siegesOf = async (tx, db, a, d) => (await Promise.all(SIEGE_COLS.map(c => tx.get(db.collection(c).where('a', '==', a).where('d', '==', d).limit(SIEGE_READ))))).flatMap(q => q.docs).filter(s => s.get('st') === 'on').map(s => ({ ref: s.ref, x: s.data() }));

export const HALT_DUE = Object.freeze({
  n: 'the fighting stops',
  async load(tx, ev, ctx) {
    const { db, reg } = ctx, D = plain(ev.d) ? ev.d : {}, [a, d] = typeof D.p === 'string' ? D.p.split('~') : [];
    if (!a || !d || (D.w !== 'cease' && !forGood(D.w))) throw stale();
    /* one whose nation is dissolved has no document any more */
    const W = await warLoad(tx, ctx, a, d) || (D.w === 'gone' ? { a, d, p: D.p, at: num(D.at), st: 'void' } : null);
    if (!W) throw stale();
    const L = { W, mar: {}, holds: new Map(), old: [], arr: new Map() }, hexes = new Set();
    for (const u of [W.a, W.d]) {
      await armyLoad(tx, ctx, u);
      const div = (ctx.state.get(armyKey(u)) || {}).div, ids = [...new Set(Object.values(plain(div) ? div : {}).filter(x => plain(x) && idOk(x.mr)).map(x => x.mr))];
      L.mar[u] = ids.length ? (await tx.getAll(...ids.map(id => forceRef(db, u, MARCH_COL, id)))).filter(s => s.exists && s.get('reg') === reg).map(s => ({ ...s.data(), id: s.id })) : [];
      for (const m of L.mar[u]) { const c = m.st === 'go' ? last(m) : marchAt(m); if (Number.isInteger(c) && c >= 0) hexes.add(c); }
    }
    /* what the server knows of the attacks on their way, on their arrivals: who saw one, and when it is looked at next (#856) */
    const seen = [W.a, W.d].flatMap(u => L.mar[u].filter(m => m.st === 'go' && m.k === 'at' && idOk(m.due)).map(m => ({ k: keyOf(u, m.id), due: m.due })));
    if (seen.length) (await tx.getAll(...seen.map(x => db.doc('caDue/' + x.due)))).forEach((s, i) => { if (s.exists) L.arr.set(seen[i].k, s.get('d')); });
    const list = [...hexes];
    if (list.length) (await tx.getAll(...list.map(c => holdRef(db, reg, c)))).forEach((s, i) => { if (s.exists) L.holds.set(list[i], s.data()); });
    for (const H of L.holds.values()) if (plain(H.sg) && [W.a, W.d].includes(H.u) && [W.a, W.d].includes(H.sg.o)) await siegeBases(tx, ctx, H.sg.o, H.sg.b);
    /* who gave back what it took, as it offered this peace */
    L.gave = new Set();
    if (D.w === 'peace') (await tx.getAll(db.doc('nations/' + W.a), db.doc('nations/' + W.d))).forEach((s, i) => { const [u, o] = i ? [W.d, W.a] : [W.a, W.d], n = s.exists ? nationJSON(s) : {}; if (plain(n.pterm) && n.pterm[o] === 'return' && num(plain(n.peace) && n.peace[o]) >= W.at) L.gave.add(u); });
    if (D.w === 'cease') L.old = (await Promise.all([siegesOf(tx, db, W.a, W.d), siegesOf(tx, db, W.d, W.a)])).flat();
    return L;
  },
  run(tx, ev, L, ctx) {
    const { db, reg, now } = ctx, { p, w } = ev.d, [a, d] = p.split('~'), W = warNow(ctx, a, d) || L.W, cf = w === 'cease' ? W && W.cf : null;
    /* over since, by a peace of its own event; or a war that began again */
    if (!W || (w === 'cease' ? W.st !== 'war' || !cf || cf.at !== ev.d.at : W.st !== (w === 'gone' ? 'void' : 'peace'))) throw stale();
    const at = Math.max(ev.d.at, W.at), out = { w, back: 0, home: 0, still: 0 };
    const marOf = u => L.mar[u].map(m => ({ ...(ctx.state.get(keyOf(u, m.id)) || m), id: m.id }));
    const hold = c => (ctx.state.has(holdKey(c)) ? ctx.state.get(holdKey(c)) : L.holds.get(c)) || null;
    const put = (c, H) => { if (H) tx.set(holdRef(db, reg, c), H); else tx.delete(holdRef(db, reg, c)); ctx.state.set(holdKey(c), H); };
    for (const [u, o] of [[W.a, W.d], [W.d, W.a]]) {
      const theirs = marOf(o), gives = w === 'peace' ? peaceGives(W.pc, u) : [], field = H => H.ps !== true || L.gave.has(u) || gives.includes(H.c);
      for (const m of marOf(u)) {
        if (m.st !== 'go') continue;
        const to = last(m), H = hold(to);
        const against = m.k === 'at' ? m.fo === o || (!!H && H.u === o && theirs.some(x => marchHolds(x, to))) : !!H && H.u === u && field(H) && landOf(H) === o;
        if (against) { callBack(tx, ctx, u, m, at, w, L.arr.get(keyOf(u, m.id))); out.back++; }
      }
      /* the hexes its divisions stand on */
      const mine = marOf(u).filter(m => m.st === 'in' || m.st === 'stop');
      for (const c of new Set(mine.map(marchAt))) {
        const H = c >= 0 ? hold(c) : null;
        if (!H || H.u !== u || !field(H) || landOf(H) !== o) continue;
        const there = mine.filter(m => marchAt(m) === c);
        if (forGood(w)) {
          const over = plain(H.sg) ? siegeLift(tx, ctx, H, { how: 'peace', at }) : null;
          for (const m of there) out.home += turnHome(tx, ctx, u, [m], c, at, { cs: false, cb: w, ...(over && plain(m.sg) ? over : {}) });
          put(c, null);
        } else if (plain(H.sg)) {
          const sg = siegeStill(tx, ctx, H, cf);
          if (!sg) continue;
          put(c, { ...H, sg });
          for (const m of there) if (plain(m.sg)) { const up = { sg: siegeTag(sg) }; tx.update(forceRef(db, u, MARCH_COL, m.id), { ...up, t: now }); ctx.state.set(keyOf(u, m.id), { ...m, ...up }); }
          out.still++;
        }
      }
    }
    for (const { ref, x } of L.old) { const { by, pz, cp } = ceaseStill(x, cf); if (by) { tx.update(ref, { pz, cp }); out.still++; } }
    return out;
  },
});
