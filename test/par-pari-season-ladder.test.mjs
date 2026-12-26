// The ladder of each season (docs/par-pari.md › Longer ladders from Season I): a group takes 300 Seals in the preseason and
// 450 from Season I on. The sizes, the turn of the season, a match on either side of it, and a guard: whatever makes a rank
// of Seals is told the season, in the rules, the server and the page. No Firebase and no browser.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../functions/parpari-core.js';
const { PP, PP_TOP, PP_GROUPS, ppDiv, ppGroupSeals, ppGroup, ppGroupOf, ppToNext, ppRung, ppRungName, ppPlace, ppPotOpen, ppPotAdd, ppRecord, ppRoll, ppSettle, ppCashIn, ppDayStat, ppSeasonStart, ppDay } = P;
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const S1 = PP.S1, LAST = S1 - 1;

test('a group takes 300 Seals in the preseason and 450 from Season I on, a division a third of it', () => {
  assert.deepEqual([0, 1, 2, 14].map(k => [ppDiv(k), ppGroupSeals(k)]), [[100, 300], [150, 450], [150, 450], [150, 450]]);
  const from = k => PP_GROUPS.map((_, g) => g * ppGroupSeals(k)); /* the table of the docs */
  assert.deepEqual(from(0), [0, 300, 600, 900, 1200, 1500, 1800, 2100]); assert.deepEqual(from(1), [0, 450, 900, 1350, 1800, 2250, 2700, 3150]);
  for (const k of [0, 1, 2]) for (let r = 0; r <= P.PP_RUNG_TOP; r++) {
    const lo = r * ppDiv(k), hi = lo + ppDiv(k) - 1;
    for (const s of [lo, hi]) { assert.equal(ppGroup(s, k).name, ppRungName(r), `${s} in season ${k}`); assert.equal(ppRung(s, k), r); assert.equal(ppGroup(s, k).g, Math.min(PP_TOP, Math.floor(r / PP.DIVS))); }
    assert.equal(ppToNext(lo, k), r === P.PP_RUNG_TOP ? 0 : ppDiv(k)); assert.equal(ppToNext(hi, k), r === P.PP_RUNG_TOP ? 0 : 1);
  }
  assert.deepEqual([2699, 2700].map(s => ppPotOpen(s, 1)), [true, false], 'the Pot fills below Gold, where Gold begins this season'); assert.equal(ppPotAdd({ s: 1850, ss: 1, pt: 0, pn: 0 }), 2); assert.equal(ppPotAdd({ s: 1850, ss: 0, pt: 0, pn: 0 }), 0);
});

test('the turn of the season: the preseason’s ladder to its last moment, then a place on the longer one, and nobody’s Seals change before it', () => {
  assert.deepEqual([0, 299, 599, 600, 1199, 1200, 2100, 9000].map(s => ppPlace(s, 0)), [0, 0, 0, 450, 450, 900, 900, 900]); assert.deepEqual([899, 900, 1799, 1800, 3150].map(s => ppPlace(s, 1)), [0, 450, 450, 900, 900]);
  const top = { gv: 1, s: 2100, hi: 2140, w: 50, l: 20, ss: 0, top: 7 }, before = ppRoll(top, 0), after = ppRoll(top, 1);
  assert.deepEqual([before.s, ppGroupOf(before).name, before.rr], [2100, 'Porphyry', [21, 0, 0, 0]]);
  assert.deepEqual([after.s, after.hi, after.ss, ppGroupOf(after).name], [900, 900, 1, 'Vellum III']); assert.deepEqual(after.ls, { k: 0, g: 7, s: 2100, w: 50, l: 20, d: 0 }); assert.deepEqual(after.rr, [21, 0, 0, 0], 'the ranks of the preseason as they were');
  assert.equal(after.top, 7, 'the Card Studio’s too'); assert.equal(ppRecord({ s: 2110, ss: 1 }).top, 4, '2,110 Seals are Marble in Season I'); assert.equal(ppRecord({ s: 2110, ss: 0 }).top, 7);
});

