// The balance simulation of Operation Citadel Ares (#795; ideas 112, 320 and 463; docs/ca-battle.md): 1,000 battles
// between the typical nations of the economy sheet, fought with the battle formula (ca-battle.js), and the promises
// those battles must keep. Pure and seeded, so the same numbers fight the same battles wherever it runs. It runs:
//   - in CI, with stand-in numbers (node tools/ca-balance.mjs --check; test/ca-balance.test.mjs). This repository is
//     public, so the game's own battle numbers are not in it. CI catches a change to the formula that breaks a promise;
//   - on the server, on every save in the portal (ca-config.js SET_CHECKS). A set of numbers that would break a promise
//     is refused, so the game's own numbers cannot drift from them.
// Its thresholds are BALANCE. The specification prints them (docs/citadel-ares-spec.md section 7), and the tools read
// them through specData(). Since #830 it also fights whole campaigns against a quit nation, with their losses
// (functions/ca-loss-core.js), and since #849 two attackers on one nation, under the caps on what it can lose in a day
// (functions/ca-cap-core.js); #837 extends this to battles between divisions and sieges.
//
// The typical nations (ca-typical.json) are written by node tools/ca-balance.mjs from the economy sheet's figures and
// the game's own army formula, so the server has them without the game's source.
import TYPICAL from './ca-typical.json' with { type: 'json' };
import { battle, cfgFrom, cfgGaps, BRANCHES, FIGHTS, TERRAINS, TERRAIN_DEF, TIERS } from './ca-battle.js';
import { guardCounts, musterCfg, musterOf, MUSTER_SHOPS } from './ca-muster.js';
import { lossCfg, lossRates, lossesOf } from './ca-loss-core.js';
import { SEC_CFG, SEC_LEVELS, secBonus } from './ca-section-core.js';
import { CAP_CFG, LAND_MS, UNITS_MS, batteredAfter, batteredSlow, landFull, landLost, landPass, lossSplit, unitsLeft, unitsTold } from './ca-cap-core.js';

/* the thresholds. tierStep: the odds of a fresh model of the next tier, one on one in equal numbers on open ground,
   against a fresh model of the tier below: at least the first, at most the second. campaign (#830, idea 465): the hexes of
   a full conquest cap (functions/war-rules.js CONQ_BASE: a test keeps them the same), and the share of its units the
   attacking division may lose taking them from a quit nation, on average and in the worst case. two (#849, idea 451): the attacks each
   of two nations makes on a third in one day */
export const BALANCE = Object.freeze({ battles: 1000, seed: 795, tierStep: Object.freeze([0.55, 0.8]), campaign: Object.freeze({ hexes: 28, mean: 0.1, most: 0.15 }), two: Object.freeze({ attacks: 60 }) });
export const TYPICAL_NATIONS = TYPICAL;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const EPS = 1e-9;
const fin = x => typeof x === 'number' && Number.isFinite(x);
const pc = x => `${Math.round(x * 1000) / 10}%`;
const r2 = x => Math.round(x * 100) / 100;

