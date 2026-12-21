// Battles at arrival (functions/ca-fight.js and the arrive handler in functions/ca-march-due.js; docs/ca-marches.md › The
// battle at arrival; #828; ideas 150, 107, 431, 476 and 463 in the private design document). This checks that:
//   - the ground of a battle is the game's own map: hills, mountains and forest only on land, every region;
//   - the numbers: the formula's, strength's and digging in; missing ones named;
//   - who defends until #829: the division that dug in first, else the strongest at home, else nobody;
//   - the stand-in losses until #830, whole units, from the odds;
//   - the battle itself: the sea crossing, digging in, Mountain Troops, the ground, nobody defending;
//   - in the resolver, on a stand-in database with real ledgers: a won and a lost battle, both sides' losses sealed at once
//     in their ledgers (the battle named) and divisions, the defender offline; the winner's commander banks merit; the
//     march told (won: holds the hex, its conquest counted by cw; lost: home the whole way, then free); the battle kept
//     with the config's version; fought once; a battle whose numbers are not set put off an hour; two battles in one run
//     against one defender, the second meeting the first's losses; interception dug in;
//   - dark: a real region's resolver refuses while ca1 is off; no client reads the battles.
// On the emulators: test/ca-march-store.test.mjs (test:admin).   node --test test/ca-battles.test.mjs (in test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as FT from '../functions/ca-fight.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import { ledgerNext, ledgerEmpty, ledgerCount } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} ≈ ${b}`);
const OFF = caPartsOf(null);
const VALS = Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def]));
/* CI's stand-in numbers (tools/ca-balance.mjs), never the game's; digging in at a made-up 0.3 */
const CONF = { v: 9, vals: { ...VALS, ...STAND_IN, 'battle.dig': 0.3 } };
const REG = 'forbidden', MIN = 60000, T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000;
const RIFLE = 'boltRifle', TANK = 'landship';

/* a stand-in Firestore: dotted fields, ==, <=, >, orderBy, getAll with read options, merge with arrayUnion, reads before
   writes */
function fakeDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  let auto = 0;
  const field = (d, k) => k.split('.').reduce((o, x) => (o == null ? undefined : o[x]), d);
  const snap = path => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path), data: () => (store.has(path) ? structuredClone(store.get(path)) : undefined), get: k => (store.has(path) ? field(store.get(path), k) : undefined) });
  const ref = path => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c) });
  const coll = cp => {
    const q = { f: [], o: [], n: Infinity };
    const api = {
      doc: id => ref(cp + '/' + (id ?? 'auto' + String(++auto).padStart(4, '0'))),
      where: (k, op, v) => (q.f.push([k, op, v]), api), orderBy: k => (q.o.push(k), api), limit: n => (q.n = n, api),
      _run: () => {
        const ok = (s, [k, op, v]) => {
          const x = s.get(k);
          if (op === '==') return x === v;
          if (op === '<=') return x <= v;
          if (op === '>') return x > v;
          if (op === 'array-contains-any') return Array.isArray(x) && v.some(y => x.includes(y));
          throw new Error('op ' + op);
        };
        const rows = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).map(snap).filter(s => q.f.every(f => ok(s, f)));
        rows.sort((a, b) => { for (const k of q.o) if (a.get(k) !== b.get(k)) return a.get(k) < b.get(k) ? -1 : 1; return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        const docs = rows.slice(0, q.n);
        return { empty: !docs.length, size: docs.length, docs };
      },
    };
    return api;
  };
  const plainOf = (d, was) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v && v.constructor && v.constructor.name === 'ArrayUnionTransform' ? [...((was && was[k]) || []), ...structuredClone(v.elements)] : structuredClone(v)]));
  const db = {
    store, doc: ref, collection: coll,
    async runTransaction(fn) {
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { if (wrote) throw new Error('a read after a write'); return rs.filter(r => r && typeof r.path === 'string').map(r => snap(r.path)); },
        set: (r, d, o) => { wrote = true; w.push(['set', r.path, d, o]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        update: (r, d) => { wrote = true; w.push(['update', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p, d, o] of w) {
        if (op === 'delete') store.delete(p);
        else if (op === 'update') { if (!store.has(p)) throw new Error('no document to update: ' + p); store.set(p, { ...store.get(p), ...plainOf(d) }); }
        else if (op === 'set' && o && o.merge) store.set(p, { ...(store.get(p) || {}), ...plainOf(d, store.get(p)) });
        else { if (op === 'create' && store.has(p)) throw new Error('exists: ' + p); store.set(p, plainOf(d)); }
      }
      return out;
    },
  };
  return db;
}

/* the hexes of the Reach's map by their ground */
const M = MS.regionMap(REG), N = M.cols * M.rows;
const hexOf = (terrain, forest = false) => { for (let c = 0; c < N; c++) { const g = FT.groundAt(REG, c); if (M.land[c] && g.terrain === terrain && g.forest === forest) return c; } throw new Error('no ' + terrain); };
const LOW = hexOf('lowland'), HILL = hexOf('hills');

/* a nation: its saved record, ledger head (built units), army record and base */
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const slot = (m, c, x = 0) => ({ m, x, pk: c, u: { 1: c }, wc: 0 });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const nationDoc = rec => ({ reg: REG, j: JSON.stringify(rec) });
function world({ a = {}, b = {}, aUnits = { [TANK]: 60 }, bUnits = { [RIFLE]: 400 }, aDivs, bDivs, more = {} } = {}) {
  return fakeDb({
    'nations/nA': nationDoc({ name: 'Ardent', wars: { nB: { t: T0, g: 'c' } }, ...a }),
    'nations/nB': nationDoc({ name: 'Brask', ...b }),
    'caLedger/nA': ledger(aUnits), 'caLedger/nB': ledger(bUnits),
    'caForces/nA': { div: aDivs || { d1: division(1, [slot(TANK, 60)], { mr: 'm1' }) }, rs: {}, rv: 4, reg: REG, v: 1, t: 0 },
    'caForces/nB': { div: bDivs || { d1: division(1, [slot(RIFLE, 200)]), d2: division(2, [slot(RIFLE, 50)]) }, rs: {}, rv: 7, reg: REG, v: 1, t: 0 },
    ...more,
  });
}
/* an attack on its way, as functions/ca-march.js writes it, and its arrival */
function marchIn(db, { id = 'm1', u = 'nA', div = 'd1', to = LOW, sea = false, fo = 'nB', due = 'e' + id, legs = 4 } = {}) {
  const h = [...Array(legs).fill(0).map((_, i) => to + 1000 + i), to], at = h.map((_, i) => NOW + i * 10 * MIN), end = at[at.length - 1];
  db.store.set(`caForces/${u}/mar/${id}`, { reg: REG, div, b: 'b1', h, g: 'o'.repeat(legs) + 'e', at, end, st: 'go', k: 'at', to, fo, pt: 1, cs: true, due, sea, cv: 9, v: 1, t: NOW });
  db.store.set('caDue/' + due, { reg: REG, k: 'arrive', at: end, dep: NOW, t: NOW, u, x: id, d: { h } });
  return { h, at, end };
}
const run = (db, now, { conf = CONF, roll = 0 } = {}) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, dice: () => roll });
const get = (db, p) => db.store.get(p);
const battles = db => [...db.store.entries()].filter(([p]) => p.startsWith('caBattles/')).map(([p, d]) => ({ id: p.slice(10), ...d }));
const pageOf = (db, u) => get(db, `caLedger/${u}/p/0`).e;
const recall = (db, now) => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg: REG, parts: OFF, m: 'm1', now }));

test('the ground of a battle is the game’s own map: hills, mountains and forest only on land, in every region', () => {
  const G = JSON.parse(read('functions/ca-battle-ground.json')), LAND = JSON.parse(read('functions/ca-base-land.json'));
  assert.equal(G.v, LAND.v, 'the same map version as the land the bases stand on');
  assert.deepEqual(Object.keys(G.regions).sort(), Object.keys(LAND.regions).sort());
  const seen = { hills: 0, mountains: 0, forest: 0, lowland: 0 };
  for (let c = 0; c < N; c++) {
    const g = FT.groundAt(REG, c);
    if (g.terrain !== 'lowland' || g.forest) assert.ok(M.land[c], 'hex ' + c + ' is land');
    if (M.land[c]) { seen[g.terrain]++; if (g.forest) seen.forest++; }
  }
  for (const k of Object.keys(seen)) assert.ok(seen[k] > 100, k + ' ' + seen[k]);
  /* every region's runs cover its grid */
  const CIVIC = JSON.parse(read('functions/civic-data.json')), grid = Object.fromEntries([...CIVIC.regions, CIVIC.hidden].filter(Boolean).map(r => [r.id, r.cols * r.rows]));
  for (const [id, runs] of Object.entries(G.regions)) {
    if (!grid[id]) continue;
    assert.equal(runs.split(',').reduce((t, r) => t + parseInt(r.slice(1), 36), 0), grid[id], id);
  }
  assert.deepEqual(FT.groundAt('nowhere', 5), { terrain: 'lowland', forest: false }, 'no map: lowland');
  assert.deepEqual(FT.groundAt(REG, -1), { terrain: 'lowland', forest: false });
});

