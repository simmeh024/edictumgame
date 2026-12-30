// VIT-KJ05P (30 December 2026): "The text overflows the postcard and is only readable when you select the text". The
// list of letters is a flex column with a max-height. A flex item never shrinks below its words, unless it has a
// min-height of its own: the illustrated papers do, so in a full list each was squashed to it and the words ran out
// below. The list's letters may not shrink at all. test/letters-e2e.mjs looks at it in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const DIR = new URL('../game/parts/css/', import.meta.url);
const css = readdirSync(DIR).filter(f => f.endsWith('.css')).sort().map(f => readFileSync(new URL(f, DIR), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

test('the list of letters is still a column that scrolls, where letters could shrink', () => {
  const list = css.match(/(?:^|\})\s*\.bubs\{([^}]*)\}/);
  assert.ok(list, 'no .bubs rule');
  assert.match(list[1], /display:flex/); assert.match(list[1], /flex-direction:column/); assert.match(list[1], /max-height:/);
});
test('no letter shrinks below its words, whatever min-height its paper has', () => {
  assert.match(css, /(?:^|\})\s*\.bubs>\*\{flex-shrink:0\}/);
  const papers = css.split('\n').filter(l => /^\.bub\.lpx\./.test(l) && /min-height:/.test(l));
  assert.ok(papers.length >= 5, 'papers with a min-height: ' + papers.length);
  for (const l of css.split('\n')) if (/\.bub[.\s{:]/.test(l)) assert.doesNotMatch(l, /flex-shrink:[1-9]|flex:\s*(?:\d+ [1-9]|auto|initial)/, l.slice(0, 120));
});
