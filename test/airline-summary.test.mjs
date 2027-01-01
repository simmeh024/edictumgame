// The paragraph on a nation's airline in its Overview (31 December 2026, the owner: "if a nation has a national airline
// include a small paragraph in the nations summary"): alOverview in game/parts/js/2026-12-29-airline-studio.js, over
// stand-ins for the map and the routes. test/airline-studio.mjs reads it on the nation page itself.
// Run with: node --test test/airline-summary.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), NOW = 1e12;
const cut = (from, to) => { const i = src.indexOf(from); assert.ok(i > 0, from); const j = src.indexOf(to, i + 1); assert.ok(j > i, to); return src.slice(i, j); };
const CODE = cut('\nfunction alOverview(', '\n/* ── How to play ── */'), LIST = cut('\nfunction list(a)', '\n'), ESC = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const port = (c, nm, o = {}) => ({ c, nm, t: 1, ln: '', u: 0, ...o }), go = (k, j, st = '', o = {}) => ({ r: { k, ...o }, j, st });

/* nation 0 with Airports P, routes R, joint routes J; cls: the topics it classifies for a visitor */
function load(o = {}) {
  const n = { name: 'Karveth', seed: 7, cities: [{ c: 1, nm: 'Port Alder', b: [{ k: 'airport', d: o.building ? NOW + 5 : NOW - 5 }] }], air: [], ...o.n };
  const T = { list: [{ id: 'me', n }, ...['Ostrava', 'Bellmarch', 'Tessaly', 'Quorn', 'Vireo'].map((name, i) => ({ id: 'p' + i, n: { name } }))] };
  const G = { airMine: n => o.mine !== false && !!n, territory: () => T, clsHide: (x, k) => (o.cls || []).includes(k), airlineOf: n => ({ n: n.aln && n.aln.n || n.name + ' Airways' }), hash: s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; },
    airPorts: () => ({ of: new Map(o.building ? [] : [[0, o.P || [port(1, 'Port Alder')]]]) }), airList: () => o.R || [], airJoint: () => o.J || [], cityList: n => n.cities, cityLabel: (n, c) => c.nm, esc: ESC, poss: s => s + '’s',
    BTIER: { airport: { 2: { lines: { freight: { n: 'Freight Terminal' } } }, 4: { lines: { hub: { n: 'Trade Gateway' } } } } }, REG_BY_ID: { frost: { name: 'Frostmarch' }, storm: { name: 'Stormwrack' }, ash: { name: 'Ashen Coast' } }, describe: () => ['one', 'two', 'money'] };
  const M = new Function(...Object.keys(G), `${LIST}\n${CODE.replace(/^describe=/m, 'const told=')}\nreturn {alOverview,told};`)(...Object.values(G));
  return { n, say: x => M.alOverview(n, x, NOW), told: x => M.told(n, x) };
}
/* over enough nations that every phrase is met */
const all = (o, x) => Array.from({ length: 60 }, (_, i) => load({ ...o, n: { ...o.n, seed: i + 1 } }).say(x));
const V = { id: 'me' };

test('an airline with routes: its name, its home Airport, and where it flies', () => {
  for (const t of all({ P: [port(1, 'Port Alder'), port(9, 'Harrowgate', { t: 2, ln: 'freight', u: 1 })], R: [go('pax', 1), go('deal', 2), go('pax', 1), go('own', 0)] })) {
    assert.match(t, /Karveth Airways/); assert.match(t, /national airline/); assert.match(t, /the Freight Terminal at Harrowgate and one other Airport/, 'the highest tier is home');
    assert.match(t, /It flies to Ostrava and Bellmarch, and between Karveth’s own cities\./, 'each nation once'); assert.match(t, /the colours of the flag/); assert.doesNotMatch(t, /undefined|NaN|null/);
  }
});

test('the same nation always reads the same, and nations differ', () => {
  const o = { n: { dish: 'goulash', animal: 'red fox' }, R: [go('pax', 1)] }; assert.equal(load(o).say(), load(o).say()); assert.equal(new Set(all(o)).size, 9, 'three openings, three endings');
});

test('long haul, joint routes, and many partners', () => {
  let t = load({ P: [port(1, 'Port Alder', { t: 4, ln: 'hub' })], R: [go('far', 0, '', { rg: 'frost' }), go('far', 0, '', { rg: 'storm' })], J: [{ i: 0, j: 3 }, { i: 4, j: 0 }, { i: 1, j: 2 }] }).say();
  assert.match(t, /the Trade Gateway at Port Alder/); assert.match(t, /It flies to Tessaly and Quorn, and as far as Frostmarch and Stormwrack\./, 'a shared airline’s flights between others are theirs');
  t = load({ R: [1, 2, 3, 4, 5].map(j => go('pax', j)) }).say(); assert.match(t, /to Ostrava, Bellmarch, Tessaly, and 2 more nations\./);
  t = load({ R: ['frost', 'storm', 'ash'].map(rg => go('far', 0, '', { rg })) }).say(); assert.match(t, /It flies as far as 3 other regions\./);
});

test('no routes, only its own, and all of them grounded', () => {
  assert.ok(all({}).every(t => /first route|flies nowhere/.test(t)));
  assert.match(load({ R: [go('own', 0)] }).say(), /Its flights link Karveth’s own cities/);
  assert.ok(all({ R: [go('pax', 1, 'war'), go('own', 0, 'port')] }).every(t => /grounded for now/.test(t) && !/Ostrava/.test(t)));
  assert.match(load({ P: [], R: [go('pax', 1, 'port')] }).say(), /^Karveth Airways is the national airline, .*grounded for now/, 'its Airport is gone');
});

test('while the first Airport is being built; and without an airline, nothing', () => {
  assert.match(load({ building: true }).say(), /waits only for the runway at Port Alder to be finished\.$/);
  assert.equal(load({ mine: false }).say(), ''); assert.equal(load({ n: { npc: true } }).say(), '');
});

test('what is classified is not told to a visitor, but its own player reads it all', () => {
  const o = { cls: ['cit', 'trd'], R: [go('deal', 2), go('pax', 1)] };
  for (const t of all(o, V)) { assert.doesNotMatch(t, /Port Alder|Bellmarch/); assert.match(t, /Ostrava/); }
  assert.ok(all(o).every(t => /Port Alder/.test(t) && /Bellmarch/.test(t)));
  for (const t of all({ cls: ['trd'], R: [go('deal', 2)] }, V)) assert.doesNotMatch(t, /Bellmarch|grounded|first route|flies nowhere/, 'nothing that is not so, and no hint of a hidden flight');
  assert.doesNotMatch(load({ cls: ['cit'], building: true }).say(V), /Port Alder/);
});

test('its own livery and name, and names are escaped', () => {
  for (const t of all({ n: { aln: { n: 'Blue <b>Heron' }, dish: 'fish & chips', animal: 'red fox', anthem: 'Rise' }, R: [go('pax', 1)] })) { assert.match(t, /Blue &lt;b&gt;Heron/); assert.match(t, /a livery of its own design/); assert.doesNotMatch(t, /<|& /); }
});

test('it stands above the paragraph on the currency, on both pages, and visitors’ pages say who is looking', () => {
  assert.deepEqual(load({ R: [go('pax', 1)] }).told().map(p => /national airline/.test(p) ? 'air' : p), ['one', 'two', 'air', 'money']);
  assert.deepEqual(load({ mine: false }).told(), ['one', 'two', 'money']);
  assert.ok(src.includes('vlOverview(x,describe(n,x),now)')); assert.ok(src.includes('${vlOverview(x,describe(n),now).map('));
});
