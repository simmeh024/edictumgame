// What each side may know of a battle (functions/ca-report-core.js, written by functions/ca-march-due.js fightKeep;
// docs/ca-battle-report.md; #834). This checks that:
//   - the enemy's losses are ranges of one public ladder, and the chance and the dice, rounded, never contradict who won;
//   - a side's document holds nothing of the enemy's own but what is seen on a battlefield: with every private figure of the
//     enemy changed (units, marks, sections, experience, soldiers, readiness, strength, supply), it stays the very same, and
//     every one of its fields is on a list;
//   - in the resolver, on a stand-in database: an attack won and one lost, the Home Guard, nobody defending, and a base's final
//     storm: one document for each side in the battle's own transaction, kept 90 days, none for a nation the game plays;
//   - the private battle (caBattles) is as it was; the rules let only its own nation read a report, and Firestore deletes it;
//   - dark: nothing is written in a real region while ca1 is off.
//   node --test test/ca-report.test.mjs (in test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as P from '../functions/ca-report-core.js';
import * as FT from '../functions/ca-fight.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as F from '../functions/ca-forces.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const OFF = caPartsOf(null), DAY = 86400000, MIN = 60000, REG = 'forbidden', T0 = 1_700_000_000_000, NOW = T0 + 10 * DAY;
const VALS = Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def]));
/* CI's stand-in numbers (tools/ca-balance.mjs), never the game's */
const CONF = { v: 9, vals: { ...VALS, ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2, 'loss.lose': [0.3, 0.3], 'loss.win': [0.1, 0.1] } };
const RIFLE = 'boltRifle', TANK = 'landship';

/* ── the rules ── */
test('the enemy’s losses are told as a range of one ladder, the same for everyone', () => {
  assert.deepEqual([0, 1, 4, 5, 9, 10, 24, 25, 99, 100, 249, 999, 1000, 5000].map(n => { const h = P.hurtOf(n); return `${h.lo}-${h.hi}`; }),
    ['0-0', '1-4', '1-4', '5-9', '5-9', '10-24', '10-24', '25-49', '50-99', '100-249', '100-249', '500-999', '1000-null', '1000-null']);
  for (const x of [-3, 1.5, null, undefined, NaN, '7']) assert.deepEqual(P.hurtOf(x), { lo: 0, hi: 0 });
  for (let n = 1; n < 1200; n++) { const h = P.hurtOf(n); assert.ok(n >= h.lo && (h.hi === null || n <= h.hi), String(n)); }
});

test('the chance and the dice in whole numbers never contradict who won', () => {
  assert.deepEqual(P.diceOf(0.654, 0.652, true), { p: 65, q: 64 }, 'won by less than the rounding: still under the chance');
  assert.deepEqual(P.diceOf(0.646, 0.6465, false), { p: 65, q: 65 }, 'lost by less than it: not under it');
  assert.deepEqual(P.diceOf(0.95, 0, true), { p: 95, q: 0 });
  for (let i = 0; i < 4000; i++) {
    const p = 0.05 + 0.9 * ((i * 7919) % 4001) / 4001, roll = ((i * 104729) % 4003) / 4003, win = roll < p, d = P.diceOf(p, roll, win);
    assert.equal(d.q < d.p, win, `${p} ${roll}`);
    assert.ok(Number.isInteger(d.p) && Number.isInteger(d.q) && d.q >= 0 && d.q <= 99 && Math.abs(d.q - roll * 100) <= 1.51 && Math.abs(d.p - p * 100) <= 0.51);
  }
});

