// The army ledger (functions/ca-ledger.js, docs/ca-ledger.md; #789; ideas 431 and 108): entries sealed by the server,
// unit counts worked out from them alone, and nothing written in a real region before ca1 goes live. This checks that:
//   - every kind is checked and cut to its fields, and anything malformed is refused (ca_ledger_bad), the whole seal;
//   - the counts follow built + bought + received − lost − sold − given − disbanded ± refits, per model and mark, and
//     nothing takes away more units than there are (ca_ledger_short);
//   - the head keeps the latest levels, and the records stay in the pages;
//   - every entry is sealed in a chain, and ledgerVerify catches an entry changed, dropped, moved or added, and a head
//     that does not match its entries;
//   - entries go 500 to a page, the time never steps back, and the documents stay small;
//   - a seal is refused outside the Forbidden Reach while ca1 is off;
//   - the rules let no client write it, and it goes with a nation that is gone or reset.
// The store on the emulators: test/ca-ledger-store.test.mjs (test:admin); the rules: test/ca-ledger-rules.test.mjs.
//   node --test test/ca-ledger.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../functions/ca-ledger.js';
import { caPartsOf, CA_OPS, CA_FIELDS } from '../functions/ca-gate.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const code = e => e && e.details && e.details.code;
const seal = (head, entries, now = 1000, o = 'test') => L.ledgerNext(head, entries, { now, o });
const built = (c = 40, m = 't1', mk = 1) => ({ k: 'build', m, mk, c });

test('the kinds: units, refits, levels and records, each added and never renamed', () => {
  assert.deepEqual(Object.keys(L.LEDGER_KINDS), ['build', 'buy', 'get', 'lose', 'desert', 'sell', 'give', 'disband', 'refit', 'base', 'bld', 'post', 'mine', 'charge', 'upgrade', 'phase', 'course', 'edict', 'div', 'ready', 'cmd', 'drill', 'order', 'casus', 'war', 'cease', 'stand', 'refund']);
  assert.ok(Object.isFrozen(L.LEDGER_KINDS) && Object.values(L.LEDGER_KINDS).every(Object.isFrozen));
  for (const [k, K] of Object.entries(L.LEDGER_KINDS)) {
    assert.ok(['unit', 'refit', 'level', 'record'].includes(K.type), k);
    if (K.type === 'unit') assert.ok(Object.prototype.hasOwnProperty.call(L.LEDGER_COUNTERS, K.ctr), k + ' moves a counter');
    assert.ok(typeof K.n === 'string' && K.n.length > 2, k + ' has a name');
  }
  /* every counter is one kind's, and the refits have the last two */
  const used = Object.values(L.LEDGER_KINDS).filter(K => K.ctr).map(K => K.ctr).concat(['ri', 'ro']).sort();
  assert.deepEqual(used, Object.keys(L.LEDGER_COUNTERS).sort());
  assert.equal(L.LEDGER_PAGE, 500); assert.equal(L.LEDGER_BATCH, 100); assert.equal(L.LEDGER_PART, 'ca1');
});

test('the counts: built + bought + received − lost − sold − given − disbanded ± refits, per model and mark', () => {
  const x = seal(null, [
    built(40), { k: 'buy', m: 't1', mk: 1, c: 10, r: 'sale-1' }, { k: 'get', m: 't1', mk: 1, c: 5, r: 'aid-1' },
    { k: 'lose', m: 't1', mk: 1, c: 7, r: 'battle-1' }, { k: 'sell', m: 't1', mk: 1, c: 3, r: 'sale-2' }, { k: 'give', m: 't1', mk: 1, c: 2, r: 'aid-2' },
    { k: 'disband', m: 't1', mk: 1, c: 1 }, { k: 'refit', m: 't1', mk: 1, to: 2, c: 12 }, built(9, 'inf', 3),
  ]);
  assert.equal(L.ledgerCount(x.head, 't1', 1), 40 + 10 + 5 - 7 - 3 - 2 - 1 - 12);
  assert.equal(L.ledgerCount(x.head, 't1', 2), 12);
  assert.equal(L.ledgerCount(x.head, 'inf', 3), 9);
  assert.equal(L.ledgerCount(x.head, 't1', 9), 0);
  assert.equal(L.ledgerCount(x.head, 'nothing', 1), 0);
  assert.deepEqual(J(L.ledgerCounts(x.head)), { t1: { 1: 30, 2: 12 }, inf: { 3: 9 } });
  assert.deepEqual(J(x.head.u.t1['1']), { b: 40, y: 10, g: 5, l: 7, s: 3, a: 2, d: 1, ro: 12 }, 'the counters, as stored');
  /* a model or mark with nothing left keeps its counters (the history), and counts 0 */
  const y = seal(x.head, [{ k: 'lose', m: 'inf', mk: 3, c: 9 }]);
  assert.equal(L.ledgerCount(y.head, 'inf', 3), 0);
  assert.deepEqual(J(L.ledgerCounts(y.head)), { t1: { 1: 30, 2: 12 } });
  /* the head read back from Firestore has string keys for marks: the same answers */
  const back = J(y.head);
  assert.equal(L.ledgerCount(back, 't1', 1), 30); assert.equal(L.ledgerCount(back, 't1', '1'), 30);
});

