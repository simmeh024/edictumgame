/* The military buildings move to the first base, the server's half (#808; docs/ca-bld-move.md; ideas 49, 438 and 494). The
   rules are functions/ca-move-core.js.

   Once a nation is mustered (functions/ca-muster-day.js) and holds a base, its city Barracks, Drill Ground, Arsenal,
   Military Hospital and General Staff merge into that base's buildings. In one transaction (moveNation):
     - the base gets each building at the level its upgrades come to (bb, marked mu: it takes no slot), and the level its
       highest one needs;
     - each new level is sealed in the army ledger (kinds bld and base, origin bldMove);
     - the army record is marked, mb {t, g, b, l, cv}, and the nation's public summary says when (mb), with
       its copy on the region's base map (#1200). The mark is what frees the city's slots: every page reads it on that map,
       and only while ca1 is on (game/parts/js/2027-01-01-ca-bld-move.js).
   The saved nation is read and never written: its cities keep the record of what stood in them. So turning ca1 back (#778)
   needs no step of its own: the pages stop reading the mark, and each building stands in its city again with its upgrades.

   A nation is moved once. Going live again after a turn-back (again: true) looks at every nation once more, and raises
   what was upgraded in a city meanwhile; nothing is ever lowered. In the Forbidden Reach a moved nation is left alone: a
   base building it has lost since must not come back from the city's record.

   Where it runs: ca1's go-live step after the muster (MOVE_STEP), and the Forbidden Reach's own muster from the admin
   portal. A nation with no base yet keeps its buildings in its cities, working, until it founds one: functions/ca-bases.js
   baseFound moves them then (moveFirst). */
import { HttpsError } from 'firebase-functions/v2/https';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { TITLE_CFG, forcesGate, forcesRef, forcesSet, publicKeep, publicRef, publicSet } from './ca-forces.js';
import { publicBase } from './ca-base-levels.js';
import { MUSTER_PARTS, musterCfgLoad, musterDry, musterRegions, savedOf } from './ca-muster-day.js';
import { BLD } from './ca-bld-core.js';
import { MOVE_O, moveInto, moveMark, movedIn, movedOf } from './ca-move-core.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const text = (v, max = 200) => String(v ?? '').slice(0, max);
/* regions at a time, a nation after another in each (as the muster's) */
const LANES = 6;

/* one nation's buildings moved, in one transaction. → {uid, n: how many kinds, lv: the base's level} or why not:
   {gone}, {not: true} (not mustered), {loose: true} (no base yet) or {already: true} */
export async function moveNation(db, uid, { reg, vals, cv, again = false, now = Date.now() }) {
  const parts = MUSTER_PARTS;
  forcesGate(reg, parts);
  return db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [uid])).get(uid);
    const [[nat], armySnap, mine, pub] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: ['reg', 'j', 'z'] }), tx.get(forcesRef(db, uid)),
      tx.get(db.collection(`caForces/${uid}/bas`)), tx.get(publicRef(db, uid))]);
    if (!nat.exists || nat.get('reg') !== reg) return { uid, gone: true };
    const army = armySnap.exists ? armySnap.data() : {}, had = movedIn(army, reg);
    if (!plain(army.mu)) return { uid, not: true };
    if (had && !again) return { uid, already: true };
    const bases = mine.docs.map(s => ({ id: s.id, ...s.data() })).filter(b => b.reg === reg).sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
    if (!bases.length) return { uid, loose: true };
    const home = had && bases.some(b => b.id === army.mb.b) ? army.mb.b : bases[0].id;
    const M = moveInto({ bases, home, got: movedOf(savedOf(nat)), now, cv });
    if (had && !M.bases.length) return { uid, already: true };
    const all = bases.map(b => M.bases.find(x => x.id === b.id) || b);
    for (const { id, v: _v, t: _t, reg: _r, ...data } of M.bases) forcesSet(tx, db, uid, { reg, parts, kind: 'bas', id, data, now });
    const { v: _v, t: _t, reg: _r, ...keep } = army, mb = moveMark({ reg, home, levels: M.levels, now: had ? army.mb.t : now, cv });
    forcesSet(tx, db, uid, { reg, parts, data: { ...keep, mb }, now });
    if (M.entries.length) ledgerSeal(tx, L, { reg, parts, o: MOVE_O, entries: M.entries, now });
    publicSet(tx, db, uid, { reg, parts, src: { ...publicKeep(pub), bases: all.map(b => publicBase(b.id, b)), mb: mb.t }, titles: vals[TITLE_CFG], now });
    return { uid, n: Object.keys(M.levels).length, lv: all.find(b => b.id === home).lv };
  });
}

