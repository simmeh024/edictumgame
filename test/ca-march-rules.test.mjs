// The march rules (functions/ca-march-core.js, ca-march.js and ca-march-due.js; docs/ca-marches.md › The march rules; #827;
// ideas 144, 145, 458, 466, 467 and 470 in the private design document), one test or more for every rule:
//   - where a march may pass (own land, hexes held, the land of nations at war with it, friendly land, its tunnels, shallow
//     sea; friendly land in full: test/ca-passage.test.mjs), what it is (an attack on enemy land, a move to a hex held), an attack's last step from a hex
//     held, every enemy hex's nation named, and the fastest route that keeps to it;
//   - departure: an attack spends one readiness point at its base's speed and reserves a place in the conquest cap (the
//     hexes taken in 21 hours and the attacks on their way together); a move spends neither; the division is away, and
//     cannot march again or be changed until it is home; the war with every nation crossed, and the target's grace;
//   - recall: half the readiness back, rounded up, before half the way and nothing after; home the way it came, in the
//     time it took; the place in the cap released, as on a loss;
//   - arrival: an attack whose target is now the nation's becomes a move, one whose target passed to a nation it is not at
//     war with (or whose war is over) stops on the last hex it holds with its point back; a march home frees its division;
//   - a change of hands seen from each march's own side; interception (a defender there first digs in);
//   - dark: refused in a real region while ca1 is off.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import * as K from '../functions/ca-march-core.js';
import * as MS from '../functions/ca-march.js';
import * as R from '../functions/ca-resolver.js';
import * as DV from '../functions/ca-div-core.js';
import { caPartsOf, CA_OPS, caPartOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import { CONQ_WIN } from '../functions/war-rules.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } });
const VALS = Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def]));
const CFG = { v: 7, vals: VALS };
/* the numbers a battle at arrival is fought with (#828): CI's stand-in set, never the game's */
const CONF = { v: 7, vals: { ...VALS, ...STAND_IN } };
const REG = 'forbidden', MIN = 60000;
const reach = ms => regionMs(REG, ms);
const tank1 = { m: 'landship', u: { 1: 3 } };
const T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000;

/* a stand-in Firestore: dotted fields, ==, array-contains(-any), getAll with read options, and reads before writes */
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
          if (op === 'array-contains') return Array.isArray(x) && x.includes(v);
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
  const db = {
    store, doc: ref, collection: coll,
    async runTransaction(fn) {
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { if (wrote) throw new Error('a read after a write'); return rs.filter(r => r && typeof r.path === 'string').map(r => snap(r.path)); },
        set: (r, d) => { wrote = true; w.push(['set', r.path, d]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        update: (r, d) => { wrote = true; w.push(['update', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p, d] of w) {
        if (op === 'delete') store.delete(p);
        else if (op === 'update') { if (!store.has(p)) throw new Error('no document to update: ' + p); store.set(p, { ...store.get(p), ...structuredClone(d) }); }
        else { if (op === 'create' && store.has(p)) throw new Error('exists: ' + p); store.set(p, structuredClone(d)); }
      }
      return out;
    },
  };
  return db;
}

/* a line of land hexes on a region's real map, `legs` long, from the first land hex (with room) that has one */
function landLine(reg, legs, from0 = 0) {
  const M = MS.regionMap(reg), N = M.cols * M.rows;
  for (let from = from0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (dist.get(c) === legs) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
  }
  throw new Error('no line of ' + legs + ' legs on ' + reg);
}
const H8 = landLine(REG, 8);
const ATT = { h: H8, g: 'o'.repeat(8) + 'e', e: { [H8[8]]: 'nB' } };
const MOVE = { h: H8, g: 'o'.repeat(9) };

/* the nations: A (the marcher, at war with B since T0), B, and C (at war with nobody) */
const recA = (more = {}) => ({ name: 'Ardent', wars: { nB: { t: T0, g: 'c' } }, ...more });
const recB = (more = {}) => ({ name: 'Brask', ...more });
/* at 20 million people each, so neither is new or too small to attack (#839) */
const nation = (rec, reg = REG) => ({ reg, j: JSON.stringify({ pop: 20, ...rec }) });
const div = (b, n, more = {}) => ({ b, n, at: 0, s: [tank1], rd: { gr: 1, p: 3, t: 0 }, ...more });
const army = (more = {}) => ({ div: { d1: div('b1', 1), d2: div('b1', 2), d3: div('b1', 3) }, rs: {}, rv: 4, reg: REG, v: 1, t: 0, ...more });
function world({ a = recA(), b = recB(), ar = army(), more = {}, reg = REG, h = H8 } = {}) {
  return fakeDb({
    'nations/nA': nation(a, reg), 'nations/nB': nation(b, reg), 'nations/nC': nation({ name: 'Corvin' }, reg),
    'caForces/nA': { ...ar, reg }, 'caForces/nA/bas/b1': { reg, c: h[0], lv: 1, at: 1, nm: 'Fort Ardent' }, ...more,
  });
}
const depart = (db, q, { now = NOW, parts = OFF, reg = REG, d = 'd1', rv = 4 } = {}) =>
  db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg, parts, cfg: CFG, q: MS.marchInput({ rv, d, ...q }), now }));
