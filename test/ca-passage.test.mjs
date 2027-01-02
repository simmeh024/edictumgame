// Passage: friendly land, and going around the rest (#925; docs/ca-marches.md › Passage; ideas 679, 681, 682 and 692 in the
// private design document). The rules (functions/ca-march-core.js), the server's half (functions/ca-pass.js) and the page's line
// for the host (game/parts/js/2027-01-13-ca-passage.js):
//   - the passability map: own, held, at war, friendly, granted, closed and nobody's land, a war before a friendship;
//   - routes: through friendly land by its roads; around closed land, and what that costs (passAsk): whose land is in the way,
//     how much sooner the straight way is, and the one nation whose land saves the most;
//   - departure: a host shares an alliance of any type, by seats, and is not at war with the marcher; anyone else is refused;
//   - a march never ends or stops on friendly land, and one that has set out is never stranded there;
//   - the host's line: once the army is there, one for each nation, several divisions in one; none for one that turned back
//     before; later after a pause or slower ground; on to the next host; none for a computer nation;
//   - the page: a quiet notice, a line under the map, and nothing where Citadel Ares 1 is off.
// The planner's half is in test/ca-send.test.mjs; in a real page, test/ca-passage-e2e.mjs. Run with: node --test test/ca-passage.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as K from '../functions/ca-march-core.js';
import * as MS from '../functions/ca-march.js';
import * as P from '../functions/ca-pass.js';
import * as PA from '../functions/ca-pause.js';
import { pauseNew } from '../functions/ca-pause-core.js';
import * as R from '../functions/ca-resolver.js';
import { caPartsOf, caLvOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), LV = caLvOf(null), REG = 'forbidden', MIN = 60000, T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000;
const CONF = { v: 7, vals: { ...Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def])), ...STAND_IN } };
const CFG = K.marchCfg(() => undefined), reach = ms => regionMs(REG, ms), tank = { m: 'landship', u: { 1: 3 } };
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });

/* ── the rules ── */
test('the passability map: what each hex is to a nation’s armies, and a war comes before a friendship', () => {
  const owner = { 1: 'me', 2: 'foe', 3: 'ally', 4: 'zatra', 5: 'host', 6: 'foe', 7: 'both', 8: 'hold' }, asked = [];
  const war = new Set(['foe', 'both', 'hold']), kin = K.passMap({ me: 'me', ownerOf: c => owner[c] || '', held: new Set([6, 1]), of: id => { asked.push(id); return K.passOf({ war: war.has(id), open: id !== 'hold', friend: id === 'ally' || id === 'both', grant: id === 'host' }); } });
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(kin), ['own', 'war', 'friend', 'shut', 'grant', 'held', 'war', 'shut', 'free']);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(c => K.PASS_KINDS[kin(c)]), ['o', 'e', 'f', '', 'f', 'h', 'e', '', '']);
  kin(2); kin(4); assert.deepEqual([...asked].sort(), ['ally', 'both', 'foe', 'hold', 'host', 'zatra'], 'asked once a nation, and never for its own hexes or those it holds');
  assert.equal(K.passOf({}), 'shut'); assert.equal(K.passOf({ friend: true }), 'friend'); assert.equal(K.passOf({ war: true, open: false, friend: true }), 'shut', 'in a ceasefire its land is closed, friend or not');
  for (const k of Object.values(K.PASS_KINDS)) assert.ok(k === '' || K.MARCH_PASS.includes(k));
});

