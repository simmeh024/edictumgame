// The stories (docs/edict-page.md; game/parts/js/2026-12-31-edict-page.js): a chain of three chapters or more is one, what
// was decided in it is written down at the save it happens in and outlives the last eighty decisions, and each story says
// where it stands. The game's own code runs, on a handful of edicts made here; test/edict-page.mjs has the real ones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const PART = readFileSync(new URL('../game/parts/js/2026-12-31-edict-page.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = PART.indexOf(a), j = PART.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return PART.slice(i, j); };
const DAY = 864e5, H = 36e5, NOW = Date.UTC(2027, 0, 10, 12);
const is = (id, ...o) => ({ id, c: 'econ', t: 'Title ' + id, o: o.map((nx, i) => ({ fx: `ruling ${id} ${i}`, ...(nx ? { nx } : {}) })) });
/* five chapters that part ways in the second; a single follow-up; an ordinary edict */
const ISSUES = [is('a1', 'a2', ''), is('a2', 'a3', 'a3x'), is('a3', 'a4'), is('a3x', 'a4'), is('a4', 'a5'), is('a5', '', ''), is('b1', 'b2'), is('b2', ''), is('c', '')];
function game(over = {}) {
  const ctx = vm.createContext({ console, Date, Math, Object, Number, String, Array, Set, Map, JSON, NOW, DAY, ISSUES, ISSUE_BY_ID: Object.fromEntries(ISSUES.map(x => [x.id, x])), NORM_HOOKS: [], COMMIT_HOOKS: [], estNobody: () => null,
    fill: t => t, cap1: s => s[0].toUpperCase() + s.slice(1), edictTopic: x => [x.c], esc: s => s, OBS: false, PV: false, shopNow: () => NOW, shopMember: () => false, wsOf: () => null, mcOf: () => null, mcK: () => -1, bhOn: () => false, snNew: () => false,
    grOf: n => n.gr || { s: 0, t: 0 }, grProg: () => ({}), GR_N: 3, GR_ID: k => 'g' + k, GR_GAP: 12 * H, GR_VETO: 3 * DAY, GR_GIFT: { 3: 'a cloudlet' },
    xmNow: () => NOW, xmPhase: () => 'before', xmCount: () => 0, xmArrived: () => 0, xmRec: () => [], xmAns: () => null, XM_EV: { days: 25, start: NOW - 10 * DAY }, ...over });
  for (let k = 1; k <= 3; k++) ctx.ISSUE_BY_ID['g' + k] = is('g' + k, '', '');
  vm.runInContext(cut('let EST_CH=null;', '/* the bar of chapters') + ';globalThis.X={estChains,estAll,estChristmas};', ctx);
  const X = ctx.X;
  X.commit = n => { for (const f of ctx.COMMIT_HOOKS) f(n); return n; };
  X.norm = d => { const n = JSON.parse(JSON.stringify(d)); for (const f of ctx.NORM_HOOKS) f(n, d); return n; };
  return X;
}
const nation = (answered, more = {}) => ({ name: 'Norvheim', answered: answered.map(([id, o, h]) => ({ id, o, t: NOW - h * H })), chain: [], ...more });
const plain = o => JSON.parse(JSON.stringify(o)), story = (X, n, inbox = []) => plain(X.estAll(n, { inbox }, NOW)).filter(q => q.id === 'a1')[0];

test('a chain is a story from three chapters on; each chapter knows every edict it can be', () => {
  const { all, by } = game().estChains();
  assert.deepEqual(plain(all.map(c => [c.id, c.lv])), [['a1', [['a1'], ['a2'], ['a3', 'a3x'], ['a4'], ['a5']]]]);
  assert.equal(by.get('a3x')[1], 2); assert.ok(!by.has('b1') && !by.has('c'));
});

test('what is decided is written down as it happens, once, and outlives the last eighty decisions', () => {
  const X = game(), n = X.commit(nation([['a1', 0, 50], ['c', 0, 45], ['a2', 1, 40]]));
  assert.deepEqual(plain(n.sto.c), { a1: { o: '01', t: NOW - 40 * H } });
  X.commit(n); assert.equal(n.sto.c.a1.o, '01', 'a second save adds nothing');
  n.answered = [{ id: 'a3x', o: 0, t: NOW - H }]; X.commit(n); assert.equal(n.sto.c.a1.o, '010');
  n.answered = []; X.commit(n); assert.equal(n.sto.c.a1.o, '010');
});

test('a first chapter that leads nowhere is no story, and a chain begun before the record has its gap', () => {
  const X = game();
  assert.deepEqual(plain(X.commit(nation([['a1', 1, 5]])).sto.c), {});
  assert.equal(X.commit(nation([['a3', 0, 5]])).sto.c.a1.o, '??0');
  assert.equal(X.commit(nation([['a1', 0, 9], ['a2', -1, 5]])).sto.c.a1.o, '0-', 'a veto');
  assert.equal(X.commit({ ...nation([['a1', 0, 9]]), npc: true }).sto, undefined, 'never for a computer nation');
});

