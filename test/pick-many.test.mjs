// Picking many hexes at once (24 December 2026; game/lazy/pickmany.js, game/parts/js/2026-12-24-pick-many.js,
// docs/picking-hexes.md): the brush of 1, 7 or 19 hexes in Claim, Plan and land deals, the holes in the nation's own land,
// and the undo in a claim's notice. The page itself is checked in test/pick-many-page.mjs.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const LAZY = read('game/lazy/pickmany.js'), PART = read('game/parts/js/2026-12-24-pick-many.js'), src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const plain = v => JSON.parse(JSON.stringify(v)), sorted = a => [...a].sort((x, y) => x - y);

/* a map of COLS × ROWS hexes, odd rows half a hex to the right, as the game's. rows: '#' the player's land, '.' free land,
   '~' sea, 'o' a lake, 'x' another player's land, 'n' a computer-run nation's, 'C' the player's capital, 'c' a city of theirs */
function world(rows, { cr = 100, room = 7000, tool = 'claim', max = 48 } = {}) {
  const COLS = rows[0].length, N = COLS * rows.length, at = (r, c) => r * COLS + c, ch = c => rows[Math.floor(c / COLS)][c % COLS];
  const nbr = new Int32Array(N * 6).fill(-1);
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < COLS; c++) {
    const o = r & 1; [[r, c + 1], [r - 1, c + o], [r - 1, c + o - 1], [r, c - 1], [r + 1, c + o - 1], [r + 1, c + o]]
      .forEach(([y, x], d) => { if (y >= 0 && y < rows.length && x >= 0 && x < COLS) nbr[at(r, c) * 6 + d] = at(y, x); });
  }
  const MAP = { N, nbr, T: Uint8Array.from({ length: N }, (_, c) => ('~o'.includes(ch(c)) ? 0 : 2)), cx: [], cy: [] };
  const nation = { name: 'Eternia' }, W = { taken: new Set(), T: null };
  const make = () => ({
    byId: { me: 0, you: 1, npc: 2 }, list: [{ id: 'me', n: nation }, { id: 'you', n: {} }, { id: 'npc', n: {}, npc: true }], isCap: Uint8Array.from({ length: N }, (_, c) => (ch(c) === 'C' ? 1 : 0)),
    owner: Int16Array.from({ length: N }, (_, c) => ('#Cc'.includes(ch(c)) || W.taken.has(c) ? 0 : ch(c) === 'x' ? 1 : ch(c) === 'n' ? 2 : -1))
  });
  W.T = make(); W.claim = cells => { for (const c of cells) W.taken.add(c); W.T = make(); }; W.free = cells => { for (const c of cells) W.taken.delete(c); W.T = make(); };
  const g = { toasts: { cur: null, q: [] }, released: [], claimed: [], who: 'r1|me' };
  const P = { z: { claim: tool === 'claim' ? 1 : 0, plan: 1, ld: 1 }, sel: [], msg: '' }, S = { nation, mpDraft: [], mpMsg: '', mapMsg: '' };
  const LD = { ed: null, msg: '' }, game = {
    Set, Array, Map, Math, MAP, S, LD, LD_RULES: { hexes: 40 }, myId: () => 'me', territory: () => W.T, isLake: c => ch(c) === 'o', nameOf: x => x,
    freeCell: (T, c) => T.owner[c] === -1 && ch(c) !== '~', mpHarbourFrontier: () => new Map((W.shore || []).map(c => [c, {}])), mpHarbourReach: () => 16, mpCell: c => Number.isInteger(c) && c >= 0 && c < N
  };
  /* the game's own rules for the order of a claim and for a hex of a deal, not copies of them */
  vm.createContext(game); vm.runInContext([cut('function mpClaimSequence(', 'function mpRouteShape('), cut('function ldToggle(', '/* the whole province')].join('\n'), game);
  const window = {}; new Function('window', 'document', LAZY)(window, { addEventListener() {} });
  const M = window.EdictumLazy.pickmany({
    P, S, LD, MAP, HEX_R: 1, HEX_W: 1, PLAN_MAX: max, esc: String, list: a => a.join(', '), tool: () => tool, territory: () => W.T, myId: () => 'me', isLake: game.isLake, freeCell: game.freeCell,
    landCredits: () => cr, claimRoom: () => room, claimShortWhy: (n, c, r) => `room for ${r} more`, mpDraft: () => S.mpDraft, mpClaimSequence: game.mpClaimSequence, mpHarbourFrontier: game.mpHarbourFrontier,
    blockFacts: cells => ({ terr: [cells.length + ' plains'], y: [] }), hexFill() {}, hexPath() {}, ldToggle: game.ldToggle,
    ldCityCells: () => new Set(Array.from({ length: N }, (_, c) => c).filter(c => ch(c) === 'c')), ldSiteCells: () => new Set(W.site || []), dealMax: 40,
    who: () => g.who, region: () => 'r1', releaseClaims: c => g.release(c), writeClaims: (cells, msg) => { if (g.refuse) return false; g.claimed.push({ cells, msg }); return true; }, placePhrase: () => 'here', toastClose() { g.toasts.cur = null; }, TOASTQ: g.toasts, updateMapPanel() {}, redrawMaps() {}
  });
  return Object.assign(g, { W, M, P, S, LD, at, N, seq: cells => plain(game.mpClaimSequence(W.T, cells)), cellsOf: k => Array.from({ length: N }, (_, c) => c).filter(c => ch(c) === k) });
}
const FIELD = ['...........', '...........', '...........', '...........', '...........', '...........', '###########'];

