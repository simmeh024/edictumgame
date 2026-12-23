// The Provinces page, redrawn on 23 December 2026 (game/parts/js/2026-12-23-province-page.js, docs/province-page.md):
// aims and the best fit, Fill the empty seats, the rules for new divisions, several changed at once, and Undo.
// The page in a browser: test/province-page.mjs. Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, 'found ' + a); return src.slice(i, j); };
const one = re => { const m = src.match(re); assert.ok(m, 'found ' + re); return m[0]; };
const COLS = 16, ROWS = 9, N = COLS * ROWS, at = (c, r) => r * COLS + c, plain = o => JSON.parse(JSON.stringify(o));
const LAND = []; for (let r = 1; r <= 7; r++) for (let c = 1; c <= 14; c++) LAND.push(at(c, r));
const WEST = at(3, 4), EAST = at(11, 4), MID = at(7, 4);
const gov = (nm, tr, lo = 60) => ({ nm, tr, sk: 3, lo, t: Date.now() });
const two = () => ({ on: 1, term: 'p', l: [{ id: 1, nm: 'Alpha', s: WEST, g: gov('Ann Ash', ['builder']) }, { id: 2, nm: 'Beta', s: EAST, g: gov('Bo Birch', ['merchant']) }], x: {}, q: 2, r: 'r' });

/* a nation of 98 hexes, its two divisions in the west and the east, every hex worth the same */
function game(prov = two()) {
  const nbr = new Int32Array(N * 6).fill(-1), cx = new Float32Array(N), cy = new Float32Array(N), T = new Uint8Array(N), owner = new Int16Array(N).fill(-1);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(c, r), odd = r & 1;
    (odd ? [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]] : [[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]])
      .forEach(([dc, dr], k) => { const x = c + dc, y = r + dr; if (x >= 0 && x < COLS && y >= 0 && y < ROWS) nbr[i * 6 + k] = at(x, y); });
    cx[i] = c * 17.3 + (odd ? 8.66 : 0); cy[i] = r * 15;
  }
  for (const c of LAND) { T[c] = 2; owner[c] = 0; }
  const n = { name: 'Wildach', seed: 's', reg: 'r', loc: 'cap', s: { happy: 50 }, cities: [], infra: [], log: [{ t: 1, k: 'founded' }], prov: plain(prov) };
  const terr = { owner, byId: { me: 0 }, list: [{ id: 'me', n, cap: WEST, me: true }] }, saved = [];
  let made = 0;
  const ctx = vm.createContext({
    MAP: { N, COLS, ROWS, nbr, T, cx, cy }, RECL: { sig: 'x' }, REG: { id: 'r' }, NORM_HOOKS: [], COMMIT_HOOKS: [], MFX_LAYERS: [], myId: () => 'me', cityList: n => n.cities || [], DAY: 864e5,
    S: { nation: n, view: 'provinces' }, territory: () => terr, clone: plain, render: () => {}, toast: () => {}, navNarrow: () => false, localStorage: { getItem: () => null, setItem: () => {} },
    commit: m => { ctx.S.nation = m; terr.list[0].n = m; saved.push(m); }, cityState: () => ({ byCell: new Map() }), czText: (s, k) => String(s || '').slice(0, k), prvFlagNorm: () => null,
    list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), hash: s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, fmtAmt: v => v.toFixed(1),
    STATS: Object.fromEntries(['crime', 'happy', 'civil', 'corrupt', 'env', 'safety', 'edu', 'sci', 'culture', 'tour', 'mil', 'relig', 'cons'].map(k => [k, { n: k }])), rsFxN: () => ({ pc: 0 }),
    applyEffects: (n, e) => { for (const k in e) n.s[k] = (n.s[k] || 0) + e[k]; }, prvHexes: k => k + ' hexes', cpFmt: v => String(Math.round(v)), prvLand: () => {},
    cellOf: () => WEST, prvTown: () => 'Port Alder', prvLtOf: () => 'Governor', prvLtAny: () => 'Governor', prvLtAll: () => 'Governors', prvLtKey: () => 'gov', prvLtOk: () => true, prvLife: g => !!(g && g.lf),
    prvCouncil: () => [['Treasurer', ''], ['Constable', ''], ['Planner', '']], prvSgFew: a => a.join(', '), lensColors: () => ({}), CELL_RES: { food: new Float32Array(N).fill(1) },
    /* people by hexes, as the game does for a nation without cities */
    prvPops: (T, X) => { let all = 0; for (const p of X.prov) { p.pop = p.cells.length * 1000; p.food = p.cells.length; p.cities = []; all += p.pop; } for (const p of X.prov) p.share = all ? p.pop / all : 0; X.pop = all; return X; },
    prvGen: (n, id, k, g) => ({ nm: `Person ${++made}`, tr: g ? [['builder', 'farmer', 'merchant'][String(k).charCodeAt(String(k).length - 1) % 3]] : [], sk: 2 + String(k).charCodeAt(String(k).length - 1) % 4, lo: 60 }),
    PRV_CREDITS: 3, prvPeak: n => Math.max(n.prpk || 0, n.prov.l.length), prvCredits: n => 3 * Math.max(0, Math.max(n.prpk || 0, n.prov.l.length) - 1), HEX_R: 10, HCX: [1, .5, -.5, -1, -.5, .5], HCY: [0, .8, .8, 0, -.8, -.8],
  });
  vm.runInContext([one(/const clamp = \(v,a,b\) => [^\n]*/), one(/function hexDist\(a,b\)\{[^\n]*/),
    cut('function landPatches(', 'function releaseClaims('), cut('const PRV_TERMS=', '/* ── people: each city'),
    cut('/* ── governors: loyalty drifts', '/* ── a division’s hexes'.replace('’', "'")), cut('/* ── a division\'s hexes, and how many', '/* ── names in the flavour of the nation'),
    cut('function prvNameRule(', 'function prvNameIdea('), 'function prvNameIdea(n,cell,P,from){return prvNameRule(n,cell,P,from)||"Gamma"+P.q;}', cut('function prvCands(', '/* Show both sides'), cut('function prvNew(', '/* ── checks ── */'),
    cut('/* ── checks ── */', 'function prvRename('), cut('/* a leader likes more autonomy', '/* ── flags and arms ── */').split('\nfunction prvFlagEdit')[0],
    (cut('const PRVP_KEY=', '/* ── the map: colours, flags') + cut('function prvpSetRule(', 'function prvpHowHTML(')).replace(/^const prvpFocus=.*$/m, 'const prvpFocus=()=>{};'),
    'globalThis.G={PRV,PRV_AIMS,PRV_GT,prvNorm,prvAdd,prvMerge,prvNatWith,prvPops,prvFxOf,prvSeatFx,prvCands,prvEdit,prvSetAut,prvDismissG,prvAutTo,prvTarget,prvpUndo,prvpUndoTop,prvpKey,prvpFill,prvpFillGo,prvpFillCur,prvpRank,prvpScore,prvpTraitFx,prvpBulk,prvpSetRule,prvpRuleWords,prvpAsk,prvpAskOf,prvpAskGo,prvpAut,prvpScan};'].join('\n'), ctx);
  const G = ctx.G, nat = () => ctx.S.nation, q = id => nat().prov.l.find(v => v.id === id), view = () => G.prvPops(terr, G.prvNatWith(terr, 0, nat().prov));
  return { G, ctx, nat, q, view, terr, saved, msg: () => G.PRV.ui.msg };
}

