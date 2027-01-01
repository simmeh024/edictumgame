// The odds of an attack before it sets out (functions/ca-odds.js; docs/ca-odds.md; #826; ideas 59, 285, 400, 433 and 476 in
// the private design document). This checks that:
//   - no enemy data the asker does not know: the op reads none of the other nation's private documents (every read is
//     listed), and two nations that look alike from outside get the same answer, whatever they hold;
//   - the range is honest: hundreds of battles against armies made at random, fought by the real rules (defendersOf,
//     fightOut), each with its chance inside the range; and with no division of its in range the best end is the battle's own;
//   - what narrows and widens it: the title, bases too far away, a classified army and one read by agents, land taken in war;
//   - the four buckets of both sides multiply out to the strengths, those to the chance, and each battalion's parts to its own;
//   - the best choice: only of those that can set out now; level, the first listed. A division without a readiness point or in
//     refit has its odds and the reason; one on its way none; one in the field goes on from there, without the surprise;
//   - what it refuses, in words; it writes nothing, in a read-only transaction; dark in a real region while ca1 is off.
// The page's side is test/ca-send.test.mjs; in a real page on the emulators, test/ca-send-e2e.mjs.
//   node --test test/ca-odds.test.mjs (in test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as O from '../functions/ca-odds.js';
import * as FT from '../functions/ca-fight.js';
import { siegeFort } from '../functions/ca-siege-core.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as R from '../functions/ca-resolver.js';
import { armyNow, armyOf, strCfg } from '../functions/ca-strength.js';
import { powerOf } from '../functions/ca-power.js';
import { titleOf } from '../functions/ca-forces.js';
import { strengthRange } from '../functions/ca-spy-core.js';
import { regionMs } from '../functions/forbidden.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { caPartsOf, caPartOf, CA_OPS } from '../functions/ca-gate.js';
import { designsOf } from '../functions/ca-designs.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const close = (a, b, m, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${m || ''} ${a} ≈ ${b}`);
const OFF = caPartsOf(null), REG = 'forbidden', NOW = 1_700_000_000_000 + 10 * 86400000, T0 = NOW - 10 * 86400000;
const VALS = { ...Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def])), ...STAND_IN };
const conf = (more = {}) => ({ v: 9, vals: { ...VALS, 'battle.dig': 0.3, 'battle.surprise': 0.2, ...more } });
/* a made-up share of a model's weaknesses that self-defence takes away, by level (section.weak, set in the portal) */
const WEAK = { 'section.weak': [0.1, 0.2, 0.3, 0.4, 0.5] };
const RIFLE = 'boltRifle', TANK = 'landship', GUN = Object.entries(MS.MARCH_CAT).find(([, m]) => m.branch === 'artillery' && m.tier === 1)[0], BR = { [RIFLE]: 'infantry', [TANK]: 'tanks', [GUN]: 'artillery' };

/* the Reach's map: B's base, a lowland hex near it (LOW) and one far beyond any range (FAR) */
const M = MS.regionMap(REG), N = M.cols * M.rows, dist = (a, b) => K.marchDist(a, b, M.cols);
const flat = c => M.land[c] && FT.groundAt(REG, c).terrain === 'lowland' && !FT.groundAt(REG, c).forest;
const all = [...Array(N).keys()].filter(c => M.land[c]), BASE = all.find(c => all.some(x => x !== c && flat(x) && dist(c, x) <= 5 && dist(c, x) > 1));
const LOW = all.find(x => flat(x) && dist(BASE, x) <= 5 && dist(BASE, x) > 1), FAR = all.find(x => flat(x) && dist(BASE, x) > 75 && dist(LOW, x) > 75), HILL = all.find(x => FT.groundAt(REG, x).terrain === 'hills');

