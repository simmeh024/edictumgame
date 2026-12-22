/* The five design phases of a new model, the rules (#814; docs/ca-phases.md; ideas 65, 117 and 221 in the private design
   document). No import: the server's ops (functions/ca-phase.js) run this module, and the game runs the very same code
   inside the Design Bureau's catalogue, game/lazy/cabureaucore.js, written from it by node tools/ca-bureau-lazy.mjs (a
   test fails while the copy is not current). So a page and the server keep one set of rules.

   - A model the nation does not hold yet is built in five phases, the office's own (functions/ca-models.json phases:
     for tanks Chassis, Tracks and wheels, Engine, Armoured hull, Turret, cannon and crew; for small arms Barrel, Action,
     Stock, Sight, Magazine), one after the other.
   - Each phase is paid in materials when it starts: a fifth of the whole build's price, which is phase.units units of
     the model at their price (price.<office>.iron, .oil, .goods, .gold: gold from tier III, as the units'). Each
     material is rounded up to a whole number.
   - Each phase takes its minutes of the region's own time (phase.minutes.t1, .t2, .t3: a whole build is 32 minutes at
     tier I, 3 hours at tier II and 6 hours at tier III; four times as fast in the Forbidden Reach). The server seals it
     at its end with the server's time; a phase of 0 minutes is sealed at once.
   - Every model builds side by side: each has a build of its own, and any number run at the same time.
   - After the fifth phase, the finale (the Rollout for tanks, the Test firing for small arms) names the model: the
     nation's own name for it, which passes the chat filter (functions/chat-filter.js). Then the nation holds it, Mk 1
     as drawn (functions/ca-designs.js).

   A build is one document, caForces/{uid}/dph/{model} (functions/ca-forces.js kind dph):
     {ws, tier, m, ph: [{at, end, p, pay?, cv, done?}, …], fin?: {t, nm}}
   ph holds one entry for each phase started, in order: when it started (at) and ends (end), the price it took (p), the
   payment that paid it (pay: none for a free phase), the config's version (cv), and when the server sealed it (done).
   fin is the finale: when it was held and the name given. */

/* the phases of every build, and the materials a phase is paid in (the units' own: functions/ca-config.json price.*) */
export const PH_N = 5;
export const PH_RES = Object.freeze(['iron', 'oil', 'goods', 'gold']);
/* the config's keys: each tier's five phases in minutes, and a whole build's price as that many units of the model */
export const PH_CFG = Object.freeze({
  minutes: Object.freeze(['phase.minutes.t1', 'phase.minutes.t2', 'phase.minutes.t3']),
  units: 'phase.units',
});
/* the price of one unit of an office's models (functions/ca-config.json, #786): price.<office>.<material>, tier I, II,
   III and on */
export const phUnitKey = (ws, r) => 'price.' + ws + '.' + r;
/* a whole build never takes more than 24 hours (idea 221): the portal refuses phases that add up to more */
export const PH_DAY_MIN = 1440;
/* a payment set aside for a phase: its own id, in the saved record's n.cde (the bases' n.cbe holds theirs, cb…) */
export const PH_PAY = /^cd[A-Za-z0-9]{10}$/;
/* a model's name: 2 to 40 characters (the catalogue's names fit in 40): letters and digits, with spaces, hyphens,
   apostrophes and full stops between them, one at a time (a full stop and a space, as in St. George, are one) */
