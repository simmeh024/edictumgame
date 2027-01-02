// The war channel (#847; docs/ca-channel.md; ideas 401, 402, 404, 412, 414 and 446 in the private design document). These tests
// check:
//   - a line holds only the fields its kind lists, whatever the server knew when it wrote it, and goes only to those who hear it;
//   - no side's copy depends on what only the other side knows: a battle is written for each reader, and a march is a line only
//     for the nation that saw it coming, with what its warning tells and nothing on the attacker's side that it was seen;
//   - a channel opens on a casus belli and on an attack without one, and closes with the peace or without a war; settled and not
//     kept, it opens again;
//   - battles, hexes, sieges and ceasefires, each to those who may hear them;
//   - who joins: a nation whose own war with the same enemy begins, of the defence pact of the side it helps; it hears what is
//     public, from then on, and is read only once its own war is over;
//   - a computer nation has no copy; nothing is written in a real region while ca1 is off; nobody can write in a channel;
//   - lines and closed channels go after 90 days.
// The page: test/ca-channel-page.test.mjs; the rules and the callables on the emulators: test/ca-casus-store.test.mjs; in a
// browser: test/ca-channel-e2e.mjs.
//   node --test test/ca-channel.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as H from '../functions/ca-chan-core.js';
import * as CH from '../functions/ca-chan.js';
import * as C from '../functions/ca-casus-core.js';
import * as K from '../functions/ca-casus.js';
import * as S from '../functions/ca-casus-settle.js';
import * as W from '../functions/ca-war-core.js';
import * as D from '../functions/ca-war-due.js';
import * as B from '../functions/ca-war.js';
import * as A from '../functions/ca-cease.js';
import * as E from '../functions/ca-cease-core.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as MC from '../functions/ca-march-core.js';
import { SIEGE_ENDS } from '../functions/ca-siege-core.js';
import { REPORT_DAYS } from '../functions/ca-report-core.js';
import { FORCE_KINDS } from '../functions/ca-forces.js';
import { CA_GROUPS, CA_OPS, caForget, caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x)), ms = e => e._seconds * 1000 + e._nanoseconds / 1e6;
const OFF = caPartsOf(null), LV = caLvOf(null), REG = 'forbidden', REAL = 'meridian', MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, NOW = 1_800_000_000_000, T0 = NOW - 10 * DAY;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2, 'undecl.blame': 20, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5, 'cease.max': 5, 'cease.offer': 20 };
const CONF = { v: 9, vals: VALS }, fr = ms => regionMs(REG, ms), T = C.casTimes(VALS, NOW, fr), AT = T.w;
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const ID = 'cbAAAAAAAAAA', ID2 = 'cbBBBBBBBBBB', GIVE = 'nB_cbaaaaaaaaaag', TANK = 'landship', RIFLE = 'boltRifle';

/* nothing here may fail quietly: what the writer catches and logs (calm) fails the test */
const warned = []; const warn0 = console.warn; console.warn = (...a) => { if (a[0] === 'ca-chan') warned.push(a.join(' ')); else warn0(...a); };
const clean = () => assert.deepEqual(warned.splice(0), []);

/* a line of land on the Reach's own map: A's base on L[0], B's on L[6] and L[10] */
const M = MS.regionMap(REG), N = M.cols * M.rows;
const L = (() => {
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (dist.get(c) === 14) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); }
      for (const nb of MC.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
  }
  throw new Error('no line of land');
})();
const HEX = L[6], OUT = L.slice(0, 7), OUTG = 'ooooooe', ASK = [{ k: 'hex', c: [L[8], L[9]] }], SORRY = [{ k: 'sorry' }];
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const NAMES = { nA: 'Ardent', nB: 'Brask', nC: 'Corvin', nD: 'Dorne', 'npc-x': 'Abacus' };
/* pact: the defence pact of each; base: B's base stands on the hex that is attacked; divs: A's divisions */
function world({ pact = {}, base = false, divs, bDivs = {}, more = {} } = {}) {
  const side = (u, d, at, us) => ({ ['nations/' + u]: { reg: REG, name: NAMES[u], pop: 20, army: 1, ts: { toMillis: () => NOW - MIN }, j: JSON.stringify({ name: NAMES[u], pop: 20, popAt: NOW, pk: 20, founded: NOW - 60 * DAY, stock: { food: 1000, timber: 400 } }) },
    ['caLedger/' + u]: ledger(us), ['caForces/' + u]: { div: d, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg: REG, bases: [] },
    [`caForces/${u}/bas/b1`]: { reg: REG, c: at, k: 'fort', w: NAMES[u], nm: 'Fort ' + NAMES[u], lv: 5, at: 0, n: 1, pay: 'cbAAAAAAAAAA' }, ...(pact[u] ? { ['allyOf/' + u]: { v: 2, reg: REG, s: { def: pact[u] } } } : {}) });
  return fakeDb({ ...side('nA', divs || { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]) }, L[0], { [TANK]: 120 }), ...side('nB', bDivs, base ? HEX : L[10], { [RIFLE]: 900 }),
    ...side('nC', {}, L[13], { [TANK]: 200 }), ...side('nD', {}, L[12], { [TANK]: 200 }), ...more });
}
const get = (db, p) => db.store.get(p), rec = (db, u) => JSON.parse(get(db, 'nations/' + u).j), put = (db, u, f) => { const n = rec(db, u); f(n); db.store.set('nations/' + u, { ...get(db, 'nations/' + u), j: JSON.stringify(n) }); };
const war = (db, p = 'nA~nB') => get(db, 'caWars/' + p), mar = (db, id, u = 'nA') => get(db, `caForces/${u}/mar/${id}`);
/* a nation's copy of a channel, and its lines, oldest first */
const head = (db, u, c = ID) => get(db, `caForces/${u}/chn/${c}`);
const raw = (db, u, c = ID) => [...db.store].filter(([p, d]) => p.startsWith(`caForces/${u}/chl/`) && d.c === c).map(([p, d]) => ({ id: p.split('/').pop(), ...d }));
const lines = (db, u, c = ID) => raw(db, u, c).sort((a, b) => a.at - b.at).map(({ id, c: _c, v, t, at, exp, reg, ...l }) => l);
const kinds = (db, u, c = ID) => lines(db, u, c).map(l => l.k);
const none = (db, ...us) => us.forEach(u => assert.deepEqual([...db.store.keys()].filter(p => p.startsWith(`caForces/${u}/ch`)), [], u));

