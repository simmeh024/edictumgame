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
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; return !!ok; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

// The gifts for 50, 100, 200, 300, 400 and 500 nations. Edictum has passed all of them, so nobody new gets one, but a
// nation from those days that has not opened its gift still sees it on its next visit, and those that have wear what was
// in it. This opens each gift once, one after another in the same game: the pop-up comes, one box is opened and the rest
// left for later, it comes back with that box open, the other boxes open, everything in them is held, and it never comes
// again. What each piece looks like and where it is worn: test/milestone-<n>.test.mjs, and test/toast-links.mjs, which
// opens every piece in Customise. (Until 23 December 2026 every gift had a browser test of its own, at two sizes: six
// minutes on every pull request.)
//   python3 build.py && node test/milestone-gifts.mjs
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
/* each gift: its boxes' bits, how much of every material the first holds, the shield and map colour it comes with (if any),
   and its other pieces */
const GIFTS = [
  { n: 50, boxes: [1], more: 50 },
  { n: 100, boxes: [1, 2], more: 100, sh: 'triumph', mc: 1, u: ['p-centum'] },
  { n: 200, boxes: [1, 2], more: 200, sh: 'twin', mc: 1 },
  { n: 300, boxes: [1, 2], more: 300, sh: 'triarch', mc: 1 },
  { n: 400, boxes: [1, 2, 4, 8], more: 400 },
  { n: 500, boxes: [1, 2, 4], more: 250 },
];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(ns => { window.EDICTUM_PROBE = g => { window.__game = g; }; for (const n of ns) window['EDICTUM_M' + n] = 1; }, GIFTS.map(g => g.n));
await page.goto(BASE);
await page.fill('#d-name', 'Veterania'); await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
/* founded after the 50-player gift's last day, so only the gifts a test sets the count for are due */
const born = (y, m, d) => page.evaluate(t => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.founded = t; n.ofc = { r: 'oval', t: Date.now() - 864e5 }; n.stock = { food: 10, timber: 10, iron: 10, oil: 10, goods: 10 }; n.stockAt = Date.now(); G.commit(n); G.render(); }, Date.UTC(y, m, d, 9, 30));
await born(2026, 10, 12);

const P = n => `(window.EDICTUM_PROBE.M${n}P || window.__game.M${n}P)()`;
const shown = n => page.evaluate(n => !!document.getElementById('m' + n), n);
const open = (n, k) => page.click(k && n !== 50 ? `#m${n}-box${k}` : `#m${n} .m50-box`);
const stock = () => page.evaluate(() => ({ ...window.__game.S.nation.stock }));
/* what of the gift the nation holds now: [held, all there is] */
const held = g => page.evaluate(([g, src]) => { if (g.n === 50) return [0, 0]; const P = (0, eval)(src), n = window.__game.S.nation, has = P.unlocksOf(n), u = g.u || P[`M${g.n}_U`];
  const all = [...u.map(id => has.has(id)), ...(g.sh ? [P.czShOk(n, g.sh)] : []), ...(g.mc ? [P.ctgMcOk(n, P[`M${g.n}_MC`])] : []), ...(g.n === 400 ? [P.ofcM4Has(n)] : []), ...(g.n === 500 ? [P.ofcHasSet(n, 'winter')] : [])];
  return [all.filter(Boolean).length, all.length]; }, [g, P(g.n)]);

for (const g of GIFTS) {
  const { n, boxes } = g, all = boxes.reduce((a, k) => a | k, 0);
  if (n === 50) await born(2026, 10, 9);
  else await page.evaluate(([src, n]) => { const P = (0, eval)(src); Object.assign(P['M' + n], { tot: n, after: 0, f: Math.floor(window.__game.S.nation.founded), later: false }); }, [P(n), n]);
  if (!check(`${n}: the pop-up comes for the ${n}th nation`, await until(() => shown(n), 9000))) continue;
  const [had, pieces] = await held(g);
  check(`${n}: nothing of it held before`, had === 0, { had, pieces });
  check(`${n}: a box for each gift, inside a phone’s screen`, await page.evaluate(([n, k]) => { const d = document.querySelector(`#m${n} .m50`).getBoundingClientRect(); return document.querySelectorAll(`#m${n} .m50-box`).length === k && d.left >= 0 && d.right <= innerWidth + 0.5; }, [n, boxes.length]));
  await sleep(300); const before = await stock();
  await open(n, boxes[0]); await sleep(900);
  const after = await stock();
  check(`${n}: the first box gives ${g.more} of every material`, RES.every(r => after[r] - before[r] >= g.more - 1 && after[r] - before[r] < g.more + 50), { before, after });
  if (boxes.length > 1) {
    await page.keyboard.press('Escape'); await until(async () => !(await shown(n)), 3000);
    await page.evaluate(([src, n]) => { (0, eval)(src)['M' + n].later = false; }, [P(n), n]);
    check(`${n}: put away with boxes left, it comes back`, await until(() => shown(n), 9000));
    const opened = await page.evaluate(([n, ks]) => ks.map(k => document.getElementById(`m${n}-g${k}`).classList.contains('open')), [n, boxes]);
    check(`${n}: the first box still open, the others shut`, opened.every((o, i) => o === (i === 0)), opened);
    for (const k of boxes.slice(1)) { await open(n, k); await sleep(900); }
  }
  const [has] = await held(g), bits = await page.evaluate(n => window.__game.S.nation['m' + n], n);
  check(`${n}: every box opened, all ${pieces} pieces held`, bits === all && has === pieces, { bits, has, pieces });
  await page.screenshot({ path: path.join(OUT, `gift-${n}.png`) });
  await page.click(n === 50 ? '#m50 .btn' : `#m${n}-ok`); await sleep(2800);
  check(`${n}: closed, and it does not come again`, !(await shown(n)));
  const kept = await stock();
  if (n === 50) await born(2026, 10, 12);
  else { await page.evaluate(([src, n, k]) => { (0, eval)(src)[`m${n}Open`](k); }, [P(n), n, boxes[0]]); const again = await stock(); check(`${n}: opened again it gives nothing more`, RES.every(r => again[r] - kept[r] < 50), { kept, again }); }
}
/* the nation one too late */
await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); for (const k of [100, 200, 300, 400, 500]) delete n['m' + k]; n.founded = Date.UTC(2026, 11, 30); G.commit(n); G.render(); });
await page.evaluate(srcs => { for (const [src, n] of srcs) Object.assign((0, eval)(src)['M' + n], { tot: n + 1, after: 0, f: Math.floor(window.__game.S.nation.founded), later: false }); }, GIFTS.slice(1).map(g => [P(g.n), g.n]));
await sleep(3000);
for (const g of GIFTS.slice(1)) check(`${g.n}: the nation after the ${g.n}th gets no pop-up, and holds none of it`, !(await shown(g.n)) && (await held(g))[0] === 0, await held(g));
check('no page errors', errors.length === 0, errors);
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);
