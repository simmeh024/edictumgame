// Two city bug reports of 4 December 2026, and two faults found on the way.
// - Aquila (The Wandering Isles): a save made while the page loaded judged which cities were held from a map that did not yet
//   know Vesad had fallen, so it took out Aquila's queued upgrade and dropped the anchor that kept its people. Saves that
//   judge which cities are held now wait for wrHeard(); a one-off repair (PP_FIX1) puts Aquila's anchor back once.
// - Zatra's third road: at MP_NET_MAX connections (120 then, 320 since the owner raised it the same day) the network is
//   full; the game says so where roads are offered, and rare and legendary road tasks are drawn only with room for all
//   their roads.
// - The passport's stamp list moved from n.ppr (the census ramp of people coming in) to n.ppn; loading keeps each
//   conquest's people (pp) and its seal (s3).
// Run with: node --test test/city-fixes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'the game still has ' + a); return src.slice(i, j); };
const fnSrc = n => { const at = src.indexOf('\nfunction ' + n + '('); assert.ok(at >= 0, n); let i = src.indexOf('{', at), d = 0; for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && !--d) break; } return src.slice(at, i + 1); };
const J = v => JSON.parse(JSON.stringify(v));

test('wrHeard: the map knows the falls once the nations and the sieges are in, from the server or settled', () => {
  const c = { S: { mode: 'world' }, WR: {}, worldHeardAt: 0, Date }; vm.createContext(c);
  vm.runInContext(cut('const WR_SETTLE=', 'function wrFellOf(').replace(/^const /gm, 'var '), c);
  const T = o => { Object.assign(c, o); return vm.runInContext('wrHeard()', c); }, now = Date.now();
  assert.equal(T({ S: { mode: 'local' } }), true, 'local mode');
  assert.equal(T({ S: { mode: 'world' }, worldHeardAt: 0, WR: { ready: true, live: true, at: now } }), false, 'nations not in');
  assert.equal(T({ worldHeardAt: 1, WR: { ready: false } }), false, 'sieges not in');
  assert.equal(T({ WR: { ready: true, live: true, at: now, err: '' } }), true, 'from the server');
  assert.equal(T({ WR: { ready: true, live: false, at: now, err: '' } }), false, 'from the cache, just now');
  assert.equal(T({ WR: { ready: true, live: false, at: now - 21000, err: '' } }), true, 'from the cache, settled');
  assert.equal(T({ WR: { ready: true, live: true, at: now, err: 'x' } }), false, 'the listener failed');
  assert.equal(T({ WR: { ready: true, live: false, at: 0, err: '' } }), false);
});