test('a match and a cash-in go by the ladder of the record’s season', () => {
  const win = (L, now) => ppSettle({ gv: 1, fw: ppDay(now), ...L }, { role: 'a', res: 'w', opp: L.s, now });
  const a = win({ s: 895, ss: 0 }, LAST), b = win({ s: 895, ss: 1 }, S1), c = win({ s: 1340, ss: 1 }, S1), d = win({ s: 3140, ss: 1, c1: 6 }, S1);
  assert.deepEqual([a.d, a.up, ppGroupOf(a.L).name, a.L.rr], [24, true, 'Bronze III', [9, 0, 0, 0]]);
  assert.deepEqual([b.d, b.up, ppGroupOf(b.L).name, b.L.rr], [24, true, 'Vellum III', [0, 6, 0, 0]], 'the same Seals, the same pay, another ladder'); assert.deepEqual([c.up, ppGroupOf(c.L).name, c.L.c1], [true, 'Bronze III', 3]);
  assert.deepEqual([ppGroupOf(d.L).name, d.L.c1, d.L.rr[1]], ['Porphyry', 7, 21], 'the Victor’s at 3,150');
  const e = ppCashIn({ gv: 1, s: 1340, ss: 1, pt: 12, pn: 3 }, { now: S1 }); assert.deepEqual([e.d, e.up, e.L.s, e.L.sh], [12, true, 1352, PP.SHIELD]); assert.equal(ppCashIn({ gv: 1, s: 940, ss: 1, pt: 12, pn: 3 }, { now: S1 }).up, false);
  /* a loss inside the shield stops at the group's own floor */
  assert.equal(ppSettle({ gv: 1, s: 1352, ss: 1, sh: 2 }, { role: 'a', res: 'l', opp: 1352, now: S1 }).L.s, 1350);
  /* the staff's counters: the group by the season the match was played in */
  const m = t => ppDayStat({ t, win: 'a', A: { s: 1000, d: 24 }, B: { s: 1000, d: -18 } }).gk; assert.deepEqual(m(LAST), { bronze: 1 }); assert.deepEqual(m(S1), { vellum: 1 }); assert.deepEqual(m(ppSeasonStart(3)), { vellum: 1 });
});

/* the arguments of every call of `name` in a source, its own definition and comments aside */
function callsOf(src, name) {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' ')), out = [];
  for (const m of code.matchAll(new RegExp(`(?<!function )\\b${name}\\(`, 'g'))) {
    let d = 1, i = m.index + m[0].length, args = 1; const at = i;
    for (; i < code.length && d; i++) { const c = code[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && d === 1) args++; }
    out.push({ line: code.slice(0, m.index).split('\n').length, args, text: code.slice(at, i - 1) });
  }
  return out;
}
test('whatever makes a rank of Seals is told the season: one left out would count as the preseason', () => {
  const files = ['functions/parpari-core.js', 'functions/parpari.js', 'functions/civic.js', 'functions/shop.js', 'game/lazy/parpari.js', 'game/lazy/ppclub.js', 'game/lazy/pphealth.js', 'game/parts/js/2026-12-20-par-pari.js', 'game/parts/js/2026-12-26-par-pari-rankups.js'];
  let n = 0;
  for (const f of files) { const s = read(f);
    for (const name of ['ppGroup', 'ppToNext', 'ppRung', 'ppPlace', 'ppPotOpen']) for (const c of callsOf(s, name)) { n++; assert.ok(c.args >= 2, `${f}:${c.line} ${name}(${c.text}) says no season`); }
    if (f !== 'functions/parpari-core.js') assert.doesNotMatch(s, /\bPP\.DIV(_S1)?\b|\* ?300\b(?=[,)\s-])[^\n]*Seals|groupBadge\(P, [^,()]*\* ?\d/, f + ' has a ladder’s size of its own'); }
  assert.ok(n > 25, 'and they were found: ' + n);
  assert.doesNotMatch(read('functions/parpari.js'), /\.map\(pp(Group|Rung|ToNext)\)/);
});
