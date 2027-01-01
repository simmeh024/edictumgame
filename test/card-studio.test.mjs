// Par Pari's Card Studio among the Studios in Customise (game/parts/js/2026-12-31-card-studio.js; docs/customise.md): when its
// card is open, held to the rules the server plays by (functions/parpari-core.js), the design kept for the card's picture, a
// design saved counted once for the desk, and what the page tells it. The card itself, the menu and the desk's count with a
// real server are in test/par-pari-e2e.mjs. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { PP, PP_TOP, PP_STUDIO_AT, PP_RUNG_TOP } from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const part = read('game/parts/js/2026-12-31-card-studio.js'), ranks = read('game/parts/js/2026-12-26-par-pari-rankups.js');
const line = (src, from) => { const a = src.indexOf(from); assert.ok(a >= 0 && src.indexOf(from, a + 1) < 0, 'once in the source: ' + from); return src.slice(a, src.indexOf('\n', a)); };
const upTo = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return src.slice(a, b); };

function studio(n = { name: 'Aland' }, o = {}) {
  const store = {}, commits = [];
  const ctx = vm.createContext({ PRP: { st: o.st || null }, S: { nation: n, ownIn: o.ownIn !== false }, OBS: !!o.obs, PRU_TOP: PP_RUNG_TOP, PRU_SEASONS: [1, 1, 1], ppcBits: x => (x && x.ppc) || 0, myId: () => 'u1',
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    clone: x => structuredClone(x), gbBump: (m, k, by) => { m.tly = m.tly || {}; m.tly[k] = (m.tly[k] || 0) + by; }, commit: m => { commits.push(m); ctx.S.nation = m; } });
  vm.runInContext(line(ranks, 'const pruRanks=') + '\n' + upTo(part, 'const CDS_AT=', 'sdrBase.cards=') + '\nthis.X={CDS_AT,CDS_DIVS,cdsTop,cdsOpen,cdsKept,cdsMine,cdsSaved};', ctx);
  return { ...ctx.X, ctx, store, commits };
}

test('the card opens at the group the server keeps designs from, by the ranks, the crates or the server’s answer', () => {
  const X = studio(); assert.equal(X.CDS_AT, PP_STUDIO_AT); assert.equal(X.CDS_DIVS, PP.DIVS);
  const at = pprk => X.cdsTop({ pprk });
  assert.equal(X.cdsOpen({}), false, 'a nation that never played'); assert.equal(X.cdsOpen(null), false);
  assert.equal(at([PP_STUDIO_AT * PP.DIVS - 1, 0, 0, 0]), PP_STUDIO_AT - 1, 'Parchment I'); assert.equal(at([PP_STUDIO_AT * PP.DIVS, 0, 0, 0]), PP_STUDIO_AT, 'Vellum III');
  assert.equal(at([0, 0, PP_RUNG_TOP, 0]), PP_TOP, 'Porphyry, in any season'); assert.equal(at([PP_RUNG_TOP, 3, 0, 0]), PP_TOP, 'the best season counts');
  assert.equal(X.cdsOpen({ ppc: 1 }), false, 'the crate of Parchment'); assert.equal(X.cdsOpen({ ppc: 0b11 }), true, 'the crate of Vellum');
  const n = { name: 'Aland' }, Y = studio(n, { st: { me: { top: 2 } } }); assert.equal(Y.cdsOpen(n), true, 'the server has seen it in Vellum'); assert.equal(Y.cdsOpen({ name: 'Bland' }), false, 'which says nothing of another nation');
});
test('the design is kept for the card’s picture; the classic look is not', () => {
  const X = studio(); X.cdsKept({ b: 'lattice' }); assert.equal(X.cdsMine().b, 'lattice'); X.cdsKept(null); assert.equal(X.cdsMine(), null); assert.deepEqual(X.store, {});
  X.store['edictum.prp.cd.u1'] = '{broken'; assert.equal(X.cdsMine(), null);
});
test('a design saved counts once for the desk, and the same one again does not', () => {
  const X = studio(); X.cdsSaved({ b: 'lattice' }, null); assert.equal(X.commits.length, 1); assert.equal(X.ctx.S.nation.tly.ppcd, 1);
  X.cdsSaved({ b: 'lattice' }, { b: 'lattice' }); assert.equal(X.commits.length, 1, 'nothing changed'); X.cdsSaved(null, { b: 'lattice' }); assert.equal(X.ctx.S.nation.tly.ppcd, 2, 'back to the classic look');
  for (const o of [{ obs: true }, { ownIn: false }]) { const Y = studio(undefined, o); Y.cdsSaved({ b: 'dots' }, null); assert.equal(Y.commits.length, 0, JSON.stringify(o)); }
});
