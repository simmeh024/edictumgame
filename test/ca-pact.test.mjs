// Defence pacts while there is war (#850; docs/ca-pacts.md; functions/ca-pact-core.js, ca-pact.js, ca-pact-due.js, ca-pact-war.js).
// These tests check:
//   - a nation at war that joins or leaves a defence pact does so at peace: its name waits in the alliance, the end of its last war
//     settles it, leaving before joining, and what stands in the way by then drops it or makes it an invitation again;
//   - a call to arms answered: a war of its own with the attacker, one public document, at once and at no price; only beside an ally of
//     the same defence pact that was attacked, in a war that is on and that did not begin before the nation joined the pact;
//   - the mark is the server's word, and a casus belli that stands goes first;
//   - the exception to the protection of a smaller nation: judged at the declaration, only for a nation that joined a war, beside an
//     ally bigger than itself, towards the other side of that war; a member that joined nothing keeps its protection;
//   - the referee: no battle for an ally without a war of one's own, and no army at half strength;
//   - dark: nothing of it in a real region while Citadel Ares 1 is off, nor anywhere while the lever Casus belli is shut;
//   - the page's copy of the rules is current.
// On the emulators, through the alliance's own calls: test/ca-pact-store.test.mjs; on the page: test/ca-pact-e2e.mjs.
//   node --test test/ca-pact.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDb } from './ca-fake-db.mjs';
import * as P from '../functions/ca-pact-core.js';
import * as PA from '../functions/ca-pact.js';
import * as PW from '../functions/ca-pact-war.js';
import * as AL from '../functions/alliances.js';
import * as C from '../functions/ca-casus-core.js';
import * as K from '../functions/ca-casus.js';
import * as B from '../functions/ca-war.js';
import * as D from '../functions/ca-war-due.js';
import * as R from '../functions/ca-resolver.js';
import * as PO from '../functions/ca-power.js';
import { ledgerEmpty } from '../functions/ca-ledger.js';
import { caForget, caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { current, read as readLazy, OUT } from '../tools/ca-pact-lazy.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), LV = caLvOf(null), SHUT = caLvOf({ lv: { cb: 'off' } });
const REG = 'forbidden', REAL = 'meridian', MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, NOW = 1_800_000_000_000, fr = ms => regionMs(REG, ms);
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'undecl.blame': 20 };
const conf = () => ({ v: 9, vals: VALS });

/* E (Estria) attacks B (Brask); C (Corvin) and B are in the defence pact al1, E and F (Fenn) in al2. Each nation: its people and more
   of its record */
