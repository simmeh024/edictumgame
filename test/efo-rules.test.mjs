// The Frontier Orchestrator's engine (functions/efo-rules.js, docs/frontier-orchestrator.md). Everything the
// orchestrator decides is a pure function, so all of it is tested here with no emulator and no database:
//   npm run test:efo        (that is: node --test test/efo-rules.test.mjs)
// The windows and their truncation, velocity and acceleration, every mode boundary, the hysteresis and the cooldown,
// every scoring factor at its edges, the renormalisation when a factor has nothing to measure, the tie breaking, the
// lifecycle mapping, time to capacity including no growth and too few samples, the expansion count with its dormant
// and maxPrep limits, every suspicion signal, and the brief's eight scenarios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../functions/civic-data.json' with { type: 'json' };
import {
  MIN, HOUR, MODES, EFO_DEFAULTS, EFO_WINDOW_MAX, efoConfig, windows, rates, regRates, modeOf, modeStep, bandLowOf,
  factors, scoreOf, stateOf, labelOf, ttcOf, prepareDue, expansion, suspicion, trustedWindows, median3, evaluate,
  SCENARIOS, simSnapshot, landWord, pressureWord, whyOf, capOf, maxPrep,
} from '../functions/efo-rules.js';

const CFG = efoConfig(null), NOW = Date.UTC(2026, 11, 2, 12, 0, 0);
/* the real regions, so the engine is tested against the world it runs in */
const regionsOf = (over = {}) => DATA.regions.map((R, i) => ({
  id: R.id, name: R.name, order: i, soon: !!R.soon, cap: Number(R.cap) || 0, land: Number(R.land) || 0,
  enabled: R.soon ? undefined : true, mode: undefined, active: 0, online: 0, claimed: 0, alloc: 'on', prio: 0, prep: 0,
  ...(over[R.id] || {}),
}));
/* n foundings in the last `mins` minutes, one per account and address unless told otherwise */
const found = (n, mins, { reg = 'meridian', at = NOW, rg = 1, ac = null, ip0 = null, via = '' } = {}) =>
  Array.from({ length: n }, (_, i) => ({ reg, at: at - Math.floor(i / Math.max(1, n) * mins * MIN) - 1000, rg, ac: ac || 'ac' + i, ip0: ip0 || 'ip' + i, via }));

test('the configuration clamps every value and keeps the bands in order', () => {
  assert.deepEqual(efoConfig(null), EFO_DEFAULTS);
  assert.deepEqual(efoConfig('nonsense'), EFO_DEFAULTS);
  const c = efoConfig({ elevated: -5, surge: 1, breakout: 0, hypergrowth: 2, cooldown: 99999, stabilize: 0, wLand: 500, cap: 0, bandLow: 90, bandHigh: 10, monitor: 'yes' });
  assert.equal(c.cooldown, 1440, 'the cooldown is held to a day');
  assert.equal(c.stabilize, 1); assert.equal(c.wLand, 100); assert.equal(c.cap, 1);
  assert.ok(c.elevated < c.surge && c.surge < c.breakout && c.breakout < c.hypergrowth, 'no band can be made unreachable');
  assert.equal(c.bandLow, EFO_DEFAULTS.bandLow, 'a band the wrong way round falls back to the default');
  assert.equal(c.bandHigh, EFO_DEFAULTS.bandHigh);
  assert.equal(c.monitor, true, 'a flag that is not a boolean is left as it was');
  assert.equal(efoConfig({ monitor: false }).monitor, false);
  /* the weights may be anything within 0..100: the score renormalises over them */
  assert.equal(efoConfig({ wLand: 0, wDensity: 0, wCapacity: 0, wPressure: 0, wPerf: 0 }).wLand, 0);
});

test('a region takes its own room where the game gives it one', () => {
  assert.equal(capOf({ cap: 300 }, CFG), 300);
  assert.equal(capOf({}, CFG), CFG.cap);
  assert.equal(capOf({ cap: 0 }, CFG), CFG.cap);
  assert.equal(DATA.regions.find(R => R.id === 'terra').cap, 300, 'Terra holds 300 in the game’s own data');
});