test('the brush takes 1, 7 or 19 hexes, the one clicked first', () => {
  const g = world(FIELD), c = g.at(3, 5);
  for (const z of [1, 7, 19]) { g.P.z.claim = z; const U = g.M.under(c); assert.equal(U.length, z); assert.equal(U[0], c); assert.equal(new Set(U).size, z); }
  g.P.z.claim = 19; assert.ok(g.M.under(g.at(0, 0)).length < 19, 'cut short at the edge of the map');
});

test('what a click chooses can be claimed in the order it stands, whatever order it lay in', () => {
  const g = world(FIELD); g.P.z.claim = 19; g.M.stamp(g.at(4, 5));
  assert.equal(g.P.sel.length, 19 - 0 - g.M.under(g.at(4, 5)).filter(c => g.W.T.owner[c] === 0).length);
  assert.deepEqual(g.seq(g.P.sel).blocked, []);
  g.M.stamp(g.at(1, 5)); assert.deepEqual(g.seq(g.P.sel).blocked, [], 'and with a second click further out');
  assert.equal(new Set(g.P.sel).size, g.P.sel.length, 'no hex twice');
  assert.deepEqual(sorted(g.M.order()), sorted(g.P.sel));
});

test('a click that joins nothing chooses nothing and says why; a shore a harbour reaches is a start', () => {
  const g = world(FIELD); g.P.z.claim = 7; g.M.stamp(g.at(1, 5));
  assert.deepEqual(g.P.sel, []); assert.match(g.P.msg, /does not join yours/);
  g.W.shore = [g.at(1, 5)]; g.M.stamp(g.at(1, 5)); assert.equal(g.P.sel.length, 7); assert.equal(g.P.msg, '');
  g.M.stamp(g.at(6, 5)); assert.equal(g.P.sel.length, 7 + g.M.under(g.at(6, 5)).filter(c => g.W.T.owner[c] === -1).length, 'a click on the border takes the free half');
  const h = world(['...x..', '..xxx.', '######']); h.P.z.claim = 1; h.M.stamp(h.at(1, 3)); assert.match(h.P.msg, /Another nation holds/); h.M.stamp(h.at(2, 3)); assert.match(h.P.msg, /already hold/);
});

test('hexes under the brush that join nothing are left out, and counted', () => {
  const g = world(['..~..', '.~~~.', '..~..', '..~..', '#~~~~']); g.P.z.claim = 19; g.M.stamp(g.at(2, 1));
  assert.ok(g.P.sel.length > 0); assert.ok(g.P.sel.every(c => c % 5 < 2), 'only this side of the water'); assert.match(g.P.msg, /did not join your land yet, and w(as|ere) left out/);
});

test('the choice stops at the credits there are, or at the room a nation has left', () => {
  const g = world(FIELD, { cr: 5 }); g.P.z.claim = 7; g.M.stamp(g.at(4, 5)); g.M.stamp(g.at(4, 8));
  assert.equal(g.P.sel.length, 5); assert.match(g.P.msg, /You have 5 land credits/); assert.deepEqual(g.seq(g.P.sel).blocked, []);
  const h = world(FIELD, { cr: 50, room: 3 }); h.P.z.claim = 7; h.M.stamp(h.at(5, 5)); assert.equal(h.P.sel.length, 3); assert.match(h.P.msg, /room for 3 more/);
});

