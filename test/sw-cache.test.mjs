// The service worker's cache (src/push-sw.js; Operation Initium Maxima idea 17), run against a fake cache and network:
// what an install downloads, what a build keeps of the one before, what the fetch handler serves and what it leaves to
// the network, the offline page, and the kill switch (SW_CACHE=off). Then the page's side (src/shim.js): when it
// registers the worker, and how it waits for a new build's worker before its reload.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const SRC = readFileSync(new URL('../src/push-sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://edictum.test';
const tick = () => new Promise(r => setTimeout(r, 0));

/* a response as the browser gives one: the cache hands back the very object it holds */
const res = (body, o = {}) => ({ body, ok: (o.status || 200) < 300, status: o.status || 200, type: o.type || 'basic', redirected: !!o.redirected,
  clone() { return res(body, o); }, text: async () => body, json: async () => JSON.parse(body) });

function world(files = {}) {
  const store = new Map(), fetched = [];
  let offline = false;
  const pathOf = k => typeof k === 'string' ? new URL(k, ORIGIN).pathname : new URL(k.url).pathname;
  const cacheOf = name => {
    if (!store.has(name)) store.set(name, new Map());
    const m = store.get(name);
    return {
      match: async k => m.get(pathOf(k)),
      put: async (k, r) => { m.set(pathOf(k), r); },
      keys: async () => [...m.keys()].map(p => ({ url: ORIGIN + p })),
      delete: async k => m.delete(pathOf(k))
    };
  };
  const caches = { open: async n => cacheOf(n), keys: async () => [...store.keys()], delete: async n => store.delete(n) };
  const fetch = async (q, o) => {
    const p = pathOf(q);
    fetched.push(p);
    if (offline) throw new TypeError('Failed to fetch');
    return p in files ? res(files[p]) : res('missing', { status: 404 });
  };
  return { store, fetched, caches, fetch, files, setOffline: v => { offline = v; }, held: n => [...(store.get(n) || new Map()).keys()].sort() };
}