test('the windows count each founding once, in every window it falls in', () => {
  /* one founding at each of these ages, in minutes */
  const ages = [0.2, 0.8, 2, 4.5, 7, 14, 20, 45, 59];
  const W = windows(ages.map((m, i) => ({ reg: 'meridian', at: NOW - m * MIN, ac: 'a' + i, ip0: 'i' + i })), NOW);
  assert.equal(W.w.m60, 9, 'every one of them is inside the hour');
  assert.equal(W.w.m15, 6, 'those under 15 minutes old');
  assert.equal(W.w.m5, 4);
  assert.equal(W.w.m1, 2);
  assert.equal(W.trunc, false);
  assert.equal(W.read, 9);
});
test('a founding older than an hour, or dated ahead, is counted in nothing', () => {
  const W = windows([...found(3, 1), { reg: 'meridian', at: NOW - 61 * MIN, ac: 'a', ip0: 'i' }, { reg: 'meridian', at: NOW + 5 * MIN, ac: 'b', ip0: 'j' }], NOW);
  assert.equal(W.w.m60, 3, 'the old one is outside every window');
  assert.equal(W.read, 4, 'a founding more than a minute ahead of the server is not read at all');
});
test('a saturated hour is reported as truncated and its rate taken over the span covered', () => {
  const W = windows(found(EFO_WINDOW_MAX, 20), NOW, EFO_WINDOW_MAX);
  assert.equal(W.trunc, true, 'the limit was reached and the oldest is inside the hour');
  assert.ok(W.span < HOUR && W.span > 19 * MIN);
  const V = rates(W);
  assert.ok(V.r60 > 100, 'the rate is per minute over the span, not over a whole hour');
  assert.equal(rates(windows(found(10, 50), NOW)).r60, 10 / 60, 'an unsaturated hour divides by 60');
});
test('velocity and acceleration come from two windows, so one quiet minute cannot swing them', () => {
  const steady = windows(found(60, 60), NOW);
  assert.ok(Math.abs(rates(steady).acc) < 0.1, 'a steady hour accelerates by about nothing');
  const rising = windows([...found(40, 5), ...found(5, 55, { at: NOW - 5 * MIN })], NOW);
  assert.ok(rates(rising).acc > 1, 'a rush in the last five minutes accelerates');
  assert.equal(rates(windows([], NOW)).acc, 0);
});
test('a region’s effective rate is the median of three and nothing below minSamples', () => {
  assert.equal(median3(1, 9, 5), 5);
  assert.equal(median3(5, 5, 5), 5);
  const W = windows(found(20, 60), NOW);
  const r = regRates(W.reg.meridian, CFG, W);
  assert.equal(r.eff, median3(r.r5, r.r15, r.r60), 'a single spike or gap is discarded');
  const few = windows(found(2, 10), NOW);
  assert.equal(regRates(few.reg.meridian, CFG, few).eff, 0, 'two foundings in the hour estimate no rate');
  assert.equal(regRates(null, CFG, W).eff, 0, 'a region with no foundings has no rate');
});

test('every mode boundary', () => {
  for (const [f5, want] of [[0, 'normal'], [9, 'normal'], [10, 'elevated'], [24, 'elevated'], [25, 'surge'], [49, 'surge'],
    [50, 'breakout'], [99, 'breakout'], [100, 'hypergrowth'], [100000, 'hypergrowth']]) assert.equal(modeOf(f5, CFG), want, f5 + ' foundings');
  assert.equal(bandLowOf('normal', CFG), 0);
  assert.equal(bandLowOf('surge', CFG), CFG.surge);
});
test('an upgrade takes effect at once, a downgrade waits for the quiet runs and the cooldown', () => {
  const up = modeStep({ mode: 'normal', modeSince: NOW - HOUR, calm: 0 }, 30, CFG, NOW, false);
  assert.equal(up.mode, 'surge'); assert.equal(up.changed, true); assert.equal(up.modeSince, NOW);
  /* one quiet run is not enough */
  const a = modeStep({ mode: 'surge', modeSince: NOW - 2 * HOUR, calm: 0 }, 0, CFG, NOW, false);
  assert.equal(a.mode, 'surge'); assert.equal(a.calm, 1); assert.match(a.why, /1 of 2/);
  /* the second one is, once the cooldown has passed */
  const b = modeStep({ mode: 'surge', modeSince: NOW - 2 * HOUR, calm: 1 }, 0, CFG, NOW, false);
  assert.equal(b.mode, 'normal'); assert.equal(b.changed, true);
  /* inside the cooldown it holds, however quiet it is */
  const c = modeStep({ mode: 'surge', modeSince: NOW - 10 * MIN, calm: 5 }, 0, CFG, NOW, false);
  assert.equal(c.mode, 'surge'); assert.match(c.why, /cooldown/);
  /* and a region at capacity holds it too */
  const d = modeStep({ mode: 'surge', modeSince: NOW - 2 * HOUR, calm: 5 }, 0, CFG, NOW, true);
  assert.equal(d.mode, 'surge'); assert.match(d.why, /capacity/);
  /* a count inside the band is neither an upgrade nor a downgrade */
  const e = modeStep({ mode: 'surge', modeSince: NOW - 2 * HOUR, calm: 3 }, 30, CFG, NOW, false);
  assert.equal(e.mode, 'surge'); assert.equal(e.calm, 0, 'the quiet runs reset');
  /* a downgrade goes to the mode the count says, not one step */
  const f = modeStep({ mode: 'hypergrowth', modeSince: NOW - 2 * HOUR, calm: 1 }, 0, CFG, NOW, false);
  assert.equal(f.mode, 'normal');
  assert.equal(modeStep({ mode: 'nonsense', modeSince: 0, calm: 0 }, 0, CFG, NOW, false).mode, 'normal');
});

