// The lazy regions in a browser (docs/game-source.md, "Lazy regions"): every region but Meridian Reach carries only
// its name, summary, climate and computer nations' names in game.js, and the rest in regx-<region>.<hash>.js.
// Here, on the built site: a page in another region downloads none of those files, and every list of regions (the
// front page, the founding page's "Choose another region", the World page's cards) counts a lazy region's computer
// nations from their names; the World page opening a lazy region loads its file once and draws its description,
// alliances and nations; the Moon draws every region's landmarks from the nations in brief (regn.<hash>.js); a page that
// opens in a lazy region has its file before the game, and its region whole.
//   python3 build.py
//   node test/lazy-regions-page.mjs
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
/* a lazy region's file is held back a moment, so the World page's "loading" can be seen */
let hold = 0;
const server = http.createServer(async (q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  if (hold && /[\\/]regx-/.test(f)) await new Promise(res => setTimeout(res, hold));
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const NEW = ['cedarshore', 'inlandseas', 'thornwood', 'turquoise', 'cypressbayou', 'rumcays', 'jaguarhighlands', 'acaciaplains', 'condorheights', 'redoutback', 'windward', 'australice',
  'birchlands', 'storiedrealms', 'sardinecoast', 'peacockhills', 'vanillacoast', 'fernlands'];

async function open(init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errors = [], regx = [], brief = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', q => { const m = /\/regx-([a-z0-9]+)\./.exec(q.url()); if (m) regx.push(m[1]); if (/\/regn\./.test(q.url())) brief.push(q.url()); });
  if (init) await page.addInitScript(init);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  return { ctx, page, errors, regx, brief };
}
/* the probe's view of the regions (window.__game.WAKE) */
const regions = page => page.evaluate(() => { const W = window.__game.WAKE(); return { reg: W.REG.id, list: W.REGIONS.map(R => ({ id: R.id, lz: R.lz || 0, npcs: Array.isArray(R.npcs) ? R.npcs.length : -1, nn: (R.nn || []).length, desc: !!R.desc, voice: !!(R.npcs && R.npcs[0] && R.npcs[0].voice) })) }; });

try {
  /* ── a page in another region ── */
  {
    const { ctx, page, errors, regx, brief } = await open();
    await page.goto(BASE);
    await page.waitForSelector('#d-name');
    await page.click('[data-act="hm-browse"][data-v="card"]');
    check('the front page\'s list of regions counts a lazy region\'s computer nations', !!await until(() => page.evaluate(() => {
      const b = document.querySelector('.hm-br-b[data-id="australice"]'); return !!b && /5 computer nations/.test(b.textContent)
        && document.querySelectorAll('.hm-br-b').length === 45; })));
    check('the region for roleplay says so in the list, and no other does', await page.evaluate(() => { const t = [...document.querySelectorAll('.hm-br-b')].filter(b => [...b.querySelectorAll('.chip')].some(c => c.textContent === 'Roleplay')); return t.length === 1 && t[0].dataset.id === 'storiedrealms'; }));
    await page.click('[data-act="hm-custom"]');
    check('"Customize first" opens the founding page', !!await until(() => page.$('#found-form')));
    check('the founding page\'s other regions count a lazy region\'s computer nations', await page.evaluate(() => {
      const li = [...document.querySelectorAll('.fr-more li, .fr-grid .wr-card')].find(e => /Cedar Shore/.test(e.textContent));
      return !!li && /6 computer nations/.test(li.textContent); }));
    await page.fill('#d-name', 'Lazyland');
    await page.click('#found-btn');
    await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
    const R = await regions(page);
    check(`a page in ${R.reg} downloads no lazy region's file`, R.reg === 'meridian' && regx.length === 0 && brief.length === 0, [regx, brief]);
    check('the twelve and the six are slim in it: names, no nations, no description', R.list.slice(27).map(x => x.id).join() === NEW.join()
      && R.list.slice(27).every(x => x.lz === 1 && x.npcs === -1 && x.nn >= 5 && !x.desc), R.list.slice(27));
    check('and so are the 26 before them; Meridian is the game\'s own', !R.list[0].lz && R.list[0].id === 'meridian'
      && R.list.slice(1, 27).every(x => x.lz === (x.id === 'terra' ? 2 : 1) && x.npcs === -1 && x.nn >= 4 && !x.desc), R.list.slice(0, 27));
    hold = 1500;
    await page.evaluate(() => { const S = window.__game.S; S.wrSel = 'cedarshore'; location.hash = '#world'; window.__game.render(); });
    check('the World page counts a slim region\'s computer nations on its card', !!await until(() => page.evaluate(() => {
      const c = [...document.querySelectorAll('.wr-card')].find(e => /Austral Ice/.test(e.textContent)); return !!c && /5 computer nations/.test(c.textContent); })));
    check('opening the Cedar Shore says its nations are loading', !!await until(() => page.evaluate(() => /Loading its computer-run nations/.test((document.querySelector('.wr-detail') || {}).textContent || ''))));
    await page.evaluate(() => document.querySelector('.wr-detail').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: path.join(OUT, 'lazy-regions-loading.png') });
    check('then draws its description, alliance and six nations', !!await until(() => page.evaluate(() => {
      const d = document.querySelector('.wr-detail'); return !!d && d.querySelectorAll('.mems .mem').length === 6 && /older than any parliament/.test(d.textContent) && /Alliances:/.test(d.textContent) && /Timberlode/.test(d.textContent); })));
    await page.evaluate(() => document.querySelector('.wr-detail').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: path.join(OUT, 'lazy-regions-world.png') });
    check('one download, of the Cedar Shore\'s file only', regx.join() === 'cedarshore', regx);
    const after = (await regions(page)).list.find(x => x.id === 'cedarshore');
    check('the Cedar Shore is whole now', !after.lz && after.npcs === 6 && after.voice && after.desc, after);
    await page.evaluate(() => { window.__game.S.wrSel = 'cedarshore'; window.__game.render(); });
    await sleep(400);
    check('and is not downloaded again', regx.length === 1, regx);
    hold = 0;
    await page.evaluate(() => { const S = window.__game.S; S.wrSel = 'frostmarch'; window.__game.render(); });
    check('one of the older regions draws the same way: Frostmarch\'s nations and alliance', !!await until(() => page.evaluate(() => {
      const d = document.querySelector('.wr-detail'); return !!d && d.querySelectorAll('.mems .mem').length >= 5 && /jagged subarctic land/.test(d.textContent) && /The Jarls’ Moot/.test(d.textContent) && /Brimvik/.test(d.textContent); })));
    check('no nations in brief until a page needs them', brief.length === 0, brief);
    const names = await page.evaluate(() => { const W = window.EDICTUM_PROBE.regn(), a = W.regnOf(window.__game.WAKE().REGIONS.find(R => R.id === 'saffron')); return a; });
    check('asked for, they come from a file of their own', names === null && !!await until(() => page.evaluate(() => { const W = window.EDICTUM_PROBE.regn(), a = W.regnOf(window.__game.WAKE().REGIONS.find(R => R.id === 'saffron')); return !!a && a.length >= 4 && !!a[0].flag; })) && brief.length === 1, [names, brief]);
    const marks = await page.evaluate(() => { const W = window.EDICTUM_PROBE.regn(), B = W.SPB.moon; return [W.spLandmarks(B).length, B.lmAt.size]; });
    check('and the Moon has every old region\'s landmarks', marks[0] > 100 && marks[1] === marks[0], marks);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }
  /* ── a page that opens in a lazy region ── */
  {
    const { ctx, page, errors, regx, brief } = await open(() => { try { if (!sessionStorage.getItem('lzp')) { localStorage.setItem('statehood.region', 'australice'); sessionStorage.setItem('lzp', '1'); } } catch (e) {} });
    await page.goto(BASE);
    await until(() => page.evaluate(() => !!(window.__game && window.__game.WAKE)));
    const R = await regions(page), me = R.list.find(x => x.id === 'australice');
    check('a page in the Austral Ice downloads its file, and no other', R.reg === 'australice' && regx.join() === 'australice', { reg: R.reg, regx });
    check('and has its region whole before the game reads it', !me.lz && me.npcs === 5 && me.voice && me.desc, me);
    check('the others stay slim', R.list.slice(1).filter(x => x.id !== 'australice').every(x => x.lz && x.npcs === -1) && brief.length === 0);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
