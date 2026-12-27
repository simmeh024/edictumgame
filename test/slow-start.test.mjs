// A page frozen by its own drawing starts as any other (27 Dec 2026): start-up's waits count the page's own time, and an
// answer that comes too late is used as it comes (src/shim.js; the drawing itself: test/lazy-draw.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { clock, turn } from './frozen-clock.mjs';
const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const cut = (s, from, to) => { const a = s.indexOf(from), b = s.indexOf(to, a); assert(a >= 0 && b > a, from + ' is there'); return s.slice(a, b); };

function waits() {
  const c = clock(), ctx = vm.createContext({ performance: c.performance, setTimeout: c.setTimeout, setInterval: c.setInterval, clearInterval: c.clearInterval, document: { get hidden() { return c.hidden; } } });
  vm.runInContext(cut(shim, 'function withinAwake(p, ms) {', '\n  function hang()'), ctx);
  const ask = (p, ms) => { const r = { said: '' }; ctx.withinAwake(p, ms).then(v => { r.said = 'yes ' + v; }, e => { r.said = 'no ' + (e.code || e.message); r.at = c.now(); }); return r; };
  return { c, ask };
}
test('a sign-in answered while the page was frozen for 17 s is taken, not given up', async () => {
  const { c, ask } = waits(); let answer; const r = ask(new Promise(ok => { answer = ok; }), 10000);
  await c.run(1000); c.freeze(17000); await c.run(300); assert.equal(r.said, '', 'still waiting when the page wakes');
  answer('user'); await c.run(300); assert.equal(r.said, 'yes user');
});
test('the freeze that CI had, a dozen drawings in a row, does not use up the ten seconds', async () => {
  const { c, ask } = waits(); const r = ask(new Promise(() => {}), 10000);
  for (let i = 0; i < 12; i++) { c.freeze(2700); await c.run(200); }
  assert.equal(r.said, '', Math.round(c.now() / 1000) + ' s gone by, and it still waits');
});
test('an answer waiting behind the last look is heard first', async () => {
  const { c, ask } = waits(); let answer; const r = ask(new Promise(ok => { answer = ok; }), 500);
  c.setTimeout(() => answer('late'), 500); await c.run(1000); assert.equal(r.said, 'yes late');
});
test('with no answer at all the wait ends when it should, on a page that is awake and on a hidden one', async () => {
  let w = waits(), r = w.ask(new Promise(() => {}), 10000); await w.c.run(9000); assert.equal(r.said, ''); await w.c.run(1500); assert.equal(r.said, 'no deadline-exceeded'); assert(r.at <= 10500, String(r.at));
  /* a hidden tab: the browser runs its timers once a minute, and that time counts in full */
  w = waits(); w.c.hidden = true; r = w.ask(new Promise(() => {}), 10000); w.c.freeze(60000); await w.c.run(500); assert.equal(r.said, 'no deadline-exceeded');
});
test('a refused sign-in is told at once, and start-up uses these waits', async () => {
  const { c, ask } = waits(), r = ask(Promise.reject(new Error('refused')), 10000); await turn(); await c.run(0); assert.equal(r.said, 'no refused');
  const boot = cut(shim, 'async function boot() {', 'A.uid = user.uid;');
  assert.match(boot, /withinAwake\(fs\.enablePersistence\(/); assert.match(boot, /user = await withinAwake\(asked, 10000\);/); assert.match(boot, /user = await withinAwake\(asked, 15000\);/);
  assert.match(boot, /asked\.then\(function \(u\) \{ if \(u\) lateOnline\(\); \}, function \(\) \{\}\);/, 'an answer that comes after all is used as it comes');
});
test('a late answer and the later look bring one reload between them, and at most two in ten minutes', async () => {
  const c = clock(), kept = new Map(); let loads = 0, writing = false; const A = {};
  const page = () => { const ctx = vm.createContext({ A, JSON, Array, Date: { now: () => 1e6 + c.now() }, SS: { get: k => kept.get(k) || null, set: (k, v) => kept.set(k, v) }, typing: () => writing, toast() {}, setTimeout: c.setTimeout, location: { reload() { loads++; } } });
    vm.runInContext(cut(shim, "var LATE_RELOAD = 'edictum.lateReload'", '/* a guest sign-in that failed is tried again'), ctx); return ctx; };
  let p = page(); writing = true; p.lateOnline(); p.lateOnline(); await c.run(20000); assert.equal(loads, 0, 'never while the player is typing');
  writing = false; await c.run(10000); assert.equal(loads, 1);
  p = page(); p.lateOnline(); await c.run(2000); assert.equal(loads, 2); p = page(); p.lateOnline(); await c.run(2000); assert.equal(loads, 2);
});
