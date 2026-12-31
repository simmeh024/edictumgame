// Base sieges, and when a base falls (#832; docs/ca-sieges.md; ideas 48, 474, 471 and 457 in the private design document).
// This checks that:
//   - the rules: a siege's hours by the base's level, never below 0.6 of them; the base's own defence, the survivors' rest and
//     what a ruin costs; which base a division goes to, and which divisions fall with the reserve;
//   - an attack that wins a base's hex besieges it: the land waits, whatever the war is for, and so does its place in the cap;
//   - a relief battle the defender wins ends the siege, and the besiegers go home; a third nation that takes the hex does not
//     take the siege over;
//   - the siege ends when its last division leaves, by order home or marched on, and goes on while another stays;
//   - its time up, the best of the besiegers storms at no readiness point; the last stand is whoever is in the base, dug in,
//     rested or not, or the Home Guard; held, the besiegers go home; over with the war, they go home without a battle;
//   - a base that falls: its divisions go to the nearest base with room, or to the capital; its reserve falls; its orders and
//     refits give back what they do; its buildings, its upgrade and its place in the summary are gone; a ruin is left;
//   - the land passes as any hex won, and not in a raid;
//   - a ruin is raised again once, at half price, with no starter, and takes in the divisions at the capital;
//   - the page: what each side is told, whose ruin may be raised where, and what is due;
//   - dark: a real region refuses while ca1 is off.
// node --test test/ca-siege.test.mjs (in test:fx); in the browser: test/ca-siege-e2e.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-siege-core.js';
import * as SH from '../functions/ca-siege-hold.js';
import * as SD from '../functions/ca-siege-due.js';
import * as SO from '../functions/ca-siege.js';
import * as B from '../functions/ca-bases.js';
import * as BL from '../functions/ca-base-levels.js';
import * as FT from '../functions/ca-fight.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import { moveWhy } from '../functions/ca-muster-day.js';
import { ledgerCount, ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), REG = 'forbidden', T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000, H = 3600000;
/* made-up numbers: siege.fort and siege.rest have no public value */
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN, 'battle.dig': 0.3, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5 };
const CONF = { v: 9, vals: VALS };
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const RIFLE = 'boltRifle', TANK = 'landship';
/* the Reach's clock runs four times as fast */
const REACH = 4;

/* a line of land on the Reach's own map: A's base on L[0], B's on L[6], B's others further on */
const M = MS.regionMap(REG), N = M.cols * M.rows;
const L = (() => {
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (dist.get(c) === 14) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
  }
  throw new Error('no line of land');
})();
const HEX = L[6], NEXT = L[7];
const slot = (m, c, more = {}) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0, ...more });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const nationDoc = rec => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army: 1 });
const at = (...uids) => Object.fromEntries(uids.map(u => [u, { t: T0, g: 'c' }]));
const base = (c, lv, more = {}) => ({ reg: REG, c, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv, at: 0, n: 1, pay: 'cbAAAAAAAAAA', ...more });
/* A at war with B and C, B with C. B's bases: b1 on HEX (level 3 unless told), and those of more */
function world({ a = {}, b = {}, c = {}, aDivs, bDivs, bArmy = {}, cDivs, lv = 3, b1 = {}, more = {}, units = { [RIFLE]: 900 } } = {}) {
  const side = (u, rec, divs, bs, us, army = {}) => ({ ['nations/' + u]: nationDoc(rec), ['caLedger/' + u]: ledger(us), ['caForces/' + u]: { div: divs, rs: {}, rv: 1, reg: REG, v: 1, t: 0, ...army }, [`caForces/${u}/bas/b1`]: bs });
  return fakeDb({
    ...side('nA', { name: 'Ardent', wars: at('nB', 'nC'), ...a }, aDivs || { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]) }, base(L[0], 5, { nm: 'Fort Vigil', w: 'Vigil' }), { [TANK]: 120 }),
    ...side('nB', { name: 'Brask', wars: at('nC'), ...b }, bDivs || {}, base(HEX, lv, b1), units, bArmy),
    ...side('nC', { name: 'Corvin', ...c }, cDivs || {}, base(L[13], 5, { nm: 'Camp Onyx' }), { [TANK]: 300 }),
    'caPublic/nB': { v: 1, reg: REG, bases: [{ id: 'b1', hex: HEX, lv, nm: 'Fort Ardent' }], title: 'Regional Power', t: 0 },
    ...more,
  });
}
const get = (db, p) => db.store.get(p);
const rvOf = (db, u) => get(db, 'caForces/' + u).rv;
const mar = (db, id, u = 'nA') => get(db, `caForces/${u}/mar/${id}`);
const bas = (db, id = 'b1', u = 'nB') => get(db, `caForces/${u}/bas/${id}`);
const hold = (db, c = HEX) => get(db, `caHex/${REG}_${c}`);
const army = (db, u = 'nB') => get(db, 'caForces/' + u);
const battles = db => [...db.store.entries()].filter(([p]) => p.startsWith('caBattles/')).map(([p, d]) => ({ id: p.slice(10), ...d })).sort((x, y) => x.t - y.t);
const dues = (db, k) => [...db.store.entries()].filter(([p, d]) => p.startsWith('caDue/') && d.k === k).map(([p, d]) => ({ id: p.slice(6), ...d }));
const seals = (db, u = 'nB') => [...db.store.entries()].filter(([p]) => p.startsWith(`caLedger/${u}/`)).flatMap(([, d]) => d.e || []).sort((x, y) => x.n - y.n);
const depart = (db, h, g, { u = 'nA', d = 'd1', foe = 'nB', now = NOW } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: u, reg: REG, parts: OFF, cfg: CONF, now,
  q: MS.marchInput({ rv: rvOf(db, u), d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
const recall = (db, m, now, u = 'nA') => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: u, reg: REG, parts: OFF, m, now }));
/* a run without the looks at the marches on their way (#856, test/ca-warnings.test.mjs) */
const noLooks = r => Object.assign(r, { ev: r.ev.filter(e => e.k !== 'warn') });
const run = async (db, now, roll = 0, conf = CONF) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, dice: () => roll, key: KEY }); for (const e of r.ev) if (e.why && (e.k === 'siege' || e.why.length > 24)) throw new Error(e.k + ': ' + e.why); return noLooks(r); };
const OUT = L.slice(0, 7), OUTG = 'o'.repeat(6) + 'e';
/* A's division d1 takes the hex of B's base and besieges it */
async function besieged(o) {
  const db = world(o), r = await depart(db, OUT, OUTG), v = await run(db, r.end), g = hold(db).sg;
  assert.equal(v.ev[0].r && v.ev[0].r.win, true, JSON.stringify(v.ev));
  return { db, id: r.id, end: r.end, g, ev: v.ev };
}
const over = (v, k = 'siege') => v.ev.find(e => e.k === k).r;

test('the rules: hours by level, never below 0.6 of them; the base’s defence, the rest and a ruin’s price', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(lv => C.siegeHours(VALS, lv)), [2, 4, 6, 9, 12]);
  assert.deepEqual([1, 5].map(lv => C.siegeHours(undefined, lv)), [2, 12], 'the rules’ own while the config has none');
  assert.deepEqual([C.siegeHours(VALS, 0), C.siegeHours(VALS, 9)], [2, 12]);
  assert.equal(C.siegeHours(VALS, 5, 0.8), 12 * 0.8); assert.equal(C.siegeHours(VALS, 5, 0.1), 12 * 0.6, 'the floor'); assert.equal(C.siegeHours(VALS, 5, 3), 12, 'never longer'); assert.equal(C.siegeHours(VALS, 5, NaN), 12);
  assert.deepEqual([1, 5].map(lv => C.siegeFort(VALS, lv)), [0.1, 0.5]); assert.equal(C.siegeFort({}, 5), 0, 'nothing while unset'); assert.equal(C.siegeRest({}), 0); assert.equal(C.siegeRest(VALS), 8);
  assert.deepEqual(C.ruinPrice({ timber: 101, iron: 30, goods: 1 }, VALS), { timber: 51, iron: 15, goods: 1 }); assert.deepEqual(C.ruinPrice({ timber: 101 }, { 'siege.rebuild': 0 }), {}); assert.deepEqual(C.ruinPrice(null, VALS), {});
  const E = SCHEMA.entries;
  assert.deepEqual(E['siege.hours'].def, [2, 4, 6, 9, 12]); assert.equal(E['siege.rebuild'].def, 0.5);
  for (const k of ['siege.fort', 'siege.rest']) { assert.ok(!('def' in E[k]), k + ' is set in the portal'); assert.equal(E[k].issue, 832); assert.match(E[k].label, /while unset/); }
  assert.deepEqual(Object.values(C.SIEGE_CFG).sort(), Object.keys(E).filter(k => k.startsWith('siege.')).sort());
  assert.ok(!FT.fightCfg({ ...VALS, 'siege.fort': undefined }).missing.some(k => k.startsWith('siege')), 'neither holds a battle up');
});

