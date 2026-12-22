// Soldiers, manpower and crews (#803; functions/ca-crew-core.js, docs/ca-manpower.md). This checks that:
//   - the crews and the pool's numbers are the config's (part ca1, issue 803), within idea 479's 150 to 800 a unit;
//   - a unit's crew follows its branch and tier, the last value for any tier after the list, none for planes and ships;
//   - a battalion's and an army's soldiers are counted once each, at the base that holds them (its divisions and its
//     reserve) or as waiting for a base, with the wounded apart;
//   - the fighting-age share is read from the nation's own age pyramid (the echo of war's ecShape), so a hollow class
//     makes the pool smaller; the pool is people × that share × the rate, the higher with Conscription;
//   - an army or an order past the pool is only a warning (mpCheck), and an order's soldiers are its units' crews;
//   - the typical nations' table in docs/ca-manpower.md is current;
//   - the game runs the same rules (the lazy page cacrewcore is current), and the page shows a base's soldiers and room
//     on its card, the army and the warning in its section, and an order's warning, writing nothing: the nation's
//     population is the same with an army as without one;
//   - the stub draws, follows and fetches nothing where Citadel Ares 1 is off, and only a nation's own bases show
//     their soldiers.
// In a browser: test/ca-base-e2e.mjs (section 11) and test/ca-dark-e2e.mjs.
//   node --test test/ca-manpower.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as K from '../functions/ca-crew-core.js';
import * as D from '../functions/ca-div-core.js';
import { DIV_CAT } from '../functions/ca-divisions.js';
import { valueError, publicEntries } from '../functions/ca-config-core.js';
import { musterCfg, musterOf } from '../functions/ca-muster.js';
import { TYPICAL_NATIONS } from '../functions/ca-balance.js';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-crew-lazy.mjs';
import { gameSource } from '../game/source.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const E = SCHEMA.entries;
const VALS = Object.fromEntries(Object.keys(E).map(k => [k, E[k].def]));
const n0 = v => Math.round(v).toLocaleString('en-GB');

/* the game's age pyramid by year (ecShape, game/parts/js/1220-first-steps.js), cut from the game's source. Its cohort
   factor ecC is stubbed: v.cut {age: factor}, 1 for every other year */
const SRC = gameSource();
const SHAPE = (() => { const i = SRC.indexOf('\nfunction ecShape(v,E){'), j = SRC.indexOf('\nfunction ecPyramid(', i); assert.ok(i > 0 && j > i, 'the game has ecShape before ecPyramid'); return SRC.slice(i, j); })();
const shapeBox = vm.createContext({ ecC: (v, s) => (v.cut && v.cut[v.sN - s] !== undefined ? v.cut[v.sN - s] : 1) });
vm.runInContext(SHAPE, shapeBox);
const ecShape = (v, E0) => shapeBox.ecShape(v, E0);
const CENSUS = { kids: 25, work: 60, old: 15 };

test('the config: crews by branch and tier, the fighting age and the mobilisation rate, part ca1, issue 803', () => {
  for (const k of K.CREW_KEYS) {
    const e = E[k];
    assert.ok(e && e.part === 'ca1' && e.issue === 803, k);
    assert.ok(!e.secret && 'def' in e && k in publicEntries(), `${k}: players see it, so it has a default and reaches the game`);
  }
  assert.deepEqual(VALS['crew.infantry'], [800, 700, 600]);
  assert.deepEqual(VALS['crew.tanks'], [200, 175, 150]);
  assert.deepEqual(VALS['crew.artillery'], [400, 350, 300]);
  assert.deepEqual(VALS['manpower.ages'], [18, 40]);
  assert.deepEqual(VALS['manpower.rate'], [0.01, 0.03]);
  /* idea 479: a unit stands for 150 to 800 people, and the config refuses anything else */
  for (const b of K.CREW_BRANCHES) {
    const e = E[K.CREW_CFG[b]];
    assert.equal(e.min, K.CREW_MIN); assert.equal(e.max, K.CREW_MAX); assert.equal(e.type, 'ints');
    assert.notEqual(valueError(e, [100, 200, 300]), ''); assert.notEqual(valueError(e, [900]), ''); assert.equal(valueError(e, [800, 150, 150]), '');
  }
  /* the rate with Conscription is never below the one without; the ages are a span */
  assert.notEqual(valueError(E['manpower.rate'], [0.03, 0.01]), '');
  assert.notEqual(valueError(E['manpower.ages'], [40, 18]), '');
  assert.equal(K.crewReady(VALS), true);
  assert.equal(K.crewReady({ ...VALS, 'crew.tanks': undefined }), false);
  assert.equal(K.crewReady({ ...VALS, 'manpower.rate': [0.03, 0.01] }), false);
  assert.equal(K.crewReady(null), false);
});

