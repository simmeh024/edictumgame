// Lazy by default (scripts/lazy-default.mjs; docs/game-source.md › Where a change goes): a script part added after 19
// December 2026 is in the lazy section "after", fetched as soon as the game runs, unless it opts out with
// /*@eager: <why>*/. These tests fail when a new part is neither in the section nor opted out with a reason, when the
// list of the parts from before grows, and when the build would read the parts otherwise.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { parse } from 'acorn';
import { PARTS_DIR, gameSource } from '../game/source.mjs';
import { eagerParts, eagerReason, markDefault, partPolicy, buildSource, SECTION } from '../scripts/lazy-default.mjs';
import { lazySplit, AT_START } from '../scripts/lazy-split.mjs';

/* the statements of a part that no section holds: [] when every one is between /*@lazy x*\/ and /*@lazy-end*\/ */
function outside(text) {
  const marks = [];
  const tree = parse(text, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, onComment: (b, t, start) => { if (b && /^@lazy(?: |-end$)/.test(t)) marks.push({ open: !/-end$/.test(t), start }); } });
  return tree.body.filter(s => { let open = false; for (const m of marks) { if (m.start > s.start) break; open = m.open; } return !open; })
    .map(s => text.slice(s.start, s.start + 60));
}

// how many parts were there when the default began: the list may lose names, never gain one
const BEFORE = 199;

test('every script part loads with the game only if it was there before or says why; the others are in "after"', () => {
  const pol = partPolicy();
  for (const p of pol) {
    if (p.eager) continue;
    assert.deepEqual(outside(markDefault(p.text)), [], `${p.name}: every statement in a section`);
  }
  const own = pol.filter(p => p.eager && !p.eager.startsWith('before the default'));
  for (const p of own) assert.ok(p.eager.length >= 8, `${p.name}: /*@eager: …*/ says why in a few words`);
});

test('the list of parts from before the default only shrinks, and names parts that are there', () => {
  const list = eagerParts(), files = new Set(readdirSync(PARTS_DIR + 'js'));
  assert.ok(list.length <= BEFORE, `game/eager-parts.txt has ${list.length} names, more than the ${BEFORE} it began with: a new part is lazy by default, or opts out with /*@eager: <why>*/`);
  assert.equal(new Set(list).size, list.length, 'no name twice');
  for (const n of list) assert.ok(files.has(n), `${n} is listed but gone: take it off game/eager-parts.txt (and lower BEFORE)`);
  assert.deepEqual(list, [...list].sort(), 'in name order');
});

test('an opt-out needs a reason on one line', () => {
  assert.equal(eagerReason('x.js', '/*@eager: the first page draws it*/\nfunction a(){}'), 'the first page draws it');
  assert.equal(eagerReason('x.js', 'function a(){}'), null);
  assert.throws(() => eagerReason('x.js', '/*@eager*/\nfunction a(){}'), /needs a reason/);
  assert.throws(() => eagerReason('x.js', '/*@eager:   */\nfunction a(){}'), /needs a reason/);
  assert.throws(() => eagerReason('x.js', '/* @eager */'), /needs a reason/);
});

test('the default wraps a part\'s own statements, around the sections it marks itself', () => {
  assert.equal(markDefault('// a comment\nfunction a(){}\n'), '/*@lazy after*/\n// a comment\nfunction a(){}\n\n/*@lazy-end*/');
  assert.equal(markDefault('/* only a comment */\n'), '/* only a comment */\n', 'nothing to wrap');
  const mixed = 'const A=1;\n/*@lazy staff*/\nfunction s(){}\n/*@lazy-end*/\n/*@lazy-view*/\nfunction v(){}\n';
  const m = markDefault(mixed);
  assert.equal(m, '/*@lazy after*/\nconst A=1;\n\n/*@lazy-end*//*@lazy staff*/\nfunction s(){}\n/*@lazy-end*/' +
    '/*@lazy after*/\n\n/*@lazy-view*/\nfunction v(){}\n\n/*@lazy-end*/');
  assert.deepEqual(outside(m), []);
  assert.deepEqual(outside(mixed).length, 2, 'as written, two statements are outside');
});

test('the build reads the parts as written, with the default marked; the game fetches "after" as soon as it runs', () => {
  const page = buildSource();
  const strip = s => s.replace(/\/\*@lazy after\*\/\n|\n\/\*@lazy-end\*\//g, '');
  assert.equal(strip(page), strip(gameSource()), 'only markers are added');
  assert.ok(AT_START.has(SECTION));
  const r = lazySplit(page.match(/<script>([\s\S]*)<\/script>\s*$/)[1]);
  if (r.modules[SECTION]) {
    assert.match(r.code, /\nconst LZ_API=[^\n]*\nLZ_API\.after=\(\)=>\(\{[^\n]*\}\);\n/);
    assert.match(r.code, /\nlzLoad\("after"\)\.catch\(\(\)=>\{\}\);\n/);
  }
  else assert.doesNotMatch(r.code, /lzLoad\("after"\)/);
  assert.doesNotMatch(r.code, /lzLoad\("staff"\)/, 'the staff pages still load when a staff tab asks');
});