test('when a base goes: the nearest base with room, by number, else the capital; the reserve falls', () => {
  assert.deepEqual(C.nearFirst([{ id: 'far', c: 30, at: 1 }, { id: 'near', c: 12, at: 9 }, { id: 'old', c: 8, at: 1 }, null, { id: 'x' }], 10, 200), ['old', 'near', 'far']);
  const d = (b, n, more = {}) => ({ b, n, at: 0, s: [slot(RIFLE, 5)], rd: { gr: 2, p: 3, t: 5 }, ...more });
  const L0 = { bases: ['b1', 'b2', 'b3'], home: 'b1', divs: { z: d('b1', 1), y: d('b1', 2, { mr: 'm1' }), x: d('b1', 3), w: d('b2', 4) }, rs: { b1: [slot(RIFLE, 7), slot(RIFLE, 2, { x: 9 }), slot(TANK, 3)], b2: [slot(TANK, 1)] } };
  const G = C.baseGone(L0, { b: 'b1', near: ['b2', 'b3'], lim: { divs: { b1: 5, b2: 2, b3: 1 } }, at: 100, rest: 50 });
  assert.deepEqual(G.moved, [{ d: 'z', b: 'b2' }, { d: 'y', b: 'b3' }, { d: 'x', b: '' }]);
  assert.deepEqual([G.L.divs.z.rd, G.L.divs.y.rd, G.L.divs.x.rd], [{ gr: 2, p: 0, t: 150 }, { gr: 2, p: 3, t: 5 }, { gr: 2, p: 0, t: 150 }], 'the ones inside rest, the one away keeps its readiness');
  assert.deepEqual(G.fell, [{ m: RIFLE, mk: 1, c: 9 }, { m: TANK, mk: 1, c: 3 }]); assert.deepEqual(Object.keys(G.L.rs), ['b2']); assert.deepEqual([G.L.bases, G.L.home], [['b2', 'b3'], 'b2']);
  assert.equal(L0.divs.z.b, 'b1', 'the layout handed in is left alone');
  /* and home again once a base has room */
  const T = C.homesIn(G.L, { lim: { divs: { b2: 2, b3: 2 } } });
  assert.deepEqual(T.took, [{ d: 'x', b: 'b3' }]); assert.deepEqual(T.L.divs.x.rd, { gr: 2, p: 0, t: 150 }, 'its rest is not cut short');
  /* one that was away when its base fell, and came home to the capital, keeps the readiness it has */
  const Y = { ...G.L, divs: { ...G.L.divs, v: d('', 9) } };
  assert.deepEqual(C.homesIn(Y, { lim: { divs: { b2: 3, b3: 3 } } }).L.divs.v, d('b3', 9));
  const none = C.homesIn(G.L, { lim: { divs: { b2: 2, b3: 1 } } }); assert.equal(none.L, G.L); assert.deepEqual(none.took, []);
  /* ruins: at most twelve, the latest */
  let ru = null;
  for (let i = 0; i < 14; i++) ru = C.ruinAdd(ru, 'r' + i, base(i, 2, i === 13 ? { mu: true } : {}), { at: i, by: 'nA', pays: ['cb' + i] });
  assert.deepEqual(Object.keys(ru), Array.from({ length: 12 }, (_, i) => 'r' + (i + 2))); assert.deepEqual(ru.r13, { c: 13, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 2, t: 13, by: 'nA', mu: true, py: ['cb13'] });
  assert.deepEqual(C.ruinPays(ru).sort(), Array.from({ length: 14 }, (_, i) => 'cb' + i).sort(), 'a ruin too old to keep leaves its payments behind'); assert.ok(!('r5' in C.ruinDrop(ru, 'r5'))); assert.deepEqual(C.ruinPays(undefined), []);
});

test('an attack that wins a base’s hex besieges it: the land waits, whatever the war is for, and its place in the cap stays taken', async () => {
  for (const [lv, g] of [[1, 'c'], [3, 'c'], [5, 'r']]) {
    const { db, id, end, ev } = await besieged({ lv, a: { wars: { nB: { t: T0, g }, nC: { t: T0, g: 'c' } } } }), m = mar(db, id), till = end + C.siegeHours(VALS, lv) * H / REACH, [d] = dues(db, 'siege');
    assert.deepEqual({ at: d.at, dep: d.dep, u: d.u, x: d.x, d: d.d }, { at: till, dep: end, u: 'nA', x: 'b1', d: { c: HEX, o: 'nB' } }, 'level ' + lv);
    assert.deepEqual(hold(db), { reg: REG, c: HEX, u: 'nA', d: 'nB', m: id, t: end, ps: false, sg: { o: 'nB', b: 'b1', nm: 'Fort Ardent', lv, t: end, end: till, due: d.id } });
    assert.deepEqual({ st: m.st, w: m.w, hd: m.hd, ls: m.ls, cs: m.cs, cw: m.cw, cq: m.cq, sg: m.sg }, { st: 'in', w: true, hd: true, ls: 'base', cs: true, cw: undefined, cq: undefined, sg: { nm: 'Fort Ardent', lv, t: end, end: till } });
    assert.deepEqual(bas(db).sg, { by: 'nA', m: id, t: end, end: till, due: d.id });
    assert.equal(ev[0].r.siege, till); assert.equal(battles(db)[0].ls, 'base'); assert.equal(dues(db, 'ground').length, 0, 'no land passed');
  }
  /* no base on it: a conquest as ever, and no base of a third nation is taken for B's */
  const db = world({ b1: { c: L[9] } }), r = await depart(db, OUT, OUTG);
  await run(db, r.end); assert.equal(hold(db).ps, true); assert.equal(hold(db).sg, undefined); assert.equal(dues(db, 'siege').length, 0);
});

test('the base’s own defence counts for whoever defends its hex, the Home Guard too, and nowhere else', async () => {
  const Cf = FT.fightCfg(VALS), u = (br, m, c) => ({ branch: br, tier: 1, count: c, sections: 0, exp: 1, morale: 1, m, mk: 1 });
  const A = { divs: { d1: { units: [u('tanks', TANK, 60)] } } }, D = { divs: { d1: { units: [u('infantry', RIFLE, 60)] } } };
  const go = (fort, cands = [{ div: 'd1', dug: true, out: false }], guard = []) => FT.fightOut({ A, D, div: 'd1', cands, guard, where: { terrain: 'lowland', forest: false }, sea: false, C: Cf, fort, roll: 0.5 }).def;
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ≈ ' + b);
  near(go(0.3), go(0) * 1.6 / 1.3); near(go(0.3, [], [u('infantry', RIFLE, 60)]), go(0, [], [u('infantry', RIFLE, 60)]) * 1.3);
  near(go(5), go(0) * (1 + VALS['battle.cap.ground']) / 1.3);
  const sd = async (lv, conf) => { const db = world({ lv, bDivs: { d1: division(1, [slot(RIFLE, 90)]) } }), r = await depart(db, OUT, OUTG); await run(db, r.end, 0, conf); return battles(db)[0].sd; };
  const [none, one, five] = [await sd(1, { v: 1, vals: { ...VALS, 'siege.fort': undefined } }), await sd(1), await sd(5)];
  near(one, none * 1.1); near(five, none * 1.5);
});

