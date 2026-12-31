// Land taken in war from a nation that has gone to sleep since stays with the nation that took it (30 December 2026, the
// day the first nations slept; bug report, The Wandering Isles). A sleeper leaves the map with all it held, so a
// conquest from it found nobody to take the hex from and was passed over: some 1,980 hexes of 29 nations went blank.
// Checked with the game's own territory(), sleptWins(), warCovers() and the clock of the long sleep, cut from its source.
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
  cut('function awayOf(n){', '/* the moment d of edict time after t'), cut('/* Dormant decay (29 November 2026): a nation now fades', '/* a record can doze off between snapshots'),
  cut('const fadeOrderMemo=', "\n/* the whole map's"), cut('const CAP_REACH=68', '\nfunction claimOk('), cut('const capClaimsMemo=', '/* The stamp of claim e.'),
  cut('function warCovers(a,b,t){', '\nfunction protectedNow('), line('function dormFind('), line('function dormRec('), cut('function grow(list,over,shut){', '\n/* armies and military policies */')].join('\n');

/* an odd-r map of land */
const COLS = 90, ROWS = 40, N = COLS * ROWS, DAY = 864e5, H = 36e5, EPOCH = Date.UTC(2026, 10, 30), at = (r, c) => r * COLS + c;
const MAP = (() => {
  const nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(r, c); cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const ds = r & 1 ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = at(rr, cc); });
  }
  return { N, T: new Uint8Array(N).fill(3), nbr, nbrFlat: nbr, cx, cy, COLS, ROWS };
})();
const same = (a, b) => a.t - b.t || (a.src < b.src ? -1 : a.src > b.src ? 1 : 0) || a.c - b.c;

/* the region as the page of the nation "me" has it at a moment: its records, the sleepers sifted out by the game's clock */
function world(now, nations, over = {}) {
  const w = Object.fromEntries(nations.map(x => [x.id, { pop: 0, founded: 1, claims: [], conq: [], bx: [], cities: [], wars: {}, updatedAt: now, ...x }]));
  const S = { db: {}, mode: 'world', uid: 'me', world: {}, nation: w.me || null };
  let ctx = null;
  const recs = () => [...(S.nation ? [['me', S.nation]] : []), ...Object.entries(S.world).filter(([id]) => id !== 'me')];
  const given = (id, n) => n.bx.map(e => ({ c: e.c, t: e.t, o: e.to, src: id, bx: true, fr: e.fr, wr: e.wr === 1, ci: e.ci === 1 }));
  ctx = vm.createContext({
    MAP, MAP_COLS: COLS, TERR_AT: null, atlasCache: new Map(), S, HIDN: { w: {} }, RECL: { owner: new Map(), time: new Map() }, window: {}, console, performance, myId: () => 'me',
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } },
    FIX_EPOCH: 1000, SEAL2_AT: 1000, DAY, NPC_SET: new Set(), syncReclaims() {}, cellOf: v => (Number.isInteger(v) ? v : -1), popNow: n => n.pop, sealed: (id, e) => !e.forged,
    docOf: id => (id === 'me' ? S.nation : S.world[id]) || null, hidDoc: () => null, allNations: () => recs().map(([id, n]) => ({ id, me: id === 'me', npc: false, n })),
    budgetOf: p => p, weightOf: () => 1, nationColor: () => '#888', claimLand: () => true,
    /* the land entries, as readConquests gathers them */
    collectConquests: () => { const v = recs().flatMap(([id, n]) => [
      ...n.claims.map(e => ({ c: e.c, t: e.t, o: id, src: id, claim: true })), ...n.conq.filter(e => !e.forged).map(e => ({ c: e.c, t: e.t, o: id, src: id, npc: false, w: e.w, d: e.d })),
      ...given(id, n)]).concat(Object.entries(ctx.DORM.w).flatMap(([id, n]) => given(id, n))).sort(same); return { list: v, sig: JSON.stringify(v) }; },
    raceKnown: (a, b, t) => t, raceOpen: () => false, raceCK: e => 'c' + e.c, wrShielded: () => false, wrFallsAt: () => [], wrEndsAt: () => [], wrFellOf: () => null, wrSpoilOf: () => null, gsCapAt: () => 1e9, ...over,
  });
  vm.runInContext(vars(CODE), ctx);
  const all = { ...w }; ctx.dormSift(all, null); S.world = all;
  return { ctx, S, T: ctx.territory(), asleep: Object.keys(ctx.DORM.w) };
}
const day = d => EPOCH + d * DAY, who = (T, c) => (T.owner[c] < 0 ? null : T.list[T.owner[c]].id), map = (d, ns, over) => world(day(d), ns, over).T;

