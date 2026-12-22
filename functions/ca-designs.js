/* Design records and the tier I blueprints of Operation Citadel Ares (#796; docs/ca-designs.md; ideas 108, 129, 438 and
   495).

   A nation's design of a model is one small record, in the nation's private forces (functions/ca-forces.js, kind des),
   written by the server alone:
     caForces/{uid}/des/{model}  {ws, br, tier, m, sec, mark, mk, v, t, reg}
       ws    the design office: a workshop of functions/ca-models.json (arms, tanks, artillery …)
       br    its branch, the workshop's (functions/ca-battle.js BRANCHES): strength reads it
       tier  the model's tier in the catalogue, 1 to 10: strength reads it
       m     the model, by its catalogue id, which is also the document's id
       sec   the six section levels, each 0 (as drawn) to 5 (gold): the five combat sections, then self-defence
       mark  the model's mark: 1 + every level bought, so it rises by one with every upgrade (Mk 1 to Mk 31)
       mk    {[mark]: {sb, sec, at?, p?, pay?, cv?}}: each mark made, with the section levels it was made with and
             their bonus to the base rating (sb: strength reads it, and the server works it out when the mark is made).
             Units keep the mark they were built at (idea 129), so an older mark is kept as it was. A mark an upgrade
             made (#815) also keeps when (at), the price it took (p), the payment that paid it (pay: none for a free
             one) and the config's version (cv)
       nm    the nation's own name for the model, given at the finale of its five design phases (#814,
             functions/ca-phase.js): it passed the chat filter. None for a blueprint, which keeps the catalogue's name
       v, t, reg  the writer's (forcesSet): the version, the server's time, the region
   Nothing else is written: designCheck names any other field, and the writer refuses a record with any problem.

   The tier I blueprints: every nation holds the tier I model of the Small Arms and the Tank Design Offices from the
   start, the Bolt-action rifle and the Landship, as drawn (Mk 1, every section at 0), so units can be slotted before the
   Design Bureau opens (idea 438: the tutorial becomes the first upgrade). A blueprint is the catalogue's, the same for
   every nation, so it is not written for each one: a nation with no record of a blueprint's model reads it as the
   blueprint (designsOf), and its first upgrade writes the record from there (designNext, then designWrite). So every
   nation has both, at no write and no read: a fresh nation in the Forbidden Reach, a test nation founded again after a
   reset, and every nation that was founded before ca1 goes live.

   For a builder (docs/ca-designs.md › For a builder):
     - the designs a nation has: designsLoad(tx, db, uid, models?) in your transaction (or with tx null, on its own);
       the blueprints are in it;
     - an upgrade (the Design Bureau, #815, functions/ca-section.js): rec = designNext(rec, section, { sb, … }), sb being
       the new mark's sections' bonus from the config, then designWrite(tx, db, uid, { reg, parts, rec }), with a ledger
       entry of kind upgrade;
     - the mark a unit is built at now: markNow(designs, model). Whatever builds units builds them at it, so only units
       built after an upgrade carry the new mark;
     - the mark of any levels: markOf(sec).
   Every write is refused (ca_off) outside the Forbidden Reach while ca1 is off (forcesSet); a malformed record, or an
   upgrade past gold, is refused too (ca_design_bad, ca_section_top). Nothing here is an op or a field of a nation's
   record, so the gate's registries are unchanged. */
import { HttpsError } from 'firebase-functions/v2/https';
import { WORKSHOPS, modelOf, modelsAt } from './ca-models.js';
import { CA_FORCES, forcesGate, forcesSet, forceRef } from './ca-forces.js';
import { phName } from './ca-phase-core.js';

/* the sections of every design: five combat sections, which raise the base rating, then self-defence, which cuts losses
   and shrinks weaknesses (ideas 67, 124 and 495) */
export const SECTIONS = 6;
export const COMBAT = 5;
export const SELF_DEFENCE = 5;
/* a section's levels: 0 as drawn, then the five bought, grey to gold (idea 67) */
export const LEVELS = 5;
export const LEVEL_ENDS = Object.freeze({ 0: 'as drawn', 1: 'grey', [LEVELS]: 'gold' });
/* the highest mark: every section at gold */
export const MARK_MAX = 1 + SECTIONS * LEVELS;
/* the designs of one nation read at most: more than every model of every tier and office there will be */
export const DESIGNS_MAX = 300;
/* a sections' bonus is at least 0 and never above this: the battle formula's battle.sections.cap is what limits it in
   battle; this only keeps a record that is nonsense out */
export const SB_MAX = 1;
/* the fields of a record, and the writer's own */
export const DESIGN_FIELDS = Object.freeze(['ws', 'br', 'tier', 'm', 'sec', 'mark', 'mk', 'nm']);
const META = Object.freeze(['v', 't', 'reg']);
/* the design offices whose tier I model every nation holds as a blueprint: small arms and tanks (Muster Day musters
   exactly these, functions/ca-muster.js MUSTER_SHOPS). The artillery office's comes with its office (#874) */
