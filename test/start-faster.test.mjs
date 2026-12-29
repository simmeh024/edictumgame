// The start and four pages made lighter (22 December 2026, docs/load-speed.md): the World map's base picture drawn once at
// a start, one drawing of the page when its texts arrive, Firebase's configuration asked for as the page starts, the
// Achievements register drawn as the reader comes near, and the World page's small maps kept between visits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), stub = readFileSync(new URL('../src/stub.js', import.meta.url), 'utf8'), shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
/* the source from `a` up to and including `b` */
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0 && src.indexOf(a, i + 1) < 0, 'one start: ' + a); const j = src.indexOf(b, i); assert.ok(j > i, 'an end: ' + b); return src.slice(i, j + b.length); };
/* a clock whose timers run when it is moved on */
function clock() {
  let now = 0, id = 0; const T = new Map();
  return { now: () => now, set: (f, ms) => { T.set(++id, { f, at: now + (ms || 0) }); return id; }, clear: k => T.delete(k),
    go(ms) { const end = now + ms; for (;;) { const n = [...T].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!n) break; T.delete(n[0]); now = Math.max(now, n[1].at); n[1].f(); } now = end; } };
}
const flush = async () => { for (let i = 0; i < 12; i++) await null; };

/* ── 1. the base map ── */
function mapPage({ sea = null, path2d = true, gl = null } = {}) {
  const c = clock(), drawn = [], st = { sea, asked: 0, gl };
  const ctx = vm.createContext({ performance: { now: c.now }, setTimeout: c.set, scrollQuiet: f => f(), RECL: { sig: 'land' }, tbmp: null, IntersectionObserver: class { observe() {} unobserve() {} },
    sfField: () => { st.asked++; return st.sea; }, schedule() {}, mglSoon: () => st.gl === 'soon', mapNow: () => { drawn.push(c.now()); if (!st.gl) ctx.tbmp = {}; } });
  ctx.window = ctx; if (path2d) ctx.Path2D = class {};
  vm.runInContext('let mapIO=null;const MAP_WARM={on:false};\n' + cut(game, 'function mapNear(cv){', '\n}\n') + cut(game, 'const MAP_WARM_SEA=', '\n') + cut(game, 'function mapSeaIn(){', '\n'), ctx);
  return { c, st, drawn, near: cv => vm.runInContext('mapNear', ctx)(cv) };
}
test('a far map asks for the sea at once and is drawn once it is in, not before', () => {
  const m = mapPage(), cv = { isConnected: true };
  m.near(cv); assert.equal(m.st.asked, 1, 'asked for as the map is met');
  m.c.go(2000); assert.deepEqual(m.drawn, [], 'not drawn without the sea');
  m.st.sea = { sig: 'land' }; m.c.go(300); assert.equal(m.drawn.length, 1);
  m.c.go(20000); assert.equal(m.drawn.length, 1, 'and once only');
});
test('with the sea in, or none to be had, the map is drawn after the usual moment', () => {
  for (const o of [{ sea: { sig: 'land' } }, { path2d: false }]) { const m = mapPage(o); m.near({ isConnected: true }); m.c.go(1300); assert.equal(m.drawn.length, 1, JSON.stringify(o)); }
});
test('it waits for the WebGL drawing too, eight seconds at most, and is then drawn once: that one leaves no base map behind', () => {
  const sea = { sig: 'land' }, m = mapPage({ sea, gl: 'soon' }), cv = { isConnected: true };
  m.near(cv); m.c.go(3000); assert.deepEqual(m.drawn, [], 'not while its file or program is still to come');
  m.st.gl = 'on'; m.c.go(300); assert.equal(m.drawn.length, 1); m.near({ isConnected: true }); m.c.go(20000); assert.equal(m.drawn.length, 1, 'no second time for another map');
  const n = mapPage({ sea, gl: 'soon' }); n.near(cv); n.c.go(7900); assert.equal(n.drawn.length, 0); n.c.go(700); assert.equal(n.drawn.length, 1);
});
test('a sea that never comes, or is of older land, holds the map back eight seconds at most', () => {
  for (const sea of [null, { sig: 'older' }]) { const m = mapPage({ sea }); m.near({ isConnected: true }); m.c.go(7900); assert.equal(m.drawn.length, 0); m.c.go(700); assert.equal(m.drawn.length, 1); }
});
test('a map the page dropped, or drawn meanwhile, is not drawn again', () => {
  const m = mapPage(), cv = { isConnected: true }; m.near(cv); m.c.go(1500); cv.isConnected = false; m.st.sea = { sig: 'land' }; m.c.go(9000); assert.equal(m.drawn.length, 0);
});