const slot = (m, c, x = 0) => ({ m, x, pk: c, u: { 1: c }, wc: 0 });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = divs => !Object.values(divs).some(d => d.s.length) ? ledgerEmpty() : ledgerNext(ledgerEmpty(), Object.entries(Object.values(divs).flatMap(d => d.s).reduce((o, s) => ({ ...o, [s.m]: (o[s.m] || 0) + Object.values(s.u).reduce((a, b) => a + b, 0) }), {})).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const nation = (rec, army = 1) => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army });
const AD = { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(RIFLE, 30)]) };
/* the asker nA, and the other nation nB: what of it is public (title, base, army, the record), and its secrets (b) */
function world({ a = {}, b = {}, bArmy = 1, title = 'standing', bBase = BASE, aDivs = AD, aBase = LOW, bDivs = { e1: division(1, [slot(RIFLE, 100)]) }, more = {} } = {}) {
  return fakeDb({
    'nations/nA': nation({ name: 'Ardent', ...a }), 'nations/nB': nation({ name: 'Brask', ...b }, bArmy),
    'caLedger/nA': ledger(aDivs), 'caForces/nA': { div: aDivs, rs: {}, rv: 4, reg: REG, v: 1, t: 0 }, 'caForces/nA/bas/b1': { reg: REG, c: aBase, lv: 1, at: 0 },
    'caLedger/nB': ledger(bDivs), 'caForces/nB': { div: bDivs, rs: {}, rv: 7, reg: REG, v: 1, t: 0 }, 'caForces/nB/bas/b1': { reg: REG, c: bBase, lv: 1, at: 0 },
    ...(title === null ? {} : { 'caPublic/nB': { v: 1, t: 0, reg: REG, bases: [{ id: 'b1', hex: bBase, lv: 1, nm: 'Fort Secret' }], ...(title ? { title } : {}) } }), ...more,
  });
}
const ask = (db, { c = LOW, d = [['d1', 0], ['d2', 0]], cfg = conf(), now = NOW, uid = 'nA', f = 'nB' } = {}) => db.runTransaction(tx => O.oddsAnswer(tx, db, { uid, reg: REG, parts: OFF, cfg, q: O.oddsInput({ c, f, d }), now }));
/* the same database, with every document and question it reads listed */
function watched(db) {
  const seen = [], of = db.runTransaction.bind(db);
  db.runTransaction = (fn, opt) => { db.opt = opt; return of(tx => fn({ ...tx, get: x => (seen.push(x.path || 'query'), tx.get(x)), getAll: (...r) => (seen.push(...r.filter(x => x && x.path).map(x => x.path)), tx.getAll(...r)) })); };
  const coll = db.collection; db.collection = p => (seen.push('collection ' + p), coll(p));
  return seen;
}

test('asked for: a hex, a nation and up to 40 divisions, each once', () => {
  assert.deepEqual(O.oddsInput({ op: 'caOdds', c: 5, f: 'nB', d: [['d1', 0], ['d2', 1]] }), { c: 5, f: 'nB', d: [{ id: 'd1', sea: false }, { id: 'd2', sea: true }] });
  const ok = { c: 5, f: 'nB', d: [['d1', 0]] };
  for (const bad of [null, {}, { ...ok, c: -1 }, { ...ok, c: 1.5 }, { ...ok, c: '5' }, { ...ok, f: 'a/b' }, { ...ok, f: '' }, { ...ok, d: [] }, { ...ok, d: 'd1' }, { ...ok, d: [['d1']] }, { ...ok, d: [['d1', 2]] }, { ...ok, d: [['a/b', 0]] },
    { ...ok, d: [['__proto__', 0]] }, { ...ok, d: [['d1', 0], ['d1', 1]] }, { ...ok, d: Array(41).fill(0).map((_, i) => ['d' + i, 0]) }]) assert.equal(O.oddsInput(bad), null, JSON.stringify(bad));
});

test('no enemy data the asker does not know: none of its private documents is read', async () => {
  const db = world({ b: { vl: { c: ['mil'] } } }), seen = watched(db), r = await ask(db);
  assert.equal(r.ok, true);
  const theirs = seen.filter(p => /nB/.test(p));
  assert.deepEqual([...new Set(theirs)].sort(), ['caForces/nA/spy/nB', 'caPublic/nB', 'nations/nB'], 'only its public record, its public summary, and the file the asker’s own agents brought home (#853)');
  assert.ok(!seen.some(p => /caHex|caBattles|caDue|query/.test(p)) || seen.filter(p => p === 'query').length === 1, 'nor who holds a hex, nor a battle: ' + seen.join(' '));
  assert.ok(seen.includes('nationx/nA') && !seen.includes('nationx/nB'), 'a classified army: the asker’s own files, never the other’s');
  /* and the module names no way to them: its only reads that name the other nation are these three */
  assert.ok(seen.includes('caForces/nA/spy/nB') && !seen.some(p => p.startsWith('caForces/nB')), 'never a document of the other’s forces');
  const src = read('functions/ca-odds.js').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.deepEqual([...src.matchAll(/[^\n]*q\.f\b[^\n]*/g)].map(m => m[0].trim()).filter(l => /db/.test(l)).length, 3, 'three lines ask the database about it: its record, its summary, and the asker’s own file on it');
  assert.doesNotMatch(src, /holdRef|HOLD_COL|BATTLE_COL|defendersOf|caHex/);
});

