// Holding the hex, and supply by range (#831; docs/ca-marches.md › Holding the hex; ideas 142, 468 and 470 in the private
// design document). This checks that:
//   - range: in supply within the shortest-ranged unit's range of the base, out of it one hex beyond; no base, none;
//   - the penalty is taken once, off either side, whatever else slows it;
//   - win, hold, march on, order home: the division stands on the hex it took, its next march starts there, and its way
//     home stays the whole way back to its base; a route may call held only a hex its nation holds;
//   - the land passes with the referee's seal, which checks out as the game reads it, and counts once in the cap; it stays
//     its owner's in a raid, beyond a border war's hexes, and on a capital's or a city's hex;
//   - a hex held in the field is defended by the division on it, and nobody else while it is rested; lost, it turns home;
//   - an attack on an enemy division on your own land takes no place in the cap;
//   - a hex that changes hands in one run is fought over in the next; a second division joins the first; a move stops short
//     of a hex an enemy division took;
//   - the page: the card says where a division is, its supply and Order home; the nation's game puts each hex its divisions
//     took in the record, once, the ones won while away too;
//   - dark: no client reads who holds what, and a real region refuses while ca1 is off.
// node --test test/ca-hold.test.mjs (in test:fx); in the browser: test/ca-hold-e2e.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { generateKeyPairSync, verify } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as FT from '../functions/ca-fight.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import { sealText, sealText2 } from '../functions/referee-key.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} ≈ ${b}`);
const OFF = caPartsOf(null), REG = 'forbidden', T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN, 'battle.dig': 0.3 };
const CONF = { v: 9, vals: VALS };
const { privateKey: KEY, publicKey: PUB } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const RIFLE = 'boltRifle', TANK = 'landship';
const unit = (branch, m, c, tier = 1) => ({ branch, tier, count: c, sections: 0, exp: 1, morale: 1, m, mk: 1 });
const inf = c => unit('infantry', RIFLE, c), tk = c => unit('tanks', TANK, c);
const LOWLAND = { terrain: 'lowland', forest: false };

/* a line of land on the Reach's own map: the base on L[0], its nation's land up to L[5], enemy land from L[6] on */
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
const HEX = L[6], NEXT = L[7];
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const nationDoc = rec => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army: 1 });
const at = (...uids) => Object.fromEntries(uids.map(u => [u, { t: T0, g: 'c' }]));
/* A, B and C, each at war with the other two; A's base on L[0], B's on L[10], C's beside the hex */
function world({ a = {}, b = {}, c = {}, aDivs, bDivs, cDivs, more = {} } = {}) {
  const side = (u, rec, divs, base, units) => ({ ['nations/' + u]: nationDoc(rec), ['caLedger/' + u]: ledger(units), ['caForces/' + u]: { div: divs, rs: {}, rv: 1, reg: REG, v: 1, t: 0 },
    [`caForces/${u}/bas/b1`]: { reg: REG, c: base, lv: 1, at: 0 } });
  return fakeDb({
    ...side('nA', { name: 'Ardent', wars: at('nB', 'nC'), ...a }, aDivs || { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 60)]) }, L[0], { [TANK]: 120 }),
    ...side('nB', { name: 'Brask', wars: at('nC'), ...b }, bDivs || {}, L[10], { [RIFLE]: 400 }),
    ...side('nC', { name: 'Corvin', ...c }, cDivs || {}, L[10], { [TANK]: 200 }),
    ...more,
  });
}
const get = (db, p) => db.store.get(p);
const rvOf = (db, u) => get(db, 'caForces/' + u).rv;
const mar = (db, id, u = 'nA') => get(db, `caForces/${u}/mar/${id}`);
const hold = (db, c) => get(db, `caHex/${REG}_${c}`);
const battles = db => [...db.store.entries()].filter(([p]) => p.startsWith('caBattles/')).map(([p, d]) => ({ id: p.slice(10), ...d })).sort((x, y) => x.t - y.t);
/* a march asked for as a page asks (caMarch); foe the nation of its enemy hexes */
const depart = (db, h, g, { u = 'nA', d = 'd1', foe = 'nB', now = NOW, e } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: u, reg: REG, parts: OFF, cfg: CONF, now,
  q: MS.marchInput({ rv: rvOf(db, u), d, h, g, e: e || Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
const recall = (db, m, now, u = 'nA') => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: u, reg: REG, parts: OFF, m, now }));
/* a run without the looks at the marches on their way (#856, test/ca-warnings.test.mjs) */
const noLooks = r => Object.assign(r, { ev: r.ev.filter(e => e.k !== 'warn') });
const run = async (db, now, roll = 0) => noLooks(await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: CONF, dice: () => roll, key: KEY }));
const OUT = L.slice(0, 7), OUTG = 'o'.repeat(6) + 'e';
/* A's division d1 takes HEX and stands on it */
async function taken(o) {
  const db = world(o), r = await depart(db, OUT, OUTG), v = await run(db, r.end);
  assert.equal(v.ev[0].r && v.ev[0].r.win, true, JSON.stringify(v.ev));
  return { db, id: r.id, end: r.end, ev: v.ev };
}