const cfg = CONF;
const send = async (db, { uid = 'nA', d = 'nB', id = ID, m = ASK, now = NOW } = {}) => { await db.runTransaction(tx => K.casusSend(tx, db, { uid, reg: REG, parts: OFF, cfg, q: C.casInput({ id, d, r: 'border', m }), now, dueAdd: R.dueAdd })); await db.runTransaction(tx => K.casusSeen(tx, db, { uid: d, reg: REG, parts: OFF, id, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })); clean(); };
/* a save, as functions/civic.js settleSave runs it */
const save = (db, uid, f, now) => { caForget(); return db.runTransaction(async tx => {
  const before = rec(db, uid), n = rec(db, uid); f(n);
  const ids = Object.keys(n.wars || {}).filter(d => !d.startsWith('npc-') && JSON.stringify(n.wars[d]) !== JSON.stringify((before.wars || {})[d]));
  const X = await K.casusWars(tx, db, { uid, reg: REG, before, n, ids, now, vals: VALS, parts: OFF, lv: LV }), w = await B.warSaves(tx, db, { uid, reg: REG, before, n, cas: X.begun, now, vals: VALS, parts: OFF, lv: LV });
  if (X.list.length) K.casusWarNote(tx, db, uid, { reg: REG, parts: OFF, ...X, now });
  if (w) B.warSavesNote(tx, db, w);
  tx.set(db.doc('nations/' + uid), { j: JSON.stringify(n) }, { merge: true });
}).then(clean); };
const declare = (db, uid, d, now, more = {}) => save(db, uid, n => { n.wars = { ...(n.wars || {}), [d]: { t: now, g: 'c', ...more } }; }, now);
const peace = async (db, a, b, now) => { for (const [x, y] of [[a, b], [b, a]]) await save(db, x, n => { n.peace = { ...(n.peace || {}), [y]: now }; }, now); await run(db, now); };
const run = async (db, now, { roll = 0, conf = CONF } = {}) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, lv: LV, dice: () => roll, key: KEY }); for (const e of r.ev) if (e.why && e.why.length > 24) throw new Error(e.k + ': ' + e.why); clean(); return r; };
const depart = (db, { u = 'nA', d = 'd1', foe = 'nB', h = OUT, g = OUTG, now } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: u, reg: REG, parts: OFF, cfg, now, q: MS.marchInput({ rv: get(db, 'caForces/' + u).rv, d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
const cease = (db, uid, a, now, more = {}) => db.runTransaction(tx => A.ceaseAct(tx, db, { uid, reg: REG, parts: OFF, vals: VALS, q: E.ceaseInput({ d: uid === 'nA' ? 'nB' : 'nA', a, ...more }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })).then(r => (clean(), r));
const answer = (db, a, { uid, m, now = NOW + MIN } = {}) => db.runTransaction(tx => S.casusAnswer(tx, db, { uid: uid || (a === 'take' ? 'nA' : 'nB'), reg: REG, parts: OFF, q: C.casAnswerInput({ id: ID, a, m }), cv: 7, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })).then(r => (clean(), r));
/* a war between A and B that A's casus belli led to, begun as soon as it might */
async function atWar(o) { const db = world(o); await send(db); await declare(db, 'nA', 'nB', AT); return db; }

/* ── what a line may hold, and who hears it ── */
const ALL = { by: 'nA', who: 'nC', nd: true, al: 'Corvin', b: 'ba1', h: 5, as: 'a', w: true, fs: true, nm: 'Fort A', how: 'fell', m: 'ma1', n: 2, x: NOW, s: 'a', o: true, g: 3, q: 0 };
/* what only the server and one side know, by every name a march, an army or a battle keeps it under */
const SECRET = { div: 'd1', d: 'd1', units: [{ m: TANK, mk: 7 }], c: 4, cx: 9, end: NOW + 5, hm: 1, rd: { gr: 5 }, p: 0.7, lost: { [TANK]: 3 }, des: 'Mk 9', cmd: 'General', g: 'ooe', wn: { sn: 1 }, u: 'nA', foe: 'nB', spy: 1, i: 'x', f: 'nA', l: 3, t: 4, t2: 5 };
test('a line holds only the fields its kind lists, whatever the server knew when it wrote it', () => {
  assert.deepEqual(Object.keys(H.CHAN_LINES), ['open', 'no', 'offer', 'ofr', 'broke', 'war', 'battle', 'hex', 'siege', 'lift', 'seen', 'cfo', 'cfr', 'cf', 'cfe', 'pco', 'pcr', 'join', 'left', 'end']);
  for (const [k, { f }] of Object.entries(H.CHAN_LINES)) {
    const src = { ...ALL, ...(k === 'end' ? { w: 'held' } : {}) }, l = H.chanLine(k, src);
    assert.deepEqual(Object.keys(l), ['k', ...Object.keys(f)], k + ': its own fields and no other');
    assert.deepEqual(H.chanLine(k, { ...SECRET, ...src }), l, k + ': nothing else changes it');
    assert.deepEqual(H.chanLine(k, SECRET), { k }, k + ': and nothing else gets in');
    /* a field that is not what it should be is left out, never passed on */
    for (const bad of [{ units: 1 }, [TANK], 'a b!<x>', -1, 1.5, NaN, null, () => 1]) { const o = H.chanLine(k, Object.fromEntries(Object.keys(f).map(x => [x, bad]))); assert.deepEqual(Object.values(o).filter(v => typeof v === 'object' || typeof v === 'function' || Number.isNaN(v)), [], k); }
  }
  /* the only words in a channel are names the game keeps; no kind holds a text of a player's */
  assert.deepEqual([...new Set(Object.values(H.CHAN_LINES).flatMap(x => Object.entries(x.f)).filter(([, t]) => t === 'name').map(([f]) => f))], ['al', 'nm']);
  assert.throws(() => H.chanLine('say', { x: 'hello' }), /no such line/); assert.throws(() => H.chanLine('toString', {}), /no such line/);
});
test('who hears a line: the two, all who are in the war, or one alone; never a computer nation, nor who has left', () => {
  const c = { c: ID, a: 'nA', d: 'nB', jn: { nC: { nm: 'C', s: 'a', t: 1 }, nD: { nm: 'D', s: 'd', t: 1, x: 2 }, 'npc-y': { nm: 'Y', s: 'a', t: 1 } } }, to = (k, src) => H.chanTell(c, k, src).map(x => x.u);
  for (const [k, l] of Object.entries(H.CHAN_LINES)) if (l.to !== 'own') assert.deepEqual(to(k, ALL), l.to === 'all' ? ['nA', 'nB', 'nC'] : ['nA', 'nB'], k);
  assert.deepEqual(Object.entries(H.CHAN_LINES).filter(([, l]) => l.to === 'all').map(([k]) => k), ['war', 'hex', 'cf', 'cfe', 'join', 'left', 'end'], 'an ally hears only what the region’s map and its wars show everyone');
  assert.deepEqual(Object.entries(H.CHAN_LINES).filter(([, l]) => l.to === 'own').map(([k]) => k), ['battle', 'seen']);
  assert.deepEqual(H.chanTell(c, 'battle', { nA: { h: 5, as: 'a', w: true }, nB: { h: 5, as: 'd', w: false }, nC: { h: 5 }, nZ: { h: 5 } }), [{ u: 'nA', l: { k: 'battle', h: 5, as: 'a', w: true } }, { u: 'nB', l: { k: 'battle', h: 5, as: 'd', w: false } }]);
  assert.deepEqual(H.chanTell(c, 'seen', { nB: { m: 'ma1', h: 5, by: 'nA' } }), [{ u: 'nB', l: { k: 'seen', m: 'ma1', h: 5, by: 'nA' } }]); assert.deepEqual(H.chanTell(c, 'seen', null), []);
  assert.deepEqual(H.chanHears({ ...c, d: 'npc-x' }, 'two'), ['nA']); assert.deepEqual(H.chanHears({ ...c, jn: { ...c.jn, nA: { nm: 'A', s: 'd', t: 1 } } }, 'all'), ['nA', 'nB', 'nC'], 'nobody twice');
});
test('the ends of a channel are those of a war, and of a casus belli that led to none; every end of a siege has room', () => {
  for (const k of Object.keys(W.WAR_ENDS)) assert.ok(H.CHAN_ENDS.includes(k), k);
  assert.deepEqual(H.CHAN_ENDS.filter(k => !(k in W.WAR_ENDS)), ['gave', 'lapse', 'void']);
  for (const k of [...H.CHAN_ENDS]) assert.equal(H.chanLine('end', { w: k }).w, k); for (const how of SIEGE_ENDS) assert.equal(H.chanLine('lift', { how }).how, how);
  assert.equal(H.CHAN_DAYS, REPORT_DAYS, 'a line is kept as long as the battle it opens');
});

/* ── it opens ── */
test('a casus belli opens it: each of the two has its own copy, with its own side and the first possible attack', async () => {
  const db = world(); await db.runTransaction(tx => K.casusSend(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg, q: C.casInput({ id: ID, d: 'nB', r: 'border', m: ASK }), now: NOW, dueAdd: R.dueAdd })); clean();
  const c = get(db, 'caCasus/' + ID), h = s => ({ v: 1, t: NOW, reg: REG, c: ID, a: 'nA', an: 'Ardent', d: 'nB', dn: 'Brask', s, at: NOW, w: c.w, ...(c.aw ? { aw: true } : {}), st: 'cas' });
  assert.deepEqual([head(db, 'nA'), head(db, 'nB')], [h('a'), h('d')]);
  assert.deepEqual([lines(db, 'nA'), lines(db, 'nB')], [[{ k: 'open', by: 'nA' }], [{ k: 'open', by: 'nA' }]]); none(db, 'nC', 'nD');
  assert.deepEqual([...db.store.keys()].filter(p => /chn|chl/.test(p) && !p.startsWith('caForces/')), [], 'in the private collections alone');
  const [l] = raw(db, 'nA'); assert.deepEqual([l.c, l.at, l.t, l.reg, ms(l.exp)], [ID, NOW, NOW, REG, NOW + 90 * DAY]);
});
test('an attack without a casus belli opens it at war, with its declaration', async () => {
  const db = world(); await declare(db, 'nA', 'nB', NOW, { g: 'b', nd: 1 }); const c = [...db.store].find(([p]) => p.startsWith('caCasus/')), id = c[0].slice(8), t = C.casNdTimes(VALS, NOW, fr);
  for (const [u, s] of [['nA', 'a'], ['nB', 'd']]) { const h = head(db, u, id); assert.deepEqual([h.s, h.st, h.nd, h.w, h.wt], [s, 'war', true, t.w, NOW]); assert.deepEqual(lines(db, u, id), [{ k: 'open', by: 'nA', nd: true }], 'one line for both: the war is its declaration'); }
});
test('the war begins, by either of the two, and it ends: read only from then on, for 90 days', async () => {
  const db = await atWar(); assert.deepEqual([head(db, 'nA').st, head(db, 'nB').st, head(db, 'nB').wt, head(db, 'nB').s], ['war', 'war', AT, 'd']); assert.deepEqual(lines(db, 'nB'), [{ k: 'open', by: 'nA' }, { k: 'war', by: 'nA' }]);
  const t = AT + HOUR; await peace(db, 'nA', 'nB', t); assert.equal(war(db).pc.w, 'terms');
  for (const u of ['nA', 'nB']) { const h = head(db, u); assert.deepEqual([h.st, h.ed, ms(h.exp)], ['end', { t, w: 'terms' }, t + 90 * DAY]); assert.deepEqual(lines(db, u).at(-1), { k: 'end', w: 'terms' }); }
  /* nothing more comes */
  const n = raw(db, 'nA').length; await run(db, war(db).tu + 1); assert.equal(raw(db, 'nA').length, n);
  const d = world(); await send(d); await declare(d, 'nB', 'nA', AT); assert.deepEqual(lines(d, 'nA').at(-1), { k: 'war', by: 'nB' }, 'begun by the side it was sent to');
  /* by its own clock, however late the run */
  const w = await atWar(), x = war(w).x; await run(w, x + 5 * HOUR); assert.deepEqual([head(w, 'nA').ed, raw(w, 'nA').at(-1).at], [{ t: x, w: 'idle' }, x]);
});
test('a casus belli that leads to no war closes it: run out, or settled; settled and not kept, it opens again', async () => {
  const db = world(); await send(db); const c = get(db, 'caCasus/' + ID); await run(db, c.x + HOUR); assert.deepEqual([head(db, 'nB').st, head(db, 'nB').ed], ['end', { t: get(db, 'caCasus/' + ID).due ? head(db, 'nB').ed.t : c.x, w: 'lapse' }]); assert.ok(head(db, 'nB').ed.t >= c.x && head(db, 'nB').ed.t <= c.x + HOUR); assert.deepEqual(lines(db, 'nA').at(-1), { k: 'end', w: 'lapse' });
  const g = world(); await send(g, { m: SORRY }); await answer(g, 'give'); assert.deepEqual([head(g, 'nA').ed, lines(g, 'nA').at(-1)], [{ t: NOW + MIN, w: 'gave' }, { k: 'end', w: 'gave' }]);
  const o = world(); await send(o); await answer(o, 'offer', { m: SORRY }); assert.deepEqual([head(o, 'nA').st, lines(o, 'nA').at(-1)], ['cas', { k: 'offer', by: 'nB' }]); await answer(o, 'take', { now: NOW + 2 * MIN }); assert.deepEqual(lines(o, 'nB').at(-1), { k: 'end', w: 'gave', o: true });
  /* the land is not handed over: by its deal, or by the clock */
  for (const how of ['deal', 'late']) {
    const b = world(); await send(b); await answer(b, 'give'); assert.equal(head(b, 'nA').st, 'end');
    const t = how === 'deal' ? NOW + 5 * MIN : get(b, 'caDue/' + get(b, 'caCasus/' + ID).due).at; caForget();
    if (how === 'deal') { const f = await b.runTransaction(async tx => { const w = await S.dealBroken(tx, b, GIVE, get(b, 'land/' + GIVE), t, VALS); w(); return true; }); assert.ok(f); clean(); } else await run(b, t);
    assert.equal(get(b, 'caCasus/' + ID).st, 'on', how); for (const u of ['nA', 'nB']) { const h = head(b, u); assert.deepEqual([h.st, h.ed, h.exp], ['cas', null, null], how); assert.deepEqual(lines(b, u).at(-1), { k: 'broke', by: 'nB' }, how); }
  }
  /* accepted in the war */
  const w = await atWar(); await answer(w, 'give', { now: AT + HOUR }); assert.deepEqual([war(w).pc.w, head(w, 'nB').ed.w, lines(w, 'nB').at(-1)], ['give', 'give', { k: 'end', w: 'give' }]);
});

/* ── battles, hexes and marches ── */
test('a battle is a line for each of the two, with its own report behind it, and the hex when its land passes', async () => {
  const db = await atWar(), r = await depart(db, { now: AT + MIN }), end = mar(db, r.id).end; await run(db, end);
  const la = lines(db, 'nA').slice(2), lb = lines(db, 'nB').slice(2).filter(l => l.k !== 'seen'), id = la[0].b;
  assert.deepEqual(la, [{ k: 'battle', b: id, h: HEX, as: 'a', w: true }, { k: 'hex', h: HEX, by: 'nA' }]); assert.deepEqual(lb, [{ k: 'battle', b: id, h: HEX, as: 'd', w: false }, { k: 'hex', h: HEX, by: 'nA' }]);
  for (const u of ['nA', 'nB']) assert.ok(get(db, `caForces/${u}/rep/${id}`), 'its report is there'); assert.equal(raw(db, 'nA').at(-1).at, end); none(db, 'nC', 'nD');
  /* lost: no land passes */
  const lost = await atWar({ divs: { d1: division(1, [slot(TANK, 1)]) }, bDivs: { d1: division(1, [slot(RIFLE, 800)]) } }), r2 = await depart(lost, { now: AT + MIN }); await run(lost, mar(lost, r2.id).end, { roll: 0.999 }); assert.deepEqual(lines(lost, 'nA').slice(2).map(l => [l.k, l.w]), [['battle', false]]);
});
test('a march is a line only once it is seen, only for the nation it is coming to, with what the warning tells', async () => {
  const db = await atWar(), own = () => J(Object.fromEntries([...db.store].filter(([p]) => p.startsWith('caForces/nA')))), r = await depart(db, { now: AT + MIN }), m = mar(db, r.id), look = MC.marchWhen(m, 0.9), before = own();
  assert.deepEqual(kinds(db, 'nA'), ['open', 'war'], 'no line of its own march for the attacker'); await run(db, look - 1); assert.deepEqual(kinds(db, 'nB'), ['open', 'war'], 'nor for the defender before its patrols see it');
  await run(db, look); assert.deepEqual(lines(db, 'nB').at(-1), { k: 'seen', m: r.id, h: HEX, by: 'nA' }); assert.equal(raw(db, 'nB').at(-1).at, look);
  assert.deepEqual(own(), before, 'and nothing at all in the attacker’s documents says that it was seen'); none(db, 'nC', 'nD');
  /* nobody looks: never a line, right up to the battle */
  const off = { v: 9, vals: { ...VALS, 'warn.left': [0] } }, no = await atWar(); const r2 = await depart(no, { now: AT + MIN }); await run(no, mar(no, r2.id).end, { conf: off }); assert.ok(!kinds(no, 'nB').includes('seen')); assert.ok(kinds(no, 'nB').includes('battle'));
  /* a move of its own says nothing to either */
  const mv = await atWar(); await depart(mv, { h: L.slice(0, 5), g: 'ooooo', now: AT + MIN }); await run(mv, AT + 5 * DAY / 4); assert.deepEqual([kinds(mv, 'nA'), kinds(mv, 'nB')], [['open', 'war'], ['open', 'war']]);
});
test('what only one side knows never changes the other side’s copy', async () => {
  /* the same war fought by two armies of A that differ in everything B cannot know: how much came, how strong and ready it was, what else stands at home */
  const go = async divs => { const db = await atWar({ divs }), r = await depart(db, { now: AT + MIN }); await run(db, MC.marchWhen(mar(db, r.id), 0.9)); await run(db, mar(db, r.id).end); return { db, r, end: mar(db, r.id).end, at: AT + MIN }; };
  const x = await go({ d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]) }), y = await go({ d1: division(1, [slot(TANK, 100)], { nm: 'Night Guard' }) });
  /* the ids of a march and of a battle are the server's own, and a line's place in time is the march's: both sides' maps show it */
  const copy = ({ db }) => { const ids = [...new Set(lines(db, 'nB').flatMap(l => [l.b, l.m]).filter(Boolean))]; return JSON.parse(ids.reduce((s, id, i) => s.replaceAll(id, 'id' + i), JSON.stringify([lines(db, 'nB'), Object.keys(head(db, 'nB'))]))); };
  assert.deepEqual(copy(x), copy(y)); assert.deepEqual(copy(x)[0].map(l => l.k), ['open', 'war', 'seen', 'battle', 'hex']);
  const words = JSON.stringify([...x.db.store, ...y.db.store].filter(([p]) => /\/ch[nl]\//.test(p))); for (const w of [TANK, RIFLE, 'Night Guard', 'units', 'lost', 'readiness', '"p"', 'div']) assert.ok(!words.includes(w), w);
});
test('today’s attack has a line too, with no report to open; a nation that falls closes the channel', async () => {
  const db = await atWar(), at = AT + HOUR, go = more => db.runTransaction(async tx => { const x = await D.warRead(tx, db, REG, 'nA', 'nB', OFF); CH.chanFought(tx, db, x, { u: 'nB', foe: 'nA', c: 7, win: true, took: true, reg: REG, parts: OFF, now: at, ...more }); });
  await go(); clean(); assert.deepEqual(lines(db, 'nB').slice(2), [{ k: 'battle', h: 7, as: 'a', w: true }, { k: 'hex', h: 7, by: 'nB' }]); assert.deepEqual(lines(db, 'nA').slice(2), [{ k: 'battle', h: 7, as: 'd', w: false }, { k: 'hex', h: 7, by: 'nB' }]);
  await go({ win: false, took: false, gone: true }); clean(); assert.deepEqual([lines(db, 'nA').at(-1), head(db, 'nA').st, head(db, 'nA').ed.w], [{ k: 'end', w: 'void' }, 'end', 'void']);
  const idx = read('functions/index.js'); assert.match(idx, /chanFought\(tx, db, cw, \{ u: uid, foe: d, c, win, took, gone: out\.fell && !out\.doc\.ni,/);
  /* the nation is gone from the records: the war's own event says so */
  const v = await atWar(); put(v, 'nB', n => { n.founded = AT + MIN; }); await run(v, war(v).x); assert.deepEqual([war(v).st, head(v, 'nA').ed.w], ['void', 'void']);
});

/* ── sieges and ceasefires ── */
test('a siege is laid and ends for the two of them alone: lifted, left, or the base falls', async () => {
  const lay = async () => { const db = await atWar({ base: true }), r = await depart(db, { now: AT + MIN }), end = mar(db, r.id).end; await run(db, end); return { db, id: r.id, end, g: get(db, `caHex/${REG}_${HEX}`).sg }; };
  const x = await lay(); assert.ok(x.g); for (const u of ['nA', 'nB']) assert.deepEqual(lines(x.db, u).filter(l => l.k !== 'seen').slice(2).map(({ b, ...l }) => l), [{ k: 'battle', h: HEX, as: u === 'nA' ? 'a' : 'd', w: true === (u === 'nA') }, { k: 'siege', h: HEX, by: 'nA', nm: 'Fort Brask' }], 'the land has not passed: no line of a hex'); none(x.db, 'nC', 'nD');
  await run(x.db, x.g.end); const after = lines(x.db, 'nB').slice(-3); assert.deepEqual(after.map(l => l.k).sort(), ['battle', 'hex', 'lift']); assert.deepEqual(after.find(l => l.k === 'lift'), { k: 'lift', h: HEX, by: 'nA', nm: 'Fort Brask', how: 'fell' }); assert.equal(after.find(l => l.k === 'battle').fs, true, 'the final storm');
  /* called home */
  const y = await lay(); await y.db.runTransaction(tx => MS.marchRecall(tx, y.db, { uid: 'nA', reg: REG, parts: OFF, m: y.id, now: y.end + MIN })); clean(); for (const u of ['nA', 'nB']) assert.deepEqual(lines(y.db, u).at(-1), { k: 'lift', h: HEX, by: 'nA', nm: 'Fort Brask', how: 'left' });
  /* peace: the siege ends as the storm would come */
  const z = await lay(); await peace(z.db, 'nA', 'nB', z.end + MIN); await run(z.db, z.g.end); assert.equal(get(z.db, `caHex/${REG}_${HEX}`)?.sg ?? null, null); assert.equal(kinds(z.db, 'nA').at(-1), 'end', 'the peace is the last word');
});
test('a ceasefire: offered, refused, begun and ended early; an offer taken back is not told', async () => {
  const db = await atWar(); let t = AT + HOUR; const last = u => lines(db, u).at(-1), n = () => raw(db, 'nB').length;
  await cease(db, 'nA', 'offer', t, { n: 2 }); assert.deepEqual([last('nA'), last('nB')], [{ k: 'cfo', by: 'nA', n: 2 }, { k: 'cfo', by: 'nA', n: 2 }]); const was = n(); await cease(db, 'nA', 'off', t + MIN, { t }); assert.equal(n(), was);
  t += fr(DAY); await cease(db, 'nA', 'offer', t, { n: 1 }); await cease(db, 'nB', 'off', t + MIN, { t }); assert.deepEqual(last('nA'), { k: 'cfr', by: 'nB' });
  t += fr(2 * DAY); await cease(db, 'nB', 'offer', t, { n: 3 }); const r = await cease(db, 'nA', 'take', t + MIN, { t }); assert.deepEqual(last('nB'), { k: 'cf', x: r.war.cf.x }); await run(db, t + MIN); const e = await cease(db, 'nB', 'end', t + HOUR); assert.deepEqual(last('nA'), { k: 'cfe', by: 'nB', x: e.war.cf.x }); none(db, 'nC');
});

/* ── who joins ── */
test('a nation of the defence pact of one side joins as its own war with the same enemy begins, and hears what is public', async () => {
  const db = await atWar({ pact: { nA: 'alX', nC: 'alX', nD: 'alY' } }), t = AT + HOUR; assert.equal(head(db, 'nC'), undefined);
  await send(db, { uid: 'nC', id: ID2, m: SORRY, now: t }); const t2 = get(db, 'caCasus/' + ID2).w; assert.equal(head(db, 'nC'), undefined, 'a casus belli is not yet a war'); await declare(db, 'nC', 'nB', t2);
  const j = { nC: { nm: 'Corvin', s: 'a', t: t2 } }; assert.deepEqual([head(db, 'nA').j, head(db, 'nB').j, head(db, 'nC').j], [j, j, j]); assert.deepEqual([head(db, 'nC').s, head(db, 'nC').st, head(db, 'nC').at, head(db, 'nC').wt], ['a', 'war', t2, AT]);
  assert.deepEqual(lines(db, 'nC'), [{ k: 'join', who: 'nC', nm: 'Corvin', s: 'a' }], 'nothing of before it joined'); assert.deepEqual(lines(db, 'nB').at(-1), lines(db, 'nC')[0]); none(db, 'nD');
  assert.deepEqual([J(war(db).jn), J(war(db, 'nB~nC').ji)], [j, { [ID]: { p: 'nA~nB', u: 'nC' } }]); assert.equal(head(db, 'nA', ID2), undefined, 'A is not in C’s own war of its own'); assert.deepEqual(kinds(db, 'nB', ID2), ['open', 'war']);
  /* a battle, a siege or a march seen is the two's; land that passed is on every map */
  const r = await depart(db, { now: t2 + MIN }); await run(db, mar(db, r.id).end); assert.deepEqual(lines(db, 'nC').slice(1), [{ k: 'hex', h: HEX, by: 'nA' }]); assert.ok(kinds(db, 'nA').includes('battle'));
  /* its own war is over: its copy stands as it was, and is read only */
  const t3 = mar(db, r.id).end + HOUR; await peace(db, 'nC', 'nB', t3); const left = { k: 'left', who: 'nC', nm: 'Corvin' };
  assert.deepEqual([lines(db, 'nA').at(-1), lines(db, 'nB').at(-1), lines(db, 'nC').at(-1)], [left, left, left]); assert.deepEqual([head(db, 'nC').lf, ms(head(db, 'nC').exp), head(db, 'nC').st, head(db, 'nA').lf, head(db, 'nA').j.nC.x, war(db).jn.nC.x], [t3, t3 + 90 * DAY, 'war', undefined, t3, t3]);
  const n = raw(db, 'nC').length; await peace(db, 'nA', 'nB', t3 + HOUR); assert.equal(raw(db, 'nC').length, n, 'and hears no more'); assert.deepEqual([head(db, 'nA').st, head(db, 'nC').st], ['end', 'war']);
});
test('on the side that is attacked too; and a nation of another pact, or of none, does not join', async () => {
  const db = await atWar({ pact: { nB: 'alX', nC: 'alX' } }); await send(db, { uid: 'nC', d: 'nA', id: ID2, m: SORRY, now: AT + HOUR }); const t2 = get(db, 'caCasus/' + ID2).w; await declare(db, 'nC', 'nA', t2);
  assert.equal(head(db, 'nC').s, 'd'); assert.deepEqual(head(db, 'nB').j, head(db, 'nC').j); assert.equal(head(db, 'nB', ID2), undefined, 'B has its own channel with A already');
  /* the attacked one accepts C's demands: C leaves */
  await db.runTransaction(tx => S.casusAnswer(tx, db, { uid: 'nA', reg: REG, parts: OFF, q: C.casAnswerInput({ id: ID2, a: 'give' }), cv: 7, now: t2 + HOUR, dueAdd: R.dueAdd, dueDrop: R.dueDrop })); clean(); assert.deepEqual([lines(db, 'nB').at(-1).k, head(db, 'nC').lf], ['left', t2 + HOUR]);
  for (const pact of [{}, { nA: 'alX' }, { nC: 'alX' }, { nA: 'alX', nC: 'alY' }]) { const o = await atWar({ pact }); await send(o, { uid: 'nC', id: ID2, m: SORRY, now: AT + HOUR }); await declare(o, 'nC', 'nB', get(o, 'caCasus/' + ID2).w); assert.equal(head(o, 'nC'), undefined, JSON.stringify(pact)); assert.equal(war(o).jn, undefined); }
  /* the join follows the two that are in it: the nation already at war is found from either side of the new war */
  const V = { p: 'nA~nB', a: 'nA', an: 'A', d: 'nB', dn: 'B', c: ID, st: 'war' }, joins = (w, wars, pact) => H.chanJoins(w, wars, pact).map(x => [x.V.c, x.who, x.s]);
  assert.deepEqual(joins({ a: 'nB', an: 'B', d: 'nC', dn: 'C' }, { nB: [V] }, { nA: 'x', nC: 'x' }), [[ID, 'nC', 'a']]); assert.deepEqual(joins({ a: 'nB', an: 'B', d: 'npc-y', dn: 'Y' }, { nB: [V] }, { nA: 'x', 'npc-y': 'x' }), [], 'a computer nation joins nothing'); assert.deepEqual(joins({ a: 'nC', an: 'C', d: 'nB', dn: 'B' }, { nB: [{ ...V, st: 'peace' }] }, { nA: 'x', nC: 'x' }), []);
});
test('a war that touches no pact reads the two seats and no more', async () => {
  const db = world(); let q = 0; const { runTransaction } = db; db.runTransaction = f => runTransaction.call(db, tx => f({ ...tx, get: x => { if (x._run && /caWars/.test(String(new Error().stack)) === false && x.path === undefined) q++; return tx.get(x); } }));
  const out = await db.runTransaction(tx => CH.chanJoining(tx, db, { reg: REG, begin: [{ c: { u: 'nA', un: 'A', d: 'nB', dn: 'B' } }] })); assert.deepEqual([out, q], [[[]], 0]);
});

/* ── computer nations, the gate, and nobody writes ── */
test('a computer nation has no copy; the player it threatens has', async () => {
  const from = async o => { const db = world(), r = await db.runTransaction(tx => K.casusFromNpc(tx, db, { x: { id: 'npc-x', name: 'Abacus' }, uid: 'nB', name: 'Brask', reg: REG, parts: OFF, cfg, now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop, ...o })); clean(); assert.deepEqual([...db.store.keys()].filter(p => p.startsWith('caForces/npc')), []); return { db, id: r.id }; };
  const a = await from({}); assert.deepEqual([head(a.db, 'nB', a.id).st, head(a.db, 'nB', a.id).an, lines(a.db, 'nB', a.id)], ['cas', 'Abacus', [{ k: 'open', by: 'npc-x' }]]);
  const b = await from({ war: true }); assert.deepEqual([head(b.db, 'nB', b.id).st, kinds(b.db, 'nB', b.id).sort()], ['war', ['open', 'war']]);
  const c = await from({ bare: true }); assert.deepEqual([head(c.db, 'nB', c.id).st, head(c.db, 'nB', c.id).nd, kinds(c.db, 'nB', c.id)], ['war', true, ['open']]);
  /* its war begins in the player's own save */
  await save(a.db, 'nB', n => { n.wars = { 'npc-x': { t: get(a.db, 'caCasus/' + a.id).w, g: 'c', by: 1 } }; }, get(a.db, 'caCasus/' + a.id).w); assert.deepEqual(lines(a.db, 'nB', a.id).at(-1), { k: 'war', by: 'npc-x' });
});
test('dark: nothing is written in a real region while ca1 is off, and what goes wrong stops no battle', async () => {
  const db = world(), c = { id: ID, u: 'nA', un: 'Ardent', d: 'nB', dn: 'Brask', at: NOW, w: NOW + 5 }, V = { c: ID, p: 'nA~nB', a: 'nA', an: 'A', d: 'nB', dn: 'B', st: 'war', at: NOW, ji: {} }, o = { reg: REAL, parts: OFF, at: NOW, now: NOW };
  const all = async o2 => db.runTransaction(async tx => { CH.chanOpen(tx, db, c, o2); CH.chanWar(tx, db, c, { by: 'nA', ...o2 }); CH.chanSay(tx, db, V, 'cfr', { by: 'nA' }, o2); CH.chanEnd(tx, db, V, { how: 'terms', ...o2 }); CH.chanBack(tx, db, c, o2); CH.chanFought(tx, db, V, { u: 'nA', foe: 'nB', c: 1, win: true, took: true, ...o2 }); });
  const was = db.store.size; await all(o); assert.equal(db.store.size, was); assert.ok(warned.length >= 6 && warned.every(x => /ca_off|Citadel|not open/i.test(x)), warned[0]); warned.length = 0;
  await all({ ...o, reg: REG }); clean(); assert.ok(db.store.size > was); const on = world(); await on.runTransaction(async tx => CH.chanOpen(tx, on, c, { ...o, parts: caPartsOf({ parts: { ca1: true } }) })); clean(); assert.equal(head(on, 'nB').reg, REAL);
});
test('nobody writes in a channel: the one op about it only mutes a nation’s own copy (#848), and the rules let no client write', () => {
  const ops = [...Object.values(CA_OPS).flat(), ...Object.values(CA_GROUPS).flatMap(g => g.ops || [])]; assert.ok(ops.length > 20); assert.deepEqual([...new Set(ops.filter(o => /chan|chat|msg|say/i.test(o)))], ['caChanMute']);
  const mute = read('functions/ca-chan-mute.js'); assert.equal(mute.split('tx.set(').length - 1, 1); assert.match(mute, /tx\.set\(ref, \{ mu: d\.on, v: 1, t: now, reg \}, \{ merge: true \}\)/, 'and it writes nothing but that'); assert.doesNotMatch(mute, /chanTell|chanLine|LINE_KIND/);
  /* who may write one at all: the parts of the server that make the thing the line is about, and only through ca-chan.js */
  const files = readdirSync(new URL('../functions/', import.meta.url)).filter(f => f.endsWith('.js')), uses = files.filter(f => /from '\.\/ca-chan\.js'/.test(read('functions/' + f))).sort();
  assert.deepEqual(uses, ['ca-casus-due.js', 'ca-casus-settle.js', 'ca-casus.js', 'ca-cease.js', 'ca-march-due.js', 'ca-pact-war.js', 'ca-peace.js', 'ca-quit-leave.js', 'ca-siege-hold.js', 'ca-undeclared.js', 'ca-war-due.js', 'ca-war.js', 'ca-warn-due.js', 'index.js']);
  assert.deepEqual(files.filter(f => !['ca-chan.js', 'ca-chan-core.js', 'ca-chan-mute.js', 'ca-forces.js'].includes(f) && /CHAN_KIND|LINE_KIND|'chn'|'chl'|\/ch[nl]\//.test(read('functions/' + f))), []);
  assert.ok(/match \/caForces\/\{uid\} \{\s*allow read: if isSelf\(uid\);\s*allow write: if false;\s*match \/\{kind\}\/\{id\} \{\s*allow read: if isSelf\(uid\);\s*allow write: if false;/.test(read('firestore.rules')), 'read by the nation alone, written by the server alone'); assert.deepEqual([FORCE_KINDS.chn, FORCE_KINDS.chl], ['war channels', 'lines of its war channels']);
});
test('lines and closed channels are deleted by Firestore, and a channel is read by one index', () => {
  const x = JSON.parse(read('firestore.indexes.json')), ttl = g => x.fieldOverrides.find(o => o.collectionGroup === g);
  for (const g of ['chn', 'chl']) assert.deepEqual(ttl(g), { collectionGroup: g, fieldPath: 'exp', ttl: true, indexes: [] });
  assert.deepEqual(x.indexes.filter(i => i.collectionGroup === 'chl').map(i => i.fields), [[{ fieldPath: 'c', order: 'ASCENDING' }, { fieldPath: 't', order: 'DESCENDING' }]]);
});