export const PH_NAME_MIN = 2;
export const PH_NAME_MAX = 40;
/* why a phase or a finale is refused, by its code */
export const PH_WHY = Object.freeze({
  ca_ph_bad: 'That is not a model the Design Bureau builds.',
  ca_ph_nation: 'Found your nation first.',
  ca_ph_held: 'Your nation holds that model already.',
  ca_ph_busy: 'A phase of that model is under way already.',
  ca_ph_done: 'Every phase of that model is done: name it to finish the build.',
  ca_ph_unpaid: 'The price is not set aside in your saved nation yet. Try again in a moment.',
  ca_ph_spent: 'That payment has paid for something already.',
  ca_ph_unset: 'The design phases are not ready yet.',
  ca_ph_stale: 'That phase is not due.',
  ca_ph_open: 'Every phase of that model must be done first.',
  ca_ph_named: 'That model has been named already.',
  ca_ph_name: `A model’s name is ${PH_NAME_MIN} to ${PH_NAME_MAX} letters, digits, spaces, hyphens, apostrophes and full stops, starting with a letter or a digit.`,
  ca_ph_rude: 'That name does not pass the chat filter: choose another.',
  ca_ph_taken: 'Another of your models, or a model of the catalogue, has that name: choose another.',
});

const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const tierOk = t => Number.isInteger(t) && t >= 1;

/* the minutes of each of a tier's five phases (tier 1 to 3), or null while the config has none */
export function phMinutes(vals, tier) {
  const v = tierOk(tier) && tier <= PH_CFG.minutes.length ? vals[PH_CFG.minutes[tier - 1]] : null;
  return Array.isArray(v) && v.length === PH_N && v.every(x => fin(x) && x >= 0) ? v.slice() : null;
}
/* a whole build's minutes at a tier, or null */
export const phTotal = (vals, tier) => { const m = phMinutes(vals, tier); return m ? m.reduce((a, b) => a + b, 0) : null; };
/* a list's value for a tier: its own, or the last one for any tier after it ("tier I, II, III and on") */
const atTier = (v, tier) => Array.isArray(v) && v.length && tierOk(tier) ? v[Math.min(tier, v.length) - 1] : undefined;
/* the price of one phase of a model of office ws at a tier: each material over 0, rounded up; {} when free; null while
   the config has no price */
export function phPrice(vals, ws, tier) {
  const units = atTier(vals[PH_CFG.units], tier);
  if (!fin(units) || units < 0) return null;
  const out = {};
  for (const r of PH_RES) {
    const u = atTier(vals[phUnitKey(ws, r)], tier);
    if (!fin(u) || u < 0) return null;
    const x = Math.ceil(u * units / PH_N - 1e-9);
    if (x > 0) out[r] = x;
  }
  return out;
}

/* a build's progress: {done: the phases sealed, now: the phase under way (0-based) or -1, end: its end or 0, all: every
   phase sealed, named: the finale held}. No build is a build not started */
export function phState(b) {
  const ph = b && Array.isArray(b.ph) ? b.ph.slice(0, PH_N) : [];
  let done = 0;
  while (done < ph.length && plain(ph[done]) && fin(ph[done].done)) done++;
  const cur = done < ph.length && plain(ph[done]) ? ph[done] : null;
  return { done, now: cur ? done : -1, end: cur && fin(cur.end) ? cur.end : 0, all: done >= PH_N, named: !!(b && plain(b.fin) && typeof b.fin.nm === 'string') };
}
/* why the next phase of a model cannot start now: '' or a code of PH_WHY. held: the nation holds the model already (a
   design record, or the blueprint) */
export function phWhy(b, held) {
  if (held) return 'ca_ph_held';
  const s = phState(b);
  if (s.named) return 'ca_ph_held';
  if (s.now >= 0) return 'ca_ph_busy';
  if (s.all) return 'ca_ph_done';
  return '';
}
/* the tiers a nation may build: #816 opens tiers II and III (one fully upgraded model of the tier below, the research
   eras, gold from tier III). Until it does, every model of an office the Bureau draws may be built: in the Forbidden
   Reach alone while ca1 is off. designs: the nation's, {model: record}. → '' or a code of PH_WHY */
export function phTierWhy(designs, ws, tier) {
  return '';
}
/* the next phase of a model of office ws at a tier: {n (1 to 5), p (its price, {} when free), min (its minutes)}, or
   null while the config has no times or price */