const NAMES = { nB: 'Brask', nC: 'Corvin', nE: 'Estria', nF: 'Fenn', nG: 'Gaunt' };
const nation = (u, o, reg) => ({ reg, name: NAMES[u], pop: o.pop || 20, army: 1, ts: { toMillis: () => NOW - MIN }, j: JSON.stringify({ name: NAMES[u], pop: o.pop || 20, popAt: NOW, pk: o.pop || 20, founded: NOW - 60 * DAY, ...(o.rec || {}) }) });
const pact = (name, mem, more = {}) => ({ v: 1, reg: REG, name, ty: 'def', acc: 'apply', t: 1, fd: mem[0], ld: mem[0], mem: Object.fromEntries(mem.map(u => [u, { t: NOW - 30 * DAY }])), npc: {}, iv: {}, rq: {}, xp: 0, tt: 1, tr: {}, dn: {}, pj: {}, log: [], ...more });
const seat = (aid, reg = REG) => ({ v: 2, reg, t: 1, s: { def: aid }, w: {}, a: aid });
function world({ reg = REG, pops = {}, recs = {}, al1 = ['nB', 'nC'], al2 = ['nE', 'nF'], more = {} } = {}) {
  const docs = {};
  for (const u of Object.keys(NAMES)) Object.assign(docs, { ['nations/' + u]: nation(u, { pop: pops[u], rec: recs[u] }, reg), ['caLedger/' + u]: ledgerEmpty(), ['caForces/' + u]: { div: {}, rs: {}, rv: 1, reg, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [] } });
  for (const [aid, mem] of [['al1', al1], ['al2', al2]]) if (mem.length) { docs['alliances/' + aid] = pact(aid, mem, { reg }); for (const u of mem) docs['allyOf/' + u] = seat(aid, reg); }
  return fakeDb({ ...docs, ...more });
}
const get = (db, p) => db.store.get(p), put = (db, p, more) => db.store.set(p, { ...db.store.get(p), ...more }), rec = (db, u) => JSON.parse(get(db, 'nations/' + u).j);
const pair = (a, b) => [a, b].sort().join('~'), war = (db, a, b) => get(db, 'caWars/' + pair(a, b)), casus = db => [...db.store].filter(([p]) => p.startsWith('caCasus/')).map(([p, d]) => ({ id: p.slice(8), ...d }));
const dues = (db, k) => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && d.k === k).map(([, d]) => d), al = (db, aid = 'al1') => get(db, 'alliances/' + aid), logs = (db, aid) => al(db, aid).log.map(l => [l.k, l.a, l.x]);
const refused = (p, c, f) => assert.rejects(p, e => (assert.equal(code(e), c, String(e && e.message)), !f || f(e) !== false));
/* a save of one nation, as functions/civic.js settleSave runs it: f changes its record */
const save = (db, uid, f, now = NOW, { lv = LV, parts = OFF, reg = REG } = {}) => { caForget(); return db.runTransaction(async tx => {
  const before = rec(db, uid), n = rec(db, uid); f(n);
  const ids = Object.keys(n.wars || {}).filter(d => !d.startsWith('npc-') && JSON.stringify(n.wars[d]) !== JSON.stringify((before.wars || {})[d]));
  const L = await K.casusWars(tx, db, { uid, reg, before, n, ids, now, vals: VALS, parts, lv }), w = await B.warSaves(tx, db, { uid, reg, before, n, cas: L.begun, now, vals: VALS, parts, lv });
  const told = L.list.length ? K.casusWarNote(tx, db, uid, { reg, parts, ...L, now }) : [];
  if (w) B.warSavesNote(tx, db, w);
  tx.set(db.doc('nations/' + uid), { j: JSON.stringify(n) }, { merge: true });
  return { told, n, L };
}); };
const attack = (db, u, d, now = NOW, o) => save(db, u, n => { n.wars = { ...(n.wars || {}), [d]: { t: now, g: 'b', nd: 1 } }; }, now, o);
const joins = (db, u, d, ally, now = NOW, o) => save(db, u, n => { n.wars = { ...(n.wars || {}), [d]: { t: now, g: 'c', al: ally } }; }, now, o);
/* peace between two, in both their words */
async function peace(db, a, b, now) { for (const [u, d] of [[a, b], [b, a]]) await save(db, u, n => { n.peace = { ...(n.peace || {}), [d]: now }; }, now); }
const run = async (db, now, more = {}) => { const out = []; for (let i = 0; i < 9; i++) { const x = await R.resolveRun(db, REG, { now, parts: OFF, conf: conf(), lv: LV, by: 'test', ...more }); out.push(...x.ev); if (!x.more && !x.ev.length) break; } for (const e of out) assert.equal(e.ok, true, JSON.stringify(e)); return out; };
const waits = (db, uid, k, now = NOW, e = {}, aid = 'al1') => { caForget(); return db.runTransaction(async tx => { const ref = db.doc('alliances/' + aid), A = (await tx.get(ref)).data(), wars = await PA.pactWars(tx, db, { A, uid, now, parts: OFF, lv: LV }); if (wars.length) PA.waitSet(tx, db, { ref, A, uid, e: { k, ...e }, wars, now }); return wars.map(W => W.p); }); };