export const BLUEPRINT_SHOPS = Object.freeze(['arms', 'tanks']);

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const idOk = v => typeof v === 'string' && ID.test(v) && v !== '__proto__';
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const levelOk = x => Number.isInteger(x) && x >= 0 && x <= LEVELS;
const secOk = s => Array.isArray(s) && s.length === SECTIONS && s.every(levelOk);
const sbOk = x => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= SB_MAX;
const markKey = k => /^[1-9][0-9]?$/.test(k) && Number(k) <= MARK_MAX;
const bad = (msg, details) => new HttpsError('invalid-argument', msg, { code: 'ca_design_bad', ...details });
/* what a mark keeps of the upgrade that made it (#815), each optional, and what each may be */
const MARK_MORE = Object.freeze({
  at: v => Number.isInteger(v) && v > 0,
  p: v => plain(v) && Object.entries(v).every(([k, x]) => /^[a-z]{1,12}$/.test(k) && Number.isInteger(x) && x > 0),
  pay: v => typeof v === 'string' && /^c[a-z][A-Za-z0-9]{10}$/.test(v),
  cv: v => Number.isInteger(v) && v >= 0,
});

/* the mark of six section levels: 1 as drawn, one more for every level bought, 31 at gold everywhere. 0 when the levels
   are not six whole numbers from 0 to 5 */
export function markOf(sec) {
  return secOk(sec) ? 1 + sec.reduce((a, b) => a + b, 0) : 0;
}

/* a record's fields alone, copied: nothing of the writer's or of anything else */
const pick = rec => structuredClone(Object.fromEntries(DESIGN_FIELDS.filter(k => has(rec, k)).map(k => [k, rec[k]])));

/* what is wrong with a design record, one line each ([] for a good one). stored: it was read back, so the writer's own
   fields (v, t, reg) may be in it too */
export function designCheck(rec, { stored = false } = {}) {
  if (!plain(rec)) return ['a design record is a record'];
  const out = [], M = typeof rec.m === 'string' ? modelOf(rec.m) : null;
  for (const k of Object.keys(rec)) if (!DESIGN_FIELDS.includes(k) && !(stored && META.includes(k))) out.push(`${k} is not a field of a design record`);
  if (!has(WORKSHOPS, rec.ws)) out.push('ws is a design office of the catalogue');
  if (!M) out.push('m is a model of the catalogue');
  else {
    if (rec.ws !== M.workshop) out.push(`${rec.m} is a model of the ${M.workshop} office`);
    if (rec.tier !== M.tier) out.push(`${rec.m} is of tier ${M.tier}`);
  }
  if (!has(WORKSHOPS, rec.ws) || rec.br !== WORKSHOPS[rec.ws].branch) out.push('br is its office’s branch');
  if (has(rec, 'nm') && (typeof rec.nm !== 'string' || !rec.nm || phName(rec.nm) !== rec.nm)) out.push('nm is a model’s name, as the finale takes it');
  if (!secOk(rec.sec)) out.push(`sec is ${SECTIONS} levels, each a whole number from 0 to ${LEVELS}`);
  else if (rec.mark !== markOf(rec.sec)) out.push(`mark is 1 + its levels (${markOf(rec.sec)})`);
  if (!plain(rec.mk)) out.push('mk is a record of its marks');
  else {
    const keys = Object.keys(rec.mk);
    if (keys.length > MARK_MAX) out.push(`at most ${MARK_MAX} marks`);
    if (Number.isInteger(rec.mark) && !has(rec.mk, String(rec.mark))) out.push(`mk has its mark, ${rec.mark}`);
    for (const k of keys) {
      const e = rec.mk[k], at = `mk ${k}`;
      if (!markKey(k)) { out.push(`${at}: a mark is a number from 1 to ${MARK_MAX}`); continue; }
      if (Number.isInteger(rec.mark) && Number(k) > rec.mark) out.push(`${at}: no mark after its own`);
      if (!plain(e)) { out.push(`${at}: a mark is {sb, sec}`); continue; }
      for (const f of Object.keys(e)) {
        if (f === 'sb' || f === 'sec') continue;
        if (!has(MARK_MORE, f)) out.push(`${at}: ${f} is not a field of a mark`);
        else if (!MARK_MORE[f](e[f])) out.push(`${at}: ${f} is not what an upgrade keeps`);
      }
      if (!sbOk(e.sb)) out.push(`${at}: sb is a bonus from 0 to ${SB_MAX}`);
      if (markOf(e.sec) !== Number(k)) out.push(`${at}: its levels make that mark`);
      else if (secOk(rec.sec) && e.sec.some((x, i) => x > rec.sec[i])) out.push(`${at}: a section never goes down`);
    }
  }
  return out;
}

