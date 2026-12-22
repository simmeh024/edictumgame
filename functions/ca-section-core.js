/* The section upgrades of a design, the rules (#815; docs/ca-sections.md; ideas 67, 116, 124 to 126, 129 and 464 in the
   private design document). No import: the server's op (functions/ca-section.js) runs this module, and the game runs the
   very same code inside the Design Bureau's catalogue, game/lazy/cabureaucore.js, written from it by
   node tools/ca-bureau-lazy.mjs (a test fails while the copy is not current). So a page and the server keep one set of
   rules.

   - Every design has six sections, five combat sections and self-defence, each at a level from 0 (as drawn) to 5 (gold).
     An upgrade takes one section one level up, at once: there is no timer.
   - Every upgrade raises the model's mark by one (Mk 1 as drawn to Mk 31 at gold everywhere). A unit keeps the mark it
     was built at, so only units built after an upgrade carry the new mark (functions/ca-designs.js).
   - The price follows the mark, whichever section is raised: each of a model's 30 levels costs section.step (12%) more
     than the one before it, and the 30 together cost section.units units of the model at their price
     (price.<office>.iron, .oil, .goods and .gold: gold from tier III, as the units'). Each material of a level is
     rounded up to a whole number.
   - The combat sections raise the base rating, every level by the same share of battle.sections.cap, so that all five at
     gold give exactly the cap (+30%) and never more. The bonus is kept with the mark when the mark is made.
   - Self-defence does not raise the rating. Each of its levels cuts the unit's losses (section.losses) and shrinks its
     weaknesses, the branches it does badly against (section.weak). */

/* the combat sections come first, then self-defence; the levels of each; and a model's levels in all
   (functions/ca-designs.js COMBAT, SELF_DEFENCE and LEVELS: a test keeps them the same) */
export const SEC_COMBAT = 5;
export const SEC_DEFENCE = 5;
export const SEC_LEVELS = 5;
export const SEC_ALL = (SEC_COMBAT + 1) * SEC_LEVELS;
/* the materials an upgrade is paid in: the units' own (functions/ca-config.json price.*) */
export const SEC_RES = Object.freeze(['iron', 'oil', 'goods', 'gold']);
/* the config's keys. The first three an upgrade cannot do without; losses and weak give nothing while they are unset */
export const SEC_CFG = Object.freeze({ units: 'section.units', step: 'section.step', cap: 'battle.sections.cap', losses: 'section.losses', weak: 'section.weak' });
export const secUnitKey = (ws, r) => 'price.' + ws + '.' + r;
/* a payment set aside for an upgrade: an id of its own kind in the saved record's n.cde (a design phase's is cd…), so an
   upgrade never takes a phase's payment, nor a phase an upgrade's */
export const SEC_PAY = /^cu[A-Za-z0-9]{10}$/;
/* why an upgrade is refused, by its code */
export const SEC_WHY = Object.freeze({
  ca_sec_bad: 'That is not a section of a model the Design Bureau builds.',
  ca_sec_nation: 'Found your nation first.',
  ca_sec_none: 'Your nation does not hold that model yet: build it first.',
  ca_section_top: 'That section is gold already.',
  ca_sec_stale: 'That model has a newer mark already. Look at it again before you upgrade it.',
  ca_sec_unpaid: 'The price is not set aside in your saved nation yet. Try again in a moment.',
  ca_sec_spent: 'That payment has paid for something already.',
  ca_sec_unset: 'The section upgrades are not ready yet.',
});

const isNum = x => typeof x === 'number' && Number.isFinite(x);
const isRec = o => !!o && typeof o === 'object' && !Array.isArray(o);
const levelIn = x => Number.isInteger(x) && x >= 0 && x <= SEC_LEVELS;
const levelsOk = sec => Array.isArray(sec) && sec.length === SEC_COMBAT + 1 && sec.every(levelIn);
const r6 = x => Math.round(x * 1e6) / 1e6;
/* a list's value for a tier: its own, or the last one for any tier after it ("tier I, II, III and on") */
const tierVal = (v, tier) => (Array.isArray(v) && v.length && Number.isInteger(tier) && tier >= 1 ? v[Math.min(tier, v.length) - 1] : undefined);
/* a level's value in a list of one value a level: 0 as drawn, and 0 while the config has no list */
const levelVal = (v, lv) => (levelIn(lv) && lv > 0 && Array.isArray(v) && v.length === SEC_LEVELS && isNum(v[lv - 1]) ? Math.max(0, Math.min(1, v[lv - 1])) : 0);

/* what the combat sections add to the base rating at these six levels: each level the same share of the cap, all five at
   gold exactly the cap. Self-defence adds nothing. null while the cap is unset or for levels that are not a design's */