test('the numbers: the formula’s, strength’s and digging in; missing ones named, digging in optional', () => {
  const C = FT.fightCfg(CONF.vals);
  assert.deepEqual(C.missing, []); assert.equal(C.dig, 0.3);
  const bare = FT.fightCfg(VALS);
  assert.ok(bare.missing.includes('battle.tier.base') && bare.missing.includes('battle.cap.forces'));
  assert.ok(!bare.missing.includes('battle.dig') && !bare.missing.includes('battle.spread'), 'neither stops a battle');
  assert.equal(FT.fightCfg({ ...CONF.vals, 'battle.dig': undefined }).dig, 0, 'digging in adds nothing until it is set');
  assert.equal(SCHEMA.entries['battle.dig'].issue, 828); assert.ok(!('def' in SCHEMA.entries['battle.dig']), 'its value is set in the portal');
});

test('who defends until #829: the division that dug in first, else the strongest at home, else nobody', () => {
  const u = c => [{ branch: 'infantry', tier: 1, count: c, sections: 0, exp: 1, morale: 1, m: RIFLE, mk: 1 }];
  const A = { divs: { d1: { units: u(200), s: 200 }, d2: { units: u(50), s: 50 }, d3: { units: u(900), s: 900 }, d4: { units: [], s: 0 } } };
  const rec = { div: { d1: {}, d2: {}, d3: { mr: 'x' }, d4: {} } }, atk = { h: [1, 9], end: 1000 };
  assert.deepEqual(FT.defenderOf(A, rec, atk, []), { div: 'd1', dug: false }, 'the strongest at home; d3 is away');
  assert.deepEqual(FT.defenderOf(A, rec, atk, [{ k: 'mv', to: 9, st: 'in', end: 400, div: 'd2' }]), { div: 'd2', dug: true }, 'there first');
  assert.deepEqual(FT.defenderOf(A, rec, atk, [{ k: 'mv', to: 9, st: 'go', end: 1000, div: 'd2' }]), { div: 'd1', dug: false }, 'not first');
  assert.deepEqual(FT.defenderOf(A, rec, atk, [{ k: 'mv', to: 9, st: 'in', end: 5, div: 'd4' }]), { div: 'd1', dug: false }, 'an empty division does not dig in');
  assert.deepEqual(FT.defenderOf(A, rec, atk, [{ k: 'mv', to: 9, st: 'in', end: 700, div: 'd2' }, { k: 'mv', to: 9, st: 'in', end: 600, div: 'd3' }]), { div: 'd3', dug: true }, 'the first there');
  assert.equal(FT.defenderOf({ divs: {} }, null, atk, []), null);
  assert.equal(FT.defenderOf({ divs: { d4: { units: [], s: 0 } } }, { div: { d4: {} } }, atk, []), null, 'no unit: nobody');
});

test('the losses until #830: whole units, the winner 3% at even odds to 1% when sure, the loser 10%', () => {
  const L = FT.LOSS_STANDIN;
  assert.deepEqual(FT.lossRates(0.5, true), { att: L.winEven, def: L.lose });
  close(FT.lossRates(0.9, true).att, L.winSure); close(FT.lossRates(0.95, true).att, L.winSure);
  close(FT.lossRates(0.7, true).att, 0.02, 'half way');
  close(FT.lossRates(0.2, false).def, 0.03 - 0.02 * 0.75, 'the defender won at 80%');
  assert.equal(FT.lossRates(0.2, false).att, L.lose);
  const us = [{ m: RIFLE, mk: 1, count: 200 }, { m: TANK, mk: 2, count: 3 }, { m: TANK, mk: 1, count: 15 }];
  assert.deepEqual(FT.lossesOf(us, 0.1, 'd1'), [{ div: 'd1', m: RIFLE, mk: 1, c: 20 }, { div: 'd1', m: TANK, mk: 1, c: 2 }], 'rounded, battalion by battalion; none of 0.3');
});