test('the record keeps an aim and the rules for new divisions, and nothing it does not know', () => {
  const { G } = game(), norm = d => G.prvNorm({ on: 1, q: 2, ...d }, { reg: 'r' });
  const P = norm({ l: [{ id: 1, nm: 'A', s: WEST, am: 'farm' }, { id: 2, nm: 'B', s: EAST, am: 'gold' }], nr: { a: 2, c: 1, am: 'eco', nm: 'dir', z: 9 } });
  assert.equal(P.l[0].am, 'farm'); assert.equal('am' in P.l[1], false); assert.deepEqual(plain(P.nr), { a: 2, c: 1, am: 'eco', nm: 'dir' });
  assert.equal(norm({ l: [{ id: 1, nm: 'A', s: WEST }], nr: { a: 7, c: 2, am: 'toString', nm: 'constructor' } }).nr, undefined);
});

test('a councillor weighed for a seat does exactly what they do once in it', () => {
  const { G, nat, view } = game(), n = nat(), N0 = view(), p = N0.prov[0];
  for (const role of ['0', '1', '2']) for (const m of G.prvCands(n, p.q, role)) {
    const c = [0, 0, 0]; c[+role] = m; const bare = { ...p, q: { id: 1, a: 0 } }, f = G.prvFxOf(n, { ...bare, q: { ...bare.q, c } }, N0, Date.now()), want = G.prvSeatFx(n, +role, m);
    for (const k of new Set([...Object.keys(f), ...Object.keys(want)])) assert.ok(Math.abs((f[k] || 0) - (want[k] || 0) * p.share) < 1e-12, `${role} ${k}`);
  }
});