test('the route’s letters: every friendly hex names its nation; none ends there, and no nation is friend and enemy at once', () => {
  const h = [0, 1, 2, 3, 4], ok = (g, e, f) => K.marchRules({ h, g, e, f, uid: 'me' });
  assert.deepEqual(ok('offoe', { 4: 'foe' }, { 1: 'ally', 2: 'ben' }), { k: 'at', to: 4, fo: 'foe', foes: ['foe'], hosts: ['ally', 'ben'] });
  assert.deepEqual(ok('ofsfo', {}, { 1: 'ally', 3: 'ally' }), { k: 'mv', to: 4, fo: '', foes: [], hosts: ['ally'] });
  assert.deepEqual(ok('oooof', {}, { 4: 'ally' }), { why: 'ca_mar_stay' }); assert.match(K.MARCH_WHY.ca_mar_stay, /only passes through friendly land/);
  assert.deepEqual(ok('ooofe', { 4: 'foe' }, { 3: 'ally' }), { why: 'ca_mar_border' }, 'an attack starts from a hex you hold, not from a friend’s');
  for (const f of [undefined, {}, { 1: 'ally' }, { 1: 'ally', 2: 'me' }, { 1: 'ally', 2: '' }, { 1: 'ally', 3: 'ally' }, ['ally'], 'ally']) assert.deepEqual(ok('offoo', {}, f), { why: 'ca_mar_owner' }, JSON.stringify(f));
  assert.deepEqual(ok('ofoeo', { 3: 'ally' }, { 1: 'ally' }), { why: 'ca_mar_owner' }, 'friend and enemy at once');
  const long = Array.from({ length: 16 }, (_, i) => i), g = 'o' + 'fo'.repeat(7) + 'o', by = n => Object.fromEntries(long.filter((_, i) => g[i] === 'f').map((c, i) => [c, 'n' + (i % n)]));
  assert.deepEqual(K.marchRules({ h: long, g, f: by(7), uid: 'me' }), { why: 'ca_mar_foes' }); assert.equal(K.marchRules({ h: long, g, f: by(6), uid: 'me' }).hosts.length, 6);
  assert.deepEqual(K.passRuns([1, 2, 3, 4, 5, 6, 7], 'offfosf', { 2: 'a', 3: 'a', 4: 'b', 7: 'a' }), [{ u: 'a', i: 1, j: 2 }, { u: 'b', i: 3, j: 3 }, { u: 'a', i: 6, j: 6 }]);
});

/* a grid of 9 × 7: its own land at both ends, and between them whatever a map says */
const COLS = 9, ROWS = 7, cell = (r, c) => r * COLS + c, pace = K.marchPace([tank], MS.MARCH_CAT, CFG);
function plan(rows, shut) {
  const at = c => rows[Math.floor(c / COLS)][c % COLS], way = { from: cell(3, 0), to: cell(3, 8), cols: COLS, rows: ROWS, groundOf: c => ('oefhs'.includes(at(c)) ? at(c) : ''), p: pace, cfg: CFG };
  const w = K.marchRoute(way); return { w, ask: K.passAsk(way, w, c => shut[at(c)] || '') };
}
test('around closed land: the shortest way that is open, whose land the straight way crosses, and how much longer it is', () => {
  /* Zatra's wall with a gap at the top; then none; then a friend's land in it */
  const wall = (top, mid) => Array.from({ length: ROWS }, (_, r) => 'oooo' + (r === 0 ? top : mid) + 'oooo');
  const round = plan(wall('o', 'Z'), { Z: 'zatra' }); assert.ok(round.w.h.includes(cell(0, 4)) && !round.w.g.includes('e')); assert.deepEqual(round.ask.over, ['zatra']);
  const straight = plan(wall('o', 'o'), {}).w; assert.ok(round.w.ms > straight.ms); assert.equal(round.ask.more, round.w.ms - round.ask.ms); assert.ok(round.ask.ms <= plan(wall('e', 'e'), {}).w.ms);
  /* and which hexes of it: what passage is asked for (#927) */
  const gap = round.ask.hx.zatra; assert.deepEqual(Object.keys(round.ask.hx), ['zatra']); assert.equal(gap.length, 1); assert.equal(gap[0] % COLS, 4);
  const none = plan(wall('Z', 'Z'), { Z: 'zatra' }); assert.equal(none.w, null); assert.deepEqual([none.ask.over, none.ask.more], [['zatra'], null]);
  const friend = plan(wall('Z', 'f'), { Z: 'zatra' }); assert.equal(friend.w.g.replace(/o/g, ''), 'f'); assert.equal(friend.ask, null, 'nothing is gained by a war'); assert.equal(friend.w.ms, straight.ms, 'at normal speed');
  /* closed land nothing can be done about, and land that is not in the way */
  assert.equal(plan(wall('Z', 'Z'), {}).ask, null); assert.equal(plan(['ooooZoooo', ...wall('o', 'o').slice(1)], { Z: 'zatra' }).ask, null);
  /* two walls: the one nation that saves the most is asked about; both only where neither alone opens a way */
  const two = plan(Array.from({ length: ROWS }, (_, r) => 'ooo' + (r === 0 ? 'o' : r < 2 ? 'Y' : 'Z') + 'oooo' + 'o'), { Z: 'zatra', Y: 'ynys' }); assert.deepEqual(two.ask.over, ['zatra']);
  const both = plan(Array.from({ length: ROWS }, () => 'ooZooYooo'), { Z: 'zatra', Y: 'ynys' }); assert.deepEqual([both.ask.over, both.ask.more], [['zatra', 'ynys'], null], 'in the order the way meets them');
  /* the same answer every time */
  assert.deepEqual(plan(wall('o', 'Z'), { Z: 'zatra' }).ask, round.ask);
});