test('a click on a chosen hex takes the brush out again, with what joined only through it', () => {
  const g = world(FIELD); g.P.z.claim = 1; for (const r of [5, 4, 3, 2]) g.M.stamp(g.at(r, 5));
  assert.equal(g.P.sel.length, 4); g.M.stamp(g.at(4, 5));
  assert.deepEqual(g.P.sel, [g.at(5, 5)]); assert.match(g.P.msg, /2 more hexes went with them/);
});

test('land claimed meanwhile leaves the choice', () => {
  const g = world(FIELD); g.P.z.claim = 7; g.M.stamp(g.at(5, 5)); const n = g.P.sel.length, c = g.P.sel[0];
  g.W.claim([c]); assert.equal(g.M.sel(g.W.T).length, n - 1); assert.ok(!g.P.sel.includes(c)); assert.deepEqual(g.seq(g.P.sel).blocked, []);
});

test('a plan takes the same brush, up to the 48 hexes a plan holds, and never touches the credits', () => {
  const g = world(Array(12).fill('..............').concat('##############'), { tool: 'plan', cr: 0 }); g.P.z.plan = 19;
  for (const r of [10, 7, 4, 1]) g.M.stamp(g.at(r, 7));
  assert.equal(g.S.mpDraft.length, 48); assert.match(g.S.mpMsg, /up to 48 hexes/); assert.deepEqual(g.seq(g.S.mpDraft).blocked, []); assert.deepEqual(g.P.sel, []);
});

/* holes of 1 and 4 hexes, a lake of 2 with a free hex beside it, a nook of 1 on the coast (the last '.'), and open land
   outside */
const HOLES = ['............', '.##########.', '.#.##...###.', '.######.###.', '.##oo.#####.', '.##########.', '.##########~', '.##########.', '~~~~~~~~~~~~'];

test('holes are the free land closed in by the nation’s own land, the smallest filled first', () => {
  const g = world(HOLES), inside = g.M.holes(g.W.T).map(h => h.cells.length);
  assert.deepEqual(plain(inside), [1, 1, 3, 4], 'not the land outside');
  g.M.fill(false);
  /* the hex beside the lake touches the nation's land too, so it is filled without the lake */
  assert.equal(g.P.sel.length, 7); assert.ok(g.P.sel.every(c => !g.cellsOf('o').includes(c)), 'land only'); assert.deepEqual(g.seq(g.P.sel).blocked, []);
  g.M.fill(true); assert.equal(g.P.sel.length, 9, 'the lakes when asked for');
  g.W.claim(g.P.sel); assert.deepEqual(plain(g.M.holes(g.W.T)), [], 'none once they are claimed');
});

test('with few credits the smallest holes are closed whole, and the panel says what is left', () => {
  const g = world(HOLES, { cr: 2 }); g.M.fill(false); assert.equal(g.P.sel.length, 2, 'two of one hex'); assert.match(g.P.msg, /5 hexes of the holes are still open\. You have 2 land credits/);
  const h = world(['######', '#....#', '######'], { cr: 2 }); h.M.fill(false); assert.equal(h.P.sel.length, 2, 'when not one fits, as much as there is room for'); assert.deepEqual(h.seq(h.P.sel).blocked, []);
});

test('land another nation could reach is no hole; a coast nook is, a long free coast is not', () => {
  assert.deepEqual(plain(world(['######', '#..x##', '######']).M.holes(world(['######', '#..x##', '######']).W.T)), []);
  const nook = world(['~~~~~~', '##..##', '######']); assert.equal(nook.M.holes(nook.W.T)[0].cells.length, 2);
  const coast = world(['~~~~~~~~~~~~~~~~', '#..............#', '################']); assert.equal(coast.M.NOOK, 12); assert.deepEqual(plain(coast.M.holes(coast.W.T)), []);
});

test('filling the holes from the blocks takes out the brush', () => {
  const g = world(HOLES); g.P.z.claim = 0; g.S.mapClaim = { b: 1 }; g.M.fill(false); assert.equal(g.P.z.claim, 1); assert.equal(g.S.mapClaim, null); assert.ok(g.P.sel.length);
});

