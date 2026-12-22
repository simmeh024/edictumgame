// The six sections of a design, upgraded at once (#815; docs/ca-sections.md; functions/ca-section-core.js,
// functions/ca-section.js; the Design Bureau's game/lazy/cabureau.js). These tests check:
//   - the price: from the config, each of a model's 30 levels 12% dearer than the one before, the 30 together
//     section.units units at their price, each material rounded up, gold from tier III;
//   - the bonus: the five combat sections at gold give exactly battle.sections.cap (+30%) and no order of upgrades more;
//     self-defence adds nothing to it;
//   - the mark: one up with every level, Mk 1 to Mk 31, each kept with its levels, bonus, price and payment;
//   - self-defence: the share of the losses spared (sdRate, for the loss curve, #830) and of the weaknesses gone, in the
//     battle formula itself, carried on a unit by its mark;
//   - the tier promise with models upgraded by the op's own rules, in the balance simulation;
//   - the op, on a fake Firestore: an upgrade paid from the saved record, the mark, the ledger, the units built before it
//     as they were, every refusal, and refused while ca1 is off in a real region;
//   - the game: the page's copy of the rules current, the price, the buttons, the payment set aside first and let go or
//     given back, a phase's payment and an upgrade's never mixed, the stub's escrow hooks;
//   - the config's entries, the gate's registry and the docs.
// In a browser: test/ca-sections-e2e.mjs (npm run test:ca-sections), in the Forbidden Reach.
//   node --test test/ca-sections.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';
import * as C from '../functions/ca-section-core.js';
import * as S from '../functions/ca-section.js';
import * as P from '../functions/ca-phase-core.js';
import * as D from '../functions/ca-designs.js';
import * as Mo from '../functions/ca-models.js';
import * as B from '../functions/ca-battle.js';
import * as St from '../functions/ca-strength.js';
import * as Bl from '../functions/ca-balance.js';
import CATALOGUE from '../functions/ca-models.json' with { type: 'json' };
import { valueError } from '../functions/ca-config-core.js';
import { caPartsOf, caPartOf, CA_OPS } from '../functions/ca-gate.js';
import { ledgerEmpty, ledgerNext, ledgerCount, LEDGER_KINDS } from '../functions/ca-ledger.js';
import { STAND_IN, numbersWith } from '../tools/ca-balance.mjs';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-bureau-lazy.mjs';
import CFG from '../functions/ca-config.json' with { type: 'json' };

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const J = x => JSON.parse(JSON.stringify(x)); /* the page's objects are of its own realm */
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden';
const ENTRIES = CFG.entries;

/* stand-in numbers: the units' prices, the step and the losses as the config's defaults; the climb's units, the cap and
   the weaknesses are the portal's, so these are made up */
const defs = Object.fromEntries(Object.entries(ENTRIES).filter(([k, e]) => /^(price\.(tanks|arms)|section)\./.test(k) && e.def !== undefined).map(([k, e]) => [k, e.def]));
const STAND = { ...defs, 'section.units': [40, 20, 10], 'battle.sections.cap': 0.3, 'section.weak': [0.1, 0.2, 0.3, 0.4, 0.5] };
const FREE = { ...STAND, 'section.units': [0, 0, 0] };
const each = (ws, tier) => Object.fromEntries(C.SEC_RES.map(r => { const v = ENTRIES[C.secUnitKey(ws, r)].def; return [r, v[Math.min(tier, v.length) - 1]]; }));
const GOLD = [5, 5, 5, 5, 5, 5];

