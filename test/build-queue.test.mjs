// The construction queue (game/edictum.html "the construction queue", functions/build-rules.js, functions/stats-queue.js)
// and One Month at the Chancery (functions/shop-core.js founder days). The server's rules are pure and run here directly;
// the game's queue is driven in a browser by test/build-queue-page.mjs. Suggested by Loose Rock in the player survey.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { bqSettle, bqWorks, bqCapAt, bqMinMs, BQ_B, BQ_W, BQ_BASE, BQ_CLUB, BQ_UG_H, BQ_WALL_H, BQ_SKEW, BQ_QUICK_MS } from '../functions/build-rules.js';
import { rowQueue, queueSummary, queueDetail } from '../functions/stats-queue.js';
import { entitlement, addMonth, pickPeriod, FOUNDER_DAYS, CATALOGUE } from '../functions/shop-core.js';
import { gameBuildings } from './lib-buildings.mjs';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const H = 3600000, DAY = 86400000, NOW = Date.UTC(2026, 11, 1, 12);
const copy = v => JSON.parse(JSON.stringify(v));

test('the server knows the game’s buildings, upgrade blocks, walls and room', () => {
  const G = gameBuildings(html);
  assert.ok(Object.keys(G).length >= 70, 'the game’s buildings are read');
  assert.deepEqual(Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.h])), BQ_B, 'BQ_B is the game’s hours (node test/lib-buildings.mjs prints it afresh)');
  assert.deepEqual(Object.keys(G).filter(k => G[k].w), BQ_W, 'and its wonders');
  const ug = html.match(/const CX_UG=\[([\s\S]*?)\n\];/)[1];
  assert.deepEqual([...ug.matchAll(/,h:([\d.]+)\}/g)].map(m => +m[1]), BQ_UG_H, 'the upgrade blocks’ share of time');
  const wall = html.match(/const CX_WALL=\[null,([^\n]*)\];/)[1];
  assert.deepEqual([0, ...[...wall.matchAll(/h:(\d+)\}/g)].map(m => +m[1])], BQ_WALL_H, 'the walls’ hours');
  assert.match(html, /const BQ_BASE=5,BQ_CLUB=8,/);
  assert.equal(BQ_BASE, 5); assert.equal(BQ_CLUB, 8);
  assert.equal(CATALOGUE.products.vip.queue, BQ_CLUB, 'the Club’s room in the catalogue');
  assert.equal(CATALOGUE.products.founder.clubDays, 30, 'One Month at the Chancery');
});

test('the room: eight while the Club’s runs cover the moment, five otherwise', () => {
  const vip = { runs: [{ s: NOW - DAY, e: NOW + DAY }] };
  assert.equal(bqCapAt(vip, NOW), 8);
  assert.equal(bqCapAt(vip, NOW + 2 * DAY), 5, 'a membership that ended');
  assert.equal(bqCapAt(null, NOW), 5); assert.equal(bqCapAt({ runs: 'x' }, NOW), 5);
});

/* a nation with one city: a Farm under way (the builders' work), and n waiting buildings after it */
function nation(waiting = 0, o = {}) {
  const keys = ['sawmill', 'mine', 'market', 'theatre', 'housing', 'hospital', 'barracks', 'university', 'library', 'harbour'];
  let t = NOW + 2 * H;
  const b = [{ k: 'farm', s: NOW - H, d: NOW + 2 * H, p: { timber: 10 } }];
  for (let i = 0; i < waiting; i++) { const ms = BQ_B[keys[i]] * H; b.push({ k: keys[i], s: t, d: t + ms, p: { timber: 5, goods: 2 }, q: 1 }); t += ms; }
  return { name: 'Ledgerland', stock: { food: 0, timber: 100, iron: 0, oil: 0, goods: 0 }, cities: [{ id: 'c1', c: 5, b, ...o }] };
}
const settle = (n, before, cap, savedAt = NOW - 60000) => bqSettle(n, before, NOW, savedAt, cap);

