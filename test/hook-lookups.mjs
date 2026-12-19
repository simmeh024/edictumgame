// Hook lookups that read a function's code (18 Dec 2026). The helpers of test/hook-lookups.test.mjs. A part can find an earlier part's hook in a hook list
// (MAP_PANEL_TOP, MAP_LEGEND…) and wrap it, and three did so by searching each hook's code: String(f) tested against a
// pattern. That only works for text that survives the live build. build.py minifies the game, and the whole game script
// is one function (game/parts/page/mid.html opens it, page/tail.html closes it), so esbuild renames every function and
// variable in it; only strings, class names and other literals keep their text. The map room's dock (1080) looked for
// the landing alert with /lndThreatCard/: in the live build the name was gone, the lookup found nothing, and the alert
// showed twice whenever a landing party was on its way, once in the dock and once under This hex. It now finds the hook
// by reference (MAP_PANEL_TOP.indexOf(lndThreatTop)).
//
// checkGame builds the script the way build.py does (split_content, then esbuild with build.py's options) and checks
// every such lookup in the parts: its pattern must not be a name the game declares, and it must still find text in the
// minified script outside the lookup itself.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gameSource, partFiles, PARTS_DIR } from '../game/source.mjs';
import { splitContent } from '../scripts/split-content.mjs';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

/* the options build.py's ESBUILD passes */
export const minify = script => esbuild.transformSync(script, { loader: 'js', minify: true, charset: 'utf8', logLevel: 'error' }).code;

/* the end of a call's arguments: the index of the ")" that closes the "(" at i, skipping strings, templates and regexes
   only as far as these callbacks need (they are short arrow functions) */
function closeOf(s, i) {
  let depth = 0;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (c === '\'' || c === '"' || c === '`') { const q = c; for (k++; k < s.length && s[k] !== q; k++) if (s[k] === '\\') k++; continue; }
    if (c === '/' && /[(,=:!&|?{};>]\s*$/.test(s.slice(Math.max(0, k - 3), k))) { for (k++; k < s.length && s[k] !== '/'; k++) { if (s[k] === '\\') k++; else if (s[k] === '[') { for (k++; k < s.length && s[k] !== ']'; k++) if (s[k] === '\\') k++; } } continue; }
    if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return k;
  }
  return -1;
}

const LIST_CALL = /\b([A-Z][A-Z0-9_]*)\.(findIndex|findLastIndex|find|findLast|filter|some|every)\(\s*\(?([A-Za-z_$][\w$]*)\)?\s*=>/g;
const unquote = (q, body) => JSON.parse('"' + (q === '"' ? body : body.replace(/\\'/g, '\'').replace(/"/g, '\\"')) + '"');

/* every callback over a hook list that reads a function's code: {list, at, kind:'re'|'str', src, flags, value, text}.
   A callback that reads code in a way these patterns don't know comes back as kind 'unknown'. */
export function lookups(script) {
  const out = [];
  for (const m of script.matchAll(LIST_CALL)) {
    const open = m.index + m[0].indexOf('('), close = closeOf(script, open);
    if (close < 0) continue;
    const body = script.slice(open, close + 1), id = m[3].replace(/\$/g, '\\$');
    if (!new RegExp(`String\\(${id}\\)|\\b${id}\\.toString\\(\\)`).test(body)) continue;
    const code = `(?:String\\(${id}\\)|${id}\\.toString\\(\\))`;
    const re = body.match(new RegExp(`\\/((?:\\\\.|\\[(?:\\\\.|[^\\]])*\\]|[^\\/\\n\\\\\\[])+)\\/([a-z]*)\\.test\\(${code}\\)`));
    const str = body.match(new RegExp(`${code}\\.(?:includes|indexOf|startsWith|endsWith)\\((['"])((?:\\\\.|(?!\\1).)*)\\1\\)`));
    const at = m.index;
    if (re) out.push({ list: m[1], at, kind: 're', src: re[1], flags: re[2], text: body });
    else if (str) out.push({ list: m[1], at, kind: 'str', value: unquote(str[1], str[2]), text: body });
    else out.push({ list: m[1], at, kind: 'unknown', text: body });
  }
  return out;
}

/* the names the script declares (functions, and const/let/var at any depth): what minifying renames */
export const declared = script => new Set([...script.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)|\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g)].map(m => m[1] || m[2]));

/* what is wrong with one lookup, given the script's declared names and its minified text; '' when it is fine */
export function problem(L, names, mini) {
  if (L.kind === 'unknown') return 'reads a function\'s code in a way this test cannot check; find the hook by reference instead';
  const bare = L.kind === 're' ? (/^[A-Za-z_$][\w$]*$/.test(L.src) ? L.src : null) : (/^[A-Za-z_$][\w$]*$/.test(L.value) ? L.value : null);
  if (bare && names.has(bare)) return `searches a hook's code for "${bare}", a name the game declares, which the live build renames`;
  let rest = mini, found;
  if (L.kind === 're') {
    rest = rest.split(`/${L.src}/${L.flags}`).join('');
    found = new RegExp(L.src, L.flags.replace(/[gy]/g, '')).test(rest);
  } else {
    for (const lit of [JSON.stringify(L.value), `'${L.value.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`, '`' + L.value + '`']) rest = rest.split(lit).join('');
    found = rest.includes(L.value);
  }
  return found ? '' : `finds nothing in the minified game: its ${L.kind === 're' ? 'pattern /' + L.src + '/' : 'text "' + L.value + '"'} is not in the live build`;
}

/* the game script as build.py minifies it: the inside of the page's one <script>, split_content's code, then esbuild */
function gameScript(root) {
  const page = gameSource({ root, fresh: true });
  const spans = []; { let at = 0; for (const f of partFiles(root)) { const n = readFileSync(join(root, f), 'utf8').length; spans.push({ f, a: at, b: at + n }); at += n; } }
  const mid = spans.find(s => s.f === 'page/mid.html'), s0 = page.indexOf('<script>', mid.a) + '<script>'.length;
  const script = page.slice(s0, page.lastIndexOf('</script>'));
  const where = i => { const o = s0 + i, s = spans.find(x => o >= x.a && o < x.b); return `${s.f}:${page.slice(s.a, o).split('\n').length}`; };
  return { script, where };
}

export function checkGame(root = PARTS_DIR) {
  const { script, where } = gameScript(root);
  const mini = minify(splitContent(script).code), names = declared(script);
  const found = lookups(script);
  return { found, bad: found.map(L => ({ L, why: problem(L, names, mini) })).filter(x => x.why).map(x => `${where(x.L.at)} (${x.L.list}): ${x.why}`) };
}

