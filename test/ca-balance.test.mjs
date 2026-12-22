// The balance simulation (#795; functions/ca-balance.js, tools/ca-balance.mjs, docs/citadel-ares-spec.md section 7):
//   - with the stand-in numbers, 1,000 battles between the typical nations and the tier ladder keep every promise, and
//     the same seed fights the same battles;
//   - its thresholds are the specification's, and the specification shows them;
//   - a deliberately broken ratio makes it fail, from the module and from the command, naming the tier;
//   - a full-cap campaign against a quit nation costs what the design allows (#830), and dearer losses fail it;
//   - a formula that lets a bonus past its cap, leaves the odds unbounded or turns more units against a side fails;
//   - the portal's check: a broken promise is one problem whichever battle shows it, and nothing is checked while a
//     battle number has no value;
//   - the typical nations are the economy sheet's, with today's army formula from the game's own source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { gameSource } from '../game/source.mjs';
import * as Bl from '../functions/ca-balance.js';
import { battle, cfgFrom, cfgProblems } from '../functions/ca-battle.js';
import { CONQ_BASE } from '../functions/war-rules.js';
import { STAND_IN, build, numbersWith, typicalOf, armyOf, valuesFrom, passed, report, typicalText, TYPICAL } from '../tools/ca-balance.mjs';
import { specData, build as specBuild } from '../tools/ca-spec.mjs';

const source = gameSource();
const CFG = Bl.balanceCfg(numbersWith(STAND_IN)).cfg;
const run = (over = {}, opt = {}) => Bl.balanceRun(Bl.balanceCfg(numbersWith({ ...STAND_IN, ...over })).cfg, opt);
const bad = r => r.checks.filter(c => !c.ok).map(c => c.k);

test('with the stand-in numbers, 1,000 battles and the tier ladder keep every promise; the same seed fights the same battles', async () => {
  assert.deepEqual(cfgProblems(cfgFrom(numbersWith(STAND_IN)).cfg), [], 'the stand-in numbers keep the tier promise');
  assert.deepEqual(Bl.balanceCfg(numbersWith(STAND_IN)).missing, []);
  const r = await build({ check: true, source });
  assert.ok(r.current, 'functions/ca-typical.json is not current: run node tools/ca-balance.mjs');
  assert.ok(passed(r), report(r, 'the stand-in numbers'));
  assert.equal(r.result.battles, 1000);
  assert.deepEqual(r.result.checks.map(c => c.k), [...Bl.BALANCE_KEYS]);
  for (const c of r.result.checks) assert.ok(c.n > 0, `${c.k} was checked`);
  assert.equal(r.result.checks.find(c => c.k === 'tierStep').n, 45, 'nine steps in each of five branches');
  const names = r.typical.nations.map(n => n.name);
  assert.equal(Object.keys(r.result.pairs).length, names.length ** 2, 'every pair of typical nations fought');
  assert.deepEqual(Bl.balanceRun(CFG), Bl.balanceRun(CFG), 'the same seed, the same battles');
  assert.notDeepEqual(Bl.balanceRun(CFG, { seed: 1 }).pairs, Bl.balanceRun(CFG).pairs, 'another seed, other battles');
  /* the battle numbers have no default in this public repository: the stand-in set lives only in the tool */
  const S = JSON.parse(readFileSync(new URL('../functions/ca-config.json', import.meta.url), 'utf8')).entries;
  for (const k of Object.keys(STAND_IN)) assert.equal(S[k].def, undefined, `${k} has no default in this public repository`);
});

