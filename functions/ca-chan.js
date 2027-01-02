/* The war channel as it is kept (#847; docs/ca-channel.md). What a channel and its lines hold, and who hears what, is
   functions/ca-chan-core.js; this writes it, in the transaction of whatever happened:

     chanOpen    a casus belli is sent (functions/ca-casus.js), or a war is begun without one (functions/ca-undeclared.js,
                 ca-pact-war.js)
     chanWar     its war begins
     chanSay     a line: battles, hexes and marches seen (functions/ca-march-due.js, ca-siege-due.js, ca-warn-due.js), sieges
                 (ca-siege-hold.js), ceasefires (ca-cease.js), offers of peace (ca-peace.js), counter-offers and refusals
                 (ca-casus-settle.js), and today's attacks (functions/index.js)
     chanEnd     peace, or a casus belli that led to no war: read only from then on
     chanBack    a settlement was not kept: the casus belli stands again, and so does the channel
     chanJoining, chanJoin, chanWith, chanLeave
                 a nation joins the war of an ally of its defence pact, and leaves it when its own is over

   Everything is written blind, as documents of its own: no read for a line, however long the war, and nothing here can keep a
   battle from being fought: what goes wrong is logged and left (calm). No player's request reaches any of it, so nobody can
   write in a channel. All a player can change of one is whether its own copy is muted (functions/ca-chan-mute.js). A nation the game plays has no copy. Refused (ca_off) with the rest of the forces outside the Forbidden
   Reach while ca1 is off. */
import { Timestamp } from 'firebase-admin/firestore';
import { CA_FORCES, forceRef, forcesGate, forcesSet } from './ca-forces.js';
import { WAR_COL } from './ca-war-core.js';
import { CHAN_DAYS, CHAN_KIND, LINE_KIND, chanHead, chanHears, chanJoined, chanJoins, chanOf, chanTell } from './ca-chan-core.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const DAY = 86400000;
const till = t => Timestamp.fromMillis(t + CHAN_DAYS * DAY);
const calm = (what, f) => { try { return f(); } catch (e) { console.warn('ca-chan', what, String(e && e.message).slice(0, 200)); return undefined; } };

/* every copy's own fields changed, whoever has one (us) */
function mark(w, db, us, cid, up, { reg, parts, now }) {
  forcesGate(reg, parts);
  for (const u of us) w.set(forceRef(db, u, CHAN_KIND, cid), { ...up, v: 1, t: now, reg }, { merge: true });
}
function say(w, db, C, k, src, { reg, parts, at, now }) {
  const L = chanTell(C, k, src);
  if (!L.length) return;
  /* one event has one id in every copy, and no reader can tell from it who else heard */
  const id = db.collection(CA_FORCES).doc().id;
  for (const { u, l } of L) forcesSet(w, db, u, { reg, parts, kind: LINE_KIND, id, data: { c: C.c, ...l, at, exp: till(at) }, now });
}

/* x: a casus belli with its id, or a war (chanOf). at: when it happened; now: the run's own time, or the request's */
export const chanSay = (w, db, x, k, src, o) => calm(k, () => { const C = chanOf(x); if (C && C.c) say(w, db, C, k, src, { ...o, at: o.at ?? o.now }); });
/* the same in a run of the resolver, for a war that is on: W as the run has it (functions/ca-war-due.js warNow) */
export const chanRun = (tx, ctx, W, k, src, at) => { if (W && W.st === 'war') chanSay(tx, ctx.db, W, k, src, { reg: ctx.reg, parts: ctx.parts, at, now: ctx.now }); };

export const chanOpen = (w, db, c, { reg, parts, now, at = now }) => calm('open', () => {
  const C = chanOf(c), nd = c.nd === true, war = nd || !!c.al;
  for (const u of chanHears(C, 'two')) forcesSet(w, db, u, { reg, parts, kind: CHAN_KIND, id: C.c, data: chanHead(c, u, { at, st: war ? 'war' : 'cas', wt: war ? at : 0 }), now });
  say(w, db, C, 'open', { by: c.u, ...(nd ? { nd } : {}), ...(c.al ? { al: c.aln } : {}) }, { reg, parts, at, now });
});
/* c: its casus belli; by: who began the war. One settled once and broken has an end that no longer counts */
export const chanWar = (w, db, c, { by, reg, parts, at, now }) => calm('war', () => {
  const C = chanOf(c);
  for (const u of chanHears(C, 'two')) mark(w, db, [u], C.c, { ...chanHead(c, u, { at: c.at, st: 'war', wt: at }), ed: null, exp: null }, { reg, parts, now });
  say(w, db, C, 'war', { by }, { reg, parts, at, now });
});
/* x: as chanSay's; how: one of CHAN_ENDS; o: true when a counter-offer was taken */
export const chanEnd = (w, db, x, { how, o = false, reg, parts, at, now }) => calm('end', () => {
  const C = chanOf(x);
  if (!C || !C.c) return;
  say(w, db, C, 'end', { w: how, o }, { reg, parts, at, now });
  mark(w, db, chanHears(C, 'all'), C.c, { st: 'end', ed: { t: at, w: how }, exp: till(at) }, { reg, parts, now });
});
export const chanBack = (w, db, c, { reg, parts, now, at = now }) => calm('back', () => {
  const C = chanOf(c);
  mark(w, db, chanHears(C, 'two'), C.c, { st: 'cas', ed: null, exp: null }, { reg, parts, now });
  say(w, db, C, 'broke', { by: c.d }, { reg, parts, at, now });
});