/* ── the server: A (the marcher), B its enemy, C and D players, and a computer nation ── */
const H = (() => {
  const M = MS.regionMap(REG), N = M.cols * M.rows;
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) { const c = q.shift(); if (dist.get(c) === 9) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); } for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); } }
  }
  throw new Error('no line of land');
})();
const nation = (name, more = {}) => ({ reg: REG, j: JSON.stringify({ name, pop: 20, ...more }) });
const division = n => ({ b: 'b1', n, at: 0, s: [tank], rd: { gr: 1, p: 3, t: 0 } });
const seat = (s, w) => ({ v: 2, reg: REG, t: 1, s, w: w || {}, a: s.def || '' });
function world(more = {}, { a = {}, c = {} } = {}) {
  return fakeDb({
    'nations/nA': nation('Ardent', { wars: { nB: { t: T0, g: 'c' } }, ...a }), 'nations/nB': nation('Brask'), 'nations/nC': nation('Corvin', c), 'nations/nD': nation('Dorn'),
    'caForces/nA': { div: { d1: division(1), d2: division(2) }, rs: {}, rv: 4, reg: REG, v: 1, t: 0 }, 'caForces/nA/bas/b1': { reg: REG, c: H[0], lv: 1, at: 1, nm: 'Fort Ardent' },
    'allyOf/nA': seat({ trade: 'al1', def: 'al2' }), 'allyOf/nC': seat({ trade: 'al1' }), 'allyOf/nD': seat({ def: 'al2' }), ...more,
  });
}
/* through C's land (hexes 2 to 4) and D's (6) to its own hex at the end */
const WAY = { h: H, g: 'oofffofooo', f: { [H[2]]: 'nC', [H[3]]: 'nC', [H[4]]: 'nC', [H[6]]: 'nD' } };
const through = u => ({ h: H, g: 'oofooooooo', f: { [H[2]]: u } });
const depart = (db, q, { now = NOW, d = 'd1', reg = REG } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg, parts: OFF, cfg: CONF, now, q: MS.marchInput({ rv: db.store.get('caForces/nA').rv, d, ...q }) }));
const recall = (db, m, now) => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg: REG, parts: OFF, m, now }));
const run = async (db, now) => { const out = []; for (let i = 0; i < 20; i++) { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: CONF, lv: LV, dice: () => 0, key: KEY }); for (const e of r.ev) assert.ok(!e.why || e.why.length <= 24, e.k + ': ' + e.why); out.push(...r.ev); if (!r.more && !r.ev.length) break; } return out.filter(e => e.k === 'pass'); };
const mar = (db, id) => db.store.get('caForces/nA/mar/' + id), line = (db, u, by = 'nA') => { const l = db.store.get(`caForces/${u}/pas/${by}`); return l && { f: l.f, a: l.a, x: l.x, m: l.m }; };
const dues = db => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && d.k === 'pass').map(([, d]) => [d.u, d.x, d.at, d.d]);

test('who is a friend: a seat in the same alliance, of any type; one a nation waits for is none', () => {
  assert.deepEqual(P.seatsIn(seat({ trade: 'al1', def: 'al2' }, { def: ['al9'] })), ['al1', 'al2']); assert.deepEqual(P.seatsIn({ a: 'al5' }), ['al5'], 'an entry from before');
  for (const d of [null, undefined, {}, { v: 2 }, { v: 2, s: null }, { v: 2, s: { def: '' } }, { a: '' }, []]) assert.deepEqual(P.seatsIn(d), [], JSON.stringify(d));
});

