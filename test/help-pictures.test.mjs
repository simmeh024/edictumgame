// The pictures of How to play (docs/help.md): every picture on the list is in src/help in light and dark, nothing else is
// there, the sizes are the pictures' own, and each has words for a reader who cannot see it. node --test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), DIR = path.join(ROOT, 'src', 'help');
const PART = fs.readFileSync(path.join(ROOT, 'game/parts/js/2027-01-09-help-pictures.js'), 'utf8'), PICS = JSON.parse(/const HELP_PICS=(\{[\s\S]*?\n\});/.exec(PART)[1]);
/* the width and height a .webp file says it has (lossy, lossless or extended) */
function size(f) {
  const b = fs.readFileSync(f), k = b.toString('latin1', 12, 16);
  if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}

test('every picture on the list is there, light and dark, and nothing else', () => {
  const want = Object.keys(PICS).flatMap(k => [`${k}-dark.webp`, `${k}-light.webp`]).sort();
  assert.ok(want.length >= 60); assert.deepEqual(fs.readdirSync(DIR).sort(), want, 'run tools/help-shots.mjs again, or take away what is no longer used');
});
test('a picture has the shape the page keeps for it, and is small enough to send', () => {
  let all = 0;
  for (const [k, P] of Object.entries(PICS)) for (const t of ['light', 'dark']) {
    const f = path.join(DIR, `${k}-${t}.webp`), [w, h] = size(f), b = fs.statSync(f).size; all += b;
    assert.ok(Math.abs(w / h * P.h / P.w - 1) < .02, `${k}-${t}: ${w}x${h}, the list says ${P.w}x${P.h}`); assert.ok(b < 130e3, `${k}-${t}: ${b} bytes`);
  }
  assert.ok(all < 3e6, `${all} bytes together`);
});
test('a picture of a page has words, and its points lie on it and are explained', () => {
  for (const [k, P] of Object.entries(PICS)) {
    if (P.th) continue; assert.ok((P.a || '').length > 15, k + ' has no words for a screen reader'); assert.ok(!/—|!/.test(JSON.stringify(P)), k);
    for (const p of P.p || []) { assert.ok(p[0] > 0 && p[0] < 100 && p[1] >= 0 && p[1] <= 100, `${k}: a point off the picture`); assert.ok(p[2].length > 5, k); }
  }
});