const LANDS = ['#########', '#C##c####', '#########', '#########', 'xxxxxxxxx', 'xxxxxxxxx', 'nnnnnnnnn', '.........'];
const deal = (extra = {}) => { const g = world(LANDS, { tool: 'ld' }); g.LD.ed = { k: 'deal', to: '', ga: new Set(), gb: new Set(), last: -1, ds: 'Oldmark', ...extra }; return g; };

test('in a land deal the brush takes one nation’s land, on its side, without capitals and cities', () => {
  const g = deal(); g.P.z.ld = 19; g.M.stamp(g.at(2, 3));
  const E = g.LD.ed; assert.ok(E.ga.size > 10); assert.equal(E.gb.size, 0); assert.ok(!E.ga.has(g.at(1, 1)) && !E.ga.has(g.at(1, 4))); assert.match(g.LD.msg, /2 hexes were left out/); assert.equal(E.ds, '', 'no longer a whole province'); assert.equal(E.last, g.at(2, 3));
  g.P.z.ld = 7; g.M.stamp(g.at(4, 4)); assert.equal(E.to, 'you'); assert.ok(E.gb.size > 1); assert.ok([...E.gb].every(c => g.W.T.owner[c] === 1), 'their land only');
  const n = E.gb.size; g.M.stamp(g.at(4, 4)); assert.equal(E.gb.size, 0, n + ' out again');
  g.M.stamp(g.at(6, 4)); assert.match(g.LD.msg, /made with other players/); g.M.stamp(g.at(7, 4)); assert.match(g.LD.msg, /Nobody holds/);
});

test('a side of a deal holds 40 hexes, and the brush says how many fitted', () => {
  const g = deal(); g.P.z.ld = 19; for (const c of [2, 6]) g.M.stamp(g.at(2, c)); const E = g.LD.ed;
  const wide = world(Array(9).fill('##############'), { tool: 'ld' }); wide.LD.ed = { k: 'list', to: '', ga: new Set(), gb: new Set() }; wide.P.z.ld = 19;
  for (const c of [2, 7, 11]) wide.M.stamp(wide.at(4, c)); assert.equal(wide.LD.ed.ga.size, 40); assert.match(wide.LD.msg, /At most 40 hexes a side: only \d+ of \d+ fitted/);
  assert.ok(E.ga.size <= 40);
});

test('the panel: sizes for each tool, the holes, and one button to claim it all', () => {
  const g = world(HOLES); g.P.z.claim = 0; let h = g.M.panel();
  assert.equal((h.match(/type="radio"/g) || []).length, 4); assert.match(h, /value="0" checked/); assert.match(h, /Fill the holes in your land \(7\)/); assert.match(h, /data-v="lakes">With their lakes \(9\)/); assert.doesNotMatch(h, /pkm-claim/);
  g.M.fill(false); h = g.M.panel(); assert.match(h, /data-act="pkm-claim">Claim 7 hexes</); assert.match(h, /7 of your 100 land credits/); assert.match(h, /Fill the lakes in your land \(2\)/);
  const p = world(FIELD, { tool: 'plan' }); assert.equal((p.M.controls(p.W.T).match(/type="radio"/g) || []).length, 3, 'no blocks in a plan'); assert.doesNotMatch(p.M.controls(p.W.T), /pkm-fill/, 'nothing to fill');
  assert.equal(world(FIELD, { cr: 0 }).M.panel(), '');
});

/* a nation with claims, and the tool's undo of them */
function undo(claims, tool = 'claim') {
  const g = world(FIELD, { tool }), E = cs => cs.map((c, k) => ({ c, t: 100 + k })); g.P.z.claim = 7; g.S.nation = { claims: E(claims) }; g.W.claim(claims); g.E = E;
  g.release = c => { g.released.push([...c]); if (g.held) return; g.S.nation = { claims: g.S.nation.claims.filter(e => !c.includes(e.c)) }; g.W.free(c); };
  return g;
}
const BACK = [55, 56, 57, 58, 59];

test('undo gives back the last claim, and only that', () => {
  const g = undo(BACK), was = { claims: g.S.nation.claims.slice(0, 2) };
  assert.deepEqual(plain(g.M.undoFor(was, false)), { act: { a: 'pkm-undo', l: 'Undo' }, p: 1 });
  g.M.press('pkm-undo'); assert.deepEqual(g.released, [[57, 58, 59]]); assert.deepEqual(g.P.sel, [57, 58, 59], 'chosen again, to change'); g.M.press('pkm-undo'); assert.equal(g.released.length, 1, 'once');
});

