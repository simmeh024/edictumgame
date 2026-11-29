// The game froze for minutes after a few clicks (29 Nov 2026). Assembly round three put the rulebook and the region's day
// into every city's mood, and each asked for the whole Assembly again (asmState copies every member). Outside a page's
// pass, in an idle moment, the Flock teaser weighs each of a nation's cities by its people (fkCityW → cpPop → cpState),
// and cpState drew every city of the region again for each one: its 40 ms reuse ran from before the drawing, which took
// longer than that, and its check wanted the very same drawing back. Now the moods share one Assembly state a minute,
// cpState keeps its shares while the territory, the minute and the records are unchanged, and the Flock's idle work runs
// in one pass. The game's own code runs here, cut from the file.
//   node --test test/idle-freeze.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return src.slice(a, b + to.length); };
const MOOD = cut(html, 'let asmMoodMemo={c:null,n:null,w:null,m:-1,st:null,mem:new Map()};', 'function asmBoonMood(id,now){const b=asmBoons(id,now);return b?b.m:0;}');
const DAY = (html.match(/\nfunction asmDayMood\(id,now\)\{[^\n]*/) || [''])[0];
const CP = cut(html, 'let cpM={T:null,v:null,b:-1,t:-1e9,docs:[],by:new Map(),nat:new Map()};', 'cpM={T,v:CS,b,t:performance.now(),docs,by,nat};return cpM;\n}');
const PASS = cut(html, 'const PASS={d:0,m:null,n:null,w:null,h:null};', 'function passForget(){if(PASS.m)PASS.m.clear();}');
const IDLE = (html.match(/\nfunction fkIdle\(f\)\{[^\n]*/) || [''])[0];

function assembly() {
  const recs = Array.from({ length: 76 }, (_, i) => ({ id: 'p' + i, n: { civicAt: 1 } }));
  const ctx = vm.createContext({ S: { civic: { reg: 'r1', c: 7, L: new Map() }, nation: {}, world: {} }, REG: { id: 'r1' }, Map, Date, Math, built: 0, asked: 0, today: false,
    asmMemberAt: n => (ctx.asked++, n.civicAt > 0), asmBookAt: () => [{ cat: 'natcon', g: false }], asmBoonSum: () => ({ m: 1, t: 0, r: 0, parts: [] }), asmDayToday: () => ctx.today });
  ctx.asmState = now => { ctx.built++; return { c: 7, L: new Map(), now, recs: recs.map(r => ({ id: r.id, n: { ...r.n } })) }; };
  vm.runInContext(MOOD + '\nconst ASM_DAY_MOOD=2;' + DAY, ctx);
  return ctx;
}

test('every city\'s rulebook and region\'s-day mood share one Assembly state while the records and the minute stay', () => {
  const c = assembly(), now = Date.UTC(2026, 10, 29, 14, 30, 5);
  c.today = true;
  let m = 0, d = 0;
  for (let i = 0; i < 1500; i++) { m += c.asmBoonMood('p' + (i % 76), now + i); d += c.asmDayMood('p' + (i % 76), now + i); }
  assert.equal(c.built, 1, 'built once for 1,500 cities, not 3,000 times');
  assert.equal(c.asked, 76, 'membership worked out once for each nation, not for each of its cities');
  assert.equal(m, 1500); assert.equal(d, 3000);
  assert.equal(c.asmBoonMood('stranger', now), 0); assert.equal(c.asmDayMood('stranger', now), 0);
  c.S.civic = { ...c.S.civic }; c.asmBoonMood('p1', now); assert.equal(c.built, 2, 'a new civic record: built again');
  c.S.nation = {}; c.asmDayMood('p1', now); assert.equal(c.built, 3, 'a new own record: built again');
  c.S.world = {}; c.asmBoonMood('p1', now); assert.equal(c.built, 4, 'new neighbours: built again');
  c.asmBoonMood('p1', now + 60000); assert.equal(c.built, 5, 'the next minute: built again');
  c.today = false; assert.equal(c.asmDayMood('p1', now + 60000), 0, 'not the region\'s day: no mood');
  c.S.civic = null; assert.equal(c.asmBoonMood('p1', now + 60000), 0, 'no Assembly: no perks');
});

function places() {
  let clock = 0;
  const cities = Array.from({ length: 40 }, (_, i) => ({ fid: i < 20 ? 'me' : 'np', c: 100 + i, active: true, hi: i < 20 ? 0 : 1, cap: i === 0 || i === 20, dist: [i], done: [] }));
  const T = { list: [{ id: 'me', n: { name: 'Mine' } }, { id: 'np', n: { name: 'Other' } }] };
  const ctx = vm.createContext({ S: { nation: {}, world: {} }, Map, Date, Math, drawn: 0, T,
    performance: { now: () => (clock += 250) }, territory: () => T, cpUrban: () => 50, cpIn: ct => ({ ct }), cpW: o => 1 + (o.ct.cap ? 1 : 0) });
  ctx.cityState = TT => { ctx.drawn++; clock += 5000; return { all: cities, T: TT }; };
  vm.runInContext(CP, ctx);
  return ctx;
}

test('the cities\' shares are kept while the territory, minute and records stay, however slow the drawing (no pass)', () => {
  const c = places();
  const first = c.cpState(c.T);
  for (let i = 0; i < 40; i++) assert.equal(c.cpState(c.T), first, 'the same shares');
  assert.equal(c.drawn, 1, 'the region drawn once for 40 asks');
  assert.ok(Math.abs([...first.by.values()].filter(e => e.hi === 0).reduce((s, e) => s + e.sh, 0) - 0.5) < 1e-9, 'urban share split among the cities');
  c.T.list[0].n = { name: 'Mine, saved' }; c.cpState(c.T); assert.equal(c.drawn, 2, 'a saved record: drawn again');
  c.cpState(c.T); assert.equal(c.drawn, 2);
  c.T = { list: c.T.list.slice() }; c.cpState(c.T); assert.equal(c.drawn, 3, 'another territory: drawn again');
  c.Date = { now: () => Date.now() + 120000 }; c.cpState(c.T); assert.equal(c.drawn, 4, 'a later minute: drawn again');
  c.cpState(c.T); assert.equal(c.drawn, 4);
});

test('the Flock\'s idle work runs inside one pass, and the pass ends with it', () => {
  const queued = [];
  const ctx = vm.createContext({ S: { nation: {}, world: {} }, HIDN: { w: {} }, Map, setTimeout });
  ctx.requestIdleCallback = (f, o) => queued.push([f, o]); ctx.window = ctx;
  vm.runInContext(PASS + '\n' + IDLE, ctx);
  let inside = null, same = null;
  ctx.fkIdle(() => { inside = vm.runInContext('!!PASS.m', ctx); const a = ctx.passGet('q', 'k', () => ({})); same = a === ctx.passGet('q', 'k', () => ({})); });
  assert.equal(queued.length, 1); assert.equal(queued[0][1].timeout, 3000);
  queued[0][0]();
  assert.equal(inside, true); assert.equal(same, true); assert.equal(vm.runInContext('PASS.m', ctx), null); assert.equal(vm.runInContext('PASS.d', ctx), 0);
});

test('the city moods ask through the shared state, and cpState draws the region only after its reuse checks', () => {
  assert.match(html, /function asmBoons\(id,now\)\{\n  try\{\n    now=now\|\|Date\.now\(\);if\(!id\|\|!S\.civic\|\|S\.civic\.reg!==REG\.id\)return null;\n    const st=asmMoodState\(now\)/);
  assert.match(DAY, /asmMoodMember\(id,now\)/); assert.doesNotMatch(DAY, /asmState\(|asmMemberAt\(/);
  const body = CP.slice(CP.indexOf('function cpState(T){'));
  assert.ok(body.indexOf('cityState(T)') > body.indexOf('docs.every('), 'cityState after the reuse checks');
});
