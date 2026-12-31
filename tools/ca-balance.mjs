// The balance simulation (#795; functions/ca-balance.js, docs/ca-battle.md): 1,000 battles between the typical nations
// of the economy sheet, fought with the battle formula, and the promises they must keep.
//
//   node tools/ca-balance.mjs                    write functions/ca-typical.json, then fight with the stand-in numbers
//   node tools/ca-balance.mjs --check            change nothing; exit 1 if ca-typical.json is not current or a promise fails
//   node tools/ca-balance.mjs --values <file>    fight with the numbers in <file> instead: a JSON object {key: value} or a
//                                                Markdown table with rows "| battle.cap.forces | 1.5 | … |". Writes nothing.
//
// The stand-in numbers. This repository is public, so the game's own battle numbers are set in the portal and are not
// here. CI fights with STAND_IN, which keeps every promise and is not the game's set: it catches a change to the formula
// that breaks a promise. The portal runs the same simulation on the game's own numbers whenever one is saved
// (functions/ca-config.js), and refuses a set that breaks a promise. --values runs it on a private file of them.
//
// The typical nations: the economy sheet's five sizes (docs/ca-economy-figures.json), each with the army today's game
// gives its median people at middle settings: military and science at 50, the budget in equal shares, no laws and no
// drills. The army formula is read from the game's own source, so it is not written twice.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { effective } from '../functions/ca-config-core.js';
import { brigadesOf } from '../functions/ca-muster.js';
import { cfgFrom, cfgProblems } from '../functions/ca-battle.js';
import { specData } from './ca-spec.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const TYPICAL = ROOT + 'functions/ca-typical.json';
export const FIGURES = ROOT + 'docs/ca-economy-figures.json';
export const MIDDLE = Object.freeze({ mil: 50, sci: 50 });
export const SETTINGS = 'military and science at 50, the budget in equal shares, no laws and no drills';

/* the stand-in numbers for CI: they keep every promise, and are not the game's set */
export const STAND_IN = Object.freeze({
  'battle.cap.forces': 1.4, 'battle.cap.situation': 0.5, 'battle.cap.ground': 0.8, 'battle.cap.support': 0.25,
  'battle.slow.floor': 0.6, 'battle.supply': 0.2, 'battle.sections.cap': 0.25,
  'battle.tier.base': [1, 2.5, 5, 7, 9.5, 12.5, 16.5, 22, 29, 38],
  'battle.air.at': 0.75, 'battle.air.bonus': 0.08, 'battle.bomb.max': 0.12,
  'battle.counter.infantry': [0, -0.05, 0.05, 0, -0.15], 'battle.counter.tanks': [0.15, 0, 0.05, 0, -0.2],
  'battle.counter.artillery': [0.15, -0.05, 0, 0, -0.15], 'battle.counter.ships': [0, 0, 0, 0.05, -0.15],
  'battle.counter.planes': [0.05, 0.2, 0.1, 0.15, 0],
  'battle.terrain.infantry': [1, 1.05, 1.1, 1.05], 'battle.terrain.tanks': [1, 0.9, 0.6, 0.75],
  'battle.terrain.artillery': [1, 1.15, 0.9, 0.9], 'battle.terrain.planes': [1, 1, 0.95, 0.9],
});

/* today's army formula, from the game's source: armyRaw with the budget list and the laws' factor */
export function armyOf(source = gameSource()) {
  const block = (from, to) => {
    const a = source.indexOf('\n' + from), b = a < 0 ? -1 : source.indexOf(to, a + 1);
    if (b < 0) throw new Error(`ca-balance: the game no longer has ${from}`);
    return source.slice(a + 1, b + to.length);
  };
  const ctx = { Math, popNow: n => n.pop, pol: () => ({}) };
  vm.createContext(ctx);
  vm.runInContext([block('const BUDGET = [', '\n];'), block('function armyMult(n){', '\n'), block('function armyRaw(n,e){', '\n}')]
    .join('\n').replace(/^const /gm, 'var '), ctx);
  const keys = ctx.BUDGET.map(([k]) => k);
  return pop => ctx.armyRaw({ pop, budget: Object.fromEntries(keys.map(k => [k, 1])), s: { ...MIDDLE } }, { army: 1 });
}

/* the typical nations, from the economy sheet's figures: the sizes with enough nations playing */
export function typicalOf(figures = JSON.parse(readFileSync(FIGURES, 'utf8')), source = gameSource()) {
  const army = armyOf(source);
  return {
    about: 'Written by node tools/ca-balance.mjs from docs/ca-economy-figures.json and the game\'s army formula; do not edit. The balance simulation (functions/ca-balance.js) fights with these nations.',
    figures: figures.at, settings: SETTINGS,
    nations: figures.bands.filter(b => typeof b.pop === 'number' && b.pop > 0).map(b => ({ name: b.name, people: b.pop, brigades: brigadesOf(army(b.pop)) })),
  };
}
export const typicalText = t => JSON.stringify(t, null, 2) + '\n';