/* what the page of a sleeper saves when it wakes (dormWake), at a moment: its land gone, and what it keeps of it */
function woken(now, id, nations) {
  const W = world(now, nations), n = W.ctx.DORM.w[id], k = JSON.parse(JSON.stringify(W.ctx.sleptKeep(n, id)));
  return { ...n, updatedAt: now, loc: null, claims: [], conq: [], cities: [], bx: k.bx, dorm: [...(n.dorm || []), { a: n.updatedAt, b: now, c: n.loc, z: W.ctx.dozeAt(n), w: k.w }] };
}

/* Old Fen, played for an hour on the clock's first day, sleeps 30 days later. X: a hex it had claimed */
const T0 = EPOCH - 10 * DAY, X = at(20, 40), FEN = at(20, 30), ISLES = at(20, 52), OSS = at(32, 40), Y = at(20, 31);
const fen = x => ({ id: 'fen', name: 'Old Fen', loc: FEN, founded: EPOCH, updatedAt: EPOCH + H, claims: [{ c: X, t: EPOCH + H / 2 }], ...x });
const war = { fen: { t: day(1) } };
const isles = x => ({ id: 'me', name: 'The Wandering Isles', loc: ISLES, founded: T0, wars: war, ...x }), oss = x => ({ id: 'oss', name: 'Oss', loc: OSS, founded: T0, ...x });
const took = (c = X, t = day(2), x) => ({ c, t, w: 'fen', d: 'fen', ...x }), BEFORE = 29.9, AFTER = 30.2;

test('land taken in war stays with the nation that took it when the nation it was taken from falls asleep', () => {
  const ns = [fen(), isles({ conq: [took(), took(Y)] })], a = world(day(BEFORE), ns), b = world(day(AFTER), ns);
  assert.deepEqual(a.asleep, []); assert.deepEqual(b.asleep, ['fen']); assert.equal(b.T.byId.fen, undefined, 'the sleeper is off the map');
  for (const c of [X, Y]) for (const { T } of [a, b]) { assert.equal(who(T, c), 'me'); assert.equal(T.occ[c], 1, 'as land taken in war'); }
  assert.equal(b.T.count[b.T.byId.me], a.T.count[a.T.byId.me]); assert.equal(b.T.orig[X], -1, 'there is nobody on the map to hand it back to');
  assert.equal(who(b.T, FEN), null, 'the rest of its land is free');
});

test('the war that covered it may have ended since, been declared by the sleeper, or have been an ally’s', () => {
  const past = { wars: {}, wh: [{ w: 'fen', a: day(1), b: day(25) }] };
  assert.equal(who(map(AFTER, [fen(), isles({ ...past, conq: [took()] })]), X), 'me', 'ended as it fell silent (n.wh)');
  assert.equal(who(map(AFTER, [fen({ wars: { me: { t: day(1) } } }), isles({ wars: {}, conq: [took()] })]), X), 'me', 'the sleeper’s own record tells of it');
  assert.equal(who(map(AFTER, [fen(), oss({ wars: war }), isles({ wars: {}, conq: [took(X, day(2), { w: 'oss' })] })]), X), 'me', 'fought for an ally');
  assert.equal(who(map(AFTER, [fen(), isles({ wars: {}, conq: [took(X, day(2), { w: '~abandoned' })] })]), X), 'me', 'a landing on a coast left unplayed');
  assert.equal(who(map(AFTER, [fen(), isles({ wars: {}, conq: [took()] })]), X), null, 'no war at all');
  assert.equal(who(map(AFTER, [fen(), isles({ wars: { fen: { t: day(3) } }, conq: [took()] })]), X), null, 'a war begun later');
  assert.equal(who(map(AFTER, [fen({ founded: day(2.5), updatedAt: day(2.6), claims: [] }), isles({ conq: [took()] })]), X), null, 'a nation founded since');
  /* land taken from a nation still awake, in a war for an ally that sleeps now */
  assert.equal(who(map(AFTER, [fen(), oss({ claims: [{ c: X + 2, t: T0 + H }] }), isles({ conq: [{ c: X + 2, t: day(2), w: 'fen', d: 'oss' }] })]), X + 2), 'me');
});

