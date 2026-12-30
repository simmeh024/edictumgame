// A rule for what comes after something (.a>*+*, .b input+span, .c svg+svg) needs a name on the left of its + or ~: a
// class, an id or an attribute. Without one the browser cannot tell which element was meant, so when anything at all is
// put in front of something else, or taken away there, it can restyle every element of the page that the right side fits:
// every span, every icon, or with * everything. On 30 December 2026 eight such rules, of the Settings, the Assembly, the
// press office and others, did that on Cities: 8,800 elements at a tick of a box on Upgrades (until its new filter bar),
// 18,300 (42 ms) for one line put in at the top of the page, which takes 460 (4 ms) without them. Name the left side (.sg-fs>.sg-ch+*), or say what is meant without it (.asm-sc>:not(:first-child)). A
// paragraph, a list or a line break after another (p+p, li+li) may stay: there are few of them. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/* s cut at any of the characters of at, outside brackets and quotes: [part, the character after it] */
function cut(s, at) {
  const out = []; let d = 0, q = '', a = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--;
    else if (!d && at.includes(c)) { out.push([s.slice(a, i), c]); a = i + 1; }
  }
  return [...out, [s.slice(a), '']];
}
/* every selector of a stylesheet, those inside @media and @supports too */
const selectors = css => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{/g)].map(m => m[1].trim()).filter(h => h && h[0] !== '@').flatMap(h => cut(h, ',').map(([x]) => x.trim()));
/* a class, an id or an attribute of the element's own: what stands inside :not(…), :is(…) and the like does not count, the browser does not use it here */
const named = c => { let x = c; for (let y; (y = x.replace(/:[\w-]+\([^()]*\)/g, '')) !== x;) x = y; return /[.#[]/.test(x); };
const TEXT = /^(p|ul|ol|li|dl|br)(?![\w-])/i;
const loose = css => selectors(css).filter(s => {
  const parts = cut(s.replace(/\s*([>+~])\s*/g, '$1'), ' >+~').filter(([c]) => c);
  return parts.some(([c, op]) => (op === '+' || op === '~') && !named(c)) && !named(parts.at(-1)[0]) && !TEXT.test(parts.at(-1)[0]);
});

test('the check itself: a nameless left side is found, a named one is not', () => {
  for (const s of ['.a>*+*', '.a>legend+*', '.b input:checked+span', '.c i + i', '.d>svg+svg', '.a :not(.b)+span', '.a :is(.b,.c)~i', '@media (x){.q,.a input:not([type="x"])+b::after', '.a p+div>span'])
    assert.equal(loose(s + '{color:red}').length, 1, s);
  for (const s of ['.a>.b+*', '.a>:not(:first-child)', '.b input[name="x"]:checked+span', '#c+i', '.a p+p', '.a li + li::before', '.a ul+p', '.a h2+.b', '.a>.b~*', '.a span', '.a:has(>b+i)', '[data-x="a+b"] i'])
    assert.deepEqual(loose(s + '{color:red}'), [], s);
});

test('no stylesheet of the game has a rule that restyles the page at every change of it', () => {
  const dir = new URL('../game/parts/css/', import.meta.url); let n = 0;
  for (const f of readdirSync(dir).filter(f => f.endsWith('.css'))) { const css = readFileSync(new URL(f, dir), 'utf8'); n += selectors(css).filter(s => /[+~]/.test(s)).length; assert.deepEqual(loose(css), [], f + ': give the left side of + or ~ a class, an id or an attribute'); }
  assert.ok(n > 50, 'the stylesheets are read: ' + n + ' rules with + or ~');
});