test('the price: each level 12% dearer than the one before it, the 30 together section.units units, rounded up, from the config', () => {
  assert.equal(STAND['section.step'], 0.12, 'the issue’s 12%');
  /* the shares: 12% more each, and one whole climb */
  const sh = Array.from({ length: C.SEC_ALL }, (_, i) => C.secShare(STAND, i + 1));
  for (let i = 1; i < sh.length; i++) assert.ok(Math.abs(sh[i] / sh[i - 1] - 1.12) < 1e-9, 'level ' + (i + 1));
  assert.ok(Math.abs(sh.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.equal(C.secShare(STAND, 0), null); assert.equal(C.secShare(STAND, 31), null); assert.equal(C.secShare({}, 1), null);
  assert.ok(Math.abs(C.secShare({ 'section.step': 0 }, 7) - 1 / 30) < 1e-12, 'no step: every level the same');
  for (const ws of ['tanks', 'arms']) for (const tier of [1, 2, 3, 5]) {
    const u = each(ws, tier), units = STAND['section.units'][Math.min(tier, 3) - 1], sum = {};
    let last = null;
    for (let mark = 2; mark <= 31; mark++) {
      const p = C.secPrice(STAND, ws, tier, mark);
      for (const r of C.SEC_RES) {
        const want = u[r] * units * sh[mark - 2];
        assert.equal(p[r] || 0, want > 0 ? Math.ceil(want - 1e-9) : 0, `${ws} ${tier} Mk ${mark} ${r}`);
        if (last) assert.ok((p[r] || 0) >= (last[r] || 0), 'never cheaper than the level before');
        sum[r] = (sum[r] || 0) + (p[r] || 0);
      }
      assert.equal('gold' in p, tier >= 3, `gold from tier III: ${ws} ${tier}`);
      last = p;
    }
    for (const r of C.SEC_RES) assert.ok(sum[r] >= u[r] * units - 1e-6 && sum[r] < u[r] * units + 30, `${ws} ${tier}: the climb costs ${units} units of ${r}, and the rounding`);
  }
  /* the price is the mark's, whichever section is raised */
  const a = D.blueprintOf('landship');
  assert.deepEqual(C.secNext(STAND, a, 'tanks', 1, 0).p, C.secNext(STAND, a, 'tanks', 1, 5).p);
  /* other numbers in the config, other prices; none, no price; no units, free */
  assert.ok(C.secPrice({ ...STAND, 'section.units': [80, 20, 10] }, 'tanks', 1, 20).iron > C.secPrice(STAND, 'tanks', 1, 20).iron);
  assert.ok(C.secPrice({ ...STAND, 'section.step': 0.2 }, 'tanks', 1, 31).iron > C.secPrice(STAND, 'tanks', 1, 31).iron);
  for (const k of ['section.units', 'section.step', 'price.tanks.iron']) assert.equal(C.secPrice({ ...STAND, [k]: null }, 'tanks', 1, 2), null, k);
  assert.deepEqual(C.secPrice(FREE, 'tanks', 3, 9), {});
  assert.equal(C.secPrice(STAND, 'tanks', 1, 1), null); assert.equal(C.secPrice(STAND, 'tanks', 1, 32), null, 'no mark past 31');
});

test('the bonus: +30% with all five combat sections at gold, never more in any order; self-defence adds nothing', () => {
  assert.equal(C.secBonus(STAND, [0, 0, 0, 0, 0, 0]), 0);
  assert.equal(C.secBonus(STAND, [5, 5, 5, 5, 5, 0]), 0.3);
  assert.equal(C.secBonus(STAND, GOLD), 0.3, 'self-defence adds nothing');
  assert.equal(C.secBonus(STAND, [0, 0, 0, 0, 0, 5]), 0);
  assert.equal(C.secBonus(STAND, [0, 5, 0, 0, 0, 0]), 0.06, 'a section at gold: 6%');
  assert.equal(C.secBonus(STAND, [1, 0, 0, 0, 0, 0]), 0.012);
  for (const cap of [0, 0.2, 0.25, 0.3, 1 / 3, 0.123456789]) for (let n = 0; n <= 25; n++) {
    const sec = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) sec[i % 5]++;
    const b = C.secBonus({ 'battle.sections.cap': cap }, sec);
    assert.ok(b <= cap && b >= 0, `cap ${cap}, ${n} levels: ${b}`);
    if (n === 25) assert.ok(cap - b < 1e-6);
  }
  assert.equal(C.secBonus({}, GOLD), null, 'no cap: no bonus to work out');
  for (const sec of [null, [1, 2], [6, 0, 0, 0, 0, 0], [1.5, 0, 0, 0, 0, 0]]) assert.equal(C.secBonus(STAND, sec), null);
  /* the rating a battle uses: the tier's, raised by at most the cap, whatever a record says */
  const cfg = B.cfgFrom(numbersWith({ ...STAND_IN, 'battle.sections.cap': 0.2 })).cfg;
  assert.equal(B.baseRating({ tier: 1, sections: 0.3 }, cfg), 1.2, 'a mark made under a higher cap is held to today’s');
});

test('the mark: one up with every level bought, Mk 1 to Mk 31, whatever the order; each mark kept', () => {
  assert.deepEqual([C.SEC_COMBAT, C.SEC_DEFENCE, C.SEC_LEVELS, C.SEC_ALL + 1], [D.COMBAT, D.SELF_DEFENCE, D.LEVELS, D.MARK_MAX], 'the designs’ own numbers');
  for (const order of [i => Math.floor(i / 5), i => i % 6, i => 5 - Math.floor(i / 5)]) {
    let rec = { ...D.blueprintOf('landship') };
    for (let i = 0; i < 30; i++) {
      const s = order(i), n = C.secNext(STAND, rec, 'tanks', 1, s);
      assert.equal(n.mark, rec.mark + 1); assert.equal(n.lv, rec.sec[s] + 1);
      const prev = J(rec);
      const next = D.designNext(rec, s, { sb: n.sb, at: 1000 + i, p: n.p, pay: 'cuLevel00' + String(i).padStart(3, '0'), cv: 3 });
      assert.deepEqual(J(rec), prev, 'the record handed in is not changed');
      assert.deepEqual(D.designCheck(next), [], 'Mk ' + next.mark);
      assert.equal(next.mark, D.markOf(next.sec));
      assert.deepEqual(next.mk[prev.mark], prev.mk[prev.mark], 'an older mark is kept as it was');
      rec = next;
    }
    assert.equal(rec.mark, 31); assert.deepEqual(rec.sec, GOLD); assert.equal(rec.mk[31].sb, 0.3);
    assert.equal(Object.keys(rec.mk).length, 31);
    for (let i = 0; i < 6; i++) { assert.equal(C.secWhy(rec, i), 'ca_section_top'); assert.equal(C.secNext(STAND, rec, 'tanks', 1, i), null); }
    assert.throws(() => D.designNext(rec, 0, { sb: 0.3 }), e => code(e) === 'ca_section_top');
    assert.equal(C.secPays({ landship: rec, boltRifle: D.blueprintOf('boltRifle') }).length, 30, 'every payment it took');
  }
  /* what a mark keeps is checked */
  const rec = D.designNext(D.blueprintOf('landship'), 0, { sb: 0.012, at: 5, p: { iron: 3 }, pay: 'cuLevel00001', cv: 0 });
  assert.deepEqual(rec.mk[2], { sb: 0.012, sec: [1, 0, 0, 0, 0, 0], at: 5, p: { iron: 3 }, pay: 'cuLevel00001', cv: 0 });
  for (const [k, v] of [['at', 0], ['at', '5'], ['p', { iron: 1.5 }], ['p', { iron: 0 }], ['p', 3], ['pay', 'x'], ['pay', 7], ['cv', -1], ['junk', 1]])
    assert.ok(D.designCheck({ ...rec, mk: { ...rec.mk, 2: { ...rec.mk[2], [k]: v } } }).length, `${k}: ${JSON.stringify(v)}`);
  assert.deepEqual(J(D.designNext(D.blueprintOf('landship'), 0, { sb: 0 }).mk[2]), { sb: 0, sec: [1, 0, 0, 0, 0, 0] }, 'and none of it is needed');
  /* the mark units are built at now */
  const mine = D.designsOf({ landship: rec });
  assert.equal(D.markNow(mine, 'landship'), 2); assert.equal(D.markNow(mine, 'boltRifle'), 1);
  for (const m of ['mediumTank', '__proto__', 'toString', '', null]) assert.equal(D.markNow(mine, m), 0, String(m));
  assert.equal(D.markNow({ landship: { ...rec, mark: 9 } }, 'landship'), 0, 'never a mark its levels do not make');
});

test('self-defence: the share of the losses it spares, for the loss curve; nothing at level 0 or while unset', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(lv => C.sdLosses(STAND, lv)), [0, 0.05, 0.1, 0.15, 0.2, 0.25]);
  assert.deepEqual([0, 1, 5].map(lv => C.sdWeak(STAND, lv)), [0, 0.1, 0.5]);
  assert.equal(C.sdRate(STAND, 0.4, 0), 0.4);
  assert.equal(C.sdRate(STAND, 0.4, undefined), 0.4, 'a unit with no level');
  assert.ok(Math.abs(C.sdRate(STAND, 0.4, 5) - 0.3) < 1e-12);
  assert.equal(C.sdRate({}, 0.4, 5), 0.4, 'unset: nothing');
  for (const x of [0, -1, NaN, undefined, '1']) assert.equal(C.sdRate(STAND, x, 3), 0, String(x));
  for (const lv of [6, -1, 1.5, '3', null]) assert.equal(C.sdLosses(STAND, lv), 0, String(lv));
  let last = 1;
  for (let lv = 0; lv <= 5; lv++) { const r = C.sdRate(STAND, 0.3, lv); assert.ok(r <= last && r > 0, 'a level never costs more units'); last = r; }
});