const unit = (branch, m, count, more = {}) => ({ branch, tier: 1, count, sections: 0, exp: 1, morale: 1, m, mk: 1, i: 0, ...more });
const row = (i, s, f = 1, c = 1, up = 1, slow = 1) => ({ i, branch: 'tanks', s, r: 1, f, c, up, slow });
const side = (units, more = {}) => ({ raw: 0, units, mix: {}, situation: { sum: 0, used: 0, cap: 1 }, support: { sum: 0, used: 0, cap: 1 }, ground: { sum: 0, used: 0, cap: 1 }, ...more });
/* a battle, whole: tanks against infantry in the hills, across water */
const whole = () => ({
  c: 700, at: NOW, win: true, p: 0.71, roll: 0.3, where: { terrain: 'hills', forest: true }, sea: true, ls: 'base', storm: false, bs: 'Fort Ardent', terrain: 1.25, tierBase: [1, 2, 3], slows: { sea: 0.75, out: 0.8 },
  a: { div: 'd1', n: 3, g: false, hg: false, dug: false, out: true, units: [unit('tanks', TANK, 40, { slow: [0.9] }), unit('infantry', RIFLE, 10, { i: 1, mk: 2 })], lost: [{ div: 'd1', i: 0, m: TANK, mk: 1, c: 6 }], k: 9, w: 15, xg: 0.2, rd: { p: 2, m: 4 },
    designs: { [TANK]: { mk: { 1: { sb: 5, sec: [2, 0, 0, 0, 9, 1] } } } },
    S: side([row(0, 60, 1.2, 1.3, 1, 0.54), row(1, 10, 1, 1, 1.1, 0.5)], { situation: { sum: 0.2, used: 0.2, cap: 1 } }) },
  d: { div: 'e9', n: 7, g: true, hg: false, dug: true, out: false, units: [unit('infantry', RIFLE, 80, { mk: 5, sections: 9, exp: 1.4 }), unit('infantry', RIFLE, 20, { i: 1 }), unit('tanks', TANK, 3, { i: 2 })], lost: [{ div: 'e9', i: 0, m: RIFLE, mk: 5, c: 12 }, { div: 'e9', i: 1, m: RIFLE, mk: 1, c: 5 }], k: 31, w: 77, xg: 0.11, rd: { p: 1, m: 5 },
    S: side([row(0, 50, 1.4, 0.8), row(1, 12, 1, 0.8), row(2, 5)], { ground: { sum: 0.8, used: 0.7, cap: 0.7 } }) },
});

test('the attacker’s report: its own side whole, the enemy as seen on the field', () => {
  assert.deepEqual(P.reportOf('a', 'nB', whole()), {
    k: 'at', s: 'a', o: 'nB', c: 700, at: NOW, w: true, p: 71, q: 30, g: { terrain: 'hills', forest: true }, sea: true, ls: 'base', bs: 'Fort Ardent',
    me: { d: 'd1', n: 3, ty: 'armoured', u: [{ i: 0, m: TANK, mk: 1, c: 40, l: 6, sc: [2, 0, 0, 0, 5, 1] }, { i: 1, m: RIFLE, mk: 2, c: 10, l: 0 }], k: 9, w: 15, xg: 0.2, rd: { p: 2, m: 4 },
      f: { su: 0.2, gr: 0.013, xp: 0.167, sl: -0.466, wy: ['sea', 'out', 'refit', 'ground'], mu: 1 } },
    him: { n: 7, ty: 'infantry', u: [{ b: 'infantry', m: [RIFLE], lo: 10, hi: 24 }, { b: 'tanks', m: [TANK], lo: 0, hi: 0 }], dug: true },
  });
});

test('a Staff HQ (#808): each side is told what its own added, and nothing of the other’s', () => {
  const b = whole(), plain = [P.reportOf('a', 'nB', whole()), P.reportOf('d', 'nA', whole())];
  b.a.S.support = { sum: 0.05, used: 0.05, cap: 1 }; b.d.S.support = { sum: 0.125, used: 0.125, cap: 1 };
  const a = P.reportOf('a', 'nB', b), d = P.reportOf('d', 'nA', b);
  assert.equal(a.me.f.hq, 0.05); assert.equal(d.me.f.hq, 0.125); assert.ok(plain.every(r => !('hq' in r.me.f)));
  assert.deepEqual(a.him, plain[0].him); assert.deepEqual(d.him, plain[1].him);
});