test('a unit’s crew: its branch’s at its tier, the last value after the list; none for planes, ships or unknown models', () => {
  const at = (branch, tier) => K.crewOf(VALS, { branch, tier });
  assert.deepEqual([1, 2, 3, 4, 10].map(t => at('infantry', t)), [800, 700, 600, 600, 600]);
  assert.deepEqual([1, 2, 3, 4].map(t => at('tanks', t)), [200, 175, 150, 150]);
  assert.deepEqual([1, 2, 3].map(t => at('artillery', t)), [400, 350, 300]);
  assert.equal(at('planes', 1), 0); assert.equal(at('ships', 1), 0); assert.equal(K.crewOf(VALS, null), 0);
  assert.equal(at('infantry', 0), 800, 'a tier below I reads as I');
  assert.equal(K.crewOf({}, { branch: 'tanks', tier: 1 }), 0, 'not without the numbers');
  /* the catalogue's tier I models: a rifle squad 800, a landship 200, a field gun 400 */
  assert.deepEqual(['boltRifle', 'landship', 'fieldGun'].map(m => K.crewOf(VALS, DIV_CAT[m])), [800, 200, 400]);
  assert.equal(K.crewOf(VALS, DIV_CAT.mediumTank), 150);
  /* every model of the catalogue has a crew in idea 479's span */
  for (const M of Object.values(DIV_CAT)) { const c = K.crewOf(VALS, M); assert.ok(c >= 150 && c <= 800, M.name); }
});

/* a layout: the ledger's counts, the army record and the bases, as the server and the page hold them (ca-div-core) */
const slot = (m, u, more = {}) => ({ m, x: 0, pk: 0, u, wc: 0, ...more });
const BASES = [{ id: 'B1', at: 1 }, { id: 'B2', at: 2 }];
function layout(counts, army, bases = BASES) { return D.layoutOf(counts, army, bases); }

