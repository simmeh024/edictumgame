/* Muster Day's formula (#787; ideas 104, 437, 438, 439 and 440; docs/citadel-ares-spec.md section 1): how today's army
   becomes units when part 1 goes live. One pure module, with no clock and no Firebase: the muster itself (#807) runs it
   for every nation, the specification's worked examples are its answers, and the portal refuses numbers that break its
   promises (functions/ca-config.js SET_CHECKS). The owner signed the formula off on 18 December 2026.

   In words, for a nation that shows B brigades today (its army number × 10, at least 1, as the Nation page shows it):
     - it gets B × muster.perBrigade tier I units, rounded up, and never fewer than one for each division;
     - mixed by muster.mix: so many Bolt-action rifles (small arms) and Landships (tanks) in every group;
     - dealt out between muster.divisions divisions, so they differ by one unit at most; the first takes any unit left
       over, and becomes the nation's Guard;
     - every mustered division starts at readiness grade muster.grade, its units in experience band muster.exp, at a
       new base's morale (×1);
     - the Home Guard defends at guard.share of today's army, worked out live (it is not mustered);
     - a nation that stands its army down gets muster.refund of the units' tier I prices back.
   Strength here is counted in fresh tier I units: one unit is 1, whatever tier I's base rating is in the battle formula,
   so the Home Guard and the divisions are always measured alike.

   Its promises, which musterProblems checks:
     - strength: the units together are never weaker than today's army, B × muster.perBrigade;
     - readiness: the divisions together hold at least today's pool of points, with the Army Reserve too, and win points
       back at least as fast as today, with Rapid Mobilisation too. */
import { modelsAt } from './ca-models.js';

/* today's army, as the game and the referee keep it (game/parts/js/0050-war-alliances-and-spies.js brigades, READY_BASE,
   RESERVE_READY, readyMs; functions/index.js READY_BASE, RESERVE): test/ca-spec.test.mjs keeps these equal to both */
export const TODAY = Object.freeze({ brigadesPerArmy: 10, pool: 14, reserve: 4, minutes: 15, rapidMinutes: 10 });
/* the workshops mustered, in muster.mix's order: small arms, then tanks. Each gives its tier I model */
export const MUSTER_SHOPS = Object.freeze(['arms', 'tanks']);
export const PRICE_RES = Object.freeze(['iron', 'oil', 'goods', 'gold']);
/* the config's numbers the formula reads (functions/ca-config.json, part ca1) */
export const MUSTER_KEYS = Object.freeze(['muster.perBrigade', 'muster.mix', 'muster.divisions', 'muster.grade', 'muster.exp', 'muster.refund',
  'ready.points', 'ready.minutes', 'ready.reserve', 'ready.rapid', 'guard.share', 'strength.exp',
  ...MUSTER_SHOPS.flatMap(w => PRICE_RES.map(r => `price.${w}.${r}`))]);
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const fin = x => typeof x === 'number' && Number.isFinite(x);
const r2 = x => Math.round(x * 100) / 100;
/* rounding up that a float's last digit never tips over: 1.1 × 10 is 11 units, not 12 */
const up = x => Math.ceil(x - 1e-9);

/* the numbers, as get(key) gives each (the server: cfg.vals[key]); missing lists those with no value */
export function musterCfg(get) {
  const v = {}, missing = [];
  for (const k of MUSTER_KEYS) { const x = get(k); if (x === undefined || x === null) missing.push(k); else v[k] = x; }
  const price = Object.fromEntries(MUSTER_SHOPS.map(w => [w, Object.fromEntries(PRICE_RES.map(r => [r, Array.isArray(v[`price.${w}.${r}`]) ? v[`price.${w}.${r}`][0] || 0 : 0]))]));
  return {
    cfg: { perBrigade: v['muster.perBrigade'], mix: v['muster.mix'], divisions: v['muster.divisions'], grade: v['muster.grade'], exp: v['muster.exp'],
      refund: v['muster.refund'], points: v['ready.points'], minutes: v['ready.minutes'], reserve: v['ready.reserve'], rapid: v['ready.rapid'],
      guard: v['guard.share'], expF: v['strength.exp'], price },
    missing,
  };
}
const ready = c => c && fin(c.perBrigade) && Array.isArray(c.mix) && c.mix.length === 2 && Number.isInteger(c.divisions) && Number.isInteger(c.grade)
  && Number.isInteger(c.exp) && fin(c.refund) && Array.isArray(c.points) && Array.isArray(c.minutes) && fin(c.reserve) && fin(c.rapid) && fin(c.guard)
  && Array.isArray(c.expF) && fin(c.points[c.grade - 1]) && fin(c.minutes[c.grade - 1]) && fin(c.expF[c.exp]);

