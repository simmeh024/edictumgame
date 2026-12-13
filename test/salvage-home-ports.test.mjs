// The Salvage ships card's home-port pickers (13 Dec 2026). Each picker had a fixed 180px share of the row, but its
// select kept the width of its longest port name (about 290px), so ship one's select ran under ship two's and ship
// two's ran out of the card. Now each picker is as wide as its select and wraps onto a line of its own instead.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const css = src.slice(src.indexOf('<style'), src.indexOf('</style>'));
const rule = sel => { const m = css.match(new RegExp('(?:^|[}\\n])' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}')); assert.ok(m, sel); return m[1]; };

test('a picker takes its select\'s width, not a fixed share of the row', () => {
  const hl = rule('.ds-hl');
  assert.match(hl, /flex:0 1 auto/, 'sized by its content, so two long selects wrap instead of overlapping');
  assert.match(hl, /grid-template-columns:minmax\(0,auto\)/, 'its column may shrink below the select on a narrow card');
  assert.match(hl, /min-width:0/);
  assert.doesNotMatch(hl, /flex:1 1 180px/);
});

test('the select stays inside its picker', () => {
  const s = rule('.ds-hl select');
  assert.match(s, /max-width:100%/);
  assert.match(s, /min-width:0/);
  assert.match(s, /justify-self:start/, 'not stretched to a wide line');
});

test('the pickers still sit in a wrapping row', () => {
  assert.match(rule('.ds-home'), /display:flex;flex-wrap:wrap/);
});