/* the promises, in the order the specification lists them: k, and the promise in words */
const stepText = ([lo, hi]) => `a fresh model of the next tier wins ${pc(lo)} to ${pc(hi)} of the time, one on one in equal numbers on open ground, against a fresh model of the tier below`;
const twoText = T => `two nations that attack a third together, ${T.attacks} times each in one day, take no more land from it than a day may cost it (\`caps.land\`), destroy no more of its units than that (\`caps.units\`), and leave it the others, at worst all of them battered (\`caps.weak\`)`;
const campaignText = C => `a full-cap campaign (${C.hexes} hexes won in open country) against a quit nation no larger than the attacker, which only its Home Guard defends, costs the attacking division at most ${pc(C.most)} of its units, and ${pc(C.mean)} on average`;
export const PROMISES = Object.freeze([
  ['odds', 'every battle’s odds stay between the lowest and the highest chance (`battle.odds.min`, `battle.odds.max`)'],
  ['forces', 'no battalion’s forces (experience × morale × role) go above the forces cap'],
  ['sections', 'no model’s rating goes above its tier’s, raised by the sections’ cap'],
  ['floor', 'no battalion’s slowdowns together go below the floor (`battle.slow.floor`)'],
  ['buckets', 'no bucket gives more than its cap, a bucket piled above its cap gives exactly the cap, and only the defender has ground'],
  ['whole', 'a side’s whole strength is never more than its battalions’ with every bucket full and, for the defender, on mountains'],
  ['more', 'more units never lower a side’s odds'],
  ['tierUp', 'a higher tier never lowers a side’s odds'],
  ['tierFull', 'a fresh model of the next tier beats a fully upgraded model of the tier below, one on one in equal numbers on open ground, in every branch, attacking or defending (the tier promise, idea 464)'],
  ['tierStep', stepText(BALANCE.tierStep)],
  ['campaign', campaignText(BALANCE.campaign)],
  ['two', twoText(BALANCE.two)],
].map(([k, text]) => Object.freeze({ k, text })));
export const BALANCE_KEYS = Object.freeze(PROMISES.map(p => p.k));

/* the numbers the simulation reads, as get(key) gives each: the formula's, Muster Day's and strength's. missing: the
   keys with no value yet (then there is nothing to check) */
export function balanceCfg(get) {
  const B = cfgFrom(get), M = musterCfg(get), O = lossCfg(get), exp = get('strength.exp'), morale = get('strength.morale'), caps = Object.fromEntries(Object.values(CAP_CFG).map(k => [k, get(k)]));
  const missing = [...B.missing, ...M.missing, ...O.missing, ...Object.keys(caps).filter(k => caps[k] === undefined || caps[k] === null)];
  if (!B.missing.length) missing.push(...cfgGaps(B.cfg));
  if (!Array.isArray(exp)) missing.push('strength.exp');
  if (!Array.isArray(morale)) missing.push('strength.morale');
  return { cfg: { battle: B.cfg, muster: M.cfg, loss: O.cfg, exp, morale, caps }, missing: [...new Set(missing)] };
}

/* a seeded random number generator (mulberry32): the same seed, the same battles */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* one division of a typical nation, as Muster Day gives it: its units of small arms and tanks, split between its
   divisions. More branches join in some battles, so that every counter and terrain is fought */
function divisionOf(nation, C) {
  const m = musterOf(nation.brigades, C.muster), d = C.muster.divisions;
  const [arms, tanks] = Object.values(m.mix).map(c => (c > 0 ? Math.max(1, Math.round(c / d)) : 0));
  return { infantry: arms, tanks, all: Math.max(1, Math.round(m.units / d)) };
}

function sideOf(nation, tier, R, C, { sea, defending }) {
  const div = divisionOf(nation, C), units = [];
  const unit = (branch, count) => {
    if (!(count > 0)) return;
    const slow = R() < 0.2 ? [0.8] : R() < 0.1 ? [0.5, 0.7] : [];
    units.push({ branch, tier, count, sections: R() * C.battle.sectionsCap * 1.5, exp: C.exp[Math.floor(R() * C.exp.length)],
      morale: C.morale[0] + R() * (C.morale[1] - C.morale[0]), role: [0.9, 1, 1.1][Math.floor(R() * 3)], slow });
  };
  if (sea) { unit('ships', div.all); if (R() < 0.5) unit('planes', Math.round(div.all * 0.3)); } else {
    unit('infantry', div.infantry); unit('tanks', div.tanks);
    if (R() < 0.5) unit('artillery', Math.round(div.all * 0.2));
    if (R() < 0.3) unit('planes', Math.round(div.all * 0.1));
  }
  const piled = n => Array.from({ length: Math.floor(R() * (n + 1)) }, () => r2(R() * 0.3));
  const support = piled(2);
  if (R() < 0.4) support.push(R() < 0.5 ? C.battle.air.bonus : 0);
  return {
    units, situation: piled(4), support, ground: defending ? piled(4) : piled(1),
    outOfSupply: R() < 0.15, slow: defending && R() < 0.2 ? [1 - C.battle.bombMax * R()] : [], mountainTroops: !defending && R() < 0.2,
  };
}