test('a stored record is read back, and whatever does not belong in it is left out', () => {
  const X = game(), d = { sto: { z: NOW, c: { a1: { o: '01', t: 5 }, zz: { o: '0', t: 5 }, a2: { o: '<b>', t: 5 }, a3: { o: '0' } } } };
  assert.deepEqual(plain(X.norm(d).sto), { z: NOW, c: { a1: { o: '01', t: 5 } } });
  for (const sto of [undefined, 5, { c: {} }, { z: 'x', c: {} }, { z: -1 }]) assert.equal(X.norm({ sto }).sto, undefined);
});

test('where a story stands: a chapter on the desk, one on its way, and the end', () => {
  const X = game(), n = X.commit(nation([['a1', 0, 50], ['a2', 1, 40]]));
  let q = story(X, n, [{ id: 'a3x', at: NOW - H }]); assert.equal(q.st, 'wait'); assert.equal(q.nx, 'Chapter 3 is waiting for you'); assert.deepEqual(q.done.map(d => d.fx), ['Ruling a1 0.', 'Ruling a2 1.']);
  n.chain = [{ id: 'a3x', at: NOW + 5 * H }]; q = story(X, n); assert.equal(q.st, 'soon'); assert.equal(q.nx, 'Chapter 3 arrives in about 5 h');
  n.chain = [{ id: 'a3x', at: NOW - 1 }]; assert.equal(story(X, n).nx, 'Chapter 3 arrives with a coming edict');
  n.answered = [['a3x', 0, 3], ['a4', 0, 2], ['a5', 1, 1]].map(([id, o, h]) => ({ id, o, t: NOW - h * H })); n.chain = []; X.commit(n);
  q = story(X, n); assert.equal(q.st, 'fin'); assert.equal(q.N, 5); assert.equal(q.done.length, 5);
  const v = X.commit(nation([['a1', 0, 9], ['a2', -1, 5]])); q = story(X, v); assert.equal(q.st, 'fin'); assert.equal(q.N, 2); assert.equal(q.done[1].fx, 'Vetoed, and the matter was closed.');
});

test('a story told by delivery: not there before its first letter, then the next chapter and the gift ahead', () => {
  const X = game(), g = (gr, inbox = []) => plain(X.estAll({ ...nation([]), gr }, { inbox }, NOW)).find(q => q.id === 'gerald');
  assert.equal(g({ s: 0, t: 0 }), undefined); assert.equal(g({ s: 0, t: 0 }, [{ id: 'g1', at: NOW }]).nx, 'Chapter 1 is waiting for you');
  const q = g({ s: 1, t: NOW - 2 * H, o: '0' }); assert.equal(q.nx, 'Chapter 2 arrives in about 10 h'); assert.equal(q.ng, 'a cloudlet');
  assert.equal(g({ s: 3, t: NOW, o: '010' }).st, 'fin');
});

test('Christmas on Willow Street follows the season', () => {
  const at = o => game({ xmPhase: () => 'open', ...o }).estChristmas({});
  assert.equal(game().estChristmas({}), null, 'not before it');
  assert.equal(at({ xmArrived: () => 4 }).nx, '4 letters are waiting for you'); assert.equal(at({ xmArrived: () => 5, xmCount: () => 4 }).nx, 'A letter is waiting for you');
  assert.equal(at({ xmArrived: () => 5, xmCount: () => 5 }).nx, 'Letter 6 arrives tomorrow'); assert.equal(at({ xmCount: () => 25, xmArrived: () => 25 }).st, 'fin');
  assert.equal(game({ xmPhase: () => 'closed' }).estChristmas({}), null, 'nor after it, for who read none');
});

test('those with a chapter to read come first, then the next to arrive, and the finished ones last', () => {
  const X = game({ xmPhase: () => 'open', xmArrived: () => 5, xmCount: () => 5 }), n = X.commit(nation([['a1', 0, 50], ['a2', 1, 40]], { gr: { s: 3, t: NOW, o: '010' } }));
  assert.deepEqual(plain(X.estAll(n, { inbox: [{ id: 'a3x', at: NOW }] }, NOW)).map(q => q.id), ['a1', 'christmas', 'gerald']);
});

test('the heading of the desk: a crisis is named, and an edict that takes up no place is not called one', () => {
  const ctx = vm.createContext({}); vm.runInContext(cut('function edBeside(', '/* the edicts of a place or a service'), ctx);
  const say = (dn, ...cr) => ctx.edBeside(Array.from({ length: dn }, () => ({})).concat(cr.map(c => (c ? { cr: 1 } : {}))), dn);
  assert.equal(say(3), ''); assert.equal(say(3, 1), ', and a crisis'); assert.equal(say(3, 1, 1), ', and 2 crises');
  assert.equal(say(3, 0), ', and one that takes up no place'); assert.equal(say(3, 0, 1), ', and 2 that take up no place');
});