const recall = (db, m, now, { parts = OFF, reg = REG } = {}) => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg, parts, m, now }));
const marchOf = (db, id) => db.store.get('caForces/nA/mar/' + id);
const armyOf = db => db.store.get('caForces/nA');
const dues = db => [...db.store.entries()].filter(([p]) => p.startsWith('caDue/')).map(([p, d]) => ({ id: p.slice(6), ...d }));
/* a run of the resolver; an attack's battle at arrival (#828) won by the dice (0 is below every chance) */
const KEY = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey;
/* a run without the looks at the marches on their way (#856, test/ca-warnings.test.mjs) */
const noLooks = r => Object.assign(r, { ev: r.ev.filter(e => e.k !== 'warn') });
const run = async (db, now, parts = OFF, reg = REG) => noLooks(await R.resolveRun(db, reg, { now, by: 'test', parts, conf: CONF, dice: () => 0, key: KEY }));

test('where a march may pass, and what it is: an attack on enemy land from a hex held, or a move', () => {
  const h = [0, 1, 2, 3];
  assert.deepEqual(K.marchRules({ h, g: 'ooee', e: { 2: 'nB', 3: 'nB' }, uid: 'nA' }), { why: 'ca_mar_border' }, 'an attack starts from a hex you hold');
  assert.deepEqual(K.marchRules({ h, g: 'oeoe', e: { 1: 'nB', 3: 'nC' }, uid: 'nA' }), { k: 'at', to: 3, fo: 'nC', foes: ['nB', 'nC'], hosts: [] }, 'through enemy land and back to your own first');
  assert.deepEqual(K.marchRules({ h, g: 'oseh', e: { 2: 'nB' }, uid: 'nA' }), { k: 'mv', to: 3, fo: '', foes: ['nB'], hosts: [] }, 'a march to a hex you hold is a move');
  assert.deepEqual(K.marchRules({ h, g: 'otoo', uid: 'nA' }), { k: 'mv', to: 3, fo: '', foes: [], hosts: [] }, 'through your tunnel, no nations named');
  assert.deepEqual(K.marchRules({ h, g: 'ofoe', e: { 3: 'nB' }, uid: 'nA' }), { why: 'ca_mar_owner' }, 'friendly land needs its nation named too (#925)');
  assert.deepEqual(K.marchRules({ h, g: 'ofoe', e: { 3: 'nB' }, f: { 1: 'nC' }, uid: 'nA' }), { k: 'at', to: 3, fo: 'nB', foes: ['nB'], hosts: ['nC'] }, 'and is open then');
  assert.deepEqual(K.marchRules({ h, g: 'ooos', uid: 'nA' }), { why: 'ca_mar_to' });
  /* every enemy hex and only those, each with a nation, never the marcher's own */
  for (const e of [{}, { 3: 'nB', 1: 'nB' }, { 3: '' }, { 3: 'nA' }, { 3: 'x'.repeat(200) }, ['nB'], 'nB'])
    assert.deepEqual(K.marchRules({ h, g: 'oooe', e, uid: 'nA' }), { why: 'ca_mar_owner' }, JSON.stringify(e));
  const long = Array.from({ length: 16 }, (_, i) => i), g = 'o' + 'eo'.repeat(7) + 'e';
  const seven = Object.fromEntries(long.filter((_, i) => g[i] === 'e').map((c, i) => [c, 'n' + (i % 7)]));
  assert.deepEqual(K.marchRules({ h: long, g, e: seven, uid: 'nA' }), { why: 'ca_mar_foes' }, 'at most MARCH_FOES_MAX nations');
  assert.equal(K.MARCH_FOES_MAX, 6);
  assert.deepEqual(Object.keys(K.MARCH_KIND), ['at', 'mv']);
});