test('a relief battle the defender wins ends the siege: the base is free, and the besiegers go home', async () => {
  const far = { 'caForces/nB/bas/b2': base(L[12], 2, { nm: 'Camp Briar' }) };
  const { db, id, end, g } = await besieged({ more: far, bDivs: { d1: division(1, [slot(RIFLE, 400)], { b: 'b2' }) } });
  const r = await depart(db, L.slice(6, 13).reverse(), 'o'.repeat(7), { u: 'nB', now: end + 5 });
  assert.ok(r.end < g.end, 'in time'); assert.equal(mar(db, r.id, 'nB').ow, true);
  const v = await run(db, r.end);
  assert.deepEqual([v.ev[0].r.win, v.ev[0].r.relief, v.ev[0].r.gone], [true, true, 1]);
  const m = mar(db, id);
  assert.deepEqual({ st: m.st, hd: m.hd, sg: m.sg, cs: m.cs, se: m.se }, { st: 'back', hd: false, sg: null, cs: false, se: { nm: 'Fort Ardent', t: r.end, how: 'relief' } });
  assert.equal(bas(db).sg, null); assert.deepEqual(bas(db).sl, { by: 'nA', t: r.end, how: 'relief' }); assert.equal(bas(db).lv, 3);
  assert.equal(dues(db, 'siege').length, 0, 'called off'); assert.deepEqual([hold(db).u, hold(db).ps, hold(db).sg], ['nB', true, undefined]);
  /* lost, the siege goes on */
  const w = await besieged({ more: far, bDivs: { d1: division(1, [slot(RIFLE, 400)], { b: 'b2' }) } }), x = await depart(w.db, L.slice(6, 13).reverse(), 'o'.repeat(7), { u: 'nB', now: w.end + 5 });
  await run(w.db, x.end, 0.999); assert.equal(hold(w.db).sg.due, w.g.due); assert.ok(bas(w.db).sg); assert.equal(dues(w.db, 'siege').length, 1);
});

test('a third nation that drives the besieger off begins its own siege, with all its hours, when it is at war with the base’s nation too', async () => {
  const { db, id, end } = await besieged({ cDivs: { d1: division(1, [slot(TANK, 300)]) } });
  const r = await depart(db, L.slice(6, 14).reverse(), 'o'.repeat(7) + 'e', { u: 'nC', now: end + 5 });
  await run(db, r.end);
  const q = hold(db).sg, [d, ...rest] = dues(db, 'siege');
  assert.deepEqual([hold(db).u, hold(db).ps, q.o, q.b, q.t, q.end], ['nC', false, 'nB', 'b1', r.end, r.end + 6 * H / REACH]); assert.deepEqual([rest.length, d.id, d.u, d.d], [0, q.due, 'nC', { c: HEX, o: 'nB' }]);
  assert.deepEqual([bas(db).sg.by, bas(db).sl], ['nC', null]); assert.equal(mar(db, id).se.how, 'relief'); assert.deepEqual([mar(db, r.id, 'nC').ls, mar(db, r.id, 'nC').cs, mar(db, r.id, 'nC').sg.end], ['base', true, q.end]);
  assert.equal(over(await run(db, q.end)).over, 'fell'); assert.deepEqual([hold(db).u, hold(db).ps, army(db).ru.b1.by], ['nC', true, 'nC']);
  /* at war with the besieger alone, on a hex whose nation it made peace with since: it holds the hex, and besieges nothing */
  const w = await besieged({ cDivs: { d1: division(1, [slot(TANK, 300)]) } }), x = await depart(w.db, L.slice(6, 14).reverse(), 'o'.repeat(7) + 'e', { u: 'nC', now: w.end + 5 });
  w.db.store.set('nations/nB', nationDoc({ name: 'Brask', wars: at('nC'), peace: { nC: x.end - 9 } })); w.db.store.set('nations/nC', nationDoc({ name: 'Corvin', peace: { nB: x.end - 9 } }));
  await run(w.db, x.end);
  assert.deepEqual([hold(w.db).u, hold(w.db).sg, bas(w.db).sg, mar(w.db, x.id, 'nC').ls], ['nC', undefined, null, 'field']); assert.equal(dues(w.db, 'siege').length, 0);
});

test('the siege is over when its last division leaves, and goes on, with its place in the cap, while another stays', async () => {
  const { db, id, end, g } = await besieged(), two = await depart(db, OUT, 'o'.repeat(6) + 'h', { d: 'd2', now: end + 5 });
  await run(db, two.end);
  assert.deepEqual([mar(db, two.id).hd, mar(db, two.id).sg, mar(db, two.id).cs], [true, { nm: 'Fort Ardent', lv: 3, t: end, end: g.end }, false], 'it joins the siege');
  await recall(db, id, two.end + 5);
  assert.deepEqual([mar(db, id).sg, mar(db, id).se, mar(db, id).cs, mar(db, two.id).cs], [null, undefined, false, true]); assert.equal(hold(db).sg.due, g.due); assert.ok(bas(db).sg);
  await recall(db, two.id, two.end + 10);
  assert.deepEqual([mar(db, two.id).sg, mar(db, two.id).se.how, hold(db).sg, bas(db).sg, bas(db).sl.how], [null, 'left', null, null, 'left']); assert.equal(dues(db, 'siege').length, 0);
  /* marched on from there */
  const w = await besieged(); await depart(w.db, [HEX, NEXT], 'he', { now: w.end + 5 });
  assert.deepEqual([mar(w.db, w.id).st, mar(w.db, w.id).sg, mar(w.db, w.id).se.how, bas(w.db).sg], ['on', null, 'left', null]); assert.equal(dues(w.db, 'siege').length, 0);
});

test('the final storm: the best of the besiegers, at no readiness point, against whoever is in the base, dug in and rested or not', async () => {
  const bDivs = { d1: division(1, [slot(RIFLE, 60)], { df: NOW }), d2: division(2, [slot(RIFLE, 20)]) };
  const { db, id, end, g } = await besieged({ bDivs }), two = await depart(db, OUT, 'o'.repeat(6) + 'h', { d: 'd2', now: end + 5 });
  await run(db, two.end);
  /* the last stand's division fought a moment ago: it stands all the same */
  db.store.set('caForces/nB', { ...army(db), div: { ...army(db).div, d1: { ...army(db).div.d1, df: g.end - 1 } } });
  const p = army(db, 'nA').div.d1.rd.p, v = await run(db, g.end, 0.9999), b = battles(db)[1];
  assert.deepEqual({ a: b.a, d: b.d, x: b.x, ad: b.ad, dd: b.dd, dug: b.dug, nd: b.nd, fs: b.fs, win: b.win }, { a: 'nA', d: 'nB', x: id, ad: 'd1', dd: 'd1', dug: true, nd: 2, fs: 'b1', win: false });
  assert.deepEqual(over(v), { c: HEX, over: 'held', bt: b.id, p: b.p, gone: 2 }); assert.equal(army(db, 'nA').div.d1.rd.p, p, 'no point');
  for (const x of [id, two.id]) assert.deepEqual([mar(db, x).st, mar(db, x).hd, mar(db, x).sg, mar(db, x).se.how, mar(db, x).cs], ['back', false, null, 'held', false]);
  assert.deepEqual([mar(db, id).w, mar(db, id).bt], [false, b.id]); assert.equal(hold(db), undefined, 'nobody holds the hex in the field'); assert.deepEqual([bas(db).sg, bas(db).sl], [null, { by: 'nA', t: g.end, how: 'held' }]);
  assert.equal(bas(db).lv, 3); assert.ok(seals(db, 'nA').some(e => e.k === 'lose' && e.r === b.id), 'losses as in any battle');
});

test('the storm waits while a battle’s number is not set, and a siege in a war that is over is lifted without a battle', async () => {
  const { db, id, g } = await besieged(), gone = { v: 9, vals: { ...VALS, 'battle.supply': undefined } };
  const v = await run(db, g.end, 0, gone), [d] = dues(db, 'siege');
  assert.equal(over(v).off, true); assert.equal(d.at, g.end + FT.FIGHT_LATER); assert.deepEqual([hold(db).sg.due, bas(db).sg.due, hold(db).sg.end], [d.id, d.id, g.end]);
  assert.equal(over(await run(db, d.at)).over, 'fell', 'and is fought once it is');
  /* peace: both records say so */
  const w = await besieged(), t = w.g.end - 5;
  w.db.store.set('nations/nA', nationDoc({ name: 'Ardent', wars: at('nB'), peace: { nB: t } })); w.db.store.set('nations/nB', nationDoc({ name: 'Brask', peace: { nA: t } }));
  assert.deepEqual(over(await run(w.db, w.g.end)), { c: HEX, over: 'peace', gone: 1 });
  assert.equal(battles(w.db).length, 1); assert.deepEqual([mar(w.db, w.id).st, mar(w.db, w.id).se.how, bas(w.db).sl.how, hold(w.db)], ['back', 'peace', 'peace', undefined]); assert.equal(id.length > 0, true);
});

