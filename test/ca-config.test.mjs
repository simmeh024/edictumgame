// One server config for every Citadel Ares number (#785; functions/ca-config.js, functions/ca-config-core.js,
// functions/ca-config.json, game/parts/js/2026-12-12-ca-config.js, game/lazy/cacfg.js; docs/ca-config.md):
//   - the file is sound, a wrong entry is named, and no number players must not see has a value in this public repository;
//   - what a value of each kind may be, and every number given what an admin set;
//   - the game reads the same values as the server: its copy of valueError and effective answers the same, entry by entry;
//   - the game is given only the numbers players may see (build.py), and a part's document only what was set of those;
//   - the version follows the entries, whatever their order;
//   - the rules: one block, read where the part is on, written by no client; the server-only part has no rule at all;
//   - the game follows a part's document only while the part is on, and reads nothing of it in a real region;
//   - the portal's editor: what it lists, and what it sends for what was typed.
// The server's own ops (versions, the log, the Forbidden Reach's copy, sealed entries) are tried on the emulators in
// test/ca-config-admin.test.mjs, and the rules themselves in test/ca-rules.test.mjs.   npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import * as C from '../functions/ca-config-core.js';
import { CA_PARTS } from '../functions/ca-gate.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PART = read('game/parts/js/2026-12-12-ca-config.js'), LAZY = read('game/lazy/cacfg.js');
const json = v => JSON.parse(JSON.stringify(v));

/* one entry of each kind, beside the file's own, so every kind is tried whatever the file holds today */
const KINDS = {
  'try.int': { part: 'ca1', type: 'int', min: 1, max: 120, def: 10, label: 'An int' },
  'try.num': { part: 'ca2', type: 'num', min: 0, max: 1, label: 'A num' },
  'pax.try.bool': { part: 'pa1', type: 'bool', def: false, label: 'A bool' },
  'try.ints': { part: 'ca1', type: 'ints', min: 0, max: 100, len: [2, 4], rising: true, label: 'Ints' },
  'try.nums': { part: 'di1', type: 'nums', min: -1, max: 1, label: 'Nums', def: [0.5] },
  'try.secret': { part: 'ca1', type: 'num', min: 0, max: 5, secret: true, label: 'A secret' },
};
const ALL = { ...KINDS, ...C.ENTRIES };
const VALUES = [undefined, null, true, false, 0, 1, -1, 0.5, 1.5, 10, 120, 121, 1e6, 1e10, 2e10, NaN, Infinity, '10', [], [1], [1, 2], [2, 1], [1, 2, 3, 4, 5],
  [0.5, 0.25], [1e6, 2e6], [2e6, 1e6], [1e6, 1e6, 1e6, 1e6, 1e6, 1e6, 1e6], [1, '2'], {}, { a: 1 }];

/* the game's own functions, lifted out of its source (the game is one closure: nothing to import) */
function gameFns(src, names) {
  const ast = parse(src, { ecmaVersion: 'latest' }), out = [];
  for (const n of ast.body) if (n.type === 'FunctionDeclaration' && names.includes(n.id.name)) out.push(src.slice(n.start, n.end));
  assert.equal(out.length, names.length, 'found ' + names.join(', ') + ' in the game');
  return vm.runInNewContext(out.join('\n') + `;({${names.join(',')}})`, { Object, Number, Array, JSON });
}

test('the file is sound, and no number players must not see has a value in this public repository', () => {
  assert.deepEqual(C.checkSchema(SCHEMA, CA_PARTS), []);
  assert.ok(Object.keys(C.ENTRIES).length >= 3, 'the first entries');
  for (const [k, e] of Object.entries(C.ENTRIES)) {
    assert.ok(e.part in CA_PARTS, k);
    if (e.secret) assert.ok(!('def' in e), `${k} is secret: its value is set in the portal, never here`);
  }
  assert.ok(Object.values(C.ENTRIES).some(e => e.secret), 'one entry players must not see, so the server-only part is tried');
  assert.ok(Object.isFrozen(C.ENTRIES) && Object.isFrozen(C.ENTRIES['drill.minutes']), 'the entries cannot be changed by the code that reads them');
  assert.deepEqual(C.checkSchema({ entries: KINDS }, CA_PARTS), []);
});

