// One document a region with every nation's public summary (functions/ca-base-map.js, docs/ca-base-map.md; #1200), on the
// stand-in Firestore: every writer of a summary writes its copy, a founding reads one document for the gap, the daily check
// repairs a copy that differs, and nothing of it is read or written in a real region while ca1 is off. With the military buildings
// that move to the first base (#808): the mark and the raised base are in it after each step of the go-live and the turn-back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fakeDb } from './ca-fake-db.mjs';
import * as M from '../functions/ca-base-map.js';
import * as F from '../functions/ca-forces.js';
import * as B from '../functions/ca-bases.js';
import { musterNation, musterRegionPlan } from '../functions/ca-muster-day.js';
import { moveNation } from '../functions/ca-bld-move.js';
import { npcRegion } from '../functions/ca-npc.js';
import { npcGround, npcsOf } from '../functions/ca-npc-core.js';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { caPartsOf } from '../functions/ca-gate.js';
import { tickRegions } from '../functions/ca-tick.js';
import { FR_TICK_JOBS } from '../functions/forbidden-tick.js';
import { ledgerEmpty } from '../functions/ca-ledger.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const REG = 'forbidden', REAL = 'meridian', OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), NOW = Date.UTC(2027, 0, 10, 12), DAY = 864e5;
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), get = (db, p) => db.store.get(p), code = e => e && e.details && e.details.code;
const AT = [100, 250, 1000, 4000, 15000], VALS = Object.fromEntries(Object.entries(SCHEMA.entries).filter(([, e]) => 'def' in e).map(([k, e]) => [k, e.def]));
const b1 = (hex, more = {}) => ({ id: 'b' + hex, hex, lv: 1, nm: 'Fort Ardent', ...more });
const face = doc => { const { v, t, reg, ...x } = doc; return x; };
const sum = (reg, bases, more = {}) => ({ v: 1, t: 1, reg, bases, ...more });
/* every summary of a region, as the map must hold them */
const truth = (db, reg) => Object.fromEntries([...db.store].filter(([p, d]) => p.startsWith('caPublic/') && d.reg === reg).map(([p, d]) => [p.slice(9), face(d)]));
const held = (db, reg = REG) => (get(db, 'caBaseMap/' + reg) || {}).n;
/* counts what a transaction and the database's own gets read, by path */
function counted(db) {
  const seen = [], note = (x, r) => { if (x._run) for (const s of r.docs.length ? r.docs : [{ ref: { path: '(none)' } }]) seen.push(s.ref.path); else seen.push(x.path); return r; };
  const run = db.runTransaction, all = db.getAll;
  db.getAll = async (...rs) => { const r = await all(...rs); for (const s of r) seen.push(s.ref.path); return r; };
  db.runTransaction = fn => run(tx => { const g = tx.get, a = tx.getAll; return fn({ ...tx, get: async x => note(x, await g(x)), getAll: async (...rs) => { const r = await a(...rs); for (const s of r) seen.push(s.ref.path); return r; } }); });
  return seen;
}

test('a summary written is on the region’s map with it, whole, and every other nation’s is left as it was', async () => {
  const db = fakeDb({ 'caBaseMap/forbidden': { v: 1, t: 1, reg: REG, ck: 5, n: { 'npc-x': { bases: [b1(9)], title: 'great' }, nA: { bases: [b1(1)], title: 'militia', bl: 7, sf: 9 } } } });
  await db.runTransaction(async tx => { F.publicSet(tx, db, 'nA', { reg: REG, parts: OFF, src: { bases: [b1(2), b1(3, { lv: 2 })], power: 300 }, titles: AT, now: NOW }); });
  assert.deepEqual(get(db, 'caBaseMap/forbidden'), { v: 1, t: NOW, reg: REG, ck: 5, n: { 'npc-x': { bases: [b1(9)], title: 'great' }, nA: { bases: [b1(2), b1(3, { lv: 2 })], title: 'regional' } } }, 'nothing of the old one lingers');
  assert.deepEqual(held(db).nA, face(get(db, 'caPublic/nA')));
  /* in a batch, and the first of its region: a document that is not whole yet (no ck) */
  const fresh = fakeDb(); await F.publicWrite(fresh, { uid: 'nB', reg: REG, src: { bases: [b1(4)] }, parts: OFF, titles: AT, now: NOW });
  assert.deepEqual(get(fresh, 'caBaseMap/forbidden'), { v: 1, t: NOW, reg: REG, n: { nB: { bases: [b1(4)] } } });
});