test('nothing takes away more units than there are, and one bad entry seals none', () => {
  const x = seal(null, [built(10)]);
  for (const e of [{ k: 'lose', m: 't1', mk: 1, c: 11 }, { k: 'sell', m: 't1', mk: 1, c: 11, r: 's' }, { k: 'give', m: 't1', mk: 1, c: 11, r: 'a' },
    { k: 'disband', m: 't1', mk: 1, c: 11 }, { k: 'refit', m: 't1', mk: 1, to: 2, c: 11 }, { k: 'lose', m: 't1', mk: 2, c: 1 }, { k: 'lose', m: 'zz', mk: 1, c: 1 }])
    assert.throws(() => seal(x.head, [e]), e2 => code(e2) === 'ca_ledger_short' && e2.code === 'failed-precondition', JSON.stringify(e));
  /* the whole seal refused: the first entry would have fitted */
  assert.throws(() => seal(x.head, [{ k: 'lose', m: 't1', mk: 1, c: 6 }, { k: 'lose', m: 't1', mk: 1, c: 6 }]), e => code(e) === 'ca_ledger_short' && /entry 2/.test(e.message));
  assert.equal(L.ledgerCount(x.head, 't1', 1), 10, 'the head given in is left as it was');
  assert.equal(x.head.n, 1);
  assert.equal(L.ledgerCount(seal(x.head, [{ k: 'lose', m: 't1', mk: 1, c: 10 }]).head, 't1', 1), 0, 'all of them, but no more');
});

test('anything malformed is refused, the whole seal', () => {
  const ok = seal(null, [built(10)]).head;
  const bads = [null, 7, 'build', [], {}, { k: 'zz' }, { k: '__proto__' }, { k: 'constructor', m: 't1', mk: 1, c: 1 },
    { k: 'build', m: '', mk: 1, c: 1 }, { k: 'build', m: 'a b', mk: 1, c: 1 }, { k: 'build', m: 'x'.repeat(41), mk: 1, c: 1 }, { k: 'build', m: '__proto__', mk: 1, c: 1 },
    { k: 'build', m: 't1', mk: 0, c: 1 }, { k: 'build', m: 't1', mk: 1.5, c: 1 }, { k: 'build', m: 't1', mk: 1000, c: 1 }, { k: 'build', m: 't1', mk: '1', c: 1 },
    { k: 'build', m: 't1', mk: 1, c: 0 }, { k: 'build', m: 't1', mk: 1, c: -5 }, { k: 'build', m: 't1', mk: 1, c: 2.5 }, { k: 'build', m: 't1', mk: 1, c: 1e7 }, { k: 'build', m: 't1', mk: 1 },
    { k: 'buy', m: 't1', mk: 1, c: 1 }, { k: 'get', m: 't1', mk: 1, c: 1 }, { k: 'sell', m: 't1', mk: 1, c: 1 }, { k: 'give', m: 't1', mk: 1, c: 1 },
    { k: 'buy', m: 't1', mk: 1, c: 1, r: 'a b' }, { k: 'refit', m: 't1', mk: 1, c: 1 }, { k: 'refit', m: 't1', mk: 1, to: 1, c: 1 },
    { k: 'base', x: 'b1' }, { k: 'base', x: 'b1', v: -1 }, { k: 'base', x: 'b1', v: 'two' }, { k: 'base', v: 2 }, { k: 'base', x: '__proto__', v: 1 },
    { k: 'edict', x: 'e1' }, { k: 'edict', x: 'e1', v: 'a long outcome with spaces' }, { k: 'upgrade', x: 's1', v: 2, m: 'a b' }];
  for (const e of bads) assert.throws(() => seal(ok, [built(1), e]), x => code(x) === 'ca_ledger_bad' && x.code === 'invalid-argument', JSON.stringify(e));
  for (const [entries, o] of [[[], 'test'], [null, 'test'], [Array(101).fill(built(1)), 'test'], [[built(1)], ''], [[built(1)], undefined], [[built(1)], 'two words'], [[built(1)], '1st']])
    assert.throws(() => L.ledgerNext(ok, entries, { now: 1, o }), x => code(x) === 'ca_ledger_bad', JSON.stringify([entries && entries.length, o]));
  assert.equal(seal(ok, Array(100).fill(built(1))).head.n, 101, 'a hundred at a time');
  /* fields that are not the kind's are dropped, not stored */
  const s = seal(null, [{ ...built(1), extra: 'no', n: 99, t: 5, h: 'x', o: 'forged' }]).sealed[0];
  assert.deepEqual(Object.keys(s).sort(), ['c', 'h', 'k', 'm', 'mk', 'n', 'o', 't']);
  assert.equal(s.n, 1); assert.equal(s.t, 1000); assert.equal(s.o, 'test', 'the server says what sealed it');
});

