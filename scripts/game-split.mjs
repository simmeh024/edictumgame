// Splits the game's one page (what game/edictum.html was) into its source files under game/parts (game/source.mjs says
// how they join). Re-runnable and deterministic: the same page always gives the same parts, and joining them gives the
// page back byte for byte (checked before anything is written).
//
//   node scripts/game-split.mjs --from <page.html>        split a page into game/parts (replacing what is there)
//   node scripts/game-split.mjs --ref <git ref>            the same, with game/edictum.html as it is at that commit
//
// Where it cuts: the stylesheet only between rules, at the top level, preferably where a comment starts; the script
// only between two of the game's top-level statements (acorn), never inside one, preferably at a section's heading
// comment ("/* ───────── simulation ───────── */"). A part takes its name from its first heading.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';
import { gameSource, PARTS_DIR } from '../game/source.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SIZES = { css: { min: 500, target: 1400, max: 2400 }, js: { min: 600, target: 1800, max: 3000 } };
const lineStarts = text => { const s = [0]; for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) if (i + 1 < text.length) s.push(i + 1); return s; };
const lineOf = (starts, off) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= off) lo = m; else hi = m - 1; } return lo; };

/* a heading comment's words as a file name: "/* ── the Forbidden Reach (docs/…) ── *​/" → forbidden-reach */
export function slug(line, fallback = 'part') {
  let t = String(line || '').replace(/['’]s\b/g, '').replace(/^\s*\/\*+/, '').replace(/\*+\/\s*$/, '').replace(/\([^)]*\)?/g, ' ');
  t = t.replace(/[─━═—–]+/g, ' ').split(/[.:;]/)[0].toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
  const words = t.replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  while (words.length > 1 && /^(the|a|an)$/.test(words[0])) words.shift();
  const s = words.slice(0, 6).join('-').slice(0, 40).replace(/-+$/, '');
  return s || fallback;
}

/* pick cuts from candidates [{line, rank}] (rank 2: a section's heading, 1: a smaller heading or a comment, 0: other) */
function choose(cands, first, last, { min, target, max }) {
  const cuts = [];let from = first;
  for (const c of cands) {
    if (c.line <= from || c.line >= last) continue;
    const len = c.line - from;
    if ((c.rank >= 2 && len >= min) || (c.rank >= 1 && len >= target) || len >= max) { cuts.push(c.line); from = c.line; }
  }
  return cuts;
}

/* the stylesheet's candidates: line starts at the top level (outside every rule, comment and string) */
function cssCands(text, starts, a, b) {
  const out = [];let depth = 0, i = starts[a];const end = starts[b] ?? text.length;let li = a;
  while (i < end) {
    if (i === starts[li]) { if (depth === 0 && li > a) { const l = text.slice(i, text.indexOf('\n', i)); if (l.trim()) out.push({ line: li, rank: /^\/\*\s*[─━═]{2,}/.test(l) ? 2 : /^\/\*/.test(l) ? 1 : 0 }); } li++; }
    const ch = text[i];
    if (ch === '/' && text[i + 1] === '*') { const j = text.indexOf('*/', i + 2);if (j < 0) break;while (li < starts.length && starts[li] <= j + 1) { li++; }i = j + 2;continue; }
    if (ch === '"' || ch === "'") { let j = i + 1;while (j < end && text[j] !== ch) { if (text[j] === '\\') j++; j++; }while (li < starts.length && starts[li] <= j) li++;i = j + 1;continue; }
    if (ch === '{') depth++; else if (ch === '}') depth = Math.max(0, depth - 1);
    i++;
  }
  return out;
}

/* The page's pieces and the parts, from the page's text. → [[path under game/parts, text], …] */
export function planSplit(page, sizes = SIZES) {
  const starts = lineStarts(page), line = n => page.slice(starts[n], starts[n + 1] ?? page.length);
  const find = (re, from = 0) => { for (let n = from; n < starts.length; n++) if (re.test(line(n))) return n; throw new Error('game-split: the page has no line like ' + re); };
  const style = find(/^<style>\n$/), styleEnd = find(/^<\/style>\n$/, style + 1), script = find(/^<script>\n$/, styleEnd);
  /* the script: one statement before the game's function, and the function's body */
  const s0 = starts[script + 1], s1 = page.lastIndexOf('</script>');
  if (!(s1 > s0) || page.slice(s1) !== '</script>\n') throw new Error('game-split: the page does not end with its script');
  const ast = parse(page.slice(s0, s1), { ecmaVersion: 'latest', sourceType: 'script', ranges: false, allowHashBang: false });
  const iife = ast.body[ast.body.length - 1], fn = iife && iife.expression && iife.expression.callee;
  if (!fn || fn.type !== 'FunctionExpression' || fn.body.type !== 'BlockStatement') throw new Error('game-split: the script no longer ends with the game\'s (function(){…})()');
  const body = fn.body.body.map(st => ({ a: st.start + s0, b: st.end + s0, dir: st.type === 'ExpressionStatement' && typeof st.directive === 'string' }));
  const lead = body.filter(st => st.dir).pop(), boot = body[body.length - 1];
  if (!lead) throw new Error('game-split: the game\'s function lost its \'use strict\'');
  const jsFirst = lineOf(starts, lead.b) + 1, tailLine = lineOf(starts, boot.a);
  if (starts[tailLine] !== boot.a) throw new Error('game-split: the game\'s last statement (the start) does not begin its line');
  if (page.slice(starts[jsFirst - 1], lead.b + 1) !== "'use strict';\n" && !/'use strict';\n$/.test(page.slice(starts[jsFirst - 1], starts[jsFirst]))) throw new Error('game-split: \'use strict\' is not alone on its line');
  /* comments, so no cut lands inside one */
  const comments = [];
  parse(page.slice(s0, s1), { ecmaVersion: 'latest', sourceType: 'script', onComment: (block, text, a, b) => comments.push([a + s0, b + s0]) });
  const inComment = off => { let lo = 0, hi = comments.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (comments[m][1] <= off) lo = m + 1; else if (comments[m][0] > off) hi = m - 1; else return comments[m][0] < off; } return false; };
  /* the script's candidates: the start of every line between two top-level statements (not inside a comment) */
  const jsC = [];
  for (let k = 0; k + 1 < body.length; k++) {
    const A = body[k], B = body[k + 1];if (B.a < starts[jsFirst] || B === boot) continue;
    const la = lineOf(starts, A.b), lb = lineOf(starts, B.a);
    for (let n = la + 1; n <= lb; n++) {
      if (inComment(starts[n])) continue;
      const l = line(n);if (!l.trim()) continue;
      jsC.push({ line: n, rank: /^\/\*\s*─{5,}/.test(l) ? 2 : /^\/\*\s*[─━═]{2,}/.test(l) ? 1 : 0 });
      break;                                   /* the first written line of the gap: its comments go with what follows */
    }
  }
  const pieces = (a, b, cuts) => { const at = [a, ...cuts, b];return at.slice(0, -1).map((x, i) => [x, at[i + 1]]); };
  const text = (a, b) => page.slice(starts[a], b < starts.length ? starts[b] : page.length);
  const named = (dir, ext, ranges) => {
    const used = new Set();
    return ranges.map(([a, b], i) => {
      let name = 'part';
      for (let n = a; n < Math.min(b, a + 400); n++) { const l = line(n);if (/^\/\*\s*[─━═]{2,}/.test(l)) { name = slug(l);break; } }
      if (name === 'part') { const m = text(a, b).match(/^(?:async )?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)/m);if (m) name = slug((m[1] || m[2]).replace(/([a-z])([A-Z])/g, '$1 $2')); }
      if (name === 'part') { const c = text(a, b).match(/^\/\*\s*([^\n]+)/m);if (c) name = slug(c[1]); }
      let f = `${String((i + 1) * 10).padStart(4, '0')}-${name}${ext}`;
      if (used.has(f)) throw new Error('game-split: two parts named ' + f);used.add(f);
      return [`${dir}/${f}`, text(a, b)];
    });
  };
  const css = pieces(style + 1, styleEnd, choose(cssCands(page, starts, style + 1, styleEnd), style + 1, styleEnd, sizes.css));
  const js = pieces(jsFirst, tailLine, choose(jsC, jsFirst, tailLine, sizes.js));
  return [['page/head.html', text(0, style + 1)], ...named('css', '.css', css), ['page/mid.html', text(styleEnd, jsFirst)], ...named('js', '.js', js), ['page/tail.html', text(tailLine, starts.length)]];
}