test('every scoring factor at its edges', () => {
  const f = R => factors({ cap: 0, active: 0, claimed: 0, land: 0, r15m: 0, ...R }, CFG);
  /* land: nothing claimed is 1, all of it claimed is 0, and no figure at all disables the factor */
  assert.equal(f({ land: 30000, claimed: 0 }).land, 1);
  assert.equal(f({ land: 30000, claimed: 30000 }).land, 0);
  assert.equal(f({ land: 30000, claimed: 15000 }).land, 0.5);
  assert.equal(f({ land: 30000, claimed: 60000 }).land, 0, 'clamped, never negative');
  assert.equal(f({ land: 0 }).land, null, 'no baked figure, no factor');
  /* density: the band scores 1, and an empty region scores no better than a nearly full one */
  assert.equal(f({ active: 125 }).density, 1, 'half full is in the band');
  assert.equal(f({ active: 75 }).density, 1, 'the low edge, 30 per cent');
  assert.equal(f({ active: 175 }).density, 1, 'the high edge, 70 per cent');
  assert.ok(Math.abs(f({ active: 12 }).density - 0.16) < 0.01, '5 per cent occupancy scores about 0.17');
  assert.ok(Math.abs(f({ active: 238 }).density - 0.16) < 0.01, '95 per cent scores about the same');
  assert.equal(f({ active: 0 }).density, 0, 'an empty region is never preferred for being empty');
  assert.equal(f({ active: 250 }).density, 0);
  /* capacity and pressure */
  assert.equal(f({ active: 0 }).capacity, 1);
  assert.equal(f({ active: 250 }).capacity, 0);
  assert.equal(f({ active: 50 }).capacity, 0.8);
  assert.equal(f({ r15m: 0 }).pressure, 1);
  assert.equal(f({ r15m: 5 }).pressure, 0.5);
  assert.equal(f({ r15m: CFG.pressureRef }).pressure, 0, 'pressureRef foundings in 15 minutes takes it to zero');
  assert.equal(f({ r15m: 1000 }).pressure, 0, 'and no further');
  assert.equal(f({}).perf, null, 'there is no performance measurement to score');
});
test('the weight of a factor with nothing to measure is shared over the rest', () => {
  const full = scoreOf({ land: 1, density: 1, capacity: 1, pressure: 1, perf: null, cap: 250, active: 0 }, CFG);
  assert.equal(full.score, 100, 'every live factor at its best is 100');
  assert.ok(Math.abs(full.parts.land.share - 36.8) < 0.1, 'land takes 36.8 per cent once performance is spread');
  assert.ok(Math.abs(full.parts.pressure.share - 15.8) < 0.1);
  assert.equal(Math.round(Object.values(full.parts).reduce((s, p) => s + p.share, 0)), 100);
  const noLand = scoreOf({ land: null, density: 1, capacity: 1, pressure: 1, perf: null, cap: 250, active: 0 }, CFG);
  assert.equal(noLand.score, 100, 'a region with no land figure is neither rewarded nor punished');
  assert.ok(Math.abs(noLand.parts.density.share - 41.7) < 0.1, 'and the other weights renormalise');
  assert.equal(scoreOf({ land: 0, density: 0, capacity: 0, pressure: 0, perf: null, cap: 250, active: 250 }, CFG).score, 0);
  assert.equal(scoreOf({ land: 1 }, efoConfig({ wLand: 0, wDensity: 0, wCapacity: 0, wPressure: 0, wPerf: 0 })).score, 0, 'no weight at all scores nothing rather than dividing by zero');
});
test('the words beside a decision say what the numbers say', () => {
  assert.equal(landWord(0.9), 'Healthy'); assert.equal(landWord(0.3), 'Limited'); assert.equal(landWord(0.1), 'Scarce'); assert.equal(landWord(null), 'Unmeasured');
  assert.equal(pressureWord(1), 'Low'); assert.equal(pressureWord(0.5), 'Moderate'); assert.equal(pressureWord(0.1), 'High');
  const why = whyOf({ id: 'mistral', name: 'Mistral Sea' }, factors({ cap: 250, active: 32, claimed: 3000, land: 40000, r15m: 1 }, CFG), 87.4, 'elevated');
  assert.match(why, /^Selected region: Mistral Sea\n/);
  assert.match(why, /EFO mode: Elevated/);
  assert.match(why, /Available capacity: 218/);
  assert.match(why, /Settlement availability: Healthy/);
  assert.match(why, /Recent founding pressure: Low/);
});