test('a base that goes with its nation: the siege is over, its besiegers go home and their place in the cap is free', async () => {
  const { db, id, g } = await besieged();
  for (const p of [...db.store.keys()]) if (p.startsWith('caForces/nB') || p === 'caPublic/nB' || p === 'nations/nB' || p.startsWith('caLedger/nB')) db.store.delete(p);
  assert.equal(mar(db, id).cs, true);
  assert.deepEqual(over(await run(db, g.end)), { c: HEX, over: 'peace', gone: 1 });
  const m = mar(db, id); assert.deepEqual([m.st, m.sg, m.cs, m.se.how, hold(db), battles(db).length], ['back', null, false, 'peace', undefined, 1]);
});

test('the odds shown before an attack count the base’s own defence at both ends, as the battle does (#826)', async () => {
  const O = await import('../functions/ca-odds.js'), K2 = FT.fightCfg(VALS), where = FT.groundAt(REG, HEX), side = { where, sea: false, mountainTroops: false, C: K2 };
  const army = n => [{ branch: 'tanks', tier: 1, count: n, sections: 0, exp: 1, morale: 1, i: 0, m: TANK, mk: 1 }];
  const foe = (hex, lv) => O.foeKnown({ rec: {}, na: 1, shown: true, sum: { title: 'regional', bases: [{ hex, lv }] }, to: HEX, cols: M.cols, C: K2, titles: VALS['power.titles'] });
  assert.deepEqual([foe(HEX, 3).fort, foe(HEX, 5).fort, foe(NEXT, 3).fort], [0.3, 0.5, 0]);
  /* 60 tanks for the best end, 900 for the worst: neither at the lowest or the highest chance there is */
  const odds = (n, hex) => O.oddsOf({ ...side, units: army(n), foe: foe(hex, 3), out: false, su: 0 }), on = { hi: odds(60, HEX).hi, lo: odds(900, HEX).lo }, off = { hi: odds(60, NEXT).hi, lo: odds(900, NEXT).lo };
  assert.ok(on.hi.p < off.hi.p && on.lo.p < off.lo.p, JSON.stringify([on.lo.p, off.lo.p, on.hi.p, off.hi.p]));
  const b = FT.fightOut({ ...side, A: { divs: { e: { units: army(60) } } }, D: { divs: {} }, div: 'e', cands: [], guard: FT.guardUnits(1, K2.guard, K2.str), surprise: 0, fort: 0.3, roll: 1 });
  assert.ok(Math.abs(b.p - on.hi.p) < 1e-9, 'with only the Home Guard there, the battle is the best end itself');
});

/* B: b1 besieged with two divisions inside, one away, a reserve, an order and a refit; b2 near with one place, b3 further with none */
const FULL = {
  lv: 2, b1: { bb: { office: { lv: 1 }, heavy: { lv: 2 } }, bu: { k: 'office', lv: 2, at: 0, end: NOW * 2, pay: 'cbCCCCCCCCCC' } }, units: { [RIFLE]: 200, [TANK]: 40 },
  bDivs: { d1: division(1, [slot(RIFLE, 20)]), d2: division(2, [slot(RIFLE, 10)]), d3: division(3, [slot(RIFLE, 30)], { mr: 'mv' }), d4: division(4, [slot(RIFLE, 5)], { b: 'b3' }) },
  bArmy: { rs: { b1: [slot(RIFLE, 40), slot(TANK, 12)], b3: [slot(RIFLE, 95), slot(TANK, 28)] }, bm: { b1: 60, b3: 70 } },
  more: {
    'caForces/nB/bas/b2': base(L[9], 1, { nm: 'Camp Briar', at: 5, pay: 'cbDDDDDDDDDD' }), 'caForces/nB/bas/b3': base(L[12], 1, { nm: 'Camp Flint', at: 1, pay: 'cbEEEEEEEEEE' }),
    'caForces/nB/mar/mv': { reg: REG, div: 'd3', b: 'b1', k: 'mv', st: 'back', h: [HEX, L[5], L[4]], at: [NOW, NOW + 1, NOW + 2], end: NOW + 2, to: L[4], hm: NOW * 2, bk: NOW + 9, due: 'mvdue', hd: false },
  },
};
test('a base that falls: divisions to the nearest base with room or the capital, the reserve lost, the base gone, a ruin left', async () => {
  const room = VALS['bases.level.divisions'][0];
  const { db, id, g } = await besieged(FULL), held = ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), v = await run(db, g.end), r = over(v), A = army(db), b = battles(db)[1];
  assert.equal(r.over, 'fell'); assert.equal(r.land, 'passed'); assert.equal(room, 1, 'an Outpost holds one division');
  assert.deepEqual([r.d, r.cap, r.fell], [3, 2, 52]);
  assert.deepEqual(['d1', 'd2', 'd3', 'd4'].map(d => A.div[d] && A.div[d].b), ['b2', '', '', 'b3'], 'b3 is full');
  assert.deepEqual([A.div.d1.rd, A.div.d2.rd].map(x => [x.p, x.t]), [[0, g.end + 8 * H / REACH], [0, g.end + 8 * H / REACH]]); assert.equal(A.div.d3.rd.p, 3);
  assert.equal(mar(db, 'mv', 'nB').b, '', 'and the way home of the one away leads there'); assert.equal(mar(db, 'mv', 'nB').hm, NOW * 2);
  assert.deepEqual(Object.keys(A.rs), ['b3']); assert.deepEqual(A.bm, { b3: 70 });
  const S = seals(db), lost = S.filter(e => e.k === 'lose' && e.o === 'siege');
  assert.deepEqual(lost.map(e => [e.m, e.c, e.r]), [[RIFLE, 40, b.id], [TANK, 12, b.id]]); assert.ok(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1) <= held - 40);
  assert.deepEqual(S.filter(e => e.o === 'siege' && (e.k === 'bld' || e.k === 'base')).map(e => [e.k, e.x, e.v]), [['bld', 'b1_office', 0], ['bld', 'b1_heavy', 0], ['base', 'b1', 0]]);
  assert.equal(bas(db), undefined); assert.deepEqual(get(db, 'caPublic/nB').bases.map(x => x.id).sort(), ['b2', 'b3']);
  assert.deepEqual(A.ru, { b1: { c: HEX, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 2, t: g.end, by: 'nA', py: ['cbAAAAAAAAAA', 'cbCCCCCCCCCC'] } });
  /* the besieger: the land is its own, sealed as any conquest, and it holds the hex */
  const m = mar(db, id);
  assert.deepEqual({ st: m.st, hd: m.hd, sg: m.sg, se: m.se, cs: m.cs, ls: m.ls, cw: m.cw }, { st: 'in', hd: true, sg: null, se: { nm: 'Fort Ardent', t: g.end, how: 'fell' }, cs: false, ls: null, cw: g.end });
  assert.deepEqual([m.cq.c, m.cq.d, m.cq.t], [HEX, 'nB', g.end]); assert.deepEqual([hold(db).ps, hold(db).sg, hold(db).t], [true, null, g.end]);
  assert.deepEqual(dues(db, 'ground').map(d => d.d), [{ w: { [HEX]: 'nA' } }]);
  /* the building under way is no more: its event finds no base */
  db.store.set('caDue/late', { reg: REG, k: 'bldUp', at: g.end + 1, dep: 0, t: 0, u: 'nB', x: 'b1', d: { k: 'office', lv: 2 } });
  assert.equal((await run(db, g.end + 2)).ev.find(e => e.k === 'bldUp').why, 'ca_bld_none');
});

