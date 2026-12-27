// Moving a province's seat moves no border (bug VIT-2PIWS, 26 December 2026: "I don't think moving the seat of a province
// should change its borders automatically, because it makes moving province seats really difficult when it says some other
// random province would be cut in two for no reason"). Every border used to be drawn again from the seat's new place, so
// land changed hands and the move was refused when any province, however far off, would have been cut. Now the place the
// seat left stays as an old seat, which the borders are drawn from until it is removed. Reopened the same day ("same issue
// with removing old seats", "same with making new prefectures"): a new province divides only the one it is founded in, and
// old seats can always be removed, after a plan that says who gains and who loses land (prvDropPlan).
// The province code runs here as written, on made-up nations with a ragged coast, lakes and an island.
//   node --test test/province-seat-move.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, 'found ' + a); return src.slice(i, j); };
const COLS = 34, ROWS = 22, N = COLS * ROWS, at = (c, r) => r * COLS + c, plain = o => JSON.parse(JSON.stringify(o));
const rand = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CODE = [src.match(/const clamp = \(v,a,b\) => [^\n]*/)[0], src.match(/function hexDist\(a,b\)\{[^\n]*/)[0],
  cut('function landPatches(', 'function releaseClaims('), cut('const PRV_TERMS=', '/* ── names in the flavour of the nation'),
  cut('/* ── checks ── */', 'function prvRename('), 'globalThis.G={PRV,prvNorm,prvEdit,prvAdd,prvSeat,prvMerge,prvMoveHex,prvMoveIsle,prvDropOld,prvDropPlan,prvNatWith,prvOld,prvPieces,prvCheck};'].join('\n');
const script = new vm.Script(CODE);
const NBR = new Int32Array(N * 6).fill(-1), CX = new Float32Array(N), CY = new Float32Array(N);
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const i = at(c, r), odd = r & 1;
  (odd ? [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]] : [[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]])
    .forEach(([dc, dr], k) => { const x = c + dc, y = r + dr; if (x >= 0 && x < COLS && y >= 0 && y < ROWS) NBR[i * 6 + k] = at(x, y); });
  CX[i] = c * 17.3 + (odd ? 8.66 : 0); CY[i] = r * 15;
}

/* a nation on LAND with these divisions: [id, name, seat] */
function game(LAND, divs, x = {}) {
  const T = new Uint8Array(N), owner = new Int16Array(N).fill(-1); for (const c of LAND) { T[c] = 2; owner[c] = 0; }
  const n = { name: 'Wildach', seed: 's', reg: 'r', cities: [], infra: [], log: [], prov: { on: 1, term: 'p', l: divs.map(([id, nm, s]) => ({ id, nm, s })), x, q: Math.max(...divs.map(d => d[0])), r: 'r' } };
  const mk = own => ({ owner: own, byId: { me: 0 }, list: [{ id: 'me', n: ctx ? ctx.S.nation : n, cap: divs[0][2], me: true }] });
  let ctx = null, terr = mk(owner);
  ctx = vm.createContext({
    MAP: { N, COLS, ROWS, nbr: NBR, T, cx: CX, cy: CY }, DAY: 864e5, RECL: { sig: 'x' }, REG: { id: 'r' }, NORM_HOOKS: [], COMMIT_HOOKS: [], myId: () => 'me', cityList: n => n.cities || [],
    S: { nation: n }, territory: () => terr, clone: plain, render: () => {}, toast: () => {},
    commit: m => { ctx.S.nation = m; terr.list[0].n = m; }, cityState: () => ({ byCell: new Map() }), czText: (s, k) => String(s || '').slice(0, k),
    prvNameIdea: (n, c) => 'New ' + c, prvLtOf: () => 'Governor', prvNew: (n, P, s, nm) => ({ id: ++P.q, nm, s, g: { nm: 'Gov', tr: [] } }),
    PRV_CREDITS: 3, prvPeak: n => n.prov.l.length, prvCredits: () => 0, HEX_R: 10, HCX: [1, .5, -.5, -1, -.5, .5], HCY: [0, .8, .8, 0, -.8, -.8],
  });
  script.runInContext(ctx);
  const G = ctx.G, nat = () => ctx.S.nation, all = P => G.prvNatWith(terr, 0, P || nat().prov);
  /* hex → the id of the division it is in */
  const map = P => { const N0 = all(P), o = {}; for (const p of N0.prov) for (const c of p.cells) o[c] = p.id; return o; };
  const pieces = cells => G.prvPieces(cells, terr, 0), plan = id => G.prvDropPlan(terr, 0, nat().prov, id);
  return { G, nat, all, map, pieces, plan, div: id => all().byId.get(id), msg: () => G.PRV.ui.msg, fix: () => { const u = G.PRV.ui; return u.fix && u.msg && u.fix.msg === u.msg ? u.fix.id : null; },
    set: prov => { const m = plain(ctx.S.nation); m.prov = plain(prov); ctx.commit(m); }, load: () => plain(G.prvNorm(plain(nat().prov), nat())), lose: cells => { const o = Int16Array.from(terr.owner); for (const c of cells) o[c] = -1; terr = mk(o); } };
}
const box = (c0, c1, r0, r1) => { const L = []; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) L.push(at(c, r)); return L; };
const FLAT = box(1, 28, 2, 12), W = at(4, 7), M = at(14, 7), E = at(24, 7);
const three = () => game(FLAT, [[1, 'Alpha', W], [2, 'Beta', M], [3, 'Gamma', E]]);

