// The game's source files (game/parts, game/source.mjs): how they join, the rules for their names, that build.py joins
// them the same way, that the splitter gives the page back byte for byte, and that game-port.mjs brings a branch that
// still changes game/edictum.html onto the parts (docs/game-source.md).
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync, cpSync, symlinkSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { gameSource, partFiles, PARTS_DIR, PART_NAME } from '../game/source.mjs';
import { planSplit } from '../scripts/game-split.mjs';
import { mapLine } from '../scripts/game-port.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const page = gameSource(), files = partFiles();
const sha = t => createHash('sha256').update(t).digest('hex');

test('the parts join to one page: the head, the stylesheet, the middle, the script, the start', () => {
  assert.match(page, /^<title>[^\n]*<\/title>\n<style>\n/);
  assert.equal(files[0], 'page/head.html');assert.equal(files.at(-1), 'page/tail.html');
  assert.ok(files.indexOf('page/mid.html') > files.findLastIndex(f => f.startsWith('css/')), 'the stylesheet comes before the middle');
  assert.ok(files.indexOf('page/mid.html') < files.findIndex(f => f.startsWith('js/')), 'the script after it');
  assert.match(readFileSync(join(PARTS_DIR, 'page/mid.html'), 'utf8'), /^<\/style>\n[\s\S]*<script>\n[\s\S]*\(function\(\)\{\n'use strict';\n$/);
  assert.match(readFileSync(join(PARTS_DIR, 'page/tail.html'), 'utf8'), /^if\(hot&&typeof hot\.ready==='function'\)hot\.ready\(start\);else start\(\(hot&&hot\.data\)\|\|\{\}\);\n\}\)\(\);\n<\/script>\n$/,
    'the start, then the end of the game\'s function: every part, a dated one too, runs before the game starts');
  assert.ok(!existsSync(join(ROOT, 'game', 'edictum.html')) || !execFileSync('git', ['ls-files', 'game/edictum.html'], { cwd: ROOT, encoding: 'utf8' }).trim(), 'game/edictum.html is never the source');
});