test('its open orders are called off and give back what is not built; its refits give back what was paid', async () => {
  const far = NOW * 2, o = { reg: REG, v: 1, t: 0, b: 'b1', f: 'motor', ws: 'tanks', tier: 1, m: TANK, c: 20, to: '', at: NOW, u: { iron: 6 }, p: { iron: 120 }, s: NOW, bm: far, bt: 10, n: 0, q: 1, st: 'on', open: true, due: 'oDue' };
  const rf = (id, more = {}) => ({ id, to: 2, u: { 1: 10 }, n: 1, s: NOW, ms: far, p: { iron: 30 }, at: NOW, cv: 9, due: 'due_' + id, ...more }), ev = (k, x) => ({ reg: REG, k, at: far, dep: 0, t: 0, u: 'nB', x });
  const db = world({ units: { [RIFLE]: 200, [TANK]: 60 }, lv: 2, bDivs: { d1: division(1, [slot(RIFLE, 10, { rf: rf('ra_0') })], { mr: undefined }), d2: division(2, [slot(RIFLE, 10, { rf: rf('rc_0') })], { b: 'b2' }) },
    bArmy: { rs: { b1: [slot(TANK, 10, { rf: rf('rb_0') })], b2: [slot(RIFLE, 180), slot(TANK, 50)] }, rfo: [{ id: 'old_0', r: { iron: 1 }, t: 1 }] },
    more: { 'caForces/nB/bas/b2': base(L[12], 5, { nm: 'Camp Briar', at: 5 }), 'caForces/nB/ord/o1': o, 'caForces/nB/ord/o2': { ...o, b: 'b2', due: 'oTwo' }, 'caDue/oDue': ev('orderUp', 'o1'), 'caDue/oTwo': ev('orderUp', 'o2'),
      ...Object.fromEntries(['ra_0', 'rb_0', 'rc_0'].map(x => ['caDue/due_' + x, ev('refitUp', x)])) } });
  /* nobody in range to defend: the attack has only the Home Guard before it, and the battalions in refit keep their units */
  const r = await depart(db, OUT, OUTG); await run(db, r.end);
  const g = hold(db).sg, was = army(db).div.d1.s[0].u[1], v = await run(db, g.end), A = army(db), x = get(db, 'caForces/nB/ord/o1');
  assert.deepEqual([over(v).over, over(v).od, over(v).rf], ['fell', 1, 2]);
  assert.deepEqual([x.st, x.cut, x.rf, x.open, x.due], ['off', 0, { iron: 120 }, true, ''], 'the whole price, as nothing was built'); assert.equal(get(db, 'caForces/nB/ord/o2').st, 'on', 'another base’s goes on');
  assert.ok(seals(db).some(e => e.o === 'siege' && e.k === 'order' && e.x === 'o1' && e.v === -20));
  const back = Object.fromEntries(A.rfo.map(e => [e.id, e.r.iron]));
  assert.deepEqual(Object.keys(back).sort(), ['old_0', 'ra_0', 'rb_0']); assert.equal(back.rb_0, 30); assert.ok(back.ra_0 > 0 && back.ra_0 <= 30 * was / 10 + 1e-9 && back.ra_0 <= 30, 'for the units still there');
  assert.equal(A.div.d1.s[0].rf, undefined); assert.equal(A.div.d1.b, 'b2'); assert.ok(A.div.d2.s[0].rf, 'another base’s goes on');
  assert.deepEqual([...db.store.keys()].filter(k => k.startsWith('caDue/')).filter(k => /oDue|oTwo|due_/.test(k)).sort(), ['caDue/due_rc_0', 'caDue/oTwo']);
});

test('a drill under way there is broken off: nothing learned, its event gone, the wait kept; another base’s goes on (#805)', async () => {
  const dl = due => ({ t: NOW - 5, end: NOW * 2, xp: 0.05, cv: 9, due }), ev = x => ({ reg: REG, k: 'drillUp', at: NOW * 2, dep: 0, t: 0, u: 'nB', x });
  const { db, g } = await besieged({ lv: 2, bDivs: { d1: division(1, [slot(RIFLE, 20)], { dl: dl('drA') }), d2: division(2, [slot(RIFLE, 10)], { dl: { t: NOW - 9 } }), d4: division(4, [slot(RIFLE, 5)], { b: 'b3', dl: dl('drB') }) },
    more: { 'caForces/nB/bas/b3': base(L[12], 2, { nm: 'Camp Flint', at: 1, pay: 'cbEEEEEEEEEE' }), 'caDue/drA': ev('d1'), 'caDue/drB': ev('d4') } });
  assert.equal(army(db).div.d1.dl.due, 'drA', 'the battle before the siege leaves it be');
  assert.equal(over(await run(db, g.end)).over, 'fell'); const A = army(db);
  assert.deepEqual([A.div.d1.dl, A.div.d2.dl, A.div.d4.dl], [{ t: NOW - 5 }, { t: NOW - 9 }, dl('drB')]); assert.deepEqual([get(db, 'caDue/drA'), !!get(db, 'caDue/drB')], [undefined, true]);
});

test('in a raid the base falls all the same, and its land stays its owner’s', async () => {
  const { db, id, g } = await besieged({ a: { wars: { nB: { t: T0, g: 'r' }, nC: { t: T0, g: 'c' } } } });
  assert.equal(over(await run(db, g.end)).land, 'raid'); const m = mar(db, id);
  assert.deepEqual([m.ls, m.cw, m.cq, m.hd, hold(db).ps], ['raid', undefined, undefined, true, false]); assert.equal(bas(db), undefined); assert.equal(dues(db, 'ground').length, 0);
});

/* a founding as the callable makes it, on the fake database */
const PAY = 'cbZZZZZZZZZZ', cfg = CONF;
const again = (db, o = {}) => db.runTransaction(tx => SO.ruinRaise(tx, db, { uid: 'nB', reg: REG, parts: OFF, cfg, id: 'b1', pay: PAY, now: NOW * 1.01, ...o }));
test('a ruin is raised again on its hex, once, at half price, with no starter; the divisions at the capital move in', async () => {
  const price = B.basePrice(VALS, 1), half = C.ruinPrice(price, VALS), rich = p => nationDoc({ name: 'Brask', pop: 60, cbe: { id: PAY, r: p, t: 1 } });
  const lost = async () => { const x = await besieged({ lv: 1, bDivs: { d1: division(1, [slot(RIFLE, 10)]), d2: division(2, [slot(RIFLE, 10)]) } }); await run(x.db, x.g.end); return x; };
  const { db, id, g } = await lost(), T = g.end + 1000;
  assert.deepEqual(Object.values(army(db).div).map(d => d.b), ['', ''], 'its last base: they are at the capital');
  db.store.set('nations/nB', rich(half));
  await assert.rejects(again(db, { now: T }), e => code(e) === 'ca_ru_held', 'A’s division stands on it');
  await recall(db, id, T);
  await assert.rejects(again(db, { now: T, id: 'nope' }), e => code(e) === 'ca_ru_none');
  db.store.set('nations/nB', rich(Object.fromEntries(Object.entries(half).map(([k, v]) => [k, v - 1])))); await assert.rejects(again(db, { now: T }), e => code(e) === 'ca_base_unpaid');
  db.store.set('nations/nB', nationDoc({ name: 'Brask', pop: 60, cbe: { id: 'cbAAAAAAAAAA', r: price, t: 1 } })); await assert.rejects(again(db, { now: T, pay: 'cbAAAAAAAAAA' }), e => code(e) === 'ca_base_spent', 'what founded it has paid');
  db.store.set('nations/nB', rich(half));
  const r = await again(db, { now: T }), A = army(db), n = bas(db, r.base.id);
  assert.deepEqual([n.c, n.nm, n.lv, n.p, r.starter], [HEX, 'Fort Ardent', 1, half, undefined]); assert.notEqual(r.base.id, 'b1');
  assert.deepEqual(A.ru, {}); assert.deepEqual([A.div.d1.b, A.div.d2.b], [r.base.id, ''], 'an Outpost has room for one'); assert.deepEqual([A.div.d1.rd.p, A.div.d1.rd.t], [0, g.end + 8 * H / REACH], 'its rest is not cut short');
  assert.deepEqual(get(db, 'caPublic/nB').bases, [{ id: r.base.id, hex: HEX, lv: 1, nm: 'Fort Ardent' }]);
  await assert.rejects(again(db, { now: T + 1 }), e => code(e) === 'ca_ru_none', 'once');
  /* what the base that fell took is still paid: an old save cannot pay with it once the ruin is gone */
  assert.deepEqual(n.py, ['cbAAAAAAAAAA']); assert.deepEqual(BL.basePays(n).sort(), ['cbAAAAAAAAAA', PAY].sort());
  db.store.set('nations/nB', nationDoc({ name: 'Brask', pop: 60, cbe: { id: 'cbAAAAAAAAAA', r: price, t: 1 } }));
  await assert.rejects(db.runTransaction(tx => B.baseFound(tx, db, { uid: 'nB', reg: REG, parts: OFF, cfg, gap: 3, grid: B.regionGrid(REG), land: B.regionLand(REG), c: L[10], k: 'fort', w: 'Onyx', pay: 'cbAAAAAAAAAA', now: T + 2 })), e => ['ca_base_spent', 'ca_base_max'].includes(code(e)));
  /* a new base founded elsewhere brings its starter still, and may not take a ruin's name */
  const w = await lost(); await recall(w.db, w.id, T); w.db.store.set('nations/nB', rich(price));
  const found = word => w.db.runTransaction(tx => B.baseFound(tx, w.db, { uid: 'nB', reg: REG, parts: OFF, cfg, gap: 3, grid: B.regionGrid(REG), land: B.regionLand(REG), c: L[10], k: 'fort', w: word, pay: PAY, now: T }));
  await assert.rejects(found('Ardent'), e => code(e) === 'ca_base_name'); const f = await found('Onyx');
  assert.ok(f.starter); assert.ok(army(w.db).ru.b1, 'the ruin stays'); assert.equal(army(w.db).div.d1.b, f.base.id, 'the veterans move in first'); assert.equal(f.starter.div, '', 'and the starter waits in the reserve');
});