/* ── the rules ── */
test('who waits: one place a nation, its list beside it, leaving before joining and the first asked first', () => {
  const A = { mem: {} }; assert.equal(P.waitOf(A, 'nA'), null); assert.equal(P.waitPut(A, 'nA'), false); assert.equal(A.wt, undefined, 'nothing is written where nobody waits'); assert.deepEqual(PA.waitDoc(A), {});
  P.waitPut(A, 'nB', { k: 'in', t: 5, by: 'nA', g: 7 }); P.waitPut(A, 'nA', { k: 'out', t: 3, by: '', junk: 1 }); assert.deepEqual([A.wt, A.wtl], [{ nB: { k: 'in', t: 5, by: 'nA', g: 7 }, nA: { k: 'out', t: 3 } }, ['nA', 'nB']]);
  assert.deepEqual(P.waitList(A).map(e => [e.id, e.k, e.by, e.g]), [['nA', 'out', '', null], ['nB', 'in', 'nA', 7]]); assert.equal(P.waitPut(A, 'nB'), true); assert.deepEqual(PA.waitDoc(A), { wt: { nA: { k: 'out', t: 3 } }, wtl: ['nA'] });
  assert.equal(P.waitOf({ wt: { nA: { k: 'x' } } }, 'nA'), null); assert.equal(P.waitOf({ wt: [] }, 'nA'), null);
  assert.deepEqual(P.waitOrder([{ aid: 'a', e: { k: 'in', t: 1 } }, { aid: 'b', e: { k: 'out', t: 9 } }, { aid: 'c', e: null }, { aid: 'd', e: { k: 'in', t: 0 } }]).map(x => x.aid), ['b', 'd', 'a']);
  assert.deepEqual(['def', undefined, '', 'trade', 'culture', 'research'].map(P.isPact), [true, true, true, false, false, false], 'an alliance from before the types is a defence pact');
});
test('a call to arms may be answered beside an ally of the same pact that was attacked, in a war newer than the membership', () => {
  const W = { a: 'nE', d: 'nB', at: NOW, st: 'war', x: NOW + DAY }, ok = { W, ally: 'nB', foe: 'nE', pact: { me: 'al1', ally: 'al1' }, since: NOW - 1, now: NOW + 1 }, why = more => P.callWhy({ ...ok, ...more });
  assert.equal(why(), ''); assert.equal(why({ since: NOW }), '', 'at the same moment');
  assert.deepEqual([why({ pact: { me: 'al1', ally: 'al2' } }), why({ pact: { me: '', ally: '' } }), why({ pact: null })], ['ca_al_pact', 'ca_al_pact', 'ca_al_pact']);
  assert.deepEqual([why({ W: null }), why({ W: { ...W, st: 'peace' } }), why({ now: W.x }), why({ W: { ...W, d: 'nG' } })], ['ca_al_none', 'ca_al_none', 'ca_al_none', 'ca_al_none']);
  assert.equal(why({ W: { ...W, a: 'nB', d: 'nE' } }), 'ca_al_began'); assert.equal(why({ W: { ...W, al: 'nF' } }), 'ca_al_side'); assert.equal(why({ since: NOW + 1 }), 'ca_al_old');
  for (const k of ['ca_al_pact', 'ca_al_none', 'ca_al_began', 'ca_al_side', 'ca_al_old', 'al_war_end', 'al_war_type']) assert.ok(P.PACT_WHY[k], k);
});
test('the exception: only who joined a war, only beside an ally of its pact, only towards the other side', () => {
  const V = { p: 'nB~nE', a: 'nE', d: 'nB', st: 'war', x: NOW + DAY }, M = { p: 'nC~nE', a: 'nC', d: 'nE', st: 'war', x: NOW + DAY, ji: { cb1: { p: 'nB~nE', u: 'nC' } } }, pacts = { nB: 'al1', nC: 'al1', nE: 'al2', nF: 'al2' };
  const Z = (more = {}) => P.besideOf({ a: 'nF', b: 'nC', wars: { a: [], b: [M] }, of: { [V.p]: V }, pact: pacts, now: NOW, ...more });
  assert.deepEqual(Z(), ['nB'], 'in one pact with the enemy'); assert.deepEqual(Z({ pact: { ...pacts, nF: '' } }), [], 'not on the other side');
  assert.deepEqual(Z({ pact: { ...pacts, nF: '' }, wars: { a: [{ a: 'nB', d: 'nF', st: 'war', x: NOW + DAY }], b: [M] } }), ['nB'], 'at war with the ally itself');
  assert.deepEqual(Z({ wars: { a: [], b: [{ ...M, ji: undefined }] } }), [], 'it joined nothing'); assert.deepEqual(Z({ wars: { a: [], b: [{ ...M, a: 'nE', d: 'nC' }] } }), [], 'it was attacked itself');
  assert.deepEqual(Z({ of: { [V.p]: { ...V, st: 'peace' } } }), [], 'the ally’s war is over'); assert.deepEqual(Z({ pact: { ...pacts, nB: 'al3' } }), [], 'no longer in one pact'); assert.deepEqual(Z({ pact: { ...pacts, nF: 'al1' } }), [], 'an ally of its own');
  assert.deepEqual(P.besidePairs('nC', [M, { ...M, x: NOW }], NOW), ['nB~nE']); assert.deepEqual([P.bigger({ pop: 3 }, { pop: 2 }), P.bigger({ pop: 2, power: 9 }, { pop: 3, power: 8 }), P.bigger({ pop: 2, power: 9 }, { pop: 3 }), P.bigger({ pop: 2 }, { pop: 2 })], [true, true, false, false]);
});