export function secBonus(vals, sec) {
  const cap = vals[SEC_CFG.cap];
  if (!isNum(cap) || cap < 0 || !levelsOk(sec)) return null;
  const n = sec.slice(0, SEC_COMBAT).reduce((a, b) => a + b, 0);
  return Math.min(cap, r6(cap * n / (SEC_COMBAT * SEC_LEVELS)));
}
/* the share of a whole climb (section.units) that a model's nth level costs, n from 1 to 30: each step more than the one
   before it, the 30 together 1. null while the step is unset */
export function secShare(vals, n) {
  const s = vals[SEC_CFG.step];
  if (!isNum(s) || s < 0 || !Number.isInteger(n) || n < 1 || n > SEC_ALL) return null;
  return s === 0 ? 1 / SEC_ALL : s * Math.pow(1 + s, n - 1) / (Math.pow(1 + s, SEC_ALL) - 1);
}
/* the price of the upgrade that makes a mark (2 to 31) of a model of office ws at a tier: each material over 0, rounded
   up; {} when free; null while the config has no price, or past the last mark */
export function secPrice(vals, ws, tier, mark) {
  const units = tierVal(vals[SEC_CFG.units], tier), share = secShare(vals, mark - 1);
  if (!isNum(units) || units < 0 || share === null) return null;
  const out = {};
  for (const r of SEC_RES) {
    const u = tierVal(vals[secUnitKey(ws, r)], tier);
    if (!isNum(u) || u < 0) return null;
    const x = Math.ceil(u * units * share - 1e-9);
    if (x > 0) out[r] = x;
  }
  return out;
}

/* why section i of a design cannot go a level up: '' or a code of SEC_WHY. rec: the nation's design (or the blueprint),
   null when it does not hold the model */
export function secWhy(rec, i) {
  if (!Number.isInteger(i) || i < 0 || i > SEC_DEFENCE) return 'ca_sec_bad';
  if (!isRec(rec) || !levelsOk(rec.sec)) return 'ca_sec_none';
  return rec.sec[i] >= SEC_LEVELS ? 'ca_section_top' : '';
}
/* the upgrade of section i of a design: {i, lv: the level it goes to, mark: the mark it makes, p: its price ({} when
   free), sb: the new mark's combat sections' bonus}; null when it cannot be, or while the config has no price or cap */
export function secNext(vals, rec, ws, tier, i) {
  if (secWhy(rec, i)) return null;
  const sec = rec.sec.slice();
  sec[i]++;
  const mark = 1 + sec.reduce((a, b) => a + b, 0), p = secPrice(vals, ws, tier, mark), sb = secBonus(vals, sec);
  return p && sb !== null ? { i, lv: sec[i], mark, p, sb } : null;
}

/* ── self-defence (ideas 124 to 126): what a unit whose mark has it at a level (0 to 5) is spared ── */
/* the share of its losses it is spared (section.losses); 0 as drawn, or while the config has no value */
export const sdLosses = (vals, lv) => levelVal(vals[SEC_CFG.losses], lv);
/* the share of its weaknesses that is gone (section.weak); 0 as drawn, or while the config has no value. The battle
   formula applies it itself (functions/ca-battle.js: a unit's sd) */
export const sdWeak = (vals, lv) => levelVal(vals[SEC_CFG.weak], lv);
/* the loss rate of a battalion, given its side's rate and its own self-defence level (the unit's sd, which
   functions/ca-strength.js armyOf puts on it): what the loss curve (#830) calls for each battalion before it rounds to
   whole units */
export const sdRate = (vals, rate, lv) => (isNum(rate) && rate > 0 ? rate * (1 - sdLosses(vals, lv)) : 0);

/* every payment a nation's designs took (a payment pays once): the marks keep them. designs: {model: record} */
export function secPays(designs) {
  const out = [];
  for (const r of Object.values(isRec(designs) ? designs : {})) for (const k of Object.values(isRec(r) && isRec(r.mk) ? r.mk : {})) if (isRec(k) && typeof k.pay === 'string') out.push(k.pay);
  return out;
}
/* the ledger's entry for a level bought (functions/ca-ledger.js kind upgrade, a record): the section, s0 to s4 the combat
   sections and s5 self-defence (its place in the record's sec), its new level, and the model */
export const secEntry = (m, i, lv) => ({ k: 'upgrade', x: 's' + i, v: lv, m });

/* the request: {m: the model, i: the section, mk: the mark the page saw it make, pay: '' for a free one}, or null */
export function secInput(d) {
  const m = d && d.m, i = d && d.i, mk = d && d.mk, pay = d && d.pay;
  if (typeof m !== 'string' || !/^[a-z][a-zA-Z0-9]{1,39}$/.test(m)) return null;
  if (!Number.isInteger(i) || i < 0 || i > SEC_DEFENCE || !Number.isInteger(mk) || mk < 2 || mk > SEC_ALL + 1) return null;
  if (pay !== undefined && pay !== null && pay !== '' && (typeof pay !== 'string' || !SEC_PAY.test(pay))) return null;
  return { m, i, mk, pay: pay || '' };
}