test('a level raised or a division disbanded makes room for one at the capital; a besieged base cannot be moved free', () => {
  const divs = { d1: division(1, [slot(RIFLE, 10)]), d2: division(2, [slot(RIFLE, 10)], { b: '' }) }, counts = { [RIFLE]: { 1: 20 } }, bases = lv => [{ id: 'b1', lv, at: 0 }];
  assert.equal(BL.homesOf({ army: { div: divs, rv: 4 }, counts, bases: bases(1), vals: VALS }), null);
  const H2 = BL.homesOf({ army: { div: divs, rv: 4, bm: { b1: 3 }, reg: REG, v: 1, t: 1 }, counts, bases: bases(3), vals: VALS });
  assert.deepEqual([H2.div.d2.b, H2.div.d2.rd.p, H2.rv, H2.bm, H2.reg], ['b1', 3, 5, { b1: 3 }, undefined]);
  assert.equal(BL.homesOf({ army: null, counts, bases: bases(3), vals: VALS }), null);
  assert.match(read('functions/ca-divisions.js'), /next = homesIn\(divDisband\(was, req\), \{ lim \}\)\.L;/);
  const mu = { mu: true, mvu: 100 }; assert.equal(moveWhy(mu, 50), ''); assert.equal(moveWhy({ ...mu, sg: { by: 'nA' } }, 50), 'ca_mv_siege'); assert.equal(moveWhy({ ...mu, sg: null }, 50), '');
});

test('the scenario’s base falls to the storm for sure, and its land stays (a real one: test/ca-npc-war.test.mjs)', async () => {
  const x = 'npc-forbidden-1', db = world(), r = await depart(db, OUT, OUTG); await run(db, r.end);
  const g = hold(db).sg;
  /* the same siege, laid on the base the scenario founds (functions/ca-siege.js siegeOfNpc) */
  db.store.set(`caForces/${x}/bas/b1`, { ...bas(db), scn: true }); db.store.delete('caForces/nB/bas/b1'); db.store.set(`caHex/${REG}_${HEX}`, { ...hold(db), d: x, sg: { ...g, o: x } }); db.store.set('caDue/' + g.due, { ...get(db, 'caDue/' + g.due), d: { c: HEX, o: x } });
  const v = await run(db, g.end, 0.99999);
  assert.deepEqual([over(v).over, over(v).land], ['fell', 'field']); assert.equal(get(db, `caForces/${x}/bas/b1`), undefined); assert.deepEqual([mar(db, r.id).w, mar(db, r.id).cq, hold(db).ps], [true, undefined, false]);
  /* a peace made since the siege began ends it */
  const w = world(), y = await depart(w, OUT, OUTG); await run(w, y.end); const q = hold(w).sg;
  w.store.set(`caForces/${x}/bas/b1`, { ...bas(w), scn: true }); w.store.set(`caHex/${REG}_${HEX}`, { ...hold(w), d: x, sg: { ...q, o: x } }); w.store.set('caDue/' + q.due, { ...get(w, 'caDue/' + q.due), d: { c: HEX, o: x } });
  w.store.set('nations/nA', nationDoc({ name: 'Ardent', wars: { [x]: { t: 1 } }, peace: { [x]: q.t + 5 } })); assert.equal(over(await run(w, q.end)).over, 'peace');
});

test('dark: the op and the handler are ca1’s, in the page’s list too, and a real region refuses both while it is off', async () => {
  const G = read('functions/civic.js'), g = read('functions/ca-gate.js');
  assert.match(G, /if \(isSiegeOp\(d\.op\)\) return caSiegeOp\(db, req\.auth, d\);/); assert.match(G, /isBaseOp\(op\) \|\| isSiegeOp\(op\) \? \[\['cab:' \+ uid, 10, 1 \/ 5\]\]/); assert.ok(SO.isSiegeOp('caRebuild') && !SO.isSiegeOp('caBase'));
  assert.match(g, /'caCasusSee', 'caRebuild', /); assert.match(read('game/parts/js/0190-regions-after-load.js'), /'caCasusSee','caRebuild',/);
  assert.equal(R.RES_KINDS.siege, SD.SIEGE_DUE); assert.equal(SH.SIEGE_KIND, 'siege');
  await assert.rejects(SO.caSiegeOp(fakeDb(), null, { op: 'caRebuild' }), e => e.code === 'unauthenticated');
  const db = fakeDb({ 'nations/nB': { reg: 'meridian', j: '{}' } }); db.getAll = async (...rs) => Promise.all(rs.filter(r => r && r.path).map(r => r.get()));
  await assert.rejects(SO.caSiegeOp(db, { uid: 'nB', token: {} }, { op: 'caRebuild', id: 'b1', pay: PAY }), e => code(e) === 'ca_off'); await assert.rejects(SO.caSiegeOp(db, { uid: 'nB', token: {} }, { op: 'caRebuild', id: 'b1' }), e => code(e) === 'ca_base_bad');
  assert.throws(() => R.dueAdd({ create() {} }, db, { reg: 'meridian', parts: OFF, k: 'siege', at: 5, now: 2 }), e => code(e) === 'ca_off');
});

test('the Forbidden Reach’s scenario: a computer nation gets a base, and one of the tester’s divisions besieges it for two minutes', async () => {
  const x = { id: 'npc-forbidden-1', name: 'Zed' }, ask = (db, c, now = NOW, cfg = CONF) => db.runTransaction(tx => SO.siegeOfNpc(tx, db, { x, uid: 'nA', reg: REG, parts: OFF, cfg, c, now, dueAdd: R.dueAdd }));
  const db = world({ a: { wars: at(x.id) } }), r = await ask(db, L[10]);
  assert.equal(r.why, undefined, r.say); assert.deepEqual([r.nm, r.c, r.div, r.end], ['Camp Ember', L[10], 'd1', NOW + SO.SCENE_MS]);
  const b = get(db, `caForces/${x.id}/bas/${r.id}`), h = hold(db, L[10]), m = mar(db, h.m);
  assert.deepEqual([b.c, b.lv, b.sg.by, b.sg.m, b.reg], [L[10], 1, 'nA', h.m, REG]); assert.deepEqual(get(db, 'caPublic/' + x.id).bases.map(q => [q.id, q.hex]), [[r.id, L[10]]]);
  assert.deepEqual([m.st, m.hd, m.to, m.ls, m.sg.nm, m.sg.end, m.h[0], m.h[m.h.length - 1], m.at.length], ['in', true, L[10], 'base', 'Camp Ember', r.end, L[0], L[10], m.h.length]);
  assert.ok(m.h.every((c, i) => !i || K.marchNbrs(m.h[i - 1], M.cols, M.rows).includes(c)), 'a way hex by hex'); assert.equal(army(db, 'nA').div.d1.mr, h.m); assert.equal(rvOf(db, 'nA'), 2);
  /* one at a time; with d1 away it would be d2's turn */
  assert.equal((await ask(db, L[12])).why, 'fr_scen_many');
  const v = await run(db, r.end, 0.99999); assert.deepEqual([over(v).over, over(v).land], ['fell', 'field']); assert.equal(get(db, `caForces/${x.id}/bas/${r.id}`), undefined); assert.deepEqual(get(db, 'caPublic/' + x.id).bases, []);
  assert.deepEqual([mar(db, h.m).se.how, mar(db, h.m).hd, hold(db, L[10]).sg], ['fell', true, null]); assert.ok(get(db, 'caForces/' + x.id).ru[r.id]);
  assert.equal((await ask(db, L[12], r.end + 5)).why, undefined, 'and again, with another division');
  /* refused, with the reason */
  assert.equal((await ask(world({ aDivs: {} }), L[10])).why, 'fr_scen_div'); assert.equal((await ask(world(), HEX)).why, 'ca_base_taken', 'a base stands there');
  const sea = M.land.findIndex((y, i) => !y && i > 0); assert.equal((await ask(world(), sea)).why, 'ca_base_sea');
  assert.equal((await ask(world(), L[10], NOW, { v: 1, vals: { ...VALS, 'battle.supply': undefined } })).why, 'fr_scen_cfg'); assert.equal(SO.wayTo(L[3], L[3], M, M.land), null);
});

