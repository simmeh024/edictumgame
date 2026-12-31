// A nation is saved as three documents (src/shim.js, splitNation): the shared half (nations/), the private half
// (nationx/) and the own half (nationp/). Each is held to its own limit (nationFits): the shared half to 3,000,000
// characters, as the server takes it (functions/civic.js, saveInput), which holds it to 750,000 bytes once packed
// (docs/nation-size.md; 700,000 characters until 25 Dec 2026), and each private half to 750,000, as the rules
// (validPrivate) and the server (PRIVATE_MAX) take them. The whole record was once held to 700,000, from before the
// split: a nation past that in all, each document well within its limit, was refused at every save, from the first
// one on opening the game ("Your nation has grown too large to save to the region", VIT-S1ZJR, 15 Dec 2026).
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { parse } from 'acorn';
import { deflateNation, sizeMark, NATION_CHARS, NATION_PACKED, HALF_CHARS } from '../functions/nationtext.js';
import { gameSource } from '../game/source.mjs';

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
    [nation(3000100, 1000, 1000), 'shared', 'cities'],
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
  assert.equal(shared, NATION_CHARS, 'the shared half: functions/nationtext.js, NATION_CHARS');
  assert.ok(/p\.j\.length > NATION_CHARS/.test(civic) && /unzipText\(d\.record\.jz, NATION_CHARS\)/.test(civic), 'which functions/civic.js holds a save to, packed or not');
  assert.equal(half, HALF_CHARS, 'each private half: functions/nationtext.js, HALF_CHARS');
  assert.ok(/const PRIVATE_MAX = HALF_CHARS/.test(civic), 'which functions/civic.js holds a save to');
  assert.equal(+rules.match(/d\.z\.size\(\) <= (\d+)/)[1], NATION_PACKED, 'the packed shared half: firestore.rules, validNation');
  assert.ok(NATION_PACKED + 20000 < 1048576 && HALF_CHARS < 1048576, 'and a document holds 1 MiB');
  const vp = rules.slice(rules.indexOf('function validPrivate('), rules.indexOf('match /nationx/'));
  assert.equal(half, +vp.match(/d\.j\.size\(\) <= (\d+)/)[1], 'each private half: firestore.rules, validPrivate');
});

test('a save still too large goes with the player\'s bug report, which half and its largest fields', () => {
  const at = game.indexOf('function handleWriteError(e){'), src = game.slice(at, game.indexOf('\n}\n', at) + 2);
  const errs = [], toasts = [];
  const c = vm.createContext({ bgErr: (m, where) => errs.push([m, where]), toast: m => toasts.push(m), publishSync() {}, render() {}, regionControls() {}, S: {}, unkept: false });
  vm.runInContext(src, c);
  c.handleWriteError({ code: 'too_large', message: 'This nation’s shared half is too large to save (700100 characters; largest: cities 700004).' });
  assert.deepEqual(errs, [['This nation’s shared half is too large to save (700100 characters; largest: cities 700004).', 'save']]);
  assert.equal(toasts.length, 1);
  assert.match(toasts[0], /too large to save to the region/);
});

/* ── room for good (25 Dec 2026, docs/nation-size.md) ── */
const src = gameSource(), num = re => { const m = src.match(re); assert.ok(m, String(re)); return +m[1]; };
let seed = 1; const rnd = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
const seal = () => crypto.randomBytes(64).toString('base64url'), T0 = Date.UTC(2026, 10, 10), when = () => T0 + rnd(2e9) * 4;
/* a nation with every part that has a limit at that limit, its land and its times as random as a player's: cap captured hexes,
   as the server keeps them (functions/conq-keep.js), or signed, as they were until 1 January 2027 and are until first saved */
