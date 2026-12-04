// The region's next wonders (game/edictum.html, gws-core): once a region's Hall of Edicts is open, a seven-day vote among
// the Grand Arena, the Regional Mint and the Great Exchange; the winner is built, then the two left go to a second vote, and
// the last is built with no vote. Twenty-five phases each, and each new wonder costs more than the one before it, by its
// place in the region's order (45,000, 56,000, 70,000), not by which wonder it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const core0 = html.indexOf('/* gws-core */'), core1 = html.indexOf('/* gws-core end */');
const from = core1, to = html.indexOf('\n/* what each design is, what it brings once open');
assert.ok(core0 > 0 && core1 > core0 && to > core1, 'the wonder code is found');

const DAY = 864e5, HALL = Date.UTC(2027, 0, 10), VOTE = 7 * DAY;
function load() {
  const ctx = vm.createContext({ RES: ['food', 'timber', 'iron', 'oil', 'goods'], REG: { id: 'meridian' }, regText: s => s, num0: v => Number(v) || 0,
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)), fmt0: String, cap1: s => s.charAt(0).toUpperCase() + s.slice(1) });
  vm.runInContext(html.slice(core0, to) + '\nGWS_FROM=0;const gwsRewardText=(id,i)=>"r"+id+i,gwsTopText=(id,k)=>"k"+id+k;'
    + 'Object.assign(this,{planOf:gwsPlanOf,tally:gwsTally,cost:gwsCost,total:gwsTotal,cap:gwsCapOf,share:gwsShareOf,PH:GWS_PH,N:GWS_N,IDS:GWS_IDS,raise:gwsRaise,land:gwsLand,top:gwsTop,keep:gwsKeep,winner:gwsWinner,votes:gwsVotes,setFrom:t=>{GWS_FROM=t;}});', ctx);
  return ctx;
}
const G = load();
const vote = (id, st, c, t, extra = {}) => ({ id, n: { name: id, gws: { r: 'meridian', t, v: { [st]: { c, t } }, w: {}, ...extra } } });
const fullGift = (id, st, at) => { const p = {}; for (let d = 0; d < 25; d++) p[d] = { goods: 1 }; return { [id]: { s: st, p, ph: 25, t: at - DAY, t0: at - 3 * DAY, fx: { 24: at } } }; };
const J = x => JSON.parse(JSON.stringify(x));

test('three designs of twenty-five phases, each with its own written costs', () => {
  assert.deepEqual(J(G.IDS), ['arena', 'mint', 'exch']);
  for (const id of G.IDS) assert.equal(G.PH[id].length, 25, id);
  assert.equal(G.N, 25);
});

test('each new wonder costs more than the one before, whichever it is: 45,000, 56,000, 70,000', () => {
  for (const id of G.IDS) {
    assert.equal(G.total(id, 1), 45000, id + ' as the fifth wonder');
    assert.equal(G.total(id, 2), 56000, id + ' as the sixth');
    assert.equal(G.total(id, 3), 70000, id + ' as the seventh');
    for (let d = 0; d < 25; d++) assert.ok(Object.values(G.cost(id, 2, d)).reduce((a, b) => a + b, 0) > Object.values(G.cost(id, 1, d)).reduce((a, b) => a + b, 0), `${id} phase ${d + 1} dearer in place 2`);
  }
  assert.ok(45000 > 35000, 'the first of them costs more than the Hall');
});

test('every phase needs four nations: three at the 30% cap cannot fill it, four can', () => {
  for (const id of G.IDS) for (const s of [1, 2, 3]) for (let d = 0; d < 25; d++) {
    const tot = Object.values(G.cost(id, s, d)).reduce((a, b) => a + b, 0);
    assert.ok(3 * G.cap(id, s, d) < tot && 4 * G.cap(id, s, d) >= tot, `${id} place ${s} phase ${d + 1}`);
    assert.equal(G.share(id, s, d), Math.ceil(tot * 0.05));
  }
});

test('nothing before the hall is open; then a seven-day vote among all three', () => {
  assert.equal(G.planOf([], 0, HALL, 'meridian').mode, '');
  const P = G.planOf([], HALL, HALL + DAY, 'meridian');
  assert.equal(P.mode, 'vote');
  assert.equal(P.stage, 1);
  assert.deepEqual(J(P.votes[0].cands), ['arena', 'mint', 'exch']);
  assert.equal(P.votes[0].close, HALL + VOTE);
  assert.equal(P.until, HALL + VOTE);
});

test('a region whose hall opened before the release votes from the release', () => {
  G.setFrom(HALL + 3 * DAY);
  const soon = G.planOf([], HALL, HALL + DAY, 'meridian');
  assert.equal(soon.mode, 'soon');
  const P = G.planOf([], HALL, HALL + 4 * DAY, 'meridian');
  assert.equal(P.mode, 'vote');
  assert.equal(P.votes[0].close, HALL + 3 * DAY + VOTE);
  G.setFrom(0);
});

test('votes are public and counted until the vote closes; a vote after it does not count', () => {
  const L = [vote('a', 1, 'mint', HALL + DAY), vote('b', 1, 'arena', HALL + 2 * DAY), vote('c', 1, 'mint', HALL + 3 * DAY), vote('d', 1, 'arena', HALL + VOTE + 1)];
  const open = G.planOf(L, HALL, HALL + 4 * DAY, 'meridian');
  assert.equal(open.mode, 'vote');
  assert.deepEqual(J(open.votes[0].by.mint.map(x => x.id)), ['a', 'c']);
  assert.deepEqual(J(open.votes[0].by.arena.map(x => x.id)), ['b']);
  const closed = G.planOf(L, HALL, HALL + VOTE + 5, 'meridian');
  assert.equal(closed.votes[0].pick, 'mint', 'd voted too late to tie it');
  assert.equal(closed.mode, 'build');
  assert.equal(closed.id, 'mint');
  assert.equal(closed.stage, 1);
});

