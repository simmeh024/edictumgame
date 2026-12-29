// Warnings and the Home Guard layer (#856; docs/ca-warnings.md; ideas 151, 440, 460, 487 and 491 in the private design
// document). This checks that:
//   - the rules: when so much of the way is left, what covers a hex, the next look, and that a warning holds what its level
//     tells and nothing else of a march;
//   - a march nobody has seen leaves nothing in the defender's documents, and nothing on the attacker's says it was seen;
//   - on a border hex the border patrols see an attack with a tenth of its way left, for free; never a move, nor once there is
//     peace, nor a hex that is no border hex any more: that one arrives unseen, with the surprise;
//   - an attack that was seen has no surprise, also when the look and the arrival come in one run;
//   - a warning follows its march: a new time, a target that changed hands, a battle put off; and it goes with the arrival,
//     a recall and a march that is gone;
//   - the page: it follows the nation's own warnings alone, the card, the ring and the hover; the layer hatches the very
//     hexes for which the battle's own rule finds no division; both only on the World map, and only where ca1 is on;
//   - dark: a real region refuses while ca1 is off.
// node --test test/ca-warnings.test.mjs (in test:fx); in the browser: test/ca-warnings-e2e.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as W from '../functions/ca-warn-core.js';
import * as WS from '../functions/ca-warnings.js';
import * as FT from '../functions/ca-fight.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const J = x => JSON.parse(JSON.stringify(x));
const OFF = caPartsOf(null), REG = 'forbidden', T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000, MIN = 60000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2 };
const CONF = { v: 9, vals: VALS };
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const RIFLE = 'boltRifle', TANK = 'landship';

/* ── the rules ── */
test('when so much of the way is left: the other way round of marchShare, by the way and not by the clock', () => {
  /* two hexes by road in 10 minutes each, then a slow one of 80 */
  const m = { at: [0, 10 * MIN, 20 * MIN, 100 * MIN] };
  assert.equal(K.marchWhen(m, 0), 0); assert.equal(K.marchWhen(m, 1), 100 * MIN); assert.equal(K.marchWhen(m, 1 / 3), 10 * MIN);
  assert.equal(K.marchWhen(m, 0.9), 76 * MIN, 'seven tenths into the last hex'); assert.equal(K.marchWhen(m, -1), 0); assert.equal(K.marchWhen(m, 9), 100 * MIN);
  for (let i = 0; i <= 200; i++) { const s = i / 200, t = K.marchWhen(m, s); assert.ok(K.marchShare(m, t) >= s - 1e-9 && (t === 0 || K.marchShare(m, t - 2) < s), `at ${s}`); }
  for (const bad of [null, {}, { at: [5] }]) assert.equal(K.marchWhen(bad, 0.5), null); assert.equal(K.marchWhen(m, NaN), null);
});

test('the ladder: one level built, a tenth of the way by default; a level at 0, or with no number, sees nothing', () => {
  const E = SCHEMA.entries['warn.left']; assert.deepEqual([E.def, E.part, E.issue, E.secret], [[0.1], 'ca1', 856, undefined]);
  assert.deepEqual(W.WARN_LEVELS.map(l => l.l), W.WARN_LEVELS.map((_, i) => i + 1), 'in order, none left out'); assert.ok(W.WARN_LEVELS.length <= E.len[1]);
  const left = v => W.warnLeft(k => ({ 'warn.left': v })[k]);
  assert.deepEqual(left([0.1]), [0.1]); assert.deepEqual(left([0.1, 0.25]), [0.1], 'a share for a level that is not built counts for nothing');
  for (const v of [undefined, null, [], [0], ['x'], [2], [-1], 0.1]) assert.deepEqual(left(v), [0], JSON.stringify(v));
  assert.deepEqual([W.warnSees(1, 0.9, [0.1]), W.warnSees(1, 0.89, [0.1]), W.warnSees(1, 1, [0]), W.warnSees(0, 1, [0.1]), W.warnSees(2, 1, [0.1])], [true, false, false, false, false]);
  assert.deepEqual([W.warnNext(0, [0.1]), W.warnNext(0.9, [0.1]), W.warnNext(0, [0]), W.warnNext(0, [0.1, 0.3]), W.warnNext(0.7, [0.1, 0.3])], [0.9, null, null, 0.7, 0.9]);
});

test('border patrols cover a border hex: one stepped onto from the attacker’s own ground, or held in the field', () => {
  assert.deepEqual(['oe', 'oooe', 'he', 'eehe'].map(g => W.warnCover({ g })), [1, 1, 1, 1]);
  assert.deepEqual(['ee', 'oese', 'ote', 'ofe', 'e', '', undefined].map(g => W.warnCover({ g })), [0, 0, 0, 0, 0, 0, 0]);
  assert.equal(W.warnCover({ g: 'ee', held: true }), 1); assert.equal(W.warnCover({ g: 'ee', held: 'x' }), 0);
  /* and an attack may only set out so (functions/ca-march-core.js marchRules): on its way out every target is a border hex */
  for (const last of 'otehs') { const r = K.marchRules({ h: [1, 2, 3], g: 'o' + last + 'e', e: { ...(last === 'e' ? { 2: 'nB' } : {}), 3: 'nB' }, uid: 'nA' }); assert.equal(!r.why, W.warnCover({ g: 'o' + last + 'e' }) === 1, last); }
});

test('a warning holds what its level tells, and nothing else the server knows of the march', () => {
  const src = { sn: 5, c: 77, end: 99, f: 'nA', div: 'd1', b: 'b1', h: [1, 77], g: 'oe', units: [{ m: TANK }], size: 60, k: 'at', id: 'm1', nm: '1st Division', due: 'x' };
  assert.deepEqual(W.warnOf(1, src), { l: 1, sn: 5, c: 77, end: 99, f: 'nA' });
  for (const l of [0, 2, undefined, '1']) assert.throws(() => W.warnOf(l, src));
});