test('self-defence in the battle formula: weaknesses shrink with its level, strengths and the rating stay', () => {
  const get = over => numbersWith({ ...STAND_IN, 'section.weak': STAND['section.weak'], ...over });
  const cfg = B.cfgFrom(get()).cfg, bare = B.cfgFrom(numbersWith(STAND_IN));
  assert.deepEqual(bare.missing, [], 'the formula runs while it is unset'); assert.equal(bare.cfg.weakCut, undefined);
  assert.ok(!B.CFG_KEYS.includes(B.WEAK_KEY)); assert.equal(B.WEAK_KEY, C.SEC_CFG.weak, 'one key');
  const row = STAND_IN['battle.counter.tanks'], planes = B.BRANCHES.indexOf('planes'), foot = B.BRANCHES.indexOf('infantry');
  assert.ok(row[planes] < 0 && row[foot] > 0, 'the stand-in tanks fear planes and beat foot');
  const side = (branch, more = {}) => ({ units: [{ branch, tier: 2, count: 100, sections: 0, exp: 1, morale: 1, role: 1, ...more }] });
  const where = { terrain: 'lowland' }, c = (foe, more, k = cfg) => B.battle(side('tanks', more), side(foe), where, k).sides.att.units[0];
  for (let lv = 0; lv <= 5; lv++) {
    const u = c('planes', { sd: lv });
    assert.ok(Math.abs(u.c - (1 + row[planes] * (1 - C.sdWeak(STAND, lv)))) < 1e-12, 'level ' + lv);
    assert.equal(u.r, c('planes').r, 'never the rating');
    assert.equal(c('infantry', { sd: lv }).c, 1 + row[foot], 'a strength is not touched');
  }
  assert.equal(c('planes', { sd: 5 }, bare.cfg).c, 1 + row[planes], 'unset: nothing');
  for (const sd of [6, -1, 2.5, '3', null]) assert.equal(c('planes', { sd }).c, 1 + row[planes], String(sd));
  assert.ok(B.battle(side('tanks', { sd: 5 }), side('planes'), where, cfg).p > B.battle(side('tanks'), side('planes'), where, cfg).p);
});

test('a unit carries its own mark’s bonus and self-defence into a battle; one built before the upgrade keeps its own', () => {
  const cfg = St.strCfg(k => ({ ...STAND_IN, 'strength.exp': [1, 1.05, 1.1, 1.2, 1.3], 'strength.morale': [0.85, 1.1] })[k]).cfg;
  let rec = D.blueprintOf('landship');
  for (const i of [1, 5, 5]) { const n = C.secNext(STAND, rec, 'tanks', 1, i); rec = D.designNext(rec, i, { sb: n.sb }); }
  const built = c => [1, 4].map(mk => ({ k: 'build', m: 'landship', mk, c }));
  const head = ledgerNext(ledgerEmpty(), built(10), { now: 1, o: 'test' }).head;
  const A = St.armyOf(head, D.designsOf({ landship: rec }), { div: { d1: { b: 'b1', s: [{ m: 'landship', x: 0, u: { 1: 10, 4: 10 } }] } } }, cfg);
  assert.deepEqual(A.divs.d1.units.map(u => [u.mk, u.sections, u.sd]), [[1, 0, undefined], [4, 0.012, 2]]);
  assert.ok(!('sd' in A.divs.d1.units[0]), 'no level, no field');
  /* a record with a level it cannot have is held to gold */
  const odd = { landship: { ...J(rec), mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 99] }, 4: { sb: 0 } } } };
  assert.deepEqual(St.armyOf(head, odd, { div: { d1: { b: 'b1', s: [{ m: 'landship', x: 0, u: { 1: 10, 4: 10 } }] } } }, cfg).divs.d1.units.map(u => u.sd), [5, undefined]);
});

test('the tier promise holds in the balance simulation with models upgraded by these rules', () => {
  const values = { ...STAND_IN, 'section.weak': [0.15, 0.25, 0.35, 0.5, 0.7], 'section.losses': STAND['section.losses'] };
  const cfg = Bl.balanceCfg(numbersWith(values)).cfg, asked = [];
  const r = Bl.balanceRun(cfg, { battle: (a, d, w, k) => { if (a.units[0] && a.units[0].count === 100) asked.push(a.units[0], d.units[0]); return B.battle(a, d, w, k); } });
  for (const c of r.checks) assert.ok(c.ok, c.line);
  assert.equal(r.checks.find(c => c.k === 'tierFull').n, 45);
  assert.ok(asked.some(u => u.sd === 5 && u.sections === STAND_IN['battle.sections.cap']), 'gold in all six sections: the cap, and self-defence at gold');
  assert.deepEqual(Bl.balanceProblems(numbersWith(values)), []);
  /* tier by tier: a design taken to Mk 31 by secNext against a fresh design of the next tier, attacking and defending */
  const vals = { ...STAND, ...values };
  let rec = D.blueprintOf('landship');
  while (rec.mark < 31) { const i = rec.sec.findIndex(x => x < 5), n = C.secNext(vals, rec, 'tanks', 1, i); rec = D.designNext(rec, i, { sb: n.sb }); }
  const full = t => ({ units: [{ branch: 'tanks', tier: t, count: 50, sections: rec.mk[31].sb, sd: rec.sec[5], exp: 1, morale: 1, role: 1 }] });
  const fresh = t => ({ units: [{ branch: 'tanks', tier: t, count: 50, sections: 0, exp: 1, morale: 1, role: 1 }] });
  for (let t = 1; t < 10; t++) {
    assert.ok(B.battle(full(t), fresh(t + 1), {}, cfg.battle).p < 0.5, 'tier ' + t + ' attacking');
    assert.ok(B.battle(fresh(t + 1), full(t), {}, cfg.battle).p > 0.5, 'tier ' + t + ' defending');
    assert.ok(B.battle(full(t), fresh(t), {}, cfg.battle).p > 0.5, 'and better than its own fresh model');
  }
  /* a ladder too shallow for the cap is still caught, now with real upgrades */
  const bad = Bl.balanceRun(Bl.balanceCfg(numbersWith({ ...values, 'battle.tier.base': [1, 1.2, 5, 7, 9.5, 12.5, 16.5, 22, 29, 38] })).cfg);
  assert.ok(!bad.checks.find(c => c.k === 'tierFull').ok);
});

