// War with a computer nation's army (#810; docs/ca-npc-armies.md): the marches, battles, sieges, odds and titles of Citadel
// Ares, against armies functions/ca-npc.js has mustered, in the Forbidden Reach. This checks that:
//   - a march sets out against its land in a war with it, and in no other case: not without a war, not after a peace (which it
//     takes at once), not against a nation that keeps no army;
//   - the battle on arrival is fought by the real rules against what defends the hex: a division in range, or its Home Guard,
//     worked out from the army number the game shows; its losses are sealed in its own ledger, and it writes no save;
//   - land won passes with a sealed conquest, as today's attack on it does; its capital and cities stay its own, and the
//     division holds the hex;
//   - its base is besieged, and stormed with real dice; when it falls the land passes, its divisions go to its other bases, and
//     its next turns bring the losses back; a peace ends the siege;
//   - the odds: asked for its land, within the range of the battle, with nothing private read;
//   - its title follows its army after a battle; a report is written for the player alone;
//   - dark: a real region refuses while ca1 is off.
//   node --test test/ca-npc-war.test.mjs (in test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-npc-core.js';
import * as N from '../functions/ca-npc.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as O from '../functions/ca-odds.js';
import * as P from '../functions/ca-power.js';
import * as R from '../functions/ca-resolver.js';
import { slotCount } from '../functions/ca-div-core.js';
import { designsOf } from '../functions/ca-designs.js';
import { ledgerCounts, ledgerEmpty, ledgerNext, ledgerVerify } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), REG = 'forbidden', NOW = Date.UTC(2027, 1, 1), T0 = NOW - 864e5, H = 36e5;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5 }, CONF = { v: 9, vals: VALS };
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const TANK = 'landship', M = MS.regionMap(REG);
const FOE = 'npc-forbidden-nullmark', x = C.npcOf(FOE), G = C.npcGround(FOE), LAND = new Set(G.land);
const get = (db, p) => db.store.get(p), under = (db, p) => [...db.store.entries()].filter(([k]) => k.startsWith(p) && !k.slice(p.length).includes('/')).map(([k, d]) => ({ id: k.slice(p.length), ...d }));
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), division = (n, slots) => ({ b: 'b1', n, at: 0, rd: { gr: 5, p: 5, t: 0 }, s: slots });
const armyIn = a => Object.values(a.div).reduce((t, d) => t + d.s.reduce((y, s) => y + slotCount(s), 0), 0) + Object.values(a.rs || {}).flat().reduce((y, s) => y + slotCount(s), 0);
const sum = db => Object.values(ledgerCounts(get(db, 'caLedger/' + FOE))).reduce((t, a) => t + Object.values(a).reduce((p, q) => p + q, 0), 0);

/* the land beside a hex that is not its: where the player's own hex, or a division of theirs, stands */
const nbrs = c => K.marchNbrs(c, M.cols, M.rows).filter(y => M.land[y]);
/* a player beside hex c, whose base is on a hex next to it, with a division of tanks strong enough to win */
const beside = c => nbrs(c).find(y => !LAND.has(y)) ?? nbrs(c).find(y => y !== G.cap);
async function world(c, { a = {}, tanks = 240, war = true, over = 1 } = {}) {
  const from = beside(c), div = { d1: division(1, Array.from({ length: 4 }, () => slot(TANK, tanks / 4))), d2: division(2, Array.from({ length: 4 }, () => slot(TANK, tanks / 4))) };
  /* its army first, as it stands before the player comes: a player's land and core would keep its bases off them */
  const db = fakeDb({});
  await N.npcTurn(db, x, { reg: REG, parts: OFF, cfg: CONF, since: T0, median: 1, shutOf: () => N.npcShut(db, REG), now: NOW - H * over });
  for (const [k, d] of Object.entries({
    'nations/nA': { reg: REG, army: 1, name: 'Ardent', j: JSON.stringify({ name: 'Ardent', pop: 90, loc: { r: Math.floor(from / M.cols), c: from % M.cols }, ...(war ? { wars: { [FOE]: { t: T0, g: 'c' } } } : {}), ...a }) },
    'caLedger/nA': ledgerNext(ledgerEmpty(), [{ k: 'build', m: TANK, mk: 1, c: tanks * 2 }], { now: T0, o: 'test' }).head,
    'caForces/nA': { div, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, 'caForces/nA/bas/b1': { reg: REG, c: from, k: 'fort', w: 'Vigil', nm: 'Fort Vigil', lv: 5, at: 0, n: 1 },
    'caPublic/nA': { v: 1, reg: REG, bases: [{ id: 'b1', hex: from, lv: 5, nm: 'Fort Vigil' }], t: 0 },
  })) db.store.set(k, d);
  return { db, from };
}
const depart = (db, from, c, { d = 'd1', foe = FOE, now = NOW, h = [from, c] } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, now, q: MS.marchInput({ rv: get(db, 'caForces/nA').rv, d, h, g: 'o'.repeat(h.length - 1) + 'e', e: { [c]: foe } }) }));
const run = async (db, now, roll = 0) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: CONF, dice: () => roll, key: KEY }); for (const e of r.ev) if (e.why) throw new Error(e.k + ': ' + e.why); return r; };
const march = (db, id) => get(db, `caForces/nA/mar/${id}`), battles = db => under(db, 'caBattles/');
/* land of its on the border that is none of its capital, cities or bases */
const plain = db => { const no = new Set([G.cap, ...G.cities, ...under(db, `caForces/${FOE}/bas/`).map(b => b.c)]); return G.land.find(c => !no.has(c) && nbrs(c).some(y => !LAND.has(y))); };
const PLAIN = await (async () => plain((await world(G.land[1])).db))();

