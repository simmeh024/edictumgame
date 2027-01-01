// Two pages a name clash broke (14 Dec 2026, test/function-names.test.mjs has the rule): Space › The Belt drew the bug
// desk's "Open ticket conversation" button where its side panel goes, and the passport's pages lost the number
// punched through them (the postage stamp's outline was drawn in its place). Here the Belt's panel shows a ship in
// transit, and Customise › Passport › Pages shows the punched number on a visa page and on the identity page.
//   python3 build.py
//   node test/name-clash-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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

const page = await browser.newPage({ viewport: { width: 1366, height: 900 } }), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
await page.goto(BASE);
await page.fill('#d-name', 'Lampwick'); await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
const go = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await sleep(900); };
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* the passport number, punched through each page: the last four figures in a 3 × 5 dot face, 7 to 13 dots a figure */
await go('#customise/passport');
await page.click('#cz-sec-p .pp-look-b[data-v="g"]'); await until(() => page.evaluate(() => !!document.querySelector('#pp-stu .pps-stage svg.pp-page'))); await sleep(200);
const pp = await page.evaluate(() => [...document.querySelectorAll('#pp-stu .pps-stage svg.pp-page')].map(s => ({
  cls: s.getAttribute('class'),
  dots: s.querySelectorAll('g[stroke-width=".3"] > circle[r=".85"]').length,
  stray: [...s.childNodes].filter(c => c.nodeType === 3 && c.textContent.trim()).map(c => c.textContent.trim().slice(0, 40)),
})));
check('the Passport Studio shows a visa page and the identity page, and the one on the stage again, large', pp.length === 3 && pp.filter(p => /pp-bio/.test(p.cls)).length === 1, pp);
check('all carry the punched passport number, the same on each', pp.length === 3 && pp.every(p => p.dots >= 28 && p.dots <= 52 && p.dots === pp[0].dots), pp);
check('and no stray outline text in any of them', pp.every(p => !p.stray.length), pp);
await page.locator('#pp-stu .pps-stage svg.pp-page').first().screenshot({ path: path.join(OUT, 'name-clash-passport-page.png') }).catch(() => {});
await page.evaluate(() => document.querySelector('#pp-stu [data-pps="close"]').click()); await sleep(200);

/* Space › The Belt with a ship on its way: the side panel is the belt's own. The capital settled, the Space page open
   (its prelude answered, its tour seen: test/space-gate.mjs), a Lunar Colony built, and the expedition launched (the
   record bt-launch writes) */
await go('#map');
await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
check('the capital is settled', await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)));
await edit((n, now) => {
  delete n.onb; n.mc.p = { o: 0, t: now - 1000 }; n.tut = Object.assign({}, n.tut, { g: ((n.tut && n.tut.g) || '') + 's' });
  const c = n.cities[0]; c.b = (c.b || []).concat({ k: 'lunar', s: now - 5 * 864e5, d: now - 864e5 });
  n.belt = { v: now, d: 1, ev: '', rd: 0, rq: [], rp: 0, ra: now };
});
await page.evaluate(() => { window.__game.S.spBody = 'belt'; });
await go('#space');
await until(() => page.evaluate(() => !!document.getElementById('bt-panel')));
const belt = await page.evaluate(() => { const p = document.getElementById('bt-panel');
  return { view: window.__game.S.view, body: window.__game.S.spBody, panel: !!p, text: p ? p.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : '', ticket: !!(p && p.querySelector('[data-act="bt-open"]')) }; });
check('Space › The Belt opens with its side panel', belt.view === 'space' && belt.body === 'belt' && belt.panel, belt);
check('the panel is the belt\'s: the ship in transit, not a ticket button', /^In transit ?The .*Arrives /.test(belt.text) && !belt.ticket, belt);
await page.locator('#bt-panel').screenshot({ path: path.join(OUT, 'name-clash-belt-panel.png') }).catch(() => {});
/* going to a rock (a claim's link) redraws only the panel, through btRefresh: still the belt's, now with the rock */
const before = await page.evaluate(() => document.getElementById('bt-panel')?.innerHTML.length || 0);
await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'bt-goto'; b.dataset.x = '5'; document.body.append(b); b.click(); b.remove(); }); await sleep(500);
const again = await page.evaluate(() => { const p = document.getElementById('bt-panel');
  return { sel: window.__game.S.btSel, len: p ? p.innerHTML.length : 0, text: p ? p.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : '', ticket: !!(p && p.querySelector('[data-act="bt-open"]')) }; });
check('and stays the belt\'s when a rock is picked and the panel is drawn again', again.sel && again.sel.x === 5 && again.len > before && /^In transit ?The .*Arrives /.test(again.text) && !again.ticket, { before, again });
check('no script errors', errors.length === 0, errors.slice(0, 5));

await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