test('the queue sweep, the tick\'s save and the anchor clean-up all wait for wrHeard; the repair\'s mark is kept', () => {
  /* the sweep and the tick look through bqStranded, which waits for bqMapReady: wrHeard and the free cities
     (test/build-queue.test.mjs drives them) */
  assert.match(src, /function bqMapReady\(\)\{if\(S\.mode!=='world'\)return true;try\{return wrHeard\(\)&&!!FC\.ready;\}catch\(e\)\{return false;\}\}/);
  assert.match(src, /let held=null;try\{held=bqMapReady\(\)\?bqHeldIds\(\):null;\}catch\(e\)\{held=null;\}/);
  assert.match(src, /let strand=\[\];try\{strand=bqStranded\(W1,now\);\}catch\(e\)\{strand=\[\];\}/);
  assert.match(src, /try\{if\(bqStranded\(bqWorks\(n,now\),now\)\.length\)return true;\}catch\(e\)\{\}/);
  assert.match(src, /try\{if\(n\.ppa&&wrHeard\(\)\)\{const Z=ppPlaces\(T\)/);
  assert.match(src, /NORM_HOOKS\.push\(\(n,d\)=>\{if\(d&&d\.ppx1===1\)n\.ppx1=1;\}\);/);
});

test('Aquila\'s anchor goes back once, only while the city is held and the map knows the falls', () => {
  const a = src.indexOf('  /* a one-off repair (PP_FIX1)');
  const block = src.slice(a, src.indexOf('\n', src.indexOf('    if(Object.keys(o).length)n.ppa=o;else delete n.ppa;}}catch(e){}', a)));
  const fix = src.slice(src.indexOf('const PP_FIX1='), src.indexOf('\n', src.indexOf('const PP_FIX1=')));
  const run = (heard, held, n) => {
    const ct = { c: 39999, hi: held ? 0 : 1, nm: 'Aquila' };
    const c = { n, T: {}, me: 'teYzIl94l0gHEdzPhl0kfs87uIR2', mi: 0, now: Date.now(), out: [], wrHeard: () => heard,
      cityState: () => ({ byCell: new Map([[39999, ct]]) }), ppPlaces: () => ({ city: new Map([['k', { p: 4, tg: 1.6 }]]) }), cpKey: () => 'k' };
    vm.createContext(c); vm.runInContext(fix.replace(/^const /, 'var ') + '\n' + block, c); return c;
  };
  let r = run(true, true, {});
  assert.deepEqual(J(r.n.ppa), { 39999: [15.7606, 1796178377327, 85.8071] }); assert.equal(r.n.ppx1, 1); assert.equal(r.out.length, 1);
  r = run(true, true, { ppx1: 1 }); assert.equal(r.n.ppa, undefined, 'done once');
  r = run(false, true, {}); assert.equal(r.n.ppa, undefined, 'waits for the map');
  r = run(true, false, {}); assert.equal(r.n.ppa, undefined); assert.equal(r.n.ppx1, undefined, 'not held: waits');
  r = run(false, false, { ppa: { 39999: [15, 1, 80] } }); assert.deepEqual(J(r.n.ppa), { 39999: [15, 1, 80] }, 'not heard: the anchor stays');
  r = run(true, false, { ppa: { 39999: [15, 1, 80] } }); assert.equal(r.n.ppa, undefined, 'heard and not held: it goes, as before');
});

test('a full network: the route preview says so, at 320 connections and not at 319', () => {
  const c = { S: { nation: { infra: Array(320).fill({ k: 'road' }) } }, myId: () => 'me', cityState: () => ({ byCell: new Map() }), MP_HEXEND: k => k === 'bridge' || k === 'tunnel' };
  vm.createContext(c);
  vm.runInContext(cut('const MP_CITY_GROW=', 'const MP_TYPES=').replace(/^const /gm, 'var ') + cut('const MP_TYPES=', '\n').replace(/^const /, 'var ') + '\n' + cut('function mpRoutePreview(', 'NORM_HOOKS.push('), c);
  assert.equal(vm.runInContext("mpRoutePreview({byId:{me:0}},'road',1,2)", c).why, c.MP_FULL_TXT);
  c.S.nation.infra = Array(319).fill({ k: 'road' });
  assert.notEqual(vm.runInContext("mpRoutePreview({byId:{me:0}},'road',1,2)", c).why, c.MP_FULL_TXT);
  assert.match(c.MP_FULL_TXT, /full: 320 connections/);
});

test('rare and legendary road tasks are drawn only with room for all their roads', () => {
  const c = { MP_NET_MAX: 320, FREQ_DEF: 60, DD_LEG_MS: 7 * 864e5, landCredits: () => 0,
    hash: s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; },
    rng: seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } };
  vm.createContext(c);
  vm.runInContext(cut('const DD_RARE={', '\n').replace(/^const /, 'var ') + '\n' + cut('const DD_LEG={', '\n').replace(/^const /, 'var ') + '\n' + fnSrc('ddRare') + '\n' + fnSrc('ddLegRoll') +
    '\nvar DD_TASKS={};for(const k of new Set([...Object.keys(DD_RARE),...Object.keys(DD_LEG)]))DD_TASKS[k]={ok:()=>true};DD_TASKS.road={ok:n=>(n.infra||[]).length<=MP_NET_MAX-2};', c);
  const draws = (len, f) => { let k = 0; for (let d = 0; d < 400; d++) { const r = f({ seed: 's' + d, infra: Array(len).fill(0) }, d); if (r && r.k === 'road') k++; } return k; };
  const rare = (n, d) => vm.runInContext('ddRare', c)(n, '2026-12-' + d, []), leg = (n, d) => vm.runInContext('ddLegRoll', c)(n, { k: 'w' + d, t: 0 }, 0);
  assert.equal(draws(318, rare), 0, 'rare, 318 of 320'); assert.ok(draws(317, rare) > 0, 'rare, 317');
  assert.equal(draws(315, leg), 0, 'legendary, 315'); assert.ok(draws(314, leg) > 0, 'legendary, 314');
});

