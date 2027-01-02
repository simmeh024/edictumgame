/* Passage through friendly land, the server's half (#925; docs/ca-marches.md › Passage; ideas 679, 681 and 688 in the private
   design document). The rules are functions/ca-march-core.js: what land is open to a nation's armies, and what a march may do on
   it. The server knows no map of whose land is whose, so the page names the host of every friendly hex, as it names the nation of
   every enemy one; whether that nation is a friend is the server's to say:

     passOpen   at a march's departure: the first of its hosts whose land is closed to it. A host is open while the two nations
                share an alliance, of any type (a seat each in the same one: allyOf/{id}.s, functions/alliances.js), and are not at
                war with each other. What it finds holds for the whole march: one that has set out, or is on its way home, goes on
                through the land of a nation that is no friend any more, and is never stranded there.
                A host that is no friend is open too where it let the nation over its land for a time (#927, caAsks/{pair}): for
                those hexes alone, and only to a march that is off them before the time is up (functions/ca-march.js). Its
                stretches there name the request (gr), by which they are found again when it is over (functions/ca-ask-due.js)
     PASS_DUE   the resolver's due event of kind pass (functions/ca-resolver.js RES_KINDS): u whose march, x the march, d.i the
                stretch of friendly land (the march's fr). Once it comes onto that land, its host gets a line:
                caForces/{host}/pas/{nation} {f, a, x, m}: whose army, from when until when it is there, and the marches of the
                divisions that are; gr: true of one the host let through, as no friend (#927). One document a nation, so the next passing takes the place of the last; divisions there at the
                same time are one line. Nobody is told by push or post. A march that turned back before it was there leaves no line, and
                its way home has none. Then the event for its next stretch is added
   The host learns neither where the march goes nor what marches. Nothing here runs outside the Forbidden Reach while ca1 is off
   (dueAdd, forcesSet). */
import { forceRef, forcesSet } from './ca-forces.js';
import { NATION_FIELDS, foeSaved, keyOf, marchRefOf } from './ca-march-due.js';
import { heldMarch } from './ca-pause-core.js';
import { isNpc } from './ca-npc-core.js';
import { peaceLay } from './ca-war-core.js';
import { warRead } from './ca-war-due.js';
import { warOf } from './war-rules.js';
import { ASK_COL, askLets, askPair } from './ca-ask-core.js';

export const PASS_KIND = 'pass', PASS_COL = 'pas';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
/* an id that may name a document of a kind (functions/ca-forces.js) */
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';

/* the alliances a nation has its seat in, one a type, from its entry (allyOf/{id}'s data). One it only waits for, because it holds
   another of that type, is not among them: until it has the seat it is no member (politics) */
export const seatsIn = d => (!plain(d) ? [] : d.v === 2 ? Object.values(plain(d.s) ? d.s : {}) : [d.a]).filter(x => typeof x === 'string' && x);

/* in the caller's transaction, before its writes. rec: nation uid's saved record; hosts: marchRules's; f: {[hex]: the host it
   belongs to}. → {shut: the id of the first host whose land is closed to it, or '', by: {[host]: {i, x}}, those that let it over
   their land for a time: the request, and until when} */
export async function passOpen(tx, db, { uid, reg, parts, rec, hosts, f = {}, now = Date.now() }) {
  const by = {};
  if (!hosts.length) return { shut: '', by };
  const [seats, nats, wars] = await Promise.all([
    tx.getAll(...[uid, ...hosts].map(u => db.doc('allyOf/' + u))),
    tx.getAll(...hosts.map(u => db.doc('nations/' + u)), { fieldMask: [...NATION_FIELDS] }),
    Promise.all(hosts.map(u => warRead(tx, db, reg, uid, u, parts))),
  ]);
  const [mine, ...theirs] = seats.map(s => seatsIn(s.exists ? s.data() : null)), kin = i => theirs[i].some(a => mine.includes(a)), not = hosts.filter((u, i) => !kin(i));
  if (not.length) (await tx.getAll(...not.map(u => db.doc(ASK_COL + '/' + askPair(uid, u))))).forEach((s, i) => {
    const h = not[i], A = s.exists && s.get('reg') === reg ? askLets(s.data(), { u: uid, h, hexes: Object.keys(f).filter(c => f[c] === h).map(Number), t: now }) : null;
    if (A) by[h] = A;
  });
  const shut = hosts.find((u, i) => {
    if (!kin(i) && !by[u]) return true;
    const P = peaceLay(wars[i], uid, rec, u, foeSaved(nats[i], u, reg, rec, uid), now), at = seats[i + 1].get('reg');
    /* a computer nation with no army here has no record of its own: the marcher's says whether the two are at war, and made peace */
    const them = P.them || (isNpc(u) && at === reg ? { peace: { [uid]: P.mine.peace && P.mine.peace[u] } } : null);
    if (!them) return true;
    const w = warOf(P.mine, uid, them, u, now);
    return !!w && !w.surr;
  }) || '';
  return { shut, by };
}