test('a save keeps to the room: five waiting for everyone, eight for the Club; works under way do not count', () => {
  const before = nation(0);
  let n = nation(5);
  assert.deepEqual(settle(n, before, 5), { ok: true }, 'one under way and five waiting');
  n = nation(6);
  let k = settle(n, before, 5);
  assert.equal(k.ok, false);
  assert.deepEqual(k.x, ['c1:hospital'], 'the newest new work comes out');
  assert.equal(n.cities[0].b.length, 6);
  assert.equal(n.stock.timber, 105, 'with what it cost back in the stockpile');
  assert.equal(n.stock.goods, 2);
  n = nation(8);
  assert.deepEqual(settle(n, before, 8), { ok: true }, 'eight for a member');
  n = nation(9);
  k = settle(n, before, 8);
  assert.deepEqual(k.x, ['c1:library'], 'the ninth');
});

test('after the Club ends, every work already waiting stays; nothing new joins until fewer than five wait', () => {
  const before = nation(7);
  let n = copy(before);
  assert.deepEqual(settle(n, before, 5), { ok: true }, 'all seven stay');
  n = nation(8);
  const k = settle(n, before, 5);
  assert.deepEqual(k.x, ['c1:university'], 'an eighth does not');
  assert.equal(n.cities[0].b.filter(b => b.s > NOW).length, 7);
});

test('a new work takes its building’s time: a forged short one comes out; a nation’s first three may be quick', () => {
  const before = nation(1);
  let n = copy(before);
  n.cities[0].b.push({ k: 'theatre', s: n.cities[0].b[1].d, d: n.cities[0].b[1].d + 60000, p: { timber: 4 } });
  let k = settle(n, before, 5);
  assert.deepEqual(k.x, ['c1:theatre'], 'a three-hour building in a minute');
  /* the speed-ups together can take off most of it, never all */
  n = copy(before);
  const s = n.cities[0].b[1].d;
  n.cities[0].b.push({ k: 'theatre', s, d: s + 3 * H * 0.15 });
  assert.deepEqual(settle(n, before, 5), { ok: true }, 'a theatre at 15% of its hours is within what the bonuses allow');
  /* a new nation's first buildings go up in minutes (QB_MS) */
  const fresh = { name: 'Newland', stock: {}, cities: [{ id: 'c1', c: 5, b: [] }] };
  n = copy(fresh); n.cities[0].b.push({ k: 'farm', s: NOW, d: NOW + 2 * 60000 });
  assert.deepEqual(settle(n, fresh, 5), { ok: true });
  assert.equal(bqMinMs({ w: 'b', k: 'colossus' }, true), 24 * H * 0.1, 'never a wonder');
  assert.equal(bqMinMs({ w: 'b', k: 'farm' }, true), BQ_QUICK_MS);
});

test('a work the save already had keeps its time; reordering moves start and end together', () => {
  const before = nation(2);
  let n = copy(before);
  n.cities[0].b[2].d = n.cities[0].b[2].s + 60000;
  let k = settle(n, before, 5);
  assert.equal(k.ok, false);
  assert.equal(k.f[0].id, 'c1:mine');
  assert.equal(n.cities[0].b[2].d - n.cities[0].b[2].s, BQ_B.mine * H, 'its time is given back');
  /* the two waiting ones swapped: each keeps its length, one after the other */
  n = copy(before);
  const [, a, b] = n.cities[0].b, la = a.d - a.s, lb = b.d - b.s;
  b.s = NOW + 2 * H; b.d = b.s + lb; a.s = b.d; a.d = a.s + la;
  assert.deepEqual(settle(n, before, 5), { ok: true });
});