test('soldiers: a battalion’s units times its crew; an army counted base by base, waiting units apart, the wounded apart', () => {
  assert.equal(K.slotSoldiers(VALS, DIV_CAT, slot('boltRifle', { 1: 60 })), 48000);
  assert.equal(K.slotSoldiers(VALS, DIV_CAT, slot('landship', { 1: 30, 4: 10 })), 8000);
  assert.equal(K.slotSoldiers(VALS, DIV_CAT, slot('nope', { 1: 5 })), 0, 'a model the catalogue does not know');
  assert.equal(K.slotSoldiers(VALS, DIV_CAT, slot('boltRifle', { 1: -5, x: 3, 2: 1.5 })), 0, 'counts that are not whole units are nothing');
  /* 80 rifle squads and 40 landships in the ledger; a division at B1 with 60 and 40 (8 wounded crew in its landships),
     20 rifles in B1's reserve; 10 field guns at B2 */
  const counts = { boltRifle: { 1: 80 }, landship: { 1: 40 }, fieldGun: { 1: 10 } };
  const army = { div: { D1: { b: 'B1', n: 1, at: 0, s: [slot('boltRifle', { 1: 60 }), slot('landship', { 1: 40 }, { wc: 8 })] } }, rs: { B1: [slot('boltRifle', { 1: 20 })], B2: [slot('fieldGun', { 1: 10 })] } };
  const A = K.armySoldiers(VALS, DIV_CAT, layout(counts, army));
  assert.deepEqual(J(A), { soldiers: 76000, units: 130, wounded: 8, bases: { B1: { soldiers: 72000, units: 120, wounded: 8 }, B2: { soldiers: 4000, units: 10, wounded: 0 } }, loose: { soldiers: 0, units: 0, wounded: 0 } });
  /* units the record names nowhere wait at the first base, and are counted there (layoutOf puts them in its reserve) */
  const A2 = K.armySoldiers(VALS, DIV_CAT, layout({ boltRifle: { 1: 5 } }, {}));
  assert.deepEqual(J(A2.bases.B1), { soldiers: 4000, units: 5, wounded: 0 }); assert.deepEqual(J(A2.bases.B2), { soldiers: 0, units: 0, wounded: 0 });
  /* with no base, they wait for one */
  const A3 = K.armySoldiers(VALS, DIV_CAT, layout({ boltRifle: { 1: 5 }, landship: { 1: 2 } }, {}, []));
  assert.deepEqual(J(A3), { soldiers: 4400, units: 7, wounded: 0, bases: {}, loose: { soldiers: 4400, units: 7, wounded: 0 } });
  /* the record cannot claim units the ledger lacks: soldiers follow the ledger */
  const A4 = K.armySoldiers(VALS, DIV_CAT, layout({ boltRifle: { 1: 10 } }, { div: { D1: { b: 'B1', n: 1, s: [slot('boltRifle', { 1: 60 })] } } }));
  assert.equal(A4.soldiers, 8000);
  /* nothing at all, or a layout that is not one */
  assert.equal(K.armySoldiers(VALS, DIV_CAT, layout({}, {})).soldiers, 0);
  assert.deepEqual(J(K.armySoldiers(VALS, DIV_CAT, null)), { soldiers: 0, units: 0, wounded: 0, bases: {}, loose: { soldiers: 0, units: 0, wounded: 0 } });
  /* an order: its units’ crews */
  assert.equal(K.orderSoldiers(VALS, DIV_CAT, { boltRifle: 10, landship: 10, nope: 3, fieldGun: -1 }), 10000);
  assert.equal(K.orderSoldiers(VALS, DIV_CAT, null), 0);
});

