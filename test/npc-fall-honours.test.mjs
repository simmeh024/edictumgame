// Honours for the fall of computer nations (game/parts/js/2027-01-08-npc-fall-honours.js; docs/npc-falls.md): what a save counts of
// the falls in the region's list of sieges and of the Assembly's motions about them, and the ten achievements that read it.
//   node --test test/npc-fall-honours.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };
import { npcMemorial } from '../functions/npc-falls.js';

const src = gameSource(), START = '/* ───────── honours for the fall of computer nations', LAST = "achDef('dip','npx-vote',";
const at = src.indexOf(START), end = src.indexOf('\n', src.indexOf(LAST)); assert.ok(at > 0 && end > at, 'the section');
const grab = re => { const m = src.match(re); assert.ok(m, String(re)); return m[0]; };
const DAY = 864e5, NOW = Date.UTC(2027, 1, 1), FT = NOW - DAY, FOUNDED = NOW - 60 * DAY;
const IDS = ['npc-a', 'npc-b', 'npc-c', 'npc-d', 'npc-e'], TIER = { b: 10, s: 25, g: 50, p: 100, x: 200, o: 500 };

function world(falls = [], npcs = IDS.map(id => ({ id })), mode = 'world') {
  const A = {}, HOOKS = [], ctx = vm.createContext({
    Object, Math, Date, String, Number, console: { warn: (...a) => { throw a[1] || new Error(a[0]); } }, S: { mode }, COMMIT_HOOKS: HOOKS, myId: () => 'me', OBS_HINT: 'the hint',
    NPC_NATIONS: npcs, NPC_SET: new Set(IDS), wrEndsAt: () => falls, popNow: n => n.pop,
    achDef: (c, id, t, n, d, g, f, o) => { assert.ok(!A[id], 'defined twice: ' + id); A[id] = { c, id, t, n, d, g, f, o: o || {} }; },
    achM: (x, k, f) => (k in x.m ? x.m[k] : (x.m[k] = f())), achYes: v => (v ? 1 : 0), aT: (x, k) => (x.n.tly && x.n.tly[k]) || 0,
  });
  vm.runInContext([/const TALLY_MAX=\d+/, /function gbBump\(n,k,by,now\)\{.*\}/, /const aKeys=.*;/].map(grab).join('\n') + '\n' + src.slice(at, end), ctx);
  const save = n => { const m = { tly: {}, founded: FOUNDED, pop: 50, ...n }; for (const h of HOOKS) h(m, null, NOW); return m; };
  const got = n => Object.keys(A).filter(id => A[id].f({ n, m: {}, now: NOW }) >= A[id].g).sort();
  return { A, save, got, after: n => got(save(n)) };
}
const fall = (d, more = {}) => ({ id: 's-' + d, st: 'fell', a: 'me', d, c: 7, ft: FT, m: { pop: 20 }, cd: ['npc-e'], ...more });
const h = (more = {}) => ({ r: 'meridian', c: 9, k: 'npcx~npc-a~x1', cat: 'condemn', tg: 'me', ok: false, f: NOW, ...more });