test('one work at a time in each crew: a waiting one that overlaps starts when the one ahead ends', () => {
  const before = nation(0);
  const n = copy(before);
  n.cities[0].b.push({ k: 'sawmill', s: NOW + H, d: NOW + 3 * H, p: { timber: 5 } });
  const k = settle(n, before, 5);
  assert.equal(k.ok, false);
  assert.deepEqual(k.f, [{ id: 'c1:sawmill', s: NOW + 2 * H, d: NOW + 4 * H }], 'after the Farm');
  /* works under way are the game's, as before the queue: a test or an older build that runs two is left alone */
  const n3 = copy(before);
  n3.cities[0].b.push({ k: 'sawmill', s: NOW, d: NOW + 2 * H });
  assert.deepEqual(settle(n3, before, 5), { ok: true });
  /* the upgrade crew: a block of an unfinished building waits for it */
  const b2 = { name: 'U', stock: {}, cities: [{ id: 'c1', c: 5, b: [{ k: 'farm', s: NOW - H, d: NOW + 2 * H }, { k: 'mine', s: NOW - 9 * DAY, d: NOW - 8 * DAY, ug: 1 }] }] };
  const n2 = copy(b2);
  n2.cities[0].b[0].uq = [{ u: 1, s: NOW + H, d: NOW + 2 * H, q: 1 }];
  const k2 = settle(n2, b2, 5);
  assert.deepEqual(k2.f, [{ id: 'c1:farm:1', s: NOW + 2 * H, d: NOW + 3 * H }], 'the Farm’s first upgrade once the Farm is up');
});

test('works under way are left alone; waiting upgrades follow their blocks; a city new to this save is its own', () => {
  const before = nation(0);
  let n = copy(before);
  /* a running build finished early by a test (onboarding moves the first building's end) or started long ago: not the queue's */
  n.cities[0].b[0].d = NOW - 1000;
  n.cities[0].b.push({ k: 'sawmill', s: NOW - BQ_SKEW - 10 * 60000, d: NOW + 60000 });
  assert.deepEqual(settle(n, before, 5, NOW - 60000), { ok: true });
  /* blue queued with nothing below it */
  const b2 = { name: 'U', stock: {}, cities: [{ id: 'c1', c: 5, b: [{ k: 'mine', s: NOW - 9 * DAY, d: NOW - 8 * DAY, ug: 1 }] }] };
  n = copy(b2); n.cities[0].b[0].uq = [{ u: 3, s: NOW + H, d: NOW + 6 * H, p: { timber: 9 } }];
  assert.deepEqual(settle(n, b2, 5).x, ['c1:mine:3']);
  n = copy(b2); n.cities[0].b[0].uu = { u: 2, s: NOW, d: NOW + 3.2 * H }; n.cities[0].b[0].uq = [{ u: 3, s: NOW + 3.2 * H, d: NOW + 8 * H }];
  assert.deepEqual(settle(n, b2, 5), { ok: true }, 'green under way, blue after it');
  /* a city founded or taken in this save: nothing of its own to check */
  n = copy(before); n.cities.push({ id: 'q9', c: 9, b: [{ k: 'farm', s: NOW, d: NOW + 1000 }, { k: 'mine', s: NOW, d: NOW + 1000 }] });
  assert.deepEqual(settle(n, before, 5), { ok: true });
  /* granted at once (finished when it appears): not construction */
  n = copy(before); n.cities[0].b.push({ k: 'theatre', s: NOW - 1000, d: NOW - 1000 });
  assert.deepEqual(settle(n, before, 5), { ok: true });
});

test('taking out a waiting building takes its queued upgrades with it, all refunded', () => {
  const before = nation(5);
  const n = nation(6);
  n.cities[0].b[6].uq = [{ u: 1, s: n.cities[0].b[6].d, d: n.cities[0].b[6].d + 2 * H, p: { iron: 3 }, q: 1 }];
  const k = settle(n, before, 5);
  assert.deepEqual(k.x.sort(), ['c1:hospital', 'c1:hospital:1']);
  assert.equal(n.stock.iron, 3);
});

test('the works as the server reads them', () => {
  const n = nation(1);
  n.cities[0].wu = { l: 1, s: NOW, d: NOW + 4 * H }; n.cities[0].wq = [{ l: 2, s: NOW + 4 * H, d: NOW + 12 * H }];
  n.cities[0].b[0].tu = { l: 2, ln: 'x', s: NOW, d: NOW + H };
  assert.deepEqual(bqWorks(n).map(x => x.id), ['c1:farm', 'c1:farm:t', 'c1:sawmill', 'c1:w1', 'c1:w2']);
});

/* 4 December 2026, a player: a queue in a captured capital came out twice "as the city is not in your hands", a moment
   after the page loaded. Until the war records are read, the capital's old nation still has its capital on that hex (the
   capital moves are applied to its record only then), so the city read as not yours, and the tick took the works out. */
