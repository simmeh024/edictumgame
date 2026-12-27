// The whole game's top-level code, run statement by statement in a stubbed context (no page): for a test that asks something
// of every edict there is.   const G = loadGame(); G.run('ISSUES.length')
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { Parser } from 'acorn';
import { gameSource } from '../game/source.mjs';
const html = gameSource();
export const code = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
/* where each statement of the game begins and ends is all that is asked, so the tree of what is inside one is let go at once:
   whole, it takes well over a gigabyte */
const Light = Parser.extend(P => class extends P {
  deep = 0;
  parseFunctionBody(node, ...a) { this.deep++; super.parseFunctionBody(node, ...a); if (--this.deep) node.body = null; }
  parseStatement(...a) { const st = super.parseStatement(...a); return this.deep === 1 && st.end - st.start > 60 ? { type: st.type, start: st.start, end: st.end } : st; }
});
export function loadGame(skip = () => false) {
  const H = {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'then') return undefined;
      if (k === Symbol.iterator) return function* () {};
      if (k === 'length') return 0;
      if (k === 'toString' || k === 'valueOf') return () => '';
      return stub;
    },
    apply() { return stub; }, construct() { return stub; }, has() { return true; }, set() { return true; },
  };
  const stub = new Proxy(function () {}, H), F = () => stub;
  const store = { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
  const sb = {
    console: { log() {}, warn() {}, error() {}, info() {}, debug() {} },
    document: stub, history: stub, screen: stub, indexedDB: stub, caches: stub,
    navigator: { userAgent: 'node', language: 'en', languages: ['en'] },
    location: { href: 'https://x/', search: '', hash: '', pathname: '/', hostname: 'x', origin: 'https://x' },
    localStorage: store, sessionStorage: store, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    requestAnimationFrame() {}, cancelAnimationFrame() {}, setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    fetch: () => new Promise(() => {}), performance: { now: () => 0, mark() {}, measure() {} },
    addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, scrollTo() {}, queueMicrotask: f => { f(); },
    Event: class { constructor(t, o) { Object.assign(this, { type: t }, o); } }, CustomEvent: class { constructor(t, o) { Object.assign(this, { type: t }, o); } }, getComputedStyle: F, Image: F, HTMLElement: function () {}, Element: function () {},
    IntersectionObserver: F, ResizeObserver: F, MutationObserver: function () { return stub; }, BroadcastChannel: F, Worker: F, Blob: F,
    URL: Object.assign(F, { createObjectURL: () => '' }), crypto: webcrypto, TextEncoder, TextDecoder, Intl, structuredClone,
  };
  sb.window = sb.self = sb.globalThis = sb.top = sb.parent = sb;
  const ctx = vm.createContext(sb), ast = Light.parse(code, { ecmaVersion: 'latest', sourceType: 'script' });
  /* the game is one function called at once: run its body */
  let body = ast.body;
  for (const st of ast.body) {
    const e = st.type === 'ExpressionStatement' && st.expression, c = e && (e.type === 'CallExpression' ? e : e.type === 'UnaryExpression' && e.argument), f = c && c.callee;
    if (f && /Function/.test(f.type) && f.body.body && f.body.body.length > 1000) { body = [...ast.body.filter(x => x !== st && x.type === 'VariableDeclaration'), ...f.body.body]; break; }
  }
  /* the functions first, as a page has them before anything runs, then the statements in their order */
  const failed = [], fns = body.filter(st => st.type === 'FunctionDeclaration');
  vm.runInContext(fns.map(st => code.slice(st.start, st.end)).join('\n'), ctx);
  /* without the world map, which takes most of a minute to draw and says nothing of an edict */
  ctx.bakedMap = F;
  for (const st of body) {
    if (st.type === 'FunctionDeclaration' || skip(st)) continue;
    const s = code.slice(st.start, st.end);
    try { vm.runInContext(s, ctx); }
    catch (e) { failed.push({ why: String(e && e.message).slice(0, 100), code: s }); }
  }
  return { ctx, failed, run: s => vm.runInContext(s, ctx) };
}