test('two nations that look alike from outside get the same answer, whatever they hold', async () => {
  const worlds = [{ e1: division(1, [slot(RIFLE, 1)]) }, { e1: division(1, [slot(TANK, 200, 4)]), e2: division(2, [slot(GUN, 40)]) }, { e1: division(1, [slot(GUN, 90)], { mr: 'x1' }) }, {}];
  const out = [];
  for (const bDivs of worlds) out.push(JSON.stringify(await ask(world({ bDivs, more: { ['caHex/forbidden_' + LOW]: { reg: REG, c: LOW, u: 'nB', m: 'x1' }, 'caForces/nB/mar/x1': { reg: REG, div: 'e1', st: 'in', hd: true, h: [LOW + 1, LOW], to: LOW } } }))));
  assert.equal(new Set(out).size, 1, 'one answer for all');
  assert.doesNotMatch(out[0], /e1|e2|Secret|Brask|x1/, 'and no name of anything it holds');
  const title = await ask(world({ title: 'great' }));
  assert.notEqual(JSON.stringify(title), out[0], 'its title, which everyone sees, does count');
});

test('a base on the attacked hex counts by its public level alone; one that is not public gives nothing away; an agents’ file counts beside it', async () => {
  const cfg = conf({ 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'spy.fresh': 10 }), pub = (hex, lv) => ({ 'caPublic/nB': { v: 1, t: 0, reg: REG, title: 'standing', bases: [{ id: 'b1', hex, lv, nm: 'Fort Secret' }] } });
  const on = (o, more) => ask(world({ aBase: BASE, bBase: LOW, ...o, more }), { cfg }), bas = x => ({ 'caForces/nB/bas/b1': { reg: REG, c: LOW, at: 0, ...x } });
  const one = await on({}, pub(LOW, 1)), five = await on({}, pub(LOW, 5)), away = await on({}, pub(BASE, 5));
  assert.deepEqual([one.foe.fort, five.foe.fort, away.foe.fort], [0.1, 0.5, 0], 'the level everyone sees on the map, on this hex only');
  for (const i of [0, 1]) assert.ok(five.d.d1.p[i] < one.d.d1.p[i] && one.d.d1.p[i] < away.d.d1.p[i], `end ${i}: ${[away, one, five].map(r => r.d.d1.p[i])}`);
  /* what only its own nation knows of it: another level, a building under way, a siege, who is inside */
  const alike = [bas({ lv: 1 }), bas({ lv: 5 }), bas({ lv: 1, up: { lv: 2, due: 'x' }, bld: { wall: 3 } }), bas({ lv: 1, sg: { by: 'nC', m: 'm1', t: NOW, end: NOW + 9e5, due: 'x' } })];
  const said = await Promise.all(alike.flatMap(x => [{}, { bDivs: { e1: division(1, [slot(TANK, 300)]) } }].map(o => on(o, { ...pub(LOW, 1), ...x }).then(JSON.stringify))));
  assert.equal(new Set(said).size, 1, 'one answer for all'); assert.equal(said[0], JSON.stringify(one)); assert.doesNotMatch(said[0], /Secret|nC/);
  /* a base that stands there while its nation's summary does not name it: as if there were none */
  const hid = await on({}, { ...pub(BASE, 5), ...bas({ lv: 5 }) }), none = await on({ title: null }, bas({ lv: 5 }));
  assert.equal(JSON.stringify(hid), JSON.stringify(away)); assert.equal(none.foe.fort, 0);
  /* with a file on the nation (#853) the base still counts, at both ends, and the file still narrows the worst one */
  const file = { 'caForces/nA/spy/nB': { v: 1, t: NOW - 5000, reg: REG, w: [], f: { i: 'gx', t: NOW - 5000, dv: [1, 3], st: [30, 90], md: [RIFLE] } } };
  const both = await on({}, { ...pub(LOW, 5), ...file }), spied = await on({}, { ...pub(BASE, 5), ...file });
  assert.equal(both.foe.fort, 0.5); assert.deepEqual(both.foe.seen, { t: NOW - 5000, hi: 90 });
  assert.ok(both.d.d1.p[0] > five.d.d1.p[0] && both.d.d1.p[0] < spied.d.d1.p[0], `worst: ${[five, both, spied].map(r => r.d.d1.p[0])}`);
  assert.ok(both.d.d1.p[1] === five.d.d1.p[1] && both.d.d1.p[1] < spied.d.d1.p[1], `best: ${[five, both, spied].map(r => r.d.d1.p[1])}`);
});