test('a city is out of hand only once the map knows, and only after two minutes of looks that find it so', () => {
  const cutFn = name => { const at = html.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name);
    let i = html.indexOf('{', at), d = 0; for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}' && --d === 0) break; }
    return html.slice(at + 1, i + 1); };
  const ms = html.match(/const BQ_OUT_MS=([^,]+),BQ_OUT=new Map\(\);/);
  assert.ok(ms, 'BQ_OUT_MS and BQ_OUT');
  const settle = html.match(/\nconst WR_SETTLE=(\d+);/);
  assert.ok(settle, 'WR_SETTLE');
  const ctx = vm.createContext({ BQ_OUT: new Map(), S: { mode: 'world' }, worldHeardAt: 0, WR: { ready: false, err: '', live: true, at: 0 }, FC: { ready: false }, HELD: new Set(), Date });
  vm.runInContext(`var BQ_OUT_MS=${ms[1]},WR_SETTLE=${settle[1]};${cutFn('wrHeard')};${cutFn('bqMapReady')};${cutFn('bqStranded')};function bqHeldIds(){return HELD;}`, ctx);
  assert.equal(ctx.BQ_OUT_MS, 120000);
  const ready = (o) => { Object.assign(ctx, o); return vm.runInContext('bqMapReady()', ctx); };
  assert.equal(ready({}), false, 'the region not heard yet');
  assert.equal(ready({ worldHeardAt: 1 }), false, 'the war records not read yet');
  assert.equal(ready({ WR: { ready: true, err: '', live: false, at: Date.now() } }), false, 'the war records from this browser\u2019s copy only, just now');
  assert.equal(ready({ WR: { ready: true, err: '', live: true, at: Date.now() } }), false, 'the free cities not read yet');
  assert.equal(ready({ FC: { ready: true } }), true, 'all in');
  ctx.S = { mode: 'local' }; assert.equal(ready({ worldHeardAt: 0 }), true, 'a game on this device alone knows at once');
  ctx.S = { mode: 'world' }; vm.runInContext('delete globalThis.FC', ctx); assert.equal(ready({ worldHeardAt: 1 }), false, 'no free-city record at all: not yet');
  ctx.FC = { ready: true };

  const W = [{ id: 'aw:housing:3', cid: 'aw', wait: true }, { id: 'aw:housing:4', cid: 'aw', wait: true }, { id: 'aw:farm', cid: 'aw', wait: false }, { id: 'h:mine', cid: 'h', wait: true }];
  ctx.HELD = new Set(['h']);
  const look = (t) => Array.from(vm.runInContext(`bqStranded(${JSON.stringify(W)},${t})`, ctx), w => w.id);
  assert.deepEqual(look(NOW), [], 'the first look only notes it');
  assert.equal(ctx.BQ_OUT.get('aw'), NOW);
  assert.deepEqual(look(NOW + 119999), [], 'not before two minutes');
  assert.deepEqual(look(NOW + 120000), ['aw:housing:3', 'aw:housing:4'], 'then its waiting works, and only those');
  ctx.HELD = new Set(['h', 'aw']);
  assert.deepEqual(look(NOW + 130000), [], 'back in hand');
  assert.equal(ctx.BQ_OUT.size, 0, 'and forgotten');
  ctx.HELD = new Set(['h']);
  assert.deepEqual(look(NOW + 140000), [], 'out again: the two minutes start again');
  assert.deepEqual(look(NOW + 259999), []);
  assert.deepEqual(look(NOW + 260000), ['aw:housing:3', 'aw:housing:4']);
  ctx.BQ_OUT.clear(); ctx.WR = { ready: false, err: '', live: true, at: 0 };
  assert.deepEqual(look(NOW), [], 'while the map does not know, nothing comes out');
  assert.equal(ctx.BQ_OUT.size, 0, 'and nothing is noted');

  /* the tick and the sweep both look through it, not at the map directly */
  const due = cutFn('bqDue');
  assert.match(due, /bqStranded\(bqWorks\(n,now\),now\)/);
  assert.doesNotMatch(due, /bqHeldIds/);
  const sweep = html.slice(html.indexOf('/* the sweep, after every other hook'), html.indexOf('/* queued works finished'));
  assert.match(sweep, /strand=bqStranded\(W1,now\)/);
  assert.doesNotMatch(sweep, /bqHeldIds/);
});

