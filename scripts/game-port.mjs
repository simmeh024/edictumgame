// Brings a branch that still changes game/edictum.html (from before the game was split into game/parts) onto a main that
// has the parts. Run it in the middle of the merge, after git stops on game/edictum.html (changed here, deleted there):
//
//   git merge origin/main          (stops: CONFLICT (modify/delete): game/edictum.html)
//   node scripts/game-port.mjs     (puts this branch's changes into the parts)
//   git commit                     (or first resolve any <<<<<<< it reports, in the parts it names)
//
// How: a three-way merge of the whole page (git merge-file) of the common ancestor's game/edictum.html, this branch's,
// and main's parts joined; then the result is cut where main's parts are cut, each cut moved past the lines this
// branch added or changed (git diff), so main's file names stay and every change lands in the part it belongs to.
// Lines this branch added just before a part's first line go to the part before it (the end of the earlier section).
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { gameSource, partFiles, PARTS_DIR } from '../game/source.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const git = (args, opt = {}) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30, ...opt });

/* [[old start, old count, new start, new count], …] of `git diff -U0` from a to b (1-based, git's own numbers) */
export function hunks(a, b) {
  const dir = mkdtempSync(join(tmpdir(), 'game-port-'));
  try {
    writeFileSync(join(dir, 'a'), a);writeFileSync(join(dir, 'b'), b);
    const r = spawnSync('git', ['diff', '--no-index', '--no-color', '-U0', '--minimal', 'a', 'b'], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 30 });
    if (r.status !== 0 && r.status !== 1) throw new Error('game-port: git diff failed: ' + r.stderr);
    return [...r.stdout.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)].map(m => [+m[1], m[2] === undefined ? 1 : +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/* where line x (1-based, a part's first line) of the old text is in the new one */
export function mapLine(x, hs) {
  let shift = 0;
  for (const [os, oc, ns, nc] of hs) {
    if (oc === 0) { if (os < x) { shift += nc;continue; } break; }   /* added after old line os (just before x: kept with the part before) */
    if (os + oc - 1 < x) { shift += nc - oc;continue; }              /* wholly before x */
    if (os <= x) return nc ? ns + Math.min(x - os, nc) : ns + 1;     /* x changed (the change split where x was) or removed */
    break;
  }
  return x + shift;
}

/* cut `merged` where `parts` ([[path, text]], joined = theirs) are cut → [[path, text]] */
export function recut(parts, merged) {
  const theirs = parts.map(([, t]) => t).join(''), hs = hunks(theirs, merged);
  const nl = merged.split('\n');if (nl[nl.length - 1] === '') nl.pop();
  const lines = nl.map(l => l + '\n');if (!merged.endsWith('\n') && lines.length) lines[lines.length - 1] = lines[lines.length - 1].slice(0, -1);
  let at = 1;const firsts = parts.map(([, t]) => { const f = at;at += t.split('\n').length - 1;return f; });
  const cuts = firsts.map((f, i) => (i === 0 ? 1 : mapLine(f, hs)));
  for (let i = 1; i < cuts.length; i++) if (cuts[i] < cuts[i - 1]) cuts[i] = cuts[i - 1];
  return parts.map(([p], i) => [p, lines.slice(cuts[i] - 1, (i + 1 < cuts.length ? cuts[i + 1] : lines.length + 1) - 1).join('')]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const head = process.argv.includes('--onto') ? null : (() => { try { return git(['rev-parse', '-q', '--verify', 'MERGE_HEAD']).trim(); } catch (e) { return ''; } })();
  if (!head) { console.error('game-port: run it while a merge of main is stopped on game/edictum.html (git merge origin/main)');process.exit(2); }
  const base = git(['merge-base', 'HEAD', head]).trim();
  const show = (ref, path) => { try { return git(['show', `${ref}:${path}`]); } catch (e) { return null; } };
  const ours = show('HEAD', 'game/edictum.html'), old = show(base, 'game/edictum.html');
  if (ours == null || old == null) { console.error('game-port: this branch (or the common ancestor) has no game/edictum.html: nothing to port');process.exit(2); }
  if (!existsSync(join(PARTS_DIR, 'page', 'head.html'))) { console.error('game-port: game/parts is not here: is this a merge of the split main?');process.exit(2); }
  const files = partFiles(), parts = files.map(f => [f, readFileSync(join(PARTS_DIR, f), 'utf8')]), theirs = parts.map(([, t]) => t).join('');
  const dir = mkdtempSync(join(tmpdir(), 'game-port-'));
  let merged, conflicts;
  try {
    writeFileSync(join(dir, 'ours'), ours);writeFileSync(join(dir, 'base'), old);writeFileSync(join(dir, 'theirs'), theirs);
    const r = spawnSync('git', ['merge-file', '-p', '-L', 'this branch', '-L', 'common ancestor', '-L', 'main', 'ours', 'base', 'theirs'], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 30 });
    if (r.status < 0 || r.status > 127 || r.stdout == null) throw new Error('game-port: git merge-file failed: ' + r.stderr);
    merged = r.stdout;conflicts = r.status;
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const out = recut(parts, merged);
  if (out.map(([, t]) => t).join('') !== merged) throw new Error('game-port: the parts would not join to the merged page');
  const changed = [];
  for (const [f, t] of out) if (t !== readFileSync(join(PARTS_DIR, f), 'utf8')) { writeFileSync(join(PARTS_DIR, f), t);changed.push(f); }
  if (gameSource({ fresh: true }) !== merged) throw new Error('game-port: the written parts do not join to the merged page');
  git(['rm', '-q', '--cached', '--ignore-unmatch', 'game/edictum.html']);
  rmSync(join(ROOT, 'game', 'edictum.html'), { force: true });
  git(['add', '--', ...changed.map(f => 'game/parts/' + f)].concat(changed.length ? [] : ['game/parts']));
  const marked = out.filter(([, t]) => /^<<<<<<< this branch$/m.test(t)).map(([f]) => f);
  console.log(`game-port: this branch's changes to game/edictum.html are now in ${changed.length} part${changed.length === 1 ? '' : 's'}${changed.length ? ': ' + changed.join(', ') : ''}.`);
  if (conflicts || marked.length) { console.log(`game-port: ${conflicts} conflict${conflicts === 1 ? '' : 's'} to resolve by hand (<<<<<<< this branch … >>>>>>> main) in: ${marked.join(', ')}. Then git add them and commit.`);process.exit(1); }
  console.log('game-port: no conflicts. Check git status, then git commit.');
}
