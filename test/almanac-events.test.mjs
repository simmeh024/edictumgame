// The Almanac, round two, part 2 (15 Dec 2026; docs/almanac.md › Round two): events an alliance's officers or a
// region's Delegate and cabinet post, which members answer with "I'll be there". These checks run the lists' rules, the
// region's ops on a stand-in for Firestore, and keep the game's pieces wired. The alliance's ops run on the emulator
// (test/civic.test.mjs, "Alliance events in the Almanac").
//   node --test test/almanac-events.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { DAY, ALM_EVN_MAX, ALM_GO_MAX, almEvId, almEvIn, almEvKeep, almEvPut, almEvGo } from '../functions/almanac-core.js';
import { almEvents, isAlmEvOp } from '../functions/almanac-events.js';

const T0 = Date.UTC(2026, 11, 15, 12), HR = 3600000;
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));

test('an event: words, a time five minutes to 90 days ahead, a note', () => {
  assert.deepEqual(almEvIn({ t: '  Region   fair ', l: 'Bring flags', at: T0 + HR }, T0), { t: 'Region fair', at: T0 + HR, l: 'Bring flags' });
  assert.match(almEvIn({ t: '', at: T0 + HR }, T0).err, /few words/);
  assert.match(almEvIn({ t: 'x', at: T0 + 60000 }, T0).err, /five minutes/);
  assert.match(almEvIn({ t: 'x', at: T0 + 91 * DAY }, T0).err, /90 days/);
  assert.equal(almEvIn({ t: 'x', at: T0 + HR, l: 'n'.repeat(400) }, T0).l.length, 160);
  assert.equal(almEvId('abc123'), 'abc123'); assert.equal(almEvId('AB'), ''); assert.equal(almEvId('<b>x</b>'), '');
});

test('the list: add, change (answers kept), remove; at most 10; those a day past dropped', () => {
  let r = almEvPut([], { t: 'Fair', at: T0 + HR }, 'u1', 'Pavonia', T0);
  assert.match(r.i, /^[a-z0-9]{8}$/); assert.deepEqual(r.e[0].p, {}); assert.equal(r.e[0].nm, 'Pavonia');
  const id = r.i;
  r = almEvGo(r.e, id, 'u2', true, T0); assert.equal(r.n, 1);
  r = almEvPut(r.e, { i: id, t: 'Fair, moved', at: T0 + 2 * HR }, 'u3', 'Other', T0);
  assert.equal(r.e[0].t, 'Fair, moved'); assert.equal(r.e[0].by, 'u1', 'the poster stays'); assert.equal(r.e[0].ed, 'u3'); assert.ok(r.e[0].p.u2, 'the answers stay');
  assert.match(almEvPut(r.e, { i: 'nosuch12', t: 'x', at: T0 + HR }, 'u1', '', T0).err, /gone/);
  assert.deepEqual(almEvPut(r.e, { i: id, del: true }, 'u1', '', T0).e, []);
  let full = [];
  for (let j = 0; j < ALM_EVN_MAX; j++) full = almEvPut(full, { t: 'E' + j, at: T0 + (j + 1) * HR }, 'u1', '', T0).e;
  assert.equal(full.length, ALM_EVN_MAX);
  assert.match(almEvPut(full, { t: 'one more', at: T0 + HR }, 'u1', '', T0).err, /At most 10/);
  assert.equal(almEvKeep(full, T0 + 4 * HR + DAY).length, ALM_EVN_MAX - 4, 'a day after the fourth, the first four are gone');
  assert.deepEqual(almEvKeep([{ i: 'BAD', t: 'x', at: T0 }, null, { i: 'good12', t: 'x', at: T0 }], T0).map(x => x.i), ['good12']);
});

