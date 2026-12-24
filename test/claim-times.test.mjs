// The server's times of contested claims go into the land together (raceFetch, game/parts/js/0050), 24 December 2026. They
// are read 40 at a time, and each batch used to go in on its own: it moved the times of its 40 claims, so the region's land,
// its provinces, cities and economy were all worked out again. In a region with 2,006 contested hexes that was over a
// hundred times after each load, about 2 seconds each, and any click in those minutes waited for one.
// Run with: node --test test/claim-times.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, a + ' … ' + b); return src.slice(i, j); };
const CODE = cut('const RACE={', '/* ── a capital on land') + cut('function raceSoon(', '/* ── battles: the referee');
const T = Date.UTC(2026, 11, 1);

/* a clock and a database of its own: a read answers after 100 ms, or fails for the keys in bad */
function kit({ bad = new Set(), lat = 100 } = {}) {
  const ctx = vm.createContext({
    now: 0, timers: [], reads: [], drawn: 0, inAt: [], AC_EPOCH: 0, REG: { id: 'r' }, console,
    S: { mode: 'world', view: 'shop', db: { doc: p => ({ get: () => { ctx.reads.push(p); const k = p.split('/')[2], uid = p.split('/')[3]; return new Promise((ok, no) => ctx.setTimeout(() => bad.has(k + ':' + uid) ? no(new Error('offline')) : ok(k === 'c7' ? { exists: false } : { exists: true, data: () => ({ t: { toMillis: () => T + Number(k.slice(1)) } }) }), lat)); } }) } },
    redrawMaps() { ctx.drawn++; }, render() { ctx.drawn++; },
    setTimeout: (f, ms) => { ctx.timers.push({ at: ctx.now + ms, f }); }, performance: { now: () => ctx.now },
  });
  vm.runInContext(CODE.replace(/^const (RACE|RACE_TRIES|RACE_HOLD)=/gm, 'var $1='), ctx);
  /* runs the clock to the end, or to ms: after each timer the promises settle; every change of rev is written down */
  ctx.run = async (ms = 1e9) => { let rev = ctx.RACE.rev; for (;;) { await new Promise(r => setImmediate(r)); if (ctx.RACE.rev !== rev) { rev = ctx.RACE.rev; ctx.inAt.push([ctx.now, ctx.RACE.t.size]); } ctx.timers.sort((a, b) => a.at - b.at); if (!ctx.timers.length || ctx.timers[0].at > ms) return; const t = ctx.timers.shift(); ctx.now = Math.max(ctx.now, t.at); t.f(); } };
  return ctx;
}
const ask = (k, n, from = 100) => { for (let i = 0; i < n; i++) k.raceT('u' + (i % 3), 'c' + (from + i), T, null); };

test('a thousand contested claims are read once each and go in together, with one drawing', async () => {
  const k = kit(); ask(k, 1000); await k.run();
  assert.equal(k.reads.length, 1000); assert.equal(new Set(k.reads).size, 1000);
  assert.deepEqual(k.inAt.map(x => x[1]), [1000], 'one change of the times, not twenty-five');
  assert.equal(k.drawn, 1); assert.equal(k.raceT('u0', 'c100', T, null), T + 100); assert.equal(k.RACE.busy, false);
});
test('until they are in, each claim keeps the time in its record and counts as still being read', async () => {
  const k = kit(); ask(k, 200); await k.run(250);
  assert.ok(k.reads.length > 40, 'the second batch is on its way'); assert.equal(k.RACE.t.size, 0);
  assert.equal(k.raceT('u0', 'c100', T, null), T); assert.equal(k.raceKnown('u0', 'c100', T, null), null); assert.ok(k.raceOpen('u0', 'c100', T));
  await k.run(); assert.equal(k.raceKnown('u0', 'c100', T, null), T + 100); assert.ok(!k.raceOpen('u0', 'c100', T));
});
test('the land worked out again meanwhile does not have them read twice', async () => {
  const k = kit(); ask(k, 200);
  for (let ms = 100; ms < 900; ms += 90) { await k.run(ms); ask(k, 200); }
  await k.run(); assert.equal(k.reads.length, 200); assert.equal(k.RACE.want.size, 0);
});
test('on a slow line they go in every 20 seconds or so, and none is read twice', async () => {
  const k = kit({ lat: 3000 }); ask(k, 400);
  for (let ms = 1000; ms < 40000; ms += 1500) { await k.run(ms); ask(k, 400); }
  await k.run(); assert.equal(k.inAt.length, 2, JSON.stringify(k.inAt)); assert.ok(k.inAt[0][0] >= 20000 && k.inAt[0][0] < 24000);
  assert.equal(k.RACE.t.size, 400); assert.equal(new Set(k.reads).size, 400); assert.equal(k.reads.length, 400);
});
test('a claim with no stamp, and one that could not be read, stand as before; the failed one is read again', async () => {
  const bad = new Set(['c101:u1']), k = kit({ bad }); ask(k, 60); k.raceT('u0', 'c7', T, null); await k.run(1000);
  assert.equal(k.RACE.t.get('c7:u0'), null); assert.equal(k.raceT('u0', 'c7', T, { _ts: T + 5 }), T + 5, 'it counts from its record’s last save');
  assert.equal(k.RACE.t.get('c101:u1'), false); assert.equal(k.raceT('u1', 'c101', T, null), T); assert.ok(k.raceOpen('u1', 'c101', T));
  bad.clear(); await k.run(); assert.equal(k.RACE.t.get('c101:u1'), T + 101);
});
test('the page left without a database in the middle: what was read goes in, and nothing hangs', async () => {
  const k = kit(); ask(k, 200); await k.run(100); k.S.db = null; await k.run();
  assert.equal(k.RACE.busy, false); assert.equal(k.RACE.t.size, 40);
});