test('range: in supply within the shortest-ranged unit’s range of the base, out of it one hex beyond', () => {
  const cfg = K.marchCfg(() => undefined), cols = 200, base = 40 * cols + 100, off = d => base + d;
  const S = (d, units) => K.marchSupply(base, off(d), units, cols, cfg);
  assert.deepEqual(S(12, [inf(5)]), { d: 12, r: 12, ok: true }); assert.deepEqual(S(13, [inf(5)]), { d: 13, r: 12, ok: false });
  assert.equal(S(18, [tk(5)]).ok, true); assert.equal(S(18, [tk(5), inf(1)]).ok, false, 'the shortest-ranged unit decides');
  assert.equal(S(0, [inf(5)]).ok, true, 'at its base');
  for (const base0 of [null, undefined, -1.5]) assert.equal(K.marchSupply(base0, off(1), [inf(5)], cols, cfg).ok, false, 'no base, no supply');
  /* the battalions of a division as the ranges read them, the same on the page and the server */
  assert.deepEqual(K.marchUnits([slot(TANK, 3), slot('nope', 2), null], MS.MARCH_CAT), [{ branch: 'tanks', tier: 1, count: 3 }]);
  assert.deepEqual(K.marchUnits(undefined, MS.MARCH_CAT), []);
});

test('the penalty is taken once, off either side, whatever else slows it', () => {
  const C = FT.fightCfg(VALS), cut = 1 - VALS['battle.supply'], A = { divs: { d1: { units: [tk(60)] } } }, D = { divs: { d1: { units: [inf(150)] } } };
  assert.ok(cut > 0 && cut < 1);
  const go = (o = {}, c = {}) => FT.fightOut({ A, D, div: 'd1', cands: [{ div: 'd1', dug: false, out: false, hold: false, ...c }], guard: [], where: LOWLAND, sea: false, C, roll: 0.5, ...o });
  const base = go();
  close(go({ out: true }).att, base.att * cut, 'the attacker, once'); close(go({ out: true }).def, base.def, 'the defender untouched');
  close(go({ out: true, sea: true }).att, go({ sea: true }).att * cut, 'once beside the sea crossing');
  close(go({}, { out: true }).def, base.def * cut, 'the defender, once'); assert.equal(go({}, { out: true }).who.out, true);
  /* two battalions, one penalty each unit's strength, not two */
  const two = { divs: { d1: { units: [tk(60), inf(40)] } } };
  close(go({ A: two, out: true }).att, go({ A: two }).att * cut, 'however many battalions');
});

test('win, hold, march on, order home: the next march starts on the hex it took, and home is the whole way', async () => {
  const { db, id, end } = await taken(), m = mar(db, id);
  assert.deepEqual({ st: m.st, w: m.w, hd: m.hd, ls: m.ls }, { st: 'in', w: true, hd: true, ls: undefined });
  assert.equal(K.marchAt(m), HEX); assert.equal(K.marchHolds(m, HEX), true);
  assert.deepEqual(hold(db, HEX), { reg: REG, c: HEX, u: 'nA', d: 'nB', m: id, t: end, ps: true });
  assert.equal(get(db, 'caForces/nA').div.d1.mr, id, 'still in the field');
  /* on from there: from the hex it stands on, not from its base */
  await assert.rejects(depart(db, L.slice(0, 8), 'o'.repeat(6) + 'he', { now: end + 5 }), e => code(e) === 'ca_mar_from', 'not from its base again');
  const r = await depart(db, [HEX, NEXT], 'he', { now: end + 5 }), m2 = mar(db, r.id), way = end - NOW;
  assert.deepEqual({ k: r.k, h: m2.h, hb: m2.hb, st: m2.st }, { k: 'at', h: [HEX, NEXT], hb: way, st: 'go' });
  assert.deepEqual({ st: mar(db, id).st, hd: mar(db, id).hd }, { st: 'on', hd: false }, 'the march that brought it there is over');
  assert.equal(get(db, 'caForces/nA').div.d1.rd.p, 2, 'a point spent again: the first one came back on the way');
  await assert.rejects(depart(db, [HEX, NEXT], 'he', { now: end + 6 }), e => code(e) === 'ca_mar_away', 'on its way');
  /* it takes the next hex too, and is ordered home: the way there, all of it, back to its base */
  await run(db, r.end);
  assert.deepEqual([mar(db, r.id).st, mar(db, r.id).hd], ['in', true]);
  const T = r.end + 1000, b = await recall(db, r.id, T);
  assert.equal(b.hm, T + way + (r.end - m2.at[0])); assert.equal(mar(db, r.id).hd, false, 'it holds it no more');
  const h = (await run(db, b.hm)).ev.filter(e => e.k === 'arrive');
  assert.deepEqual(h.map(e => e.r), [{ home: 'b1' }]); assert.equal(get(db, 'caForces/nA').div.d1.mr, undefined);
});