/* the event for the next stretch of friendly land of a march, from its i-th on, whose host is a player's nation; nothing when none is
   left. add: adds a due event; m: the march ({at, fr}) */
export function passNext(add, { m, i = 0, u, x }) {
  const fr = Array.isArray(m.fr) ? m.fr : [];
  for (let k = i; k < fr.length; k++) if (!isNpc(fr[k].u) && idOk(u)) { add({ k: PASS_KIND, at: m.at[fr[k].i], dep: m.at[0], u, x, d: { i: k } }); return; }
}

/* the line its host has (was: the one it had, or null) once a division of nation f is on its land from a until x; m: its march;
   gr: as the host let it, and no friend */
export function passLine(was, { f, a, x, m, gr = false }) {
  const on = plain(was) && fin(was.x) && fin(was.a) && was.x >= a, ms = on && Array.isArray(was.m) ? was.m : [];
  return { f, a: on ? was.a : a, x: on ? Math.max(was.x, x) : x, m: ms.includes(m) ? ms : [...ms, m].slice(-40), ...(gr ? { gr: true } : {}) };
}

export const PASS_DUE = Object.freeze({
  n: 'an army comes onto friendly land',
  async load(tx, ev, ctx) {
    if (!idOk(ev.u) || !idOk(ev.x)) return {};
    const s = await tx.get(marchRefOf(ctx.db, ev.u, ev.x)), m = s.exists ? s.data() : null, i = plain(ev.d) ? ev.d.i : null;
    const r = m && Array.isArray(m.fr) && Number.isInteger(i) && plain(m.fr[i]) ? m.fr[i] : null;
    if (!r || isNpc(r.u)) return { m };
    const l = await tx.get(forceRef(ctx.db, r.u, PASS_COL, ev.u));
    return { m, r, line: l.exists ? l.data() : null };
  },
  run(tx, ev, L, ctx) {
    const m0 = ctx.state.get(keyOf(ev.u, ev.x)) || L.m, add = o => ctx.add(tx, o);
    /* it turned back before it came this far (bk: when). One that is there by now, or home again, did pass: the server was late */
    if (!m0 || !L.r || (fin(m0.bk) && m0.bk <= m0.at[L.r.i])) return { over: true };
    /* in a pause of the region's wars it waits where it is (#846) */
    const m = (ctx.pz && heldMarch(m0, ctx.pz)) || m0, r = L.r, next = () => passNext(add, { m, i: ev.d.i + 1, u: ev.u, x: ev.x });
    /* what is still friendly land of the stretch: hexes change hands */
    let k = r.i;
    while (k <= r.j && m.g[k] !== 'f') k++;
    if (k > r.j) { next(); return { gone: true }; }
    /* the ground held it up */
    if (m.at[k] > ctx.now) { add({ k: PASS_KIND, at: m.at[k], dep: m.at[0], u: ev.u, x: ev.x, d: { i: ev.d.i } }); return { later: true }; }
    const key = 'pas:' + r.u + '/' + ev.u, line = passLine(ctx.state.get(key) || L.line, { f: ev.u, a: m.at[k], x: m.at[r.j + 1], m: ev.x, gr: !!r.gr });
    forcesSet(tx, ctx.db, r.u, { reg: ctx.reg, parts: ctx.parts, kind: PASS_COL, id: ev.u, data: line, now: ctx.now });
    ctx.state.set(key, line);
    next();
    return { h: r.u };
  },
});
