// The first read of one's own nation (src/shim.js, getNation, ownRead): its three documents, the shared half and both
// private halves, are asked at once from the server, not one after another (three trips to Europe; Firebase
// Performance, 28 Nov 2026: 4.2 s in Mexico at the 75th percentile), and outside a transaction when the record's save
// stamps (xt, pt, functions/civic.js) agree with the halves (Initium Maxima idea 9). Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';

const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const fns = new Map();
(function walk(n) { if (!n || typeof n !== 'object') return; if (n.type === 'FunctionDeclaration') fns.set(n.id.name, shim.slice(n.start, n.end)); for (const [k, v] of Object.entries(n)) if (k !== 'start' && k !== 'end' && v && typeof v === 'object') walk(v); })(parse(shim, { ecmaVersion: 'latest' }));

function page(docs, { fail = false } = {}) {
  let flying = 0, most = 0, commits = 0, plain = 0;
  const asked = [], sources = [], A = { uid: 'player', raceAt: {} };
  const snap = path => ({ id: path.split('/')[1], exists: docs.has(path), data: () => docs.get(path) });
  const later = (path, v) => { asked.push(path); flying++; most = Math.max(most, flying); return new Promise(res => setTimeout(() => { flying--; res(v); }, 5)); };
  A.fs = { doc: path => ({ path, get: o => { plain++; sources.push(o && o.source); return fail ? Promise.reject(new Error('offline')) : later(path, snap(path)); } }),
    runTransaction: async f => { const r = await f({ get: ref => later(ref.path, snap(ref.path)) }); commits++; return r; } };
  const traces = [];
  const c = vm.createContext({ A, PF: {}, performance, perfTrace: (n, t0, ms, m, a) => traces.push(a), isObj: v => !!v && typeof v === 'object' && !Array.isArray(v), num: v => typeof v === 'number' ? v : 0,
    snapOf: s => ({ id: s.id, exists: s.exists, data: s.data }), decode: (col, d) => JSON.parse(d.j), joinNation: (n, x, o) => ({ ...n, ...(x || {}), ...(o || {}) }),
    pviewing: () => false, SS: { get: () => '' }, SS_PVIEW: 'pv', Promise, setTimeout, Number });
  vm.runInContext("var OWN = { via: '', drops: 0, dropping: null };\n" + ['ownFits', 'ownRead', 'getNation'].map(n => fns.get(n)).join('\n'), c);
  return { read: uid => c.getNation(uid), asked, sources, most: () => most, commits: () => commits, plain: () => plain, via: () => c.OWN.via, traces, OWN: c.OWN, docs };
}
const stamped = (xt, pt, extra = {}) => new Map([['nations/player', { name: 'Peakland', updatedAt: 9, xt, pt }], ['nationx/player', { j: '{"inbox":[1]}', t: 7, ...extra.x }], ['nationp/player', { j: '{"notes":"mine"}', t: 9, ...extra.p }]]);

test('one\'s own nation: its three documents asked at once from the server, no transaction when the save stamps agree', async () => {
  const P = page(stamped(7, 9)), s = await P.read('player');
  assert.deepEqual([...P.asked].sort(), ['nationp/player', 'nations/player', 'nationx/player']);
  assert.equal(P.most(), 3, 'all three were in flight together');
  assert.deepEqual(P.sources, ['server', 'server', 'server'], 'from the server, never this browser\'s cache');
  assert.equal(P.commits(), 0, 'no transaction, so no commit trip');
  assert.equal(P.via(), 'fast');
  assert.deepEqual(s.data(), { name: 'Peakland', updatedAt: 9, xt: 7, pt: 9, inbox: [1], notes: 'mine' });
  assert.equal(P.traces[0].via, 'fast', 'the nation_load trace says which way it went');
});

test('a half another save changed in between, either way round, is read again in the transaction', async () => {
  for (const [docs, why] of [[stamped(7, 9, { x: { t: 12 } }), 'the half is newer than the record'], [stamped(11, 9), 'the record is newer than the half']]) {
    const P = page(docs), s = await P.read('player');
    assert.equal(P.commits(), 1, why); assert.equal(P.via(), 'mixed', why);
    assert.equal(P.asked.length, 6, 'three plain reads, then three in the transaction');
    assert.equal(s.exists, true);
  }
});

test('a record without stamps (saved before them, or by the game\'s own transaction) is read in the transaction', async () => {
  const docs = stamped(7, 9); docs.set('nations/player', { name: 'Oldland', updatedAt: 5 });
  const P = page(docs); await P.read('player');
  assert.equal(P.via(), 'nostamp'); assert.equal(P.commits(), 1);
});

test('when the plain reads fail, the transaction is tried as before', async () => {
  const P = page(stamped(7, 9), { fail: true }), s = await P.read('player');
  assert.equal(P.via(), 'error'); assert.equal(P.commits(), 1); assert.equal(s.exists, true);
});

test('a nation with no private halves yet, or none at all, reads as before', async () => {
  const P = page(new Map([['nations/player', { name: 'Newland', updatedAt: 3, xt: 0, pt: 0 }]])), s = await P.read('player');
  assert.equal(s.exists, true); assert.deepEqual(s.data(), { name: 'Newland', updatedAt: 3, xt: 0, pt: 0 });
  assert.equal(P.via(), 'fast', 'no halves and stamps of 0 agree');
  const none = page(new Map());
  assert.equal((await none.read('player')).exists, false); assert.equal(none.via(), 'fast'); assert.equal(none.commits(), 0);
  const orphan = page(new Map([['nationx/player', { j: '{}', t: 4 }]]));
  await orphan.read('player'); assert.equal(orphan.via(), 'mixed', 'a half without its record: the transaction decides');
});

test('the page removing its own record while it is read: the read is done again once the deletion has settled', async () => {
  const P = page(stamped(7, 9)), going = P.read('player');
  /* dropNation (switching a guest to an account) starts while the three reads are on their way, and lands after them */
  let settle; P.OWN.drops++; P.OWN.dropping = new Promise(r => { settle = r; });
  await new Promise(r => setTimeout(r, 20));
  for (const k of ['nations/player', 'nationx/player', 'nationp/player']) P.docs.delete(k);
  settle();
  const s = await going;
  assert.equal(s.exists, false, 'the record from before the deletion is not taken');
  assert.equal(P.asked.length, 6, 'read once before, once after');
  assert.equal(P.via(), 'fast');
});
