// The Census's regional ranking in a browser (bug VIT-SCEGA, 22 December 2026): "1,550,006 Golden crowns" took the whole
// row, so the nation's name beside it stood in a column one letter wide. No name on any scale is broken inside a word,
// no value runs out of its row, on a desktop, a phone and with large text.
//   python3 build.py
//   node test/census-ranking.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
await page.addInitScript(() => { const real = Date.now.bind(Date); window.__dt = 0; Date.now = () => real() + window.__dt; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };

/* what the report showed, on the computer nations of the local region: names of one and three words, long money names */
const NAMES = [['Ertastan', 'Golden crown'], ['San Lorenzo', 'corporal'], ['The Wandering Isles', 'atoll'], ['Lévice', 'Levician Solidus'], ['Constantinopolis', 'Imperial Constantinopolitan Hyperpyron']];
const KEYS = ['wealth', 'gdp', 'pop', 'area', 'army', 'dev', 'potentia', 'tax', 'happy'];
/* each row of the ranking: words of the name that stand on more than one line, and values outside the row or on the name */
const rows = () => page.evaluate(() => [...document.querySelectorAll('#board .br')].map(li => {
  const el = li.querySelector('[data-act="visit"], b'), t = el.firstChild, s = t.data, R = document.createRange(), broken = [];
  for (const m of s.matchAll(/[^\s-]+/g)) { R.setStart(t, m.index); R.setEnd(t, m.index + m[0].length); if (new Set([...R.getClientRects()].map(q => Math.round(q.top))).size > 1) broken.push(m[0]); }
  const v = li.querySelector('.br-v'), L = li.getBoundingClientRect(), V = v.getBoundingClientRect(), N = el.getBoundingClientRect();
  const over = V.left < N.right - 0.5 && V.right > N.left + 0.5 && V.top < N.bottom - 0.5 && V.bottom > N.top + 0.5;
  return { n: s, v: v.textContent.trim(), broken, out: V.right > L.right + 0.5 || v.scrollWidth > v.clientWidth + 1 && getComputedStyle(v).display !== 'inline', over, w: Math.round(N.width), h: Math.round(L.height) };
}));

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Tela tyhate');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; n.currency = 'Bugoka'; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  await page.evaluate(L => { const T = window.__game.BT().economy().T.list.filter(x => x.npc); L.forEach(([nm, cur], i) => { if (T[i]) { T[i].n.name = nm; T[i].n.currency = cur; } }); }, NAMES);
  await go('census');

  const at = async (name, size, w, h) => {
    await page.setViewportSize({ width: w, height: h });
    for (const k of KEYS) {
      await page.evaluate(k => { window.__game.S.censusKey = k; window.__game.render(); }, k);
      await until(() => page.evaluate(k => document.querySelector('#cen-' + k)?.getAttribute('aria-pressed') === 'true', k));
      /* the reader's text size, set after the draw (a draw puts back the one in Settings) */
      await page.evaluate(s => { if (s) document.documentElement.dataset.size = s; else delete document.documentElement.dataset.size; }, size);
      const L = await rows(), bad = L.filter(r => r.broken.length), off = L.filter(r => r.out || r.over);
      if (k === 'wealth') { check(`${name}: the five nations of the report are listed with their money`, NAMES.every(([nm]) => L.some(r => r.n === nm)) && L.some(r => /Golden crowns$/.test(r.v)), JSON.stringify(L.map(r => r.n + ' ' + r.v))); await page.locator('#board').screenshot({ path: path.join(OUT, `census-ranking-${name.replace(/\W+/g, '-')}.png`) }); }
      if (size) check(`${name}, ${k}: the names are in large text`, await page.evaluate(() => getComputedStyle(document.querySelector('#board .br .linkish')).fontSize) === '16px');
      check(`${name}, ${k}: no nation's name is broken inside a word`, L.length > 5 && !bad.length, JSON.stringify(bad.slice(0, 4)));
      check(`${name}, ${k}: every value stands inside its row, clear of the name`, !off.length, JSON.stringify(off.slice(0, 4)));
    }
  };
  await at('desktop', '', 1280, 900);
  await at('phone', '', 360, 780);
  await at('desktop, large text', 'large', 1280, 900);
  await at('phone, large text', 'large', 360, 780);
  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
} finally { await browser.close(); server.close(); }
if (failed) { console.log(`\n${failed} failed`); process.exit(1); }
console.log('\nall passed');