test('the lifecycle is derived from the database, and the labels follow it', () => {
  const st = (R, active) => stateOf({ id: 'x', ...R }, factors({ cap: 250, active, claimed: 0, land: 0, r15m: 0 }, CFG), CFG, 'front');
  assert.equal(st({ soon: true }, 0), 'dormant');
  assert.equal(st({ soon: true, prep: NOW }, 0), 'preparing');
  assert.equal(st({ enabled: false, mode: 'coming_soon' }, 0), 'dormant');
  assert.equal(st({ soon: true, enabled: false, mode: 'coming_soon' }, 0), 'dormant', 'closed again');
  assert.equal(st({ soon: true, enabled: true, mode: 'enabled' }, 0), 'open', 'opened by an admin: soon stays in the game’s data');
  assert.equal(st({ enabled: false, mode: 'maintenance' }, 10), 'suspended');
  assert.equal(st({ enabled: true }, 10), 'open', 'below the density band');
  assert.equal(st({ enabled: true }, 100), 'thriving');
  assert.equal(st({ enabled: true }, 225), 'limited', 'at redirectAt, 90 per cent');
  assert.equal(st({ enabled: true }, 250), 'full');
  assert.equal(st({ enabled: true }, 300), 'full', 'and above it');
  assert.equal(stateOf({ id: 'front', enabled: true }, factors({ cap: 250, active: 10 }, CFG), CFG, 'front'), 'frontier');
  assert.equal(labelOf('frontier'), 'frontier'); assert.equal(labelOf('dormant'), '', 'a player is told nothing about a dormant region');
  assert.equal(labelOf('suspended'), '');
});

test('time to capacity, including no growth and no samples', () => {
  const f = factors({ cap: 250, active: 180, claimed: 0, land: 0, r15m: 0 }, CFG);
  assert.equal(ttcOf(f, 4), 17.5, 'the brief’s worked example: 70 places at four a minute');
  assert.equal(ttcOf(f, 0), Infinity, 'no growth never fills');
  assert.equal(ttcOf(factors({ cap: 250, active: 250 }, CFG), 4), 0, 'a full region is already there');
  assert.equal(ttcOf(factors({ cap: 250, active: 300 }, CFG), 4), 0, 'and never negative');
  assert.equal(prepareDue(f, 17.5, CFG), false, 'at a 15 minute lead, 17.5 minutes is one run away');
  assert.equal(prepareDue(f, 15, CFG), true);
  assert.equal(prepareDue(factors({ cap: 250, active: 200 }, CFG), Infinity, CFG), true, '80 per cent prepares whatever the rate');
});
test('the expansion count, with its dormant and maxPrep limits', () => {
  const base = { worldEff: 10, available: 100, cap: 250, dormant: 5, mode: 'breakout', cfg: CFG };
  const e = expansion(base);
  assert.equal(e.demand, 10 * 30 * 1.2, 'the lead time and the horizon, with the safety buffer');
  assert.equal(e.needed, Math.ceil((360 - 100) / 250));
  assert.equal(e.opened, 2, 'Breakout opens at most two in a run');
  assert.equal(expansion({ ...base, mode: 'normal' }).opened, 0, 'Normal opens none');
  assert.equal(expansion({ ...base, mode: 'surge' }).opened, 1);
  assert.equal(expansion({ ...base, dormant: 1 }).opened, 1, 'and never more than there are');
  assert.equal(expansion({ ...base, dormant: 1 }).short, e.needed - 1, 'what is left over is a shortfall, not another activation');
  assert.equal(expansion({ ...base, available: 100000 }).needed, 0, 'room enough needs nothing');
  assert.equal(expansion({ ...base, worldEff: 0 }).needed, 0, 'and no growth needs nothing');
  assert.equal(maxPrep('hypergrowth', CFG), 3);
});