test('statistics: who queues, how much, Club and standard, done and taken out, held materials and odd queues', () => {
  const a = { cities: [{ b: [{ k: 'farm', s: NOW + H, d: NOW + 3 * H, p: { timber: 10 } }, { k: 'mine', s: NOW - H, d: NOW + H, uq: [{ u: 1, s: NOW + 2 * H, d: NOW + 3 * H, p: { iron: 4 } }] }], wq: [{ l: 1, s: NOW + 40 * DAY, d: NOW + 41 * DAY }] }], bqs: { a: 9, d: 5, c: 1, i: 1, m: 4, k: 8 } };
  const r = rowQueue(a, NOW).queue;
  assert.deepEqual({ w: r.w, r: r.r, a: r.a, d: r.d, c: r.c, i: r.i, m: r.m, k: r.k, st: r.st }, { w: 3, r: 1, a: 9, d: 5, c: 1, i: 1, m: 4, k: 8, st: 1 });
  assert.deepEqual(r.h, { timber: 10, iron: 4 });
  assert.deepEqual(rowQueue({ cities: [] }, NOW), {}, 'a nation that never queued adds nothing');
  const b = rowQueue({ cities: [{ b: [{ k: 'farm', s: NOW + H, d: NOW + 2 * H, p: { timber: 2 } }] }], bqs: { a: 1 } }, NOW);
  const S = queueSummary([{ id: 'x', name: 'A', ...rowQueue(a, NOW) }, { id: 'y', name: 'B', ...b }, { id: 'z' }]);
  assert.equal(S.nations, 2); assert.equal(S.using, 2); assert.equal(S.waiting, 4); assert.equal(S.avg, 2);
  assert.deepEqual([S.club.nations, S.base.nations], [1, 1]);
  assert.deepEqual([S.added, S.done, S.cancelled, S.invalid, S.peak], [10, 5, 1, 1, 4]);
  assert.deepEqual(S.avgHeld, { timber: 6, iron: 2 });
  assert.deepEqual(S.stuck, [['x', 'A', 1]]);
  const D = queueDetail({ cities: [{ id: 'c1', nm: 'Kiln', b: [{ k: 'farm', s: NOW + H, d: NOW + 2 * H, p: { timber: 2 } }] }] }, NOW);
  assert.deepEqual(D, [{ w: 'b', c: 'Kiln', k: 'farm', s: NOW + H, d: NOW + 2 * H, p: { timber: 2 }, wait: true }]);
});

/* One Month at the Chancery */
const tx = (id, product, o = {}) => ({ id, product, ok: true, ck: true, status: 'completed', created: Date.UTC(2026, 10, 1), paid: Date.UTC(2026, 10, 1, 1), period: null, sub: '', ...o });
const founder = tx('txn_f', 'founder');

test('the Founder’s Package brings thirty days of the Club: from when they are given, the same Club as a paid one', () => {
  assert.equal(FOUNDER_DAYS, 30);
  const at = Date.UTC(2026, 11, 2);
  let e = entitlement({ txs: [founder], now: at + DAY, founderDays: { at } });
  assert.equal(e.vip.from, at); assert.equal(e.vip.until, at + 30 * DAY);
  assert.equal(e.vip.plan, 'founder'); assert.equal(e.vip.status, 'founder'); assert.equal(e.vip.renews, 0, 'nothing renews');
  assert.equal(e.vip.cancelAt, 0);
  assert.deepEqual(e.fdays, { at, bank: 0, s: at, e: at + 30 * DAY });
  assert.deepEqual(e.vip.fd, e.fdays);
  assert.equal(pickPeriod(e.vip, at + DAY).s, at, 'with a pick of the collection, as any month');
  /* no record of them, no days; a refunded package takes them back */
  assert.equal(entitlement({ txs: [founder], now: at }).vip, null);
  assert.equal(entitlement({ txs: [founder], now: at, adjs: [{ txn: 'txn_f', action: 'refund', status: 'approved', type: 'full' }], founderDays: { at } }).vip, null);
  assert.equal(entitlement({ txs: [], now: at, founderDays: { at } }).vip, null, 'never without the package');
});