test('moving a seat to any hex of its province is accepted and moves no border', () => {
  const g = three(), was = g.map(), rec = plain(g.nat().prov);
  for (const id of [1, 2, 3]) for (const c of plain(g.div(id).cells)) {
    g.set(rec); if (g.div(id).seat === c) continue;
    assert.ok(g.G.prvSeat(id, c), `${id} to ${c}: ${g.msg()}`);
    assert.equal(g.div(id).seat, c); assert.deepEqual(g.map(), was);
    assert.deepEqual(g.map(g.load()), was, 'and the next load draws the same');
    assert.equal(Object.keys(g.nat().prov.x).length, 0, 'without a hex counted as moved by hand');
  }
});

test('the reported case: a move that used to cut another province in two is accepted', () => {
  /* Beta holds a strip by hand past Alpha's edge: drawn again from Alpha's new seat, Beta fell into pieces */
  const g = three(), edge = g.div(1).cells.filter(c => [0, 1, 2, 3, 4, 5].some(d => g.div(2).cells.includes(NBR[c * 6 + d])) && c !== W);
  let ok = 0; for (const c of edge.slice(0, 6)) if (g.G.prvMoveHex(c, 2)) ok++; assert.ok(ok > 0, g.msg());
  const was = g.map(); let k = 0;
  for (const c of g.div(1).cells.slice()) { if (c === g.div(1).seat) continue; assert.ok(g.G.prvSeat(1, c), `to ${c}: ${g.msg()}`); assert.deepEqual(g.map(), was); k++; }
  assert.ok(k > 20); assert.match(g.msg(), /^The seat of Alpha has moved\. Its borders stay as they were\.$/);
});

test('moving the seat back leaves the record as it was', () => {
  const g = three(), was = plain(g.nat().prov);
  assert.ok(g.G.prvSeat(2, at(16, 9))); assert.ok(g.G.prvSeat(2, at(12, 4))); assert.equal(g.G.prvOld(g.div(2)), 1, 'one old seat, however often it moves');
  assert.ok(g.G.prvSeat(2, M)); assert.deepEqual(plain(g.nat().prov), was);
});

test('removing the old seat draws the borders from the seat again', () => {
  const g = three(), to = at(18, 7), was = g.map(); g.G.prvSeat(2, to); assert.deepEqual(g.map(), was);
  assert.ok(g.G.prvDropOld(2), g.msg()); assert.match(g.msg(), /^Beta has given up its old seat\./);
  const q = g.nat().prov.l[1]; assert.equal(q.s, to); assert.equal(q.m, undefined); assert.equal(q.sm, undefined);
  assert.deepEqual(g.map(), game(FLAT, [[1, 'Alpha', W], [2, 'Beta', to], [3, 'Gamma', E]]).map());
});

test('the hex a seat has left is an ordinary one: it can go to another province, or be the seat of a new one', () => {
  const g = game(box(1, 28, 2, 12), [[1, 'Alpha', at(14, 7)], [2, 'Beta', at(15, 7)]]);
  assert.equal(g.G.prvMoveHex(at(14, 7), 2), false); assert.match(g.msg(), /is the seat of Alpha\. Move the seat first/);
  g.G.prvSeat(1, at(6, 7)); assert.ok(g.G.prvMoveHex(at(14, 7), 2), g.msg());
  assert.ok(g.div(2).cells.includes(at(14, 7))); assert.deepEqual(g.map(g.load()), g.map());
  const h = three(); h.G.prvSeat(1, at(2, 3)); h.G.prvAdd(W); assert.equal(h.nat().prov.l.length, 4, h.msg()); assert.equal(h.div(4).seat, W);
  assert.equal(h.G.prvOld(h.div(1)), 0, 'and it is an old seat no more');
});