/* ── 2. the texts ── */
function textPage({ html = '<p>All here</p>', wait = false, lang = 'en', hidden = false, due = 0, view = 'nation', nation = true, broken = false } = {}) {
  const c = clock(), st = { renders: 0, owe: 0, soft: 0 };
  const ctx = vm.createContext({ setTimeout: c.set, scrollQuiet: f => f(), S: { nation: nation ? { inbox: [{}] } : null, draft: {}, view, lastCount: 1 },
    syncInbox: n => { if (broken) throw new Error('no desk'); return { inbox: n.inbox.concat(Array(due).fill({})) }; },
    navSoft: v => { if (ctx.S.view !== 'nation') return false; st.soft++; ctx.S.lastCount = v.inbox.length; return true; }, uiLang: () => lang, QUIET: { renders: 0 }, document: { body: { innerHTML: html }, querySelector: q => { assert.equal(q, '.lz-wait'); return wait ? {} : null; } } });
  ctx.window = ctx; ctx.render = () => { ctx.QUIET.renders++; st.renders++; }; ctx.quietRender = () => { if (hidden) st.owe++; else ctx.render(); };
  vm.runInContext(cut(game, 'const LTE_OWE=', '\n') + cut(game, 'function lteDraw(){', '\n}\n'), ctx);
  return { c, st, ctx, draw: () => vm.runInContext('lteDraw()', ctx) };
}
test('a page whose texts went into their places is not drawn again at once, but once a little later', () => {
  const p = textPage(); p.draw(); assert.equal(p.st.renders, 0); p.c.go(2900); assert.equal(p.st.renders, 0); p.c.go(200); assert.equal(p.st.renders, 1); p.c.go(60000); assert.equal(p.st.renders, 1);
});
test('a drawing for another reason meanwhile is the one it waits for', () => {
  const p = textPage(); p.draw(); p.c.go(1000); p.ctx.render(); p.c.go(60000); assert.equal(p.st.renders, 1);
});
test('a page still unfinished is drawn at once: a text left over, an edict that waits, another language', () => {
  for (const o of [{ html: '<p>\u2063\u200b\u200b\u200b\u200b\u200b\u200b\u200b\u200c\u2063</p>' }, { wait: true }, { lang: 'fr' }, { lang: 'es' }]) { const p = textPage(o); p.draw(); assert.equal(p.st.renders, 1, JSON.stringify(o)); p.c.go(60000); assert.equal(p.st.renders, 1); }
});
test('edicts that came while the player was away show at once: the menu and notices on the Nation page, any other page drawn', () => {
  const n = textPage({ due: 2 }); n.draw(); assert.equal(n.st.soft, 1); assert.equal(n.st.renders, 0, 'the Nation page is not drawn whole'); n.c.go(60000); assert.equal(n.st.renders, 1, 'and its later drawing still comes');
  const e = textPage({ due: 2, view: 'issues' }); e.draw(); assert.equal(e.st.renders, 1, 'the Edicts page at once'); e.c.go(60000); assert.equal(e.st.renders, 1, 'and once only');
  const f = textPage({ view: 'issues' }); f.draw(); assert.equal(f.st.renders, 0, 'nothing new on the desk: later'); assert.equal(f.st.soft, 0);
});
test('a desk that cannot be asked has the page drawn, and a nation being founded has none to ask', () => {
  const b = textPage({ broken: true }); b.draw(); assert.equal(b.st.renders, 1);
  const d = textPage({ nation: false, broken: true }); d.draw(); assert.equal(d.st.renders, 0); d.c.go(4000); assert.equal(d.st.renders, 1);
});
test('what the desk was found to hold before the texts came is not kept for after', () => {
  let ready = false;
  const ctx = vm.createContext({ awayIn: () => 0, awayOn: () => false, VIP_RUNS: [], S: { mode: 'solo' }, AL: { rev: 0 }, TY: { rev: 0 }, JV: { rev: 0 }, npcRev: 0, lteReady: g => { assert.equal(g, 'main'); return ready; } });
  vm.runInContext(cut(game, 'function siSig(n,now){', '\n}\n'), ctx);
  const n = { freq: 30, issueClock: 0, issueSeq: 4, inbox: [], updatedAt: 1 }, sig = () => { ctx.n = n; return vm.runInContext('siSig(n,60000*190)', ctx); };
  const before = sig(); assert.equal(sig(), before, 'the same desk, the same key'); ready = true; assert.notEqual(sig(), before, 'another once they are in');
});
test('a tab in the background keeps the drawing for the player\'s return', () => {
  const p = textPage({ hidden: true }); p.draw(); p.c.go(5000); assert.equal(p.st.renders, 0); assert.equal(p.st.owe, 1);
});
test('the texts\' arrival goes through it', () => {
  assert.match(cut(game, 'function lteArrived(got){', '\n}\n'), /if\(S\.nation\|\|S\.draft\)lteDraw\(\);/);
});