test('a wrong entry is named, with what is wrong with it', () => {
  const e = { part: 'ca1', type: 'int', min: 1, max: 10, label: 'L' };
  const cases = [
    [{ 'Bad Key': e }, 'words joined by dots'], [{ nodot: e }, 'words joined by dots'], [{ 'a.b': { ...e, part: 'zz' } }, 'unknown part zz'],
    [{ 'a.b': { ...e, type: 'text' } }, 'unknown type text'], [{ 'a.b': { ...e, label: '' } }, 'a label'], [{ 'a.b': { ...e, min: 5, max: 1 } }, 'a range'],
    [{ 'a.b': { ...e, max: undefined } }, 'a range'], [{ 'a.b': { ...e, def: 11 } }, 'its default must be a whole number from 1 to 10'],
    [{ 'a.b': { ...e, secret: true, def: 3 } }, 'no value in this public repository'], [{ 'a.b': { ...e, secret: 'yes' } }, 'secret is true'],
    [{ 'a.b': { ...e, len: [1, 2] } }, 'len and rising are for lists'], [{ 'a.b': { ...e, type: 'ints', len: [3, 2] } }, 'len is [fewest, most]'],
    [{ 'a.b': { ...e, type: 'ints', len: [0, 60] } }, 'len is [fewest, most]'], [{ 'a.b': { ...e, type: 'bool' } }, 'no range'],
    [{ 'a.b': { ...e, colour: 'red' } }, 'unknown field colour'], [{ 'a.b': { ...e, issue: 'x' } }, 'issue is a GitHub issue number'],
    [{ 'a.b': { ...e, unit: 'x'.repeat(21) } }, 'a unit'],
  ];
  for (const [entries, msg] of cases) {
    const bad = C.checkSchema({ entries }, CA_PARTS);
    assert.ok(bad.some(m => m.includes(msg)), `${JSON.stringify(entries)} → ${bad.join(' | ')}`);
  }
  assert.deepEqual(C.checkSchema({}, CA_PARTS), ['the file has no entries']);
});

test('what a value of each kind may be', () => {
  const v = C.valueError;
  assert.equal(v(KINDS['try.int'], 10), ''); assert.equal(v(KINDS['try.int'], 120), '');
  assert.equal(v(KINDS['try.int'], 121), 'a whole number from 1 to 120'); assert.equal(v(KINDS['try.int'], 1.5), 'a whole number from 1 to 120');
  assert.equal(v(KINDS['try.int'], '10'), 'a whole number from 1 to 120', 'a number typed as words is not a number');
  assert.equal(v(KINDS['try.num'], 0.5), ''); assert.equal(v(KINDS['try.num'], NaN), 'a number from 0 to 1'); assert.equal(v(KINDS['try.num'], Infinity), 'a number from 0 to 1');
  assert.equal(v(KINDS['pax.try.bool'], false), ''); assert.equal(v(KINDS['pax.try.bool'], 0), 'yes or no');
  assert.equal(v(KINDS['try.ints'], [1, 2]), ''); assert.equal(v(KINDS['try.ints'], [1, 1, 2, 3]), '');
  assert.equal(v(KINDS['try.ints'], [1]), 'a list of 2 to 4 whole numbers from 0 to 100');
  assert.equal(v(KINDS['try.ints'], [2, 1]), 'a list where each is no smaller than the one before');
  assert.equal(v(KINDS['try.ints'], [1, 2.5]), 'a list of whole numbers from 0 to 100');
  assert.equal(v(KINDS['try.nums'], [0.5, -0.5, 1]), '', 'not rising: any order');
  assert.equal(v(KINDS['try.nums'], 0.5), 'a list of 1 to 50 numbers from -1 to 1');
  assert.equal(v(C.ENTRIES['bases.popFor'], [1e7, 2.5e7, 5e7, 1e8]), '');
  assert.equal(v(undefined, 1), 'a known number');
});

test('every number: the admin’s valid value, else the default, else not set (null)', () => {
  const eff = C.effective(KINDS, { 'try.int': 30, 'try.num': 7, 'try.ints': [5, 9], 'try.secret': 2, unknown: 1 });
  assert.deepEqual(json(eff), { 'pax.try.bool': false, 'try.int': 30, 'try.ints': [5, 9], 'try.num': null, 'try.nums': [0.5], 'try.secret': 2 });
  assert.equal(Object.keys(eff).includes('unknown'), false, 'a value for no entry is ignored');
  assert.ok(Object.isFrozen(eff) && Object.isFrozen(eff['try.ints']), 'the numbers handed out cannot be changed by who reads them');
  const given = [5, 9], e2 = C.effective(KINDS, { 'try.ints': given }); given.push(99);
  assert.deepEqual(json(e2['try.ints']), [5, 9], 'a copy, not the stored list');
  assert.deepEqual(json(C.effective(KINDS, null)), { 'pax.try.bool': false, 'try.int': 10, 'try.ints': null, 'try.num': null, 'try.nums': [0.5], 'try.secret': null });
  assert.deepEqual(json(C.effective(KINDS, [1, 2])), json(C.effective(KINDS, {})), 'a list is no set of values');
});