test('claimed again while it was blank, it costs its captor no land credit', () => {
  const ns = [fen(), isles({ conq: [took(), took(Y)], claims: [{ c: X, t: day(30.1) }, { c: at(20, 48), t: T0 + H }] })], T = map(AFTER, ns);
  assert.equal(who(T, X), 'me'); assert.equal(who(T, Y), 'me'); assert.equal(who(T, at(20, 48)), 'me'); assert.equal(T.claimUsed[T.byId.me], 1, 'only the other claim is paid for'); assert.ok(T.again.has(X) && T.again.size === 1);
  /* a claim beside the sleeper’s capital never counted: the hex had to be won, and is still land taken in war */
  const near = [fen(), isles({ conq: [took(Y)], claims: [{ c: Y, t: day(1.2) }] })], B = map(BEFORE, near), A = map(AFTER, near);
  for (const M of [B, A]) { assert.equal(who(M, Y), 'me'); assert.equal(M.occ[Y], 1); assert.equal(M.claimUsed[M.byId.me], 0); }
  /* nor when it had won it from the nation that took it from the sleeper */
  const V = map(AFTER, [fen(), oss({ conq: [took(X, day(2))], wars: war }), isles({ wars: { oss: { t: day(3) } }, conq: [{ c: X, t: day(4), w: 'oss', d: 'oss' }], claims: [{ c: X, t: day(30.1) }] })]);
  assert.equal(who(V, X), 'me'); assert.equal(V.claimUsed[V.byId.me], 0);
  /* and when the captor fades in its turn, the credits it has out never go below nought */
  const F = map(56, [fen(), oss(), isles({ updatedAt: day(30.15), conq: [took()], claims: [{ c: X, t: day(30.1) }] })].map(n => (n.id === 'me' ? { ...n, id: 'isl' } : n)));
  assert.ok(F.claimUsed[F.byId.isl] >= 0);
});

test('a claim another nation makes once the hex lies open counts; one it made while the hex was held does not start to', () => {
  const T = map(AFTER, [fen(), isles({ conq: [took(), took(Y)] }), oss({ claims: [{ c: X, t: day(30.1) }] })]);
  assert.equal(who(T, X), 'oss'); assert.equal(who(T, Y), 'me'); assert.equal(T.claimUsed[T.byId.oss], 1);
  const D = map(AFTER, [fen(), isles({ conq: [took()] }), oss({ claims: [{ c: X, t: day(1.5) }] })]);
  assert.equal(who(D, X), 'me'); assert.equal(D.claimUsed[D.byId.oss], 0);
  assert.equal(who(map(AFTER, [fen(), isles({ conq: [took()] }), oss({ claims: [{ c: X, t: day(9) }] })]), X), 'me', 'nor one made while the captor held it, before the sleep');
});

test('a hex the sleeper had back before it slept goes with it', () => {
  assert.equal(who(map(AFTER, [fen({ conq: [{ c: X, t: day(0.03), w: 'me', d: 'me' }] }), isles({ conq: [took(X, day(0.02))], wars: { fen: { t: day(0.01) } } })]), X), null, 'won back');
  assert.equal(who(map(AFTER, [fen(), isles({ conq: [took()], bx: [{ c: X, t: day(3), fr: 'me', to: 'fen', wr: 1 }] })]), X), null, 'handed back');
  assert.equal(who(map(AFTER, [fen(), isles({ conq: [took(), took(X, day(5))], bx: [{ c: X, t: day(3), fr: 'me', to: 'fen', wr: 1 }] })]), X), 'me', 'handed back and taken again');
});