test('departure: through the land of a friend, whatever the type of alliance; anyone else’s is closed, and says whose', async () => {
  const db = world(), r = await depart(db, WAY), m = mar(db, r.id);
  assert.equal(r.k, 'mv'); assert.deepEqual(m.fr, [{ u: 'nC', i: 2, j: 4 }, { u: 'nD', i: 6, j: 6 }]); assert.deepEqual(dues(db), [['nA', r.id, m.at[2], { i: 0 }]], 'one event at a time');
  assert.equal(line(db, 'nC'), undefined, 'nobody is told before it is there');
  for (const ty of ['def', 'trade', 'culture', 'research']) assert.ok(await depart(world({ 'allyOf/nA': seat({ [ty]: 'x' }), 'allyOf/nC': seat({ [ty]: 'x' }) }), through('nC')), ty);
  const shut = (docs, side, why) => assert.rejects(depart(world(docs, side), through('nC')), e => (assert.deepEqual([code(e), e.details.d], ['ca_mar_friend', 'nC'], why), /shares no alliance with you, or the two of you are at war/.test(e.message)), why);
  await shut({ 'allyOf/nC': undefined }, {}, 'no alliance at all'); await shut({ 'allyOf/nC': seat({ trade: 'al7' }) }, {}, 'another alliance');
  await shut({ 'allyOf/nC': seat({}, { trade: ['al1'] }) }, {}, 'it only waits for the seat');
  await shut({}, { a: { wars: { nB: { t: T0, g: 'c' }, nC: { t: T0, g: 'c' } } } }, 'at war with it'); await shut({}, { c: { wars: { nA: { t: T0, g: 'c' } } } }, 'and the other way round');
  await shut({ 'nations/nC': { ...nation('Corvin'), reg: 'meridian' } }, {}, 'in another region');
  /* the second host is asked about too; and the wrong name for a hex is no way in */
  await assert.rejects(depart(world({ 'allyOf/nD': undefined }), WAY), e => code(e) === 'ca_mar_friend' && e.details.d === 'nD');
  for (const f of [['nC'], 'nC', 7]) assert.equal(MS.marchInput({ rv: 4, d: 'd1', ...through('nC'), f }), null);
  /* nothing is stored on a march that meets no friend */
  const own = world(), o = await depart(own, { h: H, g: 'o'.repeat(10) }); assert.ok(!('fr' in mar(own, o.id))); assert.deepEqual(dues(own), []);
  await assert.rejects(depart(world(), WAY, { reg: 'meridian' }), e => code(e) === 'ca_off', 'real regions as ever');
});

test('the host’s line: once the army is there, whose it is and until when; then the next host’s, and nothing of where it goes', async () => {
  const db = world(), r = await depart(db, WAY), m = mar(db, r.id);
  assert.deepEqual(await run(db, m.at[2] - 1), []); assert.equal(line(db, 'nC'), undefined);
  const ev = await run(db, m.at[2] + 1); assert.equal(ev.length, 1); assert.deepEqual(line(db, 'nC'), { f: 'nA', a: m.at[2], x: m.at[5], m: [r.id] }); assert.equal(line(db, 'nD'), undefined);
  assert.deepEqual(Object.keys(db.store.get('caForces/nC/pas/nA')).sort(), ['a', 'f', 'm', 'reg', 't', 'v', 'x'], 'no target, no strength');
  assert.deepEqual(dues(db), [['nA', r.id, m.at[6], { i: 1 }]]); await run(db, m.at[6] + 1); assert.deepEqual(line(db, 'nD'), { f: 'nA', a: m.at[6], x: m.at[7], m: [r.id] }); assert.deepEqual(dues(db), []);
  /* a server that was away for the whole march writes both, before it arrives */
  const late = world(), q = await depart(late, WAY); await run(late, mar(late, q.id).end + 1); assert.ok(line(late, 'nC') && line(late, 'nD')); assert.equal(mar(late, q.id).st, 'in');
});

test('two divisions there together are one line, until the last of them is off it; a later passing takes its place', async () => {
  const db = world(), a = await depart(db, WAY), b = await depart(db, WAY, { d: 'd2', now: NOW + 1000 }), A = mar(db, a.id), B = mar(db, b.id);
  await run(db, B.at[2] + 1); assert.deepEqual(line(db, 'nC'), { f: 'nA', a: A.at[2], x: B.at[5], m: [a.id, b.id] });
  assert.deepEqual(P.passLine({ f: 'nA', a: 10, x: 20, m: ['m1'] }, { f: 'nA', a: 30, x: 40, m: 'm2' }), { f: 'nA', a: 30, x: 40, m: ['m2'] }); assert.deepEqual(P.passLine({ f: 'nA', a: 10, x: 50, m: ['m1'] }, { f: 'nA', a: 30, x: 40, m: 'm1' }), { f: 'nA', a: 10, x: 50, m: ['m1'] }, 'the same one again'); assert.deepEqual(P.passLine(null, { f: 'nA', a: 1, x: 2, m: 'm' }).m, ['m']);
});