/* ── on a line of land of the Reach's own map: A's base on L[0], its land up to L[5]; B's from L[6] on, its base on L[10] ── */
const M = MS.regionMap(REG), N = M.cols * M.rows;
const L = (() => {
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (dist.get(c) === 10) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
  }
  throw new Error('no line of land');
})();
const HEX = L[6], OUT = L.slice(0, 7), OUTG = 'o'.repeat(6) + 'e';
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const at = (...uids) => Object.fromEntries(uids.map(u => [u, { t: T0, g: 'c' }]));
const nationDoc = rec => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army: 1 });
function world({ a = {}, b = {}, bDivs = {}, more = {} } = {}) {
  const side = (u, rec, divs, base, units) => ({ ['nations/' + u]: nationDoc(rec), ['caLedger/' + u]: ledger(units), ['caForces/' + u]: { div: divs, rs: {}, rv: 1, reg: REG, v: 1, t: 0 },
    ['caPublic/' + u]: { v: 1, t: 1, reg: REG, bases: [] }, [`caForces/${u}/bas/b1`]: { reg: REG, c: base, lv: 1, at: 0 } });
  return fakeDb({ ...side('nA', { name: 'Ardent', wars: at('nB', 'nC'), ...a }, { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 60)]) }, L[0], { [TANK]: 120 }),
    ...side('nB', { name: 'Brask', wars: at('nC'), ...b }, bDivs, L[10], { [RIFLE]: 400 }), ...side('nC', { name: 'Corvin' }, {}, L[10], { [TANK]: 200 }), ...more });
}
const get = (db, p) => db.store.get(p), mar = (db, id, u = 'nA') => get(db, `caForces/${u}/mar/${id}`);
const dues = (db, k) => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && (!k || d.k === k)).map(([p, d]) => ({ id: p.slice(6), ...d }));
const warned = (db, u) => Object.fromEntries([...db.store].filter(([p]) => p.startsWith(`caForces/${u}/wrn/`)).map(([p, d]) => [p.split('/').pop(), J(d)]));
/* every document of a nation, and the public ones, as they are */
const docsOf = (db, u) => J(Object.fromEntries([...db.store].filter(([p]) => p.split('/')[1] === u || p === 'caRegion/' + REG)));
const depart = (db, h = OUT, g = OUTG, { u = 'nA', d = 'd1', foe = 'nB', now = NOW, cfg = CONF } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: u, reg: REG, parts: OFF, cfg, now,
  q: MS.marchInput({ rv: get(db, 'caForces/' + u).rv, d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
const recall = (db, m, now) => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg: REG, parts: OFF, m, now }));
const run = async (db, now, { conf = CONF, roll = 0, dry = false } = {}) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, dice: () => roll, key: KEY }); if (!dry) for (const e of r.ev) if (e.why) throw new Error(e.k + ': ' + e.why); return r; };
const ground = (db, own, now) => db.runTransaction(tx => MS.groundAdd(tx, db, { reg: REG, parts: OFF, own, now }));
const battles = db => [...db.store].filter(([p]) => p.startsWith('caBattles/')).map(([, d]) => d);
const peace = db => { db.store.set('nations/nA', nationDoc({ name: 'Ardent', wars: at('nB', 'nC'), peace: { nB: NOW + 10 } })); db.store.set('nations/nB', nationDoc({ name: 'Brask', wars: at('nC'), peace: { nA: NOW + 20 } })); };

test('a march nobody has seen leaves nothing in the defender’s documents; then a warning of level 1, and no more', async () => {
  const db = world(), before = docsOf(db, 'nB'), r = await depart(db), m = mar(db, r.id), look = K.marchWhen(m, 0.9);
  assert.deepEqual(dues(db).map(d => [d.k, d.u, d.x, d.at]), [['warn', 'nA', r.id, look], ['arrive', 'nA', r.id, m.end]]);
  assert.deepEqual(docsOf(db, 'nB'), before, 'as it set out');
  await run(db, look - 1); assert.deepEqual(docsOf(db, 'nB'), before, 'nothing, right up to the moment the patrols see it');
  /* nor in anything another player may read: the march is named only in its own nation's documents and in those no client reads */
  const names = () => [...db.store].filter(([p, d]) => (p + JSON.stringify(d)).includes(r.id)).map(([p]) => p.replace(/[^/]+$/, '*').replace('nA/mar', 'nA/mar')).sort();
  assert.deepEqual([...new Set(names())], ['caDue/*', 'caForces/*', 'caForces/nA/mar/*'], 'caForces/*: A’s own army'); assert.equal(JSON.stringify([...db.store.keys()]).includes('nB/wrn'), false);
  const v = await run(db, look); assert.deepEqual(v.ev.map(e => [e.k, e.r]), [['warn', { seen: 1 }]]);
  assert.deepEqual(warned(db, 'nB'), { [r.id]: { reg: REG, v: get(db, `caForces/nB/wrn/${r.id}`).v, t: look, l: 1, sn: look, c: HEX, end: m.end, f: 'nA' } });
  const after = docsOf(db, 'nB'); for (const p of Object.keys(after)) if (p.includes('/wrn/')) delete after[p]; assert.deepEqual(after, before, 'and nothing else of its documents changed');
  assert.deepEqual(warned(db, 'nA'), {}); assert.deepEqual(warned(db, 'nC'), {});
});

test('nothing on the attacker’s own march says that it was seen, or that it is looked at', async () => {
  const seen = world(), a = await depart(seen), plain = world(), b = await depart(plain, OUT, OUTG, { cfg: { v: 9, vals: { ...VALS, 'warn.left': [0] } } }), look = K.marchWhen(mar(seen, a.id), 0.9);
  assert.deepEqual(dues(plain).map(d => d.k), ['arrive'], 'patrols off: no look, and nothing kept of one'); assert.equal('wn' in dues(plain)[0].d, false);
  const same = (x, y) => { const { due: _, ...p } = x, { due: __, ...q } = y; assert.deepEqual(p, q); };
  same(mar(seen, a.id), mar(plain, b.id)); await run(seen, look); await run(plain, look, { conf: { v: 9, vals: { ...VALS, 'warn.left': [0] } } }); same(mar(seen, a.id), mar(plain, b.id));
  assert.deepEqual(docsOf(seen, 'nA')['caForces/nA'], docsOf(plain, 'nA')['caForces/nA']);
  assert.deepEqual(J(dues(seen, 'arrive')[0].d.wn), { p: 0.9, sn: look, u: 'nB', l: 1 }, 'the server alone knows');
  const rules = read('firestore.rules'); assert.match(rules, /match \/caDue\/\{[a-z]+\} \{[^}]*allow read: if [^;]*admin/i, 'and no player reads a due event');
});

test('an attack that was seen is no surprise, and its warning goes as it arrives; unseen, it has the surprise', async () => {
  const db = world(), r = await depart(db), m = mar(db, r.id); await run(db, K.marchWhen(m, 0.9)); assert.equal(Object.keys(warned(db, 'nB')).length, 1);
  await run(db, m.end); assert.equal(battles(db).length, 1); assert.equal(battles(db)[0].su, undefined); assert.equal(battles(db)[0].sn, K.marchWhen(m, 0.9), 'the battle keeps when'); assert.deepEqual(warned(db, 'nB'), {}); assert.deepEqual([...dues(db, 'warn'), ...dues(db, 'arrive')], []);
  /* the server came late: the look and the arrival in one run, the look first */
  const late = world(), r2 = await depart(late), v = await run(late, m.end + 9 * MIN); assert.deepEqual(v.ev.map(e => e.k), ['warn', 'arrive']); assert.equal(battles(late)[0].su, undefined); assert.equal(battles(late)[0].p, battles(db)[0].p); assert.deepEqual(warned(late, 'nB'), {}); assert.ok(r2.id);
  /* patrols off: nobody looks */
  const off = { v: 9, vals: { ...VALS, 'warn.left': [0] } }, no = world(); await depart(no, OUT, OUTG, { cfg: off }); await run(no, m.end, { conf: off }); assert.equal(battles(no)[0].su, 0.2); assert.ok(battles(no)[0].p >= battles(db)[0].p);
});