/* today's brigades from the army number a nation's last save declared (nations/{uid}.army, the number the referee uses
   today): the game's own rounding, and never fewer than 1 */
export const brigadesOf = army => Math.max(1, Math.round((fin(army) && army > 0 ? army : 0) * TODAY.brigadesPerArmy));
/* the Home Guard's strength, in fresh tier I units, for a nation of b brigades by today's formula (live, never mustered) */
export const guardOf = (b, cfg) => cfg.guard * b * cfg.perBrigade;
/* the Home Guard drawn for a battle: whole units of each workshop's tier I model, in MUSTER_SHOPS's order, mixed as Muster
   Day mixes them, at least one in all (none without a share) */
export function guardCounts(b, cfg) {
  const n = guardOf(b, cfg), U = n > 0 ? Math.max(1, Math.round(n)) : 0;
  const [ma, mt] = (Array.isArray(cfg.mix) && cfg.mix.length === 2 ? cfg.mix : [1, 0]).map(x => (fin(x) && x > 0 ? x : 0)), each = ma + mt;
  const tanks = each ? Math.round(U * mt / each) : 0;
  return [U - tanks, tanks];
}
/* the units dealt out one at a time, like cards: each next unit is of the model furthest behind its share of the mix,
   and goes to the next division in turn. So the divisions differ by one unit at most (the first ones taking what is
   left over), and each holds the mix as nearly as its size allows. → per division, the count of each model */
function deal(counts, d) {
  const U = counts.reduce((s, x) => s + x, 0), got = counts.map(() => 0), out = Array.from({ length: d }, () => counts.map(() => 0));
  for (let k = 1; k <= U; k++) {
    let j = 0, best = -Infinity;
    counts.forEach((c, i) => { const behind = c * k / U - got[i]; if (got[i] < c && behind > best + 1e-12) { best = behind; j = i; } });
    got[j]++; out[(k - 1) % d][j]++;
  }
  return out;
}

/* what a nation of b brigades is mustered into. opt: {reserve, rapid}: it has the Army Reserve, Rapid Mobilisation */
export function musterOf(b, cfg, opt = {}) {
  if (!ready(cfg)) throw new Error('ca-muster: the numbers for Muster Day are not all set');
  const B = Math.max(1, Math.round(fin(b) ? b : 1)), D = cfg.divisions, U = Math.max(D, up(B * cfg.perBrigade));
  const [ma, mt] = cfg.mix.map(x => (fin(x) && x > 0 ? x : 0)), each = ma + mt || 1;
  const ids = MUSTER_SHOPS.map(w => modelsAt(w, 1)[0].id), tanks = ma + mt ? Math.round(U * mt / each) : 0, counts = [U - tanks, tanks];
  const expF = cfg.expF[cfg.exp];
  const divisions = deal(counts, D).map((c, i) => {
    const units = Object.fromEntries(ids.map((id, j) => [id, c[j]]).filter(([, n]) => n > 0)), n = c.reduce((s, x) => s + x, 0);
    return { guard: i === 0, units, count: n, strength: r2(n * expF) };
  });
  const points = cfg.points[cfg.grade - 1] + (opt.reserve ? cfg.reserve : 0), minutes = r2(cfg.minutes[cfg.grade - 1] * (opt.rapid ? 1 - cfg.rapid : 1));
  const refund = {};
  for (const r of PRICE_RES) {
    const x = MUSTER_SHOPS.reduce((s, w, j) => s + (cfg.price[w][r] || 0) * counts[j], 0) * cfg.refund;
    if (x > 0) refund[r] = r2(x);
  }
  return {
    brigades: B, units: U, mix: Object.fromEntries(ids.map((id, j) => [id, counts[j]])), divisions,
    grade: cfg.grade, gradeName: ROMAN[cfg.grade - 1], points, minutes, exp: cfg.exp,
    strength: r2(U * expF), today: r2(B * cfg.perBrigade), guard: r2(guardOf(B, cfg)), refund,
  };
}