test('every suspicion signal, and the three rules that keep it honest', () => {
  const quiet = suspicion(found(40, 60), CFG, {});
  assert.equal(quiet.score, 0, '40 ordinary foundings from 40 accounts say nothing');
  assert.equal(quiet.flagged.size, 0);
  /* one address group */
  const oneIp = suspicion(found(40, 60, { ip0: 'same' }), CFG, {});
  assert.ok(oneIp.score >= 30, 'one address group behind every founding is the strongest signal');
  assert.equal(oneIp.flagged.size, 40, 'and every one of them is left out of the trusted rate');
  assert.match(oneIp.why.join(' '), /address group/);
  /* one account */
  const oneAc = suspicion(found(40, 60, { ac: 'same' }), CFG, {});
  assert.ok(oneAc.score >= 25); assert.match(oneAc.why.join(' '), /same account/);
  /* a window too small to judge */
  const small = suspicion(found(8, 60, { ip0: 'same' }), CFG, {});
  assert.equal(small.score, 0, 'below susN nothing is said');
  assert.equal(small.flagged.size, 8, 'though the cluster is still left out of the trusted rate');
  /* guests are not bots */
  const guests = suspicion(found(40, 60, { rg: 0 }), CFG, {});
  assert.ok(guests.score <= 5, 'a world of guests is ordinary growth, not an attack');
  assert.equal(guests.flagged.size, 0, 'and no guest founding is flagged');
  assert.equal(guests.rg, 0);
  /* a recruiting channel, banned sign ins and save errors */
  assert.ok(suspicion(found(40, 60, { via: 'one' }), CFG, {}).score > 0);
  assert.ok(suspicion(found(40, 60), CFG, { banned: 10 }).score > 0);
  assert.ok(suspicion(found(40, 60), CFG, { errShare: 80 }).score > 0);
  assert.equal(suspicion([], CFG, {}).score, 0);
  /* the trusted window leaves the flagged clusters out, and the real one does not */
  const rows = [...found(30, 5, { ip0: 'same' }), ...found(5, 5, { at: NOW - 10 })];
  const s = suspicion(rows, CFG, {});
  assert.equal(windows(rows, NOW).w.m5, 35, 'occupancy and the room limit always use the real count');
  assert.equal(trustedWindows(rows, s, NOW).w.m5, 5, 'expansion believes only the rest');
});

