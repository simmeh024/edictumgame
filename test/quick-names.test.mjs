// Quick Found names (29 November 2026; game/edictum.html, "Names for a new nation"): 518 written names, a generator with
// seven styles, the rules every name meets (nameOk), and Regenerate drawing a type of state the visitor has not picked.
// Checked with the game's own code, cut from its source. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const data = JSON.parse(readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
const G = vm.createContext({ Math, String, Set, Array });
vm.runInContext(vars(src.match(/^const NAME_IDEAS = [\s\S]*?\];/m)[0]), G);
vm.runInContext(vars(src.match(/^const PRETITLES = .*$/m)[0]), G);
vm.runInContext(vars(cut('const NAME_PARTS={a:', '\n/* the rules every name meets')), G);
vm.runInContext(fn('nameOk') + fn('nameStyled') + fn('nameIdea') + vars(src.match(/^const PT_DRAW=.*$/m)[0]) + fn('ptDraw'), G);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const npcNames = new Set(data.regions.flatMap(r => r.npcs.map(n => n.name.toLowerCase())));

test('518 written names, all different, every one meets the rules, none a computer nation’s', () => {
  const L = G.NAME_IDEAS;
  assert.equal(L.length, 518);assert.equal(new Set(L.map(x => x.toLowerCase())).size, 518);
  assert.deepEqual([...L.filter(n => !G.nameOk(n))], []);assert.deepEqual([...L.filter(n => npcNames.has(n.toLowerCase()))], []);
  assert.ok(L.every(n => /^[A-Z][a-z]+$/.test(n)), 'one word, a capital first');
  assert.ok(pkg.scripts['test:fx'].includes('test/quick-names.test.mjs'));
});

test('the rules: Estmoor and Eldermoor come up at last; stutters, hard clusters and doubled consonants do not', () => {
  for (const n of ['Estmoor', 'Eldermoor', 'Sobrenna', 'Corvania', 'Fjallmark', 'Thistlemere']) assert.ok(G.nameOk(n), n);
  for (const n of ['Mirararis', 'Keshesh', 'Battoria', 'Kaaieva', 'Vranhold', 'Sky', 'Grimshavnbergen', 'Ulvsund', 'Bjornvik']) assert.ok(!G.nameOk(n), n);
});

test('every style gives many good names, and Regenerate mixes the list with them', () => {
  assert.deepEqual([...G.NAME_STYLES.map(s => s.k)], ['latin', 'nordic', 'english', 'slavic', 'iberian', 'desert', 'classic']);
  const R = seeded(11);
  for (const st of G.NAME_STYLES) {
    const ok = new Set();let n = 0;
    for (let i = 0; i < 300; i++) { const nm = G.nameStyled(st.k, R); if (G.nameOk(nm)) { ok.add(nm); n++; } }
    assert.ok(n / 300 > 0.6, `${st.k}: ${n} of 300 meet the rules`);assert.ok(ok.size > 150, `${st.k}: ${ok.size} different`);
    for (const nm of ok) assert.match(nm, /^[A-Z][a-z]+$/);
  }
  /* nameIdea: never a taken name, never the one it replaces */
  G.allNations = () => [{ n: { name: 'Corvania' } }];G.NPC_NATIONS = [{ name: 'Lockhaven' }];
  const seen = new Set();for (let i = 0; i < 400; i++) { const nm = G.nameIdea('Halveth');assert.ok(G.nameOk(nm), nm);assert.notEqual(nm, 'Halveth');assert.notEqual(nm, 'Corvania');assert.notEqual(nm, 'Lockhaven');seen.add(nm); }
  assert.ok(seen.size > 300, seen.size + ' different names in 400 draws');
  const listed = [...seen].filter(n => G.NAME_IDEAS.includes(n)).length;assert.ok(listed > 200 && listed < 340, listed + ' of them from the list');
});

test('Regenerate draws a type of state, never the same twice running, unless the visitor picked one', () => {
  const R = seeded(5), seen = new Map();
  for (let i = 0; i < 2000; i++) { const p = G.ptDraw('Republic', R);assert.notEqual(p, 'Republic');assert.ok(G.PRETITLES.includes(p), p);seen.set(p, (seen.get(p) || 0) + 1); }
  assert.ok(seen.get('Kingdom') > seen.get('Colony'), 'the common ones more often');assert.equal(seen.size, G.PT_DRAW.length - 1);
  assert.ok(G.PT_DRAW.every(([p]) => G.PRETITLES.includes(p)));
  assert.match(src, /if\(!hmLockedN\(d\)\)\{d\.name=nameIdea\(d\.name\);[^\n]*\n  if\(d\.ptAuto!==false\)d\.pretitle=ptDraw\(d\.pretitle\);/);
  assert.match(src, /if\(field==='pretitle'\)S\.draft\.ptAuto=false;/, 'a type of state picked by hand stays');
});
