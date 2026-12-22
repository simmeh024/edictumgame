// The Moon, round two (20 December 2026, game/parts/js/2026-12-20-moon-move.js and the space engine in 0280/0290): a
// colony packs up and moves (5 minutes and 10 oil a tile), its people stand still on the road, the shared replay lands
// it at its departure and sends it to the nearest free tile when its site was taken; buildings travel as crates and
// rise to levels II and III; two building crews work through a queue of orders. These run the real code against
// small stand-ins. Run with: node --test test/moon-move.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { readFileSync, readdirSync } from 'node:fs';

const html = gameSource();
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
function cut(a, b) { const i = html.indexOf(a), j = html.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return html.slice(i, j); }
const line = start => { const l = html.split('\n').find(x => x.startsWith(start)); assert.ok(l, start); return l; };
const DAY = 864e5, MIN = 60000;

/* the space engine as the game has it, from the hex grid to terraforming, with the move's own helpers */
function engine(extra = {}) {
  const ctx = vm.createContext({ Math, Object, Date, Map, Set, Int32Array, Float64Array, Array, JSON, String, Number, parseInt, isFinite, performance, Infinity,
    NORM_HOOKS: [], COMMIT_HOOKS: [], HEX_W: 10, HEX_R: 6, DAY, REG: { id: 'r1' }, myId: () => 'me',
    regMs: ms => ms, regNow: (t = Date.now()) => t, nationColor: () => '#123456', safeColor: (c, d) => c || d,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), bMaterialCost: o => o, list: a => a.join(', '), fmt1: v => String(Math.round(v * 10) / 10), resName: r => r,
    S: { mode: 'local', worldAll: {}, nation: null }, ...extra });
  vm.runInContext([cut('const SP_CH=32', '/* ── terraforming'), fn('logistic'), fn('spShip'), line('const spPrinter='), fn('spCost'), fn('spHours'),
    fn('spJobs'), fn('spSlotAt'), line('const spMinAt='), line('const spRom='), fn('spMvTrip'), line('const spMvWait='), fn('spMvPos'), fn('spMvSiteProblem'),
    fn('spUnpackRec'), fn('spLvTxt'),
    'this.X={SPB,SP,spWorld,spEncK,spT,spNoLand,spDist,spRing,spColony,spRun,spState,spNorm,spEncU,spDecU,spEncCr,spDecCr,spDecB,spEncB,spLvM,spLvAt,spUnpk,spLandT,spMoving,spCost,spHours,spJobs,spSlotAt,spMinAt,spMvTrip,spMvWait,spMvPos,spMvSiteProblem,spUnpackRec,spLvTxt,SP_BLDS,SP_GAP,SP_MV_HEX,SP_MV_OIL,SP_MV_CD,SP_UNPACK,SP_LV_MAX,SP_UPF,SP_SLOTS,SP_QUEUE};'].join('\n'), ctx);
  return { ctx, ...ctx.X };
}
const E = engine(), B = E.SPB.moon;
/* a row of landable ground: tiles z0 … z0+60 */
let Z = -1;
for (let q = 100; q < 500 && Z < 0; q++) { const c = 200 * B.COLS + q; if ([...Array(61).keys()].every(d => !E.spNoLand(B, E.spT(B, c + d)))) Z = c; }

test('the numbers: 5 minutes and 10 oil a tile, 20 minutes to unpack, levels up to III at 1.5× and 2×, two crews and eight orders', () => {
  assert.deepEqual([E.SP_MV_HEX, E.SP_MV_OIL, E.SP_MV_CD, E.SP_UNPACK, E.SP_LV_MAX, E.SP_SLOTS, E.SP_QUEUE], [5, 10, 7 * DAY, 20, 3, 2, 8]);
  assert.deepEqual(Array.from(E.SP_UPF), [0, 1, 1.5, 2]);
  assert.deepEqual([1, 2, 3].map(E.spLvM), [1, 1.5, 2], 'each level adds half the first effect again');
  for (const k of ['ox', 'hf', 'rp', 'eh', 'fr']) assert.ok(E.SP_BLDS.moon[k], k);
  for (const k of ['rp', 'ob', 'eh', 'sp']) assert.equal(E.SP_BLDS.moon[k].nu, 1, k + ' has no levels');
  assert.deepEqual({ ...E.SP_BLDS.moon.fr.need }, { he: 3 });assert.equal(E.SP_BLDS.moon.fr.req, 50);
});