test('what happened to the hex after the conquest still happens', () => {
  const again = { conq: [{ c: X, t: day(4), w: 'me', d: 'me' }], wars: { me: { t: day(3) } } };
  assert.equal(who(map(AFTER, [fen(), isles({ conq: [took()] }), oss(again)]), X), 'oss', 'taken from the captor');
  const T = map(AFTER, [fen(), isles({ conq: [took()], bx: [{ c: X, t: day(3), fr: 'me', to: 'oss', wr: 1 }] }), oss()]);
  assert.equal(who(T, X), 'oss', 'handed to an ally'); assert.equal(T.occ[X], 1);
  assert.equal(who(map(AFTER, [fen({ claims: [], conq: [{ c: X, t: EPOCH + H, w: 'oss', d: 'oss' }] }), oss({ claims: [{ c: X, t: T0 + H }] }), isles({ conq: [took()] })]), X), 'me', 'the sleeper had taken it from a nation still here');
  assert.equal(who(map(AFTER, [fen({ claims: [] }), oss({ claims: [{ c: X, t: T0 + H }], bx: [{ c: X, t: EPOCH + H, fr: 'oss', to: 'fen' }] }), isles({ conq: [took()] })]), X), 'me', 'or bought it from one');
  /* a conquest that names the sleeper on another nation's land takes nothing: no record says the sleeper held it */
  const Z = at(26, 40), F = map(AFTER, [fen(), oss({ claims: [{ c: Z, t: T0 + H }] }), isles({ conq: [took(Z), took(at(31, 40))] })]);
  assert.equal(who(F, Z), 'oss'); assert.equal(who(F, at(31, 40)), 'oss', 'nor its core');
  assert.equal(who(map(AFTER, [fen(), isles({ conq: [took(X, day(2), { forged: 1 })] })]), X), null, 'a seal the referee did not make');
});

test('a neighbour whose own land spreads where the sleeper was grows round what was taken there, and ends no smaller', () => {
  const near = at(20, 34), hexes = M => { let k = 0; for (let c = 0; c < N; c++) if (who(M, c) === 'oss') k++; return k; };
  const one = fen({ claims: [] }), beside = oss({ loc: near }), P = map(BEFORE, [one, isles({ loc: OSS }), beside]);
  /* Fen’s own land nearest to Oss, where Oss’s core grows once Fen is gone */
  const edge = []; for (let c = 0; c < N; c++) if (who(P, c) === 'fen') edge.push(c);
  const grown = map(AFTER, [one, isles({ loc: OSS }), beside]), lost = edge.filter(c => who(grown, c) === 'oss');
  assert.ok(lost.length > 0, 'Oss grows over land Fen left');
  const ns = [one, isles({ loc: OSS, conq: lost.map((c, i) => took(c, day(2) + i * 1000)) }), beside], B = map(BEFORE, ns), A = map(AFTER, ns);
  for (const c of lost) { assert.equal(who(B, c), 'me'); assert.equal(who(A, c), 'me'); }
  assert.equal(hexes(A), hexes(B));
});

test('the sleeper wakes: its land begins anew, and what was taken from it before stays taken', () => {
  const woken = fen({ claims: [], loc: null, updatedAt: day(31), dorm: [{ a: EPOCH + H, b: day(31), c: FEN }] }), mine = isles({ conq: [took(), took(Y)], wars: {}, wh: [{ w: 'fen', a: day(1), b: day(30) }] });
  const T = map(31.5, [woken, mine]); assert.equal(who(T, X), 'me'); assert.equal(who(T, Y), 'me');
  const S = map(31.5, [{ ...woken, loc: at(10, 30) }, mine]); assert.equal(who(S, X), 'me', 'and once it has settled again'); assert.equal(who(S, at(10, 30)), 'fen');
  /* a war after it woke is like any other: what it wins back is its own */
  const W = map(33, [{ ...woken, loc: at(20, 36), conq: [{ c: X, t: day(32), w: 'me', d: 'me' }], wars: { me: { t: day(31.2) } } }, mine]); assert.equal(who(W, X), 'fen');
});

/* ── land sold or handed over (31 December 2026) ── */
const sold = (c = X, t = day(2), x) => ({ c, t, fr: 'fen', to: 'me', ...x });