test('answers: going and not, once an event is over no more, a full event takes no one new', () => {
  const e = [{ i: 'aaaa1111', t: 'x', at: T0 + HR, p: {} }];
  assert.equal(almEvGo(e, 'aaaa1111', 'u1', true, T0).n, 1);
  assert.match(almEvGo(e, 'aaaa1111', 'u1', true, T0 + 3 * HR).err, /over or gone/);
  const p = Object.fromEntries(Array.from({ length: ALM_GO_MAX }, (_, j) => ['u' + j, T0]));
  const fe = [{ i: 'aaaa1111', t: 'x', at: T0 + HR, p }];
  assert.match(almEvGo(fe, 'aaaa1111', 'new', true, T0).err, /full/);
  assert.equal(almEvGo(fe, 'aaaa1111', 'u1', true, T0).n, ALM_GO_MAX, 'one already going may answer again');
  assert.equal(almEvGo(fe, 'aaaa1111', 'u1', false, T0).n, ALM_GO_MAX - 1);
});

/* a stand-in for Firestore's transactions, and the region's ops on it */
function fakeDb() {
  const docs = new Map();
  const snap = path => ({ exists: docs.has(path), get: k => (docs.get(path) || {})[k], data: () => docs.get(path) });
  const tx = { get: async ref => snap(ref.path), set: (ref, v) => { docs.set(ref.path, plain(v)); } };
  return { docs, doc: path => ({ path }), runTransaction: fn => fn(tx) };
}
const refused = code => e => e && e.details && e.details.code === code;
test('the region’s events: its Delegate and cabinet post them, its nations answer', async () => {
  const db = fakeDb(), nations = { del: { reg: 'meridian', name: 'Pavonia' }, her: { reg: 'meridian', name: 'Ostrel' }, pl: { reg: 'meridian', name: 'Valdoria' }, far: { reg: 'saffron', name: 'Far' } };
  const eligibility = async (tx, who) => ({ n: nations[who.uid] });
  const officersOf = async reg => reg === 'meridian' ? ['del', 'her'] : [];
  const op = (uid, d) => almEvents(db, { uid }, d, { officersOf, eligibility });
  assert.ok(isAlmEvOp('rgEvent') && isAlmEvOp('rgEventGo') && !isAlmEvOp('alEvent'));
  const at = Date.now() + 2 * HR;
  await assert.rejects(op('pl', { op: 'rgEvent', t: 'Fair', at }), refused('alm_not_officer'));
  await assert.rejects(op('far', { op: 'rgEvent', t: 'Fair', at }), refused('alm_not_officer'));
  const r = await op('her', { op: 'rgEvent', t: 'Region fair', l: 'At the capital', at });
  assert.equal(r.reg, 'meridian'); assert.equal(db.docs.get('almRegion/meridian').e[0].nm, 'Ostrel');
  assert.equal((await op('pl', { op: 'rgEventGo', i: r.i, on: true })).n, 1);
  await assert.rejects(op('far', { op: 'rgEventGo', i: r.i, on: true }), refused('alm_event'), 'another region’s nation has no such event');
  await assert.rejects(op('del', { op: 'rgEvent', t: '', at }), refused('alm_event'));
  await op('del', { op: 'rgEvent', i: r.i, t: 'Region fair, moved', at: at + HR });
  assert.ok(db.docs.get('almRegion/meridian').e[0].p.pl, 'answers stay through a change');
  assert.deepEqual((await op('del', { op: 'rgEvent', i: r.i, del: true })).e, []);
});

