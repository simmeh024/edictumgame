// Customise › Passport: the passport as it is, and the way into the Passport Studio, where its cover, pages and entry stamp
// are designed (docs/customise.md). The section sits in Presentation after Community Board, opens at #customise/passport,
// counts what is held the same whether drawn or not, hides the other sections (Community Board's own view too), is found
// by the search, and fits a phone. The Studio saves a pick, Undo takes it back, a locked piece is only tried on, a draft is
// kept, and a passport unlock's link opens it on its tile.
//   python3 build.py
//   node test/customise-passport.mjs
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

async function start(viewport) {
  const page = await browser.newPage({ viewport }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Lampwick'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  return { page, errors };
}
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await sleep(900); };
const shown = page => page.evaluate(() => [...document.querySelectorAll('.cz-sec')].filter(s => s.getClientRects().length).map(s => s.id));

const { page, errors } = await start({ width: 1366, height: 900 });
await go(page, '#customise/passport');
const at = await page.evaluate(() => ({ view: window.__game.S.view, sec: document.getElementById('cz-dock')?.dataset.sec, rail: [...document.querySelectorAll('.cz-go .cz-go-l')].map(e => e.textContent),
  tabs: [...document.querySelectorAll('#cz-sec-p .pp-look-b')].map(b => b.textContent.replace(/.*(?=(Cover|Pages|Entry stamp)$)/s, '')), title: document.querySelector('#cz-sec-p h2')?.textContent }));
check('#customise/passport opens Customise on the Passport section', at.view === 'customise' && at.sec === 'p' && /^IV\s*Passport/.test(at.title || ''), at);
check('it is listed in Your pages, after Community Board', at.rail.indexOf('Passport') === at.rail.indexOf('Community Board') + 1, at.rail);
check('with the cover, the pages and the entry stamp as they are', at.tabs.join() === 'Cover,Pages,Entry stamp', at.tabs);
check('and only the Passport section is drawn and shown', JSON.stringify(await shown(page)) === '["cz-sec-p"]', await shown(page));
const openCount = await page.evaluate(() => document.querySelector('[data-czn="p"]')?.textContent);
await page.locator('#cz-sec-p').screenshot({ path: path.join(OUT, 'customise-passport.png'), clip: undefined }).catch(() => {});

