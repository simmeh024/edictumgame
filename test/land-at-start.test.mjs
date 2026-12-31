// Land credits while the region loads (19 Dec 2026; game/parts/js/1225-start-up-truth.js). The owner: the Map badge,
// for a brief second, always showed more land credits than the player had to spend. The region's nations came before
// its falls (the sieges), and meanwhile every nation whose capital fell stood on the map with its claims, cancelling the
// player's own: Eternia's badge went +17, +105, +18. Until both are in, the player's own count is the one last known for
// sure (kept in this browser), moved on by what was earned and claimed since, and never more than the map reads; the
// region's falls are kept in this browser too (wrKept), and the sieges listener starts before the nations'.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const part = src.slice(src.indexOf('/* ───────── land credits while the region loads'), src.indexOf('})(landCredits);', src.indexOf('/* ───────── land credits while the region loads')) + 16);
assert.ok(part.startsWith('/*') && part.endsWith('})(landCredits);'), 'the land credits while the region loads, in one piece');

function store(init = {}) {
  const m = new Map(Object.entries(init)), sets = [];
  return { sets, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { sets.push(k); m.set(k, String(v)); }, raw: m };
}
/* the part over a stand-in for the game: raw is what landCredits read before it (territory), earned what landEarned reads */
function kit({ kept = null, uid = 'me1', heard = 0, ready = false, mode = 'world', raw = 105, earned = 500, claims = 300 } = {}) {
  const ls = store(kept ? { 'edictum.lcKeep': JSON.stringify(kept) } : {});
  const cls = new Set();
  const nation = { claims: Array.from({ length: claims }, (_, c) => ({ c, t: c })), loc: 'here' };
  const ctx = vm.createContext({
    S: { mode, nation, uid }, OBS: null, PV: null, worldHeardAt: heard, WR: { ready }, LS_SUF: '', localStorage: ls,
    myId: () => ctx.S.uid, cellOf: l => (l ? 7 : -1), lcPaused: n => !!n.lcp, landEarned: () => ctx.earned, earned,
    landCredits: n => (n === ctx.S.nation ? ctx.raw : 3), raw,
    document: { documentElement: { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } } },
    Date, Math, JSON, Number, Array,
  });
  vm.runInContext(part.replace(/^const /gm, 'var '), ctx);
  return { ctx, ls, cls, n: nation, lc: () => ctx.landCredits(ctx.S.nation), kept: () => JSON.parse(ls.getItem('edictum.lcKeep')) };
}

test('the map sure (its nations and falls in): the count as it reads, kept for the next visit', () => {
  const k = kit({ heard: 1, ready: true, raw: 18 });
  assert.equal(k.lc(), 18);
  assert.deepEqual(k.kept(), { u: 'me1', v: 18, e: 500, c: 300 });
  assert.equal(k.cls.has('ed-lcguess'), false, 'nothing dimmed');
  k.lc(); k.lc(); assert.equal(k.ls.sets.length, 1, 'written again only when something changed');
  k.ctx.raw = 17; k.n.claims.push({ c: 999, t: 1 }); k.lc();
  assert.deepEqual(k.kept(), { u: 'me1', v: 17, e: 500, c: 301 });
});

test('Eternia, 19 Dec: the nations in, the falls not yet: the kept count, not the 105 the map reads, dimmed', () => {
  const k = kit({ kept: { u: 'me1', v: 18, e: 500, c: 300 }, heard: 1, ready: false, raw: 105 });
  assert.equal(k.lc(), 18);
  assert.equal(k.cls.has('ed-lcguess'), true);
  assert.equal(k.ls.sets.length, 0, 'a guess is never kept');
  k.ctx.WR.ready = true; assert.equal(k.lc(), 105, 'once the falls are in, the map is believed');
  assert.equal(k.cls.has('ed-lcguess'), false);
});

test('the kept count moves on by the credits earned and the claims made since, and never above what the map reads', () => {
  const k = kit({ kept: { u: 'me1', v: 18, e: 500, c: 300 }, heard: 1, earned: 506, claims: 302 });
  assert.equal(k.lc(), 22, '18 + 6 earned - 2 claimed');
  k.ctx.raw = 20; assert.equal(k.lc(), 20, 'the falls still to come only ever take credits away');
  k.ctx.earned = 400; assert.equal(k.lc(), 0, 'never below none');
});