/* the promises a set of numbers breaks, in words, one line each (none: an empty list). Numbers not all set: none to
   check yet. Checked for every size from 1 to 10,000 brigades, where rounding could bite */
/* the promises, each {k, ok, have, want, line}: line says it in words with the numbers, ok whether it holds. The
   specification lists them all; musterProblems keeps those that fail. Numbers not all set: none to check yet */
export const MUSTER_CHECKS = Object.freeze(['strength', 'points', 'reserve', 'hour', 'rapid']);
export function musterChecks(cfg) {
  if (!ready(cfg)) return [];
  const D = cfg.divisions, g = ROMAN[cfg.grade - 1], pts = cfg.points[cfg.grade - 1], min = cfg.minutes[cfg.grade - 1], expF = cfg.expF[cfg.exp];
  const one = D === 1, divs = `${D} division${one ? '' : 's'} at grade ${g}`, all = one ? '' : ' together';
  /* strength, for every size from 1 to 10,000 brigades, where rounding could bite: the weakest share of today's */
  let worst = { b: 1, have: Infinity, want: 1 };
  for (let b = 1; b <= 10000; b++) {
    const U = Math.max(D, up(b * cfg.perBrigade)), have = U * expF, want = b * cfg.perBrigade;
    if (have / want < worst.have / worst.want - 1e-12) worst = { b, have, want };
  }
  const per = (h, w) => ({ have: r2(h), want: r2(w), ok: h >= w - 1e-9 }), S = per(worst.have, worst.want);
  return [
    { k: 'strength', ...S, line: `Strength: for every army from 1 to 10,000 brigades, the units together are at least as strong as the army today${S.ok ? '' : ` (not ${worst.b} brigade${worst.b === 1 ? '' : 's'}: ${S.have} against ${S.want})`}` },
    { k: 'points', ...per(D * pts, TODAY.pool), line: `Readiness: ${divs} hold${one ? 's' : ''} ${D * pts} points${all}, against today's ${TODAY.pool}` },
    { k: 'reserve', ...per(D * (pts + cfg.reserve), TODAY.pool + TODAY.reserve), line: `Readiness with the Army Reserve: ${D * (pts + cfg.reserve)} points, against today's ${TODAY.pool + TODAY.reserve}` },
    { k: 'hour', ...per(D * 60 / min, 60 / TODAY.minutes), line: `Points back: ${divs} win${one ? 's' : ''} back ${r2(D * 60 / min)} points an hour${all}, against today's ${r2(60 / TODAY.minutes)}` },
    { k: 'rapid', ...per(D * 60 / (min * (1 - cfg.rapid)), 60 / TODAY.rapidMinutes), line: `Points back with Rapid Mobilisation: ${r2(D * 60 / (min * (1 - cfg.rapid)))} an hour, against today's ${r2(60 / TODAY.rapidMinutes)}` },
  ];
}
/* the promises a set of numbers breaks, in words, one line each (none: an empty list) */
export const musterProblems = cfg => musterChecks(cfg).filter(c => !c.ok).map(c => `Muster Day would fall short of today's army. ${c.line}.`);

/* the first day's odds, which are no promise but the reason for two divisions: a mustered division against an equal
   nation's Home Guard, as a share of it (1: as today, where a whole army met a whole army, and the Home Guard is half) */
export const dayOneRatio = cfg => (cfg.guard > 0 ? r2(cfg.expF[cfg.exp] / cfg.divisions / cfg.guard) : Infinity);