/* a values file: a JSON object, or the rows of a Markdown table whose first cell is a config key */
export function valuesFrom(text) {
  const t = text.trim();
  if (t.startsWith('{')) return JSON.parse(t);
  const out = {};
  for (const line of t.split(/\r?\n/)) {
    const m = line.match(/^\|\s*`?([a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)+)`?\s*\|\s*([^|]+?)\s*\|/);
    if (!m || !Object.prototype.hasOwnProperty.call(SCHEMA.entries, m[1])) continue;
    const xs = m[2].split(/[\s,;]+/).filter(Boolean).map(Number);
    if (!xs.length || xs.some(x => !Number.isFinite(x))) continue;
    out[m[1]] = SCHEMA.entries[m[1]].type === 'nums' || SCHEMA.entries[m[1]].type === 'ints' ? xs : xs[0];
  }
  return out;
}

/* every number the simulation needs: the config's defaults, with these values over them */
export const numbersWith = values => { const v = effective(SCHEMA.entries, values); return k => v[k]; };

/* the run: {typical, current, cfgProblems, missing, result} */
export async function build({ check = false, values = STAND_IN, source = gameSource(), figures } = {}) {
  const t = typicalOf(figures, source), text = typicalText(t);
  let current = true;
  try { current = readFileSync(TYPICAL, 'utf8').replace(/\r\n/g, '\n') === text; } catch { current = false; }
  if (!check && !current) { writeFileSync(TYPICAL, text); current = true; }
  /* imported here, once the file it reads is written (balanceRun is handed the nations just worked out all the same) */
  const { balanceCfg, balanceRun } = await import('../functions/ca-balance.js');
  const get = numbersWith(values), { cfg, missing } = balanceCfg(get);
  const problems = cfgProblems(cfgFrom(get).cfg);
  /* the thresholds, from the specification */
  const { battles, seed, tierStep, campaign, two } = specData().balance;
  return { typical: t, current, problems, missing, result: missing.length ? null : balanceRun(cfg, { nations: t.nations, battles, seed, tierStep, campaign, two }) };
}

export function report(r, what) {
  const L = [`The balance simulation (#795): ${what}`];
  L.push(`Typical nations (${r.typical.settings}): ` + r.typical.nations.map(n => `${n.name} ${n.people}M, ${n.brigades} brigades`).join('; '));
  if (!r.current) L.push('✗ functions/ca-typical.json is not current: run node tools/ca-balance.mjs');
  for (const p of r.problems) L.push('✗ ' + p);
  if (r.missing.length) { L.push('Not run: no value yet for ' + r.missing.join(', ')); return L.join('\n'); }
  L.push(`${r.result.battles.toLocaleString('en-GB')} battles, and the tier ladder of every branch:`);
  for (const c of r.result.checks) L.push(`${c.ok ? '✓' : '✗'} ${c.line}`);
  const names = r.typical.nations.map(n => n.name);
  L.push('', 'The attacker\'s mean odds (rows attack, columns defend):', ['', ...names].map(s => s.padEnd(12)).join(''));
  for (const a of names) L.push([a, ...names.map(d => `${Math.round((r.result.pairs[`${a}→${d}`] ?? NaN) * 100)}%`)].map(s => String(s).padEnd(12)).join(''));
  L.push('', 'A full-cap campaign against a quit nation (#830): the units the attacking division loses, and its attacks:');
  for (const c of r.result.campaigns) L.push(`${c.a.padEnd(12)} takes from ${c.d.padEnd(12)} ${c.lost} of ${c.units} units (${Math.round(c.cost * 1000) / 10}%) in ${c.attacks} attacks`);
  L.push('', 'Two nations against a third in one day (#849): what it loses, and the strength it still has:');
  for (const c of r.result.two.filter(x => x.a === x.b)) L.push(`${c.a.padEnd(12)} twice against ${c.d.padEnd(12)} ${c.hexes} hexes, ${c.lost} of ${c.units} units, ${c.bat} battered, ${Math.round(c.left * 100)}% left, after ${c.fought} battles`);
  return L.join('\n');
}
export const passed = r => r.current && !r.problems.length && !r.missing.length && r.result.checks.every(c => c.ok);

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2), at = args.indexOf('--values');
  const file = at >= 0 ? args[at + 1] : null;
  if (at >= 0 && !file) { console.error('--values needs a file'); process.exit(2); }
  const values = file ? valuesFrom(readFileSync(file, 'utf8')) : STAND_IN;
  const r = await build({ check: args.includes('--check') || !!file, values });
  console.log(report(r, file ? `the numbers in ${file} (${Object.keys(values).length} of them)` : 'the stand-in numbers (the game\'s own are set in the portal)'));
  process.exit(passed(r) ? 0 : 1);
}