test('a route may call held only a hex its nation holds in the field; a second division joins the first', async () => {
  const { db, id, end } = await taken(), h = L.slice(0, 7);
  await assert.rejects(depart(world(), h, 'o'.repeat(6) + 'h'), e => code(e) === 'ca_mar_hold', 'nobody holds it');
  await assert.rejects(depart(db, L.slice(0, 8), 'o'.repeat(6) + 'eh', { d: 'd2', now: end + 5 }), e => code(e) === 'ca_mar_hold', 'another hex');
  const r = await depart(db, h, 'o'.repeat(6) + 'h', { d: 'd2', now: end + 5 });
  assert.equal(r.k, 'mv'); assert.equal(r.rd, undefined, 'a move spends nothing');
  await run(db, r.end);
  assert.deepEqual([mar(db, r.id).st, mar(db, r.id).hd], ['in', true], 'both hold it');
  /* the first goes home; the hex is still held, and still found */
  await recall(db, id, r.end + 1);
  await assert.rejects(depart(db, [HEX, L[5]], 'ho', { d: 'd1', now: r.end + 2 }), e => code(e) === 'ca_mar_away');
  assert.equal((await depart(db, [HEX, NEXT], 'he', { d: 'd2', now: r.end + 2 })).k, 'at');
  /* a move to a hex held, given up before it arrives: it stops on the last hex it holds */
  const w = await taken(), x = await depart(w.db, h, 'o'.repeat(6) + 'h', { d: 'd2', now: w.end + 5 });
  w.db.store.set(`caHex/${REG}_${HEX}`, { ...hold(w.db, HEX), ps: false });
  await recall(w.db, w.id, w.end + 6); const v = await run(w.db, x.end);
  assert.deepEqual(v.ev.find(e => e.id === mar(w.db, x.id).due || e.r?.stop).r, { to: L[5], stop: true });
  /* an attack that finds its own division there joins it, its point back */
  const y = world(), y1 = await depart(y, OUT, OUTG), y2 = await depart(y, OUT, OUTG, { d: 'd2', now: NOW + 1 });
  await run(y, y1.end); await run(y, y2.end);
  assert.deepEqual({ st: mar(y, y2.id).st, k: mar(y, y2.id).k, hd: mar(y, y2.id).hd, gv: mar(y, y2.id).gv }, { st: 'in', k: 'mv', hd: true, gv: 1 });
  assert.equal(battles(y).length, 1);
});

test('the land passes with the referee’s seal, as the game reads it, and counts once in the cap', async () => {
  const { db, id, end } = await taken(), m = mar(db, id), q = m.cq;
  assert.deepEqual({ c: q.c, t: q.t, d: q.d }, { c: HEX, t: end, d: 'nB' }); assert.equal(m.cw, end);
  const ok = (text, s) => verify('sha256', Buffer.from(text), { key: PUB, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'));
  assert.ok(ok(sealText('nA', HEX, end, ''), q.s)); assert.ok(ok(sealText2('nA', HEX, end, '', 'nB'), q.s2)); assert.ok(!ok(sealText2('nA', HEX, end, '', 'nC'), q.s2));
  /* the game's own text for a seal is this one */
  assert.match(read('game/parts/js/0050-war-alliances-and-spies.js'), /edictum-battle-2/);
  /* the marches on their way hear of the change of hands */
  assert.deepEqual([...db.store.entries()].filter(([p, d]) => p.startsWith('caDue/') && d.k === 'ground').map(([, d]) => d.d), [{ w: { [HEX]: 'nA' } }]);
  /* in the cap: 26 taken and this one leave room for one more, saved in the record or not; 27 and this one do not */
  const conq = n => Array.from({ length: n }, (_, i) => ({ c: 1 + i, t: end - 1000 - i, d: 'nB' })), save = (n, own) => db.store.set('nations/nA', nationDoc({ name: 'Ardent', wars: at('nB', 'nC'), conq: conq(n).concat(own ? [q] : []) }));
  const go = () => db.runTransaction(async tx => { await MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, now: end + 5, q: MS.marchInput({ rv: rvOf(db, 'nA'), d: 'd1', h: [HEX, NEXT], g: 'he', e: { [NEXT]: 'nB' } }) }); throw new Error('room'); });
  for (const own of [false, true]) {
    save(26, own); await assert.rejects(go(), /room/, 'counted once, saved: ' + own);
    save(27, own); await assert.rejects(go(), e => code(e) === 'ca_mar_cap', 'full, saved: ' + own);
  }
});