test('levels are kept in the head, latest first and gone at 0; records stay in the pages', () => {
  let h = seal(null, [{ k: 'base', x: 'b1', v: 1 }, { k: 'base', x: 'b2', v: 3 }, { k: 'post', x: '412', v: 2 }, { k: 'mine', x: '413', v: 5 },
    { k: 'upgrade', x: 'armour', v: 2, m: 't1' }, { k: 'phase', x: 'div1', v: 'march' }, { k: 'course', x: 'div1', v: 'mountain' }, { k: 'edict', x: 'conscription', v: 'passed' }]).head;
  assert.deepEqual(J(h.lv), { base: { b1: 1, b2: 3 }, post: { 412: 2 }, mine: { 413: 5 } });
  h = seal(h, [{ k: 'base', x: 'b1', v: 2 }, { k: 'mine', x: '413', v: 0 }, { k: 'charge', x: '9', v: 1 }]).head;
  assert.deepEqual(J(h.lv), { base: { b1: 2, b2: 3 }, post: { 412: 2 }, charge: { 9: 1 } }, 'raised, cleared and added');
  assert.deepEqual(J(h.u), {});
  h = seal(h, [{ k: 'base', x: 'b2', v: 0 }, { k: 'base', x: 'b1', v: 0 }]).head;
  assert.equal(h.lv.base, undefined, 'a kind with nothing left goes from the head');
});

test('every entry is sealed in a chain, and ledgerVerify catches whatever is changed', () => {
  const a = seal(null, [built(40), { k: 'lose', m: 't1', mk: 1, c: 5 }], 1000);
  const b = seal(a.head, [{ k: 'base', x: 'b1', v: 2 }, { k: 'refit', m: 't1', mk: 1, to: 2, c: 10 }], 2000);
  const all = [...a.sealed, ...b.sealed];
  assert.deepEqual(all.map(e => e.n), [1, 2, 3, 4]);
  assert.deepEqual(all.map(e => e.t), [1000, 1000, 2000, 2000], 'one time a seal');
  assert.ok(all.every(e => /^[0-9a-f]{16}$/.test(e.h)));
  assert.equal(new Set(all.map(e => e.h)).size, 4);
  assert.equal(all[0].h, L.ledgerSealOf('', all[0]));
  assert.equal(all[3].h, L.ledgerSealOf(all[2].h, all[3]), 'each seal is the one before it, then the entry');
  assert.equal(L.ledgerSealOf('', { ...all[0] }), L.ledgerSealOf('', JSON.parse(JSON.stringify(all[0], Object.keys(all[0]).reverse()))), 'whatever the order of its keys');
  assert.deepEqual(L.ledgerVerify(b.head, all), { ok: true });
  assert.deepEqual(J(L.ledgerFold(all)), J(b.head), 'the head is exactly what the entries make');
  const broken = [
    ['an entry changed', all.map((e, i) => i === 0 ? { ...e, c: 400 } : e)],
    ['an entry dropped', all.filter((e, i) => i !== 1)],
    ['entries swapped', [all[0], all[2], all[1], all[3]]],
    ['an entry put in later', [...all.slice(0, 2), { ...all[1], n: 3 }, ...all.slice(2).map(e => ({ ...e, n: e.n + 1 }))]],
    ['the last one gone', all.slice(0, 3)],
    ['a time put back', all.map((e, i) => i === 2 ? { ...e, t: 500 } : e)],
  ];
  for (const [why, es] of broken) assert.equal(L.ledgerVerify(b.head, es).ok, false, why);
  /* a head that does not match: units added past the entries, a level, a page */
  for (const h of [{ ...b.head, u: { t1: { 1: { b: 4000 } } } }, { ...b.head, lv: {} }, { ...b.head, pn: 9 }, { ...b.head, n: 3 }])
    assert.equal(L.ledgerVerify(h, all).ok, false, JSON.stringify(h));
  assert.deepEqual(L.ledgerVerify(null, []), { ok: true }, 'no ledger, nothing to check');
});