test('the defender’s: that it lost the hex, its own side whole, and of the attacker no more than the attacker knows of it', () => {
  const r = P.reportOf('d', 'nA', whole());
  assert.equal(r.w, false); assert.equal(r.s, 'd'); assert.equal(r.ls, 'base'); assert.deepEqual([r.p, r.q], [71, 30], 'the attack’s chance and dice, on both sides');
  assert.deepEqual(r.him, { n: 3, ty: 'armoured', u: [{ b: 'infantry', m: [RIFLE], lo: 0, hi: 0 }, { b: 'tanks', m: [TANK], lo: 5, hi: 9 }] });
  assert.deepEqual({ ...r.me, u: r.me.u.length }, { d: 'e9', n: 7, g: true, ty: 'infantry', u: 3, k: 31, w: 77, xg: 0.11, dug: true, rd: { p: 1, m: 5 }, f: { xp: r.me.f.xp, mu: -1, te: 0.25, fx: 0.7 } });
});

/* every path of a document, its places in lists left out */
const paths = (o, at = '') => (Array.isArray(o) ? o.flatMap(x => paths(x, at + '[]')) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, x]) => paths(x, at + '.' + k)) : [at]);
const HIM = ['.him.n', '.him.ty', '.him.u[].b', '.him.u[].m[]', '.him.u[].lo', '.him.u[].hi', '.him.dug', '.him.gone', '.him.hg', '.him.no'];
const ALL = new Set([...HIM, '.k', '.s', '.o', '.c', '.at', '.w', '.p', '.q', '.g.terrain', '.g.forest', '.sea', '.ls', '.bs', '.v', '.t', '.reg', '.exp',
  ...['.d', '.n', '.g', '.ty', '.u[].i', '.u[].m', '.u[].mk', '.u[].c', '.u[].l', '.u[].sc[]', '.k', '.w', '.xg', '.dug', '.gone', '.hg', '.no', '.rd.p', '.rd.m', ...['su', 'gr', 'xp', 'sl', 'mu', 'te', 'fx', 'wy[]'].map(k => '.f.' + k)].map(k => '.me' + k)]);
const listed = d => { for (const p of new Set(paths(d))) assert.ok(ALL.has(p), 'a field no one has weighed: ' + p); };

test('nothing private of the enemy’s: with every such figure of its changed, a side’s report is the very same', () => {
  /* its marks, sections, experience, morale, refits, numbers of units, soldiers, readiness, supply, strength and commander */
  const secret = X => ({ ...X, div: 'zz9', out: !X.out, k: X.k + 400, w: X.w + 700, xg: 0.99, g: !X.g, rd: { p: 9, m: 9 },
    units: X.units.map(u => ({ ...u, mk: u.mk + 7, count: u.count * 3, sections: 31, exp: 1.9, morale: 0.4, slow: [0.5] })), lost: X.lost.map((l, i) => ({ ...l, mk: l.mk + 7, c: l.c + (i ? 1 : 0) })),
    designs: { [TANK]: { mk: { 1: { sec: [5, 5, 5, 5, 5, 5] }, 8: { sec: [5, 5, 5, 5, 5, 5] } } }, [RIFLE]: { mk: { 8: { sec: [4, 4, 4, 4, 4, 4] } } } },
    S: side([row(0, 9999, 3, 0.1, 2, 0.2)], { ground: { sum: 5, used: 5, cap: 5 }, situation: { sum: 3, used: 3, cap: 3 } }) });
  const B = whole();
  B.d.lost[1].c = 3;
  /* its infantry lost 15 or 16: the same range. Three times its units of each: the same type, which its flag shows */
  assert.deepEqual(P.reportOf('a', 'nB', { ...B, d: secret(B.d) }), P.reportOf('a', 'nB', B));
  assert.deepEqual(P.reportOf('d', 'nA', { ...B, a: secret(B.a) }), P.reportOf('d', 'nA', B));
  for (const s of ['a', 'd']) listed(P.reportOf(s, 'x', B));
});

