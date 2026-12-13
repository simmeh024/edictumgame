// The bug desk (game/parts/js/2026-12-11-bug-desk.js, 11 December 2026): its search, its views' sums and its sort,
// run here as written against made-up tickets.
//   node --test test/bug-desk.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { readFileSync, readdirSync } from 'node:fs';

const game = gameSource();
const START = '/* ── the desk\'s sums', END = '/* ── end of the desk\'s sums ── */';
const at = game.indexOf(START), end = game.indexOf(END, at);
assert.ok(at > 0 && end > at, 'the desk’s sums');
const ctx = vm.createContext({});
vm.runInContext(game.slice(at, end) + '\nthis.X={dkParse,dkMatch,dkSorted,dkPri,dkOwn,dkOpen,dkLast};', ctx);
const { dkParse, dkMatch, dkSorted, dkPri, dkOpen } = ctx.X;
const plain = o => JSON.parse(JSON.stringify(o));

const names = { u1: 'Pascal', u2: 'Yalchen' };
const c = { me: 'u1', who: id => (id ? names[id] || '' : ''), area: k => ({ map: 'Map', war: 'War', shop: 'Shop' }[k] || 'Not given'), now: 10 * 864e5 };
const T = [
  { id: 'VIT-AAAA1', ti: 'The map stays blank', x: 'It went white after a war.', where: 'map', st: 'new', t: 5, img: true, staff: { priority: 'Urgent', own: 'u1' } },
  { id: 'VIT-BBBB2', ti: 'Basket shows twice', x: 'Two baskets.', where: 'shop', st: 'investigating', t: 3, responseAt: 9, staff: { priority: 'High' } },
  { id: 'FR-VIT-CC3', ti: 'Tank stuck', x: 'At 99%.', where: 'war', st: 'waiting', t: 4, fr: true, staff: { own: 'u2', notes: 'see VIT-AAAA1' } },
  { id: 'VIT-DDDD4', ti: 'Old toast', x: 'Overlap.', where: 'map', st: 'fixed', t: 1, ut: 2, staff: {} },
  { id: 'VIT-EEEE5', ti: 'Closed one', x: '', where: '', st: 'closed', t: 2, kid: 'VIT-AAAA1', staff: { priority: 'Low' } }];
const find = q => { const P = dkParse(q); return T.filter(b => dkMatch(b, P, c)).map(b => b.id); };

test('the search reads words and fields, and quotes keep words together', () => {
  assert.deepEqual(plain(dkParse('Map is:new pri:high "stays blank" owner:me')), { w: ['map', 'stays blank'], is: ['new'], pri: ['high'], area: [], owner: ['me'], from: [], has: [] });
  assert.deepEqual(plain(dkParse('status:waiting priority:urgent area: from:reach')), { w: ['area:'], is: ['waiting'], pri: ['urgent'], area: [], owner: [], from: ['reach'], has: [] });
  assert.deepEqual(plain(dkParse('')), { w: [], is: [], pri: [], area: [], owner: [], from: [], has: [] });
});

test('each field narrows the tickets', () => {
  assert.deepEqual(find('white'), ['VIT-AAAA1'], 'a word in the description');
  assert.deepEqual(find('vit-bbbb2'), ['VIT-BBBB2'], 'a ticket number, any capitals');
  assert.deepEqual(find('is:open'), ['VIT-AAAA1', 'VIT-BBBB2', 'FR-VIT-CC3']);
  assert.deepEqual(find('is:confirmed'), []);
  assert.deepEqual(find('is:fixed'), ['VIT-DDDD4']);
  assert.deepEqual(find('is:replied'), ['VIT-BBBB2']);
  assert.deepEqual(find('is:unassigned is:open'), ['VIT-BBBB2']);
  assert.deepEqual(find('pri:urgent'), ['VIT-AAAA1']);
  assert.deepEqual(find('pri:none'), ['FR-VIT-CC3', 'VIT-DDDD4']);
  assert.deepEqual(find('pri:urgent pri:high'), ['VIT-AAAA1', 'VIT-BBBB2'], 'two of one field: either');
  assert.deepEqual(find('area:map'), ['VIT-AAAA1', 'VIT-DDDD4']);
  assert.deepEqual(find('owner:me'), ['VIT-AAAA1']);
  assert.deepEqual(find('owner:yal'), ['FR-VIT-CC3'], 'part of a staff member’s name');
  assert.deepEqual(find('owner:none'), ['VIT-BBBB2', 'VIT-DDDD4', 'VIT-EEEE5']);
  assert.deepEqual(find('from:reach'), ['FR-VIT-CC3']);
  assert.deepEqual(find('from:real is:open'), ['VIT-AAAA1', 'VIT-BBBB2']);
  assert.deepEqual(find('has:shot'), ['VIT-AAAA1']);
  assert.deepEqual(find('has:note'), ['FR-VIT-CC3']);
  assert.deepEqual(find('has:known'), ['VIT-EEEE5']);
  assert.deepEqual(find('has:nonsense'), [], 'an unknown has: matches nothing');
  assert.deepEqual(find('pascal'), ['VIT-AAAA1'], 'the owner’s name is searched too');
  assert.deepEqual(find('map white is:new pri:urgent owner:me'), ['VIT-AAAA1'], 'all of them at once');
});

test('open means neither fixed nor closed, and priority falls back to Unspecified', () => {
  assert.deepEqual(T.map(dkOpen), [true, true, true, false, false]);
  assert.equal(dkPri({ staff: { priority: 'Whatever' } }), 'Unspecified');
  assert.equal(dkPri({}), 'Unspecified');
});