/* the worker of one build, as build.py writes it, in that world */
function worker(W, cfg) {
  const on = {};
  const self = { location: { origin: ORIGIN }, skipWaiting() { self.skipped = true; }, clients: { claim: async () => { self.claimed = true; } },
    registration: { showNotification: async () => {}, navigationPreload: { enable: async () => { self.preload = true; }, disable: async () => { self.preload = false; } } },
    addEventListener: (t, f) => { on[t] = f; } };
  const code = SRC.replace(/\/\*CFG\*\/.*?\/\*CFG\*\//, '/*CFG*/' + JSON.stringify(cfg) + '/*CFG*/');
  assert.notEqual(code, SRC, 'the CFG is marked for build.py');
  vm.runInNewContext(code, { self, caches: W.caches, fetch: W.fetch, URL, Response, console });
  const run = async (type, extra = {}) => { const waits = []; const e = { waitUntil: p => waits.push(p), ...extra }; on[type](e); await Promise.all(waits); return e; };
  /* a request through the fetch handler: what it answered with, or null when it left the request to the network */
  /* preload: what the browser's navigation preload brought (a response, or an error), as e.preloadResponse */
  const ask = async (url, { method = 'GET', mode = 'no-cors', range = false, preload } = {}) => {
    let answer = null;
    const u = new URL(url, ORIGIN);
    const e = { request: { url: u.href, method, mode, headers: { has: h => h === 'range' && range } }, respondWith: p => { answer = p; },
      preloadResponse: preload instanceof Error ? Promise.reject(preload) : Promise.resolve(preload) };
    e.preloadResponse.catch(() => {});
    on.fetch(e);
    return answer ? await answer : null;
  };
  return { on, self, install: () => run('install'), activate: () => run('activate'), ask };
}

const page = b => '<!doctype html><meta name="edictum-build" content="' + b + '"><title>Edictum</title>';
const B1 = { b: 'aaaaaaaaaaaa', cache: true,
  core: ['/vendor/firebase/12.19.0/firebase-app-compat.js', '/assets/game.1111111111.js', '/assets/app.2222222222.css', '/assets/fonts/plex-400.3333333333.woff2'],
  all: ['/vendor/firebase/12.19.0/firebase-app-compat.js', '/assets/game.1111111111.js', '/assets/app.2222222222.css', '/assets/fonts/plex-400.3333333333.woff2',
    '/assets/fonts/plex-600.4444444444.woff2', '/assets/fr.5555555555.js', '/assets/anthem.6666666666.js'] };
const B2 = { b: 'bbbbbbbbbbbb', cache: true,
  core: ['/vendor/firebase/12.19.0/firebase-app-compat.js', '/assets/game.7777777777.js', '/assets/app.2222222222.css', '/assets/fonts/plex-400.3333333333.woff2'],
  all: ['/vendor/firebase/12.19.0/firebase-app-compat.js', '/assets/game.7777777777.js', '/assets/app.2222222222.css', '/assets/fonts/plex-400.3333333333.woff2',
    '/assets/fonts/plex-600.4444444444.woff2', '/assets/fr.8888888888.js', '/assets/anthem.9999999999.js'] };
const B3 = { ...B2, b: 'cccccccccccc', core: B2.core.map(u => u.replace('7777777777', 'abcabcabca')), all: B2.all.map(u => u.replace('7777777777', 'abcabcabca')) };
const filesOf = (...bs) => Object.fromEntries(bs.flatMap(b => b.all).map(u => [u, 'body of ' + u]));

test('an install downloads what every player loads, and this build\'s page for offline', async () => {
  const W = world({ ...filesOf(B1), '/': page(B1.b) }), S = worker(W, B1);
  await S.install();
  assert.ok(S.self.skipped, 'it takes over at once');
  assert.deepEqual(W.held('ed-assets'), [...B1.core].sort());
  assert.deepEqual(W.held('ed-shell'), ['/']);
  await S.activate();
  assert.ok(S.self.claimed);
});

test('the next build: its new files downloaded, the same ones kept, and the optional ones this browser used', async () => {
  const W = world({ ...filesOf(B1, B2), '/': page(B1.b) });
  const one = worker(W, B1);
  await one.install(); await one.activate();
  await one.ask('/assets/fr.5555555555.js'); /* a French player's */
  W.fetched.length = 0; W.files['/'] = page(B2.b);
  const two = worker(W, B2);
  await two.install();
  assert.deepEqual(W.fetched.sort(), ['/', '/assets/fr.8888888888.js', '/assets/game.7777777777.js'], 'the stylesheet, font and SDK are the same files');
  assert.ok(!W.fetched.includes('/assets/anthem.9999999999.js'), 'the anthem composer: this browser never opened it');
  await two.activate();
  /* the last build's files stay for a tab still open on it; nothing older */
  assert.ok(W.held('ed-assets').includes('/assets/game.1111111111.js'));
  const three = worker(W, B3);
  W.files['/'] = page(B3.b); Object.assign(W.files, filesOf(B3));
  await three.install(); await three.activate();
  const held = W.held('ed-assets');
  assert.ok(!held.includes('/assets/game.1111111111.js') && !held.includes('/assets/fr.5555555555.js'), 'two builds back: gone');
  assert.ok(held.includes('/assets/game.7777777777.js') && held.includes('/assets/game.abcabcabca.js'));
});

test('a file that fails is left out, and a page of another build is not kept', async () => {
  const files = filesOf(B1); delete files['/assets/game.1111111111.js'];
  const W = world({ ...files, '/': page('ffffffffffff') }), S = worker(W, B1);
  await S.install();
  assert.ok(!W.held('ed-assets').includes('/assets/game.1111111111.js'), 'a 404 is not cached');
  assert.deepEqual(W.held('ed-shell'), [], 'a later deploy\'s page');
});

test('the fetch handler: a build\'s files from the cache, the rest to the network untouched', async () => {
  const W = world({ ...filesOf(B1), '/': page(B1.b), '/home/map.webp': 'x', '/version.json': '{}' }), S = worker(W, B1);
  await S.install(); await S.activate();
  W.fetched.length = 0;
  const hit = await S.ask('/assets/game.1111111111.js');
  assert.equal(hit.body, 'body of /assets/game.1111111111.js');
  assert.deepEqual(W.fetched, [], 'from the cache, not the network');
  const miss = await S.ask('/assets/fonts/plex-600.4444444444.woff2', { mode: 'cors' });
  assert.equal(miss.body, 'body of /assets/fonts/plex-600.4444444444.woff2');
  await tick();
  assert.ok(W.held('ed-assets').includes('/assets/fonts/plex-600.4444444444.woff2'), 'kept for the next time');
  for (const [url, o] of [['/version.json'], ['/home/map.webp'], ['/push-sw.js'], ['/assets/anthems/song.abcdefabcd.mp3'], ['/assets/game.1111111111.js?v=1'],
    ['/assets/game.js'], ['https://www.gstatic.com/x.js'], ['https://edictum-b30de.firebaseapp.com/__/auth/handler'], ['/__/firebase/init.json'],
    ['/assets/game.1111111111.js', { method: 'POST' }], ['/assets/game.1111111111.js', { range: true }]])
    assert.equal(await S.ask(url, o), null, 'left to the network: ' + url + ' ' + JSON.stringify(o || {}));
  const nope = worker(world({}), B1);
  assert.equal((await nope.ask('/assets/game.1111111111.js')).status, 404, 'a 404 from the network is passed on');
});

test('the game\'s page: always the network\'s, and the kept one only when there is no network', async () => {
  const W = world({ ...filesOf(B1), '/': page(B1.b), '/privacy': 'privacy' }), S = worker(W, B1);
  await S.install(); await S.activate();
  assert.equal(S.self.preload, true, 'navigation preload on: the browser asks for a page while the worker starts');
  W.fetched.length = 0;
  assert.equal((await S.ask('/', { mode: 'navigate', preload: res('preloaded') })).body, 'preloaded', 'the preload is the page');
  assert.equal((await S.ask('/privacy', { mode: 'navigate', preload: res('preloaded privacy') })).body, 'preloaded privacy', 'every page of the site');
  assert.deepEqual(W.fetched, [], 'asked for once, by the browser');
  assert.equal((await S.ask('/privacy', { mode: 'navigate' })).body, 'privacy', 'no preload (a browser without it): asked for now');
  assert.ok(!W.held('ed-assets').includes('/privacy') && !W.held('ed-shell').includes('/privacy'), 'and never kept');
  W.files['/'] = page('dddddddddddd');
  assert.equal((await S.ask('/', { mode: 'navigate' })).body, page('dddddddddddd'), 'online: the newest page, never the cached one');
  W.setOffline(true);
  assert.equal((await S.ask('/?elk=1', { mode: 'navigate' })).body, page(B1.b), 'offline: this build\'s page');
  assert.equal((await S.ask('/', { mode: 'navigate', preload: new TypeError('Failed to fetch') })).body, page(B1.b), 'also when the preload failed');
  await assert.rejects(S.ask('/privacy', { mode: 'navigate', preload: new TypeError('Failed to fetch') }), 'another page offline: the browser\'s own error');
  assert.equal((await S.ask('/assets/game.1111111111.js')).body, 'body of /assets/game.1111111111.js', 'and its files');
  const bare = worker(world({}), B1);
  bare.self; /* no page kept: the browser's own offline error, as without a worker */
  const W2 = world({}); W2.setOffline(true);
  await assert.rejects(worker(W2, B1).ask('/', { mode: 'navigate' }));
});

test('the kill switch: a worker without a cache deletes the caches and handles no request', async () => {
  const W = world({ ...filesOf(B1), '/': page(B1.b) }), S = worker(W, B1);
  await S.install(); await S.activate();
  (await W.caches.open('someone-else')).put('/x', res('x'));
  const off = worker(W, { b: 'eeeeeeeeeeee', cache: false, core: [], all: [] });
  assert.equal(off.on.fetch, undefined, 'no fetch handler at all');
  W.fetched.length = 0;
  await off.install();
  assert.deepEqual(W.fetched, [], 'it downloads nothing');
  await off.activate();
  assert.deepEqual([...W.store.keys()], ['someone-else'], 'only its own caches go');
  assert.equal(off.self.preload, false, 'navigation preload off');
  assert.ok(off.on.push && off.on.notificationclick, 'notifications for letters as before');
});

test('the unbuilt worker (src/push-sw.js as written) keeps no cache', () => {
  const m = SRC.match(/\/\*CFG\*\/(.*?)\/\*CFG\*\//);
  assert.ok(m);
  assert.match(m[1], /cache: false/);
});

test('the worker and build.py agree on what may be cached', () => {
  const js = new RegExp(SRC.match(/const FIXED = \/(.*)\/;/)[1]);
  const py = readFileSync(new URL('../build.py', import.meta.url), 'utf8').match(/SW_FIXED = re\.compile\(r'(.*)', re\.ASCII\)/)[1];
  assert.equal(js.source.replace(/\\\//g, '/'), py, 'the same rule in both (a JavaScript literal writes / as \\/)');
  for (const [p, ok] of [['/assets/game.2e90c41a39.js', true], ['/assets/app.6fa39825ef.css', true], ['/assets/fonts/bebas-neue-latin-400-normal.a7c90c8924.woff2', true],
    ['/vendor/firebase/12.19.0/firebase-auth-compat.js', true], ['/vendor/firebase/12.19.0/firebase-auth-compat.js.map', false], ['/assets/anthems/song.b850b21115.mp3', false],
    ['/assets/game.js', false], ['/push-sw.js', false], ['/index.html', false], ['/assets/../push-sw.js', false]])
    assert.equal(js.test(p), ok, p);
});

/* ── the page's side (src/shim.js) ── */
const SHIM = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const between = (a, b) => { const i = SHIM.indexOf(a), j = SHIM.indexOf(b, i); assert.ok(i > 0 && j > i, a); return SHIM.slice(i, j); };
function shim({ meta = '1', webdriver = false, asked, sw = true, reg = null } = {}) {
  const registered = [], loads = [], every = [];
  const navigator = { webdriver, ...(sw ? { serviceWorker: { register: async (u, o) => { registered.push([u, o.scope]); return {}; }, getRegistration: async () => reg, controller: null } } : {}) };
  const window = { EDICTUM_SW_CACHE: asked, EDICTUM_SW_AFTER: 0, isSecureContext: true, addEventListener: (t, f) => loads.push(f) };
  const document = { readyState: 'loading', querySelector: () => meta === null ? null : { getAttribute: () => meta } };
  const c = vm.createContext({ window, navigator, document, setTimeout: (f) => f(), setInterval: (f, ms) => { every.push({ f, ms }); return every.length - 1; }, clearInterval: i => { every[i].off = true; }, Math, Number, E: {}, Promise });
  vm.runInContext('function msOr(v, def) { v = Number(v); return v >= 0 ? v : def; }\n' + between('  var SW_AFTER = ', '  /* the game met another nation') + '\nthis.swStart = swStart; this.swPrep = swPrep; this.SWC = SWC;', c);
  return { c, registered, loads, every, load: () => loads.forEach(f => f()) };
}

test('the page registers the worker after its load event, where it may', async () => {
  const s = shim();
  s.c.swStart();
  assert.deepEqual(s.registered, [], 'not during start-up');
  s.load(); await tick();
  assert.deepEqual(s.registered, [['/push-sw.js', '/']]);
  for (const [o, why] of [[{ meta: '0' }, 'SW_CACHE=off'], [{ meta: null }, 'a page build.py did not make'], [{ webdriver: true }, 'a test\'s browser'],
    [{ asked: 0 }, 'turned off'], [{ sw: false }, 'a browser without service workers']]) {
    const t = shim(o); t.c.swStart(); t.load(); await tick();
    assert.deepEqual(t.registered, [], why);
  }
  const forced = shim({ webdriver: true, asked: 1 }); forced.c.swStart(); forced.load(); await tick();
  assert.equal(forced.registered.length, 1, 'the cache\'s own suite turns it on');
});

test('a worker told to skip asks to take over again, with a cache or without', () => {
  for (const cfg of [B2, { b: 'cccccccccccc', cache: false, core: [], all: [] }]) {
    const S = worker(world(), cfg);
    S.on.message({ data: 'letter' }); assert.ok(!S.self.skipped, 'only that word');
    S.on.message({ data: 'skip' }); assert.equal(S.self.skipped, true);
  }
});

test('before reloading for a new build, the page waits for that build\'s worker', async () => {
  const worker = { state: 'installing', on: null, addEventListener(t, f) { this.on = f; } };
  const reg = { installing: null, update: async () => { reg.installing = worker; } };
  const s = shim({ reg });
  const going = s.c.swPrep();
  await tick();
  let done = '';
  going.then(v => { done = v; });
  await tick(); assert.equal(done, '', 'still downloading');
  worker.state = 'activated'; worker.on();
  await tick(); assert.equal(done, 'activated');
  const failed = { state: 'redundant', addEventListener() {} };
  assert.equal(await shim({ reg: { installing: null, update: async function () { this.installing = failed; } } }).c.swPrep(), 'redundant');
  assert.equal(await shim({ reg: { installing: null, update: async () => {} } }).c.swPrep(), 'same', 'the server has no newer worker');
  assert.equal(await shim({ reg: null }).c.swPrep(), 'none');
  /* installed, but the last build's worker is still in charge (Chrome can lose the first skipWaiting): asked again until it is in */
  const asked = [], waits = { state: 'installed', on: null, addEventListener(t, f) { this.on = f; }, postMessage: m => asked.push(m) };
  const w = shim({ reg: { installing: null, waiting: waits, update: async () => {} } }), took = w.c.swPrep();
  await tick(); assert.equal(w.every.length, 1); assert.equal(w.every[0].ms, 1000);
  w.every[0].f(); w.every[0].f(); assert.deepEqual(asked, ['skip', 'skip']);
  waits.state = 'activating'; w.every[0].f(); assert.equal(asked.length, 2, 'not once it takes over');
  waits.state = 'activated'; waits.on(); assert.equal(await took, 'activated'); assert.equal(w.every[0].off, true, 'and no more after');
  /* and versionCheck waits for it, at most SW_PREP, before it says anything or reloads */
  const vc = between('  async function versionCheck(back) {', '  /* the game\'s drafts');
  assert.match(vc, /if \(SWC\.want && V\.prepFor !== V\.next\) \{\s*V\.prepFor = V\.next; V\.busy = true;\s*try \{ SWC\.prep = await within\(swPrep\(\), SW_PREP\); \}/);
  assert.ok(vc.indexOf('swPrep()') < vc.indexOf('versionTell('), 'before the player is told');
});
