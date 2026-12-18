/* The models of Operation Citadel Ares (#787; functions/ca-models.json, docs/citadel-ares-spec.md section 2): every model
   of tiers I to III by design office (workshop), with its catalogue id, its default name and its role. One pure module
   with no clock and no Firebase, so the server, the tools and the tests read the same list. The owner signed the names
   off on 18 December 2026; later tiers join the file as their waves ship (part 7).

   modelsCheck(catalogue) says, one line each, what a catalogue gets wrong: tier I has one model (the tutorial's, balanced);
   tier II two (offensive, defensive); tier III three (offensive, balanced, defensive) (design idea 216). Ids are unique
   across every workshop, because a nation's designs are keyed by them (caForces/{uid}/des/{id}). */
import CATALOGUE from './ca-models.json' with { type: 'json' };
import { BRANCHES, TIERS } from './ca-battle.js';

export const ROLES = Object.freeze(['offensive', 'balanced', 'defensive']);
/* the roles each tier holds, in this order (idea 216; tiers IV and on come with their waves) */
export const TIER_ROLES = Object.freeze([['balanced'], ['offensive', 'defensive'], ['offensive', 'balanced', 'defensive']].map(Object.freeze));
const ID = /^[a-z][a-zA-Z0-9]{1,39}$/;
const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };

export function modelsCheck(c) {
  const w = c && c.workshops;
  if (!w || typeof w !== 'object' || Array.isArray(w) || !Object.keys(w).length) return ['the catalogue has no workshops'];
  const bad = [], seen = new Map();
  for (const [k, o] of Object.entries(w)) {
    const at = m => bad.push(`${k}: ${m}`);
    if (!/^[a-z][a-zA-Z0-9]*$/.test(k)) at('a workshop key is one word');
    if (!o || typeof o !== 'object') { at('not a workshop'); continue; }
    if (typeof o.name !== 'string' || !o.name.trim() || o.name.length > 60) at('a name of 1 to 60 characters');
    if (!BRANCHES.includes(o.branch)) at('its branch is one of ' + BRANCHES.join(', '));
    if (!Array.isArray(o.tiers) || !o.tiers.length || o.tiers.length > TIERS) { at(`1 to ${TIERS} tiers`); continue; }
    o.tiers.forEach((list, i) => {
      const want = TIER_ROLES[i], t = `tier ${i + 1}`;
      if (!Array.isArray(list)) { at(`${t} is a list of models`); return; }
      if (want && JSON.stringify(list.map(m => m && m.role)) !== JSON.stringify(want)) at(`${t} has the roles ${want.join(', ')}, in that order`);
      for (const m of list) {
        if (!m || typeof m !== 'object') { at(`${t}: not a model`); continue; }
        if (typeof m.id !== 'string' || !ID.test(m.id)) at(`${t}: an id is a word of 2 to 40 letters and digits, starting lowercase`);
        else if (seen.has(m.id)) at(`${t}: the id ${m.id} is also ${seen.get(m.id)}'s`);
        else seen.set(m.id, k);
        if (typeof m.name !== 'string' || !m.name.trim() || m.name.length > 40) at(`${t}: a name of 1 to 40 characters`);
        if (!ROLES.includes(m.role)) at(`${t}: a role is one of ${ROLES.join(', ')}`);
      }
    });
  }
  return bad;
}

/* a wrong file stops whatever reads it, rather than giving models nobody checked (CI checks it first) */
const BAD = modelsCheck(CATALOGUE);
if (BAD.length) throw new Error('functions/ca-models.json: ' + BAD.join('; '));

export const WORKSHOPS = freeze(structuredClone(CATALOGUE.workshops));
/* every model, with its workshop, branch and tier: {id: {id, name, role, workshop, branch, tier}} */
export const MODELS = freeze(Object.fromEntries(Object.entries(WORKSHOPS).flatMap(([w, o]) =>
  o.tiers.flatMap((list, i) => list.map(m => [m.id, { ...m, workshop: w, branch: o.branch, tier: i + 1 }])))));
/* a model by its id, or null */
export const modelOf = id => (typeof id === 'string' && has(MODELS, id) ? MODELS[id] : null);
/* a workshop's models of one tier (1 to 10), in the file's order */
export const modelsAt = (workshop, tier) => (has(WORKSHOPS, workshop) && WORKSHOPS[workshop].tiers[tier - 1]) || [];