test('the battle: sea crossing, digging in, Mountain Troops, the ground, and nobody defending', () => {
  const C = FT.fightCfg(CONF.vals), tk = c => ({ branch: 'tanks', tier: 1, count: c, sections: 0, exp: 1, morale: 1, m: TANK, mk: 1 });
  const inf = c => ({ branch: 'infantry', tier: 1, count: c, sections: 0, exp: 1, morale: 1, m: RIFLE, mk: 1 });
  const A = { divs: { d1: { units: [tk(60)] } } }, D = { divs: { d1: { units: [inf(150)] } } };
  const go = (o = {}) => FT.fightOut({ A, D, div: 'd1', def: { div: 'd1', dug: false }, where: { terrain: 'lowland', forest: false }, sea: false, C, roll: 0.5, ...o });
  const base = go();
  assert.ok(base.p > 0.05 && base.p < 0.95, String(base.p));
  close(go({ sea: true }).att, base.att * FT.SEA_SLOW, 'across water: 25% less');
  close(go({ def: { div: 'd1', dug: true } }).def, base.def * 1.3, 'dug in: +30% (made up)');
  close(go({ where: { terrain: 'mountains', forest: false } }).def / base.def, 1.92 * STAND_IN['battle.terrain.infantry'][2], 'mountains: ×1.92, and the infantry’s own liking for them');
  const mt = go({ where: { terrain: 'mountains', forest: false }, mountainTroops: true }), mo = go({ where: { terrain: 'mountains', forest: false } });
  close(mt.def / mo.def, (1 + 0.92 / 2) / 1.92, 'Mountain Troops halve the advantage');
  const none = go({ def: null });
  assert.equal(none.p, 0.95, 'nobody defends: the highest chance'); assert.deepEqual(none.lost.def, []);
  assert.equal(go({ roll: base.p - 1e-9 }).win, true); assert.equal(go({ roll: base.p }).win, false);
  assert.deepEqual(go({ roll: 0 }).lost, { att: FT.lossesOf([tk(60)], FT.lossRates(base.p, true).att, 'd1'), def: FT.lossesOf([inf(150)], 0.1, 'd1') });
});

test('a battle won at arrival: both sides’ losses sealed at once, the defender offline; merit, the march holding the hex, kept with its numbers', async () => {
  const db = world(), m = marchIn(db, { to: LOW });
  const r = await run(db, m.end, { roll: 0 }), [B] = battles(db);
  assert.deepEqual(r.ev.map(e => [e.k, e.ok, e.r]), [['arrive', true, { to: LOW, k: 'at', bt: B.id, win: true, p: B.p }]]);
  /* the battle kept: who, where, the odds, the roll, the numbers' version, what each side lost */
  assert.deepEqual({ reg: B.reg, t: B.t, c: B.c, a: B.a, d: B.d, x: B.x, ad: B.ad, dd: B.dd, dug: B.dug, win: B.win, roll: B.roll, cv: B.cv, g: B.g, sea: B.sea, by: B.by },
    { reg: REG, t: m.end, c: LOW, a: 'nA', d: 'nB', x: 'm1', ad: 'd1', dd: 'd1', dug: false, win: true, roll: 0, cv: 9, g: { terrain: 'lowland', forest: false }, sea: false, by: 'test' });
  assert.deepEqual(B.ua, [{ m: TANK, mk: 1, c: 60 }]); assert.deepEqual(B.ud, [{ m: RIFLE, mk: 1, c: 200 }], 'B’s strongest division at home');
  const la = Math.round(60 * FT.lossRates(B.p, true).att), ld = 20;
  assert.deepEqual(B.lost, { a: la ? [{ div: 'd1', m: TANK, mk: 1, c: la }] : [], d: [{ div: 'd1', m: RIFLE, mk: 1, c: ld }] });
  /* the defender's losses: in its ledger, naming the battle, and its division; its record one revision up */
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400 - ld);
  assert.deepEqual(pageOf(db, 'nB').filter(e => e.k === 'lose').map(e => [e.m, e.c, e.r, e.o]), [[RIFLE, ld, B.id, 'resolver']]);
  const fb = get(db, 'caForces/nB');
  assert.deepEqual([fb.div.d1.s[0].u, fb.div.d2.s[0].u, fb.rv], [{ 1: 200 - ld }, { 1: 50 }, 8]);
  assert.equal(fb.div.d1.c, undefined, 'the loser’s commander banks nothing');
  /* the attacker's: its losses, its commander's merit (cmd.win, 2 days), still away, one revision up */
  const fa = get(db, 'caForces/nA');
  assert.equal(ledgerCount(get(db, 'caLedger/nA'), TANK, 1), 60 - la);
  assert.deepEqual([fa.div.d1.s[0].u[1], fa.div.d1.c.m, fa.div.d1.mr, fa.rv], [60 - la, 2, 'm1', 5]);
  /* the march holds the hex; its conquest counts in the cap by cw */
  const mm = get(db, 'caForces/nA/mar/m1');
  assert.deepEqual({ st: mm.st, w: mm.w, bt: mm.bt, cs: mm.cs, cw: mm.cw, ar: mm.ar, p: mm.p }, { st: 'in', w: true, bt: B.id, cs: false, cw: m.end, ar: m.end, p: B.p });
  /* fought once: the event is gone */
  assert.equal((await run(db, m.end + 1)).n, 0);
  assert.equal(battles(db).length, 1);
});