test('a trip: the distance in tiles, 5 minutes and 10 oil each, the oil halved by a finished Mass Driver, an outpost free', () => {
  const now = Date.now(), plain = { blds: [] }, md = { blds: [{ k: 'md', d: now - DAY }] };
  let tr = E.spMvTrip(B, plain, Z, Z + 40);
  assert.deepEqual([tr.d, tr.min, tr.ms, tr.oil, tr.half], [40, 200, 200 * MIN, 400, false]);
  tr = E.spMvTrip(B, md, Z, Z + 41);assert.deepEqual([tr.oil, tr.half], [205, true]);
  tr = E.spMvTrip(B, null, Z, Z + 40, true);assert.equal(tr.oil, 0);
  /* where the convoy is: the ends are the ends, half way is half the distance */
  assert.equal(E.spMvPos(B, Z, Z + 40, 0), Z);assert.equal(E.spMvPos(B, Z, Z + 40, 1), Z + 40);assert.equal(E.spDist(B, Z, E.spMvPos(B, Z, Z + 40, 0.5)), 20);
  const far = Z + 30 * B.COLS + 12;assert.equal(E.spDist(B, Z, E.spMvPos(B, Z, far, 0.5)), Math.round(E.spDist(B, Z, far) / 2));
  /* the next move: seven days after the trip began */
  assert.equal(E.spMvWait({ s: now - DAY }, now), 6 * DAY);assert.equal(E.spMvWait({ s: now - 8 * DAY }, now), 0);assert.equal(E.spMvWait(null, now), 0);
});

test('the record: upgrades (u), crates (cr) and the move (mv) are kept when sound, and a bad one drops only itself', () => {
  const t = Date.now() - 5 * DAY, u = E.spEncU([{ c: 5, sm: 10, dm: 600 }, { c: 5, sm: 700, dm: 900 }]);
  assert.equal(u, '5.a.go,5.jg.p0');
  const U = E.spDecU(B, t, u);assert.equal(U.length, 2);assert.equal(U[0].d, t + 610 * MIN);assert.equal(U[1].s, t + 700 * MIN);
  assert.equal(E.spDecU(B, t, '5.a'), null);assert.equal(E.spDecU(B, t, (B.N).toString(36) + '.1.1'), null, 'off the map');
  assert.deepEqual(Array.from(E.spDecCr(B, 'hd3,rs1'), x => ({ ...x })), [{ k: 'hd', l: 3 }, { k: 'rs', l: 1 }]);
  assert.equal(E.spDecCr(B, 'xx'), null);assert.equal(E.spDecCr(B, 'hd4'), null);assert.equal(E.spEncCr([{ k: 'sp', l: 1 }, { k: 'he', l: 2 }]), 'sp1,he2');
  const base = { t, c: Z, k: '', b: '', p: 1, pa: t, e: 3 }, mv = { t: t + DAY, a: t + DAY + 3 * 3600e3, f: Z + 50, s: t + DAY, n: 1, x: 50 };
  const v = E.spNorm({ moon: { ...base, u, cr: 'hd2,sp1', mv } }).moon;
  assert.equal(v.u, u);assert.equal(v.cr, 'hd2,sp1');assert.deepEqual({ ...v.mv }, mv);
  const bad = E.spNorm({ moon: { ...base, u: 'zz', cr: 'qq9', mv: { ...mv, a: mv.t - 1 } } }).moon;
  assert.ok(bad, 'the colony stays');assert.equal(bad.u, undefined);assert.equal(bad.cr, undefined);assert.equal(bad.mv, undefined);
  assert.equal(E.spNorm({ moon: { ...base, mv: { ...mv, t: t - 1 } } }).moon.mv, undefined, 'never before the colony landed');
  assert.equal(E.spNorm({ moon: { ...base, mv: { ...mv, f: B.N } } }).moon.mv, undefined, 'from a tile on the map');
  assert.deepEqual({ ...E.spNorm({ op: { t, c: Z, b: '', mv } }).op.mv }, mv, 'an outpost moves too');
  assert.equal(E.spNorm({ moon: { ...base, mv: { ...mv, r: 1 } } }).moon.mv.r, 1, 'turned back');
});