test('land bought or received from a nation stays with its new holder when the seller falls asleep, and when it wakes', () => {
  const ns = [fen({ bx: [sold(), sold(Y, day(3))] }), isles({ wars: {} })], B = map(BEFORE, ns), A = map(AFTER, ns);
  for (const T of [B, A]) for (const c of [X, Y]) { assert.equal(who(T, c), 'me'); assert.equal(T.occ[c], 0, 'its own land, not land taken in war'); }
  assert.equal(A.claimUsed[A.byId.me], 0, 'at no land credit');
  assert.equal(who(map(AFTER, [fen(), isles()]), X), null, 'what it did not sell is free');
  const up = woken(day(31), 'fen', ns), W = map(33, [{ ...up, loc: at(8, 10), updatedAt: day(33) }, ns[1]]);
  assert.equal(who(W, X), 'me'); assert.equal(who(W, Y), 'me'); assert.equal(who(W, at(8, 10)), 'fen');
  /* and when it sleeps a second time, what it sold in its first life is still sold */
  const Z = at(8, 12), two = [{ ...up, loc: at(8, 10), updatedAt: day(33), claims: [{ c: Z, t: day(32) }], bx: [...up.bx, sold(Z, day(33) - 1000)] }, ns[1]];
  const S2 = map(84, [two[0], { ...ns[1], updatedAt: day(84) }]);
  assert.equal(S2.byId.fen, undefined); for (const c of [X, Y, Z]) assert.equal(who(S2, c), 'me');
});

test('sold on, given back, won or lapsed since: what happened to sold land after the sale still counts', () => {
  const me = x => isles({ wars: {}, ...x });
  assert.equal(who(map(AFTER, [fen({ bx: [sold()] }), me({ bx: [{ c: X, t: day(5), fr: 'me', to: 'oss' }] }), oss()]), X), 'oss', 'sold on');
  assert.equal(who(map(AFTER, [fen({ bx: [sold()] }), me({ bx: [{ c: X, t: EPOCH + H * 50, fr: 'me', to: 'fen' }] })]), X), null, 'given back, and gone with the sleeper');
  assert.equal(who(map(AFTER, [fen({ bx: [sold()] }), me(), oss({ wars: { me: { t: day(3) } }, conq: [{ c: X, t: day(4), w: 'me', d: 'me' }] })]), X), 'oss', 'won from the buyer');
  assert.equal(who(map(AFTER, [fen({ claims: [], conq: [{ c: X, t: EPOCH + H, w: 'oss', d: 'oss' }], bx: [sold()] }), oss({ claims: [{ c: X, t: T0 + H }] }), me()]), X), 'me', 'the seller had won it from a nation still here');
  assert.equal(who(map(AFTER, [fen({ bx: [sold(X, day(2), { to: 'bee' })] }), { id: 'bee', loc: at(8, 40), founded: EPOCH, updatedAt: day(0.2), bx: [{ c: X, t: day(4), fr: 'bee', to: 'me' }] }, me()]), X), 'me', 'by way of a second sleeper');
  assert.equal(who(map(AFTER, [fen({ bx: [sold(at(26, 40))] }), oss({ claims: [{ c: at(26, 40), t: T0 + H }] }), me()]), at(26, 40)), 'oss', 'nobody sells another nation’s land');
  assert.equal(who(map(AFTER, [fen(), me({ bx: [sold()] })]), X), null, 'only the seller’s own record says it sold');
  assert.equal(who(map(AFTER, [fen({ claims: [], bx: [sold()] }), me()]), X), null, 'nor land it never held');
  assert.equal(who(map(AFTER, [fen({ claims: [], bx: [sold(Y)] }), me()]), Y), 'me', 'its heartland it did');
  /* a neighbour’s older claim, made while the seller held the hex, does not start to count */
  assert.equal(who(map(AFTER, [fen({ bx: [sold()] }), me(), oss({ claims: [{ c: X, t: day(1) }] })]), X), 'me');
  /* it lapsed from its new holder, a neglected nation, and another claimed it: that one keeps it when the seller sleeps */
  const far = at(20, 40), idle = { id: 'idle', loc: at(20, 60), founded: T0, updatedAt: day(1), claims: [{ c: far, t: day(0.5) }] };
  const ns = [fen({ updatedAt: day(0.04), bx: [sold(far, day(0.04) - 1000, { to: 'idle' })] }), idle, me({ claims: [{ c: far, t: day(27.5) }] })];
  assert.equal(who(map(29, ns), far), 'me'); assert.equal(who(map(AFTER, ns), far), 'me');
});

