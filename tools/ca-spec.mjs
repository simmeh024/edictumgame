// The specification of Operation Citadel Ares (#787, ideas 496 and 438; docs/citadel-ares-spec.md): the part 1 rules in
// plain words, with every number filled in from where it is set, so each number is set in one place and only shown
// here. Written from:
//   - functions/ca-config.json, every balance number (its default; an admin's change shows in the portal);
//   - functions/ca-models.json, the models of tiers I to III;
//   - functions/ca-muster.js, the Muster Day formula, whose answers are the worked examples;
//   - the game's source, for today's army (brigades, readiness), which Muster Day must match.
// A number players must not see (secret) is never written, and a number with no default reads "set in the portal".
//
//   node tools/ca-spec.mjs            write the specification
//   node tools/ca-spec.mjs --check    change nothing; exit 1 if docs/citadel-ares-spec.md is not current
//
// The balance simulation (#795) reads its thresholds from here: specData() gives the same numbers the file shows.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { gameSource } from '../game/source.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { effective } from '../functions/ca-config-core.js';
import { CA_PARTS } from '../functions/ca-gate.js';
import { WORKSHOPS, ROLES } from '../functions/ca-models.js';
import { TODAY, MUSTER_SHOPS, musterCfg, musterOf, musterChecks, dayOneRatio } from '../functions/ca-muster.js';
import { EXP_BANDS } from '../functions/ca-strength.js';
import { SECTIONS, COMBAT, LEVELS, MARK_MAX, BLUEPRINTS, BLUEPRINT_SHOPS } from '../functions/ca-designs.js';
import { BALANCE, PROMISES, TYPICAL_NATIONS } from '../functions/ca-balance.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SPEC = ROOT + 'docs/citadel-ares-spec.md';
export const SIGNED = '18 December 2026';
/* the worked examples of section 1: armies of so many brigades today */
export const EXAMPLES = Object.freeze([1, 2, 10, 45, 120, 400, 1500]);
const TIER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/* what each readiness grade needs at its base (design idea 55, #802): words, no numbers */
export const GRADE_NEEDS = Object.freeze(['nothing', 'materials', 'a Drill Ground at its base', 'a Training Range at a Fort', 'a Staff HQ, and gold']);

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const r2 = v => Math.round(v * 100) / 100;
const fmt = v => (typeof v !== 'number' ? String(v) : Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-GB') : String(r2(v)));
const pc = v => `${r2(v * 100)}%`;
const plural = (n, one, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;

/* ── today's army, from the game's source (what Muster Day must match: ca-muster.js TODAY holds the same) ── */
export function todayOf(source = gameSource()) {
  const one = (re, what) => { const m = source.match(re); if (!m) throw new Error(`ca-spec: the game no longer has ${what}`); return m.slice(1).map(Number); };
  const [per] = one(/\nconst brigades=n=>Math\.max\(1,Math\.round\(armyPower\(n\)\*(\d+)\)\);/, 'brigades');
  const [pool, reserve] = one(/\nconst READY_BASE=(\d+),RESERVE_READY=(\d+)/, 'READY_BASE');
  const [rapidMinutes, minutes] = one(/\nfunction readyMs\(n\)\{const ms=\(pol\(n\)\.rapidMobilisation\?(\d+):(\d+)\)\*60000/, 'readyMs');
  return { brigadesPerArmy: per, pool, reserve, minutes, rapidMinutes };
}

/* ── the numbers ── */
/* every entry's value as this repository has it: its default, or null (set in the portal), never a secret one's */
export const valuesOf = (entries = SCHEMA.entries) => effective(entries, {});
/* how a value reads in the specification */
export function shown(e, v) {
  if (e.secret) return '*held back from players*';
  if (v === null || v === undefined) return '*set in the portal*';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (e.unit === 'grade') return `grade ${TIER[v - 1]}`;
  if (e.unit === 'band') return EXP_BANDS[v];
  const pct = e.unit === 'share' || e.unit === 'ratio', one = x => (pct ? pc(x) : fmt(x));
  /* one of something reads in the singular: 1 point, 2 points */
  const unit = pct || !e.unit ? '' : ' ' + (v === 1 && /[^s]s$/.test(e.unit) ? e.unit.slice(0, -1) : e.unit);
  return (Array.isArray(v) ? v.map(one).join(', ') : one(v)) + unit;
}

/* the numbers the balance simulation and the tests read, as the file shows them */
export function specData(entries = SCHEMA.entries) {
  const vals = valuesOf(entries), M = musterCfg(k => vals[k]);
  return {
    vals,
    muster: M.cfg,
    missing: M.missing,
    checks: musterChecks(M.cfg),
    examples: M.missing.length ? [] : EXAMPLES.map(b => musterOf(b, M.cfg)),
    tierBase: vals['battle.tier.base'],
    caps: Object.fromEntries(['forces', 'situation', 'ground', 'support'].map(k => [k, vals['battle.cap.' + k]])),
    balance: { battles: BALANCE.battles, seed: BALANCE.seed, tierStep: BALANCE.tierStep.slice(), campaign: { ...BALANCE.campaign }, two: { ...BALANCE.two }, promises: PROMISES.map(p => p.k), typical: TYPICAL_NATIONS.nations },
  };
}

/* ── the specification ── */
export function spec(entries = SCHEMA.entries, today = todayOf()) {
  const D = specData(entries), V = D.vals, C = D.muster, L = [];
  const row = c => L.push('| ' + c.join(' | ') + ' |');
  const key = k => `\`${k}\``;
  const name = (w, t = 1, i = 0) => WORKSHOPS[w].tiers[t - 1][i].name;
  if (D.missing.length) throw new Error('ca-spec: Muster Day has no value for ' + D.missing.join(', '));
  for (const k of Object.keys(TODAY)) if (today[k] !== TODAY[k]) throw new Error(`ca-spec: today's ${k} is ${today[k]} in the game but ${TODAY[k]} in functions/ca-muster.js TODAY`);
  const [ma, mt] = C.mix, ids = MUSTER_SHOPS.map(w => WORKSHOPS[w].tiers[0][0].id);
  const grade = TIER[C.grade - 1], pts = C.points[C.grade - 1], mins = C.minutes[C.grade - 1];

  L.push('# Operation Citadel Ares: the specification', '',
    'Written by `node tools/ca-spec.mjs`; do not edit by hand (#787, ideas 496 and 438). Every number here is set in one',
    'place and only shown here: the balance numbers in `functions/ca-config.json`, the models in `functions/ca-models.json`,',
    'the Muster Day formula in `functions/ca-muster.js`, and today\'s army in the game\'s own source. Run it again after a',
    'change to any of them; CI fails when this file is not current.', '',
    '**The values shown** are the defaults in this public repository. A number an admin changed in the portal (Numbers ›',
    'Citadel Ares numbers) shows there, not here. A number players must not see reads *held back from players*, and is',
    'never written here. A number with no default reads *set in the portal*: the owner types it there.', '',
    `**Signed off by the owner on ${SIGNED}:** the Muster Day formula (section 1) and the names of the tier I–III models`,
    '(section 2).', '');

  /* 1. Muster Day */
  L.push('## 1. Muster Day: today\'s army becomes units', '',
    `**Today.** A nation's army is one number, shown as brigades: the army number × ${today.brigadesPerArmy}, rounded, and at least 1. Every`,
    `attack uses the whole army. A nation holds ${today.pool} readiness points (${today.pool + today.reserve} with the Army Reserve), and one comes back every`,
    `${today.minutes} minutes (${today.rapidMinutes} with Rapid Mobilisation). A hex is defended by the whole army too.`, '',
    `**The formula.** When part 1 goes live, the server musters every nation at once: players, computer nations and quit`,
    'nations (idea 437), from the army number its last save declared, the one the referee uses today. For a nation of',
    '*B* brigades:', '',
    `1. **Units.** It gets *B* × ${fmt(C.perBrigade)} (${key('muster.perBrigade')}) tier I units, rounded up, and never fewer than one for each`,
    '   division. Strength is counted in fresh tier I units here, so its units together are at least as strong as its army',
    '   today, whatever tier I\'s base rating is in the battle formula.',
    `2. **The mix.** In every ${ma + mt} units, ${plural(ma, name('arms'))} (${WORKSHOPS.arms.name}) and ${plural(mt, name('tanks'))}`,
    `   (${WORKSHOPS.tanks.name}), ${key('muster.mix')}, rounded to the nearest unit.`,
    `3. **Divisions.** The units are dealt out between ${plural(C.divisions, 'division')} (${key('muster.divisions')}) like cards, so they differ by one`,
    '   unit at most and each holds the mix as nearly as its size allows. The first takes any unit left over and becomes',
    '   the nation\'s Guard. They stand at the nation\'s first base, which is free (#807); mustered battalions are not held',
    '   to the slot caps.',
    `4. **Readiness.** Every mustered division starts at grade ${grade} (${key('muster.grade')}): ${plural(pts, 'point')}, one back every ${plural(mins, 'minute')}`,
    `   (section 3). The Army Reserve adds ${plural(C.reserve, 'point')} to each (${key('ready.reserve')}), and Rapid Mobilisation makes the wait`,
    `   ${pc(C.rapid)} shorter (${key('ready.rapid')}).`,
    `5. **Experience and morale.** The units start ${EXP_BANDS[C.exp]} (${key('muster.exp')}, ×${fmt(C.expF[C.exp])} in ${key('strength.exp')}), at a new base's morale (×1).`,
    `6. **The Home Guard.** It is not mustered. It defends at ${pc(C.guard)} of the army by today's formula (${key('guard.share')}), worked out`,
    '   live (idea 440). A hex is defended by the stronger of the Home Guard and the best division in range, never both',
    '   added together (#829).',
    `7. **Keep or stand down.** Each nation is asked on Muster Day. Standing down disbands the mustered units and gives back`,
    `   ${pc(C.refund)} (${key('muster.refund')}) of their tier I prices; the Home Guard stays (#809).`, '');

  L.push('### Worked examples', '', 'The answers of `functions/ca-muster.js`, which the muster itself runs (#807).', '');
  row(['Brigades today', `${name('arms')}s`, `${name('tanks')}s`, 'Divisions (units each)', 'Strength, against today', 'Home Guard', 'Standing down gives back']);
  row(['---:', '---:', '---:', '---', '---:', '---:', '---']);
  for (const m of D.examples) {
    const divs = m.divisions.map((d, i) => fmt(d.count) + (i === 0 ? ' (Guard)' : '')).join(', ');
    const back = Object.entries(m.refund).map(([r, x]) => `${fmt(x)} ${r}`).join(', ') || 'nothing';
    row([fmt(m.brigades), fmt(m.mix[ids[0]]), fmt(m.mix[ids[1]]), divs, `${fmt(m.strength)}, against ${fmt(m.today)}`, fmt(m.guard), back]);
  }
  L.push('', '### Its promises', '', 'Checked by `functions/ca-muster.js`; the portal refuses numbers that break one (`musterProblems`).', '');
  for (const c of D.checks) L.push(`- ${c.ok ? '✓' : '✗'} ${c.line}.`);
  const ratio = dayOneRatio(C);
  L.push('', `**Day one's odds, the reason for ${plural(C.divisions, 'division')}.** A mustered division meets an equal nation's Home Guard at`,
    `×${fmt(ratio)} its strength${ratio === 1 ? ': as today, when a whole army met a whole army' : ratio < 1 ? ', weaker than today, when a whole army met a whole army' : ', stronger than today, when a whole army met a whole army'}. This is no`,
    'promise, only the reason: more divisions would make the first day\'s attacks harder, fewer would hold fewer points.', '');

  /* 2. The models */
  L.push('## 2. The models of tiers I–III', '',
    'Each design office builds one branch of the battle formula. Tier I has one model, the tutorial\'s; tier II has two,',
    'offensive and defensive; tier III has three, offensive, balanced and defensive (idea 216). An offensive model attacks',
    'harder and defends less well, a defensive one the other way round, and a balanced one neither; their sizes join the',
    'config with the tier gate (#816). The names are the defaults: a nation may rename its own models (#867). The id',
    'in brackets is the catalogue\'s, which a nation\'s designs are kept by.', '');
  for (const [w, o] of Object.entries(WORKSHOPS)) {
    L.push(`### ${o.name}`, '', `Branch: ${o.branch} (#${o.issue}).`, '');
    row(['Tier', ...ROLES.map(r => r[0].toUpperCase() + r.slice(1))]);
    row(['---', ...ROLES.map(() => '---')]);
    o.tiers.forEach((list, i) => row([TIER[i], ...ROLES.map(r => { const m = list.find(x => x.role === r); return m ? `${m.name} (\`${m.id}\`)` : '—'; })]));
    L.push('');
  }
  /* the design records and the tier I blueprints (#796, functions/ca-designs.js) */
  const offices = BLUEPRINT_SHOPS.map(w => 'the ' + WORKSHOPS[w].name).join(' and ');
  const prints = Object.values(BLUEPRINTS).map(r => 'the ' + WORKSHOPS[r.ws].tiers[0].find(m => m.id === r.m).name).join(' and ');
  L.push('### Designs and the tier I blueprints', '',
    `A nation's design of a model is one small record, written by the server alone (#796): its design office, tier and`,
    `model, its ${SECTIONS} section levels and its mark. The sections are ${COMBAT} combat sections and self-defence, each from 0 (as drawn)`,
    `to ${LEVELS} (gold). The mark starts at Mk 1 and rises by one with every level bought, to Mk ${MARK_MAX} with every section at gold;`,
    'units keep the mark they were built at (idea 129).', '',
    `Every nation holds, from the start, the tier I models of ${offices} as`,
    `blueprints at Mk 1: ${prints}. So units can be slotted before the Design Bureau opens,`,
    'and the tutorial becomes the first upgrade (idea 438).', '',
    `Any other model is built in five design phases, the office's own, each paid in materials and sealed by the server`,
    `with its time (#814): a whole build takes 32 minutes at tier I, 3 hours at tier II and 6 hours at tier III, on the`,
    `region's clock (${key('phase.minutes.t1')} to ${key('phase.minutes.t3')}), and costs ${key('phase.units')} units of the model,`,
    'a fifth for each phase. Every model builds side by side, and the finale (the Rollout, the Test firing) names the model.', '',
    `A model the nation holds is upgraded one section level at a time, at once, and paid (#815). Each of its ${MARK_MAX - 1} levels`,
    `costs ${pc(V['section.step'])} more than the one before it, whichever section takes it (${key('section.step')}), and the ${MARK_MAX - 1} together`,
    `${key('section.units')} units of the model, with gold bars from tier III. The five combat sections at gold add`,
    `${key('battle.sections.cap')} to the base rating, each level the same share of it. Self-defence spares a unit a share of`,
    `its losses (${key('section.losses')}) and of its weaknesses (${key('section.weak')}), and adds nothing to the rating.`, '');

  /* 3. Readiness */
  L.push('## 3. Readiness grades', '',
    'Each division has its own readiness (#802). A battle costs one point, and points come back one at a time at the speed',
    `of the grade (${key('ready.points')}, ${key('ready.minutes')}). The Army Reserve adds ${plural(C.reserve, 'point')} to every division, and Rapid`,
    `Mobilisation makes every wait ${pc(C.rapid)} shorter.`, '');
  row(['Grade', 'Points', 'One back every', 'With Rapid Mobilisation', 'What it needs']);
  row(['---', '---:', '---:', '---:', '---']);
  C.points.forEach((p, i) => row([TIER[i], fmt(p), `${fmt(C.minutes[i])} min`, `${fmt(C.minutes[i] * (1 - C.rapid))} min`, GRADE_NEEDS[i]]));
  L.push('');

  /* 4. Strength */
  const tb = V['battle.tier.base'];
  L.push('## 4. Strength and the battle', '',
    'A battalion\'s strength is its count × its model\'s base rating × its forces: experience × morale, at most',
    `${key('battle.cap.forces')} (${shown(entries['battle.cap.forces'], V['battle.cap.forces'])}). The base rating is its tier's (${key('battle.tier.base')}: ${Array.isArray(tb) ? tb.map(fmt).join(', ') : shown(entries['battle.tier.base'], tb)}), raised by its`,
    `sections at most by ${key('battle.sections.cap')} (${shown(entries['battle.sections.cap'], V['battle.sections.cap'])}). Only what the server's army ledger holds counts (#791).`,
    `Morale runs from ×${fmt(V['strength.morale'][0])} at a base with morale 0 to ×${fmt(V['strength.morale'][1])} at 100 (${key('strength.morale')}). The odds of an attack stay`,
    `between ${pc(V['battle.odds.min'])} and ${pc(V['battle.odds.max'])} (${key('battle.odds.min')}, ${key('battle.odds.max')}). The whole formula is in \`docs/ca-battle.md\`.`, '');
  row(['Experience', ...EXP_BANDS]);
  row(['---', ...EXP_BANDS.map(() => '---:')]);
  row([`Factor (${key('strength.exp')})`, ...V['strength.exp'].map(x => '×' + fmt(x))]);
  L.push('');

  /* 5. Prices */
  L.push('## 5. Prices and production', '',
    'The prices of tanks and small arms, tiers I–III, and what a batch costs in hours of a typical nation\'s income, are in',
    'the economy sheet (`docs/ca-economy.md`), written from the same config. Their keys are in section 6.', '');

  /* 6. Every number */
  L.push('## 6. Every number', '', 'Each number of the config once, by part and key, with what it is and its issue.', '');
  const byPart = {};
  for (const k of Object.keys(entries).sort()) (byPart[entries[k].part] || (byPart[entries[k].part] = [])).push(k);
  for (const p of Object.keys(CA_PARTS).filter(p => byPart[p])) {
    L.push(`### ${CA_PARTS[p]} (\`${p}\`)`, '');
    row(['Number', 'What it is', 'Value', 'Issue']);
    row(['---', '---', '---', '---:']);
    for (const k of byPart[p]) { const e = entries[k]; row([key(k), e.label.replace(/\|/g, '\\|'), shown(e, V[k]), e.issue ? `#${e.issue}` : '—']); }
    L.push('');
  }

  /* 7. The balance simulation */
  const T = TYPICAL_NATIONS;
  L.push('## 7. The balance simulation', '',
    `${BALANCE.battles.toLocaleString('en-GB')} battles between the typical nations below, fought with the battle formula, and the tier ladder of every`,
    'branch (#795, ideas 112, 320 and 463; `functions/ca-balance.js`). The same seed fights the same battles wherever it',
    `runs (seed ${BALANCE.seed}). It runs in CI with stand-in numbers (\`node tools/ca-balance.mjs --check\`), because the game's own battle`,
    'numbers are set in the portal and are not in this repository: CI catches a change to the formula that breaks a',
    'promise. The portal runs it on the game\'s own numbers whenever one is saved, and refuses a set that breaks a promise.',
    'The tools read the thresholds here from `specData().balance`. It also fights a full-cap campaign for every pair of',
    'typical nations (#830, idea 465; `functions/ca-loss-core.js`), and two nations that attack a third in one day, under the caps on what it can',
    'lose (#849, idea 451; `functions/ca-cap-core.js`); #837 adds battles between divisions and sieges.', '',
    `**The typical nations** are the economy sheet's five sizes (figures of ${T.figures}). Each has the army today's game`,
    `gives its median people at middle settings (${T.settings}),`,
    'and brings one division as Muster Day deals it (section 1), at a tier from I to X. Some battles add artillery and',
    'planes, and one in ten is fought at sea.', '');
  row(['Size', 'People', 'Brigades today']);
  row(['---', '---:', '---:']);
  for (const n of T.nations) row([`**${n.name}**`, `${fmt(n.people)}M`, fmt(n.brigades)]);
  L.push('', '**Its promises.** Each battle, and each step of the ladder, keeps every one:', '');
  PROMISES.forEach((p, i) => L.push(`${i + 1}. ${p.text.charAt(0).toUpperCase() + p.text.slice(1)}.`));
  L.push('');

  /* 8. Signed off */
  L.push('## 8. Signed off', '',
    `- [x] The Muster Day formula, section 1 (the owner, ${SIGNED}).`,
    `- [x] The names of the tier I–III models, section 2 (the owner, ${SIGNED}).`,
    '- [ ] The balance promises and the typical nations, section 7 (#795).', '');
  return L.join('\n');
}

/* ── the command ── */
export function build({ check = false, source = null } = {}) {
  const text = spec(SCHEMA.entries, todayOf(source || gameSource()));
  let was = ''; try { was = readFileSync(SPEC, 'utf8'); } catch {}
  if (!check && was !== text) writeFileSync(SPEC, text);
  return { text, current: was === text };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const check = process.argv.includes('--check'), r = build({ check });
  if (check) { if (!r.current) { console.error('docs/citadel-ares-spec.md is not current: run node tools/ca-spec.mjs'); process.exit(1); } console.log('docs/citadel-ares-spec.md is current'); }
  else console.log('docs/citadel-ares-spec.md written');
}
