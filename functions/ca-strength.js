/* Strength from the ledger, in the referee (#791; docs/ca-strength.md; ideas 431, 107 and 87).

   The referee works out each division's strength from what the server alone writes, and nothing else:
     - the army ledger (functions/ca-ledger.js, caLedger/{uid}): how many units of each model and mark the nation has;
     - the designs (functions/ca-forces.js, caForces/{uid}/des/{model}): each model's branch and tier, and each mark's
       sections;
     - the army (caForces/{uid}): which division holds which units, their experience, and each base's morale.
   A nation's record (nations/{uid}) is never read: a number typed into it, its army field included, changes no
   strength. Nor does a division that claims more units than the ledger holds: every slot is held to the ledger
   (heldOf), and what is over is ignored.

   Losses are sealed at once (lossesSeal): lose entries in the nation's ledger and the division's slots cut, in the
   caller's transaction, for a defender who is offline exactly as for the attacker. The next strength read already
   counts them.

   Morale is worked out here, from each base's morale (0 to 100, kept by the server), and always stays within the
   config's bounds (strength.morale: ×0.85 to ×1.10). Experience is the slot's band, Green to Legendary (0 to 4), and its
   factor the config's strength.exp (×1 Green to ×1.3 Legendary by default).

   Battles do not use it yet: the resolver will hand a division's units (armyOf) to the battle formula
   (functions/ca-battle.js) when a march arrives (1d-04). Until then the referee's battles keep today's army formula, in
   every region and in the Forbidden Reach.

   The shapes it reads, which the design records (functions/ca-designs.js, #796) and the divisions (1b-05) write:
     caForces/{uid}/des/{model}  {br, tier, mk: {[mark]: {sb, sec}}}: branch, tier 1-10, and per mark its sections'
                                 bonus (worked out by the server when the mark was made) and its self-defence level.
                                 A model with no record that is one of the tier I blueprints reads as its blueprint
                                 (designsOf), so units of it count before the Design Bureau opens
     caForces/{uid}              {div: {[id]: {b, s: [{m, x, u: {[mark]: count}}]}}, bm: {[base]: 0..100}}: each
                                 division's base and slots (model, experience band, units per mark), each base's morale */
import { HttpsError } from 'firebase-functions/v2/https';
import { BRANCHES, TIERS, baseRating } from './ca-battle.js';
import { ledgerCount, ledgerLoad, ledgerSeal, ledgerGate } from './ca-ledger.js';
import { forcesRef, forceRef } from './ca-forces.js';
import { MARK_MAX, DESIGNS_MAX, LEVELS, SELF_DEFENCE, designsOf } from './ca-designs.js';

/* the config's numbers strength reads (functions/ca-config.json, part ca1): three of the battle formula's and two of
   its own */
export const STR_KEYS = Object.freeze(['battle.tier.base', 'battle.sections.cap', 'battle.cap.forces', 'strength.exp', 'strength.morale']);
export const EXP_BANDS = Object.freeze(['Green', 'Trained', 'Veteran', 'Elite', 'Legendary']);
/* read at most: divisions, slots a division, marks a slot (every mark a design can have) and designs */
export const MAX_DIVS = 200, MAX_SLOTS = 40, MAX_MARKS = MARK_MAX, MAX_DESIGNS = DESIGNS_MAX;

const has = (o, k) => o != null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const idOk = v => typeof v === 'string' && ID.test(v) && v !== '__proto__';
const markOk = k => /^[1-9][0-9]{0,2}$/.test(k);
const countOk = c => Number.isInteger(c) && c > 0;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/* the numbers, as get(key) gives each (the server: cfg.vals[key]). missing lists those with no value yet: strength
   refuses to be worked out until it is empty, rather than guess */
export function strCfg(get) {
  const v = {}, missing = [];
  for (const k of STR_KEYS) { const x = get(k); if (x === undefined || x === null) missing.push(k); else v[k] = x; }
  return {
    cfg: { tierBase: v['battle.tier.base'], sectionsCap: v['battle.sections.cap'], forcesCap: v['battle.cap.forces'], exp: v['strength.exp'], morale: v['strength.morale'] },
    missing,
  };
}
function need(cfg) {
  const ok = cfg && Array.isArray(cfg.tierBase) && cfg.tierBase.length === TIERS && fin(cfg.sectionsCap) && fin(cfg.forcesCap)
    && Array.isArray(cfg.exp) && cfg.exp.length === EXP_BANDS.length && cfg.exp.every(fin) && Array.isArray(cfg.morale) && cfg.morale.length === 2 && cfg.morale.every(fin);
  if (!ok) throw new HttpsError('failed-precondition', 'The numbers for strength are not all set yet.', { code: 'ca_cfg_unset' });
}

