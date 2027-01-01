/* The military buildings move to the first base, the rules (#808; docs/ca-bld-move.md; ideas 49, 438 and 494). Pure: no
   Firebase and no clock. functions/ca-bld-move.js runs it for a nation, functions/ca-bases.js for one whose first base
   comes later, and Muster Day's report says with it what would move.

   Five round-one buildings merge into their base versions (MOVE_BLD). Nothing is taken out of the saved nation: a building
   that has moved stays in its city's record, and the game stops counting it there (game/parts/js/2027-01-01-ca-bld-move.js)
   while ca1 is on. So turning ca1 back gives every building back as it was.

   A building's level at the base follows its upgrades (movedLevel): level I without any, one level more for each, V at
   most. The Staff HQ has two buildings' levels in it: a General Staff arrives at I to III, High Command at IV or V. Of
   several Barracks the best one counts. What is under way or waiting in the construction queue is paid for, so it counts
   as finished.

   At the base (moveInto) a level is never lowered: a base building that stands there already keeps its own level when
   that is higher. A moved building takes no slot (mu, as functions/ca-bld-core.js bldUsed reads it). The base is raised to
   the level its highest moved building needs, free, and never lowered; one being raised at that moment is left to finish. */
import { BLD, BLD_TOP, bldLevel, bldSubject } from './ca-bld-core.js';

/* the city's building → the base's. The Naval Dockyard stays in its city until there are naval bases, and the Fortress is
   its city's own defence. The game's MV_B is the same (test/ca-bld-move.test.mjs) */
export const MOVE_BLD = Object.freeze({ barracks: 'barracks', milhosp: 'hospital', staffhq: 'staff', armoury: 'depot', drillyard: 'drill' });
export const MOVE_KEYS = Object.freeze(Object.keys(MOVE_BLD));
/* the base level of a building with 0 to 5 upgrades; of a General Staff; of High Command */
export const MOVE_LV = Object.freeze([1, 2, 3, 4, 5, 5]);
export const MOVE_GS = Object.freeze([1, 1, 2, 2, 3, 3]);
export const MOVE_HC = Object.freeze([4, 4, 4, 5, 5, 5]);
/* the ledger's origin for what the move seals */
export const MOVE_O = 'bldMove';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const UG = 5;

/* a building's upgrades, 0 to 5, with the one under way and those waiting (the game's cxBldExtras: ug, uu, uq; a record
   from before the coloured upgrades has lv 2 or 3, and lu for the next) */
export function upgradesOf(b) {
  const old = l => (l === 3 ? 5 : l === 2 ? 4 : 0);
  let u = Number.isInteger(b.ug) && b.ug >= 1 && b.ug <= UG ? b.ug : old(b.lv);
  if (!b.uu && plain(b.lu) && old(b.lu.l) > u) return old(b.lu.l);
  for (const q of [b.uu, ...(Array.isArray(b.uq) ? b.uq.slice(0, UG) : [])]) if (plain(q) && q.u === u + 1 && q.u <= UG) u = q.u;
  return u;
}
/* the base level a city's building b arrives at, 0 for one that does not move */
export function movedLevel(b) {
  if (!plain(b) || typeof b.k !== 'string' || !Object.hasOwn(MOVE_BLD, b.k) || !fin(b.d)) return 0;
  const retool = plain(b.tu) && b.tu.l >= 2, tier = Number.isInteger(b.tr) && b.tr >= 2;
  if (b.k === 'staffhq') return retool && !tier ? MOVE_HC[0] : (tier ? MOVE_HC : MOVE_GS)[upgradesOf(b)];
  return tier || retool ? BLD_TOP : MOVE_LV[upgradesOf(b)];
}
/* what a saved nation's cities send to its base: {base key: level}, the best of each kind */
export function movedOf(rec) {
  const out = {};
  for (const c of plain(rec) && Array.isArray(rec.cities) ? rec.cities.slice(0, 300) : []) {
    for (const b of plain(c) && Array.isArray(c.b) ? c.b.slice(0, 40) : []) {
      const lv = movedLevel(b);
      if (lv) out[MOVE_BLD[b.k]] = Math.max(out[MOVE_BLD[b.k]] || 0, lv);
    }
  }
  return out;
}

/* a nation's bases with the buildings moved in. bases: [{id, …}] (its documents); home: the id of its first; got: movedOf.
   The Staff HQ goes to the base that has one already, one per nation; everything else to the first. A build under way of
   the same building that the move overtakes is done with, and keeps its payment as spent.
   → {bases: the changed ones, whole, entries: for the ledger, levels: {base key: its level now}} */
export function moveInto({ bases, home, got, now, cv }) {
  const all = new Map(bases.map(b => [b.id, b])), touched = new Set(), entries = [], levels = {};
  for (const k of Object.keys(BLD)) {
    const lv = got && got[k];
    if (!(lv >= 1 && lv <= BLD_TOP)) continue;
    const has = k === 'staff' ? bases.find(b => bldLevel(b, k) || (b.bu && b.bu.k === k)) : null, id = has ? has.id : home, b = all.get(id);
    if (!b) continue;
    const was = bldLevel(b, k), x = was ? b.bb[k] : null, top = Math.max(was, lv);
    levels[k] = top;
    if (was >= lv && x.mu === true) continue;
    const over = lv > was && b.bu && b.bu.k === k ? b.bu : null, pays = (x && Array.isArray(x.pays) ? x.pays : []).concat(over && typeof over.pay === 'string' ? [over.pay] : []);
    const next = { ...b, bb: { ...(plain(b.bb) ? b.bb : {}), [k]: { ...(x || { at: now, p: {}, cv }), lv: top, ...(lv > was ? { done: now } : {}), pays, mu: true } } };
    if (over) delete next.bu;
    all.set(id, next);
    touched.add(id);
    if (lv > was) entries.push({ k: 'bld', x: bldSubject(id, k), v: top });
  }
  const h = all.get(home), need = h ? Math.max(0, ...Object.entries(levels).filter(([k]) => bldLevel(h, k)).map(([, v]) => v)) : 0;
  if (h && !h.up && need > (Number.isInteger(h.lv) ? h.lv : 1)) {
    all.set(home, { ...h, lv: need });
    touched.add(home);
    entries.push({ k: 'base', x: home, v: need });
  }
  return { bases: [...touched].map(id => all.get(id)), entries, levels };
}
/* the army record's mark of a nation whose buildings have moved (mb), which its public summary repeats as a time: when, in
   which region (g), into which base, at which levels; and whether they have moved in region reg. A nation that goes to
   another region leaves its bases behind: its summary there has no mark, so its buildings stand in its cities again, and
   move into its first base there */
export const moveMark = ({ reg, home, levels, now, cv }) => ({ t: now, g: reg, b: home, l: levels, cv });
export const movedIn = (army, reg) => plain(army) && plain(army.mb) && army.mb.g === reg;
/* the first base of a nation mustered without one (#807: loose), or whose base fell before its buildings moved: id, and base,
   its new document in region reg. army: its record, rec: its saved nation, own: its other bases in the region.
   → null when nothing moves, else {base, entries, mb} */
export function moveFirst({ army, rec, own, id, base, reg, now, cv }) {
  if (!plain(army) || !plain(army.mu) || movedIn(army, reg) || own.length) return null;
  const M = moveInto({ bases: [{ ...base, id }], home: id, got: movedOf(rec), now, cv }), { id: _, ...full } = M.bases[0] || { ...base, id };
  return { base: full, entries: M.entries, mb: moveMark({ reg, home: id, levels: M.levels, now, cv }) };
}