test('levels: each finished upgrade on a tile raises its building, and its room, growth and output with it', () => {
  const now = Date.now(), t = now - 10 * DAY, m = ms => Math.round((ms - t) / MIN);
  const o = { t, c: Z, k: E.spEncK(B, Z, [{ m: 1, cells: [Z + 1, Z + 2] }]), b: E.spEncB([{ k: 'hd', c: Z + 1, sm: 10, dm: 600 }, { k: 'im', c: Z + 2, sm: 10, dm: 600 }]), p: 1, pa: now, e: 3,
    u: E.spEncU([{ c: Z + 1, sm: m(now - 3 * DAY), dm: 600 }, { c: Z + 1, sm: m(now + DAY), dm: 600 }]) };
  const col = E.spColony(B, o, 0), hd = col.blds.find(b => b.k === 'hd'), im = col.blds.find(b => b.k === 'im');
  assert.equal(hd.u.length, 2);assert.equal(im.u, undefined);
  assert.equal(E.spLvAt(hd, now), 2, 'one upgrade done');assert.equal(E.spLvAt(hd, Infinity), 3, 'one under way');assert.equal(E.spLvAt(im, now), 1);
  const plain = E.spColony(B, { ...o, u: undefined }, 0);
  assert.ok(Math.abs(E.spState(col, now).K - E.spState(plain, now).K - 0.6) < 1e-9, 'a dome at level II: 1.8 million, not 1.2');
  assert.ok(Math.abs(E.spState(col, now + 2 * DAY).K - E.spState(plain, now).K - 1.2) < 1e-9, 'level III: 2.4 million');
  /* the price of a level: 1.5× and 2× the building's own, plus the shipping */
  assert.deepEqual({ ...E.spCost(B, 'hd', null, 2) }, { food: 312, iron: 960, goods: 450, oil: 200 });assert.deepEqual({ ...E.spCost(B, 'hd', null, 3) }, { food: 416, iron: 1280, goods: 600, oil: 200 });
  /* a Regolith Printer takes a quarter off the iron and the building time */
  const pr = { blds: [{ k: 'rp', d: now - DAY }] };
  assert.deepEqual({ ...E.spCost(B, 'hd', pr) }, { food: 208, iron: 480, goods: 300, oil: 200 });assert.equal(E.spHours(B, 'hd', pr), 12 + 6);
  assert.equal(E.spLvTxt(B, 'hd', 2, 0), 'room for 1.8 million');
});

test('on the road a colony stands still: no growth, no points until it arrives, then it carries on from where it stopped', () => {
  const now = Date.now(), t = now - 10 * DAY, T0 = now - DAY;
  const o = { t, c: Z, k: '', b: '', p: 2, pa: T0, e: 7.5, mv: { t: T0, a: T0 + DAY / 2, f: Z + 40, s: T0, n: 1, x: 40 } };
  const col = E.spColony(B, o, 0);
  assert.ok(E.spMoving(col, T0 + 3600e3));assert.ok(!E.spMoving(col, T0 + DAY));
  const mid = E.spRun(col, T0 + DAY / 4);assert.equal(mid.P, 2);assert.equal(mid.E, 7.5);
  const after = E.spRun(col, now), same = E.spRun(E.spColony(B, { t, c: Z, k: '', b: '', p: 2, pa: T0 + DAY / 2, e: 7.5 }, 0), now);
  assert.ok(after.E > 7.5);assert.equal(after.P, same.P);assert.equal(after.E, same.E);
  assert.equal(E.spLandT(o), T0, 'the replay lands it when it left');assert.equal(E.spLandT({ t }), t);
});