/* a base's morale (0 to 100) as a factor: 0 is the config's lowest, 100 its highest, never outside them. A base with no
   morale kept yet stands at ×1 (held within the bounds) */
export function moraleOf(points, cfg) {
  const [lo, hi] = cfg.morale;
  if (!fin(points)) return clamp(1, lo, hi);
  return clamp(lo + (hi - lo) * clamp(points, 0, 100) / 100, lo, hi);
}
/* a slot's experience band (0 Green to 4 Legendary; between two bands after replacements are averaged in) as a factor */
export function expOf(x, cfg) {
  const b = clamp(fin(x) ? x : 0, 0, EXP_BANDS.length - 1), i = Math.floor(b), j = Math.min(i + 1, EXP_BANDS.length - 1);
  return cfg.exp[i] + (cfg.exp[j] - cfg.exp[i]) * (b - i);
}

/* the divisions of an army record, well formed only, in id order: [{id, b, s: [{m, x, u: [[mark, count]…]}]}] */
function divsOf(army) {
  const div = army && typeof army === 'object' && army.div && typeof army.div === 'object' && !Array.isArray(army.div) ? army.div : {};
  return Object.keys(div).filter(idOk).sort().slice(0, MAX_DIVS).map(id => {
    const d = div[id] && typeof div[id] === 'object' ? div[id] : {};
    const s = (Array.isArray(d.s) ? d.s : []).slice(0, MAX_SLOTS).map(sl => {
      const ok = sl && typeof sl === 'object' && idOk(sl.m);
      const u = ok && sl.u && typeof sl.u === 'object' && !Array.isArray(sl.u)
        ? Object.keys(sl.u).filter(k => markOk(k) && countOk(sl.u[k])).sort((a, b) => a - b).slice(0, MAX_MARKS).map(k => [Number(k), sl.u[k]]) : [];
      return ok ? { m: sl.m, x: sl.x, u, ...(sl.rf ? { rf: sl.rf } : {}), ...(countOk(sl.bt) ? { bt: sl.bt } : {}) } : null;
    });
    return { id, b: idOk(d.b) ? d.b : '', s };
  });
}

/* every slot held to the ledger: divisions in id order, slots in order, each takes what it asks for while the ledger
   still has units of that model and mark, and no more. → {divs: [{id, b, s: [{m, x, u: [[mark, held]…]} | null]}],
   over: [{div, i, m, mk, want, held}] what the army record claims beyond the ledger, reserve: {m: {mk: c}} the units no
   division holds} */
export function heldOf(head, army) {
  const left = new Map(), over = [];
  const take = (m, mk, want) => {
    const k = m + '\n' + mk;
    if (!left.has(k)) left.set(k, ledgerCount(head, m, mk));
    const got = Math.min(want, left.get(k));
    left.set(k, left.get(k) - got);
    return got;
  };
  const divs = divsOf(army).map(d => ({
    id: d.id, b: d.b,
    s: d.s.map((sl, i) => sl && { m: sl.m, x: sl.x, ...(sl.rf ? { rf: sl.rf } : {}), ...(sl.bt ? { bt: sl.bt } : {}), u: sl.u.map(([mk, want]) => { const got = take(sl.m, mk, want); if (got < want) over.push({ div: d.id, i, m: sl.m, mk, want, held: got }); return [mk, got]; }) }),
  }));
  const reserve = {};
  for (const [m, marks] of Object.entries(head && head.u && typeof head.u === 'object' ? head.u : {})) {
    for (const mk of Object.keys(marks || {})) {
      const k = m + '\n' + Number(mk), c = left.has(k) ? left.get(k) : ledgerCount(head, m, Number(mk));
      if (c > 0) (reserve[m] = reserve[m] || {})[mk] = c;
    }
  }
  return { divs, over, reserve };
}

