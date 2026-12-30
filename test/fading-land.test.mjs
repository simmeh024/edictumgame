// A lapse takes land from the nation that holds it, and from no other (25 Dec 2026, the first day any land lapsed). A
// fading nation's record keeps every hex it ever claimed, those it has lost since included. When their turn to lapse
// came, the map set aside every claim, conquest and land deal from before that moment, so land its neighbours held went
// blank under them.
// Checked with the game's own territory(), fadePlan() and fadeLost(), cut from its source.
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = k => { const i = src.indexOf('\n' + k) + 1; assert.ok(i > 0, `source has ${k}`); return src.slice(i, src.indexOf('\n', i)); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
const CODE = [line('const STEP='), line('const hlt='), line('function hpush('), line('function hpop('), line('function hexDist('), line('const CORE_HEXES='),
  cut('function awayOf(n){', '/* the moment d of edict time after t'), cut('/* Dormant decay (29 November 2026): a nation now fades', 'function dormSift('),
  cut('const fadeOrderMemo=', '\n/* the whole map’s'.replace('’', "'")), cut('function fadeLost(prev,p){', '\n/* the founder'),
  cut('const CAP_REACH=68', '\nfunction claimOk('), cut('const capClaimsMemo=', '/* The stamp of claim e.'), cut('function grow(list,over,shut){', '\n/* armies and military policies */')].join('\n');

/* an odd-r map of land */
const COLS = 90, ROWS = 40, N = COLS * ROWS, DAY = 864e5, EPOCH = Date.UTC(2026, 10, 30), at = (r, c) => r * COLS + c;
const MAP = (() => {
  const nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(r, c); cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const ds = r & 1 ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = at(rr, cc); });
  }
  return { N, T: new Uint8Array(N).fill(3), nbr, nbrFlat: nbr, cx, cy, COLS, ROWS };
})();

/* the land events of these records, as readConquests gathers them */
const events = ns => ns.flatMap(n => [
  ...(n.claims || []).map(e => ({ c: e.c, t: e.t, o: n.id, src: n.id, claim: true })),
  ...(n.conq || []).map(e => ({ c: e.c, t: e.t, o: n.id, src: n.id, npc: false, w: e.w, d: e.d })),
  ...(n.bx || []).map(e => ({ c: e.c, t: e.t, o: e.to, src: n.id, bx: true, fr: e.fr, wr: false, ci: false }))]).sort((a, b) => a.t - b.t || a.c - b.c);
/* the map of these nations at a moment; me: the nation whose page it is */
function world(now, nations, me = 'me') {
  const list = nations.map(x => ({ id: x.id, me: x.id === me, npc: false, n: { pop: 0, founded: 1, claims: [], conq: [], cities: [], updatedAt: now, ...x } }));
  const S = { db: {}, mode: 'world', uid: me, world: {}, nation: null };
  const ctx = vm.createContext({
    MAP, MAP_COLS: COLS, TERR_AT: null, atlasCache: new Map(), S, HIDN: { w: {} }, RECL: { owner: new Map(), time: new Map() }, DORM: { w: {} }, window: {}, console, myId: () => me,
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } },
    FIX_EPOCH: 1000, SEAL2_AT: 1000, DAY, NPC_SET: new Set(), syncReclaims() {}, cellOf: v => (Number.isInteger(v) ? v : -1), popNow: n => n.pop,
    /* the page's own record is S.nation, as in the game */
    allNations: () => list.map(x => x.me && S.nation ? { ...x, n: { pop: 0, claims: [], conq: [], cities: [], ...S.nation } } : x),
    budgetOf: p => p, weightOf: () => 1, nationColor: () => '#888', claimLand: () => true, warCovers: () => true,
    collectConquests: () => { const v = events(list.map(x => x.me && S.nation ? { id: x.id, ...S.nation } : { ...x.n, id: x.id })); return { list: v, sig: JSON.stringify(v) }; },
    raceKnown: (a, b, t) => t, raceOpen: () => false, raceCK: e => 'c' + e.c, wrShielded: () => false, wrFallsAt: () => [], wrEndsAt: () => [], wrFellOf: () => null, wrSpoilOf: () => null,
  });
  vm.runInContext(vars(CODE), ctx);
  return { ctx, S, T: ctx.territory() };
}
const day = d => EPOCH + d * DAY, who = (T, c) => (T.owner[c] < 0 ? null : T.list[T.owner[c]].id);
const map = (d, ns) => world(day(d), ns).T;