test('the land stays its owner’s in a raid, beyond a border war’s hexes, and on a capital’s or a city’s hex', async () => {
  const cols = M.cols, loc = c => ({ r: Math.floor(c / cols), c: c % cols }), mine = (g, conq) => ({ wars: { nB: { t: T0, g } }, ...(conq ? { conq } : {}) });
  const why = (me, them = {}) => FT.landStays({ mine: me, them, uid: 'nA', foe: 'nB', to: HEX, cols, now: NOW });
  const took = n => Array.from({ length: n }, (_, i) => ({ c: i, t: T0 + 1 + i, d: 'nB' }));
  assert.equal(why(mine('c')), ''); assert.equal(why(mine('r')), 'raid');
  assert.equal(why(mine('b', took(FT.BORDER_CAP - 1))), ''); assert.equal(why(mine('b', took(FT.BORDER_CAP))), 'border');
  assert.equal(why(mine('c'), { loc: loc(HEX) }), 'cap'); assert.equal(why(mine('c'), { loc: loc(NEXT), cities: [{ c: HEX }] }), 'city');
  assert.equal(why({}), 'war', 'no war, no land');
  assert.equal(FT.BORDER_CAP, Number(/BORDER_CAP=(\d+)/.exec(read('game/parts/js/0050-war-alliances-and-spies.js'))[1]), 'the game’s own limit');
  /* a raid's win: the division holds the hex, no conquest, nothing in the cap */
  const { db, id } = await taken({ a: { wars: { nB: { t: T0, g: 'r' } } } }), m = mar(db, id);
  assert.deepEqual({ hd: m.hd, ls: m.ls, cq: m.cq, cw: m.cw }, { hd: true, ls: 'raid', cq: undefined, cw: undefined });
  assert.equal(hold(db, HEX).ps, false); assert.equal(battles(db)[0].ls, 'raid');
  assert.equal([...db.store.values()].filter(d => d.k === 'ground').length, 0);
});

test('a hex held in the field is defended by the division on it; lost, it turns home, and its land stays B’s', async () => {
  /* a raid: B's land all along, with A's division on it. B marches onto its own land: an attack on that division */
  const o = { a: { wars: { nB: { t: T0, g: 'r' }, nC: { t: T0, g: 'c' } } }, bDivs: { d1: division(1, [slot(RIFLE, 400)]) } };
  const { db, id, end } = await taken(o), back = L.slice(6).reverse();
  const r = await depart(db, back, 'o'.repeat(5), { u: 'nB', now: end + 5 }), m = mar(db, r.id, 'nB');
  assert.deepEqual({ k: r.k, fo: m.fo, ow: m.ow, cs: m.cs, p: r.rd.p }, { k: 'at', fo: 'nA', ow: true, cs: false, p: 2 }, 'a point, no place in the cap');
  await run(db, r.end);
  const [, b] = battles(db);
  assert.deepEqual({ a: b.a, d: b.d, dd: b.dd, dug: b.dug, nd: b.nd, hg: b.hg, ls: b.ls, gp: b.gp }, { a: 'nB', d: 'nA', dd: 'd1', dug: true, nd: 1, hg: false, ls: 'own', gp: null },
    'the division on the hex, dug in; not d2, in range at its base, and not the Home Guard');
  const x = mar(db, id);
  assert.deepEqual({ st: x.st, hd: x.hd, hm: x.hm }, { st: 'back', hd: false, hm: r.end + (end - NOW) }, 'home the way it came');
  assert.equal(get(db, 'caDue/' + x.due).at, x.hm);
  assert.deepEqual({ u: hold(db, HEX).u, ps: hold(db, HEX).ps }, { u: 'nB', ps: true }); assert.equal(mar(db, r.id, 'nB').cq, undefined, 'its own land: nothing to conquer');
  assert.ok((await run(db, x.hm)).ev.some(e => e.r && e.r.home === 'b1')); assert.equal(get(db, 'caForces/nA').div.d1.mr, undefined);
  /* while the division on the hex rests after a battle, the next in range defends it */
  const D = { divs: { d1: { units: [tk(60)] }, d2: { units: [tk(60)] } } }, bases = [{ id: 'b1', c: L[0] }], on = { id: 'm', st: 'in', hd: true, h: OUT, at: [0], to: HEX, div: 'd1' };
  const who = df => FT.defendersOf({ D, army: { div: { d1: { b: 'b1', mr: 'm', ...(df ? { df } : {}) }, d2: { b: 'b1' } } }, bases, to: HEX, cols: M.cols, atk: { h: [NEXT, HEX], end: NOW }, moves: [on], at: NOW, rest: 1000, mcfg: K.marchCfg(() => undefined) });
  assert.deepEqual(who(0), [{ div: 'd1', dug: true, out: false, hold: true }]); assert.deepEqual(who(NOW - 10), [{ div: 'd2', dug: false, out: false, hold: false }]);
});