test('the fighting-age share: the nation’s own pyramid, the config’s ages; a hollow class makes it smaller', () => {
  const flat = ecShape(null, CENSUS).act;
  assert.equal(flat.length, K.AGES);
  assert.ok(Math.abs(flat.reduce((s, x) => s + x, 0) - 100) < 1e-9, 'the pyramid holds the whole people, in per cent');
  const f = K.fightShare(VALS, flat);
  assert.ok(f > 0.3 && f < 0.35, String(f));
  /* by hand: the share of ages 18 to 40, both counted */
  assert.ok(Math.abs(f - flat.slice(18, 41).reduce((s, x) => s + x, 0) / 100) < 1e-12);
  /* a war's thin years at call-up age: fewer of fighting age, the same people in all */
  const hollow = ecShape({ sN: 100, cut: { 18: 0.4, 19: 0.4, 20: 0.4 } }, CENSUS).act;
  assert.ok(Math.abs(hollow.reduce((s, x) => s + x, 0) - 100) < 1e-9);
  assert.ok(K.fightShare(VALS, hollow) < f - 0.005, 'the hollow class shows');
  /* a war's thin years among the old: no fewer recruits */
  assert.ok(K.fightShare(VALS, ecShape({ sN: 100, cut: { 70: 0.4 } }, CENSUS).act) >= f);
  /* the ages read: wider ages, a larger share */
  assert.ok(K.fightShare({ ...VALS, 'manpower.ages': [16, 49] }, flat) > f);
  assert.equal(K.fightShare({ ...VALS, 'manpower.ages': [18, 18] }, [0, ...Array(17).fill(0), 1, 1]), 0.5);
  assert.equal(K.fightShare({}, flat), null); assert.equal(K.fightShare(VALS, []), null); assert.equal(K.fightShare(VALS, Array(80).fill(0)), null);
  /* the pyramid the Statistics page draws is the same */
  assert.match(SRC, /function ecPyramid\(x,E,now\)\{\n  const N=ecNotches\(x,now\),v=N\.v;if\(!v\)return popPyramid\(E\);\n  const \{base,act\}=ecShape\(v,E\);/);
});

test('the pool: people × the fighting-age share × the rate, the higher with Conscription; only ever a warning', () => {
  assert.equal(K.mpRate(VALS, false), 0.01); assert.equal(K.mpRate(VALS, true), 0.03); assert.equal(K.mpRate({}, true), null);
  assert.equal(K.poolOf(VALS, { people: 20e6, fight: 0.325 }), 65000);
  assert.equal(K.poolOf(VALS, { people: 20e6, fight: 0.325, conscription: true }), 195000);
  assert.equal(K.poolOf(VALS, { people: 1234567, fight: 0.3 }), 3703, 'rounded down');
  assert.equal(K.poolOf(VALS, { people: -5, fight: 0.3 }), 0);
  assert.equal(K.poolOf({}, { people: 20e6, fight: 0.3 }), null); assert.equal(K.poolOf(VALS, { people: 20e6 }), null); assert.equal(K.poolOf(VALS), null);
  /* an army within the pool, an order that passes it, and an army past it already */
  assert.deepEqual(K.mpCheck(65000, 60000, 4000), { pool: 65000, used: 60000, add: 4000, after: 64000, left: 5000, over: false, was: false });
  assert.deepEqual(K.mpCheck(65000, 60000, 5001), { pool: 65000, used: 60000, add: 5001, after: 65001, left: 5000, over: true, was: false });
  assert.deepEqual(K.mpCheck(65000, 72000, 0), { pool: 65000, used: 72000, add: 0, after: 72000, left: -7000, over: true, was: true });
  assert.equal(K.mpCheck(65000, 65000, 0).over, false, 'exactly the pool is not past it');
  assert.equal(K.mpCheck(null, 1, 1), null); assert.equal(K.mpCheck(-1, 1, 1), null);
  /* the rules refuse nothing: no export throws or names a refusal */
  assert.ok(!Object.keys(K).some(k => /WHY|No$|refuse/i.test(k)));
});

test('the typical nations’ table in docs/ca-manpower.md is current', () => {
  const doc = read('docs/ca-manpower.md'), { cfg } = musterCfg(k => VALS[k]), fight = K.fightShare(VALS, ecShape(null, CENSUS).act);
  for (const n of TYPICAL_NATIONS.nations) {
    const m = musterOf(n.brigades, cfg), sold = K.orderSoldiers(VALS, DIV_CAT, m.mix), people = n.people * 1e6;
    const p0 = K.poolOf(VALS, { people, fight }), p1 = K.poolOf(VALS, { people, fight, conscription: true });
    const row = `| **${n.name}** | ${n.people}M | ${n0(n.brigades)} | ${n0(m.units)} | ${n0(sold)} | ${n0(p0)} | ${Math.round(sold / p0 * 100)}% | ${n0(p1)} |`;
    assert.ok(doc.includes(row), `docs/ca-manpower.md lacks the row ${row}`);
    assert.ok(sold <= p0, `${n.name}: Muster Day's army is within its volunteer pool`);
  }
  for (const k of ['crew.infantry', 'crew.tanks', 'crew.artillery']) assert.ok(doc.includes(`| \`${k}\` | ${VALS[k].map(n0).join(' | ')} |`), k);
});

/* ── the game's half ── */
const LZ = read(LAZY);
function lazy(src, name, G = {}) {
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(src, box);
  return box.window.EdictumLazy[name](G);
}
test('the game runs the same rules: the lazy page is current, and answers as the module does', () => {
  assert.equal(LZ, lazyNow(), `${LAZY} is not current: run node tools/ca-crew-lazy.mjs`);
  const C = lazy(LZ, 'cacrewcore', {});
  assert.deepEqual(J(C.CREW_KEYS), J(K.CREW_KEYS)); assert.deepEqual(J(C.CREW_CFG), J(K.CREW_CFG));
  for (const M of Object.values(DIV_CAT)) assert.equal(C.crewOf(VALS, M), K.crewOf(VALS, M));
  const L = layout({ boltRifle: { 1: 80 }, landship: { 1: 40 } }, {});
  assert.deepEqual(J(C.armySoldiers(VALS, DIV_CAT, L)), J(K.armySoldiers(VALS, DIV_CAT, L)));
  const flat = ecShape(null, CENSUS).act;
  assert.equal(C.fightShare(VALS, flat), K.fightShare(VALS, flat));
  assert.equal(C.poolOf(VALS, { people: 2e7, fight: 0.33, conscription: true }), K.poolOf(VALS, { people: 2e7, fight: 0.33, conscription: true }));
  assert.deepEqual(J(C.mpCheck(10, 5, 6)), J(K.mpCheck(10, 5, 6)));
});

/* the page: the lazy cacrews with what the game lends it, in a sandbox. The nation is frozen through and through, so a
   write to it would throw ('use strict'): the page counts soldiers, and moves nobody */
const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; };
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const popNow = n => n.pop * (1 + 0.001 * (n.days || 0));
function page({ counts = { boltRifle: { 1: 80 }, landship: { 1: 40 } }, army = {}, mine = [{ id: 'B1', at: 1, lv: 2, nm: 'Camp Ardent' }], nation = {}, vals = VALS, cut = null, ready = true } = {}) {
  const DC = lazy(read('game/lazy/cadivcore.js'), 'cadivcore', {}), BC = lazy(read('game/lazy/cabldcore.js'), 'cabldcore', {}), C = lazy(LZ, 'cacrewcore', {});
  const CDV = { army: ready ? army : null, head: ready ? {} : null };
  const DU = { layout: () => DC.layoutOf(counts, CDV.army || {}, mine) };
  const S = { nation: deepFreeze({ name: 'Ownerland', pop: 20, days: 0, policies: {}, ...nation }) };
  const calls = [];
  const G = { S, CDV, esc, caCfg: k => vals[k], cabMine: () => mine,
    lzMod: n => (n === 'cacrewcore' ? C : n === 'cadivcore' ? DC : n === 'cadivs' ? DU : n === 'cabldcore' ? BC : null),
    popNow, pol: n => (n && n.policies) || {}, almanac: () => ({ kids: 25, work: 60, old: 15 }), myId: () => 'me',
    ecCohorts: () => (cut ? { sN: 100, cut } : null), ecShape: (v, E0) => { calls.push(v ? 'cut' : 'flat'); return ecShape(v, E0); },
    fmtPop: m => m.toFixed(2) + ' million' };
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(read('game/lazy/cacrews.js'), box);
  return { S, CDV, calls, ui: box.window.EdictumLazy.cacrews(G) };
}