/* every mustered nation of the regions, a lane a region. The real regions only when the go-live step asks (live: true), as
   the muster does. → {n: nations moved, kinds: buildings, already, loose, failed: [{reg, uid, error}]} */
export async function moveRun(db, { where = 'world', live = false, now } = {}) {
  if (where !== 'reach' && live !== true) throw new HttpsError('failed-precondition', 'The real regions’ buildings are moved by ca1’s go-live alone.', { code: 'ca_off' });
  const { cfg, missing } = await musterCfgLoad();
  if (missing.length) throw new HttpsError('failed-precondition', `Muster Day needs these numbers first: ${missing.join(', ')}.`, { code: 'ca_cfg_unset' });
  const out = { n: 0, kinds: 0, already: 0, loose: 0, failed: [] }, regs = [...musterRegions(where)];
  const lane = async () => {
    for (let reg; (reg = regs.shift());) {
      const q = await db.collection('nations').where('reg', '==', reg).select('reg').get();
      for (const { id: uid } of q.docs) {
        try {
          const r = await moveNation(db, uid, { reg, vals: cfg.vals, cv: cfg.v, again: where !== 'reach', now: now ?? Date.now() });
          if (r.already) out.already++; else if (r.loose) out.loose++; else if (!r.gone && !r.not) { out.n++; out.kinds += r.n; }
        } catch (e) { out.failed.push({ reg, uid, error: text(e && e.message || e) }); }
      }
    }
  };
  await Promise.all(Array.from({ length: LANES }, lane));
  return out;
}

/* what would move, in words, from the muster's report (its rows say what each nation's buildings come to: bld) */
export function moveLines(D) {
  const t = D.totals.bld, many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
  if (!t || (!t.n && !t.wait)) return ['No nation has a building to move.'];
  const out = [`${many(t.n, 'nation')} would move military buildings to a first base: ${Object.keys(BLD).filter(k => t.k[k]).map(k => `${t.k[k]} ${BLD[k].n}`).join(', ') || 'none'}.`];
  const lv = Object.entries(t.lv).filter(([, n]) => n).map(([l, n]) => `${n} at level ${l}`);
  if (lv.length) out.push(`Their bases would stand ${lv.join(', ')}: a base rises, free, to what its highest building needs.`);
  if (t.wait) out.push(`${many(t.wait, 'nation')} would keep them in the cities until a first base is founded.`);
  out.push('Nothing is taken out of a saved nation, so turning ca1 back puts each building back in its city.');
  return out;
}

/* ca1's go-live step after the muster (functions/ca-golive.js). Its dry run reads only; a run that failed half-way is safe
   to run again */
export const MOVE_STEP = Object.freeze({
  id: 'buildings',
  label: 'Muster Day: the military buildings move to the first base',
  dry: async ctx => { const D = await musterDry(ctx.db, { where: 'world', now: ctx.now }); return { ok: !D.missing.length, lines: D.missing.length ? [`These numbers are not set yet: ${D.missing.join(', ')}.`] : moveLines(D) }; },
  run: async ctx => {
    const r = await moveRun(ctx.db, { where: 'world', live: true });
    if (r.failed.length) throw new Error(`${r.failed.length} nation${r.failed.length === 1 ? '’s buildings' : 's’ buildings'} could not be moved (first: ${r.failed[0].uid}, ${r.failed[0].error})`);
    return { lines: [`${r.n} nation${r.n === 1 ? '' : 's'} moved ${r.kinds} building${r.kinds === 1 ? '' : 's'} to a base; ${r.loose} ${r.loose === 1 ? 'has' : 'have'} no base yet, and ${r.already} had moved already.`] };
  },
});