const scaled = (side, f) => ({ ...side, units: side.units.map(u => f({ ...u })) });

/* a full-cap campaign (#830, idea 465): nation A's first mustered division takes hexes from nation D, whose own army is gone:
   its Home Guard alone defends, on open ground. No dice: each attack wins its odds' share of a hex, until hexes are won, so
   an attack at even odds counts for half a hex; its losses are the resolver's (the odds' rate, whole units, the rest
   carried), and the division fights on with what it has left. → {units, lost, cost, attacks, won} */
export function campaignOf(A, D, C, { hexes, fight = battle }) {
  const branch = { arms: 'infantry', tanks: 'tanks' }, side = (counts, exp) => MUSTER_SHOPS.map((w, i) => ({ i, m: w, mk: 1, branch: branch[w], tier: 1, count: counts[i], sections: 0, exp, morale: 1, role: 1 })).filter(u => u.count > 0);
  const first = musterOf(A.brigades, C.muster).divisions[0], att = side(Object.values(first.units), C.exp[C.muster.exp]), def = side(guardCounts(D.brigades, C.muster), C.exp[0]);
  const size = us => us.reduce((t, u) => t + u.count, 0), units = size(att);
  let got = 0, attacks = 0, lc;
  while (got < hexes - EPS && attacks < hexes * 20) {
    const p = fight({ units: att.filter(u => u.count > 0) }, { units: def }, { sea: false, terrain: 'lowland', forest: false }, C.battle).p;
    const r = lossesOf(att, lossRates(C.loss, p, true, true).att, { lc, keep: true });
    for (const x of r.lost) att.find(u => u.i === x.i).count -= x.c;
    lc = r.lc; got += p; attacks++;
  }
  const lost = units - size(att);
  return { units, lost, cost: units ? lost / units : 0, attacks, won: got >= hexes - EPS };
}

/* two nations attack a third in one day (#849, idea 451): A and B, each with its first mustered division, take turns against D,
   attacks times each. D defends with whichever of its mustered divisions is stronger then, or its Home Guard where that is stronger
   still, as in the resolver (functions/ca-fight.js fightOut). The dice are rng's. An attack that would take land D cannot lose any
   more is not fought (functions/ca-march-due.js landShut). The attackers' own losses are left out, so they attack as hard as they
   can all day. → {units: D's, lost: destroyed, bat: battered, hexes, fought, left: the share of its strength it still has} */