test('the fastest route keeps to an attack’s rule: its last step from a hex you hold', () => {
  /* a 5 × 3 grid: the target (7) borders your land (6) and enemy land (2, 8, 12, 13); the cheap way in is through 8 */
  const cols = 5, rows = 3, ground = { 0: 'o', 1: 'o', 5: 'o', 6: 'o', 10: 'o', 11: 'o', 2: 'e', 3: 'e', 4: 'e', 7: 'e', 8: 'e', 9: 'e', 12: 'e', 13: 'e', 14: 'e' };
  const p = K.marchPace([tank1], MS.MARCH_CAT, K.marchCfg(() => undefined)), cfg = K.marchCfg(() => undefined);
  const r = K.marchRoute({ from: 0, to: 7, cols, rows, groundOf: c => ground[c] || '', p, cfg, scale: reach, last: K.MARCH_HOLD });
  assert.ok(r && K.MARCH_HOLD.includes(r.g[r.g.length - 2]), JSON.stringify(r));
  assert.equal(K.marchRules({ h: r.h, g: r.g, e: Object.fromEntries(r.h.filter((_, i) => r.g[i] === 'e').map(c => [c, 'nB'])), uid: 'nA' }).k, 'at');
  assert.equal(K.marchRoute({ from: 0, to: 7, cols, rows, groundOf: c => (c === 6 || c === 1 || c === 11 ? '' : ground[c] || ''), p, cfg, scale: reach, last: K.MARCH_HOLD }), null, 'none when no hex you hold borders it');
});

test('half the way, readiness back rounded up, and the way home as long as the way there', () => {
  const m = { at: [0, 100, 200, 300, 400], st: 'go' };
  assert.deepEqual([0, 50, 100, 150, 199, 200, 250, 400, 500].map(T => K.marchShare(m, T)), [0, 0.125, 0.25, 0.375, 0.4975, 0.5, 0.625, 1, 1]);
  assert.deepEqual([[1, 0.1], [1, 0.4999], [1, 0.5], [1, 0.9], [2, 0.2], [3, 0.2], [0, 0.1]].map(([pt, s]) => K.marchRefund(pt, s)), [1, 1, 0, 0, 1, 2, 0]);
  assert.equal(K.MARCH_HALF, 0.5);
  assert.equal(K.marchHome(m, 150), 150, 'on its way: as long as since it set out');
  assert.equal(K.marchHome({ ...m, st: 'in', ar: 420 }, 999), 400, 'arrived: its whole way');
  assert.equal(K.marchHome({ ...m, st: 'stop', sc: 3 }, 999), 300, 'stopped: the way to the hex it stopped on');
  assert.equal(K.marchHome({ ...m, st: 'back' }, 999), null);
  /* where it stops: the last hex before the target it holds */
  assert.equal(K.marchStopAt({ g: 'ooeoe' }), 3); assert.equal(K.marchStopAt({ g: 'oeeee' }), 0); assert.equal(K.marchStopAt({ g: 'oehse' }), 2);
});

test('interception: a defending division that reaches the target first defends it dug in', () => {
  const atk = { h: [1, 2, 9], end: 1000 };
  assert.equal(K.marchDugIn(atk, [{ k: 'mv', to: 9, st: 'go', end: 999 }]), true);
  assert.equal(K.marchDugIn(atk, [{ k: 'mv', to: 9, st: 'in', end: 500 }]), true, 'there already');
  assert.equal(K.marchDugIn(atk, [{ k: 'mv', to: 9, st: 'go', end: 1000 }]), false, 'at the same moment is not first');
  assert.equal(K.marchDugIn(atk, [{ k: 'mv', to: 8, st: 'go', end: 10 }, { k: 'at', to: 9, st: 'go', end: 10 }, { k: 'mv', to: 9, st: 'back', end: 10 }]), false, 'another hex, an attack, one called back');
  assert.equal(K.marchDugIn(atk, []), false);
});

test('a change of hands seen from each march’s own side, and the target’s nation following it', () => {
  assert.deepEqual(K.groundOwners({ 4: 'nA', 9: 'nB' }), { 4: 'nA', 9: 'nB' });
  for (const w of [{}, { x: 'nA' }, { 4: '' }, { 4: 7 }, [1], null]) assert.equal(K.groundOwners(w), null, JSON.stringify(w));
  const m = { h: [1, 2, 3, 4, 5], g: 'oeste' };
  assert.deepEqual(K.marchOwned(m, 'nA', { 2: 'nA', 3: 'nA', 4: 'nA', 5: 'nC', 1: 'nC' }), { change: { 2: 'o', 5: 'e' }, fo: 'nC' }, 'land only, ahead of its base');
  assert.deepEqual(K.marchOwned(m, 'nA', { 5: 'nA' }), { change: { 5: 'o' }, fo: 'nA' });
  assert.deepEqual(K.marchOwned(m, 'nA', { 9: 'nA' }), { change: {} });
});

