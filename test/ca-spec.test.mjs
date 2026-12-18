// The specification of Operation Citadel Ares (#787; tools/ca-spec.mjs, docs/citadel-ares-spec.md): it is current, it
// shows every number of the config exactly once and never one players must not see; the Muster Day formula
// (functions/ca-muster.js) keeps its promises for every army and matches today's army in the game and on the server; and
// the models of tiers I–III (functions/ca-models.json) are the ones the owner signed off, one per role.
// Run with: node --test test/ca-spec.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';
import { build, spec, specData, todayOf, shown, EXAMPLES, SIGNED } from '../tools/ca-spec.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import CATALOGUE from '../functions/ca-models.json' with { type: 'json' };
import { checkSchema, publicEntries, effective } from '../functions/ca-config-core.js';
import { CA_PARTS } from '../functions/ca-gate.js';
import { BRANCHES } from '../functions/ca-battle.js';
import { EXP_BANDS } from '../functions/ca-strength.js';
import * as M from '../functions/ca-muster.js';
import * as Mo from '../functions/ca-models.js';

const source = gameSource();
const E = SCHEMA.entries;
const DEF = effective(E, {});
const CFG = M.musterCfg(k => DEF[k]).cfg;
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the specification is current: written from the config, the models, the formula and the game as they are now', () => {
  const r = build({ check: true, source });
  assert.ok(r.current, 'docs/citadel-ares-spec.md is not current: run node tools/ca-spec.mjs');
  for (const h of ['## 1. Muster Day: today\'s army becomes units', '### Worked examples', '### Its promises', '## 2. The models of tiers I–III',
    '## 3. Readiness grades', '## 4. Strength and the battle', '## 5. Prices and production', '## 6. Every number', '## 7. The balance simulation', '## 8. Signed off'])
    assert.ok(r.text.includes(h), h);
  assert.match(r.text, new RegExp(`- \\[x\\] The Muster Day formula, section 1 \\(the owner, ${SIGNED}\\)`));
  assert.match(r.text, new RegExp(`- \\[x\\] The names of the tier I–III models, section 2 \\(the owner, ${SIGNED}\\)`));
  assert.doesNotMatch(r.text, /✗/, 'every promise holds with the numbers in this repository');
});

test('every number of the config shows exactly once, under its part; a secret one never shows its value', () => {
  const text = build({ check: true, source }).text, sec = text.slice(text.indexOf('## 6. Every number'), text.indexOf('## 7. Signed off'));
  for (const [k, e] of Object.entries(E)) {
    const rows = sec.split('\n').filter(l => l.startsWith(`| \`${k}\` |`));
    assert.equal(rows.length, 1, `${k} once in section 6`);
    const under = sec.slice(0, sec.indexOf(rows[0])), part = under.slice(under.lastIndexOf('\n### '));
    assert.ok(part.includes(`(\`${e.part}\`)`), `${k} under its part ${e.part}`);
    if (e.secret) assert.match(rows[0], /\*held back from players\*/, k);
    else if (!('def' in e)) assert.match(rows[0], /\*set in the portal\*/, k);
    else assert.ok(rows[0].includes(shown(e, DEF[k])), k);
  }
  /* a secret entry given a value by mistake still never shows it */
  assert.equal(shown({ secret: true, unit: 'times' }, 0.123), '*held back from players*');
  assert.equal(shown({ unit: 'points' }, 1), '1 point');
  assert.equal(shown({ unit: 'points' }, [3, 4]), '3, 4 points');
  assert.equal(shown({ unit: 'share' }, 0.5), '50%');
  assert.equal(shown({ unit: 'grade' }, 5), 'grade V');
  assert.equal(shown({ unit: 'band' }, 0), 'Green');
});

test('today’s army in the formula is the game’s and the referee’s', () => {
  assert.deepEqual(todayOf(source), { ...M.TODAY });
  const idx = read('functions/index.js');
  const [, base, reserve] = idx.match(/const READY_BASE = (\d+), RESERVE = (\d+)/);
  assert.deepEqual([+base, +reserve], [M.TODAY.pool, M.TODAY.reserve], 'functions/index.js READY_BASE and RESERVE');
  const [, rapid, mins] = idx.match(/pol\.rapidMobilisation \? (\d+) : (\d+)\) \* 60000/);
  assert.deepEqual([+rapid, +mins], [M.TODAY.rapidMinutes, M.TODAY.minutes], 'functions/index.js readiness minutes');
  assert.match(read('src/shim.js'), /army: Math\.round\(Math\.max\(0, num\(d\.apw\)\) \* 1e3\) \/ 1e3/, 'the save declares the army number the muster reads');
  assert.equal(M.brigadesOf(12.04), 120); assert.equal(M.brigadesOf(0), 1); assert.equal(M.brigadesOf(NaN), 1); assert.equal(M.brigadesOf(-3), 1);
  /* a game that changed today's numbers stops the specification until ca-muster.js follows */
  const changed = source.replace(/\nconst READY_BASE=\d+/, '\nconst READY_BASE=16');
  assert.throws(() => spec(E, todayOf(changed)), /today's pool is 16 in the game but 14 in functions\/ca-muster\.js TODAY/);
});