test('the game reads the same values as the server: its copy answers the same, for every entry and value', () => {
  const G = gameFns(PART, ['caCfgBad', 'caCfgEff']);
  let n = 0;
  for (const [k, e] of Object.entries(ALL)) for (const x of VALUES) { assert.equal(G.caCfgBad(e, x), C.valueError(e, x), `${k} ← ${JSON.stringify(x)}`); n++; }
  assert.equal(G.caCfgBad(undefined, 1), C.valueError(undefined, 1));
  /* every combination of a value for each entry, a few hundred sets of what an admin set */
  const keys = Object.keys(ALL);
  for (let i = 0; i < 400; i++) {
    const over = {};
    keys.forEach((k, j) => { const x = VALUES[(i * 7 + j * 13) % VALUES.length]; if ((i + j) % 3) over[k] = x; });
    assert.deepEqual(json(G.caCfgEff(ALL, over)), json(C.effective(ALL, over)), JSON.stringify(over));
    n++;
  }
  assert.deepEqual(json(G.caCfgEff(C.publicEntries(), {})), json(C.effective(C.publicEntries(), {})));
  assert.ok(n > 600, n + ' comparisons');
});

test('the game is given only the numbers players may see, and a part’s document only what was set of those', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const out = JSON.parse(execFileSync(process.execPath, ['functions/ca-config-core.js', '--public'], { cwd: root, encoding: 'utf8' }));
  assert.deepEqual(out, json(C.publicEntries()), 'build.py writes what the core gives');
  for (const [k, e] of Object.entries(C.ENTRIES)) assert.equal(k in out, !e.secret, k);
  for (const e of Object.values(out)) { assert.ok(!('secret' in e) && !('issue' in e)); assert.deepEqual(Object.keys(e).filter(f => !C.PUB_FIELDS.includes(f)), []); }
  const mine = C.publicEntries(KINDS);
  assert.ok(!('try.secret' in mine) && 'try.int' in mine);
  assert.equal(PART.split('/*CA_CFG_PUBLIC*/{}').length, 2, 'the game marks once where they go');
  const py = read('build.py');
  assert.match(py, /'functions', 'ca-config-core\.js'\), '--public'/);
  assert.match(py, /would reach the game/, 'build.py stops if one marked secret would');
  assert.deepEqual(C.pubParts(KINDS), ['ca1', 'ca2', 'di1', 'pa1']);
  const over = { 'try.int': 30, 'try.ints': [1, 2], 'try.secret': 3, 'try.num': 0.5 };
  assert.deepEqual(C.pubDoc(KINDS, over, 'ca1', 4, 99), { v: 4, t: 99, over: { 'try.int': 30, 'try.ints': [1, 2] } }, 'never the secret one, never another part’s');
  assert.deepEqual(C.pubDoc(KINDS, {}, 'pa1', 1, 0), { v: 1, t: 0, over: {} });
});

test('the version follows the entries, whatever order the file lists them in', () => {
  const a = C.hashOf(KINDS), b = C.hashOf(Object.fromEntries(Object.entries(KINDS).reverse().map(([k, e]) => [k, Object.fromEntries(Object.entries(e).reverse())])));
  assert.equal(a, b);
  assert.notEqual(C.hashOf({ ...KINDS, 'try.int': { ...KINDS['try.int'], def: 11 } }), a, 'a new default is a new version');
  assert.notEqual(C.hashOf({ ...KINDS, 'try.int': { ...KINDS['try.int'], max: 100 } }), a, 'so is a new range');
  assert.match(C.HASH, /^[0-9a-f]{12}$/);
  assert.equal(C.HASH, C.hashOf(SCHEMA.entries));
});