/* the Studio: a pick shows at once, Save keeps it, and the page stays where it is */
const openStudio = async (p, tab) => { await p.click(`#cz-sec-p .pp-look-b[data-v="${tab}"]`); await p.waitForSelector('#pp-stu:not([hidden]) .pps-tabs', { timeout: 15000 }); await sleep(200); };
await openStudio(page, 'c');
const pick = await page.evaluate(() => { const b = [...document.querySelectorAll('#pp-stu [data-pps="set"][data-f="c.col"]')].find(x => !x.classList.contains('on')); return b && b.dataset.v; });
const disc = await page.evaluate(() => { const r = document.querySelector('#pp-stu .pp-tiles-sw .pp-sw')?.getBoundingClientRect(); return r && [Math.round(r.width), Math.round(r.height)]; });
check('a cover colour is a disc of 40 px', !!disc && disc.join() === '40,40', disc);
const fits = await page.evaluate(() => { const e = document.getElementById('pp-stu'); return [e.scrollHeight <= e.clientHeight + 1, e.scrollWidth <= innerWidth + 1, document.querySelectorAll('#pp-stu .pps-k').length].join(); });
check('the Studio fits one screen, one kind at a time', fits === 'true,true,1', fits);
/* the desk's task "Save a design in one of the Studios", first on today's desk (VIT-9N5OM) */
await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(), d = new Date(now), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); n.dd = { d: day, t: now, q: [['std', 1, 'food', 'timber'], ['iss', 5, 'iron', 'oil'], ['visit', 1, 'food', 'goods']], c: [0, 0, 0], p: [0, 0, 0] }; G.commit(n); G.render(); });
const desk = () => page.evaluate(() => { const D = window.__game.S.nation.dd; return [D.q[0][0], D.c[0], D.p[0]].join(); }), before = await desk();
const cover = () => page.evaluate(() => document.querySelector('#pps-stage .pps-fig svg').outerHTML.includes('PASSPORT') && document.querySelector('#pp-stu [data-f="c.col"].on').dataset.v), was = await cover();
await page.click(`#pp-stu [data-pps="set"][data-f="c.col"][data-v="${pick}"]`); await sleep(200); const drawn = await cover();
await page.keyboard.press('Control+z'); await sleep(200); const undone = await cover(); await page.click('#pp-stu [data-pps="redo"]'); await sleep(200);
check('a pick is on the passport at once, Undo takes it back and Redo puts it on again', drawn === pick && undone === was && await cover() === pick, { was, drawn, undone });
await page.click('#pp-stu .pp-tile.locked'); await sleep(200);
const lock = await page.evaluate(() => { return { say: document.querySelector('#pp-stu .pps-say')?.textContent || '', focus: document.activeElement.classList.contains('locked') }; });
check('a locked piece is tried on, says how it is earned, and keeps the focus', /^Trying on .+, which is not saved\. .+/.test(lock.say) && lock.focus, lock);
await page.click('#pp-stu [data-pps="untry"]'); await sleep(150);
await page.keyboard.press('Escape'); await sleep(400);
check('closed with changes, nothing is saved, and the card says a draft waits', !(await page.evaluate(() => window.__game.S.nation.pp?.c?.col)) && await page.evaluate(() => !!document.querySelector('.cz-stc.draft [data-pps], .cz-stc.draft[data-pps]')));
await openStudio(page, 'c'); check('opened again, the draft is back', await cover() === pick, await cover());
await page.click('#pp-stu [data-pps="save"]'); await sleep(500);
const after = await desk();
check('and that ends the desk’s task to save a design in one of the Studios', before === 'std,0,0' && after === 'std,1,1', { before, after });
const saved = await page.evaluate(() => ({ col: window.__game.S.nation.pp && window.__game.S.nation.pp.c.col, view: window.__game.S.view, sec: document.getElementById('cz-dock')?.dataset.sec, shut: document.getElementById('pp-stu').hidden, on: ((window.EDICTUM_PROBE.passport || (() => null))() || { ppDesign: n => n.pp }).ppDesign(window.__game.S.nation).c.col }));
check('choosing a cover colour there saves it, and Customise stays on Passport', saved.col === pick && saved.on === pick && saved.view === 'customise' && saved.sec === 'p', { pick, saved });
await openStudio(page, 's');
const stamp = await page.evaluate(() => ({ shapes: document.querySelectorAll('#pp-stu [data-f="s.sh"]').length, more: +(/Show (\d+) more/.exec(document.querySelector('#pps-body').textContent) || [])[1] || 0, big: !!document.querySelector('#pps-stage .pps-fig.s.on svg') }));
check('the Entry stamp tab shows the shapes held and the four closest, the rest a press away, and the stamp itself', stamp.shapes < 12 && stamp.shapes + stamp.more >= 17 && stamp.big, stamp);
await page.click('#pp-stu [data-pps="all"]'); await sleep(200);
check('that press shows them all', await page.evaluate(() => document.querySelectorAll('#pp-stu [data-f="s.sh"]').length) === stamp.shapes + stamp.more);
await page.screenshot({ path: path.join(OUT, 'customise-passport-stamp.png') });
await page.keyboard.press('Escape'); await sleep(400);
const afterTab = await page.evaluate(() => document.querySelector('[data-czn="p"]')?.textContent);

/* the count is the same whether the section is drawn or only its heading (the cover colour picked above earned Cover
   Story, whose stamp shape counts one more held) */
await go(page, '#customise/banner');
const stubCount = await page.evaluate(() => ({ n: document.querySelector('[data-czn="p"]')?.textContent, lazy: document.getElementById('cz-sec-p')?.dataset.lazy }));
check('what is held counts every passport cosmetic, the same whichever tab was open or whether the section is drawn', stubCount.lazy === '1' && stubCount.n === afterTab && / of (\d+) held$/.exec(openCount)?.[1] === / of (\d+) held$/.exec(afterTab)?.[1], { openCount, afterTab, stubCount });
check('another section open hides the passport', JSON.stringify(await shown(page)) === '["cz-sec-b"]', await shown(page));
await go(page, '#customise/board');
check('Community Board open shows only itself, not the other sections’ headings', JSON.stringify(await shown(page)) === '["cz-sec-w"]', await shown(page));