/* ── the op, on a fake Firestore: documents by path, one query (a nation's designs), transactions whose reads come before
   their writes (as test/ca-phases.test.mjs's) ── */
function fakeDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  const snap = path => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path), data: () => (store.has(path) ? structuredClone(store.get(path)) : undefined), get: k => (store.has(path) ? store.get(path)[k] : undefined) });
  const ref = path => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c) });
  const coll = cp => {
    let n = Infinity;
    const api = { doc: id => ref(cp + '/' + id), limit: x => (n = x, api),
      _run: () => { const docs = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).sort().slice(0, n).map(snap); return { empty: !docs.length, size: docs.length, docs, forEach: f => docs.forEach(f) }; } };
    return api;
  };
  return {
    store, doc: ref, collection: coll,
    async runTransaction(fn) {
      const w = [];
      const early = () => { if (w.length) throw new Error('a read after a write'); };
      const tx = {
        get: async x => { early(); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { early(); return rs.filter(r => r && r.path).map(r => snap(r.path)); },
        set: (r, d) => { w.push([r.path, d]); }, create: (r, d) => { w.push([r.path, d]); }, delete: r => { w.push([r.path]); },
      };
      const out = await fn(tx);
      for (const [p, d] of w) if (d) store.set(p, structuredClone(d)); else store.delete(p);
      return out;
    },
  };
}
const nation = (reg, cde) => ({ reg, j: JSON.stringify({ name: 'Ownerland', ...(cde ? { cde } : {}) }) });
const pay = (db, id, r, uid = 'nA') => { const d = db.store.get('nations/' + uid); db.store.set('nations/' + uid, { ...d, j: JSON.stringify({ ...JSON.parse(d.j), cde: { id, r, t: 1 } }) }); };
const up = (db, { uid = 'nA', m = 'landship', i = 0, mk = 2, p = '', reg = REG, parts = OFF, vals = STAND, now = 5000 } = {}) =>
  db.runTransaction(tx => S.sectionUp(tx, db, { uid, reg, parts, cfg: { v: 3, vals }, q: { m, i, mk, pay: p }, now }));
const design = (db, m = 'landship', uid = 'nA') => db.store.get(`caForces/${uid}/des/${m}`);
const head = (db, uid = 'nA') => db.store.get('caLedger/' + uid);
const refused = (p, c) => assert.rejects(p, e => code(e) === c || assert.fail(`${c} expected, ${code(e)}: ${e && e.message}`));
const P2 = C.secPrice(STAND, 'tanks', 1, 2), P3 = C.secPrice(STAND, 'tanks', 1, 3);

test('an upgrade, at once: the blueprint becomes the nation’s design, Mk 2, paid, sealed; the next costs more', async () => {
  const db = fakeDb({ 'nations/nA': nation(REG, { id: 'cuUpgrade001', r: P2, t: 1 }) });
  const a = await up(db, { i: 1, p: 'cuUpgrade001' });
  assert.deepEqual({ ...a, design: undefined }, { ok: true, m: 'landship', i: 1, lv: 1, mark: 2, sb: 0.012, price: P2, design: undefined });
  const R = design(db);
  assert.deepEqual([R.m, R.mark, R.sec, R.reg, R.t], ['landship', 2, [0, 1, 0, 0, 0, 0], REG, 5000]);
  assert.deepEqual(R.mk, { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] }, 2: { sb: 0.012, sec: [0, 1, 0, 0, 0, 0], at: 5000, p: P2, pay: 'cuUpgrade001', cv: 3 } });
  assert.deepEqual({ v: undefined, t: undefined, reg: undefined, ...a.design }, { ...R, v: undefined, t: undefined, reg: undefined }, 'the answer is the record');
  assert.equal(head(db).n, 1, 'one entry in the army ledger');
  const entry = [...db.store.entries()].filter(([k]) => k.startsWith('caLedger/nA/')).map(([, d]) => JSON.stringify(d)).join();
  assert.match(entry, /upgrade/); assert.match(entry, /s1/); assert.match(entry, /caSection/);
  assert.equal([...db.store.keys()].filter(k => k.startsWith('caDue/')).length, 0, 'instant: nothing left for the resolver');
  /* self-defence next: Mk 3, dearer, the bonus as it was */
  pay(db, 'cuUpgrade002', P3);
  const b = await up(db, { i: 5, mk: 3, p: 'cuUpgrade002', now: 6000 });
  assert.deepEqual([b.lv, b.mark, b.sb, b.price], [1, 3, 0.012, P3]);
  assert.ok(Object.keys(P3).every(r => P3[r] >= P2[r]) && Object.keys(P3).some(r => P3[r] > P2[r]));
  assert.equal(head(db).n, 2);
  /* in a real region once ca1 is on */
  const real = fakeDb({ 'nations/nM': nation('meridian', { id: 'cuUpgrade001', r: P2, t: 1 }) });
  assert.equal((await up(real, { uid: 'nM', reg: 'meridian', parts: ON, p: 'cuUpgrade001' })).mark, 2);
  /* a tier III model takes gold bars */
  const des = { ws: 'tanks', br: 'tanks', tier: 3, m: 'mediumTank', sec: [0, 0, 0, 0, 0, 0], mark: 1, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] } }, nm: 'Badger', v: 1, t: 1, reg: REG };
  const g = C.secPrice(STAND, 'tanks', 3, 2), t3 = fakeDb({ 'nations/nA': nation(REG, { id: 'cuUpgrade001', r: { ...g, gold: 0 }, t: 1 }), 'caForces/nA/des/mediumTank': des });
  assert.ok(g.gold >= 1);
  await refused(up(t3, { m: 'mediumTank', p: 'cuUpgrade001' }), 'ca_sec_unpaid');
  pay(t3, 'cuUpgrade001', g);
  assert.equal((await up(t3, { m: 'mediumTank', p: 'cuUpgrade001' })).design.nm, 'Badger', 'its name kept');
});