test('out of supply in the field: the attacker beyond its range fights with the penalty, kept with the battle', async () => {
  const far = (() => { for (let c = 0; c < N; c++) if (M.land[c] && K.marchDist(c, HEX, M.cols) > 40) return c; throw new Error('no far land'); })();
  const fight = async c => {
    const db = world(), r = await depart(db, OUT, OUTG);
    if (c !== undefined) db.store.set('caForces/nA/bas/b1', { reg: REG, c, lv: 1, at: 0 });
    await run(db, r.end); return battles(db)[0];
  };
  const near = await fight(), out = await fight(far);
  assert.deepEqual([near.oa, near.od, out.oa, out.od], [false, false, true, false]);
  close(out.sa, near.sa * (1 - VALS['battle.supply']), 'once'); close(out.sd, near.sd);
});

test('a hex that changes hands in one run is fought over in the next, with the division that took it', async () => {
  /* C sets out for B's hex too, and arrives in the same run just after A took it */
  const db = world({ cDivs: { d1: division(1, [slot(TANK, 200)]) } }), a = await depart(db, OUT, OUTG), back = L.slice(6).reverse();
  const c = await depart(db, back, 'o'.repeat(4) + 'e', { u: 'nC', now: NOW }), late = Math.max(a.end, c.end);
  /* both due in the same run, A's first */
  for (const [id, u, t] of [[a.id, 'nA', late], [c.id, 'nC', late + 1]]) get(db, 'caDue/' + mar(db, id, u).due).at = t;
  const r = await run(db, late + 1);
  assert.deepEqual(r.ev.map(e => [e.u, e.ok, e.r.win ?? e.r.later]), [['nA', true, true], ['nC', true, ['hold']]]);
  assert.equal(mar(db, c.id, 'nC').st, 'go'); assert.equal(battles(db).length, 1);
  await run(db, late + 2);
  const [, b] = battles(db);
  assert.deepEqual({ a: b.a, d: b.d, dd: b.dd, ls: b.ls }, { a: 'nC', d: 'nA', dd: 'd1', ls: '' }, 'with A, whose division holds it and whose land it is now');
  assert.deepEqual([mar(db, a.id).st, hold(db, HEX).u, mar(db, c.id, 'nC').cq.d], ['back', 'nC', 'nA']);
});

test('a move stops short of a hex an enemy division took meanwhile; at peace with the holder, an attack is refused', async () => {
  /* B sets out for its own hex while nobody stands on it; A's raid takes it first */
  const db = world({ a: { wars: { nB: { t: T0, g: 'r' } } }, bDivs: { d1: division(1, [slot(RIFLE, 400)]) } }), a = await depart(db, OUT, OUTG);
  const back = L.slice(6).reverse(), b = await depart(db, back, 'o'.repeat(5), { u: 'nB', now: a.end - 1 });
  assert.equal(b.k, 'mv'); await run(db, a.end); assert.ok(b.end > a.end);
  const v = await run(db, b.end);
  assert.deepEqual(v.ev.filter(e => e.u === 'nB').map(e => e.r), [{ to: NEXT, stop: true }]);
  assert.equal(mar(db, b.id, 'nB').st, 'stop'); assert.equal(battles(db).length, 1, 'no battle nobody asked for');
  /* and marches on from there: the division on the hex is attacked from the next one */
  assert.equal((await depart(db, [NEXT, HEX], 'oo', { u: 'nB', now: b.end + 1 })).k, 'at');
  /* C is at war with B, not with A, whose division stands on B's hex */
  const w = await taken({ a: { wars: { nB: { t: T0, g: 'r' } } }, cDivs: { d1: division(1, [slot(TANK, 60)]) } });
  await assert.rejects(depart(w.db, back, 'o'.repeat(4) + 'e', { u: 'nC', now: w.end + 5 }), e => code(e) === 'ca_mar_war');
});

