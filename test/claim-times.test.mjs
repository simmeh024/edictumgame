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
const T = Date.UTC(2026, 11, 1), DAY = 864e5;

/* this device's store (IndexedDB, edictum-cache), which outlives the page */
function disk() {
  const kv = new Map(), req = v => { const q = {}; setImmediate(() => { q.result = v; q.onsuccess(); }); return q; };
  return { kv, open: async () => ({ transaction: () => ({ objectStore: () => ({ get: k => req(structuredClone(kv.get(k))), put(v, k) { kv.set(k, structuredClone(v)); } }) }) }) };
}
/* a page: a clock and a database of its own; a read answers after 100 ms, or fails for the keys in bad. day: how long after T it
   is opened; d: the device it is on (none: a browser that keeps nothing) */
function kit({ bad = new Set(), lat = 100, day = 10, d = null, rlfDB = d ? d.open : async () => { throw new Error('no store'); } } = {}) {
  const ctx = vm.createContext({
    Map, DAY, rlfDB, myId: () => 'me', Date: { now: () => T + day * DAY + ctx.now }, now: 0, timers: [], reads: [], drawn: 0, inAt: [], AC_EPOCH: 0, REG: { id: 'r' }, console,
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
/* 1 January 2027: a save stamps 200 claims at most, and the 240 of that day kept, past the 200th, what an earlier nation of the
   player had left on five hexes in November: taken off the nations that had claimed them a week before */
test('a time from long before the claim is an earlier claim’s: it counts as one without a stamp', async () => {
  const k = kit({ day: 40 }), t = T + 31 * DAY, late = { _ts: t + 9 }; k.raceT('u0', 'c9', t, late); await k.run();
  assert.equal(k.RACE.t.get('c9:u0'), T + 9, 'what the server has'); assert.equal(k.raceT('u0', 'c9', t, late), t + 9, 'from the record’s last save'); assert.equal(k.raceKnown('u0', 'c9', t, late), t + 9); assert.ok(!k.raceOpen('u0', 'c9', t)); assert.equal(k.reads.length, 1);
  assert.equal(k.raceT('u0', 'c9', T + DAY, null), T + 9, 'a clock a day ahead is still believed'); assert.equal(k.raceT('u0', 'c9', T - DAY, null), T + 9, 'and so is a claim saved a day late');
});
test('the page left without a database in the middle: what was read goes in, and nothing hangs', async () => {
  const k = kit(); ask(k, 200); await k.run(100); k.S.db = null; await k.run();
  assert.equal(k.RACE.busy, false); assert.equal(k.RACE.t.size, 40);
});

/* The times are kept on the device (24 December 2026): the region of Meridian asked the server some 4,000 times at every load. */
const load = async (d, day, f, o = {}) => { const k = kit({ d, day, ...o }); await k.raceKept(); f(k); await k.run(); return k; };
test('the next page load has the times at once, without a read or a drawing', async () => {
  const d = disk(), a = await load(d, 10, k => ask(k, 300)); assert.equal(a.reads.length, 300);
  const b = await load(d, 11, k => { ask(k, 300); assert.equal(k.raceT('u0', 'c100', T, null), T + 100); assert.equal(k.raceKnown('u0', 'c100', T, null), T + 100); assert.ok(!k.raceOpen('u0', 'c100', T)); });
  assert.equal(b.reads.length, 0); assert.equal(b.drawn, 0); assert.equal(b.RACE.t.size, 300);
  const c = await load(d, 12, k => ask(k, 340)); assert.equal(c.reads.length, 40, 'only what it has not seen');
  assert.equal((await load(d, 12, k => ask(k, 340))).reads.length, 0, 'and that is kept beside the rest');
});
test('asked before the device has answered, they are not read from the server either', async () => {
  const d = disk(); await load(d, 10, k => ask(k, 300));
  const k = kit({ d, day: 11 }); ask(k, 300); for (let i = 0; i < 9; i++) await k.run(1000); assert.equal(k.reads.length, 0); assert.equal(k.drawn, 1);
  ask(k, 300); assert.equal(k.raceT('u0', 'c100', T, null), T + 100);
});
test('a hex given up and claimed again is another claim: its time is read, not taken from the device', async () => {
  const d = disk(), late = T + 9 * DAY; await load(d, 10, k => ask(k, 3));
  const k = await load(d, 11, k => { ask(k, 3); k.RACE.t.clear(); assert.equal(k.raceT('u0', 'c100', late, null), late, 'the claim made since keeps its own time until it is read'); });
  assert.deepEqual([...k.reads], ['stamps/r/c100/u0']); assert.equal(d.kv.get('race:r').get('c100:u0')[0], late);
  assert.equal((await load(d, 12, k => k.raceT('u0', 'c100', late, null))).reads.length, 0);
});
test('a time less than a day old is not kept, nor a claim without one until it is a day old, nor the player’s own without one, nor a failed read', async () => {
  const d = disk(); await load(d, 0.9, k => { ask(k, 5); k.raceT('u0', 'c7', T, null); }); assert.equal(d.kv.size, 0, 'a day not yet over');
  const all = k => { ask(k, 5); k.raceT('u0', 'c7', T, null); k.raceT('me', 'c7', T, null); };
  await load(d, 2, all, { bad: new Set(['c101:u1']), rlfDB: d.open }); d.kv.get('race:r').delete('c101:u1');
  const k = await load(d, 3, all); assert.deepEqual([...k.reads].sort(), ['stamps/r/c101/u1', 'stamps/r/c7/me']);
  assert.equal(k.raceT('u0', 'c7', T, { _ts: T + 5 }), T + 5, 'a claim without a time counts from its record’s last save, as before');
});
test('a kept time is read again after 7 to 14 days, not all on one day, and what makes no sense is left out', async () => {
  const d = disk(); await load(d, 10, k => ask(k, 400));
  const n = {}; for (const day of [16.9, 20.5, 24.1]) { const e = { kv: new Map(structuredClone([...d.kv])) }; const x = disk(); x.kv.set('race:r', e.kv.get('race:r')); n[day] = (await load(x, day, k => ask(k, 400))).reads.length; }
  assert.equal(n[16.9], 0); assert.ok(n[20.5] > 100 && n[20.5] < 300, 'about half: ' + n[20.5]); assert.equal(n[24.1], 400);
  const m = d.kv.get('race:r'); m.set('c100:u0', 'x').set('c101:u1', [T, T + 1, T + 9e12]).set('c102:u2', [T, T + 40 * DAY, T + 15 * DAY]).set('c103:u0', [T, 'x', T + 15 * DAY]);
  assert.equal((await load(d, 11, k => ask(k, 400))).reads.length, 4); d.kv.set('race:r', { no: 'map' });
  assert.equal((await load(d, 11, k => ask(k, 400))).reads.length, 400);
});
test('a browser that keeps nothing, or whose store never answers, reads them as before', async () => {
  const a = kit(); ask(a, 100); await a.run(); assert.equal(a.reads.length, 100); assert.equal(a.raceT('u0', 'c100', T, null), T + 100);
  const b = kit({ rlfDB: () => new Promise(() => {}) }); ask(b, 100); await b.run(1900); assert.equal(b.reads.length, 0); await b.run(); assert.equal(b.reads.length, 100); assert.equal(b.RACE.busy, false);
});
test('the device is asked as soon as the game has the database, before the region comes in', () => {
  assert.match(src, /S\.db=db;S\.uid=uid;raceKept\(\);/);
});