test('the Home Guard and nobody at all: said so, to both sides', () => {
  const B = whole(), G = { ...B.d, div: '', n: 0, hg: true, dug: false, lost: [] };
  assert.deepEqual(P.reportOf('a', 'nB', { ...B, d: G }).him, { hg: true, u: [{ b: 'infantry', m: [RIFLE] }, { b: 'tanks', m: [TANK] }] });
  const own = P.reportOf('d', 'nA', { ...B, d: G }).me;
  assert.equal(own.hg, true); assert.deepEqual(own.u.map(u => [u.c, u.l]), [[80, 0], [20, 0], [3, 0]]); assert.ok(!('k' in own) && !('rd' in own) && !('d' in own));
  assert.deepEqual(P.reportOf('a', 'nB', { ...B, d: { ...G, hg: false, units: [] } }).him, { no: true });
  assert.deepEqual(P.reportOf('d', 'nA', { ...B, d: { ...G, hg: false, units: [] } }).me, { no: true });
});

test('a division wiped out is told to both sides', () => {
  const B = whole(), gone = { ...B.d, lost: B.d.units.map(u => ({ div: 'e9', i: u.i, m: u.m, mk: u.mk, c: u.count })) };
  assert.equal(P.reportOf('a', 'nB', { ...B, d: gone }).him.gone, true); assert.equal(P.reportOf('d', 'nA', { ...B, d: gone }).me.gone, true);
  assert.ok(!('gone' in P.reportOf('a', 'nB', B).him));
});