test('candidates are sorted by the aim, and keep their order without one', () => {
  const { G, nat, q } = game(), n = nat();
  assert.deepEqual(plain(G.prvpRank(n, q(1), 'g', '').map(x => x.j)), [0, 1, 2]);
  for (const [aim, trait] of [['farm', 'farmer'], ['bld', 'builder'], ['eco', 'merchant'], ['ord', 'ironfist'], ['cul', 'scholar'], ['mil', 'soldier'], ['grn', 'green'], ['hap', 'populist'], ['loy', 'loyal']]) {
    const score = t => G.prvpScore(G.prvpTraitFx({ tr: [t] }), [t], aim), best = Object.keys(G.PRV_GT).sort((a, b) => score(b) - score(a))[0];
    assert.equal(best, trait, `${aim}: ${best}`);
  }
  const r = G.prvpRank(n, q(1), 'g', 'farm'); assert.ok(r[0].s >= r[1].s && r[1].s >= r[2].s); assert.ok(r[0].m.tr.includes('farmer'));
});

test('Fill the empty seats: the preview changes nothing, one press fills them, one Undo empties them', () => {
  const g = game(), { G, nat, view, terr } = g, before = G.prvpKey(nat().prov), o = { am: 'own', act: false, ids: null };
  const v = G.prvpFillCur(nat(), view(), terr, o);
  assert.ok(v.k > 0 && v.k + v.skip === 6, `${v.k} and ${v.skip}`); assert.equal(G.prvpKey(nat().prov), before); assert.equal(g.saved.length, 0);
  assert.ok(G.prvpFillGo(o)); assert.equal(g.saved.length, 1, 'one save');
  assert.equal(nat().prov.l.flatMap(q => (q.c || []).filter(Boolean)).length, v.k); assert.match(g.msg(), /seats? filled in 2 provinces/);
  assert.deepEqual(plain(G.prvTarget(nat(), view(), Date.now())), plain(v.b), 'and they do what the preview said');
  assert.ok(G.prvpUndo()); assert.equal(G.prvpKey(nat().prov), before); assert.match(g.msg(), /^Undone: /);
});

test('a seat stays empty when every candidate would do harm', () => {
  const { G, ctx, nat, view, terr } = game(); ctx.prvGen = () => ({ nm: 'Poor Hand', tr: [], sk: 1, lo: 50 });
  const v = G.prvpFillCur(nat(), view(), terr, { am: 'own', act: false, ids: null });
  for (const r of v.rows) for (const x of r.got) assert.ok(G.prvpScore(G.prvSeatFx(nat(), +x.r, x.m), null, '') > 0);
  assert.equal(v.k + v.skip, 6); assert.ok(v.skip > 0);
});

test('an acting governor is replaced only when asked', () => {
  const P = two(); P.l[1].g = { nm: 'Stand In', tr: [], sk: 1, lo: 50, t: 1, ac: 1 };
  const g = game(P); assert.ok(g.G.prvpFillGo({ am: 'own', act: false, ids: null })); assert.equal(g.q(2).g.ac, 1);
  assert.ok(g.G.prvpFillGo({ am: 'farm', act: true, ids: [2] })); assert.equal(g.q(2).g.ac, undefined); assert.ok(g.q(2).g.tr.includes('farmer')); assert.equal(g.q(1).g.nm, 'Ann Ash');
  assert.equal(g.nat().log[0].k, 'govnew'); g.G.prvpUndo(); assert.equal(g.q(2).g.nm, 'Stand In'); assert.equal(g.nat().log[0].k, 'founded', 'its line in the history goes too');
});

test('Undo takes changes back one by one, and stops where something else changed the divisions', () => {
  const g = game(), { G, nat, q } = g, k0 = G.prvpKey(nat().prov);
  G.prvSetAut(1, 2); const k1 = G.prvpKey(nat().prov); G.prvMerge(1, 2); assert.equal(nat().prov.l.length, 1); assert.equal(nat().log[0].k, 'provmrg');
  assert.match(G.prvpUndoTop(nat()).what, /merger of Beta/); G.prvpUndo(); assert.equal(G.prvpKey(nat().prov), k1); assert.equal(q(2).g.nm, 'Bo Birch'); assert.equal(nat().log[0].k, 'founded');
  assert.match(G.prvpUndoTop(nat()).what, /autonomy of Alpha/); G.prvpUndo(); assert.equal(G.prvpKey(nat().prov), k0); assert.equal(G.prvpUndoTop(nat()), null);
  assert.equal(G.prvpUndo(), false); assert.match(g.msg(), /nothing to undo/);
  /* an edict names a governor to another title in between: the step before it can no longer be taken back */
  G.prvSetAut(1, 1); const m = plain(nat()); m.prov.l[1].nm = 'Gammaland'; g.ctx.commit(m); assert.equal(G.prvpUndoTop(nat()), null); assert.equal(G.prvpUndo(), false); assert.equal(q(2).nm, 'Gammaland');
  G.prvSetAut(2, 1); assert.ok(G.prvpUndo()); assert.equal(q(2).a, undefined); assert.equal(q(1).a, 1); assert.equal(G.prvpUndoTop(nat()), null, 'older steps are gone');
});