function largest(cap, signed = false) {
  const claims = num(/\nconst CLAIM_MAX=(\d+);/), blocks = num(/const BLK_MAX=(\d+)/), routes = num(/MP_NET_MAX=(\d+)/) * 2, cities = 80 + num(/CQ_MAX=(\d+)/) + 12 * num(/CQ_LV=(\d+)/);
  const kinds = Array.from({ length: 60 }, (_, i) => 'building' + i), ids = Array.from({ length: 40 }, () => crypto.randomBytes(21).toString('base64url'));
  /* the alphabets a nation keeps and those it wrote in before share one limit (SCR_ROOM, docs/script-studio.md) */
  const script = num(/SCR_ROOM=(\d+)/), ciphers = num(/CBK_KEEP=(\d+)/);
  return { name: 'Valdoria', reg: 'meridian', bulk: crypto.randomBytes(60000).toString('base64url'),
    scrV: [{ nm: 'Alphabet', t: when(), c: crypto.randomBytes(Math.floor(script * .74)).toString('base64url') }], cb: { n: 99999, l: Array.from({ length: ciphers }, () => crypto.randomBytes(5).toString('hex').slice(0, 7)) },
    claims: Array.from({ length: claims }, (_, i) => ({ c: i * 3 + rnd(3), t: when() })),
    conq: Array.from({ length: cap }, () => ({ c: rnd(220000), t: when(), d: ids[rnd(40)], pp: rnd(30000) / 1e4, ...(signed ? { s2: seal(), s3: seal() } : { ok: 1 }) })),
    cities: Array.from({ length: cities }, (_, i) => ({ id: 'c' + i, c: rnd(40000), nm: 'City ' + crypto.randomBytes(5).toString('hex'), t: when(), b: Array.from({ length: blocks }, () => ({ k: kinds[rnd(60)], s: when(), d: when(), l: rnd(4) })) })),
    infra: Array.from({ length: routes }, (_, i) => ({ id: 'r' + i, reg: 'meridian', k: 'rail', t: when(), a: rnd(40000), b: rnd(40000), path: Array.from({ length: 14 }, () => rnd(40000)) })) };
}
test('a nation with everything at its limit and 25,000 captured hexes still fits, and 2,500 before they are checked', () => {
  for (const [cap, signed] of [[0], [2500], [25000], [2500, true]]) {
    const j = JSON.stringify(largest(cap, signed)), z = deflateNation(j).length;
    assert.ok(j.length <= NATION_CHARS, `${cap} captured: ${j.length} characters of ${NATION_CHARS}`);
    assert.ok(z <= NATION_PACKED, `${cap} captured: ${z} packed of ${NATION_PACKED}`);
  }
});

test('the first seal of a conquest is not kept once the second is there, and an older one keeps it', () => {
  const at = src.indexOf('const conqLean='), fn = src.slice(at, src.indexOf('\n', src.indexOf('function dedupeConq(', at)));
  const { conqLean, dedupeConq } = new Function(`const SEAL2_AT=${T0},refV2=e=>e.t>=SEAL2_AT;${fn};return {conqLean,dedupeConq};`)();
  const late = { c: 5, t: T0 + 1, d: 'x', s: 'first', s2: 'second', pp: 1, s3: 'third' }, old = { c: 6, t: T0 - 1, s: 'first', s2: 'second' }, one = { c: 7, t: T0 + 2, d: 'x', s: 'first' };
  assert.deepEqual(conqLean(late), { c: 5, t: T0 + 1, d: 'x', s2: 'second', pp: 1, s3: 'third' });
  assert.equal(late.s, 'first', 'the entry handed in is left as it is');
  assert.equal(conqLean(old), old); assert.equal(conqLean(one), one, 'nor is one without its second seal touched');
  assert.deepEqual(dedupeConq([late, old, one]).map(e => [e.c, e.s]), [[6, 'first'], [5, undefined], [7, 'first']]);
});

test('each mark on the way to the limit is told once, as the nation passes it', () => {
  const M = 1000;
  assert.equal(sizeMark(400, 499, M), 0); assert.equal(sizeMark(499, 500, M), 0.5); assert.equal(sizeMark(500, 600, M), 0, 'not again at the next save');
  assert.equal(sizeMark(600, 700, M), 0.7); assert.equal(sizeMark(0, 900, M), 0.85, 'the furthest one alone'); assert.equal(sizeMark(900, 840, M), 0, 'nor when it shrinks');
});

test('a war of 30 captured hexes a day takes years to fill a nation, not weeks', () => {
  const size = (n, signed) => deflateNation(JSON.stringify(largest(n, signed))).length, a = size(1000), b = size(3000), hex = (b - a) / 2000, was = (size(3000, true) - size(1000, true)) / 2000;
  assert.ok(hex < 20, `${hex} bytes a hex`); assert.ok(was > 6 * hex, `${was} with signatures`);
  assert.ok((NATION_PACKED - size(0)) / (hex * 30) > 365 * 2, 'at 30 a day, the pace of the largest war so far: more than two years');
});