/* a small seeded generator, so a failure can be made again */
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
test('the range is honest: 600 battles against armies made at random, each inside it', () => {
  const r = rnd(826), cfg = conf({ ...WEAK, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'alert.bonus': 0.25 }), C = FT.fightCfg(cfg.vals), S = strCfg(k => cfg.vals[k]).cfg, pick = l => l[Math.floor(r() * l.length)], models = [RIFLE, TANK, GUN];
  /* designs with every section and self-defence at a level drawn, so weaknesses are worked away too */
  const design = () => Object.fromEntries(models.map(m => [m, { br: BR[m], tier: pick([1, 1, 2, 3]), mk: { 1: { sb: r() * 0.3, sec: [0, 0, 0, 0, 0, Math.floor(r() * 6)] } } }]));
  const army = (n, most) => Object.fromEntries(Array(n).fill(0).map((_, i) => ['e' + i, division(i + 1, Array(1 + Math.floor(r() * 4)).fill(0).map(() => slot(pick(models), 1 + Math.floor(r() * most), r() * 4)))]));
  let inside = 0, guard = 0, dug = 0, forts = 0, held = 0, tops = new Set(), widest = 0;
  for (let i = 0; i < 600; i++) {
    const aDivs = army(1, 120), bDivs = army(Math.floor(r() * 4), pick([5, 40, 150])), des = design(), dA = design(), na = r() * 3, to = pick([LOW, HILL, FAR, pick(all)]);
    const F = { L: { head: ledger(bDivs) }, designs: designsOf(des, models), army: { div: bDivs, bm: { b1: r() * 100 } } }, title = titleOf(powerOf(F, na, cfg.vals).power, cfg.vals['power.titles']);
    const A = armyOf(ledger(aDivs), designsOf(dA, models), { div: aDivs, bm: { b1: r() * 100 } }, S), D = armyNow(F, S), units = A.divs.e0.units;
    const where = FT.groundAt(REG, to), sea = r() < 0.3, mt = r() < 0.3, out = r() < 0.3, spent = r() < 0.3, on = i % 3 === 0, lv = 1 + (i % 5), home = on ? to : BASE, fort = on ? siegeFort(cfg.vals, lv) : 0, foe = O.foeKnown({ rec: {}, na, shown: true, sum: { title, bases: [{ hex: home, lv }] }, to, cols: M.cols, C, titles: cfg.vals['power.titles'],
      /* every other battle with a file on it (#853): its divisions together are under the file's higher number */
      seen: i % 2 ? { t: NOW, hi: strengthRange(D.total, 0.45, (i * 0.618) % 1)[1] } : null });
    /* every third attacker has a Staff HQ, and two in three defenders one of some level (#808): the asker is told the most it may be */
    const top = 0.15, staff = { att: i % 3 === 1 ? 0.03 * lv : 0, def: [0, 0.03 * (1 + (i % 5)), top][i % 3] };
    const odds = O.oddsOf({ units, foe, where, sea, mountainTroops: mt, out, su: spent ? 0 : C.surprise, staff: staff.att, hq: top, C });
    /* who defends, by the real rule: at home in range of its base, or one that got there first, dug in, wherever its base is */
    const first = pick([null, ...Object.keys(bDivs)]), atk = { h: [to + 1, to], end: NOW }, moves = first ? [{ id: 'x', div: first, st: 'in', k: 'mv', h: [to + 2, to], at: [NOW - 9e5, NOW - 6e5], end: NOW - 6e5, ar: NOW - 6e5, to }] : [];
    const rec = { div: Object.fromEntries(Object.entries(bDivs).map(([k, d]) => [k, k === first ? { ...d, mr: 'x' } : d])) };
    const cands = FT.defendersOf({ D, army: rec, bases: [{ id: 'b1', c: home }], to, cols: M.cols, atk, moves, at: NOW, rest: 1, mcfg: C.march });
    const su = FT.surprised(spent ? { fb: true } : {}, { cands, there: false, at: NOW }, C);
    /* every fourth one on alert (#860), which nobody told the attacker */
    const al = i % 4 === 1 ? C.alert : 0;
    const b = FT.fightOut({ A, D, div: 'e0', cands, guard: FT.guardUnits(na, C.guard, S), where, sea, mountainTroops: mt, out, surprise: su, fort, alert: al, staff, C, roll: 1 });
    assert.equal(foe.fort, fort); if (on) { forts++; if (b.who && !b.who.hg) held++; }
    assert.ok(b.p >= odds.lo.p - 1e-9 && b.p <= odds.hi.p + 1e-9, `battle ${i}: ${b.p} in ${odds.lo.p} to ${odds.hi.p}, ${title}, ${JSON.stringify(b.who)}`);
    if (b.who && b.who.hg) { guard++; if (su === (spent ? 0 : C.surprise) && !al) assert.ok(Math.abs(b.p - odds.hi.p) < 1e-9, 'the Home Guard alone, and nothing seen: the best end itself'); }
    if (b.who && b.who.dug) dug++;
    inside++; tops.add(title); widest = Math.max(widest, odds.hi.p - odds.lo.p);
  }
  assert.equal(inside, 600); assert.ok(forts === 200 && held > 40, `${forts} on a base’s hex, ${held} of them against a division`); assert.ok(guard > 60 && dug > 60 && tops.size >= 3, `${guard} by the Home Guard, ${dug} dug in, titles ${[...tops]}`);
});

