/* Edictum's service worker.
   1. Push notifications for letters and important development news (functions/letters.js sends them; Settings ›
      Letters turns them on). A letter's notification says who wrote, never what.
   2. Since 12 Dec 2026 (Operation Initium Maxima, idea 17): a cache of the build's files. build.py writes the build
      into CFG below: its id, the files every player loads (core) and every file of the build (all). This file then
      changes with every deploy, so the browser installs this worker anew for each build, and the install downloads
      the build's files into the cache. Scripts cached during an install also get Chrome's compiled code at once.
      An open tab that learns of a new build (src/shim.js, versionCheck) asks for this worker first and reloads once
      it is installed: the new build is downloaded while the player still plays, not after the reload.
      - Only files whose names never change content are served from the cache: /assets/*.<hash>.(js|css|woff2) and
        /vendor/firebase/<version>/*.js. Not the anthems' sound (ranges), pictures, pages, version.json or anything
        of another origin: those go to the network as if there were no worker.
      - The game's page itself (/) always comes from the network. Only when the network fails (offline) does the
        cached copy of the build's page come instead, and the game starts as it does offline. Every page of the site
        comes through navigation preload: the browser asks for it while it starts this worker, so the worker costs a
        page no time (a fetch handler otherwise makes every page wait for the worker to start, on a phone most).
      - The files of this build and of the one before stay (a tab still open on the one before may load one of its
        files later); the rest are deleted when this worker takes over.
      - The kill switch: the repository variable SW_CACHE=off makes the next build's worker one without a cache. It
        deletes the caches when it takes over and has no fetch handler at all. The browser always fetches this file
        from the server to look for a new worker, never from the cache, so a deploy always reaches it.
   docs/initium-maxima/service-worker.md says more. */
const CFG = /*CFG*/{ b: '', cache: false, core: [], all: [] }/*CFG*/;
const ASSETS = 'ed-assets', SHELL = 'ed-shell', META = 'ed-meta', STATE = '/__ed/state';

/* a file whose content its name settles: what the cache may hold */
const FIXED = /^\/assets\/(?:fonts\/)?[\w.-]+\.[0-9a-f]{10}\.(?:js|css|woff2)$|^\/vendor\/firebase\/[0-9][\w.-]*\/[\w.-]+\.js$/;
/* its name across builds: the hash or the SDK's version taken out (game.1a2b3c4d5e.js and game.6f7e8d9c0b.js are
   both game.js), so a new build downloads its fr.js where the player used the last one's */
const logical = p => p.replace(/\.[0-9a-f]{10}(?=\.\w+$)/, '').replace(/^\/vendor\/firebase\/[^/]+\//, '/vendor/firebase/');
const good = r => !!r && r.ok && r.status === 200 && r.type === 'basic' && !r.redirected;
const pathOf = u => new URL(u, self.location.origin).pathname;

/* the build's files into the cache: every player's, and the rest where this browser holds the same file of an
   earlier build. A file already there (the same name: the same content) is kept as it is. A file that fails is
   left out: the page then asks the network for it, as it would without a worker. */
async function precache() {
  const c = await caches.open(ASSETS);
  const held = new Set((await c.keys()).map(r => logical(pathOf(r.url))));
  const want = CFG.all.filter(u => CFG.core.includes(u) || held.has(logical(u)));
  await Promise.all(want.map(async u => {
    try {
      if (await c.match(u)) return;
      const r = await fetch(u, { credentials: 'same-origin' });
      if (good(r)) await c.put(u, r);
    } catch (err) { /* left to the network */ }
  }));
  /* the page of this very build, for starting offline; another build's page (a later deploy already out) is not kept */
  try {
    const r = await fetch('/', { cache: 'no-cache', credentials: 'same-origin' });
    if (good(r) && (await r.clone().text()).includes('<meta name="edictum-build" content="' + CFG.b + '">')) await (await caches.open(SHELL)).put('/', r);
  } catch (err) { /* no offline page this time */ }
}

/* this build's files and the last build's stay; the rest go */
async function tidy() {
  const meta = await caches.open(META), was = await meta.match(STATE).then(r => r ? r.json() : null).catch(() => null);
  const prev = was && was.b !== CFG.b ? { b: was.b, all: Array.isArray(was.all) ? was.all : [] } : was && was.prev ? was.prev : { b: '', all: [] };
  const keep = new Set(CFG.all.concat(prev.all));
  const c = await caches.open(ASSETS);
  for (const r of await c.keys()) if (!keep.has(pathOf(r.url))) await c.delete(r);
  await meta.put(STATE, new Response(JSON.stringify({ b: CFG.b, all: CFG.all, prev }), { headers: { 'content-type': 'application/json' } }));
}
async function wipe() {
  for (const k of await caches.keys()) if (/^ed-/.test(k)) await caches.delete(k);
}
/* navigation preload on with the cache, off without it (a worker without a fetch handler never sees a page) */
async function preload(on) {
  const np = self.registration && self.registration.navigationPreload;
  if (np) await (on ? np.enable() : np.disable());
}

self.addEventListener('install', e => {
  self.skipWaiting();
  if (CFG.cache) e.waitUntil(precache().catch(() => {}));
});
/* the page asks again while this worker still waits (src/shim.js, swPrep, says why) */
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(Promise.all([(CFG.cache ? tidy() : wipe()).catch(() => {}), preload(CFG.cache).catch(() => {})])
  .then(() => self.clients.claim())));

/* a file of a build: from the cache, or from the network and kept */
async function asset(q, p) {
  let c = null;
  try { c = await caches.open(ASSETS); const hit = await c.match(p); if (hit) return hit; } catch (err) { c = null; }
  const r = await fetch(q);
  if (c && good(r)) c.put(p, r.clone()).catch(() => {});
  return r;
}
/* a page of the site: the network's (the browser's preload, or asked now); for the game's page, the kept one when there
   is no network. Without one, the browser's own offline error, as without a worker */
async function page(e, game) {
  try {
    const pre = await e.preloadResponse;
    if (pre) return pre;
    return await fetch(e.request);
  } catch (err) {
    const s = game ? await caches.open(SHELL).then(c => c.match('/')).catch(() => null) : null;
    if (s) return s;
    throw err;
  }
}
if (CFG.cache) self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET') return;
  const u = new URL(q.url);
  if (u.origin !== self.location.origin) return;
  if (q.mode === 'navigate') { e.respondWith(page(e, u.pathname === '/')); return; }
  if (u.search || q.headers.has('range') || !FIXED.test(u.pathname)) return;
  e.respondWith(asset(q, u.pathname));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  const title = typeof d.title === 'string' && d.title ? d.title.slice(0, 120) : 'A letter has arrived';
  const body = typeof d.body === 'string' ? d.body.slice(0, 200) : '';
  const url = typeof d.url === 'string' && d.url.charAt(0) === '/' ? d.url : '/#messages';
  e.waitUntil(self.registration.showNotification(title, { body, tag: typeof d.tag === 'string' ? d.tag.slice(0, 160) : 'letter', renotify: true, icon: '/apple-touch-icon.png', badge: '/favicon.svg', data: { url } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/#messages';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (new URL(c.url).origin === self.location.origin && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