test('the base card: its soldiers beside its name, its room under it, the wounded; nothing until it can count', () => {
  const W = page(), [beside, under] = W.ui.baseLine('B1');
  assert.equal(beside, ' <span class="cab-men">· 72,000 soldiers</span>', '80 rifle squads × 800 and 40 landships × 200');
  assert.equal(under, '<p class="hint cab-room">No Barracks blocks to house them yet.</p>');
  /* Barracks blocks II: room for 40,000, and how far past it */
  const room = { id: 'B1', at: 1, lv: 2, nm: 'Camp Ardent', bb: { barracks: { lv: 2, pays: [] } } };
  assert.equal(page({ mine: [room] }).ui.baseLine('B1')[1], '<p class="hint cab-room">32,000 more than its Barracks blocks house (40,000).</p>');
  assert.equal(page({ mine: [room], counts: { boltRifle: { 1: 10 } } }).ui.baseLine('B1')[1], '<p class="hint cab-room">Room for 40,000 in its Barracks blocks.</p>');
  /* an empty base, and the wounded at a base */
  const two = [{ id: 'B1', at: 1, lv: 1, nm: 'Camp Ardent' }, { id: 'B2', at: 2, lv: 1, nm: 'Fort Vigil' }];
  assert.deepEqual(J(page({ mine: two }).ui.baseLine('B2')), [' <span class="cab-men">· 0 soldiers</span>', '<p class="hint cab-room">No Barracks blocks yet.</p>']);
  const hurt = page({ army: { div: { D1: { b: 'B1', n: 1, at: 0, s: [slot('landship', { 1: 40 }, { wc: 12 })] } }, rs: {} } });
  assert.match(hurt.ui.baseLine('B1')[1], /; 12 wounded soldiers recovering\.<\/p>$/);
  const ward = page({ mine: [{ ...room, bb: { hospital: { lv: 1, pays: [] } } }], army: hurt.CDV.army });
  assert.match(ward.ui.baseLine('B1')[1], /; 12 wounded soldiers at its Field Hospital\.<\/p>$/);
  /* one soldier's worth of words: a lone landship is 200 soldiers */
  assert.equal(page({ counts: { landship: { 1: 1 } } }).ui.baseLine('B1')[0], ' <span class="cab-men">· 200 soldiers</span>');
  /* not yet: the army record or ledger not read, a number not set, a base not the nation's */
  assert.equal(page({ ready: false }).ui.baseLine('B1'), null);
  assert.equal(page({ vals: { ...VALS, 'crew.tanks': undefined } }).ui.baseLine('B1'), null);
  assert.equal(page().ui.baseLine('B9'), null);
});