test('the least there is: an attack one hex long, and a look due at the very moment of the arrival', async () => {
  const db = world(), one = [L[5], L[6]]; db.store.set('caForces/nA/bas/b1', { reg: REG, c: L[5], lv: 1, at: 0 });
  const r = await depart(db, one, 'oe'), m = mar(db, r.id), look = dues(db, 'warn')[0]; assert.equal(look.at, NOW + Math.ceil((m.end - NOW) * 0.9)); await run(db, look.at); assert.equal(warned(db, 'nB')[r.id].end, m.end);
  const due = world(), r2 = await depart(due), a = dues(due, 'arrive')[0], w = dues(due, 'warn')[0]; due.store.set('caDue/' + w.id, { ...get(due, 'caDue/' + w.id), at: a.at }); assert.ok(w.dep < a.dep, 'the look first');
  assert.deepEqual((await run(due, a.at)).ev.map(e => e.k), ['warn', 'arrive']); assert.equal(battles(due)[0].su, undefined); assert.ok(r2.id);
});

test('a move is never looked at; nor does anyone hear of an attack once there is peace', async () => {
  const db = world(); await depart(db, L.slice(0, 5), 'ooooo'); assert.deepEqual(dues(db).map(d => d.k), ['arrive']);
  const p = world(), r = await depart(p), m = mar(p, r.id); peace(p); const v = await run(p, K.marchWhen(m, 0.9)); assert.deepEqual(v.ev[0].r, { seen: 0 }); assert.deepEqual(warned(p, 'nB'), {});
  await run(p, m.end); assert.equal(mar(p, r.id).st, 'stop'); assert.deepEqual(warned(p, 'nB'), {});
  /* peace after it was seen: it stops, and the warning goes with it */
  const q = world(), r2 = await depart(q), m2 = mar(q, r2.id); await run(q, K.marchWhen(m2, 0.9)); peace(q); await run(q, m2.end); assert.equal(mar(q, r2.id).st, 'stop'); assert.deepEqual(warned(q, 'nB'), {}); assert.deepEqual(dues(q), []);
});

test('a target that is no border hex any more: the patrols see nothing, and it arrives unseen, with the surprise', async () => {
  /* C takes the last hex before it; A is at war with C too, so the march goes on */
  const db = world(), r = await depart(db), m = mar(db, r.id); await ground(db, { [L[5]]: 'nC' }, NOW + 5); await run(db, NOW + 5);
  const m2 = mar(db, r.id); assert.equal(m2.g, 'oooooee'); assert.ok(m2.end >= m.end); const before = docsOf(db, 'nB');
  await run(db, m2.end - 1); assert.deepEqual(docsOf(db, 'nB'), before, 'nothing in the defender’s documents, a moment before it arrives'); assert.deepEqual(dues(db, 'warn'), []);
  await run(db, m2.end); assert.deepEqual(warned(db, 'nB'), {}); assert.equal(battles(db)[0].su, 0.2); assert.equal('sn' in battles(db)[0], false);
});

test('ground that changes on the way: the look moves with the march, and a warning given says the new time', async () => {
  const db = world(), r = await depart(db), m = mar(db, r.id), w0 = dues(db, 'warn')[0];
  /* before it: a hex ahead is C's now, so the march is slower and is looked at later */
  await ground(db, { [L[4]]: 'nC' }, NOW + 5); await run(db, NOW + 5); const m1 = mar(db, r.id), w1 = dues(db, 'warn'); assert.ok(m1.end > m.end); assert.equal(w1.length, 1); assert.notEqual(w1[0].id, w0.id); assert.equal(w1[0].at, K.marchWhen(m1, 0.9)); assert.equal(dues(db, 'arrive')[0].d.wn.i, w1[0].id);
  /* after it: the last leg is A's own land and quicker (the target passed to A, then back) */
  await run(db, w1[0].at); assert.equal(warned(db, 'nB')[r.id].end, m1.end); assert.deepEqual(dues(db, 'warn'), []);
  const T = w1[0].at + 5; await ground(db, { [HEX]: 'nA' }, T); await run(db, T); const m2 = mar(db, r.id); assert.ok(m2.end < m1.end); assert.equal(m2.fo, 'nA');
  /* it is looked at again at once, and its target is A's own now: nobody is warned of it */
  assert.deepEqual(dues(db, 'warn').map(d => d.at), [T]); await run(db, T); assert.deepEqual(warned(db, 'nB'), {}); assert.deepEqual(dues(db, 'warn'), []);
  await run(db, m2.end); assert.equal(mar(db, r.id).k, 'mv'); assert.equal(battles(db).length, 0);
  /* a change that leaves its target alone: the new time, and no second look */
  const q = world(), r2 = await depart(q), k = mar(q, r2.id), long = [...k.at]; const seenAt = K.marchWhen(k, 0.9); await run(q, seenAt); const s0 = warned(q, 'nB')[r2.id]; assert.equal(s0.end, long[6]);
  await q.runTransaction(async tx => WS.warnShift(tx, { db: q, reg: REG, parts: OFF, now: seenAt + 1, state: new Map(), run: new Set(), add: () => assert.fail('no second look'), drop: () => assert.fail('nothing to drop') }, { u: 'nA', x: r2.id, d: dues(q, 'arrive')[0].d, m: { ...k, end: k.end + 7 }, look: false }));
  assert.deepEqual({ ...warned(q, 'nB')[r2.id], t: 0 }, { ...s0, t: 0, end: k.end + 7 }, 'the new time, and when it was seen as it was');
});

test('a target that passes to another nation at war with the attacker: the old one is warned no more, the new one is', async () => {
  const db = world(), r = await depart(db), m = mar(db, r.id), look = K.marchWhen(m, 0.9); await run(db, look); assert.deepEqual(Object.keys(warned(db, 'nB')), [r.id]);
  await ground(db, { [HEX]: 'nC' }, look + 5); await run(db, look + 5); await run(db, look + 5); assert.deepEqual(warned(db, 'nB'), {}); const w = warned(db, 'nC')[r.id]; assert.deepEqual([w.c, w.end, w.sn, w.f], [HEX, m.end, look + 5, 'nA']);
  await run(db, m.end); assert.deepEqual([warned(db, 'nB'), warned(db, 'nC')], [{}, {}]); assert.equal(battles(db)[0].d, 'nC'); assert.equal(battles(db)[0].su, undefined);
  /* one that is not at war with it: neither */
  const q = world({ a: { wars: at('nB') } }), r2 = await depart(q); await run(q, look); await ground(q, { [HEX]: 'nC' }, look + 5); await run(q, look + 5); await run(q, look + 5); assert.deepEqual([warned(q, 'nB'), warned(q, 'nC')], [{}, {}]); assert.ok(r2.id);
});