test('only the last claim’s notice offers undo: the earlier ones go, other notices stay', () => {
  const g = undo(BACK), old = { m: 'A', act: { a: 'pkm-undo' } }, other = { m: 'B' }; g.toasts.cur = old; g.toasts.q = [other, old];
  g.M.undoFor({ claims: g.S.nation.claims.slice(0, 4) }, false); assert.equal(g.toasts.cur, null); assert.deepEqual(g.toasts.q, [other]); assert.deepEqual(g.P.last.cells, [59]);
  g.toasts.cur = other; g.M.undoFor({ claims: [] }, false); assert.equal(g.toasts.cur, other);
});

test('a plan undone is a plan again; land that cannot be released, or another nation’s claim, changes nothing', () => {
  const g = undo(BACK, 'plan'); g.M.undoFor({ claims: g.S.nation.claims.slice(0, 1) }, true); g.M.press('pkm-undo'); assert.deepEqual(g.S.mpDraft, [56, 57, 58, 59]); assert.deepEqual(g.P.sel, []);
  const h = undo(BACK); h.held = true; h.M.undoFor({ claims: [] }, false); h.M.press('pkm-undo'); assert.equal(h.released.length, 1); assert.deepEqual(h.P.sel, []);
  const k = undo(BACK); k.M.undoFor({ claims: [] }, false); k.who = 'another region'; k.M.press('pkm-undo'); assert.deepEqual(k.released, []);
  const m = undo(BACK); assert.equal(m.M.undoFor({ claims: m.S.nation.claims }, false), null, 'nothing new was claimed');
});

test('one button claims what is chosen, and the choice is empty after it, not when the claim is refused', () => {
  const g = world(FIELD); g.P.z.claim = 7; g.M.stamp(g.at(5, 5)); const n = g.P.sel.length; g.refuse = true; g.M.press('pkm-claim'); assert.equal(g.P.sel.length, n);
  g.refuse = false; g.M.press('pkm-claim'); assert.equal(g.claimed.at(-1).cells.length, n); assert.match(g.claimed.at(-1).msg, /^Eternia has claimed \d hexes here\.$/); assert.deepEqual(g.P.sel, []);
});

test('the notice of a claim the player made carries the undo; credits spent for them, and a claim without a notice, do not', () => {
  const w = cut('writeClaims=(f=>function(cells,msg,auto,plan){\n  const n0=S.nation,a=lcHeld(n0)', '})(writeClaims);') + '})(writeClaims);';
  const run = (msg, auto) => { const ctx = { toasts: [], S: { nation: { k: 0 }, view: 'home' }, lcHeld: () => 0, lcCheer: () => '', toast: t => ctx.toasts.push(t), pkmUndoFor: () => ({ act: { a: 'pkm-undo', l: 'Undo' }, p: 1 }), writeClaims: () => { ctx.S.nation = { k: 1 }; return true; } };
    vm.createContext(ctx); vm.runInContext(w + '\nthis.go=writeClaims;', ctx); ctx.go([1], msg, auto); return plain(ctx.toasts); };
  assert.deepEqual(run('Claimed.', false), [{ m: 'Claimed.', act: { a: 'pkm-undo', l: 'Undo' }, p: 1 }]);
  assert.deepEqual(run('Claimed.', true), ['Claimed.']); assert.deepEqual(run('', false), []); assert.deepEqual(run(null, false), []);
});

test('the tool stays out of the start-up file, and its hooks come last', () => {
  assert.match(PART, /^\/\*@eager: /); assert.ok(PART.length < 7000, 'the part is hooks: the tool belongs in game/lazy/pickmany.js');
  assert.doesNotMatch(PART, /addEventListener/); assert.match(world(FIELD).M.help(), /Fill the holes in your land/);
  assert.match(src, /&&!S\.mpMode&&!pkmOn\(\)&&t&&t\.cv===cv/, 'two quick taps with the brush are two clicks, not a zoom');
  assert.match(src, /if\(pkmClaim\(\)&&mpCell\(cell\)\);else if\(cell>=0\)MAPX\.st=/, 'and leave a folded sheet folded');
  assert.match(src, /for\(const x of pkmHover\(f\.cv,c\)\)hexPath\(g,x,HEX_R\)/);
});