test('nor wider than it has to be: a division as strong as the title allows, dug in, is met at the worst end', () => {
  const cfg = conf(WEAK), C = FT.fightCfg(cfg.vals), S = strCfg(k => cfg.vals[k]).cfg, na = 1, G = FT.guardUnits(na, C.guard, S);
  assert.ok(Array.isArray(C.cfg.weakCut), 'self-defence counts here');
  const foe = O.foeKnown({ rec: {}, na, shown: true, sum: { title: 'regional', bases: [{ hex: BASE }] }, to: LOW, cols: M.cols, C, titles: cfg.vals['power.titles'] }), where = FT.groundAt(REG, LOW);
  for (const am of [TANK, RIFLE, GUN]) {
    const units = [{ branch: BR[am], tier: 1, count: 300, sections: 0, exp: 1, morale: 1, i: 0, m: am, mk: 1 }], odds = O.oddsOf({ units, foe, where, sea: false, mountainTroops: false, out: false, su: C.surprise, C });
    const ps = Object.values(BR).map(b => FT.fightOut({ A: { divs: { e0: { units } } }, D: { divs: { x: { units: [{ branch: b, tier: 1, count: Math.floor(1000 - foe.gs), sections: 0, exp: 1, morale: 1, sd: 5, i: 0, m: 'x', mk: 1 }] } } }, div: 'e0', cands: [{ div: 'x', dug: true, out: false, hold: false }], guard: G, where, sea: false, mountainTroops: false, C, roll: 1 }).p);
    const least = Math.min(...ps); assert.ok(least >= odds.lo.p - 1e-9 && least - odds.lo.p < 0.004, `${am}: ${least} against ${odds.lo.p}`);
  }
});

test('and at the arrival itself: with no division of its in range, the battle is fought at the best end', async () => {
  const db = world({ bBase: FAR, aDivs: { d1: division(1, [slot(TANK, 60)], { mr: 'm1' }) }, a: { wars: { nB: { t: T0, g: 'c' } } }, more: {} }), cfg = conf({ 'warn.left': [0] });
  /* asked before it sets out: the same world, its division at its base */
  const r = await ask(world({ bBase: FAR, aDivs: { d1: division(1, [slot(TANK, 60)]) } }), { cfg, d: [['d1', 0]] });
  const h = [LOW + 3, LOW + 2, LOW + 1, LOW], at = h.map((_, i) => NOW + i * 600000), end = at[3];
  db.store.set('caForces/nA/mar/m1', { reg: REG, div: 'd1', b: 'b1', h, g: 'oooe', at, end, st: 'go', k: 'at', to: LOW, fo: 'nB', pt: 1, cs: true, due: 'e1', sea: false, cv: 9, v: 1, t: NOW });
  db.store.set('caDue/e1', { reg: REG, k: 'arrive', at: end, dep: NOW, t: NOW, u: 'nA', x: 'm1', d: { h } });
  await R.resolveRun(db, REG, { now: end, by: 'test', parts: OFF, conf: cfg, dice: () => 0.999, key: generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey });
  const B = [...db.store].filter(([p]) => p.startsWith('caBattles/')).map(([, d]) => d);
  assert.equal(B.length, 1); assert.equal(B[0].hg, true); assert.equal(B[0].su, 0.2);
  close(B[0].p, r.d.d1.hi.p, 'the battle’s chance is the best end', 1e-9); assert.ok(r.d.d1.p[1] >= B[0].p && r.d.d1.p[1] - B[0].p <= 0.001);
});