test('allocation is deterministic: the same inputs always give the same order', () => {
  const snap = { now: NOW, cfg: CFG, prev: {}, regions: regionsOf({ mistral: { active: 120 }, greywater: { active: 230 }, meridian: { active: 250 } }), found: found(6, 30, { reg: 'mistral' }), h24: 100 };
  const a = evaluate(snap), b = evaluate(snap);
  assert.deepEqual(a.alloc, b.alloc);
  assert.equal(a.frontier, b.frontier);
  assert.ok(!a.alloc.includes('meridian'), 'a full region is not eligible');
  assert.ok(!a.alloc.includes('terra'), 'nor is a dormant one');
  assert.equal(a.alloc[a.alloc.length - 1], 'greywater', 'a limited region is chosen only when no roomier one is');
  assert.equal(a.state.regions.greywater.state, 'limited');
  assert.equal(a.state.regions.meridian.state, 'full');
});
test('a region an admin set aside, and a priority an admin set, are inputs the engine respects', () => {
  const regions = regionsOf({ mistral: { active: 120 } });
  const top = evaluate({ now: NOW, cfg: CFG, prev: {}, regions, found: [], h24: 0 }).alloc[0];
  const off = evaluate({ now: NOW, cfg: CFG, prev: {}, regions: regionsOf({ [top]: { alloc: 'off' } }), found: [], h24: 0 });
  assert.ok(!off.alloc.includes(top), 'a region set aside is not allocated to');
  const last = evaluate({ now: NOW, cfg: CFG, prev: {}, regions, found: [], h24: 0 }).alloc.slice(-1)[0];
  const lifted = evaluate({ now: NOW, cfg: CFG, prev: {}, regions: regionsOf({ [last]: { prio: 5 } }), found: [], h24: 0 });
  assert.equal(lifted.alloc[0], last, 'a priority an admin set comes before the score');
  assert.equal(lifted.frontier, last);
});
test('a frontier an admin designated is never overwritten while it can take nations', () => {
  const prev = { frontier: 'stormwrack', frontierBy: 'admin' };
  const out = evaluate({ now: NOW, cfg: CFG, prev, regions: regionsOf({ mistral: { active: 120 } }), found: [], h24: 0 });
  assert.equal(out.frontier, 'stormwrack');
  assert.equal(out.state.frontierBy, 'admin');
  /* once it is full, the engine takes over again rather than sending nations nowhere */
  const full = evaluate({ now: NOW, cfg: CFG, prev, regions: regionsOf({ stormwrack: { active: 250 } }), found: [], h24: 0 });
  assert.notEqual(full.frontier, 'stormwrack');
  assert.equal(full.state.frontierBy, 'efo');
});
/* 30 Dec 2026: the designation of Condor Heights was gone for good after one run in which it could not be the frontier */
test('a designated frontier comes back by itself once its region can take nations again', () => {
  const run = (prev, over) => evaluate({ now: NOW, cfg: CFG, prev, regions: regionsOf({ mistral: { active: 120 }, ...over }), found: [], h24: 0 });
  const set = { reg: 'condorheights', at: NOW - 5 * MIN, by: 'someone' }, open = { condorheights: { enabled: true, mode: 'enabled' } };
  let out = run({ frontier: 'condorheights', frontierBy: 'admin', frontierSet: set }, open);
  assert.equal(out.frontier, 'condorheights');
  assert.deepEqual(out.state.frontierSet, set, 'who chose it and when stay on the state');
  /* closed, full or set aside: the engine recommends another, says so, and keeps what the admin asked for */
  for (const [why, over] of Object.entries({ closed: {}, full: { condorheights: { enabled: true, active: 250 } }, aside: { condorheights: { enabled: true, alloc: 'off' } } })) {
    out = run({ frontier: 'condorheights', frontierBy: 'admin', frontierSet: set }, over);
    assert.notEqual(out.frontier, 'condorheights', why);
    assert.equal(out.state.frontierBy, 'efo', why);
    assert.deepEqual(out.state.frontierSet, set, why);
    out = run(out.state, open);
    assert.equal(out.frontier, 'condorheights', why + ', then back');
    assert.equal(out.state.frontierBy, 'admin', why);
    assert.equal(out.labels.condorheights, 'frontier', why);
  }
  /* a state written before frontierSet: the designation it holds is kept the same way */
  out = run({ frontier: 'condorheights', frontierBy: 'admin' }, {});
  assert.equal(out.state.frontierSet.reg, 'condorheights');
  assert.equal(run(out.state, open).frontier, 'condorheights');
  /* and nothing is held where nobody designated anything */
  out = run({ frontier: 'condorheights', frontierBy: 'efo' }, open);
  assert.equal(out.frontier, 'mistral'); assert.equal(out.state.frontierSet, null);
});
test('the portal says which frontier is saved, and what a designated one is waiting for', () => {
  const src = readFileSync(new URL('../game/parts/js/0510-statistics.js', import.meta.url), 'utf8');
  const fn = /function efoFrontNow\(st\)\{[\s\S]*?\n\}/.exec(src);
  assert.ok(fn, 'efoFrontNow is in the part');
  const say = st => new Function('esc', 'regName', fn[0] + ';return efoFrontNow;')(x => x, id => id)(st).replace(/<\/?b>/g, '');
  const set = { reg: 'condorheights', at: NOW, by: 'someone' };
  assert.equal(say({ frontier: 'mistral', frontierBy: 'efo', frontierSet: null }), 'Now: mistral, the orchestrator’s choice.');
  assert.equal(say({ frontier: 'condorheights', frontierBy: 'admin', frontierSet: set }), 'Now: condorheights, designated by an admin.');
  assert.equal(say({ frontier: 'mistral', frontierBy: 'efo', frontierSet: set, frontierWait: 'is full' }), 'Designated: condorheights, which is full. Until that changes: mistral, the orchestrator’s choice.');
  for (const [over, why] of [[{}, 'is closed'], [{ enabled: true, active: 250 }, 'is full'], [{ enabled: true, alloc: 'off' }, 'is set aside from automatic allocation']]) {
    const st = evaluate({ now: NOW, cfg: CFG, prev: { frontierSet: set }, regions: regionsOf({ mistral: { active: 120 }, condorheights: over }), found: [], h24: 0 });
    assert.equal(st.state.frontierWait, why);
    assert.match(st.log.find(l => l.k === 'FRONTIER_CHANGED').x, new RegExp('^Condor Heights, which an admin designated, ' + why + '\\. '), 'and the decision log says it');
  }
});
/* 29 Dec 2026: Condor Heights was enabled in Region control and the orchestrator went on calling it dormant, so it was
   missing from the frontier list and a frontier designated there was dropped at the next run */