test('the shared replay: the new site is held from the moment the convoy leaves, and a taken site sends it to the nearest free tile', () => {
  const { ctx } = E, now = Date.now(), T0 = now - DAY, riv = (tR, c) => [{ id: 'riv', name: 'Rivalia', reg: 'r2', col: '#aa0000', fl: [], pt: '', sp: { moon: { t: tR, c, k: '', b: '', p: 1, pa: now, e: 3 } } }];
  const me = (c, mv) => ({ name: 'Mobilia', reg: 'r1', sp: { moon: { t: T0 - 5 * DAY, c, k: '', b: '', p: 1, pa: now, e: 3, mv } } });
  const mv = { t: T0, a: T0 + 3 * 3600e3, f: Z + 3 * B.COLS, s: T0, n: 1, x: 40 };
  /* Rivalia lands an hour after the convoy left, three tiles from its site: the convoy holds it, Rivalia's lander does not */
  E.SP.extra = riv(T0 + 3600e3, Z + 3);ctx.S.nation = me(Z, mv);
  let W = E.spWorld(B);assert.equal(W.byId.me.ok, true);assert.equal(W.byId.me.dv, undefined);assert.equal(W.byId.riv.ok, false);
  /* Rivalia landed an hour before: the convoy sets down on the nearest free tile, more than four tiles from Rivalia */
  E.SP.extra = riv(T0 - 3600e3, Z + 3);ctx.S.nation = me(Z, { ...mv });
  W = E.spWorld(B);const C = W.byId.me;
  assert.equal(W.byId.riv.ok, true);assert.equal(C.ok, true, 'it set down');assert.ok(C.dv >= 0);assert.equal(C.held[0], C.dv);
  assert.ok(E.spDist(B, C.dv, Z + 3) > E.SP_GAP, 'clear of Rivalia');
  const R = E.spDist(B, C.dv, Z);for (const x of E.spRing(B, Z, R - 1)) assert.ok(E.spNoLand(B, E.spT(B, x)) || E.spDist(B, x, Z + 3) <= E.SP_GAP, 'nothing nearer was free');
  /* a colony that never moved still loses a race for its site: nothing is found for it */
  ctx.S.nation = me(Z, undefined);ctx.S.nation.sp.moon.t = T0;
  assert.equal(E.spWorld(B).byId.me.ok, false);
  E.SP.extra = null;ctx.S.nation = null;
});

test('crates: unpacking puts the building on its tile for 20 minutes, with its levels, and the rest stay in the hold', () => {
  const now = Date.now(), t = now - 10 * DAY, o = { t, c: Z, k: '', b: E.spEncB([{ k: 'sa', c: Z, sm: 5, dm: 600 }]), cr: 'hd3,rs1,he2' };
  assert.equal(E.spUnpackRec(B, o, [{ i: 0, c: Z + 1 }, { i: 2, c: Z + 2 }], now), 2);
  assert.equal(o.cr, 'rs1');
  const bl = E.spDecB(B, t, o.b);assert.equal(bl.length, 3);
  const hd = bl.find(b => b.k === 'hd');assert.equal(hd.c, Z + 1);assert.equal(hd.dm, E.SP_UNPACK);assert.ok(E.spUnpk(hd));assert.ok(!E.spUnpk(bl.find(b => b.k === 'sa')));
  const U = E.spDecU(B, t, o.u);assert.equal(U.filter(x => x.c === Z + 1).length, 2, 'level III: two levels come with it');assert.equal(U.filter(x => x.c === Z + 2).length, 1);
  const col = E.spColony(B, o, 0);assert.equal(E.spLvAt(col.blds.find(b => b.k === 'hd'), now + 21 * MIN), 3);assert.equal(E.spLvAt(col.blds.find(b => b.k === 'hd'), now + 5 * MIN), 1);
  assert.deepEqual(Array.from(col.cr, x => ({ ...x })), [{ k: 'rs', l: 1 }]);
  E.spUnpackRec(B, o, [{ i: 0, c: Z + 3 }], now);assert.equal(o.cr, undefined, 'the hold is empty');
});