test('its thresholds are the specification’s, and the specification shows them', () => {
  const B = specData().balance;
  assert.deepEqual(B.tierStep, [...Bl.BALANCE.tierStep]);
  assert.equal(B.battles, Bl.BALANCE.battles);
  assert.equal(B.seed, Bl.BALANCE.seed);
  assert.deepEqual(B.campaign, { ...Bl.BALANCE.campaign });
  assert.deepEqual(B.promises, [...Bl.BALANCE_KEYS]);
  const text = specBuild({ check: true, source }).text;
  assert.match(text, /## 7\. The balance simulation/);
  assert.match(text, /1,000 battles between the typical nations/);
  assert.match(text, /seed 795/);
  assert.match(text, /wins 55% to 80% of the time/);
  Bl.PROMISES.forEach((p, i) => assert.ok(text.includes(`${i + 1}. ${p.text.charAt(0).toUpperCase() + p.text.slice(1)}.`), p.k));
  for (const n of Bl.TYPICAL_NATIONS.nations) assert.ok(text.includes(`| **${n.name}** | ${n.people}M | ${n.brigades} |`), n.name);
  assert.match(text, /- \[ \] The balance promises and the typical nations, section 7 \(#795\)\./);
  /* the tools fight with the specification's thresholds: other thresholds, other verdicts */
  assert.deepEqual(bad(Bl.balanceRun(CFG, { tierStep: [0.6, 0.8] })), ['tierStep']);
  assert.match(Bl.balanceRun(CFG, { tierStep: [0.6, 0.8] }).checks.find(c => c.k === 'tierStep').line, /wins 60% to 80% of the time.*: infantry: a fresh tier IV wins 58\.3% against a fresh tier III/);
});

test('a deliberately broken ratio makes it fail, from the module and from the command, naming the tier', () => {
  /* tier IV hardly above tier III: a fully upgraded III beats a fresh IV, and a fresh IV wins too seldom */
  let r = run({ 'battle.tier.base': [1, 2.5, 5, 5.5, 9.5, 12.5, 16.5, 22, 29, 38] });
  assert.deepEqual(bad(r), ['tierFull', 'tierStep']);
  assert.match(r.checks.find(c => c.k === 'tierFull').line, /infantry: a fully upgraded tier III wins 53\.2% against a fresh tier IV \(and 4 more\)$/);
  assert.match(r.checks.find(c => c.k === 'tierStep').line, /infantry: a fresh tier IV wins 52\.4% against a fresh tier III \(and 4 more\)$/);
  /* tier II five times tier I: the tier promise holds, the step is too steep */
  r = run({ 'battle.tier.base': [1, 5, 10, 14, 19, 25, 33, 44, 58, 76] });
  assert.deepEqual(bad(r), ['tierStep']);
  assert.match(r.checks.find(c => c.k === 'tierStep').line, /a fresh tier II wins 83\.3% against a fresh tier I/);
  /* the command exits 1 on a values file that breaks it, and 0 on one that keeps it; it writes nothing */
  const dir = mkdtempSync(join(tmpdir(), 'ca-balance-'));
  const file = join(dir, 'values.md'), good = join(dir, 'values.json');
  writeFileSync(file, ['| Number | Value | Why |', '| --- | --- | --- |', ...Object.entries({ ...STAND_IN, 'battle.tier.base': [1, 5, 10, 14, 19, 25, 33, 44, 58, 76] })
    .map(([k, v]) => `| ${k} | ${Array.isArray(v) ? v.join(', ') : v} | a reason |`)].join('\n'));
  writeFileSync(good, JSON.stringify(STAND_IN));
  const cli = f => spawnSync(process.execPath, ['tools/ca-balance.mjs', '--values', f], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const out = cli(file);
  assert.equal(out.status, 1, out.stdout + out.stderr);
  assert.match(out.stdout, /✗ a fresh model of the next tier wins 55% to 80%.*a fresh tier II wins 83\.3%/);
  assert.match(out.stdout, /the numbers in .*values\.md \(20 of them\)/);
  assert.equal(cli(good).status, 0, 'the stand-in numbers pass');
});

test('a full-cap campaign against a quit nation costs the division at most 15%, 10% on average (#830); dearer losses fail it', async () => {
  const r = Bl.balanceRun(CFG), C = r.campaigns, n = Bl.TYPICAL_NATIONS.nations.length;
  assert.equal(Bl.BALANCE.campaign.hexes, CONQ_BASE, 'the hexes of a full conquest cap (functions/war-rules.js)');
  assert.equal(C.length, n * (n + 1) / 2, 'each typical nation against each no larger than itself');
  for (const c of C) {
    assert.ok(c.won && c.attacks >= CONQ_BASE && c.attacks < 3 * CONQ_BASE, JSON.stringify(c));
    assert.ok(c.lost > 0 && c.cost <= 0.15, JSON.stringify(c));
  }
  assert.ok(C.reduce((t, c) => t + c.cost, 0) / C.length <= 0.1);
  /* it is the Home Guard's own low losses that keep it: a winner's share of an ordinary battle would cost three times that */
  let x = run({ 'loss.guard': [0.03, 0.01] });
  assert.deepEqual(bad(x), ['campaign']);
  assert.match(x.checks.find(c => c.k === 'campaign').line, /costs the attacking division at most 15% of its units, and 10% on average: Young against Young: the division lost \d+ of its 24 units \(\d+(\.\d+)?%\) in \d+ attacks \(and \d+ more\)$/);
  /* a stronger Home Guard drifts it too, and so do other thresholds */
  assert.ok(bad(run({ 'guard.share': 1 })).includes('campaign'));
  assert.deepEqual(bad(Bl.balanceRun(CFG, { campaign: { hexes: 28, mean: 0.01, most: 0.15 } })), ['campaign']);
  /* the portal refuses such a set, as one problem */
  const P = Bl.balanceProblems(numbersWith({ ...STAND_IN, 'loss.guard': [0.03, 0.01] }));
  assert.equal(P.length, 1); assert.match(P[0], /^The balance simulation breaks a promise: a full-cap campaign \(28 hexes won in open country\)/);
  /* the attacker's own numbers count: with more units than its Guard division can lose, none is lost beyond what it has */
  const tiny = Bl.campaignOf({ brigades: 2 }, { brigades: 2 }, CFG, { hexes: 28 });
  assert.ok(tiny.units >= 1 && tiny.lost < tiny.units, JSON.stringify(tiny));
});

test('a formula that lets a bonus past its cap, leaves the odds unbounded or turns more units against a side fails', () => {
  const B = CFG.battle;
  /* the situation cap ignored */
  let r = Bl.balanceRun(CFG, { battle: (a, d, w, c) => battle(a, d, w, { ...c, cap: { ...c.cap, situation: 9 } }) });
  assert.deepEqual(bad(r), ['buckets', 'whole']);
  assert.match(r.checks.find(c => c.k === 'buckets').line, /the attacker’s situation gave \+\d+(\.\d+)?% from bonuses of \+\d+(\.\d+)?%, with a cap of \+50%/);
  /* the forces cap and the slowdown floor ignored */
  r = Bl.balanceRun(CFG, { battle: (a, d, w, c) => battle(a, d, w, { ...c, cap: { ...c.cap, forces: 9 }, slowFloor: 0.01 }) });
  assert.deepEqual(bad(r), ['forces', 'floor']);
  /* the sections' cap ignored */
  r = Bl.balanceRun(CFG, { battle: (a, d, w, c) => battle(a, d, w, { ...c, sectionsCap: 9 }) });
  assert.ok(bad(r).includes('sections'));
  /* the odds not held to their limits */
  r = Bl.balanceRun(CFG, { battle: (a, d, w, c) => battle(a, d, w, { ...c, odds: [0, 1] }) });
  assert.deepEqual(bad(r), ['odds']);
  assert.match(r.checks[0].line, /outside 5%–95%/);
  /* bonuses multiplied together past what full buckets give */
  r = Bl.balanceRun(CFG, { battle: (a, d, w, c) => { const x = battle(a, d, w, c); const att = x.att * 3; return { ...x, att, p: Math.min(B.odds[1], Math.max(B.odds[0], att / (att + x.def))) }; } });
  assert.ok(bad(r).includes('whole'));
  /* more units, or a higher tier, counting against a side */
  r = Bl.balanceRun(CFG, { battle: (a, d, w, c) => { const x = battle(a, d, w, c); const n = a.units.reduce((s, u) => s + u.count * u.tier, 0); return { ...x, p: Math.max(B.odds[0], Math.min(B.odds[1], x.p - n / 1e5)) }; } });
  assert.deepEqual(bad(r).filter(k => k === 'more' || k === 'tierUp'), ['more', 'tierUp']);
});

test('the portal’s check: nothing while a number is missing; a broken promise is one problem whichever battle shows it', async () => {
  assert.deepEqual(Bl.balanceProblems(numbersWith({})), [], 'no battle numbers yet: nothing to check');
  const half = { ...STAND_IN }; delete half['battle.terrain.planes'];
  assert.deepEqual(Bl.balanceCfg(numbersWith(half)).missing, ['battle.terrain.planes']);
  assert.deepEqual(Bl.balanceProblems(numbersWith(half)), []);
  assert.deepEqual(Bl.balanceProblems(numbersWith(STAND_IN)), []);
  const a = Bl.balanceProblems(numbersWith({ ...STAND_IN, 'battle.tier.base': [1, 5, 10, 14, 19, 25, 33, 44, 58, 76] }));
  const b = Bl.balanceProblems(numbersWith({ ...STAND_IN, 'battle.tier.base': [1, 4.5, 9, 12.5, 17, 22.5, 30, 40, 53, 70] }));
  assert.equal(a.length, 1);
  assert.match(a[0], /^The balance simulation breaks a promise: a fresh model of the next tier wins 55% to 80%.*\. Infantry: a fresh tier II wins 83\.3% against a fresh tier I \(and 4 more\)\.$/);
  assert.notEqual(a[0], b[0]);
  assert.equal(Bl.problemKey(a[0]), Bl.problemKey(b[0]), 'the same promise, the same problem');
  assert.equal(Bl.problemKey('The tier promise: something'), 'The tier promise: something', 'another check’s line is its own key');
  const K = readFileSync(new URL('../functions/ca-config.js', import.meta.url), 'utf8');
  assert.match(K, /vals => balanceProblems\(k => vals\[k\]\)\]/, 'the portal runs it on every save');
  assert.match(K, /setProblems\(old\.vals\)\.map\(problemKey\)/);
  assert.match(K, /filter\(x => !had\.has\(problemKey\(x\)\)\)/);
  /* fast enough to run twice in a save */
  const t = Date.now(); Bl.balanceProblems(numbersWith(STAND_IN)); assert.ok(Date.now() - t < 2000);
});

test('the typical nations: the economy sheet’s sizes, with today’s army formula read from the game', () => {
  const figures = JSON.parse(readFileSync(new URL('../docs/ca-economy-figures.json', import.meta.url), 'utf8'));
  const t = typicalOf(figures, source);
  assert.equal(readFileSync(TYPICAL, 'utf8').replace(/\r\n/g, '\n'), typicalText(t));
  assert.deepEqual(t.nations.map(n => n.name), figures.bands.filter(b => b.pop > 0).map(b => b.name));
  assert.deepEqual(t.nations.map(n => n.people), figures.bands.filter(b => b.pop > 0).map(b => b.pop));
  /* today's formula at middle settings, by hand: √people × military × defence (a twelfth of the budget) × science */
  const hand = p => Math.max(1, Math.round(Math.sqrt(p) * (0.4 + 1.2 * 0.5) * (0.6 + 100 / 12 / 15) * (0.85 + 50 / 300) * 10));
  for (const n of t.nations) assert.equal(n.brigades, hand(n.people), n.name);
  for (let i = 1; i < t.nations.length; i++) assert.ok(t.nations[i].brigades > t.nations[i - 1].brigades, 'a larger nation, a larger army');
  /* the formula is the game's: a change there changes the nations */
  const changed = source.replace('(0.4+1.2*n.s.mil/100)', '(0.4+2.4*n.s.mil/100)');
  assert.notEqual(changed, source, 'the game still has its military factor');
  assert.ok(armyOf(changed)(16.9) > armyOf(source)(16.9));
  assert.throws(() => armyOf(source.replace('\nfunction armyRaw(n,e){', '\nfunction armyStrength(n,e){')), /no longer has function armyRaw/);
  /* a size with too few nations playing has no median people, and stays out */
  assert.equal(typicalOf({ ...figures, bands: [...figures.bands.slice(0, 2), { name: 'Rare', lo: 1, hi: 2, n: 1 }] }, source).nations.length, 2);
});

test('a values file: a JSON object, or the rows of a Markdown table whose first cell is a key of the config', () => {
  const md = ['| Number | Value | Why |', '| --- | --- | --- |', '| battle.cap.forces | 1.5 | a reason |', '| `battle.tier.base` | 1, 3, 6 | three |',
    '| battle.nothing | 2 | no such number |', '| battle.supply | a lot | not a number |', 'battle.cap.ground | 0.75 |'].join('\n');
  assert.deepEqual(valuesFrom(md), { 'battle.cap.forces': 1.5, 'battle.tier.base': [1, 3, 6] });
  assert.deepEqual(valuesFrom('{"battle.supply": 0.25}'), { 'battle.supply': 0.25 });
});
