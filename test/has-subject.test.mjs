// No rule with :has() may leave what it styles without a name. On 24 December 2026 one such rule, the Club's wax seal on a
// letter (.bub:has(>.cr4-wax)>:not(.cr4-wax)), had the browser restyle the whole page, every element of it, at every
// change of any page: the browser keeps one list of what may change when something inside a :has() does, html and body are
// on it (html:has(…) .toast), and a subject with no class, id, attribute or tag adds "anything" to that list. A redraw of
// Par Pari took 97 ms on a desktop and over a second on a phone, half of it or more for this. Name what is styled
// (.bub:has(>.cr4-wax)>.bub-t), or do without :has() (.bub>.cr4-wax~*). Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/* s cut at any of the characters of at, outside brackets and quotes */
function cut(s, at) {
  const out = []; let d = 0, q = '', a = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--;
    else if (!d && at.includes(c)) { out.push(s.slice(a, i)); a = i + 1; }
  }
  return [...out, s.slice(a)];
}
/* every selector of a stylesheet, those inside @media and @supports too */
function selectors(css) {
  const out = []; let from = 0, q = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c;
    else if (c === '{') { const h = css.slice(from, i).trim(); if (h && h[0] !== '@') out.push(...cut(h, ',').map(x => x.trim())); from = i + 1; } else if (c === '}' || c === ';') from = i + 1;
  }
  return out;
}
/* a compound without what is inside its :not(…) and :has(…): neither names what is styled */
function bare(c) {
  for (;;) {
    const m = /:(not|has)\(/.exec(c); if (!m) return c;
    let d = 1, j = m.index + m[0].length; while (d && j < c.length) { if (c[j] === '(') d++; else if (c[j] === ')') d--; j++; }
    c = c.slice(0, m.index) + c.slice(j);
  }
}
/* :is(…) and :where(…) name it when every choice does */
function named(c) {
  let x = bare(c); const lists = [];
  for (let m; (m = /:(is|where)\(/.exec(x));) { let d = 1, j = m.index + m[0].length; const a = j; while (d && j < x.length) { if (x[j] === '(') d++; else if (x[j] === ')') d--; j++; } lists.push(x.slice(a, j - 1)); x = x.slice(0, m.index) + x.slice(j); }
  x = x.replace(/::?[\w-]+(\([^)]*\))?/g, '');
  return /[.#[]/.test(x) || /^[a-z]/i.test(x) || lists.some(l => cut(l, ',').every(y => named(cut(y.trim(), ' >+~').pop())));
}
/* the selectors whose :has() is followed by a subject that names nothing */
const nameless = css => selectors(css.replace(/\/\*[\s\S]*?\*\//g, '')).filter(s => {
  if (!s.includes(':has(')) return false;
  const parts = cut(s.replace(/\s*([>+~])\s*/g, '$1'), ' >+~').filter(Boolean), i = parts.findIndex(c => c.includes(':has('));
  return i >= 0 && i < parts.length - 1 && !named(parts[parts.length - 1]);
});

test('the check itself: a nameless subject after :has() is found, a named one is not', () => {
  for (const s of ['.a:has(>.b)>:not(.b)', '.a:has(.b) *', '.a:has(.b)>:first-child', '@media (x){.q,.a:has(.b) :is(*,.c)', '.a:has(.b)>.d>*']) assert.equal(nameless(s + '{color:red}').length, 1, s);
  for (const s of ['.a:has(.b)', '.a:has(.b) .c', '.a:has(.b)>p', '.a:has(.b) :is(.c,p)', '.a:has(.b) [data-x]:not(.y)', 'html:has(#an-st:not([hidden])) .toast', '.a>:not(.b)', '.a>.b~*', '.a:has(>.b,.c>*) .d::before']) assert.deepEqual(nameless(s + '{color:red}'), [], s);
});

test('no stylesheet of the game has a rule with :has() that may style anything', () => {
  const dir = new URL('../game/parts/css/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.css')); let has = 0;
  for (const f of files) { const css = readFileSync(new URL(f, dir), 'utf8'); has += (css.match(/:has\(/g) || []).length; assert.deepEqual(nameless(css), [], f + ': name what the rule styles, or write it without :has()'); }
  assert.ok(files.length > 50 && has > 50, 'the stylesheets were read');
});

test('the Club’s seal: what opens under it is what follows it, and it comes first in the letter', () => {
  const css = readFileSync(new URL('../game/parts/css/2026-12-20-club-round-four.css', import.meta.url), 'utf8');
  assert.match(css, /\n\.bub>\.cr4-wax~\*\{animation:cr4Open /); assert.match(css, /prefers-reduced-motion:reduce\)\{\.bub \.cr4-wax\{display:none\}\.bub>\.cr4-wax~\*\{animation:none\}\}/);
  assert.match(readFileSync(new URL('../game/parts/js/0090-growth-milestones.js', import.meta.url), 'utf8'), /data-t="\$\{m\.t\}">\$\{dmSealSpan\(m,P\)\}/);
});