test('dark: nobody but the server reads who holds a hex, and a real region refuses while ca1 is off', async () => {
  assert.doesNotMatch(read('firestore.rules'), /caHex/); assert.equal(FT.HOLD_COL, 'caHex');
  await assert.rejects(R.resolveRun(fakeDb(), 'meridian', { now: NOW, parts: OFF, conf: CONF, key: KEY }), e => code(e) === 'ca_off');
  await assert.rejects(fakeDb().runTransaction(tx => MS.marchDepart(tx, fakeDb(), { uid: 'nA', reg: 'meridian', parts: OFF, cfg: CONF, q: { rv: 0, d: 'd1', h: [1, 2], g: 'he', e: { 2: 'nB' } }, now: NOW })), e => code(e) === 'ca_off');
  /* one place makes the seals: the callable's battle and the resolver's */
  assert.match(read('functions/index.js'), /from '\.\/referee-key\.js'/); assert.doesNotMatch(read('functions/index.js'), /referee\/key'/);
});

/* ── the page ── */
const lazyOf = name => { const w = {}; vm.runInNewContext(read(`game/lazy/${name}.js`), { window: w }); return w.EdictumLazy[name]; };
const J = x => JSON.parse(JSON.stringify(x));
/* the division cards (game/lazy/cadivs.js), with what the game lends them; the march rules are the real ones */
function card({ mr, m, s = [slot(RIFLE, 60)], supply = 0.25, base = 5000, acts = true, answer } = {}) {
  const core = lazyOf('cadivcore')({}), march = lazyOf('camarchcore')({}), sent = [], toasts = [];
  const CDV = { army: { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, s, ...(mr ? { mr } : {}) } } }, head: { u: Object.fromEntries(s.map(x => [x.m, { 1: { b: x.u[1] } }])) }, off: [], err: '', busy: false, msg: '', ui: {} };
  const CMR = { all: new Map(m ? [[m.id, m]] : []), err: '' }, W = { CDV, CMR, sent, toasts, due: 0, renders: 0 };
  const G = { caPzOn: () => null, S: { nation: {} }, CDV, CAB: {}, CAB_LV: ['', 'Outpost'], CMR, MAP: { COLS: 100 }, esc: x => String(x), render: () => { W.renders++; }, toast: t => toasts.push(t), placePhrase: c => 'in the hills, hex ' + c, cmrDue: () => { W.due++; },
    caCfg: k => (k === 'battle.supply' ? supply : VALS[k] === undefined ? null : VALS[k]), cabMine: () => [{ id: 'B1', at: 1, lv: 1, nm: 'Fort Ardent', c: base }], cabActs: () => acts, fmtWait: ms => Math.round(ms / 60000) + ' min',
    lzMod: n => (n === 'cadivcore' ? core : n === 'camarchcore' ? march : null) };
  const w = { claude: { use: async () => ({ request: async d => { sent.push(J(d)); return answer ? answer(d) : { ok: true, hm: Date.now() + 600000, gv: 0 }; } }) } }, box = { window: w, document: { getElementById: () => null } };
  vm.runInNewContext(read('game/lazy/cadivs.js'), box);
  W.ui = w.EdictumLazy.cadivs(G);
  W.click = a => W.ui.on({ type: 'click', preventDefault() {} }, { dataset: { cdv: a, id: 'D1' }, tagName: 'BUTTON', closest: () => null });
  return W;
}
const field = (more = {}) => ({ id: 'm1', reg: REG, div: 'D1', h: [5000, 5001, 5002], g: 'ooe', at: [0, 1, 2], end: 2, st: 'in', k: 'at', hd: true, w: true, ...more });

test('the card of a division whose passage is over (#927): it leaves that land, or was called back before it came to it', () => {
  const at = Date.now(), say = more => { const W = card({ mr: 'm1', m: field({ g: 'ofo', hd: false, k: 'mv', cb: 'pass', ...more }) }); return W.ui.section().replace(/<[^>]+>/g, ''); };
  assert.match(say({ st: 'go', at: [at - 1e6, at - 5e5, at + 6e5], end: at + 6e5 }), /Its passage is over, so it leaves that land for a hex in the hills, hex 5002: there in 10 min\. It fights nobody on the way\./);
  const back = say({ st: 'back', sb: 0, hm: at + 6e5 }); assert.match(back, /Its passage is over, so it leaves that land for a hex in the hills, hex 5000: there in 10 min\./); assert.doesNotMatch(back, /On its way home|Order home/);
  assert.match(say({ st: 'back', hm: at + 6e5 }), /Called back: the passage it was to go by is over\. On its way home: there in 10 min\./); assert.match(say({ st: 'stop', sc: 0 }), /Stopped on a hex in the hills, hex 5000\. It can march on from there\./);
});

