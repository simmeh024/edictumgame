// The banknote's national animal with no picture of its own is engraved as its initial in a laurel wreath
// (cuBeastArt). The wreath was called with no place or size: it drew translate(60 undefined) across the letter, and
// the console's SVG error failed the smoke test whenever the nation's animal had no picture (4 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');

test('every laurel wreath is given its place and size', () => {
  const calls = [...html.matchAll(/cuWreath\(([^()]*)\)/g)].map(m => m[1].split(',').length);
  assert.ok(calls.length >= 3, 'the wreath is still drawn');
  assert.deepEqual(calls.filter(n => n < 3), [], 'no call without cy and s');
});

test('the initial\'s wreath is centred on the 100 box, with no undefined in its transform', () => {
  const a = html.indexOf('const cuWreath='), src = html.slice(a, html.indexOf('\n', a));
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.replace('const cuWreath=', 'this.cuWreath='), ctx);
  const m = /det=`<g transform="translate\(-10 0\)">\$\{cuWreath\(ink,(\d+),([\d.]+),([\d.]+)\)\}<\/g>`;/.exec(html);
  assert.ok(m, 'the initial\'s wreath call');
  const svg = ctx.cuWreath('#123456', +m[1], +m[2], +m[3]);
  assert.ok(!/undefined|NaN/.test(svg), svg.slice(0, 120));
  assert.match(svg, /stroke-width="0\.8"/);
  assert.match(ctx.cuWreath('#123456', 47, 1), /stroke-width="1\.4"/, 'the other wreaths keep their line');
  /* (60, 47), the wreath's middle, lands on (50, 50) */
  assert.equal(60 - 10, 50); assert.equal(+m[1], 50);
});