test('only units built after the upgrade carry the new mark', async () => {
  const h0 = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 12 }], { now: 1, o: 'test' }).head;
  const db = fakeDb({ 'nations/nA': nation(REG, { id: 'cuUpgrade001', r: P2, t: 1 }), 'caLedger/nA': h0 });
  await up(db, { p: 'cuUpgrade001' });
  assert.equal(ledgerCount(head(db), 'landship', 1), 12, 'the units it had are still Mk 1');
  assert.equal(ledgerCount(head(db), 'landship', 2), 0, 'an upgrade builds nothing');
  assert.equal(D.markNow(D.designsOf({ landship: design(db) }), 'landship'), 2, 'the next ones are Mk 2');
  /* the Reach's tester tool builds at today's mark; Muster Day's units are Mk 1, as drawn */
  assert.match(read('functions/forbidden-tools.js'), /mk: markNow\(designs, m\) \|\| 1/);
});

test('refused: not held, gold, stale, unpaid, short, spent, no nation, the numbers unset; nothing written', async () => {
  const db = fakeDb({ 'nations/nA': nation(REG, { id: 'cuUpgrade001', r: P2, t: 1 }) });
  const p = 'cuUpgrade001';
  await refused(up(db, { m: 'cavalryTank', p }), 'ca_sec_none');
  await refused(up(db, { m: 'fieldGun', p }), 'ca_sec_bad');
  await refused(up(db, {}), 'ca_sec_unpaid');
  await refused(up(db, { p: 'cuSomethingE' }), 'ca_sec_unpaid');
  await refused(up(db, { p, vals: { ...STAND, 'section.units': [90, 20, 10] } }), 'ca_sec_unpaid');
  const short = await up(db, {}).catch(e => e);
  assert.deepEqual(short.details.price, P2, 'with the price');
  await refused(up(db, { p, vals: { ...STAND, 'section.units': null } }), 'ca_sec_unset');
  await refused(up(db, { p, vals: { ...STAND, 'battle.sections.cap': null } }), 'ca_sec_unset');
  await refused(up(db, { p, mk: 3 }), 'ca_sec_stale');
  await refused(up(db, { p, uid: 'nX' }), 'ca_sec_nation');
  await refused(up(db, { p, reg: 'meridian', parts: ON }), 'ca_sec_nation');
  assert.equal(db.store.size, 1, 'nothing written');
  /* twice: the second finds its payment spent, or the mark newer; never two levels */
  await up(db, { p });
  await refused(up(db, { p }), 'ca_sec_spent');
  await refused(up(db, { p, i: 3, mk: 3 }), 'ca_sec_spent');
  pay(db, 'cuUpgrade002', P3);
  const stale = await up(db, { p: 'cuUpgrade002' }).catch(e => e);
  assert.equal(code(stale), 'ca_sec_stale'); assert.equal(stale.details.mark, 2, 'with the mark it has');
  assert.equal(design(db).mark, 2);
  /* and a payment another model's mark took */
  pay(db, p, P2);
  await refused(up(db, { m: 'boltRifle', p }), 'ca_sec_spent');
  /* gold */
  const top = { ...D.blueprintOf('landship'), sec: [5, 0, 0, 0, 0, 0], mark: 6, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] }, 6: { sb: 0.06, sec: [5, 0, 0, 0, 0, 0] } } };
  const gold = fakeDb({ 'nations/nA': nation(REG), 'caForces/nA/des/landship': top });
  await refused(up(gold, { mk: 7, vals: FREE }), 'ca_section_top');
  assert.equal((await up(gold, { i: 1, mk: 7, vals: FREE })).mark, 7, 'free: no payment asked');
  assert.ok(!('pay' in design(gold).mk[7]) && !Object.keys(design(gold).mk[7].p).length);
});

test('the request’s shape; the op is ca1’s, refused in a real region while it is off, and goes through the callable', async () => {
  assert.deepEqual(C.secInput({ m: 'landship', i: 0, mk: 2, pay: 'cuUpgrade001', junk: 1 }), { m: 'landship', i: 0, mk: 2, pay: 'cuUpgrade001' });
  assert.equal(C.secInput({ m: 'landship', i: 5, mk: 31 }).pay, '');
  for (const d of [null, {}, { m: 'landship', i: 6, mk: 2 }, { m: 'landship', i: -1, mk: 2 }, { m: 'landship', i: '0', mk: 2 }, { m: 'landship', i: 0, mk: 1 }, { m: 'landship', i: 0, mk: 32 },
    { m: 'landship', i: 0 }, { m: 'a/b', i: 0, mk: 2 }, { m: 'landship', i: 0, mk: 2, pay: 'cdPhase00001' }, { m: 'landship', i: 0, mk: 2, pay: 7 }]) assert.equal(C.secInput(d), null, JSON.stringify(d));
  assert.ok(!P.PH_PAY.test('cuUpgrade001') && !C.SEC_PAY.test('cdPhase00001'), 'a phase never takes an upgrade’s payment, nor the other way');
  const none = { doc() { throw new Error('read'); }, collection() { throw new Error('read'); }, runTransaction() { throw new Error('read'); } };
  await refused(S.caSectionOp(none, { uid: 'nA' }, { op: 'caSection', m: 'fieldGun', i: 0, mk: 2 }), 'ca_sec_bad');
  await refused(S.caSectionOp(none, { uid: 'nA' }, { op: 'caSection', m: 'landship', i: 9, mk: 2 }), 'ca_sec_bad');
  await assert.rejects(S.caSectionOp(none, null, { op: 'caSection', m: 'landship', i: 0, mk: 2 }), e => e.code === 'unauthenticated');
  /* the gate: the registry the callable reads, the op's own check before it reads the numbers, and the writes' */
  assert.equal(caPartOf(S.SEC_OP), 'ca1'); assert.ok(CA_OPS.ca1.includes('caSection'));
  for (const reg of ['meridian', 'aurora', 'pangea']) {
    const db = fakeDb({ 'nations/nM': nation(reg, { id: 'cuUpgrade001', r: P2, t: 1 }) });
    await refused(up(db, { uid: 'nM', reg, parts: OFF, p: 'cuUpgrade001' }), 'ca_off');
    assert.equal(db.store.size, 1, reg + ': nothing written');
  }
  assert.match(read('functions/ca-section.js'), /forcesGate\(reg, parts\);\n  const cfg = await caCfgLoad\(\);/);
  const civic = read('functions/civic.js');
  assert.match(civic, /&& !isSectionOp\(op\) &&/);
  assert.match(civic, /isSectionOp\(d\.op\)\) return caSectionOp\(db, req\.auth, d\)/);
  assert.match(civic, /isSectionOp\(op\) \? \[\['cse:' \+ uid, 30, 1 \/ 3\]\]/, 'rate-limited');
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /'caPhaseFin','caSection'[,\]]/, 'the game’s copy of the registry');
  assert.ok(S.isSectionOp('caSection') && !S.isSectionOp('caPhase'));
  /* the ledger takes its entry */
  const L = ledgerNext(ledgerEmpty(), [C.secEntry('landship', 5, 3)], { now: 1, o: 'caSection' });
  assert.equal(L.head.n, 1); assert.ok('upgrade' in LEDGER_KINDS);
  assert.deepEqual(C.secEntry('landship', 5, 3), { k: 'upgrade', x: 's5', v: 3, m: 'landship' });
});

