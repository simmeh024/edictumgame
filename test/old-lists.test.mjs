// What the game settles for good waits for the server's own lists (31 December 2026). A page opens on the copy of the region
// this browser kept, and a tab comes back to its own; judged on those,
//   - a good land deal was called off as lost, because the old map still had another nation's claim on the hex
//     (reproduced in a real page: 1.4 seconds of it was enough; test/offline-land-e2e.mjs, part 5);
//   - a payment set aside went back into the stock while the deal it was for went on, because the old list of deals lacked it;
//   - a capital could be taken off the map for a claim its nation had long given up.
// And a payment taken in never costs what a stock already holds above its limit (a licence's fee, a laboratory's salvage).
// Run with: node --test test/old-lists.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), J = x => JSON.parse(JSON.stringify(x));
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from + ' is found'); return src.slice(a, b); };
const MIN = 60e3, DAY = 864e5, NOW = Date.UTC(2026, 11, 31, 12), ID = 'me_abcdefgh12';

/* the page as far as it settles land: its clock, its lists, the server's word (alReq) and its own saves (commit) */
function page() {
  const T = { now: NOW }, asked = [], said = [], later = []; let lists = null, sure = null, reads = 0;
  const box = vm.createContext({ console: { warn: (...a) => said.push(a.map(String).join(' ')) }, Date: { now: () => T.now }, setTimeout: f => { later.push(f); }, setInterval() {},
    S: { mode: 'world', uid: 'me', view: 'nation', nation: { name: 'Southfen', loc: { c: 1 }, bx: [], lne: [], log: [] }, db: { collection: () => ({ where: () => ({ as: () => ({ onSnapshot: (f, e, o) => { lists = f; sure = !!(o && o.sure); return () => {}; } }) }) }) } },
    OBS: null, PV: null, tabPassive: false, REG: { id: 'mistral' }, RES: ['iron', 'food'], DAY, MAP: { N: 5000 }, NVX: { ver: 0 }, mapSame: v => v === 7, hmQuiet: () => false, alTyping: () => false, quietRender() {}, mapNews() {}, redrawMaps() {}, toast() {}, render() {}, regBlocked: () => false,
    cellOf: l => (l ? l.c : -1), myId: () => 'me', nameOf: x => x, landName: String, clone: J, num0: v => (Number.isFinite(+v) ? +v : 0), roundStock: s => s, stockNow: n => ({ ...n.stock }), stockLimit: (n, r, v, was) => Math.max(was, Math.min(1000, v)),
    movePlan: () => ({ back: {}, cap: null }), MAP_VER: 7, capNote() {}, saveSoon() {}, flushNow: async () => {}, remoteDirty: false, remoteBusy: false, saveFailed: false, QUIET: {}, worldHeardAt: 1, regionHeardAt: 0, wars: true, wrHeard: () => box.wars, FC: { ready: true, live: true },
    /* the map as the page reads it now: whose the hexes are, and the nation whose earlier claim this capital stands on */
    own: { 10: 0 }, wrong: null, territory: () => ({ byId: { me: 0, you: 1 }, owner: box.own, isCap: {}, wrong: box.wrong ? new Map([['me', box.wrong]]) : new Map() }),
    alReq: async d => { asked.push(J(d)); return { ok: true }; }, commit: n => { box.S.nation = n; box.saved.push(n._ld ? { rel: [...n._ld.rel], drop: [...n._ld.drop] } : { loc: n.loc, by: n.rsx && n.rsx.by }); }, saved: [], landKick: () => { reads++; } });
  vm.runInContext(cut('const SINCE_WAIT=', 'async function ownCheck(){') + cut('let capLiftAt=0;', 'function landTick(){') + cut('const LD_RULES={', 'connect=(f=>') + cut('const ldEscOf=', 'async function ldAct(') + cut('function ldWait(', '/* a finished deal into the history')
    + ';this.LD=LD;this.ldStep=ldStep;this.ldConnect=ldConnect;this.capLift=capLift;', box);
  box.ldConnect(); assert.ok(lists, 'the page listens to the region’s land deals');
  const run = async () => { for (const f of later.splice(0)) f(); await new Promise(r => setImmediate(r)); };
  return { box, T, asked, said, get reads() { return reads; }, get sure() { return sure; },
    /* the list of deals: this browser's copy (kept) or the server's; same: nothing in it changed */
    list: async (kept, docs, same) => { lists({ fromCache: kept, same: !!same, docs: docs.map(d => ({ id: d.id || ID, data: () => d })) }); await run(); },
    step: async () => { await box.ldStep(); await run(); }, nations: () => { box.regionHeardAt = T.now; }, lost: () => asked.filter(d => d.op === 'ldFail').map(d => d.why).join(), pass: ms => { T.now += ms; } };
}
const deal = more => ({ reg: 'mistral', cv: 7, k: 'deal', a: 'me', an: 'Southfen', b: 'you', bn: 'Westholm', ga: [10], gb: [], pa: {}, pb: {}, st: 'agreed', t: NOW - 2 * MIN, x: NOW + DAY, at: NOW - MIN, ...more });