test('a city sold with its hex, and land won in war and handed to an ally, stay land taken in war', () => {
  const C = map(AFTER, [fen({ bx: [sold(X, day(2), { ci: 1 })] }), isles({ wars: {} })]);
  assert.equal(who(C, X), 'me'); assert.equal(C.occ[X], 1); assert.equal(C.orig[X], -1); assert.equal(C.tk[X], day(2));
  const ns = [fen({ claims: [], wars: { oss: { t: 1 } }, conq: [{ c: X, t: EPOCH + H, w: 'oss', d: 'oss' }], bx: [sold(X, day(2), { wr: 1 })] }), oss({ claims: [{ c: X, t: T0 + H }] }), isles({ wars: {} })];
  for (const T of [map(BEFORE, ns), map(AFTER, ns)]) { assert.equal(who(T, X), 'me'); assert.equal(T.occ[X], 1); assert.equal(T.list[T.orig[X]].id, 'oss', 'the nation that lost it may still ask for it'); }
});

test('land won from a nation stays won when that nation moves to another region or is deleted', () => {
  const T = map(5, [isles({ conq: [took()] }), oss()]); assert.equal(who(T, X), 'me'); assert.equal(T.occ[X], 1);
  assert.equal(who(map(5, [isles({ conq: [took()] }), oss({ claims: [{ c: X, t: day(4) }] })]), X), 'oss', 'not over the claim of a nation that is here');
  assert.equal(who(map(5, [isles({ conq: [took()] }), fen({ claims: [], loc: at(8, 10), updatedAt: day(4) })]), X), null, 'nor from one that is here and does not hold it');
  assert.equal(who(map(5, [isles({ conq: [took(X, day(2), { d: 'npc-x', w: 'npc-x' })] })]), X), null);
});

test('the page of a region with a story of its own: its copies of the land entries are read once, and closed hexes stay closed', () => {
  const W = world(day(AFTER), [fen(), isles({ conq: [took()] })]), ev = W.ctx.collectConquests(); ev.rd = ev;
  assert.equal(W.ctx.sleptWins({ ...ev, list: ev.list.slice() }), W.ctx.sleptWins({ ...ev }), 'the same reading for a copy');
  const wraps = src.split('\n').filter(l => /^grow=\(f=>function\(/.test(l)); assert.ok(wraps.length >= 2);
  for (const l of wraps) assert.ok(l.startsWith('grow=(f=>function(list,over,shut){'), l.slice(0, 60));
  for (const m of src.matchAll(/\ngrow=\(f=>[\s\S]*?\n\}\)\(grow\);/g)) for (const c of m[0].matchAll(/f\.call\(this,(.*)\);/g)) assert.ok(c[1].endsWith(',shut'), c[0].slice(0, 90));
  /* readConquests itself: a sleeper’s hand-overs, not its claims or conquests */
  const own = cut('const recStamp=', '/* a number for the land entries'), ctx = vm.createContext({ S: { mode: 'world', uid: 'me', world: { me: { bx: [] } }, nation: null, db: {} }, HIDN: { w: {} }, REF: { ok: new Map() }, RACE: { rev: 0, t: new Map() }, myId: () => 'me', sealed: () => true, recRev: 0,
    landSig: l => l.length, dormNow: () => ctx.asleep, asleep: { fen: { claims: [{ c: 1, t: 1 }], conq: [{ c: 2, t: 2, d: 'x' }], bx: [{ c: 3, t: 3, fr: 'fen', to: 'me', ci: 1 }] } } });
  vm.runInContext(vars(own), ctx); const r = vm.runInContext('collectConquests(null)', ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(r.list)), [{ c: 3, t: 3, o: 'me', src: 'fen', bx: true, fr: 'fen', wr: false, ci: true }]); assert.equal(r.rd, r);
  ctx.asleep = {}; assert.equal(vm.runInContext('collectConquests(null)', ctx).list.length, 0, 'read again when a nation falls asleep');
});