test('the sort: Urgent first, then by the oldest waiting; any column both ways', () => {
  const ids = (k, d) => dkSorted(T, k, d, c).map(b => b.id);
  assert.deepEqual(ids('pri', 1), ['VIT-AAAA1', 'VIT-BBBB2', 'VIT-EEEE5', 'VIT-DDDD4', 'FR-VIT-CC3']);
  assert.deepEqual(ids('pri', -1), ['VIT-DDDD4', 'FR-VIT-CC3', 'VIT-EEEE5', 'VIT-BBBB2', 'VIT-AAAA1']);
  assert.deepEqual(ids('age', 1), ['VIT-DDDD4', 'VIT-EEEE5', 'VIT-BBBB2', 'FR-VIT-CC3', 'VIT-AAAA1'], 'oldest first');
  assert.deepEqual(ids('st', 1), ['VIT-AAAA1', 'VIT-BBBB2', 'FR-VIT-CC3', 'VIT-DDDD4', 'VIT-EEEE5']);
  assert.deepEqual(ids('own', 1).slice(0, 2), ['VIT-AAAA1', 'FR-VIT-CC3'], 'named owners A to Z, then nobody');
  assert.deepEqual(ids('ut', -1)[0], 'VIT-BBBB2', 'last change: the player’s reply counts');
  assert.deepEqual(ids('src', -1)[0], 'FR-VIT-CC3');
});

/* 12 December 2026, VIT-FBFXN: Resolve said "That did not work: unavailable." The reports API's set read the report with a
   plain get(), which fails with unavailable when the tab's own copy of the database cannot be read, and the desk showed
   the code alone. bugs-e2e runs it in a browser with that copy broken */
test('a failure says its code, the words beside it when they say more, and a reload for unavailable', () => {
  const a = game.indexOf('function dkErrSay(e){'), b = game.indexOf('\n}\n', a) + 2;
  assert.ok(a > 0 && b > a, 'dkErrSay');
  const x = vm.createContext({}); vm.runInContext(game.slice(a, b) + '\nthis.f=dkErrSay;', x);
  const f = x.f;
  assert.equal(f({ code: 'unavailable', message: 'unavailable', firebaseCode: 'unavailable' }), 'unavailable. Reload the page, then try again');
  assert.equal(f({ code: 'unavailable', message: 'Failed to get document because the client is offline.', firebaseCode: 'unavailable' }),
    'unavailable (Failed to get document because the client is offline). Reload the page, then try again');
  assert.equal(f({ code: 'not_granted', message: 'Missing or insufficient permissions.', firebaseCode: 'permission-denied' }), 'not_granted (Missing or insufficient permissions)');
  assert.equal(f({ code: 'invalid_argument', message: 'invalid-argument', firebaseCode: 'invalid-argument' }), 'invalid_argument');
  assert.equal(f(new Error('offline')), 'offline');
  assert.equal(f(null), 'unknown error');
});

test('Resolve asks the server for the report and its linked reports, not the tab’s own copy', () => {
  const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
  const a = shim.indexOf('    set: async function (id, st, note, train) {'), b = shim.indexOf('    link: function (id, knownId) {', a);
  assert.ok(a > 0 && b > a, 'the reports API’s set');
  const set = shim.slice(a, b);
  assert.match(set, /var first = await db\.runTransaction\(function \(tx\) \{ return tx\.get\(ref\); \}\);/);
  assert.doesNotMatch(set, /await ref\.get\(\)|\.where\('kid'/, 'no plain read of the report or its group');
  assert.match(set, /refs = \(await bugKin\(db, group\)\)\.map/);
  assert.doesNotMatch(set, /throw new Error\(/, 'each refusal carries a code, so the desk shows its words');
  const k = shim.slice(shim.indexOf('  async function bugKin(db, group) {'), shim.indexOf('    set: async function'));
  assert.match(k, /if \(!\(qs\.metadata && qs\.metadata\.fromCache\)\) return/, 'a query answered from the copy alone goes to the server');
  assert.match(k, /\/documents:runQuery'/);
  assert.match(k, /\(db === A\.fs \? A\.dbPath : FR_REGION\)/, 'in the database the report is in');
});

test('a ticket row carries no class that a rule elsewhere in the stylesheet styles on its own', () => {
  /* 13 Dec: a Reach ticket's row was tr.dk-r.fr, and .fr is the Freedoms card (0010-layout.css: display:flex, a
     column, padding), so its cells stood one under another in the first column, in every view */
  const fn = game.slice(game.indexOf('function dkRowsHtml('), game.indexOf('const dkCountText='));
  const tr = /<tr class="dk-r([^"]*)"/.exec(fn);
  assert.ok(tr, 'the row’s classes');
  const cls = [...tr[1].matchAll(/\?' ([a-z][\w-]*)'/g)].map(m => m[1]);
  assert.deepEqual(cls, ['on', 'flash', 'unread', 'dk-fr', 'picked'], 'the classes a row can gain');
  const css = readdirSync(new URL('../game/parts/css/', import.meta.url)).filter(f => f.endsWith('.css')).map(f => readFileSync(new URL('../game/parts/css/' + f, import.meta.url), 'utf8')).join('\n');
  for (const k of cls) assert.doesNotMatch(css, new RegExp(`(^|[{},;])\\s*\\.${k}\\s*[{,:[]`, 'm'), `.${k} on its own is styled elsewhere`);
});