/* Old Fen, last heard from a day before the clock began: Neglected on day 25. X: a hex it has on record */
const T0 = EPOCH - 40 * DAY, H = 36e5, X = at(20, 40), FEN = at(20, 30), NIL = at(20, 52), OSS = at(32, 40);
const fen = x => ({ id: 'fen', name: 'Old Fen', loc: FEN, founded: T0, updatedAt: EPOCH - DAY, claims: [{ c: X, t: T0 + 10 * H }], ...x });
const nil = x => ({ id: 'me', name: 'Nilfgaard', loc: NIL, founded: T0, ...x }), oss = x => ({ id: 'oss', name: 'Oss', loc: OSS, founded: T0, ...x });

test('land a nation claimed first, took in war or bought stays its own when the old holder’s turn to lapse comes', () => {
  const cases = {
    'claimed before the fading nation did': [fen(), nil({ claims: [{ c: X, t: T0 + 5 * H }] })],
    'taken from it in war': [fen(), nil({ conq: [{ c: X, t: T0 + 20 * H, w: 'fen', d: 'fen' }] })],
    'bought from it': [fen({ bx: [{ c: X, t: T0 + 20 * H, fr: 'fen', to: 'me' }] }), nil()],
    'taken from the nation that bought it': [fen({ bx: [{ c: X, t: T0 + 20 * H, fr: 'fen', to: 'oss' }] }), oss(), nil({ conq: [{ c: X, t: T0 + 30 * H, w: 'oss', d: 'oss' }] })],
  };
  for (const [how, ns] of Object.entries(cases)) {
    const a = map(24.9, ns), b = map(25.1, ns);
    assert.equal(who(a, X), 'me', how + ', the day before'); assert.equal(who(b, X), 'me', how + ', the day after');
    assert.equal(b.claimUsed[b.byId.me], a.claimUsed[a.byId.me], 'its land credits are where they were: ' + how);
    assert.ok(!b.fade.lap.has(X), 'no lapse is told of a hex the fading nation did not hold: ' + how);
    assert.equal(b.occ[X], a.occ[X], 'land taken in war stays that: ' + how);
  }
});

test('what the fading nation still held does lapse, and is free for a claim made since, not for one made before', () => {
  assert.equal(who(map(24.9, [fen(), nil()]), X), 'fen');
  const T = map(25.1, [fen(), nil()]);
  assert.equal(who(T, X), null); assert.deepEqual({ ...T.fade.lap.get(X) }, { id: 'fen', t: day(25) });
  assert.equal(who(map(25.5, [fen(), nil({ claims: [{ c: X, t: day(24) }] })]), X), null, 'a claim made while it was held never counts');
  assert.equal(who(map(25.5, [fen(), nil({ claims: [{ c: X, t: day(25.2) }] })]), X), 'me');
  /* a hex that changed hands before: taken from the fading nation, and taken back by it */
  const back = [fen({ conq: [{ c: X, t: T0 + 30 * H, w: 'oss', d: 'oss' }] }), oss({ conq: [{ c: X, t: T0 + 20 * H, w: 'fen', d: 'fen' }] })];
  assert.equal(who(map(24.9, [...back, nil()]), X), 'fen'); assert.equal(who(map(25.1, [...back, nil()]), X), null, 'its own again when it lapsed');
  const Z = map(25.5, [...back, nil({ claims: [{ c: X, t: day(25.2) }] })]); assert.equal(who(Z, X), 'me'); assert.equal(Z.claimUsed[Z.byId.me], 1);
  assert.equal(who(map(25.5, [...back, nil({ claims: [{ c: X, t: day(24) }] })]), X), null);
  /* and a hex claimed since can be taken in war from the nation that claimed it */
  assert.equal(who(map(26, [fen(), nil({ claims: [{ c: X, t: day(25.2) }] }), oss({ conq: [{ c: X, t: day(25.6), w: 'me', d: 'me' }] })]), X), 'oss');
});

test('a hex the fading nation had taken in war goes back to the nation it was taken from', () => {
  const ns = [fen({ claims: [], conq: [{ c: X, t: T0 + 20 * H, w: 'me', d: 'me' }] }), nil({ claims: [{ c: X, t: T0 + 5 * H }] })];
  const a = map(24.9, ns), b = map(25.1, ns);
  assert.equal(who(a, X), 'fen'); assert.equal(who(b, X), 'me'); assert.equal(b.occ[X], 0); assert.equal(b.lost[b.byId.me], 0);
});