test('one that turns back before it is there leaves no line; one friend no more, once it is on its way, is no wall', async () => {
  const db = world(), r = await depart(db, WAY), m = mar(db, r.id); await recall(db, r.id, m.at[1]); await run(db, m.end + 1); assert.equal(line(db, 'nC'), undefined); assert.deepEqual(dues(db), []);
  const left = world(), q = await depart(left, WAY), n = mar(left, q.id); left.store.delete('allyOf/nA'); await run(left, n.end + 1); assert.equal(mar(left, q.id).st, 'in', 'it goes on, and is there'); assert.ok(line(left, 'nC'), 'and its host still hears of it');
  const home = world(), h = await depart(home, WAY), x = mar(home, h.id); await run(home, x.at[3]); home.store.delete('allyOf/nA'); await recall(home, h.id, x.at[3] + 1); assert.equal(mar(home, h.id).st, 'back', 'and may always come home');
});

test('held up on the way, its host hears of it when it is there: a pause of the wars, and ground that got slower', async () => {
  const db = world(), r = await depart(db, WAY), m = mar(db, r.id), t = m.at[1];
  await db.runTransaction(async tx => { await tx.get(R.resRef(db, REG)); PA.pausePut(tx, db, { reg: REG, parts: OFF, p: pauseNew('pz01', 12, t, 'admin'), now: t }); });
  await run(db, m.at[2] + 1); assert.equal(line(db, 'nC'), undefined); const by = mar(db, r.id).at[2] - m.at[2]; assert.ok(by > 0); assert.equal(dues(db)[0][2], m.at[2] + by);
  await run(db, m.at[2] + by + 1); assert.equal(line(db, 'nC').a, m.at[2] + by);
  /* a hex that changes hands: to a host friendly, to the nation itself its own, to anyone else no friend's */
  const g = { h: H, g: WAY.g, fr: [{ u: 'nC', i: 2, j: 4 }, { u: 'nD', i: 6, j: 6 }] };
  assert.deepEqual(K.marchOwned(g, 'nA', { [H[2]]: 'nA', [H[3]]: 'nD', [H[4]]: 'nB' }).change, { [H[2]]: 'o', [H[3]]: 'f', [H[4]]: 'e' });
  const lost = world(), q = await depart(lost, WAY), n = mar(lost, q.id); lost.store.set('caForces/nA/mar/' + q.id, { ...n, g: 'ooeeeofooo' }); await run(lost, n.at[2] + 1); assert.equal(line(lost, 'nC'), undefined, 'no land of its any more'); assert.equal(dues(lost)[0][3].i, 1, 'on to the next');
});

test('a computer nation in the alliance is a host like any, and is told nothing', async () => {
  const npc = { h: H, g: 'oofofooooo', f: { [H[2]]: 'npc-forbidden-nullmark', [H[4]]: 'nC' } }, db = world({ 'allyOf/npc-forbidden-nullmark': { ...seat({ def: 'al2' }), npc: true }, 'nations/nB': nation('Brask') });
  let r = null; try { r = await depart(db, npc); } catch (e) { assert.fail(code(e) + ': ' + e.message); }
  const m = mar(db, r.id); assert.deepEqual(dues(db), [['nA', r.id, m.at[4], { i: 1 }]], 'straight to the player’s land'); await run(db, m.end + 1); assert.equal(line(db, 'npc-forbidden-nullmark'), undefined); assert.ok(line(db, 'nC'));
  await assert.rejects(depart(world(), npc), e => code(e) === 'ca_mar_friend' && e.details.d === 'npc-forbidden-nullmark');
});

test('it keeps to its place: no import of the resolver or the marches, and its event is one the resolver knows', () => {
  const src = read('functions/ca-pass.js'); assert.doesNotMatch(src, /from '\.\/ca-(resolver|march)\.js'/); assert.equal(R.RES_KINDS.pass, P.PASS_DUE);
  assert.match(read('functions/index.js'), /e\.k !== 'warn' && e\.k !== 'tell' && e\.k !== 'pass'/, 'a player who asks the resolver to run is not told that an army came onto a friend’s land');
});

