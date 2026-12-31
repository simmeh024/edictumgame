// The menu's missing badges (game/parts/js/2026-12-13-nav-gaps.js, 13 Dec 2026): what waits on the player counts on
// its page in the menu, numbered as in the owner's check: 1 notices of digs, expeditions and land no longer dropped,
// 2 the bell's pinned notices, 3 decisions counted from what waits, 4 no stray Wonder dot, 6-8 Games, 11 Museum,
// 15-16 Research, 29 Diplomacy as its tabs, 31 the emergency vote, 40 the next-wonder vote. The browser half is
// test/nav-badges.mjs (Games, Museum, Cities on a real page).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const SEC = cut('/* ───────── what still waits on the player, on the menu (13 Dec 2026)', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NVG");
const BASE = cut("/* bell kinds a page's own state already counts", 'function nvxSave()');
const LOOP = cut("each(()=>{const s=nvxSeen(),{ev}=notifItems(now)", 'function nvxGet(');

/* every check of the part with nothing waiting; over: what a test changes */
function load(over = {}) {
  const now = Date.now();
  const ctx = {
    S: { nation: null, mode: 'world' }, REG: { id: 'r1' }, NAV_PARENT: { visit: 'region', explore: 'map' }, DAY: 864e5, Date, Math, Object, Set, Array, String,
    myId: () => 'me', calls: 0, pins: [],
    notifItems() { ctx.calls++; return { pin: ctx.pins.slice(), ev: [] }; },
    nvxCompute: () => ({}),
    LD: { docs: new Map() }, ldSt: D => D.s,
    ibCaptives: () => [], agRoster: () => [], agCaught: () => null, ibDecision: () => null, cvKey: () => 'k',
    pgAvailable: () => true, edOf: () => 50, entryOf: () => null, gamesHost: () => ({ id: 'host' }), gmIsHost: (h, id) => h.id === id, gwkWait: () => false, gcerSeen: () => true, g4On: () => false, g4VtClean: v => v || null,
    mwCanCollect: () => false, mwTakings: () => ({ goods: 0 }),
    rsOf: () => null, rsPlaced: () => false, rsLabHeld: () => true, rsBuildState: () => null, rsNeed: (m, g) => { const o = {}; for (const r in m) if ((m[r] || 0) > (g[r] || 0)) o[r] = m[r] - (g[r] || 0); return o; },
    rsNeedNone: o => !Object.keys(o).length, RS_CH: { accel: {} }, rsChStage: () => ({ m: { iron: 10 } }), rsActive: () => false, rsBitsOf: () => new Uint8Array(90), rsBal: () => 0,
    RS: [], RS_N: 0, RS_RULES: { discMax: 0.5 }, rsHas: () => false, rsPrice: () => 1, rsState: () => 'locked',
    alWaitCount: () => ({ vote: 0, clash: 0 }), alMineAll: () => [], alRolesBadge: () => 0, bdWaiting: () => [], ldBadge: () => 0, dpAt: k => `[dp=${k}]`,
    asmMemberAt: () => true, asmState: () => ({}), gwsPlan: () => ({ mode: '', votes: [] }), gwsMine: n => !!(n && n.gws), window: {}
  };
  Object.assign(ctx, over);
  vm.createContext(ctx);
  vm.runInContext(BASE.replace(/^const /gm, 'var ') + SEC.replace(/^const /gm, 'var '), ctx);
  ctx.now = now;
  return ctx;
}
const words = (o, v) => (o[v] ? o[v].w.join(', ') : '');

test('1, 4: the base no longer drops digs, expeditions and land, skips what is dated when asked, and leaves to a count what it counts', () => {
  const G = load();
  assert.deepEqual([...G.NVX_STATE].sort(), ['alli', 'gift', 'msg']);
  for (const k of ['wnd', 'lth', 'dam', 'hal', 'gws']) assert.ok(G.NVX_NOW.has(k), k);
  assert.ok(!G.NVX_NOW.has('gwsv') && !G.NVX_NOW.has('halr'), 'the votes and the rewards are dated');
  assert.match(LOOP, /NVX_NOW\.has\(x\.k\)\|\|dup\.has\(x\.k\+'\|'\+x\.t\)/, 'the loop skips both');
  assert.match(LOOP, /dup=nvxDup\(n,now\)/);
  /* the diggers back are counted by the Museum's own figure; a joint dig's invitation is not */
  const n = { dig: [{ t1: 1000 }, { t1: G.now + 5000 }] };
  const d = G.nvxDup(n, G.now);
  assert.ok(d.has('dig|1000') && !d.has('dig|' + (G.now + 5000)));
});