test('the rules: one block, read where the part is on, written by no client; the server-only part has no rule', () => {
  for (const f of ['firestore.rules', 'firestore.forbidden.rules']) {
    const r = read(f);
    const m = r.match(/match \/caCfg\/\{part\} \{\n\s*allow read: if (.+);\n\s*allow write: if (.+);\n\s*\}/);
    assert.ok(m, f + ' has the block');
    assert.equal(m[1].replace(/^frIn\(\) && \((.*)\)$/, '$1'), 'isAdmin() || caOn(database, part)', f);
    assert.equal(m[2].replace(/^frIn\(\) && \((.*)\)$/, '$1'), 'false', f);
    for (const c of ['caCfgSrv', 'caCfgVer', 'caCfgLog']) assert.ok(!r.includes('match /' + c), `${f}: ${c} has no rule, so no client reads it`);
  }
  const srv = read('functions/ca-config.js');
  for (const c of ["CFG_SRV = 'caCfgSrv/all'", "CFG_VER = 'caCfgVer'", "CFG_LOG = 'caCfgLog'", "CFG_PUB = 'caCfg'"]) assert.ok(srv.includes(c), c);
});

/* the game's half, run on its own: S.db's document, the part's switch, render and shell stubbed */
function reader({ on }) {
  const src = PART.slice(0, PART.indexOf('/* ── the admin portal')).replace('/*CA_CFG_PUBLIC*/{}', JSON.stringify(C.publicEntries()));
  const live = [], stopped = [];
  const doc = path => ({ as: name => ({ onSnapshot: (next, err) => { const l = { path, name, next, err }; live.push(l); return () => stopped.push(l); } }) });
  const ctx = { S: { db: { doc } }, caHere: p => on[p] === true, render: () => { ctx.drawn++; }, shell: () => '', drawn: 0, Object, Number, Array, JSON, Set };
  const api = vm.runInNewContext(src + ';({CACFG,CA_CFG_PARTS,caCfg,caCfgV,caCfgFollow,shell})', ctx);
  return { ...api, live, stopped, ctx };
}