/* ── joining and leaving at peace ── */
test('a member at war leaves at peace: its war is told of it, its end sets the event, and the run lets it go', async () => {
  const db = world(); await attack(db, 'nE', 'nB'); assert.deepEqual(await waits(db, 'nB', 'out'), ['nB~nE']);
  assert.deepEqual([al(db).wtl, war(db, 'nB', 'nE').wl, !!al(db).mem.nB], [['nB'], ['nB'], true], 'still a member');
  await waits(db, 'nB', 'out', NOW + MIN); assert.equal(al(db).wt.nB.t, NOW, 'asked twice, it waits from the first time'); assert.equal(dues(db, 'pact').length, 0);
  const t = NOW + HOUR; await peace(db, 'nE', 'nB', t); await run(db, t + MIN); assert.equal(war(db, 'nB', 'nE').st, 'peace'); assert.equal(war(db, 'nB', 'nE').wl, undefined);
  assert.equal(al(db).mem.nB, undefined); assert.deepEqual([al(db).ld, al(db).wt, al(db).wtl], ['nC', {}, []], 'the one left leads it'); assert.equal(get(db, 'allyOf/nB'), undefined); assert.ok(logs(db).some(l => l[0] === 'leave' && l[1] === 'nB' && l[2] === 'peace')); assert.equal(dues(db, 'pact').length, 0);
});
test('with another war still on it goes on waiting, and is settled when that one ends', async () => {
  const db = world(); await attack(db, 'nE', 'nB'); await waits(db, 'nB', 'out'); await attack(db, 'nG', 'nB', NOW + MIN); assert.equal(war(db, 'nB', 'nG').wl, undefined);
  await peace(db, 'nE', 'nB', NOW + HOUR); await run(db, NOW + HOUR + MIN); assert.ok(al(db).mem.nB); assert.deepEqual([al(db).wtl, war(db, 'nB', 'nG').wl], [['nB'], ['nB']]);
  await peace(db, 'nG', 'nB', NOW + 2 * HOUR); await run(db, NOW + 2 * HOUR + MIN); assert.equal(al(db).mem.nB, undefined); assert.deepEqual(al(db).wtl, []);
});
test('a nation let in while at war joins at peace, with who let it in; one the alliance removed goes at peace, unless it leads by then', async () => {
  let db = world({ al1: ['nC', 'nG'] }); await attack(db, 'nE', 'nB'); await waits(db, 'nB', 'in', NOW, { by: 'nC', g: 1 }); assert.equal(al(db).mem.nB, undefined); assert.equal(get(db, 'allyOf/nB'), undefined, 'no seat is taken meanwhile');
  await peace(db, 'nE', 'nB', NOW + HOUR); await run(db, NOW + HOUR + MIN); assert.deepEqual([al(db).mem.nB, al(db).wtl, get(db, 'allyOf/nB').s.def], [{ t: NOW + HOUR + MIN, g: 1, by: 'nC' }, [], 'al1']); assert.deepEqual(logs(db).at(-1), ['admit', 'nB', 'nC']);
  for (const lead of [false, true]) {
    db = world({ al1: ['nC', 'nB'] }); await attack(db, 'nE', 'nB'); await waits(db, 'nB', 'out', NOW, { by: 'nC' }); if (lead) put(db, 'alliances/al1', { ld: 'nB' });
    await peace(db, 'nE', 'nB', NOW + HOUR); await run(db, NOW + HOUR + MIN); assert.equal(!!al(db).mem.nB, lead); assert.deepEqual(al(db).wtl, []); if (!lead) assert.deepEqual(logs(db).at(-1), ['remove', 'nB', 'nC']);
  }
});
test('what no longer fits by then is dropped, and a full alliance invites it instead', async () => {
  const settle = async (more, f) => { const db = world({ al1: ['nC', 'nG'] }); await attack(db, 'nE', 'nB'); await waits(db, 'nB', 'in', NOW, { by: 'nC', g: 1, ...more }); if (f) f(db); await peace(db, 'nE', 'nB', NOW + HOUR); await run(db, NOW + HOUR + MIN); assert.deepEqual(al(db).wtl, []); return db; };
  for (const [what, more, f] of [['another nation of the account', { g: 2 }], ['barred', {}, db => put(db, 'alliances/al1', { bar: { nB: NOW + DAY } })], ['a trade bloc now', {}, db => put(db, 'alliances/al1', { ty: 'trade' })], ['in another defence pact', {}, db => { const A = al(db, 'al2'); A.mem.nB = { t: NOW }; put(db, 'alliances/al2', A); db.store.set('allyOf/nB', seat('al2')); }]])
    assert.equal(al(await settle(more, f)).mem.nB, undefined, what);
  const full = await settle({}, db => put(db, 'alliances/al1', { npc: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['npc-' + i, { t: 1 }])) })); assert.equal(al(full).mem.nB, undefined); assert.deepEqual([al(full).iv.nB, al(full).ivb], [NOW + HOUR + MIN, { nB: 'nC' }]);
});
test('a war that is void lets go of who waits too; two of one pact are settled one after the other', async () => {
  let db = world(); await attack(db, 'nE', 'nB'); await waits(db, 'nB', 'out'); await db.runTransaction(async tx => { const x = await D.warRead(tx, db, REG, 'nE', 'nB', OFF); D.warGone(tx, db, x, NOW + HOUR, e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: NOW + HOUR, ...e }), i => R.dueDrop(tx, db, i)); });
  assert.equal(war(db, 'nB', 'nE').st, 'void'); assert.deepEqual(dues(db, 'pact').map(d => d.u), ['nB']); await run(db, NOW + HOUR); assert.equal(al(db).mem.nB, undefined);
  db = world({ al1: ['nB', 'nC', 'nG'] }); await attack(db, 'nE', 'nB'); await attack(db, 'nE', 'nC', NOW + 1); await waits(db, 'nB', 'out'); await waits(db, 'nC', 'out'); await peace(db, 'nE', 'nB', NOW + HOUR); await peace(db, 'nE', 'nC', NOW + HOUR);
  for (let i = 0; i < 4; i++) await run(db, NOW + HOUR + MIN + i * 2000); assert.deepEqual(Object.keys(al(db).mem), ['nG']); assert.deepEqual([al(db).wtl, dues(db, 'pact').length], [[], 0]);
});