test('departure: an attack spends a readiness point, reserves a place in the cap, and its division is away', async () => {
  const db = world(), r = await depart(db, ATT);
  const m = marchOf(db, r.id), A = armyOf(db);
  assert.deepEqual({ k: r.k, rv: r.rv, rd: r.rd }, { k: 'at', rv: 5, rd: { gr: 1, p: 2, t: NOW } }, 'full at three, two left, the next counted from now');
  assert.deepEqual({ k: m.k, to: m.to, fo: m.fo, pt: m.pt, cs: m.cs, st: m.st, div: m.div, b: m.b, cv: m.cv }, { k: 'at', to: H8[8], fo: 'nB', pt: 1, cs: true, st: 'go', div: 'd1', b: 'b1', cv: 7 });
  assert.deepEqual(m.at, K.marchTimes(ATT.g, K.marchPace([tank1], MS.MARCH_CAT, K.marchCfg(() => undefined)), NOW, reach));
  assert.deepEqual({ mr: A.div.d1.mr, rd: A.div.d1.rd, rv: A.rv }, { mr: r.id, rd: { gr: 1, p: 2, t: NOW }, rv: 5 });
  assert.deepEqual(A.div.d2, army().div.d2, 'the other divisions untouched');
  assert.deepEqual(dues(db).map(d => [d.k, d.u, d.x, d.at]), [['warn', 'nA', r.id, K.marchWhen(m, 0.9)], ['arrive', 'nA', r.id, m.end]], 'its arrival, and the look the border patrols take at it on the way (#856)');
  /* the same division cannot march again; a request from the old revision is refused */
  await assert.rejects(depart(db, ATT, { rv: 5 }), e => code(e) === 'ca_mar_away');
  await assert.rejects(depart(db, ATT, { d: 'd2' }), e => code(e) === 'ca_mar_stale' && e.details.rv === 5);
  /* a point that came back since counts: one division spent, then filled again over time */
  const half = world({ ar: army({ div: { d1: div('b1', 1, { rd: { gr: 1, p: 0, t: NOW - 31 * MIN / 4 } }) } }) });
  const r2 = await depart(half, ATT);
  assert.deepEqual(r2.rd, { gr: 1, p: 0, t: NOW - 31 * MIN / 4 + 30 * MIN / 4 }, 'one point back after 30 minutes on the Reach’s clock (7.5 real), and spent');
});

test('departure: a move spends nothing and holds no place in the cap', async () => {
  const db = world(), r = await depart(db, MOVE);
  const m = marchOf(db, r.id);
  assert.deepEqual({ k: m.k, fo: m.fo, pt: m.pt, cs: m.cs }, { k: 'mv', fo: '', pt: 0, cs: false });
  assert.deepEqual(armyOf(db).div.d1, { ...army().div.d1, mr: r.id }, 'its readiness as it was');
  assert.equal(r.rd, undefined);
  /* with no readiness at all a move still goes */
  const none = world({ ar: army({ div: { d1: div('b1', 1, { rd: { gr: 1, p: 0, t: NOW } }) } }) });
  assert.equal((await depart(none, MOVE)).k, 'mv');
  await assert.rejects(depart(world({ ar: army({ div: { d1: div('b1', 1, { rd: { gr: 1, p: 0, t: NOW } }) } }) }), ATT), e => code(e) === 'ca_mar_ready' && e.details.next === NOW + 30 * MIN / 4);
});

