// The Foreign Exchange Bureau at work (12 December 2026): gold in the Central Bank's vault, and tourists and migrants
// that follow the published rate. The game's section (game/parts/js/2026-12-12-fx-gold-and-travel.js) is evaluated on
// its own with stand-ins, and its vault formula is checked against the daily job's (jobs/fx/engine.mjs).
// Run with: node --test test/fx-vault.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../jobs/fx/engine.mjs';
import { gameSource } from '../game/source.mjs';

const GAME = gameSource();
const DAY = E.DAY, T0 = Date.UTC(2026, 11, 12, 6, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function gameFn(name) {
  const a = GAME.indexOf('function ' + name + '(');
  assert.ok(a >= 0, 'the game has function ' + name);
  let i = GAME.indexOf('{', a), depth = 0;
  for (; i < GAME.length; i++) { const c = GAME[i]; if (c === '{') depth++; else if (c === '}' && --depth === 0) break; }
  return GAME.slice(a, i + 1);
}
const PURE_A = '/* ── the vault and travel: pure helpers', PURE_B = '/* ── the vault and travel: end of pure helpers ── */';
const SEC_A = '/* ───────── the Foreign Exchange Bureau at work: gold in the vault', SEC_B = '/* end of the Bureau at work: gold in the vault, tourists and migrants */';
function pure(extra = {}) {
  const a = GAME.indexOf(PURE_A), b = GAME.indexOf(PURE_B);
  assert.ok(a > 0 && b > a, 'the game marks the vault and travel pure helpers');
  const ctx = vm.createContext({ clamp, ...extra });
  vm.runInContext(GAME.slice(a, b) + '\nthis.P={FXV_PER,FXV_TOP,FXV_MAX,FXT_GOODS,FXT_ARR,FXT_PULL,cuVaultBank,cuVaultBars,cuVaultPts,fxTravel};', ctx);
  return ctx.P;
}
/* the whole section, with stand-ins for what it wraps and reads */
function section(over = {}) {
  const a = GAME.indexOf(SEC_A), b = GAME.indexOf(SEC_B);
  assert.ok(a > 0 && b > a, 'the game marks the section');
  const id = f => f, listeners = [];
  const ctx = vm.createContext({
    clamp, DAY, S: { nation: null }, STOCK_ADDS: [], COMMIT_HOOKS: [], NORM_HOOKS: [], HELP_EXT: [{ k: 'currency', body: () => '<p>Currencies.</p>' }],
    RARE_FN: { gold: { bd: () => '<p>Gold.</p>' } }, rbdParts: () => ({ stock: [], used: [] }), migAppeal: () => 10,
    cuConnections: () => '<section>at work</section>', cuHow: () => '<p>How.</p><div class="tbl-wrap"><table class="tbl cu-tiers"></table></div>',
    bldTop: () => '<p>Bank.</p>', logLine: () => 'other', ISSUE_BY_ID: {}, window: {}, setTimeout: () => 0, setInterval: () => 0, document: { addEventListener: (k, f) => listeners.push([k, f]) },
    esc: s => String(s), fmt1: v => (Math.round(v * 10) / 10).toFixed(1), fmtAmt: v => String(Math.round(v * 10) / 10), fmtStock: v => String(Math.floor(v + 1e-6)),
    myId: () => 'me', cuOf: () => ({ nm: 'florin' }), cuE: () => null, rareNow: n => (n && n.au ? n.au.v : 0) + (n && n._rare ? n._rare.gold || 0 : 0),
    rareAdd: (n, r, by) => { n._rare = n._rare || {}; n._rare[r] = (n._rare[r] || 0) + by; }, econSize: x => x.budget, economy: () => { throw new Error('no economy'); },
    ...over
  });
  vm.runInContext(GAME.slice(a, b) + '\nthis.X={FXV_PER,FXV_TOP,FXV_MAX,FXV_LOSS,fxTravel,fxvWhy,cuVaultBars,cuVaultPts,cuVaultBank,fxTouristGoods,fxMigRow};', ctx);
  return ctx;
}
const bank = (d = T0 - DAY, extra = {}) => ({ id: 'c1', b: [{ k: 'cbank', d, ...extra }] });
const rnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

test('the game reads the vault exactly as the daily job does: bars, the Central Bank and the points', () => {
  const P = pure(), r = rnd(12);
  assert.equal(P.FXV_PER, E.VAULT_PER); assert.equal(P.FXV_TOP, E.VAULT_TOP); assert.equal(P.FXV_MAX, E.VAULT_MAX);
  const odd = [undefined, null, 7, 'x', [], { v: 'x' }, { v: NaN }, { v: -5 }, { v: Infinity }, { v: 1e9 }, { v: 37.9 }, [{ v: 50 }]];
  for (const cbv of odd) assert.equal(P.cuVaultBars({ cbv }), E.vaultBars({ cbv }), JSON.stringify(cbv));
  for (let i = 0; i < 400; i++) {
    const v = Math.floor(r() * 140) - 10, d = r() < 0.2 ? T0 + 3600e3 : T0 - DAY, kind = r();
    const cities = kind < 0.1 ? undefined : kind < 0.2 ? [null, 'x', { b: 'no' }] : kind < 0.3 ? [{ b: [{ k: 'market', d: 0 }] }] : [bank(d), { b: [{ k: 'cbank', d: NaN }] }];
    const rec = { cbv: { v, t: T0 }, cities };
    assert.equal(P.cuVaultBank(rec, T0), E.hasCentralBank(rec, T0));
    assert.equal(P.cuVaultBars(rec), E.vaultBars(rec));
    assert.equal(P.cuVaultPts(rec, T0), E.hasCentralBank(rec, T0) ? E.vaultPts(E.vaultBars(rec)) : 0);
  }
  /* a point for each ten bars, ten at most, and none without a finished bank */
  const pts = v => P.cuVaultPts({ cbv: { v }, cities: [bank()] }, T0);
  assert.deepEqual([0, 9, 10, 19, 55, 99, 100, 250].map(pts), [0, 0, 1, 1, 5, 9, 10, 10]);
  assert.equal(P.cuVaultPts({ cbv: { v: 100 }, cities: [bank(T0 + 1)] }, T0), 0, 'a bank still being built opens no vault');
});

test('the daily job adds the vault to monetary credibility while a Central Bank stands, and the Bureau’s signal agrees', () => {
  const s = Object.fromEntries(E.STAT_KEYS.map(k => [k, 50]));
  const rec = (cbv, cities) => ({ name: 'Testland', founded: T0 - 400 * DAY, pop: 20, popAt: T0 - DAY, pk: 60, pr: 0.03, s: { ...s, corrupt: 60, econ: 40 }, policies: {}, budget: E.npcBudget(s), deals: [], wars: {}, peace: {}, hist: [], cbv, cities });
  const mon = r => E.prestigeFactors(E.indicators('a', r, T0, {}), null).mon;
  const base = mon(rec(undefined, [bank()]));
  assert.equal(mon(rec({ v: 0, t: T0 }, [bank()])), base);
  assert.equal(mon(rec({ v: 45, t: T0 }, [bank()])), clamp(base + 4, 0, 100));
  assert.equal(mon(rec({ v: 100, t: T0 }, [bank()])), clamp(base + 10, 0, 100));
  assert.equal(mon(rec({ v: 5000, t: T0 }, [bank()])), clamp(base + 10, 0, 100), 'more than a full vault adds nothing');
  assert.equal(mon(rec({ v: 100, t: T0 }, [])), mon(rec(undefined, [])), 'without a Central Bank the vault counts for nothing');
  assert.equal(E.indicators('npc', { id: 'npc', s: Object.values(s), pol: [], pop: 10, room: 1.5, cbv: { v: 100 } }, T0, { npc: true, npcPop: 1, npcEpoch: T0 - 30 * DAY }).vault, 0);
  /* the game's policy signal (cuPolicySignal with the pure block beside it) is the job's factor to the decimal */
  const G = vm.createContext({ clamp, income: E.income, inflOf: E.inflOf, debtOf: E.debtOf, creditOf: E.creditOf, unempOf: E.unempOf, Date: { now: () => T0 } });
  const a = GAME.indexOf(PURE_A), b = GAME.indexOf(PURE_B);
  vm.runInContext(GAME.slice(a, b) + gameFn('cuPolicySignal') + ';this.sig=cuPolicySignal;', G);
  const r = rnd(5);
  for (let i = 0; i < 200; i++) {
    const R = rec({ v: Math.floor(r() * 130), t: T0 }, r() < 0.7 ? [bank()] : []);
    R.s = Object.fromEntries(E.STAT_KEYS.map(k => [k, Math.round(r() * 1000) / 10]));
    R.policies = Object.fromEntries(['centralBankIndependence', 'peoplesBank', 'oilFund', 'cashless', 'priceCaps'].map(k => [k, r() < 0.5]));
    R.budget = E.npcBudget(R.s);
    assert.equal(G.sig(R).mon, mon(R));
  }
});

test('tourists follow a weak currency and migrants a strong one; an unrated currency is neutral', () => {
  const P = pure(), t = (s, tour) => P.fxTravel(s == null ? null : { s }, tour);
  assert.deepEqual({ ...t(null, 80) }, { ...t(50, 80) });
  assert.equal(t(null, 80).goods, 0); assert.equal(t(null, 80).pull, 0); assert.equal(t(null, 80).arr, 1);
  assert.equal(t(50, 80).w, 0); assert.equal(t(50, 80).m, 0);
  assert.ok(t(20, 50).goods > 0 && t(20, 50).pull === 0 && t(20, 50).arr > 1);
  assert.ok(t(80, 50).pull > 0 && t(80, 50).goods === 0 && t(80, 50).arr === 1);
  assert.ok(t(10, 50).goods > t(30, 50).goods, 'the weaker, the more tourists');
  assert.ok(t(30, 90).goods > t(30, 10).goods, 'Tourism brings more of them');
  assert.ok(t(95, 50).pull > t(60, 50).pull, 'the stronger, the more migrants');
  assert.equal(t(0, 100).goods, P.FXT_GOODS); assert.equal(t(0, 100).arr, 1 + P.FXT_ARR); assert.equal(t(100, 0).pull, P.FXT_PULL);
  assert.equal(t(-50, 500).goods, t(0, 100).goods, 'out-of-range figures are held to 0..100');
  assert.equal(P.fxTravel({ s: NaN }, NaN).goods, 0);
});

test('the section wires tourists into the stockpile and the migration appeal, from the day’s publication', () => {
  const me = { name: 'Testland', s: { tour: 80 } }, list = [{ id: 'me', n: me, budget: 60 }];
  let entry = { s: 20 };
  const C = section({ economy: () => ({ byDoc: new Map([[me, 0]]), T: { list } }), cuE: () => entry });
  const add = C.STOCK_ADDS[0];
  const g = C.X.fxTravel(entry, 80).goods * 60;
  assert.deepEqual({ ...add(me) }, { goods: Math.round(g * 10) / 10 });
  assert.equal(add({ name: 'Elsewhere', s: {} }), null, 'a record the economy does not know gets nothing');
  assert.equal(add({ ...me, npc: true }), null);
  const P = C.rbdParts(me, 'goods');
  assert.equal(P.stock.length, 1); assert.match(P.stock[0][0], /Tourists, drawn by the cheap florin/);
  assert.equal(C.migAppeal({ id: 'me', n: me }, null, 0), 10, 'a weak currency draws no migrants');
  entry = { s: 90 };
  assert.equal(add(me), null, 'a strong currency draws no tourists');
  assert.equal(C.migAppeal({ id: 'me', n: me }, null, 0), 10 + C.X.fxTravel(entry, 80).pull);
  assert.match(C.X.fxMigRow('me', me)[1], /^\+6\.4 appeal/);
  entry = null;
  assert.equal(C.migAppeal({ id: 'me', n: me }, null, 0), 10);
  assert.equal(C.X.fxMigRow('me', me), null);
});

test('putting gold in and taking it out: the checks, and the record the vault keeps', () => {
  const C = section(), X = C.X, nb = (v, au, cities = [bank()]) => ({ name: 'Testland', au: { v: au, t: T0 }, cbv: v ? { v, t: T0 } : undefined, cities });
  assert.equal(X.fxvWhy(nb(0, 50), 'in', 10, T0), '');
  assert.match(X.fxvWhy(nb(0, 50), 'in', 0, T0), /whole number/);
  assert.match(X.fxvWhy(nb(0, 50), 'in', 2.5, T0), /whole number/);
  assert.match(X.fxvWhy(nb(0, 5.7), 'in', 6, T0), /Treasury holds 5 gold bars/);
  assert.match(X.fxvWhy(nb(0, 50, []), 'in', 1, T0), /Central Bank/);
  assert.match(X.fxvWhy(nb(95, 50), 'in', 10, T0), /room for 5 more/);
  assert.match(X.fxvWhy(nb(100, 50), 'in', 1, T0), /full/);
  assert.equal(X.fxvWhy(nb(30, 0, []), 'out', 30, T0), '', 'bars come out even without a bank');
  assert.match(X.fxvWhy(nb(30, 0), 'out', 31, T0), /holds 30 gold bars/);
  assert.match(X.fxvWhy(nb(0, 0), 'out', 1, T0), /empty/);
  /* the saved record keeps whole bars up to the limit, dated no later than a day ahead */
  const norm = C.NORM_HOOKS[0], keep = d => { const n = {}; norm(n, d); return n.cbv; };
  assert.deepEqual({ ...keep({ cbv: { v: 42.9, t: T0 } }) }, { v: 42, t: T0 });
  assert.equal(keep({ cbv: { v: 5000, t: T0 } }).v, 100);
  assert.equal(keep({ cbv: { v: 0, t: T0 } }), undefined);
  assert.equal(keep({ cbv: { v: -3, t: T0 } }), undefined);
  assert.equal(keep({ cbv: [{ v: 3 }] }), undefined);
  assert.equal(keep({ cbv: { v: 5 } }), undefined);
  assert.ok(keep({ cbv: { v: 5, t: Date.now() + 9 * DAY } }).t <= Date.now() + DAY + 1000);
});

test('a missing-gold edict costs bars from the vault, by the choice made, once', () => {
  /* the three edicts and their options, as the game has them */
  const opts = id => { const a = GAME.indexOf(`{id:'${id}'`); assert.ok(a > 0, id); const b = GAME.indexOf('\n{id:', a + 5); return GAME.slice(a, b); };
  assert.match(opts('fin-gold-bars'), /o:\[\n\s*\{t:'Melt them into girders',e:\{[^}]*\}[^\n]*m:\{iron:/);
  assert.equal((opts('sk-fin-cheese').match(/\{keep:1,/g) || []).length, 1);
  assert.equal((opts('sk-tr-showman-vanish').match(/\{keep:1,/g) || []).length, 1);
  const ISSUE_BY_ID = {
    'fin-gold-bars': { o: [{ t: 'Melt', m: { iron: 1.2 } }, { t: 'Paint', m: { goods: -0.3 } }] },
    'sk-fin-cheese': { t: 'Gold Out, Cheese In', o: [{ f: 'goatfarm' }, { f: 'jail' }, { f: 'museum' }, { keep: 1 }] },
    'sk-tr-showman-vanish': { t: 'Now You See It', o: [{ f: 'trial' }, { f: 'disguise' }, { f: 'handshake' }, { keep: 1 }] },
    'other': { t: 'Other', o: [{}] }
  };
  const C = section({ ISSUE_BY_ID }), hook = C.COMMIT_HOOKS[0];
  const run = (id, o, v, cities = [bank()]) => {
    const old = { name: 'T', answered: [{ id: 'x', o: 0, t: T0 - DAY }], log: [], cbv: v ? { v, t: T0 - DAY } : undefined, cities };
    const n = structuredClone(old); n.answered.push({ id, o, t: T0 });
    const notes = hook(n, old, T0);
    return { v: C.X.cuVaultBars(n), notes, n };
  };
  assert.equal(run('fin-gold-bars', 0, 80).v, 60, 'melting the iron loses a quarter');
  assert.equal(run('fin-gold-bars', 1, 80).v, 80, 'painting keeps the count');
  assert.equal(run('fin-gold-bars', 0, 3).v, 2, 'at least one bar');
  assert.equal(run('sk-fin-cheese', 3, 80).v, 72, 'the shed loses a tenth');
  assert.equal(run('sk-fin-cheese', 0, 80).v, 80);
  assert.equal(run('sk-tr-showman-vanish', 0, 80).v, 40, 'the trick takes forty');
  assert.equal(run('sk-tr-showman-vanish', 2, 25).v, 0, 'and empties a smaller vault');
  assert.equal(run('sk-tr-showman-vanish', 2, 25).n.cbv, undefined);
  assert.equal(run('sk-tr-showman-vanish', 3, 80).v, 78, 'a week and a bigger cloth bring back all but two');
  assert.equal(run('other', 0, 80).v, 80);
  assert.equal(run('fin-gold-bars', 0, 0).notes.length, 0, 'an empty vault loses nothing');
  const r = run('sk-tr-showman-vanish', 0, 80);
  assert.match(r.notes[0], /lost 40 gold bars, and now holds 40/);
  assert.equal(r.n.log[0].k, 'vault'); assert.equal(r.n.log[0].a, '40'); assert.equal(r.n.log[0].b, 'Now You See It');
  assert.equal(C.logLine(r.n.log[0]), 'The Central Bank’s vault lost 40 gold bars (Now You See It).');
  assert.equal(r.n.cuJournal.length, 1);
  /* the same save again (the answer already in the old record) costs nothing more */
  const again = structuredClone(r.n);
  assert.equal(hook(again, r.n, T0 + 1000).length, 0);
  assert.equal(C.X.cuVaultBars(again), 40);
  /* a skipped edict (o -1) costs nothing */
  const old = { name: 'T', answered: [], log: [], cbv: { v: 50, t: T0 }, cities: [bank()] }, n = structuredClone(old);
  n.answered.push({ id: 'fin-gold-bars', o: -1, t: T0 });
  assert.equal(hook(n, old, T0).length, 0);
});

test('the Bureau, the gold card, the Central Bank and How to play tell of the vault and of travel', () => {
  const C = section();
  assert.match(C.cuHow(), /Gold, tourists and migrants[\s\S]*<div class="tbl-wrap">/);
  assert.match(C.HELP_EXT[0].body(), /Gold in the vault[\s\S]*Tourists and migrants/);
  assert.match(C.bldTop('cbank', { cbv: { v: 30, t: T0 }, cities: [bank()] }), /holds 30 gold bars, adding \d+ to monetary credibility/);
  assert.equal(C.bldTop('market', {}), '<p>Bank.</p>');
  assert.equal(C.RARE_FN.gold.bd({ cities: [] }, T0), '<p>Gold.</p>');
  assert.match(C.RARE_FN.gold.bd({ cbv: { v: 20, t: T0 }, cities: [bank()] }, T0), /vault holds 20 more gold bars, adding 2 to monetary credibility/);
  assert.match(C.RARE_FN.gold.bd({ cbv: { v: 20, t: T0 }, cities: [] }, T0), /counting for nothing without a Central Bank/);
});