/* ── 3. Firebase's configuration ── */
function start({ answers = [], own = null } = {}) {
  const calls = [], el = { getAttribute: () => null, setAttribute() {}, removeAttribute() {}, classList: { add() {}, remove() {} } };
  const ctx = vm.createContext({ document: { documentElement: el, querySelectorAll: () => [], addEventListener() {} }, localStorage: { getItem: () => null }, setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, console,
    fetch: (u, o) => { calls.push([u, o.cache]); const a = answers.shift(); return a instanceof Error ? Promise.reject(a) : Promise.resolve({ ok: !!a, json: async () => a }); } });
  ctx.window = ctx; if (own) ctx.EDICTUM_FIREBASE_CONFIG = own;
  vm.runInContext(stub, ctx);
  vm.runInContext('var E=window.__edictum;function within(p){return p;}\n' + cut(shim, 'function fetchConfig() {', '\n  }\n'), ctx);
  return { calls, get: () => vm.runInContext('fetchConfig()', ctx) };
}
test('the page asks for Firebase\'s configuration as it starts, and the shim takes that answer', async () => {
  const p = start({ answers: [{ projectId: 'x' }] });
  assert.deepEqual(p.calls, [['/__/firebase/init.json', 'no-cache']], 'asked for before any script of the game');
  assert.equal((await p.get()).projectId, 'x'); assert.equal(p.calls.length, 1, 'and only once');
});
test('one that failed is asked for again, and a site without one plays on its own', async () => {
  const p = start({ answers: [new Error('offline'), { projectId: 'y' }] }); await flush();
  assert.equal((await p.get()).projectId, 'y'); assert.equal(p.calls.length, 2);
  const none = start({ answers: [null] }); assert.equal(await none.get(), null); assert.equal(none.calls.length, 1);
  const off = start({ answers: [new Error('offline'), new Error('offline')] }); await flush(); assert.equal(await off.get(), null);
});
test('a page that brings its own configuration asks for none', () => { assert.equal(start({ own: { projectId: 'z' } }).calls.length, 0); });

/* ── 4. the Achievements register ── */
function register(n, observer = true) {
  const c = clock(), keys = {}, els = Array.from({ length: n }, (_, i) => { const e = { dataset: { achFill: 'k' + i }, grid: { innerHTML: '' }, open: true, querySelector: () => e.grid, removeAttribute() { e.open = false; } }; return e; });
  let io = null;
  const ctx = vm.createContext({ setTimeout: c.set, addEventListener() {}, document: { querySelector: () => els.find(e => e.open) || null, querySelectorAll: () => els.filter(e => e.open), addEventListener: (k, f) => { keys[k] = f; } } });
  ctx.window = ctx;
  if (observer) ctx.IntersectionObserver = class { constructor(f, o) { this.f = f; this.o = o; this.on = new Set(); io = this; } observe(e) { this.on.add(e); } unobserve(e) { this.on.delete(e); } disconnect() { this.on.clear(); } };
  vm.runInContext(cut(game, 'const ACHF={', '\n') + cut(game, 'function achFillOne(el){', "window.addEventListener('beforeprint',achFillAll);\n") + cut(game, "document.addEventListener('keydown',e=>{if((e.key==='F3'", '\n') + 'globalThis.ACHF=ACHF;', ctx);
  for (const e of els) ctx.ACHF.todo.set(e.dataset.achFill, () => 'cards of ' + e.dataset.achFill);
  return { c, els, io: () => io, soon: () => vm.runInContext('achFillSoon()', ctx), key: e => keys.keydown(e), done: () => els.filter(e => e.grid.innerHTML).map(e => e.dataset.achFill),
    see: (...ix) => io.f(els.filter(e => io.on.has(e)).map(e => ({ target: e, isIntersecting: ix.includes(els.indexOf(e)) }))) };
}
test('only the groups near the reader are drawn, one at a time, and the others as they come near', () => {
  const r = register(6); r.soon(); r.c.go(5000); assert.deepEqual(r.done(), [], 'none before the observer has spoken');
  r.see(0, 1); r.c.go(31); assert.deepEqual(r.done(), ['k0'], 'one a moment'); r.c.go(5000); assert.deepEqual(r.done(), ['k0', 'k1']);
  r.see(2); r.c.go(5000); assert.deepEqual(r.done(), ['k0', 'k1', 'k2']); assert.equal(r.els[2].grid.innerHTML, 'cards of k2');
  assert.equal(r.io().o.rootMargin, '150% 0px');
});
test('a group the page emptied again on drawing is watched afresh', () => {
  const r = register(2); r.soon(); r.see(0); r.c.go(100); assert.deepEqual(r.done(), ['k0']);
  r.els[0].open = true; r.els[0].grid.innerHTML = ''; r.soon(); assert.ok(r.io().on.has(r.els[0])); r.c.go(100); assert.deepEqual(r.done(), [], 'not on what was seen before');
});
test('the browser\'s search has every card to look in; other keys draw nothing', () => {
  const r = register(4); r.soon(); r.key({ key: 'f' }); r.key({ key: 'a', ctrlKey: true }); assert.equal(r.done().length, 0);
  r.key({ key: 'f', ctrlKey: true }); assert.equal(r.done().length, 4);
  for (const k of [{ key: 'F3' }, { key: 'F', metaKey: true }]) { const q = register(2); q.soon(); q.key(k); assert.equal(q.done().length, 2); }
});
test('a browser without an observer draws them all just after, as before', () => { const r = register(3, false); r.soon(); r.c.go(1000); assert.equal(r.done().length, 3); });