/* ── in the resolver ── */
const M = MS.regionMap(REG), N = M.cols * M.rows, dist = (a, b) => K.marchDist(a, b, M.cols);
const is = (c, t) => M.land[c] && FT.groundAt(REG, c).terrain === t && !FT.groundAt(REG, c).forest;
let BASE = -1, LOW = -1, OWN = -1;
for (let c = 0; c < N && BASE < 0; c++) {
  if (!is(c, 'hills')) continue;
  const lows = []; for (let dr = -6; dr <= 6; dr++) for (let dc = -6; dc <= 6; dc++) { const x = c + dr * M.cols + dc; if (x >= 0 && x < N && dist(c, x) >= 2 && dist(c, x) <= 6 && is(x, 'lowland')) lows.push(x); }
  if (lows.length >= 2) [BASE, LOW, OWN] = [c, lows[0], lows[1]];
}
const KEY = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey;
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
function world({ foe = 'nB', bArmy = 0.1, bDivs = { d1: division(4, [slot(RIFLE, 200)]) }, aDiv = [slot(TANK, 60)], bBase = BASE, more = {} } = {}) {
  const nation = rec => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army: bArmy });
  return fakeDb({
    'nations/nA': nation({ name: 'Ardent', wars: { [foe]: { t: T0, g: 'c' } } }), [`nations/${foe}`]: nation({ name: 'Brask' }),
    'caLedger/nA': ledger({ [TANK]: 60 }), [`caLedger/${foe}`]: ledger({ [RIFLE]: 400 }),
    'caForces/nA': { div: { d1: division(2, aDiv, { mr: 'm1' }) }, rs: {}, rv: 4, reg: REG, v: 1, t: 0 },
    [`caForces/${foe}`]: { div: bDivs, rs: {}, rv: 7, reg: REG, v: 1, t: 0 },
    [`caForces/${foe}/bas/b1`]: { reg: REG, c: bBase, k: 'fort', w: 'Secret', nm: 'Fort Secret', lv: 1, at: 0 },
    'caForces/nA/bas/b1': { reg: REG, c: OWN, lv: 1, at: 0 }, ...more,
  });
}
function marchIn(db, { to = LOW, fo = 'nB' } = {}) {
  const h = [1003, 1002, 1001].map(i => to + i).concat(to), at = h.map((_, i) => NOW + i * 10 * MIN), end = at[3];
  db.store.set('caForces/nA/mar/m1', { reg: REG, div: 'd1', b: 'b1', h, g: 'ooooe'.slice(1), at, end, st: 'go', k: 'at', to, fo, pt: 1, cs: true, due: 'e1', sea: false, cv: 9, v: 1, t: NOW });
  db.store.set('caDue/e1', { reg: REG, k: 'arrive', at: end, dep: NOW, t: NOW, u: 'nA', x: 'm1', d: { h } });
  return end;
}
const run = (db, now, roll = 0, conf = CONF) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, dice: () => roll, key: KEY });
const reports = db => [...db.store.entries()].filter(([p]) => /\/rep\//.test(p)).map(([p, d]) => ({ u: p.split('/')[1], id: p.split('/')[3], ...d }));
/* a report as it is stored, its time to go a plain number */
const kept = ({ u: _u, id: _i, ...r }) => ({ ...r, exp: 1 });
const battles = db => [...db.store.entries()].filter(([p]) => p.startsWith('caBattles/')).map(([p, d]) => ({ id: p.slice(10), ...d }));

test('an attack won: a report for each side, with the battle, in one transaction', async () => {
  const db = world(), end = marchIn(db);
  await run(db, end);
  const [b] = battles(db), L = reports(db), a = L.find(x => x.u === 'nA'), d = L.find(x => x.u === 'nB');
  assert.equal(L.length, 2); assert.deepEqual([a.id, d.id], [b.id, b.id], 'both under the battle’s own name');
  assert.deepEqual([a.s, a.w, a.o, a.c, a.at, a.ls], ['a', true, 'nB', LOW, end, '']); assert.deepEqual([d.s, d.w, d.o, d.ls], ['d', false, 'nA', '']);
  assert.deepEqual([a.p, a.q], [Math.round(b.p * 100), 0]);
  const lostA = b.lost.a.reduce((t, x) => t + x.c, 0), lostD = b.lost.d.reduce((t, x) => t + x.c, 0);
  assert.ok(lostA > 0 && lostD > 0, 'both lost units');
  assert.deepEqual(a.me.u, [{ i: 0, m: TANK, mk: 1, c: 60, l: lostA }]); assert.deepEqual([a.me.k, a.me.w, a.me.xg, a.me.n], [b.men.a.k, b.men.a.w, b.xp.a, 2]);
  assert.deepEqual(d.me.u, [{ i: 0, m: RIFLE, mk: 1, c: 200, l: lostD }]); assert.deepEqual([d.me.k, d.me.w, d.me.n], [b.men.d.k, b.men.d.w, 4]);
  assert.deepEqual(a.him, { n: 4, ty: 'infantry', u: [{ b: 'infantry', m: [RIFLE], ...P.hurtOf(lostD) }] }); assert.deepEqual(d.him, { n: 2, ty: 'armoured', u: [{ b: 'tanks', m: [TANK], ...P.hurtOf(lostA) }] });
  assert.equal(a.me.f.su, 0.2, 'nobody saw it coming, and its own side alone is told'); assert.ok(!JSON.stringify(d).includes('"su"'));
  /* readiness left: what the division has at the battle's time, of what its grade holds */
  assert.ok(Number.isInteger(a.me.rd.p) && a.me.rd.p <= a.me.rd.m && a.me.rd.m > 0);
  for (const x of [a, d]) { assert.equal(x.reg, REG); assert.equal(x.exp._seconds, Math.floor((end + P.REPORT_DAYS * DAY) / 1000)); assert.equal(x.t, end); listed(kept(x)); }
  /* and the march and the admins' battle are as they were */
  const m = db.store.get('caForces/nA/mar/m1');
  assert.deepEqual([m.bt, m.w, m.lu, m.lk, m.lw, m.xg], [b.id, true, lostA, b.men.a.k, b.men.a.w, b.xp.a]);
  assert.ok(!('me' in b) && !('sides' in b));
});

test('an attack lost: both are told, and nothing of the land', async () => {
  const db = world(), end = marchIn(db);
  await run(db, end, 0.999);
  const L = reports(db), a = L.find(x => x.u === 'nA'), d = L.find(x => x.u === 'nB');
  assert.deepEqual([a.w, d.w, 'ls' in a, 'ls' in d], [false, true, false, false]); assert.equal(a.q, 99); assert.ok(a.q >= a.p);
});

test('the Home Guard and nobody: each side is told, and no loss of the Home Guard’s', async () => {
  const db = world({ bDivs: {}, bArmy: 1 }), end = marchIn(db);
  await run(db, end);
  const L = reports(db), a = L.find(x => x.u === 'nA'), d = L.find(x => x.u === 'nB');
  assert.equal(a.him.hg, true); assert.equal(d.me.hg, true); assert.ok(d.me.u.every(u => u.l === 0 && u.c > 0));
  const none = { ...CONF, vals: { ...CONF.vals, 'guard.share': 0 } }, db2 = world({ bDivs: {}, bArmy: 1 }), end2 = marchIn(db2);
  await run(db2, end2, 0, none);
  const L2 = reports(db2);
  assert.deepEqual([L2.find(x => x.u === 'nA').him, L2.find(x => x.u === 'nB').me], [{ no: true }, { no: true }]);
});

test('a base: the siege begins, named for both, then the final storm as a report of its own', async () => {
  const db = world({ bBase: LOW, bDivs: { d1: division(4, [slot(RIFLE, 60)]) } }), end = marchIn(db);
  await run(db, end);
  const first = reports(db);
  assert.deepEqual(first.map(x => [x.k, x.ls, x.bs]), [['at', 'base', 'Fort Secret'], ['at', 'base', 'Fort Secret']]);
  const ev = [...db.store.entries()].find(([p, d]) => p.startsWith('caDue/') && d.k === 'siege');
  assert.ok(ev, 'the siege is due');
  await run(db, ev[1].at);
  const storm = reports(db).filter(x => !first.some(y => y.id === x.id));
  assert.equal(storm.length, 2);
  for (const x of storm) { assert.equal(x.k, 'storm'); assert.equal(x.bs, 'Fort Secret'); assert.equal(x.p >= 0 && x.q >= 0, true); listed(kept(x)); }
  const d = storm.find(x => x.u === 'nB');
  assert.ok(d.me.dug === true || d.me.hg === true, 'the last stand, dug in, or the Home Guard');
});

test('a nation the game plays gets no report; its attacker does', async () => {
  const db = world({ foe: 'npc-7' }), end = marchIn(db, { fo: 'npc-7' });
  await run(db, end);
  assert.ok(reports(db).every(x => x.u === 'nA') && battles(db).length === reports(db).length);
});

test('private and passing: read by its own nation alone, written by no client, and deleted after 90 days', () => {
  assert.equal(P.REPORT_KIND, 'rep'); assert.ok(F.FORCE_KINDS.rep);
  const rules = read('firestore.rules').match(/match \/caForces\/\{uid\} \{([\s\S]*?)\n    \}\n/)[1];
  assert.match(rules, /match \/\{kind\}\/\{id\} \{\s*\n\s*allow read: if isSelf\(uid\);\s*\n\s*allow write: if false;/);
  const o = JSON.parse(read('firestore.indexes.json')).fieldOverrides.find(x => x.collectionGroup === 'rep' && x.fieldPath === 'exp');
  assert.ok(o && o.ttl === true, 'Firestore deletes it (TTL on rep.exp)');
});

test('dark: in a real region nothing is resolved or written while ca1 is off', async () => {
  const db = world(), end = marchIn(db);
  await assert.rejects(R.resolveRun(db, 'meridian', { now: end, by: 'test', parts: OFF, conf: CONF, dice: () => 0, key: KEY }), e => (e.details && e.details.code) === 'ca_off');
  assert.equal(reports(db).length, 0);
});