test('the section: the army, the crews and home cities; the warning only once the army has passed the pool', () => {
  /* 20 million people, a third of fighting age, 1%: a pool of about 65,000, which 72,000 soldiers pass */
  const W = page(), h = W.ui.section(), P = W.ui.pool();
  assert.equal(P.pool, K.poolOf(VALS, { people: 20e6, fight: K.fightShare(VALS, ecShape(null, CENSUS).act) }));
  assert.ok(P.pool > 60000 && P.pool < 72000, String(P.pool));
  assert.match(h, /^<section class="section cmp-sec" id="cmp-sec" data-ca="ca1" aria-labelledby="cmp-h"><h2 class="h2" id="cmp-h">Soldiers and manpower<\/h2>/);
  assert.match(h, /a small-arms unit stands for 800 soldiers at tier I, a tank for 200 and a gun for 400, fewer at higher tiers\./);
  assert.match(h, /still count among the people of their home cities, so Ownerland’s population is the same with an army or without one\./);
  assert.match(h, /<p class="cmp-all"><b>72,000 soldiers<\/b> in 120 units<\/p>/);
  assert.match(h, new RegExp(`<p class="cmp-warn" role="note"><b>Your army has passed your manpower pool\\.</b> It has 72,000 soldiers; the pool holds ${n0(P.pool)}: 1% of your 6\\.\\d\\d million people of fighting age \\(18 to 40\\)\\. Conscription would make it 3%\\. It is only a warning: nothing is refused for it\\.</p>`));
  /* with Conscription the pool is three times as large: no warning, and no number of the pool at all (idea 478) */
  const C3 = page({ nation: { policies: { conscription: true } } }), h3 = C3.ui.section();
  assert.equal(C3.ui.pool().pool, K.poolOf(VALS, { people: 20e6, fight: P.fight, conscription: true }));
  assert.doesNotMatch(h3, /cmp-warn|pool/);
  /* a hollow class: the pool says why it is smaller */
  const H = page({ cut: { 18: 0.3, 19: 0.3, 20: 0.3, 21: 0.3 } });
  assert.ok(H.ui.pool().pool < P.pool);
  assert.match(H.ui.section(), /\(18 to 40\), fewer by \d+% where a war thinned the births of their years\./);
  assert.deepEqual(H.calls.slice(0, 2), ['cut', 'flat'], 'its own pyramid first, then one no war touched');
  /* the soldiers killed in battle are missing from the pool, and it says so (#830) */
  const now = Date.now(), Z = page({ army: { kd: { n: 5000, t: now, h: 1e12 } } }), z = Z.ui.section();
  assert.equal(Z.ui.pool().pool, P.pool - 5000);
  assert.match(z, /<p class="hint cmp-dead">5,000 soldiers killed in battle are missing from your manpower pool\. Their places fill again as the young come of age\.<\/p>/);
  assert.match(z, /people of fighting age \(18 to 40\), less 5,000 killed in battle\. Conscription/);
  assert.doesNotMatch(h, /cmp-dead|killed/);
  /* the wounded, units waiting for a base, and not yet */
  assert.match(page({ army: { div: { D1: { b: 'B1', n: 1, at: 0, s: [slot('landship', { 1: 40 }, { wc: 30 })] } }, rs: {} } }).ui.section(), /and 30 wounded soldiers, who count towards the manpower pool again/);
  assert.match(page({ mine: [] }).ui.section(), /<p class="hint">72,000 soldiers wait for a base\.<\/p>/);
  assert.match(page({ ready: false }).ui.section(), /<p class="muted">Counting your soldiers…<\/p><\/section>$/);
  assert.match(page({ vals: { ...VALS, 'manpower.rate': undefined } }).ui.section(), /<p class="muted">Soldiers are not counted yet\.<\/p><\/section>$/);
});

