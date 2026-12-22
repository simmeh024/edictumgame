/* The models of Operation Citadel Ares (#787; functions/ca-models.json, docs/citadel-ares-spec.md section 2): every model
   of tiers I to III by design office (workshop), with its catalogue id, its default name and its role. One pure module
   with no clock and no Firebase, so the server, the tools and the tests read the same list. The owner signed the names
   off on 18 December 2026; later tiers join the file as their waves ship (part 7).

   modelsCheck(catalogue) says, one line each, what a catalogue gets wrong: tier I has one model (the tutorial's, balanced);
   tier II two (offensive, defensive); tier III three (offensive, balanced, defensive) (design idea 216). Ids are unique
   across every workshop, because a nation's designs are keyed by them (caForces/{uid}/des/{id}).
   An office the Design Bureau opens (#812) also names its five design phases and its finale (ideas 65 and 494) and its
   five combat sections, each with what it improves (ideas 67 and 495); selfDefence is every design's sixth section, and
   an office's defence what its five levels fit, level I to V (idea 125), for the page to name (#815).
   Those three come together and are optional per office (the Artillery Design Office's come with #874). */
import CATALOGUE from './ca-models.json' with { type: 'json' };
import { BRANCHES, TIERS } from './ca-battle.js';

export const ROLES = Object.freeze(['offensive', 'balanced', 'defensive']);
/* the roles each tier holds, in this order (idea 216; tiers IV and on come with their waves) */
export const TIER_ROLES = Object.freeze([['balanced'], ['offensive', 'defensive'], ['offensive', 'balanced', 'defensive']].map(Object.freeze));
const ID = /^[a-z][a-zA-Z0-9]{1,39}$/;
const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };

/* the design phases of every build, and the combat sections of every design (functions/ca-designs.js COMBAT) */
export const PHASES = 5;
export const COMBAT_SECTIONS = 5;
/* the levels of self-defence an office names (functions/ca-designs.js LEVELS) */
export const DEFENCE_LEVELS = 5;
const words = (v, max) => typeof v === 'string' && !!v.trim() && v.length <= max;
const sectionOk = s => !!s && typeof s === 'object' && words(s.name, 40) && words(s.aim, 60);

export function modelsCheck(c) {
  const w = c && c.workshops;
  if (!w || typeof w !== 'object' || Array.isArray(w) || !Object.keys(w).length) return ['the catalogue has no workshops'];
  const bad = [], seen = new Map();
  if (!sectionOk(c.selfDefence)) bad.push('selfDefence: a section, {name, aim}');
  for (const [k, o] of Object.entries(w)) {
    const at = m => bad.push(`${k}: ${m}`);
    if (!/^[a-z][a-zA-Z0-9]*$/.test(k)) at('a workshop key is one word');
    if (!o || typeof o !== 'object') { at('not a workshop'); continue; }
    if (typeof o.name !== 'string' || !o.name.trim() || o.name.length > 60) at('a name of 1 to 60 characters');
    if (!BRANCHES.includes(o.branch)) at('its branch is one of ' + BRANCHES.join(', '));
    const drawn = ['phases', 'finale', 'sections'].filter(f => has(o, f)).length;
    if (drawn && drawn < 3) at('phases, finale and sections come together');
    if (has(o, 'phases') && !(Array.isArray(o.phases) && o.phases.length === PHASES && o.phases.every(p => words(p, 40)))) at(`${PHASES} design phases, each named in 1 to 40 characters`);
    if (has(o, 'finale') && !words(o.finale, 40)) at('a finale named in 1 to 40 characters');
    if (has(o, 'sections') && !(Array.isArray(o.sections) && o.sections.length === COMBAT_SECTIONS && o.sections.every(sectionOk))) at(`${COMBAT_SECTIONS} combat sections, each {name, aim}`);
    if (has(o, 'defence') && !(Array.isArray(o.defence) && o.defence.length === DEFENCE_LEVELS && o.defence.every(p => words(p, 40)))) at(`${DEFENCE_LEVELS} levels of self-defence, each named in 1 to 40 characters`);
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
/* every design's sixth section, {name, aim} */
export const SELF_DEFENCE_SECTION = freeze(structuredClone(CATALOGUE.selfDefence));
/* the offices whose phases and sections are named, which the Design Bureau can open */
export const DRAWN_OFFICES = Object.freeze(Object.keys(WORKSHOPS).filter(k => has(WORKSHOPS[k], 'phases')));
/* every model, with its workshop, branch and tier: {id: {id, name, role, workshop, branch, tier}} */
export const MODELS = freeze(Object.fromEntries(Object.entries(WORKSHOPS).flatMap(([w, o]) =>
  o.tiers.flatMap((list, i) => list.map(m => [m.id, { ...m, workshop: w, branch: o.branch, tier: i + 1 }])))));
/* a model by its id, or null */
export const modelOf = id => (typeof id === 'string' && has(MODELS, id) ? MODELS[id] : null);
/* a workshop's models of one tier (1 to 10), in the file's order */
export const modelsAt = (workshop, tier) => (has(WORKSHOPS, workshop) && WORKSHOPS[workshop].tiers[tier - 1]) || [];