export function twoOnOne(A, B, D, C, { attacks, fight = battle, seed = 849 }) {
  const branch = { arms: 'infantry', tanks: 'tanks' }, R = rng(seed), H = LAND_MS / (attacks * 2 + 1);
  const side = counts => MUSTER_SHOPS.map((w, i) => ({ i, m: w, mk: 1, branch: branch[w], tier: 1, count: counts[i], sections: 0, exp: C.exp[C.muster.exp], morale: 1, role: 1, bt: 0 })).filter(u => u.count > 0);
  const own = n => musterOf(n.brigades, C.muster).divisions.map(d => side(Object.values(d.units))), guard = side(guardCounts(D.brigades, C.muster)).map(u => ({ ...u, exp: C.exp[0] }));
  const atts = [own(A)[0], own(B)[0]], divs = own(D), all = () => divs.flat().reduce((t, u) => t + u.count, 0), units = all(), lc = divs.map(() => undefined), where = { sea: false, terrain: 'lowland', forest: false };
  const now = us => us.filter(u => u.count > 0).map(u => { const s = batteredSlow(C.caps, u.bt, u.count); return { ...u, slow: s < 1 ? [s] : [] }; });
  const strength = us => us.reduce((t, u) => t + u.count * batteredSlow(C.caps, u.bt, u.count), 0), full = strength(divs.flat());
  let day = null, hexes = 0, bat = 0, fought = 0;
  for (let i = 0; i < attacks * 2; i++) {
    const at = 1e12 + i * H, au = { units: atts[i % 2] };
    if (landFull(day, C.caps, at)) continue;
    /* who defends: the strongest against this attack */
    const tries = divs.map((us, k) => ({ k, us: now(us) })).filter(x => x.us.length).concat(guard.length ? [{ k: -1, us: guard }] : []).map(x => ({ ...x, r: fight(au, { units: x.us }, where, C.battle) }));
    const best = tries.reduce((a, x) => (!a || x.r.p < a.r.p - EPS ? x : a), null), p = best ? best.r.p : C.battle.odds[1], win = R() < p;
    fought++;
    if (best && best.k >= 0) {
      const L = lossesOf(best.us, lossRates(C.loss, p, win).def, { lc: lc[best.k], keep: !win }), S = lossSplit(L.lost, unitsLeft(day, C.caps, { have: all(), t: at, win: UNITS_MS })), c = S.gone.reduce((t, x) => t + x.c, 0);
      lc[best.k] = L.lc; bat += S.n;
      for (const u of divs[best.k]) { const of = l => l.filter(x => x.i === u.i).reduce((t, x) => t + x.c, 0), g = of(S.gone); u.bt = batteredAfter(u.bt, { n: u.count, c: g, b: of(S.bat) }); u.count -= g; }
      if (c) day = unitsTold(day, { c, t: at, win: UNITS_MS });
    }
    if (win) { day = landPass(day, null, { c: hexes++, t: at, u: String(i % 2) }, at).from; }
  }
  return { units, lost: units - all(), bat, hexes, held: landLost(day, 1e12 + attacks * 2 * H), fought, left: full ? strength(divs.flat()) / full : 1 };
}

/* every promise checked over the battles: {battles, checks: [{k, ok, text, line, bad, first}], pairs} with pairs the
   attacker's mean odds for each pair of typical nations (for the report). Nothing to check while a number is missing
   (missing lists them). opt: {battle} another formula to fight with (the tests break one on purpose), {nations}, and
   the thresholds {battles, seed, tierStep, campaign, two} (the tools hand in the specification's: specData().balance) */
