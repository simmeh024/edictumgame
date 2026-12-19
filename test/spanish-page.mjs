// The Spanish interface in a browser (19 Dec 2026): a page set to Spanish downloads es.js and no fr.js, says lang="es",
// and its menus, Settings and numbers read in Spanish; Settings › Display › Language has Español and switches back; a
// page set to French still reads French with its base words, which since then come with fr.js (FR_MORE.u).
//   python3 build.py
//   node test/spanish-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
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
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a page in the given language, with a nation founded */
async function open(lang) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.addInitScript(l => { try { if (!sessionStorage.getItem('t.lang')) { sessionStorage.setItem('t.lang', '1'); localStorage.setItem('statehood.lang.v1', l); } } catch (e) {} }, lang);
  await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });
  await page.goto(BASE);
  await page.fill('#d-name', lang === 'es' ? 'Tierramar' : 'Bellerive');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  return { page, ctx, errors };
}
const files = page => page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name.split('/').pop().split('.')[0]));
const go = async (page, v) => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
const text = (page, sel) => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);

try {
  /* Spanish */
  const { page, ctx, errors } = await open('es');
  const got = await files(page);
  check('a page in Spanish downloads es.js and not fr.js', got.includes('es') && !got.includes('fr'), got.filter(n => /^(es|fr|game)$/.test(n)).join());
  check('the page says it is in Spanish', await page.evaluate(() => document.documentElement.lang) === 'es');
  await go(page, 'nation');
  const body = await page.evaluate(() => document.body.innerText);
  check('the menu reads in Spanish', /Edictos/.test(body) && /Configuración/.test(body) && /Mapa/.test(body), body.slice(0, 300));
  check('no French on a Spanish page', !/Paramètres|Édits|Votre nation/.test(body));
  await go(page, 'settings');
  const card = await text(page, '#set-lang');
  check('Settings › Display › Language offers Español, chosen, in Spanish', /Idioma/.test(card) && /Español/.test(card) && /Menús, botones y configuración en español/.test(card) &&
    await page.evaluate(() => document.querySelector('#set-lang [data-v="es"]').getAttribute('aria-pressed') === 'true'), card);
  check('the language chip at the foot of the menu speaks Spanish', /Idioma · Language/.test(await page.evaluate(() => [...document.querySelectorAll('.side-lang')].map(e => e.textContent).join(' '))));
  /* a pattern with a number: the singular for 1 and the plural otherwise, numbers as written */
  const pat = await page.evaluate(() => { const el = document.createElement('p'); el.id = 't-es'; el.innerHTML = '<span>1 land credit</span> <span>21,213 crowns</span>'; document.body.appendChild(el); return new Promise(r => setTimeout(() => r(el.textContent), 300)); });
  check('a text with a number is swapped by its pattern', /coronas/.test(pat) && /21,213/.test(pat), pat);
  await page.screenshot({ path: path.join(OUT, 'spanish-settings.png') });
  /* back to English, as a player finds it: the chip at the foot of the menu opens the card (Settings › Display), and
     its English button reloads the page in English */
  await page.click('.side-lang');
  await until(() => page.isVisible('#set-lang [data-v="en"]'));
  await Promise.all([page.waitForNavigation(), page.click('#set-lang [data-v="en"]')]);
  await page.waitForFunction(() => window.__game && window.__game.S.nation, null, { timeout: 30000 });
  check('English again after a reload', await page.evaluate(() => localStorage.getItem('statehood.lang.v1') === 'en' && document.documentElement.lang !== 'es' && /Settings/.test(document.body.innerText)));
  check('no page errors in Spanish', errors.length === 0, errors.join(' | '));
  await ctx.close();

  /* French: its base words now come with fr.js */
  const F = await open('fr');
  const fgot = await files(F.page);
  check('a page in French downloads fr.js and not es.js', fgot.includes('fr') && !fgot.includes('es'), fgot.filter(n => /^(es|fr|game)$/.test(n)).join());
  await go(F.page, 'settings');
  const fbody = await F.page.evaluate(() => document.body.innerText);
  check('the French page still reads French, base words included', /Paramètres/.test(fbody) && /Édits/.test(fbody) && /Langue/.test(fbody) && !/Configuración/.test(fbody), fbody.slice(0, 300));
  check('no page errors in French', F.errors.length === 0, F.errors.join(' | '));
  await F.ctx.close();

  /* English: neither file */
  const E = await open('en');
  const egot = await files(E.page);
  check('a page in English downloads neither', !egot.includes('fr') && !egot.includes('es'));
  await go(E.page, 'settings');
  check('the English card offers the two other languages', /Menus, buttons and settings in French or Spanish/.test(await text(E.page, '#set-lang')));
  await E.ctx.close();
} catch (e) { check('the run finished', false, e.stack); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