/* a design's mark as the battle formula reads it, or why not */
export function specOf(designs, m, mk) {
  const d = designs && has(designs, m) ? designs[m] : null;
  if (!d || typeof d !== 'object') return { why: 'no design' };
  if (!BRANCHES.includes(d.br)) return { why: 'no such branch' };
  if (!(Number.isInteger(d.tier) && d.tier >= 1 && d.tier <= TIERS)) return { why: 'no such tier' };
  const k = d.mk && typeof d.mk === 'object' && has(d.mk, String(mk)) ? d.mk[String(mk)] : null;
  if (!k || typeof k !== 'object') return { why: 'no such mark' };
  /* self-defence, the sixth section (#815): its level at this mark, 1 to 5; it adds nothing to the rating */
  const sd = Array.isArray(k.sec) && Number.isInteger(k.sec[SELF_DEFENCE]) ? clamp(k.sec[SELF_DEFENCE], 0, LEVELS) : 0;
  return { branch: d.br, tier: d.tier, sections: fin(k.sb) && k.sb > 0 ? k.sb : 0, ...(sd ? { sd } : {}) };
}

/* one battalion's strength on its own: count × base rating × forces (experience × morale, at most the forces cap) */
export function unitStrength(u, cfg) {
  return u.count * baseRating(u, cfg) * Math.min(cfg.forcesCap, u.exp * u.morale);
}

/* a nation's army as the referee sees it, from its ledger head, designs and army record alone.
   → {divs: {id: {b, morale, units: [{branch, tier, count, sections, exp, morale, i, m, mk, sd?}], s}}, total, over, skip,
      reserve}: units are the battle formula's (functions/ca-battle.js battle), i the slot of its battalion, sd a unit's self-defence level when its
      mark has one (#815: the formula shrinks its weaknesses by it, and functions/ca-section-core.js sdRate its losses),
      s a division's strength, total the
      divisions' together; over and skip say what was claimed and ignored (beyond the ledger; no design for it).
      weak: in a battle, the factors a battalion fights at then: weak(rf, bt, n), its refit (#821) and how many of its n units are
      battered (#849) → a factor or several, 1 or less, kept on its units as slowdowns (slow), bt with them; a division's own
      strength (s) stays its whole one */
export function armyOf(head, designs, army, cfg, weak = null) {
  need(cfg);
  const H = heldOf(head, army), bm = army && army.bm && typeof army.bm === 'object' ? army.bm : {};
  const divs = {}, skip = [];
  let total = 0;
  for (const d of H.divs) {
    const morale = moraleOf(d.b && has(bm, d.b) ? bm[d.b] : undefined, cfg), units = [];
    d.s.forEach((sl, i) => {
      if (!sl) { skip.push({ div: d.id, i, why: 'not a slot' }); return; }
      const exp = expOf(sl.x, cfg), n = sl.u.reduce((t, [, c]) => t + c, 0), bt = weak && sl.bt ? Math.min(sl.bt, n) : 0, slow = weak && (sl.rf || bt) ? [weak(sl.rf, bt, n)].flat().filter(x => x < 1) : [];
      for (const [mk, count] of sl.u) {
        if (!count) continue;
        const sp = specOf(designs, sl.m, mk);
        if (sp.why) { skip.push({ div: d.id, i, m: sl.m, mk, why: sp.why }); continue; }
        units.push({ branch: sp.branch, tier: sp.tier, count, sections: sp.sections, exp, morale, i, m: sl.m, mk, ...(sp.sd ? { sd: sp.sd } : {}), ...(slow.length ? { slow } : {}), ...(bt ? { bt } : {}) });
      }
    });
    const s = units.reduce((t, u) => t + unitStrength(u, cfg), 0);
    divs[d.id] = { b: d.b, morale, units, s };
    total += s;
  }
  return { divs, total, over: H.over, skip, reserve: H.reserve };
}

/* in the caller's transaction, before its writes: each nation's ledger head, army record and the designs its divisions
   name, a tier I blueprint for each blueprint model it has no record of (functions/ca-designs.js). all: the designs of
   every model in its ledger too, for its units in reserve (the Military Power Index, functions/ca-power.js).
   → Map uid → {L (for ledgerSeal), army, armyRef, designs} */
