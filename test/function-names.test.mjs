// One name, one function (14 Dec 2026). The whole game script is one function (game/parts/page/mid.html opens it,
// page/tail.html closes it), so two declarations of one name in it never fail loudly: the later replaces the earlier
// for every caller, the earlier one's included. That hid two bugs: Space › The Belt drew the bug desk's "Open ticket
// conversation" button where its side panel goes (two btPanel; the belt's is beltPanel now), and the passport pages
// drew their punched number with the postage stamp's outline (two ppPerf; the number's is ppNoPerf now).
// test/name-clash-page.mjs checks both in a browser.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { gameSource, partFiles, PARTS_DIR } from '../game/source.mjs';

const page = gameSource();
/* where each part sits in the joined page, to name a declaration's file and line */
const spans = [];
{ let at = 0; for (const f of partFiles()) { const n = readFileSync(join(PARTS_DIR, f), 'utf8').length; spans.push({ f, a: at, b: at + n }); at += n; } }
const mid = spans.find(s => s.f === 'page/mid.html');
const s0 = page.indexOf('<script>', mid.a) + '<script>'.length, script = page.slice(s0, page.lastIndexOf('</script>'));
const where = node => { const o = s0 + node.start, s = spans.find(x => o >= x.a && o < x.b); return `${s.f}:${page.slice(s.a, o).split('\n').length}`; };
const ast = parse(script, { ecmaVersion: 'latest', sourceType: 'script' });
/* the game's own function, the one call in the script */
const gameFn = ast.body.find(s => s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' && s.expression.callee.type === 'FunctionExpression').expression.callee, game = gameFn.body.body;
/* the declaration a call by this name reaches: the last one in the game's function (they are hoisted in order) */
const wins = name => { const d = game.filter(s => s.type === 'FunctionDeclaration' && s.id.name === name); assert.ok(d.length, name + ' is declared'); return d.at(-1); };
const src = node => script.slice(node.start, node.end);
const params = node => node.params.map(p => p.type === 'Identifier' ? p.name : '?');

test('no function of the game script declares a name twice, as a function or a function and a var', () => {
  const twice = [];
  const scope = (body, label) => {
    const seen = new Map();
    for (const st of body) {
      const names = st.type === 'FunctionDeclaration' ? [[st.id.name, 'function', st]]
        : st.type === 'VariableDeclaration' && st.kind === 'var' ? st.declarations.filter(d => d.id.type === 'Identifier').map(d => [d.id.name, 'var', d]) : [];
      for (const [n, kind, node] of names) { if (!seen.has(n)) seen.set(n, []); seen.get(n).push(`${kind} at ${where(node)}`); }
    }
    for (const [n, l] of seen) if (l.length > 1 && l.some(x => x.startsWith('function'))) twice.push(`${n} in ${label}: ${l.join(', ')}`);
  };
  (function walk(node, label) {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Program') scope(node.body, 'the page script');
    else if (/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(node.type) && node.body.type === 'BlockStatement') {
      label = node.id ? node.id.name : node === gameFn ? 'the game' : `the function at ${where(node)}`;
      scope(node.body.body, label);
    }
    for (const k in node) { const v = node[k]; if (Array.isArray(v)) for (const c of v) walk(c, label); else if (v && typeof v.type === 'string') walk(v, label); }
  })(ast, 'the page script');
  assert.deepEqual(twice, [], 'the later declaration replaces the earlier for every caller; give one of them a new name:\n' + twice.join('\n'));
});

test('Space › The Belt: the side panel and its refresh reach the belt\'s own panel, and the bug desk keeps its ticket thread', () => {
  const view = /id="bt-panel"[^>]*>\$\{(\w+)\(now\)\}<\/aside>/.exec(src(wins('btView'))), refresh = /p\.innerHTML=(\w+)\(Date\.now\(\)\)/.exec(src(wins('btRefresh')));
  assert.ok(view && refresh, 'btView draws the panel and btRefresh redraws it');
  assert.equal(view[1], refresh[1]);
  const belt = wins(view[1]);
  assert.deepEqual(params(belt), ['now'], `${view[1]} reaches ${where(belt)}`);
  assert.match(where(belt), /^js\/0310-research-points\.js:/);
  assert.match(src(belt), /The Belt Expedition/);
  assert.match(src(belt), /In transit/);
  const ticket = /\$\{(\w+)\(b,false\)\}/.exec(src(wins('bgView')));
  assert.ok(ticket, 'the bug report view draws its ticket thread');
  assert.deepEqual(params(wins(ticket[1])), ['b', 'staff']);
  assert.match(src(wins(ticket[1])), /Open ticket conversation/);
});

test('the passport pages punch their number in dots, and the postage stamp keeps its perforated edge', () => {
  const ctx = vm.createContext({});
  vm.runInContext(`${src(game.find(s => s.type === 'VariableDeclaration' && s.declarations[0].id.name === 'PP_Q'))}
    ${src(game.find(s => s.type === 'VariableDeclaration' && s.declarations[0].id.name === 'PP_DIG'))}
    this.PP_DIG=PP_DIG;this.F={};`, ctx);
  const run = name => { const d = wins(name); vm.runInContext(`${src(d)}\nthis.F[${JSON.stringify(name)}]=${name};`, ctx); return ctx.F[name]; };
  /* the visa pages and the identity page */
  for (const f of ['ppPageSVG', 'ppBioSVG']) {
    const call = /\$\{(\w+)\(ppNo\(n\),/.exec(src(wins(f)));
    assert.ok(call, f + ' punches the passport number');
    const d = wins(call[1]);
    assert.deepEqual(params(d), ['no', 'x', 'y', 'dark'], `${f} calls ${call[1]}, which reaches ${where(d)}`);
    const svg = run(call[1])('123450427', 12, 150, false), dots = [...'0427'].reduce((s, c) => s + [...ctx.PP_DIG[+c]].filter(x => x === '1').length, 0);
    assert.equal((svg.match(/<circle [^>]*r="\.85"\/>/g) || []).length, dots, 'one dot for each lit place of the last four figures');
    assert.match(svg, /^<g fill="rgba\(70,60,40,\.42\)"/);
    assert.match(svg, /<circle cx="9\.7" cy="150\.0" r="\.85"\/>/, 'the first dot of the 0, at the given place');
  }
  /* 'ps-post': the stamp drawn with half-round bites out of its edge */
  const post = /outline=(\w+)\(5,5,117,61,7,2\.2\)/.exec(src(wins('ppStampBody')));
  assert.ok(post, 'the postage stamp shape has its outline');
  assert.deepEqual(params(wins(post[1])), ['x0', 'y0', 'x1', 'y1', 'g', 'r']);
  const d = run(post[1])(5, 5, 117, 61, 7, 2.2);
  assert.match(d, /^M5,5H[\d.]+A2\.2,2\.2 0 0,0 /);
  assert.match(d, /Z$/);
});