test('the config: the price’s size, the cap and the weaknesses are the portal’s; the step and the losses have a default', () => {
  for (const k of Object.values(C.SEC_CFG)) { assert.ok(ENTRIES[k], k); assert.ok(ENTRIES[k].label.length <= 120, k); assert.equal(ENTRIES[k].part, 'ca1'); }
  for (const k of ['section.units', 'section.weak', 'battle.sections.cap']) assert.equal(ENTRIES[k].def, undefined, k + ' is set in the portal');
  assert.equal(ENTRIES['section.step'].def, 0.12);
  assert.deepEqual(ENTRIES['section.losses'].def, [0.05, 0.1, 0.15, 0.2, 0.25]);
  for (const k of ['units', 'step', 'losses', 'weak']) assert.equal(ENTRIES[C.SEC_CFG[k]].issue, 815);
  assert.ok(valueError(ENTRIES['section.losses'], [0.1, 0.05, 0.15, 0.2, 0.25]), 'a level never spares less than the one before');
  assert.equal(valueError(ENTRIES['section.weak'], [0, 0.1, 0.2, 0.3, 1]), '');
  assert.deepEqual(S.secKeys('tanks').filter(k => !ENTRIES[k]), []);
  assert.ok(!S.secKeys('tanks').includes('section.weak') && !S.secKeys('tanks').includes('section.losses'), 'an upgrade does not wait for them');
  const spec = read('docs/citadel-ares-spec.md');
  for (const k of ['section.units', 'section.step', 'section.losses', 'section.weak']) assert.ok(spec.includes(k), 'the specification lists ' + k);
});

test('the catalogue names what each office’s self-defence fits, level by level', () => {
  assert.equal(Mo.DEFENCE_LEVELS, D.LEVELS);
  for (const w of Mo.DRAWN_OFFICES) assert.equal(Mo.WORKSHOPS[w].defence.length, 5, w);
  const c = structuredClone(CATALOGUE); c.workshops.tanks.defence.pop();
  assert.match(Mo.modelsCheck(c).join(), /tanks: 5 levels of self-defence/);
  delete c.workshops.tanks.defence; assert.deepEqual(Mo.modelsCheck(c), [], 'an office may leave it out');
});

/* ── the game ── */
const PART = read('game/parts/js/2026-12-20-ca-bureau.js'), PAGE = read('game/lazy/cabureau.js'), CORE = read(LAZY);
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function roman(v) { let o = ''; for (const [k, r] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (v >= k) { o += r; v -= k; } return o; }
const text = h => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const K = (() => { const box = { window: {} }; vm.createContext(box); vm.runInContext(CORE, box); return box.window.EdictumLazy.cabureaucore({}); })();
const tick = () => new Promise(r => setImmediate(r));

test('the page’s copy of the rules is the server’s own', () => {
  assert.equal(CORE, lazyNow(), `${LAZY} is not current: run node tools/ca-bureau-lazy.mjs`);
  for (const [n, v] of Object.entries(C)) { assert.ok(n in K, n); if (typeof v !== 'function' && !(v instanceof RegExp)) assert.deepEqual(J(K[n]), J(v), n); }
  for (let mark = 2; mark <= 31; mark++) assert.deepEqual(J(K.secPrice(STAND, 'arms', 3, mark)), C.secPrice(STAND, 'arms', 3, mark));
  assert.deepEqual([...K.OFFICES.tanks.defence], [...Mo.WORKSHOPS.tanks.defence]);
});

/* the page, with what the game lends it; answer(q) is the server's */
function secPage({ des = {}, bld = {}, cfg = STAND, stock = { iron: 1e4, oil: 1e4, goods: 1e4 }, gold = 50, cde, sel = 'landship', saved = true, answer } = {}) {
  const CDB = { tab: 'tanks', sel: { tanks: sel }, des, bld, key: '', off: [], reads: 0, err: '', busy: false, msg: '', mm: '' };
  const N = { view: 'designbureau', nation: { name: 'Ownerland', ...(cde ? { cde } : {}) } };
  const pays = [], asks = [], toasts = [];
  const box = { window: {}, crypto: webcrypto, document: { getElementById: () => null }, setTimeout: () => 1, clearTimeout() {} };
  const serve = answer || (q => { const D0 = (CDB.des && CDB.des[q.m]) || D.blueprintOf(q.m), X = Mo.modelOf(q.m), n = C.secNext(cfg, D0, X.workshop, X.tier, q.i);
    return { ok: true, m: q.m, i: q.i, lv: n.lv, mark: n.mark, sb: n.sb, price: n.p, design: D.designNext(D0, q.i, { sb: n.sb, at: 9, p: n.p, pay: q.pay, cv: 3 }) }; });
  box.window.claude = { use: async () => ({ request: async q => { asks.push(q); return serve(q); }, caResolve: async () => {} }) };
  const G = { S: N, CDB, CDB_TABS: ['tanks', 'arms'], esc: escH, roman, render: () => {}, lzMod: n => (n === 'cabureaucore' ? K : null), cdbShow() {},
    caCfg: k => cfg[k], regMs: ms => ms / 4, toast: t => toasts.push(t), list: a => a.join(', '), num0: x => Number(x) || 0,
    lacking: (c, st) => ['iron', 'oil', 'goods'].filter(r => c[r] && (Number(st[r]) || 0) + 1e-6 < c[r]).map(r => Math.ceil(c[r] - (Number(st[r]) || 0)) + ' ' + r),
    cabCost: p => Object.entries(p).map(([k, v]) => v + ' ' + k).join(', '), stockNow: () => ({ ...stock }), rareNow: () => gold,
    cdbEsc: n => (n && n.cde) || null, cabSaved: async () => saved,
    cdbPay: (k, v) => { pays.push([k, k === 'pk' ? v.id : v]); if (k === 'pk') { if (!N.nation.cde) N.nation.cde = { id: v.id, r: v.r, t: 1 }; } else if (N.nation.cde && N.nation.cde.id === v) delete N.nation.cde; } };
  vm.createContext(box); vm.runInContext(PAGE, box);
  return { ui: box.window.EdictumLazy.cabureau(G), CDB, S: N, pays, asks, toasts };
}
const cost = p => Object.entries(p).map(([k, v]) => v + ' ' + k).join(', ');
const press = (Q, i, m = 'landship') => { Q.ui.on({}, { dataset: { cdb: 'sec', w: 'tanks', m, i: String(i) } }); };
const mine = (sec, sb) => { const mark = D.markOf(sec); return { ...J(D.blueprintOf('landship')), sec, mark, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] }, [mark]: { sb, sec } } }; };

