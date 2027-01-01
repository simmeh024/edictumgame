// The staff's figures on air routes (functions/stats-air.js, 30 December 2026, docs/air-routes.md): the server's copy of the
// game's numbers, a record read, the sums, the nightly record, and the tab of the Statistics page that shows them.
// Run with: node --test test/stats-air.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { gameSource } from '../game/source.mjs';
import { AIR, AIR_KINDS, AIR_LINES, rowAir, airSummary, airNight, farHexes, hexes, oilFar, oilLoad } from '../functions/stats-air.js';
import { hexDistIn, regionGrid } from '../functions/ca-bases.js';
import { nationRow, snapshot, summarize } from '../functions/stats.js';

const read = f => fs.readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8');
const NOW = Date.UTC(2026, 11, 30, 12), DAY = 864e5, src = gameSource(), WAR = read('0050-war-alliances-and-spies.js'), RT = read('2026-12-28-air-routes.js');
const RULES = vm.runInNewContext('(' + WAR.match(/\nconst AIR_RULES=(\{[\s\S]*?\});\n/)[1] + ')'), plain = v => JSON.parse(JSON.stringify(v)), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const port = (o = {}) => ({ k: 'airport', s: NOW - 9 * DAY, d: NOW - 8 * DAY, ...o }), route = (k, a, b, o = {}) => ({ id: 'air-' + k + a, k, a, b, t: NOW - DAY, reg: 'meridian', ...o });

test('the server counts by the game’s own numbers, distances and lines', () => {
  assert.deepEqual(plain(AIR), plain({ gates: RULES.gates, more: RULES.more, oil: RULES.oil, half: RULES.half, land: RULES.land, unit: RULES.unit, far: RULES.far.d }));
  for (const t of [2, 3, 4]) { const at = RT.indexOf(`\n    ${t}:{`) >= 0 ? RT.indexOf(`\n    ${t}:{`) : RT.indexOf('Object.assign(BTIER,{airport:{'); assert.ok(at > 0); for (const ln of AIR_LINES[t]) assert.match(RT.slice(at), new RegExp(`\\b${ln}:\\{`), ln); }
  const f = vm.runInNewContext(`const AIR_RULES=R,REG={id:'meridian'},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));${RT.match(/\nconst WORLD=[^\n]*\n/)[0]}${RT.match(/\nfunction airFarD\([^\n]*\n/)[0]}airFarD`, { R: RULES });
  for (const rg of ['frostmarch', 'silentmoors', 'rumcays', 'x']) assert.equal(farHexes('meridian', rg), f(rg)); assert.equal(farHexes('ashen', 'terra'), farHexes('terra', 'ashen'));
  const cols = regionGrid('meridian').cols; for (const [a, b] of [[0, 5], [cols - 1, cols], [1234, 45678], [7, 7]]) assert.equal(hexes(a, b, cols), hexDistIn(a, b, cols));
  near(oilFar(60, 1, ''), 2.25); near(oilFar(60, 2, 'eng'), 1.125); near(oilFar(60, 2, 'freight'), 2.25); near(oilFar(60, 3, 'hub'), 1.125); near(oilLoad(100, 1, ''), 4); near(oilLoad(100, 2, 'freight'), 2); near(oilLoad(100, 2, 'passenger'), 4);
});

test('a record’s Airports, flights and offers are read; a retool counts once it is done', () => {
  assert.deepEqual(rowAir({}, NOW), {}); assert.deepEqual(rowAir({ cities: [{ c: 1, b: [port({ d: NOW + 1 })] }] }, NOW), {}, 'not finished yet');
  const r = { reg: 'meridian', cities: [{ c: 1, b: [port()] }, { c: 2, b: [port({ tr: 2, ln: 'eng' })] }, { c: 3, b: [port({ tr: 2, tu: { l: 3, ln: 'grand', d: NOW - 1 } })] }, { c: 4, b: [port({ tu: { l: 2, ln: 'freight', d: NOW + 1 } })] }, null, { c: 1, b: [port()] }],
    air: [route('own', 1, 2), route('pax', 1, 9), route('deal', 2, 9, { d: 'x' }), route('deal', 2, 9, { d: 'y', w: 1 }), route('far', 3, undefined, { rg: 'north' }), route('pax', 1, 9, { reg: 'elsewhere' }), route('odd', 1, 2), null],
    deals: [{ id: 'x', w: 'you', g: ['oil', 600], r: ['food', 200] }, { id: 'z' }], airt: 5, aln: { n: 'A' }, airtl: { p: 20, t: 1 }, airsh: { q: { t: 1 } }, airlo: 7 };
  assert.deepEqual(rowAir(r, NOW), { air: { ap: [[1, 1, ''], [2, 2, 'eng'], [3, 3, 'grand'], [4, 1, '']], l: [['own', 1, 2, ''], ['pax', 1, 9, ''], ['deal', 2, 9, 'x'], ['far', 3, 0, 'north']], q: 1, to: 5, al: 1, fee: 20, sh: 1, lo: 1 }, dl: { x: [600, 200] } });
});

