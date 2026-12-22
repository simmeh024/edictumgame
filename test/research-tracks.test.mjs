// The six research tracks (22 December 2026; docs/research.md › The six tracks): Exploration, Culture and Statecraft
// beside the first three. Any two other tracks open a gate and a nation's best three raise its laboratory; the later
// tracks' research has a field of its own in the record (n.nrp.k2), which a tab open on an older build neither knows nor
// loses; every effect has its words and a place in the game where it works; and the sums of those that hang on a function.
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../functions/research-rules.js';
import { rowResearch, researchSummary } from '../functions/stats-research.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), HOUR = 36e5, DAY = 864e5, MIN = 60000;
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const HEAD = '/* ───────── the National Research Programme (22 November 2026) ─────────';
const PURE = cut(HEAD, '/* ── the record ──'), PART = cut('/* ───────── what Exploration, Culture and Statecraft do (22 December 2026)', '})(prvLoyAim);') + '})(prvLoyAim);';
const ctx = { Math, Object, Array, Number, JSON, String, Set, Map, Uint8Array, isFinite, console, roman: v => String(v), list: a => a.join(', '), clamp: (v, a, b) => Math.max(a, Math.min(b, v)), fmt1: v => String(Math.round(v * 10) / 10), STATS: {}, BUILDINGS: {}, statName: k => k, cap1: s => s };
vm.createContext(ctx);
vm.runInContext(PURE.replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
vm.runInContext(cut('const RS_FX_WORDS={', 'const rsFxLine=').replace(/^const /gm, 'var '), ctx);
const G = ctx, J = v => JSON.parse(JSON.stringify(v));
const tier = (k, top) => { const o = []; for (let t = 1; t <= top; t++) for (let s = 0; s < 5; s++) o.push(R.rsIdx(k, t, s)); return o; };
const set = (...ix) => { const b = R.rsBits(); ix.flat().forEach(i => R.rsPut(b, i)); return b; };
const keep = (p, ...ix) => { R.rsKeep(p, set(...ix)); return p; };

test('the record: the first 360 stay in k, the later tracks in k2, absent while empty; the game and the server agree', () => {
  const p = {};
  R.rsKeep(p, set(0, 359));assert.equal('k2' in p, false, 'nothing of the later tracks, no field');
  const old = p.k;R.rsKeep(p, set(0, 359, 360, 719));
  assert.equal(p.k, old, 'k reads as it always did');assert.equal(p.k2.length, 60);
  assert.deepEqual(R.rsList(R.rsBitsOf(p)), [0, 359, 360, 719]);
  const q = {};G.rsKeep(q, G.rsBits(p.k, p.k2));assert.deepEqual(J(q), p, 'the game writes the same');
  assert.deepEqual([...G.rsBitsOf(p)], [...R.rsBitsOf(p)]);
  R.rsKeep(p, set(5));assert.equal('k2' in p, false, 'and the field goes when it is empty again');
  assert.deepEqual([...R.rsBits('nonsense', '*'.repeat(60))], [...R.rsBits()], 'nonsense reads as nothing');
});

test('any two other tracks open a gate, and the best three raise the laboratory', () => {
  const i = R.rsIdx(3, 11, 1), own = tier(3, 10), open = (...o) => R.rsOpen(i, set(own, ...o), 0, null);
  assert.equal(open(), false);assert.equal(open(tier(4, 6)), false, 'one other track is not enough for Tier XI');
  for (const [a, b] of [[0, 1], [0, 5], [4, 5], [2, 4]]) assert.equal(open(tier(a, 6), tier(b, 6)), true, `tracks ${a} and ${b}`);
  for (const top of [[4, 0, 0, 0, 0, 0], [0, 0, 0, 4, 0, 0], [0, 4, 0, 0, 8, 0], [8, 0, 12, 0, 0, 8], [0, 16, 0, 16, 16, 0], [24, 0, 0, 24, 0, 24], [16, 16, 0, 0, 0, 0]]) {
    const b = set(...top.map((t, k) => tier(k, t))), sorted = set(...top.slice().sort((x, y) => y - x).map((t, k) => tier(k, t)));
    assert.equal(R.rsLevelMax(b), R.rsLevelMax(sorted), 'which tracks they are does not matter: ' + top);assert.equal(G.rsLevelMax(b), R.rsLevelMax(b));
  }
  assert.equal(R.rsLevelMax(set(tier(3, 24), tier(4, 24), tier(5, 24))), 8, 'the three later tracks alone reach the Eternal Academy');
  assert.equal(R.rsLevelMax(set(tier(3, 24), tier(4, 24))), 2, 'two tracks do not');
});

const T0 = Date.UTC(2026, 11, 22, 12);
const rec = (o = {}) => ({ founded: T0 - 60 * DAY, s: { sci: 50 }, nrp: { v: 1, a: T0 - 9 * DAY, i: T0 - 8 * DAY, ra: T0, re: 5000, rs: 1000, l: 0, st: 5, k: R.RS_EMPTY, q: [], ap: [], gr: 'f', ...o } });
const next = (b, f) => { const n = J(b); f(n.nrp, n); return n; };

test('the server: the later tracks are held to the same rules, and are never lost to a tab on an older build', () => {
  const x1 = R.rsIdx(3, 1, 1), before = rec(), now = T0 + 1000;
  const paid = next(before, p => { keep(p, x1);p.rs += R.rsCost(x1);p.ra = now; });
  assert.equal(R.rsSettle(paid, before, now, T0).ok, true);assert.ok(R.rsHas(R.rsBitsOf(paid.nrp), x1));
  const free = next(before, p => { keep(p, x1);p.ra = now; }), kf = R.rsSettle(free, before, now, T0);
  assert.equal(kf.ok, false);assert.equal('k2' in free.nrp, false, 'unpaid: taken back');
  /* an older build's save: no k2, and a study it could not read left out */
  const st = R.rsIdx(4, 5, 1), price = R.rsCost(st), have = [x1, tier(4, 4)];
  const now2 = T0 + HOUR, held = rec(keep({ rs: 2000, q: [[st, T0, T0 + 2 * HOUR, price, 0]] }, ...have));
  const oldTab = next(held, p => { delete p.k2;p.q = [];p.ra = now2; }), ko = R.rsSettle(oldTab, held, now2, T0);
  assert.equal(oldTab.nrp.k2, held.nrp.k2, 'the later tracks come back');assert.equal(ko.k2, held.nrp.k2, 'and the answer says so');
  assert.deepEqual(oldTab.nrp.q.map(e => e[0]), [st], 'and the study goes on');
  /* a study of each track at once: six */
  const all = rec(keep({ re: 1e6, rs: 0 }, ...[0, 1, 2, 3, 4, 5].map(k => tier(k, 4))));
  const six = next(all, p => { p.q = [0, 1, 2, 3, 4, 5].map(k => { const i = R.rsIdx(k, 5, 1);p.rs += R.rsCost(i);return [i, now, now + 2 * HOUR, R.rsCost(i), 0]; });p.ra = now; });
  assert.equal(R.rsSettle(six, all, now, T0).ok, true);assert.equal(six.nrp.q.length, 6);
});

test('the admin’s figures count six tracks', () => {
  const r = rec(keep({ c: 5, o: 0 }, tier(0, 4), tier(5, 6))), row = rowResearch({ ...r, ws: { e: 80 } }, T0).rs;
  assert.deepEqual(row.tt, [4, 0, 0, 0, 0, 6]);assert.deepEqual(row.tk, [20, 0, 0, 0, 0, 30]);assert.equal(row.n, 50);assert.equal(row.far, 6);
  const X = researchSummary([{ id: 'a', name: 'A', reg: 'r', t: T0, founded: r.founded, rs: row }], T0);
  assert.equal(X.tracks.length, 6);assert.equal(X.tracks[5].n, 30);assert.equal(X.per.length, 720);assert.equal(X.per[R.rsIdx(5, 6, 0)], 1);assert.equal(X.techs.find(b => b.a === 50).n, 1);
});

test('every effect is said in words and works somewhere in the game', () => {
  const later = G.RS_FX_KEYS.slice(G.RS_FX_KEYS.indexOf('cf') + 1);
  assert.equal(later.length, 32);
  for (const k of G.RS_FX_KEYS) { assert.ok(G.RS_FX_WORDS[k], k + ' has words');assert.ok(G.RS_FX_CAP[k] > 0, k + ' has a cap'); }
  const rest = src.replace(PURE, '');
  for (const k of later) assert.match(rest, new RegExp(`(rsFxN\\([^()]*(\\([^()]*\\))?[^()]*\\)|\\bF)\\.${k}\\b`), k + ' is read outside the tables');
  /* the caps are the catalogue's own totals: nothing is lost to them, and nothing is left over */
  for (const k of later) { const t = G.RS.reduce((s, r) => s + (r.fx[k] || 0), 0);assert.ok(Math.abs(t - G.RS_FX_CAP[k]) < 1e-9, `${k}: ${t} against ${G.RS_FX_CAP[k]}`); }
  assert.deepEqual(J(G.rsFxParts({ xo: 1, xd: 1, dr: 2, ld: 6, xt: 0.01, mc: 1, gl: 1 })), ['Expedition time −1%', 'Expeditions’ reach +1 hex', 'Rest between expeditions −1 minute', 'Salvage ships’ reach +2 hexes', 'Wait before a Dominion may join −6 hours', 'Governors’ loyalty +1', 'Mandate you can hold +1']);
  for (const r of G.RS.filter(r => r.k >= 3)) assert.ok(G.rsFxParts(r.fx).length, r.id + ' says what it does');
});

test('the sums of the effects that hang on a function', () => {
  const F = Object.fromEntries(G.RS_FX_KEYS.map(k => [k, 0])), n = { on: 1 }, other = {};
  Object.assign(F, { xr: 2, xc: 0.1, xo: 5, xt: 0.2, xd: 4, ds: 0.2, dr: 9, lc: 0.2, lv: 0.1, lu: 0.25, ro: 9, mv: 0.3, tk: 0.28, mf: 0.25, mr: 0.275, tg: 0.3, pd: 0.2, ap: 4, cm: 2.5, gl: 12 });
  const zero = Object.fromEntries(G.RS_FX_KEYS.map(k => [k, 0]));
  Object.assign(ctx, { S: { nation: n }, rsFxN: x => (x && x.on ? F : zero), EXP_MODS: [], DS_HM_MAX: 420, LND_RULES: { minMin: 30 }, LND_UNION: { odds: { min: 20, max: 90 } },
    xuResK: () => 1, expRange: () => 45, xuParty: () => ({ t: 1, cd: 7 * MIN, roll: 0 }), dsHarbours: () => [{ hm: 200, reach: 60 }, { hm: 400, reach: 80 }],
    lndCost: () => ({ food: 40, goods: 2 }), lndPlan: (T, c) => ({ ok: true, kind: c, ms: 100 * MIN }), lndUpkeepOf: () => ({ food: 4 }), lnuOdds: () => 85,
    mwVisitors: () => 100000, mwTakings: () => ({ goods: 10 }), mwFloorMs: () => 8 * HOUR, mwRestoreCost: () => ({ cost: { goods: 40 }, h: 8 }), fxTouristGoods: () => 10,
    pdCost: () => ({ food: 25, oil: 1 }), migAppeal: () => 50, cxMood: () => ({ v: 60, parts: [[5, 'Seat of government']] }), prvLoyAim: () => 80 });
  vm.runInContext(PART, ctx);
  assert.deepEqual(J(ctx.EXP_MODS[0](n)), [['your national research', 2]]);assert.deepEqual(J(ctx.EXP_MODS[0](other)), []);
  assert.equal(ctx.xuResK(n, 'food'), 0.9);assert.equal(ctx.expRange(n), 50);assert.equal(ctx.expRange(other), 45);
  assert.deepEqual(J(ctx.xuParty(n)), { t: 0.8, cd: 5 * MIN, roll: 0 }, 'a rest is never under five minutes');
  assert.deepEqual(J(ctx.dsHarbours(n)), [{ hm: 240, reach: 69 }, { hm: 420, reach: 89 }], 'a haul is held to the most there is');
  assert.deepEqual(J(ctx.lndCost(5, 'p', 't')), { food: 32, goods: 2 });assert.deepEqual(J(ctx.lndCost(5, 'h', 'g')), { food: 40, goods: 2 }, 'a hostile landing costs what it costs');
  assert.equal(ctx.lndPlan(0, 'p').ms, 90 * MIN);assert.equal(ctx.lndPlan(0, 'h').ms, 100 * MIN);
  assert.equal(ctx.lndUpkeepOf({}).food, 3, 'the player’s own by default');assert.equal(ctx.lndUpkeepOf({}, other).food, 4, 'another nation’s by its own research');
  assert.equal(ctx.lnuOdds(n), 90, 'the odds stay within their bounds');
  assert.equal(ctx.mwVisitors(n), 130000);assert.equal(ctx.mwTakings(n).goods, 12.8);assert.equal(ctx.mwFloorMs(2), 6 * HOUR);assert.equal(ctx.mwRestoreCost('x').cost.goods, 29);assert.equal(ctx.fxTouristGoods(n), 13);
  assert.deepEqual(J(ctx.pdCost(n)), { food: 20, oil: 1 });assert.equal(ctx.migAppeal({ n }), 54);
  const T = { owner: [0, 0], list: [{ n }], byId: { me: 0 } };
  assert.deepEqual(J(ctx.cxMood({ tT: T, c: 0, fid: 'me' })), { v: 63, parts: [[5, 'Seat of government'], [2.5, 'Cultural research']] });
  assert.equal(ctx.cxMood({ tT: T, c: 0, fid: 'them' }).v, 60, 'not in a city under occupation');
  assert.equal(ctx.prvLoyAim(n, { q: { g: {} } }), 92);assert.equal(ctx.prvLoyAim(n, { q: { g: { ac: 1 } } }), 80, 'an acting governor has none');
});