test('the game follows a part’s document only while the part is on, and reads nothing of it in a real region', () => {
  const R = reader({ on: {} });
  assert.deepEqual([...R.CA_CFG_PARTS], C.pubParts());
  R.caCfgFollow(); R.shell();
  assert.equal(R.live.length, 0, 'a real region with the switch off: no listener, no read');
  assert.equal(R.caCfg('drill.minutes'), 10, 'the default the game was built with');
  assert.deepEqual([...R.caCfg('bases.popFor')], [1e7, 2.5e7, 5e7, 1e8], 'a list’s default too');
  assert.equal(R.caCfg('battle.tier.base'), undefined, 'not set yet: undefined, never a guess');
  assert.equal(R.caCfg('battle.spread'), undefined, 'a number players must not see is not in the game at all');
  assert.equal(R.caCfg('no.such'), undefined);

  const F = reader({ on: { ca1: true } });
  F.shell();
  assert.equal(F.live.length, 1, 'in the Forbidden Reach: one listener for the part, opened as the page is drawn');
  assert.equal(F.live[0].path, 'caCfg/ca1'); assert.equal(F.live[0].name, 'ca.config');
  F.shell(); F.caCfgFollow();
  assert.equal(F.live.length, 1, 'never a second one');
  F.live[0].next({ exists: true, data: () => ({ v: 3, t: 1, over: { 'drill.minutes': 25, 'bases.popFor': [1e7, 2.5e7] } }) });
  assert.equal(F.caCfg('drill.minutes'), 25); assert.deepEqual([...F.caCfg('bases.popFor')], [1e7, 2.5e7]); assert.equal(F.caCfgV('ca1'), 3);
  assert.equal(F.CACFG.reads, 1); assert.ok(F.ctx.drawn > 0, 'the page is drawn again with the new numbers');
  F.live[0].next({ exists: true, data: () => ({ v: 4, over: { 'drill.minutes': 500 } }) });
  assert.equal(F.caCfg('drill.minutes'), 10, 'a value out of range is not used: the default is');
  F.live[0].next({ exists: false, data: () => null });
  assert.equal(F.caCfg('drill.minutes'), 10); assert.equal(F.caCfgV('ca1'), 0);
  F.ctx.caHere = () => false; F.shell();
  assert.equal(F.stopped.length, 1, 'a page that left the Reach stops following');
  assert.equal(F.caCfgV('ca1'), 0);
  assert.doesNotMatch(PART, /\nrender=\(f=>/, 'a dated part never wraps render (the map’s pass and the scroll hold are its last wrappers)');
});

/* the editor, run on its own with a page as the server sends it */
function editor(page) {
  const handlers = {};
  const ctx = { window: {}, document: { addEventListener: (t, f) => { handlers[t] = f; }, getElementById: () => null }, console };
  vm.runInNewContext(LAZY, ctx);
  const CFGA = { d: page, busy: false, err: '', edit: {}, note: '', msg: '', warn: '', saving: false };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const m = ctx.window.EdictumLazy.cacfg({ S: { view: 'admin-cacfg', isOwner: true }, CFGA, esc, render() {}, adminRequest: async () => ({}), adminTime: t => 'at ' + t, toast() {}, cfgaLoad() {}, fmt0: v => Math.round(v).toLocaleString('en-US') });
  return { m, CFGA, handlers };
}
const PAGE = () => ({
  at: 1, v: 2, t: 100, by: 'owner1', h: C.HASH, parts: ['ca1'], reach: { ca1: 2 }, names: { owner1: 'Ownerland' },
  entries: Object.fromEntries(Object.entries(C.ENTRIES).map(([k, e]) => [k, { ...e, partName: CA_PARTS[e.part] }])),
  over: { 'drill.minutes': 15, 'battle.spread': 0.2 }, vals: json(C.effective(C.ENTRIES, { 'drill.minutes': 15, 'battle.spread': 0.2 })),
  log: [{ v: 2, from: 1, t: 100, by: 'owner1', kind: 'admin', note: 'Faster drills', ch: [{ k: 'drill.minutes', a: 10, b: 15, o: 'set' }] },
    { v: 1, from: 0, t: 50, by: '', kind: 'first', note: '', ch: [] }],
});

test('the portal’s editor lists every number with its range, default and value, and the versions with who and why', () => {
  const { m } = editor(PAGE());
  const html = m.view();
  assert.match(html, /Citadel Ares numbers/);
  const escd = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  for (const [k, e] of Object.entries(C.ENTRIES)) assert.ok(html.includes(`data-cfga-row="${k}"`) && html.includes(escd(e.label)), k);
  assert.match(html, /data-cfga-row="battle\.spread"[\s\S]*?Server only/, 'a number players must not see is marked so');
  assert.match(html, /Version 2 · since at 100 · by Ownerland/);
  assert.match(html, /A whole number, 1 to 120 minutes/);
  assert.match(html, /1 to 6 whole numbers, each 1,000,000 to 10,000,000,000 people, each no smaller than the one before/);
  assert.match(html, /data-cfga-v="2"[\s\S]*Ownerland[\s\S]*How long a drill takes: 10 → 15[\s\S]*Faster drills/);
  assert.match(html, /data-cfga-v="1"[\s\S]*The first version/);
  assert.ok(!html.includes('cfga-reach'), 'the Reach has this version: nothing to copy');
  assert.ok(!html.includes('data-act="cfga-save"'), 'nothing typed, nothing to save');
  const P = PAGE(); P.reach = { ca1: 1 };
  assert.match(editor(P).m.view(), /id="cfga-reach"[\s\S]*Copy them into the Reach again/);
  P.reach = null;
  assert.match(editor(P).m.view(), /could not be checked/);
});

test('the editor sends what was typed: numbers and lists read as typed, a cleared field back to the default', () => {
  const { m, CFGA } = editor(PAGE());
  CFGA.edit = { 'bases.popFor': '10000000, 25_000_000;50000000', 'drill.minutes': '15', 'battle.spread': '' };
  assert.deepEqual(json(m.pending()), { set: { 'bases.popFor': [1e7, 2.5e7, 5e7], 'battle.spread': null }, bad: [], n: 2 }, 'the same 15 is no change; an emptied field goes back');
  CFGA.edit = { 'drill.minutes': 'twelve', 'bases.popFor': '1e7, x' };
  assert.deepEqual(json(m.pending()).bad.map(b => b[0]).sort(), ['bases.popFor', 'drill.minutes']);
  assert.match(m.view(), /2 fields need a number first[\s\S]*data-act="cfga-save" disabled/);
  CFGA.edit = { 'drill.minutes': null };
  assert.deepEqual(json(m.pending()).set, { 'drill.minutes': null }, 'Back to the default');
  CFGA.edit = { 'bases.popFor': null };
  assert.deepEqual(json(m.pending()).set, {}, 'nothing set there: nothing to clear');
  CFGA.edit = { 'drill.minutes': '30' };
  assert.match(m.view(), /1 change<\/b> not saved yet[\s\S]*Save as version 3/);
});