test('the server’s pieces are wired: the civic ops, the officers, the rules', () => {
  const civic = src('functions/civic.js');
  assert.match(civic, /if \(isAlmEvOp\(d\.op\)\) return almEvents\(db, who, d, \{ officersOf: reg => regionOfficers\(db, reg\), eligibility \}\);/);
  assert.match(civic, /!isAllianceOp\(op\) && !isAlmEvOp\(op\)/, 'the ops are known');
  assert.match(civic, /return \[D\.id, c\.v, c\.e, c\.h\]\.filter/, 'the Delegate, the Vice-Delegate, the Envoy and the Herald');
  const al = src('functions/alliances.js');
  assert.match(al, /async function alEvent\(db, who, d\) \{[\s\S]{0,200}mayDo\(A, who\.uid, 'pin'\);/, 'those who pin the orders: the leader, the Second, the Herald');
  assert.match(al, /async function alEventGo\(db, who, d\) \{[\s\S]{0,200}need\(A, who\.uid, 'm'\);/, 'any member');
  assert.match(al, /alPlanJoin, alEvent, alEventGo,/);
  const rules = src('firestore.rules');
  assert.match(rules, /match \/almRegion\/\{reg\} \{ allow read: if true; allow write: if false; \}/);
  assert.match(rules, /match \/priv\/\{doc\} \{\n\s+allow read: if isAdmin\(\) \|\| signedIn\(\) && request\.auth\.uid in get\(\/databases\/\$\(database\)\/documents\/alliances\/\$\(aid\)\)\.data\.mem;/, 'an alliance’s events: its members alone');
});

/* ── the game ── */
const game = gameSource();
const PART = game.slice(game.indexOf('/* ───────── The Almanac, round two, part 2'), game.indexOf("for(const [k,v] of Object.entries({'I’ll be there'"));
function fn(name) {
  const start = PART.indexOf('function ' + name + '('); assert.ok(start >= 0, name);
  let i = PART.indexOf('{', start), depth = 0;
  for (; i < PART.length; i++) { if (PART[i] === '{') depth++; else if (PART[i] === '}' && --depth === 0) break; }
  return PART.slice(start, i + 1);
}
test('what the game reads is made safe', () => {
  const ctx = vm.createContext({});
  vm.runInContext(fn('almEvClean') + ';this.f=almEvClean;', ctx);
  const r = plain(ctx.f([{ i: 'aaaa1111', t: 'Fair', at: T0, p: { u1: 1 }, nm: 'Pavonia', l: 5 }, { i: '<x>', t: 'bad', at: T0 }, { i: 'bbbb2222', t: 'no time' }, null]));
  assert.deepEqual(r, [{ i: 'aaaa1111', t: 'Fair', l: '', at: T0, by: '', nm: 'Pavonia', p: { u1: 1 } }]);
});
test('the game’s pieces are wired: one read each, no listener; the rows, the answer, the form', () => {
  assert.match(PART, /read\('almRegion\/'\+reg\)/); assert.match(PART, /read\('alliances\/'\+al\.id\+'\/priv\/events'\)/);
  assert.ok(!/almRegion\/[^\n]*onSnapshot|priv\/events'\)\.onSnapshot/.test(game), 'no listener');
  assert.match(PART, /ALM_KINDS\.push\(\['alev',[^\]]+,'alliance',1\],\['rgev',[^\]]+,'region',0\]\)/, 'alliance events ring by default, the region’s when answered');
  assert.match(PART, /if\(on&&!almOn\(x\)\)almBell\(k\);/, 'answering rings the row’s bell');
  assert.match(PART, /rgcCivic\(R\.w==='al'\?\{op:'alEventGo',aid:R\.id,i:R\.i,on\}:\{op:'rgEventGo',i:R\.i,on\}\)/);
  assert.match(PART, /ky:\(w==='al'\?'alev:':'rgev:'\)\+id\+':'\+r\.i/, 'the chat card rings the same row for its readers');
  assert.match(PART, /function almAlOfficer\(A\)\{try\{return alMay\(A,myId\(\),'pin'\);/, 'the game asks the same duty');
  assert.match(game, /data-alm-form="own"[\s\S]{0,400}\$\{almFormWho\(E\)\}/, 'Who sees it sits in the Almanac’s own form');
  assert.match(game, /if\(!E\|\|!S\.nation\|\|E\.w\)return;almOwnLoad\(\);/, 'an event is not saved as a date of one’s own');
});
