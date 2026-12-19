// The rules stay well inside what Firebase compiles. A function declared at the root of the rules is compiled into every
// match block below it (Firebase, "Security Rules language": move helpers into the match block that uses them), so the
// compiled rules grow with (root functions) x (match blocks). On 11 Dec 2026 they passed Firebase's limit: the bug desk's
// train (deskConfig, one more block, and slaPair, one more root function) made the deploy fail with "Ruleset is too
// complex to compile. Reduce the number of functions declared in the ruleset" (deploy 48894514320). The rules then held
// 45 root functions, 28 of them used by one block alone; those now sit in their block.
//
// The measure here: for each function, its tokens times the match blocks it is compiled into (its own block and every
// block inside it). Firebase took 1,072,084 (ebf569d, 11 Dec 2026) and refused 1,099,746 (c51b974). The budget is half of
// what it took, for the room to grow; a function that one block alone uses goes into that block.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ACCEPTED = 1072084, BUDGET = Math.floor(ACCEPTED / 2);

/* where the code is (not in a string or a comment) */
function codeMask(s) {
  const code = new Uint8Array(s.length);
  for (let i = 0, st = ''; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (st === '//') { if (c === '\n') st = ''; continue; }
    if (st === "'" || st === '"') { if (c === '\\') i++; else if (c === st) st = ''; continue; }
    if (c === '/' && n === '/') { st = '//'; i++; continue; }
    if (c === "'" || c === '"') { st = c; continue; }
    code[i] = 1;
  }
  return code;
}
const tokens = s => (s.replace(/\/\/[^\n]*/g, '').match(/[A-Za-z_$]\w*|\d+|'[^']*'|==|!=|&&|\|\||[<>]=?|[()\[\]{}.,!+*\/%:-]/g) || []).length;

/* the rules as a tree of match blocks, each with its functions; the measure; and the root functions one block alone uses */
export function measure(src) {
  const code = codeMask(src);
  const close = o => { let d = 0; for (let i = o; i < src.length; i++) { if (!code[i]) continue; if (src[i] === '{') d++; else if (src[i] === '}') { d--; if (!d) return i; } } throw new Error('unclosed block at ' + o); };
  const block = (from, to, name) => {
    const b = { name, fns: [], kids: [] };
    for (let i = from; i < to;) {
      if (!code[i]) { i++; continue; }
      const rest = src.slice(i, i + 300);
      let m;
      if ((m = rest.match(/^function\s+(\w+)\s*\([^)]*\)\s*\{/))) { const o = i + m[0].length - 1, e = close(o); b.fns.push({ name: m[1], body: src.slice(o + 1, e) }); i = e + 1; continue; }
      if ((m = rest.match(/^match\s+(\S+)\s*\{/))) { const o = i + m[0].length - 1, e = close(o); const k = block(o + 1, e, m[1]); k.text = src.slice(o + 1, e); b.kids.push(k); i = e + 1; continue; }
      i++;
    }
    return b;
  };
  const DM = 'match /databases/{database}/documents', o = src.indexOf('{', src.indexOf(DM) + DM.length);
  assert.ok(src.indexOf(DM) > 0, 'the documents block');
  const docs = block(o + 1, close(o), DM);
  const count = b => 1 + b.kids.reduce((a, k) => a + count(k), 0);
  let total = 0;
  const walk = b => { const n = count(b) - (b === docs ? 1 : 0); for (const f of b.fns) total += tokens(f.body) * n; b.kids.forEach(walk); };
  walk(docs);
  /* root functions, and the top-level blocks that use each, directly or through other root functions */
  const F = Object.fromEntries(docs.fns.map(f => [f.name, f]));
  const callsIn = s => Object.keys(F).filter(n => new RegExp('\\b' + n + '\\s*\\(').test(s.replace(/\/\/[^\n]*/g, '')));
  const closure = names => { const seen = new Set(names), q = [...names]; while (q.length) for (const c of callsIn(F[q.pop()].body)) if (!seen.has(c)) { seen.add(c); q.push(c); } return seen; };
  const users = Object.fromEntries(Object.keys(F).map(n => [n, []]));
  for (const k of docs.kids) for (const n of closure(callsIn(k.text))) users[n].push(k.name);
  const single = Object.keys(F).filter(n => users[n].length === 1).map(n => ({ name: n, block: users[n][0], tokens: tokens(F[n].body) }));
  return { total, rootFunctions: docs.fns.length, blocks: count(docs) - 1, single };
}

for (const file of ['firestore.rules', 'firestore.forbidden.rules']) {
  test(`${file}: its functions, compiled into every block below them, stay within half of what Firebase took`, () => {
    const m = measure(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
    assert.ok(m.blocks > 150 && m.rootFunctions > 10, 'the rules were read: ' + JSON.stringify({ blocks: m.blocks, root: m.rootFunctions }));
    assert.ok(m.total <= BUDGET, `${m.total} over the budget of ${BUDGET}: move a function that one match block alone uses into that block`
      + ` (the largest: ${m.single.sort((a, b) => b.tokens - a.tokens).slice(0, 5).map(s => `${s.name} in ${s.block}`).join(', ')})`);
  });
}

test('no large function sits at the root that one match block alone uses', () => {
  /* caOn and caParts are the ship-dark gate (docs/forbidden-reach.md), and paxOn, paxParts and paxSees its Pax switches (#931),
     kept at the root for the collections the update adds */
  const m = measure(readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'));
  const big = m.single.filter(s => s.tokens > 40 && !['caOn', 'caParts', 'paxOn', 'paxParts', 'paxSees'].includes(s.name));
  assert.deepEqual(big.map(s => `${s.name} (${s.tokens} tokens, in ${s.block} alone)`), []);
});

test('a root function counts once for each block it is compiled into, a block\'s own function once', () => {
  /* the shape of 11 Dec 2026, in small: one root function compiled into many blocks counts once for each */
  const many = n => Array.from({ length: n }, (_, i) => `    match /c${i}/{id} {\n      allow read: if f(1);\n    }\n`).join('');
  const rules = body => `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n${body}  }\n}\n`;
  const fn = '    function f(x) {\n      return x == 1 && x != 2;\n    }\n';
  const a = measure(rules(fn + many(10))), b = measure(rules(many(10).replace('    match /c0/{id} {\n', '    match /c0/{id} {\n  ' + fn.trim() + '\n')));
  assert.equal(a.blocks, 10);
  assert.equal(a.total, 10 * b.total, 'at the root, compiled into all ten blocks; in one block, into that one');
  assert.deepEqual(a.single, [], 'used by ten blocks');
});