/* ── the page (game/parts/js/2026-12-26-ca-sieges.js), run after the bases' part with the game stood in for ── */
const PAGE = ['2026-12-18-ca-bases', '2026-12-26-ca-sieges'].map(f => read(`game/parts/js/${f}.js`)).join('\n');
function page({ mine = [], ru = {}, marches = [], here = true, owner = () => 0, answer, stock = 5000, now = Date.now() } = {}) {
  const hooks = { panel: [], tip: [], legend: [], layers: [], notif: [], norm: [], commit: [], click: [] }, sent = [], said = [], cfg = { 'bases.gap': 3, 'bases.popFor': [1, 2, 3], 'bases.price.timber': [101, 200], 'bases.price.iron': [30, 60], 'bases.price.goods': [1, 2], 'siege.rebuild': 0.5 };
  const NAMES = { me: 'Testland', foe: 'Brask' }, T = { byId: { me: 0, foe: 1 }, owner: new Proxy([], { get: (_, c) => owner(Number(c)) }), list: [{ n: { name: 'Testland' }, col: '#a33' }, { n: { name: 'Brask' }, col: '#33a' }], isCap: {} };
  const ctx = vm.createContext({
    window: { EDICTUM_PROBE() {}, claude: { use: async n => (n === 'referee' ? { caResolve: async () => { sent.push('caResolve'); } } : { request: async d => { sent.push(d); if (answer instanceof Error) throw answer; return answer; } }) } },
    document: { addEventListener: (t, f) => { if (t === 'click') hooks.click.push(f); } }, crypto: globalThis.crypto, Uint32Array, setTimeout: () => 0, clearTimeout() {},
    MAP: { COLS: 20, ROWS: 12, N: 240, T: new Array(240).fill(2) }, HEX_W: 24, MAP_FONT: 'serif', NEAR_Z: 4, RES: ['timber', 'iron', 'goods'], REG: { id: REG }, OBS: null, PV: null,
    S: { uid: 'me', db: null, mode: 'world', view: 'cities', nation: { name: 'Testland', loc: { c: 45 }, stock: { timber: stock, iron: stock, goods: stock } } },
    CDV: { army: { ru } }, CMR: { all: new Map(marches.map((m, i) => ['m' + i, { id: 'm' + i, ...m }])) }, cmrDue() {}, camMoveWhy: () => 'free', warNotice: () => '[war]',
    myId: () => 'me', isLake: () => false, territory: () => T, cityState: () => ({ all: [], byCell: new Map() }), fcFreeAt: () => false, gtAtCell: () => null, gdAt: () => null, riverOf: () => null, wndCell: () => -1, lthCell: () => -1, damCell: () => -1, halCell: () => -1,
    hexDist: (a, b) => Math.abs(a - b), caCfg: k => cfg[k] ?? null, caHere: p => p === 'ca1' && here, cellOf: l => l.c, hash: s => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7), esc: s => String(s), cap1: s => s, placePhrase: c => 'at hex ' + c, fmtDate: () => '26 Dec', fmtDur: ms => Math.ceil(ms / 60000) + ' min', peaceWhen: t => 'T' + t, regMs: ms => ms / 4, nameOf: id => NAMES[id] || 'a nation',
    stockNow: n => ({ ...n.stock }), roundStock: s => s, clone: o => structuredClone(o), num0: v => (Number.isFinite(+v) ? +v : 0), stockLimit: (n, k, v) => v, popNow: () => 9, gsOwn: () => ({ l: 0 }), rareNow: () => 0, GD_MAX_V: 1e6, fmtWait: ms => ms + ' ms', fmtPopShort: p => p + '',
    saveSoon() {}, flushNow: async () => {}, remoteDirty: false, remoteBusy: false, saveFailed: false, citySpotProblem: () => '', gtFoundWhy: () => '', lacking: (p, st) => Object.keys(p).filter(k => st[k] < p[k]), costText: p => Object.entries(p).map(([k, v]) => v + ' ' + k).join(', '), list: a => a.join(', '),
    commit: n => { for (const h of hooks.commit) h(n, ctx.S.nation, now); ctx.S.nation = n; }, toast: m => said.push(m), render() {}, updateMapPanel() {}, redrawMaps() {}, go() {}, centerMain() {}, mapTerrCol: () => '#a33', clamp: (x, a, b) => Math.max(a, Math.min(b, x)), mapTW: () => 9, mfxLabel() {},
    shell: () => '', citiesView: () => '', MAP_LAYERS: hooks.layers, MAP_LEGEND: hooks.legend, MAP_TIP: hooks.tip, MAP_PANEL: hooks.panel, COMMIT_HOOKS: hooks.commit, NORM_HOOKS: hooks.norm, NOTIF_SOURCES: hooks.notif,
  });
  vm.runInContext(PAGE + '\n;this.X={CAB,cabCardHTML,cabCitiesHTML,cabIdea,cabSites,cabLeft,cabSettle,cabDue,cabSpotWhy,camMoveWhy,cbgPrice,cbgWhy,cbgRuins,cbgMine,cbgOn,cbgBuild,cbgDue,cbgRuinAt,cbgSceneHex,warNotice};', ctx);
  ctx.X.CAB.mine = mine; return { X: ctx.X, S: ctx.S, CDV: ctx.CDV, T, hooks, sent, said, bell: () => hooks.notif.flatMap(f => f(ctx.S.nation, now)).map(e => e.txt), panel: c => hooks.panel.map(f => f({ cell: c })).join('') };
}
const mineB = (more = {}) => ({ id: 'b1', c: 60, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 3, at: 5, ...more }), card = (P, b) => P.X.cabCardHTML({ id: b.id, hex: b.c, lv: b.lv, nm: b.nm, uid: b.uid || 'me', mine: !b.uid }, P.T, 'cx');