test('the stamp list lives in ppn, so the census ramp in ppr survives a save; an older tab\'s list in ppr is read', () => {
  const c = { DAY: 864e5, COMMIT_HOOKS: [], NORM_HOOKS: [], ppHash: id => id.slice(0, 5) }; vm.createContext(c);
  vm.runInContext(cut('const PPR_KEEP=', 'function ppWho(').replace(/^const /gm, 'var '), c);
  const now = Date.now(), ramp = { p: 6.365, t: now, u: now + 4e7, k: 'q', c: 58659 };
  const n = { pp: { v: { abcdefg: [0, 0, now - 1000] } }, ppr: [ramp, ['zzzzz', 123]] }; c.COMMIT_HOOKS[0](n, null, now);
  assert.deepEqual(J(n.ppr), [ramp]); assert.deepEqual(J(n.ppn), [['abcde', Math.floor((now - 1000) / 6e4)]]);
  const o = {}; c.NORM_HOOKS[0](o, { ppr: [['abcde', 29931493]] }); assert.deepEqual(J(o.ppn), [['abcde', 29931493]]); assert.equal(o.ppr, undefined);
  const p = { ppr: [ramp] }; c.NORM_HOOKS[0](p, { ppn: [['qwert', 5]], ppr: [ramp] }); assert.deepEqual(J(p.ppn), [['qwert', 5]]); assert.deepEqual(J(p.ppr), [ramp]);
  assert.match(fnSrc('ppWho'), /Array\.isArray\(r\.ppn\)/);
});

test('loading keeps each conquest\'s people and seal, within bounds', () => {
  const at = src.indexOf('  const conq=d.cv===MAP_VER'), line = src.slice(at, src.indexOf('\n', at));
  const c = { MAP_VER: 6, MAP: { N: 1e6 }, NPC_SET: new Set(['npc1']), refV2: e => e.t >= 100 }; vm.createContext(c);
  const out = vm.runInContext('(d=>{' + line.replace('const conq=', 'var conq=') + ';return conq;})', c)({ cv: 6, conq: [
    { c: 5, t: 1, d: 'x', s: 's', s2: 't', pp: 6.36512345, s3: 'sig' }, { c: 6, t: 2, n: 'npc1', pp: 2 }, { c: 7, t: 3, pp: -1, s3: 'x'.repeat(300) },
    { c: 8, t: 100, d: 'x', s: 's', s2: 't' }, { c: 9, t: 101, d: 'x', s: 's', s2: 'x'.repeat(300) }] });
  assert.equal(out[0].pp, 6.3651); assert.equal(out[0].s3, 'sig'); assert.equal(out[1].pp, 2);
  assert.equal(out[2].pp, undefined); assert.equal(out[2].s3, undefined);
  /* the first seal goes once the second is the one that counts (docs/nation-size.md), and stays where it still does */
  assert.equal(out[0].s, 's'); assert.equal(out[3].s, undefined); assert.equal(out[3].s2, 't'); assert.equal(out[4].s, 's', 'nor without a sound second one');
});