test('a battle lost at arrival: the attacker home the whole way, its place released; the defender’s commander banks the victory', async () => {
  const db = world(), m = marchIn(db, { to: HILL });
  const r = await run(db, m.end, { roll: 0.999999 }), [B] = battles(db);
  assert.deepEqual(r.ev[0].r, { to: HILL, k: 'at', bt: B.id, win: false, p: B.p });
  assert.deepEqual(B.g, { terrain: 'hills', forest: false }, 'fought on the hex’s own ground');
  const la = Math.round(60 * 0.1), ld = Math.round(200 * FT.lossRates(B.p, false).def);
  assert.deepEqual(B.lost.a, [{ div: 'd1', m: TANK, mk: 1, c: la }]);
  assert.equal(ledgerCount(get(db, 'caLedger/nA'), TANK, 1), 60 - la);
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400 - ld);
  assert.equal(get(db, 'caForces/nB').div.d1.c.m, 2, 'the defence won: its commander banks the merit');
  assert.equal(get(db, 'caForces/nA').div.d1.c, undefined);
  const mm = get(db, 'caForces/nA/mar/m1'), hm = m.end + (m.end - m.at[0]);
  assert.deepEqual({ st: mm.st, w: mm.w, cs: mm.cs, bk: mm.bk, hm: mm.hm, gv: mm.gv }, { st: 'back', w: false, cs: false, bk: m.end, hm, gv: 0 });
  const due = get(db, 'caDue/' + mm.due);
  assert.deepEqual({ k: due.k, at: due.at, u: due.u, x: due.x, d: due.d }, { k: 'arrive', at: hm, u: 'nA', x: 'm1', d: undefined }, 'its way home, out of the ground’s reach');
  await assert.rejects(recall(db, m.end + 1), e => code(e) === 'ca_mar_home', 'on its way home already');
  /* home: the division free again, its losses kept */
  const h = await run(db, hm);
  assert.deepEqual(h.ev.map(e => e.r), [{ home: 'b1' }]);
  assert.equal(get(db, 'caForces/nA').div.d1.mr, undefined);
  assert.equal(get(db, 'caForces/nA').div.d1.s[0].u[1], 60 - la);
});

test('a battle whose numbers are not all set is put off an hour, then fought', async () => {
  const db = world(), m = marchIn(db), bare = { v: 3, vals: VALS };
  const r = await run(db, m.end, { conf: bare });
  assert.equal(r.ev[0].ok, true); assert.ok(r.ev[0].r.later.includes('battle.tier.base'));
  const mm = get(db, 'caForces/nA/mar/m1'), due = get(db, 'caDue/' + mm.due);
  assert.deepEqual({ st: mm.st, cs: mm.cs, at: due.at, d: due.d }, { st: 'go', cs: true, at: m.end + FT.FIGHT_LATER, d: undefined });
  assert.equal(battles(db).length, 0); assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400);
  await assert.rejects(recall(db, m.end + 5), e => code(e) === 'ca_mar_late', 'no turning back before its battle');
  const f = await run(db, m.end + FT.FIGHT_LATER);
  assert.equal(f.ev[0].r.win, true); assert.equal(battles(db).length, 1);
  assert.equal(battles(db)[0].cv, 9, 'fought with the numbers of its own time');
});

