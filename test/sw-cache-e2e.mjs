// The service worker's cache in a real browser (src/push-sw.js, src/shim.js; Operation Initium Maxima idea 17), against
// the emulators' Hosting, which serves public/ from disk. Every other suite runs without the worker (a browser driven by
// a test registers none); this one turns it on (window.EDICTUM_SW_CACHE = 1).
//  1. After start-up the page registers the worker, which downloads the build's files into its cache, and the next
//     load takes them from there.
//  2. Without a network, the game still starts, from the cached page and files.
//  3. A deploy: the suite writes a new build into public/ (game.js under a new name, the page, version.json, the
//     worker), as Hosting would put it live. The open page learns of it, waits until the new worker has downloaded the
//     new game.js, and only then reloads, so the reload takes it from the cache.
//  4. The kill switch (SW_CACHE=off): the next build's worker has no cache. It deletes the caches, the page no longer
//     goes through it, and it registers no worker of its own.
// public/ is put back as it was at the end, whatever happens.
// Run with: npm run test:sw-cache-e2e
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { BASE, check, finish, player, open, ready, found, until, sleep, errors } from './lib.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const sha = (s, enc = 'hex') => crypto.createHash('sha256').update(s).digest(enc);
const read = f => fs.readFileSync(path.join(PUB, f), 'utf8');
const CFG_RE = /\/\*CFG\*\/(.*?)\/\*CFG\*\//;
const cfgOf = sw => JSON.parse(sw.match(CFG_RE)[1]);

/* what the suite changes, to put back */
const KEEP = ['index.html', 'push-sw.js', 'version.json'].map(f => [f, read(f)]);
const made = [];
function restore() {
  for (const [f, body] of KEEP) fs.writeFileSync(path.join(PUB, f), body);
  for (const f of made) try { fs.unlinkSync(path.join(PUB, f)); } catch (e) {}
}
process.on('exit', restore);

/* the page with its loader script changed: that script's hash in the Content-Security-Policy, made again as the browser
   reckons it */
function rehash(html, out) {
  const inline = s => [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1].replace(/\r\n?/g, '\n'));
  const before = inline(html), after = inline(out);
  before.forEach((src, i) => { if (src !== after[i]) out = out.split(`'sha256-${sha(src, 'base64')}'`).join(`'sha256-${sha(after[i], 'base64')}'`); });
  return out;
}
/* a test's page takes the tests' copy of the game (docs/game-source.md, "The players' file and the tests' file"), which
   the worker leaves alone, as no player's page asks for it. Here it stands in for the players' file, under that file's
   address, so the suite sees what the worker does with a player's */
{
  const html = read('index.html'), players = html.match(/\/assets\/game\.[0-9a-f]{10}\.js/)[0], tests = html.match(/\/assets\/game-test\.[0-9a-f]{10}\.js/)[0];
  KEEP.push([players.slice(1), read(players)]);
  fs.writeFileSync(path.join(PUB, players), read(tests));
  fs.writeFileSync(path.join(PUB, 'index.html'), rehash(html, html.split(tests).join(players)));
}

/* a new build as a deploy puts it live: game.js under a new name, and every file that names it or the build */
function deploy(tag, { cache = true } = {}) {
  const html = read('index.html'), sw = read('push-sw.js'), cfg = cfgOf(sw);
  const oldBuild = html.match(/<meta name="edictum-build" content="([0-9a-f]+)">/)[1];
  const oldGame = cfg.core.find(u => /^\/assets\/game\./.test(u)) || html.match(/\/assets\/game\.[0-9a-f]{10}\.js/)[0];
  const body = fs.readFileSync(path.join(PUB, oldGame)) + '\n/* sw-cache-e2e: build ' + tag + ' */\n';
  const game = `/assets/game.${sha(body).slice(0, 10)}.js`, build = sha(oldBuild + ':' + tag).slice(0, 12);
  fs.writeFileSync(path.join(PUB, game), body); made.push(game.slice(1));
  let out = html.split(oldGame).join(game).split(`content="${oldBuild}"`).join(`content="${build}"`);
  if (!cache) out = out.replace('<meta name="edictum-sw" content="1">', '<meta name="edictum-sw" content="0">');
  out = rehash(html, out); // the loader script names game.js
  const next = cache ? { b: build, cache: true, core: cfg.core.map(u => u === oldGame ? game : u), all: cfg.all.map(u => u === oldGame ? game : u).sort() }
    : { b: build, cache: false, core: [], all: [] };
  /* as Hosting releases: the files first, the page and version.json last */
  fs.writeFileSync(path.join(PUB, 'push-sw.js'), sw.replace(CFG_RE, '/*CFG*/' + JSON.stringify(next) + '/*CFG*/'));
  fs.writeFileSync(path.join(PUB, 'index.html'), out);
  fs.writeFileSync(path.join(PUB, 'version.json'), JSON.stringify({ b: build }) + '\n');
  return { build, game, oldGame };
}