test('what narrows the range: its title, less its Home Guard, and bases too far away to supply a division there', async () => {
  const by = {}; for (const t of ['', 'standing', 'regional', 'great', 'super', 'hyper']) by[t] = await ask(world({ title: t }));
  const lows = Object.values(by).map(r => r.d.d1.p[0]);
  assert.deepEqual([...lows].sort((a, b) => b - a), lows, 'the higher the title, the lower the worst end'); assert.ok(lows[0] > lows[3]);
  assert.equal(new Set(Object.values(by).map(r => r.d.d1.p[1])).size, 1, 'the best end is the Home Guard’s, whatever the title');
  assert.deepEqual(Object.values(by).map(r => [r.foe.t, r.foe.top]), [['militia', 100], ['standing', 250], ['regional', 1000], ['great', 4000], ['super', 15000], ['hyper', null]]);
  assert.equal(by.hyper.d.d1.p[0], 0.05, 'no limit is known: the lowest chance there is'); assert.equal(by.hyper.d.d1.lo.d, null);
  assert.equal((await ask(world({ title: null }))).foe.t, 'militia', 'no summary: no base yet, a Militia');
  assert.equal((await ask(world({ title: 'emperor' }))).foe.t, 'militia', 'a title nobody knows is none');
  /* the strongest division: all its title allows, less its Home Guard */
  const w = by.standing, G = FT.guardUnits(1, FT.fightCfg(VALS).guard, strCfg(k => VALS[k]).cfg);
  assert.deepEqual(w.foe.gu, G.map(u => ({ m: u.m, n: u.count }))); assert.ok(w.foe.gs > 0 && w.d.d1.lo.d.f <= (250 - w.foe.gs) * 1.4);
  const far = await ask(world({ bBase: FAR }));
  assert.equal(w.foe.near, true); assert.equal(far.foe.near, false); assert.ok(far.d.d1.p[0] > w.d.d1.p[0], 'out of supply that far from its bases');
});

test('a file its agents brought home narrows the worst end, while it counts, and says so (#853)', async () => {
  const file = (t, hi) => ({ 'caForces/nA/spy/nB': { v: 1, t, reg: REG, w: [1], f: { i: 'gx', t, dv: [1, 3], st: [30, hi], md: [RIFLE] } } }), H10 = regionMs(REG, 10 * 3600000), fresh = conf({ 'spy.fresh': 10 });
  const plain = await ask(world({ title: 'regional' }), { cfg: fresh }), get = (t, hi, cfg = fresh) => ask(world({ title: 'regional', more: file(t, hi) }), { cfg });
  const near = await get(NOW - 5000, 90);
  assert.ok(near.d.d1.p[0] > plain.d.d1.p[0] + 0.05, `${plain.d.d1.p} to ${near.d.d1.p}`); assert.equal(near.d.d1.p[1], plain.d.d1.p[1], 'the best end is the Home Guard’s still');
  assert.deepEqual(near.foe.seen, { t: NOW - 5000, hi: 90 }); assert.equal(plain.foe.seen, undefined);
  assert.deepEqual(await get(NOW - 5000, 99999).then(r => r.d), plain.d, 'a file that says less than its title changes nothing');
  assert.deepEqual(await get(NOW - H10, 90), plain, 'one too old no longer counts'); assert.deepEqual((await get(NOW - 5000, 90, conf())).d, plain.d, 'nor any while its number is not set');
  /* the highest title has no limit that everyone knows; a file gives one */
  const top = await ask(world({ title: 'hyper', more: file(NOW - 5000, 90) }), { cfg: fresh }); assert.ok(top.d.d1.lo.d && top.d.d1.p[0] > 0.05); assert.equal(top.foe.top, null);
});

test('what widens it: a classified army, unless agents read it within the week, and land taken in war', async () => {
  const cls = { vl: { c: ['eco', 'mil'] } }, open = await ask(world()), hid = await ask(world({ b: cls }));
  assert.equal(open.foe.hid, false); assert.equal(hid.foe.hid, true); assert.equal(hid.foe.gs, null); assert.deepEqual(hid.foe.gu, []);
  assert.equal(hid.d.d1.p[1], 0.95, 'its Home Guard is not known: the best there is');
  assert.equal(JSON.stringify(await ask(world({ b: cls, bArmy: 90 }))), JSON.stringify(hid), 'and its army number tells nothing');
  const file = t => ({ 'nationx/nA': { j: JSON.stringify({ ifl: { nB: { r: { mil: t } } } }) } });
  assert.equal(JSON.stringify(await ask(world({ b: cls, more: file(NOW - 86400000) }))), JSON.stringify(open), 'read a day ago: as if it were open');
  for (const t of [NOW - 8 * 86400000, NOW + 3600000, 0, 'x']) assert.equal(JSON.stringify(await ask(world({ b: cls, more: file(t) }))), JSON.stringify(hid), 'read ' + t);
  const taken = await ask(world({ b: { conq: [{ c: LOW, t: T0, d: 'nC' }] } }));
  assert.equal(taken.foe.taken, true); assert.equal(taken.d.d1.p[1], 0.95, 'a division there may be all that is left of one, and its Home Guard does not fight');
  assert.equal(taken.d.d1.p[0], open.d.d1.p[0]); assert.equal((await ask(world({ b: { conq: [{ c: LOW, t: T0, d: 'nC', n: 1 }] } }))).foe.taken, false, 'a landing’s note is no conquest');
});