test('departure: at war with every nation crossed, the target out of its grace, and no computer nation that keeps no army', async () => {
  /* not at war with C, whose hex is on the way */
  const via = { h: H8, g: 'ooeoooooe', e: { [H8[2]]: 'nC', [H8[8]]: 'nB' } };
  await assert.rejects(depart(world(), via), e => code(e) === 'ca_mar_war' && e.details.d === 'nC');
  assert.equal((await depart(world({ a: recA({ wars: { nB: { t: T0, g: 'c' }, nC: { t: T0, g: 'c' } } }) }), via)).k, 'at', 'once at war with C too');
  /* a war either side declared counts; one both made peace on, or a surrender, does not */
  assert.equal((await depart(world({ a: recA({ wars: {} }), b: recB({ wars: { nA: { t: T0, g: 'c' } } }) }), ATT)).k, 'at');
  await assert.rejects(depart(world({ a: recA({ peace: { nB: T0 + 1 } }), b: recB({ peace: { nA: T0 + 2 } }) }), ATT), e => code(e) === 'ca_mar_war');
  await assert.rejects(depart(world({ b: recB({ surr: { nA: T0 + 5 } }) }), ATT), e => code(e) === 'ca_mar_war');
  /* B in another region, or gone */
  await assert.rejects(depart(world({ more: { 'nations/nB': nation(recB(), 'meridian') } }), ATT), e => code(e) === 'ca_mar_war');
  /* B in its days of grace after coming back */
  await assert.rejects(depart(world({ b: recB({ grc: { t: NOW - 1000, u: NOW + 3600000 } }) }), ATT), e => code(e) === 'ca_mar_grace');
  /* a computer nation that is none of the region's (one that is: test/ca-npc-war.test.mjs) */
  await assert.rejects(depart(world(), { ...ATT, e: { [H8[8]]: 'npc-7' } }), e => code(e) === 'ca_mar_npc');
  /* the rules and the map: friendly land, an attack not from a hex held, a nation missing, the wrong nation, the wrong base */
  await assert.rejects(depart(world(), { ...ATT, g: 'ooofoooo' + 'e' }), e => code(e) === 'ca_mar_owner');
  await assert.rejects(depart(world(), { h: H8, g: 'o'.repeat(7) + 'ee', e: { [H8[7]]: 'nB', [H8[8]]: 'nB' } }), e => code(e) === 'ca_mar_border');
  await assert.rejects(depart(world(), { ...ATT, e: {} }), e => code(e) === 'ca_mar_owner');
  await assert.rejects(depart(world({ more: { 'nations/nA': nation(recA(), 'meridian') } }), ATT), e => code(e) === 'ca_mar_nation');
  await assert.rejects(depart(world({ more: { 'caForces/nA/bas/b1': { reg: REG, c: H8[1], lv: 1, at: 1 } } }), ATT), e => code(e) === 'ca_mar_from');
  await assert.rejects(depart(world(), ATT, { d: 'd9' }), e => code(e) === 'ca_mar_div');
  assert.equal(MS.marchInput({ rv: 4, d: 'd1', h: [1], g: 'o' }), null);
  assert.equal(MS.marchInput({ rv: 4, d: 'd1', h: [1, 2], g: 'oe', e: [] }), null);
  assert.equal(MS.backInput({ m: '__proto__' }), null);
});

test('the conquest cap: the hexes taken in 21 hours and the attacks on their way; released on a recall or a loss', async () => {
  const conq = n => Array.from({ length: n }, (_, i) => ({ c: 1000 + i, t: NOW - 3600000 - i, d: 'nB' }));
  /* 26 taken (and older ones, and a landing's note, that do not count): room for two attacks */
  const rec = recA({ conq: [...conq(26), { c: 1, t: NOW - CONQ_WIN - 1, d: 'nB' }, { c: 2, t: NOW - 60000, n: 1 }] });
  assert.equal(MS.conqIn(rec, NOW), 26);
  const db = world({ a: rec });
  const a1 = await depart(db, ATT, { d: 'd1' }), a2 = await depart(db, ATT, { d: 'd2', rv: 5 });
  await assert.rejects(depart(db, ATT, { d: 'd3', rv: 6 }), e => code(e) === 'ca_mar_cap' && e.details.cap === 28);
  assert.equal((await depart(db, MOVE, { d: 'd3', rv: 6 })).k, 'mv', 'a move takes no place');
  /* called back: its place is free again */
  await recall(db, a1.id, NOW + 1000);
  assert.equal(marchOf(db, a1.id).cs, false);
  const a3 = await depart(world({ a: rec, more: Object.fromEntries([...db.store].filter(([p]) => p.includes('/mar/'))) }), ATT, { d: 'd3' });
  assert.equal(a3.k, 'at');
  /* lost in battle (#828 settles it: st lost, cs false): its place is free again */
  const db2 = world({ a: rec, more: { 'caForces/nA/mar/x1': { reg: REG, cs: true, st: 'in' }, 'caForces/nA/mar/x2': { reg: REG, cs: true, st: 'go' } } });
  await assert.rejects(depart(db2, ATT), e => code(e) === 'ca_mar_cap');
  db2.store.set('caForces/nA/mar/x1', { reg: REG, cs: false, st: 'lost' });
  assert.equal((await depart(db2, ATT)).k, 'at');
  assert.ok(a2.id);
});