test('the division’s card: where it is, in supply or out of it with what that costs, and Order home', async () => {
  const home = card().ui.section();
  assert.match(home, /<p class="cdv-sup"><b>Supply<\/b> <span class="chip">In supply<\/span> <span class="hint">reaches and defends hexes up to 12 from its base<\/span><\/p>/);
  assert.doesNotMatch(home, /cdv-where|data-cdv="home"/); assert.match(home, /data-cdv="dis"/);
  /* holding a hex two from its base; the server keeps an away division as it is, so no Move and no Disband */
  const W = card({ mr: 'm1', m: field() }), h = W.ui.section();
  assert.match(h, /<b>In the field<\/b> <span>Holds a hex in the hills, hex 5002\. It defends it, and can march on from there\.<\/span>/);
  assert.match(h, /In supply<\/span> <span class="hint">2 hexes from its base; it reaches 12<\/span>/);
  assert.match(h, /data-cdv="home" data-id="D1">Order home<\/button>/); assert.doesNotMatch(h, /data-cdv="dis"|data-cdv="mv"/);
  /* thirteen hexes out: beyond its range */
  const far = card({ mr: 'm1', m: field({ h: [5000, 5012, 5013] }) }).ui.section();
  assert.match(far, /<span class="chip cdv-out">Out of supply<\/span> <span class="hint">13 hexes from its base; it reaches 12, and fights with 25% less strength beyond that<\/span>/);
  assert.match(card({ mr: 'm1', m: field({ h: [5000, 5013] }), supply: null }).ui.section(), /fights with less strength beyond that/, 'the number not set yet');
  assert.match(card({ mr: 'm1', m: field({ ls: 'raid' }) }).ui.section(), /which stays its owner’s land/);
  assert.match(card({ mr: 'm1', m: field({ st: 'stop', sc: 1, hd: false }) }).ui.section(), /Stopped on a hex in the hills, hex 5001/);
  const T = Date.now(), go = card({ mr: 'm1', m: field({ st: 'go', hd: false, end: T + 600000 }) }).ui.section();
  assert.match(go, /On its way to attack a hex in the hills, hex 5002: there in 10 min\./); assert.match(go, /its target is 2 hexes from its base/); assert.match(go, /Order home/);
  assert.doesNotMatch(card({ mr: 'm1', m: field({ st: 'go', end: T - 1 }) }).ui.section(), /Order home/, 'arrived: its battle first');
  const back = card({ mr: 'm1', m: field({ st: 'back', hd: false, hm: T + 300000 }) }).ui.section();
  assert.match(back, /On its way home: there in 5 min\./); assert.doesNotMatch(back, /cdv-sup|Order home|Called back/);
  for (const [cb, by] of [['cease', 'a ceasefire'], ['peace', 'the peace']]) assert.ok(card({ mr: 'm1', m: field({ st: 'back', hd: false, hm: T + 300000, cb }) }).ui.section().includes(`Called back by ${by}. On its way home: there in 5 min.`), cb);
  assert.match(card({ mr: 'm1' }).ui.section(), /Away on a march\./, 'its march not read yet');
  assert.doesNotMatch(card({ mr: 'm1', m: field(), acts: false }).ui.section(), /Order home/, 'a looker-on');
  /* asked twice, then sent */
  W.click('home'); assert.match(W.ui.section(), /It gives up the hex it holds and goes the whole way back to its base\. <button[^>]*data-cdv="home-go"[^>]*>Order the 1st Division home<\/button>/); assert.deepEqual(W.sent, []);
  W.click('home-go'); await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(W.sent, [{ op: 'caMarchBack', m: 'm1' }]); assert.deepEqual([W.CMR.all.get('m1').st, W.CMR.all.get('m1').hd, W.due], ['back', false, 1]);
  assert.deepEqual(W.toasts, ['The 1st Division is on its way home: there in 10 min.']);
  const no = card({ mr: 'm1', m: field(), answer: () => { throw new Error('That march is on its way home already.'); } });
  no.click('home-go'); await new Promise(r => setTimeout(r, 5)); assert.equal(no.CDV.msg, 'That march is on its way home already.'); assert.equal(no.CDV.busy, false);
});