test('called back: the look is off, and a warning already given goes at once', async () => {
  const db = world(), r = await depart(db), look = K.marchWhen(mar(db, r.id), 0.9); await recall(db, r.id, NOW + 1000); assert.deepEqual(dues(db).map(d => d.k), ['arrive'], 'its way home alone'); assert.equal('wn' in (dues(db)[0].d || {}), false); await run(db, look); assert.deepEqual(warned(db, 'nB'), {});
  const q = world(), r2 = await depart(q); await run(q, look); assert.equal(Object.keys(warned(q, 'nB')).length, 1); await recall(q, r2.id, look + 1000); assert.deepEqual(warned(q, 'nB'), {}); assert.equal(mar(q, r2.id).st, 'back'); assert.deepEqual(dues(q, 'warn'), []);
});

test('a hex held in the field is covered whoever’s land it is; its holder is warned, and the land’s nation is not', async () => {
  const db = world(); db.store.set(`caHex/${REG}_${HEX}`, { reg: REG, c: HEX, u: 'nC', m: 'mc', t: T0 }); db.store.set('caForces/nC', { div: { e1: division(1, [slot(TANK, 80)], { mr: 'mc' }) }, rs: {}, rv: 1, reg: REG, v: 1, t: 0 });
  db.store.set('caForces/nC/mar/mc', { reg: REG, div: 'e1', b: 'b1', h: [L[7], HEX], g: 'oe', at: [T0, T0 + 9], end: T0 + 9, st: 'in', k: 'at', to: HEX, fo: 'nB', hd: true, v: 1, t: T0 });
  const r = await depart(db); await run(db, K.marchWhen(mar(db, r.id), 0.9)); assert.deepEqual([Object.keys(warned(db, 'nB')), Object.keys(warned(db, 'nC'))], [[], [r.id]]);
  await run(db, mar(db, r.id).end); assert.equal(battles(db)[0].d, 'nC'); assert.equal(battles(db)[0].su, undefined); assert.deepEqual(warned(db, 'nC'), {});
});

test('two attacks on one hex in a run: the second is put off, and what was seen of it goes with it', async () => {
  const db = world(); const a = await depart(db), foe = await (async () => { db.store.set('caForces/nC/bas/b1', { reg: REG, c: L[0], lv: 1, at: 0 }); db.store.set('caForces/nC', { div: { e1: division(1, [slot(TANK, 80)]) }, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }); db.store.set('nations/nC', nationDoc({ name: 'Corvin', wars: at('nB', 'nA') })); return depart(db, OUT, OUTG, { u: 'nC', d: 'e1', now: NOW + 1000 }); })();
  const m = mar(db, a.id), c = mar(db, foe.id, 'nC'); await run(db, K.marchWhen(c, 0.9)); assert.deepEqual(Object.keys(warned(db, 'nB')).sort(), [a.id, foe.id].sort());
  /* A takes the hex; C's attack, in the same run, is put off: it has A's division to fight now, which is warned of it in the next */
  const v = await run(db, c.end); const later = v.ev.find(e => e.r && e.r.later); assert.ok(later, JSON.stringify(v.ev)); assert.equal(mar(db, a.id).st, 'in'); assert.ok(m.end < c.end);
  assert.equal(dues(db, 'arrive').find(d => d.x === foe.id).d.wn.u, 'nB'); assert.deepEqual(Object.keys(warned(db, 'nB')), [foe.id]);
  await run(db, c.end + 10); assert.deepEqual([warned(db, 'nA'), warned(db, 'nB')], [{}, {}]); const b = battles(db).find(x => x.a === 'nC' && x.d === 'nA'); assert.ok(b, 'fought with the division that took it'); assert.equal(b.su, undefined, 'which stood there and saw it');
});

test('a march gone with its nation, a look nobody needs, and a nation the game plays', async () => {
  const db = world(), r = await depart(db), m = mar(db, r.id), look = K.marchWhen(m, 0.9); await run(db, look); db.store.delete('caForces/nA/mar/' + r.id); await run(db, m.end, { dry: true }); assert.deepEqual(warned(db, 'nB'), {}, 'no warning of a march that is no more');
  const q = world(), r2 = await depart(q); q.store.delete('caForces/nA/mar/' + r2.id); assert.deepEqual((await run(q, look)).ev[0].r, { over: true }); assert.deepEqual(warned(q, 'nB'), {});
  const w = { n: 0, set() { this.n++; }, delete() { this.n++; } }; WS.warnSet(w, db, { reg: REG, parts: OFF, W: { u: 'npc-forbidden-1', l: 1, sn: 1 }, x: 'm1', c: 1, end: 2, f: 'nA', now: 3 }); WS.warnClear(w, db, { u: 'npc-forbidden-1' }, 'm1'); WS.warnSet(w, db, { reg: REG, parts: OFF, W: {}, x: 'm1', c: 1, end: 2, f: 'nA', now: 3 }); assert.equal(w.n, 0);
});

test('dark: a real region refuses a look and a warning while ca1 is off', async () => {
  const w = { create: () => assert.fail('created'), set: () => assert.fail('set') }, db = world();
  assert.throws(() => R.dueAdd(w, db, { reg: 'meridian', parts: OFF, k: 'warn', at: NOW, now: NOW, u: 'nA', x: 'm1' }), e => code(e) === 'ca_off');
  assert.throws(() => WS.warnSet(w, db, { reg: 'meridian', parts: OFF, W: { u: 'nB', l: 1, sn: 1 }, x: 'm1', c: 1, end: 2, f: 'nA', now: 3 }), e => code(e) === 'ca_off');
  /* and whoever asks the resolver is not told that a march was looked at */
  assert.match(read('functions/index.js'), /n: r\.ev\.filter\(e => e\.k !== 'warn' &&[^)]*\)\.length/);
  /* the module rule: what the marches' handlers import imports neither them nor the resolver */
  for (const f of ['ca-warnings', 'ca-warn-due']) assert.doesNotMatch(read(`functions/${f}.js`), /from '\.\/ca-resolver\.js'/); assert.doesNotMatch(read('functions/ca-warnings.js'), /from '\.\/ca-march-due\.js'/); assert.doesNotMatch(read('functions/ca-warn-core.js'), /^import /m);
});