test('the sums: gates, kinds, orders over what land and sea carry, oil for the way and the cargo, and only the week’s nations', () => {
  const cols = regionGrid('meridian').cols, row = (id, rec, t = NOW) => ({ id, reg: 'meridian', t, ...rowAir({ reg: 'meridian', ...rec }, NOW) });
  const a = row('a', { cities: [{ c: 0, b: [port({ tr: 2, ln: 'freight' })] }], air: [route('deal', 0, 30, { d: 'big' }), route('pax', 0, 60)], airt: 2, airtl: { p: 10, t: 1 } });
  /* the order stands in the record of the nation that offered it, whoever flies it */
  const b = row('b', { cities: [{ c: 30, b: [port()] }], deals: [{ id: 'big', w: 'a', g: ['oil', 500], r: ['food', 250] }, { id: 'small', w: 'a', g: ['oil', 50], r: ['food', 50] }], air: [route('deal', 30, 0, { d: 'small' })] });
  const gone = row('c', { cities: [{ c: 5, b: [port()] }], air: [route('pax', 5, 6)] }, NOW - 8 * DAY), none = { id: 'd', reg: 'meridian', t: NOW };
  const s = airSummary([a, b, gone, none], NOW);
  assert.equal(s.of, 3); assert.equal(s.n, 2); assert.equal(s.fly, 2); assert.deepEqual(s.t, [1, 1, 0, 0]); assert.deepEqual(s.ln, { freight: 1 }); assert.deepEqual(s.g, [3, 3]); assert.deepEqual(s.r, { pax: 1, deal: 2, own: 0, far: 0 });
  assert.deepEqual(s.ord, [1, 750]); assert.equal(s.u, 850); assert.deepEqual(s.to, [1, 2]); assert.deepEqual(s.fee, { 10: 1 });
  const want = [oilFar(hexes(0, 30, cols), 2, 'freight') + oilFar(hexes(0, 60, cols), 2, 'freight') + oilFar(hexes(30, 0, cols), 1, ''), 750 / 25 / 2 + 100 / 25]; assert.deepEqual(s.oil, want.map(v => Math.round(v * 10) / 10));
  assert.deepEqual(airNight([none], NOW), {}); assert.deepEqual(Object.keys(airNight([a, b], NOW)).sort(), ['fly', 'n', 'of', 'oil', 'ord', 'r', 'to', 'u']);
});

test('they ride on the nation’s row, the page’s answer and the night’s record, a region too', () => {
  const r = nationRow('u1', { name: 'A', reg: 'meridian', pop: 5e6, updatedAt: NOW - 36e5, founded: NOW - 40 * DAY, cities: [{ c: 1, b: [port()] }], air: [route('pax', 1, 9)] }, null, NOW); assert.equal(r.air.ap.length, 1);
  const g = { at: NOW, rows: [r], accts: [], devices: [], posts: {}, finery: [], days: [], visits: [], use: null }; const s = snapshot(g, NOW); assert.equal(s.all.air.n, 1); assert.equal(s.regs.meridian.air.r.pax, 1); JSON.stringify(s, (k, v) => { assert.notEqual(v, undefined, k); return v; });
  assert.equal(summarize(g).air.fly, 1);
});

test('the tab shows them in words, and says what is not counted', () => {
  const P = read('2026-12-30-stats-air.js'); assert.match(P, /\/\*@lazy staff\*\/[\s\S]*\/\*@lazy-end\*\//);
  const ctx = { esc: String, fmtAmt: v => String(Math.round(v * 10) / 10), DAY, ADMST: { reg: '' }, ST_TABS: [['content', 'Content'], ['stocks', 'Stocks'], ['ops', 'Ops']], ST_GLOSSARY: {}, stN: String, stPc: (a, b) => (b ? Math.round(a / b * 100) : 0) + '%', stDay: d => d, stSec: (t, d, b) => `<h3>${t}</h3><p>${d}</p>${b}`, stBar: (l, n) => `${l}: ${n};`, stTbl: (h, rows) => rows.join(''), stCols: (t, d, L) => `${t} [${L.map(x => x[1]).join()}]`, BTIER: { airport: { 2: { n: 'International Airport', lines: { freight: { n: 'Freight Terminal' }, passenger: { n: 'Passenger Terminal' }, eng: { n: 'Engineering Base' } } }, 3: { n: 'Intercontinental Airport', lines: { hub: { n: 'Air Freight Hub' }, grand: { n: 'Grand Terminal' } } } } }, AIR_RULES: RULES };
  vm.createContext(ctx); vm.runInContext(P.match(/\/\*@lazy staff\*\/([\s\S]*?)\/\*@lazy-end\*\//)[1] + ';this.f=stAir;', ctx);
  assert.deepEqual(plain(ctx.ST_TABS.map(t => t[0])), ['content', 'stocks', 'air', 'ops']); assert.ok(ctx.ST_GLOSSARY.air);
  assert.match(ctx.f({ history: [] }, {}), /Refresh/); assert.match(ctx.f({ air: airSummary([], NOW), history: [] }, {}), /No nation/);
  const air = { of: 40, n: 20, fly: 15, t: [15, 4, 1], ln: { freight: 3, eng: 1, hub: 1 }, g: [18, 26], r: { pax: 10, deal: 5, own: 2, far: 1 }, q: 1, ord: [2, 1500], u: 1900, oil: [22.5, 61], to: [9, 24], al: 6, fee: { 10: 2, 30: 1 }, sh: 1, lo: 2 };
  const h = ctx.f({ air, history: [{ d: '2026-12-29', air }, { d: '2026-12-30', air }, { d: '2026-12-31' }] }, {}); assert.match(h, /Freight Terminal: 3/); assert.match(h, /1500/); assert.match(h, /18 of 26/); assert.doesNotMatch(h, /undefined|NaN/); assert.match(h, /\[18,18\]/, 'the routes of both nights');
  assert.doesNotMatch(ctx.f({ air, history: [] }, {}), /undefined|NaN/); assert.ok(AIR_KINDS.length === 4);
});