/* the page part (game/parts/js/2026-12-21-ca-marches.js) on stand-ins: what it follows, and the land it takes */
function part({ nation = {}, on = true, wins = [] } = {}) {
  const P = { listens: [], gets: [], commits: [], toasts: [], asked: 0, refuse: false }, q = (path, w = []) => ({ where: (...a) => q(path, [...w, a]), as: n => ({ onSnapshot: f => { P.listens.push({ path, w, n, f }); return () => { P.off = (P.off || 0) + 1; }; } }), get: async () => { P.gets.push(w); return { docs: docsOf(wins) }; } });
  const docsOf = l => l.map(m => ({ id: m.id, data: () => m }));
  const S = { db: { collection: p => q(p) }, uid: 'me', mode: 'world', view: 'map', world: { foe: { name: 'Brask' } }, nation: { founded: 100, conq: [], log: [], ...nation } };
  const box = { S, REG: { id: REG }, MAP: { N: 10000 }, LZ_API: {}, NORM_HOOKS: [], OBS: null, PV: null, caHere: () => on, shell: () => {}, render: () => {}, clone: J, mapNews: () => { P.news = (P.news || 0) + 1; }, myId: () => 'me', REF: { ok: new Map() }, refK: (_, e) => e.s2,
    dedupeConq: a => [...new Map(a.map(e => [e.c, e])).values()], landName: () => 'Reachland', placePhrase: () => 'in the hills', redrawMaps: () => {}, toast: t => P.toasts.push(t), lzMod: () => null,
    commit: n => { P.commits.push(n); if (!P.refuse) S.nation = n; }, setTimeout: () => 0, clearTimeout: () => {}, window: { claude: { use: async () => ({ caResolve: async () => { P.asked++; } }) } }, Date, Map, Math, Number, Object, Promise, Infinity };
  vm.runInNewContext(read('game/parts/js/2026-12-21-ca-marches.js') + '\nthis.shell=shell;this.CMR=CMR;this.cmrTake=cmrTake;', box);
  return Object.assign(P, { S, box, CMR: box.CMR, show: l => P.listens.at(-1).f({ docs: docsOf(l) }), tick: () => new Promise(r => setTimeout(r, 2)) });
}
const won = (c, t, more = {}) => ({ id: 'w' + t, reg: REG, st: 'in', cw: t, h: [1, c], end: t, cq: { c, t, d: 'foe', s: 's' + t, s2: 'z' + t }, ...more });

test('the page: follows the nation’s marches, and puts each hex its divisions took in the record, once', async () => {
  const P = part({ wins: [won(7, 200, { st: 'home' })] });
  P.box.shell();
  assert.deepEqual(P.listens.map(l => [l.path, l.n, J(l.w)]), [['caForces/me/mar', 'ca.marches', [['st', 'in', ['go', 'in', 'stop', 'back']]]]]);
  assert.deepEqual(J(P.gets), [[['cw', '>', 100]]], 'and once the ones won while the player was away');
  P.show([won(8, 300)]); assert.equal(P.commits.length, 0, 'not before those are read'); assert.equal(P.news, 1, 'an open map is drawn again (#836)'); await P.tick();
  assert.deepEqual(J(P.S.nation.conq), [won(7, 200).cq, won(8, 300).cq]); assert.equal(P.S.nation.caq, 300); assert.equal(P.box.REF.ok.get('z300'), true);
  assert.deepEqual(J(P.S.nation.log[0]), { t: 300, k: 'conq', a: 'foe', b: 'Brask', fx: 'Reachland', c: 8 }); assert.deepEqual(P.toasts, ['Your divisions took 2 hexes.']);
  /* once: given up later, it does not come back */
  P.S.nation = { ...P.S.nation, conq: [] }; P.CMR.at = 0; P.show([won(8, 300)]); assert.equal(P.commits.length, 1);
  /* a save refused (another tab has the game) is tried again; a hex with a later word in the record is passed over */
  P.S.nation.conq = [{ c: 9, t: 900 }]; P.refuse = true; P.CMR.at = 0; P.show([won(9, 400), won(10, 500)]); assert.equal(P.S.nation.caq, 300);
  P.refuse = false; P.CMR.at = 0; P.box.shell(); assert.deepEqual(P.S.nation.conq.map(e => [e.c, e.t]), [[9, 900], [10, 500]]); assert.equal(P.S.nation.caq, 500);
  /* another region's, or one without its seals, never */
  P.CMR.at = 0; P.show([won(11, 600, { reg: 'meridian' }), won(12, 700, { cq: { c: 12, t: 700, d: 'foe', s: 's' } })]); assert.equal(P.S.nation.caq, 500);
  /* the saved record keeps the mark */
  const n = {}; P.box.NORM_HOOKS[0](n, { caq: 500 }); assert.equal(n.caq, 500); P.box.NORM_HOOKS[0](n, { caq: 'x' }); assert.equal('caq' in n, false);
  /* a march past its time: the server is asked, once in 30 seconds */
  P.show([won(8, 300, { st: 'go', cq: undefined })]); P.show([won(8, 300, { st: 'go', cq: undefined })]); await P.tick(); assert.equal(P.asked, 1);
  /* dark: nothing followed, asked or saved where Citadel Ares 1 is off */
  const D = part({ on: false, wins: [won(7, 200)] }); D.box.shell(); await D.tick(); assert.deepEqual([D.listens.length, D.gets.length, D.commits.length], [0, 0, 0]);
});