/* ── the page ── */
const lazyOf = name => { const w = {}; vm.runInNewContext(read(`game/lazy/${name}.js`), { window: w, console }); return w.EdictumLazy[name]; };
const core = lazyOf('camarchcore')({});
const HEX_R = 10, HEX_W = Math.sqrt(3) * HEX_R, COLS = 40, ROWS = 30, PN = COLS * ROWS;
const MAP = { N: PN, COLS, ROWS, cx: Array.from({ length: PN }, (_, i) => HEX_W * (i % COLS + ((Math.floor(i / COLS) & 1) ? 1 : 0.5))), cy: Array.from({ length: PN }, (_, i) => HEX_R + 1.5 * HEX_R * Math.floor(i / COLS)) };
const cell = (r, c) => r * COLS + c, near = (x, r) => Array.from({ length: PN }, (_, c) => c).filter(c => K.marchDist(x, c, COLS) <= r);
/* the page part and its lazy page, on stand-ins for the game */
function page({ here = true, warns = {}, divs = {}, bases = [], marches = [], own = [], guard = false, war3 = true, truce = 0, war = true, hidden = false, now = Date.now(), ready = true, dock = '', me = null, push = 'on', reg = 'forbidden', kept = {} } = {}) {
  const T = { owner: Array.from({ length: PN }, () => -1), byId: { me: 0, foe: 1 }, list: [{ id: 'me' }, { id: 'foe' }] }; for (const c of own) T.owner[c] = 0;
  const H = { layers: [], ctl: [], leg: [], tip: [], top: [], pan: [], click: [], change: [] }, asks = [], told = [], asks2 = { me }, listens = [], drawn = [], opts = { 'mp-guard': guard }, mods = {}, S = { nation: { loc: [0, 0] }, uid: 'me', view: 'map', mpMode: '', mode: 'world' };
  const cb = {}; S.db = { collection: path => { const q = { path, as: n => { q.n = n; return q; }, onSnapshot: f => { listens.push(q); cb.wrn = f; return () => { q.off = true; }; } }; return q; } };
  const box = { S, OBS: false, PV: false, REG: { id: reg }, MAP, MAP_FONT: 'f', mapTW: (g, t) => t.length * 6, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), PUSH: { st: push }, pushCheck: () => drawn.push('push'), NVX_PIN: {}, UX_SETTINGS: [], ntfSection: () => '<section id="set-notif"></section>', refreshBell: () => drawn.push('bell'), render: () => drawn.push('page'),
    notifItems: () => ({ pin: [{ k: 'old', txt: 'x' }], ev: [] }), localStorage: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, HEX_W, HEX_R, NEAR_Z: 5, LZ_API: {}, CDV: { army: ready ? { div: divs } : null, head: {} }, CMR: { all: new Map(marches.map(m => [m.id, m])) }, CAB: { mine: bases },
    caHere: () => here, caCfg: k => SCHEMA.entries[k] && SCHEMA.entries[k].def, cellOf: () => 5, mapOpt: (k, d) => (k in opts ? opts[k] : d), setMapOpt: (k, v) => { opts[k] = v; }, wr3On: () => war3, centerMain: (...a) => drawn.push(['center', ...a]), redrawMaps: () => drawn.push('map'), mapNews: () => drawn.push('news'),
    lzMod: k => mods[k] || null, esc: s => String(s).replace(/</g, '&lt;'), fmtDur: ms => Math.ceil(ms / MIN) + ' min', peaceWhen: t => 'T' + Math.round((t - now) / MIN), placePhrase: c => 'near ' + c, nameOf: id => (id === 'foe' ? 'Brask' : id), warWith: () => ({ war, direct: war, truceUntil: truce }), enemies: () => (war ? [{ id: 'foe' }] : []),
    territory: () => T, myId: () => 'me', hexPath: (g, c) => g.hexes.push(c), hexFill: (g, c) => g.fills.push(c), edgeList: (g, cells, f) => g.edges.push(cells.filter(c => f(c, -1)).length),
    MAP_LAYERS: { push: l => H.layers.push(l) }, MAP_CONTROLS: { push: f => H.ctl.push(f) }, MAP_LEGEND: { push: f => H.leg.push(f) }, MAP_TIP: { push: f => H.tip.push(f) }, mprDock: () => dock, MAP_PANEL: { push: f => H.pan.push(f) },
    shell: () => 'x', setTimeout: (f, ms) => { box.timer = [f, ms]; return 1; }, clearTimeout: () => {}, document: { hidden, addEventListener: (k, f) => H[k].push(f) },
    window: { claude: { use: async n => (n === 'civic' ? { request: async d => { told.push(J(d)); if (asks2.err) throw new Error(asks2.err); return { ok: true, me: asks2.me = { on: true, q: [22, 8], z: '', ...asks2.me, ...d, op: undefined, ...(d.q === 0 ? { q: null } : {}) } }; } } : { caResolve: async () => { asks.push(1); } }) } }, Date, console };
  vm.runInNewContext(read('game/parts/js/2026-12-27-ca-warnings.js') + '\nthis.CWN=CWN;this.cwnTick=cwnTick;this.shell=shell;this.grab=cwnGrab;this.notifItems=notifItems;this.ntfSection=ntfSection;', box); H.top.push(() => box.mprDock());
  Object.assign(mods, { camarchcore: core, cadivcore: {}, cadivs: { layout: () => ({ divs }), baseOf: d => bases.find(b => b.id === d.b) || null } }); mods.cawarn = lazyOf('cawarn')(box.LZ_API.cawarn());
  box.shell(); if (cb.wrn) cb.wrn({ docs: Object.entries(warns).map(([id, d]) => ({ id, data: () => d })) });
  const canvas = () => { const g = { hexes: [], fills: [], edges: [], n: 0 }; for (const k of ['save', 'restore', 'beginPath', 'clip', 'fill', 'moveTo', 'lineTo', 'setLineDash']) g[k] = () => {}; g.stroke = () => g.n++; return g; };
  return { box, S, T, H, asks, told, asks2, kept, listens, drawn, opts, mods, cb, text: (l, ...a) => l.map(f => f(...a) || '').join(''), plain: h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    draw: () => { const g = canvas(); for (const l of H.layers.filter(l => l.stage === 'over')) l.draw({ g, s: 1, x0: 0, y0: 0, x1: 9999, y1: 9999, T, first: true, draft: false, col: { ink: 'i', sheet: 's', down: 'd' } }); return g; } };
}
const T9 = () => Date.now(), warn = (c, end, more = {}) => ({ reg: 'forbidden', l: 1, sn: 1, c, end, f: 'foe', ...more });

test('the page follows the nation’s own warnings, and nothing else; none where ca1 is off', () => {
  const P = page({ warns: { m1: warn(50, T9() + 9 * MIN), m2: warn(60, T9() + 9 * MIN, { reg: 'meridian' }), m3: warn(-1, 5), m4: { reg: 'forbidden', c: 'x' } } });
  assert.deepEqual(P.listens.map(q => [q.path, q.n]), [['caForces/me/wrn', 'ca.warnings']]); assert.deepEqual([...P.box.CWN.all.keys()], ['m1'], 'of this region, and whole'); assert.ok(P.drawn.includes('news'));
  P.box.shell(); assert.equal(P.listens.length, 1, 'once'); const D = page({ here: false }); assert.equal(D.listens.length, 0); for (const l of [D.H.ctl, D.H.leg]) assert.equal(D.text(l), ''); assert.equal(D.text(D.H.top, {}), ''); assert.equal(D.text(D.H.tip, { kind: 'main', cell: 50 }), ''); assert.deepEqual(D.draw().hexes, []);
  assert.match(read('game/parts/js/2026-12-27-ca-warnings.js'), /const on=!!\(S\.db&&S\.nation&&S\.uid&&REG&&caHere\('ca1'\)&&!OBS&&!PV\)/);
});