test('the other writers of a summary: a casus belli’s blame, a win without a shot, a war without one', async () => {
  for (const was of [null, sum(REG, [b1(1)], { title: 'great', wn: 2 })]) {
    const db = fakeDb(was ? { 'caPublic/nA': was, 'caBaseMap/forbidden': { ck: 1, n: { nA: face(was) } } } : {}), snap = await db.doc('caPublic/nA').get();
    await db.runTransaction(async tx => { F.publicBlame(tx, db, 'nA', { reg: REG, parts: OFF, snap, bl: NOW + 5, now: NOW }); });
    assert.deepEqual(held(db), truth(db, REG)); assert.equal(held(db).nA.bl, NOW + 5); assert.equal(held(db).nA.title, was ? 'great' : undefined);
    await db.runTransaction(async tx => { const s = await tx.get(db.doc('caPublic/nA')); F.publicWon(tx, db, 'nA', { reg: REG, parts: OFF, snap: s, now: NOW }); F.publicAggress(tx, db, 'nA', { reg: REG, parts: OFF, snap: s, ag: NOW + 9, now: NOW }); });
    assert.deepEqual(held(db), truth(db, REG)); assert.deepEqual([held(db).nA.wn, held(db).nA.ag, held(db).nA.bases.length], [was ? 3 : 1, NOW + 9, was ? 1 : 0]);
  }
  /* beside a summary the same run writes whole (kept), before and after it */
  for (const first of [true, false]) {
    const db = fakeDb({ 'caPublic/nA': sum(REG, [b1(1)], { title: 'great' }) }), kept = {};
    await db.runTransaction(async tx => {
      const snap = await tx.get(db.doc('caPublic/nA')); kept.kept = F.publicKeep(snap);
      const whole = () => F.publicSet(tx, db, 'nA', { reg: REG, parts: OFF, src: { ...kept.kept, bases: [b1(1), b1(8)] }, titles: AT, now: NOW });
      if (!first) whole(); F.publicBlame(tx, db, 'nA', { reg: REG, parts: OFF, snap, bl: NOW + 5, kept, now: NOW }); if (first) whole();
    });
    assert.deepEqual(held(db), truth(db, REG)); assert.deepEqual([held(db).nA.bases.length, held(db).nA.bl, held(db).nA.title], [2, NOW + 5, 'great']);
  }
});

test('a nation that is gone leaves the map, and so does one whose summary moves to another region', async () => {
  const db = fakeDb({ 'caPublic/nA': sum(REAL, [b1(1)]), 'caPublic/nB': sum(REAL, [b1(5)]), 'caPublic/nC': sum(REG, [b1(7)]), 'caBaseMap/meridian': { ck: 1, n: { nA: { bases: [b1(1)] }, nB: { bases: [b1(5)] } } } });
  await F.forcesForget(db, 'nA');
  assert.deepEqual(held(db, REAL), { nB: { bases: [b1(5)] } }); assert.equal(get(db, 'caPublic/nA'), undefined); assert.equal(get(db, 'caBaseMap/meridian').ck, 1);
  await db.runTransaction(async tx => { const s = await tx.get(db.doc('caPublic/nB')); F.publicSet(tx, db, 'nB', { reg: 'greywater', parts: ON, src: { ...F.publicKeep(s), bases: [b1(6)] }, titles: AT, now: NOW }); });
  assert.deepEqual([held(db, REAL), held(db, 'greywater')], [{}, { nB: { bases: [b1(6)] } }]); assert.ok(!('reg' in held(db, 'greywater').nB), 'the region itself is in no copy');
  /* one without a summary, as every nation of a real region while ca1 is off: nothing of the map is written */
  const dark = fakeDb({ 'nations/nZ': { reg: REAL } }); await F.forcesForget(dark, 'nZ'); assert.deepEqual([...dark.store.keys()], ['nations/nZ']);
});