/* the blueprints: {model: record}, frozen. Each is the office's tier I model as drawn, Mk 1, its sections adding nothing */
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
export const BLUEPRINTS = freeze(Object.fromEntries(BLUEPRINT_SHOPS.flatMap(w => modelsAt(w, 1).map(M => {
  const sec = Array(SECTIONS).fill(0);
  return [M.id, { ws: w, br: WORKSHOPS[w].branch, tier: 1, m: M.id, sec, mark: markOf(sec), mk: { [markOf(sec)]: { sb: 0, sec: sec.slice() } } }];
}))));
{
  const wrong = Object.values(BLUEPRINTS).flatMap(r => designCheck(r));
  if (wrong.length || Object.keys(BLUEPRINTS).length !== BLUEPRINT_SHOPS.length) throw new Error('ca-designs: the blueprints are not design records: ' + wrong.join('; '));
}
/* a model's blueprint, as a copy to change, or null when the model is not a blueprint */
export const blueprintOf = id => (typeof id === 'string' && has(BLUEPRINTS, id) ? structuredClone(BLUEPRINTS[id]) : null);

/* a nation's designs from the records the server read ({model: data}): every record as it was read, and the blueprint
   of each blueprint model it has no record of. models: the models asked for, when only some were read (the blueprints
   of those alone); left out, every blueprint */
export function designsOf(found, models) {
  const out = {};
  for (const [id, d] of Object.entries(plain(found) ? found : {})) if (idOk(id) && d && typeof d === 'object') out[id] = d;
  for (const id of Array.isArray(models) ? models : Object.keys(BLUEPRINTS)) if (!has(out, id) && has(BLUEPRINTS, id)) out[id] = blueprintOf(id);
  return out;
}

/* the designs a nation has, read in the caller's transaction before its writes (tx null: read on their own). models:
   the models to read (one read each, as strength reads them); left out, every design of the nation (one query).
   → {model: record}, the blueprints in it */
export async function designsLoad(tx, db, uid, models) {
  if (!uidOk(uid)) throw bad('The designs need a nation.');
  if (models === undefined) {
    const q = db.collection(`${CA_FORCES}/${uid}/des`).limit(DESIGNS_MAX), snap = await (tx ? tx.get(q) : q.get()), found = {};
    snap.forEach(s => { found[s.id] = s.data(); });
    return designsOf(found);
  }
  const list = [...new Set(Array.isArray(models) ? models : [])].filter(idOk).slice(0, DESIGNS_MAX);
  const refs = list.map(m => forceRef(db, uid, 'des', m)), snaps = refs.length ? await (tx || db).getAll(...refs) : [], found = {};
  snaps.forEach((s, j) => { if (s.exists) found[list[j]] = s.data(); });
  return designsOf(found, list);
}

/* a record after one upgrade of one section (0 to 4 the combat sections, 5 self-defence): that section a level up, the
   mark one up, and the new mark kept with its levels and its sections' bonus sb, which the caller works out from the
   config (#815, functions/ca-section-core.js secBonus), and with what the upgrade cost: at, p, pay and cv, those given.
   The record handed in is not changed. → the new record */
export function designNext(rec, section, { sb, at, p, pay, cv } = {}) {
  const wrong = designCheck(rec, { stored: true });
  if (wrong.length) throw bad('That is not a design record.', { bad: wrong.slice(0, 5) });
  if (!Number.isInteger(section) || section < 0 || section >= SECTIONS) throw bad(`A design has sections 0 to ${SECTIONS - 1}.`);
  if (rec.sec[section] >= LEVELS) throw new HttpsError('failed-precondition', 'That section is gold already.', { code: 'ca_section_top' });
  if (!sbOk(sb)) throw bad(`A mark’s sections’ bonus is from 0 to ${SB_MAX}.`);
  const out = pick(rec);
  out.sec[section]++;
  out.mark = markOf(out.sec);
  out.mk[out.mark] = { sb, sec: out.sec.slice(), ...(at === undefined ? {} : { at }), ...(p === undefined ? {} : { p: { ...p } }), ...(pay ? { pay } : {}), ...(cv === undefined ? {} : { cv }) };
  return out;
}
/* the mark a unit of a model is built at now, from the nation's designs (designsOf, designsLoad: the blueprints in them):
   its latest. 0 when the nation does not hold the model */
export function markNow(designs, model) {
  const r = typeof model === 'string' && has(designs, model) ? designs[model] : null, k = plain(r) ? markOf(r.sec) : 0;
  return k && r.mark === k ? k : 0;
}

/* a design record written, in the caller's transaction or batch (w: either): refused (ca_off) outside the Forbidden
   Reach while ca1 is off, and (ca_design_bad) unless it is a good record. Its fields alone are written, at
   caForces/{uid}/des/{its model}, with the server's version, time and region. → the document's reference */
export function designWrite(w, db, uid, { reg, parts, rec, now = Date.now() }) {
  forcesGate(reg, parts);
  const wrong = designCheck(rec, { stored: true });
  if (wrong.length) throw bad('That is not a design record.', { bad: wrong.slice(0, 5) });
  return forcesSet(w, db, uid, { reg, parts, kind: 'des', id: rec.m, data: pick(rec), now });
}