/* only the hexes of `host` may have changed hands, all of them to the new province, and both are whole */
function founded(g, was, host, c, why) {
  const now = g.map(), id = g.nat().prov.l.at(-1).id, k = Object.keys(now).filter(x => now[x] !== was[x]);
  for (const x of k) assert.deepEqual([was[x], now[x]], [host, id], `${why}: hex ${x}`);
  assert.equal(now[c], id); assert.equal(g.div(id).seat, c); assert.ok(g.div(host), why);
  return k.length;
}

test('a new province anywhere takes land only from the one it is founded in', () => {
  const g = three(), was = g.map(), rec = plain(g.nat().prov); let k = 0;
  const some = FLAT.filter((c, j) => j % 4 === 0); for (const c of some) {
    g.set(rec); const p = g.all().act.find(p => p.cells.includes(c)); g.G.prvAdd(c);
    if (c === p.seat) { assert.match(g.msg(), /^That hex is already the seat of /); continue; }
    if (g.nat().prov.l.length === 3) { assert.match(g.msg(), /^A new province here would hold only one hex of \w+, and each needs at least 2\. Choose another hex\.$/); continue; }
    const n = founded(g, was, p.id, c, `at ${c}`); k++;
    assert.equal(g.msg(), `New ${c} is founded on ${n} hexes of ${p.nm}, with Gov as governor. No other border has moved. You can rename it on its Look tab.`);
    assert.deepEqual(g.map(g.load()), g.map(), 'and the next load draws the same');
  }
  assert.ok(k > some.length * 0.95, `${k} of ${some.length}`);
});

test('the reopened case: borders moved by hand far away do not stop a new province, and stay', () => {
  const g = three(), edge = g.div(1).cells.filter(c => [0, 1, 2, 3, 4, 5].some(d => g.div(2).cells.includes(NBR[c * 6 + d])) && c !== W);
  let ok = 0; for (const c of edge.slice(0, 6)) if (g.G.prvMoveHex(c, 2)) ok++; assert.ok(ok > 0, g.msg());
  const was = g.map(), rec = plain(g.nat().prov);
  for (const p of plain(g.all().act.map(p => ({ id: p.id, seat: p.seat, cells: p.cells })))) for (const c of p.cells) {
    if (c === p.seat || c % 5) continue; g.set(rec); g.G.prvAdd(c); if (g.nat().prov.l.length === 3) { assert.doesNotMatch(g.msg(), /pieces|in two/); continue; } founded(g, was, p.id, c, `at ${c}`);
  }
});

test('a new province between a seat and its old seat is founded, and takes the old seat with the land beyond it', () => {
  const g = three(), to = at(1, 2), rec0 = (g.G.prvSeat(1, to), plain(g.nat().prov)), was = g.map(); let gone = 0, kept = 0;
  for (const c of plain(g.div(1).cells).filter((c, j) => j % 2 === 0)) {
    if (c === to) continue; g.set(rec0); g.G.prvAdd(c); if (g.nat().prov.l.length === 3) { assert.match(g.msg(), /only one hex/); continue; }
    founded(g, was, 1, c, `at ${c}`); assert.equal(g.fix(), null);
    if (g.div(4).cells.includes(W)) { gone++; assert.equal(g.G.prvOld(g.div(1)), 0); } else { kept++; assert.equal(g.G.prvOld(g.div(1)), 1); }
    assert.equal(g.G.prvOld(g.div(4)), 0, 'the new province has no old seat');
  }
  assert.ok(gone > 3 && kept > 3, `${gone} ${kept}`);
});