test('a march sets out against its land in a war with it, and in no other case', async () => {
  const { db, from } = await world(PLAIN), r = await depart(db, from, PLAIN); assert.equal(r.k, 'at'); assert.equal(march(db, r.id).fo, FOE);
  const no = await world(PLAIN, { war: false }); await assert.rejects(depart(no.db, no.from, PLAIN), e => code(e) === 'ca_mar_war');
  const made = await world(PLAIN, { a: { peace: { [FOE]: T0 + 5 } } }); await assert.rejects(depart(made.db, made.from, PLAIN), e => code(e) === 'ca_mar_war', 'it took the peace at once');
  const gave = await world(PLAIN, { a: { surr: { [FOE]: T0 + 5 } } }); await assert.rejects(depart(gave.db, gave.from, PLAIN), e => code(e) === 'ca_mar_war');
  for (const foe of ['npc-7', 'npc-cloudspine-free-haalesh', 'npc-cloudspine-dhaluun']) await assert.rejects(depart(db, from, PLAIN, { d: 'd2', foe }), e => code(e) === 'ca_mar_npc', foe);
  assert.match(MS.MARCH_START_WHY.ca_mar_npc, /keeps no army/);
});

test('the battle: against a division in range or its Home Guard, its losses sealed in its own ledger; land won passes', async () => {
  const { db, from } = await world(PLAIN), had = sum(db), r = await depart(db, from, PLAIN), v = await run(db, r.end); void v;
  const m = march(db, r.id), [b] = battles(db); assert.equal(m.w, true); assert.ok(b, 'a battle is kept');
  assert.equal(m.cq.d, FOE); assert.equal(m.cq.c, PLAIN); assert.ok(m.cq.s && m.cq.s2, 'sealed for the save'); assert.equal(get(db, `caHex/${REG}_${PLAIN}`).ps, true, 'the land passed');
  const a = get(db, 'caForces/' + FOE); assert.ok(sum(db) <= had); assert.equal(armyIn(a), sum(db), 'what it holds is what its ledger has'); assert.equal(get(db, 'nations/' + FOE), undefined, 'no save is written for it');
  const e = [...db.store.entries()].filter(([k]) => k.startsWith(`caLedger/${FOE}/`)).flatMap(([, d]) => d.e || []); assert.ok(!e.some(y => y.k === 'lose') === (sum(db) === had)); assert.deepEqual(ledgerVerify(get(db, 'caLedger/' + FOE), e.sort((p, q) => p.n - q.n)), { ok: true });
});

test('its capital and its cities stay its own: the division holds the hex, and the land does not pass', async () => {
  for (const c of [G.cap, ...G.cities.slice(0, 1)]) {
    const { db, from } = await world(c), r = await depart(db, from, c); await run(db, r.end);
    const m = march(db, r.id); assert.equal(m.w, true); assert.ok(m.ls, 'the land stays: ' + m.ls); assert.equal(m.cq, undefined); assert.equal(get(db, `caHex/${REG}_${c}`).ps, false);
  }
});