test('a region marked soon counts as open once an admin has enabled it, and can be the frontier', () => {
  const soon = DATA.regions.filter(R => R.soon).map(R => R.id);
  assert.ok(soon.includes('condorheights') && soon.includes('terra'));
  const prevOf = id => ({ frontier: id, frontierBy: 'admin' });
  for (const id of soon) {
    const shut = evaluate({ now: NOW, cfg: CFG, prev: prevOf(id), regions: regionsOf(), found: [], h24: 0 });
    assert.notEqual(shut.frontier, id, id + ' is not open yet');
    assert.equal(shut.state.regions[id].state, 'dormant');
    const out = evaluate({ now: NOW, cfg: CFG, prev: prevOf(id), regions: regionsOf({ [id]: { enabled: true, mode: 'enabled' } }), found: [], h24: 0 });
    assert.equal(out.frontier, id, id + ' is held as the frontier');
    assert.equal(out.state.frontierBy, 'admin');
    assert.equal(out.state.regions[id].state, 'frontier');
    assert.equal(out.labels[id], 'frontier');
    assert.ok(out.alloc.includes(id));
    assert.equal(out.state.world.open, shut.state.world.open + 1, 'its room counts');
    assert.equal(out.state.world.dormant, shut.state.world.dormant - 1);
  }
  /* and the engine never spends an opening on a region that is open already */
  const full = Object.fromEntries(DATA.regions.map(R => [R.id, R.soon ? {} : { active: 250 }]));
  const out = evaluate({ now: NOW, cfg: CFG, prev: { mode: 'surge' }, regions: regionsOf({ ...full, terra: { enabled: true, active: 300 } }), found: found(40, 5), h24: 1000 });
  assert.deepEqual(out.prepare, ['cedarshore']);
});
test('the capacity warning, and that nothing opens without a dormant region', () => {
  const allFull = Object.fromEntries(DATA.regions.map(R => [R.id, { active: R.id === 'terra' ? 0 : 250 }]));
  const out = evaluate({ now: NOW, cfg: CFG, prev: { mode: 'surge' }, regions: regionsOf(allFull), found: found(40, 5), h24: 1000 });
  assert.equal(out.state.world.critical, true);
  assert.equal(out.frontier, '', 'no region can be recommended');
  assert.ok(out.log.some(l => l.k === 'ALLOCATION_FAILED'));
  /* Terra is dormant, so this run prepares it rather than warning that the world is full */
  assert.deepEqual(out.prepare, ['terra']);
  assert.equal(out.warn, '', 'the warning waits until nothing can be prepared');
  /* with Terra, the twelve regions of 19 Dec 2026 and the six of 1 Jan 2027 open and full there is nothing left, and the warning is raised */
  const opened = Object.fromEntries(DATA.regions.filter(R => R.soon).map(R => [R.id, { active: Number(R.cap) || 250, enabled: true }]));
  assert.equal(Object.keys(opened).length, 19, 'Terra, the twelve and the six');
  const nothing = evaluate({ now: NOW, cfg: CFG, prev: { mode: 'surge' }, regions: regionsOf({ ...allFull, ...opened }), found: found(40, 5), h24: 1000 });
  assert.equal(nothing.warn, 'critical');
  assert.ok(nothing.log.some(l => l.k === 'CAPACITY_WARNING'));
  assert.deepEqual(nothing.prepare, []);
  assert.deepEqual(nothing.activate, []);
});
test('a prepared region is opened once its lead time has passed, and not before', () => {
  const full = Object.fromEntries(DATA.regions.map(R => [R.id, { active: R.id === 'terra' ? 0 : 250 }]));
  const early = evaluate({ now: NOW, cfg: CFG, prev: { mode: 'surge' }, regions: regionsOf({ ...full, terra: { prep: NOW - 5 * MIN } }), found: found(40, 5), h24: 1000 });
  assert.deepEqual(early.activate, [], 'five minutes into a fifteen minute lead, nothing opens');
  const due = evaluate({ now: NOW, cfg: CFG, prev: { mode: 'surge' }, regions: regionsOf({ ...full, terra: { prep: NOW - 16 * MIN } }), found: found(40, 5), h24: 1000 });
  assert.deepEqual(due.activate, ['terra']);
  assert.ok(due.log.some(l => l.k === 'REGION_ACTIVATED' && l.reg === 'terra'));
});
test('the state document keeps a day of history, one point a run, and nothing from the future', () => {
  const hist = [{ t: NOW - 25 * HOUR, mode: 'normal', f5: 1 }, { t: NOW - HOUR, mode: 'normal', f5: 2 }, { t: NOW + HOUR, mode: 'surge', f5: 90 }];
  const out = evaluate({ now: NOW, cfg: CFG, prev: { hist }, regions: regionsOf(), found: [], h24: 0 });
  assert.equal(out.state.hist.length, 2, 'yesterday’s points go, and a point dated ahead is dropped');
  assert.equal(out.state.hist[1].t, NOW);
  const long = evaluate({ now: NOW, cfg: CFG, prev: { hist: Array.from({ length: 400 }, (_, i) => ({ t: NOW - i * MIN, mode: 'normal', f5: 0 })) }, regions: regionsOf(), found: [], h24: 0 });
  assert.equal(long.state.hist.length, 288, 'and the chart is bounded at a day of runs');
});
test('nothing the engine decides touches a nation already founded', () => {
  const regions = regionsOf({ meridian: { active: 250 }, greywater: { active: 240 } });
  const out = evaluate({ now: NOW, cfg: CFG, prev: {}, regions, found: [], h24: 0 });
  /* the states a full or limited region takes are about where newcomers go, and carry no action of any kind */
  assert.equal(out.state.regions.meridian.state, 'full');
  assert.equal(out.state.regions.greywater.state, 'limited');
  assert.deepEqual(out.activate, []);
  assert.ok(!out.log.some(l => /CLOSE|SUSPEND|MOVE|RELOCAT/i.test(l.k)), 'there is no decision that moves or closes anything');
});