test('Muster Day, for every army from 1 to 3,000 brigades: never weaker, every unit in a division, divisions even, the mix kept', () => {
  const [ma, mt] = CFG.mix, ids = ['boltRifle', 'landship'];
  for (let b = 1; b <= 3000; b++) {
    const m = M.musterOf(b, CFG);
    assert.equal(m.brigades, b);
    assert.ok(m.strength >= m.today, `${b}: ${m.strength} against ${m.today}`);
    assert.equal(m.units, Math.max(CFG.divisions, b), `${b}: one unit a brigade, at least one a division`);
    assert.deepEqual(Object.keys(m.mix), ids);
    assert.equal(m.mix.boltRifle + m.mix.landship, m.units);
    assert.ok(Math.abs(m.mix.landship - m.units * mt / (ma + mt)) <= 0.5, `${b}: the mix`);
    assert.equal(m.divisions.length, CFG.divisions);
    const counts = m.divisions.map(d => d.count);
    assert.equal(counts.reduce((s, x) => s + x, 0), m.units, `${b}: every unit in a division`);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1 && counts[0] === Math.max(...counts), `${b}: even, the Guard first`);
    assert.ok(m.divisions[0].guard && m.divisions.slice(1).every(d => !d.guard));
    for (const id of ids) assert.equal(m.divisions.reduce((s, d) => s + (d.units[id] || 0), 0), m.mix[id], `${b}: ${id} dealt`);
    assert.equal(m.guard, b * CFG.guard);
  }
  assert.deepEqual(M.musterOf(120, CFG).divisions.map(d => d.units), [{ boltRifle: 40, landship: 20 }, { boltRifle: 40, landship: 20 }]);
  assert.deepEqual(M.musterOf(2, CFG).divisions.map(d => d.count), [1, 1], 'a tiny army still fills both divisions');
});

test('Muster Day: readiness at grade V, the Army Reserve and Rapid Mobilisation, Green units, and the refund at tier I prices', () => {
  const m = M.musterOf(120, CFG), both = M.musterOf(120, CFG, { reserve: true, rapid: true });
  assert.deepEqual([m.grade, m.gradeName, m.points, m.minutes, m.exp], [5, 'V', 8, 12, 0]);
  assert.deepEqual([both.points, both.minutes], [9, 9.6]);
  assert.equal(EXP_BANDS[CFG.exp], 'Green');
  const tier1 = (w, r) => E[`price.${w}.${r}`].def[0];
  const want = r => r2(m.mix.boltRifle * tier1('arms', r) + m.mix.landship * tier1('tanks', r));
  assert.deepEqual(m.refund, { iron: want('iron'), oil: want('oil'), goods: want('goods') }, 'no gold at tier I');
  assert.deepEqual(m.refund, { iron: 440, oil: 80, goods: 140 }, 'the example signed off: 120 brigades');
  assert.deepEqual(M.musterOf(120, { ...CFG, refund: 0.5 }).refund, { iron: 220, oil: 40, goods: 70 });
  assert.throws(() => M.musterOf(10, { ...CFG, grade: undefined }), /not all set/);
});
const r2 = v => Math.round(v * 100) / 100;