test('the sections: what the next level costs and makes, a button for each; gold, short, unset, unread, not held', () => {
  const Q = secPage(), h = Q.ui.view(), t = text(h);
  assert.ok(t.includes(`The next level, in whichever section, makes it Mk 2 at once: ${cost(P2)}.`), t);
  assert.match(t, /Combat sections: \+0% rating now, \+30% with all five at gold\. Self-defence: nothing yet\./);
  assert.equal((h.match(/data-cdb="sec"/g) || []).length, 6, 'a button for each section');
  assert.match(h, /<button type="button" class="btn sm cdb-up" id="cdb-up-1" data-cdb="sec" data-w="tanks" data-m="landship" data-i="1" aria-label="Upgrade cannon to level I, grey" aria-describedby="cdb-price">Upgrade to I<\/button>/);
  assert.doesNotMatch(t, /Upgrades open soon/);
  /* some levels bought: what they give */
  const U = secPage({ des: { landship: mine([5, 2, 0, 0, 0, 3], 0.084) } }), uh = U.ui.view(), ut = text(uh);
  assert.match(ut, /Combat sections: \+8\.4% rating now, \+30% with all five at gold\. Self-defence: 15% fewer losses, its weaknesses 30% smaller\./);
  assert.ok(ut.includes(`makes it Mk 12 at once: ${cost(C.secPrice(STAND, 'tanks', 1, 12))}.`), ut);
  assert.equal((uh.match(/data-cdb="sec"/g) || []).length, 5, 'none for the gold section');
  assert.match(ut, /Self-defence Fewer losses and weaknesses: reactive armour Level III · Blue Upgrade to IV/);
  /* short of materials */
  const poor = secPage({ stock: { iron: 0, oil: 1e4, goods: 1e4 } });
  assert.match(text(poor.ui.view()), new RegExp(`You need ${P2.iron} iron more\\.`));
  assert.equal((poor.ui.view().match(/data-cdb="sec"[^>]* disabled>/g) || []).length, 6);
  /* what was set aside already counts */
  assert.doesNotMatch(text(secPage({ stock: { iron: 0, oil: 0, goods: 0 }, cde: { id: 'cuKept000001', r: P2, t: 1 } }).ui.view()), /You need/);
  /* gold everywhere; the numbers not set; the records unread; a model not held */
  const top = secPage({ des: { landship: mine(GOLD, 0.3) } }).ui.view();
  assert.match(text(top), /Every section is gold: Mk 31, the last mark\./); assert.doesNotMatch(top, /data-cdb="sec"/);
  const unset = secPage({ cfg: { ...STAND, 'section.units': null } }).ui.view();
  assert.match(text(unset), /Upgrades are not ready yet: their prices are still being set\./); assert.doesNotMatch(unset, /data-cdb="sec"/);
  for (const o of [{ des: null }, { sel: 'cavalryTank' }]) { const v = secPage(o).ui.view(); assert.doesNotMatch(v, /data-cdb="sec"|The next level/, JSON.stringify(o)); }
  assert.match(text(secPage({ cfg: FREE }).ui.view()), /makes it Mk 2 at once: free\./);
});