/* write the parts (replacing every part there), and check they join back to the page */
export function writeParts(page, root = PARTS_DIR, sizes = SIZES) {
  const plan = planSplit(page, sizes), joined = plan.map(([, t]) => t).join('');
  if (joined !== page) throw new Error('game-split: the parts would not join back to the page');
  for (const d of ['page', 'css', 'js']) rmSync(join(root, d), { recursive: true, force: true });
  for (const [f, t] of plan) { mkdirSync(dirname(join(root, f)), { recursive: true });writeFileSync(join(root, f), t); }
  if (gameSource({ fresh: true, root }) !== page) throw new Error('game-split: the written parts do not join back to the page');
  return plan;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = k => { const i = process.argv.indexOf(k);return i > 0 ? process.argv[i + 1] : null; };
  const from = arg('--from'), ref = arg('--ref');
  if (!from === !ref) { console.error('usage: node scripts/game-split.mjs --from <page.html> | --ref <git ref>');process.exit(2); }
  const page = from ? readFileSync(from, 'utf8') : execFileSync('git', ['show', `${ref}:game/edictum.html`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 });
  const plan = writeParts(page);
  const lines = plan.map(([f, t]) => [f, t.split('\n').length - 1]);
  console.log(`game/parts: ${plan.length} files (${plan.filter(([f]) => f.startsWith('css/')).length} css, ${plan.filter(([f]) => f.startsWith('js/')).length} js), joined back byte for byte.`);
  console.log('largest: ' + lines.slice().sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, n]) => `${f} ${n}`).join(', '));
}