test('the queue: two crews, an order waits for the first to finish; unpacking is not building work', () => {
  const now = Date.now(), t = now - 10 * DAY, m = ms => Math.round((ms - t) / MIN);
  const col = E.spColony(B, { t, c: Z, k: '', b: E.spEncB([{ k: 'hd', c: Z, sm: m(now - 3600e3), dm: 180 }, { k: 'rs', c: Z + 1, sm: m(now - 7200e3), dm: 600 }, { k: 'sa', c: Z + 2, sm: m(now), dm: 20 }]), p: 1, pa: now, e: 3 }, 0);
  const jobs = E.spJobs(col, now);assert.deepEqual(Array.from(jobs, j => j.k), ['rs', 'hd'], 'the unpacking Solar Array is no job');
  assert.equal(E.spSlotAt(col, now), t + m(now - 3600e3) * MIN + 180 * MIN, 'the next crew is free when the dome is done');
  assert.equal(E.spSlotAt(col, now, jobs.slice(0, 1)), now, 'one crew free now');
  assert.equal(E.spSlotAt(col, now, []), now);
  assert.equal(E.spMinAt({ t }, now + 90 * 1000), Math.ceil((now + 90 * 1000 - t) / MIN), 'a later start rounds up');
});

test('the work under way is a list of its own: no other part styles its class (the map\'s .sp-q box made it a squeezed row)', () => {
  const q = fn('spQueueHTML');
  assert.match(q, /<ul class="sp-prog sp-jobs">/);
  assert.match(q, /<li\$\{act\?' class="sp-jw"':''\}>/, 'a waiting order (with Call off) is marked');
  for (const f of readdirSync(new URL('../game/parts/css/', import.meta.url))) {
    if (f === '2026-12-20-moon-move.css') continue;
    const css = readFileSync(new URL('../game/parts/css/' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(css, /\.sp-jobs?\b|\.sp-jw\b/, f + ' leaves the queue alone');
  }
  const own = readFileSync(new URL('../game/parts/css/2026-12-20-moon-move.css', import.meta.url), 'utf8');
  assert.doesNotMatch(own, /^\s*\.sp-q\b/m, 'the moon queue no longer borrows .sp-q');
  assert.match(own, /\.sp-jobs li\{grid-template-columns:minmax\(0,1fr\) auto;/);
});

test('the game wires it up: the Colony tab, the honours, the bell, the help', () => {
  assert.match(html, /const SP_SUBS=\{moon:\[\['mc','Mission Control'\],\['map','Map'\],\['col','Colony'\],\['oth','Others'\]\],mars:\[\['map','Map'\],\['col','Colony'\],\['oth','Others'\]\]\};/);
  /* the Colony tab only once there is a colony on that body, or an outpost on the Moon (before: Mission Control, Map, Others) */
  const subs = new Function(html.match(/const SP_SUBS=[^\n]*/)[0] + html.match(/const spSubsOf=[^\n]*/)[0] + 'return spSubsOf;')();
  assert.deepEqual(subs('moon', { sp: {} }).map(x => x[0]), ['mc', 'map', 'oth']);
  assert.deepEqual(subs('moon', { sp: { op: { c: 1 } } }).map(x => x[0]), ['mc', 'map', 'col', 'oth']);
  assert.deepEqual(subs('mars', { sp: { moon: {} } }).map(x => x[0]), ['map', 'oth']);
  assert.deepEqual(subs('mars', { sp: { mars: {} } }).map(x => x[0]), ['map', 'col', 'oth']);
  assert.match(html, /achDef\('exp','sp-moon-move','b','Nomads of the Moon'/);assert.match(html, /achDef\('exp','sp-moon-haul','s','The Long Haul','Move a colony or an outpost 300 tiles or more/);
  assert.match(html, /<p><b>Moving\.<\/b> A colony can pack up/);assert.match(html, /<p><b>Levels\.<\/b>/);
  assert.match(html, /out\.push\(\.\.\.spPointBell\(n,now,since\)\)/);
  assert.match(html, /Your colony has arrived on \$\{B\.nm\}/);assert.match(html, /Raised to level \$\{spRom/);assert.match(html, /Unpacked on \$\{B\.nm\}/);
  for (const a of ['sp-mv-go', 'sp-mv-back', 'sp-op-mv', 'sp-up', 'sp-cancel', 'sp-unpack', 'sp-unpack-all', 'sp-pt', 'sp-sf', 'sp-colgo']) assert.match(html, new RegExp(`a==='${a}'`), a);
});