test('the conquest cap counts a battle won in the last 21 hours (#828), once, and no longer after', async () => {
  const conq = n => Array.from({ length: n }, (_, i) => ({ c: 1000 + i, t: NOW - 3600000 - i, d: 'nB' }));
  const won = (t, cs = false) => ({ 'caForces/nA/mar/w1': { reg: REG, st: 'in', w: true, cs, cw: t } });
  await assert.rejects(depart(world({ a: recA({ conq: conq(27) }), more: won(NOW - 1000) }), ATT), e => code(e) === 'ca_mar_cap', '27 taken and one won: full');
  assert.equal((await depart(world({ a: recA({ conq: conq(27) }), more: won(NOW - CONQ_WIN - 1) }), ATT)).k, 'at', 'won more than 21 hours ago');
  assert.equal((await depart(world({ a: recA({ conq: conq(26) }), more: won(NOW - 1000, true) }), ATT)).k, 'at', 'won and still holding its place: counted once');
  assert.equal((await depart(world({ a: recA({ conq: conq(27) }), more: { 'caForces/nA/mar/w1': { reg: 'meridian', st: 'in', w: true, cs: false, cw: NOW - 1000 } } }), ATT)).k, 'at', 'another region’s');
});

test('recall: before half the way half the readiness back, rounded up; after it none; home the way it came', async () => {
  const db = world(), r = await depart(db, ATT), m0 = marchOf(db, r.id), T = Math.round(m0.at[0] + (m0.end - m0.at[0]) * 0.3);
  const b = await recall(db, r.id, T), m = marchOf(db, r.id);
  assert.deepEqual({ gv: b.gv, hm: b.hm, rv: b.rv }, { gv: 1, hm: T + (T - NOW), rv: 6 });
  assert.deepEqual({ st: m.st, bk: m.bk, hm: m.hm, cs: m.cs, gv: m.gv }, { st: 'back', bk: T, hm: T + (T - NOW), cs: false, gv: 1 });
  assert.deepEqual(armyOf(db).div.d1.rd, { gr: 1, p: 3, t: NOW }, 'its point back');
  assert.equal(armyOf(db).div.d1.mr, r.id, 'away until it is home');
  assert.deepEqual(dues(db).map(d => [d.k, d.x, d.at, d.id === m0.due]), [['arrive', r.id, m.hm, false]], 'the arrival called off, coming home due instead');
  await assert.rejects(recall(db, r.id, T + 1), e => code(e) === 'ca_mar_home');
  /* home at its time, and the division free; nothing left for the old arrival time */
  assert.equal((await run(db, m.hm - 1)).n, 0);
  const home = await run(db, m.hm);
  assert.deepEqual(home.ev.map(e => [e.k, e.ok, e.r]), [['arrive', true, { home: 'b1' }]]);
  assert.equal((await run(db, m0.end)).n, 0, 'the arrival was called off');
  assert.deepEqual({ st: marchOf(db, r.id).st, hm: marchOf(db, r.id).hm }, { st: 'home', hm: m.hm });
  assert.equal(armyOf(db).div.d1.mr, undefined); assert.equal(armyOf(db).rv, 7);
  assert.equal((await depart(db, ATT, { rv: 7 })).k, 'at', 'and it can march again');
  /* past half the way: none back */
  const db2 = world(), r2 = await depart(db2, ATT), n0 = marchOf(db2, r2.id), T2 = Math.round(n0.at[0] + (n0.end - n0.at[0]) * 0.6);
  const b2 = await recall(db2, r2.id, T2);
  assert.deepEqual({ gv: b2.gv, rv: b2.rv }, { gv: 0, rv: undefined });
  assert.deepEqual(armyOf(db2).div.d1.rd, { gr: 1, p: 2, t: NOW });
  /* arrived: it can come home, the whole way; its arrival time has passed: no turning back before the battle */
  const db3 = world(), r3 = await depart(db3, ATT), e3 = marchOf(db3, r3.id).end;
  await assert.rejects(recall(db3, r3.id, e3), e => code(e) === 'ca_mar_late');
  await run(db3, e3);
  assert.equal(marchOf(db3, r3.id).st, 'in');
  assert.equal((await recall(db3, r3.id, e3 + 5)).hm, e3 + 5 + (e3 - NOW));
  await assert.rejects(recall(db3, 'nope', e3), e => code(e) === 'ca_mar_none');
});

