// Neighbours (2026-11-29): the parts that need no page. Cut from the game's section and run with stand-ins: who may
// fill a newcomer's welcome basket, which parcels count (the first five givers, each old enough, in the newcomer's
// first week), the gift paid out of the giver's stock and into the newcomer's once, the parcel whose newcomer stayed,
// the record's fields kept only when valid, and civic honours (each source capped, the ranks, a total never lower).
// Run with: node --test test/neighbours.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const GAME = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const DAY = 864e5, NOW = Date.UTC(2026, 10, 29, 12);
const cut = (from, to) => { const a = GAME.indexOf(from), b = GAME.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from}`); return GAME.slice(a, b); };
const SEC = cut('/* ───────── neighbours (29 November 2026)', "/* the browser tests' window into it (EDICTUM_PROBE.NB) */");
const J = v => JSON.parse(JSON.stringify(v));

function load(nations, me = 'me') {
  const ACH = [], N = nations;
  const ctx = vm.createContext({
    DAY, Math, Date, JSON, Object, Array, Number, String, Set, Map, isFinite, parseInt,
    S: { mode: 'world', nation: N.find(x => x.id === me)?.n || null }, OBS: false, PV: false,
    COMMIT_HOOKS: [], NORM_HOOKS: [], NOTIF_SOURCES: [], UNLOCK_SOURCES: [], HELP_EXT: [], FR_UI: {}, UNLOCKS: {}, ST_LOG: {}, ST_LAST: {},
    VIEWS_EXT: { achievements: () => '<header></header><div class="ach-strips"></div>' },
    achDef: (...a) => ACH.push(a), aTP: (x, k) => (x.n.tly || {})[k] || 0, achYes: v => v ? 1 : 0, achPend: () => {},
    tallyOf: (n, k) => (n && n.tly && n.tly[k]) || 0, gbBump: (n, k, by) => { n.tly = n.tly || {}; n.tly[k] = (n.tly[k] || 0) + by; },
    rcCount: n => (n && n.rcp || []).length, num0: v => Number(v) || 0,
    findNation: id => N.find(x => x.id === id) || null, allNations: () => N, myId: () => me,
    stockNow: n => ({ ...(n.stock || {}) }), stockLimit: (n, r, v, prev) => Math.max(Number(prev) || 0, Math.min(1000, v)), roundStock: st => st,
    alGiftGw: v => Math.min(15, (v || 0) + 3), dormLast: n => n.updatedAt || 0, isDormant: () => false,
    fmtDate: t => new Date(t).toISOString().slice(0, 10), toast: () => {}, clone: o => J(o), commit: () => {}, render: () => {}, rgcPaint: () => {},
    esc: s => String(s), list: a => a.join(', '), fmt0: v => String(Math.round(v)), REGION: 'the Meridian Reach', REG_BY_ID: {}, hash: () => 0,
    RGC: { list: [] }, rgcFoot: () => {}, rgcLine: () => '', rgcCastNote: () => {}, rgcBadges: () => '', achSummary: () => '<div></div>',
    rgcWrite: () => null, rgcWhoSig: () => '', rgcCh: () => ({ list: [] }), rgcTab: () => 'region', rgcOn: () => true, rgcCivic: async () => ({}), nationLink: (id, nm) => nm, flagSVG: () => '',
    setInterval: () => 0, setTimeout: () => 0, CSS: { escape: s => s }, localStorage: { getItem: () => null, setItem: () => {} },
    document: { addEventListener: () => {}, hidden: false, querySelector: () => null }, window: {}
  });
  vm.runInContext(SEC + '\nthis.X={WLB_AMT,WLB_MAX,WLB_DAY,WLB_DAYS,WLB_GIVER,WLB_STAY,WLB_KINDS,WLB_MSG,wlbFor,wlbWhy,wlbDue,CH_SRC,CH_RANKS,CH_TITLES,chParts,chPoints,chRank,chOfX,QA_AGE,QA_WAIT};', ctx);
  return { ctx, X: ctx.X, ACH, hooks: ctx.COMMIT_HOOKS, norm: ctx.NORM_HOOKS[0] };
}
/* a region: me (ten days old, plenty of stock), a newcomer (two days old), five older neighbours, a computer nation */
function region() {
  const old = i => ({ id: 'o' + i, n: { name: 'Old ' + i, founded: NOW - 20 * DAY, wlg: [], updatedAt: NOW } });
  return [
    { id: 'me', me: true, n: { name: 'Meland', founded: NOW - 10 * DAY, stock: { timber: 50, iron: 5, goods: 30, oil: 20 }, tly: {}, log: [] } },
    { id: 'new', n: { name: 'Newland', founded: NOW - 2 * DAY, stock: { timber: 0 }, updatedAt: NOW } },
    ...[1, 2, 3, 4, 5].map(old),
    { id: 'npc-x', npc: true, n: { name: 'Computer', founded: NOW - 40 * DAY, wlg: [{ to: 'new', k: 'iron', m: 0, t: NOW - DAY }] } }];
}

test('who may fill a basket: a nation three days old, for a newcomer of the region in its first week, once each, three a day', () => {
  const R = region(), { X, ctx } = load(R);
  assert.equal(X.wlbWhy('new', NOW), '');
  assert.match(X.wlbWhy('me', NOW), /another nation/);
  assert.match(X.wlbWhy('npc-x', NOW), /another nation/);
  assert.match(X.wlbWhy('o1', NOW), /no longer new/);
  R[0].n.founded = NOW - 2 * DAY;
  assert.match(X.wlbWhy('new', NOW), /Nations a few days old fill the baskets/);
  R[0].n.founded = NOW - 10 * DAY;
  R[0].n.wlg = [{ to: 'new', k: 'timber', m: 0, t: NOW - 3600e3 }];
  assert.match(X.wlbWhy('new', NOW), /already added/);
  const day = new Date(NOW).toISOString().slice(0, 10), t0 = Date.parse(day + 'T01:00:00Z');
  R.push({ id: 'n2', n: { name: 'N2', founded: NOW - DAY } }, { id: 'n3', n: { name: 'N3', founded: NOW - DAY } }, { id: 'n4', n: { name: 'N4', founded: NOW - DAY } });
  R[0].n.wlg = [{ to: 'new', k: 'timber', m: 0, t: t0 }, { to: 'n2', k: 'oil', m: 1, t: t0 + 1 }, { to: 'n3', k: 'oil', m: 1, t: t0 + 2 }];
  assert.match(X.wlbWhy('n4', NOW), /filled 3 baskets today/);
  ctx.OBS = true; assert.match(X.wlbWhy('n4', NOW), /filled by the nations of a region/);
});

test('the basket counts the first five givers, each old enough when it gave, in the newcomer\'s first week; never a computer nation', () => {
  const R = region(), { X } = load(R), nw = R[1].n.founded;
  R[2].n.wlg = [{ to: 'new', k: 'timber', m: 0, t: nw + 5 * 3600e3 }];
  R[3].n.wlg = [{ to: 'new', k: 'oil', m: 2, t: nw + 3600e3 }, { to: 'new', k: 'iron', m: 0, t: nw + 2 * 3600e3 }];
  R[4].n.wlg = [{ to: 'new', k: 'goods', m: 1, t: nw - 3600e3 }];
  assert.deepEqual(J(X.wlbFor('new', NOW).map(g => [g.f, g.k])), [['o2', 'oil'], ['o1', 'timber']], 'one parcel a giver, oldest first; none before its founding; the computer nation\'s is not counted');
  R[4].n.wlg = [{ to: 'new', k: 'goods', m: 1, t: nw + 10 * 3600e3 }];
  R[5].n.wlg = [{ to: 'new', k: 'iron', m: 1, t: nw + 11 * 3600e3 }];
  R[6].n.wlg = [{ to: 'new', k: 'iron', m: 1, t: nw + 12 * 3600e3 }];
  R[0].n.wlg = [{ to: 'new', k: 'timber', m: 1, t: nw + 13 * 3600e3 }];
  const L = X.wlbFor('new', NOW);
  assert.equal(L.length, X.WLB_MAX);assert.ok(!L.some(g => g.f === 'me'), 'the sixth giver is not counted');
  assert.match(X.wlbWhy('n9', NOW), /another nation/);
  R[0].n.wlg = [];assert.match(X.wlbWhy('new', NOW), /basket is full/);
  /* a giver that was not three days old when it gave does not count */
  const young = [{ id: 'y', n: { name: 'Young', founded: nw - DAY, wlg: [{ to: 'new', k: 'oil', m: 0, t: nw + 3600e3 }] } }, ...region()];
  assert.equal(load(young).X.wlbFor('new', NOW).length, 0);
});

test('the gift leaves the giver\'s stock inside the commit, and the newcomer takes in each parcel once', () => {
  const R = region(), { X, hooks, ctx } = load(R), [give, take] = hooks;
  const n = J(R[0].n);n._wlb = { to: 'new', k: 'timber', m: 3 };
  assert.deepEqual(J(give(n, R[0].n, NOW)), [`Timber for the first houses is in Newland’s welcome basket. They will see it came from you.`]);
  assert.equal(n.stock.timber, 30);assert.equal(n._wlb, undefined);
  assert.deepEqual(J(n.wlg), [{ to: 'new', k: 'timber', m: 3, t: NOW }]);assert.equal(n.tly.wlg, 1);assert.equal(n.log[0].k, 'wlgive');assert.equal(n.log[0].b, 'Newland');
  assert.equal(n.gw.new, 3, 'warmer towards the newcomer');
  /* not enough of it: refused, nothing taken */
  const m = J(R[0].n);m._wlb = { to: 'new', k: 'iron', m: 0 };
  assert.match(give(m, R[0].n, NOW)[0], /You need 20 iron/);assert.equal(m.stock.iron, 5);assert.equal((m.wlg || []).length, 0);
  /* the newcomer: the parcel arrives once */
  R[0].n = n;ctx.S.nation = R[1].n;ctx.myId = () => 'new';
  const k = J(R[1].n);
  assert.deepEqual(J(take(k, R[1].n, NOW + 60e3)), ['Meland put 20 timber in your welcome basket: “May your harvests be long and your edicts short.”']);
  assert.equal(k.stock.timber, 20);assert.deepEqual(J(k.wlr), [{ f: 'me', k: 'timber', m: 3, t: NOW }]);assert.equal(k.tly.wlget, 1);assert.equal(k.log[0].k, 'wlget');
  R[1].n = k;
  assert.deepEqual(J(take(J(k), k, NOW + 120e3)), [], 'once');
  /* an old nation takes nothing in */
  const late = J(k);late.founded = NOW - 30 * DAY;delete late.wlr;R[1].n = late;
  assert.deepEqual(J(X.wlbDue(late, NOW)), []);
});

test('a parcel whose newcomer still plays five days on counts once for the giver', () => {
  const R = region(), { hooks } = load(R), stay = hooks[2];
  const n = J(R[0].n);n.wlg = [{ to: 'new', k: 'oil', m: 0, t: NOW - 6 * DAY }, { to: 'o1', k: 'oil', m: 0, t: NOW - DAY }];
  R[1].n.updatedAt = NOW - 2 * DAY;
  stay(n, R[0].n, NOW);assert.equal(n.tly.wls || 0, 0, 'not played since');
  R[1].n.updatedAt = NOW;stay(n, R[0].n, NOW);assert.equal(n.tly.wls, 1);assert.equal(n.wlg[0].s, 1);assert.equal(n.wlg[1].s, undefined);
  stay(n, R[0].n, NOW);assert.equal(n.tly.wls, 1, 'once');
});

test('the record keeps the basket\'s fields and the civic total only when valid', () => {
  const { norm } = load(region()), n = {};
  norm(n, { wlg: [{ to: 'a', k: 'timber', m: 1, t: 5, s: 1, x: 9 }, { to: 'b', k: 'gold', m: 0, t: 5 }, { to: 'c', k: 'oil', m: 99, t: 5 }, { to: '', k: 'oil', m: 0, t: 5 }],
    wlr: [{ f: 'a', k: 'iron', m: 0, t: 7, y: 1 }, { f: 'b', k: 'iron', m: -1, t: 7 }], chp: 120 });
  assert.deepEqual(J(n), { wlg: [{ to: 'a', k: 'timber', m: 1, t: 5, s: 1 }], wlr: [{ f: 'a', k: 'iron', m: 0, t: 7 }], chp: 120 });
  const o = {};norm(o, { chp: 1.5, wlg: 'x' });assert.deepEqual(J(o), {});
});

test('civic honours: each source capped, seven ranks, a title at three; the total never falls and a new rank is noted', () => {
  const R = region(), { X, hooks, ACH, ctx } = load(R), keep = hooks[3];
  assert.deepEqual(J(X.CH_RANKS.map(r => r[1])), [0, 10, 40, 100, 220, 400, 700]);
  assert.deepEqual(J(Object.keys(X.CH_TITLES)), ['2', '4', '6']);
  assert.deepEqual(J([0, 9, 10, 39, 40, 699, 700, 5000].map(p => X.chRank(p).i)), [0, 0, 1, 1, 2, 5, 6, 6]);
  assert.equal(X.chRank(70).pct, 50);assert.equal(X.chRank(900).next, null);
  const n = { name: 'Meland', tly: { wlg: 3, qans: 100, 'log:peace': 2, 'asm:lau': 1 }, rcp: ['a', 'b'], dgc: { g: 1, j: 2 }, log: [] };
  const P = Object.fromEntries(X.chParts(n).map(q => [q.k, q.pts]));
  assert.equal(P.wlg, 15);assert.equal(P.qans, 200, 'capped at 50 answers');assert.equal(P.peace, 6);assert.equal(P.lau, 10);assert.equal(P.rc, 16);assert.equal(P.dig, 6);
  assert.equal(X.chPoints(n), 253);
  assert.match(keep(n, {}, NOW)[0], /^Civic honours: you are now a Benefactor of the Meridian Reach/);
  assert.equal(n.chp, 253);assert.deepEqual(J(n.log[0]), { t: NOW, k: 'civic', a: '4' });
  n.tly.qans = 0;assert.deepEqual(J(keep(n, {}, NOW)), []);assert.equal(n.chp, 253, 'never lower');
  assert.equal(X.chOfX({ id: 'o1', n: { chp: 41 } }), 41, 'another nation: its record\'s total');
  assert.equal(X.chOfX({ id: 'npc', npc: true, n: { chp: 999 } }), 0);
  const titles = ctx.UNLOCK_SOURCES[0].earned({ chp: 400 });assert.deepEqual(J(titles), ['t-goodneighbour', 't-benefactor']);
  assert.ok(ctx.UNLOCKS['t-pillar'] && ctx.UNLOCKS['t-pillar'].src === 'civic');
  assert.match(ctx.UNLOCK_SOURCES[0].how('t-pillar'), /^Reach Pillar of the Region in civic honours \(700 points\)/);
  assert.equal(ACH.length, 10);assert.ok(ACH.every(a => a[0] === 'soc'));
  assert.equal(new Set(ACH.map(a => a[1])).size, 10);
});

test('the achievements\' names are new to the game', () => {
  const names = [...SEC.matchAll(/achDef\('soc','soc-[^']+','[bsgp]','([^']+)'/g)].map(m => m[1]);
  assert.equal(names.length, 10);
  const rest = GAME.replace(SEC, '');
  for (const nm of names) assert.ok(!rest.includes(`'${nm}'`), nm + ' is not the name of another achievement');
});

test('nations admitted to your alliance: each nation once, however often it was let in', () => {
  const { X } = load(region());
  const n = { name: 'Meland', tly: { 'log:aladmit': 5, 'aladmit:npc-oruumi': 2, 'aladmit:npc-ilthera': 1, 'aladmit:p1': 1, 'log:alremove': 1 }, log: [] };
  const P = Object.fromEntries(X.chParts(n).map(q => [q.k, q]));
  assert.equal(P.ally.c, 3);assert.equal(P.ally.pts, 6);
});