test('ten achievements: one Bronze, three Silver, four Gold, a Platinum and a secret Obsidian, 885 prestige', () => {
  const { A } = world(), L = Object.values(A), k = t => L.filter(a => a.t === t).length;
  assert.equal(L.length, 10); assert.deepEqual([k('b'), k('s'), k('g'), k('p'), k('x'), k('o')], [1, 3, 4, 1, 0, 1]);
  assert.equal(L.reduce((s, a) => s + TIER[a.t], 0), 885);
  assert.deepEqual(L.filter(a => a.c === 'dip').map(a => a.id).sort(), ['npx-let', 'npx-vote']); assert.ok(L.every(a => a.c === 'dip' || a.c === 'war'));
  for (const a of L) {
    assert.ok(a.d.length > 15 && /\.$/.test(a.d) && a.n.length > 3 && !/undefined|\$\{/.test(a.d), a.id);
    assert.equal(src.split(`'${a.id}','`).length - 1, 1, a.id); assert.equal(src.split(`','${a.n}',`).length - 1, 1, a.n);
  }
  assert.equal(A['obs-npx'].o.sec, 'the hint'); assert.deepEqual(L.filter(a => a.o.sec).map(a => a.id).sort(), ['npx-loud', 'obs-npx']);
  assert.ok(src.slice(0, at).trimEnd().endsWith('checked at every commit from the start*/'), 'eager');
  assert.match(src.slice(at, end), /\nCOMMIT_HOOKS\.unshift\(/, 'counted before the hook that awards achievements, so in the same save');
});

test('a new nation has none of them, nor one that conquered nobody', () => {
  assert.deepEqual(world().after({}), []);
  assert.deepEqual(world([fall('npc-a', { a: 'other' })]).after({}), [], 'somebody else’s conquest');
  assert.deepEqual(world([fall('player-9')]).after({}), [], 'a player’s capital is another matter');
  assert.deepEqual(world([fall('npc-a', { ft: FOUNDED - 1 })]).after({}), [], 'an earlier nation of the same player');
  const W = world([fall('npc-a')], undefined, 'local'); assert.deepEqual(W.after({}), [], 'without a region');
  const npc = { npc: true, tly: {} }; W.save(npc); assert.deepEqual(npc.tly, {});
});

test('a conquest counts once, whatever is saved after it, and three make the Domino Theory', () => {
  const W = world([fall('npc-a')]); let n = W.save({});
  assert.equal(n.tly['nf:npc-a'], 1); assert.deepEqual(W.got(n), ['npx-one']); assert.equal(W.A['npx-three'].f({ n, m: {} }), 1, 'one of three');
  n = W.save(n); assert.equal(n.tly['nf:npc-a'], 1, 'saved again');
  assert.deepEqual(world(['npc-a', 'npc-b'].map(d => fall(d))).after({}), ['npx-one']);
  assert.deepEqual(world(['npc-a', 'npc-b', 'npc-c'].map(d => fall(d))).after({}), ['npx-one', 'npx-three']);
  /* what was counted stays, when the region's list has not come in yet or after a move to another region */
  assert.deepEqual(world([]).after(n), ['npx-one']);
});

test('how large it was: 50 million people, and more than the conqueror had when it was counted', () => {
  assert.deepEqual(world([fall('npc-a', { m: { pop: 50 } })]).after({ pop: 400 }), ['npx-big', 'npx-one']);
  assert.deepEqual(world([fall('npc-a', { m: { pop: 49.9 } })]).after({ pop: 400 }), ['npx-one']);
  assert.deepEqual(world([fall('npc-a', { m: { pop: 40 } })]).after({ pop: 30 }), ['npx-one', 'npx-under']);
  assert.deepEqual(world([fall('npc-a', { m: { pop: 40 } })]).after({ pop: 40 }), ['npx-one'], 'as many is not more');
  const W = world([fall('npc-a', { m: { pop: 40 } })]), n = W.save({ pop: 45 }); n.pop = 30; assert.deepEqual(W.after(n), ['npx-one'], 'shrinking later does not earn it');
  assert.deepEqual(world([fall('npc-a', { m: null })]).after({ pop: 0 }), ['npx-one'], 'a fall that names no figure');
});

test('the dice: nobody condemned it while three others stood to do so, or three did at once', () => {
  const quiet = { cd: undefined }, gone = d => fall(d, { a: 'other', ft: FT - DAY });
  assert.deepEqual(world([fall('npc-a', quiet)]).after({}), ['npx-one', 'npx-quiet']);
  assert.deepEqual(world([gone('npc-b'), fall('npc-a', quiet)]).after({}), ['npx-one', 'npx-quiet'], 'three left');
  assert.deepEqual(world([gone('npc-b'), gone('npc-c'), fall('npc-a', quiet)]).after({}), ['npx-one'], 'two left: too few to be proud of');
  assert.deepEqual(world([fall('npc-a', quiet), ...['npc-b', 'npc-c'].map(d => fall(d, { a: 'other', ft: FT + 1 }))]).after({}), ['npx-one', 'npx-quiet'], 'those that fell afterwards stood then');
  assert.deepEqual(world([fall('npc-a', quiet)], [{ id: 'npc-a' }, { id: 'npc-b' }, { id: 'npc-c' }, { id: 'npc-d', founded: FT + 1 }]).after({}), ['npx-one'], 'one founded later was not there to condemn it');
  assert.deepEqual(world([fall('npc-a', { cd: ['npc-b', 'npc-c'] })]).after({}), ['npx-one']);
  assert.deepEqual(world([fall('npc-a', { cd: ['npc-b', 'npc-c', 'npc-d'] })]).after({}), ['npx-loud', 'npx-one']);
  assert.deepEqual(world([fall('npc-a', { cd: ['npc-d', 'npc-e'] }), fall('npc-b', { cd: ['npc-d'] })]).after({}), ['npx-one'], 'three over two conquests are not three at once');
});

test('its capital taken over as a city, and every computer nation of the region', () => {
  const W = world([fall('npc-a')]);
  assert.deepEqual(W.after({ cities: [{ c: 1 }, { c: 7, cq: 'Ostmark' }] }), ['npx-city', 'npx-one']);
  assert.deepEqual(W.after({ cities: [{ c: 7 }, { c: 8, cq: 'Tribe' }] }), ['npx-one'], 'a captured city elsewhere');
  const all = IDS.map(d => fall(d));
  assert.deepEqual(world(all).after({}), ['npx-one', 'npx-three', 'obs-npx']);
  assert.deepEqual(world(all.slice(1)).after({}), ['npx-one', 'npx-three'], 'one still stands');
  assert.deepEqual(world([fall('npc-a', { a: 'other' }), ...all.slice(1)]).after({}), ['npx-one', 'npx-three'], 'one was somebody else’s');
  assert.deepEqual(world([], []).after({}), [], 'a region whose list is not in yet');
});

test('the Assembly: the motion over a conquest voted down, and a vote for one against somebody else', () => {
  const W = world(), a = (...L) => W.after({ asm: { h: L } });
  assert.deepEqual(a(h()), ['npx-let']); assert.deepEqual(a(h({ ok: true })), [], 'condemned after all'); assert.deepEqual(a(h({ k: 'm~abc' })), [], 'any other motion');
  assert.deepEqual(a(h({ tg: 'you', mv: 1, ok: true })), ['npx-vote']); assert.deepEqual(a(h({ tg: 'you', mv: 1 })), ['npx-vote'], 'carried or not');
  for (const o of [{ mv: -1 }, { mv: 0 }, {}, { mv: 1, mb: 'p' }]) assert.deepEqual(a(h({ tg: 'you', ...o })), [], JSON.stringify(o));
  assert.deepEqual(a(h({ mv: 1, ok: true })), [], 'nor for a vote on its own conquest');
  assert.ok(src.includes("const asmFallKey=F=>'npcx~'+F.d+'~'+F.t.toString(36);"), 'the key these motions go by');
});

test('the goals can be met in every region: four computer nations or more, one of them of 50 million people', () => {
  for (const r of DATA.regions) {
    assert.ok(r.npcs.length >= 4, r.id);
    assert.ok(r.npcs.some(x => npcMemorial(x.id, Date.UTC(2027, 0, 1)).pop >= +src.match(/NPX_BIG=(\d+)/)[1]), r.id);
  }
});