test('arrival: an attack at war fights and arrives; one whose war is over stops on the last hex it holds with its point back', async () => {
  const db = world(), r = await depart(db, ATT), m0 = marchOf(db, r.id);
  const a = await run(db, m0.end), bt = a.ev[0].r.bt;
  assert.deepEqual(a.ev.map(e => [e.k, e.ok, e.r]), [['arrive', true, { to: H8[8], k: 'at', bt, win: true, p: 0.05, land: 'passed' }]], 'no unit in the attacker’s ledger against the Home Guard: its lowest chance (test/ca-battles.test.mjs fights real ones)');
  assert.deepEqual({ st: marchOf(db, r.id).st, cs: marchOf(db, r.id).cs, cw: marchOf(db, r.id).cw }, { st: 'in', cs: false, cw: m0.end }, 'won: its conquest counts by cw (#828)');
  /* peace made on the way: it stops on H8[7], the last hex it holds, its place released and its point back */
  const db2 = world(), r2 = await depart(db2, ATT), n0 = marchOf(db2, r2.id);
  db2.store.set('nations/nA', nation(recA({ peace: { nB: NOW + 10 } }))); db2.store.set('nations/nB', nation(recB({ peace: { nA: NOW + 20 } })));
  const s = await run(db2, n0.end);
  assert.deepEqual(s.ev.map(e => [e.ok, e.r]), [[true, { to: H8[7], stop: true }]]);
  const n1 = marchOf(db2, r2.id);
  assert.deepEqual({ st: n1.st, sc: n1.sc, cs: n1.cs, gv: n1.gv }, { st: 'stop', sc: 7, cs: false, gv: 1 });
  assert.deepEqual(armyOf(db2).div.d1.rd, { gr: 1, p: 3, t: NOW }); assert.equal(armyOf(db2).div.d1.mr, r2.id, 'still away, in the field');
  /* and comes home from there, in the time it took to get there */
  assert.equal((await recall(db2, r2.id, n0.end + 1)).hm, n0.end + 1 + (n0.at[7] - NOW));
  /* a move arrives as it is */
  const db3 = world(), r3 = await depart(db3, MOVE);
  assert.deepEqual((await run(db3, marchOf(db3, r3.id).end)).ev[0].r, { to: H8[8], k: 'mv' });
});

test('a hex changing hands on the way: the target now yours makes it a move; another nation’s, one not at war, stops it', async () => {
  const db = world(), r = await depart(db, ATT), m0 = marchOf(db, r.id), T = m0.at[3] + 1;
  await db.runTransaction(tx => MS.groundAdd(tx, db, { reg: REG, parts: OFF, own: { [H8[8]]: 'nA' }, now: T }));
  const g = await run(db, T);
  assert.deepEqual(g.ev.map(e => [e.k, e.ok, e.r]), [['ground', true, { n: 1 }]]);
  const m1 = marchOf(db, r.id);
  assert.deepEqual({ fo: m1.fo, g: m1.g, rt: m1.rt }, { fo: 'nA', g: 'o'.repeat(9), rt: 1 }, 'its own land now, by its roads');
  assert.ok(m1.end < m0.end);
  const a = await run(db, m1.end);
  assert.deepEqual(a.ev[0].r, { to: H8[8], k: 'mv', was: 'at' });
  const m2 = marchOf(db, r.id);
  assert.deepEqual({ st: m2.st, k: m2.k, cs: m2.cs, gv: m2.gv }, { st: 'in', k: 'mv', cs: false, gv: 1 });
  assert.deepEqual(armyOf(db).div.d1.rd, { gr: 1, p: 3, t: NOW }, 'no battle: its point back');
  /* the target passed to C, which A is not at war with */
  const db2 = world(), r2 = await depart(db2, ATT), n0 = marchOf(db2, r2.id);
  await db2.runTransaction(tx => MS.groundAdd(tx, db2, { reg: REG, parts: OFF, own: { [H8[8]]: 'nC' }, now: n0.at[2] }));
  await run(db2, n0.at[2]);
  assert.deepEqual({ fo: marchOf(db2, r2.id).fo, g: marchOf(db2, r2.id).g }, { fo: 'nC', g: n0.g }, 'still enemy land to it: no new time');
  assert.equal(marchOf(db2, r2.id).rt, undefined);
  assert.deepEqual((await run(db2, n0.end)).ev[0].r, { to: H8[7], stop: true });
  /* a change both ways in one event: a hex ahead becomes A's, the letters for every march as they are */
  assert.throws(() => MS.groundAdd({ create() {} }, { collection: () => ({ doc: () => ({ id: 'z' }) }) }, { reg: REG, parts: OFF, now: 1 }), e => code(e) === 'ca_mar_ground');
  assert.throws(() => MS.groundAdd({ create() {} }, { collection: () => ({ doc: () => ({ id: 'z' }) }) }, { reg: REG, parts: OFF, own: { 1: '' }, now: 1 }), e => code(e) === 'ca_mar_ground');
});

