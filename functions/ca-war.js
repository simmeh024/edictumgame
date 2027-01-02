/* A war begins, and what a save does to one that is on (#844; docs/ca-wars.md). The rules are functions/ca-war-core.js, how it
   ends functions/ca-war-due.js.

     warBegin        a war is kept from the moment it begins: caWars/{pair}, with its goal, its score at nothing and the due
                     event that looks at it when it could be over. Its casus belli is the one it began on.
     warSaves        for functions/civic.js settleSave, in its transaction and before its writes: the wars the save begins
                     with a casus belli or, at a price, without one (#843; casusWars hands them over; in the Forbidden Reach one
                     with a computer nation too, so that it can be tried there), and the wars whose end it asks for, by an offer
                     of peace or a surrender. Nothing is read for a save that does neither, nor where Citadel Ares 1 is off.
     warSavesNote    then, with its writes. An offer or a surrender only calls the due event forward: what the two records
                     say is judged in one place (WAR_DUE), by the next tick.
     truceUntil      how long the two are kept apart: by the server's own peace, else by one their records tell of. The same
                     war.truce days after any of them, a surrender too */
import { CA_REG, caLevers, caLvOpen, caOn, caParts } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { regionMs } from './forbidden.js';
import { num } from './war-rules.js';
import { casHexes, casMayWar } from './ca-casus-core.js';
import { casusList, casusOf, casusSet, isNpc } from './ca-casus-due.js';
import { warAgreed, warNew, warPc, warSpans } from './ca-war-core.js';
import { WAR_LEVER, WAR_PART, warDue, warRead, warSet } from './ca-war-due.js';
import { cardsOf } from './ca-card-core.js';
import { chanJoin, chanJoining, chanWar } from './ca-chan.js';
import { askLive, askWarDue } from './ca-ask-due.js';
import { askPair } from './ca-ask-core.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* offers of peace, surrenders and wars with computer nations one save can bring, at most */
const SAVE_MAX = 10;

/* war c (its casus belli) begins at t. was: the pair's last war, whose event goes with it. vals: the config's. → the war as
   written, or null while its numbers are not set */
export function warBegin(w, db, { c, t, was, reg, vals, now, add, drop }) {
  const T = warSpans(vals, ms => regionMs(reg, ms));
  if (!T) return null;
  if (was && was.due) drop(was.due);
  /* the demands and the counter-offer were cards already (#848) */
  const W = { ...warNew(c, casHexes(c.m || []), Math.max(t, c.at), T), ...cardsOf(c) }, n = warDue(W, W.x, now, add, drop);
  warSet(w, db, n, now);
  return n;
}

/* until when the two are kept apart, or 0. W: their latest war as it is kept (warRead), or null; mine, them: their records.
   The server's own peace has its own truce, which falls when the land it was made for is not handed over. One the two have
   agreed on goes before an end by the clock that no run has sealed yet: the run seals theirs too */
export function truceUntil({ W, mine, uid, them, d, reg, vals, now }) {
  const T = warSpans(vals, ms => regionMs(reg, ms)), P = warPc(W, now), pc = P ? P.t : 0;
  /* a computer nation has no record, and one with no war kept here has the game's own truce */
  const own = isNpc(d) ? 0 : warAgreed(mine, uid, them, d);
  const until = own && T && (own > pc || W.st !== 'peace') ? own + T.r : pc ? num(W.st === 'peace' ? W.tu : pc + W.T.r) : 0;
  return until > now ? until : 0;
}

/* the wars a save begins or asks an end for (above). cas: its wars with players that casusWars let through, each with its casus
   belli, or the document of one begun without ({c, t, W}); vals, parts, lv: the tests hand them in; read otherwise. → what warSavesNote writes, or null */
export async function warSaves(tx, db, { uid, reg, before, n, cas, now = Date.now(), vals, parts, lv }) {
  cas = cas || [];
  const was = (k, id) => (plain(before) && plain(before[k]) ? before[k][id] : undefined);
  const changed = (k, f) => (plain(n[k]) ? Object.keys(n[k]) : []).filter(id => /^[\w-]{1,128}$/.test(id) && id !== uid && f(id) && !same(n[k][id], was(k, id)));
  const over = [...new Set([...changed('peace', () => true), ...changed('surr', () => true)])].slice(0, SAVE_MAX);
  const npcs = reg === CA_REG ? changed('wars', id => isNpc(id) && num(n.wars[id] && n.wars[id].t) > 0).slice(0, SAVE_MAX) : [];
  if (!cas.length && !over.length && !npcs.length) return null;
  const P = parts || await caParts(db);
  if (!caOn(reg, WAR_PART, P)) return null;
  const begin = cas.map(({ c, t, W }) => ({ c, t, was: W })), look = [];
  if (npcs.length && caLvOpen(reg, WAR_LEVER, lv || await caLevers(db))) for (const id of npcs) {
    const c = casusList(await tx.get(casusOf(db, uid, id))).find(x => x.reg === reg && casMayWar(x, now));
    if (c) begin.push({ c, t: n.wars[id].t, by: n.wars[id].by === 1 ? id : uid, was: await warRead(tx, db, reg, uid, id, P) });
  }
  for (const id of over) { const W = await warRead(tx, db, reg, uid, id, P); if (W && W.st === 'war' && !begin.some(b => b.c.p === W.p)) look.push(W); }
  if (!begin.length && !look.length) return null;
  /* the wars of an ally of the defence pact that one of the two joins with it (#847) */
  const joins = begin.length ? await chanJoining(tx, db, { reg, begin }) : [];
  /* and what one of the two asked the other, or let it: a passage is over when their war begins (#927) */
  const asks = await askLive(tx, db, reg, begin.map(({ c }) => [c.u, c.d]));
  const { dueAdd, dueDrop } = await import('./ca-resolver.js');
  return { uid, joins, asks, reg, parts: P, begin, look, now, vals: vals || (await caCfgLoad()).vals, dueAdd, dueDrop };
}
export function warSavesNote(tx, db, { uid, joins = [], asks = new Set(), reg, parts, begin, look, now, vals, dueAdd, dueDrop }) {
  const add = e => dueAdd(tx, db, { reg, parts, now, ...e }), drop = id => dueDrop(tx, db, id), on = new Set();
  for (const { c, t, by, was } of begin) {
    /* one with a computer nation: its casus belli is spent here, as casusWarNote does for a player's */
    if (by) casusSet(tx, db, c.id, { ...c, st: 'war', live: false, wt: Math.max(t, c.at), wb: by }, now);
    if (asks.has(askPair(c.u, c.d))) add(askWarDue(c.u, c.d, now));
    const W = warBegin(tx, db, { c, t, was, reg, vals, now, add, drop });
    if (!W) continue;
    on.add(c);
    /* one begun without a casus belli opened its channel at war (functions/ca-undeclared.js undeclNote, ca-pact-war.js allyNote) */
    if (c.nd !== true && !c.al) chanWar(tx, db, c, { by: by || uid, reg, parts, at: W.at, now });
  }
  for (const W of look) warSet(tx, db, warDue(W, now, now, add, drop), now);
  /* after every war of this save is written: who joined is noted on the wars themselves */
  begin.forEach(({ c }, i) => { if (on.has(c) && joins[i] && joins[i].length) chanJoin(tx, db, { c, list: joins[i], reg, parts, at: now, now }); });
}