test('part names: a 4-digit place and words, or a date for new code, which sorts after every numbered part', () => {
  for (const f of files.filter(f => /^(css|js)\//.test(f))) {
    const name = f.split('/')[1].replace(/\.(css|js)$/, '');
    assert.match(name, PART_NAME, f);
    assert.match(name, /^(\d{4}-[0-9a-z][0-9a-z-]*|20\d\d-[01]\d-[0-3]\d-[0-9a-z][0-9a-z-]*)$/, `${f}: 0420-words or 2026-12-15-words`);
  }
  const js = files.filter(f => f.startsWith('js/')), dated = js.filter(f => /^js\/20\d\d-/.test(f)), numbered = js.filter(f => /^js\/\d{4}-/.test(f) && !/^js\/20\d\d-[01]\d-/.test(f));
  if (dated.length) assert.ok(js.indexOf(dated[0]) > js.indexOf(numbered.at(-1)), 'dated parts come last');
});

test('every script part holds whole statements, and every stylesheet part whole rules', () => {
  for (const f of files.filter(f => f.startsWith('js/'))) {
    const t = readFileSync(join(PARTS_DIR, f), 'utf8');
    assert.doesNotThrow(() => parse(t, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: false }), f + ' parses on its own');
  }
  for (const f of files.filter(f => f.startsWith('css/'))) {
    const t = readFileSync(join(PARTS_DIR, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
    let d = 0;for (const ch of t) { if (ch === '{') d++;else if (ch === '}') { d--;assert.ok(d >= 0, f + ': a } with no {'); } }
    assert.equal(d, 0, f + ': every { closed');
  }
});

test('build.py joins the parts the same way', () => {
  const r = spawnSync('python', ['-c', 'import build,hashlib,sys;sys.stdout.write(hashlib.sha256(build.game_source().encode("utf-8")).hexdigest()+"\\n"+"\\n".join(build.game_parts()))'], { cwd: ROOT, encoding: 'utf8' });
  if (r.error && r.error.code === 'ENOENT') return;       /* no Python here: CI has it */
  assert.equal(r.status, 0, r.stderr);
  const [h, ...names] = r.stdout.trim().split(/\r?\n/);
  assert.deepEqual(names, files);assert.equal(h, sha(page));
});

test('the splitter gives the page back byte for byte, cut only where it may', () => {
  const plan = planSplit(page);
  assert.equal(plan.map(([, t]) => t).join(''), page);
  assert.deepEqual(plan.filter(([f]) => f.startsWith('page/')).map(([f, t]) => [f, sha(t)]), ['page/head.html', 'page/mid.html', 'page/tail.html'].map(f => [f, sha(readFileSync(join(PARTS_DIR, f), 'utf8'))]), 'the page pieces are the same');
});

test('nothing reads game/edictum.html any more (scripts/game-readers.mjs)', () => {
  const r = spawnSync(process.execPath, ['scripts/game-readers.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('a cut moves past the lines a branch changed', () => {
  assert.equal(mapLine(10, []), 10);
  assert.equal(mapLine(10, [[3, 0, 4, 2]]), 12, 'two lines added earlier');
  assert.equal(mapLine(10, [[9, 0, 10, 3]]), 13, 'added just before the part: kept with the part before');
  assert.equal(mapLine(10, [[10, 1, 10, 4]]), 10, 'its first line changed: the change starts the part');
  assert.equal(mapLine(10, [[8, 4, 8, 1]]), 9, 'a change across the cut that shrank: the cut after what is left of it');
  assert.equal(mapLine(10, [[9, 2, 8, 0]]), 9, 'its first line removed');
  assert.equal(mapLine(10, [[20, 1, 20, 3]]), 10, 'later changes do not move it');
});

/* a small page shaped like the game's */
function samplePage(edit = s => s) {
  const css = Array.from({ length: 6 }, (_, i) => `/* ── style ${i} ── */\n.a${i}{color:red}\n.b${i}{margin:0}\n`).join('');
  const js = Array.from({ length: 6 }, (_, i) => `/* ───────── section ${i} ───────── */\nfunction f${i}(){\n  return ${i};\n}\nconst c${i}=f${i}()+1;\n`).join('');
  return edit(`<title>T</title>\n<style>\n${css}</style>\n\n<div id="app"></div>\n\n<script>\n/* hooks */\nconst NORM_HOOKS=[];\n(function(){\n'use strict';\n${js}if(hot&&typeof hot.ready==='function')hot.ready(start);else start((hot&&hot.data)||{});\n})();\n</script>\n`);
}

test('game-port.mjs brings a branch that changed game/edictum.html onto the split main', () => {
  const dir = mkdtempSync(join(tmpdir(), 'game-port-test-'));
  try {
    const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    g('init', '-q', '-b', 'main');g('config', 'user.email', 't@example.invalid');g('config', 'user.name', 'T');g('config', 'core.autocrlf', 'false');
    for (const f of ['game/source.mjs', 'scripts/game-split.mjs', 'scripts/game-port.mjs']) { mkdirSync(join(dir, f, '..'), { recursive: true });cpSync(join(ROOT, f), join(dir, f)); }
    symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'), 'junction');
    writeFileSync(join(dir, '.gitignore'), 'node_modules\n');
    writeFileSync(join(dir, 'game/edictum.html'), samplePage());g('add', '-A');g('commit', '-q', '-m', 'base');
    /* a branch changes section 1 and adds a function at the end */
    g('checkout', '-q', '-b', 'feature');
    writeFileSync(join(dir, 'game/edictum.html'), samplePage(s => s.replace('  return 1;', '  return 100;').replace("if(hot&&typeof hot.ready", 'function added(){return 7;}\nif(hot&&typeof hot.ready')));
    g('commit', '-q', '-am', 'feature');
    /* main splits (small parts) and changes section 4 */
    g('checkout', '-q', 'main');
    const split = spawnSync(process.execPath, ['--input-type=module', '-e', `import {writeParts} from ${JSON.stringify(pathToFileURL(join(dir, 'scripts/game-split.mjs')).href)};import {readFileSync} from 'node:fs';writeParts(readFileSync('game/edictum.html','utf8'),undefined,{css:{min:2,target:4,max:8},js:{min:5,target:10,max:20}});`], { cwd: dir, encoding: 'utf8' });
    assert.equal(split.status, 0, split.stderr);
    const js = readdirSync(join(dir, 'game/parts/js'));assert.ok(js.length >= 3, 'split into several script parts: ' + js);
    const p4 = js.find(f => readFileSync(join(dir, 'game/parts/js', f), 'utf8').includes('  return 4;'));
    writeFileSync(join(dir, 'game/parts/js', p4), readFileSync(join(dir, 'game/parts/js', p4), 'utf8').replace('  return 4;', '  return 400;'));
    g('rm', '-q', 'game/edictum.html');g('add', '-A');g('commit', '-q', '-m', 'split');
    /* the branch merges main: git stops on game/edictum.html; game-port.mjs carries the change into the parts */
    g('checkout', '-q', 'feature');
    const m = spawnSync('git', ['merge', 'main'], { cwd: dir, encoding: 'utf8' });assert.notEqual(m.status, 0, 'the merge stops');
    const port = spawnSync(process.execPath, ['scripts/game-port.mjs'], { cwd: dir, encoding: 'utf8' });
    assert.equal(port.status, 0, port.stdout + port.stderr);
    assert.ok(!existsSync(join(dir, 'game/edictum.html')), 'the old file is gone');
    g('commit', '-q', '--no-edit');
    const want = samplePage(s => s.replace('  return 1;', '  return 100;').replace('  return 4;', '  return 400;').replace("if(hot&&typeof hot.ready", 'function added(){return 7;}\nif(hot&&typeof hot.ready'));
    const joined = spawnSync(process.execPath, ['--input-type=module', '-e', `import {gameSource} from ${JSON.stringify(pathToFileURL(join(dir, 'game/source.mjs')).href)};process.stdout.write(gameSource());`], { cwd: dir, encoding: 'utf8' }).stdout;
    assert.equal(joined, want, 'both changes, in the parts');
    assert.deepEqual(readdirSync(join(dir, 'game/parts/js')), js, 'main\'s file names kept');
    const last = js.filter(f => readFileSync(join(dir, 'game/parts/js', f), 'utf8').includes('function added()'));
    assert.deepEqual(last, [js.at(-1)], 'the function added at the end is in the last part');
    assert.equal(g('status', '--porcelain').trim(), '', 'nothing left over');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