test('before the region is in (first paint): the kept count, or the map\'s own without anyone else\'s land', () => {
  const a = kit({ kept: { u: 'me1', v: 18, e: 500, c: 300 }, heard: 0, raw: 17 });
  assert.equal(a.lc(), 18, 'the kept count, which knew the other nations');
  assert.equal(a.cls.has('ed-lcguess'), true);
  const b = kit({ heard: 0, raw: 17 });
  assert.equal(b.lc(), 17, 'nothing kept (a first visit): as before');
  b.ctx.worldHeardAt = 1; b.ctx.raw = 105;
  assert.equal(b.lc(), 17, 'then the region comes without its falls: the count from before it, not 105');
  const c = kit({ heard: 1, raw: 105 });
  assert.equal(c.lc(), 0, 'nothing kept and nothing from before: no count rather than a wrong one');
});

test('another account\'s kept count is not this one\'s', () => {
  const k = kit({ kept: { u: 'someone-else', v: 3, e: 10, c: 2 }, heard: 1, raw: 105 });
  assert.equal(k.lc(), 0);
  k.ctx.WR.ready = true; assert.equal(k.lc(), 105); assert.equal(k.kept().u, 'me1');
});

test('only the player\'s own nation, on the map, online: the rest reads as before', () => {
  const k = kit({ kept: { u: 'me1', v: 18, e: 500, c: 300 }, heard: 1 });
  assert.equal(k.ctx.landCredits({ claims: [], loc: 'x' }), 3, 'another nation');
  for (const [key, v] of [['lcp', 5], ['loc', null], ['npc', true]]) {
    const was = k.n[key]; k.n[key] = v; assert.equal(k.lc(), 105, key); k.n[key] = was;
  }
  for (const mode of ['local', 'readonly']) { const m = kit({ mode, heard: 0, raw: 9 }); assert.equal(m.lc(), 9, mode); assert.equal(m.ls.sets.length, 0, mode + ': nothing kept'); }
  const o = kit({ heard: 0, raw: 9 }); o.ctx.OBS = {}; assert.equal(o.lc(), 9, 'an observer'); assert.equal(o.ls.sets.length, 0);
});

test('a kept count that cannot be read is no count', () => {
  const k = kit({ heard: 1 }); k.ls.raw.set('edictum.lcKeep', '{"u":"me1","v":"lots"}');
  assert.equal(k.lc(), 0);
});

test('the guess is dimmed with the other land figures (html.ed-lcguess)', () => {
  const css = readFileSync(new URL('../game/parts/css/0160-start-up-truth.css', import.meta.url), 'utf8');
  assert.match(css, /html\.ed-lcguess :is\([^)]*\.badge\.land[^)]*\)\{opacity:\.42\}/);
});