export function balanceRun(cfg, opt = {}) {
  const C = cfg, fight = opt.battle || battle, nations = (opt.nations || TYPICAL.nations).filter(n => Number.isInteger(n.brigades) && n.brigades > 0);
  const N = opt.battles || BALANCE.battles, R = rng(opt.seed ?? BALANCE.seed);
  const st = Object.fromEntries(BALANCE_KEYS.map(k => [k, { n: 0, bad: 0, first: '' }]));
  const check = (k, ok, why) => { const s = st[k]; s.n++; if (!ok) { s.bad++; if (!s.first) s.first = why(); } };
  const B = C.battle, [lo, hi] = B.odds, pairs = {};
  if (!nations.length) throw new Error('ca-balance: no typical nations');

  for (let i = 0; i < N; i++) {
    const A = nations[i % nations.length], D = nations[Math.floor(i / nations.length) % nations.length];
    const sea = R() < 0.1, tierOf = () => (R() < 0.8 ? 1 + Math.floor(R() * 3) : 4 + Math.floor(R() * (TIERS - 3)));
    const tA = tierOf(), tD = tierOf();
    const where = { sea, terrain: TERRAINS[Math.floor(R() * TERRAINS.length)], forest: R() < 0.3 };
    const att = sideOf(A, tA, R, C, { sea, defending: false }), def = sideOf(D, tD, R, C, { sea, defending: true });
    const r = fight(att, def, where, B);
    const name = () => `battle ${i + 1} (${A.name} attacking ${D.name}${sea ? ' at sea' : ` on ${where.terrain}${where.forest ? ', in forest' : ''}`})`;
    const key = `${A.name}→${D.name}`;
    (pairs[key] || (pairs[key] = [])).push(r.p);

    check('odds', r.p >= lo - EPS && r.p <= hi + EPS, () => `${name()}: the attacker’s odds came to ${pc(r.p)}, outside ${pc(lo)}–${pc(hi)}`);
    for (const [who, S, side] of [['attacker', r.sides.att, att], ['defender', r.sides.def, def]]) {
      for (const u of S.units) {
        const t = side.units[u.i].tier, top = B.tierBase[t - 1] * (1 + B.sectionsCap);
        check('forces', u.f <= B.cap.forces + EPS, () => `${name()}: a battalion of the ${who} had forces ×${r2(u.f)}, above the cap ×${B.cap.forces}`);
        check('sections', u.r <= top + EPS, () => `${name()}: a tier ${ROMAN[t - 1]} model of the ${who} was rated ${r2(u.r)}, above ${r2(top)}`);
        check('floor', u.slow >= B.slowFloor - EPS, () => `${name()}: a battalion of the ${who} was slowed to ×${r2(u.slow)}, below the floor ×${B.slowFloor}`);
      }
      for (const b of ['situation', 'support', 'ground']) {
        const x = S[b], cap = B.cap[b];
        const ok = x.used <= cap + EPS && (x.sum <= cap || Math.abs(x.used - cap) <= EPS) && (who === 'defender' || b !== 'ground' || x.used === 0);
        check('buckets', ok, () => `${name()}: the ${who}’s ${b} gave +${pc(x.used)} from bonuses of +${pc(x.sum)}, with a cap of +${pc(cap)}${who === 'attacker' && b === 'ground' ? ' (an attacker has no ground)' : ''}`);
      }
    }
    const A0 = r.sides.att, D0 = r.sides.def;
    const aMax = A0.raw * (1 + B.cap.situation) * (1 + B.cap.support), dMax = D0.raw * (1 + B.cap.ground) * (1 + B.cap.situation) * (1 + B.cap.support) * TERRAIN_DEF.mountains;
    check('whole', r.att <= aMax * (1 + EPS) + EPS && r.def <= dMax * (1 + EPS) + EPS,
      () => `${name()}: a side came to ${r2(r.att > aMax ? r.att / A0.raw : r.def / D0.raw)} times its battalions’ strength, more than every bucket full allows (${r2(r.att > aMax ? aMax / A0.raw : dMax / D0.raw)})`);
    const more = fight(scaled(att, u => ({ ...u, count: u.count * 2 })), def, where, B);
    check('more', more.p >= r.p - EPS, () => `${name()}: with twice the units the attacker’s odds fell from ${pc(r.p)} to ${pc(more.p)}`);
    if (tA < TIERS) {
      const up = fight(scaled(att, u => ({ ...u, tier: u.tier + 1 })), def, where, B);
      check('tierUp', up.p >= r.p - EPS, () => `${name()}: a tier higher, the attacker’s odds fell from ${pc(r.p)} to ${pc(up.p)}`);
    }
  }

  /* the tier ladder: one on one, equal numbers, open ground (and at sea for ships), nothing else */
  const one = (branch, tier, sections, sd = 0) => ({ units: [{ branch, tier, count: 100, sections, exp: 1, morale: 1, role: 1, ...(sd ? { sd } : {}) }] });
  /* a fully upgraded model: all six sections at gold, with the bonus the Design Bureau's upgrades give it (#815) */
  const gold = secBonus({ [SEC_CFG.cap]: B.sectionsCap }, [5, 5, 5, 5, 5, 5]), full = (branch, tier) => one(branch, tier, gold, SEC_LEVELS);
  const step0 = opt.tierStep || BALANCE.tierStep, [sLo, sHi] = step0;
  for (const branch of [...FIGHTS.land, 'ships']) {
    const where = { sea: branch === 'ships', terrain: 'lowland', forest: false };
    for (let t = 1; t < TIERS; t++) {
      const up = fight(one(branch, t + 1, 0), full(branch, t), where, B).p;
      const down = fight(full(branch, t), one(branch, t + 1, 0), where, B).p;
      check('tierFull', up > 0.5 && down < 0.5, () => `${branch}: a fully upgraded tier ${ROMAN[t - 1]} wins ${pc(up > 0.5 ? down : 1 - up)} against a fresh tier ${ROMAN[t]}`);
      const step = fight(one(branch, t + 1, 0), one(branch, t, 0), where, B).p;
      check('tierStep', step >= sLo - EPS && step <= sHi + EPS, () => `${branch}: a fresh tier ${ROMAN[t]} wins ${pc(step)} against a fresh tier ${ROMAN[t - 1]}`);
    }
  }

  /* the campaigns (#830): every typical nation against each no larger than itself */
  const K = opt.campaign || BALANCE.campaign, runs = [];
  for (const A of nations) for (const D of nations) {
    if (D.brigades > A.brigades) continue;
    const r = campaignOf(A, D, C, { hexes: K.hexes, fight }), what = `${A.name} against ${D.name}`;
    runs.push({ a: A.name, d: D.name, ...r });
    check('campaign', r.won && r.cost <= K.most + EPS, () => (r.won ? `${what}: the division lost ${r.lost} of its ${r.units} units (${pc(r.cost)}) in ${r.attacks} attacks` : `${what}: the division could not win ${K.hexes} hexes in ${r.attacks} attacks`));
  }
  const avg = runs.reduce((t, r) => t + r.cost, 0) / runs.length;
  check('campaign', avg <= K.mean + EPS, () => `the campaigns cost ${pc(avg)} on average`);

  /* two on one (#849): every pair of typical nations against each that neither is too large to attack */
  const T = opt.two || BALANCE.two, pairs2 = [];
  nations.forEach((A, i) => nations.slice(i).forEach((E, j) => { for (const D of nations) {
    const r = twoOnOne(A, E, D, C, { attacks: T.attacks, fight, seed: 849 + i * 100 + j * 10 }), what = `${A.name} and ${E.name} against ${D.name}`, most = Math.ceil(C.caps[CAP_CFG.units] * r.units - EPS);
    pairs2.push({ a: A.name, b: E.name, d: D.name, ...r });
    check('two', r.hexes <= C.caps[CAP_CFG.land] && r.lost <= most && r.left >= (1 - most / r.units) * (1 - C.caps[CAP_CFG.weak]) - EPS,
      () => `${what}: it lost ${r.hexes} hexes and ${r.lost} of its ${r.units} units, and kept ${pc(r.left)} of its strength`);
  } }));

  const checks = PROMISES.map(({ k, text: t }) => {
    const s = st[k], ok = s.bad === 0, text = k === 'tierStep' ? stepText(step0) : k === 'campaign' ? campaignText(K) : k === 'two' ? twoText(T) : t;
    const line = ok ? `${text} (${s.n.toLocaleString('en-GB')} times)` : `${text}: ${s.first}${s.bad > 1 ? ` (and ${(s.bad - 1).toLocaleString('en-GB')} more)` : ''}`;
    return { k, ok, text, line, n: s.n, bad: s.bad, first: s.first };
  });
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  return { battles: N, checks, campaigns: runs, two: pairs2, pairs: Object.fromEntries(Object.entries(pairs).map(([k, a]) => [k, r2(mean(a))])) };
}

/* the promises a set of numbers breaks, one line each, for the portal: none while a number is missing */
const LEAD = 'The balance simulation breaks a promise: ';
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
export function balanceProblems(get) {
  const { cfg, missing } = balanceCfg(get);
  if (missing.length) return [];
  return balanceRun(cfg).checks.filter(c => !c.ok)
    .map(c => `${LEAD}${c.text}. ${cap1(c.first)}${c.bad > 1 ? ` (and ${(c.bad - 1).toLocaleString('en-GB')} more)` : ''}.`);
}
/* the part of a problem that names the promise, the same whatever battle broke it: the portal refuses a save only for a
   promise the numbers kept before (another problem's line is its own key) */
export function problemKey(line) {
  const p = typeof line === 'string' && line.startsWith(LEAD) ? PROMISES.find(x => line.startsWith(LEAD + x.text + '.')) : null;
  return p ? LEAD + p.text : line;
}