test('2: the bell’s pinned notices count on their page while pinned', () => {
  const G = load();
  G.pins = [
    { k: 'wac', go: 'council', txt: 'The vote for the Chair of the Council is open until 12:00 UTC. Cast Greywater’s ballot.' },
    { k: 'wac', go: 'council', txt: '3 motions wait for Greywater’s vote at the Council.' },
    { k: 'gold', go: 'map', txt: 'Gold struck near Port! Found a gold town on it. It lasts 2 days.' },
    { k: 'gold', go: 'map', txt: 'Aurum’s deposit has run out and no other is free on your land. It waits, eating nothing, and sets off the moment gold is struck.' },
    { k: 'gold', go: 'cities', txt: 'The gold deposit by Port has run out, and its Gold Mine stands idle.' },
    { k: 'cxtodo', go: 'cities', cx: 'c1', tab: 'build', txt: 'Port has an empty block and idle builders.' },
    { k: 'cxtodo', go: 'cities', cx: 'c1', tab: 'ppl', at: 'mayor', txt: 'Port has no mayor.' },
    { k: 'cxtodo', go: 'cities', cx: 'new', tab: 'new', txt: 'You can found a new city.' },
    { k: 'land', go: 'map', txt: 'You have 4 land credits to spend.' }, { k: 'trade', go: 'trade', txt: 'Ostrava offers you a trade deal.' },
    { k: 'cxev', go: 'cities', c: 2, txt: 'Matters wait.' }, { k: 'ctvote', go: 'certamen', txt: 'Voting is open.' }
  ];
  const o = G.nvxCompute({}, G.now);
  assert.equal(o.council.k, 4, 'the Chair vote and three motions');
  assert.match(words(o, 'council'), /vote for the Chair of the Council, 3 Council motions to vote on/);
  assert.equal(o.map.k, 1, 'gold struck; a town that can only wait is not counted');
  assert.equal(o.map.at[0].sel, '.map-tabs [data-v="map"]');
  assert.equal(o.cities.k, 3, 'the Gold Mine run dry, the empty blocks, the missing mayor; a city to found and matters count elsewhere');
  assert.match(words(o, 'cities'), /Gold Mine whose deposit ran out, empty blocks and idle builders, a city without a mayor/);
  assert.ok(!o.trade && !o.certamen, 'pins a page already counts are left alone');
  assert.equal(G.calls, 1);
});

test('3: agents in your cells and ransom asked count from what waits, and their notices are left to the count', () => {
  const caps = [{ open: true, e: { op: { t: 111 } } }, { open: false, e: { op: { t: 222 } } }, { open: true, e: { op: { t: 333 } } }];
  const G = load({
    ibCaptives: () => caps, agRoster: () => [{ nm: 'Vera' }, { nm: 'Ilse' }, { nm: 'Kai' }],
    agCaught: (n, a) => a.nm === 'Kai' ? null : a.nm === 'Ilse' ? { mil: false, op: { tg: 'x', rs: 5 } } : { mil: false, op: { tg: 'x' } },
    ibDecision: () => ({ d: 'r', t: 444 })
  });
  const o = G.nvxCompute({}, G.now);
  assert.equal(o.intel.k, 3);
  assert.match(words(o, 'intel'), /2 agents in your cells to decide on, a ransom asked for your agent/);
  assert.deepEqual([...o.intel.at.map(a => a.sel)], ['#ib-tab-def', '#ib-roster-h']);
  const d = G.nvxDup({}, G.now);
  assert.ok(d.has('cov|111') && d.has('cov|333') && d.has('cov|444') && !d.has('cov|222'));
});