test('the card: every warning, the soonest first, with the hex, the time and whose they are, and what is not known; the ring, the hover and the key', () => {
  const t = T9(), P = page({ now: t, warns: { a: warn(60, t + 30 * MIN), b: warn(50, t + 12 * MIN), c: warn(70, t - MIN) } }), h = P.text(P.H.top, {}), s = P.plain(h);
  assert.match(s, /^Troops are coming Brask is coming to your hex near 70: there any moment now\. Show Brask is coming to your hex near 50: there at T12, in 12 min\. Show Brask is coming to your hex near 60: there at T30, in 30 min\. Show Your border patrols have seen them\. They cannot tell what is coming, or how much of it\.$/);
  assert.match(h, /data-ca="ca1" aria-labelledby="cwn-h"/); assert.match(h, /aria-label="Show the hex near 50 on the map"/); assert.doesNotMatch(h, /undefined|NaN|null/);
  assert.deepEqual(P.draw().hexes, [70, 50, 60]); assert.match(P.text(P.H.tip, { kind: 'main', cell: 50 }), /Troops of Brask are coming here: there at T12/); assert.equal(P.text(P.H.tip, { kind: 'visit', cell: 50 }), ''); assert.equal(P.text(P.H.tip, { kind: 'main', cell: 51 }), ''); assert.match(P.text(P.H.leg), /Troops are coming to this hex/);
  assert.equal(P.box.grab(), 'Troops are coming · open for where and when', 'the folded sheet on a phone'); assert.equal(page().box.grab(), ''); assert.match(read('game/parts/js/0700-income-forecast.js'), /const mapxTitle=o=>o\?'Hide details':cwnGrab\(\)\|\|/);
  /* it leads the other alerts, and leaves them as they are without one */
  const atWar = '<div class="mpr-dock"><p>At war</p></div>'; assert.match(page({ dock: atWar, warns: { a: warn(50, t + MIN) } }).box.mprDock(), /^<div class="mpr-dock"><section [^]*Troops are coming[^]*<\/section><p>At war<\/p><\/div>$/); assert.equal(page({ dock: atWar }).box.mprDock(), atWar);
  /* many, and one with peace made since, and one the server never saw to */
  assert.match(page({ warns: Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['w' + i, warn(50 + i, t + (i + 1) * MIN)])) }).mods.cawarn.panel(), /And 3 more\./);
  assert.equal(page({ truce: t + 9e9, warns: { a: warn(50, t + MIN) } }).mods.cawarn.panel(), ''); assert.equal(page({ warns: { a: warn(50, t - 40 * MIN) } }).mods.cawarn.panel(), '');
  const off = page({ war3: false, warns: { a: warn(50, t + MIN) } }); assert.deepEqual(off.draw().hexes, [], 'the map’s War switch hides the ring'); assert.match(off.text(off.H.top, {}), /Troops are coming/, 'and never the card');
  const click = { target: { closest: q => (q === '[data-act="cwn-show"]' ? { dataset: { c: '50' } } : null) }, preventDefault() {} }; for (const f of P.H.click) f(click); assert.ok(P.drawn.some(d => d[0] === 'center' && d[1] === 50));
});

test('at war with another player’s nation the page asks the server to look, once a minute; hidden or at peace it does not', async () => {
  const wait = () => new Promise(r => setImmediate(r)), P = page(); await wait(); assert.equal(P.asks.length, 1); assert.ok(P.box.timer[1] <= 60000); P.box.timer[0](); await wait(); assert.equal(P.asks.length, 1, 'not again within the half minute'); P.box.CWN.asked -= 60000; P.box.timer[0](); await wait(); assert.equal(P.asks.length, 2);
  for (const o of [{ war: false }, { hidden: true }, { here: false }]) { const Q = page(o); await wait(); assert.equal(Q.asks.length, 0, JSON.stringify(o)); }
  /* and right after a warning's time has come, so the card does not stay */
  const Z = page({ warns: { a: warn(50, T9() + 5000) } }); assert.ok(Z.box.timer[1] > 5000 && Z.box.timer[1] <= 6600);
});

