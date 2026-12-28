// What a nation holds is still there after the page has loaded it (28 December 2026). Every record a page reads, the
// player's own and everyone else's, goes through the load rules (normalize), and four of them threw something away:
//   · the people that go with land handed over (n.bx[].pp): the giver lost them and nobody received them;
//   · hand-overs past the 400th, which decide who holds a hex;
//   · the goodwill of the 41st nation and up;
//   · the running count of each war (n.wst), a name the twinned Willow Streets used too;
//   · an edict on a full desk, when a story's letter (which takes no room) was among them.
// The rules are the game's own, cut from its source. Run with: node --test test/load-keeps.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), J = x => JSON.parse(JSON.stringify(x)), T0 = Date.UTC(2026, 11, 20), DAY = 864e5;
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a}`); return src.slice(i, j); };
const line = a => cut(a, '\n');
const vars = s => s.replace(/^(const|let) /gm, 'var ');
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', src.indexOf(')', at)), d = 0; for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && !--d) break; }
  return src.slice(at + 1, i + 1);
}
/* the lines of normalizeWorld that read goodwill and land handed over */
function world(d) {
  const g = vm.createContext({ d, n: {}, sameMap: true, num: (v, f) => Number.isFinite(v) ? v : f, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), idOk: v => typeof v === 'string' && v.length > 0 && v.length <= 60, cellOk: c => Number.isInteger(c) && c >= 0 && c < 1e5 });
  vm.runInContext(vars([line('const GW_MAX='), line('const GW_KEEP='), line('const BX_KEEP='), fn('bxKept'), line('  n.gw={};if(d.gw'), line('  n.bx=sameMap&&')].join('\n')), g);
  return J(g.n);
}
const over = (c, t, o) => ({ c, t: T0 + t, to: 'buyer', fr: 'seller', ...o });

test('land handed over keeps the people who went with it, on the giver’s page and on everyone else’s', () => {
  const bx = [over(1, 1, { pp: 0.0128 }), over(2, 2, { wr: 1, pp: 1.5 }), over(3, 3, { ci: 1, pp: 0.25 }), over(4, 4), over(5, 5, { pp: -3 }), over(6, 6, { pp: 'x' }), over(7, 7, { zz: 1 })];
  assert.deepEqual(world({ bx }).bx, [bx[0], bx[1], bx[2], bx[3], over(5, 5), over(6, 6), over(7, 7)]);
  assert.deepEqual(world({ bx: world({ bx }).bx }).bx, world({ bx }).bx, 'and again at the next load');
});

test('the 401st hand-over does not undo the first; past the limit, only what a later one of the same hex replaced goes', () => {
  const many = Array.from({ length: 1200 }, (_, i) => over(i, i));
  assert.equal(world({ bx: many }).bx.length, 1200);
  const again = Array.from({ length: 1500 }, (_, i) => over(i % 700, 5000 + i, { pp: 0.01 })), kept = world({ bx: many.concat(again) }).bx;
  assert.equal(kept.length, 1200, 'each hex once');
  assert.equal(new Set(kept.map(e => e.c)).size, 1200, 'every hex handed over still is');
  for (const e of kept) assert.equal(e.t, T0 + Math.max(...many.concat(again).filter(x => x.c === e.c).map(x => x.t - T0)), 'by its latest hand-over');
});

test('goodwill with every nation of a region is kept, not only with the first forty', () => {
  const gw = Object.fromEntries(Array.from({ length: 240 }, (_, i) => ['nation-' + i, (i % 80) - 40]));
  assert.deepEqual(world({ gw }).gw, gw);
});

/* every load rule of the game, in the order it runs them */
const RULES = src.split('NORM_HOOKS.push(').slice(1).map(s => { let i = 0, k = 1, q = ''; for (; i < s.length && k; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === "'" || c === '`' || c === '"') q = c; else if (c === '/' && s[i + 1] === '*') i = s.indexOf('*/', i) + 1; else if (c === '(') k++; else if (c === ')') k--; } return s.slice(0, i - 1); });
/* those that read wst and wtw, on one record */
function hooks(d) {
  const mine = RULES.filter(s => /\bd\.(wst|wtw)\b/.test(s)); assert.ok(mine.length >= 3, 'the war office, the people of the place and Willow Street');
  const g = vm.createContext({ RES: ['food', 'timber', 'iron', 'oil', 'goods'], WR3_KEEP: 20, VET_MS: DAY, WS_ACT3_FROM: Date.UTC(2026, 11, 14), DAY, console, num0: v => +v || 0, ppN: v => Math.round(v * 1e4) / 1e4 }), n = {};
  for (const s of mine) try { vm.runInContext('(' + s + ')', g)(n, J(d)); } catch { /* a rule that fails keeps the rest, as in the game */ }
  return J(n);
}
const war = { foe1: { t: T0, a: 36, w: 33, r: 2, m: { food: 3.5, iron: 1 }, p: 0.0795, pg: 3.7394 }, 'npc-saffron-x': { t: T0 + 5, a: 1, w: 0, r: 0, m: {}, p: 0 } };