/* a region of 250 nations with a base each, and one that founds (nA) */
const CFG = { v: 3, vals: VALS }, G = B.regionGrid(REG), LAND = B.regionLand(REG), SPOT = LAND.findIndex((x, c) => x && LAND[c + 1] && LAND[c + 2] && LAND[c + 3]);
const PAY = 'cbTest000001', GAP = VALS['bases.gap'];
function region({ near = -1, map = true, n = 250 } = {}) {
  const docs = { 'nations/nA': { reg: REG, pop: 500, j: JSON.stringify({ name: 'Ardent', pop: 500, popAt: NOW, pk: 500, cbe: { id: PAY, r: { timber: 9e4, iron: 9e4, goods: 9e4 }, t: 1 } }) }, 'caLedger/nA': ledgerEmpty() }, faces = {};
  for (let i = 0; i < n; i++) { const s = sum(REG, [b1(i || near < 0 ? G.cols * (G.rows - 1) + i : near)], { title: 'militia' }); docs['caPublic/u' + i] = s; faces['u' + i] = face(s); }
  if (map) docs['caBaseMap/forbidden'] = { v: 1, t: 1, reg: REG, ck: NOW, n: faces };
  return fakeDb(docs);
}
const found = (db, c = SPOT) => db.runTransaction(tx => B.baseFound(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CFG, gap: GAP, grid: G, land: LAND, c, k: 'fort', w: 'Ardent', pay: PAY, now: NOW }));