export function phNext(vals, b, ws, tier) {
  const n = phState(b).done + 1, m = phMinutes(vals, tier), p = phPrice(vals, ws, tier);
  if (n > PH_N || !m || !p) return null;
  return { n, p, min: m[n - 1] };
}
/* the build once phase n has started: {at, end, p, pay?, cv}, sealed at once (done) when it takes no time. → the build */
export function phStarted(b, M, { n, at, end, p, pay, cv }) {
  const ph = (b && Array.isArray(b.ph) ? b.ph.slice(0, n - 1) : []).map(x => ({ ...x }));
  ph.push({ at, end, p, ...(pay ? { pay } : {}), cv, ...(end <= at ? { done: at } : {}) });
  return { ws: M.ws, tier: M.tier, m: M.m, ph };
}
/* the build once phase n is sealed at now, the server's time; null when that phase is not the one under way, or not yet
   at its end */
export function phSealed(b, n, now) {
  const s = phState(b);
  if (!Number.isInteger(n) || s.now !== n - 1 || !(s.end <= now)) return null;
  const ph = b.ph.slice(0, n).map(x => ({ ...x }));
  ph[n - 1].done = now;
  return { ...b, ph };
}
/* the payment set aside in the saved record (n.cde {id, r, t}) covers the price: the same id, and at least each
   material's amount */
export function phPaid(esc, pay, price) {
  if (!plain(esc) || esc.id !== pay || !plain(esc.r)) return false;
  return Object.entries(price).every(([k, v]) => Number(esc.r[k]) >= v);
}
/* every payment a nation's builds took (a payment pays once) */
export function phPays(builds) {
  const out = [];
  for (const b of Array.isArray(builds) ? builds : []) for (const x of b && Array.isArray(b.ph) ? b.ph : []) if (x && typeof x.pay === 'string') out.push(x.pay);
  return out;
}
/* the ledger's entry for phase n of model m (functions/ca-ledger.js kind phase, a record), and for its finale */
export const phEntry = (m, n) => ({ k: 'phase', x: m, v: n });
export const PH_FINALE = 'finale';

/* a model's name, tidied (spaces made single, ends trimmed), or '' when it breaks the rule (PH_WHY.ca_ph_name) */
export function phName(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.normalize('NFC').replace(/[\u2018\u2019\u02bc]/g, '’').replace(/\s+/g, ' ').trim();
  if (s.length < PH_NAME_MIN || s.length > PH_NAME_MAX) return '';
  return /^[\p{L}\p{N}](?:[\p{L}\p{N} .’'-]*[\p{L}\p{N}.])?$/u.test(s) && !/(?!\. )[ .’'-]{2}/.test(s) ? s : '';
}
/* names compared as a player reads them: case, accents and marks aside */
export const phFold = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/* the request for a phase: {m, pay} (pay '' for a free phase), or null */
export function phInput(d) {
  const m = d && d.m, pay = d && d.pay;
  if (typeof m !== 'string' || !/^[a-z][a-zA-Z0-9]{1,39}$/.test(m)) return null;
  if (pay !== undefined && pay !== null && pay !== '' && (typeof pay !== 'string' || !PH_PAY.test(pay))) return null;
  return { m, pay: pay || '' };
}
/* the request for a finale: {m, nm}, nm as given (phName tidies and checks it), or null */
export function phFinInput(d) {
  const m = d && d.m, nm = d && d.nm;
  if (typeof m !== 'string' || !/^[a-z][a-zA-Z0-9]{1,39}$/.test(m) || typeof nm !== 'string' || nm.length > 200) return null;
  return { m, nm };
}

/* what a set of numbers gets wrong, in words (the portal refuses a change that adds one): a whole build of any tier
   takes at most 24 hours (idea 221) */
export function phProblems(vals) {
  const out = [];
  PH_CFG.minutes.forEach((k, i) => {
    const t = phTotal(vals, i + 1);
    if (t !== null && t > PH_DAY_MIN) out.push(`${k}: a whole build takes at most 24 hours, and these phases take ${t} minutes`);
  });
  return out;
}
