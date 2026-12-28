// The usual limits on what buildings add to growth and the economy, and the Airport and its gates
// (28 December 2026, docs/building-limits.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, a); return source.slice(i, j); };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} is not ${b}`);

const limits = () => { const c = vm.createContext({ Math });
  vm.runInContext(cut('const GROW_LIM=', '\nlet cityMemo=') + '\nObject.assign(globalThis,{GROW_LIM,GROW_DBL,PROS_LIM,PROS_DBL,GM_MAX});', c); return c; };

test('up to the limit everything counts; past it every doubling adds the same again', () => {
  const c = limits(), g = v => c.softLim(v, c.GROW_LIM, c.GROW_DBL), p = v => c.softLim(v, c.PROS_LIM, c.PROS_DBL);
  for (const v of [0, 0.08, 0.39, 0.4]) assert.equal(g(v), v);
  near(g(0.8), 0.5, 'twice the growth limit'); near(g(1.6), 0.6, 'four times'); near(g(6.4), 0.8, 'sixteen times');
  assert.equal(p(0.2), 0.2); near(p(0.4), 0.25, 'twice the economy limit'); near(p(3.2), 0.4, 'sixteen times');
});

test('one more building always counts, and always for less than the one before', () => {
  const c = limits();
  for (const [lim, dbl, step] of [[c.GROW_LIM, c.GROW_DBL, 0.08], [c.PROS_LIM, c.PROS_DBL, 0.03]]) {
    let last = Infinity;
    for (let v = lim; v < 20; v += step) { const more = c.softLim(v + step, lim, dbl) - c.softLim(v, lim, dbl); assert.ok(more > 0 && more < last && more < step); last = more; }
  }
});

test('the most growth may be multiplied by rises only with what counts past the limit', () => {
  const c = limits();
  assert.equal(c.growTop(0), 1.6); assert.equal(c.growTop(0.4), 1.6); near(c.growTop(0.8), 2, 'at +80%');
  assert.ok(c.growTop(c.softLim(100, c.GROW_LIM, c.GROW_DBL)) < c.GM_MAX, 'a record can keep any multiplier the game can reach');
  assert.doesNotMatch(source, /growth\)\),0\.5,1\.6\)/, 'no bonus on top cuts growth off at the old 1.6');
  assert.equal((source.match(/0\.5,e\.gt\|\|1\.6\)/g) || []).length, 5, 'the five bonuses on top read the nation’s own top');
  assert.match(source, /gm:clamp\(num\(d\.gm,1\),0\.5,GM_MAX\)/);
});

test('the rate of growth still stops where the server does', () => {
  const c = vm.createContext({ Math, Date });
  vm.runInContext(cut('const GROW_BOOM=', '\nfunction newRate(') + '\n' + cut('function newRate(', '\n') + '\n' + cut('function rateOf(n,now)', '\n') + '\nthis.top=RATE_TOP;', c);
  const s = { health: 100, safety: 100, happy: 100, wealth: 100, tax: 0 };
  for (const pop of [5, 15, 100, 1000]) assert.ok(c.rateOf({ s, gm: 2.6, pop, founded: 0 }) <= c.top && c.top < Math.log(1.35), 'at ' + pop + ' million');
});

test('wonders add to the economy on top of the limit', () => {
  assert.match(source, /if\(B\.prosper\)\{if\(B\.w\)a\.xp=\(a\.xp\|\|0\)\+B\.prosper;else a\.prosper\+=B\.prosper\*lm;\}/);
  for (const k of ['cathedral', 'colossus']) assert.match(cut(`  ${k}:{n:'`, '\n'), /on top of the usual limit on buildings/);
});

test('the Airport opens before the Space Port, behind a Railway Station and a Highways Office', () => {
  const air = cut("  airport:{n:'Airport'", '\n'), port = cut("  spaceport:{n:'Space Port'", '\n');
  assert.match(air, /needB:\['rail','highways'\]/); assert.match(port, /needB:\['airport'\]/);
  assert.match(air, /cost:\{iron:100,oil:50,goods:80\}/); assert.match(air, /res:\{goods:\[0,10\]\},up:\{oil:1\}/);
  assert.match(air, /goods \+10 a day\. Uses 1 oil a day\. Needs a Railway Station and a Highways Office\./); assert.match(port, /Needs an Airport\./);
  assert.match(source, /add\(35,'stadium','airport'\)/); assert.doesNotMatch(source, /add\(200,'airport'\)/);
  assert.match(source, /if\(pol\.nightFlightBan\)a\.add\.goods-=5\*cnt\('airport'\);/);
});

test('a missing building is named, and the card says what one more counts for past the limit', () => {
  const agg = { gr0: 6.25, pr0: 0.1 };
  const c = vm.createContext({ Math, agg, bldAggOf: () => c.agg, list: a => a.join(' and '), xuArt: n => (/^[AEIO]/.test(n) ? 'an ' : 'a ') + n, popNow: () => 60, ldrOf: () => [], ldrWork: () => [], ldrWhy: () => '', ldrGap: () => ({}),
    bldUnlockAt: () => 5, fmtPopShort: String, nationHas: () => false, nationBuilt: (n, k) => n.b.includes(k), NEED_TXT: {},
    BUILDINGS: { spaceport: { n: 'Space Port', needB: ['airport'] }, airport: { n: 'Airport', needB: ['rail', 'highways'] }, rail: { n: 'Railway Station' }, highways: { n: 'Highways Office' }, housing: { growth: 0.08 }, market: { prosper: 0.03 }, colossus: { w: 1, prosper: 0.05 }, farm: {} } });
  vm.runInContext(cut('const GROW_LIM=', '\nlet cityMemo=') + '\n' + cut('function bldProblemX(', '\n/* stolen plans') + '\n' + cut('function limPct(', '\nfunction bldLeadHead('), c);
  const ct = { done: [], prog: [] };
  assert.equal(c.bldProblemX({ b: ['rail'] }, ct, 'airport').t, 'Needs a Highways Office first, in any of your cities.');
  assert.equal(c.bldProblemX({ b: [] }, ct, 'spaceport').t, 'Needs an Airport first, in any of your cities.');
  assert.equal(c.bldProblemX({ b: ['airport'] }, ct, 'spaceport'), null);
  assert.match(c.limNote('housing', {}), /one more counts as about \+0\.2% population growth\./);
  assert.equal(c.limNote('market', {}), '', 'below the limit there is nothing to say');
  assert.equal(c.limNote('colossus', {}), ''); assert.equal(c.limNote('farm', {}), '');
  c.agg = { gr0: 0, pr0: 3.2 }; assert.match(c.limNote('market', {}), /about \+0\.1% economy/);
});