/* ── 5. the World page's small maps ── */
function world({ kept, sig = 'gen1', broken = false, silent = false } = {}) {
  const c = clock(), st = { made: [], put: [] };
  const db = { transaction: () => ({ objectStore: () => ({ get: k => { assert.equal(k, 'wrt'); const q = {}; Promise.resolve().then(() => { q.result = kept; if (!silent) q.onsuccess(); }); return q; }, put: (v, k) => st.put.push([k, structuredClone(v)]) }) }) };
  const ctx = vm.createContext({ setTimeout: c.set, clearTimeout: c.clear, Uint8Array, RV_SIG: sig, REG: { id: 'home' }, MAP: { T: 'home land', npcLoc: {} }, embedLegacy: x => x, legacyMap: () => ({}), rlfDB: () => broken ? Promise.reject(new Error('no store')) : Promise.resolve(db),
    genGeom: (a, b) => ({ N: 4 }), genTerrain: (G, geo, id) => { st.made.push(id); return Uint8Array.from([0, 1, 2, geo.v]); } });
  vm.runInContext(cut(game, 'function hash(str){', '\n') + cut(game, 'const WR_PREV=new Map();', '\n') + cut(game, 'const WRK={', '\n') + cut(game, 'const wrkKey=', '\n') + cut(game, 'function wrkLoad(){', '\n}\n') + cut(game, 'function wrkTake(', '\n') + cut(game, 'function wrkKeep(', '\n}\n') + cut(game, 'function regionPreview(R){', '\n}\n'), ctx);
  return { c, st, load: () => vm.runInContext('wrkLoad()', ctx), look: R => vm.runInContext('regionPreview', ctx)(R) };
}
const A = { id: 'a', geo: { v: 3 } }, B = { id: 'b', geo: { v: 4 } };
test('a region\'s land is worked out once and taken from the store on the next visit', async () => {
  const one = world(); await one.load(); one.look(A); one.look(B); one.look(A); assert.deepEqual(one.st.made, ['a', 'b']);
  one.c.go(2000); await flush(); assert.equal(one.st.put.length, 1, 'kept in one go'); assert.equal(one.st.put[0][0], 'wrt');
  const two = world({ kept: one.st.put[0][1] }); await two.load(); assert.deepEqual([...two.look(A).T], [0, 1, 2, 3]); assert.deepEqual([...two.look(B).T], [0, 1, 2, 4]);
  assert.deepEqual(two.st.made, []); two.c.go(5000); await flush(); assert.equal(two.st.put.length, 0, 'nothing new to keep');
});
test('land kept by another build\'s generators, or of a region redrawn since, is made again', async () => {
  const one = world(); await one.load(); one.look(A); one.c.go(2000); await flush(); const kept = one.st.put[0][1];
  const gen = world({ kept, sig: 'gen2' }); await gen.load(); gen.look(A); assert.deepEqual(gen.st.made, ['a']);
  const geo = world({ kept }); await geo.load(); assert.equal(geo.look({ id: 'a', geo: { v: 9 } }).T[3], 9);
  const bad = world({ kept: { a: { k: kept.a.k, T: new Uint8Array(2) } } }); await bad.load(); bad.look(A); assert.deepEqual(bad.st.made, ['a'], 'nor one of another size');
});
test('the player\'s own region comes from its map and is never kept', async () => {
  const w = world(); await w.load(); assert.equal(w.look({ id: 'home', geo: {} }).T, 'home land'); w.c.go(5000); await flush(); assert.equal(w.st.put.length, 0);
});
test('a store that fails or does not answer only costs the working out', async () => {
  const f = world({ broken: true }); await f.load(); f.look(A); assert.deepEqual(f.st.made, ['a']);
  const s = world({ silent: true }), p = s.load(); await flush(); s.c.go(700); await p; s.look(A); assert.deepEqual(s.st.made, ['a']);
});