/* ── how a warning reaches the player on the page (#859; the server's half: test/ca-warn-tell.test.mjs) ── */
const until = async f => { for (let i = 0; i < 50 && !f(); i++) await new Promise(r => setImmediate(r)); };
test('the bell: a pinned notice for each, whose words do not change as the time passes; the menu counts them on the map', () => {
  const t = T9(), P = page({ now: t, warns: { a: warn(60, t + 30 * MIN), b: warn(50, t + 12 * MIN) } }), pins = now => J(P.box.notifItems(now).pin), l = pins(t);
  assert.deepEqual(l.map(x => [x.k, x.kl, x.go, x.dl, x.cn]), [['cwn', 'War office', 'map', 'hex:50', 2], ['cwn', 'War office', 'map', 'hex:60', undefined], ['old', undefined, undefined, undefined, undefined]], 'the soonest first, before the others');
  assert.equal(l[0].txt, 'Troops of Brask are coming to your hex near 50: there at T12.'); assert.deepEqual(pins(t + 5 * MIN), l); assert.deepEqual(pins(t + 13 * MIN), l, 'the same words, so it is new only once');
  const N = P.box.NVX_PIN.cwn; assert.deepEqual([J(N(l[0])), N(l[1]), J(N({ cn: 1 }))], [[2, '2 attacks on their way to your land'], null, [1, 'an attack on its way to your land']]); assert.ok(P.drawn.includes('bell'), 'at once');
  const many = page({ now: t, warns: Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['w' + i, warn(50 + i, t + (i + 1) * MIN)])) }), m = J(many.box.notifItems(t).pin); assert.equal(m.length, 7); assert.equal(m[5].txt, '3 more attacks are on the way to your land.');
  for (const o of [{}, { here: false, warns: { a: warn(50, t + MIN) } }]) assert.deepEqual(J(page(o).box.notifItems(t).pin), [{ k: 'old', txt: 'x' }]);
});
/* a picture of the map, s its scale: the colours, places and words of what is drawn on it */
function picture(P, { s = 2, boxes = [], first = true, draft = false } = {}) {
  const g = { lines: [], fills: [], texts: [] }; let cur = []; for (const k of ['save', 'restore', 'closePath', 'setLineDash', 'roundRect', 'rect']) g[k] = () => {};
  g.beginPath = () => { cur = []; }; g.moveTo = g.lineTo = (x, y) => cur.push([x, y]); g.stroke = () => g.lines.push([g.strokeStyle, cur]); g.fill = () => g.fills.push([g.fillStyle, cur]); g.fillText = (t, x, y) => g.texts.push([t, x, y]);
  const M = { g, s, ox: 0, oy: 0, x0: 0, y0: 0, x1: 9999, y1: 9999, w: 1600, h: 1200, T: P.T, first, draft, boxes, col: { ink: 'i', sheet: 's', down: 'd' }, scr: c => [MAP.cx[c] * s, MAP.cy[c] * s], off: (x, y) => x < -30 || y < -30 || x > 1630 || y > 1230 };
  for (const st of ['screen', 'top']) for (const l of P.H.layers.filter(l => l.stage === st)) l.draw(M); return { g, M, last: P.mods.cawarn.drawn() };
}
test('the red arrow: it ends at the hex, comes from the side of the attacker’s own land, and has the time beside it', () => {
  const t = T9(), hex = cell(12, 20), P = page({ now: t, warns: { a: warn(hex, t + 12 * MIN), b: warn(hex, t + 40 * MIN), c: warn(cell(20, 5), t + 60 * MIN) } }); for (let r = 0; r < 30; r++) for (let c = 26; c < 40; c++) P.T.owner[cell(r, c)] = 1;
  const { g, last } = picture(P), [x, y] = [MAP.cx[hex] * 2, MAP.cy[hex] * 2], A = last.arrows.find(a => a.c === hex);
  assert.equal(last.arrows.length, 2, 'one for each attacker of a hex'); assert.equal(A.n, 2); assert.ok(A.s[0] > x + 30 && Math.abs(A.s[1] - y) < 20, 'from the east, where its land is'); assert.ok(Math.hypot(A.e[0] - x, A.e[1] - y) <= 8);
  assert.deepEqual(J(last.times.map(q => q.t)), ['Attack T12 · 12 min (×2)', 'Attack T60 · 60 min']); assert.ok(g.fills.some(f => f[0] === 'd' && f[1].length === 3), 'a solid red head'); assert.ok(g.lines.some(l => l[0] === 'd') && !g.lines.some(l => l[0] === undefined));
  assert.match(P.text(P.H.leg), /An attack on its way, with the time it is there \(it points from their nation’s side\)/);
  /* zoomed out the time alone; clear of a name where there is room; the War switch hides it; an attacker with no land comes from above */
  assert.deepEqual(J(picture(P, { s: 0.5 }).last.times.map(q => q.t)), ['T12 (×2)', 'T60']); const first = picture(P).last.times[0].r, away = picture(P, { boxes: [{ ...first }] }).last.times[0].r; assert.ok(away.x !== first.x || away.y !== first.y);
  assert.equal(picture(page({ war3: false, warns: { a: warn(hex, t + MIN) } })).last.arrows.length, 0); const none = picture(page({ warns: { a: warn(hex, t + MIN) } })).last.arrows[0]; assert.ok(Math.abs(none.s[0] - x) < 1 && none.s[1] < y - 30);
  /* two attackers of one hex, from the same side, are drawn apart, each with its time */
  const two = page({ now: t, warns: { a: warn(hex, t + 12 * MIN), b: warn(hex, t + 13 * MIN, { f: 'other' }) } }), q = picture(two).last; assert.equal(q.arrows.length, 2); assert.ok(Math.hypot(q.arrows[0].s[0] - q.arrows[1].s[0], q.arrows[0].s[1] - q.arrows[1].s[1]) > 25); assert.equal(q.times.length, 2);
  /* never on another nation's page, a poster or a picture to share */
  for (const l of P.H.layers) assert.deepEqual([...l.kinds], ['main']); assert.deepEqual(picture(page({ here: false, warns: { a: warn(hex, t + MIN) } })).g.lines, []);
});
test('Settings: the choices, asked for once and changed one at a time, on this player’s own nation', async () => {
  /* at war the page has told this device's own time zone, whichever it is where the test runs (GitHub: UTC) */
  const Z = Intl.DateTimeFormat().resolvedOptions().timeZone, P = page({ me: { z: 'Asia/Tokyo' } }); let h = P.box.ntfSection(); assert.match(h, /^<section id="set-notif"><\/section><section class="sg-card" id="set-warn" data-ca="ca1">/); await until(() => P.box.CWN.me); assert.deepEqual(P.told.at(-1), { op: 'caWarnMe' });
  h = P.box.ntfSection(); const s = P.plain(h); assert.match(s, /Send a notification to my devices/); assert.match(s, /Notifications are on for this device/); assert.match(h, /value="22" selected/); assert.match(h, /value="8" selected/); assert.ok(s.includes(Z), 'the zone of this device: ' + Z); assert.match(s, /In the Forbidden Reach nothing is sent/); assert.doesNotMatch(h, /undefined|NaN|null/); assert.equal((h.match(/<option/g) || []).length, 46, 'never the same hour twice');
  const n = P.told.length; P.box.ntfSection(); assert.equal(P.told.length, n, 'once'); const set = async (k, o) => { for (const f of P.H.change) f({ target: { dataset: { cwnMe: k }, ...o } }); await until(() => !P.box.CWN.busy); return P.told.at(-1); };
  assert.deepEqual(await set('a', { value: '23' }), { op: 'caWarnMe', q: [23, 8] }); assert.deepEqual(await set('b', { value: '6' }), { op: 'caWarnMe', q: [23, 6] }); assert.deepEqual(await set('q', { checked: false }), { op: 'caWarnMe', q: 0 });
  assert.doesNotMatch(P.box.ntfSection(), /<select/); assert.deepEqual(await set('q', { checked: true }), { op: 'caWarnMe', q: [22, 8] }); assert.deepEqual(await set('on', { checked: false }), { op: 'caWarnMe', on: false }); assert.doesNotMatch(P.box.ntfSection(), /<select|on for this device/);
  P.asks2.err = 'Not now.'; await set('on', { checked: true }); assert.match(P.box.ntfSection(), /role="alert">Not now\. <button[^>]*data-act="cwn-me"/); assert.match(page({ push: 'off', me: {} }).mods.cawarn.card(), /Asking the War office/);
  const O = page({ push: 'off', reg: 'meridian' }); O.box.ntfSection(); await until(() => O.box.CWN.me); assert.match(O.box.ntfSection(), /data-act="sl-push-on"/); assert.match(O.plain(O.box.ntfSection()), /Letters by post, below, can tell you by email too/);
  const K = page({ war: false, me: { z: 'Asia/Tokyo' } }); K.box.ntfSection(); await until(() => K.box.CWN.me); assert.match(K.plain(K.box.ntfSection()), /Asia\/Tokyo/, 'in peace, the zone the server keeps');
  const D = page({ here: false }); assert.equal(D.box.ntfSection(), '<section id="set-notif"></section>'); assert.equal(D.box.UX_SETTINGS[0].when(), false); assert.equal(P.box.UX_SETTINGS[0].when(), true); assert.match(read('game/parts/js/0540-stamps-that-mean-something-the-reach.js'), /for\(const x of UX_SETTINGS\)if\(!x\.when\|\|x\.when\(\)\)add/);
  assert.match(read('game/parts/js/0800-letters-by-post.js'), /ML_KINDS\.filter\(\(\[k\]\)=>k!=='warn'\|\|caHere\('ca1'\)\)/);
});
test('at war the page tells the server its time zone once, and again only when the device is somewhere else', async () => {
  const kept = {}, zones = P => P.told.filter(d => d.z), P = page({ kept }), Z = Intl.DateTimeFormat().resolvedOptions().timeZone; await until(() => kept['edictum.cwn.z']); assert.deepEqual(zones(P), [{ op: 'caWarnMe', z: Z }]);
  const Q = page({ kept }); await until(() => Q.asks.length); assert.deepEqual(zones(Q), [], 'not again on the next visit'); kept['edictum.cwn.z'] = 'me|forbidden|Asia/Tokyo'; const R2 = page({ kept }); await until(() => zones(R2).length); assert.equal(zones(R2).length, 1);
  for (const o of [{ war: false }, { here: false }, { hidden: true }]) { const X = page(o); await new Promise(r => setImmediate(r)); assert.deepEqual(X.told, [], JSON.stringify(o)); }
});