test('the four buckets multiply out to the strengths, those to the chance, and each battalion’s parts to its own', async () => {
  const aDivs = { d1: division(1, [slot(TANK, 60, 1), slot(RIFLE, 25, 2.5)]) }, r = await ask(world({ aDivs, a: { policies: { mountainTroops: true } } }), { c: HILL, d: [['d1', 1]], cfg: conf({ 'warn.left': [0] }) }), x = r.d.d1;
  assert.equal(r.g.terrain, 'hills'); assert.equal(r.mt, true); assert.equal(x.sea, 0.75); assert.equal(x.su, 0.2); assert.equal(r.dig, 0.3);
  for (const e of [x.lo, x.hi]) {
    close(e.a.f * (1 + e.a.s) * (1 + e.a.u), e.a.v, 'the attack', e.a.v * 0.002);
    close(e.d.f * (1 + e.d.g) * e.d.t * (1 + e.d.s) * (1 + e.d.u), e.d.v, 'the defence', e.d.v * 0.002);
    close(e.p, Math.max(0.05, Math.min(0.95, e.a.v / (e.a.v + e.d.v))), 'the chance', 0.002);
  }
  assert.deepEqual([x.lo.a.s, x.hi.a.s], [0, 0.2], 'the surprise, only at best'); assert.deepEqual([x.lo.d.g, x.hi.d.g], [0.3, 0], 'dug in, only at worst'); assert.ok(x.hi.d.t > 1 && x.hi.d.t < 1.2, 'the hills, halved by Mountain Troops');
  assert.equal(x.u.length, 2);
  for (const u of x.u) for (const k of [0, 1]) close(u.n * u.r * u.f * u.up * u.sl * u.c[k], u.s[k], u.m, u.s[k] * 0.01);
  close(x.u.reduce((t, u) => t + u.s[1], 0), Math.max(x.lo.a.f, x.hi.a.f), 'they add up to the forces', 0.5);
  assert.ok(x.p[0] <= x.lo.p && x.p[0] > x.lo.p - 0.0011 && x.p[1] >= x.hi.p && x.p[1] < x.hi.p + 0.0011, 'each end rounded outwards');
});

test('the best choice: of those that can set out now, the best odds; level, the first listed', async () => {
  assert.equal(O.bestOf([]), ''); assert.equal(O.bestOf([{ id: 'a', why: 'ca_mar_ready', p: [0.9, 0.95] }]), '');
  assert.equal(O.bestOf([{ id: 'a', why: '', p: [0.3, 0.7] }, { id: 'b', why: '', p: [0.4, 0.8] }, { id: 'c', why: 'ca_mar_refit', p: [0.9, 0.95] }]), 'b');
  assert.equal(O.bestOf([{ id: 'a', why: '', p: [0.3, 0.95] }, { id: 'b', why: '', p: [0.305, 0.95] }]), 'a', 'level to half a percent: the one there soonest');
  const both = await ask(world()); assert.equal(both.best, 'd1'); assert.deepEqual(Object.keys(both.d), ['d1', 'd2']); assert.equal(both.rv, 4);
  /* a weaker one first in the list is not the best for it */
  assert.equal((await ask(world(), { d: [['d2', 0], ['d1', 0]] })).best, 'd1');
  const tired = await ask(world({ aDivs: { ...AD, d1: division(1, [slot(TANK, 60)], { rd: { gr: 1, p: 0, t: NOW - 60000 } }) } }));
  assert.equal(tired.best, 'd2'); assert.equal(tired.d.d1.why, 'ca_mar_ready'); assert.ok(tired.d.d1.next > NOW); assert.deepEqual(tired.d.d1.p, both.d.d1.p, 'its odds are shown all the same');
  assert.match(O.oddsWhy('ca_mar_ready'), /no readiness point/); assert.match(O.oddsWhy('ca_mar_refit'), /in refit/);
  const refit = await ask(world({ aDivs: { ...AD, d1: division(1, [{ ...slot(TANK, 60), rf: { id: 'cfA1b2C3d4E5_0', to: 2, u: { 1: 60 }, n: 0, s: NOW - 1000, ms: 3600000, p: {}, at: NOW - 1000, cv: 1, due: 'x' } }]) } }));
  assert.equal(refit.d.d1.why, 'ca_mar_refit'); assert.equal(refit.best, 'd2');
});

test('while the border patrols are on, an attack is no surprise: they see it coming (#856)', async () => {
  const on = await ask(world()), off = await ask(world(), { cfg: conf({ 'warn.left': [0] }) }), none = await ask(world(), { cfg: conf({ 'warn.left': undefined }) });
  assert.deepEqual([on.pat, off.pat, none.pat], [true, false, false]); assert.deepEqual([on.d.d1.su, off.d.d1.su, none.d.d1.su], [0, 0.2, 0.2]);
  assert.deepEqual([on.d.d1.lo.a.s, on.d.d1.hi.a.s], [0, 0]); assert.equal(on.d.d1.p[0], off.d.d1.p[0], 'the worst end as it was'); assert.ok(on.d.d1.p[1] < off.d.d1.p[1]);
});