test('a hex taken over without a war stays the taker’s, before its turn to lapse, after it, and once the old holder is back', () => {
  for (const [t, d] of [[25.05, 25.1], [25.05, 30]]) assert.equal(who(map(d, [fen(), nil({ conq: [{ c: X, t: day(t), w: '~fade', d: 'fen' }] })]), X), 'me');
  const more = Array.from({ length: 70 }, (_, k) => ({ c: at(2 + Math.floor(k / 35), 20 + k % 35), t: T0 + 10 * H })), ns = [fen({ claims: [{ c: X, t: T0 + 10 * H }, ...more] }), nil({ conq: [{ c: X, t: day(25.5), w: '~fade', d: 'fen' }] })];
  assert.equal(who(map(26, ns), X), 'me', 'taken over before it lapsed'); assert.equal(who(map(49, ns), X), 'me', 'and after its turn came');
});

test('two fading nations with one hex on record: it goes when its holder’s turn comes, not the other’s', () => {
  const late = oss({ updatedAt: day(5), claims: [{ c: X, t: T0 + 5 * H }] });
  for (const ns of [[fen(), late], [late, fen()]]) { assert.equal(who(map(26, ns), X), 'oss'); assert.equal(who(map(30.1, ns), X), null); }
});

test('whatever the claims, wars and deals: a lapse changes no hex but the ones the fading nation held', () => {
  let seed = 7; const rnd = k => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0, (seed >>> 8) % k);
  let gone = 0, kept = 0;
  for (let game = 0; game < 12; game++) {
    const ns = [fen({ claims: [] }), nil(), oss()].map(n => ({ claims: [], conq: [], bx: [], ...n })), ids = ns.map(n => n.id), cells = Array.from({ length: 120 }, () => at(13 + rnd(14), 33 + rnd(14)));
    /* the hexes each holds as it plays: a claim on free land or a late one on taken land, a conquest, a deal */
    const own = new Map();
    for (let k = 0; k < 420; k++) {
      const c = cells[rnd(cells.length)], n = ns[rnd(3)], t = T0 + (k + 1) * 2 * H, h = own.get(c), kind = rnd(4);
      if (kind < 2) { if (!n.claims.some(e => e.c === c)) n.claims.push({ c, t }); if (!h) own.set(c, n.id); }
      else if (kind === 2 && h && h !== n.id) { n.conq.push({ c, t, w: h, d: h }); own.set(c, n.id); }
      else if (kind === 3 && h === n.id) { const to = ids.filter(x => x !== h)[rnd(2)]; n.bx.push({ c, t, fr: h, to }); own.set(c, to); }
    }
    const a = map(24.9, ns), b = map(49.9, ns);
    for (let c = 0; c < N; c++) {
      const x = who(a, c), y = who(b, c);
      if (x !== y) { assert.equal(x, 'fen', `game ${game}: hex ${c} went from ${x} to ${y}`); assert.ok(b.fade.lap.has(c)); gone++; }
      else if (x && x !== 'fen' && cells.includes(c)) kept++;
    }
    for (const [c, L] of b.fade.lap) assert.equal(who(a, c), L.id, 'only what it held is said to have lapsed');
    assert.equal(b.owner.reduce((s, o) => s + (o === b.byId.me), 0), b.count[b.byId.me]);
  }
  assert.ok(gone > 60 && kept > 300, `the games had both: ${gone} lapsed, ${kept} kept`);
});

test('the fading nation comes back: what lapsed leaves its record, and land it had lost before stays with its holder', () => {
  const A = at(18, 41), B = at(22, 41), C = at(20, 42), D = at(17, 40), t = T0 + 10 * H;
  const old = fen({ claims: [X, A, B, C, D].map(c => ({ c, t })), bx: [{ c: A, t: t + H, fr: 'fen', to: 'me' }] });
  const mine = nil({ claims: [{ c: B, t: t - H }], conq: [{ c: C, t: t + H, w: 'fen', d: 'fen' }, { c: D, t: day(25.5), w: '~fade', d: 'fen' }] });
  const now = day(40), W = world(now, [old, mine], 'fen'), { ctx, S } = W, back = { ...old, updatedAt: now };
  S.nation = back;
  const lost = [...ctx.fadeLost({ ...old }, ctx.fadePlan(old, FEN, now))];
  assert.equal(S.nation, back, 'the page has its own record back');
  assert.deepEqual(lost.sort((a, b) => a - b), [D, X].sort((a, b) => a - b), 'the hex that lapsed and the one a neighbour took over');
  const L = new Set(lost), after = map(40, [{ ...back, claims: old.claims.filter(e => !L.has(e.c)) }, mine]);
  for (const c of [A, B, C, D]) assert.equal(who(after, c), 'me'); assert.equal(who(after, X), null);
});