/* ── who joins ── */
/* the wars of one nation read at most, as its new one begins */
const WARS_READ = 10;
/* the wars the ones that begin join (chanJoins), in the save's transaction and before its writes. begin: [{c: the casus belli}] → for
   chanJoin, one list a war */
export async function chanJoining(tx, db, { reg, begin }) {
  const wars = {}, pact = {};
  const warsOf = async u => { if (!wars[u]) wars[u] = (await Promise.all(['a', 'd'].map(f => tx.get(db.collection(WAR_COL).where(f, '==', u).where('st', '==', 'war').limit(WARS_READ))))).flatMap(q => q.docs.map(s => s.data())).filter(W => W.reg === reg); };
  const pactOf = async us => { const l = [...new Set(us)].filter(u => pact[u] === undefined && !u.startsWith('npc-')); if (l.length) (await tx.getAll(...l.map(u => db.doc('allyOf/' + u)))).forEach((s, i) => { const v = s.exists ? s.get('s') : null; pact[l[i]] = plain(v) && typeof v.def === 'string' ? v.def : ''; }); };
  const out = [];
  for (const { c } of begin) {
    await pactOf([c.u, c.d]);
    for (const [x, y] of [[c.u, c.d], [c.d, c.u]]) if (pact[y]) { await warsOf(x); await pactOf(wars[x].map(V => (V.a === x ? V.d : V.a))); }
    out.push(chanJoins({ a: c.u, an: c.un, d: c.d, dn: c.dn }, wars, pact));
  }
  return out;
}
/* then, with its writes and after the wars themselves: c, the casus belli of the war that began; list: chanJoining's for it. The war
   joined says who joined it (jn), and the new war what it joined (ji), so that its end takes the nation out again */
export const chanJoin = (w, db, { c, list, reg, parts, at, now }) => calm('join', () => {
  const ji = {};
  for (const { V, who, nm, s } of list) {
    const jn = { ...(plain(V.jn) ? V.jn : {}), [who]: { nm, s, t: at } }, C = chanOf({ ...V, jn }), j = chanJoined(jn);
    w.update(db.doc(WAR_COL + '/' + V.p), { jn });
    V.jn = jn;
    /* its own copy, from now on: what was said before it joined stays with those who were there */
    forcesSet(w, db, who, { reg, parts, kind: CHAN_KIND, id: V.c, data: { ...chanHead({ id: V.c, u: V.a, un: V.an, d: V.d, dn: V.dn, nd: V.nd, w: V.at }, who, { at, st: 'war', wt: V.at, jn }) }, now });
    mark(w, db, chanHears(C, 'all').filter(u => u !== who), V.c, { j }, { reg, parts, now });
    say(w, db, C, 'join', { who, nm, s }, { reg, parts, at, now });
    ji[V.c] = { p: V.p, u: who };
  }
  if (Object.keys(ji).length) w.update(db.doc(WAR_COL + '/' + c.p), { ji });
});
/* the wars one of war W's two joined with it, whose latest documents are read before any write: [{c, p: the pair's two, u: who}] */
export const chanWith = W => Object.entries(W && plain(W.ji) ? W.ji : {}).filter(([, x]) => plain(x) && typeof x.p === 'string').map(([c, x]) => ({ c, p: x.p.split('~'), u: x.u }));
/* war W is over, and who joined another with it leaves that one. wars: chanWith's, as they were read, in its order. → those left, as
   they are now, for a run that goes on with them */
export const chanLeave = (w, db, W, wars, { reg, parts, at, now }) => calm('leave', () => chanWith(W).map(({ c, u: who }, i) => ({ V: wars[i], c, who }))
  .filter(({ V, c, who }) => V && V.c === c && V.st === 'war' && plain(V.jn) && plain(V.jn[who]) && !V.jn[who].x).map(({ V, who }) => {
  const jn = { ...V.jn, [who]: { ...V.jn[who], x: at } }, C = chanOf({ ...V, jn });
  w.update(db.doc(WAR_COL + '/' + V.p), { jn });
  /* told to all, the one that leaves last of all */
  say(w, db, chanOf(V), 'left', { who, nm: V.jn[who].nm }, { reg, parts, at, now });
  mark(w, db, chanHears(C, 'all'), V.c, { j: chanJoined(jn) }, { reg, parts, now });
  mark(w, db, [who], V.c, { j: chanJoined(jn), lf: at, exp: till(at) }, { reg, parts, now });
  return { ...V, jn };
})) || [];

/* a battle of war W fought by today's attack (functions/index.js), which has no report to open. took: the land passed; gone: one of
   the two has no land left, and the war is over with it */
export function chanFought(w, db, W, { u, foe, c, win, took, gone = false, reg, parts, now }) {
  if (!W || W.st !== 'war') return;
  const o = { reg, parts, at: now, now };
  chanSay(w, db, W, 'battle', { [u]: { h: c, as: 'a', w: win }, [foe]: { h: c, as: 'd', w: !win } }, o);
  if (took) chanSay(w, db, W, 'hex', { h: c, by: u }, o);
  if (gone) chanEnd(w, db, W, { how: 'void', ...o });
}