test('500 entries to a page; the time never steps back; a head stays small', () => {
  let head = null, pages = new Map();
  for (let i = 0; i < 12; i++) {
    const x = seal(head, Array(100).fill(built(1)), 1000 + i);
    for (const [p, es] of x.pages) pages.set(p, (pages.get(p) || []).concat(es));
    head = x.head;
  }
  assert.equal(head.n, 1200);
  assert.deepEqual([...pages.keys()], [0, 1, 2]);
  assert.deepEqual([...pages.values()].map(es => es.length), [500, 500, 200]);
  assert.deepEqual([head.p, head.pn], [2, 200]);
  assert.equal(pages.get(1)[0].n, 501, 'a page starts where the one before it ended');
  /* one seal across a page's end writes both pages */
  const x = seal({ ...head, pn: 450 }, Array(100).fill(built(1)), 5000);
  assert.deepEqual(x.pages.map(([p, es]) => [p, es.length]), [[2, 50], [3, 50]]);
  /* the clock steps back: the entries keep the last time */
  const y = seal(head, [built(1)], 10);
  assert.equal(y.sealed[0].t, head.t);
  assert.equal(seal(head, [built(1)], 9e12).sealed[0].t, 9e12);
  /* small documents: forty models of five marks each, every counter set, is still a small head */
  let big = null;
  for (let m = 0; m < 40; m++) for (let mk = 1; mk <= 5; mk++) big = seal(big, [built(1000, 'model' + m, mk), { k: 'lose', m: 'model' + m, mk, c: 10 }, { k: 'refit', m: 'model' + m, mk, to: mk === 5 ? 1 : mk + 1, c: 5 }], 1).head;
  assert.ok(JSON.stringify(big).length < 40000, JSON.stringify(big).length + ' bytes');
  assert.ok(JSON.stringify(pages.get(0)).length < 60000, 'a full page of builds is ' + JSON.stringify(pages.get(0)).length + ' bytes');
});

test('a seal is refused outside the Forbidden Reach while ca1 is off', () => {
  for (const reg of DATA.regions.map(R => R.id)) {
    assert.throws(() => L.ledgerGate(reg, caPartsOf(null)), e => code(e) === 'ca_off' && e.code === 'failed-precondition', reg);
    assert.throws(() => L.ledgerGate(reg, caPartsOf({ parts: { ca2: true } })), e => code(e) === 'ca_off', reg + ' with another part on');
    L.ledgerGate(reg, caPartsOf({ parts: { ca1: true } }));
  }
  L.ledgerGate('forbidden', caPartsOf(null));
  assert.throws(() => L.ledgerGate('', caPartsOf(null)), e => code(e) === 'ca_off', 'no region');
  /* ledgerSeal checks it before it writes anything */
  const writes = [], tx = { set: (...a) => writes.push(a) };
  const H = { db: { doc: p => ({ path: p }) }, uid: 'u1', ref: { path: 'caLedger/u1' }, head: L.ledgerEmpty() };
  assert.throws(() => L.ledgerSeal(tx, H, { reg: 'meridian', parts: caPartsOf(null), o: 'test', entries: [built(1)] }), e => code(e) === 'ca_off');
  assert.equal(writes.length, 0);
  const sealed = L.ledgerSeal(tx, H, { reg: 'forbidden', parts: caPartsOf(null), o: 'test', entries: [built(3)], now: 7 });
  assert.equal(sealed.length, 1);
  assert.deepEqual(writes.map(w => w[0].path), ['caLedger/u1', 'caLedger/u1/p/0'], 'the head, then its page');
  assert.equal(H.head.n, 1, 'and keeps the new head for a second seal');
  /* the ledger adds no op and no field of a nation's record: the gate's registries are unchanged */
  assert.ok(!Object.values(CA_OPS).flat().some(op => /ledger/i.test(op)));
  assert.ok(!Object.values(CA_FIELDS).flat().some(f => /ledger/i.test(f)));
});

test('the rules let no client write it; it goes with a nation that is gone, and with a test nation reset', () => {
  const rules = read('firestore.rules'), m = rules.match(/match \/caLedger\/\{uid\} \{([\s\S]*?)\n    \}\n/);
  assert.ok(m, 'firestore.rules has caLedger');
  assert.equal((m[1].match(/allow write: if false;/g) || []).length, 2, 'the head and its pages');
  assert.doesNotMatch(m[1], /allow (create|update|delete)/);
  assert.equal((m[1].match(/allow read: if isSelf\(uid\) \|\| isAdmin\(\);/g) || []).length, 2);
  const idx = read('functions/index.js'), forget = idx.slice(idx.indexOf('async function forget(uid)'), idx.indexOf('async function forget(uid)') + 1500);
  assert.match(forget, /await ledgerForget\(db, uid\);/, 'the referee’s forget');
  assert.match(read('functions/fr-reset.js'), /await ledgerForget\(frDb\(\), r\.test\);/, 'the Reach’s reset');
  assert.ok(read('docs/ca-ledger.md').includes('## Reads and writes'), 'the docs give the reads and writes');
});
