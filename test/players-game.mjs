// The game as a player gets it (docs/game-source.md, "The players' file and the tests' file"). Every other browser suite
// sets window.EDICTUM_PROBE and so runs game-test.<hash>.js, the same script with the tests' windows in it; this one sets
// nothing, and so runs game.<hash>.js: it founds a nation, opens every page of the menu and the pages beside it, and
// comes back to a saved nation, with no error on the way. Then, that a test's page takes the tests' copy, and only that.
//   python3 build.py
//   node test/players-game.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 15000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

async function open(init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errors = [], games = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  page.on('request', q => { const m = /\/assets\/(game[a-z-]*)\.[0-9a-f]+\.js/.exec(q.url()); if (m && !games.includes(m[1])) games.push(m[1]); });
  if (init) await page.addInitScript(init);
  return { ctx, page, errors, games };
}

try {
  /* ── the two files ── */
  const assets = fs.readdirSync(path.join(PUB, 'assets')), one = re => { const l = assets.filter(f => re.test(f)); return l.length === 1 ? l[0] : ''; };
  const players = one(/^game\.[0-9a-f]{10}\.js$/), tests = one(/^game-test\.[0-9a-f]{10}\.js$/);
  const text = f => fs.readFileSync(path.join(PUB, f), 'utf8');
  check('the build has one file of the game for players and one for tests', !!players && !!tests, assets.filter(f => /^game/.test(f)));
  check('the players\' has no window into the game, the tests\' has them all', !text('assets/' + players).includes('EDICTUM_PROBE') && text('assets/' + tests).split('EDICTUM_PROBE').length > 200);
  check('the players\' is the smaller', text('assets/' + players).length < text('assets/' + tests).length - 80000);
  check('the worker keeps the players\', and does not know of the tests\'', text('push-sw.js').includes(players) && !text('push-sw.js').includes(tests));

  /* ── a player ── */
  const { ctx, page, errors, games } = await open();
  await page.goto(BASE);
  await page.waitForSelector('#d-name', { timeout: 60000 });
  check('a player\'s page downloads the players\' file alone', games.join() === 'game', games);
  check('and has no window into the game', await page.evaluate(() => typeof window.EDICTUM_PROBE === 'undefined'));
  await page.fill('#d-name', 'Plainland');
  await page.click('#found-btn');
  check('a nation is founded', !!await until(() => page.evaluate(() => !!document.querySelector('.layout') && document.body.textContent.includes('Plainland')), 30000));
  await until(() => page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); return !d; }), 5000);

  /* every page the menu names, its sub-pages by address, and the pages the menu leaves out */
  const menu = await page.evaluate(() => [...new Set([...document.querySelectorAll('.nav [data-v]')].map(b => b.dataset.v))]);
  check('the menu has its pages', menu.length >= 20, menu);
  const views = [...new Set([...menu, 'nation', 'issues', 'map', 'cities', 'government', 'trade', 'region', 'assembly', 'world', 'diplomacy', 'research', 'space', 'games', 'stats',
    'settings', 'customise', 'help', 'shop', 'community', 'achievements', 'passport', 'chat', 'dispatch', 'almanac', 'stories', 'council', 'exchange', 'designbureau', 'ranking', 'ranking/regions',
    'nation/edicts', 'government/budget', 'region/nations', 'assembly/laws', 'trade/market', 'research/tree', 'customise/flag', 'settings/display'])];
  const poor = [];
  for (const v of views) {
    await page.evaluate(v => { location.hash = '#' + v; }, v);
    /* drawn: something on the page, and not a page's "Loading…" */
    const ok = await until(() => page.evaluate(() => { const m = document.querySelector('main, .main'); return !!m && m.textContent.trim().length > 60 && !m.querySelector('.lz-wait'); }), 8000);
    await sleep(120);
    const bad = await page.evaluate(() => (/(This page|This part|The Research page)[^.]{0,40} could not be (drawn|loaded)/.exec(document.body.textContent) || [''])[0]);
    if (!ok || bad) poor.push([v, bad || 'nothing drawn']);
  }
  check(`every page draws (${views.length} opened)`, !poor.length, poor);
  await page.screenshot({ path: path.join(OUT, 'players-game.png') });
  check('no error on the way', !errors.length, errors);
  await page.reload();
  check('and the nation is there after a reload', !!await until(() => page.evaluate(() => !!document.querySelector('.layout') && document.body.textContent.includes('Plainland')), 30000));
  check('still without an error', !errors.length && games.join() === 'game', [errors, games]);
  await ctx.close();

  /* ── a test ── */
  const T = await open(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await T.page.goto(BASE);
  await T.page.waitForSelector('#d-name', { timeout: 60000 });
  check('a test\'s page downloads the tests\' file alone, and looks into the game', T.games.join() === 'game-test' && await T.page.evaluate(() => !!(window.__game && window.__game.S && window.EDICTUM_PROBE.lazy)), T.games);
  check('without an error either', !T.errors.length, T.errors);
  await T.ctx.close();
} catch (e) { console.error(e); failed++; }
await browser.close(); server.close();
console.log(failed ? `${failed} checks failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