/* a small seeded generator, so a failure can be made again */
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
test('the Home Guard layer hatches the very hexes for which the battle finds no division: 120 nations made at random', () => {
  const r = rnd(856), int = n => Math.floor(r() * n), mcfg = K.marchCfg(k => SCHEMA.entries[k] && SCHEMA.entries[k].def), CATS = MS.MARCH_CAT, models = [RIFLE, TANK, ...Object.keys(CATS).filter((_, i) => i % 17 === 0)].filter(m => CATS[m]);
  let some = 0, held = 0;
  for (let i = 0; i < 120; i++) {
    const bases = Array.from({ length: 1 + int(2) }, (_, k) => ({ id: 'b' + k, c: cell(3 + int(24), 3 + int(34)) })), own = near(cell(15, 20), 8 + int(7)), marches = [], divs = {}, list = [];
    for (let k = 0; k < int(5); k++) {
      const id = 'e' + k, d = { n: k + 1, b: 'b' + int(3), s: Array.from({ length: 1 + int(2) }, () => slot(models[int(models.length)], int(4) ? 1 + int(40) : 0)) };
      if (!int(3)) { const to = own[int(own.length)], st = ['go', 'in', 'back', 'stop'][int(4)], m = { id: 'm' + k, div: id, h: [to === own[0] ? own[1] : own[0], to], at: [T0, T0 + 9], end: T0 + 9, sc: 0, st, k: int(2) ? 'mv' : 'at', to, ...(st === 'in' && int(2) ? { hd: true } : {}) }; d.mr = m.id; marches.push(m); }
      divs[id] = d;
    }
    const P = page({ divs, bases, marches, own, guard: true }), V = P.mods.cawarn.cover(P.T); assert.equal(V.own, own.length);
    const D = { divs: Object.fromEntries(Object.entries(divs).map(([id, d]) => [id, { units: K.marchUnits(d.s, CATS) }])) };
    for (const to of own) { const who = FT.defendersOf({ D, army: { div: divs }, bases, to, cols: COLS, atk: { h: [to + 1, to], end: NOW }, moves: marches.filter(m => m.st !== 'go'), at: NOW, rest: 1, mcfg }); assert.equal(V.open.has(to), who.length === 0, `nation ${i}, hex ${to}: ${JSON.stringify(who)}`); list.push(who.length); }
    if (V.open.size && V.open.size < V.own) some++; if (marches.some(m => m.st === 'in' && (m.hd || m.k === 'mv') && !V.open.has(m.to))) held++;
    assert.deepEqual(P.draw().fills.sort((a, b) => a - b), [...V.open].sort((a, b) => a - b), 'and it draws them all');
  }
  assert.ok(some >= 20 && held >= 8, `${some} of 120 with both kinds, ${held} with a hex held in the field`);
});

test('the layer: a tick box that starts off, the key, the hover and the panel; nothing before the army is known', () => {
  const own = near(cell(15, 20), 9), bases = [{ id: 'b1', c: cell(15, 12) }], divs = { d1: { n: 1, b: 'b1', s: [slot(RIFLE, 5)] } }, P = page({ own, bases, divs });
  assert.match(P.text(P.H.ctl), /data-mp-opt="guard"> Home Guard alone<\/label>/); assert.match(P.text(P.H.ctl), /title="[^"]*no division of yours can defend/); assert.deepEqual(P.draw().fills, []); assert.equal(P.text(P.H.pan, {}), ''); assert.equal(P.text(P.H.leg), '');
  P.opts['mp-guard'] = true; const V = P.mods.cawarn.cover(P.T), far = [...V.open][0], close = own.find(c => !V.open.has(c)); assert.ok(V.open.size > 0 && V.open.size < own.length); assert.match(P.text(P.H.ctl), /checked/); assert.match(P.text(P.H.leg), /with only your Home Guard to defend it/);
  assert.equal(P.text(P.H.tip, { kind: 'main', cell: far }), 'Only your Home Guard defends this hex'); assert.equal(P.text(P.H.tip, { kind: 'main', cell: close }), 'A division of yours can defend this hex'); assert.equal(P.text(P.H.tip, { kind: 'main', cell: 0 }), '');
  assert.match(P.plain(P.text(P.H.pan, { cell: null, sel: null })), new RegExp(`^Who can defend it Your divisions can defend ${own.length - V.open.size} of your ${own.length} hexes\\. On the other ${V.open.size}, hatched on the map, your Home Guard is alone\\.$`));
  assert.match(P.text(P.H.pan, { cell: far }), /Only your Home Guard defends this hex: no division/); assert.match(P.text(P.H.pan, { cell: close }), /A division of yours can defend this hex\./); assert.match(P.text(P.H.pan, { cell: 0 }), /Your divisions can defend/, 'land that is not its own chosen: the whole nation'); assert.equal(P.text(P.H.pan, { cell: 0, sel: 'foe' }), ''); assert.equal(P.text(P.H.pan, { cell: null, sel: 'foe' }), '');
  assert.match(page({ own, guard: true }).mods.cawarn.guardPanel({}), /No division of yours can defend any hex of yours/); assert.match(page({ own: near(cell(15, 12), 3), bases, divs, guard: true }).mods.cawarn.guardPanel({}), /can defend every hex of yours/);
  const W0 = page({ own, bases, divs, guard: true, ready: false }); assert.deepEqual(W0.draw().fills, []); assert.equal(W0.text(W0.H.pan, {}), '');
  for (const l of P.H.layers) assert.deepEqual(J(l.kinds), ['main'], 'never on another nation’s page or a poster');
});
