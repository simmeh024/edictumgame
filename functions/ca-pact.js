/* Joining and leaving a defence pact at peace, the server's half (#850; docs/ca-pacts.md). The rules are functions/ca-pact-core.js;
   alliances are functions/alliances.js, which asks here before a nation comes or goes:

     pactHere    do the rules hold in a region: where the server keeps its wars (Citadel Ares 1 on, its lever Casus belli open).
                 Anywhere else an alliance is what it was, and nothing here reads or writes anything
     pactWars    the wars a nation has to end first before it joins or leaves alliance A; none when it may at once
     pactAtWar   the members of a defence pact that are at war, for what touches them all (ending it, its type, a merger)
     waitSet     its name put on the alliance's list (wt), and on the wars it has (wl), so that the end of each sets a due event of
                 kind pact: functions/ca-war-due.js warCall, functions/ca-pact-due.js
   alTally, once a day, sets that event for everyone who still waits, should one have been missed. */
import { caLevers, caLvOpen, caOn, caParts } from './ca-gate.js';
import { WAR_COL } from './ca-war-core.js';
import { isPact, waitOf, waitPut, warLive } from './ca-pact-core.js';

export const PACT_KIND = 'pact', PACT_PART = 'ca1', PACT_LEVER = 'cb';
/* the wars of one nation read at most, on each side; and of a region */
const WARS_READ = 20, WARS_ALL = 500;
const isNpc = id => typeof id === 'string' && id.startsWith('npc-');

/* parts, lv: the caller's, when it has them (the tests, a run of the resolver); read otherwise, at most every 30 seconds */
export async function pactHere(db, reg, parts, lv) {
  return caOn(reg, PACT_PART, parts || await caParts(db)) && caLvOpen(reg, PACT_LEVER, lv || await caLevers(db));
}
/* the wars nation uid has now, as the server keeps them, whoever began them */
export async function warsOf(tx, db, uid, { reg, now }) {
  const q = await Promise.all(['a', 'd'].map(f => tx.get(db.collection(WAR_COL).where(f, '==', uid).where('st', '==', 'war').limit(WARS_READ))));
  return q.flatMap(s => s.docs.map(x => x.data())).filter(W => W.reg === reg && warLive(W, now));
}
export async function pactWars(tx, db, { A, uid, now, parts, lv }) {
  return isPact(A.ty) && !isNpc(uid) && await pactHere(db, A.reg, parts, lv) ? warsOf(tx, db, uid, { reg: A.reg, now }) : [];
}
export async function pactAtWar(tx, db, { A, now, parts, lv }) {
  if (!await pactHere(db, A.reg, parts, lv)) return [];
  const q = await tx.get(db.collection(WAR_COL).where('reg', '==', A.reg).where('st', '==', 'war').limit(WARS_ALL)), out = new Set();
  for (const s of q.docs) { const W = s.data(); if (warLive(W, now)) for (const u of [W.a, W.d]) if (!isNpc(u) && A.mem && A.mem[u]) out.add(u); }
  return [...out].sort();
}
/* what an alliance's document says of who waits, for a write; nothing where nobody ever did */
export const waitDoc = A => (A.wtl ? { wt: A.wt, wtl: A.wtl } : {});
/* uid waits for peace on alliance A (ref), since now; e: {k, by?, g?}; wars: pactWars'. more: what else of the document changes with it.
   One that waits for the same already goes on waiting from when it began, as it was asked first */
export function waitSet(tx, db, { ref, A, uid, e, wars, more = {}, now }) {
  const was = waitOf(A, uid);
  if (!was || was.k !== e.k) waitPut(A, uid, { ...e, t: now });
  tx.update(ref, { ...more, ...waitDoc(A) });
  for (const W of wars) if (!(W.wl || []).includes(uid)) tx.update(db.doc(WAR_COL + '/' + W.p), { wl: [...(W.wl || []), uid] });
}