test('an order’s warning: only when it would take the army past the pool; never a refusal', () => {
  const W = page({ counts: { boltRifle: { 1: 50 } } }), P = W.ui.pool().pool, used = 40000, room = P - used;
  assert.ok(room > 800, String(room));
  /* within the pool: no warning */
  const fits = Math.floor(room / 800);
  assert.equal(W.ui.orderWarn({ boltRifle: fits }), '');
  /* units already on order count towards the pool too (#819) */
  assert.match(W.ui.orderWarn({ boltRifle: fits }, { boltRifle: 1 }), / Your army has 40,800 with those on order, so the order would take it [\d,]+ past the pool\./);
  assert.equal(W.ui.orderWarn({ boltRifle: fits - 1 }, { boltRifle: 1 }), '');
  assert.equal(W.ui.orderWarn({}), ''); assert.equal(W.ui.orderWarn({ nope: 5 }), '');
  /* one more squad passes it */
  const w = W.ui.orderWarn({ boltRifle: fits + 1 });
  assert.equal(w, `This order needs ${n0((fits + 1) * 800)} soldiers, and your manpower pool holds ${n0(P)}: ${W.ui.pool().rate * 100}% of your ${(20 * W.ui.pool().fight).toFixed(2)} million people of fighting age (18 to 40). Conscription would make it 3%. Your army has 40,000, so the order would take it ${n0(used + (fits + 1) * 800 - P)} past the pool. It is only a warning: the order can still go.`);
  /* an army past the pool already: any order warns */
  assert.match(page().ui.orderWarn({ landship: 1 }), /^This order needs 200 soldiers, .* Your army has 72,000 soldiers already, past the pool\. It is only a warning: the order can still go\.$/);
  /* nothing to say while it cannot count */
  assert.equal(page({ ready: false }).ui.orderWarn({ boltRifle: 500 }), '');
});

test('the nation’s population is the same with an army as without one: the page counts soldiers and moves nobody', () => {
  const none = page({ counts: {} }), some = page();
  const before = popNow(none.S.nation);
  for (const W of [none, some]) { W.ui.baseLine('B1'); W.ui.section(); W.ui.orderWarn({ boltRifle: 100 }); W.ui.pool(); }
  assert.equal(some.ui.army().soldiers, 72000, 'an army was counted');
  /* the nation is frozen: nothing wrote to it (a write would have thrown), and its people are as many */
  assert.deepEqual(J(some.S.nation), J(none.S.nation));
  assert.equal(popNow(some.S.nation), before);
  /* the page has no way to write: it is lent no commit, save or call, and the stub wraps no population figure */
  const ui = read('game/lazy/cacrews.js'), part = read('game/parts/js/2026-12-20-ca-manpower.js');
  const used = ui.match(/const \{ ([^}]+) \} = G;/)[1].split(',').map(s => s.trim());
  const lent = part.match(/LZ_API\.cacrews=\(\)=>\(\{([^}]+)\}\)/)[1].split(',');
  assert.deepEqual(used, lent, 'the page uses exactly what the game lends it');
  for (const w of ['commit', 'saveSoon', 'flushNow', 'civic', 'cabPaid', 'toast']) assert.ok(!lent.includes(w), w);
  assert.doesNotMatch(part, /\b(popNow|cityPop|cpPop|popEst|growthSnap|commit)\s*=/, 'no population figure is wrapped');
  assert.doesNotMatch(part + ui, /\.pop\s*[-+*/]?=[^=]/, 'no nation’s people are changed');
});

