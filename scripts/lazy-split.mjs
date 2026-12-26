// Lazy sections (docs/game-source.md › Lazy sections): code the game keeps in its parts, between /*@lazy <name>*/ and
// /*@lazy-end*/, that the build moves into a lazy page of its own (assets/lazy-<name>.<hash>.js), so a player who never
// opens those pages never downloads it. The parts stay the source, as written and as their tests read them; the build
// works out what the file needs from the game (the lend, LZ_API.<name>) and what the game still needs from the section.
//
// What moves: the section's declarations (functions, constants, classes), its listeners (addEventListener on the
// document or the window, and setInterval, at the top level) and any other statement that, as it runs, touches only the
// section's own names (f=(g=>…)(f), LIST.push(…) for the section's LIST), unless the rest of the game uses them. A
// declaration that code outside the sections refers to stays in the game, and so does everything it needs, so marking
// too much costs only bytes. The one exception is a function marked /*@lazy-view*/: it draws a page, so the game keeps a stand-in of the
// same name that draws the page from the file once it has arrived, and "Loading…" (lzWait) until then. Any other
// statement in a section (a registration such as VIEWS_EXT.x=… or a wrapper such as render=…) runs where it is, in the
// game: it must, since it does its work as the game starts.
//
// The file gets the game's names it uses as one object (__lz), read when it arrives (as hand-written lazy pages do with
// G); a name the game assigns again later, in a function, is read through it every time instead, so the file never holds
// an old one.
import { parse } from 'acorn';
import { fileURLToPath } from 'node:url';