test('a founding reads one document for the gap, however many nations the region has', async () => {
  const db = region(), seen = counted(db), r = await found(db);
  assert.equal(r.ok, true); assert.deepEqual(seen.filter(p => /^ca(BaseMap|Public|BaseReg)\//.test(p)).sort(), ['caBaseMap/forbidden', 'caPublic/nA'], 'the map, and its own summary');
  const small = region({ n: 1 }), few = counted(small); await found(small); assert.equal(seen.length, few.length, 'as many reads in a region of 250 as in one of 1'); assert.ok(seen.length < 15, String(seen.length));
  assert.equal(held(db).nA.bases[0].hex, SPOT); assert.equal(Object.keys(held(db)).length, 251); assert.deepEqual(held(db), truth(db, REG)); assert.equal(get(db, 'caBaseMap/forbidden').ck, NOW);
  /* the gap, from that document alone */
  for (const [hex, why] of [[SPOT, 'ca_base_taken'], [SPOT + GAP - 1, 'ca_base_near']]) { const d = region({ near: hex }), was = structuredClone([...d.store]); await assert.rejects(found(d), e => code(e) === why); assert.deepEqual([...d.store], was, 'nothing written'); }
  assert.equal((await found(region({ near: SPOT + GAP }))).ok, true, 'exactly the gap');
});

test('the first founding of a region without a whole document reads the summaries once, and makes it whole', async () => {
  for (const part of [null, { v: 1, t: 1, reg: REG, n: { u3: { bases: [] } } }]) {
    const db = region({ map: false }); if (part) db.store.set('caBaseMap/forbidden', part);
    const seen = counted(db); await found(db);
    assert.equal(seen.filter(p => p.startsWith('caPublic/u')).length, 250); assert.deepEqual(held(db), truth(db, REG)); assert.equal(Object.keys(held(db)).length, 251); assert.equal(get(db, 'caBaseMap/forbidden').ck, NOW);
  }
  await assert.rejects(found(region({ map: false, near: SPOT + 1 })), e => code(e) === 'ca_base_near', 'the gap is kept all the same');
});

/* a city's military buildings as a save has them, and what they come to at a base (#808) */
const old = (k, x = {}) => ({ k, s: 1e12, d: 1e12 + 1, ...x }), MIL = [old('barracks', { ug: 2 }), old('armoury'), old('farm')];

test('a first base founded after the muster, with the buildings that move in (#808): its new level and the mark are on the map, for no read more', async () => {
  const plain = region(), few = counted(plain); await found(plain); assert.equal(held(plain).nA.mb, undefined, 'a nation not mustered has no mark');
  for (const map of [true, false]) {
    const db = region({ map, n: 5 }), n = db.store.get('nations/nA'), rec = JSON.parse(n.j); db.store.set('nations/nA', { ...n, j: JSON.stringify({ ...rec, cities: [{ id: 'c1', c: SPOT + 1, b: MIL }] }) });
    db.store.set('caForces/nA', { v: 1, t: 1, reg: REG, mu: { t: 1, loose: true } });
    const seen = counted(db), r = await found(db); assert.equal(r.base.lv, 3); if (map) assert.equal(seen.length, few.length);
    assert.deepEqual([held(db).nA.mb, held(db).nA.bases.map(b => [b.hex, b.lv])], [NOW, [[SPOT, 3]]]); assert.deepEqual(held(db), truth(db, REG)); assert.equal(Object.keys(held(db)).length, 6);
  }
  /* a mark got in another region stays behind with that region's map: here its buildings stand in its cities. One got here is kept */
  for (const [was, mb] of [[REAL, undefined], [REG, 7]]) {
    const db = region({ n: 2 }); db.store.set('caPublic/nA', sum(was, [b1(1)], { title: 'great', bl: 5, mb: 7 })); db.store.set('caBaseMap/' + REAL, { v: 1, t: 1, reg: REAL, ck: 1, n: was === REAL ? { nA: { bases: [b1(1)], mb: 7 } } : {} });
    db.store.set('caForces/nA', { v: 1, t: 1, reg: was, mu: { t: 1 }, mb: { t: 7, g: was, b: 'x', l: {} } }); db.store.set('caForces/nA/bas/b1', { v: 1, t: 1, reg: REG, c: SPOT + 9, lv: 1, at: 1, n: 1, nm: 'Fort Onyx', mu: true });
    await found(db); assert.deepEqual([held(db).nA.mb, held(db).nA.bl, held(db, REAL)], [mb, 5, {}], was); assert.deepEqual(held(db), truth(db, REG));
  }
});

test('ca1’s go-live step by step, turned back and live again (#808): after each the map is what the summaries say', async () => {
  const vals = { ...VALS, ...STAND_IN }, conf = { v: 9, vals }, g = B.regionGrid(REAL), land = B.regionLand(REAL), caps = [], theirs = npcsOf(REAL).flatMap(x => npcGround(x.id).land);
  for (let c = 0; c < land.length && caps.length < 3; c += 7) if (land[c] && [...caps, ...theirs].every(o => B.hexDistIn(o, c, g.cols) >= 8)) caps.push(c);
  const save = (i, b) => ({ reg: REAL, name: 'N' + i, army: 4.5, j: JSON.stringify({ name: 'N' + i, reg: REAL, founded: 100 + i, ...(i < 2 ? { loc: { r: Math.floor(caps[i] / g.cols), c: caps[i] % g.cols } } : {}), cities: [{ id: 'c' + i, c: i < 2 ? caps[i] : -1, b }] }) });
  /* nA with military buildings, nB with none, nC with some but nowhere on the map: mustered without a base */
  const db = fakeDb({ 'nations/nA': save(0, MIL), 'nations/nB': save(1, [old('farm')]), 'nations/nC': save(2, MIL) }), IDS = ['nA', 'nB', 'nC'], right = say => assert.deepEqual(held(db, REAL), truth(db, REAL), say);
  const bases = u => held(db, REAL)[u].bases.map(b => b.lv), mark = u => (held(db, REAL)[u] || {}).mb, move = (now, again) => Promise.all(IDS.map(uid => moveNation(db, uid, { reg: REAL, vals, cv: 9, again, now })));
  /* 1. the muster: the document is whole from its first nation on */
  for (const row of await musterRegionPlan(db, REAL, vals, NOW)) { const r = await musterNation(db, row.uid, { reg: REAL, row, vals, cv: 9, now: NOW }); assert.equal(r.uid, row.uid); right('mustered ' + row.uid); assert.equal(get(db, 'caBaseMap/' + REAL).ck, NOW); }
  assert.deepEqual([bases('nA'), bases('nB'), mark('nA')], [[1], [1], undefined]);
  /* 2. the buildings: each in one transaction, which reads no summary but its own (the stand-in refuses a read after a write) */
  const seen = counted(db), r = await move(NOW + 1000, true); assert.deepEqual(r.map(x => [x.n, x.lv, x.loose]), [[2, 3, undefined], [0, 1, undefined], [undefined, undefined, true]]);
  assert.deepEqual(seen.filter(p => /^ca(BaseMap|Public)\//.test(p)).sort(), IDS.map(u => 'caPublic/' + u)); right('moved'); assert.deepEqual([bases('nA'), mark('nA'), mark('nB'), mark('nC')], [[3], NOW + 1000, NOW + 1000, undefined]);
  /* 3. the computer nations, whose bases keep their gap by it */
  const N = await npcRegion(db, REAL, { parts: ON, conf, now: NOW + 2000 }); assert.deepEqual([N.muster, N.failed], [npcsOf(REAL).length, []]); right('computer nations'); assert.ok(Object.keys(held(db, REAL)).length > 2); assert.equal(mark('nA'), NOW + 1000);
  const hexes = Object.values(held(db, REAL)).flatMap(x => x.bases.map(b => b.hex)), near = hexes.flatMap((a, i) => hexes.slice(i + 1).filter(b => B.hexDistIn(a, b, g.cols) < GAP)); assert.ok(hexes.length > 10); assert.deepEqual(near, [], 'every two bases keep the gap');
  /* turned back: no step undoes anything, and nothing may write it. The marks stay, which no page reads while ca1 is off */
  const was = structuredClone(get(db, 'caBaseMap/' + REAL)); await assert.rejects(M.mapCheck(db, REAL, { parts: OFF, now: NOW + 3000 }), e => code(e) === 'ca_off'); await assert.rejects(db.runTransaction(async tx => F.publicSet(tx, db, 'nA', { reg: REAL, parts: OFF, src: { bases: [] }, titles: AT })), e => code(e) === 'ca_off');
  assert.deepEqual(get(db, 'caBaseMap/' + REAL), was); right('turned back');
  /* a nation dissolved meanwhile leaves it; one upgrades in its city */
  await F.forcesForget(db, 'nB'); db.store.delete('nations/nB'); db.store.set('nations/nA', save(0, [old('barracks', { ug: 4 })])); right('dissolved while it is off'); assert.equal(held(db, REAL).nB, undefined);
  /* live again: raised for what was upgraded, its mark the first one's; the daily check finds nothing wrong */
  const r2 = await move(NOW + 9000, true); assert.deepEqual([r2[0].lv, r2[1].gone, r2[2].loose], [5, true, true]); right('live again'); assert.deepEqual([bases('nA'), mark('nA')], [[5], NOW + 1000]);
  const c = await M.mapCheck(db, REAL, { parts: ON, now: NOW + 9001 }); assert.deepEqual([c.built, c.fixed], [undefined, undefined]);
  /* and Muster Day's report reads the bases from it, not from the summaries */
  for (const p of [...db.store.keys()]) if (p.startsWith('caPublic/')) db.store.delete(p);
  assert.ok((await musterRegionPlan(db, REAL, vals, NOW + 9002)).find(x => x.uid === 'nA').base.have, 'nA’s base, with no summary to read');
});

test('the daily check: a map that differs from the summaries is written again, and the nations that were wrong are named', async () => {
  const docs = () => ({ 'caPublic/nA': sum(REG, [b1(1)], { title: 'great' }), 'caPublic/nB': sum(REG, [b1(5)]), 'caPublic/nR': sum(REAL, [b1(6)]) }), right = { nA: { bases: [b1(1)], title: 'great' }, nB: { bases: [b1(5)] } };
  const check = async map => { const db = fakeDb({ ...docs(), ...(map ? { 'caBaseMap/forbidden': { v: 1, t: 1, reg: REG, ...map } } : {}) }), r = await M.mapCheck(db, REG, { now: NOW }); assert.deepEqual(held(db), right); assert.equal(get(db, 'caBaseMap/forbidden').ck, NOW); return [r, get(db, 'caBaseMap/forbidden').t]; };
  assert.deepEqual((await check(null))[0], { n: 2, bytes: M.mapBytes(right), built: true }); assert.equal((await check({ n: { nA: { bases: [] } } }))[0].built, true, 'one that was never whole');
  /* the same, with its keys in another order: nothing but the time of the check */
  assert.deepEqual(await check({ ck: 1, n: { nB: { bases: [{ nm: 'Fort Ardent', lv: 1, id: 'b5', hex: 5 }] }, nA: { title: 'great', bases: [b1(1)] } } }), [{ n: 2, bytes: M.mapBytes(right) }, 1]);
  /* a base that moved, a nation missing, one that is gone, a title that is old */
  for (const [n, fixed] of [[{ nA: { ...right.nA, bases: [b1(2)] }, nB: right.nB }, ['nA']], [{ nA: right.nA }, ['nB']], [{ ...right, nX: { bases: [b1(9)] } }, ['nX']], [{ nA: { ...right.nA, title: 'militia' }, nB: { bases: [], bl: 4 } }, ['nA', 'nB']]])
    assert.deepEqual((await check({ ck: 1, n }))[0].fixed, fixed);
});

test('the tick: the Reach’s when it is a day old or not whole; the real regions’ on the full hour, the oldest first', async () => {
  const db = fakeDb({ 'caPublic/nA': sum(REG, [b1(1)]) }), tick = now => M.mapTick(db, { regions: [REG], now }), seen = counted(db);
  assert.equal((await tick(NOW)).regions.forbidden.built, true); seen.length = 0;
  assert.deepEqual(await tick(NOW + DAY - 1), { status: 'idle' }); assert.deepEqual(seen, ['caBaseMap/forbidden'], 'one read while it is not due');
  assert.deepEqual((await tick(NOW + DAY)).regions, { forbidden: { n: 1, bytes: M.mapBytes(held(db)) } });
  const job = FR_TICK_JOBS.find(j => j.id === 'basemap'); assert.ok(job && Object.isFrozen(job)); assert.match(read('functions/forbidden-tick.js'), /mapTick\(db, \{ regions: tickRegions\(db\) \}\)/);
  /* the real regions */
  const regs = DATA.regions.map(r => r.id), real = fakeDb({ 'caPublic/nR': sum(REAL, [b1(1)]), ...Object.fromEntries(regs.map((r, i) => ['caBaseMap/' + r, { ck: NOW - DAY - i, n: {} }])) }); real.store.delete('caBaseMap/' + REAL);
  const hour = (now, o = {}) => M.mapTick(real, { regions: regs, parts: ON, hourly: true, now, ...o });
  assert.deepEqual(await hour(NOW + 3e5), { status: 'idle' }, 'not between the hours'); const a = await hour(NOW), names = Object.keys(a.regions);
  assert.equal(names.length, M.MAP_TICK_MAX); assert.equal(names[0], REAL); assert.equal(names[1], regs[regs.length - 1]); assert.ok(24 * M.MAP_TICK_MAX > regs.length * 2, 'a day has room for every region twice');
  let more = 0; for (let h = 1; h < 24; h++) more += Object.keys((await hour(NOW + h * 36e5)).regions || {}).length; assert.equal(more + names.length, regs.length, 'each once in the day'); assert.deepEqual(held(real, REAL), { nR: { bases: [b1(1)] } });
  /* one that fails keeps no other waiting, and the log says what there is to say */
  const odd = await M.mapTick(fakeDb(), { regions: [REAL, REG], parts: OFF, now: NOW }); assert.match(odd.regions.meridian.error, /not open yet/); assert.equal(odd.regions.forbidden.built, true);
  const said = [], log = { error: (...x) => said.push(['error', ...x]), warn: (...x) => said.push(['warn', ...x]) };
  M.mapTickLog({ status: 'idle' }, { log }); M.mapTickLog({ status: 'ran', regions: { a: { n: 1, bytes: 9 } } }, { log }); assert.equal(said.length, 0);
  M.mapTickLog({ status: 'ran', regions: { a: { n: 1, bytes: 9, fixed: ['nA'] }, b: { error: 'x' }, c: { n: 900, bytes: M.MAP_WARN + 1 } } }, { log }); assert.deepEqual(said.map(x => [x[0], Object.keys(x[2])]), [['error', ['b']], ['warn', ['a']], ['error', ['c']]]);
});

test('dark: in a real region nothing of it is read or written while ca1 is off', async () => {
  const db = fakeDb({ 'caPublic/nA': sum(REAL, [b1(1)]) }), seen = counted(db), was = structuredClone([...db.store]);
  await assert.rejects(M.mapCheck(db, REAL, { parts: OFF, now: NOW }), e => code(e) === 'ca_off');
  for (const f of [(tx, o) => F.publicSet(tx, db, 'nA', { ...o, src: { bases: [] }, titles: AT }), (tx, o) => F.publicBlame(tx, db, 'nA', { ...o, bl: NOW }), (tx, o) => F.publicWon(tx, db, 'nA', o), (tx, o) => F.publicAggress(tx, db, 'nA', { ...o, ag: NOW })])
    await assert.rejects(db.runTransaction(async tx => f(tx, { reg: REAL, parts: OFF, now: NOW })), e => code(e) === 'ca_off');
  assert.deepEqual([seen, [...db.store]], [[], was]);
  const tick = read('functions/ca-tick.js'); assert.match(tick, /if \(r\.status !== 'off'\) mapTickLog\(await mapTick\(db, \{ regions: tickRegions\(db\), parts: await caParts\(db\), hourly: true \}\)\);/, 'the tick stops before it');
  /* a founding: refused before any read of the map (caBaseOp: forcesGate, then the transaction) */
  const src = read('functions/ca-bases.js'), op = src.slice(src.indexOf('export async function caBaseOp')); assert.ok(op.indexOf('forcesGate(reg, parts);') > 0 && op.indexOf('forcesGate(reg, parts);') < op.indexOf('db.runTransaction'));
  assert.ok(tickRegions({ databaseId: '(default)' }).length === DATA.regions.length);
});

test('its size: a full region is far below what a document may hold, and the log asks for a split long before', () => {
  const id = 'x'.repeat(28), base = i => ({ id: 'y'.repeat(18) + String(i).padStart(2, '0'), hex: 99999, lv: 5, nm: 'Naval Station Steadfast' });
  const full = (nations, bases) => M.mapBytes(Object.fromEntries(Array.from({ length: nations }, (_, i) => [id + String(i).padStart(4, '0').slice(0, 0) + i, { bases: Array.from({ length: bases }, (_, k) => base(k)), title: 'regional', sf: NOW, bl: NOW, wn: 9, ag: NOW, mb: NOW }])));
  /* the most a nation may hold by today's numbers: bases.popFor's, a General Staff, High Command, and Muster Day's */
  const most = VALS['bases.popFor'].length + 2 + 1; assert.equal(most, 7);
  assert.ok(full(300, most) < 200000, String(full(300, most))); assert.ok(full(300, F.MAX_BASES) < M.MAP_WARN, String(full(300, F.MAX_BASES))); assert.ok(M.MAP_WARN < 1048576 * 0.6);
  assert.equal(M.mapBytes({ ab: 'cd', n: 5, l: [1, true], m: {} }), 3 + 3 + 2 + 8 + 2 + 9 + 2);
});

test('the rules let anyone read it and nobody write it, in both databases; it is not indexed; nobody else writes a summary', () => {
  for (const f of ['firestore.rules', 'firestore.forbidden.rules']) { const m = read(f).match(/match \/caBaseMap\/\{reg\} \{([\s\S]*?)\n    \}\n/); assert.ok(m, f); assert.match(m[1], f === 'firestore.rules' ? /^\s*allow read: if true;\s*allow write: if false;$/ : /^\s*allow read: if frIn\(\) && \(true\);\s*allow write: if frIn\(\) && \(false\);$/); }
  assert.ok(JSON.parse(read('firestore.indexes.json')).fieldOverrides.some(o => o.collectionGroup === M.CA_BASE_MAP && o.fieldPath === 'n' && o.indexes.length === 0), 'a field for each nation would be an index entry each');
  assert.equal(F.CA_PUBLIC, 'caPublic');
  /* whoever writes caPublic goes through functions/ca-forces.js, so that the copy goes with it */
  for (const f of readdirSync(new URL('../functions/', import.meta.url)).filter(x => x.endsWith('.js') && x !== 'ca-forces.js')) {
    const s = read('functions/' + f).replace(/\/\*[\s\S]*?\*\//g, ''); assert.doesNotMatch(s, /\.(set|update|create|delete)\(\s*publicRef\(|publicRef\([^)]*\)\.(set|update|create|delete)\(|doc\(CA_PUBLIC/, f); assert.doesNotMatch(s, /caBaseReg|BASE_REG/, f);
    /* and nobody else reads the summaries of a whole region */
    if (f !== 'ca-base-map.js') assert.doesNotMatch(s, /collection\((CA_PUBLIC|F\.CA_PUBLIC|'caPublic')\)\s*\.(where|select|get|orderBy|limit)/, f);
  }
  for (const f of readdirSync(new URL('../game/parts/js/', import.meta.url))) assert.ok(!read('game/parts/js/' + f).includes('caPublic'), f);
  /* every field a summary shows is in the page's copy of it, or is no page's business */
  const page = read('game/parts/js/2026-12-18-ca-bases.js'), sum = page.slice(page.indexOf('CAB.sum=new Map(Object.keys(all)')).split('\n')[0];
  for (const k of F.CA_VIEWS.public.fields) if (k !== 'sf') assert.match(sum, new RegExp('[{,]' + k + ':'), k);
  /* and what a summary written again keeps is all of them but the bases, and the region it was in */
  const all = Object.fromEntries([...F.CA_VIEWS.public.fields, 'reg', 'v', 't'].map(k => [k, k])); assert.deepEqual(Object.keys(F.publicKeep({ exists: true, get: k => all[k] })).sort(), ['reg', ...F.CA_VIEWS.public.fields.filter(k => k !== 'bases')].sort());
});
