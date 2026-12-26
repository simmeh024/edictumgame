// The players' game without the tests' windows (docs/game-source.md › The players' file and the tests' file).
//
// The browser tests look into the game through window.EDICTUM_PROBE: a hundred and more statements such as
//   if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.late=()=>({…});}catch(e){}
// that do nothing in a player's browser, where that name is never set. The build makes two files of the game's finished
// script: game-test.<hash>.js, the script as it is, which the page takes when EDICTUM_PROBE is a function before the page
// loads (game_loader in build.py), and game.<hash>.js, the players', from this script.
//
// It takes away only what cannot run for a player: an if statement whose test starts with that very check, without an
// else, wherever it stands; then the functions of the game's own that only those statements used (and those only these
// used, and so on). Everything else is, to the letter, the same in both files. A mention of EDICTUM_PROBE in any other
// form stops the build: write a window as above.
import { parse } from 'acorn';
import { fileURLToPath } from 'node:url';

const FN = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const NAME = 'EDICTUM_PROBE';

/* typeof window.EDICTUM_PROBE==='function', alone or as the first of several checks joined by && */
function guard(t) {
  if (t.type === 'LogicalExpression') return t.operator === '&&' && guard(t.left);
  return t.type === 'BinaryExpression' && t.operator === '===' && t.right.type === 'Literal' && t.right.value === 'function'
    && t.left.type === 'UnaryExpression' && t.left.operator === 'typeof' && t.left.argument.type === 'MemberExpression'
    && !t.left.argument.computed && t.left.argument.object.name === 'window' && t.left.argument.property.name === NAME;
}
const kids = (n, f) => {
  for (const k in n) {
    const v = n[k];
    if (!v || typeof v !== 'object') continue;
    if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') f(x, k); }
    else if (typeof v.type === 'string') f(v, k);
  }
};
/* a var inside would be the function's, not the statement's: other code could read it */
function hoists(n) {
  if (FN.has(n.type)) return false;
  if (n.type === 'VariableDeclaration' && n.kind === 'var') return true;
  let is = false; kids(n, x => { is = is || hoists(x); });
  return is;
}

/* → {code, windows: how many statements left, functions: the names that left after them, chars: how much shorter} */
export function withoutWindows(src) {
  const at = p => 'line ' + (src.slice(0, p).split('\n').length) + ': ' + src.slice(p, p + 100).split('\n')[0];
  const tree = parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
  const windows = [], strange = [], refs = new Map(), gone = [];
  (function walk(n, inside) {
    if (n.type === 'IfStatement' && !inside && guard(n.test)) {
      if (n.alternate) throw new Error('a test window with an else, which would run for a player: ' + at(n.start));
      if (hoists(n.consequent)) throw new Error('a test window declares a var, which the rest of the game could read (use const or let): ' + at(n.start));
      windows.push([n.start, n.end]); inside = true;
    }
    if (n.type === 'Identifier') {
      if (n.name === NAME && !inside) strange.push(n.start);
      let l = refs.get(n.name); if (!l) refs.set(n.name, l = []); l.push(n.start);
      return;
    }
    if (n.type === 'Literal' && !inside && n.value === NAME) strange.push(n.start);
    kids(n, (x, k) => {
      /* a property's name is not a use of the function of that name: x.f, {f:1}; {f} is */
      if (x.type === 'Identifier' && x.name !== NAME && !n.computed && ((n.type === 'MemberExpression' && k === 'property')
        || (n.type === 'Property' && k === 'key' && !n.shorthand) || (/^(Method|Property)Definition$/.test(n.type) && k === 'key'))) return;
      walk(x, inside);
    });
  })(tree, false);
  if (strange.length) throw new Error(`${NAME} is mentioned outside a test window, if(typeof window.${NAME}==='function')…: ` + strange.slice(0, 3).map(at).join(' | '));

  /* the game's own functions, at the top of its one big function: f(){…} and const f=()=>…. The build puts that function
     in another, with the texts (scripts/split-content.mjs), so every function called on the spot is looked into. A name
     is counted wherever it stands, whatever it means there, so at worst a function stays that could have gone */
  const inner = l => l.flatMap(s => {
    const f = s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' && s.expression.callee;
    return f && FN.has(f.type) && f.body.type === 'BlockStatement' ? [...f.body.body, ...inner(f.body.body)] : [];
  });
  const own = new Map();
  for (const s of inner(tree.body)) {
    const id = s.type === 'FunctionDeclaration' ? s.id : s.type === 'VariableDeclaration' && s.kind === 'const' && s.declarations.length === 1 && s.declarations[0].id.type === 'Identifier'
      && s.declarations[0].init && FN.has(s.declarations[0].init.type) ? s.declarations[0].id : null;
    if (id) own.set(id.name, own.has(id.name) ? null : { name: id.name, start: s.start, end: s.end });
  }
  /* the uses of those functions in the order they are written, so the ones inside a stretch of code are found at once */
  const uses = [...own].flatMap(([n, f]) => f ? refs.get(n).map(p => [p, n]) : []).sort((x, y) => x[0] - y[0]);
  const usedIn = ([a, b]) => {
    let lo = 0, hi = uses.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (uses[m][0] < a) lo = m + 1; else hi = m; }
    const out = []; for (; lo < uses.length && uses[lo][0] < b; lo++) out.push(uses[lo][1]);
    return out;
  };
  const cut = windows.slice();
  let look = new Set(windows.flatMap(usedIn));
  while (look.size) {
    const next = new Set();
    for (const n of look) {
      const f = own.get(n); if (!f || f.gone) continue;
      if (refs.get(n).some(p => !(p >= f.start && p < f.end) && !cut.some(([a, b]) => p >= a && p < b))) continue;
      f.gone = true; gone.push(n); cut.push([f.start, f.end]);
      for (const m of usedIn([f.start, f.end])) next.add(m);
    }
    look = next;
  }
  let code = '', from = 0;
  for (const [a, b] of cut.sort((x, y) => x[0] - y[0])) { if (a < from) continue; code += src.slice(from, a) + ';'; from = b; }
  code += src.slice(from);
  return { code, windows: windows.length, functions: gone.sort(), chars: src.length - code.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let src = ''; process.stdin.setEncoding('utf8');
  process.stdin.on('data', d => src += d).on('end', () => {
    try { process.stdout.write(JSON.stringify(withoutWindows(src))); } catch (e) { console.error(e && e.message || e); process.exitCode = 1; }
  });
}
