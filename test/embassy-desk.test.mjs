// Many missions kept in hand (24 December 2026): materials to all of them in the player's order, the builders hurried with
// mandate, the page's view, and what a host's foreign missions bring it, with the Census ranking of diplomatic capitals.
// The game's own code, evaluated piece by piece. Run with: node --test test/embassy-desk.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const source = gameSource(), HOUR = 36e5, NOW = Date.UTC(2026, 11, 24, 9);
const cut = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from}`); return source.slice(a, b); };
const line = s => { const a = source.indexOf(s); assert.ok(a > 0, `the game still has ${s}`); return source.slice(a, source.indexOf('\n', a) + 1); };
const plain = v => v === undefined ? v : JSON.parse(JSON.stringify(v)), deq = (a, b, m) => assert.deepEqual(plain(a), plain(b), m);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), stock = v => ({ food: v, timber: v, iron: v, oil: v, goods: v });

function load(over = {}) {
  const ctx = { DAY: 864e5, clamp, console, RES: ['food', 'timber', 'iron', 'oil', 'goods'], num0: v => Number(v) || 0, rsFxN: () => new Proxy({}, { get: () => 0 }),
    S: { mode: 'world', nation: null, world: {} }, REGION: 'Greywater', myId: () => 'me', atWar: () => null, warWith: () => ({}), findNation: id => ({ id, n: { name: id }, npc: id.startsWith('npc-') }), allNations: () => [],
    gwOf: (n, id) => ((n && n.gw) || {})[id] || 0, localStorage: { getItem: () => null, setItem() {} }, areaOf: () => 1000, devOf: () => 0, fmtVal: () => '', potentiaLevel: () => 0, ...over };
  vm.createContext(ctx);
  vm.runInContext([line('function hash('), cut('/* ── em: the rules ── */', '/* ── em: the page ── */'), "const EMU={at:'',f:''};", cut('/* the page’s view'.replace('’', "'"), '/* a row for each material the stage asks for'),
    line('function cenHas(k,x)'), line('function cenRankOf('), line('function statVal('), line('function statFmt(')].join('\n') + '\nthis.EM_HOST=EM_HOST;this.EMU=EMU;this.EM_SPEED=EM_SPEED;', ctx);
  return ctx;
}
const G = load();
/* a, b, c opened in that order: an outpost at its first stage, one with its builders busy, a Foreign Office in the making */
const nation = () => ({ name: 'Selenia', seed: 's', ems: { a: { l: 0, s: 0, o: 1 }, b: { l: 0, s: 1, o: 2, u: NOW + HOUR, us: NOW - HOUR }, c: { l: 1, s: 1, o: 3, g: { goods: 5 } }, d: { l: 1, s: 0, o: 4 }, e: { l: 3, s: 0, o: 5 } } });

test('how each mission stands: waiting, builders busy, next level not begun, finished, shut', () => {
  const n = nation(); deq(['a', 'b', 'c', 'd', 'e'].map(id => G.emKind(n, id)), ['wait', 'work', 'wait', 'idle', 'done']);
  assert.equal(load({ warWith: () => ({ war: true }) }).emKind(n, 'a'), 'shut');
  assert.equal(load({ findNation: () => null }).emKind(n, 'e'), 'shut', 'its host gone');
});

test('sending to all: the first in the order gets all it can use, then the next; a level not begun is the player’s to begin', () => {
  const n = nation(), P = G.emPlan(n, stock(30));
  deq(P.map(p => [p.id, p.k, p.on]), [['a', 'wait', true], ['b', 'work', false], ['c', 'wait', true], ['d', 'idle', false]]);
  deq(P[0].g, { food: 15, goods: 20 }); assert.ok(P[0].full);
  /* c, the third mission: stage 2 of the Foreign Office at 1.21 times the price, 5 goods given; 10 goods are left in stock */
  deq(P[2].need, { timber: 42, goods: 80 }); deq(P[2].g, { timber: 30, goods: 10 }); deq(P[2].short, { timber: 12, goods: 70 }); assert.ok(!P[2].full);
  /* c first */
  const q = G.emPlan({ ...n, emq: { o: ['c'], s: {} } }, stock(30)); deq(q.map(p => p.id), ['c', 'a', 'b', 'd']); deq(q[0].g, { timber: 30, goods: 30 }); deq(q[1].g, { food: 15 }, 'and a gets what is left');
  /* left out, and begun on the player's word */
  const r = G.emPlan({ ...n, emq: { o: [], s: { a: 0, d: 1 } } }, stock(1000)); deq(r.filter(p => p.on).map(p => p.id), ['c', 'd']); deq(r[0].g, {});
  deq(G.emPlan(n, stock(0)).map(p => p.g), [{}, {}, {}, {}], 'an empty stock gives nothing'); deq(stock(30), stock(30));
});

test('nothing is sent that the stock has not got, to the last tenth', () => {
  for (const have of [0, 0.05, 0.1, 7.77, 19.99, 63.3, 200]) {
    const st = stock(have), sum = {}; for (const p of G.emPlan({ ...nation(), emq: { o: [], s: { d: 1 } } }, st)) for (const r in p.g) { sum[r] = (sum[r] || 0) + p.g[r]; assert.ok(p.g[r] >= 0.1 && p.g[r] <= p.need[r] + 1e-9); }
    for (const r in sum) assert.ok(sum[r] <= have + 1e-6, `${have} ${r}: ${sum[r]}`); deq(st, stock(have), 'the stock passed in is not touched');
  }
});

test('the last of a stage’s materials sets its builders to work', () => {
  const n = nation(); assert.equal(G.emPut(n, 'a', { food: 15, goods: 19 }, NOW), false); assert.ok(!n.ems.a.u);
  assert.equal(G.emPut(n, 'a', { goods: 1 }, NOW), true); deq([n.ems.a.u, n.ems.a.us], [NOW + 2 * HOUR, NOW]);
});

test('the order: moved up, down and to the top past the missions listed, new missions at the end', () => {
  const n = nation(), L = ['a', 'b', 'c', 'd'];
  deq(G.emOrder(n), ['a', 'b', 'c', 'd', 'e']); deq(G.emMove(n, 'c', 'top', L), ['c', 'a', 'b', 'd', 'e']); deq(G.emMove(n, 'c', 'up', L), ['a', 'c', 'b', 'd', 'e']); deq(G.emMove(n, 'a', 'down', L), ['b', 'a', 'c', 'd', 'e']);
  deq(G.emMove(n, 'a', 'up', L), ['a', 'b', 'c', 'd', 'e'], 'the first goes no higher'); deq(G.emMove(n, 'd', 'down', L), ['a', 'b', 'c', 'd', 'e'], 'nor the last lower');
  const q = { ...n, emq: { o: ['e', 'x', 'c', 'c'], s: {} } }; deq(G.emOrder(q), ['e', 'c', 'a', 'b', 'd'], 'a closed mission is passed over');
  deq(G.emMove(q, 'a', 'up', ['c', 'a', 'b', 'd']), ['e', 'a', 'c', 'b', 'd'], 'a finished one keeps its place');
  deq(G.emSorted(n, 'old'), ['a', 'b', 'c', 'd', 'e']); deq(G.emSorted(n, 'high'), ['e', 'c', 'd', 'b', 'a']); deq(G.emSorted(n, 'near'), ['b', 'a', 'c', 'd', 'e']);
});

test('the order survives loading, cleaned, and nobody else reads it', () => {
  const n = {}; G.emNorm(n, { ems: { a: { l: 1, s: 0, o: 1, u: 9, h: 1, v: 7 }, b: { l: 1, s: 0, o: 2, h: 1 } }, emq: { o: ['a', 'a', 3, ''], s: { a: 1, b: 0, c: 'x' }, junk: 1 } });
  deq(n.emq, { o: ['a'], s: { a: 1, b: 0 } }); deq(n.ems, { a: { l: 1, s: 0, o: 1, u: 9, v: 7, h: 1 }, b: { l: 1, s: 0, o: 2 } });
  const m = {}; G.emNorm(m, { emq: { o: [], s: {} } }); deq(m, {});
  assert.match(readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), /OWN_KEYS\.emq = 1;/);
});

test('mandate halves what is left of a stage, once; the next stage may be hurried again', () => {
  const m = { l: 0, s: 1, o: 1, u: NOW + 4 * HOUR, us: NOW };
  assert.ok(G.emHurried(m, NOW + HOUR)); assert.equal(m.u, NOW + 2.5 * HOUR); assert.equal(m.h, 1); assert.ok(!G.emHurried(m, NOW + HOUR), 'once'); assert.equal(m.u, NOW + 2.5 * HOUR);
  assert.equal(G.emAdvance(m, NOW + 2.5 * HOUR - 1), null); assert.ok(G.emAdvance(m, NOW + 2.5 * HOUR)); assert.equal(m.h, undefined);
  assert.ok(!G.emHurried({ l: 0, s: 0 }, NOW)); assert.ok(!G.emHurried({ u: NOW }, NOW), 'nothing left to hurry');
  assert.equal(G.EM_SPEED, 2); assert.match(source, /mdSpend\(n,'emSpeed',now\)/);
});

/* a region: me hosting p1 (an Embassy) and p2 (an outpost); p1 hosting me; p3's mission here still being set up */
const region = (over = {}, more = []) => { const me = { id: 'me', me: true, n: { name: 'Me', ems: { p1: { l: 2, o: 1 } } } }, X = [me, { id: 'p1', n: { name: 'P1', ems: { me: { l: 3, o: 1 } } } }, { id: 'p2', n: { name: 'P2', ems: { me: { l: 1, o: 1 }, p2: { l: 3, o: 1 }, gone: { l: 3, o: 1 } } } }, { id: 'p3', n: { name: 'P3', ems: { me: { l: 0, s: 2, o: 1 } } } }, { id: 'npc-x', npc: true, n: { name: 'X' } }, ...more]; return load({ allNations: () => X, S: { mode: 'world', nation: me.n, world: {} }, ...over }); };

test('a host’s goods: by level, only for open missions, and no more than the cap', () => {
  const H = region(); deq(H.emHostOf('me'), { c: 2, l: 4, g: 1.3, by: { p1: 3, p2: 1 } }); deq(H.emHostOf('p1'), { c: 1, l: 2, g: 0.6, by: { me: 2 } }); assert.equal(H.emHostOf('p2').c, 0, 'its own record of itself is no mission'); assert.equal(H.emHostOf('nobody').g, 0);
  const crowd = Array.from({ length: 20 }, (_, i) => ({ id: 'q' + i, n: { name: 'Q', ems: { me: { l: 3, o: 1 } } } })), C = region({}, crowd).emHostOf('me'); assert.equal(C.c, 22); assert.equal(C.g, H.EM_HOST.cap);
  assert.equal(region({ atWar: (a, b) => a === 'p1' && b === 'me' ? { war: true } : null }).emHostOf('me').c, 1, 'a war shuts it');
  const E = region(); E.allNations()[0].n.emx = { p1: 5 }; assert.equal(E.emHostOf('me').c, 1, 'so does being expelled');
  const M = load({ allNations: () => [{ id: 'z', n: { ems: Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['h' + i, { l: 3, o: i + 1 }])) } }, ...Array.from({ length: 40 }, (_, i) => ({ id: 'h' + i, n: {} }))] }); assert.equal([...M.emHosts().keys()].length, 15, 'a record with more than fifteen counts for fifteen');
});

test('the Census ranks the hosts: most missions first, then the higher levels; a nation with none has no place', () => {
  const H = region({}, [{ id: 'p4', n: { name: 'P4', ems: { p3: { l: 3, o: 1 } } } }]), all = H.allNations(), rk = id => H.cenRankOf('host', all.find(x => x.id === id), all, NOW);
  deq(['me', 'p3', 'p1', 'p2', 'npc-x'].map(rk), [1, 2, 3, 0, 0]);
  deq(['me', 'p1', 'p2'].map(id => H.statFmt('host', all.find(x => x.id === id), NOW)), ['2 missions', '1 mission', 'None']);
  assert.match(source, /host:\{n:'Foreign Missions',r:'Diplomatic Capitals',g:1\}/); assert.match(source, /\['The state',\['area','army','dev','host','mil','corrupt'\]\]/);
  assert.match(cut('function censusView(now){', '\n}\n'), /across \$\{scales\} scales/, 'the page counts its scales itself');
});

test('the page: compact from the fourth mission until the player chooses, finished Embassies folded, filters and orders', () => {
  const n = nation(), D = G.emDesk(n, G.emIds(n)); assert.ok(D.small); deq(D.list, ['a', 'b', 'c', 'd', 'e']); assert.ok(D.list.every(id => D.fold(id) && !D.open(id)));
  const three = { ...n, ems: { a: n.ems.a, c: n.ems.c, e: n.ems.e } }, T = G.emDesk(three, G.emIds(three)); assert.ok(!T.small); deq(T.list.map(id => [T.fold(id), T.open(id)]), [[false, true], [false, true], [true, false]]);
  const one = { ...n, ems: { e: n.ems.e } }; assert.ok(G.emDesk(one, ['e']).open('e'), 'a single mission is always a card');
  const full = load({ localStorage: { getItem: () => '{"v":"full","s":"high"}', setItem() {} } }), F = full.emDesk(n, full.emIds(n)); assert.ok(!F.small); deq(F.list, ['e', 'c', 'd', 'b', 'a']);
  G.EMU.f = 'wait'; G.EMU.at = 'c'; const W = G.emDesk(n, G.emIds(n)); deq(W.list, ['a', 'c']); assert.ok(W.open('c') && !W.open('a'));
  G.EMU.f = 'shut'; assert.equal(G.emDesk(n, G.emIds(n)).f, '', 'a filter with nothing left in it shows all'); G.EMU.f = ''; G.EMU.at = '';
  for (const bad of ['', 'x', '3', '{"v":1,"s":"zz"}']) { const B = load({ localStorage: { getItem: () => bad, setItem() {} } }); deq(B.emView(), { v: '', s: 'old' }); }
});