test('a province too small to share, or that needs its island whole, says so', () => {
  const S = at(9, 3), g = game(box(1, 12, 2, 4), [[1, 'Alpha', at(2, 3)], [2, 'Beta', S]]);
  for (let n = 0; n < 40 && g.div(2).cells.length > 3; n++) for (const c of plain(g.div(2).cells)) if (c !== S && g.div(2).cells.length > 3) g.G.prvMoveHex(c, 1);
  const three = plain(g.div(2).cells), rec = plain(g.nat().prov); assert.equal(three.length, 3);
  for (const c of three) if (c !== S) { g.set(rec); g.G.prvAdd(c); assert.equal(g.nat().prov.l.length, 2); assert.match(g.msg(), /^A new province here would (leave Beta with|hold only) one hex/); }
  /* Alpha's seat stands on a far island, and the rest of Alpha is on the mainland */
  const isle = box(28, 31, 8, 10), h = game(box(1, 12, 2, 12).concat(isle), [[1, 'Alpha', at(3, 6)], [2, 'Beta', at(10, 6)]]);
  if (h.map()[isle[0]] !== 1) assert.ok(h.G.prvMoveIsle(isle[0], 1), h.msg());
  assert.ok(h.G.prvSeat(1, at(28, 9)), h.msg()); const was = h.map(), rec2 = plain(h.nat().prov);
  h.G.prvAdd(at(31, 9)); assert.equal(h.msg(), 'A new province here would share an island that Alpha needs whole, and leave Alpha in two pieces. Choose a hex on its other land, or move its seat there first.');
  h.G.prvAdd(at(3, 4)); assert.equal(h.nat().prov.l.length, 3, h.msg()); founded(h, was, 1, at(3, 4), 'on the mainland');
  h.set(rec2); assert.ok(h.G.prvSeat(1, at(3, 6))); h.G.prvAdd(at(31, 9)); assert.equal(h.nat().prov.l.length, 3, h.msg()); founded(h, was, 1, at(31, 9), 'the island, with the seat back on the mainland');
});

test('the plan for removing old seats is what removing them does, and counts who gains and loses', () => {
  const g = three(); g.G.prvSeat(2, at(18, 7)); const was = g.map(), D = g.plan(2), after = {};
  for (const p of D.M.prov) for (const c of p.cells) after[c] = p.id;
  assert.deepEqual(g.map(), was, 'a plan changes nothing'); assert.equal(D.cut, 0);
  const n = Object.keys(was).filter(c => was[c] !== after[c]).length; assert.ok(n > 0);
  assert.ok(g.G.prvDropOld(2)); assert.deepEqual(g.map(), after); assert.equal(g.msg(), `Beta has given up its old seat. ${n} hexes have changed hands.`);
});

test('the reopened case: removing an old seat that would cut another province in two gives the cut-off piece to its neighbour', () => {
  /* Alpha holds a strip by hand along the top of Beta: drawn from Beta's new seat, the strip loses its land bridge */
  let cuts = 0, runs = 0;
  for (let s = 1; s <= 8; s++) {
    const r = rand(s), pick = a => a[Math.floor(r() * a.length)], g = three(); let m = g.map();
    for (let k = 0; k < 30; k++) { const p = pick(g.all().act), cs = p.cells.flatMap(c => [0, 1, 2, 3, 4, 5].map(d => NBR[c * 6 + d])).filter(c => m[c] && m[c] !== p.id); if (!cs.length) continue; const c = pick(cs); if (g.G.prvMoveHex(c, p.id)) m[c] = p.id; }
    g.G.prvSeat(2, pick(g.div(2).cells.filter(c => c !== M))); const D = g.plan(2); runs++; if (D.cut) cuts++;
    assert.ok(g.G.prvDropOld(2), `run ${s}: ${g.msg()}`); assert.equal(g.G.prvOld(g.div(2)), 0);
    for (const p of g.all().act) assert.equal(g.pieces(p.cells), 1, `run ${s}: ${p.nm}`);
    assert.deepEqual(g.map(g.load()), g.map(), `run ${s}: the next load draws the same`);
  }
  assert.ok(cuts > 1, `${cuts} of ${runs} would have been refused`);
});

test('an old seat whose own seat was lost in war can be removed: the seat stays where it went back to', () => {
  const g = three(), to = at(14, 12); g.G.prvSeat(2, to); g.lose([to]); assert.equal(g.div(2).seat, M); const was = g.map();
  assert.ok(g.G.prvDropOld(2), g.msg()); assert.equal(g.div(2).seat, M); assert.equal(g.div(2).dorm, false); assert.deepEqual(g.map(), was);
});

test('a merger after a seat move moves no border, whichever of the two had moved', () => {
  for (const [a, b] of [[1, 2], [2, 1]]) for (const moved of [[1], [2], [1, 2]]) {
    const g = three(); if (moved.includes(1)) g.G.prvSeat(1, at(6, 9)); if (moved.includes(2)) g.G.prvSeat(2, at(11, 4));
    const was = g.map(); g.G.prvMerge(a, b); assert.equal(g.nat().prov.l.length, 2, g.msg());
    for (const c in was) if (was[c] === b) was[c] = a; assert.deepEqual(g.map(), was); assert.deepEqual(g.map(g.load()), was);
  }
});