test('an upgrade from the page: the price set aside and saved first, then let go, or given back on a refusal', async () => {
  const Q = secPage();
  press(Q, 1); await tick(); await tick();
  assert.equal(Q.asks.length, 1);
  const id = Q.asks[0].pay;
  assert.match(id, C.SEC_PAY);
  assert.deepEqual(J(Q.asks[0]), { op: 'caSection', m: 'landship', i: 1, mk: 2, pay: id });
  assert.deepEqual(Q.pays, [['pk', id], ['drop', id]]);
  assert.equal(Q.S.nation.cde, undefined);
  assert.equal(Q.CDB.des.landship.mark, 2);
  assert.equal(Q.toasts[0], 'Cannon: level I, grey. The Landship is now Mk 2.');
  const t = text(Q.ui.view());
  assert.match(t, /Landship Mk 2 Your design/); assert.ok(t.includes(`makes it Mk 3 at once: ${cost(P3)}.`), t);
  await Q.ui.upgrade('tanks', 'landship', 5);
  assert.equal(Q.toasts[1], 'Self-defence: level I, grey. The Landship is now Mk 3.');
  assert.notEqual(Q.asks[1].pay, id, 'each with a payment of its own');
  /* refused: given back, unless the payment was spent */
  for (const [c, k] of [['ca_sec_unpaid', 'rel'], ['ca_sec_stale', 'rel'], ['ca_sec_spent', 'drop'], ['ca_cfg_unset', 'rel']]) {
    const why = C.SEC_WHY[c] || 'Not set yet.', X = secPage({ answer: () => { const e = new Error(why); e.details = { code: c }; throw e; } });
    await X.ui.upgrade('tanks', 'landship', 0);
    assert.deepEqual(X.pays, [['pk', X.asks[0].pay], [k, X.asks[0].pay]], c);
    assert.equal(X.CDB.busy, false);
    assert.ok(X.ui.view().includes(`<p class="hint dn" role="alert">${escH(why)}</p>`), c);
  }
  /* no answer at all: the payment stays, and pays the same level the next time */
  let down = true;
  const X = secPage({ answer: q => { if (down) throw new Error('Offline.'); return { ok: true, lv: 1, mark: 2, design: mine([1, 0, 0, 0, 0, 0], 0.012), m: q.m, i: q.i }; } });
  await X.ui.upgrade('tanks', 'landship', 0);
  const kept = X.asks[0].pay;
  assert.deepEqual(X.pays, [['pk', kept]]);
  down = false; await X.ui.upgrade('tanks', 'landship', 0);
  assert.equal(X.asks[1].pay, kept); assert.deepEqual(X.pays, [['pk', kept], ['drop', kept]]);
  /* the price could not be saved: given back, and nothing asked */
  const U = secPage({ saved: false });
  await U.ui.upgrade('tanks', 'landship', 0);
  assert.equal(U.asks.length, 0); assert.deepEqual(U.pays.map(x => x[0]), ['pk', 'rel']);
  assert.match(U.CDB.msg, /could not be set aside/);
  /* short, gold, unset, unread, not held: nothing asked */
  for (const [o, i, rx] of [[{ stock: { iron: 0, oil: 1e4, goods: 1e4 } }, 0, /^You need \d+ iron more\.$/], [{ des: { landship: mine([5, 0, 0, 0, 0, 0], 0.06) } }, 0, /gold already/],
    [{ cfg: {} }, 0, /not ready yet/], [{ des: null }, 0, /still being read/], [{}, 9, /not a section/]]) {
    const Y = secPage(o); await Y.ui.upgrade('tanks', 'landship', i);
    assert.deepEqual([Y.asks, Y.pays], [[], []]); assert.match(Y.CDB.msg, rx);
  }
  const no = secPage(); await no.ui.upgrade('tanks', 'cavalryTank', 0); assert.equal(no.CDB.msg, C.SEC_WHY.ca_sec_none);
  press(no, 0, 'boltRifle'); no.ui.on({}, { dataset: { cdb: 'sec', w: 'navy', m: 'x', i: '0' } }); await tick(); assert.equal(no.asks.length, 0);
  /* free: asked without a payment */
  const F = secPage({ cfg: FREE }); await F.ui.upgrade('tanks', 'landship', 0);
  assert.deepEqual(J([F.asks, F.pays]), [[{ op: 'caSection', m: 'landship', i: 0, mk: 2 }], []]);
});

test('a phase’s payment and an upgrade’s share one field, never one payment; a spent one is let go', async () => {
  /* a phase's payment left over: given back before the upgrade sets its own aside */
  const Q = secPage({ cde: { id: 'cdKept000001', r: { iron: 9999, oil: 9999, goods: 9999 }, t: 1 } });
  await Q.ui.upgrade('tanks', 'landship', 0);
  assert.deepEqual(Q.pays.map(x => x[0]), ['rel', 'pk', 'drop']); assert.equal(Q.pays[0][1], 'cdKept000001'); assert.match(Q.asks[0].pay, C.SEC_PAY);
  /* an upgrade's of another price too, never an overpayment */
  const O = secPage({ cde: { id: 'cuKept000001', r: { ...P2, iron: P2.iron + 5 }, t: 1 } });
  await O.ui.upgrade('tanks', 'landship', 0);
  assert.deepEqual(O.pays.map(x => x[0]), ['rel', 'pk', 'drop']);
  /* and a phase never takes an upgrade's */
  const phases = { ...STAND, 'phase.minutes.t1': [1, 1, 1, 1, 1], 'phase.minutes.t2': [1, 1, 1, 1, 1], 'phase.minutes.t3': [1, 1, 1, 1, 1], 'phase.units': [1, 1, 1] };
  const F = secPage({ cfg: phases, sel: 'cavalryTank', cde: { id: 'cuKept000001', r: { iron: 9999, oil: 9999, goods: 9999 }, t: 1 }, answer: () => ({ ok: true, n: 1, phase: 'Chassis', end: Date.now() + 1e5, build: { ph: [] } }) });
  await F.ui.start('tanks', 'cavalryTank');
  assert.equal(F.pays[0][0], 'rel'); assert.match(F.asks[0].pay, P.PH_PAY);
  /* the records show it spent: let go when they arrive, and before another is set aside */
  const paid = mine([1, 0, 0, 0, 0, 0], 0.012); paid.mk[2].pay = 'cuSpent00001';
  const L = secPage({ des: { landship: paid }, cde: { id: 'cuSpent00001', r: P2, t: 1 } });
  L.ui.settle(); assert.deepEqual(L.pays, [['drop', 'cuSpent00001']]);
  const L2 = secPage({ des: { landship: paid }, cde: { id: 'cuSpent00001', r: P2, t: 1 } });
  await L2.ui.upgrade('tanks', 'landship', 0);
  assert.deepEqual(L2.pays.map(x => x[0]), ['drop', 'pk', 'drop'], 'never blocked by it');
  const L3 = secPage({ cde: { id: 'cuOther00001', r: P2, t: 1 } }); L3.ui.settle(); assert.deepEqual(L3.pays, [], 'one not spent is kept');
  /* the stub: both kinds in n.cde, nothing else; the designs' snapshot lets a spent one go */
  assert.match(PART, /const CDB_PAY=\/\^c\[du\]\[A-Za-z0-9\]\{10\}\$\/;/);
  assert.match(PART, /CDB\.des=d;CDB\.err='';const u=lzMod\('cabureau'\);if\(u\)try\{u\.settle\(\);\}catch\(e\)\{\}drawn\(\);/);
});

test('the docs: the page, the op, the config and what the loss curve calls', () => {
  const doc = read('docs/ca-sections.md');
  for (const s of ['#815', 'functions/ca-section-core.js', 'functions/ca-section.js', 'caSection', 'section.units', 'section.step', 'section.losses', 'section.weak', 'battle.sections.cap',
    'n.cde', 'markNow', 'sdRate', '#830', 'Mk 31', 'Forbidden Reach', 'test/ca-sections.test.mjs', 'test/ca-sections-e2e.mjs', '#816', '#819'])
    assert.ok(doc.includes(s), 'docs/ca-sections.md names ' + s);
  for (const f of ['docs/ca-bureau.md', 'docs/ca-designs.md', 'docs/ca-battle.md', 'docs/ca-strength.md', 'docs/ca-ledger.md', 'docs/ca-phases.md']) assert.ok(read(f).includes('ca-sections.md'), f + ' points to it');
});