test('a tie goes to the design that reached its count first; no votes at all to a steady draw', () => {
  const L = [vote('a', 1, 'exch', HALL + 1 * DAY), vote('b', 1, 'arena', HALL + 2 * DAY), vote('c', 1, 'arena', HALL + 3 * DAY), vote('d', 1, 'exch', HALL + 4 * DAY)];
  assert.equal(G.planOf(L, HALL, HALL + VOTE + 1, 'meridian').votes[0].pick, 'arena', 'arena reached 2 on day 3, the exchange on day 4');
  const a = G.planOf([], HALL, HALL + VOTE + 1, 'meridian').votes[0].pick, b = G.planOf([], HALL, HALL + VOTE + 9, 'meridian').votes[0].pick;
  assert.equal(a, b, 'the same draw every time');
  const picks = new Set(['meridian', 'greywater', 'saffron', 'cloudspine', 'terra', 'frostmarch', 'wildwood', 'hollow'].map(r => G.planOf([], HALL, HALL + VOTE + 1, r).votes[0].pick));
  assert.ok(picks.size > 1, 'regions draw differently');
});

test('one vote per nation: a record holds one choice for each vote', () => {
  const L = [vote('a', 1, 'exch', HALL + 2 * DAY), vote('b', 1, 'mint', HALL + DAY)];
  const P = G.planOf(L, HALL, HALL + 3 * DAY, 'meridian');
  assert.equal(P.votes[0].by.exch.length + P.votes[0].by.mint.length + P.votes[0].by.arena.length, 2);
});

test('once anybody has given to the winner it stays chosen, whatever the votes say', () => {
  const L = [vote('a', 1, 'arena', HALL + DAY), { id: 'g', n: { name: 'g', gws: { r: 'meridian', t: 1, v: {}, w: { exch: { s: 1, p: { 0: { food: 10 } }, ph: 0, t: HALL + VOTE + 10, t0: HALL + VOTE + 10 } } } } }];
  const P = G.planOf(L, HALL, HALL + VOTE + 20, 'meridian');
  assert.equal(P.id, 'exch');
  assert.equal(P.votes[0].pick, 'exch');
});

test('when the first winner opens, the two left go to a second vote; then the last is built with no vote, dearest of all', () => {
  const opened = HALL + VOTE + 6 * DAY;
  const L = [vote('a', 1, 'mint', HALL + DAY, { w: fullGift('mint', 1, opened) })];
  const P2 = G.planOf(L, HALL, opened + DAY, 'meridian');
  assert.equal(P2.T.mint.done, 25);
  assert.equal(P2.mode, 'vote');
  assert.equal(P2.stage, 2);
  assert.deepEqual(J(P2.votes[1].cands), ['arena', 'exch']);
  assert.equal(P2.votes[1].open, opened);
  assert.equal(P2.votes[1].close, opened + VOTE);
  /* the second vote picks the exchange, which is built and opens; the arena follows with no vote */
  const second = opened + VOTE + 9 * DAY;
  const L3 = [{ id: 'a', n: { name: 'a', gws: { r: 'meridian', t: 1, v: { 1: { c: 'mint', t: HALL + DAY }, 2: { c: 'exch', t: opened + DAY } }, w: { ...fullGift('mint', 1, opened), ...fullGift('exch', 2, second) } } } }];
  const P3 = G.planOf(L3, HALL, second + DAY, 'meridian');
  assert.deepEqual(J(P3.order), ['mint', 'exch', 'arena']);
  assert.equal(P3.mode, 'build');
  assert.equal(P3.id, 'arena');
  assert.equal(P3.stage, 3);
  assert.equal(P3.votes.length, 2, 'no third vote');
  assert.equal(G.total('arena', 3), 70000);
});

test('2 land credits for each finished phase a nation gave 5% of, by the place it gave in; the top five at the opening', () => {
  const id = 'arena', sh0 = G.share(id, 1, 0), sh1 = G.share(id, 1, 1);
  const n = { gws: { r: 'meridian', v: {}, w: { arena: { s: 1, p: { 0: { goods: sh0 }, 1: { food: sh1 - 1 } }, ph: 0 } } }, log: [] };
  const P = { order: ['arena'], T: { arena: { done: 2, who: [] } } };
  assert.equal(G.raise(n, P, 9).length, 1);
  assert.deepEqual(J(n.log.map(l => l.k + ':' + l.a)), ['gwsr:arena:0']);
  assert.equal(G.land(n), 2);
  assert.equal(G.raise(n, P, 10).length, 0, 'paid once');
  /* at the opening, second place */
  const Q = { order: ['arena'], T: { arena: { done: 25, who: [{ me: false }, { me: true }] } } };
  G.raise(n, Q, 11);
  assert.equal(G.top(n, 'arena'), 2);
  assert.equal(G.land(n), 2 + 15);
  /* a move keeps what was earned */
  G.keep(n); delete n.gws;
  assert.equal(G.land(n), 17);
  assert.equal(G.top(n, 'arena'), 2);
});