test('the page: a besieged base’s nation is told by whom and until when; its besieger too; and how it ended', () => {
  const now = Date.now(), end = now + 90 * 60000, sg = { by: 'foe', m: 'm1', t: now - 60000, end, due: 'x' }, P = page({ mine: [mineB({ sg })], now });
  assert.match(card(P, mineB()), /<b>Under siege<\/b> by Brask\. The final storm comes in 9[01] min/); assert.match(P.X.warNotice(), /class="notice war cbg-n" data-ca="ca1" data-act="cab-show" data-c="60">.*Brask besieges Fort Ardent.*\[war\]$/);
  assert.ok(P.bell().some(t => /^Brask has laid siege to Fort Ardent\. The final storm comes at T\d+\.$/.test(t))); assert.equal(P.X.camMoveWhy(mineB({ sg }), 1), 'Fort Ardent is under siege. It cannot be moved now.'); assert.equal(P.X.camMoveWhy(mineB(), 1), 'free');
  for (const [how, say] of [['held', 'its last stand held'], ['relief', 'Brask was driven off its hex'], ['left', 'Brask left it'], ['peace', 'the war was over']]) {
    const Q = page({ mine: [mineB({ sg: null, sl: { by: 'foe', t: now - 5, how } })], now }); assert.match(card(Q, mineB()), new RegExp(`The siege by Brask is over: ${say}\\.`)); assert.deepEqual([...Q.bell()], [`The siege of Fort Ardent is over: ${say}.`]); assert.equal(Q.X.warNotice(), '[war]');
  }
  /* the besieger: once a base, whichever of its divisions there says so */
  const g = { nm: 'Camp Onyx', lv: 2, t: now, end }, A = page({ marches: [{ hd: true, to: 70, sg: g }, { hd: true, to: 70, sg: g }, { hd: false, to: 71, sg: null, se: { nm: 'Fort Vigil', t: now, how: 'held' } }, { hd: true, to: 72, sg: null, se: { nm: 'Camp Alder', t: now, how: 'fell' } }], now });
  assert.equal(A.X.cbgMine().length, 1); assert.match(card(A, { id: 't', c: 70, lv: 2, nm: 'Camp Onyx', uid: 'foe' }), /<b>You besiege it\.<\/b> Your final storm comes in 9[01] min/); assert.doesNotMatch(card(A, { id: 't', c: 72, lv: 2, nm: 'x', uid: 'foe' }), /besiege/);
  assert.deepEqual([...A.bell()].map(t => t.replace(/T\d+/, 'T')), ['Your division besieges Camp Onyx. Its final storm comes at T.', 'Your siege of Fort Vigil is over: its last stand held.', 'Camp Alder has fallen to your division.']);
});

test('the page: a siege that is due asks the server at once, once in 30 seconds', async () => {
  const now = Date.now(), P = page({ mine: [mineB({ sg: { by: 'foe', t: 1, end: now - 5 } })] }); P.X.cabDue(); P.X.cabDue(); await new Promise(r => setImmediate(r)); assert.deepEqual(P.sent, ['caResolve']);
  const Q = page({ mine: [mineB({ sg: { by: 'foe', t: 1, end: now + 9e6 } })] }); Q.X.cbgDue(); await new Promise(r => setImmediate(r)); assert.deepEqual(Q.sent, []);
});

test('the page: a ruin is its nation’s to rebuild, on its own land still, at the server’s price, under its old name', async () => {
  const ru = { r1: { c: 100, k: 'camp', w: 'Briar', nm: 'Camp Briar', lv: 2, t: 9, by: 'foe', py: ['cbZZZZZZZZZZ'] } }, B0 = { id: 'n1', c: 100, nm: 'Camp Briar', k: 'camp', w: 'Briar', lv: 1, pay: 'x' };
  const P = page({ mine: [mineB()], ru, answer: { ok: true, base: B0 } });
  /* the second base's price, halved and rounded up: the server's own rule */
  assert.deepEqual({ ...P.X.cbgPrice() }, C.ruinPrice({ timber: 200, iron: 60, goods: 2 }, { 'siege.rebuild': 0.5 })); assert.deepEqual({ ...page({ ru }).X.cbgPrice() }, C.ruinPrice({ timber: 101, iron: 30, goods: 1 }, { 'siege.rebuild': 0.5 }));
  const h = P.X.cabCitiesHTML(); assert.match(h, /Bases in ruins[\s\S]*Camp Briar[\s\S]*once a Camp, it fell to Brask[\s\S]*100 timber, 30 iron, 1 goods, 50% of a new base’s price[\s\S]*data-act="cbg-build" data-id="r1">Rebuild Camp Briar<\/button>[\s\S]*<\/section>$/);
  assert.match(P.panel(100), /The ruins of Camp Briar/); assert.doesNotMatch(P.panel(100), /Found a military base here/); assert.match(P.panel(101), /Found a military base here/);
  /* why not */
  const no = (o, r = ru.r1) => { const Q = page({ ru, ...o }); return Q.X.cbgWhy({ ...r, id: 'r1' }, Q.T, Date.now()); };
  assert.equal(no({}), ''); assert.equal(no({ owner: () => 1 }), 'Its hex is not your land any more. Win it back first.'); assert.match(no({ mine: [mineB({ c: 102 })] }), /at least 3 hexes apart/);
  const full = [1, 2, 3].map(i => mineB({ id: 'b' + i, c: i * 10 })); assert.match(no({ mine: full }), /as many military bases as it may/); assert.equal(no({ mine: full }, { ...ru.r1, mu: true }), '', 'Muster Day’s base does not count'); assert.doesNotMatch(page({ ru, owner: () => 1 }).X.cabCitiesHTML(), /cbg-build/);
  /* the press: the price set aside, the op, the ruin gone from the page */
  await P.X.cbgBuild('r1'); const op = P.sent.find(d => d.op); assert.deepEqual([op.op, op.id, /^cb/.test(op.pay)], ['caRebuild', 'r1', true]); assert.equal(P.S.nation.stock.timber, 4900); assert.equal(P.S.nation.cbe, undefined);
  assert.deepEqual([P.X.cbgRuins().length, P.X.CAB.mine.length, P.said[0]], [0, 2, 'Camp Briar stands again at hex 100.']);
  const R2 = page({ ru, answer: Object.assign(new Error('Win it back first.'), { details: { code: 'ca_ru_held' } }) }); await R2.X.cbgBuild('r1'); assert.equal(R2.S.nation.stock.timber, 5000, 'refused: it all comes back'); assert.match(R2.X.cabCitiesHTML(), /role="alert">Win it back first/);
  /* its name and hex wait for it, and a payment it took pays nothing more */
  const first = page().X.cabIdea(90, 'camp', 0).w; assert.notEqual(page({ ru: { r1: { ...ru.r1, w: first } } }).X.cabIdea(90, 'camp', 0).w, first);
  const paid = page({ ru }); paid.S.nation.cbe = { id: 'cbZZZZZZZZZZ', r: { timber: 5 }, t: 1 }; assert.equal(paid.X.cabLeft(), null); paid.X.cabSettle(); assert.equal(paid.S.nation.cbe, undefined);
  assert.ok(!page({ ru: { r1: { ...ru.r1, c: page().X.cabSites(P.T, Date.now())[0] } } }).X.cabSites(P.T, Date.now()).includes(page().X.cabSites(P.T, Date.now())[0]));
});

test('the page is dark in a real region: no notice, ruin, panel, bell entry or call', async () => {
  const P = page({ here: false, mine: [mineB({ sg: { by: 'foe', t: 1, end: 5 } })], ru: { r1: { c: 100, w: 'Briar', nm: 'Camp Briar', lv: 2, t: 9, by: 'foe' } }, marches: [{ hd: true, to: 70, sg: { nm: 'x', end: 5 } }] });
  assert.equal(P.X.warNotice(), '[war]'); assert.equal(P.X.cabCitiesHTML(), ''); assert.equal(P.panel(100), ''); assert.deepEqual([...P.bell()], []); assert.equal(P.X.cbgRuinAt(100), null);
  P.X.cabDue(); P.X.cbgDue(); await P.X.cbgBuild('r1'); assert.deepEqual(P.sent, []); assert.deepEqual(P.hooks.legend.map(f => f()).filter(Boolean), []); assert.deepEqual(P.hooks.tip.map(f => f({ kind: 'main', cell: 100 })).filter(Boolean), []);
});

test('the divisions section and the map say where a besieger stands, and who has no base', () => {
  const D = read('game/lazy/cadivs.js'), X = read('game/lazy/camarchmap.js');
  /* each with its id, which its buttons send; and nobody is without a base while the bases are not here */
  assert.match(D, /if \(CAB && CAB\.mine === null\) return '';\s*const lost = Object\.entries\(L\.divs\)\.filter\(\(\[, d\]\) => !baseOf\(d\)\)\.map\(\(\[id, d\]\) => \(\{ \.\.\.d, id \}\)\)/);
  assert.match(D, /if \(m\.hd && m\.sg\) return `Besieges \$\{m\.sg\.nm\}/); assert.match(D, /with no base<\/span>/); assert.equal((D.match(/capHTML\(L, lim\)/g) || []).length, 3); assert.match(X, /'besieges the base on'/);
});
