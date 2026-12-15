// A nation is saved as three documents (src/shim.js, splitNation): the shared half (nations/), the private half
// (nationx/) and the own half (nationp/). Each is held to its own limit (nationFits): the shared half to 700,000
// characters, as the server takes it (functions/civic.js, saveInput), and each private half to 750,000, as the rules
// (validPrivate) and the server (PRIVATE_MAX) take them. The whole record was once held to 700,000, from before the
// split: a nation past that in all, each document well within its limit, was refused at every save, from the first
// one on opening the game ("Your nation has grown too large to save to the region", VIT-S1ZJR, 15 Dec 2026).
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';

const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const game = readFileSync(new URL('../game/parts/js/0410-state-storage.js', import.meta.url), 'utf8');
const plain = x => JSON.parse(JSON.stringify(x));
const fns = new Map();
(function walk(n) { if (!n || typeof n !== 'object') return; if (n.type === 'FunctionDeclaration') fns.set(n.id.name, shim.slice(n.start, n.end)); for (const [k, v] of Object.entries(n)) if (k !== 'start' && k !== 'end') { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') walk(v); } })(parse(shim, { ecmaVersion: 'latest' }));
/* the limits and the key tables as the shim has them, with the real splitNation */
const limits = shim.match(/  var MAX_JSON = \d+;/)[0] + '\n' + shim.match(/  var MAX_HALF = \d+;/)[0];
const tables = shim.slice(shim.indexOf('  var NX_KEYS = {}, NX_PP'), shim.indexOf('  function splitNation('));

/* the game's own transaction (saveV1), as test/save-landed.test.mjs drives it; docs: what Firestore holds */
function adapter() {
  const docs = new Map(), A = { admin: false, raceAt: {}, saveV1: true };
  A.fs = { doc: path => ({ path }), runTransaction: async f => {
    const writes = [];
    const r = await f({ get: async ref => ({ exists: docs.has(ref.path), data: () => docs.get(ref.path) }), set: (ref, d) => writes.push([ref.path, plain(d)]), delete: ref => writes.push([ref.path, null]) });
    for (const [p, d] of writes) if (d === null) docs.delete(p); else docs.set(p, d);
    return r;
  } };
  const c = vm.createContext({ A, E: {}, performance, BOOT_AT: 1, serverTime: () => 1, num: v => typeof v === 'number' && Number.isFinite(v) ? v : 0, str: (v, max) => typeof v === 'string' ? v.slice(0, max) : '',
    isObj: v => !!v && typeof v === 'object' && !Array.isArray(v), parse: s => { try { return JSON.parse(s); } catch (e) { return null; } }, millis: () => 1,
    mapError: e => { const out = new Error(e.message); out.code = e.code; return out; },
    call: async (name, d) => ({ ...d.record, permit: 'permit-1' }), setTimeout: () => {}, L: { get: () => null, set() {} }, LS_CARRY: 'edictum.carry',
    window: { dispatchEvent() {} }, Event: class {}, recoveryCheck: () => {}, spaceText: () => null, activeUntil: (d, t) => t, raceKeys: () => [], isGuest: () => false });
  vm.runInContext([limits, tables, ...['splitNation', 'nationFits', 'mapVer', 'encode', 'revision', 'saveNation'].map(n => fns.get(n))].join('\n'), c);
  return { c, docs, save: d => c.saveNation('player', d) };
}
/* a long-played nation: a shared half (cities), a private half (lore, the National Chronicle's) and an own half (dm, the
   letters), each of the given number of characters or so */
const nation = (shared, priv, own, more = {}) => ({ name: 'Valdoria', reg: 'meridian', updatedAt: 1000, pop: 5, claims: [], _rev: 0,
  cities: ['c'.repeat(shared)], lore: ['l'.repeat(priv)], dm: { a: 'd'.repeat(own) }, ...more });

test('a nation past 700,000 characters in all is saved, each of its three documents within its own limit', async () => {
  const { c, docs, save } = adapter(), n = nation(420000, 220000, 160000);
  assert.ok(JSON.stringify(n).length > 700000, 'the whole record is past the old limit');
  assert.doesNotThrow(() => c.encode('nations', n), 'the whole record is no longer held to the shared half\'s limit');
  await save(n);
  const pub = JSON.parse(docs.get('nations/player').j), ext = JSON.parse(docs.get('nationx/player').j), own = JSON.parse(docs.get('nationp/player').j);
  assert.equal(pub.cities[0].length, 420000, 'the shared half is saved');
  assert.equal(ext.lore[0].length, 220000, 'the private half is saved');
  assert.equal(own.dm.a.length, 160000, 'the own half is saved');
  assert.ok(!('lore' in pub) && !('dm' in pub), 'and the shared half holds neither');
});

test('a half past its own limit is refused, named with its largest fields, and nothing is written', async () => {
  for (const [n, part, field] of [
    [nation(700100, 1000, 1000), 'shared', 'cities'],
    [nation(1000, 750100, 1000), 'private', 'lore'],
    [nation(1000, 1000, 750100), 'own', 'dm']
  ]) {
    const { docs, save } = adapter();
    const e = await save(n).then(() => null, e => e);
    assert.ok(e, part + ': refused');
    assert.equal(e.code, 'too_large', part + ': as too_large, which the game tells the player about');
    assert.match(e.message, new RegExp('^This nation’s ' + part + ' half is too large to save \\(\\d+ characters; largest: ' + field + ' \\d+'), part + ': names the half and its largest field');
    assert.equal(docs.size, 0, part + ': nothing written');
  }
});

test('the limits are the ones the server and the rules hold the documents to', () => {
  const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8'), rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  const shared = +shim.match(/var MAX_JSON = (\d+);/)[1], half = +shim.match(/var MAX_HALF = (\d+);/)[1];
  assert.equal(shared, +civic.match(/p\.j\.length > (\d+)/)[1], 'the shared half: functions/civic.js, saveInput');
  assert.equal(half, +civic.match(/const PRIVATE_MAX = (\d+)/)[1], 'each private half: functions/civic.js, PRIVATE_MAX');
  const vp = rules.slice(rules.indexOf('function validPrivate('), rules.indexOf('match /nationx/'));
  assert.equal(half, +vp.match(/d\.j\.size\(\) <= (\d+)/)[1], 'each private half: firestore.rules, validPrivate');
});

test('a save still too large goes with the player\'s bug report, which half and its largest fields', () => {
  const at = game.indexOf('function handleWriteError(e){'), src = game.slice(at, game.indexOf('\n}\n', at) + 2);
  const errs = [], toasts = [];
  const c = vm.createContext({ bgErr: (m, where) => errs.push([m, where]), toast: m => toasts.push(m), publishSync() {}, render() {}, regionControls() {}, S: {} });
  vm.runInContext(src, c);
  c.handleWriteError({ code: 'too_large', message: 'This nation’s shared half is too large to save (700100 characters; largest: cities 700004).' });
  assert.deepEqual(errs, [['This nation’s shared half is too large to save (700100 characters; largest: cities 700004).', 'save']]);
  assert.equal(toasts.length, 1);
  assert.match(toasts[0], /too large to save to the region/);
});
