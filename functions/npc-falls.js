/* Computer nations fall too (31 December 2026; docs/npc-falls.md). A player at war of conquest with a computer nation lays siege
   to its capital and storms it, as it would a player's (functions/index.js, siege and battle). With the capital the nation
   itself is gone: off the map and out of the Assembly, for good.

   What says so is the siege, as for a player: sieges/{a}_{npc}_{t} with st 'fell', which every game of the region reads. On it:
     cd   the other computer nations of the region that condemn the attack, by id: each one still standing rolls the dice
          once, at COND_P (condemners). They think less of the conqueror (the game), and the region's Assembly gets a motion
          to condemn it (game/parts/js/0200-everyone-else.js, asmFallMotions)
     m    what it was, for its monument, as far as the server knows it (npcMemorial)

   npcFalls/{reg} {f: {npc: {t, by, an, dn, id, cd}}} keeps a region's falls together for the server, written in the same
   transaction as the siege. No game reads it (no rule names it, so none may). It is what the Assembly counts by (fallList),
   and what refuses a battle, a treaty, a joint venture or an alliance with a nation that is gone (npcFell). Kept for each
   database, as the siege is: the Forbidden Reach's computer nations fall in the Reach alone, until its next reset
   (functions/fr-reset.js).

   Once the fall is written, functions/npc-sweep.js ends what was still running with it. */
import crypto from 'node:crypto';
import { npcArmy, npcGround, npcOf, npcPopAt } from './ca-npc-core.js';
import DATA from './civic-data.json' with { type: 'json' };

/* the chance that one computer nation condemns the fall of another (the owner's: "roll a dice, 30% chance") */
export const COND_P = 0.3;
const COL = 'npcFalls', plain = o => !!o && typeof o === 'object' && !Array.isArray(o), text = (v, k = 40) => (typeof v === 'string' ? v.slice(0, k) : '');

export const npcFallsRef = (db, reg) => db.doc(COL + '/' + reg);
/* the falls of a region as its document has them: {npc: {t, ...}} */
export const npcFallsOf = snap => { const f = snap && snap.exists ? snap.get('f') : null; return plain(f) ? f : {}; };
/* whether computer nation id has fallen in its region: read in transaction tx, or on its own ({get: r => r.get()}) */
export async function npcFell(tx, db, reg, id) { return !!npcFallsOf(await tx.get(npcFallsRef(db, reg)))[id]; }
/* a region's falls for its Assembly (assemblyEngine's opts.falls), oldest first: [{d, t, a, an, dn, id, cd}] */
export const fallList = snap => Object.entries(npcFallsOf(snap)).filter(([, F]) => plain(F) && Number(F.t) > 0)
  .map(([d, F]) => ({ d, t: Number(F.t), a: text(F.by, 128), an: text(F.an), dn: text(F.dn), id: text(F.id, 300), cd: Array.isArray(F.cd) ? F.cd.filter(x => typeof x === 'string').slice(0, 40) : [] }))
  .sort((a, b) => a.t - b.t || (a.d < b.d ? -1 : 1));

/* its capital's hex, where the server knows it (functions/ca-npc-land.json; the exiles of Haalesh settle while it runs) */
export function npcCapital(id) { const g = npcGround(id); return g && Number.isInteger(g.cap) ? g.cap : null; }
/* its army, as npcArmy works it out from its founding papers: what the final assault's odds are held to, as a player's
   capital's are to the army of its last save. 0 (no bound) for one the server knows no papers of */
export function npcDefence(id, now) { const x = npcOf(id); return x ? npcArmy(x, now) : 0; }

/* the computer nations of region reg by its papers: [{id, name}], the exiles of Haalesh among them once they have settled */
const roster = reg => { const R = [...(DATA.regions || []), ...(DATA.hidden ? [DATA.hidden] : [])].find(r => r.id === reg); return R && Array.isArray(R.npcs) ? R.npcs : []; };
/* those of the others still standing that condemn the fall of d: one roll each. roll: () => 0 to 1, for the tests */
export function condemners(reg, d, falls, roll = () => crypto.randomInt(0, 1e6) / 1e6) {
  return roster(reg).map(x => x.id).filter(id => id !== d && !(falls && falls[id])).filter(() => roll() < COND_P);
}
/* what it was, for its monument (war-rules.js memorial): its people. The game has its flag, its leader and the rest */
export function npcMemorial(id, now) { const x = npcOf(id), g = x ? npcGround(id) : null; return { npc: 1, pop: x ? Math.round(npcPopAt(x, now) * 100) / 100 : 0, ct: g ? g.cities.length + 1 : 1 }; }
/* the fall as the server keeps it, in transaction tx beside its siege: falls, the region's as read in tx. The mark on the
   Assembly's own document has its view read again at once, not when the minute it is kept for is over (civic.js regionBase) */
export function npcFallPut(tx, db, reg, falls, d, F) {
  tx.set(npcFallsRef(db, reg), { reg, f: { ...falls, [d]: F } });
  tx.set(db.doc('assemblyRegions/' + reg), { npcf: F.t }, { merge: true });
}