test('an old map calls no land deal off: the server’s nations are asked for, and say the hex is still held', async () => {
  const P = page(); P.box.own = { 10: 1 }; P.nations(); P.pass(5); await P.list(false, [deal()]);
  assert.equal(P.lost(), '', 'not on the list the page has'); assert.equal(P.reads, 1, 'the nations are read again at once');
  P.pass(1000); P.box.own = { 10: 0 }; P.nations(); P.pass(14e3); await P.step(); assert.equal(P.lost(), ''); assert.deepEqual(P.asked.map(d => d.op), ['ldCede'], 'the hex is handed over instead'); assert.deepEqual(P.said, []);
});

test('land that is truly gone is still called off, once the server’s lists say so', async () => {
  const P = page(); P.box.own = { 10: 1 }; await P.list(false, [deal()]); await P.step(); assert.equal(P.lost(), '');
  P.pass(900); P.nations(); P.box.wars = false; await P.step(); assert.equal(P.lost(), '', 'nor before the wars are in');
  P.box.wars = true; P.box.FC.live = false; await P.step(); assert.equal(P.lost(), '', 'nor on this browser’s copy of the free cities');
  P.box.FC.live = true; await P.step(); assert.equal(P.lost(), 'lost'); assert.equal(P.reads, 1);
});

test('missing, then there, then missing again: the wait starts afresh', async () => {
  const P = page(); P.box.own = { 10: 1 }; await P.list(false, [deal()]); P.pass(MIN); P.nations(); P.box.own = { 10: 0 }; P.box.saveFailed = true; await P.step(); assert.deepEqual(P.asked, []);
  P.box.saveFailed = false; P.box.S.nation.bx = []; P.pass(5 * MIN); P.box.own = { 10: 1 }; await P.step(); assert.equal(P.lost(), '', 'the list of five minutes ago says nothing about now'); P.pass(1000); P.nations(); await P.step(); assert.equal(P.lost(), 'lost');
});

test('a deal drawn on another map’s numbers is called off at once, and one of a peace never', async () => {
  const P = page(); P.box.wars = false; await P.list(false, [deal({ cv: 6 })]); assert.equal(P.lost(), 'lost'); assert.equal(P.reads, 0);
  const Q = page(); Q.box.own = { 10: 1 }; Q.nations(); await Q.list(false, [deal({ pw: 'me~you' })]); assert.equal(Q.lost(), '');
});

test('an old list of deals gives no payment back: the page waits for the server’s, or its word that nothing changed', async () => {
  const set = P => { P.box.S.nation.stock = { iron: 5, food: 5 }; P.box.S.nation.lne = [{ id: 'you_abcdefgh34', r: { food: 9 }, t: NOW - 20 * MIN }]; }, theirs = { id: 'you_abcdefgh34', a: 'you', b: 'me', ga: [11], pb: { food: 9 } };
  /* accepted on another device: this browser's copy still has it on offer, or not at all */
  for (const kept of [[deal({ ...theirs, st: 'offered', at: 0 })], []]) {
    const P = page(); set(P); assert.equal(P.sure, true, 'it asks to be told when the server confirms its copy'); await P.list(true, kept); await P.step(); assert.deepEqual(P.box.saved, [], 'the payment stays set aside'); assert.equal(P.box.LD.ready, true, 'the page shows what it has');
    await P.list(false, [deal({ ...theirs, st: 'done', dt: NOW - 5 * MIN })]); assert.deepEqual(P.box.saved.map(x => [x.rel, x.drop]), [[[], ['you_abcdefgh34']]], 'paid, not given back');
  }
  /* and an offer that is gone for good gives it back, also when the server only confirms the copy */
  const P = page(); set(P); await P.list(true, []); await P.list(true, [], true); await P.step(); assert.deepEqual(P.box.saved, []); await P.list(false, [], true); assert.deepEqual(P.box.saved.map(x => x.rel), [['you_abcdefgh34']]);
});