const P = '__lz'; // the file's one parameter: what the game lends it (G in a hand-written lazy page; here a name the game never uses)
const FN = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const OPEN = /^@lazy ([a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/, END = /^@lazy-end$/, VIEW = /^@lazy-view$/;
const LISTENER = /^(?:(?:document|window)\.)?addEventListener$|^setInterval$/;
// sections the game fetches as soon as it runs, for every player, as it does the story text: "after" holds the parts
// that are lazy by default (scripts/lazy-default.mjs); any other section is fetched when one of its pages is drawn
export const AT_START = new Set(['after']);
// sections whose lists parts all over the game add to (HELP_EXT.push({…}), HELP_SUM.x=…, helpPage=(f=>…)(helpPage)): a
// statement in no other section than "after" that, as the game starts, touches only such a section's names moves with
// it, unmarked. One that touches anything else then stays, and the list with it: the build's report says which.
export const GATHERS = new Set(['help']);
// the browser tests' window into the game (window.EDICTUM_PROBE…): a test reads it as soon as the page is up, so it stays
const PROBE = /\bEDICTUM_PROBE\b/;

class Scope {
  constructor(parent) { this.parent = parent; this.names = new Set(); }
  find(n) { for (let s = this; s; s = s.parent) if (s.names.has(n)) return s; return null; }
}
function bound(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') for (const q of p.properties) bound(q.type === 'RestElement' ? q.argument : q.value, out);
  else if (p.type === 'ArrayPattern') for (const e of p.elements) bound(e, out);
  else if (p.type === 'AssignmentPattern') bound(p.left, out);
  else if (p.type === 'RestElement') bound(p.argument, out);
  return out;
}
/* the names a list of statements declares for its block: let, const, class and (strict mode) function */
function lexical(stmts, scope) {
  for (const s of stmts) {
    if (s.type === 'VariableDeclaration' && s.kind !== 'var') for (const d of s.declarations) bound(d.id).forEach(n => scope.names.add(n));
    else if ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id) scope.names.add(s.id.name);
  }
}
/* var declarations of a function body, not entering nested functions */
function vars(node, scope) {
  if (!node || typeof node.type !== 'string' || FN.has(node.type)) return;
  if (node.type === 'VariableDeclaration' && node.kind === 'var') for (const d of node.declarations) bound(d.id).forEach(n => scope.names.add(n));
  for (const v of Object.values(node)) if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') vars(x, scope); } else if (v && typeof v.type === 'string') vars(v, scope);
}
/* every identifier a statement reads or writes, with the scope it resolves to: {node, name, scope, assign, inFn, shorthand} */
function references(stmt, top) {
  const out = [];
  const ref = (id, scope, depth, assign, shorthand) => out.push({ node: id, name: id.name, scope: scope.find(id.name), assign, inFn: depth > 0, shorthand: !!shorthand });
  function pattern(p, scope, depth, declaring) {
    if (!p) return;
    if (p.type === 'Identifier') { if (!declaring) ref(p, scope, depth, true); return; }
    if (p.type === 'MemberExpression') { walk(p, scope, depth); return; }
    if (p.type === 'ObjectPattern') for (const q of p.properties) {
      if (q.type === 'RestElement') pattern(q.argument, scope, depth, declaring);
      else { if (q.computed) walk(q.key, scope, depth); pattern(q.value, scope, depth, declaring); }
    }
    else if (p.type === 'ArrayPattern') for (const e of p.elements) pattern(e, scope, depth, declaring);
    else if (p.type === 'AssignmentPattern') { pattern(p.left, scope, depth, declaring); walk(p.right, scope, depth); }
    else if (p.type === 'RestElement') pattern(p.argument, scope, depth, declaring);
  }
  function fn(n, scope, depth) {
    let s = scope;
    if (n.type === 'FunctionExpression' && n.id) { s = new Scope(scope); s.names.add(n.id.name); }
    const f = new Scope(s);
    for (const p of n.params) bound(p).forEach(x => f.names.add(x));
    if (n.type !== 'ArrowFunctionExpression') f.names.add('arguments');
    if (n.body.type === 'BlockStatement') { vars(n.body, f); lexical(n.body.body, f); }
    for (const p of n.params) pattern(p, f, depth + 1, true);
    if (n.body.type === 'BlockStatement') for (const x of n.body.body) walk(x, f, depth + 1); else walk(n.body, f, depth + 1);
  }
  function walk(n, scope, depth) {
    if (!n || typeof n.type !== 'string') return;
    switch (n.type) {
      case 'Identifier': ref(n, scope, depth, false); return;
      case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': fn(n, scope, depth); return;
      case 'ClassDeclaration': case 'ClassExpression': {
        let s = scope; if (n.type === 'ClassExpression' && n.id) { s = new Scope(scope); s.names.add(n.id.name); }
        walk(n.superClass, s, depth); for (const m of n.body.body) walk(m, s, depth); return;
      }
      case 'MethodDefinition': case 'PropertyDefinition': if (n.computed) walk(n.key, scope, depth); if (n.value) walk(n.value, scope, depth + (n.type === 'PropertyDefinition' ? 1 : 0)); return;
      case 'StaticBlock': { const s = new Scope(scope); vars(n, s); lexical(n.body, s); for (const x of n.body) walk(x, s, depth + 1); return; }
      case 'BlockStatement': { const s = new Scope(scope); lexical(n.body, s); for (const x of n.body) walk(x, s, depth); return; }
      case 'SwitchStatement': { walk(n.discriminant, scope, depth); const s = new Scope(scope); for (const c of n.cases) lexical(c.consequent, s); for (const c of n.cases) { walk(c.test, s, depth); for (const x of c.consequent) walk(x, s, depth); } return; }
      case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
        const s = new Scope(scope), head = n.type === 'ForStatement' ? n.init : n.left;
        if (head && head.type === 'VariableDeclaration' && head.kind !== 'var') for (const d of head.declarations) bound(d.id).forEach(x => s.names.add(x));
        if (n.type === 'ForStatement') { walk(n.init, s, depth); walk(n.test, s, depth); walk(n.update, s, depth); }
        else { if (head.type === 'VariableDeclaration') walk(head, s, depth); else pattern(head, s, depth, false); walk(n.right, s, depth); }
        walk(n.body, s, depth); return;
      }
      case 'CatchClause': { const s = new Scope(scope); bound(n.param).forEach(x => s.names.add(x)); pattern(n.param, s, depth, true); walk(n.body, s, depth); return; }
      case 'VariableDeclaration': for (const d of n.declarations) { pattern(d.id, scope, depth, true); walk(d.init, scope, depth); } return;
      case 'AssignmentExpression': pattern(n.left, scope, depth, false); walk(n.right, scope, depth); return;
      case 'UpdateExpression': if (n.argument.type === 'Identifier') ref(n.argument, scope, depth, true); else walk(n.argument, scope, depth); return;
      case 'MemberExpression': walk(n.object, scope, depth); if (n.computed) walk(n.property, scope, depth); return;
      case 'Property':
        if (n.computed) walk(n.key, scope, depth);
        if (n.shorthand && n.value.type === 'Identifier') { ref(n.value, scope, depth, false, true); return; }
        walk(n.value, scope, depth); return;
      case 'LabeledStatement': walk(n.body, scope, depth); return;
      case 'BreakStatement': case 'ContinueStatement': return;
      case 'MetaProperty': return;
      case 'ExportNamedDeclaration': case 'ImportDeclaration': throw new Error('lazy sections: no modules in the game');
    }
    for (const [k, v] of Object.entries(n)) {
      if (k === 'type' || k === 'start' || k === 'end') continue;
      if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') walk(x, scope, depth); }
      else if (v && typeof v.type === 'string') walk(v, scope, depth);
    }
  }
  walk(stmt, top, 0);
  return out;
}
/* the names a script uses and declares nowhere in it: the page's own (document, Math…), and any it has not been given */
export function freeNames(src) {
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'script' }), top = new Scope(null);
  vars(ast, top); lexical(ast.body, top);
  return [...new Set(ast.body.flatMap(s => references(s, top)).filter(r => !r.scope).map(r => r.name))].sort();
}
function declared(s) {
  if ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id) return [s.id.name];
  if (s.type === 'VariableDeclaration') return s.declarations.flatMap(d => bound(d.id));
  return [];
}
/* the game's function: the largest function body in the script ((function(){'use strict'; …the parts…})();) */
function gameBody(tree) {
  let best = null;
  for (const s of tree.body) {
    const e = s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' ? s.expression.callee : null;
    if (e && (e.type === 'FunctionExpression' || e.type === 'ArrowFunctionExpression') && e.body.type === 'BlockStatement' && (!best || e.body.body.length > best.body.length)) best = e.body;
  }
  if (!best) throw new Error('lazy sections: the game\'s function was not found');
  return best;
}