test('6-8: Games: the ceremony, the training focus and the novelty vote', () => {
  const G = load({ g4On: () => true, gcerSeen: () => false, entryOf: (n, e) => n.games.en.find(q => q.e === e) || null });
  const n = { games: { en: [{ e: 49 }], vt: [] } };
  let o = G.nvxCompute(n, G.now);
  assert.equal(o.games.k, 3);
  assert.match(words(o, 'games'), /medal ceremony to watch, no training focus chosen this week, next week’s novelty event to vote for/);
  assert.deepEqual([...o.games.at.map(a => a.sel)], ['#g-cer-call .h2', '.games-now .gn-t', '#g4-vote .h2']);
  /* watched, focused and voted: nothing */
  const G2 = load({ g4On: () => true, gcerSeen: () => true, entryOf: (n, e) => n.games.en.find(q => q.e === e) || null });
  o = G2.nvxCompute({ games: { en: [{ e: 49 }, { e: 50, f: 'row' }], vt: [{ e: 51, k: 'x' }] } }, G2.now);
  assert.ok(!o.games, JSON.stringify(o.games));
  /* a team staying home has no focus to choose; a week it stayed home has no ceremony */
  const G3 = load({ g4On: () => false, gcerSeen: () => false, entryOf: (n, e) => n.games.en.find(q => q.e === e) || null });
  o = G3.nvxCompute({ games: { en: [{ e: 49, bo: 1 }, { e: 50, bo: 1 }] } }, G3.now);
  assert.ok(!o.games, JSON.stringify(o.games));
  /* a week the server has not settled yet has no ceremony to watch */
  const G5 = load({ g4On: () => false, gwkWait: (e, w) => e === 49 && w === 'r', gcerSeen: () => false, entryOf: (n, e) => n.games.en.find(q => q.e === e) || null });
  assert.ok(!G5.nvxCompute({ games: { en: [{ e: 49 }, { e: 50, f: 'row' }] } }, G5.now).games);
  /* the page not open to the player yet */
  const G4 = load({ pgAvailable: (n, k) => k !== 'games', g4On: () => true });
  assert.ok(!G4.nvxCompute({}, G4.now).games);
});

test('11: the Museum’s takings, when there are any to collect today', () => {
  let G = load({ mwCanCollect: () => true, mwTakings: () => ({ goods: 6 }) });
  let o = G.nvxCompute({}, G.now);
  assert.equal(o.museum.k, 1);
  assert.equal(o.museum.at[0].sel, '.mu-tabs [data-h="entrance"]');
  G = load({ mwCanCollect: () => true, mwTakings: () => ({ goods: 0 }) });
  assert.ok(!G.nvxCompute({}, G.now).museum, 'free admission takes nothing');
  G = load({ mwCanCollect: () => false, mwTakings: () => ({ goods: 6 }) });
  assert.ok(!G.nvxCompute({}, G.now).museum, 'collected today');
});

test('15-16: Research: works waiting for materials, and a technology to be had now', () => {
  const p = { i: 1, st: 5, ch: { accel: { s: 1, g: {} }, done: { d: 1 } }, q: [[0, 0, 1]] };
  let G = load({ rsOf: () => p, rsPlaced: () => true, rsBuildState: () => ({ kind: 'inst', ok: true, u: 0, m: { iron: 5 }, g: { iron: 2 } }) });
  let o = G.nvxCompute({}, G.now);
  assert.equal(o.research.k, 2, 'the next institution and the Grand Challenge under way');
  assert.equal(o.research.at[0].sel, '#rs-tab-lab');
  /* research does not allow the expansion yet, the builders at work, everything delivered: nothing */
  for (const B of [{ kind: 'inst', ok: false, u: 0, m: { iron: 5 }, g: {} }, { kind: 'lab', u: 99, m: { iron: 5 }, g: {} }, { kind: 'lab', u: 0, m: { iron: 5 }, g: { iron: 5 } }]) {
    G = load({ rsOf: () => ({ i: 1 }), rsPlaced: () => true, rsBuildState: () => B });
    assert.ok(!G.nvxCompute({}, G.now).research, JSON.stringify(B));
  }
  G = load({ rsOf: () => p, rsPlaced: () => true, rsLabHeld: () => false, rsBuildState: () => ({ kind: 'lab', u: 0, m: { iron: 5 }, g: {} }) });
  assert.ok(!G.nvxCompute({}, G.now).research, 'a lost laboratory takes nothing');
  /* 16: the first technology studied for hours is in a busy track; the second is bought at once */
  const RS = [{ k: 0, h: 6, cost: 4 }, { k: 0, h: 6, cost: 4 }, { k: 0, h: 0, cost: 4 }];
  const open = new Set([1, 2]);
  G = load({ rsOf: () => ({ i: 1, q: [[0, 0, 1]] }), rsActive: () => true, RS, RS_N: 3, rsBal: () => 10, rsPrice: () => 4, rsState: (n, i) => open.has(i) ? 'open' : 'locked' });
  o = G.nvxCompute({}, G.now);
  assert.equal(o.research.k, 1);
  assert.equal(o.research.at[0].sel, '#rs-tab-overview');
  open.delete(2);
  assert.ok(!G.nvxCompute({}, G.now).research, 'the one left open waits for its track');
  G = load({ rsOf: () => ({ i: 1 }), rsActive: () => true, RS, RS_N: 3, rsBal: () => 3, rsPrice: () => 4, rsState: () => 'open' });
  assert.ok(!G.nvxCompute({}, G.now).research, 'not enough credits');
  /* one far beyond the credits even at the biggest discount is passed over before its price is worked out */
  let priced = 0;
  G = load({ rsOf: () => ({ i: 1 }), rsActive: () => true, RS: [{ k: 0, h: 0, cost: 50 }], RS_N: 1, rsBal: () => 10, rsPrice: () => { priced++; return 50; }, rsState: () => 'open' });
  assert.ok(!G.nvxCompute({}, G.now).research);
  assert.equal(priced, 0);
});

