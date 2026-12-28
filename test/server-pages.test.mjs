// Pages kept on the server (docs/server-pages.md): the rules (functions/server-pages-core.js), the page's loader and the
// portal's page. The server with its database: test/server-pages-ops.test.mjs.   npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as C from '../functions/server-pages-core.js';
import { spAhead } from '../functions/server-pages.js';
import { RS_N, rsCost } from '../functions/research-rules.js';
import { standIn, standInPack, wholeNation, wholeBits } from './lib-server-pages.mjs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('a pack is taken only when it is whole, and the admin is told what is wrong with it', () => {
  const ok = C.spPackIn(standIn());
  assert.equal(ok.err, undefined); assert.equal(ok.pack.ready, true); assert.equal(ok.pack.label, 'Stand-in');
  const with_ = f => { const p = standInPack(); f(p); return C.spPackIn(JSON.stringify(p)).err || ''; };
  assert.match(C.spPackIn('').err, /Choose/); assert.match(C.spPackIn('{').err, /not JSON/); assert.match(C.spPackIn('[]').err, /not a pack/);
  assert.match(with_(p => { p.fmt = 2; }), /this build can read/);
  assert.match(with_(p => { delete p.parts.pics; }), /lacks a page/);
  assert.match(with_(p => { p.parts.more = 'x'; }), /does not know: more/);
  assert.match(with_(p => { p.parts.page = 'alert(1)'; }), /register itself as sp-page/);
  assert.match(with_(p => { delete p.rules; }), /no rules/); assert.match(with_(p => { p.rules = { a: 'x'.repeat(C.SP_RULES_MAX) }; }), /too large/);
  assert.match(with_(p => { p.near = { a: 1 }; }), /list of things/);
  assert.match(C.spPackIn(standIn({ pics: C.SP_PART_MAX })).err, /pics is larger/); assert.match(C.spPackIn('x'.repeat(C.SP_MAX + 1)).err, /larger than 6 MB/);
  /* a pack that does not say it is ready is not */
  const p = standInPack(); p.ready = 'yes'; assert.equal(C.spPackIn(JSON.stringify(p)).pack.ready, false);
});

test('a part goes into documents of a size they hold, and comes back the same', () => {
  const b = Buffer.alloc(C.SP_CHUNK * 2 + 7, 'a'), l = C.spChunks(b);
  assert.deepEqual(l.map(x => x.length), [C.SP_CHUNK, C.SP_CHUNK, 7]); assert.ok(Buffer.concat(l).equals(b));
  assert.ok(C.SP_CHUNK < 1048576 && C.SP_RULES_MAX + C.SP_NEAR_MAX < 1000000 && C.SP_SLICES * C.SP_SLICE >= C.SP_MAX);
});

test('only a record with every technology and an open laboratory counts as whole', () => {
  assert.equal(C.spWhole(wholeNation()), true);
  for (const i of [0, 7, 359, 360, 719]) assert.equal(C.spWhole(wholeNation({}, i)), false, 'one short: ' + i);
  const w = wholeNation();
  assert.equal(C.spWhole({ ...w, nrp: { ...w.nrp, i: 0 } }), false, 'a laboratory not opened yet');
  assert.equal(C.spWhole({ ...w, nrp: { ...w.nrp, st: 3 } }), false, 'or being built again');
  assert.equal(C.spWhole({ ...w, nrp: { ...w.nrp, k2: undefined } }), false); assert.equal(C.spWhole({ ...w, nrp: { ...w.nrp, k: w.nrp.k + 'A' } }), false);
  for (const n of [null, {}, [], { nrp: null }, { nrp: [] }]) assert.equal(C.spWhole(n), false);
});

