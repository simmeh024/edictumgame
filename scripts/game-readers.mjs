// Points every script, job, tool and test that read game/edictum.html at gameSource() (game/source.mjs), which joins
// the game's parts. Idempotent; run once by the split, and again after merging a branch that added a reader of the old
// file. Lists what it changed, and any mention of game/edictum.html left in code (comments are left alone).
//
//   node scripts/game-readers.mjs [--check]     (--check: change nothing, exit 1 if anything would change)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIRS = ['test', 'tools', 'jobs', 'scripts', 'functions'];
/* these read a page of their own (a test's throwaway repository), not the game's */
const SKIP = new Set(['scripts/game-readers.mjs', 'scripts/game-split.mjs', 'scripts/game-port.mjs', 'test/game-source.test.mjs']);
const Q = `(['"\`])`, U8 = `\\s*,\\s*(['"])utf-?8\\2\\s*`;
export const PATTERNS = [
  new RegExp(`(?:\\b[A-Za-z_$][\\w$]*\\.)?readFileSync\\(\\s*new URL\\(\\s*${Q}(?:\\.\\./)+game/edictum\\.html\\1\\s*,\\s*import\\.meta\\.url\\s*\\)${U8}\\)`, 'g'),
  new RegExp(`(?:\\b[A-Za-z_$][\\w$]*\\.)?readFileSync\\(\\s*(?:path\\.)?join\\(\\s*[A-Za-z_$][\\w$.]*\\s*,\\s*${Q}game\\1\\s*,\\s*(['"])edictum\\.html\\2\\s*\\)\\s*,\\s*(['"])utf-?8\\3\\s*\\)`, 'g'),
  new RegExp(`(?:\\b[A-Za-z_$][\\w$]*\\.)?readFileSync\\(\\s*(?:path\\.)?join\\(\\s*[A-Za-z_$][\\w$.]*\\s*,\\s*${Q}game/edictum\\.html\\1\\s*\\)${U8}\\)`, 'g'),
  new RegExp(`(?:\\b[A-Za-z_$][\\w$]*\\.)?readFileSync\\(\\s*${Q}(?:\\./)?game/edictum\\.html\\1${U8}\\)`, 'g'),
  new RegExp(`\\b(?:read|src)\\(\\s*${Q}(?:\\.\\./)?game/edictum\\.html\\1\\s*\\)`, 'g'),
];
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));

function files(dir) {
  const out = [];
  for (const f of readdirSync(join(ROOT, dir))) {
    if (f === 'node_modules' || f.startsWith('.')) continue;
    const p = join(dir, f), st = statSync(join(ROOT, p));
    if (st.isDirectory()) out.push(...files(p)); else if (/\.(mjs|js|cjs)$/.test(f)) out.push(p.split(sep).join('/'));
  }
  return out;
}

/* the file's text with its readers changed, and the import added (→ text, or null when nothing to change) */
export function rewrite(path, text) {
  let t = text, n = 0;
  for (const re of PATTERNS) t = t.replace(re, () => { n++;return 'gameSource()'; });
  if (!n || /\bimport\s*\{[^}]*\bgameSource\b[^}]*\}\s*from\s*['"][^'"]*game\/source\.mjs['"]/.test(t)) return n ? t : null;
  let rel = relative(dirname(resolve(ROOT, path)), resolve(ROOT, 'game/source.mjs')).split(sep).join('/');if (!rel.startsWith('.')) rel = './' + rel;
  const line = `import { gameSource } from '${rel}';\n`, lines = t.split('\n');
  let at = -1;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^import\s[^;]*from\s*['"][^'"]+['"];?\s*$/.test(l) || /^import\s*['"][^'"]+['"];?\s*$/.test(l) || /^\}\s*from\s*['"][^'"]+['"];?\s*$/.test(l)) at = i;
    else if (/^import\s*\{[^}]*$/.test(l)) { let j = i;while (j < lines.length && !/\}\s*from\s*['"][^'"]+['"];?\s*$/.test(lines[j])) j++;at = j;i = j; }
  }
  if (at < 0) { let i = 0;if (lines[0] && lines[0].startsWith('#!')) i = 1;while (i < lines.length && /^\s*\/\//.test(lines[i])) i++;lines.splice(i, 0, line.trimEnd());return lines.join('\n'); }
  lines.splice(at + 1, 0, line.trimEnd());return lines.join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'), changed = [], left = [];
  for (const dir of DIRS) for (const p of files(dir)) {
    if (SKIP.has(p)) continue;
    const text = readFileSync(join(ROOT, p), 'utf8'), out = rewrite(p, text);
    if (out != null && out !== text) { changed.push(p);if (!check) writeFileSync(join(ROOT, p), out); }
    const c = code(out ?? text);let i = c.indexOf('edictum.html');
    while (i >= 0) { const ln = c.slice(0, i).split('\n').length;left.push(`${p}:${ln}`);i = c.indexOf('edictum.html', i + 1); }
  }
  console.log(`${check ? 'would change' : 'changed'} ${changed.length} file${changed.length === 1 ? '' : 's'}${changed.length && changed.length <= 20 ? ': ' + changed.join(', ') : ''}`);
  if (left.length) console.log('game/edictum.html still named in code (check these by hand):\n  ' + left.join('\n  '));
  if (check && changed.length) process.exit(1);
}