const cfg = cfgOf(read('push-sw.js'));
check('the build writes its files into the worker', cfg.cache === true && cfg.b === JSON.parse(read('version.json')).b && cfg.core.some(u => /^\/assets\/game\./.test(u)) &&
  cfg.core.every(u => cfg.all.includes(u) && fs.existsSync(path.join(PUB, u))) && read('index.html').includes('<meta name="edictum-sw" content="1">'), JSON.stringify(cfg.core));

/* The worker registers 15 s after the load event, as on the site. A browser with routes set (lib's player() blocks the
   internet's fonts) has no HTTP cache, so here the worker downloads every file again from Hosting, where a player's
   browser takes them from its HTTP cache; earlier, that download fell into the founding on the emulators. */
const S = await player('S');
await S.ctx.addInitScript(() => { window.EDICTUM_SW_CACHE = 1; window.EDICTUM_SW_AFTER = 15000;
  /* the page asks for a new build every 2 s, and goes at once */
  window.EDICTUM_VERSION_MIN = 0; window.EDICTUM_VERSION_EVERY = 2000; window.EDICTUM_VERSION_SHOW = 0; });
/* every request, with whether the worker made it (its own downloads) and when */
const log = [];
S.ctx.on('request', r => log.push({ url: r.url().replace(BASE, ''), sw: !!r.serviceWorker(), nav: r.isNavigationRequest() && !r.serviceWorker(), t: Date.now() }));
const preloading = p => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration('/'); return !!r && !!r.navigationPreload && (await r.navigationPreload.getState()).enabled; });
const fromWorker = new Map();
S.on('response', r => { const u = r.url().replace(BASE, ''); if (/^\/assets\/game\.|^\/$/.test(u)) fromWorker.set(u, r.fromServiceWorker()); });
/* caches.open would make a cache that is not there: has() first */
const cached = () => S.evaluate(async () => await caches.has('ed-assets') ? (await (await caches.open('ed-assets')).keys()).map(r => new URL(r.url).pathname).sort() : []);
/* where the page and its workers stand, for a failed check */
const where = () => S.evaluate(async () => {
  const r = await navigator.serviceWorker.getRegistration('/'), st = w => w ? w.state + ' ' + w.scriptURL.slice(-8) : '';
  const m = await caches.has('ed-meta') && await (await caches.open('ed-meta')).match('/__ed/state');
  return { sw: window.__edictum.sw && window.__edictum.sw(), active: st(r && r.active), installing: st(r && r.installing), waiting: st(r && r.waiting), state: m ? (await m.json()).b : '',
    build: document.querySelector('meta[name="edictum-build"]').content, passive: window.tabPassive, yielded: !!document.querySelector('.tab-yield'),
    keep: window.__edictum.keepPage && window.__edictum.keepPage(), sync: window.__edictum.syncStatus, dlg: !!document.querySelector('dialog[open], [aria-modal="true"]'),
    active: document.activeElement && document.activeElement.tagName + '#' + document.activeElement.id, edited: [...document.querySelectorAll('textarea, input')].filter(e => !/^(button|submit|reset|image|checkbox|radio|range|color|file|hidden)$/.test(e.type) && e.value !== e.defaultValue).map(e => e.id || e.name).join(','),
    modal: [...document.querySelectorAll('dialog[open], [aria-modal="true"]')].map(d => d.className + ': ' + d.textContent.slice(0, 120)).join(' | '),
    toasts: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ').slice(0, 300) };
}).then(JSON.stringify, e => 'n/a ' + e.message);
/* the recovery code's dialog put away (an open dialog rightly keeps a page from reloading for a new build), and the
   nation saved: a reload while a save is on its way loses its answer, and the next page takes the record for another
   device's */
const calm = async p => {
  const btn = await p.$('[data-ed="recovery-saved"]'); if (btn) await btn.click().catch(() => {});
  if (!await until(() => p.evaluate(() => !!G.S.nation && G.S.nation._rev > 0 && !G.S.nation._dirty && window.__edictum.syncStatus === 'synced').catch(() => false), 20000))
    console.log('calm: the nation did not settle');
};
const stamp = what => console.log(`── ${new Date().toISOString().slice(11, 23)} ${what}`);
const game = () => S.evaluate(() => (document.querySelector('script[src*="/assets/game."]') || {}).src || '').then(u => u.replace(BASE, ''));

/* ── 1. the cache, and the next load from it ── */
const uid = await open(S);
/* a nation, so nothing is being written (the founding page's name field would keep the page from reloading) */
await found(S, 'Cachevania');
check('the game starts with the worker allowed', !!uid && !!(await S.$('.layout')));
check('after start-up the worker takes the page over', await until(() => S.evaluate(() => !!navigator.serviceWorker.controller), 30000));
check('with every player\'s files in its cache', await until(async () => { const c = await cached(); return cfg.core.every(u => c.includes(u)); }, 30000), JSON.stringify(await cached()));
check('and this build\'s page, for starting offline', await S.evaluate(async () => !!(await (await caches.open('ed-shell')).match('/'))));
await calm(S);
stamp('the next load');
const g0 = await game();
log.length = 0; fromWorker.clear();
await S.reload(); await ready(S); await S.waitForSelector('.layout'); await calm(S);
check('the next load takes the game from the worker', fromWorker.get(g0) === true && !log.some(x => x.sw && x.url === g0), JSON.stringify([...fromWorker]));
check('and the start-up trace says so', await S.evaluate(() => { const e = performance.getEntriesByType('resource').find(x => /\/assets\/game\./.test(x.name)); return !!e && e.workerStart > 0; }));
const pg = log.filter(x => x.url === '/');
check('the page itself still comes from the server, asked for once, by the browser while it starts the worker (navigation preload)',
  pg.length === 1 && pg[0].nav && fromWorker.get('/') === true && await preloading(S), JSON.stringify(pg));

/* ── 2. no network ──
   A player of its own: offline play leaves changes that the server has not had, and the game's sync settles them when
   the page is back online (a copy set aside, a dialog), which is the game's to test, not this suite's */
{
  const O = await player('O');
  await O.ctx.addInitScript(() => { window.EDICTUM_SW_CACHE = 1; window.EDICTUM_SW_AFTER = 15000; });
  stamp('no network');
  await open(O); await found(O, 'Offlinia');
  check('a second player\'s worker fills its cache', await until(() => O.evaluate(async () => !!navigator.serviceWorker.controller && !!(await (await caches.open('ed-shell')).match('/'))), 30000));
  const failedOwn = [];
  O.ctx.on('requestfailed', r => { if (r.serviceWorker() && r.url().replace(BASE, '') === '/') failedOwn.push(r.failure() && r.failure().errorText); });
  await calm(O);
  const startErr = errors.length;
  await O.ctx.setOffline(true);
  await O.reload().catch(() => {});
  check('offline, the game still starts, from the cached page and files', await until(() => O.evaluate(() => !!window.G && !!document.querySelector('.layout')).catch(() => false), 30000));
  check('the worker found no network for the page', failedOwn.length > 0, JSON.stringify(failedOwn));
  await O.ctx.close();
  /* Firebase, offline, says so in the console */
  for (let i = errors.length - 1; i >= startErr; i--) if (/^O console: /.test(errors[i])) errors.splice(i, 1);
}

/* ── 3. a deploy while the page is open ── */
await calm(S);
stamp('a deploy');
const B = deploy('B');
log.length = 0; fromWorker.clear();
const t0 = Date.now();
check('the page reloads for the new build', await until(() => S.evaluate(() => document.querySelector('meta[name="edictum-build"]').content).catch(() => '') .then(b => b === B.build), 60000), await where() + ' ' + JSON.stringify(log.filter(x => /push-sw|version|^\/$/.test(x.url))));
await ready(S);
const pre = log.find(x => x.sw && x.url === B.game), nav = log.find(x => x.nav && x.url === '/' && x.t >= t0);
check('the new game.js is downloaded by the worker before the reload', !!pre && !!nav && pre.t <= nav.t, JSON.stringify({ pre, nav }));
check('and the reloaded page takes it from the cache', await game() === B.game && fromWorker.get(B.game) === true && log.filter(x => x.sw && x.url === B.game).length === 1, JSON.stringify([...fromWorker]));
check('the last build\'s game.js stays for a tab still on it', (await cached()).includes(B.oldGame));

/* ── 4. the kill switch ── */
await calm(S);
stamp('the kill switch');
const C = deploy('C', { cache: false });
fromWorker.clear();
check('the page reloads for a build without the cache', await until(() => S.evaluate(() => document.querySelector('meta[name="edictum-build"]').content).catch(() => '').then(b => b === C.build), 60000), await where());
await ready(S);
check('its worker deleted the caches', await until(() => S.evaluate(async () => !(await caches.keys()).some(k => /^ed-/.test(k))), 15000), JSON.stringify(await S.evaluate(() => caches.keys())));
check('and the page no longer goes through it', fromWorker.get(C.game) === false, JSON.stringify([...fromWorker]));
check('nor wants one of its own', await S.evaluate(() => window.__edictum.sw().want === false));
check('and navigation preload is off again', await preloading(S) === false);
await sleep(200);
restore();
await finish();