test('who may be handed a page: the whole programme always, the switch for players, and in the Reach an admin alone', () => {
  const may = o => C.spMay({ on: true, ready: true, test: false, boss: false, whole: true, ...o });
  assert.equal(may({}), true); assert.equal(may({ whole: false }), false); assert.equal(may({ on: false }), false); assert.equal(may({ ready: false }), false);
  assert.equal(may({ test: true }), false, 'a tester gets nothing, whatever the switch says');
  assert.equal(may({ test: true, boss: true, on: false, ready: false }), true, 'an admin\'s own test account does');
  assert.equal(may({ test: true, boss: true, whole: false }), false, 'once its test nation has the whole programme');
  assert.equal(may({ boss: true, on: false }), false, 'and only there');
});

test('an address: long, never the same, kept as a hash, and read back only in its own form', () => {
  const a = C.spToken(), b = C.spToken();
  assert.notEqual(a, b); assert.equal(C.spPath(C.spUrl(a)), a); assert.equal(a.length, 43);
  for (const p of ['/sp/', '/sp/' + a, '/sp/' + a + '.js/x', '/sp/' + a.slice(1) + '.js', '/x/' + a + '.js', '/sp/..%2f' + a + '.js']) assert.equal(C.spPath(p), '', p);
  assert.ok(C.spIsPath('/sp/x') && C.spIsPath('/sp') && !C.spIsPath('/spa/x'));
  const now = 1e6, l = C.spTickets([{ h: 'old', x: now }, { h: 'good', x: now + 1 }, 'odd', null], { h: 'new', x: now + 9 }, now);
  assert.deepEqual(l.map(t => t.h), ['good', 'new']);
  assert.equal(C.spTickets(Array.from({ length: 9 }, (_, i) => ({ h: 'h' + i, x: now + 1 })), { h: 'n', x: now + 1 }, now).length, C.SP_TICKETS);
  assert.match(C.SP_HEADERS['Cache-Control'], /no-store/); assert.match(C.SP_HEADERS['Content-Type'], /javascript/);
});

test('how far a nation still has to go, at its own pace and at the most anyone earns', () => {
  const DAY = 864e5, now = 1e12, bits = wholeBits(0), base = { ...bits, n: RS_N - 1, i: now - 100 * DAY, re: 1000, bal: 0 };
  const r = spAhead(base, now);
  assert.equal(r.need, rsCost(0)); assert.equal(r.day, 10); assert.equal(r.at, Math.round(now + rsCost(0) / 10 * DAY)); assert.ok(r.soon > now && r.soon < r.at);
  assert.deepEqual([spAhead({ ...base, bal: 1e6 }, now).need, spAhead({ ...base, bal: 1e6 }, now).at], [0, now], 'the credits are there');
  assert.equal(spAhead({ ...base, ...wholeBits(), n: RS_N }, now).at, 0, 'done');
  const none = spAhead({ k: '', k2: '', n: 0, i: now - DAY, re: 0, bal: 0 }, now);
  assert.equal(none.need, 250830, 'the whole programme before any discount'); assert.equal(none.at, 0);
});

/* the loader (game/parts/js/2026-12-27-server-pages.js), with a stand-in for the lazy loader under it */
function loader() {
  const src = read('game/parts/js/2026-12-27-server-pages.js'), ctx = { LZ: { mods: {}, bad: {} }, LZ_URL: {}, LZ_API: {}, window: { EdictumLazy: {} }, S: {}, esc: String, render() {}, Promise, Object, Error, fail: false, asked: [] };
  ctx.lzLoad = async nm => { ctx.asked.push(ctx.LZ_URL[nm]); if (ctx.fail) { ctx.LZ.bad[nm] = 'failed'; throw new Error('failed'); } return (ctx.LZ.mods[nm] = { nm }); };
  vm.createContext(ctx); vm.runInContext(src.slice(0, src.indexOf('/*@lazy staff*/')).replace(/^const /gm, 'var '), ctx);
  return ctx;
}
const addr = c => ({ url: '/sp/' + c.repeat(43) + '.js' });
test('a page is asked for once, and a failed load asks for a new address', async () => {
  const c = loader(); let n = 0;
  const ask = async p => { n++; assert.equal(p, 'page'); return addr(String.fromCharCode(96 + n)); };
  const [a, b] = await Promise.all([c.spgLoad('page', ask), c.spgLoad('page', ask)]);
  assert.equal(a, b); assert.equal(n, 1, 'two at once are one'); await c.spgLoad('page', ask); assert.equal(n, 1, 'and it is kept');
  assert.equal(c.LZ_URL['sp-page'], undefined, 'the used address is given up');
  c.spgForget('page'); c.fail = true; await assert.rejects(c.spgLoad('page', ask)); c.fail = false; await c.spgLoad('page', ask);
  assert.deepEqual(c.asked, [addr('a').url, addr('b').url, addr('c').url]);
});
test('only an address of the game\'s own kind is loaded', async () => {
  for (const url of ['https://example.com/sp/' + 'a'.repeat(43) + '.js', '//example.com/x.js', '/sp/short.js', '', null]) { const c = loader(); await assert.rejects(c.spgLoad('page', async () => ({ url })), /no address/); assert.equal(c.asked.length, 0); }
});