test('a division away cannot be changed, disbanded or refitted until it is home, and keeps its march in the layout', () => {
  const counts = { landship: { 1: 9 } }, bases = [{ id: 'b1', at: 1 }];
  const L = DV.layoutOf(counts, { div: { d1: div('b1', 1, { mr: 'mA' }), d2: div('b1', 2) }, rs: {} }, bases);
  assert.equal(L.divs.d1.mr, 'mA'); assert.equal(L.divs.d2.mr, undefined);
  assert.equal(DV.layoutOf(counts, { div: { d1: div('b1', 1, { mr: '../x' }) } }, bases).divs.d1.mr, undefined, 'only an id is kept');
  const lim = { cat: MS.MARCH_CAT, slots: 4, cap: { tanks: 10, infantry: 10, artillery: 10 }, divs: { b1: 4 } };
  for (const [what, f] of [
    ['units out of it', () => DV.divMove(L, { from: { d: 'd1', i: 0 }, to: { b: 'b1' }, u: { 1: 1 } }, lim)],
    ['units into it', () => DV.divMove(L, { from: { d: 'd2', i: 0 }, to: { d: 'd1', i: 0 }, u: { 1: 1 } }, lim)],
    ['disbanded', () => DV.divDisband(L, { d: 'd1' })],
  ]) assert.throws(f, e => e.code === 'ca_div_away', what);
  assert.equal(DV.DIV_WHY.ca_div_away.length > 0, true);
  const L2 = DV.divMove(L, { from: { d: 'd2', i: 0 }, to: { b: 'b1' }, u: { 1: 1 } }, lim);
  assert.equal(DV.layoutRecord(L2).div.d1.mr, 'mA', 'a change to another division writes the record whole, the march kept');
  assert.equal(DV.layoutRecord(L2).div.d2.mr, undefined);
  assert.deepEqual(DV.layoutRecord(DV.divFit(L, { ...lim, slots: 0 })).div.d1.s, L.divs.d1.s, 'the slot rule leaves a division away as it is');
});

test('dark: a real region refuses a march and a recall while ca1 is off, and takes them once it is on', async () => {
  const HM = landLine('meridian', 4), q = { h: HM, g: 'oooo' + 'e', e: { [HM[4]]: 'nB' } };
  const db = world({ reg: 'meridian', h: HM });
  await assert.rejects(depart(db, q, { reg: 'meridian' }), e => code(e) === 'ca_off');
  await assert.rejects(recall(db, 'x', NOW, { reg: 'meridian' }), e => code(e) === 'ca_off');
  assert.equal(dues(db).length, 0);
  const r = await depart(db, q, { reg: 'meridian', parts: ON });
  assert.equal(marchOf(db, r.id).end - NOW, K.marchTimes(q.g, K.marchPace([tank1], MS.MARCH_CAT, K.marchCfg(() => undefined)), 0, ms => ms).at(-1), 'a real region’s own clock');
  assert.equal((await recall(db, r.id, NOW + 1, { reg: 'meridian', parts: ON })).gv, 1);
});

test('the ops: ca1’s, sent through civic, and the page’s list the same', () => {
  assert.deepEqual([...MS.MARCH_OPS], ['caMarch', 'caMarchBack']);
  for (const op of MS.MARCH_OPS) { assert.ok(CA_OPS.ca1.includes(op), op); assert.equal(caPartOf(op), 'ca1'); assert.ok(MS.isMarchOp(op)); }
  const civic = read('functions/civic.js');
  assert.match(civic, /^  if \(!CIVIC_OPS\.has\(op\).* && !isMarchOp\(op\) .*\) throw new HttpsError\('invalid-argument', 'Unknown request\.'\);$/m);
  assert.match(civic, /\.\.\.\(isMarchOp\(op\) \? \[\['cmr:' \+ uid, 10, 1 \/ 5\]\] : \[\]\)/);
  assert.match(civic, /if \(isMarchOp\(d\.op\)\) return caMarchOp\(db, req\.auth, d\);/);
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /'caCmdUp','caMarch','caMarchBack',/);
  /* the readiness spent and given back is the readiness rules' own */
  assert.match(read('functions/ca-march.js'), /rdNow\(cur, max, step, now\)/);
});