test('a record keeps what waking left in it', () => {
  const hook = cut('NORM_HOOKS.push((n,d)=>{\n  if(!Array.isArray(d.dorm))return;', '\n});') + '\n});', H0 = [], c = vm.createContext({ NORM_HOOKS: H0, DORM_KEEP: 12, SLEPT_KEEP: 4000, Date });
  vm.runInContext(hook, c); const n = {}, e = { a: 1000, b: 9000, c: 5, z: 8000, w: [[5, 0, 700], [6, 900], ['x', 1], [7]] };
  H0[0](n, { dorm: [e] }); assert.deepEqual(JSON.parse(JSON.stringify(n.dorm)), [{ a: 1000, b: 9000, c: 5, z: 8000, w: [[5, 0, 700], [6, 900]] }]);
  assert.ok(src.includes('n.bx=kept.bx;'), 'waking keeps what the nation gave away');
});

test('whatever the claims, wars and hand-overs: a nation falling asleep changes no hex another nation holds', () => {
  let seed = 11; const rnd = k => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0, (seed >>> 8) % k);
  let kept = 0, blank = 0, moved = 0;
  for (let game = 0; game < 16; game++) {
    const pair = { me: { oss: { t: 1 }, fen: { t: 1 } }, oss: { fen: { t: 1 } }, fen: {} }, ns = [fen({ claims: [] }), isles(), oss()].map(n => ({ claims: [], conq: [], bx: [], ...n, founded: 1, wars: pair[n.id] })), ids = ns.map(n => n.id);
    const cells = Array.from({ length: 120 }, () => at(13 + rnd(14), 36 + rnd(12))), own = new Map(), span = (2 * DAY) / 420;
    /* all of it in the two days before Fen's last save, a claim on a held hex (which never counts) among it */
    for (let k = 0; k < 420; k++) {
      const c = cells[rnd(cells.length)], n = ns[rnd(3)], t = Math.round(EPOCH - 2 * DAY + (k + 1) * span), h = own.get(c), kind = rnd(4);
      if (kind < 2) { if (!n.claims.some(e => e.c === c)) n.claims.push({ c, t }); if (!h) own.set(c, n.id); }
      else if (kind === 2 && h && h !== n.id) { n.conq.push({ c, t, w: h, d: h }); own.set(c, n.id); }
      else if (kind === 3 && h === n.id) { const to = ids.filter(x => x !== h)[rnd(2)]; n.bx.push({ c, t, fr: h, to }); own.set(c, to); }
    }
    ns[0].founded = EPOCH - 2 * DAY; ns[0].updatedAt = EPOCH;
    /* before: a moment before Fen’s outer land begins to lapse (day 25); after: asleep */
    const seen = ns.map(n => (n.id === 'fen' ? n : { ...n, updatedAt: day(24) })), a = world(day(24.9), seen), b = world(day(30.1), seen), old = world(day(30.1), seen);
    old.ctx.sleptWins = () => old.ctx.SLEPT0; old.ctx.terrCache.clear(); const O = old.ctx.territory();
    assert.deepEqual(b.asleep, ['fen']);
    /* and after Fen has woken: its land is not back, and nobody else’s has moved */
    const w = world(day(30.6), [{ ...woken(day(30.5), 'fen', seen), loc: at(4, 4) }, ...seen.slice(1)]);
    for (const c of new Set(cells)) {
      const x = who(a.T, c), y = who(b.T, c), z = who(O, c);
      assert.equal(x, own.get(c) || x, 'the game played is the map');
      if (x && x !== 'fen') { assert.equal(y, x, `game ${game}: hex ${c} of ${x} went to ${y}`); assert.equal(who(w.T, c), x, `game ${game}: hex ${c} of ${x} went to ${who(w.T, c)} when Fen woke`); if (b.T.occ[c] !== a.T.occ[c]) assert.ok(b.T.occ[c] === 0 && ns.find(n => n.id === x).claims.some(e => e.c === c) || seen.some(n => n.bx.some(e => e.c === c && e.to === x)), `game ${game}: hex ${c}, land taken in war stays that, unless its own claim on it is the older, or it was given it before it lost it and won it back`); kept++; if (z !== x) { z ? moved++ : blank++; } }
      else if (x === 'fen') assert.ok(y === null || y === z, `game ${game}: hex ${c}, the sleeper's own, went to ${y}`);
    }
  }
  assert.ok(kept > 600 && blank > 30 && moved > 40, `${kept} kept; without the rule ${blank} blank and ${moved} with another nation`);
});
