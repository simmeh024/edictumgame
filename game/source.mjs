// The game's source files (game/parts, since Operation Initium Maxima, December 2026). The game is still one page with
// one stylesheet and one script, but it is kept in parts: the page's three pieces (page/head.html, page/mid.html,
// page/tail.html), the stylesheet in css/*.css and the script's body in js/*.js. Joined in this order they are the
// page (what game/edictum.html was):
//
//   page/head.html, css/* (by name), page/mid.html, js/* (by name), page/tail.html
//
// Every reader (build.py, the jobs, the tools, the tests) joins them here (build.py: game_source(), the same rule), so
// nothing ever reads a stale copy. The parts are plain slices: no part is changed by joining, nothing is added
// between them. A part's name is a 4-digit number (its place) and a few words; new code goes into a new file named by
// its date (2026-12-15-ares-armory.js), which sorts after every numbered part, so it runs last, just before the game
// starts (page/tail.html), like code added at the end of the script. The build reads a new script part as lazy by
// default (scripts/lazy-default.mjs: it marks it; this reads the parts as written). docs/game-source.md says more.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const PARTS_DIR = fileURLToPath(new URL('./parts/', import.meta.url));
/* names the rule allows: lowercase letters, digits, dots and dashes, so they sort the same everywhere (and in Python) */
export const PART_NAME = /^[0-9a-z][0-9a-z.-]*$/;

function listed(dir, ext, root) {
  const out = [];
  for (const f of readdirSync(join(root, dir))) {
    if (f.startsWith('.')) continue;                                   /* an editor's swap file */
    if (!f.endsWith(ext) || !PART_NAME.test(f.slice(0, -ext.length))) throw new Error(`game/parts/${dir}/${f}: a part's name is lowercase letters, digits, dots and dashes, ending in ${ext}`);
    out.push(f);
  }
  return out.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).map(f => dir + '/' + f);
}

/* the parts in the order they are joined, as paths under game/parts */
export function partFiles(root = PARTS_DIR) {
  return ['page/head.html', ...listed('css', '.css', root), 'page/mid.html', ...listed('js', '.js', root), 'page/tail.html'];
}

const cache = new Map();
/* the whole page, joined. Read once a process (fresh: read again, for the tools that write parts) */
export function gameSource({ fresh = false, root = PARTS_DIR } = {}) {
  if (!fresh && cache.has(root)) return cache.get(root);
  const text = partFiles(root).map(f => readFileSync(join(root, f), 'utf8')).join('');
  cache.set(root, text);
  return text;
}