/* ── the host's page ── */
function page({ here = true, lines = {}, now = Date.now(), obs = false } = {}) {
  const src = [], panel = [], listens = [], drawn = []; let cb = null;
  const S = { nation: { name: 'Corvin' }, uid: 'nC', view: 'map', mpMode: '', db: { collection: path => { const q = { path, as: n => { q.n = n; return q; }, onSnapshot: f => { listens.push(q); cb = f; return () => { q.off = true; }; } }; return q; } } };
  const box = { S, OBS: obs, PV: false, REG: { id: REG }, caHere: () => here, casName: (id, was) => ({ nA: 'Ardent', nB: 'Br<sk' })[id] || was, peaceWhen: t => 'T' + Math.round((t - now) / MIN), esc: s => String(s).replace(/</g, '&lt;'), list: a => a.join(' and '), NOTIF_SOURCES: src, MAP_PANEL: panel,
    updateMapPanel: () => drawn.push('panel'), refreshBell: () => drawn.push('bell'), notifItems: () => ({ pin: [], ev: [] }), shell: () => 'x', setTimeout: (f, ms) => { box.timer = ms; return 1; }, clearTimeout: () => {}, window: {}, Date, Map, Math, console };
  vm.runInNewContext(read('game/parts/js/2027-01-13-ca-passage.js') + '\nthis.CPA=CPA;this.shell=shell;', box);
  assert.equal(box.shell(), 'x'); if (cb) cb({ docs: Object.entries(lines).map(([id, d]) => ({ id, data: () => d })) });
  return { box, S, listens, drawn, notes: t => J(src[0](S.nation, t || now)), under: ctx => panel[0](ctx) };
}
test('the host sees one quiet line while they pass, and that they did for three days; no number and no push', () => {
  const now = Date.now(), l = (f, a, x, more = {}) => ({ reg: REG, f, a, x, m: ['m1'], ...more });
  const V = page({ now, lines: { nA: l('nA', now - 5 * MIN, now + 20 * MIN), nB: l('nB', now - 90 * MIN, now - 60 * MIN), nX: l('nX', now - 9e8, now - 8e8), nY: l('nA', now - 1, now + 1, { reg: 'meridian' }) } });
  assert.deepEqual(V.listens.map(q => [q.path, q.n]), [['caForces/nC/pas', 'ca.passing']]); V.box.shell(); assert.equal(V.listens.length, 1);
  const N = V.notes(); assert.deepEqual(N.map(x => x.txt), ['Troops of Ardent are passing through your land, as your friends, until T20.', 'Troops of Br<sk passed through your land, as your friends.']); assert.ok(N.every(x => x.read === true && x.kl === 'War office' && x.go === 'map'));
  assert.equal(V.under({}), '<p class="hint" data-ca="ca1">Troops of Ardent are passing through your land until T20. Friends never fight, take a hex or stop on it.</p>'); assert.equal(V.under({ sel: 'nA' }), '', 'nothing beside another nation'); assert.ok(V.box.timer > 0 && V.box.timer <= 36e5);
  assert.equal(V.notes(now + 30 * MIN)[0].txt, 'Troops of Ardent passed through your land, as your friends.'); assert.deepEqual(V.notes(now + 4 * 864e5), []);
  for (const o of [{ here: false }, { obs: true }]) { const D = page({ now, lines: { nA: l('nA', now - 1, now + MIN) }, ...o }); assert.deepEqual([D.listens.length, D.notes(), D.under({})], [0, [], '']); }
  /* of one it let over its land, and that is no friend (#927) */
  const G = page({ now, lines: { nA: l('nA', now - 5 * MIN, now + 20 * MIN, { gr: true }) } }); assert.equal(G.notes()[0].txt, 'Troops of Ardent are passing through your land, as you let them, until T20.'); assert.match(G.under({}), /until T20\. They never fight, take a hex or stop on it\.<\/p>$/);
  /* off again: no longer followed, and nothing kept */
  V.box.caHere = () => false; V.box.shell(); assert.equal(V.listens[0].off, true); assert.equal(V.box.CPA.all.size, 0);
  assert.ok(read('docs/initium-maxima/listeners.md').includes('| ca.passing | ca |'));
});
