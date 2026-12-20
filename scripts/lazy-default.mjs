// Lazy by default (docs/game-source.md › Where a change goes, and › Lazy sections): a script part added after 19 December
// 2026 goes into the lazy section "after", which every page fetches as soon as the game runs (as it does the story
// text), so new feature code leaves game.js unless it says why it must not. game.js was then 2,905 KB of its 3,000 KB
// ceiling and grew by about 30 KB a day.
//
//   - The parts that were there before are listed in game/eager-parts.txt and stay as they are (each one may still mark
//     sections of its own). The list only ever shrinks: a part taken off it joins the default.
//   - Any other part is in "after", every statement of it outside a section it marks itself (/*@lazy staff*/ …), unless
//     it opts out with /*@eager: <why>*/, a reason on one line: "the first page draws it", "wraps render". A marker
//     without a reason fails the build and test/lazy-default.test.mjs.
//   - Only what nothing at start-up uses leaves the game (scripts/lazy-split.mjs keeps the rest, with what it needs), so
//     the default is safe to get wrong: a part that registers a page, wraps a hook or adds to a list keeps those in the
//     game, and moves its own functions, listeners and constants. A page function marked /*@lazy-view*/ moves too, with a
//     stand-in that shows "Loading…" until the file is in.
//   - Styles are not affected: a part's stylesheet stays in app.css, since the first page may need it.
//
// The build reads the game through this (node scripts/lazy-default.mjs prints the page with the default marked); every
// other reader reads the parts as written (game/source.mjs).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { PARTS_DIR, partFiles } from '../game/source.mjs';

export const SECTION = 'after';
export const EAGER_LIST = fileURLToPath(new URL('../game/eager-parts.txt', import.meta.url));
const EAGER = /\/\*\s*@eager\b([^*]*)\*\//g;
const MARK = /\/\*@lazy(?: ([a-z][a-z0-9]*(?:-[a-z0-9]+)*))?(-end)?\*\//g;

/* the parts that were there before the default: game/eager-parts.txt, one name a line (# starts a comment) */
export function eagerParts(file = EAGER_LIST) {
  return readFileSync(file, 'utf8').split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
}

/* a part's own opt-out: its reason, or null; a marker without one throws */
export function eagerReason(name, text) {
  let why = null;
  for (const m of text.matchAll(EAGER)) {
    const r = /^:\s*(\S[^\n]*?)\s*$/.exec(m[1]);
    if (!r) throw new Error(`game/parts/js/${name}: /*@eager…*/ needs a reason on one line after a colon, as /*@eager: the first page draws it*/`);
    why = r[1];
  }
  return why;
}

/* the text of a part in the default section: each stretch of statements outside the sections it marks itself is put
   between /*@lazy after*\/ and /*@lazy-end*\/ (a part holds whole statements, so its start, its end and its own
   markers are between statements) */
export function markDefault(text, section = SECTION) {
  const out = [];
  let at = 0, open = false;
  const code = s => /\S/.test(s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''));
  const wrap = s => code(s) ? '/*@lazy ' + section + '*/\n' + s + '\n/*@lazy-end*/' : s;
  for (const m of text.matchAll(MARK)) {
    if (m[2]) { if (open) { out.push(text.slice(at, m.index + m[0].length)); at = m.index + m[0].length; open = false; } continue; }
    if (!m[1]) continue; // /*@lazy-view*/
    out.push(wrap(text.slice(at, m.index))); at = m.index; open = true;
  }
  out.push(open ? text.slice(at) : wrap(text.slice(at)));
  return out.join('');
}

/* every script part: {name, eager: the list's or its own reason, or null when it is in the default section} */
export function partPolicy(root = PARTS_DIR, list = eagerParts()) {
  const before = new Set(list);
  return partFiles(root).filter(f => f.startsWith('js/')).map(f => {
    const name = f.slice(3), text = readFileSync(join(root, f), 'utf8');
    const own = eagerReason(name, text);
    return { name, text, eager: before.has(name) ? 'before the default (game/eager-parts.txt)' : own };
  });
}

/* the page as the build reads it: the parts joined (game/source.mjs) with the default section marked */
export function buildSource(root = PARTS_DIR) {
  const pol = new Map(partPolicy(root).map(p => [p.name, p]));
  return partFiles(root).map(f => {
    const text = readFileSync(join(root, f), 'utf8'), p = f.startsWith('js/') && pol.get(f.slice(3));
    return p && !p.eager ? markDefault(text) : text;
  }).join('');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { process.stdout.write(buildSource()); }
  catch (e) { process.stderr.write(String(e && e.message || e) + '\n'); process.exit(1); }
}