/* the region's falls kept in this browser (0970: wrKept, wrKeep) */
function falls() {
  const a = src.indexOf('function wrNorm('), b = src.indexOf('\n}\n', a) + 3;
  const c = src.indexOf("const WR_FALLS_LS='edictum.falls.';"), d = src.indexOf('function wrConnect(', c);
  assert.ok(a > 0 && b > a && c > 0 && d > c, 'wrNorm, then WR_FALLS_LS … wrKeep before wrConnect');
  const ls = store();
  const ctx = vm.createContext({ LS_SUF: '', localStorage: ls, monNorm: m => (m ? { pre: 'kept' } : null), JSON, Array, String, Number, Map });
  const still = src.match(/^function wrStill\(.*$/m); assert.ok(still, 'wrStill, which wrNorm asks');
  vm.runInContext((still[0] + '\n' + src.slice(a, b) + src.slice(c, d)).replace(/^const /gm, 'var '), ctx);
  return { ctx, ls };
}
const siege = (id, st, ft, more = {}) => ({ a: 'att', d: 'def-' + id, c: 40, t: ft - 864e5, st, ft, an: 'Lévice', dn: 'Queladania', df: 11, foes: ['x'], m: { pre: 'Republic' }, ...more });

test('the falls read from the server are kept for their region, without monuments or sieges still on', () => {
  const { ctx, ls } = falls();
  const m = new Map([['s1', siege('s1', 'fell', 2e12)], ['s2', siege('s2', 'on', 0)], ['s3', siege('s3', 'fell', 1e12, { ni: 'c2', nn: 'Aquila', ci: 'c1', cb: ['farm'] })]]);
  for (const [id, d] of m) m.set(id, ctx.wrNorm(id, d));
  ctx.wrKeep('meridian', m);
  const L = JSON.parse(ls.getItem('edictum.falls.meridian'));
  assert.deepEqual(L.map(x => x.id), ['s3', 's1'], 'falls only, oldest first');
  assert.ok(L.every(x => !('m' in x)), 'no monuments');
  const back = ctx.wrKept('meridian');
  assert.deepEqual([...back.keys()].sort(), ['s1', 's3']);
  const s3 = back.get('s3');
  assert.equal(s3.ni, 'c2'); assert.equal(s3.nn, 'Aquila'); assert.deepEqual([...s3.cb], ['farm']); assert.equal(s3.df, 11); assert.deepEqual([...s3.foes], ['x']);
  assert.equal(s3.m, null, 'its monument comes from the record, or the listener');
  ctx.wrKeep('meridian', m); assert.equal(ls.sets.length, 1, 'written again only when the falls changed');
  assert.equal(ctx.wrKept('greywater').size, 0, 'another region has its own');
});

test('a kept list that cannot be read, or holds no falls, keeps nothing', () => {
  const { ctx, ls } = falls();
  for (const v of ['not json', '{"a":1}', JSON.stringify([{ id: 's', st: 'on', a: 'a', d: 'd', c: 1, ft: 5 }, { id: 's2', st: 'fell', a: 'a', d: 'd', c: 1.5, ft: 5 }, { st: 'fell', a: 'a', d: 'd', c: 1, ft: 5 }, null])]) {
    ls.raw.set('edictum.falls.meridian', v); assert.equal(ctx.wrKept('meridian').size, 0, v);
  }
});

test('the sieges listener: the kept falls first, kept again from each answer of the server', () => {
  const a = src.indexOf('function wrConnect('), b = src.indexOf('\n}\n', a) + 3;
  let next = null; const kept = [];
  const S = { db: { collection: () => ({ where: () => ({ as: () => ({ onSnapshot: f => { next = f; return () => {}; } }) }) }) }, mode: 'world', view: 'nation' };
  const WR = { docs: new Map([['old', {}]]), rev: 0, reg: '', unsub: null, ready: false };
  const ctx = vm.createContext({ S, WR, OBS: null, REG: { id: 'meridian' }, hmQuiet: () => false, wrKept: reg => new Map([['k1', { id: 'k1', st: 'fell', reg }]]),
    wrKeep: (reg, m) => kept.push([reg, [...m.keys()]]), wrNorm: (id, d) => ({ id, ...d }), wrWorldSync() {}, wrMoveSync() {}, alTyping: () => false, quietRender() {}, console, Date, Map });
  vm.runInContext(src.slice(a, b), ctx);
  ctx.wrConnect();
  assert.deepEqual([...WR.docs.keys()], ['k1'], 'the region\'s kept falls stand for it until the listener answers');
  assert.equal(WR.ready, false, 'and are not taken for its answer (settling, claiming and saves still wait: wrHeard)');
  /* as the page's own adapter hands a list out (src/shim.js qsOf): fromCache on the list itself, no metadata */
  const qs = (fromCache, ids) => ({ fromCache, docs: ids.map(id => ({ id, data: () => ({ st: 'fell' }) })) });
  next(qs(true, ['c1'])); assert.deepEqual([...WR.docs.keys()], ['c1']); assert.equal(kept.length, 0, 'this browser\'s own copy is not kept again');
  next(qs(false, ['c1', 'c2'])); assert.deepEqual(kept, [['meridian', ['c1', 'c2']]]);
  WR.docs = new Map([['live', {}]]); WR.unsub = null; ctx.wrConnect();
  assert.deepEqual([...WR.docs.keys()], ['live'], 'connecting again in the same region keeps what it has');
});

/* 31 December 2026: wrConnect asked a list for metadata.fromCache, which the page's adapter never gave, so the copy this
   browser kept passed for the server's answer and nothing ever waited for the sieges. Here with the adapter itself, over a
   database that speaks as the SDK does (measured: Firebase 12.19 with its copy on, after a reload): the stored list
   first; then the server's, which it leaves out when nothing in it changed unless it was asked for that (metadata) */
function sieges() {
  const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
  const q0 = shim.indexOf('  function queryApi(q, t, nm) {'), q1 = shim.indexOf('\n  }\n', q0) + 5; assert.ok(q0 > 0 && q1 > q0, 'the adapter');
  const T = { now: 1e12 }, kept = [], drawn = { n: 0 }; let on = null, was = null, stops = 0;
  const q = { where: () => q, onSnapshot(...a) { const all = typeof a[0] === 'object' && a[0].includeMetadataChanges === true, f = all ? a[1] : a[0], e = all ? a[2] : a[1]; on = { all, f, e }; was = null; return () => { stops++; }; } };
  /* the database has a list for the page: told, or left out as the SDK leaves it out */
  const say = (fromCache, L) => {
    const key = JSON.stringify(L), n = was && was.key === key ? 0 : L.length, first = !was; if (!first && !n && !(on.all && was.fromCache !== fromCache)) return false;
    was = { key, fromCache };
    on.f({ size: L.length, empty: !L.length, docs: L.map(([id, st]) => ({ id, data: () => ({ st, ft: 1 }) })), metadata: { fromCache, hasPendingWrites: false }, docChanges: () => Array(n).fill({}) }); return true;
  };
  const c = src.indexOf('function wrConnect('), d = src.indexOf('\n}\n', c) + 3, w = src.indexOf('const WR_SETTLE='), x = src.indexOf('\n', src.indexOf('function wrHeard(', w));
  const ctx = vm.createContext({ console, Map, Object, Array, String, Date: { now: () => T.now }, WeakMap,
    lstOpen: (nm, t, attach) => attach(() => {}, () => {}), snapOf: s => s, mapError: e => e, isObj: v => !!v && typeof v === 'object' && !Array.isArray(v), CURSOR: new WeakMap(),
    S: { mode: 'world', view: 'nation' }, WR: { docs: new Map(), rev: 0, reg: '', unsub: null, ready: false }, OBS: null, REG: { id: 'meridian' }, worldHeardAt: 1, hmQuiet: () => false,
    wrKept: () => new Map(), wrKeep: (reg, m) => kept.push([...m.keys()].join()), wrNorm: (id, v) => ({ id, ...v }), wrWorldSync() {}, wrMoveSync() {}, alTyping: () => false, quietRender() { drawn.n++; } });
  vm.runInContext(shim.slice(q0, q1) + '\n' + src.slice(c, d) + src.slice(w, x), ctx);
  ctx.S.db = { collection: n => ctx.queryApi(q, n) };
  ctx.wrConnect(); assert.ok(on, 'it listens');
  return { ctx, T, say, kept, drawn, heard: () => ctx.wrHeard(), ids: () => [...ctx.WR.docs.keys()].join() };
}
test('the copy this browser kept is not the server\'s answer: what judges who holds a city waits', () => {
  const W = sieges(); assert.equal(W.heard(), false, 'nothing in yet');
  W.say(true, [['s1', 'fell']]);
  assert.equal(W.ids(), 's1', 'the stored list is shown'); assert.equal(W.heard(), false, 'but not judged by'); assert.deepEqual(W.kept, [], 'nor kept as the server\'s');
  W.say(false, [['s1', 'fell'], ['s2', 'fell']]);
  assert.equal(W.ids(), 's1,s2', 'the fall made elsewhere since'); assert.equal(W.heard(), true); assert.deepEqual(W.kept, ['s1,s2']);
});
test('a stored list the server only confirms counts at once, not after WR_SETTLE, and is drawn again once', () => {
  const W = sieges(); W.say(true, [['s1', 'fell']]); const rev = W.ctx.WR.rev, n = W.drawn.n; assert.equal(W.heard(), false);
  assert.equal(W.say(false, [['s1', 'fell']]), true, 'the page asked to be told');
  assert.equal(W.heard(), true, 'the same second'); assert.deepEqual(W.kept, ['s1']);
  assert.equal(W.ctx.WR.rev, rev, 'the same sieges: nothing on the map is worked out again'); assert.equal(W.drawn.n, n + 1, 'what waited is drawn');
  W.say(true, [['s1', 'fell']]); W.say(false, [['s1', 'fell']]);
  assert.equal(W.heard(), true, 'the connection gone and back changes nothing'); assert.equal(W.drawn.n, n + 1); assert.deepEqual(W.kept, ['s1']);
});
test('a region without a siege: an empty stored list waits too, and offline it is trusted after WR_SETTLE', () => {
  const W = sieges(); W.say(true, []); assert.equal(W.heard(), false); W.say(false, []); assert.equal(W.heard(), true, 'confirmed empty');
  const O = sieges(); O.say(true, [['s1', 'fell']]); O.T.now += 19999; assert.equal(O.heard(), false); O.T.now += 1; assert.equal(O.heard(), true, 'no server for 20 seconds'); assert.deepEqual(O.kept, []);
  const N = sieges(); N.say(false, [['s1', 'fell']]); assert.equal(N.heard(), true, 'a first visit: the server\'s list at once');
});

test('connect starts the sieges listener before the region\'s nations', () => {
  const c = src.indexOf('async function connect(');
  const w = src.indexOf('try{wrConnect();}catch(e){}', c), n = src.indexOf(".as('region.nations')", c);
  assert.ok(w > c && n > w, 'wrConnect() comes before the region.nations listener in connect');
});