test('its divisions are worth having: in the Reach today the best of them defends before the Home Guard does, wherever it matters', async () => {
  const F = await import('../functions/ca-fight.js'), S = await import('../functions/ca-strength.js'), FC = F.fightCfg(CONF.vals);
  const tanks = F.guardUnits(40, FC.guard, FC.str).filter(u => u.m === TANK).map(u => ({ ...u, count: 240 })), A = { divs: { d1: { units: tanks } } }, ats = [];
  for (const y of C.npcsOf(REG)) {
    const db = fakeDb({}); await N.npcTurn(db, y, { reg: REG, parts: OFF, cfg: CONF, since: NOW, median: 1, shutOf: () => N.npcShut(db, REG), now: NOW });
    const army = get(db, 'caForces/' + y.id), D = S.armyNow({ L: { head: get(db, 'caLedger/' + y.id) }, designs: designsOf(Object.fromEntries(under(db, `caForces/${y.id}/des/`).map(({ id, ...d }) => [id, d])), Object.keys(get(db, 'caLedger/' + y.id).u)), army }, FC.str);
    const p = (cands, guard) => F.fightOut({ A, D, div: 'd1', cands, guard, where: { terrain: 'lowland', forest: false }, sea: false, C: FC, roll: 0.5 }).p;
    const hg = p([], F.guardUnits(C.npcArmy(y, NOW), FC.guard, FC.str)), best = Math.min(...Object.keys(army.div).map(div => p([{ div, dug: false, out: false }], [])));
    if (Math.min(hg, best) < 0.95) { ats.push(y.id); assert.ok(best < hg, `${y.id}: ${JSON.stringify([army.np, best, hg])}`); }
  }
  assert.ok(ats.length >= 15, 'the choice matters for most of them: ' + ats.length);
});

test('the Home Guard alone where none of its divisions can reach: worked out from the army number the game shows', async () => {
  const { db, from } = await world(PLAIN), a = get(db, 'caForces/' + FOE); assert.equal(C.armyNumber(FOE, null, NOW), C.npcArmy(x, NOW));
  db.store.set('caForces/' + FOE, { ...a, div: {} }); db.store.set('caLedger/' + FOE, ledgerEmpty());
  const r = await depart(db, from, PLAIN); await run(db, r.end); const m = march(db, r.id), [b] = battles(db); assert.equal(m.w, true); assert.ok(m.p < 1 && m.p > 0); assert.ok(b);
  const none = await world(PLAIN, { tanks: 4 }), y = none.db; y.store.set('caForces/' + FOE, { ...get(y, 'caForces/' + FOE), div: {} }); y.store.set('caLedger/' + FOE, ledgerEmpty());
  const q = await depart(y, none.from, PLAIN); await run(y, q.end, 0.9999); assert.equal(march(y, q.id).w, false, 'one unit does not beat it'); assert.ok(march(y, q.id).p < m.p, 'and its chance is worse');
});

/* a siege of its base nearest the player's land */
async function besieged(o = {}) {
  const probe = (await world(PLAIN)).db, bs = under(probe, `caForces/${FOE}/bas/`), c = bs[0].c, { db, from } = await world(c, o);
  const B = under(db, `caForces/${FOE}/bas/`).find(b => b.c === c); assert.ok(B, 'the same bases every time');
  const r = await depart(db, from, c); await run(db, r.end); const h = get(db, `caHex/${REG}_${c}`); assert.ok(h.sg, 'the base is besieged'); return { db, c, B, r, sg: h.sg };
}
test('its base is besieged and stormed with real dice: it falls, the land passes, its divisions go to its others, and it recovers', async () => {
  const { db, c, B, r, sg } = await besieged(), bases = under(db, `caForces/${FOE}/bas/`).length, u = get(db, 'caForces/' + FOE).np.u;
  assert.equal(get(db, `caForces/${FOE}/bas/${B.id}`).sg.by, 'nA'); assert.equal((await N.npcTurn(db, x, { reg: REG, parts: OFF, cfg: CONF, since: T0, median: 1, shutOf: () => N.npcShut(db, REG), now: r.end + 6 * H })).already, undefined, 'its turns go on');
  const v = await run(db, sg.end), e = v.ev.find(y => y.k === 'siege').r; assert.deepEqual([e.over, e.land], ['fell', 'passed']); assert.equal(march(db, r.id).cq.d, FOE);
  const a = get(db, 'caForces/' + FOE); assert.equal(under(db, `caForces/${FOE}/bas/`).length, bases - 1); assert.ok(Object.values(a.div).every(d => d.b !== B.id)); assert.ok(!get(db, 'caPublic/' + FOE).bases.some(b => b.id === B.id)); assert.ok(sum(db) < u);
  let last; for (let i = 1; i < 60; i++) last = await N.npcTurn(db, x, { reg: REG, parts: OFF, cfg: CONF, since: T0, median: 1, shutOf: () => N.npcShut(db, REG), now: sg.end + i * 1.5 * H });
  assert.equal(sum(db), get(db, 'caForces/' + FOE).np.u, 'its losses are back'); assert.equal(last.bases, bases); assert.ok(!under(db, `caForces/${FOE}/bas/`).some(b => b.c === c), 'on another hex: that one is the player’s now');
});
test('the storm can fail, and a peace ends the siege', async () => {
  const { db, sg, r, B } = await besieged(), f = await run(db, sg.end, 0.999999); assert.equal(f.ev.find(y => y.k === 'siege').r.over, 'held', 'real dice: only the scenario’s base falls for sure'); assert.equal(march(db, r.id).cq ?? null, null); assert.ok(get(db, `caForces/${FOE}/bas/${B.id}`));
  const w = await besieged(), rec = JSON.parse(get(w.db, 'nations/nA').j); get(w.db, 'nations/nA').j = JSON.stringify({ ...rec, peace: { [FOE]: w.r.end + 5 } });
  const v = await run(w.db, w.sg.end); assert.equal(v.ev.find(y => y.k === 'siege').r.over, 'peace'); assert.equal(get(w.db, `caForces/${FOE}/bas/${w.B.id}`).sg ?? null, null);
});