test('a capital leaves the map only when the server’s own list of nations says so too', () => {
  const Y = { n: { name: 'Eastmere' } }, P = page(); P.nations(); P.pass(5); P.box.wrong = Y;
  assert.equal(P.box.capLift(), false, 'not on the list the page has'); assert.equal(P.reads, 1); P.pass(1500); P.box.wrong = null; P.nations(); assert.equal(P.box.capLift(), false); assert.deepEqual(P.box.saved, [], 'the claim was given up: it stands');
  P.pass(MIN); P.box.wrong = Y; assert.equal(P.box.capLift(), false); P.pass(1500); assert.equal(P.box.capLift(), false, 'still waiting'); P.nations(); assert.equal(P.box.capLift(), true); assert.deepEqual(P.box.saved, [{ loc: null, by: 'Eastmere' }]);
});

test('the free cities’ list knows the server’s from this browser’s copy', () => {
  let next = null, sure = false; const FC = { docs: new Map(), rev: 0, reg: '', unsub: null, ready: false }, box = vm.createContext({ FC, Map, S: { mode: 'world', view: 'nation', db: { collection: () => ({ where: () => ({ as: () => ({ onSnapshot: (f, e, o) => { next = f; sure = !!(o && o.sure); return () => {}; } }) }) }) } }, OBS: null, REG: { id: 'mistral' }, hmQuiet: () => false, fcNorm: (id, d) => d, fcIndex() {}, fcTick() {}, passForget() {}, alTyping: () => false, quietRender() {}, mapNews() {}, setTimeout() {} });
  vm.runInContext(cut('function fcConnect(){', 'connect=(f=>'), box); box.fcConnect(); assert.equal(sure, true); const say = (fromCache, same) => next({ fromCache, same, docs: [{ id: 'x', data: () => ({ c: 1 }) }] });
  say(true, false); assert.deepEqual([FC.ready, FC.live, FC.rev], [true, false, 1]); say(true, true); assert.equal(FC.live, false); say(false, true); assert.deepEqual([FC.live, FC.rev], [true, 1], 'confirmed: nothing is worked out again');
});

test('a payment into a stock above its limit takes nothing away: a licence’s fee, a laboratory’s salvage', () => {
  const stock = (iron, run) => {
    const box = vm.createContext({ Math, Date, console, S: { nation: { stock: { iron }, nrx: {}, name: 'A' } }, OBS: null, PV: null, RES: ['iron'], RSL: { docs: new Map([['l1', { id: 'l1', f: 'me', to: 'you', st: 'active', i: 0, fee: { iron: 100 } }]]) }, RS: [{ n: 'Study' }], RS_RAZE_SALVAGE: { iron: 100 }, GW_MAX: 100, RS_: 0,
      rsOf: () => ({ c: 5, l: 0, ft: 1 }), rsPlaced: () => true, myId: () => 'me', clone: J, num0: v => (Number.isFinite(+v) ? +v : 0), stockNow: n => ({ ...n.stock }), stockCap: () => 1000, rsLog() {}, nameOf: x => x, costText: () => '', roundStock: s => s, rsCleanX: x => x, toast() {}, list: a => a.join(), landName: String, render() {}, clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
      territory: () => ({ byId: { me: 0 }, owner: { 5: 0 }, list: [{ id: 'you', n: { name: 'B' } }] }), commit: n => { box.S.nation = n; } });
    vm.runInContext(cut('function stockLimit(', '\n') + cut('function rsLicPaid(', 'NORM_HOOKS.push(') + cut('const rsRazeSalvage=', "document.addEventListener('click'"), box); vm.runInContext(run, box); return box.S.nation.stock.iron;
  };
  for (const run of ['rsLicPaid()', "rsRaze('you')"]) assert.deepEqual([500, 950, 1400].map(v => stock(v, run)), [600, 1000, 1400], run);
});
