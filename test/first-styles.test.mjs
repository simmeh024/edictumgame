// The first page's own styles (scripts/first-styles.mjs; docs/load-speed.md, "The first page carries its own styles"):
// build.py writes the rules of app.css that the front page and the loading screen use into index.html, so both are painted
// before app.css is in. test/startup-e2e.mjs compares the built page with and without app.css in a browser; here is how the
// rules are picked, on a small sheet and on the game's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { gameSource } from '../game/source.mjs';
import { ROOT, page, sheet, cut, selector, matches, firstStyles } from '../scripts/first-styles.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = '<div id="app"><header class="head big"><img src="/x.svg" alt=""><span class="mark">Edictum</span></header>' +
  '<p class="lede" lang="es">Términos &amp; más</p><ul class="list"><li class="a">1</li><li>2</li></ul><a href="/privacy">P</a></div>';
const pick = css => firstStyles(css, HTML).css.replace(/\n/g, '');
const hits = s => { const P = page(HTML), t = selector(s); return P.all.filter(e => matches(e, t, P.all)).map(e => e.tag).join(); };

test('the page is read as a tree, with its text', () => {
  const P = page(HTML);
  assert.deepEqual(P.all.map(e => e.tag), ['html', 'body', 'div', 'header', 'img', 'span', 'p', 'ul', 'li', 'li', 'a']);
  assert.equal(P.all[5].parent, P.all[3], 'an image closes itself');
  assert.match(P.text, /Términos & más/);
  assert.throws(() => page('<div><p></div>'), /closes <div> inside <p>/);
  assert.throws(() => page('<div>'), /leaves <div> open/);
});

test('a selector matches what it matches in a browser, and is kept when in doubt', () => {
  for (const [s, want] of [['.head', 'header'], ['header.big .mark', 'span'], ['.head>.mark', 'span'], ['body>.mark', ''], ['img+span', 'span'], ['span+img', ''],
    ['.a~li', 'li'], ['.a+li', 'li'], ['#app', 'div'], ['#other', ''], ['[lang=es]', 'p'], ['a[href^="/pri"]', 'a'], ['a[href$=".pdf"]', ''], ['.nothing', ''],
    ['*', 'html,body,div,header,img,span,p,ul,li,li,a'], [':root', 'html'], ['.lede::before', 'p'], ['li:first-child', 'li,li'], ['a:hover', 'a'], ['ul:has(.a)', 'ul'], ['ul:has(>.zz)', ''],
    [':is(.lede,.nothing)', 'p'], [':where(.nothing) .a', ''], ['.lede:not(.x)', 'p'], ['dialog::backdrop', ''], ['.list\\:x', ''],
    // what the page's own first script may put on <html>
    [':root[data-theme=dark] .mark', 'span'], [':root[data-theme=sepia] .mark', ''], ['.ed-back .mark', 'span'], ['[data-fest=christmas] .mark', 'span'], ['[data-density] .mark', ''], ['.map-full-open .mark', '']])
    assert.equal(hits(s), want, s);
});