test('the count of a war under way outlives a page load, with a twinned Willow Street and without', () => {
  assert.deepEqual(hooks({ wst: war }), { wst: war });
  const twin = { to: 'friend', t: T0 + 9, ok: T0 + 10, k: 1 };
  assert.deepEqual(hooks({ wst: war, wtw: twin }), { wst: war, wtw: twin });
  assert.deepEqual(hooks({ wtw: twin }), { wtw: twin });
});

test('a record saved before the two were told apart keeps both', () => {
  const twin = { to: 'friend', t: T0 + 9, ok: T0 + 10, k: 1 };
  assert.deepEqual(hooks({ wst: twin }), { wtw: twin }, 'a twin in the old place');
  assert.deepEqual(hooks({ wst: { ...twin, foe1: war.foe1 } }), { wst: { foe1: war.foe1 }, wtw: twin }, 'and one with a war beside it');
  assert.deepEqual(hooks({ wst: { k: 1 } }), { wtw: { k: 1 } }, 'the stamp alone');
});

test('no two load rules write the same field, except those that share it on purpose', () => {
  /* inbox: the desk, which several rules tidy; ppx: designs won (text) and people sent away (objects), each rule keeping the
     other's; nrp: the research, read once and then given its laws; wrp: the war reports, read once and then each war once */
  const by = {}; RULES.forEach((s, i) => { for (const m of s.matchAll(/\bn\.(\w+)\s*=[^=]|\bdelete n\.(\w+)\b/g)) (by[m[1] || m[2]] ||= new Set()).add(i); });
  assert.ok(Object.keys(by).length > 100, 'the rules are read');
  assert.deepEqual(Object.keys(by).filter(k => by[k].size > 1).sort(), ['inbox', 'nrp', 'ppx', 'wrp']);
});

test('a full desk with a story’s letter among them keeps the last edict too', () => {
  const ids = Array.from({ length: 13 }, (_, i) => 'e' + i), g = vm.createContext({ ISSUE_BY_ID: Object.fromEntries(ids.concat('c1', 'c2', 'c3', 'c4').map(id => [id, { id, crs: id[0] === 'c' }])), DAY, REG: { name: '' }, d: { inbox: ids.map(id => ({ id })).concat(['c1', 'c2', 'c3', 'c4'].map(id => ({ id, cr: 1 }))) } });
  vm.runInContext(vars(line('const CAP_BASE = 5')), g);
  for (const f of ['normalizeBase', 'normalizeWorld', 'normalizeGeo']) {
    const L = fn(f).match(/Array\.isArray\(d\.inbox\)\?(d\.inbox\.filter[\s\S]*?\.slice\(0,CRS_KEEP\)\))/); assert.ok(L, f);
    assert.deepEqual(J(vm.runInContext(L[1], g)).map(x => x.id), ids.concat('c1', 'c2', 'c3'), f);
  }
});

test('people sent with land are only those the giver could lose that day', () => {
  const g = vm.createContext({ DAY, PP_DAYCAP: 0.2, PP_FLOOR: 5, num0: v => +v || 0 });
  vm.runInContext(vars(line('const ppN=')) + '\n' + fn('ppLose'), g);
  const hook = cut('const was=new Set((Array.isArray(old&&old.bx)', '/* a hex a computer nation struck back').replace(/^const was/, 'var was');
  const run = (pop, hexes, p) => { Object.assign(g, { n: { pop, bx: Array.from({ length: hexes }, (_, i) => over(i, i)) }, old: { bx: [] }, me: 'seller', now: T0 + DAY, PP_AT: 1, T: {}, NPC_SET: new Set(), ppHex: () => p, ppRampAdd() {} }); vm.runInContext(line('const ppKeyOf=').replace('const', 'var') + '\n{' + hook + '}', g); const n = J(g.n); return { lost: pop - n.pop, sent: n.bx.reduce((s, e) => s + (e.pp || 0), 0) }; };
  const a = run(100, 10, 0.5); assert.ok(Math.abs(a.lost - 5) < 1e-6 && Math.abs(a.sent - 5) < 1e-3, JSON.stringify(a));
  const b = run(10, 10, 1); assert.ok(b.lost <= 2 + 1e-6 && Math.abs(b.sent - b.lost) < 2e-3, 'what stays is not sent: ' + JSON.stringify(b));
});