test('29: Diplomacy counts what its own tabs count, each where it waits', () => {
  const docs = new Map([['a', { s: 'offered', b: 'me', t: 10 }], ['b', { s: 'open', bids: [{ by: 'me' }, { by: 'x', t: 20 }] }], ['c', { s: 'open', bids: [{ by: 'x' }, { by: 'me', t: 30 }] }]]);
  const G = load({ alWaitCount: () => ({ vote: 1, clash: 1 }), alMineAll: () => [{ srv: 1 }, { srv: 0 }], alRolesBadge: A => A.srv ? 2 : 9, bdWaiting: () => [{}, {}], ldBadge: () => 2, LD: { docs } });
  const o = G.nvxCompute({}, G.now);
  assert.equal(o.diplomacy.k, 1 + 1 + 2 + 2 + 2);
  assert.match(words(o, 'diplomacy'), /a vote on your alliance’s type, two alliances of one type: choose which to keep, 2 supply requests and mergers for your alliance, 2 border proposals to answer, 2 land deals waiting on you/);
  assert.deepEqual([...new Set(o.diplomacy.at.map(a => a.sel))], ['[dp=alliance]', '[dp=treaties]', '[dp=land]']);
  /* the land deals' own notices (offered to you, outbid) are left to the count */
  const d = G.nvxDup({}, G.now);
  assert.ok(d.has('land|10') && d.has('land|20') && !d.has('land|30'));
});

test('31, 40: the emergency session’s vote and the next-wonder vote', () => {
  const G = load({ asmState: () => ({ E: { et1: Date.now() + 3600e3 }, EV: { rows: [{ me: true, t: 0 }] } }), gwsPlan: () => ({ mode: 'vote', votes: [{ st: 1 }, { st: 2 }] }) });
  let o = G.nvxCompute({ reg: 'r1' }, G.now);
  assert.equal(o.assembly.k, 1);
  assert.equal(o.assembly.at[0].sel, '.asm-em .asm-res-t');
  assert.equal(o.wonder.k, 1);
  o = G.nvxCompute({ reg: 'r1', gws: { r: 'r1', v: { 2: { c: 'mint' } } } }, G.now);
  assert.ok(!o.wonder, 'voted in this round');
  assert.ok(!G.nvxCompute({ reg: 'r2' }, G.now).assembly, 'another region’s Assembly');
  const G2 = load({ asmState: () => ({ E: { et1: Date.now() + 3600e3 }, EV: { rows: [{ me: true, t: 5 }] } }), gwsPlan: () => ({ mode: 'build', votes: [{ st: 1 }] }) });
  o = G2.nvxCompute({ reg: 'r1' }, G2.now);
  assert.ok(!o.assembly && !o.wonder, 'voted; no vote open');
  /* closed long ago: Date.now() - 1, read after load() took its now, was still ahead of it whenever 2 ms passed between */
  const G3 = load({ asmState: () => ({ E: { et1: G.now - 3600e3 } }) });
  assert.ok(!G3.nvxCompute({ reg: 'r1' }, G3.now).assembly, 'the session closed');
});

test('the bell’s items are worked out once for each count, and each caller gets its own copy', () => {
  let G = null;
  /* a base that asks the bell as the news loop does, and changes what it got */
  G = load({ nvxCompute: (n, now) => { const r = G.notifItems(now); r.pin.push({ k: 'wac', go: 'council', txt: 'A motion waits.' }); return {}; } });
  G.pins = [{ k: 'wac', go: 'council', txt: 'A motion waits.' }];
  const o = G.nvxCompute({}, G.now);
  assert.equal(G.calls, 1, 'the news loop and the pins: one working-out');
  assert.equal(o.council.k, 1, 'the base’s change to its copy does not reach the pins');
  G.notifItems(G.now); G.notifItems(G.now);
  assert.equal(G.calls, 3, 'outside a count each ask is worked out afresh');
});