test('rules keep their order and their text; groups, lists and what nothing uses are cut down', () => {
  assert.equal(pick('.mark{color:red}.other{color:blue}.lede,.other{margin:0}'), '.mark{color:red}.lede{margin:0}');
  assert.equal(pick('@media(min-width:600px){.other{color:red}.mark{color:blue}}@media print{.mark{color:black}}@supports(gap:1px){.other{gap:1px}}'), '@media(min-width:600px){.mark{color:blue}}');
  assert.equal(pick('/* .mark{ */.mark{background:url("a;b}c.png");/* no; */font:700 1px/1 var(--f)}'), '.mark{background:url("a;b}c.png");font:700 1px/1 var(--f)}', 'strings, comments and shorthands');
  assert.equal(pick(':root{--used:1px;--through:var(--used);--idle:2px}.mark{margin:var(--through)}:root{--idle:3px}'), ':root{--used:1px;--through:var(--used)}.mark{margin:var(--through)}');
  assert.equal(pick('@keyframes go{to{color:var(--k)}}@keyframes no{to{left:0}}:root{--k:red}.mark{animation:go 1s}@property --k{syntax:"*";inherits:true}@property --z{syntax:"*";inherits:true}'),
    '@keyframes go{to{color:var(--k)}}:root{--k:red}.mark{animation:go 1s}@property --k{syntax:"*";inherits:true}', 'an animation brings the properties it uses');
  assert.equal(pick('@font-face{font-family:"One";src:url(1)}@font-face{font-family:"One";src:url(2);unicode-range:U+0100-02BA}@font-face{font-family:Two;src:url(3)}.mark{font-family:var(--f)}:root{--f:"One",serif}'),
    '@font-face{font-family:"One";src:url(1)}.mark{font-family:var(--f)}:root{--f:"One",serif}', 'the faces of this page’s families and characters');
  assert.throws(() => sheet('.a{color:red'), /ends inside a rule/);
  assert.deepEqual(cut('a,b(c,d),"e,f"', ','), ['a', 'b(c,d)', '"e,f"']);
});

test('<html> is taken with every class and attribute the page’s first script gives it before the first frame', () => {
  const stub = fs.readFileSync(path.join(DIR, 'src', 'stub.js'), 'utf8');
  const classes = new Set([...stub.matchAll(/classList\.(?:add|toggle)\('([^']+)'/g)].map(m => m[1])), attrs = new Set([...stub.matchAll(/(?:root|documentElement)\.setAttribute\('([^']+)'/g)].map(m => m[1]));
  assert.deepEqual([...classes].sort(), [...ROOT.classes].sort(), 'src/stub.js and ROOT.classes in scripts/first-styles.mjs');
  assert.deepEqual([...attrs].sort(), Object.keys(ROOT.attrs).sort(), 'src/stub.js and ROOT.attrs in scripts/first-styles.mjs');
});

test('the game’s own sheet: the front page’s and the loading screen’s rules, and few others', () => {
  const parts = path.join(DIR, 'game', 'parts', 'css'), css = fs.readdirSync(parts).filter(f => f.endsWith('.css')).sort().map(f => fs.readFileSync(path.join(parts, f), 'utf8')).join('\n');
  /* build.py's own page around the game's own words for it (only those lines go in: the whole game takes Python a while) */
  const words = gameSource().match(/^const (?:HOME_(?:FEATS|LEDE|FREE|H1|SUB|LEGAL)|PRETITLES|NAME_IDEAS) ?=[\s\S]*?;$/gm).join("\n");
  const py = spawnSync('python', ['-c', 'import build,re,sys;g=sys.stdin.buffer.read().decode("utf-8");sys.stdout.buffer.write((build.BOOT%dict(build.home_copy(g),desc="A game",early="")).encode("utf-8"))'], { cwd: DIR, input: words, encoding: 'utf8' });
  assert.equal(py.status, 0, py.stderr);
  const r = firstStyles(css, py.stdout);
  for (const s of ['.home-static', '.hm-h1', '.hm-stat-v', '.hm-feats', '.wordmark', '.boot', '.boot-seal', '.boot-load'])
    assert.ok(r.css.includes(s), s + ' has its rules');
  assert.ok(/--paper:/.test(r.css) && /\[data-theme="?dark"?\]/.test(r.css) && /prefers-color-scheme:\s*dark/.test(r.css), 'in both themes');
  assert.ok(r.of > 15000 && r.kept > 100, `${r.kept} of ${r.of}`);
  /* with the page around it this has to come in the connection's first round trip, about 14 KB compressed: the page is
     8.6 KB with 12 KB of rules in it. A rule that matches everything (a bare :not(), an element name) brings many more */
  assert.ok(r.css.length < 20000, `the first page's own styles grew to ${r.css.length} characters: look for a rule that matches it by accident`);
});
