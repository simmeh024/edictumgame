// The Foreign Exchange Bureau at work in the page (2026-12-12): the gold vault on the Bureau's page (putting bars in,
// taking them out, the checks), the vault on the gold card, then tourists and migrants once a rate is published (the
// goods in the stockpile's breakdown, the Bureau's section, the migration statistics). No page errors.
//   python build.py            (or: python build.py --out <folder>, and PUB=<folder>)
//   node test/fx-vault-page.mjs
// It serves the built site itself, so the game runs in its local mode (no emulators), and drives the nation through the
// test probe. Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = process.env.PUB ? path.resolve(process.env.PUB) : path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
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
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const vault = () => page.evaluate(() => { const n = window.__game.S.nation, F = window.EDICTUM_PROBE.FXV(); return { v: F.cuVaultBars(n), pts: F.cuVaultPts(n, Date.now()), au: Math.round(((n.au && n.au.v) || 0) * 100) / 100 }; });
const text = sel => page.evaluate(s => (document.querySelector(s) || {}).textContent || '', sel);
/* the vault and the travel sections open from their cards on the Bureau's first tab */
const lever = async k => { const b = await page.$(`[data-act="fxb-lever"][data-v="${k}"][aria-expanded="false"]`); if (b) { await b.click(); await sleep(300); } };
const move = async (q, act) => { await page.fill('#fxv-amt', String(q)); await page.click(`[data-act="${act}"]`); await sleep(400); };
/* publish a rate for the player's own currency (local mode has no daily job): strength s */
const publish = s => page.evaluate(s => { const F = window.EDICTUM_PROBE.FXV(), me = F.myId(), day = new Date().toISOString().slice(0, 10);
  F.CU.pub = { reg: window.__game.S.nation.reg || 'meridian', day, t: Date.now(), u: 'Meridian', ev: [], n: { [me]: { v: 1.2, s, p: 55, pt: 55, cap: 100, t: 2, r: 1, d1: 0, d7: 0, d30: 0, p7: 0, p30: 0, sd: 0.5, f: [50, 50, 50, 50, 50], g: [50, 50, 50, 50, 50, 50], why: [], cr: 0, since: 0 } } };
  F.CU.at = Date.now(); window.__game.render(); }, s);

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Bullionia');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* no Central Bank yet: the vault is closed */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(); n.pop = 40; n.popAt = now; n.au = { v: 37.4, t: now }; G.commit(n); G.render(); });
  await go('exchange'); await lever('vault');
  check('without a Central Bank the vault is closed', /has no Central Bank yet, so the vault is closed/.test(await text('#fxv')), await text('#fxv'));
  check('and the Bureau says how the vault works', /Every 10 bars add a point of monetary credibility, up to 10 points with 100 bars/.test(await text('#fxv')));

  /* a finished Central Bank in the capital */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(); n.cities[0].b = (n.cities[0].b || []).concat({ k: 'cbank', s: now - 2 * 864e5, d: now - 864e5 }); G.commit(n); G.render(); });
  await sleep(400);
  check('with one, the vault opens: empty, and the Treasury’s 37 bars', /0 of 100 bars · \+0 monetary credibility/.test(await text('#fxv')) && /The Treasury holds 37 gold bars/.test(await text('#fxv')), await text('#fxv'));
  await move(25, 'fxv-in');
  let v = await vault();
  check('25 bars go in: the vault holds 25, the Treasury 12.4, 2 points', v.v === 25 && Math.abs(v.au - 12.4) < 0.01 && v.pts === 2, JSON.stringify(v));
  check('the page shows it', /25 of 100 bars · \+2 monetary credibility/.test(await text('#fxv')) && /5 more bars for the next point/.test(await text('#fxv')), await text('#fxv'));
  check('the policy signal counts it, and so does the journal', await page.evaluate(() => /The gold vault/.test(document.querySelector('.cu-connections').textContent) && /25 gold bars put into the Central Bank’s vault, which now holds 25\. Monetary credibility \+2 points/.test(document.querySelector('.cu-connections').textContent)));
  await page.locator('#fxv').screenshot({ path: path.join(OUT, 'fx-vault.png') });
  await move(50, 'fxv-in');
  v = await vault();
  check('50 more are refused: the Treasury holds 12', v.v === 25 && /The Treasury holds 12 gold bars/.test(await text('#fxv')), await text('#fxv'));
  await move(5, 'fxv-out');
  v = await vault();
  check('5 come out: 20 in the vault, 17.4 in the Treasury', v.v === 20 && Math.abs(v.au - 17.4) < 0.01 && v.pts === 2, JSON.stringify(v));
  await move(21, 'fxv-out');
  check('21 cannot come out of 20', (await vault()).v === 20 && /The vault holds 20 gold bars/.test(await text('#fxv')));
  await page.click('[data-act="fxv-fill"]'); await sleep(300);
  check('“As many as fit” fills in the Treasury’s 17 whole bars', await page.inputValue('#fxv-amt') === '17');

  /* the gold card */
  await page.evaluate(() => window.EDICTUM_PROBE.GOLD.rbdShow('gold')); await sleep(400);
  const bd = await text('#rbd-root .rbd-sheet');
  check('the gold card tells of the vault', /The Central Bank’s vault holds 20 more gold bars, adding 2 to monetary credibility/.test(bd), bd.slice(0, 400));
  await page.evaluate(() => { const x = document.querySelector('#rbd-root [data-act="rbd-close"]'); if (x) x.click(); }); await sleep(300);

  /* tourists: a weak currency */
  await go('exchange'); await lever('travel');
  check('no rate yet: no tourists or migrants', /has no published rate yet/.test(await text('#fxt')), await text('#fxt'));
  const g0 = await page.evaluate(() => window.EDICTUM_PROBE.FXV().stockRates(window.__game.S.nation).goods);
  await publish(20); await sleep(400);
  const tg = await page.evaluate(() => window.EDICTUM_PROBE.FXV().fxTouristGoods(window.__game.S.nation));
  const g1 = await page.evaluate(() => window.EDICTUM_PROBE.FXV().stockRates(window.__game.S.nation).goods);
  check('at strength 20 tourists spend goods into the stockpile', tg > 0 && Math.abs(g1 - g0 - tg) < 0.05, JSON.stringify({ g0, g1, tg }));
  check('the Bureau says so', /At an economic strength of 20\/100, the .+ is cheap for visitors\. Tourists spend [\d.]+ goods a day into your stockpile, and tourist arrivals are 36% higher/.test(await text('#fxt')), await text('#fxt'));
  const part = await page.evaluate(() => { const P = window.EDICTUM_PROBE.FXV().rbdParts(window.__game.S.nation, 'goods'); return P && P.stock.find(x => /Tourists, drawn by the cheap/.test(x[0])); });
  check('the goods breakdown lists the tourists', !!part, JSON.stringify(part));
  await page.locator('#fxt').screenshot({ path: path.join(OUT, 'fx-tourists.png') });

  /* migrants: a strong currency */
  await publish(85); await sleep(400);
  check('at strength 85: no tourists, and migrants drawn (+5.6 appeal)', (await page.evaluate(() => window.EDICTUM_PROBE.FXV().fxTouristGoods(window.__game.S.nation))) === 0 && /adds \+5\.6 to Bullionia’s appeal to migrants/.test(await text('#fxt')), await text('#fxt'));
  await page.locator('#fxt').screenshot({ path: path.join(OUT, 'fx-migrants.png') });
  await page.click('#fxt [data-act="st-open"]'); await sleep(700);
  const st = await page.evaluate(() => ({ view: window.__game.S.view, tab: window.__game.S.statsTab, txt: document.body.textContent }));
  check('the migration statistics show the currency’s pull', st.view === 'stats' && st.tab === 'migration' && /Pull of the .+\+5\.6 appeal, for its wages/.test(st.txt), JSON.stringify({ view: st.view, tab: st.tab }));

  /* the How the Bureau works box */
  await go('exchange'); await page.click('#fxb-tab-records'); await sleep(300);
  check('the Bureau explains gold, tourists and migrants', /Gold, tourists and migrants\./.test(await text('.cu-how')));
} finally {
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