/* the way back to the book, the search, and an unlock's link */
await go(page, '#customise/passport');
await page.click('#cz-sec-p [data-act="go"][data-v="passport"]'); await sleep(500);
check('Open your passport goes to the Passport page', await page.evaluate(() => window.__game.S.view) === 'passport');
/* the bar over the stamps shows all it says, and the colours above are discs (VIT-GYTHR: the Nation page's people bar and
   swatch had the same class names, so the bar was 14 px high and the discs 10 px wide) */
await page.click('[data-act="pp-tab"][data-v="arrange"]'); await sleep(300);
const bar = await page.evaluate(() => { const b = document.querySelector('.pp-bar'), p = b && b.querySelector('p'); if (!p) return null; const r = b.getBoundingClientRect(), q = p.getBoundingClientRect(); return { h: Math.round(r.height), all: q.top >= r.top && q.bottom <= r.bottom, pos: getComputedStyle(b).position }; });
check('Arrange: the bar shows the whole of its sentence', !!bar && bar.h > 30 && bar.all && bar.pos === 'sticky', bar);
await page.keyboard.press('Control+k'); await sleep(200); await page.keyboard.type('passport studio'); await page.waitForSelector('[data-v="focus:passport"]', { timeout: 5000 }).catch(() => {});
const hit = await page.evaluate(() => [...document.querySelectorAll('[data-v="focus:passport"]')].length);
if (hit) { await page.click('[data-v="focus:passport"]'); await sleep(900); }
check('the search’s Passport Studio opens Customise › Passport', hit > 0 && await page.evaluate(() => window.__game.S.view === 'customise' && document.getElementById('cz-dock')?.dataset.sec === 'p'), hit);
await page.evaluate(() => window.__game.UX.unlockShow('ps-laurel')); await page.waitForSelector('#pp-stu .pp-tile[data-v="ps-laurel"]', { timeout: 8000 }).catch(() => {}); await sleep(200);
const link = await page.evaluate(() => { const el = document.querySelector('#pp-stu .pp-tile[data-v="ps-laurel"]'), b = el && el.getBoundingClientRect(); return { view: window.__game.S.view, sec: document.getElementById('cz-dock')?.dataset.sec, tab: document.querySelector('#pp-stu [role="tab"][aria-selected="true"]')?.dataset.v, seen: !!b && b.top < innerHeight && b.bottom > 0, focus: document.activeElement === el }; });
check('a passport unlock’s link opens the Passport Studio on its tile, on the Entry stamp tab', link.view === 'customise' && link.sec === 'p' && link.tab === 's' && link.seen && link.focus, link);
await page.keyboard.press('Escape'); await sleep(200);
check('no script errors on a desktop', errors.length === 0, errors.slice(0, 5));
await page.close();

/* a phone: nothing wider than the screen; in the Studio the passport stays above the tools, a sideways row per kind */
const ph = await start({ width: 390, height: 844 });
await go(ph.page, '#customise/passport');
const fit = await ph.page.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth + 1, tall: document.getElementById('cz-sec-p').getBoundingClientRect().height / innerHeight }));
check('on a phone the section is about a screen, not a list, and nothing is wider than the screen', !fit.over && fit.tall < 1.3, fit);
await openStudio(ph.page, 'c');
const seen = await ph.page.evaluate(() => [...document.querySelectorAll('#pp-stu .pps-k .pp-tiles')].filter(w => { const o = w.querySelector('.pp-tile.on'); if (!o) return false; const r = o.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }).map(w => w.closest('.pps-k').dataset.g));
check('each row there begins where what is on now can be seen', !seen.length, seen);
const pfit = await ph.page.evaluate(() => { const st = document.getElementById('pp-stu'); st.scrollTop = 600; const g = document.getElementById('pps-stage').getBoundingClientRect(), r = document.querySelector('#pp-stu .pp-tiles'); return { over: st.scrollWidth > innerWidth + 1, top: Math.round(g.top), rows: document.querySelectorAll('#pp-stu .pps-k').length, side: r.scrollWidth > r.clientWidth }; });
check('there the Studio keeps the passport in sight over a sideways row for each kind', !pfit.over && pfit.top >= 0 && pfit.top < 60 && pfit.rows === 8 && pfit.side, pfit);
await ph.page.screenshot({ path: path.join(OUT, 'customise-passport-phone.png') });
check('no script errors on a phone', ph.errors.length === 0, ph.errors.slice(0, 5));

await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