test('the odds of an attack on it hold the battle’s own chance, and read nothing private of it', async () => {
  const { db, from } = await world(PLAIN), seen = [], of = db.runTransaction.bind(db);
  const ask = c => of(tx => O.oddsAnswer({ ...tx, get: y => (seen.push(y.path || 'query'), tx.get(y)), getAll: (...rs) => (seen.push(...rs.filter(y => y && y.path).map(y => y.path)), tx.getAll(...rs)) }, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, q: O.oddsInput({ c, f: FOE, d: [['d1', 0]] }), now: NOW }));
  const A = await ask(PLAIN), o = A.d.d1 || Object.values(A.d)[0], [lo, hi] = o.p; assert.equal(A.foe.t, get(db, 'caPublic/' + FOE).title); assert.ok(A.foe.gs > 0, 'its Home Guard is known: its army number is public');
  assert.deepEqual([...new Set(seen.filter(p => p.includes(FOE)))].sort(), ['caForces/nA/spy/' + FOE, 'caPublic/' + FOE, 'nations/' + FOE]);
  const r = await depart(db, from, PLAIN); await run(db, r.end); const p = march(db, r.id).p; assert.ok(p >= lo - 0.011 && p <= hi + 0.011, `${lo} ≤ ${p} ≤ ${hi}`);
  await assert.rejects(of(tx => O.oddsAnswer(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, q: O.oddsInput({ c: PLAIN, f: 'npc-7', d: [['d1', 0]] }), now: NOW })), e => code(e) === 'ca_odd_gone');
});

test('its title follows its army; the player alone gets a report', async () => {
  const { db } = await world(PLAIN), was = get(db, 'caPublic/' + FOE), a = get(db, 'caForces/' + FOE); assert.notEqual(was.title, 'militia');
  db.store.set('caForces/' + FOE, { ...a, div: {}, rs: {} }); db.store.set('caLedger/' + FOE, ledgerEmpty()); const out = await P.powerTitles(db, [FOE], { reg: REG, parts: OFF, vals: VALS, now: NOW });
  assert.equal(out[FOE], 'militia'); assert.deepEqual(get(db, 'caPublic/' + FOE).bases, was.bases, 'its bases stay in it');
  const w = await world(PLAIN), r = await depart(w.db, w.from, PLAIN); await run(w.db, r.end); assert.ok(![...w.db.store.keys()].some(k => k.startsWith(`nations/${FOE}`) || (k.includes(FOE) && /rep|warn|bell/.test(k))));
});

test('dark: a real region refuses while ca1 is off', async () => {
  const { db, from } = await world(PLAIN); await assert.rejects(db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: 'meridian', parts: OFF, cfg: CONF, now: NOW, q: MS.marchInput({ rv: 1, d: 'd1', h: [from, PLAIN], g: 'oe', e: { [PLAIN]: FOE } }) })), e => code(e) === 'ca_off');
});