/* ── a call to arms ── */
test('a member answers the call: a war of its own at once, one public document, sealed, noted, and at no price', async () => {
  const db = world(); await attack(db, 'nE', 'nB'); const t = NOW + HOUR, { told } = await joins(db, 'nC', 'nE', 'nB', t), c = casus(db).find(x => x.u === 'nC');
  assert.match(c.id, C.CAS_ID); const end = t + fr(VALS['casus.again'] * DAY);
  assert.deepEqual([c.p, c.un, c.d, c.dn, c.al, c.aln, c.r, c.m, c.st, c.at, c.w, c.x, c.a, c.wb, c.nd], ['nC~nE', 'Corvin', 'nE', 'Estria', 'nB', 'Brask', 'ally', [], 'war', t, t, end, end, 'nC', undefined]);
  const W = war(db, 'nC', 'nE'); assert.deepEqual([W.a, W.d, W.al, W.aln, W.st, W.c, W.hex.length], ['nC', 'nE', 'nB', 'Brask', 'war', c.id, 0]); assert.deepEqual(told.map(x => x.id), [c.id]);
  assert.deepEqual(get(db, 'caLedger/nC/p/0').e.filter(e => e.k === 'casus').map(e => [e.x, e.v, e.r]), [['nE', PW.ALLY_LEDGER, c.id]]); assert.equal(get(db, 'caPublic/nC').ag, undefined, 'nothing against its reputation');
  const note = get(db, 'caForces/nC/dec/nE'); assert.equal(note.w, t); assert.equal(note.ho, undefined, 'its marches may set out at once'); assert.equal(rec(db, 'nC').wars.nE.al, 'nB');
  assert.deepEqual(Object.keys(war(db, 'nB', 'nE').jn || {}), ['nC'], 'the ally’s war knows who joined it'); assert.deepEqual(Object.values(W.ji).map(x => [x.p, x.u]), [['nB~nE', 'nC']]);
  const lines = [...db.store].filter(([p]) => p.startsWith('caForces/nE/')).map(([, d]) => d).filter(d => d.k === 'open' && d.al); assert.equal(lines.length, 1); assert.equal(lines[0].al, 'Brask');
  /* the same save again: nothing starts twice, and a page cannot take the mark off, or put it on a war that began otherwise */
  await save(db, 'nC', n => { n.wars.nE = { t, g: 'c' }; }, t + 5); assert.equal(rec(db, 'nC').wars.nE.al, 'nB'); assert.equal(casus(db).length, 2); await save(db, 'nE', n => { n.wars.nB = { ...n.wars.nB, al: 'nF' }; }, t + 6); assert.equal(rec(db, 'nE').wars.nB.al, undefined);
});
test('its war is its own: idle it ends in nobody’s blame, its time is once over, and its peace leaves the ally’s war on', async () => {
  const db = world(); await attack(db, 'nE', 'nB'); await joins(db, 'nC', 'nE', 'nB', NOW + HOUR); const c = casus(db).find(x => x.u === 'nC');
  await run(db, c.a); const d = get(db, 'caCasus/' + c.id); assert.ok(!d || d.st !== 'war', 'the document is closed'); assert.equal(get(db, 'caPublic/nC').bl, undefined, 'no blame for a war without a battle');
  const e = world(); await attack(e, 'nE', 'nB'); await joins(e, 'nC', 'nE', 'nB', NOW + HOUR); await peace(e, 'nC', 'nE', NOW + 2 * HOUR); await run(e, NOW + 2 * HOUR + MIN); assert.deepEqual([war(e, 'nC', 'nE').st, war(e, 'nB', 'nE').st], ['peace', 'war']);
});
test('what there is to join, and all that keeps a nation from any war, is asked of this one too', async () => {
  const t = NOW + HOUR, tried = async (o, c, first = db => attack(db, 'nE', 'nB')) => { const db = world(o); await first(db); await refused(joins(db, 'nC', 'nE', 'nB', t), c, e => assert.equal(e.details.d, 'nE', 'it names the nation')); assert.equal(war(db, 'nC', 'nE'), undefined); };
  await tried({}, 'ca_al_none', () => 0); await tried({}, 'ca_al_began', db => attack(db, 'nB', 'nE')); await tried({ al1: ['nB', 'nG'] }, 'ca_al_pact');
  await tried({}, 'ca_al_old', async db => { await attack(db, 'nE', 'nB'); const A = al(db); A.mem.nC.t = NOW + 1; put(db, 'alliances/al1', A); });
  await tried({}, 'ca_al_side', async db => { await attack(db, 'nB', 'nF'); await joins(db, 'nE', 'nF', 'nB').catch(() => 0); await attack(db, 'nG', 'nF', NOW + 1).catch(() => 0); db.store.set('caWars/nB~nE', { ...war(db, 'nB', 'nF'), p: 'nB~nE', a: 'nE', d: 'nB', al: 'nF', due: '' }); });
  await tried({ recs: { nC: { policies: { pacifistConstitution: true } } } }, 'ca_cas_peaceful'); await tried({ more: { 'treaties/nap_nC_nE': { k: 'nap', p: ['nC', 'nE'], st: 'active', at: 1 } } }, 'ca_cas_pact');
  await tried({ recs: { nC: { wars: { nE: { t: NOW - 19 * DAY } }, peace: { nE: NOW - DAY } }, nE: { peace: { nC: NOW - DAY } } } }, 'ca_cas_truce'); await tried({ pops: { nC: 200, nB: 200, nE: 40 } }, 'ca_war_small', db => attack(db, 'nE', 'nB'));
});
test('a casus belli that stands goes first; a page’s mark on a war begun so, or on one of no ally, is not kept', async () => {
  const db = world(); await attack(db, 'nE', 'nB'); const T = C.casTimes(VALS, NOW, fr), id = 'cbCCCCCCCCCC';
  await db.runTransaction(tx => K.casusSend(tx, db, { uid: 'nC', reg: REG, parts: OFF, cfg: conf(), q: C.casInput({ id, d: 'nE', r: 'border', m: [{ k: 'sorry' }] }), now: NOW, dueAdd: R.dueAdd })); await db.runTransaction(tx => K.casusSeen(tx, db, { uid: 'nE', reg: REG, parts: OFF, id, now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
  await joins(db, 'nC', 'nE', 'nB', T.w); assert.deepEqual([rec(db, 'nC').wars.nE.al, war(db, 'nC', 'nE').al, war(db, 'nC', 'nE').c], [undefined, undefined, id]);
  assert.deepEqual([PW.allyMark({ wars: { nE: { al: 'npc-1' } } }, 'nE'), PW.allyMark({ wars: { nE: { al: 'nE' } } }, 'nE'), PW.allyMark({ wars: { nE: { al: 'a b' } } }, 'nE'), PW.allyMark(null, 'nE'), PW.allyMark({ wars: { nE: { al: 'nB' } } }, 'nE')], ['', '', '', '', 'nB']);
});

/* ── the smaller nation ── */
const judged = (db, uid, d, now) => db.runTransaction(tx => PO.judged(tx, db, { uid, d, reg: REG, vals: VALS, now }));
test('a small nation keeps its protection whatever its allies do; once it joins a war beside a bigger ally, the other side may attack it', async () => {
  const pops = { nB: 90, nC: 20, nE: 65, nF: 65, nG: 65 }, db = world({ pops }); await attack(db, 'nE', 'nB'); const t = NOW + HOUR;
  for (const u of ['nE', 'nF', 'nG']) assert.ok((await judged(db, u, 'nC', t)).why, u + ' may not attack it, though its big ally is at war');
  await joins(db, 'nC', 'nE', 'nB', t); const f = await judged(db, 'nF', 'nC', t); assert.deepEqual([f.why, f.bes], ['', 'Brask'], 'an ally of the enemy may'); assert.ok((await judged(db, 'nG', 'nC', t)).why, 'nobody else');
  const both = await db.runTransaction(tx => PO.powerAnswer(tx, db, { uid: 'nC', reg: REG, parts: OFF, q: { id: 'nF' }, cfg: conf(), now: t })).catch(e => e); if (!(both instanceof Error) && both.vs) assert.equal(both.vs.in.why, '');
  await attack(db, 'nF', 'nC', t + MIN); assert.equal(war(db, 'nC', 'nF').st, 'war', 'and its declaration is good');
  await peace(db, 'nE', 'nB', t + 2 * MIN); await run(db, t + 3 * MIN); assert.ok((await judged(db, 'nF', 'nC', t + 4 * MIN)).why, 'the ally’s war is over: protected from the next one'); assert.equal(war(db, 'nC', 'nF').st, 'war', 'the one declared goes on');
});
test('beside an ally no bigger than itself nothing changes', async () => {
  const db = world({ pops: { nB: 20, nC: 22, nE: 40, nF: 70 } }); await attack(db, 'nE', 'nB'); await joins(db, 'nC', 'nE', 'nB', NOW + HOUR); assert.ok((await judged(db, 'nF', 'nC', NOW + HOUR)).why);
});

/* ── where it holds ── */
test('dark: a real region keeps its alliances as they were while ca1 is off, and every region while the lever is shut', async () => {
  assert.deepEqual(await Promise.all([[REG, OFF, LV], [REG, OFF, SHUT], [REAL, OFF, LV], [REAL, ON, LV], [REAL, ON, SHUT]].map(([r, p, l]) => PA.pactHere(null, r, p, l))), [true, false, false, true, false]);
  const db = world({ reg: REAL }), W = { p: 'nB~nE', a: 'nE', d: 'nB', reg: REAL, st: 'war', at: NOW, x: NOW + DAY }; db.store.set('caWars/nB~nE', W); const A = al(db), ask = (parts, lv) => db.runTransaction(async tx => [(await PA.pactWars(tx, db, { A, uid: 'nB', now: NOW, parts, lv })).length, await PA.pactAtWar(tx, db, { A, now: NOW, parts, lv })]);
  assert.deepEqual(await ask(OFF, LV), [0, []]); assert.deepEqual(await ask(ON, SHUT), [0, []]); assert.deepEqual(await ask(ON, LV), [1, ['nB']]);
  const tr = { ...A, ty: 'trade' }; assert.equal((await db.runTransaction(tx => PA.pactWars(tx, db, { A: tr, uid: 'nB', now: NOW, parts: ON, lv: LV }))).length, 0, 'a trade bloc is joined and left at any time'); assert.equal((await db.runTransaction(tx => PA.pactWars(tx, db, { A, uid: 'npc-1', now: NOW, parts: ON, lv: LV }))).length, 0);
  /* a save in a real region: the mark begins nothing */
  const real = world({ reg: REAL }); await save(real, 'nC', n => { n.wars = { nE: { t: NOW, g: 'c', al: 'nB' } }; }, NOW, { reg: REAL }); assert.equal(casus(real).length, 0); assert.equal(war(real, 'nC', 'nE'), undefined);
});
test('the referee: no battle for an ally, and no allied army at half strength, where the rules hold', () => {
  const src = read('functions/index.js'); assert.match(src, /const apart = await pactHere\(db, myReg\);/); assert.match(src, /if \(apart && w && w !== d && !\(npc && num\(mine\.wars\?\.\[w\]\?\.t\) > 0\)\) return \{ ok: false, why: 'war' \};/); assert.match(src, /if \(!apart && al && \(alliances\[i \+ 1\]/);
});
test('the daily count looks at who waits, should the end of a war have been missed; an alliance that loses a member forgets its wait', () => {
  const src = read('functions/alliances.js'); assert.match(src, /for \(const x of waits\) \{ if \(!apart \|\| \(x\.k === 'out' && !A\.mem\[x\.id\]\)\) waitPut\(A, x\.id\); else dueAdd\(/); assert.match(src, /logged\(A, \{ k: 'leave', a: uid, x: 'gone' \}\);\s+const off = waitPut\(A, uid\);/); assert.equal(typeof AL.waitRead, 'function');
});
test('the page’s copy of the rules is current', () => { assert.equal(readLazy(OUT), current(), 'run node tools/ca-pact-lazy.mjs'); });