test('existing membership time is kept: the days begin where a granted or won membership ends', () => {
  const at = Date.UTC(2026, 11, 2);
  let e = entitlement({ txs: [founder], now: at, comp: { at: at - DAY, until: at + 10 * DAY }, founderDays: { at } });
  assert.equal(e.vip.until, at + 40 * DAY);
  e = entitlement({ txs: [founder], now: at, prizes: [at], founderDays: { at } });
  assert.equal(e.vip.until, addMonth(at) + 30 * DAY, 'after a won month');
  /* a paid month cancelled at its end: the days follow it */
  const t0 = at - 5 * DAY, m1 = addMonth(t0), paid = tx('txn_v', 'vip', { sub: 'sub_v', paid: t0, period: { s: t0, e: m1 } });
  e = entitlement({ txs: [founder, paid], subs: { sub_v: { status: 'active', cancelAt: m1, firstTxn: 'txn_v' } }, now: at, founderDays: { at } });
  assert.equal(e.vip.until, m1 + 30 * DAY); assert.equal(e.fdays.s, m1);
});

test('a subscription that renews keeps the days banked, never paid twice; moving the next payment uses them', () => {
  const at = Date.UTC(2026, 11, 2), t0 = at - 5 * DAY, m1 = addMonth(t0), paid = tx('txn_v', 'vip', { sub: 'sub_v', paid: t0, period: { s: t0, e: m1 } });
  const subs = { sub_v: { status: 'active', next: m1, firstTxn: 'txn_v' } };
  let e = entitlement({ txs: [founder, paid], subs, now: at, founderDays: { at } });
  assert.equal(e.vip.until, m1, 'membership as paid');
  assert.equal(e.vip.renews, m1);
  assert.deepEqual(e.fdays, { at, bank: 30 });
  assert.equal(e.vip.fd.bank, 30);
  /* Paddle billed the next payment thirty days later (step fduse): the days fill the gap */
  const use = { at, sub: 'sub_v', from: m1, to: m1 + 30 * DAY, st: 'ok' };
  e = entitlement({ txs: [founder, paid], subs: { sub_v: { ...subs.sub_v, next: m1 + 30 * DAY } }, now: at, founderDays: { at, use } });
  assert.equal(e.vip.until, m1 + 30 * DAY); assert.deepEqual(e.fdays, { at, bank: 0, s: m1, e: m1 + 30 * DAY, used: 1 });
  /* asked but not confirmed by Paddle: still banked */
  e = entitlement({ txs: [founder, paid], subs, now: at, founderDays: { at, use: { ...use, st: 'asked' } } });
  assert.equal(e.fdays.bank, 30);
});

test('the Shop, the Club’s comparison and How to Play name the new privileges', () => {
  assert.match(html, /\['Works waiting in the construction queue','5','8'\]/);
  assert.match(html, /The Extended Construction Ledger:<\/b> schedule up to eight building and upgrade tasks instead of five\./);
  assert.match(html, /\['One Month at the Chancery','In recognition of your early support for Edictum, the Founder’s Package includes thirty complimentary days of Chancery Club membership/);
  assert.match(html, /HELP_EXT\.push\(\{k:'construction-queue',t:'The construction queue'/);
  assert.match(html, /suggested by Loose Rock in the player survey/);
  assert.match(html, /The Chancery’s construction ledger is full\. Chancery Club members may schedule up to eight tasks ahead\./);
  assert.match(html, /<h2 class="h2" id="fdl-h">A Gift from the Chancery<\/h2>/);
  assert.match(fs.readFileSync(new URL('../src/pricing.html', import.meta.url), 'utf8'), /The Extended Construction Ledger:<\/strong> schedule up to eight building and upgrade tasks instead of five\./);
  assert.match(fs.readFileSync(new URL('../src/pricing.html', import.meta.url), 'utf8'), /One Month at the Chancery<\/strong>: thirty complimentary days/);
  assert.match(fs.readFileSync(new URL('../src/precios.html', import.meta.url), 'utf8'), /hasta ocho construcciones y mejoras en lugar de cinco/);
});