test('the server\'s wiring: one address on the game\'s own site, no rule for the store, nothing said to those who may not', () => {
  const host = JSON.parse(read('firebase.json')).hosting.rewrites.find(r => r.source === '/sp/**');
  assert.equal(host.function.functionId, 'paddle'); assert.match(read('functions/shop.js'), /if \(spIsPath\(req\.path\)\) \{ await spServe\(req, res\); return; \}/);
  assert.ok(!/srvPg/.test(read('firestore.rules')) && !/srvPg/.test(read('firestore.forbidden.rules')), 'no rule opens any of it');
  assert.match(read('functions/accounts.js'), /'srvPgTk\/'/, 'a deleted account\'s addresses go');
  const src = read('functions/server-pages.js');
  assert.equal([...src.matchAll(/code: 'sp_none'/g)].length, 1, 'one answer for every reason');
});

test('opened straight by its address, the portal’s page asks for the staff file, which has the portal’s styles', () => {
  const src = read('game/parts/js/2026-12-27-server-pages.js'), line = src.match(/^shell=\(f=>function\(\)\{if\(S\.view==='admin-srvpages'.*$/m)[0];
  for (const [staff, isOwner, want] of [[() => ({}), true, ['staff', 'page']], [undefined, true, ['page']], [() => ({}), false, ['game']]]) {
    const seen = [], ctx = { S: { view: 'admin-srvpages', isOwner }, LZ_API: { staff }, lzMod: n => { seen.push(n); }, spgaView: () => { seen.push('page'); }, shell: () => { seen.push('game'); } };
    vm.createContext(ctx); vm.runInContext(line + '\nshell();', ctx); assert.deepEqual(seen, want);
  }
});

/* the portal's page, drawn with a stand-in for the game */
function portal(d, far = { at: 1e12, rows: [] }) {
  const A = { d, far, busy: false, err: '', msg: '', work: '', file: null, note: '', use: false, ask: '', see: null }, on = {}, sent = [];
  const S = { view: 'admin-srvpages', isOwner: true, db: {} }, ctx = { window: {}, document: { addEventListener: (k, f) => { on[k] = f; } }, Blob, TextEncoder, crypto: globalThis.crypto, Date, JSON, Math, Uint8Array, String, Number, Object, Error, console };
  vm.createContext(ctx); vm.runInContext(read('game/lazy/srvpages.js'), ctx);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const m = ctx.window.EdictumLazy.srvpages({ S, SPGA: A, esc, render() {}, adminRequest: async r => { sent.push(r); return r.op === 'srvPgSave' ? { saved: 3, page: d } : { page: d }; }, adminTime: t => 'at ' + t, toast() {}, spgaLoad() {}, spgLoad: async p => ({ view: () => 'LOOK ' + p }), spgForget() {}, regName: r => r, fmt0: v => Math.round(v).toLocaleString('en-US') });
  const click = async (act, ds = {}) => { on.click({ target: { closest: () => ({ dataset: { act, ...ds } }) }, preventDefault() {} }); await new Promise(r => setTimeout(r, 20)); };
  return { A, m, click, sent };
}
const row = (v, o = {}) => ({ v, t: v, by: 'boss', note: 'Note ' + v, label: '', ready: true, near: 0, parts: { core: { len: 1000 }, page: { len: 2000 }, pics: { len: 900000 } }, ...o });
const D = o => ({ at: 1e12, on: false, v: 2, t: 5, by: 'boss', rows: [row(2), row(1, { ready: false })], names: { boss: 'Bosnia <b>' }, slice: 700 * 1024, slices: 9, fmt: 1, ...o });
test('the portal\'s page: the switch asks first, an unfinished version cannot be switched on, names are plain text', async () => {
  const p = portal(D()); let h = p.m.view();
  assert.match(h, /No player is handed anything/); assert.match(h, /Bosnia &lt;b&gt;/); assert.match(h, /Handed out/); assert.match(h, /Not finished/);
  await p.click('spg-ask', { k: 'on' }); assert.match(p.m.view(), /Hand version 2 to every nation/); assert.equal(p.sent.length, 0);
  await p.click('spg-on'); assert.deepEqual(JSON.parse(JSON.stringify(p.sent)), [{ op: 'srvPgSwitch', on: true }]);
  h = portal(D({ v: 1 })).m.view(); assert.match(h, /data-k="on" disabled/); assert.match(h, /not finished, so it cannot be switched on/);
  h = portal(D({ v: 0, rows: [] })).m.view(); assert.match(h, /No version has been saved yet/); assert.match(h, /no version to hand out/);
});
test('a pack is sent in slices that add up to the file, with its hash', async () => {
  const p = portal(D({ slice: 300 })), text = standIn({ label: 'Naïve 𝒜 '.repeat(8), pics: 900 });
  p.A.file = p.m.readPack(text, 'pack.json'); assert.equal(p.A.file.err, undefined); p.A.d.slices = 99; p.A.file = p.m.readPack(text, 'pack.json');
  assert.match(p.m.view(), /pack\.json/); p.A.use = true; await p.click('spg-send'); await new Promise(r => setTimeout(r, 60));
  const put = p.sent.filter(r => r.op === 'srvPgPut'), save = p.sent.find(r => r.op === 'srvPgSave');
  assert.equal(put.map(r => r.s).join(''), text); assert.ok(put.length > 5 && put.every((r, i) => r.i === i && r.n === put.length && !/[\uD800-\uDBFF]$/.test(r.s)));
  assert.equal(save.sha, C.shaOf(text)); assert.equal(save.use, true); assert.match(p.A.msg, /Version 3 is saved/);
  assert.match(p.m.readPack('{', 'x').err, /not JSON/); assert.match(p.m.readPack('{"fmt":7}', 'x').err, /not a pack/);
});
test('a version can be looked at, and the furthest nations warn a year ahead', async () => {
  const p = portal(D()); await p.click('spg-see', { v: '1' }); assert.match(p.m.view(), /LOOK page/); assert.match(p.m.view(), /Only you see this/);
  assert.match(p.m.view(), /<section class="spg-see"/, 'no .adm-card round it: that style reaches into the page looked at');
  const F = r => ({ at: 1e12, rows: [{ id: 'x', name: 'Faria', reg: 'meridian', n: 400, of: 720, need: 100000, day: 20.5, at: 1e12 + 4000 * 864e5, soon: 1e12 + 400 * 864e5, ...r }] });
  assert.doesNotMatch(portal(D(), F()).m.view(), /within twelve months/); assert.match(portal(D(), F({ soon: 1e12 + 300 * 864e5 })).m.view(), /within twelve months/);
  assert.match(portal(D(), F({ n: 720, at: 0, soon: 0 })).m.view(), /has the whole Research Programme/); assert.match(portal(D(), { err: 'No count.' }).m.view(), /No count\./);
});