export function lazySplit(script) {
  const comments = [];
  const tree = parse(script, { ecmaVersion: 'latest', onComment: (block, text, start, end) => { if (block && /^@lazy/.test(text.trim())) comments.push({ text: text.trim(), start, end }); } });
  const body = gameBody(tree), stmts = body.body;
  const fail = m => { throw new Error('lazy sections: ' + m); };
  if (/\b__lz\b/.test(script)) fail('the name __lz is the lazy files\' own (what the game lends them): the game must not use it');
  const breaks = []; for (let i = script.indexOf('\n'); i >= 0; i = script.indexOf('\n', i + 1)) breaks.push(i);
  const lineOf = pos => { let lo = 0, hi = breaks.length; while (lo < hi) { const m = (lo + hi) >> 1; if (breaks[m] < pos) lo = m + 1; else hi = m; } return lo + 1; };
  // sections: each marker sits between two of the game function's statements
  const at = pos => { let lo = 0, hi = stmts.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (stmts[m].end <= pos) lo = m + 1; else if (stmts[m].start >= pos) hi = m - 1; else return m; } return -1; };
  const section = new Array(stmts.length).fill(null), views = new Set();
  let open = null;
  const markers = comments.filter(c => c.start > body.start && c.end < body.end);
  if (markers.length !== comments.length) fail('a marker outside the game\'s function (line ' + lineOf(comments.find(c => !markers.includes(c)).start) + ')');
  let k = 0;
  for (const c of markers) {
    const inside = at(c.start);
    if (VIEW.test(c.text)) {
      const next = stmts.find(s => s.start >= c.end);
      if (!next || next.type !== 'FunctionDeclaration' || /\S/.test(script.slice(c.end, next.start))) fail('/*@lazy-view*/ must come just before a function declaration (line ' + lineOf(c.start) + ')');
      views.add(next); continue;
    }
    if (inside >= 0) fail('/*' + c.text + '*/ is inside a statement, which starts ' + JSON.stringify(script.slice(stmts[inside].start, stmts[inside].start + 80)) + ': put it between statements');
    let m;
    if ((m = OPEN.exec(c.text))) { if (open) fail('/*@' + c.text + '*/ inside another section (line ' + lineOf(c.start) + ')'); open = { name: m[1], start: c.end, line: lineOf(c.start) }; }
    else if (END.test(c.text)) {
      if (!open) fail('/*@lazy-end*/ without a section (line ' + lineOf(c.start) + ')');
      for (; k < stmts.length && stmts[k].start < c.start; k++) if (stmts[k].start >= open.start) section[k] = open.name;
      open = null;
    } else fail('unknown marker /*' + c.text + '*/ (line ' + lineOf(c.start) + ')');
  }
  if (open) fail('a section opened on line ' + open.line + ' does not end');
  for (const s of views) if (!section[stmts.indexOf(s)]) fail('/*@lazy-view*/ ' + s.id.name + ' is not in a section');
  // the game's own names, and what each statement reads and writes of them
  const top = new Scope(null);
  vars(body, top); lexical(stmts, top);
  const declAt = new Map();
  stmts.forEach((s, i) => { for (const n of declared(s)) if (!declAt.has(n)) declAt.set(n, i); });
  const info = stmts.map(s => {
    const refs = references(s, top).filter(r => r.scope === top);
    return { s, names: declared(s), refs, decl: s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration' || s.type === 'VariableDeclaration' };
  });
  const lateSet = new Set(); // names the game assigns again inside a function, as it runs
  for (const x of info) for (const r of x.refs) if (r.assign && r.inFn) lateSet.add(r.name);
  const listener = s => s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' && LISTENER.test(script.slice(s.expression.callee.start, s.expression.callee.end));
  // what moves: the sections' declarations and listeners, less what the rest of the game needs (a fixed point)
  const moved = new Map(); // index → section name
  const stays = [], why = new Map(), stuck = [];
  // any other statement (x=(f=>…)(x), LIST.push(…), Object.assign(MAP,…)) moves only while all it touches as the game
  // starts is the section's own: what it does inside functions is the file's business
  const initRefs = x => x.refs.filter(r => !r.inFn && declAt.has(r.name));
  const other = x => !x.decl && !listener(x.s) && initRefs(x).length > 0 && !PROBE.test(script.slice(x.s.start, x.s.end));
  info.forEach((x, i) => {
    if (section[i] && !AT_START.has(section[i]) || !other(x)) return;
    const to = new Set(initRefs(x).map(r => section[declAt.get(r.name)]));
    for (const g of GATHERS) if (to.has(g)) { if (to.size === 1) section[i] = g; else stuck.push(i); }
  });
  info.forEach((x, i) => { if (section[i] && (x.decl || listener(x.s) || other(x))) moved.set(i, section[i]); else if (section[i]) stays.push(i); });
  for (let changed = true; changed;) {
    changed = false;
    info.forEach((x, i) => {
      const mine = moved.get(i);
      if (mine && other(x) && initRefs(x).some(r => moved.get(declAt.get(r.name)) !== mine)) { moved.delete(i); why.set(i, 'as the game starts it touches what stays'); changed = true; return; }
      for (const r of x.refs) {
        const d = declAt.get(r.name); if (d === undefined || d === i) continue;
        const theirs = moved.get(d);
        if (mine && r.assign && theirs !== mine) { moved.delete(i); why.set(i, 'it assigns ' + r.name + ', which stays'); changed = true; return; } // it writes what stays: so it stays
        if (theirs && theirs !== mine && !(views.has(stmts[d]) && !r.assign)) { moved.delete(d); why.set(d, (x.names[0] || 'line ' + lineOf(x.s.start)) + ' uses it'); changed = true; }
      }
    });
  }
  // a function only a gathering section uses goes with it too, wherever it is written (a section's body in a part of its own)
  const users = new Map();
  info.forEach((x, i) => { for (const r of x.refs) { const d = declAt.get(r.name); if (d !== undefined && d !== i) { if (!users.has(d)) users.set(d, new Set()); users.get(d).add(i); } } });
  const alone = new Map();
  for (let changed = moved.size > 0; changed;) {
    changed = false;
    for (const [d, by] of users) {
      if (moved.has(d) || stmts[d].type !== 'FunctionDeclaration' || section[d] && !AT_START.has(section[d])) continue;
      const to = new Set([...by].map(i => moved.get(i))), g = [...to][0];
      if (to.size !== 1 || !GATHERS.has(g) || info[d].refs.some(r => r.assign && declAt.has(r.name) && moved.get(declAt.get(r.name)) !== g)) continue;
      moved.set(d, g); alone.set(d, g); changed = true;
    }
  }
  // per section: the file, the lend, the game's stand-ins
  const names = [...new Set(moved.values())].sort(), modules = {}, report = {};
  const edits = [];
  for (const name of names) {
    const idx = [...moved].filter(([, r]) => r === name).map(([i]) => i).sort((a, b) => a - b);
    const own = new Set(idx.flatMap(i => info[i].names));
    const lend = new Set(), late = new Set(), entries = new Set();
    for (const i of idx) for (const r of info[i].refs) {
      if (own.has(r.name)) continue;
      if (!declAt.has(r.name)) fail(r.name + ' (line ' + lineOf(r.node.start) + ') is a var of the game declared inside a block: declare it at the top level');
      (lateSet.has(r.name) ? late : lend).add(r.name);
    }
    info.forEach((x, i) => { if (moved.get(i) === name) return; for (const r of x.refs) if (own.has(r.name)) entries.add(r.name); });
    for (const e of entries) if (!views.has(stmts[declAt.get(e)])) fail('internal: ' + e + ' is used outside its section');
    // the file: the moved statements as written, with the late names read through G
    const parts = [];
    for (const i of idx) {
      const s = stmts[i], rw = info[i].refs.filter(r => late.has(r.name)).sort((a, b) => a.node.start - b.node.start);
      let at = s.start, t = '';
      for (const r of rw) {
        // a call keeps its this: (0,G.x)(…), as x(…) was
        const call = /^\s*\(/.test(script.slice(r.node.end, r.node.end + 20)) && !/\bnew\s*$/.test(script.slice(Math.max(0, r.node.start - 8), r.node.start));
        t += script.slice(at, r.node.start) + (r.shorthand ? r.name + ':' + P + '.' + r.name : call ? '(0,' + P + '.' + r.name + ')' : P + '.' + r.name); at = r.node.end;
      }
      parts.push(t + script.slice(at, s.end));
    }
    const lendList = [...lend].sort(), lateList = [...late].sort(), entryList = [...entries].sort();
    const key = /^[a-z]\w*$/.test(name) ? '.' + name : "['" + name + "']";
    modules[name] = '(window.EdictumLazy||(window.EdictumLazy={}))' + key + '=function(' + P + '){\n\'use strict\';\n' +
      (lendList.length ? 'const {' + lendList.join(',') + '}=' + P + ';\n' : '') + parts.join('\n') +
      '\nreturn {' + entryList.join(',') + '};\n};\n';
    // the game: the moved statements go; each view leaves a stand-in; the lend goes beside LZ_API
    for (const i of idx) {
      const s = stmts[i];
      edits.push({ start: s.start, end: s.end, text: views.has(s) && entries.has(s.id.name)
        ? 'function ' + s.id.name + '(...a){const m=lzMod(' + JSON.stringify(name) + ');return m?m.' + s.id.name + '.apply(this,a):lzWait(' + JSON.stringify(name) + ',\'this page\');}'
        : '' });
    }
    // (just after LZ_API itself: the page is first drawn before the script ends, and may be one of the file's, as #help
    // is; the lend is only read once the file has arrived)
    const api = declAt.has('LZ_API') ? stmts[declAt.get('LZ_API')].end : body.end - 1;
    edits.push({ start: api, end: api, text: '\nLZ_API' + key + '=()=>({' + lendList.concat(lateList.map(n => 'get ' + n + '(){return ' + n + '}')).join(',') + '});\n' });
    if (AT_START.has(name)) edits.push({ start: body.end - 1, end: body.end - 1, text: '\nlzLoad(' + JSON.stringify(name) + ').catch(()=>{});\n' });
    report[name] = { moved: idx.length, chars: idx.reduce((a, i) => a + stmts[i].end - stmts[i].start, 0), lend: lendList.length, late: lateList, views: entryList,
      stayed: stays.filter(i => section[i] === name).map(i => script.slice(stmts[i].start, Math.min(stmts[i].end, stmts[i].start + 70)).replace(/\s+/g, ' ')),
      alone: [...alone].filter(([, g]) => g === name).map(([d]) => info[d].names[0]),
      stuck: GATHERS.has(name) ? stuck.map(i => 'line ' + lineOf(stmts[i].start) + ': ' + script.slice(stmts[i].start, stmts[i].start + 70).replace(/\s+/g, ' ') + ' touches ' + [...new Set(initRefs(info[i]).filter(r => section[declAt.get(r.name)] !== name).map(r => r.name))].join(', ')) : [],
      kept: info.map((x, i) => i).filter(i => section[i] === name && !moved.has(i) && !stays.includes(i)).map(i => (info[i].names.join(',') || script.slice(stmts[i].start, stmts[i].start + 60).replace(/\s+/g, ' ')) + ' (' + why.get(i) + ')') };
  }
  for (const v of views) if (!moved.has(stmts.indexOf(v))) fail('/*@lazy-view*/ ' + v.id.name + ' stays in the game, since ' + why.get(stmts.indexOf(v)) + ': take the marker off or move less');
  const out = [];
  let pos = 0;
  for (const e of edits.sort((a, b) => a.start - b.start || a.end - b.end)) { out.push(script.slice(pos, e.start), e.text); pos = e.end; }
  out.push(script.slice(pos));
  return { code: out.join(''), modules, report };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdin.setEncoding('utf8');
  let source = ''; for await (const chunk of process.stdin) source += chunk;
  try { process.stdout.write(JSON.stringify(lazySplit(source))); }
  catch (e) { process.stderr.write(String(e && e.message || e) + '\n'); process.exit(1); }
}