/* the stub, run with stand-ins for the game */
function stub({ on = true, ui = null, core = null } = {}) {
  const asked = [], probe = {};
  const card = b => `<div class="cab-card" data-id="${b.id}"><div class="cab-tx"><p class="eyebrow">x</p><p class="cab-nm"><b>${b.nm}</b> <span class="chip">Camp</span></p><p class="hint">by the river</p></div></div>`;
  const ctx = vm.createContext({
    LZ_API: {}, S: { nation: { name: 'Ownerland', loc: 'c5' } }, caHere: k => on && k === 'ca1', cellOf: () => 5, cabMine: () => [{ id: 'B1' }],
    lzMod: n => { asked.push(n); return n === 'cacrews' ? ui : n === 'cacrewcore' ? core : null; }, lzWait: (n, l) => `<wait ${n} ${l}>`,
    cabCardHTML: card, citiesView: () => '<main>', window: { EDICTUM_PROBE: function () {} },
  });
  ctx.window.EDICTUM_PROBE = Object.assign(() => {}, probe);
  vm.runInContext(read('game/parts/js/2026-12-20-ca-manpower.js'), ctx);
  return { ctx, asked };
}
test('the stub: dark where ca1 is off; a nation’s own base card gains its soldiers, a foreign one nothing', () => {
  const UI = { baseLine: id => (id === 'B1' ? [' <span class="cab-men">· 72,000 soldiers</span>', '<p class="hint cab-room">Room.</p>'] : null), section: () => '<section id="cmp-sec">', orderWarn: () => 'warned' };
  /* off: nothing drawn, nothing fetched */
  const off = stub({ on: false, ui: UI, core: {} });
  const plain = '<div class="cab-card" data-id="B1"><div class="cab-tx"><p class="eyebrow">x</p><p class="cab-nm"><b>Camp Ardent</b> <span class="chip">Camp</span></p><p class="hint">by the river</p></div></div>';
  assert.equal(off.ctx.cabCardHTML({ id: 'B1', nm: 'Camp Ardent', mine: true }), plain);
  assert.equal(off.ctx.citiesView(), '<main>');
  assert.equal(off.ctx.cmpOrderWarn({ boltRifle: 9 }), '');
  assert.deepEqual(off.asked, [], 'no lazy page asked for');
  /* on: the own base's card, beside the name and under it */
  const W = stub({ ui: UI, core: {} });
  assert.equal(W.ctx.cabCardHTML({ id: 'B1', nm: 'Camp Ardent', mine: true }), plain.replace('Camp</span></p>', 'Camp</span> <span class="cab-men">· 72,000 soldiers</span></p><p class="hint cab-room">Room.</p>'));
  /* a foreign base: unchanged, and its line never asked for */
  const before = W.asked.length;
  assert.equal(W.ctx.cabCardHTML({ id: 'B7', nm: 'Fort Foe', mine: false }), plain.replace(/B1/, 'B7').replace('Camp Ardent', 'Fort Foe'));
  assert.equal(W.asked.length, before);
  /* the section, and the wait while a page is not in */
  assert.equal(W.ctx.citiesView(), '<main><section id="cmp-sec">');
  assert.equal(stub({ ui: null, core: {} }).ctx.citiesView(), '<main><section class="section" data-ca="ca1" aria-label="Soldiers and manpower"><wait cacrews your soldiers></section>');
  assert.equal(stub({ ui: UI, core: null }).ctx.citiesView(), '<main><section class="section" data-ca="ca1" aria-label="Soldiers and manpower"><wait cacrewcore your soldiers></section>');
  assert.equal(W.ctx.cmpOrderWarn({ boltRifle: 9 }), 'warned');
  /* the line goes where the real card has its name */
  assert.match(read('game/parts/js/2026-12-18-ca-bases.js'), /<p class="cab-nm"><b>\$\{esc\(b\.nm\|\|'A military base'\)\}<\/b> <span class="chip">\$\{esc\(CAB_LV\[b\.lv\]\|\|CAB_LV\[1\]\)\}<\/span><\/p>/);
  /* the section is marked as ca1's and drawn only on the Cities page's own hook */
  assert.match(read('game/lazy/cacrews.js'), /<section class="section cmp-sec" id="cmp-sec" data-ca="ca1"/);
});
