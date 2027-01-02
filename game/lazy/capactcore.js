// GENERATED from functions/ca-pact-core.js by tools/ca-pact-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-pact-lazy.mjs
// The rules of defence pacts at war of Operation Citadel Ares as a lazy page (docs/ca-pacts.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).capactcore=function(G){
'use strict';
const {} = G;
/* Defence pacts while there is war: the rules (#850; docs/ca-pacts.md). One pure module, with no import, no clock and no Firebase:
   the server runs it (functions/ca-pact.js, ca-pact-war.js, ca-power.js) and the game the very same code as a lazy page,
   game/lazy/capactcore.js, written from it by node tools/ca-pact-lazy.mjs (a test fails while the copy is not current).

   Where the server keeps the wars (Citadel Ares 1 on, its lever Casus belli open):
     - a nation at war that joins or leaves a defence pact does so at peace. Until then its name waits in the alliance (wt);
     - no nation is at war because its ally is. A member that is attacked calls the others to arms, and each of them joins the war or
       does not: one that joins has a war of its own with the attacker, and makes its own peace;
     - a nation too small to attack keeps that protection whatever its allies do, until it joins a war itself. Beside an ally bigger
       than itself it can then be attacked by the other side of that war, however small it is. That is judged once, as the war is
       declared;
     - an ally adds nothing to a battle by being one: its divisions have to be there.

   In alliances/{id}:
     wt {uid: {k, t, by?, nm?, g?}}
       k    'in': it joins at peace; 'out': it leaves
       t    since when
       by   who let it in, or who removed it; nothing for one that came or goes by itself
       g    which nation of that account it was (its record's own creation), for one that joins
     wtl [uid…]   the same nations as a list, which the server finds them by */
const PACT_TYPE = 'def';
const PACT_WHY = Object.freeze({
  al_war_end: 'A member is at war. A defence pact cannot be ended before its members are at peace.',
  al_war_type: 'A member is at war. An alliance can become a defence pact, or stop being one, only while its members are at peace.',
  ca_al_pact: 'You are not in one defence pact with that nation.',
  ca_al_none: 'That war is over, so there is nothing to join.',
  ca_al_began: 'Your ally began that war itself. You can join a war only when your ally was attacked.',
  ca_al_side: 'That nation is only helping an ally of its own, so this is not a war you can join.',
  ca_al_old: 'That war began before you joined the pact, so you cannot join it.',
});
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const isNpc = id => typeof id === 'string' && id.startsWith('npc-');
const isPact = ty => ty === PACT_TYPE || !['trade', 'culture', 'research'].includes(ty);

/* is war W, as the server keeps it, on at t. One past its last moment is over, though its peace is still to be sealed */
const warLive = (W, t) => !!W && W.st === 'war' && fin(W.x) && W.x > t;

/* ── waiting for peace ── */
function waitOf(A, uid) {
  const e = A && plain(A.wt) ? A.wt[uid] : null;
  return plain(e) && (e.k === 'in' || e.k === 'out') ? { k: e.k, t: fin(e.t) ? e.t : 0, by: typeof e.by === 'string' ? e.by : '', g: fin(e.g) ? e.g : null } : null;
}
/* everyone who waits, the longest first: [{id, k, t, by, g}] */
const waitList = A => Object.keys(A && plain(A.wt) ? A.wt : {}).map(id => ({ id, ...(waitOf(A, id) || {}) })).filter(e => e.k).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
/* A with uid's place on it set to e, or taken off it (no e). → whether anything changed */
function waitPut(A, uid, e) {
  const was = plain(A.wt) ? A.wt : {}, had = !!was[uid];
  if (!e && !had) return false;
  const { [uid]: _, ...rest } = was;
  A.wt = e ? { ...rest, [uid]: { k: e.k, t: e.t, ...(e.by ? { by: e.by } : {}), ...(fin(e.g) ? { g: e.g } : {}) } } : rest;
  A.wtl = Object.keys(A.wt).sort();
  return true;
}
/* of what one nation waits for in several alliances ([{aid, e}…]), in the order it is settled: it leaves before it joins, and what
   it asked for first comes first */
const waitOrder = l => l.filter(x => x.e).sort((a, b) => (a.e.k === b.e.k ? 0 : a.e.k === 'out' ? -1 : 1) || a.e.t - b.e.t || (a.aid < b.aid ? -1 : 1));

/* ── a call to arms ── */
/* why nation uid may not join the war between its ally and foe, as a code of PACT_WHY; '' when it may. W: that war as the server keeps
   it; pact: the defence pact of each {me, ally}; since: when uid joined that pact; now: the time */
function callWhy({ W, ally, foe, pact, since, now }) {
  if (!pact || !pact.me || pact.me !== pact.ally) return 'ca_al_pact';
  if (!warLive(W, now) || !((W.a === foe && W.d === ally) || (W.d === foe && W.a === ally))) return 'ca_al_none';
  if (W.a !== foe) return 'ca_al_began';
  if (W.al) return 'ca_al_side';
  return fin(since) && since <= W.at ? '' : 'ca_al_old';
}

/* ── the exception to the protection of a smaller nation ── */
/* the allies nation b has joined in a war of theirs, for whom a is on the other side: then a may attack b however small b is, if one of
   them is bigger than b (bigger). wars: the wars that are on of each of the two {a, b}; of: the wars those were joined to, by
   pair; pact: the defence pact of each nation concerned. → their uids, in order.
   b joined by beginning a war of its own with an enemy of its ally (W.ji: functions/ca-chan.js chanJoin). One that was attacked itself
   joined nothing. a is on the other side when it is at war with that ally itself, or in one defence pact with the enemy b joined
   against */
function besideOf({ a, b, wars, of, pact, now }) {
  const out = new Set(), mine = pact[b] || '', theirs = pact[a] || '';
  if (!mine || theirs === mine) return [];
  const foes = new Set((wars.a || []).filter(W => warLive(W, now)).map(W => (W.a === a ? W.d : W.a)));
  for (const W of wars.b || []) {
    if (!warLive(W, now) || W.a !== b || !plain(W.ji)) continue;
    for (const x of Object.values(W.ji)) {
      const V = plain(x) && x.u === b ? of[x.p] : null, e = W.d, z = V ? (V.a === e ? V.d : V.a) : '';
      if (!V || !z || z === b || isNpc(z) || !warLive(V, now) || (V.a !== e && V.d !== e) || pact[z] !== mine) continue;
      if (foes.has(z) || (theirs && theirs === (pact[e] || ''))) out.add(z);
    }
  }
  return [...out].sort();
}
/* the pairs of the wars nation b joined, to be read before besideOf */
const besidePairs = (b, wars, now) => [...new Set((wars || []).filter(W => warLive(W, now) && W.a === b && plain(W.ji)).flatMap(W => Object.values(W.ji)).filter(x => plain(x) && x.u === b && typeof x.p === 'string').map(x => x.p))].sort();
/* is z the bigger of the two: more people, or stronger armed forces ({pop, power}; a power that is not known counts for nothing) */
const bigger = (z, b) => z.pop > b.pop || (fin(z.power) && fin(b.power) && z.power > b.power);
return Object.freeze({PACT_TYPE, PACT_WHY, isPact, warLive, waitOf, waitList, waitPut, waitOrder, callWhy, besideOf, besidePairs, bigger});
};
