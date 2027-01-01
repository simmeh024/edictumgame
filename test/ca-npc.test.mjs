// Computer nations' armies (functions/ca-npc-core.js and functions/ca-npc.js; docs/ca-npc-armies.md; #810; ideas 486, 30, 106,
// 350 and 442 in the private design document). This checks that:
//   - the server works a computer nation out as the game does: its people, its budget and its army number (the game's own code
//     is run beside it), and where it stands: every one of them on land, no two on the same hex;
//   - its tier: by its people; in a real region at most one above the median player's and one for each npc.tier.days since the
//     go-live, in the Reach up to every tier there is;
//   - its roster, for every computer nation of every region: as many units as Muster Day gives a player of its brigades, all of
//     them in divisions its bases hold, in designs that check;
//   - its bases: on its own land, never on its capital, a city, a player's land or core, the gap from every other;
//   - the store: mustered once, sealed in the ledger and nothing else held; losses come back a few at a time, never into a base
//     under siege; the oldest models make way; a base that fell is founded again days later; nobody's army but theirs changes;
//   - dark: a real region is refused while ca1 is off, and nothing is written there; on, it is mustered at tier I;
//   - the timer (one read when nothing is due), the Reach's reset, and ca1's go-live step;
//   - they count neither among the players a region's median is taken of, nor in any ranking.
// Marches, battles, sieges and odds against them: test/ca-npc-war.test.mjs. In a browser: test/ca-npc-e2e.mjs.
//   node --test test/ca-npc.test.mjs (in test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-npc-core.js';
import * as N from '../functions/ca-npc.js';
import { ledgerCounts, ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { divSlots, layoutOf, slotCount } from '../functions/ca-div-core.js';
import { divLimits } from '../functions/ca-divisions.js';
import { designCheck } from '../functions/ca-designs.js';
import { hexDistIn, regionGrid, regionLand } from '../functions/ca-bases.js';
import { landStays } from '../functions/ca-fight.js';
import { shielded, warOf } from '../functions/war-rules.js';
import { MUSTER_SHOPS } from '../functions/ca-muster.js';
import { titleOf } from '../functions/ca-forces.js';
import { modelOf } from '../functions/ca-models.js';
import { EXILE_ID } from '../functions/exile-npc.js';
import { CA_GOLIVE } from '../functions/ca-golive.js';
import { FR_TICK_JOBS } from '../functions/forbidden-tick.js';
import { caPartsOf } from '../functions/ca-gate.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const DAY = 864e5, H = 36e5, NOW = Date.UTC(2027, 1, 28), OFF = caPartsOf(null), ON = { ca1: true }, REACH = 'forbidden', REAL = DATA.regions.find(R => R.npcs.length > 4).id;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN }, conf = (more = {}) => ({ v: 9, vals: { ...VALS, ...more } });
const ALL = [...DATA.regions, DATA.hidden].flatMap(R => C.npcsOf(R.id));
const get = (db, p) => db.store.get(p), under = (db, p) => [...db.store.entries()].filter(([k]) => k.startsWith(p) && !k.slice(p.length).includes('/')).map(([k, d]) => ({ id: k.slice(p.length), ...d }));
const basesOf = (db, id) => under(db, `caForces/${id}/bas/`), armyOf = (db, id) => get(db, 'caForces/' + id), countsOf = (db, id) => ledgerCounts(get(db, 'caLedger/' + id));
const seals = (db, id) => [...db.store.entries()].filter(([k]) => k.startsWith(`caLedger/${id}/`)).flatMap(([, d]) => d.e || []).sort((a, b) => a.n - b.n);
const unitsIn = a => Object.values(a.div).reduce((t, d) => t + d.s.reduce((x, s) => x + slotCount(s), 0), 0) + Object.values(a.rs || {}).flat().reduce((x, s) => x + slotCount(s), 0);
const sum = counts => Object.values(counts).reduce((t, a) => t + Object.values(a).reduce((x, y) => x + y, 0), 0);
const big = C.npcsOf(REACH).find(x => x.id === 'npc-forbidden-graticule'), mid = C.npcsOf(REACH).find(x => x.id === 'npc-forbidden-nullmark');

test('the server works a computer nation out as the game does: its people, its budget and its army number', () => {
  const p40 = read('game/parts/js/0040-helpers.js'), p50 = read('game/parts/js/0050-war-alliances-and-spies.js'), p120 = read('game/parts/js/0120-migration.js');
  const cut = (s, re) => { const m = s.match(re); assert.ok(m, 'the game no longer has ' + re); return m[0]; };
  const box = { Math, Object, DAY, ROOM: Object.fromEntries(ALL.map(x => [x.id, x.room])), EPOCH: DATA.npcEpoch, HALF: DATA.npcPop, T: NOW };
  vm.runInNewContext(`const NPC_EPOCH=EPOCH,NPC_ROOM=ROOM,pol=n=>n.policies,popNow=n=>npcPop(n,T);let BUDGET=[];
    ${cut(p120, /function npcPop\(n,now\)\{[^\n]+/)}
    ${cut(p40, /function npcBudget\(s\)\{\n[^\n]+\n\}/)}
    ${cut(p50, /function armyMult\(n\)\{[^\n]+/)}
    ${cut(p50, /function armyRaw\(n,e\)\{[\s\S]*?\n\}/)}
    of=x=>{const n={npc:true,id:x.id,s:x.s,pop:Math.max(0.1,x.pop*HALF),budget:npcBudget(x.s),policies:Object.fromEntries((x.pol||[]).map(p=>[p,true]))};BUDGET=Object.keys(n.budget).map(k=>[k]);return {pop:popNow(n),army:armyRaw(n)};};`, box);
  for (const x of ALL) {
    const g = box.of(x);
    assert.ok(Math.abs(g.pop - C.npcPopAt(x, NOW)) < 1e-9 * g.pop, x.id + ' people'); assert.ok(Math.abs(g.army - C.npcArmy(x, NOW)) < 1e-9 * g.army, `${x.id} army ${g.army} ${C.npcArmy(x, NOW)}`);
  }
  assert.ok(C.npcPopAt(big, NOW + 60 * DAY) > C.npcPopAt(big, NOW), 'it grows');
});

test('where they stand: each on land of its region, and no two on the same hex', () => {
  assert.ok(ALL.length > 250);
  for (const R of [...DATA.regions, DATA.hidden]) {
    const land = regionLand(R.id), taken = new Map();
    for (const x of C.npcsOf(R.id)) {
      const g = C.npcGround(x.id);
      assert.ok(g && g.land[0] === g.cap && g.land.length > 1, x.id);
      for (const c of new Set([...g.land, ...g.cities])) { assert.ok(land[c], `${x.id}: ${c} is land`); assert.equal(taken.get(c), undefined, `${x.id} and ${taken.get(c)} on ${c}`); taken.set(c, x.id); }
    }
  }
  assert.deepEqual([C.npcGround(EXILE_ID), C.npcOf(EXILE_ID)], [null, null], 'the exiles of Haalesh settle while the server runs: no army'); assert.equal(C.npcOf(big.id, REAL), null, 'another region’s');
});

test('its record as the battle rules read one: a war the player declared, a peace of one side, its capital and cities', () => {
  const g = C.npcGround(big.id), { cols } = regionGrid(REACH), t = NOW - DAY, mine = { wars: { [big.id]: { t, g: 'c' } } }, rec = C.npcRec(big.id, REACH, mine, 'nA');
  assert.equal(rec.loc.r * cols + rec.loc.c, g.cap); assert.deepEqual(warOf(mine, 'nA', rec, big.id, NOW), { since: t, g: 'c', offA: false }); assert.equal(shielded(rec, NOW), false);
  const made = { ...mine, peace: { [big.id]: t + 5 } }; assert.equal(warOf(made, 'nA', C.npcRec(big.id, REACH, made, 'nA'), big.id, NOW), null, 'it takes every peace at once');
  assert.equal(warOf({}, 'nA', C.npcRec(big.id, REACH, {}, 'nA'), big.id, NOW), null, 'no war, none');
  const stays = c => landStays({ mine, them: rec, uid: 'nA', foe: big.id, to: c, cols, now: NOW });
  assert.ok(g.cities.length > 0); assert.ok(stays(g.cap), 'its capital stays its own'); assert.ok(stays(g.cities[0]), 'and its cities'); assert.equal(stays(g.land.find(c => c !== g.cap && !g.cities.includes(c))), '', 'other land passes');
  assert.equal(C.npcRec(big.id, REAL, mine, 'nA'), null); assert.equal(C.npcRec('npc-7', REACH, mine, 'nA'), null);
});

test('its tier: by its people in the Reach; in a real region held to the median player and the days since the go-live', () => {
  const at = (pop, o) => C.npcTier({ pop: pop / DATA.npcPop, room: 1, s: {} }, DATA.npcEpoch, { vals: VALS, ...o }), reach = { reach: true };
  assert.deepEqual([at(5, reach), at(20, reach), at(90, reach)], [1, 2, 3]);
  const since = DATA.npcEpoch, day = n => ({ since: since - n * DAY });
  assert.equal(at(90, { ...day(0), median: 3 }), 1, 'the first day'); assert.equal(at(90, { ...day(29), median: 3 }), 1); assert.equal(at(90, { ...day(30), median: 3 }), 2); assert.equal(at(90, { ...day(60), median: 3 }), 3);
  assert.equal(at(90, { ...day(900), median: 1 }), 2, 'at most one above the median player'); assert.equal(at(90, { ...day(900), median: 2 }), 3); assert.equal(at(5, { ...day(900), median: 3 }), 1, 'and never past what its people allow');
  assert.equal(C.medianTier([]), 1); assert.equal(C.medianTier([1, 1, 3]), 1); assert.equal(C.medianTier([1, 2, 3]), 2); assert.equal(C.medianTier([1, 1, 2, 3]), 1, 'the lower of the two in the middle');
  assert.equal(C.NPC_TIER_TOP, 3, 'the tiers the catalogue has today: a new one joins by itself');
});

test('its roster: for every computer nation, today and in a year, all its units fit in the divisions its bases hold', () => {
  for (const now of [NOW, NOW + 365 * DAY]) for (const x of ALL) for (const reach of [true, false]) {
    const R = C.npcRoster(x, now, { vals: VALS, reach, since: now, median: 1 });
    assert.equal(R.want.reduce((t, w) => t + w.c, 0), R.u, x.id); assert.equal(R.u, Math.ceil(R.b * VALS['muster.perBrigade'] - 1e-9)); if (!reach) assert.equal(R.tier, 1);
    assert.ok(R.d >= 1 && R.n >= 1 && R.n <= Math.min(C.NPC_BASES_MAX, R.d) && R.d <= R.n * VALS['bases.level.divisions'][R.lv - 1], `${x.id} ${JSON.stringify([R.d, R.n, R.lv])}`); assert.ok(R.gr >= 1 && R.gr <= 4);
    for (const w of R.want) { assert.deepEqual(designCheck(w.rec), [], JSON.stringify(w.rec)); assert.equal(modelOf(w.m).tier, w.tier); }
    /* the roster of the day, in one go: nothing left over at a base */
    const bases = Array.from({ length: R.n }, (_, i) => ({ id: 'b' + i, lv: R.lv })), lim = divLimits(VALS, bases);
    let k = 0; const G = C.npcGrow(layoutOf({}, null, bases), { R, lim, budget: R.u, newId: () => 'd' + k++, now, rd: { gr: 1, p: 1 }, tierOf: m => modelOf(m).tier });
    assert.equal(G.built.reduce((t, b) => t + b.c, 0), R.u, x.id); assert.equal(Object.keys(G.L.divs).length, R.d); assert.deepEqual(G.gone, []);
    assert.equal(Object.values(G.L.rs).flat().length, 0, `${x.id}: every unit is in a division (${R.u} in ${R.d})`); for (const d of Object.values(G.L.divs)) assert.ok(d.s.length <= divSlots(lim, d));
  }
});

test('its models: by how martial it is; its marks by its science, and as drawn while the sections’ numbers are not set', () => {
  const x = (mil, sci = 0) => ({ s: { mil, sci } }), W = MUSTER_SHOPS, m = (y, t) => W.map(w => C.npcModel(y, w, t).role); assert.equal(W.length, 2);
  assert.deepEqual(m(x(80), 2), ['offensive', 'offensive']); assert.deepEqual(m(x(20), 2), ['defensive', 'defensive']); assert.deepEqual(m(x(50), 3), ['balanced', 'balanced']); assert.equal(C.npcModel(x(50), W[0], 9), null, 'a tier nobody has yet');
  const M = C.npcModel(x(80), W[0], 2), d = (sci, v = VALS) => C.npcDesign(x(80, sci), W[0], M, v).mark;
  assert.deepEqual([d(10), d(40), d(90)], [1, 6, 11]); assert.equal(d(90, { ...VALS, 'battle.sections.cap': null }), 1); assert.equal(C.npcDesign(x(80, 90), W[0], C.npcModel(x(80), W[0], 1), VALS).mark, 1, 'tier I is every nation’s blueprint');
});

test('where a base stands: on its own empty land, off players’ land and cores, the gap from every other', () => {
  const { cols } = regionGrid(REACH), ground = C.npcGround(big.id), at = (o = {}) => C.npcSpot({ ground, cols, shut: new Set(), caps: [], bases: [], gap: 3, ...o }), a = at();
  assert.ok(ground.land.includes(a) && a !== ground.cap && !ground.cities.includes(a)); assert.notEqual(at({ shut: new Set([a]) }), a);
  const b = at({ bases: [{ hex: a }] }); assert.ok(hexDistIn(a, b, cols) >= 3); assert.ok(hexDistIn(a, at({ caps: [a] }), cols) > C.NPC_CORE || hexDistIn(at({ caps: [a] }), ground.cap, cols) < hexDistIn(at({ caps: [a] }), a, cols), 'not in a player’s core');
  const few = { cap: 10, cities: [], land: [10, 11, 12] };
  assert.equal(C.npcSpot({ ground: few, cols: 50, bases: [{ hex: 13 }], gap: 3 }), -1, 'no room for the gap'); assert.equal(C.npcSpot({ ground: few, cols: 50, bases: [{ hex: 13 }], gap: 3, first: true }), 11, 'its first stands closer, never on another'); assert.equal(C.npcSpot({ ground: few, cols: 50, shut: new Set([11, 12]), bases: [], gap: 3, first: true }), -1);
});

test('the Reach’s are mustered at once, sealed in the ledger, with their bases on the map; a second time changes nothing', async () => {
  const db = fakeDb({ 'nations/nA': { reg: REACH, j: '{}' } }), r = await N.npcRegion(db, REACH, { parts: OFF, conf: conf(), now: NOW }), list = C.npcsOf(REACH);
  assert.deepEqual([r.n, r.muster, r.failed], [list.length, list.length, []]);
  const hexes = [], { cols } = regionGrid(REACH), tiers = new Set();
  for (const x of list) {
    const a = armyOf(db, x.id), bs = basesOf(db, x.id), p = get(db, 'caPublic/' + x.id), c = countsOf(db, x.id), g = C.npcGround(x.id);
    assert.equal(unitsIn(a), a.np.u, x.id); assert.equal(sum(c), a.np.u, 'every unit held is in the ledger'); assert.ok(seals(db, x.id).every(e => e.o === N.NPC_O)); assert.ok(bs.length >= 1 && Object.keys(a.div).length >= 1);
    assert.deepEqual(p.bases.map(b => b.hex).sort(), bs.map(b => b.c).sort()); assert.equal(p.reg, REACH);
    for (const b of bs) { assert.ok(g.land.includes(b.c) && b.c !== g.cap && !g.cities.includes(b.c)); hexes.push(b.c); }
    const L = layoutOf(c, a, bs), lim = divLimits(VALS, bs); for (const b of L.bases) assert.ok(Object.values(L.divs).filter(d => d.b === b).length <= lim.divs[b]);
    assert.deepEqual(L.loose, {}); assert.equal(Object.values(a.div).filter(d => d.g).length, 1, 'one Guard division'); tiers.add(a.np.tr);
    for (const m of Object.keys(c)) if (modelOf(m).tier > 1) assert.deepEqual(designCheck((({ reg, v, t, id, ...d }) => d)(get(db, `caForces/${x.id}/des/${m}`))), [], m);
  }
  assert.deepEqual([...tiers].sort(), [1, 2, 3], 'armies of tiers I to III'); assert.deepEqual(Object.values(get(db, 'caBaseMap/' + REACH).n).flatMap(x => x.bases.map(b => b.hex)).sort(), [...hexes].sort(), 'every one on the region’s base map (#1200)');
  let near = 0; hexes.forEach((a, i) => hexes.slice(i + 1).forEach(b => { assert.notEqual(a, b); if (hexDistIn(a, b, cols) < 3) near++; })); assert.equal(near, 0, 'the gap between every two');
  assert.equal(titleOf(1e9, VALS['power.titles']), 'hyper'); assert.notEqual(get(db, 'caPublic/' + big.id).title, get(db, 'caPublic/npc-forbidden-ibidem').title);
  const was = structuredClone([...db.store.entries()].filter(([k]) => !k.startsWith('caNpc/'))), s = await N.npcRegion(db, REACH, { parts: OFF, conf: conf(), now: NOW + 1000 });
  assert.deepEqual([s.n, s.already], [0, list.length]); assert.deepEqual([...db.store.entries()].filter(([k]) => !k.startsWith('caNpc/')), was);
});

/* one nation mustered, and its next turns: the hours of the Reach's clock pass four times as fast */
const REACH_X = 4, TURN = 6 * H / REACH_X;
async function one(x = big, o = {}) {
  const db = fakeDb(o.docs || {}), cfg = conf(o.vals), shut = o.shut || (() => N.npcShut(db, REACH)), turn = now => N.npcTurn(db, x, { reg: REACH, parts: OFF, cfg, since: NOW, median: 1, shutOf: shut, now });
  return { db, turn, r: await turn(NOW) };
}
/* n units of a division gone, as a battle takes them */
function lose(db, id, d, i, n) {
  const a = armyOf(db, id), s = a.div[d].s[i], mk = Object.keys(s.u)[0]; s.u = { ...s.u, [mk]: s.u[mk] - n };
  const L = ledgerNext(get(db, 'caLedger/' + id), [{ k: 'lose', m: s.m, mk: Number(mk), c: n, r: 'b1' }], { now: NOW + 1, o: 'resolver' }); db.store.set('caLedger/' + id, L.head);
}

test('losses come back a few at a time: npc.refill.share of the roster a turn, and never more than the roster', async () => {
  const { db, turn } = await one(), a = armyOf(db, big.id), u = a.np.u, d = Object.keys(a.div)[0], most = Math.round(u * 0.05);
  lose(db, big.id, d, 0, 20); assert.equal(sum(countsOf(db, big.id)), u - 20);
  assert.equal((await turn(NOW + 60000)).already, true, 'not before its time');
  const r = await turn(NOW + TURN); assert.deepEqual([r.u, sum(countsOf(db, big.id))], [Math.min(20, most), u - 20 + Math.min(20, most)]);
  let last = 0; for (let i = 2; i < 6; i++) last = (await turn(NOW + i * TURN)).u;
  const now = armyOf(db, big.id); assert.equal(sum(countsOf(db, big.id)), now.np.u); assert.equal(unitsIn(now), now.np.u); assert.ok(last <= most); assert.ok(now.rv > a.rv, 'a new revision');
});

/* a size at which this nation has three divisions, each at a base of its own */
const THREE = { 'npc.division': 40 };
test('a division lost whole is formed again; nothing comes into a base under siege, nor into one that stands alone in it', async () => {
  const { db, turn } = await one(mid, { vals: THREE }), a = armyOf(db, mid.id), [d1] = Object.keys(a.div), gone = a.div[d1], lost = gone.s.map(s => ({ k: 'lose', m: s.m, mk: Number(Object.keys(s.u)[0]), c: slotCount(s), r: 'b1' }));
  delete a.div[d1]; db.store.set('caLedger/' + mid.id, ledgerNext(get(db, 'caLedger/' + mid.id), lost, { now: NOW + 1, o: 'resolver' }).head);
  for (const b of basesOf(db, mid.id)) get(db, `caForces/${mid.id}/bas/${b.id}`).sg = { by: 'nA', end: NOW + 9 * DAY, m: 'm1', c: b.c, due: 'x' };
  assert.equal((await turn(NOW + TURN)).u, 0, 'every base is besieged');
  for (const b of basesOf(db, mid.id)) get(db, `caForces/${mid.id}/bas/${b.id}`).sg = null;
  for (let i = 2; i < 12; i++) await turn(NOW + i * TURN);
  const n = armyOf(db, mid.id); assert.equal(Object.keys(n.div).length, 3); assert.equal(unitsIn(n), n.np.u); assert.ok(!n.div[d1], 'a new one, with a new number of its own'); assert.equal(new Set(Object.values(n.div).map(d => d.n)).size, 3);
});

test('the roster full, the oldest models make way for its newest, as many at a time; the ledger has both', async () => {
  const x = { ...mid }, { db, turn } = await one(x, { vals: { 'npc.tier.people': [1e10] } }), a = armyOf(db, x.id); assert.equal(a.np.tr, 1);
  const cfg = conf(), next = now => N.npcTurn(db, x, { reg: REACH, parts: OFF, cfg, since: NOW, median: 1, shutOf: () => N.npcShut(db, REACH), now }); void turn;
  const r = await next(NOW + TURN); assert.equal(r.tier, 3); assert.ok(r.gone > 0 && r.gone === r.u, JSON.stringify(r)); const c1 = countsOf(db, x.id); assert.equal(sum(c1), a.np.u);
  for (let i = 2; i < 45; i++) await next(NOW + i * TURN);
  const c = countsOf(db, x.id), R = C.npcRoster(x, NOW + 44 * TURN, { vals: VALS, reach: true }); assert.deepEqual(Object.fromEntries(Object.entries(c).map(([m, k]) => [m, Object.values(k).reduce((p, q) => p + q, 0)])), Object.fromEntries(R.want.map(w => [w.m, w.c])));
  assert.ok(seals(db, x.id).some(e => e.k === 'disband' && e.m === 'boltRifle')); assert.equal(unitsIn(armyOf(db, x.id)), sum(c)); assert.ok(get(db, `caForces/${x.id}/des/${R.want[0].m}`));
});

test('a base that fell is founded again npc.base.days later, on another hex if a division holds the old one', async () => {
  const { db, turn } = await one(mid, { vals: THREE }), bs = basesOf(db, mid.id), b = bs[0], a = armyOf(db, mid.id), day = 3 * DAY / REACH_X; assert.equal(bs.length, 3);
  db.store.delete(`caForces/${mid.id}/bas/${b.id}`); db.store.set(`caHex/${REACH}_${b.c}`, { reg: REACH, c: b.c, u: 'nA', d: mid.id });
  for (const d of Object.values(a.div)) if (d.b === b.id) d.b = '';
  db.store.set('caLedger/' + mid.id, ledgerNext(get(db, 'caLedger/' + mid.id), [{ k: 'base', x: b.id, v: 0 }], { now: NOW + 1, o: 'resolver' }).head);
  const r = await turn(NOW + TURN); assert.equal(r.bases, 2); assert.ok(Object.values(armyOf(db, mid.id).div).every(d => basesOf(db, mid.id).some(y => y.id === d.b)), 'its divisions have a base again: one stands higher'); assert.ok(armyOf(db, mid.id).np.bl);
  assert.equal((await turn(NOW + TURN + day - 60000)).bases, 2); const v = await turn(NOW + TURN + day + TURN); assert.equal(v.bases, 3); assert.ok(!basesOf(db, mid.id).some(y => y.c === b.c)); assert.equal(armyOf(db, mid.id).np.bl, undefined);
});

test('no land to stand on: no base, its Home Guard alone, and it is tried again', async () => {
  const x = C.npcsOf(REACH).find(y => y.id === 'npc-forbidden-ibidem'), full = new Set(C.npcGround(x.id).land); let shut = full;
  const { db, turn, r } = await one(x, { shut: () => ({ shut, caps: [] }) });
  assert.deepEqual([r.bases, r.divs, r.u], [0, 0, 0]); assert.equal(sum(countsOf(db, x.id)), 0); assert.ok(get(db, 'caPublic/' + x.id), 'it has a summary, so the page lists marches on its land');
  shut = new Set(); const v = await turn(NOW + 4 * DAY); assert.equal(v.bases, 1); assert.ok(v.u > 0);
});

test('dark: a real region is refused while ca1 is off and nothing is written; on, its nations are mustered at tier I', async () => {
  const db = fakeDb({ 'nations/nA': { reg: REAL, j: '{}' } }), was = db.store.size;
  await assert.rejects(N.npcRegion(db, REAL, { parts: OFF, conf: conf(), now: NOW }), e => code(e) === 'ca_off'); await assert.rejects(N.npcTurn(db, C.npcsOf(REAL)[0], { reg: REAL, parts: OFF, cfg: conf(), since: NOW, median: 1, shutOf: () => null, now: NOW }), e => code(e) === 'ca_off');
  assert.equal(db.store.size, was); await assert.rejects(N.npcReseed(db, { reg: REAL }), e => code(e) === 'ca_off');
  /* a player of tier III and two of tier I: the median is I, so tier II at most, and only after npc.tier.days */
  for (const [u, m] of [['nA', 'mediumTank'], ['nB', 'landship'], ['nC', 'boltRifle']]) { db.store.set('nations/' + u, { reg: REAL, j: '{}' }); db.store.set('caLedger/' + u, ledgerNext(ledgerEmpty(), [{ k: 'build', m, mk: 1, c: 5 }], { now: NOW, o: 'test' }).head); }
  assert.equal(await N.playersTier(db, REAL), 1);
  const r = await N.npcRegion(db, REAL, { parts: ON, conf: conf(), now: NOW }), rich = C.npcsOf(REAL).slice().sort((a, b) => C.npcPopAt(b, NOW) - C.npcPopAt(a, NOW))[0]; assert.deepEqual([r.muster, r.failed], [C.npcsOf(REAL).length, []]);
  assert.ok(C.npcsOf(REAL).every(x => armyOf(db, x.id).np.tr === 1)); assert.deepEqual([get(db, 'caNpc/' + REAL).mt, get(db, 'caNpc/' + REAL).due], [1, NOW + 6 * H]);
  await N.npcRegion(db, REAL, { parts: ON, conf: conf(), now: NOW + 29 * DAY }); assert.equal(armyOf(db, rich.id).np.tr, 1); await N.npcRegion(db, REAL, { parts: ON, conf: conf(), now: NOW + 95 * DAY }); assert.equal(armyOf(db, rich.id).np.tr, 2, 'at most one above the median player');
  assert.deepEqual(['nA', 'nB', 'nC'].map(u => get(db, 'caForces/' + u)), [undefined, undefined, undefined], 'no player’s army changes');
});

test('numbers not set yet: nothing is written, and they are named', async () => {
  const db = fakeDb({}), r = await N.npcRegion(db, REACH, { parts: OFF, conf: conf({ 'muster.mix': null, 'ready.points': null }), now: NOW }); assert.deepEqual(r.missing, ['muster.mix', 'ready.points']); assert.equal(db.store.size, 0);
  for (const k of Object.values(C.NPC_CFG)) { const e = SCHEMA.entries[k]; assert.ok('def' in e && e.issue === 810 && e.part === 'ca1' && !e.secret, k); }
});

test('the timer: one read when no turn is due, the Reach mustered the first time, a real region when its hour comes', async () => {
  const db = fakeDb({}), a = await N.npcTick(db, { reach: true, conf: conf(), now: NOW }); assert.equal(a.regions[REACH].muster, C.npcsOf(REACH).length);
  assert.deepEqual(await N.npcTick(db, { reach: true, conf: conf(), now: NOW + TURN - 1 }), { status: 'idle' }); assert.equal((await N.npcTick(db, { reach: true, conf: conf(), now: NOW + TURN })).status, 'ran');
  const w = fakeDb({}), noon = NOW + 12 * H; assert.deepEqual(await N.npcTick(w, { parts: ON, conf: conf(), now: noon }), { status: 'idle' }, 'a region nobody mustered waits for the day’s first tick');
  const v = await N.npcTick(w, { parts: ON, conf: conf(), now: NOW, regions: [REAL] }); assert.equal(v.regions[REAL].muster, C.npcsOf(REAL).length); assert.equal((await N.npcTick(w, { parts: ON, conf: conf(), now: NOW + 6 * H, regions: [REAL] })).regions[REAL].n, C.npcsOf(REAL).length);
  const said = []; N.npcTickLog({ status: 'ran', regions: { a: { failed: [{ id: 'x' }] }, b: { n: 1, failed: [] } } }, { log: { error: (...x) => said.push(x), info: () => said.push('info') } }); assert.equal(said.length, 1); assert.deepEqual(Object.keys(said[0][1]), ['a']);
  assert.deepEqual(FR_TICK_JOBS.map(j => j.id), ['certamen', 'resolver', 'npcs', 'basemap']); assert.match(read('functions/ca-tick.js'), /if \(r\.status !== 'off'\) npcTickLog\(await npcTick\(db, \{ parts: await caParts\(db\) \}\)\);/, 'never while ca1 is off');
});

test('the Reach’s reset takes their armies away and musters them afresh', async () => {
  const db = fakeDb({}); await N.npcRegion(db, REACH, { parts: OFF, conf: conf(), now: NOW }); const u = armyOf(db, big.id).np.u;
  lose(db, big.id, Object.keys(armyOf(db, big.id).div)[0], 0, 30); db.store.set(`caForces/${big.id}/bas/x`, { reg: REACH, c: 1, lv: 1, scn: true, nm: 'Camp Ember' });
  const r = await N.npcReseed(db, { conf: conf(), now: NOW + 5000 }); assert.equal(r.muster, C.npcsOf(REACH).length); assert.equal(sum(countsOf(db, big.id)), u); assert.equal(get(db, `caForces/${big.id}/bas/x`), undefined); assert.equal(armyOf(db, big.id).np.t, NOW + 5000);
  assert.match(read('functions/fr-reset.js'), /await npcReseed\(frDb\(\), \{ now \}\)/);
});

test('ca1’s go-live: a step after Muster Day; its dry run writes nothing', async () => {
  assert.deepEqual(CA_GOLIVE.ca1.steps.map(s => s.id), ['muster', 'buildings', 'npcs', 'pause']); assert.equal(CA_GOLIVE.ca1.ready, false); assert.ok(Object.isFrozen(N.NPC_STEP));
  const real = DATA.regions.reduce((t, R) => t + R.npcs.length, 0), db = fakeDb({}), D = await N.npcDry(db, { conf: conf(), now: NOW }); assert.deepEqual([D.n, D.already, D.none, db.store.size], [real, 0, [], 0]); assert.deepEqual(Object.keys(D.mix).sort(), ['boltRifle', 'landship'], 'tier I on the first day');
  assert.match(N.npcLines(D)[0], new RegExp(`^${real} computer nations would get an army: ${D.units} tier I units`)); assert.deepEqual(N.npcLines({ missing: ['npc.division'] }), ['These numbers are not set yet: npc.division.']);
  const x = C.npcsOf(REAL)[0]; db.store.set('caForces/' + x.id, { np: { t: 1 } }); assert.equal((await N.npcDry(db, { conf: conf(), now: NOW })).already, 1);
});

test('the modules load whichever of them comes first', async () => {
  const { execFile } = await import('node:child_process'), url = f => new URL('../functions/' + f, import.meta.url).href;
  const load = f => new Promise(ok => execFile(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(url(f))})`], { timeout: 60000 }, (e, _, err) => ok(e ? f + ': ' + String(err).split('\n').find(l => /Error/.test(l)) : '')));
  assert.deepEqual((await Promise.all(['ca-npc.js', 'ca-npc-core.js', 'ca-march-due.js', 'ca-muster-day.js', 'ca-power.js', 'fr-reset.js', 'forbidden.js', 'forbidden-tick.js', 'ca-tick.js', 'ca-golive.js'].map(load))).filter(Boolean), []);
});

test('they are no players: the region’s median, know-how, the rankings and today’s old army leave them out', () => {
  const src = read('functions/ca-npc.js'); assert.match(src, /collection\('nations'\)\.where\('reg', '==', reg\)\.select\(\)/, 'the median is of saved nations: a computer nation has none');
  assert.ok(ALL.every(x => C.isNpc(x.id)), 'and every id says so'); assert.doesNotMatch(src, /collection\('(?:nations|summaries|nationp)[^)]*\)[^;]*\.(?:set|update|create)\(/);
});