test('a moved seat lost in war goes back to where it stood; the borders of what is left stay', () => {
  const g = three(), to = at(14, 12); g.G.prvSeat(2, to); const was = g.map(); g.lose([to]); delete was[to];
  assert.equal(g.div(2).seat, M); assert.deepEqual(g.map(), was);
  const h = three(); h.G.prvSeat(2, to); h.lose([M]); assert.equal(h.div(2).seat, to, 'the old seat lost: drawn from the seat'); assert.equal(h.div(2).dorm, false);
});

test('any run of edits: a seat move is never refused, and neither it, a merger nor a new province moves another border', () => {
  let moves = 0, mergers = 0, others = 0, adds = 0, drops = 0;
  for (let s = 1; s <= 12; s++) {
    const r = rand(s), pick = a => a[Math.floor(r() * a.length)];
    /* a ragged coast, a few lakes, and an island in the east */
    const LAND = box(2, 25, 2, 18).filter(c => { const x = c % COLS, y = Math.floor(c / COLS), d = Math.min(x - 2, 25 - x, y - 2, 18 - y); return d > 1 ? r() > 0.05 : r() > 0.35; }).concat(box(31, 32, 8, 11));
    const g = game(LAND, [[1, 'Alpha', pick(LAND)]]); for (let k = 0; k < 7; k++) g.G.prvAdd(pick(LAND));
    for (let k = 0; k < 30; k++) {
      const was = g.map(), L = g.all().act, p = pick(L), w = r();
      if (w < 0.45) {
        const c = pick(p.cells); if (c === p.seat) continue;
        assert.ok(g.G.prvSeat(p.id, c), `run ${s}, step ${k}: ${g.msg()}`); assert.equal(g.div(p.id).seat, c); assert.deepEqual(g.map(), was, `run ${s}, step ${k}: the seat of ${p.nm}`); moves++;
      } else if (w < 0.55) {
        const b = pick(L), c0 = g.nat().prov.l.length; if (b === p) continue; g.G.prvMerge(p.id, b.id); if (g.nat().prov.l.length === c0) continue;
        for (const c in was) if (was[c] === b.id) was[c] = p.id; assert.deepEqual(g.map(), was, `run ${s}, step ${k}: ${b.nm} into ${p.nm}`); mergers++;
      } else {
        if (w < 0.85) { const cs = p.cells.flatMap(c => [0, 1, 2, 3, 4, 5].map(d => NBR[c * 6 + d])).filter(c => was[c] && was[c] !== p.id); if (!cs.length) continue; const c = pick(cs); if (g.G.prvMoveHex(c, p.id)) { was[c] = p.id; assert.deepEqual(g.map(), was, `run ${s}, step ${k}: one hex`); } }
        else if (w < 0.88) g.G.prvMoveIsle(at(31, 9), p.id);
        else if (w < 0.95) {
          const c = pick(LAND), h = L.find(q => q.cells.includes(c)), c0 = g.nat().prov.l.length; g.G.prvAdd(c);
          if (g.nat().prov.l.length > c0) { founded(g, was, h.id, c, `run ${s}, step ${k}`); adds++; } else assert.match(g.msg(), /already the seat|one hex|enough for|needs whole/, `run ${s}, step ${k}`);
        } else {
          const old = g.G.prvOld(p), n0 = Object.fromEntries(L.map(q => [q.id, g.pieces(q.cells)])); if (!old) { if (!p.q.m) assert.equal(g.G.prvDropOld(p.id), false); continue; }
          assert.ok(g.G.prvDropOld(p.id), `run ${s}, step ${k}: ${g.msg()}`); drops++;
          for (const q of g.all().act) assert.ok(g.pieces(q.cells) <= Math.max(1, n0[q.id]), `run ${s}, step ${k}: ${q.nm}`);
        }
        others++;
      }
      for (const q of g.all().act) assert.equal(g.map()[q.seat], q.id, 'a seat stands in its own province');
      assert.deepEqual(g.map(g.load()), g.map(), `run ${s}, step ${k}: the next load draws the same`);
    }
  }
  assert.ok(moves > 80 && mergers > 10 && others > 80 && adds > 10 && drops > 3, [moves, mergers, others, adds, drops].join(' '));
});