test('where a division stands: on its way it has no odds; in the field it goes on from there, its surprise spent if it fought', async () => {
  const mar = (st, more = {}) => ({ 'caForces/nA/mar/m1': { reg: REG, div: 'd1', b: 'b1', h: [LOW + 9, LOW + 8], g: 'oo', at: [NOW - 2000, NOW - 1000], end: NOW - 1000, st, ...(st === 'in' ? { hd: true } : {}), ...more } }), aDivs = { ...AD, d1: division(1, [slot(TANK, 60)], { mr: 'm1' }) };
  for (const st of ['go', 'back']) assert.deepEqual(Object.keys((await ask(world({ aDivs, more: mar(st) }))).d), ['d2'], st);
  assert.deepEqual(Object.keys((await ask(world({ aDivs }))).d), ['d2'], 'a march nobody knows');
  const off = { cfg: conf({ 'warn.left': [0] }) }, home = await ask(world(), off), stood = await ask(world({ aDivs, more: mar('in') }), off), foughtOnce = await ask(world({ aDivs, more: mar('in', { bt: 'b9' }) }), off), before = await ask(world({ aDivs, more: mar('in', { fb: true }) }), off);
  assert.equal(stood.d.d1.su, 0.2); assert.deepEqual(stood.d.d1.p, home.d.d1.p); assert.equal(foughtOnce.d.d1.su, 0); assert.equal(before.d.d1.su, 0); assert.ok(foughtOnce.d.d1.p[1] <= home.d.d1.p[1] && foughtOnce.d.d1.hi.a.v < home.d.d1.hi.a.v);
  /* supply is counted from its base, wherever it stands */
  const far = await ask(world({ aBase: FAR })); assert.ok(far.d.d1.out > 0 && far.d.d1.sup.d > far.d.d1.sup.r); assert.equal(home.d.d1.out, 0);
  assert.deepEqual(Object.keys((await ask(world({ aDivs: { ...AD, d1: division(1, []) } }))).d), ['d2'], 'no unit, no odds'); assert.deepEqual((await ask(world(), { d: [['zz', 0]] })).d, {});
});

test('what it refuses, in words; it writes nothing; dark in a real region while Citadel Ares 1 is off', async () => {
  const no = (p, c) => assert.rejects(p, e => code(e) === c && O.ODDS_WHY[c].length > 10 && e.message === O.ODDS_WHY[c]);
  await no(ask(world(), { f: 'nA' }), 'ca_odd_bad'); await no(ask(world(), { f: 'nZ' }), 'ca_odd_gone'); await no(ask(world(), { uid: 'nQ' }), 'ca_odd_nation'); await no(ask(world(), { c: N }), 'ca_odd_bad');
  await no(ask(world(), { cfg: { v: 1, vals: { ...VALS, 'battle.supply': null } } }), 'ca_odd_cfg');
  const other = world(); other.store.get('nations/nB').reg = 'valoria'; await no(ask(other), 'ca_odd_gone');
  const db = world(), was = JSON.stringify([...db.store]); await ask(db); assert.equal(JSON.stringify([...db.store]), was, 'nothing written');
  await assert.rejects(db.runTransaction(tx => O.oddsAnswer(tx, db, { uid: 'nA', reg: 'valoria', parts: OFF, cfg: conf(), q: O.oddsInput({ c: 5, f: 'nB', d: [['d1', 0]] }), now: NOW })), e => code(e) === 'ca_off');
  assert.match(read('functions/ca-odds.js'), /runTransaction\(tx => oddsAnswer\([^\n]*\), \{ readOnly: true \}\)/);
  assert.ok(CA_OPS.ca1.includes('caOdds')); assert.equal(caPartOf('caOdds'), 'ca1'); assert.ok(O.isOddsOp('caOdds') && !O.isOddsOp('caMarch'));
  const civic = read('functions/civic.js');
  assert.match(civic, /^  if \(!CIVIC_OPS\.has\(op\).* && !isOddsOp\(op\) .*Unknown request/m); assert.match(civic, /\.\.\.\(isOddsOp\(op\) \? \[\['cod:' \+ uid, 30, 1 \/ 2\]\] : \[\]\)/); assert.match(civic, /if \(isOddsOp\(d\.op\)\) return caOddsOp\(db, req\.auth, d\);/);
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /'caMarchBack','caOdds',/);
});