test('Undo ignores the economy’s own books, and gives back the happiness a dismissal cost', () => {
  const P = two(); P.l[0].g.tr = ['populist']; const g = game(P), { G, nat } = g;
  G.prvDismissG(1); assert.equal(nat().prov.l[0].g.ac, 1); assert.equal(nat().s.happy, 49);
  const m = plain(nat()); m.prov.fa = { happy: 0.4 }; g.ctx.commit(m);
  assert.ok(G.prvpUndo()); assert.equal(nat().s.happy, 50); assert.equal(nat().prov.l[0].g.nm, 'Ann Ash'); assert.deepEqual(plain(nat().prov.fa), { happy: 0.4 });
});

test('several at once is one change: autonomy, aims, and nothing to change says so', () => {
  const g = game(), { G, nat, q } = g;
  assert.ok(G.prvpBulk('a', 2, [1, 2])); assert.equal(g.saved.length, 1); assert.deepEqual([q(1).a, q(2).a], [2, 2]); assert.ok(q(1).g.lo > 60);
  assert.equal(G.prvpBulk('a', 2, [1, 2]), false); assert.match(g.msg(), /Nothing to change/); assert.equal(g.saved.length, 1);
  assert.ok(G.prvpBulk('am', 'mil', [2])); assert.equal(q(2).am, 'mil'); assert.match(g.msg(), /One province now aims for defence/);
  G.prvpUndo(); assert.equal(q(2).am, undefined); G.prvpUndo(); assert.deepEqual([q(1).a, q(2).a], [undefined, undefined]);
});

test('less autonomy, a dismissal and a merger ask first and name their price; more autonomy does not', () => {
  const g = game(), { G, nat, q, view } = g, ask = () => plain(G.prvpAskOf(nat(), view(), Date.now()));
  G.prvpAut(1, 3); assert.equal(q(1).a, 3); assert.equal(G.PRV.ui.ask, null);
  const lo = q(1).g.lo; G.prvpAut(1, 1); assert.equal(q(1).a, 3, 'not yet'); assert.ok(ask().L[0].includes(`falls from ${lo} to ${lo - 16} at once`), ask().L[0]);
  G.prvpAskGo(); assert.equal(q(1).a, 1); assert.equal(Math.round(q(1).g.lo), lo - 16);
  G.prvpAsk({ k: 'dg', id: 1 }); assert.match(ask().L.join(' '), /The other governor loses 4 loyalty/); G.PRV.ui.ask = null;
  G.prvpAsk({ k: 'mrg', id: 1, v: 2 }); assert.match(ask().L.join(' '), /Gone: Governor Bo Birch and its name\./); assert.equal(nat().prov.l.length, 2); G.prvpAskGo(); assert.equal(nat().prov.l.length, 1);
});

test('a new division starts by the rules, and the ones there are do not change', () => {
  const g = game(), { G, nat, q } = g;
  G.prvpSetRule('a', '2'); G.prvpSetRule('c', '1'); G.prvpSetRule('am', 'farm'); G.prvpSetRule('nm', 'num');
  assert.deepEqual(plain(nat().prov.nr), { a: 2, c: 1, am: 'farm', nm: 'num' }); assert.deepEqual(plain(G.prvpRuleWords(nat())), ['autonomous', 'their councils filled', 'aim farming', 'named numbered']);
  G.prvAdd(MID); const x = nat().prov.l.at(-1);
  assert.equal(nat().prov.l.length, 3); assert.equal(x.nm, 'Province 1'); assert.equal(x.a, 2); assert.equal(x.am, 'farm'); assert.ok((x.c || []).filter(Boolean).length > 0); assert.equal(q(1).a, undefined); assert.equal(q(1).c, undefined);
  G.prvpUndo(); assert.equal(nat().prov.l.length, 2); assert.equal(nat().prov.nr.a, 2, 'the rules stay');
  G.prvpSetRule('a', '0'); G.prvpSetRule('c', '0'); G.prvpSetRule('am', ''); G.prvpSetRule('nm', 'dir'); assert.deepEqual(plain(nat().prov.nr), { nm: 'dir' });
  G.prvAdd(MID); assert.match(nat().prov.l.at(-1).nm, /^(North-|South-)?(Eastern|Western|Northern|Southern) Province$|^(North|South)-(Eastern|Western) Province$/);
  G.prvpSetRule('nm', ''); assert.equal(nat().prov.nr, undefined);
});