export async function forcesLoad(tx, db, uids, { all = false } = {}) {
  const Ls = await ledgerLoad(tx, db, uids), out = new Map();
  const list = [...Ls.keys()], armies = await tx.getAll(...list.map(u => forcesRef(db, u)));
  for (let i = 0; i < list.length; i++) {
    const uid = list[i], army = armies[i].exists ? armies[i].data() : null;
    const u = all ? Ls.get(uid).head.u : null, owned = u && typeof u === 'object' ? Object.keys(u).filter(idOk) : [];
    const models = [...new Set(divsOf(army).flatMap(d => d.s.filter(Boolean).map(s => s.m)).concat(owned))].slice(0, MAX_DESIGNS);
    const snaps = models.length ? await tx.getAll(...models.map(m => forceRef(db, uid, 'des', m))) : [];
    const found = {};
    snaps.forEach((s, j) => { if (s.exists) found[models[j]] = s.data(); });
    out.set(uid, { uid, L: Ls.get(uid), army, armyRef: forcesRef(db, uid), designs: designsOf(found, models) });
  }
  return out;
}
/* a loaded nation's army (forcesLoad), as armyOf works it out from its ledger as it stands now in this transaction */
export const armyNow = (F, cfg, weak = null) => armyOf(F.L.head, F.designs, F.army, cfg, weak);

/* losses, sealed at once, in the caller's transaction after forcesLoad: lose entries in the nation's ledger (r: the
   battle) and the division's slots cut, whether the nation is online or not. A loss is held to what the division really
   has of that model and mark (its slot held to the ledger); more is ignored. Refused (ca_off) outside the Forbidden
   Reach while ca1 is off.
   lost: [{div, m, mk, c}] → {lost: [{div, m, mk, c}] as applied, sealed: the ledger entries} */
export function lossesSeal(tx, F, { reg, parts, o, r, lost, now = Date.now() }) {
  ledgerGate(reg, parts);
  const H = heldOf(F.L.head, F.army), div = F.army && F.army.div && typeof F.army.div === 'object' ? F.army.div : {};
  const byId = new Map(H.divs.map(d => [d.id, d])), applied = [], sum = new Map(), cut = {};
  for (const x of Array.isArray(lost) ? lost : []) {
    if (!x || !idOk(x.div) || !idOk(x.m) || !Number.isInteger(x.mk) || !countOk(x.c) || (x.i !== undefined && !Number.isInteger(x.i))) throw new HttpsError('invalid-argument', 'A loss is a division, a model, a mark and a count.', { code: 'ca_loss_bad' });
    const d = byId.get(x.div);
    if (!d) continue;
    let want = x.c;
    d.s.forEach((sl, i) => {
      if (!sl || sl.m !== x.m || !want || (x.i !== undefined && x.i !== i)) return;
      const pair = sl.u.find(([mk]) => mk === x.mk);
      if (!pair || !pair[1]) return;
      const c = Math.min(want, pair[1]);
      pair[1] -= c; want -= c;
      (cut[d.id] = cut[d.id] || {})[i] = sl;
      applied.push({ div: d.id, ...(x.i !== undefined ? { i } : {}), m: x.m, mk: x.mk, c });
      const k = x.m + '\n' + x.mk;
      sum.set(k, (sum.get(k) || 0) + c);
    });
  }
  if (!applied.length) return { lost: [], sealed: [] };
  /* the slots that took losses: their units as held, less what was lost (a mark with none left goes) */
  const nd = { ...div };
  for (const [id, slots] of Object.entries(cut)) {
    const s = Array.isArray(div[id].s) ? div[id].s.slice() : [];
    for (const [i, sl] of Object.entries(slots)) s[i] = { ...s[i], u: Object.fromEntries(sl.u.filter(([, c]) => c > 0).map(([mk, c]) => [String(mk), c])) };
    nd[id] = { ...div[id], s };
  }
  const entries = [...sum].map(([k, c]) => { const [m, mk] = k.split('\n'); return { k: 'lose', m, mk: Number(mk), c, ...(r ? { r } : {}) }; });
  const sealed = ledgerSeal(tx, F.L, { reg, parts, o, entries, now });
  F.army = { ...F.army, div: nd, t: now };
  tx.set(F.armyRef, F.army);
  return { lost: applied, sealed };
}