test('the brief’s eight scenarios', () => {
  const regions = regionsOf();
  for (const sc of SCENARIOS) {
    const snap = simSnapshot(sc, { now: NOW, cfg: CFG, regions });
    const out = evaluate(snap);
    assert.equal(out.mode, sc.want, sc.name + ' gives ' + sc.want);
    if (sc.id === 'extreme') {
      assert.equal(out.state.trunc, true, 'extreme traffic saturates the window');
      assert.equal(out.warn, 'short', 'and growth outruns the room that is left');
    }
    if (sc.id === 'suspicious') {
      assert.ok(out.susp.score >= CFG.susAlert, 'suspicious foundings score above the alert threshold');
      assert.equal(out.state.tw.m5, 0, 'the trusted rate falls to nothing');
      assert.deepEqual(out.prepare, [], 'so a flood cannot talk the orchestrator into opening a region');
      assert.ok(out.state.w.m5 > 0, 'while the real count is unchanged');
    }
    if (sc.id === 'normalize') assert.equal(out.log.some(l => l.k === 'MODE_CHANGED'), false, 'a quiet run after a surge changes nothing yet');
  }
  assert.equal(simSnapshot('nonsense', { now: NOW, cfg: CFG, regions }), null);
});
test('a simulated run is a pure call: the snapshot it is given is all it can see', () => {
  const regions = regionsOf();
  const snap = simSnapshot('reddit', { now: NOW, cfg: CFG, regions });
  const copy = JSON.parse(JSON.stringify(snap));
  evaluate(snap);
  assert.deepEqual(JSON.parse(JSON.stringify(snap)), copy, 'evaluate changes nothing it was given');
  assert.ok(!('db' in snap) && !('firestore' in snap), 'and there is nothing in a snapshot to reach a database with');
});
test('the engine answers at all with nothing to go on', () => {
  const out = evaluate({});
  assert.equal(out.mode, 'normal');
  assert.equal(out.frontier, '');
  assert.deepEqual(out.alloc, []);
  assert.equal(out.state.w.m5, 0);
  assert.equal(MODES.length, 5);
});