test('two battles in one run against one defender: the second meets the first one’s losses; every seal in one chain', async () => {
  const db = world({ aUnits: { [TANK]: 120 }, aDivs: { d1: division(1, [slot(TANK, 60)], { mr: 'm1' }), d2: division(2, [slot(TANK, 60)], { mr: 'm2' }) } });
  const m1 = marchIn(db, { id: 'm1', div: 'd1' }), m2 = marchIn(db, { id: 'm2', div: 'd2', to: HILL });
  assert.equal(m1.end, m2.end);
  const r = await run(db, m1.end, { roll: 0 });
  assert.deepEqual(r.ev.map(e => [e.ok, e.r.win]), [[true, true], [true, true]]);
  const [b1, b2] = battles(db).sort((x, y) => (x.x < y.x ? -1 : 1));
  assert.deepEqual([b1.ud, b2.ud], [[{ m: RIFLE, mk: 1, c: 200 }], [{ m: RIFLE, mk: 1, c: 180 }]], 'the second meets 180');
  assert.deepEqual([b1.lost.d[0].c, b2.lost.d[0].c], [20, 18]);
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400 - 38);
  assert.deepEqual(pageOf(db, 'nB').filter(e => e.k === 'lose').map(e => [e.c, e.r]), [[20, b1.id], [18, b2.id]]);
  const head = get(db, 'caLedger/nB'), seq = pageOf(db, 'nB').map(e => e.n);
  assert.deepEqual(seq, [2, 3], 'after the build, one after another'); assert.equal(head.n, 3);
  assert.equal(get(db, 'caForces/nB').div.d1.s[0].u[1], 162); assert.equal(get(db, 'caForces/nB').rv, 9, 'one revision a battle');
  assert.equal(get(db, 'caForces/nA').rv, 6);
});

test('interception: B’s division that reached the target first defends it, dug in', async () => {
  const fight = async conf => {
    const db = world(), m = marchIn(db, { to: LOW });
    db.store.set('caForces/nB/mar/i1', { reg: REG, div: 'd2', k: 'mv', to: LOW, st: 'in', end: m.end - 5 * MIN, h: [LOW + 1, LOW], v: 1, t: NOW });
    db.store.set('caForces/nB', { ...get(db, 'caForces/nB'), div: { ...get(db, 'caForces/nB').div, d2: { ...get(db, 'caForces/nB').div.d2, mr: 'i1' } } });
    await run(db, m.end, { conf, roll: 0.999999 });
    return battles(db)[0];
  };
  const dug = await fight(CONF), flat = await fight({ v: 9, vals: { ...CONF.vals, 'battle.dig': undefined } });
  assert.deepEqual([dug.dd, dug.dug, dug.ud], ['d2', true, [{ m: RIFLE, mk: 1, c: 50 }]], 'the 50 who got there first, not the 200 at home');
  close(dug.sd, flat.sd * 1.3, 'dug in: +30% with the made-up battle.dig');
});

test('dark: a real region’s resolver refuses while ca1 is off; no client reads the battles; the conquest cap counts a win', async () => {
  await assert.rejects(R.resolveRun(fakeDb(), 'meridian', { now: NOW, parts: OFF, conf: CONF }), e => code(e) === 'ca_off');
  assert.doesNotMatch(read('firestore.rules'), /caBattles/, 'no rule opens them: nobody but the admins reads a battle');
  assert.equal(FT.BATTLE_COL, 'caBattles');
  /* the cap: the departure reads the battles won in the last 21 hours */
  assert.match(read('functions/ca-march.js'), /where\('cw', '>', now - CONQ_WIN\)/);
  assert.match(read('functions/ca-march-due.js'), /fightAt\(tx, ev, m, L, ctx\)/);
  assert.ok(K.marchHome);
});
