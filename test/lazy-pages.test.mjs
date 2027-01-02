// Lazy pages (game/parts/js/1250-lazy-pages.js, game/lazy/*.js, build.py's lazy_pages; #784, docs/game-source.md): code
// that only some players open is a file of its own, fetched the first time its page is shown. The loader fetches a page's
// file once, draws the page again when it arrives, and offers to try again when it fails; each file registers itself
// under its own name, and the game lends it what it may use. The first one is the tester tools' form (game/lazy/frtools.js).
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { freeNames } from '../scripts/lazy-split.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const LAZY = readdirSync(new URL('game/lazy/', ROOT)).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)).sort();
const flush = () => new Promise(r => setImmediate(r));

/* the loader, cut from the game, with a stand-in page: scripts it adds, its listeners, the game's render and esc */
function loader(urls) {
  const added = [], on = {}, drawn = { n: 0 }, window = {};
  const document = {
    head: { appendChild: s => added.push(s) },
    createElement: tag => { const el = { tag, removed: false, remove() { el.removed = true; } }; return el; },
    addEventListener: (t, f) => { on[t] = f; }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const part = read('game/parts/js/1250-lazy-pages.js');
  assert.equal(part.split('/*LAZY_URLS*/{}').length, 2, 'the loader marks once where the build writes the addresses');
  const body = part.replace('/*LAZY_URLS*/{}', JSON.stringify(urls)) + '\nreturn {LZ,LZ_URL,LZ_API,lzLoad,lzMod,lzWait};';
  const L = new Function('window', 'document', 'render', 'esc', body)(window, document, () => { drawn.n++; }, esc);
  return { ...L, added, on, drawn, window };
}

test('a lazy page is fetched once, when first asked for, and the page is drawn again when it arrives', async () => {
  const L = loader({ atlas: '/assets/lazy-atlas.0123456789.js' });
  L.LZ_API.atlas = () => ({ x: 41 });
  assert.equal(L.lzMod('atlas'), null, 'not there yet');
  assert.equal(L.added.length, 1);
  assert.equal(L.added[0].src, '/assets/lazy-atlas.0123456789.js'); assert.equal(L.added[0].async, true);
  assert.equal(L.lzMod('atlas'), null); assert.equal(L.added.length, 1, 'a page drawn again meanwhile fetches nothing more');
  assert.match(L.lzWait('atlas', 'the atlas'), /role="status"[\s\S]*Loading the atlas…/);
  L.window.EdictumLazy = { atlas: G => ({ view: () => `atlas ${G.x + 1}` }) };
  L.added[0].onload(); await flush();
  assert.equal(L.lzMod('atlas').view(), 'atlas 42', 'the module, made with what the game lends it');
  assert.equal(L.drawn.n, 1, 'and the page was drawn again');
  assert.equal(L.added.length, 1);
  assert.equal(await L.lzLoad('atlas'), L.lzMod('atlas'), 'later asks get the same module');
});

test('a failed download shows the way to try again, and only that fetches it again', async () => {
  const L = loader({ atlas: '/assets/lazy-atlas.0123456789.js' });
  L.LZ_API.atlas = () => ({});
  L.lzMod('atlas'); L.added[0].onerror(); await flush();
  assert.equal(L.added[0].removed, true);
  assert.equal(L.LZ.bad.atlas, 'failed'); assert.equal(L.drawn.n, 1);
  const w = L.lzWait('atlas', 'the atlas');
  assert.match(w, /role="alert"[\s\S]*The atlas could not be loaded\. Check the connection and try again\.[\s\S]*data-act="lz-retry" data-lz="atlas"/);
  assert.equal(L.lzMod('atlas'), null); assert.equal(L.added.length, 1, 'drawing the page again does not fetch again and again');
  L.on.click({ target: { closest: () => ({ dataset: { lz: 'atlas' } }) } });
  assert.equal(L.added.length, 2, 'Try again fetches it again');
  L.window.EdictumLazy = { atlas: () => ({ ok: 1 }) };
  L.added[1].onload(); await flush();
  assert.deepEqual(L.lzMod('atlas'), { ok: 1 }); assert.equal(L.LZ.bad.atlas, undefined);
});

test('a file that registers nothing, a page the game lends nothing to, and a module that throws are refused', async () => {
  const L = loader({ atlas: '/a.js', bad: '/b.js' });
  L.LZ_API.atlas = () => ({}); L.LZ_API.bad = () => ({});
  L.lzMod('atlas'); L.added[0].onload(); await flush();
  assert.equal(L.LZ.bad.atlas, 'missing');
  assert.equal(L.lzMod('ghost'), null); assert.equal(L.added.length, 1, 'no file is fetched for a page the game does not know');
  L.lzMod('bad'); L.window.EdictumLazy = { bad: () => { throw new Error('broken'); } };
  L.added[1].onload(); await flush();
  assert.equal(L.LZ.bad.bad, 'broken'); assert.equal(L.lzMod('bad'), null);
});

test('every lazy file registers itself under its own name, as the build checks, and parses on its own', () => {
  assert.ok(LAZY.length >= 1);
  for (const name of LAZY) {
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const src = read(`game/lazy/${name}.js`);
    const key = /^[a-z]\w*$/.test(name) ? `\\.${name}` : `\\[\\s*'${name}'\\s*\\]`;
    assert.match(src, new RegExp(String.raw`\(\s*window\.EdictumLazy\s*\|\|\s*\(\s*window\.EdictumLazy\s*=\s*\{\s*\}\s*\)\s*\)\s*` + key + String.raw`\s*=`), name);
    assert.doesNotThrow(() => new vm.Script(src, { filename: name }), name);
  }
  const py = read('build.py');
  assert.match(py, /def lazy_pages\(out, minify, sections=None\):/);
  assert.match(py, /hashed\(out, 'lazy-' \+ name, 'js'/);
  assert.match(py, /if script\.count\('\/\*LAZY_URLS\*\/\{\}'\) != 1:/);
});

test('the game lends each lazy file what it uses, and has a file for every page it lends to', () => {
  const src = gameSource();
  const lent = [...src.matchAll(/LZ_API\.([a-z]\w*)=(?!=)|LZ_API\['([a-z0-9-]+)'\]=(?!=)/g)].map(m => m[1] || m[2]).sort();
  assert.deepEqual(lent, LAZY);
  for (const name of LAZY) {
    const used = /const \{([^}]*)\} = G;/.exec(read(`game/lazy/${name}.js`));
    assert.ok(used, `game/lazy/${name}.js names what it takes from G in one line`);
    const lend = new RegExp(String.raw`LZ_API\.${name}=\(\)=>\(\{([^}]*)\}\)`).exec(src);
    assert.ok(lend, `the game lends ${name} an object`);
    const keys = lend[1].split(',').map(s => s.split(':')[0].trim());
    for (const k of used[1].split(',').map(s => s.trim())) assert.ok(keys.includes(k), `${name} uses G.${k}, which the game lends`);
  }
});

/* a lazy file is a script of its own: a name of the game's that it does not take from G is "not defined" on the player's
   page, and only once the line that reads it runs (VIT-50A96: MOD_PILL, at the first reply by a moderator) */
const BROWSER = new Set(['window', 'document', 'localStorage', 'sessionStorage', 'navigator', 'location', 'history', 'CSS', 'Path2D', 'DOMPoint', 'DOMMatrix', 'Image', 'ImageData', 'Worker', 'MutationObserver',
  'ResizeObserver', 'IntersectionObserver', 'FileReader', 'getComputedStyle', 'matchMedia', 'requestAnimationFrame', 'cancelAnimationFrame', 'confirm', 'prompt', 'alert',
  'DOMParser', 'XMLSerializer', 'innerHeight']);
test('a lazy file uses no name that is neither its own, nor lent to it, nor the browser’s', () => {
  assert.deepEqual(freeNames('const { a } = G; function f(b, { c = d } = {}) { return a + b + c + e.x + typeof g; } var h = f;'), ['G', 'd', 'e', 'g'], 'what the check reads as missing');
  for (const name of LAZY) {
    const missing = freeNames(read(`game/lazy/${name}.js`)).filter(n => !BROWSER.has(n) && !(n in globalThis));
    assert.deepEqual(missing, [], `game/lazy/${name}.js: take these from G, lend them in LZ_API.${name} (or, a name of the browser's, add it to BROWSER here)`);
  }
});

/* ── the first lazy page: the tester tools' form ── */
function frtools({ inReach = false } = {}) {
  const on = {}, calls = [], drawn = { n: 0 }, window = { claude: { use: async () => ({ frTool: async b => { calls.push(['user', b]); return { name: 'Ownerland' }; } }) } };
  const document = { addEventListener: (t, f) => { (on[t] || (on[t] = [])).push(f); } };
  const ctx = vm.createContext({ window, document });
  vm.runInContext(read('game/lazy/frtools.js'), ctx);
  const FRT = { open: '', busy: false, msg: '', err: false, ask: '', vals: {}, pick: '' };
  const S = { uid: 'u1', nation: { name: 'Ownerland' }, world: { u1: { name: 'Ownerland' }, u3: { name: 'Zeta' }, u2: { name: 'Testerland' } } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const M = window.EdictumLazy.frtools({ S, FRT, RES: ['food', 'timber', 'iron', 'oil', 'goods'], RS_ERAS: [['Foundations', 1, 4], ['Industrialisation', 5, 8], ['Modernisation', 9, 12]],
    esc, resName: r => r, fmtPop: p => p + ' million', render: () => { drawn.n++; }, frtMay: () => true,
    adminRequest: async d => { calls.push(['admin', d]); return { name: 'Testerland' }; }, inReach: () => inReach });
  const fire = (t, e) => (on[t] || []).forEach(f => f(e));
  const sent = () => JSON.parse(JSON.stringify(calls)); /* made in the file's own realm */
  const press = (act, id) => fire('click', { target: { closest: () => ({ dataset: { act, ...(id ? { id } : {}) } }) } });
  return { M, FRT, on, calls, sent, drawn, fire, press };
}

test('the tester tools page offers every test nation of the Reach, the admin’s own first, and the whole form', () => {
  const { M } = frtools({ inReach: true });
  const html = M.view();
  const opts = [...html.matchAll(/<option value="(u\d)"[^>]*>([^<]*)</g)].map(m => [m[1], m[2]]);
  assert.deepEqual(opts, [['u1', 'Ownerland (yours)'], ['u2', 'Testerland'], ['u3', 'Zeta']]);
  for (const act of ['frt-mat', 'frt-gold', 'frt-era', 'frt-reset-ask']) assert.match(html, new RegExp(`data-act="${act}" data-id="u1"`));
  assert.match(html, /<option value="2" selected>2 · Industrialisation \(tiers 5–8\)<\/option><option value="3">3 · Modernisation/);
});

test('in the portal it shows the tools of the tester whose row was opened, and nothing for another', () => {
  const { M, FRT } = frtools();
  const rows = [{ name: 'Tess', test: { uid: 'u2', name: 'Testerland', pop: 12 } }, { name: 'Nobody' }];
  FRT.open = 'u2';
  const html = M.portal(rows);
  assert.match(html, /<h2 class="h2" id="frt-h">Tester tools: Testerland<\/h2>/);
  assert.match(html, /The test nation of Tess, 12 million people\./);
  assert.match(html, /data-act="frt-gold" data-id="u2"/);
  FRT.open = 'u9';
  assert.equal(M.portal(rows), '');
});

test('its buttons send to the server: from the portal as an admin, in the Reach through the test account', async () => {
  const P = frtools();
  P.fire('input', { target: { id: 'frt-gold', value: '7' } });
  P.fire('input', { target: { id: 'frt-why', value: 'Tier test' } });
  P.press('frt-gold', 'u2'); await flush();
  assert.deepEqual(P.sent(), [['admin', { op: 'frTool', kind: 'gold', n: 7, uid: 'u2', why: 'Tier test' }]]);
  assert.equal(P.FRT.msg, '7 gold bars granted for Testerland. It reaches their game the next time it is open.');
  assert.equal(P.FRT.busy, false);
  P.press('frt-mat', 'u2');
  assert.equal(P.FRT.msg, 'Write an amount of at least one material.'); assert.equal(P.FRT.err, true); assert.equal(P.calls.length, 1);
  P.press('frt-open', 'u2'); assert.equal(P.calls.length, 1, 'opening a row is the game’s, not the form’s');
  const R = frtools({ inReach: true });
  R.fire('change', { target: { id: 'frt-era', value: '3' } });
  R.press('frt-era', 'u1'); await flush();
  assert.deepEqual(R.sent(), [['user', { kind: 'era', e: 3, uid: 'u1' }]]);
  assert.equal(R.FRT.msg, 'Research era 3 (Modernisation) granted for Ownerland. It reaches their game the next time it is open.');
  R.press('frt-reset-ask', 'u1'); assert.equal(R.FRT.ask, 'reset');
  R.press('frt-reset', 'u1'); await flush();
  assert.deepEqual(R.sent()[1], ['user', { kind: 'reset', uid: 'u1' }]);
  assert.equal(R.FRT.ask, '');
  R.press('frt-all', 'u1'); await flush();
  assert.deepEqual(R.sent()[2], ['user', { kind: 'all', uid: 'u1' }]);
});

test('the game no longer carries the form itself: it asks for the lazy page where the form goes', () => {
  const src = gameSource();
  assert.ok(!src.includes('data-act="frt-mat"'), 'the form is in game/lazy/frtools.js');
  assert.ok(!/function frtForm|async function frtSend/.test(src));
  assert.match(src, /const m=lzMod\('frtools'\);if\(m\)return m\.portal\(rows\);/);
  assert.match(src, /const m=lzMod\('frtools'\);if\(m\)return m\.view\(\);/);
  assert.match(src, /lzWait\('frtools','the tester tools'\)/);
  /* what works before the file arrives stays in the game: the grants, the row's button, the banner's, the menu entry */
  for (const s of ['const FRG_APPLY={', 'data-act="frt-open"', 'function frtBarBtn()', "EXT_PAGES.push('frtools')", 'const frtMay=']) assert.ok(src.includes(s), s);
});