test('its promises hold with the numbers here, and numbers that break one are named', () => {
  assert.deepEqual(M.musterChecks(CFG).map(c => [c.k, c.ok]), M.MUSTER_CHECKS.map(k => [k, true]));
  assert.deepEqual(M.musterProblems(CFG), []);
  assert.equal(M.dayOneRatio(CFG), 1, 'a mustered division meets an equal nation’s Home Guard as a whole army met a whole army');
  const bad = (o, re, n) => { const p = M.musterProblems({ ...CFG, ...o }); assert.equal(p.length, n, JSON.stringify(o) + ': ' + p.join(' ')); if (re) assert.match(p[0], re); };
  bad({ grade: 1 }, /2 divisions at grade I hold 6 points together, against today's 14/, 3);
  bad({ divisions: 1 }, /1 division at grade V holds 8 points, against/, 2);
  bad({ expF: [0.9, 1, 1, 1, 1] }, /Strength.*\(not 2 brigades: 1\.8 against 2\)/, 1);
  bad({ perBrigade: 1.1 }, null, 0); bad({ perBrigade: 0.3 }, null, 0);
  bad({ divisions: 3, grade: 4 }, null, 0);
  assert.deepEqual(M.musterProblems({ ...CFG, points: null }), [], 'numbers not all set: nothing to check yet');
  /* a deliberately broken number shows as a failed promise in the specification */
  const broken = structuredClone(E); broken['muster.grade'].def = 1;
  assert.match(spec(broken, todayOf(source)), /- ✗ Readiness: 2 divisions at grade I hold 6 points together, against today's 14\./);
  assert.ok(read('functions/ca-config.js').includes('vals => musterProblems(musterCfg(k => vals[k]).cfg)'), 'the portal refuses them (test/ca-config-admin.test.mjs)');
});

test('the Muster Day and readiness numbers: part 1, public with defaults, each with its issue', () => {
  assert.deepEqual(checkSchema(SCHEMA, CA_PARTS), []);
  const pub = publicEntries(), issues = { muster: 807, ready: 802, guard: 829 };
  for (const k of M.MUSTER_KEYS) {
    assert.ok(E[k], k);
    assert.equal(E[k].part, 'ca1', `${k}: dark outside the Forbidden Reach while part 1's switch is off`);
    assert.ok(!E[k].secret && 'def' in E[k] && k in pub, `${k}: players see what they are mustered into`);
    const w = k.split('.')[0];
    if (issues[w]) assert.equal(E[k].issue, k === 'muster.refund' ? 809 : issues[w], k);
  }
  assert.deepEqual(specData().missing, []);
  assert.equal(specData().examples.length, EXAMPLES.length);
});

test('the models of tiers I–III: the names the owner signed off, one per role, ids unique and kept', () => {
  assert.deepEqual(Mo.modelsCheck(CATALOGUE), []);
  assert.deepEqual(Object.keys(Mo.WORKSHOPS), ['arms', 'tanks', 'artillery']);
  const names = w => Mo.WORKSHOPS[w].tiers.map(t => t.map(m => m.name));
  assert.deepEqual(names('arms'), [['Bolt-action rifle'], ['Submachine gun', 'Light machine gun'], ['Assault rifle', 'Semi-automatic rifle', 'General-purpose machine gun']]);
  assert.deepEqual(names('tanks'), [['Landship'], ['Cavalry tank', 'Infantry tank'], ['Assault gun', 'Medium tank', 'Tank destroyer']]);
  assert.deepEqual(names('artillery'), [['Field gun'], ['Light howitzer', 'Anti-tank gun'], ['Rocket artillery', 'Self-propelled howitzer', 'Anti-aircraft gun']]);
  for (const o of Object.values(Mo.WORKSHOPS)) {
    assert.ok(BRANCHES.includes(o.branch));
    assert.deepEqual(o.tiers.map(t => t.map(m => m.role)), Mo.TIER_ROLES.map(r => [...r]));
  }
  assert.equal(Object.keys(Mo.MODELS).length, 18);
  assert.deepEqual(Mo.modelOf('landship'), { id: 'landship', name: 'Landship', role: 'balanced', workshop: 'tanks', branch: 'tanks', tier: 1 });
  assert.equal(Mo.modelOf('nope'), null); assert.equal(Mo.modelOf('__proto__'), null);
  assert.deepEqual(M.MUSTER_SHOPS.map(w => Mo.modelsAt(w, 1)[0].id), ['boltRifle', 'landship'], 'Muster Day gives the tier I rifles and tanks');
  for (const w of M.MUSTER_SHOPS) assert.ok(E[`price.${w}.iron`], `${w} has prices: its workshop key is the price key`);
  /* a catalogue that breaks the rules is named, line by line */
  const twin = structuredClone(CATALOGUE); twin.workshops.tanks.tiers[0][0].id = 'boltRifle';
  assert.match(Mo.modelsCheck(twin).join(' '), /the id boltRifle is also arms's/);
  const roles = structuredClone(CATALOGUE); roles.workshops.arms.tiers[1].reverse();
  assert.match(Mo.modelsCheck(roles).join(' '), /arms: tier 2 has the roles offensive, defensive, in that order/);
  const branch = structuredClone(CATALOGUE); branch.workshops.artillery.branch = 'cannons';
  assert.match(Mo.modelsCheck(branch).join(' '), /artillery: its branch is one of/);
  /* the specification shows every model once, with its id */
  const text = build({ check: true, source }).text;
  for (const m of Object.values(Mo.MODELS)) assert.equal(text.split(`${m.name} (\`${m.id}\`)`).length, 2, m.id);
});

test('the balance simulation can read the specification’s numbers (#795)', () => {
  const D = specData();
  assert.deepEqual(Object.keys(D).sort(), ['balance', 'caps', 'checks', 'examples', 'missing', 'muster', 'tierBase', 'vals']);
  assert.deepEqual(D.examples.map(m => m.brigades), [...EXAMPLES]);
  assert.ok(D.checks.every(c => c.ok));
  assert.equal(D.tierBase, null, 'the tier ratios are set in the portal, never in this repository');
});
